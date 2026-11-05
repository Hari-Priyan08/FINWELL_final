"""Semantic search over uploaded document chunks (ChromaDB)."""
from fastapi import APIRouter, Query
from services import analytics_service as svc

router = APIRouter()


@router.get("/search")
def search(user_id: int = Query(..., gt=0), q: str = Query(..., min_length=2), n: int = 3):
    return {"success": True, "query": q, **svc.search_documents(user_id, q, n)}
