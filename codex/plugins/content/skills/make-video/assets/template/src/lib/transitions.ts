import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import type { TransitionPresentation } from "@remotion/transitions";
import type { Scene } from "./timing";

// Which transition sits between two scenes, chosen by what comes next. A chapter card arrives with
// a wipe (it is a section break), consecutive points slide along, a stat or chart fades in under
// the camera punch, media slides up like a card being placed.
export const transitionFor = (from: Scene, to: Scene): TransitionPresentation<Record<string, unknown>> => {
  if (to.type === "chapter") return wipe({ direction: "from-left" }) as TransitionPresentation<Record<string, unknown>>;
  if (from.type === "chapter") return slide({ direction: "from-right" }) as TransitionPresentation<Record<string, unknown>>;
  if (to.type === "point" && from.type === "point") return slide({ direction: "from-right" }) as TransitionPresentation<Record<string, unknown>>;
  if (to.type === "media") return slide({ direction: "from-bottom" }) as TransitionPresentation<Record<string, unknown>>;
  if (to.type === "outro") return fade() as TransitionPresentation<Record<string, unknown>>;
  return fade() as TransitionPresentation<Record<string, unknown>>;
};

// A light sweep over the first frames of the arriving scene at the big boundaries (into and out
// of a chapter, into the outro).
export const sweepFor = (from: Scene, to: Scene): boolean => to.type === "chapter" || from.type === "chapter" || to.type === "outro";
