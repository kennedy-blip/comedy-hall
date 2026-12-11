/**
 * Shared golden-vector harness — runs the JS mirrors against
 * python_laugh/tests/golden_vectors.json. Used by scripts/check-golden.mjs (CI)
 * and by the Admin Inspector's parity board (browser).
 */
import { detectLaughs } from './laughMeter.js';
import { scoreVenue, bestSeats } from './seatSight.js';
import { bitSeconds, setSeconds, clock, lightSchedule, verdict } from './setTimer.js';
import { draw } from './bucketLot.js';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function almost(a, b, tol) {
  return Math.abs(a - b) <= tol;
}

export function runGoldenChecks(golden, fixture) {
  const results = [];
  const timings = {};
  const add = (engine, vector, ok, got, expected) =>
    results.push({ engine, vector, ok: !!ok, got, expected });

  let t = now();
  const lr = detectLaughs(fixture.frames, golden.laugh.hopMs, fixture.durationMs);
  timings.js = { laugh: now() - t };
  const le = golden.laugh.expected;
  add('laughMeter', 'events', JSON.stringify(lr.events) === JSON.stringify(le.events), lr.events, le.events);
  add('laughMeter', 'LPM', almost(lr.lpm, le.lpm, 1e-9), lr.lpm, le.lpm);
  add('laughMeter', 'peak dBFS', almost(lr.peak, le.peak, le.peakTolerance), lr.peak, le.peak);
  add('laughMeter', 'threshold', almost(lr.threshold, le.threshold, 1e-9), lr.threshold, le.threshold);

  t = now();
  const seats = scoreVenue(golden.seatsight.venue);
  const best = bestSeats(golden.seatsight.venue, 3).map((s) => s.id);
  timings.js.seatsight = now() - t;
  const worst = seats.reduce(
    (m, s) => Math.max(m, Math.abs(s.score - golden.seatsight.expectedScores[s.id])),
    0
  );
  add('seatSight', '30 scores ±0.01', worst <= golden.seatsight.tolerance, Number(worst.toFixed(5)), 0);
  add('seatSight', 'top-3 ranking', JSON.stringify(best) === JSON.stringify(golden.seatsight.top3), best, golden.seatsight.top3);

  t = now();
  const st = golden.settimer;
  const bits = st.bits.map((b) => bitSeconds(b.words, b.laughLines, st.wpm, st.laughBuffer));
  const total = setSeconds(st.bits, st.wpm, st.laughBuffer);
  const sched = lightSchedule(st.lightSlotSeconds);
  timings.js.settimer = now() - t;
  add('setTimer', 'bit durations', JSON.stringify(bits) === JSON.stringify(st.expectedBitSeconds), bits, st.expectedBitSeconds);
  add('setTimer', 'set total', total === st.expectedSetSeconds, total, st.expectedSetSeconds);
  add('setTimer', 'clock', clock(total) === st.clock, clock(total), st.clock);
  add('setTimer', 'light schedule', JSON.stringify(sched) === JSON.stringify(st.lightSchedule), sched, st.lightSchedule);
  add('setTimer', 'yellow verdict', JSON.stringify(verdict(total, st.lightSlotSeconds)) === JSON.stringify(st.verdict), verdict(total, st.lightSlotSeconds), st.verdict);

  t = now();
  const bl = golden.bucketlot;
  const a = draw(bl.names, bl.venue, bl.date);
  const b = draw(bl.names, bl.venue, bl.secondDate);
  timings.js.bucketlot = now() - t;
  add('bucketLot', 'seed', a.seed === bl.expectedSeed, a.seed, bl.expectedSeed);
  add('bucketLot', 'golden order', JSON.stringify(a.order) === JSON.stringify(bl.expectedOrder), a.order, bl.expectedOrder);
  add('bucketLot', 'date+1 changes order', b.seed === bl.expectedSecondSeed && JSON.stringify(b.order) !== JSON.stringify(a.order), b.order, bl.expectedSecondOrder);
  add('bucketLot', 'deterministic repeat', JSON.stringify(draw(bl.names, bl.venue, bl.date).order) === JSON.stringify(a.order), true, true);

  return { results, timings, pass: results.every((r) => r.ok) };
}
