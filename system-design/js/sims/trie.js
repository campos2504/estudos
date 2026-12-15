/* Simulador: Autocomplete com Trie e top-k */
(function () {
  'use strict';
  var SD = window.SD;
  var DATA = [
    ['tree', 10], ['true', 35], ['try', 29], ['toy', 14], ['wish', 25], ['win', 50], ['windows', 40], ['wine', 22], ['winter', 18],
    ['wikipedia', 60], ['wifi', 33], ['java', 45], ['javascript', 55], ['jazz', 12], ['jogo', 30], ['jogos online', 20],
    ['futebol', 70], ['futebol ao vivo', 42], ['furacão', 9], ['frete grátis', 15], ['previsão do tempo', 65], ['preço do dólar', 48],
    ['prefeitura', 20], ['presente', 17], ['python', 50], ['pytorch', 18], ['pizza', 37], ['pix', 58], ['playstation', 26],
    ['placar', 31], ['system design', 40], ['sistema solar', 22], ['sql', 30], ['spotify', 44], ['sushi', 16], ['sorvete', 11],
    ['cachorro', 19], ['carro', 27], ['casa', 21], ['cartão', 25], ['cnh', 23], ['cep', 34], ['chatgpt', 80], ['chuva', 18], ['cinema', 14]
  ];

  function Node(ch) { this.ch = ch; this.children = {}; this.freq = 0; this.top = []; }

  window.SD_SIMS['trie'] = {
    title: 'Autocomplete com Trie',
    ch: 'autocomplete',
    desc: 'Digite um prefixo e veja a trie sendo percorrida, o top-k com frequências e o ganho de cachear o top-k em cada nó.',
    mount: function (root) {
      var st = { k: 5, prefix: 'wi', cached: true };
      var rootNode = new Node('');
      function insert(word, freq) {
        var n = rootNode;
        for (var i = 0; i < word.length; i++) {
          var c = word[i];
          if (!n.children[c]) n.children[c] = new Node(c);
          n = n.children[c];
        }
        n.freq += freq;
      }
      DATA.forEach(function (d) { insert(d[0], d[1]); });
      function buildTop(n, prefix) {
        var all = [];
        if (n.freq) all.push({ w: prefix, f: n.freq });
        Object.keys(n.children).sort().forEach(function (c) { all = all.concat(buildTop(n.children[c], prefix + c)); });
        all.sort(function (a, b) { return b.f - a.f || (a.w < b.w ? -1 : 1); });
        n.top = all.slice(0, st.k);
        return all.slice(0, Math.max(st.k, 10));
      }
      function rebuild() { buildTop(rootNode, ''); }
      function countSubtree(n) {
        var c = 1;
        Object.keys(n.children).forEach(function (k) { c += countSubtree(n.children[k]); });
        return c;
      }
      function find(prefix) {
        var n = rootNode, path = [rootNode];
        for (var i = 0; i < prefix.length; i++) {
          n = n.children[prefix[i]];
          if (!n) return { node: null, path: path };
          path.push(n);
        }
        return { node: n, path: path };
      }

      root.innerHTML =
        '<div class="sim-layout"><div class="sim-controls">' +
        '<div class="card flat"><h4>Busca</h4><input type="search" id="tr-in" placeholder="digite um prefixo…" style="width:100%" autocomplete="off">' +
        '<div class="small muted mt">Tente: <a href="#" data-p="w">w</a>, <a href="#" data-p="wi">wi</a>, <a href="#" data-p="pre">pre</a>, <a href="#" data-p="ja">ja</a>, <a href="#" data-p="c">c</a>, <a href="#" data-p="fut">fut</a></div>' +
        '<div id="tr-sugg" class="mt"></div><button class="btn sm mt" id="tr-search">Buscar o texto digitado (+1 frequência)</button></div>' +
        '<div class="card flat"><h4>Top-k: <span class="mono" id="tr-kv">5</span></h4><input type="range" id="tr-k" min="1" max="10" value="5">' +
        '<label class="check mt"><input type="checkbox" id="tr-cache" checked> Top-k cacheado em cada nó</label></div>' +
        '<div class="card flat"><h4>Custo da consulta</h4><div id="tr-cost"></div></div>' +
        '</div><div class="sim-stage"><div id="tr-svg"></div>' +
        '<div class="legend"><span><i style="background:var(--accent)"></i>caminho percorrido (prefixo)</span><span><i style="background:transparent;border:1.5px solid var(--s2)"></i>fim de palavra (frequência)</span><span><i style="background:var(--ok)"></i>palavra no top-k</span></div>' +
        '<div class="callout small mt">A trie é reconstruída periodicamente a partir dos logs agregados; aqui, “Buscar” atualiza na hora para você ver o top-k mudar. Com o top-k cacheado, basta achar o nó do prefixo (O(p)) e devolver a lista pronta — sem percorrer a subárvore.</div></div></div>';
      var $ = function (s) { return root.querySelector(s); };

      function render() {
        var prefix = st.prefix.toLowerCase();
        var f = find(prefix);
        var top = [];
        var visited = f.path.length;
        if (f.node) {
          top = f.node.top;
          if (!st.cached) visited = f.path.length - 1 + countSubtree(f.node);
        }
        $('#tr-sugg').innerHTML = f.node ? (top.length ? '<div class="bars">' + top.map(function (t) {
          return '<div class="bar-row" style="grid-template-columns:1fr 70px 40px"><span><b>' + SD.esc(prefix) + '</b>' + SD.esc(t.w.slice(prefix.length)) + '</span><div class="bar"><span style="width:' + (t.f / top[0].f * 100) + '%;background:var(--accent)"></span></div><span class="v">' + t.f + '</span></div>';
        }).join('') + '</div>' : '<p class="muted">Sem sugestões.</p>') : '<p class="muted">Nenhuma consulta começa com “' + SD.esc(prefix) + '”.</p>';
        $('#tr-cost').innerHTML = '<div class="kpis" style="grid-template-columns:1fr 1fr"><div class="kpi ' + (st.cached ? 'ok' : 'warn') + '"><b>' + visited + '</b><small>nós visitados</small></div>' +
          '<div class="kpi"><b>' + (f.node ? countSubtree(f.node) : 0) + '</b><small>nós na subárvore do prefixo</small></div></div>' +
          '<p class="small muted">' + (st.cached ? 'Com cache: só o caminho até o prefixo (O(p)) + lista pronta (O(1)).' : 'Sem cache: acha o prefixo (O(p)), percorre toda a subárvore (O(c)) e ordena (O(c log c)).') + '</p>';
        drawTree(f, prefix, top);
      }

      function drawTree(f, prefix, top) {
        var topSet = {};
        top.forEach(function (t) { topSet[t.w] = true; });
        var maxDepth = prefix.length === 0 ? 1 : prefix.length === 1 ? 3 : 5;
        var rowsBudget = 26;
        var rows = 0;
        // árvore visível: caminho + subárvore limitada
        function build(n, word, depth, onPath) {
          var v = { n: n, word: word, depth: depth, kids: [], more: 0, onPath: onPath };
          if (onPath && depth < prefix.length) {
            var next = n.children[prefix[depth]];
            var siblings = Object.keys(n.children).length - 1;
            if (next) v.kids.push(build(next, word + prefix[depth], depth + 1, true));
            v.more = siblings;
            if (!next) v.more = Object.keys(n.children).length;
            return v;
          }
          var rel = depth - prefix.length;
          var keys = Object.keys(n.children).sort();
          if (rel >= maxDepth) { v.more = keys.length; return v; }
          keys.forEach(function (c) {
            if (rows >= rowsBudget) { v.more++; return; }
            v.kids.push(build(n.children[c], word + c, depth + 1, false));
          });
          if (!v.kids.length) rows++;
          return v;
        }
        var tree = build(rootNode, '', 0, true);
        var y = 0, maxD = 0;
        function layout(v) {
          maxD = Math.max(maxD, v.depth);
          if (!v.kids.length) { v.y = y++; return; }
          v.kids.forEach(layout);
          v.y = (v.kids[0].y + v.kids[v.kids.length - 1].y) / 2;
        }
        layout(tree);
        var DX = 58, DY = 30, PADX = 30, PADY = 26;
        var W = PADX * 2 + (maxD + 1) * DX + 120;
        var H = PADY * 2 + Math.max(1, y) * DY;
        var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="max-height:640px">';
        var pathIdx = 0;
        function px(v) { return PADX + v.depth * DX + 14; }
        function py(v) { return PADY + v.y * DY; }
        function draw(v) {
          v.kids.forEach(function (k) {
            var on = v.onPath && k.onPath;
            s += '<path d="M' + px(v) + ',' + py(v) + ' C' + (px(v) + DX / 2) + ',' + py(v) + ' ' + (px(k) - DX / 2) + ',' + py(k) + ' ' + px(k) + ',' + py(k) + '" fill="none" stroke="' + (on ? 'var(--accent)' : 'var(--border-strong)') + '" stroke-width="' + (on ? 2 : 1) + '"/>';
            draw(k);
          });
          if (v.more) s += '<text x="' + (px(v) + 20) + '" y="' + (py(v) + 24) + '" fill="var(--muted)" font-size="10">+' + v.more + ' ramos</text>';
        }
        draw(tree);
        function nodes(v) {
          var isTop = v.n.freq && topSet[v.word];
          var fill = v.onPath ? 'var(--accent)' : isTop ? 'color-mix(in srgb, var(--ok) 22%, var(--surface))' : 'var(--surface-2)';
          var stroke = v.n.freq ? 'var(--s2)' : 'var(--border-strong)';
          var delay = v.onPath ? (pathIdx++ * 0.09) : 0;
          s += '<g style="animation: fadein .35s ease ' + delay.toFixed(2) + 's both"><circle cx="' + px(v) + '" cy="' + py(v) + '" r="11" style="fill:' + fill + '" stroke="' + stroke + '" stroke-width="' + (v.n.freq ? 2 : 1) + '"/>';
          s += '<text x="' + px(v) + '" y="' + (py(v) + 4) + '" text-anchor="middle" font-size="11.5" font-weight="500" font-family="var(--mono)" fill="' + (v.onPath ? 'var(--accent-fg)' : 'var(--text)') + '">' + (v.depth === 0 ? '∅' : SD.esc(v.n.ch === ' ' ? '␣' : v.n.ch)) + '</text>';
          if (v.n.freq && !v.kids.length) s += '<text x="' + (px(v) + 18) + '" y="' + (py(v) + 4) + '" font-size="11" fill="' + (isTop ? 'var(--ok)' : 'var(--muted)') + '">' + SD.esc(v.word) + ' (' + v.n.freq + ')</text>';
          else if (v.n.freq) s += '<text x="' + (px(v)) + '" y="' + (py(v) - 16) + '" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="var(--s2)">' + v.n.freq + '</text>';
          s += '</g>';
          v.kids.forEach(nodes);
        }
        nodes(tree);
        s += '</svg>';
        $('#tr-svg').innerHTML = s;
      }

      var inp = $('#tr-in');
      inp.value = st.prefix;
      inp.addEventListener('input', function () { st.prefix = inp.value; render(); });
      root.addEventListener('click', function (e) {
        var a = e.target.closest('a[data-p]');
        if (a) { e.preventDefault(); st.prefix = a.dataset.p; inp.value = st.prefix; render(); }
      });
      $('#tr-search').addEventListener('click', function () {
        var w = inp.value.trim().toLowerCase();
        if (!w) return;
        insert(w, 1);
        rebuild();
        SD.toast('“' + w + '” agora tem frequência ' + find(w).node.freq);
        render();
      });
      $('#tr-k').addEventListener('input', function (e) { st.k = +e.target.value; $('#tr-kv').textContent = st.k; rebuild(); render(); });
      $('#tr-cache').addEventListener('change', function (e) { st.cached = e.target.checked; render(); });
      rebuild();
      render();
      return null;
    }
  };
})();
