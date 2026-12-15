// Executa o código do aluno isolado em Web Workers, com timeout (protege contra loops infinitos).
//  - JavaScript: um Worker novo por execução (Blob com LC_CORE_FACTORY); fallback na thread principal.
//  - Python: um Worker persistente com Pyodide + LC_PY_HARNESS; o julgamento é feito aqui, em JS,
//    com core.judge / core.judgePerf (mesmas regras para as duas linguagens).
//
// API (window.LCRunner):
//   run(code, problem, { lang: 'js' | 'py', onStatus })      → { compileError } | { results: [...] }
//   runPerf(code, problem, { lang, onStatus })                → { compileError } | { perf: [...] } | { skipped: true }
//   perfInfo(problem)                                          → null | { expected, limitMs, pyLimitMs, count }
//   pythonStatus()                                             → 'idle' | 'loading' | 'ready' | 'error'
//   preloadPython(onProgress)                                  → Promise
//   pythonAvailable()                                          → false quando aberto via file://
(function () {
  const JS_TIMEOUT_MS = 5000;
  const PY_TIMEOUT_MS = 10000;
  const PERF_SEED = 12345;
  // 0.27.x (Python 3.12) de propósito: nas versões com Python 3.13+ (0.28, 0.29, 314.x) liberar uma cadeia longa
  // de objetos (lista ligada/árvore com milhares de nós) estoura a pilha do JS e derruba o Pyodide
  // (github.com/pyodide/pyodide/issues/6626). Ao atualizar, rode tools/test-runner-browser.js.
  const PYODIDE_VERSION = "0.27.8";
  const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
  const SPEC_KEYS = ["type", "fn", "className", "params", "argTypes", "returnType", "returnArg", "compare"];

  const core = LC_CORE_FACTORY();
  const noop = () => {};

  function specOf(problem, withTests) {
    const spec = {};
    for (const k of SPEC_KEYS) if (problem[k] !== undefined) spec[k] = problem[k];
    if (withTests) spec.tests = problem.tests;
    return spec;
  }

  const errMsg = (e) => (e && e.message ? e.message : String(e));

  // ---------------------------------------------------------------- JavaScript

  const jsWorkerSource =
    LC_CORE_FACTORY.toString() +
    `
const core = LC_CORE_FACTORY();
self.onmessage = (e) => {
  const d = e.data;
  try {
    if (d.op === "expected") self.postMessage({ tests: core.expectedFromReference(d.ref, d.spec, d.tests) });
    else if (d.op === "perf") {
      const r = core.execute(d.code, d.spec, d.tests);
      self.postMessage(r.compileError ? r : { perf: core.judgePerf(d.spec, d.tests, r.outputs, d.limit) });
    } else self.postMessage(core.runAll(d.code, d.spec));
  } catch (err) {
    self.postMessage({ compileError: String(err && err.message ? err.message : err) });
  }
};`;

  let jsWorkerUrl = null;
  function newJsWorker() {
    if (!jsWorkerUrl) jsWorkerUrl = URL.createObjectURL(new Blob([jsWorkerSource], { type: "text/javascript" }));
    return new Worker(jsWorkerUrl);
  }

  // Envia uma mensagem a um worker e espera a resposta (ou o timeout / erro).
  function ask(worker, msg, timeoutMs) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ timeout: true }), timeoutMs);
      worker.onmessage = (e) => {
        clearTimeout(timer);
        resolve({ data: e.data });
      };
      worker.onerror = (e) => {
        clearTimeout(timer);
        e.preventDefault();
        resolve({ data: { compileError: e.message || "Erro ao executar o código." } });
      };
      worker.postMessage(msg);
    });
  }

  async function runJs(code, problem) {
    const spec = specOf(problem, true);
    let worker;
    try {
      worker = newJsWorker();
    } catch (e) {
      // Alguns navegadores bloqueiam workers em file://: roda na thread principal.
      return core.runAll(code, spec);
    }
    const r = await ask(worker, { code, spec }, JS_TIMEOUT_MS);
    worker.terminate();
    if (r.timeout) return { compileError: `Tempo esgotado (${JS_TIMEOUT_MS / 1000}s). Provável loop infinito ou solução lenta demais.` };
    return r.data;
  }

  // ---------------------------------------------------------------- Python (Pyodide)

  const pyWorkerSource = `
let lcRun = null;
self.onmessage = async (e) => {
  const d = e.data;
  if (d.type === "init") {
    try {
      self.postMessage({ type: "status", msg: "Baixando Python…" });
      const { loadPyodide } = await import(d.indexURL + "pyodide.mjs");
      const py = await loadPyodide({ indexURL: d.indexURL, stdout: () => {}, stderr: () => {} });
      self.postMessage({ type: "status", msg: "Inicializando…" });
      py.runPython(d.harness);
      lcRun = py.globals.get("lc_run");
      lcRun("def _w():\\n    return 1\\n", JSON.stringify({ fn: "_w" }), "[]");
      self.postMessage({ type: "ready", version: py.version });
    } catch (err) {
      self.postMessage({ type: "error", error: String(err && err.message ? err.message : err) });
    }
  } else if (d.type === "run") {
    let data;
    let fatal = false;
    try {
      data = JSON.parse(lcRun(d.code, d.spec, d.tests));
    } catch (err) {
      // PythonError tem .type; qualquer outro erro (ex.: estouro da pilha do JS) deixa o Pyodide inutilizável.
      fatal = !(err && err.type);
      const m = String(err && err.message ? err.message : err).trim().split("\\n");
      data = { compileError: fatal ? "O Python travou (" + m[m.length - 1] + "). Provável recursão profunda demais; tente uma versão iterativa. O Python será recarregado." : m[m.length - 1] || "Erro ao executar o Python." };
    }
    self.postMessage({ type: "result", id: d.id, data, fatal });
  }
};`;

  const py = {
    status: "idle",
    worker: null,
    ready: null, // Promise do carregamento atual
    listeners: new Set(),
    lastStatus: "",
    queue: Promise.resolve(),
    seq: 0,
    error: "",
  };

  const pythonAvailable = () => location.protocol === "http:" || location.protocol === "https:";
  const FILE_MSG =
    "O Python roda com Pyodide e precisa do app servido por http(s) (não funciona abrindo o index.html direto do disco). " +
    "Rode `node tools/serve.js` e abra http://localhost:8080, ou use a versão publicada/instalada do app.";

  function emit(msg) {
    py.lastStatus = msg;
    for (const fn of py.listeners) {
      try {
        fn(msg);
      } catch {}
    }
  }

  function killPython() {
    if (py.worker) py.worker.terminate();
    py.worker = null;
    py.ready = null;
    py.status = "idle";
  }

  function loadPython() {
    if (!pythonAvailable()) {
      py.status = "error";
      py.error = FILE_MSG;
      return Promise.reject(new Error(FILE_MSG));
    }
    if (py.ready) return py.ready;
    py.status = "loading";
    py.ready = new Promise((resolve, reject) => {
      let worker;
      try {
        const url = URL.createObjectURL(new Blob([pyWorkerSource], { type: "text/javascript" }));
        // Module worker + import de pyodide.mjs: funciona na 0.27 e é o único modo suportado nas versões novas.
        worker = new Worker(url, { type: "module" });
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } catch (e) {
        py.status = "error";
        py.ready = null;
        reject(new Error("Este navegador não permitiu criar o Worker do Python: " + errMsg(e)));
        return;
      }
      py.worker = worker;
      worker.onmessage = (e) => {
        const d = e.data;
        if (d.type === "status") emit(d.msg);
        else if (d.type === "ready") {
          py.status = "ready";
          py.version = d.version;
          worker.onmessage = null;
          emit("Python pronto.");
          resolve();
        } else if (d.type === "error") {
          fail(d.error);
        }
      };
      worker.onerror = (e) => {
        e.preventDefault();
        fail(e.message || "erro desconhecido");
      };
      function fail(m) {
        worker.terminate();
        py.worker = null;
        py.ready = null;
        py.status = "error";
        py.error = m;
        reject(new Error("Não foi possível carregar o Python (" + m + "). O primeiro uso precisa de internet para baixar o Pyodide."));
      }
      emit("Baixando Python…");
      worker.postMessage({ type: "init", indexURL: PYODIDE_URL, harness: LC_PY_HARNESS });
    });
    py.ready.catch(noop);
    return py.ready;
  }

  async function ensurePython(onStatus) {
    const fn = onStatus || noop;
    if (py.status === "loading" && py.lastStatus) fn(py.lastStatus);
    py.listeners.add(fn);
    try {
      await loadPython();
    } finally {
      py.listeners.delete(fn);
    }
  }

  // Executa lc_run no worker persistente. Resolve com { data } ou { timeout: true }.
  function execPython(code, spec, tests, timeoutMs, onStatus) {
    const job = py.queue.then(async () => {
      await ensurePython(onStatus);
      const worker = py.worker;
      const id = ++py.seq;
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          killPython();
          (onStatus || noop)("Tempo esgotado: o Python será recarregado…");
          // Recarrega em segundo plano para a próxima execução.
          loadPython().catch(noop);
          resolve({ timeout: true });
        }, timeoutMs);
        worker.onmessage = (e) => {
          if (e.data.type !== "result" || e.data.id !== id) return;
          clearTimeout(timer);
          worker.onmessage = null;
          if (e.data.fatal) {
            killPython();
            loadPython().catch(noop);
          }
          resolve({ data: e.data.data });
        };
        worker.onerror = (e) => {
          e.preventDefault();
          clearTimeout(timer);
          killPython();
          resolve({ data: { compileError: "O Python travou: " + (e.message || "erro desconhecido") + ". Ele será recarregado." } });
        };
        worker.postMessage({ type: "run", id, code, spec: JSON.stringify(spec), tests: JSON.stringify(tests) });
      });
    });
    py.queue = job.catch(noop);
    return job;
  }

  async function runPy(code, problem, onStatus) {
    if (!pythonAvailable()) return { compileError: FILE_MSG };
    const spec = specOf(problem);
    const tests = problem.tests;
    let r;
    try {
      r = await execPython(code, spec, tests, PY_TIMEOUT_MS, onStatus);
    } catch (e) {
      return { compileError: errMsg(e) };
    }
    if (r.timeout) return { compileError: `Tempo esgotado (${PY_TIMEOUT_MS / 1000}s). Provável loop infinito ou solução lenta demais. O Python foi reiniciado.` };
    if (r.data.compileError) return { compileError: r.data.compileError };
    return { results: core.judge(spec, tests, r.data.outputs) };
  }

  // ---------------------------------------------------------------- Desempenho

  const perfCache = new Map();
  function perfTestsOf(problem) {
    const entry = window.LC_PERF && window.LC_PERF[problem.id];
    if (!entry || typeof entry.tests !== "function") return null;
    return entry.tests(core.seededRandom(PERF_SEED));
  }

  function perfInfo(problem) {
    const entry = problem && window.LC_PERF && window.LC_PERF[problem.id];
    if (!entry) return null;
    if (!perfCache.has(problem.id)) {
      let count = 0;
      try {
        count = (perfTestsOf(problem) || []).length;
      } catch {}
      perfCache.set(problem.id, count);
    }
    return { expected: entry.expected, limitMs: entry.limitMs || 1000, pyLimitMs: entry.pyLimitMs || 4000, count: perfCache.get(problem.id) };
  }

  function slowResults(tests, limitMs, timeoutMs) {
    return tests.map((t, i) => ({
      label: t.label || `Entrada grande ${i + 1}`,
      ms: timeoutMs,
      refMs: Math.round(t.refMs || 0),
      limitMs,
      pass: false,
      slow: true,
      timedOut: true,
      error: `Interrompido após ${(timeoutMs / 1000).toFixed(0)} s (limite: ${limitMs} ms).`,
    }));
  }

  async function runPerf(code, problem, opts) {
    const o = opts || {};
    const lang = o.lang === "py" ? "py" : "js";
    const onStatus = o.onStatus || noop;
    const entry = window.LC_PERF && window.LC_PERF[problem.id];
    if (!entry) return { skipped: true };
    if (lang === "py" && !pythonAvailable()) return { compileError: FILE_MSG };

    const limit = lang === "py" ? entry.pyLimitMs || 4000 : entry.limitMs || 1000;
    const timeoutMs = Math.max(limit * 3, 4000);
    const spec = specOf(problem);

    let tests;
    try {
      tests = perfTestsOf(problem);
    } catch (e) {
      return { compileError: "Erro ao gerar as entradas de desempenho: " + errMsg(e) };
    }

    onStatus("Gerando entradas grandes…");
    let worker = null;
    try {
      worker = newJsWorker();
    } catch {}

    // 1) Esperado, a partir da solução de referência em JS.
    let withExpected;
    if (worker) {
      const r = await ask(worker, { op: "expected", ref: problem.solution, spec, tests }, 20000);
      if (r.timeout || r.data.compileError) {
        worker.terminate();
        return { compileError: "Erro interno nos testes de desempenho: " + (r.timeout ? "a referência demorou demais." : r.data.compileError) };
      }
      withExpected = r.data.tests;
    } else {
      try {
        withExpected = core.expectedFromReference(problem.solution, spec, tests);
      } catch (e) {
        return { compileError: "Erro interno nos testes de desempenho: " + errMsg(e) };
      }
    }

    // 2) Código do aluno.
    if (lang === "js") {
      onStatus("Rodando as entradas grandes…");
      if (!worker) {
        const r = core.execute(code, spec, withExpected);
        return r.compileError ? r : { perf: core.judgePerf(spec, withExpected, r.outputs, limit) };
      }
      const r = await ask(worker, { op: "perf", code, spec, tests: withExpected, limit }, timeoutMs);
      worker.terminate();
      if (r.timeout) return { perf: slowResults(withExpected, limit, timeoutMs) };
      return r.data;
    }

    if (worker) worker.terminate();
    let r;
    try {
      r = await execPython(code, spec, withExpected, timeoutMs, (m) => onStatus(m));
    } catch (e) {
      return { compileError: errMsg(e) };
    }
    if (r.timeout) return { perf: slowResults(withExpected, limit, timeoutMs) };
    if (r.data.compileError) return { compileError: r.data.compileError };
    return { perf: core.judgePerf(spec, withExpected, r.data.outputs, limit) };
  }

  // ---------------------------------------------------------------- API

  function run(code, problem, opts) {
    const o = opts || {};
    if (o.lang === "py") return runPy(code, problem, o.onStatus);
    return runJs(code, problem);
  }

  function preloadPython(onProgress) {
    return ensurePython(onProgress);
  }

  window.LCRunner = {
    run,
    runPerf,
    perfInfo,
    pythonStatus: () => (!pythonAvailable() ? "error" : py.status),
    pythonAvailable,
    preloadPython,
    pyodideVersion: PYODIDE_VERSION,
    pyodideURL: PYODIDE_URL,
  };
})();
