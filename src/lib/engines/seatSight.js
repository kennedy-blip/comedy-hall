/**
 * SEAT-SIGHT — geometric sightline scoring. Mirror of python_laugh/seatsight.py.
 *   score = 40/(1+d) + 35*cos(theta) + 25*min(1, riser/0.45)
 * Ties break on seat id ascending (deterministic across languages).
 */
export const RISER_CAP = 0.45;
export const TOP_K = 4;

export function seatScore(x, y, riser) {
  const d = Math.hypot(x, y);
  const cosTheta = d ? y / d : 1;
  return 40.0 / (1.0 + d) + 35.0 * cosTheta + 25.0 * Math.min(1.0, riser / RISER_CAP);
}

export function seatId(row, col) {
  return `R${row}C${col}`;
}

export function scoreVenue(venue) {
  const seats = [];
  for (const row of venue.rows) {
    row.xs.forEach((x, idx) => {
      seats.push({
        id: seatId(row.row, idx + 1),
        row: row.row,
        col: idx + 1,
        x,
        y: row.frontEdge,
        riser: row.riser,
        elevation: Math.round(row.riser * row.row * 10000) / 10000,
        score: seatScore(x, row.frontEdge, row.riser)
      });
    });
  }
  return seats;
}

function compare(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

export function bestSeats(venue, k = TOP_K) {
  return scoreVenue(venue).sort(compare).slice(0, k);
}

export function seatReasons(seat) {
  const out = [`${Math.hypot(seat.x, seat.y).toFixed(1)} m from stage`];
  if (Math.abs(seat.x) <= 0.3) out.push('dead-center axis');
  else if (Math.abs(seat.x) <= 0.8) out.push('near-center axis');
  else out.push('off-axis angle');
  out.push('elevated over row ahead');
  return out;
}

export function scoreAll(venue) {
  return scoreVenue(venue).map((s) => ({ ...s, score: Math.round(s.score * 100) / 100 }));
}
