"""LAUGH-TRACKER — RMS envelope + adaptive-threshold burst clustering.

CANONICAL implementation. Mirrored bit-identically (IEEE-754 float64, same
operation order) in src/lib/engines/laughMeter.js.

Honest labelling: this is an audio-ENERGY approximation. Bursts in loudness are
treated as laugh events; it is not AI laughter recognition.
"""
from __future__ import annotations

import math

HOP_MS = 25.0
WINDOW_MS = 50.0
ONSET_MARGIN_DB = 6.0
FLOOR_DB = -40.0
HYSTERESIS_DB = 3.0
RELEASE_FRAMES = 5
MERGE_GAP_MS = 400.0
MIN_EVENT_MS = 200.0
EPS = 1e-9


def dbfs(rms: float) -> float:
    """20*log10(rms + 1e-9)."""
    return 20.0 * math.log10(rms + EPS)


def adaptive_threshold(frames, margin=ONSET_MARGIN_DB, floor=FLOOR_DB):
    """thr = max(meanDb + margin, floor)."""
    mean = sum(frames) / len(frames)
    return max(mean + margin, floor)


def detect_laughs(frames, hop_ms: float = HOP_MS, duration_ms: float | None = None):
    """Cluster above-threshold frames into laugh events.

    onset      frame crossing above thr
    release    after RELEASE_FRAMES consecutive frames below thr - 3
    merge      events separated by < MERGE_GAP_MS
    drop       events shorter than MIN_EVENT_MS
    """
    n = len(frames)
    if n == 0:
        return {
            "events": [],
            "lpm": 0.0,
            "peak": -120.0,
            "peakPerEvent": [],
            "threshold": FLOOR_DB,
            "durationMs": 0.0,
        }

    thr = adaptive_threshold(frames)
    release_level = thr - HYSTERESIS_DB
    raw = []
    i = 0
    while i < n:
        if frames[i] > thr:
            start = i
            last_above = i
            below = 0
            j = i + 1
            while j < n:
                if frames[j] > thr:
                    last_above = j
                    below = 0
                else:
                    below += 1
                    if below >= RELEASE_FRAMES:
                        break
                j += 1
            raw.append((start, last_above))
            i = j
        else:
            i += 1

    # ms boundaries: a frame occupies [i*hop, (i+1)*hop)
    spans = [[s * hop_ms, (e + 1) * hop_ms] for s, e in raw]

    merged = []
    for span in spans:
        if merged and span[0] - merged[-1][1] < MERGE_GAP_MS:
            merged[-1][1] = max(merged[-1][1], span[1])
            merged[-1][2] = max(merged[-1][2], span[1])
        else:
            merged.append([span[0], span[1], span[1]])

    events = [m[:2] for m in merged if m[1] - m[0] >= MIN_EVENT_MS]
    per_event_peak = []
    for start_ms, end_ms in events:
        a = int(round(start_ms / hop_ms))
        b = int(round(end_ms / hop_ms))
        window = frames[a:b] if b > a else frames[a : a + 1]
        per_event_peak.append(max(window))
    total_ms = duration_ms if duration_ms is not None else n * hop_ms
    minutes = total_ms / 60000.0
    return {
        "events": events,
        "lpm": (len(events) / minutes) if minutes > 0 else 0.0,
        "peak": max(frames),
        "peakPerEvent": per_event_peak,
        "threshold": thr,
        "durationMs": total_ms,
    }


def envelope_db(samples, sample_rate=48000, window_ms=WINDOW_MS, hop_ms=HOP_MS):
    """Mono PCM (floats -1..1) -> per-window dBFS. Reference path for the
    AudioWorklet thread (src/lib/audio/worklet/envelope.js)."""
    win = int(round(sample_rate * window_ms / 1000.0))
    hop = int(round(sample_rate * hop_ms / 1000.0))
    out = []
    for start in range(0, max(0, len(samples) - win + 1), hop):
        acc = 0.0
        for k in range(win):
            s = samples[start + k]
            acc += s * s
        out.append(dbfs(math.sqrt(acc / win)))
    return out
