window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "binary-search",
  order: 9,
  title: "Binary Search",
  level: "Intermediário",
  icon: "🔍",
  summary: "Cortar o espaço de busca pela metade a cada passo, mantendo uma invariante clara sobre lo e hi. Funciona em arrays ordenados e também em \"espaços de resposta\" monótonos.",
  signals: [
    "Array ORDENADO (ou ordenado e rotacionado) e você precisa achar algo nele",
    "O enunciado exige O(log n)",
    "\"Qual o MENOR/MAIOR valor que ainda satisfaz a condição X?\" (busca na resposta)",
    "Existe uma função sim/não monótona: falso, falso, ..., verdadeiro, verdadeiro",
    "Posição de inserção, primeiro elemento ≥ x (lower bound)",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/09-binary-search.mp4",
      html: `
        <p>Procurar um número num array percorrendo item a item custa <b>O(n)</b>. Mas se o array está <b>ordenado</b>, olhar o elemento do <b>meio</b> já diz em qual metade o alvo pode estar.</p>
        <p>Cada comparação <b>descarta metade</b> do que sobrou: 1.000.000 → 500.000 → 250.000 → ... → 1. São só ~20 passos → <b>O(log n)</b>.</p>
        <p>Mantemos dois limites, <code>lo</code> e <code>hi</code>, que delimitam a região onde a resposta <b>ainda pode estar</b>. A cada passo, um deles pula para perto de <code>mid</code>.</p>`,
    },
    {
      title: "Por que funciona? (a invariante)",
      html: `
        <p>O segredo de nunca errar binary search é escolher uma <b>invariante</b> e respeitá-la religiosamente:</p>
        <ul>
          <li><b>Busca clássica</b> (<code>while (lo &lt;= hi)</code>): "se o alvo existe, ele está em <code>[lo, hi]</code>". Como <code>mid</code> já foi testado, descartamos ele: <code>lo = mid + 1</code> ou <code>hi = mid - 1</code>. Quando <code>lo &gt; hi</code>, a região ficou vazia → não existe.</li>
          <li><b>Lower bound</b> (<code>while (lo &lt; hi)</code>): "a resposta está em <code>[lo, hi]</code>" e ela <b>sempre existe</b>. Se <code>mid</code> pode ser a resposta, mantemos ele: <code>hi = mid</code>. Senão, <code>lo = mid + 1</code>. Quando <code>lo === hi</code>, sobrou exatamente a resposta.</li>
        </ul>
        <p>A pergunta-chave: <i>"olhando só para <code>mid</code>, que metade eu posso jogar fora com certeza?"</i></p>`,
    },
    { title: "Veja funcionando: busca clássica", demo: "classic" },
    {
      title: "Template: busca clássica e lower bound",
      html: `<p>O primeiro acha um valor exato. O segundo acha o <b>primeiro índice</b> cujo valor é ≥ alvo (também serve como "posição de inserção").</p>`,
      code: `function busca(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1; // alvo está à direita
    else hi = mid - 1;                    // alvo está à esquerda
  }
  return -1;
}

function lowerBound(nums, target) {
  let lo = 0, hi = nums.length;      // hi = n: "inserir no fim" é válido
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] >= target) hi = mid; // mid pode ser a resposta: mantém
    else lo = mid + 1;                 // mid é pequeno demais: descarta
  }
  return lo;
}`,
    },
    {
      title: "Busca na resposta",
      html: `
        <p>Muitos problemas não têm array ordenado nenhum, mas têm uma <b>resposta numérica</b> num intervalo <code>[min, max]</code> e uma pergunta do tipo <i>"dá para fazer com X?"</i> que é <b>monótona</b>:</p>
        <p style="text-align:center"><code>X = 1 ✗ · 2 ✗ · 3 ✗ · 4 ✓ · 5 ✓ · 6 ✓ ...</code></p>
        <p>Se funciona com X, funciona com qualquer valor maior. Então fazemos <b>lower bound sobre os valores de X</b>, procurando o primeiro ✓. Exemplos: menor velocidade, menor capacidade, maior distância mínima...</p>`,
    },
    { title: "Veja funcionando: busca na resposta (Koko)", demo: "answer" },
    {
      title: "Template: busca na resposta",
      html: `<p>Você só precisa de duas coisas: o <b>intervalo</b> de respostas possíveis e a função <code>consegue(x)</code>, que costuma ser um loop guloso O(n).</p>`,
      code: `function menorQueFunciona(lo, hi) {
  // invariante: a resposta está em [lo, hi]
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (consegue(mid)) hi = mid;   // mid serve; talvez algo menor também
    else lo = mid + 1;             // mid não serve; precisa de mais
  }
  return lo;
}
// Para o MAIOR que funciona: mid = Math.ceil((lo + hi) / 2),
// if (consegue(mid)) lo = mid; else hi = mid - 1;`,
    },
    {
      title: "Armadilhas comuns",
      html: `
        <ul>
          <li><b>Loop infinito</b>: com <code>lo = mid</code> use <code>mid</code> arredondado para <b>cima</b>; com <code>hi = mid</code>, arredondado para <b>baixo</b>. Senão, com 2 elementos o intervalo não encolhe.</li>
          <li>Misturar os estilos: <code>lo &lt;= hi</code> combina com <code>mid ± 1</code>; <code>lo &lt; hi</code> combina com <code>hi = mid</code>.</li>
          <li>Overflow de <code>(lo + hi)</code> em outras linguagens → use <code>lo + (hi - lo) / 2</code> (em JS não é problema para índices).</li>
          <li>Na busca na resposta, errar o intervalo: o <code>hi</code> precisa ser um valor que <b>com certeza</b> funciona.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(log n) por busca; busca na resposta custa O(n · log(intervalo)).</p>`,
    },
  ],
  demos: [
    {
      id: "classic",
      title: "Procurando 23 num array ordenado",
      frames: function () {
        const a = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91];
        const target = 23;
        const F = [];
        let lo = 0;
        let hi = a.length - 1;
        F.push({ kind: "array", array: a, pointers: { lo, hi }, window: [lo, hi], vars: { target }, note: "A região sombreada [lo, hi] é onde o alvo ainda pode estar. No começo, o array inteiro." });
        while (lo <= hi) {
          const mid = lo + Math.floor((hi - lo) / 2);
          if (a[mid] === target) {
            F.push({ kind: "array", array: a, pointers: { lo, mid, hi }, window: [lo, hi], highlight: [mid], done: [mid], vars: { target, "a[mid]": a[mid] }, note: `a[mid] = ${a[mid]} é o alvo! Achamos no índice ${mid} ` });
            break;
          }
          if (a[mid] < target) {
            F.push({ kind: "array", array: a, pointers: { lo, mid, hi }, window: [lo, hi], highlight: [mid], vars: { target, "a[mid]": a[mid] }, note: `a[mid] = ${a[mid]} < ${target}. Tudo à esquerda de mid (inclusive) é menor ainda → descarta a metade esquerda: lo = mid + 1.` });
            lo = mid + 1;
          } else {
            F.push({ kind: "array", array: a, pointers: { lo, mid, hi }, window: [lo, hi], highlight: [mid], vars: { target, "a[mid]": a[mid] }, note: `a[mid] = ${a[mid]} > ${target}. Tudo à direita de mid (inclusive) é maior ainda → descarta a metade direita: hi = mid - 1.` });
            hi = mid - 1;
          }
          if (lo <= hi) F.push({ kind: "array", array: a, pointers: { lo, hi }, window: [lo, hi], vars: { target }, note: `Sobraram ${hi - lo + 1} candidatos. Repete.` });
        }
        return F;
      },
    },
    {
      id: "answer",
      title: "Koko: menor velocidade para comer tudo em h = 8 horas",
      frames: function () {
        const piles = [3, 6, 7, 11];
        const h = 8;
        const speeds = [];
        for (let k = 1; k <= 11; k++) speeds.push(k);
        const hours = (k) => piles.reduce((s, p) => s + Math.ceil(p / k), 0);
        const F = [];
        let lo = 1;
        let hi = 11;
        F.push({ kind: "array", array: speeds, pointers: { lo: lo - 1, hi: hi - 1 }, window: [lo - 1, hi - 1], aux: [{ label: "Pilhas", items: piles.map(String) }], vars: { h }, note: "Não buscamos num array de dados, e sim no ESPAÇO DE RESPOSTAS: velocidades de 1 até max(piles) = 11. Se uma velocidade k funciona, qualquer k maior também funciona." });
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          const hrs = hours(mid);
          const ok = hrs <= h;
          F.push({
            kind: "array",
            array: speeds,
            pointers: { lo: lo - 1, mid: mid - 1, hi: hi - 1 },
            window: [lo - 1, hi - 1],
            highlight: [mid - 1],
            aux: [{ label: "Horas por pilha", items: piles.map((p) => `${p}→${Math.ceil(p / mid)}h`) }],
            vars: { h, k: mid, horas: hrs },
            note: ok
              ? `Com k = ${mid} ela leva ${hrs}h ≤ ${h}h ✓. k = ${mid} serve, mas talvez algo menor também → hi = mid.`
              : `Com k = ${mid} ela leva ${hrs}h > ${h}h ✗. Velocidade baixa demais (e todas menores também) → lo = mid + 1.`,
          });
          if (ok) hi = mid;
          else lo = mid + 1;
        }
        F.push({ kind: "array", array: speeds, pointers: { lo: lo - 1, hi: hi - 1 }, done: [lo - 1], vars: { h, resposta: lo, horas: hours(lo) }, note: `lo === hi = ${lo}: a menor velocidade que funciona é ${lo} (leva ${hours(lo)}h).` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "binary-search-basic",
      title: "Busca Binária",
      difficulty: "Fácil",
      leetcode: 704,
      fn: "search",
      params: ["nums", "target"],
      description: `<p>Dado um array de inteiros <code>nums</code> <b>ordenado em ordem crescente</b> (sem repetidos) e um inteiro <code>target</code>, retorne o índice de <code>target</code> em <code>nums</code>, ou <code>-1</code> se ele não existir.</p>
<p>Seu algoritmo deve ser <b>O(log n)</b>.</p>`,
      examples: [
        { input: "nums = [-1,0,3,5,9,12], target = 9", output: "4" },
        { input: "nums = [-1,0,3,5,9,12], target = 2", output: "-1" },
      ],
      starter: `function search(nums, target) {
  // Dica: lo = 0, hi = n - 1, e olhe sempre o meio.
}`,
      tests: [
        { args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
        { args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
        { args: [[5], 5], expected: 0 },
        { args: [[5], -5], expected: -1 },
        { args: [[1, 3, 5, 7, 9, 11], 1], expected: 0 },
        { args: [[1, 3, 5, 7, 9, 11], 11], expected: 5 },
        { args: [[], 3], expected: -1 },
      ],
      hints: [
        "Compare nums[mid] com target: se for menor, o alvo só pode estar à direita.",
        "Use while (lo <= hi) e atualize lo = mid + 1 ou hi = mid - 1 (mid já foi testado).",
      ],
      solution: `function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
      explanation: `<p>O template clássico. A invariante é "se o alvo existe, está em [lo, hi]". Cada comparação descarta metade; quando a região fica vazia (<code>lo &gt; hi</code>), o alvo não existe.</p>`,
      complexity: "Tempo O(log n) · Espaço O(1)",
    },
    {
      id: "search-insert-position",
      title: "Posição de Inserção",
      difficulty: "Fácil",
      leetcode: 35,
      fn: "searchInsert",
      params: ["nums", "target"],
      description: `<p>Dado um array ordenado de inteiros distintos <code>nums</code> e um valor <code>target</code>, retorne o índice de <code>target</code> se ele existir. Se não existir, retorne o índice onde ele <b>seria inserido</b> para manter a ordem.</p>
<p>Seu algoritmo deve ser <b>O(log n)</b>.</p>`,
      examples: [
        { input: "nums = [1,3,5,6], target = 5", output: "2" },
        { input: "nums = [1,3,5,6], target = 2", output: "1" },
        { input: "nums = [1,3,5,6], target = 7", output: "4" },
      ],
      starter: `function searchInsert(nums, target) {
  // Dica: é o "primeiro índice com nums[i] >= target" (lower bound).
}`,
      tests: [
        { args: [[1, 3, 5, 6], 5], expected: 2 },
        { args: [[1, 3, 5, 6], 2], expected: 1 },
        { args: [[1, 3, 5, 6], 7], expected: 4 },
        { args: [[1, 3, 5, 6], 0], expected: 0 },
        { args: [[1], 1], expected: 0 },
        { args: [[2, 4, 6, 8, 10], 9], expected: 4 },
      ],
      hints: [
        "A resposta é o primeiro índice cujo valor é ≥ target. Pode ser n (inserir no fim).",
        "Use lo = 0, hi = n e while (lo < hi). Se nums[mid] >= target, mid pode ser a resposta → hi = mid.",
      ],
      solution: `function searchInsert(nums, target) {
  let lo = 0, hi = nums.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] >= target) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}`,
      explanation: `<p>Template de <b>lower bound</b>. O <code>hi</code> começa em <code>n</code> porque "inserir no fim" é uma resposta válida. A invariante "a resposta está em [lo, hi]" garante que, quando os dois se encontram, achamos a posição.</p>`,
      complexity: "Tempo O(log n) · Espaço O(1)",
    },
    {
      id: "find-min-rotated",
      title: "Mínimo em Array Ordenado Rotacionado",
      difficulty: "Médio",
      leetcode: 153,
      fn: "findMin",
      params: ["nums"],
      description: `<p>Um array ordenado crescente de valores <b>distintos</b> foi <b>rotacionado</b> entre 1 e n vezes. Por exemplo, <code>[0,1,2,4,5,6,7]</code> pode virar <code>[4,5,6,7,0,1,2]</code>.</p>
<p>Dado o array rotacionado <code>nums</code>, retorne o <b>menor</b> elemento. Seu algoritmo deve ser <b>O(log n)</b>.</p>`,
      examples: [
        { input: "nums = [3,4,5,1,2]", output: "1" },
        { input: "nums = [4,5,6,7,0,1,2]", output: "0" },
        { input: "nums = [11,13,15,17]", output: "11", explanation: "Rotacionado n vezes = volta ao original." },
      ],
      starter: `function findMin(nums) {
  // Dica: compare nums[mid] com nums[hi].
}`,
      tests: [
        { args: [[3, 4, 5, 1, 2]], expected: 1 },
        { args: [[4, 5, 6, 7, 0, 1, 2]], expected: 0 },
        { args: [[11, 13, 15, 17]], expected: 11 },
        { args: [[1]], expected: 1 },
        { args: [[2, 1]], expected: 1 },
        { args: [[5, 1, 2, 3, 4]], expected: 1 },
      ],
      hints: [
        "O array é formado por duas \"rampas\" crescentes. O mínimo é o início da segunda rampa.",
        "Se nums[mid] > nums[hi], o mínimo está estritamente à direita de mid (lo = mid + 1).",
        "Caso contrário, mid está na rampa do mínimo e pode ser ele → hi = mid.",
      ],
      solution: `function findMin(nums) {
  let lo = 0, hi = nums.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] > nums[hi]) lo = mid + 1;
    else hi = mid;
  }
  return nums[lo];
}`,
      explanation: `<p>Não há um alvo, mas há uma condição <b>monótona</b>: "<code>nums[i] &lt;= nums[n-1]</code>" é falsa na primeira rampa e verdadeira na segunda. Procuramos o primeiro verdadeiro — é um lower bound! Comparar com <code>nums[hi]</code> diz de que lado do "degrau" o <code>mid</code> está.</p>`,
      complexity: "Tempo O(log n) · Espaço O(1)",
    },
    {
      id: "search-rotated",
      title: "Busca em Array Ordenado Rotacionado",
      difficulty: "Médio",
      leetcode: 33,
      fn: "search",
      params: ["nums", "target"],
      description: `<p>O array <code>nums</code> (valores distintos) estava ordenado em ordem crescente e foi <b>rotacionado</b> em algum ponto desconhecido, por exemplo <code>[0,1,2,4,5,6,7]</code> → <code>[4,5,6,7,0,1,2]</code>.</p>
<p>Dado <code>target</code>, retorne seu índice em <code>nums</code>, ou <code>-1</code> se não existir. Seu algoritmo deve ser <b>O(log n)</b>.</p>`,
      examples: [
        { input: "nums = [4,5,6,7,0,1,2], target = 0", output: "4" },
        { input: "nums = [4,5,6,7,0,1,2], target = 3", output: "-1" },
        { input: "nums = [1], target = 0", output: "-1" },
      ],
      starter: `function search(nums, target) {
  // Dica: em todo passo, pelo menos UMA das metades está ordenada.
}`,
      tests: [
        { args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
        { args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
        { args: [[1], 0], expected: -1 },
        { args: [[1], 1], expected: 0 },
        { args: [[3, 1], 1], expected: 1 },
        { args: [[5, 1, 3], 5], expected: 0 },
        { args: [[6, 7, 1, 2, 3, 4, 5], 6], expected: 0 },
      ],
      hints: [
        "Partindo do meio, uma das metades [lo, mid] ou [mid, hi] está totalmente ordenada.",
        "Se nums[lo] <= nums[mid], a esquerda está ordenada. Verifique se target está no intervalo [nums[lo], nums[mid]).",
        "Se o target está dentro da metade ordenada, vá para ela; senão, vá para a outra.",
      ],
      solution: `function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {
      // metade esquerda ordenada
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {
      // metade direita ordenada
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}`,
      explanation: `<p>Busca clássica com uma pergunta a mais. Só conseguimos descartar com certeza usando uma metade <b>ordenada</b>, porque nela basta checar o primeiro e o último valor para saber se o alvo cabe ali. E sempre existe uma metade ordenada, já que o "degrau" da rotação só pode estar em um dos lados.</p>`,
      complexity: "Tempo O(log n) · Espaço O(1)",
    },
    {
      id: "koko-eating-bananas",
      title: "Koko Comendo Bananas",
      difficulty: "Médio",
      leetcode: 875,
      fn: "minEatingSpeed",
      params: ["piles", "h"],
      description: `<p>Koko tem <code>n</code> pilhas de bananas; a pilha <code>i</code> tem <code>piles[i]</code> bananas. Os guardas voltam em <code>h</code> horas.</p>
<p>Ela escolhe uma velocidade <code>k</code> (bananas por hora). A cada hora, escolhe uma pilha e come <code>k</code> bananas dela; se a pilha tiver menos que <code>k</code>, come tudo e <b>não</b> come mais nada naquela hora.</p>
<p>Retorne o <b>menor</b> inteiro <code>k</code> que permite comer todas as bananas em até <code>h</code> horas.</p>`,
      examples: [
        { input: "piles = [3,6,7,11], h = 8", output: "4" },
        { input: "piles = [30,11,23,4,20], h = 5", output: "30" },
        { input: "piles = [30,11,23,4,20], h = 6", output: "23" },
      ],
      starter: `function minEatingSpeed(piles, h) {
  // Dica: busque no intervalo de respostas [1, max(piles)].
}`,
      tests: [
        { args: [[3, 6, 7, 11], 8], expected: 4 },
        { args: [[30, 11, 23, 4, 20], 5], expected: 30 },
        { args: [[30, 11, 23, 4, 20], 6], expected: 23 },
        { args: [[1], 1], expected: 1 },
        { args: [[1000000000], 2], expected: 500000000 },
        { args: [[312884470], 312884469], expected: 2 },
        { args: [[5, 5, 5], 15], expected: 1 },
      ],
      hints: [
        "Para um k fixo, as horas gastas são a soma de Math.ceil(p / k). Isso é O(n).",
        "Se k funciona, k + 1 também funciona: a condição é monótona → busca na resposta.",
        "Intervalo: lo = 1, hi = max(piles) (com essa velocidade, cada pilha leva 1 hora). Procure o menor k que funciona.",
      ],
      solution: `function minEatingSpeed(piles, h) {
  const consegue = (k) => {
    let horas = 0;
    for (const p of piles) horas += Math.ceil(p / k);
    return horas <= h;
  };
  let lo = 1, hi = Math.max(...piles);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (consegue(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}`,
      explanation: `<p>O exemplo clássico de <b>busca na resposta</b>. Não existe array ordenado; o que é "ordenado" é o resultado de <code>consegue(k)</code>: ✗✗✗✓✓✓. O lower bound acha o primeiro ✓ testando só O(log max) velocidades.</p>`,
      complexity: "Tempo O(n · log max(piles)) · Espaço O(1)",
    },
    {
      id: "median-two-sorted-arrays",
      title: "Mediana de Dois Arrays Ordenados",
      difficulty: "Difícil",
      leetcode: 4,
      fn: "findMedianSortedArrays",
      params: ["nums1", "nums2"],
      compare: "float",
      description: `<p>Dados dois arrays ordenados <code>nums1</code> (tamanho m) e <code>nums2</code> (tamanho n), retorne a <b>mediana</b> dos dois arrays combinados.</p>
<p>A complexidade deve ser <b>O(log(m + n))</b>. Pelo menos um dos arrays é não vazio.</p>`,
      examples: [
        { input: "nums1 = [1,3], nums2 = [2]", output: "2.0", explanation: "Combinado: [1,2,3], mediana 2." },
        { input: "nums1 = [1,2], nums2 = [3,4]", output: "2.5", explanation: "Combinado: [1,2,3,4], mediana (2 + 3) / 2." },
      ],
      starter: `function findMedianSortedArrays(nums1, nums2) {
  // Dica: faça binary search sobre QUANTOS elementos do menor array
  // ficam na metade esquerda.
}`,
      tests: [
        { args: [[1, 3], [2]], expected: 2 },
        { args: [[1, 2], [3, 4]], expected: 2.5 },
        { args: [[], [1]], expected: 1 },
        { args: [[2], []], expected: 2 },
        { args: [[0, 0], [0, 0]], expected: 0 },
        { args: [[1, 2, 3, 4, 5], [6, 7, 8]], expected: 4.5 },
        { args: [[1, 4, 7], [2, 3, 5, 6, 8, 9]], expected: 5 },
      ],
      hints: [
        "A mediana divide os m + n números em duas metades: esquerda (menores) e direita (maiores), com tamanhos iguais (ou esquerda com 1 a mais).",
        "Se você pegar i elementos de nums1 para a metade esquerda, precisa pegar j = half - i de nums2. Só i é livre → busque i em [0, m] (use o array MENOR como nums1).",
        "O corte é válido se maxEsq1 <= minDir2 e maxEsq2 <= minDir1. Se maxEsq1 > minDir2, pegou demais de nums1 (hi = i - 1); senão, pegou de menos (lo = i + 1). Use ±Infinity nas bordas.",
      ],
      solution: `function findMedianSortedArrays(nums1, nums2) {
  if (nums1.length > nums2.length) return findMedianSortedArrays(nums2, nums1);
  const m = nums1.length, n = nums2.length;
  const half = Math.floor((m + n + 1) / 2);
  let lo = 0, hi = m;
  while (lo <= hi) {
    const i = (lo + hi) >> 1;  // quantos de nums1 vão para a esquerda
    const j = half - i;        // quantos de nums2 vão para a esquerda
    const L1 = i > 0 ? nums1[i - 1] : -Infinity;
    const R1 = i < m ? nums1[i] : Infinity;
    const L2 = j > 0 ? nums2[j - 1] : -Infinity;
    const R2 = j < n ? nums2[j] : Infinity;
    if (L1 <= R2 && L2 <= R1) {
      if ((m + n) % 2 === 1) return Math.max(L1, L2);
      return (Math.max(L1, L2) + Math.min(R1, R2)) / 2;
    }
    if (L1 > R2) hi = i - 1;
    else lo = i + 1;
  }
  return 0;
}`,
      explanation: `<p>Juntar os arrays seria O(m + n). O truque é fazer <b>busca na resposta</b> sobre o <b>ponto de corte</b> <code>i</code> do array menor. Para cada <code>i</code>, o corte <code>j</code> do outro array é determinado. A condição <code>L1 &gt; R2</code> é monótona em <code>i</code> (cortar mais à direita só aumenta L1 e diminui R2), então dá para descartar metade a cada passo. Quando o corte é válido, todos os da esquerda são ≤ todos da direita, e a mediana sai das 4 bordas.</p>`,
      complexity: "Tempo O(log min(m, n)) · Espaço O(1)",
    },
  ],
});
