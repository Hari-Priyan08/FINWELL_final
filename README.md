# FinWell AI

[![Engine tests](https://github.com/Hari-Priyan08/FINWELL_final/actions/workflows/engine.yml/badge.svg)](https://github.com/Hari-Priyan08/FINWELL_final/actions/workflows/engine.yml)

**Personal finance dashboard** &nbsp; / &nbsp; React · FastAPI · Python · Ollama

One purchase can appear in both a bank statement and a payment app. FinWell brings those records together, flags overlaps and shows how much the difference changes a monthly report.

[Run locally](#run-locally) · [Try the demo](#try-the-demo) · [Calculation engine](analytics/engine.py) · [API routes](api/routes/)

## Follow the money

A synthetic example from the [regression tests](tests/test_finwell_demo.py) shows why reconciliation comes before reporting.

| Input | Treatment | Effect |
|---|---|---:|
| Salary credit | Income | +₹30,000 |
| Grocery payment | Expense | −₹1,200 |
| Same grocery payment in another source | Already flagged as duplicate | ₹0 |
| Investment purchase | Tracked separately | −₹2,000 |
| **Cash remaining** | **After spending and investment** | **₹26,800** |

Without the duplicate flag, spending would appear to be ₹2,400. The test starts with classified records and checks the arithmetic. It does not measure duplicate detection accuracy.

```mermaid
flowchart TD
    A["Statement PDF"] --> C["Normalize transactions"]
    B["Bank or payment CSV"] --> C
    C --> D["Reconcile merchants, transfers and refunds"]
    D --> E["Python calculations"]
    E --> F["React dashboard"]
    E --> G["Gemma explanations"]
    A --> H["Searchable document chunks"]
    H --> G
```

## Run locally

Use Python 3.12 in a clean environment. The repository includes a built frontend.

```sh
git clone https://github.com/Hari-Priyan08/FINWELL_final.git
cd FINWELL_final
python -m venv .venv
```

Activate with `.venv\Scripts\Activate.ps1` in Windows PowerShell or `source .venv/bin/activate` on Linux and macOS.

```sh
python -m pip install -r requirements.txt
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

Open [Overview](http://127.0.0.1:8000/overview), [classic dashboard](http://127.0.0.1:8000/classic) or [API docs](http://127.0.0.1:8000/docs).

## Try the demo

1. Use an empty local demo workspace and the [sample files](sample_data/). The demo route writes records and creates example loans.
2. In the API docs, call `POST /api/demo` with a fresh positive `user_id`. Use that same ID for `GET /api/report`.
3. Compare the reconciliation view with the report. Inspect a flagged transaction before trusting the totals.
4. Open the simulator and change the additional repayment amount. Compare the repayment schedules before asking the assistant to explain the result.

**Use synthetic data.** This prototype allows broad CORS access and uses numeric user IDs. Keep the service on localhost. Do not publish statements, databases, credentials or extracted document text.

### Optional services

| Capability | Setup |
|---|---|
| Local explanations | Start Ollama, run `ollama pull gemma3:4b` and check `GET /api/llm/status`. Override model selection with `GEMMA_MODEL`. |
| Storage | SQLite fallback uses `data/finwell.db`. For MySQL, load [schema.sql](database/schema.sql) and review [.env.example](.env.example) before configuring local values. |
| Document search | [Vector storage](chroma_pipeline/vector_store.py) supports a local fallback when ChromaDB is unavailable. |
| Frontend changes | Run `npm ci` and `npm run build` inside [frontend](frontend/). FastAPI serves the build through [api/main.py](api/main.py). |

## Verify the numbers

```sh
python -m unittest discover -s tests -p test_finwell_demo.py -v
```

These three checks cover duplicate exclusion, investment accounting, zero-interest repayments and one month of interest. They run without a database or model server.

| Question | Implementation |
|---|---|
| How do documents become records? | [PDF extraction](pdf_extraction/) · [Preprocessing](preprocessing/) · [CSV ingestion](analytics/csv_ingestion.py) |
| Which transactions count? | [Reconciliation](analytics/reconciliation.py) |
| Where are EMI, cash flow and emergency reserves calculated? | [Deterministic engine](analytics/engine.py) |
| How do explanations reach the UI? | [Analytics service](services/analytics_service.py) · [UI adapter](api/routes/ui_compat.py) |

FinWell is a prototype for exploring and reconciling financial data. Its scenarios depend on the supplied inputs and assumptions.
