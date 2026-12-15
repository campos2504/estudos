/* Modo entrevista simulada */
(function () {
  'use strict';
  var SD = window.SD;

  function mmss(sec) {
    sec = Math.max(0, Math.floor(sec));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }

  SD.pages.entrevista = function (el) {
    var IV = window.SD_INTERVIEW;
    var d = SD.store.data;
    var timer = null;

    function session() { return d.interview; }
    function save() { SD.store.save(); }
    function problem() { var s = session(); return s && IV.problems.filter(function (p) { return p.id === s.pid; })[0]; }

    function start(pid) {
      d.interview = { pid: pid, phase: 0, elapsed: [0, 0, 0, 0], running: false, notes: {}, checks: {}, finished: false, rubric: {}, last: null };
      save();
      draw();
    }
    function tick() {
      var s = session();
      if (!s || !s.running || s.finished) return;
      var nowT = Date.now();
      s.elapsed[s.phase] += (nowT - (s.last || nowT)) / 1000;
      s.last = nowT;
      updateTimer();
    }

    function drawPicker() {
      el.innerHTML = SD.pageHead('Prática · 45 min', 'Entrevista simulada',
        'Uma entrevista de cerca de 45 minutos seguindo o framework de quatro passos. Fale em voz alta ou escreva como se o entrevistador estivesse presente.',
        '<div class="row"><button class="btn primary" id="iv-rand">Sortear problema</button><span class="small muted">ou escolha um da lista abaixo</span></div>') +
        '<span class="eyebrow">Fases</span><div class="phases mt" style="margin-top:8px">' + IV.phases.map(function (ph, i) {
          return '<div class="phase" style="cursor:default"><span class="n">' + SD.pad2(i + 1) + '</span><b>' + ph.name + '</b><small>~' + ph.min + ' min</small></div>';
        }).join('') + '</div>' +
        '<div class="section-title"><div><span class="eyebrow">' + IV.problems.length + ' problemas</span><h2>Problemas</h2></div></div>' +
        '<ul class="index">' + IV.problems.map(function (p, i) {
          var ch = SD.chapterById(p.ch);
          return '<li><div class="index-row"><span class="index-num">' + SD.pad2(i + 1) + '</span><span><span class="index-title">' + SD.esc(p.title) + '</span><span class="index-desc">' + SD.esc(p.prompt) + '</span></span>' +
            '<span class="index-meta">' + (ch ? '<span class="q">cap. ' + SD.pad2(ch.num) + '</span>' : '') + '<button class="btn sm" data-pick="' + p.id + '">Escolher</button></span></div></li>';
        }).join('') + '</ul>';
      el.querySelector('#iv-rand').addEventListener('click', function () { start(SD.pick(IV.problems).id); });
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick]');
      if (b) start(b.dataset.pick);
    });
    var rubricUpd = null;
    el.addEventListener('change', function (e) {
      var r = e.target.dataset.r;
      var s = session();
      if (!r || !s) return;
      s.rubric[r] = e.target.checked; save();
      if (rubricUpd) rubricUpd();
    });

    function updateTimer() {
      var s = session();
      var t = el.querySelector('#iv-timer');
      if (!s || !t) return;
      var ph = IV.phases[s.phase];
      var e = s.elapsed[s.phase];
      t.textContent = mmss(e) + ' / ' + mmss(ph.min * 60);
      t.classList.toggle('over', e > ph.min * 60);
      var total = s.elapsed.reduce(function (a, b) { return a + b; }, 0);
      el.querySelector('#iv-total').textContent = mmss(total) + ' no total (meta: 45:00)';
      SD.$$('.phase', el).forEach(function (p, i) {
        var bar = p.querySelector('.progress span');
        if (bar) bar.style.width = Math.min(100, s.elapsed[i] / (IV.phases[i].min * 60) * 100) + '%';
        var sm = p.querySelector('small');
        if (sm) sm.textContent = mmss(s.elapsed[i]) + ' / ' + IV.phases[i].min + ' min';
      });
    }

    function drawSession() {
      var s = session();
      var p = problem();
      var ph = IV.phases[s.phase];
      var checks = s.checks[ph.id] || [];
      var ch = SD.chapterById(p.ch);
      el.innerHTML = '<header class="page-head"><div class="row between" style="margin:0"><span class="eyebrow">Entrevista simulada' + (ch ? ' · Cap. ' + SD.pad2(ch.num) : '') + '</span><button class="btn sm ghost" id="iv-quit">Abandonar</button></div>' +
        '<h1>' + SD.esc(p.title) + '</h1><p class="lead">' + SD.esc(p.prompt) + ' <span class="muted">O restante deve ser perguntado ao entrevistador.</span></p></header>' +
        '<div class="phases">' + IV.phases.map(function (x, i) {
          return '<div class="phase ' + (i === s.phase ? 'active' : i < s.phase ? 'done' : '') + '" data-ph="' + i + '"><span class="n">' + SD.pad2(i + 1) + '</span><b>' + x.name + '</b><small></small><div class="progress"><span style="width:0"></span></div></div>';
        }).join('') + '</div>' +
        '<div class="grid c2 mt"><div class="card"><h4 class="eyebrow-h">Fase ' + SD.pad2(s.phase + 1) + ' · ' + ph.name + '</h4>' +
        '<div class="timer" id="iv-timer"></div><div class="muted small" id="iv-total"></div>' +
        '<div class="row mt"><button class="btn primary" id="iv-play">' + (s.running ? 'Pausar' : 'Iniciar') + '</button>' +
        (s.phase < 3 ? '<button class="btn" id="iv-next">Próxima fase →</button>' : '') + '<button class="btn ok" id="iv-finish">Finalizar e avaliar</button></div>' +
        '<h4 class="eyebrow-h" style="margin-top:28px">Checklist desta fase</h4><ul class="checklist">' + ph.tips.map(function (t, i) {
          return '<li><label class="check"><input type="checkbox" data-ck="' + i + '"' + (checks[i] ? ' checked' : '') + '> ' + SD.esc(t) + '</label></li>';
        }).join('') + '</ul></div>' +
        '<div class="card"><h4 class="eyebrow-h">Anotações · ' + ph.name + '</h4><textarea id="iv-notes" style="min-height:300px" placeholder="Requisitos, números, APIs, componentes, trade-offs…">' + SD.esc(s.notes[ph.id] || '') + '</textarea>' +
        '<p class="small muted mt">Salvo automaticamente. ' + (ch ? 'Material de apoio, para depois: <a href="#/capitulo/' + ch.id + '">Cap. ' + SD.pad2(ch.num) + '</a>' : '') + '</p></div></div>';
      updateTimer();

      el.querySelector('#iv-play').addEventListener('click', function () {
        s.running = !s.running; s.last = Date.now(); save(); this.textContent = s.running ? 'Pausar' : 'Iniciar';
      });
      var nx = el.querySelector('#iv-next');
      if (nx) nx.addEventListener('click', function () { s.phase++; s.last = Date.now(); save(); drawSession(); });
      el.querySelector('#iv-finish').addEventListener('click', function () {
        if (!confirm('Encerrar a entrevista e ir para a autoavaliação?')) return;
        s.running = false; s.finished = true; save(); draw();
      });
      el.querySelector('#iv-quit').addEventListener('click', function () {
        if (confirm('Abandonar esta entrevista?')) { d.interview = null; save(); draw(); }
      });
      el.querySelector('.phases').addEventListener('click', function (e) {
        var x = e.target.closest('[data-ph]');
        if (!x) return;
        s.phase = +x.dataset.ph; s.last = Date.now(); save(); drawSession();
      });
      el.querySelector('#iv-notes').addEventListener('input', function (e) { s.notes[ph.id] = e.target.value; save(); });
      el.querySelector('.checklist').addEventListener('change', function (e) {
        var i = e.target.dataset.ck;
        if (i == null) return;
        s.checks[ph.id] = s.checks[ph.id] || [];
        s.checks[ph.id][+i] = e.target.checked;
        save();
      });
    }

    function drawRubric() {
      var s = session();
      var p = problem();
      var items = p.key.map(function (k, i) { return { id: 'k' + i, t: k }; }).concat(IV.generic.map(function (g, i) { return { id: 'g' + i, t: g }; }));
      function score() {
        var n = items.filter(function (it) { return s.rubric[it.id]; }).length;
        return Math.round(n / items.length * 100);
      }
      var chal = (window.SD_CHALLENGES || []).filter(function (c) { return c.id === p.id; })[0];
      var ch = SD.chapterById(p.ch);
      el.innerHTML = SD.pageHead('Autoavaliação', SD.esc(p.title), '') +
        '<div class="card"><h4 class="eyebrow-h">Tempo por fase</h4><div class="bars">' + IV.phases.map(function (ph, i) {
          var e = s.elapsed[i], tgt = ph.min * 60;
          return '<div class="bar-row wide"><span>' + ph.name + '</span><div class="bar"><span style="width:' + Math.min(100, e / tgt * 100) + '%;background:' + (e > tgt * 1.3 ? 'var(--bad)' : 'var(--accent)') + '"></span></div><span class="v">' + mmss(e) + ' / ' + ph.min + 'min</span></div>';
        }).join('') + '</div></div>' +
        '<div class="grid c2 mt"><div class="card"><h4 class="eyebrow-h">Gabarito: pontos-chave do problema</h4><p class="small muted">Marque o que você cobriu.</p><ul class="checklist">' +
        p.key.map(function (k, i) { return '<li><label class="check"><input type="checkbox" data-r="k' + i + '"' + (s.rubric['k' + i] ? ' checked' : '') + '> ' + SD.esc(k) + '</label></li>'; }).join('') + '</ul></div>' +
        '<div class="card"><h4 class="eyebrow-h">Rubrica geral</h4><ul class="checklist">' +
        IV.generic.map(function (g, i) { return '<li><label class="check"><input type="checkbox" data-r="g' + i + '"' + (s.rubric['g' + i] ? ' checked' : '') + '> ' + SD.esc(g) + '</label></li>'; }).join('') + '</ul>' +
        '<div class="mt"><span class="score-ring" id="iv-score"></span> <span class="muted">autoavaliação</span></div><p class="small muted" id="iv-verdict"></p></div></div>' +
        '<div class="card mt"><h4 class="eyebrow-h">Suas anotações</h4>' + IV.phases.map(function (ph) {
          return '<h4>' + ph.name + '</h4><pre class="notes">' + (SD.esc(s.notes[ph.id] || '') || '<span class="muted">(vazio)</span>') + '</pre>';
        }).join('') + '</div>' +
        '<div class="row mt"><button class="btn primary" id="iv-new">Nova entrevista</button>' +
        (ch ? '<a class="btn" href="#/capitulo/' + ch.id + '">Revisar cap. ' + SD.pad2(ch.num) + '</a>' : '') +
        (chal ? '<a class="btn" href="#/desafio/' + chal.id + '">Fazer o desafio</a>' : '') + '</div>';
      function upd() {
        var sc = score();
        var e = el.querySelector('#iv-score');
        e.textContent = sc + '%';
        e.className = 'score-ring ' + (sc >= 75 ? 'ok-text' : sc >= 50 ? 'warn-text' : 'bad-text');
        el.querySelector('#iv-verdict').textContent = sc >= 75 ? 'Boa cobertura: a maior parte do que se espera foi abordada.' : sc >= 50 ? 'Razoável. Revise os pontos não marcados e tente de novo.' : 'Vale revisar o capítulo e repetir a simulação.';
      }
      rubricUpd = upd;
      el.querySelector('#iv-new').addEventListener('click', function () { d.interview = null; save(); draw(); });
      upd();
    }

    function draw() {
      var s = session();
      if (!s || !problem()) drawPicker();
      else if (s.finished) drawRubric();
      else drawSession();
    }
    // garante que o cronômetro só conta com a página aberta
    if (session()) { session().running = false; save(); }
    timer = setInterval(tick, 250);
    draw();
    return function () {
      clearInterval(timer);
      var s = session();
      if (s && s.running) { tick(); s.running = false; save(); }
    };
  };
})();
