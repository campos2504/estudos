#!/usr/bin/env node
/* Gravação de ponta a ponta com o microfone falso do Chrome (getUserMedia real + MediaRecorder + IndexedDB).
   Uso: node tools/gravacao.js */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const HTTP = 8900 + Math.floor(Math.random() * 90), CDP = 9900 + Math.floor(Math.random() * 90);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const server = spawn(process.execPath, [path.join(ROOT, 'tools/serve.js'), String(HTTP)], { stdio: 'ignore' });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bh-rec-'));
  const chrome = spawn(CHROME, ['--headless=new', '--use-fake-device-for-media-stream', '--auto-accept-camera-and-microphone-capture', `--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let code = 1;
  try {
    let t = [];
    for (let i = 0; i < 60; i++) { try { t = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json(); if (t.some((x) => x.type === 'page')) break; } catch (e) {} await sleep(200); }
    const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    let id = 0; const p = new Map(); const errs = [];
    ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && p.has(x.id)) p.get(x.id)(x); if (x.method === 'Runtime.exceptionThrown') errs.push(x.params.exceptionDetails.text); };
    const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    await send('Runtime.enable');
    await send('Page.navigate', { url: `http://localhost:${HTTP}/#/pratica/con-02` });
    await sleep(1200);
    const r = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      document.querySelector('.rec-btn').click();
      for (let i = 0; i < 30 && !document.querySelector('.rec.recording'); i++) await wait(100);
      const recording = !!document.querySelector('.rec.recording');
      await wait(1500);
      document.querySelector('.rec-btn').click();
      for (let i = 0; i < 30 && !document.querySelector('.rec-player audio'); i++) await wait(100);
      const clips = await BH.audio.list();
      return { recording, msg: document.querySelector('.rec-msg').textContent, player: !!document.querySelector('.rec-player audio'), size: clips[0] && clips[0].size, type: clips[0] && clips[0].type };
    })()` });
    const v = r.result.result.value;
    console.log(JSON.stringify(v));
    code = v.recording && v.player && v.size > 500 && !errs.length ? 0 : 1;
    console.log(code ? 'Gravação FALHOU ' + errs.join(' | ') : 'Gravação OK: microfone falso, ' + v.size + ' bytes (' + v.type + ') salvos no IndexedDB');
  } finally {
    chrome.kill(); server.kill(); await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
    process.exit(code);
  }
})();
