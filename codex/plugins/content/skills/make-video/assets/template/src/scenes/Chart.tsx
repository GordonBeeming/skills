import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { sceneFrames, type Scene } from "../lib/timing";
import { revealFrames } from "../lib/words";
import { Chrome, Kicker, Stage, Words } from "./Chrome";
import { Backdrop, hex } from "./Backdrop";
import { useCamera, useCountUp, useExit, useGrow, usePulse } from "./motion";

// A bar chart: grid lines fade in, the axis draws, bars grow in with a settle (each on its spoken
// label when the narration names it), values count up, and the largest bar pulses once in the
// accent while the rest sit in a softer tint.
export const Chart: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const L = useLayout();
  const frames = sceneFrames(scene);
  const cam = useCamera(frames, { push: 0.03 });
  const exit = useExit(frames);
  const bars = (scene.bars ?? []).slice(0, 8);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const chartH = L.portrait ? L.height * 0.36 : L.height * 0.38;
  const axis = useGrow(6, 0.8, "calm");
  const grid = useGrow(10, 1.0, "calm");
  const starts = revealFrames(scene, bars.map((b) => b.label), 12, Math.max(24, frames - 45));
  const largest = bars.reduce((best, b, i) => (b.value > bars[best].value ? i : best), 0);
  return (
    <AbsoluteFill>
      <Backdrop seed={index} transform={cam.backdropTransform} />
      <Chrome />
      <Stage transform={cam.transform} exit={exit}>
        <div style={{ position: "absolute", left: L.padX, right: L.padX, top: L.portrait ? L.height * 0.14 : L.height * 0.17 }}>
          {scene.kicker ? <Kicker text={scene.kicker} /> : null}
          <Words
            text={scene.heading ?? ""}
            emphasis={scene.emphasis}
            delayFrames={6}
            mood={scene.mood}
            style={{
              fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
              fontWeight: 800,
              fontSize: L.heading * 0.9,
              lineHeight: 1.06,
              letterSpacing: "-0.015em",
              maxWidth: L.portrait ? "100%" : "70%",
            }}
          />
          <div style={{ position: "relative", marginTop: 56 * L.u, height: chartH }}>
            {[0.25, 0.5, 0.75, 1].map((g) => (
              <div key={g} style={{ position: "absolute", left: 0, right: 0, bottom: `${g * 100}%`, height: 1, background: theme.ui, opacity: 0.5 * grid, transform: `scaleX(${grid})`, transformOrigin: "left" }} />
            ))}
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3 * L.u, background: theme.ui, transform: `scaleX(${axis})`, transformOrigin: "left" }} />
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "flex-end", gap: L.portrait ? 20 * L.u : 32 * L.u }}>
              {bars.map((b, i) => (
                <Bar key={i} label={b.label} value={b.value} max={max} at={starts[i]} chartH={chartH} hero={i === largest} />
              ))}
            </div>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const Bar: React.FC<{ label: string; value: number; max: number; at: number; chartH: number; hero: boolean }> = ({ label, value, max, at, chartH, hero }) => {
  const L = useLayout();
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const grow = useGrow(at, 0.9);
  const h = (value / max) * (chartH - L.body * 2.2) * grow;
  const shown = useCountUp(String(value), at + 2, 0.9);
  const pulse = usePulse(at + Math.round(fps * 1.0), hero ? 0.06 : 0, 0.5);
  const labelIn = useGrow(at + 6, 0.5, "calm");
  return (
    <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
      <div
        style={{
          fontFamily: fontStack(theme.fontMono, theme.fontMonoFallback),
          fontSize: L.body * 0.9,
          color: hero ? theme.accent : theme.text,
          fontWeight: hero ? 700 : 400,
          marginBottom: 12 * L.u,
          opacity: frame >= at + 2 ? 1 : 0,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {shown}
      </div>
      <div
        style={{
          width: "100%",
          height: h,
          background: hero ? theme.accent : hex(theme.accent, 0.45),
          borderRadius: `${10 * L.u}px ${10 * L.u}px 0 0`,
          transform: `scaleY(${pulse})`,
          transformOrigin: "bottom",
          boxShadow: hero ? `0 0 ${30 * L.u}px ${hex(theme.accent, 0.25 * (pulse - 1) * 16)}` : "none",
        }}
      />
      <div style={{ position: "relative", top: L.body * 1.1, fontSize: L.body * 0.8, color: theme.muted, height: 0, whiteSpace: "nowrap", opacity: labelIn }}>{label}</div>
    </div>
  );
};
