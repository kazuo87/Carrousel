/** Génère build/icon.png et build/icon.ico : une diatomée à huit rayons, un par civilisation. */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const dir = import.meta.dirname;
const HUES = ["#e8b45a", "#7fd6b8", "#7db7e8", "#f0ece0", "#e58f7b", "#c79bea", "#a9c76a", "#f3d9a0"];
const pt = (r, a) => [128 + r * Math.cos(a), 128 + r * Math.sin(a)].map((n) => n.toFixed(2)).join(" ");
let g = "";
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4 - Math.PI / 2,
    w = Math.PI / 8;
  g += `<path d="M${pt(34, a - w * 0.72)} L${pt(98, a - w * 0.8)} A98 98 0 0 1 ${pt(98, a + w * 0.8)} L${pt(34, a + w * 0.72)} A34 34 0 0 0 ${pt(34, a - w * 0.72)}Z" fill="${HUES[i]}" fill-opacity=".9"/>`;
  for (let k = 0; k < 3; k++)
    for (let j = -1; j <= 1; j++) {
      const r = 54 + k * 17,
        [x, y] = pt(r, a + j * w * 0.44).split(" ");
      g += `<circle cx="${x}" cy="${y}" r="${(3.1 + k * 0.9).toFixed(1)}" fill="#12100d"/>`;
    }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="56" fill="#12100d"/><circle cx="128" cy="128" r="106" fill="none" stroke="#f0ece0" stroke-width="3.5"/>${g}<circle cx="128" cy="128" r="22" fill="#f0ece0"/><circle cx="128" cy="128" r="9" fill="#12100d"/></svg>`;
fs.writeFileSync(path.join(dir, "icon.svg"), svg);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const page = await browser.newPage();
const png = async (size) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  return page.screenshot({ omitBackground: true });
};
fs.writeFileSync(path.join(dir, "icon.png"), await png(512));
const sizes = [16, 24, 32, 48, 64, 128, 256],
  images = [];
for (const s of sizes) images.push(await png(s));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((s, i) => {
  const at = 6 + 16 * i;
  head[at] = s % 256;
  head[at + 1] = s % 256;
  head.writeUInt16LE(1, at + 4);
  head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(images[i].length, at + 8);
  head.writeUInt32LE(offset, at + 12);
  offset += images[i].length;
});
fs.writeFileSync(path.join(dir, "icon.ico"), Buffer.concat([head, ...images]));
await browser.close();
