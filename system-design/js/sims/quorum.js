/* Simulador: Replicação e Quorum (N, W, R) + CAP */
(function () {
  'use strict';
  var SD = window.SD;

  window.SD_SIMS['quorum'] = {
    title: 'Replicação & Quorum',
    ch: 'kv-store',
    desc: 'Escolha N, W e R, derrube réplicas e faça escritas/leituras. Veja quando a leitura é consistente (W + R > N) e o dilema do CAP.',
    mount: function (root) {
      var st = {
        N: 3, W: 2, R: 2, nodes: [], version: 0, committed: 0, committedVal: 'v0',
        slow: true, ap: false, readRepair: false, pending: [], lastOp: null,
        stats: { reads: 0, stale: 0, failed: 0, writes: 0 }
      };
      function initNodes() {
        st.nodes = [];
        for (var i = 0; i < st.N; i++) st.nodes.push({ up: true, ver: st.committed, val: st.committedVal, hints: [] });
        st.pending = [];
      }
      initNodes();

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Configuração</h4>' +
        '<label class="field">N (réplicas): <span class="val" id="q-nv"></span><input type="range" id="q-n" min="1" max="7"></label>' +
        '<label class="field mt">W (confirmações de escrita): <span class="val" id="q-wv"></span><input type="range" id="q-w" min="1"></label>' +
        '<label class="field mt">R (respostas de leitura): <span class="val" id="q-rv"></span><input type="range" id="q-r" min="1"></label>' +
        '<div id="q-rule" class="mt"></div></div>' +
        '<div class="card flat"><h4>Opções</h4>' +
        '<label class="check"><input type="checkbox" id="q-slow" checked> Replicação assíncrona lenta (só W recebem na hora)</label>' +
        '<label class="check mt"><input type="checkbox" id="q-rr"> Read repair</label>' +
        '<label class="check mt"><input type="checkbox" id="q-ap"> Modo AP (sloppy quorum: aceita escrita mesmo sem W nós)</label></div>' +
        '<div class="card flat"><div class="stack"><button class="btn primary" id="q-write">Escrever novo valor</button><button class="btn" id="q-read">Ler</button>' +
        '<button class="btn" id="q-sync">Anti-entropia (sincronizar tudo)</button><button class="btn ghost" id="q-reset">Reiniciar</button></div>' +
        '<p class="small muted mt">Clique num nó para derrubá-lo ou religá-lo.</p></div>' +
        '</div><div class="sim-stage">' +
        '<div class="kpis"><div class="kpi"><b id="q-cv"></b><small>último valor confirmado</small></div><div class="kpi"><b id="q-reads">0</b><small>leituras</small></div><div class="kpi bad"><b id="q-stale">0</b><small>leituras desatualizadas</small></div><div class="kpi warn"><b id="q-failed">0</b><small>operações recusadas</small></div></div>' +
        '<div id="q-msg"></div><div id="q-svg"></div><div class="log mt" id="q-log"></div>' +
        '<div class="callout accent small mt"><b>CAP na prática:</b> derrube nós até sobrarem menos que W. No modo padrão (CP) a escrita é <b>recusada</b> — consistência acima da disponibilidade. Ligue o modo AP: a escrita é <b>aceita</b> (hinted handoff), mas leituras podem voltar desatualizadas.</div>' +
        '</div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function log(html, cls) {
        var el = $('#q-log');
        var d = document.createElement('div');
        d.innerHTML = '<span class="' + (cls || '') + '">' + html + '</span>';
        el.insertBefore(d, el.firstChild);
        while (el.children.length > 40) el.removeChild(el.lastChild);
      }
      function syncSliders() {
        $('#q-n').value = st.N; $('#q-nv').textContent = st.N;
        $('#q-w').max = st.N; $('#q-r').max = st.N;
        st.W = Math.min(st.W, st.N); st.R = Math.min(st.R, st.N);
        $('#q-w').value = st.W; $('#q-wv').textContent = st.W;
        $('#q-r').value = st.R; $('#q-rv').textContent = st.R;
        var strong = st.W + st.R > st.N;
        $('#q-rule').innerHTML = '<div class="callout ' + (strong ? 'ok' : 'warn') + ' small"><b>W + R = ' + (st.W + st.R) + (strong ? ' &gt; ' : ' ≤ ') + 'N = ' + st.N + '</b><br>' +
          (strong ? 'Todo conjunto de R réplicas lidas intersecta as W que confirmaram a escrita → leitura vê o valor mais recente.' : 'Os conjuntos podem não se sobrepor → leituras podem ser desatualizadas (consistência eventual).') +
          '<br>Escrita tolera ' + (st.N - st.W) + ' falha(s); leitura tolera ' + (st.N - st.R) + '.</div>';
      }
      function upIdx() { return st.nodes.map(function (n, i) { return n.up ? i : -1; }).filter(function (i) { return i >= 0; }); }
      function write() {
        var ups = upIdx();
        var val = 'v' + (st.version + 1);
        if (ups.length < st.W && !st.ap) {
          st.stats.failed++;
          st.lastOp = { type: 'write', ok: false, targets: ups, acks: [] };
          log('Escrita de ' + val + ' RECUSADA: só ' + ups.length + ' nó(s) ativos, W = ' + st.W + '. Sistema escolheu consistência (C) sobre disponibilidade (A).', 'bad-text');
          return render();
        }
        st.version++;
        var ver = st.version;
        st.stats.writes++;
        var order = SD.shuffle(ups);
        var sync = st.slow ? order.slice(0, Math.min(st.W, order.length)) : order;
        var later = st.slow ? order.slice(sync.length) : [];
        sync.forEach(function (i) { st.nodes[i].ver = ver; st.nodes[i].val = val; });
        later.forEach(function (i) { st.pending.push({ i: i, ver: ver, val: val, at: performance.now() + 6000 }); });
        var down = st.nodes.map(function (n, i) { return n.up ? -1 : i; }).filter(function (i) { return i >= 0; });
        if (ups.length < st.W) {
          // modo AP: hinted handoff — um nó ativo guarda a escrita dos ausentes
          if (ups.length) down.forEach(function (d) { st.nodes[ups[0]].hints.push({ i: d, ver: ver, val: val }); });
          log('Escrita de ' + val + ' ACEITA só com ' + ups.length + ' ack(s) (W = ' + st.W + '): modo AP, guardada como hint para os nós fora. Consistência não garantida.', 'warn-text');
        } else {
          log('Escrita de ' + val + ' confirmada por ' + sync.length + ' nó(s) [' + sync.map(function (i) { return 'n' + i; }).join(', ') + ']' + (later.length ? '; ' + later.length + ' recebem depois (assíncrono)' : '') + (down.length ? '; ' + down.length + ' fora do ar ficaram sem o valor' : ''), 'ok-text');
        }
        st.committed = ver; st.committedVal = val;
        st.lastOp = { type: 'write', ok: true, targets: ups, acks: sync };
        render();
      }
      function read() {
        var ups = upIdx();
        st.stats.reads++;
        if (ups.length < st.R) {
          st.stats.failed++;
          st.lastOp = { type: 'read', ok: false, targets: ups, acks: [] };
          log('Leitura recusada: só ' + ups.length + ' nó(s) ativos, R = ' + st.R + '.', 'bad-text');
          return render();
        }
        var chosen = SD.shuffle(ups).slice(0, st.R);
        var best = chosen.reduce(function (b, i) { return st.nodes[i].ver > st.nodes[b].ver ? i : b; }, chosen[0]);
        var got = st.nodes[best];
        var stale = got.ver < st.committed;
        if (stale) st.stats.stale++;
        var repaired = [];
        if (st.readRepair) {
          chosen.forEach(function (i) { if (st.nodes[i].ver < got.ver) { st.nodes[i].ver = got.ver; st.nodes[i].val = got.val; repaired.push(i); } });
        }
        st.lastOp = { type: 'read', ok: true, targets: chosen, acks: chosen, best: best, stale: stale };
        log((stale ? 'Leitura DESATUALIZADA: ' : 'Leitura consistente: ') + 'consultou [' + chosen.map(function (i) { return 'n' + i + '=' + st.nodes[i].val; }).join(', ') + '] → retorna ' + got.val + (stale ? ' (o último confirmado é ' + st.committedVal + ')' : '') + (repaired.length ? ' · read repair em ' + repaired.map(function (i) { return 'n' + i; }).join(', ') : ''), stale ? 'bad-text' : 'ok-text');
        render();
      }
      function antiEntropy() {
        var maxVer = 0, maxVal = 'v0';
        st.nodes.forEach(function (n) { if (n.up && n.ver > maxVer) { maxVer = n.ver; maxVal = n.val; } });
        var fixed = 0;
        st.nodes.forEach(function (n) { if (n.up && n.ver < maxVer) { n.ver = maxVer; n.val = maxVal; fixed++; } });
        st.pending = st.pending.filter(function (p) { return !st.nodes[p.i].up; });
        log('Anti-entropia (Merkle trees): ' + fixed + ' réplica(s) ativas atualizadas para ' + maxVal + '.');
        render();
      }
      function deliverHints(i) {
        st.nodes.forEach(function (n) {
          n.hints = n.hints.filter(function (h) {
            if (h.i !== i) return true;
            if (st.nodes[i].ver < h.ver) { st.nodes[i].ver = h.ver; st.nodes[i].val = h.val; log('Hinted handoff: n' + i + ' recebeu ' + h.val + ' de volta.'); }
            return false;
          });
        });
      }
      function render() {
        $('#q-cv').textContent = st.committedVal;
        $('#q-reads').textContent = st.stats.reads;
        $('#q-stale').textContent = st.stats.stale;
        $('#q-failed').textContent = st.stats.failed;
        var W = 640, H = 420, cx = 320, cy = 210, R = 160;
        var s = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
        var pos = st.nodes.map(function (n, i) {
          var a = -Math.PI / 2 + i * 2 * Math.PI / st.N;
          return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
        });
        var op = st.lastOp;
        st.nodes.forEach(function (n, i) {
          var p = pos[i];
          var col = 'var(--border-strong)', dash = '';
          if (op && op.targets.indexOf(i) >= 0) {
            if (op.acks.indexOf(i) >= 0) col = op.type === 'write' ? 'var(--accent)' : (op.best === i ? (op.stale ? 'var(--bad)' : 'var(--accent)') : 'var(--text-2)');
            else { col = 'var(--muted)'; dash = 'stroke-dasharray="4 4"'; }
          }
          if (!n.up) { col = 'var(--bad)'; dash = 'stroke-dasharray="2 5"'; }
          s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p.x.toFixed(1) + '" y2="' + p.y.toFixed(1) + '" stroke="' + col + '" stroke-width="1.25" ' + dash + '/>';
        });
        s += '<g><rect x="' + (cx - 70) + '" y="' + (cy - 30) + '" width="140" height="60" rx="6" style="fill:color-mix(in srgb, var(--c-compute) 7%, var(--surface));stroke:var(--c-compute)" stroke-width="1.25"/><text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" fill="var(--text)" font-weight="600" font-size="13">Coordenador</text><text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" fill="var(--muted)" font-size="10.5" font-family="var(--mono)">' + (op ? (op.type === 'write' ? 'última op: escrita' : 'última op: leitura') : 'aguardando') + '</text></g>';
        st.nodes.forEach(function (n, i) {
          var p = pos[i];
          var pend = st.pending.some(function (x) { return x.i === i; });
          var stale = n.up && n.ver < st.committed;
          var stroke = !n.up ? 'var(--bad)' : stale ? 'var(--warn)' : 'var(--c-data)';
          s += '<g class="q-node" data-i="' + i + '" style="cursor:pointer"><rect x="' + (p.x - 52).toFixed(1) + '" y="' + (p.y - 34).toFixed(1) + '" width="104" height="68" rx="6" style="fill:color-mix(in srgb, ' + stroke + ' 7%, var(--surface))" stroke="' + stroke + '" stroke-width="' + (n.up && !stale ? 1.25 : 1.75) + '" ' + (n.up ? '' : 'stroke-dasharray="4 3"') + '/>';
          s += '<text x="' + p.x.toFixed(1) + '" y="' + (p.y - 13).toFixed(1) + '" text-anchor="middle" fill="var(--muted)" font-size="10.5" font-family="var(--mono)">n' + i + (pend ? ' · pendente' : '') + '</text>';
          s += '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 7).toFixed(1) + '" text-anchor="middle" fill="' + (n.up ? 'var(--text)' : 'var(--muted)') + '" font-family="var(--mono)" font-size="15" font-weight="500">' + n.val + '</text>';
          s += '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 24).toFixed(1) + '" text-anchor="middle" fill="' + (!n.up ? 'var(--bad)' : stale ? 'var(--warn)' : 'var(--muted)') + '" font-size="10">' + (!n.up ? 'fora do ar' : stale ? 'desatualizado' : 'atualizado') + (n.hints.length ? ' · ' + n.hints.length + ' hint' : '') + '</text></g>';
        });
        s += '</svg>';
        $('#q-svg').innerHTML = s;
        var ups = upIdx().length;
        $('#q-msg').innerHTML = '<div class="row small" style="gap:6px 18px;margin-bottom:8px"><span class="pill ' + (ups >= st.W ? 'ok' : 'bad') + '">escrita ' + (ups >= st.W ? 'disponível' : st.ap ? 'só em modo AP' : 'indisponível') + '</span><span class="pill ' + (ups >= st.R ? 'ok' : 'bad') + '">leitura ' + (ups >= st.R ? 'disponível' : 'indisponível') + '</span><span class="pill">' + ups + '/' + st.N + ' nós ativos</span>' + (st.pending.length ? '<span class="pill warn">' + st.pending.length + ' replicação(ões) em trânsito</span>' : '') + '</div>';
      }
      var timer = setInterval(function () {
        var t = performance.now();
        var changed = false;
        st.pending = st.pending.filter(function (p) {
          if (p.at > t) return true;
          var n = st.nodes[p.i];
          if (!n || !n.up) return true;
          if (n.ver < p.ver) { n.ver = p.ver; n.val = p.val; changed = true; }
          return false;
        });
        if (changed) { log('Replicação assíncrona entregue.'); render(); }
      }, 400);

      $('#q-n').addEventListener('input', function (e) { st.N = +e.target.value; syncSliders(); initNodes(); st.lastOp = null; render(); });
      $('#q-w').addEventListener('input', function (e) { st.W = +e.target.value; syncSliders(); render(); });
      $('#q-r').addEventListener('input', function (e) { st.R = +e.target.value; syncSliders(); render(); });
      $('#q-slow').addEventListener('change', function (e) { st.slow = e.target.checked; });
      $('#q-rr').addEventListener('change', function (e) { st.readRepair = e.target.checked; });
      $('#q-ap').addEventListener('change', function (e) { st.ap = e.target.checked; render(); });
      $('#q-write').addEventListener('click', write);
      $('#q-read').addEventListener('click', read);
      $('#q-sync').addEventListener('click', antiEntropy);
      $('#q-reset').addEventListener('click', function () {
        st.version = 0; st.committed = 0; st.committedVal = 'v0'; st.lastOp = null;
        st.stats = { reads: 0, stale: 0, failed: 0, writes: 0 };
        initNodes(); $('#q-log').innerHTML = ''; render();
      });
      $('#q-svg').addEventListener('click', function (e) {
        var g = e.target.closest('.q-node');
        if (!g) return;
        var i = +g.dataset.i;
        var n = st.nodes[i];
        n.up = !n.up;
        log(n.up ? 'n' + i + ' voltou (ainda com ' + n.val + ')' : 'n' + i + ' caiu', n.up ? '' : 'warn-text');
        if (n.up) deliverHints(i);
        render();
      });
      syncSliders();
      render();
      return function () { clearInterval(timer); };
    }
  };
})();
