// Pulados: evaluate-reverse-polish-notation (toda solução natural já é O(n); não há força bruta comum mais lenta).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "valid-parentheses": {
    expected: "O(n)",
    tests: (rnd) => {
      // Abre 100.000 parênteses de tipos aleatórios e fecha todos na ordem inversa (aninhamento máximo).
      const opens = Array.from({ length: 100000 }, () => "([{"[rnd.int(0, 2)]);
      const close = { "(": ")", "[": "]", "{": "}" };
      const s = opens.join("") + opens.map((c) => close[c]).reverse().join("");
      return [{ label: "n = 200.000, aninhamento máximo", args: [s] }];
    },
    // Remove pares adjacentes "()", "[]", "{}" até não sobrar nenhum: O(n²).
    naive: `function isValid(s) {
  while (s.includes("()") || s.includes("[]") || s.includes("{}")) {
    s = s.replaceAll("()", "").replaceAll("[]", "").replaceAll("{}", "");
  }
  return s.length === 0;
}`,
  },
  "next-greater-element-i": {
    expected: "O(n + m)",
    tests: (rnd) => {
      // Duas sequências decrescentes (a segunda com valores maiores): o próximo maior fica longe.
      const n = 150000;
      const nums2 = Array.from({ length: n }, (_, i) => (i < n / 2 ? n / 2 - 1 - i : (3 * n) / 2 - 1 - i));
      const nums1 = rnd.shuffle(nums2.slice());
      return [{ label: "n = m = 150.000, sequências decrescentes", args: [nums1, nums2] }];
    },
    // Acha cada valor em nums2 e procura o próximo maior à direita: O(n·m).
    naive: `function nextGreaterElement(nums1, nums2) {
  return nums1.map((v) => {
    let j = nums2.indexOf(v) + 1;
    while (j < nums2.length && nums2[j] <= v) j++;
    return j < nums2.length ? nums2[j] : -1;
  });
}`,
  },
  "min-stack": {
    expected: "O(1) por operação",
    tests: (rnd) => {
      const ops = ["MinStack"], args = [[]];
      for (let i = 0; i < 50000; i++) {
        ops.push("push", "getMin");
        args.push([rnd.int(-1000000, 1000000)], []);
      }
      for (let i = 0; i < 25000; i++) {
        ops.push("pop", "top", "getMin");
        args.push([], [], []);
      }
      return [{ label: "50.000 push + 25.000 pop, getMin a cada passo", ops, args }];
    },
    // getMin percorre a pilha inteira: O(n) por chamada.
    naive: `class MinStack {
  constructor() {
    this.stack = [];
  }

  push(val) {
    this.stack.push(val);
  }

  pop() {
    this.stack.pop();
  }

  top() {
    return this.stack[this.stack.length - 1];
  }

  getMin() {
    let min = Infinity;
    for (const x of this.stack) min = Math.min(min, x);
    return min;
  }
}`,
  },
  "daily-temperatures": {
    expected: "O(n)",
    tests: () => {
      // Temperaturas que só caem (99 → 30) e um dia de 100 no fim: cada dia espera até o último.
      const n = 150000;
      const t = Array.from({ length: n - 1 }, (_, i) => 99 - Math.floor((i * 70) / (n - 1)));
      t.push(100);
      return [{ label: "n = 150.000, dia mais quente só no fim", args: [t] }];
    },
    naive: `function dailyTemperatures(temperatures) {
  const n = temperatures.length;
  const ans = new Array(n).fill(0);
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (temperatures[j] > temperatures[i]) { ans[i] = j - i; break; }
  return ans;
}`,
  },
  "largest-rectangle-in-histogram": {
    expected: "O(n)",
    tests: (rnd) => [{ label: "n = 100.000, alturas crescentes", args: [rnd.array(100000, 0, 10000).sort((a, b) => a - b)] }],
    // Para cada barra, expande para os lados enquanto as vizinhas forem pelo menos tão altas: O(n²) aqui.
    naive: `function largestRectangleArea(heights) {
  const n = heights.length;
  let best = 0;
  for (let i = 0; i < n; i++) {
    let l = i, r = i;
    while (l > 0 && heights[l - 1] >= heights[i]) l--;
    while (r < n - 1 && heights[r + 1] >= heights[i]) r++;
    best = Math.max(best, heights[i] * (r - l + 1));
  }
  return best;
}`,
  },
});
