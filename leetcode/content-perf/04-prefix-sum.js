window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "running-sum-1d-array": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 150.000", args: [rnd.array(150000, -1000, 1000)] }],
    // Soma cada prefixo do zero: O(n²).
    naive: `function runningSum(nums) {
  const res = [];
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = 0; j <= i; j++) sum += nums[j];
    res.push(sum);
  }
  return res;
}`,
  },
  "range-sum-query-immutable": {
    expected: "O(1) por consulta",
    tests: (rnd) => {
      const n = 100000, q = 50000;
      const ops = ["NumArray"], args = [[rnd.array(n, -100000, 100000)]];
      for (let i = 0; i < q; i++) {
        const l = rnd.int(0, n / 4), r = rnd.int((3 * n) / 4, n - 1);
        ops.push("sumRange");
        args.push([l, r]);
      }
      return [{ label: "n = 100.000, 50.000 consultas", ops, args }];
    },
    // Soma o intervalo a cada consulta: O(n) por consulta.
    naive: `class NumArray {
  constructor(nums) {
    this.nums = nums;
  }

  sumRange(left, right) {
    let sum = 0;
    for (let i = left; i <= right; i++) sum += this.nums[i];
    return sum;
  }
}`,
  },
  "find-pivot-index": {
    expected: "O(n)",
    tests: (rnd) => {
      // Valores positivos; o pivô fica perto do fim.
      const n = 100000, p = n - 10;
      const a = rnd.array(n, 1, 100);
      let left = 0, right = 0;
      for (let i = 0; i < p; i++) left += a[i];
      for (let i = p + 1; i < n - 1; i++) right += a[i];
      a[n - 1] = left - right;
      return [{ label: "n = 100.000, pivô perto do fim", args: [a] }];
    },
    // Recalcula as somas à esquerda e à direita de cada índice: O(n²).
    naive: `function pivotIndex(nums) {
  for (let i = 0; i < nums.length; i++) {
    let left = 0, right = 0;
    for (let j = 0; j < i; j++) left += nums[j];
    for (let j = i + 1; j < nums.length; j++) right += nums[j];
    if (left === right) return i;
  }
  return -1;
}`,
  },
  "product-except-self": {
    expected: "O(n)",
    tests: (rnd) => {
      // ±1 com alguns ±2 (os produtos cabem com folga em um double).
      const n = 100000;
      const a = Array.from({ length: n }, () => (rnd() < 0.5 ? -1 : 1));
      for (let i = 0; i < 30; i++) a[rnd.int(0, n - 1)] = rnd() < 0.5 ? -2 : 2;
      return [{ label: "n = 100.000", args: [a] }];
    },
    naive: `function productExceptSelf(nums) {
  const res = [];
  for (let i = 0; i < nums.length; i++) {
    let p = 1;
    for (let j = 0; j < nums.length; j++) if (j !== i) p *= nums[j];
    res.push(p);
  }
  return res;
}`,
  },
  "subarray-sum-equals-k": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000", args: [rnd.array(100000, -100, 100), 50] }],
    naive: `function subarraySum(nums, k) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      if (sum === k) count++;
    }
  }
  return count;
}`,
  },
  "contiguous-array": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000", args: [Array.from({ length: 100000 }, () => (rnd() < 0.5 ? 0 : 1))] }],
    naive: `function findMaxLength(nums) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j] === 1 ? 1 : -1;
      if (sum === 0) best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  },
});
