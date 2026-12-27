#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
let total = 0;
function check(ok, label, detail) {
  total += 1;
  if (!ok) failures.push(label + (detail === undefined ? "" : " — " + JSON.stringify(detail)));
}
const read = (rel) => fs.readFile(path.join(ROOT, rel), "utf8");
const statOf = async (rel) => { try { return await fs.stat(path.join(ROOT, rel)); } catch { return null; } };
const exists = async (rel) => { const s = await statOf(rel); return !!(s && s.isFile() && s.size > 0); };
const readBytes = (rel) => fs.readFile(path.join(ROOT, rel));
const stripTags = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, "");
const noComments = (html) => html.replace(/<!--[\s\S]*?-->/g, "");
const count = (s, re) => (s.match(re) || []).length;

const [html, css, app, server, readme, pkgText, reportText, subsetChars] = await Promise.all([
  read("index.html"), read("styles.css"), read("app.js"), read("server.mjs"), read("README.md"),
  read("package.json"), read("qa/final-report.json"), read("assets/fonts/noto-serif-sc-subset-chars.txt")
]);
const cleanHtml = noComments(html);
const pkg = JSON.parse(pkgText);
let report = null;
try { report = JSON.parse(reportText); } catch {}

/* ------------------------------ files ------------------------------ */
const required = [
  "index.html", "styles.css", "app.js", "server.mjs", "start-preview.cmd", "README.md", "package.json",
  "qa/check.mjs", "qa/final-report.json",
  "assets/youngyang.webp", "assets/youngyang-720.webp", "assets/grain.png", "assets/favicon.svg",
  "assets/nailong.mp4", "assets/nailong-poster.jpg",
  "assets/fonts/bodoni-moda-var.woff2", "assets/fonts/bodoni-moda-italic-var.woff2",
  "assets/fonts/source-serif-4-var.woff2", "assets/fonts/source-serif-4-italic-var.woff2",
  "assets/fonts/noto-serif-sc-400.woff2", "assets/fonts/noto-serif-sc-subset-chars.txt",
  "assets/fonts/ibm-plex-mono-400.woff2", "assets/fonts/ibm-plex-mono-500.woff2",
  "assets/fonts/BodoniModa-OFL.txt", "assets/fonts/SourceSerif4-OFL.txt", "assets/fonts/NotoSerifSC-OFL.txt", "assets/fonts/IBMPlexMono-OFL.txt"
];
for (const rel of required) check(await exists(rel), "required file exists: " + rel);

const shots = [
  "desktop-1440-autumn.png", "desktop-1440-cover.png", "desktop-1440-full.png", "desktop-1440-hover.png",
  "desktop-1440-spring.png", "desktop-1440-summer.png", "desktop-1440-winter.png",
  "mobile-390-autumn.png", "mobile-390-cover.png", "mobile-390-spring.png", "mobile-390-summer.png", "mobile-390-winter.png"
];
for (const s of shots) {
  const st = await statOf("qa/screens/" + s);
  check(st && st.isFile() && st.size > 20000, "final screenshot exists (non-trivial size): " + s);
}
const actualShots = (await fs.readdir(path.join(ROOT, "qa/screens"))).filter((f) => f.endsWith(".png")).sort();
check(actualShots.join("|") === shots.slice().sort().join("|"), "qa/screens contains exactly the v5 screenshots", actualShots);
check(!(await exists("qa/screens/desktop-1440-state0.png")) && !(await exists("qa/screens/desktop-1440-state4.png")), "old v4 state screenshots removed");
for (const f of ["assets/fonts/instrument-serif-400.woff2", "assets/fonts/instrument-serif-400-italic.woff2", "assets/fonts/InstrumentSerif-OFL.txt"]) {
  check(!(await exists(f)), "stale v4 font removed: " + f);
}
for (const f of ["qa/_v5tmp", "qa/_ascii4.py", "qa/_crop_ascii.py", "qa/_qa_helper.js", "qa/_sweep-v4.json", "qa/_sweep-v4-final.json", "qa/devshots"]) {
  check(!(await exists(f)), "QA scratch removed: " + f);
}

/* ------------------------------ HTML ------------------------------- */
check(/<html[^>]+lang="zh-CN"/.test(html), "html lang=zh-CN");
check(html.includes("<title>Youngyang — 風 / OFF THE HOOK</title>"), "page title");
check(html.includes('name="theme-color" content="#e2dedb"'), "theme color is parchment");
check(html.includes('name="viewport"') && html.includes("viewport-fit=cover"), "viewport meta");
check(html.includes('name="description"') && html.includes("个人小报"), "meta description");
check(html.includes('rel="icon" href="./assets/favicon.svg"'), "favicon");
check(html.includes('rel="stylesheet" href="./styles.css"'), "stylesheet link");
check(html.includes('<script type="module" src="./app.js"></script>'), "module entry");
check(html.includes("class=\"brand\" href=\"#top\"") && html.includes('class="brand__wind" aria-hidden="true">風</span>'), "brand wordmark kept");
check(!/漏网/.test(cleanHtml), "old brand absent");
check(!/平板支撑|编导|自画像|02:13|日记/.test(cleanHtml), "removed v2/v3 copy absent");
check(html.indexOf('id="cover"') < html.indexOf('id="spring"') && html.indexOf('id="spring"') < html.indexOf('id="summer"') && html.indexOf('id="summer"') < html.indexOf('id="autumn"') && html.indexOf('id="autumn"') < html.indexOf('id="winter"'), "cover → spring → summer → autumn → winter DOM order");
check((cleanHtml.match(/<h1\b/g) || []).length === 1 && (cleanHtml.match(/<h2\b/g) || []).length === 4, "one h1 and four h2");
check(count(cleanHtml, /<article\b/g) === 4, "four story articles");
check(cleanHtml.includes('<main id="paper">'), "main#paper");
check(cleanHtml.includes('class="hero__word hero__word--young" aria-hidden="true">Young</span>'), "cover left word Young");
check(cleanHtml.includes('class="hero__word hero__word--yang" aria-hidden="true">yang</span>'), "cover right word yang");
check(cleanHtml.includes('id="cover-name" aria-label="Youngyang"'), "h1 accessible name Youngyang");
const yi = cleanHtml.indexOf("hero__word--young"), pi = cleanHtml.indexOf('<img id="portrait"'), ri = cleanHtml.indexOf("hero__word--yang");
check(yi > 0 && pi > yi && ri > pi, "cover order: Young, portrait, yang");
check((cleanHtml.match(/<img\b/g) || []).length === 1 && cleanHtml.includes('id="portrait"') && cleanHtml.includes('alt=""') && cleanHtml.includes('width="1086" height="1448"'), "only the existing portrait image; no new photos");
check(cleanHtml.includes('class="hero__deck"') && cleanHtml.includes("Four seasons, one wind.") && cleanHtml.includes("四季，一个人。"), "cover deck copy");
check(cleanHtml.includes('id="windfield"') && cleanHtml.includes('id="inkfx"') && cleanHtml.includes('aria-hidden="true"'), "windfield SVG and ink canvas present");
check(cleanHtml.includes('class="leadband" aria-hidden="true"') && cleanHtml.includes('class="leadband__glyph">風</div>') && cleanHtml.includes('class="leadband__edition">四季刊</span>'), "full-width ink 風 / 四季刊 band");
check(count(cleanHtml, /class="windmark windmark--/g) === 4, "four seasonal windmarks");
for (const s of ["spring", "summer", "autumn", "winter"]) {
  check(cleanHtml.includes('class="windmark windmark--' + s + '" aria-hidden="true">風</span>'), "windmark " + s);
  check(cleanHtml.includes('class="season-mark__char">' + ({spring:"春",summer:"夏",autumn:"秋",winter:"冬"}[s]) + "</span>"), "season char " + s);
  check(cleanHtml.includes('id="' + s + '-title"'), "h2 id " + s + "-title");
}
check(cleanHtml.includes('class="season-mark__en">SPRING</span>') && cleanHtml.includes('class="season-mark__en">SUMMER</span>') && cleanHtml.includes('class="season-mark__en">AUTUMN</span>') && cleanHtml.includes('class="season-mark__en">WINTER</span>'), "four English season marks");

function h2Info(id) {
  const pos = cleanHtml.indexOf('id="' + id + '"');
  if (pos < 0) return null;
  const start = cleanHtml.lastIndexOf("<h2", pos);
  const end = cleanHtml.indexOf("</h2>", pos);
  if (start < 0 || end < 0) return null;
  const block = cleanHtml.slice(start, end + 5);
  const am = block.match(/aria-label="([^"]+)"/);
  return am ? { label: am[1], text: stripTags(block) } : null;
}
const copy = {
  spring: "23岁，在中国中部一个观念落后的乡村长大",
  summer: "我的朋友都是Gay佬",
  autumn: "连续三天都在23:30前睡着，是个30%的bitch种族主义者",
  winter: "GitHub / X / WeChat"
};
for (const id of ["spring", "summer", "autumn", "winter"]) {
  const info = h2Info(id + "-title");
  check(!!info, "h2 available: " + id);
  if (info) {
    check(info.label === copy[id], "exact aria-label copy: " + id, info.label);
    check(info.text === copy[id].replace(/\s+/g, ""), "exact rendered copy: " + id, info.text);
  }
}
check(h2Info("spring-title") && h2Info("spring-title").text.indexOf("23岁") === 0, "spring copy begins with the 23 drop cap");
check(h2Info("winter-title") && h2Info("winter-title").text === "GitHub/X/WeChat", "winter copy has exact three links");

check(!/class="scene\b|data-scene|scene-\d|class="world"|id="world"|data-slide|slide-\d|class="pager|page-count|count-now|progress-bar/.test(cleanHtml), "v4 scene/world/pager/slide chrome absent");
check(!/aria-label="[^"]*(上一|下一|上一页|下一页)/.test(cleanHtml), "no previous/next controls");
check(count(cleanHtml, /<button\b/g) === 1, "exactly one button: the video toggle");
check(cleanHtml.includes('id="video-toggle" type="button" aria-controls="nailong" aria-pressed="false">播放动态图版</button>'), "video toggle initial state");
check(count(cleanHtml, /<nav\b/g) === 1 && cleanHtml.includes('<nav class="contacts" aria-label="个人媒体账号">'), "only one nav: contacts");
check(cleanHtml.includes('class="sitefoot"') && cleanHtml.includes('href="#top">回到卷首</a>'), "footer colophon and back-to-top link");

const vMatch = cleanHtml.match(/<video\b[\s\S]*?>/);
check(!!vMatch, "one video element");
if (vMatch) {
  const vt = vMatch[0];
  check(/id="nailong"/.test(vt), "video id nailong");
  check(!/\bautoplay\b/.test(vt), "video has no autoplay attribute");
  check(/\bmuted\b/.test(vt) && /\bloop\b/.test(vt) && /\bplaysinline\b/.test(vt), "video muted/loop/playsinline");
  check(/preload="metadata"/.test(vt) && /poster="\.\/assets\/nailong-poster\.jpg"/.test(vt), "video poster + metadata preload");
  check(/width="1280" height="720"/.test(vt), "video intrinsic 1280x720");
  check(/aria-label="[^"]*奶龙/.test(vt), "video aria-label mentions 奶龙");
  check(/aria-describedby="motion-caption"/.test(vt), "video described by its caption");
}
check(cleanHtml.includes('<source src="./assets/nailong.mp4" type="video/mp4">'), "video source nailong.mp4");
check(cleanHtml.includes('figcaption class="motion__caption" id="motion-caption"'), "moving plate figcaption");
for (const s of ["MOVING PLATE · 报内动态图版", "NETWORK MEME · 23 SEC · SILENT", ">奶龙</span>", 'class="motion__name"']) check(cleanHtml.includes(s), "moving plate caption: " + s);
check(cleanHtml.includes('class="text-button"') && cleanHtml.includes('id="video-toggle"'), "text-button video control");

const iconLinks = [
  ["contact--github", "https://github.com/Mint-tea04111", "GitHub：Mint-tea04111"],
  ["contact--x", "https://x.com/xioyng0312", "X：@xioyng0312"],
  ["contact--wechat", "https://mp.weixin.qq.com/mp/profile_ext?action=home&__biz=MzY4NzE4Mzc4NQ==#wechat_redirect", "WeChat：mp.weixin.qq.com"]
];
for (const [cls, href, label] of iconLinks) {
  const am = cleanHtml.match(new RegExp('<a[^>]*class="contact ' + cls + '"[^>]*>'));
  check(!!am, "contact anchor exists: " + cls);
  if (am) {
    check(am[0].includes('href="' + href + '"'), "contact href: " + cls);
    check(am[0].includes('target="_blank"') && am[0].includes('rel="noopener noreferrer"'), "contact safe external target: " + cls);
    check(am[0].includes('aria-label="' + label + '"'), "contact aria-label: " + cls);
  }
}
check(cleanHtml.includes('class="contact__name">GitHub</span>') && cleanHtml.includes('class="contact__name">X</span>') && cleanHtml.includes('class="contact__name">WeChat</span>'), "three contact names visible");

check(cleanHtml.includes('class="hero__folio"') && cleanHtml.includes("THE FOUR WINDS") && cleanHtml.includes("一个人的四季小报"), "folio labels");
check(cleanHtml.includes("FIELD NOTE · 田野笔记") && cleanHtml.includes("A DAILY REPORT · 夜间观察") && cleanHtml.includes("THREE NIGHTS / 连续三夜") && cleanHtml.includes("ELSEWHERE / 别处") && cleanHtml.includes("THE END, OR THE WIND"), "editorial labels present");
check(cleanHtml.includes('aria-live="polite" aria-atomic="true"'), "live region present");
const ids = [...cleanHtml.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
check(new Set(ids).size === ids.length, "all HTML ids unique");
check(html.includes('window.__fengErrors = [];'), "inline error collector");
check(html.includes('document.documentElement.classList.remove("no-js")'), "no-js bootstrap");
check(!/data-reveal=/.test(html), "reveal hooks are added by JS, not baked into HTML");

/* ------------------------------ CSS ------------------------------- */
for (const [k, v] of Object.entries({
  "--color-parchment": "#e2dedb", "--color-bone-cream": "#cdc6be", "--color-ink-black": "#1d1d1b",
  "--color-charcoal": "#69645f", "--color-pure-black": "#000000", "--color-ember-orange": "#c03f13"
})) check(new RegExp(k + ":\\s*" + v + ";").test(css), "DESIGN token " + k + " " + v);
check(css.includes("--radius-tags: 2.88px") && css.includes("--radius-cards: 11.52px") && css.includes("--radius-images: 0px") && css.includes("--radius-buttons: 2.88px"), "DESIGN radius tokens");
check(css.includes("--font-display: \"Bodoni Moda\"") && css.includes("--font-body: \"Source Serif 4\"") && css.includes("--font-zh: \"Noto Serif SC\"") && css.includes("--font-mono: \"IBM Plex Mono\""), "font stacks use the four OFL families");
check(count(css, /@font-face\s*\{/g) === 7, "seven self-hosted @font-face faces");
for (const f of ["bodoni-moda-var.woff2", "bodoni-moda-italic-var.woff2", "source-serif-4-var.woff2", "source-serif-4-italic-var.woff2", "noto-serif-sc-400.woff2", "ibm-plex-mono-400.woff2", "ibm-plex-mono-500.woff2"]) check(css.includes("./assets/fonts/" + f), "CSS references font " + f);
check(count(css, /font-display:\s*swap/g) === 7, "all font faces use swap");
check(!/Instrument|instrument-serif/.test(css), "Instrument Serif no longer in CSS");
check(css.includes(".windmark--spring") && css.includes("opacity: 0.07") && css.includes("transform: rotate(-6deg)"), "spring wind treatment");
check(css.includes(".windmark--summer") && css.includes("color: var(--color-parchment); opacity: 0.10"), "summer wind is reverse parchment");
check(css.includes(".windmark--autumn") && css.includes("repeating-linear-gradient(112deg") && css.includes("background-clip: text"), "autumn wind is hatch texture");
check(css.includes(".windmark--winter") && css.includes("-webkit-text-stroke: 1.5px var(--color-ink-black)") && css.includes("opacity: 0.33"), "winter wind is outline");
check(count(css, /gradient\(/g) === 1, "one texture gradient only (autumn hatch)");
check(!/box-shadow\s*:/.test(css) && !/backdrop-filter\s*:/.test(css) && !/filter:\s*blur|text-shadow\s*:/.test(css), "no blur / no drop shadows / no text shadows");
check(!/scroll-snap/.test(css + app), "no scroll-snap anywhere");
check(css.includes("scroll-behavior: smooth") && css.includes("overflow-x: clip"), "page scrolling base");
check(css.includes(".has-reveal [data-reveal]") && css.includes(".is-in"), "reveal CSS hooks present");
check(css.includes("@media (max-width: 1020px)") && css.includes("@media (max-width: 760px)") && css.includes("@media (max-width: 380px)"), "three responsive breakpoints");
check(css.includes("@media (prefers-reduced-motion: reduce)") && css.includes("scroll-behavior: auto"), "reduced-motion CSS block");
check(css.includes("filter: grayscale(1) contrast(1.15) brightness(0.98)"), "portrait unified to monochrome print");
check(css.includes("filter: grayscale(1) contrast(1.12) sepia(0.16)") || css.includes("filter: grayscale(1) contrast(1.12) sepia(.16)"), "video unified to monochrome print");
check(css.includes(".inkfx") && css.includes("pointer-events: none"), "ink canvas is pointer-transparent");

/* ------------------------------ JS -------------------------------- */
for (const f of ["wrapChars", "sampleInk", "setHoverChar", "ensureInkLoop", "buildWindfield", "initReveals", "initVideo", "IntersectionObserver", "prefers-reduced-motion", "document.fonts.load", "window.__feng =", "window.__fengErrors"]) check(app.includes(f), "app.js marker: " + f);
check(app.includes("parent.closest(\"script,style,noscript,svg,video,canvas,.sr-only,.windmark\")"), "char wrap skips decorative elements and windmarks");
check(app.includes("if (S.inkStates.size) ensureInkLoop();"), "leaving a char restarts the gather loop");
check(app.includes("document.documentElement.addEventListener(\"mouseleave\""), "mouseleave gather listener");
check(app.includes("window.addEventListener(\"scroll\"") && app.includes("clearInkHover"), "scroll clears ink states");
check(app.includes("pointerdown") && app.includes("pointerup") && app.includes("pointerType !== \"touch\""), "touch tap detection");
check(app.includes("threshold: 0.32"), "video intersection threshold 0.32");
check(app.includes("S.video.muted = true"), "video programmatically muted");
check(app.includes("S.video.paused") && app.includes("aria-pressed"), "video toggle sync");
check(!/wheel/.test(app) && !/preventDefault/.test(app) && !/touchmove/.test(app), "native scroll not hijacked");
check(!/applyCamera|buildBoundaries|particleFlight|data-scene/.test(app), "v4 camera/particle world removed");
check(app.includes("window.__feng = {") && app.includes("getState: getState") && app.includes("scrollToSection: scrollToSection"), "QA surface window.__feng");

const woff = ["bodoni-moda-var.woff2", "bodoni-moda-italic-var.woff2", "source-serif-4-var.woff2", "source-serif-4-italic-var.woff2", "noto-serif-sc-400.woff2", "ibm-plex-mono-400.woff2", "ibm-plex-mono-500.woff2"];
for (const f of woff) {
  const b = await readBytes("assets/fonts/" + f);
  check(b.subarray(0, 4).toString("ascii") === "wOF2", "woff2 signature: " + f);
}
for (const f of ["BodoniModa-OFL.txt", "SourceSerif4-OFL.txt", "NotoSerifSC-OFL.txt", "IBMPlexMono-OFL.txt"]) {
  const t = await read("assets/fonts/" + f);
  check(t.length > 1000 && /SIL Open Font License/i.test(t), "OFL license text: " + f);
}
const usedChars = new Set((cleanHtml + app).match(/[\u2000-\u9fff]/g) || []);
let missingSubset = [];
for (const ch of usedChars) if (!subsetChars.includes(ch)) missingSubset.push(ch);
check(missingSubset.length === 0, "Noto subset covers every non-ASCII char used in HTML and app.js", missingSubset);
check(subsetChars.length === 190, "Noto subset is the 190-char v5 set", subsetChars.length);
for (const ch of "23岁，在中国中部一个观念落后的乡村长大我的朋友都是Gay佬连续三天都在23:30前睡着，是个30%的bitch种族主义者風春夏秋冬奶龙四季") check(subsetChars.includes(ch), "Noto subset includes " + ch);
const mp4 = await readBytes("assets/nailong.mp4");
check(mp4.length === 10001757 && mp4.subarray(4, 8).toString("ascii") === "ftyp", "nailong.mp4 is the 1280x720 transcoded MP4 (10,001,757 B)");
const pj = await readBytes("assets/nailong-poster.jpg");
check(pj.length === 66786 && pj[0] === 0xff && pj[1] === 0xd8, "nailong poster JPEG present");
const grain = await readBytes("assets/grain.png");
check(grain.subarray(1, 4).toString("ascii") === "PNG", "grain.png PNG");
const fav = await read("assets/favicon.svg");
check(fav.includes("<svg"), "favicon SVG");

/* ------------------------- package / README ------------------------ */
check(pkg.version === "5.0.0", "package version 5.0.0");
check(/Miranda|报纸风/.test(pkg.description || ""), "package description reflects v5");
check(pkg.scripts && pkg.scripts.check === "node qa/check.mjs" && pkg.scripts.start === "node server.mjs", "npm start / check wired");
const readmeTerms = ["v5", "Miranda", "Bodoni Moda", "Source Serif 4", "Noto Serif SC", "IBM Plex Mono", "DESIGN.md", "#e2dedb", "#c03f13", "23岁，在中国中部一个观念落后的乡村长大", "我的朋友都是Gay佬", "连续三天都在23:30前睡着，是个30%的bitch种族主义者", "GitHub / X / WeChat", "奶龙", "23.53", "12 个视口", "prefers-reduced-motion", "逐字", "墨粒", "qa/final-report.json", "qa/screens/", "536", "scroll-behavior", "Canopee", "Editorial New"];
for (const t of readmeTerms) check(readme.includes(t), "README covers " + t);
check(!/UnifrakturCook|七屏版本|01 \/ 07/.test(readme), "README has no stale v2/v3 claims");
check(readme.includes("npm run check") && readme.includes("4173"), "README has run instructions");

/* ------------------------- browser QA report ----------------------- */
check(!!report, "final-report.json is valid JSON");
if (report) {
  check(report.version === "5.0.0" && report.summary && report.summary.passed === true, "report version and passed flag");
  const sm = report.summary || {};
  check(sm.viewports === 12 && sm.sectionsPerViewport === 5 && sm.viewportChecks === 12 && sm.viewportIssues === 0, "summary: 12 viewports, 5 sections, 0 issues");
  check(sm.chars === 536 && sm.charsWrapped === 536 && sm.textOverflowChars === 0 && sm.keyBlockOverlaps === 0, "summary: 536 chars, no overflow, no key overlaps");
  check(sm.revealBlocks === 15 && sm.windPaths === 8 && Array.isArray(sm.errors) && sm.errors.length === 0, "summary: 15 reveals, 8 wind paths, no errors");
  const expectedVps = ["1920x1080", "1440x900", "1366x768", "1280x720", "1024x768", "844x390", "740x360", "768x1024", "430x932", "390x844", "375x667", "320x568"];
  check(Object.keys(report.viewports || {}).sort().join("|") === expectedVps.slice().sort().join("|"), "report has exactly the 12 viewports");
  for (const vp of expectedVps) {
    const v = (report.viewports || {})[vp];
    check(!!v, "report viewport present: " + vp);
    if (!v) continue;
    check(v.pass === true, "report viewport pass: " + vp);
    check(v.clientWidth === v.scrollWidth, "no horizontal scroll: " + vp);
    check(Array.isArray(v.overflowChars) && v.overflowChars.length === 0, "0 clipped chars: " + vp);
    check(v.maxKeyBlockOverlap === 0 && Object.values(v.keyBlockOverlaps || {}).length === 8 && Object.values(v.keyBlockOverlaps || {}).every((x) => x === 0), "all 8 key block overlaps zero: " + vp);
    check(v.chars === 536, "536 characters measured: " + vp);
    check(v.sections && Object.keys(v.sections).length === 5 && Object.values(v.sections).every((s) => s.h > 0), "5 non-empty sections: " + vp);
    check(v.headings && v.headings.length === 5 && v.headings.every((h) => h.w > 0), "5 measurable headings: " + vp);
    check(v.errors && v.errors.length === 0, "no page errors: " + vp);
    check(v.topbarHeight >= 40, "topbar measured: " + vp);
  }
  check(report.checks && Object.keys(report.checks).length >= 20 && Object.values(report.checks).every((b) => b === true), "all browser check flags true");
  check(report.fontsCheck && report.fontsCheck.status === "loaded" && report.fontsCheck.faces === 7 && report.fontsCheck.allTrue === true && report.fontsCheck.checks.length === 8, "fonts loaded evidence: 7 faces, 8 checks");
  const it = report.interaction || {};
  check(it.inkHover && it.inkHover.samples && it.inkHover.samples.length === 5, "ink hover sampled across 5 scenes");
  if (it.inkHover && it.inkHover.samples) {
    check(it.inkHover.samples.map((x) => x.scene).sort().join(",") === "autumn,cover,spring,summer,winter", "ink hover scenes cover all five");
    check(it.inkHover.samples.every((x) => x.u === 1 && x.target === 1 && x.hiddenCount === 1 && x.afterLeaveHovered === null && x.afterLeaveHidden === 0), "each ink hover: u=1, one hidden char, gathers cleanly");
    check(it.inkHover.switch && it.inkHover.switch.midStateCount === 2 && it.inkHover.switch.settledStateCount === 1, "ink hover can switch chars");
    check(it.inkHover.leave && it.inkHover.leave.states === 0 && it.inkHover.leave.opacityStains === 0, "ink hover leaves no residual states");
  }
  check(it.links && it.links.clickObserved === true && it.links.anchor === "https://github.com/Mint-tea04111" && it.links.elementUnderPointer === "SPAN.ch", "link hover does not block clicks");
  check(it.video && it.video.duration > 23 && it.video.readyState === 4 && it.video.inView.paused === false && it.video.outOfView.paused === true, "video autoplays in view and pauses out of view");
  check(it.video && it.video.toggle1.paused === true && it.video.toggle1.ariaPressed === "false" && it.video.toggle2.paused === false && it.video.toggle2.ariaPressed === "true" && it.video.toggleChars === 6, "video toggle is reversible and preserves 6 wrapped chars");
  check(it.reveals && it.reveals.blocks === 15 && it.reveals.afterScrollThrough === 15 && it.reveals.allShown === true, "all 15 reveal blocks show after scrolling");
  check(it.reducedMotion && it.reducedMotion.reducedMotion === true && it.reducedMotion.revealBlocks === 0 && it.reducedMotion.videoPausedAfterSummer === true && it.reducedMotion.inkHoverStates === 0, "reduced-motion behaviour recorded");
  check(it.touchTap && it.touchTap.uAtRead === 1 && it.touchTap.afterAutoGather.states === 0 && it.touchTap.touchScroll.to > it.touchTap.touchScroll.from, "touch tap scatter + touch scroll recorded");
  check(it.naturalScroll && it.naturalScroll.afterFirstWheel > it.naturalScroll.wheelFrom && it.naturalScroll.afterSecondWheel > it.naturalScroll.afterFirstWheel && it.naturalScroll.snaps === false, "natural wheel scroll, no snapping");
  check(it.resize && it.resize.viewports === 12 && it.resize.errors === 0, "12 resizes without errors");
  check(report.screenshots && report.screenshots.length === 12, "report lists 12 screenshots");
  for (const s of shots) check(Array.isArray(report.screenshots) && report.screenshots.includes("qa/screens/" + s), "report lists screenshot: " + s);
  check(report.screenshots.every((s) => s.startsWith("qa/screens/") && shots.includes(s.slice("qa/screens/".length))), "only v5 screenshots are listed");
  check(report.design && report.design.palette && report.design.palette.emberOrange === "#c03f13" && report.design.palette.parchment === "#e2dedb", "report design tokens");
}

if (failures.length) {
  console.error("FAIL " + failures.length + "/" + total);
  for (const f of failures) console.error(" - " + f);
  process.exitCode = 1;
} else {
  console.log("PASS " + total + " checks");
  console.log("v5 static + report checks OK");
}
