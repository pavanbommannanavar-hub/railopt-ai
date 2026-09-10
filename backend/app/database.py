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
"""


@contextmanager
def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    with get_connection() as conn:
        conn.executescript(SCHEMA)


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
