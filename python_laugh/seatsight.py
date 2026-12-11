"""SEAT-SIGHT — geometric sightline scoring.

Stage lip sits at the origin, the center axis runs along +Y, seats sit at
lateral x and row depth y.

    score = 40/(1+d) + 35*cos(theta) + 25*min(1, riser/0.45)

d       seat -> stage-lip distance (m)
theta   angle off the center axis, cos(theta) = y/d
riser   the row's elevation step over the row in front (saturates at 0.45 m)

loft30 (the demo venue) is a raked 5x6 floor with a 0.15 m platform lip, so the
riser term saturates identically in every row and proximity + centering decide.
Ties break on seat id ascending, identically in Python and JS.
"""
from __future__ import annotations

import math

RISER_CAP = 0.45
TOP_K = 4


def seat_score(x: float, y: float, riser: float) -> float:
    d = math.hypot(x, y)
    cos_theta = (y / d) if d else 1.0
    return 40.0 / (1.0 + d) + 35.0 * cos_theta + 25.0 * min(1.0, riser / RISER_CAP)


def seat_id(row: int, col: int) -> str:
    return f"R{row}C{col}"


def score_venue(venue: dict):
    """Score every seat. venue: {stage:{x,y}, rows:[{row,frontEdge,pitch,riser,xs:[]}]}"""
    seats = []
    for row in venue["rows"]:
        for idx, x in enumerate(row["xs"], start=1):
            y = row["frontEdge"]
            seata = {
                "id": seat_id(row["row"], idx),
                "row": row["row"],
                "col": idx,
                "x": x,
                "y": y,
                "riser": row["riser"],
                "elevation": round(row["riser"] * row["row"], 4),
                "score": seat_score(x, y, row["riser"]),
            }
            seats.append(seata)
    return seats


def best_seats(venue: dict, k: int = TOP_K):
    seats = score_venue(venue)
    ranked = sorted(seats, key=lambda s: (-s["score"], s["id"]))
    return ranked[:k]


def reasons(seat: dict) -> list[str]:
    out = [f"{math.hypot(seat['x'], seat['y']):.1f} m from stage"]
    if abs(seat["x"]) <= 0.3:
        out.append("dead-center axis")
    elif abs(seat["x"]) <= 0.8:
        out.append("near-center axis")
    else:
        out.append("off-axis angle")
    out.append("elevated over row ahead")
    return out
