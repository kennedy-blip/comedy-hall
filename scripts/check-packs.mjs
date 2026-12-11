#!/usr/bin/env node
/** LAUGH-LOOM://v1: pack round-trip (offline, no server). */
import { encodePack, decodePack, setListPack, lineupPack, venuePack, PREFIX } from '../src/lib/share/packs.js';
import { setSeconds } from '../src/lib/engines/setTimer.js';
import { buildLoftVenue } from '../src/lib/data/demoHall.js';

const bits = [
  { title: 'Airlines', body: 'x'.repeat(1400), tags: ['travel'], laughLines: 4, words: 156 },
  { title: 'Landlord', body: 'y'.repeat(1400), tags: ['home'], laughLines: 6, words: 208 }
];
const set = { name: 'Golden set', bitIds: ['a', 'b'], slotSeconds: 300 };
const venue = buildLoftVenue();
const packs = [
  setListPack(set, bits),
  lineupPack({ title: 'Late Laughs', night: '2025-01-06', time: '8:00 PM' }, [{ name: 'Maya', role: 'Host', style: ['sharp'] }]),
  venuePack(venue)
];

let ok = true;
for (const pack of packs) {
  const code = encodePack(pack);
  const back = decodePack(code);
  const same = JSON.stringify(back) === JSON.stringify(pack);
  ok = ok && same && code.startsWith(PREFIX);
  console.log(`${same ? '✔' : '✖'} ${pack.kind} pack round-trip · ${code.length} chars`);
}
const malformed = (() => {
  try {
    decodePack('LAUGH-LOOM://v1:not-base64!!');
    return false;
  } catch {
    return true;
  }
})();
console.log(`${malformed ? '✔' : '✖'} malformed codes rejected`);
console.log(`${setSeconds([{ words: 156, laughLines: 4 }, { words: 208, laughLines: 6 }, { words: 104, laughLines: 3 }]) === 248.5 ? '✔' : '✖'} timing intact after pack work`);
process.exit(ok && malformed ? 0 : 1);
