import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming, springTiming } from "@remotion/transitions";
import { theme, fontStack } from "./theme";
import { useBrandFonts } from "./brand/Fonts";
import { storyboard, timings, sceneFrames, narrationOffset, TRANSITION_FRAMES, type Scene } from "./lib/timing";
import { sweepFor, transitionFor } from "./lib/transitions";
import { Title } from "./scenes/Title";
import { Chapter } from "./scenes/Chapter";
import { Point } from "./scenes/Point";
import { Stat } from "./scenes/Stat";
import { Chart } from "./scenes/Chart";
import { Quote } from "./scenes/Quote";
import { Media } from "./scenes/Media";
import { Outro } from "./scenes/Outro";
import { Caption } from "./scenes/Caption";
import { Sweep } from "./scenes/Chrome";

const SceneBody: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  switch (scene.type) {
    case "title":
      return <Title scene={scene} index={index} />;
    case "chapter":
      return <Chapter scene={scene} index={index} />;
    case "point":
      return <Point scene={scene} index={index} />;
    case "stat":
      return <Stat scene={scene} index={index} />;
    case "chart":
      return <Chart scene={scene} index={index} />;
    case "quote":
      return <Quote scene={scene} index={index} />;
    case "media":
      return <Media scene={scene} index={index} />;
    case "outro":
      return <Outro scene={scene} index={index} />;
    default:
      return null;
  }
};

// One scene: its narration (when voiced), its visuals, a light sweep over its first frames when it
// follows a big cut (a TransitionSeries overlay cannot sit next to a transition, so the sweep is
// drawn by the arriving scene), and the caption band when captions are on.
const SceneFrame: React.FC<{ scene: Scene; index: number; sweep: boolean }> = ({ scene, index, sweep }) => {
  const voiced = storyboard.voice !== "captions" && storyboard.voice !== "none" && typeof timings[scene.id] === "number";
  return (
    <AbsoluteFill style={{ background: scene.type === "chapter" ? theme.accent : theme.bg, color: theme.text }}>
      {voiced ? (
        // Narration starts a few frames in so the entrance lands before the first word.
        <Sequence name={`narration ${scene.id}`} from={narrationOffset(scene)}>
          <Audio src={staticFile(`narration/${scene.id}.wav`)} />
        </Sequence>
      ) : null}
      <SceneBody scene={scene} index={index} />
      {sweep ? <Sweep durationInFrames={TRANSITION_FRAMES * 2} /> : null}
      {storyboard.voice === "captions" && scene.narration ? <Caption scene={scene} lowerThird={scene.type === "title" || scene.type === "outro"} /> : null}
    </AbsoluteFill>
  );
};

export const Video: React.FC = () => {
  const fontsReady = useBrandFonts();
  const scenes = storyboard.scenes;
  const items: React.ReactNode[] = [];
  scenes.forEach((scene, i) => {
    items.push(
      <TransitionSeries.Sequence key={scene.id} name={`${i + 1} ${scene.type}`} durationInFrames={sceneFrames(scene)}>
        <SceneFrame scene={scene} index={i} sweep={i > 0 && sweepFor(scenes[i - 1], scene)} />
      </TransitionSeries.Sequence>,
    );
    if (i < scenes.length - 1) {
      const next = scenes[i + 1];
      const timing = next.type === "chapter" || scene.type === "chapter" ? springTiming({ config: { damping: 200 }, durationInFrames: TRANSITION_FRAMES }) : linearTiming({ durationInFrames: TRANSITION_FRAMES });
      items.push(<TransitionSeries.Transition key={`t${i}`} presentation={transitionFor(scene, next)} timing={timing} />);
    }
  });
  return (
    <AbsoluteFill style={{ background: theme.bg, fontFamily: fontStack(theme.fontBody, theme.fontBodyFallback), opacity: fontsReady ? 1 : 0 }}>
      <TransitionSeries>{items}</TransitionSeries>
    </AbsoluteFill>
  );
};
