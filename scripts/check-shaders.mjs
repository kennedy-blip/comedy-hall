#!/usr/bin/env node
/** Parse both GLSL sources (GLSL ES 3.00) — catches syntax breakage in CI. */
import { readFileSync } from 'node:fs';
import { parser } from '@shaderfrog/glsl-parser';

const files = ['src/shaders/spotlight-underlay.frag', 'src/shaders/laugh-wave.frag'];
let ok = true;
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  try {
    const ast = parser.parse(src, { stage: 'fragment' });
    console.log(`✔ ${file} parses (${ast.program?.length ?? 'ast'} nodes)`);
  } catch (err) {
    ok = false;
    console.error(`✖ ${file}: ${err.message}`);
  }
}
process.exit(ok ? 0 : 1);
