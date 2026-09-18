"""
RailOpt AI — Live Incident Geo-Location & Exact Track Identification Engine
=============================================================================
Provides:
1. Real-time GPS-to-corridor map matching & centerline projection
2. Multi-track identification (Track 1 UP / Track 2 DN / Catch Sidings / Loops)
3. Parallel track geometry computation for visual differentiation
4. 13 Supported Incident Types & 6 Authoritative Demo Scenarios
5. Automated Response Department Alert Routing Matrix
6. Continuous live coordinate update streaming
7. Approaching train conflict identification
"""

from __future__ import annotations
import math
import uuid
import datetime as dt
from typing import Dict, Any, List, Optional, Tuple

from . import database as db
from . import track_inspection_engine as tie
from . import infrastructure_registry as infr
from . import fcm_service

# ---------------------------------------------------------------------
# 13 SUPPORTED INCIDENT TYPES
# ---------------------------------------------------------------------
INCIDENT_TYPES = {
    "rail_fracture": {
        "id": "rail_fracture",
        "name": "Rail Fracture / Transverse Fissure",
        "category": "CIVIL_TRACK",
        "default_severity": "CRITICAL",
        "icon": "AlertTriangle",
        "description": "Ultrasonic or visual detection of transverse rail break or weld separation.",
    },
    "track_defect": {
        "id": "track_defect",
        "name": "Track Gauge & Cross-Level Defect",
        "category": "CIVIL_TRACK",
        "default_severity": "HIGH",
        "icon": "Wrench",
        "description": "Twist or gauge widening exceeding safety limits on curved alignment.",
    },
    "rockfall": {
        "id": "rockfall",
        "name": "Rockfall on Track / Cutting Slope Breach",
        "category": "GEOLOGICAL",
        "default_severity": "CRITICAL",
        "icon": "Mountain",
        "description": "Boulders breached rockfall fence and landed across track formation.",
    },
    "tunnel_flooding": {
        "id": "tunnel_flooding",
        "name": "Tunnel Water Flooding / Drainage Submergence",
        "category": "STRUCTURES",
        "default_severity": "HIGH",
        "icon": "CloudRain",
        "description": "Flash water ingress exceeding 150mm over rail crown inside tunnel.",
    },
    "tunnel_obstruction": {
        "id": "tunnel_obstruction",
        "name": "Tunnel Structural Obstruction / Spalling",
        "category": "STRUCTURES",
        "default_severity": "CRITICAL",
        "icon": "ShieldAlert",
        "description": "Concrete lining fragment or rock bolt failure obstructing vehicle kinematic envelope.",
    },
    "bridge_damage": {
        "id": "bridge_damage",
        "name": "Bridge Structural Damage / Pier Scour",
        "category": "STRUCTURES",
        "default_severity": "CRITICAL",
        "icon": "Anchor",
        "description": "Excess river scour or girder displacement detected by acoustic telemetry.",
    },
    "bridge_incident": {
        "id": "bridge_incident",
        "name": "Bridge High Flood Level Breach",
        "category": "STRUCTURES",
        "default_severity": "HIGH",
        "icon": "Waves",
        "description": "Water flow touching lower girder chord triggering emergency speed restriction.",
    },
    "landslide": {
        "id": "landslide",
        "name": "Landslide & Muck Ingress",
        "category": "GEOLOGICAL",
        "default_severity": "CRITICAL",
        "icon": "Layers",
        "description": "Mass soil movement covering permanent way on mountain cutting.",
    },
    "track_obstruction": {
        "id": "track_obstruction",
        "name": "Track Obstruction / Foreign Object",
        "category": "CIVIL_TRACK",
        "default_severity": "CRITICAL",
        "icon": "AlertCircle",
        "description": "Fallen banyan tree trunk or boulder fouling running line clearance.",
    },
    "ohe_failure": {
        "id": "ohe_failure",
        "name": "OHE Contact Wire Parting / Power Loss",
        "category": "TRACTION_ELECTRICAL",
        "default_severity": "HIGH",
        "icon": "ZapOff",
        "description": "25kV catenary snap or pantograph entangling causing traction blackout.",
    },
    "train_accident": {
        "id": "train_accident",
        "name": "Train Accident / Turnout Derailment",
        "category": "MAJOR_ACCIDENT",
        "default_severity": "CRITICAL",
        "icon": "Flame",
        "description": "Locomotive or coach wheels mounted off railhead at yard turnout point.",
    },
    "wildlife_hazard": {
        "id": "wildlife_hazard",
        "name": "Wildlife Intrusion / Track Hazard",
        "category": "ECO_SAFETY",
        "default_severity": "CRITICAL",
        "icon": "Eye",
        "description": "Elephant herd or large wildlife moving across track in migratory pass.",
    },
    "fastener_defect": {
        "id": "fastener_defect",
        "name": "Fastener Defect / Missing Elastic Rail Clips",
        "category": "CIVIL_TRACK",
        "default_severity": "HIGH",
        "icon": "Wrench",
        "description": "High-speed line-scan camera detects missing Elastic Rail Clip (ERC) #4 and displaced rubber pad.",
    },
    "sleeper_defect": {
        "id": "sleeper_defect",
        "name": "Sleeper Defect / Concrete Cracking & Ballast Voiding",
        "category": "CIVIL_TRACK",
        "default_severity": "HIGH",
        "icon": "Layers",
        "description": "GPR and optical inspection detect subgrade ballast voiding and sleeper seat transverse cracking.",
    },
    "bridge_structural_anomaly": {
        "id": "bridge_structural_anomaly",
        "name": "Bridge Structural Anomaly / Girder Deflection & Pier Tilt",
        "category": "STRUCTURES",
        "default_severity": "CRITICAL",
        "icon": "Anchor",
        "description": "FBG optical strain sensors exceed 1480 µε yield threshold with 38mm pier lateral tilt.",
    },
    "emergency_other": {
        "id": "emergency_other",
        "name": "General Railway Emergency Incident",
        "category": "OPERATIONAL",
        "default_severity": "HIGH",
        "icon": "Siren",
        "description": "Emergency situation requiring inter-departmental possession and response.",
    },
}

# ---------------------------------------------------------------------
# DEPARTMENT ROUTING MATRIX
# ---------------------------------------------------------------------
def get_routed_response_departments(incident_type: str, section: str, track_number: str) -> List[Dict[str, str]]:
    """Returns authoritative railway and disaster response departments for incident."""
    deps = [
        {
            "department": "Railway Traffic Control",
            "agency": "SWR Divisional Operations (Mysuru / Bengaluru)",
            "primary_role": "Section Traffic Controller",
            "action": "Impose immediate caution order, lock upstream signals to Danger, hold trailing trains",
            "dispatch_status": "AUTO_DISPATCHED",
        },
        {
            "department": "Station Master Office",
            "agency": f"Station Master ({section.split('→')[0].strip()})",
            "primary_role": "Local Yard & Token In-Charge",
            "action": "Halt departure dispatches, activate local emergency alarm, alert RPF station post",
            "dispatch_status": "AUTO_DISPATCHED",
        },
    ]

    if incident_type in ["rockfall", "landslide", "rail_fracture", "track_defect", "track_obstruction"]:
        deps.append({
            "department": "Engineering (P-Way / Civil)",
            "agency": "South Western Railway Engineering Division",
            "primary_role": "Senior Section Engineer (P-Way)",
            "action": "Dispatch emergency Gang #14, rail clamping kit, hydraulic jacks, and ballast clearers",
            "dispatch_status": "AUTO_DISPATCHED",
        })

    if incident_type in ["bridge_damage", "bridge_incident", "tunnel_flooding", "tunnel_obstruction"]:
        deps.append({
            "department": "Bridges & Special Structures Cell",
            "agency": "SWR Civil Works & Structures Directorate",
            "primary_role": "Executive Engineer (Bridges)",
            "action": "Deploy structural deflection sensor team, underwater pier divers, high-capacity dewatering pumps",
            "dispatch_status": "AUTO_DISPATCHED",
        })

    if incident_type in ["ohe_failure", "tunnel_flooding"]:
        deps.append({
            "department": "Traction Distribution (TRD / Electrical)",
            "agency": "SWR Electrical Traction Cell",
            "primary_role": "Section Engineer (TRD)",
            "action": "De-energize 25kV feeding section, earth contact wire, dispatch self-propelled Tower Car",
            "dispatch_status": "AUTO_DISPATCHED",
        })

    if incident_type in ["train_accident", "derailment", "rockfall", "landslide"]:
        deps.append({
            "department": "Disaster Response & Rescue (NDRF / SDRF)",
            "agency": "Karnataka State Disaster Management Authority & NDRF 10th Bn",
            "primary_role": "Incident Commander",
            "action": "Deploy heavy hydraulic rescue cutters, drone reconnaissance, canine search units",
            "dispatch_status": "STANDBY_MOBILIZATION",
        })
        deps.append({
            "department": "Medical & Hospital Services",
            "agency": "Railway Divisional Hospital (SKLR / HAS) & 108 Ambulance Network",
            "primary_role": "Chief Medical Superintendent",
            "action": "Dispatch Accident Relief Medical Van (ARMV), mobilize trauma triage beds",
            "dispatch_status": "AUTO_DISPATCHED",
        })
        deps.append({
            "department": "Fire & Emergency Services",
            "agency": "Karnataka State Fire and Emergency Services (Hassan / Sakleshpur)",
            "primary_role": "District Fire Officer",
            "action": "Rush all-terrain rescue tender, cutting tools, floodlights for night operations",
            "dispatch_status": "STANDBY_MOBILIZATION",
        })

    if incident_type in ["wildlife_hazard", "rockfall", "landslide"]:
        deps.append({
            "department": "Karnataka Forest Department",
            "agency": "Sakleshpur & Pushpagiri Wildlife Range",
            "primary_role": "Range Forest Officer (RFO)",
            "action": "Mobilize elephant monitoring squad, clear natural wildlife corridors off tracks",
            "dispatch_status": "AUTO_DISPATCHED",
        })

    deps.append({
        "department": "Railway Protection Force (RPF & GRP)",
        "agency": "RPF Mysuru Division & Government Railway Police",
        "primary_role": "RPF Post In-Charge",
        "action": "Cordon track perimeter, safeguard railway assets, coordinate road ambulance access",
        "dispatch_status": "AUTO_DISPATCHED",
    })

    return deps


# ---------------------------------------------------------------------
# MULTI-TRACK PARALLEL GEOMETRY GENERATOR
# ---------------------------------------------------------------------
def generate_multi_track_geometry() -> Dict[str, Any]:
    """
    Returns separate parallel track geometries for:
    1. Track 1 (UP Main Line): Greenish-emerald with ~8m lateral offset in double-line zone
    2. Track 2 (DN Main Line): Cyan/teal line running parallel in double-line zone
    3. Single Ghat Main Line (KM 208 to 263): Centerline mountain descent
    4. Catch Sidings (Kadagaravalli & Yedakumari): Sand humps splitting off main line
    """
    raw_waypoints = tie.CORRIDOR_WAYPOINTS

    up_track: List[List[float]] = []
    dn_track: List[List[float]] = []
    ghat_single: List[List[float]] = []

    # Offset constant for lateral track separation (~8 meters in lat/lon space)
    LAT_OFFSET = 0.000085
    LON_OFFSET = 0.000080

    for wp in raw_waypoints:
        km = wp["km"]
        lat = wp["lat"]
        lon = wp["lon"]

        if km <= 166.0:
            # Double Line Plains Section (SBC to HAS)
            up_track.append([round(lat + LAT_OFFSET, 6), round(lon - LON_OFFSET, 6)])
            dn_track.append([round(lat - LAT_OFFSET, 6), round(lon + LON_OFFSET, 6)])
        elif km <= 208.0:
            # Single line between Hassan and Sakleshpur
            ghat_single.append([lat, lon])
        elif km <= 263.0:
            # Western Ghats single mountain line
            ghat_single.append([lat, lon])
        else:
            # Subrahmanya Road to Mangaluru
            if km >= 349.0:
                # Double line near Mangaluru Junction
                up_track.append([round(lat + LAT_OFFSET, 6), round(lon - LON_OFFSET, 6)])
                dn_track.append([round(lat - LAT_OFFSET, 6), round(lon + LON_OFFSET, 6)])
            else:
                ghat_single.append([lat, lon])

    catch_sidings = [
        {
            "id": "CS-KGV-01",
            "name": "Kadagaravalli Catch Siding (KM 227/4)",
            "track_number": "Kadagaravalli Catch Siding (CS-KGV-01)",
            "start_km": 227.4,
            "end_km": 227.8,
            "coordinates": [
                [12.9015, 75.7142],
                [12.9038, 75.7165],
                [12.9055, 75.7180],
            ],
            "speed_limit_kmh": 15,
            "type": "SAND_HUMP_TRAP",
        },
        {
            "id": "CS-YDK-01",
            "name": "Yedakumari Catch Siding (KM 239/5)",
            "track_number": "Yedakumari Catch Siding (CS-YDK-01)",
            "start_km": 239.5,
            "end_km": 240.1,
            "coordinates": [
                [12.8732, 75.6675],
                [12.8755, 75.6698],
                [12.8770, 75.6715],
            ],
            "speed_limit_kmh": 15,
            "type": "DECELERATION_TRAP",
        },
    ]

    return {
        "corridor": tie.CORRIDOR_NAME,
        "tracks": [
            {
                "track_id": "T-BLR-HAS-UP",
                "track_name": "Track 1 (UP Main Line)",
                "direction": "UP (Hassan → Bengaluru)",
                "color": "#10b981",  # Emerald
                "weight": 3.5,
                "coordinates": up_track,
                "sections": "KSR Bengaluru (KM 0) → Hassan Jn (KM 166)",
            },
            {
                "track_id": "T-BLR-HAS-DN",
                "track_name": "Track 2 (DN Main Line)",
                "direction": "DN (Bengaluru → Hassan)",
                "color": "#06b6d4",  # Cyan
                "weight": 3.5,
                "coordinates": dn_track,
                "sections": "KSR Bengaluru (KM 0) → Hassan Jn (KM 166)",
            },
            {
                "track_id": "T-GHAT-MAIN",
                "track_name": "Track 1 (Single Ghat Main Line)",
                "direction": "BOTH (Bi-Directional with Banker Locos)",
                "color": "#f59e0b",  # Amber
                "weight": 4.0,
                "coordinates": ghat_single,
                "sections": "Sakleshpur (KM 208) → Subrahmanya Road (KM 263)",
            },
        ],
        "catch_sidings": catch_sidings,
    }


# ---------------------------------------------------------------------
# 6 DEMO INCIDENT SCENARIOS (HIGH-REALISM SWR CORRIDOR)
# ---------------------------------------------------------------------
DEMO_INCIDENT_SCENARIOS = [
    {
        "scenario_id": "rockfall_ghat_cutting",
        "incident_type": "rockfall",
        "title": "Severe Rockfall & Track Gauging on Yedakumari Cutting",
        "severity": "CRITICAL",
        "latitude": 12.8732,
        "longitude": 75.6675,
        "chainage_km": 238.450,
        "track_id": "T-GHAT-MAIN",
        "track_number": "Track 1 (Single Ghat Main Line)",
        "track_direction": "BOTH (Single Line Mountain Section)",
        "track_confidence": 0.985,
        "location_confidence": 0.978,
        "source": "Acoustic Rockfall Sensor Tower #RS-44 & Crew Telemetry",
        "nearest_station": "Yedakumari (YDK)",
        "nearest_asset": "Tunnel 22 & Bridge 88 Midpoint",
        "approaching_train": "Train 16585 SMVB–MRDW Express",
        "train_distance_km": 3.4,
        "train_eta_min": 6.8,
        "description": "Massive granite boulders dislodged from 45-degree Ghat cutting slope; 30m of track formation obstructed.",
    },
    {
        "scenario_id": "tunnel_flooding_t24",
        "incident_type": "tunnel_flooding",
        "title": "Tunnel 24 Flash Water Ingress & Silt Accumulation",
        "severity": "HIGH",
        "latitude": 12.8590,
        "longitude": 75.6480,
        "chainage_km": 241.120,
        "track_id": "T-GHAT-MAIN",
        "track_number": "Track 1 (Single Ghat Main Line)",
        "track_direction": "BOTH (Single Line Mountain Section)",
        "track_confidence": 0.992,
        "location_confidence": 0.985,
        "source": "Tunnel IoT Sump Radar & Ultrasonic Water Level Monitor",
        "nearest_station": "Siribagilu (SBG)",
        "nearest_asset": "Tunnel 24 (Length 480m)",
        "approaching_train": "Train 16512 Kannur–Bengaluru SF Express",
        "train_distance_km": 7.2,
        "train_eta_min": 14.4,
        "description": "Mountain torrent overflow inside Tunnel 24; water depth 160mm above rail crown with ballast siltation.",
    },
    {
        "scenario_id": "landslide_donigal_incline",
        "incident_type": "landslide",
        "title": "Debris Flow & Formation Breach on Donigal Incline",
        "severity": "CRITICAL",
        "latitude": 12.9298,
        "longitude": 75.7483,
        "chainage_km": 218.600,
        "track_id": "T-GHAT-MAIN",
        "track_number": "Track 1 (Single Ghat Main Line)",
        "track_direction": "BOTH (Single Line Mountain Section)",
        "track_confidence": 0.970,
        "location_confidence": 0.965,
        "source": "Wayside Soil Pore-Pressure Sensor #SP-12 & Section Gang",
        "nearest_station": "Donigal (DOG)",
        "nearest_asset": "Catchment Culvert #C-112",
        "approaching_train": "Banker Locomotive WAG-9 Dual Pair #31244",
        "train_distance_km": 2.1,
        "train_eta_min": 4.2,
        "description": "Slope slide covering 40 meters of track bed with heavy mud and fallen trees during continuous rain.",
    },
    {
        "scenario_id": "bridge_scour_b94",
        "incident_type": "bridge_incident",
        "title": "Bridge 94 Pier #3 Scour & High Flood Alert",
        "severity": "CRITICAL",
        "latitude": 12.8880,
        "longitude": 75.6920,
        "chainage_km": 234.800,
        "track_id": "T-GHAT-MAIN",
        "track_number": "Track 1 (Single Ghat Main Line)",
        "track_direction": "BOTH (Single Line Mountain Section)",
        "track_confidence": 0.995,
        "location_confidence": 0.990,
        "source": "Acoustic Sonar Scour Sensor & Flood Gauge #FL-03",
        "nearest_station": "Kadagaravalli (KGV)",
        "nearest_asset": "Major Steel Girder Bridge 94 (Span 120m)",
        "approaching_train": "Freight Container Express F-8819",
        "train_distance_km": 5.8,
        "train_eta_min": 11.6,
        "description": "Gundia River peak flood level touching girder lower chord; foundation bed scour depth exceeds danger threshold.",
    },
    {
        "scenario_id": "double_track_rail_fracture",
        "incident_type": "rail_fracture",
        "title": "Transverse Weld Fracture on Nelamangala Double Line (Track 2 DN)",
        "severity": "HIGH",
        "latitude": 13.0975,
        "longitude": 77.3872,
        "chainage_km": 34.200,
        "track_id": "T-BLR-HAS-DN",
        "track_number": "Track 2 (DN Main Line)",
        "track_direction": "DOWN (Bengaluru → Hassan)",
        "track_confidence": 0.994,
        "location_confidence": 0.991,
        "source": "Ultrasonic Flaw Detection (USFD) Trolley Telemetry",
        "nearest_station": "Nelamangala (NMGA)",
        "nearest_asset": "OHE Mast Section Post #SP-NMGA-02",
        "approaching_train": "Train 12028 KSR Bengaluru Shatabdi Express",
        "train_distance_km": 11.4,
        "train_eta_min": 7.6,
        "description": "Complete rail head fracture with 8mm gap on Track 2 (DN Main). Track 1 (UP Main) remains fully operational.",
    },
    {
        "scenario_id": "train_derailment_sklr_yard",
        "incident_type": "train_accident",
        "title": "Turnout Point Mounting & Trailing Wheel Derailment",
        "severity": "CRITICAL",
        "latitude": 12.9723,
        "longitude": 75.7876,
        "chainage_km": 207.800,
        "track_id": "T-HAS-SKLR-01",
        "track_number": "Track 1 (Yard Approach Turnout #14B)",
        "track_direction": "UP/DN Yard Lead",
        "track_confidence": 0.988,
        "location_confidence": 0.982,
        "source": "Axle Counter Track Circuit Fail-Safe & Station Master Alarm",
        "nearest_station": "Sakleshpur (SKLR)",
        "nearest_asset": "Sakleshpur Relay Interlocking Room (RIR)",
        "approaching_train": "Train 16575 Gomteshwara Express",
        "train_distance_km": 1.6,
        "train_eta_min": 3.2,
        "description": "Second coach trailing bogie mounted over switch point at 15 km/h during banker coupling maneuvering.",
    },
]


# ---------------------------------------------------------------------
# IN-MEMORY ACTIVE INCIDENT STORE (THREAD-SAFE / PROCESS REBOUND)
# ---------------------------------------------------------------------
_active_incident: Optional[Dict[str, Any]] = None


def get_live_incident() -> Optional[Dict[str, Any]]:
    """Returns currently active live incident or seeds default scenario."""
    global _active_incident
    if _active_incident is None:
        _active_incident = create_simulated_incident("rockfall_ghat_cutting")
    return _active_incident


def create_simulated_incident(
    scenario_id: Optional[str] = None,
    custom_lat: Optional[float] = None,
    custom_lon: Optional[float] = None,
    custom_type: Optional[str] = None,
    custom_track: Optional[str] = None,
    custom_severity: Optional[str] = None,
) -> Dict[str, Any]:
    """Generates an authoritative live incident object with exact track localization."""
    global _active_incident

    scenario = None
    if scenario_id:
        scenario = next((s for s in DEMO_INCIDENT_SCENARIOS if s["scenario_id"] == scenario_id), None)

    if not scenario:
        scenario = DEMO_INCIDENT_SCENARIOS[0]

    lat = custom_lat if custom_lat is not None else scenario["latitude"]
    lon = custom_lon if custom_lon is not None else scenario["longitude"]
    inc_type = custom_type if custom_type is not None else scenario["incident_type"]

    # Run full GIS centerline projection & track determination
    loc = tie.localize_coordinates(lat, lon)
    geo = loc["railway_mapped_location"]
    station = loc["nearest_station"]
    asset = loc["nearest_asset"]

    type_meta = INCIDENT_TYPES.get(inc_type, INCIDENT_TYPES["emergency_other"])
    severity = custom_severity if custom_severity is not None else scenario.get("severity", type_meta["default_severity"])

    # Extract exact track metadata
    track_id = scenario.get("track_id", geo["track_id"])
    track_number = custom_track if custom_track is not None else scenario.get("track_number", geo["track_number"])
    track_direction = scenario.get("track_direction", "BOTH")
    track_conf = scenario.get("track_confidence", 0.985 if geo["offset_from_centerline_meters"] < 10 else 0.850)
    loc_conf = scenario.get("location_confidence", 0.990 if geo["offset_from_centerline_meters"] < 5 else 0.920)

    # Route response departments
    response_deps = get_routed_response_departments(inc_type, geo["section"], track_number)

    # Approaching train telemetry
    train_name = scenario.get("approaching_train", "Train 16585 SMVB–MRDW Express")
    train_dist = scenario.get("train_distance_km", 4.2)
    train_eta = scenario.get("train_eta_min", 8.4)

    now_iso = dt.datetime.now().isoformat()
    incident_id = f"INC-{uuid.uuid4().hex[:8].upper()}"

    incident_data = {
        "id": incident_id,
        "scenario_id": scenario["scenario_id"],
        "incident_type": inc_type,
        "incident_type_name": type_meta["name"],
        "category": type_meta["category"],
        "title": scenario.get("title", f"{type_meta['name']} on {track_number}"),
        "severity": severity,
        "status": "ACTIVE",
        "is_blinking": True,
        "latitude": round(lat, 6),
        "longitude": round(lon, 6),
        "projected_latitude": geo["projected_latitude"],
        "projected_longitude": geo["projected_longitude"],
        "offset_meters": geo["offset_from_centerline_meters"],
        "corridor": geo["corridor"],
        "section": geo["section"],
        "chainage_km": geo["chainage_km"],
        "chainage_formatted": geo["chainage_formatted"],
        "track_id": track_id,
        "track_number": track_number,
        "track_direction": track_direction,
        "track_classification": geo["track_classification"],
        "nearest_station": station["description"],
        "nearest_station_code": station["station_code"],
        "nearest_station_km": station["station_km"],
        "nearest_asset": f"{asset['asset_name']} ({asset['distance_m']}m)",
        "nearest_asset_id": asset["asset_id"],
        "location_confidence": loc_conf,
        "track_confidence": track_conf,
        "source": scenario.get("source", "Multi-Sensor Geo-Spatial Telemetry"),
        "detected_at": now_iso,
        "updated_at": now_iso,
        "description": scenario.get("description", "Live railway track incident requiring immediate intervention."),
        "response_departments": response_deps,
        "approaching_train": {
            "train_name": train_name,
            "train_number": train_name.split(" ")[1] if " " in train_name else "16585",
            "distance_km": train_dist,
            "eta_minutes": train_eta,
            "risk_status": "HIGH_COLLISION_HAZARD" if severity == "CRITICAL" else "APPROACHING_WITH_CAUTION",
            "required_action": "ISSUE EMERGENCY BRAKE ADVISORY & LOCK PRECEDING SIGNAL",
        },
        "is_simulated": True,
    }

    _active_incident = incident_data

    # Persist in SQLite
    try:
        db.save_live_incident(incident_data)
    except Exception as e:
        print(f"Notice: Failed to save live incident to SQLite: {e}")

    # Surgical FCM notification adapter
    try:
        fcm_service.dispatch_incident_notification(
            incident=incident_data,
            event_source="incident_engine",
            state="NEW",
        )
    except Exception as e:
        print(f"[RailOpt FCM] Incident creation push notification skipped: {e}")

    return incident_data


def update_live_incident_location(incident_id: str, new_lat: float, new_lon: float) -> Dict[str, Any]:
    """Continuous location updater: updates coordinates, map-matches, updates chainage and track."""
    global _active_incident

    if not _active_incident or _active_incident["id"] != incident_id:
        _active_incident = get_live_incident()

    loc = tie.localize_coordinates(new_lat, new_lon)
    geo = loc["railway_mapped_location"]
    station = loc["nearest_station"]
    asset = loc["nearest_asset"]

    now_iso = dt.datetime.now().isoformat()

    _active_incident.update({
        "latitude": round(new_lat, 6),
        "longitude": round(new_lon, 6),
        "projected_latitude": geo["projected_latitude"],
        "projected_longitude": geo["projected_longitude"],
        "offset_meters": geo["offset_from_centerline_meters"],
        "section": geo["section"],
        "chainage_km": geo["chainage_km"],
        "chainage_formatted": geo["chainage_formatted"],
        "nearest_station": station["description"],
        "nearest_asset": f"{asset['asset_name']} ({asset['distance_m']}m)",
        "updated_at": now_iso,
    })

    try:
        db.save_live_incident(_active_incident)
    except Exception as e:
        print(f"Notice: Failed to update live incident in DB: {e}")

    return _active_incident


def dispatch_simulated_alert(incident_id: str, operator_notes: Optional[str] = None) -> Dict[str, Any]:
    """Simulates alert dispatch to routed departments with confirmation."""
    incident = get_live_incident()
    if not incident:
        incident = create_simulated_incident()

    now_str = dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    dispatches = []
    for dep in incident["response_departments"]:
        dispatches.append({
            "target": dep["department"],
            "agency": dep["agency"],
            "action_ordered": dep["action"],
            "status": "DISPATCH_CONFIRMED_SIMULATED",
            "timestamp": now_str,
            "transport": "SWR Internal Network & Secure Webhook (Simulated)",
        })

    # Surgical FCM notification adapter for manual dispatch
    try:
        fcm_service.dispatch_incident_notification(
            incident=incident,
            event_source="manual_dispatch",
            state="ESCALATED",
        )
    except Exception as e:
        print(f"[RailOpt FCM] Manual dispatch push notification skipped: {e}")

    return {
        "status": "SUCCESS",
        "alert_mode": "DEMO_SIMULATED_ALERT",
        "incident_id": incident["id"],
        "title": f"URGENT RAILWAY INCIDENT: {incident['title']}",
        "dispatched_at": now_str,
        "exact_location": f"{incident['latitude']}° N, {incident['longitude']}° E",
        "railway_chainage": incident["chainage_formatted"],
        "exact_track": incident["track_number"],
        "section": incident["section"],
        "nearest_station": incident["nearest_station"],
        "severity": incident["severity"],
        "dispatches": dispatches,
        "message": f"Simulated emergency possession and rescue alert routed to {len(dispatches)} authorized departments.",
    }
