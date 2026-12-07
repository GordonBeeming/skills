import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { sceneFrames, type Scene } from "../lib/timing";
import { Lockup } from "../brand/Lockup";
import { LowerThird, Stage, Words } from "./Chrome";
import { Backdrop } from "./Backdrop";
import { useCamera, useEnter, usePulse, useSpringIn } from "./motion";

// Closing card: the heading cascades in, the CTA pill springs in and pulses twice, the link types
// in, the lockup assembles, and the lower third returns so the video ends on who made it. No exit
// on the last scene: it holds.
export const Outro: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const L = useLayout();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frames = sceneFrames(scene);
  const cam = useCamera(frames, { push: 0.03 });
  const cta = useSpringIn(16, scene.mood);
  const pulseA = usePulse(16 + Math.round(fps * 1.2), 0.05, 0.5);
  const pulseB = usePulse(16 + Math.round(fps * 2.2), 0.05, 0.5);
  const lockup = useEnter(26, 20, "calm");
  const link = theme.link ?? "";
  const perChar = Math.max(1, Math.round(fps * 0.03));
  const linkShown = Math.max(0, Math.min(link.length, Math.floor((frame - 24) / perChar)));
  return (
    <AbsoluteFill>
      <Backdrop seed={index} transform={cam.backdropTransform} speed={0.8} />
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 10 * L.u, background: theme.accent }} />
      <Stage transform={cam.transform} exit={{ opacity: 1, translate: "0px 0px" }}>
        <div style={{ position: "absolute", left: L.padX, right: L.padX, top: L.portrait ? L.height * 0.2 : L.height * 0.24 }}>
          <Words
            text={scene.heading ?? ""}
            emphasis={scene.emphasis}
            delayFrames={4}
            mood={scene.mood}
            style={{
              fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
              fontWeight: 800,
              fontSize: L.display * 0.85,
              lineHeight: 1.04,
              letterSpacing: "-0.02em",
              maxWidth: L.portrait ? "100%" : "72%",
            }}
          />
          {scene.cta ? (
            <div
              style={{
                marginTop: 40 * L.u,
                display: "inline-block",
                background: theme.accent,
                color: "#ffffff",
                fontWeight: 700,
                fontSize: L.sub,
                padding: `${18 * L.u}px ${36 * L.u}px`,
                borderRadius: 999,
                opacity: Math.min(1, cta * 1.4),
                transform: `translateY(${(1 - cta) * 30}px) scale(${(0.9 + 0.1 * Math.min(1.1, cta)) * pulseA * pulseB})`,
                transformOrigin: "left center",
                boxShadow: `0 ${10 * L.u}px ${40 * L.u}px rgba(0,0,0,.15)`,
              }}
            >
              {scene.cta}
            </div>
          ) : null}
          <div style={{ marginTop: 24 * L.u, fontSize: L.body, color: theme.muted, fontFamily: fontStack(theme.fontMono, theme.fontMonoFallback), minHeight: L.body * 1.4 }}>
            {link.slice(0, linkShown)}
            <span style={{ opacity: frame < 24 + link.length * perChar + fps && Math.floor(frame / Math.round(fps * 0.25)) % 2 === 0 ? 1 : 0 }}>▍</span>
          </div>
          <div style={{ marginTop: 56 * L.u, opacity: lockup.opacity, translate: lockup.translate, scale: lockup.scale }}>
            <Lockup height={72 * L.u} />
          </div>
        </div>
        <LowerThird delayFrames={20} />
      </Stage>
    </AbsoluteFill>
  );
};
