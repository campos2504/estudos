/* Histórico: evolução das notas, médias por categoria, práticas e simulações. */
(function () {
  'use strict';
  var BH = window.BH;
  var esc = BH.esc;

  BH.pages.historico = function (view) {
    var d = BH.store.data;
    var pr = d.practices.slice().sort(function (a, b) { return a.at - b.at; });
    var n = pr.length;
    var avg = n ? pr.reduce(function (s, r) { return s + r.score; }, 0) / n : 0;
    var last5 = pr.slice(-5), avg5 = last5.length ? last5.reduce(function (s, r) { return s + r.score; }, 0) / last5.length : 0;
    var avgDur = n ? pr.reduce(function (s, r) { return s + r.dur; }, 0) / n : 0;
    var en = pr.filter(function (r) { return r.lang === 'en'; }).length;

    var byCat = {};
    pr.forEach(function (r) { (byCat[r.cat] = byCat[r.cat] || []).push(r.score); });
    var catRows = Object.keys(byCat).map(function (c) { var a = byCat[c]; return { c: c, n: a.length, avg: a.reduce(function (s, x) { return s + x; }, 0) / a.length }; }).sort(function (a, b) { return a.avg - b.avg; });

    var critMiss = BH.CHECKLIST.map(function (c) { return { c: c, miss: pr.filter(function (r) { return r.checks && !r.checks[c.id]; }).length }; }).sort(function (a, b) { return b.miss - a.miss; });

    view.innerHTML =
      '<header class="page-head"><div class="eyebrow">Histórico</div><h1>Sua evolução</h1><p class="lede">Notas da autoavaliação ao longo do tempo, pontos fracos recorrentes e todas as práticas e simulações, com as gravações.</p></header>' +
      BH.practiceTabs('historico') +
      (n || d.mocks.length ? '' : '<div class="empty"><p>Nenhuma prática ainda. Cada prática salva aparece aqui com nota, duração e gravação.</p><p><a class="btn" href="#/pratica">Praticar agora</a></p></div>') +
      (n ? '<div class="metrics" style="margin-top:0"><div><b>' + n + '</b><span>práticas · ' + en + ' em inglês</span></div><div><b>' + avg.toFixed(1) + '</b><span>nota média</span></div>' +
        '<div><b>' + avg5.toFixed(1) + '</b><span>últimas ' + last5.length + '</span></div><div><b>' + BH.fmtTime(avgDur) + '</b><span>duração média</span></div></div>' +
        '<section class="section"><div class="section-head"><div class="eyebrow">Evolução das notas<span class="sep">·</span>últimas ' + Math.min(30, n) + '</div><span class="tag">linha tracejada: média móvel</span></div>' +
        BH.lineChart(pr.slice(-30).map(function (r) { return r.score; })) + '</section>' +
        '<section class="section"><div class="eyebrow">Critérios mais esquecidos</div>' +
        critMiss.filter(function (x) { return x.miss; }).slice(0, 4).map(function (x) {
          return '<div class="hbar"><span>' + esc(x.c.label) + '</span><div class="bar"><i style="width:' + (x.miss / n) * 100 + '%"></i></div><span class="v">' + x.miss + '/' + n + '</span></div>';
        }).join('') + (critMiss.every(function (x) { return !x.miss; }) ? '<p class="muted">Nenhum critério esquecido até agora.</p>' : '') + '</section>' +
        '<section class="section"><div class="eyebrow">Nota média por categoria</div>' + catRows.map(function (r) {
          return '<div class="hbar"><a href="#/perguntas/cat/' + r.c + '">' + esc((BH.catById[r.c] || {}).short || r.c) + '</a><div class="bar"><i style="width:' + r.avg * 10 + '%"></i></div><span class="v">' + r.avg.toFixed(1) + '</span></div>';
        }).join('') + '</section>' : '') +
      (d.mocks.length ? '<section class="section"><div class="eyebrow">Entrevistas simuladas<span class="sep">·</span>' + d.mocks.length + '</div><div class="list">' + d.mocks.slice().reverse().map(BH.mockRow).join('') + '</div></section>' : '') +
      (n ? '<section class="section"><div class="eyebrow">Práticas<span class="sep">·</span>' + n + '</div><div class="list" id="h-list">' + pr.slice().reverse().slice(0, 60).map(function (r) {
        var q = BH.qById[r.qid];
        var st = r.storyId ? d.stories.find(function (s) { return s.id === r.storyId; }) : null;
        return '<div class="list-row no-num" data-id="' + r.id + '"><span><a class="lr-title" href="#/pratica/' + r.qid + '">' + esc(q ? BH.qText(q, r.lang) : r.qid) + '</a>' +
          '<span class="lr-sub">' + BH.fmtDateTime(r.at) + ' · ' + BH.fmtTime(r.dur) + ' · ' + (r.lang === 'en' ? 'EN' : 'PT') + (st ? ' · ' + esc(st.title) : '') + '</span>' +
          (r.notes ? '<span class="lr-sub text-2">' + esc(r.notes) + '</span>' : '') +
          '<span class="clip"></span></span>' +
          '<span class="lr-meta"><span class="' + BH.scoreClass(r.score) + '-dot">' + r.score + '/10</span>' +
          (r.audio ? '<button type="button" class="btn ghost sm" data-play="' + r.id + '">Ouvir</button>' : '') +
          '<button type="button" class="text-btn" data-del="' + r.id + '" aria-label="Apagar prática">apagar</button></span></div>';
      }).join('') + '</div></section>' : '');

    var list = BH.$('#h-list', view);
    if (list) list.addEventListener('click', function (e) {
      var play = e.target.closest('[data-play]'), del = e.target.closest('[data-del]');
      if (play) {
        var row = play.closest('[data-id]');
        BH.mountClip(BH.$('.clip', row), 'p-' + play.dataset.play);
        play.remove();
      }
      if (del) {
        if (!confirm('Apagar esta prática e a gravação dela?')) return;
        d.practices = d.practices.filter(function (r) { return r.id !== del.dataset.del; });
        BH.audio.remove('p-' + del.dataset.del).catch(function () {});
        BH.store.save();
        BH.rerender();
      }
    });
  };
})();
