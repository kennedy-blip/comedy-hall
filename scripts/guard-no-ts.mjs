#!/usr/bin/env node
/** Hard invariant: 0.0% TypeScript. Fails if any TS artifact exists. */
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const BANNED_EXT = new Set(['.ts', '.tsx', '.mts', '.cts']);
const ALLOW = new Set(['node_modules', '.git', 'dist', '.svelte-kit', 'android', '.vercel']);
const offenders = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (ALLOW.has(entry)) continue;
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (BANNED_EXT.has(extname(entry)) || entry === 'tsconfig.json') offenders.push(p);
  }
}
walk('.');

let svelteTs = 0;
function scanSvelte(dir) {
  for (const entry of readdirSync(dir)) {
    if (ALLOW.has(entry)) continue;
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) scanSvelte(p);
    else if (entry.endsWith('.svelte') && readFileSync(p, 'utf8').includes('lang="ts"')) {
      svelteTs += 1;
      offenders.push(p + ' (lang="ts")');
    }
  }
}
import { readFileSync } from 'node:fs';
scanSvelte('.');

if (existsSync('tsconfig.json')) offenders.push('tsconfig.json');
if (offenders.length) {
  console.error('✖ TypeScript artifacts detected (0.0% TS is a hard invariant):');
  for (const o of offenders) console.error('  -', o);
  process.exit(1);
}
console.log('✔ zero TypeScript artifacts — jsconfig.json only');
