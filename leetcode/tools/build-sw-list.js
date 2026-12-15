#!/usr/bin/env node
// Regrava a lista de arquivos do app (APP_SHELL) e a VERSION no sw.js.
// Rode depois de adicionar/alterar arquivos: node tools/build-sw-list.js
// (Mesmo sem rodar, o service worker atualiza os arquivos em segundo plano a cada visita
//  e guarda em cache qualquer arquivo novo da mesma origem; rodar garante o pré-cache completo.)
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = path.join(__dirname, "..");
const DIRS = ["css", "js", "icons", "content", "content-py", "content-perf"];
const ROOT_FILES = ["index.html", "manifest.webmanifest"];
const EXT = new Set([".html", ".css", ".js", ".svg", ".png", ".webmanifest", ".json", ".ico", ".woff2"]);

const walk = (dir) =>
  fs.existsSync(path.join(root, dir))
    ? fs
        .readdirSync(path.join(root, dir), { withFileTypes: true })
        .flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : EXT.has(path.extname(e.name)) ? [`${dir}/${e.name}`] : []))
    : [];

const files = [...ROOT_FILES.filter((f) => fs.existsSync(path.join(root, f))), ...DIRS.flatMap(walk).sort()];
const hash = crypto.createHash("sha1");
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(root, f)));
const version = hash.digest("hex").slice(0, 10);

const swPath = path.join(root, "sw.js");
const sw = fs.readFileSync(swPath, "utf8");
const block =
  "// BEGIN GENERATED\n" +
  `const VERSION = ${JSON.stringify(version)};\n` +
  `const APP_SHELL = [\n  "./",\n${files.map((f) => `  ${JSON.stringify(f)},`).join("\n")}\n];\n` +
  "// END GENERATED";
const next = sw.replace(/\/\/ BEGIN GENERATED[\s\S]*?\/\/ END GENERATED/, block);
if (next === sw && !sw.includes(block)) throw new Error("Marcadores BEGIN/END GENERATED não encontrados em sw.js");
fs.writeFileSync(swPath, next);
console.log(`sw.js: ${files.length + 1} arquivos no pré-cache, versão ${version}.`);
