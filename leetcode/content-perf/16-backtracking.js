// Pulados: subsets, permutations, letter-combinations, generate-parentheses (o tamanho da saída já é
// exponencial e domina o tempo de qualquer solução); flood-fill (O(m·n) de qualquer jeito, e a
// referência recursiva limita o tamanho da grade).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "combination-sum": {
    expected: "O(nº de combinações · alvo)",
    tests: () => [{ label: "10 candidatos primos, alvo 60", args: [[2, 3, 5, 7, 11, 13, 17, 19, 23, 29], 60] }],
    // Testa todas as ORDENS de escolha e remove duplicatas no fim: explora cada sequência, não cada combinação.
    naive: `function combinationSum(candidates, target) {
  const seen = new Set(), res = [], path = [];
  function dfs(resta) {
    if (resta === 0) {
      const t = path.slice().sort((a, b) => a - b);
      const key = t.join(",");
      if (!seen.has(key)) { seen.add(key); res.push(t); }
      return;
    }
    if (resta < 0) return;
    for (const c of candidates) {
      path.push(c);
      dfs(resta - c);
      path.pop();
    }
  }
  dfs(target);
  return res;
}`,
  },
  "word-search": {
    expected: "O(m·n·3^L) com poda",
    tests: (rnd) => {
      const board = Array.from({ length: 8 }, () => rnd.string(8, "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split(""));
      return [{ label: "grade 8x8, palavra de 16 letras ausente", args: [board, rnd.string(16, "ABCDEFGHIJKLMNOPQRSTUVWXYZ")] }];
    },
    // Gera todos os caminhos com o tamanho da palavra e só compara no fim (sem poda por letra).
    naive: `function exist(board, word) {
  const m = board.length, n = board[0].length, L = word.length;
  const vis = board.map((row) => row.map(() => false));
  const path = [];
  function dfs(r, c) {
    path.push(board[r][c]);
    vis[r][c] = true;
    let found = false;
    if (path.length === L) found = path.join("") === word;
    else {
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nc >= 0 && nr < m && nc < n && !vis[nr][nc] && dfs(nr, nc)) { found = true; break; }
      }
    }
    path.pop();
    vis[r][c] = false;
    return found;
  }
  for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) if (dfs(r, c)) return true;
  return false;
}`,
  },
  "n-queens-ii": {
    expected: "O(n!) com poda",
    tests: () => [{ label: "n = 11", args: [11] }],
    // Gera todas as permutações de colunas e só verifica as diagonais no fim: n! folhas.
    naive: `function totalNQueens(n) {
  const cols = [], used = new Array(n).fill(false);
  let total = 0;
  function valid() {
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (Math.abs(cols[i] - cols[j]) === j - i) return false;
    return true;
  }
  function dfs() {
    if (cols.length === n) { if (valid()) total++; return; }
    for (let c = 0; c < n; c++) {
      if (used[c]) continue;
      used[c] = true; cols.push(c);
      dfs();
      used[c] = false; cols.pop();
    }
  }
  dfs();
  return total;
}`,
  },
});
