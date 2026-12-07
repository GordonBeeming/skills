import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import rules from "../data/timing-rules.json";

// The motion language. Everything that enters does so with a spring that overshoots a little and
// settles, so elements land with weight instead of sliding to a stop; everything on screen keeps
// moving (camera, backdrop); everything leaves on movement in the last frames of a scene so a cut
// never lands on a frozen frame. `mood` scales the energy: calm is slower and softer.
export type Mood = "calm" | "energetic";

const SPRING = {
  calm: { damping: 16, stiffness: 90, mass: 1 },
  energetic: { damping: 11, stiffness: 150, mass: 0.9 },
};

export const EXIT_FRAMES: number = rules.exitFrames;

// Spring entrance: 0..1 with overshoot. `delayFrames` shifts the start.
export const useSpringIn = (delayFrames = 0, mood: Mood = "energetic"): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delayFrames, fps, config: SPRING[mood], durationInFrames: Math.round(fps * 0.9) });
};

// Entrance styles from a spring: fade in over the first third, rise and scale with the overshoot.
export const useEnter = (delayFrames = 0, distancePx = 40, mood: Mood = "energetic") => {
  const s = useSpringIn(delayFrames, mood);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = interpolate(frame - delayFrames, [0, fps * 0.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return {
    opacity,
    translate: `0px ${(1 - s) * distancePx}px`,
    scale: `${0.96 + 0.04 * s}`,
    progress: s,
  };
};

// Slide in from the right (or left when distancePx is negative) with the same spring.
export const useSlideIn = (delayFrames = 0, distancePx = 160, mood: Mood = "energetic") => {
  const s = useSpringIn(delayFrames, mood);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = interpolate(frame - delayFrames, [0, fps * 0.25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { opacity, translate: `${(1 - s) * distancePx}px 0px`, progress: s };
};

// The old bezier rise, kept for small secondary elements (captions, labels).
export const useRise = (delayFrames = 0, distancePx = 40) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = delayFrames;
  const end = delayFrames + Math.round(0.6 * fps);
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  return {
    opacity: interpolate(frame, [start, end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }),
    translate: interpolate(frame, [start, end], [`0px ${distancePx}px`, "0px 0px"], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }),
  };
};

// A bar, rule or arc that grows from 0 to full with a settle.
export const useGrow = (delayFrames = 0, seconds = 0.9, mood: Mood = "energetic") => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delayFrames, fps, config: SPRING[mood], durationInFrames: Math.round(seconds * fps) });
};

// Counts a number up from 0 over the given seconds; keeps the source string's prefix, commas,
// decimals and suffix ("A$170", "2,000", "99.5%").
export const useCountUp = (value: string, delayFrames = 6, seconds = 1.2): string => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const match = value.match(/^([^0-9]*)([0-9][0-9,]*)(\.\d+)?(.*)$/);
  if (!match) return value;
  const [, prefix, intPart, decPart = "", suffix] = match;
  const target = Number(intPart.replace(/,/g, "") + decPart);
  const p = interpolate(frame, [delayFrames, delayFrames + Math.round(seconds * fps)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.2, 0.9, 0.2, 1),
  });
  const current = target * p;
  const decimals = decPart ? decPart.length - 1 : 0;
  const text = decimals ? current.toFixed(decimals) : Math.round(current).toLocaleString("en-AU");
  return `${prefix}${text}${suffix}`;
};

// One pulse (scale up and back) at `atFrame`, for a bar that got the accent or a CTA.
export const usePulse = (atFrame: number, amount = 0.06, seconds = 0.5): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const half = Math.round((seconds * fps) / 2);
  return interpolate(frame, [atFrame, atFrame + half, atFrame + half * 2], [1, 1 + amount, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });
};

// The camera: a slow push-in across the scene, plus an optional punch (a quick extra zoom that
// settles) at a given frame. Returned as a transform for the content layer; the backdrop takes a
// smaller version so the parallax reads.
export const useCamera = (durationInFrames: number, opts: { push?: number; punchAt?: number; punch?: number; drift?: number } = {}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const push = opts.push ?? 0.035;
  const base = interpolate(frame, [0, Math.max(1, durationInFrames)], [1, 1 + push], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  let punch = 0;
  if (typeof opts.punchAt === "number") {
    const s = spring({ frame: frame - opts.punchAt, fps, config: { damping: 14, stiffness: 180, mass: 0.8 }, durationInFrames: Math.round(fps * 0.6) });
    punch = (opts.punch ?? 0.05) * (1 - Math.abs(1 - 2 * Math.min(1, s)));
  }
  // Text never floats: a sine drift on the content layer moved every word a sub-pixel amount each
  // frame and read as a wobble (User, 2026-10-30). Drift is opt-in for a text-free scene only.
  const drift = opts.drift ?? 0;
  const dx = drift ? Math.sin(frame / (fps * 2.3)) * drift : 0;
  const dy = drift ? Math.cos(frame / (fps * 3.1)) * drift * 0.6 : 0;
  const scale = base + punch;
  return {
    transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
    backdropTransform: `translate(${-dx * 0.6}px, ${-dy * 0.6}px) scale(${1 + (scale - 1) * 0.5})`,
    scale,
  };
};

// Exit: over the last EXIT_FRAMES of the scene the content eases up and fades, so the transition
// cuts on movement. Scenes pass their own duration.
export const useExit = (durationInFrames: number, distancePx = -28) => {
  const frame = useCurrentFrame();
  const start = Math.max(0, durationInFrames - EXIT_FRAMES);
  const p = interpolate(frame, [start, durationInFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.quad) });
  return { opacity: 1 - p * 0.9, translate: `0px ${p * distancePx}px` };
};

// A slow sine path for backdrop shapes; `phase` separates the shapes, `speed` is cycles per 10 s.
export const useDrift = (phase: number, speed = 1, amplitudePx = 60) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (frame / (fps * 10)) * speed * Math.PI * 2 + phase;
  return { x: Math.sin(t) * amplitudePx, y: Math.cos(t * 0.8) * amplitudePx * 0.7, r: Math.sin(t * 0.5) * 8 };
};

// Frames at which each of N items should start, spaced across a window, for staggered reveals.
export const staggerFrames = (count: number, from: number, to: number): number[] => {
  if (count <= 0) return [];
  if (count === 1) return [from];
  const step = (to - from) / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round(from + i * step));
};
