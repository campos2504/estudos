/* Simulador: ID Snowflake bit a bit (usa BigInt) */
(function () {
  'use strict';
  var SD = window.SD;
  var TWITTER_EPOCH = 1288834974657;
  var GROUPS = [
    { key: 'sign', name: 'Sinal', bits: 1, cls: 'g-sign' },
    { key: 'ts', name: 'Timestamp (ms desde a época)', bits: 41, cls: 'g-ts' },
    { key: 'dc', name: 'Datacenter', bits: 5, cls: 'g-dc' },
    { key: 'mc', name: 'Máquina', bits: 5, cls: 'g-mc' },
    { key: 'seq', name: 'Sequência', bits: 12, cls: 'g-seq' }
  ];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toLocalInput(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  function fmtDate(ms) {
    var d = new Date(ms);
    return d.toLocaleString('pt-BR') + '.' + String(d.getMilliseconds()).padStart(3, '0');
  }

  window.SD_SIMS['snowflake'] = {
    title: 'Snowflake ID',
    ch: 'id-unico',
    desc: 'Monte um ID de 64 bits campo a campo ou clicando nos bits, e decodifique qualquer ID de volta.',
    mount: function (root) {
      if (typeof BigInt === 'undefined') { root.innerHTML = '<div class="callout bad">Seu navegador não suporta BigInt.</div>'; return null; }
      var st = { epoch: TWITTER_EPOCH, tsMs: Date.now(), dc: 1, mc: 7, seq: 0, sign: 0 };

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Campos</h4>' +
        '<label class="field">Época customizada (ms)<input type="number" id="sf-epoch"></label>' +
        '<label class="field mt">Momento (data/hora local)<input type="datetime-local" step="1" id="sf-date"></label>' +
        '<label class="field mt">Milissegundos (0–999)<input type="number" min="0" max="999" id="sf-ms"></label>' +
        '<button class="btn sm mt" id="sf-now">Usar “agora”</button>' +
        '<label class="field mt">Datacenter ID (0–31): <span class="val" id="sf-dcv"></span><input type="range" min="0" max="31" id="sf-dc"></label>' +
        '<label class="field mt">Máquina ID (0–31): <span class="val" id="sf-mcv"></span><input type="range" min="0" max="31" id="sf-mc"></label>' +
        '<label class="field mt">Sequência (0–4095)<input type="number" min="0" max="4095" id="sf-seq"></label></div>' +
        '<div class="card flat"><h4>Decodificar um ID</h4><input type="text" id="sf-dec" placeholder="cole um ID decimal" style="width:100%"><button class="btn sm mt" id="sf-decb">Decodificar</button><p class="small bad-text" id="sf-decerr"></p></div>' +
        '</div><div class="sim-stage">' +
        '<h4>64 bits · clique para alternar um bit</h4><div class="bits" id="sf-bits"></div>' +
        '<div class="legend mt">' + GROUPS.map(function (g) { return '<span><i class="bit ' + g.cls + '" style="display:inline-block"></i>' + g.name + ' (' + g.bits + ')</span>'; }).join('') + '</div>' +
        '<div class="kpis mt"><div class="kpi" style="grid-column:span 2"><b id="sf-id" style="font-size:17px;word-break:break-all"></b><small>ID em decimal</small></div><div class="kpi"><b id="sf-hex" style="font-size:15px;word-break:break-all"></b><small>hexadecimal</small></div></div>' +
        '<div class="table-wrap" id="sf-table"></div><p id="sf-err" class="bad-text small"></p>' +
        '<h4 class="mt">Vários IDs no mesmo milissegundo</h4><div class="row"><button class="btn" id="sf-gen">Gerar 6 IDs agora</button><span class="small muted">A sequência incrementa e os IDs saem ordenados.</span></div><div class="log mt" id="sf-genlog"></div>' +
        '<div class="callout small mt" id="sf-life"></div></div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function compose() {
        var ts = BigInt(st.tsMs - st.epoch);
        return (BigInt(st.sign) << 63n) | ((ts & ((1n << 41n) - 1n)) << 22n) | (BigInt(st.dc) << 17n) | (BigInt(st.mc) << 12n) | BigInt(st.seq);
      }
      function decompose(id) {
        st.sign = Number((id >> 63n) & 1n);
        var ts = Number((id >> 22n) & ((1n << 41n) - 1n));
        st.tsMs = st.epoch + ts;
        st.dc = Number((id >> 17n) & 31n);
        st.mc = Number((id >> 12n) & 31n);
        st.seq = Number(id & 4095n);
      }
      function syncInputs() {
        $('#sf-epoch').value = st.epoch;
        $('#sf-date').value = toLocalInput(st.tsMs);
        $('#sf-ms').value = ((st.tsMs % 1000) + 1000) % 1000;
        $('#sf-dc').value = st.dc; $('#sf-dcv').textContent = st.dc;
        $('#sf-mc').value = st.mc; $('#sf-mcv').textContent = st.mc;
        $('#sf-seq').value = st.seq;
      }
      function render() {
        var err = '';
        var tsRel = st.tsMs - st.epoch;
        if (tsRel < 0) err = 'O momento é anterior à época: o timestamp relativo seria negativo.';
        else if (tsRel >= Math.pow(2, 41)) err = 'O timestamp relativo ultrapassa 41 bits (~69 anos após a época).';
        $('#sf-err').textContent = err;
        var id = compose();
        if (st.sign === 0 && tsRel < 0) id = id & ((1n << 63n) - 1n);
        var bin = id.toString(2);
        if (id < 0n) bin = '0';
        bin = bin.padStart(64, '0').slice(-64);
        var html = '', idx = 0;
        GROUPS.forEach(function (g, gi) {
          for (var b = 0; b < g.bits; b++) {
            var v = bin[idx];
            html += '<div class="bit ' + g.cls + ' ' + (v === '1' ? 'one' : 'zero') + '" data-i="' + idx + '" title="bit ' + (63 - idx) + '">' + v + '</div>';
            idx++;
          }
          if (gi < GROUPS.length - 1) html += '<div class="bitgap"></div>';
        });
        $('#sf-bits').innerHTML = html;
        $('#sf-id').textContent = id.toString();
        $('#sf-hex').textContent = '0x' + id.toString(16).padStart(16, '0');
        var rows = [
          ['Sinal', '1', st.sign, 'sempre 0 (número positivo)'],
          ['Timestamp', '41', SD.fmt(tsRel, 0) + ' ms', fmtDate(st.tsMs)],
          ['Datacenter', '5', st.dc, 'até 32 datacenters'],
          ['Máquina', '5', st.mc, 'até 32 máquinas por DC'],
          ['Sequência', '12', st.seq, 'até 4.096 IDs por ms por máquina']
        ];
        $('#sf-table').innerHTML = '<table><tr><th>Seção</th><th>Bits</th><th>Valor</th><th>Significado</th></tr>' + rows.map(function (r) {
          return '<tr><td>' + r[0] + '</td><td class="mono">' + r[1] + '</td><td class="mono">' + r[2] + '</td><td>' + r[3] + '</td></tr>';
        }).join('') + '</table>';
        $('#sf-life').innerHTML = 'Com esta época, os 41 bits de timestamp acabam em <b>' + new Date(st.epoch + Math.pow(2, 41)).toLocaleDateString('pt-BR') + '</b> (~69 anos). Época do Twitter: 04/11/2010.';
      }
      function readInputs() {
        st.epoch = parseInt($('#sf-epoch').value, 10) || 0;
        var d = new Date($('#sf-date').value);
        if (!isNaN(d.getTime())) {
          var ms = SD.clamp(parseInt($('#sf-ms').value, 10) || 0, 0, 999);
          st.tsMs = Math.floor(d.getTime() / 1000) * 1000 + ms;
        }
        st.dc = +$('#sf-dc').value; $('#sf-dcv').textContent = st.dc;
        st.mc = +$('#sf-mc').value; $('#sf-mcv').textContent = st.mc;
        st.seq = SD.clamp(parseInt($('#sf-seq').value, 10) || 0, 0, 4095);
        render();
      }
      SD.$$('input', root.querySelector('.sim-controls .card')).forEach(function (el) { el.addEventListener('input', readInputs); });
      $('#sf-now').addEventListener('click', function () { st.tsMs = Date.now(); syncInputs(); render(); });
      $('#sf-bits').addEventListener('click', function (e) {
        var b = e.target.closest('.bit');
        if (!b) return;
        var i = +b.dataset.i;
        var id = compose();
        id = id ^ (1n << BigInt(63 - i));
        id = BigInt.asUintN(64, id);
        decompose(id);
        syncInputs();
        render();
      });
      $('#sf-decb').addEventListener('click', function () {
        var v = $('#sf-dec').value.trim();
        $('#sf-decerr').textContent = '';
        if (!/^\d+$/.test(v)) { $('#sf-decerr').textContent = 'Digite apenas dígitos.'; return; }
        var id = BigInt(v);
        if (id >= (1n << 64n)) { $('#sf-decerr').textContent = 'Maior que 64 bits.'; return; }
        decompose(id);
        syncInputs();
        render();
      });
      var lastMs = -1, seq = 0;
      $('#sf-gen').addEventListener('click', function () {
        var out = [];
        var t = Date.now();
        for (var k = 0; k < 6; k++) {
          if (t === lastMs) seq = (seq + 1) & 4095; else { seq = 0; lastMs = t; }
          var id = (BigInt(t - st.epoch) << 22n) | (BigInt(st.dc) << 17n) | (BigInt(st.mc) << 12n) | BigInt(seq);
          out.push('<div><span class="mono">' + id.toString() + '</span> <span class="muted">ts=' + (t - st.epoch) + ' dc=' + st.dc + ' máq=' + st.mc + '</span> <span style="color:var(--accent)">seq=' + seq + '</span></div>');
        }
        $('#sf-genlog').innerHTML = out.join('');
      });
      syncInputs();
      render();
      return null;
    }
  };
})();
