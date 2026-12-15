/* Fundamentos: lista de aulas e aula passo a passo. */
(function () {
  'use strict';
  var BH = window.BH;
  var esc = BH.esc;

  BH.pages.aulas = function (view) {
    var done = BH.LESSONS.filter(function (l) { return BH.lessonStats(l).done; }).length;
    view.innerHTML =
      '<header class="page-head"><div class="eyebrow">Fundamentos<span class="sep">·</span>' + done + '/' + BH.LESSONS.length + ' vistas</div>' +
      '<h1>Aulas curtas, passo a passo</h1><p class="lede">Do que a entrevista avalia até frases úteis em inglês. Cada aula tem de 3 a 5 passos e leva poucos minutos.</p></header>' +
      '<div class="list">' + BH.LESSONS.map(function (l, i) {
        var s = BH.lessonStats(l);
        return '<a class="list-row" href="#/aula/' + l.id + '/' + (s.done ? 0 : Math.min(s.seen, l.steps.length - 1)) + '"><span class="lr-num">' + BH.pad(i + 1) + '</span>' +
          '<span><span class="lr-title">' + esc(l.title) + '</span><span class="lr-sub">' + esc(l.summary) + '</span></span>' +
          '<span class="lr-meta"><span class="tag">' + esc(l.level) + '</span>' + (s.done ? '<span class="ok-dot">vista</span>' : s.seen ? '<span class="acc-dot">' + s.seen + '/' + l.steps.length + '</span>' : '<span class="tag">' + l.steps.length + ' passos</span>') + '</span></a>';
      }).join('') + '</div>';
  };

  function lpList() {
    var cov = BH.coverage();
    return '<div class="lp-list">' + BH.LPS.map(function (l, i) {
      var nq = BH.QUESTIONS.filter(function (q) { return q.lps.indexOf(l.id) >= 0; }).length;
      var ns = cov.lp[l.id].length;
      return '<div class="lp-item"><span class="lp-n">' + BH.pad(i + 1) + '</span><span class="lp-name">' + esc(l.name) + '</span>' +
        '<span class="lp-pt">' + esc(l.pt) + ' <span class="muted">Na resposta: ' + esc(l.ask.charAt(0).toLowerCase() + l.ask.slice(1)) + '</span></span>' +
        '<span class="lp-meta"><a href="#/perguntas/lp/' + l.id + '">' + nq + ' perguntas</a><span class="' + (ns ? 'ok-dot' : 'tag') + '">' + (ns ? ns + (ns === 1 ? ' história' : ' histórias') : 'sem história') + '</span></span></div>';
    }).join('') + '</div>';
  }

  BH.pages.aula = function (view, id, stepIdx) {
    var l = BH.lessonById[id];
    if (!l) { location.hash = '#/aulas'; return; }
    var steps = l.steps;
    var i = Math.max(0, Math.min(steps.length - 1, isNaN(stepIdx) ? 0 : stepIdx));
    var st = steps[i];
    var d = BH.store.data;
    d.lessons[l.id] = Math.max(d.lessons[l.id] || 0, i + 1);
    BH.store.save();
    var li = BH.LESSONS.indexOf(l);
    var nextLesson = BH.LESSONS[li + 1];
    view.setAttribute('data-title', l.title);

    view.innerHTML =
      BH.crumbs(['Início', '#/'], ['Fundamentos', '#/aulas'], l.title) +
      '<header class="page-head"><div class="eyebrow">Aula ' + BH.pad(li + 1) + '<span class="sep">·</span>' + esc(l.level) + '</div><h1>' + esc(l.title) + '</h1><p class="lede">' + esc(l.summary) + '</p></header>' +
      '<div class="lesson"><ol class="toc">' + steps.map(function (s, k) {
        return '<li class="' + (k === i ? 'active' : k < (d.lessons[l.id] || 0) ? 'seen' : '') + '"><a href="#/aula/' + l.id + '/' + k + '" aria-label="Passo ' + (k + 1) + ': ' + esc(s.title) + '"><span>' + esc(s.title) + '</span></a></li>';
      }).join('') + '</ol>' +
      '<article class="lesson-step"><div class="eyebrow">Passo ' + (i + 1) + ' de ' + steps.length + '</div><h2>' + esc(st.title) + '</h2>' +
      '<div class="content">' + st.html + '</div>' +
      '<div class="lesson-nav">' +
        (i > 0 ? '<a class="btn ghost" href="#/aula/' + l.id + '/' + (i - 1) + '">Anterior</a>' : '<span></span>') +
        (i < steps.length - 1
          ? '<a class="btn" href="#/aula/' + l.id + '/' + (i + 1) + '">Próximo: ' + esc(steps[i + 1].title) + '</a>'
          : nextLesson ? '<a class="btn" href="#/aula/' + nextLesson.id + '/0">Próxima aula: ' + esc(nextLesson.title) + '</a>' : '<a class="btn" href="#/historia/nova">Escrever uma história</a>') +
      '</div></article></div>';

    // Tabelas largas rolam dentro de um contêiner próprio no celular.
    BH.$$('.content table', view).forEach(function (t) {
      var w = document.createElement('div'); w.className = 'tbl-wrap'; t.parentNode.insertBefore(w, t); w.appendChild(t);
    });
    var mount = BH.$('#lp-list-mount', view);
    if (mount) mount.outerHTML = lpList();

    function onKey(e) {
      if (e.target.closest && e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight' && i < steps.length - 1) location.hash = '#/aula/' + l.id + '/' + (i + 1);
      if (e.key === 'ArrowLeft' && i > 0) location.hash = '#/aula/' + l.id + '/' + (i - 1);
    }
    document.addEventListener('keydown', onKey);
    return function () { document.removeEventListener('keydown', onKey); };
  };
})();
