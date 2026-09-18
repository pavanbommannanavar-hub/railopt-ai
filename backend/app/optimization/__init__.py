"""
RailOpt AI - Advanced Computing, AI & Statistical Mathematical Optimization Package
=====================================================================================
Public package exports for:
  - Statistical failure probability (Weibull hazard, ML residual, Bayesian updating)
  - Multidimensional risk scoring & maintenance priority classification
  - Multi-department possession coordination & opportunity mining
  - Railway network graph & cascade risk propagation
  - Multi-objective CP-SAT Pareto optimization (Plan A, Plan B, Plan C)
  - Perturbation robustness & Monte Carlo scenario simulation
  - Closed-loop Planned vs Actual learning & duration calibration
  - Explainable AI (XAI) & Human-in-the-Loop decision tracking
  - 20-step KM 74.2 defect decision trace
  - Reproducible 10-scenario benchmark suite
"""

from app.optimization.failure_probability import (
    compute_weibull_hazard_rate,
    compute_failure_probabilities,
    bayesian_risk_update,
    calculate_calibrated_failure_probability,
    DATASET_PROVENANCE
)
from app.optimization.risk_engine import (
    compute_multidimensional_risk,
    compute_maintenance_priority,
    calculate_asset_cascade_risk
)
from app.optimization.coordination_engine import (
    bundle_tasks_for_possession,
    find_coordinated_possession_windows,
    mine_maintenance_opportunities,
    calculate_maintenance_opportunity_score
)
from app.optimization.network_graph import (
    get_corridor_graph,
    RailwayCorridorGraph
)
from app.optimization.train_impact import (
    predict_corridor_disruption,
    CORRIDOR_STATIONS
)
from app.optimization.block_optimizer import (
    generate_pareto_plans,
    compute_block_utility
)
from app.optimization.robust_optimizer import (
    evaluate_plan_robustness
)
from app.optimization.scenario_engine import (
    run_monte_carlo_simulation
)
from app.optimization.learning_engine import (
    record_execution_outcome,
    get_learning_history
)
from app.optimization.explanation_engine import (
    generate_plan_explanation,
    generate_why_this_block_explanation,
    evaluate_block_feasibility_gate,
    record_human_officer_decision,
    get_human_decision_history
)
from app.optimization.decision_trace import (
    generate_km74_decision_trace
)
from app.optimization.benchmark_suite import (
    run_benchmark_suite
)

__all__ = [
    "compute_weibull_hazard_rate",
    "compute_failure_probabilities",
    "bayesian_risk_update",
    "calculate_calibrated_failure_probability",
    "DATASET_PROVENANCE",
    "compute_multidimensional_risk",
    "compute_maintenance_priority",
    "calculate_asset_cascade_risk",
    "bundle_tasks_for_possession",
    "find_coordinated_possession_windows",
    "mine_maintenance_opportunities",
    "calculate_maintenance_opportunity_score",
    "get_corridor_graph",
    "RailwayCorridorGraph",
    "predict_corridor_disruption",
    "CORRIDOR_STATIONS",
    "generate_pareto_plans",
    "compute_block_utility",
    "evaluate_plan_robustness",
    "run_monte_carlo_simulation",
    "record_execution_outcome",
    "get_learning_history",
    "generate_plan_explanation",
    "generate_why_this_block_explanation",
    "evaluate_block_feasibility_gate",
    "record_human_officer_decision",
    "get_human_decision_history",
    "generate_km74_decision_trace",
    "run_benchmark_suite",
]
