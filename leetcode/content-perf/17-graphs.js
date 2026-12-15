// Pulados: flood-fill, number-of-islands, max-area-island (qualquer travessia razoável já é O(m·n);
// a referência recursiva também limita o tamanho da grade).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "rotting-oranges": {
    expected: "O(m·n)",
    tests: () => {
      // Corredor em serpentina com uma laranja podre na ponta: são ~m·n/2 minutos.
      const m = 250, n = 250;
      const grid = Array.from({ length: m }, (_, r) => {
        if (r % 2 === 0) return new Array(n).fill(1);
        const row = new Array(n).fill(0);
        row[r % 4 === 1 ? n - 1 : 0] = 1;
        return row;
      });
      grid[0][0] = 2;
      return [{ label: "grade 250x250 em serpentina", args: [grid] }];
    },
    // Simula minuto a minuto varrendo a grade inteira: O(m·n·minutos).
    naive: `function orangesRotting(grid) {
  const m = grid.length, n = grid[0].length;
  let minutes = 0;
  for (;;) {
    let fresh = 0;
    const toRot = [];
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] !== 1) continue;
        fresh++;
        if ((r > 0 && grid[r - 1][c] === 2) || (r + 1 < m && grid[r + 1][c] === 2) ||
            (c > 0 && grid[r][c - 1] === 2) || (c + 1 < n && grid[r][c + 1] === 2)) toRot.push([r, c]);
      }
    }
    if (fresh === 0) return minutes;
    if (!toRot.length) return -1;
    for (const [r, c] of toRot) grid[r][c] = 2;
    minutes++;
  }
}`,
  },
  "pacific-atlantic": {
    expected: "O(m·n)",
    tests: (rnd) => {
      // Rampa: a água de cada célula escorre para todo o quadrante acima-à-esquerda,
      // e só as células da última linha/coluna chegam ao Atlântico.
      const m = 140, n = 140;
      const heights = Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c) => (r + c) * 10 + rnd.int(0, 9)));
      return [{ label: "grade 140x140 em rampa", args: [heights] }];
    },
    // Para cada célula, uma busca descendo o terreno até achar os dois oceanos: O((m·n)²).
    naive: `function pacificAtlantic(heights) {
  const m = heights.length, n = heights[0].length;
  const seen = new Array(m * n).fill(-1);
  const res = [];
  for (let sr = 0; sr < m; sr++) {
    for (let sc = 0; sc < n; sc++) {
      const stamp = sr * n + sc;
      let pac = false, atl = false;
      const stack = [[sr, sc]];
      seen[stamp] = stamp;
      while (stack.length && !(pac && atl)) {
        const [r, c] = stack.pop();
        if (r === 0 || c === 0) pac = true;
        if (r === m - 1 || c === n - 1) atl = true;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nc < 0 || nr >= m || nc >= n || seen[nr * n + nc] === stamp) continue;
          if (heights[nr][nc] > heights[r][c]) continue;
          seen[nr * n + nc] = stamp;
          stack.push([nr, nc]);
        }
      }
      if (pac && atl) res.push([sr, sc]);
    }
  }
  return res;
}`,
  },
  "shortest-path-binary-matrix": {
    expected: "O(n²)",
    tests: (rnd) => {
      const n = 30;
      const grid = Array.from({ length: n }, () => Array.from({ length: n }, () => (rnd() < 0.2 ? 1 : 0)));
      grid[0][0] = 0;
      grid[n - 1][n - 1] = 0;
      return [{ label: "grade 30x30, 20% de obstáculos", args: [grid] }];
    },
    // Backtracking por todos os caminhos simples, guardando o menor: exponencial.
    naive: `function shortestPathBinaryMatrix(grid) {
  const n = grid.length;
  if (grid[0][0] === 1 || grid[n - 1][n - 1] === 1) return -1;
  const vis = grid.map((row) => row.map(() => false));
  let best = Infinity;
  function dfs(r, c, d) {
    if (d >= best) return;
    if (r === n - 1 && c === n - 1) { best = d; return; }
    vis[r][c] = true;
    for (const [dr, dc] of [[1, 1], [1, 0], [0, 1], [-1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= n || nc >= n || vis[nr][nc] || grid[nr][nc] === 1) continue;
      dfs(nr, nc, d + 1);
    }
    vis[r][c] = false;
  }
  dfs(0, 0, 1);
  return best === Infinity ? -1 : best;
}`,
  },
  "word-ladder": {
    expected: "O(N·L·26)",
    tests: (rnd) => {
      const words = new Set();
      while (words.size < 30000) words.add(rnd.string(5, "abcdefghij"));
      const list = [...words];
      return [{ label: "N = 30.000 palavras de 5 letras", args: [list[0].replace(/^./, "z"), list[list.length - 1], list] }];
    },
    // Monta o grafo comparando todos os pares de palavras: O(N²·L).
    naive: `function ladderLength(beginWord, endWord, wordList) {
  const words = [beginWord, ...wordList.filter((w) => w !== beginWord)];
  const end = words.indexOf(endWord);
  if (end === -1) return 0;
  const adj = words.map(() => []);
  const oneApart = (a, b) => {
    let diff = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++diff > 1) return false;
    return diff === 1;
  };
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++)
      if (oneApart(words[i], words[j])) { adj[i].push(j); adj[j].push(i); }
  const dist = new Array(words.length).fill(0);
  dist[0] = 1;
  const queue = [0];
  for (let h = 0; h < queue.length; h++) {
    const u = queue[h];
    if (u === end) return dist[u];
    for (const v of adj[u]) if (!dist[v]) { dist[v] = dist[u] + 1; queue.push(v); }
  }
  return 0;
}`,
  },
});
