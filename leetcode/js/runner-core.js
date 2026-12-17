// Núcleo de execução dos testes. Roda dentro de um Web Worker no navegador
// (o código desta função é serializado com .toString()) e também no Node (tools/validate.js).
function LC_CORE_FACTORY() {
  class ListNode {
    constructor(val = 0, next = null) {
      this.val = val;
      this.next = next;
    }
  }

  class TreeNode {
    constructor(val = 0, left = null, right = null) {
      this.val = val;
      this.left = left;
      this.right = right;
    }
  }

  function arrayToList(arr) {
    const dummy = new ListNode();
    let cur = dummy;
    for (const v of arr || []) {
      cur.next = new ListNode(v);
      cur = cur.next;
    }
    return dummy.next;
  }

  function listToArray(head) {
    const out = [];
    let guard = 0;
    while (head && guard++ < 10000) {
      out.push(head.val);
      head = head.next;
    }
    if (guard > 10000) throw new Error("A lista parece ter um ciclo (mais de 10000 nós).");
    return out;
  }

  // Formato do LeetCode: level-order com null para filhos ausentes.
  function arrayToTree(arr) {
    if (!arr || !arr.length || arr[0] === null) return null;
    const root = new TreeNode(arr[0]);
    const queue = [root];
    let head = 0;
    let i = 1;
    while (head < queue.length && i < arr.length) {
      const node = queue[head++];
      if (i < arr.length && arr[i] !== null) {
        node.left = new TreeNode(arr[i]);
        queue.push(node.left);
      }
      i++;
      if (i < arr.length && arr[i] !== null) {
        node.right = new TreeNode(arr[i]);
        queue.push(node.right);
      }
      i++;
    }
    return root;
  }

  function treeToArray(root) {
    if (!root) return [];
    const out = [];
    const queue = [root];
    let head = 0;
    while (head < queue.length) {
      const node = queue[head++];
      if (node) {
        out.push(node.val);
        queue.push(node.left, node.right);
      } else {
        out.push(null);
      }
    }
    while (out.length && out[out.length - 1] === null) out.pop();
    return out;
  }

  function clone(v) {
    return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  }

  function convertIn(v, type) {
    if (type === "list") return arrayToList(v);
    if (type === "tree") return arrayToTree(v);
    return clone(v);
  }

  function convertOut(v, type) {
    if (type === "list") return listToArray(v);
    if (type === "tree") return treeToArray(v);
    return v;
  }

  function fmt(v) {
    if (v === undefined) return "undefined";
    if (typeof v === "string") return JSON.stringify(v);
    if (typeof v === "function") return "[função]";
    try {
      const s = JSON.stringify(v, (k, x) => (x instanceof Set ? [...x] : x instanceof Map ? Object.fromEntries(x) : x));
      return s === undefined ? String(v) : s;
    } catch {
      return String(v);
    }
  }

  const byJSON = (a, b) => {
    const x = JSON.stringify(a);
    const y = JSON.stringify(b);
    return x < y ? -1 : x > y ? 1 : 0;
  };

  function normalize(v, mode) {
    if (!Array.isArray(v)) return v;
    if (mode === "unordered") return [...v].sort(byJSON);
    if (mode === "unorderedNested") return v.map((x) => (Array.isArray(x) ? [...x].sort(byJSON) : x)).sort(byJSON);
    return v;
  }

  function floatEquals(a, b) {
    if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-5;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => floatEquals(x, b[i]));
    return JSON.stringify(a) === JSON.stringify(b);
  }

  function equals(actual, expected, mode) {
    if (mode === "float") return floatEquals(actual, expected);
    if (actual === undefined) return expected === undefined;
    return JSON.stringify(normalize(actual, mode)) === JSON.stringify(normalize(expected, mode));
  }

  function describeInput(spec, t) {
    if (spec.type === "design") {
      return t.ops.map((op, i) => `${op}(${(t.args[i] || []).map(fmt).join(", ")})`).join("\n");
    }
    const names = spec.params || [];
    return t.args.map((a, i) => `${names[i] || "arg" + (i + 1)} = ${fmt(a)}`).join(", ");
  }

  function runDesign(Cls, t) {
    const out = [];
    let obj = null;
    t.ops.forEach((op, i) => {
      const args = clone(t.args[i] || []);
      if (i === 0) {
        obj = new Cls(...args);
        out.push(null);
      } else {
        if (typeof obj[op] !== "function") throw new Error(`O método "${op}" não existe na classe.`);
        const r = obj[op](...args);
        out.push(r === undefined ? null : r);
      }
    });
    return out;
  }

  const now = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

  // Linha do erro no código do aluno, pela pilha (new Function soma 3 linhas: cabeçalho + "use strict").
  function lineOf(e, code) {
    const s = (e && e.stack) || "";
    const m = s.match(/<anonymous>:(\d+):\d+/) || s.match(/> Function:(\d+):\d+/) || s.match(/Function:(\d+):\d+/);
    const n = m ? +m[1] - 3 : 0;
    return n >= 1 && n <= code.split("\n").length ? ` (linha ${n})` : "";
  }

  // Executa o código nos testes informados sem julgar: devolve { outputs: [{ actual | error, logs, ms }] }.
  function execute(code, spec, tests) {
    const name = spec.type === "design" ? spec.className : spec.fn;
    const logs = [];
    const push = (prefix) => (...a) => {
      if (logs.length < 100) logs.push(prefix + a.map((x) => (typeof x === "string" ? x : fmt(x))).join(" "));
    };
    const fakeConsole = { log: push(""), info: push(""), debug: push(""), warn: push("⚠ "), error: push("✖ "), table: push("") };

    let target;
    try {
      target = new Function(
        "ListNode",
        "TreeNode",
        "console",
        `"use strict";\n${code}\n;return typeof ${name} !== "undefined" ? ${name} : undefined;`
      )(ListNode, TreeNode, fakeConsole);
    } catch (e) {
      return { compileError: `${e.name}: ${e.message}${e instanceof SyntaxError ? "" : lineOf(e, code)}` };
    }
    if (typeof target !== "function") {
      return { compileError: `Não encontrei "${name}". Mantenha o nome original da ${spec.type === "design" ? "classe" : "função"}.` };
    }

    const outputs = tests.map((t) => {
      logs.length = 0;
      const start = now();
      try {
        let actual;
        if (spec.type === "design") {
          actual = runDesign(target, t);
        } else {
          const types = spec.argTypes || [];
          const args = t.args.map((a, j) => convertIn(a, types[j]));
          let ret = target(...args);
          let outType = spec.returnType;
          if (spec.returnArg !== undefined) {
            ret = args[spec.returnArg];
            outType = types[spec.returnArg];
          }
          actual = convertOut(ret, outType);
        }
        // Normaliza para JSON puro (mesmo formato que o executor de Python devolve).
        const plain = actual === undefined ? undefined : JSON.parse(JSON.stringify(actual) ?? "null");
        return { actual: plain, logs: logs.slice(), ms: now() - start };
      } catch (e) {
        return { error: `${e && e.name ? e.name : "Erro"}: ${e && e.message ? e.message : e}${lineOf(e, code)}`, logs: logs.slice(), ms: now() - start };
      }
    });
    return { outputs };
  }

  // Compara saídas (de JS ou Python) com o esperado de cada teste.
  function judge(spec, tests, outputs) {
    return tests.map((t, i) => {
      const o = outputs[i] || { error: "Sem resultado" };
      const base = { input: describeInput(spec, t), expected: fmt(t.expected), logs: o.logs || [], ms: Math.round(o.ms || 0) };
      if (o.error) return Object.assign(base, { pass: false, error: o.error });
      return Object.assign(base, { pass: equals(o.actual, t.expected, spec.compare), actual: fmt(o.actual) });
    });
  }

  function runAll(code, spec) {
    const res = execute(code, spec, spec.tests);
    if (res.compileError) return res;
    return { results: judge(spec, spec.tests, res.outputs) };
  }

  // Testes de desempenho: entradas grandes; o esperado vem da solução de referência.
  // perfTests: [{ label, args } | { label, ops, args }]
  function expectedFromReference(refCode, spec, perfTests) {
    const ref = execute(refCode, spec, perfTests);
    if (ref.compileError) throw new Error("Solução de referência não compila: " + ref.compileError);
    return perfTests.map((t, i) => {
      const o = ref.outputs[i];
      if (o.error) throw new Error(`Solução de referência falhou no teste de desempenho ${i + 1}: ${o.error}`);
      return Object.assign({}, t, { expected: o.actual, refMs: o.ms });
    });
  }

  function judgePerf(spec, perfWithExpected, outputs, limitMs) {
    return perfWithExpected.map((t, i) => {
      const o = outputs[i] || { error: "Sem resultado" };
      const ms = Math.round(o.ms || 0);
      const base = { label: t.label || `Entrada grande ${i + 1}`, ms, refMs: Math.round(t.refMs || 0), limitMs };
      if (o.error) return Object.assign(base, { pass: false, error: o.error });
      if (!equals(o.actual, t.expected, spec.compare)) return Object.assign(base, { pass: false, wrong: true, error: "Resultado incorreto para a entrada grande." });
      if (ms > limitMs) return Object.assign(base, { pass: false, slow: true });
      return Object.assign(base, { pass: true });
    });
  }

  function runPerf(code, spec, perfTests, refCode, limitMs) {
    const withExpected = expectedFromReference(refCode, spec, perfTests);
    const res = execute(code, spec, withExpected);
    if (res.compileError) return res;
    return { perf: judgePerf(spec, withExpected, res.outputs, limitMs) };
  }

  // Gerador pseudoaleatório com semente (entradas de desempenho reprodutíveis).
  function seededRandom(seed) {
    let a = seed >>> 0;
    const rnd = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rnd.int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
    rnd.array = (n, lo, hi) => Array.from({ length: n }, () => rnd.int(lo, hi));
    rnd.string = (n, alphabet = "abcdefghijklmnopqrstuvwxyz") => Array.from({ length: n }, () => alphabet[Math.floor(rnd() * alphabet.length)]).join("");
    rnd.shuffle = (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
    return rnd;
  }

  return {
    runAll,
    execute,
    judge,
    runPerf,
    expectedFromReference,
    judgePerf,
    seededRandom,
    describeInput,
    arrayToList,
    listToArray,
    arrayToTree,
    treeToArray,
    ListNode,
    TreeNode,
  };
}

if (typeof module !== "undefined" && module.exports) module.exports = LC_CORE_FACTORY;
