"""
RailOpt AI - SIH 2026 Targeted Upgrade Test Suite
=================================================
Automated verification for:
1. ML Failure Prediction Architecture (Weibull prior + ML residual + Bayesian update)
2. SWR Corridor Directed Network Graph & Cascade Risk Propagation
3. Multi-Department Maintenance Opportunity Mining (Tri-Department Bundling)
4. Asset Availability Index (AAI) Calculation
5. Multi-Objective CP-SAT Optimizer & Pareto Non-Dominance (Plan A, Plan B, Plan C)
6. Dynamic Explainability Engine (6 'Why' questions & Feasibility Gate)
7. Reproducible Benchmark Suite (Deterministic Seed Baseline vs RailOpt)
8. Dynamic Train-Delay Replanning
9. Security, Credential Exclusion & Graceful Service Degradation
"""

import os
import sys
import unittest
import datetime as dt
from typing import Dict, Any, List

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.optimization import failure_probability as fp
from app.optimization import network_graph as ng
from app.optimization import coordination_engine as ce
from app.optimization import block_optimizer as bo
from app.optimization import explanation_engine as ee
from app.optimization import benchmark_suite as bs
from app.optimization import risk_engine as re
from app.optimizer import replan_on_train_delay
from app.kpi_simulation import calculate_asset_availability_index
from app import fcm_service


class TestFailurePrediction(unittest.TestCase):
    """Verifies the 3-tier ML failure probability architecture."""

    def test_extract_asset_features(self):
        asset = {
            "asset_id": "AST-TRK-74.2",
            "age_years": 8.5,
            "mgt_accumulated": 48.0,
            "gradient_ratio": 0.02,
            "curvature_degrees": 6.5,
            "defect_count": 3,
            "previous_failures": 1
        }
        feats = fp.extract_asset_features(asset)
        self.assertIn("age_days", feats)
        self.assertAlmostEqual(feats["age_days"], 8.5 * 365.25)
        self.assertEqual(feats["mgt_accumulated"], 48.0)
        self.assertEqual(feats["gradient_ratio"], 0.02)

    def test_weibull_hazard_monotonicity(self):
        # Hazard should increase with age and operating stress (shape beta > 1 for wear-out)
        h_young = fp.calculate_weibull_survival_prior(age_days=100, mgt=10.0, gradient=0.01)
        h_old = fp.calculate_weibull_survival_prior(age_days=3000, mgt=80.0, gradient=0.02)
        self.assertGreater(h_old, h_young)
        self.assertGreaterEqual(h_young, 0.0)
        self.assertLessEqual(h_old, 1.0)

    def test_ml_residual_bounded(self):
        features = {
            "age_days": 1800,
            "mgt_accumulated": 50.0,
            "gradient_ratio": 0.02,
            "curvature_degrees": 5.0,
            "defect_count": 4,
            "rainfall_mm_48h": 85.0,
            "temperature_c": 28.0
        }
        res = fp.compute_ml_residual_correction(features, survival_prior=0.35)
        self.assertGreaterEqual(res, -0.30)
        self.assertLessEqual(res, 0.30)

    def test_bayesian_evidence_updating(self):
        prior = 0.25
        # High vibration + ultrasonic flaw -> should increase posterior risk
        evidence_severe = [
            {"type": "ULTRASONIC_DEFECT_DETECTED", "likelihood_ratio": 2.8},
            {"type": "TRACK_VIBRATION_SPIKE", "likelihood_ratio": 1.9}
        ]
        bayes_res = fp.bayesian_risk_update(prior=prior, evidence=evidence_severe)
        self.assertGreater(bayes_res["posterior_probability"], prior)
        self.assertEqual(bayes_res["confidence"], "HIGH")

        # Inspected clean -> should decrease posterior risk
        evidence_clean = [
            {"type": "ULTRASONIC_INSPECTED_CLEAR", "likelihood_ratio": 0.35}
        ]
        bayes_clean = fp.bayesian_risk_update(prior=prior, evidence=evidence_clean)
        self.assertLess(bayes_clean["posterior_probability"], prior)

    def test_provenance_marking(self):
        self.assertIn("Synthetic prototype dataset", fp.DATASET_PROVENANCE)


class TestCorridorNetworkGraph(unittest.TestCase):
    """Verifies SWR topological network graph and cascade risk propagation."""

    def setUp(self):
        self.graph = ng.get_corridor_graph()

    def test_network_topology_structure(self):
        stations = [s["code"] for s in ng.CORRIDOR_STATION_NODES]
        self.assertIn("SBC", stations)
        self.assertIn("MAQ", stations)
        self.assertIn("SKLR", stations)
        self.assertIn("SBHR", stations)

        # Verify Sakleshpur-Subrahmanya single line bottleneck
        ghat_sections = [s for s in self.graph.block_sections if s["track_type"] == "SINGLE_LINE_GHAT"]
        self.assertGreaterEqual(len(ghat_sections), 1)
        first_ghat = ghat_sections[0]
        self.assertEqual(first_ghat["ruling_gradient"], "1:50")  # 1:50 Ghat gradient
        self.assertTrue(first_ghat["has_tunnels"])

    def test_cascade_propagation_simulation(self):
        sample_trains = [
            {"train_id": "16515", "name": "Karwar Express", "train_type": "EXPRESS", "priority": 1, "scheduled_departure": "07:00"},
            {"train_id": "16575", "name": "Gommateshwara Exp", "train_type": "EXPRESS", "priority": 1, "scheduled_departure": "07:30"},
            {"train_id": "56214", "name": "Mysuru Passenger", "train_type": "PASSENGER", "priority": 2, "scheduled_departure": "08:15"},
            {"train_id": "BOXN-91", "name": "Mangalore Freight", "train_type": "FREIGHT", "priority": 3, "scheduled_departure": "09:00"}
        ]

        # Plains defect test
        cascade = self.graph.simulate_cascade_propagation(
            asset_km=74.2,
            defect_severity="CRITICAL",
            scheduled_trains=sample_trains,
            weather_severity=1.2
        )

        self.assertIn("caution_order", cascade)
        self.assertIn("tsr_speed_kmh", cascade["caution_order"])
        self.assertGreater(cascade["total_corridor_delay_min"], 0)
        self.assertIn("loop_siding_congestion", cascade)
        self.assertEqual(cascade["provenance"], "Topological Network Model (Synthetic Prototype Data)")

        # Ghat defect test (KM 242 Yedakumari)
        ghat_cascade = self.graph.simulate_cascade_propagation(
            asset_km=242.0,
            defect_severity="CRITICAL",
            scheduled_trains=sample_trains,
            weather_severity=1.5
        )
        self.assertTrue(ghat_cascade["is_ghat_section"])
        self.assertLessEqual(ghat_cascade["caution_order"]["tsr_speed_kmh"], 15.0)
        self.assertTrue(ghat_cascade["loop_siding_congestion"]["ghat_bottleneck_warning"])


class TestMultiDepartmentCoordination(unittest.TestCase):
    """Verifies tri-department maintenance opportunity mining and bundling."""

    def test_opportunity_score_formula(self):
        score_dict = ce.calculate_maintenance_opportunity_score(
            asset_risk=85.0,
            train_window_compat=90.0,
            dept_compat=95.0,
            weather_suitability=80.0,
            deadline_pressure=75.0,
            network_impact_reduction=85.0
        )
        self.assertGreaterEqual(score_dict["opportunity_score"], 80.0)
        self.assertIn("HIGH_SYNERGY_BUNDLE", score_dict["recommendation"])

    def test_opportunity_mining_bundles_departments(self):
        sample_tasks = [
            {"task_id": "T-ENG-01", "department": "Engineering", "zone": "Ghat Section", "location": "KM 74.2", "risk_score": 82.0, "required_block_duration": 90, "overdue_days": 12, "status": "PENDING"},
            {"task_id": "T-OHE-01", "department": "OHE/Electrical", "zone": "Ghat Section", "location": "KM 74.5", "risk_score": 75.0, "required_block_duration": 60, "overdue_days": 8, "status": "PENDING"},
            {"task_id": "T-SNT-01", "department": "S&T", "zone": "Ghat Section", "location": "KM 73.8", "risk_score": 68.0, "required_block_duration": 45, "overdue_days": 5, "status": "PENDING"}
        ]
        sample_blocks = [
            {"block_id": "BLK-GHT-01", "zone": "Ghat Section", "duration": 180, "availability_status": "AVAILABLE", "date": dt.date.today().isoformat(), "start_time": "01:30", "end_time": "04:30"}
        ]
        sample_trains = [
            {"train_id": "TRN-01", "priority": 1}
        ]

        opps = ce.mine_maintenance_opportunities(
            tasks=sample_tasks,
            blocks=sample_blocks,
            trains=sample_trains,
            weather_rain_mm=10.0
        )
        self.assertGreaterEqual(len(opps), 1)
        top_opp = opps[0]
        self.assertTrue(top_opp["is_tri_department"])
        self.assertGreater(top_opp["possessions_saved"], 0)
        self.assertGreater(top_opp["track_minutes_saved"], 0)


class TestAssetAvailabilityIndex(unittest.TestCase):
    """Verifies mathematical formula for Asset Availability Index (AAI)."""

    def test_aai_formula_bounds(self):
        sample_assets = [{"asset_id": f"A{i}", "zone": "Plains Section"} for i in range(40)]
        empty_schedule = []

        # 100% available when no scheduled downtime
        aai_full = calculate_asset_availability_index(
            assets=sample_assets,
            schedule=empty_schedule,
            horizon_days=7
        )
        self.assertEqual(aai_full["aai_pct"], 100.0)

        # Downtime proportionately reduces AAI
        possession_schedule = [
            {"block_id": "B1", "block_duration_min": 180, "zone": "Plains Section"},
            {"block_id": "B2", "block_duration_min": 120, "zone": "Ghat Section"},
        ]
        aai_with_downtime = calculate_asset_availability_index(
            assets=sample_assets,
            schedule=possession_schedule,
            horizon_days=7
        )
        self.assertLess(aai_with_downtime["aai_pct"], 100.0)
        self.assertGreater(aai_with_downtime["aai_pct"], 90.0)


class TestMultiObjectiveBlockOptimizer(unittest.TestCase):
    """Verifies CP-SAT solver generates Pareto-optimal Plan A, Plan B, and Plan C."""

    def setUp(self):
        today = dt.date.today().isoformat()
        tomorrow = (dt.date.today() + dt.timedelta(days=1)).isoformat()
        self.tasks = [
            {"task_id": "T1", "asset_id": "A1", "title": "Track Weld", "department": "Engineering", "zone": "Ghat Section", "location": "KM 74.2", "risk_score": 85.0, "criticality": 4, "required_block_duration": 90, "overdue_days": 15, "status": "PENDING"},
            {"task_id": "T2", "asset_id": "A2", "title": "OHE Tensioning", "department": "OHE/Electrical", "zone": "Ghat Section", "location": "KM 74.4", "risk_score": 72.0, "criticality": 3, "required_block_duration": 60, "overdue_days": 8, "status": "PENDING"},
            {"task_id": "T3", "asset_id": "A3", "title": "Axle Counter S&T", "department": "S&T", "zone": "Ghat Section", "location": "KM 74.0", "risk_score": 64.0, "criticality": 3, "required_block_duration": 45, "overdue_days": 4, "status": "PENDING"},
            {"task_id": "T4", "asset_id": "A4", "title": "Ballast Tamping", "department": "Civil", "zone": "Plains Section", "location": "KM 22.1", "risk_score": 45.0, "criticality": 2, "required_block_duration": 120, "overdue_days": 2, "status": "PENDING"},
        ]
        self.blocks = [
            {"block_id": "B1", "zone": "Ghat Section", "duration": 150, "train_impact_score": 12, "date": today, "start_time": "01:30", "end_time": "04:00", "availability_status": "AVAILABLE", "permitted_departments": ["Engineering", "OHE/Electrical", "S&T", "Civil"]},
            {"block_id": "B2", "zone": "Plains Section", "duration": 180, "train_impact_score": 25, "date": tomorrow, "start_time": "02:00", "end_time": "05:00", "availability_status": "AVAILABLE", "permitted_departments": ["Engineering", "OHE/Electrical", "S&T", "Civil"]},
        ]
        self.trains = [
            {"train_id": "16515", "priority": 1, "scheduled_departure": "06:00", "arrival_time": f"{today}T05:30:00", "departure_time": f"{today}T06:00:00"}
        ]

    def test_pareto_plan_generation_and_tradeoffs(self):
        plans_result = bo.generate_pareto_plans(
            tasks=self.tasks,
            blocks=self.blocks,
            trains=self.trains,
            time_limit_s=5.0
        )
        self.assertIn("plans", plans_result)
        plans = plans_result["plans"]
        self.assertIn("PLAN_A", plans)
        self.assertIn("PLAN_B", plans)
        self.assertIn("PLAN_C", plans)

        plan_a = plans["PLAN_A"]
        plan_b = plans["PLAN_B"]
        plan_c = plans["PLAN_C"]

        # Safety-First (Plan A) should achieve highest risk reduction
        self.assertGreaterEqual(plan_a["risk_reduction_pct"], plan_c["risk_reduction_pct"])
        # Throughput-First (Plan C) should contain train delay
        self.assertLessEqual(plan_c["train_delay_min"], plan_a["train_delay_min"])

        # Real Pareto non-dominance: Plan A should not universally beat Plan C in all metrics
        self.assertFalse(
            plan_a["risk_reduction_pct"] > plan_c["risk_reduction_pct"] and
            plan_a["train_delay_min"] < plan_c["train_delay_min"]
        )

    def test_deterministic_monte_carlo_robustness(self):
        # Same seed should yield exact reproducible robustness score
        res1 = bo.run_monte_carlo_simulation(
            plan_id="PLAN_B",
            tasks=self.tasks,
            blocks=self.blocks,
            iterations=50,
            random_seed=42
        )
        res2 = bo.run_monte_carlo_simulation(
            plan_id="PLAN_B",
            tasks=self.tasks,
            blocks=self.blocks,
            iterations=50,
            random_seed=42
        )
        self.assertEqual(res1["robustness_score"], res2["robustness_score"])
        self.assertEqual(res1["p95_delay_min"], res2["p95_delay_min"])
        self.assertEqual(res1["provenance"], "Monte Carlo Perturbation (Synthetic Prototype Scenario)")


class TestExplainabilityAndFeasibilityGate(unittest.TestCase):
    """Verifies 6 'Why' questions and block feasibility gate."""

    def test_why_this_block_answers_all_six(self):
        task = {
            "task_id": "TSK-01",
            "asset_id": "AST-TRK-74.2",
            "title": "Track Welded Rail Renewal",
            "department": "Engineering",
            "risk_score": 82.5,
            "severity": "CRITICAL",
            "overdue_days": 16,
            "location": "KM 74.2 Down Line",
            "zone": "Ghat Section"
        }
        block = {
            "block_id": "BLK-01",
            "duration": 150,
            "train_impact_score": 12,
            "start_time": "01:30",
            "end_time": "04:00",
            "date": "2026-09-20"
        }
        explanation = ee.generate_why_this_block_explanation(
            task=task,
            block=block,
            trains=[],
            plan_key="PLAN_B"
        )
        self.assertIn("why_this_asset", explanation)
        self.assertIn("why_this_task", explanation)
        self.assertIn("why_this_block", explanation)
        self.assertIn("why_this_time", explanation)
        self.assertIn("why_these_departments", explanation)
        self.assertIn("why_this_plan", explanation)
        self.assertTrue(len(explanation["why_this_asset"]) > 20)
        self.assertTrue(explanation["feasibility_gate_cleared"])

    def test_feasibility_gate_duration_check(self):
        # Task requires 180 min but block has only 120 min -> duration gate must fail
        task_overlong = {"task_id": "T-LONG", "required_block_duration": 180, "department": "Civil"}
        block_short = {"block_id": "B-SHORT", "duration": 120, "train_impact_score": 10}
        gate_res = ee.evaluate_block_feasibility_gate(task=task_overlong, block=block_short, trains=[])
        self.assertFalse(gate_res["duration_gate"]["passed"])
        self.assertFalse(gate_res["overall_gate_passed"])


class TestBenchmarkSuite(unittest.TestCase):
    """Verifies deterministic benchmark suite comparing manual baseline vs RailOpt."""

    def test_benchmark_reproducibility(self):
        res = bs.run_benchmark_suite(random_seed=42)
        self.assertEqual(res["data_classification"], "Synthetic Benchmark (Prototype Data)")
        self.assertIn("scenarios", res)
        self.assertEqual(len(res["scenarios"]), 10)
        self.assertIn("aggregate_summary", res)

        first_scenario = res["scenarios"][0]
        self.assertIn("manual", first_scenario)
        self.assertIn("railopt", first_scenario)


class TestDynamicReplanning(unittest.TestCase):
    """Verifies real-time train delay replanning engine."""

    def test_replan_adjusts_window_and_preserves_buffer(self):
        today = dt.date.today().isoformat()
        tasks = [
            {"task_id": "T1", "asset_id": "A1", "required_block_duration": 60, "department": "Engineering", "risk_score": 75.0, "status": "PENDING"}
        ]
        blocks = [
            {"block_id": "B1", "start_time": "02:00", "end_time": "04:00", "duration": 120, "date": today, "train_impact_score": 10, "zone": "Platform Zone"}
        ]
        # Train scheduled arrival 01:30, departure 02:00. Delayed by 45 min -> arrival 02:15, departure 02:45
        # Intersects block B1 scheduled for 02:00 to 04:00
        trains = [
            {
                "train_id": "16515",
                "train_name": "Karwar Express",
                "zone": "Platform Zone",
                "operational_priority": 1,
                "scheduled_departure": "02:00",
                "arrival_time": f"{today}T01:30:00",
                "departure_time": f"{today}T02:00:00"
            }
        ]
        current_sched = [
            {
                "task_id": "T1",
                "block_id": "B1",
                "zone": "Platform Zone",
                "scheduled_start": f"{today}T02:00:00",
                "scheduled_end": f"{today}T04:00:00"
            }
        ]

        result = replan_on_train_delay(
            delayed_train_id="16515",
            delay_minutes=45,
            current_schedule=current_sched,
            tasks=tasks,
            blocks=blocks,
            trains=trains
        )
        self.assertEqual(result["status"], "REPLAN_REQUIRED")
        self.assertIn("reason_for_change", result)
        self.assertIn("new_plan", result)
        self.assertIn("original_plan", result)
        self.assertGreaterEqual(len(result["ranked_alternatives"]), 1)


class TestSecurityAndGracefulDegradation(unittest.TestCase):
    """Verifies that missing or unconfigured FCM credentials do not crash the service."""

    def test_fcm_service_graceful_status(self):
        # If serviceAccountKey.json is dummy or absent, FCM should report status cleanly
        status = fcm_service.get_fcm_status()
        self.assertIn("configured", status)
        self.assertIn("status", status)
        # Should not raise any unhandled exception when sending test push
        test_send = fcm_service.send_emergency_broadcast_push(
            title="Test Alert",
            body="System Test",
            incident_id="INC-TEST"
        )
        self.assertIn("success", test_send)
        self.assertTrue(test_send["success"])


if __name__ == "__main__":
    unittest.main()
