"""
RailOpt AI — AI Wildlife Track Safety & Train Safety Alert Engine
==================================================================
4th Pillar of RailOpt AI:
Detects wildlife entering or crossing railway tracks, projects exact railway
coordinates (Corridor, Section, Track, Chainage KM, Nearest Station), evaluates
approaching train collision hazard, generates instant Driver / Loco Pilot
Awareness Alerts, issues Intelligent Speed Advisories, and establishes
Early Warning Zones on the Leaflet railway map.

Safety Disclaimer:
- All generated telemetry is synthetic demonstration data representing the Western Ghats elephant corridor.
- The prototype functions as an operational decision-support tool and does NOT directly control real locomotives or physical signalling equipment.
"""

from __future__ import annotations
import math
import uuid
import json
import datetime as dt
from typing import Dict, Any, List, Optional, Tuple

from . import database as db
from . import track_inspection_engine as tie
from . import infrastructure_registry as infr
from . import fcm_service

# ---------------------------------------------------------------------
# WILDLIFE HOTSPOT REGISTRY (Western Ghats & SWR Mainline)
# ---------------------------------------------------------------------
DEFAULT_WILDLIFE_HOTSPOTS = [
    {
        "hotspot_id": "WLD-HOT-01",
        "name": "Bisle Ghat & Kemphole Elephant Sanctuary Corridor",
        "corridor": "Bengaluru – Hassan – Sakleshpur – Subrahmanya Road – Mangaluru",
        "section": "Kadagaravalli (KGV) → Yedakumari (YDK)",
        "start_km": 224.0,
        "end_km": 242.0,
        "primary_wildlife": "Asian Elephant (Elephas maximus), Gaur (Indian Bison), Leopard",
        "historical_sightings_count": 142,
        "seasonal_risk_index": 92.5,
        "recommended_speed_limit": 20,
        "description": "Critical migratory elephant corridor connecting Pushpagiri and Bisle reserve forests. Steep 1 in 50 mountain cutting slopes.",
    },
    {
        "hotspot_id": "WLD-HOT-02",
        "name": "Donigal Reserve Forest Crossing Pass",
        "corridor": "Bengaluru – Hassan – Sakleshpur – Subrahmanya Road – Mangaluru",
        "section": "Sakleshpur (SKLR) → Donigal (DOG)",
        "start_km": 214.0,
        "end_km": 219.0,
        "primary_wildlife": "Asian Elephant, Spotted Deer (Chital), Wild Boar",
        "historical_sightings_count": 88,
        "seasonal_risk_index": 84.0,
        "recommended_speed_limit": 25,
        "description": "Dense tropical moist deciduous canopy. Wildlife frequent trackside streams and natural water culverts.",
    },
    {
        "hotspot_id": "WLD-HOT-03",
        "name": "Siribagilu Valley Wildlife Corridor",
        "corridor": "Bengaluru – Hassan – Sakleshpur – Subrahmanya Road – Mangaluru",
        "section": "Yedakumari (YDK) → Siribagilu (SBG)",
        "start_km": 248.0,
        "end_km": 256.0,
        "primary_wildlife": "Wild Boar, Barking Deer (Muntjac), Indian Leopard",
        "historical_sightings_count": 64,
        "seasonal_risk_index": 78.0,
        "recommended_speed_limit": 25,
        "description": "High bamboo undergrowth near Tunnel #34 and Gundya river drainage viaducts.",
    },
    {
        "hotspot_id": "WLD-HOT-04",
        "name": "Kunigal Agro-Forest & Wetland Plains",
        "corridor": "Bengaluru – Hassan – Sakleshpur – Subrahmanya Road – Mangaluru",
        "section": "Nelamangala (NMGA) → Kunigal (KIGL)",
        "start_km": 66.0,
        "end_km": 72.0,
        "primary_wildlife": "Blackbuck, Spotted Deer, Wild Boar",
        "historical_sightings_count": 42,
        "seasonal_risk_index": 65.0,
        "recommended_speed_limit": 65,
        "description": "Agricultural buffer belt with open grassland grazing near Kunigal lake catchment.",
    },
]


def _ensure_hotspots_seeded():
    existing = db.fetch_wildlife_hotspots()
    if not existing:
        db.insert_wildlife_hotspots(DEFAULT_WILDLIFE_HOTSPOTS)


# ---------------------------------------------------------------------
# PRESET DEMO SCENARIOS
# ---------------------------------------------------------------------
PRESET_WILDLIFE_SCENARIOS = {
    "elephant_herd_crossing": {
        "title": "Asian Elephant Herd Crossing Track",
        "animal_type": "Asian Elephant (Herd of 4)",
        "direction_of_movement": "Crossing Track 2 from North Ridge toward Kemphole River",
        "latitude": 12.8732,
        "longitude": 75.6675,
        "confidence": 0.948,
        "source": "Thermal Optical CCTV Tower #C74 (Simulated)",
        "approaching_train": "Train 16585 SMVB–MRDW Express",
        "train_distance_km": 4.2,
        "train_speed_kmh": 30.0,
        "camera_bounding_box": [120, 95, 420, 390],
    },
    "spotted_deer_donigal": {
        "title": "Spotted Deer Herd Grazing on Track Cess",
        "animal_type": "Spotted Deer Herd (Chital - 8 Animals)",
        "direction_of_movement": "Grazing along Track 1 cess and shoulder ballast",
        "latitude": 12.9298,
        "longitude": 75.7483,
        "confidence": 0.915,
        "source": "Trackside AI Infrared Sensor Node #DOG-08 (Simulated)",
        "approaching_train": "Train 16512 Kannur–Bengaluru SF Express",
        "train_distance_km": 8.5,
        "train_speed_kmh": 35.0,
        "camera_bounding_box": [160, 140, 340, 290],
    },
    "wild_boar_kunigal": {
        "title": "Wild Boar Sounder Crossing Double Track",
        "animal_type": "Wild Boar Sounder (Group of 6)",
        "direction_of_movement": "Moving across Track 1 (UP Main Line) to agricultural field",
        "latitude": 13.0232,
        "longitude": 77.0345,
        "confidence": 0.887,
        "source": "Level Crossing IoT Camera #LC-42 (Simulated)",
        "approaching_train": "Train 12028 KSR Bengaluru Shatabdi Express",
        "train_distance_km": 18.2,
        "train_speed_kmh": 95.0,
        "camera_bounding_box": [180, 210, 310, 280],
    },
    "tusker_stationary": {
        "title": "Lone Bull Tusker Stationary on Rail Alignment",
        "animal_type": "Lone Adult Tusker Elephant",
        "direction_of_movement": "Stationary on center of Single Ghat Track near Tunnel 34",
        "latitude": 12.8398,
        "longitude": 75.6201,
        "confidence": 0.972,
        "source": "Forest Dept Acoustic & Thermal Pole #SBG-12 (Simulated)",
        "approaching_train": "Container Freight F-4412 (Mangaluru Port)",
        "train_distance_km": 2.8,
        "train_speed_kmh": 25.0,
        "camera_bounding_box": [110, 80, 440, 410],
    },
}


# ---------------------------------------------------------------------
# CORE WILDLIFE SAFETY SIMULATION & LOCALIZATION PIPELINE
# ---------------------------------------------------------------------
def simulate_wildlife_detection(
    scenario_id: Optional[str] = None,
    custom_lat: Optional[float] = None,
    custom_lon: Optional[float] = None,
    animal_type: Optional[str] = None,
    source: Optional[str] = None,
    custom_params: Optional[Dict[str, Any]] = None,
    **kwargs: Any,
) -> Dict[str, Any]:
    """
    Executes full Wildlife Detection pipeline:
    1. AI Detection & Classification (Elephant, Deer, Wild Boar)
    2. Geo-Spatial Railway Localization (Corridor, Section, Track, Chainage KM)
    3. Approaching Train Proximity & Collision ETA calculation
    4. Collision Risk Level Evaluation (CRITICAL, HIGH, MEDIUM, LOW)
    5. Loco Pilot Awareness Alert Generation ("LOCO ALERT SENT")
    6. Intelligent Speed Advisory Generation
    7. Early Warning Zone Perimeter Calculation
    8. Wildlife Hotspot Intelligence Score
    """
    _ensure_hotspots_seeded()

    params = custom_params or {}
    preset = PRESET_WILDLIFE_SCENARIOS.get(scenario_id or "elephant_herd_crossing", PRESET_WILDLIFE_SCENARIOS["elephant_herd_crossing"])

    lat = custom_lat if custom_lat is not None else params.get("latitude", preset["latitude"])
    lon = custom_lon if custom_lon is not None else params.get("longitude", preset["longitude"])
    animal = animal_type or params.get("animal_type") or preset["animal_type"]
    detect_source = source or params.get("source") or preset["source"]

    # 1. Geo-Spatial Railway Localization
    loc = tie.localize_coordinates(lat, lon)
    geo = loc["railway_mapped_location"]
    nearest_stn = loc["nearest_station"]
    chainage_km = geo["chainage_km"]

    # 2. Approaching Train Collision Analysis
    train_name = preset.get("approaching_train", "Train 16585 SMVB–MRDW Express")
    train_dist_km = float(preset.get("train_distance_km", 4.2))
    train_speed_kmh = float(preset.get("train_speed_kmh", 30.0))
    time_to_reach_min = round((train_dist_km / max(10.0, train_speed_kmh)) * 60.0, 1)

    # 3. Collision Risk Level Calculation
    is_elephant = "Elephant" in animal or "Tusker" in animal
    if is_elephant and train_dist_km <= 5.0:
        risk_level = "CRITICAL"
        warning_zone = "CRITICAL_ENCOUNTER_ZONE"
    elif train_dist_km <= 10.0:
        risk_level = "HIGH"
        warning_zone = "HIGH_RISK_WILDLIFE_ZONE"
    elif train_dist_km <= 20.0:
        risk_level = "MEDIUM"
        warning_zone = "WILDLIFE_MONITORING_ZONE"
    else:
        risk_level = "LOW"
        warning_zone = "NORMAL_SURVEILLANCE_ZONE"

    # 4. Intelligent Speed Advisory Generation
    speed_advisory = _generate_speed_advisory(
        animal=animal,
        chainage_km=chainage_km,
        track_number=geo["track_number"],
        train_speed_kmh=train_speed_kmh,
        train_dist_km=train_dist_km,
        risk_level=risk_level,
    )

    # 5. Driver / Loco Pilot Awareness Alert
    driver_alert_payload = _generate_driver_alert(
        train_name=train_name,
        animal=animal,
        section=geo["section"],
        track_number=geo["track_number"],
        chainage_formatted=geo["chainage_formatted"],
        train_dist_km=train_dist_km,
        time_to_reach_min=time_to_reach_min,
        risk_level=risk_level,
        speed_advisory=speed_advisory,
    )

    # 6. Simulated Sensor Telemetry
    raw_sensor_data = {
        "thermal_camera": {
            "image_url": "/assets/cv_samples/wildlife_thermal_sample.jpg",
            "bounding_box": preset.get("camera_bounding_box", [120, 95, 420, 390]),
            "body_heat_signature_c": 36.8,
            "biomass_estimate_kg": 3800 if is_elephant else 85,
            "model": "RailOpt-ThermalNet-Wildlife (YOLOv9-Edge)",
        },
        "seismic_vibration_ids": {
            "ground_vibration_hz": 14.2 if is_elephant else 6.8,
            "footfall_pattern": "RHYTHMIC_HERD_GAIT" if is_elephant else "UNEVEN_SCATTER",
            "confidence_pct": round(preset["confidence"] * 100, 1),
        },
        "early_warning_radii_meters": {
            "critical_encounter": 500,
            "high_risk": 2000,
            "monitoring": 5000,
        },
    }

    det_id = f"WILD-{uuid.uuid4().hex[:8].upper()}"
    now_iso = dt.datetime.now().isoformat()

    detection_record = {
        "id": det_id,
        "timestamp": now_iso,
        "animal_type": animal,
        "direction_of_movement": preset.get("direction_of_movement", "Crossing Track"),
        "risk_level": risk_level,
        "confidence": preset["confidence"],
        "latitude": lat,
        "longitude": lon,
        "corridor": geo["corridor"],
        "section": geo["section"],
        "track_id": geo["track_id"],
        "track_number": geo["track_number"],
        "chainage_km": chainage_km,
        "nearest_station": nearest_stn["station_name"],
        "approaching_train": train_name,
        "train_distance_km": train_dist_km,
        "train_speed_kmh": train_speed_kmh,
        "time_to_reach_min": time_to_reach_min,
        "driver_alert_status": "LOCO_ALERT_SENT",
        "speed_advisory": speed_advisory["advisory_text"],
        "warning_zone": warning_zone,
        "source": detect_source,
        "raw_sensor_data": raw_sensor_data,
        "status": "ACTIVE",
        "created_at": now_iso,
    }

    # Save record in database
    db.insert_wildlife_detection(detection_record)

    # 7. Wildlife Hotspot Intelligence Score
    hotspot_intelligence = compute_wildlife_hotspot_risk(chainage_km)

    # Surgical FCM push notification adapter for wildlife hazard
    try:
        wildlife_incident_payload = {
            "id": det_id,
            "incident_id": det_id,
            "incident_type": "wildlife_crossing",
            "incident_type_name": f"Wildlife Hazard: {animal}",
            "title": f"Wildlife Crossing: {animal} on {geo['track_number']}",
            "severity": risk_level,
            "animal_type": animal,
            "latitude": lat,
            "longitude": lon,
            "section": geo["section"],
            "chainage_km": chainage_km,
            "chainage_formatted": geo["chainage_formatted"],
            "track_id": geo["track_id"],
            "track_number": geo["track_number"],
            "track_direction": "BOTH",
            "nearest_station": nearest_stn.get("station_name", "Sakleshpur"),
            "nearest_station_code": nearest_stn.get("station_code", "SKLR"),
            "confidence": preset.get("confidence", 0.95),
            "detection_confidence": preset.get("confidence", 0.95),
            "approaching_train": {
                "train_name": train_name,
                "distance_km": train_dist_km,
                "eta_minutes": time_to_reach_min,
            },
        }
        fcm_service.dispatch_incident_notification(
            incident=wildlife_incident_payload,
            event_source="wildlife_ai",
            state="NEW",
        )
    except Exception as e:
        print(f"[RailOpt FCM] Wildlife push notification skipped: {e}")

    return {
        "status": "WILDLIFE_DETECTED_AND_ANALYZED",
        "detection": detection_record,
        "localization": loc,
        "driver_alert": driver_alert_payload,
        "intelligent_speed_advisory": speed_advisory,
        "early_warning_zone": {
            "current_zone": warning_zone,
            "critical_radius_m": 500,
            "high_risk_radius_m": 2000,
            "monitoring_radius_m": 5000,
            "affected_track": geo["track_number"],
        },
        "hotspot_intelligence": hotspot_intelligence,
        "four_pillars_architecture": {
            "pillar_1": "MAINTENANCE OPTIMIZATION (TMS/SMMS/TDMS -> AI Priority -> CP-SAT)",
            "pillar_2": "OPERATIONS OPTIMIZATION (Train Conflicts -> Dynamic Pathing -> Platform Plan)",
            "pillar_3": "EMERGENCY RESPONSE OS (Incident Detection -> Safety Bubble -> Rescue)",
            "pillar_4": "WILDLIFE TRACK SAFETY (AI Detection -> Exact Location -> Train Risk -> Driver Alert -> Speed Advisory)",
            "umbrella": "AUTONOMOUS NETWORK RECOVERY",
        },
        "official_motto": (
            "RailOpt AI doesn't simply detect a railway problem. It identifies where the problem is, "
            "which track and asset are affected, which trains are at risk, whether wildlife is entering "
            "the corridor, who must be alerted, and how the railway can safely respond and recover."
        ),
    }


def _generate_speed_advisory(
    animal: str, chainage_km: float, track_number: str,
    train_speed_kmh: float, train_dist_km: float, risk_level: str
) -> Dict[str, Any]:
    """Generates situational intelligent speed advisory for authorized railway crew."""
    is_ghat = 208.0 <= chainage_km <= 263.0

    if risk_level == "CRITICAL":
        target_speed = 15 if is_ghat else 30
        advisory_type = "EMERGENCY_SLOW_DOWN_ADVISORY"
        instructions = [
            f"IMMEDIATE DECELERATION: Restrict locomotive speed from {int(train_speed_kmh)} km/h to max {target_speed} km/h.",
            "Sound continuous rhythmic whistling/horn (long blasts) to deter animals off the track alignment.",
            "Switch locomotive twin-beam headlamp to high-intensity mode.",
            "Be prepared to stop short of any obstruction within clear sight distance.",
            "Section Controller informed; hold following trains at upstream outer signals.",
        ]
        text = f"CRITICAL SLOW-DOWN ADVISORY: Reduce to {target_speed} km/h immediately • Continuous whistling • High beam"
    elif risk_level == "HIGH":
        target_speed = 20 if is_ghat else 45
        advisory_type = "CAUTION_SPEED_RESTRICTION"
        instructions = [
            f"REDUCE SPEED: Restrict speed to {target_speed} km/h until clearing KM {int(chainage_km)}.",
            "Maintain sharp visual lookout on curves and cutting slopes.",
            "Sound warning horn at 15-second intervals.",
        ]
        text = f"CAUTION ADVISORY: Restrict speed to {target_speed} km/h • Sharp lookout on curves"
    else:
        target_speed = int(train_speed_kmh)
        advisory_type = "AWARENESS_MONITORING"
        instructions = [
            "Maintain normal sectional speed with elevated trackside vigilance.",
            "Forest department elephant trackers deployed along corridor.",
        ]
        text = "MONITORING ADVISORY: Maintain trackside vigilance • Normal sectional speed"

    return {
        "advisory_type": advisory_type,
        "target_speed_kmh": target_speed,
        "current_speed_kmh": train_speed_kmh,
        "advisory_text": text,
        "operational_instructions": instructions,
        "crew_instructions": instructions,
        "regulatory_standard": "Per SWR G&SR Chapter X & Forest Department Elephant Corridor Protocol",
    }


def _generate_driver_alert(
    train_name: str, animal: str, section: str, track_number: str,
    chainage_formatted: str, train_dist_km: float, time_to_reach_min: float,
    risk_level: str, speed_advisory: Dict[str, Any]
) -> Dict[str, Any]:
    """Simulates loco pilot cab display notification & control room dispatch."""
    return {
        "alert_title": f"🚨 WILDLIFE DETECTED ON {track_number.upper()} AHEAD",
        "train_target": train_name,
        "approaching_train": train_name,
        "train_distance_km": train_dist_km,
        "train_speed_kmh": speed_advisory.get("current_speed_kmh", 30.0),
        "eta_minutes": time_to_reach_min,
        "crew_instructions": speed_advisory.get("operational_instructions", []),
        "telemetry": {
            "animal_detected": animal,
            "exact_location": f"{section} ({chainage_formatted})",
            "track": track_number,
            "distance_ahead": f"{train_dist_km} km",
            "time_to_reach": f"{time_to_reach_min} minutes",
            "risk_level": risk_level,
        },
        "loco_cab_display": {
            "status": "LOCO ALERT SENT",
            "transmitted_at": dt.datetime.now().strftime("%H:%M:%S"),
            "audio_chime": "HIGH_PRIORITY_PULSE_CHIME",
            "visual_banner": f"⚠️ WILDLIFE AHEAD — {animal.upper()} ON {track_number.upper()}",
            "driver_action": speed_advisory["advisory_text"],
        },
        "control_room_status": {
            "mysuru_control_notified": True,
            "station_master_station": section.split("→")[0].strip(),
            "forest_dept_picket_alerted": True,
            "caution_order_issued": risk_level in ["CRITICAL", "HIGH"],
        },
    }


# ---------------------------------------------------------------------
# WILDLIFE HOTSPOT RISK INTELLIGENCE CALCULATOR
# ---------------------------------------------------------------------
def compute_wildlife_hotspot_risk(chainage_km: float, time_of_day: Optional[str] = None) -> Dict[str, Any]:
    """
    Calculates 0-100 Wildlife Risk Index based on:
    - Proximity to known reserve forest migratory corridors
    - Time of day (wildlife crossings peak during dawn 05:00-08:00 and dusk/night 18:00-04:00)
    - Seasonal rainfall / vegetation index
    """
    _ensure_hotspots_seeded()
    hotspots = db.fetch_wildlife_hotspots()

    matching_hotspot = None
    min_dist_km = float("inf")

    for h in hotspots:
        if h["start_km"] <= chainage_km <= h["end_km"]:
            matching_hotspot = h
            min_dist_km = 0.0
            break
        dist = min(abs(chainage_km - h["start_km"]), abs(chainage_km - h["end_km"]))
        if dist < min_dist_km:
            min_dist_km = dist
            matching_hotspot = h

    now = dt.datetime.now()
    hour = now.hour
    if time_of_day:
        tod = time_of_day.upper()
        if "NIGHT" in tod or "DUSK" in tod:
            hour = 21
        elif "DAWN" in tod:
            hour = 6
        elif "DAY" in tod:
            hour = 12

    # Diurnal movement multiplier: peak crossing at dawn and dusk/night
    if 18 <= hour or hour <= 6:
        diurnal_factor = 1.25  # Night peak
        time_band = "NIGHT / CREPUSCULAR (PEAK CROSSING HOURS)"
    elif 6 < hour <= 9:
        diurnal_factor = 1.10  # Dawn foraging
        time_band = "DAWN TRANSIT WINDOW"
    else:
        diurnal_factor = 0.85  # Day valley resting
        time_band = "DAYTIME CANOPY RESTING"

    base_risk = matching_hotspot["seasonal_risk_index"] if matching_hotspot else 40.0
    if min_dist_km > 0:
        base_risk = max(20.0, base_risk - min_dist_km * 3.5)

    risk_score = round(min(100.0, base_risk * diurnal_factor), 1)

    if risk_score >= 80:
        classification = "CRITICAL_WILDLIFE_ZONE"
    elif risk_score >= 60:
        classification = "ELEVATED_MIGRATORY_RISK"
    elif risk_score >= 40:
        classification = "MODERATE_CROSSING_RISK"
    else:
        classification = "LOW_RISK"

    return {
        "wildlife_risk_score": risk_score,
        "classification": classification,
        "nearest_hotspot": matching_hotspot,
        "distance_to_hotspot_km": round(min_dist_km, 1),
        "time_band": time_band,
        "mitigation_features": [
            "Optical Thermal CCTV Towers (every 1.5 km in Bisle Ghat)",
            "Wayside Seismic Geophone Sensors (Elephant footfall detector)",
            "Solar Audio Deterrent Repellers (Honeybee frequency generator)",
            "Automated Caution Order Generator for approaching Loco Pilots",
        ],
    }


# ---------------------------------------------------------------------
# BRIDGES TO EMERGENCY RESPONSE & OPERATIONS OPTIMIZATION
# ---------------------------------------------------------------------
def notify_loco_pilot(detection_id: str) -> Dict[str, Any]:
    """Simulates sending driver awareness alert to locomotive cab telemetry."""
    det = db.fetch_wildlife_detection_by_id(detection_id)
    if not det:
        return {"error": "Detection not found"}

    db.update_wildlife_status(detection_id, status="ALERTED", driver_alert_status="LOCO_ALERT_CONFIRMED")
    return {
        "status": "LOCO_ALERT_CONFIRMED",
        "detection_id": detection_id,
        "message": f"Loco pilot awareness alert delivered to {det['approaching_train']}. Crew acknowledged speed advisory.",
    }


def protect_wildlife_corridor(detection_id: str) -> Dict[str, Any]:
    """Engages corridor caution order and Emergency Response OS Safety Bubble."""
    det = db.fetch_wildlife_detection_by_id(detection_id)
    if not det:
        return {"error": "Detection not found"}

    now_iso = dt.datetime.now().isoformat()
    alert_id = f"ALERT-WILD-{det['id'][-6:]}"

    # Insert into emergency_alerts table
    with db.get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO emergency_alerts (
                id, alert_id, incident_id, alert_type, severity,
                title, message, location, station, route,
                affected_trains, latitude, longitude, created_at,
                created_by, status, requires_acknowledgement, immediate_action,
                station_master_status, sla_seconds
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                alert_id,
                alert_id,
                det["id"],
                "WILDLIFE_TRACK_CROSSING",
                det["risk_level"],
                f"🐘 WILDLIFE SAFETY ALERT: {det['animal_type'].upper()}",
                f"{det['animal_type']} detected on {det['track_number']} ({det['section']}). Approaching: {det['approaching_train']}. Speed Advisory: {det['speed_advisory']}.",
                f"{det['section']} (KM {det['chainage_km']:.3f})",
                det["nearest_station"],
                det["corridor"],
                json.dumps([{"train": det["approaching_train"], "distance_km": det["train_distance_km"]}]),
                float(det["latitude"]),
                float(det["longitude"]),
                now_iso,
                "AI Wildlife Track Safety Vision",
                "TRIGGERED",
                1,
                "RESTRICT SPEED • SOUND CONTINUOUS HORN • HOLD FOLLOWING TRAFFIC",
                "PENDING_ACKNOWLEDGEMENT",
                14,
            ),
        )

    db.update_wildlife_status(detection_id, status="CORRIDOR_PROTECTED")

    return {
        "status": "CORRIDOR_PROTECTION_ENGAGED",
        "alert_id": alert_id,
        "actions_executed": [
            f"Loco Pilot Awareness Alert dispatched to {det['approaching_train']}",
            f"Intelligent Speed Advisory imposed on {det['track_number']}",
            f"Safety Bubble buffer active around KM {det['chainage_km']:.3f}",
            f"Station Master ({det['nearest_station']}) and Forest Guard alert dispatched",
        ],
        "message": f"Wildlife corridor protection engaged for {det['animal_type']} on {det['track_number']}.",
    }
