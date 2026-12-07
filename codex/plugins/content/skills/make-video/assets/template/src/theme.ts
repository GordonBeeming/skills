import themeJson from "./data/theme.json";

export type Lockup = "none" | "single" | "dual";

export type Theme = {
  brand: string;
  name: string;
  tagline: string;
  link: string;
  bg: string;
  bgAlt: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  ui: string;
  // Google Fonts family names; empty when the brand's face is not on Google Fonts, in which
  // case the fallback stack is used as-is.
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  fontDisplayFallback: string;
  fontBodyFallback: string;
  fontMonoFallback: string;
  lockup: Lockup;
  // Paths under public/, already copied there by theme.mjs.
  logo: string | null;
  secondLogo: string | null;
  // Lockup logos are sized by cap height, so each carries its own height ratio to the band.
  logoHeight: number;
  secondLogoHeight: number;
};

export const theme: Theme = themeJson as Theme;

export const fontStack = (family: string, fallback: string): string =>
  family ? `"${family}", ${fallback}` : fallback;
