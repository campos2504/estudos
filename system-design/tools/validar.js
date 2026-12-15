/* Validação estrutural do conteúdo: node tools/validar.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
// app.js e pwa.js dependem do DOM/navegador; o resto só registra dados e funções
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((s) => !/(^|\/)(app|pwa)\.js$/.test(s));

const store = {};
const ctx = {
  console,
  Math, Date, JSON, Number, String, Array, Object, BigInt, Infinity, NaN, isNaN, parseInt, parseFloat, encodeURIComponent, unescape,
  localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = String(v); } },
  performance: { now: () => Date.now() },
  document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
  setTimeout, clearTimeout, setInterval, clearInterval
};
ctx.window = ctx;
vm.createContext(ctx);
const errors = [];
for (const s of scripts) {
  const file = path.join(ROOT, s);
  if (!fs.existsSync(file)) { errors.push(`index.html referencia ${s}, que não existe`); continue; }
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: s });
}

const warns = [];
const err = (m) => errors.push(m);
const SD = ctx.SD;
const chapters = SD.chapters();

const seenWarn = new Set();
function crossCheck(label, st) {
  Object.values(st.edges).forEach((e) => {
    const a = st.nodes[e.from], b = st.nodes[e.to];
    if (!a || !b) return;
    Object.entries(st.nodes).forEach(([nid, n]) => {
      if (nid === e.from || nid === e.to) return;
      const hw = (n.w || 160) / 2 - 4, hh = (n.h || 56) / 2 - 4;
      for (let t = 0.02; t < 0.98; t += 0.01) {
        const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        if (Math.abs(x - n.x) < hw && Math.abs(y - n.y) < hh) {
          const k = `${label.split(' ')[0]}:${e.from}>${e.to}/${nid}`;
          if (!seenWarn.has(k)) { seenWarn.add(k); warns.push(`${label}: aresta ${e.from}>${e.to} cruza o nó ${nid}`); }
          break;
        }
      }
    });
  });
}

// ---------- capítulos ----------
if (chapters.length < 16) err(`Esperados ao menos 16 capítulos, encontrados ${chapters.length}`);
const ids = new Set();
chapters.forEach((c, i) => {
  if (c.num !== i) err(`Capítulo fora de ordem/faltando: posição ${i} tem num ${c.num}`);
  if (ids.has(c.id)) err(`id duplicado: ${c.id}`);
  ids.add(c.id);
  ['title', 'ref', 'short', 'objective'].forEach((k) => { if (!c[k]) err(`${c.id}: campo ${k} vazio`); });
  if (!c.sections || c.sections.length < 3) err(`${c.id}: poucas seções`);
  if (!c.tradeoffs || c.tradeoffs.length < 2) err(`${c.id}: poucos trade-offs`);
  if (!c.interviewer || c.interviewer.length < 3) err(`${c.id}: poucas perguntas do entrevistador`);
  if (!c.summary || c.summary.length < 3) err(`${c.id}: resumo curto`);
  if (c.quiz.length < 4 || c.quiz.length > 6) err(`${c.id}: quiz com ${c.quiz.length} perguntas (esperado 4–6)`);
  c.quiz.forEach((q, qi) => {
    if (!q.q || !q.e) err(`${c.id} quiz ${qi}: pergunta/explicação vazia`);
    if (!Array.isArray(q.o) || q.o.length < 3) err(`${c.id} quiz ${qi}: poucas opções`);
    if (!Number.isInteger(q.a) || q.a < 0 || q.a >= q.o.length) err(`${c.id} quiz ${qi}: resposta fora do range`);
    if (new Set(q.o).size !== q.o.length) err(`${c.id} quiz ${qi}: opções repetidas`);
  });
  (c.sims || []).forEach((s) => { if (!ctx.SD_SIMS[s]) err(`${c.id}: simulador inexistente ${s}`); });

  // diagrama
  const dg = c.diagram;
  if (!dg || !dg.steps || dg.steps.length < 3) err(`${c.id}: diagrama com poucos passos`);
  const W = dg.width || 1000, H = dg.height || 500;
  Object.entries(dg.nodes).forEach(([nid, n]) => {
    if (!SD.NODE_TYPES[n.type]) err(`${c.id}: tipo de nó desconhecido ${n.type}`);
    const w = n.w || 160, h = n.h || 56;
    if (n.x - w / 2 < 0 || n.x + w / 2 > W || n.y - h / 2 < 0 || n.y + h / 2 > H) err(`${c.id}: nó ${nid} fora do viewBox`);
  });
  dg.steps.forEach((s, si) => {
    if (!s.title || !s.text) err(`${c.id} passo ${si}: sem título/texto`);
    let st;
    try { st = SD.buildDiagramState(dg, si); } catch (e) { err(`${c.id} passo ${si}: ${e.message}`); return; }
    (s.edges || []).forEach((e) => { if (!st.nodes[e[0]] || !st.nodes[e[1]]) err(`${c.id} passo ${si}: aresta ${e[0]}>${e[1]} sem nó visível`); });
    Object.keys(s.relabel || {}).forEach((k) => { if (!st.nodes[k]) err(`${c.id} passo ${si}: relabel de nó invisível ${k}`); });
    // sobreposição
    const vis = Object.entries(st.nodes);
    for (let a = 0; a < vis.length; a++) for (let b = a + 1; b < vis.length; b++) {
      const [ia, na] = vis[a], [ib, nb] = vis[b];
      const ox = Math.abs(na.x - nb.x) < ((na.w || 160) + (nb.w || 160)) / 2;
      const oy = Math.abs(na.y - nb.y) < ((na.h || 56) + (nb.h || 56)) / 2;
      if (ox && oy) err(`${c.id} passo ${si}: nós sobrepostos ${ia} e ${ib}`);
    }
  });
  // arestas atravessando caixas de outros nós (aviso)
  dg.steps.forEach((s, si) => crossCheck(c.id + ' passo ' + si, SD.buildDiagramState(dg, si)));
  const fake = { innerHTML: '' };
  SD.renderDiagram(fake, dg, dg.steps.length - 1);
  if (!fake.innerHTML.includes('<svg')) err(`${c.id}: renderDiagram não gerou SVG`);
});

// ---------- flashcards / glossário ----------
const cards = ctx.SD_FLASHCARDS;
if (cards.length < 60) err(`Só ${cards.length} flashcards (mínimo 60)`);
cards.forEach((c) => { if (!ids.has(c.ch)) err(`flashcard ${c.id}: capítulo ${c.ch} inexistente`); if (!c.f || !c.b) err(`flashcard ${c.id} vazio`); });
chapters.forEach((c) => { if (!cards.some((x) => x.ch === c.id)) err(`Capítulo ${c.id} sem flashcards`); });
ctx.SD_GLOSSARY.forEach((g) => { if (!ids.has(g.ch)) err(`glossário ${g.term}: capítulo ${g.ch} inexistente`); });

// ---------- desafios ----------
const chals = ctx.SD_CHALLENGES;
if (chals.length < 6) err(`Só ${chals.length} desafios (mínimo 6)`);
chals.forEach((ch) => {
  if (!ids.has(ch.ch)) err(`desafio ${ch.id}: capítulo inexistente`);
  ch.checks.forEach((c) => {
    const r = c.rule;
    const types = [].concat(r.has || [], r.any || [], r.min ? [r.min[0]] : [], r.edge ? [].concat(r.edge[0], r.edge[1]) : []);
    types.forEach((t) => { if (!SD.NODE_TYPES[t]) err(`desafio ${ch.id}: tipo ${t} desconhecido`); });
  });
  const ref = ch.reference;
  const nodes = Object.entries(ref.nodes).map(([id, n]) => Object.assign({ id }, n));
  const edges = ref.edges.map((e) => ({ from: e[0], to: e[1] }));
  ref.edges.forEach((e) => { if (!ref.nodes[e[0]] || !ref.nodes[e[1]]) err(`desafio ${ch.id}: aresta de referência inválida ${e}`); });
  const r = SD.evaluateChallenge(ch, nodes, edges);
  if (r.score !== 100) err(`desafio ${ch.id}: solução de referência tira ${r.score} (falha: ${r.results.filter((x) => !x.ok).map((x) => x.check.label).join('; ')})`);
  crossCheck('desafio-' + ch.id, SD.buildDiagramState(SD.staticDiagram(ref.nodes, ref.edges, ref.height), 0));
  const empty = SD.evaluateChallenge(ch, [], []);
  if (empty.score !== 0) err(`desafio ${ch.id}: canvas vazio tira ${empty.score}`);
  const H = ref.height || 500;
  nodes.forEach((n) => { const w = n.w || 160; if (n.x - w / 2 < 0 || n.x + w / 2 > 1000 || n.y - 28 < 0 || n.y + 28 > H) err(`desafio ${ch.id}: nó ${n.id} fora da área`); });
});

// ---------- entrevista ----------
ctx.SD_INTERVIEW.problems.forEach((p) => { if (!ids.has(p.ch)) err(`entrevista ${p.id}: capítulo inexistente`); if (p.key.length < 4) err(`entrevista ${p.id}: gabarito curto`); });
const totalMin = ctx.SD_INTERVIEW.phases.reduce((a, p) => a + p.min, 0);
if (totalMin !== 45) warns.push(`Fases somam ${totalMin} min`);

// ---------- estimativas ----------
ctx.SD_ESTIMATES.generators.forEach((g, gi) => {
  for (let i = 0; i < 40; i++) {
    const ex = g();
    ex.fields.forEach((f) => { if (!isFinite(f.value) || f.value <= 0) err(`gerador ${gi}: valor inválido em ${f.label}`); });
    if (!ex.steps.length) err(`gerador ${gi}: sem passos`);
  }
});
const pn = [['3.5k', 3500], ['2,5M', 2.5e6], ['1 200', 1200], ['10 mil', 1e4], ['2bi', 2e9], ['1.000.000', 1e6], ['3e6', 3e6]];
pn.forEach(([s, v]) => { if (Math.abs(SD.parseNum(s) - v) > 1e-6) err(`parseNum("${s}") = ${SD.parseNum(s)} (esperado ${v})`); });

// ---------- simuladores ----------
const simIds = Object.keys(ctx.SD_SIMS);
if (simIds.length < 9) err(`Só ${simIds.length} simuladores (mínimo 9)`);
const order = SD.simOrder ? SD.simOrder() : SD.SIM_ORDER;
simIds.forEach((s) => { if (order.indexOf(s) < 0) err(`simulador ${s} fora da lista de exibição`); });
simIds.forEach((s) => { const x = ctx.SD_SIMS[s]; if (!x || typeof x.mount !== 'function' || !x.title || !x.desc) err(`simulador ${s} inválido`); if (x && !ids.has(x.ch)) err(`simulador ${s}: capítulo inexistente`); });
if (SD.crc32('The quick brown fox jumps over the lazy dog') !== 0x414fa339) err('crc32 incorreto');

console.log(`Capítulos: ${chapters.length} | Perguntas de quiz: ${chapters.reduce((a, c) => a + c.quiz.length, 0)} | Flashcards: ${cards.length} | Glossário: ${ctx.SD_GLOSSARY.length} | Desafios: ${chals.length} | Problemas de entrevista: ${ctx.SD_INTERVIEW.problems.length} | Simuladores: ${Object.keys(ctx.SD_SIMS).length}`);
warns.forEach((w) => console.log('AVISO:', w));
if (errors.length) {
  console.log(`\n${errors.length} ERRO(S):`);
  errors.forEach((e) => console.log(' -', e));
  process.exit(1);
}
console.log('OK — nenhum erro estrutural encontrado.');
