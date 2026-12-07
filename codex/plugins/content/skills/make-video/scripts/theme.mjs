#!/usr/bin/env node
// theme.mjs - writes a video project's src/data/theme.json and copies its logos into public/brand.
//
//   node theme.mjs --brand <personal|ssw|asf|fortress|tina> --project <dir>
//   node theme.mjs --custom <answers.json> --project <dir>
//
// Brand tokens, facts and logos come from the brand-guidelines skill next to this one
// (assets/<brand>/infographic-tokens.css, brand-facts.json, logo files) so no brand data is
// duplicated here. The lockup follows brand-guidelines/references/logos.md: customer brands
// (asf, fortress, tina) carry their own mark plus SSW's, SSW carries its own alone, personal
// carries none. A custom brand is a JSON file of the same fields the menu asks for.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { dirname, join, basename, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const brandAssets = resolve(here, "..", "..", "brand-guidelines", "assets");

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const brand = opt("--brand");
const custom = opt("--custom");
const project = opt("--project");
if (!project || (!brand && !custom)) {
  console.error("usage: theme.mjs (--brand <key> | --custom <answers.json>) --project <dir>");
  process.exit(2);
}

// The logo files and lockup per brand. Light-surface variants: the video theme is light.
const LOGOS = {
  ssw: { lockup: "single", logo: "ssw/ssw-logo-light.png", logoHeight: 1.0 },
  asf: { lockup: "dual", logo: "asf/asf-logo-electric-blue.svg", logoHeight: 0.9, second: "ssw/ssw-logo-light.png", secondHeight: 1.0 },
  fortress: { lockup: "dual", logo: "fortress/fortress-logo.svg", logoHeight: 0.9, second: "ssw/ssw-logo-light.png", secondHeight: 1.0 },
  tina: { lockup: "dual", logo: "tinacms/svg/TinaCms-Logo-Full-Default.svg", logoHeight: 0.85, second: "ssw/ssw-logo-light.png", secondHeight: 1.0 },
  personal: { lockup: "none" },
};
const TOKEN_DIR = { tina: "tinacms" };

const cssVar = (css, name) => {
  // First (light) occurrence only: dark blocks repeat the same names further down.
  const m = css.match(new RegExp(`--ig-${name}:\\s*([^;]+);`));
  return m ? m[1].trim() : "";
};

// "Inter", -apple-system, ... -> { family: "Inter", fallback: "-apple-system, ..." }. A family not
// on Google Fonts (ASF's Ballinger) still returns; Fonts.tsx skips what Google cannot serve.
const splitStack = (stack, googleFamilies) => {
  const parts = stack.split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
  if (!parts.length) return { family: "", fallback: "sans-serif" };
  const first = parts[0];
  const onGoogle = googleFamilies.has(first);
  return {
    family: onGoogle ? first : "",
    fallback: (onGoogle ? parts.slice(1) : parts).map((p) => (/[\s]/.test(p) ? `'${p}'` : p)).join(", ") || "sans-serif",
  };
};

const googleFamiliesFrom = (css) => {
  const out = new Set();
  for (const m of css.matchAll(/family=([^&:"']+)/g)) out.add(decodeURIComponent(m[1]).replace(/\+/g, " "));
  return out;
};

let theme;
let logoSources = [];
if (brand) {
  const key = brand === "tinacms" ? "tina" : brand;
  const dir = join(brandAssets, TOKEN_DIR[key] ?? key);
  const css = readFileSync(join(dir, "infographic-tokens.css"), "utf8");
  const facts = JSON.parse(readFileSync(join(dir, "brand-facts.json"), "utf8"));
  const google = googleFamiliesFrom(css);
  const display = splitStack(cssVar(css, "font-display"), google);
  const body = splitStack(cssVar(css, "font-body"), google);
  const mono = splitStack(cssVar(css, "font-mono"), google);
  const logos = LOGOS[key];
  if (!logos) {
    console.error(`theme.mjs: unknown brand '${brand}' (personal, ssw, asf, fortress, tina)`);
    process.exit(2);
  }
  theme = {
    brand: key,
    name: facts.name,
    tagline: facts.tagline,
    link: facts.link_label ?? facts.link,
    bg: cssVar(css, "bg"),
    bgAlt: cssVar(css, "bg-alt"),
    text: cssVar(css, "text"),
    muted: cssVar(css, "text-muted"),
    accent: cssVar(css, "primary"),
    accent2: cssVar(css, "accent"),
    ui: cssVar(css, "ui"),
    fontDisplay: display.family,
    fontBody: body.family,
    fontMono: mono.family,
    fontDisplayFallback: display.fallback,
    fontBodyFallback: body.fallback,
    fontMonoFallback: mono.fallback,
    lockup: logos.lockup,
    logo: null,
    secondLogo: null,
    logoHeight: logos.logoHeight ?? 1,
    secondLogoHeight: logos.secondHeight ?? 1,
  };
  if (logos.logo) logoSources.push(["logo", join(brandAssets, logos.logo)]);
  if (logos.second) logoSources.push(["secondLogo", join(brandAssets, logos.second)]);
} else {
  const a = JSON.parse(readFileSync(custom, "utf8"));
  const need = ["name", "primary", "text"];
  for (const k of need) if (!a[k]) { console.error(`theme.mjs: custom brand needs '${k}'`); process.exit(2); }
  theme = {
    brand: a.slug ?? a.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name: a.name,
    tagline: a.tagline ?? "",
    link: a.link ?? "",
    bg: a.bg ?? "#FFFFFF",
    bgAlt: a.bgAlt ?? "#F3F4F6",
    text: a.text,
    muted: a.muted ?? "#6B7280",
    accent: a.primary,
    accent2: a.secondary ?? a.primary,
    ui: a.ui ?? "#D1D5DB",
    fontDisplay: a.fontDisplay ?? a.font ?? "Inter",
    fontBody: a.fontBody ?? a.font ?? "Inter",
    fontMono: a.fontMono ?? "IBM Plex Mono",
    fontDisplayFallback: "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif",
    fontBodyFallback: "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif",
    fontMonoFallback: "ui-monospace, SFMono-Regular, Menlo, monospace",
    lockup: a.logo ? (a.withSsw ? "dual" : "single") : "none",
    logo: null,
    secondLogo: null,
    logoHeight: 1,
    secondLogoHeight: 1,
  };
  if (a.logo) logoSources.push(["logo", resolve(a.logo)]);
  if (a.logo && a.withSsw) logoSources.push(["secondLogo", join(brandAssets, "ssw/ssw-logo-light.png")]);
}

const pub = join(project, "public", "brand");
mkdirSync(pub, { recursive: true });
for (const [field, src] of logoSources) {
  if (!existsSync(src)) { console.error(`theme.mjs: logo file not found: ${src}`); process.exit(2); }
  const name = `${field}${extname(src).toLowerCase()}`;
  copyFileSync(src, join(pub, name));
  theme[field] = `brand/${name}`;
}

const out = join(project, "src", "data", "theme.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(theme, null, 2) + "\n");
console.log(`theme.json written for ${theme.brand} (${theme.lockup} lockup) -> ${out}`);
void basename;
