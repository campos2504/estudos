/* Simulador: Geohash & proximidade (com comparação por quadtree) */
(function () {
  'use strict';
  var SD = window.SD;
  var B32 = '0123456789bcdefghjkmnpqrstuvwxyz';
  /* Recorte de ~39 × 39 km de uma metrópole (coordenadas reais, para o geohash ser o verdadeiro) */
  var BOX = { latMin: -23.75, latMax: -23.40, lngMin: -46.85, lngMax: -46.47 };
  var KM_LAT = 110.57;
  var KM_LNG = 111.32 * Math.cos((BOX.latMin + BOX.latMax) / 2 * Math.PI / 180);
  var MAP_W_KM = (BOX.lngMax - BOX.lngMin) * KM_LNG;
  var MAP_H_KM = (BOX.latMax - BOX.latMin) * KM_LAT;
  var W = 640, H = 640;
  var RADII = [0.5, 1, 2, 5, 20];
  var CATS = ['Restaurante', 'Café', 'Farmácia', 'Padaria', 'Mercado', 'Academia', 'Livraria', 'Bar'];
  var CLUSTERS = [
    { lat: -23.548, lng: -46.636, s: 1.1, n: 260 },
    { lat: -23.563, lng: -46.655, s: 0.8, n: 210 },
    { lat: -23.566, lng: -46.690, s: 1.0, n: 150 },
    { lat: -23.600, lng: -46.665, s: 1.3, n: 120 },
    { lat: -23.500, lng: -46.625, s: 1.5, n: 90 },
    { lat: -23.540, lng: -46.575, s: 1.3, n: 100 },
    { lat: -23.650, lng: -46.710, s: 1.6, n: 90 },
    { lat: -23.525, lng: -46.705, s: 1.2, n: 80 }
  ];

  function encode(lat, lng, p) {
    var la = [-90, 90], ln = [-180, 180], bit = 0, ch = 0, even = true, out = '';
    while (out.length < p) {
      var r = even ? ln : la, v = even ? lng : lat, mid = (r[0] + r[1]) / 2;
      if (v >= mid) { ch = (ch << 1) | 1; r[0] = mid; } else { ch = ch << 1; r[1] = mid; }
      even = !even;
      if (++bit === 5) { out += B32[ch]; bit = 0; ch = 0; }
    }
    return out;
  }
  function bounds(hash) {
    var la = [-90, 90], ln = [-180, 180], even = true;
    for (var i = 0; i < hash.length; i++) {
      var c = B32.indexOf(hash[i]);
      for (var b = 4; b >= 0; b--) {
        var r = even ? ln : la, mid = (r[0] + r[1]) / 2;
        if ((c >> b) & 1) r[0] = mid; else r[1] = mid;
        even = !even;
      }
    }
    return { latMin: la[0], latMax: la[1], lngMin: ln[0], lngMax: ln[1] };
  }
  /* 3×3 ao redor da célula: linhas de cima para baixo, colunas da esquerda para a direita */
  function block(hash) {
    var b = bounds(hash), p = hash.length;
    var dLat = b.latMax - b.latMin, dLng = b.lngMax - b.lngMin;
    var cLat = (b.latMin + b.latMax) / 2, cLng = (b.lngMin + b.lngMax) / 2;
    var out = [];
    [1, 0, -1].forEach(function (dy) {
      [-1, 0, 1].forEach(function (dx) {
        out.push(encode(SD.clamp(cLat + dy * dLat, -89.999, 89.999), cLng + dx * dLng, p));
      });
    });
    return out;
  }
  function bits(hash) {
    var s = '';
    for (var i = 0; i < hash.length; i++) s += ('0000' + B32.indexOf(hash[i]).toString(2)).slice(-5);
    return s;
  }
  function recommended(r) { return r <= 0.5 ? 6 : r <= 2 ? 5 : 4; }

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6d2b79f5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function makeBusinesses() {
    var R = rng(20240616), list = [];
    function gauss() { return Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(2 * Math.PI * R()); }
    function add(lat, lng) {
      if (lat <= BOX.latMin || lat >= BOX.latMax || lng <= BOX.lngMin || lng >= BOX.lngMax) return;
      var id = list.length + 1;
      list.push({ id: id, lat: lat, lng: lng, cat: CATS[Math.floor(R() * CATS.length)], gh: encode(lat, lng, 8), x: (lng - BOX.lngMin) * KM_LNG, y: (lat - BOX.latMin) * KM_LAT });
    }
    CLUSTERS.forEach(function (c) {
      for (var i = 0; i < c.n; i++) add(c.lat + gauss() * c.s * 1.6 / KM_LAT, c.lng + gauss() * c.s * 1.6 / KM_LNG);
    });
    for (var i = 0; i < 230; i++) add(BOX.latMin + R() * (BOX.latMax - BOX.latMin), BOX.lngMin + R() * (BOX.lngMax - BOX.lngMin));
    return list;
  }

  /* Quadtree em coordenadas locais (km) */
  function buildQuad(items, x0, y0, x1, y1, K, depth) {
    var n = { x0: x0, y0: y0, x1: x1, y1: y1, items: items, kids: null, depth: depth };
    if (items.length > K && depth < 11) {
      var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      var q = [[], [], [], []];
      items.forEach(function (b) { q[(b.x >= mx ? 1 : 0) + (b.y >= my ? 2 : 0)].push(b); });
      n.kids = [buildQuad(q[0], x0, y0, mx, my, K, depth + 1), buildQuad(q[1], mx, y0, x1, my, K, depth + 1),
        buildQuad(q[2], x0, my, mx, y1, K, depth + 1), buildQuad(q[3], mx, my, x1, y1, K, depth + 1)];
      n.items = null;
    }
    return n;
  }
  function leavesOf(n, acc) {
    if (!n.kids) acc.push(n); else n.kids.forEach(function (k) { leavesOf(k, acc); });
    return acc;
  }
  function circleHits(n, cx, cy, r) {
    var nx = SD.clamp(cx, n.x0, n.x1), ny = SD.clamp(cy, n.y0, n.y1);
    return (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy) <= r * r;
  }

  function fmtKm(km) { return km >= 1 ? SD.fmt(km, km >= 100 ? 0 : 1) + ' km' : SD.fmt(km * 1000, 0) + ' m'; }

  window.SD_SIMS['geohash'] = {
    title: 'Geohash & Proximidade',
    ch: 'proximity',
    desc: 'Clique no mapa para buscar negócios próximos. Ajuste o raio e a precisão do geohash, veja a célula, as 8 vizinhas e quantos registros são consultados; compare com uma quadtree adaptativa.',
    mount: function (root) {
      var biz = makeBusinesses();
      var st = { lat: -23.5585, lng: -46.6450, radius: 1, prec: 5, auto: true, mode: 'geohash', K: 25 };
      var quad = null, quadK = null;
      var clipId = SD.uid('gh-clip');

      function toX(lng) { return (lng - BOX.lngMin) / (BOX.lngMax - BOX.lngMin) * W; }
      function toY(lat) { return (BOX.latMax - lat) / (BOX.latMax - BOX.latMin) * H; }
      function kmX(x) { return x / MAP_W_KM * W; }
      function kmY(y) { return H - y / MAP_H_KM * H; }
      function getQuad() {
        if (!quad || quadK !== st.K) { quad = buildQuad(biz, 0, 0, MAP_W_KM, MAP_H_KM, st.K, 0); quadK = st.K; }
        return quad;
      }

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Índice</h4><div class="tabs seg" id="gh-mode"><button data-m="geohash" class="active">Geohash</button><button data-m="quadtree">Quadtree</button></div>' +
        '<p class="small muted mt" id="gh-mode-info"></p></div>' +
        '<div class="card flat"><h4>Raio de busca (km)</h4><div class="tabs seg" id="gh-radius">' + RADII.map(function (r) { return '<button data-r="' + r + '">' + SD.fmt(r, 1) + '</button>'; }).join('') + '</div></div>' +
        '<div class="card flat" id="gh-prec-card"><h4>Precisão do geohash: <span class="mono" id="gh-prec-v"></span></h4>' +
        '<input type="range" id="gh-prec" min="1" max="8" step="1"><label class="check mt small"><input type="checkbox" id="gh-auto" checked> Escolher pela tabela raio → precisão</label>' +
        '<p class="small muted mt">0,5 km → 6 · 1–2 km → 5 · 5–20 km → 4</p></div>' +
        '<div class="card flat" id="gh-k-card" style="display:none"><h4>Máx. por folha (K): <span class="mono" id="gh-k-v"></span></h4>' +
        '<input type="range" id="gh-k" min="5" max="100" step="5"><p class="small muted mt">Um quadrante se divide em 4 quando passa de K negócios. Regiões densas ficam com folhas pequenas.</p></div>' +
        '<div class="card flat"><h4>Posições prontas</h4><div class="stack">' +
        '<button class="btn sm" data-pre="dense">Centro (denso)</button><button class="btn sm" data-pre="edge">Encostado na borda de uma célula</button><button class="btn sm" data-pre="sparse">Periferia (esparso)</button></div>' +
        '<p class="small muted mt">Ou clique em qualquer ponto do mapa.</p></div>' +
        '</div><div class="sim-stage">' +
        '<div class="kpis" id="gh-kpis"></div>' +
        '<div id="gh-svg"></div>' +
        '<div class="legend"><span><i style="background:var(--muted)"></i>negócio</span><span><i style="background:var(--s2)"></i>consultado (lido do índice)</span><span><i style="background:var(--accent)"></i>dentro do raio</span><span><i style="background:var(--bad)"></i>no raio, mas fora da consulta</span></div>' +
        '<div id="gh-msg"></div>' +
        '<div class="grid c2 mt"><div><h4>Célula + 8 vizinhas</h4><div id="gh-cells"></div></div><div><h4>Comparação</h4><div id="gh-cmp"></div></div></div>' +
        '<h4 class="mt">Mais próximos</h4><div class="table-wrap" id="gh-list"></div>' +
        '</div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function searchGeohash(p) {
        var code = encode(st.lat, st.lng, p);
        var cells = block(code);
        var set = {};
        cells.forEach(function (c) { set[c] = true; });
        var cand = biz.filter(function (b) { return set[b.gh.slice(0, p)]; });
        return { code: code, cells: cells, cand: cand };
      }
      function searchQuad() {
        var q = getQuad(), cx = (st.lng - BOX.lngMin) * KM_LNG, cy = (st.lat - BOX.latMin) * KM_LAT;
        var visited = 0, hit = [], cand = [], maxDepth = 0;
        (function walk(n) {
          visited++;
          if (!circleHits(n, cx, cy, st.radius)) return;
          if (!n.kids) { hit.push(n); maxDepth = Math.max(maxDepth, n.depth); cand.push.apply(cand, n.items); return; }
          n.kids.forEach(walk);
        })(q);
        return { visited: visited, hit: hit, cand: cand, maxDepth: maxDepth };
      }
      function distKm(b) {
        var dx = (b.lng - st.lng) * KM_LNG, dy = (b.lat - st.lat) * KM_LAT;
        return Math.sqrt(dx * dx + dy * dy);
      }

      function render() {
        if (st.auto) st.prec = recommended(st.radius);
        $('#gh-prec').value = st.prec;
        $('#gh-prec').disabled = st.auto;
        $('#gh-prec-v').textContent = st.prec;
        $('#gh-k').value = st.K;
        $('#gh-k-v').textContent = st.K;
        SD.$$('#gh-mode button', root).forEach(function (b) { b.classList.toggle('active', b.dataset.m === st.mode); });
        SD.$$('#gh-radius button', root).forEach(function (b) { b.classList.toggle('active', +b.dataset.r === st.radius); });
        $('#gh-prec-card').style.display = st.mode === 'geohash' ? '' : 'none';
        $('#gh-k-card').style.display = st.mode === 'quadtree' ? '' : 'none';
        $('#gh-mode-info').textContent = st.mode === 'geohash'
          ? 'Grade fixa: todas as células de uma precisão têm o mesmo tamanho. A busca lê a célula do usuário e as 8 vizinhas.'
          : 'Árvore em memória que se subdivide conforme a densidade. A busca desce só pelos quadrantes que tocam o círculo.';

        var inRadius = biz.filter(function (b) { return distKm(b) <= st.radius; });
        var gh = searchGeohash(st.prec);
        var qd = searchQuad();
        var cur = st.mode === 'geohash' ? gh.cand : qd.cand;
        var candSet = {};
        cur.forEach(function (b) { candSet[b.id] = true; });
        var found = inRadius.filter(function (b) { return candSet[b.id]; });
        var missed = inRadius.length - found.length;
        var cb = bounds(gh.code);
        var cellW = (cb.lngMax - cb.lngMin) * KM_LNG, cellH = (cb.latMax - cb.latMin) * KM_LAT;

        // KPIs
        var k = '';
        if (st.mode === 'geohash') {
          k += '<div class="kpi"><b>' + gh.code + '</b><small>geohash (precisão ' + st.prec + ')</small></div>' +
            '<div class="kpi"><b>' + fmtKm(cellW) + ' × ' + fmtKm(cellH) + '</b><small>tamanho da célula</small></div>';
        } else {
          var leaves = leavesOf(getQuad(), []);
          k += '<div class="kpi"><b>' + SD.fmt(leaves.length, 0) + '</b><small>folhas na árvore (K = ' + st.K + ')</small></div>' +
            '<div class="kpi"><b>' + qd.visited + '</b><small>nós visitados · ' + qd.hit.length + ' folhas lidas</small></div>';
        }
        k += '<div class="kpi"><b>' + SD.fmt(cur.length, 0) + '</b><small>consultados (' + SD.fmt(cur.length / biz.length * 100, 1) + '% de ' + SD.fmt(biz.length, 0) + ')</small></div>' +
          '<div class="kpi ok"><b>' + found.length + '</b><small>dentro de ' + SD.fmt(st.radius, 1) + ' km</small></div>' +
          '<div class="kpi ' + (missed ? 'bad' : '') + '"><b>' + missed + '</b><small>no raio, mas não consultados</small></div>';
        $('#gh-kpis').innerHTML = k;

        // SVG
        var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="max-width:640px;margin:0 auto;cursor:crosshair" id="gh-map" role="img" aria-label="Mapa com negócios e células de busca">';
        s += '<defs><clipPath id="' + clipId + '"><rect x="0" y="0" width="' + W + '" height="' + H + '"/></clipPath></defs>';
        s += '<rect x="0.5" y="0.5" width="' + (W - 1) + '" height="' + (H - 1) + '" rx="6" fill="var(--bg)" stroke="var(--border)"/>';
        s += '<g clip-path="url(#' + clipId + ')">';
        if (st.mode === 'geohash') {
          // grade da precisão atual (quando visível)
          var pxW = kmX(cellW), pxH = (cellH / MAP_H_KM) * H;
          if (pxW >= 14 && pxH >= 7) {
            var g0 = bounds(encode(BOX.latMin + 1e-9, BOX.lngMin + 1e-9, st.prec));
            var dLng = g0.lngMax - g0.lngMin, dLat = g0.latMax - g0.latMin;
            for (var gx = g0.lngMin; gx <= BOX.lngMax; gx += dLng) s += '<line x1="' + toX(gx).toFixed(1) + '" y1="0" x2="' + toX(gx).toFixed(1) + '" y2="' + H + '" stroke="var(--border)" stroke-width="0.6"/>';
            for (var gy = g0.latMin; gy <= BOX.latMax; gy += dLat) s += '<line x1="0" y1="' + toY(gy).toFixed(1) + '" x2="' + W + '" y2="' + toY(gy).toFixed(1) + '" stroke="var(--border)" stroke-width="0.6"/>';
          }
          gh.cells.forEach(function (c, i) {
            var b = bounds(c);
            var x = toX(b.lngMin), y = toY(b.latMax), w = toX(b.lngMax) - x, h = toY(b.latMin) - y;
            var center = i === 4;
            s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" style="fill:' +
              (center ? 'var(--accent-soft)' : 'color-mix(in srgb, var(--s2) 7%, transparent)') + ';stroke:' + (center ? 'var(--accent)' : 'var(--s2)') + '" stroke-width="' + (center ? 1.6 : 1) + '"' + (center ? '' : ' stroke-dasharray="4 3"') + '/>';
            if (w > 70 && h > 26) {
              var tx = SD.clamp(x + 6, 6, W - 60), ty = SD.clamp(y + 15, 15, H - 6);
              s += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" font-family="var(--mono)" font-size="11" fill="' + (center ? 'var(--accent)' : 'var(--text-2)') + '">' + c + '</text>';
            }
          });
        } else {
          var hitSet = {};
          qd.hit.forEach(function (n) { hitSet[n.x0 + ',' + n.y0 + ',' + n.depth] = true; });
          leavesOf(getQuad(), []).forEach(function (n) {
            var x = kmX(n.x0), y = kmY(n.y1), w = kmX(n.x1) - x, h = kmY(n.y0) - y;
            var hit = hitSet[n.x0 + ',' + n.y0 + ',' + n.depth];
            s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" style="fill:' +
              (hit ? 'color-mix(in srgb, var(--s2) 10%, transparent)' : 'none') + ';stroke:' + (hit ? 'var(--s2)' : 'var(--border-strong)') + '" stroke-width="' + (hit ? 1 : 0.6) + '"/>';
          });
        }
        // negócios
        var inR = {};
        inRadius.forEach(function (b) { inR[b.id] = true; });
        biz.forEach(function (b) {
          var col = 'var(--muted)', r = 1.7, op = 0.5;
          if (inR[b.id]) { col = candSet[b.id] ? 'var(--accent)' : 'var(--bad)'; r = 2.8; op = 1; }
          else if (candSet[b.id]) { col = 'var(--s2)'; r = 2; op = 0.9; }
          s += '<circle cx="' + toX(b.lng).toFixed(1) + '" cy="' + toY(b.lat).toFixed(1) + '" r="' + r + '" fill="' + col + '" opacity="' + op + '"/>';
        });
        // raio e posição
        var ux = toX(st.lng), uy = toY(st.lat);
        s += '<ellipse cx="' + ux.toFixed(1) + '" cy="' + uy.toFixed(1) + '" rx="' + kmX(st.radius).toFixed(1) + '" ry="' + (st.radius / MAP_H_KM * H).toFixed(1) + '" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="5 4"/>';
        s += '<circle cx="' + ux.toFixed(1) + '" cy="' + uy.toFixed(1) + '" r="9" fill="none" stroke="var(--text)" stroke-width="1"/>' +
          '<circle cx="' + ux.toFixed(1) + '" cy="' + uy.toFixed(1) + '" r="4" fill="var(--text)" stroke="var(--bg)" stroke-width="2"/>';
        s += '</g>';
        // escala
        s += '<g font-family="var(--mono)" font-size="10.5" fill="var(--muted)"><rect x="14" y="' + (H - 34) + '" width="' + (kmX(5) + 12).toFixed(1) + '" height="22" rx="4" fill="var(--surface)" opacity="0.85"/>' +
          '<line x1="20" y1="' + (H - 18) + '" x2="' + (20 + kmX(5)).toFixed(1) + '" y2="' + (H - 18) + '" stroke="var(--text-2)" stroke-width="1.5"/>' +
          '<text x="20" y="' + (H - 22) + '">5 km</text></g>';
        s += '</svg>';
        $('#gh-svg').innerHTML = s;

        // mensagens
        var msg = '';
        if (st.mode === 'geohash' && st.prec <= 3) {
          msg = '<div class="callout warn"><b>Precisão ' + st.prec + ':</b> a célula tem ' + fmtKm(cellW) + ' de largura — maior que o mapa inteiro. A consulta lê praticamente todos os negócios para achar ' + found.length + '.</div>';
        } else if (missed) {
          msg = '<div class="callout bad"><b>Cobertura insuficiente:</b> o bloco 3×3 de células de ' + fmtKm(cellW) + ' não cobre um círculo de ' + SD.fmt(st.radius, 1) + ' km; ' + missed + ' negócio(s) no raio ficaram de fora. ' +
            (st.mode === 'geohash' ? 'Diminua a precisão (células maiores).' : '') + '</div>';
        } else if (st.mode === 'geohash' && cur.length > Math.max(40, found.length * 6)) {
          msg = '<div class="callout warn"><b>Células grandes para este raio:</b> foram lidos ' + cur.length + ' registros para aproveitar ' + found.length + '. Uma precisão maior reduziria o trabalho.</div>';
        }
        if (st.mode === 'geohash' && found.length) {
          var near = found.slice().sort(function (a, b) { return distKm(a) - distKm(b); })[0];
          var nc = near.gh.slice(0, st.prec);
          if (nc !== gh.code) {
            var cp = 0;
            while (cp < nc.length && nc[cp] === gh.code[cp]) cp++;
            msg += '<div class="callout accent"><b>Problema de borda:</b> o negócio mais próximo (' + fmtKm(distKm(near)) + ') está na célula vizinha <span class="mono">' + nc + '</span>, que compartilha só ' + cp + ' caractere(s) de prefixo com <span class="mono">' + gh.code + '</span>. Buscar apenas a própria célula o perderia.</div>';
          }
        }
        if (st.mode === 'quadtree') {
          msg += '<div class="callout accent">Repare nas folhas: no centro denso elas ficam pequenas e, na periferia, enormes. Com K = ' + st.K + ' a árvore tem ' + leavesOf(getQuad(), []).length + ' folhas; a busca leu ' + qd.hit.length + ' delas.</div>';
        }
        $('#gh-msg').innerHTML = msg;

        // 3×3
        var bitsStr = bits(gh.code);
        var t = '<table style="table-layout:fixed;text-align:center">';
        for (var row = 0; row < 3; row++) {
          t += '<tr>';
          for (var col = 0; col < 3; col++) {
            var c = gh.cells[row * 3 + col], cpre = 0;
            while (cpre < c.length && c[cpre] === gh.code[cpre]) cpre++;
            var isC = row === 1 && col === 1;
            t += '<td class="mono" style="padding:8px 4px;' + (isC ? 'background:var(--accent-soft);color:var(--accent)' : '') + '">' +
              (isC ? c : '<span class="muted">' + c.slice(0, cpre) + '</span><b>' + c.slice(cpre) + '</b>') + '</td>';
          }
          t += '</tr>';
        }
        t += '</table><p class="small muted">Em destaque, a parte do código que difere da célula central. Bits de <span class="mono">' + gh.code + '</span> (longitude e latitude intercaladas):</p>' +
          '<p class="mono small" style="word-break:break-all;line-height:1.8">' + bitsStr.split('').map(function (b, i) {
            return '<span style="color:' + (i % 2 ? 'var(--s2)' : 'var(--s1)') + '">' + b + '</span>' + ((i + 1) % 5 === 0 ? ' ' : '');
          }).join('') + '</p><div class="legend" style="margin-top:0"><span><i style="background:var(--s1)"></i>bit de longitude</span><span><i style="background:var(--s2)"></i>bit de latitude</span></div>';
        $('#gh-cells').innerHTML = st.mode === 'geohash' ? t : '<p class="small muted">Disponível no modo Geohash. Na quadtree não há código fixo: a célula depende da densidade local.</p>';

        // comparação
        var ghFound = inRadius.filter(function (b) { return gh.cand.some(function (c) { return c.id === b.id; }); }).length;
        var qdSet = {};
        qd.cand.forEach(function (b) { qdSet[b.id] = true; });
        var qdFound = inRadius.filter(function (b) { return qdSet[b.id]; }).length;
        function eff(f, c) { return c ? SD.fmt(f / c * 100, 0) + '%' : '—'; }
        $('#gh-cmp').innerHTML = '<div class="table-wrap" style="margin-top:0"><table><tr><th>Índice</th><th>Consultados</th><th>No raio</th><th>Aprov.</th></tr>' +
          '<tr' + (st.mode === 'geohash' ? ' style="background:var(--accent-soft)"' : '') + '><td>Geohash p=' + st.prec + '</td><td class="mono">' + gh.cand.length + '</td><td class="mono">' + ghFound + ' / ' + inRadius.length + '</td><td class="mono">' + eff(ghFound, gh.cand.length) + '</td></tr>' +
          '<tr' + (st.mode === 'quadtree' ? ' style="background:var(--accent-soft)"' : '') + '><td>Quadtree K=' + st.K + '</td><td class="mono">' + qd.cand.length + '</td><td class="mono">' + qdFound + ' / ' + inRadius.length + '</td><td class="mono">' + eff(qdFound, qd.cand.length) + '</td></tr>' +
          '<tr><td>Varredura total</td><td class="mono">' + biz.length + '</td><td class="mono">' + inRadius.length + ' / ' + inRadius.length + '</td><td class="mono">' + eff(inRadius.length, biz.length) + '</td></tr></table></div>' +
          '<p class="small muted">Aproveitamento = negócios no raio ÷ registros lidos. Depois da leitura, a distância exata é calculada e filtrada.</p>';

        // lista
        var top = found.slice().sort(function (a, b) { return distKm(a) - distKm(b); }).slice(0, 6);
        $('#gh-list').innerHTML = top.length ? '<table><tr><th>Negócio</th><th>Categoria</th><th>Distância</th><th>Geohash (8)</th></tr>' + top.map(function (b) {
          return '<tr><td class="mono">#' + b.id + '</td><td>' + b.cat + '</td><td class="mono">' + fmtKm(distKm(b)) + '</td><td class="mono">' + b.gh + '</td></tr>';
        }).join('') + '</table>' : '<p class="small muted" style="padding:10px 14px;margin:0">Nenhum negócio encontrado. Aumente o raio.</p>';
      }

      root.addEventListener('click', function (e) {
        var mb = e.target.closest('#gh-mode button');
        if (mb) { st.mode = mb.dataset.m; render(); return; }
        var rb = e.target.closest('#gh-radius button');
        if (rb) { st.radius = +rb.dataset.r; render(); return; }
        var pre = e.target.closest('[data-pre]');
        if (pre) {
          if (pre.dataset.pre === 'dense') { st.lat = -23.5585; st.lng = -46.6450; }
          else if (pre.dataset.pre === 'sparse') { st.lat = -23.7050; st.lng = -46.5200; }
          else {
            var p = st.auto ? recommended(st.radius) : SD.clamp(st.prec, 3, 8);
            var best = null;
            biz.forEach(function (b) {
              var bb = bounds(b.gh.slice(0, p));
              var dEdge = (b.lng - bb.lngMin) * KM_LNG;
              if (dEdge > 0.08) return;
              var lng = bb.lngMin - 0.04 / KM_LNG;
              if (lng <= BOX.lngMin) return;
              var code = encode(b.lat, lng, p);
              var cp = 0;
              while (cp < p && code[cp] === b.gh[cp]) cp++;
              var score = cp * 10 + dEdge;
              if (!best || score < best.score) best = { score: score, lat: b.lat, lng: lng };
            });
            if (best) { st.lat = best.lat; st.lng = best.lng; }
          }
          render();
          return;
        }
        var svg = e.target.closest('#gh-map');
        if (svg) {
          var r = svg.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
          st.lng = BOX.lngMin + SD.clamp(x, 1, W - 1) / W * (BOX.lngMax - BOX.lngMin);
          st.lat = BOX.latMax - SD.clamp(y, 1, H - 1) / H * (BOX.latMax - BOX.latMin);
          render();
        }
      });
      $('#gh-prec').addEventListener('input', function (e) { st.prec = +e.target.value; render(); });
      $('#gh-auto').addEventListener('change', function (e) { st.auto = e.target.checked; render(); });
      $('#gh-k').addEventListener('input', function (e) { st.K = +e.target.value; render(); });
      render();
      return null;
    }
  };
})();
