// Pulados: find-if-path-exists e number-connected-components (BFS/DFS simples também são O(V + E);
// não há força bruta natural mais lenta); alien-dictionary (no máximo 26 letras: entrada pequena por natureza).
window.LC_PERF = window.LC_PERF || {};
(() => {
  // Corrente de pré-requisitos com rótulos embaralhados: a ordem topológica é única.
  const chain = (rnd, n) => {
    const perm = rnd.shuffle(Array.from({ length: n }, (_, i) => i));
    const pre = [];
    for (let i = 0; i + 1 < n; i++) pre.push([perm[i + 1], perm[i]]);
    return rnd.shuffle(pre);
  };
  // Kahn ingênuo: a cada rodada procura, varrendo todos os cursos, um com grau de entrada zero: O(V²).
  const kahnScan = (fn, ret) => `function ${fn}(numCourses, prerequisites) {
  const adj = Array.from({ length: numCourses }, () => []);
  const indeg = new Array(numCourses).fill(0);
  for (const [a, b] of prerequisites) { adj[b].push(a); indeg[a]++; }
  const taken = new Array(numCourses).fill(false);
  const order = [];
  for (let round = 0; round < numCourses; round++) {
    let u = -1;
    for (let i = 0; i < numCourses; i++) if (!taken[i] && indeg[i] === 0) { u = i; break; }
    if (u === -1) break;
    taken[u] = true;
    order.push(u);
    for (const v of adj[u]) indeg[v]--;
  }
  ${ret}
}`;

  Object.assign(window.LC_PERF, {
    "course-schedule": {
      expected: "O(V + E)",
      tests: (rnd) => [{ label: "n = 80.000, corrente embaralhada", args: [80000, chain(rnd, 80000)] }],
      naive: kahnScan("canFinish", "return order.length === numCourses;"),
    },
    "course-schedule-ii": {
      expected: "O(V + E)",
      tests: (rnd) => [{ label: "n = 80.000, corrente embaralhada", args: [80000, chain(rnd, 80000)] }],
      naive: kahnScan("findOrder", "return order.length === numCourses ? order : [];"),
    },
    "redundant-connection": {
      expected: "O(n·α(n))",
      tests: (rnd) => {
        // Um caminho (rótulos embaralhados) dado em ordem, e por último a aresta que fecha o ciclo.
        const n = 20000;
        const perm = rnd.shuffle(Array.from({ length: n }, (_, i) => i + 1));
        const edges = [];
        for (let i = 0; i + 1 < n; i++) edges.push([perm[i], perm[i + 1]].sort((a, b) => a - b));
        edges.push([perm[0], perm[n - 1]].sort((a, b) => a - b));
        return [{ label: "n = 20.000, caminho + aresta final", args: [edges] }];
      },
      // Antes de cada aresta, busca no grafo atual se as pontas já estão conectadas: O(n²).
      naive: `function findRedundantConnection(edges) {
  const n = edges.length;
  const adj = Array.from({ length: n + 1 }, () => []);
  const seen = new Array(n + 1).fill(-1);
  for (let e = 0; e < n; e++) {
    const [a, b] = edges[e];
    const stack = [a];
    seen[a] = e;
    while (stack.length) {
      const u = stack.pop();
      if (u === b) return [a, b];
      for (const v of adj[u]) if (seen[v] !== e) { seen[v] = e; stack.push(v); }
    }
    adj[a].push(b);
    adj[b].push(a);
  }
  return [];
}`,
    },
  });
})();
