window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "trie",
  order: 20,
  title: "Trie (Árvore de Prefixos)",
  level: "Avançado",
  icon: "🌳",
  summary: "Árvore em que cada aresta é uma letra: palavras com o mesmo começo compartilham o mesmo caminho, então buscar palavra ou prefixo custa O(tamanho da palavra).",
  signals: [
    "Muitas buscas por PREFIXO (autocompletar, \"alguma palavra começa com...?\")",
    "Um dicionário de palavras consultado muitas vezes",
    "Busca com curinga ('.' casa com qualquer letra)",
    "Procurar VÁRIAS palavras ao mesmo tempo num tabuleiro/texto",
    "Prefixo comum entre várias strings",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/20-trie.mp4",
      html: `
        <p>Imagine guardar <code>["cat", "car", "dog"]</code>. Num <code>Set</code>, saber se <b>alguma</b> palavra começa com <code>"ca"</code> exige olhar todas.</p>
        <p>Na <b>Trie</b>, cada nó representa um <b>prefixo</b>. A raiz é o prefixo vazio; descer pela aresta <code>c</code> leva ao prefixo <code>"c"</code>, depois <code>a</code> leva a <code>"ca"</code>... Palavras com o mesmo começo <b>compartilham</b> o caminho.</p>
        <ul>
          <li>Cada nó tem um mapa <code>children</code> (letra → nó filho).</li>
          <li>Cada nó tem uma flag <code>end</code>: "algum prefixo que termina aqui é uma palavra inteira".</li>
        </ul>
        <p>Inserir, buscar palavra e buscar prefixo custam <b>O(L)</b>, onde L é o tamanho da string — <b>independente</b> de quantas palavras existem.</p>`,
    },
    {
      title: "Por que a flag end é necessária?",
      html: `
        <p>Depois de inserir <code>"car"</code>, o caminho <code>c → a</code> existe. Mas <code>"ca"</code> <b>não</b> foi inserida!</p>
        <ul>
          <li><code>search("ca")</code>: o caminho existe, mas o nó de <code>a</code> tem <code>end = false</code> → <b>false</b>.</li>
          <li><code>startsWith("ca")</code>: só precisamos que o caminho exista → <b>true</b>.</li>
        </ul>
        <p>Essa é a única diferença entre buscar <b>palavra</b> e buscar <b>prefixo</b>.</p>`,
    },
    { title: "Veja funcionando: inserir e buscar", demo: "trie-build" },
    {
      title: "Template: Trie",
      html: `<p>Usar um objeto (ou <code>Map</code>) em <code>children</code> funciona para qualquer alfabeto. Com só letras minúsculas, um array de 26 posições também serve.</p>`,
      code: `class TrieNode {
  constructor() {
    this.children = {};   // letra → TrieNode
    this.end = false;     // alguma palavra termina aqui?
  }
}

class Trie {
  constructor() { this.root = new TrieNode(); }

  insert(word) {
    let node = this.root;
    for (const c of word) {
      if (!node.children[c]) node.children[c] = new TrieNode();
      node = node.children[c];
    }
    node.end = true;
  }

  // devolve o nó do prefixo, ou null se o caminho não existe
  walk(s) {
    let node = this.root;
    for (const c of s) {
      node = node.children[c];
      if (!node) return null;
    }
    return node;
  }

  search(word)     { const n = this.walk(word);   return n !== null && n.end; }
  startsWith(pref) { return this.walk(pref) !== null; }
}`,
    },
    {
      title: "Variações: curinga e DFS na Trie",
      html: `
        <ul>
          <li><b>Curinga '.'</b>: quando aparecer <code>.</code>, não dá para escolher um filho só — tente <b>todos</b> os filhos recursivamente (DFS). Letras normais seguem um único caminho.</li>
          <li><b>Trie + backtracking (Word Search II)</b>: em vez de procurar cada palavra no tabuleiro separadamente, ande no tabuleiro e na Trie <b>ao mesmo tempo</b>. Se o prefixo atual não existe na Trie, <b>pode</b> o ramo inteiro.</li>
          <li><b>Guardar a palavra no nó final</b> (<code>node.word = "oath"</code>) evita reconstruir a string durante o DFS.</li>
          <li><b>Contadores no nó</b> (quantas palavras passam por aqui) resolvem "quantas palavras têm este prefixo?".</li>
        </ul>`,
    },
    {
      title: "Armadilhas comuns + complexidade",
      html: `
        <ul>
          <li>Esquecer <code>end = true</code> no fim de <code>insert</code> → <code>search</code> sempre falha.</li>
          <li>Confundir <code>search</code> com <code>startsWith</code> (checar ou não a flag <code>end</code>).</li>
          <li>Em Word Search II: não desmarcar a célula visitada ao voltar do backtracking, e encontrar a mesma palavra <b>duas vezes</b> (zere <code>node.word</code> depois de achar).</li>
          <li>Para poucas consultas, um <code>Set</code> é mais simples. A Trie brilha com <b>prefixos</b> e muitas consultas.</li>
        </ul>
        <p><b>Complexidade:</b> insert/search/startsWith O(L) tempo. Espaço O(total de caracteres inseridos) no pior caso (sem prefixos em comum).</p>`,
    },
  ],
  demos: [
    {
      id: "trie-build",
      title: "Construindo a Trie de [cat, car, dog] e fazendo buscas",
      frames: function () {
        // Cada nó guarda sua posição no formato heap (filhos em 2i+1 e 2i+2).
        // As palavras foram escolhidas para que nenhum nó tenha mais de 2 filhos.
        const root = { ch: "•", children: new Map(), end: false, pos: 0 };
        const all = [root];
        const snapshot = () => {
          let size = 0;
          for (const nd of all) size = Math.max(size, nd.pos + 1);
          const arr = new Array(size).fill(null);
          for (const nd of all) arr[nd.pos] = nd.end ? nd.ch + "✓" : nd.ch;
          return arr;
        };
        const ends = () => all.filter((nd) => nd.end).map((nd) => nd.pos);
        const F = [];
        F.push({ kind: "tree", tree: snapshot(), active: 0, note: "A Trie começa só com a <b>raiz</b> (•), que representa o prefixo vazio." });
        for (const word of ["cat", "car", "dog"]) {
          let node = root;
          const path = [0];
          for (const c of word) {
            let created = false;
            if (!node.children.has(c)) {
              const k = node.children.size;
              const child = { ch: c, children: new Map(), end: false, pos: 2 * node.pos + 1 + k };
              node.children.set(c, child);
              all.push(child);
              created = true;
            }
            node = node.children.get(c);
            path.push(node.pos);
            F.push({
              kind: "tree",
              tree: snapshot(),
              active: node.pos,
              highlight: path.slice(),
              done: ends(),
              vars: { inserindo: word, letra: c },
              note: created
                ? `insert("${word}"): não existe filho '<b>${c}</b>' → cria um nó novo e desce.`
                : `insert("${word}"): o filho '<b>${c}</b>' já existe (prefixo compartilhado!) → só desce.`,
            });
          }
          node.end = true;
          F.push({
            kind: "tree",
            tree: snapshot(),
            active: node.pos,
            highlight: path.slice(),
            done: ends(),
            vars: { inserindo: word },
            note: `Fim de "${word}": marca <b>end = true</b> no último nó (✓).`,
          });
        }
        const queries = [["search", "car"], ["search", "ca"], ["startsWith", "ca"], ["search", "do"]];
        for (const [op, s] of queries) {
          let node = root;
          const path = [0];
          let ok = true;
          for (const c of s) {
            node = node.children.get(c);
            if (!node) { ok = false; break; }
            path.push(node.pos);
          }
          let res;
          let why;
          if (!ok) { res = false; why = "o caminho não existe"; }
          else if (op === "startsWith") { res = true; why = "o caminho existe — para prefixo isso basta"; }
          else { res = node.end; why = node.end ? "o caminho existe e o último nó tem end = true" : "o caminho existe, mas o último nó tem end = false (é só prefixo de outra palavra)"; }
          F.push({
            kind: "tree",
            tree: snapshot(),
            active: path[path.length - 1],
            highlight: path.slice(),
            done: ends(),
            vars: { consulta: `${op}("${s}")`, resultado: res },
            note: `${op}("${s}") → <b>${res}</b>: ${why}.`,
          });
        }
        return F;
      },
    },
  ],
  problems: [
    {
      id: "longest-common-prefix",
      title: "Maior Prefixo Comum",
      difficulty: "Fácil",
      leetcode: 14,
      fn: "longestCommonPrefix",
      params: ["strs"],
      description: `<p>Escreva uma função que encontre o <b>maior prefixo comum</b> entre todas as strings do array <code>strs</code>.</p>
<p>Se não houver prefixo comum, retorne <code>""</code>. Tente resolver usando uma <b>Trie</b>.</p>`,
      examples: [
        { input: 'strs = ["flower","flow","flight"]', output: '"fl"' },
        { input: 'strs = ["dog","racecar","car"]', output: '""' },
      ],
      starter: `function longestCommonPrefix(strs) {
  
}`,
      tests: [
        { args: [["flower", "flow", "flight"]], expected: "fl" },
        { args: [["dog", "racecar", "car"]], expected: "" },
        { args: [["a"]], expected: "a" },
        { args: [["", "b"]], expected: "" },
        { args: [["ab", "ab", "ab"]], expected: "ab" },
        { args: [["interspecies", "interstellar", "interstate"]], expected: "inters" },
        { args: [["abcd", "abc"]], expected: "abc" },
      ],
      hints: [
        "Insira todas as strings numa Trie.",
        "Desça a partir da raiz enquanto o nó atual tiver EXATAMENTE um filho — enquanto isso, todas as palavras concordam.",
        "Pare também quando chegar num nó com end = true: alguma palavra acabou ali, o prefixo não pode crescer.",
      ],
      solution: `function longestCommonPrefix(strs) {
  const root = { children: {}, end: false };
  for (const w of strs) {
    let node = root;
    for (const c of w) {
      if (!node.children[c]) node.children[c] = { children: {}, end: false };
      node = node.children[c];
    }
    node.end = true;
  }
  let prefix = "";
  let node = root;
  while (!node.end) {
    const keys = Object.keys(node.children);
    if (keys.length !== 1) break;
    prefix += keys[0];
    node = node.children[keys[0]];
  }
  return prefix;
}`,
      explanation: `<p>Na Trie, o prefixo comum é o trecho inicial em que o caminho <b>não se ramifica</b> e nenhuma palavra termina. Se houver uma string vazia, a raiz já tem <code>end = true</code> e a resposta é <code>""</code>.</p>
<p><b>Alternativa mais simples</b> (e com O(1) de espaço extra): comparação vertical — compare o caractere <code>i</code> de todas as strings até alguma diferir ou acabar. A Trie compensa quando há muitas consultas de prefixo sobre o mesmo conjunto.</p>`,
      complexity: "Tempo O(S), S = total de caracteres · Espaço O(S)",
    },
    {
      id: "implement-trie",
      title: "Implementar Trie",
      difficulty: "Médio",
      leetcode: 208,
      type: "design",
      className: "Trie",
      description: `<p>Implemente a classe <code>Trie</code>:</p>
<ul>
  <li><code>Trie()</code> inicializa a estrutura.</li>
  <li><code>insert(word)</code> insere a string <code>word</code>.</li>
  <li><code>search(word)</code> retorna <code>true</code> se <code>word</code> foi inserida antes.</li>
  <li><code>startsWith(prefix)</code> retorna <code>true</code> se alguma palavra inserida começa com <code>prefix</code>.</li>
</ul>`,
      examples: [
        {
          input: '["Trie","insert","search","search","startsWith","insert","search"]\n[[],["apple"],["apple"],["app"],["app"],["app"],["app"]]',
          output: "[null,null,true,false,true,null,true]",
        },
      ],
      starter: `class Trie {
  constructor() {
    
  }

  insert(word) {
    
  }

  search(word) {
    
  }

  startsWith(prefix) {
    
  }
}`,
      tests: [
        {
          ops: ["Trie", "insert", "search", "search", "startsWith", "insert", "search"],
          args: [[], ["apple"], ["apple"], ["app"], ["app"], ["app"], ["app"]],
          expected: [null, null, true, false, true, null, true],
        },
        { ops: ["Trie", "search", "startsWith"], args: [[], ["a"], ["a"]], expected: [null, false, false] },
        {
          ops: ["Trie", "insert", "insert", "search", "search", "startsWith", "startsWith"],
          args: [[], ["car"], ["cart"], ["car"], ["ca"], ["ca"], ["cat"]],
          expected: [null, null, null, true, false, true, false],
        },
        { ops: ["Trie", "insert", "search", "search", "startsWith"], args: [[], ["a"], ["a"], ["aa"], ["a"]], expected: [null, null, true, false, true] },
        {
          ops: ["Trie", "insert", "insert", "search", "search", "search"],
          args: [[], ["dog"], ["do"], ["do"], ["dog"], ["d"]],
          expected: [null, null, null, true, true, false],
        },
      ],
      hints: [
        "Cada nó precisa de: um mapa de filhos (letra → nó) e uma flag end.",
        "insert e as buscas percorrem a palavra letra a letra, descendo pela Trie.",
        "search exige que o último nó tenha end = true; startsWith só exige que o caminho exista.",
      ],
      solution: `class TrieNode {
  constructor() {
    this.children = {};
    this.end = false;
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  insert(word) {
    let node = this.root;
    for (const c of word) {
      if (!node.children[c]) node.children[c] = new TrieNode();
      node = node.children[c];
    }
    node.end = true;
  }

  walk(s) {
    let node = this.root;
    for (const c of s) {
      node = node.children[c];
      if (!node) return null;
    }
    return node;
  }

  search(word) {
    const node = this.walk(word);
    return node !== null && node.end;
  }

  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}`,
      explanation: `<p>É o template da lição. O método auxiliar <code>walk</code> concentra a descida pela Trie e as duas consultas diferem apenas na checagem de <code>end</code>.</p>`,
      complexity: "Tempo O(L) por operação · Espaço O(total de caracteres inseridos)",
    },
    {
      id: "design-add-search-words",
      title: "Dicionário com Busca Curinga",
      difficulty: "Médio",
      leetcode: 211,
      type: "design",
      className: "WordDictionary",
      description: `<p>Implemente <code>WordDictionary</code>, que permite adicionar palavras e buscar se uma string casa com alguma palavra já adicionada:</p>
<ul>
  <li><code>WordDictionary()</code> inicializa o objeto.</li>
  <li><code>addWord(word)</code> adiciona <code>word</code>.</li>
  <li><code>search(word)</code> retorna <code>true</code> se alguma palavra adicionada casa com <code>word</code>. <code>word</code> pode conter <code>'.'</code>, que casa com <b>qualquer</b> letra.</li>
</ul>`,
      examples: [
        {
          input: '["WordDictionary","addWord","addWord","addWord","search","search","search","search"]\n[[],["bad"],["dad"],["mad"],["pad"],["bad"],[".ad"],["b.."]]',
          output: "[null,null,null,null,false,true,true,true]",
        },
      ],
      starter: `class WordDictionary {
  constructor() {
    
  }

  addWord(word) {
    
  }

  search(word) {
    
  }
}`,
      tests: [
        {
          ops: ["WordDictionary", "addWord", "addWord", "addWord", "search", "search", "search", "search"],
          args: [[], ["bad"], ["dad"], ["mad"], ["pad"], ["bad"], [".ad"], ["b.."]],
          expected: [null, null, null, null, false, true, true, true],
        },
        { ops: ["WordDictionary", "search", "addWord", "search"], args: [[], ["."], ["a"], ["."]], expected: [null, false, null, true] },
        {
          ops: ["WordDictionary", "addWord", "search", "search", "search"],
          args: [[], ["ab"], ["a."], [".."], ["..."]],
          expected: [null, null, true, true, false],
        },
        {
          ops: ["WordDictionary", "addWord", "addWord", "search", "search", "search"],
          args: [[], ["at"], ["and"], ["a"], [".at"], ["a.d"]],
          expected: [null, null, null, false, false, true],
        },
        { ops: ["WordDictionary", "addWord", "search", "search"], args: [[], ["abc"], ["..c"], ["..d"]], expected: [null, null, true, false] },
      ],
      hints: [
        "addWord é o insert comum da Trie.",
        "Para search, escreva um DFS dfs(node, i): letra normal → siga o filho correspondente; '.' → tente TODOS os filhos.",
        "Caso base: i === word.length → retorne node.end.",
      ],
      solution: `class WordDictionary {
  constructor() {
    this.root = { children: {}, end: false };
  }

  addWord(word) {
    let node = this.root;
    for (const c of word) {
      if (!node.children[c]) node.children[c] = { children: {}, end: false };
      node = node.children[c];
    }
    node.end = true;
  }

  search(word) {
    const dfs = (node, i) => {
      if (i === word.length) return node.end;
      const c = word[i];
      if (c === ".") {
        for (const child of Object.values(node.children)) {
          if (dfs(child, i + 1)) return true;
        }
        return false;
      }
      const next = node.children[c];
      return next ? dfs(next, i + 1) : false;
    };
    return dfs(this.root, 0);
  }
}`,
      explanation: `<p>A Trie organiza as palavras por prefixo; o curinga vira uma <b>ramificação</b> no DFS. Letras fixas seguem um único caminho (como em <code>search</code> comum) e só os pontos abrem várias opções — por isso, na prática, a busca é bem mais rápida que comparar com todas as palavras.</p>`,
      complexity: "addWord O(L) · search O(L) sem pontos, até O(26^k · L) com k pontos · Espaço O(total de caracteres)",
    },
    {
      id: "word-search-ii",
      title: "Caça-Palavras II",
      difficulty: "Difícil",
      leetcode: 212,
      fn: "findWords",
      params: ["board", "words"],
      compare: "unordered",
      description: `<p>Dado um tabuleiro <code>board</code> de letras <code>m x n</code> e uma lista de palavras <code>words</code>, retorne <b>todas as palavras</b> da lista que podem ser formadas no tabuleiro.</p>
<p>Uma palavra é formada por células <b>adjacentes</b> (horizontal ou vertical). A mesma célula não pode ser usada mais de uma vez na mesma palavra. A ordem da resposta não importa.</p>`,
      examples: [
        {
          input: 'board = [["o","a","a","n"],["e","t","a","e"],["i","h","k","r"],["i","f","l","v"]], words = ["oath","pea","eat","rain"]',
          output: '["eat","oath"]',
        },
        { input: 'board = [["a","b"],["c","d"]], words = ["abcb"]', output: "[]" },
      ],
      starter: `function findWords(board, words) {
  
}`,
      tests: [
        {
          args: [[["o", "a", "a", "n"], ["e", "t", "a", "e"], ["i", "h", "k", "r"], ["i", "f", "l", "v"]], ["oath", "pea", "eat", "rain"]],
          expected: ["eat", "oath"],
        },
        { args: [[["a", "b"], ["c", "d"]], ["abcb"]], expected: [] },
        { args: [[["a"]], ["a"]], expected: ["a"] },
        { args: [[["a", "a"]], ["aaa"]], expected: [] },
        {
          args: [[["a", "b"], ["c", "d"]], ["ab", "cb", "ad", "bd", "ac", "ca", "da", "bc", "db", "adcb", "dabc", "abb", "acb"]],
          expected: ["ab", "bd", "ac", "ca", "db"],
        },
        {
          args: [[["a", "b", "c"], ["a", "e", "d"], ["a", "f", "g"]], ["abcdefg", "gfedcbaaa", "eaabcdgfa", "befa", "dgc", "ade"]],
          expected: ["abcdefg", "befa", "eaabcdgfa", "gfedcbaaa"],
        },
      ],
      hints: [
        "Rodar o Word Search (backtracking) uma vez por palavra é lento. Coloque TODAS as palavras numa Trie.",
        "Faça backtracking a partir de cada célula andando na Trie junto: se a letra da célula não é filho do nó atual, pare (poda).",
        "Guarde a palavra completa no nó final (node.word). Ao encontrá-la, adicione ao resultado e zere node.word para não repetir.",
      ],
      solution: `function findWords(board, words) {
  const root = { children: {}, word: null };
  for (const w of words) {
    let node = root;
    for (const c of w) {
      if (!node.children[c]) node.children[c] = { children: {}, word: null };
      node = node.children[c];
    }
    node.word = w;
  }
  const m = board.length, n = board[0].length;
  const res = [];
  const dfs = (r, c, parent) => {
    const ch = board[r][c];
    const node = parent.children[ch];
    if (!node) return;                       // poda: prefixo inexistente
    if (node.word !== null) {
      res.push(node.word);
      node.word = null;                      // evita duplicatas
    }
    board[r][c] = "#";                       // marca como visitada
    if (r > 0) dfs(r - 1, c, node);
    if (r + 1 < m) dfs(r + 1, c, node);
    if (c > 0) dfs(r, c - 1, node);
    if (c + 1 < n) dfs(r, c + 1, node);
    board[r][c] = ch;                        // desfaz (backtracking)
  };
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) dfs(r, c, root);
  }
  return res;
}`,
      explanation: `<p>A Trie transforma "procurar k palavras" em <b>um único</b> backtracking: cada passo no tabuleiro é também um passo na Trie. Assim que o prefixo formado não existe em nenhuma palavra, o ramo inteiro é cortado — é essa poda que torna a solução viável. Guardar <code>word</code> no nó final evita montar strings durante a busca.</p>`,
      complexity: "Tempo O(m · n · 4 · 3^(L−1)) no pior caso, L = maior palavra · Espaço O(total de caracteres das palavras)",
    },
  ],
});
