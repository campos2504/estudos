/* Banco de histórias: lista, editor STAR, matriz de cobertura e revisão espaçada. */
(function () {
  'use strict';
  var BH = window.BH;
  var esc = BH.esc;

  function tabs(active) {
    var due = BH.dueStories().length;
    var items = [['historias', '#/historias', 'Histórias', BH.store.data.stories.length], ['matriz', '#/matriz', 'Matriz', null], ['revisao', '#/revisao', 'Revisão', due || null]];
    return '<nav class="subtabs">' + items.map(function (t) {
      return '<a href="' + t[1] + '" class="' + (t[0] === active ? 'active' : '') + '">' + t[2] + (t[3] != null ? ' <span class="tag">' + t[3] + '</span>' : '') + '</a>';
    }).join('') + '</nav>';
  }
  BH.storyTabs = tabs;

  function compNames(s) { return (s.comps || []).map(function (c) { return BH.compById[c] ? BH.compById[c].short : c; }).join(', '); }

  // ---------- Lista ----------
  BH.pages.historias = function (view) {
    var stories = BH.store.data.stories.slice().sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
    var cov = BH.coverage();
    view.innerHTML =
      '<header class="page-head"><div class="eyebrow">Banco de histórias<span class="sep">·</span>cobertura ' + cov.pct + '%</div>' +
      '<h1>Suas histórias</h1><p class="lede">Escreva cada história uma vez, no formato STAR, e reutilize em várias perguntas. Marque as competências que ela demonstra para receber sugestões e ver as lacunas.</p>' +
      '<div class="actions"><a class="btn" href="#/historia/nova">Nova história</a></div></header>' +
      tabs('historias') +
      (stories.length
        ? '<div class="list">' + stories.map(function (s, i) {
            var t = BH.storyTotals(s), sc = BH.storyScore(s);
            return '<a class="list-row" href="#/historia/' + s.id + '"><span class="lr-num">' + BH.pad(i + 1) + '</span>' +
              '<span><span class="lr-title">' + esc(s.title || 'Sem título') + '</span><span class="lr-sub">' + (compNames(s) || 'sem competências marcadas') + '</span></span>' +
              '<span class="lr-meta"><span class="tag">' + t.total + ' palavras · ' + BH.fmtDur(t.sec) + '</span><span class="' + (sc >= 75 ? 'ok-dot' : sc >= 50 ? 'warn-dot' : 'bad-dot') + '">' + sc + '%</span>' +
              (s.srs ? '<span class="' + (BH.isDue(s) ? 'acc-dot' : 'tag') + '">revisão ' + BH.dueLabel(s) + '</span>' : '') + '</span></a>';
          }).join('') + '</div><p class="muted small mt">A porcentagem indica prontidão: contexto curto, papel explícito, ação detalhada em primeira pessoa, número no resultado, aprendizado, versão curta e competências marcadas.</p>'
        : '<div class="empty"><p><b>Nenhuma história ainda.</b> Comece pelo projeto de que você mais se orgulha, depois por um conflito e por uma falha. Essas três cobrem boa parte das perguntas.</p><p><a class="btn" href="#/historia/nova">Escrever a primeira</a></p></div>');
  };

  // ---------- Editor ----------
  BH.pages.historia = function (view, id, preset) {
    var d = BH.store.data;
    var isNew = id === 'nova';
    var existing = isNew ? null : d.stories.find(function (s) { return s.id === id; });
    if (!isNew && !existing) { location.hash = '#/historias'; return; }
    var s = existing ? JSON.parse(JSON.stringify(existing)) : { id: null, title: '', situacao: '', tarefa: '', acao: '', resultado: '', aprendizado: '', curta: '', comps: [], lps: [] };
    if (isNew && preset) s.comps = preset.split(',').filter(function (c) { return BH.compById[c]; });
    view.setAttribute('data-title', isNew ? 'Nova história' : (s.title || 'História'));

    var fieldsHtml = BH.STORY_FIELDS.map(function (f) {
      return '<div class="sf-field" data-field="' + f.id + '"><div class="sf-head"><label for="sf-' + f.id + '"><span class="sf-letter">' + f.letter + '</span>' + f.label + '</label><span class="sf-count"></span></div>' +
        '<textarea id="sf-' + f.id + '" rows="' + (f.id === 'acao' ? 7 : 3) + '" placeholder="' + esc(f.ph) + '">' + esc(s[f.id]) + '</textarea><ul class="hints"></ul></div>';
    }).join('');

    view.innerHTML =
      BH.crumbs(['Início', '#/'], ['Histórias', '#/historias'], isNew ? 'Nova' : (s.title || 'Sem título')) +
      '<div class="story-form">' +
      '<header class="page-head"><div class="eyebrow">' + (isNew ? 'Nova história' : 'Editar história') + '<span class="sep">·</span>STAR</div>' +
      '<label class="field">Título curto, para você reconhecer a história<input type="text" class="title-input" id="sf-title" placeholder="Ex.: Migração do serviço de pagamentos" value="' + esc(s.title) + '" maxlength="120"></label></header>' +

      '<div class="totals"><div><b id="t-words">0</b><span>palavras</span></div><div><b id="t-time">0 s</b><span>min de fala</span></div><div><b id="t-score">0%</b><span>prontidão</span></div></div>' +
      '<div class="prop" id="t-prop"></div><div class="prop-legend">' + BH.STORY_FIELDS.map(function (f) { return '<span class="l-' + f.id + '">' + f.letter + '</span>'; }).join('') + '<span class="muted" id="t-prop-txt"></span></div>' +
      '<p class="muted small mt">Ritmo estimado de ' + BH.WPM + ' palavras por minuto. Versão longa: 350–450 palavras (≈ 3 min). Ação ≈ 55% do total.</p>' +

      fieldsHtml +

      '<div class="sf-field"><div class="sf-head"><label for="sf-curta"><span class="sf-letter">1m</span>Versão curta</label><span class="sf-count" id="c-count"></span></div>' +
      '<textarea id="sf-curta" rows="4" placeholder="A mesma história em 120–150 palavras (≈ 1 min). Uma frase de contexto, duas ou três ações, o resultado com número.">' + esc(s.curta) + '</textarea>' +
      '<div class="row mt"><button type="button" class="btn ghost sm" id="sf-draft">Montar rascunho a partir do STAR</button></div></div>' +

      '<details class="fold"><summary>Versão longa (3 min)<span class="tag" id="l-count"></span></summary><div class="fold-body"><div class="long-text" id="sf-long"></div></div></details>' +

      '<div class="sf-field"><div class="sf-head"><label>Competências que esta história demonstra</label><span class="sf-count" id="comp-count"></span></div>' +
      '<div class="chips" id="sf-comps">' + BH.COMPS.map(function (c) { return '<button type="button" class="chip" data-c="' + c.id + '" aria-pressed="' + (s.comps.indexOf(c.id) >= 0) + '" title="' + esc(c.desc) + '">' + esc(c.name) + '</button>'; }).join('') + '</div></div>' +

      '<details class="fold"' + (s.lps.length ? ' open' : '') + '><summary>Leadership Principles<span class="tag" id="lp-count"></span></summary><div class="fold-body">' +
      '<div class="chips" id="sf-lps">' + BH.LPS.map(function (l) { return '<button type="button" class="chip" data-l="' + l.id + '" aria-pressed="' + (s.lps.indexOf(l.id) >= 0) + '" title="' + esc(l.pt) + '">' + esc(l.name) + '</button>'; }).join('') + '</div></div></details>' +

      '<div id="sf-match"></div>' +

      '<div class="sticky-actions"><button type="button" class="btn" id="sf-save">' + (isNew ? 'Salvar história' : 'Salvar') + '</button>' +
      (isNew ? '' : '<a class="btn ghost" href="#/revisao/' + s.id + '">Ensaiar</a>') +
      '<span class="save-state" id="sf-state"></span><span class="spacer"></span>' +
      (isNew ? '' : '<button type="button" class="btn danger sm" id="sf-del">Excluir</button>') + '</div>' +
      '</div>';

    var dirty = false, timer = null;
    var stateEl = BH.$('#sf-state', view);

    function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight + 2, 96) + 'px'; }

    function update() {
      var tot = BH.storyTotals(s);
      BH.STORY_FIELDS.forEach(function (f) {
        var box = BH.$('[data-field="' + f.id + '"]', view);
        var w = tot.per[f.id];
        var cnt = BH.$('.sf-count', box);
        cnt.textContent = w + ' palavras · ' + BH.fmtDur(BH.speakSec(w)) + ' · alvo ' + f.target[0] + '–' + f.target[1];
        cnt.className = 'sf-count' + (w >= f.target[0] && w <= f.target[1] ? ' in' : w > f.target[1] ? ' over' : '');
        BH.$('.hints', box).innerHTML = BH.fieldHints(f.id, s).map(function (h) { return '<li class="' + h.kind + '">' + esc(h.text) + '</li>'; }).join('');
      });
      BH.$('#t-words', view).textContent = tot.total;
      BH.$('#t-time', view).textContent = BH.fmtTime(tot.sec);
      BH.$('#t-score', view).textContent = BH.storyScore(s) + '%';
      BH.$('#t-prop', view).innerHTML = tot.total ? BH.STORY_FIELDS.map(function (f) { return '<i class="p-' + f.id + '" style="width:' + (tot.per[f.id] / tot.total) * 100 + '%"></i>'; }).join('') : '';
      BH.$('#t-prop-txt', view).textContent = tot.total ? BH.STORY_FIELDS.map(function (f) { return Math.round((tot.per[f.id] / tot.total) * 100); }).join(' / ') + ' %' : '';
      var cw = tot.shortWords;
      var cc = BH.$('#c-count', view);
      cc.textContent = cw + ' palavras · ' + BH.fmtDur(tot.shortSec) + ' · alvo 120–150';
      cc.className = 'sf-count' + (cw >= 110 && cw <= 160 ? ' in' : cw > 160 ? ' over' : '');
      BH.$('#l-count', view).textContent = tot.total + ' palavras · ' + BH.fmtDur(tot.sec);
      BH.$('#sf-long', view).innerHTML = BH.STORY_FIELDS.filter(function (f) { return (s[f.id] || '').trim(); }).map(function (f) {
        return '<b>' + f.label.toUpperCase() + '</b>\n' + esc(s[f.id].trim());
      }).join('\n\n') || '<span class="muted">Preencha os campos STAR para ver a versão longa completa.</span>';
      BH.$('#comp-count', view).textContent = s.comps.length + ' marcadas';
      BH.$('#lp-count', view).textContent = s.lps.length + ' de 16';
      // Perguntas que esta história responde bem
      var matches = BH.QUESTIONS.filter(function (q) { return q.comps.some(function (c) { return s.comps.indexOf(c) >= 0; }); });
      BH.$('#sf-match', view).innerHTML = s.comps.length
        ? '<details class="fold"><summary>Perguntas que esta história pode responder<span class="tag">' + matches.length + '</span></summary><div class="fold-body"><div class="list">' +
          matches.slice(0, 12).map(function (q) { return '<a class="list-row no-num" href="#/pergunta/' + q.id + '"><span><span class="lr-title">' + esc(q.pt) + '</span></span><span class="lr-meta">' + BH.catTag(q.cat) + '</span></a>'; }).join('') +
          '</div>' + (matches.length > 12 ? '<p class="muted small mt">E mais ' + (matches.length - 12) + '.</p>' : '') + '</div></details>'
        : '';
    }

    function persist(manual) {
      if (!s.title.trim() && !BH.storyTotals(s).total) { if (manual) BH.toast('Escreva um título ou algum campo antes de salvar.'); return false; }
      var now = Date.now();
      if (!s.id) {
        s.id = BH.uid(); s.created = now; s.srs = BH.newSrs();
        d.stories.push(s);
      } else {
        var i = d.stories.findIndex(function (x) { return x.id === s.id; });
        s.updated = now;
        if (i >= 0) d.stories[i] = s; else d.stories.push(s);
      }
      s.updated = now;
      BH.store.save();
      dirty = false;
      stateEl.textContent = 'Salvo às ' + BH.pad(new Date().getHours()) + ':' + BH.pad(new Date().getMinutes());
      BH.updateBadges();
      return true;
    }

    function onChange() {
      dirty = true;
      stateEl.textContent = 'Alterações não salvas';
      update();
      if (!isNew || s.id) { clearTimeout(timer); timer = setTimeout(function () { persist(false); }, 700); }
    }

    BH.STORY_FIELDS.concat([{ id: 'curta' }]).forEach(function (f) {
      var ta = BH.$('#sf-' + f.id, view);
      autosize(ta);
      ta.addEventListener('input', function () { s[f.id] = ta.value; autosize(ta); onChange(); });
    });
    BH.$('#sf-title', view).addEventListener('input', function (e) { s.title = e.target.value; onChange(); });
    BH.$('#sf-comps', view).addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      var c = b.dataset.c, i = s.comps.indexOf(c);
      if (i >= 0) s.comps.splice(i, 1); else s.comps.push(c);
      b.setAttribute('aria-pressed', String(i < 0));
      onChange();
    });
    BH.$('#sf-lps', view).addEventListener('click', function (e) {
      var b = e.target.closest('[data-l]'); if (!b) return;
      var l = b.dataset.l, i = s.lps.indexOf(l);
      if (i >= 0) s.lps.splice(i, 1); else s.lps.push(l);
      b.setAttribute('aria-pressed', String(i < 0));
      onChange();
    });
    BH.$('#sf-draft', view).onclick = function () {
      if (s.curta.trim() && !confirm('Substituir a versão curta atual pelo rascunho?')) return;
      var first = function (t) { var m = String(t || '').trim().match(/^[^.!?]+[.!?]?/); return m ? m[0].trim() : ''; };
      var acoes = String(s.acao || '').trim().match(/[^.!?]+[.!?]?/g) || [];
      var parts = [first(s.situacao), first(s.tarefa)].concat(acoes.slice(0, 3).map(function (x) { return x.trim(); })).concat([first(s.resultado), first(s.aprendizado)]).filter(Boolean);
      s.curta = parts.join(' ');
      var ta = BH.$('#sf-curta', view); ta.value = s.curta; autosize(ta);
      onChange();
      if (!s.curta) BH.toast('Preencha os campos STAR primeiro.');
    };
    BH.$('#sf-save', view).onclick = function () {
      clearTimeout(timer);
      var wasNew = isNew && !existing;
      if (persist(true)) {
        BH.toast('História salva.');
        if (wasNew) { isNew = false; location.replace('#/historia/' + s.id); }
      }
    };
    var del = BH.$('#sf-del', view);
    if (del) del.onclick = function () {
      if (!confirm('Excluir esta história? Esta ação não pode ser desfeita.')) return;
      d.stories = d.stories.filter(function (x) { return x.id !== s.id; });
      BH.store.save();
      BH.toast('História excluída.');
      location.hash = '#/historias';
    };

    update();
    return function () { clearTimeout(timer); if (dirty && s.id) persist(false); };
  };

  // ---------- Matriz ----------
  BH.pages.matriz = function (view) {
    var stories = BH.store.data.stories;
    var cov = BH.coverage();
    function table(rows, getList, linkFn, nameFn) {
      return '<div class="matrix-wrap"><table class="matrix"><thead><tr><th class="rowh">' + '' + '</th>' +
        stories.map(function (s, i) { return '<th><a href="#/historia/' + s.id + '" title="' + esc(s.title || 'Sem título') + '">' + BH.pad(i + 1) + '</a></th>'; }).join('') +
        '<th>Total</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var list = getList(r);
          return '<tr class="' + (list.length ? '' : 'gap') + '"><td class="rowh"><a href="' + linkFn(r) + '" style="color:inherit">' + esc(nameFn(r)) + '</a></td>' +
            stories.map(function (s) { return '<td>' + (list.indexOf(s) >= 0 ? '<span class="cell-on" aria-label="sim"></span>' : '<span class="cell-off" aria-label="não"></span>') + '</td>'; }).join('') +
            '<td class="cnt">' + list.length + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    view.innerHTML =
      '<header class="page-head"><div class="eyebrow">Matriz de cobertura</div><h1>Competências × histórias</h1>' +
      '<p class="lede">Cada linha é uma competência; cada coluna, uma história sua. Linhas sem nenhuma marca são lacunas: perguntas desse tipo vão te pegar sem história pronta.</p></header>' +
      tabs('matriz') +
      '<div class="metrics" style="margin-top:0"><div><b>' + cov.covered + '<span class="muted">/' + BH.COMPS.length + '</span></b><span>competências cobertas</span></div><div><b>' + cov.pct + '%</b><span>cobertura</span></div>' +
      '<div><b>' + cov.lpCovered + '<span class="muted">/' + BH.LPS.length + '</span></b><span>Leadership Principles</span></div><div><b>' + stories.length + '</b><span>histórias</span></div></div>' +
      (cov.gaps.length
        ? '<div class="callout warn"><p><b>Lacunas:</b> ' + cov.gaps.map(function (g) { return '<a href="#/historia/nova/' + g.id + '">nenhuma história de ' + esc(g.name.toLowerCase()) + '</a>'; }).join(', ') + '.</p></div>'
        : '<div class="callout ok"><p><b>Todas as competências têm pelo menos uma história.</b> O próximo passo é ter duas para as mais cobradas: conflito, falha, liderança e impacto.</p></div>') +
      (stories.length
        ? '<section class="section"><div class="eyebrow">Competências</div>' + table(BH.COMPS, function (c) { return cov.comp[c.id]; }, function (c) { return '#/perguntas/cat/' + c.id; }, function (c) { return c.name; }) +
          '<ul class="legend-list">' + stories.map(function (s, i) { return '<li><span class="mono">' + BH.pad(i + 1) + '</span><a href="#/historia/' + s.id + '">' + esc(s.title || 'Sem título') + '</a></li>'; }).join('') + '</ul></section>' +
          '<section class="section"><div class="eyebrow">Leadership Principles</div>' +
          (cov.lpGaps.length ? '<p class="muted small">Sem história: ' + cov.lpGaps.map(function (l) { return esc(l.name); }).join(', ') + '.</p>' : '') +
          table(BH.LPS, function (l) { return cov.lp[l.id]; }, function (l) { return '#/perguntas/lp/' + l.id; }, function (l) { return l.name; }) + '</section>'
        : '<div class="empty"><p>Cadastre histórias e marque as competências de cada uma para ver a matriz.</p><p><a class="btn" href="#/historia/nova">Nova história</a></p></div>');
  };

  // ---------- Revisão espaçada ----------
  BH.pages.revisao = function (view, focusId) {
    var d = BH.store.data;
    var due = BH.dueStories();
    var upcoming = d.stories.filter(function (s) { return !BH.isDue(s); }).sort(function (a, b) { return (a.srs ? a.srs.due : 0) - (b.srs ? b.srs.due : 0); });
    var focus = focusId ? d.stories.find(function (s) { return s.id === focusId; }) : null;
    var cleanups = [];

    view.innerHTML =
      '<header class="page-head"><div class="eyebrow">Revisão espaçada<span class="sep">·</span>1, 3, 7 e 14 dias</div><h1>Reensaie suas histórias</h1>' +
      '<p class="lede">Conte a história em voz alta, de memória, com o cronômetro ligado. Só depois abra o texto para conferir o que esqueceu. Se foi bem, ela volta em um intervalo maior; se não, volta amanhã.</p></header>' +
      tabs('revisao') +
      '<div id="rv-focus"></div>' +
      '<section><div class="eyebrow">Pendentes hoje<span class="sep">·</span>' + due.length + '</div>' +
      (due.length ? '<div class="list" id="rv-due">' + due.map(row).join('') + '</div>' : '<div class="empty"><p>' + (d.stories.length ? 'Nenhuma revisão pendente. Volte amanhã ou ensaie uma história qualquer abaixo.' : 'Cadastre histórias para começar a revisar.') + '</p>' + (d.stories.length ? '' : '<p><a class="btn" href="#/historia/nova">Nova história</a></p>') + '</div>') +
      '</section>' +
      (upcoming.length ? '<section class="section"><div class="eyebrow">Próximas</div><div class="list">' + upcoming.map(row).join('') + '</div></section>' : '');

    function row(s) {
      var step = s.srs ? s.srs.step : 0;
      return '<a class="list-row no-num" href="#/revisao/' + s.id + '"><span><span class="lr-title">' + esc(s.title || 'Sem título') + '</span><span class="lr-sub">' + (compNames(s) || '—') + '</span></span>' +
        '<span class="lr-meta"><span class="tag">intervalo ' + BH.SRS_DAYS[Math.min(step, 3)] + 'd</span><span class="' + (BH.isDue(s) ? 'acc-dot' : 'tag') + '">' + BH.dueLabel(s) + '</span></span></a>';
    }

    if (focus) {
      view.setAttribute('data-title', 'Ensaiar: ' + (focus.title || 'história'));
      var box = BH.$('#rv-focus', view);
      var hasShort = BH.words(focus.curta) > 20;
      box.innerHTML = '<section class="practice" style="margin-bottom:36px"><div class="eyebrow">Ensaiando' + (BH.isDue(focus) ? '<span class="sep">·</span>pendente' : '') + '</div>' +
        '<div class="q-card"><h2>' + esc(focus.title || 'Sem título') + '</h2><p class="alt">' + (compNames(focus) || '') + '</p></div>' +
        '<div class="row"><div class="seg" role="group" aria-label="Versão"><button type="button" data-v="curta" aria-pressed="' + hasShort + '">Curta · 1 min</button><button type="button" data-v="longa" aria-pressed="' + !hasShort + '">Longa · 3 min</button></div></div>' +
        '<div id="rv-timer"></div><div class="timer-controls"><button type="button" class="btn" id="rv-start">Começar</button><button type="button" class="btn ghost" id="rv-reset">Zerar</button></div>' +
        '<details class="fold mt"><summary>Mostrar o texto para conferir</summary><div class="fold-body"><div class="long-text" id="rv-text"></div></div></details>' +
        '<div class="actions"><button type="button" class="btn" id="rv-good">Ensaiei bem</button><button type="button" class="btn ghost" id="rv-bad">Preciso rever</button></div>' +
        '<p class="muted small">"Ensaiei bem" avança o intervalo (1 → 3 → 7 → 14 dias). "Preciso rever" volta para 1 dia.</p></section>';
      var version = hasShort ? 'curta' : 'longa';
      var tm;
      function setVersion(v) {
        version = v;
        BH.$$('[data-v]', box).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
        if (tm) tm.destroy();
        tm = BH.timer(BH.$('#rv-timer', box), v === 'curta' ? { min: 50, max: 80 } : { min: 120, max: 180 });
        BH.$('#rv-start', box).textContent = 'Começar';
        BH.$('#rv-text', box).innerHTML = v === 'curta'
          ? (focus.curta ? esc(focus.curta) : '<span class="muted">Sem versão curta. <a href="#/historia/' + focus.id + '">Escrever agora</a>.</span>')
          : BH.STORY_FIELDS.filter(function (f) { return (focus[f.id] || '').trim(); }).map(function (f) { return '<b>' + f.label.toUpperCase() + '</b>\n' + esc(focus[f.id].trim()); }).join('\n\n');
      }
      setVersion(version);
      BH.$$('[data-v]', box).forEach(function (b) { b.onclick = function () { setVersion(b.dataset.v); }; });
      BH.$('#rv-start', box).onclick = function () { tm.toggle(); this.textContent = tm.running() ? 'Pausar' : 'Continuar'; };
      BH.$('#rv-reset', box).onclick = function () { tm.reset(); BH.$('#rv-start', box).textContent = 'Começar'; };
      function finish(good) {
        var st = d.stories.find(function (x) { return x.id === focus.id; });
        var days = BH.rehearse(st, good);
        BH.store.save();
        BH.toast(good ? 'Próxima revisão em ' + days + (days === 1 ? ' dia.' : ' dias.') : 'Volta amanhã.');
        var nextDue = BH.dueStories()[0];
        location.hash = nextDue ? '#/revisao/' + nextDue.id : '#/revisao';
      }
      BH.$('#rv-good', box).onclick = function () { finish(true); };
      BH.$('#rv-bad', box).onclick = function () { finish(false); };
      cleanups.push(function () { if (tm) tm.destroy(); });
    }
    return function () { cleanups.forEach(function (f) { f(); }); };
  };
})();
