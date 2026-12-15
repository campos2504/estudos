#!/usr/bin/env node
// Valida as soluções em Python (content-py/*.js) com o python3 local, usando o mesmo executor do navegador.
// Uso: node tools/validate-py.js [--perf]
//   --perf  também roda os testes de desempenho com a solução Python (limite = pyLimitMs).
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { spawnSync } = require("child_process");
const factory = require("../js/runner-core.js");
const HARNESS = require("../js/py-harness.js");

const root = path.join(__dirname, "..");
const core = factory();
const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);
const load = (dir) => {
  if (!fs.existsSync(path.join(root, dir))) return;
  for (const f of fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".js")).sort()) {
    vm.runInContext(fs.readFileSync(path.join(root, dir, f), "utf8"), ctx, { filename: `${dir}/${f}` });
  }
};
load("content");
load("content-py");
load("content-perf");

const withPerf = process.argv.includes("--perf");
const PY = ctx.LC_PY || {};
const PERF = ctx.LC_PERF || {};
const SPEC_KEYS = ["type", "fn", "className", "params", "argTypes", "returnType", "returnArg", "compare"];
const specOf = (p) => Object.fromEntries(SPEC_KEYS.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));

const problems = (ctx.LC_PATTERNS || []).flatMap((p) => p.problems.map((prob) => ({ pattern: p, prob })));
const jobs = [];
const errors = [];
const missing = [];

for (const { pattern, prob } of problems) {
  const py = PY[prob.id];
  if (!py) {
    missing.push(`${pattern.id}/${prob.id}`);
    continue;
  }
  if (!py.solution || !py.starter) errors.push(`[${prob.id}] faltam campos starter/solution`);
  const spec = specOf(prob);
  jobs.push({ id: prob.id, kind: "tests", code: py.solution, spec, tests: prob.tests });
  jobs.push({ id: prob.id, kind: "starter", code: py.starter, spec, tests: prob.tests.slice(0, 1) });
  if (withPerf && PERF[prob.id]) {
    const perfTests = PERF[prob.id].tests(core.seededRandom(12345));
    try {
      const withExpected = core.expectedFromReference(prob.solution, spec, perfTests);
      jobs.push({ id: prob.id, kind: "perf", code: py.solution, spec, tests: withExpected, limitMs: PERF[prob.id].pyLimitMs || 4000 });
    } catch (e) {
      errors.push(`[${prob.id}] ${e.message}`);
    }
  }
}
for (const id of Object.keys(PY)) {
  if (!problems.some((x) => x.prob.id === id)) errors.push(`[${id}] existe em content-py mas não há problema com esse id`);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lc-py-"));
const driver = path.join(tmp, "driver.py");
fs.writeFileSync(
  driver,
  HARNESS +
    `
import sys, json
jobs = json.load(sys.stdin)
res = []
for j in jobs:
    res.append(json.loads(lc_run(j["code"], json.dumps(j["spec"]), json.dumps(j["tests"]))))
sys.stdout.write(json.dumps(res))
`
);
const proc = spawnSync("python3", [driver], { input: JSON.stringify(jobs), maxBuffer: 1 << 30, encoding: "utf8" });
fs.rmSync(tmp, { recursive: true, force: true });
if (proc.status !== 0) {
  console.error(proc.stderr);
  process.exit(1);
}
const results = JSON.parse(proc.stdout);

jobs.forEach((job, i) => {
  const r = results[i];
  if (job.kind === "starter") {
    if (r.compileError) errors.push(`[${job.id}] starter Python não compila: ${r.compileError}`);
    return;
  }
  if (r.compileError) return errors.push(`[${job.id}] solução Python não compila: ${r.compileError}`);
  if (job.kind === "tests") {
    core.judge(job.spec, job.tests, r.outputs).forEach((t, k) => {
      if (!t.pass) errors.push(`[${job.id}] Python falhou no teste ${k + 1}: ${t.input} | esperado ${t.expected} | obtido ${t.error || t.actual}`);
    });
  } else {
    core.judgePerf(job.spec, job.tests, r.outputs, job.limitMs).forEach((t) => {
      if (!t.pass) errors.push(`[${job.id}] Python no desempenho "${t.label}": ${t.slow ? `${t.ms} ms > limite ${t.limitMs} ms` : t.error}`);
    });
  }
});

console.log(`${problems.length} problemas · ${problems.length - missing.length} com Python · ${jobs.filter((j) => j.kind === "perf").length} testes de desempenho em Python.`);
if (missing.length) console.log(`Sem Python (${missing.length}): ${missing.join(", ")}`);
if (errors.length) {
  console.log(`\n${errors.length} erro(s):\n` + errors.join("\n"));
  process.exit(1);
}
console.log("Python OK ✔");
