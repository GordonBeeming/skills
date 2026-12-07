"""voice-check.py - does a take sound like the voice User picked?

Measures a narration take (median pitch, pitch movement, pace) and compares it with the voice's
`profile` in assets/voices.json. The profile was measured from the audition clips User chose, so a
take inside it sounds like him on a good day; one outside it is the "luck of the draw" version and
gets regenerated. Loudness is not checked: renders normalise it.

  uv run --quiet --with numpy python voice-check.py --voice user --wav take.wav --timestamps take.json

Prints one JSON line: {"pass": bool, "metrics": {...}, "outside": [...], "distance": float}.
Exit 0 inside the profile, 1 outside it, 2 on bad input or a voice with no profile.
"""
import argparse
import json
import sys
import wave
from pathlib import Path

import numpy as np

VOICES = Path(__file__).resolve().parent.parent / "assets" / "voices.json"


def load(path: Path) -> tuple[np.ndarray, int]:
    with wave.open(str(path), "rb") as w:
        sr, n, sw, ch = w.getframerate(), w.getnframes(), w.getsampwidth(), w.getnchannels()
        if sw not in (2, 4):
            raise ValueError(f"unsupported sample width {sw} bytes in {path}")
        x = np.frombuffer(w.readframes(n), dtype=np.int16 if sw == 2 else np.int32).astype(np.float64)
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    return x / float(2 ** (8 * sw - 1)), sr


def pitch_track(x: np.ndarray, sr: int, fmin: float, fmax: float) -> np.ndarray:
    """Autocorrelation pitch per 40 ms frame (10 ms hop). Unvoiced and quiet frames are dropped.
    fmin/fmax come from the voice's profile: an open-ended range lets the tracker jump an octave,
    which reads as a wildly expressive take when it isn't."""
    fl, hl = int(0.04 * sr), int(0.01 * sr)
    lmin, lmax = int(sr / fmax), int(sr / fmin)
    win = np.hanning(fl)
    out = []
    for i in range(0, len(x) - fl, hl):
        f = x[i:i + fl] * win
        if np.sqrt(np.mean(f ** 2)) < 0.01:
            continue
        ac = np.correlate(f, f, "full")[fl - 1:]
        if ac[0] <= 0:
            continue
        seg = ac[lmin:lmax] / ac[0]
        k = int(np.argmax(seg))
        if seg[k] >= 0.45:
            out.append(sr / (lmin + k))
    return np.array(out)


def measure(wav: Path, timestamps: Path, fmin: float, fmax: float) -> dict:
    x, sr = load(wav)
    f0 = pitch_track(x, sr, fmin, fmax)
    if len(f0) < 50:
        raise ValueError(f"too little voiced audio in {wav} to measure ({len(f0)} frames)")
    med = float(np.median(f0))
    st = 12 * np.log2(f0 / med)
    st = st[np.abs(st) < 7]
    a = json.loads(timestamps.read_text())
    chars, starts, ends = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]
    spoken = ends[-1] - starts[0]
    if spoken <= 0:
        raise ValueError(f"no speech span in {timestamps}")
    # Characters per second holds across scripts; words per second swings with word length.
    letters = sum(1 for c in chars if not c.isspace())
    return {"f0_hz": round(med, 1), "pitch_movement_st": round(float(np.std(st)), 2),
            "chars_per_s": round(letters / spoken, 2), "duration_s": round(len(x) / sr, 2)}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--voice", required=True)
    ap.add_argument("--wav", required=True, type=Path)
    ap.add_argument("--timestamps", required=True, type=Path)
    ap.add_argument("--voices-file", type=Path, default=VOICES)
    args = ap.parse_args()
    try:
        voices = json.loads(args.voices_file.read_text())["voices"]
        profile = voices.get(args.voice, {}).get("profile")
        if not profile:
            print(json.dumps({"pass": None, "error": f"voice {args.voice!r} has no profile in {args.voices_file}"}))
            return 2
        # The pitch search window is fixed per voice (the speaker's whole range), never derived from
        # the pass band: a window tied to the band clips a drifting take's real pitch and mismeasures it.
        fmin, fmax = profile.get("pitch_search_hz", [65, 400])
        m = measure(args.wav, args.timestamps, fmin=fmin, fmax=fmax)
    except (OSError, ValueError, KeyError, TypeError) as e:
        print(json.dumps({"pass": None, "error": str(e)}))
        return 2
    outside, distance = [], 0.0
    for key in ("f0_hz", "pitch_movement_st", "chars_per_s"):
        lo, hi = profile[key]
        v = m[key]
        if v < lo or v > hi:
            outside.append(f"{key} {v} not in [{lo}, {hi}]")
        # Distance from the band's centre in half-widths, summed: lets a caller keep the closest take.
        distance += abs(v - (lo + hi) / 2) / ((hi - lo) / 2)
    print(json.dumps({"pass": not outside, "metrics": m, "outside": outside, "distance": round(distance, 3)}))
    return 0 if not outside else 1


if __name__ == "__main__":
    sys.exit(main())
