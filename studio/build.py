#!/usr/bin/env python3
"""
Comedy Hall — zero-budget builder.

Turns an episode JSON + a folder of per-line audio into a captioned vertical MP4
(or a wide one), using only ffmpeg. No API keys, no paid services.

    python3 build.py episode.example.json --audio-dir ../pilot/lines
    python3 build.py episode.json                      # uses ./out/lines
    python3 build.py episode.json --wide --gap 0.6

Needs: ffmpeg on PATH (or FFMPEG=/path/to/ffmpeg), ffprobe for timing.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

FFMPEG = os.environ.get("FFMPEG") or shutil.which("ffmpeg") or "ffmpeg"


def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(" ".join(args)[:500] + "\n" + r.stderr[-2000:] + "\n")
        raise SystemExit("ffmpeg failed")
    return r


def dur(path):
    """Duration in seconds. Uses ffprobe when present, otherwise reads ffmpeg's banner."""
    probe = os.environ.get("FFPROBE") or shutil.which("ffprobe")
    if probe and os.path.basename(probe) != os.path.basename(FFMPEG):
        r = subprocess.run([probe, "-v", "error", "-show_entries", "format=duration",
                            "-of", "default=nw=1:nk=1", path],
                           capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip():
            return float(r.stdout.strip())
    r = subprocess.run([FFMPEG, "-i", path], capture_output=True, text=True)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", r.stderr or "")
    if not m:
        raise SystemExit(f"cannot read duration of {path}")
    h, mi, se = int(m.group(1)), int(m.group(2)), float(m.group(3))
    return h * 3600 + mi * 60 + se


def wrap(text, width):
    words, out, line = text.split(), [], ""
    for w in words:
        if len(line) + len(w) + 1 <= width:
            line = (line + " " + w).strip()
        else:
            out.append(line)
            line = w
    if line:
        out.append(line)
    return out


def ts(t):
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--audio-dir", default="out/lines")
    ap.add_argument("--out", default="out/episode.mp4")
    ap.add_argument("--gap", type=float, default=0.45, help="silence between lines (s)")
    ap.add_argument("--wide", action="store_true", help="16:9 instead of 9:16")
    ap.add_argument("--work", default="out/build")
    args = ap.parse_args()

    ep = json.load(open(args.episode, encoding="utf-8"))
    chars = ep.get("characters", {})
    os.makedirs(args.work, exist_ok=True)
    if os.path.dirname(args.out):
        os.makedirs(os.path.dirname(args.out), exist_ok=True)

    W, H = (1920, 1080) if args.wide else (1080, 1920)
    files, events, t = [], [], 0.0

    for i, ln in enumerate(ep["lines"], 1):
        spk = ln["speaker"]
        cand = None
        for ext in ("mp3", "wav"):
            p = os.path.join(args.audio_dir, f"{i:02d}-{spk}.{ext}")
            if os.path.exists(p):
                cand = p
                break
        if not cand:
            raise SystemExit(
                f"missing audio for line {i} ({spk})\n"
                f"  looked for {args.audio_dir}/{i:02d}-{spk}.mp3\n"
                f"  run:  python3 voices.py {args.episode}   (or record it yourself)"
            )
        d = dur(cand)
        files.append(cand)

        col = chars.get(spk, {}).get("color", "&H00FFFFFF&")
        width = 52 if args.wide else 30
        lines = wrap(ln["text"], width)
        groups = [lines[i:i + 2] for i in range(0, len(lines), 2)]
        weight_total = sum(len(" ".join(g)) for g in groups) or 1
        cursor = t
        for gi, g in enumerate(groups):
            share = d * (len(" ".join(g)) / weight_total)
            body = "\\N".join(g)
            label = f"{{\\c{col}}}{spk.upper()}{{\\c&H00FFFFFF&}}\\N" if gi == 0 else ""
            events.append((cursor, cursor + share, label + body))
            cursor += share
        t += d + args.gap

    total = max(1.0, t - args.gap)

    # --- audio: decode -> mono 48k -> concat with gaps -> loudness normalise ---
    wavs = []
    for idx, f in enumerate(files):
        w = os.path.join(args.work, f"{idx:03d}.wav")
        run([FFMPEG, "-y", "-v", "error", "-i", f, "-ar", "48000", "-ac", "1", w])
        wavs.append(w)

    gap = os.path.join(args.work, "gap.wav")
    run([FFMPEG, "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
         "-t", f"{args.gap}", gap])

    lst = os.path.join(args.work, "list.txt")
    with open(lst, "w", encoding="utf-8") as fh:
        for w in wavs:
            fh.write(f"file '{os.path.abspath(w)}'\nfile '{os.path.abspath(gap)}'\n")

    audio = os.path.join(args.work, "audio.mp3")
    run([FFMPEG, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
         "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "libmp3lame", "-b:a", "160k", audio])

    # --- captions (ASS: styled, burned in, readable when muted) ---
    ass = os.path.abspath(os.path.join(args.work, "captions.ass"))
    fs = 52 if args.wide else 62
    mv = 90 if args.wide else 210
    with open(ass, "w", encoding="utf-8") as fh:
        fh.write("[Script Info]\nScriptType: v4.00+\nPlayResX: %d\nPlayResY: %d\n"
                 "WrapStyle: 2\nScaledBorderAndShadow: yes\n\n" % (W, H))
        fh.write("[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, "
                 "OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, "
                 "Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, "
                 "MarginV, Encoding\n")
        fh.write("Style: Cap,DejaVu Sans,%d,&H00FFFFFF,&H000000FF,&H00140E18,&H8C000000,"
                 "-1,0,0,0,100,100,0,0,1,5,2,2,60,60,%d,1\n\n" % (fs, mv))
        fh.write("[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, "
                 "MarginV, Effect, Text\n")
        for a, b, txt in events:
            fh.write(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{txt}\n")

    # --- video ---
    bg = ep.get("background")
    if bg and os.path.exists(os.path.join(os.path.dirname(args.episode), bg)) and not os.path.isabs(bg):
        bg = os.path.join(os.path.dirname(args.episode), bg)
    if bg and os.path.exists(bg):
        src = ["-loop", "1", "-t", f"{total:.2f}", "-i", bg]
        vf = [f"scale={W}:{H}:force_original_aspect_ratio=increase", f"crop={W}:{H}",
              f"zoompan=z='1+{0.20 / total:.6f}*on':x='iw/2-(iw/zoom/2)'"
              f":y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps=30"]
    else:
        src = ["-f", "lavfi", "-t", f"{total:.2f}", "-i", f"color=c=0x120d18:s={W}x{H}:r=30"]
        vf = []

    if not args.wide:
        vf += [f"drawbox=x=0:y={int(H*0.55)}:w={W}:h={int(H*0.12)}:color=black@0.10:t=fill",
               f"drawbox=x=0:y={int(H*0.67)}:w={W}:h={int(H*0.13)}:color=black@0.20:t=fill",
               f"drawbox=x=0:y={int(H*0.80)}:w={W}:h={int(H*0.20)}:color=black@0.32:t=fill"]
    vf += [f"ass={ass}", "format=yuv420p"]
    run([FFMPEG, "-y", "-v", "error"] + src + ["-i", audio,
         "-map", "0:v", "-map", "1:a", "-t", f"{total:.2f}",
         "-vf", ",".join(vf), "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
         "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", args.out])

    print(f"done: {args.out}  |  {total / 60:.1f} min  |  {W}x{H}  |  "
          f"{os.path.getsize(args.out) / 1e6:.1f} MB  |  {len(files)} lines")


if __name__ == "__main__":
    main()
