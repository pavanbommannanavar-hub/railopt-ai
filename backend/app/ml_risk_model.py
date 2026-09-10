"""
RailOpt AI - DEMO ML asset-risk model
=======================================
Trains a real scikit-learn Gradient Boosting Regressor on the SYNTHETIC
asset dataset to predict failure probability at 7 / 30 / 60 day horizons.

These are DEMO ML PREDICTIONS derived entirely from generated data. They
are illustrative of the modelling approach RailOpt AI would use once
connected to authorized TMS/SMMS/TDMS history - they are NOT real
railway risk assessments.

Features used:
  asset age, previous failures, maintenance frequency, current health
  score, defect count, overdue-maintenance days, asset criticality
"""

from __future__ import annotations
from typing import Dict, Any, List
import numpy as np

try:
    from sklearn.ensemble import GradientBoostingRegressor
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False

FEATURE_NAMES = [
    "age_years", "previous_failures", "maintenance_frequency_per_year",
    "health_score", "defect_count", "overdue_days", "criticality",
]


def _asset_overdue_days(asset: Dict[str, Any]) -> int:
    import datetime as dt
    next_due = dt.date.fromisoformat(asset["next_due_date"])
    today = dt.date.today()
    return max(0, (today - next_due).days)


def _featurize(asset: Dict[str, Any]) -> List[float]:
    return [
        asset["age_years"],
        asset["previous_failures"],
        asset["maintenance_frequency_per_year"],
        asset["health_score"],
        asset["defect_count"],
        _asset_overdue_days(asset),
        asset["criticality"],
    ]


def _synthetic_label(asset: Dict[str, Any], horizon_days: int, rng: np.random.Generator) -> float:
    """Ground-truth generator used only to TRAIN the demo model - mirrors
    the same risk logic used to originally construct the synthetic dataset
    plus horizon scaling and noise, so the model has something coherent to
    learn from."""
    base = asset["failure_probability"]
    horizon_scale = {7: 0.35, 30: 1.0, 60: 1.6}.get(horizon_days, 1.0)
    val = base * horizon_scale + rng.normal(0, 0.04)
    return float(np.clip(val, 0.01, 0.99))


class AssetRiskModel:
    """Wraps three GradientBoostingRegressor models (7/30/60 day) trained
    live on whatever synthetic asset list is supplied. Falls back to a
    transparent formula if scikit-learn is unavailable."""

    def __init__(self):
        self.models: Dict[int, Any] = {}
        self.fitted = False

    def fit(self, assets: List[Dict[str, Any]], seed: int = 42):
        rng = np.random.default_rng(seed)
        X = np.array([_featurize(a) for a in assets])
        if SKLEARN_AVAILABLE:
            for horizon in (7, 30, 60):
                y = np.array([_synthetic_label(a, horizon, rng) for a in assets])
                model = GradientBoostingRegressor(
                    n_estimators=120, max_depth=3, learning_rate=0.08, random_state=seed
                )
                model.fit(X, y)
                self.models[horizon] = model
        self.fitted = True
        return self

    def predict_asset(self, asset: Dict[str, Any]) -> Dict[str, float]:
        x = np.array([_featurize(asset)])
        result = {}
        for horizon in (7, 30, 60):
            if SKLEARN_AVAILABLE and horizon in self.models:
                p = float(np.clip(self.models[horizon].predict(x)[0], 0.01, 0.99))
            else:
                # transparent fallback formula (no sklearn available)
                scale = {7: 0.35, 30: 1.0, 60: 1.6}[horizon]
                p = float(np.clip(asset["failure_probability"] * scale, 0.01, 0.99))
            result[f"day_{horizon}"] = round(p * 100, 1)  # as a percentage
        return result

    def predict_all(self, assets: List[Dict[str, Any]]) -> Dict[str, Dict[str, float]]:
        return {a["asset_id"]: self.predict_asset(a) for a in assets}


if __name__ == "__main__":
    from data_generator import generate_all
    d = generate_all()
    model = AssetRiskModel().fit(d.assets)
    sample = d.assets[0]
    pred = model.predict_asset(sample)
    print(f"sklearn available: {SKLEARN_AVAILABLE}")
    print(f"Asset {sample['asset_id']} DEMO ML PREDICTION -> "
          f"7d: {pred['day_7']}%  30d: {pred['day_30']}%  60d: {pred['day_60']}%")
