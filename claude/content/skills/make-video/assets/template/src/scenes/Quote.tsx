import { AbsoluteFill } from "remotion";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { sceneFrames, type Scene } from "../lib/timing";
import { Chrome, Stage } from "./Chrome";
import { Backdrop, hex } from "./Backdrop";
import { useCamera, useEnter, useExit, useGrow, useSpringIn, staggerFrames } from "./motion";

// A quote: the big quote mark drops in with a spring, the accent rule draws down, the text reveals
// a line at a time (split at about 40 characters), and the author slides in last.
export const Quote: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const L = useLayout();
  const frames = sceneFrames(scene);
  const cam = useCamera(frames, { push: 0.035 });
  const exit = useExit(frames);
  const mark = useSpringIn(2, scene.mood);
  const rule = useGrow(6, 0.8);
  const lines = splitLines(scene.text ?? "", L.portrait ? 26 : 40);
  const starts = staggerFrames(lines.length, 10, 10 + Math.max(0, lines.length - 1) * 9);
  const by = useEnter(starts[starts.length - 1] + 14, 20, scene.mood);
  return (
    <AbsoluteFill>
      <Backdrop seed={index} transform={cam.backdropTransform} />
      <Chrome />
      <Stage transform={cam.transform} exit={exit}>
        <div
          style={{
            position: "absolute",
            fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
            fontWeight: 800,
            fontSize: L.display * 2.2,
            lineHeight: 0.8,
            color: hex(theme.accent, 0.14),
            left: L.padX * 0.6,
            top: L.portrait ? L.height * 0.14 : L.height * 0.16,
            transform: `translateY(${(1 - mark) * -80}px) scale(${0.6 + 0.4 * Math.min(1.1, mark)})`,
            opacity: Math.min(1, mark * 1.5),
          }}
        >
          “
        </div>
        <div style={{ position: "absolute", left: L.padX, right: L.padX, top: "50%", translate: "0px -50%", display: "flex", gap: 40 * L.u }}>
          <div style={{ width: 12 * L.u, background: theme.accent, borderRadius: 6 * L.u, flex: "0 0 auto", transform: `scaleY(${rule})`, transformOrigin: "top" }} />
          <div style={{ minWidth: 0 }}>
            {lines.map((line, i) => (
              <Line key={i} text={line} at={starts[i]} />
            ))}
            {scene.by ? (
              <div style={{ marginTop: 32 * L.u, fontSize: L.sub * 0.9, color: theme.muted, opacity: by.opacity, translate: by.translate }}>
                {scene.by}
              </div>
            ) : null}
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const Line: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const L = useLayout();
  const e = useEnter(at, 0);
  return (
    <div style={{ overflow: "hidden", paddingBottom: "0.08em", marginBottom: "-0.08em" }}>
      <div
        style={{
          fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
          fontWeight: 600,
          fontSize: L.heading * 0.85,
          lineHeight: 1.2,
          letterSpacing: "-0.01em",
          color: theme.text,
          transform: `translateY(${(1 - e.progress) * 100}%)`,
          opacity: e.opacity,
        }}
      >
        {text}
      </div>
    </div>
  );
};

// Greedy line split at a character budget on word boundaries.
const splitLines = (text: string, budget: number): string[] => {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > budget && cur) {
      out.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out.length ? out : [text];
};
