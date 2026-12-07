import { Img, staticFile } from "remotion";
import { theme } from "../theme";
import { useLayout } from "../lib/scale";

// The brand lockup, per the brand-guidelines dual-logo rule: customer work shows the customer's
// mark then SSW's, SSW's own work shows SSW alone, personal work shows nothing. Logos are real
// asset files copied into public/brand by theme.mjs; nothing here draws a logo.
export const Lockup: React.FC<{ height?: number; align?: "left" | "center" }> = ({
  height,
  align = "left",
}) => {
  const L = useLayout();
  if (theme.lockup === "none" || !theme.logo) return null;
  const h = height ?? 64 * L.u;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: align === "center" ? "center" : "flex-start",
        gap: 36 * L.u,
      }}
    >
      <Img src={staticFile(theme.logo)} style={{ height: h * theme.logoHeight, width: "auto" }} />
      {theme.lockup === "dual" && theme.secondLogo ? (
        <>
          <div style={{ width: 2 * L.u, height: h * 0.8, background: theme.ui }} />
          <Img
            src={staticFile(theme.secondLogo)}
            style={{ height: h * theme.secondLogoHeight, width: "auto" }}
          />
        </>
      ) : null}
    </div>
  );
};
