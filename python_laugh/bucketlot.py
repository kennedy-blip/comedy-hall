"""THE BUCKET LOTTERY — provably deterministic, seeded draw.

seed      FNV-1a 32-bit over "<venue>|<YYYY-MM-DD>"
prng      mulberry32(seed)
draw      Fisher-Yates, one PRNG call per step, last index to 1
"""
from __future__ import annotations

FNV_OFFSET = 0x811C9DC5
FNV_PRIME = 0x01000193
MASK32 = 0xFFFFFFFF


def fnv1a32(text: str) -> int:
    h = FNV_OFFSET
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * FNV_PRIME) & MASK32
    return h


def seed_for(venue: str, date: str) -> int:
    return fnv1a32(f"{venue}|{date}")


class Mulberry32:
    def __init__(self, seed: int):
        self.a = seed & MASK32

    def next(self) -> float:
        self.a = (self.a + 0x6D2B79F5) & MASK32
        t = self.a
        t = _imul(t ^ (t >> 15), 1 | t) & MASK32
        t = (t + (_imul(t ^ (t >> 7), 61 | t) & MASK32)) ^ t
        t &= MASK32
        return ((t ^ (t >> 14)) & MASK32) / 4294967296.0


def _imul(a: int, b: int) -> int:
    """Math.imul semantics: 32-bit signed multiply, returned unsigned."""
    return ((a & MASK32) * (b & MASK32)) & MASK32


def draw(names, venue: str = "LAUGH LOFT", date: str = "2025-01-06"):
    seed = seed_for(venue, date)
    rng = Mulberry32(seed)
    order = list(names)
    trace = []
    for i in range(len(order) - 1, 0, -1):
        r = rng.next()
        j = int(r * (i + 1))
        trace.append({"i": i, "j": j, "r": r})
        order[i], order[j] = order[j], order[i]
    return {"seed": seed, "order": order, "trace": trace}
