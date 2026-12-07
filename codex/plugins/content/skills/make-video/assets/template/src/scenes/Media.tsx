import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Video as MediaVideo } from "@remotion/media";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { sceneFrames, type Scene } from "../lib/timing";
import { Chrome, Kicker, Stage, Words } from "./Chrome";
import { Backdrop } from "./Backdrop";
import { useCamera, useEnter, useExit, useSpringIn } from "./motion";

const isVideo = (src: string) => /\.(mp4|webm|mov)$/i.test(src);

// An image or clip in a card that drops in with a shadow; a still gets a Ken Burns move (slow zoom
// and pan, direction from `motion` or the scene index) so a screenshot is never a frozen frame.
export const Media: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const L = useLayout();
  const frame = useCurrentFrame();
  const frames = sceneFrames(scene);
  const cam = useCamera(frames, { push: 0.02 });
  const exit = useExit(frames);
  const card = useSpringIn(10, scene.mood);
  const cap = useEnter(22, 16, scene.mood);
  const src = scene.src ? staticFile(scene.src) : null;
  const motion = scene.motion ?? (["zoom-in", "pan-left", "zoom-out", "pan-right"][index % 4] as NonNullable<Scene["motion"]>);
  const p = interpolate(frame, [0, frames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const kb =
    motion === "zoom-in"
      ? `scale(${1 + 0.08 * p})`
      : motion === "zoom-out"
        ? `scale(${1.08 - 0.08 * p})`
        : motion === "pan-left"
          ? `scale(1.08) translateX(${(0.5 - p) * 4}%)`
          : `scale(1.08) translateX(${(p - 0.5) * 4}%)`;
  return (
    <AbsoluteFill>
      <Backdrop seed={index} transform={cam.backdropTransform} />
      <Chrome />
      <Stage transform={cam.transform} exit={exit}>
        <div style={{ position: "absolute", left: L.padX, right: L.padX, top: L.portrait ? L.height * 0.12 : L.height * 0.13, bottom: L.padY * 2.1, display: "flex", flexDirection: "column" }}>
          {scene.kicker ? <Kicker text={scene.kicker} /> : null}
          {scene.heading ? (
            <Words
              text={scene.heading}
              emphasis={scene.emphasis}
              delayFrames={4}
              mood={scene.mood}
              style={{
                fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
                fontWeight: 800,
                fontSize: L.heading * 0.8,
                lineHeight: 1.08,
                letterSpacing: "-0.015em",
                marginBottom: 32 * L.u,
              }}
            />
          ) : null}
          <div
            style={{
              flex: "1 1 0",
              minHeight: 0,
              borderRadius: L.radius,
              overflow: "hidden",
              background: theme.bgAlt,
              boxShadow: `0 ${24 * L.u}px ${80 * L.u}px rgba(0,0,0,${0.18 * Math.min(1, card)})`,
              opacity: Math.min(1, card * 1.3),
              transform: `translateY(${(1 - card) * 60 * L.u}px) scale(${0.94 + 0.06 * Math.min(1.04, card)})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {src ? (
              isVideo(scene.src ?? "") ? (
                <MediaVideo src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: kb }} />
              )
            ) : null}
          </div>
          {scene.caption ? (
            <div style={{ marginTop: 24 * L.u, fontSize: L.body * 0.9, color: theme.muted, opacity: cap.opacity, translate: cap.translate }}>
              {scene.caption}
            </div>
          ) : null}
        </div>
      </Stage>
    </AbsoluteFill>
  );
};
