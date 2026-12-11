#!/usr/bin/env node
/**
 * Performance budget gate — runs after `vite build`.
 * Fails the build when shipped bytes drift past the Section 10 budgets.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET = {
  jsRaw: 320 * 1024,
  jsGz: 110 * 1024,
  cssRaw: 64 * 1024,
  cssGz: 14 * 1024,
  totalRaw: 460 * 1024,
  chunks: 3
};

const dir = 'dist/assets';
let files;
try {
  files = readdirSync(dir);
} catch {
  console.error('✖ dist/assets missing — run `npm run build` first');
  process.exit(1);
}

const rows = files
  .filter((f) => /\.(js|css)$/.test(f))
  .map((f) => {
    const buf = readFileSync(join(dir, f));
    return { f, raw: buf.length, gz: gzipSync(buf, { level: 9 }).length, kind: f.endsWith('.css') ? 'css' : 'js' };
  });

const sum = (kind, key) => rows.filter((r) => !kind || r.kind === kind).reduce((a, r) => a + r[key], 0);
const js = { raw: sum('js', 'raw'), gz: sum('js', 'gz'), n: rows.filter((r) => r.kind === 'js').length };
const css = { raw: sum('css', 'raw'), gz: sum('css', 'gz'), n: rows.filter((r) => r.kind === 'css').length };
const total = sum(null, 'raw');

const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
const checks = [
  ['javascript raw', js.raw, BUDGET.jsRaw, kb],
  ['javascript gzip', js.gz, BUDGET.jsGz, kb],
  ['css raw', css.raw, BUDGET.cssRaw, kb],
  ['css gzip', css.gz, BUDGET.cssGz, kb],
  ['dist total raw', total, BUDGET.totalRaw, kb],
  ['js chunks', js.n, BUDGET.chunks, (n) => String(n)]
];

let bad = 0;
for (const [name, value, limit, fmt] of checks) {
  const ok = value <= limit;
  if (!ok) bad++;
  console.log(`${ok ? '✔' : '✖'} ${name}: ${fmt(value)} / budget ${fmt(limit)}`);
}

const missing = ['manifest.webmanifest', 'sw.js', 'icon.svg', 'icon-maskable.svg', 'downloads/laughloom-bootstrap.apk'].filter(
  (f) => {
    try {
      return statSync(join('dist', f)).size === 0;
    } catch {
      return true;
    }
  }
);
if (missing.length) {
  bad++;
  console.log(`✖ missing shipped artifacts: ${missing.join(', ')}`);
} else {
  console.log('✔ PWA + bootstrap APK artifacts present in dist');
}

// initial payload = the single route chunk + stylesheet the browser needs for first paint
console.log(`\ninitial payload: ${kb(js.raw + css.raw)} raw · ${kb(js.gz + css.gz)} gzip`);
process.exit(bad ? 1 : 0);
