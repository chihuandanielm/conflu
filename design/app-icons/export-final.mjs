// Renders the chosen app icon (g1, "the splash") to every size iOS, Android, Windows, Linux and the web ask for,
// with each file named for what it is. Output: design/app-icons/final/. See final/README.md for the list.
// Usage (repo root): node design/app-icons/export-final.mjs
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = join(dirname(fileURLToPath(import.meta.url)), "final");
const master = readFileSync(join(here, "conflu-icon.svg"), "utf8");
const oneColour = readFileSync(join(here, "conflu-icon-one-colour.svg"), "utf8");
const BG = master.match(/<rect width="1024" height="1024" fill="([^"]+)"\/>/)[1];
// the art without its full-bleed background, for Android's adaptive foreground layer
const foreground = master.replace(`<rect width="1024" height="1024" fill="${BG}"/>`, "");

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const uri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
async function render(svg, size, { transparent = false, mono = false } = {}) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent"><canvas id="c" width="${size}" height="${size}"></canvas></body></html>`);
  const data = await page.evaluate(async ({ src, size, mono }) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.getElementById("c"), x = c.getContext("2d");
    x.drawImage(img, 0, 0, size, size);
    if (mono) {
      // Android's monochrome layer: dark ink becomes opaque white, paper becomes transparent
      const d = x.getImageData(0, 0, size, size);
      for (let i = 0; i < d.data.length; i += 4) {
        const lum = (d.data[i] * 0.299 + d.data[i + 1] * 0.587 + d.data[i + 2] * 0.114) / 255;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
        d.data[i + 3] = Math.round(Math.max(0, Math.min(1, (0.85 - lum) / 0.6)) * 255);
      }
      x.putImageData(d, 0, 0);
    }
    return c.toDataURL("image/png").split(",")[1];
  }, { src: uri(svg), size, mono });
  return Buffer.from(data, "base64");
}
const solid = (size) => render(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="${BG}"/></svg>`, size);

function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const o = 6 + i * 16;
    head.writeUInt8(size >= 256 ? 0 : size, o); head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(data.length, o + 8); head.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((x) => x.data)]);
}

const out = (...p) => { const f = join(here, ...p); mkdirSync(dirname(f), { recursive: true }); return f; };
for (const d of ["ios", "android", "windows", "linux", "web"]) rmSync(join(here, d), { recursive: true, force: true });
const cache = {};
const png = async (size) => (cache[size] ??= await render(master, size));

// iOS and iPadOS (opaque, square corners: iOS rounds them)
const IOS = {
  "AppIcon-1024.png": 1024,                 // App Store and the Icon Composer master
  "iphone-home-180@3x.png": 180, "iphone-home-120@2x.png": 120,
  "ipad-pro-home-167@2x.png": 167, "ipad-home-152@2x.png": 152, "ipad-home-76@1x.png": 76,
  "spotlight-120@3x.png": 120, "spotlight-80@2x.png": 80, "spotlight-40@1x.png": 40,
  "settings-87@3x.png": 87, "settings-58@2x.png": 58, "settings-29@1x.png": 29,
  "notification-60@3x.png": 60, "notification-40@2x.png": 40, "notification-20@1x.png": 20,
};
for (const [n, s] of Object.entries(IOS)) writeFileSync(out("ios", n), await png(s));

// Android
writeFileSync(out("android", "play-store-512.png"), await png(512));
for (const [dpi, s, layer] of [["mdpi", 48, 108], ["hdpi", 72, 162], ["xhdpi", 96, 216], ["xxhdpi", 144, 324], ["xxxhdpi", 192, 432]]) {
  writeFileSync(out("android", `mipmap-${dpi}`, "ic_launcher.png"), await png(s));                      // legacy square launcher icon
  writeFileSync(out("android", `mipmap-${dpi}`, "ic_launcher_foreground.png"), await render(foreground, layer, { transparent: true }));
  writeFileSync(out("android", `mipmap-${dpi}`, "ic_launcher_background.png"), await solid(layer));
  writeFileSync(out("android", `mipmap-${dpi}`, "ic_launcher_monochrome.png"), await render(oneColour, layer, { mono: true }));
}

// Windows
const icoSizes = [16, 24, 32, 48, 64, 256];
writeFileSync(out("windows", "app.ico"), ico(await Promise.all(icoSizes.map(async (size) => ({ size, data: await png(size) })))));
for (const [n, s] of Object.entries({ "Square44x44Logo.png": 44, "Square71x71Logo.png": 71, "Square150x150Logo.png": 150, "Square310x310Logo.png": 310, "StoreLogo-50.png": 50 }))
  writeFileSync(out("windows", n), await png(s));

// Linux (freedesktop hicolor theme)
for (const s of [16, 22, 24, 32, 48, 64, 128, 256, 512]) writeFileSync(out("linux", "hicolor", `${s}x${s}`, "apps", "conflu.png"), await png(s));
copyFileSync(join(here, "conflu-icon.svg"), out("linux", "hicolor", "scalable", "apps", "conflu.svg"));

// Web (these are the files copied into public/)
writeFileSync(out("web", "favicon.ico"), ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(size) })))));
copyFileSync(join(here, "conflu-icon.svg"), out("web", "favicon.svg"));
writeFileSync(out("web", "favicon-16.png"), await png(16));
writeFileSync(out("web", "favicon-32.png"), await png(32));
writeFileSync(out("web", "apple-touch-icon.png"), await png(180));
writeFileSync(out("web", "icon-192.png"), await png(192));
writeFileSync(out("web", "icon-512.png"), await png(512));
writeFileSync(out("web", "icon-maskable-192.png"), await png(192));   // the art sits inside the 80% safe circle as drawn
writeFileSync(out("web", "icon-maskable-512.png"), await png(512));
await browser.close();
console.log("wrote", here);
