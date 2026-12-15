/* Simulador: Load Balancer com algoritmos, pesos e health check */
(function () {
  'use strict';
  var SD = window.SD;
  var COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
  var ALG = {
    rr: { name: 'Round robin', desc: 'Um para cada, em ordem circular. Ignora capacidade e carga atual.' },
    wrr: { name: 'Weighted round robin', desc: 'Round robin proporcional ao peso (capacidade) de cada servidor (algoritmo “smooth” do Nginx).' },
    lc: { name: 'Least connections', desc: 'Envia para quem tem menos conexões ativas em relação à capacidade. Bom quando requisições têm durações diferentes.' },
    ip: { name: 'IP hash', desc: 'hash(IP do cliente) % servidores saudáveis: o mesmo cliente cai sempre no mesmo servidor (afinidade de sessão) — até o conjunto mudar.' }
  };

  window.SD_SIMS['load-balancer'] = {
    title: 'Load Balancer',
    ch: 'escalando',
    desc: 'Round robin, weighted, least connections e IP hash com servidores de capacidades diferentes, tráfego contínuo e health checks.',
    mount: function (root) {
      var st = {
        alg: 'rr', rate: 8, running: true, hcInterval: 3, lastHc: 0, rr: 0,
        servers: [2, 1, 4, 2].map(function (w, i) {
          return { name: 'S' + (i + 1), weight: w, up: true, inRot: true, active: [], handled: 0, failed: 0, cw: 0, color: COLORS[i] };
        }),
        packets: [], acc: 0, t0: performance.now(), lastT: 0, ipMap: [], total: 0, failed: 0, slow: 0, log: []
      };
      var IPS = [];
      for (var i = 0; i < 24; i++) IPS.push('10.0.' + SD.randInt(0, 9) + '.' + SD.randInt(2, 254));
      function now() { return (performance.now() - st.t0) / 1000; }
      function cap(s) { return s.weight * 3; }

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Algoritmo</h4><select id="lb-alg" style="width:100%">' +
        Object.keys(ALG).map(function (k) { return '<option value="' + k + '">' + ALG[k].name + '</option>'; }).join('') + '</select><p class="small muted mt" id="lb-desc"></p></div>' +
        '<div class="card flat"><h4>Tráfego: <span class="mono" id="lb-ratev">8</span> req/s</h4><input type="range" id="lb-rate" min="1" max="40" value="8">' +
        '<div class="row mt"><button class="btn" id="lb-pause">Pausar</button><button class="btn" id="lb-burst">+30 de uma vez</button></div></div>' +
        '<div class="card flat"><h4>Servidores (peso = capacidade)</h4><div id="lb-servers" class="stack"></div></div>' +
        '<div class="card flat"><h4>Health check a cada <span class="mono" id="lb-hcv">3</span> s</h4><input type="range" id="lb-hc" min="1" max="10" value="3">' +
        '<p class="small muted">Entre a queda e o próximo health check, o LB ainda envia tráfego ao servidor morto → erros 502.</p>' +
        '<button class="btn ghost sm" id="lb-reset">Zerar contadores</button></div>' +
        '</div><div class="sim-stage">' +
        '<div class="kpis"><div class="kpi"><b id="lb-total">0</b><small>requisições</small></div><div class="kpi bad"><b id="lb-failed">0</b><small>falhas (502)</small></div><div class="kpi warn"><b id="lb-slow">0</b><small>em servidor sobrecarregado</small></div><div class="kpi"><b id="lb-next">—</b><small>próximo health check</small></div></div>' +
        '<div id="lb-svg"></div><h4 class="mt">Distribuição acumulada</h4><div class="bars" id="lb-bars"></div>' +
        '<div id="lb-ipbox" class="mt"></div><div class="log mt" id="lb-log"></div></div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function renderServerControls() {
        $('#lb-servers').innerHTML = st.servers.map(function (s, i) {
          return '<div><div class="row between"><span class="mono"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + s.color + ';margin-right:8px"></i>' + s.name + '</span><span class="small muted">peso ' + s.weight + ' · cap. ' + cap(s) + ' conexões</span></div>' +
            '<div class="row" style="flex-wrap:nowrap"><input type="range" min="1" max="5" value="' + s.weight + '" data-w="' + i + '">' +
            '<button class="btn sm ' + (s.up ? 'bad' : 'ok') + '" data-t="' + i + '">' + (s.up ? 'Derrubar' : 'Religar') + '</button></div></div>';
        }).join('');
      }
      function log(msg, cls) {
        var el = $('#lb-log');
        var d = document.createElement('div');
        d.innerHTML = '<span class="muted">' + now().toFixed(1) + 's</span> <span class="' + (cls || '') + '">' + msg + '</span>';
        el.insertBefore(d, el.firstChild);
        while (el.children.length > 30) el.removeChild(el.lastChild);
      }
      function pick(ip) {
        var pool = st.servers.filter(function (s) { return s.inRot; });
        if (!pool.length) return null;
        if (st.alg === 'rr') { st.rr = (st.rr + 1) % pool.length; return pool[st.rr % pool.length]; }
        if (st.alg === 'wrr') {
          var total = 0, best = null;
          pool.forEach(function (s) { s.cw += s.weight; total += s.weight; if (!best || s.cw > best.cw) best = s; });
          best.cw -= total;
          return best;
        }
        if (st.alg === 'lc') {
          return pool.slice().sort(function (a, b) { return (a.active.length / a.weight) - (b.active.length / b.weight); })[0];
        }
        return pool[SD.hash32(ip) % pool.length];
      }
      function send() {
        var t = now();
        var ip = SD.pick(IPS);
        var s = pick(ip);
        st.total++;
        if (!s) { st.failed++; log('Nenhum servidor em rotação: 503', 'bad-text'); return; }
        var ok = s.up;
        var dur = 1.2 + Math.random() * 2.4;
        st.packets.push({ t: t, s: s, ok: ok });
        if (st.alg === 'ip') { st.ipMap.unshift({ ip: ip, s: s.name, ok: ok }); st.ipMap = st.ipMap.slice(0, 8); }
        if (!ok) { s.failed++; st.failed++; return; }
        if (s.active.length >= cap(s)) st.slow++;
        s.active.push(t + dur);
        s.handled++;
      }
      function healthCheck(t) {
        st.lastHc = t;
        st.servers.forEach(function (s) {
          if (s.inRot && !s.up) { s.inRot = false; log('Health check: ' + s.name + ' não respondeu → removido da rotação', 'bad-text'); }
          else if (!s.inRot && s.up) { s.inRot = true; log('Health check: ' + s.name + ' saudável → volta à rotação', 'ok-text'); }
        });
      }
      function draw() {
        var t = now();
        var W = 760, H = 420;
        var n = st.servers.length;
        var s = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
        var lbx = 260, lby = H / 2;
        var sy = function (i) { return 60 + i * ((H - 120) / (n - 1)); };
        // linhas
        st.servers.forEach(function (sv, i) {
          s += '<line x1="' + (lbx + 70) + '" y1="' + lby + '" x2="520" y2="' + sy(i) + '" stroke="' + (sv.inRot ? 'var(--muted)' : 'transparent') + '" stroke-width="1" opacity="0.6"/>';
          if (!sv.inRot) s += '<line x1="' + (lbx + 70) + '" y1="' + lby + '" x2="520" y2="' + sy(i) + '" stroke="var(--bad)" stroke-dasharray="3 5" stroke-width="1" opacity="0.6"/>';
        });
        s += '<line x1="120" y1="' + lby + '" x2="' + (lbx - 70) + '" y2="' + lby + '" stroke="var(--muted)" stroke-width="1" opacity="0.6"/>';
        // clientes e LB
        var edgeBox = 'style="fill:color-mix(in srgb, var(--c-edge) 7%, var(--surface));stroke:var(--c-edge)" stroke-width="1.25"';
        s += '<g><rect x="20" y="' + (lby - 32) + '" width="100" height="64" rx="6" ' + edgeBox + '/><text x="70" y="' + (lby - 6) + '" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="var(--mono)" letter-spacing="0.08em">BORDA</text><text x="70" y="' + (lby + 13) + '" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="600">Clientes</text></g>';
        s += '<g><rect x="' + (lbx - 70) + '" y="' + (lby - 36) + '" width="140" height="72" rx="6" ' + edgeBox + '/><text x="' + lbx + '" y="' + (lby - 10) + '" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="var(--mono)" letter-spacing="0.08em">LOAD BALANCER</text><text x="' + lbx + '" y="' + (lby + 11) + '" text-anchor="middle" fill="var(--text)" font-size="12.5" font-weight="600">' + ALG[st.alg].name + '</text></g>';
        // servidores
        st.servers.forEach(function (sv, i) {
          var y = sy(i);
          var c = cap(sv);
          var load = sv.active.length / c;
          var stroke = !sv.up ? 'var(--bad)' : load > 1 ? 'var(--warn)' : 'var(--border-strong)';
          var stColor = !sv.up ? 'var(--bad)' : load > 1 ? 'var(--warn)' : 'var(--muted)';
          var status = !sv.up ? (sv.inRot ? 'fora do ar · em rotação' : 'fora do ar · removido') : load > 1 ? 'sobrecarregado' : 'saudável';
          s += '<g opacity="' + (sv.up ? 1 : 0.8) + '"><rect x="520" y="' + (y - 38) + '" width="220" height="76" rx="6" fill="var(--surface)" stroke="' + stroke + '" stroke-width="' + (load > 1 || !sv.up ? 1.5 : 1) + '"/>';
          s += '<rect x="534" y="' + (y - 25) + '" width="7" height="7" rx="1.5" fill="' + sv.color + '"/>';
          s += '<text x="548" y="' + (y - 17) + '" fill="var(--text)" font-weight="600" font-size="13" font-family="var(--mono)">' + sv.name + '</text>';
          s += '<text x="726" y="' + (y - 17) + '" text-anchor="end" fill="' + stColor + '" font-size="10" font-family="var(--mono)">' + status + '</text>';
          s += '<rect x="534" y="' + (y - 4) + '" width="192" height="6" rx="1.5" fill="var(--surface-2)"/><rect x="534" y="' + (y - 4) + '" width="' + Math.min(192, 192 * load).toFixed(1) + '" height="6" rx="1.5" fill="' + (load > 1 ? 'var(--warn)' : sv.color) + '"/>';
          s += '<text x="534" y="' + (y + 24) + '" fill="var(--muted)" font-size="10.5" font-family="var(--mono)">ativas ' + sv.active.length + '/' + c + '</text>';
          s += '<text x="726" y="' + (y + 24) + '" text-anchor="end" fill="var(--muted)" font-size="10.5" font-family="var(--mono)">atendidas ' + sv.handled + (sv.failed ? '<tspan fill="var(--bad)"> · 502×' + sv.failed + '</tspan>' : '') + '</text></g>';
        });
        // pacotes
        st.packets.forEach(function (p) {
          var k = (t - p.t) / 0.55;
          if (k > 1) return;
          var i = st.servers.indexOf(p.s);
          var x, y;
          if (k < 0.35) { var a = k / 0.35; x = 120 + (lbx - 70 - 120) * a; y = lby; }
          else { var b = (k - 0.35) / 0.65; x = lbx + 70 + (520 - lbx - 70) * b; y = lby + (sy(i) - lby) * b; }
          s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4" fill="' + (p.ok ? p.s.color : 'var(--bad)') + '"/>';
        });
        s += '</svg>';
        $('#lb-svg').innerHTML = s;
        $('#lb-total').textContent = st.total;
        $('#lb-failed').textContent = st.failed;
        $('#lb-slow').textContent = st.slow;
        $('#lb-next').textContent = Math.max(0, st.hcInterval - (t - st.lastHc)).toFixed(1) + 's';
        var max = Math.max.apply(null, st.servers.map(function (x) { return x.handled; }).concat([1]));
        var tot = st.servers.reduce(function (a, x) { return a + x.handled; }, 0) || 1;
        var wsum = st.servers.reduce(function (a, x) { return a + x.weight; }, 0);
        $('#lb-bars').innerHTML = st.servers.map(function (x) {
          return '<div class="bar-row"><span>' + x.name + ' <small class="muted">(ideal ' + Math.round(x.weight / wsum * 100) + '%)</small></span><div class="bar"><span style="width:' + (x.handled / max * 100) + '%;background:' + x.color + '"></span></div><span class="v">' + Math.round(x.handled / tot * 100) + '%</span></div>';
        }).join('');
        $('#lb-ipbox').innerHTML = st.alg === 'ip' ? '<h4>Últimos clientes (IP → servidor)</h4><div class="seq">' + st.ipMap.map(function (m) {
          return '<span>' + m.ip + ' → <b class="' + (m.ok ? '' : 'bad-text') + '">' + m.s + '</b></span>';
        }).join('') + '</div><p class="small muted">Derrube um servidor: quando o health check o remove, o módulo muda e muitos clientes trocam de servidor (perdem a afinidade). Consistent hashing reduziria isso.</p>' : '';
      }
      var timer = setInterval(function () {
        var t = now();
        var dt = t - (st.lastT || t);
        st.lastT = t;
        if (st.running) {
          st.acc += dt * st.rate;
          while (st.acc >= 1) { st.acc -= 1; send(); }
        }
        st.servers.forEach(function (s) { s.active = s.active.filter(function (e) { return e > t; }); });
        st.packets = st.packets.filter(function (p) { return t - p.t < 0.6; });
        if (t - st.lastHc >= st.hcInterval) healthCheck(t);
        draw();
      }, 50);

      $('#lb-alg').addEventListener('change', function (e) { st.alg = e.target.value; $('#lb-desc').textContent = ALG[st.alg].desc; st.ipMap = []; });
      $('#lb-rate').addEventListener('input', function (e) { st.rate = +e.target.value; $('#lb-ratev').textContent = st.rate; });
      $('#lb-hc').addEventListener('input', function (e) { st.hcInterval = +e.target.value; $('#lb-hcv').textContent = st.hcInterval; });
      $('#lb-pause').addEventListener('click', function (e) { st.running = !st.running; e.target.textContent = st.running ? 'Pausar' : 'Retomar'; st.acc = 0; });
      $('#lb-burst').addEventListener('click', function () { for (var i = 0; i < 30; i++) send(); });
      $('#lb-reset').addEventListener('click', function () {
        st.total = 0; st.failed = 0; st.slow = 0;
        st.servers.forEach(function (s) { s.handled = 0; s.failed = 0; });
      });
      $('#lb-servers').addEventListener('input', function (e) {
        if (e.target.dataset.w == null) return;
        var s = st.servers[+e.target.dataset.w];
        s.weight = +e.target.value;
        e.target.closest('div').parentNode.querySelector('.small').textContent = 'peso ' + s.weight + ' · cap. ' + cap(s) + ' conexões';
      });
      $('#lb-servers').addEventListener('click', function (e) {
        var b = e.target.closest('button[data-t]');
        if (!b) return;
        var s = st.servers[+b.dataset.t];
        s.up = !s.up;
        if (!s.up) s.active = [];
        log(s.name + (s.up ? ' religado (aguardando health check)' : ' caiu. O LB ainda não sabe…'), s.up ? '' : 'warn-text');
        renderServerControls();
      });
      $('#lb-desc').textContent = ALG[st.alg].desc;
      renderServerControls();
      draw();
      return function () { clearInterval(timer); };
    }
  };
})();
