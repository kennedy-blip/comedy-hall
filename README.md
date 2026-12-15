# LAUGH-LOOM — comedy hall, all-in-one

A comedy-club / open-mic night platform where every premium feature is free:
show listings, seat maps with sightline scoring, demo bookings with offline QR
tickets, bucket sign-ups with a provably deterministic lottery, THE LIGHT stage
timer, a set-writing studio, a microphone laugh tracker, and shareable
`LAUGH-LOOM://v1:` packs.

**Showtime-first, clutter-never.** The hall is the app. Engineering surfaces live
inside the Admin Inspector.

**Live:** <https://laughloom.vercel.app> · **Release:** [v1.0.0-build.59](https://github.com/kennedy-blip/comedy-hall/releases/tag/v1.0.0-build.59)
(`app-debug.apk` sideload build, `app-release-unsigned.apk`, SHA-256) · **CI:** [build-and-bundle-apk](https://github.com/kennedy-blip/comedy-hall/actions/workflows/build-and-bundle-apk.yml)

- **Package** `com.laughloom.app` · **Version** `1.0.0-build.59`
- **Stack** Svelte 5 (JS-only) · pure ES2024 · Python 3.12 · Kotlin · GLSL · CSS
- **TypeScript** 0.0% — enforced by `scripts/guard-no-ts.mjs` in CI

---

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production bundle (also regenerates stack manifest + bootstrap APK)
npm run verify     # TS guard · Python vectors · JS vectors · units · packs · shaders
                   # · build · performance budget · headless smoke
npm run test:units # 29 vault/CRDT/engine edge-case checks
npm run check:budget # shipped-byte budgets against dist/
```

App opens onto **TONIGHT** — the demo hall's live night, the running order, and one
giant pill: **🎤 RUN THE LIGHT**. Tap it (or press `L`) and you are running a set.

> The bundled venue, shows, comedians and bits are **demo content** — labelled
> "Demo Hall — delete anytime". No streaming catalog is bundled; the demo crowd
> audio is synthesized from the committed envelope fixture.

## Golden vectors

Four engines exist twice — canonical Python in `python_laugh/` and bit-identical
ES2024 mirrors in `src/lib/engines/`:

| Engine | Vector |
| --- | --- |
| `laugh.py` ↔ `laughMeter.js` | crowdA fixture (500 frames, 25 ms hop) → events `[[150,700],[2600,3400],[9000,9500]]`, **LPM 14.4**, peak **−12.4 dBFS** |
| `seatsight.py` ↔ `seatSight.js` | loft30 5×6 → 30 scores ±0.01, top-3 `R1C3 · R1C4 · R2C3` |
| `settimer.py` ↔ `setTimer.js` | 82.0 + 111.0 + 55.5 = **248.5 s (4:08.5)**, lands **YELLOW**, 21.5 s to red |
| `bucketlot.py` ↔ `bucketLot.js` | `LAUGH LOFT\|2025-01-06` → seed **3839220761**, exact 10-name order |

```bash
python3 python_laugh/run_tests.py     # 16 Python vectors
node scripts/check-golden.mjs         # 16 JS vectors
node scripts/check-packs.mjs          # LAUGH-LOOM://v1: pack round-trip
npm run smoke                         # headless jsdom: booking, QR, lottery, light, meter
```

The Admin Inspector runs the JS suite live, shows the Python snapshot, and can
query the live Python runtime at `/api/parity`.

## What's inside

| Surface | Notes |
| --- | --- |
| **TONIGHT** | Night board with a tap-through night calendar, lineup, venue page, seat map with SEAT-SIGHT scores, "Best 4 seats", demo booking → locally generated QR ticket, comedian profiles + follows. |
| **THE BUCKET** | Sign-up (name, set length, new-material flag), seeded draw with name-by-name flip reveal, host running-order override, bucket-call notification. |
| **THE LIGHT** | Full-screen green → yellow → red → blackout timer, slot presets, performer handoff, haptics, gamepad, native foreground-service hook. |
| **SET-LOOM** | Bit library, sentence-level laugh markers, drag-ordered set builder with live timing ("4:08.5 · lands YELLOW"), callback matcher, rehearsal into LAUGH-TRACKER. |
| **LAUGH LAB & SHARE** | Envelope analytics (WebGL2 ribbon), LPM/peak/event timeline, per-bit breakdown, JSON export, share packs + QR, **session replay** of a recorded set, visible sync queue with jittered exponential backoff. |
| **Admin Inspector** | Parity board (JS vs Python), envelope viewer, seat geometry visualizer, lottery seed + PRNG trace, vault/sync internals, measured stack composition, telemetry export. |
| **Stage Mode** | Chrome-free standby screen, oversized RUN THE LIGHT pill, up-next chip, keyboard hints; closing the light returns to standby, `Exit stage mode` restores the hall. |
| **Guided tour** | Four coach marks on first run (professional preset), dismissal persisted in the vault. |

### Third-party beacon

`index.html` loads one external script: **Home Beacon** (`home-beacon.js?v=2.2.0`,
project `86aa5ce5…`), which posts heartbeats to the owner's Supabase project and can
render a house announcement, a launcher button, or a maintenance overlay. It is
`defer`, best-effort, and the hall works completely without it — offline, blocked by
an extension, or in the native shell. Delete that one `<script>` tag to remove it.
The launcher is offset above the gooey dock and hidden in Stage Mode and inside THE
LIGHT; that is the only styling this repo applies to it.

### Honest labelling (by design)

- Laugh events are **volume-burst detections**, not AI laughter recognition.
- Bookings end in a local QR ticket: **"Demo booking — no payment processing wired."**
- Denied mic → the demo crowd feed drives the meter with **SIMULATOR ACTIVE**.
- The download is a **Bootstrap Package**; the installable native build is the CI artifact.
- Composition percentages in the Inspector are measured from the tree at build time.

## Offline-first vault

`src/lib/db/vault.js` — IndexedDB with exactly five stores:
`shows` · `bits` · `sessions` · `outbox` · `settings`. Follows, running orders and
set edits merge last-writer-wins per field via HLC (`src/lib/db/crdt.js`). The
outbox backs off 0.5 s → 30 s, jittered ±20%.

Everything above works in airplane mode. Python exists for parity verification
and share-code resolution only.

## Installable & offline

`public/manifest.webmanifest` + `public/sw.js` (production only): network-first for
navigations, stale-while-revalidate for assets, **`/api/` is never cached**. The
header shows an `OFFLINE` chip when the network drops; every hall feature keeps
working from the vault, and the outbox drains when connectivity returns.

Permanent chrome is one header bar capped at `8vh`; the gooey dock recesses after
6 s idle and wakes on any pointer, key, scroll or focus event.

## Budgets

`scripts/check-budget.mjs` fails the build past **320 kB JS / 110 kB gzip**,
**64 kB CSS / 14 kB gzip**, 460 kB `dist/`, or 3 JS chunks, and asserts the PWA
manifest, icons, service worker and bootstrap APK all ship. Current run:
**245 kB JS (89 kB gz) · 43 kB CSS (9 kB gz) · one chunk · ~2.3 s build**.

Full acceptance evidence per requirement: **[`CHECKLIST.md`](CHECKLIST.md)**.

## Input

`L` run the light · `space` start/pause · `N` next performer · `R` reset · `B` bucket ·
`←/→` night · `/` search · `?` shortcuts. W3C Gamepad: **A** start/pause, **B** advance,
**D-pad** seat navigation, **X** book.

## Native shell

`android/app/src/main/java/com/laughloom/app/plugins/`

- `LaughAlarmPlugin.kt` — `setExactAndAllowWhileIdle`, persisted alarms, boot reschedule, notifications.
- `LaughTimerPlugin.kt` — foreground `LightService`, `PARTIAL_WAKE_LOCK`, chronometer notification, per-zone `VibrationEffect`, `lightZone` events to JS.

CI (`.github/workflows/build-and-bundle-apk.yml`) builds the web bundle, runs the full
verify gate, `npx cap add android`, copies the plugin sources in, and runs
`./gradlew assembleRelease`, uploading the APK artifact. Latest run: **verify 42 s ·
Capacitor + Gradle release 1 m 40 s · three artifacts** (web build, release APK,
bootstrap package). `capacitor.config.json` is intentionally JSON — the CLI cannot read
an ESM config under `"type": "module"`.

## Serverless

`api/laughloom.py` (Vercel Python 3.12) exposes `/api/parity`, `/api/share`, and
`/api/apk`. The last one synthesizes the bootstrap APK at request time — the
download path cannot 404, and the client synthesizes locally as a final fallback.
