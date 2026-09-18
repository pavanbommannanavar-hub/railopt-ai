"""
RailOpt AI - Advanced Computing, AI & Statistical Mathematical Optimization Package
=====================================================================================
Public package exports for:
  - Statistical failure probability (Weibull hazard, Bayesian updating)
  - Multidimensional risk scoring & maintenance priority classification
  - Multi-department possession coordination & task bundling
  - Corridor train disruption network propagation
  - Multi-objective CP-SAT Pareto optimization (Plan A, Plan B, Plan C)
  - Perturbation robustness & Monte Carlo scenario simulation
  - Closed-loop Planned vs Actual learning & duration calibration
  - Explainable AI (XAI) & Human-in-the-Loop decision tracking
  - 20-step KM 74.2 defect decision trace
  - 10-scenario benchmark suite
"""

from app.optimization.failure_probability import (
    compute_weibull_hazard_rate,
    compute_failure_probabilities,
    bayesian_risk_update
)
from app.optimization.risk_engine import (
    compute_multidimensional_risk,
    compute_maintenance_priority
)
from app.optimization.coordination_engine import (
    bundle_tasks_for_possession,
    find_coordinated_possession_windows
)
from app.optimization.train_impact import (
    predict_corridor_disruption,
    CORRIDOR_STATIONS
)
from app.optimization.block_optimizer import (
    generate_pareto_plans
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
    record_human_officer_decision,
    get_human_decision_history
)
from app.optimization.decision_trace import (
    generate_km74_decision_trace
)
from app.optimization.benchmark_suite import (
    run_benchmark_suite,
    BENCHMARK_SCENARIOS
)

__all__ = [
    "compute_weibull_hazard_rate",
    "compute_failure_probabilities",
    "bayesian_risk_update",
    "compute_multidimensional_risk",
    "compute_maintenance_priority",
    "bundle_tasks_for_possession",
    "find_coordinated_possession_windows",
    "predict_corridor_disruption",
    "CORRIDOR_STATIONS",
    "generate_pareto_plans",
    "evaluate_plan_robustness",
    "run_monte_carlo_simulation",
    "record_execution_outcome",
    "get_learning_history",
    "generate_plan_explanation",
    "record_human_officer_decision",
    "get_human_decision_history",
    "generate_km74_decision_trace",
    "run_benchmark_suite",
    "BENCHMARK_SCENARIOS"
]
