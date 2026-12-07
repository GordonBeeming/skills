import { useVideoConfig } from "remotion";

// Layout units per aspect. Landscape designs at 1920 wide, portrait at 1080 wide with larger
// type because the frame is viewed on a phone. Every size in a scene is `u * <design px>`.
export const useLayout = () => {
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const u = portrait ? width / 1080 : width / 1920;
  const type = portrait ? 1.25 : 1;
  return {
    width,
    height,
    portrait,
    u,
    // Safe area: 80px sides and 100px top and bottom at 1080 wide, scaled; wider in landscape.
    padX: portrait ? 80 * u : 120 * u,
    padY: portrait ? 100 * u : 90 * u,
    // Type scale, in px at the composition's own size.
    display: (portrait ? 96 : 104) * u * type,
    heading: (portrait ? 72 : 76) * u * type,
    sub: (portrait ? 44 : 40) * u * type,
    body: (portrait ? 40 : 34) * u * type,
    kicker: (portrait ? 28 : 24) * u * type,
    stat: (portrait ? 220 : 260) * u,
    caption: (portrait ? 36 : 34) * u * type,
    radius: 28 * u,
  };
};
