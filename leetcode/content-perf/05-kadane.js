window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "maximum-subarray": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000", args: [rnd.array(100000, -10000, 10000)] }],
    naive: `function maxSubArray(nums) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      best = Math.max(best, sum);
    }
  }
  return best;
}`,
  },
  "maximum-absolute-sum-subarray": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000", args: [rnd.array(100000, -10000, 10000)] }],
    naive: `function maxAbsoluteSum(nums) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      best = Math.max(best, Math.abs(sum));
    }
  }
  return best;
}`,
  },
  "maximum-sum-circular-subarray": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 50.000", args: [rnd.array(50000, -30000, 30000)] }],
    // Testa todo início e todo comprimento, dando a volta no array: O(n²).
    naive: `function maxSubarraySumCircular(nums) {
  const n = nums.length;
  let best = -Infinity;
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let len = 1; len <= n; len++) {
      sum += nums[(i + len - 1) % n];
      best = Math.max(best, sum);
    }
  }
  return best;
}`,
  },
  "maximum-product-subarray": {
    expected: "O(n)",
    tests: (rnd) => {
      // ±1 com alguns ±2: os produtos não estouram.
      const n = 100000;
      const a = Array.from({ length: n }, () => (rnd() < 0.5 ? -1 : 1));
      for (let i = 0; i < 30; i++) a[rnd.int(0, n - 1)] = rnd() < 0.5 ? -2 : 2;
      return [{ label: "n = 100.000", args: [a] }];
    },
    naive: `function maxProduct(nums) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let p = 1;
    for (let j = i; j < nums.length; j++) {
      p *= nums[j];
      best = Math.max(best, p);
    }
  }
  return best;
}`,
  },
  "longest-turbulent-subarray": {
    expected: "O(n)",
    tests: (rnd) => {
      // Zigue-zague quase perfeito: subarrays turbulentos muito longos.
      const n = 100000;
      const a = Array.from({ length: n }, (_, i) => (i % 2 ? rnd.int(500, 1000) : rnd.int(0, 499)));
      a[n / 2] = a[n / 2 - 1];
      return [{ label: "n = 100.000, zigue-zague", args: [a] }];
    },
    // Para cada início, estende enquanto continuar turbulento: O(n²) aqui.
    naive: `function maxTurbulenceSize(arr) {
  let best = 1;
  for (let i = 0; i < arr.length; i++) {
    let j = i;
    while (j + 1 < arr.length && arr[j] !== arr[j + 1] &&
           (j === i || Math.sign(arr[j] - arr[j - 1]) !== Math.sign(arr[j + 1] - arr[j]))) j++;
    best = Math.max(best, j - i + 1);
  }
  return best;
}`,
  },
  "maximum-subarray-sum-one-deletion": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000", args: [rnd.array(100000, -10000, 10000)] }],
    // Para cada subarray, soma e menor elemento (remove o menor se ajudar): O(n²).
    naive: `function maximumSum(arr) {
  let best = -Infinity;
  for (let i = 0; i < arr.length; i++) {
    let sum = 0, min = Infinity;
    for (let j = i; j < arr.length; j++) {
      sum += arr[j];
      min = Math.min(min, arr[j]);
      best = Math.max(best, sum);
      if (j > i) best = Math.max(best, sum - min);
    }
  }
  return best;
}`,
  },
});
