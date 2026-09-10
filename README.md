# RailOpt AI

**AI-Powered Automatic Block Planning for Maximizing Asset Availability**
Krantivira Sangolli Rayanna Bengaluru City Junction (KSR Bengaluru City Junction) — Station Code **SBC**

> ⚠️ **This is a hackathon prototype.** All asset, defect, timetable, and forecast data is
> **SYNTHETIC / DEMONSTRATION DATA**, generated locally with a fixed random seed. The
> application has **no real-time connection** to any TMS, SMMS, TDMS, COA, or other Indian
> Railways / South Western Railway system, and issues **no real operational instructions** for
> controlling railway infrastructure. The station name, code (SBC), and approximate coordinates
> are real public facts used only to give the demo a realistic setting — the corridor names
> ("SBC North Approach", "Yard Zone A", etc.) and the map are illustrative/schematic, not the
> real track layout.

---

## 1. What this is

A working, end-to-end decision-support pipeline:

```
Synthetic TMS/SMMS/TDMS/COA data
        → SQLite Common Maintenance Database
        → AI Priority Engine (transparent weighted scoring)
        → Demo ML asset-risk model (scikit-learn gradient boosting)
        → Train-conflict / impact scoring
        → Google OR-Tools CP-SAT block optimizer (with a real, constraint-respecting
          greedy fallback if ortools isn't installed)
        → FastAPI endpoints
        → React + TypeScript + Tailwind dashboard
```

Every number on the dashboard (KPIs, priority scores, ML predictions, optimized schedule,
manual-vs-AI comparison) is **computed from the generated dataset at request time** — nothing
is hard-coded.

## 2. Project structure

```
railopt-ai/
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py              FastAPI app + all /api endpoints
│       ├── database.py          SQLite schema + read/write helpers
│       ├── data_generator.py    Synthetic TMS/SMMS/TDMS/COA data generator (seeded)
│       ├── priority_engine.py   0–100 weighted priority scoring + explanations
│       ├── ml_risk_model.py     Demo failure-probability ML model
│       ├── optimizer.py         OR-Tools CP-SAT model + greedy fallback
│       └── kpi_simulation.py    Dashboard KPIs + Manual-vs-AI simulation
└── frontend/
    └── src/
        ├── pages/                Dashboard, Maintenance, Blocks, Weekly, Monthly,
        │                         AI Recommendations, Simulation, Assets, Zone Map,
        │                         Data Integration, Presentation
        └── components/           Layout/nav, KPI cards, Why-panel, Run-optimization button
```

## 3. Install & run

### Backend

```bash
cd railopt-ai/backend
python3 -m venv venv && source venv/bin/activate      # optional but recommended
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API is now live at `http://localhost:8000` (docs at `http://localhost:8000/docs`).
On first request it auto-generates the synthetic dataset (250 assets, 1,000 tasks, 30 days of
trains/blocks/forecast) with a fixed seed, so results are reproducible. You can also trigger
this manually:

```bash
curl -X POST http://localhost:8000/api/generate-data
```

If `ortools` fails to install on your machine (it needs a supported Python version/platform),
the app **automatically falls back** to a deterministic, constraint-respecting greedy scheduler
so the rest of the app keeps working — the API response's `engine` field tells you which one ran.

### Frontend

```bash
cd railopt-ai/frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` to `localhost:8000` — set
`vite.config.ts`'s proxy target if you run the backend on a different host/port.

### One-command demo flow

1. Open the app → **Dashboard**.
2. Click **Generate Demo Data** (or it auto-generates on first load).
3. Click **Run AI Optimization** — watch the progress animation, then the KPI cards, block
   plan, and recommendations populate from the real optimizer output.
4. Visit **AI Recommendations** and click **Why?** on any block to see the plain-language
   explanation.
5. Visit **Manual vs AI** to see the before/after comparison, computed dynamically from the
   same schedule.

## 4. The AI priority engine (`priority_engine.py`)

Every maintenance task gets a 0–100 score:

```
Priority = 0.25 × Asset Criticality
         + 0.20 × Urgency
         + 0.20 × Failure Risk
         + 0.20 × Safety Risk
         + 0.10 × Asset Impact
         + 0.05 × Overdue Score
```

All six inputs are normalized to 0–100 first. Weights are configurable (passed through to
`/api/optimize`). Each task carries a `priority_breakdown` (the six sub-scores) and a
`priority_reasons` list (e.g. "Critical asset", "Maintenance overdue by 22 days") so the UI can
show *why* a task ranked where it did — this is not an LLM explanation, it's the literal
contributing factors.

## 5. The demo ML model (`ml_risk_model.py`)

A scikit-learn gradient-boosted model trained **on the synthetic asset table itself** (age,
previous failures, maintenance frequency, health score, defect count, overdue days,
criticality) predicts failure probability at 7/30/60-day horizons per asset. It is retrained
every time you generate new demo data. Every prediction the UI shows is labeled
**"DEMO ML PREDICTION"** and is never presented as a real operational forecast.

## 6. The optimizer (`optimizer.py`) — the core of the project

**Primary engine: Google OR-Tools CP-SAT.** For each PENDING/OVERDUE task, the model builds a
boolean decision variable per (task, candidate block) pair, where a candidate block already
satisfies zone match, department permission, and duration fit. It then adds:

- **At-most-one-block-per-task** constraints
- **Per-block, per-department duration capacity** constraints
- **Safety incompatibility** constraints (incompatible tasks can't share a block)
- **Dependency** constraints (a task can't be scheduled before its prerequisite, and not in an
  overlapping/later window)
- A **hard filter** that removes any block whose window overlaps a critical train movement
  (with a buffer), so incompatible maintenance never gets offered as a candidate in the first
  place

...and **maximizes** a weighted objective: total priority served, minus block count, minus
total train impact, with a bonus for merging compatible cross-department tasks into one
possession. The solver returns the literal chosen assignments — the schedule is never
hand-written or LLM-generated.

**Fallback: greedy scheduler.** If `ortools` isn't installed in your environment, a
deterministic greedy scheduler (sorted by priority, respecting the same hard constraints) runs
instead, so the demo still works end-to-end. Install `ortools` to get the real CP-SAT solve.

## 7. Train-impact scoring

Each candidate block gets a 0–100 **Train Impact Score** from nearby train movements in its
zone/date (weighted by operational priority, with a buffer window around each movement).
Blocks that would overlap a critical passenger movement are hard-excluded, not just
down-weighted.

## 8. Multi-department coordination

This is the headline feature: when the optimizer finds that an Engineering, S&T, and Traction
task all fall in the same zone, fit inside one block's duration budget, and are not marked
safety-incompatible, it assigns all three to the same `block_id` instead of three separate
blocks. The dashboard and "Manual vs AI" page count and visualize these
`multi_department_block` assignments directly from the optimizer's output.

## 9. Future integration architecture

The Data Integration Layer (`data_generator.py` + `database.py`) is deliberately the only place
that "knows" data is synthetic. To move toward production:

1. Replace the synthetic TMS/SMMS/TDMS/COA generators with authorized read-only API clients
   that populate the same `assets` / `maintenance_tasks` / `trains` / `blocks` /
   `goods_forecast` tables.
2. Swap SQLite for PostgreSQL (the schema is plain parameterized SQL with no SQLite-only
   syntax).
3. Add authentication, audit logging, and a human-in-the-loop approval step before any
   optimizer output is treated as an actionable block plan.
4. Any real deployment requires formal Indian Railways / South Western Railway authorization
   and safety certification — this prototype does not have, and does not claim to have, either.

## 10. Environment variables

None are required for the local demo — SQLite is file-based (`backend/app/railopt.db`), and the
frontend talks to `http://localhost:8000` via the Vite proxy. For a Postgres deployment, add a
`DATABASE_URL` and adapt `database.py`'s connection function.
