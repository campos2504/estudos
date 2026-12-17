window.LC_PATTERNS = window.LC_PATTERNS || [];
(function () {
  // MinHeap usado no template de Dijkstra e incluído em cada solução que precisa de fila de prioridade.
  const MINHEAP = `class MinHeap {
  // compare(a, b) < 0 significa "a sai antes de b". Padrão: menor número primeiro.
  constructor(compare = (a, b) => a - b) {
    this.data = [];
    this.compare = compare;
  }
  size() { return this.data.length; }
  peek() { return this.data[0]; }
  push(val) {
    this.data.push(val);
    this.siftUp(this.data.length - 1);
  }
  pop() {
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0) {
      this.data[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(i) {
    const d = this.data;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.compare(d[i], d[p]) >= 0) break;
      [d[i], d[p]] = [d[p], d[i]];
      i = p;
    }
  }
  siftDown(i) {
    const d = this.data, n = d.length;
    while (true) {
      let menor = i;
      const l = 2 * i + 1, r = 2 * i + 2;
      if (l < n && this.compare(d[l], d[menor]) < 0) menor = l;
      if (r < n && this.compare(d[r], d[menor]) < 0) menor = r;
      if (menor === i) break;
      [d[i], d[menor]] = [d[menor], d[i]];
      i = menor;
    }
  }
}`;

  window.LC_PATTERNS.push({
    id: "weighted-graphs",
    order: 18,
    title: "Grafos com Peso: Dijkstra, Bellman-Ford e MST",
    level: "Avançado",
    icon: "⤳",
    summary: "Quando as arestas têm custo, o caminho com menos arestas deixa de ser o mais barato. Dijkstra (min-heap), Bellman-Ford (relaxar em rodadas), Floyd-Warshall (todos os pares) e árvore geradora mínima (Prim e Kruskal).",
    signals: [
      "Arestas com PESO / custo / tempo / distância e a pergunta é o caminho MAIS BARATO",
      "\"Tempo mínimo para o sinal chegar a todos\", \"menor custo de A até B\"",
      "Limite no NÚMERO de arestas (\"no máximo k paradas\") → Bellman-Ford limitado",
      "Pesos NEGATIVOS → Bellman-Ford (Dijkstra não serve)",
      "\"Conectar todos os pontos com custo mínimo\" → árvore geradora mínima (Prim / Kruskal)",
      "Distância entre TODOS os pares com n pequeno (≤ ~200) → Floyd-Warshall",
      "Custo de um caminho = MÁXIMO (ou produto) das arestas, não a soma → Dijkstra adaptado",
    ],
    lesson: [
      {
        title: "A ideia: por que BFS não basta",
        video: "videos/18-weighted-graphs.mp4",
        html: `
        <p>No padrão de grafos, o BFS acha o caminho mais curto porque visita os nós em <b>camadas</b>: primeiro todos a 1 aresta, depois a 2, e assim por diante. Isso só é correto quando <b>toda aresta custa o mesmo</b>.</p>
        <p>Com pesos, um caminho de 3 arestas baratas (1 + 1 + 1 = 3) pode ser melhor que uma aresta direta cara (10). O BFS fixaria a distância pela aresta direta e erraria.</p>
        <p>A operação central de todos os algoritmos deste padrão é o <b>relaxamento</b>:</p>
        <pre>se dist[u] + w &lt; dist[v]:  dist[v] = dist[u] + w</pre>
        <p>"Passar por <code>u</code> melhora o caminho até <code>v</code>?" Os algoritmos diferem apenas na <b>ordem</b> em que relaxam as arestas:</p>
        <ul>
          <li><b>Dijkstra</b>: sempre a partir do nó ainda não finalizado mais próximo (guloso, com min-heap).</li>
          <li><b>Bellman-Ford</b>: todas as arestas, em rodadas, sem se preocupar com ordem.</li>
          <li><b>Floyd-Warshall</b>: todos os pares, permitindo um nó intermediário por vez.</li>
        </ul>`,
      },
      {
        title: "Dijkstra: por que funciona",
        html: `
        <p>Mantemos <code>dist[]</code> (melhor distância conhecida) e um <b>min-heap</b> de pares <code>[distância, nó]</code>. A cada passo retiramos o par de menor distância.</p>
        <p><b>Argumento guloso:</b> quando o nó <code>u</code> sai do heap com distância <code>d</code>, nenhum caminho futuro pode chegar a <code>u</code> mais barato. Qualquer outro caminho teria de passar por um nó ainda no heap, que já custa ≥ <code>d</code>, e somar arestas <b>não negativas</b> só aumenta o total. Portanto <code>u</code> está <b>finalizado</b>.</p>
        <p><b>Lazy deletion:</b> o heap binário não sabe "diminuir a prioridade" de um nó já inserido. Em vez disso, quando achamos uma distância melhor, inserimos um <b>novo par</b>. O par antigo fica lá dentro, obsoleto. Ao retirá-lo, basta testar <code>if (d &gt; dist[u]) continue;</code> e descartá-lo.</p>`,
      },
      { title: "Veja funcionando: Dijkstra", demo: "dijkstra" },
      {
        title: "Template: Dijkstra com min-heap",
        html: `<p>Inclua a classe <code>MinHeap</code> do padrão Heap (ela está no topo de cada solução deste padrão). O heap guarda tuplas <code>[dist, nó]</code>.</p>`,
        code: `function dijkstra(n, edges, src) {          // edges: [u, v, w], dirigidas
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) adj[u].push([v, w]);

  const dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  const heap = new MinHeap((a, b) => a[0] - b[0]);
  heap.push([0, src]);

  while (heap.size()) {
    const [d, u] = heap.pop();
    if (d > dist[u]) continue;                  // entrada velha (lazy deletion)
    for (const [v, w] of adj[u]) {
      if (d + w < dist[v]) {                    // relaxamento
        dist[v] = d + w;
        heap.push([dist[v], v]);
      }
    }
  }
  return dist;                                  // Infinity = inalcançável
}`,
      },
      {
        title: "Pesos negativos e Bellman-Ford",
        html: `
        <p>Com uma aresta negativa, o argumento guloso quebra: um nó finalizado com distância 2 pode depois ser alcançado por <code>5 + (−4) = 1</code>. Dijkstra já o teria dado como pronto.</p>
        <p><b>Bellman-Ford</b> não depende de ordem: relaxa <b>todas</b> as arestas, <b>V − 1 vezes</b>. Depois da rodada <code>i</code>, todo caminho mínimo com até <code>i</code> arestas está correto. Como um caminho simples tem no máximo V − 1 arestas, isso basta. Se uma <b>V-ésima</b> rodada ainda melhora algo, existe um <b>ciclo negativo</b>.</p>
        <p><b>Versão com limite de k arestas</b> (ex.: "no máximo k paradas" = k + 1 voos): faça só k + 1 rodadas e, em cada uma, leia as distâncias de uma <b>cópia</b> feita no início da rodada. Sem a cópia, uma mesma rodada poderia encadear várias arestas e furar o limite.</p>`,
        code: `function bellmanFord(n, edges, src, maxArestas = n - 1) {
  const dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  for (let i = 0; i < maxArestas; i++) {
    const prev = dist.slice();                 // lê só da rodada anterior
    let mudou = false;
    for (const [u, v, w] of edges) {
      if (prev[u] !== Infinity && prev[u] + w < dist[v]) {
        dist[v] = prev[u] + w;
        mudou = true;
      }
    }
    if (!mudou) break;                         // estabilizou: pode parar cedo
  }
  return dist;
}
// Ciclo negativo: se uma rodada extra (a V-ésima) ainda melhorar algo, ele existe.`,
      },
      {
        title: "Árvore geradora mínima: Kruskal e Prim",
        html: `
        <p>Outro problema: escolher arestas para <b>conectar todos os nós</b> com <b>custo total mínimo</b> (sem ciclos, logo exatamente V − 1 arestas). Isso é a <b>MST</b> (<i>minimum spanning tree</i>).</p>
        <ul>
          <li><b>Kruskal</b>: ordene as arestas por peso e percorra da mais barata para a mais cara. Aceite a aresta se ela une dois componentes <b>diferentes</b>; descarte se fecharia ciclo. Quem decide isso é o <b>Union-Find</b> do padrão "Ordenação Topológica &amp; Union-Find". Melhor para grafos <b>esparsos</b> (lista de arestas).</li>
          <li><b>Prim</b>: cresça a árvore a partir de um nó; a cada passo, adicione o nó de fora mais barato de alcançar a partir da árvore. É quase o Dijkstra, mas a chave é o <b>peso da aresta</b>, não a distância acumulada. Melhor para grafos <b>densos</b> (todos conectados com todos), onde a versão com array O(V²) dispensa até o heap.</li>
        </ul>
        <p>Por que a gulosa funciona? (Propriedade do corte.) Divida os nós em dois lados quaisquer: a aresta mais barata que cruza a divisão sempre pode fazer parte de uma MST.</p>`,
      },
      { title: "Veja funcionando: Kruskal", demo: "kruskal" },
      {
        title: "Templates: Kruskal e Floyd-Warshall",
        html: `
        <p><b>Floyd-Warshall</b> calcula a distância entre <b>todos os pares</b> com três loops. A ideia é DP: depois de processar o intermediário <code>k</code>, <code>d[i][j]</code> é o melhor caminho que só usa os nós <code>0..k</code> no meio. O <code>k</code> tem que ser o loop <b>de fora</b>. Custa O(V³), então só para V pequeno. Aceita pesos negativos (sem ciclo negativo).</p>`,
        code: `function kruskal(n, edges) {                  // edges: [u, v, w]
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  edges.sort((a, b) => a[2] - b[2]);
  let custo = 0, usadas = 0;
  for (const [u, v, w] of edges) {
    const ru = find(u), rv = find(v);
    if (ru === rv) continue;                    // fecharia ciclo
    parent[ru] = rv;
    custo += w;
    if (++usadas === n - 1) break;
  }
  return usadas === n - 1 ? custo : -1;         // -1: grafo desconexo
}

function floydWarshall(n, edges) {
  const d = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [u, v, w] of edges) d[u][v] = Math.min(d[u][v], w);
  for (let k = 0; k < n; k++)                   // k por FORA
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
  return d;
}`,
      },
      {
        title: "Qual usar, armadilhas e complexidade",
        html: `
        <ul>
          <li><b>Pesos ≥ 0, uma origem</b> → Dijkstra. <b>Pesos negativos</b> ou <b>limite de arestas</b> → Bellman-Ford. <b>Todos os pares, V pequeno</b> → Floyd-Warshall. <b>Conectar tudo barato</b> → Kruskal/Prim.</li>
          <li><b>Custo não é soma</b>: em "esforço mínimo" o custo do caminho é o <b>máximo</b> das arestas; em "probabilidade máxima" é o <b>produto</b> (e queremos o maior, então max-heap). Dijkstra continua valendo porque estender o caminho nunca o torna "melhor".</li>
          <li>Esquecer o <code>if (d &gt; dist[u]) continue</code>: o código fica correto, mas pode reprocessar nós muitas vezes.</li>
          <li>Marcar o nó como visitado ao <b>inserir</b> no heap (como no BFS) em vez de ao <b>retirar</b>: errado com pesos.</li>
          <li>Bellman-Ford limitado sem copiar <code>dist</code>: a resposta ignora o limite de arestas.</li>
          <li>Grafo não dirigido: adicione a aresta nos <b>dois sentidos</b>. Índices começando em 1: ajuste o tamanho dos arrays.</li>
        </ul>
        <p><b>Complexidade:</b> Dijkstra O((V + E) log V) · Bellman-Ford O(V · E) · Floyd-Warshall O(V³) tempo e O(V²) espaço · Kruskal O(E log E) · Prim O(E log V) com heap ou O(V²) com array.</p>`,
      },
    ],
    demos: [
      {
        id: "dijkstra",
        title: "Dijkstra a partir do nó 0 num grafo de 6 nós",
        frames: function () {
          const n = 6;
          const edges = [[0, 1, 7], [0, 2, 9], [0, 5, 14], [1, 2, 10], [1, 3, 15], [2, 3, 11], [2, 5, 2], [3, 4, 6], [4, 5, 9]];
          const adj = Array.from({ length: n }, () => []);
          for (const [u, v, w] of edges) {
            adj[u].push([v, w]);
            adj[v].push([u, w]);
          }
          const arestas = edges.map(([u, v, w]) => `${u}–${v} (${w})`);
          const dist = new Array(n).fill(Infinity);
          const done = [];
          let heap = [];
          const heapView = () => heap.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([d, v]) => `${d}:${v}`);
          const F = [];
          dist[0] = 0;
          heap.push([0, 0]);
          F.push({
            kind: "array",
            array: dist.slice(),
            aux: [{ label: "heap (d:nó)", items: heapView() }, { label: "arestas", items: arestas }],
            note: "Grafo não dirigido com 6 nós. <code>dist[i]</code> é a melhor distância conhecida de 0 até i. Começamos com dist[0] = 0, o resto ∞, e o par 0:0 no heap.",
          });
          while (heap.length) {
            heap.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
            const [d, u] = heap.shift();
            if (d > dist[u]) {
              F.push({
                kind: "array",
                array: dist.slice(),
                pointers: { u },
                done: done.slice(),
                aux: [{ label: "heap (d:nó)", items: heapView() }],
                vars: { retirado: `${d}:${u}` },
                note: `Saiu <b>${d}:${u}</b>, mas dist[${u}] já é ${dist[u]} &lt; ${d}. É uma entrada velha: <b>lazy deletion</b>, apenas descartamos.`,
              });
              continue;
            }
            done.push(u);
            F.push({
              kind: "array",
              array: dist.slice(),
              pointers: { u },
              done: done.slice(),
              aux: [{ label: "heap (d:nó)", items: heapView() }],
              vars: { retirado: `${d}:${u}` },
              note: `Saiu o menor par, <b>${d}:${u}</b>. O nó ${u} está <b>finalizado</b> com distância ${d}: nenhum caminho por nós ainda no heap pode ser mais barato. Agora relaxamos suas arestas.`,
            });
            for (const [v, w] of adj[u]) {
              if (done.includes(v)) continue;
              const antes = dist[v];
              const melhora = d + w < dist[v];
              if (melhora) {
                dist[v] = d + w;
                heap.push([dist[v], v]);
              }
              F.push({
                kind: "array",
                array: dist.slice(),
                pointers: { u, v },
                highlight: [v],
                done: done.slice(),
                aux: [{ label: "heap (d:nó)", items: heapView() }],
                vars: { aresta: `${u}–${v} (${w})`, candidato: d + w },
                note: melhora
                  ? `${d} + ${w} = ${d + w} &lt; ${antes === Infinity ? "∞" : antes} → dist[${v}] = ${d + w} e inserimos ${d + w}:${v} no heap.${antes !== Infinity ? ` O par antigo ${antes}:${v} continua lá, agora obsoleto.` : ""}`
                  : `${d} + ${w} = ${d + w} não melhora dist[${v}] = ${antes}. Nada muda.`,
              });
            }
          }
          F.push({
            kind: "array",
            array: dist.slice(),
            done: done.slice(),
            note: `Heap vazio. Distâncias finais a partir de 0: [${dist.join(", ")}]. Repare em dist[5] = 11 pelo caminho 0→2→5, mais barato que a aresta direta 0–5 de peso 14: é exatamente o caso em que o BFS erraria.`,
          });
          return F;
        },
      },
      {
        id: "kruskal",
        title: "Kruskal: MST de 6 nós com Union-Find",
        frames: function () {
          const n = 6;
          const edges = [[0, 1, 4], [0, 2, 3], [1, 2, 1], [1, 3, 2], [2, 3, 4], [3, 4, 2], [4, 5, 6], [3, 5, 5]];
          const sorted = edges.slice().sort((a, b) => a[2] - b[2]);
          const lbl = ([u, v, w]) => `${u}–${v} (${w})`;
          const parent = Array.from({ length: n }, (_, i) => i);
          const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
          const mst = [];
          let custo = 0;
          const F = [];
          F.push({
            kind: "array",
            array: parent.slice(),
            aux: [{ label: "arestas ordenadas", items: sorted.map(lbl) }, { label: "MST", items: [] }],
            vars: { custo },
            note: "O array mostrado é o <code>parent</code> do Union-Find: no início cada nó é a própria raiz (6 componentes). Ordenamos as arestas pelo peso.",
          });
          for (let i = 0; i < sorted.length; i++) {
            const [u, v, w] = sorted[i];
            const antes = parent.join(",");
            const ru = find(u);
            const rv = find(v);
            const comprimiu = parent.join(",") !== antes ? " (O find também aplicou <b>path compression</b>: nós do caminho passaram a apontar direto para a raiz.)" : "";
            const resto = sorted.slice(i + 1).map(lbl);
            if (ru === rv) {
              F.push({
                kind: "array",
                array: parent.slice(),
                pointers: { u, v },
                highlight: [u, v],
                aux: [{ label: "arestas restantes", items: resto }, { label: "MST", items: mst.slice() }],
                vars: { custo, "find(u)": ru, "find(v)": rv },
                note: `Aresta ${lbl(sorted[i])}: find(${u}) = find(${v}) = ${ru}. Os dois já estão no mesmo componente, a aresta fecharia um <b>ciclo</b> → descartada.${comprimiu}`,
              });
              continue;
            }
            parent[ru] = rv;
            mst.push(lbl(sorted[i]));
            custo += w;
            F.push({
              kind: "array",
              array: parent.slice(),
              pointers: { u, v },
              highlight: [ru],
              aux: [{ label: "arestas restantes", items: resto }, { label: "MST", items: mst.slice() }],
              vars: { custo, "find(u)": ru, "find(v)": rv },
              note: `Aresta ${lbl(sorted[i])}: raízes diferentes (${ru} e ${rv}) → aceita. union faz parent[${ru}] = ${rv}. Custo acumulado ${custo}.${comprimiu}`,
            });
            if (mst.length === n - 1) {
              F.push({
                kind: "array",
                array: parent.slice(),
                done: [...Array(n).keys()],
                aux: [{ label: "MST", items: mst.slice() }],
                vars: { custo },
                note: `Já temos ${n - 1} = V − 1 arestas: todos os nós estão conectados. Podemos parar sem olhar o resto. Custo mínimo total = <b>${custo}</b>.`,
              });
              break;
            }
          }
          return F;
        },
      },
    ],
    problems: [
      {
        id: "network-delay-time",
        title: "Tempo de Atraso da Rede",
        difficulty: "Médio",
        leetcode: 743,
        fn: "networkDelayTime",
        params: ["times", "n", "k"],
        description: `<p>Há uma rede de <code>n</code> nós, numerados de <code>1</code> a <code>n</code>. Você recebe <code>times</code>, uma lista de arestas <b>dirigidas</b> <code>times[i] = [u, v, w]</code>: um sinal leva <code>w</code> unidades de tempo para ir de <code>u</code> até <code>v</code>.</p>
<p>Um sinal é enviado a partir do nó <code>k</code>. Retorne o tempo mínimo para que <b>todos</b> os <code>n</code> nós recebam o sinal. Se algum nó nunca recebê-lo, retorne <code>-1</code>.</p>`,
        examples: [
          { input: "times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2", output: "2", explanation: "O nó 4 é o último: 2→3→4 custa 2." },
          { input: "times = [[1,2,1]], n = 2, k = 2", output: "-1", explanation: "Do nó 2 não sai nenhuma aresta." },
        ],
        starter: `function networkDelayTime(times, n, k) {
  
}`,
        tests: [
          { args: [[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2], expected: 2 },
          { args: [[[1, 2, 1]], 2, 1], expected: 1 },
          { args: [[[1, 2, 1]], 2, 2], expected: -1 },
          { args: [[], 1, 1], expected: 0 },
          { args: [[[1, 2, 1], [2, 3, 2], [1, 3, 4]], 3, 1], expected: 3 },
          { args: [[[1, 2, 5], [1, 3, 1], [3, 2, 1], [2, 4, 1]], 4, 1], expected: 3 },
        ],
        hints: [
          "\"Tempo para todos receberem\" = a MAIOR das distâncias mínimas a partir de k.",
          "Pesos não negativos e uma origem: Dijkstra. Os nós começam em 1, então crie arrays de tamanho n + 1.",
          "No final, se alguma distância (de 1 a n) continuar Infinity, retorne -1; senão retorne o máximo.",
        ],
        solution: `${MINHEAP}

function networkDelayTime(times, n, k) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [u, v, w] of times) adj[u].push([v, w]);
  const dist = new Array(n + 1).fill(Infinity);
  dist[k] = 0;
  const heap = new MinHeap((a, b) => a[0] - b[0]);
  heap.push([0, k]);
  while (heap.size()) {
    const [d, u] = heap.pop();
    if (d > dist[u]) continue;
    for (const [v, w] of adj[u]) {
      if (d + w < dist[v]) {
        dist[v] = d + w;
        heap.push([dist[v], v]);
      }
    }
  }
  let ans = 0;
  for (let i = 1; i <= n; i++) ans = Math.max(ans, dist[i]);
  return ans === Infinity ? -1 : ans;
}`,
        explanation: `<p>Aplicação direta do template de Dijkstra. O sinal se espalha por todos os caminhos ao mesmo tempo, então cada nó o recebe na sua <b>distância mínima</b>; o último a receber define a resposta. Note o último teste: a aresta direta 1→2 custa 5, mas 1→3→2 custa 2, e é isso que um BFS erraria.</p>`,
        complexity: "Tempo O((V + E) log V) · Espaço O(V + E)",
      },
      {
        id: "path-max-probability",
        title: "Caminho com Probabilidade Máxima",
        difficulty: "Médio",
        leetcode: 1514,
        fn: "maxProbability",
        params: ["n", "edges", "succProb", "start_node", "end_node"],
        compare: "float",
        description: `<p>Você recebe um grafo <b>não dirigido</b> com <code>n</code> nós (de <code>0</code> a <code>n - 1</code>). A aresta <code>edges[i] = [a, b]</code> é atravessada com sucesso com probabilidade <code>succProb[i]</code>.</p>
<p>Retorne a <b>maior probabilidade</b> de sucesso de ir de <code>start_node</code> até <code>end_node</code> (a probabilidade de um caminho é o <b>produto</b> das probabilidades das arestas). Se não houver caminho, retorne <code>0</code>. Respostas com erro de até 1e-5 são aceitas.</p>`,
        examples: [
          { input: "n = 3, edges = [[0,1],[1,2],[0,2]], succProb = [0.5,0.5,0.2], start_node = 0, end_node = 2", output: "0.25", explanation: "0→1→2: 0.5 × 0.5 = 0.25, melhor que a aresta direta (0.2)." },
          { input: "n = 3, edges = [[0,1]], succProb = [0.5], start_node = 0, end_node = 2", output: "0" },
        ],
        starter: `function maxProbability(n, edges, succProb, start_node, end_node) {
  
}`,
        tests: [
          { args: [3, [[0, 1], [1, 2], [0, 2]], [0.5, 0.5, 0.2], 0, 2], expected: 0.25 },
          { args: [3, [[0, 1], [1, 2], [0, 2]], [0.5, 0.5, 0.3], 0, 2], expected: 0.3 },
          { args: [3, [[0, 1]], [0.5], 0, 2], expected: 0 },
          { args: [2, [[0, 1]], [1], 1, 0], expected: 1 },
          { args: [5, [[1, 4], [2, 4], [0, 4], [0, 3], [0, 2], [2, 3]], [0.37, 0.17, 0.93, 0.23, 0.39, 0.04], 3, 4], expected: 0.2139 },
          { args: [4, [[0, 1], [1, 3], [0, 2], [2, 3]], [0.9, 0.9, 0.5, 1], 0, 3], expected: 0.81 },
        ],
        hints: [
          "É um \"caminho ótimo\" com pesos: pense em Dijkstra. Só que agora queremos o MAIOR produto.",
          "Multiplicar por um número em [0, 1] nunca aumenta a probabilidade. É o análogo de \"somar peso não negativo nunca diminui a distância\", então a ideia gulosa vale.",
          "Use um max-heap (compare (a, b) => b[0] - a[0]) e relaxe com prob[u] * p > prob[v]. Pode retornar assim que end_node sair do heap.",
        ],
        solution: `${MINHEAP}

function maxProbability(n, edges, succProb, start_node, end_node) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([a, b], i) => {
    adj[a].push([b, succProb[i]]);
    adj[b].push([a, succProb[i]]);
  });
  const prob = new Array(n).fill(0);
  prob[start_node] = 1;
  const heap = new MinHeap((a, b) => b[0] - a[0]); // max-heap
  heap.push([1, start_node]);
  while (heap.size()) {
    const [p, u] = heap.pop();
    if (u === end_node) return p;
    if (p < prob[u]) continue;
    for (const [v, q] of adj[u]) {
      if (p * q > prob[v]) {
        prob[v] = p * q;
        heap.push([prob[v], v]);
      }
    }
  }
  return 0;
}`,
        explanation: `<p>Dijkstra com duas trocas: o custo combina por <b>produto</b> em vez de soma, e queremos o <b>maior</b> valor (max-heap). A garantia gulosa continua: o maior valor que sai do heap não pode ser superado depois, porque multiplicar por probabilidades ≤ 1 só diminui. Uma alternativa equivalente é usar pesos <code>-log(p)</code> e o Dijkstra tradicional.</p>`,
        complexity: "Tempo O((V + E) log V) · Espaço O(V + E)",
      },
      {
        id: "min-cost-connect-points",
        title: "Custo Mínimo para Conectar Todos os Pontos",
        difficulty: "Médio",
        leetcode: 1584,
        fn: "minCostConnectPoints",
        params: ["points"],
        description: `<p>Você recebe <code>points[i] = [x, y]</code>, pontos num plano. Conectar dois pontos custa a <b>distância de Manhattan</b> entre eles: <code>|x1 - x2| + |y1 - y2|</code>.</p>
<p>Retorne o custo mínimo para conectar todos os pontos, de forma que exista exatamente um caminho simples entre quaisquer dois pontos.</p>`,
        examples: [
          { input: "points = [[0,0],[2,2],[3,10],[5,2],[7,0]]", output: "20" },
          { input: "points = [[3,12],[-2,5],[-4,1]]", output: "18" },
        ],
        starter: `function minCostConnectPoints(points) {
  
}`,
        tests: [
          { args: [[[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]], expected: 20 },
          { args: [[[3, 12], [-2, 5], [-4, 1]]], expected: 18 },
          { args: [[[0, 0]]], expected: 0 },
          { args: [[[0, 0], [1, 1], [1, 0], [-1, 1]]], expected: 4 },
          { args: [[[-1000000, -1000000], [1000000, 1000000]]], expected: 4000000 },
          { args: [[[0, 0], [0, 1], [0, 2], [0, 3]]], expected: 3 },
        ],
        hints: [
          "\"Exatamente um caminho entre quaisquer dois\" = uma árvore. Custo mínimo = árvore geradora mínima (MST).",
          "O grafo é completo: n² arestas. Kruskal precisaria ordenar todas; Prim com arrays é O(n²) sem heap.",
          "Prim: mantenha minDist[i] = aresta mais barata ligando i à árvore. A cada passo, pegue o i fora da árvore com menor minDist, some ao custo e atualize os vizinhos.",
        ],
        solution: `function minCostConnectPoints(points) {
  const n = points.length;
  const minDist = new Array(n).fill(Infinity);
  const inTree = new Array(n).fill(false);
  minDist[0] = 0;
  let total = 0;
  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!inTree[i] && (u === -1 || minDist[i] < minDist[u])) u = i;
    }
    inTree[u] = true;
    total += minDist[u];
    for (let v = 0; v < n; v++) {
      if (inTree[v]) continue;
      const d = Math.abs(points[u][0] - points[v][0]) + Math.abs(points[u][1] - points[v][1]);
      if (d < minDist[v]) minDist[v] = d;
    }
  }
  return total;
}`,
        explanation: `<p>MST num grafo <b>denso</b>: cada par de pontos é uma aresta. Usamos <b>Prim</b> na versão com array: <code>minDist[v]</code> guarda a aresta mais barata de <code>v</code> até a árvore. São n passos, cada um O(n) para escolher o mínimo e atualizar os demais, sem precisar materializar as n² arestas nem usar heap. Kruskal também funciona, mas ordenaria O(n²) arestas: O(n² log n).</p>`,
        complexity: "Tempo O(n²) · Espaço O(n)",
      },
      {
        id: "path-minimum-effort",
        title: "Caminho com Esforço Mínimo",
        difficulty: "Médio",
        leetcode: 1631,
        fn: "minimumEffortPath",
        params: ["heights"],
        description: `<p>Você recebe <code>heights</code>, uma matriz <code>rows × cols</code> de alturas. Começando em <code>(0, 0)</code>, quer chegar em <code>(rows - 1, cols - 1)</code> andando para cima, baixo, esquerda ou direita.</p>
<p>O <b>esforço</b> de um caminho é a <b>maior diferença absoluta</b> de altura entre duas células consecutivas do caminho. Retorne o esforço mínimo.</p>`,
        examples: [
          { input: "heights = [[1,2,2],[3,8,2],[5,3,5]]", output: "2", explanation: "O caminho 1→3→5→3→5 tem diferenças no máximo 2." },
          { input: "heights = [[1,2,3],[3,8,4],[5,3,5]]", output: "1" },
        ],
        starter: `function minimumEffortPath(heights) {
  
}`,
        tests: [
          { args: [[[1, 2, 2], [3, 8, 2], [5, 3, 5]]], expected: 2 },
          { args: [[[1, 2, 3], [3, 8, 4], [5, 3, 5]]], expected: 1 },
          { args: [[[1, 2, 1, 1, 1], [1, 2, 1, 2, 1], [1, 2, 1, 2, 1], [1, 2, 1, 2, 1], [1, 1, 1, 2, 1]]], expected: 0 },
          { args: [[[5]]], expected: 0 },
          { args: [[[1, 10]]], expected: 9 },
          { args: [[[1], [4], [2]]], expected: 3 },
        ],
        hints: [
          "Cada célula é um nó e cada vizinho é uma aresta com peso |h1 - h2|. O custo do caminho é o MÁXIMO dos pesos, não a soma.",
          "Dijkstra funciona com qualquer custo que nunca diminui ao estender o caminho. max(esforço, peso) tem essa propriedade.",
          "effort[r][c] = menor esforço conhecido até a célula. Relaxe com novo = max(e, |diferença|). Ao retirar o destino do heap, retorne.",
        ],
        solution: `${MINHEAP}

function minimumEffortPath(heights) {
  const R = heights.length, C = heights[0].length;
  const effort = Array.from({ length: R }, () => new Array(C).fill(Infinity));
  effort[0][0] = 0;
  const heap = new MinHeap((a, b) => a[0] - b[0]);
  heap.push([0, 0, 0]);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (heap.size()) {
    const [e, r, c] = heap.pop();
    if (r === R - 1 && c === C - 1) return e;
    if (e > effort[r][c]) continue;
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
      const novo = Math.max(e, Math.abs(heights[nr][nc] - heights[r][c]));
      if (novo < effort[nr][nc]) {
        effort[nr][nc] = novo;
        heap.push([novo, nr, nc]);
      }
    }
  }
  return 0;
}`,
        explanation: `<p>Dijkstra num grid, trocando a soma pelo <b>máximo</b>. A garantia gulosa vale porque <code>max(e, w) ≥ e</code>: estender um caminho nunca reduz seu esforço. Outra solução comum: <b>busca binária</b> no esforço limite + BFS ("dá para chegar usando só diferenças ≤ X?"), ou Kruskal adicionando arestas em ordem crescente até ligar origem e destino.</p>`,
        complexity: "Tempo O(R·C·log(R·C)) · Espaço O(R·C)",
      },
      {
        id: "cheapest-flights-k-stops",
        title: "Voos Mais Baratos com até K Paradas",
        difficulty: "Médio",
        leetcode: 787,
        fn: "findCheapestPrice",
        params: ["n", "flights", "src", "dst", "k"],
        description: `<p>Há <code>n</code> cidades (de <code>0</code> a <code>n - 1</code>) ligadas por voos <b>dirigidos</b> <code>flights[i] = [from, to, price]</code>.</p>
<p>Retorne o preço mais barato de <code>src</code> até <code>dst</code> com <b>no máximo <code>k</code> paradas</b> (escalas intermediárias). Se não existir rota assim, retorne <code>-1</code>.</p>`,
        examples: [
          { input: "n = 4, flights = [[0,1,100],[1,2,100],[2,0,100],[1,3,600],[2,3,200]], src = 0, dst = 3, k = 1", output: "700", explanation: "0→1→3 custa 700 com 1 parada. 0→1→2→3 custa 400, mas tem 2 paradas." },
          { input: "n = 3, flights = [[0,1,100],[1,2,100],[0,2,500]], src = 0, dst = 2, k = 0", output: "500" },
        ],
        starter: `function findCheapestPrice(n, flights, src, dst, k) {
  
}`,
        tests: [
          { args: [4, [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]], 0, 3, 1], expected: 700 },
          { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 1], expected: 200 },
          { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 0], expected: 500 },
          { args: [3, [[0, 1, 100]], 0, 2, 1], expected: -1 },
          { args: [4, [[0, 1, 1], [0, 2, 5], [1, 2, 1], [2, 3, 1]], 0, 3, 1], expected: 6 },
          { args: [4, [[0, 1, 1], [0, 2, 5], [1, 2, 1], [2, 3, 1]], 0, 3, 2], expected: 3 },
        ],
        hints: [
          "k paradas = no máximo k + 1 voos (arestas). Você precisa do caminho mais barato com um LIMITE de arestas.",
          "Bellman-Ford: depois da rodada i, dist tem o melhor custo usando até i arestas. Faça exatamente k + 1 rodadas.",
          "Em cada rodada, leia de uma CÓPIA (prev) e escreva em dist. Sem isso, uma rodada encadeia vários voos e ignora o limite.",
        ],
        solution: `function findCheapestPrice(n, flights, src, dst, k) {
  let dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  for (let i = 0; i <= k; i++) {
    const prev = dist.slice();
    for (const [u, v, w] of flights) {
      if (prev[u] !== Infinity && prev[u] + w < dist[v]) dist[v] = prev[u] + w;
    }
  }
  return dist[dst] === Infinity ? -1 : dist[dst];
}`,
        explanation: `<p><b>Bellman-Ford limitado</b>. A rodada <code>i</code> estende os caminhos de no máximo <code>i - 1</code> arestas (guardados em <code>prev</code>) com mais uma aresta. A cópia é o detalhe que garante o limite: no penúltimo teste, sem ela, a rodada 1 poderia fazer 0→1 e depois 1→2 na mesma passada. Dijkstra puro erra aqui, porque descarta um caminho mais caro que usa menos paradas e que seria o único válido.</p>`,
        complexity: "Tempo O(k · E) · Espaço O(n)",
      },
      {
        id: "find-city-threshold",
        title: "Cidade com Menos Vizinhos Dentro do Limite",
        difficulty: "Médio",
        leetcode: 1334,
        fn: "findTheCity",
        params: ["n", "edges", "distanceThreshold"],
        description: `<p>Há <code>n</code> cidades (de <code>0</code> a <code>n - 1</code>) e arestas <b>bidirecionais</b> com peso <code>edges[i] = [from, to, weight]</code>.</p>
<p>Retorne a cidade com o <b>menor número</b> de cidades alcançáveis por um caminho de distância <b>no máximo</b> <code>distanceThreshold</code>. Em caso de empate, retorne a cidade de <b>maior número</b>.</p>`,
        examples: [
          { input: "n = 4, edges = [[0,1,3],[1,2,1],[1,3,4],[2,3,1]], distanceThreshold = 4", output: "3", explanation: "As cidades 0 e 3 alcançam 2 cidades cada; o empate vai para a maior, 3." },
          { input: "n = 5, edges = [[0,1,2],[0,4,8],[1,2,3],[1,4,2],[2,3,1],[3,4,1]], distanceThreshold = 2", output: "0" },
        ],
        starter: `function findTheCity(n, edges, distanceThreshold) {
  
}`,
        tests: [
          { args: [4, [[0, 1, 3], [1, 2, 1], [1, 3, 4], [2, 3, 1]], 4], expected: 3 },
          { args: [5, [[0, 1, 2], [0, 4, 8], [1, 2, 3], [1, 4, 2], [2, 3, 1], [3, 4, 1]], 2], expected: 0 },
          { args: [2, [[0, 1, 10]], 5], expected: 1 },
          { args: [3, [[0, 1, 1], [1, 2, 1]], 1], expected: 2 },
          { args: [3, [[0, 1, 1], [1, 2, 1]], 2], expected: 2 },
          { args: [4, [[0, 1, 1], [1, 2, 1], [2, 3, 5]], 2], expected: 3 },
        ],
        hints: [
          "Você precisa da distância mínima entre TODOS os pares de cidades.",
          "n é pequeno (≤ 100): Floyd-Warshall, O(n³), resolve com três loops. Lembre de inicializar d[i][i] = 0 e as arestas nos dois sentidos.",
          "Depois conte, para cada i, quantos j ≠ i têm d[i][j] ≤ limite. Percorra i em ordem crescente e use <= na comparação para o empate favorecer a maior cidade.",
        ],
        solution: `function findTheCity(n, edges, distanceThreshold) {
  const d = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [u, v, w] of edges) {
    d[u][v] = Math.min(d[u][v], w);
    d[v][u] = Math.min(d[v][u], w);
  }
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];

  let best = -1, bestCount = Infinity;
  for (let i = 0; i < n; i++) {
    let count = 0;
    for (let j = 0; j < n; j++) if (j !== i && d[i][j] <= distanceThreshold) count++;
    if (count <= bestCount) {
      bestCount = count;
      best = i;
    }
  }
  return best;
}`,
        explanation: `<p><b>Floyd-Warshall</b> é a escolha natural para "todos os pares" com n pequeno: depois do loop externo em <code>k</code>, <code>d[i][j]</code> considera qualquer caminho que passe pelos nós <code>0..k</code>. No último teste, a cidade 3 só alcança quem está a distância ≤ 2: ninguém, pois a única aresta custa 5. Alternativa: rodar Dijkstra a partir de cada cidade, O(n · E log n).</p>`,
        complexity: "Tempo O(n³) · Espaço O(n²)",
      },
      {
        id: "swim-rising-water",
        title: "Nadar na Água Subindo",
        difficulty: "Difícil",
        leetcode: 778,
        fn: "swimInWater",
        params: ["grid"],
        description: `<p>Você recebe um grid <code>n × n</code> em que <code>grid[i][j]</code> é a elevação da célula (todos os valores são distintos, de <code>0</code> a <code>n² - 1</code>).</p>
<p>A chuva começa e, no tempo <code>t</code>, a água está na altura <code>t</code> em todo lugar. Você pode nadar de uma célula para uma vizinha (4 direções) se <b>ambas</b> tiverem elevação ≤ <code>t</code>; nadar é instantâneo.</p>
<p>Começando em <code>(0, 0)</code>, retorne o menor tempo em que é possível chegar a <code>(n - 1, n - 1)</code>.</p>`,
        examples: [
          { input: "grid = [[0,2],[1,3]]", output: "3", explanation: "Só no tempo 3 a célula de destino fica submersa." },
          { input: "grid = [[0,1,2,3,4],[24,23,22,21,5],[12,13,14,15,16],[11,17,18,19,20],[10,9,8,7,6]]", output: "16" },
        ],
        starter: `function swimInWater(grid) {
  
}`,
        tests: [
          { args: [[[0, 2], [1, 3]]], expected: 3 },
          { args: [[[0, 1, 2, 3, 4], [24, 23, 22, 21, 5], [12, 13, 14, 15, 16], [11, 17, 18, 19, 20], [10, 9, 8, 7, 6]]], expected: 16 },
          { args: [[[0]]], expected: 0 },
          { args: [[[3, 2], [0, 1]]], expected: 3 },
          { args: [[[0, 5, 1], [6, 8, 2], [7, 4, 3]]], expected: 5 },
          { args: [[[0, 8, 7], [1, 6, 5], [2, 3, 4]]], expected: 4 },
        ],
        hints: [
          "O tempo necessário para um caminho é o MAIOR valor de elevação nele. Queremos o caminho cujo máximo é o menor possível.",
          "É o mesmo formato de \"esforço mínimo\": Dijkstra em que o custo combina com max(t, grid[r][c]).",
          "Comece com [grid[0][0], 0, 0] no heap. A primeira vez que o destino sair do heap, o valor retirado é a resposta.",
        ],
        solution: `${MINHEAP}

function swimInWater(grid) {
  const n = grid.length;
  const best = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  best[0][0] = grid[0][0];
  const heap = new MinHeap((a, b) => a[0] - b[0]);
  heap.push([grid[0][0], 0, 0]);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (heap.size()) {
    const [t, r, c] = heap.pop();
    if (r === n - 1 && c === n - 1) return t;
    if (t > best[r][c]) continue;
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue;
      const nt = Math.max(t, grid[nr][nc]);
      if (nt < best[nr][nc]) {
        best[nr][nc] = nt;
        heap.push([nt, nr, nc]);
      }
    }
  }
  return -1;
}`,
        explanation: `<p>Problema de <b>caminho minimax</b>: o custo é o máximo ao longo do caminho, e Dijkstra funciona porque <code>max</code> nunca diminui ao estender. Na prática o heap faz uma "inundação" sempre pela célula mais baixa da fronteira. Outras duas soluções clássicas: <b>Kruskal/Union-Find</b> ativando células em ordem crescente de elevação até origem e destino ficarem no mesmo componente, ou <b>busca binária</b> em t com um BFS de verificação, O(n² log n).</p>`,
        complexity: "Tempo O(n² log n) · Espaço O(n²)",
      },
    ],
  });
})();
