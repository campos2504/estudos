/* Páginas: Início e Trilha */
(function () {
  'use strict';
  var SD = window.SD;

  function chapterStatus(c, quiet) {
    var d = SD.store.data;
    if (d.read[c.id]) return '<span class="status ok">lido</span>';
    if (d.quiz[c.id]) return '<span class="status part">em andamento</span>';
    return quiet ? '' : '<span class="status">não lido</span>';
  }

  /* Linha da trilha: número mono, título, descrição curta e status à direita */
  SD.chapterRow = function (c, opts) {
    opts = opts || {};
    var d = SD.store.data;
    var q = d.quiz[c.id];
    var meta = (opts.quiz ? '<span class="q">quiz ' + (q ? q.best : '–') + '/' + c.quiz.length + '</span>' : '') + chapterStatus(c, !opts.desc);
    return '<li><a class="index-row" href="#/capitulo/' + c.id + '"><span class="index-num">' + SD.pad2(c.num) + '</span>' +
      '<span><span class="index-title">' + SD.esc(c.title) + '</span>' + (opts.desc ? '<span class="index-desc">' + SD.esc(c.short) + '</span>' : '') + '</span>' +
      '<span class="index-meta">' + meta + '</span></a></li>';
  };

  /* Ordem de exibição dos simuladores: a lista abaixo primeiro e, em seguida, qualquer outro
     simulador registrado em window.SD_SIMS (ordenado pelo número do capítulo). Assim um simulador
     novo aparece sozinho, sem precisar editar esta lista. */
  var PREFERRED = ['consistent-hashing', 'rate-limiter', 'cache', 'load-balancer', 'snowflake', 'url-shortener', 'trie', 'quorum', 'sharding',
    'geohash', 'message-queue', 'leaderboard', 'payment'];
  SD.simOrder = function () {
    var sims = window.SD_SIMS;
    var known = PREFERRED.filter(function (id) { return sims[id]; });
    var chNum = function (id) { var c = SD.chapterById(sims[id].ch); return c ? c.num : 999; };
    var rest = Object.keys(sims).filter(function (id) { return known.indexOf(id) < 0; }).sort(function (a, b) { return chNum(a) - chNum(b) || a.localeCompare(b); });
    return known.concat(rest);
  };
  SD.SIM_ORDER = SD.simOrder();

  SD.simRow = function (id, opts) {
    opts = opts || {};
    var s = window.SD_SIMS[id];
    var ch = SD.chapterById(s.ch);
    var visited = SD.store.data.sims[id];
    return '<li><a class="index-row" href="#/sim/' + id + '"><span class="index-num">' + SD.pad2(SD.SIM_ORDER.indexOf(id) + 1) + '</span>' +
      '<span><span class="index-title">' + SD.esc(s.title) + '</span>' + (opts.desc ? '<span class="index-desc">' + SD.esc(s.desc) + '</span>' : '') + '</span>' +
      '<span class="index-meta">' + (ch ? '<span class="q">cap. ' + SD.pad2(ch.num) + '</span>' : '') +
      (visited ? '<span class="status ok">explorado</span>' : (opts.desc ? '<span class="status">não explorado</span>' : '')) + '</span></a></li>';
  };

  function linkRow(n, href, title, desc, meta) {
    return '<li><a class="index-row" href="' + href + '"><span class="index-num">' + n + '</span>' +
      '<span><span class="index-title">' + title + '</span><span class="index-desc">' + desc + '</span></span>' +
      '<span class="index-meta">' + (meta || '') + '</span></a></li>';
  }

  /* Lista de exercícios (usada no início e na página "Praticar") */
  SD.practiceList = function () {
    var d = SD.store.data;
    var cards = window.SD_FLASHCARDS || [];
    var due = cards.filter(function (c) { var s = d.flash[c.id]; return !s || s.due <= Date.now(); }).length;
    return '<ul class="index">' +
      linkRow('A', '#/desafios', 'Desafios', 'Monte a arquitetura com componentes e receba nota com feedback por requisito.', '<span class="q">' + (window.SD_CHALLENGES || []).length + ' desafios</span>') +
      linkRow('B', '#/entrevista', 'Entrevista simulada', 'Cronômetro com as quatro fases, checklist, anotações e rubrica de autoavaliação.', '<span class="q">45 min</span>') +
      linkRow('C', '#/flashcards', 'Flashcards', 'Repetição espaçada (Leitner) com ' + cards.length + ' cartas.', '<span class="status ' + (due ? 'part' : 'ok') + '">' + due + ' para revisar</span>') +
      linkRow('D', '#/estimativas', 'Estimativas', 'Tabelas de referência, calculadora e exercícios gerados com resolução.', '') +
      linkRow('E', '#/glossario', 'Glossário', (window.SD_GLOSSARY || []).length + ' termos pesquisáveis, com link para o capítulo.', '') +
      '</ul>';
  };

  SD.pages.praticar = function (el) {
    el.innerHTML = SD.pageHead('Prática', 'Praticar',
      'Exercícios para fixar o conteúdo dos capítulos: montar arquiteturas, simular a entrevista, revisar com flashcards e treinar estimativas.') +
      SD.practiceList();
  };

  SD.pages.home = function (el) {
    var p = SD.progress();
    var d = SD.store.data;
    var chs = SD.chapters();
    var next = chs.filter(function (c) { return !d.read[c.id]; })[0] || chs[0];
    var labels = { read: 'Capítulos lidos', quiz: 'Acertos no quiz', chal: 'Desafios ≥ 70', flash: 'Flashcards dominados' };

    el.innerHTML =
      SD.pageHead('System Design Interview · Alex Xu',
        'Estudo de System Design',
        'Capítulos, simuladores e exercícios baseados em <i>System Design Interview</i> (Alex Xu) e <i>Designing Data-Intensive Applications</i> (M. Kleppmann). Funciona offline; o progresso fica salvo neste navegador.',
        '<div class="row"><a class="btn primary" href="#/capitulo/' + next.id + '">' + (d.read[next.id] ? 'Revisar' : 'Continuar') + ': ' + SD.pad2(next.num) + ' ' + SD.esc(next.title) + ' →</a>' +
        '<a class="btn" href="#/sims">Simuladores</a><a class="btn" href="#/entrevista">Entrevista simulada</a></div>') +

      '<div class="metrics"><div class="metric"><div class="v">' + p.pct + '<small>%</small></div><span class="eyebrow">Progresso geral</span>' + SD.progressBar(p.pct) + '</div>' +
      p.parts.map(function (x) {
        return '<div class="metric"><div class="v">' + x.done + '<small>/' + x.total + '</small></div><span class="eyebrow">' + labels[x.key] + '</span></div>';
      }).join('') + '</div>' +
      '<div class="metrics-foot"><span class="small muted">Progresso combina capítulos, quizzes, desafios e flashcards.</span><button class="btn sm ghost" id="reset-progress">Apagar progresso</button></div>' +

      '<div class="section-title"><div><span class="eyebrow">Trilha · ' + chs.length + ' capítulos</span><h2>Capítulos</h2></div><a href="#/trilha">Ver trilha completa →</a></div>' +
      '<ul class="index cols compact">' + chs.map(function (c) { return SD.chapterRow(c); }).join('') + '</ul>' +

      '<div class="section-title"><div><span class="eyebrow">Interativo · ' + SD.SIM_ORDER.length + ' simuladores</span><h2>Simuladores</h2></div><a href="#/sims">Ver todos →</a></div>' +
      '<ul class="index cols compact">' + SD.SIM_ORDER.map(function (id) { return SD.simRow(id); }).join('') + '</ul>' +

      '<div class="section-title"><div><span class="eyebrow">Prática</span><h2>Exercícios</h2></div></div>' +
      SD.practiceList();

    el.querySelector('#reset-progress').addEventListener('click', function () {
      if (confirm('Apagar todo o progresso salvo (capítulos, quizzes, desafios, flashcards e anotações)?')) {
        SD.store.reset();
        SD.toast('Progresso apagado');
        SD.pages.home(el);
      }
    });
  };

  SD.pages.trilha = function (el) {
    var chs = SD.chapters();
    var d = SD.store.data;
    var read = chs.filter(function (c) { return d.read[c.id]; }).length;
    el.innerHTML = SD.pageHead('Trilha · ' + read + '/' + chs.length + ' lidos', 'Capítulos',
      'Na ordem do livro. Quem está começando agora no assunto deve partir do capítulo 00.') +
      '<ul class="index">' + chs.map(function (c) { return SD.chapterRow(c, { desc: true, quiz: true }); }).join('') + '</ul>';
  };
})();
