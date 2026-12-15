#!/usr/bin/env node
// Valida os testes de desempenho (content-perf/*.js):
//  - a solução de referência passa com folga (≤ 40% do limite);
//  - a solução ingênua (`naive`) é reprovada: estoura o limite de tempo (ou erra o resultado).
// Uso: node tools/validate-perf.js [id-do-problema ...]
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const factory = require("../js/runner-core.js");

const root = path.join(__dirname, "..");
const core = factory();
const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);
for (const dir of ["content", "content-perf"]) {
  if (!fs.existsSync(path.join(root, dir))) continue;
  for (const f of fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".js")).sort()) {
    vm.runInContext(fs.readFileSync(path.join(root, dir, f), "utf8"), ctx, { filename: `${dir}/${f}` });
  }
}

const only = process.argv.slice(2);
const PERF = ctx.LC_PERF || {};
const SPEC_KEYS = ["type", "fn", "className", "params", "argTypes", "returnType", "returnArg", "compare"];
const specOf = (p) => Object.fromEntries(SPEC_KEYS.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));
const problems = new Map((ctx.LC_PATTERNS || []).flatMap((p) => p.problems.map((prob) => [prob.id, prob])));

// Contexto isolado para rodar a solução ingênua com timeout (interrompe loops longos).
const sandbox = vm.createContext({ LC_CORE_FACTORY: factory, performance });
vm.runInContext("var core = LC_CORE_FACTORY();", sandbox);

const errors = [];
let checked = 0;
const ids = Object.keys(PERF).filter((id) => !only.length || only.includes(id));

for (const id of ids) {
  const entry = PERF[id];
  const prob = problems.get(id);
  if (!prob) {
    errors.push(`[${id}] não existe problema com esse id`);
    continue;
  }
  if (typeof entry.tests !== "function") errors.push(`[${id}] tests deve ser function(rnd)`);
  if (!entry.naive) errors.push(`[${id}] falta a solução ingênua (naive)`);
  if (!entry.expected) errors.push(`[${id}] falta expected (complexidade alvo, ex.: "O(n)")`);
  const limit = entry.limitMs || 1000;
  const spec = specOf(prob);
  let tests;
  try {
    tests = entry.tests(core.seededRandom(12345));
    if (!Array.isArray(tests) || !tests.length) throw new Error("tests(rnd) deve retornar um array não vazio");
    tests.forEach((t, i) => {
      if (!t.label) throw new Error(`teste ${i + 1} sem label`);
      if (!t.args) throw new Error(`teste ${i + 1} sem args`);
    });
  } catch (e) {
    errors.push(`[${id}] erro ao gerar entradas: ${e.message}`);
    continue;
  }
  checked++;

  // Referência
  let withExpected;
  try {
    withExpected = core.expectedFromReference(prob.solution, spec, tests);
    const ref = core.runPerf(prob.solution, spec, tests, prob.solution, limit);
    ref.perf.forEach((r) => {
      if (!r.pass) errors.push(`[${id}] referência reprovada em "${r.label}": ${r.error || r.ms + " ms"}`);
      else if (r.ms > limit * 0.4) errors.push(`[${id}] referência perto do limite em "${r.label}": ${r.ms} ms de ${limit} ms (reduza a entrada ou aumente limitMs)`);
    });
  } catch (e) {
    errors.push(`[${id}] ${e.message}`);
    continue;
  }

  // Ingênua: tem de ser reprovada.
  if (entry.naive) {
    sandbox.payload = { code: entry.naive, spec, tests: withExpected, limit };
    let verdict;
    try {
      const res = vm.runInContext(
        "(() => { const p = payload; const r = core.execute(p.code, p.spec, p.tests); if (r.compileError) return { compileError: r.compileError }; return { perf: core.judgePerf(p.spec, p.tests, r.outputs, p.limit) }; })()",
        sandbox,
        { timeout: limit * 3 }
      );
      if (res.compileError) errors.push(`[${id}] naive não compila: ${res.compileError}`);
      else if (res.perf.every((r) => r.pass)) errors.push(`[${id}] a solução ingênua PASSOU (${res.perf.map((r) => r.ms + " ms").join(", ")}). Aumente a entrada.`);
      else verdict = "reprovada";
    } catch (e) {
      if (/timed out/i.test(e.message)) verdict = "estourou o tempo";
      else errors.push(`[${id}] naive lançou erro inesperado: ${e.message}`);
    }
    if (verdict && process.env.VERBOSE) console.log(`  ${id}: ingênua ${verdict}`);
  }
}

const total = problems.size;
console.log(`${checked} testes de desempenho validados (${total - Object.keys(PERF).length} problemas sem teste de desempenho).`);
if (errors.length) {
  console.log(`\n${errors.length} erro(s):\n` + errors.join("\n"));
  process.exit(1);
}
console.log("Desempenho OK ✔");
