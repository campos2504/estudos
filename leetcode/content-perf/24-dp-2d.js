// Pulado: longest-palindromic-substring (a força bruta O(n³) com poda pelo melhor tamanho fica perto de
// O(n²) nas entradas possíveis, e a referência O(n²) em Python limita n; não há entrada que separe com folga).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "unique-paths": {
    expected: "O(m·n)",
    tests: () => [{ label: "m = 18, n = 17", args: [18, 17] }],
    // Recursão sem memorização: uma chamada por caminho, O(C(m+n, m)).
    naive: `function uniquePaths(m, n) {
  if (m === 1 || n === 1) return 1;
  return uniquePaths(m - 1, n) + uniquePaths(m, n - 1);
}`,
  },
  "minimum-path-sum": {
    expected: "O(m·n)",
    tests: (rnd) => [{ label: "grade 200x200", args: [Array.from({ length: 200 }, () => rnd.array(200, 0, 100))] }],
    naive: `function minPathSum(grid) {
  const m = grid.length, n = grid[0].length;
  const f = (r, c) => {
    if (r === m - 1 && c === n - 1) return grid[r][c];
    if (r === m - 1) return grid[r][c] + f(r, c + 1);
    if (c === n - 1) return grid[r][c] + f(r + 1, c);
    return grid[r][c] + Math.min(f(r + 1, c), f(r, c + 1));
  };
  return f(0, 0);
}`,
  },
  "longest-common-subsequence": {
    expected: "O(m·n)",
    tests: (rnd) => [{ label: "m = n = 800", args: [rnd.string(800), rnd.string(800)] }],
    naive: `function longestCommonSubsequence(text1, text2) {
  const f = (i, j) => {
    if (i === text1.length || j === text2.length) return 0;
    if (text1[i] === text2[j]) return 1 + f(i + 1, j + 1);
    return Math.max(f(i + 1, j), f(i, j + 1));
  };
  return f(0, 0);
}`,
  },
  "partition-equal-subset-sum": {
    expected: "O(n·soma)",
    tests: (rnd) => {
      // Todos múltiplos de 4, exceto um 2: a soma é par, mas a metade é ímpar e nunca é alcançada.
      const nums = Array.from({ length: 199 }, () => 4 * rnd.int(1, 25));
      nums.push(2);
      return [{ label: "n = 200, resposta false", args: [rnd.shuffle(nums)] }];
    },
    // Pega/não pega cada número sem memorização (podando somas acima do alvo): O(2^n).
    naive: `function canPartition(nums) {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2 !== 0) return false;
  const target = total / 2;
  const f = (i, s) => {
    if (s === target) return true;
    if (i === nums.length || s > target) return false;
    return f(i + 1, s + nums[i]) || f(i + 1, s);
  };
  return f(0, 0);
}`,
  },
  "coin-change-ii": {
    expected: "O(amount·moedas)",
    tests: () => [{ label: "amount = 3.000, 6 moedas", args: [3000, [11, 13, 17, 19, 23, 29]] }],
    naive: `function change(amount, coins) {
  const f = (i, a) => {
    if (a === 0) return 1;
    if (i === coins.length) return 0;
    return f(i + 1, a) + (a >= coins[i] ? f(i, a - coins[i]) : 0);
  };
  return f(0, amount);
}`,
  },
  "edit-distance": {
    expected: "O(m·n)",
    tests: (rnd) => [{ label: "m = n = 500", args: [rnd.string(500), rnd.string(500)] }],
    naive: `function minDistance(word1, word2) {
  const f = (i, j) => {
    if (i === word1.length) return word2.length - j;
    if (j === word2.length) return word1.length - i;
    if (word1[i] === word2[j]) return f(i + 1, j + 1);
    return 1 + Math.min(f(i + 1, j + 1), f(i + 1, j), f(i, j + 1));
  };
  return f(0, 0);
}`,
  },
  "regular-expression-matching": {
    expected: "O(m·n)",
    tests: () => [{ label: "s = \"a\"×30, p = \"a*\"×15 + \"b\"", args: ["a".repeat(30), "a*".repeat(15) + "b"] }],
    // Backtracking sem memorização: cada "a*" tenta consumir 0, 1, 2... letras, O(2^n) combinações.
    naive: `function isMatch(s, p) {
  const f = (i, j) => {
    if (j === p.length) return i === s.length;
    const first = i < s.length && (p[j] === "." || p[j] === s[i]);
    if (j + 1 < p.length && p[j + 1] === "*") return f(i, j + 2) || (first && f(i + 1, j));
    return first && f(i + 1, j + 1);
  };
  return f(0, 0);
}`,
  },
});
