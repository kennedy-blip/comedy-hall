"""Builds python_laugh/tests/golden_vectors.json from the canonical engines."""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from python_laugh import laugh, seatsight, settimer, bucketlot

here = os.path.dirname(os.path.abspath(__file__))
fixture = json.load(open(os.path.join(here, "fixtures", "crowdA.json")))
laugh_result = laugh.detect_laughs(fixture["frames"], fixture["hopMs"], fixture["durationMs"])

venue = {
    "name": "The Laugh Loft",
    "stage": {"x": 0.0, "y": 0.0},
    "rows": [
        {"row": r, "frontEdge": round(1.2 + 0.9 * (r - 1), 4), "pitch": 0.9,
         "riser": 0.15, "xs": [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25]}
        for r in range(1, 6)
    ],
}
seats = seatsight.score_venue(venue)
best3 = [s["id"] for s in seatsight.best_seats(venue, 3)]
best4 = [s["id"] for s in seatsight.best_seats(venue, 4)]

bits = [
    {"title": "Airlines", "words": 156, "laughLines": 4},
    {"title": "Landlord", "words": 208, "laughLines": 6},
    {"title": "Closer", "words": 104, "laughLines": 3},
]
set_total = settimer.set_seconds(bits)
slot = 300.0

names = ["Maya Okafor", "Dego Kimani", "Ruth Wanjiku", "Sam Torres", "Leah Mbeki",
         "Tunde Balogun", "Priya Nair", "Jonah Reed", "Achieng Otieno", "Vik Sandhu"]
draw_a = bucketlot.draw(names, "LAUGH LOFT", "2025-01-06")
draw_b = bucketlot.draw(names, "LAUGH LOFT", "2025-01-07")

golden = {
    "version": "1.0.0-build.59",
    "generatedBy": "python_laugh/tests/build_golden.py",
    "laugh": {
        "fixture": "tests/fixtures/crowdA.json",
        "hopMs": fixture["hopMs"],
        "windowMs": fixture["windowMs"],
        "expected": {
            "events": laugh_result["events"],
            "lpm": round(laugh_result["lpm"], 6),
            "peak": laugh_result["peak"],
            "peakTolerance": 0.1,
            "threshold": round(laugh_result["threshold"], 6),
        },
    },
    "seatsight": {
        "venue": venue,
        "expectedScores": {s["id"]: round(s["score"], 2) for s in seats},
        "tolerance": 0.01,
        "top3": best3,
        "best4": best4,
    },
    "settimer": {
        "wpm": settimer.DEFAULT_WPM,
        "laughBuffer": settimer.DEFAULT_LAUGH_BUFFER,
        "bits": bits,
        "expectedBitSeconds": [settimer.bit_seconds(b["words"], b["laughLines"]) for b in bits],
        "expectedSetSeconds": set_total,
        "clock": settimer.clock(set_total),
        "lightSlotSeconds": slot,
        "lightSchedule": settimer.light_schedule(slot),
        "verdict": settimer.verdict(set_total, slot),
    },
    "bucketlot": {
        "venue": "LAUGH LOFT",
        "date": "2025-01-06",
        "names": names,
        "expectedSeed": draw_a["seed"],
        "expectedOrder": draw_a["order"],
        "secondDate": "2025-01-07",
        "expectedSecondSeed": draw_b["seed"],
        "expectedSecondOrder": draw_b["order"],
    },
}
out = os.path.join(here, "golden_vectors.json")
with open(out, "w") as fh:
    json.dump(golden, fh, indent=2)
print("wrote", out)
print("seed", draw_a["seed"], "top3", best3, "set", set_total, "lpm", round(laugh_result["lpm"], 2))
