/* Flashcards com repetição espaçada (sistema Leitner simplificado) */
(function () {
  'use strict';
  var SD = window.SD;
  var DAY = 86400000;
  // intervalo por caixa após acertar: caixa 1 → 10 min, 2 → 1 dia, 3 → 3 dias, 4 → 7 dias, 5 → 16 dias
  var INTERVAL = [0, 10 * 60000, DAY, 3 * DAY, 7 * DAY, 16 * DAY];

  SD.pages.flashcards = function (el) {
    var cards = window.SD_FLASHCARDS;
    var d = SD.store.data;
    var st = { filter: 'all', queue: [], cur: null, flipped: false, sessionDone: 0, sessionOk: 0 };

    function stateOf(c) { return d.flash[c.id] || { box: 0, due: 0 }; }
    function filtered() { return cards.filter(function (c) { return st.filter === 'all' || c.ch === st.filter; }); }
    function dueList() { var now = Date.now(); return filtered().filter(function (c) { return stateOf(c).due <= now; }); }

    function drawStats() {
      var f = filtered();
      var boxes = [0, 0, 0, 0, 0, 0];
      f.forEach(function (c) { boxes[stateOf(c).box]++; });
      var mastered = f.filter(function (c) { return stateOf(c).box >= 4; }).length;
      el.querySelector('#fc-stats').innerHTML = '<div class="boxes">' + [1, 2, 3, 4, 5].map(function (b) {
        return '<div><b>' + boxes[b] + '</b><small>caixa ' + b + (b >= 4 ? ' · dominada' : '') + '</small></div>';
      }).join('') + '</div><div class="row between mt small text-2"><span>Novas <b class="num">' + boxes[0] + '</b> · Vencidas agora <b class="num">' + dueList().length + '</b></span><span>Dominadas (caixa ≥ 4) <b class="num">' + mastered + '/' + f.length + '</b></span></div>' +
        '<div style="margin-top:8px">' + SD.progressBar(f.length ? mastered / f.length * 100 : 0) + '</div>';
    }
    function startSession(all) {
      st.queue = SD.shuffle(all ? filtered() : dueList());
      st.sessionDone = 0; st.sessionOk = 0;
      if (!st.queue.length) { SD.toast('Nenhuma carta vencida neste filtro'); }
      nextCard();
    }
    function nextCard() {
      st.cur = st.queue.shift() || null;
      st.flipped = false;
      drawCard();
    }
    function drawCard() {
      var box = el.querySelector('#fc-card');
      if (!st.cur) {
        box.innerHTML = st.sessionDone ? '<div class="flash-wrap"><div class="card center" style="padding:40px 24px"><span class="eyebrow">Sessão concluída</span><h2 class="mt" style="margin-top:8px">' + st.sessionOk + ' de ' + st.sessionDone + ' marcadas como “acertei”</h2><button class="btn primary mt" id="fc-again">Estudar de novo</button></div></div>'
          : '<div class="flash-wrap"><div class="card center" style="padding:40px 24px"><span class="eyebrow">Nenhuma sessão ativa</span><p class="text-2 mt" style="margin-top:8px">“Estudar vencidas” segue a repetição espaçada; “Estudar todas” revisa o filtro inteiro.</p></div></div>';
        drawStats();
        return;
      }
      var c = st.cur;
      var ch = SD.chapterById(c.ch);
      var s = stateOf(c);
      box.innerHTML = '<div class="flash-wrap"><div class="flash-drag" id="fc-drag"><span class="swipe-tag bad">Errei</span><span class="swipe-tag ok">Acertei</span>' +
        '<div class="flash ' + (st.flipped ? 'flipped' : '') + '" id="fc-flip" tabindex="0" role="button" aria-label="Virar carta">' +
        '<div class="face front"><span class="tag eyebrow">' + (ch ? 'Cap. ' + SD.pad2(ch.num) + ' · ' + SD.esc(ch.title) : '') + '</span><div class="front-text">' + SD.esc(c.f) + '</div>' +
        '<p class="muted small mt no-touch">Clique ou pressione Espaço para virar</p><p class="muted mt flash-hint only-touch">Toque ou deslize para virar</p></div>' +
        '<div class="face back"><span class="tag eyebrow">' + (s.box ? 'Caixa ' + s.box : 'Carta nova') + ' · resposta</span><div class="back-text">' + SD.esc(c.b) + '</div></div></div></div>' +
        '<div class="row mt flash-btns" style="justify-content:center" id="fc-btns">' + btns() +
        '</div><p class="center small muted mt">Restam <span class="num">' + st.queue.length + '</span> nesta sessão<span class="only-touch"> · na resposta, deslize → acertei, ← errei</span></p></div>';
      bindSwipe(box.querySelector('#fc-drag'));
      drawStats();
    }
    function btns() {
      return st.flipped
        ? '<button class="btn bad" data-ans="0"><span class="kbd">1</span>Errei</button><button class="btn warn" data-ans="1"><span class="kbd">2</span>Difícil</button><button class="btn ok" data-ans="2"><span class="kbd">3</span>Acertei</button>'
        : '<button class="btn primary" id="fc-show">Mostrar resposta <span class="kbd">Espaço</span></button>';
    }
    function answer(a) {
      var c = st.cur;
      var s = stateOf(c);
      var now = Date.now();
      if (a === 0) { s = { box: 1, due: now }; st.queue.push(c); }
      else if (a === 1) { s = { box: Math.max(1, s.box), due: now + INTERVAL[Math.max(1, s.box)] / 2 }; }
      else { var nb = Math.min(5, s.box + 1); s = { box: nb, due: now + INTERVAL[nb] }; st.sessionOk++; }
      d.flash[c.id] = s;
      SD.store.save();
      st.sessionDone++;
      nextCard();
    }
    /* Arrastar a carta na horizontal: antes de virar, vira; depois de virar, → acertei / ← errei */
    var swipedAt = 0;
    function bindSwipe(drag) {
      var g = null;
      var tagOk = drag.querySelector('.swipe-tag.ok'), tagBad = drag.querySelector('.swipe-tag.bad');
      function setX(dx) {
        drag.style.transform = dx ? 'translateX(' + dx + 'px) rotate(' + (dx / 28).toFixed(2) + 'deg)' : '';
        var k = st.flipped ? SD.clamp(Math.abs(dx) / 90, 0, 1) : 0;
        tagOk.style.opacity = dx > 0 ? k : 0;
        tagBad.style.opacity = dx < 0 ? k : 0;
      }
      drag.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, dx: 0 };
      });
      drag.addEventListener('pointermove', function (e) {
        if (!g || e.pointerId !== g.id) return;
        var dx = e.clientX - g.x0, dy = e.clientY - g.y0;
        if (!g.on && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { g.on = true; drag.classList.add('dragging'); try { drag.setPointerCapture(e.pointerId); } catch (er) { /* ok */ } }
        if (g.on) { g.dx = dx; setX(dx); }
      });
      function end(e) {
        if (!g || e.pointerId !== g.id) return;
        var dx = g.dx, on = g.on;
        g = null;
        drag.classList.remove('dragging');
        if (!on) return;
        swipedAt = Date.now();
        if (Math.abs(dx) < 80 || e.type === 'pointercancel') { setX(0); return; }
        if (!st.flipped) { setX(0); flip(); return; }
        drag.style.transform = 'translateX(' + (dx > 0 ? 1 : -1) * window.innerWidth + 'px) rotate(' + (dx > 0 ? 12 : -12) + 'deg)';
        drag.style.opacity = '0';
        setTimeout(function () { if (st.cur) answer(dx > 0 ? 2 : 0); }, 180);
      }
      drag.addEventListener('pointerup', end);
      drag.addEventListener('pointercancel', end);
    }
    function flip() {
      if (!st.cur) return;
      st.flipped = !st.flipped;
      var f = el.querySelector('#fc-flip');
      if (!f) { drawCard(); return; }
      f.classList.toggle('flipped', st.flipped);
      el.querySelector('#fc-btns').innerHTML = btns();
    }

    var chs = SD.chapters();
    el.innerHTML = SD.pageHead('Prática · ' + cards.length + ' cartas', 'Flashcards',
      'Repetição espaçada no sistema Leitner: ao acertar, a carta sobe de caixa e volta mais tarde; ao errar, volta para a caixa 1 e reaparece nesta sessão.') +
      '<div class="card"><div class="row"><select id="fc-filter"><option value="all">Todos os capítulos (' + cards.length + ')</option>' +
      chs.map(function (c) { var n = cards.filter(function (x) { return x.ch === c.id; }).length; return n ? '<option value="' + c.id + '">Cap. ' + c.num + ' — ' + SD.esc(c.title) + ' (' + n + ')</option>' : ''; }).join('') +
      '</select><button class="btn primary" id="fc-due">Estudar vencidas</button><button class="btn" id="fc-all">Estudar todas do filtro</button></div>' +
      '<div id="fc-stats" class="mt"></div></div><div id="fc-card" class="mt2"></div>';

    el.querySelector('#fc-filter').addEventListener('change', function (e) { st.filter = e.target.value; st.cur = null; st.queue = []; st.sessionDone = 0; drawCard(); });
    el.querySelector('#fc-due').addEventListener('click', function () { startSession(false); });
    el.querySelector('#fc-all').addEventListener('click', function () { startSession(true); });
    el.querySelector('#fc-card').addEventListener('click', function (e) {
      if (e.target.closest('#fc-again')) { startSession(true); return; }
      if (e.target.closest('#fc-flip') && Date.now() - swipedAt < 400) return;
      if (e.target.closest('#fc-show') || e.target.closest('#fc-flip')) { flip(); return; }
      var b = e.target.closest('[data-ans]');
      if (b) answer(+b.dataset.ans);
    });
    function onKey(e) {
      if (!st.cur || /input|textarea|select/i.test(document.activeElement.tagName)) return;
      if (e.key === ' ') { e.preventDefault(); flip(); }
      else if (st.flipped && (e.key === '1' || e.key === '2' || e.key === '3')) answer(+e.key - 1);
    }
    document.addEventListener('keydown', onKey);
    drawCard();
    return function () { document.removeEventListener('keydown', onKey); };
  };
})();
