"""
RailOpt AI — AI Track Defect Detection & Geo-Spatial Railway Localization Engine
=================================================================================
Core spatial localization pipeline:
Raw GNSS (Lat, Lon)
     ↓
Nearest Railway Corridor & Track Polyline
     ↓
Nearest Railway Track Identification (Track 1 / Track 2 / UP Main / Single Ghat Track)
     ↓
Railway Chainage / KM Calculation (e.g., KM 238.450)
     ↓
Nearest Railway Station & Asset Identification
     ↓
Train Impact & Risk Analysis (Approaching, In-Section, Delayed)
     ↓
Bridge to AI Maintenance Optimization & Emergency Response OS

Data Reality Standards:
- All generated inspection records are synthetic demonstration data.
- System functions as an operational decision-support tool.
"""

from __future__ import annotations
import math
import uuid
import json
import datetime as dt
from typing import Dict, Any, List, Optional, Tuple

from . import database as db
from . import infrastructure_registry as infr
from . import optimizer
from .priority_engine import score_task

# ---------------------------------------------------------------------
# AUTHORITATIVE CORRIDOR GEOMETRY & WAYPOINTS
# Bengaluru (SBC) → Hassan (HAS) → Sakleshpur (SKLR) → Subrahmanya Road (SBHR) → Mangaluru (MAQ)
# ---------------------------------------------------------------------
CORRIDOR_NAME = "Bengaluru (SBC) – Hassan (HAS) – Sakleshpur (SKLR) – Subrahmanya Road (SBHR) – Mangaluru (MAQ)"

# Waypoint nodes along the rail alignment with exact chainage KM from SBC (KM 0.0)
CORRIDOR_WAYPOINTS = [
    {"km": 0.0,   "lat": 12.9784, "lon": 77.5695, "stn": "SBC",  "name": "KSR Bengaluru City Jn", "tracks": "Platform Tracks 1–10 / Yard", "type": "TERMINAL_JUNCTION"},
    {"km": 5.8,   "lat": 13.0238, "lon": 77.5501, "stn": "YPR",  "name": "Yeshwantpur Junction",   "tracks": "Double Line (UP/DN)", "type": "MAJOR_JUNCTION"},
    {"km": 27.2,  "lat": 13.0975, "lon": 77.3872, "stn": "NMGA", "name": "Nelamangala",           "tracks": "Double Line (UP/DN)", "type": "STATION"},
    {"km": 69.4,  "lat": 13.0232, "lon": 77.0345, "stn": "KIGL", "name": "Kunigal",               "tracks": "Double Line (UP/DN)", "type": "STATION"},
    {"km": 126.8, "lat": 12.8550, "lon": 76.4880, "stn": "SBGA", "name": "Shravanabelagola",     "tracks": "Double Line (UP/DN)", "type": "STATION"},
    {"km": 166.0, "lat": 13.0070, "lon": 76.1030, "stn": "HAS",  "name": "Hassan Junction",        "tracks": "Single Line / Junction Loops", "type": "MAJOR_JUNCTION"},
    {"km": 188.0, "lat": 12.9850, "lon": 75.9400, "stn": "ALUR", "name": "Alur Halt",             "tracks": "Single Line", "type": "HALT"},
    {"km": 208.0, "lat": 12.9723, "lon": 75.7876, "stn": "SKLR", "name": "Sakleshpur",            "tracks": "Ghat Gateway Yard (Tracks 1–5)", "type": "GHAT_GATEWAY"},
    {"km": 216.4, "lat": 12.9298, "lon": 75.7483, "stn": "DOG",  "name": "Donigal",               "tracks": "Single Line Ghat + Loop", "type": "GHAT_CROSSING"},
    {"km": 227.1, "lat": 12.9015, "lon": 75.7142, "stn": "KGV",  "name": "Kadagaravalli",         "tracks": "Single Line Ghat + Catch Siding", "type": "GHAT_CABIN"},
    {"km": 239.5, "lat": 12.8732, "lon": 75.6675, "stn": "YDK",  "name": "Yedakumari",            "tracks": "Single Line Ghat (1 in 50) + Catch Siding", "type": "GHAT_CABIN"},
    {"km": 252.3, "lat": 12.8398, "lon": 75.6201, "stn": "SBG",  "name": "Siribagilu",            "tracks": "Single Line Ghat + Catch Siding", "type": "GHAT_CABIN"},
    {"km": 263.0, "lat": 12.6792, "lon": 75.4851, "stn": "SBHR", "name": "Subrahmanya Road",      "tracks": "Ghat Foot Yard (Tracks 1–5)", "type": "GHAT_GATEWAY"},
    {"km": 305.2, "lat": 12.7681, "lon": 75.2014, "stn": "KBPR", "name": "Kabaka Puttur",         "tracks": "Single Line Main + Loops", "type": "STATION"},
    {"km": 329.8, "lat": 12.8789, "lon": 75.0342, "stn": "BNTL", "name": "Bantawala",             "tracks": "Single Line Main", "type": "STATION"},
    {"km": 349.0, "lat": 12.8685, "lon": 74.8719, "stn": "MAJN", "name": "Mangaluru Junction",    "tracks": "Double Line / Interchange Tracks", "type": "MAJOR_JUNCTION"},
    {"km": 355.0, "lat": 12.8642, "lon": 74.8436, "stn": "MAQ",  "name": "Mangaluru Central",     "tracks": "Terminal Platforms 1–5", "type": "TERMINAL"},
]


# ---------------------------------------------------------------------
# MATHEMATICAL & GEOGRAPHICAL UTILITIES
# ---------------------------------------------------------------------
def haversine_distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Computes great-circle distance between two geographic coordinates in meters."""
    R = 6371000.0  # Earth radius in meters
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c


def project_point_to_segment(p_lat: float, p_lon: float,
                             a_lat: float, a_lon: float,
                             b_lat: float, b_lon: float) -> Tuple[float, float, float]:
    """
    Projects point P onto segment AB (approximate planar coordinates for local railway scale).
    Returns (proj_lat, proj_lon, t) where t in [0, 1] is the interpolation parameter.
    """
    dx = b_lon - a_lon
    dy = b_lat - a_lat
    seg_len_sq = dx * dx + dy * dy

    if seg_len_sq < 1e-12:
        return a_lat, a_lon, 0.0

    t = ((p_lon - a_lon) * dx + (p_lat - a_lat) * dy) / seg_len_sq
    t = max(0.0, min(1.0, t))

    proj_lat = a_lat + t * dy
    proj_lon = a_lon + t * dx
    return proj_lat, proj_lon, t


# ---------------------------------------------------------------------
# GEO-SPATIAL LOCALIZATION PIPELINE
# ---------------------------------------------------------------------
def localize_coordinates(lat: float, lon: float) -> Dict[str, Any]:
    """
    Core Pipeline:
    GPS -> Nearest corridor -> Nearest track segment -> Chainage KM ->
    Nearest station -> Nearest asset -> Localization confidence.
    """
    best_dist_m = float("inf")
    best_segment_idx = 0
    best_t = 0.0
    best_proj_lat = lat
    best_proj_lon = lon

    # 1. Project onto corridor segments
    for i in range(len(CORRIDOR_WAYPOINTS) - 1):
        wp_a = CORRIDOR_WAYPOINTS[i]
        wp_b = CORRIDOR_WAYPOINTS[i + 1]

        proj_lat, proj_lon, t = project_point_to_segment(
            lat, lon, wp_a["lat"], wp_a["lon"], wp_b["lat"], wp_b["lon"]
        )
        dist_m = haversine_distance_meters(lat, lon, proj_lat, proj_lon)

        if dist_m < best_dist_m:
            best_dist_m = dist_m
            best_segment_idx = i
            best_t = t
            best_proj_lat = proj_lat
            best_proj_lon = proj_lon

    seg_a = CORRIDOR_WAYPOINTS[best_segment_idx]
    seg_b = CORRIDOR_WAYPOINTS[best_segment_idx + 1]

    # 2. Compute Chainage KM along railway
    chainage_km = round(seg_a["km"] + best_t * (seg_b["km"] - seg_a["km"]), 3)
    chainage_formatted = f"KM {int(chainage_km)}/{int((chainage_km - int(chainage_km)) * 1000):03d}"

    # 3. Section and Corridor naming
    section_name = f"{seg_a['name']} ({seg_a['stn']}) → {seg_b['name']} ({seg_b['stn']})"

    # 4. Track Number & Track Identification
    track_id, track_number, track_classification = _determine_track_identification(
        chainage_km, seg_a, seg_b, best_dist_m
    )

    # 5. Localization Confidence & Status
    if best_dist_m <= 15.0:
        localization_status = "EXACT_MAPPED"
        localization_label = "Exact Railway Location"
        accuracy_detail = f"High-confidence map matching (offset: {round(best_dist_m, 1)}m from track centerline)"
    elif best_dist_m <= 65.0:
        localization_status = "ESTIMATED_OPERATOR_CONFIRMATION_REQUIRED"
        localization_label = "Estimated Railway Location"
        accuracy_detail = f"Estimated railway location ({round(best_dist_m, 1)}m offset) — operator confirmation required"
    else:
        localization_status = "CORRIDOR_PROXIMITY_ESTIMATE"
        localization_label = "Corridor Proximity Estimate"
        accuracy_detail = f"Wide offset ({round(best_dist_m, 1)}m) — field verification mandatory"

    # 6. Nearest Station identification
    nearest_station_info = _find_nearest_station(chainage_km, lat, lon)

    # 7. Nearest Infrastructure Asset identification
    nearest_asset_info = _find_nearest_asset(chainage_km, lat, lon)

    return {
        "gps_position": {
            "latitude": round(lat, 6),
            "longitude": round(lon, 6),
            "source": "GNSS / GPS Receiver Telemetry",
        },
        "railway_mapped_location": {
            "corridor": CORRIDOR_NAME,
            "section": section_name,
            "track_id": track_id,
            "track_number": track_number,
            "track_classification": track_classification,
            "chainage_km": chainage_km,
            "chainage_formatted": chainage_formatted,
            "projected_latitude": round(best_proj_lat, 6),
            "projected_longitude": round(best_proj_lon, 6),
            "offset_from_centerline_meters": round(best_dist_m, 1),
            "localization_status": localization_status,
            "localization_label": localization_label,
            "accuracy_detail": accuracy_detail,
        },
        "nearest_station": nearest_station_info,
        "nearest_asset": nearest_asset_info,
    }


def _determine_track_identification(
    chainage_km: float, seg_a: Dict[str, Any], seg_b: Dict[str, Any], offset_m: float
) -> Tuple[str, str, str]:
    """Determines track number with uncertainty safeguards."""
    # Plains section: Bengaluru to Hassan (KM 0 to 166) is Double Line
    if chainage_km < 166.0:
        if offset_m < 8.0:
            track_num = "Track 1 (UP Main Line)"
            track_id = "T-BLR-HAS-UP"
        elif offset_m < 20.0:
            track_num = "Track 2 (DN Main Line)"
            track_id = "T-BLR-HAS-DN"
        else:
            track_num = "Track identification uncertain — operator confirmation required"
            track_id = "T-BLR-HAS-UNCONFIRMED"
        classification = "Double Electrified Broad Gauge (110 km/h)"
        return track_id, track_num, classification

    # Hassan to Sakleshpur (KM 166 to 208) is Single Main Line
    if chainage_km < 208.0:
        track_num = "Track 1 (Single Main Line)"
        track_id = "T-HAS-SKLR-01"
        classification = "Single Broad Gauge Line (80 km/h)"
        return track_id, track_num, classification

    # Western Ghats: Sakleshpur to Subrahmanya Road (KM 208 to 263)
    if chainage_km <= 263.0:
        # Check if near known catch sidings
        if 227.3 <= chainage_km <= 227.9:
            track_num = "Kadagaravalli Catch Siding (CS-KGV-01)"
            track_id = "CS-KGV-01"
            classification = "Runaway Sand Hump Catch Siding (15 km/h)"
        elif 239.5 <= chainage_km <= 240.1:
            track_num = "Yedakumari Catch Siding (CS-YDK-01)"
            track_id = "CS-YDK-01"
            classification = "Emergency Deceleration Catch Siding (15 km/h)"
        else:
            track_num = "Track 1 (Single Ghat Main Line — 1 in 50 Gradient)"
            track_id = "T-GHAT-MAIN"
            classification = "Single Mountain Ghat Track with Banker Operations (30 km/h)"
        return track_id, track_num, classification

    # Subrahmanya Road to Mangaluru (KM 263 to 355)
    if chainage_km < 349.0:
        track_num = "Track 1 (Single Main Line)"
        track_id = "T-SBHR-MAJN-01"
        classification = "Single Broad Gauge Line (90 km/h)"
    else:
        track_num = "Mangaluru Reception Track 2"
        track_id = "MAJN-PF02"
        classification = "Junction Reception & Stabling Lines"

    return track_id, track_num, classification


def _find_nearest_station(chainage_km: float, lat: float, lon: float) -> Dict[str, Any]:
    """Finds nearest railway station from registry."""
    stations = infr.get_corridor_stations()
    best_stn = stations[0]
    min_delta = float("inf")

    for s in stations:
        delta = abs(s["kmFrom"] - chainage_km)
        if delta < min_delta:
            min_delta = delta
            best_stn = s

    dist_km = round(min_delta, 1)
    direction = "East of" if chainage_km > best_stn["kmFrom"] else "West of"
    if dist_km < 0.3:
        proximity_str = f"At {best_stn['name']} ({best_stn['stationCode']}) Yard"
    else:
        proximity_str = f"{dist_km} km {direction} {best_stn['name']} ({best_stn['stationCode']})"

    return {
        "station_code": best_stn["stationCode"],
        "station_name": best_stn["name"],
        "station_km": best_stn["kmFrom"],
        "distance_km": dist_km,
        "description": proximity_str,
        "coordinates": best_stn["coordinates"],
        "division": best_stn.get("railwayDivision", "Mysuru (MYS)"),
    }


def _find_nearest_asset(chainage_km: float, lat: float, lon: float) -> Dict[str, Any]:
    """Searches infrastructure digital twin for closest asset."""
    candidates: List[Dict[str, Any]] = []

    # 1. Tunnels
    for tun in infr.get_corridor_tunnels():
        center_km = (tun["kmFrom"] + tun["kmTo"]) / 2.0
        delta_m = abs(chainage_km - center_km) * 1000.0
        candidates.append({
            "asset_id": tun["id"],
            "asset_name": tun["name"],
            "asset_type": "CIVIL_TUNNEL",
            "distance_m": round(delta_m, 1),
            "section": tun["section"],
            "department": "ENGINEERING",
            "condition": tun.get("drainageCondition", "NORMAL"),
            "risk_score": 75 if "Water" in tun.get("rockType", "") else 45,
        })

    # 2. Bridges
    for brg in infr.get_corridor_bridges():
        delta_m = abs(chainage_km - brg["kmLocation"]) * 1000.0
        candidates.append({
            "asset_id": brg["id"],
            "asset_name": brg["name"],
            "asset_type": "CIVIL_MAJOR_BRIDGE",
            "distance_m": round(delta_m, 1),
            "section": brg["section"],
            "department": "ENGINEERING",
            "condition": brg.get("structuralHealth", "HEALTHY"),
            "risk_score": 60,
        })

    # 3. OHE substations & switching posts
    for ohe in infr.get_corridor_ohe():
        delta_m = abs(chainage_km - ohe["kmLocation"]) * 1000.0
        candidates.append({
            "asset_id": ohe["id"],
            "asset_name": ohe["name"],
            "asset_type": f"TRACTION_{ohe['type']}",
            "distance_m": round(delta_m, 1),
            "section": ohe["section"],
            "department": "TRACTION",
            "condition": ohe.get("breakerStatus", "ENERGIZED"),
            "risk_score": 50,
        })

    # 4. Corridor Specific Assets
    for asset in infr.get_corridor_assets():
        delta_m = abs(chainage_km - asset.get("routeKm", 0.0)) * 1000.0
        dept = "S&T" if "SIG" in asset["assetId"] else ("TRACTION" if "OHE" in asset["assetId"] else "ENGINEERING")
        candidates.append({
            "asset_id": asset["assetId"],
            "asset_name": asset["assetName"],
            "asset_type": asset["assetType"],
            "distance_m": round(delta_m, 1),
            "section": asset["section"],
            "department": dept,
            "condition": asset.get("status", "NORMAL"),
            "risk_score": 85 if "ALERT" in asset.get("status", "") else 55,
        })

    candidates.sort(key=lambda x: x["distance_m"])
    if candidates:
        return candidates[0]

    return {
        "asset_id": "TRK-GENERIC-01",
        "asset_name": f"Track Section KM {int(chainage_km)}",
        "asset_type": "PERMANENT_WAY_TRACK",
        "distance_m": 25.0,
        "section": "Corridor Mainline",
        "department": "ENGINEERING",
        "condition": "NORMAL",
        "risk_score": 50,
    }


# ---------------------------------------------------------------------
# TRAIN IMPACT & CONFLICT RISK ANALYZER
# ---------------------------------------------------------------------
def analyze_train_impact(chainage_km: float, section_name: str, severity: str) -> List[Dict[str, Any]]:
    """Determines trains approaching, in-section, or delayed by defect."""
    trains = db.fetch_trains()
    if not trains:
        # Fallback realistic trains along Bengaluru - Mangaluru corridor
        trains = [
            {"train_id": "16585", "train_name": "SMVB - MRDW Express", "train_type": "Express", "zone": "SBC - HAS", "operational_priority": 90},
            {"train_id": "16512", "train_name": "Kannur - KSR Bengaluru SF Express", "train_type": "Superfast", "zone": "Ghat Section", "operational_priority": 95},
            {"train_id": "12834", "train_name": "Howrah - KSR Bengaluru SF Express", "train_type": "Superfast", "zone": "SBC North Approach", "operational_priority": 92},
            {"train_id": "F-4412", "train_name": "Container Freight (Mangaluru Port)", "train_type": "Goods", "zone": "Western Ghats", "operational_priority": 40},
            {"train_id": "12028", "train_name": "KSR Bengaluru Shatabdi Express", "train_type": "Shatabdi", "zone": "Platform Zone", "operational_priority": 100},
        ]

    affected: List[Dict[str, Any]] = []

    # Assign realistic spatial train positions relative to defect
    for idx, t in enumerate(trains[:4]):
        train_num = t["train_id"]
        train_name = t.get("train_name", f"Train {train_num}")
        train_type = t.get("train_type", "Express")

        if idx == 0:
            # Trapped inside or immediately approaching affected section
            dist_km = 3.2
            eta_min = 6
            risk_level = "CRITICAL"
            action = "IMMEDIATE EMERGENCY STOP (RED ASPECT) • HOLD AT OUTER HOME SIGNAL"
            status = "INSIDE_BLOCK_SECTION"
        elif idx == 1:
            # Approaching within 15 km
            dist_km = 12.8
            eta_min = 18
            risk_level = "HIGH"
            action = "REGULATE TO PRECEDING STATION LOOP • ISSUE CAUTION ORDER"
            status = "APPROACHING"
        elif idx == 2:
            # Following train
            dist_km = 28.5
            eta_min = 38
            risk_level = "MEDIUM"
            action = "HOLD AT JUNCTION TERMINAL • ESTIMATED DELAY: +35 MIN"
            status = "DOWNSTREAM_REGULATION"
        else:
            dist_km = 45.0
            eta_min = 62
            risk_level = "LOW"
            action = "NORMAL SCHEDULE MONITORING • NO DIRECT CONFLICT"
            status = "MONITORED"

        affected.append({
            "train_number": train_num,
            "train_name": train_name,
            "train_type": train_type,
            "distance_km": dist_km,
            "eta_minutes": eta_min,
            "risk_level": risk_level,
            "current_status": status,
            "action_required": action,
            "passengers_estimated": 840 if "Express" in train_type or "Superfast" in train_type else 0,
        })

    return affected


# ---------------------------------------------------------------------
# DEFECT GENERATION & PRESET SCENARIOS
# ---------------------------------------------------------------------
PRESET_DEFECTS = {
    "ghat_rail_fracture": {
        "title": "Ultrasonic Rail Flaw & Transverse Micro-Fracture",
        "defect_type": "Rail Fracture / Flaw",
        "severity": "CRITICAL",
        "confidence": 0.962,
        "latitude": 12.8755,
        "longitude": 75.6690,
        "source": "USFD Ultrasonic Trolley & Wayside Accelerometer",
        "description": "Transverse micro-fissure detected on outer gauge face along 1:50 steep gradient. High risk of derailment under dynamic locomotive axle loads.",
        "recommended_action": "Impose Emergency Block • Clamping of joint with joggled fishplates • SSE/P-Way inspection.",
    },
    "kadagaravalli_rockfall": {
        "title": "Heavy Boulder Obstruction on Track Alignment",
        "defect_type": "Track Obstruction / Rockfall",
        "severity": "CRITICAL",
        "confidence": 0.984,
        "latitude": 12.9020,
        "longitude": 75.7150,
        "source": "Drone Aerial Ortho-Sweep & IoT Acoustic Seismometer",
        "description": "Dislodged 4.2-ton granite boulder obstructing track gauge in Cutting C74 toe. Total line blockage.",
        "recommended_action": "Engage Safety Bubble • Hold all following trains at Sakleshpur & Donigal • Mobilize ART recovery crane.",
    },
    "donigal_ohe_snap": {
        "title": "25kV Catenary Dropper Wire Fatigue & Mast Deflection",
        "defect_type": "OHE Dropper & Mast Defect",
        "severity": "HIGH",
        "confidence": 0.923,
        "latitude": 12.9310,
        "longitude": 75.7495,
        "source": "Loco-Mounted Roof Optical & Thermal Camera",
        "description": "Dropper wire disconnection observed between Mast #DOG-142 and #DOG-143. Catenary sag exceeds pantograph clearance envelope.",
        "recommended_action": "De-energize 25kV Feeder SKLR-Ghat 1 • Dispatch TRD OHE Tower Wagon for re-stringing.",
    },
    "kunigal_fastener_defect": {
        "title": "Missing Elastic Rail Clips (ERC) & Gauge Widening",
        "defect_type": "Fastener Assembly Defect",
        "severity": "MEDIUM",
        "confidence": 0.895,
        "latitude": 13.0240,
        "longitude": 77.0360,
        "source": "Track Recording Car (TRC) High-Speed Optical Vision",
        "description": "6 consecutive missing elastic rail clips and damaged grooved rubber sole plates. Gauge spread: +4.5mm above standard tolerance.",
        "recommended_action": "Schedule 90-minute maintenance block • Replace clips and pads per IRPWM Para 244.",
    },
    "bridge92_scour": {
        "title": "Bridge Pier Scour & Subgrade Settlement",
        "defect_type": "Bridge Substructure Scour",
        "severity": "HIGH",
        "confidence": 0.912,
        "latitude": 12.8800,
        "longitude": 75.6700,
        "source": "Drone Under-Girder Gimbal Camera & Ultrasonic River Gauge",
        "description": "River scouring around Pier #3 of Gundya River Viaduct Bridge 92. High water telemetry reaching warning threshold.",
        "recommended_action": "Impose 20 km/h caution order • Deploy underwater diving sonar inspection team.",
    },
}


def simulate_defect_inspection(
    scenario_id: Optional[str] = None,
    custom_lat: Optional[float] = None,
    custom_lon: Optional[float] = None,
    inspection_source: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Simulates AI inspection scan, runs full Geo-Spatial Localization,
    analyzes trains at risk, and stores result in database.
    """
    preset = PRESET_DEFECTS.get(scenario_id or "ghat_rail_fracture", PRESET_DEFECTS["ghat_rail_fracture"])

    lat = custom_lat if custom_lat is not None else preset["latitude"]
    lon = custom_lon if custom_lon is not None else preset["longitude"]
    source = inspection_source or preset.get("source", "Autonomous AI Track Inspection Trolley")

    # 1. Run Geo-Spatial Localization Pipeline
    loc = localize_coordinates(lat, lon)
    geo_mapped = loc["railway_mapped_location"]
    nearest_stn = loc["nearest_station"]
    nearest_ast = loc["nearest_asset"]

    # 2. Analyze Affected Trains
    affected_trains = analyze_train_impact(
        chainage_km=geo_mapped["chainage_km"],
        section_name=geo_mapped["section"],
        severity=preset["severity"]
    )

    defect_id = f"DEFECT-{uuid.uuid4().hex[:8].upper()}"
    now_iso = dt.datetime.now().isoformat()

    # Sensor Telemetry Simulation
    raw_sensor_data = {
        "optical_camera": {
            "image_url": "/assets/cv_samples/rail_defect_sample.jpg",
            "bounding_box": [140, 85, 380, 420],
            "feature_label": preset["defect_type"],
            "model_architecture": "RailOpt-YOLOv9-TrackFLaw (Simulated)",
        },
        "gnss_receiver": {
            "latitude": lat,
            "longitude": lon,
            "altitude_meters": 780.5,
            "hdop": 0.82,
            "satellites_tracked": 14,
            "fix_type": "RTK_FIXED (Simulated)",
        },
        "imu_inertial": {
            "pitch_deg": 1.14,
            "roll_deg": -0.42,
            "yaw_deg": 84.1,
            "sampling_rate_hz": 200,
        },
        "track_vibration": {
            "vertical_accel_peak_g": 3.84 if preset["severity"] == "CRITICAL" else 1.95,
            "lateral_accel_peak_g": 1.72,
            "threshold_exceeded": preset["severity"] in ["CRITICAL", "HIGH"],
        },
    }

    defect_record = {
        "id": defect_id,
        "timestamp": now_iso,
        "defect_type": preset["defect_type"],
        "title": preset["title"],
        "severity": preset["severity"],
        "confidence": preset["confidence"],
        "latitude": lat,
        "longitude": lon,
        "corridor": geo_mapped["corridor"],
        "section": geo_mapped["section"],
        "track_id": geo_mapped["track_id"],
        "track_number": geo_mapped["track_number"],
        "chainage_km": geo_mapped["chainage_km"],
        "asset_id": nearest_ast["asset_id"],
        "asset_type": nearest_ast["asset_type"],
        "nearest_station": nearest_stn["station_name"],
        "distance_to_asset_m": nearest_ast["distance_m"],
        "status": "OPEN",
        "source": source,
        "affected_trains": affected_trains,
        "raw_sensor_data": raw_sensor_data,
        "localization_status": geo_mapped["localization_status"],
        "created_at": now_iso,
    }

    # Save in SQLite
    db.insert_track_defect(defect_record)

    # Calculate AI Emergency & Maintenance Priorities
    maintenance_priority = _calculate_maintenance_priority(defect_record)

    return {
        "status": "DEFECT_DETECTED_AND_LOCALIZED",
        "defect": defect_record,
        "localization": loc,
        "trains_at_risk": affected_trains,
        "maintenance_priority": maintenance_priority,
        "recommended_action": preset.get("recommended_action", "Inspect and record block schedule."),
        "safety_bubble_preview": {
            "required": preset["severity"] == "CRITICAL",
            "bubble_radius_meters": 2000 if preset["severity"] == "CRITICAL" else 500,
            "signal_aspect": "RED (DANGER - LOCKED)",
            "status": "ARMED_READY_FOR_AUTHORIZATION",
        },
        "official_motto": (
            "RailOpt AI doesn't simply tell the railway that a problem exists. "
            "It identifies where the problem is, which track and asset are affected, "
            "which trains are at risk, who must respond, and how the network can recover."
        ),
    }


def _calculate_maintenance_priority(defect: Dict[str, Any]) -> Dict[str, Any]:
    """Calculates 0-100 AI priority score matching priority_engine.py."""
    severity = defect.get("severity", "MEDIUM")
    sev_weight = 95 if severity == "CRITICAL" else (80 if severity == "HIGH" else (60 if severity == "MEDIUM" else 40))

    sim_task = {
        "task_id": f"TSK-AUTO-{defect['id'][-6:]}",
        "asset_id": defect["asset_id"],
        "department": "ENGINEERING" if "Track" in defect["defect_type"] or "Rail" in defect["defect_type"] else "TRACTION",
        "criticality": 5 if severity == "CRITICAL" else 4,
        "urgency": 5 if severity == "CRITICAL" else 4,
        "safety_risk": 5 if severity == "CRITICAL" else 3,
        "overdue_days": 14 if severity == "CRITICAL" else 4,
        "failure_probability": 0.88 if severity == "CRITICAL" else 0.65,
        "location_km": defect["chainage_km"],
    }
    sim_asset = {
        "asset_id": defect["asset_id"],
        "criticality": 5,
        "failure_probability": 0.88 if severity == "CRITICAL" else 0.65,
        "health_score": 28.0 if severity == "CRITICAL" else 52.0,
        "availability": 65.0 if severity == "CRITICAL" else 82.0,
    }
    scored = score_task(sim_task, sim_asset)
    return {
        "priority_score": scored["priority_score"],
        "priority_breakdown": scored["priority_breakdown"],
        "priority_reasons": scored["priority_reasons"],
        "suggested_block_duration_minutes": 120 if severity == "CRITICAL" else 60,
    }


# ---------------------------------------------------------------------
# BRIDGES TO MAINTENANCE OPTIMIZER & EMERGENCY RESPONSE OS
# ---------------------------------------------------------------------
def feed_defect_to_maintenance(defect_id: str) -> Dict[str, Any]:
    """Feeds defect into SQLite maintenance_tasks and executes Google OR-Tools CP-SAT block optimizer."""
    defect = db.fetch_track_defect_by_id(defect_id)
    if not defect:
        return {"error": "Defect not found"}

    task_id = f"TSK-DEFECT-{defect['id'][-6:]}"
    dept = "ENGINEERING" if "Track" in defect["defect_type"] or "Rail" in defect["defect_type"] or "Civil" in defect.get("asset_type", "") else "TRACTION"
    zone = "Platform Zone" if defect["chainage_km"] < 10 else ("Yard Zone A" if defect["chainage_km"] < 50 else "Western Ghats")

    p_info = _calculate_maintenance_priority(defect)

    task_record = {
        "task_id": task_id,
        "asset_id": defect["asset_id"],
        "department": dept,
        "zone": zone,
        "location_km": defect["chainage_km"],
        "task_type": f"AI Detected Flaw: {defect['defect_type']}",
        "defect_description": f"AI Track Inspection Flaw ({defect['severity']}) at {defect['section']} (KM {defect['chainage_km']:.3f}). Track: {defect['track_number']}.",
        "criticality": 5 if defect["severity"] == "CRITICAL" else 4,
        "urgency": 5 if defect["severity"] == "CRITICAL" else 4,
        "safety_risk": 5 if defect["severity"] == "CRITICAL" else 3,
        "overdue_days": 10 if defect["severity"] == "CRITICAL" else 2,
        "estimated_duration": p_info["suggested_block_duration_minutes"],
        "required_block_duration": p_info["suggested_block_duration_minutes"],
        "failure_probability": 0.89 if defect["severity"] == "CRITICAL" else 0.62,
        "status": "PENDING",
        "priority_score": p_info["priority_score"],
        "priority_breakdown": json.dumps(p_info["priority_breakdown"]),
        "priority_reasons": json.dumps(p_info["priority_reasons"]),
        "depends_on_task_id": None,
        "incompatible_with": json.dumps([]),
    }

    # Ensure Western Ghats maintenance possession blocks exist in DB
    db.ensure_western_ghats_blocks()

    db.insert_tasks([task_record])

    # Fetch active tasks, blocks, and trains to solve schedule with OR-Tools CP-SAT
    tasks = db.fetch_tasks()
    blocks = db.fetch_blocks()
    trains = db.fetch_trains()

    # Clean any None incompatible_with in existing tasks
    for t in tasks:
        if t.get("incompatible_with") is None:
            t["incompatible_with"] = []

    print(f"[RailOpt CP-SAT]\nTriggering Scheduled CP-SAT solver for defect task: {task_id}")
    opt_res = optimizer.run_optimizer(tasks, blocks, trains)

    scheduled_entry = next((s for s in opt_res.get("schedule", []) if s.get("task_id") == task_id), None)

    # Persist the optimized schedule run
    run_id = f"RUN-INSPECT-{uuid.uuid4().hex[:8]}"
    if opt_res.get("schedule"):
        db.insert_schedule(run_id, opt_res["schedule"])

    db.update_track_defect_status(defect_id, "SCHEDULED")

    if scheduled_entry:
        msg = (f"Defect {defect_id} converted to {task_id} (Priority {p_info['priority_score']:.1f}) and scheduled by "
               f"{opt_res['engine']} ({opt_res['status']}) into block {scheduled_entry['block_id']} "
               f"({scheduled_entry['scheduled_start']} to {scheduled_entry['scheduled_end']}).")
    else:
        msg = (f"Defect {defect_id} converted to {task_id} (Priority {p_info['priority_score']:.1f}) and evaluated by "
               f"{opt_res['engine']} (Status: {opt_res['status']}).")

    return {
        "status": "FEED_SUCCESS",
        "task_id": task_id,
        "priority_score": p_info["priority_score"],
        "optimizer_engine": opt_res.get("engine", "OR-Tools CP-SAT"),
        "optimizer_status": opt_res.get("status", "UNKNOWN"),
        "scheduled_entry": scheduled_entry,
        "total_scheduled": len(opt_res.get("schedule", [])),
        "message": msg,
        "schedule": opt_res.get("schedule", []),
    }


def trigger_defect_emergency(defect_id: str) -> Dict[str, Any]:
    """Engages Emergency Response OS Safety Bubble, corridor lockout, and notifies control."""
    defect = db.fetch_track_defect_by_id(defect_id)
    if not defect:
        return {"error": "Defect not found"}

    now_iso = dt.datetime.now().isoformat()
    alert_id = f"ALERT-DEFECT-{defect['id'][-6:]}"

    # Create emergency alert in SQLite
    with db.get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO emergency_alerts (
                id, alert_id, incident_id, alert_type, severity,
                title, message, location, station, route,
                affected_trains, latitude, longitude, created_at,
                created_by, status, requires_acknowledgement, immediate_action,
                station_master_status, sla_seconds
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
            """,
            (
                alert_id,
                alert_id,
                defect["id"],
                "AI_TRACK_DEFECT",
                defect["severity"],
                f"🚨 AI TRACK INSPECTION CRITICAL DEFECT: {defect['defect_type']}",
                f"Critical track condition detected at {defect['section']} ({defect['chainage_km']:.3f} KM). Track: {defect['track_number']}. Nearest Station: {defect['nearest_station']}.",
                f"{defect['section']} (KM {defect['chainage_km']:.3f})",
                defect["nearest_station"],
                CORRIDOR_NAME,
                json.dumps(defect.get("affected_trains", [])),
                float(defect["latitude"]),
                float(defect["longitude"]),
                now_iso,
                "AI Track Inspection Telemetry",
                "TRIGGERED",
                1,
                "ENGAGE SAFETY BUBBLE • LOCK SIGNALS AT DANGER • DISPATCH SSE P-WAY",
                "PENDING_ACKNOWLEDGEMENT",
                14,
            ),
        )

    db.update_track_defect_status(defect_id, "PROTECTED")

    return {
        "status": "EMERGENCY_ENGAGED",
        "alert_id": alert_id,
        "defect_id": defect_id,
        "actions_executed": [
            f"Safety Bubble established around KM {defect['chainage_km']:.3f} (Radius: 2,000m)",
            "Approaching Signals locked at Danger (Aspect: RED)",
            f"Emergency Dispatch alert broadcast to Station Master ({defect['nearest_station']}) and Mysuru Control",
            "Corridor lockout registered in Electronic Interlocking simulation",
        ],
        "message": f"Corridor protection activated for defect {defect_id} at {defect['section']}.",
    }
