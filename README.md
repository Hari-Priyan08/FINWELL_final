![FinWell AI — excluding a duplicate reduces reported spending from ₹2,400 to ₹1,200](docs/finwell.svg)

<div align="center">

[![Engine tests](https://github.com/Hari-Priyan08/FINWELL_final/actions/workflows/engine.yml/badge.svg)](https://github.com/Hari-Priyan08/FINWELL_final/actions/workflows/engine.yml)

[Quick start](#run-locally) · [Demo walkthrough](#try-the-demo) · [Sample statements](sample_data/) · [Calculation engine](analytics/engine.py) · [API](api/routes/)

</div>

## What did I actually spend?

I built **FinWell AI** to answer a question that gets surprisingly hard when the same purchase appears in a bank statement and a payment app. FinWell brings the records together, flags possible overlaps for review and shows how they affect the cash left at the end of the month.

| In the dashboard | What you can do |
|---|---|
| **Import** | Bring in statement PDFs and transaction CSVs, then inspect the extracted records. |
| **Reconcile** | Review potential duplicates, refunds and transfers before counting expenses. |
| **Overview** | Compare income, spending, investments and available cash. |
| **Loan simulator** | Change an extra repayment and compare the schedule with the baseline. |
| **Local Q&A** | Ask Gemma to explain the numbers using the report and relevant document excerpts. |

## One purchase, two records

Say a ₹1,200 grocery purchase appears in both exports. Adding every debit would double the grocery bill. Here’s how the [tested example](tests/test_finwell_demo.py) treats each entry.

| Input | Treatment | Effect |
|---|---|---:|
| Salary credit | Income | +₹30,000 |
| Grocery payment | Expense | −₹1,200 |
| Same grocery payment in another source | Already flagged as duplicate | ₹0 |
| Investment purchase | Tracked separately | −₹2,000 |
| **Cash remaining** | **After spending and investment** | **₹26,800** |

**₹30,000 − ₹1,200 − ₹2,000 = ₹26,800.** The second grocery row is already marked as a duplicate in the test. This checks how the engine handles the flag. Matching accuracy needs a separate evaluation.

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

## How the app works

The React and TypeScript dashboard calls FastAPI. Python calculates the totals and repayment schedules. The optional local model explains those results, so the calculation tests run even when Ollama is offline.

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


---

Built by [Hari Priyan R](https://github.com/Hari-Priyan08) · [Explore the example data](sample_data/) · [View test runs](https://github.com/Hari-Priyan08/FINWELL_final/actions/workflows/engine.yml)
