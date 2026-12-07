import wordsJson from "../data/words.json";
import { FPS, storyboard, narrationOffset, type Scene } from "./timing";
import rules from "../data/timing-rules.json";

// Word timings per scene, written by narrate.sh from ElevenLabs' character alignment:
// { "<scene id>": [ { "w": "Every", "s": 0.0, "e": 0.31 }, ... ] }. Missing for captions and
// silent videos, and for any scene whose narration failed to align.
export type Word = { w: string; s: number; e: number };
export const words: Record<string, Word[]> = wordsJson as Record<string, Word[]>;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']+/g, " ").trim();

// The frame at which `text` is first spoken in the scene: the first two words of `text` matched in
// order against the narration words. Returns null when there is no alignment or no match.
export const spokenAtFrame = (scene: Scene, text: string): number | null => {
  const list = words[scene.id];
  if (!list || !list.length) return null;
  const target = norm(text).split(" ").filter(Boolean).slice(0, 2);
  if (!target.length) return null;
  for (let i = 0; i < list.length; i++) {
    const a = norm(list[i].w);
    if (a !== target[0]) continue;
    if (target.length === 1 || (list[i + 1] && norm(list[i + 1].w) === target[1])) {
      return narrationOffset(scene) + Math.round(list[i].s * FPS);
    }
  }
  return null;
};

// Start frames for N items: each on its spoken word when the narration carries it, else spread
// evenly across the narrated part of the scene (or the given window when there is no narration).
export const revealFrames = (scene: Scene, items: string[], fallbackFrom: number, fallbackTo: number): number[] => {
  const list = words[scene.id];
  const spoken = items.map((t) => spokenAtFrame(scene, t));
  const anyHit = spoken.some((f) => f !== null);
  const narratedEnd = list && list.length ? narrationOffset(scene) + Math.round(list[list.length - 1].e * FPS) : fallbackTo;
  const from = fallbackFrom;
  // Unmatched items are spread over the first two thirds of the narration, so the last one is on
  // screen for a while before the exit rather than arriving as the scene leaves.
  const to = storyboard.voice === "none" ? fallbackTo : Math.max(from + 1, Math.round(from + (narratedEnd - from) * 0.65));
  const even = items.map((_, i) => (items.length === 1 ? from : Math.round(from + (i * (to - from)) / (items.length - 1))));
  if (!anyHit) return even;
  // Keep order: an unmatched item lands between its neighbours.
  const out = spoken.map((f, i) => (f === null ? even[i] : f));
  for (let i = 1; i < out.length; i++) if (out[i] <= out[i - 1]) out[i] = out[i - 1] + Math.round(FPS * 0.35);
  return out;
};

// The word being spoken at `frame`, for the caption highlight. Captions mode has no audio, so the
// rate falls back to the rules' words per second.
export const wordIndexAt = (scene: Scene, frame: number): number => {
  const list = words[scene.id];
  const text = scene.narration ?? "";
  const count = text.trim().split(/\s+/).filter(Boolean).length;
  if (list && list.length) {
    const t = (frame - narrationOffset(scene)) / FPS;
    let idx = -1;
    for (let i = 0; i < list.length; i++) if (list[i].s <= t) idx = i;
    return Math.min(idx, count - 1);
  }
  const perWord = FPS / rules.wordsPerSecond;
  return Math.min(count - 1, Math.floor((frame - narrationOffset(scene)) / perWord));
};
