"""Reconciled transactions (Stage 3 output) for a user."""
from fastapi import APIRouter, HTTPException, Query
from services import analytics_service as svc

router = APIRouter()


@router.get("/transactions")
def get_transactions(user_id: int = Query(..., gt=0)):
    try:
        tx = svc.reconciled_transactions(user_id, persist=False)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"success": True, "user_id": user_id, "count": len(tx), "transactions": tx}
