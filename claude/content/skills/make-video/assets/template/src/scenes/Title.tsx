import { AbsoluteFill } from "remotion";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { sceneFrames, type Scene } from "../lib/timing";
import { Chrome, Kicker, LowerThird, Stage, Words } from "./Chrome";
import { Backdrop } from "./Backdrop";
import { Lockup } from "../brand/Lockup";
import { useCamera, useEnter, useExit } from "./motion";

export const Title: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const L = useLayout();
  const frames = sceneFrames(scene);
  const cam = useCamera(frames, { push: 0.04 });
  const exit = useExit(frames);
  const sub = useEnter(16, 36, scene.mood);
  return (
    <AbsoluteFill>
      <Backdrop seed={index} transform={cam.backdropTransform} />
      <Chrome lockup={false} />
      <Stage transform={cam.transform} exit={exit}>
        <div style={{ position: "absolute", left: L.padX, right: L.padX, top: L.portrait ? L.height * 0.22 : L.height * 0.26 }}>
          {scene.kicker ? <Kicker text={scene.kicker} /> : null}
          <Words
            text={scene.heading ?? ""}
            emphasis={scene.emphasis}
            delayFrames={6}
            perWordFrames={4}
            mood={scene.mood}
            style={{
              fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
              fontWeight: 800,
              fontSize: L.display,
              lineHeight: 1.02,
              letterSpacing: "-0.02em",
              maxWidth: L.portrait ? "100%" : "78%",
            }}
          />
          {scene.sub ? (
            <div
              style={{
                marginTop: 28 * L.u,
                fontSize: L.sub,
                lineHeight: 1.35,
                color: theme.muted,
                maxWidth: L.portrait ? "100%" : "62%",
                opacity: sub.opacity,
                translate: sub.translate,
                clipPath: `inset(0 ${(1 - sub.progress) * 100}% 0 0)`,
              }}
            >
              {scene.sub}
            </div>
          ) : null}
        </div>
        <LowerThird delayFrames={22} />
        <div style={{ position: "absolute", right: L.padX, bottom: L.padY }}>
          <LockupRight />
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

// The lockup sits bottom-right on the title scene so it does not fight the lower third.
const LockupRight: React.FC = () => {
  const L = useLayout();
  const e = useEnter(28, 16, "calm");
  return (
    <div style={{ opacity: e.opacity, translate: e.translate, scale: e.scale }}>
      <Lockup height={56 * L.u} />
    </div>
  );
};
