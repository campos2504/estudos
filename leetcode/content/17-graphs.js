window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "graphs",
  order: 17,
  title: "Grafos: DFS & BFS",
  level: "Avançado",
  icon: "🕸️",
  summary: "Modele o problema como vértices e arestas (explícitos ou um grid) e percorra com DFS (ir fundo: componentes, alcance) ou BFS (em camadas: menor caminho sem peso). Sempre com um conjunto de visitados.",
  signals: [
    "Grid de células com vizinhos (ilhas, regiões, labirinto, \"espalhar\" algo)",
    "Relações entre itens: \"conectado a\", \"depende de\", \"vizinho de\", \"transforma em\"",
    "\"Quantos grupos / componentes / regiões\" → DFS (ou BFS)",
    "\"Menor número de passos / movimentos / minutos\" sem pesos → BFS",
    "Várias origens espalhando ao mesmo tempo → BFS multi-fonte",
  ],
  lesson: [
    {
      title: "A ideia: tudo pode ser um grafo",
      video: "videos/17-graphs.mp4",
      html: `
        <p>Um <b>grafo</b> é um conjunto de <b>vértices</b> (nós) ligados por <b>arestas</b>. Muitos problemas são grafos disfarçados:</p>
        <ul>
          <li><b>Lista de adjacência</b> (explícito): <code>{ 0: [1, 2], 1: [0], 2: [0] }</code> — para cada nó, a lista de vizinhos. Monte a partir de uma lista de arestas com um <code>Map</code> ou array de arrays.</li>
          <li><b>Grid como grafo implícito</b>: cada célula <code>(r, c)</code> é um vértice e seus vizinhos são <code>(r±1, c)</code> e <code>(r, c±1)</code>. Não precisa construir nada — os vizinhos são calculados na hora.</li>
          <li><b>Estados</b>: em Word Ladder, cada palavra é um vértice e há aresta entre palavras que diferem em uma letra.</li>
        </ul>
        <p>Diferente de uma árvore, um grafo pode ter <b>ciclos</b>. Por isso toda travessia precisa de um conjunto <b>visited</b>: sem ele, você anda em círculos para sempre.</p>`,
    },
    {
      title: "DFS: ir fundo e marcar",
      html: `
        <p>A <b>busca em profundidade</b> (DFS) segue um caminho até não dar mais e então volta. Ela é ótima para responder <b>"o que eu alcanço a partir daqui?"</b>.</p>
        <p>O truque dos <b>componentes conexos</b> (ex.: contar ilhas): percorra todos os vértices; quando achar um <b>não visitado</b>, ele inicia um componente novo — conte +1 e rode um DFS que marca <b>todo</b> o componente como visitado. Assim cada componente é contado exatamente uma vez.</p>
        <p>Em grids, é comum marcar visitado <b>no próprio grid</b> (trocar <code>"1"</code> por <code>"0"</code>), economizando um Set.</p>`,
    },
    { title: "Veja funcionando: contando ilhas com DFS", demo: "islands" },
    {
      title: "Template: DFS (lista de adjacência e grid)",
      html: `<p>A versão recursiva é a mais curta. Para grids muito grandes, use uma pilha explícita para não estourar a pilha de chamadas.</p>`,
      code: `// Grafo explícito
function contarComponentes(n, arestas) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of arestas) { adj[a].push(b); adj[b].push(a); }
  const visited = new Set();
  function dfs(u) {
    visited.add(u);
    for (const v of adj[u]) if (!visited.has(v)) dfs(v);
  }
  let comps = 0;
  for (let u = 0; u < n; u++) {
    if (!visited.has(u)) { comps++; dfs(u); }
  }
  return comps;
}

// Grid como grafo implícito
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function dfsGrid(grid, r, c) {
  if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) return;
  if (grid[r][c] !== "1") return;     // água ou já visitado
  grid[r][c] = "0";                    // marca visitado
  for (const [dr, dc] of DIRS) dfsGrid(grid, r + dr, c + dc);
}`,
    },
    {
      title: "BFS: em camadas → menor caminho",
      html: `
        <p>A <b>busca em largura</b> (BFS) usa uma <b>fila</b>: visita primeiro todos os vizinhos a 1 passo, depois todos a 2 passos, e assim por diante — como uma onda.</p>
        <p>Consequência importante: <b>a primeira vez que a BFS chega a um vértice, foi pelo menor número de arestas</b>. Por isso, em grafos <b>sem peso</b>, BFS resolve "menor caminho" / "mínimo de passos". (DFS <i>não</i> garante isso.)</p>
        <p><b>BFS multi-fonte</b>: quando várias origens se espalham ao mesmo tempo (laranjas podres, fogo, distância até o portão mais próximo), coloque <b>todas as origens na fila no início</b>, com distância 0. A onda sai de todas juntas, e cada célula recebe a distância até a origem mais próxima.</p>
        <p> Marque como visitado <b>ao colocar na fila</b>, não ao tirar — senão o mesmo vértice entra na fila várias vezes.</p>`,
    },
    { title: "Veja funcionando: BFS multi-fonte (laranjas)", demo: "rotting" },
    {
      title: "Template: BFS por níveis",
      html: `<p>Em JS, <code>queue.shift()</code> é O(n). Use um índice <code>head</code> ou processe nível a nível trocando de array, como abaixo.</p>`,
      code: `function bfs(grid, origens) {
  const m = grid.length, n = grid[0].length;
  const visited = Array.from({ length: m }, () => new Array(n).fill(false));
  let fila = [];
  for (const [r, c] of origens) { visited[r][c] = true; fila.push([r, c]); }
  let passos = 0;
  while (fila.length) {
    const proxima = [];
    for (const [r, c] of fila) {
      // if (r === alvoR && c === alvoC) return passos;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= m || nc >= n) continue;
        if (visited[nr][nc] || bloqueado(grid[nr][nc])) continue;
        visited[nr][nc] = true;          // marca ao ENFILEIRAR
        proxima.push([nr, nc]);
      }
    }
    fila = proxima;
    passos++;
  }
  return -1;
}`,
    },
    {
      title: "Armadilhas e complexidade",
      html: `
        <ul>
          <li>Esquecer o <b>visited</b> (loop infinito) ou marcar só ao desenfileirar (duplicatas na fila).</li>
          <li>Checar limites do grid <b>depois</b> de acessar <code>grid[r][c]</code> → erro em <code>grid[-1]</code>.</li>
          <li>Usar DFS para "menor caminho" — use BFS.</li>
          <li>Esquecer vizinhos diagonais quando o problema pede 8 direções (ou incluí-los quando são só 4).</li>
          <li>Recursão muito profunda em grids enormes: troque por pilha/fila explícita.</li>
          <li><b>Pense ao contrário</b> às vezes: em vez de "de cada célula, chego no oceano?", faça "do oceano, quem chega até mim?" (Pacific Atlantic).</li>
        </ul>
        <p><b>Complexidade:</b> O(V + E) tempo e O(V) espaço. Num grid m×n: O(m·n).</p>`,
    },
  ],
  demos: [
    {
      id: "islands",
      title: "Número de ilhas: varrer + DFS que afunda a ilha",
      frames: function () {
        const g = [
          ["1", "1", "0", "0", "0"],
          ["1", "0", "0", "1", "1"],
          ["0", "0", "1", "0", "0"],
          ["0", "0", "0", "1", "1"],
        ];
        const m = g.length;
        const n = g[0].length;
        const F = [];
        const visited = [];
        let ilhas = 0;
        const view = () => g.map((row, r) => row.map((v, c) => (visited.some(([a, b]) => a === r && b === c) ? "✓" : v)));
        F.push({ kind: "grid", grid: view(), vars: { ilhas }, note: "\"1\" é terra, \"0\" é água. Vamos varrer o grid; cada terra <b>não visitada</b> começa uma ilha nova." });
        const seen = new Set();
        for (let r = 0; r < m; r++) {
          for (let c = 0; c < n; c++) {
            if (g[r][c] !== "1" || seen.has(r + "," + c)) continue;
            ilhas++;
            F.push({ kind: "grid", grid: view(), active: [r, c], done: visited.slice(), vars: { ilhas }, note: `(${r}, ${c}) é terra nova → <b>ilha nº ${ilhas}</b>. Um DFS vai marcar a ilha inteira.` });
            const stack = [[r, c]];
            seen.add(r + "," + c);
            while (stack.length) {
              const [cr, cc] = stack.pop();
              visited.push([cr, cc]);
              const viz = [];
              for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const nr = cr + dr;
                const nc = cc + dc;
                if (nr < 0 || nc < 0 || nr >= m || nc >= n) continue;
                if (g[nr][nc] !== "1" || seen.has(nr + "," + nc)) continue;
                seen.add(nr + "," + nc);
                stack.push([nr, nc]);
                viz.push(`(${nr},${nc})`);
              }
              F.push({ kind: "grid", grid: view(), active: [cr, cc], done: visited.slice(), vars: { ilhas }, aux: [{ label: "Pilha do DFS", items: stack.map(([a, b]) => `(${a},${b})`) }], note: `Visita (${cr}, ${cc}). ${viz.length ? `Vizinhos de terra não visitados: ${viz.join(", ")} → empilha.` : "Nenhum vizinho de terra novo."}` });
            }
          }
        }
        F.push({ kind: "grid", grid: view(), done: visited.slice(), vars: { ilhas }, note: `Varredura completa: <b>${ilhas} ilhas</b>. Cada célula foi visitada uma vez → O(m·n). ` });
        return F;
      },
    },
    {
      id: "rotting",
      title: "Laranjas podres: todas as fontes ao mesmo tempo",
      frames: function () {
        const g = [
          [2, 1, 1, 0, 1],
          [1, 1, 0, 1, 1],
          [0, 1, 1, 1, 2],
          [0, 0, 0, 1, 1],
        ];
        const m = g.length;
        const n = g[0].length;
        const icon = { 0: "", 1: "fresca", 2: "podre" };
        const view = () => g.map((row) => row.map((v) => icon[v]));
        const F = [];
        let fila = [];
        let frescas = 0;
        const podres = [];
        for (let r = 0; r < m; r++)
          for (let c = 0; c < n; c++) {
            if (g[r][c] === 2) {
              fila.push([r, c]);
              podres.push([r, c]);
            }
            if (g[r][c] === 1) frescas++;
          }
        const fmt = (q) => q.map(([a, b]) => `(${a},${b})`);
        F.push({ kind: "grid", grid: view(), highlight: fila.slice(), aux: [{ label: "Fila", items: fmt(fila) }], vars: { minuto: 0, frescas }, note: "<b>Multi-fonte</b>: TODAS as laranjas podres entram na fila no minuto 0. A podridão se espalha de todas ao mesmo tempo." });
        let minuto = 0;
        while (fila.length && frescas > 0) {
          const prox = [];
          for (const [r, c] of fila) {
            for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr < 0 || nc < 0 || nr >= m || nc >= n || g[nr][nc] !== 1) continue;
              g[nr][nc] = 2;
              frescas--;
              prox.push([nr, nc]);
            }
          }
          minuto++;
          F.push({ kind: "grid", grid: view(), highlight: prox.slice(), done: podres.slice(), aux: [{ label: "Fila (próxima camada)", items: fmt(prox) }], vars: { minuto, frescas }, note: `Minuto ${minuto}: cada laranja da camada anterior apodrece seus vizinhos frescos → ${prox.length} nova(s).` });
          podres.push(...prox);
          fila = prox;
        }
        F.push({ kind: "grid", grid: view(), done: podres.slice(), vars: { minuto, frescas }, note: frescas === 0 ? `Nenhuma laranja fresca restante → resposta: <b>${minuto} minutos</b>. Cada camada da BFS = 1 minuto. ` : `Sobraram ${frescas} laranja(s) inalcançável(is) → resposta -1.` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "flood-fill",
      title: "Preenchimento (Flood Fill)",
      difficulty: "Fácil",
      leetcode: 733,
      fn: "floodFill",
      params: ["image", "sr", "sc", "color"],
      description: `<p>Uma imagem é representada pelo grid <code>image</code>, onde cada valor é a cor de um pixel. Você recebe <code>sr</code>, <code>sc</code> e <code>color</code>.</p>
<p>Faça um "balde de tinta" a partir do pixel <code>(sr, sc)</code>: pinte com <code>color</code> esse pixel e todos os pixels conectados a ele (na horizontal ou vertical) que tenham a <b>mesma cor original</b>. Retorne a imagem modificada.</p>`,
      examples: [
        { input: "image = [[1,1,1],[1,1,0],[1,0,1]], sr = 1, sc = 1, color = 2", output: "[[2,2,2],[2,2,0],[2,0,1]]", explanation: "O pixel de baixo à direita não está conectado (só na diagonal)." },
        { input: "image = [[0,0,0],[0,0,0]], sr = 0, sc = 0, color = 0", output: "[[0,0,0],[0,0,0]]" },
      ],
      starter: `function floodFill(image, sr, sc, color) {
  
  return image;
}`,
      tests: [
        { args: [[[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2], expected: [[2, 2, 2], [2, 2, 0], [2, 0, 1]] },
        { args: [[[0, 0, 0], [0, 0, 0]], 0, 0, 0], expected: [[0, 0, 0], [0, 0, 0]] },
        { args: [[[1]], 0, 0, 5], expected: [[5]] },
        { args: [[[0, 1], [1, 0]], 0, 0, 3], expected: [[3, 1], [1, 0]] },
        { args: [[[2, 2, 2], [2, 3, 2], [2, 2, 2]], 1, 1, 7], expected: [[2, 2, 2], [2, 7, 2], [2, 2, 2]] },
        { args: [[[1, 1], [1, 1]], 1, 0, 9], expected: [[9, 9], [9, 9]] },
      ],
      hints: [
        "Guarde a cor original de (sr, sc). Faça um DFS que só entra em pixels com essa cor.",
        "Pintar o pixel já serve como 'visitado': ele deixa de ter a cor original.",
        "Cuidado: se a cor nova for igual à original, nada muda — retorne logo, senão o DFS entra em loop infinito.",
      ],
      solution: `function floodFill(image, sr, sc, color) {
  const original = image[sr][sc];
  if (original === color) return image;
  const m = image.length, n = image[0].length;
  function dfs(r, c) {
    if (r < 0 || c < 0 || r >= m || c >= n) return;
    if (image[r][c] !== original) return;
    image[r][c] = color;           // pinta = marca visitado
    dfs(r + 1, c); dfs(r - 1, c); dfs(r, c + 1); dfs(r, c - 1);
  }
  dfs(sr, sc);
  return image;
}`,
      explanation: `<p>O DFS em grid mais simples possível: o componente conexo de pixels com a cor original é exatamente a área a pintar. Trocar a cor funciona como o <b>visited</b> — exceto quando a cor nova é igual à antiga, o caso de borda que causa recursão infinita.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(m·n) (recursão)",
    },
    {
      id: "number-of-islands",
      title: "Número de Ilhas",
      difficulty: "Médio",
      leetcode: 200,
      fn: "numIslands",
      params: ["grid"],
      description: `<p>Dado um grid <code>m x n</code> de strings <code>"1"</code> (terra) e <code>"0"</code> (água), retorne o <b>número de ilhas</b>.</p>
<p>Uma ilha é cercada por água e formada por terras adjacentes na <b>horizontal ou vertical</b>. Considere que tudo fora do grid é água.</p>`,
      examples: [
        { input: 'grid = [["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]]', output: "3" },
      ],
      starter: `function numIslands(grid) {
  
}`,
      tests: [
        {
          args: [[["1", "1", "1", "1", "0"], ["1", "1", "0", "1", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "0", "0", "0"]]],
          expected: 1,
        },
        {
          args: [[["1", "1", "0", "0", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "1", "0", "0"], ["0", "0", "0", "1", "1"]]],
          expected: 3,
        },
        { args: [[["0"]]], expected: 0 },
        { args: [[["1"]]], expected: 1 },
        { args: [[["1", "0", "1"], ["0", "1", "0"], ["1", "0", "1"]]], expected: 5 },
        { args: [[["1", "1", "1"], ["0", "1", "0"], ["1", "1", "1"]]], expected: 1 },
      ],
      hints: [
        "Cada ilha é um componente conexo do grafo implícito formado pelas células de terra.",
        "Varra o grid. Ao achar um \"1\", some 1 ao contador e faça um DFS que transforma toda a ilha em \"0\".",
        "Diagonais NÃO conectam: use só as 4 direções.",
      ],
      solution: `function numIslands(grid) {
  const m = grid.length, n = grid[0].length;
  function afundar(r, c) {
    if (r < 0 || c < 0 || r >= m || c >= n || grid[r][c] !== "1") return;
    grid[r][c] = "0";
    afundar(r + 1, c); afundar(r - 1, c); afundar(r, c + 1); afundar(r, c - 1);
  }
  let ilhas = 0;
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === "1") {
        ilhas++;
        afundar(r, c);
      }
    }
  }
  return ilhas;
}`,
      explanation: `<p>O padrão de <b>contar componentes</b>: a varredura encontra o primeiro pedaço de cada ilha, e o DFS "afunda" o resto para que ela não seja contada de novo. Cada célula é visitada no máximo uma vez.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(m·n) (recursão no pior caso)",
    },
    {
      id: "max-area-island",
      title: "Área Máxima de Ilha",
      difficulty: "Médio",
      leetcode: 695,
      fn: "maxAreaOfIsland",
      params: ["grid"],
      description: `<p>Dado um grid binário <code>m x n</code> (<code>1</code> = terra, <code>0</code> = água), uma ilha é um grupo de <code>1</code>s conectados na horizontal ou vertical. A <b>área</b> de uma ilha é o número de células dela.</p>
<p>Retorne a <b>maior área</b> de ilha do grid, ou <code>0</code> se não houver ilhas.</p>`,
      examples: [
        { input: "grid = [[1,1,0],[1,0,0],[0,0,1]]", output: "3" },
        { input: "grid = [[0,0,0,0,0,0,0,0]]", output: "0" },
      ],
      starter: `function maxAreaOfIsland(grid) {
  // Dica: faça o DFS RETORNAR o tamanho da ilha.
}`,
      tests: [
        {
          args: [
            [
              [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
              [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0],
              [0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
              [0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0],
              [0, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0],
              [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
              [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0],
              [0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
            ],
          ],
          expected: 6,
        },
        { args: [[[0, 0, 0, 0, 0, 0, 0, 0]]], expected: 0 },
        { args: [[[1]]], expected: 1 },
        { args: [[[1, 1], [1, 0]]], expected: 3 },
        { args: [[[1, 0, 1], [0, 1, 0], [1, 0, 1]]], expected: 1 },
        { args: [[[1, 1, 0, 0], [1, 0, 0, 1], [0, 0, 1, 1], [0, 1, 1, 1]]], expected: 6 },
      ],
      hints: [
        "É o Número de Ilhas, mas agora queremos o tamanho de cada componente.",
        "dfs(r, c) retorna 0 se for água/fora/visitado; senão marca a célula e retorna 1 + a soma dos 4 vizinhos.",
        "Guarde o máximo entre todas as chamadas iniciadas pela varredura.",
      ],
      solution: `function maxAreaOfIsland(grid) {
  const m = grid.length, n = grid[0].length;
  function area(r, c) {
    if (r < 0 || c < 0 || r >= m || c >= n || grid[r][c] !== 1) return 0;
    grid[r][c] = 0;   // visitado
    return 1 + area(r + 1, c) + area(r - 1, c) + area(r, c + 1) + area(r, c - 1);
  }
  let best = 0;
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === 1) best = Math.max(best, area(r, c));
    }
  }
  return best;
}`,
      explanation: `<p>Mesma estrutura de componentes conexos, mas o DFS agora <b>agrega</b> informação: cada chamada devolve quantas células alcançou. A soma dos retornos dos vizinhos é o tamanho do componente.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(m·n) (recursão)",
    },
    {
      id: "rotting-oranges",
      title: "Laranjas Podres",
      difficulty: "Médio",
      leetcode: 994,
      fn: "orangesRotting",
      params: ["grid"],
      description: `<p>Num grid <code>m x n</code>, cada célula pode ser <code>0</code> (vazia), <code>1</code> (laranja fresca) ou <code>2</code> (laranja podre).</p>
<p>A cada minuto, toda laranja fresca vizinha (4 direções) de uma podre também apodrece. Retorne o <b>número mínimo de minutos</b> até não sobrar nenhuma laranja fresca, ou <code>-1</code> se for impossível.</p>`,
      examples: [
        { input: "grid = [[2,1,1],[1,1,0],[0,1,1]]", output: "4" },
        { input: "grid = [[2,1,1],[0,1,1],[1,0,1]]", output: "-1", explanation: "A laranja do canto inferior esquerdo nunca é alcançada." },
        { input: "grid = [[0,2]]", output: "0" },
      ],
      starter: `function orangesRotting(grid) {
  // Dica: BFS multi-fonte — todas as podres começam na fila.
}`,
      tests: [
        { args: [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], expected: 4 },
        { args: [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], expected: -1 },
        { args: [[[0, 2]]], expected: 0 },
        { args: [[[0]]], expected: 0 },
        { args: [[[1]]], expected: -1 },
        { args: [[[2, 1, 1, 1, 2]]], expected: 2 },
        { args: [[[2, 2], [1, 1], [0, 0], [2, 0]]], expected: 1 },
      ],
      hints: [
        "\"Mínimo de minutos\" com espalhamento em passos iguais = BFS. Cada camada da BFS é um minuto.",
        "Coloque TODAS as laranjas podres na fila no início (multi-fonte) e conte as frescas.",
        "Processe nível a nível; ao apodrecer uma fresca, decremente o contador. No fim: frescas === 0 ? minutos : -1.",
      ],
      solution: `function orangesRotting(grid) {
  const m = grid.length, n = grid[0].length;
  let fila = [];
  let frescas = 0;
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === 2) fila.push([r, c]);
      else if (grid[r][c] === 1) frescas++;
    }
  }
  let minutos = 0;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (fila.length && frescas > 0) {
    const prox = [];
    for (const [r, c] of fila) {
      for (const [dr, dc] of DIRS) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= m || nc >= n || grid[nr][nc] !== 1) continue;
        grid[nr][nc] = 2;      // apodrece = visitado
        frescas--;
        prox.push([nr, nc]);
      }
    }
    fila = prox;
    minutos++;
  }
  return frescas === 0 ? minutos : -1;
}`,
      explanation: `<p>O exemplo clássico de <b>BFS multi-fonte</b>: se rodássemos uma BFS por laranja podre, teríamos que combinar os resultados; colocando todas na fila juntas, a onda sai de todas ao mesmo tempo e cada camada é um minuto. A condição <code>frescas &gt; 0</code> no while evita contar um minuto extra no fim.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(m·n)",
    },
    {
      id: "pacific-atlantic",
      title: "Fluxo de Água Pacífico-Atlântico",
      difficulty: "Médio",
      leetcode: 417,
      fn: "pacificAtlantic",
      params: ["heights"],
      compare: "unordered",
      description: `<p>Uma ilha é representada por um grid <code>heights</code> de altitudes. O <b>Pacífico</b> toca as bordas de <b>cima e da esquerda</b>; o <b>Atlântico</b>, as bordas de <b>baixo e da direita</b>.</p>
<p>A chuva escorre de uma célula para um vizinho (4 direções) se a altura do vizinho for <b>menor ou igual</b>. Células na borda escorrem para o oceano adjacente.</p>
<p>Retorne a lista de coordenadas <code>[r, c]</code> das células de onde a água consegue chegar <b>aos dois oceanos</b>. A ordem não importa.</p>`,
      examples: [
        {
          input: "heights = [[1,2,2,3,5],[3,2,3,4,4],[2,4,5,3,1],[6,7,1,4,5],[5,1,1,2,4]]",
          output: "[[0,4],[1,3],[1,4],[2,2],[3,0],[3,1],[4,0]]",
        },
        { input: "heights = [[1]]", output: "[[0,0]]" },
      ],
      starter: `function pacificAtlantic(heights) {
  // Dica: pense ao contrário — de cada oceano, quem a água "sobe" para alcançar?
}`,
      tests: [
        {
          args: [[[1, 2, 2, 3, 5], [3, 2, 3, 4, 4], [2, 4, 5, 3, 1], [6, 7, 1, 4, 5], [5, 1, 1, 2, 4]]],
          expected: [[0, 4], [1, 3], [1, 4], [2, 2], [3, 0], [3, 1], [4, 0]],
        },
        { args: [[[1]]], expected: [[0, 0]] },
        { args: [[[1, 1], [1, 1]]], expected: [[0, 0], [0, 1], [1, 0], [1, 1]] },
        { args: [[[3, 3, 3], [3, 1, 3], [0, 2, 4]]], expected: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]] },
        { args: [[[10, 10, 10], [10, 1, 10], [10, 10, 10]]], expected: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]] },
      ],
      hints: [
        "Testar de cada célula se a água chega aos oceanos repete muito trabalho: O((m·n)²).",
        "Inverta: comece BFS/DFS a partir das bordas de cada oceano e ande só para vizinhos de altura MAIOR OU IGUAL (a água 'subindo' o caminho ao contrário).",
        "Marque as células alcançáveis pelo Pacífico e pelo Atlântico em dois grids de visitados. A resposta é a interseção.",
      ],
      solution: `function pacificAtlantic(heights) {
  const m = heights.length, n = heights[0].length;
  const novo = () => Array.from({ length: m }, () => new Array(n).fill(false));
  const pac = novo(), atl = novo();
  function dfs(r, c, vis) {
    vis[r][c] = true;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= m || nc >= n || vis[nr][nc]) continue;
      if (heights[nr][nc] < heights[r][c]) continue; // só "sobe"
      dfs(nr, nc, vis);
    }
  }
  for (let r = 0; r < m; r++) { dfs(r, 0, pac); dfs(r, n - 1, atl); }
  for (let c = 0; c < n; c++) { dfs(0, c, pac); dfs(m - 1, c, atl); }
  const res = [];
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) if (pac[r][c] && atl[r][c]) res.push([r, c]);
  }
  return res;
}`,
      explanation: `<p>A virada de chave é <b>inverter a direção das arestas</b>: em vez de perguntar "de onde a água desce até o oceano?", partimos de cada oceano (multi-fonte: a borda inteira) e subimos. São só duas travessias O(m·n), e a resposta é a interseção dos dois conjuntos de visitados.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(m·n)",
    },
    {
      id: "shortest-path-binary-matrix",
      title: "Menor Caminho em Matriz Binária",
      difficulty: "Médio",
      leetcode: 1091,
      fn: "shortestPathBinaryMatrix",
      params: ["grid"],
      description: `<p>Dado um grid <code>n x n</code> de <code>0</code>s (livre) e <code>1</code>s (bloqueado), retorne o <b>tamanho do menor caminho livre</b> da célula <code>(0, 0)</code> até <code>(n-1, n-1)</code>, ou <code>-1</code> se não existir.</p>
<p>O caminho pode andar nas <b>8 direções</b> (incluindo diagonais), só por células <code>0</code>. O tamanho é o <b>número de células</b> visitadas no caminho (incluindo início e fim).</p>`,
      examples: [
        { input: "grid = [[0,1],[1,0]]", output: "2" },
        { input: "grid = [[0,0,0],[1,1,0],[1,1,0]]", output: "4" },
        { input: "grid = [[1,0,0],[1,1,0],[1,1,0]]", output: "-1" },
      ],
      starter: `function shortestPathBinaryMatrix(grid) {
  
}`,
      tests: [
        { args: [[[0, 1], [1, 0]]], expected: 2 },
        { args: [[[0, 0, 0], [1, 1, 0], [1, 1, 0]]], expected: 4 },
        { args: [[[1, 0, 0], [1, 1, 0], [1, 1, 0]]], expected: -1 },
        { args: [[[0]]], expected: 1 },
        { args: [[[0, 0, 0], [0, 1, 0], [0, 0, 0]]], expected: 4 },
        { args: [[[0, 0, 1], [1, 0, 1], [1, 1, 0]]], expected: 3 },
        { args: [[[0, 0], [0, 1]]], expected: -1 },
      ],
      hints: [
        "\"Menor caminho\" num grid sem pesos → BFS a partir de (0, 0).",
        "Cheque os casos de borda: se o início ou o fim estiverem bloqueados, a resposta é -1.",
        "Guarde a distância junto com a célula na fila (ou processe por níveis). Use as 8 direções e marque visitado ao enfileirar.",
      ],
      solution: `function shortestPathBinaryMatrix(grid) {
  const n = grid.length;
  if (grid[0][0] === 1 || grid[n - 1][n - 1] === 1) return -1;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const fila = [[0, 0, 1]];  // [r, c, tamanho do caminho]
  grid[0][0] = 1;            // visitado
  let head = 0;
  while (head < fila.length) {
    const [r, c, d] = fila[head++];
    if (r === n - 1 && c === n - 1) return d;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= n || nc >= n || grid[nr][nc] !== 0) continue;
      grid[nr][nc] = 1;
      fila.push([nr, nc, d + 1]);
    }
  }
  return -1;
}`,
      explanation: `<p>BFS clássica: como todas as arestas têm o mesmo custo, a primeira vez que a fila chega ao destino é pelo menor caminho. O índice <code>head</code> evita o <code>shift()</code> O(n), e marcar a célula como <code>1</code> ao enfileirar impede visitas repetidas.</p>`,
      complexity: "Tempo O(n²) · Espaço O(n²)",
    },
    {
      id: "word-ladder",
      title: "Escada de Palavras",
      difficulty: "Difícil",
      leetcode: 127,
      fn: "ladderLength",
      params: ["beginWord", "endWord", "wordList"],
      description: `<p>Uma <b>sequência de transformação</b> de <code>beginWord</code> até <code>endWord</code> é uma lista de palavras em que cada par vizinho difere em <b>exatamente uma letra</b>, e toda palavra (exceto <code>beginWord</code>) pertence a <code>wordList</code>.</p>
<p>Retorne o <b>número de palavras</b> da menor sequência de transformação, ou <code>0</code> se não existir. Todas as palavras têm o mesmo tamanho e só letras minúsculas.</p>`,
      examples: [
        { input: 'beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log","cog"]', output: "5", explanation: "hit → hot → dot → dog → cog" },
        { input: 'beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log"]', output: "0", explanation: "\"cog\" não está na lista." },
      ],
      starter: `function ladderLength(beginWord, endWord, wordList) {
  // Dica: cada palavra é um vértice; mudar uma letra é uma aresta.
}`,
      tests: [
        { args: ["hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]], expected: 5 },
        { args: ["hit", "cog", ["hot", "dot", "dog", "lot", "log"]], expected: 0 },
        { args: ["a", "c", ["a", "b", "c"]], expected: 2 },
        { args: ["hot", "dog", ["hot", "dog"]], expected: 0 },
        { args: ["hot", "dog", ["hot", "dot", "dog"]], expected: 3 },
        { args: ["lost", "miss", ["most", "mist", "miss", "lost", "fist", "fish"]], expected: 4 },
      ],
      hints: [
        "Modele como grafo: vértices são palavras, aresta entre palavras que diferem em uma letra. \"Menor sequência\" → BFS a partir de beginWord.",
        "Comparar cada par de palavras é caro. Em vez disso, para a palavra atual, tente trocar cada posição por 'a'..'z' e veja se o resultado está num Set de palavras.",
        "Ao enfileirar uma palavra, remova-a do Set (isso é o 'visited'). Retorne o nível quando tirar endWord da fila.",
      ],
      solution: `function ladderLength(beginWord, endWord, wordList) {
  const dict = new Set(wordList);
  if (!dict.has(endWord)) return 0;
  const letras = "abcdefghijklmnopqrstuvwxyz";
  let fila = [beginWord];
  dict.delete(beginWord);
  let nivel = 1;
  while (fila.length) {
    const prox = [];
    for (const palavra of fila) {
      if (palavra === endWord) return nivel;
      for (let i = 0; i < palavra.length; i++) {
        for (const ch of letras) {
          const cand = palavra.slice(0, i) + ch + palavra.slice(i + 1);
          if (dict.has(cand)) {
            dict.delete(cand);   // visitado
            prox.push(cand);
          }
        }
      }
    }
    fila = prox;
    nivel++;
  }
  return 0;
}`,
      explanation: `<p>Um <b>grafo implícito de estados</b>: não montamos a lista de adjacência — os vizinhos de uma palavra são gerados na hora trocando uma letra (L × 26 candidatos). Como cada transformação custa 1, a BFS por níveis encontra a menor sequência. Remover do Set ao enfileirar é o <b>visited</b>.</p>
<p>Otimização avançada: <i>BFS bidirecional</i>, expandindo a partir do início e do fim ao mesmo tempo.</p>`,
      complexity: "Tempo O(N · L · 26), N palavras de tamanho L · Espaço O(N · L)",
    },
  ],
});
