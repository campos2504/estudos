window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "prefix-sum",
  order: 4,
  title: "Prefix Sum",
  level: "Intermediário",
  icon: "➕",
  summary: "Pré-calcular somas acumuladas para responder a soma de qualquer intervalo em O(1) — e, combinando com um Hash Map, contar/encontrar subarrays com uma soma alvo em O(n).",
  signals: [
    "Muitas consultas de \"soma do intervalo [i, j]\"",
    "\"Subarray com soma igual a k\" (principalmente com números NEGATIVOS)",
    "Comparar o que está à esquerda com o que está à direita de cada posição",
    "\"Produto/soma de todos exceto eu\"",
    "Subarray com quantidades iguais de duas coisas (transforme em +1/−1)",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/04-prefix-sum.mp4",
      html: `
        <p>Somar um intervalo <code>nums[i..j]</code> com um loop custa O(n). Se houver muitas consultas, isso vira O(n·q).</p>
        <p>O <b>prefixo acumulado</b> guarda, em cada posição, a soma de tudo que veio antes:</p>
        <p><code>prefix[0] = 0</code> e <code>prefix[i+1] = prefix[i] + nums[i]</code></p>
        <p>Então a soma de qualquer intervalo é uma <b>subtração</b>:</p>
        <p style="text-align:center"><code>soma(i..j) = prefix[j+1] − prefix[i]</code></p>
        <p>Pagamos O(n) uma vez para montar o prefixo e cada consulta passa a custar <b>O(1)</b>.</p>`,
    },
    {
      title: "Por que funciona?",
      html: `
        <p><code>prefix[j+1]</code> = nums[0] + … + nums[i−1] + <b>nums[i] + … + nums[j]</b></p>
        <p><code>prefix[i]</code> &nbsp;&nbsp;&nbsp;= nums[0] + … + nums[i−1]</p>
        <p>Subtraindo, a parte comum (tudo antes de <code>i</code>) se cancela e sobra exatamente o intervalo. </p>
        <p>O <code>prefix[0] = 0</code> extra (array com <b>n+1</b> posições) existe para que intervalos começando no índice 0 não precisem de caso especial.</p>`,
    },
    { title: "Veja funcionando: montando o prefixo", demo: "build" },
    {
      title: "Template: soma de intervalo",
      html: `<p>Monte uma vez, consulte quantas vezes quiser.</p>`,
      code: `function montarPrefixo(nums) {
  const prefix = new Array(nums.length + 1).fill(0);
  for (let i = 0; i < nums.length; i++) prefix[i + 1] = prefix[i] + nums[i];
  return prefix;
}

// soma de nums[i..j] (inclusivo) em O(1)
const somaIntervalo = (prefix, i, j) => prefix[j + 1] - prefix[i];`,
    },
    {
      title: "O truque poderoso: prefixo + Hash Map",
      html: `
        <p>"Quantos subarrays somam <code>k</code>?" Um subarray <code>(i..j]</code> soma k quando:</p>
        <p style="text-align:center"><code>prefix[j] − prefix[i] = k</code> &nbsp;⟺&nbsp; <code>prefix[i] = prefix[j] − k</code></p>
        <p>Ou seja, é o <b>Two Sum</b> de novo! Percorremos o array mantendo a soma corrente e um Map <i>"valor de prefixo → quantas vezes apareceu"</i>. Em cada posição, perguntamos: quantos prefixos anteriores valem <code>soma − k</code>?</p>
        <p>Funciona com números <b>negativos</b> — onde a janela deslizante falha.</p>`,
    },
    { title: "Veja funcionando: prefixo + Map", demo: "prefix-map" },
    {
      title: "Template: prefixo + Hash Map",
      html: `<p>Inicie o Map com <code>{0: 1}</code>: o "prefixo vazio" permite contar subarrays que começam no índice 0.</p>`,
      code: `function contarSubarraysComSoma(nums, k) {
  const vistos = new Map([[0, 1]]); // prefixo -> frequência
  let soma = 0, total = 0;
  for (const x of nums) {
    soma += x;
    total += vistos.get(soma - k) || 0;      // quantos começos servem?
    vistos.set(soma, (vistos.get(soma) || 0) + 1);
  }
  return total;
}`,
    },
    {
      title: "Variações e armadilhas",
      html: `
        <ul>
          <li><b>Esquerda/direita</b>: <code>direita = total − esquerda − nums[i]</code> dispensa o segundo array.</li>
          <li><b>Prefixo de produto</b>: o mesmo raciocínio vale com multiplicação (Product of Array Except Self), usando prefixo e sufixo.</li>
          <li><b>Maior</b> subarray com soma k: guarde no Map o <b>primeiro índice</b> de cada prefixo (não a contagem) e nunca o sobrescreva.</li>
          <li>Esquecer o <code>{0: 1}</code> (ou <code>{0: -1}</code> para índices) perde os subarrays que começam no início.</li>
          <li>Erros de ±1 entre <code>prefix[j+1]</code> e <code>prefix[j]</code>: decida se o prefixo tem n ou n+1 posições e seja consistente.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) para montar, O(1) por consulta; com Map, O(n) tempo e O(n) espaço.</p>`,
    },
  ],
  demos: [
    {
      id: "build",
      title: "Montando o prefixo e consultando soma(1..3)",
      frames: function () {
        const nums = [3, -1, 4, 2, 5];
        const n = nums.length;
        const prefix = new Array(n + 1).fill(0);
        const F = [];
        const grid = () => [nums.concat([""]), prefix.slice()];
        const rowLabels = ["nums", "prefix"];
        const colLabels = [...Array(n + 1).keys()];
        F.push({ kind: "grid", grid: grid(), rowLabels, colLabels, active: [1, 0], note: "prefix[0] = 0 (soma de nada). prefix tem n+1 posições." });
        for (let i = 0; i < n; i++) {
          prefix[i + 1] = prefix[i] + nums[i];
          F.push({ kind: "grid", grid: grid(), rowLabels, colLabels, active: [1, i + 1], highlight: [[1, i], [0, i]], note: `prefix[${i + 1}] = prefix[${i}] + nums[${i}] = ${prefix[i]} + ${nums[i]} = ${prefix[i + 1]}` });
        }
        const i = 1;
        const j = 3;
        F.push({ kind: "grid", grid: grid(), rowLabels, colLabels, highlight: [[0, 1], [0, 2], [0, 3]], done: [[1, j + 1], [1, i]], vars: { i, j }, note: `soma(nums[1..3]) = prefix[4] − prefix[1] = ${prefix[j + 1]} − ${prefix[i]} = <b>${prefix[j + 1] - prefix[i]}</b>. Confere: −1 + 4 + 2 = 5. Uma subtração, O(1)!` });
        return F;
      },
    },
    {
      id: "prefix-map",
      title: "Contando subarrays com soma k = 3",
      frames: function () {
        const nums = [1, 2, 1, -1, 3];
        const k = 3;
        const F = [];
        const seen = new Map([[0, 1]]);
        const chips = () => [...seen.entries()].map(([p, c]) => `${p}: ${c}x`);
        let sum = 0;
        let total = 0;
        F.push({ kind: "array", array: nums.slice(), aux: [{ label: "Map prefixo→vezes", items: chips() }], vars: { k, soma: 0, total: 0 }, note: "Começamos com o prefixo vazio (0) visto 1 vez." });
        for (let j = 0; j < nums.length; j++) {
          sum += nums[j];
          const want = sum - k;
          const c = seen.get(want) || 0;
          total += c;
          F.push({ kind: "array", array: nums.slice(), pointers: { j }, highlight: [j], done: [...Array(j).keys()], aux: [{ label: "Map prefixo→vezes", items: chips() }], vars: { k, soma: sum, procura: want, total }, note: c ? `soma = ${sum}. Procuro prefixo ${sum} − ${k} = ${want}: apareceu ${c}x → +${c} subarray(s) terminando aqui.` : `soma = ${sum}. Procuro prefixo ${want}: não apareceu ainda.` });
          seen.set(sum, (seen.get(sum) || 0) + 1);
        }
        F.push({ kind: "array", array: nums.slice(), done: [...Array(nums.length).keys()], aux: [{ label: "Map prefixo→vezes", items: chips() }], vars: { total }, note: `Total: <b>${total}</b> subarrays com soma ${k}: [1,2], [2,1], [1,2,1,-1], [1,-1,3] e [3] — contados sem nenhum loop aninhado.` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "running-sum-1d-array",
      title: "Soma Acumulada de um Array",
      difficulty: "Fácil",
      leetcode: 1480,
      fn: "runningSum",
      params: ["nums"],
      description: `<p>Dado um array <code>nums</code>, retorne o array de <b>soma acumulada</b>, onde <code>runningSum[i] = nums[0] + nums[1] + … + nums[i]</code>.</p>`,
      examples: [{ input: "nums = [1,2,3,4]", output: "[1,3,6,10]", explanation: "[1, 1+2, 1+2+3, 1+2+3+4]" }],
      starter: `function runningSum(nums) {
  
}`,
      tests: [
        { args: [[1, 2, 3, 4]], expected: [1, 3, 6, 10] },
        { args: [[1, 1, 1, 1, 1]], expected: [1, 2, 3, 4, 5] },
        { args: [[3, 1, 2, 10, 1]], expected: [3, 4, 6, 16, 17] },
        { args: [[5]], expected: [5] },
        { args: [[-1, 2, -3]], expected: [-1, 1, -2] },
      ],
      hints: [
        "Cada posição é a anterior + o número atual. Não precisa somar tudo de novo.",
        "res[0] = nums[0]; para i ≥ 1, res[i] = res[i - 1] + nums[i].",
      ],
      solution: `function runningSum(nums) {
  const res = [];
  let sum = 0;
  for (const x of nums) {
    sum += x;
    res.push(sum);
  }
  return res;
}`,
      explanation: `<p>Este <b>é</b> o array de prefixo (na versão de n posições, sem o 0 inicial). Reaproveitar a soma anterior transforma O(n²) em O(n) — a base de todo o padrão.</p>`,
      complexity: "Tempo O(n) · Espaço O(n) (a saída)",
    },
    {
      id: "range-sum-query-immutable",
      title: "Consulta de Soma de Intervalo (Imutável)",
      difficulty: "Fácil",
      leetcode: 303,
      type: "design",
      className: "NumArray",
      description: `<p>Implemente a classe <code>NumArray</code>:</p>
<ul>
  <li><code>constructor(nums)</code> recebe o array de inteiros.</li>
  <li><code>sumRange(left, right)</code> retorna a soma de <code>nums[left..right]</code> (inclusivo).</li>
</ul>
<p>Haverá <b>muitas</b> chamadas de <code>sumRange</code>, então cada uma deve ser rápida.</p>`,
      examples: [
        {
          input: "NumArray([-2,0,3,-5,2,-1])\nsumRange(0,2)\nsumRange(2,5)\nsumRange(0,5)",
          output: "[null,1,-1,-3]",
          explanation: "(-2+0+3) = 1; (3-5+2-1) = -1; soma total = -3.",
        },
      ],
      starter: `class NumArray {
  constructor(nums) {
    // Dica: pré-calcule algo aqui para que sumRange seja O(1).
  }

  sumRange(left, right) {
    
  }
}`,
      tests: [
        { ops: ["NumArray", "sumRange", "sumRange", "sumRange"], args: [[[-2, 0, 3, -5, 2, -1]], [0, 2], [2, 5], [0, 5]], expected: [null, 1, -1, -3] },
        { ops: ["NumArray", "sumRange"], args: [[[5]], [0, 0]], expected: [null, 5] },
        { ops: ["NumArray", "sumRange", "sumRange", "sumRange"], args: [[[1, 2, 3, 4]], [1, 2], [0, 3], [3, 3]], expected: [null, 5, 10, 4] },
        { ops: ["NumArray", "sumRange", "sumRange"], args: [[[-1, -1, -1]], [0, 2], [1, 1]], expected: [null, -3, -1] },
        { ops: ["NumArray", "sumRange", "sumRange", "sumRange"], args: [[[0, 0, 7, 0]], [0, 1], [0, 2], [2, 3]], expected: [null, 0, 7, 7] },
      ],
      hints: [
        "Somar com um loop a cada chamada custa O(n) por consulta. Faça o trabalho pesado UMA vez no construtor.",
        "Guarde this.prefix com n+1 posições: prefix[0] = 0 e prefix[i+1] = prefix[i] + nums[i].",
        "sumRange(left, right) = this.prefix[right + 1] - this.prefix[left].",
      ],
      solution: `class NumArray {
  constructor(nums) {
    this.prefix = new Array(nums.length + 1).fill(0);
    for (let i = 0; i < nums.length; i++) {
      this.prefix[i + 1] = this.prefix[i] + nums[i];
    }
  }

  sumRange(left, right) {
    return this.prefix[right + 1] - this.prefix[left];
  }
}`,
      explanation: `<p>O cenário que motiva o padrão: <b>muitas consultas</b> num array que não muda. Pré-processamento O(n) no construtor, e cada consulta vira uma subtração O(1). O <code>prefix[0] = 0</code> evita o caso especial <code>left = 0</code>.</p>`,
      complexity: "Construtor O(n) · sumRange O(1) · Espaço O(n)",
    },
    {
      id: "find-pivot-index",
      title: "Índice Pivô",
      difficulty: "Fácil",
      leetcode: 724,
      fn: "pivotIndex",
      params: ["nums"],
      description: `<p>O <b>índice pivô</b> é aquele em que a soma de todos os números <b>estritamente à esquerda</b> é igual à soma de todos <b>estritamente à direita</b>. (Se o índice está na ponta, a soma do lado vazio é 0.)</p>
<p>Retorne o pivô <b>mais à esquerda</b>, ou <code>-1</code> se não existir.</p>`,
      examples: [
        { input: "nums = [1,7,3,6,5,6]", output: "3", explanation: "Esquerda: 1+7+3 = 11. Direita: 5+6 = 11." },
        { input: "nums = [2,1,-1]", output: "0", explanation: "Esquerda: 0. Direita: 1 + (-1) = 0." },
      ],
      starter: `function pivotIndex(nums) {
  
}`,
      tests: [
        { args: [[1, 7, 3, 6, 5, 6]], expected: 3 },
        { args: [[1, 2, 3]], expected: -1 },
        { args: [[2, 1, -1]], expected: 0 },
        { args: [[0]], expected: 0 },
        { args: [[-1, -1, 0, 1, 1, 0]], expected: 5 },
        { args: [[1, -1, 2]], expected: 2 },
      ],
      hints: [
        "Recalcular as somas da esquerda e da direita para cada índice é O(n²). Prefix sum resolve.",
        "Se você sabe o TOTAL e a soma à esquerda de i, a soma à direita é total - esquerda - nums[i].",
        "Calcule total; percorra com left = 0; se left === total - left - nums[i], retorne i; senão left += nums[i].",
      ],
      solution: `function pivotIndex(nums) {
  const total = nums.reduce((a, b) => a + b, 0);
  let left = 0;
  for (let i = 0; i < nums.length; i++) {
    if (left === total - left - nums[i]) return i;
    left += nums[i];
  }
  return -1;
}`,
      explanation: `<p><code>left</code> é o prefixo corrente; o sufixo é deduzido do total (<code>total − left − nums[i]</code>), sem precisar de um segundo array. É o prefix sum com O(1) de memória.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "product-except-self",
      title: "Produto do Array Exceto Ele Mesmo",
      difficulty: "Médio",
      leetcode: 238,
      fn: "productExceptSelf",
      params: ["nums"],
      description: `<p>Dado um array <code>nums</code>, retorne um array <code>answer</code> em que <code>answer[i]</code> é o produto de <b>todos os elementos exceto</b> <code>nums[i]</code>.</p>
<p>Rode em <b>O(n)</b> e <b>sem usar divisão</b>.</p>`,
      examples: [
        { input: "nums = [1,2,3,4]", output: "[24,12,8,6]" },
        { input: "nums = [-1,1,0,-3,3]", output: "[0,0,9,0,0]" },
      ],
      starter: `function productExceptSelf(nums) {
  
}`,
      tests: [
        { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
        { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
        { args: [[2, 3]], expected: [3, 2] },
        { args: [[0, 0]], expected: [0, 0] },
        { args: [[5, 1, 1]], expected: [1, 5, 5] },
        { args: [[2, -2, 3, 1]], expected: [-6, 6, -4, -12] },
      ],
      hints: [
        "answer[i] = (produto de tudo à ESQUERDA de i) × (produto de tudo à DIREITA de i). São um prefixo e um sufixo!",
        "Primeira passada (esquerda → direita): answer[i] = produto acumulado dos anteriores.",
        "Segunda passada (direita → esquerda): mantenha suffix = produto dos posteriores e faça answer[i] *= suffix; depois suffix *= nums[i].",
      ],
      solution: `function productExceptSelf(nums) {
  const n = nums.length;
  const answer = new Array(n).fill(1);
  let prefix = 1;
  for (let i = 0; i < n; i++) {
    answer[i] = prefix;
    prefix *= nums[i];
  }
  let suffix = 1;
  for (let i = n - 1; i >= 0; i--) {
    answer[i] *= suffix;
    suffix *= nums[i];
  }
  return answer;
}`,
      explanation: `<p>O padrão de prefixo com <b>multiplicação</b>: o produto "exceto i" é <code>prefixo(i) × sufixo(i)</code>. Guardamos os prefixos no próprio array de resposta e aplicamos o sufixo numa segunda passada com uma única variável — O(1) de espaço extra. Zeros não são problema porque nunca dividimos.</p>`,
      complexity: "Tempo O(n) · Espaço O(1) extra (fora a saída)",
    },
    {
      id: "subarray-sum-equals-k",
      title: "Subarrays com Soma K",
      difficulty: "Médio",
      leetcode: 560,
      fn: "subarraySum",
      params: ["nums", "k"],
      description: `<p>Dado um array de inteiros <code>nums</code> (que pode ter <b>negativos</b>) e um inteiro <code>k</code>, retorne o <b>número total</b> de subarrays contíguos cuja soma é igual a <code>k</code>.</p>`,
      examples: [
        { input: "nums = [1,1,1], k = 2", output: "2" },
        { input: "nums = [1,2,3], k = 3", output: "2", explanation: "[1,2] e [3]." },
      ],
      starter: `function subarraySum(nums, k) {
  
}`,
      tests: [
        { args: [[1, 1, 1], 2], expected: 2 },
        { args: [[1, 2, 3], 3], expected: 2 },
        { args: [[1], 0], expected: 0 },
        { args: [[1, -1, 0], 0], expected: 3 },
        { args: [[3, 4, 7, 2, -3, 1, 4, 2], 7], expected: 4 },
        { args: [[0, 0, 0], 0], expected: 6 },
      ],
      hints: [
        "Com negativos, a janela deslizante não funciona (aumentar a janela pode diminuir a soma). Pense em prefixos.",
        "O subarray que termina em j soma k quando existe um prefixo anterior igual a (somaAtual - k). É um Two Sum com prefixos!",
        "Map prefixo → frequência, começando com {0: 1}. Em cada passo: count += map.get(sum - k) || 0; depois incremente map[sum].",
      ],
      solution: `function subarraySum(nums, k) {
  const seen = new Map([[0, 1]]);
  let sum = 0, count = 0;
  for (const x of nums) {
    sum += x;
    count += seen.get(sum - k) || 0;
    seen.set(sum, (seen.get(sum) || 0) + 1);
  }
  return count;
}`,
      explanation: `<p>O template <b>prefixo + Hash Map</b>: <code>soma(i+1..j) = prefix[j] − prefix[i] = k</code>, então contamos quantos prefixos anteriores valem <code>prefix[j] − k</code>. O <code>{0: 1}</code> representa o prefixo vazio e conta subarrays que começam no índice 0. Consultar antes de inserir garante subarrays não vazios.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "contiguous-array",
      title: "Array Contíguo (0s e 1s Balanceados)",
      difficulty: "Médio",
      leetcode: 525,
      fn: "findMaxLength",
      params: ["nums"],
      description: `<p>Dado um array binário <code>nums</code>, retorne o <b>tamanho máximo</b> de um subarray contíguo com <b>a mesma quantidade</b> de <code>0</code> e <code>1</code>.</p>`,
      examples: [
        { input: "nums = [0,1]", output: "2" },
        { input: "nums = [0,1,1,1,1,1,0,0,0]", output: "6", explanation: "[1,1,1,0,0,0]." },
      ],
      starter: `function findMaxLength(nums) {
  
}`,
      tests: [
        { args: [[0, 1]], expected: 2 },
        { args: [[0, 1, 0]], expected: 2 },
        { args: [[0, 0, 0]], expected: 0 },
        { args: [[0, 1, 1, 1, 1, 1, 0, 0, 0]], expected: 6 },
        { args: [[0, 0, 1, 0, 0, 0, 1, 1]], expected: 6 },
        { args: [[1]], expected: 0 },
      ],
      hints: [
        "Truque: trate 0 como -1. \"Mesma quantidade de 0 e 1\" vira \"subarray com soma 0\".",
        "Um subarray (i..j] soma 0 quando prefix[i] === prefix[j]. Queremos a maior distância entre dois prefixos iguais.",
        "Map prefixo → PRIMEIRO índice em que apareceu, começando com {0: -1}. Se o prefixo já existe, best = max(best, j - first); senão registre.",
      ],
      solution: `function findMaxLength(nums) {
  const first = new Map([[0, -1]]);
  let sum = 0, best = 0;
  for (let j = 0; j < nums.length; j++) {
    sum += nums[j] === 1 ? 1 : -1;
    if (first.has(sum)) best = Math.max(best, j - first.get(sum));
    else first.set(sum, j);
  }
  return best;
}`,
      explanation: `<p>Transformar 0 → −1 converte o problema em "maior subarray com soma 0". Pelo <b>prefixo + Hash Map</b>, isso é a maior distância entre dois prefixos iguais; por isso guardamos o <b>primeiro</b> índice de cada prefixo (e nunca sobrescrevemos). O <code>{0: -1}</code> cobre subarrays que começam no índice 0.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
  ],
});
