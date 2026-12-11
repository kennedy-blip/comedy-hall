"""Generates the committed crowdA.json fixture deterministically.

500 frames @ 25 ms hop (12.5 s) of dBFS. Three planted bursts plus a couple of
short dips inside them to exercise the 3 dB hysteresis, and one loud peak.
Run: python3 python_laugh/tests/make_fixture.py
"""
import json
import os

HOP_MS = 25.0
N = 500

BURST_A = [-34, -26, -19, -17, -16, -18, -41.5, -20, -18, -16, -15, -17,
           -19, -16, -14, -13, -15, -18, -20, -17, -41.5, -30]
BURST_B = [-33, -25, -18, -16, -15, -17, -41.2, -19, -17, -15, -14, -16,
           -18, -15, -13, -12.4, -14, -17, -19, -16, -41.6, -15, -17, -19,
           -21, -19, -17, -16, -18, -22, -28, -35]
BURST_C = [-31, -24, -18, -15, -14, -12.9, -16, -18, -41.3, -15, -16, -18,
           -17, -15, -19, -22, -26, -31, -33, -38.6]

frames = []
for i in range(N):
    value = -60.0 + ((i * 37) % 7) * 0.1
    frames.append(round(value, 2))

for start, pattern in ((6, BURST_A), (104, BURST_B), (360, BURST_C)):
    for k, db in enumerate(pattern):
        frames[start + k] = db

fixture = {
    "name": "crowdA",
    "label": "Generated demo crowd — synthetic dBFS envelope, not a real audience recording.",
    "sampleRate": 48000,
    "hopMs": HOP_MS,
    "windowMs": 50.0,
    "durationMs": N * HOP_MS,
    "frames": frames,
}
out = os.path.join(os.path.dirname(__file__), "fixtures", "crowdA.json")
with open(out, "w") as fh:
    json.dump(fixture, fh, separators=(",", ":"))
print("wrote", out, len(frames), "frames")
