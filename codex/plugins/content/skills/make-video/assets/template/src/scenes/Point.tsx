import { AbsoluteFill } from "remotion";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { sceneFrames, type Scene } from "../lib/timing";
import { revealFrames } from "../lib/words";
import { Chrome, Kicker, Stage, Words } from "./Chrome";
import { Backdrop } from "./Backdrop";
import { useCamera, useEnter, useExit, useSlideIn, useSpringIn } from "./motion";

// The workhorse scene: kicker types in, heading words cascade with the emphasis underline, the body
// line wipes in, and each bullet springs in from the right on the word that speaks it (or spaced
// across the narration), its dot popping as it lands.
export const Point: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const L = useLayout();
  const frames = sceneFrames(scene);
  const cam = useCamera(frames, { push: 0.035 });
  const exit = useExit(frames);
  const body = useEnter(16, 28, scene.mood);
  const bullets = (scene.bullets ?? []).slice(0, 4);
  const starts = revealFrames(scene, bullets, 20, Math.max(30, frames - 40));
  return (
    <AbsoluteFill>
      <Backdrop seed={index} transform={cam.backdropTransform} />
      <Chrome />
      <Stage transform={cam.transform} exit={exit}>
        <div
          style={{
            position: "absolute",
            left: L.padX,
            right: L.padX,
            top: L.portrait ? L.height * 0.16 : L.height * 0.2,
            bottom: L.padY * 2.2,
            display: "flex",
            flexDirection: L.portrait ? "column" : "row",
            gap: L.portrait ? 48 * L.u : 96 * L.u,
          }}
        >
          <div style={{ flex: L.portrait ? "0 0 auto" : "0 0 52%", minWidth: 0 }}>
            {scene.kicker ? <Kicker text={scene.kicker} /> : null}
            <Words
              text={scene.heading ?? ""}
              emphasis={scene.emphasis}
              delayFrames={6}
              mood={scene.mood}
              style={{
                fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
                fontWeight: 800,
                fontSize: L.heading,
                lineHeight: 1.06,
                letterSpacing: "-0.015em",
              }}
            />
            {scene.body ? (
              <div
                style={{
                  marginTop: 28 * L.u,
                  fontSize: L.body,
                  lineHeight: 1.4,
                  color: theme.muted,
                  opacity: body.opacity,
                  translate: body.translate,
                  clipPath: `inset(0 ${(1 - body.progress) * 100}% 0 0)`,
                }}
              >
                {scene.body}
              </div>
            ) : null}
          </div>
          {bullets.length ? (
            <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22 * L.u }}>
              {bullets.map((b, i) => (
                <Bullet key={i} text={b} at={starts[i]} />
              ))}
            </div>
          ) : null}
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const Bullet: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const L = useLayout();
  const slide = useSlideIn(at, 140 * L.u);
  const dot = useSpringIn(at + 4);
  return (
    <div
      style={{
        display: "flex",
        gap: 24 * L.u,
        alignItems: "flex-start",
        background: theme.bgAlt,
        borderRadius: L.radius * 0.7,
        padding: `${22 * L.u}px ${28 * L.u}px`,
        opacity: slide.opacity,
        translate: slide.translate,
        boxShadow: `0 ${8 * L.u}px ${30 * L.u}px rgba(0,0,0,${0.06 * slide.progress})`,
      }}
    >
      <div style={{ width: 14 * L.u, height: 14 * L.u, borderRadius: "50%", background: theme.accent, marginTop: L.body * 0.45, flex: "0 0 auto", transform: `scale(${Math.max(0, dot)})` }} />
      <div style={{ fontSize: L.body, lineHeight: 1.35, color: theme.text }}>{text}</div>
    </div>
  );
};
