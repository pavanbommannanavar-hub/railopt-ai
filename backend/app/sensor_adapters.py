"""
RailOpt AI — Multi-Sensor Hardware-Ready Adapters & Observation Schema
=======================================================================
Provides generic, manufacturer-agnostic sensor adapter interfaces and normalized
observation schemas for physical and simulated railway sensors:

1. Optical Camera (RGB / RTSP stream / trolley / mast)
2. Thermal Camera (Infrared / hot axle / pantograph hotspot / wildlife)
3. LiDAR (3D point cloud / clearance profile / rockfall detection)
4. Standard GNSS (NMEA $GPGGA / GPS / GLONASS)
5. RTK GNSS (Carrier-phase differential / RTCM 3.x / centimeter accuracy)
6. IMU (6-axis gyro & accelerometer / bogie hunting / track twist)
7. GPR (Ground Penetrating Radar / sub-ballast voids & moisture)
8. Ultrasonic / PAUT (Phased Array Ultrasonic / rail fissures & breaks)
9. Water-Level Sensor (Ultrasonic & hydrostatic depth gauge)
10. Soil-Moisture Sensor (TDR soil moisture probes)
11. Tilt / Inclinometer (Dual-axis electrolytic inclinometer)
12. Strain Sensor (Fiber Bragg Grating FBG / girder & rail bending)
13. Vibration Sensor (Triaxial piezoelectric accelerometer / seismic)
14. Rainfall Sensor (Tipping-bucket optical / Ghat rainfall gauge)
15. Weather Station (Atmospheric pressure, wind, ambient temperature)
16. OHE Electrical Sensor (Contact wire tension, voltage, pantograph shock)
17. Wildlife Detection Camera (Optical + PIR motion / thermal AI trap)

Hardware Integration Protocols:
- RTSP / HTTP / WebRTC: Optical & Thermal Cameras
- NMEA 0183 / RTCM 3.3 / NTRIP: GNSS & RTK Positioning
- MQTT / Modbus TCP / REST: Environmental, Geotechnical & IoT Sensors
- ZeroMQ / Protobuf / UDP: High-frequency LiDAR & IMU Telemetry
"""

from __future__ import annotations
import abc
import uuid
import datetime as dt
from typing import Dict, Any, List, Optional


class SensorAdapter(abc.ABC):
    """Abstract base class for all physical and simulated railway sensor adapters."""

    def __init__(
        self,
        sensor_id: str,
        sensor_type: str,
        hardware_model: str,
        protocol: str,
        default_location: Dict[str, float],
        is_simulated: bool = True,
    ):
        self.sensor_id = sensor_id
        self.sensor_type = sensor_type
        self.hardware_model = hardware_model
        self.protocol = protocol
        self.default_location = default_location
        self.is_simulated = is_simulated
        self.status = "SIMULATED" if is_simulated else "ONLINE"
        self.last_seen: Optional[str] = dt.datetime.now().isoformat()

    @abc.abstractmethod
    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Reads or synthesizes a normalized sensor observation record."""
        pass

    def get_metadata(self) -> Dict[str, Any]:
        """Returns hardware metadata and integration protocol specification."""
        return {
            "sensor_id": self.sensor_id,
            "sensor_type": self.sensor_type,
            "hardware_model": self.hardware_model,
            "interface_protocol": self.protocol,
            "status": self.status,
            "mode": "DEMO / SIMULATED" if self.is_simulated else "LIVE / CONNECTED",
            "default_latitude": self.default_location.get("latitude"),
            "default_longitude": self.default_location.get("longitude"),
            "last_seen": self.last_seen,
        }


# ---------------------------------------------------------------------
# 17 CONCRETE SENSOR ADAPTERS
# ---------------------------------------------------------------------

class CameraAdapter(SensorAdapter):
    """High-resolution optical line-scan and trolley camera adapter."""
    def __init__(self, sensor_id: str = "CAM-TRK-01", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="CAMERA",
            hardware_model="Basler ace 4K GigE Line-Scan Track Imager",
            protocol="RTSP / GigE Vision / HTTP MJPEG",
            default_location={"latitude": 12.8732, "longitude": 75.6675},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "resolution": "3840x2160@60fps",
            "lighting_lux": 840,
            "bounding_boxes_detected": 1,
            "visual_anomaly_score": 0.94,
            "object_label": "Obstruction / Surface Defect",
            "frame_uri": "/assets/cv_samples/rail_crack_sample.jpg",
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=data.get("visual_anomaly_score", 0.92))


class ThermalCameraAdapter(SensorAdapter):
    """Long-wave infrared (LWIR) thermographic camera adapter."""
    def __init__(self, sensor_id: str = "THCAM-YDK-01", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="THERMAL_CAMERA",
            hardware_model="FLIR A700 Thermal Core (7.5 - 14 µm)",
            protocol="RTSP / GenICam / Modbus TCP",
            default_location={"latitude": 12.8732, "longitude": 75.6675},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "spot_temperature_c": 38.4,
            "ambient_delta_c": 14.2,
            "thermal_signature": "Biological Body Heat / Friction Spike",
            "is_hotspot": True,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.91)


class LidarAdapter(SensorAdapter):
    """3D solid-state kinematic envelope clearance LiDAR adapter."""
    def __init__(self, sensor_id: str = "LIDAR-CLR-02", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="LIDAR",
            hardware_model="Hesai Pandar64 Ultra-Dense 64-Beam LiDAR",
            protocol="UDP PointCloud2 / ROS2 / ZeroMQ",
            default_location={"latitude": 12.8732, "longitude": 75.6675},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "points_per_second": 1152000,
            "kinematic_envelope_fouled": True,
            "intrusion_volume_m3": 4.8,
            "clearance_distance_m": 0.42,
            "profile_deviation_mm": 185.0,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.96)


class GNSSAdapter(SensorAdapter):
    """Standard multi-constellation GNSS positioning adapter."""
    def __init__(self, sensor_id: str = "GNSS-SBC-HAS", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="GNSS",
            hardware_model="u-blox ZED-F9P Multi-Band GNSS Receiver",
            protocol="NMEA 0183 ($GPGGA, $GPRMC) / USB Serial",
            default_location={"latitude": 13.0975, "longitude": 77.3872},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "constellations": ["GPS", "GLONASS", "Galileo", "NavIC"],
            "satellites_tracked": 19,
            "hdop": 0.82,
            "fix_quality": "3D_FIX",
            "horizontal_accuracy_meters": 2.8,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.88)


class RTKAdapter(SensorAdapter):
    """High-precision carrier-phase RTK GNSS differential positioning adapter."""
    def __init__(self, sensor_id: str = "RTK-BASE-SKLR", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="RTK_GNSS",
            hardware_model="Trimble Alloy Geodetic RTK GNSS Reference Station",
            protocol="RTCM 3.3 / NTRIP Caster / TCP",
            default_location={"latitude": 12.8732, "longitude": 75.6675},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "rtk_mode": "FIXED_CARRIER_PHASE",
            "correction_age_seconds": 0.4,
            "baseline_length_km": 3.8,
            "horizontal_precision_cm": 1.2,
            "vertical_precision_cm": 1.8,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.992)


class IMUAdapter(SensorAdapter):
    """High-frequency 6-axis Inertial Measurement Unit adapter."""
    def __init__(self, sensor_id: str = "IMU-BOGIE-01", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="IMU",
            hardware_model="Analog Devices ADIS16490 Tactical Grade 6-DoF IMU",
            protocol="SPI / CAN Bus (J1939) / Serial",
            default_location={"latitude": 12.8732, "longitude": 75.6675},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "accel_x_g": 0.08,
            "accel_y_g": 0.62,
            "accel_z_g": 1.45,
            "yaw_rate_deg_s": 4.8,
            "pitch_deg": -2.1,
            "roll_deg": 3.4,
            "ride_index_sperling": 3.8,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.93)


class GPRAdapter(SensorAdapter):
    """Ground Penetrating Radar subgrade ballast scanner adapter."""
    def __init__(self, sensor_id: str = "GPR-BALLAST-03", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="GPR",
            hardware_model="IDS GeoRadar Rail-HiPave Dual-Frequency (400/900 MHz)",
            protocol="Ethernet TCP/IP / SEG-Y Format",
            default_location={"latitude": 13.0975, "longitude": 77.3872},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "antenna_center_freq_mhz": 900,
            "ballast_layer_depth_m": 0.35,
            "fouling_index": 48.2,
            "sub_ballast_void_detected": True,
            "moisture_pocket_detected": True,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.89)


class UltrasonicAdapter(SensorAdapter):
    """Phased Array Ultrasonic Testing (PAUT) continuous rail flaw detector adapter."""
    def __init__(self, sensor_id: str = "PAUT-USFD-08", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="ULTRASONIC_PAUT",
            hardware_model="Nordic Rail Scan PAUT 32-Channel Roller Probe",
            protocol="Proprietary USB / Industrial Ethernet A-Scan/B-Scan",
            default_location={"latitude": 13.0975, "longitude": 77.3872},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "channels_active": 32,
            "echo_gain_db": 42.0,
            "defect_type": "Transverse Weld Fissure / Rail Head Separation",
            "flaw_depth_mm": 18.5,
            "flaw_length_mm": 24.0,
            "is_condemning_limit": True,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.985)


class WaterLevelAdapter(SensorAdapter):
    """Ultrasonic & hydrostatic water level depth gauge adapter."""
    def __init__(self, sensor_id: str = "WTR-T24-01", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="WATER_LEVEL",
            hardware_model="Vega Vegapuls 64 Radar / Ultrasonic Hydrostatic Level",
            protocol="MQTT / 4-20mA HART / RS-485 Modbus",
            default_location={"latitude": 12.9150, "longitude": 75.7280},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "water_level_above_rail_mm": 220.0,
            "rate_of_rise_mm_hr": 35.0,
            "hfl_threshold_exceeded": True,
            "drain_status": "CHOKED_OVERFLOW",
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.97)


class SoilMoistureAdapter(SensorAdapter):
    """Time-Domain Reflectometry (TDR) soil moisture probe adapter."""
    def __init__(self, sensor_id: str = "SOIL-DOG-04", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="SOIL_MOISTURE",
            hardware_model="Campbell Scientific TDR200 Time-Domain Soil Sensor",
            protocol="SDI-12 / Modbus RTU / LoRaWAN",
            default_location={"latitude": 12.9298, "longitude": 75.7483},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "volumetric_water_content_pct": 58.4,
            "pore_water_pressure_kpa": 142.0,
            "saturation_level": "CRITICAL_OVERSATURATED",
            "slope_stability_factor": 0.84,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.91)


class TiltAdapter(SensorAdapter):
    """Dual-axis electrolytic inclinometer for slope cutting and bridge piers."""
    def __init__(self, sensor_id: str = "TILT-SLOPE-12", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="TILT_INCLINOMETER",
            hardware_model="Jewell Instruments Emerald Series Precision Inclinometer",
            protocol="RS-485 Modbus / 4-20mA / LoRaWAN",
            default_location={"latitude": 12.9298, "longitude": 75.7483},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "tilt_pitch_deg": 6.8,
            "tilt_roll_deg": 4.1,
            "displacement_delta_mm": 38.2,
            "warning_threshold_exceeded": True,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.94)


class StrainAdapter(SensorAdapter):
    """Fiber Bragg Grating (FBG) optical strain gauge adapter for bridge girders."""
    def __init__(self, sensor_id: str = "STRN-BR94-01", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="STRAIN_FBG",
            hardware_model="Micron Optics sm125 Optical Sensing Interrogator FBG",
            protocol="TCP/IP SCPI Commands / Optical Channel",
            default_location={"latitude": 12.7850, "longitude": 75.5200},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "microstrain_ue": 1480.0,
            "stress_mpa": 310.8,
            "fatigue_cycles_recorded": 1284500,
            "yield_limit_pct": 88.5,
            "girder_deflection_mm": 28.4,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.95)


class VibrationAdapter(SensorAdapter):
    """Triaxial piezoelectric accelerometer / acoustic seismic geophone adapter."""
    def __init__(self, sensor_id: str = "VIB-ROCK-44", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="VIBRATION_SEISMIC",
            hardware_model="PCB Piezotronics 356A32 High-Sensitivity Triaxial",
            protocol="IEPE / 24-bit ADC over MQTT / Industrial Ethernet",
            default_location={"latitude": 12.8732, "longitude": 75.6675},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "peak_particle_velocity_mm_s": 42.5,
            "frequency_hz": 18.2,
            "impact_energy_joules": 85000.0,
            "event_classification": "BOULDER_IMPACT_SEISMIC_SHOCK",
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.96)


class RainfallAdapter(SensorAdapter):
    """Tipping-bucket optical pulse rainfall precipitation gauge adapter."""
    def __init__(self, sensor_id: str = "RAIN-GHAT-02", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="RAINFALL",
            hardware_model="Vaisala RG13H Heated Tipping Bucket Precipitation Gauge",
            protocol="Pulse Counter / SDI-12 / LoRaWAN",
            default_location={"latitude": 12.9015, "longitude": 75.7142},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "rainfall_rate_mm_hr": 48.0,
            "cumulative_24h_mm": 185.0,
            "cumulative_48h_mm": 310.0,
            "flood_warning_level": "RED_ALERT",
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.93)


class WeatherAdapter(SensorAdapter):
    """Ultrasonic meteorological station adapter."""
    def __init__(self, sensor_id: str = "WX-STN-SKLR", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="WEATHER",
            hardware_model="Gill Instruments MaxiMet GMX500 Compact Weather Station",
            protocol="NMEA 0183 / RS-232 / MQTT",
            default_location={"latitude": 12.9723, "longitude": 75.7876},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "wind_speed_kmh": 68.0,
            "wind_gust_kmh": 92.0,
            "ambient_temp_c": 21.4,
            "relative_humidity_pct": 98.0,
            "barometric_pressure_hpa": 982.0,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.90)


class OHEAdapter(SensorAdapter):
    """25kV Traction catenary tension and electrical monitor adapter."""
    def __init__(self, sensor_id: str = "OHE-MON-114", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="OHE_ELECTRICAL",
            hardware_model="Siemens Sitras PRO / Alstom Traction Diagnostic Transducer",
            protocol="IEC 60870-5-104 / Modbus TCP / SCADA",
            default_location={"latitude": 12.9784, "longitude": 77.5695},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "voltage_kv": 0.0,
            "current_amperes": 0.0,
            "contact_wire_tension_kn": 2.4,
            "normal_tension_kn": 12.0,
            "dropper_continuity": "SEVERED",
            "breaker_tripped": True,
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.98)


class WildlifeDetectionCameraAdapter(SensorAdapter):
    """Dual optical and thermal AI motion-trap wildlife camera adapter."""
    def __init__(self, sensor_id: str = "WILD-CORR-09", is_simulated: bool = True):
        super().__init__(
            sensor_id=sensor_id,
            sensor_type="WILDLIFE_CAMERA",
            hardware_model="Browning Defender Wireless + FLIR Boson Core",
            protocol="LTE-M / MQTT / RTSP / Edge AI YOLO Inference",
            default_location={"latitude": 12.8732, "longitude": 75.6675},
            is_simulated=is_simulated,
        )

    def read_observation(self, override_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        data = {
            "species_detected": "Asian Elephant (Elephas maximus)",
            "herd_count": 3,
            "movement_heading_deg": 115,
            "distance_from_track_m": 4.5,
            "crossing_trajectory": "ENTERING_FOULING_ZONE",
        }
        if override_data:
            data.update(override_data)
        return _build_observation(self, data, confidence=0.94)


# ---------------------------------------------------------------------
# HELPER TO NORMALIZE SENSOR OBSERVATION
# ---------------------------------------------------------------------
def _build_observation(adapter: SensorAdapter, data: Dict[str, Any], confidence: float) -> Dict[str, Any]:
    return {
        "observation_id": f"OBS-{uuid.uuid4().hex[:8].upper()}",
        "sensor_id": adapter.sensor_id,
        "sensor_type": adapter.sensor_type,
        "hardware_model": adapter.hardware_model,
        "protocol": adapter.protocol,
        "timestamp": dt.datetime.now().isoformat(),
        "latitude": adapter.default_location.get("latitude", 12.8732),
        "longitude": adapter.default_location.get("longitude", 75.6675),
        "data": data,
        "confidence": confidence,
        "status": adapter.status,
        "mode": "DEMO / SIMULATED" if adapter.is_simulated else "LIVE / CONNECTED",
    }


# ---------------------------------------------------------------------
# ADAPTER REGISTRY SINGLETON
# ---------------------------------------------------------------------
ADAPTER_REGISTRY: Dict[str, SensorAdapter] = {
    "CAMERA": CameraAdapter(),
    "THERMAL_CAMERA": ThermalCameraAdapter(),
    "LIDAR": LidarAdapter(),
    "GNSS": GNSSAdapter(),
    "RTK_GNSS": RTKAdapter(),
    "IMU": IMUAdapter(),
    "GPR": GPRAdapter(),
    "ULTRASONIC_PAUT": UltrasonicAdapter(),
    "WATER_LEVEL": WaterLevelAdapter(),
    "SOIL_MOISTURE": SoilMoistureAdapter(),
    "TILT_INCLINOMETER": TiltAdapter(),
    "STRAIN_FBG": StrainAdapter(),
    "VIBRATION_SEISMIC": VibrationAdapter(),
    "RAINFALL": RainfallAdapter(),
    "WEATHER": WeatherAdapter(),
    "OHE_ELECTRICAL": OHEAdapter(),
    "WILDLIFE_CAMERA": WildlifeDetectionCameraAdapter(),
}


def get_all_sensor_adapters_metadata() -> List[Dict[str, Any]]:
    """Returns metadata for all 17 registered sensor adapters."""
    return [adapter.get_metadata() for adapter in ADAPTER_REGISTRY.values()]
