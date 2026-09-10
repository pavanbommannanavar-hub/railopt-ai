"""
RailOpt AI - Priority Engine
=============================
Computes a 0-100 priority score for each maintenance task from weighted,
normalized factors. Weights are configurable (see DEFAULT_WEIGHTS) so the
UI can expose sliders for railway officers to tune the model live.

Priority Score =
    25% Asset Criticality
  + 20% Urgency
  + 20% Failure Risk
  + 20% Safety Risk
  + 10% Asset Impact (availability loss if left unaddressed)
  + 5%  Overdue Score
"""

from __future__ import annotations
from typing import Dict, Any, List

DEFAULT_WEIGHTS = {
    "criticality": 0.25,
    "urgency": 0.20,
    "failure_risk": 0.20,
    "safety_risk": 0.20,
    "asset_impact": 0.10,
    "overdue": 0.05,
}


def _norm_1_5(v: int) -> float:
    """Map a 1-5 scale to 0-100."""
    return max(0.0, min(100.0, (v - 1) / 4 * 100))


def _norm_overdue(days: int, cap: int = 90) -> float:
    return max(0.0, min(100.0, (days / cap) * 100))


def score_task(task: Dict[str, Any], asset: Dict[str, Any] | None, weights: Dict[str, float] = None) -> Dict[str, Any]:
    """Return the task with an added `priority_score` (0-100) and a
    breakdown of each contributing factor, so the UI can render the
    'Why?' explanation."""
    w = weights or DEFAULT_WEIGHTS

    criticality_component = _norm_1_5(task["criticality"])
    urgency_component = _norm_1_5(task["urgency"])
    failure_component = task["failure_probability"] * 100
    safety_component = _norm_1_5(task["safety_risk"])
    # asset impact: inverse of availability -> how much availability is already lost
    availability = asset["availability"] if asset else 95.0
    asset_impact_component = max(0.0, 100.0 - availability) * 4  # scale so low availability matters
    asset_impact_component = min(100.0, asset_impact_component)
    overdue_component = _norm_overdue(task.get("overdue_days", 0))

    score = (
        w["criticality"] * criticality_component
        + w["urgency"] * urgency_component
        + w["failure_risk"] * failure_component
        + w["safety_risk"] * safety_component
        + w["asset_impact"] * asset_impact_component
        + w["overdue"] * overdue_component
    )
    score = round(min(100.0, max(0.0, score)), 1)

    reasons = []
    if criticality_component >= 75:
        reasons.append("Critical asset")
    if failure_component >= 50:
        reasons.append("High failure probability")
    if task.get("overdue_days", 0) > 0:
        reasons.append(f"Maintenance overdue by {task['overdue_days']} days")
    if safety_component >= 75:
        reasons.append("High safety risk")
    if asset_impact_component >= 60:
        reasons.append("High operational impact on asset availability")
    if urgency_component >= 75:
        reasons.append("Marked high urgency")
    if not reasons:
        reasons.append("Routine preventive maintenance")

    return {
        **task,
        "priority_score": score,
        "priority_breakdown": {
            "criticality": round(criticality_component, 1),
            "urgency": round(urgency_component, 1),
            "failure_risk": round(failure_component, 1),
            "safety_risk": round(safety_component, 1),
            "asset_impact": round(asset_impact_component, 1),
            "overdue": round(overdue_component, 1),
        },
        "priority_reasons": reasons,
    }


def score_all_tasks(tasks: List[Dict[str, Any]], assets_by_id: Dict[str, Dict[str, Any]], weights: Dict[str, float] = None) -> List[Dict[str, Any]]:
    return [score_task(t, assets_by_id.get(t["asset_id"]), weights) for t in tasks]


if __name__ == "__main__":
    from data_generator import generate_all
    d = generate_all()
    assets_by_id = {a["asset_id"]: a for a in d.assets}
    scored = score_all_tasks(d.tasks, assets_by_id)
    scored.sort(key=lambda t: -t["priority_score"])
    top = scored[0]
    print("Top priority task:", top["task_id"], top["priority_score"], top["priority_reasons"])
