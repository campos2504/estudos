window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "contains-duplicate": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000, sem duplicatas", args: [rnd.shuffle(Array.from({ length: 100000 }, (_, i) => i * 7 - 300000))] }],
    naive: `function containsDuplicate(nums) {
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++)
      if (nums[i] === nums[j]) return true;
  return false;
}`,
  },
  "two-sum": {
    expected: "O(n)",
    tests: (rnd) => {
      // Múltiplos de 4 embaralhados; os dois últimos valem ≡ 1 (mod 4): a única soma ≡ 2 (mod 4) é desse par.
      const n = 100000;
      const a = rnd.shuffle(Array.from({ length: n }, (_, i) => i * 4));
      a[n - 2] += 1;
      a[n - 1] += 1;
      return [{ label: "n = 100.000, par único no fim", args: [a, a[n - 2] + a[n - 1]] }];
    },
    naive: `function twoSum(nums, target) {
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++)
      if (nums[i] + nums[j] === target) return [i, j];
  return [];
}`,
  },
  "valid-anagram": {
    expected: "O(n)",
    tests: (rnd) => {
      const s = rnd.string(200000);
      const t = rnd.shuffle(s.split("")).join("");
      return [{ label: "n = 200.000, é anagrama", args: [s, t] }];
    },
    // Para cada letra de s, procura e remove uma ocorrência em t: O(n²).
    naive: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const rest = t.split("");
  for (const c of s) {
    const i = rest.indexOf(c);
    if (i === -1) return false;
    rest.splice(i, 1);
  }
  return true;
}`,
  },
  "group-anagrams": {
    expected: "O(n·k log k)",
    tests: (rnd) => {
      // ~10.000 grupos distintos com 2 palavras cada.
      const strs = [];
      for (let g = 0; g < 10000; g++) {
        const w = rnd.string(8);
        strs.push(w, rnd.shuffle(w.split("")).join(""));
      }
      return [{ label: "20.000 palavras, ~10.000 grupos", args: [rnd.shuffle(strs)] }];
    },
    // Compara cada palavra com o representante de cada grupo já criado: O(n · grupos · k).
    naive: `function groupAnagrams(strs) {
  const same = (a, b) => {
    if (a.length !== b.length) return false;
    const cnt = {};
    for (const c of a) cnt[c] = (cnt[c] || 0) + 1;
    for (const c of b) { if (!cnt[c]) return false; cnt[c]--; }
    return true;
  };
  const groups = [];
  for (const s of strs) {
    let g = groups.find((grp) => same(grp[0], s));
    if (g) g.push(s);
    else groups.push([s]);
  }
  return groups;
}`,
  },
  "longest-consecutive-sequence": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000, uma sequência só", args: [rnd.shuffle(Array.from({ length: 100000 }, (_, i) => i - 50000))] }],
    // Usa Set, mas conta a sequência a partir de TODO elemento (sem checar se x - 1 existe): O(n²).
    naive: `function longestConsecutive(nums) {
  const set = new Set(nums);
  let best = 0;
  for (const x of set) {
    let len = 1;
    while (set.has(x + len)) len++;
    best = Math.max(best, len);
  }
  return best;
}`,
  },
});
