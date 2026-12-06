// Prints the theme's oklch tokens as sRGB hex, the way Chrome draws them. Used to pick the asset colors.
import { chromium } from "playwright";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage();
  const vals = {
    upL: "oklch(0.627 0.17 149.2)",
    upD: "oklch(0.696 0.17 149.2)",
    downL: "oklch(0.577 0.215 27.3)",
    downD: "oklch(0.645 0.215 25.3)",
    degD: "oklch(0.83 0.16 86)",
    pausedD: "oklch(0.769 0.155 70.1)",
    bgD: "oklch(0.145 0 0)",
    primL: "oklch(0.205 0 0)",
    primD: "oklch(0.922 0 0)",
    fgD: "oklch(0.985 0 0)",
    mutedD: "oklch(0.269 0 0)",
    mutedFgD: "oklch(0.708 0 0)",
  };
  const r = await p.evaluate((v) => {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const x = c.getContext("2d");
    const o = {};
    for (const [k, s] of Object.entries(v)) {
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = s;
      x.fillRect(0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data;
      o[k] = "#" + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, "0")).join("");
    }
    return o;
  }, vals);
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
