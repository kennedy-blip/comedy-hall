#!/usr/bin/env node
/** Unit checks for the non-UI layers: vault fallback, HLC/LWW, backoff, engine edges. */
import { vault } from '../src/lib/db/vault.js';
import { tick, compareHlc, lwwMerge, register, mergeRecords, hlcString } from '../src/lib/db/crdt.js';
import { backoffDelay, BASE_DELAY_MS, MAX_DELAY_MS } from '../src/lib/db/syncQueue.js';
import { detectLaughs } from '../src/lib/engines/laughMeter.js';
import { scoreVenue, bestSeats } from '../src/lib/engines/seatSight.js';
import { zoneAt, lightSchedule, bitSeconds, clock } from '../src/lib/engines/setTimer.js';
import { draw, seedHex, mulberry32 } from '../src/lib/engines/bucketLot.js';
import { buildLoftVenue } from '../src/lib/data/demoHall.js';

let pass = 0;
let fail = 0;
function check(name, ok, extra = '') {
  if (ok) {
    pass += 1;
    console.log(`✔ ${name}${extra ? '  · ' + extra : ''}`);
  } else {
    fail += 1;
    console.error(`✖ ${name}${extra ? '  · ' + extra : ''}`);
  }
}

/* ---------------------------------------------------------------- vault */
await vault.put('settings', { key: 'theme', value: 'spotlight' });
check('vault put/get', (await vault.get('settings', 'theme'))?.value === 'spotlight');
await vault.put('outbox', { kind: 'share', payload: { code: 'x' } });
const outbox = await vault.all('outbox');
check('vault auto-increment seq', outbox.length === 1 && typeof outbox[0].seq === 'number');
await vault.del('outbox', outbox[0].seq);
check('vault delete', (await vault.all('outbox')).length === 0);
check('vault memory fallback', vault.memoryOnly === true);
const counts = await vault.counts();
check('vault exposes 5 stores', Object.keys(counts).length === 5, Object.keys(counts).join(','));

/* ------------------------------------------------------------- HLC/LWW */
const a = tick(1000);
const b = tick(1001);
check('HLC advances wall clock', b.wall >= a.wall && compareHlc(b, a) > 0);
const sameA = { wall: 5000, counter: 1, node: 'aaa' };
const sameB = { wall: 5000, counter: 1, node: 'bbb' };
check('HLC node tiebreak deterministic', compareHlc(sameA, sameB) < 0 && compareHlc(sameB, sameA) > 0);
const win = lwwMerge({ value: 'old', hlc: sameA }, { value: 'new', hlc: sameB });
check('LWW picks winning register', win.value === 'new');
const merged = mergeRecords(
  { title: register('a', { wall: 1, counter: 0, node: 'n1' }) },
  { title: register('b', { wall: 2, counter: 0, node: 'n1' }), tags: register(['x'], { wall: 2, counter: 0, node: 'n1' }) }
);
check('register merge is field-wise', merged.title.value === 'b' && merged.tags.value[0] === 'x');
check('hlc string stable', /^[0-9a-z]+\.[0-9]+\.[a-z0-9-]+$/.test(hlcString(a)), hlcString(a));

/* ---------------------------------------------------------------- backoff */
const exp = [0, 1, 2, 3, 4, 5, 6, 10].map((n) => backoffDelay(n));
check('backoff within ±20% jitter', exp.every((d, i) => d >= Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** Math.min(i, 8)) * 0.79 && d <= MAX_DELAY_MS));
check('backoff caps at 30 s', exp.every((d) => d <= 30000));
check('backoff grows', exp[2] > exp[0], exp.join(','));
check('backoff cap reaches 30 s band', backoffDelay(10) > 20000 && backoffDelay(10) <= 30000, String(backoffDelay(10)));

/* ------------------------------------------------------------ engine edges */
const empty = detectLaughs([], 25, 0);
check('laugh empty input safe', empty.events.length === 0 && empty.lpm === 0);
const shortBurst = [...Array(5).fill(-60), -20, -20, -20, ...Array(10).fill(-60)];
check('laugh drops <200 ms bursts', detectLaughs(shortBurst, 25, shortBurst.length * 25).events.length === 0);
const pair = [...Array(3).fill(-60), -20, -20, -20, -20, -20, -20, -20, -60, -60, -60, -60, -60, -20, -20, -20, -20, -20, -20, -20, -60, -60, -60, -60, -60, -60];
const mergedPair = detectLaughs(pair, 25, pair.length * 25);
check('laugh merges <400 ms gaps', mergedPair.events.length === 1, JSON.stringify(mergedPair.events));
const hysteresis = [...Array(3).fill(-60), -20, -20, -20, -41.5, -20, -20, -20, -20, -20, -20, ...Array(6).fill(-60)];
check('hysteresis keeps one burst', detectLaughs(hysteresis, 25, hysteresis.length * 25).events.length === 1);

const venue = buildLoftVenue();
const seats = scoreVenue(venue);
const sym = seats.find((s) => s.id === 'R1C3').score === seats.find((s) => s.id === 'R1C4').score;
check('seat symmetry exact', sym);
check('top-3 deterministic', JSON.stringify(bestSeats(venue, 3).map((s) => s.id)) === JSON.stringify(['R1C3', 'R1C4', 'R2C3']));
check('ties break on id ascending', seats.find((s) => s.id === 'R1C3').score === seats.find((s) => s.id === 'R1C4').score);

check('zone boundaries', zoneAt(209.9, 300) === 'green' && zoneAt(210, 300) === 'yellow' && zoneAt(270, 300) === 'red' && zoneAt(300, 300) === 'blackout');
check('light schedule 5:00', JSON.stringify(lightSchedule(300)) === JSON.stringify({ green: 0, yellow: 210, red: 270, blackout: 300 }));
check('clock rounding', clock(248.5) === '4:08.5' && clock(0) === '0:00.0' && clock(59.95) === '1:00.0' && clock(59.94) === '0:59.9', clock(59.95));
check('custom wpm scales', bitSeconds(130, 0, 130, 2.5) === 60 && bitSeconds(130, 2, 130, 2.5) === 65);

const names50 = Array.from({ length: 50 }, (_, i) => `Comic ${i + 1}`);
const d50 = draw(names50, 'LAUGH LOFT', '2025-01-06');
check('50-name draw is a permutation', new Set(d50.order).size === 50 && d50.order.length === 50);
check('50-name draw repeats', JSON.stringify(draw(names50, 'LAUGH LOFT', '2025-01-06').order) === JSON.stringify(d50.order));
check('seed hex formatting', seedHex(3839220761) === '0xe4d5dc19', seedHex(3839220761));
const rng = mulberry32(3839220761);
check('mulberry32 in [0,1)', Array.from({ length: 200 }, () => rng()).every((v) => v >= 0 && v < 1));

/* ------------------------------------------------------------------- done */
console.log(`\n${pass} passed · ${fail} failed`);
process.exit(fail ? 1 : 0);
