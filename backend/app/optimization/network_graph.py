"""
RailOpt AI — Railway Corridor Network Graph & Cascade Risk Engine
==================================================================
Models the South Western Railway (SWR) corridor:
Bengaluru (SBC) → Hassan (HAS) → Sakleshpur (SKLR) → Western Ghats → Subrahmanya Road (SBHR) → Mangaluru (MAQ)
as a topological directed graph with multi-layer dependencies:

Entities:
- Stations (Junctions, Loop Sidings, Banker Locomotive Sheds)
- Track Segments & Block Sections (Double-line plains, Single-line 1:50 steep Ghats)
- Bridges, Tunnels, Viaducts
- 25kV AC Overhead Equipment (OHE) Feeding Sectors & Neutral Sections
- Signalling & Electronic Interlocking (EI) nodes & Track Circuits
- Trains (Passenger, Express, Superfast, Freight)

Cascade Risk Propagation Model:
    Asset Degradation / Defect
               ↓
    Temporary Speed Restriction (TSR / Caution Order)
               ↓
    Primary Train Transit Delay
               ↓
    Headway Breach & Following Train Conflict
               ↓
    Station Loop Siding Congestion (Sakleshpur / Subrahmanya Road)
               ↓
    Downstream Cascade Network Delay & Platform Holding

Decision-Support Only: Algorithmic simulation based on physical railway headway equations.
"""

from __future__ import annotations
import math
import datetime as dt
from typing import Dict, Any, List, Optional, Tuple, Set


# ---------------------------------------------------------------------
# TOPOLOGICAL CORRIDOR NODES & ATTRIBUTES
# ---------------------------------------------------------------------
CORRIDOR_STATION_NODES = [
    {"code": "SBC", "name": "KSR Bengaluru City", "km": 0.0, "lines": 10, "loops": 14, "is_junction": True, "ohe_zone": "SBC_SUB"},
    {"code": "YPR", "name": "Yesvantpur Jn", "km": 5.8, "lines": 6, "loops": 8, "is_junction": True, "ohe_zone": "SBC_SUB"},
    {"code": "NMGA", "name": "Nelamangala", "km": 27.5, "lines": 2, "loops": 3, "is_junction": False, "ohe_zone": "KIGL_FP"},
    {"code": "KIGL", "name": "Kunigal", "km": 72.0, "lines": 2, "loops": 3, "is_junction": False, "ohe_zone": "KIGL_FP"},
    {"code": "SBGA", "name": "Shravanabelagola", "km": 138.0, "lines": 2, "loops": 3, "is_junction": False, "ohe_zone": "HAS_TSS"},
    {"code": "HAS", "name": "Hassan Junction", "km": 180.0, "lines": 4, "loops": 6, "is_junction": True, "ohe_zone": "HAS_TSS"},
    {"code": "ALUR", "name": "Alur", "km": 194.0, "lines": 2, "loops": 3, "is_junction": False, "ohe_zone": "SKLR_FP"},
    {"code": "SKLR", "name": "Sakleshpur", "km": 214.0, "lines": 3, "loops": 6, "is_junction": True, "banker_shed": True, "ohe_zone": "SKLR_FP"},
    {"code": "DOG", "name": "Donigal", "km": 222.0, "lines": 1, "loops": 2, "is_junction": False, "is_ghat": True, "ohe_zone": "GHAT_SEC"},
    {"code": "KGV", "name": "Kadagaravalli", "km": 231.0, "lines": 1, "loops": 2, "is_junction": False, "is_ghat": True, "ohe_zone": "GHAT_SEC"},
    {"code": "YDK", "name": "Yedakumari", "km": 242.0, "lines": 1, "loops": 2, "is_junction": False, "is_ghat": True, "ohe_zone": "GHAT_SEC"},
    {"code": "SBG", "name": "Siribagilu", "km": 254.0, "lines": 1, "loops": 2, "is_junction": False, "is_ghat": True, "ohe_zone": "GHAT_SEC"},
    {"code": "SBHR", "name": "Subrahmanya Road", "km": 268.0, "lines": 3, "loops": 5, "is_junction": True, "banker_shed": True, "ohe_zone": "SBHR_FP"},
    {"code": "KBPR", "name": "Kabaka Puttur", "km": 310.0, "lines": 2, "loops": 3, "is_junction": False, "ohe_zone": "MAJN_TSS"},
    {"code": "BNTL", "name": "Bantawala", "km": 335.0, "lines": 2, "loops": 3, "is_junction": False, "ohe_zone": "MAJN_TSS"},
    {"code": "MAJN", "name": "Mangaluru Junction", "km": 355.0, "lines": 3, "loops": 6, "is_junction": True, "ohe_zone": "MAJN_TSS"},
    {"code": "MAQ", "name": "Mangaluru Central", "km": 361.0, "lines": 4, "loops": 6, "is_junction": True, "ohe_zone": "MAJN_TSS"},
]


class RailwayCorridorGraph:
    """
    Topological network graph representing nodes, track block sections,
    power sectors, and dynamic train movements.
    """
    def __init__(self):
        self.stations = {s["code"]: s for s in CORRIDOR_STATION_NODES}
        self.station_codes = [s["code"] for s in CORRIDOR_STATION_NODES]
        self._build_block_sections()

    def _build_block_sections(self):
        self.block_sections = []
        for i in range(len(CORRIDOR_STATION_NODES) - 1):
            s_from = CORRIDOR_STATION_NODES[i]
            s_to = CORRIDOR_STATION_NODES[i + 1]
            length_km = round(s_to["km"] - s_from["km"], 1)
            is_ghat = (s_from["km"] >= 214.0 and s_to["km"] <= 268.0)
            
            # Ghat sections are single-line with 1:50 steep gradient
            sec = {
                "section_id": f"BLK-{s_from['code']}-{s_to['code']}",
                "from_station": s_from["code"],
                "to_station": s_to["code"],
                "km_start": s_from["km"],
                "km_end": s_to["km"],
                "length_km": length_km,
                "track_type": "SINGLE_LINE_GHAT" if is_ghat else "DOUBLE_LINE_AUTOMATIC",
                "ruling_gradient": "1:50" if is_ghat else "1:150",
                "normal_speed_kmh": 30.0 if is_ghat else 100.0,
                "ohe_sector": s_from.get("ohe_zone", "CORRIDOR_FP"),
                "has_tunnels": is_ghat,
                "headway_min": 25.0 if is_ghat else 8.0,
            }
            self.block_sections.append(sec)

    def locate_section_by_km(self, chainage_km: float) -> Optional[Dict[str, Any]]:
        """Finds the block section enclosing a specific chainage km."""
        for sec in self.block_sections:
            if sec["km_start"] <= chainage_km <= sec["km_end"]:
                return sec
        return self.block_sections[0]

    def simulate_cascade_propagation(
        self,
        asset_km: float,
        defect_severity: str = "CRITICAL",
        scheduled_trains: Optional[List[Dict[str, Any]]] = None,
        weather_severity: float = 1.0,
    ) -> Dict[str, Any]:
        """
        Simulates network disruption propagation through the railway graph:
        1. Defect severity induces a Temporary Speed Restriction (TSR).
        2. Primary delay computed on traversing trains.
        3. Headway violation propagates delays to following and opposing trains.
        4. Loop siding queues at Sakleshpur / Subrahmanya Road are evaluated.
        5. Downstream ripple across the corridor is calculated.
        """
        section = self.locate_section_by_km(asset_km) or self.block_sections[7]
        is_ghat = "GHAT" in section.get("track_type", "") or (214.0 <= asset_km <= 268.0)
        
        # 1. Determine TSR (Temporary Speed Restriction)
        normal_speed = section["normal_speed_kmh"]
        if defect_severity == "CRITICAL":
            tsr_speed = 10.0 if is_ghat else 20.0
            caution_reason = "Imminent rail fracture / track geometry misalignment"
        elif defect_severity == "HIGH":
            tsr_speed = 15.0 if is_ghat else 30.0
            caution_reason = "Weld defect / OHE catenary oscillation"
        else:
            tsr_speed = 20.0 if is_ghat else 45.0
            caution_reason = "Routine track maintenance caution order"

        # Apply weather slowdown if active monsoon
        if weather_severity > 1.3:
            tsr_speed = max(5.0, tsr_speed * 0.8)

        # 2. Primary delay across the block section
        sec_length = max(2.0, section["length_km"])
        nominal_time_min = (sec_length / max(5.0, normal_speed)) * 60.0
        restricted_time_min = (sec_length / max(5.0, tsr_speed)) * 60.0
        primary_delay_per_train = max(5.0, round(restricted_time_min - nominal_time_min + 4.0, 1))

        # 3. Simulate affected trains
        trains = scheduled_trains or [
            {"train_id": "16515", "train_name": "Karwar Express", "train_type": "Superfast", "priority": 4},
            {"train_id": "16585", "train_name": "Kannur Express", "train_type": "Express", "priority": 3},
            {"train_id": "56214", "train_name": "Mysuru Passenger", "train_type": "Passenger", "priority": 2},
            {"train_id": "BTPN-402", "train_name": "Petroleum Rake (NMPT)", "train_type": "Freight", "priority": 1},
            {"train_id": "BOXN-811", "train_name": "Iron Ore Hopper", "train_type": "Freight", "priority": 1},
        ]

        cascade_trace = []
        cumulative_network_delay = 0.0
        loop_occupancy_sklr = 2
        loop_capacity_sklr = 6

        for idx, train in enumerate(trains[:6]):
            prio = int(train.get("priority", 3))
            prio_multiplier = 1.6 if prio >= 4 else (1.2 if prio == 3 else 0.85)

            # In single line Ghat section, trains must cross at loop stations
            if is_ghat:
                # Following train must wait for clearing the single-line block section
                headway_slack = max(0.0, 25.0 - (idx * 8.0))
                train_sec_delay = round(primary_delay_per_train * 0.75 + headway_slack, 1)
                loop_occupancy_sklr = min(loop_capacity_sklr, loop_occupancy_sklr + 1)
            else:
                train_sec_delay = round(primary_delay_per_train * 0.35, 1)

            train_total = round(primary_delay_per_train * prio_multiplier + train_sec_delay, 1)
            cumulative_network_delay += train_total

            holding_station = "SKLR Loop 3" if (is_ghat and idx > 0) else (
                f"{section['from_station']} Outer Siding" if idx > 0 else "Direct Sectional Run"
            )

            cascade_trace.append({
                "train_id": train.get("train_id", f"TRN-{idx+1}"),
                "train_name": train.get("train_name", "Express"),
                "train_type": train.get("train_type", "Express"),
                "operational_priority": prio,
                "primary_delay_min": round(primary_delay_per_train, 1),
                "secondary_cascade_min": round(train_sec_delay, 1),
                "total_delay_min": train_total,
                "holding_point": holding_station,
                "headway_impact": "BREACHED" if train_sec_delay > 15.0 else "NOMINAL"
            })

        # 4. Station loop siding congestion
        loop_saturation_pct = round((loop_occupancy_sklr / loop_capacity_sklr) * 100.0, 1) if is_ghat else 40.0
        is_bottleneck = loop_saturation_pct >= 80.0

        caution_order = {
            "tsr_speed_kmh": tsr_speed,
            "normal_speed_kmh": normal_speed,
            "caution_reason": caution_reason,
            "zone": "Ghat Section" if is_ghat else "Plains Section",
            "active": True
        }

        loop_siding_congestion = {
            "congested_stations": [
                {
                    "station_id": "SKLR" if is_ghat else section["from_station"],
                    "name": "Sakleshpur" if is_ghat else section["from_station"],
                    "loop_lines_total": loop_capacity_sklr if is_ghat else 3,
                    "occupied_loops": loop_occupancy_sklr if is_ghat else 1,
                    "available_loops": max(0, loop_capacity_sklr - loop_occupancy_sklr) if is_ghat else 2,
                    "status": "CRITICAL" if is_bottleneck else "NOMINAL"
                }
            ],
            "ghat_bottleneck_warning": is_ghat and is_bottleneck
        }

        return {
            "originating_asset_km": asset_km,
            "section_id": section["section_id"],
            "section_name": f"{section['from_station']} → {section['to_station']}",
            "is_ghat_section": is_ghat,
            "ruling_gradient": section["ruling_gradient"],
            "normal_speed_kmh": normal_speed,
            "tsr_imposed_kmh": tsr_speed,
            "caution_order": caution_order,
            "caution_reason": caution_reason,
            "primary_delay_min": round(primary_delay_per_train, 1),
            "total_corridor_delay_min": round(cumulative_network_delay, 1),
            "cascade_propagation_factor": round(cumulative_network_delay / max(1.0, primary_delay_per_train), 2),
            "affected_trains_count": len(cascade_trace),
            "affected_trains": cascade_trace,
            "loop_saturation_pct": loop_saturation_pct,
            "loop_siding_congestion": loop_siding_congestion,
            "is_network_bottleneck": is_bottleneck,
            "ohe_isolation_dependent_sector": section["ohe_sector"],
            "provenance": "Topological Network Model (Synthetic Prototype Data)",
            "cascade_path": [
                f"Asset Defect KM {asset_km}",
                f"TSR {tsr_speed} km/h on {section['section_id']}",
                f"Primary delay +{primary_delay_per_train}m on Lead Train",
                f"Cross-over loop holding at {section['from_station']}",
                f"Corridor ripple: {round(cumulative_network_delay, 1)}m across {len(cascade_trace)} trains"
            ]
        }


# Singleton instance for module-level access
_GRAPH_INSTANCE: Optional[RailwayCorridorGraph] = None

def get_corridor_graph() -> RailwayCorridorGraph:
    global _GRAPH_INSTANCE
    if _GRAPH_INSTANCE is None:
        _GRAPH_INSTANCE = RailwayCorridorGraph()
    return _GRAPH_INSTANCE
