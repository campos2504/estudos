#!/usr/bin/env node
/* Teste de ponta a ponta no Chrome headless via DevTools Protocol (WebSocket nativo do Node).
   Sobe tools/serve.js, visita todas as rotas em celular (390x844) e desktop (1440x900) checando
   erros de console e overflow horizontal, executa os fluxos principais (história, prática sem
   microfone, simulada, revisão, exportar/importar), confere o service worker e o funcionamento
   offline, e salva screenshots.
   Uso: node tools/verificar.js [--shots=DIR]   (padrão das screenshots: $TMPDIR)
   Sobre o microfone: no Chrome headless o getUserMedia real fica sem resposta (nem com
   --use-fake-device-for-media-stream no macOS). O teste usa esse comportamento real para checar o
   aviso e o cancelamento, simula os erros do navegador (sem dispositivo, negado, ocupado, sem suporte)
   e grava de verdade com MediaRecorder a partir de um stream sintético do Web Audio. */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FAKE_MIC = false;
const SHOTS = (process.argv.find((a) => a.startsWith('--shots=')) || '').slice(8) || process.env.SHOTS || os.tmpdir();
const HTTP_PORT = 8600 + Math.floor(Math.random() * 300);
const CDP_PORT = 9600 + Math.floor(Math.random() * 300);
const BASE = `http://localhost:${HTTP_PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true };
const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false };

const failures = [];
const consoleProblems = [];
const fail = (m) => { failures.push(m); console.log('  FALHA ' + m); };
const ok = (m) => console.log('  ok ' + m);

async function main() {
  const server = spawn(process.execPath, [path.join(ROOT, 'tools/serve.js'), String(HTTP_PORT)], { stdio: 'ignore' });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bh-verif-'));
  const flags = ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check'];
  flags.push('--autoplay-policy=no-user-gesture-required');
  const chrome = spawn(CHROME, flags.concat(['about:blank']), { stdio: 'ignore' });
  let serverAlive = true;
  const stopAll = async () => {
    try { chrome.kill(); } catch (e) {}
    if (serverAlive) try { server.kill(); } catch (e) {}
    await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) {}
  };

  try {
    let targets = [];
    for (let i = 0; i < 60; i++) {
      try { targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json(); if (targets.some((t) => t.type === 'page')) break; } catch (e) {}
      await sleep(200);
    }
    for (let i = 0; i < 30; i++) { try { await fetch(BASE); break; } catch (e) { await sleep(150); } }
    const page = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    const pending = new Map();
    ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
      if (msg.method === 'Runtime.exceptionThrown') consoleProblems.push('Exceção: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
      if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'warning' || msg.params.type === 'warn')) consoleProblems.push('console.' + msg.params.type + ': ' + msg.params.args.map((a) => a.value || a.description).join(' '));
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error' && !(allowOffline && /ERR_CONNECTION_REFUSED|Failed to load resource/.test(msg.params.entry.text))) consoleProblems.push('Log: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
      if (msg.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
    };
    let allowOffline = false;
    const send = (method, params = {}) => new Promise((resolve) => { const i = ++id; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });
    const evaluate = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.result && r.result.exceptionDetails) throw new Error('evaluate: ' + JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
      return r.result.result.value;
    };
    const setViewport = async (v) => {
      await send('Emulation.setDeviceMetricsOverride', v);
      await send('Emulation.setTouchEmulationEnabled', { enabled: v.mobile, maxTouchPoints: v.mobile ? 5 : 1 });
    };
    const shot = async (name, full) => {
      const params = { format: 'png' };
      if (full) {
        const h = await evaluate('Math.ceil(document.documentElement.scrollHeight)');
        const w = await evaluate('window.innerWidth');
        params.captureBeyondViewport = true;
        params.clip = { x: 0, y: 0, width: w, height: Math.min(h, 6000), scale: 1 };
      }
      const r = await send('Page.captureScreenshot', params);
      const file = path.join(SHOTS, `bh-${name}.png`);
      fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
      return file;
    };
    const go = async (hash, wait = 90) => { await evaluate(`location.hash = ${JSON.stringify(hash)}; 1`); await sleep(wait); };
    const setTheme = (t) => evaluate(`document.documentElement.setAttribute('data-theme', '${t}'); localStorage.setItem('bh-theme', '${t}'); 1`);

    await send('Runtime.enable');
    await send('Log.enable');
    await send('Page.enable');
    await send('Network.enable');
    await send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});
    await setViewport(MOBILE);
    await send('Page.navigate', { url: BASE });
    await sleep(1200);

    // ---------- Service worker ----------
    console.log('Service worker');
    const swReady = await evaluate(`Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(r => setTimeout(() => r(false), 8000))])`);
    swReady ? ok('registrado e ativo') : fail('service worker não ficou ativo');
    await send('Page.reload', { ignoreCache: false });
    await sleep(1200);
    const controlled = await evaluate('!!navigator.serviceWorker.controller');
    controlled ? ok('página controlada pelo SW após reload') : fail('página não está sob controle do SW');
    const cached = await evaluate(`caches.keys().then(async ks => { let n = 0; for (const k of ks) n += (await (await caches.open(k)).keys()).length; return n; })`);
    cached >= 20 ? ok(`${cached} arquivos em cache`) : fail(`só ${cached} arquivos em cache`);
    const manifestOk = await evaluate(`fetch('manifest.webmanifest').then(r => r.headers.get('content-type'))`);
    /manifest\+json/.test(manifestOk) ? ok('manifest com MIME ' + manifestOk) : fail('MIME do manifest: ' + manifestOk);

    // ---------- Rotas ----------
    const routes = await evaluate(`(() => {
      const r = ['#/', '#/aulas', '#/perguntas', '#/historias', '#/historia/nova', '#/historia/nova/conflito,falha', '#/matriz', '#/revisao', '#/pratica', '#/pratica/con-01', '#/simulada', '#/historico', '#/dados', '#/perguntas/lp/OW', '#/perguntas/cat/etica', '#/nao-existe'];
      BH.LESSONS.forEach(l => l.steps.forEach((s, k) => r.push('#/aula/' + l.id + '/' + k)));
      BH.QUESTIONS.forEach(q => r.push('#/pergunta/' + q.id));
      return r;
    })()`);
    const overflowCheck = `(() => {
      const W = window.innerWidth;
      const doc = document.documentElement.scrollWidth;
      if (doc <= W) return null;
      const bad = [];
      document.querySelectorAll('#app *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.right > W + 1 && r.width > 0) {
          let p = el.parentElement, clipped = false;
          while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { clipped = true; break; } p = p.parentElement; }
          if (!clipped) bad.push(el.tagName.toLowerCase() + '.' + [...el.classList].join('.') + ' right=' + Math.round(r.right));
        }
      });
      return 'scrollWidth ' + doc + ' > ' + W + ': ' + bad.slice(0, 4).join(', ');
    })()`;
    for (const [label, vp] of [['celular', MOBILE], ['desktop', DESKTOP]]) {
      console.log(`Rotas (${label}, ${vp.width}x${vp.height})`);
      await setViewport(vp);
      let n = 0;
      for (const theme of ['dark', 'light']) {
        await setTheme(theme);
        const list = theme === 'dark' ? routes : routes.filter((r) => !r.startsWith('#/pergunta/') || r.endsWith('-01'));
        for (const r of list) {
          const before = consoleProblems.length;
          await go(r, 40);
          const res = await evaluate(`({ html: document.querySelector('#app .view')?.innerHTML.length || 0, ov: ${overflowCheck} })`);
          if (res.html < 50) fail(`${label} ${theme} ${r}: view vazia`);
          if (res.ov) fail(`${label} ${theme} ${r}: overflow horizontal: ${res.ov}`);
          if (consoleProblems.length > before) fail(`${label} ${theme} ${r}: ${consoleProblems.slice(before).join(' | ')}`);
          n++;
        }
      }
      ok(`${n} visitas sem erro${failures.length ? ' (ver falhas acima)' : ''}`);
    }
    await setTheme('dark');

    // ---------- Fluxos (celular) ----------
    await setViewport(MOBILE);
    await evaluate('window.confirm = () => true; 1');
    console.log('Fluxo: criar história');
    await go('#/historia/nova/conflito');
    const story = await evaluate(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const set = (sel, v) => { const el = document.querySelector(sel); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
      set('#sf-title', 'Discordância sobre reescrever o serviço de pagamentos');
      set('#sf-situacao', 'Em 2023 o serviço de pagamentos tinha 3 incidentes graves por mês e um colega sênior propôs reescrever tudo.');
      set('#sf-tarefa', 'Eu era responsável técnico pelo serviço e precisava reduzir os incidentes sem parar as entregas.');
      set('#sf-acao', 'Nós discutimos e nós decidimos juntos.');
      await wait(50);
      const hintNos = [...document.querySelectorAll('[data-field=acao] .hints li')].map(li => li.textContent).join(' | ');
      set('#sf-acao', 'Eu discordava da reescrita porque congelaria melhorias por seis meses. Levantei os incidentes dos últimos 12 meses e mostrei que 70% vinham de dois módulos. Conversei com ele em particular para entender a preocupação, que era a falta de testes, e incluí testes de contrato no plano. Propus isolar os dois módulos primeiro, com entregas a cada duas semanas.');
      set('#sf-resultado', 'Ficou bem melhor.');
      await wait(30);
      const hintNum = [...document.querySelectorAll('[data-field=resultado] .hints li')].map(li => li.textContent).join(' | ');
      set('#sf-resultado', 'Em 10 semanas os incidentes caíram de 3 para menos de 1 por mês, e a reescrita deixou de ser necessária.');
      set('#sf-aprendizado', 'Aprendi a levar dados antes de discordar e a perguntar o que está por trás da posição do outro.');
      document.querySelector('#sf-comps [data-c=influencia]').click();
      document.querySelector('#sf-lps [data-l=HB]').click();
      document.querySelector('#sf-draft').click();
      await wait(30);
      const curta = document.querySelector('#sf-curta').value;
      const words = document.querySelector('#t-words').textContent;
      document.querySelector('#sf-save').click();
      await wait(250);
      const d = JSON.parse(localStorage.getItem('bh-estudo-v1'));
      return { hintNos, hintNum, curta: curta.length, words, n: d.stories.length, s: d.stories[0], hash: location.hash };
    })()`);
    /Use "eu"/.test(story.hintNos) ? ok('dica "use eu" exibida') : fail('dica "use eu" ausente: ' + story.hintNos);
    /número/.test(story.hintNum) ? ok('dica "inclua um número" exibida') : fail('dica de número ausente: ' + story.hintNum);
    story.curta > 50 ? ok('rascunho da versão curta gerado') : fail('rascunho da versão curta vazio');
    story.n === 1 && story.s.comps.join() === 'conflito,influencia' && story.s.lps.join() === 'HB' && story.s.srs ? ok(`história salva (${story.words} palavras, comps ${story.s.comps}, revisão agendada)`) : fail('história não salva corretamente: ' + JSON.stringify(story).slice(0, 300));
    /#\/historia\//.test(story.hash) && !/nova/.test(story.hash) ? ok('redirecionou para a edição') : fail('hash após salvar: ' + story.hash);
    await shot('fluxo-editor-celular', false);

    await go('#/matriz');
    const mx = await evaluate(`({ on: document.querySelectorAll('.matrix .cell-on').length, gaps: document.querySelector('.callout.warn')?.textContent || '' })`);
    mx.on >= 3 && /nenhuma história de falha/.test(mx.gaps) ? ok('matriz mostra cobertura e lacunas') : fail('matriz: ' + JSON.stringify(mx));
    await go('#/pergunta/con-01');
    (await evaluate(`!!document.querySelector('.story-pick')`)) ? ok('pergunta de conflito sugere a história') : fail('sugestão de história ausente');

    console.log('Fluxo: prática' + (FAKE_MIC ? ' (microfone falso)' : ' (sem microfone)'));
    await go('#/pratica');
    // Sem microfone: no Chrome headless o pedido real de microfone fica sem resposta, como um aviso
    // de permissão ignorado. O app avisa após 6 s e permite cancelar; a prática segue sem gravação.
    const pr = await evaluate(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      document.querySelector('#p-go').click();
      await wait(80);
      const q = document.querySelector('#a-q')?.textContent;
      const recBtn = document.querySelector('.rec-btn');
      let recMsg = document.querySelector('.rec-msg')?.textContent || '', waitMsg = '', cancelMsg = '';
      if (recBtn) {
        recBtn.click();
        for (let i = 0; i < 75; i++) { await wait(100); recMsg = document.querySelector('.rec-msg').textContent; if (!/Pedindo/.test(recMsg)) break; }
        if (/Ainda sem resposta/.test(recMsg)) { waitMsg = recMsg; recBtn.click(); await wait(50); cancelMsg = document.querySelector('.rec-msg').textContent; }
      }
      const recording = !!document.querySelector('.rec.recording');
      if (!recording) document.querySelector('#a-start').click();
      await wait(1300);
      document.querySelector('#a-done').click();
      for (let i = 0; i < 40; i++) { await wait(100); if (document.querySelector('#e-save')) break; }
      const hasPlayer = !!document.querySelector('#e-player');
      const boxes = [...document.querySelectorAll('[data-k]')];
      boxes.slice(0, 4).forEach(b => { b.checked = true; b.dispatchEvent(new Event('change')); });
      const score = document.querySelector('#e-score').textContent;
      document.querySelector('#e-notes').value = 'Faltou o número no resultado.';
      document.querySelector('#e-save').click();
      await wait(80);
      const d = JSON.parse(localStorage.getItem('bh-estudo-v1'));
      let clips = 0;
      try { clips = (await BH.audio.list()).length; } catch (e) { clips = -1; }
      return { q, recMsg, waitMsg, cancelMsg, recording, hasPlayer, score, n: d.practices.length, p: d.practices[0], next: !!document.querySelector('#s-next'), clips };
    })()`);
    pr.q ? ok('pergunta sorteada: ' + pr.q.slice(0, 60)) : fail('nenhuma pergunta sorteada');
    if (FAKE_MIC) {
      pr.recording && pr.hasPlayer && pr.clips >= 1 && pr.p.audio ? ok(`gravação feita e salva no IndexedDB (${pr.clips} clipe)`) : fail('gravação com microfone falso falhou: ' + JSON.stringify(pr).slice(0, 300));
    } else {
      // O headless ora deixa o pedido real pendente, ora o nega na hora: os dois desfechos precisam ser tratados.
      if (/Ainda sem resposta/.test(pr.waitMsg)) /cancelado/.test(pr.cancelMsg) && !pr.recording ? ok('pedido real de microfone sem resposta: aviso após 6 s e cancelamento') : fail('cancelar pedido: ' + JSON.stringify(pr).slice(0, 300));
      else !pr.recording && /negada|Nenhum microfone|em uso|Não foi possível/.test(pr.recMsg) ? ok('pedido real de microfone recusado e tratado: "' + pr.recMsg.slice(0, 60) + '"') : fail('pedido real: ' + JSON.stringify(pr).slice(0, 300));
      // Erros reais do navegador, simulados na página: sem dispositivo, permissão negada, sem suporte.
      const cases = [
        ['sem dispositivo', "navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Requested device not found', 'NotFoundError'))", /Nenhum microfone/],
        ['permissão negada', "navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))", /negada/],
        ['microfone ocupado', "navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Could not start audio source', 'NotReadableError'))", /em uso/],
        ['sem MediaRecorder', 'delete window.MediaRecorder', /não suporta gravação/],
      ];
      for (const [label, stub, re] of cases) {
        await go('#/');
        await evaluate(stub + '; 1');
        await go('#/pratica/con-01');
        const r = await evaluate(`(async () => {
          const wait = ms => new Promise(r => setTimeout(r, ms));
          const b = document.querySelector('.rec-btn'); if (b) b.click();
          await wait(120);
          document.querySelector('#a-start').click(); await wait(300);
          const running = document.querySelector('.timer-clock').textContent;
          return { m: document.querySelector('.rec-msg').textContent, btn: !!b, running, done: !!document.querySelector('#a-done') };
        })()`);
        re.test(r.m) && r.done ? ok(`${label}: "${r.m.slice(0, 70)}"`) : fail(`${label}: ${JSON.stringify(r)}`);
      }
      await send('Page.reload', {});
      await sleep(900);
      await evaluate('window.confirm = () => true; 1');
      // Gravação real: MediaRecorder sobre um stream sintético (oscilador), salva no IndexedDB.
      await go('#/');
      await evaluate(`navigator.mediaDevices.getUserMedia = async () => {
        const ctx = new AudioContext(); const osc = ctx.createOscillator(); const dest = ctx.createMediaStreamDestination();
        osc.frequency.value = 440; osc.connect(dest); osc.start(); return dest.stream;
      }; 1`);
      await go('#/pratica/apr-01');
      const rec = await evaluate(`(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        document.querySelector('.rec-btn').click();
        await wait(200);
        const recording = !!document.querySelector('.rec.recording');
        const timerOn = document.querySelector('#a-start').textContent;
        await wait(1600);
        const msgBefore = document.querySelector('.rec-msg').textContent;
        document.querySelector('#a-done').click();
        for (let i = 0; i < 40; i++) { await wait(100); if (document.querySelector('#e-save')) break; }
        await wait(300);
        const audioEl = document.querySelector('#e-player audio');
        const clips = await BH.audio.list();
        const clip = clips.find(c => c.id.startsWith('p-'));
        document.querySelector('#e-save').click();
        await wait(80);
        const prs = JSON.parse(localStorage.getItem('bh-estudo-v1')).practices;
        location.hash = '#/historico'; await wait(120);
        const ouvir = document.querySelector('[data-play]');
        if (ouvir) ouvir.click();
        await wait(300);
        const histAudio = !!document.querySelector('#h-list .clip audio');
        return { msgBefore, recording, timerOn, player: !!(audioEl && audioEl.src.startsWith('blob:')), size: clip ? clip.size : 0, type: clip ? clip.type : '', saved: prs[prs.length - 1].audio, histAudio };
      })()`);
      rec.recording && rec.player && rec.size > 500 && rec.saved && rec.histAudio ? ok(`gravação real: ${rec.size} bytes (${rec.type}) no IndexedDB, player na avaliação e no histórico; cronômetro iniciou junto ("${rec.timerOn}")`) : fail('gravação: ' + JSON.stringify(rec));
      await send('Page.reload', {});
      await sleep(900);
      await evaluate('window.confirm = () => true; 1');
    }
    pr.n === 1 && pr.p.score === 7 && pr.p.notes && pr.next ? ok(`prática salva (nota ${pr.p.score}/10, ${pr.p.dur}s)`) : fail('prática não salva: ' + JSON.stringify(pr).slice(0, 300));

    console.log('Fluxo: entrevista simulada');
    await go('#/simulada');
    const mk = await evaluate(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      document.querySelector('[data-len="45"]').click();
      document.querySelector('#m-go').click();
      await wait(60);
      const seen = [];
      for (let i = 0; i < 20; i++) {
        const lab = document.querySelector('.mock-top .eyebrow')?.textContent;
        if (!lab) break;
        seen.push(lab.split('·')[0].trim());
        document.querySelector('#m-start').click();
        await wait(120);
        document.querySelector('#m-next').click();
        for (let k = 0; k < 30; k++) { await wait(50); const l2 = document.querySelector('.mock-top .eyebrow')?.textContent; if (l2 !== lab || document.querySelector('#r-save')) break; }
        if (document.querySelector('#r-save')) break;
      }
      document.querySelectorAll('.rate').forEach((g, i) => g.querySelector('[data-r="' + (3 + (i % 3)) + '"]').click());
      const avg = document.querySelector('#r-avg').textContent;
      document.querySelector('#r-save').click();
      await wait(120);
      const d = JSON.parse(localStorage.getItem('bh-estudo-v1'));
      return { seen, avg, n: d.mocks.length, items: d.mocks[0]?.items.length, hash: location.hash, first: d.mocks[0]?.items[0].text, last: d.mocks[0]?.items.slice(-1)[0].text };
    })()`);
    const mains = mk.seen.filter((s) => s !== 'Follow-up').length;
    mains === 6 && mk.seen[0] === 'Abertura' && mk.seen[mk.seen.length - 1] === 'Encerramento' && mk.seen.includes('Follow-up') ? ok(`sequência: ${mk.seen.join(' > ')}`) : fail('sequência da simulada: ' + mk.seen.join(' > '));
    mk.n === 1 && /simulada\/r\//.test(mk.hash) ? ok(`relatório salvo (média ${mk.avg}, ${mk.items} respostas)`) : fail('relatório: ' + JSON.stringify(mk));
    /yourself|sobre você/.test(mk.first) && /questions for us|pergunta para nós/.test(mk.last) ? ok('abre com Tell me about yourself e fecha com Do you have any questions for us') : fail('abertura/encerramento: ' + mk.first + ' / ' + mk.last);

    console.log('Fluxo: revisão espaçada');
    const rv = await evaluate(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      BH.store.data.stories[0].srs.due = Date.now() - 1000; BH.store.save();
      location.hash = '#/'; await wait(80);
      const homeDue = [...document.querySelectorAll('.metrics a')].find(a => /revis/.test(a.textContent))?.querySelector('b').textContent;
      const badge = document.querySelector('.tabbar [data-due]').textContent;
      location.hash = '#/revisao/' + BH.store.data.stories[0].id; await wait(80);
      document.querySelector('#rv-start').click(); await wait(300);
      document.querySelector('#rv-good').click(); await wait(80);
      const s = JSON.parse(localStorage.getItem('bh-estudo-v1')).stories[0];
      return { homeDue, badge, step: s.srs.step, days: Math.round((s.srs.due - Date.now()) / 86400000) };
    })()`);
    rv.homeDue === '1' && rv.badge === '1' ? ok('home e barra mostram 1 revisão pendente') : fail('contador de revisão: ' + JSON.stringify(rv));
    rv.step === 1 && rv.days >= 2 && rv.days <= 3 ? ok(`"ensaiei bem" reagendou para ~3 dias`) : fail('reagendamento: ' + JSON.stringify(rv));

    console.log('Fluxo: exportar e importar');
    await go('#/dados');
    const io = await evaluate(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      document.querySelector('#d-export').click();
      const exported = JSON.parse(BH.store.exportJSON());
      const before = exported.data.stories.length;
      exported.data.stories.push(Object.assign({}, exported.data.stories[0], { id: 'importada-1', title: 'História importada' }));
      const file = new File([JSON.stringify(exported)], 'backup.json', { type: 'application/json' });
      const dt = new DataTransfer(); dt.items.add(file);
      const input = document.querySelector('#d-file');
      input.files = dt.files; input.dispatchEvent(new Event('change'));
      await wait(250);
      const msg = document.querySelector('#d-msg').textContent;
      const after = JSON.parse(localStorage.getItem('bh-estudo-v1')).stories.length;
      const bad = new File(['nada'], 'x.json'); const dt2 = new DataTransfer(); dt2.items.add(bad);
      input.files = dt2.files; input.dispatchEvent(new Event('change'));
      await wait(150);
      const badMsg = document.querySelector('#d-msg').textContent;
      return { before, after, msg, badMsg, app: exported.app };
    })()`);
    io.app === 'estudo-comportamental' && io.after === io.before + 1 && /Mesclado: 1 hist/.test(io.msg) ? ok('exportou e importou (mesclar): ' + io.msg) : fail('import/export: ' + JSON.stringify(io));
    /JSON/.test(io.badMsg) ? ok('arquivo inválido rejeitado: ' + io.badMsg) : fail('arquivo inválido: ' + io.badMsg);

    // ---------- Dados de exemplo para screenshots ----------
    await sleep(3000);
    await evaluate(`(() => {
      const d = BH.store.data, now = Date.now(), day = 86400000;
      const mk = (id, title, comps, lps, extra) => Object.assign({ id, title, comps, lps, created: now - 20 * day, updated: now - 2 * day,
        situacao: 'Na Fintech X, o checkout tinha taxa de erro de 4% nos horários de pico e ninguém era dono do problema.',
        tarefa: 'Eu me ofereci para liderar a investigação e propor uma solução em duas semanas.',
        acao: 'Eu reuni os logs de 30 dias e cruzei com os deploys, porque suspeitava de uma mudança de configuração. Descobri que o pool de conexões era recriado a cada deploy. Escrevi um documento curto com três opções e os custos de cada uma, conversei com o time de plataforma para entender as restrições deles e implementei a opção mais simples com feature flag. Acompanhei os gráficos por uma semana e ajustei o tamanho do pool duas vezes.',
        resultado: 'A taxa de erro caiu de 4% para 0,3% e o time de plataforma adotou a mesma configuração em outros 6 serviços.',
        aprendizado: 'Aprendi a olhar a correlação com deploys antes de investigar código.',
        curta: 'O checkout da Fintech X falhava em 4% dos pagamentos no pico. Assumi a investigação, cruzei 30 dias de logs com os deploys e descobri que o pool de conexões era recriado a cada deploy. Propus três opções com custos, alinhei com o time de plataforma e implementei a mais simples com feature flag. O erro caiu para 0,3% e a configuração foi adotada em outros 6 serviços.',
        srs: { step: 1, due: now + 2 * day, log: [] } }, extra || {});
      d.stories.push(mk('ex1', 'Erros no checkout em horário de pico', ['lideranca', 'dados', 'impacto'], ['OW', 'DD', 'DR']));
      d.stories.push(mk('ex2', 'Prazo perdido na migração do banco', ['falha', 'aprendizado', 'prioridade'], ['ET', 'LC'], { srs: { step: 0, due: now - day, log: [] } }));
      d.stories.push(mk('ex3', 'Mentoria de uma pessoa recém-contratada', ['equipe', 'feedback', 'lideranca'], ['HD', 'EB']));
      d.stories.push(mk('ex4', 'Cliente corporativo prestes a cancelar', ['cliente', 'conflito'], ['CO', 'ET']));
      const qs = BH.QUESTIONS.filter(q => q.cat !== 'motivacao');
      [4, 5, 5, 6, 7, 6, 8, 7, 8, 9].forEach((s, i) => d.practices.unshift({ id: 'px' + i, at: now - (12 - i) * day, qid: qs[i * 7].id, cat: qs[i * 7].cat, lang: i % 3 ? 'pt' : 'en', dur: 100 + i * 8, checks: { star: s > 4, eu: s > 6, numero: s > 7, tempo: true, pergunta: true, licao: s > 5 }, score: s, notes: '', storyId: '', audio: false }));
      d.practices.sort((a, b) => a.at - b.at);
      d.lessons = { 'o-que-avalia': 4, star: 5, tmay: 2 };
      BH.store.save(); return 1;
    })()`);

    // ---------- Screenshots ----------
    console.log('Screenshots');
    const shots = [];
    for (const [vpName, vp] of [['celular', MOBILE], ['desktop', DESKTOP]]) {
      await setViewport(vp);
      for (const theme of ['escuro', 'claro']) {
        await setTheme(theme === 'escuro' ? 'dark' : 'light');
        await go('#/', 150);
        shots.push(await shot(`${vpName}-${theme}`, false));
      }
    }
    // Telas extras para revisão visual
    const extras = [['#/aula/star/2', 'aula'], ['#/perguntas', 'perguntas'], ['#/pergunta/con-01', 'pergunta'], ['#/historia/ex1', 'historia'], ['#/matriz', 'matriz'], ['#/pratica/fal-01', 'pratica'], ['#/historico', 'historico'], ['#/revisao', 'revisao'], ['#/simulada', 'simulada'], ['#/dados', 'dados'], ['#/aula/leadership-principles/1', 'lps']];
    for (const [vpName, vp, theme] of [['celular', MOBILE, 'dark'], ['desktop', DESKTOP, 'light']]) {
      await setViewport(vp);
      await setTheme(theme);
      for (const [h, n] of extras) { await go(h, 150); await shot(`x-${n}-${vpName}-${theme === 'dark' ? 'escuro' : 'claro'}`, vpName === 'desktop'); }
    }
    await setViewport(MOBILE); await setTheme('dark');
    await go('#/pratica', 100);
    await evaluate(`document.querySelector('#p-go').click(); 1`); await sleep(150);
    await evaluate(`document.querySelector('#a-start').click(); 1`); await sleep(2200);
    await shot('x-pratica-ativa-celular-escuro', false);
    ok(`${shots.length} principais + extras em ${SHOTS}`);

    // ---------- Offline ----------
    console.log('Offline');
    await setViewport(MOBILE);
    allowOffline = true;
    server.kill(); serverAlive = false;
    await sleep(400);
    await send('Page.navigate', { url: BASE + '?theme=light#/perguntas' });
    await sleep(1500);
    const off = await evaluate(`({ rows: document.querySelectorAll('#q-list .list-row').length, theme: document.documentElement.dataset.theme })`).catch((e) => ({ err: String(e) }));
    off.rows >= 100 ? ok(`recarregou offline com o servidor desligado (${off.rows} perguntas, tema ${off.theme} via ?theme=light)`) : fail('offline: ' + JSON.stringify(off));
    await shot('x-offline-celular-claro', false);

    ws.close();
  } finally {
    await stopAll();
  }

  const extra = consoleProblems.filter((p) => !failures.some((f) => f.includes(p)));
  if (extra.length) extra.forEach((p) => fail('console: ' + p));
  console.log(failures.length ? `\n${failures.length} falha(s).` : '\nVerificação OK');
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
