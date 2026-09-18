# RailOpt AI

**Intelligent Railway Operations, Maintenance & Emergency Response Platform**
Krantivira Sangolli Rayanna Bengaluru City Junction (KSR Bengaluru City Junction) — Station Code **SBC**

> ⚠️ **This is a hackathon prototype.** All asset, defect, timetable, emergency, and forecast data is
> **SYNTHETIC / DEMONSTRATION DATA**, generated locally with a fixed random seed. The
> application has **no real-time connection** to any TMS, SMMS, TDMS, COA, or other Indian
> Railways / South Western Railway system, and issues **no real operational instructions** for
> controlling railway infrastructure.

---

## 1. Platform Architecture

```
                    RAILOPT AI
                         │
       ┌─────────────────┼─────────────────┐
       ↓                 ↓                 ↓
 MAINTENANCE         OPERATIONS        EMERGENCY
 OPTIMIZATION        OPTIMIZATION      RESPONSE
       │                 │                 │
       ↓                 ↓                 ↓
 TMS/SMMS/TDMS       Train conflicts    Accident detection
       │                 │                 │
       ↓                 ↓                 ↓
 AI Priority         Train routing      Safety bubble
       │                 │                 │
       ↓                 ↓                 ↓
 OR-Tools CP-SAT      Platform plan     Rescue coordination
       │                 │                 │
       └─────────────────┼─────────────────┘
                         ↓
                 NETWORK RECOVERY
```

### 🚨 Emergency Response OS — Core Innovation
Proactive incident lifecycle:
$$\text{Detect} \longrightarrow \text{Protect} \longrightarrow \text{Stop Following Trains} \longrightarrow \text{Assess} \longrightarrow \text{Rescue} \longrightarrow \text{Reroute} \longrightarrow \text{Recover}$$

1. **⚠️ Automatic Incident Detection**: Real-time telemetry monitoring GPS, speed drop to 0 km/h, brake pipe pressure, unscheduled stoppages, and crew SOS alerts.
2. **🛑 "Protect the Corridor" (Standout Innovation)**: Creates an impenetrable electronic Safety Bubble around disabled trains, locking upstream signals at Danger and restricting adjacent tracks to 30 km/h.
3. **🚆 "Next Train Protection"**: Real-time approaching train impact matrix with automated Hold, Reroute, and Continue actions so upstream incidents do not cascade to following passengers.
4. **🏥 Golden-Hour Rescue Coordinator**: Aligned with Indian Railways disaster management guidance, calculating dynamic dispatch times for Ambulances, ARME Medical Vans, ART 140T cranes, and trauma centers.
5. **🧠 AI Incident Severity Engine**: Multidimensional risk scoring (Passenger impact, Train proximity, Track blockage, Medical requirement, Network disruption) mapping to a 4-tier alert system (`GREEN`, `YELLOW`, `ORANGE`, `RED`).
6. **🚂 Engine Failure Mode ("Stranded Train Protocol")**: 5-step automated workflow from line protection to rescue locomotive dispatch, coupling, passenger debarkation, and corridor reopening.
7. **🔄 AI Recovery Optimizer**: Powered by Google OR-Tools CP-SAT to re-schedule maintenance blocks, platform allocations (PF 1–10 at SBC), and train priority sequencing.
8. **📱 Passenger Protection Layer**: Targeted advisory engine dispatching contextual guidance for passengers on the disabled train, following trains, and connecting stations.
9. **🗺️ Emergency Network Map**: Interactive corridor map displaying green, yellow, orange, and red line segments, animated rescue routes, and an interactive Incident Command Center.
10. **🧩 "What If?" Simulator**: Interactive scenario simulation comparing "Before AI (Manual SOP)" vs "With RailOpt AI" across 5, 15, 30, and 60-minute time horizons.

---

## 2. Project Structure

```
railopt-ai/
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py              FastAPI app + all /api endpoints
│       ├── emergency_engine.py  Emergency Response OS (scenarios, safety bubble, rescue, what-if)
│       ├── database.py          SQLite schema + read/write helpers
│       ├── data_generator.py    Synthetic TMS/SMMS/TDMS/COA data generator (seeded)
│       ├── priority_engine.py   0–100 weighted priority scoring + explanations
│       ├── ml_risk_model.py     Demo failure-probability ML model
│       ├── optimizer.py         OR-Tools CP-SAT model + greedy fallback
│       └── kpi_simulation.py    Dashboard KPIs + Manual-vs-AI simulation
└── frontend/
    └── src/
        ├── pages/                Dashboard, Emergency Response, Maintenance, Blocks, Weekly,
        │                         Monthly, AI Recommendations, Simulation, Assets, Zone Map,
        │                         Data Integration, Presentation
        └── components/           Layout/nav, KPI cards, Why-panel, Run-optimization button
```

## 3. Install & run

### Backend (FastAPI + OR-Tools + Python)

```bash
cd railopt-ai/backend
source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

The API is live at `http://localhost:8000` (interactive OpenAPI documentation at `http://localhost:8000/docs`).

### Frontend (React + TypeScript + Vite + Tailwind)

```bash
cd railopt-ai/frontend
npm install
npm run dev
```

The UI is live at `http://localhost:5173`. Vite proxies `/api` calls directly to `localhost:8000`.

### 🚀 Live Hackathon Intelligence & Operations Modules (v3.0)
- **Executive Pitch Deck**: `http://localhost:5173/presentation` (10-Slide Interactive Hackathon Deck)
- **Advanced Decision Engine**: Embedded on Dashboard (Weibull Hazard, Bayes, CP-SAT Pareto, 500-Run Monte Carlo)
- **AI Track Defect Detection**: `http://localhost:5173/track-inspection` (CV Visual + Ultrasonic Localization KM 74.2)
- **AI Wildlife Track Safety**: `http://localhost:5173/wildlife-safety` (Thermal Radar & Loco Cab Telemetry)
- **Incident Command Center**: `http://localhost:5173/command-center` (Real-Time Safety Bubble & Next Train Shield)
- **Emergency Response OS**: `http://localhost:5173/emergency` (Detect → Protect → Recover)
- **Network Digital Twin**: `http://localhost:5173/digital-twin` (Bengaluru–Mangaluru 1:50 Gradient)
- **Traction & 25kV OHE**: `http://localhost:5173/traction-ohe` (TSS/SP/SSP SCADA)
- **Ghat Safety Intelligence**: `http://localhost:5173/ghat-safety` (Acoustics & Landslide Gauges)
- **Alert Center & Roles**: `http://localhost:5173/alert-center` (Four-Station Sync & Escalation)
- **Emergency Resources**: `http://localhost:5173/emergency-resources` (Hospitals & ART/ARME)
- **What-If Simulator**: `http://localhost:5173/simulator` (18 Incident Types & +60m Horizon)
- **Incident History & Audit**: `http://localhost:5173/incident-history` (Statutory IR Debrief Reports)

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
