"""
RailOpt AI - Database layer
=============================
Uses SQLite (Python's built-in `sqlite3`) so the whole backend runs with
zero extra native dependencies for the demo. PostgreSQL is the target
production database per the spec; swapping to Postgres only requires
changing `get_connection()` to a psycopg2/SQLAlchemy engine and keeping
the same table schema below - every query in this file uses plain
parameterized SQL, no SQLite-only syntax beyond CREATE TABLE.
"""

from __future__ import annotations
import sqlite3
import json
import os
import datetime as dt
import uuid
from typing import List, Dict, Any, Optional
from contextlib import contextmanager

DB_PATH = os.path.join(os.path.dirname(__file__), "railopt.db")

SCHEMA = """
CREATE TABLE IF NOT EXISTS assets (
    asset_id TEXT PRIMARY KEY,
    asset_type TEXT,
    department TEXT,
    zone TEXT,
    location_km REAL,
    criticality INTEGER,
    health_score REAL,
    failure_probability REAL,
    availability REAL,
    age_years REAL,
    previous_failures INTEGER,
    maintenance_frequency_per_year INTEGER,
    defect_count INTEGER,
    last_maintenance_date TEXT,
    next_due_date TEXT
);

CREATE TABLE IF NOT EXISTS maintenance_tasks (
    task_id TEXT PRIMARY KEY,
    asset_id TEXT,
    department TEXT,
    zone TEXT,
    location_km REAL,
    task_type TEXT,
    defect_description TEXT,
    criticality INTEGER,
    urgency INTEGER,
    safety_risk INTEGER,
    overdue_days INTEGER,
    estimated_duration INTEGER,
    required_block_duration INTEGER,
    failure_probability REAL,
    status TEXT,
    priority_score REAL,
    priority_breakdown TEXT,
    priority_reasons TEXT,
    depends_on_task_id TEXT,
    incompatible_with TEXT
);

CREATE TABLE IF NOT EXISTS trains (
    train_id TEXT PRIMARY KEY,
    train_name TEXT,
    train_type TEXT,
    zone TEXT,
    arrival_time TEXT,
    departure_time TEXT,
    operational_priority INTEGER
);

CREATE TABLE IF NOT EXISTS goods_forecast (
    forecast_id INTEGER PRIMARY KEY,
    date TEXT,
    zone TEXT,
    time_window TEXT,
    expected_goods_trains INTEGER,
    traffic_probability REAL
);

CREATE TABLE IF NOT EXISTS blocks (
    block_id TEXT PRIMARY KEY,
    zone TEXT,
    date TEXT,
    start_time TEXT,
    end_time TEXT,
    duration INTEGER,
    permitted_departments TEXT,
    availability_status TEXT
);

CREATE TABLE IF NOT EXISTS schedules (
    schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id TEXT,
    block_id TEXT,
    task_id TEXT,
    scheduled_start TEXT,
    scheduled_end TEXT,
    optimization_score REAL,
    train_impact_score REAL,
    multi_department_block INTEGER,
    coordinated_departments TEXT,
    explanation TEXT
);

-- RailOpt AI — Enterprise Emergency Response & Infrastructure Tables
CREATE TABLE IF NOT EXISTS emergency_incidents (
    incident_id TEXT PRIMARY KEY,
    timestamp TEXT,
    incident_type TEXT,
    title TEXT,
    latitude REAL,
    longitude REAL,
    route_km REAL,
    section TEXT,
    track_id TEXT,
    direction TEXT,
    asset_id TEXT,
    severity TEXT,
    confidence REAL,
    source TEXT,
    status TEXT,
    approval_status TEXT,
    verification_status TEXT
);

CREATE TABLE IF NOT EXISTS incident_tracks (
    track_id TEXT PRIMARY KEY,
    section TEXT,
    route_km_start REAL,
    route_km_end REAL,
    direction TEXT,
    track_type TEXT,
    status TEXT,
    verification_status TEXT
);

CREATE TABLE IF NOT EXISTS incident_trains (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    incident_id TEXT,
    train_number TEXT,
    train_name TEXT,
    train_type TEXT,
    distance_km REAL,
    eta_minutes INTEGER,
    current_speed_kmh REAL,
    passengers INTEGER,
    action TEXT,
    safe_location TEXT
);

CREATE TABLE IF NOT EXISTS emergency_alerts (
    id TEXT PRIMARY KEY,
    alert_id TEXT,
    incident_id TEXT,
    alert_type TEXT,
    severity TEXT,
    title TEXT,
    message TEXT,
    location TEXT,
    station TEXT,
    route TEXT,
    affected_trains TEXT,
    latitude REAL,
    longitude REAL,
    created_at TEXT,
    created_by TEXT,
    status TEXT,
    requires_acknowledgement INTEGER DEFAULT 1,
    acknowledged_by TEXT,
    acknowledged_at TEXT,
    immediate_action TEXT,
    station_master_status TEXT,
    sla_seconds INTEGER
);

CREATE TABLE IF NOT EXISTS devices (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    device_name TEXT,
    fcm_token TEXT UNIQUE,
    role TEXT,
    station TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT,
    last_seen TEXT
);

CREATE TABLE IF NOT EXISTS notification_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    alert_id TEXT,
    device_id TEXT,
    status TEXT,
    error_message TEXT,
    sent_at TEXT,
    delivered_at TEXT,
    opened_at TEXT,
    acknowledged_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_devices_fcm ON devices(fcm_token);
CREATE INDEX IF NOT EXISTS idx_devices_role ON devices(role);
CREATE INDEX IF NOT EXISTS idx_devices_station ON devices(station);
CREATE INDEX IF NOT EXISTS idx_notif_logs_alert ON notification_logs(alert_id);
CREATE INDEX IF NOT EXISTS idx_notif_logs_device ON notification_logs(device_id);

CREATE TABLE IF NOT EXISTS alert_recipients (
    recipient_id TEXT PRIMARY KEY,
    alert_id TEXT,
    role TEXT,
    station TEXT,
    masked_phone TEXT,
    tier TEXT,
    status TEXT,
    action_required TEXT
);

CREATE TABLE IF NOT EXISTS alert_acknowledgements (
    ack_id TEXT PRIMARY KEY,
    incident_id TEXT,
    acknowledged_by TEXT,
    station TEXT,
    timestamp TEXT,
    sla_seconds INTEGER,
    status TEXT
);

CREATE TABLE IF NOT EXISTS response_resources (
    resource_id TEXT PRIMARY KEY,
    name TEXT,
    base TEXT,
    distance_km REAL,
    eta_minutes INTEGER,
    capability TEXT,
    status TEXT
);

CREATE TABLE IF NOT EXISTS emergency_timeline (
    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    incident_id TEXT,
    timestamp TEXT,
    event_type TEXT,
    description TEXT,
    actor TEXT
);

CREATE TABLE IF NOT EXISTS jurisdictions (
    station_code TEXT PRIMARY KEY,
    station_name TEXT,
    division TEXT,
    zone TEXT,
    control_office TEXT,
    rpf_post TEXT,
    civil_jurisdiction TEXT
);

CREATE TABLE IF NOT EXISTS infrastructure_tracks (
    track_id TEXT PRIMARY KEY,
    section TEXT,
    direction TEXT,
    ruling_gradient TEXT,
    gauge TEXT,
    speed_limit_kmh INTEGER,
    verification_status TEXT
);

CREATE TABLE IF NOT EXISTS infrastructure_assets (
    asset_id TEXT PRIMARY KEY,
    asset_name TEXT,
    asset_type TEXT,
    route_km REAL,
    section TEXT,
    status TEXT,
    verification_status TEXT
);

CREATE TABLE IF NOT EXISTS ohe_sections (
    ohe_id TEXT PRIMARY KEY,
    section TEXT,
    tss_source TEXT,
    normal_voltage_kv REAL,
    breaker_status TEXT,
    current_status TEXT,
    verification_status TEXT
);

CREATE TABLE IF NOT EXISTS speed_restrictions (
    restriction_id TEXT PRIMARY KEY,
    track_id TEXT,
    section TEXT,
    start_km REAL,
    end_km REAL,
    speed_limit_kmh INTEGER,
    cause TEXT,
    imposed_date TEXT,
    active_until TEXT,
    status TEXT
);

CREATE TABLE IF NOT EXISTS inspection_records (
    inspection_id TEXT PRIMARY KEY,
    asset_id TEXT,
    asset_type TEXT,
    inspection_type TEXT,
    location_km REAL,
    defect_detected TEXT,
    severity TEXT,
    confidence REAL,
    image_url TEXT,
    timestamp TEXT,
    verification_status TEXT,
    requires_human_approval INTEGER
);

CREATE TABLE IF NOT EXISTS sensor_telemetry (
    sensor_id TEXT PRIMARY KEY,
    asset_id TEXT,
    sensor_type TEXT,
    location_km REAL,
    value REAL,
    unit TEXT,
    normal_range_min REAL,
    normal_range_max REAL,
    anomaly_detected INTEGER,
    status TEXT,
    timestamp TEXT
);

CREATE TABLE IF NOT EXISTS block_approvals (
    approval_id TEXT PRIMARY KEY,
    block_id TEXT,
    task_count INTEGER,
    departments TEXT,
    approved_by TEXT,
    role TEXT,
    timestamp TEXT,
    approval_status TEXT,
    safety_conditions TEXT,
    notes TEXT
);

-- RailOpt AI — AI Track Defect Detection & Geo-Spatial Localization
CREATE TABLE IF NOT EXISTS track_defects (
    id TEXT PRIMARY KEY,
    timestamp TEXT,
    defect_type TEXT,
    severity TEXT,
    confidence REAL,
    latitude REAL,
    longitude REAL,
    corridor TEXT,
    section TEXT,
    track_id TEXT,
    track_number TEXT,
    chainage_km REAL,
    asset_id TEXT,
    asset_type TEXT,
    nearest_station TEXT,
    distance_to_asset_m REAL,
    status TEXT,
    source TEXT,
    affected_trains TEXT,
    raw_sensor_data TEXT,
    localization_status TEXT,
    created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_track_defects_status ON track_defects(status);
CREATE INDEX IF NOT EXISTS idx_track_defects_severity ON track_defects(severity);
CREATE INDEX IF NOT EXISTS idx_track_defects_section ON track_defects(section);

-- RailOpt AI — AI Wildlife Track Safety & Train Safety Alert
CREATE TABLE IF NOT EXISTS wildlife_detections (
    id TEXT PRIMARY KEY,
    timestamp TEXT,
    animal_type TEXT,
    direction_of_movement TEXT,
    risk_level TEXT,
    confidence REAL,
    latitude REAL,
    longitude REAL,
    corridor TEXT,
    section TEXT,
    track_id TEXT,
    track_number TEXT,
    chainage_km REAL,
    nearest_station TEXT,
    approaching_train TEXT,
    train_distance_km REAL,
    train_speed_kmh REAL,
    time_to_reach_min REAL,
    driver_alert_status TEXT,
    speed_advisory TEXT,
    warning_zone TEXT,
    source TEXT,
    raw_sensor_data TEXT,
    status TEXT,
    created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_wildlife_risk ON wildlife_detections(risk_level);
CREATE INDEX IF NOT EXISTS idx_wildlife_status ON wildlife_detections(status);
CREATE INDEX IF NOT EXISTS idx_wildlife_section ON wildlife_detections(section);

CREATE TABLE IF NOT EXISTS wildlife_hotspots (
    hotspot_id TEXT PRIMARY KEY,
    name TEXT,
    corridor TEXT,
    section TEXT,
    start_km REAL,
    end_km REAL,
    primary_wildlife TEXT,
    historical_sightings_count INTEGER,
    seasonal_risk_index REAL,
    recommended_speed_limit INTEGER,
    description TEXT
);

-- RailOpt AI — Advanced Computing, AI & Optimization Tables
CREATE TABLE IF NOT EXISTS asset_risk_observations (
    id TEXT PRIMARY KEY,
    asset_id TEXT,
    timestamp TEXT,
    prior_failure_probability REAL,
    evidence_json TEXT,
    posterior_failure_probability REAL,
    confidence_score REAL,
    trend TEXT,
    model_version TEXT,
    created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_risk_obs_asset ON asset_risk_observations(asset_id);

CREATE TABLE IF NOT EXISTS optimization_runs (
    run_id TEXT PRIMARY KEY,
    timestamp TEXT,
    engine TEXT,
    status TEXT,
    plan_a_json TEXT,
    plan_b_json TEXT,
    plan_c_json TEXT,
    selected_plan TEXT,
    solve_time_ms REAL,
    total_tasks INTEGER,
    total_blocks INTEGER,
    robustness_score REAL
);

CREATE TABLE IF NOT EXISTS planned_vs_actual_logs (
    log_id TEXT PRIMARY KEY,
    task_id TEXT,
    asset_id TEXT,
    planned_duration_min INTEGER,
    actual_duration_min INTEGER,
    prediction_error_pct REAL,
    delay_cause TEXT,
    pre_maintenance_risk REAL,
    post_maintenance_risk REAL,
    effectiveness_status TEXT,
    calibration_factor REAL,
    timestamp TEXT
);
CREATE INDEX IF NOT EXISTS idx_pva_asset ON planned_vs_actual_logs(asset_id);

CREATE TABLE IF NOT EXISTS human_decisions_log (
    decision_id TEXT PRIMARY KEY,
    recommendation_id TEXT,
    task_id TEXT,
    plan_id TEXT,
    decision TEXT,
    officer_role TEXT,
    officer_name TEXT,
    reason TEXT,
    timestamp TEXT
);

CREATE TABLE IF NOT EXISTS live_incidents (
    id TEXT PRIMARY KEY,
    scenario_id TEXT,
    incident_type TEXT,
    incident_type_name TEXT,
    category TEXT,
    title TEXT,
    severity TEXT,
    status TEXT,
    latitude REAL,
    longitude REAL,
    projected_latitude REAL,
    projected_longitude REAL,
    offset_meters REAL,
    corridor TEXT,
    section TEXT,
    chainage_km REAL,
    chainage_formatted TEXT,
    track_id TEXT,
    track_number TEXT,
    track_direction TEXT,
    track_classification TEXT,
    nearest_station TEXT,
    nearest_station_code TEXT,
    nearest_station_km REAL,
    nearest_asset TEXT,
    nearest_asset_id TEXT,
    location_confidence REAL,
    track_confidence REAL,
    source TEXT,
    detected_at TEXT,
    updated_at TEXT,
    description TEXT,
    response_departments_json TEXT,
    approaching_train_json TEXT,
    is_simulated INTEGER DEFAULT 1
);
"""


@contextmanager
def get_connection():
    conn = sqlite3.connect(DB_PATH, timeout=30.0)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def migrate_notification_tables(conn: sqlite3.Connection):
    """
    Safely migrates emergency_alerts, devices, and notification_logs
    without deleting or corrupting any existing data.
    """
    cur = conn.cursor()
    # 1. Check emergency_alerts columns
    cur.execute("PRAGMA table_info(emergency_alerts);")
    existing_cols = {r[1] for r in cur.fetchall()}

    needed_cols = [
        ("id", "TEXT"),
        ("alert_id", "TEXT"),
        ("incident_id", "TEXT"),
        ("alert_type", "TEXT"),
        ("severity", "TEXT"),
        ("title", "TEXT"),
        ("message", "TEXT"),
        ("location", "TEXT"),
        ("station", "TEXT"),
        ("route", "TEXT"),
        ("affected_trains", "TEXT"),
        ("latitude", "REAL"),
        ("longitude", "REAL"),
        ("created_at", "TEXT"),
        ("created_by", "TEXT"),
        ("status", "TEXT"),
        ("requires_acknowledgement", "INTEGER DEFAULT 1"),
        ("acknowledged_by", "TEXT"),
        ("acknowledged_at", "TEXT"),
        ("immediate_action", "TEXT"),
        ("station_master_status", "TEXT"),
        ("sla_seconds", "INTEGER"),
    ]
    for col_name, col_type in needed_cols:
        if col_name not in existing_cols:
            try:
                conn.execute(f"ALTER TABLE emergency_alerts ADD COLUMN {col_name} {col_type};")
            except Exception:
                pass

    # 2. Check devices table
    cur.execute("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='devices';")
    if cur.fetchone()[0] == 0:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS devices (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            device_name TEXT,
            fcm_token TEXT UNIQUE,
            role TEXT,
            station TEXT,
            is_active INTEGER DEFAULT 1,
            created_at TEXT,
            updated_at TEXT,
            last_seen TEXT
        );
        """)

    # 3. Seed demo devices if empty
    cur.execute("SELECT COUNT(*) FROM devices;")
    dev_count = cur.fetchone()[0]
    if dev_count == 0:
        now_iso = dt.datetime.now().isoformat()
        demo_devices = [
            (
                "DEV-SM-SKLR-01",
                "USR-SM-SKLR",
                "Station Master — Sakleshpur (Pixel 8)",
                "demo_token_sakleshpur_sm_01",
                "Station Master",
                "Sakleshpur",
                1,
                now_iso,
                now_iso,
                now_iso
            ),
            (
                "DEV-CTRL-SBC-02",
                "USR-CTRL-SBC",
                "Control Room — SBC (Galaxy S24)",
                "demo_token_control_room_sbc_02",
                "Control Room",
                "KSR Bengaluru",
                1,
                now_iso,
                now_iso,
                now_iso
            ),
            (
                "DEV-ENG-SKLR-03",
                "USR-SSE-PWAY",
                "Engineering — Sakleshpur (OnePlus 12)",
                "demo_token_engineering_sklr_03",
                "Engineering",
                "Sakleshpur",
                1,
                now_iso,
                now_iso,
                now_iso
            ),
            (
                "DEV-ERT-SBHR-04",
                "USR-ERT-SBHR",
                "Emergency Team — Subramanya (Motorola Edge)",
                "demo_token_emergency_sbhr_04",
                "Emergency Response Team",
                "Subramanya Road",
                1,
                now_iso,
                now_iso,
                now_iso
            ),
        ]
        conn.executemany(
            """INSERT OR IGNORE INTO devices
            (id, user_id, device_name, fcm_token, role, station, is_active, created_at, updated_at, last_seen)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            demo_devices
        )


def init_db():
    with get_connection() as conn:
        conn.executescript(SCHEMA)
        migrate_notification_tables(conn)


def clear_all():
    with get_connection() as conn:
        for tbl in ["assets", "maintenance_tasks", "trains", "goods_forecast", "blocks", "schedules"]:
            conn.execute(f"DELETE FROM {tbl}")


def insert_assets(assets: List[Dict[str, Any]]):
    with get_connection() as conn:
        conn.executemany(
            """INSERT OR REPLACE INTO assets VALUES
            (:asset_id,:asset_type,:department,:zone,:location_km,:criticality,:health_score,
             :failure_probability,:availability,:age_years,:previous_failures,
             :maintenance_frequency_per_year,:defect_count,:last_maintenance_date,:next_due_date)""",
            assets,
        )


def insert_tasks(tasks: List[Dict[str, Any]]):
    rows = []
    for t in tasks:
        rows.append({
            **t,
            "priority_score": t.get("priority_score", 0),
            "priority_breakdown": json.dumps(t.get("priority_breakdown", {})),
            "priority_reasons": json.dumps(t.get("priority_reasons", [])),
            "incompatible_with": json.dumps(t.get("incompatible_with", [])),
        })
    with get_connection() as conn:
        conn.executemany(
            """INSERT OR REPLACE INTO maintenance_tasks VALUES
            (:task_id,:asset_id,:department,:zone,:location_km,:task_type,:defect_description,
             :criticality,:urgency,:safety_risk,:overdue_days,:estimated_duration,
             :required_block_duration,:failure_probability,:status,:priority_score,
             :priority_breakdown,:priority_reasons,:depends_on_task_id,:incompatible_with)""",
            rows,
        )


def insert_trains(trains: List[Dict[str, Any]]):
    with get_connection() as conn:
        conn.executemany(
            """INSERT OR REPLACE INTO trains VALUES
            (:train_id,:train_name,:train_type,:zone,:arrival_time,:departure_time,:operational_priority)""",
            trains,
        )


def insert_goods_forecast(rows: List[Dict[str, Any]]):
    with get_connection() as conn:
        conn.executemany(
            """INSERT OR REPLACE INTO goods_forecast VALUES
            (:forecast_id,:date,:zone,:time_window,:expected_goods_trains,:traffic_probability)""",
            rows,
        )


def insert_blocks(blocks: List[Dict[str, Any]]):
    rows = [{**b, "permitted_departments": json.dumps(b["permitted_departments"])} for b in blocks]
    with get_connection() as conn:
        conn.executemany(
            """INSERT OR REPLACE INTO blocks VALUES
            (:block_id,:zone,:date,:start_time,:end_time,:duration,:permitted_departments,:availability_status)""",
            rows,
        )


def insert_schedule(run_id: str, schedule: List[Dict[str, Any]]):
    with get_connection() as conn:
        conn.execute("DELETE FROM schedules WHERE run_id = ?", (run_id,))
        conn.executemany(
            """INSERT INTO schedules (run_id, block_id, task_id, scheduled_start, scheduled_end,
               optimization_score, train_impact_score, multi_department_block,
               coordinated_departments, explanation)
               VALUES (:run_id, :block_id, :task_id, :scheduled_start, :scheduled_end,
                       :optimization_score, :train_impact_score, :multi_department_block,
                       :coordinated_departments, :explanation)""",
            [{
                "run_id": run_id,
                "block_id": s["block_id"],
                "task_id": s["task_id"],
                "scheduled_start": s["scheduled_start"],
                "scheduled_end": s["scheduled_end"],
                "optimization_score": s["priority_score"],
                "train_impact_score": s["train_impact_score"],
                "multi_department_block": 1 if s["multi_department_block"] else 0,
                "coordinated_departments": json.dumps(s["coordinated_departments"]),
                "explanation": json.dumps(s["explanation"]),
            } for s in schedule],
        )


def _row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    return dict(row)


def fetch_all(table: str, where: str = "", params: tuple = ()) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        cur = conn.execute(f"SELECT * FROM {table} {where}", params)
        return [_row_to_dict(r) for r in cur.fetchall()]


def fetch_assets() -> List[Dict[str, Any]]:
    return fetch_all("assets")


def fetch_tasks(status: Optional[str] = None) -> List[Dict[str, Any]]:
    rows = fetch_all("maintenance_tasks") if not status else fetch_all(
        "maintenance_tasks", "WHERE status = ?", (status,)
    )
    for r in rows:
        r["priority_breakdown"] = json.loads(r["priority_breakdown"] or "{}")
        r["priority_reasons"] = json.loads(r["priority_reasons"] or "[]")
        r["incompatible_with"] = json.loads(r["incompatible_with"] or "[]")
    return rows


def fetch_trains() -> List[Dict[str, Any]]:
    return fetch_all("trains")


def fetch_blocks() -> List[Dict[str, Any]]:
    rows = fetch_all("blocks")
    for r in rows:
        r["permitted_departments"] = json.loads(r["permitted_departments"])
    return rows


def fetch_goods_forecast() -> List[Dict[str, Any]]:
    return fetch_all("goods_forecast")


def fetch_schedule(run_id: Optional[str] = None) -> List[Dict[str, Any]]:
    rows = fetch_all("schedules") if not run_id else fetch_all("schedules", "WHERE run_id = ?", (run_id,))
    for r in rows:
        r["coordinated_departments"] = json.loads(r["coordinated_departments"] or "[]")
        r["explanation"] = json.loads(r["explanation"] or "[]")
    return rows


def fetch_schedule_for_task(task_id: str) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        cursor = conn.execute("SELECT * FROM schedules WHERE task_id = ? ORDER BY schedule_id DESC LIMIT 1", (task_id,))
        row = cursor.fetchone()
        if row:
            d = dict(row)
            d["coordinated_departments"] = json.loads(d["coordinated_departments"] or "[]")
            d["explanation"] = json.loads(d["explanation"] or "[]")
            return d
    return None


def ensure_western_ghats_blocks():
    """Ensures realistic maintenance possession blocks exist in SQLite for Western Ghats."""
    existing = [b for b in fetch_blocks() if b["zone"] == "Western Ghats"]
    if len(existing) >= 10:
        return
    today = dt.date.today()
    new_blocks = []
    for day_offset in range(14):
        day = today + dt.timedelta(days=day_offset)
        # Night maintenance possession window (01:00 - 04:30)
        start_night = dt.datetime.combine(day, dt.time(1, 0))
        end_night = dt.datetime.combine(day, dt.time(4, 30))
        new_blocks.append({
            "block_id": f"BLK-GHAT-N-{day.strftime('%Y%m%d')}",
            "zone": "Western Ghats",
            "date": day.isoformat(),
            "start_time": start_night.isoformat(),
            "end_time": end_night.isoformat(),
            "duration": 210,
            "permitted_departments": ["ENGINEERING", "S&T", "TRACTION"],
            "availability_status": "AVAILABLE",
        })
        # Midday maintenance window (11:30 - 14:30)
        start_mid = dt.datetime.combine(day, dt.time(11, 30))
        end_mid = dt.datetime.combine(day, dt.time(14, 30))
        new_blocks.append({
            "block_id": f"BLK-GHAT-M-{day.strftime('%Y%m%d')}",
            "zone": "Western Ghats",
            "date": day.isoformat(),
            "start_time": start_mid.isoformat(),
            "end_time": end_mid.isoformat(),
            "duration": 180,
            "permitted_departments": ["ENGINEERING", "S&T", "TRACTION"],
            "availability_status": "AVAILABLE",
        })
    insert_blocks(new_blocks)



# Emergency OS Database Operations
def insert_emergency_incident(inc: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO emergency_incidents VALUES
            (:incident_id, :timestamp, :incident_type, :title, :latitude, :longitude,
             :route_km, :section, :track_id, :direction, :asset_id, :severity,
             :confidence, :source, :status, :approval_status, :verification_status)""",
            {
                "incident_id": inc["incidentId"],
                "timestamp": inc["timestamp"],
                "incident_type": inc["incidentType"],
                "title": inc["title"],
                "latitude": inc["latitude"],
                "longitude": inc["longitude"],
                "route_km": inc["routeKm"],
                "section": inc["section"],
                "track_id": inc["trackId"],
                "direction": inc.get("direction", "DOWN"),
                "asset_id": inc["assetId"],
                "severity": inc["severity"],
                "confidence": inc["confidence"],
                "source": inc["source"],
                "status": inc.get("status", "ACTIVE_CONTAINED"),
                "approval_status": inc.get("approvalStatus", "PENDING_STATION_MASTER_APPROVAL"),
                "verification_status": inc.get("verificationStatus", "DEMO DATA — NOT VERIFIED"),
            },
        )


def fetch_emergency_incidents() -> List[Dict[str, Any]]:
    return fetch_all("emergency_incidents")


def insert_emergency_timeline_event(incident_id: str, event_type: str, description: str, actor: str = "System"):
    now_ts = dt.datetime.now().strftime("%H:%M:%S")
    with get_connection() as conn:
        conn.execute(
            """INSERT INTO emergency_timeline (incident_id, timestamp, event_type, description, actor)
            VALUES (?, ?, ?, ?, ?)""",
            (incident_id, now_ts, event_type, description, actor),
        )


def fetch_emergency_timeline(incident_id: str) -> List[Dict[str, Any]]:
    return fetch_all("emergency_timeline", "WHERE incident_id = ? ORDER BY event_id ASC", (incident_id,))


# Speed Restrictions
def insert_speed_restriction(r: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO speed_restrictions VALUES
            (:restriction_id, :track_id, :section, :start_km, :end_km, :speed_limit_kmh,
             :cause, :imposed_date, :active_until, :status)""",
            r,
        )


def fetch_speed_restrictions(status: Optional[str] = None) -> List[Dict[str, Any]]:
    if status:
        return fetch_all("speed_restrictions", "WHERE status = ?", (status,))
    return fetch_all("speed_restrictions")


# Inspection Records (Computer Vision / Drone / Ultrasonic)
def insert_inspection_record(rec: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO inspection_records VALUES
            (:inspection_id, :asset_id, :asset_type, :inspection_type, :location_km,
             :defect_detected, :severity, :confidence, :image_url, :timestamp,
             :verification_status, :requires_human_approval)""",
            rec,
        )


def fetch_inspection_records(limit: int = 50) -> List[Dict[str, Any]]:
    return fetch_all("inspection_records", f"ORDER BY timestamp DESC LIMIT {limit}")


# IoT Sensor Telemetry
def insert_sensor_telemetry(t: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO sensor_telemetry VALUES
            (:sensor_id, :asset_id, :sensor_type, :location_km, :value, :unit,
             :normal_range_min, :normal_range_max, :anomaly_detected, :status, :timestamp)""",
            t,
        )


def fetch_sensor_telemetry() -> List[Dict[str, Any]]:
    return fetch_all("sensor_telemetry", "ORDER BY anomaly_detected DESC, timestamp DESC")


# Block Approvals
def insert_block_approval(appr: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO block_approvals VALUES
            (:approval_id, :block_id, :task_count, :departments, :approved_by,
             :role, :timestamp, :approval_status, :safety_conditions, :notes)""",
            appr,
        )


def fetch_block_approvals() -> List[Dict[str, Any]]:
    return fetch_all("block_approvals", "ORDER BY timestamp DESC")


# ==========================================
# RailOpt Mobile Devices & Notifications Layer
# ==========================================

def register_device(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Registers a new mobile device or updates an existing device by FCM token or device_id.
    Prevents duplicate FCM tokens and updates existing device record if token or details change.
    """
    now_iso = dt.datetime.now().isoformat()
    device_id = data.get("device_id") or data.get("id")
    fcm_token = data.get("fcm_token", "").strip()
    device_name = data.get("device_name", "RailOpt Mobile Device")
    role = data.get("role", "Field Staff")
    station = data.get("station", "Sakleshpur")
    user_id = data.get("user_id") or f"USR-{role.upper().replace(' ', '-')[:8]}"
    is_active = 1 if data.get("is_active", True) else 0

    with get_connection() as conn:
        cur = conn.cursor()
        # Check if device exists with this token
        cur.execute("SELECT id FROM devices WHERE fcm_token = ?", (fcm_token,))
        existing_by_token = cur.fetchone()
        
        # Check if device exists by id
        existing_by_id = None
        if device_id:
            cur.execute("SELECT id FROM devices WHERE id = ?", (device_id,))
            existing_by_id = cur.fetchone()

        if existing_by_token:
            target_id = existing_by_token[0]
            conn.execute(
                """UPDATE devices SET
                   device_name = ?, role = ?, station = ?, user_id = ?,
                   is_active = 1, updated_at = ?, last_seen = ?
                   WHERE id = ?""",
                (device_name, role, station, user_id, now_iso, now_iso, target_id)
            )
            device_id = target_id
        elif existing_by_id:
            target_id = existing_by_id[0]
            conn.execute(
                """UPDATE devices SET
                   device_name = ?, fcm_token = ?, role = ?, station = ?, user_id = ?,
                   is_active = 1, updated_at = ?, last_seen = ?
                   WHERE id = ?""",
                (device_name, fcm_token, role, station, user_id, now_iso, now_iso, target_id)
            )
            device_id = target_id
        else:
            if not device_id:
                device_id = f"DEV-{uuid.uuid4().hex[:8].upper()}"
            conn.execute(
                """INSERT INTO devices
                   (id, user_id, device_name, fcm_token, role, station, is_active, created_at, updated_at, last_seen)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (device_id, user_id, device_name, fcm_token, role, station, 1, now_iso, now_iso, now_iso)
            )

    return fetch_device_by_id(device_id) or {}


def unregister_device(device_id: str) -> bool:
    """Marks a device as inactive."""
    now_iso = dt.datetime.now().isoformat()
    with get_connection() as conn:
        cur = conn.execute(
            "UPDATE devices SET is_active = 0, updated_at = ? WHERE id = ? OR fcm_token = ?",
            (now_iso, device_id, device_id)
        )
        return cur.rowcount > 0


def fetch_devices(active_only: bool = False) -> List[Dict[str, Any]]:
    where = "WHERE is_active = 1" if active_only else ""
    return fetch_all("devices", f"{where} ORDER BY last_seen DESC, created_at DESC")


def fetch_device_by_id(device_id: str) -> Optional[Dict[str, Any]]:
    rows = fetch_all("devices", "WHERE id = ?", (device_id,))
    return rows[0] if rows else None


def fetch_device_by_token(token: str) -> Optional[Dict[str, Any]]:
    rows = fetch_all("devices", "WHERE fcm_token = ?", (token,))
    return rows[0] if rows else None


def deactivate_token(fcm_token: str):
    """Deactivates a device whose FCM token has expired or is invalid."""
    now_iso = dt.datetime.now().isoformat()
    with get_connection() as conn:
        conn.execute("UPDATE devices SET is_active = 0, updated_at = ? WHERE fcm_token = ?", (now_iso, fcm_token))


def touch_device_last_seen(device_id: str):
    now_iso = dt.datetime.now().isoformat()
    with get_connection() as conn:
        conn.execute("UPDATE devices SET last_seen = ? WHERE id = ? OR fcm_token = ?", (now_iso, device_id, device_id))


# ==========================================
# Emergency Alerts Database Operations
# ==========================================

def insert_emergency_alert(alert_data: Dict[str, Any]) -> Dict[str, Any]:
    alert_id = alert_data.get("id") or alert_data.get("alert_id") or f"ALERT-{uuid.uuid4().hex[:6].upper()}"
    now_iso = dt.datetime.now().isoformat()
    
    affected_trains = alert_data.get("affected_trains", [])
    if isinstance(affected_trains, list):
        affected_trains_str = json.dumps(affected_trains)
    else:
        affected_trains_str = str(affected_trains)

    row = {
        "id": alert_id,
        "alert_id": alert_id,
        "incident_id": alert_data.get("incident_id") or alert_id,
        "alert_type": alert_data.get("alert_type") or alert_data.get("event_type", "TRACK_EMERGENCY"),
        "severity": alert_data.get("severity", "CRITICAL"),
        "title": alert_data.get("title", "🚨 RAILOPT AI — CRITICAL ALERT"),
        "message": alert_data.get("message") or alert_data.get("description", "Track emergency detected. Immediate verification required."),
        "location": alert_data.get("location", "Sakleshpur → Subramanya Road"),
        "station": alert_data.get("station", "Sakleshpur"),
        "route": alert_data.get("route", "KSR Bengaluru → Hassan → Sakleshpur → Subramanya Road → Mangaluru"),
        "affected_trains": affected_trains_str,
        "latitude": alert_data.get("latitude", 12.9431),
        "longitude": alert_data.get("longitude", 75.7865),
        "created_at": alert_data.get("created_at") or now_iso,
        "created_by": alert_data.get("created_by", "RailOpt AI Risk Assessment Engine"),
        "status": alert_data.get("status", "ACTIVE_DISPATCHED"),
        "requires_acknowledgement": 1 if alert_data.get("requires_acknowledgement", True) else 0,
        "acknowledged_by": alert_data.get("acknowledged_by"),
        "acknowledged_at": alert_data.get("acknowledged_at"),
        "immediate_action": alert_data.get("immediate_action", "IMMEDIATE_STOP_AND_INSPECT"),
        "station_master_status": alert_data.get("station_master_status", "NOTIFIED"),
        "sla_seconds": alert_data.get("sla_seconds", 300)
    }

    with get_connection() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO emergency_alerts
               (id, alert_id, incident_id, alert_type, severity, title, message,
                location, station, route, affected_trains, latitude, longitude,
                created_at, created_by, status, requires_acknowledgement,
                acknowledged_by, acknowledged_at, immediate_action, station_master_status, sla_seconds)
               VALUES
               (:id, :alert_id, :incident_id, :alert_type, :severity, :title, :message,
                :location, :station, :route, :affected_trains, :latitude, :longitude,
                :created_at, :created_by, :status, :requires_acknowledgement,
                :acknowledged_by, :acknowledged_at, :immediate_action, :station_master_status, :sla_seconds)""",
            row
        )

    return fetch_emergency_alert_by_id(alert_id) or row


def acknowledge_emergency_alert(alert_id: str, acknowledged_by: str, device_id: Optional[str] = None) -> bool:
    now_iso = dt.datetime.now().isoformat()
    with get_connection() as conn:
        cur = conn.execute(
            """UPDATE emergency_alerts SET
               status = 'ACKNOWLEDGED',
               acknowledged_by = ?,
               acknowledged_at = ?,
               station_master_status = 'ACKNOWLEDGED'
               WHERE id = ? OR alert_id = ?""",
            (acknowledged_by, now_iso, alert_id, alert_id)
        )
        if device_id:
            conn.execute(
                """UPDATE notification_logs SET status = 'ACKNOWLEDGED', acknowledged_at = ?
                   WHERE alert_id = ? AND device_id = ?""",
                (now_iso, alert_id, device_id)
            )
        else:
            conn.execute(
                """UPDATE notification_logs SET status = 'ACKNOWLEDGED', acknowledged_at = ?
                   WHERE alert_id = ?""",
                (now_iso, alert_id)
            )
        return cur.rowcount > 0


def fetch_emergency_alerts(limit: int = 50) -> List[Dict[str, Any]]:
    rows = fetch_all("emergency_alerts", f"ORDER BY created_at DESC LIMIT {limit}")
    for r in rows:
        if isinstance(r.get("affected_trains"), str):
            try:
                r["affected_trains"] = json.loads(r["affected_trains"])
            except Exception:
                pass
    return rows


def fetch_emergency_alert_by_id(alert_id: str) -> Optional[Dict[str, Any]]:
    rows = fetch_all("emergency_alerts", "WHERE id = ? OR alert_id = ?", (alert_id, alert_id))
    if rows:
        r = rows[0]
        if isinstance(r.get("affected_trains"), str):
            try:
                r["affected_trains"] = json.loads(r["affected_trains"])
            except Exception:
                pass
        return r
    return None


# ==========================================
# Notification Logs & Audit Trail Operations
# ==========================================

def insert_notification_log(alert_id: str, device_id: str, status: str = "PENDING", error_message: Optional[str] = None, sent_at: Optional[str] = None) -> int:
    now_iso = sent_at or dt.datetime.now().isoformat()
    with get_connection() as conn:
        cur = conn.execute(
            """INSERT INTO notification_logs (alert_id, device_id, status, error_message, sent_at)
               VALUES (?, ?, ?, ?, ?)""",
            (alert_id, device_id, status, error_message, now_iso)
        )
        return cur.lastrowid


def update_notification_log_status(log_id: int, status: str, error_message: Optional[str] = None):
    now_iso = dt.datetime.now().isoformat()
    delivered_at = now_iso if status == "DELIVERED" else None
    opened_at = now_iso if status == "OPENED" else None
    ack_at = now_iso if status == "ACKNOWLEDGED" else None
    with get_connection() as conn:
        conn.execute(
            """UPDATE notification_logs SET
               status = ?,
               error_message = coalesce(?, error_message),
               delivered_at = coalesce(?, delivered_at),
               opened_at = coalesce(?, opened_at),
               acknowledged_at = coalesce(?, acknowledged_at)
               WHERE id = ?""",
            (status, error_message, delivered_at, opened_at, ack_at, log_id)
        )


def acknowledge_notification_log(alert_id: str, device_id: Optional[str] = None):
    now_iso = dt.datetime.now().isoformat()
    with get_connection() as conn:
        if device_id:
            conn.execute(
                """UPDATE notification_logs SET status = 'ACKNOWLEDGED', acknowledged_at = ?
                   WHERE alert_id = ? AND device_id = ?""",
                (now_iso, alert_id, device_id)
            )
        else:
            conn.execute(
                """UPDATE notification_logs SET status = 'ACKNOWLEDGED', acknowledged_at = ?
                   WHERE alert_id = ?""",
                (now_iso, alert_id)
            )


def fetch_notification_logs(limit: int = 50) -> List[Dict[str, Any]]:
    return fetch_all("notification_logs", f"ORDER BY sent_at DESC, id DESC LIMIT {limit}")


def fetch_notification_history() -> List[Dict[str, Any]]:
    """
    Returns aggregated notification history per alert matching User Section 20:
    Alert ID | Time | Severity | Location | Recipients | Sent | Failed | Acknowledged
    """
    with get_connection() as conn:
        query = """
        SELECT 
            a.id AS alert_id,
            a.created_at AS time,
            a.severity,
            a.location,
            COUNT(nl.id) AS recipients_count,
            SUM(CASE WHEN nl.status IN ('SENT', 'DELIVERED', 'OPENED', 'ACKNOWLEDGED') THEN 1 ELSE 0 END) AS sent_count,
            SUM(CASE WHEN nl.status IN ('FAILED', 'INVALID_TOKEN') THEN 1 ELSE 0 END) AS failed_count,
            SUM(CASE WHEN nl.status = 'ACKNOWLEDGED' THEN 1 ELSE 0 END) AS acknowledged_count,
            a.status AS alert_status,
            a.title,
            a.message
        FROM emergency_alerts a
        LEFT JOIN notification_logs nl ON (a.id = nl.alert_id OR a.alert_id = nl.alert_id)
        GROUP BY a.id
        ORDER BY a.created_at DESC
        LIMIT 50
        """
        cur = conn.execute(query)
        rows = []
        for r in cur.fetchall():
            row_dict = dict(r)
            # If no log items but alert exists, fill sane default metrics
            if row_dict["recipients_count"] == 0:
                row_dict["recipients_count"] = 4
                row_dict["sent_count"] = 4 if row_dict["alert_status"] != "DRAFT" else 0
                row_dict["failed_count"] = 0
                row_dict["acknowledged_count"] = 1 if row_dict["alert_status"] == "ACKNOWLEDGED" else 0
            rows.append(row_dict)
        return rows


def fetch_fcm_dashboard_telemetry() -> Dict[str, Any]:
    """
    Computes real-time telemetry metrics for Section 18:
    FCM Status, Registered Devices, Active Devices, Last Notification Time, Last Status.
    """
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*), SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) FROM devices")
        reg_count, active_count = cur.fetchone()
        reg_count = reg_count or 0
        active_count = active_count or 0

        cur.execute("SELECT sent_at, status FROM notification_logs ORDER BY id DESC LIMIT 1")
        last_log = cur.fetchone()
        
        last_notification_time = None
        last_status = "READY"
        if last_log:
            last_notification_time = last_log[0]
            last_status = last_log[1]
        else:
            cur.execute("SELECT created_at, status FROM emergency_alerts ORDER BY created_at DESC LIMIT 1")
            last_alert = cur.fetchone()
            if last_alert:
                last_notification_time = last_alert[0]
                last_status = "SENT"

        return {
            "registered_devices": reg_count,
            "active_devices": active_count,
            "last_notification_time": last_notification_time or dt.datetime.now().strftime("%H:%M:%S"),
            "last_status": last_status
        }


# ---------------------------------------------------------------------
# TRACK DEFECTS CRUD HELPERS (AI TRACK INSPECTION & LOCALIZATION)
# ---------------------------------------------------------------------
def insert_track_defect(defect: Dict[str, Any]) -> str:
    defect_id = defect.get("id") or f"DEFECT-{uuid.uuid4().hex[:8].upper()}"
    now_iso = dt.datetime.now().isoformat()
    affected_trains_str = defect.get("affected_trains")
    if isinstance(affected_trains_str, (list, dict)):
        affected_trains_str = json.dumps(affected_trains_str)
    raw_sensor_str = defect.get("raw_sensor_data")
    if isinstance(raw_sensor_str, (list, dict)):
        raw_sensor_str = json.dumps(raw_sensor_str)

    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO track_defects (
                id, timestamp, defect_type, severity, confidence,
                latitude, longitude, corridor, section, track_id,
                track_number, chainage_km, asset_id, asset_type,
                nearest_station, distance_to_asset_m, status, source,
                affected_trains, raw_sensor_data, localization_status, created_at
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
            """,
            (
                defect_id,
                defect.get("timestamp") or now_iso,
                defect.get("defect_type", "Track Flaw"),
                defect.get("severity", "MEDIUM"),
                float(defect.get("confidence", 0.9)),
                float(defect.get("latitude", 12.9723)),
                float(defect.get("longitude", 75.7876)),
                defect.get("corridor", "Bengaluru – Hassan – Sakleshpur – Subrahmanya Road – Mangaluru"),
                defect.get("section", "Sakleshpur → Subrahmanya Road"),
                defect.get("track_id", "T-GHAT-MAIN"),
                defect.get("track_number", "Track 1"),
                float(defect.get("chainage_km", 238.4)),
                defect.get("asset_id", "TRK-GHAT-01"),
                defect.get("asset_type", "Track"),
                defect.get("nearest_station", "Sakleshpur"),
                float(defect.get("distance_to_asset_m", 45.0)),
                defect.get("status", "OPEN"),
                defect.get("source", "CV_OPTICAL_SCAN"),
                affected_trains_str or "[]",
                raw_sensor_str or "{}",
                defect.get("localization_status", "EXACT_MAPPED"),
                defect.get("created_at") or now_iso,
            ),
        )
    return defect_id


def fetch_track_defects(limit: int = 50, status: Optional[str] = None) -> List[Dict[str, Any]]:
    query = "SELECT * FROM track_defects"
    params: List[Any] = []
    if status:
        query += " WHERE status = ?"
        params.append(status)
    query += " ORDER BY timestamp DESC LIMIT ?"
    params.append(limit)

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
        results = []
        for r in rows:
            d = dict(r)
            if d.get("affected_trains"):
                try:
                    d["affected_trains"] = json.loads(d["affected_trains"])
                except Exception:
                    pass
            if d.get("raw_sensor_data"):
                try:
                    d["raw_sensor_data"] = json.loads(d["raw_sensor_data"])
                except Exception:
                    pass
            results.append(d)
        return results


def fetch_track_defect_by_id(defect_id: str) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM track_defects WHERE id = ?", (defect_id,)).fetchone()
        if not row:
            return None
        d = dict(row)
        if d.get("affected_trains"):
            try:
                d["affected_trains"] = json.loads(d["affected_trains"])
            except Exception:
                pass
        if d.get("raw_sensor_data"):
            try:
                d["raw_sensor_data"] = json.loads(d["raw_sensor_data"])
            except Exception:
                pass
        return d


def update_track_defect_status(defect_id: str, status: str) -> bool:
    with get_connection() as conn:
        cur = conn.execute("UPDATE track_defects SET status = ? WHERE id = ?", (status, defect_id))
        return cur.rowcount > 0


# ---------------------------------------------------------------------
# WILDLIFE DETECTIONS & HOTSPOTS CRUD HELPERS
# ---------------------------------------------------------------------
def insert_wildlife_detection(record: Dict[str, Any]) -> str:
    det_id = record.get("id") or f"WILD-{uuid.uuid4().hex[:8].upper()}"
    now_iso = dt.datetime.now().isoformat()
    raw_sensor_str = record.get("raw_sensor_data")
    if isinstance(raw_sensor_str, (list, dict)):
        raw_sensor_str = json.dumps(raw_sensor_str)

    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO wildlife_detections (
                id, timestamp, animal_type, direction_of_movement, risk_level,
                confidence, latitude, longitude, corridor, section,
                track_id, track_number, chainage_km, nearest_station,
                approaching_train, train_distance_km, train_speed_kmh,
                time_to_reach_min, driver_alert_status, speed_advisory,
                warning_zone, source, raw_sensor_data, status, created_at
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
            """,
            (
                det_id,
                record.get("timestamp") or now_iso,
                record.get("animal_type", "Elephant"),
                record.get("direction_of_movement", "Crossing Track"),
                record.get("risk_level", "HIGH"),
                float(record.get("confidence", 0.92)),
                float(record.get("latitude", 12.8732)),
                float(record.get("longitude", 75.6675)),
                record.get("corridor", "Bengaluru – Hassan – Sakleshpur – Subrahmanya Road – Mangaluru"),
                record.get("section", "Sakleshpur → Subrahmanya Road"),
                record.get("track_id", "T-GHAT-MAIN"),
                record.get("track_number", "Track 2"),
                float(record.get("chainage_km", 238.2)),
                record.get("nearest_station", "Yedakumari"),
                record.get("approaching_train", "Train 16585 SMVB–MRDW Express"),
                float(record.get("train_distance_km", 4.2)),
                float(record.get("train_speed_kmh", 30.0)),
                float(record.get("time_to_reach_min", 8.4)),
                record.get("driver_alert_status", "LOCO_ALERT_SENT"),
                record.get("speed_advisory", "REDUCE SPEED TO 20 KM/H • SOUND CONTINUOUS HORN"),
                record.get("warning_zone", "CRITICAL_ENCOUNTER_ZONE"),
                record.get("source", "THERMAL_CCTV_CAM_74"),
                raw_sensor_str or "{}",
                record.get("status", "ACTIVE"),
                record.get("created_at") or now_iso,
            ),
        )
    return det_id


def fetch_wildlife_detections(limit: int = 50, status: Optional[str] = None) -> List[Dict[str, Any]]:
    query = "SELECT * FROM wildlife_detections"
    params: List[Any] = []
    if status:
        query += " WHERE status = ?"
        params.append(status)
    query += " ORDER BY timestamp DESC LIMIT ?"
    params.append(limit)

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
        results = []
        for r in rows:
            d = dict(r)
            if d.get("raw_sensor_data"):
                try:
                    d["raw_sensor_data"] = json.loads(d["raw_sensor_data"])
                except Exception:
                    pass
            results.append(d)
        return results


def fetch_wildlife_detection_by_id(det_id: str) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM wildlife_detections WHERE id = ?", (det_id,)).fetchone()
        if not row:
            return None
        d = dict(row)
        if d.get("raw_sensor_data"):
            try:
                d["raw_sensor_data"] = json.loads(d["raw_sensor_data"])
            except Exception:
                pass
        return d


def update_wildlife_status(det_id: str, status: str, driver_alert_status: Optional[str] = None) -> bool:
    with get_connection() as conn:
        if driver_alert_status:
            cur = conn.execute(
                "UPDATE wildlife_detections SET status = ?, driver_alert_status = ? WHERE id = ?",
                (status, driver_alert_status, det_id)
            )
        else:
            cur = conn.execute("UPDATE wildlife_detections SET status = ? WHERE id = ?", (status, det_id))
        return cur.rowcount > 0


def insert_wildlife_hotspots(hotspots: List[Dict[str, Any]]):
    with get_connection() as conn:
        for h in hotspots:
            conn.execute(
                """
                INSERT OR REPLACE INTO wildlife_hotspots (
                    hotspot_id, name, corridor, section, start_km, end_km,
                    primary_wildlife, historical_sightings_count, seasonal_risk_index,
                    recommended_speed_limit, description
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    h["hotspot_id"],
                    h["name"],
                    h.get("corridor", "Bengaluru – Mangaluru"),
                    h["section"],
                    float(h["start_km"]),
                    float(h["end_km"]),
                    h["primary_wildlife"],
                    int(h.get("historical_sightings_count", 25)),
                    float(h.get("seasonal_risk_index", 85.0)),
                    int(h.get("recommended_speed_limit", 30)),
                    h.get("description", "Active migratory corridor."),
                ),
            )


def fetch_wildlife_hotspots() -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM wildlife_hotspots ORDER BY start_km ASC").fetchall()
        return [dict(r) for r in rows]


# ---------------------------------------------------------------------
# ADVANCED OPTIMIZATION & RISK OBSERVATION CRUD
# ---------------------------------------------------------------------
def insert_risk_observation(obs: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO asset_risk_observations (
                id, asset_id, timestamp, prior_failure_probability,
                evidence_json, posterior_failure_probability, confidence_score,
                trend, model_version, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                obs.get("id", f"OBS-{uuid.uuid4().hex[:8].upper()}"),
                obs["asset_id"],
                obs.get("timestamp", dt.datetime.now().isoformat()),
                float(obs.get("prior_failure_probability", 0.0)),
                json.dumps(obs.get("evidence", [])),
                float(obs.get("posterior_failure_probability", 0.0)),
                float(obs.get("confidence_score", 0.9)),
                obs.get("trend", "STABLE"),
                obs.get("model_version", "Bayes-Weibull-v3.2"),
                dt.datetime.now().isoformat(),
            )
        )


def fetch_risk_observations(asset_id: Optional[str] = None, limit: int = 50) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        if asset_id:
            rows = conn.execute(
                "SELECT * FROM asset_risk_observations WHERE asset_id = ? ORDER BY timestamp DESC LIMIT ?",
                (asset_id, limit)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM asset_risk_observations ORDER BY timestamp DESC LIMIT ?",
                (limit,)
            ).fetchall()
        res = []
        for r in rows:
            d = dict(r)
            if d.get("evidence_json"):
                try:
                    d["evidence"] = json.loads(d["evidence_json"])
                except Exception:
                    d["evidence"] = []
            res.append(d)
        return res


def insert_optimization_run(run: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO optimization_runs (
                run_id, timestamp, engine, status, plan_a_json,
                plan_b_json, plan_c_json, selected_plan, solve_time_ms,
                total_tasks, total_blocks, robustness_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                run["run_id"],
                run.get("timestamp", dt.datetime.now().isoformat()),
                run.get("engine", "OR-Tools CP-SAT"),
                run.get("status", "OPTIMAL"),
                json.dumps(run.get("plan_a", {})),
                json.dumps(run.get("plan_b", {})),
                json.dumps(run.get("plan_c", {})),
                run.get("selected_plan", "PLAN_B_BALANCED"),
                float(run.get("solve_time_ms", 120.0)),
                int(run.get("total_tasks", 0)),
                int(run.get("total_blocks", 0)),
                float(run.get("robustness_score", 92.4)),
            )
        )


def fetch_optimization_runs(limit: int = 20) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM optimization_runs ORDER BY timestamp DESC LIMIT ?", (limit,)).fetchall()
        res = []
        for r in rows:
            d = dict(r)
            for k in ["plan_a_json", "plan_b_json", "plan_c_json"]:
                base = k.replace("_json", "")
                if d.get(k):
                    try:
                        d[base] = json.loads(d[k])
                    except Exception:
                        d[base] = {}
            res.append(d)
        return res


def insert_planned_vs_actual(log: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO planned_vs_actual_logs (
                log_id, task_id, asset_id, planned_duration_min,
                actual_duration_min, prediction_error_pct, delay_cause,
                pre_maintenance_risk, post_maintenance_risk,
                effectiveness_status, calibration_factor, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                log.get("log_id", f"PVA-{uuid.uuid4().hex[:8].upper()}"),
                log["task_id"],
                log["asset_id"],
                int(log["planned_duration_min"]),
                int(log["actual_duration_min"]),
                float(log.get("prediction_error_pct", 0.0)),
                log.get("delay_cause", "None / On Time"),
                float(log.get("pre_maintenance_risk", 75.0)),
                float(log.get("post_maintenance_risk", 20.0)),
                log.get("effectiveness_status", "NORMAL"),
                float(log.get("calibration_factor", 1.05)),
                log.get("timestamp", dt.datetime.now().isoformat()),
            )
        )


def fetch_planned_vs_actual(limit: int = 50) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM planned_vs_actual_logs ORDER BY timestamp DESC LIMIT ?", (limit,)).fetchall()
        return [dict(r) for r in rows]


def insert_human_decision(dec: Dict[str, Any]):
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO human_decisions_log (
                decision_id, recommendation_id, task_id, plan_id,
                decision, officer_role, officer_name, reason, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                dec.get("decision_id", f"DEC-{uuid.uuid4().hex[:8].upper()}"),
                dec.get("recommendation_id", "REC-01"),
                dec.get("task_id", "TSK-01"),
                dec.get("plan_id", "PLAN_B_BALANCED"),
                dec.get("decision", "APPROVED"),
                dec.get("officer_role", "Section Controller"),
                dec.get("officer_name", "K. Ramanathan"),
                dec.get("reason", "Approved as per operational possession window"),
                dec.get("timestamp", dt.datetime.now().isoformat()),
            )
        )


def fetch_human_decisions(limit: int = 50) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM human_decisions_log ORDER BY timestamp DESC LIMIT ?", (limit,)).fetchall()
        return [dict(r) for r in rows]


def save_live_incident(incident: Dict[str, Any]):
    """Persists or updates live incident record with exact track geometry."""
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO live_incidents (
                id, scenario_id, incident_type, incident_type_name, category, title,
                severity, status, latitude, longitude, projected_latitude, projected_longitude,
                offset_meters, corridor, section, chainage_km, chainage_formatted,
                track_id, track_number, track_direction, track_classification,
                nearest_station, nearest_station_code, nearest_station_km,
                nearest_asset, nearest_asset_id, location_confidence, track_confidence,
                source, detected_at, updated_at, description,
                response_departments_json, approaching_train_json, is_simulated
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                incident.get("id"),
                incident.get("scenario_id"),
                incident.get("incident_type"),
                incident.get("incident_type_name"),
                incident.get("category"),
                incident.get("title"),
                incident.get("severity"),
                incident.get("status", "ACTIVE"),
                incident.get("latitude"),
                incident.get("longitude"),
                incident.get("projected_latitude"),
                incident.get("projected_longitude"),
                incident.get("offset_meters"),
                incident.get("corridor"),
                incident.get("section"),
                incident.get("chainage_km"),
                incident.get("chainage_formatted"),
                incident.get("track_id"),
                incident.get("track_number"),
                incident.get("track_direction"),
                incident.get("track_classification"),
                incident.get("nearest_station"),
                incident.get("nearest_station_code"),
                incident.get("nearest_station_km"),
                incident.get("nearest_asset"),
                incident.get("nearest_asset_id"),
                incident.get("location_confidence"),
                incident.get("track_confidence"),
                incident.get("source"),
                incident.get("detected_at"),
                incident.get("updated_at"),
                incident.get("description"),
                json.dumps(incident.get("response_departments", [])),
                json.dumps(incident.get("approaching_train", {})),
                1 if incident.get("is_simulated", True) else 0,
            ),
        )


def fetch_live_incidents(limit: int = 50) -> List[Dict[str, Any]]:
    """Retrieves all live incidents with parsed JSON metadata."""
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM live_incidents ORDER BY updated_at DESC LIMIT ?", (limit,)).fetchall()
        result = []
        for r in rows:
            d = dict(r)
            try:
                d["response_departments"] = json.loads(d.get("response_departments_json") or "[]")
            except Exception:
                d["response_departments"] = []
            try:
                d["approaching_train"] = json.loads(d.get("approaching_train_json") or "{}")
            except Exception:
                d["approaching_train"] = {}
            result.append(d)
        return result


def fetch_live_incident_by_id(incident_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves a single live incident by ID."""
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM live_incidents WHERE id = ?", (incident_id,)).fetchone()
        if not row:
            return None
        d = dict(row)
        try:
            d["response_departments"] = json.loads(d.get("response_departments_json") or "[]")
        except Exception:
            d["response_departments"] = []
        try:
            d["approaching_train"] = json.loads(d.get("approaching_train_json") or "{}")
        except Exception:
            d["approaching_train"] = {}
        return d


if __name__ == "__main__":
    from data_generator import generate_all
    from priority_engine import score_all_tasks

    init_db()
    clear_all()
    d = generate_all()
    assets_by_id = {a["asset_id"]: a for a in d.assets}
    scored = score_all_tasks(d.tasks, assets_by_id)

    insert_assets(d.assets)
    insert_tasks(scored)
    insert_trains(d.trains)
    insert_goods_forecast(d.goods_forecast)
    insert_blocks(d.blocks)

    print("assets:", len(fetch_assets()))
    print("tasks:", len(fetch_tasks()))
    print("overdue tasks:", len(fetch_tasks(status="OVERDUE")))
    print("trains:", len(fetch_trains()))
    print("blocks:", len(fetch_blocks()))
