// Pulados: palindrome-number, reverse-integer, happy-number (entrada é um único inteiro de 32 bits);
// plus-one (qualquer solução razoável já é O(n)); multiply-strings (números de até ~200 dígitos e a
// alternativa natural, multiplicação escolar, tem a mesma complexidade da referência).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "pow-x-n": {
    expected: "O(log n)",
    tests: () => [
      { label: "n = 2³¹ − 1", args: [1.0000000001, 2147483647] },
      { label: "n = −2³¹", args: [1.0000000001, -2147483648] },
    ],
    // Multiplica x por ele mesmo |n| vezes: O(n).
    naive: `function myPow(x, n) {
  if (n < 0) { x = 1 / x; n = -n; }
  let result = 1;
  for (let i = 0; i < n; i++) result *= x;
  return result;
}`,
  },
  "count-primes": {
    expected: "O(n log log n)",
    tests: () => [{ label: "n = 20.000.000", args: [20000000] }],
    // Testa cada número por divisão até a raiz: O(n·√n).
    naive: `function countPrimes(n) {
  let count = 0;
  for (let i = 2; i < n; i++) {
    let prime = true;
    for (let d = 2; d * d <= i; d++) if (i % d === 0) { prime = false; break; }
    if (prime) count++;
  }
  return count;
}`,
  },
  "basic-calculator": {
    expected: "O(n)",
    tests: (rnd) => {
      // 80.000 níveis de parênteses aninhados: "1 - (2 + (3 - (...)))".
      const depth = 80000;
      const parts = [];
      for (let i = 0; i < depth; i++) parts.push(`${rnd.int(0, 1000)} ${rnd() < 0.5 ? "+" : "-"} (`);
      const s = parts.join("") + rnd.int(0, 1000) + ")".repeat(depth);
      return [{ label: "n ≈ 660.000 caracteres, 80.000 níveis de parênteses", args: [s] }];
    },
    // Resolve o par de parênteses mais interno e reescreve a string inteira, repetidamente: O(n²).
    naive: `function calculate(s) {
  const flat = (t) => {
    let result = 0, sign = 1;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c >= "0" && c <= "9") {
        let num = 0;
        while (i < t.length && t[i] >= "0" && t[i] <= "9") num = num * 10 + (t.charCodeAt(i++) - 48);
        i--;
        result += sign * num;
        sign = 1;
      } else if (c === "-") sign = -sign;
    }
    return result;
  };
  for (;;) {
    const open = s.lastIndexOf("(");
    if (open === -1) return flat(s);
    const close = s.indexOf(")", open);
    s = s.slice(0, open) + flat(s.slice(open + 1, close)) + s.slice(close + 1);
  }
}`,
  },
});
