#!/usr/bin/env node
// Gera os ícones do PWA a partir de um SVG e rasteriza com o Chrome headless.
// Uso: node tools/icons.js   (CHROME=/caminho/do/chrome para sobrescrever)
// Desenho: balão de fala com quatro linhas (S, T, A, R); a Ação, mais longa, no acento violeta.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = path.resolve(__dirname, '..', 'icons');
fs.mkdirSync(OUT, { recursive: true });

const BG = '#0c0c0d', FG = '#ececee', ACC = '#a78bfa', MUTED = '#85858e';
const glyph = `
  <path d="M136 132h240a36 36 0 0 1 36 36v148a36 36 0 0 1-36 36H214l-66 56v-56h-12a36 36 0 0 1-36-36V168a36 36 0 0 1 36-36z" fill="none" stroke="${FG}" stroke-width="20" stroke-linejoin="round"/>
  <g stroke-width="20" stroke-linecap="round">
    <path d="M160 186h104" stroke="${MUTED}"/>
    <path d="M160 223h64" stroke="${MUTED}"/>
    <path d="M160 260h192" stroke="${ACC}"/>
    <path d="M160 297h128" stroke="${FG}"/>
  </g>`;

const svg = (rounded, scale) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">` +
  `<rect width="512" height="512" ${rounded ? 'rx="112"' : ''} fill="${BG}"/>` +
  `<g transform="translate(256 256) scale(${scale}) translate(-256 -270)">${glyph}</g></svg>`;

const files = {
  'icon.svg': svg(true, 1),
  'maskable.svg': svg(false, 0.74),
  'full.svg': svg(false, 0.92),
};
for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), content + '\n');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bh-icons-'));
function raster(svgName, size, outName) {
  const html = path.join(tmp, outName + '.html');
  fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent"><img src="file://${path.join(OUT, svgName)}" width="${size}" height="${size}" style="display:block"></body></html>`);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--default-background-color=00000000', `--window-size=${size},${size}`,
    `--user-data-dir=${path.join(tmp, 'profile')}`, `--screenshot=${path.join(OUT, outName)}`, 'file://' + html,
  ], { stdio: 'ignore' });
  console.log('icons/' + outName, fs.statSync(path.join(OUT, outName)).size, 'bytes');
}
raster('icon.svg', 192, 'icon-192.png');
raster('icon.svg', 512, 'icon-512.png');
raster('maskable.svg', 512, 'maskable-512.png');
raster('full.svg', 180, 'apple-touch-icon.png');
fs.unlinkSync(path.join(OUT, 'full.svg'));
fs.rmSync(tmp, { recursive: true, force: true });
