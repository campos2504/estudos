/* Simulador: Encurtador de URL — base62 e hash+colisão x contador */
(function () {
  'use strict';
  var SD = window.SD;
  var ALPHA = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var SAMPLE_HOSTS = ['exemplo.com.br', 'loja.com', 'blog.dev', 'noticias.net', 'docs.io', 'meusite.org'];
  var SAMPLE_PATHS = ['produtos', 'artigos', 'categoria', 'busca', 'usuarios', 'videos', 'eventos'];

  function encode(n) {
    if (n === 0) return { s: '0', steps: [[0, 0, 0, '0']] };
    var steps = [], s = '';
    while (n > 0) {
      var q = Math.floor(n / 62), r = n % 62;
      steps.push([n, q, r, ALPHA[r]]);
      s = ALPHA[r] + s;
      n = q;
    }
    return { s: s, steps: steps };
  }
  function decode(str) {
    var total = 0, steps = [];
    for (var i = 0; i < str.length; i++) {
      var v = ALPHA.indexOf(str[i]);
      if (v < 0) return null;
      var pow = str.length - 1 - i;
      total += v * Math.pow(62, pow);
      steps.push([str[i], v, pow]);
    }
    return { n: total, steps: steps };
  }

  window.SD_SIMS['url-shortener'] = {
    title: 'Encurtador de URL',
    ch: 'encurtador',
    desc: 'Codifique e decodifique base62 passo a passo e compare hash + resolução de colisão com contador + base62.',
    mount: function (root) {
      var st = { hashLen: 2, hashTable: {}, hashRows: [], counter: 100000, ctrRows: [], ctrByLong: {}, lookups: 0, collisions: 0 };

      root.innerHTML =
        '<div class="grid c2">' +
        '<div class="card"><h4 class="eyebrow-h">Base62 · codificar</h4><div class="row"><input type="number" id="us-num" value="11157" min="0" style="flex:1"><button class="btn primary" id="us-enc">Codificar</button></div>' +
        '<div id="us-encout" class="mt"></div></div>' +
        '<div class="card"><h4 class="eyebrow-h">Base62 · decodificar</h4><div class="row"><input type="text" id="us-str" value="2TX" style="flex:1"><button class="btn primary" id="us-dec">Decodificar</button></div>' +
        '<div id="us-decout" class="mt"></div></div></div>' +
        '<div class="card mt"><h4 class="eyebrow-h">Tamanho do alias</h4><h3>Quantos caracteres são necessários?</h3><label class="field">Tamanho do alias: <span class="val" id="us-lenv">7</span><input type="range" id="us-len" min="1" max="10" value="7"></label><div id="us-cap" class="mt"></div></div>' +
        '<div class="card mt"><h4 class="eyebrow-h">Geração de alias</h4><h3>Hash com resolução de colisão x contador + base62</h3>' +
        '<div class="row"><input type="text" id="us-url" placeholder="https://exemplo.com/um/caminho/bem/longo" style="flex:1;min-width:220px"><button class="btn primary" id="us-add">Encurtar</button><button class="btn" id="us-rand">+15 URLs aleatórias</button><button class="btn ghost" id="us-clear">Limpar</button></div>' +
        '<label class="field mt">Caracteres do hash usados (hex do CRC32): <span class="val" id="us-hlv">2</span><input type="range" id="us-hl" min="1" max="7" value="2"><span class="small muted">Com poucos caracteres o espaço é pequeno e as colisões aparecem rápido (o livro usa 7).</span></label>' +
        '<div class="kpis"><div class="kpi bad"><b id="us-col">0</b><small>colisões resolvidas (hash)</small></div><div class="kpi warn"><b id="us-look">0</b><small>consultas ao banco/Bloom (hash)</small></div><div class="kpi ok"><b id="us-ctrn">0</b><small>colisões (contador): sempre 0</small></div></div>' +
        '<div class="grid c2"><div><h4 class="eyebrow-h">Abordagem 1 · hash + colisão</h4><div class="table-wrap" id="us-htab"></div></div>' +
        '<div><h4 class="eyebrow-h">Abordagem 2 · ID único → base62</h4><div class="table-wrap" id="us-ctab"></div></div></div>' +
        '<div class="callout small">Na abordagem 1, se o alias já existe para <b>outra</b> URL, concatena-se uma string predefinida e refaz-se o hash, até achar um alias livre. Cada tentativa exige consultar o banco — um <b>Bloom filter</b> torna isso barato. Na abordagem 2 não há colisão, mas os aliases são sequenciais (previsíveis) e dependem de um gerador de IDs distribuído.</div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function doEnc() {
        var n = Math.floor(Number($('#us-num').value));
        if (!(n >= 0) || n > Number.MAX_SAFE_INTEGER) { $('#us-encout').innerHTML = '<p class="bad-text">Número inválido.</p>'; return; }
        var r = encode(n);
        $('#us-encout').innerHTML = '<div class="table-wrap"><table><tr><th>n</th><th>n ÷ 62</th><th>resto</th><th>char</th></tr>' +
          r.steps.map(function (s) { return '<tr><td class="mono">' + SD.fmt(s[0], 0) + '</td><td class="mono">' + SD.fmt(s[1], 0) + '</td><td class="mono">' + s[2] + '</td><td class="mono"><b>' + s[3] + '</b></td></tr>'; }).join('') +
          '</table></div><p>Lendo os restos de baixo para cima: <code>' + r.s + '</code></p>';
      }
      function doDec() {
        var s = $('#us-str').value.trim();
        var r = decode(s);
        if (!s || !r) { $('#us-decout').innerHTML = '<p class="bad-text">Use apenas 0-9, a-z, A-Z.</p>'; return; }
        $('#us-decout').innerHTML = '<div class="table-wrap"><table><tr><th>char</th><th>valor</th><th>× 62^k</th></tr>' +
          r.steps.map(function (x) { return '<tr><td class="mono"><b>' + x[0] + '</b></td><td class="mono">' + x[1] + '</td><td class="mono">' + x[1] + ' × 62^' + x[2] + ' = ' + SD.fmt(x[1] * Math.pow(62, x[2]), 0) + '</td></tr>'; }).join('') +
          '</table></div><p>Soma: <code>' + SD.fmt(r.n, 0) + '</code>' + (r.n > Number.MAX_SAFE_INTEGER ? ' <span class="warn-text">(acima da precisão segura do JS)</span>' : '') + '</p>';
      }
      function renderCap() {
        var n = +$('#us-len').value;
        $('#us-lenv').textContent = n;
        var cap = Math.pow(62, n);
        var need = 365e9;
        $('#us-cap').innerHTML = '<span class="mono">62^' + n + ' = <b>' + SD.fmtBig(cap) + '</b></span> aliases possíveis. ' +
          (cap >= need ? '<span class="pill ok">cobre 365 bilhões de URLs (100 mi/dia por 10 anos)</span>' : '<span class="pill bad">insuficiente para 365 bilhões de URLs</span>');
      }
      function shortenHash(url) {
        if (st.hashTable['L:' + url]) return { short: st.hashTable['L:' + url], tries: 0, existing: true };
        var tries = 0, cand, salt = '';
        while (true) {
          tries++;
          st.lookups++;
          cand = SD.crc32(url + salt).toString(16).padStart(8, '0').slice(0, st.hashLen);
          if (!st.hashTable['S:' + cand]) break;
          st.collisions++;
          salt += '#';
          if (tries > 300) return null;
        }
        st.hashTable['S:' + cand] = url;
        st.hashTable['L:' + url] = cand;
        return { short: cand, tries: tries };
      }
      function shortenCounter(url) {
        if (st.ctrByLong[url]) return { short: st.ctrByLong[url].short, id: st.ctrByLong[url].id, existing: true };
        var id = st.counter++;
        var s = encode(id).s;
        st.ctrByLong[url] = { short: s, id: id };
        return { short: s, id: id };
      }
      function add(url) {
        url = url.trim();
        if (!url) return;
        var h = shortenHash(url);
        if (!h) { SD.toast('Espaço de hash esgotado. Aumente o tamanho.'); return; }
        var c = shortenCounter(url);
        if (!h.existing) st.hashRows.unshift({ url: url, short: h.short, tries: h.tries });
        if (!c.existing) st.ctrRows.unshift({ url: url, short: c.short, id: c.id });
        if (h.existing) SD.toast('URL já encurtada; o alias existente foi devolvido');
        render();
      }
      function render() {
        $('#us-col').textContent = st.collisions;
        $('#us-look').textContent = st.lookups;
        $('#us-ctrn').textContent = 0;
        $('#us-htab').innerHTML = '<table><tr><th>URL longa</th><th>alias</th><th>tentativas</th></tr>' + (st.hashRows.slice(0, 25).map(function (r) {
          return '<tr><td class="small" style="word-break:break-all">' + SD.esc(r.url) + '</td><td class="mono"><b>' + r.short + '</b></td><td>' + (r.tries > 1 ? '<span class="pill bad">' + r.tries + ' · colisão</span>' : '<span class="mono">1</span>') + '</td></tr>';
        }).join('') || '<tr><td colspan="3" class="muted">Nenhuma URL ainda</td></tr>') + '</table>';
        $('#us-ctab').innerHTML = '<table><tr><th>URL longa</th><th>ID</th><th>alias</th></tr>' + (st.ctrRows.slice(0, 25).map(function (r) {
          return '<tr><td class="small" style="word-break:break-all">' + SD.esc(r.url) + '</td><td class="mono">' + r.id + '</td><td class="mono"><b>' + r.short + '</b></td></tr>';
        }).join('') || '<tr><td colspan="3" class="muted">Nenhuma URL ainda</td></tr>') + '</table>';
      }
      function clear() { st.hashTable = {}; st.hashRows = []; st.ctrRows = []; st.ctrByLong = {}; st.counter = 100000; st.lookups = 0; st.collisions = 0; render(); }

      $('#us-enc').addEventListener('click', doEnc);
      $('#us-dec').addEventListener('click', doDec);
      $('#us-num').addEventListener('keydown', function (e) { if (e.key === 'Enter') doEnc(); });
      $('#us-str').addEventListener('keydown', function (e) { if (e.key === 'Enter') doDec(); });
      $('#us-len').addEventListener('input', renderCap);
      $('#us-add').addEventListener('click', function () { add($('#us-url').value); $('#us-url').value = ''; });
      $('#us-url').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#us-add').click(); });
      $('#us-rand').addEventListener('click', function () {
        for (var i = 0; i < 15; i++) add('https://' + SD.pick(SAMPLE_HOSTS) + '/' + SD.pick(SAMPLE_PATHS) + '/' + Math.random().toString(36).slice(2, 10) + '?ref=' + SD.randInt(1, 999));
      });
      $('#us-clear').addEventListener('click', clear);
      $('#us-hl').addEventListener('input', function (e) { st.hashLen = +e.target.value; $('#us-hlv').textContent = st.hashLen; clear(); });
      doEnc(); doDec(); renderCap(); render();
      return null;
    }
  };
})();
