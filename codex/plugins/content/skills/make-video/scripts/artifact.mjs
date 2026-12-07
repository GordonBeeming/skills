#!/usr/bin/env node
// artifact.mjs - writes <project>/index.html: players, storyboard, narration, files, in the brand.
//   node artifact.mjs --project <dir> --slug <slug>
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const project = resolve(opt("--project") ?? process.cwd());
const slug = opt("--slug");
if (!slug) { console.error("usage: artifact.mjs --project <dir> --slug <slug>"); process.exit(2); }

const read = (f) => JSON.parse(readFileSync(join(project, "src", "data", f), "utf8"));
const theme = read("theme.json");
const sb = read("scenes.json");
const timeline = JSON.parse(execFileSync("node", [join(here, "scene-frames.mjs"), "--project", project], { encoding: "utf8" }));
const bySceneId = Object.fromEntries(timeline.scenes.map((s) => [s.id, s]));

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fileUrl = (p) => "file://" + encodeURI(p).replace(/#/g, "%23");
const outDir = join(project, "out");
const renders = existsSync(outDir) ? readdirSync(outDir).filter((f) => f.startsWith(`${slug}-`) && f.endsWith(".mp4")) : [];

const onScreen = (s) => [s.kicker, s.heading, s.sub, s.body, ...(s.bullets ?? []), s.value && `${s.value} ${s.unit ?? ""}`.trim(), s.label, s.text, s.by, s.caption, s.cta,
  ...(s.bars ?? []).map((b) => `${b.label} ${b.value}`)].filter(Boolean).map(esc).join("<br>");

const players = renders.map((f) => {
  const fmt = f.replace(`${slug}-`, "").replace(".mp4", "");
  const poster = `out/${slug}-${fmt}-poster.png`;
  return `<figure class="player ${fmt}"><video controls preload="metadata" src="out/${esc(f)}" ${existsSync(join(project, poster)) ? `poster="${poster}"` : ""}></video><figcaption><span>${esc(fmt)}</span><a href="${fileUrl(join(outDir, f))}">${esc(f)}</a></figcaption></figure>`;
}).join("\n");

// Walkthrough: one key frame per scene, taken after its entrance has landed and before the exit
// transition, so the page alone tells the whole video. Pulled from the 16:9 render (else the first).
const source = renders.find((f) => f.endsWith("-16x9.mp4")) ?? renders[0];
const wtDir = join(outDir, "walkthrough");
const walk = source ? sb.scenes.map((s, i) => {
  const t = bySceneId[s.id];
  if (!t) return "";
  const at = (t.from + t.durationInFrames * 0.6) / timeline.fps;
  const img = join(wtDir, `${String(i + 1).padStart(2, "0")}-${s.id}.jpg`);
  if (!existsSync(img)) {
    mkdirSync(wtDir, { recursive: true });
    execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", at.toFixed(3), "-i", join(outDir, source), "-frames:v", "1", "-q:v", "3", img]);
  }
  const rel = `out/walkthrough/${String(i + 1).padStart(2, "0")}-${s.id}.jpg`;
  // The frame already shows the scene's text; the caption names it and carries the spoken line.
  const words = esc(s.heading ?? s.text ?? s.label ?? s.cta ?? s.kicker ?? "");
  return `<figure class="step"><img src="${rel}" alt="${esc(s.heading ?? s.kicker ?? s.text ?? `Scene ${i + 1}`)}" loading="lazy"><figcaption><span class="n">${i + 1}</span><div>${words ? `<div class="on">${words}</div>` : ""}${s.narration ? `<p>${esc(s.narration)}</p>` : ""}</div></figcaption></figure>`;
}).join("\n") : "";

const rows = sb.scenes.map((s, i) => {
  const t = bySceneId[s.id] ?? {};
  return `<tr><td class="mono">${i + 1}</td><td><span class="chip">${esc(s.type)}</span></td><td>${onScreen(s)}</td><td class="narr">${esc(s.narration ?? "")}</td><td class="mono">${t.seconds ? t.seconds.toFixed(1) : ""}s</td></tr>`;
}).join("\n");

const lockup = theme.lockup === "none" ? "" :
  `<div class="lockup"><img src="public/${esc(theme.logo)}" alt="${esc(theme.name)}">${theme.secondLogo ? `<span class="rule"></span><img src="public/${esc(theme.secondLogo)}" alt="SSW">` : ""}</div>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="color-scheme" content="light">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(sb.title)}</title>
<style>
:root { color-scheme: light; --bg:${theme.bg}; --surface:#fff; --surface-2:${theme.bgAlt}; --border:${theme.ui}; --text:${theme.text}; --text-muted:${theme.muted}; --accent:${theme.accent}; --accent-soft:${theme.accent}1f; --font-display:"${theme.fontDisplay || "Inter"}", ${theme.fontDisplayFallback}; --font-body:"${theme.fontBody || "Inter"}", ${theme.fontBodyFallback}; --font-mono:"${theme.fontMono || "IBM Plex Mono"}", ${theme.fontMonoFallback}; --radius:14px; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font-family: var(--font-body); font-size: 16px; line-height: 1.5; }
.wrap { max-width: 1200px; margin: 0 auto; padding: 32px 24px 64px; }
header { display: flex; justify-content: space-between; align-items: center; gap: 24px; margin-bottom: 24px; }
.lockup { display: flex; align-items: center; gap: 18px; } .lockup img { height: 36px; width: auto; } .lockup .rule { width: 1px; height: 28px; background: var(--border); }
.walk { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; margin-bottom: 32px; }
.step { margin: 0; min-width: 0; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
.step img { display: block; width: 100%; height: auto; border-bottom: 1px solid var(--border); }
.step figcaption { display: flex; gap: 12px; padding: 12px 14px; font-size: 14px; }
.step .n { flex: none; width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; background: var(--surface-2); color: var(--text); font-family: var(--font-mono); font-size: 13px; }
.step .on { font-weight: 600; overflow-wrap: anywhere; } .step p { margin: 4px 0 0; color: var(--text-muted); }
h1 { font-family: var(--font-display); font-size: 36px; letter-spacing: -.02em; margin: 0 0 4px; } .sub { color: var(--text-muted); margin: 0 0 24px; }
.players { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; align-items: start; }
.player { margin: 0; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 12px; min-width: 0; }
.player video { width: 100%; border-radius: 8px; background: #000; display: block; } .player.\\39 x16 video { max-height: 640px; margin: 0 auto; width: auto; }
figcaption { display: flex; justify-content: space-between; gap: 12px; margin-top: 10px; font-family: var(--font-mono); font-size: 13px; color: var(--text-muted); overflow-wrap: anywhere; }
a { color: var(--accent); }
h2 { font-family: var(--font-display); font-size: 22px; margin: 36px 0 12px; }
table { width: 100%; border-collapse: collapse; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; font-size: 14px; }
th, td { text-align: left; vertical-align: top; padding: 10px 12px; border-bottom: 1px solid var(--border); } th { font-family: var(--font-mono); font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: var(--text-muted); }
tr:last-child td { border-bottom: 0; } td.narr { color: var(--text-muted); } .mono { font-family: var(--font-mono); }
.chip { display: inline-block; font-family: var(--font-mono); font-size: 12px; padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); }
ul.files { list-style: none; padding: 0; margin: 0; } ul.files li { padding: 6px 0; border-bottom: 1px solid var(--border); font-family: var(--font-mono); font-size: 13px; overflow-wrap: anywhere; }
code { font-family: var(--font-mono); background: var(--surface-2); padding: 2px 6px; border-radius: 6px; }
footer { margin-top: 40px; color: var(--text-muted); font-size: 13px; }
</style>
</head>
<body>
<div class="wrap">
<header><div><h1>${esc(sb.title)}</h1><p class="sub">${esc(theme.name)} · ${esc(sb.voice === "user" ? "narrated" : sb.voice === "captions" ? "captioned" : "silent")} · ${timeline.totalSeconds.toFixed(1)} s · ${sb.scenes.length} scenes</p></div>${lockup}</header>
<section class="players">${players || "<p>No renders in out/ yet.</p>"}</section>
${walk ? `<h2>Walkthrough</h2>\n<section class="walk">${walk}</section>` : ""}
<h2>Storyboard</h2>
<table><thead><tr><th>#</th><th>Type</th><th>On screen</th><th>Narration</th><th>Length</th></tr></thead><tbody>${rows}</tbody></table>
<h2>Files</h2>
<ul class="files">
${renders.map((f) => `<li><a href="${fileUrl(join(outDir, f))}">${esc(join(outDir, f))}</a></li>`).join("\n")}
<li><a href="${fileUrl(join(project, "src", "data", "scenes.json"))}">${esc(join(project, "src", "data", "scenes.json"))}</a></li>
<li>${esc(project)}</li>
</ul>
<p>Edit the words in <code>src/data/scenes.json</code>, preview with <code>cd ${esc(project)} &amp;&amp; npx remotion studio</code>, re-render with <code>render.sh</code>.</p>
<footer>Built with the make-video skill and Remotion. Links open local files.</footer>
</div>
</body>
</html>
`;
writeFileSync(join(project, "index.html"), html);
console.log(fileUrl(join(project, "index.html")));
