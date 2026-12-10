# studio/ — the KES 0 pipeline

Script → audio → captioned MP4. No API keys, no subscriptions, no GPU.
Only `ffmpeg` (free) and optionally `edge-tts` (free).

```bash
pip install edge-tts                # once, only if you want free TTS voices
cd studio
python3 voices.py episode.example.json        # -> out/lines/NN-speaker.mp3
python3 build.py  episode.example.json       # -> out/episode.mp4  (1080x1920)
python3 build.py  episode.example.json --wide # -> 1920x1080 for YouTube
```

On Windows, use `python` instead of `python3`, and install ffmpeg from ffmpeg.org
(or `winget install ffmpeg`). On Android/iOS you can do the same job in CapCut for free —
this script exists so you don't have to.

## The episode file

`episode.example.json` is a whole episode: characters, voices, colours, lines.
Copy it, change the topic, keep the four characters. That's the show.

```json
{ "speaker": "shanice", "text": "Kim, babe, nobody understands your references." }
```

Each line becomes `out/lines/01-zawadi.mp3`, `02-kim.mp3`, … **One file per line is
the whole editing model** — a bad joke is re-recorded in seconds, not re-rendered
with the episode.

## Two ways to fill out/lines

**1. Free TTS (fast, not authentic).** `voices.py` uses Microsoft Edge's read-aloud
endpoint: `sw-KE-ZuriNeural`, `sw-KE-RafikiNeural` (Kenyan Swahili),
`en-KE-AsiliaNeural`, `en-KE-ChilembaNeural` (Kenyan English). Four voices, four
characters, separated by rate and pitch. Good enough to test formats and ship clips.
It will not fool anyone who speaks Sheng. Undocumented endpoint: stable for years,
can break, costs nothing — so nothing is lost if it does.

**2. Your own mouth (slower, actually funny).** Record each line on your phone,
rename it `01-zawadi.mp3`, drop it in `out/lines/`, run `build.py`. One person can
voice four characters: change posture, pace and mic distance between takes. Duvet
over the head for the quiet room. This is the version that can build an audience.

## What the builder does

- decodes every line to 48 kHz mono and joins them with 0.45 s of silence (`--gap`)
- loudness-normalises to −16 LUFS, so the clips don't jump in volume between takes
- writes styled `.ass` captions (two lines per card, timed by text length) and burns
  them in — most people watch muted, so captions are not optional
- adds a subtle bottom scrim so text stays readable over any background
- renders 1080×1920 with a slow push-in on the background still, H.264 + AAC, faststart

Output is a normal MP4 you can post, or hand to a client.

## Publishing notes

- Keep vertical clips under ~60 MB; a 3-minute 1080p file is heavy for Kenyan mobile data.
- Post the same file to TikTok, Shorts and Reels. WhatsApp Status is the real
  distribution layer in Kenya — a 9:16 file under 30 s works best there.
- Don't put a logo at the start. Open on a face and a sentence already in progress.
