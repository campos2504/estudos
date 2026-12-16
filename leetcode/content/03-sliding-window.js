window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "sliding-window",
  order: 3,
  title: "Sliding Window",
  level: "Iniciante",
  icon: "🪟",
  summary: "Uma \"janela\" [L, R] desliza sobre o array/string mantendo um estado incremental (soma, contagem, Set), para analisar todos os subarrays contíguos relevantes em O(n) em vez de O(n²).",
  signals: [
    "Subarray ou substring CONTÍGUO",
    "\"Maior/menor\" subarray/substring que satisfaz uma condição",
    "Janela de tamanho fixo k (média, soma, máximo em k elementos)",
    "\"Sem repetir\", \"no máximo k distintos\", \"contém todas as letras de t\"",
    "A solução ingênua recalcula tudo para cada par (início, fim)",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/03-sliding-window.mp4",
      html: `
        <p>Problemas de <b>subarray/substring contíguo</b> têm O(n²) pares (início, fim). A força bruta recalcula a resposta para cada um.</p>
        <p>A <b>janela deslizante</b> percebe que janelas vizinhas são quase iguais: ao mover a janela, só <b>um elemento entra</b> e <b>um sai</b>.
        Mantemos um estado (soma, contagens, Set…) e o atualizamos em O(1) a cada passo → <b>O(n)</b>.</p>
        <ul>
          <li><b>Janela fixa</b>: tamanho k sempre. Entra <code>a[R]</code>, sai <code>a[R-k]</code>.</li>
          <li><b>Janela variável</b>: <code>R</code> sempre expande; <code>L</code> encolhe <b>enquanto</b> a janela estiver inválida.</li>
        </ul>`,
    },
    {
      title: "Por que funciona? (o segredo)",
      html: `
        <p>Na janela variável, os dois ponteiros <b>só andam para a frente</b>. Cada elemento entra uma vez (quando R passa) e sai no máximo uma vez (quando L passa) → no total, <b>2n</b> movimentos.</p>
        <p>Isso é seguro por causa da <b>monotonicidade</b>: se a janela <code>[L, R]</code> é inválida (ex.: tem letra repetida), qualquer janela <i>maior</i> que a contenha também é. Então não adianta manter L parado e crescer R — temos que encolher pela esquerda.</p>
        <p>Pergunta-chave: <i>"qual estado preciso manter para saber, em O(1), se a janela é válida?"</i></p>`,
    },
    { title: "Veja funcionando: janela fixa", demo: "fixed" },
    {
      title: "Template: janela fixa (tamanho k)",
      html: `<p>Monte a primeira janela; depois, a cada passo, some quem entra e subtraia quem sai.</p>`,
      code: `function janelaFixa(nums, k) {
  let soma = 0;
  for (let i = 0; i < k; i++) soma += nums[i];
  let melhor = soma;
  for (let R = k; R < nums.length; R++) {
    soma += nums[R] - nums[R - k];  // entra R, sai R-k
    melhor = Math.max(melhor, soma);
  }
  return melhor;
}`,
    },
    { title: "Veja funcionando: janela variável", demo: "variable" },
    {
      title: "Template: janela variável",
      html: `<p>Expanda R sempre. Se a janela ficou inválida, encolha L <b>até</b> voltar a ser válida. Atualize a resposta com a janela válida.</p>`,
      code: `function janelaVariavel(s) {
  const estado = new Map();       // contagens da janela
  let L = 0, melhor = 0;
  for (let R = 0; R < s.length; R++) {
    adicionar(estado, s[R]);      // entra s[R]
    while (invalida(estado)) {    // encolhe até ficar válida
      remover(estado, s[L]);
      L++;
    }
    melhor = Math.max(melhor, R - L + 1);
  }
  return melhor;
}`,
    },
    {
      title: "Variações e armadilhas",
      html: `
        <ul>
          <li><b>Maior janela válida</b>: atualize a resposta <i>depois</i> do <code>while</code> que encolhe.</li>
          <li><b>Menor janela válida</b> (ex.: Minimum Window Substring): encolha <i>enquanto</i> a janela é válida, atualizando a resposta <i>dentro</i> do <code>while</code>.</li>
          <li>Tamanho da janela é <code>R - L + 1</code> (inclusiva) — erro de ±1 é o bug nº 1.</li>
          <li>Ao remover de um Map de contagens, lembre de apagar a chave quando chega a 0 se você usa <code>map.size</code> como "nº de distintos".</li>
          <li>Números <b>negativos</b> quebram a monotonicidade de somas ("soma ≥ k"): aí o padrão certo costuma ser <b>Prefix Sum + Hash Map</b>.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) tempo; O(1) ou O(k) espaço (tamanho do alfabeto/estado).</p>`,
    },
  ],
  demos: [
    {
      id: "fixed",
      title: "Maior soma de 3 elementos consecutivos",
      frames: function () {
        const a = [2, 1, 5, 1, 3, 2, 6, 1];
        const k = 3;
        const F = [];
        let sum = 0;
        for (let i = 0; i < k; i++) sum += a[i];
        let best = sum;
        let bestAt = 0;
        F.push({ kind: "array", array: a.slice(), window: [0, k - 1], pointers: { L: 0, R: k - 1 }, vars: { k, soma: sum, melhor: best }, note: `Primeira janela [0..${k - 1}]: soma = ${sum}.` });
        for (let R = k; R < a.length; R++) {
          const out = a[R - k];
          sum += a[R] - out;
          if (sum > best) {
            best = sum;
            bestAt = R - k + 1;
          }
          F.push({ kind: "array", array: a.slice(), window: [R - k + 1, R], pointers: { L: R - k + 1, R }, highlight: [R], vars: { k, soma: sum, melhor: best }, note: `Entra ${a[R]}, sai ${out}: soma = ${sum}. Só 2 operações, sem somar tudo de novo.` });
        }
        F.push({ kind: "array", array: a.slice(), window: [bestAt, bestAt + k - 1], done: [bestAt, bestAt + 1, bestAt + 2], vars: { melhor: best }, note: `Maior soma: <b>${best}</b>, na janela [${bestAt}..${bestAt + k - 1}].` });
        return F;
      },
    },
    {
      id: "variable",
      title: "Maior substring sem repetir caracteres",
      frames: function () {
        const s = "abcbada".split("");
        const F = [];
        const inWin = new Set();
        let L = 0;
        let best = 0;
        F.push({ kind: "array", array: s.slice(), aux: [{ label: "Set da janela", items: [] }], vars: { melhor: 0 }, note: "R expande a janela; se o novo caractere já está no Set, L encolhe até removê-lo." });
        for (let R = 0; R < s.length; R++) {
          while (inWin.has(s[R])) {
            F.push({ kind: "array", array: s.slice(), window: [L, R], pointers: { L, R }, highlight: [L, R], aux: [{ label: "Set da janela", items: [...inWin] }], vars: { melhor: best }, note: `'${s[R]}' já está na janela → inválida. Remove s[L] = '${s[L]}' e L++.` });
            inWin.delete(s[L]);
            L++;
          }
          inWin.add(s[R]);
          best = Math.max(best, R - L + 1);
          F.push({ kind: "array", array: s.slice(), window: [L, R], pointers: { L, R }, highlight: [R], aux: [{ label: "Set da janela", items: [...inWin] }], vars: { tamanho: R - L + 1, melhor: best }, note: `Janela "${s.slice(L, R + 1).join("")}" é válida. Tamanho ${R - L + 1}.` });
        }
        F.push({ kind: "text", note: `Fim! Cada caractere entrou e saiu no máximo uma vez. Resposta: <b>${best}</b>.` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "best-time-buy-sell-stock",
      title: "Melhor Momento para Comprar e Vender Ações",
      difficulty: "Fácil",
      leetcode: 121,
      fn: "maxProfit",
      params: ["prices"],
      description: `<p>Você recebe <code>prices</code>, onde <code>prices[i]</code> é o preço de uma ação no dia <code>i</code>.</p>
<p>Escolha <b>um dia para comprar</b> e um dia <b>posterior</b> para vender. Retorne o maior lucro possível; se não der para lucrar, retorne <code>0</code>.</p>`,
      examples: [
        { input: "prices = [7,1,5,3,6,4]", output: "5", explanation: "Compra no dia 1 (preço 1) e vende no dia 4 (preço 6)." },
        { input: "prices = [7,6,4,3,1]", output: "0" },
      ],
      starter: `function maxProfit(prices) {
  // Dica: L = dia de compra, R = dia de venda.
}`,
      tests: [
        { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
        { args: [[7, 6, 4, 3, 1]], expected: 0 },
        { args: [[1]], expected: 0 },
        { args: [[2, 4, 1]], expected: 2 },
        { args: [[3, 2, 6, 5, 0, 3]], expected: 4 },
        { args: [[1, 2]], expected: 1 },
      ],
      hints: [
        "Pense numa janela [L, R]: L é o dia de compra e R o de venda. O lucro é prices[R] - prices[L].",
        "R avança todo dia. Quando aparece um preço MENOR que prices[L], não faz sentido manter a compra antiga.",
        "Se prices[R] < prices[L], faça L = R (pula a janela inteira). Senão, best = max(best, prices[R] - prices[L]).",
      ],
      solution: `function maxProfit(prices) {
  let L = 0, best = 0;
  for (let R = 1; R < prices.length; R++) {
    if (prices[R] < prices[L]) L = R;      // achou compra mais barata
    else best = Math.max(best, prices[R] - prices[L]);
  }
  return best;
}`,
      explanation: `<p>Janela variável em que <code>L</code> guarda o <b>menor preço até agora</b>. Quando o preço em R fica abaixo do de L, qualquer venda futura é melhor comprando em R, então a janela "salta" (<code>L = R</code>). Equivale a manter o mínimo corrente.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "maximum-average-subarray-i",
      title: "Maior Média de Subarray I",
      difficulty: "Fácil",
      leetcode: 643,
      fn: "findMaxAverage",
      params: ["nums", "k"],
      compare: "float",
      description: `<p>Dado um array <code>nums</code> e um inteiro <code>k</code>, encontre o subarray contíguo de <b>tamanho exatamente k</b> com a maior média e retorne essa média.</p>
<p>Respostas com erro menor que <code>10<sup>-5</sup></code> são aceitas.</p>`,
      examples: [{ input: "nums = [1,12,-5,-6,50,3], k = 4", output: "12.75", explanation: "(12 - 5 - 6 + 50) / 4 = 12.75" }],
      starter: `function findMaxAverage(nums, k) {
  // Dica: janela de tamanho fixo.
}`,
      tests: [
        { args: [[1, 12, -5, -6, 50, 3], 4], expected: 12.75 },
        { args: [[5], 1], expected: 5 },
        { args: [[0, 4, 0, 3, 2], 1], expected: 4 },
        { args: [[-1], 1], expected: -1 },
        { args: [[1, 2, 3, 4, 5, 6], 3], expected: 5 },
        { args: [[3, 3, 4, 3, 0], 3], expected: 3.3333333 },
      ],
      hints: [
        "Tamanho fixo k: maximizar a média é o mesmo que maximizar a SOMA da janela.",
        "Calcule a soma dos k primeiros. Depois, a cada passo, some nums[R] e subtraia nums[R - k].",
        "Guarde a maior soma e, no fim, retorne maior / k. Cuidado: inicialize o melhor com a primeira janela (os valores podem ser negativos).",
      ],
      solution: `function findMaxAverage(nums, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += nums[i];
  let best = sum;
  for (let R = k; R < nums.length; R++) {
    sum += nums[R] - nums[R - k];
    best = Math.max(best, sum);
  }
  return best / k;
}`,
      explanation: `<p>O template de <b>janela fixa</b> sem mudanças: em vez de somar k elementos para cada posição (O(n·k)), atualizamos a soma com quem entra e quem sai. Dividir só no final evita trabalhar com floats no meio.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "longest-substring-without-repeating",
      title: "Maior Substring Sem Caracteres Repetidos",
      difficulty: "Médio",
      leetcode: 3,
      fn: "lengthOfLongestSubstring",
      params: ["s"],
      description: `<p>Dada uma string <code>s</code>, encontre o tamanho da maior <b>substring</b> (contígua) que não tenha caracteres repetidos.</p>`,
      examples: [
        { input: 's = "abcabcbb"', output: "3", explanation: '"abc" tem tamanho 3.' },
        { input: 's = "pwwkew"', output: "3", explanation: '"wke". Note que "pwke" é subsequência, não substring.' },
      ],
      starter: `function lengthOfLongestSubstring(s) {
  
}`,
      tests: [
        { args: ["abcabcbb"], expected: 3 },
        { args: ["bbbbb"], expected: 1 },
        { args: ["pwwkew"], expected: 3 },
        { args: [""], expected: 0 },
        { args: [" "], expected: 1 },
        { args: ["dvdf"], expected: 3 },
        { args: ["abba"], expected: 2 },
      ],
      hints: [
        "Janela variável: a janela é válida se não tem caractere repetido. Mantenha um Set com os caracteres dentro dela.",
        "Ao entrar s[R], se ele já está no Set, a janela ficou inválida: remova s[L] e avance L até s[R] sair.",
        "Depois do while, adicione s[R] ao Set e atualize best = max(best, R - L + 1).",
      ],
      solution: `function lengthOfLongestSubstring(s) {
  const inWin = new Set();
  let L = 0, best = 0;
  for (let R = 0; R < s.length; R++) {
    while (inWin.has(s[R])) {
      inWin.delete(s[L]);
      L++;
    }
    inWin.add(s[R]);
    best = Math.max(best, R - L + 1);
  }
  return best;
}`,
      explanation: `<p>O exemplo clássico de <b>janela variável</b>: R expande, e o <code>while</code> encolhe L até a janela voltar a ser válida. Como L e R só avançam, cada caractere entra e sai no máximo uma vez. Otimização: guardar num Map o último índice de cada caractere e pular L direto para <code>max(L, último + 1)</code>.</p>`,
      complexity: "Tempo O(n) · Espaço O(min(n, alfabeto))",
    },
    {
      id: "longest-repeating-character-replacement",
      title: "Substituição de Caracteres para Maior Repetição",
      difficulty: "Médio",
      leetcode: 424,
      fn: "characterReplacement",
      params: ["s", "k"],
      description: `<p>Você recebe uma string <code>s</code> de letras maiúsculas e um inteiro <code>k</code>. Você pode trocar <b>no máximo k</b> caracteres da string por qualquer outra letra maiúscula.</p>
<p>Retorne o tamanho da maior substring contendo uma única letra repetida que você consegue obter.</p>`,
      examples: [
        { input: 's = "ABAB", k = 2', output: "4", explanation: "Troque os dois A por B (ou vice-versa)." },
        { input: 's = "AABABBA", k = 1', output: "4", explanation: 'Troque o A do meio: "AABBBBA" → "BBBB".' },
      ],
      starter: `function characterReplacement(s, k) {
  
}`,
      tests: [
        { args: ["ABAB", 2], expected: 4 },
        { args: ["AABABBA", 1], expected: 4 },
        { args: ["A", 0], expected: 1 },
        { args: ["AAAA", 0], expected: 4 },
        { args: ["ABCDE", 1], expected: 2 },
        { args: ["ABBB", 2], expected: 4 },
      ],
      hints: [
        "Numa janela, o mais barato é manter a letra MAIS frequente e trocar todas as outras. Trocas necessárias = tamanho - maxFreq.",
        "A janela é válida se (R - L + 1) - maxFreq <= k. Mantenha um mapa de contagens e maxFreq atualizado ao entrar cada letra.",
        "Se ficou inválida, decremente count[s[L]] e L++. Truque: não precisa diminuir maxFreq — a resposta só cresce quando maxFreq cresce.",
      ],
      solution: `function characterReplacement(s, k) {
  const count = new Map();
  let L = 0, maxFreq = 0, best = 0;
  for (let R = 0; R < s.length; R++) {
    count.set(s[R], (count.get(s[R]) || 0) + 1);
    maxFreq = Math.max(maxFreq, count.get(s[R]));
    while (R - L + 1 - maxFreq > k) {
      count.set(s[L], count.get(s[L]) - 1);
      L++;
    }
    best = Math.max(best, R - L + 1);
  }
  return best;
}`,
      explanation: `<p>A condição de validade da janela é <code>tamanho − maxFreq ≤ k</code> (as letras que não são a dominante precisam ser trocadas). O estado é um <b>mapa de contagens</b>. O <code>maxFreq</code> "velho" pode ficar maior que o real depois de encolher, mas isso nunca gera resposta errada: a janela só cresce de verdade quando aparece uma frequência maior.</p>`,
      complexity: "Tempo O(n) · Espaço O(26)",
    },
    {
      id: "permutation-in-string",
      title: "Permutação em String",
      difficulty: "Médio",
      leetcode: 567,
      fn: "checkInclusion",
      params: ["s1", "s2"],
      description: `<p>Dadas duas strings <code>s1</code> e <code>s2</code>, retorne <code>true</code> se <code>s2</code> contém alguma <b>permutação</b> de <code>s1</code> como substring (contígua).</p>`,
      examples: [
        { input: 's1 = "ab", s2 = "eidbaooo"', output: "true", explanation: 's2 contém "ba".' },
        { input: 's1 = "ab", s2 = "eidboaoo"', output: "false" },
      ],
      starter: `function checkInclusion(s1, s2) {
  
}`,
      tests: [
        { args: ["ab", "eidbaooo"], expected: true },
        { args: ["ab", "eidboaoo"], expected: false },
        { args: ["adc", "dcda"], expected: true },
        { args: ["abc", "ab"], expected: false },
        { args: ["a", "a"], expected: true },
        { args: ["hello", "ooolleoooleh"], expected: false },
      ],
      hints: [
        "Uma permutação de s1 tem exatamente o tamanho de s1 → janela FIXA de tamanho s1.length sobre s2.",
        "A janela é uma permutação se a contagem de letras dela é igual à de s1. Use dois arrays de 26 posições.",
        "Para não comparar 26 posições a cada passo, mantenha 'matches' = quantas letras têm a mesma contagem; ao entrar/sair uma letra, atualize só essa posição.",
      ],
      solution: `function checkInclusion(s1, s2) {
  const n = s1.length;
  if (n > s2.length) return false;
  const idx = (c) => c.charCodeAt(0) - 97;
  const need = new Array(26).fill(0);
  const win = new Array(26).fill(0);
  for (let i = 0; i < n; i++) {
    need[idx(s1[i])]++;
    win[idx(s2[i])]++;
  }
  let matches = 0;
  for (let i = 0; i < 26; i++) if (need[i] === win[i]) matches++;
  for (let R = n; R < s2.length; R++) {
    if (matches === 26) return true;
    const ins = idx(s2[R]);
    if (win[ins] === need[ins]) matches--;
    win[ins]++;
    if (win[ins] === need[ins]) matches++;
    const out = idx(s2[R - n]);
    if (win[out] === need[out]) matches--;
    win[out]--;
    if (win[out] === need[out]) matches++;
  }
  return matches === 26;
}`,
      explanation: `<p>Combinação de <b>janela fixa</b> com <b>contagem de frequências</b>: a janela tem sempre o tamanho de <code>s1</code>; a cada passo uma letra entra e outra sai. O contador <code>matches</code> torna a checagem "é permutação?" O(1) em vez de O(26).</p>`,
      complexity: "Tempo O(n) · Espaço O(26)",
    },
    {
      id: "minimum-window-substring",
      title: "Menor Janela que Contém Todas as Letras",
      difficulty: "Difícil",
      leetcode: 76,
      fn: "minWindow",
      params: ["s", "t"],
      description: `<p>Dadas as strings <code>s</code> e <code>t</code>, retorne a <b>menor substring</b> de <code>s</code> que contém todos os caracteres de <code>t</code> (<b>incluindo repetições</b>). Se não existir, retorne <code>""</code>.</p>
<p>A resposta é única nos casos de teste.</p>`,
      examples: [
        { input: 's = "ADOBECODEBANC", t = "ABC"', output: '"BANC"' },
        { input: 's = "a", t = "aa"', output: '""', explanation: "t precisa de dois 'a', mas s só tem um." },
      ],
      starter: `function minWindow(s, t) {
  
}`,
      tests: [
        { args: ["ADOBECODEBANC", "ABC"], expected: "BANC" },
        { args: ["a", "a"], expected: "a" },
        { args: ["a", "aa"], expected: "" },
        { args: ["ab", "b"], expected: "b" },
        { args: ["bba", "ab"], expected: "ba" },
        { args: ["cabwefgewcwaefgcf", "cae"], expected: "cwae" },
      ],
      hints: [
        "Agora queremos a MENOR janela válida: expanda R até a janela ficar válida e, ENQUANTO ela for válida, encolha L registrando a resposta.",
        "Estado: need = contagem de t; window = contagem da janela; formed = quantos caracteres distintos de t já estão com a quantidade suficiente.",
        "Ao entrar c: window[c]++; se window[c] === need[c], formed++. Enquanto formed === need.size: registre R-L+1, remova s[L] (se ficar abaixo de need, formed--), L++.",
      ],
      solution: `function minWindow(s, t) {
  const need = new Map();
  for (const c of t) need.set(c, (need.get(c) || 0) + 1);
  const win = new Map();
  let formed = 0, L = 0;
  let bestLen = Infinity, bestL = 0;
  for (let R = 0; R < s.length; R++) {
    const c = s[R];
    win.set(c, (win.get(c) || 0) + 1);
    if (need.has(c) && win.get(c) === need.get(c)) formed++;
    while (formed === need.size) {
      if (R - L + 1 < bestLen) {
        bestLen = R - L + 1;
        bestL = L;
      }
      const d = s[L];
      win.set(d, win.get(d) - 1);
      if (need.has(d) && win.get(d) < need.get(d)) formed--;
      L++;
    }
  }
  return bestLen === Infinity ? "" : s.slice(bestL, bestL + bestLen);
}`,
      explanation: `<p>A variação de <b>menor janela</b>: R expande até a janela ser válida; então L encolhe <i>enquanto</i> ela continua válida, e cada janela válida é candidata. O contador <code>formed</code> evita comparar mapas inteiros: a janela é válida quando todos os caracteres distintos de <code>t</code> atingiram a quantidade exigida.</p>`,
      complexity: "Tempo O(|s| + |t|) · Espaço O(alfabeto)",
    },
  ],
});
