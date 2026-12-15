// Pulados: binary-search-basic, search-insert-position, find-min-rotated, search-rotated, median-two-sorted-arrays.
//   Só ler a entrada já custa O(n), então a busca linear (ou o merge O(m+n)) fica indistinguível de O(log n) pelo tempo.
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "koko-eating-bananas": {
    expected: "O(n log M)",
    tests: (rnd) => {
      const n = 20000;
      return [{ label: "n = 20.000, pilhas até 10⁹", args: [rnd.array(n, 1, 1000000000), n + n / 2] }];
    },
    // Testa as velocidades k = 1, 2, 3, ... até achar uma que dê: O(n·M).
    naive: `function minEatingSpeed(piles, h) {
  for (let k = 1; ; k++) {
    let horas = 0;
    for (const p of piles) horas += Math.ceil(p / k);
    if (horas <= h) return k;
  }
}`,
  },
});
