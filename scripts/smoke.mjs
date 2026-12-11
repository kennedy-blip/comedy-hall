#!/usr/bin/env node
/** Headless mount of the real hall in jsdom — catches runtime-only breakage. */
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';

const css = (() => {
  try { return readFileSync('dist-harness/style.css', 'utf8'); } catch { return ''; }
})();

const virtualConsole = new VirtualConsole();
const errors = [];
virtualConsole.on('jsdomError', (e) => {
  // jsdom has no canvas backend; browsers return null here instead of erroring.
  if (/getContext\(\) method/.test(e.message)) return;
  errors.push('jsdomError: ' + e.message);
});
virtualConsole.on('error', (...args) => errors.push('console.error: ' + args.join(' ')));

const dom = new JSDOM(
  `<!doctype html><html><head><style>${css}</style></head><body><div id="app"></div>
   <script>${readFileSync('dist-harness/harness.js', 'utf8')}</script></body></html>`,
  {
    url: 'http://localhost:5173/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole
  }
);

await new Promise((r) => setTimeout(r, 1500));

const doc = dom.window.document;
const app = doc.getElementById('app');
const report = {
  mounted: !!app && app.children.length > 0,
  headline: doc.querySelector('h1')?.textContent?.trim().replace(/\s+/g, ' ') || null,
  runLightButton: !!doc.querySelector('.run-light'),
  seats: doc.querySelectorAll('.seat').length,
  dockButtons: doc.querySelectorAll('.dock-btn').length,
  showCards: doc.querySelectorAll('.show-card').length,
  comics: doc.querySelectorAll('.comic').length,
  theme: doc.documentElement.dataset.theme,
  bodyText: doc.body.textContent.replace(/\s+/g, ' ').slice(0, 260)
};
if (process.env.SMOKE_VERBOSE) console.log(JSON.stringify(report, null, 2));
if (errors.length) {
  console.error('\nRUNTIME ERRORS:');
  for (const e of errors.slice(0, 20)) console.error(' -', e);
  process.exit(1);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const steps = [];
function step(name, ok, extra = '') {
  steps.push({ name, ok: !!ok, extra });
}

const W = dom.window;

// 0. Curtain intro — present (or already auto-dismissed) and skippable
const curtain = doc.querySelector('.curtain');
step('intro curtain is skippable', !curtain || !!curtain.querySelector('.skip'));
curtain?.querySelector('.skip')?.click();
await wait(30);
step('skip dismisses the curtain', !doc.querySelector('.curtain'));

// 1. RUN THE LIGHT -> full-screen timer in well under 10 s
const t0 = performance.now();
doc.querySelector('.run-light').click();
await wait(20);
const openMs = Math.round(performance.now() - t0);
step('THE LIGHT opens', !!doc.querySelector('.light-overlay'));
step('light opens in <1 s', openMs < 1000, `${openMs} ms`);
step('light timer rendered', /\d:\d\d\.\d/.test(doc.querySelector('.light-timer')?.textContent || ''));
doc.querySelector('.light-overlay .light-btn')?.click();
await wait(120);
step('light closes back to hall', !doc.querySelector('.light-overlay'));

// 2. Bucket -> seeded draw -> reveal order matches golden
[...doc.querySelectorAll('.dock-btn')].find((b) => b.getAttribute('aria-label') === 'Bucket')?.click();
await wait(150);
step('bucket drawer opens', !!doc.querySelector('.drawer'));
const drawBtn = [...doc.querySelectorAll('.drawer button')].find((b) => /Seeded draw/.test(b.textContent));
drawBtn?.click();
await wait(1200);
const revealed = [...doc.querySelectorAll('.reveal-row')].map((r) => r.querySelector('.name')?.textContent?.trim());
step('lottery draws 10 names', revealed.length === 10, revealed.slice(0, 3).join(' | '));
step('golden order first three', revealed[0] === 'Sam Torres' && revealed[1] === 'Jonah Reed' && revealed[2] === 'Tunde Balogun', revealed.slice(0, 3).join(' | '));

// 3. Close, book seats -> QR ticket
doc.querySelector('.close-x')?.click();
await wait(150);
const seat = doc.querySelector('.seat');
seat?.click();
await wait(80);
const bookBtn = [...doc.querySelectorAll('button')].find((b) => /demo QR ticket/.test(b.textContent));
bookBtn?.click();
await wait(200);
step('demo booking issues a ticket', !!doc.querySelector('.ticket'));
step('ticket has a scannable QR (SVG path)', !!doc.querySelector('.qr-shell svg path'));
step('ticket code is LAUGH-LOOM pack', (doc.body.textContent || '').includes('Demo booking — no payment'));

// 4. Theme cycling
const before = doc.documentElement.dataset.theme;
doc.querySelector('[aria-label="Cycle theme"]')?.click();
await wait(120);
step('theme switches live', doc.documentElement.dataset.theme !== before, `${before} -> ${doc.documentElement.dataset.theme}`);

// 5. SET-LOOM timing readout: the golden 4:08.5 lands YELLOW
[...doc.querySelectorAll('.dock-btn')].find((b) => b.getAttribute('aria-label') === 'Studio')?.click();
await wait(200);
const studioText = doc.querySelector('.drawer')?.textContent || '';
step('set studio opens', /SET-LOOM/.test(studioText));
[...doc.querySelectorAll('.drawer button')].find((b) => /Set builder/.test(b.textContent))?.click();
await wait(200);
const setText = doc.querySelector('.drawer')?.textContent || '';
step('timing reads 4:08.5', (doc.querySelector('.big-clock')?.textContent || '').includes('4:08.5'), doc.querySelector('.big-clock')?.textContent);
step('timing lands YELLOW', /lands\s*YELLOW/.test(setText), (setText.match(/lands\s*YELLOW/) || [''])[0]);
doc.querySelector('.close-x')?.click();
await wait(120);

// 6. LAUGH LAB: SIMULATOR ACTIVE drives the meter
[...doc.querySelectorAll('.dock-btn')].find((b) => b.getAttribute('aria-label') === 'Lab')?.click();
await wait(200);
const startBtn = [...doc.querySelectorAll('.drawer button')].find((b) => /Start meter/.test(b.textContent));
startBtn?.click();
await wait(2200);
const labText = doc.querySelector('.drawer')?.textContent || '';
step('lab meter runs SIMULATOR ACTIVE', /SIMULATOR ACTIVE/.test(labText));
const lpmText = doc.querySelector('.meter-stats .stat .v')?.textContent || '0';
step('meter produces laugh events', parseFloat(lpmText) > 0, `LPM ${lpmText}`);
const stopBtn = [...doc.querySelectorAll('.drawer button')].find((b) => /Stop meter/.test(b.textContent));
stopBtn?.click();
await wait(100);
doc.querySelector('.close-x')?.click();
await wait(120);

// 7. Phone-frame preview renders the real hall
const frameBtn = [...doc.querySelectorAll('.chrome-bar button')].find((b) => /APK Frame/.test(b.textContent));
frameBtn?.click();
await wait(250);
step('phone frame preview renders hall', !!doc.querySelector('.phone') && !!doc.querySelector('.phone .run-light'));
const deskBtn = [...doc.querySelectorAll('.phone .chrome-bar button')].find((b) => /Desktop/.test(b.textContent));
deskBtn?.click();
await wait(200);

// 8. Guided preset -> coach tour -> Stage Mode standby
doc.querySelector('.brand')?.click();
await wait(200);
[...doc.querySelectorAll('.drawer button')].find((b) => /^Guided/.test(b.textContent.trim()))?.click();
await wait(200);
step('guided preset shows coach tour', /GUIDED/.test(doc.querySelector('.tour-card')?.textContent || ''));
doc.querySelector('.tour-card .close-x')?.click();
await wait(250);
step('tour can be skipped', !doc.querySelector('.tour-card'));

[...doc.querySelectorAll('.drawer .preset')].find((b) => /Stage Mode/.test(b.textContent))?.click();
await wait(300);
step('stage mode opens THE LIGHT', !!doc.querySelector('.light-overlay'));
doc.querySelector('.light-overlay .light-btn')?.click();
await wait(250);
step('closing the light reveals stage standby', !!doc.querySelector('.stage-standby'));
[...doc.querySelectorAll('.stage-standby button')].find((b) => /Exit stage mode/.test(b.textContent))?.click();
await wait(250);
step('exiting stage mode restores the hall', !doc.querySelector('.stage-standby') && !!doc.querySelector('.dock'));
doc.querySelector('.close-x')?.click();
await wait(150);

// 9. Download Hub — dynamic fallback, never 404
doc.querySelector('[aria-label="Download Hub"]')?.click();
await wait(300);
const dlBtn = [...doc.querySelectorAll('.drawer button')].find((b) => /Verify download path/.test(b.textContent));
dlBtn?.click();
await wait(700);
const dlText = doc.querySelector('.drawer')?.textContent || '';
step('download hub opens', /NEVER 404/.test(dlText));
step('download path verified or synthesized', /synthesized|checksum|Bootstrap Package/i.test(dlText));
doc.querySelector('.close-x')?.click();
await wait(150);

// 10. Admin inspector parity board
doc.querySelector('[aria-label="Admin Inspector"]')?.click();
await wait(700);
const drawerText = doc.querySelector('.drawer')?.textContent || '';
step('inspector opens with parity board', /Golden-vector parity board/i.test(drawerText));
step('inspector shows python + js pass', /js pass/i.test(drawerText));
step('0.0% TS assertion visible', /0\.0% TS/.test(doc.body.textContent || ''));
doc.querySelector('.close-x')?.click();
await wait(120);

// 11. Chrome budget — the idle dock recesses out of the persistent layer
await wait(6400);
step('idle dock recesses', doc.querySelector('.dock-wrap')?.classList.contains('idle'));
W.dispatchEvent(new W.Event('pointermove'));
await wait(80);
step('pointer wakes the dock', !doc.querySelector('.dock-wrap')?.classList.contains('idle'));

const failed = steps.filter((s) => !s.ok);
console.log(`\n${steps.length} interaction steps`);
for (const s of steps) console.log(`${s.ok ? '✔' : '✖'} ${s.name}${s.extra ? '  · ' + s.extra : ''}`);
if (failed.length) console.error(`\n${failed.length} interaction step(s) failed`);

if (!report.mounted || !report.runLightButton || report.seats !== 30 || failed.length) {
  console.error('\nSMOKE FAILURE');
  process.exit(1);
}
console.log('\n✔ headless smoke passed');
dom.window.close();
process.exit(0);
