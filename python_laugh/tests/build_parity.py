"""Python parity snapshot for the Admin Inspector (works fully offline)."""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from python_laugh.parity import run_checks

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
snapshot = run_checks()
out = os.path.join(ROOT, "src", "lib", "data", "pythonParity.json")
json.dump(snapshot, open(out, "w"), indent=2)
print("wrote", out, "pass:", snapshot["pass"])
print("timings", snapshot["timings"])
