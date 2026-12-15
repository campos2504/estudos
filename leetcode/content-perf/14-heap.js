window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "last-stone-weight": {
    expected: "O(n log n)",
    tests: (rnd) => [{ label: "n = 30.000", args: [rnd.array(30000, 1, 1000000000)] }],
    // Reordena o array inteiro a cada rodada: O(n² log n).
    naive: `function lastStoneWeight(stones) {
  stones = stones.slice();
  while (stones.length > 1) {
    stones.sort((a, b) => b - a);
    const y = stones.shift();
    const x = stones.shift();
    if (y > x) stones.push(y - x);
  }
  return stones.length ? stones[0] : 0;
}`,
  },
  "kth-largest-array": {
    expected: "O(n log k)",
    tests: (rnd) => [{ label: "n = 100.000, k = 50.000", args: [rnd.array(100000, -10000, 10000), 50000] }],
    // Remove o máximo k vezes, cada uma com uma varredura linear: O(n·k).
    naive: `function findKthLargest(nums, k) {
  nums = nums.slice();
  let best = 0;
  for (let t = 0; t < k; t++) {
    let idx = 0;
    for (let i = 1; i < nums.length; i++) if (nums[i] > nums[idx]) idx = i;
    best = nums[idx];
    nums[idx] = nums[nums.length - 1];
    nums.pop();
  }
  return best;
}`,
  },
  "top-k-frequent": {
    expected: "O(n log k)",
    tests: (rnd) => {
      // 30.000 valores aparecem 2 vezes e 30.000 aparecem 1 vez: a resposta (k = 30.000) é única.
      const nums = [];
      for (let i = 0; i < 60000; i++) {
        nums.push(i * 7 - 200000);
        if (i % 2 === 0) nums.push(i * 7 - 200000);
      }
      return [{ label: "n = 90.000, 60.000 valores distintos, k = 30.000", args: [rnd.shuffle(nums), 30000] }];
    },
    // Escolhe o mais frequente k vezes varrendo o mapa inteiro: O(n + m·k).
    naive: `function topKFrequent(nums, k) {
  const count = new Map();
  for (const x of nums) count.set(x, (count.get(x) || 0) + 1);
  const res = [];
  for (let t = 0; t < k; t++) {
    let best = null, bestFreq = -1;
    for (const [num, freq] of count) if (freq > bestFreq) { best = num; bestFreq = freq; }
    res.push(best);
    count.delete(best);
  }
  return res;
}`,
  },
  "k-closest-points": {
    expected: "O(n log k)",
    tests: (rnd) => {
      // Distâncias distintas em torno do k-ésimo ponto, para que a resposta seja única.
      const n = 60000, k = 30000;
      for (;;) {
        const pts = Array.from({ length: n }, () => [rnd.int(-10000, 10000), rnd.int(-10000, 10000)]);
        const d = pts.map(([x, y]) => x * x + y * y).sort((a, b) => a - b);
        if (d[k - 1] !== d[k]) return [{ label: "n = 60.000, k = 30.000", args: [pts, k] }];
      }
    },
    // Seleciona o mais próximo k vezes com varredura linear: O(n·k).
    naive: `function kClosest(points, k) {
  const pts = points.slice();
  const res = [];
  for (let t = 0; t < k; t++) {
    let idx = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i], [a, b] = pts[idx];
      if (x * x + y * y < a * a + b * b) idx = i;
    }
    res.push(pts[idx]);
    pts[idx] = pts[pts.length - 1];
    pts.pop();
  }
  return res;
}`,
  },
  "kth-largest-stream": {
    expected: "O(log k) por add",
    tests: (rnd) => {
      const ops = ["KthLargest"], args = [[10000, rnd.array(20000, -100000, 100000)]];
      for (let i = 0; i < 20000; i++) {
        ops.push("add");
        args.push([rnd.int(-100000, 100000)]);
      }
      return [{ label: "k = 10.000, 20.000 iniciais + 20.000 add", ops, args }];
    },
    // Guarda tudo e reordena a cada add: O(n log n) por chamada.
    naive: `class KthLargest {
  constructor(k, nums) {
    this.k = k;
    this.nums = nums.slice();
  }
  add(val) {
    this.nums.push(val);
    this.nums.sort((a, b) => b - a);
    return this.nums[this.k - 1];
  }
}`,
  },
  "median-data-stream": {
    expected: "O(log n) por addNum",
    tests: (rnd) => {
      const ops = ["MedianFinder"], args = [[]];
      for (let i = 0; i < 20000; i++) {
        ops.push("addNum");
        args.push([rnd.int(-100000, 100000)]);
        if (i % 2 === 1) {
          ops.push("findMedian");
          args.push([]);
        }
      }
      return [{ label: "20.000 addNum + 10.000 findMedian", ops, args }];
    },
    // Ordena a lista inteira a cada findMedian: O(n log n) por consulta.
    naive: `class MedianFinder {
  constructor() {
    this.nums = [];
  }
  addNum(num) {
    this.nums.push(num);
  }
  findMedian() {
    const s = this.nums.slice().sort((a, b) => a - b);
    const n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }
}`,
  },
  "merge-k-sorted-lists": {
    expected: "O(N log k)",
    tests: (rnd) => {
      const lists = Array.from({ length: 10000 }, () => rnd.array(20, -100000, 100000).sort((a, b) => a - b));
      return [{ label: "k = 10.000 listas de 20 elementos", args: [lists] }];
    },
    // Procura o menor entre as k cabeças a cada passo: O(N·k).
    naive: `function mergeKLists(lists) {
  const idx = new Array(lists.length).fill(0);
  const res = [];
  for (;;) {
    let best = -1;
    for (let i = 0; i < lists.length; i++) {
      if (idx[i] < lists[i].length && (best === -1 || lists[i][idx[i]] < lists[best][idx[best]])) best = i;
    }
    if (best === -1) return res;
    res.push(lists[best][idx[best]++]);
  }
}`,
  },
});
