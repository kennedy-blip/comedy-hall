#!/usr/bin/env python3
"""
Comedy Hall — free voice renderer.

Renders each line of an episode to out/lines/NN-speaker.mp3 using Microsoft Edge's
free read-aloud voices (Kenyan Swahili + Kenyan English). No API key, no card.

    pip install edge-tts
    python3 voices.py episode.example.json          # -> out/lines/*.mp3
    python3 voices.py episode.example.json --force  # re-render everything

Only four Kenyan voices exist, so the four characters share them and are separated
by rate and pitch (see "characters" in the episode file). Your own mouth beats all four:
record each line on your phone, name it NN-speaker.mp3, skip this script entirely.
"""
import argparse
import asyncio
import json
import os
import sys

try:
    import edge_tts
except ImportError:
    raise SystemExit("pip install edge-tts")


async def render(text, voice, rate, pitch, out):
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(out)


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--out-dir", default="out/lines")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    ep = json.load(open(args.episode, encoding="utf-8"))
    chars = ep["characters"]
    os.makedirs(args.out_dir, exist_ok=True)

    for i, ln in enumerate(ep["lines"], 1):
        spk = ln["speaker"]
        cfg = chars.get(spk, {})
        path = os.path.join(args.out_dir, f"{i:02d}-{spk}.mp3")
        if os.path.exists(path) and not args.force:
            print(f"cached  {path}")
            continue
        try:
            await render(ln["text"], cfg.get("voice", "sw-KE-RafikiNeural"),
                         cfg.get("rate", "+0%"), cfg.get("pitch", "+0Hz"), path)
            print(f"ok      {path}")
        except Exception as e:
            print(f"FAILED  line {i} ({spk}): {e}", file=sys.stderr)

    print(f"\nnow run:  python3 build.py {args.episode}")


if __name__ == "__main__":
    asyncio.run(main())
