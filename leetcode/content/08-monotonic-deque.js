window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "monotonic-deque",
  order: 8,
  title: "Fila Monotônica (Deque)",
  level: "Avançado",
  icon: "⇌",
  summary: "Um deque de índices mantido em ordem monotônica responde \"qual o máximo (ou mínimo) da janela atual?\" em O(1), com custo total O(n) para percorrer o array.",
  signals: [
    "Máximo ou mínimo de uma janela deslizante",
    "DP em que dp[i] depende do melhor valor entre os últimos k estados",
    "Subarray mais longo/curto em que max − min ou uma soma de prefixos precisa respeitar um limite",
    "Uma heap resolveria em O(n log n), mas o enunciado pede (ou permite) O(n)",
    "Elementos entram por um lado e saem por idade, mas você só se importa com os \"candidatos\"",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/08-monotonic-deque.mp4",
      html: `
        <p>Problema-modelo: dado <code>nums</code> e uma janela de tamanho <code>k</code> que desliza da esquerda para a direita, informe o <b>máximo</b> de cada janela.</p>
        <ul>
          <li>Força bruta: para cada janela, percorrer os <code>k</code> elementos → <b>O(n·k)</b>.</li>
          <li>Heap de máximo com remoção preguiçosa → <b>O(n log n)</b>.</li>
          <li><b>Deque monotônico</b> → <b>O(n)</b>.</li>
        </ul>
        <p>Um <b>deque</b> (<i>double-ended queue</i>) permite inserir e remover nas duas pontas. Vamos guardar nele <b>índices</b> de elementos que ainda podem vir a ser o máximo de alguma janela, com os valores em ordem <b>decrescente</b> da frente para o fundo. A resposta de cada janela é simplesmente o elemento da <b>frente</b>.</p>
        <p>É a pilha monotônica (padrão anterior) com uma porta extra: além de descartar pelo topo, também descartamos pela base quando um elemento envelhece e sai da janela.</p>`,
    },
    {
      title: "Por que funciona? As duas regras de descarte",
      html: `
        <p>Quando o índice <code>i</code> chega, aplicamos duas regras:</p>
        <ol>
          <li><b>Pela frente — saiu da janela.</b> Se o índice da frente é <code>&lt;= i - k</code>, ele não pertence mais à janela atual nem a nenhuma futura. Remova.</li>
          <li><b>Por trás — nunca mais será resposta.</b> Enquanto o valor no fundo for <code>&lt;= nums[i]</code>, remova-o. Motivo: esse elemento é <b>mais antigo</b> (vai sair da janela antes de <code>i</code>) e <b>não é maior</b> que <code>nums[i]</code>. Em toda janela futura que o contém, <code>nums[i]</code> também está presente e é pelo menos tão grande. Ele está dominado.</li>
        </ol>
        <p>Depois das remoções, <code>i</code> entra no fundo. Como só removemos do fundo valores menores ou iguais, o deque continua decrescente — e por isso a frente é o máximo.</p>
        <p><b>Custo amortizado:</b> há um <code>while</code> dentro do <code>for</code>, mas cada índice é inserido <b>uma vez</b> e removido <b>no máximo uma vez</b> (pela frente ou por trás). O total de operações é no máximo <code>2n</code> → <b>O(n)</b>.</p>`,
    },
    { title: "Veja funcionando: máximo da janela deslizante", demo: "slidingmax" },
    {
      title: "Template: máximo de cada janela",
      html: `<p>Para o <b>mínimo</b>, inverta a comparação do descarte por trás (<code>&gt;=</code>) e o deque fica crescente. Guarde sempre <b>índices</b>: é com eles que você sabe se a frente saiu da janela.</p>`,
      code: `function maximoDaJanela(nums, k) {
  const dq = [];   // índices; nums[dq[...]] decrescente da frente ao fundo
  let head = 0;    // a frente do deque é dq[head]
  const res = [];
  for (let i = 0; i < nums.length; i++) {
    // 1) frente: saiu da janela [i-k+1, i]
    if (head < dq.length && dq[head] <= i - k) head++;
    // 2) fundo: dominados por nums[i]
    while (dq.length > head && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();
    dq.push(i);
    // 3) a janela está completa a partir de i = k-1
    if (i >= k - 1) res.push(nums[dq[head]]);
  }
  return res;
}`,
    },
    {
      title: "Deque eficiente em JavaScript",
      html: `
        <p>JS não tem um deque nativo. O atalho <code>arr.shift()</code> remove da frente, mas <b>custa O(n)</b> (reindexa todo o array) e destrói a garantia de O(n) total.</p>
        <p>Duas saídas:</p>
        <ul>
          <li><b>Array + ponteiro <code>head</code></b> (o template acima): remover da frente é só <code>head++</code>; o fundo usa <code>push</code>/<code>pop</code> normais. O deque "vivo" é <code>dq[head..dq.length-1]</code> e está vazio quando <code>head === dq.length</code>. Gasta O(n) de memória no pior caso, o que é aceitável nesses problemas.</li>
          <li><b>Buffer circular</b> de capacidade fixa: índices andam módulo a capacidade. Inserir e remover nas duas pontas é O(1) e a memória é reaproveitada. É o que o problema "Deque Circular" pede para implementar.</li>
        </ul>`,
      code: `class Deque {                     // buffer circular de capacidade fixa
  constructor(cap) {
    this.buf = new Array(cap);
    this.cap = cap;
    this.head = 0;                 // posição da frente
    this.size = 0;
  }
  pushBack(x)  { this.buf[(this.head + this.size) % this.cap] = x; this.size++; }
  pushFront(x) { this.head = (this.head - 1 + this.cap) % this.cap; this.buf[this.head] = x; this.size++; }
  popFront()   { const x = this.buf[this.head]; this.head = (this.head + 1) % this.cap; this.size--; return x; }
  popBack()    { this.size--; return this.buf[(this.head + this.size) % this.cap]; }
  front()      { return this.buf[this.head]; }
  back()       { return this.buf[(this.head + this.size - 1) % this.cap]; }
}`,
    },
    {
      title: "Variações",
      html: `
        <ul>
          <li><b>Dois deques (máximo e mínimo)</b>: para "max − min da janela &lt;= limite", mantenha um deque decrescente e outro crescente. Se a diferença entre as frentes estourar, avance <code>L</code> e descarte frentes com índice <code>&lt; L</code>. É uma janela variável (padrão Sliding Window) com o deque respondendo max/min em O(1).</li>
          <li><b>DP com janela</b>: em <code>dp[i] = nums[i] + max(dp[i-k..i-1])</code>, o deque guarda índices de <code>dp</code> em ordem decrescente. Isso derruba uma DP O(n·k) para O(n).</li>
          <li><b>Prefixos monotônicos</b>: para "menor subarray com soma &gt;= K" com números negativos, a janela de dois ponteiros não funciona (a soma não é monotônica). Guardar prefixos <b>crescentes</b> num deque resolve: a frente é consumida quando já forma uma resposta, o fundo é descartado quando aparece um prefixo menor ou igual mais recente.</li>
        </ul>`,
    },
    { title: "Veja funcionando: DP com deque (Jump Game VI)", demo: "jumpdp" },
    {
      title: "Armadilhas comuns",
      html: `
        <ul>
          <li>Usar <code>shift()</code> num loop: parece O(n), vira O(n²) em entradas grandes.</li>
          <li>Guardar <b>valores</b> em vez de <b>índices</b>: sem o índice não dá para saber se a frente já saiu da janela.</li>
          <li>Errar a fronteira da janela: com tamanho <code>k</code> e posição atual <code>i</code>, a janela é <code>[i-k+1, i]</code>; descarte a frente se <code>dq[head] &lt;= i - k</code>. Em DPs do tipo "até k passos atrás", o intervalo válido é <code>[i-k, i-1]</code>.</li>
          <li>Ordem das operações: na DP, <b>leia</b> a frente para calcular <code>dp[i]</code> <i>antes</i> de inserir <code>i</code>; no máximo da janela, insira <i>antes</i> de ler.</li>
          <li><code>&lt;</code> vs <code>&lt;=</code> no descarte por trás: os dois dão a resposta certa quando você remove a frente por índice; <code>&lt;=</code> mantém o deque menor.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) tempo (cada índice entra e sai uma vez), O(k) ou O(n) de espaço para o deque.</p>`,
    },
  ],
  demos: [
    {
      id: "slidingmax",
      title: "Máximo de cada janela: [1,3,-1,-3,5,3,6,7], k = 3",
      frames: function () {
        const a = [1, 3, -1, -3, 5, 3, 6, 7];
        const k = 3;
        const F = [];
        const dq = [];
        let head = 0;
        const res = [];
        const chips = () => dq.slice(head).map((j) => `${a[j]} (idx ${j})`);
        const aux = () => [
          { label: "Deque (frente à esquerda)", items: chips() },
          { label: "Máximos", items: res.slice() },
        ];
        const win = (i) => [Math.max(0, i - k + 1), i];
        F.push({ kind: "array", array: a.slice(), aux: aux(), vars: { k }, note: "O deque guarda índices de candidatos a máximo, com valores decrescentes da frente para o fundo. A frente é sempre o máximo da janela." });
        for (let i = 0; i < a.length; i++) {
          if (head < dq.length && dq[head] <= i - k) {
            const out = dq[head];
            head++;
            F.push({ kind: "array", array: a.slice(), window: win(i), pointers: { i, saiu: out }, highlight: [out], aux: aux(), vars: { k }, note: `O índice ${out} está fora da janela [${i - k + 1}, ${i}] → remove pela frente.` });
          }
          while (dq.length > head && a[dq[dq.length - 1]] <= a[i]) {
            const j = dq.pop();
            F.push({ kind: "array", array: a.slice(), window: win(i), pointers: { i }, highlight: [i, j], aux: aux(), vars: { k }, note: `${a[j]} (idx ${j}) <= ${a[i]} e é mais antigo: nunca mais será o máximo → remove pelo fundo.` });
          }
          dq.push(i);
          if (i >= k - 1) {
            res.push(a[dq[head]]);
            F.push({ kind: "array", array: a.slice(), window: win(i), pointers: { i, frente: dq[head] }, highlight: [dq[head]], aux: aux(), vars: { k }, note: `Insere idx ${i} no fundo. Janela [${i - k + 1}, ${i}] completa: máximo = frente = <b>${a[dq[head]]}</b>.` });
          } else {
            F.push({ kind: "array", array: a.slice(), window: win(i), pointers: { i }, highlight: [i], aux: aux(), vars: { k }, note: `Insere idx ${i} (${a[i]}) no fundo. A janela ainda não tem ${k} elementos.` });
          }
        }
        F.push({ kind: "array", array: a.slice(), aux: aux(), vars: { k }, note: `Resultado: [${res.join(", ")}]. Cada índice entrou uma vez e saiu no máximo uma vez: O(n) no total.` });
        return F;
      },
    },
    {
      id: "jumpdp",
      title: "Jump Game VI: nums = [1,-1,-2,4,-7,3], k = 2",
      frames: function () {
        const a = [1, -1, -2, 4, -7, 3];
        const k = 2;
        const n = a.length;
        const dp = new Array(n).fill(null);
        const F = [];
        const dq = [];
        let head = 0;
        const aux = () => [
          { label: "dp", items: dp.map((v) => (v === null ? "·" : v)) },
          { label: "Deque (índices, dp decrescente)", items: dq.slice(head).map((j) => `dp[${j}]=${dp[j]}`) },
        ];
        dp[0] = a[0];
        dq.push(0);
        F.push({ kind: "array", array: a.slice(), pointers: { i: 0 }, done: [0], aux: aux(), vars: { k }, note: "dp[i] = melhor pontuação ao pisar em i = nums[i] + max(dp[i-k..i-1]). dp[0] = nums[0] = 1." });
        for (let i = 1; i < n; i++) {
          if (dq[head] < i - k) {
            const out = dq[head];
            head++;
            F.push({ kind: "array", array: a.slice(), window: [Math.max(0, i - k), i - 1], pointers: { i }, highlight: [out], done: [...Array(i).keys()], aux: aux(), vars: { k }, note: `Índice ${out} está a mais de ${k} passos de ${i} → sai pela frente.` });
          }
          const best = dq[head];
          dp[i] = a[i] + dp[best];
          F.push({ kind: "array", array: a.slice(), window: [Math.max(0, i - k), i - 1], pointers: { i, frente: best }, highlight: [i, best], done: [...Array(i).keys()], aux: aux(), vars: { k }, note: `Melhor origem = frente do deque (idx ${best}). dp[${i}] = ${a[i]} + ${dp[best]} = <b>${dp[i]}</b>.` });
          while (dq.length > head && dp[dq[dq.length - 1]] <= dp[i]) {
            const j = dq.pop();
            F.push({ kind: "array", array: a.slice(), pointers: { i }, highlight: [i, j], done: [...Array(i).keys()], aux: aux(), vars: { k }, note: `dp[${j}] = ${dp[j]} <= dp[${i}] = ${dp[i]}: o índice ${j} nunca mais será a melhor origem → remove pelo fundo.` });
          }
          dq.push(i);
          F.push({ kind: "array", array: a.slice(), pointers: { i }, done: [...Array(i + 1).keys()], aux: aux(), vars: { k }, note: `Insere idx ${i} no fundo do deque.` });
        }
        F.push({ kind: "array", array: a.slice(), done: [...Array(n).keys()], aux: aux(), vars: { k }, note: `Resposta: dp[${n - 1}] = <b>${dp[n - 1]}</b> (caminho 1 → -1 → 4 → 3). Sem o deque, cada dp[i] olharia k estados: O(n·k).` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "number-of-recent-calls",
      title: "Número de Chamadas Recentes",
      difficulty: "Fácil",
      leetcode: 933,
      type: "design",
      className: "RecentCounter",
      description: `<p>Implemente a classe <code>RecentCounter</code>, que conta requisições recentes:</p>
<ul>
  <li><code>constructor()</code> inicia o contador sem requisições.</li>
  <li><code>ping(t)</code> registra uma nova requisição no instante <code>t</code> (em milissegundos) e retorna quantas requisições ocorreram no intervalo <b>fechado</b> <code>[t - 3000, t]</code>, incluindo a nova.</li>
</ul>
<p>É garantido que cada chamada de <code>ping</code> usa um <code>t</code> estritamente maior que o da chamada anterior.</p>`,
      examples: [
        {
          input: "RecentCounter()\nping(1)\nping(100)\nping(3001)\nping(3002)",
          output: "[null,1,2,3,3]",
          explanation: "Em ping(3002) o intervalo é [2, 3002]: o ping de t = 1 ficou de fora.",
        },
      ],
      starter: `class RecentCounter {
  constructor() {
    
  }

  ping(t) {
    
  }
}`,
      tests: [
        { ops: ["RecentCounter", "ping", "ping", "ping", "ping"], args: [[], [1], [100], [3001], [3002]], expected: [null, 1, 2, 3, 3] },
        { ops: ["RecentCounter", "ping"], args: [[], [1000]], expected: [null, 1] },
        { ops: ["RecentCounter", "ping", "ping"], args: [[], [1], [3002]], expected: [null, 1, 1] },
        { ops: ["RecentCounter", "ping", "ping"], args: [[], [5], [3005]], expected: [null, 1, 2] },
        { ops: ["RecentCounter", "ping", "ping", "ping", "ping"], args: [[], [1], [2], [3], [10000]], expected: [null, 1, 2, 3, 1] },
        { ops: ["RecentCounter", "ping", "ping", "ping", "ping", "ping"], args: [[], [100], [2000], [3100], [3101], [5101]], expected: [null, 1, 2, 3, 3, 3] },
      ],
      hints: [
        "Os tempos chegam em ordem crescente: os pings antigos sempre saem pelo começo e os novos entram pelo fim. Isso é uma fila.",
        "A cada ping, insira t no fim e remova da frente tudo que for menor que t - 3000.",
        "Evite shift(): use um array com um ponteiro head; o tamanho da fila é length - head.",
      ],
      solution: `class RecentCounter {
  constructor() {
    this.q = [];
    this.head = 0;
  }

  ping(t) {
    this.q.push(t);
    while (this.q[this.head] < t - 3000) this.head++;
    return this.q.length - this.head;
  }
}`,
      explanation: `<p>É a forma mais simples do padrão: uma fila em que só existe a regra de descarte <b>pela frente</b> (o elemento envelheceu e saiu da janela de 3000 ms). Como os tempos são crescentes, quem sai é sempre o mais antigo. Cada ping entra e sai uma vez, então o custo amortizado por chamada é O(1).</p>`,
      complexity: "Tempo O(1) amortizado por ping · Espaço O(janela)",
    },
    {
      id: "design-circular-deque",
      title: "Deque Circular",
      difficulty: "Médio",
      leetcode: 641,
      type: "design",
      className: "MyCircularDeque",
      description: `<p>Implemente um deque circular de capacidade fixa:</p>
<ul>
  <li><code>constructor(k)</code>: capacidade máxima <code>k</code>.</li>
  <li><code>insertFront(value)</code> / <code>insertLast(value)</code>: insere na frente / no fim. Retorna <code>true</code> se conseguiu, <code>false</code> se está cheio.</li>
  <li><code>deleteFront()</code> / <code>deleteLast()</code>: remove da frente / do fim. Retorna <code>true</code> se conseguiu, <code>false</code> se está vazio.</li>
  <li><code>getFront()</code> / <code>getRear()</code>: retorna o elemento da frente / do fim, ou <code>-1</code> se vazio.</li>
  <li><code>isEmpty()</code> / <code>isFull()</code>.</li>
</ul>
<p>Todas as operações devem ser O(1). Não use <code>shift</code>/<code>unshift</code>.</p>`,
      examples: [
        {
          input: "MyCircularDeque(3)\ninsertLast(1)\ninsertLast(2)\ninsertFront(3)\ninsertFront(4)\ngetRear()\nisFull()\ndeleteLast()\ninsertFront(4)\ngetFront()",
          output: "[null,true,true,true,false,2,true,true,true,4]",
          explanation: "Depois de 3 inserções o deque [3,1,2] está cheio, então insertFront(4) falha.",
        },
      ],
      starter: `class MyCircularDeque {
  constructor(k) {
    
  }

  insertFront(value) {
    
  }

  insertLast(value) {
    
  }

  deleteFront() {
    
  }

  deleteLast() {
    
  }

  getFront() {
    
  }

  getRear() {
    
  }

  isEmpty() {
    
  }

  isFull() {
    
  }
}`,
      tests: [
        {
          ops: ["MyCircularDeque", "insertLast", "insertLast", "insertFront", "insertFront", "getRear", "isFull", "deleteLast", "insertFront", "getFront"],
          args: [[3], [1], [2], [3], [4], [], [], [], [4], []],
          expected: [null, true, true, true, false, 2, true, true, true, 4],
        },
        {
          ops: ["MyCircularDeque", "isEmpty", "insertFront", "isFull", "getFront", "getRear", "insertLast", "deleteFront", "getFront", "isEmpty", "deleteLast"],
          args: [[1], [], [5], [], [], [], [6], [], [], [], []],
          expected: [null, true, true, true, 5, 5, false, true, -1, true, false],
        },
        {
          ops: ["MyCircularDeque", "getRear", "deleteFront", "insertLast", "insertLast", "deleteFront", "insertLast", "getFront", "getRear", "isFull"],
          args: [[2], [], [], [1], [2], [], [3], [], [], []],
          expected: [null, -1, false, true, true, true, true, 2, 3, true],
        },
        {
          ops: ["MyCircularDeque", "insertFront", "insertFront", "insertFront", "getFront", "getRear", "deleteLast", "getRear", "deleteFront", "getFront", "getRear"],
          args: [[3], [1], [2], [3], [], [], [], [], [], [], []],
          expected: [null, true, true, true, 3, 1, true, 2, true, 2, 2],
        },
        {
          ops: ["MyCircularDeque", "insertLast", "insertLast", "deleteLast", "deleteLast", "deleteLast", "insertFront", "getRear", "getFront"],
          args: [[4], [1], [2], [], [], [], [9], [], []],
          expected: [null, true, true, true, true, false, true, 9, 9],
        },
      ],
      hints: [
        "Use um array de tamanho k, um índice head (posição da frente) e um contador size.",
        "O fim fica em (head + size - 1) % k. Inserir no fim escreve em (head + size) % k.",
        "Inserir na frente move head para trás: head = (head - 1 + k) % k. O + k evita índice negativo.",
      ],
      solution: `class MyCircularDeque {
  constructor(k) {
    this.buf = new Array(k);
    this.cap = k;
    this.head = 0;
    this.size = 0;
  }

  insertFront(value) {
    if (this.isFull()) return false;
    this.head = (this.head - 1 + this.cap) % this.cap;
    this.buf[this.head] = value;
    this.size++;
    return true;
  }

  insertLast(value) {
    if (this.isFull()) return false;
    this.buf[(this.head + this.size) % this.cap] = value;
    this.size++;
    return true;
  }

  deleteFront() {
    if (this.isEmpty()) return false;
    this.head = (this.head + 1) % this.cap;
    this.size--;
    return true;
  }

  deleteLast() {
    if (this.isEmpty()) return false;
    this.size--;
    return true;
  }

  getFront() {
    return this.isEmpty() ? -1 : this.buf[this.head];
  }

  getRear() {
    return this.isEmpty() ? -1 : this.buf[(this.head + this.size - 1) % this.cap];
  }

  isEmpty() {
    return this.size === 0;
  }

  isFull() {
    return this.size === this.cap;
  }
}`,
      explanation: `<p>É o <b>buffer circular</b> da aula: a frente é <code>head</code> e o fim é deduzido de <code>head + size</code>, tudo módulo a capacidade. Guardar <code>size</code> separadamente elimina a ambiguidade clássica entre "vazio" e "cheio" quando só se usam dois ponteiros. Esse é o deque que você usaria nos outros problemas do padrão quando quer memória limitada a <code>k</code>.</p>`,
      complexity: "Tempo O(1) por operação · Espaço O(k)",
    },
    {
      id: "longest-subarray-abs-diff-limit",
      title: "Maior Subarray com Diferença Absoluta até o Limite",
      difficulty: "Médio",
      leetcode: 1438,
      fn: "longestSubarray",
      params: ["nums", "limit"],
      description: `<p>Dado um array de inteiros <code>nums</code> e um inteiro <code>limit</code>, retorne o tamanho do <b>maior subarray contíguo não vazio</b> em que a diferença absoluta entre quaisquer dois elementos é menor ou igual a <code>limit</code>.</p>
<p>Em outras palavras: <code>max(subarray) - min(subarray) &lt;= limit</code>.</p>`,
      examples: [
        { input: "nums = [8,2,4,7], limit = 4", output: "2", explanation: "[2,4] e [4,7] têm diferença máxima <= 4. Nenhum subarray de tamanho 3 serve." },
        { input: "nums = [10,1,2,4,7,2], limit = 5", output: "4", explanation: "[2,4,7,2]: max 7, min 2, diferença 5." },
      ],
      starter: `function longestSubarray(nums, limit) {
  
}`,
      tests: [
        { args: [[8, 2, 4, 7], 4], expected: 2 },
        { args: [[10, 1, 2, 4, 7, 2], 5], expected: 4 },
        { args: [[4, 2, 2, 2, 4, 4, 2, 2], 0], expected: 3 },
        { args: [[1], 0], expected: 1 },
        { args: [[1, 5, 6, 7, 8, 10, 6, 5, 6], 4], expected: 5 },
        { args: [[3, 3, 3, 3], 0], expected: 4 },
        { args: [[1, 100, 1, 100], 10], expected: 1 },
      ],
      hints: [
        "É uma janela variável: expanda R; quando a janela ficar inválida (max - min > limit), avance L.",
        "O problema é saber max e min da janela rápido. Mantenha DOIS deques de índices: um decrescente (frente = máximo) e um crescente (frente = mínimo).",
        "Ao avançar L, descarte das frentes os índices menores que L.",
      ],
      solution: `function longestSubarray(nums, limit) {
  const maxD = [], minD = [];
  let hMax = 0, hMin = 0, L = 0, best = 0;
  for (let R = 0; R < nums.length; R++) {
    while (maxD.length > hMax && nums[maxD[maxD.length - 1]] <= nums[R]) maxD.pop();
    maxD.push(R);
    while (minD.length > hMin && nums[minD[minD.length - 1]] >= nums[R]) minD.pop();
    minD.push(R);
    while (nums[maxD[hMax]] - nums[minD[hMin]] > limit) {
      L++;
      if (maxD[hMax] < L) hMax++;
      if (minD[hMin] < L) hMin++;
    }
    best = Math.max(best, R - L + 1);
  }
  return best;
}`,
      explanation: `<p>Combinação de <b>janela deslizante variável</b> com <b>dois deques monotônicos</b>. O deque decrescente responde "qual o máximo da janela?" e o crescente "qual o mínimo?", ambos em O(1) pela frente. Quando a janela fica inválida, <code>L</code> anda e qualquer frente com índice <code>&lt; L</code> é descartada (regra "saiu da janela"). Cada índice entra e sai de cada deque uma vez.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "jump-game-vi",
      title: "Jump Game VI",
      difficulty: "Médio",
      leetcode: 1696,
      fn: "maxResult",
      params: ["nums", "k"],
      description: `<p>Você começa no índice <code>0</code> de <code>nums</code>. Em cada movimento pode pular <b>no máximo <code>k</code> posições</b> para a frente: do índice <code>i</code> para qualquer índice em <code>[i + 1, min(n - 1, i + k)]</code>.</p>
<p>Sua pontuação é a soma de <code>nums[j]</code> de todos os índices <code>j</code> em que você pisou (incluindo o primeiro e o último). Retorne a <b>maior pontuação</b> possível para chegar ao índice <code>n - 1</code>.</p>`,
      examples: [
        { input: "nums = [1,-1,-2,4,-7,3], k = 2", output: "7", explanation: "Caminho 1 → -1 → 4 → 3: soma 7." },
        { input: "nums = [10,-5,-2,4,0,3], k = 3", output: "17", explanation: "Caminho 10 → 4 → 3." },
      ],
      starter: `function maxResult(nums, k) {
  
}`,
      tests: [
        { args: [[1, -1, -2, 4, -7, 3], 2], expected: 7 },
        { args: [[10, -5, -2, 4, 0, 3], 3], expected: 17 },
        { args: [[1, -5, -20, 4, -1, 3, -6, -3], 2], expected: 0 },
        { args: [[5], 1], expected: 5 },
        { args: [[-1, -2, -3], 1], expected: -6 },
        { args: [[2, -10, -10, -10, 5], 4], expected: 7 },
        { args: [[0, -1, -1, -1, 0], 2], expected: -1 },
      ],
      hints: [
        "DP: dp[i] = nums[i] + max(dp[j]) para j em [i - k, i - 1]. Feito ingenuamente, isso é O(n·k).",
        "O max dos últimos k valores de dp é um 'máximo de janela deslizante' sobre o array dp.",
        "Mantenha um deque de índices com dp decrescente. Para cada i: descarte frentes < i - k, calcule dp[i] com a frente, descarte do fundo quem tem dp <= dp[i] e insira i.",
      ],
      solution: `function maxResult(nums, k) {
  const n = nums.length;
  const dp = new Array(n);
  dp[0] = nums[0];
  const dq = [0];
  let head = 0;
  for (let i = 1; i < n; i++) {
    if (dq[head] < i - k) head++;
    dp[i] = nums[i] + dp[dq[head]];
    while (dq.length > head && dp[dq[dq.length - 1]] <= dp[i]) dq.pop();
    dq.push(i);
  }
  return dp[n - 1];
}`,
      explanation: `<p>O deque transforma a transição da DP em O(1): a frente é sempre o índice com maior <code>dp</code> entre os últimos <code>k</code>. Um <code>dp[j]</code> menor ou igual a <code>dp[i]</code> com <code>j &lt; i</code> nunca mais será a melhor origem, pois <code>i</code> é mais recente (fica válido por mais tempo) e não é pior. Basta um <code>if</code> na frente porque a janela avança exatamente uma posição por iteração.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "sliding-window-maximum",
      title: "Máximo da Janela Deslizante",
      difficulty: "Difícil",
      leetcode: 239,
      fn: "maxSlidingWindow",
      params: ["nums", "k"],
      description: `<p>Dado um array <code>nums</code> e uma janela de tamanho <code>k</code> que desliza da esquerda para a direita, uma posição por vez, retorne um array com o <b>máximo</b> de cada janela.</p>
<p>O resultado tem <code>n - k + 1</code> elementos.</p>`,
      examples: [
        { input: "nums = [1,3,-1,-3,5,3,6,7], k = 3", output: "[3,3,5,5,6,7]" },
        { input: "nums = [1], k = 1", output: "[1]" },
      ],
      starter: `function maxSlidingWindow(nums, k) {
  
}`,
      tests: [
        { args: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expected: [3, 3, 5, 5, 6, 7] },
        { args: [[1], 1], expected: [1] },
        { args: [[1, -1], 1], expected: [1, -1] },
        { args: [[9, 11], 2], expected: [11] },
        { args: [[7, 2, 4], 2], expected: [7, 4] },
        { args: [[1, 3, 1, 2, 0, 5], 3], expected: [3, 3, 2, 5] },
        { args: [[5, 4, 3, 2, 1], 2], expected: [5, 4, 3, 2] },
      ],
      hints: [
        "Uma heap resolve em O(n log n). Para O(n), pense em quais elementos podem AINDA ser o máximo de alguma janela futura.",
        "Se nums[j] <= nums[i] e j < i, j nunca mais será o máximo. Guarde índices num deque com valores decrescentes.",
        "A cada i: remova a frente se saiu da janela (<= i - k), remova do fundo os dominados, insira i e, se i >= k - 1, a resposta é nums[frente].",
      ],
      solution: `function maxSlidingWindow(nums, k) {
  const dq = [];
  let head = 0;
  const res = [];
  for (let i = 0; i < nums.length; i++) {
    if (head < dq.length && dq[head] <= i - k) head++;
    while (dq.length > head && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();
    dq.push(i);
    if (i >= k - 1) res.push(nums[dq[head]]);
  }
  return res;
}`,
      explanation: `<p>O problema-modelo do padrão, resolvido exatamente com o template. As duas regras de descarte mantêm o invariante "deque decrescente, só com índices da janela", então a frente é o máximo. O <code>head</code> substitui o <code>shift()</code>, preservando O(1) por remoção.</p>`,
      complexity: "Tempo O(n) · Espaço O(n) (O(k) com buffer circular)",
    },
    {
      id: "shortest-subarray-sum-at-least-k",
      title: "Menor Subarray com Soma no Mínimo K",
      difficulty: "Difícil",
      leetcode: 862,
      fn: "shortestSubarray",
      params: ["nums", "k"],
      description: `<p>Dado um array de inteiros <code>nums</code> (que pode conter <b>negativos</b>) e um inteiro <code>k</code>, retorne o tamanho do <b>menor subarray contíguo não vazio</b> com soma <code>&gt;= k</code>. Se não existir, retorne <code>-1</code>.</p>`,
      examples: [
        { input: "nums = [2,-1,2], k = 3", output: "3" },
        { input: "nums = [1,2], k = 4", output: "-1" },
      ],
      starter: `function shortestSubarray(nums, k) {
  
}`,
      tests: [
        { args: [[1], 1], expected: 1 },
        { args: [[1, 2], 4], expected: -1 },
        { args: [[2, -1, 2], 3], expected: 3 },
        { args: [[84, -37, 32, 40, 95], 167], expected: 3 },
        { args: [[17, 85, 93, -45, -21], 150], expected: 2 },
        { args: [[-28, 81, -20, 28, -29], 89], expected: 3 },
        { args: [[1, 1, 1, 10], 10], expected: 1 },
      ],
      hints: [
        "Com negativos, a janela de dois ponteiros falha: expandir pode diminuir a soma. Use somas de prefixo: soma(j..i-1) = P[i] - P[j].",
        "Para cada i, queremos o maior j < i com P[j] <= P[i] - k. Se P[j2] <= P[j1] com j1 < j2, j1 nunca é melhor que j2 (mais distante e prefixo maior) → descarte pelo fundo: deque de prefixos crescentes.",
        "Pela frente: enquanto P[i] - P[frente] >= k, registre i - frente e remova a frente (qualquer i futuro daria um subarray mais longo com ela).",
      ],
      solution: `function shortestSubarray(nums, k) {
  const n = nums.length;
  const P = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) P[i + 1] = P[i] + nums[i];
  const dq = [];
  let head = 0, best = Infinity;
  for (let i = 0; i <= n; i++) {
    while (head < dq.length && P[i] - P[dq[head]] >= k) {
      best = Math.min(best, i - dq[head]);
      head++;
    }
    while (dq.length > head && P[dq[dq.length - 1]] >= P[i]) dq.pop();
    dq.push(i);
  }
  return best === Infinity ? -1 : best;
}`,
      explanation: `<p>Aqui o deque guarda índices de <b>somas de prefixo</b> em ordem <b>crescente</b>. As duas regras ganham significado novo:</p>
<ul>
  <li><b>Fundo</b>: um prefixo mais antigo e maior ou igual ao atual nunca será o melhor início — o atual dá subarrays mais curtos e com soma maior.</li>
  <li><b>Frente</b>: quando <code>P[i] - P[frente] &gt;= k</code>, essa frente já achou seu subarray mais curto possível (qualquer fim posterior seria mais longo), então sai.</li>
</ul>
<p>Cada índice entra e sai uma vez: O(n), contra O(n log n) com heap ou O(n²) na força bruta.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "constrained-subsequence-sum",
      title: "Soma de Subsequência com Restrição",
      difficulty: "Difícil",
      leetcode: 1425,
      fn: "constrainedSubsetSum",
      params: ["nums", "k"],
      description: `<p>Dado um array <code>nums</code> e um inteiro <code>k</code>, retorne a <b>maior soma</b> de uma subsequência <b>não vazia</b> tal que, para quaisquer dois elementos consecutivos escolhidos, <code>nums[i]</code> e <code>nums[j]</code> com <code>i &lt; j</code>, vale <code>j - i &lt;= k</code>.</p>`,
      examples: [
        { input: "nums = [10,2,-10,5,20], k = 2", output: "37", explanation: "Subsequência [10, 2, 5, 20]." },
        { input: "nums = [-1,-2,-3], k = 1", output: "-1", explanation: "A subsequência não pode ser vazia: o melhor é [-1]." },
      ],
      starter: `function constrainedSubsetSum(nums, k) {
  
}`,
      tests: [
        { args: [[10, 2, -10, 5, 20], 2], expected: 37 },
        { args: [[-1, -2, -3], 1], expected: -1 },
        { args: [[10, -2, -10, -5, 20], 2], expected: 23 },
        { args: [[5], 1], expected: 5 },
        { args: [[-5, -1, -3], 3], expected: -1 },
        { args: [[3, -10, -10, 4], 2], expected: 4 },
        { args: [[3, -10, -10, 4], 3], expected: 7 },
      ],
      hints: [
        "dp[i] = maior soma de uma subsequência válida que TERMINA em i = nums[i] + max(0, max(dp[i-k..i-1])). O max(0, …) permite começar do zero em i.",
        "A resposta é o maior dp[i]. O gargalo é o max dos últimos k valores de dp.",
        "Mesmo deque do Jump Game VI: índices com dp decrescente; descarte frentes < i - k antes de calcular dp[i].",
      ],
      solution: `function constrainedSubsetSum(nums, k) {
  const n = nums.length;
  const dp = new Array(n);
  const dq = [];
  let head = 0, best = -Infinity;
  for (let i = 0; i < n; i++) {
    if (head < dq.length && dq[head] < i - k) head++;
    const prev = head < dq.length ? Math.max(0, dp[dq[head]]) : 0;
    dp[i] = nums[i] + prev;
    best = Math.max(best, dp[i]);
    while (dq.length > head && dp[dq[dq.length - 1]] <= dp[i]) dq.pop();
    dq.push(i);
  }
  return best;
}`,
      explanation: `<p>Variação do Jump Game VI com duas diferenças: a subsequência pode <b>começar</b> em qualquer ponto (por isso o <code>max(0, …)</code>, que descarta prefixos negativos) e pode <b>terminar</b> em qualquer ponto (por isso a resposta é o máximo de todo o <code>dp</code>). A transição "melhor entre os últimos k" é, de novo, o máximo de uma janela deslizante sobre <code>dp</code>, respondido pela frente do deque.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
  ],
});
