import scenesJson from "../data/scenes.json";
import timingsJson from "../data/timings.json";
import rules from "../data/timing-rules.json";

export type SceneType =
  | "title"
  | "chapter"
  | "point"
  | "stat"
  | "chart"
  | "quote"
  | "media"
  | "outro";

export type Scene = {
  id: string;
  type: SceneType;
  narration?: string;
  kicker?: string;
  heading?: string;
  sub?: string;
  body?: string;
  bullets?: string[];
  label?: string;
  value?: string;
  unit?: string;
  bars?: { label: string; value: number }[];
  text?: string;
  by?: string;
  src?: string;
  caption?: string;
  cta?: string;
  // Motion: the heading word to underline, the still's Ken Burns move, the scene's energy.
  emphasis?: string;
  motion?: "zoom-in" | "zoom-out" | "pan-left" | "pan-right";
  mood?: "calm" | "energetic";
};

export type Storyboard = {
  title: string;
  slug: string;
  voice: string;
  scenes: Scene[];
};

export const storyboard: Storyboard = scenesJson as Storyboard;
// Seconds of narration audio per scene id, written by narrate.sh. Missing when voice is off.
export const timings: Record<string, number> = timingsJson as Record<string, number>;

export const FPS: number = rules.fps;
export const TRANSITION_FRAMES: number = rules.transitionFrames;

// Narration starts this many frames into a scene, after the entrance lands. The first scene waits
// longer (openingOffsetFrames) so the video opens on a breath, not a word.
export const narrationOffset = (scene: Scene): number =>
  storyboard.scenes[0]?.id === scene.id ? (rules.openingOffsetFrames ?? rules.narrationOffsetFrames) : rules.narrationOffsetFrames;
// Extra seconds the first scene runs so its later start doesn't eat the pad.
const leadExtra = (scene: Scene): number => (narrationOffset(scene) - rules.narrationOffsetFrames) / rules.fps;

const wordsOf = (s?: string): number => (s ? s.trim().split(/\s+/).filter(Boolean).length : 0);

// One formula, shared with scripts/scene-frames.mjs through timing-rules.json. Change the
// numbers there, never here.
export const sceneSeconds = (scene: Scene): number => {
  const floor =
    scene.type === "title"
      ? rules.floorSeconds.title
      : scene.type === "outro"
        ? rules.floorSeconds.outro
        : rules.floorSeconds.default;
  const narrated = timings[scene.id];
  if (storyboard.voice !== "captions" && storyboard.voice !== "none" && typeof narrated === "number" && narrated > 0) {
    return Math.max(floor, narrated + rules.padSeconds + leadExtra(scene));
  }
  if (storyboard.voice === "captions") {
    return Math.max(floor, wordsOf(scene.narration) / rules.wordsPerSecond + rules.padSeconds + leadExtra(scene));
  }
  return Math.max(floor, rules.silentSeconds);
};

export const sceneFrames = (scene: Scene): number => Math.round(sceneSeconds(scene) * FPS);

export const totalFrames = (): number => {
  const scenes = storyboard.scenes;
  const sum = scenes.reduce((acc, s) => acc + sceneFrames(s), 0);
  // Transitions overlap neighbours, so the timeline is shorter than the sum of the scenes.
  return sum - Math.max(0, scenes.length - 1) * TRANSITION_FRAMES;
};

// Start frame of each scene on the final timeline, for QA stills and the artifact page.
export const sceneStarts = (): { id: string; from: number; durationInFrames: number }[] => {
  let from = 0;
  return storyboard.scenes.map((s, i) => {
    const durationInFrames = sceneFrames(s);
    const entry = { id: s.id, from, durationInFrames };
    from += durationInFrames - (i < storyboard.scenes.length - 1 ? TRANSITION_FRAMES : 0);
    return entry;
  });
};
