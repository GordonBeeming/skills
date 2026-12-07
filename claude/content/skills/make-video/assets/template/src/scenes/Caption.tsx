import { useCurrentFrame } from "remotion";
import { theme } from "../theme";
import { useLayout } from "../lib/scale";
import type { Scene } from "../lib/timing";
import { wordIndexAt } from "../lib/words";
import { useRise } from "./motion";
import { hex } from "./Backdrop";

// The narration as an on-screen band, bottom centre, above the lockup line, with the word being
// spoken highlighted (from the word timings when the scene has audio, at the rules' reading rate in
// captions mode). Scenes that carry the lower third (title, outro) push the band up above it.
export const Caption: React.FC<{ scene: Scene; lowerThird?: boolean }> = ({ scene, lowerThird = false }) => {
  const L = useLayout();
  const frame = useCurrentFrame();
  const rise = useRise(10, 16);
  const words = (scene.narration ?? "").trim().split(/\s+/).filter(Boolean);
  const current = wordIndexAt(scene, frame);
  const bottom = lowerThird ? L.padY * 2.6 : L.portrait ? L.padY * 1.5 : L.padY * 0.55;
  return (
    <div style={{ position: "absolute", left: L.padX, right: L.padX, bottom, display: "flex", justifyContent: "center", opacity: rise.opacity, translate: rise.translate }}>
      <div
        style={{
          background: theme.text,
          color: theme.bg,
          fontSize: L.caption,
          lineHeight: 1.35,
          padding: `${14 * L.u}px ${28 * L.u}px`,
          borderRadius: 14 * L.u,
          maxWidth: L.portrait ? "100%" : "56%",
          textAlign: "center",
        }}
      >
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: "0.28em",
              padding: "0 0.08em",
              borderRadius: 6 * L.u,
              background: i === current ? hex(theme.accent, 0.95) : "transparent",
              color: i === current ? "#ffffff" : i < current ? theme.bg : hex(theme.bg, 0.75),
              transform: i === current ? "scale(1.06)" : "scale(1)",
            }}
          >
            {w}
          </span>
        ))}
      </div>
    </div>
  );
};
