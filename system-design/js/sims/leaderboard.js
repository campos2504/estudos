/* Simulador: Leaderboard com Redis sorted set (skip list) e sharding por faixa/hash */
(function () {
  'use strict';
  var SD = window.SD;
  var NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe', 'Gabi', 'Heitor', 'Iara', 'João', 'Kátia', 'Lucas', 'Marina', 'Nina', 'Otávio', 'Paula',
    'Rafael', 'Sofia', 'Tiago', 'Úrsula', 'Vítor', 'Wagner', 'Yara', 'Zeca', 'Alice', 'Bento', 'Cecília', 'Davi', 'Enzo', 'Flora', 'Gael', 'Helena',
    'Igor', 'Júlia', 'Leo', 'Maitê', 'Noah', 'Olívia', 'Pietro', 'Quésia'];
  var KEY = 'lb_2026_12';
  var MAXLVL = 4;
  var MODES = {
    single: { name: 'Sorted set único', desc: 'Um único sorted set guarda o mês inteiro. Cabe em um nó Redis até dezenas de milhões de jogadores.' },
    range: { name: 'Shards por faixa', desc: 'Cada faixa de pontuação é um sorted set. Top 10 vem do shard mais alto; rank = posição local + ZCARD dos shards acima.' },
    hash: { name: 'Shards por hash', desc: 'Jogadores distribuídos por hash do ID. Distribui bem, mas top 10 e rank exigem consultar todos os shards (scatter-gather).' }
  };

  window.SD_SIMS['leaderboard'] = {
    title: 'Leaderboard com sorted set',
    ch: 'leaderboard',
    desc: 'Jogadores marcando pontos ao vivo: veja ZINCRBY, ZREVRANGE e ZREVRANK percorrendo a skip list, o top 10, a posição com vizinhos e o sharding por faixa de pontuação.',
    mount: function (root) {
      var st = {
        mode: 'single', players: [], seq: 0, sel: null, auto: false, rate: 4, acc: 0, ops: 0, cmds: 0,
        shards: 4, width: 40, migrations: 0, last: null, lastQuery: null, flash: {}
      };
      function randLvl() { var l = 1; while (l < MAXLVL && Math.random() < 0.5) l++; return l; }
      function addPlayer(name, score) {
        st.players.push({ name: name, score: score, t: ++st.seq, lvl: randLvl(), skill: 0.3 + Math.random() });
      }
      function init() {
        st.players = []; st.seq = 0; st.ops = 0; st.cmds = 0; st.migrations = 0; st.last = null; st.lastQuery = null;
        var base = SD.shuffle(NAMES).slice(0, 24);
        base.forEach(function (n) { addPlayer(n, Math.floor(Math.pow(Math.random(), 1.4) * 150)); });
        // a ordem de chegada inicial segue a pontuação para os empates ficarem estáveis
        st.players.sort(function (a, b) { return b.score - a.score; }).forEach(function (p, i) { p.t = i + 1; });
        st.seq = st.players.length;
        st.sel = sorted()[Math.min(8, st.players.length - 1)].name;
      }
      function cmp(a, b) { return b.score - a.score || a.t - b.t; }
      function sorted() { return st.players.slice().sort(cmp); }
      function byName(n) { return st.players.filter(function (p) { return p.name === n; })[0]; }
      function rankOf(list, n) { for (var i = 0; i < list.length; i++) if (list[i].name === n) return i; return -1; }
      function shardOf(p) {
        if (st.mode === 'range') return Math.min(st.shards - 1, Math.floor(p.score / st.width));
        return SD.hash32('u:' + p.name) % st.shards;
      }
      function shardName(i) { return KEY + ':s' + i; }
      function shardRange(i) { return st.width * i + '–' + (i === st.shards - 1 ? '∞' : st.width * (i + 1) - 1); }
      function shardMembers(i) { return sorted().filter(function (p) { return shardOf(p) === i; }); }

      /* caminho de busca na skip list até o índice alvo (lista em ordem decrescente) */
      function searchPath(list, target) {
        var path = [];
        var pos = -1;
        for (var k = MAXLVL; k >= 1; k--) {
          var j = pos + 1;
          while (true) {
            while (j < list.length && list[j].lvl < k) j++;
            if (j < list.length && j < target) { pos = j; path.push({ i: j, k: k }); j = pos + 1; }
            else break;
          }
          path.push({ i: pos, k: k, down: true });
        }
        path.push({ i: target, k: 1 });
        return path;
      }
      function log2(n) { return Math.max(1, Math.ceil(Math.log(Math.max(2, n)) / Math.LN2)); }

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Modo</h4><div class="tabs seg" id="lb-mode">' +
        Object.keys(MODES).map(function (k) { return '<button data-m="' + k + '"' + (k === st.mode ? ' class="active"' : '') + '>' + { single: 'Único', range: 'Por faixa', hash: 'Por hash' }[k] + '</button>'; }).join('') +
        '</div><p class="small muted mt" id="lb-mdesc"></p><div id="lb-shardcfg"></div></div>' +
        '<div class="card flat"><h4>Partidas</h4><label class="field">Jogador selecionado<select id="lb-sel"></select></label>' +
        '<div class="row mt"><button class="btn primary" id="lb-win">+1 vitória</button><button class="btn" id="lb-win5">+5</button></div>' +
        '<div class="row mt"><button class="btn" id="lb-burst">Rajada ×20</button><button class="btn" id="lb-new">Novo jogador</button></div>' +
        '<label class="check mt"><input type="checkbox" id="lb-auto"> Partidas automáticas</label>' +
        '<label class="field mt"><span>Ritmo: <b class="num" id="lb-ratev">4</b> vitórias/s</span><input type="range" id="lb-rate" min="1" max="20" step="1" value="4"></label></div>' +
        '<div class="card flat"><h4>Consultas</h4><div class="stack"><button class="btn" id="lb-top">Top 10 · ZREVRANGE</button><button class="btn" id="lb-rank">Rank do selecionado · ZREVRANK</button><button class="btn" id="lb-nb">Vizinhos ±4</button></div>' +
        '<button class="btn ghost sm mt" id="lb-reset">Reiniciar</button></div>' +
        '</div><div class="sim-stage">' +
        '<div class="kpis" id="lb-kpis"></div>' +
        '<h4>Último comando</h4><div class="log" id="lb-cmd" style="max-height:150px"></div>' +
        '<h4 class="mt" id="lb-vizt"></h4><div id="lb-viz"></div>' +
        '<div class="grid c2 mt"><div><h4>Top 10 ao vivo</h4><div class="table-wrap" id="lb-top10"></div></div><div><h4 id="lb-nbt"></h4><div class="table-wrap" id="lb-nbs"></div></div></div>' +
        '<div class="log mt" id="lb-log"></div>' +
        '<div class="callout accent small mt" id="lb-tip"></div>' +
        '</div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function logLine(html, cls) {
        var el = $('#lb-log');
        var d = document.createElement('div');
        d.innerHTML = '<span class="' + (cls || '') + '">' + html + '</span>';
        el.insertBefore(d, el.firstChild);
        while (el.children.length > 40) el.removeChild(el.lastChild);
      }
      function q(s) { return '"' + SD.esc(s) + '"'; }
      function setLast(lines, cost, steps, path, target) {
        st.last = { lines: lines, cost: cost, steps: steps, path: path || null, target: target };
        st.cmds += lines.filter(function (l) { return l.cmd; }).length;
      }

      /* ---------- operações ---------- */
      function incr(name, by, quiet) {
        var p = byName(name);
        if (!p) return;
        var oldShard = st.mode !== 'single' ? shardOf(p) : null;
        p.score += by; p.t = ++st.seq;
        st.ops++;
        st.flash[name] = performance.now();
        var list = sorted();
        var r = rankOf(list, name);
        var lines = [];
        if (st.mode === 'single') {
          var path = searchPath(list, r);
          var steps = path.filter(function (x) { return !x.down; }).length + MAXLVL;
          lines.push({ cmd: 'ZINCRBY ' + KEY + ' ' + by + ' ' + q(name), res: '"' + p.score + '"' });
          setLast(lines, 'O(log n)', steps, path, r);
        } else {
          var ns = shardOf(p);
          if (st.mode === 'range' && ns !== oldShard) {
            st.migrations++;
            lines.push({ cmd: 'ZREM ' + shardName(oldShard) + ' ' + q(name), res: '(integer) 1' });
            lines.push({ cmd: 'ZADD ' + shardName(ns) + ' ' + p.score + ' ' + q(name), res: '(integer) 1', note: 'mudou de faixa: ' + shardRange(oldShard) + ' → ' + shardRange(ns) });
            if (!quiet) logLine(SD.esc(name) + ' subiu para a faixa ' + shardRange(ns) + ': migração entre shards (ZREM + ZADD).', 'warn-text');
          } else {
            lines.push({ cmd: 'ZINCRBY ' + shardName(ns) + ' ' + by + ' ' + q(name), res: '"' + p.score + '"' });
          }
          setLast(lines, 'O(log n) num shard', null, null, r);
        }
        if (!quiet) logLine('+' + by + ' para ' + SD.esc(name) + ' → ' + p.score + ' pts, ' + (r + 1) + 'º lugar');
      }
      function randomWinner() {
        var total = st.players.reduce(function (a, p) { return a + p.skill; }, 0);
        var x = Math.random() * total;
        for (var i = 0; i < st.players.length; i++) { x -= st.players[i].skill; if (x <= 0) return st.players[i]; }
        return st.players[st.players.length - 1];
      }
      function queryTop() {
        var list = sorted();
        var lines = [];
        var touched = [];
        if (st.mode === 'single') {
          lines.push({ cmd: 'ZREVRANGE ' + KEY + ' 0 9 WITHSCORES', res: Math.min(10, list.length) + ' membros' });
          setLast(lines, 'O(log n + 10)', log2(list.length) + 10, searchPath(list, 0), 0);
        } else if (st.mode === 'range') {
          var need = 10;
          for (var i = st.shards - 1; i >= 0 && need > 0; i--) {
            var m = shardMembers(i);
            var take = Math.min(need, m.length);
            lines.push({ cmd: 'ZREVRANGE ' + shardName(i) + ' 0 ' + (need - 1) + ' WITHSCORES', res: take + ' membros', note: 'faixa ' + shardRange(i) });
            touched.push(i);
            need -= take;
          }
          setLast(lines, touched.length === 1 ? 'O(log n + 10) · 1 shard' : 'O(log n + 10) · ' + touched.length + ' shards em sequência', null, null, 0);
        } else {
          for (var h = 0; h < st.shards; h++) { lines.push({ cmd: 'ZREVRANGE ' + shardName(h) + ' 0 9 WITHSCORES', res: Math.min(10, shardMembers(h).length) + ' membros' }); touched.push(h); }
          lines.push({ note: 'mescla ' + st.shards * 10 + ' candidatos e fica com os 10 maiores (scatter-gather)' });
          setLast(lines, st.shards + ' shards consultados', null, null, 0);
        }
        st.lastQuery = { type: 'top', shards: touched };
        logLine('Top 10 consultado: ' + lines.filter(function (l) { return l.cmd; }).length + ' comando(s).');
      }
      function queryRank(withNeighbors) {
        var list = sorted();
        var p = byName(st.sel);
        var r = rankOf(list, st.sel);
        var lines = [];
        var touched = [];
        if (st.mode === 'single') {
          lines.push({ cmd: 'ZREVRANK ' + KEY + ' ' + q(st.sel), res: '(integer) ' + r, note: 'índice 0 → ' + (r + 1) + 'º lugar' });
          if (withNeighbors) lines.push({ cmd: 'ZREVRANGE ' + KEY + ' ' + Math.max(0, r - 4) + ' ' + (r + 4) + ' WITHSCORES', res: (Math.min(list.length - 1, r + 4) - Math.max(0, r - 4) + 1) + ' membros' });
          setLast(lines, withNeighbors ? 'O(log n) + O(log n + 9)' : 'O(log n)', searchPath(list, r).filter(function (x) { return !x.down; }).length + MAXLVL, searchPath(list, r), r);
        } else if (st.mode === 'range') {
          var s = shardOf(p);
          var local = rankOf(shardMembers(s), st.sel);
          lines.push({ cmd: 'ZREVRANK ' + shardName(s) + ' ' + q(st.sel), res: '(integer) ' + local, note: 'posição dentro da faixa ' + shardRange(s) });
          touched.push(s);
          var sum = 0;
          for (var i = st.shards - 1; i > s; i--) {
            var c = shardMembers(i).length; sum += c; touched.push(i);
            lines.push({ cmd: 'ZCARD ' + shardName(i), res: '(integer) ' + c, note: 'faixa ' + shardRange(i) + ' inteira está acima' });
          }
          lines.push({ note: 'rank = ' + local + ' + ' + sum + ' = ' + (local + sum) + ' → ' + (local + sum + 1) + 'º lugar' });
          if (withNeighbors) lines.push({ cmd: 'ZREVRANGE ' + shardName(s) + ' ' + Math.max(0, local - 4) + ' ' + (local + 4), res: 'vizinhos', note: 'completa com a faixa vizinha se faltarem' });
          setLast(lines, (1 + st.shards - 1 - s) + ' comando(s) baratos', null, null, r);
        } else {
          var total = 0;
          for (var h = 0; h < st.shards; h++) {
            var above = shardMembers(h).filter(function (x) { return cmp(x, p) < 0; }).length;
            total += above; touched.push(h);
            lines.push({ cmd: 'ZCOUNT ' + shardName(h) + ' (' + p.score + ' +inf', res: '(integer) ' + above });
          }
          lines.push({ note: 'rank = soma das contagens = ' + total + ' → ' + (total + 1) + 'º lugar (empates exigem critério extra)' });
          if (withNeighbors) lines.push({ note: 'vizinhos: ZREVRANGEBYSCORE em todos os ' + st.shards + ' shards e mescla' });
          setLast(lines, st.shards + ' shards consultados', null, null, r);
        }
        st.lastQuery = { type: 'rank', shards: touched };
        logLine((withNeighbors ? 'Vizinhos de ' : 'Rank de ') + SD.esc(st.sel) + ': ' + (r + 1) + 'º lugar.');
      }

      /* ---------- renderização ---------- */
      function renderSkipList(list) {
        var n = list.length;
        var cw = 30, left = 96, top = 14, rowH = 32;
        var W = left + n * cw + 12, H = top + MAXLVL * rowH + 34;
        var L = st.last;
        var onPath = {};
        if (L && L.path) L.path.forEach(function (x) { if (x.i >= 0) onPath[x.i + ':' + x.k] = true; else onPath['h:' + x.k] = true; });
        var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="min-width:' + Math.min(W, 640) + 'px">';
        // caminho da busca: desce pelos níveis e anda para a direita pelos atalhos
        if (L && L.path) {
          var pts = [];
          var cx = function (i) { return i < 0 ? left - 22 : left + i * cw + (cw - 4) / 2; };
          var cy = function (k) { return top + (MAXLVL - k) * rowH + 10; };
          pts.push([cx(-1), cy(MAXLVL)]);
          L.path.forEach(function (x) { pts.push([cx(x.i), cy(x.k)]); if (x.down && x.k > 1) pts.push([cx(x.i), cy(x.k - 1)]); });
          s += '<polyline points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" opacity="0.35"/>';
        }
        for (var k = MAXLVL; k >= 1; k--) {
          var y = top + (MAXLVL - k) * rowH;
          s += '<text x="4" y="' + (y + 14) + '" fill="var(--muted)" font-size="10" font-family="var(--mono)">nível ' + k + '</text>';
          var hx = left - 22;
          s += '<rect x="' + (hx - 10) + '" y="' + y + '" width="20" height="20" rx="3" style="fill:var(--surface-2);stroke:' + (onPath['h:' + k] ? 'var(--accent)' : 'var(--border-strong)') + '"/>';
          var prevX = hx + 10;
          var prevOn = onPath['h:' + k];
          for (var i = 0; i < n; i++) {
            if (list[i].lvl < k) continue;
            var x = left + i * cw;
            var on = onPath[i + ':' + k];
            s += '<line x1="' + prevX + '" y1="' + (y + 10) + '" x2="' + x + '" y2="' + (y + 10) + '" stroke="' + (on && prevOn ? 'var(--accent)' : 'var(--border-strong)') + '" stroke-width="' + (on && prevOn ? 1.75 : 1) + '"/>';
            var isT = L && L.path && L.target === i;
            var isSel = list[i].name === st.sel;
            var stroke = isT ? 'var(--accent)' : on ? 'var(--accent)' : isSel ? 'var(--text-2)' : 'var(--c-data)';
            var fill = isT ? 'var(--accent-soft)' : 'color-mix(in srgb, var(--c-data) 8%, var(--surface))';
            s += '<rect x="' + x + '" y="' + y + '" width="' + (cw - 4) + '" height="20" rx="3" style="fill:' + fill + ';stroke:' + stroke + '" stroke-width="' + (on || isT ? 1.6 : 1) + '"><title>' + SD.esc(list[i].name) + ' · ' + list[i].score + ' pts · ' + (i + 1) + 'º</title></rect>';
            if (k === 1) s += '<text x="' + (x + (cw - 4) / 2) + '" y="' + (y + 14) + '" text-anchor="middle" fill="var(--text)" font-size="9.5" font-family="var(--mono)">' + list[i].score + '</text>';
            prevX = x + cw - 4; prevOn = on;
          }
        }
        var yb = top + MAXLVL * rowH + 6;
        for (var j = 0; j < n; j++) {
          var xx = left + j * cw + (cw - 4) / 2;
          var sel = list[j].name === st.sel;
          s += '<text x="' + xx + '" y="' + (yb + 8) + '" text-anchor="end" transform="rotate(-35 ' + xx + ' ' + (yb + 8) + ')" fill="' + (sel ? 'var(--accent)' : 'var(--muted)') + '" font-size="9" font-weight="' + (sel ? 600 : 400) + '">' + SD.esc(list[j].name.slice(0, 7)) + '</text>';
        }
        s += '</svg>';
        return '<div style="overflow-x:auto">' + s + '</div>' +
          '<div class="legend"><span><i style="background:var(--accent)"></i>caminho percorrido pela última operação</span><span><i style="background:var(--c-data)"></i>nó (pontuação); níveis altos são “atalhos” sorteados</span></div>';
      }
      function renderShards() {
        var touched = st.lastQuery ? st.lastQuery.shards : [];
        var counts = [];
        for (var i = 0; i < st.shards; i++) counts.push(shardMembers(i).length);
        var max = Math.max.apply(null, counts.concat([1]));
        var order = [];
        for (var k = st.shards - 1; k >= 0; k--) order.push(k);
        if (st.mode === 'hash') order.reverse();
        return '<div class="grid" style="grid-template-columns:repeat(auto-fit, minmax(150px, 1fr))">' + order.map(function (i) {
          var m = shardMembers(i);
          var hit = touched.indexOf(i) >= 0;
          var selIn = m.some(function (p) { return p.name === st.sel; });
          return '<div class="card" style="padding:12px;background:var(--bg);border-color:' + (hit ? 'var(--accent)' : 'var(--border)') + '">' +
            '<div class="row between"><span class="mono small" style="color:var(--text)">' + shardName(i).replace(KEY + ':', '') + '</span>' + (hit ? '<span class="pill accent">consultado</span>' : '') + '</div>' +
            '<div class="small muted mono">' + (st.mode === 'range' ? 'faixa ' + shardRange(i) : 'hash(id) % ' + st.shards + ' = ' + i) + ' · ZCARD ' + m.length + '</div>' +
            '<div style="margin:8px 0">' + SD.progressBar(m.length / max * 100) + '</div>' +
            '<div class="small mono" style="line-height:1.55">' + m.slice(0, 6).map(function (p) {
              return '<div class="row between" style="' + (p.name === st.sel ? 'color:var(--accent)' : 'color:var(--text-2)') + '"><span>' + SD.esc(p.name) + '</span><span>' + p.score + '</span></div>';
            }).join('') + (m.length > 6 ? '<div class="muted">+' + (m.length - 6) + (selIn && rankOf(m, st.sel) >= 6 ? ' (inclui ' + SD.esc(st.sel) + ')' : '') + '</div>' : '') + (m.length ? '' : '<div class="muted">vazio</div>') + '</div></div>';
        }).join('') + '</div>';
      }
      function rowsTable(list, from, to, hl) {
        var out = '<table><tr><th>#</th><th>Jogador</th><th style="text-align:right">Pontos</th></tr>';
        var now = performance.now();
        for (var i = from; i <= to && i < list.length; i++) {
          var p = list[i];
          var isSel = p.name === hl;
          var fresh = st.flash[p.name] && now - st.flash[p.name] < 700;
          out += '<tr style="' + (isSel ? 'background:var(--accent-soft)' : '') + '"><td class="num">' + (i + 1) + '</td><td' + (isSel ? ' style="color:var(--text);font-weight:600"' : '') + '>' + SD.esc(p.name) + '</td><td class="num" style="text-align:right;' + (fresh ? 'color:var(--accent)' : '') + '">' + p.score + '</td></tr>';
        }
        return out + '</table>';
      }
      function render() {
        var list = sorted();
        $('#lb-mdesc').textContent = MODES[st.mode].desc;
        SD.$$('#lb-mode button', root).forEach(function (b) { b.classList.toggle('active', b.dataset.m === st.mode); });
        var sel = $('#lb-sel');
        if (sel.options.length !== st.players.length) {
          sel.innerHTML = st.players.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (p) { return '<option>' + SD.esc(p.name) + '</option>'; }).join('');
        }
        sel.value = st.sel;
        var L = st.last;
        $('#lb-kpis').innerHTML = '<div class="kpi"><b>' + list.length + '</b><small>jogadores (ZCARD)</small></div>' +
          '<div class="kpi"><b>' + st.ops + '</b><small>vitórias registradas</small></div>' +
          '<div class="kpi"><b>' + st.cmds + '</b><small>comandos Redis executados</small></div>' +
          (st.mode === 'single'
            ? '<div class="kpi ok"><b>' + (L && L.steps ? L.steps : '—') + '</b><small>passos na skip list (log₂ n ≈ ' + log2(list.length) + ')</small></div>'
            : st.mode === 'range' ? '<div class="kpi warn"><b>' + st.migrations + '</b><small>migrações entre faixas</small></div>'
              : '<div class="kpi warn"><b>' + (st.lastQuery ? st.lastQuery.shards.length : '—') + '</b><small>shards tocados na última consulta</small></div>');
        $('#lb-cmd').innerHTML = L ? L.lines.map(function (l) {
          return '<div>' + (l.cmd ? '<span style="color:var(--accent)">&gt;</span> <span style="color:var(--text)">' + SD.esc(l.cmd) + '</span>' + (l.res ? '  <span class="muted">→ ' + SD.esc(l.res) + '</span>' : '') : '') +
            (l.note ? (l.cmd ? '  ' : '') + '<span class="muted">' + (l.cmd ? '# ' : '') + SD.esc(l.note) + '</span>' : '') + '</div>';
        }).join('') + '<div class="muted">complexidade: ' + SD.esc(L.cost) + '</div>' : '<div class="muted">Clique em “+1 vitória” ou numa consulta.</div>';
        if (st.mode === 'single') {
          $('#lb-vizt').textContent = 'Sorted set ' + KEY + ' · skip list (maior pontuação à esquerda)';
          $('#lb-viz').innerHTML = renderSkipList(list);
        } else {
          $('#lb-vizt').textContent = st.mode === 'range' ? 'Shards por faixa de pontuação (faixa mais alta primeiro)' : 'Shards por hash do jogador';
          $('#lb-viz').innerHTML = renderShards();
        }
        $('#lb-top10').innerHTML = rowsTable(list, 0, 9, st.sel);
        var r = rankOf(list, st.sel);
        $('#lb-nbt').textContent = 'Posição de ' + st.sel + ' · ' + (r + 1) + 'º de ' + list.length + ' (±4)';
        $('#lb-nbs').innerHTML = rowsTable(list, Math.max(0, r - 4), Math.min(list.length - 1, r + 4), st.sel);
        $('#lb-tip').innerHTML = st.mode === 'single'
          ? '<b>Repare:</b> cada operação desce pelos níveis da skip list e percorre poucos nós — cerca de log₂ n — em vez de varrer a lista inteira. ZREVRANK não precisa contar todos à frente: cada atalho guarda quantos nós ele pula.'
          : st.mode === 'range'
            ? '<b>Experimente:</b> ligue as partidas automáticas e observe as migrações quando alguém cruza a fronteira de uma faixa. Consulte o rank de alguém numa faixa baixa: são vários ZCARD, todos O(1). Se o shard mais alto ficar lotado, diminua a largura das faixas.'
            : '<b>Compare com o modo por faixa:</b> aqui toda consulta de top 10 ou de rank toca todos os shards. A distribuição fica equilibrada, mas a leitura fica mais cara.';
        $('#lb-shardcfg').innerHTML = st.mode === 'single' ? '' :
          '<label class="field mt">Shards: <span class="val">' + st.shards + '</span><input type="range" id="lb-ns" min="2" max="6" value="' + st.shards + '"></label>' +
          (st.mode === 'range' ? '<label class="field mt">Largura da faixa: <span class="val">' + st.width + ' pts</span><input type="range" id="lb-w" min="10" max="100" step="5" value="' + st.width + '"></label>' : '');
      }

      /* ---------- eventos ---------- */
      $('#lb-mode').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        st.mode = b.dataset.m; st.last = null; st.lastQuery = null;
        logLine('Modo: ' + MODES[st.mode].name + '.');
        render();
      });
      $('#lb-shardcfg').addEventListener('input', function (e) {
        if (e.target.id === 'lb-ns') st.shards = +e.target.value;
        if (e.target.id === 'lb-w') st.width = +e.target.value;
        st.lastQuery = null;
        render();
      });
      $('#lb-sel').addEventListener('change', function (e) { st.sel = e.target.value; render(); });
      $('#lb-win').addEventListener('click', function () { incr(st.sel, 1); render(); });
      $('#lb-win5').addEventListener('click', function () { incr(st.sel, 5); render(); });
      $('#lb-burst').addEventListener('click', function () {
        for (var i = 0; i < 20; i++) incr(randomWinner().name, 1, true);
        logLine('Rajada: 20 vitórias distribuídas entre os jogadores.');
        render();
      });
      $('#lb-new').addEventListener('click', function () {
        var free = NAMES.filter(function (n) { return !byName(n); });
        if (!free.length) { SD.toast('Limite de jogadores da simulação atingido'); return; }
        var n = free[0];
        addPlayer(n, 0);
        var list = sorted();
        var r = rankOf(list, n);
        var lines = [{ cmd: 'ZADD ' + (st.mode === 'single' ? KEY : shardName(shardOf(byName(n)))) + ' 0 ' + q(n), res: '(integer) 1', note: 'nível sorteado na skip list: ' + byName(n).lvl }];
        setLast(lines, 'O(log n)', st.mode === 'single' ? searchPath(list, r).filter(function (x) { return !x.down; }).length + MAXLVL : null, st.mode === 'single' ? searchPath(list, r) : null, r);
        st.sel = n;
        logLine('Novo jogador ' + SD.esc(n) + ' entrou com 0 pontos (' + (r + 1) + 'º).');
        render();
      });
      $('#lb-top').addEventListener('click', function () { queryTop(); render(); });
      $('#lb-rank').addEventListener('click', function () { queryRank(false); render(); });
      $('#lb-nb').addEventListener('click', function () { queryRank(true); render(); });
      $('#lb-auto').addEventListener('change', function (e) { st.auto = e.target.checked; st.acc = 0; });
      $('#lb-rate').addEventListener('input', function (e) { st.rate = +e.target.value; $('#lb-ratev').textContent = e.target.value; });
      $('#lb-reset').addEventListener('click', function () { init(); $('#lb-log').innerHTML = ''; render(); });
      $('#lb-viz').addEventListener('click', function (e) {
        var t = e.target.closest('rect');
        if (!t || !t.querySelector('title')) return;
        var name = t.querySelector('title').textContent.split(' · ')[0];
        if (byName(name)) { st.sel = name; render(); }
      });

      var lastT = performance.now();
      var timer = setInterval(function () {
        var now = performance.now();
        var dt = (now - lastT) / 1000;
        lastT = now;
        if (!st.auto) return;
        st.acc += dt * st.rate;
        var n = 0;
        while (st.acc >= 1) { st.acc -= 1; incr(randomWinner().name, 1, true); n++; }
        if (n) render();
      }, 120);

      init();
      render();
      return function () { clearInterval(timer); };
    }
  };
})();
