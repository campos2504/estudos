/* Simulador: algoritmos de Rate Limiting em tempo real */
(function () {
  'use strict';
  var SD = window.SD;
  var SPAN = 20; // segundos visíveis na linha do tempo

  var ALGOS = {
    token: {
      name: 'Token bucket',
      p1: { label: 'Capacidade do balde', min: 1, max: 20, step: 1, def: 5 },
      p2: { label: 'Reabastecimento (tokens/s)', min: 0.5, max: 10, step: 0.5, def: 1 },
      info: 'Tokens entram a uma taxa fixa até a capacidade. Cada requisição gasta 1 token. Permite rajadas até o tamanho do balde.',
      create: function (C, r) {
        return {
          tokens: C, last: 0,
          refill: function (now) { this.tokens = Math.min(C, this.tokens + (now - this.last) * r); this.last = now; },
          allow: function (now) { this.refill(now); if (this.tokens >= 1) { this.tokens -= 1; return true; } return false; },
          tick: function (now) { this.refill(now); },
          view: function () {
            var pct = this.tokens / C;
            var s = '<svg viewBox="0 0 360 170"><path d="M110,20 L130,150 L230,150 L250,20" fill="none" stroke="var(--border-strong)" stroke-width="1.5"/>';
            var h = 128 * pct;
            var xl = 131 - 20 * (h / 130), xr = 229 + 20 * (h / 130);
            s += '<path d="M' + xl.toFixed(1) + ',' + (148 - h).toFixed(1) + ' L131,148 L229,148 L' + xr.toFixed(1) + ',' + (148 - h).toFixed(1) + ' Z" fill="var(--accent-soft)"/>';
            var n = Math.floor(this.tokens);
            for (var i = 0; i < Math.min(n, 20); i++) {
              var col = i % 5, row = Math.floor(i / 5);
              s += '<circle cx="' + (145 + col * 18) + '" cy="' + (136 - row * 18) + '" r="6.5" fill="none" stroke="var(--accent)" stroke-width="1.5"/>';
            }
            s += '<text x="180" y="12" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">+' + r + ' token/s ↓</text>';
            s += '<text x="282" y="90" fill="var(--text)" font-size="22" font-weight="500" font-family="var(--mono)">' + this.tokens.toFixed(1) + '</text><text x="282" y="110" fill="var(--muted)" font-size="11" font-family="var(--mono)">/ ' + C + ' tokens</text></svg>';
            return s;
          }
        };
      }
    },
    leaky: {
      name: 'Leaking bucket',
      p1: { label: 'Tamanho da fila', min: 1, max: 20, step: 1, def: 5 },
      p2: { label: 'Vazão (req/s processadas)', min: 0.5, max: 10, step: 0.5, def: 1 },
      info: 'Requisições entram numa fila FIFO e saem a uma taxa constante. Fila cheia → descarta. A vazão para o backend é estável.',
      create: function (C, r) {
        return {
          queue: [], last: 0, acc: 0, processed: 0,
          tick: function (now) {
            this.acc += (now - this.last) * r; this.last = now;
            while (this.acc >= 1 && this.queue.length) { this.queue.shift(); this.acc -= 1; this.processed++; }
            if (!this.queue.length) this.acc = Math.min(this.acc, 1);
          },
          allow: function (now) { this.tick(now); if (this.queue.length < C) { this.queue.push(now); return true; } return false; },
          view: function () {
            var s = '<svg viewBox="0 0 420 170">';
            var w = Math.min(34, 300 / C);
            for (var i = 0; i < C; i++) {
              var filled = i < this.queue.length;
              s += '<rect x="' + (30 + i * (w + 3)) + '" y="60" width="' + w + '" height="44" rx="4" fill="' + (filled ? 'var(--accent-soft)' : 'transparent') + '" stroke="' + (filled ? 'var(--accent)' : 'var(--border-strong)') + '"/>';
            }
            s += '<text x="30" y="40" fill="var(--muted)" font-size="11" font-family="var(--mono)">entrada →  fila FIFO (' + this.queue.length + '/' + C + ')  → saída a ' + r + '/s</text>';
            s += '<text x="30" y="140" fill="var(--text-2)" font-size="13">Processadas pelo backend: <tspan font-weight="600" fill="var(--text)" font-family="var(--mono)">' + this.processed + '</tspan></text></svg>';
            return s;
          }
        };
      }
    },
    fixed: {
      name: 'Fixed window counter',
      p1: { label: 'Limite por janela', min: 1, max: 20, step: 1, def: 5 },
      p2: { label: 'Tamanho da janela (s)', min: 1, max: 10, step: 1, def: 5 },
      info: 'Um contador por janela fixa. Simples, mas um pico na borda entre janelas pode permitir até 2× o limite em pouco tempo.',
      windows: true,
      create: function (L, W) {
        return {
          start: 0, count: 0,
          roll: function (now) { var ws = Math.floor(now / W) * W; if (ws !== this.start) { this.start = ws; this.count = 0; } },
          tick: function (now) { this.roll(now); this.now = now; },
          allow: function (now) { this.roll(now); if (this.count < L) { this.count++; return true; } return false; },
          view: function () {
            var el = ((this.now || 0) - this.start) / W;
            var s = '<svg viewBox="0 0 420 170">';
            s += '<text x="20" y="30" fill="var(--muted)" font-size="11" font-family="var(--mono)">Janela atual: ' + this.start.toFixed(0) + 's – ' + (this.start + W).toFixed(0) + 's</text>';
            s += '<rect x="20" y="42" width="380" height="4" rx="2" fill="var(--border)"/><rect x="20" y="42" width="' + (380 * el).toFixed(1) + '" height="4" rx="2" fill="var(--accent)"/>';
            s += '<text x="20" y="90" fill="var(--muted)" font-size="11" font-family="var(--mono)">Contador</text>';
            s += '<rect x="20" y="100" width="380" height="22" rx="4" fill="var(--surface-2)"/><rect x="20" y="100" width="' + (380 * this.count / L).toFixed(1) + '" height="22" rx="4" fill="' + (this.count >= L ? 'var(--bad)' : 'var(--ok)') + '" opacity="0.75"/>';
            s += '<text x="210" y="116" text-anchor="middle" fill="var(--text)" font-weight="500" font-size="13" font-family="var(--mono)">' + this.count + ' / ' + L + '</text></svg>';
            return s;
          }
        };
      }
    },
    log: {
      name: 'Sliding window log',
      p1: { label: 'Limite na janela', min: 1, max: 20, step: 1, def: 5 },
      p2: { label: 'Tamanho da janela (s)', min: 1, max: 10, step: 1, def: 5 },
      info: 'Guarda o timestamp de cada requisição aceita; remove os mais antigos que a janela e conta. Preciso, porém usa mais memória. (Na versão do livro, até os timestamps rejeitados ficam no log.)',
      create: function (L, W) {
        return {
          log: [],
          clean: function (now) { while (this.log.length && this.log[0] <= now - W) this.log.shift(); },
          tick: function (now) { this.clean(now); this.now = now; },
          allow: function (now) { this.clean(now); if (this.log.length < L) { this.log.push(now); return true; } return false; },
          view: function () {
            var now = this.now || 0;
            var s = '<svg viewBox="0 0 420 170"><text x="20" y="30" fill="var(--muted)" font-size="11" font-family="var(--mono)">Janela móvel: (' + Math.max(0, now - W).toFixed(1) + 's, ' + now.toFixed(1) + 's]</text>';
            s += '<line x1="20" y1="90" x2="400" y2="90" stroke="var(--border-strong)" stroke-width="1"/>';
            this.log.forEach(function (t) {
              var x = 20 + (1 - (now - t) / W) * 380;
              s += '<line x1="' + x.toFixed(1) + '" y1="72" x2="' + x.toFixed(1) + '" y2="108" stroke="var(--ok)" stroke-width="2"/>';
            });
            s += '<text x="20" y="140" fill="var(--text-2)" font-size="13">Timestamps no log: <tspan font-weight="500" fill="var(--text)" font-family="var(--mono)">' + this.log.length + ' / ' + L + '</tspan></text></svg>';
            return s;
          }
        };
      }
    },
    counter: {
      name: 'Sliding window counter',
      p1: { label: 'Limite na janela', min: 1, max: 20, step: 1, def: 5 },
      p2: { label: 'Tamanho da janela (s)', min: 1, max: 10, step: 1, def: 5 },
      info: 'Estimativa = atual + anterior × (fração da janela anterior que ainda se sobrepõe). Suaviza picos e usa pouca memória.',
      windows: true,
      create: function (L, W) {
        return {
          start: 0, cur: 0, prev: 0,
          roll: function (now) {
            var ws = Math.floor(now / W) * W;
            if (ws !== this.start) { this.prev = ws - this.start === W ? this.cur : 0; this.cur = 0; this.start = ws; }
          },
          est: function (now) { var ov = 1 - (now - this.start) / W; return this.cur + this.prev * ov; },
          tick: function (now) { this.roll(now); this.now = now; },
          allow: function (now) { this.roll(now); if (this.est(now) < L) { this.cur++; return true; } return false; },
          view: function () {
            var now = this.now || 0;
            var ov = 1 - (now - this.start) / W;
            var e = this.est(now);
            var s = '<svg viewBox="0 0 420 170">';
            function bar(y, label, v, col) {
              return '<text x="20" y="' + (y - 6) + '" fill="var(--muted)" font-size="11">' + label + '</text><rect x="20" y="' + y + '" width="380" height="16" rx="3" fill="var(--surface-2)"/><rect x="20" y="' + y + '" width="' + Math.min(380, 380 * v / L).toFixed(1) + '" height="16" rx="3" fill="' + col + '" opacity="0.75"/><text x="396" y="' + (y + 12) + '" text-anchor="end" fill="var(--text)" font-size="11" font-weight="500" font-family="var(--mono)">' + v.toFixed(1) + '</text>';
            }
            s += bar(24, 'Janela anterior (' + this.prev + ' req) × sobreposição ' + Math.round(ov * 100) + '%', this.prev * ov, 'var(--muted)');
            s += bar(74, 'Janela atual', this.cur, 'var(--accent)');
            s += bar(124, 'Estimativa na janela móvel (limite ' + L + ')', e, e >= L ? 'var(--bad)' : 'var(--ok)');
            s += '</svg>';
            return s;
          }
        };
      }
    }
  };

  window.SD_SIMS['rate-limiter'] = {
    title: 'Rate Limiter',
    ch: 'rate-limiter',
    desc: 'Cinco algoritmos em tempo real: envie requisições, dispare rajadas e veja aceitas x rejeitadas (429).',
    mount: function (root) {
      var st = { algo: 'token', p1: 5, p2: 1, events: [], ok: 0, rej: 0, auto: false, rate: 3, t0: performance.now(), limiter: null, acc: 0, lastTick: 0 };
      function now() { return (performance.now() - st.t0) / 1000; }

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Algoritmo</h4><select id="rl-algo" style="width:100%">' +
        Object.keys(ALGOS).map(function (k) { return '<option value="' + k + '">' + ALGOS[k].name + '</option>'; }).join('') + '</select>' +
        '<p class="small muted mt" id="rl-info"></p></div>' +
        '<div class="card flat"><h4>Parâmetros</h4><label class="field"><span id="rl-p1l"></span><input type="range" id="rl-p1"><span class="val" id="rl-p1v"></span></label>' +
        '<label class="field mt"><span id="rl-p2l"></span><input type="range" id="rl-p2"><span class="val" id="rl-p2v"></span></label></div>' +
        '<div class="card flat"><h4>Tráfego</h4><div class="row"><button class="btn primary" id="rl-one">Enviar requisição</button><button class="btn" id="rl-burst">Rajada ×10</button></div>' +
        '<label class="check mt"><input type="checkbox" id="rl-auto"> Tráfego automático</label>' +
        '<label class="field mt"><span>Taxa automática: <b id="rl-ratev" class="num">3</b> req/s</span><input type="range" id="rl-rate" min="0.5" max="20" step="0.5" value="3"></label>' +
        '<button class="btn ghost sm mt" id="rl-reset">Reiniciar</button></div>' +
        '</div><div class="sim-stage">' +
        '<div class="kpis"><div class="kpi ok"><b id="rl-ok">0</b><small>aceitas (200)</small></div><div class="kpi bad"><b id="rl-rej">0</b><small>rejeitadas (429)</small></div><div class="kpi"><b id="rl-pct">—</b><small>taxa de aceitação (últimos 10 s)</small></div></div>' +
        '<h4>Estado do algoritmo</h4><div id="rl-viz"></div><h4 class="mt">Linha do tempo · últimos ' + SPAN + ' s</h4><div id="rl-tl"></div>' +
        '<div class="legend"><span><i style="background:var(--ok)"></i>aceita</span><span><i style="background:var(--bad)"></i>rejeitada 429</span><span><i style="background:var(--accent)"></i>início de janela fixa</span></div>' +
        '<div class="log mt" id="rl-log"></div>' +
        '<div class="callout accent mt small"><b>Experimente:</b> no <b>fixed window</b>, espere o fim de uma janela, dispare uma rajada logo antes e outra logo depois — passam até 2× o limite. No <b>token bucket</b>, deixe o balde encher e dispare uma rajada.</div>' +
        '</div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function setupParams() {
        var a = ALGOS[st.algo];
        [['p1', a.p1], ['p2', a.p2]].forEach(function (pp) {
          var el = $('#rl-' + pp[0]);
          el.min = pp[1].min; el.max = pp[1].max; el.step = pp[1].step; el.value = pp[1].def;
          st[pp[0]] = pp[1].def;
          $('#rl-' + pp[0] + 'l').textContent = pp[1].label;
          $('#rl-' + pp[0] + 'v').textContent = pp[1].def;
        });
        $('#rl-info').textContent = a.info;
        rebuild();
      }
      function rebuild() {
        st.limiter = ALGOS[st.algo].create(st.p1, st.p2);
        var t = now();
        st.limiter.last = t;
        if (st.limiter.tick) st.limiter.tick(t);
      }
      function logLine(t, ok) {
        var el = $('#rl-log');
        var d = document.createElement('div');
        d.innerHTML = '<span class="muted">' + t.toFixed(2) + 's</span>  ' + (ok ? '<span class="ok-text">200 OK</span>' : '<span class="bad-text">429 Too Many Requests</span> <span class="muted">Retry-After</span>');
        el.insertBefore(d, el.firstChild);
        while (el.children.length > 40) el.removeChild(el.lastChild);
      }
      function send() {
        var t = now();
        var ok = st.limiter.allow(t);
        st.events.push({ t: t, ok: ok });
        if (ok) st.ok++; else st.rej++;
        logLine(t, ok);
      }
      function draw() {
        var t = now();
        if (st.limiter.tick) st.limiter.tick(t);
        $('#rl-viz').innerHTML = st.limiter.view();
        $('#rl-ok').textContent = st.ok;
        $('#rl-rej').textContent = st.rej;
        var recent = st.events.filter(function (e) { return e.t > t - 10; });
        $('#rl-pct').textContent = recent.length ? Math.round(recent.filter(function (e) { return e.ok; }).length / recent.length * 100) + '%' : '—';
        st.events = st.events.filter(function (e) { return e.t > t - SPAN - 1; });
        var W = 760, H = 130;
        var s = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
        s += '<rect x="0.5" y="0.5" width="' + (W - 1) + '" height="' + (H - 1) + '" fill="var(--bg)" stroke="var(--border)" rx="6"/>';
        var t0 = t - SPAN;
        for (var sec = Math.max(0, Math.ceil(t0)); sec <= t; sec++) {
          var x = (sec - t0) / SPAN * W;
          s += '<line x1="' + x.toFixed(1) + '" y1="0" x2="' + x.toFixed(1) + '" y2="' + H + '" stroke="var(--border)" stroke-width="' + (sec % 5 === 0 ? 1 : 0.5) + '"/>';
          if (sec % 5 === 0) s += '<text x="' + (x + 3).toFixed(1) + '" y="' + (H - 5) + '" fill="var(--muted)" font-size="10" font-family="var(--mono)">' + sec + 's</text>';
        }
        if (ALGOS[st.algo].windows) {
          var Wn = st.p2;
          for (var w = Math.ceil(t0 / Wn) * Wn; w <= t; w += Wn) {
            var xw = (w - t0) / SPAN * W;
            s += '<line x1="' + xw.toFixed(1) + '" y1="0" x2="' + xw.toFixed(1) + '" y2="' + H + '" stroke="var(--accent)" stroke-dasharray="4 4" stroke-width="1"/>';
          }
        }
        s += '<text x="8" y="40" fill="var(--muted)" font-size="10" font-family="var(--mono)">200</text><text x="8" y="90" fill="var(--muted)" font-size="10" font-family="var(--mono)">429</text>';
        st.events.forEach(function (e) {
          var x = (e.t - t0) / SPAN * W;
          if (x < 0) return;
          s += '<circle cx="' + x.toFixed(1) + '" cy="' + (e.ok ? 36 : 86) + '" r="4" fill="' + (e.ok ? 'var(--ok)' : 'var(--bad)') + '" opacity="0.85"/>';
        });
        s += '</svg>';
        $('#rl-tl').innerHTML = s;
      }
      var timer = setInterval(function () {
        var t = now();
        var dt = t - (st.lastTick || t);
        st.lastTick = t;
        if (st.auto) {
          st.acc += dt * st.rate;
          while (st.acc >= 1) { st.acc -= 1; send(); }
        }
        draw();
      }, 60);

      $('#rl-algo').addEventListener('change', function (e) { st.algo = e.target.value; setupParams(); });
      ['p1', 'p2'].forEach(function (p) {
        $('#rl-' + p).addEventListener('input', function (e) { st[p] = +e.target.value; $('#rl-' + p + 'v').textContent = e.target.value; rebuild(); });
      });
      $('#rl-one').addEventListener('click', send);
      $('#rl-burst').addEventListener('click', function () { for (var i = 0; i < 10; i++) send(); });
      $('#rl-auto').addEventListener('change', function (e) { st.auto = e.target.checked; st.acc = 0; });
      $('#rl-rate').addEventListener('input', function (e) { st.rate = +e.target.value; $('#rl-ratev').textContent = e.target.value; });
      $('#rl-reset').addEventListener('click', function () { st.events = []; st.ok = 0; st.rej = 0; $('#rl-log').innerHTML = ''; rebuild(); });
      setupParams();
      draw();
      return function () { clearInterval(timer); };
    }
  };
})();
