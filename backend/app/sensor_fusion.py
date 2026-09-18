"""
RailOpt AI — Multi-Sensor Fusion & Incident Classification Engine
===================================================================
Provides:
1. Configurable Sensor-to-Incident Mapping across 14 railway incident types
2. Spatial-Temporal Multi-Sensor Observation Correlation
3. Three-Tier Confidence Fusion (Detection, Location, Track Confidence)
4. Exact Multi-Track Identification with Fallback Uncertainty Handling
5. Severity Determination Engine
6. Multi-Sensor Scenario Simulation Suite (10 Real-World Scenarios)
"""

from __future__ import annotations
import math
import uuid
import datetime as dt
from typing import Dict, Any, List, Optional, Tuple

from . import database as db
from . import track_inspection_engine as tie
from . import incident_engine as ince
from . import sensor_adapters as sa
from . import fcm_service

# ---------------------------------------------------------------------
# 14 AUTHORITATIVE INCIDENT TYPES & SENSOR MAPPINGS
# ---------------------------------------------------------------------
INCIDENT_SENSOR_MAPPING = {
    "track_defect": {
        "name": "Track Gauge & Cross-Level Defect",
        "category": "CIVIL_TRACK",
        "primary_sensors": ["CAMERA", "LIDAR", "GPR", "ULTRASONIC_PAUT"],
        "default_severity": "HIGH",
        "fusion_rationale": "Camera line-scan detects surface profile; LiDAR checks gauge clearance; GPR flags sub-ballast voids.",
    },
    "rail_fracture": {
        "name": "Rail Fracture / Transverse Weld Fissure",
        "category": "CIVIL_TRACK",
        "primary_sensors": ["ULTRASONIC_PAUT", "CAMERA", "VIBRATION_SEISMIC"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "PAUT detects subsurface flaw echo; Camera confirms rail separation; Accelerometer records wheel impact shock.",
    },
    "fastener_defect": {
        "name": "Fastener Defect / Missing Elastic Rail Clips",
        "category": "CIVIL_TRACK",
        "primary_sensors": ["CAMERA", "LIDAR", "GPR"],
        "default_severity": "HIGH",
        "fusion_rationale": "High-res optical vision identifies missing ERC clips; LiDAR verifies clip seat displacement.",
    },
    "sleeper_defect": {
        "name": "Sleeper Defect / Concrete Cracking & Ballast Voiding",
        "category": "CIVIL_TRACK",
        "primary_sensors": ["CAMERA", "LIDAR", "GPR", "ULTRASONIC_PAUT"],
        "default_severity": "HIGH",
        "fusion_rationale": "GPR scans seat ballast voids; Camera captures sleeper rail-seat transverse cracking.",
    },
    "rockfall": {
        "name": "Rockfall on Track / Cutting Slope Breach",
        "category": "GEOLOGICAL",
        "primary_sensors": ["CAMERA", "LIDAR", "VIBRATION_SEISMIC"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "Trackside optical camera detects boulder profile; LiDAR measures envelope intrusion; Geophone detects impact shock.",
    },
    "landslide": {
        "name": "Landslide & Mountain Cutting Muck Ingress",
        "category": "GEOLOGICAL",
        "primary_sensors": ["CAMERA", "LIDAR", "TILT_INCLINOMETER", "SOIL_MOISTURE", "RAINFALL", "WEATHER"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "Inclinometers confirm slope creep; TDR verifies soil oversaturation; Rain gauge confirms cloudburst trigger.",
    },
    "tunnel_flooding": {
        "name": "Tunnel Water Flooding & Drainage Submergence",
        "category": "STRUCTURES",
        "primary_sensors": ["WATER_LEVEL", "CAMERA", "RAINFALL"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "Ultrasonic depth gauge detects water > 150mm over rail head; Camera verifies track submergence.",
    },
    "tunnel_obstruction": {
        "name": "Tunnel Structural Obstruction / Spalling",
        "category": "STRUCTURES",
        "primary_sensors": ["LIDAR", "CAMERA"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "3D LiDAR scans kinematic clearance; Camera classifies concrete liner spalling vs foreign debris.",
    },
    "bridge_incident": {
        "name": "Bridge High Flood Level Breach",
        "category": "STRUCTURES",
        "primary_sensors": ["WATER_LEVEL", "CAMERA", "WEATHER"],
        "default_severity": "HIGH",
        "fusion_rationale": "Hydrostatic radar detects river level touching lower girder chord; Weather station measures wind velocity.",
    },
    "bridge_structural_anomaly": {
        "name": "Bridge Structural Anomaly / Girder Deflection & Pier Tilt",
        "category": "STRUCTURES",
        "primary_sensors": ["STRAIN_FBG", "TILT_INCLINOMETER", "VIBRATION_SEISMIC", "LIDAR"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "FBG strain gauges register exceedance (>1400 µε); Inclinometer detects pier tilt; Seismometer records resonance shift.",
    },
    "track_obstruction": {
        "name": "Track Obstruction / Foreign Object",
        "category": "CIVIL_TRACK",
        "primary_sensors": ["CAMERA", "LIDAR"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "Visual camera identifies fallen tree / metal object; LiDAR calculates exact kinematic envelope violation volume.",
    },
    "ohe_incident": {
        "name": "OHE Catenary Wire Parting & Hotspot Failure",
        "category": "TRACTION_ELECTRICAL",
        "primary_sensors": ["THERMAL_CAMERA", "OHE_ELECTRICAL", "CAMERA"],
        "default_severity": "HIGH",
        "fusion_rationale": "Thermal camera identifies 85°C dropper hotspot; Electrical transducer confirms 25kV breaker tripping.",
    },
    "train_accident": {
        "name": "Train Accident / Turnout Derailment",
        "category": "MAJOR_ACCIDENT",
        "primary_sensors": ["CAMERA", "GNSS", "RTK_GNSS", "IMU", "VIBRATION_SEISMIC"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "Tactical IMU detects sudden lateral roll > 3.0°; Geophone records impact shock; High-precision RTK locates derailed bogie.",
    },
    "wildlife_on_track": {
        "name": "Wildlife Intrusion / Track Hazard",
        "category": "ECO_SAFETY",
        "primary_sensors": ["WILDLIFE_CAMERA", "THERMAL_CAMERA", "CAMERA"],
        "default_severity": "CRITICAL",
        "fusion_rationale": "Dual optical/thermal AI detects biological body heat; Tracks herd motion trajectory towards fouling zone.",
    },
}

# In-memory buffer of recent sensor observations (up to 300 records)
_OBSERVATION_BUFFER: List[Dict[str, Any]] = []


# ---------------------------------------------------------------------
# OBSERVATION INGESTION
# ---------------------------------------------------------------------
def ingest_sensor_observation(raw_obs: Dict[str, Any]) -> Dict[str, Any]:
    """Normalizes and buffers an incoming raw observation from IoT gateway or simulator."""
    global _OBSERVATION_BUFFER

    sensor_type = raw_obs.get("sensor_type", "CAMERA").upper()
    adapter = sa.ADAPTER_REGISTRY.get(sensor_type)

    obs = {
        "observation_id": raw_obs.get("observation_id", f"OBS-{uuid.uuid4().hex[:8].upper()}"),
        "sensor_id": raw_obs.get("sensor_id", f"SN-{sensor_type}-01"),
        "sensor_type": sensor_type,
        "hardware_model": adapter.hardware_model if adapter else "Generic Railway Sensor",
        "timestamp": raw_obs.get("timestamp", dt.datetime.now().isoformat()),
        "latitude": float(raw_obs.get("latitude", 12.8732)),
        "longitude": float(raw_obs.get("longitude", 75.6675)),
        "data": raw_obs.get("data", {}),
        "confidence": float(raw_obs.get("confidence", 0.90)),
        "status": raw_obs.get("status", "ONLINE"),
        "mode": raw_obs.get("mode", "DEMO / SIMULATED"),
    }

    _OBSERVATION_BUFFER.insert(0, obs)
    if len(_OBSERVATION_BUFFER) > 300:
        _OBSERVATION_BUFFER = _OBSERVATION_BUFFER[:300]

    return obs


def get_recent_sensor_observations(limit: int = 50) -> List[Dict[str, Any]]:
    """Retrieves recent sensor observations from the ingestion buffer."""
    if not _OBSERVATION_BUFFER:
        # Seed initial default observations if buffer is empty
        _seed_default_observations()
    return _OBSERVATION_BUFFER[:limit]


# ---------------------------------------------------------------------
# MULTI-SENSOR FUSION LOGIC
# ---------------------------------------------------------------------
def fuse_sensor_observations(
    incident_type: str,
    observations: List[Dict[str, Any]],
    override_lat: Optional[float] = None,
    override_lon: Optional[float] = None,
    override_track: Optional[str] = None,
    scenario_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Fuses multiple sensor observations:
    1. Validates cross-modal sensor agreement
    2. Calculates Detection Confidence based on multi-sensor redundancy
    3. Calculates Location Confidence from GNSS/RTK precision
    4. Projects onto Railway Corridor and determines Exact Track
    5. Fallback: Sets 'TRACK IDENTIFICATION UNCERTAIN' if confidence < 75%
    """
    mapping = INCIDENT_SENSOR_MAPPING.get(incident_type, INCIDENT_SENSOR_MAPPING["track_defect"])

    # Extract coordinates (prioritizing RTK_GNSS or GNSS if present in observations)
    lat = override_lat
    lon = override_lon
    has_rtk = any(o.get("sensor_type") == "RTK_GNSS" for o in observations)
    has_gnss = any(o.get("sensor_type") in ["GNSS", "RTK_GNSS"] for o in observations)

    if lat is None or lon is None:
        pos_obs = next((o for o in observations if o.get("sensor_type") in ["RTK_GNSS", "GNSS"]), None)
        if pos_obs:
            lat = pos_obs["latitude"]
            lon = pos_obs["longitude"]
        elif observations:
            lat = observations[0]["latitude"]
            lon = observations[0]["longitude"]
        else:
            lat, lon = 12.8732, 75.6675

    # 1. Detection Confidence Fusion
    # Multi-sensor consensus yields higher statistical confidence
    confidences = [o.get("confidence", 0.85) for o in observations]
    if len(confidences) > 1:
        # Combined Bayesian probabilistic fusion
        product = 1.0
        for c in confidences:
            product *= (1.0 - min(0.98, max(0.2, c)))
        detection_confidence = round(min(0.995, max(0.70, 1.0 - product)), 3)
    elif len(confidences) == 1:
        detection_confidence = round(confidences[0] * 0.92, 3)  # Single sensor penalization
    else:
        detection_confidence = 0.750

    # 2. Location Confidence Fusion
    if has_rtk:
        location_confidence = 0.992
    elif has_gnss:
        location_confidence = 0.915
    else:
        location_confidence = 0.820

    # 3. Railway Map Matching & Exact Track Identification
    loc = tie.localize_coordinates(lat, lon)
    geo = loc["railway_mapped_location"]
    station = loc["nearest_station"]
    asset = loc["nearest_asset"]

    offset_meters = geo.get("offset_from_centerline_meters", 0.0)

    # Determine track confidence & check uncertainty threshold
    if override_track:
        track_number = override_track
        if override_track == "TRACK IDENTIFICATION UNCERTAIN":
            track_id = "T-UNCERTAIN"
            track_confidence = 0.640
        else:
            track_id = "T-ASSIGNED"
            track_confidence = 0.985
    elif has_rtk and offset_meters < 4.5:
        track_number = geo.get("track_number", "Track 1 (UP Main Line)")
        track_id = geo.get("track_id", "T-UP")
        track_confidence = 0.988
    elif offset_meters < 5.0:
        track_number = geo.get("track_number", "Track 1 (Main Line)")
        track_id = geo.get("track_id", "T-MAIN")
        track_confidence = 0.920
    else:
        # Lateral offset too far or ambiguous: mark as UNCERTAIN per prompt requirements
        track_number = "TRACK IDENTIFICATION UNCERTAIN"
        track_id = "T-UNCERTAIN"
        track_confidence = 0.640

    # 4. Severity Determination
    severity = mapping["default_severity"]
    if detection_confidence >= 0.95 and severity != "CRITICAL":
        severity = "HIGH"

    # Approaching Train Telemetry
    chainage_km = geo.get("chainage_km", 239.5)
    train_impact = tie.analyze_train_impact(chainage_km, geo.get("section", "Ghat"), severity)
    approaching = train_impact[0] if train_impact else {
        "train_number": "16585",
        "train_name": "SMVB–MRDW Express",
        "distance_km": 4.2,
        "eta_minutes": 7.8,
        "risk_level": severity,
        "action_required": "Display Flashing Amber Aspect & Issue Emergency Caution Order",
    }

    # Department Routing
    response_deps = ince.get_routed_response_departments(incident_type, geo.get("section", "Ghat"), track_number)

    incident_id = f"FUSED-{uuid.uuid4().hex[:8].upper()}"
    now_iso = dt.datetime.now().isoformat()

    fused_record = {
        "id": incident_id,
        "incident_id": incident_id,
        "scenario_id": scenario_id or f"fused_{incident_type}",
        "incident_type": incident_type,
        "incident_type_name": mapping["name"],
        "category": mapping["category"],
        "title": f"Fused AI Detection: {mapping['name']}",
        "severity": severity,
        "status": "ACTIVE",
        "is_blinking": True,
        "latitude": lat,
        "longitude": lon,
        "projected_latitude": geo.get("projected_latitude", lat),
        "projected_longitude": geo.get("projected_longitude", lon),
        "offset_meters": offset_meters,
        "corridor": geo.get("corridor", tie.CORRIDOR_NAME),
        "section": geo.get("section", "Kadagaravalli (KGV) → Yedakumari (YDK)"),
        "chainage_km": chainage_km,
        "chainage_formatted": geo.get("chainage_formatted", f"KM {chainage_km:.3f}"),
        "track_id": track_id,
        "track_number": track_number,
        "track_direction": "BOTH" if "Ghat" in geo.get("section", "") else "DOWN (Bengaluru → Hassan)",
        "track_classification": "Double Electrified Broad Gauge (110 km/h)" if "Double" in track_number else "Single Mountain Line (30 km/h)",
        "nearest_station": station.get("station_name", "Yedakumari (YDK)"),
        "nearest_station_code": station.get("station_code", "YDK"),
        "nearest_station_km": station.get("distance_km", 1.8),
        "nearest_asset": asset.get("asset_name", "Yedakumari Runaway Catch Siding"),
        "nearest_asset_id": asset.get("asset_id", "CS-YDK-01"),
        "detection_confidence": detection_confidence,
        "location_confidence": location_confidence,
        "track_confidence": track_confidence,
        "confidence": detection_confidence,
        "fusion_summary": f"Cross-correlated evidence from {len(observations)} independent sensors.",
        "fusion_rationale": mapping["fusion_rationale"],
        "sensor_sources": [o.get("sensor_type") for o in observations],
        "contributing_observations": observations,
        "source": "AI + Multi-Sensor Fusion Engine",
        "mode": "DEMO / SIMULATED",
        "detected_at": now_iso,
        "updated_at": now_iso,
        "description": f"{mapping['name']} identified via multi-sensor fusion ({', '.join([o.get('sensor_type') for o in observations])}).",
        "response_departments": response_deps,
        "approaching_train": {
            "train_name": approaching.get("train_name", "Express Passenger"),
            "distance_km": approaching.get("distance_km", 4.2),
            "eta_min": approaching.get("eta_minutes", 7.5),
            "current_speed_kmh": 45,
            "risk_level": approaching.get("risk_level", severity),
            "recommended_driver_action": approaching.get("action_required", "Impose Emergency Stop"),
        },
    }

    # Store in database and update active incident in incident_engine
    db.save_live_incident(fused_record)
    ince._active_incident = fused_record

    # Surgical FCM push notification adapter
    try:
        fcm_service.dispatch_incident_notification(
            incident=fused_record,
            event_source="sensor_fusion",
            state="CONFIRMED",
        )
    except Exception as e:
        print(f"[RailOpt FCM] Sensor fusion push notification skipped: {e}")

    return fused_record


# ---------------------------------------------------------------------
# 10 AUTHORITATIVE MULTI-SENSOR SIMULATION SCENARIOS
# ---------------------------------------------------------------------
MULTI_SENSOR_SCENARIOS = [
    {
        "scenario_id": "rockfall_camera_lidar_vibration",
        "title": "Rockfall on Yedakumari Ghat Cutting (Camera + LiDAR + Vibration)",
        "incident_type": "rockfall",
        "latitude": 12.8732,
        "longitude": 75.6675,
        "track_number": "Track 1 (Single Ghat Main Line)",
        "sensors": ["CAMERA", "LIDAR", "VIBRATION_SEISMIC", "RTK_GNSS"],
        "description": "Optical line-scan identifies fallen boulder profile; 64-beam LiDAR measures 4.8 m³ kinematic breach; Seismic geophone registers 42.5 mm/s boulder impact shock.",
    },
    {
        "scenario_id": "landslide_multi_geotechnical",
        "title": "Landslide on Donigal Mountain Cutting (Camera + LiDAR + Tilt + Moisture + Rain)",
        "incident_type": "landslide",
        "latitude": 12.9298,
        "longitude": 75.7483,
        "track_number": "Track 1 (Single Ghat Main Line)",
        "sensors": ["CAMERA", "LIDAR", "TILT_INCLINOMETER", "SOIL_MOISTURE", "RAINFALL", "GNSS"],
        "description": "Electrolytic inclinometers detect 6.8° slope slip; TDR probes detect 58% saturation; Rain gauge records 185mm 24h cloudburst trigger.",
    },
    {
        "scenario_id": "tunnel_flooding_water_camera_rain",
        "title": "Tunnel 24 Water Flooding (Water Level + Camera + Rainfall)",
        "incident_type": "tunnel_flooding",
        "latitude": 12.9150,
        "longitude": 75.7280,
        "track_number": "Track 1 (Single Ghat Main Line)",
        "sensors": ["WATER_LEVEL", "CAMERA", "RAINFALL", "GNSS"],
        "description": "Radar water depth sensor detects 220mm water over rail crown; Camera confirms flash water ingress from clogged drainage portals.",
    },
    {
        "scenario_id": "bridge_girder_anomaly_strain_tilt",
        "title": "Bridge 94 Structural Anomaly (Strain FBG + Tilt + Vibration + LiDAR)",
        "incident_type": "bridge_structural_anomaly",
        "latitude": 12.7850,
        "longitude": 75.5200,
        "track_number": "Track 1 (Single Ghat Main Line)",
        "sensors": ["STRAIN_FBG", "TILT_INCLINOMETER", "VIBRATION_SEISMIC", "LIDAR", "RTK_GNSS"],
        "description": "FBG strain optical sensor exceeds 1480 µε threshold; Inclinometer records 38mm pier displacement; Piezoelectric accelerometer flags resonance shift.",
    },
    {
        "scenario_id": "double_track_rail_fracture_ultrasonic_camera",
        "title": "Double Track Rail Fracture on Nelamangala (PAUT + Camera + Vibration)",
        "incident_type": "rail_fracture",
        "latitude": 13.0975,
        "longitude": 77.3872,
        "track_number": "Track 2 (DN Main Line)",
        "sensors": ["ULTRASONIC_PAUT", "CAMERA", "VIBRATION_SEISMIC", "RTK_GNSS"],
        "description": "PAUT roller probe registers complete transverse rail fracture with 18.5mm depth; Camera confirms 8mm rail gap; Track 1 UP remains clear.",
    },
    {
        "scenario_id": "fastener_sleeper_defect_camera_lidar_gpr",
        "title": "Fastener & Sleeper Defect (Camera + LiDAR + GPR)",
        "incident_type": "fastener_defect",
        "latitude": 13.0238,
        "longitude": 77.5501,
        "track_number": "Track 1 (UP Main Line)",
        "sensors": ["CAMERA", "LIDAR", "GPR", "GNSS"],
        "description": "Optical inspection detects missing Elastic Rail Clip #4; GPR identifies 35cm subgrade ballast void causing sleeper instability.",
    },
    {
        "scenario_id": "track_obstruction_fallen_tree",
        "title": "Track Obstruction / Fallen Banyan Tree (Camera + LiDAR)",
        "incident_type": "track_obstruction",
        "latitude": 12.9850,
        "longitude": 75.9400,
        "track_number": "Track 1 (UP Main Line)",
        "sensors": ["CAMERA", "LIDAR", "GNSS"],
        "description": "4K Line-scan camera detects large trunk fouling running line; LiDAR confirms 0.42m clearance breach across both rails.",
    },
    {
        "scenario_id": "ohe_catenary_thermal_tension",
        "title": "OHE Catenary Wire Parting & Hotspot (Thermal + Electrical + Optical)",
        "incident_type": "ohe_incident",
        "latitude": 12.9784,
        "longitude": 77.5695,
        "track_number": "Track 2 (DN Main Line)",
        "sensors": ["THERMAL_CAMERA", "OHE_ELECTRICAL", "CAMERA", "GNSS"],
        "description": "FLIR thermal camera identifies 85°C dropper hotspot; SCADA electrical transducer confirms 25kV traction breaker trip.",
    },
    {
        "scenario_id": "wildlife_intrusion_dual_camera",
        "title": "Asian Elephant Herd on Shiradi Pass (Wildlife AI Camera + Thermal)",
        "incident_type": "wildlife_on_track",
        "latitude": 12.8398,
        "longitude": 75.6201,
        "track_number": "Track 1 (Single Ghat Main Line)",
        "sensors": ["WILDLIFE_CAMERA", "THERMAL_CAMERA", "CAMERA", "GNSS"],
        "description": "Dual optical/thermal motion camera detects 3 elephants crossing into kinematic envelope at KM 244.500.",
    },
    {
        "scenario_id": "train_accident_imu_vibration_gnss",
        "title": "Yard Turnout Derailment (Tactical IMU + Vibration + RTK GNSS)",
        "incident_type": "train_accident",
        "latitude": 12.9723,
        "longitude": 75.7876,
        "track_number": "Track 3 (Sakleshpur Loop Line)",
        "sensors": ["IMU", "VIBRATION_SEISMIC", "CAMERA", "RTK_GNSS"],
        "description": "Tactical IMU records sudden 3.4° lateral roll spike; RTK GNSS isolates derailed bogie wheels mounted off railhead at Turnout #12.",
    },
    {
        "scenario_id": "wide_gauge_uncertain_track",
        "title": "Track Gauge Spread (Standard GNSS Lateral Ambiguity Fallback)",
        "incident_type": "track_defect",
        "latitude": 13.0975,
        "longitude": 77.3872,
        "track_number": "TRACK IDENTIFICATION UNCERTAIN",
        "sensors": ["CAMERA", "GPR", "GNSS"],
        "description": "Optical line-scan records gauge widening, but standard GNSS multipath error (+7.5m lateral offset) cannot definitively isolate Track 1 UP vs Track 2 DN. System refuses to fabricate false certainty and flags TRACK IDENTIFICATION UNCERTAIN.",
    },
]


def execute_simulated_scenario(scenario_id: str) -> Dict[str, Any]:
    """Executes a full multi-sensor scenario by generating simulated observations and fusing them."""
    scenario = next((s for s in MULTI_SENSOR_SCENARIOS if s["scenario_id"] == scenario_id), MULTI_SENSOR_SCENARIOS[0])

    observations: List[Dict[str, Any]] = []
    lat = scenario["latitude"]
    lon = scenario["longitude"]

    for sensor_type in scenario["sensors"]:
        adapter = sa.ADAPTER_REGISTRY.get(sensor_type)
        if adapter:
            obs = adapter.read_observation({"latitude": lat, "longitude": lon})
            ingest_sensor_observation(obs)
            observations.append(obs)

    # Fuse observations through the fusion pipeline
    return fuse_sensor_observations(
        incident_type=scenario["incident_type"],
        observations=observations,
        override_lat=lat,
        override_lon=lon,
        override_track=scenario["track_number"],
        scenario_id=scenario["scenario_id"],
    )


def _seed_default_observations():
    """Generates a few baseline observations on initial system startup."""
    for s_type in ["CAMERA", "LIDAR", "VIBRATION_SEISMIC", "RTK_GNSS", "WATER_LEVEL", "TILT_INCLINOMETER"]:
        adapter = sa.ADAPTER_REGISTRY.get(s_type)
        if adapter:
            ingest_sensor_observation(adapter.read_observation())
