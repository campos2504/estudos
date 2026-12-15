/* Núcleo: utilitários de DOM, armazenamento, análise de histórias, revisão espaçada, cronômetro. */
(function () {
  'use strict';
  var BH = (window.BH = window.BH || {});

  // ---------- DOM ----------
  BH.$ = function (s, r) { return (r || document).querySelector(s); };
  BH.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  BH.esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  BH.pad = function (n) { return String(n).padStart(2, '0'); };
  BH.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  BH.norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  BH.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  BH.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  BH.crumbs = function () {
    var parts = Array.prototype.slice.call(arguments);
    return '<div class="crumbs">' + parts.map(function (p) {
      return Array.isArray(p) ? '<a href="' + p[1] + '">' + BH.esc(p[0]) + '</a>' : '<span>' + BH.esc(p) + '</span>';
    }).join('<span class="sep">/</span>') + '</div>';
  };

  // ---------- Conteúdo ----------
  BH.QUESTIONS = window.BH_QUESTIONS || [];
  BH.LESSONS = window.BH_LESSONS || [];
  BH.COMPS = window.BH_COMPS || [];
  BH.CATS = window.BH_CATS || [];
  BH.LPS = window.BH_LPS || [];
  BH.EMPRESAS = window.BH_EMPRESAS || [];
  BH.FOLLOWUPS = window.BH_FOLLOWUPS || [];
  BH.CHECKLIST = window.BH_CHECKLIST || [];
  function byId(list) { var m = {}; list.forEach(function (x) { m[x.id] = x; }); return m; }
  BH.qById = byId(BH.QUESTIONS);
  BH.compById = byId(BH.COMPS);
  BH.catById = byId(BH.CATS);
  BH.lpById = byId(BH.LPS);
  BH.lessonById = byId(BH.LESSONS);

  // ---------- Armazenamento ----------
  var KEY = 'bh-estudo-v1';
  function defaults() {
    return { version: 1, lessons: {}, stories: [], practices: [], mocks: [], prefs: { lang: 'pt', cat: '', emp: '', mockLen: 30 } };
  }
  function load() {
    var d = defaults();
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      Object.keys(raw).forEach(function (k) { d[k] = raw[k]; });
      d.prefs = Object.assign(defaults().prefs, raw.prefs || {});
    } catch (e) { /* dados corrompidos: começa do zero */ }
    ['stories', 'practices', 'mocks'].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
    if (!d.lessons || typeof d.lessons !== 'object') d.lessons = {};
    return d;
  }
  BH.store = {
    key: KEY,
    data: load(),
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { BH.toast('Não foi possível salvar: armazenamento cheio ou bloqueado.'); }
    },
    reset: function () { this.data = defaults(); this.save(); },
    exportJSON: function () {
      return JSON.stringify({ app: 'estudo-comportamental', exportedAt: new Date().toISOString(), data: this.data }, null, 2);
    },
    // mode: 'replace' | 'merge'. Retorna resumo ou lança erro com mensagem legível.
    importJSON: function (text, mode) {
      var parsed;
      try { parsed = JSON.parse(text); } catch (e) { throw new Error('Arquivo não é um JSON válido.'); }
      var inc = parsed && parsed.data ? parsed.data : parsed;
      if (!inc || typeof inc !== 'object' || (!Array.isArray(inc.stories) && !Array.isArray(inc.practices))) {
        throw new Error('O arquivo não parece ser um backup deste app.');
      }
      var cur = this.data;
      var next = mode === 'merge' ? cur : defaults();
      function mergeList(k) {
        var list = Array.isArray(inc[k]) ? inc[k].filter(function (x) { return x && x.id; }) : [];
        if (mode !== 'merge') { next[k] = list; return list.length; }
        var ids = {}; cur[k].forEach(function (x) { ids[x.id] = true; });
        var add = list.filter(function (x) { return !ids[x.id]; });
        next[k] = cur[k].concat(add);
        return add.length;
      }
      var res = { stories: mergeList('stories'), practices: mergeList('practices'), mocks: mergeList('mocks') };
      var lessons = inc.lessons && typeof inc.lessons === 'object' ? inc.lessons : {};
      Object.keys(lessons).forEach(function (k) { next.lessons[k] = Math.max(next.lessons[k] || 0, Number(lessons[k]) || 0); });
      if (inc.prefs && mode !== 'merge') next.prefs = Object.assign(defaults().prefs, inc.prefs);
      this.data = next;
      this.save();
      return res;
    }
  };

  // ---------- Texto ----------
  BH.WPM = 140;
  BH.words = function (t) { var m = String(t || '').trim().match(/[\wÀ-ÿ'’%.,-]+/g); return m ? m.filter(function (w) { return /[\wÀ-ÿ]/.test(w); }).length : 0; };
  BH.speakSec = function (w) { return Math.round((w / BH.WPM) * 60); };
  BH.fmtTime = function (sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + BH.pad(sec % 60); };
  BH.fmtDur = function (sec) { sec = Math.round(sec); if (sec < 60) return sec + ' s'; var m = Math.floor(sec / 60), s = sec % 60; return m + ' min' + (s ? ' ' + BH.pad(s) + ' s' : ''); };
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  BH.fmtDate = function (ts) { var d = new Date(ts); return d.getDate() + ' ' + MESES[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); };
  BH.fmtDateTime = function (ts) { var d = new Date(ts); return BH.fmtDate(ts) + ', ' + BH.pad(d.getHours()) + ':' + BH.pad(d.getMinutes()); };

  // Contagem de "eu" vs "nós" (pt e en).
  var NOS = /\b(n[oó]s|a gente|nosso|nossa|nossos|nossas|we|our|us|ours|[a-zà-ÿ]{3,}(?:amos|emos|imos))\b/gi;
  var NOS_EXC = {};
  ['mesmos', 'ramos', 'ultimos', 'últimos', 'primos', 'extremos', 'supremos', 'próximos', 'proximos', 'ritmos', 'algoritmos', 'minimos', 'mínimos', 'máximos', 'maximos', 'legitimos', 'legítimos', 'anonimos', 'anônimos', 'ótimos', 'otimos', 'intimos', 'íntimos', 'sinonimos', 'sinônimos', 'esquemas', 'gramos', 'decimos', 'décimos', 'centimos', 'pacotes'].forEach(function (w) { NOS_EXC[w] = 1; });
  var EU = /\b(eu|me|meu|minha|meus|minhas|comigo|i|my|me|mine|myself)\b/gi;
  BH.pronouns = function (t) {
    var s = String(t || '');
    var nos = (s.match(NOS) || []).filter(function (w) { return !NOS_EXC[w.toLowerCase()]; }).length;
    var eu = (s.match(EU) || []).length;
    return { eu: eu, nos: nos };
  };
  BH.hasNumber = function (t) { return /\d/.test(String(t || '')); };

  // Dicas inline por campo da história. Retorna [{ kind: 'ok'|'warn'|'info', text }]
  BH.STORY_FIELDS = [
    { id: 'situacao', letter: 'S', label: 'Situação', ph: 'Onde, quando e qual era o desafio. Duas ou três frases.', target: [25, 70] },
    { id: 'tarefa', letter: 'T', label: 'Tarefa', ph: 'Qual era a SUA responsabilidade ou objetivo?', target: [15, 50] },
    { id: 'acao', letter: 'A', label: 'Ação', ph: 'O que VOCÊ fez, passo a passo, e por quê. Esta é a maior parte.', target: [150, 260] },
    { id: 'resultado', letter: 'R', label: 'Resultado', ph: 'O que mudou? Use números: %, tempo, dinheiro, usuários.', target: [30, 80] },
    { id: 'aprendizado', letter: 'L', label: 'Aprendizado', ph: 'O que você aprendeu e faria diferente? Onde aplicou depois?', target: [15, 50] }
  ];
  var CONFLITO = /(discord|conflit|resist|tens[aã]o|obje[cç]|contra |n[aã]o concord|pushback|disagree|conflict|objection|tension|push back|debate|discuss|argument)/i;

  BH.storyTotals = function (s) {
    var per = {}, total = 0;
    BH.STORY_FIELDS.forEach(function (f) { per[f.id] = BH.words(s[f.id]); total += per[f.id]; });
    return { per: per, total: total, sec: BH.speakSec(total), shortWords: BH.words(s.curta), shortSec: BH.speakSec(BH.words(s.curta)) };
  };

  BH.fieldHints = function (fieldId, s) {
    var t = s[fieldId] || '';
    var w = BH.words(t);
    var tot = BH.storyTotals(s);
    var out = [];
    var all = BH.STORY_FIELDS.map(function (f) { return s[f.id] || ''; }).join(' ');
    if (fieldId === 'situacao') {
      if (!w) out.push({ kind: 'info', text: 'Contexto em 2–3 frases: onde, quando, qual era o problema.' });
      else if (w > 80 || (tot.total > 120 && w / tot.total > 0.3)) out.push({ kind: 'warn', text: 'Contexto longo: a Situação deveria ocupar ~15% da história. Corte o que não explica a dificuldade.' });
      else out.push({ kind: 'ok', text: 'Contexto curto.' });
    }
    if (fieldId === 'tarefa') {
      var pt = BH.pronouns(t);
      if (!w) out.push({ kind: 'info', text: 'Qual era a sua responsabilidade? Comece com "Eu era responsável por..."' });
      else if (pt.eu === 0) out.push({ kind: 'warn', text: 'Deixe explícito o SEU papel: use "eu", "meu objetivo era".' });
      else out.push({ kind: 'ok', text: 'Papel pessoal explícito.' });
    }
    if (fieldId === 'acao') {
      var p = BH.pronouns(t);
      if (!w) out.push({ kind: 'info', text: 'Liste 3–5 ações concretas na primeira pessoa, com o porquê de cada uma.' });
      else {
        if (p.nos > p.eu) out.push({ kind: 'warn', text: 'Use "eu": ' + p.nos + ' ocorrência(s) de "nós" contra ' + p.eu + ' de "eu". Deixe claro o que você fez.' });
        else out.push({ kind: 'ok', text: '"Eu" ' + p.eu + ' × "nós" ' + p.nos + '.' });
        if (tot.total > 120 && w / tot.total < 0.4) out.push({ kind: 'warn', text: 'A Ação deveria ser a maior parte (~55%). Hoje é ' + Math.round((w / tot.total) * 100) + '%.' });
        if (!/(porque|pois|para que|por isso|because|so that|since)/i.test(t)) out.push({ kind: 'info', text: 'Explique o porquê: "decidi X porque...".' });
      }
    }
    if (fieldId === 'resultado') {
      if (!w) out.push({ kind: 'info', text: 'Inclua um número: de quanto para quanto, em quanto tempo.' });
      else if (!BH.hasNumber(t)) out.push({ kind: 'warn', text: 'Inclua um número: %, tempo, dinheiro, usuários, incidentes.' });
      else out.push({ kind: 'ok', text: 'Resultado quantificado.' });
    }
    if (fieldId === 'aprendizado') {
      if (!w) out.push({ kind: 'info', text: 'O que você aprendeu ou faria diferente? Essencial em perguntas de falha e feedback.' });
      else out.push({ kind: 'ok', text: 'Aprendizado presente.' });
    }
    if (fieldId === 'acao' || fieldId === 'situacao') {
      var needsConflict = (s.comps || []).some(function (c) { return c === 'conflito' || c === 'influencia' || c === 'falha'; });
      if (needsConflict && tot.total > 40 && !CONFLITO.test(all) && fieldId === 'acao') {
        out.push({ kind: 'warn', text: 'Qual foi o conflito? Nomeie a discordância ou o obstáculo e o ponto de vista do outro lado.' });
      }
    }
    return out;
  };

  // Pontuação simples de "prontidão" de uma história (0–100).
  BH.storyScore = function (s) {
    var t = BH.storyTotals(s);
    var p = BH.pronouns(s.acao);
    var checks = [
      t.per.situacao > 0 && t.per.situacao <= 80,
      t.per.tarefa > 0,
      t.per.acao >= 60,
      p.eu >= p.nos && t.per.acao > 0,
      BH.hasNumber(s.resultado),
      t.per.aprendizado > 0,
      t.shortWords >= 60,
      (s.comps || []).length > 0
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  };

  // ---------- Revisão espaçada ----------
  BH.SRS_DAYS = [1, 3, 7, 14];
  var DAY = 86400000;
  BH.startOfDay = function (ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
  BH.newSrs = function () { return { step: 0, due: BH.startOfDay(Date.now()) + DAY, log: [] }; };
  BH.isDue = function (s) { return s.srs && s.srs.due <= Date.now(); };
  BH.dueStories = function () { return BH.store.data.stories.filter(BH.isDue); };
  BH.rehearse = function (s, good) {
    if (!s.srs) s.srs = BH.newSrs();
    var step = good ? Math.min(s.srs.step + 1, BH.SRS_DAYS.length - 1) : 0;
    var days = good ? BH.SRS_DAYS[Math.min(s.srs.step + 1, BH.SRS_DAYS.length - 1)] : BH.SRS_DAYS[0];
    if (good && s.srs.step >= BH.SRS_DAYS.length - 1) days = BH.SRS_DAYS[BH.SRS_DAYS.length - 1];
    s.srs.step = step;
    s.srs.due = BH.startOfDay(Date.now()) + days * DAY;
    s.srs.log = (s.srs.log || []).concat([{ at: Date.now(), good: !!good }]).slice(-30);
    return days;
  };
  BH.dueLabel = function (s) {
    if (!s.srs) return '';
    var diff = Math.round((BH.startOfDay(s.srs.due) - BH.startOfDay(Date.now())) / DAY);
    if (diff <= 0) return 'pendente';
    if (diff === 1) return 'amanhã';
    return 'em ' + diff + ' dias';
  };

  // ---------- Cobertura e sugestões ----------
  BH.coverage = function () {
    var stories = BH.store.data.stories;
    var comp = {}, lp = {};
    BH.COMPS.forEach(function (c) { comp[c.id] = []; });
    BH.LPS.forEach(function (l) { lp[l.id] = []; });
    stories.forEach(function (s) {
      (s.comps || []).forEach(function (c) { if (comp[c]) comp[c].push(s); });
      (s.lps || []).forEach(function (l) { if (lp[l]) lp[l].push(s); });
    });
    var covered = BH.COMPS.filter(function (c) { return comp[c.id].length > 0; }).length;
    var lpCovered = BH.LPS.filter(function (l) { return lp[l.id].length > 0; }).length;
    return {
      comp: comp, lp: lp,
      covered: covered, pct: Math.round((covered / BH.COMPS.length) * 100),
      lpCovered: lpCovered, lpPct: Math.round((lpCovered / BH.LPS.length) * 100),
      gaps: BH.COMPS.filter(function (c) { return !comp[c.id].length; }),
      lpGaps: BH.LPS.filter(function (l) { return !lp[l.id].length; })
    };
  };
  BH.suggestStories = function (q, limit) {
    var stories = BH.store.data.stories;
    var targetComps = q.comps.length ? q.comps : (q.cat !== 'motivacao' ? [q.cat] : []);
    var scored = stories.map(function (s) {
      var sc = 0;
      targetComps.forEach(function (c, i) { if ((s.comps || []).indexOf(c) >= 0) sc += i === 0 ? 3 : 2; });
      if ((s.comps || []).indexOf(q.cat) >= 0 && targetComps.indexOf(q.cat) < 0) sc += 2;
      q.lps.forEach(function (l) { if ((s.lps || []).indexOf(l) >= 0) sc += 1; });
      return { s: s, score: sc };
    }).filter(function (x) { return x.score > 0; });
    scored.sort(function (a, b) { return b.score - a.score || BH.storyScore(b.s) - BH.storyScore(a.s); });
    return scored.slice(0, limit || 3);
  };

  // ---------- Perguntas ----------
  BH.filterQuestions = function (f) {
    f = f || {};
    var term = BH.norm(f.q || '');
    return BH.QUESTIONS.filter(function (q) {
      if (f.cat && q.cat !== f.cat) return false;
      if (f.emp && q.emp.indexOf(f.emp) < 0) return false;
      if (f.lp && q.lps.indexOf(f.lp) < 0) return false;
      if (f.comp && q.comps.indexOf(f.comp) < 0 && q.cat !== f.comp) return false;
      if (f.excludeCat && f.excludeCat.indexOf(q.cat) >= 0) return false;
      if (term) {
        var hay = BH.norm(q.pt + ' ' + q.en + ' ' + q.avalia + ' ' + (BH.catById[q.cat] || {}).name + ' ' + q.lps.map(function (l) { return BH.lpById[l].name; }).join(' '));
        return term.split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; });
      }
      return true;
    });
  };
  BH.qText = function (q, lang) { return lang === 'en' ? q.en : q.pt; };

  // ---------- UI pequenos ----------
  var toastTimer;
  BH.toast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  };
  BH.catTag = function (catId) { var c = BH.catById[catId]; return c ? '<span class="tag">' + BH.esc(c.short) + '</span>' : ''; };
  BH.lpTag = function (id) { var l = BH.lpById[id]; return l ? '<span class="lp" title="' + BH.esc(l.name) + '">' + BH.esc(l.name) + '</span>' : ''; };
  BH.download = function (filename, text, type) {
    var blob = new Blob([text], { type: type || 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  };
  BH.scoreClass = function (n10) { return n10 >= 8 ? 'ok' : n10 >= 5 ? 'warn' : 'bad'; };

  // Gráfico de linha simples em SVG (valores 0–10).
  BH.lineChart = function (values, opts) {
    opts = opts || {};
    var w = 600, h = opts.h || 140, padL = 26, padR = 8, padT = 10, padB = 18;
    if (!values.length) return '';
    var n = values.length;
    var x = function (i) { return n === 1 ? (padL + w - padR) / 2 : padL + (i * (w - padL - padR)) / (n - 1); };
    var y = function (v) { return padT + (1 - v / 10) * (h - padT - padB); };
    var grid = [0, 5, 10].map(function (v) {
      return '<line x1="' + padL + '" x2="' + (w - padR) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="ch-grid"/><text x="' + (padL - 8) + '" y="' + (y(v) + 4) + '" class="ch-label" text-anchor="end">' + v + '</text>';
    }).join('');
    var pts = values.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
    var dots = values.map(function (v, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3" class="ch-dot"/>'; }).join('');
    // média móvel de 3
    var avg = values.map(function (v, i) { var a = values.slice(Math.max(0, i - 2), i + 1); return a.reduce(function (s, z) { return s + z; }, 0) / a.length; });
    var avgPts = avg.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" aria-label="' + BH.esc(opts.label || 'Evolução das notas') + '">' + grid +
      (n > 2 ? '<polyline points="' + avgPts + '" class="ch-avg"/>' : '') +
      '<polyline points="' + pts + '" class="ch-line"/>' + dots + '</svg>';
  };

  // ---------- Cronômetro ----------
  // BH.timer(el, { min: 120, max: 180, onTick }) → { start, pause, toggle, reset, elapsed, running, destroy }
  BH.timer = function (el, opts) {
    opts = opts || {};
    var min = opts.min || 120, max = opts.max || 180, scale = opts.scale || Math.round(max * 1.34);
    var acc = 0, startedAt = 0, running = false, iv = null;
    el.classList.add('timer');
    el.innerHTML =
      '<div class="timer-row"><span class="timer-clock" aria-live="off">0:00</span><span class="timer-goal">meta ' + BH.fmtTime(min) + '–' + BH.fmtTime(max) + '</span></div>' +
      '<div class="timer-bar"><i></i><span class="mk" style="left:' + (min / scale) * 100 + '%"></span><span class="mk" style="left:' + (max / scale) * 100 + '%"></span></div>' +
      '<div class="timer-status muted small">Pronto para começar.</div>';
    var clock = el.querySelector('.timer-clock'), bar = el.querySelector('.timer-bar i'), status = el.querySelector('.timer-status');
    function elapsed() { return acc + (running ? (Date.now() - startedAt) / 1000 : 0); }
    function render() {
      var e = elapsed();
      clock.textContent = BH.fmtTime(e);
      bar.style.width = Math.min(100, (e / scale) * 100) + '%';
      var st = e < min ? 'under' : e <= max ? 'in' : 'over';
      el.dataset.state = st;
      status.textContent = !running && e === 0 ? 'Pronto para começar.' : st === 'under' ? 'Abaixo da meta: faltam ' + BH.fmtDur(min - e) + '.' : st === 'in' ? 'Dentro da meta.' : 'Acima da meta: conclua com o resultado.';
      if (opts.onTick) opts.onTick(e);
    }
    var api = {
      start: function () { if (running) return; running = true; startedAt = Date.now(); iv = setInterval(render, 250); render(); },
      pause: function () { if (!running) return; acc = elapsed(); running = false; clearInterval(iv); render(); },
      toggle: function () { running ? api.pause() : api.start(); },
      reset: function () { api.pause(); acc = 0; render(); },
      elapsed: elapsed,
      running: function () { return running; },
      destroy: function () { clearInterval(iv); running = false; }
    };
    render();
    return api;
  };
})();
