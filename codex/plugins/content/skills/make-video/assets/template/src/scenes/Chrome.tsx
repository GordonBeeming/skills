import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, fontStack } from "../theme";
import { useLayout } from "../lib/scale";
import { Lockup } from "../brand/Lockup";
import { useEnter, useGrow, useSpringIn, type Mood } from "./motion";
import { hex } from "./Backdrop";

// The persistent brand chrome: the accent rule at the top grows in on the first scene and stays,
// the lockup sits bottom-left. Personal brand shows the rule only.
export const Chrome: React.FC<{ lockup?: boolean }> = ({ lockup = true }) => {
  const L = useLayout();
  const grow = useGrow(0, 0.7, "calm");
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 10 * L.u, background: theme.accent, transform: `scaleX(${grow})`, transformOrigin: "left" }} />
      {lockup ? (
        <div style={{ position: "absolute", left: L.padX, bottom: L.padY * 0.7 }}>
          <Lockup height={52 * L.u} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// Lower third: the presenter's name and tagline from brand facts, bottom-left. The accent bar
// grows down, the name slides in from under a mask, the tagline follows.
export const LowerThird: React.FC<{ delayFrames?: number; name?: string; tagline?: string }> = ({
  delayFrames = 18,
  name = theme.name,
  tagline = theme.tagline,
}) => {
  const L = useLayout();
  const bar = useGrow(delayFrames, 0.6);
  const nameIn = useSpringIn(delayFrames + 4);
  const tagIn = useSpringIn(delayFrames + 10);
  return (
    <div style={{ position: "absolute", left: L.padX, bottom: L.padY, display: "flex", alignItems: "stretch", gap: 24 * L.u }}>
      <div style={{ width: 10 * L.u, background: theme.accent, borderRadius: 6 * L.u, transform: `scaleY(${bar})`, transformOrigin: "top" }} />
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", overflow: "hidden" }}>
        <div
          style={{
            fontFamily: fontStack(theme.fontDisplay, theme.fontDisplayFallback),
            fontWeight: 700,
            fontSize: L.sub * 1.05,
            lineHeight: 1.15,
            color: theme.text,
            transform: `translateX(${(1 - nameIn) * -40 * L.u}px)`,
            opacity: Math.min(1, nameIn * 1.4),
          }}
        >
          {name}
        </div>
        <div style={{ fontSize: L.kicker * 1.15, color: theme.muted, marginTop: 6 * L.u, transform: `translateX(${(1 - tagIn) * -40 * L.u}px)`, opacity: Math.min(1, tagIn * 1.4) }}>
          {tagline}
        </div>
      </div>
    </div>
  );
};

// Small uppercase label above a heading, typed in with a caret that blinks a few times and goes.
export const Kicker: React.FC<{ text: string; delayFrames?: number }> = ({ text, delayFrames = 0 }) => {
  const L = useLayout();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const perChar = Math.max(1, Math.round(fps * 0.035));
  const shown = Math.max(0, Math.min(text.length, Math.floor((frame - delayFrames) / perChar)));
  const done = delayFrames + text.length * perChar;
  const caretOn = frame < done + fps * 1.2 && Math.floor(frame / Math.round(fps * 0.25)) % 2 === 0;
  return (
    <div
      style={{
        fontFamily: fontStack(theme.fontMono, theme.fontMonoFallback),
        fontSize: L.kicker,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        color: theme.accent,
        marginBottom: 24 * L.u,
        minHeight: L.kicker * 1.3,
        opacity: frame >= delayFrames ? 1 : 0,
      }}
    >
      {text.slice(0, shown)}
      <span style={{ opacity: caretOn ? 1 : 0, marginLeft: 2 }}>▍</span>
    </div>
  );
};

// Kinetic heading: each word rises through a clip mask with its own spring, a few frames apart,
// and the emphasis word (given, or the longest word) gets an accent underline that draws in after
// the words have landed.
export const Words: React.FC<{
  text: string;
  delayFrames?: number;
  perWordFrames?: number;
  emphasis?: string;
  color?: string;
  mood?: Mood;
  style?: React.CSSProperties;
}> = ({ text, delayFrames = 4, perWordFrames = 3, emphasis, color = theme.text, mood = "energetic", style }) => {
  const parts = text.split(/\s+/).filter(Boolean);
  const pick = (emphasis ?? parts.reduce((a, b) => (b.replace(/[^\w]/g, "").length > a.replace(/[^\w]/g, "").length ? b : a), "")).toLowerCase().replace(/[^\w]/g, "");
  const underlineAt = delayFrames + parts.length * perWordFrames + 10;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", columnGap: "0.26em", rowGap: "0.02em", color, ...style }}>
      {parts.map((w, i) => (
        <Word key={i} text={w} delayFrames={delayFrames + i * perWordFrames} underline={w.toLowerCase().replace(/[^\w]/g, "") === pick && pick.length > 0} underlineAt={underlineAt} mood={mood} />
      ))}
    </div>
  );
};

const Word: React.FC<{ text: string; delayFrames: number; underline: boolean; underlineAt: number; mood: Mood }> = ({ text, delayFrames, underline, underlineAt, mood }) => {
  const e = useEnter(delayFrames, 0, mood);
  const L = useLayout();
  const draw = useGrow(underlineAt, 0.5);
  const frame = useCurrentFrame();
  return (
    <span style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.12em", marginBottom: "-0.12em", position: "relative" }}>
      <span style={{ display: "inline-block", transform: `translateY(${(1 - e.progress) * 110}%)`, opacity: e.opacity }}>{text}</span>
      {underline ? (
        <span
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 0.09 * L.heading,
            borderRadius: 999,
            background: hex(theme.accent, 0.9),
            transform: `scaleX(${frame >= underlineAt ? draw : 0})`,
            transformOrigin: "left",
          }}
        />
      ) : null}
    </span>
  );
};

// The content layer of a scene: camera transform in, exit out. Scenes wrap their own content in
// it so the two always apply together.
export const Stage: React.FC<{ transform: string; exit: { opacity: number; translate: string }; children: React.ReactNode }> = ({ transform, exit, children }) => (
  <AbsoluteFill style={{ transform, transformOrigin: "50% 50%" }}>
    <AbsoluteFill style={{ opacity: exit.opacity, translate: exit.translate }}>{children}</AbsoluteFill>
  </AbsoluteFill>
);

// The light sweep drawn over a big cut: a soft diagonal band crossing the frame.
export const Sweep: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const L = useLayout();
  const p = interpolate(frame, [0, durationInFrames], [-0.6, 1.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const a = interpolate(frame, [0, durationInFrames * 0.5, durationInFrames], [0, 0.55, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      <div
        style={{
          position: "absolute",
          top: "-30%",
          bottom: "-30%",
          width: L.width * 0.5,
          left: `${p * 100}%`,
          background: `linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,${a}), rgba(255,255,255,0))`,
          transform: "rotate(14deg)",
          filter: `blur(${24 * L.u}px)`,
        }}
      />
    </AbsoluteFill>
  );
};
