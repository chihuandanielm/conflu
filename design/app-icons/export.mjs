// Renders one master SVG to every size the platforms ask for (see SIZES.md).
// Usage (repo root): node design/app-icons/export.mjs 13-ring-and-dot [out-dir]
// Writes PNGs, a maskable PNG pair, favicon.ico (16/24/32/48/64/256) and a manifest snippet.
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const name = process.argv[2];
if (!name) { console.error("usage: node design/app-icons/export.mjs <icon-name> [out-dir]"); process.exit(1); }
const out = process.argv[3] ?? join(here, "export", name);
const svg = readFileSync(join(here, "svg", `${name}.svg`), "utf8");

const SIZES = {
  ios: [1024, 180, 167, 152, 120, 87, 80, 60, 58, 40],            // App Store master + apple-touch-icon 180
  android: [512, 432, 192, 144, 96, 72, 48],                       // Play Store 512, adaptive 432 (108dp @ xxxhdpi), launcher densities
  windows: [310, 256, 150, 71, 44],                                // tiles and Store logos (ICO sizes come below)
  linux: [512, 256, 128, 64, 48, 32, 24, 22, 16],                  // freedesktop hicolor
  web: [512, 192, 32, 16],
};
const ICO = [16, 24, 32, 48, 64, 256];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
async function render(size, pad = 0) {
  // pad > 0 shrinks the art into the centre (for "maskable" when the art is too close to the edge)
  await page.setViewportSize({ width: size, height: size });
  const inner = size * (1 - pad * 2);
  await page.setContent(`<html><body style="margin:0;background:${svg.match(/<rect width="1024" height="1024" fill="([^"]+)"/)[1]}">
    <img style="display:block;width:${inner}px;height:${inner}px;margin:${size * pad}px" src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}"></body></html>`);
  return page.screenshot({ omitBackground: false, type: "png" });
}
const pngs = {};
for (const [platform, list] of Object.entries(SIZES)) {
  mkdirSync(join(out, platform), { recursive: true });
  for (const s of list) {
    pngs[s] ??= await render(s);
    writeFileSync(join(out, platform, `icon-${s}.png`), pngs[s]);
  }
}
// maskable: the masters keep their art in the centre 62%, so they are maskable as drawn
mkdirSync(join(out, "web"), { recursive: true });
writeFileSync(join(out, "web", "maskable-512.png"), pngs[512]);
writeFileSync(join(out, "web", "maskable-192.png"), pngs[192]);
writeFileSync(join(out, "web", "apple-touch-icon.png"), pngs[180]);
writeFileSync(join(out, "web", "icon.svg"), svg);

// ICO with PNG-compressed entries (Vista and later)
const imgs = [];
for (const s of ICO) imgs.push({ s, data: pngs[s] ?? (pngs[s] = await render(s)) });
const head = Buffer.alloc(6 + 16 * imgs.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
let offset = head.length;
imgs.forEach(({ s, data }, i) => {
  const o = 6 + i * 16;
  head.writeUInt8(s >= 256 ? 0 : s, o); head.writeUInt8(s >= 256 ? 0 : s, o + 1);
  head.writeUInt8(0, o + 2); head.writeUInt8(0, o + 3);
  head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(data.length, o + 8); head.writeUInt32LE(offset, o + 12);
  offset += data.length;
});
writeFileSync(join(out, "windows", "favicon.ico"), Buffer.concat([head, ...imgs.map((x) => x.data)]));

writeFileSync(join(out, "web", "manifest-icons.json"), JSON.stringify({ icons: [
  { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
  { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  { src: "icon.svg", sizes: "any", type: "image/svg+xml" },
] }, null, 2) + "\n");
await browser.close();
console.log("wrote", out);
