/* Entrevista simulada: abertura, perguntas encadeadas com follow-ups, encerramento e relatório. */
(function () {
  'use strict';
  var BH = window.BH;
  var esc = BH.esc;

  var GOALS = { abertura: [60, 120], pergunta: [120, 180], followup: [30, 90], encerramento: [60, 180] };
  var KIND_LABEL = { abertura: 'Abertura', pergunta: 'Pergunta', followup: 'Follow-up', encerramento: 'Encerramento' };

  function buildPlan(opts) {
    var nMain = opts.len >= 45 ? 4 : 3; // + abertura + encerramento = 5 ou 6 perguntas
    var pool = BH.filterQuestions({ emp: opts.emp, excludeCat: ['motivacao'] });
    if (pool.length < nMain) pool = BH.filterQuestions({ excludeCat: ['motivacao'] });
    var picked = [], cats = {};
    BH.shuffle(pool).forEach(function (q) { if (picked.length < nMain && !cats[q.cat]) { picked.push(q); cats[q.cat] = 1; } });
    var mainLang = function () { return opts.lang === 'mix' ? (Math.random() < 0.5 ? 'pt' : 'en') : opts.lang; };
    var items = [];
    var tmay = BH.qById['mot-01'], closing = BH.qById['mot-04'];
    var l0 = mainLang();
    items.push({ kind: 'abertura', qid: tmay.id, lang: l0, text: BH.qText(tmay, l0) });
    var fus = BH.shuffle(BH.FOLLOWUPS);
    picked.forEach(function (q, i) {
      var lang = mainLang();
      items.push({ kind: 'pergunta', qid: q.id, lang: lang, text: BH.qText(q, lang) });
      if (opts.followups) {
        // Em português, metade das vezes usa um follow-up específico da pergunta.
        var useSpecific = lang === 'pt' && q.followups.length && Math.random() < 0.5;
        var fu = useSpecific ? BH.pick(q.followups) : (lang === 'en' ? fus[i % fus.length].en : fus[i % fus.length].pt);
        items.push({ kind: 'followup', qid: q.id, lang: lang, text: fu });
      }
    });
    var lc = mainLang();
    items.push({ kind: 'encerramento', qid: closing.id, lang: lc, text: BH.qText(closing, lc) });
    items.forEach(function (it) { var g = GOALS[it.kind]; it.min = g[0]; it.max = g[1]; it.dur = 0; it.rating = 0; it.audio = false; });
    return items;
  }

  function questionCount(items) { return items.filter(function (i) { return i.kind !== 'followup'; }).length; }

  function mockRow(m) {
    var r = m.items.filter(function (i) { return i.rating; });
    var a = r.length ? (r.reduce(function (s, i) { return s + i.rating; }, 0) / r.length).toFixed(1) + '/5' : 'sem nota';
    return '<a class="list-row no-num" href="#/simulada/r/' + m.id + '"><span><span class="lr-title">Simulada de ' + questionCount(m.items) + ' perguntas</span><span class="lr-sub">' + BH.fmtDateTime(m.at) + ' · ' + BH.fmtTime(m.total || 0) + (m.emp ? ' · ' + m.emp : '') + '</span></span><span class="lr-meta"><span class="tag">' + a + '</span></span></a>';
  }
  BH.mockRow = mockRow;

  BH.pages.simulada = function (view, sub, rid) {
    var d = BH.store.data, p = d.prefs;
    var cleanups = [];
    function clean() { cleanups.forEach(function (f) { try { f(); } catch (e) { /* ok */ } }); cleanups = []; }

    if (sub === 'r' && rid) {
      var m = d.mocks.find(function (x) { return x.id === rid; });
      if (!m) { location.hash = '#/simulada'; return; }
      report(m, true);
      return clean;
    }

    // ---------- Configuração ----------
    function setup() {
      clean();
      var opts = { len: p.mockLen || 30, lang: p.lang === 'en' || p.lang === 'mix' ? p.lang : 'pt', emp: p.emp || '', followups: true };
      view.innerHTML =
        '<header class="page-head"><div class="eyebrow">Entrevista simulada<span class="sep">·</span>30–45 min</div><h1>Uma rodada completa, do começo ao fim</h1>' +
        '<p class="lede">Abre com "Tell me about yourself", segue com perguntas de categorias diferentes e follow-ups sorteados, e termina com "Do you have any questions for us?". Cada resposta tem cronômetro e meta própria. No fim, um relatório com tempos, gravações e sua autoavaliação.</p></header>' +
        BH.practiceTabs('simulada') +
        '<div class="practice">' +
        '<label class="field">Duração</label><div class="row" style="margin:6px 0 16px"><div class="seg" role="group" aria-label="Duração" id="m-len"><button type="button" data-len="30" aria-pressed="' + (opts.len < 45) + '">30 min · 5 perguntas</button><button type="button" data-len="45" aria-pressed="' + (opts.len >= 45) + '">45 min · 6 perguntas</button></div></div>' +
        '<label class="field">Idioma</label><div class="row" style="margin:6px 0 16px" id="m-lang">' + BH.langSeg(opts.lang, true) + '</div>' +
        '<label class="field">Empresa<select id="m-emp"><option value="">Qualquer</option>' + BH.EMPRESAS.map(function (e) { return '<option value="' + e.id + '"' + (opts.emp === e.id ? ' selected' : '') + '>' + esc(e.name) + '</option>'; }).join('') + '</select></label>' +
        '<ul class="checks mt"><li><label><input type="checkbox" id="m-fu" checked><span class="c-label">Incluir follow-ups</span><span class="c-hint">Depois de cada pergunta principal, uma pergunta de aprofundamento como "Qual foi o SEU papel exatamente?".</span></label></li></ul>' +
        '<div class="callout"><p>Fale em voz alta, como na entrevista real. A gravação é opcional e pode ser ligada em cada resposta.</p></div>' +
        '<div class="actions"><button type="button" class="btn" id="m-go">Começar entrevista</button></div>' +
        (d.mocks.length ? '<section class="section"><div class="eyebrow">Simulações anteriores</div><div class="list">' + d.mocks.slice(-3).reverse().map(mockRow).join('') + '</div></section>' : '') +
        '</div>';
      BH.$$('[data-len]', view).forEach(function (b) { b.onclick = function () { opts.len = Number(b.dataset.len); p.mockLen = opts.len; BH.store.save(); BH.$$('[data-len]', view).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }; });
      BH.$$('#m-lang [data-lang]', view).forEach(function (b) { b.onclick = function () { opts.lang = b.dataset.lang; BH.$$('#m-lang [data-lang]', view).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }; });
      BH.$('#m-emp', view).onchange = function (e) { opts.emp = e.target.value; };
      BH.$('#m-go', view).onclick = function () {
        opts.followups = BH.$('#m-fu', view).checked;
        var mock = { id: BH.uid(), at: Date.now(), len: opts.len, lang: opts.lang, emp: opts.emp, items: buildPlan(opts), notes: '' };
        run(mock, 0);
      };
    }

    // ---------- Sessão ----------
    function run(mock, idx) {
      clean();
      var it = mock.items[idx];
      var total = mock.items.length;
      var qNum = questionCount(mock.items.slice(0, idx + 1));
      var next = mock.items[idx + 1];
      var q = BH.qById[it.qid];
      var sessionStart = mock.startedAt || (mock.startedAt = Date.now());
      view.setAttribute('data-title', 'Entrevista simulada');
      view.innerHTML =
        '<div class="practice">' +
        '<div class="mock-top"><span class="eyebrow" style="margin:0">' + KIND_LABEL[it.kind] + (it.kind === 'followup' ? '' : '<span class="sep">·</span>' + qNum + ' de ' + questionCount(mock.items)) + '</span><span class="tag" id="m-clock">0:00</span></div>' +
        '<div class="mock-steps">' + mock.items.map(function (x, k) { return '<i class="' + (k < idx ? 'done' : k === idx ? 'cur' : '') + '"></i>'; }).join('') + '</div>' +
        (it.kind === 'followup'
          ? '<div class="q-card"><p class="alt">' + esc(BH.qText(q, it.lang)) + '</p><div class="fu-box"><h2>' + esc(it.text) + '</h2></div></div>'
          : '<div class="q-card"><h2>' + esc(it.text) + '</h2>' + (q && it.kind === 'pergunta' ? '<p class="alt">' + esc(BH.catById[q.cat].name) + '</p>' : '') + '</div>') +
        (it.kind === 'pergunta' ? '<details class="fold mt"><summary>Histórias sugeridas<span class="tag">' + BH.suggestStories(q, 3).length + '</span></summary><div class="fold-body">' + BH.suggestHtml(q) + '</div></details>' : '') +
        (it.kind === 'encerramento' ? '<details class="fold mt"><summary>Ideias de perguntas</summary><div class="fold-body"><ul class="text-2"><li>Como seria um primeiro trimestre de sucesso nesta função?</li><li>Qual é o maior desafio do time nos próximos seis meses?</li><li>Como o time lida com discordâncias técnicas?</li></ul></div></details>' : '') +
        '<div id="m-timer"></div>' +
        '<div class="timer-controls"><button type="button" class="btn" id="m-start">Começar a responder</button></div>' +
        '<div id="m-rec"></div>' +
        '<div class="actions"><button type="button" class="btn accent" id="m-next">' + (next ? (next.kind === 'followup' ? 'Ir para o follow-up' : 'Próxima pergunta') : 'Encerrar e ver relatório') + '</button>' +
        '<button type="button" class="btn ghost" id="m-quit">Abandonar</button></div>' +
        '</div>';
      var tm = BH.timer(BH.$('#m-timer', view), { min: it.min, max: it.max });
      var sb = BH.$('#m-start', view);
      function sync() { sb.textContent = tm.running() ? 'Pausar' : tm.elapsed() > 0 ? 'Continuar' : 'Começar a responder'; }
      sb.onclick = function () { tm.toggle(); sync(); };
      var rec = BH.recorderUI(BH.$('#m-rec', view), { id: 'm-' + mock.id + '-' + idx, label: KIND_LABEL[it.kind], onStart: function () { if (!tm.running()) { tm.start(); sync(); } } });
      var clock = BH.$('#m-clock', view);
      var iv = setInterval(function () { clock.textContent = 'total ' + BH.fmtTime((Date.now() - sessionStart) / 1000); }, 500);
      cleanups.push(function () { clearInterval(iv); tm.destroy(); rec.destroy(); });
      BH.$('#m-next', view).onclick = function () {
        var btn = this; btn.disabled = true;
        tm.pause();
        it.dur = Math.round(tm.elapsed());
        rec.stop().then(function (has) {
          it.audio = !!has || rec.hasClip();
          if (next) run(mock, idx + 1);
          else { mock.total = Math.round((Date.now() - sessionStart) / 1000); report(mock, false); }
        });
      };
      BH.$('#m-quit', view).onclick = function () {
        if (!confirm('Abandonar a entrevista simulada? O progresso desta sessão será perdido.')) return;
        mock.items.forEach(function (x, k) { BH.audio.remove('m-' + mock.id + '-' + k).catch(function () {}); });
        setup();
      };
    }

    // ---------- Relatório ----------
    function report(mock, savedAlready) {
      clean();
      var answered = mock.items.filter(function (i) { return i.dur > 0; });
      var inGoal = mock.items.filter(function (i) { return i.dur >= i.min && i.dur <= i.max; }).length;
      var talk = mock.items.reduce(function (s, i) { return s + (i.dur || 0); }, 0);
      view.setAttribute('data-title', 'Relatório da simulada');
      view.innerHTML =
        BH.crumbs(['Prática', '#/pratica'], ['Simulada', '#/simulada'], 'Relatório') +
        '<header class="page-head"><div class="eyebrow">Relatório<span class="sep">·</span>' + BH.fmtDateTime(mock.at) + '</div><h1>Entrevista simulada</h1></header>' +
        '<div class="metrics" style="margin-top:0"><div><b>' + questionCount(mock.items) + '</b><span>perguntas</span></div><div><b>' + BH.fmtTime(mock.total || talk) + '</b><span>duração total</span></div>' +
        '<div><b>' + inGoal + '<span class="muted">/' + mock.items.length + '</span></b><span>respostas na meta</span></div><div><b id="r-avg">—</b><span>autoavaliação média</span></div></div>' +
        (answered.length < mock.items.length ? '<p class="muted small">' + (mock.items.length - answered.length) + ' resposta(s) sem tempo registrado (cronômetro não iniciado).</p>' : '') +
        '<p class="text-2 mt">Dê uma nota de 1 a 5 para cada resposta. Ouça as gravações antes, se houver.</p>' +
        '<div class="list">' + mock.items.map(function (it, k) {
          var st = it.dur === 0 ? '<span class="tag">sem tempo</span>' : it.dur < it.min ? '<span class="warn-dot">curta · ' + BH.fmtTime(it.dur) + '</span>' : it.dur > it.max ? '<span class="warn-dot">longa · ' + BH.fmtTime(it.dur) + '</span>' : '<span class="ok-dot">' + BH.fmtTime(it.dur) + '</span>';
          return '<div class="report-item"><div class="ri-head"><span class="eyebrow" style="margin:0">' + KIND_LABEL[it.kind] + '<span class="sep">·</span>meta ' + BH.fmtTime(it.min) + '–' + BH.fmtTime(it.max) + '</span>' + st + '</div>' +
            '<div class="ri-text">' + esc(it.text) + '</div>' +
            (it.audio ? '<div class="rec-player" data-clip="m-' + mock.id + '-' + k + '"></div>' : '') +
            '<div class="row mt"><span class="tag">Nota</span><div class="rate" data-i="' + k + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-r="' + n + '" aria-pressed="' + (it.rating === n) + '" aria-label="Nota ' + n + '">' + n + '</button>'; }).join('') + '</div>' +
            (it.qid && it.kind === 'pergunta' ? '<a class="tag" href="#/pergunta/' + it.qid + '">ver pergunta</a>' : '') + '</div></div>';
        }).join('') + '</div>' +
        '<label class="field mt">Anotações gerais<textarea id="r-notes" rows="3" placeholder="Pontos fortes, o que repetiu, que história faltou...">' + esc(mock.notes || '') + '</textarea></label>' +
        '<div class="actions"><button type="button" class="btn" id="r-save">' + (savedAlready ? 'Salvar alterações' : 'Salvar relatório') + '</button><button type="button" class="btn ghost" id="r-new">Nova simulada</button>' + (savedAlready ? '<button type="button" class="btn danger sm" id="r-del">Excluir</button>' : '') + '</div>';
      BH.$$('[data-clip]', view).forEach(function (el) { BH.mountClip(el, el.dataset.clip); });
      function avg() {
        var r = mock.items.filter(function (i) { return i.rating; });
        BH.$('#r-avg', view).textContent = r.length ? (r.reduce(function (s, i) { return s + i.rating; }, 0) / r.length).toFixed(1) + '/5' : '—';
      }
      avg();
      BH.$$('.rate', view).forEach(function (g) {
        g.addEventListener('click', function (e) {
          var b = e.target.closest('[data-r]'); if (!b) return;
          var it = mock.items[Number(g.dataset.i)];
          it.rating = Number(b.dataset.r);
          BH.$$('[data-r]', g).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          avg();
        });
      });
      function save() {
        mock.notes = BH.$('#r-notes', view).value.trim();
        var i = d.mocks.findIndex(function (x) { return x.id === mock.id; });
        if (i >= 0) d.mocks[i] = mock; else d.mocks.push(mock);
        BH.store.save();
      }
      BH.$('#r-save', view).onclick = function () { save(); BH.toast('Relatório salvo.'); location.hash = '#/simulada/r/' + mock.id; };
      BH.$('#r-new', view).onclick = function () {
        if (!savedAlready && !confirm('Sair sem salvar este relatório?')) return;
        if (location.hash === '#/simulada') setup(); else location.hash = '#/simulada';
      };
      var del = BH.$('#r-del', view);
      if (del) del.onclick = function () {
        if (!confirm('Excluir este relatório e as gravações dele?')) return;
        d.mocks = d.mocks.filter(function (x) { return x.id !== mock.id; });
        mock.items.forEach(function (x, k) { BH.audio.remove('m-' + mock.id + '-' + k).catch(function () {}); });
        BH.store.save();
        location.hash = '#/historico';
      };
    }


    setup();
    return clean;
  };
})();
