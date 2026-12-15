/* Renderizador de diagramas de arquitetura em SVG (caixas + setas) */
(function () {
  'use strict';
  var SD = window.SD;

  /* Categorias de componentes: cada uma com um tom dessaturado (ver --c-* em styles.css) */
  SD.CATEGORIES = {
    edge: { name: 'Cliente e borda', color: 'var(--c-edge)' },
    compute: { name: 'Computação', color: 'var(--c-compute)' },
    data: { name: 'Dados', color: 'var(--c-data)' },
    msg: { name: 'Mensageria', color: 'var(--c-msg)' },
    store: { name: 'Armazenamento', color: 'var(--c-store)' },
    other: { name: 'Outros', color: 'var(--c-other)' }
  };

  SD.NODE_TYPES = {
    client: { cat: 'edge', name: 'Cliente' },
    mobile: { cat: 'edge', name: 'App Mobile' },
    dns: { cat: 'edge', name: 'DNS' },
    cdn: { cat: 'edge', name: 'CDN' },
    lb: { cat: 'edge', name: 'Load Balancer' },
    gateway: { cat: 'edge', name: 'API Gateway' },
    ratelimiter: { cat: 'edge', name: 'Rate Limiter' },
    web: { cat: 'compute', name: 'Web/API Servers' },
    service: { cat: 'compute', name: 'Serviço' },
    ws: { cat: 'compute', name: 'Servidor WebSocket' },
    worker: { cat: 'compute', name: 'Workers' },
    discovery: { cat: 'compute', name: 'Service Discovery' },
    presence: { cat: 'compute', name: 'Presence Servers' },
    idgen: { cat: 'compute', name: 'Gerador de IDs' },
    block: { cat: 'compute', name: 'Block Servers' },
    cache: { cat: 'data', name: 'Cache (Redis)' },
    db: { cat: 'data', name: 'DB Primário (SQL)' },
    replica: { cat: 'data', name: 'DB Réplica' },
    nosql: { cat: 'data', name: 'NoSQL / KV Store' },
    graph: { cat: 'data', name: 'Graph DB' },
    search: { cat: 'data', name: 'Índice de Busca' },
    queue: { cat: 'msg', name: 'Fila de Mensagens' },
    push: { cat: 'msg', name: 'Push (APNs/FCM)' },
    storage: { cat: 'store', name: 'Object Storage' },
    external: { cat: 'other', name: 'Serviço Externo' },
    monitor: { cat: 'other', name: 'Logs & Métricas' },
    note: { cat: 'other', name: 'Etapa' }
  };
  Object.keys(SD.NODE_TYPES).forEach(function (k) {
    var t = SD.NODE_TYPES[k];
    t.color = SD.CATEGORIES[t.cat].color;
  });

  /* Legenda das categorias presentes num conjunto de tipos */
  SD.categoryLegend = function (types) {
    var seen = {};
    types.forEach(function (t) { var nt = SD.NODE_TYPES[t]; if (nt) seen[nt.cat] = true; });
    return '<div class="legend-cats">' + Object.keys(SD.CATEGORIES).filter(function (c) { return seen[c] && c !== 'other'; }).map(function (c) {
      var cat = SD.CATEGORIES[c];
      return '<span><i style="border-color:' + cat.color + ';background:color-mix(in srgb, ' + cat.color + ' 18%, transparent)"></i>' + cat.name + '</span>';
    }).join('') + '</div>';
  };

  var NODE_W = 160;
  var NODE_H = 56;

  function nodeSize(n) {
    return { w: n.w || NODE_W, h: n.h || NODE_H };
  }

  /* ponto na borda do retângulo, na direção de (tx,ty) */
  function borderPoint(n, tx, ty, pad) {
    var s = nodeSize(n);
    var dx = tx - n.x;
    var dy = ty - n.y;
    if (dx === 0 && dy === 0) return { x: n.x, y: n.y };
    var hw = s.w / 2 + (pad || 0);
    var hh = s.h / 2 + (pad || 0);
    var t = Math.min(dx !== 0 ? hw / Math.abs(dx) : Infinity, dy !== 0 ? hh / Math.abs(dy) : Infinity);
    return { x: n.x + dx * t, y: n.y + dy * t };
  }
  SD.borderPoint = borderPoint;

  SD.nodeSVG = function (id, n, cls) {
    var t = SD.NODE_TYPES[n.type] || SD.NODE_TYPES.service;
    var s = nodeSize(n);
    var x = n.x - s.w / 2;
    var y = n.y - s.h / 2;
    var lines = String(n.label || t.name).split('\n');
    var color = n.color || t.color;
    var out = '<g class="dg-node ' + (cls || '') + '" data-id="' + SD.esc(id) + '">';
    out += '<rect class="box" x="' + x + '" y="' + y + '" width="' + s.w + '" height="' + s.h + '" rx="6" style="stroke:' + color + ';fill:color-mix(in srgb, ' + color + ' 7%, var(--surface))"/>';
    var maxLen = lines.reduce(function (m, l) { return Math.max(m, l.length); }, 1);
    var fs = Math.max(9.5, Math.min(13, (s.w - 28) / (maxLen * 0.56)));
    var lh = fs + 3;
    var startY = n.y - ((lines.length - 1) * lh) / 2 + fs * 0.35;
    lines.forEach(function (ln, i) {
      out += '<text x="' + n.x + '" y="' + (startY + i * lh).toFixed(1) + '" text-anchor="middle" style="font-size:' + fs.toFixed(1) + 'px">' + SD.esc(ln) + '</text>';
    });
    out += '</g>';
    return out;
  };

  /* Rótulo de aresta (desenhado numa camada acima dos nós para não ser encoberto) */
  SD.edgeLabelSVG = function (a, b, label, cls) {
    if (!label) return '';
    var p1 = borderPoint(a, b.x, b.y, 3);
    var p2 = borderPoint(b, a.x, a.y, 7);
    return '<g class="dg-edge ' + (cls || '') + '"><text x="' + ((p1.x + p2.x) / 2).toFixed(1) + '" y="' + ((p1.y + p2.y) / 2 - 5).toFixed(1) + '" text-anchor="middle">' + SD.esc(label) + '</text></g>';
  };

  SD.edgeSVG = function (a, b, label, opts, markerId, cls, key, skipLabel) {
    opts = opts || '';
    var p1 = borderPoint(a, b.x, b.y, 3);
    var p2 = borderPoint(b, a.x, a.y, 7);
    var both = opts.indexOf('both') >= 0;
    if (both) p1 = borderPoint(a, b.x, b.y, 7);
    var c = 'dg-edge ' + (cls || '') + (opts.indexOf('dashed') >= 0 ? ' dashed' : '');
    var isNew = (cls || '').indexOf('new') >= 0;
    var mk = markerId + (isNew ? '-new' : '');
    var out = '<g class="' + c + '"' + (key ? ' data-key="' + SD.esc(key) + '"' : '') + '>';
    out += '<line x1="' + p1.x.toFixed(1) + '" y1="' + p1.y.toFixed(1) + '" x2="' + p2.x.toFixed(1) + '" y2="' + p2.y.toFixed(1) + '" marker-end="url(#' + mk + ')"' + (both ? ' marker-start="url(#' + mk + '-s)"' : '') + '/>';
    if (key) {
      out += '<line x1="' + p1.x.toFixed(1) + '" y1="' + p1.y.toFixed(1) + '" x2="' + p2.x.toFixed(1) + '" y2="' + p2.y.toFixed(1) + '" stroke="transparent" stroke-width="14" style="stroke:transparent;stroke-width:14"/>';
    }
    if (label && !skipLabel) {
      out += '<text x="' + ((p1.x + p2.x) / 2).toFixed(1) + '" y="' + ((p1.y + p2.y) / 2 - 5).toFixed(1) + '" text-anchor="middle">' + SD.esc(label) + '</text>';
    }
    out += '</g>';
    return out;
  };

  SD.markerDefs = function (id) {
    function m(mid, cls) {
      return '<marker id="' + mid + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
        '<path class="dg-arrow ' + cls + '" d="M0,1 L10,5 L0,9 z"/></marker>';
    }
    return '<defs>' + m(id, '') + m(id + '-s', '') + m(id + '-new', 'new') + m(id + '-new-s', 'new') + '</defs>';
  };

  /* Constrói o estado acumulado do diagrama até o passo "upto" */
  SD.buildDiagramState = function (dg, upto) {
    var nodes = {};
    var order = [];
    var edges = {};
    var newNodes = {};
    var newEdges = {};
    for (var i = 0; i <= upto && i < dg.steps.length; i++) {
      var st = dg.steps[i];
      var last = i === upto;
      (st.remove || []).forEach(function (k) {
        if (k.indexOf('>') >= 0) { delete edges[k]; return; }
        delete nodes[k];
        order = order.filter(function (x) { return x !== k; });
        Object.keys(edges).forEach(function (ek) {
          var p = ek.split('>');
          if (p[0] === k || p[1] === k) delete edges[ek];
        });
      });
      (st.nodes || []).forEach(function (id) {
        if (!dg.nodes[id]) throw new Error('Nó inexistente no diagrama: ' + id);
        if (!nodes[id]) order.push(id);
        nodes[id] = Object.assign({}, dg.nodes[id], nodes[id] && nodes[id].label ? { label: nodes[id].label } : {});
        if (last) newNodes[id] = true;
      });
      Object.keys(st.relabel || {}).forEach(function (id) {
        if (nodes[id]) { nodes[id].label = st.relabel[id]; if (last) newNodes[id] = true; }
      });
      (st.edges || []).forEach(function (e) {
        var k = e[0] + '>' + e[1];
        edges[k] = { from: e[0], to: e[1], label: e[2] || '', opts: e[3] || '' };
        if (last) newEdges[k] = true;
      });
    }
    return { nodes: nodes, order: order, edges: edges, newNodes: newNodes, newEdges: newEdges };
  };

  SD.renderDiagram = function (container, dg, upto) {
    var st = SD.buildDiagramState(dg, upto);
    if (dg.steps.length === 1) { st.newNodes = {}; st.newEdges = {}; }
    var W = dg.width || 1000;
    var H = dg.height || 500;
    var mid = SD.uid('mk');
    var s = '<svg class="dg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagrama de arquitetura">';
    s += SD.markerDefs(mid);
    (dg.groups || []).forEach(function (g) {
      if (g.fromStep != null && upto < g.fromStep) return;
      s += '<g class="dg-group"><rect x="' + g.x + '" y="' + g.y + '" width="' + g.w + '" height="' + g.h + '" rx="8"/>' +
        '<text x="' + (g.x + 10) + '" y="' + (g.y + 16) + '">' + SD.esc(g.label) + '</text></g>';
    });
    var labels = '';
    Object.keys(st.edges).forEach(function (k) {
      var e = st.edges[k];
      var a = st.nodes[e.from];
      var b = st.nodes[e.to];
      if (!a || !b) return;
      s += SD.edgeSVG(a, b, e.label, e.opts, mid, st.newEdges[k] ? 'new' : '', null, true);
      labels += SD.edgeLabelSVG(a, b, e.label, st.newEdges[k] ? 'new' : '');
    });
    st.order.forEach(function (id) {
      s += SD.nodeSVG(id, st.nodes[id], st.newNodes[id] ? 'new' : '');
    });
    s += labels;
    s += '</svg>';
    container.innerHTML = s;
  };

  /* Monta um diagrama "estático" (todos os passos) a partir de nodes+edges simples */
  SD.staticDiagram = function (nodes, edges, height) {
    return { height: height || 500, nodes: nodes, steps: [{ nodes: Object.keys(nodes), edges: edges }] };
  };

  /* Ícones de traço para as ferramentas do diagrama (viewBox 24) */
  var TOOL_ICONS = {
    plus: '<path d="M12 6v12M6 12h12"/>',
    minus: '<path d="M6 12h12"/>',
    reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v3.5H8"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  SD.toolIcon = function (name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (TOOL_ICONS[name] || '') + '</svg>';
  };
  /* Barra de ferramentas do diagrama: diminuir, nível, ampliar, ajustar e tela cheia */
  SD.diagramToolsHTML = function (withFull, hint) {
    return '<div class="dg-tools" role="toolbar" aria-label="Zoom do diagrama">' +
      '<button type="button" data-pz="out" title="Diminuir" aria-label="Diminuir">' + SD.toolIcon('minus') + '</button>' +
      '<span class="zoom-val" data-pz-val>100%</span>' +
      '<button type="button" data-pz="in" title="Ampliar" aria-label="Ampliar">' + SD.toolIcon('plus') + '</button>' +
      '<button type="button" data-pz="reset" title="Ajustar à tela" aria-label="Ajustar à tela">' + SD.toolIcon('reset') + '</button>' +
      '<span class="dg-tools-hint">' + (hint || '') + '</span>' +
      (withFull ? '<button type="button" class="full-btn" data-pz="full" title="Tela cheia">' + SD.toolIcon('full') + '<span>Tela cheia</span></button>' : '') + '</div>';
  };

  /* Pinça/zoom, arrastar (pan), duplo toque e swipe sobre o SVG dentro de "host".
     O zoom é feito alterando o viewBox, então getScreenCTM() continua válido para quem
     converte coordenadas (ex.: arrastar nós no desafio). Chame apply() após cada re-render.
     opts: { ignore: seletor de elementos com arrasto próprio, onSwipe(dir), onChange(scale), maxScale, tools: elemento com [data-pz] } */
  SD.panZoom = function (host, opts) {
    opts = opts || {};
    var maxScale = opts.maxScale || 5;
    var vb = null;
    var ptrs = {};
    var g = null;
    var lastTap = 0, lastTapX = 0, lastTapY = 0, lastTouch = 0;
    host.classList.add('pz');

    function svg() { return host.querySelector('svg'); }
    function base() {
      var s = svg();
      if (!s) return null;
      var o = s.getAttribute('data-vb0');
      if (!o) { o = s.getAttribute('viewBox'); if (!o) return null; s.setAttribute('data-vb0', o); }
      var v = o.split(/[\s,]+/).map(Number);
      return { x: v[0], y: v[1], w: v[2], h: v[3] };
    }
    function scale() { var b = base(); return b && vb ? b.w / vb.w : 1; }
    function clampVb(v, b) {
      if (!v || !b) return null;
      var w = SD.clamp(v.w, b.w / maxScale, b.w);
      if (w >= b.w - 0.5) return null;
      var h = w * b.h / b.w;
      return { x: SD.clamp(v.x, b.x, b.x + b.w - w), y: SD.clamp(v.y, b.y, b.y + b.h - h), w: w, h: h };
    }
    function apply() {
      var s = svg(), b = base();
      if (!s || !b) return;
      vb = clampVb(vb, b);
      var v = vb || b;
      s.setAttribute('viewBox', [v.x, v.y, v.w, v.h].map(function (n) { return +n.toFixed(2); }).join(' '));
      host.classList.toggle('pz-zoomed', !!vb);
      var sc = scale();
      var tools = opts.tools || host;
      var val = tools.querySelector('[data-pz-val]');
      if (val) val.textContent = Math.round(sc * 100) + '%';
      var bo = tools.querySelector('[data-pz="out"]'), bi = tools.querySelector('[data-pz="in"]');
      if (bo) bo.disabled = sc <= 1.001;
      if (bi) bi.disabled = sc >= maxScale - 0.001;
      if (opts.onChange) opts.onChange(sc);
    }
    function ctm() { var s = svg(); return s && s.getScreenCTM(); }
    function toSvg(cx, cy) {
      var s = svg(), m = ctm();
      if (!m) return { x: 0, y: 0 };
      var pt = s.createSVGPoint(); pt.x = cx; pt.y = cy;
      return pt.matrixTransform(m.inverse());
    }
    function zoomAt(f, cx, cy) {
      var b = base();
      if (!b) return;
      var v = vb || b;
      var p = cx == null ? { x: v.x + v.w / 2, y: v.y + v.h / 2 } : toSvg(cx, cy);
      var w = SD.clamp(v.w / f, b.w / maxScale, b.w);
      var k = w / v.w;
      vb = clampVb({ x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k, w: w }, b);
      apply();
    }
    function reset() { vb = null; apply(); }
    function startPinch() {
      var ids = Object.keys(ptrs);
      var a = ptrs[ids[0]], c = ptrs[ids[1]];
      var m = ctm(), b = base();
      if (!m || !b) return;
      var v0 = vb || b;
      var mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2;
      g = {
        type: 'pinch', ids: ids, d0: Math.max(10, Math.hypot(a.x - c.x, a.y - c.y)), v0: v0, p0: toSvg(mx, my),
        a0: m.a, d0y: m.d, ox: m.a * v0.x + m.e, oy: m.d * v0.y + m.f
      };
      host.classList.add('pz-panning');
    }
    function onDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest('button, a, input, select, textarea, .dg-tools')) return;
      if (!svg()) return;
      var ign = !!(opts.ignore && e.target.closest(opts.ignore));
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, ign: ign };
      var n = Object.keys(ptrs).length;
      if (n === 2) { startPinch(); return; }
      if (n === 1 && !ign) {
        var m = ctm();
        g = { type: 'one', id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: Date.now(), v0: vb, upp: m ? 1 / m.a : 1, moved: false, touch: e.pointerType !== 'mouse' };
        if (vb && e.pointerType === 'mouse') e.preventDefault();
      }
    }
    function onMove(e) {
      var p = ptrs[e.pointerId];
      if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      if (g && g.type === 'pinch') {
        var a = ptrs[g.ids[0]], c = ptrs[g.ids[1]];
        if (!a || !c) return;
        var b = base();
        var f = Math.hypot(a.x - c.x, a.y - c.y) / g.d0;
        var w = SD.clamp(g.v0.w / f, b.w / maxScale, b.w);
        var k = g.v0.w / w;
        var mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2;
        vb = clampVb({ x: g.p0.x - (mx - g.ox) / (g.a0 * k), y: g.p0.y - (my - g.oy) / (g.d0y * k), w: w }, b);
        apply();
        e.preventDefault();
        return;
      }
      if (g && g.type === 'one' && g.id === e.pointerId) {
        var dx = e.clientX - g.x0, dy = e.clientY - g.y0;
        if (!g.moved && Math.abs(dx) + Math.abs(dy) > 6) g.moved = true;
        if (g.v0 && g.moved) {
          vb = clampVb({ x: g.v0.x - dx * g.upp, y: g.v0.y - dy * g.upp, w: g.v0.w }, base());
          apply();
          host.classList.add('pz-panning');
          e.preventDefault();
        }
      }
    }
    function onUp(e) {
      if (!ptrs[e.pointerId]) return;
      delete ptrs[e.pointerId];
      var left = Object.keys(ptrs).length;
      if (g && g.type === 'pinch') {
        if (!left) { g = null; host.classList.remove('pz-panning'); }
        else g = { type: 'none' };
        return;
      }
      if (g && g.type === 'one' && g.id === e.pointerId) {
        var dx = e.clientX - g.x0, dy = e.clientY - g.y0, dt = Date.now() - g.t0;
        if (e.type === 'pointerup' && g.touch) {
          lastTouch = Date.now();
          if (!g.moved) {
            if (Date.now() - lastTap < 320 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 30) { lastTap = 0; doubleTap(e.clientX, e.clientY); }
            else { lastTap = Date.now(); lastTapX = e.clientX; lastTapY = e.clientY; }
          } else if (!g.v0 && opts.onSwipe && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 900) {
            opts.onSwipe(dx < 0 ? 1 : -1);
          }
        }
        g = null;
        host.classList.remove('pz-panning');
      }
      if (!left) g = null;
    }
    function doubleTap(cx, cy) { if (scale() > 1.05) reset(); else zoomAt(2.5, cx, cy); }
    function onDbl(e) {
      if (Date.now() - lastTouch < 600) return;
      if (e.target.closest('button, .dg-tools') || (opts.ignore && e.target.closest(opts.ignore))) return;
      doubleTap(e.clientX, e.clientY);
    }
    function onWheel(e) {
      if (!(e.ctrlKey || e.metaKey || host.closest('.is-full'))) return;
      e.preventDefault();
      zoomAt(Math.exp(-SD.clamp(e.deltaY, -120, 120) / 300), e.clientX, e.clientY);
    }
    function onTools(e) {
      var b = e.target.closest('[data-pz]');
      if (!b) return;
      var a = b.dataset.pz;
      if (a === 'in') zoomAt(1.5);
      else if (a === 'out') zoomAt(1 / 1.5);
      else if (a === 'reset') reset();
      else if (a === 'full' && opts.onFull) opts.onFull();
    }
    function noGesture(e) { e.preventDefault(); }
    function onTouch(e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }

    host.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    host.addEventListener('dblclick', onDbl);
    host.addEventListener('wheel', onWheel, { passive: false });
    host.addEventListener('gesturestart', noGesture);
    host.addEventListener('touchstart', onTouch, { passive: false });
    host.addEventListener('touchmove', onTouch, { passive: false });
    var tools = opts.tools || host;
    tools.addEventListener('click', onTools);

    return {
      apply: apply,
      reset: reset,
      zoomAt: zoomAt,
      scale: scale,
      busy: function () { return !!(g && (g.type === 'pinch' || g.type === 'none')) || Object.keys(ptrs).length > 1; },
      destroy: function () {
        host.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        host.removeEventListener('dblclick', onDbl);
        host.removeEventListener('wheel', onWheel);
        host.removeEventListener('gesturestart', noGesture);
        host.removeEventListener('touchstart', onTouch);
        host.removeEventListener('touchmove', onTouch);
        tools.removeEventListener('click', onTools);
      }
    };
  };

  /* "Tela cheia" de um bloco: overlay fixo (sempre) + Fullscreen API e paisagem quando disponíveis.
     O botão Voltar do Android fecha o overlay. opts: { native, landscape, onChange(open) } */
  SD.fullscreen = function (el, opts) {
    opts = opts || {};
    var open = false;
    var native = false;
    function noop() {}
    function onKey(e) { if (e.key === 'Escape' && !document.fullscreenElement) close(); }
    function onFsChange() { if (native && !document.fullscreenElement && open) { native = false; close(); } }
    function onPop() { if (open) close(true); }
    function show() {
      if (open) return;
      open = true;
      el.classList.add('is-full');
      document.documentElement.classList.add('no-scroll');
      document.addEventListener('keydown', onKey);
      window.addEventListener('popstate', onPop);
      try { history.pushState({ sdFull: 1 }, ''); } catch (e) { /* file:// em alguns navegadores */ }
      if (opts.native && el.requestFullscreen && !document.fullscreenElement && window.matchMedia('(hover: none)').matches) {
        el.requestFullscreen({ navigationUI: 'hide' }).then(function () {
          native = true;
          if (opts.landscape && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(noop);
        }).catch(noop);
      }
      if (opts.onChange) opts.onChange(true);
    }
    function close(fromPop) {
      if (!open) return;
      open = false;
      el.classList.remove('is-full');
      document.documentElement.classList.remove('no-scroll');
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
      if (native && document.fullscreenElement) {
        native = false;
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* sem suporte */ }
        document.exitFullscreen().catch(noop);
      }
      if (!fromPop && history.state && history.state.sdFull) history.back();
      if (opts.onChange) opts.onChange(false);
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return {
      open: show,
      close: function () { close(false); },
      toggle: function () { if (open) close(false); else show(); },
      isOpen: function () { return open; },
      destroy: function () {
        if (open) close(true);
        document.removeEventListener('fullscreenchange', onFsChange);
      }
    };
  };
})();
