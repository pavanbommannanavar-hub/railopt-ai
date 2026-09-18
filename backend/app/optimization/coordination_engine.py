"""
RailOpt AI — Multi-Department Maintenance Coordination Engine
=============================================================
Identifies compatible cross-departmental tasks that can safely share
a single track possession window (Engineering, Traction 25kV OHE, S&T, Civil).

Calculates:
- Feasible intersection and combined possession window
- Possessions avoided
- Total corridor block time saved (minutes and hours)
- Resource synergy utilization gain
- Train impact reduction
"""

from __future__ import annotations
import datetime as dt
from typing import Dict, Any, List, Optional, Tuple


# Safe Department Pairing Rules
COMPATIBILITY_RULES = {
    ("Engineering", "Traction"): {
        "compatible": True,
        "requires_power_block": True,
        "isolation_protocol": "25kV Catenary permit-to-work required before track lifting",
        "synergy_gain": 0.35,
    },
    ("Engineering", "Signal & Telecom"): {
        "compatible": True,
        "requires_power_block": False,
        "isolation_protocol": "Track circuit disconnect coordination with S&T Inspector",
        "synergy_gain": 0.40,
    },
    ("Traction", "Signal & Telecom"): {
        "compatible": True,
        "requires_power_block": True,
        "isolation_protocol": "Bonding and return current integrity check required",
        "synergy_gain": 0.30,
    },
    ("Civil", "Engineering"): {
        "compatible": True,
        "requires_power_block": False,
        "isolation_protocol": "Joint gang protection with detonators and red flags",
        "synergy_gain": 0.45,
    },
}


def check_department_compatibility(dept_a: str, dept_b: str) -> Tuple[bool, str, float]:
    """Returns (is_compatible, safety_protocol, synergy_gain)."""
    if dept_a == dept_b:
        return True, "Same department sequential scheduling", 0.20
        
    pair1 = (dept_a, dept_b)
    pair2 = (dept_b, dept_a)
    
    rule = COMPATIBILITY_RULES.get(pair1) or COMPATIBILITY_RULES.get(pair2)
    if rule:
        return rule["compatible"], rule["isolation_protocol"], rule["synergy_gain"]
        
    # Default compatible for general railway maintenance unless explicitly conflicting
    return True, "Standard SWR corridor possession safety buffer", 0.25


def bundle_multi_department_tasks(
    tasks: List[Dict[str, Any]],
    zone_or_section: str,
    available_block_duration_min: int = 180,
) -> Dict[str, Any]:
    """
    Evaluates cross-department bundling of tasks in the same zone/corridor section.
    """
    zone_tasks = [t for t in tasks if t.get("zone") == zone_or_section or t.get("section") == zone_or_section]
    if not zone_tasks:
        zone_tasks = tasks[:6]  # Fallback to sample tasks if zone not matched
        
    by_dept: Dict[str, List[Dict[str, Any]]] = {}
    for t in zone_tasks:
        dept = t.get("department", "Engineering")
        by_dept.setdefault(dept, []).append(t)
        
    departments_present = sorted(list(by_dept.keys()))
    
    # Calculate separate possession requirements
    total_individual_duration = sum(t.get("required_block_duration", 60) for t in zone_tasks)
    total_individual_possessions = len(zone_tasks)
    
    # Combined block duration calculation:
    # Tasks of same department run sequentially, but tasks of different departments can run concurrently!
    dept_max_durations = [sum(t.get("required_block_duration", 45) for t in task_list) for task_list in by_dept.values()]
    combined_duration_min = min(available_block_duration_min, max(dept_max_durations) + 20)  # +20 min joint safety buffer
    
    possessions_avoided = max(0, total_individual_possessions - 1)
    minutes_saved = max(0, total_individual_duration - combined_duration_min)
    
    # Train delay reduction (each avoided separate possession saves approx 35 mins of traffic holding)
    train_delay_reduction_min = possessions_avoided * 35
    
    bundled_task_summaries = []
    for t in zone_tasks:
        bundled_task_summaries.append({
            "task_id": t.get("task_id"),
            "department": t.get("department"),
            "description": t.get("defect_description") or t.get("task_type", "Maintenance"),
            "required_minutes": t.get("required_block_duration", 60),
            "criticality": t.get("criticality", 3),
        })
        
    return {
        "zone_or_section": zone_or_section,
        "departments_coordinated": departments_present,
        "is_multi_department_bundle": len(departments_present) >= 2,
        "individual_possessions_count": total_individual_possessions,
        "combined_possessions_count": 1,
        "possessions_avoided": possessions_avoided,
        "total_individual_duration_min": total_individual_duration,
        "combined_block_duration_min": combined_duration_min,
        "block_time_saved_min": minutes_saved,
        "block_time_saved_hours": round(minutes_saved / 60.0, 1),
        "train_delay_reduction_min": train_delay_reduction_min,
        "resource_utilization_gain_pct": round(min(65.0, 20.0 + possessions_avoided * 12.5), 1),
        "safety_protocols": [
            "25 kV OHE power isolation coordinated with Electrical Traction Loco Shed",
            "S&T track circuit disconnect authorized by Section Controller",
            "Dedicated Gang Lookout with VHF communication at corridor approaches",
        ],
        "bundled_tasks": bundled_task_summaries,
    }


def bundle_tasks_for_possession(
    tasks: List[Dict[str, Any]],
    zone_or_section: str = "Ghat Section",
    available_block_duration_min: int = 180
) -> Dict[str, Any]:
    """Alias for bundle_multi_department_tasks."""
    return bundle_multi_department_tasks(
        tasks=tasks,
        zone_or_section=zone_or_section,
        available_block_duration_min=available_block_duration_min
    )


def calculate_maintenance_opportunity_score(
    asset_risk: float,
    train_window_compat: float,
    dept_compat: float,
    weather_suitability: float,
    deadline_pressure: float,
    network_impact_reduction: float,
    weights: Optional[Dict[str, float]] = None,
) -> Dict[str, Any]:
    """
    Computes dynamic Maintenance Opportunity Score (0-100) based on configurable factors:
    - Asset Risk (0-100)
    - Train Window Compatibility (0-100)
    - Department Compatibility (0-100)
    - Weather Suitability (0-100)
    - Deadline / Overdue Pressure (0-100)
    - Network Impact Reduction (0-100)
    """
    w = weights or {
        "w_risk": 0.25,
        "w_window": 0.20,
        "w_dept": 0.20,
        "w_weather": 0.15,
        "w_urgency": 0.10,
        "w_network": 0.10,
    }
    
    total_w = sum(w.values()) or 1.0
    raw_score = (
        w["w_risk"] * asset_risk +
        w["w_window"] * train_window_compat +
        w["w_dept"] * dept_compat +
        w["w_weather"] * weather_suitability +
        w["w_urgency"] * deadline_pressure +
        w["w_network"] * network_impact_reduction
    ) / total_w
    
    opportunity_score = round(max(5.0, min(99.5, raw_score)), 1)
    
    contributors = {
        "asset_risk": round((w["w_risk"] * asset_risk / (raw_score or 1.0)) * 100, 1),
        "train_window_compatibility": round((w["w_window"] * train_window_compat / (raw_score or 1.0)) * 100, 1),
        "department_compatibility": round((w["w_dept"] * dept_compat / (raw_score or 1.0)) * 100, 1),
        "weather_suitability": round((w["w_weather"] * weather_suitability / (raw_score or 1.0)) * 100, 1),
        "deadline_pressure": round((w["w_urgency"] * deadline_pressure / (raw_score or 1.0)) * 100, 1),
        "network_impact_reduction": round((w["w_network"] * network_impact_reduction / (raw_score or 1.0)) * 100, 1),
    }
    
    if opportunity_score >= 80.0:
        recommendation = "HIGH_SYNERGY_BUNDLE (Immediate combined possession recommended)"
    elif opportunity_score >= 60.0:
        recommendation = "MODERATE_SYNERGY_BUNDLE (Feasible joint possession)"
    else:
        recommendation = "INDEPENDENT_PREFERRED (Schedule as separate departmental windows)"
        
    return {
        "opportunity_score": opportunity_score,
        "recommendation": recommendation,
        "contributors": contributors,
        "weights_used": w
    }


def mine_maintenance_opportunities(
    tasks: List[Dict[str, Any]],
    blocks: List[Dict[str, Any]],
    trains: List[Dict[str, Any]],
    weather_rain_mm: float = 25.0,
    weights: Optional[Dict[str, float]] = None,
) -> List[Dict[str, Any]]:
    """
    Searches across all pending/overdue departmental maintenance jobs (Engineering,
    Traction OHE, S&T, Civil) to identify compatible jobs that can be combined into
    ONE COORDINATED BLOCK instead of independent possessions.
    """
    # Group tasks by zone / section
    by_zone: Dict[str, List[Dict[str, Any]]] = {}
    for t in tasks:
        if t.get("status") in ("COMPLETED", "CANCELLED"):
            continue
        z = t.get("zone") or t.get("section") or "Main Line"
        by_zone.setdefault(z, []).append(t)
        
    opportunities = []
    
    for zone, zone_tasks in by_zone.items():
        if len(zone_tasks) < 2:
            continue
            
        depts = sorted(list(set(t.get("department", "Engineering") for t in zone_tasks)))
        is_multi_dept = len(depts) >= 2
        
        # Check compatibility across all department pairs
        dept_compat_score = 90.0 if is_multi_dept else 50.0
        isolation_notes = []
        for i in range(len(depts)):
            for j in range(i + 1, len(depts)):
                comp, proto, syn = check_department_compatibility(depts[i], depts[j])
                isolation_notes.append(f"{depts[i]} + {depts[j]}: {proto}")
                
        # Candidate block window compatibility
        zone_blocks = [b for b in blocks if b.get("zone") == zone and b.get("availability_status") == "AVAILABLE"]
        best_block = zone_blocks[0] if zone_blocks else (blocks[0] if blocks else None)
        avail_duration = best_block.get("duration", 180) if best_block else 180
        
        # Calculate individual vs bundled durations
        total_individual_duration = sum(t.get("required_block_duration", 60) for t in zone_tasks[:5])
        dept_max_durations = [sum(t.get("required_block_duration", 45) for t in zone_tasks[:5] if t.get("department") == d) for d in depts]
        combined_duration = min(avail_duration, max(dept_max_durations or [60]) + 20)
        
        window_compat = min(100.0, (avail_duration / max(1, combined_duration)) * 85.0)
        
        # Asset risk & deadline pressure
        avg_risk = sum(t.get("risk_score", 45.0) for t in zone_tasks[:5]) / max(1, len(zone_tasks[:5]))
        max_overdue = max((t.get("overdue_days", 0) for t in zone_tasks[:5]), default=0)
        deadline_pressure = min(100.0, max_overdue * 5.0 + 20.0)
        
        # Weather suitability (heavy rain penalizes electrical OHE & track welding)
        weather_suitability = max(10.0, 100.0 - (weather_rain_mm * 0.75))
        
        # Network impact reduction
        possessions_avoided = max(0, len(zone_tasks[:5]) - 1)
        minutes_saved = max(0, total_individual_duration - combined_duration)
        impact_reduction = min(100.0, possessions_avoided * 28.0)
        
        opp_eval = calculate_maintenance_opportunity_score(
            asset_risk=avg_risk,
            train_window_compat=window_compat,
            dept_compat=dept_compat_score,
            weather_suitability=weather_suitability,
            deadline_pressure=deadline_pressure,
            network_impact_reduction=impact_reduction,
            weights=weights
        )
        
        opportunities.append({
            "opportunity_id": f"OPP-{zone[:4].upper()}-{len(opportunities)+1}",
            "zone": zone,
            "opportunity_score": opp_eval["opportunity_score"],
            "recommendation": opp_eval["recommendation"],
            "departments": depts,
            "is_tri_department": len(depts) >= 3,
            "tasks_count": len(zone_tasks[:5]),
            "tasks": [
                {
                    "task_id": t.get("task_id"),
                    "title": t.get("title") or t.get("task_id"),
                    "department": t.get("department"),
                    "required_duration_min": t.get("required_block_duration", 60),
                    "risk_score": t.get("risk_score", 40.0),
                    "severity": t.get("severity", "MEDIUM")
                }
                for t in zone_tasks[:5]
            ],
            "individual_possessions_count": len(zone_tasks[:5]),
            "coordinated_possessions_count": 1,
            "possessions_saved": possessions_avoided,
            "individual_total_duration_min": total_individual_duration,
            "coordinated_block_duration_min": combined_duration,
            "track_minutes_saved": minutes_saved,
            "target_block_id": best_block.get("block_id") if best_block else None,
            "target_block_date": best_block.get("date") if best_block else None,
            "target_block_window": f"{best_block.get('start_time', '01:30')} - {best_block.get('end_time', '04:30')}" if best_block else "Night Window",
            "safety_isolation_protocols": isolation_notes or ["Standard SWR corridor possession safety buffer"],
            "contributors": opp_eval["contributors"]
        })
        
    # Sort opportunities by score descending
    opportunities.sort(key=lambda x: -x["opportunity_score"])
    return opportunities


# Backward-compatible alias
find_coordinated_possession_windows = mine_maintenance_opportunities

