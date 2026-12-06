// Generates the logo SVG/PNGs (every size) and the banner PNGs into scripts/brand/out/.
// Run from this folder: `npm install`, then `npm run gen` (needs kule-fe's own node_modules
// for sharp and playwright, and Google Chrome installed). Then `npm run site` copies them into the app.
import fs from "node:fs";
import path from "node:path";

import opentype from "opentype.js";
import { chromium } from "playwright";
import sharp from "sharp";

const FE = path.resolve(import.meta.dirname, "../..");
const OUT = path.join(import.meta.dirname, "out");
const FONTS = FE + "/node_modules/geist/dist/fonts/geist-sans";
const C = {
  ink: "#171717",
  paper: "#ffffff",
  bgD: "#0a0a0a",
  primD: "#e5e5e5",
  fgD: "#fafafa",
  mutedFg: "#a1a1a1",
  upL: "#16a34a",
  upD: "#39b95f",
  downD: "#f54243",
  degD: "#f5be2b",
};

// ---------- the mark geometry (1024 grid) ----------
const BAR_H = 102,
  GAP = 42,
  RX = 30;
const WIDTHS = [128, 256, 384, 512]; // top -> bottom
const STACK_H = 4 * BAR_H + 3 * GAP; // 534
// Optical centre: halfway between bbox centre and area centroid (a pyramid looks low when bbox-centred).
const centroid =
  WIDTHS.reduce((a, w, i) => a + w * (i * (BAR_H + GAP) + BAR_H / 2), 0) / WIDTHS.reduce((a, w) => a + w, 0);
const TILE_TOP = Math.round(512 - STACK_H / 2 - (centroid - STACK_H / 2) / 3);

function bars(x0, y0, s, body, top) {
  return WIDTHS.map((w, i) => {
    const W = w * s,
      x = x0 - W / 2,
      y = y0 + i * (BAR_H + GAP) * s;
    return `<rect x="${r(x)}" y="${r(y)}" width="${r(W)}" height="${r(BAR_H * s)}" rx="${r(RX * s)}" fill="${i === 0 ? top : body}"/>`;
  }).join("");
}
const r = (n) => Math.round(n * 100) / 100;

function tileSvg(tile, body, top, size = 1024) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="232" fill="${tile}"/>${bars(512, TILE_TOP, 1, body, top)}</svg>`;
}
function bareSvg(body, top, size = 1024) {
  // square canvas, stack centred optically with the same rule, 12% padding
  const pad = 0.12 * 1024,
    s = (1024 - 2 * pad) / 512; // width-limited
  const h = STACK_H * s,
    y0 = 512 - (h / 2 + centroid * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">${bars(512, y0, s, body, top)}</svg>`;
}

// ---------- wordmark: Geist SemiBold, lower case, tracking -0.04em, green full stop ----------
const semibold = opentype.loadSync(FONTS + "/Geist-SemiBold.ttf");
function wordmark(fontSize, x, baseline) {
  const f = semibold,
    sc = fontSize / f.unitsPerEm,
    track = -0.04 * fontSize;
  const glyphs = f.stringToGlyphs("kule.");
  let pen = x,
    parts = [],
    inkMin = Infinity,
    inkMax = -Infinity;
  glyphs.forEach((g, i) => {
    const p = g.getPath(pen, baseline, fontSize);
    const bb = p.getBoundingBox();
    inkMin = Math.min(inkMin, bb.x1);
    inkMax = Math.max(inkMax, bb.x2);
    parts.push({ d: p.toPathData(2), dot: i === 4 });
    let adv = g.advanceWidth * sc + track;
    if (i < glyphs.length - 1) adv += f.getKerningValue(g, glyphs[i + 1]) * sc;
    pen += adv;
  });
  const l = f.charToGlyph("l").getBoundingBox();
  return { parts, inkMin, inkMax, ascL: l.y2 * sc };
}
function wordmarkPaths(wm, ink, dot) {
  return `<path d="${wm.parts
    .filter((p) => !p.dot)
    .map((p) => p.d)
    .join("")}" fill="${ink}"/><path d="${wm.parts.find((p) => p.dot).d}" fill="${dot}"/>`;
}

// Lockup: bare mark, bottom on baseline, top on the ascender of "l".
function lockupSvg(ink, top) {
  const fs_ = 400,
    base = 520;
  const probe = wordmark(fs_, 0, base);
  const markH = probe.ascL,
    s = markH / STACK_H,
    markW = 512 * s;
  const padX = 90,
    gap = 0.3 * markH;
  const markCx = padX + markW / 2;
  const textX = padX + markW + gap - probe.inkMin; // align ink of "k"
  const wm = wordmark(fs_, textX, base);
  const W = Math.ceil(wm.inkMax + padX),
    H = Math.ceil(base + 130);
  const y0 = base - markH;
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${bars(markCx, y0, s, ink, top)}${wordmarkPaths(wm, ink, top)}</svg>`,
    W,
    H,
  };
}

// ---------- banners ----------
const fontFace = `@font-face{font-family:G;src:url(file://${FONTS}/Geist-Regular.ttf);font-weight:400}
@font-face{font-family:G;src:url(file://${FONTS}/Geist-Medium.ttf);font-weight:500}`;

// Deterministic PRNG so renders are repeatable.
function rng(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}

/** The tower woven from daily uptime ticks; the base row runs off the left edge as history. */
function towerTicks({ cx, baseY, towerH, tick, pitch, seed }) {
  const rand = rng(seed);
  const s = towerH / STACK_H,
    rows = [];
  WIDTHS.forEach((w, i) => {
    const W = w * s,
      y = baseY - towerH + i * (BAR_H + GAP) * s,
      h = BAR_H * s;
    const n = Math.floor((W + (pitch - tick)) / pitch),
      used = n * pitch - (pitch - tick);
    const x0 = Math.round((cx - used / 2) * 2) / 2;
    for (let k = 0; k < n; k++) {
      let fill = i === 0 ? C.upD : C.primD;
      if (i === 2 && k === Math.floor(n * 0.62)) fill = C.degD;
      if (i === 3 && k === Math.floor(n * 0.27)) fill = C.downD;
      rows.push(
        `<rect x="${r(x0 + k * pitch)}" y="${r(y)}" width="${tick}" height="${r(h)}" rx="${r(tick * 0.3)}" fill="${fill}"/>`,
      );
    }
    if (i === 3) {
      // history: continue the base row leftwards past the frame, dimming with age
      let x = x0 - pitch;
      while (x > -pitch) {
        const age = Math.min(1, Math.max(0, (x0 - x) / x0)); // 0 near tower, 1 at left edge
        let op = 0.55 * Math.pow(1 - age, 1.6) + 0.07;
        let fill = C.primD;
        const roll = rand();
        if (roll < 0.012) {
          fill = C.downD;
          op = Math.max(op, 0.55);
        } else if (roll < 0.03) {
          fill = C.degD;
          op = Math.max(op, 0.45);
        }
        rows.push(
          `<rect x="${r(x)}" y="${r(y)}" width="${tick}" height="${r(h)}" rx="${r(tick * 0.3)}" fill="${fill}" opacity="${r(op)}"/>`,
        );
        x -= pitch;
      }
    }
  });
  return rows.join("");
}

function bannerHtml({ W, H, tower, text }) {
  const wm = wordmark(text.wmSize, 0, 0);
  const wmW = wm.inkMax - wm.inkMin;
  const ascent = wm.ascL;
  const wmSvg = `<svg width="${r(wmW)}" height="${r(ascent + text.wmSize * 0.02)}" viewBox="${r(wm.inkMin)} ${r(-ascent)} ${r(wmW)} ${r(ascent + text.wmSize * 0.02)}" style="display:block;overflow:visible">${wordmarkPaths(wm, C.fgD, C.upD)}</svg>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fontFace}
html,body{margin:0;width:${W}px;height:${H}px;background:${C.bgD};overflow:hidden}
.stage{position:relative;width:${W}px;height:${H}px}
.grain{position:absolute;inset:0;opacity:.09;mix-blend-mode:screen;pointer-events:none}
.art{position:absolute;inset:0}
.copy{position:absolute;left:${text.x}px;top:${text.y}px}
.tag{margin-top:${text.tagGap}px;font:400 ${text.tagSize}px/1.25 G;color:${C.mutedFg};letter-spacing:-0.012em;max-width:${text.tagMax}px}
</style></head><body><div class="stage">
<svg class="grain" width="${W}" height="${H}"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>
<svg class="art" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${towerTicks(tower)}</svg>
<div class="copy">${wmSvg}<div class="tag">${text.tag}</div></div>
</div></body></html>`;
}

const TAG_HERO = "Know it’s down before your customers do.";
const TAG_FOOT = "Uptime checks, alerts and status pages for teams that ship.";

const BANNERS = [
  // X header 1500x500 rendered at 2x. Avatar sits lower-left; mobile trims top/bottom.
  {
    name: "banner-x-1500x500@2x",
    W: 1500,
    H: 500,
    dpr: 2,
    tower: { cx: 1210, baseY: 392, towerH: 290, tick: 3.5, pitch: 5.5, seed: 7 },
    text: { x: 300, y: 150, wmSize: 118, tagSize: 27, tagGap: 26, tagMax: 620, tag: TAG_HERO },
  },
  {
    name: "og-1200x630",
    W: 1200,
    H: 630,
    dpr: 1,
    tower: { cx: 948, baseY: 478, towerH: 330, tick: 4, pitch: 6, seed: 11 },
    text: { x: 88, y: 168, wmSize: 150, tagSize: 38, tagGap: 30, tagMax: 560, tag: TAG_HERO },
  },
  { name: "og-1200x630@2x", W: 1200, H: 630, dpr: 2, same: "og-1200x630" },
  {
    name: "github-1280x640",
    W: 1280,
    H: 640,
    dpr: 2,
    tower: { cx: 1010, baseY: 486, towerH: 336, tick: 4, pitch: 6, seed: 3 },
    text: { x: 96, y: 176, wmSize: 150, tagSize: 34, tagGap: 30, tagMax: 600, tag: TAG_FOOT },
  },
];

(async () => {
  fs.mkdirSync(OUT + "/logo/png", { recursive: true });
  fs.mkdirSync(OUT + "/banner", { recursive: true });
  fs.mkdirSync(OUT + "/html", { recursive: true });

  const logos = {
    "mark-tile-dark-on-light": tileSvg(C.ink, C.paper, C.upL), // site light theme / favicon
    "mark-tile-light-on-dark": tileSvg(C.primD, C.ink, C.upL), // site dark theme
    "mark-ink": bareSvg(C.ink, C.upL),
    "mark-white": bareSvg(C.fgD, C.upD),
  };
  const lockInk = lockupSvg(C.ink, C.upL),
    lockWhite = lockupSvg(C.fgD, C.upD);
  logos["lockup-ink"] = lockInk.svg;
  logos["lockup-white"] = lockWhite.svg;

  for (const [n, svg] of Object.entries(logos)) {
    fs.writeFileSync(`${OUT}/logo/${n}.svg`, svg);
    const isMark = n.startsWith("mark");
    const sizes = isMark ? [512, 1024, 2048, 4096] : [1200, 2400, 4800];
    for (const w of sizes) {
      const vbW = isMark ? 1024 : lockInk.W;
      await sharp(Buffer.from(svg), { density: 72 * (w / vbW) * 1.0001 })
        .resize({ width: w })
        .png()
        .toFile(`${OUT}/logo/png/${n}-${w}.png`);
    }
  }

  const browser = await chromium.launch({ channel: "chrome" });
  for (const b of BANNERS) {
    const src = b.same ? BANNERS.find((x) => x.name === b.same) : b;
    const page = await browser.newPage({ viewport: { width: src.W, height: src.H }, deviceScaleFactor: b.dpr });
    const file = path.join(OUT, "html", `${b.name}.html`);
    fs.writeFileSync(file, bannerHtml(src));
    await page.goto("file://" + file);
    await page.evaluate(() => document.fonts.ready);
    const ok = await page.evaluate(() => document.fonts.check("400 20px G"));
    if (!ok) throw new Error("Geist not loaded");
    await page.screenshot({ path: `${OUT}/banner/${b.name}.png` });
    await page.close();
  }
  await browser.close();
  console.log("TILE_TOP", TILE_TOP, "centroid", centroid, "lockup", lockInk.W, lockInk.H);
})();
