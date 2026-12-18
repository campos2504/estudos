/* Página de capítulo: seções, diagrama passo a passo, trade-offs, perguntas e quiz */
(function () {
  'use strict';
  var SD = window.SD;

  SD.renderQuiz = function (box, ch, onDone) {
    var answers = [];
    box.classList.add('quiz');
    function draw() {
      var html = ch.quiz.map(function (q, qi) {
        var a = answers[qi];
        return '<div class="quiz-q" data-q="' + qi + '"><div class="q"><span class="n">' + SD.pad2(qi + 1) + '</span><span>' + SD.esc(q.q) + '</span></div><div class="quiz-opts">' +
          q.o.map(function (opt, oi) {
            var cls = '', mk = '';
            if (a != null) {
              if (oi === q.a) { cls = 'right'; mk = SD.icon('check'); }
              else if (oi === a) { cls = 'wrong'; mk = SD.icon('x'); }
              else cls = 'dim';
            }
            return '<button class="quiz-opt ' + cls + '" data-o="' + oi + '"' + (a != null ? ' disabled' : '') + '><span class="k">' + String.fromCharCode(65 + oi) + '</span><span class="t">' + SD.esc(opt) + '</span>' +
              (mk ? '<span class="mk">' + mk + '</span>' : '') + '</button>';
          }).join('') + '</div>' +
          (a != null ? '<div class="quiz-exp ' + (a === q.a ? 'ok' : 'bad') + '"><span class="verdict">' + (a === q.a ? 'Correto' : 'Incorreto') + '</span>' + SD.esc(q.e) + '</div>' : '') + '</div>';
      }).join('');
      var done = answers.filter(function (x) { return x != null; }).length;
      var score = ch.quiz.filter(function (q, i) { return answers[i] === q.a; }).length;
      var prev = SD.store.data.quiz[ch.id];
      html += '<div class="quiz-foot"><span class="quiz-score">' + (done === ch.quiz.length ? 'Resultado <b>' + score + '/' + ch.quiz.length + '</b>' : 'Respondidas <b>' + done + '/' + ch.quiz.length + '</b>') +
        (prev ? '<span class="muted"> · melhor ' + prev.best + '/' + ch.quiz.length + '</span>' : '') + '</span>' +
        '<button class="btn sm" data-retry="1">Refazer</button></div>';
      box.innerHTML = html;
    }
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-retry]')) { answers = []; draw(); return; }
      var b = e.target.closest('.quiz-opt');
      if (!b || b.disabled) return;
      var qi = +b.closest('.quiz-q').dataset.q;
      answers[qi] = +b.dataset.o;
      var done = answers.filter(function (x) { return x != null; }).length;
      if (done === ch.quiz.length) {
        var score = ch.quiz.filter(function (q, i) { return answers[i] === q.a; }).length;
        var d = SD.store.data;
        var prev = d.quiz[ch.id] || { best: 0 };
        d.quiz[ch.id] = { best: Math.max(prev.best || 0, score), last: score, total: ch.quiz.length };
        SD.store.save();
        if (onDone) onDone(score);
      }
      draw();
    });
    draw();
  };

  SD.pages.chapter = function (el, id) {
    var chs = SD.chapters();
    var ch = SD.chapterById(id);
    if (!ch) { el.innerHTML = SD.pageHead('Erro', 'Capítulo não encontrado', '<a href="#/trilha">Voltar à trilha</a>'); return; }
    var idx = chs.indexOf(ch);
    var prev = chs[idx - 1], next = chs[idx + 1];
    var d = SD.store.data;

    var toc = [['conteudo', 'Conteúdo'], ['arquitetura', 'Arquitetura'], ['tradeoffs', 'Trade-offs'], ['perguntas', 'Perguntas'], ['resumo', 'Resumo'], ['quiz', 'Quiz']];
    var chal = (window.SD_CHALLENGES || []).filter(function (c) { return c.ch === ch.id; });
    var practice = (ch.sims || []).map(function (sid) {
      var s = window.SD_SIMS[sid];
      return s ? '<li><span class="eyebrow">Simulador</span><a href="#/sim/' + sid + '">' + SD.esc(s.title) + ' →</a></li>' : '';
    }).join('') + chal.map(function (c) {
      return '<li><span class="eyebrow">Desafio</span><a href="#/desafio/' + c.id + '">' + SD.esc(c.title) + ' →</a></li>';
    }).join('');
    var dgTypes = Object.keys(ch.diagram.nodes).map(function (k) { return ch.diagram.nodes[k].type; });

    el.innerHTML =
      '<a href="#/trilha" class="crumb">← Trilha</a>' +
      '<header class="ch-header mt"><span class="eyebrow">Capítulo ' + SD.pad2(ch.num) + ' / ' + SD.pad2(chs.length - 1) + '</span>' +
      '<h1>' + SD.esc(ch.title) + '</h1>' +
      '<div class="ref">' + SD.esc(ch.ref) + '</div>' +
      '<nav class="toc" aria-label="Seções do capítulo">' + toc.map(function (t, i) { return '<a href="javascript:void(0)" data-jump="' + t[0] + '"><span class="n">' + SD.pad2(i + 1) + '</span>' + t[1] + '</a>'; }).join('') + '</nav></header>' +

      '<p class="objective" id="sec-objetivo"><span class="eyebrow">Objetivo</span>' + SD.esc(ch.objective) + '</p>' +
      ((window.SD_VIDEOS || {})[ch.id] ? '<div class="ch-video"><span class="eyebrow">Vídeo-aula</span><video src="' + SD.esc(window.SD_VIDEOS[ch.id]) + '" controls preload="metadata" playsinline></video></div>' : '') +

      '<section class="ch-part" id="sec-conteudo"><span class="eyebrow">01 · Conteúdo</span><h2>Conceitos</h2><div class="sections">' + ch.sections.map(function (s, i) {
        return '<div class="sec"><h3><span class="n">' + ch.num + '.' + (i + 1) + '</span>' + SD.esc(s.t) + '</h3>' + s.html + '</div>';
      }).join('') + '</div></section>' +

      '<section class="ch-part" id="sec-arquitetura"><span class="eyebrow">02 · Arquitetura</span><h2>Arquitetura passo a passo</h2>' +
      '<div class="builder" id="dg-builder">' +
      '<div class="full-head"><span class="eyebrow">Cap. ' + SD.pad2(ch.num) + ' · Arquitetura<span class="rotate-hint"> · gire o aparelho</span></span>' +
      '<button class="icon-btn" id="dg-close" aria-label="Sair da tela cheia" title="Sair da tela cheia">' + SD.toolIcon('close') + '</button></div>' +
      '<div class="stage"><div class="dg-host" id="dg-stage"></div></div><div id="dg-toolbar">' + SD.diagramToolsHTML(true, '<span class="only-touch">deslize para trocar de passo</span>') + '</div><div class="explain">' +
      '<div><span class="step-count" id="dg-count"></span><h4 id="dg-title"></h4><div class="text" id="dg-text"></div><div class="step-dots" id="dg-dots"></div></div>' +
      '<div class="controls"><div class="step-nav"><button class="btn" id="dg-prev" aria-label="Passo anterior">← Anterior</button><button class="btn primary" id="dg-next">Próximo passo →</button></div>' +
      '<div class="row"><button class="btn sm ghost" id="dg-all">Ver tudo</button><button class="btn sm ghost" id="dg-restart">Recomeçar</button></div></div>' +
      '</div></div>' +
      '<p class="dg-hint only-touch">Deslize no diagrama para trocar de passo · pinça ou toque duplo amplia · “Tela cheia” em paisagem mostra o diagrama maior</p>' +
      '<p class="dg-hint no-touch">Ctrl + rolagem ou duplo clique amplia · arraste para mover quando ampliado</p>' +
      SD.categoryLegend(dgTypes) + '</section>' +

      '<section class="ch-part" id="sec-tradeoffs"><span class="eyebrow">03 · Trade-offs</span><h2>Trade-offs</h2><div class="defs">' + ch.tradeoffs.map(function (t) {
        return '<div class="def"><b>' + SD.esc(t.t) + '</b><p>' + SD.esc(t.d) + '</p></div>';
      }).join('') + '</div></section>' +

      '<section class="ch-part" id="sec-perguntas"><span class="eyebrow">04 · Perguntas</span><h2>Perguntas do entrevistador</h2><p class="muted small">Tente responder antes de abrir.</p><div class="qa-list">' +
      ch.interviewer.map(function (q) { return '<details class="qa"><summary>' + SD.esc(q.q) + '</summary><p>' + SD.esc(q.a) + '</p></details>'; }).join('') + '</div></section>' +

      '<section class="ch-part" id="sec-resumo"><span class="eyebrow">05 · Resumo</span><h2>Resumo</h2><ul class="summary-list">' + ch.summary.map(function (s) { return '<li>' + SD.esc(s) + '</li>'; }).join('') + '</ul>' +
      (practice ? '<ul class="links-list">' + practice + '</ul>' : '') + '</section>' +

      '<section class="ch-part" id="sec-quiz"><span class="eyebrow">06 · Quiz</span><h2>Quiz</h2><div id="quiz"></div></section>' +

      '<nav class="ch-nav" aria-label="Navegação entre capítulos"><span>' + (prev ? '<a class="navlink" href="#/capitulo/' + prev.id + '"><span class="eyebrow">← ' + SD.pad2(prev.num) + '</span><span class="t">' + SD.esc(prev.title) + '</span></a>' : '') + '</span>' +
      '<span class="mid"><button class="btn ' + (d.read[ch.id] ? 'ok' : 'primary') + '" id="mark-read"></button></span>' +
      '<span class="next">' + (next ? '<a class="navlink" href="#/capitulo/' + next.id + '"><span class="eyebrow">' + SD.pad2(next.num) + ' →</span><span class="t">' + SD.esc(next.title) + '</span></a>' : '') + '</span></nav>';

    el.querySelector('.toc').addEventListener('click', function (e) {
      var a = e.target.closest('[data-jump]');
      if (!a) return;
      var t = document.getElementById('sec-' + a.dataset.jump);
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // diagrama passo a passo
    var dg = ch.diagram;
    var step = 0;
    var $ = function (s) { return el.querySelector(s); };
    var fs = SD.fullscreen($('#dg-builder'), {
      native: true, landscape: true,
      onChange: function () { setTimeout(function () { pz.apply(); }, 50); }
    });
    var pz = SD.panZoom($('#dg-stage'), {
      tools: $('#dg-toolbar'),
      onSwipe: function (dir) { go(step + dir); },
      onFull: function () { fs.toggle(); }
    });
    function go(i) {
      i = SD.clamp(i, 0, dg.steps.length - 1);
      if (i !== step) { step = i; drawStep(); }
    }
    $('#dg-close').addEventListener('click', function () { fs.close(); });
    function onKey(e) {
      if (!fs.isOpen()) return;
      if (e.key === 'ArrowRight') go(step + 1);
      else if (e.key === 'ArrowLeft') go(step - 1);
    }
    document.addEventListener('keydown', onKey);
    function drawStep() {
      SD.renderDiagram($('#dg-stage'), dg, step);
      pz.apply();
      var s = dg.steps[step];
      $('#dg-count').textContent = 'Passo ' + SD.pad2(step + 1) + ' / ' + SD.pad2(dg.steps.length);
      $('#dg-title').textContent = s.title || '';
      $('#dg-text').textContent = s.text || '';
      $('#dg-dots').innerHTML = dg.steps.map(function (x, i) { return '<i class="' + (i <= step ? 'on' : '') + '" data-s="' + i + '" title="' + SD.esc(x.title || '') + '"></i>'; }).join('');
      $('#dg-prev').disabled = step === 0;
      $('#dg-next').disabled = step === dg.steps.length - 1;
      $('#dg-next').textContent = step === dg.steps.length - 1 ? 'Arquitetura completa' : 'Próximo passo →';
    }
    $('#dg-next').addEventListener('click', function () { if (step < dg.steps.length - 1) { step++; drawStep(); } });
    $('#dg-prev').addEventListener('click', function () { if (step > 0) { step--; drawStep(); } });
    $('#dg-all').addEventListener('click', function () { step = dg.steps.length - 1; drawStep(); });
    $('#dg-restart').addEventListener('click', function () { step = 0; drawStep(); });
    $('#dg-dots').addEventListener('click', function (e) { var i = e.target.dataset.s; if (i != null) { step = +i; drawStep(); } });
    drawStep();

    function paintRead(v) {
      var b = $('#mark-read');
      b.className = 'btn ' + (v ? 'ok' : 'primary');
      b.innerHTML = v ? SD.icon('check') + 'Capítulo lido' : 'Marcar como lido';
    }
    function setRead(v) {
      SD.store.data.read[ch.id] = v;
      SD.store.save();
      paintRead(v);
    }
    paintRead(!!d.read[ch.id]);
    $('#mark-read').addEventListener('click', function () { setRead(!SD.store.data.read[ch.id]); SD.toast(SD.store.data.read[ch.id] ? 'Capítulo marcado como lido' : 'Marcação removida'); });
    SD.renderQuiz($('#quiz'), ch, function (score) {
      if (!SD.store.data.read[ch.id]) { setRead(true); SD.toast('Quiz concluído: ' + score + '/' + ch.quiz.length + '. Capítulo marcado como lido'); }
    });
    return function () {
      document.removeEventListener('keydown', onKey);
      pz.destroy();
      fs.destroy();
    };
  };
})();
