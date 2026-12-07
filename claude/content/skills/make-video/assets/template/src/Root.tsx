import { Composition } from "remotion";
import { Video } from "./Video";
import { FPS, totalFrames } from "./lib/timing";

// Two registrations over the same scene data. Width and height are the only difference; each
// scene lays itself out from useVideoConfig().
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Video16x9"
        component={Video}
        durationInFrames={totalFrames()}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Video9x16"
        component={Video}
        durationInFrames={totalFrames()}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
