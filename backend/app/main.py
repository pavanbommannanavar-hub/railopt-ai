"""
RailOpt AI - FastAPI backend
===============================
AI-Powered Automatic Block Planning for Maximizing Asset Availability at
Krantivira Sangolli Rayanna Bengaluru City Junction (SBC).

Run:
    uvicorn app.main:app --reload --port 8000

All data served is SYNTHETIC / DEMONSTRATION DATA (see data_generator.py).
This service has no connection to any real Indian Railways system.
"""
from __future__ import annotations
import uuid
import datetime as dt
from typing import Optional, Dict, Any, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from . import database as db
from .data_generator import generate_all, STATION_CODE, STATION_NAME, ZONES, DEPARTMENTS
from .priority_engine import score_all_tasks, DEFAULT_WEIGHTS
from .ml_risk_model import AssetRiskModel
from .optimizer import run_optimizer, ORTOOLS_AVAILABLE
from .kpi_simulation import compute_dashboard_kpis, simulate_manual_vs_ai

app = FastAPI(
    title="RailOpt AI",
    description="AI-Powered Automatic Block Planning — KSR Bengaluru City Junction (SBC). "
                 "All data is SYNTHETIC / DEMONSTRATION DATA.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# in-memory cache of the last optimizer run + trained ML model, so /api/*
# endpoints don't need to recompute on every call
_state: Dict[str, Any] = {
    "last_run_id": None,
    "last_schedule": [],
    "risk_model": None,
    "risk_predictions": {},
}

db.init_db()


class OptimizeRequest(BaseModel):
    weights: Optional[Dict[str, float]] = None
    horizon_days: int = 7


class GenerateDataRequest(BaseModel):
    n_assets: int = 250
    n_tasks: int = 1000
    n_days: int = 30


# ---------------------------------------------------------------------
# META / SAFETY DISCLAIMER
# ---------------------------------------------------------------------
@app.get("/api/meta")
def meta():
    return {
        "app": "RailOpt AI",
        "station_code": STATION_CODE,
        "station_name": STATION_NAME,
        "disclaimer": (
            "This is a prototype. All maintenance, asset, train and forecast data is "
            "SYNTHETIC / DEMONSTRATION DATA generated locally. This application has "
            "no real-time connection to TMS, SMMS, TDMS, COA, or any authorized Indian "
            "Railways / South Western Railway system, and issues no real operational "
            "instructions for controlling railway infrastructure."
        ),
        "ortools_available": ORTOOLS_AVAILABLE,
        "optimization_engine": "Google OR-Tools CP-SAT" if ORTOOLS_AVAILABLE else "Greedy fallback (install `ortools` for CP-SAT)",
        "zones": ZONES,
        "departments": DEPARTMENTS,
    }


# ---------------------------------------------------------------------
# DATA GENERATION
# ---------------------------------------------------------------------
@app.post("/api/generate-data")
def generate_data(req: GenerateDataRequest = GenerateDataRequest()):
    data = generate_all(n_assets=req.n_assets, n_tasks=req.n_tasks, n_days=req.n_days)
    assets_by_id = {a["asset_id"]: a for a in data.assets}
    scored_tasks = score_all_tasks(data.tasks, assets_by_id)

    db.clear_all()
    db.insert_assets(data.assets)
    db.insert_tasks(scored_tasks)
    db.insert_trains(data.trains)
    db.insert_goods_forecast(data.goods_forecast)
    db.insert_blocks(data.blocks)

    # train the demo ML risk model on the freshly generated assets
    model = AssetRiskModel().fit(data.assets)
    _state["risk_model"] = model
    _state["risk_predictions"] = model.predict_all(data.assets)
    _state["last_run_id"] = None
    _state["last_schedule"] = []

    return {
        "status": "ok",
        "assets": len(data.assets),
        "tasks": len(data.tasks),
        "trains": len(data.trains),
        "blocks": len(data.blocks),
        "goods_forecast": len(data.goods_forecast),
        "note": "SIMULATED DATA generated and persisted.",
    }


def _ensure_data():
    if not db.fetch_assets():
        generate_data(GenerateDataRequest())


# ---------------------------------------------------------------------
# CORE GET ENDPOINTS
# ---------------------------------------------------------------------
@app.get("/api/assets")
def get_assets(zone: Optional[str] = None, department: Optional[str] = None):
    _ensure_data()
    assets = db.fetch_assets()
    if zone:
        assets = [a for a in assets if a["zone"] == zone]
    if department:
        assets = [a for a in assets if a["department"] == department]
    preds = _state.get("risk_predictions") or {}
    for a in assets:
        a["ml_prediction"] = preds.get(a["asset_id"])
    return assets


@app.get("/api/asset-risk/{asset_id}")
def get_asset_risk(asset_id: str):
    assets = {a["asset_id"]: a for a in db.fetch_assets()}
    if asset_id not in assets:
        raise HTTPException(404, "asset not found")
    model: AssetRiskModel = _state.get("risk_model")
    if model is None:
        model = AssetRiskModel().fit(db.fetch_assets())
        _state["risk_model"] = model
    pred = model.predict_asset(assets[asset_id])
    return {"asset_id": asset_id, "prediction_label": "DEMO ML PREDICTION", **pred}


@app.get("/api/tasks")
def get_tasks(status: Optional[str] = None, department: Optional[str] = None, zone: Optional[str] = None):
    _ensure_data()
    tasks = db.fetch_tasks(status=status)
    if department:
        tasks = [t for t in tasks if t["department"] == department]
    if zone:
        tasks = [t for t in tasks if t["zone"] == zone]
    tasks.sort(key=lambda t: -t.get("priority_score", 0))
    return tasks


@app.get("/api/task/{task_id}")
def get_task(task_id: str):
    tasks = {t["task_id"]: t for t in db.fetch_tasks()}
    if task_id not in tasks:
        raise HTTPException(404, "task not found")
    return tasks[task_id]


@app.get("/api/blocks")
def get_blocks(zone: Optional[str] = None, date: Optional[str] = None):
    _ensure_data()
    blocks = db.fetch_blocks()
    if zone:
        blocks = [b for b in blocks if b["zone"] == zone]
    if date:
        blocks = [b for b in blocks if b["date"] == date]
    return blocks


@app.get("/api/trains")
def get_trains(zone: Optional[str] = None, date: Optional[str] = None):
    _ensure_data()
    trains = db.fetch_trains()
    if zone:
        trains = [t for t in trains if t["zone"] == zone]
    if date:
        trains = [t for t in trains if t["arrival_time"][:10] == date]
    return trains


# ---------------------------------------------------------------------
# OPTIMIZATION
# ---------------------------------------------------------------------
@app.post("/api/optimize")
def optimize(req: OptimizeRequest = OptimizeRequest()):
    _ensure_data()
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    trains = db.fetch_trains()

    result = run_optimizer(tasks, blocks, trains, weights=req.weights)
    run_id = str(uuid.uuid4())
    db.insert_schedule(run_id, result["schedule"])
    _state["last_run_id"] = run_id
    _state["last_schedule"] = result["schedule"]

    return {
        "run_id": run_id,
        "engine": result["engine"],
        "status": result["status"],
        "considered_tasks": result["considered_tasks"],
        "considered_blocks": result["considered_blocks"],
        "scheduled_count": len(result["schedule"]),
        "multi_department_blocks": len({s["block_id"] for s in result["schedule"] if s["multi_department_block"]}),
        "schedule": result["schedule"],
    }


@app.get("/api/recommendations")
def get_recommendations(limit: int = 10):
    schedule = _state.get("last_schedule") or []
    if not schedule:
        _ensure_data()
        tasks, blocks, trains = db.fetch_tasks(), db.fetch_blocks(), db.fetch_trains()
        result = run_optimizer(tasks, blocks, trains)
        schedule = result["schedule"]
        _state["last_schedule"] = schedule
    top = sorted(schedule, key=lambda s: -s["priority_score"])[:limit]
    return top


# ---------------------------------------------------------------------
# DASHBOARD / WEEKLY / MONTHLY
# ---------------------------------------------------------------------
@app.get("/api/dashboard")
def dashboard():
    _ensure_data()
    assets = db.fetch_assets()
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    schedule = _state.get("last_schedule") or db.fetch_schedule(_state.get("last_run_id"))
    kpis = compute_dashboard_kpis(assets, tasks, blocks, schedule)
    zone_summary = []
    for zone in ZONES:
        z_tasks = [t for t in tasks if t["zone"] == zone]
        zone_summary.append({
            "zone": zone,
            "open_tasks": len([t for t in z_tasks if t["status"] in ("PENDING", "OVERDUE")]),
            "overdue_tasks": len([t for t in z_tasks if t.get("overdue_days", 0) > 0]),
            "avg_priority": round(sum(t["priority_score"] for t in z_tasks) / len(z_tasks), 1) if z_tasks else 0,
        })
    return {"kpis": kpis, "zones": zone_summary}


@app.get("/api/weekly-plan")
def weekly_plan():
    _ensure_data()
    schedule = _state.get("last_schedule") or []
    today = dt.date.today()
    week_days = [(today + dt.timedelta(days=i)).isoformat() for i in range(7)]
    plan = {d: [] for d in week_days}
    for s in schedule:
        day = s["scheduled_start"][:10]
        if day in plan:
            plan[day].append(s)
    return plan


@app.get("/api/monthly-plan")
def monthly_plan():
    _ensure_data()
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    by_date: Dict[str, Dict[str, Any]] = {}
    for b in blocks:
        d = by_date.setdefault(b["date"], {"available_blocks": 0, "departments": set()})
        d["available_blocks"] += 1
        for dept in b["permitted_departments"]:
            d["departments"].add(dept)
    result = []
    for date, info in sorted(by_date.items()):
        result.append({
            "date": date,
            "available_blocks": info["available_blocks"],
            "departments": sorted(info["departments"]),
        })
    overdue = len([t for t in tasks if t.get("overdue_days", 0) > 0])
    critical = len([t for t in tasks if t["criticality"] >= 4])
    return {"days": result, "overdue_tasks": overdue, "critical_tasks": critical}


# ---------------------------------------------------------------------
# SIMULATION (manual vs AI)
# ---------------------------------------------------------------------
@app.post("/api/simulation")
def simulation():
    _ensure_data()
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    schedule = _state.get("last_schedule")
    if not schedule:
        trains = db.fetch_trains()
        result = run_optimizer(tasks, blocks, trains)
        schedule = result["schedule"]
        _state["last_schedule"] = schedule
    return simulate_manual_vs_ai(tasks, blocks, schedule)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
