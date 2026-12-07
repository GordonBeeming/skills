import { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { getAvailableFonts } from "@remotion/google-fonts";
import { theme } from "../theme";

// Loads the brand's Google Fonts by family name from theme.json, so one template serves every
// brand, custom ones included. A family that is not on Google Fonts (ASF's Ballinger) is skipped
// and the fallback stack in the theme carries the frame.
const families = Array.from(
  new Set([theme.fontDisplay, theme.fontBody, theme.fontMono].filter((f) => f.length > 0)),
);

const available = getAvailableFonts();

export const useBrandFonts = (): boolean => {
  const [ready, setReady] = useState(families.length === 0);
  const [handle] = useState(() =>
    families.length === 0 ? null : delayRender(`Loading brand fonts: ${families.join(", ")}`),
  );

  useEffect(() => {
    if (handle === null) return;
    let cancelled = false;
    (async () => {
      try {
        await Promise.all(
          families.map(async (family) => {
            const entry = available.find((f) => f.fontFamily === family);
            if (!entry) {
              // Not on Google Fonts: the fallback stack renders instead. Say so once in the log.
              console.warn(`make-video: font "${family}" is not on Google Fonts; using the fallback stack`);
              return;
            }
            const mod = await entry.load();
            const loaded = mod.loadFont("normal", { subsets: ["latin"] } as never);
            await loaded.waitUntilDone();
          }),
        );
        if (!cancelled) {
          setReady(true);
          continueRender(handle);
        }
      } catch (err) {
        cancelRender(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [handle]);

  return ready;
};
