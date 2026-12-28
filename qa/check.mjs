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
const readBytes = (rel) => fs.readFile(path.join(ROOT, rel));
const statOf = async (rel) => { try { return await fs.stat(path.join(ROOT, rel)); } catch { return null; } };
const exists = async (rel) => { const s = await statOf(rel); return !!(s && s.isFile() && s.size > 0); };
const stripTags = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, "");
const noComments = (h) => h.replace(/<!--[\s\S]*?-->/g, "");
const cnt = (s, re) => (s.match(re) || []).length;

const [html, css, app, server, readme, pkgText, reportText, subsetChars, vendorLicense, vendorSource, lunarSrc] = await Promise.all([
  read("index.html"), read("styles.css"), read("app.js"), read("server.mjs"), read("README.md"),
  read("package.json"), read("qa/final-report.json"), read("assets/fonts/noto-serif-sc-subset-chars.txt"),
  read("assets/vendor/lunar-javascript/LICENSE.txt"), read("assets/vendor/lunar-javascript/SOURCE.txt"),
  read("assets/vendor/lunar-javascript/lunar.js")
]);
const cleanHtml = noComments(html);
const pkg = JSON.parse(pkgText);
let report = null; try { report = JSON.parse(reportText); } catch {}

/* ------------------------------ files ------------------------------ */
const fontFiles = ["bodoni-moda-var.woff2", "bodoni-moda-italic-var.woff2", "source-serif-4-var.woff2", "source-serif-4-italic-var.woff2", "noto-serif-sc-400.woff2", "ibm-plex-mono-400.woff2", "ibm-plex-mono-500.woff2"];
const required = [
  "index.html", "styles.css", "app.js", "server.mjs", "start-preview.cmd", "README.md", "package.json", "qa/check.mjs", "qa/final-report.json",
  "assets/youngyang.webp", "assets/youngyang-720.webp", "assets/grain.png", "assets/favicon.svg",
  "assets/nailong.mp4", "assets/nailong-poster.jpg", "assets/nailong-2.mp4", "assets/nailong-2-poster.jpg",
  "assets/vendor/lunar-javascript/lunar.js", "assets/vendor/lunar-javascript/LICENSE.txt", "assets/vendor/lunar-javascript/SOURCE.txt",
  "assets/fonts/noto-serif-sc-subset-chars.txt", "assets/fonts/BodoniModa-OFL.txt", "assets/fonts/SourceSerif4-OFL.txt", "assets/fonts/NotoSerifSC-OFL.txt", "assets/fonts/IBMPlexMono-OFL.txt"
].concat(fontFiles.map((f) => "assets/fonts/" + f));
for (const rel of required) check(await exists(rel), "required file exists: " + rel);
for (const old of ["assets/nailong-wide.mp4", "assets/nailong-wide-poster.jpg"]) check(!(await exists(old)), "retired wide asset removed: " + old);
for (const f of ["assets/fonts/instrument-serif-400.woff2", "assets/fonts/instrument-serif-400-italic.woff2", "assets/fonts/InstrumentSerif-OFL.txt"]) check(!(await exists(f)), "stale v4 font removed: " + f);
for (const f of ["qa/_v5tmp", "qa/_v6tmp", "qa/_v7tmp", "qa/_ascii4.py", "qa/_crop_ascii.py", "qa/_qa_helper.js", "qa/_sweep-v4.json", "qa/_sweep-v4-final.json", "qa/devshots"]) check(!(await statOf(f)), "QA scratch removed: " + f);

const shots = [
  "desktop-1440-autumn.png", "desktop-1440-cover.png", "desktop-1440-full.png", "desktop-1440-hover.png", "desktop-1440-intro.png",
  "desktop-1440-spring.png", "desktop-1440-summer.png", "desktop-1440-winter.png",
  "mobile-390-autumn.png", "mobile-390-cover.png", "mobile-390-spring.png", "mobile-390-summer.png", "mobile-390-winter.png"
];
for (const s of shots) { const st = await statOf("qa/screens/" + s); check(st && st.isFile() && st.size > 20000, "final screenshot exists: " + s); }
const actualShots = (await fs.readdir(path.join(ROOT, "qa/screens"))).filter((f) => f.endsWith(".png")).sort();
check(actualShots.join("|") === shots.slice().sort().join("|"), "qa/screens contains exactly the v5.2 screenshots", actualShots);
check(!(await exists("qa/screens/desktop-1440-state0.png")) && !(await exists("qa/screens/desktop-1440-state4.png")), "old v4 state screenshots removed");

/* ------------------------------ HTML ------------------------------- */
check(/<html[^>]+lang="zh-CN"/.test(html), "html lang=zh-CN");
check(html.includes("<title>Youngyang — 風 / OFF THE HOOK</title>"), "page title");
check(html.includes('name="theme-color" content="#e2dedb"'), "theme color is parchment");
check(html.includes('name="viewport"') && html.includes("viewport-fit=cover"), "viewport meta");
check(html.includes('name="description"') && html.includes("个人小报"), "meta description");
check(html.includes('rel="icon" href="./assets/favicon.svg"'), "favicon");
check(html.includes('rel="stylesheet" href="./styles.css"'), "stylesheet link");
check(html.includes('<script type="module" src="./app.js"></script>'), "module entry");
check(html.includes('<script src="./assets/vendor/lunar-javascript/lunar.js"></script>'), "lunar vendor classic script present");
check(html.indexOf("./assets/vendor/lunar-javascript/lunar.js") < html.indexOf("./app.js"), "lunar vendor loads before app module");
check(html.includes("is-entering") && html.includes("window.__fengIntroStart") && html.includes("URLSearchParams(location.search)"), "inline intro bootstrap in head");
check(html.includes("prefers-reduced-motion: reduce") && html.includes('params.get("intro") === "0"'), "intro honours reduced-motion and ?intro=0");
check(html.includes("window.__fengErrors = []") && html.includes("unhandledrejection"), "inline error collector");

const introMatch = cleanHtml.match(/<div class="intro" id="intro"[^>]*>([\s\S]*?)<\/div>/);
check(!!introMatch, "intro overlay exists");
const introInner = introMatch ? introMatch[1].replace(/\s+/g, " ").trim() : "";
check(introInner === '<span class="intro__glyph">風</span>', "intro contains ONLY one 風 glyph (no other element/text)", introInner);
check(/<div class="intro" id="intro" aria-hidden="true">/.test(cleanHtml), "intro is decorative aria-hidden overlay");
check(!/intro__(mast|foot|side|rule|stage|progress|seam|skip)/.test(cleanHtml), "intro old mast/rule/progress/seam/skip markup removed from HTML");
check(!/intro__(mast|foot|side|rule|stage|progress|seam|skip)/.test(css), "intro old CSS removed");
check(!/introFade|introRule|introProgress|introSeam/.test(css), "old intro keyframes removed");
check(html.includes("INTRO_HOLD_MS = 1500") === false, "HTML has no JS constant (code lives in app.js)");
check(cleanHtml.includes('class="brand" href="#top"') && cleanHtml.includes('class="brand__wind" aria-hidden="true">風</span>') && cleanHtml.includes('class="brand__hook" aria-hidden="true">OFF THE HOOK</span>'), "brand wordmark kept");
check(html.indexOf('id="cover"') < html.indexOf('id="spring"') && html.indexOf('id="spring"') < html.indexOf('id="summer"') && html.indexOf('id="summer"') < html.indexOf('id="autumn"') && html.indexOf('id="autumn"') < html.indexOf('id="winter"'), "cover → spring → summer → autumn → winter DOM order");
check(cnt(cleanHtml, /<h1\b/g) === 1 && cnt(cleanHtml, /<h2\b/g) === 4, "one h1 and four h2");
check(cnt(cleanHtml, /<article\b/g) === 4, "four story articles");
check(cleanHtml.includes('<main id="paper">'), "main#paper");
check(cleanHtml.includes('class="hero__word hero__word--young" aria-hidden="true">Young</span>') && cleanHtml.includes('class="hero__word hero__word--yang" aria-hidden="true">yang</span>'), "cover split words Young / yang");
check(cleanHtml.includes('id="cover-name" aria-label="Youngyang"'), "h1 accessible name Youngyang");
const yi = cleanHtml.indexOf("hero__word--young"), pi = cleanHtml.indexOf('<img id="portrait"'), ri = cleanHtml.indexOf("hero__word--yang");
check(yi > 0 && pi > yi && ri > pi, "cover order: Young, portrait, yang");
check(cnt(cleanHtml, /<img\b/g) === 1 && cleanHtml.includes('id="portrait"') && cleanHtml.includes('alt=""') && cleanHtml.includes('width="1086" height="1448"'), "only the existing portrait image");

check(cleanHtml.includes('class="hero__folio"') && cleanHtml.includes("THE FOUR WINDS") && cleanHtml.includes("一份四季小报"), "hero folio");
check(cleanHtml.includes('class="hero__line">Four seasons, one wind.</p>'), "left tagline kept");
check(!cleanHtml.includes("一个人") && !cleanHtml.includes("四季，一个人"), "deprecated 'one person' phrasing absent");
check(cleanHtml.includes('id="almanac" role="group" aria-label="北京时间与农历"'), "almanac accessible group");
for (const id of ["beijing-clock", "beijing-date", "beijing-weekday", "lunar-date"]) check(cleanHtml.includes('id="' + id + '"'), "almanac field: " + id);
check(cleanHtml.includes('class="almanac__place">北京时间</span>') && cleanHtml.includes('class="almanac__lunar-label">农历</span>'), "almanac labels 北京时间 / 农历");
check(!cleanHtml.includes("hero__star") && !cleanHtml.includes("✳"), "hero star removed; no snowflake symbols in HTML");
check(!/hero__star|leadband__star|rail__star|summer__star/.test(css) && !css.includes("✳") && !app.includes("✳"), "star CSS/JS removed");
check(cleanHtml.includes('class="leadband" aria-hidden="true"') && cleanHtml.includes('class="leadband__glyph">風</div>') && cleanHtml.includes('class="leadband__edition">四季刊</span>'), "full-width ink 風 / 四季刊 band");
for (const s of ["spring", "summer", "autumn", "winter"]) {
  check(cleanHtml.includes('class="windmark windmark--' + s + '" aria-hidden="true">風</span>'), "windmark " + s);
  check(cleanHtml.includes('class="season-mark__char">' + ({spring:"春",summer:"夏",autumn:"秋",winter:"冬"}[s]) + "</span>"), "season char " + s);
  check(cleanHtml.includes('id="' + s + '-title"'), "h2 id " + s + "-title");
}

function h2Block(id) {
  const pos = cleanHtml.indexOf('id="' + id + '"');
  if (pos < 0) return "";
  const start = cleanHtml.lastIndexOf("<h2", pos), end = cleanHtml.indexOf("</h2>", pos);
  return (start < 0 || end < 0) ? "" : cleanHtml.slice(start, end + 5);
}
const copy = {
  spring: "23岁，在中国中部一个观念落后的乡村长大",
  summer: "我的朋友都是Gay佬",
  autumn: "连续三天都在23:30前睡着，是个30%的bitch种族主义者"
};
for (const id of ["spring", "summer", "autumn"]) {
  const block = h2Block(id + "-title");
  const label = (block.match(/aria-label="([^"]+)"/) || [])[1] || "";
  check(!!block && label === copy[id], "exact aria-label copy: " + id, label);
  check(block.replace(/<[^>]+>/g, "").replace(/\s+/g, "").replace(/&nbsp;/g, " ") === copy[id], "exact rendered copy: " + id);
}
const EN = "To empower friends around me to become their best selves, and turn that ripple of excellence into impact across the nation and the world.";
const ZH = "从身边开始，让优秀发生；由个体连接，让影响走向世界。";
const wb = h2Block("winter-title");
check(!!wb && !/aria-label=/.test(wb), "winter h2 has no overriding aria-label");
check(wb.includes('class="winter__en" lang="en">To empower friends around me to become their best selves, and turn that <em class="winter__em">ripple of excellence</em> into <em class="winter__em">impact</em> across the nation and the world.</span>'), "winter English quote typography markup exact");
check(wb.includes('class="winter__zh" lang="zh-CN">从身边开始，让<span class="winter__mark">优秀</span>发生；由个体连接，让<span class="winter__mark">影响</span>走向世界。</span>'), "winter Chinese translation markup exact");
check(wb.replace(/<[^>]+>/g, "").replace(/\s+/g, "") === (EN + ZH).replace(/\s+/g, ""), "winter h2 text = English + Chinese translation, exact");
check(cnt(cleanHtml, /class="winter__mark"/g) === 2 && cnt(cleanHtml, /class="winter__em"/g) === 2, "two Chinese underline marks + two English italic emphasis spans");
check(!/winter__line|winter__slash/.test(cleanHtml + css), "old winter quote line markup removed");
check(cleanHtml.includes('class="story__kicker">THE TURNING / 岁末手记</span>'), "winter kicker");
check(!cleanHtml.includes("GitHub / X / WeChat") && !cleanHtml.includes("A NOTE FOR THE TURNING"), "old winter title removed");
check(cleanHtml.includes('class="contacts__label" aria-hidden="true">CONNECT / 连接</div>'), "CONNECT / 连接 label");
check(cleanHtml.includes('<nav class="contacts" aria-label="个人媒体账号">') && cnt(cleanHtml, /<nav\b/g) === 1, "one contacts nav kept");
check(cleanHtml.includes('class="seal" aria-hidden="true"') && cleanHtml.includes('class="seal__burst"'), "seal kept");
check(cnt(cleanHtml, /<button\b/g) === 0 && !cleanHtml.includes("aria-controls") && !cleanHtml.includes("aria-pressed"), "no pause buttons / aria-controls / aria-pressed in HTML");
check(!cleanHtml.includes("text-button") && !cleanHtml.includes("motion__eyebrow") && !cleanHtml.includes("wintermeme__control"), "old button / eyebrow / control markup removed");
check(!cleanHtml.includes("动态图") && !cleanHtml.includes("报内动态") && !cleanHtml.includes("MOVING PLATE") && !cleanHtml.includes("宽幅"), "old plate wording absent from HTML");
check(!css.includes("动态图") && !css.includes("MOVING PLATE") && !css.includes("宽幅"), "old plate wording absent from CSS");
check(!app.includes("动态图") && !app.includes("MOVING PLATE") && !app.includes("宽幅"), "old plate wording absent from JS");
check(!readme.includes("动态图") && !readme.includes("MOVING PLATE") && !readme.includes("宽幅"), "old plate wording absent from README");

check(cnt(cleanHtml, /class="motion__name"/g) === 2, "two figure names");
check(cleanHtml.includes('<span class="motion__name">奶龙的救赎</span>'), "first figure renamed 奶龙的救赎");
check(cleanHtml.includes('<span class="motion__name">奶龙</span>'), "second figure keeps 奶龙");
check(cleanHtml.includes('NETWORK MEME · 23 SEC · SILENT') && cleanHtml.includes('NETWORK MEME · 22 SEC · SILENT'), "both caption metas kept");
check(!cleanHtml.includes("WIDE FRAME") && !cleanHtml.includes("宽幅"), "old wide-frame wording removed");

const vms = cleanHtml.match(/<video\b[\s\S]*?>/g) || [];
check(vms.length === 2, "two video elements");
for (const vt of vms) {
  const id = (vt.match(/id="([^"]+)"/) || ["", "?"])[1];
  check(!/\bautoplay\b/.test(vt), "video has no autoplay attribute: " + id);
  check(!/\bcontrols\b/.test(vt), "video has no controls attribute: " + id);
  check(/\bmuted\b/.test(vt) && /\bloop\b/.test(vt) && /\bplaysinline\b/.test(vt), "video muted/loop/playsinline: " + id);
  check(/preload="metadata"/.test(vt) && /aria-describedby="[^"]+"/.test(vt), "video preload/describedby: " + id);
}
const v1 = vms.find((v) => /id="nailong"/.test(v));
const v2 = vms.find((v) => /id="nailong-2"/.test(v));
check(!!v1 && /width="1280" height="720"/.test(v1) && /poster="\.\/assets\/nailong-poster\.jpg"/.test(v1) && /aria-label="网络 meme《奶龙的救赎》：一段 23 秒的无声动画"/.test(v1), "first video attributes / title / poster");
check(!!v2 && /width="960" height="720"/.test(v2) && /poster="\.\/assets\/nailong-2-poster\.jpg"/.test(v2) && /aria-label="网络 meme 奶龙：一段 22 秒的无声动画"/.test(v2), "second video is 960×720 / 4:3 poster / title / poster");
check(cleanHtml.includes('<source src="./assets/nailong.mp4" type="video/mp4">') && cleanHtml.includes('<source src="./assets/nailong-2.mp4" type="video/mp4">'), "both video sources present");
check(cleanHtml.includes('figcaption class="motion__caption" id="motion-caption"') && cleanHtml.includes('figcaption class="motion__caption" id="winter-motion-caption"'), "two motion captions");
check(cnt(cleanHtml, /class="motion__caption"/g) === 2, "exactly two captions (no eyebrow wrappers)");

const contacts = [
  ["contact--github", "https://github.com/Mint-tea04111", "GitHub：Mint-tea04111"],
  ["contact--x", "https://x.com/xioyng0312", "X：@xioyng0312"],
  ["contact--wechat", "https://mp.weixin.qq.com/mp/profile_ext?action=home&__biz=MzY4NzE4Mzc4NQ==#wechat_redirect", "WeChat：mp.weixin.qq.com"]
];
for (const [cls, href, label] of contacts) {
  const am = cleanHtml.match(new RegExp('<a[^>]*class="contact ' + cls + '"[^>]*>'));
  check(!!am, "contact anchor exists: " + cls);
  if (am) {
    check(am[0].includes('href="' + href + '"'), "contact href: " + cls);
    check(am[0].includes('target="_blank"') && am[0].includes('rel="noopener noreferrer"'), "contact safe external target: " + cls);
    check(am[0].includes('aria-label="' + label + '"'), "contact aria-label: " + cls);
  }
}
check(cleanHtml.includes("FIELD NOTE · 田野笔记") && cleanHtml.includes("A DAILY REPORT · 夜间观察") && cleanHtml.includes("THREE NIGHTS / 连续三夜") && cleanHtml.includes("THE END, OR THE WIND"), "editorial labels present");
check(cleanHtml.includes('aria-live="polite" aria-atomic="true"'), "live region present");
const ids = [...cleanHtml.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
check(new Set(ids).size === ids.length, "all HTML ids unique");
check(!/data-reveal=/.test(html), "reveal hooks are added by JS, not baked into HTML");
check(!/class="scene\b|data-scene|scene-\d|class="world"|id="world"|data-slide|class="pager|count-now|progress-bar/.test(cleanHtml), "v4 scene/world/pager chrome absent");

/* ------------------------------ CSS ------------------------------- */
for (const [k, v] of Object.entries({"--color-parchment":"#e2dedb","--color-bone-cream":"#cdc6be","--color-ink-black":"#1d1d1b","--color-charcoal":"#69645f","--color-pure-black":"#000000","--color-ember-orange":"#c03f13"})) check(new RegExp(k + ":\\s*" + v + ";").test(css), "DESIGN token " + k);
check(css.includes("--radius-tags: 2.88px") && css.includes("--radius-cards: 11.52px") && css.includes("--radius-images: 0px") && css.includes("--radius-buttons: 2.88px"), "DESIGN radius tokens");
check(css.includes('--font-display: "Bodoni Moda"') && css.includes('--font-body: "Source Serif 4"') && css.includes('--font-zh: "Noto Serif SC"') && css.includes('--font-mono: "IBM Plex Mono"'), "font stacks use the four OFL families");
check(cnt(css, /@font-face\s*\{/g) === 7, "seven self-hosted @font-face faces");
for (const f of fontFiles) check(css.includes("./assets/fonts/" + f), "CSS references font " + f);
check(cnt(css, /font-display:\s*swap/g) === 7, "all font faces use swap");
check(!/Instrument|instrument-serif/.test(css), "Instrument Serif no longer in CSS");
check(cnt(css, /gradient\(/g) === 1 && css.includes("repeating-linear-gradient(112deg"), "one texture gradient only (autumn hatch)");
check(!/box-shadow\s*:/.test(css) && !/backdrop-filter\s*:/.test(css) && !/filter:\s*blur|text-shadow\s*:/.test(css), "no blur / drop shadows / text shadows");
check(!/scroll-snap/.test(css + app), "no scroll-snap anywhere");
check(css.includes("scroll-behavior: smooth") && css.includes("overflow-x: clip") && css.includes("scrollbar-gutter: stable"), "page scrolling base");
check(css.includes("html.is-entering { overflow-y: hidden; }"), "intro scroll lock CSS");
check(css.includes(".has-reveal [data-reveal]") && css.includes(".is-in"), "reveal CSS hooks present");
check(css.includes("@media (max-width: 1020px)") && css.includes("@media (max-width: 760px)") && css.includes("@media (max-width: 380px)"), "three responsive breakpoints");
check(css.includes("@media (prefers-reduced-motion: reduce)") && css.includes("scroll-behavior: auto") && css.includes(".is-entering .intro { display: none !important; }"), "reduced-motion CSS block");
check(css.includes("filter: grayscale(1) contrast(1.15) brightness(0.98)") && css.includes("filter: grayscale(1) contrast(1.12) sepia(0.16)"), "portrait and video monochrome print filters");
check(css.includes(".inkfx") && css.includes("pointer-events: none"), "ink canvas is pointer-transparent");
check(css.includes(".windmark--spring") && css.includes("opacity: 0.07") && css.includes("transform: rotate(-6deg)"), "spring wind treatment");
check(css.includes(".windmark--summer") && css.includes("color: var(--color-parchment); opacity: 0.10"), "summer wind reverse");
check(css.includes(".windmark--autumn") && css.includes("background-clip: text"), "autumn hatch wind");
check(css.includes(".windmark--winter") && css.includes("-webkit-text-stroke: 1.5px var(--color-ink-black)") && css.includes("opacity: 0.33"), "winter outline wind");

check(css.includes(".intro { position: fixed; inset: 0; z-index: 90; display: none; align-items: center; justify-content: center;"), "intro is centered flex overlay");
check(css.includes(".intro__glyph { position: relative; top: -0.05em; left: -0.018em; display: block;"), "intro glyph optical centering applied");
check(css.includes("font-size: clamp(170px, min(39vw, 56vh), 540px); line-height: 1;"), "intro glyph scale / line-height fixed");
check(css.includes("@keyframes introGlyph") && css.includes("clip-path: inset(-20% 100% -20% 0)") && css.includes("clip-path: inset(-20% -10% -20% -10%)"), "intro glyph clip safe area expands beyond line box");
check(!css.includes("clip-path: inset(0 100% 0 0)") && !css.includes("clip-path: inset(0);"), "old tight intro clip removed");
check(css.includes(".word { display: inline-block; white-space: nowrap; }") && css.includes(".ch { display: inline-block; vertical-align: baseline; }"), "word wrappers + per-char spans CSS");
check(css.includes(".winter__en { display: block; font-family: var(--font-display); font-weight: 400; font-size: clamp(30px, 3.35vw, 48px); line-height: 0.99; letter-spacing: -0.032em; text-wrap: balance; }"), "English quote: Bodoni 48px / balanced");
check(css.includes(".winter__zh { display: block; max-width: 39em;") && css.includes("font-size: clamp(18px, 1.72vw, 25px); line-height: 1.55;"), "Chinese translation is smaller / charcoal rule block");
check(css.includes(".winter__mark { font-weight: 900; text-decoration: underline; text-decoration-color: var(--color-ember-orange);"), "Chinese ember underline retained");
check(css.includes(".wintermeme { display: grid; grid-template-columns: minmax(0, 520px) minmax(0, 1fr); column-gap: clamp(26px, 3.4vw, 48px); align-items: start;"), "winter figure is left 520px + right caption grid");
check(css.includes("aspect-ratio: 4 / 3") && !css.includes("1920 / 614") && !css.includes("1920/614"), "winter figure is 4:3, old wide ratio removed");
check(css.includes(".wintermeme .motion__caption { align-self: start; padding-top: 11px; border-top: 1px solid var(--color-ink-black); border-bottom: 0; }"), "winter caption docks top-right of figure");
check(css.includes("grid-template-columns: minmax(0, 1fr); max-width: 560px;") && css.includes(".wintermeme .motion__frame { max-width: 520px; }"), "winter figure stacks left at ≤1020 (max 520)");
check(css.includes(".winter__en { font-size: clamp(24px, 5.9vw, 31px); line-height: 1.01; }") && css.includes(".winter__zh { margin-top: 15px; padding-top: 10px; font-size: clamp(16px, 4.3vw, 21px); }"), "winter quote sizes step down at 760");
check(!/hero__star|leadband__star|rail__star|summer__star|winter__slash|hero__line--zh/.test(css), "removed v5 selectors truly gone");
check(!/\.text-button|\.motion__eyebrow|\.wintermeme__control|\.winter__line/.test(css), "removed button / eyebrow / control selectors absent");

/* ------------------------------ JS -------------------------------- */
for (const f of ["wrapChars", "sampleInk", "setHoverChar", "ensureInkLoop", "buildWindfield", "initReveals", "initVideos", "IntersectionObserver", "prefers-reduced-motion", "document.fonts.load", "window.__feng =", "window.__fengErrors"]) check(app.includes(f), "app.js marker: " + f);
check(app.includes("parent.closest(\"script,style,noscript,svg,video,canvas,.sr-only,.windmark,.almanac\")"), "char wrap still skips decoration and dynamic almanac");
check(app.includes("const word = document.createElement(\"span\");") && app.includes("word.className = \"word\";"), "wrapChars groups ASCII words into .word wrappers");
check(app.includes("const token of node.nodeValue.match(") && app.includes("for (const token of"), "wrapChars tokenizes text before per-char spans");
check(app.includes("if (S.inkStates.size) ensureInkLoop();"), "leaving a char restarts the gather loop");
check(app.includes("window.addEventListener(\"pointerdown\"") && app.includes("pointerType !== \"touch\"") && app.includes("pointerup"), "touch tap detection present");
check(app.includes("const entry = { id: v.id, video: v, inView: false };") && app.includes("v.muted = true;"), "video entries simplified; both muted at init");
check(app.includes("threshold: 0.32") && app.includes("if (vis) v.play().catch(function () {});") && app.includes("else if (!vis) v.pause();"), "video IO auto-plays in view / pauses out");
check(app.includes("S.videos.push(entry);") && app.includes("function videoState(en)") && app.includes("muted: v.muted"), "multi-video state includes muted");
check(!app.includes("toggle") && !app.includes("userPaused") && !app.includes("syncVideoButton") && !app.includes("ariaPressed") && !app.includes("aria-pressed"), "manual pause / toggle code is truly gone");
check(app.includes("function initIntro") && app.includes("function armIntroExit") && app.includes("function beginIntroLeave") && app.includes("function finishIntro") && app.includes("function skipIntro"), "intro orchestration functions retained");
check(app.includes("const INTRO_HOLD_MS = 1500;") && app.includes("const INTRO_LEAVE_MS = 760;"), "intro timing unchanged");
check(app.includes("window.addEventListener(\"keydown\", onIntroKey, true)") && app.includes("window.addEventListener(\"pointerdown\", onIntroPointer, true)"), "intro skip listeners present (no hint needed)");
check(app.includes("window.__fengIntroDone") && app.includes("is-intro-leaving") && app.includes("is-intro-done"), "intro class lifecycle");
check(app.includes("if (S.reducedMotion) { v.pause(); return; }") && app.includes("en.video.pause();"), "reduced motion pauses videos");
check(app.includes("window.__feng = {") && app.includes("getState: getState") && app.includes("skipIntro: skipIntro") && app.includes("refreshAlmanac: updateAlmanac"), "QA surface window.__feng");
check(app.includes("BEIJING_FMT") && app.includes("timeZone: \"Asia/Shanghai\"") && app.includes("beijingNow") && app.includes("Intl.DateTimeFormat"), "almanac uses explicit Asia/Shanghai Intl formatter");
check(app.includes("window.Solar.fromYmd") && app.includes("getYearInGanZhi") && app.includes("getMonthInChinese") && app.includes("getDayInChinese"), "lunar conversion via vendored Solar API");
check(app.includes("function updateAlmanac") && app.includes("function initAlmanac") && app.includes("S.almanacTimer = window.setTimeout(schedule"), "almanac live tick loop");
check(app.includes("querySelector(\".sitefoot\")") && app.includes("foot.getBoundingClientRect().bottom + window.scrollY"), "windfield height uses footer bottom");
check(app.includes("window.setTimeout(buildWindfield, 460)"), "windfield rebuilds after resize settle");
check(!/wheel/.test(app) && !/preventDefault/.test(app) && !/touchmove/.test(app), "native scroll not hijacked");
check(!/applyCamera|buildBoundaries|particleFlight|data-scene/.test(app), "v4 camera/particle world removed");
check(app.includes("function initVideo(") === false && /S\.video\b/.test(app) === false, "old single-video code gone");

/* ------------------------- fonts & media --------------------------- */
for (const f of fontFiles) { const b = await readBytes("assets/fonts/" + f); check(b.subarray(0, 4).toString("ascii") === "wOF2", "woff2 signature: " + f); }
for (const f of ["BodoniModa-OFL.txt", "SourceSerif4-OFL.txt", "NotoSerifSC-OFL.txt", "IBMPlexMono-OFL.txt"]) { const t = await read("assets/fonts/" + f); check(t.length > 1000 && /SIL Open Font License/i.test(t), "OFL license text: " + f); }
const usedNonAscii = new Set((cleanHtml + app).match(/[^\x00-\x7F]/g) || []);
const missingSubset = [...usedNonAscii].filter((ch) => !subsetChars.includes(ch));
check(missingSubset.length === 0, "Noto subset covers every non-ASCII char used in HTML and app.js", missingSubset);
check(subsetChars.length === 256 && (await statOf("assets/fonts/noto-serif-sc-400.woff2")).size === 76232, "Noto subset is 256 chars / 76,232 B");
for (const ch of "救赎《》·从身边开始让优秀发生由个体连接影响走向世界岁末手记农历星期甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥正二三四五六七八九十冬腊初廿卅闰") check(subsetChars.includes(ch), "substring includes " + ch);
const lunarBytes = await readBytes("assets/vendor/lunar-javascript/lunar.js");
check(lunarSrc.startsWith("/*! lunar-javascript v1.8.2 */") && lunarBytes.length === 437624, "vendored lunar.js is v1.8.2 (437,624 B)");
check(/MIT License/i.test(vendorLicense) && vendorLicense.includes("6tail"), "lunar-javascript MIT license text present");
check(vendorSource.includes("1,793") || vendorSource.includes("1793"), "lunar source note records GitHub stars");
const mp4 = await readBytes("assets/nailong.mp4"), wmp4 = await readBytes("assets/nailong-2.mp4");
check(mp4.length === 10001757 && mp4.subarray(4, 8).toString("ascii") === "ftyp", "nailong.mp4 unchanged (10,001,757 B)");
check(wmp4.length === 2011093 && wmp4.subarray(4, 8).toString("ascii") === "ftyp", "nailong-2.mp4 is the 2,011,093 B silent transcode");
check(!wmp4.includes(Buffer.from("mp4a")), "nailong-2.mp4 carries no AAC track");
const pj = await readBytes("assets/nailong-poster.jpg"), wj = await readBytes("assets/nailong-2-poster.jpg");
check(pj.length === 66786 && pj[0] === 0xff && pj[1] === 0xd8, "nailong poster JPEG");
check(wj.length === 54540 && wj[0] === 0xff && wj[1] === 0xd8, "nailong-2 poster JPEG (54,540 B)");
const grain = await readBytes("assets/grain.png"); check(grain.subarray(1, 4).toString("ascii") === "PNG", "grain.png PNG");
const fav = await read("assets/favicon.svg"); check(fav.includes("<svg") && fav.includes("#e2dedb") && fav.includes("#c03f13") && !fav.includes("#08090b"), "favicon parchment palette");

/* ------------------------- package / README ------------------------ */
check(pkg.version === "5.2.0", "package version 5.2.0");
check(/v5\.2|5\.2/.test(pkg.description || ""), "package description reflects v5.2");
check(pkg.scripts && pkg.scripts.check === "node qa/check.mjs" && pkg.scripts.start === "node server.mjs", "npm start / check wired");
const readmeTerms = ["v5.2", "只有一枚", "安全区", "农历", "6tail/lunar-javascript", "1,793 stars", "To empower friends around me", "从身边开始，让优秀发生；由个体连接，让影响走向世界。", "奶龙的救赎", "奶龙", "NETWORK MEME", "nailong-2", "960×720", "520", "4:3", "靠左", "Long-2.mp4", "2,011,093", "进视口自动播", "离视口自动暂停", "没有手动暂停", "666", "113", "256 字", "76,232", "12 个视口", "13 张", "prefers-reduced-motion", "intro=0", "npm run check", "4173", "Bodoni Moda", "Source Serif 4", "Noto Serif SC", "IBM Plex Mono", "DESIGN.md", "Asia/Shanghai", "scrollbar"];
for (const t of readmeTerms) check(readme.includes(t), "README covers " + t);
check(!readme.includes("一个人") && !readme.includes("四季，一个人") && !readme.includes("✳"), "README avoids removed phrase / star");
check(!/UnifrakturCook|七屏版本|01 \/ 07/.test(readme), "README has no v2/v3 claims");
check(readme.includes("npm run check") && readme.includes("http://127.0.0.1:4173/"), "README run links");

/* ------------------------- browser QA report ----------------------- */
check(!!report, "final-report.json is valid JSON");
if (report) {
  check(report.version === "5.2.0" && report.summary && report.summary.passed === true, "report version and passed flag");
  check(!Number.isNaN(Date.parse(report.generatedAt || "")), "report timestamp valid");
  const sm = report.summary || {};
  check(sm.viewports === 12 && sm.sectionsPerViewport === 5 && sm.viewportChecks === 12 && sm.viewportIssues === 0, "summary: 12 viewports, 5 sections, 0 issues");
  check(sm.chars === 666 && sm.charsWrapped === 666 && sm.textOverflowChars === 0 && sm.keyBlockOverlaps === 0, "summary: 666 chars, no overflow, no key overlaps");
  check(sm.revealBlocks === 16 && sm.windPathsAt1440 === 8 && Array.isArray(sm.windPathsRange) && sm.windPathsRange[0] === 7 && sm.windPathsRange[1] === 9, "summary: 16 reveals, wind paths 7–9 (8 at 1440)");
  check(sm.screenshots === 13 && Array.isArray(sm.errors) && sm.errors.length === 0 && sm.words === 113 && sm.wordBreaks === 0, "summary: 13 shots, 0 errors, 113 words / 0 breaks");
  const expectedVps = ["1920x1080", "1440x900", "1366x768", "1280x720", "1024x768", "844x390", "740x360", "768x1024", "430x932", "390x844", "375x667", "320x568"];
  check(Object.keys(report.viewports || {}).sort().join("|") === expectedVps.slice().sort().join("|"), "report has exactly the 12 viewports");
  for (const vp of expectedVps) {
    const v = (report.viewports || {})[vp];
    check(!!v, "report viewport present: " + vp);
    if (!v) continue;
    check(v.pass === true, "report viewport pass: " + vp);
    check(v.clientWidth === v.scrollWidth, "no horizontal scroll: " + vp);
    check(Array.isArray(v.overflowChars) && v.overflowChars.length === 0, "0 clipped chars: " + vp);
    check(v.maxKeyBlockOverlap === 0 && Object.values(v.keyBlockOverlaps || {}).length === 14 && Object.values(v.keyBlockOverlaps || {}).every((x) => x === 0), "14 key block overlaps zero: " + vp);
    check(v.chars === 666 && v.wordWrapsIntact === true, "666 characters, words intact: " + vp);
    check(v.sections && Object.keys(v.sections).length === 5 && Object.values(v.sections).every((s) => s.h > 0), "5 non-empty sections: " + vp);
    check(v.headings && v.headings.length === 5 && v.headings.every((h) => h.w > 0), "5 measurable headings: " + vp);
    check(v.reveals && v.reveals.total === 16 && v.reveals.shown === 16, "16 reveals shown: " + vp);
    check(v.windPaths >= 7 && v.windPaths <= 9 && typeof v.windViewBox === "string", "windfield present: " + vp);
    check(v.errors && v.errors.length === 0, "no page errors: " + vp);
    check(v.winterEnLines >= 3 && v.winterEnLines <= 6 && v.winterZhLines >= 1 && v.winterZhLines <= 2, "quote line counts reasonable: " + vp);
    check(v.winterFrame && v.winterFrame.width <= 520 && v.winterFrame.height > 0 && v.winterFrame.x < v.clientWidth * 0.25, "winter figure small + left: " + vp);
  }
  const v1440 = (report.viewports || {})["1440x900"] || {};
  check(v1440.winterFrame && v1440.winterFrame.x === 59 && v1440.winterFrame.width === 520 && v1440.winterFrame.height === 390 && v1440.winterEnLines === 3 && v1440.winterZhLines === 1, "1440 quote 3/1 lines + 520×390 figure at x=59");
  const v390 = (report.viewports || {})["390x844"] || {};
  check(v390.winterFrame && v390.winterFrame.width === 334 && v390.winterFrame.height === 251, "390 figure 334×251");
  check(report.checks && Object.values(report.checks).length >= 40 && Object.values(report.checks).every((b) => b === true), "all report check flags true (" + Object.values(report.checks || {}).length + ")");
  check(report.fontsCheck && report.fontsCheck.status === "loaded" && report.fontsCheck.faces === 7 && report.fontsCheck.allTrue === true && report.fontsCheck.checks.length === 8, "fonts loaded evidence: 7 faces, 8 checks");
  const q = report.quote || {};
  check(q.en === EN && q.zh === ZH, "report quote copy exact");
  check(q.enTypography && q.enTypography.fontSize === "48px" && q.enTypography.textWrap === "balance", "quote English type: 48px balance");
  check(q.zhTypography && q.zhTypography.fontSize === "24.768px" && parseFloat(q.zhTypography.fontSize) < parseFloat(q.enTypography.fontSize), "quote Chinese type is smaller: 24.768px");
  check(q.enLinesAt1440 === 3 && q.zhLinesAt1440 === 1, "1440 quote is 3 English lines + 1 Chinese line");
  check(Array.isArray(q.orangeUnderlineWords) && q.orangeUnderlineWords.join(",") === "优秀,影响", "Chinese underline words recorded");
  const al = report.almanac || {};
  check(al.timeZone === "Asia/Shanghai" && al.utcOffset === "+08:00" && al.dateKey === "2026-12-28" && al.weekday === "星期一" && al.lunarText === "丙午年 · 冬月二十", "almanac date/lunar evidence");
  check(al.source && al.source.project === "6tail/lunar-javascript" && al.source.version === "v1.8.2" && al.source.stars === 1793 && al.source.license === "MIT", "almanac library provenance (1793 stars, MIT)");
  check(al.timezoneCheck && al.timezoneCheck.browserZone === "America/Los_Angeles" && al.timezoneCheck.shownDate === "2026.12.28" && al.timezoneCheck.shownLunar === "丙午年 · 冬月二十" && al.timezoneCheck.pass === true && al.timezoneCheck.browserLocal.includes("Dec 27 2026"), "America/Los_Angeles browser still shows Beijing date/lunar");
  check(al.tickCheck && al.tickCheck.before !== al.tickCheck.after && al.tickCheck.pass === true, "almanac clock ticks");
  const it = report.interaction || {};
  check(it.inkHover && it.inkHover.samples && it.inkHover.samples.length === 5, "ink hover sampled across 5 scenes");
  if (it.inkHover && it.inkHover.samples) {
    check(it.inkHover.samples.map((x) => x.scene).sort().join(",") === "autumn,cover,spring,summer,winter", "ink hover scenes cover all five");
    check(it.inkHover.samples.every((x) => x.u === 1 && x.target === 1 && x.hiddenCount === 1 && x.afterLeaveHovered === null && x.afterLeaveHidden === 0 && x.afterLeaveStates === 0), "each ink hover: u=1, one hidden char, gathers cleanly");
    check(it.inkHover.samples.find((x) => x.scene === "autumn").index === 278 && it.inkHover.samples.find((x) => x.scene === "winter").index === 507, "new hover char indices: autumn 278, winter 507");
    check(it.inkHover.switch && it.inkHover.switch.mid.length === 2 && it.inkHover.switch.settled.length === 1 && it.inkHover.switch.settled[0].text === "观", "ink hover switches chars and settles");
    check(it.inkHover.leave && it.inkHover.leave.states === 0 && it.inkHover.leave.hidden === 0, "ink hover leaves no residual states");
  }
  check(it.links && it.links.target.index === 589 && it.links.hover.hidden === 1 && it.links.hover.at.href === "https://github.com/Mint-tea04111" && it.links.clicked.href === "https://github.com/Mint-tea04111" && it.links.clicked.target === "_blank" && it.links.clicked.rel === "noopener noreferrer" && it.links.clicked.defaultPrevented === true, "link hover does not block clicks; new G index 589");
  check(it.touch && it.touch.afterTap.states[0].target === 1 && it.touch.afterTap.states[0].u >= 0.5 && it.touch.afterTap.hovered.text === "在" && it.touch.afterTimer.hovered === null && it.touch.afterGather.states.length === 0 && it.touch.afterGather.hidden === 0 && it.touch.touchScroll.to > it.touch.touchScroll.from, "touch tap scatter + auto-gather + touch scroll recorded");
  check(it.reveals && it.reveals.blocks === 16 && it.reveals.initialShown === 0 && it.reveals.afterScrollThrough === 16 && it.reveals.allShown === true, "all 16 reveal blocks show after scrolling");
  check(it.naturalScroll && it.naturalScroll.afterFirstWheel > it.naturalScroll.wheelFrom && it.naturalScroll.afterSecondWheel > it.naturalScroll.afterFirstWheel && it.naturalScroll.snaps === false, "natural wheel scroll, no snapping");
  check(it.reducedMotion && it.reducedMotion.reduceFeature === true && it.reducedMotion.introSkipped === true && it.reducedMotion.revealBlocks === 0 && it.reducedMotion.revealActive === false && it.reducedMotion.videosPaused === true && it.reducedMotion.inkHoverStates === 0, "reduced-motion behaviour recorded");
  check(it.wordWrap && it.wordWrap.wrappers === 113 && it.wordWrap.broken === 0, "113 word wrappers, 0 broken words");
  check(it.resize && it.resize.viewports === 12 && it.resize.errors === 0, "12 resizes without errors");
  const vs = it.videos || {};
  check(vs.initial && vs.initial.length === 2 && vs.initial.every((v) => v.paused === true && v.muted === true), "both videos initially paused + muted");
  check(vs.summer && vs.summer[0].paused === false && vs.summer[0].inView === true && vs.summer[0].muted === true && vs.summer[0].duration > 23 && vs.summer[0].currentTime > 0.3 && vs.summer[1].paused === true, "summer: first video auto-plays muted; second paused");
  check(vs.autumn && vs.autumn[0].paused === true && vs.autumn[0].inView === false && vs.autumn[1].paused === true, "leaving summer pauses first video");
  check(vs.winter && vs.winter[1].paused === false && vs.winter[1].inView === true && vs.winter[1].muted === true && vs.winter[1].duration > 22 && vs.winter[1].duration < 23 && vs.winter[1].currentTime > 0.3 && vs.winter[0].paused === true, "winter: second video auto-plays muted; first stays paused");
  check(vs.topAgain && vs.topAgain.every((v) => v.paused === true && v.inView === false), "scroll back top pauses both videos");
  check(vs.controls && vs.controls.buttons === 0 && vs.controls.ariaControls === 0 && vs.controls.controls.join(",") === "false,false" && vs.controls.autoplayAttr.join(",") === "false,false" && vs.controls.mutedDefault.join(",") === "true,true", "no pause/controls/autoplay attr; both defaultMuted");
  const intro = report.intro || {};
  check(intro.normal && intro.normal.activeAtReady === true && intro.normal.done === true && intro.normal.skipped === false && intro.normal.elapsedMs === 2260, "intro plays normally (2260ms)");
  check(intro.normal.mid && intro.normal.mid.children === 1 && intro.normal.mid.text === "風" && intro.normal.wheelDuringIntro.join(",") === "0,0", "intro has one glyph and locks scroll");
  check(intro.clickSkip && intro.clickSkip.leaving === true && intro.clickSkip.beforeElapsedMs < intro.clickSkip.doneElapsedMs && intro.clickSkip.doneElapsedMs === 1024 && intro.clickSkip.done === true, "intro click-skip evidence");
  check(intro.keySkip && intro.keySkip.leavingObserved === true && intro.keySkip.doneElapsedMs === 1014, "intro keyboard skip evidence");
  check(intro.hashSkip && intro.hashSkip.skipped === true && intro.hashSkip.landedAt > 0, "hash deep link skips intro");
  check(intro.reduced && intro.reduced.skipped === true && intro.reduced.done === true, "reduced motion skips intro");
  check(intro.markup && intro.markup.children === 1 && intro.markup.text === "風" && intro.markup.hasMast === false && intro.markup.hasProgress === false && intro.markup.hasSeam === false && intro.markup.hasSkipCopy === false, "intro markup has only 風");
  check(intro.clipCheck && intro.clipCheck.pixelsIdentical === true && intro.clipCheck.diffBBox === null && intro.clipCheck.afterCenter[0] === 720 && Math.abs(intro.clipCheck.afterCenter[1] - 449.5) < 1 && intro.clipCheck.afterCenterBrightBBox[1] === 207 && intro.clipCheck.afterCenterBrightBBox[3] === 692, "intro clip test: pixel-identical without clip; centered bright ink");
  check(intro.geometry && intro.geometry.clipping === 0 && intro.geometry.rows.length === 7 && intro.geometry.rows.every((g) => g.bad === false), "intro geometry: 7 viewports, no clipping");
  check(intro.behavior && intro.behavior.clickAnywhereSkips === true && intro.behavior.keyAnySkips === true && intro.behavior.wheelDuringIntro.join(",") === "0,0", "intro skip + scroll lock behavior");
  check(it.intro && it.intro.clickAnywhereSkips === true && it.intro.keyAnySkips === true && it.intro.scrollLockedDuringIntro === true, "interaction intro skip evidence");
  check(report.screenshots && report.screenshots.length === 13, "report lists 13 screenshots");
  for (const s of shots) check(report.screenshots.includes("qa/screens/" + s), "report lists screenshot: " + s);
  check(report.screenshots.every((s) => s.startsWith("qa/screens/") && shots.includes(s.slice("qa/screens/".length))), "only v5.2 screenshots are listed");
  check(report.design && report.design.palette && report.design.palette.emberOrange === "#c03f13" && report.design.palette.parchment === "#e2dedb", "report design tokens");
}
if (failures.length) {
  console.error("FAIL " + failures.length + "/" + total);
  for (const f of failures) console.error(" - " + f);
  process.exitCode = 1;
} else {
  console.log("PASS " + total + " checks");
  console.log("v5.2 static + report checks OK");
}
