// Writes the mark into the app: favicon, PWA and apple-touch icons, the marketing OG image,
// and the downloads on /brand (public/brand). Run `npm run gen` first: it reads scripts/brand/out/.
import fs from "node:fs";
import path from "node:path";

import sharp from "sharp";

const FE = path.resolve(import.meta.dirname, "../..");
const OUT = path.join(import.meta.dirname, "out");

// Same geometry as gen.mjs (1024 grid).
const BAR_H = 102,
  GAP = 42,
  RX = 30,
  TOP = 221;
const WIDTHS = [128, 256, 384, 512];
const INK = "#171717",
  WHITE = "#ffffff",
  UP = "#16a34a";

const bars = () =>
  WIDTHS.map(
    (w, i) =>
      `<rect x="${512 - w / 2}" y="${TOP + i * (BAR_H + GAP)}" width="${w}" height="${BAR_H}" rx="${RX}" fill="${i === 0 ? UP : WHITE}"/>`,
  ).join("");
// rounded tile for favicon / "any" icons; full bleed for iOS and maskable (the OS applies its own mask)
const tile = (rounded) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024"${rounded ? ' rx="232"' : ""} fill="${INK}"/>${bars()}</svg>`;

(async () => {
  fs.writeFileSync(`${FE}/src/app/icon.svg`, tile(true) + "\n");
  const png = (svg, size, file) =>
    sharp(Buffer.from(svg), { density: (72 * size) / 1024 })
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(`${FE}/public/icons/${file}`);
  await png(tile(true), 192, "kule-192.png");
  await png(tile(true), 512, "kule-512.png");
  await png(tile(false), 512, "kule-maskable-512.png");
  await png(tile(false), 180, "apple-touch-icon.png");

  const og = `${OUT}/banner/og-1200x630.png`;
  for (const n of ["opengraph-image", "twitter-image"]) {
    fs.copyFileSync(og, `${FE}/src/app/(marketing)/${n}.png`);
    fs.writeFileSync(`${FE}/src/app/(marketing)/${n}.alt.txt`, "kule. Know it’s down before your customers do.");
  }

  // The /brand downloads: every SVG, one PNG size each, and the three banners.
  const pub = `${FE}/public/brand`;
  fs.mkdirSync(pub, { recursive: true });
  for (const f of fs.readdirSync(`${OUT}/logo`).filter((f) => f.endsWith(".svg")))
    fs.copyFileSync(`${OUT}/logo/${f}`, `${pub}/${f}`);
  for (const n of ["mark-ink", "mark-white", "mark-tile-dark-on-light", "mark-tile-light-on-dark"])
    fs.copyFileSync(`${OUT}/logo/png/${n}-2048.png`, `${pub}/${n}.png`);
  for (const n of ["lockup-ink", "lockup-white"]) fs.copyFileSync(`${OUT}/logo/png/${n}-2400.png`, `${pub}/${n}.png`);
  fs.copyFileSync(og, `${pub}/banner-og-1200x630.png`);
  fs.copyFileSync(`${OUT}/banner/banner-x-1500x500@2x.png`, `${pub}/banner-x-1500x500@2x.png`);
  fs.copyFileSync(`${OUT}/banner/github-1280x640.png`, `${pub}/banner-github-1280x640.png`);
  console.log("done");
})();
