/* Prática avulsa: sorteio filtrado, cronômetro, gravação, autoavaliação e anotações. */
(function () {
  'use strict';
  var BH = window.BH;
  var esc = BH.esc;

  BH.practiceTabs = function (active) {
    var d = BH.store.data;
    var items = [['pratica', '#/pratica', 'Treino', null], ['simulada', '#/simulada', 'Simulada', null], ['historico', '#/historico', 'Histórico', d.practices.length + d.mocks.length || null]];
    return '<nav class="subtabs">' + items.map(function (t) {
      return '<a href="' + t[1] + '" class="' + (t[0] === active ? 'active' : '') + '">' + t[2] + (t[3] != null ? ' <span class="tag">' + t[3] + '</span>' : '') + '</a>';
    }).join('') + '</nav>';
  };

  BH.langSeg = function (cur, withMix) {
    var opts = [['pt', 'Português'], ['en', 'English']];
    if (withMix) opts.push(['mix', 'Alternar']);
    return '<div class="seg" role="group" aria-label="Idioma">' + opts.map(function (o) { return '<button type="button" data-lang="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
  };

  BH.suggestHtml = function (q) {
    var sug = BH.suggestStories(q, 3);
    if (!sug.length) return '<p class="muted small">Nenhuma história sua cobre esta pergunta. <a href="#/historia/nova/' + (q.comps.join(',') || '') + '">Escrever uma</a>.</p>';
    return '<div class="suggest">' + sug.map(function (x) {
      var s = x.s;
      var body = s.curta && s.curta.trim() ? s.curta : [s.situacao, s.acao, s.resultado].filter(Boolean).join('\n\n');
      return '<details><summary><span>' + esc(s.title || 'Sem título') + '</span><span class="tag">' + BH.fmtDur(BH.storyTotals(s).sec) + '</span></summary><div class="s-body">' + esc(body || 'História sem texto.') + '</div></details>';
    }).join('') + '</div>';
  };

  BH.pages.pratica = function (view, qid) {
    var d = BH.store.data, p = d.prefs;
    var cleanups = [];
    function clean() { cleanups.forEach(function (f) { try { f(); } catch (e) { /* ok */ } }); cleanups = []; }

    function pool() {
      return BH.filterQuestions({ cat: p.cat, emp: p.emp }).filter(function (q) { return q.id !== 'mot-04'; });
    }

    // ---------- Configuração ----------
    function setup() {
      clean();
      var n = pool().length;
      view.innerHTML =
        '<header class="page-head"><div class="eyebrow">Prática</div><h1>Responda em voz alta</h1>' +
        '<p class="lede">Sorteie uma pergunta, fale como se fosse a entrevista, com o cronômetro ligado, e avalie a resposta logo em seguida. Gravar ajuda a perceber vícios de linguagem e a medir o tempo de verdade.</p></header>' +
        BH.practiceTabs('pratica') +
        '<div class="practice">' +
        '<div class="filters" style="grid-template-columns:1fr"><div class="f-row">' +
          '<label class="field">Categoria<select id="p-cat"><option value="">Todas</option>' + BH.CATS.map(function (c) { return '<option value="' + c.id + '"' + (p.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
          '<label class="field">Empresa<select id="p-emp"><option value="">Todas</option>' + BH.EMPRESAS.map(function (c) { return '<option value="' + c.id + '"' + (p.emp === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
        '</div></div>' +
        '<label class="field">Idioma da pergunta</label><div class="row" style="margin-top:6px">' + BH.langSeg(p.lang, true) + '</div>' +
        '<p class="tag mt" id="p-n">' + n + ' perguntas disponíveis</p>' +
        '<div class="actions"><button type="button" class="btn" id="p-go"' + (n ? '' : ' disabled') + '>Sortear pergunta</button><a class="btn ghost" href="#/simulada">Entrevista simulada</a></div>' +
        (d.practices.length ? '<section class="section"><div class="eyebrow">Últimas práticas</div><div class="list">' + d.practices.slice(-3).reverse().map(function (r) {
          var q = BH.qById[r.qid];
          return '<a class="list-row no-num" href="#/pratica/' + r.qid + '"><span><span class="lr-title">' + esc(q ? BH.qText(q, r.lang) : r.qid) + '</span><span class="lr-sub">' + BH.fmtDateTime(r.at) + ' · ' + BH.fmtTime(r.dur) + '</span></span><span class="lr-meta"><span class="' + BH.scoreClass(r.score) + '-dot">' + r.score + '/10</span></span></a>';
        }).join('') + '</div></section>' : '') +
        '</div>';
      function refresh() { var k = pool().length; BH.$('#p-n', view).textContent = k + ' perguntas disponíveis'; BH.$('#p-go', view).disabled = !k; }
      BH.$('#p-cat', view).onchange = function (e) { p.cat = e.target.value; BH.store.save(); refresh(); };
      BH.$('#p-emp', view).onchange = function (e) { p.emp = e.target.value; BH.store.save(); refresh(); };
      BH.$$('[data-lang]', view).forEach(function (b) {
        b.onclick = function () { p.lang = b.dataset.lang; BH.store.save(); BH.$$('[data-lang]', view).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); };
      });
      BH.$('#p-go', view).onclick = function () {
        var list = pool();
        var recent = d.practices.slice(-10).map(function (r) { return r.qid; });
        var fresh = list.filter(function (q) { return recent.indexOf(q.id) < 0; });
        answer(BH.pick(fresh.length ? fresh : list));
      };
    }

    // ---------- Resposta ----------
    function answer(q) {
      clean();
      var lang = p.lang === 'mix' ? (Math.random() < 0.5 ? 'pt' : 'en') : (p.lang || 'pt');
      var rid = BH.uid();
      var cat = BH.catById[q.cat];
      view.setAttribute('data-title', 'Prática');
      view.innerHTML =
        BH.crumbs(['Prática', '#/pratica'], q.id) +
        '<div class="practice">' +
        '<div class="eyebrow">Pergunta<span class="sep">·</span>' + esc(cat.name) + (q.lps.length ? '<span class="sep">·</span>' + q.lps.map(function (l) { return BH.lpById[l].name; }).join(', ') : '') + '</div>' +
        '<div class="q-card"><h2 id="a-q">' + esc(BH.qText(q, lang)) + '</h2><p class="alt" id="a-alt">' + esc(BH.qText(q, lang === 'en' ? 'pt' : 'en')) + '</p>' +
        '<div class="row"><button type="button" class="btn ghost sm" id="a-swap">' + (lang === 'en' ? 'Ver em português' : 'Ver em inglês') + '</button><a class="btn ghost sm" href="#/pergunta/' + q.id + '">O que avaliam</a></div></div>' +
        '<details class="fold mt"><summary>Histórias sugeridas<span class="tag">' + BH.suggestStories(q, 3).length + '</span></summary><div class="fold-body">' + BH.suggestHtml(q) + '</div></details>' +
        '<div id="a-timer"></div>' +
        '<div class="timer-controls"><button type="button" class="btn" id="a-start">Começar a responder</button><button type="button" class="btn ghost" id="a-reset">Zerar</button></div>' +
        '<div id="a-rec"></div>' +
        '<div class="actions"><button type="button" class="btn accent" id="a-done">Terminar e avaliar</button><button type="button" class="btn ghost" id="a-other">Trocar pergunta</button></div>' +
        '</div>';
      var shown = lang;
      BH.$('#a-swap', view).onclick = function () {
        shown = shown === 'en' ? 'pt' : 'en';
        BH.$('#a-q', view).textContent = BH.qText(q, shown);
        BH.$('#a-alt', view).textContent = BH.qText(q, shown === 'en' ? 'pt' : 'en');
        this.textContent = shown === 'en' ? 'Ver em português' : 'Ver em inglês';
      };
      var tm = BH.timer(BH.$('#a-timer', view), { min: 120, max: 180 });
      var startBtn = BH.$('#a-start', view);
      function syncStart() { startBtn.textContent = tm.running() ? 'Pausar' : tm.elapsed() > 0 ? 'Continuar' : 'Começar a responder'; }
      startBtn.onclick = function () { tm.toggle(); syncStart(); };
      BH.$('#a-reset', view).onclick = function () { tm.reset(); syncStart(); };
      var rec = BH.recorderUI(BH.$('#a-rec', view), { id: 'p-' + rid, onStart: function () { if (!tm.running()) { tm.start(); syncStart(); } } });
      cleanups.push(function () { tm.destroy(); rec.destroy(); });
      BH.$('#a-other', view).onclick = function () {
        var list = pool().filter(function (x) { return x.id !== q.id; });
        if (rec.recording && rec.recording()) rec.stop();
        answer(list.length ? BH.pick(list) : q);
      };
      BH.$('#a-done', view).onclick = function () {
        tm.pause();
        var dur = Math.round(tm.elapsed());
        var btn = this; btn.disabled = true;
        rec.stop().then(function () { evaluate(q, lang, dur, rid, rec.hasClip()); });
      };
    }

    // ---------- Avaliação ----------
    function evaluate(q, lang, dur, rid, hasAudio) {
      clean();
      var checks = {};
      var durOk = dur >= 100 && dur <= 200;
      checks.tempo = durOk;
      var stories = d.stories;
      var sug = BH.suggestStories(q, 1)[0];
      view.innerHTML =
        BH.crumbs(['Prática', '#/pratica'], 'Avaliação') +
        '<div class="practice">' +
        '<div class="eyebrow">Autoavaliação<span class="sep">·</span>' + BH.fmtTime(dur) + (hasAudio ? '<span class="sep">·</span>com gravação' : '') + '</div>' +
        '<div class="q-card"><h2>' + esc(BH.qText(q, lang)) + '</h2></div>' +
        (hasAudio ? '<div class="rec" id="e-audio"><div class="eyebrow">Ouça antes de avaliar</div><div class="rec-player" id="e-player"></div></div>' : '') +
        '<p class="text-2 mt">Marque o que a sua resposta realmente fez. Seja rigoroso: a nota só é útil se for honesta.</p>' +
        '<ul class="checks">' + BH.CHECKLIST.map(function (c) {
          return '<li><label><input type="checkbox" data-k="' + c.id + '"' + (checks[c.id] ? ' checked' : '') + '><span class="c-label">' + esc(c.label) + '</span><span class="c-hint">' + esc(c.hint) + (c.id === 'tempo' ? ' Sua resposta: ' + BH.fmtTime(dur) + '.' : '') + '</span></label></li>';
        }).join('') + '</ul>' +
        '<div class="score"><b id="e-score">0</b><span class="muted">/10</span><span class="tag" id="e-score-txt"></span></div>' +
        (stories.length ? '<label class="field">História usada<select id="e-story"><option value="">Nenhuma ou improvisada</option>' + stories.map(function (s) { return '<option value="' + s.id + '"' + (sug && sug.s.id === s.id ? ' selected' : '') + '>' + esc(s.title || 'Sem título') + '</option>'; }).join('') + '</select></label>' : '') +
        '<label class="field mt">Anotações<textarea id="e-notes" rows="3" placeholder="O que faltou? Que frase funcionou? O que mudar na próxima vez?"></textarea></label>' +
        '<div class="actions"><button type="button" class="btn" id="e-save">Salvar prática</button><button type="button" class="btn ghost" id="e-discard">Descartar</button></div>' +
        '</div>';
      if (hasAudio) BH.mountClip(BH.$('#e-player', view), 'p-' + rid);
      function score() {
        var n = BH.$$('[data-k]', view).filter(function (x) { return x.checked; }).length;
        var s = Math.round((n / BH.CHECKLIST.length) * 10);
        var el = BH.$('#e-score', view);
        el.textContent = s; el.className = BH.scoreClass(s);
        BH.$('#e-score-txt', view).textContent = n + ' de ' + BH.CHECKLIST.length + ' critérios';
        return s;
      }
      BH.$$('[data-k]', view).forEach(function (x) { x.onchange = score; });
      score();
      BH.$('#e-save', view).onclick = function () {
        var c = {};
        BH.$$('[data-k]', view).forEach(function (x) { c[x.dataset.k] = x.checked; });
        var storySel = BH.$('#e-story', view);
        var rec = { id: rid, at: Date.now(), qid: q.id, cat: q.cat, lang: lang, dur: dur, checks: c, score: score(), notes: BH.$('#e-notes', view).value.trim(), storyId: storySel ? storySel.value : '', audio: !!hasAudio };
        d.practices.push(rec);
        BH.store.save();
        saved(rec, q);
      };
      BH.$('#e-discard', view).onclick = function () {
        if (!confirm('Descartar esta prática?')) return;
        if (hasAudio) BH.audio.remove('p-' + rid).catch(function () {});
        setup();
      };
    }

    function saved(rec, q) {
      var last = d.practices.slice(-5);
      var avg = last.reduce(function (s, r) { return s + r.score; }, 0) / last.length;
      view.innerHTML =
        BH.crumbs(['Prática', '#/pratica'], 'Salva') +
        '<div class="practice"><div class="eyebrow">Prática salva</div>' +
        '<div class="score"><b class="' + BH.scoreClass(rec.score) + '">' + rec.score + '</b><span class="muted">/10</span><span class="tag">média das últimas ' + last.length + ': ' + avg.toFixed(1) + '</span></div>' +
        (BH.CHECKLIST.filter(function (c) { return !rec.checks[c.id]; }).length
          ? '<div class="callout warn"><p><b>Para a próxima:</b> ' + BH.CHECKLIST.filter(function (c) { return !rec.checks[c.id]; }).map(function (c) { return esc(c.label.toLowerCase()); }).join('; ') + '.</p></div>'
          : '<div class="callout ok"><p>Todos os critérios atendidos. Tente a mesma pergunta em ' + (rec.lang === 'en' ? 'português' : 'inglês') + ' ou faça uma entrevista simulada.</p></div>') +
        '<div class="actions"><button type="button" class="btn" id="s-next">Próxima pergunta</button><button type="button" class="btn ghost" id="s-again">Repetir esta</button><a class="btn ghost" href="#/historico">Ver histórico</a></div></div>';
      BH.$('#s-next', view).onclick = function () { var list = pool(); answer(BH.pick(list.length ? list : BH.QUESTIONS)); };
      BH.$('#s-again', view).onclick = function () { answer(q); };
    }

    if (qid && BH.qById[qid]) answer(BH.qById[qid]); else setup();
    return clean;
  };
})();
