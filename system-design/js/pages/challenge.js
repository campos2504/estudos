/* Desafios "monte a arquitetura": paleta, canvas SVG com arrastar/conectar e avaliação por checklist */
(function () {
  'use strict';
  var SD = window.SD;
  var PALETTE = ['client', 'mobile', 'dns', 'cdn', 'lb', 'gateway', 'ratelimiter', 'web', 'ws', 'service', 'discovery', 'presence', 'cache', 'db', 'replica', 'nosql', 'graph', 'queue', 'worker', 'storage', 'block', 'search', 'idgen', 'push', 'external', 'monitor'];

  function asList(x) { return Array.isArray(x) ? x : [x]; }

  SD.evaluateChallenge = function (chal, nodes, edges) {
    var byId = {};
    var count = {};
    nodes.forEach(function (n) { byId[n.id] = n; count[n.type] = (count[n.type] || 0) + 1; });
    function hasEdge(A, B) {
      A = asList(A); B = asList(B);
      return edges.some(function (e) {
        var a = byId[e.from], b = byId[e.to];
        if (!a || !b) return false;
        return (A.indexOf(a.type) >= 0 && B.indexOf(b.type) >= 0) || (A.indexOf(b.type) >= 0 && B.indexOf(a.type) >= 0);
      });
    }
    var total = 0, got = 0;
    var results = chal.checks.map(function (c) {
      var r = c.rule, ok = false;
      if (r.has) ok = (count[r.has] || 0) > 0;
      else if (r.any) ok = r.any.some(function (t) { return (count[t] || 0) > 0; });
      else if (r.min) ok = (count[r.min[0]] || 0) >= r.min[1];
      else if (r.edge) ok = hasEdge(r.edge[0], r.edge[1]);
      total += c.w;
      if (ok) got += c.w;
      return { ok: ok, check: c };
    });
    return { score: total ? Math.round(got / total * 100) : 0, results: results };
  };

  SD.pages.desafios = function (el) {
    var d = SD.store.data;
    var chals = window.SD_CHALLENGES;
    var done = chals.filter(function (c) { return (d.challenges[c.id] || 0) >= 70; }).length;
    el.innerHTML = SD.pageHead('Prática · ' + done + '/' + chals.length + ' concluídos', 'Desafios',
      'Leia os requisitos, monte a arquitetura com os componentes da paleta, conecte-os e peça a avaliação. Nota a partir de 70 conta como concluído.') +
      '<ul class="index">' + chals.map(function (c, i) {
        var best = d.challenges[c.id];
        var status = best != null ? '<span class="status ' + (best >= 70 ? 'ok' : 'part') + '">nota ' + best + '</span>' : '<span class="status">não tentado</span>';
        return '<li><a class="index-row" href="#/desafio/' + c.id + '"><span class="index-num">' + SD.pad2(i + 1) + '</span>' +
          '<span><span class="index-title">' + SD.esc(c.title) + '</span><span class="index-desc">' + SD.esc(c.context) + '</span></span>' +
          '<span class="index-meta"><span class="q">' + SD.esc(c.level.toLowerCase()) + '</span>' + status + '</span></a></li>';
      }).join('') + '</ul>';
  };

  SD.pages.desafio = function (el, id) {
    var chal = window.SD_CHALLENGES.filter(function (c) { return c.id === id; })[0];
    if (!chal) { el.innerHTML = SD.pageHead('Erro', 'Desafio não encontrado', '<a href="#/desafios">Ver desafios</a>'); return null; }
    var d = SD.store.data;
    d.canvas = d.canvas || {};
    var saved = d.canvas[id] || { nodes: [], edges: [], seq: 1 };
    var st = { nodes: saved.nodes, edges: saved.edges, seq: saved.seq || 1, mode: 'move', sel: null, connectFrom: null };
    var ch = SD.chapterById(chal.ch);

    var cats = {};
    PALETTE.forEach(function (t) { var c = SD.NODE_TYPES[t].cat; (cats[c] = cats[c] || []).push(t); });
    var num = window.SD_CHALLENGES.indexOf(chal) + 1;

    el.innerHTML = '<a href="#/desafios" class="crumb">← Desafios</a>' +
      '<header class="page-head mt"><span class="eyebrow">Desafio ' + SD.pad2(num) + ' · ' + SD.esc(chal.level) +
      (ch ? ' · <a class="eyebrow" href="#/capitulo/' + ch.id + '">Cap. ' + SD.pad2(ch.num) + ' ' + SD.esc(ch.title) + '</a>' : '') + '</span>' +
      '<h1>' + SD.esc(chal.title) + '</h1><p class="lead">' + SD.esc(chal.context) + '</p>' +
      '<div class="req"><div><span class="eyebrow">Requisitos funcionais</span><ul>' + chal.functional.map(function (x) { return '<li>' + SD.esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div><span class="eyebrow">Requisitos não funcionais</span><ul>' + chal.nonfunctional.map(function (x) { return '<li>' + SD.esc(x) + '</li>'; }).join('') + '</ul></div></div></header>' +
      '<div class="workspace" id="ws">' +
      '<div class="full-head"><span class="eyebrow">Desafio ' + SD.pad2(num) + ' · ' + SD.esc(chal.title) + '</span>' +
      '<button class="icon-btn" id="cv-full-close" aria-label="Sair da tela cheia" title="Sair da tela cheia">' + SD.toolIcon('close') + '</button></div>' +
      '<div class="side" id="cv-palette" aria-label="Componentes"><div class="palette-sheet-head"><span class="eyebrow">Adicionar componente</span>' +
      '<button class="icon-btn" id="pal-close" aria-label="Fechar">' + SD.toolIcon('close') + '</button></div>' + Object.keys(SD.CATEGORIES).filter(function (c) { return cats[c]; }).map(function (c) {
        var cat = SD.CATEGORIES[c];
        return '<div class="palette-group"><span class="eyebrow"><i style="border-color:' + cat.color + ';background:color-mix(in srgb, ' + cat.color + ' 18%, transparent)"></i>' + cat.name + '</span><div class="palette">' +
          cats[c].map(function (t) { return '<button data-add="' + t + '">' + SD.esc(SD.NODE_TYPES[t].name) + '<span class="plus">+</span></button>'; }).join('') + '</div></div>';
      }).join('') + '</div><div class="main">' +
      '<div class="cv-toolbar"><div class="tabs seg"><button data-mode="move" class="active">Mover / selecionar</button><button data-mode="connect">Conectar</button></div>' +
      '<span class="spacer"></span><button class="btn sm primary add-btn" id="cv-add">+ Componente</button><button class="btn sm" id="cv-del">Remover</button><button class="btn sm ghost" id="cv-clear">Limpar tudo</button></div>' +
      '<div class="canvas-wrap" id="cv-wrap"><div id="cv"></div><div class="hint" id="cv-hint"><span class="no-touch">Clique nos componentes da paleta para adicioná-los aqui.</span><span class="only-touch">Toque em “+ Componente” para adicionar peças aqui.</span></div></div>' +
      '<div class="cv-tools" id="cv-tools">' + SD.diagramToolsHTML(true) + '</div>' +
      '<p class="small muted mt" id="cv-help"></p>' +
      '<div class="row cv-after"><button class="btn primary" id="cv-eval">Avaliar arquitetura</button><button class="btn" id="cv-ref">Ver solução de referência</button></div>' +
      '</div></div>' +
      '<div id="cv-result"></div><div id="cv-refbox"></div>';
    var $ = function (s) { return el.querySelector(s); };
    var touch = window.matchMedia('(hover: none)').matches;
    var pz = null, refPz = null;

    function persist() {
      d.canvas[id] = { nodes: st.nodes, edges: st.edges, seq: st.seq };
      SD.store.save();
    }
    function nodeById(nid) { return st.nodes.filter(function (n) { return n.id === nid; })[0]; }
    function render() {
      var mid = 'cvmk';
      var a = area();
      var s = '<svg viewBox="0 0 ' + a.w + ' ' + a.h + '" id="cv-svg">' + SD.markerDefs(mid);
      st.edges.forEach(function (e) {
        var a = nodeById(e.from), b = nodeById(e.to);
        if (a && b) s += SD.edgeSVG(a, b, '', '', mid, 'clickable', e.from + '>' + e.to);
      });
      st.nodes.forEach(function (n) {
        var cls = 'draggable' + (st.sel === n.id || st.connectFrom === n.id ? ' sel' : '');
        s += SD.nodeSVG(n.id, n, cls);
      });
      s += '</svg>';
      $('#cv').innerHTML = s;
      if (pz) pz.apply();
      $('#cv-hint').classList.toggle('hidden', st.nodes.length > 0);
      var tap = touch ? 'toque' : 'clique';
      $('#cv-help').innerHTML = st.mode === 'connect'
        ? (st.connectFrom ? 'Origem: <b>' + SD.esc(nodeById(st.connectFrom).label) + '</b> — agora ' + tap + ' no destino (ou na origem de novo para cancelar).' : 'Modo <b>Conectar</b>: ' + tap + ' no componente de origem e depois no destino.')
        : touch
          ? 'Arraste para mover · Toque duplo renomeia · Pinça amplia · Modo <b>Conectar</b>: toque na origem e depois no destino · Toque numa seta para apagá-la.'
          : 'Arraste para mover · Duplo clique renomeia · Modo <b>Conectar</b>: clique na origem e depois no destino · Clique numa seta para apagá-la.';
    }
    /* Área do canvas: paisagem (1000×560) em telas largas; retrato (420×640) no celular, para
       os componentes ficarem legíveis sem zoom. Componentes já posicionados fora da área a ampliam. */
    var narrowMq = window.matchMedia('(max-width: 720px)');
    function area() {
      var narrow = narrowMq.matches;
      var w = narrow ? 420 : 1000, h = narrow ? 640 : 560;
      st.nodes.forEach(function (n) { w = Math.max(w, n.x + 85); h = Math.max(h, n.y + 32); });
      return { w: Math.ceil(w), h: Math.ceil(h), narrow: narrow };
    }
    function freeSpot() {
      var a = area();
      var cols = a.narrow ? 2 : 5, dx = a.narrow ? 210 : 200, dy = a.narrow ? 84 : 105;
      for (var i = 0; i < 60; i++) {
        var x = (a.narrow ? 105 : 100) + (i % cols) * dx, y = (a.narrow ? 48 : 60) + Math.floor(i / cols) * dy;
        if (y > a.h - 40) break;
        var busy = st.nodes.some(function (n) { return Math.abs(n.x - x) < 120 && Math.abs(n.y - y) < 60; });
        if (!busy) return { x: x, y: y };
      }
      return { x: a.w / 2 + SD.randInt(-60, 60), y: a.h / 2 + SD.randInt(-60, 60) };
    }
    var ws = $('#ws');
    var palBackdrop = null;
    function palette(open) {
      ws.classList.toggle('pal-open', open);
      if (open && !palBackdrop) {
        palBackdrop = document.createElement('div');
        palBackdrop.className = 'pal-backdrop';
        palBackdrop.addEventListener('click', function () { palette(false); });
        ws.appendChild(palBackdrop);
      } else if (!open && palBackdrop) { palBackdrop.remove(); palBackdrop = null; }
    }
    $('#cv-add').addEventListener('click', function () { palette(true); });
    $('#pal-close').addEventListener('click', function () { palette(false); });
    el.querySelector('.workspace .side').addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]');
      if (!b) return;
      if (st.nodes.length >= 30) { SD.toast('Máximo de 30 componentes'); return; }
      var p = freeSpot();
      var t = b.dataset.add;
      st.nodes.push({ id: 'n' + (st.seq++), type: t, label: SD.NODE_TYPES[t].name, x: p.x, y: p.y });
      persist(); render();
      if (ws.classList.contains('pal-open')) { palette(false); SD.toast(SD.NODE_TYPES[t].name + ' adicionado'); }
    });
    el.querySelector('.tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mode]');
      if (!b) return;
      st.mode = b.dataset.mode; st.connectFrom = null;
      SD.$$('.tabs button', el).forEach(function (x) { x.classList.toggle('active', x === b); });
      render();
    });
    function removeSelected() {
      if (!st.sel) { SD.toast('Selecione um componente primeiro'); return; }
      var sid = st.sel;
      st.nodes = st.nodes.filter(function (n) { return n.id !== sid; });
      st.edges = st.edges.filter(function (e) { return e.from !== sid && e.to !== sid; });
      st.sel = null; persist(); render();
    }
    $('#cv-del').addEventListener('click', removeSelected);
    $('#cv-clear').addEventListener('click', function () {
      if (st.nodes.length && !confirm('Limpar o canvas?')) return;
      st.nodes = []; st.edges = []; st.sel = null; st.connectFrom = null; persist(); render();
    });

    // arrastar / clicar
    var drag = null;
    function svgPoint(evt) {
      var svg = $('#cv-svg');
      var pt = svg.createSVGPoint();
      pt.x = evt.clientX; pt.y = evt.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    }
    $('#cv').addEventListener('pointerdown', function (e) {
      var g = e.target.closest('.dg-node');
      if (!g) {
        if (!e.target.closest('.dg-edge') && st.sel) { st.sel = null; render(); }
        return;
      }
      var n = nodeById(g.dataset.id);
      var p = svgPoint(e);
      drag = { n: n, dx: n.x - p.x, dy: n.y - p.y, sx: p.x, sy: p.y, moved: false, area: area() };
      // o SVG é recriado a cada movimento: captura no contêiner estável para não perder o toque
      try { $('#cv').setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
      e.preventDefault();
    });
    // touch-action não vale para elementos internos do SVG: bloqueia a rolagem ao tocar num componente
    function onTouchStart(e) { if (e.target.closest && e.target.closest('.dg-node')) e.preventDefault(); }
    $('#cv').addEventListener('touchstart', onTouchStart, { passive: false });
    // apagar seta: no clique/toque (não no pointerdown), para não apagar sem querer ao arrastar a tela
    $('#cv').addEventListener('click', function (e) {
      var edge = e.target.closest('.dg-edge');
      if (!edge || !edge.dataset.key) return;
      var k = edge.dataset.key;
      st.edges = st.edges.filter(function (x) { return x.from + '>' + x.to !== k; });
      persist(); render();
      SD.toast('Conexão removida');
    });
    function onMove(e) {
      if (drag && pz.busy()) { drag = null; render(); return; }
      if (!drag || st.mode !== 'move') return;
      var p = svgPoint(e);
      if (Math.abs(p.x - drag.sx) + Math.abs(p.y - drag.sy) > 4) drag.moved = true;
      if (!drag.moved) return;
      var a = drag.area;
      drag.n.x = SD.clamp(Math.round(p.x + drag.dx), 85, a.w - 85);
      drag.n.y = SD.clamp(Math.round(p.y + drag.dy), 32, a.h - 32);
      render();
    }
    function onUp() {
      if (!drag) return;
      var n = drag.n, moved = drag.moved;
      drag = null;
      if (moved) { persist(); return; }
      if (st.mode === 'connect') {
        if (!st.connectFrom) st.connectFrom = n.id;
        else if (st.connectFrom === n.id) st.connectFrom = null;
        else {
          var from = st.connectFrom, to = n.id;
          var exists = st.edges.some(function (x) { return (x.from === from && x.to === to) || (x.from === to && x.to === from); });
          if (!exists) st.edges.push({ from: from, to: to });
          st.connectFrom = null;
          persist();
        }
      } else {
        var t = Date.now();
        if (lastClick.id === n.id && t - lastClick.t < 400) {
          lastClick = { id: null, t: 0 };
          st.sel = n.id;
          render();
          rename(n);
          return;
        }
        lastClick = { id: n.id, t: t };
        st.sel = st.sel === n.id ? null : n.id;
      }
      render();
    }
    var lastClick = { id: null, t: 0 };
    function rename(n) {
      var v = prompt('Nome do componente (use \\n para quebrar linha):', n.label.replace(/\n/g, '\\n'));
      if (v != null && v.trim()) { n.label = v.replace(/\\n/g, '\n').slice(0, 60); persist(); render(); }
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    function onKey(e) {
      if ((e.key === 'Delete' || e.key === 'Backspace') && st.sel && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); removeSelected(); }
    }
    document.addEventListener('keydown', onKey);

    $('#cv-eval').addEventListener('click', function () {
      if (!st.nodes.length) { SD.toast('Adicione componentes primeiro'); return; }
      var r = SD.evaluateChallenge(chal, st.nodes, st.edges);
      var prev = d.challenges[id];
      d.challenges[id] = Math.max(prev || 0, r.score);
      SD.store.save();
      var msg = r.score >= 90 ? 'Arquitetura completa para os requisitos.' : r.score >= 70 ? 'Desafio concluído. Os itens em aberto abaixo ainda podem ser melhorados.' : r.score >= 40 ? 'Faltam componentes importantes.' : 'Faltam componentes essenciais. Revise os requisitos.';
      $('#cv-result').innerHTML = '<section class="ch-part"><span class="eyebrow">Avaliação</span><div class="row" style="align-items:baseline;gap:16px"><span class="score-ring ' + (r.score >= 70 ? 'ok-text' : r.score >= 40 ? 'warn-text' : 'bad-text') + '">' + r.score + '<small>/100</small></span>' +
        '<span class="text-2">' + msg + ' <span class="muted">Melhor nota: ' + d.challenges[id] + '.</span></span></div>' +
        '<ul class="checklist mt">' + r.results.map(function (x) {
          return '<li><span class="mark ' + (x.ok ? 'ok' : 'bad') + '">' + SD.icon(x.ok ? 'check' : 'x') + '</span><div><b>' + SD.esc(x.check.label) + '</b> <span class="pill">peso ' + x.check.w + '</span><div class="small muted">' + SD.esc(x.check.why) + '</div></div></li>';
        }).join('') + '</ul><p class="small muted mt">A avaliação considera os tipos de componente e as ligações entre eles (em qualquer direção). Rótulos personalizados não contam.</p></section>';
      $('#cv-result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $('#cv-ref').addEventListener('click', function () {
      var box = $('#cv-refbox');
      if (box.innerHTML) { box.innerHTML = ''; if (refPz) { refPz.destroy(); refPz = null; } return; }
      box.innerHTML = '<section class="ch-part"><span class="eyebrow">Referência</span><h2>Solução de referência</h2><p class="small muted">Uma das soluções possíveis, não a única.</p>' +
        '<div class="canvas-wrap" style="padding:8px"><div id="ref-stage"></div></div><div class="cv-tools" id="ref-tools">' + SD.diagramToolsHTML(false, '<span class="only-touch">pinça ou toque duplo amplia</span>') + '</div></section>';
      SD.renderDiagram($('#ref-stage'), SD.staticDiagram(chal.reference.nodes, chal.reference.edges, chal.reference.height), 0);
      if (refPz) refPz.destroy();
      refPz = SD.panZoom($('#ref-stage'), { tools: $('#ref-tools') });
      refPz.apply();
    });

    var fs = SD.fullscreen(ws, { native: true, landscape: true, onChange: function () { palette(false); setTimeout(function () { pz.apply(); }, 50); } });
    $('#cv-full-close').addEventListener('click', function () { fs.close(); });
    pz = SD.panZoom($('#cv-wrap'), { ignore: '.dg-node', tools: $('#cv-tools'), onFull: function () { fs.toggle(); } });
    function onArea() { render(); }
    if (narrowMq.addEventListener) narrowMq.addEventListener('change', onArea);
    render();
    return function () {
      if (narrowMq.removeEventListener) narrowMq.removeEventListener('change', onArea);
      if (refPz) refPz.destroy();
      pz.destroy();
      fs.destroy();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('keydown', onKey);
    };
  };
})();
