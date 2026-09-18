"""
RailOpt AI - Monte Carlo Scenario Simulation Engine
===================================================
Runs 500 stochastic iterations over candidate maintenance possession schedules to evaluate:
  - Expected total train delay (min)
  - P50 (median) & P95 (95th percentile worst-case) delay
  - Block overrun probability (%)
  - Schedule feasibility rate (%)
  - Sensitivity analysis under weather, crew experience, and asset degradation.

Decision-Support Only: Synthetic Monte Carlo runs provide statistical confidence bounds.
"""

from __future__ import annotations
import math
import random
from typing import List, Dict, Any, Optional
import numpy as np


def run_monte_carlo_simulation(
    plan: Dict[str, Any],
    trains: List[Dict[str, Any]],
    iterations: int = 500,
    weather_severity: float = 1.0,     # 1.0 = normal, 1.5 = heavy rain, 2.0 = monsoon
    crew_experience_factor: float = 1.0, # 1.0 = standard, 0.8 = expert, 1.3 = junior crew
    random_seed: Optional[int] = 42
) -> Dict[str, Any]:
    """
    Executes a 500-iteration Monte Carlo simulation of maintenance block execution
    and train movement stochasticity.
    """
    if random_seed is not None:
        np.random.seed(random_seed)
        random.seed(random_seed)

    schedule = plan.get("schedule", [])
    num_tasks = max(1, len(schedule))

    # Base parameters per task in plan
    base_delays = []
    overrun_occurrences = 0
    feasible_runs = 0

    # Synthetic simulation loop
    total_delays_per_run = np.zeros(iterations)
    overruns_per_run = np.zeros(iterations)

    for i in range(iterations):
        run_total_delay = 0.0
        run_overruns = 0
        run_infeasible = False

        for task_assignment in schedule:
            planned_duration = float(task_assignment.get("block_duration_min", 90))
            is_ghat = (task_assignment.get("zone") == "Ghat Section" or "74.2" in str(task_assignment.get("location", "")))
            
            # Maintenance task duration distribution: Log-normal
            # Mu adjusted by weather and crew experience
            loc_factor = 1.15 if is_ghat else 1.0
            sigma = 0.22 * weather_severity
            mu = math.log(planned_duration * 0.82 * crew_experience_factor * loc_factor)
            simulated_duration = np.random.lognormal(mu, sigma)

            # Check if block window was breached
            if simulated_duration > planned_duration:
                run_overruns += 1
                overrun_excess = simulated_duration - planned_duration
                # Each excess minute causes downstream train delay
                cascade_multiplier = 1.8 if is_ghat else 0.9
                run_total_delay += overrun_excess * cascade_multiplier

                if overrun_excess > 40:
                    run_infeasible = True

            # Train arrival stochastic delay: Exponential tail
            train_delay_sample = np.random.exponential(scale=6.0 * weather_severity)
            run_total_delay += train_delay_sample

        total_delays_per_run[i] = run_total_delay
        overruns_per_run[i] = run_overruns
        if not run_infeasible and run_overruns <= 2:
            feasible_runs += 1

    # Statistical Aggregations
    mean_delay = float(np.mean(total_delays_per_run))
    p50_delay = float(np.percentile(total_delays_per_run, 50))
    p75_delay = float(np.percentile(total_delays_per_run, 75))
    p90_delay = float(np.percentile(total_delays_per_run, 90))
    p95_delay = float(np.percentile(total_delays_per_run, 95))
    p99_delay = float(np.percentile(total_delays_per_run, 99))
    std_delay = float(np.std(total_delays_per_run))

    block_overrun_prob = float(np.sum(overruns_per_run > 0) / iterations * 100.0)
    schedule_feasibility_pct = float(feasible_runs / iterations * 100.0)

    # Histogram binning for UI distribution chart (10 bins)
    hist, bin_edges = np.histogram(total_delays_per_run, bins=10)
    histogram_data = []
    for count, b_start, b_end in zip(hist, bin_edges[:-1], bin_edges[1:]):
        histogram_data.append({
            "range_label": f"{int(b_start)}-{int(b_end)}m",
            "min_min": round(float(b_start), 1),
            "max_min": round(float(b_end), 1),
            "frequency": int(count),
            "percentage": round(float(count / iterations * 100.0), 1)
        })

    return {
        "simulation_id": f"MC-{random.randint(10000, 99999)}",
        "plan_id": plan.get("plan_id", "PLAN_B"),
        "iterations_completed": iterations,
        "parameters": {
            "weather_severity_multiplier": weather_severity,
            "crew_experience_multiplier": crew_experience_factor,
            "tasks_evaluated_count": num_tasks
        },
        "delay_statistics_minutes": {
            "expected_mean_delay": round(mean_delay, 1),
            "median_p50_delay": round(p50_delay, 1),
            "p50_median_min": round(p50_delay, 1),
            "p75_delay": round(p75_delay, 1),
            "p90_delay": round(p90_delay, 1),
            "p90_worst_case_min": round(p90_delay, 1),
            "worst_case_p95_delay": round(p95_delay, 1),
            "p95_critical_min": round(p95_delay, 1),
            "extreme_p99_delay": round(p99_delay, 1),
            "standard_deviation": round(std_delay, 1)
        },
        "reliability_metrics": {
            "block_overrun_probability_pct": round(block_overrun_prob, 1),
            "schedule_feasibility_pct": round(schedule_feasibility_pct, 1),
            "confidence_interval_95": [round(max(0, mean_delay - 1.96 * std_delay / math.sqrt(iterations)), 1),
                                       round(mean_delay + 1.96 * std_delay / math.sqrt(iterations), 1)]
        },
        "delay_distribution": histogram_data,
        "provenance": "Monte Carlo Perturbation (Synthetic Prototype Scenario)",
        "executive_summary": (
            f"Over {iterations} Monte Carlo runs, the expected delay is {round(mean_delay, 1)} min "
            f"(P95 worst-case {round(p95_delay, 1)} min) with {round(schedule_feasibility_pct, 1)}% feasibility rate."
        )
    }
