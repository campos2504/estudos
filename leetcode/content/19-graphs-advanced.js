window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "graphs-advanced",
  order: 19,
  title: "Ordenação Topológica & Union-Find",
  level: "Avançado",
  icon: "🧭",
  summary: "Duas ferramentas de grafos: ordenar tarefas com dependências (Kahn / BFS com grau de entrada) e agrupar elementos em componentes conectados (Union-Find).",
  signals: [
    "Tarefas com PRÉ-REQUISITOS / dependências (\"A antes de B\")",
    "Perguntas \"é possível terminar tudo?\" ou \"existe ciclo?\" num grafo DIRIGIDO",
    "Descobrir uma ORDEM a partir de comparações (ex.: dicionário alienígena)",
    "\"Estão conectados?\", \"quantos grupos/componentes?\" num grafo NÃO dirigido",
    "Arestas chegando uma a uma e você precisa saber se a nova fecha um ciclo",
  ],
  lesson: [
    {
      title: "A ideia: dois problemas clássicos de grafo",
      video: "videos/19-graphs-advanced.mp4",
      html: `
        <p>Muitos problemas "disfarçados" são, na verdade, grafos. Dois tipos aparecem o tempo todo em entrevistas:</p>
        <ul>
          <li><b>Dependências</b> (grafo <b>dirigido</b>): "para fazer o curso 1 preciso antes do curso 0". Queremos uma <b>ordem</b> que respeite todas as setas — a <b>ordenação topológica</b>. Ela só existe se o grafo <b>não tem ciclo</b> (é um DAG).</li>
          <li><b>Conectividade</b> (grafo <b>não dirigido</b>): "esses dois nós estão no mesmo grupo?", "quantos grupos existem?". A estrutura ideal é o <b>Union-Find</b> (Disjoint Set Union, DSU).</li>
        </ul>
        <p>Dá para resolver ambos com DFS/BFS comuns, mas essas duas técnicas deixam o código <b>curto, iterativo e difícil de errar</b>.</p>`,
    },
    {
      title: "Algoritmo de Kahn: por que funciona?",
      html: `
        <p>O <b>grau de entrada</b> (<i>in-degree</i>) de um nó é quantas setas chegam nele = quantas dependências ele ainda tem.</p>
        <ol>
          <li>Um nó com in-degree <b>0</b> não depende de ninguém → pode ser feito <b>agora</b>. Coloque todos eles numa fila.</li>
          <li>Ao "fazer" um nó, removemos suas setas de saída: cada vizinho perde uma dependência (<code>indeg[v]--</code>).</li>
          <li>Quem chegar a 0 entra na fila. Repita até a fila esvaziar.</li>
        </ol>
        <p><b>Detecção de ciclo de graça:</b> nós dentro de um ciclo dependem uns dos outros, então o in-degree deles <b>nunca</b> chega a 0. Se no final
        <code>ordem.length &lt; n</code>, existe ciclo.</p>`,
    },
    { title: "Veja funcionando: Kahn", demo: "kahn" },
    {
      title: "Template: ordenação topológica (Kahn)",
      html: `<p>Monte a lista de adjacência e o array de in-degree, depois faça um BFS começando pelos nós sem dependência.</p>`,
      code: `function topoSort(n, edges) {          // edges: [u, v] = "u antes de v"
  const adj = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (const [u, v] of edges) {
    adj[u].push(v);
    indeg[v]++;
  }
  const queue = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);

  const order = [];
  while (queue.length) {
    const u = queue.shift();
    order.push(u);
    for (const v of adj[u]) {
      indeg[v]--;
      if (indeg[v] === 0) queue.push(v);
    }
  }
  return order.length === n ? order : []; // [] → havia ciclo
}`,
    },
    {
      title: "Union-Find: a ideia",
      html: `
        <p>Cada grupo é uma <b>árvore</b> e é identificado pela sua <b>raiz</b> (o "representante"). Guardamos só um array <code>parent</code>:</p>
        <ul>
          <li><code>find(x)</code>: sobe por <code>parent</code> até a raiz. Dois nós estão no mesmo grupo ⇔ têm a mesma raiz.</li>
          <li><code>union(a, b)</code>: acha as raízes e pendura uma na outra.</li>
        </ul>
        <p>Duas otimizações deixam tudo praticamente <b>O(1)</b> (tecnicamente O(α(n)), a inversa de Ackermann, ≤ 4 na prática):</p>
        <ul>
          <li><b>Path compression</b>: durante o <code>find</code>, cada nó do caminho passa a apontar <b>direto para a raiz</b>.</li>
          <li><b>Union by rank</b>: pendure a árvore <b>mais baixa</b> embaixo da mais alta, para as árvores não virarem "listas".</li>
        </ul>
        <p>Bônus: se <code>union(a, b)</code> descobre que <code>a</code> e <code>b</code> <b>já têm a mesma raiz</b>, a aresta a–b fecha um <b>ciclo</b>.</p>`,
    },
    { title: "Veja funcionando: Union-Find", demo: "union-find" },
    {
      title: "Template: Union-Find",
      html: `<p><code>union</code> retorna <code>false</code> quando os dois já estavam juntos (útil para detectar ciclos e contar componentes).</p>`,
      code: `function makeUnionFind(n) {
  const parent = Array.from({ length: n }, (_, i) => i); // cada um é sua própria raiz
  const rank = new Array(n).fill(0);                     // "altura" aproximada da árvore

  function find(x) {
    if (parent[x] !== x) parent[x] = find(parent[x]);    // path compression
    return parent[x];
  }

  function union(a, b) {
    const ra = find(a), rb = find(b);
    if (ra === rb) return false;                         // já conectados → ciclo!
    if (rank[ra] < rank[rb]) parent[ra] = rb;            // union by rank
    else if (rank[ra] > rank[rb]) parent[rb] = ra;
    else { parent[rb] = ra; rank[ra]++; }
    return true;
  }

  return { find, union };
}

// Contar componentes: comece com n e subtraia 1 a cada union bem-sucedido.`,
    },
    {
      title: "Qual usar? Variações",
      html: `
        <ul>
          <li><b>Grafo dirigido + ordem/ciclo</b> → Kahn. (Alternativa: DFS com 3 cores — branco/cinza/preto; achar um nó <i>cinza</i> = ciclo.)</li>
          <li><b>Grafo não dirigido + conectividade/ciclo</b> → Union-Find. Não funciona para ciclos em grafos <i>dirigidos</i>!</li>
          <li><b>O grafo não é dado pronto</b>: em "Alien Dictionary" você <b>constrói</b> as arestas comparando palavras vizinhas; em problemas de contas/e-mails você une elementos que compartilham algo.</li>
          <li><b>Ordem única?</b> A ordem topológica é única exatamente quando, a cada passo, a fila tem <b>só um</b> nó.</li>
        </ul>`,
    },
    {
      title: "Armadilhas comuns + complexidade",
      html: `
        <ul>
          <li>Inverter a direção da aresta: em <code>[a, b]</code> de Course Schedule, <b>b</b> é pré-requisito de <b>a</b> → seta <code>b → a</code>.</li>
          <li>Esquecer nós <b>isolados</b> (sem arestas): eles também têm in-degree 0 e contam como componente.</li>
          <li>Comparar <code>parent[a] === parent[b]</code> em vez de <code>find(a) === find(b)</code>.</li>
          <li>Em Union-Find, fazer <code>parent[a] = b</code> (nós) em vez de <code>parent[raizA] = raizB</code> (raízes).</li>
          <li><code>queue.shift()</code> é O(n) em JS; para grafos enormes use um índice <code>head</code> em vez de <code>shift</code>.</li>
        </ul>
        <p><b>Complexidade:</b> Kahn O(V + E) tempo e espaço. Union-Find: O(E · α(V)) ≈ O(E) tempo, O(V) espaço.</p>`,
    },
  ],
  demos: [
    {
      id: "kahn",
      title: "Kahn: ordenando 6 tarefas com dependências",
      frames: function () {
        const n = 6;
        const edges = [[5, 2], [5, 0], [4, 0], [4, 1], [2, 3], [3, 1]];
        const adj = Array.from({ length: n }, () => []);
        const indeg = new Array(n).fill(0);
        for (const [u, v] of edges) {
          adj[u].push(v);
          indeg[v]++;
        }
        const arestas = edges.map(([u, v]) => u + "→" + v);
        const F = [];
        F.push({
          kind: "array",
          array: indeg.slice(),
          aux: [{ label: "arestas", items: arestas }],
          note: "Cada posição <b>i</b> guarda o <b>in-degree</b> do nó i (quantas setas chegam nele). Ex.: o nó 0 recebe 5→0 e 4→0, então indeg[0] = 2.",
        });
        const queue = [];
        for (let i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
        const order = [];
        F.push({
          kind: "array",
          array: indeg.slice(),
          highlight: queue.slice(),
          aux: [{ label: "fila", items: queue.slice() }, { label: "ordem", items: [] }],
          note: `Nós com in-degree 0 não dependem de ninguém: <b>${queue.join(" e ")}</b> entram na fila.`,
        });
        while (queue.length) {
          const u = queue.shift();
          order.push(u);
          F.push({
            kind: "array",
            array: indeg.slice(),
            pointers: { atual: u },
            done: order.slice(),
            aux: [{ label: "fila", items: queue.slice() }, { label: "ordem", items: order.slice() }],
            note: `Tira <b>${u}</b> da fila e coloca na ordem. Agora "apagamos" as setas que saem de ${u}${adj[u].length ? ": " + adj[u].map((v) => u + "→" + v).join(", ") : " (não há nenhuma)"}.`,
          });
          for (const v of adj[u]) {
            indeg[v]--;
            const liberou = indeg[v] === 0;
            if (liberou) queue.push(v);
            F.push({
              kind: "array",
              array: indeg.slice(),
              pointers: { atual: u, viz: v },
              highlight: [v],
              done: order.slice(),
              vars: { aresta: u + "→" + v },
              aux: [{ label: "fila", items: queue.slice() }, { label: "ordem", items: order.slice() }],
              note: liberou
                ? `indeg[${v}] caiu para <b>0</b> → ${v} não tem mais dependências pendentes e entra na fila.`
                : `indeg[${v}] caiu para ${indeg[v]} → ${v} ainda espera outra dependência.`,
            });
          }
        }
        F.push({
          kind: "array",
          array: indeg.slice(),
          done: order.slice(),
          aux: [{ label: "ordem", items: order.slice() }],
          note: `Fila vazia. A ordem tem ${order.length} = n nós → <b>não há ciclo</b> e [${order.join(", ")}] respeita todas as setas. Se sobrasse algum nó com in-degree &gt; 0, ele estaria preso num ciclo.`,
        });
        return F;
      },
    },
    {
      id: "union-find",
      title: "Union-Find: unindo nós e detectando um ciclo",
      frames: function () {
        const n = 6;
        const parent = Array.from({ length: n }, (_, i) => i);
        const rank = new Array(n).fill(0);
        const ops = [[0, 1], [2, 3], [1, 3], [4, 5], [0, 3]];
        const F = [];
        const rankChips = () => [{ label: "rank", items: rank.map((r, i) => i + ":" + r) }];
        let comps = n;
        F.push({
          kind: "array",
          array: parent.slice(),
          aux: rankChips(),
          vars: { componentes: comps },
          note: "O array é <b>parent</b>. No início cada nó é pai de si mesmo: 6 grupos separados.",
        });
        let compressions = [];
        function find(x) {
          if (parent[x] !== x) {
            const old = parent[x];
            const root = find(parent[x]);
            if (root !== old) compressions.push(x);
            parent[x] = root;
          }
          return parent[x];
        }
        for (const [a, b] of ops) {
          compressions = [];
          const ra = find(a);
          const rb = find(b);
          let note = `union(${a}, ${b}): find(${a}) = <b>${ra}</b>, find(${b}) = <b>${rb}</b>. `;
          if (compressions.length) note += `(Path compression: ${compressions.join(", ")} passou a apontar direto para a raiz.) `;
          if (ra === rb) {
            F.push({
              kind: "array",
              array: parent.slice(),
              pointers: { a, b },
              highlight: [a, b],
              aux: rankChips(),
              vars: { componentes: comps },
              note: note + `Mesma raiz! ${a} e ${b} já estavam conectados → a aresta ${a}–${b} <b>fecha um ciclo</b>. union retorna false.`,
            });
            continue;
          }
          if (rank[ra] < rank[rb]) {
            parent[ra] = rb;
            note += `rank[${ra}] &lt; rank[${rb}] → pendura ${ra} embaixo de ${rb}.`;
          } else if (rank[ra] > rank[rb]) {
            parent[rb] = ra;
            note += `rank[${ra}] &gt; rank[${rb}] → pendura ${rb} embaixo de ${ra}.`;
          } else {
            parent[rb] = ra;
            rank[ra]++;
            note += `Ranks iguais → pendura ${rb} embaixo de ${ra} e rank[${ra}] sobe para ${rank[ra]}.`;
          }
          comps--;
          F.push({
            kind: "array",
            array: parent.slice(),
            pointers: { a, b },
            highlight: [ra, rb],
            aux: rankChips(),
            vars: { componentes: comps },
            note,
          });
        }
        F.push({
          kind: "array",
          array: parent.slice(),
          aux: rankChips(),
          vars: { componentes: comps },
          note: `Fim: ${comps} componentes ({0,1,2,3} e {4,5}). Cada union bem-sucedido reduziu a contagem em 1.`,
        });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "find-if-path-exists",
      title: "Existe Caminho no Grafo?",
      difficulty: "Fácil",
      leetcode: 1971,
      fn: "validPath",
      params: ["n", "edges", "source", "destination"],
      description: `<p>Há um grafo <b>não dirigido</b> com <code>n</code> vértices numerados de <code>0</code> a <code>n - 1</code>. As arestas são dadas em <code>edges</code>, onde <code>edges[i] = [u, v]</code>.</p>
<p>Retorne <code>true</code> se existe um caminho de <code>source</code> até <code>destination</code>, ou <code>false</code> caso contrário. Resolva com <b>Union-Find</b>.</p>`,
      examples: [
        { input: "n = 3, edges = [[0,1],[1,2],[2,0]], source = 0, destination = 2", output: "true" },
        { input: "n = 6, edges = [[0,1],[0,2],[3,5],[5,4],[4,3]], source = 0, destination = 5", output: "false", explanation: "0 está no grupo {0,1,2} e 5 no grupo {3,4,5}." },
      ],
      starter: `function validPath(n, edges, source, destination) {
  
}`,
      tests: [
        { args: [3, [[0, 1], [1, 2], [2, 0]], 0, 2], expected: true },
        { args: [6, [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], 0, 5], expected: false },
        { args: [1, [], 0, 0], expected: true },
        { args: [2, [], 0, 1], expected: false },
        { args: [4, [[0, 1], [2, 3], [1, 2]], 0, 3], expected: true },
        { args: [5, [[0, 4], [1, 2]], 4, 0], expected: true },
      ],
      hints: [
        "Existe caminho entre dois nós ⇔ eles estão no mesmo componente conectado.",
        "Faça union(u, v) para cada aresta.",
        "No fim, responda find(source) === find(destination).",
      ],
      solution: `function validPath(n, edges, source, destination) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const rank = new Array(n).fill(0);
  const find = (x) => {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  const union = (a, b) => {
    const ra = find(a), rb = find(b);
    if (ra === rb) return;
    if (rank[ra] < rank[rb]) parent[ra] = rb;
    else if (rank[ra] > rank[rb]) parent[rb] = ra;
    else { parent[rb] = ra; rank[ra]++; }
  };
  for (const [u, v] of edges) union(u, v);
  return find(source) === find(destination);
}`,
      explanation: `<p>Aplicação direta do template: cada aresta junta dois grupos. Depois de processar tudo, dois nós estão conectados exatamente quando têm a <b>mesma raiz</b>. (BFS/DFS a partir de <code>source</code> também resolve, mas o Union-Find dispensa montar a lista de adjacência.)</p>`,
      complexity: "Tempo O((V + E) · α(V)) ≈ O(V + E) · Espaço O(V)",
    },
    {
      id: "number-connected-components",
      title: "Número de Componentes Conectados",
      difficulty: "Médio",
      leetcode: 323,
      fn: "countComponents",
      params: ["n", "edges"],
      description: `<p>Você tem um grafo <b>não dirigido</b> com <code>n</code> nós (de <code>0</code> a <code>n - 1</code>) e uma lista <code>edges</code> onde <code>edges[i] = [a, b]</code> indica uma aresta entre <code>a</code> e <code>b</code>.</p>
<p>Retorne o <b>número de componentes conectados</b> do grafo.</p>`,
      examples: [
        { input: "n = 5, edges = [[0,1],[1,2],[3,4]]", output: "2", explanation: "Grupos {0,1,2} e {3,4}." },
        { input: "n = 5, edges = [[0,1],[1,2],[2,3],[3,4]]", output: "1" },
      ],
      starter: `function countComponents(n, edges) {
  
}`,
      tests: [
        { args: [5, [[0, 1], [1, 2], [3, 4]]], expected: 2 },
        { args: [5, [[0, 1], [1, 2], [2, 3], [3, 4]]], expected: 1 },
        { args: [1, []], expected: 1 },
        { args: [4, []], expected: 4 },
        { args: [6, [[0, 1], [2, 3], [1, 0], [4, 5], [5, 4]]], expected: 3 },
        { args: [3, [[0, 1], [1, 2], [2, 0]]], expected: 1 },
      ],
      hints: [
        "Comece supondo n componentes (cada nó sozinho).",
        "Cada union que junta dois grupos DIFERENTES reduz o número de componentes em 1.",
        "Se as raízes já são iguais (aresta repetida ou ciclo), não desconte nada.",
      ],
      solution: `function countComponents(n, edges) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const rank = new Array(n).fill(0);
  const find = (x) => {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  let count = n;
  for (const [a, b] of edges) {
    const ra = find(a), rb = find(b);
    if (ra === rb) continue;
    if (rank[ra] < rank[rb]) parent[ra] = rb;
    else if (rank[ra] > rank[rb]) parent[rb] = ra;
    else { parent[rb] = ra; rank[ra]++; }
    count--;
  }
  return count;
}`,
      explanation: `<p>O truque de contagem do Union-Find: <code>componentes = n − (número de unions bem-sucedidos)</code>. Arestas repetidas ou que fecham ciclo encontram a mesma raiz e são ignoradas, então não estragam a conta.</p>`,
      complexity: "Tempo O((V + E) · α(V)) · Espaço O(V)",
    },
    {
      id: "course-schedule",
      title: "Grade de Cursos",
      difficulty: "Médio",
      leetcode: 207,
      fn: "canFinish",
      params: ["numCourses", "prerequisites"],
      description: `<p>Há <code>numCourses</code> cursos, numerados de <code>0</code> a <code>numCourses - 1</code>. Em <code>prerequisites[i] = [a, b]</code>, você precisa fazer o curso <code>b</code> <b>antes</b> do curso <code>a</code>.</p>
<p>Retorne <code>true</code> se for possível concluir todos os cursos, ou <code>false</code> caso contrário.</p>`,
      examples: [
        { input: "numCourses = 2, prerequisites = [[1,0]]", output: "true", explanation: "Faça 0 e depois 1." },
        { input: "numCourses = 2, prerequisites = [[1,0],[0,1]]", output: "false", explanation: "0 depende de 1 e 1 depende de 0: ciclo." },
      ],
      starter: `function canFinish(numCourses, prerequisites) {
  
}`,
      tests: [
        { args: [2, [[1, 0]]], expected: true },
        { args: [2, [[1, 0], [0, 1]]], expected: false },
        { args: [1, []], expected: true },
        { args: [3, [[0, 1], [1, 2], [2, 0]]], expected: false },
        { args: [5, [[1, 0], [2, 1], [3, 2], [4, 3]]], expected: true },
        { args: [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], expected: true },
        { args: [4, [[1, 0], [2, 1], [3, 2], [1, 3]]], expected: false },
      ],
      hints: [
        "Modele como grafo dirigido: [a, b] vira a seta b → a (b vem antes).",
        "É possível concluir tudo ⇔ o grafo não tem ciclo.",
        "Rode Kahn e verifique se TODOS os cursos foram processados.",
      ],
      solution: `function canFinish(numCourses, prerequisites) {
  const adj = Array.from({ length: numCourses }, () => []);
  const indeg = new Array(numCourses).fill(0);
  for (const [a, b] of prerequisites) {
    adj[b].push(a);
    indeg[a]++;
  }
  const queue = [];
  for (let i = 0; i < numCourses; i++) if (indeg[i] === 0) queue.push(i);
  let done = 0;
  while (queue.length) {
    const u = queue.shift();
    done++;
    for (const v of adj[u]) {
      if (--indeg[v] === 0) queue.push(v);
    }
  }
  return done === numCourses;
}`,
      explanation: `<p>Kahn "executa" os cursos na ordem em que ficam liberados. Cursos presos num ciclo nunca chegam a in-degree 0, então <code>done</code> fica menor que <code>numCourses</code>. Note que aqui nem precisamos guardar a ordem — só contar.</p>`,
      complexity: "Tempo O(V + E) · Espaço O(V + E)",
    },
    {
      id: "redundant-connection",
      title: "Conexão Redundante",
      difficulty: "Médio",
      leetcode: 684,
      fn: "findRedundantConnection",
      params: ["edges"],
      description: `<p>Uma árvore com <code>n</code> nós (rotulados de <code>1</code> a <code>n</code>) recebeu <b>uma aresta extra</b>. O grafo resultante é dado em <code>edges</code>, onde <code>edges[i] = [a, b]</code> é uma aresta não dirigida.</p>
<p>Retorne a aresta que pode ser removida para o grafo voltar a ser uma árvore. Se houver várias respostas, retorne a que aparece <b>por último</b> em <code>edges</code>.</p>`,
      examples: [
        { input: "edges = [[1,2],[1,3],[2,3]]", output: "[2,3]" },
        { input: "edges = [[1,2],[2,3],[3,4],[1,4],[1,5]]", output: "[1,4]" },
      ],
      starter: `function findRedundantConnection(edges) {
  
}`,
      tests: [
        { args: [[[1, 2], [1, 3], [2, 3]]], expected: [2, 3] },
        { args: [[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]], expected: [1, 4] },
        { args: [[[1, 2], [2, 3], [3, 1]]], expected: [3, 1] },
        { args: [[[3, 4], [1, 2], [2, 4], [3, 5], [2, 5]]], expected: [2, 5] },
        { args: [[[1, 4], [3, 4], [1, 3], [1, 2], [4, 5]]], expected: [1, 3] },
      ],
      hints: [
        "Adicione as arestas uma a uma num Union-Find.",
        "A primeira aresta cujos dois nós JÁ estão no mesmo grupo fecha o único ciclo.",
        "Como só existe um ciclo, essa aresta também é a última dele na lista — é a resposta.",
      ],
      solution: `function findRedundantConnection(edges) {
  const n = edges.length;
  const parent = Array.from({ length: n + 1 }, (_, i) => i);
  const rank = new Array(n + 1).fill(0);
  const find = (x) => {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  for (const [a, b] of edges) {
    const ra = find(a), rb = find(b);
    if (ra === rb) return [a, b];
    if (rank[ra] < rank[rb]) parent[ra] = rb;
    else if (rank[ra] > rank[rb]) parent[rb] = ra;
    else { parent[rb] = ra; rank[ra]++; }
  }
  return [];
}`,
      explanation: `<p>É o "bônus" do Union-Find: <code>union</code> que encontra a mesma raiz indica ciclo. Todas as arestas do ciclo são candidatas, e a que o fecha durante a leitura é justamente a que aparece por último entre elas. Os nós vão de 1 a n, por isso o array tem tamanho <code>n + 1</code>.</p>`,
      complexity: "Tempo O(n · α(n)) · Espaço O(n)",
    },
    {
      id: "course-schedule-ii",
      title: "Grade de Cursos II",
      difficulty: "Médio",
      leetcode: 210,
      fn: "findOrder",
      params: ["numCourses", "prerequisites"],
      description: `<p>Mesmo cenário de "Grade de Cursos": em <code>prerequisites[i] = [a, b]</code>, o curso <code>b</code> deve ser feito antes de <code>a</code>.</p>
<p>Retorne uma <b>ordem</b> em que é possível fazer todos os cursos. Se for impossível, retorne <code>[]</code>.</p>
<p><i>Observação: no LeetCode qualquer ordem válida é aceita. Aqui os testes foram escolhidos para que a ordem seja <b>única</b> (ou impossível).</i></p>`,
      examples: [
        { input: "numCourses = 2, prerequisites = [[1,0]]", output: "[0,1]" },
        { input: "numCourses = 3, prerequisites = [[0,1],[1,2]]", output: "[2,1,0]" },
      ],
      starter: `function findOrder(numCourses, prerequisites) {
  
}`,
      // Todos os testes têm ordem topológica ÚNICA (cadeia) ou nenhuma ([]), para não haver ambiguidade.
      tests: [
        { args: [2, [[1, 0]]], expected: [0, 1] },
        { args: [1, []], expected: [0] },
        { args: [4, [[1, 0], [2, 1], [3, 2]]], expected: [0, 1, 2, 3] },
        { args: [2, [[1, 0], [0, 1]]], expected: [] },
        { args: [3, [[0, 1], [1, 2]]], expected: [2, 1, 0] },
        { args: [3, [[1, 0], [2, 0], [2, 1]]], expected: [0, 1, 2] },
        { args: [4, [[1, 0], [2, 1], [3, 2], [1, 3]]], expected: [] },
      ],
      hints: [
        "É o Course Schedule, mas agora guarde a ordem em que os cursos saem da fila.",
        "Seta b → a para cada [a, b]; comece pelos cursos com in-degree 0.",
        "Se a ordem final tiver menos que numCourses elementos, houve ciclo → retorne [].",
      ],
      solution: `function findOrder(numCourses, prerequisites) {
  const adj = Array.from({ length: numCourses }, () => []);
  const indeg = new Array(numCourses).fill(0);
  for (const [a, b] of prerequisites) {
    adj[b].push(a);
    indeg[a]++;
  }
  const queue = [];
  for (let i = 0; i < numCourses; i++) if (indeg[i] === 0) queue.push(i);
  const order = [];
  while (queue.length) {
    const u = queue.shift();
    order.push(u);
    for (const v of adj[u]) {
      if (--indeg[v] === 0) queue.push(v);
    }
  }
  return order.length === numCourses ? order : [];
}`,
      explanation: `<p>O template de Kahn literalmente: a ordem em que os nós saem da fila é uma ordenação topológica. A checagem <code>order.length === numCourses</code> detecta ciclos.</p>`,
      complexity: "Tempo O(V + E) · Espaço O(V + E)",
    },
    {
      id: "alien-dictionary",
      title: "Dicionário Alienígena",
      difficulty: "Difícil",
      leetcode: 269,
      fn: "alienOrder",
      params: ["words"],
      description: `<p>Uma língua alienígena usa letras do alfabeto latino, mas numa <b>ordem desconhecida</b>. Você recebe <code>words</code>, uma lista de palavras <b>ordenadas lexicograficamente</b> segundo essa língua.</p>
<p>Retorne uma string com as letras únicas na ordem da língua. Se a lista for inconsistente (impossível), retorne <code>""</code>.</p>
<p><i>Observação: os testes daqui têm sempre uma ordem <b>única</b> (ou nenhuma).</i></p>`,
      examples: [
        { input: 'words = ["wrt","wrf","er","ett","rftt"]', output: '"wertf"' },
        { input: 'words = ["z","x","z"]', output: '""', explanation: "z antes de x e x antes de z: contradição." },
      ],
      starter: `function alienOrder(words) {
  
}`,
      // Testes escolhidos para que a ordem seja ÚNICA (todas as letras numa cadeia) ou inválida ("").
      tests: [
        { args: [["wrt", "wrf", "er", "ett", "rftt"]], expected: "wertf" },
        { args: [["z", "x"]], expected: "zx" },
        { args: [["z", "x", "z"]], expected: "" },
        { args: [["abc", "ab"]], expected: "" },
        { args: [["z", "z"]], expected: "z" },
        { args: [["ba", "bc", "ac", "cab"]], expected: "bac" },
      ],
      hints: [
        "Compare cada par de palavras VIZINHAS: o primeiro caractere diferente dá uma aresta (letra de cima → letra de baixo).",
        "Caso inválido sutil: se a palavra de cima é maior e a de baixo é prefixo dela (\"abc\" antes de \"ab\"), retorne \"\".",
        "Registre TODAS as letras como nós (mesmo sem arestas) e rode Kahn. Se nem todas forem processadas, há ciclo → \"\".",
      ],
      solution: `function alienOrder(words) {
  const adj = new Map();
  const indeg = new Map();
  for (const w of words) {
    for (const c of w) {
      if (!adj.has(c)) { adj.set(c, new Set()); indeg.set(c, 0); }
    }
  }
  for (let i = 0; i + 1 < words.length; i++) {
    const a = words[i], b = words[i + 1];
    if (a.length > b.length && a.startsWith(b)) return "";
    for (let j = 0; j < Math.min(a.length, b.length); j++) {
      if (a[j] !== b[j]) {
        if (!adj.get(a[j]).has(b[j])) {
          adj.get(a[j]).add(b[j]);
          indeg.set(b[j], indeg.get(b[j]) + 1);
        }
        break; // só a PRIMEIRA diferença importa
      }
    }
  }
  const queue = [];
  for (const [c, d] of indeg) if (d === 0) queue.push(c);
  let out = "";
  while (queue.length) {
    const c = queue.shift();
    out += c;
    for (const nx of adj.get(c)) {
      indeg.set(nx, indeg.get(nx) - 1);
      if (indeg.get(nx) === 0) queue.push(nx);
    }
  }
  return out.length === adj.size ? out : "";
}`,
      explanation: `<p>O difícil aqui é <b>construir o grafo</b>; depois é Kahn puro. Em palavras ordenadas, só a primeira posição em que duas vizinhas diferem diz algo ("t vem antes de f"). Usamos <code>Set</code> para não contar a mesma aresta duas vezes no in-degree. Ciclo (contradição) ou prefixo fora de ordem → <code>""</code>.</p>`,
      complexity: "Tempo O(C) onde C = total de caracteres · Espaço O(1) (no máximo 26 letras e 26² arestas)",
    },
  ],
});
