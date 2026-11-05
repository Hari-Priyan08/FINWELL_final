"""
Bridges the ingestion pipeline (MySQL) with Stage 3 (reconciliation) and Stage 5 (deterministic engine),
plus the Stage 6 hook (intent -> tool -> Gemma explanation, RAG over ChromaDB for document questions).
"""
import hashlib, json, os, re
from datetime import date
from pathlib import Path

from mysql_pipeline.db import get_db_connection
from analytics import reconciliation, engine, csv_ingestion

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DIR = PROJECT_ROOT / "sample_data"


# ------------------------------------------------------------------ MySQL helpers
def _query(sql, params=(), fetch=True, many=False):
    conn = get_db_connection()
    if conn is None:
        raise RuntimeError("Could not connect to MySQL. Check .env and that the MySQL server is running.")
    try:
        cur = conn.cursor(dictionary=True)
        if many:
            cur.executemany(sql, params)
        else:
            cur.execute(sql, params)
        rows = cur.fetchall() if fetch else None
        conn.commit()
        last = cur.lastrowid
        cur.close()
        return rows if fetch else last
    finally:
        if conn.is_connected():
            conn.close()


def _source_name(filename, doc_type):
    stem = re.sub(r"\.(pdf|csv)$", "", filename or "Document", flags=re.I)
    stem = re.sub(r"[_\-]+", " ", stem).strip().title()
    return stem or (doc_type or "Document").replace("_", " ").title()


def fetch_transactions(user_id):
    """Pull all completed-document transactions for a user and convert to the engine schema."""
    rows = _query(
        """SELECT t.transaction_id, t.transaction_date, t.description, t.debit, t.credit, t.balance,
                  t.document_id, d.original_filename, d.document_type
           FROM transactions t LEFT JOIN documents d ON d.document_id = t.document_id
           WHERE t.user_id = %s ORDER BY t.transaction_date, t.transaction_id""",
        (user_id,),
    )
    out = []
    for r in rows:
        debit, credit = float(r["debit"] or 0), float(r["credit"] or 0)
        amount = round(credit - debit, 2)
        if amount == 0 or not r["transaction_date"]:
            continue
        out.append({
            "transaction_id": r["transaction_id"],
            "date": str(r["transaction_date"])[:10],
            "description": r["description"] or "UNKNOWN",
            "amount": amount,
            "balance": float(r["balance"]) if r["balance"] is not None else None,
            "source": _source_name(r["original_filename"], r["document_type"]),
            "document_id": r["document_id"],
        })
    return out


def fetch_loans(user_id):
    rows = _query("SELECT * FROM loans WHERE user_id = %s", (user_id,))
    loans, today = [], date.today()
    for r in rows:
        if not r.get("principal_amount") or not r.get("interest_rate"):
            continue
        end = r.get("loan_end_date")
        if isinstance(end, str):
            end = date.fromisoformat(end[:10])
        months = max(1, (end.year - today.year) * 12 + (end.month - today.month)) if end else 120
        loans.append({"name": f"{r.get('lender_name') or 'Loan'} {r.get('loan_type') or ''}".strip(),
                      "principal": float(r["principal_amount"]), "rate": float(r["interest_rate"]), "months_left": months})
    return loans


def get_liquid_balance(user_id):
    try:
        r = _query("SELECT liquid_balance FROM user_settings WHERE user_id = %s", (user_id,))
        return float(r[0]["liquid_balance"]) if r and r[0]["liquid_balance"] is not None else None
    except Exception:
        return None


def set_liquid_balance(user_id, value):
    _query("REPLACE INTO user_settings (user_id, liquid_balance) VALUES (%s, %s)", (user_id, value), fetch=False)


def add_loan(user_id, name, principal, rate, months_left, loan_type="Loan"):
    today = date.today()
    y, m = divmod(today.month - 1 + int(months_left), 12)
    end = date(today.year + y, m + 1, min(today.day, 28))
    emi = engine.emi(principal, rate, int(months_left))
    _query("""INSERT INTO loans (user_id, document_id, lender_name, loan_type, principal_amount, interest_rate,
              loan_start_date, loan_end_date, monthly_emi) VALUES (%s, NULL, %s, %s, %s, %s, %s, %s, %s)""",
           (user_id, name, loan_type, principal, rate, today, end, emi), fetch=False)


def _save_reconciliation(user_id, tx):
    try:
        _query("""REPLACE INTO reconciliation_results (transaction_id, user_id, merchant, category, status, confidence, note)
                  VALUES (%s, %s, %s, %s, %s, %s, %s)""",
               [(t["transaction_id"], user_id, t["merchant"], t["category"], t["status"], t["confidence"], t["note"]) for t in tx],
               fetch=False, many=True)
    except Exception as e:
        print(f"[analytics] reconciliation_results not saved: {e}")


def _save_summary(user_id, report):
    try:
        _query("INSERT INTO financial_summaries (user_id, health_score, data) VALUES (%s, %s, %s)",
               (user_id, report["health"]["score"], json.dumps({"summary": report["summary"], "health": report["health"]})), fetch=False)
    except Exception as e:
        print(f"[analytics] summary not saved: {e}")


# ------------------------------------------------------------------ Stage 3 + 5
def reconciled_transactions(user_id, persist=True):
    rows = fetch_transactions(user_id)
    tx = reconciliation.reconcile(rows)
    for t, r in zip(tx, rows):  # keep MySQL ids
        t["transaction_id"], t["document_id"] = r["transaction_id"], r["document_id"]
    if persist and tx:
        _save_reconciliation(user_id, tx)
    return tx


def build_report(user_id, persist=True):
    tx = reconciled_transactions(user_id, persist)
    ie = engine.income_expense(tx)
    months = max(1, len({t["date"][:7] for t in tx if t["status"] == "Valid"}))
    debt = engine.outstanding_debt(fetch_loans(user_id), ie["income"] / months if ie["income"] else 0)
    ef = engine.emergency_fund(tx, get_liquid_balance(user_id)) if tx else {"monthly_expenses": 0, "liquid_balance": 0, "months_covered": 0, "target_6_months": 0, "gap": 0, "months_to_target": 0}
    health = engine.health_score(ie, debt, ef) if ie["income"] else {"score": 0, "components": {"savings": 0, "debt": 0, "emergency": 0}, "savings_rate_pct": 0, "debt_to_income_pct": 0, "emergency_months": 0, "tips": ["Upload statements to compute your health score."]}
    sources = sorted({t["source"] for t in tx})
    report = {"user_id": user_id, "transaction_count": len(tx), "sources": sources, "summary": ie,
              "cash_flow": engine.cash_flow(tx), "debt": debt, "emergency_fund": ef, "health": health}
    if persist and tx:
        _save_summary(user_id, report)
    return report


# ------------------------------------------------------------------ CSV sources (UPI apps, card exports) -> same MySQL tables
def ingest_csv(user_id, filename, data):
    rows, rep = csv_ingestion.ingest(filename, data)
    file_hash = hashlib.sha256(data).hexdigest()
    if _query("SELECT document_id FROM documents WHERE user_id=%s AND file_hash=%s", (user_id, file_hash)):
        return {"success": False, "message": f"{filename} was already uploaded.", "is_duplicate": True}
    doc_id = _query("""INSERT INTO documents (user_id, original_filename, stored_filename, file_path, file_hash, document_type,
                       page_count, processing_status) VALUES (%s,%s,%s,%s,%s,%s,%s,%s)""",
                    (user_id, filename, filename, "", file_hash, "csv_statement", 0, "completed"), fetch=False)
    if rows:
        _query("""INSERT INTO transactions (user_id, document_id, transaction_date, description, debit, credit, balance)
                  VALUES (%s,%s,%s,%s,%s,%s,%s)""",
               [(user_id, doc_id, r["date"], r["description"], -r["amount"] if r["amount"] < 0 else None,
                 r["amount"] if r["amount"] > 0 else None, r.get("balance")) for r in rows], fetch=False, many=True)
    return {"success": True, "document_id": doc_id, "filename": filename, "document_type": "csv_statement",
            "parsed_count": rep["extracted"], "valid_count": rep["valid"], "invalid_count": rep["skipped"], "issues": rep["issues"]}


def load_demo(user_id):
    """Loads sample sources: the HDFC PDF goes through the full ingestion pipeline; CSVs through ingest_csv."""
    from services.ingestion_service import ingest_document
    results = []
    for f in sorted(SAMPLE_DIR.iterdir()):
        if f.suffix.lower() == ".pdf":
            r = ingest_document(str(f), user_id)
            if r.get("success") and r.get("stored_transaction_count", 0) == 0 or (not r.get("success") and not r.get("is_duplicate")):
                # pipeline couldn't parse this layout -> fall back to the analytics PDF parser
                rows, rep = csv_ingestion.ingest(f.name, f.read_bytes())
                doc_id = r.get("document_id")
                if doc_id and rows:
                    _query("""INSERT INTO transactions (user_id, document_id, transaction_date, description, debit, credit, balance)
                              VALUES (%s,%s,%s,%s,%s,%s,%s)""",
                           [(user_id, doc_id, x["date"], x["description"], -x["amount"] if x["amount"] < 0 else None,
                             x["amount"] if x["amount"] > 0 else None, x.get("balance")) for x in rows], fetch=False, many=True)
                    _query("UPDATE documents SET processing_status='completed', error_message=NULL WHERE document_id=%s", (doc_id,), fetch=False)
                    r = {**r, "success": True, "fallback_parser": True, "stored_transaction_count": len(rows)}
            results.append({"file": f.name, **{k: r.get(k) for k in ("success", "document_type", "stored_transaction_count", "message", "fallback_parser")}})
        elif f.suffix.lower() == ".csv":
            r = ingest_csv(user_id, f.name, f.read_bytes())
            results.append({"file": f.name, **r})
    if not fetch_loans(user_id):
        add_loan(user_id, "SBI", 2500000, 8.5, 180, "Home Loan")
        add_loan(user_id, "HDFC", 450000, 9.5, 36, "Car Loan")
    if get_liquid_balance(user_id) is None:
        set_liquid_balance(user_id, 150000)
    return results


def reset_user(user_id):
    for t in ["reconciliation_results", "financial_summaries", "transactions", "loans", "user_settings", "documents"]:
        try:
            _query(f"DELETE FROM {t} WHERE user_id = %s", (user_id,), fetch=False)
        except Exception as e:
            print(f"[analytics] reset {t}: {e}")
    try:
        from chroma_pipeline.vector_store import get_or_create_collection
        get_or_create_collection().delete(where={"user_id": int(user_id)})
    except Exception as e:
        print(f"[analytics] chroma reset: {e}")


# ------------------------------------------------------------------ Stage 6 hook
def route(user_id, q):
    ql = q.lower().replace(",", "")
    rate = re.search(r"(\d+\.?\d*)\s*%", ql); mo = re.search(r"(\d+)\s*months?", ql); yr = re.search(r"(\d+)\s*(years?|yrs?)", ql)
    big = sorted([float(x) for x in re.findall(r"\d+\.?\d*", ql) if float(x) >= 10000], reverse=True)
    rate = float(rate.group(1)) if rate else None
    months = int(mo.group(1)) if mo else (int(yr.group(1)) * 12 if yr else None)
    if re.search(r"prepay|lump|invest", ql):
        a = dict(principal=big[0] if big else 2500000, annual_rate=rate or 8.5, months_left=months or 180, lump_sum=big[1] if len(big) > 1 else 300000)
        return "prepay_vs_invest", a, engine.prepay_vs_invest(**a)
    if "emi" in ql or "amortiz" in ql:
        a = dict(principal=big[0] if big else 1000000, annual_rate=rate or 9, months=months or 120)
        r = engine.amortization(**a); r.pop("schedule"); return "amortization", a, r
    rep = build_report(user_id, persist=False)
    if re.search(r"emergency|buffer", ql): return "emergency_fund", {}, rep["emergency_fund"]
    if re.search(r"debt|loan|owe", ql): return "outstanding_debt", {}, rep["debt"]
    if re.search(r"cash ?flow|fixed|discretionary", ql): return "cash_flow", {}, rep["cash_flow"]
    if re.search(r"health|score|doing", ql): return "health_score", {}, rep["health"]
    if re.search(r"spend|expense|income|sav|money|summary", ql): return "income_expense", {}, rep["summary"]
    return "document_search", {"query": q}, search_documents(user_id, q)


def search_documents(user_id, q, n=3):
    try:
        from chroma_pipeline.vector_store import search_document_chunks
        r = search_document_chunks(q, user_id, n_results=n)
        return {"matches": [{"text": m["text"][:600], "document_id": m["metadata"].get("document_id"), "distance": round(m["distance"], 3)}
                            for m in r.get("results", [])]}
    except Exception as e:
        return {"matches": [], "error": str(e)}


OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434").rstrip("/")
GEMMA_MODEL = os.environ.get("GEMMA_MODEL", "")
TOOLS = {
    "income_expense": "income, expenses, savings rate, spending by category, double-count removed",
    "cash_flow": "monthly inflow/outflow, fixed vs discretionary spending",
    "outstanding_debt": "loans, total debt, EMIs, debt-to-income",
    "emergency_fund": "months of expenses covered by savings, gap to 6-month target",
    "health_score": "overall financial health score 0-100 with tips",
    "prepay_vs_invest": "compare prepaying a loan vs investing a lump sum; args principal, annual_rate, months_left, lump_sum, invest_return",
    "amortization": "EMI and total interest for a loan; args principal, annual_rate, months",
    "document_search": "questions about the content of uploaded statements (account number, period, specific entries)",
}


def _http_json(path, payload=None, timeout=90):
    import urllib.request
    req = urllib.request.Request(f"{OLLAMA_URL}{path}", headers={"Content-Type": "application/json"},
                                 data=json.dumps(payload).encode() if payload is not None else None)
    return json.loads(urllib.request.urlopen(req, timeout=timeout).read())


def _model():
    """Use GEMMA_MODEL if set, else the first installed model whose name contains 'gemma'."""
    if GEMMA_MODEL:
        return GEMMA_MODEL
    names = [m["name"] for m in _http_json("/api/tags", timeout=3).get("models", [])]
    gem = [n for n in names if "gemma" in n.lower()]
    if not (gem or names):
        raise RuntimeError("No Ollama models installed")
    return (gem or names)[0]


def llm_status():
    try:
        names = [m["name"] for m in _http_json("/api/tags", timeout=3).get("models", [])]
        model = _model()
        return {"online": True, "model": model, "installed": names}
    except Exception as e:
        return {"online": False, "model": None, "error": str(e)}


def _ollama(prompt, as_json=False):
    model = _model()
    body = {"model": model, "prompt": prompt, "stream": False, "options": {"temperature": 0}}
    if as_json:
        body["format"] = "json"
    return _http_json("/api/generate", body)["response"], model


def gemma_select_tool(question):
    """Stage 6: Gemma picks the tool + arguments (function calling). Returns (tool, args) or None."""
    prompt = ("You are the tool router for FinWell AI. Pick exactly one tool for the user's question and extract numeric arguments "
              "(rupee amounts as plain numbers, rates in percent, durations in months). Reply ONLY with JSON: "
              '{"tool": "<name>", "args": {...}}.\nTools:\n' + "\n".join(f"- {k}: {v}" for k, v in TOOLS.items()) +
              f"\nQuestion: {question}")
    raw, _ = _ollama(prompt, as_json=True)
    data = json.loads(raw[raw.find("{"):raw.rfind("}") + 1])
    tool = data.get("tool")
    if tool not in TOOLS:
        return None
    args = {k: float(v) for k, v in (data.get("args") or {}).items() if isinstance(v, (int, float, str)) and str(v).replace(".", "", 1).isdigit()}
    return tool, args


def run_tool(user_id, tool, args, question):
    if tool == "prepay_vs_invest":
        a = dict(principal=args.get("principal", 2500000), annual_rate=args.get("annual_rate", 8.5),
                 months_left=int(args.get("months_left", 180)), lump_sum=args.get("lump_sum", 300000), invest_return=args.get("invest_return", 12.0))
        return a, engine.prepay_vs_invest(**a)
    if tool == "amortization":
        a = dict(principal=args.get("principal", 1000000), annual_rate=args.get("annual_rate", 9), months=int(args.get("months", 120)))
        r = engine.amortization(**a); r.pop("schedule"); return a, r
    if tool == "document_search":
        return {"query": question}, search_documents(user_id, question)
    rep = build_report(user_id, persist=False)
    key = {"income_expense": "summary", "cash_flow": "cash_flow", "outstanding_debt": "debt", "emergency_fund": "emergency_fund", "health_score": "health"}[tool]
    return {}, rep[key]


def template(tool, r):
    f = lambda x: f"₹{(x or 0):,.0f}"
    if tool == "document_search":
        if not r.get("matches"): return "I couldn't find that in your uploaded documents."
        return "From your documents:\n\n" + "\n\n".join(f"> {m['text'][:300]}… *(document #{m['document_id']})*" for m in r["matches"][:2])
    return {
        "prepay_vs_invest": lambda: f"**{r['better_option']}** looks better. Prepaying cuts {r['tenure_reduced_months']} months and saves {f(r['interest_saved'])} interest (benefit {f(r['prepay_benefit'])}) vs {f(r['invest_benefit'])} post-tax from investing. Break-even return: {r['breakeven_return_pct']}%.",
        "amortization": lambda: f"EMI **{f(r['emi'])}/month** for {r['months']} months; total interest {f(r['total_interest'])}.",
        "emergency_fund": lambda: f"Your liquid balance {f(r['liquid_balance'])} covers **{r['months_covered']} months** of expenses. Target {f(r['target_6_months'])}; gap {f(r['gap'])} (~{r['months_to_target']} months at current savings pace).",
        "outstanding_debt": lambda: f"Total outstanding debt **{f(r['total_outstanding'])}**, EMIs {f(r['total_emi'])}/month ({r['debt_to_income_pct']}% of income, {r['status']}). Interest still to pay: {f(r['interest_remaining'])}.",
        "cash_flow": lambda: f"Fixed costs are {r['fixed_pct']}% of spending ({f(r['fixed_expenses'])} fixed vs {f(r['discretionary_expenses'])} discretionary).",
        "health_score": lambda: f"Financial health **{r['score']}/100**. " + " ".join(r.get("tips", [])),
    }.get(tool, lambda: f"Income {f(r.get('income'))}, real expenses {f(r.get('expenses'))}, savings rate {r.get('savings_rate_pct')}%. Reconciliation removed {f(r.get('overcount_prevented'))} of double-counted spend.")()


def chat(user_id, question, use_llm=True):
    """Gemma selects the tool (fallback: rule router) -> Python computes -> Gemma explains (fallback: template)."""
    selected_by, tool, args = "rules", None, {}
    if use_llm:
        try:
            picked = gemma_select_tool(question)
            if picked:
                tool, args = picked; selected_by = "gemma"
        except Exception:
            pass
    if tool:
        args, result = run_tool(user_id, tool, args, question)
    else:
        tool, args, result = route(user_id, question)
    text, mode = None, "Deterministic template (Gemma offline)"
    if use_llm:
        if tool == "document_search":
            prompt = (f"You are FinWell AI. Answer using ONLY these excerpts from the user's financial documents. "
                      f"If the answer is not there, say so. Be brief.\nQuestion: {question}\nExcerpts: {json.dumps(result)}")
        else:
            prompt = (f"You are FinWell AI, an Indian personal-finance assistant. Explain the tool result in 3-5 short sentences using Rs. "
                      f"Use ONLY numbers in the JSON; never compute new numbers. Mention assumptions. Not financial advice.\n"
                      f"Question: {question}\nTool: {tool}\nResult: {json.dumps(result, default=str)}")
        try:
            text, model = _ollama(prompt)
            mode = f"Gemma ({model})"
        except Exception:
            pass
    return {"answer": text or template(tool, result), "mode": mode,
            "trace": {"tool": tool, "selected_by": selected_by, "args": args, "result": result}}
