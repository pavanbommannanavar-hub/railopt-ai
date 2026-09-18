"""
RailOpt AI — Asset Failure Probability & Bayesian Risk Updating Engine
========================================================================
Implements statistical failure-risk estimation (7-day, 30-day, 90-day) using:
1. Weibull Hazard Rate Physics-Informed Degradation:
   h(t) = (beta / eta) * (t / eta)^(beta - 1)
   Cumulative failure F(t) = 1 - exp(-(t / eta)^beta)
   where beta = wear-out shape (~2.4 for railway track assets)
   and eta = characteristic life modulated by Western Ghats environmental stress
   (gradient 1 in 50, monsoon rainfall, curvature, MGT traffic exposure).

2. Logistic Probability Estimation combining defect severity, overdue days,
   inspection history, and asset age.

3. Bayesian Risk Updating:
   Posterior Risk proportional to Prior Risk * Evidence Likelihood
   Transparently updates risk as new evidence arrives (CV detection,
   IoT vibration/temperature anomalies, repeated defect history, weather).

Disclaimer:
All calculations are statistical demonstrations derived from calibrated synthetic SWR data.
"""

from __future__ import annotations
import math
import datetime as dt
from typing import Dict, Any, List, Optional, Tuple


def calculate_weibull_failure_probability(
    asset_age_days: float,
    overdue_days: int,
    defect_count: int,
    criticality: int,
    gradient_factor: float = 1.0,
    rainfall_factor: float = 1.0,
    horizon_days: int = 30,
) -> float:
    """
    Computes cumulative failure probability within the next horizon_days
    given current operating age t using conditional Weibull distribution:
    P(T <= t + horizon | T > t) = 1 - exp( -((t + horizon)/eta)^beta + (t/eta)^beta )
    """
    beta = 2.45  # Railway asset wear-out phase shape parameter (beta > 1)
    
    # Base characteristic life eta in days (~12 years for track, modulated by stress)
    base_eta_days = 4380.0
    
    # Stress acceleration multiplier
    stress_multiplier = (
        (1.0 + 0.15 * max(0, criticality - 2)) *
        (1.0 + 0.08 * min(10, defect_count)) *
        (1.0 + 0.005 * min(120, overdue_days)) *
        gradient_factor *
        rainfall_factor
    )
    
    eta = max(365.0, base_eta_days / max(0.5, stress_multiplier))
    
    t = max(30.0, asset_age_days)
    t_horizon = t + horizon_days
    
    try:
        exponent = -((t_horizon / eta) ** beta) + ((t / eta) ** beta)
        cond_prob = 1.0 - math.exp(exponent)
    except (OverflowError, ValueError):
        cond_prob = 0.95
        
    return float(max(0.01, min(0.99, cond_prob)))


def calculate_multi_horizon_probabilities(
    asset: Dict[str, Any],
    weather_rain_mm: float = 25.0,
    is_ghat_section: bool = True,
) -> Dict[str, Any]:
    """Calculates P(Failure in 7d), P(Failure in 30d), P(Failure in 90d)."""
    age_days = float(asset.get("age_years", 6.5)) * 365.25
    overdue = int(asset.get("overdue_days", 0))
    defects = int(asset.get("defect_count", 1))
    criticality = int(asset.get("criticality", 3))
    
    # Gradient stress (Western Ghats 1:50 gradient vs plains)
    gradient_factor = 1.35 if is_ghat_section else 1.0
    rainfall_factor = 1.0 + min(0.4, weather_rain_mm / 150.0)
    
    p7 = calculate_weibull_failure_probability(age_days, overdue, defects, criticality, gradient_factor, rainfall_factor, 7)
    p30 = calculate_weibull_failure_probability(age_days, overdue, defects, criticality, gradient_factor, rainfall_factor, 30)
    p90 = calculate_weibull_failure_probability(age_days, overdue, defects, criticality, gradient_factor, rainfall_factor, 90)
    
    # Determine degradation trend
    if overdue > 14 or defects >= 3:
        trend = "ACCELERATING"
    elif overdue > 0 or defects >= 1:
        trend = "STEADY_INCREASE"
    else:
        trend = "STABLE"
        
    return {
        "asset_id": asset.get("asset_id", "UNKNOWN"),
        "failure_probability_7d": round(p7, 3),
        "failure_probability_30d": round(p30, 3),
        "failure_probability_90d": round(p90, 3),
        "failure_prob_7d": round(p7, 3),
        "failure_prob_30d": round(p30, 3),
        "failure_prob_90d": round(p90, 3),
        "failure_probability_7d_pct": round(p7 * 100, 1),
        "failure_probability_30d_pct": round(p30 * 100, 1),
        "failure_probability_90d_pct": round(p90 * 100, 1),
        "trend": trend,
        "model_version": "Weibull-Physics-v3.2",
        "data_classification": "CALIBRATED STATISTICAL MODEL (SYNTHETIC SWR DATA)",
    }


def bayesian_risk_update(
    prior_probability: float,
    evidence_items: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Updates prior failure probability via Bayes' Rule in odds form:
    Posterior Odds = Prior Odds * Product of Likelihood Ratios
    Posterior Probability = Posterior Odds / (1 + Posterior Odds)
    """
    prior = max(0.01, min(0.95, prior_probability))
    prior_odds = prior / (1.0 - prior)
    
    total_lr = 1.0
    processed_evidence = []
    
    for ev in evidence_items:
        # ev: {"type": "CV_DEFECT", "severity": "CRITICAL", "confidence": 0.94}
        ev_type = ev.get("type", "UNKNOWN")
        sev = ev.get("severity", "MEDIUM")
        conf = float(ev.get("confidence", 0.8))
        
        # Determine likelihood ratio based on physical evidence reliability
        if ev_type in ("CV_DEFECT", "ULTRASONIC_USFD"):
            base_lr = 2.8 if sev == "CRITICAL" else (1.9 if sev == "HIGH" else 1.3)
        elif ev_type in ("IOT_VIBRATION", "IOT_TEMPERATURE", "IOT_GEOPHONE"):
            base_lr = 2.1 if sev == "CRITICAL" else (1.6 if sev == "HIGH" else 1.2)
        elif ev_type == "REPEATED_DEFECT":
            base_lr = 2.4
        elif ev_type == "WEATHER_MONSOON_SATURATION":
            base_lr = 1.7
        else:
            base_lr = 1.25
            
        # Modulate by detector confidence
        effective_lr = 1.0 + (base_lr - 1.0) * conf
        total_lr *= effective_lr
        
        processed_evidence.append({
            "evidence_type": ev_type,
            "description": ev.get("description", ev_type),
            "severity": sev,
            "confidence": conf,
            "likelihood_ratio": round(effective_lr, 2),
        })
        
    posterior_odds = prior_odds * total_lr
    posterior_prob = posterior_odds / (1.0 + posterior_odds)
    posterior_prob = max(0.02, min(0.98, posterior_prob))
    
    # Confidence in updated posterior depends on evidence count and consensus
    evidence_count = len(evidence_items)
    confidence_score = round(min(0.96, 0.70 + 0.06 * evidence_count), 2)
    confidence_level = "VERY_HIGH" if confidence_score >= 0.9 else ("HIGH" if confidence_score >= 0.8 else "MODERATE")
    
    return {
        "prior_probability": round(prior, 3),
        "prior_probability_pct": round(prior * 100, 1),
        "posterior_probability": round(posterior_prob, 3),
        "posterior_probability_pct": round(posterior_prob * 100, 1),
        "delta_pct_points": round((posterior_prob - prior) * 100, 1),
        "total_likelihood_ratio": round(total_lr, 2),
        "evidence_count": evidence_count,
        "evidence": processed_evidence,
        "confidence": confidence_level,
        "confidence_score": confidence_score,
        "model_version": "Bayesian-Updater-v3.2",
    }


def compute_weibull_hazard_rate(
    asset_age_days: float = 2000.0,
    overdue_days: int = 0,
    defect_count: int = 1,
    criticality: int = 3,
    gradient_factor: float = 1.0,
    rainfall_factor: float = 1.0,
    horizon_days: int = 30
) -> float:
    """Alias for calculate_weibull_failure_probability."""
    return calculate_weibull_failure_probability(
        asset_age_days=asset_age_days,
        overdue_days=overdue_days,
        defect_count=defect_count,
        criticality=criticality,
        gradient_factor=gradient_factor,
        rainfall_factor=rainfall_factor,
        horizon_days=horizon_days
    )


def compute_failure_probabilities(
    asset: Optional[Dict[str, Any]] = None,
    weather_rain_mm: float = 25.0,
    is_ghat_section: bool = True,
    **kwargs
) -> Dict[str, Any]:
    """
    Flexible wrapper supporting both asset dict and direct kwargs
    (asset_id, age_days, mgt_accumulated, gradient_ratio, rainfall_mm_48h, etc.)
    """
    if asset is None:
        asset = {
            "asset_id": kwargs.get("asset_id", "AST-TRK-74.2"),
            "age_years": kwargs.get("age_days", 2000.0) / 365.25,
            "overdue_days": kwargs.get("overdue_days", 14),
            "defect_count": kwargs.get("defect_count", 2),
            "criticality": kwargs.get("criticality", 4)
        }
    rain = kwargs.get("rainfall_mm_48h", weather_rain_mm)
    ghat = kwargs.get("is_ghat_section", is_ghat_section) or (kwargs.get("gradient_ratio", 0) > 0.015)
    return calculate_multi_horizon_probabilities(asset=asset, weather_rain_mm=rain, is_ghat_section=ghat)
