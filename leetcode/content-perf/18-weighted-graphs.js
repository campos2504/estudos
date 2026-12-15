// Pulado: find-city-threshold (a referência, Floyd-Warshall O(n³), já é a abordagem "força bruta";
// não há alternativa ingênua natural assintoticamente pior).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "network-delay-time": {
    expected: "O(E log V)",
    tests: (rnd) => {
      // Corrente 1 → 2 → ... → n (garante alcance) mais arestas aleatórias.
      const n = 40000;
      const times = [];
      for (let i = 1; i < n; i++) times.push([i, i + 1, rnd.int(1, 100)]);
      for (let i = 0; i < 80000; i++) times.push([rnd.int(1, n), rnd.int(1, n), rnd.int(1, 100)]);
      return [{ label: "n = 40.000, E = 120.000", args: [rnd.shuffle(times), n, 1] }];
    },
    // Dijkstra sem heap: escolhe o próximo vértice com varredura linear: O(V²).
    naive: `function networkDelayTime(times, n, k) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [u, v, w] of times) adj[u].push([v, w]);
  const dist = new Array(n + 1).fill(Infinity);
  const done = new Array(n + 1).fill(false);
  dist[k] = 0;
  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let i = 1; i <= n; i++) if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
    if (dist[u] === Infinity) break;
    done[u] = true;
    for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
  }
  let ans = 0;
  for (let i = 1; i <= n; i++) ans = Math.max(ans, dist[i]);
  return ans === Infinity ? -1 : ans;
}`,
  },
  "path-max-probability": {
    expected: "O(E log V)",
    tests: (rnd) => {
      // O destino só se liga à origem por uma aresta de probabilidade baixíssima:
      // ele é o último a sair da fila de prioridade.
      const n = 50000, end = n - 1;
      const edges = [], probs = [];
      for (let i = 0; i + 1 < end; i++) { edges.push([i, i + 1]); probs.push(Math.round((0.9 + rnd() * 0.1) * 1e4) / 1e4); }
      for (let i = 0; i < 100000; i++) {
        const a = rnd.int(0, end - 1), b = rnd.int(0, end - 1);
        if (a !== b) { edges.push([a, b]); probs.push(Math.round((0.9 + rnd() * 0.1) * 1e4) / 1e4); }
      }
      edges.push([0, end]);
      probs.push(1e-12);
      return [{ label: "n = 50.000, E ≈ 150.000", args: [n, edges, probs, 0, end] }];
    },
    // Dijkstra sem heap (varredura linear pelo melhor vértice): O(V²).
    naive: `function maxProbability(n, edges, succProb, start_node, end_node) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([a, b], i) => { adj[a].push([b, succProb[i]]); adj[b].push([a, succProb[i]]); });
  const prob = new Array(n).fill(0);
  const done = new Array(n).fill(false);
  prob[start_node] = 1;
  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (u === -1 || prob[i] > prob[u])) u = i;
    if (prob[u] === 0) break;
    if (u === end_node) return prob[u];
    done[u] = true;
    for (const [v, q] of adj[u]) if (prob[u] * q > prob[v]) prob[v] = prob[u] * q;
  }
  return prob[end_node];
}`,
  },
  "min-cost-connect-points": {
    expected: "O(n²)",
    tests: (rnd) => [{ label: "n = 1.500", args: [Array.from({ length: 1500 }, () => [rnd.int(-1000000, 1000000), rnd.int(-1000000, 1000000)])] }],
    // Prim ingênuo: a cada passo procura a menor aresta entre a árvore e o resto testando todos os pares: O(n³).
    naive: `function minCostConnectPoints(points) {
  const n = points.length;
  const inTree = new Array(n).fill(false);
  inTree[0] = true;
  let total = 0;
  for (let step = 1; step < n; step++) {
    let best = Infinity, bv = -1;
    for (let u = 0; u < n; u++) {
      if (!inTree[u]) continue;
      for (let v = 0; v < n; v++) {
        if (inTree[v]) continue;
        const d = Math.abs(points[u][0] - points[v][0]) + Math.abs(points[u][1] - points[v][1]);
        if (d < best) { best = d; bv = v; }
      }
    }
    inTree[bv] = true;
    total += best;
  }
  return total;
}`,
  },
  "path-minimum-effort": {
    expected: "O(m·n·log(m·n))",
    tests: (rnd) => {
      // Dois platôs separados por uma coluna alta: todo esforço abaixo da resposta ainda deixa
      // a metade esquerda inteira alcançável, então cada teste ingênuo percorre ~m·n/2 células.
      const heights = Array.from({ length: 170 }, () => Array.from({ length: 170 }, (_, c) => (c === 85 ? rnd.int(900000, 1000000) : rnd.int(0, 100000))));
      return [{ label: "grade 170x170 com muralha", args: [heights] }];
    },
    // Testa cada esforço candidato (as diferenças distintas, em ordem) com uma BFS: O(E·m·n).
    naive: `function minimumEffortPath(heights) {
  const R = heights.length, C = heights[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const cand = new Set([0]);
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (r + 1 < R) cand.add(Math.abs(heights[r + 1][c] - heights[r][c]));
      if (c + 1 < C) cand.add(Math.abs(heights[r][c + 1] - heights[r][c]));
    }
  const reach = (lim) => {
    const seen = new Uint8Array(R * C);
    const stack = [[0, 0]];
    seen[0] = 1;
    while (stack.length) {
      const [r, c] = stack.pop();
      if (r === R - 1 && c === C - 1) return true;
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= R || nc >= C || seen[nr * C + nc]) continue;
        if (Math.abs(heights[nr][nc] - heights[r][c]) > lim) continue;
        seen[nr * C + nc] = 1;
        stack.push([nr, nc]);
      }
    }
    return false;
  };
  for (const e of [...cand].sort((a, b) => a - b)) if (reach(e)) return e;
  return 0;
}`,
  },
  "cheapest-flights-k-stops": {
    expected: "O(k·E)",
    tests: (rnd) => {
      const n = 100, flights = [];
      // Ida custa 100·salto² (muitos saltos curtos são mais baratos), volta é caríssima: há
      // inúmeras rotas de custo parecido, e a poda pelo melhor custo quase não ajuda.
      for (let u = 0; u < n; u++)
        for (let v = 0; v < n; v++)
          if (u !== v) flights.push([u, v, v > u ? 100 * (v - u) ** 2 + rnd.int(0, 99) : 1000000 + rnd.int(0, 99)]);
      return [{ label: "n = 100, grafo completo, k = 50", args: [n, flights, 0, n - 1, 50] }];
    },
    // DFS por todas as rotas com até k paradas (podando pelo melhor custo): exponencial.
    naive: `function findCheapestPrice(n, flights, src, dst, k) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of flights) adj[u].push([v, w]);
  let best = Infinity;
  function dfs(u, cost, stops) {
    if (cost >= best) return;
    if (u === dst) { best = cost; return; }
    if (stops > k) return;
    for (const [v, w] of adj[u]) dfs(v, cost + w, stops + 1);
  }
  dfs(src, 0, 0);
  return best === Infinity ? -1 : best;
}`,
  },
  "swim-rising-water": {
    expected: "O(n² log n)",
    tests: (rnd) => {
      // Metade esquerda baixa, uma "muralha" de valores altos na coluna do meio e a metade direita
      // intermediária. Testar cada tempo t a partir de max(início, fim) faz ~n²/2 buscas de ~n²/2 células.
      const n = 160, w = n / 2;
      const grid = Array.from({ length: n }, () => new Array(n).fill(0));
      const left = [], right = [], wall = [];
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++) (c < w ? left : c === w ? wall : right).push([r, c]);
      let v = 0;
      const fill = (cells, first) => {
        rnd.shuffle(cells);
        if (first) {
          const i = cells.findIndex(([r, c]) => r === first[0] && c === first[1]);
          [cells[0], cells[i]] = [cells[i], cells[0]];
        }
        for (const [r, c] of cells) grid[r][c] = v++;
      };
      fill(left, [0, 0]);
      fill(right, [n - 1, n - 1]);
      fill(wall, null);
      return [{ label: "grade 160x160 com muralha", args: [grid] }];
    },
    // Testa cada tempo t em sequência com uma busca: O(n⁴).
    naive: `function swimInWater(grid) {
  const n = grid.length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const reach = (t) => {
    const seen = new Uint8Array(n * n);
    const stack = [[0, 0]];
    seen[0] = 1;
    while (stack.length) {
      const [r, c] = stack.pop();
      if (r === n - 1 && c === n - 1) return true;
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= n || nc >= n || seen[nr * n + nc] || grid[nr][nc] > t) continue;
        seen[nr * n + nc] = 1;
        stack.push([nr, nc]);
      }
    }
    return false;
  };
  for (let t = Math.max(grid[0][0], grid[n - 1][n - 1]); ; t++) if (reach(t)) return t;
}`,
  },
});
