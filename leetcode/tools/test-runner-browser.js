#!/usr/bin/env node
// Teste de ponta a ponta do executor (JS + Python/Pyodide) e do PWA no Chrome headless.
//  1) http: service worker, manifest, todas as soluções JS e Python, erros, timeout, desempenho.
//  2) offline: servidor desligado e CDN bloqueado → o app abre do cache e o Python ainda roda.
//  3) file://: JS funciona; Python devolve aviso claro.
// Uso: node tools/test-runner-browser.js   (precisa de internet na primeira fase, para baixar o Pyodide)
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { launch, sleep } = require("./cdp");

const root = path.join(__dirname, "..");
const PORT = 8600 + Math.floor(Math.random() * 300);
const BASE = `http://localhost:${PORT}/`;
const failures = [];
const check = (ok, msg) => {
  if (!ok) failures.push(msg);
  console.log(`${ok ? "  ✔" : "  ✖"} ${msg}`);
};

// Soluções ingênuas em Python para os testes de desempenho (devem estourar o limite).
const PY_NAIVE = {
  "move-zeroes": "def moveZeroes(nums):\n    changed = True\n    while changed:\n        changed = False\n        for i in range(len(nums) - 1):\n            if nums[i] == 0 and nums[i + 1] != 0:\n                nums[i], nums[i + 1] = nums[i + 1], 0\n                changed = True\n",
  "two-sum-ii": "def twoSum(numbers, target):\n    for i in range(len(numbers)):\n        for j in range(i + 1, len(numbers)):\n            if numbers[i] + numbers[j] == target:\n                return [i + 1, j + 1]\n    return []\n",
};

function startServer() {
  const srv = spawn(process.execPath, [path.join(__dirname, "serve.js"), String(PORT)], { stdio: "ignore" });
  return srv;
}

async function waitFor(b, expr, ms = 15000) {
  for (let t = 0; t < ms; t += 200) {
    if (await b.evaluate(expr).catch(() => false)) return true;
    await sleep(200);
  }
  return false;
}

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "lc-pwa-"));
  const pageErrors = [];
  let srv = startServer();
  await sleep(500);

  // ------------------------------------------------------------ 1) online, via http
  console.log("1) http://localhost:" + PORT);
  let b = await launch([], { profile });
  b.on((m) => {
    if (m.method === "Inspector.targetCrashed") console.log("  ✖ a aba travou (crash)");
    if (m.method === "Runtime.consoleAPICalled" && process.env.VERBOSE) console.log("    · " + m.params.args.map((a) => a.value).join(" "));
    if (m.method === "Runtime.exceptionThrown") pageErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  });
  await b.send("Runtime.enable");
  await b.send("Page.enable");
  await b.send("Page.navigate", { url: BASE });
  await waitFor(b, "!!window.LCRunner && !!window.LCPWA");
  check(await waitFor(b, "navigator.serviceWorker.ready.then(r => !!r.active)"), "service worker registrado e ativo");
  await b.send("Page.reload");
  check(await waitFor(b, "!!navigator.serviceWorker.controller"), "página controlada pelo service worker após recarregar");

  const manifest = await b.evaluate(`fetch('manifest.webmanifest').then(r => r.json())`);
  check(
    manifest.name === "Estudo LeetCode" && manifest.short_name === "LeetCode" && manifest.display === "standalone" && manifest.start_url === ".",
    "manifest.webmanifest é JSON válido com name/short_name/display/start_url"
  );
  const icons = await b.evaluate(`Promise.all(${JSON.stringify(manifest.icons.map((i) => i.src))}.map(s => fetch(s).then(r => r.ok)))`);
  check(icons.every(Boolean), `ícones do manifest acessíveis (${icons.length})`);
  try {
    const am = await b.send("Page.getAppManifest");
    check(!am.errors.length, "Page.getAppManifest sem erros" + (am.errors.length ? ": " + JSON.stringify(am.errors) : ""));
    const inst = await b.send("Page.getInstallabilityErrors");
    check(!inst.installabilityErrors.length, "sem erros de instalabilidade" + (inst.installabilityErrors.length ? ": " + JSON.stringify(inst.installabilityErrors) : ""));
  } catch (e) {
    console.log("  (CDP de manifest indisponível: " + e.message + ")");
  }

  const r1 = await b.evaluate(`(async () => {
    const ps = LC_PATTERNS.flatMap(p => p.problems);
    const out = { js: 0, jsFail: [], py: 0, pyFail: [], status: [], kinds: {} };
    for (const p of ps) {
      const r = await LCRunner.run(p.solution, p);
      if (r.compileError || !r.results.every(t => t.pass)) out.jsFail.push(p.id + ': ' + (r.compileError || JSON.stringify(r.results.find(t => !t.pass))));
      else out.js++;
    }
    const legacy = await LCRunner.run(ps[0].solution, ps[0], { lang: 'js' });
    out.legacyOk = !!legacy.results;
    out.statusBefore = LCRunner.pythonStatus();
    const t0 = performance.now();
    await LCRunner.preloadPython(m => out.status.push(m));
    out.loadMs = Math.round(performance.now() - t0);
    out.statusAfter = LCRunner.pythonStatus();
    for (const p of ps) {
      const py = (window.LC_PY || {})[p.id];
      if (!py) continue;
      console.log('py ' + p.id);
      const r = await LCRunner.run(py.solution, p, { lang: 'py' });
      if (r.compileError || !r.results.every(t => t.pass)) out.pyFail.push(p.id + ': ' + (r.compileError || JSON.stringify(r.results.find(t => !t.pass))));
      else {
        out.py++;
        if ((p.argTypes || []).includes('list')) out.kinds.list = (out.kinds.list || 0) + 1;
        if ((p.argTypes || []).includes('tree')) out.kinds.tree = (out.kinds.tree || 0) + 1;
        if (p.type === 'design') out.kinds.design = (out.kinds.design || 0) + 1;
        if (p.compare === 'float') out.kinds.float = (out.kinds.float || 0) + 1;
      }
    }
    return out;
  })()`);
  check(!r1.jsFail.length, `${r1.js} soluções JS passam` + (r1.jsFail.length ? "\n    " + r1.jsFail.join("\n    ") : ""));
  check(r1.legacyOk, "LCRunner.run(code, problem) sem opções continua funcionando");
  check(r1.statusBefore === "idle" && r1.statusAfter === "ready", `pythonStatus: ${r1.statusBefore} → ${r1.statusAfter} (carregou em ${r1.loadMs} ms; status: ${r1.status.join(" | ")})`);
  check(!r1.pyFail.length && r1.py > 0, `${r1.py} soluções Python passam (list: ${r1.kinds.list || 0}, tree: ${r1.kinds.tree || 0}, design: ${r1.kinds.design || 0}, float: ${r1.kinds.float || 0})` + (r1.pyFail.length ? "\n    " + r1.pyFail.join("\n    ") : ""));
  check(r1.kinds.list && r1.kinds.tree && r1.kinds.design && r1.kinds.float, "cobertura Python: list, tree, design e float");

  const r2 = await b.evaluate(`(async () => {
    const p = LC_PATTERNS[0].problems.find(x => x.fn) || LC_PATTERNS[0].problems[0];
    const out = {};
    out.syntax = await LCRunner.run('def ' + p.fn + '(:\\n  pass', p, { lang: 'py' });
    out.missing = await LCRunner.run('def outra():\\n    pass\\n', p, { lang: 'py' });
    out.runtime = await LCRunner.run('def ' + p.fn + '(*a):\\n    print("oi")\\n    return 1 // 0\\n', p, { lang: 'py' });
    const msgs = [];
    const t0 = performance.now();
    out.loop = await LCRunner.run('def ' + p.fn + '(*a):\\n    while True:\\n        pass\\n', p, { lang: 'py', onStatus: m => msgs.push(m) });
    out.loopMs = Math.round(performance.now() - t0);
    out.loopMsgs = msgs;
    out.afterLoopStatus = LCRunner.pythonStatus();
    const py = LC_PY[p.id];
    const t1 = performance.now();
    out.after = await LCRunner.run(py.solution, p, { lang: 'py', onStatus: m => msgs.push(m) });
    out.afterMs = Math.round(performance.now() - t1);
    out.jsLoop = await LCRunner.run('function ' + p.fn + '(){ while(true){} }', p);
    return out;
  })()`);
  check(/SyntaxError/.test(r2.syntax.compileError || ""), "Python com erro de sintaxe → compileError: " + r2.syntax.compileError);
  check(/Não encontrei/.test(r2.missing.compileError || ""), "Python sem a função → compileError: " + r2.missing.compileError);
  check(r2.runtime.results && /ZeroDivisionError/.test(r2.runtime.results[0].error) && r2.runtime.results[0].logs[0] === "oi", "Python com exceção → erro por teste + print capturado: " + (r2.runtime.results && r2.runtime.results[0].error));
  check(/Tempo esgotado/.test(r2.loop.compileError || "") && r2.loopMs >= 9900 && r2.loopMs < 13000, `loop infinito Python → timeout em ${r2.loopMs} ms (${r2.loopMsgs.join(" | ")})`);
  check(r2.after.results && r2.after.results.every((t) => t.pass), `worker Python recriado: próxima execução passa (${r2.afterMs} ms)`);
  check(/Tempo esgotado/.test(r2.jsLoop.compileError || ""), "loop infinito JS → timeout");

  const perfIds = await b.evaluate("Object.keys(window.LC_PERF || {})");
  const r3 = await b.evaluate(`(async () => {
    const byId = Object.fromEntries(LC_PATTERNS.flatMap(p => p.problems).map(p => [p.id, p]));
    const naivePy = ${JSON.stringify(PY_NAIVE)};
    const out = [];
    for (const id of Object.keys(LC_PERF)) {
      const p = byId[id];
      console.log('perf ' + id);
      const row = { id, info: LCRunner.perfInfo(p) };
      row.jsRef = await LCRunner.runPerf(p.solution, p, { lang: 'js' });
      row.jsNaive = await LCRunner.runPerf(LC_PERF[id].naive, p, { lang: 'js' });
      if (LC_PY[id]) row.pyRef = await LCRunner.runPerf(LC_PY[id].solution, p, { lang: 'py' });
      if (naivePy[id]) { const t = performance.now(); row.pyNaive = await LCRunner.runPerf(naivePy[id], p, { lang: 'py' }); row.pyNaiveMs = Math.round(performance.now() - t); }
      out.push(row);
    }
    const anyNoPerf = LC_PATTERNS.flatMap(p => p.problems).find(p => !LC_PERF[p.id]);
    const skipped = anyNoPerf ? await LCRunner.runPerf(anyNoPerf.solution, anyNoPerf, { lang: 'js' }) : { skipped: true };
    return { out, skipped, info: anyNoPerf ? LCRunner.perfInfo(anyNoPerf) : null };
  })()`);
  const ok = (r) => r && r.perf && r.perf.every((t) => t.pass);
  const bad = (r) => r && r.perf && r.perf.some((t) => !t.pass);
  const ms = (r) => (r && r.perf ? r.perf.map((t) => t.ms + "ms" + (t.slow ? " lento" : t.wrong ? " errado" : "")).join(",") : JSON.stringify(r));
  for (const row of r3.out) {
    check(ok(row.jsRef), `perf ${row.id}: referência JS passa (${ms(row.jsRef)}, limite ${row.info.limitMs})`);
    check(bad(row.jsNaive), `perf ${row.id}: naive JS reprovada (${ms(row.jsNaive)})`);
    if (row.pyRef) check(ok(row.pyRef), `perf ${row.id}: solução Python passa (${ms(row.pyRef)}, limite ${row.info.pyLimitMs})`);
    if (row.pyNaive) check(bad(row.pyNaive) && row.pyNaive.perf.every((t) => t.slow), `perf ${row.id}: naive Python reprovada por tempo (${ms(row.pyNaive)}, ${row.pyNaiveMs} ms no total)`);
  }
  check(r3.skipped.skipped === true && r3.info === null, "problema sem LC_PERF → { skipped: true } e perfInfo null");
  check(perfIds.length > 0, `${perfIds.length} problemas com teste de desempenho`);
  await b.close();

  // ------------------------------------------------------------ 2) offline
  console.log("2) offline (servidor desligado, CDN bloqueado)");
  srv.kill();
  await sleep(300);
  b = await launch(["--host-resolver-rules=MAP cdn.jsdelivr.net 127.0.0.1:9"], { profile });
  await b.send("Runtime.enable");
  await b.send("Page.enable");
  await b.send("Network.enable");
  await b.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await b.send("Page.navigate", { url: BASE });
  const loaded = await waitFor(b, "!!(window.LCRunner && window.LC_PATTERNS && window.LC_PATTERNS.length)");
  check(loaded, "app abre offline a partir do cache");
  if (loaded) {
    const r4 = await b.evaluate(`(async () => {
      const p = LC_PATTERNS.flatMap(x => x.problems).find(x => (window.LC_PY || {})[x.id]);
      const js = await LCRunner.run(p.solution, p);
      const py = await LCRunner.run(LC_PY[p.id].solution, p, { lang: 'py' });
      return { id: p.id, js: js.results && js.results.every(t => t.pass), py: py.results ? py.results.every(t => t.pass) : py.compileError, ui: !!document.querySelector('#view').children.length };
    })()`);
    check(r4.ui, "interface renderizou offline");
    check(r4.js === true, `JS roda offline (${r4.id})`);
    check(r4.py === true, `Python roda offline com Pyodide do cache (${r4.id})` + (r4.py === true ? "" : ": " + r4.py));
  }
  await b.close();

  // ------------------------------------------------------------ 3) file://
  console.log("3) file://");
  b = await launch();
  await b.send("Runtime.enable");
  await b.send("Page.enable");
  await b.send("Page.navigate", { url: "file://" + path.join(root, "index.html") });
  await waitFor(b, "!!window.LCRunner");
  const r5 = await b.evaluate(`(async () => {
    const p = LC_PATTERNS[0].problems[0];
    const js = await LCRunner.run(p.solution, p);
    const py = await LCRunner.run((LC_PY[p.id] || {}).solution || 'x', p, { lang: 'py' });
    const perf = LC_PERF[p.id] ? await LCRunner.runPerf(p.solution, p, { lang: 'js' }) : null;
    return { js: js.results && js.results.every(t => t.pass), py: py.compileError, status: LCRunner.pythonStatus(), perf: perf && (perf.skipped || perf.perf.every(t => t.pass)), sw: !!navigator.serviceWorker && !!(await navigator.serviceWorker.getRegistration().catch(() => null)) };
  })()`);
  check(r5.js, "JS funciona via file://");
  check(/http/.test(r5.py || "") && r5.status === "error", "Python via file:// → aviso claro: " + r5.py);
  check(r5.perf !== false, "runPerf JS funciona via file://");
  check(!r5.sw, "service worker não é registrado em file://");
  await b.close();

  if (pageErrors.length) console.log("Exceções na página:\n  " + pageErrors.join("\n  "));
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  if (failures.length) {
    console.log(`\n${failures.length} falha(s).`);
    process.exit(1);
  }
  console.log("\nExecutor + PWA OK ✔");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
