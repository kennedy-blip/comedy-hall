"""Runs every Section-2 golden vector in Python and times the engines.

Used by:
  * the Admin Inspector via /api/parity (live, online)
  * python_laugh/tests/build_parity.py (committed offline snapshot)
"""
from __future__ import annotations

import json
import os
import time

from . import bucketlot, laugh, seatsight, settimer

HERE = os.path.dirname(os.path.abspath(__file__))
GOLDEN = os.path.join(HERE, "tests", "golden_vectors.json")
FIXTURE = os.path.join(HERE, "tests", "fixtures", "crowdA.json")


def _timed(fn):
    t0 = time.perf_counter()
    out = fn()
    return out, (time.perf_counter() - t0) * 1000.0


def run_checks(golden_path: str = GOLDEN, fixture_path: str = FIXTURE) -> dict:
    g = json.load(open(golden_path))
    fx = json.load(open(fixture_path))
    checks: list[dict] = []

    exp = g["laugh"]["expected"]
    result, ms_laugh = _timed(
        lambda: laugh.detect_laughs(fx["frames"], g["laugh"]["hopMs"], fx["durationMs"])
    )
    checks += [
        {"engine": "laughMeter", "vector": "events", "ok": result["events"] == exp["events"], "got": result["events"]},
        {"engine": "laughMeter", "vector": "LPM", "ok": abs(result["lpm"] - exp["lpm"]) < 1e-9, "got": result["lpm"]},
        {"engine": "laughMeter", "vector": "peak dBFS", "ok": abs(result["peak"] - exp["peak"]) <= exp["peakTolerance"], "got": result["peak"]},
        {"engine": "laughMeter", "vector": "threshold", "ok": abs(result["threshold"] - exp["threshold"]) < 1e-9, "got": result["threshold"]},
    ]

    venue = g["seatsight"]["venue"]
    seats, ms_seats = _timed(lambda: seatsight.score_venue(venue))
    worst = max(abs(s["score"] - g["seatsight"]["expectedScores"][s["id"]]) for s in seats)
    top3, _ = _timed(lambda: [s["id"] for s in seatsight.best_seats(venue, 3)])
    checks += [
        {"engine": "seatSight", "vector": "30 scores ±0.01", "ok": worst <= g["seatsight"]["tolerance"], "got": round(worst, 5)},
        {"engine": "seatSight", "vector": "top-3 ranking", "ok": top3 == g["seatsight"]["top3"], "got": top3},
    ]

    st = g["settimer"]
    t0 = time.perf_counter()
    bit_seconds = [settimer.bit_seconds(b["words"], b["laughLines"], st["wpm"], st["laughBuffer"]) for b in st["bits"]]
    total = settimer.set_seconds(st["bits"], st["wpm"], st["laughBuffer"])
    ms_set = (time.perf_counter() - t0) * 1000.0
    checks += [
        {"engine": "setTimer", "vector": "bit durations", "ok": bit_seconds == st["expectedBitSeconds"], "got": bit_seconds},
        {"engine": "setTimer", "vector": "set total", "ok": total == st["expectedSetSeconds"], "got": total},
        {"engine": "setTimer", "vector": "clock", "ok": settimer.clock(total) == st["clock"], "got": settimer.clock(total)},
        {"engine": "setTimer", "vector": "light schedule", "ok": settimer.light_schedule(st["lightSlotSeconds"]) == st["lightSchedule"], "got": settimer.light_schedule(st["lightSlotSeconds"])},
        {"engine": "setTimer", "vector": "yellow verdict", "ok": settimer.verdict(total, st["lightSlotSeconds"]) == st["verdict"], "got": settimer.verdict(total, st["lightSlotSeconds"])},
    ]

    bl = g["bucketlot"]
    drawn, ms_lot = _timed(lambda: bucketlot.draw(bl["names"], bl["venue"], bl["date"]))
    second = bucketlot.draw(bl["names"], bl["venue"], bl["secondDate"])
    checks += [
        {"engine": "bucketLot", "vector": "seed", "ok": drawn["seed"] == bl["expectedSeed"], "got": drawn["seed"]},
        {"engine": "bucketLot", "vector": "golden order", "ok": drawn["order"] == bl["expectedOrder"], "got": drawn["order"]},
        {"engine": "bucketLot", "vector": "date+1 changes order", "ok": second["seed"] == bl["expectedSecondSeed"] and second["order"] != drawn["order"], "got": True},
        {"engine": "bucketLot", "vector": "deterministic repeat", "ok": bucketlot.draw(bl["names"], bl["venue"], bl["date"])["order"] == drawn["order"], "got": True},
    ]

    return {
        "runtime": __import__("sys").version.split()[0],
        "lang": "python",
        "checks": checks,
        "pass": all(c["ok"] for c in checks),
        "timings": {"laugh": ms_laugh, "seatsight": ms_seats, "settimer": ms_set, "bucketlot": ms_lot},
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
