"""SET-LOOM timing engine + THE LIGHT schedule.

duration = words / WPM * 60 + laughLines * bufferSeconds
light    = green [0, .7S) yellow [.7S, .9S) red [.9S, S) blackout at S
"""
from __future__ import annotations

DEFAULT_WPM = 130.0
DEFAULT_LAUGH_BUFFER = 2.5
GREEN_FRACTION = 0.7
YELLOW_FRACTION = 0.9


def bit_seconds(words: int, laugh_lines: int, wpm: float = DEFAULT_WPM,
                laugh_buffer: float = DEFAULT_LAUGH_BUFFER) -> float:
    return words / wpm * 60.0 + laugh_lines * laugh_buffer


def set_seconds(bits, wpm: float = DEFAULT_WPM,
                laugh_buffer: float = DEFAULT_LAUGH_BUFFER) -> float:
    return sum(bit_seconds(b["words"], b["laughLines"], wpm, laugh_buffer) for b in bits)


def light_schedule(slot_seconds: float):
    return {
        "green": 0.0,
        "yellow": slot_seconds * GREEN_FRACTION,
        "red": slot_seconds * YELLOW_FRACTION,
        "blackout": slot_seconds,
    }


def zone_at(elapsed_seconds: float, slot_seconds: float) -> str:
    if elapsed_seconds >= slot_seconds:
        return "blackout"
    if elapsed_seconds >= slot_seconds * YELLOW_FRACTION:
        return "red"
    if elapsed_seconds >= slot_seconds * GREEN_FRACTION:
        return "yellow"
    return "green"


def verdict(set_seconds_value: float, slot_seconds: float):
    """Where a set lands against a light slot."""
    zone = zone_at(set_seconds_value, slot_seconds)
    to_red = max(0.0, slot_seconds * YELLOW_FRACTION - set_seconds_value)
    return {"zone": zone, "secondsToRed": to_red}


def clock(seconds: float) -> str:
    """248.5 -> '4:08.5'. Rounds to tenths first so 59.95 is 1:00.0."""
    tenths = int(round(seconds * 10))
    m = tenths // 600
    s = (tenths % 600) / 10.0
    return f"{m}:{s:04.1f}"
