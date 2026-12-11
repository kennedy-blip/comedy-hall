"""Golden-vector suite (Python side). Exits non-zero on any failure."""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from python_laugh import laugh, seatsight, settimer, bucketlot

HERE = os.path.dirname(os.path.abspath(__file__))
g = json.load(open(os.path.join(HERE, "tests", "golden_vectors.json")))
fx = json.load(open(os.path.join(HERE, "tests", "fixtures", "crowdA.json")))
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))


r = laugh.detect_laughs(fx["frames"], g["laugh"]["hopMs"], fx["durationMs"])
exp = g["laugh"]["expected"]
check("laugh events", r["events"] == exp["events"], str(r["events"]))
check("laugh LPM", abs(r["lpm"] - exp["lpm"]) < 1e-9, f'{r["lpm"]:.6f}')
check("laugh peak", abs(r["peak"] - exp["peak"]) <= exp["peakTolerance"], f'{r["peak"]}')
check("laugh threshold", abs(r["threshold"] - exp["threshold"]) < 1e-9, f'{r["threshold"]}')

venue = g["seatsight"]["venue"]
seats = seatsight.score_venue(venue)
worst = 0.0
for s in seats:
    worst = max(worst, abs(s["score"] - g["seatsight"]["expectedScores"][s["id"]]))
check("seat scores", worst <= g["seatsight"]["tolerance"], f"max delta {worst:.5f}")
check("seat top3", [s["id"] for s in seatsight.best_seats(venue, 3)] == g["seatsight"]["top3"])
check("seat best4", [s["id"] for s in seatsight.best_seats(venue, 4)] == g["seatsight"]["best4"])

st = g["settimer"]
got_bits = [settimer.bit_seconds(b["words"], b["laughLines"], st["wpm"], st["laughBuffer"]) for b in st["bits"]]
check("bit durations", got_bits == st["expectedBitSeconds"], str(got_bits))
total = settimer.set_seconds(st["bits"], st["wpm"], st["laughBuffer"])
check("set total", total == st["expectedSetSeconds"], str(total))
check("set clock", settimer.clock(total) == st["clock"], settimer.clock(total))
check("light schedule", settimer.light_schedule(st["lightSlotSeconds"]) == st["lightSchedule"])
check("light verdict", settimer.verdict(total, st["lightSlotSeconds"]) == st["verdict"])

bl = g["bucketlot"]
a = bucketlot.draw(bl["names"], bl["venue"], bl["date"])
b = bucketlot.draw(bl["names"], bl["venue"], bl["secondDate"])
check("lottery seed", a["seed"] == bl["expectedSeed"], str(a["seed"]))
check("lottery order", a["order"] == bl["expectedOrder"], str(a["order"]))
check("lottery day-change", a["order"] != b["order"] and b["seed"] == bl["expectedSecondSeed"])
check("lottery deterministic", bucketlot.draw(bl["names"], bl["venue"], bl["date"])["order"] == a["order"])

ok = all(r[1] for r in results)
for name, passed, detail in results:
    print(("PASS  " if passed else "FAIL  ") + name + ("  " + detail if detail else ""))
print(("ALL %d PYTHON GOLDEN VECTORS PASS" % len(results)) if ok else "PYTHON GOLDEN VECTOR FAILURE")
sys.exit(0 if ok else 1)
