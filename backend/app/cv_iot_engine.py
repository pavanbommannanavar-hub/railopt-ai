"""
RailOpt AI — Computer Vision, IoT Sensor Telemetry & Drone Ingestion Architecture
===================================================================================
Provides clean provider interfaces and prototype simulation models for:
1. Computer Vision: Track flaw detection, missing elastic rail clips (ERC), OHE dropper fatigue,
   ballast voiding, bridge pier visual cracks, tunnel seepage.
2. IoT Telemetry: Wayside track vibration (accelerometers), tilt inclinometers, catenary tension,
   rail surface temperature, acoustic rockfall seismometers, water level ultrasonic sensors.
3. Drone / Inspection Vehicle Ingestion: Aerial corridor ortho-imagery, LiDAR clearance envelopes.

Data Reality Standards:
- ALL records generated here are marked explicitly as 'SIMULATION'.
- ALL AI-assisted detections are non-commanding decision support requiring authorized human
  verification (e.g., Senior Section Engineer / P-Way Inspector sign-off).
"""

from __future__ import annotations
import uuid
import datetime as dt
from typing import Dict, Any, List, Optional
from . import database as db

# ---------------------------------------------------------------------
# INITIAL MOCK / SEED DATA FOR DEMO PURPOSES
# ---------------------------------------------------------------------
DEFAULT_INSPECTION_RECORDS = [
    {
        "inspection_id": "INSP-CV-2026-081",
        "asset_id": "TRK-SBC-01",
        "asset_type": "Track Section",
        "inspection_type": "Track Inspection Trolley — High-Res Camera",
        "location_km": 14.8,
        "defect_detected": "Transverse Rail Head Micro-Fissure (USFD verified)",
        "severity": "CRITICAL",
        "confidence": 0.942,
        "image_url": "/assets/cv_samples/rail_crack_sample.jpg",
        "timestamp": (dt.datetime.now() - dt.timedelta(hours=2, minutes=15)).isoformat(),
        "verification_status": "REQUIRES_HUMAN_INSPECTION",
        "requires_human_approval": 1,
    },
    {
        "inspection_id": "INSP-CV-2026-082",
        "asset_id": "TRK-HAS-03",
        "asset_type": "Fastener Assembly",
        "inspection_type": "Drone Aerial Corridor Sweep",
        "location_km": 68.2,
        "defect_detected": "Missing Elastic Rail Clip (ERC) #4 & Displaced Rubber Pad",
        "severity": "HIGH",
        "confidence": 0.915,
        "image_url": "/assets/cv_samples/missing_clip_sample.jpg",
        "timestamp": (dt.datetime.now() - dt.timedelta(hours=5, minutes=40)).isoformat(),
        "verification_status": "REQUIRES_HUMAN_INSPECTION",
        "requires_human_approval": 1,
    },
    {
        "inspection_id": "INSP-CV-2026-083",
        "asset_id": "OHE-MAST-142",
        "asset_type": "25kV Traction Mast",
        "inspection_type": "Loco-Mounted Roof Thermal & Optical Camera",
        "location_km": 112.5,
        "defect_detected": "OHE Dropper Wire Fatigue & 4.2° Catenary Mast Tilt",
        "severity": "MODERATE",
        "confidence": 0.887,
        "image_url": "/assets/cv_samples/ohe_dropper_sample.jpg",
        "timestamp": (dt.datetime.now() - dt.timedelta(hours=9, minutes=10)).isoformat(),
        "verification_status": "REQUIRES_HUMAN_INSPECTION",
        "requires_human_approval": 1,
    },
    {
        "inspection_id": "INSP-CV-2026-084",
        "asset_id": "TUNNEL-T22",
        "asset_type": "Ghat Tunnel Structure",
        "inspection_type": "Tunnel Inspection Vehicle LiDAR & Multi-Spectral",
        "location_km": 74.2,
        "defect_detected": "Seepage Infiltration & Crown Concrete Spalling (Zone 4)",
        "severity": "HIGH",
        "confidence": 0.931,
        "image_url": "/assets/cv_samples/tunnel_seepage_sample.jpg",
        "timestamp": (dt.datetime.now() - dt.timedelta(hours=14, minutes=30)).isoformat(),
        "verification_status": "VERIFIED_BY_SSE_CIVIL",
        "requires_human_approval": 0,
    },
    {
        "inspection_id": "INSP-CV-2026-085",
        "asset_id": "BRG-92-PIER",
        "asset_type": "Major River Bridge",
        "inspection_type": "Drone Under-Girder Gimbal Camera",
        "location_km": 79.5,
        "defect_detected": "Pier Masonry Micro-Fracture near High-Flood Scour Line",
        "severity": "MODERATE",
        "confidence": 0.865,
        "image_url": "/assets/cv_samples/bridge_pier_sample.jpg",
        "timestamp": (dt.datetime.now() - dt.timedelta(hours=22, minutes=5)).isoformat(),
        "verification_status": "REQUIRES_HUMAN_INSPECTION",
        "requires_human_approval": 1,
    },
]

DEFAULT_SENSOR_TELEMETRY = [
    {
        "sensor_id": "IOT-VIB-01",
        "asset_id": "TRK-SBC-01",
        "sensor_type": "Track Vertical Vibration (Tri-axial Accelerometer)",
        "location_km": 14.8,
        "value": 3.82,
        "unit": "m/s²",
        "normal_range_min": 0.5,
        "normal_range_max": 2.5,
        "anomaly_detected": 1,
        "status": "ELEVATED_VIBRATION",
        "timestamp": dt.datetime.now().isoformat(),
    },
    {
        "sensor_id": "IOT-TILT-04",
        "asset_id": "SLP-YDK-04",
        "sensor_type": "Slope Inclinometer (Landslide Monitoring)",
        "location_km": 74.2,
        "value": 4.8,
        "unit": "mm displacement",
        "normal_range_min": 0.0,
        "normal_range_max": 3.0,
        "anomaly_detected": 1,
        "status": "UNSTABLE_SLOPE_MOVEMENT",
        "timestamp": dt.datetime.now().isoformat(),
    },
    {
        "sensor_id": "IOT-OHE-TENS",
        "asset_id": "OHE-CAT-234",
        "sensor_type": "25kV Catenary Wire Tension Sensor",
        "location_km": 234.0,
        "value": 980.0,
        "unit": "kgf",
        "normal_range_min": 950.0,
        "normal_range_max": 1050.0,
        "anomaly_detected": 0,
        "status": "NORMAL_TENSION",
        "timestamp": dt.datetime.now().isoformat(),
    },
    {
        "sensor_id": "IOT-TEMP-RAIL",
        "asset_id": "TRK-HAS-02",
        "sensor_type": "Continuous Welded Rail (CWR) Temperature Probe",
        "location_km": 88.0,
        "value": 58.4,
        "unit": "°C",
        "normal_range_min": 10.0,
        "normal_range_max": 55.0,
        "anomaly_detected": 1,
        "status": "HIGH_TEMPERATURE_DESTRUCTIVE_STRESS",
        "timestamp": dt.datetime.now().isoformat(),
    },
    {
        "sensor_id": "IOT-WL-BRG92",
        "asset_id": "BRG-92-RIVER",
        "sensor_type": "Ultrasonic River Water Level & Scour Telemetry",
        "location_km": 79.5,
        "value": 14.2,
        "unit": "meters above bed",
        "normal_range_min": 2.0,
        "normal_range_max": 16.0,
        "anomaly_detected": 0,
        "status": "NORMAL_FLOW",
        "timestamp": dt.datetime.now().isoformat(),
    },
    {
        "sensor_id": "IOT-ACOU-ROCK",
        "asset_id": "YDK-CUT-74",
        "sensor_type": "Acoustic Seismometer (Falling Boulder Detector)",
        "location_km": 74.2,
        "value": 142.0,
        "unit": "kJ Impact Energy",
        "normal_range_min": 0.0,
        "normal_range_max": 50.0,
        "anomaly_detected": 1,
        "status": "ROCKFALL_IMPACT_ALERT",
        "timestamp": dt.datetime.now().isoformat(),
    },
]


def _ensure_seed_records():
    recs = db.fetch_inspection_records(limit=5)
    if not recs:
        for r in DEFAULT_INSPECTION_RECORDS:
            db.insert_inspection_record(r)
    telemetry = db.fetch_sensor_telemetry()
    if not telemetry:
        for s in DEFAULT_SENSOR_TELEMETRY:
            db.insert_sensor_telemetry(s)


# ---------------------------------------------------------------------
# SERVICE METHODS
# ---------------------------------------------------------------------
def get_all_inspections() -> List[Dict[str, Any]]:
    _ensure_seed_records()
    return db.fetch_inspection_records(limit=50)


def get_all_sensors() -> List[Dict[str, Any]]:
    _ensure_seed_records()
    return db.fetch_sensor_telemetry()


def simulate_inspection_scan(asset_id: str, inspection_type: str = "Trolley High-Res Optical") -> Dict[str, Any]:
    """Generates an AI-assisted computer vision inspection report for a target asset."""
    _ensure_seed_records()
    new_id = f"INSP-CV-{uuid.uuid4().hex[:6].upper()}"

    defects = [
        ("Rail Squat & Gauge Corner Cracking", "HIGH", 0.923),
        ("Fastener Loosening / Clip Displacement", "MODERATE", 0.894),
        ("Ballast Fouling / Subgrade Pumping", "MODERATE", 0.876),
        ("OHE Mast Insulator Flashover Dust Coating", "LOW", 0.812),
        ("Vegetation Encroaching within 2.5m Infringement Zone", "HIGH", 0.951),
    ]
    import random
    defect, sev, conf = random.choice(defects)

    rec = {
        "inspection_id": new_id,
        "asset_id": asset_id,
        "asset_type": "Railway Infrastructure Asset",
        "inspection_type": inspection_type,
        "location_km": round(random.uniform(10.0, 180.0), 1),
        "defect_detected": defect,
        "severity": sev,
        "confidence": conf,
        "image_url": "/assets/cv_samples/simulated_scan.jpg",
        "timestamp": dt.datetime.now().isoformat(),
        "verification_status": "REQUIRES_HUMAN_INSPECTION",
        "requires_human_approval": 1,
    }
    db.insert_inspection_record(rec)
    return {
        "status": "SCAN_COMPLETED",
        "record": rec,
        "safety_advisory": (
            f"AI detection confidence: {round(conf * 100, 1)}%. "
            "Per Railway Safety Protocol (IRPWM Sec 6), this finding must be confirmed on-site by a qualified Section Engineer before imposing caution orders or booking emergency blocks."
        ),
        "disclaimer": "SIMULATED COMPUTER VISION INGESTION. No live camera feed connected.",
    }


def record_sensor_reading(sensor_id: str, value: float) -> Dict[str, Any]:
    """Evaluates telemetry value against configured safety thresholds."""
    _ensure_seed_records()
    sensors = db.fetch_sensor_telemetry()
    target = next((s for s in sensors if s["sensor_id"] == sensor_id), None)
    if not target:
        return {"error": "Sensor not found"}

    is_anomaly = value < target["normal_range_min"] or value > target["normal_range_max"]
    status = "THRESHOLD_EXCEEDED" if is_anomaly else "NORMAL_TELEMETRY"

    updated = {
        **target,
        "value": round(value, 2),
        "anomaly_detected": 1 if is_anomaly else 0,
        "status": status,
        "timestamp": dt.datetime.now().isoformat(),
    }
    db.insert_sensor_telemetry(updated)
    return {
        "sensor_id": sensor_id,
        "value": value,
        "unit": target["unit"],
        "is_anomaly": is_anomaly,
        "status": status,
        "updated_at": updated["timestamp"],
    }
