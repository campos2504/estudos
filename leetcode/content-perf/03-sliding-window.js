window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "best-time-buy-sell-stock": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000", args: [rnd.array(100000, 0, 10000)] }],
    naive: `function maxProfit(prices) {
  let best = 0;
  for (let i = 0; i < prices.length; i++)
    for (let j = i + 1; j < prices.length; j++)
      best = Math.max(best, prices[j] - prices[i]);
  return best;
}`,
  },
  "maximum-average-subarray-i": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 200.000, k = 100.000", args: [rnd.array(200000, -10000, 10000), 100000] }],
    // Recalcula a soma de cada janela do zero: O(n·k).
    naive: `function findMaxAverage(nums, k) {
  let best = -Infinity;
  for (let i = 0; i + k <= nums.length; i++) {
    let sum = 0;
    for (let j = i; j < i + k; j++) sum += nums[j];
    best = Math.max(best, sum);
  }
  return best / k;
}`,
  },
  "longest-substring-without-repeating": {
    expected: "O(n)",
    tests: (rnd) => {
      // Ciclos de 95 caracteres ASCII imprimíveis distintos (em ordem embaralhada): janelas longas.
      const alpha = rnd.shuffle(Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)));
      const n = 1000000;
      const s = Array.from({ length: n }, (_, i) => alpha[i % 95]).join("");
      return [{ label: "n = 1.000.000, 95 caracteres distintos", args: [s] }];
    },
    // Recomeça a janela em cada posição: O(n·m), m = tamanho do alfabeto.
    naive: `function lengthOfLongestSubstring(s) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set();
    for (let j = i; j < s.length && !seen.has(s[j]); j++) seen.add(s[j]);
    best = Math.max(best, seen.size);
  }
  return best;
}`,
  },
  "longest-repeating-character-replacement": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000, k = 50.000", args: [rnd.string(100000, "ABCDEFGHIJKLMNOPQRSTUVWXYZ"), 50000] }],
    // Para cada início, estende a janela até ficar inválida: O(n²).
    naive: `function characterReplacement(s, k) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const count = new Array(26).fill(0);
    let maxFreq = 0;
    for (let j = i; j < s.length; j++) {
      const c = s.charCodeAt(j) - 65;
      maxFreq = Math.max(maxFreq, ++count[c]);
      if (j - i + 1 - maxFreq > k) break;
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  },
  "permutation-in-string": {
    expected: "O(n)",
    tests: (rnd) => {
      // s1 tem um "z"; s2 não tem "z" até a permutação colocada no fim.
      const s1 = rnd.string(4999) + "z";
      const s2 = rnd.string(100000, "abcdefghijklmnopqrstuvwxy") + rnd.shuffle(s1.split("")).join("");
      return [{ label: "|s1| = 5.000, |s2| = 105.000, permutação no fim", args: [s1, s2] }];
    },
    // Conta as letras de cada janela do zero: O(n·m).
    naive: `function checkInclusion(s1, s2) {
  const cnt = (str) => {
    const c = new Array(26).fill(0);
    for (const ch of str) c[ch.charCodeAt(0) - 97]++;
    return c.join(",");
  };
  const target = cnt(s1);
  for (let i = 0; i + s1.length <= s2.length; i++)
    if (cnt(s2.slice(i, i + s1.length)) === target) return true;
  return false;
}`,
  },
  "minimum-window-substring": {
    expected: "O(n)",
    tests: (rnd) => {
      // Um único "z" no meio de s; t exige esse "z".
      const n = 100000;
      const s = rnd.string(n / 2, "abcdefghijklmnopqrstuvwxy") + "z" + rnd.string(n / 2, "abcdefghijklmnopqrstuvwxy");
      const t = "z" + rnd.string(30, "abcdefghijklmnopqrstuvwxy");
      return [{ label: "|s| = 100.000, |t| = 31", args: [s, t] }];
    },
    // Para cada início, estende o fim até cobrir t: O(n²).
    naive: `function minWindow(s, t) {
  const need = new Map();
  for (const c of t) need.set(c, (need.get(c) || 0) + 1);
  let best = "";
  for (let i = 0; i < s.length; i++) {
    const win = new Map();
    let formed = 0;
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      win.set(c, (win.get(c) || 0) + 1);
      if (need.has(c) && win.get(c) === need.get(c)) formed++;
      if (formed === need.size) {
        if (!best || j - i + 1 < best.length) best = s.slice(i, j + 1);
        break;
      }
    }
  }
  return best;
}`,
  },
});
