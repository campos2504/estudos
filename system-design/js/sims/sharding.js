/* Simulador: Sharding por range, hash, consistent hashing e diretório */
(function () {
  'use strict';
  var SD = window.SD;
  var NAMES = ['Ana', 'André', 'Amanda', 'Antônio', 'Alice', 'Arthur', 'Beatriz', 'Bruno', 'Bianca', 'Carla', 'Carlos', 'Camila', 'Caio', 'Daniel', 'Diego', 'Eduardo', 'Elisa',
    'Fernanda', 'Felipe', 'Gabriel', 'Gabriela', 'Gustavo', 'Helena', 'Igor', 'Isabela', 'João', 'Júlia', 'José', 'Juliana', 'Larissa', 'Lucas', 'Luana', 'Leonardo',
    'Marcos', 'Maria', 'Mariana', 'Mateus', 'Miguel', 'Marcela', 'Natália', 'Otávio', 'Paulo', 'Pedro', 'Patrícia', 'Rafael', 'Renata', 'Rodrigo', 'Sofia', 'Thiago', 'Vitória'];
  var COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)'];
  var STRATS = {
    rangeId: { name: 'Range por user_id', desc: 'Cada shard guarda uma faixa contígua de IDs. Simples e bom para varreduras, mas usuários novos (IDs maiores) vão todos para o último shard.' },
    rangeName: { name: 'Range pela inicial do nome', desc: 'Faixas de letras (A–C, D–F…). Mostra como a distribuição real dos dados é desigual: há muito mais nomes com algumas letras.' },
    hash: { name: 'Hash (user_id % N)', desc: 'Distribui uniformemente, mas ao mudar N quase todos os usuários mudam de shard.' },
    consistent: { name: 'Consistent hashing', desc: 'Anel com nós virtuais: distribuição equilibrada e, ao mudar N, só ~1/N dos usuários se movem.' },
    directory: { name: 'Diretório (lookup)', desc: 'Uma tabela diz onde cada usuário mora. Flexível: dá para mover usuários quentes manualmente. Custo: um serviço extra e consulta adicional.' }
  };

  window.SD_SIMS['sharding'] = {
    title: 'Sharding',
    ch: 'escalando',
    desc: 'Distribua usuários por range, hash, consistent hashing ou diretório; crie uma celebridade (hotspot) e faça resharding.',
    mount: function (root) {
      var st = { strat: 'hash', N: 4, users: [], nextId: 1, celeb: false, dir: {}, lastMove: null, assign: {} };
      function addUsers(n) {
        for (var i = 0; i < n; i++) {
          // nomes com viés: os primeiros da lista aparecem mais (distribuição realista)
          var idx = Math.min(NAMES.length - 1, Math.floor(Math.pow(Math.random(), 1.6) * NAMES.length));
          st.users.push({ id: st.nextId++, name: NAMES[idx], load: 1 });
        }
      }
      addUsers(240);
      var BASE_MAX = 240;

      function shardOf(u, N, strat) {
        if (strat === 'rangeId') { var size = Math.ceil(BASE_MAX / N); return Math.min(N - 1, Math.floor((u.id - 1) / size)); }
        if (strat === 'rangeName') {
          var c = u.name.normalize('NFD').charCodeAt(0) - 65;
          return Math.min(N - 1, Math.floor(SD.clamp(c, 0, 25) / (26 / N)));
        }
        if (strat === 'hash') return SD.hash32('u' + u.id) % N;
        if (strat === 'consistent') return ringOwner('u' + u.id, N);
        var d = st.dir[u.id];
        return d != null && d < N ? d : null;
      }
      var ringCache = {};
      function ring(N) {
        if (ringCache[N]) return ringCache[N];
        var pts = [];
        for (var s = 0; s < N; s++) for (var v = 0; v < 60; v++) pts.push({ pos: SD.hash32('shard' + s + '#' + v), s: s });
        pts.sort(function (a, b) { return a.pos - b.pos; });
        ringCache[N] = pts;
        return pts;
      }
      function ringOwner(key, N) {
        var pts = ring(N), h = SD.hash32(key);
        for (var i = 0; i < pts.length; i++) if (pts[i].pos >= h) return pts[i].s;
        return pts[0].s;
      }
      function loadsOf(assign, N) {
        var shards = [];
        for (var i = 0; i < N; i++) shards.push({ users: [], load: 0 });
        st.users.forEach(function (u) { var s = assign[u.id]; if (s != null) { shards[s].users.push(u); shards[s].load += u.load; } });
        return shards;
      }
      function computeAssign() {
        var a = {};
        if (st.strat === 'directory') {
          // usuários sem entrada (novos ou de shards removidos) vão para o shard mais leve
          var shards = [];
          for (var i = 0; i < st.N; i++) shards.push(0);
          st.users.forEach(function (u) { var d = st.dir[u.id]; if (d != null && d < st.N) { a[u.id] = d; shards[d] += u.load; } });
          st.users.forEach(function (u) {
            if (a[u.id] != null) return;
            var min = 0;
            for (var j = 1; j < st.N; j++) if (shards[j] < shards[min]) min = j;
            a[u.id] = min; st.dir[u.id] = min; shards[min] += u.load;
          });
        } else {
          st.users.forEach(function (u) { a[u.id] = shardOf(u, st.N, st.strat); });
        }
        return a;
      }
      function recompute(reason) {
        var prev = st.assign;
        st.assign = computeAssign();
        if (reason) {
          var moved = 0, total = 0;
          st.users.forEach(function (u) { if (prev[u.id] != null) { total++; if (prev[u.id] !== st.assign[u.id]) moved++; } });
          st.lastMove = { reason: reason, moved: moved, total: total };
        }
        render();
      }

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Estratégia</h4><select id="sh-strat" style="width:100%">' +
        Object.keys(STRATS).map(function (k) { return '<option value="' + k + '"' + (k === st.strat ? ' selected' : '') + '>' + STRATS[k].name + '</option>'; }).join('') + '</select><p class="small muted mt" id="sh-desc"></p></div>' +
        '<div class="card flat"><h4>Shards: <span class="mono" id="sh-nv">4</span></h4><input type="range" id="sh-n" min="2" max="8" value="4"><p class="small muted">Mudar N = resharding. Veja quantos usuários precisam migrar.</p></div>' +
        '<div class="card flat"><h4>Carga</h4><label class="check"><input type="checkbox" id="sh-celeb"> Celebridade (carga ×120)</label>' +
        '<button class="btn sm mt" id="sh-add">+60 usuários novos</button>' +
        '<div id="sh-dirbox" class="mt"></div><button class="btn ghost sm mt" id="sh-reset">Reiniciar</button></div>' +
        '</div><div class="sim-stage"><div id="sh-kpis"></div><div id="sh-move"></div><div class="grid c4" id="sh-shards"></div>' +
        '<div class="callout accent small mt"><b>Experimente:</b> ative a celebridade: com hash ou range, o shard dela vira um <b>hotspot</b>. Só o diretório permite isolá-la num shard próprio. Depois mude N e compare quantos usuários migram com hash % N vs. consistent hashing.</div></div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function render() {
        $('#sh-desc').textContent = STRATS[st.strat].desc;
        $('#sh-nv').textContent = st.N;
        var shards = loadsOf(st.assign, st.N);
        var totalLoad = shards.reduce(function (a, s) { return a + s.load; }, 0);
        var avg = totalLoad / st.N;
        var max = Math.max.apply(null, shards.map(function (s) { return s.load; }));
        var sd = Math.sqrt(shards.reduce(function (a, s) { return a + Math.pow(s.load - avg, 2); }, 0) / st.N);
        $('#sh-kpis').innerHTML = '<div class="kpis"><div class="kpi"><b>' + st.users.length + '</b><small>usuários</small></div><div class="kpi"><b>' + SD.fmt(avg, 1) + '</b><small>carga média por shard</small></div>' +
          '<div class="kpi ' + (max > avg * 1.5 ? 'bad' : 'ok') + '"><b>' + SD.fmt(max / (avg || 1), 2) + '×</b><small>shard mais carregado / média</small></div><div class="kpi"><b>' + SD.fmt(sd / (avg || 1) * 100, 0) + '%</b><small>desvio padrão relativo</small></div></div>';
        $('#sh-move').innerHTML = st.lastMove ? '<div class="callout small" style="margin-top:0"><b>' + SD.esc(st.lastMove.reason) + ':</b> ' + st.lastMove.moved + ' de ' + st.lastMove.total + ' usuários mudaram de shard (' + Math.round(st.lastMove.moved / Math.max(1, st.lastMove.total) * 100) + '%) — dados que precisariam ser migrados.</div>' : '';
        $('#sh-shards').innerHTML = shards.map(function (s, i) {
          var hot = s.load > avg * 1.5;
          var dots = s.users.slice(0, 160).map(function (u) {
            return u.load > 1 ? '<i title="' + SD.esc(u.name) + ' (celebridade, carga ×120)" style="display:inline-block;width:15px;height:15px;border-radius:2px;margin:1px;background:var(--warn);vertical-align:middle"></i>' : '<i title="#' + u.id + ' ' + SD.esc(u.name) + '" style="display:inline-block;width:7px;height:7px;border-radius:2px;margin:1px;background:' + COLORS[i % COLORS.length] + '"></i>';
          }).join('');
          var letters = '';
          if (st.strat === 'rangeName') {
            var per = 26 / st.N;
            var a = Math.ceil(i * per), b = Math.ceil((i + 1) * per) - 1;
            letters = String.fromCharCode(65 + a) + '–' + String.fromCharCode(65 + Math.min(25, b));
          } else if (st.strat === 'rangeId') {
            var size = Math.ceil(BASE_MAX / st.N);
            letters = 'IDs ' + (i * size + 1) + '–' + (i === st.N - 1 ? '∞' : (i + 1) * size);
          }
          return '<div class="card" style="border-color:' + (hot ? 'color-mix(in srgb, var(--bad) 55%, var(--border))' : 'var(--border)') + ';padding:12px;background:var(--bg)"><div class="row between"><span class="mono small" style="color:var(--text)">shard ' + i + '</span>' + (hot ? '<span class="pill bad">hotspot</span>' : '') + '</div>' +
            (letters ? '<div class="small muted mono">' + letters + '</div>' : '') +
            '<div class="small text-2" style="margin:8px 0 6px">' + s.users.length + ' usuários · carga ' + s.load + '</div>' + SD.progressBar(s.load / (max || 1) * 100) +
            '<div class="mt" style="line-height:0">' + dots + (s.users.length > 160 ? '<span class="small muted"> +' + (s.users.length - 160) + '</span>' : '') + '</div></div>';
        }).join('');
        $('#sh-dirbox').innerHTML = st.strat === 'directory' ? '<div class="stack"><button class="btn sm" id="sh-rebal">Rebalancear (mover usuários)</button><button class="btn sm" id="sh-iso">Isolar celebridade num shard</button></div>' : '';
      }

      function celebUser() { return st.users[0]; }
      $('#sh-strat').addEventListener('change', function (e) {
        st.strat = e.target.value;
        if (st.strat === 'directory' && !Object.keys(st.dir).length) st.users.forEach(function (u) { st.dir[u.id] = SD.hash32('u' + u.id) % st.N; });
        st.lastMove = null;
        st.assign = computeAssign();
        render();
      });
      $('#sh-n').addEventListener('input', function (e) {
        var old = st.N;
        st.N = +e.target.value;
        recompute('Resharding ' + old + ' → ' + st.N + ' shards (' + STRATS[st.strat].name + ')');
      });
      $('#sh-celeb').addEventListener('change', function (e) {
        st.celeb = e.target.checked;
        var c = celebUser();
        c.load = st.celeb ? 120 : 1;
        c.name = st.celeb ? 'Celebridade' : NAMES[0];
        recompute();
      });
      $('#sh-add').addEventListener('click', function () { addUsers(60); recompute(); SD.toast('60 usuários novos com IDs ' + (st.nextId - 60) + '–' + (st.nextId - 1)); });
      $('#sh-reset').addEventListener('click', function () {
        st.users = []; st.nextId = 1; st.dir = {}; st.lastMove = null; st.celeb = false; $('#sh-celeb').checked = false;
        addUsers(240);
        if (st.strat === 'directory') st.users.forEach(function (u) { st.dir[u.id] = SD.hash32('u' + u.id) % st.N; });
        st.assign = computeAssign(); render();
      });
      $('#sh-dirbox').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var before = Object.assign({}, st.assign);
        if (b.id === 'sh-rebal') {
          // guloso: maiores cargas primeiro, sempre no shard mais leve
          var loads = []; for (var i = 0; i < st.N; i++) loads.push(0);
          st.users.slice().sort(function (a, c) { return c.load - a.load; }).forEach(function (u) {
            var min = 0;
            for (var j = 1; j < st.N; j++) if (loads[j] < loads[min]) min = j;
            st.dir[u.id] = min; loads[min] += u.load;
          });
        } else {
          var c = celebUser();
          var target = st.N - 1;
          st.users.forEach(function (u) { if (u !== c && st.dir[u.id] === target) st.dir[u.id] = SD.hash32('u' + u.id) % (st.N - 1); });
          st.dir[c.id] = target;
        }
        st.assign = computeAssign();
        var moved = st.users.filter(function (u) { return before[u.id] !== st.assign[u.id]; }).length;
        st.lastMove = { reason: b.id === 'sh-rebal' ? 'Rebalanceamento via diretório' : 'Celebridade isolada no shard ' + (st.N - 1), moved: moved, total: st.users.length };
        render();
      });
      st.assign = computeAssign();
      render();
      return null;
    }
  };
})();
