// Pulados (sem diferença assintótica razoável: toda solução natural já é O(m·n), o tamanho da entrada):
//   transpose-matrix, toeplitz-matrix, spiral-matrix, rotate-image, game-of-life.
//   valid-sudoku: tabuleiro fixo 9x9.
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "set-matrix-zeroes": {
    expected: "O(m·n)",
    limitMs: 500,
    tests: (rnd) => {
      const m = 1000, n = 1000;
      // Zeros concentrados no bloco 800 x 800 do canto superior esquerdo.
      const matrix = Array.from({ length: m }, (_, r) =>
        Array.from({ length: n }, (_, c) => (r < 800 && c < 800 && rnd() < 0.9 ? 0 : rnd.int(1, 9)))
      );
      return [{ label: "1000 x 1000, ~576.000 zeros", args: [matrix] }];
    },
    // Para cada zero da cópia original, zera a linha e a coluna inteiras: O(m·n·(m+n)).
    naive: `function setZeroes(matrix) {
  const m = matrix.length, n = matrix[0].length;
  const orig = matrix.map((row) => row.slice());
  for (let r = 0; r < m; r++)
    for (let c = 0; c < n; c++)
      if (orig[r][c] === 0) {
        for (let k = 0; k < n; k++) matrix[r][k] = 0;
        for (let k = 0; k < m; k++) matrix[k][c] = 0;
      }
}`,
  },
});
