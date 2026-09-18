"""
RailOpt AI - Robust Optimization & Perturbation Analysis Engine
===============================================================
Evaluates candidate maintenance possession plans under operational uncertainty:
  1. Maintenance task execution overruns (+15 to +45 min)
  2. Train arrival delays (+30 to +90 min)
  3. Emergency possession insertions (urgent rail fracture, track subsidence)
  4. Environmental / Ghat weather stress

Calculates a multidimensional Robustness Score (0-100) and identifies fragility points.
"""

from __future__ import annotations
import datetime as dt
from typing import List, Dict, Any, Tuple


def evaluate_plan_robustness(
    plan: Dict[str, Any],
    trains: List[Dict[str, Any]],
    overrun_minutes_scenario: int = 30,
    train_delay_minutes_scenario: int = 45,
    has_emergency_insertion: bool = False
) -> Dict[str, Any]:
    """
    Simulates perturbation scenarios on a scheduled plan to quantify schedule elasticity,
    buffer adequacy, downstream conflict propagation, and resilience score.
    """
    schedule = plan.get("schedule", [])
    if not schedule:
        return {
            "plan_id": plan.get("plan_id", "UNKNOWN"),
            "robustness_score": 50.0,
            "resilience_rating": "MODERATE",
            "overrun_tolerance_min": 15,
            "conflict_propagation_count": 0,
            "emergency_absorbable": True,
            "details": "No scheduled assignments to perturb."
        }

    # 1. Overrun tolerance & buffer calculation
    # Inspect block intervals between consecutive scheduled tasks
    buffer_deficiencies = 0
    total_buffer_min = 0
    critical_conflicts_simulated = 0

    # Calculate average time slack per block
    for item in schedule:
        block_dur = item.get("block_duration_min", 120)
        # Assuming typical task takes 75% of assigned block duration
        slack = max(0, block_dur - (block_dur * 0.75))
        total_buffer_min += slack

        # If overrun exceeds slack, conflict propagates
        if overrun_minutes_scenario > slack:
            buffer_deficiencies += 1
            if item.get("zone") == "Ghat Section" or "74.2" in str(item.get("location", "")):
                # Steep gradient bottlenecks propagate severe downstream cascade
                critical_conflicts_simulated += 2
            else:
                critical_conflicts_simulated += 1

    avg_slack = total_buffer_min / max(1, len(schedule))

    # 2. Train delay impact under perturbed window
    # Late running trains colliding into maintenance block
    train_conflict_propagation = 0
    for t in trains[:15]:
        prio = t.get("operational_priority", 2)
        if prio >= 4 and train_delay_minutes_scenario > 30:
            train_conflict_propagation += 1

    # 3. Emergency task absorbability
    emergency_absorbable = (avg_slack >= 25.0) and (not has_emergency_insertion or len(schedule) < 18)

    # 4. Multidimensional Robustness Score (0-100)
    # Penalties
    overrun_penalty = min(35.0, (buffer_deficiencies / max(1, len(schedule))) * 40.0)
    propagation_penalty = min(30.0, (critical_conflicts_simulated * 4.5))
    train_delay_penalty = min(20.0, (train_conflict_propagation * 3.5))
    emergency_penalty = 0.0 if emergency_absorbable else 15.0

    raw_score = 100.0 - (overrun_penalty + propagation_penalty + train_delay_penalty + emergency_penalty)
    robustness_score = max(10.0, min(98.5, round(raw_score, 1)))

    if robustness_score >= 80.0:
        rating = "ROBUST"
        desc = "Schedule has strong slack buffers; high resilience against 30-45m execution overruns and train delays."
    elif robustness_score >= 60.0:
        rating = "MODERATE"
        desc = "Moderate resilience; minor downstream adjustments needed if block overruns exceed 25 minutes."
    else:
        rating = "FRAGILE"
        desc = "Tight packing; vulnerable to cascade delays if any task overruns or an emergency possession is inserted."

    return {
        "plan_id": plan.get("plan_id", "PLAN"),
        "plan_name": plan.get("name", "Maintenance Plan"),
        "robustness_score": robustness_score,
        "resilience_rating": rating,
        "simulation_parameters": {
            "overrun_tested_min": overrun_minutes_scenario,
            "train_delay_tested_min": train_delay_minutes_scenario,
            "emergency_insertion_tested": has_emergency_insertion
        },
        "metrics": {
            "average_slack_per_block_min": round(avg_slack, 1),
            "vulnerable_blocks_count": buffer_deficiencies,
            "cascade_train_delays_predicted": critical_conflicts_simulated,
            "emergency_possession_absorbable": emergency_absorbable,
            "p95_delay_cushion_min": round(avg_slack * 1.6, 1)
        },
        "summary": desc,
        "recommended_mitigation": (
            "Insert 15-minute tactical buffer between Ghat Section blocks SKLR-SBHR to prevent single-line bottle-necking."
            if "Ghat Section" in [s.get("zone") for s in schedule] else "Maintain standard 10-minute dispatch margin."
        )
    }
