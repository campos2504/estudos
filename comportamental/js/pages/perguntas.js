/* Banco de perguntas: busca, filtros e página de cada pergunta. */
(function () {
  'use strict';
  var BH = window.BH;
  var esc = BH.esc;
  // Filtros persistem durante a sessão.
  var F = { q: '', cat: '', emp: '', lp: '', show: 'pt' };

  function options(list, cur, all, label) {
    return '<option value="">' + all + '</option>' + list.map(function (x) {
      return '<option value="' + x.id + '"' + (x.id === cur ? ' selected' : '') + '>' + esc(label ? label(x) : x.name) + '</option>';
    }).join('');
  }

  BH.pages.perguntas = function (view, by, val) {
    if (by === 'cat' && BH.catById[val]) { F.cat = val; F.lp = ''; F.emp = ''; }
    if (by === 'lp' && BH.lpById[val]) { F.lp = val; F.cat = ''; F.emp = ''; }
    if (by === 'emp' && val) { F.emp = val; F.cat = ''; F.lp = ''; }
    if (by) { history.replaceState(null, '', '#/perguntas'); }

    view.innerHTML =
      '<header class="page-head"><div class="eyebrow">Banco de perguntas<span class="sep">·</span>' + BH.QUESTIONS.length + ' perguntas<span class="sep">·</span>PT e EN</div>' +
      '<h1>Perguntas reais, com o que se espera da resposta</h1><p class="lede">Cada pergunta traz o que o entrevistador quer avaliar, sinais de resposta forte, sinais de alerta, follow-ups comuns e as histórias suas que melhor se encaixam.</p></header>' +
      '<div class="filters">' +
        '<label class="field">Buscar<input type="search" id="f-q" placeholder="conflito, deadline, Ownership..." value="' + esc(F.q) + '" autocomplete="off"></label>' +
        '<div class="f-row">' +
          '<label class="field">Categoria<select id="f-cat">' + options(BH.CATS, F.cat, 'Todas') + '</select></label>' +
          '<label class="field">Empresa<select id="f-emp">' + options(BH.EMPRESAS, F.emp, 'Todas') + '</select></label>' +
          '<label class="field">Leadership Principle<select id="f-lp">' + options(BH.LPS, F.lp, 'Todos') + '</select></label>' +
        '</div>' +
      '</div>' +
      '<div class="q-count"><span class="tag" id="q-n"></span><div class="seg" role="group" aria-label="Idioma da lista"><button type="button" data-show="pt">Português</button><button type="button" data-show="en">English</button></div></div>' +
      '<div class="list" id="q-list"></div>';

    var list = BH.$('#q-list', view), count = BH.$('#q-n', view);
    function render() {
      var res = BH.filterQuestions(F);
      count.textContent = res.length + (res.length === 1 ? ' pergunta' : ' perguntas') + (F.q || F.cat || F.emp || F.lp ? ' com estes filtros' : '');
      BH.$$('.seg button', view).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.show === F.show)); });
      if (!res.length) {
        list.innerHTML = '<div class="empty"><p>Nenhuma pergunta encontrada.</p><p><button type="button" class="btn ghost sm" id="f-clear">Limpar filtros</button></p></div>';
        BH.$('#f-clear', view).onclick = function () { F.q = F.cat = F.emp = F.lp = ''; BH.rerender(); };
        return;
      }
      list.innerHTML = res.map(function (q) {
        var main = F.show === 'en' ? q.en : q.pt, alt = F.show === 'en' ? q.pt : q.en;
        var n = BH.suggestStories(q, 1).length;
        return '<a class="list-row q-row" href="#/pergunta/' + q.id + '"><span class="lr-num">' + esc(q.id) + '</span>' +
          '<span><span class="lr-title">' + esc(main) + '</span><span class="q-en">' + esc(alt) + '</span></span>' +
          '<span class="lr-meta">' + BH.catTag(q.cat) + (n ? '<span class="ok-dot">história</span>' : '') + '</span></a>';
      }).join('');
    }
    var t;
    BH.$('#f-q', view).addEventListener('input', function (e) { F.q = e.target.value; clearTimeout(t); t = setTimeout(render, 120); });
    BH.$('#f-cat', view).onchange = function (e) { F.cat = e.target.value; render(); };
    BH.$('#f-emp', view).onchange = function (e) { F.emp = e.target.value; render(); };
    BH.$('#f-lp', view).onchange = function (e) { F.lp = e.target.value; render(); };
    BH.$$('.seg button', view).forEach(function (b) { b.onclick = function () { F.show = b.dataset.show; render(); }; });
    render();
    return function () { clearTimeout(t); };
  };

  BH.pages.pergunta = function (view, id) {
    var q = BH.qById[id];
    if (!q) { location.hash = '#/perguntas'; return; }
    var res = BH.filterQuestions(F);
    var idx = res.indexOf(q);
    if (idx < 0) { res = BH.QUESTIONS; idx = res.indexOf(q); }
    var prev = res[idx - 1], next = res[idx + 1];
    var cat = BH.catById[q.cat];
    var sug = BH.suggestStories(q, 3);
    var comps = q.comps.length ? q.comps : [];
    view.setAttribute('data-title', q.id);

    var sugHtml = sug.length
      ? sug.map(function (x) {
          var t = BH.storyTotals(x.s);
          return '<a class="story-pick" href="#/historia/' + x.s.id + '">' + esc(x.s.title || 'Sem título') + '<span class="muted">' + (x.s.comps || []).map(function (c) { return BH.compById[c] ? BH.compById[c].short : c; }).join(', ') + ' · ' + BH.fmtDur(t.sec) + '</span></a>';
        }).join('')
      : '<p class="muted small">Nenhuma história sua cobre ' + (comps.length ? comps.map(function (c) { return BH.compById[c].name.toLowerCase(); }).join(' ou ') : 'esta pergunta') + '.</p>' +
        '<a class="btn ghost sm" href="#/historia/nova/' + (comps.join(',') || '') + '">Escrever uma história</a>';

    view.innerHTML =
      BH.crumbs(['Início', '#/'], ['Perguntas', '#/perguntas'], q.id) +
      '<header class="q-head"><div class="eyebrow"><a class="eyebrow" style="display:inline;color:inherit" href="#/perguntas/cat/' + q.cat + '">' + esc(cat.name) + '</a><span class="sep">·</span>' + esc(q.id) + '</div>' +
      '<h1>' + esc(q.pt) + '</h1><p class="q-en-big"><span class="k">EN</span>' + esc(q.en) + '</p>' +
      '<div class="row"><a class="btn" href="#/pratica/' + q.id + '">Praticar esta pergunta</a></div></header>' +
      '<div class="q-layout"><div>' +
        '<section class="q-block"><div class="eyebrow">O que o entrevistador quer avaliar</div><p class="text-2">' + esc(q.avalia) + '</p></section>' +
        '<section class="q-block"><div class="eyebrow">Sinais de resposta forte</div><ul class="sig-ok">' + q.fortes.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></section>' +
        '<section class="q-block"><div class="eyebrow">Sinais de alerta</div><ul class="sig-bad">' + q.alertas.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></section>' +
        '<section class="q-block"><div class="eyebrow">Follow-ups comuns</div><ul>' + q.followups.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></section>' +
      '</div><aside>' +
        '<section class="q-block"><div class="eyebrow">Histórias sugeridas</div>' + sugHtml + '</section>' +
        (comps.length ? '<section class="q-block"><div class="eyebrow">Competências</div><div class="kv">' + comps.map(function (c) { return '<a href="#/perguntas/cat/' + c + '">' + esc(BH.compById[c].name) + '</a>'; }).join('') + '</div></section>' : '') +
        (q.lps.length ? '<section class="q-block"><div class="eyebrow">Leadership Principles</div><div class="kv">' + q.lps.map(function (l) { return '<a class="lp" href="#/perguntas/lp/' + l + '">' + esc(BH.lpById[l].name) + '</a>'; }).join('') + '</div></section>' : '') +
        (q.emp.length ? '<section class="q-block"><div class="eyebrow">Comum em</div><p class="text-2 small" style="margin:0">' + q.emp.map(function (e) { var m = BH.EMPRESAS.find(function (x) { return x.id === e; }); return m ? m.name : e; }).join(', ') + '</p></section>' : '') +
      '</aside></div>' +
      '<nav class="pager">' +
        (prev ? '<a class="btn ghost" href="#/pergunta/' + prev.id + '" title="' + esc(prev.pt) + '">Anterior</a>' : '<span></span>') +
        (next ? '<a class="btn ghost" href="#/pergunta/' + next.id + '" title="' + esc(next.pt) + '">Próxima</a>' : '<span></span>') +
      '</nav>';
  };
})();
