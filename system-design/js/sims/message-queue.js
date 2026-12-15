/* Simulador: fila de mensagens estilo Kafka — partições, consumer group, offsets, lag e semânticas de entrega */
(function () {
  'use strict';
  var SD = window.SD;
  var COLORS = ['var(--s1)', 'var(--s3)', 'var(--s4)', 'var(--s6)', 'var(--s7)', 'var(--s8)'];
  var KEY_COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)'];
  var KEYS = ['pedido-1', 'pedido-2', 'pedido-3', 'pedido-4', 'pedido-5', 'pedido-6', 'pedido-7', 'pedido-8'];
  var CELLS = 14;
  var PROC = 3;      // ticks de processamento
  var COMMIT = 1;    // ticks do commit
  var TICK_MS = 320;
  var MODES = {
    after: { name: 'Depois de processar (at-least-once)', info: 'Processa e só então confirma o offset. Se o consumidor cair entre processar e confirmar, a mensagem volta a ser entregue: pode haver duplicatas, nunca perdas.' },
    batch: { name: 'Depois, em lote de 5 (at-least-once)', info: 'Confirma o offset a cada 5 mensagens processadas (como o auto-commit periódico). Mais eficiente, porém uma queda reprocessa tudo desde o último commit.' },
    before: { name: 'Antes de processar (at-most-once)', info: 'Confirma o offset assim que lê a mensagem e depois processa. Se cair durante o processamento, a mensagem já foi “consumida” e se perde: nunca duplica.' }
  };

  window.SD_SIMS['message-queue'] = {
    title: 'Fila de mensagens (estilo Kafka)',
    ch: 'message-queue',
    desc: 'Produtores publicam num tópico particionado; um consumer group divide as partições. Veja chave → partição, rebalanceamento, offsets e lag, e derrube consumidores para comparar at-least-once e at-most-once.',
    mount: function (root) {
      var st;
      function reset(N) {
        st = {
          N: N, parts: [], committed: [], position: [], processed: [],
          consumers: [], nextCid: 1, keyMode: 'key', rr: 0, mode: (st && st.mode) || 'after',
          auto: false, rate: 2, acc: 0, running: true, speed: 1,
          pending: null, rebalancing: 0, produced: 0, tick: 0, lastPub: null, prodTurn: 0, gen: 0
        };
        for (var p = 0; p < N; p++) { st.parts.push([]); st.committed.push(0); st.position.push(0); st.processed.push([]); }
        addConsumer(true);
        addConsumer(true);
        assign();
        logs = [];
      }
      var logs = [];
      function log(html, cls) {
        logs.unshift({ t: st.tick, html: html, cls: cls || '' });
        if (logs.length > 60) logs.pop();
      }
      function addConsumer(silent) {
        var id = st.nextCid++;
        st.consumers.push({ id: id, name: 'C' + id, color: COLORS[(id - 1) % COLORS.length], alive: true, assigned: [], cur: null, rr: 0, since: 0, batchCommit: 0 });
        if (!silent) { log('<b>C' + id + '</b> entrou no grupo → rebalanceamento'); trigger(1, 'entrada de C' + id); }
      }
      function alive() { return st.consumers.filter(function (c) { return c.alive; }); }
      function assign() {
        var cs = alive().sort(function (a, b) { return a.id - b.id; });
        st.consumers.forEach(function (c) { c.assigned = []; c.cur = null; c.since = 0; c.batchCommit = 0; });
        if (cs.length) {
          var per = Math.floor(st.N / cs.length), extra = st.N % cs.length, p = 0;
          cs.forEach(function (c, i) {
            var n = per + (i < extra ? 1 : 0);
            for (var k = 0; k < n; k++) c.assigned.push(p++);
          });
        }
        for (var q = 0; q < st.N; q++) st.position[q] = st.committed[q];
        st.gen++;
      }
      function trigger(delay, reason) {
        if (st.pending) { st.pending.in = Math.min(st.pending.in, delay); st.pending.reason += ', ' + reason; return; }
        st.pending = { in: delay, reason: reason };
      }
      function ownerOf(p) {
        for (var i = 0; i < st.consumers.length; i++) if (st.consumers[i].assigned.indexOf(p) >= 0) return st.consumers[i];
        return null;
      }
      function partitionFor(key) {
        if (st.keyMode === 'rr') return st.rr++ % st.N;
        return SD.hash32(key) % st.N;
      }
      function produce(key, quiet) {
        var p = partitionFor(key);
        var prod = st.prodTurn++ % 2;
        st.parts[p].push({ off: st.parts[p].length, key: key });
        st.processed[p].push(0);
        st.produced++;
        st.lastPub = { prod: prod, p: p, tick: st.tick };
        if (!quiet) log('Produtor ' + (prod ? 'B' : 'A') + ' publicou <span class="mono">' + SD.esc(key) + '</span> → ' +
          (st.keyMode === 'key' ? 'hash % ' + st.N + ' = ' : 'round-robin → ') + '<b>P' + p + '</b> (offset ' + (st.parts[p].length - 1) + ')');
      }
      function commitTo(p, off) { if (off > st.committed[p]) st.committed[p] = off; }
      function applyProcess(c) {
        var cur = c.cur;
        st.processed[cur.p][cur.off]++;
        if (st.processed[cur.p][cur.off] > 1) log('<b>' + c.name + '</b> reprocessou P' + cur.p + '#' + cur.off + ' — <span class="warn-text">duplicata</span>');
        cur.done = true;
      }
      function commitBatch(c) {
        c.assigned.forEach(function (p) { commitTo(p, st.position[p]); });
        c.since = 0;
      }
      /* Consumidores vivos terminam o que estão fazendo e confirmam antes de devolver as partições */
      function gracefulRevoke() {
        alive().forEach(function (c) {
          if (c.cur) {
            if (!c.cur.done) applyProcess(c);
            commitTo(c.cur.p, c.cur.off + 1);
            c.cur = null;
          }
          if (st.mode === 'batch') commitBatch(c);
        });
      }
      function stepConsumer(c) {
        if (!c.alive || !st.running) return;
        var cur = c.cur;
        if (cur) {
          cur.left--;
          if (cur.left > 0) return;
          if (cur.phase === 'pre-commit') { commitTo(cur.p, cur.off + 1); cur.phase = 'proc'; cur.left = PROC; return; }
          if (cur.phase === 'proc') {
            applyProcess(c);
            if (st.mode === 'after') { cur.phase = 'commit'; cur.left = COMMIT; return; }
            if (st.mode === 'batch') {
              c.since++;
              if (c.since >= 5) { cur.phase = 'commit'; cur.left = COMMIT; cur.batch = true; return; }
            }
            c.cur = null;
            return;
          }
          if (cur.phase === 'commit') {
            if (cur.batch) commitBatch(c); else commitTo(cur.p, cur.off + 1);
            c.cur = null;
            return;
          }
        }
        // busca a próxima mensagem (round-robin entre as partições atribuídas)
        for (var i = 0; i < c.assigned.length; i++) {
          var p = c.assigned[(c.rr + i) % c.assigned.length];
          if (st.position[p] < st.parts[p].length) {
            c.rr = (c.rr + i + 1) % c.assigned.length;
            var off = st.position[p]++;
            c.cur = st.mode === 'before' ? { p: p, off: off, phase: 'pre-commit', left: COMMIT } : { p: p, off: off, phase: 'proc', left: PROC };
            return;
          }
        }
      }
      function crash(c) {
        if (!c.alive) return;
        var cur = c.cur, msg = '<b>' + c.name + '</b> caiu ';
        if (cur) {
          var ref = 'P' + cur.p + '#' + cur.off;
          if (st.mode === 'before' && cur.phase === 'proc') msg += 'processando ' + ref + ', cujo offset já estava confirmado → <span class="bad-text">mensagem perdida</span> (at-most-once)';
          else if (st.mode === 'before') msg += 'antes de confirmar ' + ref + ' → ela será entregue de novo';
          else if (cur.phase === 'proc') msg += 'no meio de ' + ref + ' (sem efeito aplicado) → outro consumidor a processa do zero';
          else msg += 'depois de processar ' + ref + ' e antes do commit → <span class="warn-text">será reprocessada</span> (at-least-once)';
        } else msg += 'ocioso';
        if (st.mode === 'batch' && c.since > 0) msg += '; ' + c.since + ' mensagem(ns) processada(s) desde o último commit voltarão a ser entregues';
        log(msg + '. Rebalanceamento após o timeout de sessão.', 'bad');
        c.alive = false;
        c.cur = null;
        c.since = 0;
        trigger(5, 'timeout de ' + c.name);
      }
      function tick() {
        st.tick++;
        if (st.auto) {
          st.acc += st.rate * TICK_MS / 1000;
          while (st.acc >= 1) { st.acc -= 1; produce(SD.pick(KEYS), true); }
        }
        if (st.pending) {
          st.pending.in--;
          if (st.pending.in <= 0) {
            gracefulRevoke();
            st.consumers.forEach(function (c) { c.assigned = []; });
            log('Rebalanceamento iniciado (' + SD.esc(st.pending.reason) + '): o grupo pausa o consumo');
            st.pending = null;
            st.rebalancing = 2;
          }
        }
        if (st.rebalancing) {
          st.rebalancing--;
          if (!st.rebalancing) {
            assign();
            log('Nova atribuição (geração ' + st.gen + '): ' + (alive().map(function (c) { return c.name + ' ← ' + (c.assigned.length ? c.assigned.map(function (p) { return 'P' + p; }).join(', ') : 'nada (ocioso)'); }).join(' · ') || 'nenhum consumidor vivo'));
          }
          return;
        }
        st.consumers.forEach(stepConsumer);
      }

      function stats() {
        var dup = 0, lost = 0, uniq = 0, lag = 0;
        var inflight = {};
        alive().forEach(function (c) { if (c.cur) inflight[c.cur.p + ':' + c.cur.off] = true; });
        for (var p = 0; p < st.N; p++) {
          lag += st.parts[p].length - st.committed[p];
          st.processed[p].forEach(function (n, off) {
            if (n > 0) uniq++;
            if (n > 1) dup += n - 1;
            if (n === 0 && off < st.committed[p] && !inflight[p + ':' + off]) lost++;
          });
        }
        return { dup: dup, lost: lost, uniq: uniq, lag: lag, inflight: inflight };
      }

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Tópico: <span class="mono" id="mq-n-v"></span> partições</h4><input type="range" id="mq-n" min="1" max="6" step="1"><p class="small muted">Mudar o número de partições recria o tópico.</p></div>' +
        '<div class="card flat"><h4>Produção</h4><div class="tabs seg" id="mq-km"><button data-k="key">Por chave</button><button data-k="rr">Round-robin</button></div>' +
        '<div class="row mt"><input type="text" id="mq-key" value="pedido-1" style="flex:1;min-width:0" aria-label="Chave da mensagem"><button class="btn sm primary" id="mq-pub" style="height:34px">Publicar</button></div>' +
        '<p class="small mono text-2 mt" id="mq-route"></p>' +
        '<div class="row mt"><button class="btn sm" id="mq-burst">Rajada ×10</button></div>' +
        '<label class="check mt small"><input type="checkbox" id="mq-auto"> Produção automática</label>' +
        '<label class="field mt"><span>Taxa: <b class="num" id="mq-rate-v"></b> msg/s</span><input type="range" id="mq-rate" min="0.5" max="6" step="0.5"></label></div>' +
        '<div class="card flat"><h4>Commit do offset</h4><select id="mq-mode" style="width:100%">' + Object.keys(MODES).map(function (k) { return '<option value="' + k + '">' + MODES[k].name + '</option>'; }).join('') + '</select>' +
        '<p class="small muted mt" id="mq-mode-info"></p></div>' +
        '<div class="card flat"><h4>Consumer group “A”</h4><div id="mq-cons"></div><div class="row mt"><button class="btn sm" id="mq-add">+ Consumidor</button><button class="btn sm" id="mq-play"></button></div>' +
        '<label class="field mt"><span>Velocidade: <b class="num" id="mq-speed-v"></b>×</span><input type="range" id="mq-speed" min="1" max="4" step="1"></label>' +
        '<button class="btn ghost sm mt" id="mq-reset">Reiniciar</button></div>' +
        '</div><div class="sim-stage">' +
        '<div class="kpis" id="mq-kpis"></div>' +
        '<div id="mq-svg"></div>' +
        '<div class="legend"><span><i style="background:var(--surface-2);border:1px solid var(--border-strong)"></i>não consumida</span><span><i style="background:var(--accent)"></i>em processamento</span><span><i style="background:var(--ok)"></i>processada</span>' +
        '<span><i style="border:1px dashed var(--ok)"></i>processada, sem commit</span><span><i style="background:var(--warn)"></i>processada 2+ vezes</span><span><i style="background:var(--bad)"></i>perdida</span><span><i style="background:var(--accent);width:2px"></i>offset confirmado</span></div>' +
        '<div class="callout accent mt small" id="mq-tip"></div>' +
        '<h4 class="mt">Eventos</h4><div class="log" id="mq-log"></div>' +
        '</div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function drawControls() {
        $('#mq-n').value = st.N;
        $('#mq-n-v').textContent = st.N;
        $('#mq-rate').value = st.rate;
        $('#mq-rate-v').textContent = SD.fmt(st.rate, 1);
        $('#mq-speed').value = st.speed;
        $('#mq-speed-v').textContent = st.speed;
        $('#mq-mode').value = st.mode;
        $('#mq-mode-info').textContent = MODES[st.mode].info;
        $('#mq-auto').checked = st.auto;
        SD.$$('#mq-km button', root).forEach(function (b) { b.classList.toggle('active', b.dataset.k === st.keyMode); });
        $('#mq-play').textContent = st.running ? 'Pausar consumo' : 'Retomar consumo';
        updateRoute();
      }
      function updateRoute() {
        var key = $('#mq-key').value.trim() || 'pedido-1';
        $('#mq-route').innerHTML = st.keyMode === 'key'
          ? 'hash32("' + SD.esc(key) + '") % ' + st.N + ' = <b>P' + (SD.hash32(key) % st.N) + '</b>'
          : 'sem chave: próxima vai para <b>P' + (st.rr % st.N) + '</b>';
      }

      function consState(c) {
        if (!c.alive) return '<span class="bad-text">caído</span>';
        if (st.rebalancing) return 'rebalanceando';
        if (!c.assigned.length) return '<span class="muted">ocioso (sem partição)</span>';
        if (!c.cur) return '<span class="muted">aguardando mensagens</span>';
        var ref = 'P' + c.cur.p + '#' + c.cur.off;
        if (c.cur.phase === 'proc') return 'processando ' + ref;
        if (c.cur.phase === 'pre-commit') return 'commit de ' + ref + ' (antes)';
        return c.cur.batch ? 'commit do lote' : 'commit de ' + ref;
      }

      function render() {
        var s = stats();
        $('#mq-kpis').innerHTML =
          '<div class="kpi"><b>' + st.produced + '</b><small>produzidas</small></div>' +
          '<div class="kpi ok"><b>' + s.uniq + '</b><small>processadas (únicas)</small></div>' +
          '<div class="kpi ' + (s.dup ? 'warn' : '') + '"><b>' + s.dup + '</b><small>reprocessamentos (duplicatas)</small></div>' +
          '<div class="kpi ' + (s.lost ? 'bad' : '') + '"><b>' + s.lost + '</b><small>perdidas</small></div>' +
          '<div class="kpi"><b>' + s.lag + '</b><small>lag total (fim do log − commit)</small></div>';

        // consumidores no painel
        $('#mq-cons').innerHTML = st.consumers.map(function (c) {
          return '<div class="row between" style="padding:3px 0"><span class="mono small"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + c.color + ';margin-right:8px;' + (c.alive ? '' : 'opacity:.35') + '"></i>' + c.name +
            ' <span class="muted">' + (c.alive ? (c.assigned.length ? c.assigned.map(function (p) { return 'P' + p; }).join(',') : '—') : '') + '</span></span>' +
            (c.alive ? '<button class="btn sm bad" data-crash="' + c.id + '">derrubar</button>' : '<span class="row" style="gap:4px"><button class="btn sm" data-revive="' + c.id + '">religar</button><button class="btn sm ghost" data-rm="' + c.id + '">remover</button></span>') + '</div>';
        }).join('') || '<p class="small muted">Nenhum consumidor.</p>';

        // SVG
        var rowH = 54, top = 36, Wd = 840;
        var consH = 50, consGap = 10;
        var hParts = top + st.N * rowH + 8;
        var hCons = top + st.consumers.length * (consH + consGap) + 8;
        var Hd = Math.max(hParts, hCons, 190);
        var x0 = 196, cw = 24, gap = 3, consX = 690, consW = 140;
        var svg = '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="Partições do tópico e consumidores">';
        svg += '<text x="14" y="20" font-family="var(--mono)" font-size="10.5" letter-spacing="0.08em" fill="var(--muted)">PRODUTORES</text>' +
          '<text x="' + x0 + '" y="20" font-family="var(--mono)" font-size="10.5" letter-spacing="0.08em" fill="var(--muted)">TÓPICO “pedidos” · janela em torno do commit</text>' +
          '<text x="' + consX + '" y="20" font-family="var(--mono)" font-size="10.5" letter-spacing="0.08em" fill="var(--muted)">CONSUMER GROUP A</text>';
        // produtores
        var prodY = [top + 10, top + 74];
        var recent = st.lastPub && st.tick - st.lastPub.tick <= 2;
        ['Produtor A', 'Produtor B'].forEach(function (n, i) {
          var act = recent && st.lastPub.prod === i;
          svg += '<rect x="14" y="' + prodY[i] + '" width="110" height="44" rx="6" style="fill:color-mix(in srgb, var(--c-compute) 7%, var(--surface));stroke:' + (act ? 'var(--accent)' : 'var(--c-compute)') + '"/>' +
            '<text x="69" y="' + (prodY[i] + 27) + '" text-anchor="middle" font-size="12.5" fill="var(--text)">' + n + '</text>';
        });
        if (recent) {
          var ry = top + st.lastPub.p * rowH + 22;
          svg += '<line x1="124" y1="' + (prodY[st.lastPub.prod] + 22) + '" x2="' + (x0 - 40) + '" y2="' + ry + '" stroke="var(--accent)" stroke-width="1.2"/>';
        }
        // partições
        for (var p = 0; p < st.N; p++) {
          var y = top + p * rowH;
          var len = st.parts[p].length;
          var start = Math.max(0, Math.min(st.committed[p] - 5, len - CELLS));
          var own = ownerOf(p);
          svg += '<text x="' + (x0 - 36) + '" y="' + (y + 27) + '" font-family="var(--mono)" font-size="13" font-weight="500" fill="var(--text)">P' + p + '</text>';
          svg += '<rect x="' + (x0 - 4) + '" y="' + (y + 4) + '" width="' + (CELLS * (cw + gap) + 5) + '" height="38" rx="5" fill="var(--bg)" stroke="var(--border)"/>';
          for (var k = 0; k < CELLS; k++) {
            var off = start + k;
            var cx = x0 + k * (cw + gap), cy = y + 9;
            if (off >= len) {
              svg += '<rect x="' + cx + '" y="' + cy + '" width="' + cw + '" height="28" rx="3" fill="none" stroke="var(--border)" stroke-dasharray="2 3"/>';
              continue;
            }
            var m = st.parts[p][off];
            var n = st.processed[p][off];
            var inF = s.inflight[p + ':' + off];
            var fill = 'var(--surface-2)', stroke = 'var(--border-strong)', dash = '';
            if (inF) { fill = 'var(--accent-soft)'; stroke = 'var(--accent)'; }
            else if (n > 1) { fill = 'color-mix(in srgb, var(--warn) 28%, transparent)'; stroke = 'var(--warn)'; }
            else if (n === 1) { fill = 'color-mix(in srgb, var(--ok) 20%, transparent)'; stroke = 'var(--ok)'; if (off >= st.committed[p]) dash = ' stroke-dasharray="3 2"'; }
            else if (off < st.committed[p]) { fill = 'color-mix(in srgb, var(--bad) 25%, transparent)'; stroke = 'var(--bad)'; }
            svg += '<g><rect x="' + cx + '" y="' + cy + '" width="' + cw + '" height="28" rx="3" style="fill:' + fill + ';stroke:' + stroke + '"' + dash + ' stroke-width="' + (inF ? 1.6 : 1) + '"/>' +
              '<rect x="' + (cx + 4) + '" y="' + (cy + 22) + '" width="' + (cw - 8) + '" height="3" rx="1" fill="' + KEY_COLORS[KEYS.indexOf(m.key) >= 0 ? KEYS.indexOf(m.key) : SD.hash32(m.key) % KEY_COLORS.length] + '"/>' +
              '<text x="' + (cx + cw / 2) + '" y="' + (cy + 15) + '" text-anchor="middle" font-family="var(--mono)" font-size="' + (off > 99 ? 9 : 10.5) + '" fill="var(--text)">' + off + '</text>' +
              '<title>P' + p + ' offset ' + off + ' · chave ' + SD.esc(m.key) + ' · processada ' + n + '×</title></g>';
          }
          // marcador de commit
          var cpos = st.committed[p] - start;
          if (cpos >= 0 && cpos <= CELLS) {
            var mx = x0 + cpos * (cw + gap) - 1.5;
            svg += '<line x1="' + mx + '" y1="' + (y + 2) + '" x2="' + mx + '" y2="' + (y + 44) + '" stroke="var(--accent)" stroke-width="2"/>';
          } else if (cpos < 0) {
            svg += '<text x="' + (x0 + 2) + '" y="' + (y + 52) + '" font-family="var(--mono)" font-size="9.5" fill="var(--accent)">← commit em ' + st.committed[p] + '</text>';
          }
          var lag = len - st.committed[p];
          var lx = x0 + CELLS * (cw + gap) + 10;
          svg += '<text x="' + lx + '" y="' + (y + 21) + '" font-family="var(--mono)" font-size="10.5" fill="var(--muted)">lag</text>' +
            '<text x="' + lx + '" y="' + (y + 36) + '" font-family="var(--mono)" font-size="13" font-weight="500" fill="' + (lag > 8 ? 'var(--warn)' : 'var(--text)') + '">' + lag + '</text>';
          // ligação com o dono
          if (own && !st.rebalancing) {
            var ci = st.consumers.indexOf(own);
            var ccy = top + ci * (consH + consGap) + consH / 2;
            svg += '<line x1="' + (lx + 34) + '" y1="' + (y + 23) + '" x2="' + consX + '" y2="' + ccy + '" stroke="' + own.color + '" stroke-width="1.3"' + (own.alive ? '' : ' stroke-dasharray="3 3" opacity="0.6"') + '/>';
          }
        }
        // consumidores
        st.consumers.forEach(function (c, i) {
          var y = top + i * (consH + consGap);
          svg += '<rect x="' + consX + '" y="' + y + '" width="' + consW + '" height="' + consH + '" rx="6" style="fill:color-mix(in srgb, ' + c.color + ' ' + (c.alive ? 9 : 3) + '%, var(--surface));stroke:' + (c.alive ? c.color : 'var(--bad)') + '"' + (c.alive ? '' : ' stroke-dasharray="4 3"') + '/>' +
            '<text x="' + (consX + 10) + '" y="' + (y + 19) + '" font-size="12.5" font-weight="600" fill="' + (c.alive ? 'var(--text)' : 'var(--muted)') + '">' + c.name +
            '<tspan font-weight="400" fill="var(--muted)" font-family="var(--mono)" font-size="10.5"> ' + (c.alive ? (c.assigned.length ? c.assigned.map(function (p) { return 'P' + p; }).join(',') : 'ocioso') : 'caído') + '</tspan></text>' +
            '<text x="' + (consX + 10) + '" y="' + (y + 37) + '" font-size="10.5" font-family="var(--mono)" fill="var(--text-2)">' + consState(c).replace(/<[^>]+>/g, '') + '</text>';
          if (c.alive && c.cur && (c.cur.phase === 'proc' || c.cur.phase === 'pre-commit')) {
            var tot = c.cur.phase === 'proc' ? PROC : COMMIT;
            svg += '<rect x="' + (consX + 10) + '" y="' + (y + 42) + '" width="' + ((consW - 20) * (1 - c.cur.left / tot)).toFixed(1) + '" height="2" fill="var(--accent)"/>';
          }
        });
        if (st.rebalancing || st.pending) {
          svg += '<text x="' + (consX + consW / 2) + '" y="' + (Hd - 8) + '" text-anchor="middle" font-family="var(--mono)" font-size="10.5" fill="var(--warn)">' + (st.rebalancing ? 'rebalanceando…' : 'aguardando timeout (' + st.pending.in + ')') + '</text>';
        }
        svg += '</svg>';
        $('#mq-svg').innerHTML = svg;

        // dica
        var tip;
        if (!alive().length) tip = '<b>Nenhum consumidor vivo:</b> o lag cresce até alguém entrar no grupo. As mensagens continuam retidas no log.';
        else if (alive().length > st.N) tip = '<b>' + (alive().length - st.N) + ' consumidor(es) ocioso(s):</b> o paralelismo de um grupo é limitado ao número de partições.';
        else if (s.lost) tip = '<b>Mensagens perdidas:</b> o offset foi confirmado antes do processamento terminar (at-most-once). Use commit depois de processar se cada mensagem importa.';
        else if (s.dup) tip = '<b>Duplicatas:</b> o consumidor caiu depois de aplicar o efeito e antes de confirmar. Com at-least-once o processamento precisa ser idempotente.';
        else if (s.lag > 12) tip = '<b>Lag crescendo:</b> a produção está mais rápida que o consumo. Adicione consumidores (até o número de partições) ou partições.';
        else tip = '<b>Experimente:</b> ligue a produção automática, mude o modo de commit e clique em “derrubar” num consumidor enquanto ele está em “commit de …” (at-least-once) ou “processando …” (at-most-once).';
        $('#mq-tip').innerHTML = tip;

        $('#mq-log').innerHTML = logs.map(function (l) { return '<div><span class="muted">t=' + l.t + '</span>  ' + l.html + '</div>'; }).join('');
      }

      var timer = setInterval(function () {
        for (var i = 0; i < st.speed; i++) tick();
        render();
      }, TICK_MS);

      root.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.k) { st.keyMode = b.dataset.k; drawControls(); return; }
        if (b.id === 'mq-pub') { produce($('#mq-key').value.trim() || 'pedido-1'); updateRoute(); }
        else if (b.id === 'mq-burst') { for (var i = 0; i < 10; i++) produce(SD.pick(KEYS), true); log('Rajada de 10 mensagens com chaves aleatórias'); updateRoute(); }
        else if (b.id === 'mq-add') {
          if (st.consumers.length >= 6) { SD.toast('Máximo de 6 consumidores'); return; }
          addConsumer(false);
        } else if (b.id === 'mq-play') { st.running = !st.running; drawControls(); }
        else if (b.id === 'mq-reset') { reset(st.N); drawControls(); }
        else if (b.dataset.crash) { crash(st.consumers.filter(function (c) { return c.id === +b.dataset.crash; })[0]); }
        else if (b.dataset.revive) {
          var c = st.consumers.filter(function (x) { return x.id === +b.dataset.revive; })[0];
          c.alive = true;
          log('<b>' + c.name + '</b> voltou e entrou no grupo → rebalanceamento');
          trigger(1, 'retorno de ' + c.name);
        } else if (b.dataset.rm) {
          var id = +b.dataset.rm;
          st.consumers = st.consumers.filter(function (x) { return x.id !== id; });
        } else return;
        render();
      });
      $('#mq-n').addEventListener('input', function (e) { reset(+e.target.value); log('Tópico recriado com ' + st.N + ' partição(ões)'); drawControls(); render(); });
      $('#mq-key').addEventListener('input', updateRoute);
      $('#mq-key').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#mq-pub').click(); });
      $('#mq-auto').addEventListener('change', function (e) { st.auto = e.target.checked; st.acc = 0; });
      $('#mq-rate').addEventListener('input', function (e) { st.rate = +e.target.value; $('#mq-rate-v').textContent = SD.fmt(st.rate, 1); });
      $('#mq-speed').addEventListener('input', function (e) { st.speed = +e.target.value; $('#mq-speed-v').textContent = st.speed; });
      $('#mq-mode').addEventListener('change', function (e) {
        st.mode = e.target.value;
        $('#mq-mode-info').textContent = MODES[st.mode].info;
        log('Modo de commit: ' + MODES[st.mode].name);
        render();
      });

      reset(3);
      for (var i = 0; i < 6; i++) produce(KEYS[i % 4], true);
      log('Tópico “pedidos” com 3 partições; 6 mensagens iniciais publicadas');
      drawControls();
      render();
      return function () { clearInterval(timer); };
    }
  };
})();
