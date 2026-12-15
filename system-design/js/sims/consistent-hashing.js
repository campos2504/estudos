/* Simulador: Consistent Hashing x hash módulo N */
(function () {
  'use strict';
  var SD = window.SD;
  var COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)', 'var(--s9)', 'var(--s10)', 'var(--s11)', 'var(--s12)'];
  var MAX = 4294967296;

  window.SD_SIMS['consistent-hashing'] = {
    title: 'Consistent Hashing',
    ch: 'consistent-hashing',
    desc: 'Anel de hash com servidores, nós virtuais e chaves. Compare quantas chaves mudam de lugar com o hash módulo N.',
    mount: function (root) {
      var st = {
        servers: [],
        nextId: 0,
        vnodes: 1,
        keys: [],
        moved: {},
        last: null,
        showMod: false
      };
      function addServerRaw() {
        var id = st.nextId++;
        st.servers.push({ name: 'S' + id, color: COLORS[id % COLORS.length] });
      }
      for (var i = 0; i < 4; i++) addServerRaw();
      for (var k = 1; k <= 36; k++) st.keys.push('user:' + (k * 37 + 11));

      function ring() {
        var pts = [];
        st.servers.forEach(function (s) {
          for (var v = 0; v < st.vnodes; v++) {
            pts.push({ pos: SD.hash32(st.vnodes === 1 ? s.name : s.name + '#vn' + v), server: s });
          }
        });
        pts.sort(function (a, b) { return a.pos - b.pos; });
        return pts;
      }
      function ownerRing(pts, key) {
        if (!pts.length) return null;
        var h = SD.hash32(key);
        var lo = 0, hi = pts.length;
        while (lo < hi) { var mid = (lo + hi) >> 1; if (pts[mid].pos < h) lo = mid + 1; else hi = mid; }
        return pts[lo === pts.length ? 0 : lo].server.name;
      }
      function ownerMod(servers, key) {
        if (!servers.length) return null;
        return servers[SD.hash32(key) % servers.length].name;
      }
      function snapshot() {
        var pts = ring();
        var r = {}, m = {};
        st.keys.forEach(function (key) { r[key] = ownerRing(pts, key); m[key] = ownerMod(st.servers, key); });
        return { ring: r, mod: m };
      }
      function change(desc, fn) {
        var before = snapshot();
        fn();
        var after = snapshot();
        var movedRing = 0, movedMod = 0;
        st.moved = {};
        st.keys.forEach(function (key) {
          if (before.ring[key] !== after.ring[key]) { movedRing++; st.moved[key] = true; }
          if (before.mod[key] !== after.mod[key]) movedMod++;
        });
        st.last = { desc: desc, ring: movedRing, mod: movedMod, total: st.keys.length, n: st.servers.length };
        render();
      }

      root.innerHTML =
        '<div class="sim-layout">' +
        '<div class="sim-controls">' +
        '<div class="card flat"><h4>Servidores</h4><div id="ch-servers"></div>' +
        '<div class="row mt"><button class="btn sm" id="ch-add">Adicionar servidor</button></div></div>' +
        '<div class="card flat"><h4>Nós virtuais por servidor: <span id="ch-vn-val" class="mono">1</span></h4>' +
        '<input type="range" id="ch-vn" min="1" max="100" value="1"><p class="small muted">Aumente e veja a distribuição ficar equilibrada.</p></div>' +
        '<div class="card flat"><h4>Chaves</h4><div class="row"><input type="text" id="ch-key" placeholder="ex.: user:42" style="flex:1;min-width:0">' +
        '<button class="btn sm" id="ch-addkey" style="height:34px">Adicionar</button></div>' +
        '<div class="row mt"><button class="btn sm" id="ch-rand">+20 aleatórias</button><button class="btn sm ghost" id="ch-clear">Limpar</button></div>' +
        '<label class="check mt small"><input type="checkbox" id="ch-mod"> Colorir pelo hash módulo N</label></div>' +
        '</div>' +
        '<div class="sim-stage"><div id="ch-result"></div><div id="ch-svg"></div><div class="legend" id="ch-legend"></div>' +
        '<h4 class="mt">Distribuição de chaves</h4><div class="grid c2"><div><p class="small text-2">Anel (consistent hashing)</p><div class="bars" id="ch-bars"></div></div>' +
        '<div><p class="small text-2">Hash módulo N</p><div class="bars" id="ch-bars-mod"></div></div></div>' +
        '<details class="qa mt"><summary>Tabela de chaves</summary><div class="table-wrap" id="ch-table"></div></details>' +
        '</div></div>';

      var $ = function (s) { return root.querySelector(s); };

      function render() {
        var pts = ring();
        // servidores
        $('#ch-servers').innerHTML = st.servers.map(function (s) {
          return '<div class="row between" style="padding:2px 0"><span class="mono"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + s.color + ';margin-right:10px"></i>' + s.name + '</span>' +
            '<button class="btn sm ghost" data-rm="' + s.name + '" ' + (st.servers.length <= 1 ? 'disabled' : '') + '>remover</button></div>';
        }).join('');
        // resultado
        var res = '';
        if (st.last) {
          var ideal = st.last.total / Math.max(1, st.last.n);
          var pr = st.last.total ? Math.round(st.last.ring / st.last.total * 100) : 0;
          var pm = st.last.total ? Math.round(st.last.mod / st.last.total * 100) : 0;
          res = '<p class="small text-2" style="margin:0 0 8px"><span class="eyebrow">Última mudança</span> &nbsp;' + SD.esc(st.last.desc) + '</p><div class="kpis">' +
            '<div class="kpi ok"><b>' + st.last.ring + '/' + st.last.total + '</b><small>chaves movidas no anel (' + pr + '%)</small></div>' +
            '<div class="kpi bad"><b>' + st.last.mod + '/' + st.last.total + '</b><small>movidas com hash % N (' + pm + '%)</small></div>' +
            '<div class="kpi"><b>~' + SD.fmt(ideal, 1) + '</b><small>ideal teórico (k/n)</small></div></div>' +
            '<p class="small muted">As chaves que mudaram de servidor no anel aparecem com contorno.</p>';
        } else {
          res = '<div class="callout accent" style="margin-top:0">Adicione ou remova um servidor para comparar quantas chaves se movem no anel e no hash módulo N.</div>';
        }
        $('#ch-result').innerHTML = res;

        // SVG do anel
        var W = 560, H = 560, cx = 280, cy = 280, R = 210;
        var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
        svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="var(--border)" stroke-width="8"/>';
        // arcos de posse
        for (var i = 0; i < pts.length; i++) {
          var prev = pts[(i - 1 + pts.length) % pts.length].pos;
          var cur = pts[i].pos;
          var a0 = prev / MAX * Math.PI * 2 - Math.PI / 2;
          var a1 = cur / MAX * Math.PI * 2 - Math.PI / 2;
          if (pts.length === 1) { a0 = a1 - Math.PI * 2 + 0.0001; }
          if (a1 < a0) a1 += Math.PI * 2;
          var large = a1 - a0 > Math.PI ? 1 : 0;
          svg += '<path d="M' + (cx + R * Math.cos(a0)).toFixed(1) + ',' + (cy + R * Math.sin(a0)).toFixed(1) + ' A' + R + ',' + R + ' 0 ' + large + ' 1 ' + (cx + R * Math.cos(a1)).toFixed(1) + ',' + (cy + R * Math.sin(a1)).toFixed(1) + '" fill="none" stroke="' + pts[i].server.color + '" stroke-width="8" opacity="0.45"/>';
        }
        // marcadores 0
        svg += '<text x="' + cx + '" y="' + (cy - R - 18) + '" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">0 / 2³²</text>';
        // vnodes
        var snapMod = {};
        st.keys.forEach(function (key) { snapMod[key] = ownerMod(st.servers, key); });
        var placedLabels = [];
        pts.forEach(function (p) {
          var a = p.pos / MAX * Math.PI * 2 - Math.PI / 2;
          var r = st.vnodes > 20 ? 3.5 : 6;
          svg += '<circle cx="' + (cx + R * Math.cos(a)).toFixed(1) + '" cy="' + (cy + R * Math.sin(a)).toFixed(1) + '" r="' + r + '" fill="' + p.server.color + '" stroke="var(--bg)" stroke-width="2"><title>' + p.server.name + ' (pos ' + p.pos + ')</title></circle>';
          if (st.vnodes === 1) {
            // Servidores muito próximos no anel: afasta o rótulo para não sobrepor.
            var lr = R + 26;
            var lx, ly;
            for (var tries = 0; tries < 6; tries++) {
              lx = cx + lr * Math.cos(a);
              ly = cy + lr * Math.sin(a);
              var clash = placedLabels.some(function (q) { return Math.abs(q.x - lx) < 30 && Math.abs(q.y - ly) < 16; });
              if (!clash) break;
              lr += 18;
            }
            placedLabels.push({ x: lx, y: ly });
            svg += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="middle" font-weight="500" font-size="13" font-family="var(--mono)" fill="' + p.server.color + '">' + p.server.name + '</text>';
          }
        });
        // chaves
        var colorOf = {};
        st.servers.forEach(function (s) { colorOf[s.name] = s.color; });
        st.keys.forEach(function (key) {
          var h = SD.hash32(key);
          var a = h / MAX * Math.PI * 2 - Math.PI / 2;
          var owner = ownerRing(pts, key);
          var col = colorOf[st.showMod ? snapMod[key] : owner];
          var rr = R - 30;
          var x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
          var mv = st.moved[key];
          svg += '<g><rect x="' + (x - 5).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" width="10" height="10" rx="2" fill="' + col + '" transform="rotate(45 ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" ' +
            (mv ? 'stroke="var(--text)" stroke-width="2"' : 'stroke="var(--bg)" stroke-width="1"') + '/>' +
            '<title>' + SD.esc(key) + ' → anel: ' + owner + ' | mod N: ' + snapMod[key] + '</title></g>';
        });
        svg += '<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" fill="var(--text)" font-size="15" font-weight="600">' + st.servers.length + ' servidores · ' + pts.length + ' posições</text>';
        svg += '<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" fill="var(--muted)" font-size="12">' + st.keys.length + ' chaves (◆) · dono = próximo nó no sentido horário</text>';
        svg += '</svg>';
        $('#ch-svg').innerHTML = svg;
        $('#ch-legend').innerHTML = st.servers.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + s.name + '</span>'; }).join('') +
          '<span>◆ chave · ● posição do servidor (nó virtual) · arco = faixa do anel de cada servidor</span>';

        // barras
        function bars(fn) {
          var counts = {};
          st.servers.forEach(function (s) { counts[s.name] = 0; });
          st.keys.forEach(function (key) { counts[fn(key)]++; });
          var max = Math.max.apply(null, st.servers.map(function (s) { return counts[s.name]; }).concat([1]));
          return st.servers.map(function (s) {
            return '<div class="bar-row"><span>' + s.name + '</span><div class="bar"><span style="width:' + (counts[s.name] / max * 100) + '%;background:' + s.color + '"></span></div><span class="v">' + counts[s.name] + '</span></div>';
          }).join('');
        }
        $('#ch-bars').innerHTML = bars(function (key) { return ownerRing(pts, key); });
        $('#ch-bars-mod').innerHTML = bars(function (key) { return snapMod[key]; });

        // tabela
        $('#ch-table').innerHTML = '<table><tr><th>Chave</th><th>hash32</th><th>Anel</th><th>mod N</th></tr>' +
          st.keys.map(function (key) {
            return '<tr' + (st.moved[key] ? ' style="background:var(--accent-soft)"' : '') + '><td class="mono">' + SD.esc(key) + '</td><td class="mono">' + SD.hash32(key) + '</td><td>' + ownerRing(pts, key) + '</td><td>' + snapMod[key] + '</td></tr>';
          }).join('') + '</table>';
      }

      root.addEventListener('click', function (e) {
        var t = e.target.closest('button');
        if (!t) return;
        if (t.id === 'ch-add') {
          if (st.servers.length >= 12) { SD.toast('Máximo de 12 servidores'); return; }
          change('Servidor S' + st.nextId + ' adicionado (' + st.servers.length + ' → ' + (st.servers.length + 1) + ')', addServerRaw);
        } else if (t.dataset.rm) {
          var name = t.dataset.rm;
          change('Servidor ' + name + ' removido (' + st.servers.length + ' → ' + (st.servers.length - 1) + ')', function () {
            st.servers = st.servers.filter(function (s) { return s.name !== name; });
          });
        } else if (t.id === 'ch-addkey') {
          var v = $('#ch-key').value.trim();
          if (!v) return;
          if (st.keys.indexOf(v) < 0) st.keys.push(v);
          $('#ch-key').value = '';
          st.moved = {};
          render();
        } else if (t.id === 'ch-rand') {
          for (var i = 0; i < 20; i++) st.keys.push('chave-' + Math.random().toString(36).slice(2, 8));
          st.moved = {};
          render();
        } else if (t.id === 'ch-clear') {
          st.keys = []; st.moved = {}; st.last = null; render();
        }
      });
      $('#ch-key').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#ch-addkey').click(); });
      $('#ch-vn').addEventListener('input', function (e) {
        st.vnodes = +e.target.value;
        $('#ch-vn-val').textContent = st.vnodes;
        st.moved = {};
        render();
      });
      $('#ch-mod').addEventListener('change', function (e) { st.showMod = e.target.checked; render(); });
      render();
      return null;
    }
  };
})();
