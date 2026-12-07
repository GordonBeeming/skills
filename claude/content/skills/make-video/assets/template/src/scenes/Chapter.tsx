import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { sceneFrames, type Scene } from "../lib/timing";
import { Stage, Words } from "./Chrome";
import { Backdrop } from "./Backdrop";
import { useCamera, useExit, useGrow, useSpringIn } from "./motion";

// A chapter card on the accent colour: the number counts up from 00, the rule draws, the heading
// slides up through a mask, and the camera punches in as the number lands.
export const Chapter: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const L = useLayout();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frames = sceneFrames(scene);
  const cam = useCamera(frames, { push: 0.05, punchAt: 14, punch: 0.06 });
  const exit = useExit(frames);
  const rule = useGrow(10, 0.7);
  const labelIn = useSpringIn(2, scene.mood);
  const target = parseInt((scene.label ?? "0").replace(/\D/g, ""), 10) || 0;
  const countFrames = Math.round(fps * 0.45);
  const shown = Math.min(target, Math.round((Math.max(0, frame - 2) / countFrames) * target));
  const label = String(shown).padStart((scene.label ?? "00").length, "0");
  return (
    <AbsoluteFill style={{ background: theme.accent, color: "#ffffff" }}>
      <Backdrop variant="accent" seed={index} transform={cam.backdropTransform} speed={1.3} />
      <Stage transform={cam.transform} exit={exit}>
        <div style={{ position: "absolute", left: L.padX, right: L.padX, top: "50%", translate: "0px -50%" }}>
          <div
            style={{
              fontFamily: fontStack(theme.fontMono, theme.fontMonoFallback),
              fontSize: L.heading * 0.6,
              opacity: 0.9 * Math.min(1, labelIn * 1.5),
              transform: `translateY(${(1 - labelIn) * 30}px) scale(${0.9 + 0.1 * labelIn})`,
              transformOrigin: "left",
              letterSpacing: "0.08em",
            }}
          >
            {label}
          </div>
          <div style={{ marginTop: 24 * L.u, height: 8 * L.u, width: 240 * L.u, background: "rgba(255,255,255,.85)", borderRadius: 4 * L.u, transform: `scaleX(${rule})`, transformOrigin: "left" }} />
          <Words
            text={scene.heading ?? ""}
            emphasis={scene.emphasis ?? "\u0000"}
            delayFrames={12}
            perWordFrames={4}
            color="#ffffff"
            mood={scene.mood}
            style={{
              marginTop: 36 * L.u,
              fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
              fontWeight: 800,
              fontSize: L.display * 0.9,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              maxWidth: L.portrait ? "100%" : "80%",
            }}
          />
        </div>
      </Stage>
    </AbsoluteFill>
  );
};
