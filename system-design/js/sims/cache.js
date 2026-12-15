/* Simulador: políticas de despejo (LRU/LFU/FIFO/OPT) e estratégias de escrita */
(function () {
  'use strict';
  var SD = window.SD;

  function makePolicy(kind, cap) {
    return {
      kind: kind, cap: cap, items: [], freq: {}, last: {}, hits: 0, misses: 0, hist: [], evicted: null, hitKey: null, insKey: null,
      access: function (k, i, seq) {
        this.evicted = null; this.hitKey = null; this.insKey = null;
        var idx = this.items.indexOf(k);
        if (idx >= 0) {
          this.hits++; this.hist.push('H'); this.hitKey = k;
          this.freq[k] = (this.freq[k] || 0) + 1; this.last[k] = i;
          if (kind === 'LRU') { this.items.splice(idx, 1); this.items.push(k); }
          return;
        }
        this.misses++; this.hist.push('M'); this.insKey = k;
        if (this.items.length >= cap) {
          var victim;
          if (kind === 'LRU' || kind === 'FIFO') victim = this.items[0];
          else if (kind === 'LFU') {
            var self = this;
            victim = this.items.slice().sort(function (a, b) { return (self.freq[a] - self.freq[b]) || (self.last[a] - self.last[b]); })[0];
          } else {
            // OPT (Bélády): despeja quem será usado mais tarde (ou nunca)
            var far = -1;
            this.items.forEach(function (it) {
              var nx = seq.indexOf(it, i + 1);
              var d = nx < 0 ? Infinity : nx;
              if (d > far) { far = d; victim = it; }
            });
          }
          this.items.splice(this.items.indexOf(victim), 1);
          delete this.freq[victim];
          this.evicted = victim;
        }
        this.items.push(k);
        this.freq[k] = 1; this.last[k] = i;
      }
    };
  }
  var DESC = {
    LRU: 'Least Recently Used — despeja o item usado há mais tempo. Ordem: antigo → recente.',
    LFU: 'Least Frequently Used — despeja o menos acessado (empate: o mais antigo). Número = frequência.',
    FIFO: 'First In, First Out — despeja quem entrou primeiro, mesmo que seja muito usado.',
    OPT: 'Ótimo teórico (Bélády) — despeja quem será usado mais tarde. Impossível na prática: serve de referência.'
  };

  var STRATS = {
    aside: { name: 'Cache-aside (lazy loading)', desc: 'A aplicação controla tudo: lê do cache; em miss lê do banco e popula o cache. Na escrita, atualiza o banco e invalida a chave no cache. Padrão mais comum; tolera queda do cache.' },
    through: { name: 'Write-through', desc: 'Toda escrita passa pelo cache, que grava no banco de forma síncrona antes de confirmar. Cache e banco sempre consistentes; escrita mais lenta e cache pode encher de dados nunca lidos.' },
    back: { name: 'Write-back (write-behind)', desc: 'A escrita vai só para o cache (marcada como “suja”) e é confirmada na hora; o banco é atualizado depois, em lote. Muito rápido, mas se o cache cair antes do flush, os dados se perdem.' }
  };

  window.SD_SIMS['cache'] = {
    title: 'Cache: despejo e escrita',
    ch: 'fundamentos',
    desc: 'Compare LRU, LFU, FIFO e o ótimo teórico numa sequência de acessos; veja cache-aside, write-through e write-back animados.',
    mount: function (root) {
      var st = { cap: 3, seqText: 'A B C A D A B E A B C D A E', seq: [], pos: 0, pols: [], timer: null, tab: 'evict' };
      var ws = { strat: 'aside', cache: {}, db: { x: 1 }, dirty: false, busy: false, nextVal: 2, raf: null, cancelled: false };

      root.innerHTML =
        '<div class="tabs"><button data-tab="evict" class="active">Políticas de despejo</button><button data-tab="write">Estratégias de escrita</button></div>' +
        '<div id="c-evict"><div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Capacidade: <span class="mono" id="c-capv">3</span></h4><input type="range" id="c-cap" min="1" max="8" value="3"></div>' +
        '<div class="card flat"><h4>Sequência de acessos</h4><textarea id="c-seq" style="min-height:70px"></textarea>' +
        '<div class="row mt"><button class="btn sm" id="c-gen">Gerar (com localidade)</button><button class="btn sm" id="c-genr">Gerar (aleatória)</button></div></div>' +
        '<div class="card flat"><div class="row"><button class="btn primary" id="c-step">Passo →</button><button class="btn" id="c-run">Rodar tudo</button><button class="btn ghost" id="c-reset">Reiniciar</button></div></div>' +
        '</div><div class="sim-stage"><h4>Sequência de acessos</h4><div class="seq" id="c-seqview"></div><div class="grid c2 mt" id="c-pols"></div>' +
        '<div class="callout accent mt small"><b>Observe:</b> com acessos concentrados (localidade), LRU e LFU ficam próximos do ótimo; FIFO despeja itens populares só porque são antigos.</div></div></div></div>' +
        '<div id="c-write" class="hidden"><div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Estratégia</h4><select id="w-strat" style="width:100%">' +
        Object.keys(STRATS).map(function (k) { return '<option value="' + k + '">' + STRATS[k].name + '</option>'; }).join('') + '</select><p class="small muted mt" id="w-desc"></p></div>' +
        '<div class="card flat"><h4>Ações</h4><div class="stack"><button class="btn primary" id="w-read">Ler x</button><button class="btn" id="w-write">Escrever x = novo valor</button>' +
        '<button class="btn" id="w-flush">Flush (cache → banco)</button><button class="btn" id="w-expire">Expirar cache (TTL)</button><button class="btn bad" id="w-crash">Derrubar o cache</button><button class="btn ghost" id="w-reset">Reiniciar</button></div></div>' +
        '</div><div class="sim-stage"><div id="w-svg"></div><div class="log mt" id="w-log"></div></div></div></div>';
      var $ = function (s) { return root.querySelector(s); };

      /* ---------- despejo ---------- */
      function parseSeq() {
        st.seq = $('#c-seq').value.toUpperCase().split(/[\s,;]+/).filter(Boolean).slice(0, 80);
      }
      function resetEvict() {
        stopRun();
        parseSeq();
        st.pos = 0;
        st.pols = ['LRU', 'LFU', 'FIFO', 'OPT'].map(function (k) { return makePolicy(k, st.cap); });
        renderEvict();
      }
      function step() {
        if (st.pos >= st.seq.length) { stopRun(); return false; }
        var k = st.seq[st.pos];
        st.pols.forEach(function (p) { p.access(k, st.pos, st.seq); });
        st.pos++;
        renderEvict();
        return true;
      }
      function stopRun() { if (st.timer) { clearInterval(st.timer); st.timer = null; } var b = root.querySelector('#c-run'); if (b) b.textContent = 'Rodar tudo'; }
      function renderEvict() {
        $('#c-seqview').innerHTML = st.seq.map(function (k, i) {
          return '<span class="' + (i === st.pos - 1 ? 'cur' : i < st.pos - 1 ? 'done' : '') + '">' + SD.esc(k) + '</span>';
        }).join('') || '<span class="muted">Sequência vazia</span>';
        $('#c-pols').innerHTML = st.pols.map(function (p) {
          var total = p.hits + p.misses;
          var rate = total ? Math.round(p.hits / total * 100) : 0;
          var slots = '';
          for (var i = 0; i < p.cap; i++) {
            var it = p.items[i];
            if (it == null) { slots += '<div class="slot empty">·</div>'; continue; }
            var cls = it === p.hitKey ? 'hit' : it === p.insKey ? 'ins' : '';
            slots += '<div class="slot ' + cls + '">' + SD.esc(it) + (p.kind === 'LFU' ? '<small>f=' + p.freq[it] + '</small>' : '') + '</div>';
          }
          var lastMsg = '';
          if (st.pos > 0) {
            var last = p.hist[p.hist.length - 1];
            lastMsg = last === 'H' ? '<span class="pill ok">hit ' + SD.esc(p.hitKey) + '</span>' : '<span class="pill bad">miss ' + SD.esc(p.insKey) + '</span>' + (p.evicted ? ' <span class="pill warn">despejou ' + SD.esc(p.evicted) + '</span>' : '');
          }
          return '<div class="card" style="padding:16px;background:var(--bg)"><div class="row between"><h3 style="margin:0" class="mono">' + p.kind + '</h3><span class="mono small text-2"><b style="color:var(--text)">' + rate + '%</b> hit</span></div>' +
            '<p class="small muted" style="margin-top:4px">' + DESC[p.kind] + '</p><div class="slots">' + slots + '</div>' +
            '<div class="row" style="min-height:24px;margin-top:10px">' + lastMsg + '</div>' +
            '<div class="small muted mono" style="margin:8px 0 6px">hits ' + p.hits + ' · misses ' + p.misses + '</div>' + SD.progressBar(rate) +
            '<div class="hm mt">' + p.hist.map(function (h) { return '<span class="' + (h === 'H' ? 'h' : 'm') + '">' + h + '</span>'; }).join('') + '</div></div>';
        }).join('');
      }
      function gen(local) {
        var letters = 'ABCDEFGHIJ'.split('');
        var out = [];
        for (var i = 0; i < 24; i++) {
          if (local) {
            // distribuição tipo Zipf: A muito popular, J raro
            var r = Math.random(), acc = 0, sum = 0, j;
            for (j = 0; j < letters.length; j++) sum += 1 / (j + 1);
            for (j = 0; j < letters.length; j++) { acc += (1 / (j + 1)) / sum; if (r <= acc) break; }
            out.push(letters[Math.min(j, letters.length - 1)]);
          } else out.push(SD.pick(letters));
        }
        $('#c-seq').value = out.join(' ');
        resetEvict();
      }
      $('#c-seq').value = st.seqText;
      $('#c-cap').addEventListener('input', function (e) { st.cap = +e.target.value; $('#c-capv').textContent = st.cap; resetEvict(); });
      $('#c-seq').addEventListener('change', resetEvict);
      $('#c-step').addEventListener('click', function () { if (st.pos === 0) parseSeq(); step(); });
      $('#c-reset').addEventListener('click', resetEvict);
      $('#c-gen').addEventListener('click', function () { gen(true); });
      $('#c-genr').addEventListener('click', function () { gen(false); });
      $('#c-run').addEventListener('click', function (e) {
        if (st.timer) { stopRun(); return; }
        if (st.pos >= st.seq.length) resetEvict();
        e.target.textContent = 'Pausar';
        st.timer = setInterval(function () { if (!step()) stopRun(); }, 450);
      });

      /* ---------- escrita ---------- */
      var POS = { app: { x: 110, y: 170 }, cache: { x: 430, y: 70 }, db: { x: 430, y: 270 } };
      function nodeBox(id, label, cat, lines, color, warn) {
        var p = POS[id];
        var c = warn ? 'var(--warn)' : color;
        var s = '<g><rect x="' + (p.x - 95) + '" y="' + (p.y - 45) + '" width="190" height="90" rx="6" style="fill:color-mix(in srgb, ' + c + ' 7%, var(--surface));stroke:' + c + '" stroke-width="' + (warn ? 1.75 : 1.25) + '"/>';
        s += '<text x="' + (p.x - 80) + '" y="' + (p.y - 22) + '" fill="var(--muted)" font-size="9.5" font-family="var(--mono)" letter-spacing="0.08em">' + cat + '</text>';
        s += '<text x="' + (p.x - 80) + '" y="' + (p.y - 4) + '" fill="var(--text)" font-weight="600" font-size="14">' + label + '</text>';
        lines.forEach(function (l, i) { s += '<text x="' + (p.x - 80) + '" y="' + (p.y + 22 + i * 18) + '" fill="var(--text-2)" font-size="12.5" font-family="var(--mono)">' + SD.esc(l) + '</text>'; });
        return s + '</g>';
      }
      function renderWrite(packet) {
        var cacheLines = ws.cache.x == null ? ['(vazio)'] : ['x = ' + ws.cache.x + (ws.dirty ? ' · sujo' : '')];
        var stale = ws.cache.x != null && ws.cache.x !== ws.db.x;
        var s = '<svg viewBox="0 0 640 340">';
        s += '<line x1="200" y1="150" x2="335" y2="85" stroke="var(--muted)" stroke-width="1"/>';
        s += '<line x1="200" y1="190" x2="335" y2="255" stroke="var(--muted)" stroke-width="1"/>';
        s += '<line x1="430" y1="115" x2="430" y2="225" stroke="var(--muted)" stroke-width="1"/>';
        s += nodeBox('app', 'Aplicação', 'COMPUTAÇÃO', ['web server'], 'var(--c-compute)');
        s += nodeBox('cache', 'Cache (Redis)', 'DADOS · MEMÓRIA', cacheLines, 'var(--c-data)', false);
        s += nodeBox('db', 'Banco de dados', 'DADOS · DISCO', ['x = ' + ws.db.x], 'var(--c-data)', stale);
        if (stale) s += '<text x="535" y="275" fill="var(--warn)" font-size="11" font-family="var(--mono)">banco ≠ cache</text>';
        if (packet) {
          s += '<circle cx="' + packet.x.toFixed(1) + '" cy="' + packet.y.toFixed(1) + '" r="5" fill="var(--accent)"/>';
          s += '<text x="' + (packet.x + 12).toFixed(1) + '" y="' + (packet.y - 8).toFixed(1) + '" fill="var(--accent)" font-size="11.5" font-family="var(--mono)" paint-order="stroke" stroke="var(--surface)" stroke-width="4">' + SD.esc(packet.label) + '</text>';
        }
        s += '</svg>';
        $('#w-svg').innerHTML = s;
      }
      function wlog(html, cls) {
        var el = $('#w-log');
        var d = document.createElement('div');
        d.innerHTML = (cls ? '<span class="' + cls + '">' : '<span>') + html + '</span>';
        el.insertBefore(d, el.firstChild);
        while (el.children.length > 30) el.removeChild(el.lastChild);
      }
      function anchor(from, to) {
        var a = POS[from], b = POS[to];
        return { x1: a.x + (b.x - a.x) * 0.3, y1: a.y + (b.y - a.y) * 0.3, x2: a.x + (b.x - a.x) * 0.7, y2: a.y + (b.y - a.y) * 0.7 };
      }
      function play(steps) {
        if (ws.busy) return;
        ws.busy = true;
        var i = 0;
        function next() {
          if (ws.cancelled) return;
          if (i >= steps.length) { ws.busy = false; renderWrite(); return; }
          var s = steps[i++];
          if (!s.from) { if (s.apply) s.apply(); if (s.log) wlog(s.log, s.cls); renderWrite(); next(); return; }
          var a = anchor(s.from, s.to);
          var t0 = performance.now(), dur = 650;
          function frame(t) {
            if (ws.cancelled) return;
            var k = Math.min(1, (t - t0) / dur);
            renderWrite({ x: a.x1 + (a.x2 - a.x1) * k, y: a.y1 + (a.y2 - a.y1) * k, label: s.label });
            if (k < 1) ws.raf = requestAnimationFrame(frame);
            else { if (s.apply) s.apply(); if (s.log) wlog(s.log, s.cls); renderWrite(); ws.raf = requestAnimationFrame(function () { next(); }); }
          }
          ws.raf = requestAnimationFrame(frame);
        }
        next();
      }
      function readSteps() {
        var hit = ws.cache.x != null;
        if (ws.strat === 'aside') {
          if (hit) return [{ from: 'app', to: 'cache', label: 'GET x' }, { from: 'cache', to: 'app', label: 'x=' + ws.cache.x, log: 'Cache HIT: x = ' + ws.cache.x + ' (rápido, sem tocar no banco)', cls: 'ok-text' }];
          return [{ from: 'app', to: 'cache', label: 'GET x' }, { from: 'cache', to: 'app', label: 'miss', log: 'Cache MISS', cls: 'bad-text' },
            { from: 'app', to: 'db', label: 'SELECT x' }, { from: 'db', to: 'app', label: 'x=' + ws.db.x, log: 'Banco retornou x = ' + ws.db.x },
            { from: 'app', to: 'cache', label: 'SET x', apply: function () { ws.cache.x = ws.db.x; }, log: 'Aplicação popula o cache (lazy loading)' }];
        }
        if (hit) return [{ from: 'app', to: 'cache', label: 'GET x' }, { from: 'cache', to: 'app', label: 'x=' + ws.cache.x, log: 'Cache HIT: x = ' + ws.cache.x + (ws.dirty ? ' (valor ainda não está no banco)' : ''), cls: 'ok-text' }];
        return [{ from: 'app', to: 'cache', label: 'GET x', log: 'Cache MISS — o próprio cache busca no banco (read-through)', cls: 'bad-text' },
          { from: 'cache', to: 'db', label: 'load x' }, { from: 'db', to: 'cache', label: 'x=' + ws.db.x, apply: function () { ws.cache.x = ws.db.x; ws.dirty = false; } },
          { from: 'cache', to: 'app', label: 'x=' + ws.db.x, log: 'Retornado x = ' + ws.db.x }];
      }
      function writeSteps() {
        var v = ws.nextVal++;
        if (ws.strat === 'aside') {
          return [{ from: 'app', to: 'db', label: 'UPDATE x=' + v, apply: function () { ws.db.x = v; }, log: 'Banco atualizado: x = ' + v },
            { from: 'app', to: 'cache', label: 'DEL x', apply: function () { delete ws.cache.x; }, log: 'Chave invalidada no cache (a próxima leitura repopula)' }];
        }
        if (ws.strat === 'through') {
          return [{ from: 'app', to: 'cache', label: 'SET x=' + v, apply: function () { ws.cache.x = v; } },
            { from: 'cache', to: 'db', label: 'UPDATE x=' + v, apply: function () { ws.db.x = v; }, log: 'Cache grava no banco de forma síncrona' },
            { from: 'db', to: 'cache', label: 'ok' }, { from: 'cache', to: 'app', label: 'ok', log: 'Escrita confirmada: cache e banco consistentes (x = ' + v + ')', cls: 'ok-text' }];
        }
        return [{ from: 'app', to: 'cache', label: 'SET x=' + v, apply: function () { ws.cache.x = v; ws.dirty = true; } },
          { from: 'cache', to: 'app', label: 'ok', log: 'Confirmado imediatamente. x = ' + v + ' está só no cache (sujo). Banco ainda tem ' + ws.db.x, cls: 'warn-text' }];
      }
      function renderStratDesc() { $('#w-desc').textContent = STRATS[ws.strat].desc; $('#w-flush').disabled = ws.strat !== 'back'; }
      $('#w-strat').addEventListener('change', function (e) { ws.strat = e.target.value; resetWrite(); });
      $('#w-read').addEventListener('click', function () { if (!ws.busy) play(readSteps()); });
      $('#w-write').addEventListener('click', function () { if (!ws.busy) play(writeSteps()); });
      $('#w-flush').addEventListener('click', function () {
        if (ws.busy) return;
        if (!ws.dirty) { wlog('Nada sujo para gravar.'); return; }
        var v = ws.cache.x;
        play([{ from: 'cache', to: 'db', label: 'flush x=' + v, apply: function () { ws.db.x = v; ws.dirty = false; }, log: 'Flush assíncrono: banco agora tem x = ' + v, cls: 'ok-text' }]);
      });
      $('#w-expire').addEventListener('click', function () {
        if (ws.busy) return;
        if (ws.dirty) { wlog('Em write-back, itens sujos são gravados antes de expirar.', 'warn-text'); ws.db.x = ws.cache.x; ws.dirty = false; }
        delete ws.cache.x; wlog('TTL expirou: chave removida do cache.'); renderWrite();
      });
      $('#w-crash').addEventListener('click', function () {
        if (ws.busy) return;
        if (ws.dirty) wlog('Cache caiu com dado sujo: o valor x = ' + ws.cache.x + ' foi PERDIDO. O banco ficou com ' + ws.db.x + '.', 'bad-text');
        else wlog('Cache caiu, mas o banco tem tudo — só perdemos desempenho até o cache aquecer de novo.', 'ok-text');
        ws.cache = {}; ws.dirty = false; renderWrite();
      });
      function resetWrite() {
        if (ws.raf) cancelAnimationFrame(ws.raf);
        ws.cache = {}; ws.db = { x: 1 }; ws.dirty = false; ws.busy = false; ws.nextVal = 2;
        $('#w-log').innerHTML = '';
        renderStratDesc();
        renderWrite();
      }
      $('#w-reset').addEventListener('click', resetWrite);

      root.querySelector('.tabs').addEventListener('click', function (e) {
        var b = e.target.closest('button[data-tab]');
        if (!b) return;
        SD.$$('.tabs button', root).forEach(function (x) { x.classList.toggle('active', x === b); });
        $('#c-evict').classList.toggle('hidden', b.dataset.tab !== 'evict');
        $('#c-write').classList.toggle('hidden', b.dataset.tab !== 'write');
      });

      resetEvict();
      resetWrite();
      return function () { stopRun(); ws.cancelled = true; if (ws.raf) cancelAnimationFrame(ws.raf); };
    }
  };
})();
