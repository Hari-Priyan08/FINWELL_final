"""Stage 3/5/6 endpoints: reconciliation report, engine tools, AI chat."""
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel

from analytics import engine
from services import analytics_service as svc

router = APIRouter()


def _safe(fn, *a, **k):
    try:
        return fn(*a, **k)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")


@router.get("/report")
def report(user_id: int = Query(..., gt=0)):
    """Full financial report: income/expense, cash flow, debt, emergency fund, health score."""
    return _safe(svc.build_report, user_id)


class SimulateIn(BaseModel):
    principal: float = 2500000
    rate: float = 8.5
    months: int = 180
    lump: float = 300000
    ret: float = 12.0


@router.post("/simulate")
def simulate(body: SimulateIn):
    return engine.prepay_vs_invest(body.principal, body.rate, body.months, body.lump, body.ret)


@router.get("/amortization")
def amortization(principal: float = 1000000, rate: float = 9, months: int = 120):
    return engine.amortization(principal, rate, months)


class LoanIn(BaseModel):
    user_id: int
    name: str = "Loan"
    principal: float
    rate: float
    months_left: int
    loan_type: str = "Loan"


@router.post("/loans")
def add_loan(body: LoanIn):
    _safe(svc.add_loan, body.user_id, body.name, body.principal, body.rate, body.months_left, body.loan_type)
    return _safe(svc.build_report, body.user_id)


class SettingsIn(BaseModel):
    user_id: int
    liquid_balance: float


@router.post("/settings")
def settings(body: SettingsIn):
    _safe(svc.set_liquid_balance, body.user_id, body.liquid_balance)
    return _safe(svc.build_report, body.user_id)


class ChatIn(BaseModel):
    user_id: int
    question: str
    use_llm: bool = True


@router.post("/chat")
def chat(body: ChatIn):
    return _safe(svc.chat, body.user_id, body.question, body.use_llm)


@router.post("/upload-csv")
async def upload_csv(user_id: int = Form(...), file: UploadFile = File(...)):
    """CSV sources (UPI app / card exports) go into the same MySQL tables as parsed PDFs."""
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted here.")
    r = _safe(svc.ingest_csv, user_id, file.filename, await file.read())
    if not r.get("success"):
        raise HTTPException(status_code=409, detail=r.get("message"))
    return r


@router.post("/demo")
def demo(user_id: int = Query(..., gt=0)):
    """Load sample sources (1 PDF through the full pipeline + 3 CSVs) and default loans."""
    results = _safe(svc.load_demo, user_id)
    return {"ingestion": results, "report": _safe(svc.build_report, user_id)}


@router.post("/reset")
def reset(user_id: int = Query(..., gt=0)):
    _safe(svc.reset_user, user_id)
    return {"success": True}


@router.get("/llm/status")
def llm_status():
    """Is Gemma (Ollama) reachable, and which model is used."""
    from chroma_pipeline import vector_store
    return {**svc.llm_status(), "vector_store": vector_store.VECTOR_BACKEND}
