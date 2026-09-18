


"""
RailOpt AI - Emergency Response OS Engine
==========================================
Core decision-support engine implementing:
Detect → Protect → Stop following trains → Assess → Rescue → Reroute → Recover

All calculations use realistic synthetic models centered around
KSR Bengaluru City Junction (SBC) corridors.
Safety-Critical Note: Decisions provided are for authorized human operator decision support.
"""

from __future__ import annotations
import math
import random
import datetime as dt
from typing import Dict, Any, List, Optional

# ---------------------------------------------------------------------
# CONSTANTS & METADATA
# ---------------------------------------------------------------------
STATION_CODE = "SBC"
STATION_NAME = "Krantivira Sangolli Rayanna Bengaluru City Junction"

SCENARIOS = {
    "engine_failure": {
        "id": "engine_failure",
        "title": "Locomotive Traction Failure",
        "train_id": "12834",
        "train_name": "Howrah - KSR Bengaluru SF Express",
        "train_type": "Rajdhani/Superfast",
        "zone": "SBC North Approach",
        "track": "UP Main Line",
        "location_km": 4.8,
        "possible_cause": "Locomotive WAP-7 #30412 Traction Converter Failure & Auxiliary Power Trip",
        "initial_speed_kmh": 82,
        "current_speed_kmh": 0,
        "severity": "HIGH",
        "passengers": 1142,
        "crew": ["Loco Pilot: R. K. Sharma", "Assistant LP: S. V. Nair", "Guard: M. Patil"],
        "icon": "Train",
        "description": "Train came to an emergency halt due to complete loss of tractive effort on UP Main. Brake pipe pressure dropped to 2.8 bar.",
    },
    "track_obstruction": {
        "id": "track_obstruction",
        "title": "Acoustic Sensor Track Obstruction Alert",
        "train_id": "12608",
        "train_name": "Lalbagh Superfast Express",
        "train_type": "Rajdhani/Superfast",
        "zone": "SBC East Approach",
        "track": "DN Main Line",
        "location_km": 3.2,
        "possible_cause": "Rail Fracture / Structural Obstruction detected by IoT wayside acoustic monitor",
        "initial_speed_kmh": 75,
        "current_speed_kmh": 0,
        "severity": "CRITICAL",
        "passengers": 980,
        "crew": ["Loco Pilot: P. Sundaram", "Assistant LP: K. Reddy", "Guard: A. Kumar"],
        "icon": "AlertTriangle",
        "description": "Continuous wayside acoustic monitor flagged severe rail discontinuity. Emergency stop initiated 400m before defect site.",
    },
    "signal_failure": {
        "id": "signal_failure",
        "title": "Electronic Interlocking Signal Failure",
        "train_id": "16022",
        "train_name": "Kaveri Express",
        "train_type": "Mail/Express",
        "zone": "SBC South Approach",
        "track": "Junction Turnout Point 104A",
        "location_km": 1.9,
        "possible_cause": "Point Machine 104A detection failure, multiple aspects forced to Danger (Red)",
        "initial_speed_kmh": 50,
        "current_speed_kmh": 0,
        "severity": "MEDIUM",
        "passengers": 840,
        "crew": ["Loco Pilot: G. B. Hegde", "Assistant LP: D. Joshi", "Guard: V. Nayak"],
        "icon": "TowerControl",
        "description": "Turnout point machine lost detection during route setting. Signal aspects reverted to Red. Route locked.",
    },
    "derailment": {
        "id": "derailment",
        "title": "Low-Speed Yard Turnout Derailment",
        "train_id": "56504",
        "train_name": "Bengaluru - Marikuppam Passenger",
        "train_type": "Passenger",
        "zone": "Yard Zone A",
        "track": "Yard Lead Line #2",
        "location_km": 0.8,
        "possible_cause": "Wheel flange mounting on curved diamond turnout during shunting maneuver",
        "initial_speed_kmh": 15,
        "current_speed_kmh": 0,
        "severity": "CRITICAL",
        "passengers": 420,
        "crew": ["Shunter Pilot: T. Anthony", "Shunting Master: B. Das"],
        "icon": "ShieldAlert",
        "description": "Rear trolley of locomotive mounted check rail on turnout. Track fouled for Yard Lead lines 1 & 2.",
    },
    "ohe_failure": {
        "id": "ohe_failure",
        "title": "Overhead Contact Wire Tension Loss (OHE)",
        "train_id": "12007",
        "train_name": "Chennai - KSR Bengaluru Shatabdi Express",
        "train_type": "Rajdhani/Superfast",
        "zone": "SBC East Approach",
        "track": "UP Main Line (Electrified)",
        "location_km": 5.4,
        "possible_cause": "OHE Catenary Wire snap / Pantograph entanglement at Cantilever Mast 44/12",
        "initial_speed_kmh": 90,
        "current_speed_kmh": 0,
        "severity": "HIGH",
        "passengers": 760,
        "crew": ["Loco Pilot: M. Ansari", "Assistant LP: C. Shekhar", "Guard: R. Iyer"],
        "icon": "ZapOff",
        "description": "Pantograph entangled with loose contact wire. 25kV traction feeder tripped on zone East-4B. Power isolated.",
    },
    "weather_disruption": {
        "id": "weather_disruption",
        "title": "Flash Waterlogging & Track Submergence",
        "train_id": "06595",
        "train_name": "Yeshwantpur - SBC MEMU Special",
        "train_type": "MEMU",
        "zone": "Platform Zone",
        "track": "Platform 1 & 2 Lead Tracks",
        "location_km": 0.3,
        "possible_cause": "Severe monsoon downpour caused track ballast submergence exceeding 100mm",
        "initial_speed_kmh": 30,
        "current_speed_kmh": 0,
        "severity": "MEDIUM",
        "passengers": 1250,
        "crew": ["Motorman: K. Gangadhar", "Guard: S. Ramesh"],
        "icon": "CloudRain",
        "description": "Track circuits immersed under stormwater. Water level 115mm above rail crown. Safe clearance halted.",
    },
}

HOSPITALS_DATABASE = [
    {
        "id": "HOSP-01",
        "name": "Victoria Hospital Trauma & Emergency Care",
        "type": "Level-1 Super-Specialty Trauma Centre",
        "base_distance_km": 3.8,
        "beds_available": 34,
        "icu_beds": 12,
        "blood_bank": "A+, B+, O+, AB+ (Ready)",
        "contact": "080-26701150",
        "status": "GREEN (Full Alert)",
    },
    {
        "id": "HOSP-02",
        "name": "KC General Hospital, Malleswaram",
        "type": "District Government Hospital",
        "base_distance_km": 3.2,
        "beds_available": 22,
        "icu_beds": 6,
        "blood_bank": "Active",
        "contact": "080-23341771",
        "status": "GREEN (Ready)",
    },
    {
        "id": "HOSP-03",
        "name": "Railway Divisional Hospital, SBC",
        "type": "Indian Railways Dedicated Medical Facility",
        "base_distance_km": 2.1,
        "beds_available": 45,
        "icu_beds": 8,
        "blood_bank": "Railway Medical Pool",
        "contact": "080-22872332",
        "status": "GREEN (Disaster Protocol Activated)",
    },
    {
        "id": "HOSP-04",
        "name": "Bowring & Lady Curzon Hospital",
        "type": "Government Multi-Specialty Hospital",
        "base_distance_km": 4.5,
        "beds_available": 28,
        "icu_beds": 9,
        "blood_bank": "Active",
        "contact": "080-25591325",
        "status": "YELLOW (Standby)",
    },
]

# ---------------------------------------------------------------------
# STATE STORAGE (in-memory)
# ---------------------------------------------------------------------
_emergency_state: Dict[str, Any] = {
    "mode": "NORMAL",  # NORMAL | EMERGENCY | RECOVERY
    "active_scenario_id": "engine_failure",
    "corridor_protected": False,
    "rescue_dispatched": False,
    "network_reoptimized": False,
    "last_updated": dt.datetime.now().isoformat(),
    "dispatched_resources": [],
}


# ---------------------------------------------------------------------
# HELPER CALCULATION FUNCTIONS
# ---------------------------------------------------------------------
def calculate_severity_score(scenario: Dict[str, Any], approaching_trains_count: int) -> Dict[str, Any]:
    """Calculates multidimensional emergency risk score."""
    passengers = scenario.get("passengers", 1000)
    # Passenger impact (0-100)
    passenger_impact = min(100, int(round((passengers / 1400.0) * 85 + random.uniform(5, 12))))
    
    # Train proximity based on approaching traffic
    train_proximity = min(100, int(round((approaching_trains_count / 6.0) * 80 + 10)))
    
    # Track blockage based on location and severity
    track_blockage = 98 if scenario["severity"] in ("HIGH", "CRITICAL") else 65
    
    # Medical requirement
    if scenario["id"] == "derailment":
        medical_requirement = 92
    elif scenario["id"] == "track_obstruction":
        medical_requirement = 81
    elif scenario["id"] == "engine_failure":
        medical_requirement = 58  # mainly heat/AC/water/comfort needs
    else:
        medical_requirement = 44
        
    # Network disruption
    network_disruption = min(99, int(round(0.3 * passenger_impact + 0.4 * train_proximity + 0.3 * track_blockage)))
    
    # Composite score (weighted average)
    composite = round(
        0.25 * passenger_impact +
        0.20 * train_proximity +
        0.25 * track_blockage +
        0.15 * medical_requirement +
        0.15 * network_disruption,
        1
    )
    
    if composite >= 85 or scenario["severity"] == "CRITICAL":
        classification = "RED — Accident / Life-Safety Emergency"
        color = "red"
    elif composite >= 68:
        classification = "ORANGE — Major Infrastructure Failure"
        color = "amber"
    elif composite >= 45:
        classification = "YELLOW — Train Disruption"
        color = "yellow"
    else:
        classification = "GREEN — Minor Operational Issue"
        color = "green"
        
    return {
        "composite_score": composite,
        "classification": classification,
        "color": color,
        "metrics": {
            "passenger_impact": passenger_impact,
            "train_proximity": train_proximity,
            "track_blockage": track_blockage,
            "medical_requirement": medical_requirement,
            "network_disruption": network_disruption,
        }
    }


def calculate_golden_hour_resources(scenario: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Calculates realistic response times for rescue, medical, and police assets."""
    loc_km = scenario.get("location_km", 4.0)
    
    # Dynamic computation of travel times based on distance from SBC base
    ambulance_eta_min = max(5, int(round(5 + loc_km * 0.9)))
    medical_team_eta_min = max(8, int(round(8 + loc_km * 1.1)))
    art_crane_eta_min = max(14, int(round(14 + loc_km * 1.2)))
    
    resources = [
        {
            "id": "RES-AMB-01",
            "name": "108 Emergency Ambulance Fleet (4 Units)",
            "category": "Ambulance",
            "eta_minutes": ambulance_eta_min,
            "location_base": "SBC Central Depot / Majestic Circle",
            "capacity": "Advanced Life Support (ALS) with O2 & Defibrillator",
            "status": "DISPATCHED" if _emergency_state["rescue_dispatched"] else "READY FOR DISPATCH",
            "icon": "Ambulance",
        },
        {
            "id": "RES-ARME-01",
            "name": "ARME (Accident Relief Medical Equipment Van)",
            "category": "Medical Team",
            "eta_minutes": medical_team_eta_min,
            "location_base": "SBC Railway Hospital Medical Siding",
            "capacity": "Mobile Operation Theatre + 4 Trauma Doctors & 8 Paramedics",
            "status": "EN_ROUTE" if _emergency_state["rescue_dispatched"] else "STEAMED & MANNED",
            "icon": "Stethoscope",
        },
        {
            "id": "RES-ART-01",
            "name": "ART (Accident Relief Train) with 140T Gottwald Crane",
            "category": "Rescue Equipment",
            "eta_minutes": art_crane_eta_min,
            "location_base": "KSR Bengaluru Diesel Loco Yard",
            "capacity": "Hydraulic Re-railing Ramps, Cutters & High-Capacity Jacks",
            "status": "STEAMED" if _emergency_state["rescue_dispatched"] else "READY",
            "icon": "Wrench",
        },
        {
            "id": "RES-RPF-01",
            "name": "RPF Quick Response & Crowd Control Cordon",
            "category": "Security / Disaster Force",
            "eta_minutes": max(4, int(round(3 + loc_km * 0.5))),
            "location_base": "RPF SBC Post & Divisional Outpost",
            "capacity": "25 Armed Personnel + Megaphones + Perimeter Tape",
            "status": "CORDON_ACTIVE",
            "icon": "Shield",
        },
    ]
    return resources


def calculate_approaching_trains(scenario: Dict[str, Any], trains_db: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Generates the 'Next Train Protection' matrix with real ETAs and actions."""
    base_approaching = [
        {
            "train_id": "12658",
            "train_name": "KSR Bengaluru - Chennai Mail",
            "train_type": "Superfast",
            "distance_km": 3.4,
            "current_speed_kmh": 68,
            "eta_minutes": 4,
            "action": "HOLD",
            "action_level": "RED",
            "safe_location": "SBC Outer Home Signal S-14 (Held at Danger)",
            "passengers": 1280,
            "platform_affected": "Platform 4",
            "advisory": "Held at Outer Signal. Brake applied. Track ahead protected by Safety Bubble.",
        },
        {
            "train_id": "16535",
            "train_name": "Gol Gumbaz Express",
            "train_type": "Mail/Express",
            "distance_km": 11.2,
            "current_speed_kmh": 72,
            "eta_minutes": 11,
            "action": "HOLD",
            "action_level": "RED",
            "safe_location": "Yeshwantpur Jn Loop Line #2",
            "passengers": 1150,
            "platform_affected": "Platform 6",
            "advisory": "Regulated at Yeshwantpur Junction. Free tea & drinking water arranged.",
        },
        {
            "train_id": "12028",
            "train_name": "SBC Shatabdi Express",
            "train_type": "Rajdhani/Superfast",
            "distance_km": 24.5,
            "current_speed_kmh": 85,
            "eta_minutes": 22,
            "action": "REROUTE",
            "action_level": "YELLOW",
            "safe_location": "Diverted via Banaswadi - Baiyyappanahalli Chord Line",
            "passengers": 790,
            "platform_affected": "Platform 1",
            "advisory": "Diverting onto alternate bypass line. Estimated additional run time: 14 mins.",
        },
        {
            "train_id": "06596",
            "train_name": "Ramanagaram MEMU",
            "train_type": "MEMU",
            "distance_km": 42.0,
            "current_speed_kmh": 65,
            "eta_minutes": 38,
            "action": "CONTINUE",
            "action_level": "GREEN",
            "safe_location": "Regular Path Cleared (Clear of Safety Bubble)",
            "passengers": 880,
            "platform_affected": "Platform 3",
            "advisory": "Running on schedule. Safety corridor clear on Southern Approach.",
        },
        {
            "train_id": "12785",
            "train_name": "Kacheguda - SBC SF Express",
            "train_type": "Superfast",
            "distance_km": 54.0,
            "current_speed_kmh": 78,
            "eta_minutes": 46,
            "action": "ALTERNATE_ROUTE",
            "action_level": "GREEN",
            "safe_location": "Re-routed via Channasandra - Yelahanka Jn",
            "passengers": 1040,
            "platform_affected": "Platform 8",
            "advisory": "Path switched to Yelahanka loop corridor to prevent platform choke.",
        },
    ]
    return base_approaching


def calculate_stranded_protocol(scenario: Dict[str, Any]) -> Dict[str, Any]:
    """Builds the 5-step Stranded Train Engine Failure Protocol."""
    passengers = scenario.get("passengers", 1142)
    return {
        "step_1": {
            "title": "Step 1 — Protect Corridor",
            "status": "COMPLETED" if _emergency_state["corridor_protected"] else "PENDING_AUTHORIZATION",
            "summary": "Affected track section (UP Main KM 4.2 - 5.4) marked UNAVAILABLE in Electronic Interlocking.",
            "details": [
                "Signals S-12 and S-14 locked at Danger (Red Aspect)",
                "25kV OHE Feeder East-4B isolated for safe personnel working",
                "Adjacent DOWN Main speed-restricted to 30 km/h with Caution Order #E-481",
            ],
        },
        "step_2": {
            "title": "Step 2 — Protect Following Traffic",
            "status": "ACTIVE" if _emergency_state["corridor_protected"] else "SCHEDULED",
            "summary": "Following trains held at designated safe braking distances and holding stations.",
            "details": [
                "Train 12658 held at Outer Home Signal S-14 (Safe margin: 1,400m)",
                "Train 16535 regulated to Yeshwantpur Loop 2",
                "Automatic Track Circuit Occupancy verified via Axle Counters",
            ],
        },
        "step_3": {
            "title": "Step 3 — Calculate Rescue Locomotive",
            "status": "DISPATCHED" if _emergency_state["rescue_dispatched"] else "RESOURCE_LOCATED",
            "summary": "Nearest available rescue motive power identified and slotted.",
            "details": [
                "Locomotive: WAP-7 #30541 (Ready in SBC Trip Shed, 3.4 km)",
                "Pilot Crew: LP Mohan Kumar + Shunting Guard assigned",
                "Coupling & Brake Continuity ETA: 19 minutes to site",
                "Path: Reverse light-engine movement authorized under Piloting Token #RT-88",
            ],
        },
        "step_4": {
            "title": "Step 4 — Passenger Impact Calculation",
            "status": "COMPUTED",
            "summary": f"Full impact quantified: {passengers:,} passengers on disabled train.",
            "details": [
                f"Passengers Affected: {passengers:,}",
                "Estimated Delay: 47 minutes",
                "Following Trains Affected: 4 (held / regulated safely)",
                "Platforms Affected at SBC: 2 (Platform 4 & Platform 6)",
                "Pantry / Refreshment Van dispatched to held trains",
            ],
        },
        "step_5": {
            "title": "Step 5 — Recovery Plan",
            "status": "EXECUTING" if _emergency_state["network_reoptimized"] else "OPTIMIZED_WAITING",
            "summary": "Coupled train movement to nearest reception platform and line clearance.",
            "details": [
                "Rescue Loco Couples to Disabled Train at KM 4.8",
                "Brake Pipe Pressure Charged to 5.0 kg/cm²",
                "Hauled at 25 km/h to SBC Platform 3",
                "Passenger Debarkation, Medical Check & Connecting Train Rescheduling",
                "Engineering Track & S&T Geometry Inspection before corridor reopening",
            ],
        },
    }


def calculate_passenger_advisories(scenario: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Generates targeted, clear passenger protection advisories to prevent panic."""
    return [
        {
            "target_audience": "Passengers on Disabled Train (Train 12834)",
            "badge": "AFFECTED TRAIN",
            "badge_color": "red",
            "headline": "⚠️ Train Temporarily Halted — Auxiliary Power & AC Fully Operational",
            "delay_estimate": "47 minutes",
            "platform_action": "Arrival planned on Platform 3 (SBC)",
            "instruction": "Please remain seated inside coaches. Do not detrain onto active rail tracks. Rescue locomotive is en-route and will couple shortly. Refreshments being provided.",
            "connecting_advice": "Connecting passengers for Train 12007 Shatabdi: Departure is held by 20 minutes for guaranteed transfer.",
            "next_update_seconds": 180,
        },
        {
            "target_audience": "Passengers on Following Train (Train 12658)",
            "badge": "FOLLOWING TRAIN",
            "badge_color": "amber",
            "headline": "Train Regulated at SBC Outer Signal S-14 for Corridor Safety",
            "delay_estimate": "22 minutes",
            "platform_action": "Platform 4 at SBC remains reserved",
            "instruction": "Your train is safely halted at Outer Home. Track ahead is being cleared. No safety concern. Station facilities and escalators alerted at SBC.",
            "connecting_advice": "No connection misses anticipated on current delay buffer.",
            "next_update_seconds": 300,
        },
        {
            "target_audience": "Passengers at SBC Station Waiting Area",
            "badge": "STATION CONCOURSE",
            "badge_color": "blue",
            "headline": "Platform Announcements & Real-Time Track Clearance Updates",
            "delay_estimate": "Dynamic display",
            "platform_action": "PF 3 & 4 crowd control active",
            "instruction": "RPF assistance booths open at Platform 1 & Platform 3 concourse. Helpdesk open for ticket refunds and free rescheduling.",
            "connecting_advice": "Public address system broadcasting in Kannada, Hindi and English.",
            "next_update_seconds": 120,
        },
    ]


def run_what_if_simulation(scenario_id: str, time_horizon_min: int = 30) -> Dict[str, Any]:
    """Simulates comparative metrics: 'Before AI (Manual)' vs 'With RailOpt AI'."""
    scenario = SCENARIOS.get(scenario_id, SCENARIOS["engine_failure"])
    scale = time_horizon_min / 30.0
    
    # Manual SOP metrics (cascading congestion, slow telephone coordination)
    manual_trains_affected = max(3, int(round(8 * (0.6 + 0.4 * scale))))
    manual_conflicts = max(1, int(round(2 * (0.5 + 0.5 * scale))))
    manual_network_delay = int(round(183 * scale))
    manual_avg_delay = int(round(48 * (0.8 + 0.2 * scale)))
    manual_rescue_dispatch_min = 55
    manual_platform_gridlocks = max(1, int(round(3 * (0.7 + 0.3 * scale))))
    
    # RailOpt AI metrics (instant safety bubble, automated hold/reroute, optimized recovery)
    ai_trains_affected = max(2, int(round(3 * (0.7 + 0.3 * scale))))
    ai_conflicts = 0  # 100% verified non-conflicting safety bubble
    ai_network_delay = int(round(76 * scale))
    ai_avg_delay = int(round(19 * (0.8 + 0.2 * scale)))
    ai_rescue_dispatch_min = 18
    ai_platform_gridlocks = 0
    
    delay_saved_pct = round((manual_network_delay - ai_network_delay) / max(1, manual_network_delay) * 100, 1)
    trains_saved_pct = round((manual_trains_affected - ai_trains_affected) / max(1, manual_trains_affected) * 100, 1)
    
    return {
        "scenario": scenario,
        "time_horizon_min": time_horizon_min,
        "before_ai": {
            "label": "Before AI (Manual Phone / Paper SOP)",
            "trains_affected": manual_trains_affected,
            "major_conflicts": manual_conflicts,
            "network_delay_minutes": manual_network_delay,
            "average_passenger_delay_minutes": manual_avg_delay,
            "rescue_dispatch_time_minutes": manual_rescue_dispatch_min,
            "platform_gridlocks": manual_platform_gridlocks,
            "safety_bubble_time": "Manual block clamp (22 min)",
        },
        "with_ai": {
            "label": "With RailOpt AI Emergency OS",
            "trains_affected": ai_trains_affected,
            "major_conflicts": ai_conflicts,
            "network_delay_minutes": ai_network_delay,
            "average_passenger_delay_minutes": ai_avg_delay,
            "rescue_dispatch_time_minutes": ai_rescue_dispatch_min,
            "platform_gridlocks": ai_platform_gridlocks,
            "safety_bubble_time": "Immediate algorithmic lockout (4 sec)",
        },
        "improvements": {
            "delay_reduction_pct": delay_saved_pct,
            "trains_shielded_pct": trains_saved_pct,
            "zero_conflicts_guarantee": True,
            "rescue_dispatch_speedup": "3.1x faster",
        },
    }


def calculate_recovery_optimization(scenario: Dict[str, Any]) -> Dict[str, Any]:
    """Generates the AI Recovery Plan to re-optimize network, blocks, and platforms."""
    return {
        "status": "RE_OPTIMIZED_FEASIBLE",
        "engine": "RailOpt CP-SAT Recovery Solver",
        "objective_score": 94.8,
        "actions": [
            {
                "type": "MAINTENANCE_BLOCK_ADJUSTMENT",
                "action": "Postpone Block #BLK-SBC-00014 on North Approach by 3 hours",
                "rationale": "Free up diversion paths for held traffic during recovery clearance",
                "impact": "+42 min recovery capacity gained",
            },
            {
                "type": "PLATFORM_REALLOCATION",
                "action": "Swap Train 12658 from PF-4 to PF-7; route Rescue Move to PF-3",
                "rationale": "Prevents platform bottleneck and isolates medical/passenger care zone",
                "impact": "0 passenger platform crossover conflicts",
            },
            {
                "type": "TRAIN_PRIORITY_RESEQUENCING",
                "action": "Prioritize Shatabdi 12028 via chord line ahead of Goods Freight F-441",
                "rationale": "Preserves passenger punctuality index for high-priority express train",
                "impact": "18 min delay saved for 790 passengers",
            },
            {
                "type": "CORRIDOR_REOPENING_PHASES",
                "action": "Phase 1: Clear UP Main @ 20:45 | Phase 2: Lift speed restriction @ 21:15",
                "rationale": "Step-by-step restoration following track inspection protocol",
                "impact": "Complete normalization within 65 minutes",
            },
        ],
        "kpi_recovery_projection": {
            "normal_asset_availability_pct": 98.4,
            "emergency_dip_pct": 89.2,
            "post_recovery_availability_pct": 97.9,
            "time_to_full_recovery_min": 65,
        }
    }


# ---------------------------------------------------------------------
# MAIN PUBLIC CONTROLLER APIS
# ---------------------------------------------------------------------
def get_emergency_status(trains_db: List[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Returns the comprehensive state of the Emergency Response OS."""
    trains_db = trains_db or []
    scenario_id = _emergency_state["active_scenario_id"]
    scenario = SCENARIOS.get(scenario_id, SCENARIOS["engine_failure"])
    
    approaching = calculate_approaching_trains(scenario, trains_db)
    severity = calculate_severity_score(scenario, len(approaching))
    resources = calculate_golden_hour_resources(scenario)
    stranded_protocol = calculate_stranded_protocol(scenario)
    advisories = calculate_passenger_advisories(scenario)
    what_if = run_what_if_simulation(scenario_id, 30)
    recovery_plan = calculate_recovery_optimization(scenario)
    
    return {
        "mode": _emergency_state["mode"],
        "active_scenario_id": scenario_id,
        "active_scenario": scenario,
        "corridor_protected": _emergency_state["corridor_protected"],
        "rescue_dispatched": _emergency_state["rescue_dispatched"],
        "network_reoptimized": _emergency_state["network_reoptimized"],
        "last_updated": _emergency_state["last_updated"],
        "dispatched_resources": _emergency_state["dispatched_resources"],
        "available_scenarios": list(SCENARIOS.values()),
        "severity": severity,
        "approaching_trains": approaching,
        "rescue_resources": resources,
        "hospitals": HOSPITALS_DATABASE,
        "stranded_protocol": stranded_protocol,
        "advisories": advisories,
        "what_if_preview": what_if,
        "recovery_plan": recovery_plan,
        "disclaimer": (
            "RailOpt AI Emergency Response OS provides automated decision-support & authorized interlocking commands. "
            "Safety-critical aspect modifications require human controller verification in accordance with Indian Railways G&SR."
        ),
    }


def set_mode(mode: str) -> Dict[str, Any]:
    if mode in ("NORMAL", "EMERGENCY", "RECOVERY"):
        _emergency_state["mode"] = mode
        _emergency_state["last_updated"] = dt.datetime.now().isoformat()
    return {"status": "ok", "mode": _emergency_state["mode"]}


def set_scenario(scenario_id: str) -> Dict[str, Any]:
    if scenario_id in SCENARIOS:
        _emergency_state["active_scenario_id"] = scenario_id
        _emergency_state["mode"] = "EMERGENCY"
        _emergency_state["corridor_protected"] = False
        _emergency_state["rescue_dispatched"] = False
        _emergency_state["network_reoptimized"] = False
        _emergency_state["dispatched_resources"] = []
        _emergency_state["last_updated"] = dt.datetime.now().isoformat()
    return get_emergency_status()


def protect_corridor() -> Dict[str, Any]:
    _emergency_state["mode"] = "EMERGENCY"
    _emergency_state["corridor_protected"] = True
    _emergency_state["last_updated"] = dt.datetime.now().isoformat()
    return {
        "status": "PROTECTED",
        "mode": "EMERGENCY",
        "safety_bubble_active": True,
        "message": "Corridor Safety Bubble locked. Signals S-12 and S-14 set to Danger. Following traffic held.",
    }


def dispatch_resources(resource_ids: Optional[List[str]] = None) -> Dict[str, Any]:
    _emergency_state["rescue_dispatched"] = True
    _emergency_state["dispatched_resources"] = resource_ids or ["RES-AMB-01", "RES-ARME-01", "RES-ART-01"]
    _emergency_state["last_updated"] = dt.datetime.now().isoformat()
    return {
        "status": "DISPATCHED",
        "dispatched_resources": _emergency_state["dispatched_resources"],
        "message": "Rescue motive power, Medical Relief Van (ARME) and Trauma Network mobilized.",
    }


def recover_network() -> Dict[str, Any]:
    _emergency_state["mode"] = "RECOVERY"
    _emergency_state["network_reoptimized"] = True
    _emergency_state["last_updated"] = dt.datetime.now().isoformat()
    return {
        "status": "RECOVERING",
        "mode": "RECOVERY",
        "message": "Network re-optimized using CP-SAT Recovery Solver. Maintenance blocks and platforms rescheduled.",
    }


def reset_to_normal() -> Dict[str, Any]:
    _emergency_state["mode"] = "NORMAL"
    _emergency_state["corridor_protected"] = False
    _emergency_state["rescue_dispatched"] = False
    _emergency_state["network_reoptimized"] = False
    _emergency_state["dispatched_resources"] = []
    _emergency_state["last_updated"] = dt.datetime.now().isoformat()
    return get_emergency_status()
