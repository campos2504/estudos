// Pulado: insert-interval (a alternativa simples, inserir e reordenar, é O(n log n): diferença pequena demais para medir com folga).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "meeting-rooms": {
    expected: "O(n log n)",
    tests: (rnd) => {
      // Reuniões disjuntas embaralhadas: resposta true, a força bruta não para cedo.
      const iv = Array.from({ length: 60000 }, (_, i) => [i * 10, i * 10 + rnd.int(1, 10)]);
      return [{ label: "n = 60.000, sem conflitos", args: [rnd.shuffle(iv)] }];
    },
    // Compara todos os pares: O(n²).
    naive: `function canAttendMeetings(intervals) {
  for (let i = 0; i < intervals.length; i++)
    for (let j = i + 1; j < intervals.length; j++)
      if (intervals[i][0] < intervals[j][1] && intervals[j][0] < intervals[i][1]) return false;
  return true;
}`,
  },
  "merge-intervals": {
    expected: "O(n log n)",
    tests: (rnd) => {
      // Muitos blocos disjuntos (alguns se sobrepõem), em ordem aleatória.
      const iv = [];
      for (let i = 0; i < 30000; i++) {
        const s = i * 20 + rnd.int(0, 5);
        iv.push([s, s + rnd.int(0, 18)]);
      }
      return [{ label: "n = 30.000, ordem aleatória", args: [rnd.shuffle(iv)] }];
    },
    // Sem ordenar: cada intervalo é fundido contra todos os já guardados: O(n²).
    naive: `function merge(intervals) {
  let res = [];
  for (const iv of intervals) {
    let [ini, fim] = iv;
    let changed = true;
    while (changed) {
      changed = false;
      const rest = [];
      for (const [a, b] of res) {
        if (a <= fim && ini <= b) { ini = Math.min(ini, a); fim = Math.max(fim, b); changed = true; }
        else rest.push([a, b]);
      }
      res = rest;
    }
    res.push([ini, fim]);
  }
  return res.sort((x, y) => x[0] - y[0]);
}`,
  },
  "non-overlapping-intervals": {
    expected: "O(n log n)",
    tests: (rnd) => {
      const iv = Array.from({ length: 50000 }, () => {
        const s = rnd.int(0, 1000000);
        return [s, s + rnd.int(1, 200)];
      });
      return [{ label: "n = 50.000", args: [iv] }];
    },
    // DP estilo LIS (ordenado por início): O(n²).
    naive: `function eraseOverlapIntervals(intervals) {
  const iv = intervals.slice().sort((a, b) => a[0] - b[0]);
  const n = iv.length;
  if (!n) return 0;
  const dp = new Array(n).fill(1);
  let best = 1;
  for (let i = 1; i < n; i++) {
    for (let j = 0; j < i; j++) if (iv[j][1] <= iv[i][0] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;
    if (dp[i] > best) best = dp[i];
  }
  return n - best;
}`,
  },
  "jump-game": {
    expected: "O(n)",
    tests: () => {
      // Todos os saltos param exatamente no zero da posição b: resposta false.
      const b = 100000;
      const nums = Array.from({ length: b + 2 }, (_, i) => (i < b ? b - i : i === b ? 0 : 1));
      return [{ label: "n = 100.002, barreira no fim", args: [nums] }];
    },
    // Marca, a partir de cada posição alcançável, todas as posições do salto: O(n·max).
    naive: `function canJump(nums) {
  const n = nums.length;
  const reach = new Array(n).fill(false);
  reach[0] = true;
  for (let i = 0; i < n; i++) {
    if (!reach[i]) continue;
    for (let j = i + 1; j <= i + nums[i] && j < n; j++) reach[j] = true;
  }
  return reach[n - 1];
}`,
  },
  "gas-station": {
    expected: "O(n)",
    tests: () => {
      // Saldo zero em todos os postos, menos o último (muito negativo): de qualquer início
      // a simulação anda até o último posto antes de falhar. Resposta -1.
      const n = 70000;
      const gas = new Array(n).fill(5);
      const cost = new Array(n).fill(5);
      cost[n - 1] = 6;
      return [{ label: "n = 70.000, sem resposta", args: [gas, cost] }];
    },
    // Simula a volta a partir de cada posto: O(n²).
    naive: `function canCompleteCircuit(gas, cost) {
  const n = gas.length;
  for (let s = 0; s < n; s++) {
    let tank = 0, ok = true;
    for (let k = 0; k < n; k++) {
      const i = (s + k) % n;
      tank += gas[i] - cost[i];
      if (tank < 0) { ok = false; break; }
    }
    if (ok) return s;
  }
  return -1;
}`,
  },
  "meeting-rooms-ii": {
    expected: "O(n log n)",
    tests: (rnd) => {
      const iv = Array.from({ length: 25000 }, () => {
        const s = rnd.int(0, 1000000);
        return [s, s + rnd.int(1, 20000)];
      });
      return [{ label: "n = 25.000", args: [iv] }];
    },
    // Para cada início, conta quantas reuniões estão em andamento: O(n²).
    naive: `function minMeetingRooms(intervals) {
  let best = 0;
  for (const [s] of intervals) {
    let count = 0;
    for (const [a, b] of intervals) if (a <= s && s < b) count++;
    best = Math.max(best, count);
  }
  return best;
}`,
  },
});
