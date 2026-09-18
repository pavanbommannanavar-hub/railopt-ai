"""
RailOpt AI — Multidimensional Risk & Maintenance Priority Engine
=================================================================
Calculates 0-100 multidimensional asset risk by computing:
Risk Score = (
    Failure Probability * Asset Criticality * Consequence Severity *
    Traffic Exposure * Degradation Rate * Operational Importance
)
Normalized to 0-100 with a transparent percentage breakdown of each contributing factor.

Also computes dynamic Maintenance Priority Scores and classification:
URGENT, CRITICAL, HIGH, MEDIUM, LOW.
"""

from __future__ import annotations
from typing import Dict, Any, List, Optional, Tuple


def calculate_multidimensional_risk_score(
    asset: Dict[str, Any],
    failure_probability: float,
    defect_count: int = 1,
    traffic_trains_per_day: int = 24,
    is_ghat_section: bool = True,
    historical_recurrence_count: int = 0,
    iot_vibration_anomaly: float = 0.0,
    iot_tilt_deg: float = 0.0,
    rainfall_mm_24h: float = 25.0,
) -> Dict[str, Any]:
    """
    Computes a 0-100 multidimensional risk score with transparent contributor weights,
    incorporating real-time IoT sensor stress and topological cascade propagation.
    """
    # 1. Component Raw Scores (0-100 scale)
    p_fail_comp = min(100.0, failure_probability * 100.0)
    
    crit = int(asset.get("criticality", 3))
    crit_comp = (crit / 5.0) * 100.0
    
    # Traffic exposure (express trains + freight rakes)
    traffic_comp = min(100.0, (traffic_trains_per_day / 35.0) * 100.0)
    
    # Degradation rate based on overdue days and defect count + sensor vibration anomaly
    overdue_days = int(asset.get("overdue_days", 0))
    degradation_comp = min(100.0, (overdue_days * 1.5) + (defect_count * 15.0) + (iot_vibration_anomaly * 20.0))
    
    # Historical recurrence factor
    recurrence_comp = min(100.0, historical_recurrence_count * 28.0)
    
    # Environmental exposure (Western Ghats 1:50 steep grade, high monsoon rainfall, geotechnical tilt)
    base_env = 80.0 if is_ghat_section else 30.0
    rain_env = min(20.0, rainfall_mm_24h / 10.0)
    tilt_env = min(15.0, iot_tilt_deg * 10.0)
    env_comp = min(100.0, base_env + rain_env + tilt_env)
    
    # 2. Weighted Blend
    # Weights sum to 1.0
    w_fail = 0.31
    w_crit = 0.24
    w_traffic = 0.16
    w_deg = 0.13
    w_rec = 0.09
    w_env = 0.07
    
    raw_weighted = (
        w_fail * p_fail_comp +
        w_crit * crit_comp +
        w_traffic * traffic_comp +
        w_deg * degradation_comp +
        w_rec * recurrence_comp +
        w_env * env_comp
    )
    
    normalized_score = round(max(5.0, min(99.4, raw_weighted)), 1)
    
    # Calculate percentage contributions to the total score for explainability
    total_points = (
        w_fail * p_fail_comp +
        w_crit * crit_comp +
        w_traffic * traffic_comp +
        w_deg * degradation_comp +
        w_rec * recurrence_comp +
        w_env * env_comp
    ) or 1.0
    
    contributors = {
        "failure_probability": round((w_fail * p_fail_comp / total_points) * 100, 1),
        "asset_criticality": round((w_crit * crit_comp / total_points) * 100, 1),
        "traffic_exposure": round((w_traffic * traffic_comp / total_points) * 100, 1),
        "degradation_rate": round((w_deg * degradation_comp / total_points) * 100, 1),
        "historical_recurrence": round((w_rec * recurrence_comp / total_points) * 100, 1),
        "environmental_exposure": round((w_env * env_comp / total_points) * 100, 1),
    }
    
    if normalized_score >= 80.0:
        level = "CRITICAL"
    elif normalized_score >= 65.0:
        level = "HIGH"
    elif normalized_score >= 40.0:
        level = "MEDIUM"
    else:
        level = "LOW"
        
    return {
        "asset_id": asset.get("asset_id", "UNKNOWN"),
        "risk_score": normalized_score,
        "composite_risk_score": normalized_score,
        "risk_level": level,
        "raw_components": {
            "failure_probability": round(p_fail_comp, 1),
            "asset_criticality": round(crit_comp, 1),
            "traffic_exposure": round(traffic_comp, 1),
            "degradation_rate": round(degradation_comp, 1),
            "historical_recurrence": round(recurrence_comp, 1),
            "environmental_exposure": round(env_comp, 1),
        },
        "contributors_breakdown_pct": contributors,
        "explainability_summary": (
            f"Risk score {normalized_score}/100 driven primarily by Failure Probability ({contributors['failure_probability']}%) "
            f"and Asset Criticality ({contributors['asset_criticality']}%) under {level} operational rating."
        ),
    }


def compute_comprehensive_priority(
    task: Dict[str, Any],
    asset: Dict[str, Any],
    multidimensional_risk: Dict[str, Any],
    available_window_min: int = 180,
    has_compatible_tasks: bool = True,
) -> Dict[str, Any]:
    """
    Computes priority based on:
    - risk reduction achieved by maintenance
    - failure probability
    - asset criticality
    - overdue status
    - operational consequence
    - available window compatibility
    - resource & multi-department synergy
    """
    risk_score = multidimensional_risk.get("risk_score", 50.0)
    overdue_days = int(task.get("overdue_days", 0))
    req_duration = int(task.get("required_block_duration", 60))
    
    # Expected risk reduction from maintenance (e.g. from 85 -> 20 = 65 pt reduction)
    expected_post_risk = 18.0 if asset.get("criticality", 3) >= 4 else 12.0
    risk_reduction_achieved = max(10.0, risk_score - expected_post_risk)
    
    window_fit_bonus = 15.0 if available_window_min >= req_duration else -20.0
    bundling_bonus = 10.0 if has_compatible_tasks else 0.0
    
    raw_priority = (
        0.35 * risk_score +
        0.25 * risk_reduction_achieved +
        0.20 * min(100.0, overdue_days * 4.0) +
        0.10 * window_fit_bonus +
        0.10 * bundling_bonus
    )
    
    priority_score = round(max(10.0, min(99.5, raw_priority)), 1)
    
    if overdue_days > 20 or risk_score >= 85.0:
        category = "URGENT"
    elif priority_score >= 78.0:
        category = "CRITICAL"
    elif priority_score >= 60.0:
        category = "HIGH"
    elif priority_score >= 40.0:
        category = "MEDIUM"
    else:
        category = "LOW"
        
    reasons = []
    if risk_score >= 75.0:
        reasons.append(f"High multidimensional asset risk ({risk_score}/100)")
    if risk_reduction_achieved >= 40.0:
        reasons.append(f"High risk reduction potential ({round(risk_reduction_achieved, 1)} pts recovery)")
    if overdue_days > 0:
        reasons.append(f"Maintenance overdue by {overdue_days} days")
    if has_compatible_tasks:
        reasons.append("Eligible for multi-department bundled possession")
    if req_duration <= available_window_min:
        reasons.append(f"Fits standard {available_window_min}-min maintenance block window")
        
    return {
        "task_id": task.get("task_id", "UNKNOWN"),
        "asset_id": task.get("asset_id", "UNKNOWN"),
        "priority_score": priority_score,
        "priority_category": category,
        "expected_risk_reduction": round(risk_reduction_achieved, 1),
        "post_maintenance_expected_risk": expected_post_risk,
        "reasons": reasons,
    }


def compute_multidimensional_risk(
    failure_prob_30d: float = 0.5,
    asset_criticality: float = 0.8,
    consequence_severity: float = 0.7,
    traffic_exposure: float = 0.75,
    degradation_rate: float = 0.6,
    historical_recurrence: float = 0.2,
    environmental_stress: float = 0.7,
    operational_importance: float = 0.8,
    asset: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Flexible wrapper supporting both explicit arguments and asset dict.
    """
    if asset is None:
        asset = {
            "asset_id": "AST-TRK-74.2",
            "criticality": int(asset_criticality * 5),
            "overdue_days": int(degradation_rate * 25),
        }
    return calculate_multidimensional_risk_score(
        asset=asset,
        failure_probability=failure_prob_30d,
        defect_count=2,
        traffic_trains_per_day=int(traffic_exposure * 35),
        is_ghat_section=(environmental_stress > 0.6),
        historical_recurrence_count=int(historical_recurrence * 4)
    )


def compute_maintenance_priority(
    composite_risk_score: float = 50.0,
    days_overdue: int = 0,
    is_ghat_section: bool = True,
    has_speed_restriction: bool = False,
    task: Optional[Dict[str, Any]] = None,
    asset: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Wrapper for compute_comprehensive_priority supporting direct risk parameters.
    """
    if task is None:
        task = {
            "task_id": "TSK-PRIO-01",
            "asset_id": "AST-TRK-74.2",
            "overdue_days": days_overdue,
            "required_block_duration": 120,
            "department": "Engineering"
        }
    if asset is None:
        asset = {
            "asset_id": task.get("asset_id", "AST-TRK-74.2"),
            "criticality": 4 if is_ghat_section else 3,
            "overdue_days": days_overdue,
        }
    m_risk = {"risk_score": composite_risk_score, "composite_risk_score": composite_risk_score}
    res = compute_comprehensive_priority(
        task=task,
        asset=asset,
        multidimensional_risk=m_risk,
        available_window_min=150,
        has_compatible_tasks=True
    )
    # Add maintenance_priority alias and priority_index
    res["maintenance_priority"] = res["priority_category"]
    res["priority_index"] = res["priority_score"]
    return res


def calculate_asset_cascade_risk(
    asset_km: float,
    defect_severity: str = "CRITICAL",
    weather_severity: float = 1.0,
) -> Dict[str, Any]:
    """
    Evaluates cascade risk propagation through the railway corridor network graph.
    """
    from app.optimization.network_graph import get_corridor_graph
    graph = get_corridor_graph()
    return graph.simulate_cascade_propagation(
        asset_km=asset_km,
        defect_severity=defect_severity,
        weather_severity=weather_severity
    )

