#!/usr/bin/env node
// scene-frames.mjs - prints each scene's start frame and length on the final timeline, as JSON.
//   node scene-frames.mjs --project <dir>
// Same formula as src/lib/timing.ts, driven by the same src/data/timing-rules.json, so the QA
// stills and the artifact page line up with what Remotion renders.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const i = process.argv.indexOf("--project");
const project = i >= 0 ? process.argv[i + 1] : process.cwd();
const read = (f) => JSON.parse(readFileSync(join(project, "src", "data", f), "utf8"));
const rules = read("timing-rules.json");
const sb = read("scenes.json");
const timings = read("timings.json");

const words = (s) => (s ? s.trim().split(/\s+/).filter(Boolean).length : 0);
// Same rules as src/lib/timing.ts: the first scene's narration starts later (openingOffsetFrames), so
// that scene runs longer by the difference; any voice other than captions or none is narrated.
const leadExtra = (scene) => sb.scenes[0]?.id === scene.id ? ((rules.openingOffsetFrames ?? rules.narrationOffsetFrames) - rules.narrationOffsetFrames) / rules.fps : 0;
const seconds = (scene) => {
  const floor = scene.type === "title" ? rules.floorSeconds.title : scene.type === "outro" ? rules.floorSeconds.outro : rules.floorSeconds.default;
  const n = timings[scene.id];
  if (sb.voice !== "captions" && sb.voice !== "none" && typeof n === "number" && n > 0) return Math.max(floor, n + rules.padSeconds + leadExtra(scene));
  if (sb.voice === "captions") return Math.max(floor, words(scene.narration) / rules.wordsPerSecond + rules.padSeconds + leadExtra(scene));
  return Math.max(floor, rules.silentSeconds);
};

let from = 0;
const scenes = sb.scenes.map((s, idx) => {
  const durationInFrames = Math.round(seconds(s) * rules.fps);
  const entry = { id: s.id, type: s.type, from, durationInFrames, seconds: durationInFrames / rules.fps };
  from += durationInFrames - (idx < sb.scenes.length - 1 ? rules.transitionFrames : 0);
  return entry;
});
const total = scenes.reduce((a, s) => a + s.durationInFrames, 0) - Math.max(0, scenes.length - 1) * rules.transitionFrames;
console.log(JSON.stringify({ fps: rules.fps, totalFrames: total, totalSeconds: total / rules.fps, scenes }, null, 2));
