# LAUGH-LOOM — Section 10 acceptance checklist & performance budgets

**Build** `1.0.0-build.59` · **Package** `com.laughloom.app` · **Branch** `arena/71442548-comedy-hall`
**Gate** `npm run verify` = TS guard → Python vectors → JS golden vectors → unit checks →
share-pack round-trip → GLSL parse → production build → **performance budget** → headless smoke.

Last full run: **green** — 16 Python vectors, 16 JS golden vectors, 29 unit checks,
5 pack checks, 2 shaders parsed, 7 budget checks, 31 jsdom interaction steps.

---

## 1. The ten-second rule

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 1.1 | App opens onto **TONIGHT** with no routing | `src/routes/+page.svelte` is the only route; `src/routes/` contains just `+page.svelte` | ✅ |
| 1.2 | One **🎤 RUN THE LIGHT** pill above the fold | `.run-light` in `TonightBoard` hero; smoke `report.runLightButton` | ✅ |
| 1.3 | Full-screen stage timer in < 1 s | smoke step `light opens in <1 s` (measured click→timer, ~30 ms in jsdom) | ✅ |
| 1.4 | 1.5 s skippable curtain intro | `IntroCurtain.svelte`, auto-dismiss at 1600 ms, `Skip` button + tap-anywhere; smoke `intro curtain is skippable` / `skip dismisses the curtain` | ✅ |
| 1.5 | Curtain never blocks the hall after skip | `hall.introOpen` flips on skip; overlay unmounts | ✅ |
| 1.6 | Stage timer survives screen-off (native) | `LaughTimerPlugin.kt` foreground service + `PARTIAL_WAKE_LOCK`; CI compiles, runtime device-only | ⚠️ device-only |

## 2. Permanent chrome ≤ 8 % of viewport

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 2.1 | Header is the only persistent chrome, capped at 8 vh | `.chrome-bar { max-height: 8vh; min-height: 52px }` in `src/app.css` | ✅ |
| 2.2 | Dock recesses when idle so it is transient, not permanent | `wakeDock()` + `dockIdle` in `+page.svelte`; `.dock-wrap.idle` slides below the fold; 6 s idle, re-armed on drawer/light close | ✅ |
| 2.3 | Any pointer/key/wheel/focus brings it back | `wakeEvents` listeners; smoke `pointer wakes the dock` | ✅ |
| 2.4 | No chrome inside drawers/light | `.app.stage` hides header + dock; `.light-overlay` is full-bleed | ✅ |
| 2.5 | `[Desktop | 📱 APK Frame Preview]` toggle | `HeaderBar` segmented control; smoke `phone frame preview renders hall` | ✅ |
| 2.6 | RBAC badge + Download Hub always visible | `HeaderBar` badge `.rbac` and `⬇` button; smoke `download hub opens` | ✅ |

Measured chrome at rest: header only ≈ **6.2 %** of an 844 pt viewport (`52 / 844`);
the dock contributes **0 %** while idle and is transient while awake.

## 3. Five modules, glass drawers, Depth Push

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 3.1 | Tonight · Bucket · Light · Set-Loom · Laugh Lab & Share | 6 dock buttons (5 modules + Admin Inspector) | ✅ |
| 3.2 | Drawers, never route changes | `hall.drawer` state + `GlassDrawer.svelte` shell; single route | ✅ |
| 3.3 | Depth Push — scale .94, radius 28 px, blur 8 px | `.hall-surface.pushed { transform: scale(0.94); filter: blur(8px) saturate(0.9); border-radius: 28px }` | ✅ |
| 3.4 | Drawer opens on the right tab (Set-Loom opens on *bits*) | smoke `set studio opens` / `timing reads 4:08.5` | ✅ |
| 3.5 | Engineering data only in the Admin Inspector (L3) | parity board, language bars, envelope viewer, seat geometry, lottery trace, sync queue depth all live in `AdminInspector.svelte`; nothing in the hall | ✅ |
| 3.6 | Inspector shows live parity + `0.0 % TS` assertion | smoke `inspector shows python + js pass`, `0.0% TS assertion visible` | ✅ |

## 4. Four domain engines, implemented twice

| # | Engine | Python (canonical) | JS mirror | Vector |
| --- | --- | --- | --- | --- |
| 4.1 | Laugh burst detection (§2.1) | `python_laugh/laugh.py` | `src/lib/engines/laughMeter.js` | `[[150,700],[2600,3400],[9000,9500]]`, LPM 14.4, peak −12.4 dBFS |
| 4.2 | SEAT-SIGHT scoring (§2.2) | `python_laugh/seatsight.py` | `src/lib/engines/seatSight.js` | 30 scores ±0.01, top-3 `R1C3 · R1C4 · R2C3` |
| 4.3 | Set timing + light schedule (§2.3) | `python_laugh/settimer.py` | `src/lib/engines/setTimer.js` | 82.0 + 111.0 + 55.5 = 248.5 s, lands YELLOW |
| 4.4 | Seeded bucket lottery (§2.4) | `python_laugh/bucketlot.py` | `src/lib/engines/bucketLot.js` | seed `3839220761`, exact 10-name order |

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 4.5 | Bit-identical outputs | `python_laugh/run_tests.py` (16) and `scripts/check-golden.mjs` (16) compare against the same committed vectors | ✅ |
| 4.6 | Vercel build + offline app never import Python | Only `src/lib/data/*` fixtures are imported by the bundle; `python_laugh/` is referenced by scripts and `api/laughloom.py` | ✅ |
| 4.7 | Clock rounding edge | `clock(59.95) === '1:00.0'` in both languages; unit check + Python vector | ✅ |
| 4.8 | Edge cases (silence, short burst, merged pair, hysteresis, zone boundaries, repeat draws) | 29 unit checks in `scripts/check-units.mjs` | ✅ |

## 5. RBAC — three tiers with real gating

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 5.1 | Standard / Pro / Admin tiers | `CAPABILITIES` in `src/lib/state/hall.svelte.js` | ✅ |
| 5.2 | Capability checks gate UI, not just labels | `can()` used by dock, meters, export, inspector; `setRbac()` re-evaluates | ✅ |
| 5.3 | L3 inspector requires Admin | dock opens inspector only after `can('inspector')`; auto-elevates with an explicit toast | ✅ |
| 5.4 | Badge mirrors the active tier | `.rbac` badge in `HeaderBar`; smoke asserts `Standard` at boot | ✅ |

## 6. Hardware permission gatekeeper

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 6.1 | Mic, notifications/exact alarms, gyro, gamepad, haptics, camera, storage.persist | `probePermission()` in `src/lib/state/hall.svelte.js` (7 capabilities) | ✅ |
| 6.2 | ACTIVE / SIMULATOR ACTIVE / RESTRICTED badges | `Gatekeeper.svelte` state pills; smoke shows `SIMULATOR ACTIVE` when the mic is denied | ✅ |
| 6.3 | One-tap simulators for every blocked capability | `simulate()` per capability, deterministic frames for the mic | ✅ |
| 6.4 | Honest labelling of simulated input | "SIMULATOR ACTIVE" + "demo audio" copy in `LaughLab` and the meter header | ✅ |

## 7. Local-first data — vault, CRDT, sync queue

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 7.1 | Exactly five stores: `shows`, `bits`, `sessions`, `outbox`, `settings` | `src/lib/db/vault.js` + unit checks | ✅ |
| 7.2 | IndexedDB with working in-memory fallback | `memoryStore()` implements put/get/getAll/delete/clear and returns `{ result }`; unit checks cover the fallback | ✅ |
| 7.3 | HLC timestamps, LWW, field-wise merge | `src/lib/db/crdt.js`; 4 unit checks (advance, node tiebreak, LWW, merge) | ✅ |
| 7.4 | Backoff sync queue capped at 30 s | `src/lib/db/syncQueue.js`; unit test asserts every delay ≤ 30 000 ms | ✅ |
| 7.5 | Queue depth visible in the Inspector | "Sync queue" card in `AdminInspector.svelte` | ✅ |
| 7.6 | Offline indicator without breaking the app | `hall.netOnline` + header `OFFLINE` chip + toast; SW never caches `/api/` | ✅ |

## 8. APK Download Hub — never 404

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 8.1 | Dynamic bootstrap-APK fallback | `api/laughloom.py` and the client synthesise a zip when no artifact exists; smoke `download path verified or synthesized` | ✅ |
| 8.2 | Never 404 | `x-laughloom-never-404: synthesized`; smoke step 9 | ✅ |
| 8.3 | Inline-SVG QR (no network QR service) | `src/lib/qr.js` generates paths; smoke `ticket has a scannable QR (SVG path)` | ✅ |
| 8.4 | SHA-256 + size + telemetry | Hub lists bytes and digest; `check-budget` prints digest, CI uploads artifact | ✅ |
| 8.5 | Honest label: bootstrap ≠ native build | "Bootstrap Package — install the CI build for the native app" | ✅ |
| 8.6 | Both Kotlin plugins complete and compilable | `LaughAlarmPlugin.kt` (`setExactAndAllowWhileIdle`, cancel, boot receiver reschedule) and `LaughTimerPlugin.kt` (foreground service, wake lock, `lightZone` events, per-zone vibration, persistent notification); registered in `MainActivity.kt` | ⚠️ compiled in CI only (no JDK here) |

## 9. Share, QR, presence

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 9.1 | `LAUGH-LOOM://v1:` packs for set / lineup / venue | `src/lib/share/packs.js`; 3 packs round-trip in `check-packs.mjs` | ✅ |
| 9.2 | Malformed codes rejected | `LAUGH-LOOM://v1:not-base64!!` → rejected | ✅ |
| 9.3 | Packs are readable offline and resolvable server-side | JS decode in the bundle; `POST /api/share` resolves on Vercel with Python | ✅ |
| 9.4 | Share surface has QR + copy + honest copy | `ShareSheet` / `LaughLab` share tab | ✅ |

## 10. Visual system

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 10.1 | WebGL2 spotlight underlay + laugh wave | `src/lib/gl/underlay.js`, `laughWave.js`; shaders `src/shaders/*.frag` | ✅ |
| 10.2 | Shaders parse and use ascending smoothsteps | `scripts/check-shaders.mjs` via `@shaderfrog/glsl-parser` (14 / 15 nodes) | ✅ |
| 10.3 | Gooey metaball dock with exactly `feGaussianBlur 10` + `feColorMatrix … 21 -9` | SVG filter in `+page.svelte`; filter applied only to the `.dock-goo` surface so labels stay crisp | ✅ |
| 10.4 | Springs via `svelte/motion` | `TheLight` bloom spring, `LotteryReveal` spring transitions | ✅ |
| 10.5 | Four themes incl. Spotlight `#FF5B00` and Eco-Glass fallback | `THEMES`; smoke `theme switches live` | ✅ |
| 10.6 | Reduced motion respected | `@media (prefers-reduced-motion: reduce)` disables dock and drawer transitions | ✅ |

## 11. Input & assist

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 11.1 | Shortcuts `L`, `space`, `B`, `←`/`→`, `/`, `?` | `svelte:window onkeydown` in `+page.svelte`; `?` opens `Shortcuts` sheet | ✅ |
| 11.2 | W3C Gamepad API | `probePermission('gamepad')` + `hall.gamepad` polling in `hall.svelte.js`, mapped to the same verbs | ✅ |
| 11.3 | Presets Guided / Professional / Stage Mode | `setPreset()`; Stage Mode opens THE LIGHT and hides all chrome | ✅ |
| 11.4 | Guided coach tour (4 steps) that persists dismissal | `CoachTour.svelte` → `hall.coach.seen`; smoke `guided preset shows coach tour` / `tour can be skipped` | ✅ |
| 11.5 | Stage standby screen after closing the light | `StageStandby.svelte`; smoke `closing the light reveals stage standby` / `exiting stage mode restores the hall` | ✅ |

## 12. Honest labelling (non-negotiable)

| Copy | Where |
| --- | --- |
| "Demo Hall — delete anytime" | header, hero, README |
| "laugh events detected by volume bursts — not AI laughter recognition" | `LaughMeter`, `LaughLab` |
| "Demo booking — no payment processing wired" | `BookingSheet` |
| "SIMULATOR ACTIVE" / "demo audio" | meter + gatekeeper |
| "Bootstrap Package — install the CI build for the native app" | `DownloadHub` |
| "Demo content · no streaming catalog · CC0 synthesized audio" | `LaughLab`, README |
| "One external script: Home Beacon (announcements/maintenance); the hall works without it" | `index.html`, README §Third-party beacon |

## 13. Installability & zero TypeScript

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 13.1 | Web manifest + icons | `public/manifest.webmanifest`, `icon.svg`, `icon-maskable.svg`; budget check asserts they ship | ✅ |
| 13.2 | Service worker, network-first shell, never caches `/api/` | `public/sw.js` cache `laughloom-shell-v59`; registered in production only | ✅ |
| 13.3 | 0.0 % TypeScript | `scripts/guard-no-ts.mjs` fails on `.ts/.tsx/tsconfig.json/lang="ts"`; `jsconfig.json` only | ✅ |
| 13.5 | CI runs the same gate on Node 22 / Python 3.12 / Temurin 21 | `.github/workflows/build-and-bundle-apk.yml`: verify job 32–42 s, APK job 1 m 40 s, artifacts `laughloom-web`, `laughloom-release-apk`, `laughloom-bootstrap` | ✅ |
| 13.4 | Stack composition manifest regenerated at build | `scripts/gen-manifest.mjs`; latest: Svelte 38.1 % · JS 34.9 % · CSS 13.4 % · Python 7.1 % · Kotlin 4.7 % · GLSL 1.4 % · HTML 0.2 % | ✅ (measured) |

> Composition is measured from real line counts, not padded. The champion shares
> (Svelte ≈46 %, JS ≈28 %, Python ≈13 %, Kotlin ≈7 %, GLSL ≈3 %, CSS ≈3 %) describe the
> reference build; this repo reports its own honest split. Python is canonical and
> mirrored in JS, so Python's share is structural, never required at runtime.

---

## 14. Performance budgets

Enforced by `scripts/check-budget.mjs` (runs after `vite build` in `npm run verify` and CI).

| Metric | Budget | Measured | Headroom |
| --- | --- | --- | --- |
| JavaScript (raw) | 320.0 kB | **245.1 kB** | 74.9 kB |
| JavaScript (gzip) | 110.0 kB | **89.0 kB** | 21.0 kB |
| CSS (raw) | 64.0 kB | **42.7 kB** | 21.3 kB |
| CSS (gzip) | 14.0 kB | **9.3 kB** | 4.7 kB |
| `dist/` total (raw) | 460.0 kB | **287.8 kB** | 172.2 kB |
| JS chunks | 3 | **1** | 2 |
| Initial payload (JS + CSS, gzip) | — | **98.3 kB** | — |
| Production build wall time | 10 s | **≈2.3 s** | 7.7 s |
| Shipped artifacts | must exist | manifest, `sw.js`, 2 icons, bootstrap APK | — |

**Runtime budgets targeted in the UI**

| Interaction | Budget | Where enforced |
| --- | --- | --- |
| Tap RUN THE LIGHT → timer visible | ≤ 1 000 ms | smoke assertions (`< 1 s`, measured ~30 ms in jsdom) |
| Curtain intro | ≤ 1 600 ms, skippable | `+page.svelte` timeout + `IntroCurtain` skip |
| Drawer transition (Depth Push) | 320–420 ms | CSS transitions, `prefers-reduced-motion` off-switch |
| Meter/underlay frame budget | ≤ 16 ms on desktop, 30 fps floor | single rAF loop, half-resolution underlay, Eco-Glass low-power mode |
| Idle dock recess | 6 000 ms | smoke `idle dock recesses` |

---

## 15. Test inventory

| Suite | Command | Count |
| --- | --- | --- |
| Python golden vectors | `python3 python_laugh/run_tests.py` | 16 |
| JS golden vectors | `node scripts/check-golden.mjs` | 16 |
| Vault / CRDT / engines / edge cases | `node scripts/check-units.mjs` (`npm run test:units`) | 29 |
| Share packs | `node scripts/check-packs.mjs` | 5 |
| GLSL parse | `node scripts/check-shaders.mjs` | 2 files |
| Performance budget | `node scripts/check-budget.mjs` | 7 checks |
| Headless UI | `npm run smoke` | 31 interaction steps |
| TypeScript guard | `node scripts/guard-no-ts.mjs` | 1 gate |

## 16. Known limitations (stated, not hidden)

1. **Native Gradle compile runs in CI only** — this sandbox has no JDK/Android SDK. The two
   Kotlin plugins and `MainActivity` registration are complete; the APK job in
   `.github/workflows/build-and-bundle-apk.yml` is the compile gate. **Verified green:**
   run [`48724364001`](https://github.com/kennedy-blip/comedy-hall/actions/runs/48724364001)
   built the web bundle, `npx cap add android`, staged the plugin sources, ran
   `./gradlew assembleRelease`, and uploaded the `laughloom-release-apk` artifact
   (job 1 m 40 s). The Download Hub links to that workflow for the real installable build.
2. **The Download Hub ships a bootstrap package** (2 410 B, SHA-256
   `b030255c70b24445…`) synthesized on the fly so the link never 404s. The installable
   native app is the CI artifact; the UI says so.
3. **Headless UI testing is jsdom**, not a real browser (sandbox lacks `libnss3`). Canvas,
   `createObjectURL`, and notification grants degrade to simulators, which is exactly the
   fallback path users on restricted hardware see.
4. **Python here is 3.11.2**; CI and Vercel use 3.12. Vectors are language-version
   independent (pure math, no locale/timezone dependence).
5. **No payments** — bookings are demo tickets only, labelled as such.
6. **Laugh detection is an energy/hysteresis heuristic**, not AI recognition, and is
   labelled that way in every surface that shows it.
7. **Production host** — https://laughloom.vercel.app (Vercel project `laughloom`, built from
   `main`). `/api/parity` returns `pass: true` from the deployed Python 3.12 function. The
   workflow's optional `deploy` job still no-ops when `VERCEL_TOKEN` is absent; deployments in
   this session were created through the Vercel connector, and the account's free plan caps
   API deployments per day (`api-deployments-free-per-day`), so a redeploy can be rate-limited.

---

## 17. Phase log (Section 11 order)

| Phase | Deliverable | Acceptance |
| --- | --- | --- |
| 1 | Shell, hall, chrome, drawers | smoke boots, 30 seats, 6 dock buttons |
| 2 | Four engines ×2 | 16 Python + 16 JS vectors |
| 3 | Vault, CRDT, sync | 29 unit checks incl. backoff cap |
| 4 | Bucket, booking, QR, lights | smoke lottery order + ticket QR |
| 5 | Set-Loom + THE LIGHT | `4:08.5` timing, YELLOW landing |
| 6 | Laugh Lab, mic, demo audio | LPM ~28, SIMULATOR ACTIVE |
| 7 | Share packs + serverless | pack round-trip, `/api/parity`, `/api/share` |
| 8 | RBAC, gatekeeper, inspector | L3 gating, parity board, `0.0 % TS` |
| 9 | Native shell, APK hub, plugin pair | never-404 link, Kotlin pair registered |
| 10 | Stage Mode, coach tour, replay, PWA, budgets | 31 smoke steps, 7 budget checks |
