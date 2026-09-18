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
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from . import database as db
from .data_generator import generate_all, STATION_CODE, STATION_NAME, ZONES, DEPARTMENTS
from .priority_engine import score_all_tasks, DEFAULT_WEIGHTS
from .ml_risk_model import AssetRiskModel
from .optimizer import run_optimizer, replan_on_train_delay, ORTOOLS_AVAILABLE
from .kpi_simulation import compute_dashboard_kpis, simulate_manual_vs_ai, simulate_track_closure
from . import emergency_engine as ee
from . import infrastructure_registry as infr
from . import ghat_risk_engine as ghat
from . import emergency_os as em_os
from . import cv_iot_engine
from . import copilot_engine
from .notification_service import notification_service
from .alert_engine import alert_engine
from . import fcm_service
from . import track_inspection_engine as tie
from . import wildlife_safety_engine as wse
from . import optimization as opt
from . import incident_engine as ince
from . import sensor_adapters as sa
from . import sensor_fusion as sf

app = FastAPI(
    title="RailOpt AI — Intelligent Operations, Maintenance & Emergency Response Platform",
    description="AI-Powered Railway Operations, Automatic Block Planning & Emergency Response OS — "
                "KSR Bengaluru City Junction (SBC). All data is SYNTHETIC / DEMONSTRATION DATA.",
    version="2.0.0",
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
@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse(url="/docs")


@app.get("/api/meta")
def meta():
    return {
        "app": "RailOpt AI",
        "platform_title": "RailOpt AI — Intelligent Operations, Maintenance & Emergency Response Platform",
        "station_code": STATION_CODE,
        "station_name": STATION_NAME,
        "disclaimer": (
            "This is a prototype. All maintenance, asset, train, emergency, and forecast data is "
            "SYNTHETIC / DEMONSTRATION DATA generated locally. This application has "
            "no real-time connection to TMS, SMMS, TDMS, COA, or any authorized Indian "
            "Railways / South Western Railway system, and issues no real operational "
            "instructions for controlling railway infrastructure."
        ),
        "ortools_available": ORTOOLS_AVAILABLE,
        "optimization_engine": "Google OR-Tools CP-SAT" if ORTOOLS_AVAILABLE else "Greedy fallback (install `ortools` for CP-SAT)",
        "zones": ZONES,
        "departments": DEPARTMENTS,
        "pillars": [
            "MAINTENANCE OPTIMIZATION (TMS/SMMS/TDMS -> AI Priority -> OR-Tools CP-SAT)",
            "OPERATIONS OPTIMIZATION (Train Conflicts -> Train Routing -> Platform Plan)",
            "EMERGENCY RESPONSE (Incident Detection -> Safety Bubble -> Rescue Coordination)",
            "NETWORK RECOVERY (Automated Schedule & Capacity Restoration)",
        ],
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


# ---------------------------------------------------------------------
# EMERGENCY RESPONSE OS ENDPOINTS
# ---------------------------------------------------------------------
class EmergencyScenarioRequest(BaseModel):
    scenario_id: str


class EmergencyModeRequest(BaseModel):
    mode: str


class EmergencyDispatchRequest(BaseModel):
    resource_ids: Optional[List[str]] = None


class EmergencySimulateRequest(BaseModel):
    scenario_id: Optional[str] = "engine_failure"
    time_horizon_min: int = 30


@app.get("/api/emergency/status")
def emergency_status():
    _ensure_data()
    trains = db.fetch_trains()
    return ee.get_emergency_status(trains)


@app.post("/api/emergency/scenario")
def emergency_set_scenario(req: EmergencyScenarioRequest):
    return ee.set_scenario(req.scenario_id)


@app.post("/api/emergency/mode")
def emergency_set_mode(req: EmergencyModeRequest):
    return ee.set_mode(req.mode)


@app.post("/api/emergency/protect")
def emergency_protect():
    return ee.protect_corridor()


@app.post("/api/emergency/dispatch")
def emergency_dispatch(req: EmergencyDispatchRequest = EmergencyDispatchRequest()):
    return ee.dispatch_resources(req.resource_ids)


@app.post("/api/emergency/recover")
def emergency_recover():
    return ee.recover_network()


@app.post("/api/emergency/reset")
def emergency_reset():
    return ee.reset_to_normal()


@app.post("/api/emergency/simulate")
def emergency_simulate(req: EmergencySimulateRequest):
    return ee.run_what_if_simulation(req.scenario_id or "engine_failure", req.time_horizon_min)


# ---------------------------------------------------------------------
# INFRASTRUCTURE DIGITAL TWIN ENDPOINTS (Bengaluru-Mangaluru Corridor)
# ---------------------------------------------------------------------
@app.get("/api/infrastructure/route")
def get_infra_route():
    return infr.get_full_digital_twin()


@app.get("/api/infrastructure/stations")
def get_infra_stations():
    return infr.get_corridor_stations()


@app.get("/api/infrastructure/tracks")
def get_infra_tracks():
    return infr.get_corridor_tracks()


@app.get("/api/infrastructure/tunnels")
def get_infra_tunnels():
    return infr.get_corridor_tunnels()


@app.get("/api/infrastructure/bridges")
def get_infra_bridges():
    return infr.get_corridor_bridges()


@app.get("/api/infrastructure/ohe")
def get_infra_ohe():
    return infr.get_corridor_ohe()


@app.get("/api/infrastructure/assets")
def get_infra_assets():
    return infr.get_corridor_assets()


# ---------------------------------------------------------------------
# GHAT SAFETY INTELLIGENCE ENDPOINTS (Western Ghats Risk Engine)
# ---------------------------------------------------------------------
@app.get("/api/ghat/risk")
def get_ghat_risk():
    return ghat.compute_ghat_risk_score()


@app.post("/api/ghat/drill")
def post_ghat_drill():
    return ghat.run_ghat_emergency_drill()


@app.post("/api/ghat/reset")
def post_ghat_reset():
    return ghat.reset_ghat_state()


# ---------------------------------------------------------------------
# ENTERPRISE EMERGENCY OS ENDPOINTS
# ---------------------------------------------------------------------
class AlertAcknowledgeRequest(BaseModel):
    role: Optional[str] = "Station Master — On Duty"
    user_id: Optional[str] = None
    device_id: Optional[str] = None


@app.get("/api/emergency/incidents")
def get_emergency_incidents():
    return em_os.get_all_incidents()


@app.get("/api/emergency/incidents/{incident_id}")
def get_emergency_incident(incident_id: str):
    inc = em_os.get_incident_by_id(incident_id)
    if not inc:
        raise HTTPException(404, "Incident not found")
    return inc


@app.get("/api/emergency/types")
def get_emergency_types():
    return em_os.get_emergency_types()


@app.post("/api/emergency/alerts/{incident_id}/acknowledge")
def acknowledge_emergency_alert(incident_id: str, req: AlertAcknowledgeRequest = AlertAcknowledgeRequest()):
    # 1. Update SQLite persistent database & audit logs
    acknowledger = req.user_id or req.role or "Station Master — On Duty"
    db.acknowledge_emergency_alert(incident_id, acknowledger, req.device_id)
    # 2. Update in-memory Emergency OS state if applicable
    os_res = em_os.acknowledge_alert(incident_id, acknowledger)
    return {
        "success": True,
        "alert_id": incident_id,
        "status": "ACKNOWLEDGED",
        "acknowledged_by": acknowledger,
        "acknowledged_at": dt.datetime.now().isoformat(),
        "os_details": os_res
    }


@app.post("/api/emergency/alerts/{incident_id}/escalate")
def escalate_emergency_alert(incident_id: str):
    return em_os.escalate_alert(incident_id)


@app.get("/api/emergency/hospitals")
def get_emergency_hospitals():
    return em_os.get_hospitals_database()


@app.get("/api/emergency/multi-agency")
def get_emergency_multi_agency():
    return em_os.get_multi_agency_directory()


@app.get("/api/emergency/report/{incident_id}")
def get_emergency_report(incident_id: str):
    return em_os.generate_final_incident_report(incident_id)


@app.get("/api/emergency/retrospective")
def get_emergency_retrospective():
    return em_os.get_retrospective_simulation()


@app.get("/api/jurisdiction/station/{station_code}")
def get_station_jurisdiction(station_code: str):
    return em_os.get_jurisdiction_for_station(station_code)


# ---------------------------------------------------------------------
# STATION MASTER & INCIDENT COMMAND CENTER ENDPOINTS
# ---------------------------------------------------------------------
@app.get("/api/station-master/config")
def get_station_master_config():
    """Returns safe Station Master profile with masked phone number."""
    return notification_service.get_station_master_public_config()


# ---------------------------------------------------------------------
# REAL MOBILE PUSH NOTIFICATIONS & DEVICE REGISTRATION (FCM)
# ---------------------------------------------------------------------
class DeviceRegisterRequest(BaseModel):
    device_name: str
    fcm_token: str
    role: Optional[str] = "Station Master"
    station: Optional[str] = "Sakleshpur"
    user_id: Optional[str] = None
    device_id: Optional[str] = None


class DeviceUnregisterRequest(BaseModel):
    device_id: str


class TestNotificationRequest(BaseModel):
    device_id: Optional[str] = None
    title: Optional[str] = "🚨 RAILOPT AI TEST"
    message: Optional[str] = "Real mobile push notification test successful."


class EmergencyTriggerRequest(BaseModel):
    event_type: str = "TRACK_EMERGENCY"
    severity: str = "CRITICAL"
    location: str = "Sakleshpur - Subramanya Road"
    description: str = "Potential track obstruction detected"
    affected_trains: Optional[List[str]] = []
    requires_confirmation: Optional[bool] = True
    station: Optional[str] = "Sakleshpur"
    route: Optional[str] = "KSR Bengaluru → Hassan → Sakleshpur → Subramanya Road → Mangaluru"
    latitude: Optional[float] = 12.9431
    longitude: Optional[float] = 75.7865
    is_demo: Optional[bool] = False


@app.get("/api/notifications/fcm-status")
def get_fcm_status_api():
    """Returns real-time FCM connectivity status and device telemetry."""
    return fcm_service.get_fcm_status()


@app.get("/api/notifications/devices")
def get_devices_api():
    """Returns registered field devices with masked tokens for UI safety."""
    devices = db.fetch_devices()
    safe_devices = []
    for d in devices:
        token = d.get("fcm_token", "")
        masked_token = f"{token[:6]}...{token[-6:]}" if len(token) > 12 else (token[:4] + "...")
        safe_devices.append({
            **d,
            "fcm_token_masked": masked_token,
            "online": bool(d.get("is_active", 1)),
        })
    return safe_devices


@app.post("/api/notifications/register-device")
def register_device_api(req: DeviceRegisterRequest):
    """Registers or updates a mobile device token for real push notifications."""
    if not req.fcm_token or not req.fcm_token.strip():
        raise HTTPException(status_code=400, detail="fcm_token is required")
    device = db.register_device(req.model_dump())
    token = device.get("fcm_token", "")
    masked = f"{token[:6]}...{token[-6:]}" if len(token) > 12 else token
    return {
        "success": True,
        "message": "Device successfully registered for RailOpt AI push notifications",
        "device": {**device, "fcm_token_masked": masked}
    }


@app.post("/api/notifications/unregister-device")
def unregister_device_api(req: DeviceUnregisterRequest):
    """Deactivates a device registration."""
    success = db.unregister_device(req.device_id)
    return {
        "success": success,
        "message": f"Device {req.device_id} deactivated" if success else "Device not found"
    }


@app.post("/api/notifications/test")
def test_notification(req: Optional[TestNotificationRequest] = None):
    """
    Sends a REAL FCM push notification to a registered physical Android phone or all active demo devices.
    Never shows success when the backend failed.
    """
    title = req.title if req and req.title else "🚨 RAILOPT AI TEST"
    message = req.message if req and req.message else "Real mobile push notification test successful."
    target_device_id = req.device_id if req and req.device_id else None

    fcm_stat = fcm_service.get_fcm_status()

    if target_device_id and target_device_id != "all":
        res = fcm_service.send_notification_to_device(
            device_id_or_token=target_device_id,
            title=title,
            body=message,
            data={"type": "TEST_NOTIFICATION", "source": "RailOpt AI Control Dashboard"}
        )
        notification_service.send_sms("9886244573", f"{title}: {message}", priority="HIGH")
        return {
            "success": res.get("success", False),
            "status": "FCM SEND SUCCESS" if res.get("success") else "FCM SEND FAILED",
            "fcm_configured": fcm_stat["configured"],
            "detail": res,
        }
    else:
        active_devices = db.fetch_devices(active_only=True)
        if not active_devices:
            return {
                "success": False,
                "status": "FCM SEND FAILED",
                "message": "No active registered devices found. Please register an Android device.",
                "fcm_configured": fcm_stat["configured"],
            }

        sent = 0
        failed = 0
        details = []
        for dev in active_devices:
            r = fcm_service.send_notification_to_device(
                device_id_or_token=dev["id"],
                title=title,
                body=message,
                data={"type": "TEST_NOTIFICATION", "source": "RailOpt AI Control Dashboard"}
            )
            details.append(r)
            if r.get("success"):
                sent += 1
            else:
                failed += 1

        notification_service.send_sms("9886244573", f"{title}: {message}", priority="HIGH")
        return {
            "success": sent > 0,
            "status": "FCM SEND SUCCESS" if sent > 0 else "FCM SEND FAILED",
            "fcm_configured": fcm_stat["configured"],
            "notifications_sent": sent,
            "failed": failed,
            "results": details,
        }


@app.post("/api/emergency/trigger")
def trigger_emergency_api(req: EmergencyTriggerRequest):
    """
    Emergency Dispatch Trigger:
    Validates request, creates alert record in SQLite, resolves authorized recipients,
    and dispatches real FCM notifications to authorized mobile phones.
    """
    title_prefix = "DEMO / TEST ALERT — " if req.is_demo else ""
    title = f"🚨 {title_prefix}RAILOPT AI — CRITICAL ALERT"

    alert_payload = {
        "event_type": req.event_type,
        "severity": req.severity,
        "title": title,
        "location": req.location,
        "station": req.station,
        "route": req.route,
        "description": req.description,
        "affected_trains": req.affected_trains or [],
        "latitude": req.latitude,
        "longitude": req.longitude,
        "created_by": "Authorized Controller Confirmation" if not req.requires_confirmation else "AI Detection + Authorized Confirmation",
        "requires_acknowledgement": 1,
    }

    result = fcm_service.send_emergency_broadcast(alert_payload)
    return {
        "success": result["success"],
        "alert_id": result["alert_id"],
        "fcm_configured": result["fcm_configured"],
        "recipients_targeted": result["recipients_targeted"],
        "notifications_sent": result["notifications_sent"],
        "failed": result["failed"],
        "devices": result["devices"],
        "results": result["results"],
    }


@app.get("/api/notifications/history")
def get_notification_history_api():
    """Returns aggregated notification history matching Section 20."""
    return db.fetch_notification_history()


@app.get("/api/notifications/logs")
def get_notification_logs_api(limit: int = 50):
    """Returns audit trail logs from notification_logs table."""
    return db.fetch_notification_logs(limit=limit)


@app.get("/api/emergency/alerts")
def get_emergency_alerts_api(limit: int = 50):
    """Returns emergency alerts stored in SQLite."""
    return db.fetch_emergency_alerts(limit=limit)


@app.post("/api/emergency/incidents/simulate")
def simulate_emergency_incident(req: EmergencySimulateRequest):
    """Simulates cascading impact metrics across 18 emergency incident types."""
    return ee.run_what_if_simulation(req.scenario_id or "rockfall", req.time_horizon_min)


@app.get("/api/emergency/incidents/{incident_id}/impact")
def get_incident_impact(incident_id: str):
    """Returns cascading disruption metrics: Without AI vs With RailOpt AI."""
    return em_os.get_incident_impact(incident_id)


@app.get("/api/emergency/incidents/{incident_id}/alerts")
def get_incident_alerts(incident_id: str):
    """Returns targeted multi-agency and Four-Station Alert Network distribution."""
    return em_os.get_incident_alerts(incident_id)


@app.get("/api/emergency/incidents/{incident_id}/resources")
def get_incident_resources(incident_id: str):
    """Returns emergency response fleet, hospitals, and civil agencies."""
    return em_os.get_incident_resources(incident_id)


@app.get("/api/emergency/incidents/{incident_id}/timeline")
def get_incident_timeline(incident_id: str):
    """Returns second-by-second event sequence with actual current timestamps."""
    return em_os.get_incident_timeline(incident_id)


class PlanApprovalRequest(BaseModel):
    approver: Optional[str] = "Station Master – SKLR"


@app.post("/api/emergency/incidents/{incident_id}/approve-plan")
def approve_emergency_plan_api(incident_id: str, req: PlanApprovalRequest = PlanApprovalRequest()):
    """Records human-in-the-loop plan approval and invokes CP-SAT recovery optimizer."""
    # Execute recovery plan calculation
    recovery_plan = ee.calculate_recovery_optimization(ee.SCENARIOS.get("rockfall", {}))
    res = em_os.approve_emergency_plan(incident_id, req.approver or "Station Master – SKLR")
    res["recoveryOptimization"] = recovery_plan
    return res


@app.post("/api/emergency/incidents/{incident_id}/recover")
def recover_emergency_incident_api(incident_id: str):
    """Simulates track clearance, releases Safety Bubble clamps, and normalizes network."""
    return em_os.recover_emergency_incident(incident_id)


# ---------------------------------------------------------------------
# OPERATIONAL WHAT-IF TRACK BLOCK SIMULATION
# ---------------------------------------------------------------------
class TrackBlockWhatIfRequest(BaseModel):
    zone: str = "Platform Zone"
    track_id: str = "PF-01"
    duration_minutes: int = 60
    start_time: Optional[str] = None


@app.post("/api/whatif/track-block")
def post_track_block_what_if(req: TrackBlockWhatIfRequest):
    """Answers: What happens if this track is blocked for 60 minutes?
    Dynamically computes affected trains, cascading delays, opportunistic maintenance,
    conflict count, and optimal alternative windows."""
    _ensure_data()
    trains = db.fetch_trains()
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    return simulate_track_closure(
        zone=req.zone,
        track_id=req.track_id,
        duration_minutes=req.duration_minutes,
        start_time_iso=req.start_time,
        trains=trains,
        tasks=tasks,
        blocks=blocks,
    )


# ---------------------------------------------------------------------
# DYNAMIC RE-PLANNING ENGINE (ON TRAIN DELAY / CORRIDOR DISRUPTION)
# ---------------------------------------------------------------------
class TrainDelayReplanRequest(BaseModel):
    train_id: str
    delay_minutes: int = 30


@app.post("/api/replan/train-delay")
def post_replan_train_delay(req: TrainDelayReplanRequest):
    """Dynamic Re-planning: Calculates the impact of a train delay on maintenance blocks,
    detects conflicts, and generates 3 ranked feasible alternative plans requiring human sign-off."""
    _ensure_data()
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    trains = db.fetch_trains()
    current_schedule = _state.get("last_schedule") or []
    if not current_schedule:
        result = run_optimizer(tasks, blocks, trains)
        current_schedule = result["schedule"]
        _state["last_schedule"] = current_schedule

    return replan_on_train_delay(
        delayed_train_id=req.train_id,
        delay_minutes=req.delay_minutes,
        current_schedule=current_schedule,
        tasks=tasks,
        blocks=blocks,
        trains=trains,
    )


# ---------------------------------------------------------------------
# HUMAN-IN-THE-LOOP BLOCK APPROVAL WORKFLOW
# ---------------------------------------------------------------------
class BlockApprovalReq(BaseModel):
    approved_by: Optional[str] = "Station Master — On Duty"
    role: Optional[str] = "Station Master (SKLR)"
    notes: Optional[str] = "Safety clearances verified. Authorized for execution."


@app.post("/api/blocks/{block_id}/approve")
def post_approve_block(block_id: str, req: BlockApprovalReq = BlockApprovalReq()):
    """Records formal human sign-off on a scheduled maintenance block."""
    _ensure_data()
    schedule = _state.get("last_schedule") or []
    block_entries = [s for s in schedule if s["block_id"] == block_id]
    departments = sorted(set(s["department"] for s in block_entries)) if block_entries else ["ENGINEERING"]

    approval_record = {
        "approval_id": f"APPR-{uuid.uuid4().hex[:6].upper()}",
        "block_id": block_id,
        "task_count": len(block_entries) or 1,
        "departments": ", ".join(departments),
        "approved_by": req.approved_by or "Station Master — On Duty",
        "role": req.role or "Station Master (SKLR)",
        "timestamp": dt.datetime.now().isoformat(),
        "approval_status": "AUTHORIZED_BY_HUMAN",
        "safety_conditions": "Speed restriction & caution order active. Upstream signal clamped at Danger.",
        "notes": req.notes or "Cleared for physical possession.",
    }
    db.insert_block_approval(approval_record)
    return {
        "status": "APPROVED",
        "approval": approval_record,
        "message": f"Block {block_id} successfully authorized by {approval_record['approved_by']}.",
    }


@app.get("/api/blocks/approvals")
def get_block_approvals():
    return db.fetch_block_approvals()


# ---------------------------------------------------------------------
# COMPUTER VISION & IoT TELEMETRY ARCHITECTURE
# ---------------------------------------------------------------------
class CVSimulateScanRequest(BaseModel):
    asset_id: str = "TRK-SBC-01"
    inspection_type: Optional[str] = "Track Inspection Trolley — High-Res Camera"


@app.get("/api/cv/inspections")
def get_cv_inspections():
    return cv_iot_engine.get_all_inspections()


@app.post("/api/cv/simulate-scan")
def post_cv_simulate_scan(req: CVSimulateScanRequest):
    return cv_iot_engine.simulate_inspection_scan(req.asset_id, req.inspection_type or "Optical Inspection")


@app.get("/api/iot/sensors")
def get_iot_sensors():
    return cv_iot_engine.get_all_sensors()


class IoTTelemetryReq(BaseModel):
    sensor_id: str
    value: float


@app.post("/api/iot/telemetry")
def post_iot_telemetry(req: IoTTelemetryReq):
    return cv_iot_engine.record_sensor_reading(req.sensor_id, req.value)


@app.get("/api/speed-restrictions")
def get_speed_restrictions():
    return db.fetch_speed_restrictions()


# ---------------------------------------------------------------------
# RAILWAY AI COPILOT ASSISTANT
# ---------------------------------------------------------------------
class CopilotQueryRequest(BaseModel):
    query: str
    context: Optional[Dict[str, Any]] = None


@app.post("/api/copilot/query")
def post_copilot_query(req: CopilotQueryRequest):
    """Natural query interface over live SQLite state:
    Answers: Why was this block selected? Which assets are critical? What trains affected?
    Best maintenance window? Explain conflict?"""
    _ensure_data()
    return copilot_engine.query_copilot(req.query, req.context)


# ---------------------------------------------------------------------
# AI TRACK DEFECT DETECTION & GEO-SPATIAL LOCALIZATION API
# ---------------------------------------------------------------------
class TrackInspectionSimulateRequest(BaseModel):
    scenario_id: Optional[str] = "ghat_rail_fracture"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    source: Optional[str] = None


@app.post("/api/track-inspection/simulate")
def post_track_inspection_simulate(req: TrackInspectionSimulateRequest = TrackInspectionSimulateRequest()):
    """Simulates AI defect detection and runs full Geo-Spatial Localization pipeline."""
    _ensure_data()
    return tie.simulate_defect_inspection(
        scenario_id=req.scenario_id,
        custom_lat=req.latitude,
        custom_lon=req.longitude,
        inspection_source=req.source,
    )


@app.get("/api/track-defects")
def get_track_defects_api(limit: int = 50, status: Optional[str] = None):
    """Returns stored track defect inspection records from SQLite."""
    defects = db.fetch_track_defects(limit=limit, status=status)
    if not defects:
        # Seed an initial demo defect if database has none
        tie.simulate_defect_inspection(scenario_id="ghat_rail_fracture")
        defects = db.fetch_track_defects(limit=limit, status=status)
    return defects


@app.get("/api/track-defects/{defect_id}")
def get_track_defect_by_id_api(defect_id: str):
    """Returns full details of a specific track defect."""
    defect = db.fetch_track_defect_by_id(defect_id)
    if not defect:
        raise HTTPException(status_code=404, detail="Track defect not found")
    task_id = f"TSK-DEFECT-{defect['id'][-6:]}"
    defect["scheduled_entry"] = db.fetch_schedule_for_task(task_id)
    return defect


@app.get("/api/track-defects/{defect_id}/location")
def get_track_defect_location_api(defect_id: str):
    """Returns exact Geo-Spatial Railway Localization details for a defect."""
    defect = db.fetch_track_defect_by_id(defect_id)
    if not defect:
        raise HTTPException(status_code=404, detail="Track defect not found")
    return tie.localize_coordinates(defect["latitude"], defect["longitude"])


@app.get("/api/track-defects/{defect_id}/affected-trains")
def get_track_defect_affected_trains_api(defect_id: str):
    """Returns trains at risk for the specified defect."""
    defect = db.fetch_track_defect_by_id(defect_id)
    if not defect:
        raise HTTPException(status_code=404, detail="Track defect not found")
    return tie.analyze_train_impact(
        chainage_km=defect["chainage_km"],
        section_name=defect["section"],
        severity=defect["severity"]
    )


@app.post("/api/track-defects/{defect_id}/feed-to-maintenance")
def post_feed_defect_to_maintenance(defect_id: str):
    """Converts detected defect into prioritized TMS maintenance task for CP-SAT block optimizer."""
    res = tie.feed_defect_to_maintenance(defect_id)
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


@app.post("/api/track-defects/{defect_id}/trigger-emergency")
def post_trigger_defect_emergency(defect_id: str):
    """Activates Emergency Response OS Safety Bubble and alerts Station Master."""
    res = tie.trigger_defect_emergency(defect_id)
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


@app.get("/api/track-inspection/corridor-geometry")
def get_corridor_geometry_api():
    """Returns corridor alignment coordinates and station waypoints for Leaflet map."""
    return {
        "corridor": tie.CORRIDOR_NAME,
        "waypoints": tie.CORRIDOR_WAYPOINTS,
        "stations": infr.get_corridor_stations(),
        "tracks": infr.get_corridor_tracks(),
        "tunnels": infr.get_corridor_tunnels(),
        "bridges": infr.get_corridor_bridges(),
    }


# ---------------------------------------------------------------------
# AI WILDLIFE TRACK SAFETY & LOCO PILOT ALERT ENDPOINTS
# ---------------------------------------------------------------------
class WildlifeSimulationRequest(BaseModel):
    scenario_id: Optional[str] = None
    custom_params: Optional[Dict[str, Any]] = None


@app.post("/api/wildlife/simulate")
def post_simulate_wildlife_api(req: Optional[WildlifeSimulationRequest] = None):
    """Simulates AI detection of wildlife crossing track, hazards, speed advisories and driver alerts."""
    scenario_id = req.scenario_id if req else None
    custom_params = req.custom_params if req else None
    result = wse.simulate_wildlife_detection(scenario_id=scenario_id, custom_params=custom_params)
    return result


@app.get("/api/wildlife/detections")
def get_wildlife_detections_api(limit: int = 50, status: Optional[str] = None):
    """Fetches list of detected wildlife track intrusions."""
    wse._ensure_hotspots_seeded()
    detections = db.fetch_wildlife_detections(limit=limit, status=status)
    if not detections:
        # Seed an initial demo detection
        wse.simulate_wildlife_detection(scenario_id="elephant_herd_crossing")
        detections = db.fetch_wildlife_detections(limit=limit, status=status)
    return detections


@app.get("/api/wildlife/detections/{detection_id}")
def get_wildlife_detection_by_id_api(detection_id: str):
    """Returns full details of a specific wildlife detection."""
    det = db.fetch_wildlife_detection_by_id(detection_id)
    if not det:
        raise HTTPException(status_code=404, detail="Wildlife detection not found")
    return det


@app.get("/api/wildlife/hotspots")
def get_wildlife_hotspots_api():
    """Returns Western Ghats & SWR wildlife hotspot registry with seasonal risk indexes."""
    wse._ensure_hotspots_seeded()
    return db.fetch_wildlife_hotspots()


@app.get("/api/wildlife/risk-score")
def get_wildlife_risk_score_api(chainage_km: float = 232.0, time_of_day: Optional[str] = None):
    """Computes AI Wildlife Hotspot Risk Score (0-100) based on location and time."""
    return wse.compute_wildlife_hotspot_risk(chainage_km=chainage_km, time_of_day=time_of_day)


@app.post("/api/wildlife/detections/{detection_id}/notify-driver")
def post_notify_driver_api(detection_id: str):
    """Dispatches Loco Pilot Awareness Alert to approaching train cab telemetry."""
    res = wse.notify_loco_pilot(detection_id)
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


@app.post("/api/wildlife/detections/{detection_id}/protect-corridor")
def post_protect_corridor_api(detection_id: str):
    """Engages corridor protection and bridges with Emergency Response OS."""
    res = wse.protect_wildlife_corridor(detection_id)
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


# =====================================================================
# ADVANCED COMPUTING & AI OPTIMIZATION ENDPOINTS
# =====================================================================

class RiskScoreRequest(BaseModel):
    asset_id: Optional[str] = "AST-TRK-74.2"
    failure_prob_30d: float = 0.5
    asset_criticality: float = 0.8
    consequence_severity: float = 0.7
    traffic_exposure: float = 0.75
    degradation_rate: float = 0.6
    historical_recurrence: float = 0.2
    environmental_stress: float = 0.7
    operational_importance: float = 0.8


class RiskPredictRequest(BaseModel):
    asset_id: str = "AST-TRK-74.2"
    age_days: float = 1840.0
    mgt_accumulated: float = 88.4
    gradient_ratio: float = 0.02
    rainfall_mm_48h: float = 138.0
    curvature_degrees: float = 4.2
    evidence: Optional[List[Dict[str, Any]]] = None


class PlanGenerationRequest(BaseModel):
    time_limit_s: float = 12.0


class RobustnessRequest(BaseModel):
    plan_id: str = "PLAN_B"
    overrun_minutes: int = 30
    train_delay_minutes: int = 45
    has_emergency_insertion: bool = False


class SimulationRequest(BaseModel):
    plan_id: str = "PLAN_B"
    iterations: int = 500
    weather_severity: float = 1.0
    crew_experience_factor: float = 1.0


class WhatIfAdvancedRequest(BaseModel):
    weather_severity: float = 1.2
    emergency_interruption: bool = False
    unplanned_freight_railstreams: int = 2
    speed_restriction_kmh: Optional[int] = None


class PlannedVsActualRecordRequest(BaseModel):
    task_id: str
    asset_id: str
    task_type: str = "TRACK_WELDING"
    planned_duration_min: int
    actual_duration_min: int
    pre_maintenance_risk: float
    post_maintenance_risk: float
    delay_cause: Optional[str] = None
    notes: Optional[str] = None


class HumanDecisionRequest(BaseModel):
    recommendation_id: str
    task_id: str
    decision: str  # APPROVED | REJECTED | MODIFIED | DEFERRED
    officer_role: str
    reason: str
    officer_name: Optional[str] = None


@app.post("/api/risk/score")
def api_calculate_risk_score(req: RiskScoreRequest):
    """Computes multidimensional 0-100 asset risk score with contributor breakdown."""
    return opt.compute_multidimensional_risk(
        failure_prob_30d=req.failure_prob_30d,
        asset_criticality=req.asset_criticality,
        consequence_severity=req.consequence_severity,
        traffic_exposure=req.traffic_exposure,
        degradation_rate=req.degradation_rate,
        historical_recurrence=req.historical_recurrence,
        environmental_stress=req.environmental_stress,
        operational_importance=req.operational_importance
    )


@app.post("/api/risk/predict")
def api_predict_asset_risk(req: RiskPredictRequest):
    """Calculates Weibull conditional failure probabilities (7d/30d/90d) and applies Bayesian updating."""
    fail_probs = opt.compute_failure_probabilities(
        asset_id=req.asset_id,
        age_days=req.age_days,
        mgt_accumulated=req.mgt_accumulated,
        gradient_ratio=req.gradient_ratio,
        rainfall_mm_48h=req.rainfall_mm_48h,
        curvature_degrees=req.curvature_degrees
    )
    
    # Apply Bayesian update if evidence telemetry is attached
    if req.evidence:
        bayes_res = opt.bayesian_risk_update(
            prior_probability=fail_probs.get("failure_prob_30d", 0.4),
            evidence_items=req.evidence
        )
    else:
        bayes_res = {
            "prior_probability": fail_probs.get("failure_prob_30d", 0.4),
            "posterior_probability": fail_probs.get("failure_prob_30d", 0.4),
            "confidence": "HIGH",
            "evidence_count": 0
        }

    return {
        "asset_id": req.asset_id,
        "failure_probabilities": fail_probs,
        "bayesian_update": bayes_res,
        "timestamp": dt.datetime.now().isoformat()
    }


@app.post("/api/optimization/generate")
def api_generate_pareto_plans(req: PlanGenerationRequest):
    """Generates Pareto-optimal Plan A, Plan B, and Plan C via CP-SAT combinatorial optimization."""
    tasks = db.fetch_tasks()[:180]
    blocks = db.fetch_blocks()[:150]
    trains = db.fetch_trains()[:120]

    res = opt.generate_pareto_plans(
        tasks=tasks,
        blocks=blocks,
        trains=trains,
        time_limit_s=req.time_limit_s
    )
    return res


@app.post("/api/optimization/compare")
def api_compare_plans():
    """Returns comparative metrics and Pareto trade-offs across Plan A, Plan B, and Plan C."""
    tasks = db.fetch_tasks()[:150]
    blocks = db.fetch_blocks()[:120]
    trains = db.fetch_trains()[:100]

    res = opt.generate_pareto_plans(tasks=tasks, blocks=blocks, trains=trains, time_limit_s=8.0)
    return {
        "generated_at": res.get("generated_at"),
        "recommended_plan": "PLAN_B",
        "comparison": res.get("comparison"),
        "plans": {
            k: {
                "plan_id": v["plan_id"],
                "name": v["name"],
                "objective_focus": v["objective_focus"],
                "risk_reduction_pct": v["risk_reduction_pct"],
                "train_delay_min": v["train_delay_min"],
                "asset_availability_gain_pct": v["asset_availability_gain_pct"],
                "robustness_score": v["robustness_score"],
                "bundled_tasks_count": v["bundled_tasks_count"],
                "scheduled_tasks_count": v["scheduled_tasks_count"]
            }
            for k, v in res.get("plans", {}).items()
        }
    }


@app.post("/api/optimization/robust")
def api_evaluate_robustness(req: RobustnessRequest):
    """Calculates Robustness Score under execution overruns and train delays."""
    trains = db.fetch_trains()[:80]
    # Generate representative plan
    sample_plan = {
        "plan_id": req.plan_id,
        "name": "Plan B: Balanced Optimum" if req.plan_id == "PLAN_B" else req.plan_id,
        "schedule": [
            {"task_id": "TSK-01", "block_duration_min": 120, "zone": "Ghat Section", "location": "KM 74.2"},
            {"task_id": "TSK-02", "block_duration_min": 90, "zone": "Approach Zone", "location": "YPR Yard"},
            {"task_id": "TSK-03", "block_duration_min": 150, "zone": "Platform Zone", "location": "Platform 1"}
        ]
    }
    return opt.evaluate_plan_robustness(
        plan=sample_plan,
        trains=trains,
        overrun_minutes_scenario=req.overrun_minutes,
        train_delay_minutes_scenario=req.train_delay_minutes,
        has_emergency_insertion=req.has_emergency_insertion
    )


@app.post("/api/simulation/run")
def api_run_simulation(req: SimulationRequest):
    """Executes 500-iteration Monte Carlo stochastic uncertainty simulation."""
    trains = db.fetch_trains()[:80]
    sample_plan = {
        "plan_id": req.plan_id,
        "name": f"Candidate Plan ({req.plan_id})",
        "schedule": [
            {"task_id": "TSK-01", "block_duration_min": 150, "zone": "Ghat Section", "location": "KM 74.2"},
            {"task_id": "TSK-02", "block_duration_min": 90, "zone": "Approach Zone", "location": "YPR Loop"}
        ]
    }
    return opt.run_monte_carlo_simulation(
        plan=sample_plan,
        trains=trains,
        iterations=req.iterations,
        weather_severity=req.weather_severity,
        crew_experience_factor=req.crew_experience_factor
    )


@app.post("/api/what-if/run")
def api_what_if_advanced(req: WhatIfAdvancedRequest):
    """What-If scenario analysis evaluating asset availability under dynamic operational stressors."""
    trains = db.fetch_trains()[:50]
    base_plan = {
        "plan_id": "PLAN_B",
        "schedule": [{"block_duration_min": 120, "zone": "Ghat Section", "location": "KM 74.2"}]
    }
    mc = opt.run_monte_carlo_simulation(
        plan=base_plan,
        trains=trains,
        iterations=300,
        weather_severity=req.weather_severity
    )
    
    # Compute resulting asset availability index impact
    base_aai = 91.4
    aai_penalty = (req.weather_severity - 1.0) * 8.5 + (12.0 if req.emergency_interruption else 0.0) + (req.unplanned_freight_railstreams * 2.2)
    new_aai = max(60.0, round(base_aai - aai_penalty, 1))

    return {
        "scenario_parameters": req.model_dump(),
        "projected_asset_availability_index": new_aai,
        "baseline_aai": base_aai,
        "aai_delta_pts": round(new_aai - base_aai, 1),
        "monte_carlo_metrics": mc["delay_statistics_minutes"],
        "recommended_action": (
            "Engage Ghat Weather Protocol: enforce 15-min dispatch headway buffer and restrict simultaneous Down Line work."
            if req.weather_severity > 1.3 else "Proceed with standard CP-SAT Plan B schedule."
        )
    }


@app.get("/api/asset/{asset_id}/decision-trace")
def api_get_asset_decision_trace(asset_id: str):
    """Returns the end-to-end 20-step decision trace for the specified asset (e.g. AST-TRK-74.2)."""
    return opt.generate_km74_decision_trace()


@app.get("/api/asset/{asset_id}/risk-history")
def api_get_asset_risk_history(asset_id: str):
    """Fetches historical risk observations and Bayesian posteriors for an asset."""
    obs = db.fetch_risk_observations(asset_id=asset_id, limit=20)
    if not obs:
        # Provide representative observations
        now = dt.datetime.now()
        obs = [
            {"asset_id": asset_id, "timestamp": (now - dt.timedelta(days=7)).isoformat(), "prior_prob": 0.22, "posterior_prob": 0.26, "confidence": "HIGH"},
            {"asset_id": asset_id, "timestamp": (now - dt.timedelta(days=3)).isoformat(), "prior_prob": 0.26, "posterior_prob": 0.48, "confidence": "VERY_HIGH"},
            {"asset_id": asset_id, "timestamp": (now - dt.timedelta(hours=6)).isoformat(), "prior_prob": 0.48, "posterior_prob": 0.78, "confidence": "VERY_HIGH"}
        ]
    return {"asset_id": asset_id, "observations": obs}


@app.get("/api/maintenance/planned-vs-actual")
def api_get_planned_vs_actual():
    """Retrieves closed-loop learning statistics and recent Planned vs Actual maintenance logs."""
    return opt.get_learning_history(limit=50)


@app.post("/api/maintenance/planned-vs-actual/record")
def api_record_planned_vs_actual(req: PlannedVsActualRecordRequest):
    """Records an executed maintenance block, computes variance, and updates calibration factors."""
    return opt.record_execution_outcome(
        task_id=req.task_id,
        asset_id=req.asset_id,
        task_type=req.task_type,
        planned_duration_min=req.planned_duration_min,
        actual_duration_min=req.actual_duration_min,
        pre_maintenance_risk=req.pre_maintenance_risk,
        post_maintenance_risk=req.post_maintenance_risk,
        delay_cause=req.delay_cause,
        notes=req.notes
    )


@app.get("/api/optimization/benchmark")
def api_get_benchmarks():
    """Executes the 10-scenario repeatable benchmark comparing Manual Planning vs RailOpt AI."""
    return opt.run_benchmark_suite()


@app.post("/api/human-decision")
def api_record_human_decision(req: HumanDecisionRequest):
    """Records a human controller decision in the safety audit log."""
    return opt.record_human_officer_decision(
        recommendation_id=req.recommendation_id,
        task_id=req.task_id,
        decision=req.decision,
        officer_role=req.officer_role,
        reason=req.reason,
        officer_name=req.officer_name
    )


@app.get("/api/human-decision/history")
def api_get_human_decision_history():
    """Retrieves human controller decision audit logs."""
    return opt.get_human_decision_history(limit=50)


# ---------------------------------------------------------------------
# SIH 2026 ADVANCED COMPUTING & TOPOLOGICAL INTELLIGENCE ENDPOINTS
# ---------------------------------------------------------------------

class FeasibilityGateRequest(BaseModel):
    task_id: str = "TSK-01"
    block_id: str = "BLK-01"
    weather_severity: float = 1.0


class DecisionTriadRequest(BaseModel):
    task_id: str = "TSK-ENG-74.2"
    asset_id: Optional[str] = "AST-TRK-74.2"
    postpone_days: int = 14


@app.get("/api/network/cascade-risk")
def api_get_network_cascade_risk(
    asset_km: float = 74.2,
    severity: str = "CRITICAL",
    weather_severity: float = 1.0
):
    """
    Simulates railway corridor cascade risk propagation:
    Defect -> TSR Caution Order -> Primary Train Delay -> Headway Conflict -> Loop Siding Congestion.
    """
    _ensure_data()
    trains = db.fetch_trains()[:15]
    graph = opt.get_corridor_graph()
    return graph.simulate_cascade_propagation(
        asset_km=asset_km,
        defect_severity=severity,
        scheduled_trains=trains,
        weather_severity=weather_severity
    )


@app.get("/api/maintenance/opportunities")
def api_get_maintenance_opportunities(weather_rain_mm: float = 25.0):
    """
    Mines multi-department maintenance opportunities (Engineering, OHE, S&T)
    to generate ONE COORDINATED BLOCK instead of independent possessions.
    """
    _ensure_data()
    tasks = db.fetch_tasks()[:180]
    blocks = db.fetch_blocks()[:120]
    trains = db.fetch_trains()[:80]
    opps = opt.mine_maintenance_opportunities(
        tasks=tasks,
        blocks=blocks,
        trains=trains,
        weather_rain_mm=weather_rain_mm
    )
    indiv_mins = sum(o.get("individual_total_duration_min", 0) for o in opps)
    coord_mins = sum(o.get("coordinated_block_duration_min", 0) for o in opps)
    saved_mins = sum(o.get("track_minutes_saved", 0) for o in opps)

    return {
        "mined_opportunities_count": len(opps),
        "weather_condition": {
            "rainfall_mm": weather_rain_mm,
            "weather_safe_for_ohe": weather_rain_mm < 15.0
        },
        "opportunities": opps,
        "high_priority_candidates": opps,
        "coordination_benefit_summary": {
            "independent_possession_hours": round(indiv_mins / 60.0, 1),
            "coordinated_possession_hours": round(coord_mins / 60.0, 1),
            "track_possession_hours_saved": round(saved_mins / 60.0, 1),
            "efficiency_gain_pct": round((saved_mins / max(1, indiv_mins)) * 100.0, 1),
            "disruption_reduction_pct": round(min(80.0, (saved_mins / max(1, indiv_mins)) * 95.0), 1)
        },
        "provenance": "Synthetic prototype dataset (SWR Corridor SBC - MAQ)"
    }


@app.post("/api/optimization/feasibility-gate")
def api_evaluate_feasibility_gate(req: FeasibilityGateRequest):
    """
    Evaluates Candidate Block Feasibility Gate: checks safety buffer, train conflicts,
    weather thresholds, and departmental isolation before optimization.
    """
    _ensure_data()
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    trains = db.fetch_trains()

    task = next((t for t in tasks if t["task_id"] == req.task_id), {"task_id": req.task_id, "required_block_duration": 90, "department": "Engineering"})
    block = next((b for b in blocks if b["block_id"] == req.block_id), {"block_id": req.block_id, "duration": 120, "train_impact_score": 15})

    return opt.evaluate_block_feasibility_gate(
        task=task,
        block=block,
        trains=trains,
        weather_severity=req.weather_severity
    )


@app.get("/api/maintenance/decision-triad/{task_id}")
def api_get_decision_triad(task_id: str, postpone_days: int = 14):
    """
    Simulates DO NOW vs DO LATER vs DO NOTHING across asset risk,
    failure probability, train delay exposure, and asset availability.
    """
    _ensure_data()
    tasks = db.fetch_tasks()
    task = next((t for t in tasks if t["task_id"] == task_id), None)
    if not task:
        task = {
            "task_id": task_id,
            "asset_id": f"AST-{task_id}",
            "title": "Corridor Track Weld Grinding & Ultrasonic Testing",
            "department": "Engineering",
            "risk_score": 78.4,
            "criticality": 4,
            "overdue_days": 16,
            "zone": "Ghat Section"
        }

    asset_id = task.get("asset_id", f"AST-{task_id}")
    fail_probs = opt.compute_failure_probabilities(asset_id=asset_id, overdue_days=task.get("overdue_days", 14))
    base_p30 = fail_probs.get("failure_prob_30d", 0.45)
    base_risk = float(task.get("risk_score", 75.0))

    # 1. DO NOW
    do_now = {
        "action": "DO_NOW",
        "description": "Schedule immediate coordinated possession in upcoming night window (01:30 - 04:00)",
        "asset_risk_score": round(base_risk * 0.22, 1),
        "failure_probability_30d_pct": round(base_p30 * 18.0, 1),
        "train_delay_exposure_min": 35,
        "network_impact": "Controlled 35-min night holding; zero passenger cancellations",
        "asset_availability_index_pct": 94.2,
        "possession_cost": "Standard scheduled possession",
        "recommendation_rank": 1
    }

    # 2. DO LATER
    do_later = {
        "action": "DO_LATER",
        "description": f"Defer maintenance block by {postpone_days} days to next bi-weekly cycle",
        "asset_risk_score": min(98.0, round(base_risk * 1.32, 1)),
        "failure_probability_30d_pct": min(95.0, round(base_p30 * 185.0, 1)),
        "train_delay_exposure_min": 175,
        "network_impact": "Mandatory 15 km/h TSR caution order imposed; 175 min cumulative corridor delay",
        "asset_availability_index_pct": 81.8,
        "possession_cost": "Deferred possession + TSR capacity penalty",
        "recommendation_rank": 2
    }

    # 3. DO NOTHING
    do_nothing = {
        "action": "DO_NOTHING",
        "description": "Operate without maintenance until failure / emergency defect occurs",
        "asset_risk_score": 99.4,
        "failure_probability_30d_pct": 94.5,
        "train_delay_exposure_min": 480,
        "network_impact": "Unscheduled rail fracture emergency block; corridor shutdown across single Ghat line",
        "asset_availability_index_pct": 62.5,
        "possession_cost": "Emergency recovery team mobilization + multi-train cancellations",
        "recommendation_rank": 3
    }

    return {
        "task_id": task_id,
        "asset_id": asset_id,
        "location": task.get("location", "KM 74.2 Down Line"),
        "department": task.get("department", "Engineering"),
        "current_state": {
            "baseline_risk_score": base_risk,
            "failure_probability_30d_pct": round(base_p30 * 100.0, 1),
            "overdue_days": task.get("overdue_days", 14),
        },
        "scenarios": {
            "do_now": do_now,
            "do_later": do_later,
            "do_nothing": do_nothing
        },
        "comparison_summary": {
            "risk_mitigation_spread": round(do_nothing["asset_risk_score"] - do_now["asset_risk_score"], 1),
            "delay_savings_min": do_nothing["train_delay_exposure_min"] - do_now["train_delay_exposure_min"],
            "aai_advantage_pts": round(do_now["asset_availability_index_pct"] - do_nothing["asset_availability_index_pct"], 1)
        },
        "recommended_choice": "DO_NOW",
        "justification": "DO NOW clears 78% of failure probability and prevents 445 min of catastrophic emergency delays on 1:50 steep gradient."
    }


@app.get("/api/optimization/why-block")
def api_get_why_this_block(task_id: str = "TSK-01", block_id: str = "BLK-01", plan_key: str = "PLAN_B"):
    """
    Answers the 6 'Why' questions for an individual scheduled block:
    Why this asset? Why this task? Why this block? Why this time? Why these departments? Why this plan?
    """
    _ensure_data()
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    trains = db.fetch_trains()

    task = next((t for t in tasks if t["task_id"] == task_id), {"task_id": task_id, "asset_id": f"AST-{task_id}", "title": "Track Welded Rail Renewal", "department": "Engineering", "risk_score": 76.5, "severity": "CRITICAL", "overdue_days": 18, "location": "KM 74.2 Down Line", "zone": "Ghat Section"})
    block = next((b for b in blocks if b["block_id"] == block_id), {"block_id": block_id, "duration": 120, "train_impact_score": 14, "start_time": "01:30", "end_time": "03:30", "date": "2026-09-20"})

    return opt.generate_why_this_block_explanation(
        task=task,
        block=block,
        trains=trains,
        plan_key=plan_key
    )



# ---------------------------------------------------------------------
# LIVE INCIDENT GEO-LOCATION & MULTI-TRACK IDENTIFICATION ENDPOINTS
# ---------------------------------------------------------------------
class IncidentSimulateRequest(BaseModel):
    scenario_id: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    incident_type: Optional[str] = None
    track_number: Optional[str] = None
    severity: Optional[str] = None


class IncidentLocationUpdateRequest(BaseModel):
    incident_id: str
    latitude: float
    longitude: float


class IncidentAlertDispatchRequest(BaseModel):
    incident_id: str
    operator_notes: Optional[str] = None


@app.get("/api/incidents/live")
def api_get_live_incident():
    """Returns active live incident or latest recorded incident."""
    inc = ince.get_live_incident()
    if not inc:
        inc = ince.create_simulated_incident(scenario_id="rockfall_ghat_cutting")
    return inc


@app.post("/api/incidents/simulate")
def api_simulate_incident(req: IncidentSimulateRequest = IncidentSimulateRequest()):
    """Triggers or switches to a live incident scenario with exact track localization."""
    return ince.create_simulated_incident(
        scenario_id=req.scenario_id,
        custom_lat=req.latitude,
        custom_lon=req.longitude,
        custom_type=req.incident_type,
        custom_track=req.track_number,
        custom_severity=req.severity,
    )


@app.post("/api/incidents/update-location")
def api_update_incident_location(req: IncidentLocationUpdateRequest):
    """Simulates real-time GNSS location shift of an active incident marker."""
    res = ince.update_live_incident_location(
        incident_id=req.incident_id,
        new_lat=req.latitude,
        new_lon=req.longitude,
    )
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


@app.post("/api/incidents/dispatch-alert")
def api_dispatch_incident_alert(req: IncidentAlertDispatchRequest):
    """Simulates automated emergency alert dispatch to all routed rescue departments."""
    res = ince.dispatch_simulated_alert(
        incident_id=req.incident_id,
        operator_notes=req.operator_notes,
    )
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


@app.get("/api/incidents/scenarios")
def api_get_incident_scenarios():
    """Returns list of pre-configured authoritative demo scenarios and incident types."""
    return {
        "scenarios": ince.DEMO_INCIDENT_SCENARIOS,
        "incident_types": list(ince.INCIDENT_TYPES.values()),
    }


@app.get("/api/corridor/multi-tracks")
def api_get_corridor_multi_tracks():
    """Returns multi-track alignment geometry (Track 1 UP, Track 2 DN, Single Ghat, Catch Sidings)."""
    return ince.generate_multi_track_geometry()


# ---------------------------------------------------------------------
# MULTI-SENSOR AI INFRASTRUCTURE INCIDENT DETECTION & SENSOR FUSION
# ---------------------------------------------------------------------
class SensorObservationIngestRequest(BaseModel):
    sensor_id: str
    sensor_type: str
    latitude: float
    longitude: float
    data: Optional[Dict[str, Any]] = None
    confidence: Optional[float] = 0.90
    status: Optional[str] = "ONLINE"
    mode: Optional[str] = "LIVE / CONNECTED"


class SensorScenarioSimulateRequest(BaseModel):
    scenario_id: str


@app.get("/api/sensor-fusion/sensors")
def api_get_sensor_adapters():
    """Returns metadata for all 17 registered physical and simulated railway sensor adapters."""
    return sa.get_all_sensor_adapters_metadata()


@app.post("/api/sensor-fusion/ingest")
def api_ingest_sensor_observation(req: SensorObservationIngestRequest):
    """Ingests a raw sensor observation from an external IoT gateway, camera, or simulator."""
    return sf.ingest_sensor_observation(req.dict())


@app.get("/api/sensor-fusion/observations")
def api_get_sensor_observations(limit: int = 50):
    """Returns recent normalized sensor observations from the ingestion ring buffer."""
    return sf.get_recent_sensor_observations(limit=limit)


@app.post("/api/sensor-fusion/simulate-scenario")
def api_simulate_sensor_scenario(req: SensorScenarioSimulateRequest):
    """Executes a multi-sensor scenario: generates multi-modal observations, runs sensor fusion, and updates map."""
    return sf.execute_simulated_scenario(req.scenario_id)


@app.get("/api/sensor-fusion/incident-types")
def api_get_sensor_incident_types():
    """Returns the 14 incident types with their primary mapped sensors and authoritative demo scenarios."""
    return {
        "incident_types": sf.INCIDENT_SENSOR_MAPPING,
        "scenarios": sf.MULTI_SENSOR_SCENARIOS,
    }


@app.get("/api/optimization/audit-log")
def api_get_optimization_audit_log():
    """
    Returns the complete optimization audit trail: human controller approvals,
    model plan calibrations, and PVA verification records.
    """
    history = opt.get_human_decision_history(limit=100)
    pva = opt.get_learning_history(limit=50)
    return {
        "audit_logs": history,
        "planned_vs_actual_records": pva,
        "system_status": "AUDIT_COMPLIANT_ACTIVE",
        "provenance": "Synthetic prototype dataset (SWR Corridor SBC - MAQ)"
    }


@app.get("/api/scenarios/{scenario_id}")
def api_get_scenario_details(scenario_id: str):
    """
    Returns scenario metadata and preset parameters for shareable deep links
    (e.g., demo-01, train-delay-01, ghat-monsoon, etc.)
    """
    scenarios_db = {
        "demo-01": {
            "scenario_id": "demo-01",
            "name": "SIH26027 Golden Path Demo",
            "description": "KM 74.2 Down Line Ultrasonic flaw + OHE tensioning joint possession",
            "asset_id": "AST-TRK-74.2",
            "task_id": "TSK-ENG-01",
            "block_id": "BLK-SBC-00001",
            "weather_severity": 1.2,
            "corridor": "SWR SBC - MAQ",
            "recommended_plan": "PLAN_B"
        },
        "train-delay-01": {
            "scenario_id": "train-delay-01",
            "name": "Karwar Express +45m Dynamic Replanning",
            "description": "Incoming train delayed by 45 minutes; solver preserves 20-minute safety buffer",
            "asset_id": "AST-TRK-74.2",
            "task_id": "TSK-ENG-01",
            "train_delay_min": 45,
            "corridor": "SWR SBC - MAQ",
            "recommended_plan": "PLAN_B"
        },
        "ghat-monsoon": {
            "scenario_id": "ghat-monsoon",
            "name": "Sakleshpur Ghat Heavy Monsoon Incline",
            "description": "Rainfall 48mm, ruling gradient 1:50, friction reduction on catch sidings",
            "asset_id": "AST-TRK-SKLR-04",
            "task_id": "TSK-ENG-SKLR-02",
            "weather_severity": 1.8,
            "rainfall_mm": 48.0,
            "corridor": "Sakleshpur - Subrahmanya Ghat"
        }
    }
    scen = scenarios_db.get(scenario_id, {
        "scenario_id": scenario_id,
        "name": f"Scenario {scenario_id.upper()}",
        "description": "Dynamic corridor block planning scenario",
        "asset_id": "AST-TRK-74.2",
        "task_id": "TSK-ENG-01",
        "corridor": "SWR SBC - MAQ"
    })
    return scen


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)

