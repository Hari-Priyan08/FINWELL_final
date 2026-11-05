"""
Adapter that serves the React UI (FIN_well frontend) from the FastAPI pipeline.
Same response shapes the UI expects, backed by: ingestion pipeline -> MySQL/SQLite -> reconciliation -> engine -> Gemma.
Mounted at /ui-api. Single-user UI -> user_id from env UI_USER_ID (default 1).
"""
import os
import tempfile
import time
import uuid
from collections import defaultdict
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from analytics import engine
from services import analytics_service as svc

router = APIRouter()
UID = int(os.getenv("UI_USER_ID", "1"))


def _overrides():
    try:
        svc._query("CREATE TABLE IF NOT EXISTS status_overrides (transaction_id INT PRIMARY KEY, user_id INT, status VARCHAR(30), note VARCHAR(255))", fetch=False)
        return {r["transaction_id"]: r for r in svc._query("SELECT * FROM status_overrides WHERE user_id = %s", (UID,))}
    except Exception:
        return {}


def _tx():
    tx = svc.reconciled_transactions(UID)
    ov = _overrides()
    for t in tx:
        o = ov.get(t["transaction_id"])
        if o:
            t["status"], t["note"], t["confidence"] = o["status"], o["note"] or "Manual override", 1.0
    return tx


def _ui_tx(t):
    paired = None
    if "#" in (t.get("note") or ""):
        paired = t["note"].split("#")[1].split()[0]
    return {"id": str(t["transaction_id"]), "source": t["source"], "transaction_date": t["date"], "description": t["description"],
            "amount": t["amount"], "category": t["category"], "status": t["status"], "confidence": t["confidence"],
            "reconciliation_note": t.get("note") or "", "paired_transaction_id": paired, "merchant": t.get("merchant")}


def _report(tx):
    ie = engine.income_expense(tx)
    months = max(1, len({t["date"][:7] for t in tx if t["status"] == "Valid"}))
    loans = svc.fetch_loans(UID)
    debt = engine.outstanding_debt(loans, ie["income"] / months if ie["income"] else 0)
    ef = engine.emergency_fund(tx, svc.get_liquid_balance(UID)) if tx else {"months_covered": 0, "gap": 0, "liquid_balance": 0, "monthly_expenses": 0, "target_6_months": 0, "months_to_target": 0}
    health = engine.health_score(ie, debt, ef) if ie["income"] else {"score": 0, "components": {"savings": 0, "debt": 0, "emergency": 0}, "savings_rate_pct": 0, "debt_to_income_pct": 0, "emergency_months": 0, "tips": []}
    return ie, debt, ef, health, loans, months


def _summary(ie, tx, months):
    c = ie["status_counts"]
    per = lambda x: round(x / months)  # monthly averages for the UI cards
    return {"income": per(ie["income"]), "expenses": per(ie["expenses"]), "emi": per(ie["emi"]), "investments": per(ie["investments"]),
            "net_savings": per(ie["net_savings"]), "savings_rate_pct": ie["savings_rate_pct"],
            "naive_expenses_without_reconciliation": ie["naive_expenses"], "overcount_prevented": ie["overcount_prevented"],
            "by_category": ie["by_category"], "months_analyzed": months,
            "reconciled_breakdown": {"valid_count": c.get("Valid", 0), "duplicate_count": c.get("Duplicate", 0),
                                     "internal_transfer_count": c.get("Internal transfer", 0), "refunded_count": c.get("Refunded", 0), "total_count": len(tx)}}


def _health(h, ef):
    return {"score": h["score"], "savings_rate_pct": h["savings_rate_pct"], "savings_score": h["components"]["savings"],
            "debt_to_income_pct": h["debt_to_income_pct"], "debt_score": h["components"]["debt"],
            "emergency_fund_months": ef.get("months_covered", 0), "emergency_score": h["components"]["emergency"],
            "explanations": {
                "savings_rate": f"You save {h['savings_rate_pct']}% of income (target 20%+). Worth {h['components']['savings']}/40 points.",
                "debt_to_income": f"EMIs take {h['debt_to_income_pct']}% of income (healthy below 30%). Worth {h['components']['debt']}/30 points.",
                "emergency_fund": f"Liquid savings cover {ef.get('months_covered', 0)} months of expenses (target 6). Worth {h['components']['emergency']}/30 points.",
                "overall": " ".join(h.get("tips", [])) or "Your finances look balanced."}}


def _monthly(tx):
    m = defaultdict(lambda: {"income": 0.0, "expenses": 0.0})
    for t in tx:
        if t["status"] != "Valid":
            continue
        k = t["date"][:7]
        if t["amount"] > 0:
            m[k]["income"] += t["amount"]
        elif t["category"] != "Investment":
            m[k]["expenses"] -= t["amount"]
    out = []
    for k in sorted(m):
        label = datetime.strptime(k, "%Y-%m").strftime("%b %Y")
        out.append({"month": label, "income": round(m[k]["income"]), "expenses": round(m[k]["expenses"]), "savings": round(m[k]["income"] - m[k]["expenses"])})
    return out


def _pct(a, b):
    return round(100 * (a - b) / b, 1) if b else 0.0


@router.get("/overview")
def overview():
    tx = _tx()
    ie, debt, ef, health, loans, months = _report(tx)
    last = {}
    for t in sorted(tx, key=lambda x: x["date"]):
        if t.get("balance") is not None:
            last[t["source"]] = t["balance"]
    def acc_type(s):
        u = s.upper()
        return "credit_card" if "CARD" in u or "CREDIT" in u else "upi" if any(k in u for k in ["UPI", "GPAY", "PHONEPE", "PAYTM"]) else "savings"
    accounts = [{"id": f"acc_{i}", "user_id": str(UID), "account_name": s, "account_type": acc_type(s), "institution": s.split()[0],
                 "account_number_mask": "XXXX", "balance": round(last.get(s, 0))} for i, s in enumerate(sorted({t["source"] for t in tx}))]
    ui_loans = [{"id": f"loan_{i}", "name": l["name"], "lender": l["name"].split()[0], "principal": l["principal"], "outstanding_balance": l["principal"],
                 "annual_rate": l["rate"], "tenure_months": l["months_left"], "months_left": l["months_left"], "emi": d["emi"], "start_date": ""}
                for i, (l, d) in enumerate(zip(loans, debt["loans"]))]
    mt = _monthly(tx)
    a, b = (mt[-1], mt[-2]) if len(mt) >= 2 else ({"income": 0, "expenses": 0, "savings": 0},) * 2
    return {"user": {"id": str(UID), "name": "Demo User", "email": "demo@finwell.ai", "currency": "INR"},
            "accounts": accounts, "loans": ui_loans, "total_debt": debt["total_outstanding"],
            "summary": _summary(ie, tx, months), "health": _health(health, ef),
            "trends": {"income_change_pct": _pct(a["income"], b["income"]), "expenses_change_pct": _pct(a["expenses"], b["expenses"]),
                       "savings_change_pct": _pct(a["savings"], b["savings"]), "debt_change_pct": 0.0},
            "monthly_trend": mt,
            "recent_transactions": [_ui_tx(t) for t in sorted(tx, key=lambda x: x["date"], reverse=True)[:10]]}


@router.get("/analytics")
def analytics():
    tx = _tx()
    ie = engine.income_expense(tx)
    src = defaultdict(lambda: {"count": 0, "spend": 0.0})
    for t in tx:
        src[t["source"]]["count"] += 1
        if t["amount"] < 0 and t["status"] == "Valid":
            src[t["source"]]["spend"] += -t["amount"]
    return {"category_distribution": [{"name": k, "value": v} for k, v in ie["by_category"].items()],
            "monthly_trend": _monthly(tx), "source_breakdown": {k: {"count": v["count"], "spend": round(v["spend"])} for k, v in src.items()}}


@router.get("/transactions")
def transactions(source: str = None, category: str = None, status: str = None, search: str = None, limit: int = 200, offset: int = 0):
    tx = [_ui_tx(t) for t in sorted(_tx(), key=lambda x: x["date"], reverse=True)]
    if source: tx = [t for t in tx if t["source"] == source]
    if category: tx = [t for t in tx if t["category"] == category]
    if status: tx = [t for t in tx if t["status"] == status]
    if search: tx = [t for t in tx if search.lower() in t["description"].lower()]
    return {"transactions": tx[offset:offset + limit], "total": len(tx)}


class StatusIn(BaseModel):
    status: str
    note: str = None


@router.patch("/transactions/{tid}/status")
def update_status(tid: int, body: StatusIn):
    _overrides()
    svc._query("REPLACE INTO status_overrides (transaction_id, user_id, status, note) VALUES (%s, %s, %s, %s)",
               (tid, UID, body.status, body.note or "Manual override"), fetch=False)
    return {"success": True, "id": str(tid), "status": body.status}


@router.get("/reconciliation")
def reconciliation():
    tx = _tx()
    ie = engine.income_expense(tx)
    months = max(1, len({t["date"][:7] for t in tx if t["status"] == "Valid"}))
    flagged = [t for t in tx if t["status"] != "Valid"]
    audits = [{"id": f"audit_{t['transaction_id']}", "transaction_id": str(t["transaction_id"]), "rule_applied": t["status"],
               "new_status": t["status"], "previous_status": "Valid", "confidence": t["confidence"], "notes": t["note"],
               "description": t["description"], "amount": t["amount"], "source": t["source"], "transaction_date": t["date"]} for t in flagged]
    return {"summary": _summary(ie, tx, months), "audits": audits, "flagged_transactions": [_ui_tx(t) for t in flagged]}


@router.post("/reconciliation/run")
def run_reconciliation():
    try:
        svc._query("DELETE FROM status_overrides WHERE user_id = %s", (UID,), fetch=False)
    except Exception:
        pass
    tx = svc.reconciled_transactions(UID, persist=True)
    return {"success": True, "updated_count": len(tx), "audits_generated": sum(t["status"] != "Valid" for t in tx)}


class PrepayIn(BaseModel):
    principal: float
    annual_rate: float
    months_left: int
    lump_sum: float
    invest_return: float = 12.0
    tax_on_gains: float = 12.5


@router.post("/simulator/prepay-vs-invest")
def prepay(b: PrepayIn):
    r = engine.prepay_vs_invest(b.principal, b.annual_rate, b.months_left, b.lump_sum, b.invest_return, b.tax_on_gains)
    e, rr, g = r["emi"], b.annual_rate / 1200, b.invest_return / 1200
    sched, bo, bp, w = [], b.principal, b.principal - b.lump_sum, b.lump_sum
    for m in range(1, b.months_left + 1):
        bo = max(0, bo * (1 + rr) - e); bp = max(0, bp * (1 + rr) - e); w *= (1 + g)
        if m % 6 == 0 or m == b.months_left:
            sched.append({"month": m, "original_balance": round(bo), "prepaid_balance": round(bp), "investment_wealth": round(w)})
    return {"current_emi": e, "original_tenure_months": b.months_left, "revised_tenure_months": b.months_left - r["tenure_reduced_months"],
            "tenure_reduced_months": r["tenure_reduced_months"], "interest_saved_by_prepaying": r["interest_saved"],
            "prepay_total_benefit": r["prepay_benefit"], "invest_total_benefit_after_tax": r["invest_benefit"],
            "net_advantage": abs(r["prepay_benefit"] - r["invest_benefit"]), "better_option": r["better_option"],
            "breakeven_return_pct": r["breakeven_return_pct"],
            "assumptions": {"loan_rate_pa": b.annual_rate, "investment_return_pa": b.invest_return, "capital_gains_tax_pct": b.tax_on_gains,
                            "freed_emis_reinvested": True, "disclaimer": "Returns are not guaranteed. Computed by the deterministic engine, not the LLM. Not financial advice."},
            "amortization_schedule": sched}


class EmiIn(BaseModel):
    principal: float
    annual_rate: float
    months: int


@router.post("/simulator/emi")
def emi(b: EmiIn):
    a = engine.amortization(b.principal, b.annual_rate, b.months)
    return {"principal": b.principal, "annual_rate": b.annual_rate, "months": b.months, "emi": a["emi"],
            "total_repayment": a["total_paid"], "total_interest": a["total_interest"]}


class ChatIn(BaseModel):
    message: str


@router.post("/ai/chat")
def ai_chat(b: ChatIn):
    t0 = time.time()
    r = svc.chat(UID, b.message)
    tr = r["trace"]
    return {"answer": r["answer"], "model": r["mode"], "is_fallback": not r["mode"].startswith("Gemma"),
            "trace": {"tool": tr["tool"], "args": {**tr["args"], "selected_by": tr["selected_by"]}, "result": tr["result"],
                      "execution_time_ms": round((time.time() - t0) * 1000)},
            "timestamp": datetime.now().isoformat()}


@router.get("/ai/status")
def ai_status():
    s = svc.llm_status()
    return {"connected": s["online"], "models": s.get("installed", []), "url": svc.OLLAMA_URL, "model": s.get("model")}


@router.post("/upload")
async def upload(file: UploadFile = File(...), source: str = Form(None)):
    """PDF -> full ingestion pipeline; CSV -> CSV ingestion. Both land in the same tables and are reconciled."""
    name = Path(file.filename).name
    data = await file.read()
    if name.lower().endswith(".pdf"):
        from services.ingestion_service import ingest_document
        tmp = Path(tempfile.gettempdir()) / f"{uuid.uuid4().hex}.pdf"
        tmp.write_bytes(data)
        try:
            r = ingest_document(str(tmp), UID, original_filename=name)
        finally:
            tmp.unlink(missing_ok=True)
        if not r.get("success"):
            raise HTTPException(status_code=409 if r.get("is_duplicate") else 422, detail=r.get("message"))
        valid = r.get("stored_transaction_count", 0)
    elif name.lower().endswith(".csv"):
        fname = f"{source}.csv" if source and source.strip() else name
        r = svc.ingest_csv(UID, fname, data)
        if not r.get("success"):
            raise HTTPException(status_code=409, detail=r.get("message"))
        valid = r.get("valid_count", 0)
    else:
        raise HTTPException(status_code=400, detail="Upload a PDF bank statement or a CSV export.")
    svc.reconciled_transactions(UID, persist=True)
    return {"success": True, "filename": name, "valid_rows": valid, "document_type": r.get("document_type"), "details": r}


@router.post("/reset")
def reset():
    svc.reset_user(UID)
    try:
        svc._query("DELETE FROM status_overrides WHERE user_id = %s", (UID,), fetch=False)
    except Exception:
        pass
    results = svc.load_demo(UID)
    return {"success": True, "loaded": results}


@router.get("/sample/{name}")
def sample(name: str):
    from fastapi.responses import FileResponse
    p = (svc.SAMPLE_DIR / Path(name).name)
    if not p.exists():
        raise HTTPException(status_code=404, detail="Sample not found")
    return FileResponse(p, filename=p.name)
