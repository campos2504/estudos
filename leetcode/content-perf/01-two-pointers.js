window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "move-zeroes": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 500.000, metade zeros", args: [Array.from({ length: 500000 }, () => (rnd() < 0.5 ? 0 : rnd.int(1, 9)))] }],
    // Remove cada zero com splice e coloca no fim: O(n²).
    naive: `function moveZeroes(nums) {
  let n = nums.length;
  for (let i = 0; i < n; ) {
    if (nums[i] === 0) { nums.splice(i, 1); nums.push(0); n--; }
    else i++;
  }
}`,
  },
  "two-sum-ii": {
    expected: "O(n)",
    tests: (rnd) => {
      // Múltiplos de 4, exceto dois valores ≡ 1 (mod 4): a única soma ≡ 2 (mod 4) é desse par.
      const n = 100000;
      const a = Array.from({ length: n }, (_, i) => i * 4);
      a[n / 2 - 1] += 1;
      a[n / 2] += 1;
      return [{ label: "n = 100.000, par único no meio", args: [a, a[n / 2 - 1] + a[n / 2]] }];
    },
    naive: `function twoSum(numbers, target) {
  for (let i = 0; i < numbers.length; i++)
    for (let j = i + 1; j < numbers.length; j++)
      if (numbers[i] + numbers[j] === target) return [i + 1, j + 1];
  return [];
}`,
  },
  "three-sum": {
    expected: "O(n²)",
    limitMs: 1500,
    tests: (rnd) => [{ label: "n = 2.000", args: [rnd.array(2000, -50000, 50000)] }],
    naive: `function threeSum(nums) {
  const seen = new Set(), res = [];
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++)
      for (let k = j + 1; k < nums.length; k++)
        if (nums[i] + nums[j] + nums[k] === 0) {
          const t = [nums[i], nums[j], nums[k]].sort((a, b) => a - b);
          const key = t.join(",");
          if (!seen.has(key)) { seen.add(key); res.push(t); }
        }
  return res;
}`,
  },
  "container-most-water": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000", args: [rnd.array(100000, 0, 10000)] }],
    naive: `function maxArea(height) {
  let best = 0;
  for (let i = 0; i < height.length; i++)
    for (let j = i + 1; j < height.length; j++)
      best = Math.max(best, Math.min(height[i], height[j]) * (j - i));
  return best;
}`,
  },
  "trapping-rain-water": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000", args: [rnd.array(100000, 0, 10000)] }],
    naive: `function trap(height) {
  let water = 0;
  for (let i = 0; i < height.length; i++) {
    let l = 0, r = 0;
    for (let j = 0; j <= i; j++) l = Math.max(l, height[j]);
    for (let j = i; j < height.length; j++) r = Math.max(r, height[j]);
    water += Math.min(l, r) - height[i];
  }
  return water;
}`,
  },
});
