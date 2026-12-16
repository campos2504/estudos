window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "kadane",
  order: 5,
  title: "Kadane (Subarray Máximo)",
  level: "Intermediário",
  icon: "Σ",
  summary: "Percorrer o array uma vez decidindo, em cada posição, se vale mais estender o subarray atual ou recomeçar ali. É uma DP de O(1) de memória sobre \"o melhor subarray que termina em i\".",
  signals: [
    "\"Maior (ou menor) soma de um subarray contíguo\"",
    "Array com números negativos, onde janela deslizante não funciona",
    "A resposta é um trecho contíguo e o ótimo que termina em i depende só do ótimo que termina em i − 1",
    "Variações: produto máximo, array circular, permitir remover um elemento, sequência alternada",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/05-kadane.mp4",
      html: `
        <p>Queremos o subarray contíguo de maior soma. A força bruta testa todos os pares <code>(i, j)</code>: O(n²) com soma acumulada, O(n³) sem.</p>
        <p>Kadane percorre o array uma única vez com uma pergunta simples em cada posição <code>i</code>:</p>
        <p style="text-align:center"><i>"vale mais <b>estender</b> o subarray que vinha até aqui, ou <b>recomeçar</b> em <code>nums[i]</code>?"</i></p>
        <p>Se a soma acumulada até <code>i − 1</code> é negativa, ela só atrapalha: qualquer subarray que a inclua ficaria melhor sem ela. Então descartamos e começamos de novo.</p>
        <p style="text-align:center"><code>atual = max(nums[i], atual + nums[i])</code><br><code>melhor = max(melhor, atual)</code></p>`,
    },
    {
      title: "Por que funciona? (a visão de DP)",
      html: `
        <p>Defina <code>dp[i]</code> = maior soma de um subarray que <b>termina exatamente em i</b>. Esse subarray tem só duas formas possíveis:</p>
        <ul>
          <li>é apenas <code>[nums[i]]</code>; ou</li>
          <li>é o melhor subarray que termina em <code>i − 1</code>, mais <code>nums[i]</code>.</li>
        </ul>
        <p>Logo <code>dp[i] = max(nums[i], dp[i−1] + nums[i])</code>. Todo subarray termina em algum índice, então a resposta é <code>max(dp[0..n−1])</code>.</p>
        <p>Como <code>dp[i]</code> só depende de <code>dp[i−1]</code>, guardamos apenas uma variável (<code>atual</code>). Kadane é essa DP com memória O(1).</p>
        <p>Fixar "termina em i" é o que torna a recorrência possível. Essa mesma ideia resolve as variações deste módulo: basta perguntar <i>"o que preciso saber sobre os subarrays que terminam em i − 1?"</i>.</p>`,
    },
    { title: "Veja funcionando: Kadane passo a passo", demo: "classic" },
    {
      title: "Template: soma máxima",
      html: `<p>Inicialize com o primeiro elemento (não com 0), para que arrays só com negativos retornem o maior negativo.</p>`,
      code: `function kadane(nums) {
  let atual = nums[0], melhor = nums[0];
  for (let i = 1; i < nums.length; i++) {
    atual = Math.max(nums[i], atual + nums[i]); // estender ou recomeçar
    melhor = Math.max(melhor, atual);
  }
  return melhor;
}`,
    },
    {
      title: "Variação: produto máximo (guardar máximo e mínimo)",
      html: `
        <p>Com multiplicação, um número negativo <b>inverte</b> a ordem: o menor produto (muito negativo) vira o maior ao multiplicar por outro negativo.</p>
        <p>Por isso guardamos dois estados para os subarrays que terminam em <code>i</code>: o maior produto e o menor produto.</p>`,
      code: `function produtoMaximo(nums) {
  let maxAqui = nums[0], minAqui = nums[0], melhor = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    const candidatos = [x, maxAqui * x, minAqui * x];
    maxAqui = Math.max(...candidatos);
    minAqui = Math.min(...candidatos);
    melhor = Math.max(melhor, maxAqui);
  }
  return melhor;
}`,
    },
    {
      title: "Variação: array circular (total − subarray mínimo)",
      html: `
        <p>Num array circular, o melhor subarray pode <b>dar a volta</b> (pegar o fim e o começo). Nesse caso, o que fica de fora é um trecho contíguo no meio, e ele deve ser o de <b>menor soma</b>.</p>
        <p style="text-align:center"><code>resposta = max(kadaneMax, total − kadaneMin)</code></p>
        <p>Cuidado: se todos os números forem negativos, <code>total − kadaneMin</code> corresponde ao subarray <b>vazio</b> (soma 0), que não é permitido. Nesse caso a resposta é só <code>kadaneMax</code>.</p>`,
      code: `function circular(nums) {
  let curMax = 0, curMin = 0, best = -Infinity, worst = Infinity, total = 0;
  for (const x of nums) {
    curMax = Math.max(x, curMax + x); best = Math.max(best, curMax);
    curMin = Math.min(x, curMin + x); worst = Math.min(worst, curMin);
    total += x;
  }
  return best < 0 ? best : Math.max(best, total - worst);
}`,
    },
    {
      title: "Mais variações",
      html: `
        <ul>
          <li><b>Valor absoluto máximo</b>: a resposta é <code>max(kadaneMax, −kadaneMin)</code>, rodando as duas versões juntas.</li>
          <li><b>Remover no máximo um elemento</b>: dois estados por posição, "sem remoção" e "com uma remoção já feita".</li>
          <li><b>Sequência alternada (turbulenta)</b>: o "estender ou recomeçar" vale para comprimentos também. Se o par atual continua o padrão, estende; senão, recomeça.</li>
          <li><b>Recuperar os índices</b>: guarde onde o subarray atual começou (quando recomeça) e copie início/fim sempre que <code>melhor</code> melhorar.</li>
        </ul>`,
    },
    {
      title: "Armadilhas e complexidade",
      html: `
        <ul>
          <li>Inicializar <code>melhor = 0</code>: falha quando todos os números são negativos (o subarray não pode ser vazio).</li>
          <li>No produto, calcular o novo <code>minAqui</code> usando o <code>maxAqui</code> já atualizado. Guarde os candidatos antes de atualizar.</li>
          <li>No circular, esquecer o caso "todos negativos".</li>
          <li>Confundir subarray (contíguo) com subsequência (pode pular elementos). Kadane é para contíguos.</li>
        </ul>
        <p><b>Complexidade:</b> O(n) tempo e O(1) espaço em todas as variações deste módulo.</p>`,
    },
  ],
  demos: [
    {
      id: "classic",
      title: "Kadane em [-2, 1, -3, 4, -1, 2, 1, -5, 4]",
      frames: function () {
        const a = [-2, 1, -3, 4, -1, 2, 1, -5, 4];
        const F = [];
        let atual = a[0];
        let melhor = a[0];
        let ini = 0;
        let bestL = 0;
        let bestR = 0;
        F.push({ kind: "array", array: a.slice(), pointers: { i: 0 }, highlight: [0], window: [0, 0], vars: { atual, melhor }, note: "i = 0: o único subarray que termina aqui é [-2]. atual = melhor = -2." });
        for (let i = 1; i < a.length; i++) {
          const estender = atual + a[i];
          const p = (x) => (x < 0 ? `(${x})` : `${x}`);
          let note;
          if (a[i] > estender) {
            note = `Estender daria ${atual} + ${p(a[i])} = ${estender}; recomeçar dá ${a[i]}. A soma anterior é negativa e só atrapalha: recomeça em i = ${i}.`;
            atual = a[i];
            ini = i;
          } else {
            note = `Estender dá ${atual} + ${p(a[i])} = ${estender}, que é ≥ ${a[i]} (recomeçar). Estende o subarray atual.`;
            atual = estender;
          }
          if (atual > melhor) {
            melhor = atual;
            bestL = ini;
            bestR = i;
            note += ` Novo melhor: ${melhor}.`;
          }
          F.push({ kind: "array", array: a.slice(), pointers: { ini, i }, highlight: [i], window: [ini, i], aux: [{ label: "melhor subarray até agora", items: a.slice(bestL, bestR + 1) }], vars: { atual, melhor }, note });
        }
        F.push({ kind: "array", array: a.slice(), window: [bestL, bestR], done: [...Array(bestR - bestL + 1).keys()].map((k) => k + bestL), aux: [{ label: "melhor subarray", items: a.slice(bestL, bestR + 1) }], vars: { melhor }, note: `Fim. O melhor subarray é [${a.slice(bestL, bestR + 1).join(", ")}] (índices ${bestL} a ${bestR}), com soma ${melhor}. Uma passada, O(n).` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "maximum-subarray",
      title: "Subarray Máximo",
      difficulty: "Fácil",
      leetcode: 53,
      fn: "maxSubArray",
      params: ["nums"],
      description: `<p>Dado um array de inteiros <code>nums</code>, encontre o subarray contíguo (com pelo menos um elemento) que tem a <b>maior soma</b> e retorne essa soma.</p>`,
      examples: [
        { input: "nums = [-2,1,-3,4,-1,2,1,-5,4]", output: "6", explanation: "O subarray [4,-1,2,1] tem soma 6." },
        { input: "nums = [5,4,-1,7,8]", output: "23" },
      ],
      starter: `function maxSubArray(nums) {
  
}`,
      tests: [
        { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
        { args: [[1]], expected: 1 },
        { args: [[5, 4, -1, 7, 8]], expected: 23 },
        { args: [[-3, -1, -2]], expected: -1 },
        { args: [[2, -1, 2, -1, 2]], expected: 4 },
        { args: [[0, -3, 1, 1, -1]], expected: 2 },
      ],
      hints: [
        "Pense no melhor subarray que TERMINA em cada posição i.",
        "Esse subarray é nums[i] sozinho ou o melhor que termina em i − 1 estendido com nums[i].",
        "atual = max(nums[i], atual + nums[i]); guarde o maior valor de atual. Comece com nums[0], não com 0.",
      ],
      solution: `function maxSubArray(nums) {
  let atual = nums[0], melhor = nums[0];
  for (let i = 1; i < nums.length; i++) {
    atual = Math.max(nums[i], atual + nums[i]);
    melhor = Math.max(melhor, atual);
  }
  return melhor;
}`,
      explanation: `<p>O template de Kadane sem alterações. <code>atual</code> é o melhor subarray que termina em <code>i</code>; quando a soma anterior é negativa, recomeçar é melhor que estender. Inicializar com <code>nums[0]</code> trata o caso de todos negativos.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "maximum-absolute-sum-subarray",
      title: "Maior Soma Absoluta de um Subarray",
      difficulty: "Médio",
      leetcode: 1749,
      fn: "maxAbsoluteSum",
      params: ["nums"],
      description: `<p>A <b>soma absoluta</b> de um subarray <code>[nums[l], ..., nums[r]]</code> é <code>abs(nums[l] + ... + nums[r])</code>.</p>
<p>Retorne a maior soma absoluta entre todos os subarrays (possivelmente vazios) de <code>nums</code>.</p>`,
      examples: [
        { input: "nums = [1,-3,2,3,-4]", output: "5", explanation: "O subarray [2,3] tem soma absoluta 5." },
        { input: "nums = [2,-5,1,-4,3,-2]", output: "8", explanation: "O subarray [-5,1,-4] tem soma -8, valor absoluto 8." },
      ],
      starter: `function maxAbsoluteSum(nums) {
  
}`,
      tests: [
        { args: [[1, -3, 2, 3, -4]], expected: 5 },
        { args: [[2, -5, 1, -4, 3, -2]], expected: 8 },
        { args: [[0]], expected: 0 },
        { args: [[-1]], expected: 1 },
        { args: [[3, -1, 4]], expected: 6 },
        { args: [[-2, -3, 1, -4]], expected: 8 },
      ],
      hints: [
        "O maior valor absoluto vem ou da maior soma ou da menor soma (mais negativa).",
        "Rode Kadane duas vezes na mesma passada: uma para o máximo e outra para o mínimo.",
        "Resposta: max(maiorSoma, −menorSoma). Como o subarray pode ser vazio, comece os acumuladores em 0.",
      ],
      solution: `function maxAbsoluteSum(nums) {
  let curMax = 0, curMin = 0, best = 0, worst = 0;
  for (const x of nums) {
    curMax = Math.max(x, curMax + x);
    curMin = Math.min(x, curMin + x);
    best = Math.max(best, curMax);
    worst = Math.min(worst, curMin);
  }
  return Math.max(best, -worst);
}`,
      explanation: `<p>Duas instâncias de Kadane em paralelo: uma procura a soma máxima, a outra a mínima. O valor absoluto máximo é o maior entre as duas extremidades. Aqui o subarray vazio é permitido, por isso os acumuladores começam em 0.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "maximum-sum-circular-subarray",
      title: "Subarray Circular de Soma Máxima",
      difficulty: "Médio",
      leetcode: 918,
      fn: "maxSubarraySumCircular",
      params: ["nums"],
      description: `<p>Dado um array <b>circular</b> <code>nums</code> (o próximo de <code>nums[n−1]</code> é <code>nums[0]</code>), retorne a maior soma possível de um subarray não vazio.</p>
<p>Cada elemento pode aparecer no máximo uma vez no subarray.</p>`,
      examples: [
        { input: "nums = [1,-2,3,-2]", output: "3", explanation: "O subarray [3]." },
        { input: "nums = [5,-3,5]", output: "10", explanation: "O subarray [5,5], dando a volta." },
        { input: "nums = [-3,-2,-3]", output: "-2" },
      ],
      starter: `function maxSubarraySumCircular(nums) {
  
}`,
      tests: [
        { args: [[1, -2, 3, -2]], expected: 3 },
        { args: [[5, -3, 5]], expected: 10 },
        { args: [[-3, -2, -3]], expected: -2 },
        { args: [[8]], expected: 8 },
        { args: [[3, -1, 2, -1]], expected: 4 },
        { args: [[3, -2, 2, -3]], expected: 3 },
        { args: [[-2, 4, -5, 4, -5, 9, 4]], expected: 15 },
      ],
      hints: [
        "Há dois casos: o melhor subarray não dá a volta (Kadane normal) ou dá a volta.",
        "Se dá a volta, o que sobra de fora é um subarray contíguo no meio, e ele deve ter a MENOR soma. Resposta desse caso: total − somaMínima.",
        "Se todos os números forem negativos, total − somaMínima = 0 representa o subarray vazio. Nesse caso retorne o Kadane normal.",
      ],
      solution: `function maxSubarraySumCircular(nums) {
  let curMax = 0, curMin = 0, best = -Infinity, worst = Infinity, total = 0;
  for (const x of nums) {
    curMax = Math.max(x, curMax + x);
    best = Math.max(best, curMax);
    curMin = Math.min(x, curMin + x);
    worst = Math.min(worst, curMin);
    total += x;
  }
  return best < 0 ? best : Math.max(best, total - worst);
}`,
      explanation: `<p>Kadane máximo cobre os subarrays que não dão a volta. Para os que dão a volta, o complemento é um trecho contíguo interno, então maximizar o que fica equivale a minimizar o que sai: <code>total − kadaneMin</code>. Se <code>best &lt; 0</code>, todos são negativos e o complemento seria vazio.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "maximum-product-subarray",
      title: "Subarray de Produto Máximo",
      difficulty: "Médio",
      leetcode: 152,
      fn: "maxProduct",
      params: ["nums"],
      description: `<p>Dado um array de inteiros <code>nums</code>, encontre o subarray contíguo não vazio com o <b>maior produto</b> e retorne esse produto.</p>`,
      examples: [
        { input: "nums = [2,3,-2,4]", output: "6", explanation: "O subarray [2,3]." },
        { input: "nums = [-2,0,-1]", output: "0" },
      ],
      starter: `function maxProduct(nums) {
  
}`,
      tests: [
        { args: [[2, 3, -2, 4]], expected: 6 },
        { args: [[-2, 0, -1]], expected: 0 },
        { args: [[-2]], expected: -2 },
        { args: [[-2, 3, -4]], expected: 24 },
        { args: [[0, 2]], expected: 2 },
        { args: [[-1, -2, -3]], expected: 6 },
        { args: [[2, -5, -2, -4, 3]], expected: 24 },
      ],
      hints: [
        "Um número negativo transforma o menor produto no maior. Só o máximo não basta.",
        "Para cada i, guarde o maior e o menor produto de subarrays que terminam em i.",
        "Candidatos: nums[i], maxAqui * nums[i], minAqui * nums[i]. Calcule os três antes de atualizar as variáveis.",
      ],
      solution: `function maxProduct(nums) {
  let maxAqui = nums[0], minAqui = nums[0], melhor = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    const a = maxAqui * x, b = minAqui * x;
    maxAqui = Math.max(x, a, b);
    minAqui = Math.min(x, a, b);
    melhor = Math.max(melhor, maxAqui);
  }
  return melhor;
}`,
      explanation: `<p>Mesma estrutura de Kadane ("estender ou recomeçar em <code>x</code>"), mas com dois estados, porque a multiplicação por negativo troca máximo e mínimo. O zero é tratado naturalmente: depois dele, o candidato <code>x</code> sozinho recomeça a sequência.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "longest-turbulent-subarray",
      title: "Maior Subarray Turbulento",
      difficulty: "Médio",
      leetcode: 978,
      fn: "maxTurbulenceSize",
      params: ["arr"],
      description: `<p>Um subarray é <b>turbulento</b> se o sinal da comparação entre elementos vizinhos alterna: <code>arr[k] &gt; arr[k+1] &lt; arr[k+2] &gt; ...</code> ou <code>arr[k] &lt; arr[k+1] &gt; arr[k+2] &lt; ...</code>.</p>
<p>Retorne o tamanho do maior subarray turbulento de <code>arr</code>. Um único elemento é turbulento.</p>`,
      examples: [
        { input: "arr = [9,4,2,10,7,8,8,1,9]", output: "5", explanation: "4 > 2 < 10 > 7 < 8." },
        { input: "arr = [4,8,12,16]", output: "2" },
      ],
      starter: `function maxTurbulenceSize(arr) {
  
}`,
      tests: [
        { args: [[9, 4, 2, 10, 7, 8, 8, 1, 9]], expected: 5 },
        { args: [[4, 8, 12, 16]], expected: 2 },
        { args: [[100]], expected: 1 },
        { args: [[5, 5, 5]], expected: 1 },
        { args: [[1, 2, 1, 2, 1]], expected: 5 },
        { args: [[0, 1, 1, 0, 1, 0, 1, 1, 0, 0]], expected: 5 },
      ],
      hints: [
        "Pense no maior subarray turbulento que TERMINA em i, como em Kadane.",
        "Guarde dois comprimentos: up (termina com arr[i−1] < arr[i]) e down (termina com arr[i−1] > arr[i]).",
        "Se arr[i−1] < arr[i]: up = down + 1, down = 1. Se maior: down = up + 1, up = 1. Se igual: ambos voltam a 1.",
      ],
      solution: `function maxTurbulenceSize(arr) {
  let up = 1, down = 1, best = 1;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i - 1] < arr[i]) {
      up = down + 1;
      down = 1;
    } else if (arr[i - 1] > arr[i]) {
      down = up + 1;
      up = 1;
    } else {
      up = down = 1;
    }
    best = Math.max(best, up, down);
  }
  return best;
}`,
      explanation: `<p>É Kadane aplicado a comprimentos: em cada posição decidimos se o subarray que termina em <code>i</code> <b>estende</b> o anterior (o sinal alternou) ou <b>recomeça</b>. Os dois estados (<code>up</code>/<code>down</code>) cumprem o mesmo papel que máximo/mínimo no produto.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "maximum-subarray-sum-one-deletion",
      title: "Subarray Máximo com Uma Remoção",
      difficulty: "Difícil",
      leetcode: 1186,
      fn: "maximumSum",
      params: ["arr"],
      description: `<p>Dado um array de inteiros <code>arr</code>, retorne a maior soma de um subarray não vazio no qual você pode <b>remover no máximo um elemento</b>.</p>
<p>Depois da remoção, o subarray precisa continuar com pelo menos um elemento.</p>`,
      examples: [
        { input: "arr = [1,-2,0,3]", output: "4", explanation: "Pegue [1,-2,0,3] e remova -2: soma 4." },
        { input: "arr = [1,-2,-2,3]", output: "3", explanation: "Apenas [3]." },
        { input: "arr = [-1,-1,-1,-1]", output: "-1" },
      ],
      starter: `function maximumSum(arr) {
  
}`,
      tests: [
        { args: [[1, -2, 0, 3]], expected: 4 },
        { args: [[1, -2, -2, 3]], expected: 3 },
        { args: [[-1, -1, -1, -1]], expected: -1 },
        { args: [[5]], expected: 5 },
        { args: [[-50]], expected: -50 },
        { args: [[2, 1, -2, -5, -2]], expected: 3 },
        { args: [[1, -4, -5, -2, 5, 0, -1, 2]], expected: 7 },
        { args: [[8, -1, 6, -7, -4, 5, -4, 7, -6]], expected: 17 },
      ],
      hints: [
        "Use dois estados para subarrays que terminam em i: semRemocao e comRemocao (já removeu um elemento).",
        "semRemocao[i] = max(arr[i], semRemocao[i−1] + arr[i]) é o Kadane normal.",
        "comRemocao[i] = max(semRemocao[i−1] (remove arr[i]), comRemocao[i−1] + arr[i]). A resposta é o maior valor visto entre os dois estados.",
      ],
      solution: `function maximumSum(arr) {
  let sem = arr[0], com = -Infinity, melhor = arr[0];
  for (let i = 1; i < arr.length; i++) {
    const x = arr[i];
    const novoCom = Math.max(sem, com + x);
    sem = Math.max(x, sem + x);
    com = novoCom;
    melhor = Math.max(melhor, sem, com);
  }
  return melhor;
}`,
      explanation: `<p>A pergunta de Kadane ("o que preciso saber sobre os subarrays que terminam em i − 1?") ganha mais um estado. <code>sem</code> é o Kadane clássico. <code>com</code> já gastou a remoção: ou ela acontece agora (descarta <code>arr[i]</code> e herda <code>sem</code> anterior), ou aconteceu antes e só estendemos. <code>com</code> começa em −∞ porque em i = 0 remover deixaria o subarray vazio.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
  ],
});
