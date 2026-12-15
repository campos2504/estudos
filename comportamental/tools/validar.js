#!/usr/bin/env node
/* Validação estrutural do conteúdo: node tools/validar.js
   Carrega os scripts de conteúdo e o núcleo com vm (como no navegador) e confere:
   ≥ 100 perguntas, campos obrigatórios, categorias/competências/LPs válidos, ids únicos,
   versão em inglês, 16 LPs, aulas bem formadas, e se o service worker cobre todos os arquivos. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const contentScripts = scripts.filter((s) => s.startsWith('js/content/') || s === 'js/util.js');

const store = {};
const ctx = {
  console, Math, Date, JSON, Number, String, Array, Object, isNaN, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
  setTimeout, clearTimeout, setInterval, clearInterval,
};
ctx.window = ctx;
vm.createContext(ctx);
for (const s of contentScripts) vm.runInContext(fs.readFileSync(path.join(ROOT, s), 'utf8'), ctx, { filename: s });

const errors = [];
const err = (m) => errors.push(m);
const BH = ctx.BH;
const Q = ctx.BH_QUESTIONS, COMPS = ctx.BH_COMPS, CATS = ctx.BH_CATS, LPS = ctx.BH_LPS, EMP = ctx.BH_EMPRESAS, LESSONS = ctx.BH_LESSONS;

// ---------- Taxonomia ----------
const compIds = new Set(COMPS.map((c) => c.id));
const catIds = new Set(CATS.map((c) => c.id));
const lpIds = new Set(LPS.map((l) => l.id));
const empIds = new Set(EMP.map((e) => e.id));
if (COMPS.length < 14) err(`esperadas ≥ 14 competências, há ${COMPS.length}`);
if (LPS.length !== 16) err(`esperados 16 Leadership Principles, há ${LPS.length}`);
if (compIds.size !== COMPS.length) err('ids de competência duplicados');
if (lpIds.size !== LPS.length) err('ids de LP duplicados');
LPS.forEach((l) => { if (!l.name || !l.pt || !l.ask) err(`LP ${l.id} incompleto`); });
COMPS.forEach((c) => { if (!c.name || !c.short || !c.desc) err(`competência ${c.id} incompleta`); });
const NEEDED = ['lideranca', 'conflito', 'falha', 'ambiguidade', 'prioridade', 'influencia', 'feedback', 'impacto', 'equipe', 'cliente', 'inovacao', 'aprendizado', 'dados', 'etica'];
NEEDED.forEach((c) => { if (!compIds.has(c)) err(`competência obrigatória ausente: ${c}`); });

// ---------- Perguntas ----------
if (Q.length < 100) err(`esperadas ≥ 100 perguntas, há ${Q.length}`);
const ids = new Set();
const enSeen = new Map();
const lpUsed = new Set();
Q.forEach((q, i) => {
  const where = q.id || `#${i}`;
  if (!q.id || !/^[a-z]{3}-\d{2}$/.test(q.id)) err(`${where}: id inválido`);
  if (ids.has(q.id)) err(`${where}: id duplicado`);
  ids.add(q.id);
  if (!catIds.has(q.cat)) err(`${where}: categoria inválida "${q.cat}"`);
  for (const f of ['pt', 'en', 'avalia']) if (typeof q[f] !== 'string' || q[f].trim().length < 10) err(`${where}: campo "${f}" ausente ou curto`);
  for (const f of ['fortes', 'alertas', 'followups']) {
    if (!Array.isArray(q[f]) || q[f].length < (f === 'followups' ? 1 : 2)) err(`${where}: "${f}" precisa de itens`);
    else q[f].forEach((x) => { if (typeof x !== 'string' || x.trim().length < 5) err(`${where}: item vazio em "${f}"`); });
  }
  if (!Array.isArray(q.comps)) err(`${where}: comps ausente`);
  else {
    q.comps.forEach((c) => { if (!compIds.has(c)) err(`${where}: competência inexistente "${c}"`); });
    if (q.cat !== 'motivacao' && !q.comps.length) err(`${where}: sem competências`);
    if (q.cat !== 'motivacao' && q.comps.indexOf(q.cat) < 0) err(`${where}: a categoria "${q.cat}" deveria constar nas competências`);
  }
  if (!Array.isArray(q.lps)) err(`${where}: lps ausente`);
  else q.lps.forEach((l) => { if (!lpIds.has(l)) err(`${where}: LP inexistente "${l}"`); else lpUsed.add(l); });
  if (!Array.isArray(q.emp)) err(`${where}: emp ausente`);
  else q.emp.forEach((e) => { if (!empIds.has(e)) err(`${where}: empresa inválida "${e}"`); });
  // Inglês: tem que parecer inglês e não repetir o português
  if (q.en && q.pt && q.en.trim() === q.pt.trim()) err(`${where}: versão em inglês igual à portuguesa`);
  if (q.en && /[ãõçáéíóúâêô]/i.test(q.en)) err(`${where}: versão em inglês com acentuação do português`);
  if (q.en && !/\b(you|your|tell|me|what|why|how|where|describe|do)\b/i.test(q.en)) err(`${where}: versão em inglês não parece inglês`);
  if (q.en) { if (enSeen.has(q.en)) err(`${where}: texto em inglês repetido de ${enSeen.get(q.en)}`); enSeen.set(q.en, q.id); }
});
LPS.forEach((l) => { if (!lpUsed.has(l.id)) err(`LP ${l.id} (${l.name}) não é usado por nenhuma pergunta`); });
const perCat = {};
Q.forEach((q) => { perCat[q.cat] = (perCat[q.cat] || 0) + 1; });
CATS.forEach((c) => { if ((perCat[c.id] || 0) < 5) err(`categoria ${c.id} com menos de 5 perguntas`); });
EMP.forEach((e) => { const n = Q.filter((q) => q.emp.includes(e.id)).length; if (n < 10) err(`empresa ${e.id} com menos de 10 perguntas`); });
['mot-01', 'mot-04'].forEach((id) => { if (!ids.has(id)) err(`pergunta obrigatória ausente: ${id} (usada na entrevista simulada)`); });

// ---------- Follow-ups e checklist ----------
ctx.BH_FOLLOWUPS.forEach((f, i) => { if (!f.pt || !f.en) err(`follow-up genérico #${i} sem pt/en`); });
if (ctx.BH_CHECKLIST.length !== 6) err('checklist de autoavaliação deve ter 6 itens');

// ---------- Aulas ----------
const lessonIds = new Set();
let steps = 0;
LESSONS.forEach((l) => {
  if (!l.id || lessonIds.has(l.id)) err(`aula com id ausente ou duplicado: ${l.id}`);
  lessonIds.add(l.id);
  if (!l.title || !l.summary || !l.level) err(`aula ${l.id}: título, resumo ou nível ausente`);
  if (!Array.isArray(l.steps) || l.steps.length < 2) err(`aula ${l.id}: precisa de ≥ 2 passos`);
  (l.steps || []).forEach((s, k) => {
    steps++;
    if (!s.title || !s.html || s.html.length < 30) err(`aula ${l.id} passo ${k}: conteúdo ausente`);
    // Tags balanceadas (checagem simples)
    for (const tag of ['p', 'ul', 'ol', 'li', 'table', 'div', 'b', 'i', 'mark', 'dl']) {
      const open = (s.html.match(new RegExp(`<${tag}[\\s>]`, 'g')) || []).length;
      const close = (s.html.match(new RegExp(`</${tag}>`, 'g')) || []).length;
      if (open !== close) err(`aula ${l.id} passo ${k}: <${tag}> desbalanceada (${open}/${close})`);
    }
    for (const m of s.html.matchAll(/href="#\/([a-z]+)/g)) {
      const known = ['historias', 'matriz', 'revisao', 'simulada', 'pratica', 'perguntas', 'historia', 'aula', 'aulas', 'dados', 'historico'];
      if (!known.includes(m[1])) err(`aula ${l.id} passo ${k}: link para rota desconhecida #/${m[1]}`);
    }
  });
});
['o-que-avalia', 'star', 'tmay', 'why', 'fracassos', 'perguntas-entrevistador', 'armadilhas', 'senioridade', 'leadership-principles', 'ingles'].forEach((id) => {
  if (!lessonIds.has(id)) err(`aula obrigatória ausente: ${id}`);
});

// ---------- Núcleo: SRS, análise e import/export ----------
const s = { id: 'x', title: 'T', situacao: 'Contexto curto aqui.', tarefa: 'Eu era responsável.', acao: 'Nós fizemos e nós decidimos tudo juntos.', resultado: 'Ficou melhor.', aprendizado: '', curta: '', comps: ['conflito'], lps: [] };
const hintsA = BH.fieldHints('acao', s).map((h) => h.text).join(' | ');
if (!/Use "eu"/.test(hintsA)) err('dica "use eu" não disparou');
if (!/número/.test(BH.fieldHints('resultado', s).map((h) => h.text).join(' '))) err('dica "inclua um número" não disparou');
s.srs = BH.newSrs();
const d1 = BH.rehearse(s, true), d2 = BH.rehearse(s, true), d3 = BH.rehearse(s, true), d4 = BH.rehearse(s, true);
if ([d1, d2, d3, d4].join(',') !== '3,7,14,14') err(`sequência SRS inesperada: ${[d1, d2, d3, d4]}`);
if (BH.rehearse(s, false) !== 1) err('SRS "preciso rever" deveria voltar para 1 dia');
BH.store.data.stories.push(Object.assign({}, s, { id: 's1' }));
const exp = BH.store.exportJSON();
BH.store.reset();
const r = BH.store.importJSON(exp, 'replace');
if (r.stories !== 1 || BH.store.data.stories[0].id !== 's1') err('exportar/importar não preservou as histórias');
const r2 = BH.store.importJSON(exp, 'merge');
if (r2.stories !== 0 || BH.store.data.stories.length !== 1) err('mesclar duplicou histórias');
let threw = false;
try { BH.store.importJSON('{"foo":1}', 'merge'); } catch (e) { threw = true; }
if (!threw) err('importar arquivo inválido deveria falhar');
const sug = BH.suggestStories(ctx.BH_QUESTIONS.find((q) => q.cat === 'conflito'), 3);
if (!sug.length) err('sugestão de história por competência não funcionou');

// ---------- Service worker ----------
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const shell = [...sw.matchAll(/^\s*'([^']+)',?$/gm)].map((m) => m[1]);
const mustCache = scripts.concat(['index.html', 'css/styles.css', 'manifest.webmanifest']);
mustCache.forEach((f) => { if (!shell.includes(f)) err(`sw.js: ${f} não está no APP_SHELL`); });
shell.filter((f) => f !== './').forEach((f) => { if (!fs.existsSync(path.join(ROOT, f))) err(`sw.js: arquivo inexistente no APP_SHELL: ${f}`); });
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
manifest.icons.forEach((i) => { if (!fs.existsSync(path.join(ROOT, i.src))) err(`manifest: ícone inexistente ${i.src}`); });
if (!manifest.icons.some((i) => i.purpose === 'maskable')) err('manifest: falta ícone maskable');

// ---------- Resultado ----------
const lpCount = {};
Q.forEach((q) => q.lps.forEach((l) => { lpCount[l] = (lpCount[l] || 0) + 1; }));
console.log(`${LESSONS.length} aulas, ${steps} passos`);
console.log(`${Q.length} perguntas em ${CATS.length} categorias: ` + CATS.map((c) => `${c.short} ${perCat[c.id] || 0}`).join(', '));
console.log(`${LPS.length} Leadership Principles, todos referenciados: ` + LPS.map((l) => `${l.id} ${lpCount[l.id] || 0}`).join(', '));
console.log(`Empresas: ` + EMP.map((e) => `${e.name} ${Q.filter((q) => q.emp.includes(e.id)).length}`).join(', '));
console.log(`Service worker: ${shell.length} arquivos no cache`);
if (errors.length) {
  console.log(`\n${errors.length} problema(s):\n- ` + errors.join('\n- '));
  process.exit(1);
}
console.log('Validação OK');
