"""
RailOpt AI — Western Ghats Risk Engine & Safety Intelligence
=============================================================
Dedicated monitoring and prediction engine for the 55-km Sakleshpur–Subrahmanya Road
ghat section (1 in 50 ruling gradient across heavy rainfall & landslide terrain).

Monitors & Computes:
1. Weather: Real-time rainfall intensity (mm/hr), 24h & 7-day cumulative, IMD monsoon alert level.
2. Geological: Landslide vulnerability index, slope inclinometer displacement, soil saturation.
3. Track & Civil: USFD rail flaw detection, ultrasonic rockfall acoustic sensors, drainage siltation.
4. Civil Structures: Tunnel water ingress rates, bridge pier scour telemetry, retaining wall strain.
5. Electrical / OHE: 25 kV catenary tension, wind velocity, isolator positions.
6. Operations: Ghat train density, catch-siding interlocks, banker locomotive telemetry.

Outputs:
- GHAT RISK SCORE 0–100 (LOW | MODERATE | HIGH | CRITICAL)
- Automatic trigger for 'GHAT EMERGENCY DRILL'
"""

from __future__ import annotations
import math
import random
import datetime as dt
from typing import Dict, Any, List, Optional

# ---------------------------------------------------------------------
# STATE (In-Memory Simulation State)
# ---------------------------------------------------------------------
_ghat_state: Dict[str, Any] = {
    "weather": {
        "currentRainfallMmHr": 42.5,
        "rainfallIntensity": "HEAVY",
        "cumulativeRainfall24hMm": 184.2,
        "cumulativeRainfall7dMm": 648.0,
        "forecastRainfallNext6hMm": 65.0,
        "windSpeedKmh": 38.0,
        "imdAlertLevel": "ORANGE (Heavy Rainfall Warning - Shiradi Ghats)",
    },
    "geological": {
        "landslideVulnerabilityScore": 76.5,
        "slopeInclinometerDisplacementMm": 4.8,
        "slopeStatus": "UNSTABLE_MONITORED",
        "soilMoistureSaturationPct": 88.4,
        "rockfallAcousticSensorAlert": True,
        "criticalKmLocation": "KM 74/2 (Near Yedakumari Portal)",
        "vulnerableSlopeId": "SLP-YDK-04",
    },
    "trackCivil": {
        "trackGeometryIndex": 84.0,
        "railFlawAlert": "NORMAL",
        "drainageSiltationPct": 68.0,
        "drainageCondition": "CHOKED_ATTENTION_REQUIRED",
        "boulderNetStrainPct": 82.0,
        "boulderNetCondition": "HIGH_TENSION_WARNING",
    },
    "structures": {
        "tunnelWaterIngressLitersMin": 44.0,  # Tunnel 22
        "tunnelWaterStatus": "ABOVE_NORMAL",
        "bridgePierScourDepthMeters": 0.8,    # Bridge 92
        "bridgeScourStatus": "SAFE",
        "retainingWallDeflectionMm": 3.2,
    },
    "electrical": {
        "oheCatenaryTensionKgf": 980,  # normal ~1000 kgf
        "oheStatus": "ENERGIZED_NORMAL",
        "tractionSubstations": {
            "SKLR_TSS": "NORMAL",
            "SBHR_TSS": "NORMAL",
        },
        "sectioningPosts": {
            "YDK_SP": "NORMAL",
            "DOG_SSP": "NORMAL",
            "SBG_SSP": "NORMAL",
        }
    },
    "operations": {
        "activeTrainsInGhat": 2,
        "bankerLocosEngaged": 2,
        "catchSidingsArmed": True,
        "maxSpeedAllowedKmh": 30,
        "cautionOrderActive": True,
        "cautionOrderNumber": "CO-MYS-441 (Restricted to 20 km/h due to rain)",
    },
    "drill_active": False,
    "drill_data": None,
    "last_computed": dt.datetime.now().isoformat(),
}


# ---------------------------------------------------------------------
# GHAT RISK SCORE COMPUTATION (0–100)
# ---------------------------------------------------------------------
def compute_ghat_risk_score() -> Dict[str, Any]:
    w = _ghat_state["weather"]
    g = _ghat_state["geological"]
    t = _ghat_state["trackCivil"]
    s = _ghat_state["structures"]
    e = _ghat_state["electrical"]

    # 1. Weather Factor (0-100)
    # Based on 24h cumulative rainfall vs Ghat threshold (200mm is red line)
    weather_score = min(100.0, (w["cumulativeRainfall24hMm"] / 200.0) * 80.0 + (w["currentRainfallMmHr"] / 50.0) * 20.0)

    # 2. Geological Landslide Factor (0-100)
    geo_score = (
        0.50 * g["landslideVulnerabilityScore"] +
        0.30 * g["soilMoistureSaturationPct"] +
        (20.0 if g["rockfallAcousticSensorAlert"] else 0.0)
    )
    geo_score = min(100.0, geo_score)

    # 3. Track & Drainage Factor (0-100)
    track_score = 0.60 * t["drainageSiltationPct"] + 0.40 * t["boulderNetStrainPct"]

    # 4. Structures & Tunnel Factor (0-100)
    struct_score = min(100.0, (s["tunnelWaterIngressLitersMin"] / 50.0) * 70.0 + (s["retainingWallDeflectionMm"] / 5.0) * 30.0)

    # 5. Composite Weighted Ghat Risk Score
    composite_score = round(
        0.35 * weather_score +
        0.35 * geo_score +
        0.15 * track_score +
        0.15 * struct_score,
        1
    )

    if composite_score >= 80.0 or g["rockfallAcousticSensorAlert"]:
        classification = "CRITICAL"
        color = "red"
        action_summary = "Immediate patrol dispatch, halt approaching uphill/downhill trains, engage catch siding protection."
    elif composite_score >= 60.0:
        classification = "HIGH"
        color = "orange"
        action_summary = "Impose emergency 15 km/h caution order, continuous CCTV & acoustic monitoring at cutting slopes."
    elif composite_score >= 35.0:
        classification = "MODERATE"
        color = "yellow"
        action_summary = "Monitored operations, drain inspection teams alerted, watchman deployed at Tunnel 11 and Tunnel 22."
    else:
        classification = "LOW"
        color = "green"
        action_summary = "Normal ghat operating conditions under standard Working Time Table rules."

    return {
        "ghatRiskScore": composite_score,
        "classification": classification,
        "color": color,
        "actionSummary": action_summary,
        "components": {
            "weatherRisk": round(weather_score, 1),
            "geologicalRisk": round(geo_score, 1),
            "trackCivilRisk": round(track_score, 1),
            "structuresRisk": round(struct_score, 1),
        },
        "rawTelemetry": _ghat_state,
        "source": "South Western Railway Monsoon Patrolling Scheme & IMD Meteorological Doppler Feed",
        "verificationStatus": "SIMULATION",
        "verifiedAt": dt.datetime.now().isoformat(),
    }


# ---------------------------------------------------------------------
# ONE-CLICK "GHAT EMERGENCY DRILL" SCENARIO GENERATOR
# ---------------------------------------------------------------------
def run_ghat_emergency_drill() -> Dict[str, Any]:
    """
    Executes the comprehensive scenario requested by the user:
    Heavy rainfall + rockfall warning + track obstruction at KM 74/2 near Yedakumari
    + Train approaching (Train 16585 Bengaluru-Murdeshwar Express)
    + OHE remains energized.
    """
    _ghat_state["drill_active"] = True
    _ghat_state["geological"]["rockfallAcousticSensorAlert"] = True
    _ghat_state["weather"]["currentRainfallMmHr"] = 58.0
    _ghat_state["weather"]["cumulativeRainfall24hMm"] = 212.0

    drill_output = {
        "drillId": "DRILL-GHAT-2026-09",
        "scenarioName": "Heavy Rain, Rockfall Obstruction & Approaching Passenger Train at Yedakumari",
        "timestamp": dt.datetime.now().isoformat(),
        "step_1_detect": {
            "title": "1. ⚠️ AUTOMATIC DETECTION",
            "trigger": "Acoustic Rockfall Sensor #AR-YDK-742 triggered (Impact Energy: 142 kJ) at KM 74/2",
            "detectionTime": dt.datetime.now().strftime("%H:%M:%S"),
            "confidence": "94.2%",
            "source": "Wayside IoT Acoustic Seismometer + Rainfall Threshold Breach (>50mm/hr)",
        },
        "step_2_localize": {
            "title": "2. 📍 EXACT LOCALIZATION",
            "exactLocation": "KM 74/2, Shiradi Ghat Section",
            "exactTrack": "T-GHAT-MAIN (Single Line Ruling 1 in 50 Gradient)",
            "exactAsset": "Cutting-Slope Rock Wall #C74 (Between Tunnel 21 & Tunnel 22)",
            "exactDirection": "BOTH DIRECTIONS (Single Track Section)",
            "coordinates": {"lat": 12.8732, "lng": 75.6675},
            "elevationMeters": 592,
        },
        "step_3_identify_affected_trains": {
            "title": "3. 🚆 AFFECTED TRAINS IDENTIFICATION",
            "approachingTrain": {
                "trainNumber": "16585",
                "trainName": "Bengaluru - Murdeshwar Express",
                "locomotive": "WAP-7 #30488 + 2 WDG-4 Bankers Attached at Sakleshpur",
                "currentLocation": "KM 68.4 (Passing Kadagaravalli Station)",
                "distanceToObstructionKm": 5.8,
                "currentSpeedKmh": 28,
                "etaToIncidentMin": 12,
                "passengersOnboard": 940,
                "recommendedAction": "🔴 HOLD AT KADAGARAVALLI (KGV) — DO NOT ENTER BLOCK SECTION KGV-YDK",
            },
            "oppositeDirectionTrain": {
                "trainNumber": "16512",
                "trainName": "Kannur - Bengaluru Express",
                "locomotive": "WAP-7 #30512 + WDG-4 Lead",
                "currentLocation": "Subrahmanya Road (SBHR) Waiting for Line Clear",
                "distanceToObstructionKm": 27.2,
                "recommendedAction": "🔴 REGULATE AT SUBRAHMANYA ROAD PLATFORM 2",
            }
        },
        "step_4_four_station_network": {
            "title": "4. 📡 FOUR-STATION ALERT NETWORK DISTRIBUTION",
            "primaryControl": {
                "stationName": "Sakleshpur",
                "stationCode": "SKLR",
                "division": "Mysuru Division (SWR)",
                "role": "PRIMARY GHAT CONTROL POINT",
                "action": "Hold all downhill departures, verify brake test sidings",
                "ackStatus": "ACKNOWLEDGED",
            },
            "secondaryControl": {
                "stationName": "Subrahmanya Road",
                "stationCode": "SBHR",
                "division": "Mysuru Division (SWR)",
                "role": "SECONDARY GHAT RECEPTION CONTROL",
                "action": "Hold uphill traffic, detain banker locomotives",
                "ackStatus": "ACKNOWLEDGED",
            },
            "upstreamStation": {
                "stationName": "Kadagaravalli",
                "stationCode": "KGV",
                "division": "Mysuru Division (SWR)",
                "role": "UPSTREAM BLOCK STATION (KM 227)",
                "action": "Set Starter Signal to Red, divert Train 16585 to Loop Line",
                "ackStatus": "ACKNOWLEDGED",
            },
            "downstreamStation": {
                "stationName": "Yedakumari",
                "stationCode": "YDK",
                "division": "Mysuru Division (SWR)",
                "role": "DOWNSTREAM CABIN & INCIDENT STATION (KM 239.5)",
                "action": "Arm Catch Siding CS-YDK-01, dispatch Gang No. 8 Trackmen",
                "ackStatus": "ACKNOWLEDGED",
            },
        },
        "step_5_ohe_status": {
            "title": "5. ⚡ TRACTION & OHE STATUS",
            "oheCondition": "AVAILABLE (25.1 kV AC at Yedakumari SP)",
            "tractionPowerAvailable": True,
            "pantographClearance": "NORMAL",
            "decisionRecommendation": "Keep 25kV OHE energized to power passenger air-conditioning and auxiliaries on Train 16585 while stationary.",
        },
        "step_6_response_resources": {
            "title": "6. 🚒 RESPONSE RESOURCE DISPATCH",
            "resources": [
                {
                    "name": "ART (Accident Relief Train) + Hydraulic Re-railing Unit",
                    "base": "Sakleshpur Yard",
                    "etaMin": 35,
                    "status": "DISPATCHED",
                },
                {
                    "name": "P-Way Heavy Clearance Gang (20 Trackmen + Hydraulic Rock Splitters)",
                    "base": "Yedakumari Gang Hut #8",
                    "etaMin": 14,
                    "status": "EN_ROUTE_ON_MOTOR_TROLLEY",
                },
                {
                    "name": "108 Ambulance + Paramedic Team",
                    "base": "Sakleshpur Taluk Hospital",
                    "etaMin": 42,
                    "status": "STANDBY_AT_DONIGAL_ROAD_APPROACH",
                },
            ]
        },
        "step_7_cascading_impact": {
            "title": "7. 🔄 CASCADING NETWORK PREDICTION",
            "primaryImpact": "Block section Kadagaravalli–Yedakumari closed (Downtime est: 95 mins)",
            "secondaryImpact": "4 express trains regulated at SKLR, SBHR, HAS; 2 goods rakes halted at Hassan",
            "tertiaryImpact": "Connecting passenger transfers delayed at Mangaluru Central & Bengaluru City (Est. total passenger delay: 3,420 min)",
            "aiSavings": "RailOpt AI prevents dangerous emergency brake application on 1 in 50 gradient and eliminates secondary derailment risk."
        },
        "step_8_recovery_plan": {
            "title": "8. 📋 RECOVERY & NORMALIZATION PLAN",
            "clearingTimeline": "Estimated line clearance by 01:15 IST",
            "phases": [
                "Phase 1: Gang No. 8 removes rock debris & checks gauge with track gauge-cum-level",
                "Phase 2: Light Locomotive trial run at 10 km/h over KM 74/2",
                "Phase 3: Pilot Train 16585 cleared at 15 km/h with Caution Order",
                "Phase 4: Resume normal Working Time Table schedule",
            ]
        }
    }
    _ghat_state["drill_data"] = drill_output
    return drill_output


def reset_ghat_state() -> Dict[str, Any]:
    _ghat_state["drill_active"] = False
    _ghat_state["drill_data"] = None
    _ghat_state["geological"]["rockfallAcousticSensorAlert"] = False
    _ghat_state["weather"]["currentRainfallMmHr"] = 12.0
    _ghat_state["weather"]["cumulativeRainfall24hMm"] = 68.0
    return compute_ghat_risk_score()
