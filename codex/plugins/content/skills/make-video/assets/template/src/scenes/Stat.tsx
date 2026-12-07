import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { sceneFrames, type Scene } from "../lib/timing";
import { Chrome, Kicker, Stage } from "./Chrome";
import { Backdrop, hex } from "./Backdrop";
import { useCamera, useCountUp, useEnter, useExit, useGrow, usePulse, useSpringIn } from "./motion";

// One big number: it counts up, lands with a scale punch while an accent arc draws around it, the
// unit pops in after the count, and the label rises last.
export const Stat: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const L = useLayout();
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const frames = sceneFrames(scene);
  const countFrames = Math.round(fps * 1.2);
  const landAt = 6 + countFrames;
  const cam = useCamera(frames, { push: 0.04, punchAt: landAt, punch: 0.05 });
  const exit = useExit(frames);
  const shown = useCountUp(scene.value ?? "0", 6, 1.2);
  const num = useEnter(2, 30, scene.mood);
  const punch = usePulse(landAt, 0.08, 0.5);
  const unit = useSpringIn(landAt - 4, scene.mood);
  const label = useEnter(landAt + 2, 24, scene.mood);
  const arc = useGrow(4, 1.4, "calm");
  const size = L.stat * 1.55;
  const stroke = 10 * L.u;
  const r = size / 2 - stroke;
  const circ = 2 * Math.PI * r;
  return (
    <AbsoluteFill>
      <Backdrop seed={index} transform={cam.backdropTransform} />
      <Chrome />
      <Stage transform={cam.transform} exit={exit}>
        <div style={{ position: "absolute", left: L.padX, right: L.padX, top: "50%", translate: "0px -52%", display: "flex", flexDirection: L.portrait ? "column" : "row", alignItems: "center", gap: L.portrait ? 40 * L.u : 90 * L.u }}>
          <div style={{ position: "relative", width: size, height: size, flex: "0 0 auto", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={size} height={size} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
              <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={hex(theme.accent, 0.15)} strokeWidth={stroke} />
              <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={theme.accent} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - arc)} />
            </svg>
            <div
              style={{
                fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
                fontWeight: 800,
                fontSize: L.stat * 0.78,
                lineHeight: 1,
                letterSpacing: "-0.04em",
                color: theme.text,
                opacity: num.opacity,
                transform: `scale(${punch * (0.96 + 0.04 * num.progress)})`,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {shown}
            </div>
          </div>
          <div style={{ minWidth: 0 }}>
            {scene.kicker ? <Kicker text={scene.kicker} /> : null}
            {scene.unit ? (
              <div
                style={{
                  fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
                  fontWeight: 800,
                  fontSize: L.heading,
                  lineHeight: 1.05,
                  color: theme.accent,
                  transform: `translateY(${(1 - unit) * 30}px) scale(${0.9 + 0.1 * Math.min(1.1, unit)})`,
                  transformOrigin: "left",
                  opacity: frame >= landAt - 4 ? 1 : 0,
                }}
              >
                {scene.unit}
              </div>
            ) : null}
            {scene.label ? (
              <div style={{ marginTop: 24 * L.u, fontSize: L.sub * 0.95, lineHeight: 1.35, color: theme.muted, maxWidth: L.portrait ? "100%" : 760 * L.u, opacity: label.opacity, translate: label.translate }}>
                {scene.label}
              </div>
            ) : null}
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};
