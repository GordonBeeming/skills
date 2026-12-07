import { AbsoluteFill } from "remotion";
import { theme } from "../theme";
import { useLayout } from "../lib/scale";
import { useDrift } from "./motion";

// The living background behind every scene: three soft brand shapes drifting on slow paths with
// parallax, a faint dot grid, and a light vignette. On the brand background the shapes are the
// accent at low alpha; on an accent card (chapter) they are the background colour instead. The
// `seed` shifts the paths so two scenes in a row never share a frame.
export const Backdrop: React.FC<{ variant?: "light" | "accent"; seed?: number; transform?: string; speed?: number }> = ({
  variant = "light",
  seed = 0,
  transform,
  speed = 1,
}) => {
  const L = useLayout();
  const ink = variant === "accent" ? theme.bg : theme.accent;
  const second = variant === "accent" ? theme.bg : theme.accent2 || theme.accent;
  const alpha = variant === "accent" ? 0.12 : 0.1;
  const a = useDrift(seed * 1.7, 0.9 * speed, 70 * L.u);
  const b = useDrift(seed * 1.7 + 2.1, 0.7 * speed, 90 * L.u);
  const c = useDrift(seed * 1.7 + 4.2, 1.1 * speed, 50 * L.u);
  const big = L.portrait ? L.width * 0.9 : L.width * 0.46;
  const mid = L.portrait ? L.width * 0.6 : L.width * 0.3;
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          width: big,
          height: big,
          borderRadius: "50%",
          background: `radial-gradient(circle at 40% 40%, ${hex(ink, alpha * 1.3)}, ${hex(ink, 0)} 70%)`,
          left: `calc(${seed % 2 === 0 ? "62%" : "-18%"} + ${a.x}px)`,
          top: `calc(${seed % 3 === 0 ? "-22%" : "40%"} + ${a.y}px)`,
          filter: `blur(${18 * L.u}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: mid,
          height: mid,
          borderRadius: "50%",
          background: `radial-gradient(circle at 60% 50%, ${hex(second, alpha)}, ${hex(second, 0)} 72%)`,
          left: `calc(${seed % 2 === 0 ? "-10%" : "66%"} + ${b.x}px)`,
          top: `calc(${seed % 3 === 0 ? "58%" : "-12%"} + ${b.y}px)`,
          filter: `blur(${24 * L.u}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: L.portrait ? L.width * 1.4 : L.width * 0.55,
          height: 180 * L.u,
          borderRadius: 999,
          background: `linear-gradient(90deg, ${hex(ink, 0)}, ${hex(ink, alpha * 0.8)}, ${hex(ink, 0)})`,
          left: `calc(30% + ${c.x}px)`,
          top: `calc(72% + ${c.y}px)`,
          transform: `rotate(${-14 + c.r}deg)`,
          filter: `blur(${10 * L.u}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `radial-gradient(${hex(variant === "accent" ? theme.bg : theme.text, 0.07)} 1.2px, transparent 1.6px)`,
          backgroundSize: `${36 * L.u}px ${36 * L.u}px`,
          backgroundPosition: `${a.x * 0.15}px ${a.y * 0.15}px`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, ${variant === "accent" ? "rgba(0,0,0,.18)" : "rgba(0,0,0,.08)"} 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

// A brand colour with an alpha, from a #rrggbb token.
export const hex = (color: string, alpha: number): string => {
  const m = color.replace("#", "");
  const full = m.length === 3 ? m.split("").map((ch) => ch + ch).join("") : m;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};
