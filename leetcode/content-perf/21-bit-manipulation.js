// Pulados: number-of-1-bits, reverse-bits, sum-of-two-integers (entrada é um único inteiro de 32 bits);
// counting-bits (contar os bits de cada número é O(n log n), diferença pequena demais para medir com folga).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "single-number": {
    expected: "O(n)",
    tests: (rnd) => {
      const vals = rnd.shuffle(Array.from({ length: 50001 }, (_, i) => i * 3 - 75000));
      const nums = vals.slice(0, 50000).concat(vals.slice(0, 50000), [vals[50000]]);
      rnd.shuffle(nums);
      // O elemento único fica no último décimo: a força bruta testa quase todos antes dele.
      const at = nums.length - 1 - rnd.int(0, 5000), s = nums.indexOf(vals[50000]);
      [nums[at], nums[s]] = [nums[s], nums[at]];
      return [{ label: "n = 100.001", args: [nums] }];
    },
    // Conta as ocorrências de cada elemento percorrendo o array inteiro: O(n²).
    naive: `function singleNumber(nums) {
  for (const x of nums) {
    let count = 0;
    for (const y of nums) if (y === x) count++;
    if (count === 1) return x;
  }
}`,
  },
  "missing-number": {
    expected: "O(n)",
    tests: (rnd) => {
      const n = 200000;
      const nums = Array.from({ length: n + 1 }, (_, i) => i).filter((x) => x !== n - 1);
      return [{ label: "n = 200.000", args: [rnd.shuffle(nums)] }];
    },
    // Procura cada número de 0 a n no array: O(n²).
    naive: `function missingNumber(nums) {
  for (let i = 0; i <= nums.length; i++) if (!nums.includes(i)) return i;
}`,
  },
  "single-number-ii": {
    expected: "O(n)",
    tests: (rnd) => {
      const vals = rnd.shuffle(Array.from({ length: 33334 }, (_, i) => i * 7 - 100000));
      const tri = vals.slice(0, 33333);
      const nums = rnd.shuffle(tri.concat(tri, tri, [vals[33333]]));
      const at = nums.length - 1 - rnd.int(0, 5000), s = nums.indexOf(vals[33333]);
      [nums[at], nums[s]] = [nums[s], nums[at]];
      return [{ label: "n = 100.000", args: [nums] }];
    },
    naive: `function singleNumber(nums) {
  for (const x of nums) {
    let count = 0;
    for (const y of nums) if (y === x) count++;
    if (count === 1) return x;
  }
}`,
  },
});
