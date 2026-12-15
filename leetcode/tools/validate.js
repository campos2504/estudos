#!/usr/bin/env node
// Valida todo o conteúdo: estrutura dos padrões, demos e se cada solução de referência passa nos testes.
// Uso: node tools/validate.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const factory = require("../js/runner-core.js");

const core = factory();
const contentDir = path.join(__dirname, "..", "content");
const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);

const files = fs.readdirSync(contentDir).filter((f) => f.endsWith(".js")).sort();
for (const f of files) {
  vm.runInContext(fs.readFileSync(path.join(contentDir, f), "utf8"), ctx, { filename: f });
}

const patterns = ctx.LC_PATTERNS || [];
const errors = [];
const err = (where, msg) => errors.push(`[${where}] ${msg}`);
const ids = new Set();
const problemIds = new Set();
const FRAME_KINDS = new Set(["array", "grid", "tree", "text"]);
let problemCount = 0;

for (const p of patterns) {
  const w = p.id || "(sem id)";
  for (const k of ["id", "order", "title", "level", "summary", "lesson", "problems"]) {
    if (p[k] === undefined) err(w, `campo obrigatório ausente: ${k}`);
  }
  if (ids.has(p.id)) err(w, "id de padrão duplicado");
  ids.add(p.id);

  const demoIds = new Set();
  for (const d of p.demos || []) {
    demoIds.add(d.id);
    try {
      const frames = d.frames();
      if (!Array.isArray(frames) || !frames.length) err(`${w}/demo:${d.id}`, "frames() deve retornar um array não vazio");
      else
        frames.forEach((fr, i) => {
          if (!FRAME_KINDS.has(fr.kind)) err(`${w}/demo:${d.id}`, `frame ${i}: kind inválido "${fr.kind}"`);
          if (fr.kind === "array" && !Array.isArray(fr.array)) err(`${w}/demo:${d.id}`, `frame ${i}: falta array`);
          if (fr.kind === "grid" && !Array.isArray(fr.grid)) err(`${w}/demo:${d.id}`, `frame ${i}: falta grid`);
          if (fr.kind === "tree" && !Array.isArray(fr.tree)) err(`${w}/demo:${d.id}`, `frame ${i}: falta tree`);
          if (!fr.note) err(`${w}/demo:${d.id}`, `frame ${i}: falta note`);
        });
    } catch (e) {
      err(`${w}/demo:${d.id}`, `frames() lançou erro: ${e.message}`);
    }
  }
  for (const [i, step] of (p.lesson || []).entries()) {
    if (!step.title) err(w, `lesson[${i}] sem title`);
    if (step.demo && !demoIds.has(step.demo)) err(w, `lesson[${i}] referencia demo inexistente "${step.demo}"`);
  }

  for (const prob of p.problems || []) {
    problemCount++;
    const pw = `${w}/${prob.id}`;
    const isDesign = prob.type === "design";
    const req = ["id", "title", "difficulty", "description", "starter", "tests", "hints", "solution", "explanation"];
    req.push(isDesign ? "className" : "fn");
    for (const k of req) if (prob[k] === undefined) err(pw, `campo obrigatório ausente: ${k}`);
    if (!["Fácil", "Médio", "Difícil"].includes(prob.difficulty)) err(pw, `difficulty inválida: ${prob.difficulty}`);
    if (problemIds.has(prob.id)) err(pw, "id de problema duplicado");
    problemIds.add(prob.id);
    if (!prob.tests || prob.tests.length < 3) err(pw, "precisa de pelo menos 3 testes");

    const res = core.runAll(prob.solution, prob);
    if (res.compileError) err(pw, `solução não compila: ${res.compileError}`);
    else
      res.results.forEach((r, i) => {
        if (!r.pass) err(pw, `solução falhou no teste ${i + 1}: entrada ${r.input} | esperado ${r.expected} | obtido ${r.error || r.actual}`);
      });

    const starter = core.runAll(prob.starter, prob);
    if (starter.compileError) err(pw, `starter não compila: ${starter.compileError}`);
  }
}

console.log(`${patterns.length} padrões, ${problemCount} problemas, ${files.length} arquivos.`);
if (errors.length) {
  console.log(`\n${errors.length} erro(s):\n` + errors.join("\n"));
  process.exit(1);
}
console.log("Tudo certo ✔");
