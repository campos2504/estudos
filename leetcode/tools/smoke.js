#!/usr/bin/env node
// Teste de ponta a ponta no Chrome headless: abre o app via file://, percorre todas as aulas
// (incluindo demos) e roda a solução de cada exercício pelo editor + Web Worker reais.
// Uso: node tools/smoke.js
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9300 + Math.floor(Math.random() * 500);
const url = "file://" + path.resolve(__dirname, "..", "index.html");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "lc-smoke-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  let targets;
  for (let i = 0; i < 50; i++) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      if (targets.some((t) => t.type === "page")) break;
    } catch {}
    await sleep(200);
  }
  const page = targets.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));

  let id = 0;
  const pending = new Map();
  const problems = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
    if (msg.method === "Runtime.exceptionThrown") problems.push("Exceção: " + JSON.stringify(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") problems.push("console.error: " + msg.params.args.map((a) => a.value || a.description).join(" "));
    // Via file:// o Chrome sempre bloqueia o manifest do PWA (CORS); isso é esperado e não é erro do app.
    const fileManifest = msg.method === "Log.entryAdded" && /manifest\.webmanifest/.test(msg.params.entry.text + (msg.params.entry.url || "")) && url.startsWith("file:");
    if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error" && !fileManifest) problems.push("Log: " + msg.params.entry.text + " " + (msg.params.entry.url || ""));
  };
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const i = ++id;
      pending.set(i, resolve);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
    return r.result.result.value;
  };

  await send("Runtime.enable");
  await send("Log.enable");
  await send("Page.enable");
  await send("Page.navigate", { url });
  await sleep(1500);

  const report = await evaluate(`(async () => {
    const extraChecks = ${extraChecks.toString()};
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    const out = { patterns: 0, steps: 0, problems: 0, failures: [] };
    const go = async (h) => { location.hash = h; await wait(30); };
    // Espera a execução terminar (testes + desempenho).
    const done = async () => { for (let k = 0; k < 1200; k++) { await wait(25); const r = document.querySelector('#results'); if (r && r.dataset.state === 'done') return r; } return null; };
    const setCode = (v) => { const ta = document.querySelector('#editor-mount textarea'); ta.value = v; ta.dispatchEvent(new Event('input')); };
    window.confirm = () => true;
    await go('#/'); if (!document.querySelector('.track-row')) out.failures.push('home sem trilha');
    for (const p of window.LC_PATTERNS) {
      out.patterns++;
      for (let i = 0; i < p.lesson.length; i++) {
        await go('#/p/' + p.id + '/aula/' + i);
        out.steps++;
        if (!document.querySelector('.lesson-step h2')) out.failures.push(p.id + ' aula ' + i + ' não renderizou');
        if (p.lesson[i].demo) {
          const stage = document.querySelector('.player-stage');
          if (!stage || !stage.innerHTML.trim()) { out.failures.push(p.id + ' demo ' + p.lesson[i].demo + ' vazia'); continue; }
          document.querySelector('[data-a=last]').click();
          if (!document.querySelector('.viz-note')) out.failures.push(p.id + ' demo sem nota no último frame');
        }
      }
      await go('#/p/' + p.id + '/ex');
      for (const prob of p.problems) {
        out.problems++;
        await go('#/p/' + p.id + '/ex/' + prob.id);
        const ta = document.querySelector('#editor-mount textarea');
        ta.value = prob.solution; ta.dispatchEvent(new Event('input'));
        document.querySelector('#btn-run').click();
        const res = await done();
        const summary = document.querySelector('.result-summary');
        if (!res || res.dataset.solved !== '1') out.failures.push(p.id + '/' + prob.id + ': ' + (summary ? summary.textContent.trim().replace(/\s+/g, ' ') : 'sem resultado') + ' ' + (document.querySelector('#results pre.error, #results .perf-err')?.textContent || ''));
      }
    }
    // Starter de um problema não deve travar e deve mostrar falha
    const first = window.LC_PATTERNS[0].problems[0];
    await go('#/p/' + window.LC_PATTERNS[0].id + '/ex/' + first.id);
    const ta = document.querySelector('#editor-mount textarea');
    ta.value = 'function ' + first.fn + '(){ while(true){} }'; ta.dispatchEvent(new Event('input'));
    document.querySelector('#btn-run').click();
    let s; for (let k = 0; k < 300; k++) { await wait(25); s = document.querySelector('#results pre.error'); if (s) break; }
    if (!s || !/Tempo esgotado/.test(s.textContent)) out.failures.push('timeout de loop infinito não funcionou');
    if (!document.querySelector('.diary-pick')) out.failures.push('falha sem seletor do diário de erros');

    await go('#/quiz'); if (document.querySelectorAll('.quiz-opt').length !== 4) out.failures.push('quiz sem 4 opções');
    await extraChecks(out, { wait, go, done, setCode });
    localStorage.clear();
    return out;
  })()`);

  ws.close();
  chrome.kill();
  await sleep(500);
  try {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {}

  console.log(`${report.patterns} padrões, ${report.steps} passos de aula, ${report.problems} exercícios testados no navegador.`);
  const all = [...report.failures, ...problems];
  if (all.length) {
    console.log(`\n${all.length} problema(s):\n` + all.join("\n"));
    process.exit(1);
  }
  console.log("Smoke test OK ✔");
}

// Checagens das telas de estudo ativo (executa dentro da página).
async function extraChecks(out, { wait, go, done, setCode }) {
  const fail = (m) => out.failures.push(m);
  const S = window.LCApp.state;
  const [p0] = window.LC_PATTERNS;
  const prob = p0.problems[0];
  const hasText = (t) => document.querySelector('#view').textContent.includes(t);

  // Navegação: sidebar e home com as novas entradas.
  await go('#/');
  const tools = [...document.querySelectorAll('.nav-foot a.nav-tool')].map((a) => a.getAttribute('href'));
  for (const h of ['#/revisao', '#/pratica', '#/entrevista', '#/erros', '#/quiz', '#/config']) if (!tools.includes(h)) fail('sidebar sem ' + h);
  if (document.querySelectorAll('.tool-row').length < 5) fail('home sem lista de treino');

  // Resolver agenda revisão.
  if (!S.srs[prob.id] || !S.srs[prob.id].due) fail('resolver não agendou revisão');

  // Revisão pendente aparece na lista e na sidebar.
  S.srs[prob.id].due = Date.now() - 2 * 86400000;
  await go('#/revisao');
  if (!document.querySelector('#rv-due .rv-row[data-id="' + prob.id + '"]')) fail('#/revisao sem item pendente');
  if (!(Number(document.querySelector('.nav-badge')?.dataset.due) >= 1)) fail('sidebar sem contador de revisão');

  // Revisão: código zerado, padrão oculto, pergunta de reconhecimento e avanço de intervalo.
  await go('#/revisao/' + prob.id);
  if (document.querySelector('#editor-mount textarea').value !== prob.starter) fail('revisão não abriu com o código inicial');
  if (hasText(p0.title)) fail('revisão revela o nome do padrão');
  if (document.querySelector('.nav-item.active')) fail('revisão destaca o padrão na sidebar');
  setCode(prob.solution);
  document.querySelector('#btn-run').click();
  await done();
  await wait(50);
  const opts = document.querySelectorAll('.recog .quiz-opt');
  if (opts.length !== 4) fail('revisão sem pergunta de reconhecimento');
  const recogBefore = S.recog.total;
  document.querySelector('.recog .quiz-opt[data-id="' + p0.id + '"]')?.click();
  if (S.recog.total !== recogBefore + 1) fail('reconhecimento não registrado');
  if (S.srs[prob.id].step !== 1) fail('revisão sem ajuda não avançou o intervalo (step=' + S.srs[prob.id].step + ')');

  // Prática mista: sorteio, padrão oculto, desistência com pergunta e solução.
  S.settings.practicePool = 'all';
  await go('#/pratica');
  document.querySelector('#btn-draw').click();
  await wait(60);
  if (!/^#\/pratica\/ex\//.test(location.hash)) fail('prática não sorteou exercício');
  const drawn = window.LCApp.findProblem(location.hash.split('/').pop());
  if (drawn && hasText(drawn.pattern.title)) fail('prática revela o padrão');
  document.querySelector('.subtabs [data-tab=sol]').click();
  document.querySelector('[data-give-up]').click();
  await wait(30);
  if (document.querySelectorAll('.recog .quiz-opt').length !== 4) fail('prática: desistir não perguntou o padrão');
  document.querySelector('.recog .quiz-opt').click();
  if (!document.querySelector('.solution .code-block')) fail('prática: solução não abriu após responder');

  // Diário de erros.
  await go('#/p/' + p0.id + '/ex/' + prob.id);
  setCode(prob.starter);
  document.querySelector('#btn-run').click();
  await done();
  const pick = document.querySelector('.diary-pick');
  if (!pick) fail('falha sem "Por que falhou?"');
  else {
    pick.querySelector('[data-cat="borda"]').click();
    pick.querySelector('input').value = 'nota de teste';
    pick.querySelector('[data-save-err]').click();
  }
  if (!S.errors.some((e) => e.cat === 'borda' && e.probId === prob.id && e.patternId === p0.id)) fail('erro não salvo no diário');
  await go('#/erros');
  if (!document.querySelector('.err-row') || !document.querySelector('.bar-row')) fail('#/erros sem lista ou estatísticas');

  // Linguagem: seletor presente e Python habilitado quando há LC_PY.
  await go('#/p/' + p0.id + '/ex/' + prob.id);
  const pyBtn = document.querySelector('.seg [data-lang=py]');
  if (!pyBtn) fail('editor sem seletor de linguagem');
  else if (window.LC_PY && window.LC_PY[prob.id] && pyBtn.disabled) fail('Python desabilitado com LC_PY presente');
  if (!document.querySelector('.mtabs')) fail('exercício sem abas do celular');

  // Explicar antes de codar.
  await go('#/config');
  if (!document.querySelector('#set-explain') || !document.querySelector('#btn-export')) fail('#/config incompleto');
  S.settings.explainFirst = true;
  await go('#/p/' + p0.id + '/ex/' + p0.problems[1].id);
  if (!document.querySelector('.ws-code form.plan') || document.querySelector('#editor-mount textarea')) fail('explicar antes de codar não bloqueou o editor');
  S.settings.explainFirst = false;

  // Entrevista simulada.
  await go('#/entrevista');
  document.querySelector('#iv-start').click();
  await wait(60);
  if (location.hash !== '#/entrevista/sessao') fail('entrevista não começou');
  if (!document.querySelector('#iv-time')) fail('entrevista sem cronômetro');
  if (document.querySelector('#editor-mount textarea')) fail('entrevista liberou o editor sem explicação');
  if (document.querySelector('.subtabs [data-tab=hints]')) fail('entrevista mostra dicas');
  const iv = S.interview;
  const f1 = window.LCApp.findProblem(iv.problems[0].id);
  if (hasText(f1.pattern.title)) fail('entrevista revela o padrão');
  const form = document.querySelector('form.plan');
  form.approach.value = 'Abordagem de teste com detalhes suficientes.';
  form.time.value = 'O(n)';
  form.space.value = 'O(1)';
  form.querySelector('button[type=submit]').click();
  await wait(30);
  if (!document.querySelector('#editor-mount textarea')) fail('entrevista: editor não liberado após explicar');
  setCode(f1.prob.solution);
  document.querySelector('#btn-run').click();
  await done();
  await wait(30);
  if (!S.interview.problems[0].solved) fail('entrevista: problema não marcado como resolvido');
  if (S.interview.problems[0].runs !== 1) fail('entrevista: execuções não contadas');
  window.LCApp.state.interview.idx = 1;
  await go('#/entrevista');
  await go('#/entrevista/sessao');
  document.querySelector('[data-finish]').click();
  await wait(60);
  if (location.hash !== '#/entrevista/h/0' || !document.querySelector('.kv')) fail('entrevista sem resumo');
  document.querySelector('.rubric [data-c=comunicacao] [data-v="3"]').click();
  if (!S.interviews[0] || S.interviews[0].self.comunicacao !== 3) fail('autoavaliação não salva');
  await go('#/entrevista');
  if (!document.querySelector('a.rv-row[href="#/entrevista/h/0"]')) fail('histórico de entrevistas vazio');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
