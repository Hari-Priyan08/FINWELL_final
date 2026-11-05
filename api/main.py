from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from api.routes.upload import router as upload_router
from api.routes.documents import router as documents_router
from api.routes.transactions import router as transactions_router
from api.routes.search import router as search_router
from api.routes.analytics import router as analytics_router
from api.routes.ui_compat import router as ui_router

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"

app = FastAPI(
    title="FinWell AI API",
    description="Ingestion (PDF/CSV) -> Reconciliation -> MySQL/ChromaDB -> Deterministic engine -> GenAI explanation.",
    version="1.1.0",
)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


UI_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
UI_PAGES = ["/", "/overview", "/transactions", "/reconciliation", "/analytics", "/ai-assistant", "/simulator", "/reports", "/settings"]
CLASSIC_PAGES = ["/classic", "/dashboard", "/ingestion", "/finances", "/assistant"]


def classic_dashboard():
    return FileResponse(STATIC_DIR / "index.html")


def react_ui():
    index = UI_DIST / "index.html"
    return FileResponse(index if index.exists() else STATIC_DIR / "index.html")


for _page in CLASSIC_PAGES:
    app.add_api_route(_page, classic_dashboard, include_in_schema=False, methods=["GET"])
for _page in UI_PAGES:
    app.add_api_route(_page, react_ui, include_in_schema=False, methods=["GET"])
if (UI_DIST / "assets").exists():
    from fastapi.staticfiles import StaticFiles
    app.mount("/assets", StaticFiles(directory=UI_DIST / "assets"), name="assets")


@app.on_event("startup")
def seed_demo_if_empty():
    """First run: load the sample statements so the UI has data."""
    try:
        from services import analytics_service as svc
        from api.routes.ui_compat import UID
        if not svc.fetch_transactions(UID):
            svc.load_demo(UID)
    except Exception as error:
        print(f"Demo seed skipped: {error}")


@app.get("/health", tags=["Health"])
def health_check():
    from mysql_pipeline.db import test_db_connection
    db = test_db_connection()
    return {"success": True, "status": "healthy", "mysql": db.get("success"), "database": db.get("database"), "mysql_message": db.get("message")}


# Stage 1-2: PDF upload and ingestion pipeline
app.include_router(upload_router, prefix="/api", tags=["Document Upload"])
# Stored documents
app.include_router(documents_router, prefix="/api", tags=["Documents"])
# Stage 3: reconciled transactions
app.include_router(transactions_router, prefix="/api", tags=["Transactions"])
# ChromaDB semantic search
app.include_router(search_router, prefix="/api", tags=["Search"])
# Stage 3/5/6: report, engine tools, chat, CSV sources, demo
app.include_router(analytics_router, prefix="/api", tags=["Analytics"])
# React UI adapter (FIN_well frontend contract)
app.include_router(ui_router, prefix="/ui-api", tags=["UI"])
