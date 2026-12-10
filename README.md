# Comedy Hall

A mobile-first virtual comedy studio concept: **four recurring Kenyan characters** who argue in Sheng, English and Swahili, and turn one episode into six publishable videos.

This repo is a **reasoning artefact plus a working slice** — not the product. It exists to answer three questions before any money is spent: *can the voices sound real, is it funny as audio, and what does an episode actually cost?*

## Start here

| | |
|---|---|
| **Open the concept** | `concept/index.html` — the visual + interactive walkthrough (play the pilot, move the cost sliders) |
| **Read the reasoning** | [`docs/COMEDY_HALL.md`](docs/COMEDY_HALL.md) — verdict, cast architecture, economics, risk register, 8-week plan |
| **Hear the pilot** | `pilot/comedy-hall-pilot-ep1.mp3` — 2:24, four voices, real recording |
| **See an export** | `concept/assets/comedy-hall-vertical-clip.mp4` — 46 s, 1080×1920, built from the same audio |

## Run it locally

```bash
cd concept && python3 -m http.server 8000 --bind 0.0.0.0
# open http://localhost:8000
```

Static HTML/CSS/JS, no build step, no dependencies. Deploys to Vercel as-is (see `vercel.json`).

## The one-paragraph thesis

The comedy lives in the writing and the voices, which cost almost nothing; it dies in the rendering, which is where the money, the latency and the retakes are. So: build an **audio-first performance engine**, prove four characters are funny with your eyes closed, and treat video as a packaging layer assembled from a fixed, reusable shot bank. Fully generative 25-minute video costs ≈$1,080 per episode; this architecture costs ≈$10–20, or ≈$2 for audio alone.

## Contents

```
concept/index.html            the concept page (self-contained)
concept/assets/               cast stills, studio, BTS, pilot audio, vertical MP4
pilot/lines/*.mp3             the ten individual takes, one per host turn
docs/COMEDY_HALL.md           the full strategy note
```

All cast imagery is AI-generated concept art. The voices are synthetic; the characters are fictional.

## If the budget is zero

Start with [`docs/NO-MONEY-PATH.md`](docs/NO-MONEY-PATH.md) — the same idea resequenced around no capital: sell the output before you build the machine, and use `studio/` (free Kenyan TTS + ffmpeg) to make clips today.

```bash
cd studio && python3 voices.py episode.example.json && python3 build.py episode.example.json
```
