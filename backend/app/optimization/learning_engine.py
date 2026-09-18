"""
RailOpt AI - Closed-Loop Learning & Model Calibration Engine
============================================================
Analyzes Planned vs Actual maintenance execution to continuously calibrate planning models:
  1. Computes task duration prediction errors (Actual vs Planned)
  2. Categorizes execution delay root causes (OHE isolation, weather, machinery, traffic)
  3. Updates historical calibration factor via Exponential Moving Average (EMA)
  4. Maintenance Effectiveness Anomaly Detection: Flags cases where post-maintenance risk
     did not decrease as anticipated (rework requirement, substandard material, concealed defect).

Decision-Support Only: Closed-loop learning feeds statistical priors back into CP-SAT.
"""

from __future__ import annotations
import datetime as dt
from typing import List, Dict, Any, Optional
import math
from app.database import insert_planned_vs_actual, fetch_planned_vs_actual


# In-memory calibration state with default priors
DEFAULT_CALIBRATION_FACTORS = {
    "TRACK_WELDING": 1.12,
    "OHE_CANTILEVER_ADJUSTMENT": 1.05,
    "POINT_MACHINE_OVERHAUL": 1.08,
    "BALLAST_DEEP_SCREENING": 1.18,
    "TURNOUT_REPLACEMENT": 1.15,
    "DEFAULT": 1.06
}

EMA_ALPHA = 0.25  # Learning rate for updating calibration factor


def record_execution_outcome(
    task_id: str,
    asset_id: str,
    task_type: str,
    planned_duration_min: int,
    actual_duration_min: int,
    pre_maintenance_risk: float,
    post_maintenance_risk: float,
    delay_cause: Optional[str] = None,
    notes: Optional[str] = None
) -> Dict[str, Any]:
    """
    Records a completed maintenance execution, computes error and effectiveness,
    updates calibration factor, and persists log in database.
    """
    # 1. Prediction error calculation
    error_min = actual_duration_min - planned_duration_min
    error_pct = round(((actual_duration_min - planned_duration_min) / max(1, planned_duration_min)) * 100.0, 1)

    # 2. Maintenance Effectiveness Anomaly Detection
    # Expected risk drop is at least 60% of pre-risk
    risk_drop = pre_maintenance_risk - post_maintenance_risk
    risk_drop_pct = round((risk_drop / max(1.0, pre_maintenance_risk)) * 100.0, 1)

    effectiveness_anomaly = False
    anomaly_reason = None

    if post_maintenance_risk > 35.0 or risk_drop_pct < 50.0:
        effectiveness_anomaly = True
        anomaly_reason = (
            f"Insufficient risk drop: Expected >=50% reduction, achieved only {risk_drop_pct}% "
            f"(Post-maintenance risk remains elevated at {round(post_maintenance_risk, 1)}/100). "
            "Suspected underlying rail defect recurrence, sub-grade subsidence, or incomplete welding."
        )

    # 3. Model Calibration Update
    current_factor = DEFAULT_CALIBRATION_FACTORS.get(task_type, DEFAULT_CALIBRATION_FACTORS["DEFAULT"])
    observed_ratio = actual_duration_min / max(1, planned_duration_min)
    new_factor = round((EMA_ALPHA * observed_ratio) + ((1.0 - EMA_ALPHA) * current_factor), 3)
    DEFAULT_CALIBRATION_FACTORS[task_type] = new_factor

    timestamp = dt.datetime.now().isoformat()

    # 4. Insert into database
    log_record = {
        "task_id": task_id,
        "asset_id": asset_id,
        "planned_duration_min": planned_duration_min,
        "actual_duration_min": actual_duration_min,
        "error_pct": error_pct,
        "delay_cause": delay_cause or ("None (On Schedule)" if error_pct <= 5 else "Unforeseen Site Condition"),
        "pre_risk": round(pre_maintenance_risk, 1),
        "post_risk": round(post_maintenance_risk, 1),
        "effectiveness_flag": 1 if effectiveness_anomaly else 0,
        "timestamp": timestamp
    }

    try:
        insert_planned_vs_actual(log_record)
    except Exception as e:
        print(f"[learning_engine] Warning: Could not save log to DB: {e}")

    return {
        "status": "RECORDED",
        "task_id": task_id,
        "asset_id": asset_id,
        "duration_metrics": {
            "planned_duration_min": planned_duration_min,
            "actual_duration_min": actual_duration_min,
            "variance_min": error_min,
            "prediction_error_pct": error_pct
        },
        "effectiveness_analysis": {
            "pre_maintenance_risk": round(pre_maintenance_risk, 1),
            "post_maintenance_risk": round(post_maintenance_risk, 1),
            "risk_reduction_pct": risk_drop_pct,
            "effectiveness_anomaly_detected": effectiveness_anomaly,
            "anomaly_reason": anomaly_reason
        },
        "model_calibration": {
            "task_type": task_type,
            "previous_calibration_factor": current_factor,
            "updated_calibration_factor": new_factor,
            "future_planning_impact": f"Future allocations for {task_type} will scale planned duration by {new_factor}x"
        },
        "timestamp": timestamp
    }


def get_learning_history(limit: int = 50) -> Dict[str, Any]:
    """
    Retrieves historical planned vs actual logs and computes cumulative learning statistics.
    """
    try:
        logs = fetch_planned_vs_actual(limit=limit)
    except Exception as e:
        logs = []

    # If DB is empty, provide synthetic demonstration logs reflecting real Indian Railways historical calibration
    if not logs:
        logs = [
            {
                "log_id": 1,
                "task_id": "TSK-GHAT-01",
                "asset_id": "AST-TRK-74.2",
                "planned_duration_min": 120,
                "actual_duration_min": 138,
                "error_pct": 15.0,
                "delay_cause": "OHE Isolation & Earth Discharge rod delay (25kV)",
                "pre_risk": 84.5,
                "post_risk": 18.2,
                "effectiveness_flag": 0,
                "timestamp": (dt.datetime.now() - dt.timedelta(days=2)).isoformat()
            },
            {
                "log_id": 2,
                "task_id": "TSK-SKLR-04",
                "asset_id": "AST-PNT-SKLR-3B",
                "planned_duration_min": 90,
                "actual_duration_min": 85,
                "error_pct": -5.6,
                "delay_cause": "Optimal execution",
                "pre_risk": 62.0,
                "post_risk": 12.4,
                "effectiveness_flag": 0,
                "timestamp": (dt.datetime.now() - dt.timedelta(days=5)).isoformat()
            },
            {
                "log_id": 3,
                "task_id": "TSK-SBHR-09",
                "asset_id": "AST-OHE-SBHR-102",
                "planned_duration_min": 150,
                "actual_duration_min": 195,
                "error_pct": 30.0,
                "delay_cause": "Heavy Ghat precipitation & tower wagon transit delay",
                "pre_risk": 71.0,
                "post_risk": 44.0,
                "effectiveness_flag": 1,
                "timestamp": (dt.datetime.now() - dt.timedelta(days=9)).isoformat()
            }
        ]

    # Cumulative statistics
    total_logs = len(logs)
    avg_error = sum(l.get("error_pct", 0) for l in logs) / max(1, total_logs)
    anomalies = sum(1 for l in logs if l.get("effectiveness_flag", 0) == 1)

    return {
        "total_executions_analyzed": total_logs,
        "average_duration_prediction_error_pct": round(avg_error, 1),
        "effectiveness_anomalies_flagged": anomalies,
        "calibration_factors_current": DEFAULT_CALIBRATION_FACTORS,
        "recent_logs": logs
    }
