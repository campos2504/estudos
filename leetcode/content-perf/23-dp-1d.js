window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "climbing-stairs": {
    expected: "O(n)",
    tests: () => [{ label: "n = 45", args: [45] }],
    // Recursão sem memorização: recalcula os mesmos degraus, O(2^n).
    naive: `function climbStairs(n) {
  if (n <= 1) return 1;
  return climbStairs(n - 1) + climbStairs(n - 2);
}`,
  },
  "min-cost-climbing-stairs": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 1.000", args: [rnd.array(1000, 0, 999)] }],
    naive: `function minCostClimbingStairs(cost) {
  const n = cost.length;
  const f = (i) => (i >= n ? 0 : cost[i] + Math.min(f(i + 1), f(i + 2)));
  return Math.min(f(0), f(1));
}`,
  },
  "house-robber": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100", args: [rnd.array(100, 0, 400)] }],
    naive: `function rob(nums) {
  const f = (i) => (i >= nums.length ? 0 : Math.max(f(i + 1), nums[i] + f(i + 2)));
  return f(0);
}`,
  },
  "house-robber-ii": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100", args: [rnd.array(100, 0, 1000)] }],
    naive: `function rob(nums) {
  const n = nums.length;
  if (n === 1) return nums[0];
  const f = (i, hi) => (i > hi ? 0 : Math.max(f(i + 1, hi), nums[i] + f(i + 2, hi)));
  return Math.max(f(0, n - 2), f(1, n - 1));
}`,
  },
  "coin-change": {
    expected: "O(amount·moedas)",
    tests: () => [{ label: "6 moedas, amount = 9.973", args: [[3, 7, 11, 13, 17, 19], 9973] }],
    // Recursão sem memorização sobre o valor restante: exponencial.
    naive: `function coinChange(coins, amount) {
  const f = (a) => {
    if (a === 0) return 0;
    if (a < 0) return Infinity;
    let best = Infinity;
    for (const c of coins) best = Math.min(best, f(a - c) + 1);
    return best;
  };
  const r = f(amount);
  return r === Infinity ? -1 : r;
}`,
  },
  "decode-ways": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 44 (só dígitos 1 e 2)", args: [rnd.string(44, "12")] }],
    naive: `function numDecodings(s) {
  const f = (i) => {
    if (i === s.length) return 1;
    if (s[i] === "0") return 0;
    let ways = f(i + 1);
    if (i + 1 < s.length && Number(s.slice(i, i + 2)) <= 26) ways += f(i + 2);
    return ways;
  };
  return f(0);
}`,
  },
  "word-break": {
    expected: "O(n²)",
    tests: () => [{
      label: "s = \"a\"×300 + \"b\"",
      args: ["a".repeat(300) + "b", Array.from({ length: 10 }, (_, i) => "a".repeat(i + 1))],
    }],
    // Tenta todos os cortes recursivamente sem memorizar: exponencial.
    naive: `function wordBreak(s, wordDict) {
  const dict = new Set(wordDict);
  const f = (i) => {
    if (i === s.length) return true;
    for (let j = i + 1; j <= s.length; j++) if (dict.has(s.slice(i, j)) && f(j)) return true;
    return false;
  };
  return f(0);
}`,
  },
  "longest-increasing-subsequence": {
    expected: "O(n²)",
    tests: (rnd) => [{ label: "n = 2.500", args: [rnd.array(2500, -10000, 10000)] }],
    // Pega/não pega cada elemento, sem memorização: O(2^n).
    naive: `function lengthOfLIS(nums) {
  const go = (i, prev) => {
    if (i === nums.length) return 0;
    let best = go(i + 1, prev);
    if (prev === -1 || nums[i] > nums[prev]) best = Math.max(best, 1 + go(i + 1, i));
    return best;
  };
  return go(0, -1);
}`,
  },
});
