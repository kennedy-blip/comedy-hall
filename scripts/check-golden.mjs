#!/usr/bin/env node
/** CI + local: validate the JS mirrors against the committed golden vectors. */
import { readFileSync } from 'node:fs';
import { runGoldenChecks } from '../src/lib/engines/goldenCheck.js';

const golden = JSON.parse(readFileSync('python_laugh/tests/golden_vectors.json', 'utf8'));
const fixture = JSON.parse(readFileSync('python_laugh/tests/fixtures/crowdA.json', 'utf8'));
const { results, timings, pass } = runGoldenChecks(golden, fixture);

let engine = '';
for (const r of results) {
  if (r.engine !== engine) {
    engine = r.engine;
    console.log(`\n${engine}`);
  }
  console.log(`  ${r.ok ? '✔' : '✖'} ${r.vector}  ${JSON.stringify(r.got)}`);
}
console.log('\nJS timings (ms):', JSON.stringify(timings.js));
console.log(pass ? '\nALL JS GOLDEN VECTORS PASS' : '\nJS GOLDEN VECTOR FAILURE');
process.exit(pass ? 0 : 1);
