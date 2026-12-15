#!/usr/bin/env node
// Gera os PNGs dos ícones a partir de icons/icon.svg e icons/icon-maskable.svg (Chrome headless).
// Uso: node tools/make-icons.js
const fs = require("fs");
const path = require("path");
const { launch } = require("./cdp");

const dir = path.join(__dirname, "..", "icons");
const OUT = [
  { svg: "icon.svg", png: "icon-192.png", size: 192 },
  { svg: "icon.svg", png: "icon-512.png", size: 512 },
  { svg: "icon-maskable.svg", png: "icon-maskable-192.png", size: 192 },
  { svg: "icon-maskable.svg", png: "icon-maskable-512.png", size: 512 },
  { svg: "icon-maskable.svg", png: "apple-touch-icon.png", size: 180 },
  { svg: "icon.svg", png: "favicon-32.png", size: 32 },
];

(async () => {
  const b = await launch();
  await b.send("Page.enable");
  for (const o of OUT) {
    const svg = fs.readFileSync(path.join(dir, o.svg), "utf8").replace(/width="\d+" height="\d+"/, `width="${o.size}" height="${o.size}"`);
    await b.send("Emulation.setDeviceMetricsOverride", { width: o.size, height: o.size, deviceScaleFactor: 1, mobile: false });
    await b.send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
    const html = `<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden">${svg.replace(/<svg /, '<svg style="display:block" ')}</body></html>`;
    await b.send("Page.navigate", { url: "data:text/html;base64," + Buffer.from(html).toString("base64") });
    await b.sleep(300);
    const shot = await b.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: o.size, height: o.size, scale: 1 } });
    fs.writeFileSync(path.join(dir, o.png), Buffer.from(shot.data, "base64"));
    console.log("icons/" + o.png);
  }
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
