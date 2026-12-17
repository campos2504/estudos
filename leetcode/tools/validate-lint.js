#!/usr/bin/env node
// Garante que a verificação ao vivo (js/lint.js) não acusa nada no código inicial nem nas soluções
// de referência (JS e Python), e que acusa os erros comuns. Uso: node tools/validate-lint.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const ctx = { console };
ctx.window = ctx;
ctx.globalThis = ctx;
ctx.self = ctx;
vm.createContext(ctx);
const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
load("js/vendor/acorn.min.js");
load("js/lint.js");
for (const dir of ["content", "content-py"]) for (const f of fs.readdirSync(path.join(root, dir)).sort()) load(`${dir}/${f}`);

const fails = [];
let checked = 0;
const expectClean = (where, code, lang) => {
  if (!code) return;
  checked++;
  const d = ctx.LCLint.check(code, lang);
  if (d.length) fails.push(`${where}: ${d.map((x) => `linha ${x.line}: ${x.msg}`).join(" | ")}`);
};
for (const p of ctx.LC_PATTERNS) {
  for (const prob of p.problems) {
    expectClean(`${prob.id} (JS, inicial)`, prob.starter, "js");
    expectClean(`${prob.id} (JS, solução)`, prob.solution, "js");
    const py = ctx.LC_PY[prob.id];
    if (py) {
      expectClean(`${prob.id} (Python, inicial)`, py.starter, "py");
      expectClean(`${prob.id} (Python, solução)`, py.solution, "py");
    }
  }
}

// Erros que precisam ser encontrados: [linguagem, código, linha esperada, trecho da mensagem]
const CASES = [
  ["js", "function f(a) {\n  return a +;\n}", 2, "Símbolo inesperado"],
  ["js", "function f(a) {\n  if (a) {\n    return 1;\n}", 2, "não foi fechado"],
  ["js", "function f(a) {\n  return len(a);\n}", 2, "'len' não foi declarado"],
  ["js", "function f(nums) {\n  let total = 0;\n  return totl;\n}", 3, "'totl' não foi declarado"],
  ["js", "function f() {\n  const x = 1;\n  x = 2;\n}", 3, "é const"],
  ["js", "function f(a) {\n  return a.length();\n}", 2, "length é propriedade"],
  ["js", 'function f() {\n  return "abc;\n}', 2, "String sem"],
  ["js", "function f() {\n  let a = 1;\n  let a = 2;\n}", 3, "já foi declarado"],
  ["py", "def f(a):\n    if a > 0\n        return 1\n    return 0\n", 2, "Falta ':'"],
  ["py", "def f(a):\n    x = (1, 2\n    return x\n", 2, "não foi fechado"],
  ["py", "def f(a):\n    if a:\n    return 1\n", 3, "bloco indentado"],
  ["py", "def f(a):\n    x = 1\n      y = 2\n", 3, "Indentação inesperada"],
  ["py", "def f(a):\n    if a && True:\n        return 1\n", 2, "and"],
  ["py", "def f(a):\n    a++\n", 2, "+= 1"],
  ["py", "def f(a):\n    return true\n", 2, "True"],
  ["py", "def f(a):\n    s = 'abc\n    return s\n", 2, "String sem"],
  ["py", "def f(a):\n    if a:\n        return 1\n    else if a == 2:\n        return 2\n", 4, "elif"],
];
for (const [lang, code, line, piece] of CASES) {
  const d = ctx.LCLint.check(code, lang);
  if (!d.some((x) => x.line === line && x.msg.includes(piece))) fails.push(`não encontrou "${piece}" na linha ${line} (${lang}): ${JSON.stringify(code)} → ${JSON.stringify(d.map((x) => [x.line, x.msg]))}`);
}

if (fails.length) {
  console.error(fails.join("\n"));
  console.error(`\n${fails.length} problema(s).`);
  process.exit(1);
}
console.log(`Lint: ${checked} códigos de referência sem falso alarme, ${CASES.length} erros comuns encontrados. Tudo certo ✔`);
