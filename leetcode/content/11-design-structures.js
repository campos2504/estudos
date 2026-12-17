window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "design-structures",
  order: 11,
  title: "Design de Estruturas (LRU e cia.)",
  level: "Intermediário",
  icon: "▦",
  summary: "Combinar estruturas simples (hashmap, lista duplamente ligada, array, busca binária) para que cada operação de uma classe atinja o custo pedido, quase sempre O(1) ou O(log n).",
  signals: [
    "O enunciado pede para implementar uma classe com vários métodos",
    "Cada operação precisa ser O(1) (ou \"em média O(1)\")",
    "Política de remoção: menos recentemente usado (LRU), menos frequente (LFU)",
    "Consultas \"o valor mais recente até o instante t\"",
    "Histórico com voltar/avançar, feed com os N itens mais recentes",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/11-design-structures.mp4",
      html: `
        <p>Problemas de design dão uma lista de operações e um custo-alvo para cada uma. Raramente uma única estrutura atende a tudo; a técnica é <b>compor</b> estruturas, cada uma responsável por uma parte do trabalho.</p>
        <table>
          <tr><th>Estrutura</th><th>É boa em</th><th>É ruim em</th></tr>
          <tr><td>Hashmap</td><td>achar por chave em O(1)</td><td>ordem, mínimo/máximo</td></tr>
          <tr><td>Lista duplamente ligada</td><td>remover/inserir um nó conhecido em O(1), manter ordem</td><td>achar um nó (O(n))</td></tr>
          <tr><td>Array</td><td>acesso por índice, sorteio uniforme, remover do fim</td><td>remover do meio</td></tr>
          <tr><td>Array ordenado</td><td>busca binária O(log n)</td><td>inserir no meio</td></tr>
          <tr><td>Heap</td><td>mínimo/máximo O(log n)</td><td>busca e remoção arbitrária</td></tr>
        </table>
        <p>A combinação certa cobre os pontos fracos de cada peça. O exemplo clássico: hashmap (achar) + lista duplamente ligada (reordenar e remover) = <b>LRU Cache</b> com tudo em O(1).</p>`,
    },
    {
      title: "Pense em invariantes",
      html: `
        <p>Antes de escrever código, escreva o que deve ser <b>sempre verdade</b> entre duas chamadas quaisquer. Cada método assume o invariante na entrada e precisa restaurá-lo na saída.</p>
        <p>Para o LRU:</p>
        <ul>
          <li>Toda chave do hashmap aponta para exatamente um nó da lista, e vice-versa.</li>
          <li>A lista está ordenada do <b>mais recente</b> (logo após <code>head</code>) ao <b>menos recente</b> (logo antes de <code>tail</code>).</li>
          <li>O número de nós nunca passa da capacidade.</li>
        </ul>
        <p>Com isso, cada operação vira uma pergunta simples: "o que eu preciso mudar para o invariante continuar valendo?". <code>get</code> que acerta → move o nó para a frente. <code>put</code> de chave nova → insere na frente e, se estourou, remove o último <b>da lista e do mapa</b>. Bugs de design quase sempre são um invariante esquecido em um dos métodos.</p>`,
    },
    {
      title: "LRU: por que hashmap + lista duplamente ligada",
      html: `
        <p>Um cache LRU precisa de três coisas em O(1):</p>
        <ol>
          <li><b>Achar</b> o valor de uma chave → hashmap <code>chave → nó</code>.</li>
          <li><b>Marcar como recente</b> uma chave qualquer → mover o nó para a frente. Exige remover do meio, por isso a lista é <b>duplamente</b> ligada: com <code>prev</code> e <code>next</code>, um nó se desliga sozinho.</li>
          <li><b>Remover o menos recente</b> → é o nó antes de <code>tail</code>. O nó guarda a própria <b>chave</b> para que possamos apagá-la também do hashmap.</li>
        </ol>
        <p><b>Sentinelas</b>: <code>head</code> e <code>tail</code> são nós falsos que nunca saem da lista. Com eles, todo nó real tem <code>prev</code> e <code>next</code> não nulos e não existe caso especial para lista vazia, primeiro ou último nó.</p>`,
    },
    { title: "Veja funcionando: LRU com capacidade 3", demo: "lru" },
    {
      title: "Template: lista duplamente ligada com sentinelas",
      html: `<p>Duas operações primitivas — <code>remove(node)</code> e <code>addFront(node)</code> — bastam para todo o resto. "Mover para a frente" é <code>remove</code> seguido de <code>addFront</code>.</p>`,
      code: `class Node {
  constructor(key, val) {
    this.key = key; this.val = val;
    this.prev = null; this.next = null;
  }
}

class LRUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.map = new Map();            // chave -> nó
    this.head = new Node(0, 0);      // sentinela: depois dele vem o mais recente
    this.tail = new Node(0, 0);      // sentinela: antes dele vem o menos recente
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }
  addFront(node) {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next.prev = node;
    this.head.next = node;
  }
  get(key) {
    const node = this.map.get(key);
    if (!node) return -1;
    this.remove(node);
    this.addFront(node);
    return node.val;
  }
  put(key, value) {
    if (this.map.has(key)) this.remove(this.map.get(key));
    const node = new Node(key, value);
    this.map.set(key, node);
    this.addFront(node);
    if (this.map.size > this.cap) {
      const lru = this.tail.prev;
      this.remove(lru);
      this.map.delete(lru.key);
    }
  }
}`,
    },
    {
      title: "Atalho em JS: Map preserva a ordem de inserção",
      html: `
        <p>O <code>Map</code> do JavaScript itera as chaves na <b>ordem em que foram inseridas</b>, e <code>delete</code> + <code>set</code> move uma chave para o fim. Ou seja, um <code>Map</code> já é, por dentro, um hashmap combinado com uma lista ordenada.</p>
        <p>Isso gera um LRU de poucas linhas, perfeitamente válido em JS. Ainda assim, aprenda a versão com lista: em entrevistas costumam pedir explicitamente, outras linguagens nem sempre têm esse atalho, e variações como o LFU exigem a mesma ideia de remover e inserir nós em O(1).</p>`,
      code: `class LRUCache {
  constructor(capacity) { this.cap = capacity; this.map = new Map(); }
  get(key) {
    if (!this.map.has(key)) return -1;
    const v = this.map.get(key);
    this.map.delete(key);           // move para o fim = mais recente
    this.map.set(key, v);
    return v;
  }
  put(key, value) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.cap) {
      this.map.delete(this.map.keys().next().value); // primeira chave = menos recente
    }
  }
}`,
    },
    { title: "Veja funcionando: busca binária sobre timestamps", demo: "timemap" },
    {
      title: "Busca binária sobre timestamps e outros truques",
      html: `
        <p>Quando as inserções chegam com <b>tempo crescente</b>, a lista de cada chave já nasce ordenada: basta <code>push</code>. A consulta "último valor com tempo <code>&lt;= t</code>" é uma busca binária pelo <b>último índice que satisfaz a condição</b>.</p>
        <p>Outros truques recorrentes:</p>
        <ul>
          <li><b>Remover do meio de um array em O(1)</b>: troque o elemento com o último e faça <code>pop</code>. A ordem se perde, mas para sorteio uniforme ela não importa. Um hashmap <code>valor → índice</code> diz onde o elemento está (e precisa ser atualizado para o que foi movido).</li>
          <li><b>Hash na mão</b>: um array de <i>buckets</i>; a chave vai para o bucket <code>key % B</code> e colisões ficam numa lista dentro do bucket (encadeamento).</li>
          <li><b>Histórico com desfazer/refazer</b>: um array com um cursor; uma nova ação descarta tudo à frente do cursor.</li>
          <li><b>Os N mais recentes de várias fontes</b>: cada fonte já está ordenada por tempo; junte só as últimas N de cada uma (ou faça um k-way merge com heap).</li>
        </ul>`,
      code: `// último índice i com arr[i].time <= t; -1 se não existir
function ultimoAte(arr, t) {
  let lo = 0, hi = arr.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid].time <= t) { ans = mid; lo = mid + 1; }  // serve; tenta mais à direita
    else hi = mid - 1;
  }
  return ans;
}`,
    },
    {
      title: "Armadilhas comuns",
      html: `
        <ul>
          <li>Atualizar uma estrutura e esquecer a outra: remover o nó da lista mas não do hashmap (ou o contrário). Revise cada método contra o invariante.</li>
          <li>No LRU, <code>put</code> de uma chave <b>existente</b> também conta como uso e não deve causar despejo.</li>
          <li>No "trocar com o último", atualizar o índice do elemento movido <b>antes</b> de apagar o removido — e lembrar do caso em que o removido <b>é</b> o último.</li>
          <li>Esquecer o nó guardar a própria <b>chave</b>: sem ela, ao despejar o último da lista, você não sabe o que apagar do mapa.</li>
          <li>Comparar timestamps com <code>&lt;</code> quando o enunciado diz <code>&lt;=</code>.</li>
          <li>Usar objeto comum (<code>{}</code>) como mapa com chaves numéricas: elas viram strings e a ordem de iteração é a numérica, não a de inserção. Prefira <code>Map</code>.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(1) por operação (hashmap + lista) ou O(log n) (busca binária/heap); espaço O(n) para os itens armazenados.</p>`,
    },
  ],
  demos: [
    {
      id: "lru",
      title: "LRU Cache com capacidade 3",
      frames: function () {
        const cap = 3;
        const map = new Map(); // ordem de inserção: o primeiro é o menos recente
        const F = [];
        const list = () => [...map.entries()].reverse().map(([k, v]) => `${k}:${v}`);
        const aux = () => [{ label: "Hashmap (chave → nó)", items: [...map.keys()].sort((a, b) => a - b).map((k) => `${k} → nó ${k}`) }];
        const frame = (highlight, vars, note) =>
          F.push({ kind: "array", array: list(), pointers: map.size ? { MRU: 0, LRU: map.size - 1 } : {}, highlight, aux: aux(), vars, note });
        frame([], { capacidade: cap }, "Lista do mais recente (esquerda, após head) ao menos recente (direita, antes de tail). O hashmap aponta cada chave para seu nó.");
        const ops = [
          ["put", 1, 1], ["put", 2, 2], ["put", 3, 3], ["get", 1], ["put", 4, 4],
          ["get", 2], ["get", 3], ["put", 1, 10], ["put", 5, 5], ["get", 4],
        ];
        for (const [op, key, val] of ops) {
          if (op === "get") {
            if (!map.has(key)) {
              frame([], { op: `get(${key})`, retorno: -1 }, `get(${key}): a chave não está no hashmap → retorna -1. A lista não muda.`);
              continue;
            }
            const v = map.get(key);
            map.delete(key);
            map.set(key, v);
            frame([0], { op: `get(${key})`, retorno: v }, `get(${key}): o hashmap acha o nó em O(1). Retorna ${v} e move o nó para a frente (remove + addFront).`);
          } else {
            const existed = map.has(key);
            map.delete(key);
            map.set(key, val);
            if (existed) {
              frame([0], { op: `put(${key}, ${val})`, tamanho: map.size }, `put(${key}, ${val}): chave já existe → atualiza o valor e move para a frente. Sem despejo.`);
            } else if (map.size > cap) {
              const lru = map.keys().next().value;
              const before = list();
              F.push({ kind: "array", array: before, pointers: { MRU: 0, LRU: before.length - 1 }, highlight: [0, before.length - 1], aux: aux(), vars: { op: `put(${key}, ${val})`, tamanho: map.size }, note: `put(${key}, ${val}): nó novo na frente. Tamanho ${map.size} > ${cap} → o nó antes de tail (chave ${lru}) é o menos recente.` });
              map.delete(lru);
              frame([0], { op: `put(${key}, ${val})`, despejado: lru }, `Remove o nó ${lru} da lista e usa node.key para apagar ${lru} do hashmap.`);
            } else {
              frame([0], { op: `put(${key}, ${val})`, tamanho: map.size }, `put(${key}, ${val}): chave nova → cria nó, insere na frente e registra no hashmap.`);
            }
          }
        }
        F.push({ kind: "text", note: "Toda operação foi uma consulta ao hashmap mais um número constante de trocas de ponteiros: O(1)." });
        return F;
      },
    },
    {
      id: "timemap",
      title: "get(\"foo\", 8) com timestamps [1, 4, 7, 10]",
      frames: function () {
        const times = [1, 4, 7, 10];
        const vals = ["a", "b", "c", "d"];
        const t = 8;
        const F = [];
        const aux = [{ label: "Valores de \"foo\"", items: times.map((x, i) => `t=${x}: "${vals[i]}"`) }];
        let lo = 0, hi = times.length - 1, ans = -1;
        F.push({ kind: "array", array: times.slice(), aux, vars: { t }, note: "Os sets chegaram com tempo crescente, então a lista de \"foo\" já está ordenada. Queremos o último timestamp <= 8." });
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (times[mid] <= t) {
            ans = mid;
            F.push({ kind: "array", array: times.slice(), pointers: { lo, mid, hi }, highlight: [mid], window: [lo, hi], aux, vars: { t, candidato: `"${vals[ans]}"` }, note: `${times[mid]} <= ${t}: serve. Guarda como candidato e procura algo mais recente à direita (lo = mid + 1).` });
            lo = mid + 1;
          } else {
            F.push({ kind: "array", array: times.slice(), pointers: { lo, mid, hi }, highlight: [mid], window: [lo, hi], aux, vars: { t, candidato: ans >= 0 ? `"${vals[ans]}"` : "nenhum" }, note: `${times[mid]} > ${t}: está no futuro. Descarta a metade direita (hi = mid - 1).` });
            hi = mid - 1;
          }
        }
        F.push({ kind: "array", array: times.slice(), done: [ans], aux, vars: { t, resposta: `"${vals[ans]}"` }, note: `lo > hi: fim. O último timestamp <= ${t} é ${times[ans]} → retorna "${vals[ans]}". O(log n) por consulta.` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "design-hashmap",
      title: "Projetar um HashMap",
      difficulty: "Fácil",
      leetcode: 706,
      type: "design",
      className: "MyHashMap",
      description: `<p>Implemente um hashmap <b>sem usar</b> <code>Map</code>, <code>Set</code> nem objetos como dicionário:</p>
<ul>
  <li><code>constructor()</code> cria o mapa vazio.</li>
  <li><code>put(key, value)</code> insere o par; se a chave já existe, atualiza o valor.</li>
  <li><code>get(key)</code> retorna o valor associado ou <code>-1</code> se a chave não existir.</li>
  <li><code>remove(key)</code> remove a chave, se existir.</li>
</ul>
<p>Chaves e valores são inteiros em <code>[0, 10<sup>6</sup>]</code>.</p>`,
      examples: [
        {
          input: "MyHashMap()\nput(1,1)\nput(2,2)\nget(1)\nget(3)\nput(2,1)\nget(2)\nremove(2)\nget(2)",
          output: "[null,null,null,1,-1,null,1,null,-1]",
        },
      ],
      starter: `class MyHashMap {
  constructor() {
    
  }

  put(key, value) {
    
  }

  get(key) {
    
  }

  remove(key) {
    
  }
}`,
      tests: [
        {
          ops: ["MyHashMap", "put", "put", "get", "get", "put", "get", "remove", "get"],
          args: [[], [1, 1], [2, 2], [1], [3], [2, 1], [2], [2], [2]],
          expected: [null, null, null, 1, -1, null, 1, null, -1],
        },
        { ops: ["MyHashMap", "get", "remove", "put", "get"], args: [[], [5], [5], [0, 0], [0]], expected: [null, -1, null, null, 0] },
        {
          ops: ["MyHashMap", "put", "put", "put", "get", "remove", "get", "get"],
          args: [[], [1, 10], [1010, 20], [2019, 30], [1010], [1], [1], [2019]],
          expected: [null, null, null, null, 20, null, -1, 30],
        },
        { ops: ["MyHashMap", "put", "get", "put", "get"], args: [[], [1000000, 7], [1000000], [1000000, 8], [1000000]], expected: [null, null, 7, null, 8] },
        { ops: ["MyHashMap", "put", "remove", "remove", "put", "get"], args: [[], [3, 3], [3], [3], [3, 4], [3]], expected: [null, null, null, null, null, 4] },
      ],
      hints: [
        "Crie um array de B buckets (por exemplo, B = 1009, um primo). A chave vai para o bucket key % B.",
        "Chaves diferentes podem cair no mesmo bucket (colisão). Guarde em cada bucket uma lista de pares [key, value] e procure a chave nela.",
        "put: se achar a chave no bucket, atualize; senão, acrescente. remove: ache o índice e tire o par (por exemplo, trocando com o último e fazendo pop).",
      ],
      solution: `class MyHashMap {
  constructor() {
    this.B = 1009;
    this.buckets = Array.from({ length: this.B }, () => []);
  }

  bucket(key) {
    return this.buckets[key % this.B];
  }

  put(key, value) {
    const b = this.bucket(key);
    for (const pair of b) {
      if (pair[0] === key) { pair[1] = value; return; }
    }
    b.push([key, value]);
  }

  get(key) {
    for (const pair of this.bucket(key)) {
      if (pair[0] === key) return pair[1];
    }
    return -1;
  }

  remove(key) {
    const b = this.bucket(key);
    const i = b.findIndex((pair) => pair[0] === key);
    if (i === -1) return;
    b[i] = b[b.length - 1];
    b.pop();
  }
}`,
      explanation: `<p>É o que um <code>Map</code> faz por dentro: uma <b>função de hash</b> (aqui, <code>key % B</code>) escolhe um bucket, e <b>encadeamento</b> resolve colisões. Com chaves bem espalhadas, cada bucket tem poucos itens e as operações são O(1) em média. Repare no truque "trocar com o último e fazer pop" para remover do meio de um array em O(1) — ele volta no RandomizedSet.</p>`,
      complexity: "Tempo O(1) em média (O(n/B) por bucket) · Espaço O(B + n)",
    },
    {
      id: "design-browser-history",
      title: "Histórico do Navegador",
      difficulty: "Médio",
      leetcode: 1472,
      type: "design",
      className: "BrowserHistory",
      description: `<p>Simule o histórico de uma aba de navegador:</p>
<ul>
  <li><code>constructor(homepage)</code>: a aba começa em <code>homepage</code>.</li>
  <li><code>visit(url)</code>: vai para <code>url</code> a partir da página atual e <b>apaga todo o histórico à frente</b>.</li>
  <li><code>back(steps)</code>: volta até <code>steps</code> páginas (para no começo se não houver tantas) e retorna a URL atual.</li>
  <li><code>forward(steps)</code>: avança até <code>steps</code> páginas (para na última) e retorna a URL atual.</li>
</ul>`,
      examples: [
        {
          input: 'BrowserHistory("leetcode.com")\nvisit("google.com")\nvisit("facebook.com")\nvisit("youtube.com")\nback(1)\nback(1)\nforward(1)\nvisit("linkedin.com")\nforward(2)\nback(2)\nback(7)',
          output: '[null,null,null,null,"facebook.com","google.com","facebook.com",null,"linkedin.com","google.com","leetcode.com"]',
          explanation: 'visit("linkedin.com") apaga "youtube.com" do histórico à frente, então forward(2) não sai do lugar.',
        },
      ],
      starter: `class BrowserHistory {
  constructor(homepage) {
    
  }

  visit(url) {
    
  }

  back(steps) {
    
  }

  forward(steps) {
    
  }
}`,
      tests: [
        {
          ops: ["BrowserHistory", "visit", "visit", "visit", "back", "back", "forward", "visit", "forward", "back", "back"],
          args: [["leetcode.com"], ["google.com"], ["facebook.com"], ["youtube.com"], [1], [1], [1], ["linkedin.com"], [2], [2], [7]],
          expected: [null, null, null, null, "facebook.com", "google.com", "facebook.com", null, "linkedin.com", "google.com", "leetcode.com"],
        },
        { ops: ["BrowserHistory", "back", "forward"], args: [["a.com"], [1], [3]], expected: [null, "a.com", "a.com"] },
        { ops: ["BrowserHistory", "visit", "visit", "back", "visit", "forward", "back"], args: [["a"], ["b"], ["c"], [2], ["d"], [1], [1]], expected: [null, null, null, "a", null, "d", "a"] },
        { ops: ["BrowserHistory", "visit", "back", "forward", "forward"], args: [["x"], ["y"], [1], [1], [1]], expected: [null, null, "x", "y", "y"] },
        {
          ops: ["BrowserHistory", "visit", "visit", "visit", "back", "back", "visit", "forward", "back"],
          args: [["h"], ["p1"], ["p2"], ["p3"], [1], [1], ["q"], [5], [1]],
          expected: [null, null, null, null, "p2", "p1", null, "q", "p1"],
        },
      ],
      hints: [
        "Guarde as páginas num array e um índice cur para a página atual.",
        "back/forward só movem cur, limitado a [0, last], onde last é a última página válida.",
        "visit escreve em cur + 1 e faz last = cur + 1: as páginas depois dele ficam 'apagadas' sem precisar remover nada.",
      ],
      solution: `class BrowserHistory {
  constructor(homepage) {
    this.pages = [homepage];
    this.cur = 0;
    this.last = 0;
  }

  visit(url) {
    this.cur++;
    this.pages[this.cur] = url;
    this.last = this.cur;
  }

  back(steps) {
    this.cur = Math.max(0, this.cur - steps);
    return this.pages[this.cur];
  }

  forward(steps) {
    this.cur = Math.min(this.last, this.cur + steps);
    return this.pages[this.cur];
  }
}`,
      explanation: `<p>O invariante é: <code>pages[0..last]</code> é o histórico válido e <code>cur</code> está dentro dele. <code>back</code> e <code>forward</code> são O(1) porque só movem o cursor. <code>visit</code> também é O(1): em vez de apagar o futuro, encolhemos <code>last</code> e deixamos os valores antigos serem sobrescritos. Duas pilhas (voltar/avançar) ou uma lista duplamente ligada também funcionam, mas custam O(steps) por navegação.</p>`,
      complexity: "Tempo O(1) por operação · Espaço O(n)",
    },
    {
      id: "lru-cache",
      title: "LRU Cache",
      difficulty: "Médio",
      leetcode: 146,
      type: "design",
      className: "LRUCache",
      description: `<p>Implemente um cache com política <b>LRU</b> (<i>Least Recently Used</i>):</p>
<ul>
  <li><code>constructor(capacity)</code>: capacidade positiva.</li>
  <li><code>get(key)</code>: retorna o valor da chave, ou <code>-1</code> se ela não existir. Conta como uso.</li>
  <li><code>put(key, value)</code>: insere ou atualiza a chave (também conta como uso). Se o número de chaves passar da capacidade, remove a chave <b>usada há mais tempo</b>.</li>
</ul>
<p><code>get</code> e <code>put</code> devem ser O(1) em média.</p>`,
      examples: [
        {
          input: "LRUCache(2)\nput(1,1)\nput(2,2)\nget(1)\nput(3,3)\nget(2)\nput(4,4)\nget(1)\nget(3)\nget(4)",
          output: "[null,null,null,1,null,-1,null,-1,3,4]",
          explanation: "put(3,3) despeja a chave 2 (get(1) tornou 1 mais recente). put(4,4) despeja a chave 1.",
        },
      ],
      starter: `class LRUCache {
  constructor(capacity) {
    
  }

  get(key) {
    
  }

  put(key, value) {
    
  }
}`,
      tests: [
        {
          ops: ["LRUCache", "put", "put", "get", "put", "get", "put", "get", "get", "get"],
          args: [[2], [1, 1], [2, 2], [1], [3, 3], [2], [4, 4], [1], [3], [4]],
          expected: [null, null, null, 1, null, -1, null, -1, 3, 4],
        },
        { ops: ["LRUCache", "put", "get", "put", "get", "get"], args: [[1], [2, 1], [2], [3, 2], [2], [3]], expected: [null, null, 1, null, -1, 2] },
        {
          ops: ["LRUCache", "put", "put", "put", "put", "get", "get", "get"],
          args: [[2], [1, 1], [2, 2], [1, 10], [3, 3], [1], [2], [3]],
          expected: [null, null, null, null, null, 10, -1, 3],
        },
        { ops: ["LRUCache", "get", "put", "get"], args: [[2], [1], [1, 5], [1]], expected: [null, -1, null, 5] },
        {
          ops: ["LRUCache", "put", "put", "put", "get", "get", "put", "get", "get", "get"],
          args: [[3], [1, 1], [2, 2], [3, 3], [1], [2], [4, 4], [3], [1], [4]],
          expected: [null, null, null, null, 1, 2, null, -1, 1, 4],
        },
        {
          ops: ["LRUCache", "put", "put", "put", "put", "get", "get"],
          args: [[2], [2, 1], [1, 1], [2, 3], [4, 1], [1], [2]],
          expected: [null, null, null, null, null, -1, 3],
        },
      ],
      hints: [
        "Você precisa achar uma chave em O(1) (hashmap) e manter a ordem de uso com remoção do meio em O(1) (lista duplamente ligada).",
        "Use sentinelas head e tail. O mais recente fica logo após head; o menos recente, logo antes de tail. Cada nó guarda key e val.",
        "get: se existe, remove o nó e reinsere na frente. put: remove o antigo (se houver), insere na frente; se passou da capacidade, remova tail.prev da lista e do mapa.",
      ],
      solution: `class LRUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.map = new Map();
    this.head = { key: 0, val: 0, prev: null, next: null };
    this.tail = { key: 0, val: 0, prev: null, next: null };
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }

  addFront(node) {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next.prev = node;
    this.head.next = node;
  }

  get(key) {
    const node = this.map.get(key);
    if (!node) return -1;
    this.remove(node);
    this.addFront(node);
    return node.val;
  }

  put(key, value) {
    const old = this.map.get(key);
    if (old) {
      old.val = value;
      this.remove(old);
      this.addFront(old);
      return;
    }
    const node = { key, val: value, prev: null, next: null };
    this.map.set(key, node);
    this.addFront(node);
    if (this.map.size > this.cap) {
      const lru = this.tail.prev;
      this.remove(lru);
      this.map.delete(lru.key);
    }
  }
}`,
      explanation: `<p>A composição da aula: o <b>hashmap</b> resolve "onde está a chave?" e a <b>lista duplamente ligada</b> resolve "quem é o menos recente?" e "mova este para a frente". As sentinelas eliminam casos especiais. O nó guarda a chave para que o despejo apague a entrada certa do mapa. Em JS, a versão com <code>Map</code> (delete + set) também passa, mas esta é a que se espera numa entrevista.</p>`,
      complexity: "Tempo O(1) por operação · Espaço O(capacidade)",
    },
    {
      id: "time-based-key-value-store",
      title: "Armazenamento Chave-Valor com Tempo",
      difficulty: "Médio",
      leetcode: 981,
      type: "design",
      className: "TimeMap",
      description: `<p>Implemente um armazenamento que guarda vários valores por chave, cada um com um instante:</p>
<ul>
  <li><code>constructor()</code>.</li>
  <li><code>set(key, value, timestamp)</code>: guarda <code>value</code> para <code>key</code> no instante <code>timestamp</code>.</li>
  <li><code>get(key, timestamp)</code>: retorna o valor guardado com o <b>maior</b> <code>timestamp_prev &lt;= timestamp</code>. Se não houver, retorna <code>""</code>.</li>
</ul>
<p>Os <code>timestamp</code> de todas as chamadas a <code>set</code> são <b>estritamente crescentes</b>.</p>`,
      examples: [
        {
          input: 'TimeMap()\nset("foo","bar",1)\nget("foo",1)\nget("foo",3)\nset("foo","bar2",4)\nget("foo",4)\nget("foo",5)',
          output: '[null,null,"bar","bar",null,"bar2","bar2"]',
          explanation: 'Em get("foo",3) o último valor com tempo <= 3 é "bar" (tempo 1).',
        },
      ],
      starter: `class TimeMap {
  constructor() {
    
  }

  set(key, value, timestamp) {
    
  }

  get(key, timestamp) {
    
  }
}`,
      tests: [
        {
          ops: ["TimeMap", "set", "get", "get", "set", "get", "get"],
          args: [[], ["foo", "bar", 1], ["foo", 1], ["foo", 3], ["foo", "bar2", 4], ["foo", 4], ["foo", 5]],
          expected: [null, null, "bar", "bar", null, "bar2", "bar2"],
        },
        { ops: ["TimeMap", "get", "set", "get", "get"], args: [[], ["x", 10], ["x", "a", 5], ["x", 4], ["x", 5]], expected: [null, "", null, "", "a"] },
        {
          ops: ["TimeMap", "set", "set", "get", "get", "get", "get", "get"],
          args: [[], ["love", "high", 10], ["love", "low", 20], ["love", 5], ["love", 10], ["love", 15], ["love", 20], ["love", 25]],
          expected: [null, null, null, "", "high", "high", "low", "low"],
        },
        {
          ops: ["TimeMap", "set", "set", "set", "get", "get", "get", "get"],
          args: [[], ["a", "1", 1], ["b", "2", 2], ["a", "3", 3], ["a", 2], ["b", 1], ["b", 3], ["a", 3]],
          expected: [null, null, null, null, "1", "", "2", "3"],
        },
        {
          ops: ["TimeMap", "set", "set", "set", "set", "set", "get", "get", "get"],
          args: [[], ["k", "v1", 1], ["k", "v2", 2], ["k", "v3", 3], ["k", "v4", 4], ["k", "v5", 5], ["k", 3], ["k", 100], ["k", 0]],
          expected: [null, null, null, null, null, null, "v3", "v5", ""],
        },
      ],
      hints: [
        "Use um Map de chave → lista de [timestamp, valor]. Como os timestamps chegam crescentes, um push mantém cada lista ordenada.",
        "Em get, você quer o ÚLTIMO elemento da lista com timestamp <= t: busca binária.",
        "Na busca: se list[mid][0] <= t, guarde mid como candidato e vá para a direita; senão, vá para a esquerda.",
      ],
      solution: `class TimeMap {
  constructor() {
    this.store = new Map();
  }

  set(key, value, timestamp) {
    if (!this.store.has(key)) this.store.set(key, []);
    this.store.get(key).push([timestamp, value]);
  }

  get(key, timestamp) {
    const list = this.store.get(key);
    if (!list) return "";
    let lo = 0, hi = list.length - 1, ans = "";
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid][0] <= timestamp) {
        ans = list[mid][1];
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  }
}`,
      explanation: `<p>Composição de <b>hashmap</b> (achar a chave) com <b>array ordenado + busca binária</b> (achar o instante). A garantia de timestamps crescentes é o que permite inserir com <code>push</code> em O(1), sem reordenar. A busca é a variante "último índice que satisfaz a condição", vista na demo.</p>`,
      complexity: "set O(1) · get O(log n) · Espaço O(n)",
    },
    {
      id: "insert-delete-getrandom",
      title: "Inserir, Remover e Sortear em O(1)",
      difficulty: "Médio",
      leetcode: 380,
      type: "design",
      className: "RandomizedSet",
      description: `<p>Implemente a classe <code>RandomizedSet</code>:</p>
<ul>
  <li><code>insert(val)</code>: insere <code>val</code> se não estiver presente. Retorna <code>true</code> se inseriu, <code>false</code> caso contrário.</li>
  <li><code>remove(val)</code>: remove <code>val</code> se estiver presente. Retorna <code>true</code> se removeu, <code>false</code> caso contrário.</li>
  <li><code>getRandom()</code>: retorna um elemento aleatório do conjunto, com a mesma probabilidade para todos. Só é chamado com o conjunto não vazio.</li>
</ul>
<p>Todas as operações devem ser O(1) em média.</p>`,
      examples: [
        {
          input: "RandomizedSet()\ninsert(1)\nremove(2)\ninsert(2)\nremove(1)\ninsert(2)\ngetRandom()",
          output: "[null,true,false,true,true,false,2]",
          explanation: "No fim o conjunto é {2}, então getRandom só pode retornar 2.",
        },
      ],
      starter: `class RandomizedSet {
  constructor() {
    
  }

  insert(val) {
    
  }

  remove(val) {
    
  }

  getRandom() {
    
  }
}`,
      tests: [
        {
          ops: ["RandomizedSet", "insert", "remove", "insert", "remove", "insert", "getRandom"],
          args: [[], [1], [2], [2], [1], [2], []],
          expected: [null, true, false, true, true, false, 2],
        },
        { ops: ["RandomizedSet", "insert", "getRandom", "remove", "remove", "insert"], args: [[], [5], [], [5], [5], [5]], expected: [null, true, 5, true, false, true] },
        {
          ops: ["RandomizedSet", "insert", "insert", "insert", "remove", "remove", "getRandom"],
          args: [[], [1], [2], [3], [1], [3], []],
          expected: [null, true, true, true, true, true, 2],
        },
        { ops: ["RandomizedSet", "remove", "insert", "insert", "getRandom"], args: [[], [0], [0], [0], []], expected: [null, false, true, false, 0] },
        {
          ops: ["RandomizedSet", "insert", "insert", "insert", "insert", "remove", "remove", "remove", "getRandom", "insert", "remove", "getRandom"],
          args: [[], [10], [20], [30], [40], [20], [40], [10], [], [20], [30], []],
          expected: [null, true, true, true, true, true, true, true, 30, true, true, 20],
        },
      ],
      hints: [
        "Sortear uniformemente em O(1) pede um array: arr[Math.floor(Math.random() * arr.length)].",
        "Para remover do array em O(1), troque o elemento com o último e faça pop. Um Map valor → índice diz onde ele está.",
        "Ao mover o último para a posição do removido, atualize o índice dele no Map. Cuidado quando o removido já é o último.",
      ],
      solution: `class RandomizedSet {
  constructor() {
    this.arr = [];
    this.pos = new Map();
  }

  insert(val) {
    if (this.pos.has(val)) return false;
    this.pos.set(val, this.arr.length);
    this.arr.push(val);
    return true;
  }

  remove(val) {
    if (!this.pos.has(val)) return false;
    const i = this.pos.get(val);
    const last = this.arr[this.arr.length - 1];
    this.arr[i] = last;
    this.pos.set(last, i);
    this.arr.pop();
    this.pos.delete(val);
    return true;
  }

  getRandom() {
    return this.arr[Math.floor(Math.random() * this.arr.length)];
  }
}`,
      explanation: `<p>Um <code>Set</code> sozinho faz insert/remove em O(1) mas não sorteia em O(1); um array sorteia mas não remove do meio. A composição <b>array + hashmap de posições</b> cobre as duas coisas. O invariante é <code>arr[pos.get(v)] === v</code> para todo <code>v</code>. Note a ordem em <code>remove</code>: atualizar <code>last</code> <i>antes</i> de apagar <code>val</code> faz o caso "removido é o último" funcionar sem <code>if</code>.</p>`,
      complexity: "Tempo O(1) em média por operação · Espaço O(n)",
    },
    {
      id: "design-twitter",
      title: "Projetar o Twitter",
      difficulty: "Médio",
      leetcode: 355,
      type: "design",
      className: "Twitter",
      description: `<p>Projete uma versão simplificada do Twitter:</p>
<ul>
  <li><code>postTweet(userId, tweetId)</code>: o usuário publica um tweet com id único.</li>
  <li><code>getNewsFeed(userId)</code>: retorna os ids dos <b>até 10 tweets mais recentes</b> publicados pelo próprio usuário ou por quem ele segue, do mais recente para o mais antigo.</li>
  <li><code>follow(followerId, followeeId)</code>: passa a seguir.</li>
  <li><code>unfollow(followerId, followeeId)</code>: deixa de seguir (se seguia).</li>
</ul>
<p>O feed de um usuário sempre inclui os próprios tweets, sem duplicatas.</p>`,
      examples: [
        {
          input: "Twitter()\npostTweet(1,5)\ngetNewsFeed(1)\nfollow(1,2)\npostTweet(2,6)\ngetNewsFeed(1)\nunfollow(1,2)\ngetNewsFeed(1)",
          output: "[null,null,[5],null,null,[6,5],null,[5]]",
        },
      ],
      starter: `class Twitter {
  constructor() {
    
  }

  postTweet(userId, tweetId) {
    
  }

  getNewsFeed(userId) {
    
  }

  follow(followerId, followeeId) {
    
  }

  unfollow(followerId, followeeId) {
    
  }
}`,
      tests: [
        {
          ops: ["Twitter", "postTweet", "getNewsFeed", "follow", "postTweet", "getNewsFeed", "unfollow", "getNewsFeed"],
          args: [[], [1, 5], [1], [1, 2], [2, 6], [1], [1, 2], [1]],
          expected: [null, null, [5], null, null, [6, 5], null, [5]],
        },
        { ops: ["Twitter", "getNewsFeed", "postTweet", "getNewsFeed"], args: [[], [1], [2, 7], [1]], expected: [null, [], null, []] },
        {
          ops: ["Twitter", "postTweet", "postTweet", "postTweet", "postTweet", "postTweet", "postTweet", "postTweet", "postTweet", "postTweet", "postTweet", "postTweet", "getNewsFeed"],
          args: [[], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [1, 8], [1, 9], [1, 10], [1, 11], [1]],
          expected: [null, null, null, null, null, null, null, null, null, null, null, null, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]],
        },
        {
          ops: ["Twitter", "follow", "postTweet", "getNewsFeed", "unfollow", "getNewsFeed"],
          args: [[], [1, 1], [1, 3], [1], [1, 1], [1]],
          expected: [null, null, null, [3], null, [3]],
        },
        {
          ops: ["Twitter", "postTweet", "postTweet", "postTweet", "postTweet", "follow", "getNewsFeed", "follow", "getNewsFeed", "getNewsFeed", "unfollow", "getNewsFeed"],
          args: [[], [1, 10], [2, 20], [3, 30], [1, 11], [1, 2], [1], [1, 3], [1], [2], [1, 5], [3]],
          expected: [null, null, null, null, null, null, [11, 20, 10], null, [11, 30, 20, 10], [20], null, [30]],
        },
        {
          ops: ["Twitter", "unfollow", "follow", "postTweet", "postTweet", "getNewsFeed"],
          args: [[], [2, 1], [2, 1], [1, 1], [1, 2], [2]],
          expected: [null, null, null, null, null, [2, 1]],
        },
      ],
      hints: [
        "Ids de tweet não indicam ordem. Use um contador global de tempo e guarde [tempo, tweetId] na lista de cada usuário.",
        "Guarde quem cada usuário segue num Map de userId → Set. O feed considera esse Set mais o próprio usuário (sem duplicar).",
        "Para o feed, só os 10 últimos tweets de cada pessoa podem aparecer. Junte-os, ordene por tempo decrescente e pegue 10 (ou faça um k-way merge com heap).",
      ],
      solution: `class Twitter {
  constructor() {
    this.time = 0;
    this.tweets = new Map();
    this.following = new Map();
  }

  postTweet(userId, tweetId) {
    if (!this.tweets.has(userId)) this.tweets.set(userId, []);
    this.tweets.get(userId).push([this.time++, tweetId]);
  }

  getNewsFeed(userId) {
    const users = new Set(this.following.get(userId) || []);
    users.add(userId);
    const candidates = [];
    for (const u of users) {
      const list = this.tweets.get(u) || [];
      for (let i = list.length - 1; i >= 0 && i >= list.length - 10; i--) candidates.push(list[i]);
    }
    candidates.sort((a, b) => b[0] - a[0]);
    return candidates.slice(0, 10).map((t) => t[1]);
  }

  follow(followerId, followeeId) {
    if (!this.following.has(followerId)) this.following.set(followerId, new Set());
    this.following.get(followerId).add(followeeId);
  }

  unfollow(followerId, followeeId) {
    const s = this.following.get(followerId);
    if (s) s.delete(followeeId);
  }
}`,
      explanation: `<p>Três estruturas, cada uma com uma função: <b>contador global</b> para ordenar eventos no tempo, <b>hashmap de listas</b> (tweets por usuário, já em ordem cronológica pelo <code>push</code>) e <b>hashmap de Sets</b> (seguindo). O feed só precisa dos 10 últimos de cada fonte, o que limita o trabalho a O(f·10·log) para <code>f</code> seguidos. Com muitos seguidos, um heap fazendo k-way merge (como em "Merge k Sorted Lists") evita ordenar candidatos que nunca entrariam no top 10.</p>`,
      complexity: "post/follow/unfollow O(1) · getNewsFeed O(f log f) para f seguidos · Espaço O(usuários + tweets + relações)",
    },
    {
      id: "lfu-cache",
      title: "LFU Cache",
      difficulty: "Difícil",
      leetcode: 460,
      type: "design",
      className: "LFUCache",
      description: `<p>Implemente um cache com política <b>LFU</b> (<i>Least Frequently Used</i>):</p>
<ul>
  <li><code>constructor(capacity)</code>.</li>
  <li><code>get(key)</code>: retorna o valor ou <code>-1</code>. Se existir, a frequência de uso da chave aumenta em 1.</li>
  <li><code>put(key, value)</code>: insere ou atualiza (atualizar também conta como uso). Se o cache estiver cheio ao inserir uma chave <b>nova</b>, remova antes a chave com <b>menor frequência</b>; em caso de empate, a <b>usada há mais tempo</b> (LRU entre as empatadas).</li>
</ul>
<p>Uma chave recém-inserida tem frequência 1. <code>get</code> e <code>put</code> devem ser O(1) em média.</p>`,
      examples: [
        {
          input: "LFUCache(2)\nput(1,1)\nput(2,2)\nget(1)\nput(3,3)\nget(2)\nget(3)\nput(4,4)\nget(1)\nget(3)\nget(4)",
          output: "[null,null,null,1,null,-1,3,null,-1,3,4]",
          explanation: "put(3,3) despeja 2 (freq 1 contra freq 2 da chave 1). Em put(4,4), 1 e 3 têm freq 2; 1 foi usada há mais tempo e sai.",
        },
      ],
      starter: `class LFUCache {
  constructor(capacity) {
    
  }

  get(key) {
    
  }

  put(key, value) {
    
  }
}`,
      tests: [
        {
          ops: ["LFUCache", "put", "put", "get", "put", "get", "get", "put", "get", "get", "get"],
          args: [[2], [1, 1], [2, 2], [1], [3, 3], [2], [3], [4, 4], [1], [3], [4]],
          expected: [null, null, null, 1, null, -1, 3, null, -1, 3, 4],
        },
        { ops: ["LFUCache", "put", "get", "put", "get", "get"], args: [[1], [1, 1], [1], [2, 2], [1], [2]], expected: [null, null, 1, null, -1, 2] },
        { ops: ["LFUCache", "put", "put", "put", "get", "get", "get"], args: [[2], [1, 1], [2, 2], [3, 3], [1], [2], [3]], expected: [null, null, null, null, -1, 2, 3] },
        {
          ops: ["LFUCache", "put", "get", "put", "put", "get", "get", "get"],
          args: [[2], [1, 1], [1], [2, 2], [3, 3], [2], [1], [3]],
          expected: [null, null, 1, null, null, -1, 1, 3],
        },
        {
          ops: ["LFUCache", "put", "put", "put", "put", "get", "get"],
          args: [[2], [1, 1], [2, 2], [1, 10], [3, 3], [1], [2]],
          expected: [null, null, null, null, null, 10, -1],
        },
        {
          ops: ["LFUCache", "put", "put", "get", "get", "get", "put", "put", "get", "get", "get", "get"],
          args: [[3], [2, 2], [1, 1], [2], [1], [2], [3, 3], [4, 4], [3], [2], [1], [4]],
          expected: [null, null, null, 2, 1, 2, null, null, -1, 2, 1, 4],
        },
      ],
      hints: [
        "Guarde para cada chave seu valor e frequência (Map key → {val, freq}). Agrupe as chaves por frequência: Map freq → conjunto ordenado por recência.",
        "Um Map do JS (ou uma lista duplamente ligada) por frequência dá LRU dentro do grupo: a primeira chave inserida é a mais antiga.",
        "Mantenha minFreq. Ao usar uma chave, mova-a do grupo f para f+1; se o grupo f esvaziou e f === minFreq, minFreq++. Ao inserir uma chave nova, minFreq = 1 (depois de despejar).",
      ],
      solution: `class LFUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.items = new Map();   // key -> { val, freq }
    this.groups = new Map();  // freq -> Map(key -> true), em ordem de recência
    this.minFreq = 0;
  }

  touch(key) {
    const item = this.items.get(key);
    const g = this.groups.get(item.freq);
    g.delete(key);
    if (g.size === 0) {
      this.groups.delete(item.freq);
      if (this.minFreq === item.freq) this.minFreq++;
    }
    item.freq++;
    if (!this.groups.has(item.freq)) this.groups.set(item.freq, new Map());
    this.groups.get(item.freq).set(key, true);
  }

  get(key) {
    if (!this.items.has(key)) return -1;
    this.touch(key);
    return this.items.get(key).val;
  }

  put(key, value) {
    if (this.cap <= 0) return;
    if (this.items.has(key)) {
      this.items.get(key).val = value;
      this.touch(key);
      return;
    }
    if (this.items.size >= this.cap) {
      const g = this.groups.get(this.minFreq);
      const victim = g.keys().next().value;
      g.delete(victim);
      if (g.size === 0) this.groups.delete(this.minFreq);
      this.items.delete(victim);
    }
    this.items.set(key, { val: value, freq: 1 });
    if (!this.groups.has(1)) this.groups.set(1, new Map());
    this.groups.get(1).set(key, true);
    this.minFreq = 1;
  }
}`,
      explanation: `<p>É o LRU elevado a um nível: em vez de <b>uma</b> lista por recência, há <b>uma lista por frequência</b> (aqui, um <code>Map</code> por frequência, que preserva ordem de inserção; em outras linguagens, uma lista duplamente ligada com sentinelas por grupo). Invariantes:</p>
<ul>
  <li>Cada chave está em exatamente um grupo, o da sua frequência atual, e dentro dele a mais antiga vem primeiro.</li>
  <li><code>minFreq</code> é a menor frequência com grupo não vazio. Ele só muda de dois jeitos: sobe 1 quando o grupo mínimo esvazia num uso, ou volta para 1 quando entra uma chave nova.</li>
</ul>
<p>Assim, despejar é "primeira chave do grupo <code>minFreq</code>", sem varrer nada.</p>`,
      complexity: "Tempo O(1) em média por operação · Espaço O(capacidade)",
    },
  ],
});
