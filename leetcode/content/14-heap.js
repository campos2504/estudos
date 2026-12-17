window.LC_PATTERNS = window.LC_PATTERNS || [];
(function () {
  // Implementação de MinHeap reaproveitada no template e nas soluções.
  const MINHEAP = `class MinHeap {
  // compare(a, b) < 0 significa "a sai antes de b". Padrão: menor número primeiro.
  constructor(compare = (a, b) => a - b) {
    this.data = [];
    this.compare = compare;
  }
  size() { return this.data.length; }
  peek() { return this.data[0]; }
  push(val) {
    this.data.push(val);              // entra no fim...
    this.siftUp(this.data.length - 1); // ...e sobe até o lugar certo
  }
  pop() {
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0) {
      this.data[0] = last;            // o último vai para o topo...
      this.siftDown(0);               // ...e desce até o lugar certo
    }
    return top;
  }
  siftUp(i) {
    const d = this.data;
    while (i > 0) {
      const p = (i - 1) >> 1;         // índice do pai
      if (this.compare(d[i], d[p]) >= 0) break;
      [d[i], d[p]] = [d[p], d[i]];
      i = p;
    }
  }
  siftDown(i) {
    const d = this.data, n = d.length;
    while (true) {
      let menor = i;
      const l = 2 * i + 1, r = 2 * i + 2; // filhos
      if (l < n && this.compare(d[l], d[menor]) < 0) menor = l;
      if (r < n && this.compare(d[r], d[menor]) < 0) menor = r;
      if (menor === i) break;
      [d[i], d[menor]] = [d[menor], d[i]];
      i = menor;
    }
  }
}`;

  window.LC_PATTERNS.push({
    id: "heap",
    order: 14,
    title: "Heap / Top K",
    level: "Intermediário",
    icon: "⛰️",
    summary: "Uma fila de prioridade que entrega o menor (ou maior) elemento em O(1) e insere/remove em O(log n). Ideal para \"os K maiores\", \"o K-ésimo\" e para mesclar fluxos ordenados.",
    signals: [
      "\"K maiores\", \"K menores\", \"K mais frequentes\", \"K mais próximos\"",
      "\"K-ésimo maior/menor\" elemento",
      "Dados chegando em fluxo (stream) e você precisa do mínimo/máximo/mediana a cada momento",
      "Mesclar K listas/fluxos já ordenados",
      "Sempre pegar \"o melhor disponível agora\" repetidas vezes (simulações, agendamento)",
    ],
    lesson: [
      {
        title: "A ideia",
        video: "videos/14-heap.mp4",
        html: `
        <p>Muitos problemas pedem, repetidamente, <b>"o menor elemento disponível agora"</b> — enquanto novos elementos continuam chegando.</p>
        <ul>
          <li>Um array comum: achar o mínimo custa <b>O(n)</b> a cada vez.</li>
          <li>Um array ordenado: o mínimo é O(1), mas inserir mantendo a ordem custa <b>O(n)</b>.</li>
          <li>Um <b>heap</b> (fila de prioridade): ver o mínimo é <b>O(1)</b>, inserir e remover são <b>O(log n)</b>.</li>
        </ul>
        <p>O heap não mantém tudo ordenado — só garante que <b>o topo é o menor</b>. Essa "ordem preguiçosa" é exatamente o que o deixa rápido.</p>
        <p> <b>JavaScript não tem heap nativo</b> (diferente de <code>heapq</code> no Python ou <code>PriorityQueue</code> no Java). Você precisa saber escrever um — e isso é ótimo, porque entender o heap por dentro ajuda muito nas entrevistas.</p>`,
      },
      {
        title: "Como o heap funciona por dentro",
        html: `
        <p>Um <b>min-heap</b> é uma árvore binária <b>completa</b> (preenchida nível a nível, da esquerda para a direita) onde <b>todo pai ≤ seus filhos</b>. Por isso a raiz é sempre o mínimo.</p>
        <p>Como a árvore é completa, guardamos ela num <b>array simples</b>, sem ponteiros:</p>
        <ul>
          <li>filhos de <code>i</code>: <code>2i + 1</code> e <code>2i + 2</code></li>
          <li>pai de <code>i</code>: <code>(i - 1) &gt;&gt; 1</code> (divisão inteira por 2)</li>
        </ul>
        <p>Duas operações mantêm a propriedade:</p>
        <ul>
          <li><b>push → siftUp</b>: coloca o novo valor no fim do array e vai trocando com o pai enquanto ele for menor que o pai.</li>
          <li><b>pop → siftDown</b>: tira a raiz, coloca o <i>último</i> elemento no lugar dela e vai trocando com o <b>menor filho</b> enquanto for maior que ele.</li>
        </ul>
        <p>A altura da árvore é <b>log n</b>, então cada sift faz no máximo log n trocas.</p>`,
      },
      { title: "Veja funcionando: push e pop", demo: "heap-ops" },
      {
        title: "Template: classe MinHeap",
        html: `<p>Decore esta classe — ela resolve todos os problemas deste padrão. O parâmetro <code>compare</code> permite reaproveitá-la como <b>max-heap</b> (<code>(a, b) =&gt; b - a</code>) ou para guardar <b>tuplas</b> (<code>(a, b) =&gt; a[0] - b[0]</code>).</p>`,
        code: MINHEAP,
      },
      {
        title: "O truque do Top K: heap de tamanho K",
        html: `
        <p>Para achar os <b>K maiores</b> de n números, ordenar resolve: <code>sort</code> e pegue os K últimos — mas custa <b>O(n log n)</b>.</p>
        <p>O truque: mantenha um <b>min-heap com no máximo K elementos</b>. Para cada número, faça <code>push</code>; se o heap passar de K, faça <code>pop</code> (descarta o menor).</p>
        <p>Por que funciona? O heap sempre guarda os K maiores vistos até agora, e o <b>topo é o menor deles</b> — ou seja, o <b>K-ésimo maior</b>. Quem é menor que o topo nunca vai entrar no Top K.</p>
        <p>Custo: <b>O(n log k)</b> tempo e <b>O(k)</b> memória. Quando k é pequeno e n é enorme (ou infinito, num stream!), a diferença é grande.</p>
        <p> Contraintuitivo, mas importante: <b>K maiores → min-heap</b>; <b>K menores → max-heap</b>. O topo é quem será expulso.</p>`,
      },
      { title: "Veja funcionando: K-ésimo maior", demo: "topk" },
      {
        title: "Template: Top K",
        html: `<p>Troque a chave de comparação conforme o problema (frequência, distância, etc.).</p>`,
        code: `function topK(nums, k) {
  const heap = new MinHeap();      // min-heap: o topo é o "pior" do Top K
  for (const x of nums) {
    heap.push(x);
    if (heap.size() > k) heap.pop(); // expulsa o menor
  }
  // heap.peek() é o K-ésimo maior; heap.data contém os K maiores
  return heap.data;
}`,
      },
      {
        title: "Variações, armadilhas e complexidade",
        html: `
        <ul>
          <li><b>Max-heap</b>: passe <code>(a, b) =&gt; b - a</code> ou insira os números negativos (<code>-x</code>).</li>
          <li><b>Tuplas</b>: guarde <code>[prioridade, valor]</code> e compare por <code>a[0] - b[0]</code> (ex.: <code>[frequência, número]</code>, <code>[distância, ponto]</code>).</li>
          <li><b>Dois heaps</b>: um max-heap com a metade menor e um min-heap com a metade maior → mediana em O(1).</li>
          <li><b>K ponteiros</b>: para mesclar K listas ordenadas, o heap guarda o "próximo candidato" de cada lista.</li>
        </ul>
        <p><b>Armadilhas:</b></p>
        <ul>
          <li>Usar max-heap para "K maiores" (fica O(n log n) e guarda tudo).</li>
          <li>Esquecer o caso de heap vazio no <code>pop</code>/<code>peek</code>.</li>
          <li>No <code>siftDown</code>, trocar com qualquer filho: tem que ser com o <b>menor</b> deles.</li>
          <li>Achar que <code>heap.data</code> está ordenado — não está! Só o topo é garantido.</li>
        </ul>
        <p><b>Complexidade:</b> peek O(1) · push/pop O(log n) · Top K O(n log k) tempo, O(k) espaço.</p>`,
      },
    ],
    demos: [
      {
        id: "heap-ops",
        title: "Inserindo 5, 3, 8, 1, 4, 2 num min-heap e depois pop()",
        frames: function () {
          const h = [];
          const F = [];
          const vals = [5, 3, 8, 1, 4, 2];
          F.push({ kind: "text", note: "Vamos inserir <b>5, 3, 8, 1, 4, 2</b> num min-heap. A árvore é desenhada a partir do array: filhos de i ficam em 2i+1 e 2i+2." });
          for (const v of vals) {
            h.push(v);
            let i = h.length - 1;
            F.push({ kind: "tree", tree: h.slice(), active: i, aux: [{ label: "Array", items: h.slice() }], note: `push(${v}): entra no <b>fim do array</b> (índice ${i}).` });
            while (i > 0) {
              const p = (i - 1) >> 1;
              if (h[p] <= h[i]) {
                F.push({ kind: "tree", tree: h.slice(), active: i, highlight: [p], aux: [{ label: "Array", items: h.slice() }], note: `Pai ${h[p]} ≤ ${h[i]} → propriedade OK, o siftUp para.` });
                break;
              }
              [h[p], h[i]] = [h[i], h[p]];
              F.push({ kind: "tree", tree: h.slice(), active: p, highlight: [i], aux: [{ label: "Array", items: h.slice() }], note: `${h[p]} é menor que o pai ${h[i]} → <b>troca</b> (siftUp).` });
              i = p;
            }
            if (i === 0 && h.length > 1) {
              F.push({ kind: "tree", tree: h.slice(), active: 0, aux: [{ label: "Array", items: h.slice() }], note: `${h[0]} chegou à raiz: é o novo mínimo.` });
            }
          }
          const top = h[0];
          const last = h.pop();
          h[0] = last;
          F.push({ kind: "tree", tree: h.slice(), active: 0, aux: [{ label: "Array", items: h.slice() }], vars: { removido: top }, note: `pop(): removemos a raiz <b>${top}</b> e movemos o último elemento (${last}) para o topo.` });
          let i = 0;
          while (true) {
            const l = 2 * i + 1;
            const r = 2 * i + 2;
            let m = i;
            if (l < h.length && h[l] < h[m]) m = l;
            if (r < h.length && h[r] < h[m]) m = r;
            if (m === i) {
              F.push({ kind: "tree", tree: h.slice(), active: i, done: [0], aux: [{ label: "Array", items: h.slice() }], vars: { removido: top }, note: `${h[i]} já é ≤ que seus filhos → siftDown para. O novo mínimo é <b>${h[0]}</b>.` });
              break;
            }
            [h[i], h[m]] = [h[m], h[i]];
            F.push({ kind: "tree", tree: h.slice(), active: m, highlight: [i], aux: [{ label: "Array", items: h.slice() }], vars: { removido: top }, note: `${h[m]} é maior que o menor filho (${h[i]}) → <b>troca</b> (siftDown).` });
            i = m;
          }
          return F;
        },
      },
      {
        id: "topk",
        title: "2º maior de [3,2,1,5,6,4] com min-heap de tamanho 2",
        frames: function () {
          const nums = [3, 2, 1, 5, 6, 4];
          const k = 2;
          const h = [];
          const F = [];
          const push = (v) => {
            h.push(v);
            let i = h.length - 1;
            while (i > 0) {
              const p = (i - 1) >> 1;
              if (h[p] <= h[i]) break;
              [h[p], h[i]] = [h[i], h[p]];
              i = p;
            }
          };
          const pop = () => {
            const top = h[0];
            const last = h.pop();
            if (h.length) {
              h[0] = last;
              let i = 0;
              while (true) {
                const l = 2 * i + 1, r = 2 * i + 2;
                let m = i;
                if (l < h.length && h[l] < h[m]) m = l;
                if (r < h.length && h[r] < h[m]) m = r;
                if (m === i) break;
                [h[i], h[m]] = [h[m], h[i]];
                i = m;
              }
            }
            return top;
          };
          const aux = () => [{ label: "Min-heap (topo primeiro)", items: h.slice() }];
          F.push({ kind: "array", array: nums, vars: { k }, aux: aux(), note: "Queremos o 2º maior. Mantemos um <b>min-heap com no máximo k = 2</b> elementos." });
          nums.forEach((x, i) => {
            push(x);
            F.push({ kind: "array", array: nums, pointers: { i }, highlight: [i], done: [...Array(i).keys()], vars: { k, topo: h[0] }, aux: aux(), note: `push(${x}). O heap tem ${h.length} elemento(s).` });
            if (h.length > k) {
              const out = pop();
              F.push({ kind: "array", array: nums, pointers: { i }, done: [...Array(i + 1).keys()], vars: { k, topo: h[0], expulso: out }, aux: aux(), note: `Passou de k → pop() expulsa o menor (<b>${out}</b>). Ele nunca será um dos 2 maiores.` });
            }
          });
          F.push({ kind: "array", array: nums, done: [...Array(nums.length).keys()], vars: { k, resposta: h[0] }, aux: aux(), note: `Fim! O heap guarda os 2 maiores e o topo, <b>${h[0]}</b>, é o 2º maior. ` });
          return F;
        },
      },
    ],
    problems: [
      {
        id: "last-stone-weight",
        title: "Peso da Última Pedra",
        difficulty: "Fácil",
        leetcode: 1046,
        fn: "lastStoneWeight",
        params: ["stones"],
        description: `<p>Você recebe um array <code>stones</code> com o peso de cada pedra.</p>
<p>A cada rodada, pegue as <b>duas pedras mais pesadas</b> <code>x ≤ y</code> e esmague uma contra a outra:</p>
<ul><li>se <code>x == y</code>, as duas são destruídas;</li><li>se <code>x != y</code>, a pedra <code>x</code> é destruída e <code>y</code> passa a pesar <code>y - x</code>.</li></ul>
<p>No fim sobra no máximo uma pedra. Retorne o peso dela, ou <code>0</code> se não sobrar nenhuma.</p>`,
        examples: [
          { input: "stones = [2,7,4,1,8,1]", output: "1", explanation: "8 e 7 → 1; [2,4,1,1,1]. 4 e 2 → 2; [2,1,1,1]. 2 e 1 → 1; [1,1,1]. 1 e 1 → 0; [1]." },
          { input: "stones = [1]", output: "1" },
        ],
        starter: `function lastStoneWeight(stones) {
  // Dica: você precisa pegar o MAIOR várias vezes → max-heap.
  // Escreva (ou copie do template) uma classe MinHeap com comparador.
}`,
        tests: [
          { args: [[2, 7, 4, 1, 8, 1]], expected: 1 },
          { args: [[1]], expected: 1 },
          { args: [[2, 2]], expected: 0 },
          { args: [[10, 4, 2, 10]], expected: 2 },
          { args: [[3, 7, 2]], expected: 2 },
          { args: [[9, 3, 2, 10]], expected: 0 },
        ],
        hints: [
          "A cada rodada você precisa das duas MAIORES pedras. Ordenar a cada rodada custaria O(n log n) por rodada.",
          "Use um max-heap: new MinHeap((a, b) => b - a). Assim pop() devolve sempre a maior.",
          "Enquanto houver 2+ pedras: y = pop(), x = pop(); se y > x, push(y - x). No fim retorne peek() ou 0.",
        ],
        solution: `${MINHEAP}

function lastStoneWeight(stones) {
  const heap = new MinHeap((a, b) => b - a); // max-heap
  for (const s of stones) heap.push(s);
  while (heap.size() > 1) {
    const y = heap.pop();
    const x = heap.pop();
    if (y > x) heap.push(y - x);
  }
  return heap.size() ? heap.peek() : 0;
}`,
        explanation: `<p>É uma <b>simulação</b> em que sempre precisamos do "maior disponível agora" — e o conjunto muda a cada rodada (a sobra volta para o jogo). Isso é a cara de uma fila de prioridade. Com um comparador invertido, a mesma classe MinHeap vira um <b>max-heap</b>.</p>`,
        complexity: "Tempo O(n log n) · Espaço O(n)",
      },
      {
        id: "kth-largest-array",
        title: "K-ésimo Maior Elemento de um Array",
        difficulty: "Médio",
        leetcode: 215,
        fn: "findKthLargest",
        params: ["nums", "k"],
        description: `<p>Dado um array <code>nums</code> e um inteiro <code>k</code>, retorne o <b>k-ésimo maior</b> elemento.</p>
<p>Atenção: é o k-ésimo maior na ordem ordenada, <b>não</b> o k-ésimo elemento distinto. Tente fazer melhor do que ordenar o array inteiro.</p>`,
        examples: [
          { input: "nums = [3,2,1,5,6,4], k = 2", output: "5" },
          { input: "nums = [3,2,3,1,2,4,5,5,6], k = 4", output: "4" },
        ],
        starter: `function findKthLargest(nums, k) {
  // Dica: min-heap de tamanho k. O topo é a resposta.
}`,
        tests: [
          { args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 },
          { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4 },
          { args: [[1], 1], expected: 1 },
          { args: [[2, 1], 2], expected: 1 },
          { args: [[-1, -1], 2], expected: -1 },
          { args: [[7, 6, 5, 4, 3, 2, 1], 5], expected: 3 },
        ],
        hints: [
          "Ordenar e pegar nums[n - k] funciona, mas é O(n log n). Dá para fazer O(n log k).",
          "Mantenha um MIN-heap com os k maiores vistos até agora. Se ele passar de k, pop() remove o menor.",
          "No final, o topo do heap (o menor dos k maiores) é exatamente o k-ésimo maior.",
        ],
        solution: `${MINHEAP}

function findKthLargest(nums, k) {
  const heap = new MinHeap();
  for (const x of nums) {
    heap.push(x);
    if (heap.size() > k) heap.pop();
  }
  return heap.peek();
}`,
        explanation: `<p>Aplicação direta do template <b>Top K</b>: o min-heap de tamanho k guarda os k maiores, e o seu topo — o menor deles — é o k-ésimo maior. Elementos repetidos não atrapalham, pois cada cópia conta.</p>
<p>(Existe também o <i>Quickselect</i>, O(n) em média, mas o heap é mais simples e garante O(n log k).)</p>`,
        complexity: "Tempo O(n log k) · Espaço O(k)",
      },
      {
        id: "top-k-frequent",
        title: "Top K Elementos Mais Frequentes",
        difficulty: "Médio",
        leetcode: 347,
        fn: "topKFrequent",
        params: ["nums", "k"],
        compare: "unordered",
        description: `<p>Dado um array de inteiros <code>nums</code> e um inteiro <code>k</code>, retorne os <code>k</code> elementos <b>mais frequentes</b>. A resposta pode estar em qualquer ordem.</p>
<p>É garantido que a resposta é única.</p>`,
        examples: [
          { input: "nums = [1,1,1,2,2,3], k = 2", output: "[1,2]" },
          { input: "nums = [1], k = 1", output: "[1]" },
        ],
        starter: `function topKFrequent(nums, k) {
  // Dica: conte com um Map, depois Top K pela frequência.
}`,
        tests: [
          { args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2] },
          { args: [[1], 1], expected: [1] },
          { args: [[4, 1, -1, 2, -1, 2, 3], 2], expected: [-1, 2] },
          { args: [[5, 5, 5, 6, 6, 7], 1], expected: [5] },
          { args: [[1, 2], 2], expected: [1, 2] },
          { args: [[3, 0, 1, 0], 1], expected: [0] },
        ],
        hints: [
          "Primeiro conte quantas vezes cada número aparece com um Map.",
          "Agora é um Top K onde a \"prioridade\" é a frequência. Guarde tuplas [numero, freq] no heap.",
          "Min-heap por frequência com tamanho k: new MinHeap((a, b) => a[1] - b[1]). Ao final, extraia os números.",
        ],
        solution: `${MINHEAP}

function topKFrequent(nums, k) {
  const count = new Map();
  for (const x of nums) count.set(x, (count.get(x) || 0) + 1);
  const heap = new MinHeap((a, b) => a[1] - b[1]); // por frequência
  for (const [num, freq] of count) {
    heap.push([num, freq]);
    if (heap.size() > k) heap.pop();
  }
  return heap.data.map((par) => par[0]);
}`,
        explanation: `<p>Dois padrões juntos: <b>hash map</b> para contar e <b>heap de tamanho k</b> para selecionar. O heap guarda tuplas e compara pela frequência; quem tem frequência menor que o topo é expulso.</p>
<p>Alternativa O(n): <i>bucket sort</i> — um array onde o índice é a frequência.</p>`,
        complexity: "Tempo O(n log k) · Espaço O(n)",
      },
      {
        id: "k-closest-points",
        title: "K Pontos Mais Próximos da Origem",
        difficulty: "Médio",
        leetcode: 973,
        fn: "kClosest",
        params: ["points", "k"],
        compare: "unordered",
        description: `<p>Dado um array <code>points</code> onde <code>points[i] = [x, y]</code>, e um inteiro <code>k</code>, retorne os <code>k</code> pontos <b>mais próximos da origem</b> <code>(0, 0)</code>.</p>
<p>A distância é a euclidiana: <code>√(x² + y²)</code>. A resposta pode estar em qualquer ordem.</p>`,
        examples: [
          { input: "points = [[1,3],[-2,2]], k = 1", output: "[[-2,2]]", explanation: "Distâncias²: 10 e 8. O mais próximo é [-2,2]." },
          { input: "points = [[3,3],[5,-1],[-2,4]], k = 2", output: "[[3,3],[-2,4]]" },
        ],
        starter: `function kClosest(points, k) {
  // Dica: "K menores" → MAX-heap de tamanho k.
}`,
        tests: [
          { args: [[[1, 3], [-2, 2]], 1], expected: [[-2, 2]] },
          { args: [[[3, 3], [5, -1], [-2, 4]], 2], expected: [[3, 3], [-2, 4]] },
          { args: [[[0, 1], [1, 0]], 2], expected: [[0, 1], [1, 0]] },
          { args: [[[1, 1], [2, 2], [3, 3]], 1], expected: [[1, 1]] },
          { args: [[[0, 0]], 1], expected: [[0, 0]] },
          { args: [[[-5, 4], [4, 6], [2, -1], [1, 1]], 2], expected: [[1, 1], [2, -1]] },
        ],
        hints: [
          "Não precisa da raiz quadrada: comparar x² + y² dá a mesma ordem.",
          "Queremos os k MENORES → use um MAX-heap de tamanho k (o topo é o mais distante dos escolhidos).",
          "Guarde [dist, ponto]; se o heap passar de k, pop() expulsa o mais distante.",
        ],
        solution: `${MINHEAP}

function kClosest(points, k) {
  const heap = new MinHeap((a, b) => b[0] - a[0]); // max-heap por distância
  for (const [x, y] of points) {
    heap.push([x * x + y * y, [x, y]]);
    if (heap.size() > k) heap.pop();
  }
  return heap.data.map((par) => par[1]);
}`,
        explanation: `<p>É o Top K "ao contrário": queremos os <b>menores</b>, então o heap é um <b>max-heap</b> — o topo é o pior candidato (o mais distante) e é ele que sai quando o heap passa de k. Comparar o quadrado da distância evita <code>Math.sqrt</code> e problemas de ponto flutuante.</p>`,
        complexity: "Tempo O(n log k) · Espaço O(k)",
      },
      {
        id: "kth-largest-stream",
        title: "K-ésimo Maior Elemento num Stream",
        difficulty: "Médio",
        leetcode: 703,
        type: "design",
        className: "KthLargest",
        description: `<p>Projete uma classe que encontra o <b>k-ésimo maior</b> elemento de um fluxo de números (na ordem ordenada, não o k-ésimo distinto).</p>
<ul>
<li><code>KthLargest(k, nums)</code> inicializa com o inteiro <code>k</code> e os números iniciais <code>nums</code>.</li>
<li><code>add(val)</code> adiciona <code>val</code> ao fluxo e retorna o k-ésimo maior elemento atual.</li>
</ul>
<p>É garantido que haverá pelo menos <code>k</code> elementos quando <code>add</code> retornar.</p>`,
        examples: [
          {
            input: `["KthLargest","add","add","add","add","add"]\n[[3,[4,5,8,2]],[3],[5],[10],[9],[4]]`,
            output: "[null,4,5,5,8,8]",
          },
        ],
        starter: `class KthLargest {
  constructor(k, nums) {
    // Dica: guarde um min-heap com no máximo k elementos.
  }

  add(val) {
    
  }
}`,
        tests: [
          { ops: ["KthLargest", "add", "add", "add", "add", "add"], args: [[3, [4, 5, 8, 2]], [3], [5], [10], [9], [4]], expected: [null, 4, 5, 5, 8, 8] },
          { ops: ["KthLargest", "add", "add", "add", "add", "add"], args: [[1, []], [-3], [-2], [-4], [0], [4]], expected: [null, -3, -2, -2, 0, 4] },
          { ops: ["KthLargest", "add", "add", "add", "add", "add"], args: [[2, [0]], [-1], [1], [-2], [-4], [3]], expected: [null, -1, 0, 0, 0, 1] },
          { ops: ["KthLargest", "add", "add", "add"], args: [[3, [5, 5, 5]], [5], [1], [6]], expected: [null, 5, 5, 5] },
          { ops: ["KthLargest", "add", "add", "add", "add"], args: [[2, [1, 2, 3, 4]], [0], [5], [4], [10]], expected: [null, 3, 4, 4, 5] },
        ],
        hints: [
          "Guardar todos os números e ordenar a cada add seria O(n log n) por chamada.",
          "Os elementos menores que o k-ésimo maior nunca mais importam: um min-heap de tamanho k basta.",
          "add: push(val); se size > k, pop(); retorne peek(). No construtor, use o próprio add para cada número inicial.",
        ],
        solution: `${MINHEAP}

class KthLargest {
  constructor(k, nums) {
    this.k = k;
    this.heap = new MinHeap();
    for (const x of nums) this.add(x);
  }

  add(val) {
    this.heap.push(val);
    if (this.heap.size() > this.k) this.heap.pop();
    return this.heap.peek();
  }
}`,
        explanation: `<p>O cenário onde o heap brilha: um <b>stream</b>. Não dá para ordenar "tudo" porque os dados não param de chegar. O min-heap de tamanho k guarda só o que interessa, e o topo responde em O(1) após cada inserção O(log k).</p>`,
        complexity: "add: O(log k) · Espaço O(k)",
      },
      {
        id: "median-data-stream",
        title: "Mediana de um Fluxo de Dados",
        difficulty: "Difícil",
        leetcode: 295,
        type: "design",
        className: "MedianFinder",
        compare: "float",
        description: `<p>A <b>mediana</b> é o valor do meio de uma lista ordenada. Se o tamanho for par, é a média dos dois valores do meio.</p>
<p>Implemente a classe <code>MedianFinder</code>:</p>
<ul>
<li><code>MedianFinder()</code> inicializa o objeto.</li>
<li><code>addNum(num)</code> adiciona um inteiro à estrutura.</li>
<li><code>findMedian()</code> retorna a mediana de todos os números adicionados até agora.</li>
</ul>`,
        examples: [
          {
            input: `["MedianFinder","addNum","addNum","findMedian","addNum","findMedian"]\n[[],[1],[2],[],[3],[]]`,
            output: "[null,null,null,1.5,null,2]",
          },
        ],
        starter: `class MedianFinder {
  constructor() {
    // Dica: dois heaps — um com a metade menor, outro com a metade maior.
  }

  addNum(num) {
    
  }

  findMedian() {
    
  }
}`,
        tests: [
          { ops: ["MedianFinder", "addNum", "addNum", "findMedian", "addNum", "findMedian"], args: [[], [1], [2], [], [3], []], expected: [null, null, null, 1.5, null, 2] },
          { ops: ["MedianFinder", "addNum", "findMedian"], args: [[], [5], []], expected: [null, null, 5] },
          { ops: ["MedianFinder", "addNum", "findMedian", "addNum", "findMedian", "addNum", "findMedian", "addNum", "findMedian", "addNum", "findMedian"], args: [[], [-1], [], [-2], [], [-3], [], [-4], [], [-5], []], expected: [null, null, -1, null, -1.5, null, -2, null, -2.5, null, -3] },
          { ops: ["MedianFinder", "addNum", "findMedian", "addNum", "findMedian", "addNum", "findMedian", "addNum", "findMedian", "addNum", "findMedian", "addNum", "findMedian"], args: [[], [6], [], [10], [], [2], [], [6], [], [5], [], [0], []], expected: [null, null, 6, null, 8, null, 6, null, 6, null, 6, null, 5.5] },
          { ops: ["MedianFinder", "addNum", "addNum", "addNum", "findMedian"], args: [[], [1], [1], [1], []], expected: [null, null, null, null, 1] },
          { ops: ["MedianFinder", "addNum", "addNum", "findMedian", "addNum", "findMedian", "addNum", "findMedian"], args: [[], [10], [1], [], [7], [], [3], []], expected: [null, null, null, 5.5, null, 7, null, 5] },
        ],
        hints: [
          "Manter um array ordenado custa O(n) por inserção. Dá para fazer O(log n).",
          "Divida os números em duas metades: um MAX-heap com a metade menor (low) e um MIN-heap com a metade maior (high). A mediana está nos topos.",
          "Em addNum: coloque em low, mova o topo de low para high, e se high ficar maior que low, devolva o topo de high para low. Assim low tem o mesmo tamanho ou 1 a mais.",
        ],
        solution: `${MINHEAP}

class MedianFinder {
  constructor() {
    this.low = new MinHeap((a, b) => b - a); // max-heap: metade menor
    this.high = new MinHeap();               // min-heap: metade maior
  }

  addNum(num) {
    this.low.push(num);
    this.high.push(this.low.pop());          // garante low <= high
    if (this.high.size() > this.low.size()) {
      this.low.push(this.high.pop());        // rebalanceia os tamanhos
    }
  }

  findMedian() {
    if (this.low.size() > this.high.size()) return this.low.peek();
    return (this.low.peek() + this.high.peek()) / 2;
  }
}`,
        explanation: `<p>A técnica dos <b>dois heaps</b>: o max-heap <code>low</code> guarda a metade menor e o min-heap <code>high</code> a metade maior. Duas invariantes:</p>
<ul><li>todo elemento de <code>low</code> ≤ todo elemento de <code>high</code> (garantido ao passar o topo de low para high);</li>
<li><code>low</code> tem o mesmo tamanho de <code>high</code> ou 1 a mais.</li></ul>
<p>Com isso os dois "elementos do meio" estão sempre nos topos, acessíveis em O(1).</p>`,
        complexity: "addNum O(log n) · findMedian O(1) · Espaço O(n)",
      },
      {
        id: "merge-k-sorted-lists",
        title: "Mesclar K Listas Ordenadas",
        difficulty: "Difícil",
        leetcode: 23,
        fn: "mergeKLists",
        params: ["lists"],
        description: `<p>Você recebe <code>k</code> listas, cada uma <b>ordenada em ordem crescente</b>. Mescle todas numa única lista ordenada e retorne-a.</p>
<p> <b>Simplificação deste app:</b> no LeetCode as listas são <i>listas ligadas</i> (<code>ListNode</code>). Aqui cada lista é um <b>array de números</b> e você retorna um <b>array</b>. A ideia do algoritmo é exatamente a mesma — o "ponteiro" de cada lista vira um índice.</p>`,
        examples: [
          { input: "lists = [[1,4,5],[1,3,4],[2,6]]", output: "[1,1,2,3,4,4,5,6]" },
          { input: "lists = []", output: "[]" },
          { input: "lists = [[]]", output: "[]" },
        ],
        starter: `function mergeKLists(lists) {
  // Dica: o heap guarda o próximo candidato de cada lista: [valor, qualLista, índice].
}`,
        tests: [
          { args: [[[1, 4, 5], [1, 3, 4], [2, 6]]], expected: [1, 1, 2, 3, 4, 4, 5, 6] },
          { args: [[]], expected: [] },
          { args: [[[]]], expected: [] },
          { args: [[[], [1]]], expected: [1] },
          { args: [[[5], [1, 2, 3], [4]]], expected: [1, 2, 3, 4, 5] },
          { args: [[[-2, -1], [-3], [0, 10], []]], expected: [-3, -2, -1, 0, 10] },
        ],
        hints: [
          "Juntar tudo e ordenar é O(N log N). Aproveite que cada lista já está ordenada.",
          "O próximo elemento da resposta é sempre o MENOR entre as \"cabeças\" atuais das k listas. Quem acha o mínimo de k candidatos rápido? Um min-heap.",
          "Coloque [lists[i][0], i, 0] no heap para cada lista não vazia. Ao tirar [v, i, j], adicione v à resposta e empurre [lists[i][j+1], i, j+1] se existir.",
        ],
        solution: `${MINHEAP}

function mergeKLists(lists) {
  const heap = new MinHeap((a, b) => a[0] - b[0]); // [valor, lista, índice]
  lists.forEach((lista, i) => {
    if (lista.length) heap.push([lista[0], i, 0]);
  });
  const res = [];
  while (heap.size()) {
    const [v, i, j] = heap.pop();
    res.push(v);
    if (j + 1 < lists[i].length) heap.push([lists[i][j + 1], i, j + 1]);
  }
  return res;
}`,
        explanation: `<p>O <b>heap de k ponteiros</b>: o heap nunca tem mais que k elementos — um "candidato" por lista. O menor candidato é o próximo da resposta; quando ele sai, o próximo elemento <i>da mesma lista</i> entra no lugar. É o merge do Merge Sort generalizado para k listas.</p>
<p>Com listas ligadas de verdade, o heap guardaria os próprios nós (<code>a.val - b.val</code>) e você empurraria <code>node.next</code>.</p>`,
        complexity: "Tempo O(N log k), N = total de elementos · Espaço O(k)",
      },
    ],
  });
})();
