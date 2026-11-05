# FinWell AI

Privacy-first financial intelligence: **Ingestion (PDF/CSV) → Reconciliation → MySQL + ChromaDB → Deterministic engine → GenAI explanation**.

## Run
1. Start MySQL and create the schema (safe to re-run):
   ```
   mysql -u root -p < database/schema.sql
   ```
2. Copy `.env.example` to `.env` (one folder above this project) and set your MySQL password.
3. Install and start:
   ```
   pip install -r requirements.txt
   uvicorn api.main:app --reload --port 8000
   ```
4. Open http://localhost:8000 (dashboard) · http://localhost:8000/docs (API).
   Click **Load sample** to run the sample PDF + CSVs through the pipeline.

Gemma (Stage 6): install Ollama and `ollama pull gemma3`. The app auto-detects the first installed Gemma model (override with `GEMMA_MODEL`). Gemma picks the tool and explains results; it never computes numbers.

No MySQL? Falls back to SQLite automatically (`data/finwell.db`). No ChromaDB? A built-in local vector store with the same API is used.

Pages: /dashboard · /ingestion · /reconciliation · /finances · /simulator · /assistant

## Pipeline → code
| Stage | Modules |
|---|---|
| 1-2 Ingestion | `pdf_extraction/` (validate, read, OCR, classify), `preprocessing/` (clean, parse, normalize, validate), `services/ingestion_service.py`; CSV sources via `analytics/csv_ingestion.py` |
| 3 Reconciliation | `analytics/reconciliation.py`: merchant normalization, classification, duplicates, internal transfers, refunds, confidence |
| 4 Storage | `mysql_pipeline/` (documents, transactions, loans, investments), `reconciliation_results`, `financial_summaries`; `chroma_pipeline/` for document chunks |
| 5 Engine | `analytics/engine.py`: income/expense, cash flow, outstanding debt, EMI/amortization, emergency fund, prepay vs invest (+ break-even) |
| 6 GenAI hook | `services/analytics_service.py`: intent → tool → Gemma explains (never computes); document questions answered from ChromaDB |

## API
`POST /api/upload` (PDF) · `POST /api/upload-csv` · `GET /api/documents` · `GET /api/transactions` · `GET /api/report` · `POST /api/simulate` · `GET /api/amortization` · `POST /api/loans` · `POST /api/settings` · `POST /api/chat` · `GET /api/search` · `POST /api/demo` · `POST /api/reset`  (all take `user_id`)

## UI
The React UI (frontend/, from FIN_well) is prebuilt in `frontend/dist` and served by FastAPI at http://localhost:8000
(pages: /overview /transactions /reconciliation /analytics /ai-assistant /simulator /reports /settings).
It talks to the `/ui-api` adapter (`api/routes/ui_compat.py`). Rebuild after UI changes: `cd frontend && npm install && npm run build`.
The previous lightweight dashboard is still at /classic.
