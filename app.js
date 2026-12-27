"use strict";

/* 風 / OFF THE HOOK — v5. Warm paper, ink, rules. No clocks, no decks. */

const root = document.documentElement;
const paper = document.getElementById("paper");
const windfield = document.getElementById("windfield");
const inkfx = document.getElementById("inkfx");
const inkctx = inkfx.getContext("2d");
const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const TAU = Math.PI * 2;
const SECTION_IDS = ["cover", "spring", "summer", "autumn", "winter"];

const S = {
  ready: false, reducedMotion: reduceQuery.matches, chars: [],
  hovered: null, inkStates: new Map(), inkLoopOn: false, inkRaf: 0, inkLast: 0, dpr: 1,
  touch: null, tapTimer: 0,
  video: null, videoToggle: null, videoInView: false, userPaused: false,
  revealEls: [], revealIO: null,
  metrics: { inkScatters: 0, maxScatter: 0 }
};

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function mix(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(u) { return 1 - Math.pow(1 - u, 3); }
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* -------------------------------------------------------------------------- */
/*  EVERY VISIBLE CHARACTER BECOMES A .ch FOR THE INK-DUST RESPONSE            */
/* -------------------------------------------------------------------------- */
function wrapChars(scope) {
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (!node.nodeValue) continue;
    const parent = node.parentElement;
    if (!parent) continue;
    if (parent.closest("script,style,noscript,svg,video,canvas,.sr-only,.windmark")) continue;
    if (!node.nodeValue.trim()) continue;
    const frag = document.createDocumentFragment();
    for (const ch of Array.from(node.nodeValue)) {
      if (!ch.trim()) { frag.appendChild(document.createTextNode(ch)); continue; }
      const sp = document.createElement("span");
      sp.className = "ch";
      sp.textContent = ch;
      frag.appendChild(sp);
    }
    node.parentNode.replaceChild(frag, node);
  }
}

/* -------------------------------------------------------------------------- */
/*  INK DUST — lazy glyph sampling; only the character under the cursor moves */
/* -------------------------------------------------------------------------- */
function sampleInk(el) {
  const cs = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const fs = parseFloat(cs.fontSize) || 16;
  const tile = Math.ceil(Math.max(rect.width, rect.height, fs) * 1.42) + 8;
  const c = document.createElement("canvas"); c.width = tile; c.height = tile;
  const tx = c.getContext("2d", { willReadFrequently: true });
  tx.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
  tx.textAlign = "center"; tx.textBaseline = "middle"; tx.fillStyle = "#fff";
  tx.fillText(el.textContent || "", tile / 2, tile / 2);
  const data = tx.getImageData(0, 0, tile, tile).data;
  const step = Math.max(1.9, fs * 0.055);
  const r = Math.max(0.75, Math.min(1.8, fs * 0.011));
  const points = [];
  for (let py = step * 0.5; py < tile; py += step) {
    for (let px = step * 0.5; px < tile; px += step) {
      if (data[((Math.floor(py)) * tile + Math.floor(px)) * 4 + 3] > 56) {
        points.push({ x: px - tile / 2, y: py - tile / 2, r: r });
      }
    }
  }
  if (!points.length) points.push({ x: 0, y: 0, r: r });
  const id = Number(el.dataset.chIndex) || 0;
  const rng = mulberry32(0x5eed + id * 2654435761);
  const scatter = points.map(function (p) {
    const a = Math.atan2(p.y, p.x) + (rng() - 0.5) * 1.65 + (rng() < 0.5 ? -0.22 : 0.22);
    const reach = fs * (0.23 + rng() * 1.02);
    return { x: p.x, y: p.y, sx: p.x + Math.cos(a) * reach, sy: p.y + Math.sin(a) * reach, r: p.r };
  });
  return { points: scatter, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2, color: cs.color, fs: fs };
}

function ensureInkState(el) {
  let st = S.inkStates.get(el);
  if (st) return st;
  const sampled = sampleInk(el);
  st = { el: el, u: 0, target: 0, points: sampled.points, cx: sampled.cx, cy: sampled.cy, color: sampled.color };
  S.inkStates.set(el, st);
  S.metrics.inkScatters += 1;
  S.metrics.maxScatter = Math.max(S.metrics.maxScatter, sampled.points.length);
  return st;
}

function ensureInkLoop() {
  if (S.inkLoopOn) return;
  S.inkLoopOn = true; S.inkLast = 0;
  S.inkRaf = window.requestAnimationFrame(inkTick);
}
function setHoverChar(el) {
  if (S.reducedMotion) return;
  el = el && el.closest ? el.closest(".ch") : null;
  if (el === S.hovered) {
    if (el) { ensureInkState(el).target = 1; ensureInkLoop(); }
    return;
  }
  for (const st of S.inkStates.values()) st.target = 0;
  S.hovered = el || null;
  if (el) ensureInkState(el).target = 1;
  if (S.inkStates.size) ensureInkLoop();
}
function clearInkHover() {
  window.clearTimeout(S.tapTimer);
  for (const st of S.inkStates.values()) { st.el.style.opacity = ""; }
  S.inkStates.clear();
  S.hovered = null;
  if (inkfx.width) { inkctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); inkctx.clearRect(0, 0, inkfx.width / S.dpr, inkfx.height / S.dpr); }
}
function inkTick(now) {
  const dt = S.inkLast > 0 ? Math.min(0.05, Math.max(0, (now - S.inkLast) / 1000)) : 0;
  S.inkLast = now;
  let moving = false;
  const up = dt / 0.54, down = dt / 0.7;
  for (const [el, st] of Array.from(S.inkStates)) {
    if (st.u < st.target) st.u = Math.min(st.target, st.u + up);
    else if (st.u > st.target) st.u = Math.max(st.target, st.u - down);
    if (st.u > 0.0005) el.style.opacity = "0"; else el.style.opacity = "";
    if (st.u !== st.target) moving = true;
    if (st.u === 0 && st.target === 0) S.inkStates.delete(el);
  }
  drawInk();
  if (moving) {
    S.inkRaf = window.requestAnimationFrame(inkTick);
  } else {
    S.inkLoopOn = false; S.inkRaf = 0; S.inkLast = 0;
  }
}
function drawInk() {
  inkctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  inkctx.clearRect(0, 0, inkfx.width / S.dpr, inkfx.height / S.dpr);
  if (!S.inkStates.size) return;
  inkctx.save();
  for (const st of S.inkStates.values()) {
    if (st.u <= 0.001) continue;
    const e = easeOutCubic(st.u);
    inkctx.fillStyle = st.color; inkctx.globalAlpha = 0.94;
    inkctx.beginPath();
    for (const p of st.points) {
      const x = st.cx + mix(p.x, p.sx, e), y = st.cy + mix(p.y, p.sy, e);
      inkctx.moveTo(x + p.r, y); inkctx.arc(x, y, p.r, 0, TAU);
    }
    inkctx.fill();
  }
  inkctx.restore();
}
function resizeInkCanvas() {
  S.dpr = Math.min(2, window.devicePixelRatio || 1);
  inkfx.width = Math.max(1, Math.round(window.innerWidth * S.dpr));
  inkfx.height = Math.max(1, Math.round(window.innerHeight * S.dpr));
  drawInk();
}

window.addEventListener("pointermove", function (e) {
  if (e.pointerType === "touch" || S.reducedMotion) return;
  const t = e.target;
  const el = t instanceof Element ? t.closest(".ch") : null;
  setHoverChar(el);
}, { passive: true });
window.addEventListener("pointerdown", function (e) {
  if (e.pointerType !== "touch") return;
  clearInkHover();
  S.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
}, { passive: true });
window.addEventListener("pointerup", function (e) {
  if (e.pointerType !== "touch" || !S.touch || S.touch.id !== e.pointerId) return;
  const t = S.touch; S.touch = null;
  if (S.reducedMotion) return;
  if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12 && performance.now() - t.t < 800) {
    const at = document.elementFromPoint(e.clientX, e.clientY);
    const el = at && at.closest ? at.closest(".ch") : null;
    if (el) {
      setHoverChar(el);
      window.clearTimeout(S.tapTimer);
      S.tapTimer = window.setTimeout(function () { if (S.hovered === el) setHoverChar(null); }, 1400);
    }
  }
}, { passive: true });
window.addEventListener("pointercancel", function (e) { if (e.pointerType === "touch") S.touch = null; }, { passive: true });
document.documentElement.addEventListener("mouseleave", function () { setHoverChar(null); });
window.addEventListener("blur", function () { setHoverChar(null); }, { passive: true });
window.addEventListener("scroll", function () { clearInkHover(); }, { passive: true });

/* -------------------------------------------------------------------------- */
/*  WIND FIELD — thin ink isobars across the entire long sheet                  */
/* -------------------------------------------------------------------------- */
function smoothPath(points) {
  if (points.length < 2) return "";
  let d = "M" + points[0][0].toFixed(1) + "," + points[0][1].toFixed(1);
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += " C" + c1x.toFixed(1) + "," + c1y.toFixed(1) + " " + c2x.toFixed(1) + "," + c2y.toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
  }
  return d;
}
function buildWindfield() {
  const vw = window.innerWidth;
  const h = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  windfield.setAttribute("viewBox", "0 0 " + vw + " " + h);
  windfield.style.width = vw + "px"; windfield.style.height = h + "px";
  const rows = Math.max(4, Math.round(h / 700));
  let out = "";
  for (let r = 0; r < rows; r++) {
    const base = h * (0.055 + 0.89 * (r + 0.5) / rows);
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const x = vw * k / 8;
      const y = base + Math.sin(k * 0.89 + r * 1.17) * h * 0.023 + Math.sin(k * 2.1 + r * 0.67) * h * 0.007;
      pts.push([x, y]);
    }
    out += "<path class=\"flow" + (r % 3 === 1 ? " flow--soft" : "") + "\" d=\"" + smoothPath(pts) + "\"></path>";
  }
  const gust = [[-0.04 * vw, 0.17 * h], [0.26 * vw, 0.25 * h], [0.57 * vw, 0.39 * h], [0.31 * vw, 0.55 * h], [0.60 * vw, 0.73 * h], [0.99 * vw, 0.91 * h]];
  out += "<path class=\"gust\" d=\"" + smoothPath(gust) + "\"></path>";
  windfield.innerHTML = out;
}

/* -------------------------------------------------------------------------- */
/*  SCROLL REVEALS — quiet paper settling for below-fold blocks                 */
/* -------------------------------------------------------------------------- */
function initReveals() {
  if (S.reducedMotion || !("IntersectionObserver" in window)) return;
  const sels = ".story__head,.spring__main,.story__foot,.summer__band,.motion,.summer__side,.autumn__title,.nights,.winter__main,.contacts";
  S.revealEls = Array.from(paper.querySelectorAll(sels));
  S.revealEls.forEach(function (el, i) {
    el.setAttribute("data-reveal", "");
    el.style.setProperty("--reveal-delay", ((i % 3) * 65) + "ms");
  });
  root.classList.add("has-reveal");
  S.revealIO = new IntersectionObserver(function (entries) {
    for (const en of entries) {
      if (en.isIntersecting) { en.target.classList.add("is-in"); S.revealIO.unobserve(en.target); }
    }
  }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
  for (const el of S.revealEls) {
    if (el.getBoundingClientRect().top < window.innerHeight * 0.93) el.classList.add("is-in");
    else S.revealIO.observe(el);
  }
}

/* -------------------------------------------------------------------------- */
/*  THE MOVING PLATE — 奶龙, a 23-second silent loop                            */
/* -------------------------------------------------------------------------- */
function syncVideoButton() {
  if (!S.video || !S.videoToggle) return;
  const playing = !S.video.paused && !S.video.ended;
  const label = playing ? "暂停动态图版" : "播放动态图版";
  const chs = S.videoToggle.querySelectorAll(".ch");
  if (chs.length === 6) { chs[0].textContent = label.charAt(0); chs[1].textContent = label.charAt(1); }
  else S.videoToggle.textContent = label;
  S.videoToggle.setAttribute("aria-pressed", playing ? "true" : "false");
}
function initVideo() {
  S.video = document.getElementById("nailong");
  S.videoToggle = document.getElementById("video-toggle");
  if (!S.video || !S.videoToggle) return;
  S.video.muted = true;
  S.video.addEventListener("play", syncVideoButton);
  S.video.addEventListener("pause", syncVideoButton);
  S.video.addEventListener("ended", syncVideoButton);
  S.video.addEventListener("loadedmetadata", syncVideoButton);
  S.videoToggle.addEventListener("click", function () {
    if (S.video.paused) { S.userPaused = false; S.video.play().catch(syncVideoButton); }
    else { S.userPaused = true; S.video.pause(); }
  });
  if (!S.reducedMotion && "IntersectionObserver" in window) {
    const vio = new IntersectionObserver(function (entries) {
      const vis = entries.some(function (en) { return en.isIntersecting; });
      S.videoInView = vis;
      if (vis && !S.userPaused) S.video.play().catch(function () {});
      else if (!vis) S.video.pause();
    }, { threshold: 0.32 });
    vio.observe(S.video);
  }
  syncVideoButton();
}

/* -------------------------------------------------------------------------- */
/*  QA SURFACE                                                                */
/* -------------------------------------------------------------------------- */
function sectionInfo() {
  return SECTION_IDS.map(function (id) {
    const el = document.getElementById(id);
    const r = el.getBoundingClientRect();
    return { id: id, top: Math.round(r.top + window.scrollY), bottom: Math.round(r.bottom + window.scrollY), height: Math.round(r.height) };
  });
}
function getState() {
  const vid = S.video;
  return {
    ready: S.ready, reducedMotion: S.reducedMotion, scrollY: window.scrollY, viewport: { vw: window.innerWidth, vh: window.innerHeight, dpr: window.devicePixelRatio || 1 },
    doc: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight },
    sections: sectionInfo(), chars: S.chars.length, wrappedChars: paper.querySelectorAll(".ch").length, charsConnected: S.chars.filter(function (el) { return el.isConnected; }).length, charsDetached: S.chars.filter(function (el) { return !el.isConnected; }).map(function (el) { return el.textContent; }).join(""),
    hovered: S.hovered ? { index: Number(S.hovered.dataset.chIndex), text: S.hovered.textContent } : null,
    inkStates: Array.from(S.inkStates.values()).map(function (s) { return { text: s.el.textContent, index: Number(s.el.dataset.chIndex), u: Math.round(s.u * 1000) / 1000, target: s.target }; }),
    video: vid ? { paused: vid.paused, currentTime: vid.currentTime, readyState: vid.readyState, duration: vid.duration || 0, inView: S.videoInView, userPaused: S.userPaused, toggle: S.videoToggle ? S.videoToggle.textContent : null } : null,
    windPaths: windfield.querySelectorAll("path").length,
    reveals: { total: S.revealEls.length, shown: paper.querySelectorAll("[data-reveal].is-in").length, active: root.classList.contains("has-reveal") },
    fonts: { status: document.fonts.status, display: document.fonts.check("500 100px \"Bodoni Moda\""), serif: document.fonts.check("400 20px \"Source Serif 4\""), zh: document.fonts.check("600 20px \"Noto Serif SC\""), mono: document.fonts.check("400 12px \"IBM Plex Mono\"") },
    metrics: { inkScatters: S.metrics.inkScatters, maxScatter: S.metrics.maxScatter }, errors: (window.__fengErrors || []).slice()
  };
}
function scrollToSection(nameOrIndex) {
  const id = typeof nameOrIndex === "number" ? SECTION_IDS[nameOrIndex] : nameOrIndex;
  const el = document.getElementById(id);
  if (!el) return false;
  const top = Math.round(el.getBoundingClientRect().top + window.scrollY);
  const prev = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, top);
  root.style.scrollBehavior = prev;
  return true;
}
function scrollToNext(direction) {
  const cur = SECTION_IDS.map(function (id) { return document.getElementById(id).getBoundingClientRect().top + window.scrollY; });
  const y = window.scrollY + window.innerHeight * 0.3;
  let i = 0; for (let k = 0; k < cur.length; k++) if (cur[k] <= y) i = k;
  const n = Math.max(0, Math.min(4, i + direction));
  scrollToSection(SECTION_IDS[n]);
}
window.__feng = {
  getState: getState,
  scrollToSection: scrollToSection,
  snapTo: scrollToSection,
  next: function () { scrollToNext(1); },
  prev: function () { scrollToNext(-1); },
  rebuildWind: buildWindfield
};

/* -------------------------------------------------------------------------- */
/*  BOOT                                                                      */
/* -------------------------------------------------------------------------- */
let windResizeTimer = 0;
window.addEventListener("resize", function () {
  window.clearTimeout(windResizeTimer);
  windResizeTimer = window.setTimeout(function () { clearInkHover(); resizeInkCanvas(); buildWindfield(); }, 120);
}, { passive: true });

reduceQuery.addEventListener("change", function (e) {
  S.reducedMotion = e.matches;
  if (S.reducedMotion) { clearInkHover(); root.classList.remove("has-reveal"); if (S.video) S.video.pause(); syncVideoButton(); }
});

async function boot() {
  try {
    const zhSample = paper.textContent || "風四季";
    const fonts = [
      document.fonts.load("400 120px \"Bodoni Moda\"", "Youngyang 23 30% 23:30 GitHub X WeChat"),
      document.fonts.load("italic 400 120px \"Bodoni Moda\"", "yang Gay bitch"),
      document.fonts.load("500 120px \"Bodoni Moda\"", "Young 23 30%"),
      document.fonts.load("400 30px \"Source Serif 4\"", "Four seasons, one wind. A PERSONAL BROADSHEET."),
      document.fonts.load("italic 400 30px \"Source Serif 4\"", "Four seasons, one wind."),
      document.fonts.load("500 30px \"Noto Serif SC\"", zhSample),
      document.fonts.load("600 30px \"Noto Serif SC\"", zhSample),
      document.fonts.load("700 30px \"Noto Serif SC\"", zhSample),
      document.fonts.load("800 30px \"Noto Serif SC\"", zhSample),
      document.fonts.load("900 100px \"Noto Serif SC\"", zhSample),
      document.fonts.load("400 20px \"IBM Plex Mono\"", "A PERSONAL BROADSHEET YOUNGYANG 23"),
      document.fonts.load("500 20px \"IBM Plex Mono\"", "OFF THE HOOK")
    ].map(function (p) { return p.catch(function () { return null; }); });
    await Promise.all(fonts);
    await document.fonts.ready.catch(function () {});
    const img = document.getElementById("portrait");
    if (img && img.decode) await Promise.race([img.decode().catch(function () {}), new Promise(function (r) { window.setTimeout(r, 1800); })]);
    wrapChars(paper);
    S.chars = Array.from(paper.querySelectorAll(".ch"));
    S.chars.forEach(function (el, i) { el.dataset.chIndex = String(i); });
    S.ready = true;
    initReveals();
    initVideo();
    resizeInkCanvas();
    buildWindfield();
    root.classList.add("is-ready");
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(buildWindfield); }).catch(function () {});
  } catch (err) {
    console.error(err);
    if (window.__fengErrors) window.__fengErrors.push(String(err && err.stack ? err.stack : err));
    root.classList.add("is-ready");
  }
}
boot();
