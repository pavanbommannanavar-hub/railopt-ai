"""
RailOpt AI - Synthetic Data Generator
======================================
Generates a realistic, reproducible SYNTHETIC dataset modelling maintenance
activity around KSR Bengaluru City Junction (station code SBC).

IMPORTANT: All data produced here is randomly generated demonstration data.
None of it represents real Indian Railways / South Western Railway records,
real defects, real train movements, or real infrastructure conditions.
It exists purely to make the RailOpt AI optimization pipeline demonstrable.

Real-world context used only to make zone names plausible (sourced from
public information about KSR Bengaluru City Junction):
  - Station code SBC, South Western Railway, Bangalore Division
  - 10 platforms / 15 tracks, junction with 5 broad line directions:
      Hubballi-Dharwad (via Yeshwantpur/Tumkur)  -> modelled as NORTH
      Mysuru                                      -> modelled as SOUTH
      Chennai (via Krishnarajapuram)               -> modelled as EAST
      Salem (via Hosur) / Guntakal-Hyderabad       -> modelled as WEST
  These directions are used only to give the synthetic zones a sensible
  geographic flavour. No real track charts, signalling plans or asset
  registers were used.
"""

from __future__ import annotations

import random
import datetime as dt
from dataclasses import dataclass, field
from typing import List, Dict, Any

import numpy as np

SEED = 42

STATION_CODE = "SBC"
STATION_NAME = "Krantivira Sangolli Rayanna Bengaluru City Junction"

DEPARTMENTS = ["ENGINEERING", "S&T", "TRACTION"]

ZONES = [
    "SBC North Approach",   # towards Yeshwantpur / Hubballi-Dharwad
    "SBC South Approach",   # towards Mysuru
    "SBC East Approach",    # towards Krishnarajapuram / Chennai
    "SBC West Approach",    # towards Hosur-Salem / Guntakal
    "Yard Zone A",
    "Yard Zone B",
    "Platform Zone",
    "Stabling Zone",
]

ASSET_TYPES = {
    "ENGINEERING": ["Rail Segment", "Points & Crossing", "Track Geometry Panel", "Ballast Section", "Bridge Girder"],
    "S&T": ["Point Machine", "Signal Post", "Interlocking Panel", "Axle Counter", "Telecom Repeater"],
    "TRACTION": ["OHE Mast", "OHE Contact Wire", "Traction Sub-Station Feeder", "Isolator", "Traction Transformer"],
}

TASK_TYPES = {
    "ENGINEERING": ["Rail Grinding", "Tamping", "Fastener Replacement", "Ballast Renewal", "Weld Repair", "Track Geometry Correction"],
    "S&T": ["Point Machine Overhaul", "Signal Aspect Testing", "Interlocking Software Check", "Cable Renewal", "Axle Counter Calibration"],
    "TRACTION": ["OHE Tensioning", "Contact Wire Replacement", "Insulator Cleaning", "Feeder Inspection", "Isolation & Earthing Check"],
}

DEFECT_LIBRARY = {
    "ENGINEERING": ["Rail corrugation detected", "Gauge widening beyond limit", "Cracked fishplate", "Ballast fouling", "Fastener missing/loose"],
    "S&T": ["Point machine current draw abnormal", "Signal lamp intensity low", "Cable insulation degraded", "Relay contact wear", "Axle counter false occupancy"],
    "TRACTION": ["OHE sag beyond tolerance", "Contact wire wear beyond limit", "Insulator flashover marks", "Isolator contact pitting", "Feeder cable heating"],
}

TRAIN_NAMES = [
    "KSR Bengaluru - Hubballi Express", "KSR Bengaluru - Mysuru Shatabdi",
    "MGR Chennai Central - KSR Bengaluru Mail", "KSR Bengaluru - Ernakulam Express",
    "Ajmer - KSR Bengaluru Garib Rath", "KSR Bengaluru - Hosapete Express",
    "Mysuru - SMVT Bengaluru Exp", "Howrah - Mysuru Weekly SF",
    "KSR Bengaluru - Ramanagara Passenger", "Night Queen Passenger",
    "Tirupati - Chamarajanagar Express", "Jodhpur - KSR Bengaluru Express",
    "Yeshwantpur - Hubballi Intercity", "SBC - Salem Express",
]

TRAIN_TYPES = ["Rajdhani/Superfast", "Mail/Express", "Passenger", "MEMU", "Goods"]


def _rng():
    random.seed(SEED)
    return np.random.default_rng(SEED)


@dataclass
class GeneratedData:
    assets: List[Dict[str, Any]] = field(default_factory=list)
    tasks: List[Dict[str, Any]] = field(default_factory=list)
    trains: List[Dict[str, Any]] = field(default_factory=list)
    goods_forecast: List[Dict[str, Any]] = field(default_factory=list)
    blocks: List[Dict[str, Any]] = field(default_factory=list)


def generate_all(n_assets: int = 250, n_tasks: int = 1000, n_days: int = 30) -> GeneratedData:
    rng = _rng()
    random.seed(SEED)
    today = dt.date.today()

    data = GeneratedData()

    # ---------------------------------------------------------------
    # ASSETS
    # ---------------------------------------------------------------
    for i in range(1, n_assets + 1):
        dept = random.choice(DEPARTMENTS)
        asset_type = random.choice(ASSET_TYPES[dept])
        zone = random.choice(ZONES)
        criticality = int(rng.choice([1, 2, 3, 4, 5], p=[0.10, 0.20, 0.30, 0.25, 0.15]))
        health_score = float(np.clip(rng.normal(70, 18), 5, 100))
        age_years = float(rng.uniform(0.5, 30))
        overdue_days = int(max(0, rng.normal(10, 25)))
        # failure probability driven by health, age, criticality, overdue
        base_fail = (100 - health_score) / 100 * 0.55 + (age_years / 30) * 0.25 + (criticality / 5) * 0.1 + min(overdue_days, 120) / 120 * 0.1
        failure_probability = float(np.clip(base_fail + rng.normal(0, 0.05), 0.01, 0.98))
        availability = float(np.clip(rng.normal(97, 3), 70, 100))
        last_maint = today - dt.timedelta(days=int(rng.uniform(5, 400)))
        next_due = last_maint + dt.timedelta(days=int(rng.uniform(60, 400)))

        data.assets.append({
            "asset_id": f"{STATION_CODE}-{dept[:3]}-A{i:04d}",
            "asset_type": asset_type,
            "department": dept,
            "zone": zone,
            "location_km": round(float(rng.uniform(0, 8)), 2),
            "criticality": criticality,
            "health_score": round(health_score, 1),
            "failure_probability": round(failure_probability, 3),
            "availability": round(availability, 2),
            "age_years": round(age_years, 1),
            "previous_failures": int(rng.poisson(1.2)),
            "maintenance_frequency_per_year": int(rng.integers(1, 6)),
            "defect_count": int(rng.poisson(1.5)),
            "last_maintenance_date": last_maint.isoformat(),
            "next_due_date": next_due.isoformat(),
        })

    assets_by_dept = {d: [a for a in data.assets if a["department"] == d] for d in DEPARTMENTS}

    # ---------------------------------------------------------------
    # MAINTENANCE TASKS
    # ---------------------------------------------------------------
    for i in range(1, n_tasks + 1):
        dept = random.choice(DEPARTMENTS)
        asset = random.choice(assets_by_dept[dept])
        task_type = random.choice(TASK_TYPES[dept])
        defect = random.choice(DEFECT_LIBRARY[dept])
        criticality = asset["criticality"]
        urgency = int(rng.choice([1, 2, 3, 4, 5], p=[0.15, 0.25, 0.25, 0.20, 0.15]))
        safety_risk = int(rng.choice([1, 2, 3, 4, 5], p=[0.20, 0.25, 0.25, 0.18, 0.12]))
        overdue_days = int(max(0, rng.normal(8, 20)))
        est_duration = int(rng.choice([30, 45, 60, 75, 90, 120], p=[0.20, 0.20, 0.25, 0.15, 0.12, 0.08]))
        required_block_duration = est_duration + int(rng.integers(0, 20))
        failure_probability = round(float(np.clip(asset["failure_probability"] + rng.normal(0, 0.05), 0.01, 0.98)), 3)
        status = random.choices(
            ["PENDING", "SCHEDULED", "OVERDUE", "COMPLETED"],
            weights=[0.55, 0.10, 0.20, 0.15],
        )[0]

        data.tasks.append({
            "task_id": f"{STATION_CODE}-{dept[:3]}-{i:04d}",
            "asset_id": asset["asset_id"],
            "department": dept,
            "zone": asset["zone"],
            "location_km": asset["location_km"],
            "task_type": task_type,
            "defect_description": defect,
            "criticality": criticality,
            "urgency": urgency,
            "safety_risk": safety_risk,
            "overdue_days": overdue_days,
            "estimated_duration": est_duration,
            "required_block_duration": required_block_duration,
            "failure_probability": failure_probability,
            "status": status,
            "depends_on_task_id": None,   # filled in below for ~8% of tasks
            "incompatible_with": [],       # filled in below for safety-conflict demo
        })

    # add a few dependency chains (task B cannot start before task A)
    pending = [t for t in data.tasks if t["status"] in ("PENDING", "OVERDUE")]
    for t in random.sample(pending, k=min(80, len(pending) // 6)):
        same_zone_dept = [x for x in data.tasks if x["zone"] == t["zone"] and x["department"] == t["department"] and x["task_id"] != t["task_id"]]
        if same_zone_dept:
            t["depends_on_task_id"] = random.choice(same_zone_dept)["task_id"]

    # mark a small number of same-zone task pairs as safety-incompatible
    # (e.g. traction isolation work vs engineering work needing power on same span)
    by_zone: Dict[str, List[Dict[str, Any]]] = {}
    for t in data.tasks:
        by_zone.setdefault(t["zone"], []).append(t)
    for zone, zone_tasks in by_zone.items():
        traction_tasks = [t for t in zone_tasks if t["department"] == "TRACTION" and t["task_type"] in ("OHE Tensioning", "Contact Wire Replacement")]
        eng_tasks = [t for t in zone_tasks if t["department"] == "ENGINEERING"]
        for tt in traction_tasks[:2]:
            for et in random.sample(eng_tasks, k=min(1, len(eng_tasks))):
                tt["incompatible_with"].append(et["task_id"])
                et["incompatible_with"].append(tt["task_id"])

    # ---------------------------------------------------------------
    # TRAINS (n_days of movements)
    # ---------------------------------------------------------------
    train_id_counter = 1
    for day_offset in range(n_days):
        day = today + dt.timedelta(days=day_offset)
        n_trains_today = int(rng.integers(35, 55))
        for _ in range(n_trains_today):
            hour = int(rng.integers(0, 24))
            minute = random.choice([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])
            arrival = dt.datetime.combine(day, dt.time(hour, minute))
            dwell_min = int(rng.integers(2, 20))
            departure = arrival + dt.timedelta(minutes=dwell_min)
            ttype = random.choices(TRAIN_TYPES, weights=[0.10, 0.35, 0.25, 0.20, 0.10])[0]
            priority = {"Rajdhani/Superfast": 5, "Mail/Express": 4, "Passenger": 2, "MEMU": 2, "Goods": 3}[ttype]

            data.trains.append({
                "train_id": f"T{train_id_counter:05d}",
                "train_name": random.choice(TRAIN_NAMES),
                "train_type": ttype,
                "zone": random.choice(ZONES[:4] + ["Platform Zone"]),  # movements concentrate on approach + platform zones
                "arrival_time": arrival.isoformat(),
                "departure_time": departure.isoformat(),
                "operational_priority": priority,
            })
            train_id_counter += 1

    # ---------------------------------------------------------------
    # GOODS FORECAST
    # ---------------------------------------------------------------
    forecast_id = 1
    for day_offset in range(n_days):
        day = today + dt.timedelta(days=day_offset)
        for zone in ZONES[:4]:
            for window_start_hour in range(0, 24, 4):
                window = f"{window_start_hour:02d}:00-{(window_start_hour + 4) % 24:02d}:00"
                expected = int(rng.poisson(2 if 22 <= window_start_hour or window_start_hour < 4 else 1))
                prob = float(np.clip(rng.uniform(0.1, 0.9) + (0.2 if expected > 2 else 0), 0.05, 0.97))
                data.goods_forecast.append({
                    "forecast_id": forecast_id,
                    "date": day.isoformat(),
                    "zone": zone,
                    "time_window": window,
                    "expected_goods_trains": expected,
                    "traffic_probability": round(prob, 2),
                })
                forecast_id += 1

    # ---------------------------------------------------------------
    # BLOCKS (available maintenance windows, typically night hours)
    # ---------------------------------------------------------------
    block_id_counter = 1
    for day_offset in range(n_days):
        day = today + dt.timedelta(days=day_offset)
        for zone in ZONES:
            n_blocks_today = int(rng.integers(1, 3))
            for _ in range(n_blocks_today):
                start_hour = random.choice([0, 1, 2, 3, 22, 23, 13, 14])  # night-heavy, some daytime
                start = dt.datetime.combine(day, dt.time(start_hour % 24, random.choice([0, 15, 30, 45])))
                duration = int(rng.choice([60, 90, 120, 150, 180], p=[0.15, 0.25, 0.30, 0.20, 0.10]))
                end = start + dt.timedelta(minutes=duration)
                permitted = random.choice([
                    ["ENGINEERING"], ["S&T"], ["TRACTION"],
                    ["ENGINEERING", "S&T"], ["ENGINEERING", "TRACTION"], ["S&T", "TRACTION"],
                    ["ENGINEERING", "S&T", "TRACTION"],
                ])
                data.blocks.append({
                    "block_id": f"BLK-{STATION_CODE}-{block_id_counter:05d}",
                    "zone": zone,
                    "date": day.isoformat(),
                    "start_time": start.isoformat(),
                    "end_time": end.isoformat(),
                    "duration": duration,
                    "permitted_departments": permitted,
                    "availability_status": "AVAILABLE",
                })
                block_id_counter += 1

    return data


if __name__ == "__main__":
    d = generate_all()
    print(f"assets={len(d.assets)} tasks={len(d.tasks)} trains={len(d.trains)} "
          f"goods_forecast={len(d.goods_forecast)} blocks={len(d.blocks)}")
    print("sample asset:", d.assets[0])
    print("sample task:", d.tasks[0])
    print("sample block:", d.blocks[0])
