window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "number-of-recent-calls": {
    expected: "O(1) amortizado por ping",
    tests: (rnd) => {
      const ops = ["RecentCounter"], args = [[]];
      let t = 0;
      for (let i = 0; i < 100000; i++) {
        t += rnd.int(1, 10);
        ops.push("ping");
        args.push([t]);
      }
      return [{ label: "100.000 pings", ops, args }];
    },
    // Guarda todos os pings e conta os recentes percorrendo o histórico inteiro: O(n) por ping.
    naive: `class RecentCounter {
  constructor() {
    this.calls = [];
  }

  ping(t) {
    this.calls.push(t);
    let count = 0;
    for (const c of this.calls) if (c >= t - 3000) count++;
    return count;
  }
}`,
  },
  "design-circular-deque": {
    expected: "O(1) por operação",
    limitMs: 500,
    tests: (rnd) => {
      const k = 100000;
      const ops = ["MyCircularDeque"], args = [[k]];
      for (let i = 0; i < k; i++) {
        ops.push("insertFront");
        args.push([rnd.int(0, 1000)]);
      }
      for (let i = 0; i < 50000; i++) {
        ops.push("deleteLast", "insertFront");
        args.push([], [rnd.int(0, 1000)]);
      }
      return [{ label: "k = 100.000, 200.000 operações", ops, args }];
    },
    // Array comum com unshift/pop: inserir na frente desloca todos os elementos, O(n).
    naive: `class MyCircularDeque {
  constructor(k) {
    this.k = k;
    this.a = [];
  }

  insertFront(value) {
    if (this.isFull()) return false;
    this.a.unshift(value);
    return true;
  }

  insertLast(value) {
    if (this.isFull()) return false;
    this.a.push(value);
    return true;
  }

  deleteFront() {
    if (this.isEmpty()) return false;
    this.a.shift();
    return true;
  }

  deleteLast() {
    if (this.isEmpty()) return false;
    this.a.pop();
    return true;
  }

  getFront() {
    return this.isEmpty() ? -1 : this.a[0];
  }

  getRear() {
    return this.isEmpty() ? -1 : this.a[this.a.length - 1];
  }

  isEmpty() {
    return this.a.length === 0;
  }

  isFull() {
    return this.a.length === this.k;
  }
}`,
  },
  "longest-subarray-abs-diff-limit": {
    expected: "O(n)",
    tests: (rnd) => {
      // Passeio aleatório: as janelas válidas são longas.
      const n = 100000;
      const a = [500000];
      for (let i = 1; i < n; i++) a.push(a[i - 1] + rnd.int(-10, 10));
      return [{ label: "n = 100.000, limit = 2.000", args: [a, 2000] }];
    },
    // Para cada início, estende acompanhando mínimo e máximo até estourar o limite: O(n²) aqui.
    naive: `function longestSubarray(nums, limit) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let mn = nums[i], mx = nums[i];
    for (let j = i; j < nums.length; j++) {
      mn = Math.min(mn, nums[j]);
      mx = Math.max(mx, nums[j]);
      if (mx - mn > limit) break;
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  },
  "jump-game-vi": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000, k = 50.000", args: [rnd.array(100000, -10000, 10000), 50000] }],
    // DP olhando os k anteriores a cada passo: O(n·k).
    naive: `function maxResult(nums, k) {
  const n = nums.length;
  const dp = new Array(n).fill(-Infinity);
  dp[0] = nums[0];
  for (let i = 1; i < n; i++) {
    let best = -Infinity;
    for (let j = Math.max(0, i - k); j < i; j++) best = Math.max(best, dp[j]);
    dp[i] = nums[i] + best;
  }
  return dp[n - 1];
}`,
  },
  "sliding-window-maximum": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 200.000, k = 100.000", args: [rnd.array(200000, -10000, 10000), 100000] }],
    naive: `function maxSlidingWindow(nums, k) {
  const res = [];
  for (let i = 0; i + k <= nums.length; i++) {
    let mx = -Infinity;
    for (let j = i; j < i + k; j++) mx = Math.max(mx, nums[j]);
    res.push(mx);
  }
  return res;
}`,
  },
  "shortest-subarray-sum-at-least-k": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000, resposta longa", args: [rnd.array(100000, -90, 100), 250000] }],
    // Para cada início, estende até a soma alcançar k: O(n²).
    naive: `function shortestSubarray(nums, k) {
  let best = Infinity;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length && j - i + 1 < best; j++) {
      sum += nums[j];
      if (sum >= k) { best = j - i + 1; break; }
    }
  }
  return best === Infinity ? -1 : best;
}`,
  },
  "constrained-subsequence-sum": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000, k = 50.000", args: [rnd.array(100000, -10000, 10000), 50000] }],
    naive: `function constrainedSubsetSum(nums, k) {
  const n = nums.length;
  const dp = new Array(n);
  let best = -Infinity;
  for (let i = 0; i < n; i++) {
    let prev = 0;
    for (let j = Math.max(0, i - k); j < i; j++) prev = Math.max(prev, dp[j]);
    dp[i] = nums[i] + prev;
    best = Math.max(best, dp[i]);
  }
  return best;
}`,
  },
});
