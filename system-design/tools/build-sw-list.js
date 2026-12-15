/* Gera a lista de pré-cache e a versão do service worker a partir dos arquivos existentes.
   Uso: node tools/build-sw-list.js   (rode depois de criar/alterar arquivos do app) */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const DIRS = ['css', 'js', 'icons'];
const ROOT_FILES = ['index.html', 'manifest.webmanifest'];
const EXT = new Set(['.html', '.css', '.js', '.svg', '.png', '.webmanifest', '.json', '.ico']);

function walk(dir) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.')) return [];
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) return walk(rel);
    return EXT.has(path.extname(e.name).toLowerCase()) ? [rel] : [];
  });
}

const files = ROOT_FILES.filter((f) => fs.existsSync(path.join(ROOT, f))).concat(...DIRS.map(walk)).sort();

// scripts referenciados no index.html que ainda não existem (avisa, mas não falha)
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const missing = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !fs.existsSync(path.join(ROOT, s)));

const hash = crypto.createHash('sha1');
files.forEach((f) => { hash.update(f + '\0'); hash.update(fs.readFileSync(path.join(ROOT, f))); });
const version = hash.digest('hex').slice(0, 10);

const list = ['./'].concat(files);
const block = '/* PRECACHE:START — gerado por tools/build-sw-list.js; não edite à mão */\n' +
  `var VERSION = '${version}';\n` +
  'var PRECACHE = [\n' + list.map((f) => `  '${f}'`).join(',\n') + '\n];\n' +
  '/* PRECACHE:END */';

const swPath = path.join(ROOT, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8');
const re = /\/\* PRECACHE:START[\s\S]*?\/\* PRECACHE:END \*\//;
if (!re.test(sw)) { console.error('Marcadores PRECACHE:START/END não encontrados em sw.js'); process.exit(1); }
fs.writeFileSync(swPath, sw.replace(re, block));
console.log(`sw.js: versão ${version}, ${list.length} arquivos no pré-cache.`);
if (missing.length) console.log('AVISO: scripts do index.html ainda inexistentes: ' + missing.join(', '));
