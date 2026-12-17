window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "backtracking",
  order: 16,
  title: "Backtracking",
  level: "Avançado",
  icon: "🌳",
  summary: "Explore sistematicamente todas as escolhas possíveis construindo a resposta passo a passo: escolher → explorar → desfazer. Com poda, corte cedo os ramos que não podem dar certo.",
  signals: [
    "\"Todas as\" combinações / permutações / subconjuntos / partições",
    "Gerar todas as strings/configurações válidas (parênteses, N-Rainhas, Sudoku)",
    "Procurar um caminho num grid sem repetir células (palavra no tabuleiro)",
    "Entrada pequena (n ≤ ~15–20): o enunciado \"permite\" complexidade exponencial",
    "Cada passo é uma escolha entre algumas opções e a resposta é uma sequência de escolhas",
  ],
  lesson: [
    {
      title: "A ideia: uma árvore de decisões",
      video: "videos/16-backtracking.mp4",
      html: `
        <p>Imagine gerar todos os subconjuntos de <code>[1, 2, 3]</code>. Para cada número você faz uma <b>escolha</b>: pegar ou não pegar. Essas escolhas formam uma <b>árvore de decisão</b>:</p>
        <ul>
          <li>cada <b>nível</b> da árvore é uma decisão (o número 1, depois o 2, depois o 3);</li>
          <li>cada <b>caminho da raiz até uma folha</b> é uma resposta completa.</li>
        </ul>
        <p><b>Backtracking</b> é simplesmente percorrer essa árvore com DFS (recursão). A parte esperta: em vez de criar uma cópia do caminho em cada nó, usamos <b>um único array <code>path</code></b> que cresce quando descemos e encolhe quando voltamos.</p>`,
    },
    {
      title: "Escolher → explorar → desfazer",
      html: `
        <p>Todo backtracking tem o mesmo ritmo:</p>
        <ol>
          <li><b>Escolher</b>: <code>path.push(opção)</code> (e marcar como usada, se for o caso).</li>
          <li><b>Explorar</b>: chamar a recursão para decidir o resto.</li>
          <li><b>Desfazer</b>: <code>path.pop()</code> (e desmarcar) — volta ao estado anterior para testar a próxima opção.</li>
        </ol>
        <p>O "desfazer" é o que dá nome à técnica: <i>back-track</i>, voltar pelo mesmo caminho. Como o estado é restaurado depois de cada ramo, os ramos irmãos não se contaminam.</p>
        <p>Quando chegamos a uma resposta completa, guardamos uma <b>cópia</b>: <code>res.push(path.slice())</code>. Sem a cópia, todas as respostas apontariam para o mesmo array — que no fim estará vazio!</p>`,
    },
    { title: "Veja funcionando: árvore dos subconjuntos", demo: "subsets-tree" },
    {
      title: "Template",
      html: `<p>Ajuste três coisas: <b>quando parar</b> (caso base), <b>quais são as opções</b> em cada passo e <b>o que é inválido</b> (poda).</p>`,
      code: `function backtrack(entrada) {
  const res = [];
  const path = [];

  function dfs(inicio /*, outro estado */) {
    if (completo(path)) {           // caso base
      res.push(path.slice());       // COPIA o caminho!
      return;
    }
    for (let i = inicio; i < entrada.length; i++) {
      if (invalido(entrada[i])) continue;   // poda
      path.push(entrada[i]);        // 1. escolher
      dfs(i + 1);                   // 2. explorar
      path.pop();                   // 3. desfazer
    }
  }

  dfs(0);
  return res;
}`,
    },
    {
      title: "Poda: cortar ramos sem futuro",
      html: `
        <p>A árvore completa costuma ser gigantesca (2ⁿ, n!...). <b>Podar</b> é parar de descer assim que sabemos que um ramo não pode gerar resposta válida:</p>
        <ul>
          <li><b>Combination Sum</b>: se a soma já passou do alvo, pare (e com o array ordenado, pare o <code>for</code> inteiro).</li>
          <li><b>Parênteses</b>: nunca feche mais do que abriu.</li>
          <li><b>N-Rainhas</b>: só coloque uma rainha numa casa que não está sob ataque.</li>
        </ul>
        <p>A poda não muda a complexidade de pior caso no papel, mas na prática transforma "impossível" em "instantâneo". Veja as N-Rainhas: a maioria das casas é descartada sem explorar nada.</p>`,
    },
    { title: "Veja funcionando: 4 Rainhas com poda", demo: "nqueens" },
    {
      title: "Variações, armadilhas e complexidade",
      html: `
        <ul>
          <li><b>Subconjuntos / combinações</b>: use um índice <code>inicio</code> e só olhe para frente (<code>i + 1</code>) → evita gerar <code>[1,2]</code> e <code>[2,1]</code>.</li>
          <li><b>Reusar o mesmo elemento</b> (Combination Sum): recurse com <code>i</code> em vez de <code>i + 1</code>.</li>
          <li><b>Permutações</b>: a ordem importa → percorra <b>todos</b> os índices e use um array <code>usado[]</code>.</li>
          <li><b>Entrada com duplicatas</b>: ordene e pule <code>if (i &gt; inicio &amp;&amp; nums[i] === nums[i-1]) continue</code>.</li>
          <li><b>Grid</b> (Word Search): marque a célula como visitada antes de descer e desmarque ao voltar.</li>
        </ul>
        <p><b>Armadilhas:</b> esquecer de copiar o <code>path</code>; esquecer de desfazer (<code>pop</code>/desmarcar); desfazer no lugar errado (fora do <code>for</code>).</p>
        <p><b>Complexidade:</b> exponencial por natureza — subconjuntos O(n · 2ⁿ), permutações O(n · n!). Espaço O(n) para a recursão + o tamanho da saída.</p>`,
    },
  ],
  demos: [
    {
      id: "subsets-tree",
      title: "Subconjuntos de [1, 2, 3]: pega ou não pega?",
      frames: function () {
        const nums = [1, 2, 3];
        const label = (arr) => (arr.length ? arr.join(",") : "∅");
        const full = new Array(15).fill(null);
        const shown = new Array(15).fill(null);
        const F = [];
        const res = [];
        const path = [];
        const visited = [];
        const leaves = [];
        function dfs(node, d) {
          full[node] = label(path);
          shown[node] = full[node];
          visited.push(node);
          if (d === nums.length) {
            res.push(label(path));
            leaves.push(node);
            F.push({ kind: "tree", tree: shown.slice(), active: node, done: leaves.slice(), aux: [{ label: "path", items: path.slice() }, { label: "Resultado", items: res.slice() }], note: `Folha! Decidimos todos os números → registra uma <b>cópia</b> de path: [${path.join(",")}].` });
            return;
          }
          F.push({ kind: "tree", tree: shown.slice(), active: node, done: leaves.slice(), aux: [{ label: "path", items: path.slice() }, { label: "Resultado", items: res.slice() }], note: d === 0 ? "Raiz: path vazio. Primeira decisão: pegar o <b>1</b> ou não?" : `path = [${path.join(",")}]. Próxima decisão: e o <b>${nums[d]}</b>?` });
          dfs(2 * node + 1, d + 1);
          path.push(nums[d]);
          dfs(2 * node + 2, d + 1);
          path.pop();
        }
        dfs(0, 0);
        F.push({ kind: "tree", tree: shown.slice(), done: leaves.slice(), aux: [{ label: "Resultado", items: res.slice() }], note: `Fim! Esquerda = "não pega", direita = "pega". As ${res.length} folhas são os 2³ subconjuntos. ` });
        return F;
      },
    },
    {
      id: "nqueens",
      title: "4 Rainhas: uma por linha, desfazendo quando trava",
      frames: function () {
        const n = 4;
        const board = Array.from({ length: n }, () => new Array(n).fill("·"));
        const cols = new Set();
        const d1 = new Set();
        const d2 = new Set();
        const F = [];
        const snap = (extra) => Object.assign({ kind: "grid", grid: board.map((r) => r.slice()), rowLabels: ["L0", "L1", "L2", "L3"], colLabels: ["C0", "C1", "C2", "C3"] }, extra);
        const queens = () => {
          const q = [];
          for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (board[r][c] === "♛") q.push([r, c]);
          return q;
        };
        let found = false;
        F.push(snap({ note: "Colocamos uma rainha por <b>linha</b>. Em cada linha, testamos as colunas da esquerda para a direita." }));
        function solve(r) {
          if (r === n) {
            found = true;
            F.push(snap({ done: queens(), note: "4 rainhas sem nenhum ataque → <b>solução encontrada!</b> " }));
            return;
          }
          const atacadas = [];
          let tentou = false;
          for (let c = 0; c < n && !found; c++) {
            if (cols.has(c) || d1.has(r - c) || d2.has(r + c)) {
              atacadas.push(c);
              continue;
            }
            board[r][c] = "♛";
            cols.add(c);
            d1.add(r - c);
            d2.add(r + c);
            const podadas = atacadas.length ? `${atacadas.length > 1 ? "colunas" : "coluna"} ${atacadas.join(", ")} sob ataque (<b>podada${atacadas.length > 1 ? "s" : ""}</b>). ` : "";
            F.push(snap({ active: [r, c], done: queens(), note: `Linha ${r}: ${podadas}Coloca rainha em (${r}, ${c})${r + 1 < n ? ` e desce para a linha ${r + 1}` : ""}.` }));
            atacadas.length = 0;
            tentou = true;
            solve(r + 1);
            if (found) return;
            board[r][c] = "·";
            cols.delete(c);
            d1.delete(r - c);
            d2.delete(r + c);
            F.push(snap({ highlight: [[r, c]], done: queens(), note: `Nenhuma continuação a partir de (${r}, ${c}) → <b>desfaz</b> e tenta a próxima coluna.` }));
          }
          if (!found) {
            F.push(snap({ highlight: Array.from({ length: n }, (_, c) => [r, c]), done: queens(), note: tentou ? `Linha ${r}: nenhuma coluna restante é segura → acabaram as opções, volta para a linha ${r - 1}.` : `Linha ${r}: todas as colunas estão sob ataque → beco sem saída, volta para a linha ${r - 1}.` }));
          }
        }
        solve(0);
        return F;
      },
    },
  ],
  problems: [
    {
      id: "subsets",
      title: "Subconjuntos",
      difficulty: "Médio",
      leetcode: 78,
      fn: "subsets",
      params: ["nums"],
      compare: "unorderedNested",
      description: `<p>Dado um array <code>nums</code> de elementos <b>distintos</b>, retorne <b>todos os subconjuntos possíveis</b> (o conjunto das partes).</p>
<p>A resposta não pode ter subconjuntos duplicados e pode estar em qualquer ordem.</p>`,
      examples: [
        { input: "nums = [1,2,3]", output: "[[],[1],[2],[1,2],[3],[1,3],[2,3],[1,2,3]]" },
        { input: "nums = [0]", output: "[[],[0]]" },
      ],
      starter: `function subsets(nums) {
  // Dica: para cada número, duas escolhas — pega ou não pega.
}`,
      tests: [
        { args: [[1, 2, 3]], expected: [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]] },
        { args: [[0]], expected: [[], [0]] },
        { args: [[]], expected: [[]] },
        { args: [[1, 2]], expected: [[], [1], [2], [1, 2]] },
        { args: [[5, -1]], expected: [[], [5], [-1], [5, -1]] },
        { args: [[4, 1, 0]], expected: [[], [4], [1], [0], [4, 1], [4, 0], [1, 0], [4, 1, 0]] },
      ],
      hints: [
        "Desenhe a árvore de decisão: no nível i você decide se nums[i] entra ou não.",
        "dfs(i): se i === nums.length, registre path.slice(). Senão, chame dfs(i + 1) sem o número, e depois com ele (push → dfs → pop).",
        "Não esqueça do subconjunto vazio — ele aparece naturalmente na folha mais à esquerda.",
      ],
      solution: `function subsets(nums) {
  const res = [];
  const path = [];
  function dfs(i) {
    if (i === nums.length) {
      res.push(path.slice());
      return;
    }
    dfs(i + 1);            // não pega nums[i]
    path.push(nums[i]);    // escolher
    dfs(i + 1);            // explorar
    path.pop();            // desfazer
  }
  dfs(0);
  return res;
}`,
      explanation: `<p>É literalmente a árvore da demo: cada nível decide um número, e as 2ⁿ folhas são os subconjuntos. O <code>path</code> é compartilhado e restaurado com <code>pop()</code>; por isso guardamos <code>path.slice()</code>.</p>`,
      complexity: "Tempo O(n · 2ⁿ) · Espaço O(n) (fora a saída)",
    },
    {
      id: "permutations",
      title: "Permutações",
      difficulty: "Médio",
      leetcode: 46,
      fn: "permute",
      params: ["nums"],
      compare: "unordered",
      description: `<p>Dado um array <code>nums</code> de inteiros <b>distintos</b>, retorne <b>todas as permutações</b> possíveis, em qualquer ordem.</p>`,
      examples: [
        { input: "nums = [1,2,3]", output: "[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]" },
        { input: "nums = [0,1]", output: "[[0,1],[1,0]]" },
      ],
      starter: `function permute(nums) {
  // Dica: em cada posição, qualquer número ainda não usado pode entrar.
}`,
      tests: [
        { args: [[1, 2, 3]], expected: [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]] },
        { args: [[0, 1]], expected: [[0, 1], [1, 0]] },
        { args: [[1]], expected: [[1]] },
        { args: [[3, 1, 2]], expected: [[3, 1, 2], [3, 2, 1], [1, 3, 2], [1, 2, 3], [2, 3, 1], [2, 1, 3]] },
        { args: [[-1, 5]], expected: [[-1, 5], [5, -1]] },
      ],
      hints: [
        "Diferente de subconjuntos, aqui a ordem importa: [1,2] e [2,1] são respostas diferentes.",
        "Em cada nível, percorra TODOS os índices (não só os da frente) e pule os já usados. Um array booleano usado[] resolve.",
        "Caso base: path.length === nums.length.",
      ],
      solution: `function permute(nums) {
  const res = [];
  const path = [];
  const usado = new Array(nums.length).fill(false);
  function dfs() {
    if (path.length === nums.length) {
      res.push(path.slice());
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (usado[i]) continue;
      usado[i] = true; path.push(nums[i]);   // escolher
      dfs();                                 // explorar
      usado[i] = false; path.pop();          // desfazer
    }
  }
  dfs();
  return res;
}`,
      explanation: `<p>O nível k da árvore escolhe quem ocupa a posição k. Como qualquer número não usado pode ir em qualquer posição, o <code>for</code> começa sempre do 0 e o array <code>usado</code> faz parte do estado — e por isso também precisa ser <b>desfeito</b> na volta.</p>`,
      complexity: "Tempo O(n · n!) · Espaço O(n) (fora a saída)",
    },
    {
      id: "combination-sum",
      title: "Soma de Combinações",
      difficulty: "Médio",
      leetcode: 39,
      fn: "combinationSum",
      params: ["candidates", "target"],
      compare: "unorderedNested",
      description: `<p>Dado um array de inteiros <b>distintos</b> e positivos <code>candidates</code> e um inteiro <code>target</code>, retorne todas as combinações <b>únicas</b> de candidatos cuja soma é <code>target</code>.</p>
<p>O <b>mesmo número pode ser usado quantas vezes quiser</b>. Duas combinações são iguais se usam as mesmas quantidades de cada número. A ordem da resposta não importa.</p>`,
      examples: [
        { input: "candidates = [2,3,6,7], target = 7", output: "[[2,2,3],[7]]" },
        { input: "candidates = [2,3,5], target = 8", output: "[[2,2,2,2],[2,3,3],[3,5]]" },
      ],
      starter: `function combinationSum(candidates, target) {
  
}`,
      tests: [
        { args: [[2, 3, 6, 7], 7], expected: [[2, 2, 3], [7]] },
        { args: [[2, 3, 5], 8], expected: [[2, 2, 2, 2], [2, 3, 3], [3, 5]] },
        { args: [[2], 1], expected: [] },
        { args: [[1], 2], expected: [[1, 1]] },
        { args: [[8, 4], 12], expected: [[4, 4, 4], [4, 8]] },
        { args: [[3, 4, 5], 9], expected: [[3, 3, 3], [4, 5]] },
      ],
      hints: [
        "Para não gerar [2,3,2] e [2,2,3] separadamente, só olhe para frente: dfs(inicio, resta) percorre i de inicio em diante.",
        "Como pode reusar o número, recurse com dfs(i, resta - candidates[i]) — i, não i + 1.",
        "Poda: ordene os candidatos; se candidates[i] > resta, pare o for (os próximos são ainda maiores).",
      ],
      solution: `function combinationSum(candidates, target) {
  candidates.sort((a, b) => a - b);
  const res = [];
  const path = [];
  function dfs(inicio, resta) {
    if (resta === 0) {
      res.push(path.slice());
      return;
    }
    for (let i = inicio; i < candidates.length; i++) {
      if (candidates[i] > resta) break;     // poda
      path.push(candidates[i]);
      dfs(i, resta - candidates[i]);        // i: pode reusar
      path.pop();
    }
  }
  dfs(0, target);
  return res;
}`,
      explanation: `<p>Template de <b>combinações com índice de início</b>: olhar só para frente impede permutações da mesma combinação. Passar <code>i</code> (e não <code>i + 1</code>) permite reutilizar o número. E com o array ordenado, o <code>break</code> poda todos os ramos que estourariam o alvo.</p>`,
      complexity: "Tempo exponencial, ~O(n^(target/min)) · Espaço O(target/min)",
    },
    {
      id: "letter-combinations",
      title: "Combinações de Letras do Telefone",
      difficulty: "Médio",
      leetcode: 17,
      fn: "letterCombinations",
      params: ["digits"],
      compare: "unordered",
      description: `<p>Dada uma string com dígitos de <code>2</code> a <code>9</code>, retorne todas as combinações de letras que o número pode representar, como no teclado de telefone antigo:</p>
<p><code>2: abc · 3: def · 4: ghi · 5: jkl · 6: mno · 7: pqrs · 8: tuv · 9: wxyz</code></p>
<p>Se a string for vazia, retorne <code>[]</code>. A ordem não importa.</p>`,
      examples: [
        { input: 'digits = "23"', output: '["ad","ae","af","bd","be","bf","cd","ce","cf"]' },
        { input: 'digits = ""', output: "[]" },
      ],
      starter: `function letterCombinations(digits) {
  const teclas = { 2: "abc", 3: "def", 4: "ghi", 5: "jkl", 6: "mno", 7: "pqrs", 8: "tuv", 9: "wxyz" };
  
}`,
      tests: [
        { args: ["23"], expected: ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"] },
        { args: [""], expected: [] },
        { args: ["2"], expected: ["a", "b", "c"] },
        { args: ["8"], expected: ["t", "u", "v"] },
        { args: ["79"], expected: ["pw", "px", "py", "pz", "qw", "qx", "qy", "qz", "rw", "rx", "ry", "rz", "sw", "sx", "sy", "sz"] },
        { args: ["234"], expected: ["adg", "adh", "adi", "aeg", "aeh", "aei", "afg", "afh", "afi", "bdg", "bdh", "bdi", "beg", "beh", "bei", "bfg", "bfh", "bfi", "cdg", "cdh", "cdi", "ceg", "ceh", "cei", "cfg", "cfh", "cfi"] },
      ],
      hints: [
        "O nível i da árvore de decisão escolhe uma letra para o dígito digits[i].",
        "dfs(i): se i === digits.length, registre path.join(''). Senão, para cada letra de teclas[digits[i]]: push, dfs(i + 1), pop.",
        "Trate a string vazia à parte: a resposta é [] e não [\"\"].",
      ],
      solution: `function letterCombinations(digits) {
  const teclas = { 2: "abc", 3: "def", 4: "ghi", 5: "jkl", 6: "mno", 7: "pqrs", 8: "tuv", 9: "wxyz" };
  if (!digits.length) return [];
  const res = [];
  const path = [];
  function dfs(i) {
    if (i === digits.length) {
      res.push(path.join(""));
      return;
    }
    for (const letra of teclas[digits[i]]) {
      path.push(letra);
      dfs(i + 1);
      path.pop();
    }
  }
  dfs(0);
  return res;
}`,
      explanation: `<p>Uma árvore onde cada nível tem 3 ou 4 ramos (as letras do dígito). Todo caminho até a folha é válido, então não há poda — é o backtracking "puro", um produto cartesiano.</p>`,
      complexity: "Tempo O(n · 4ⁿ) · Espaço O(n) (fora a saída)",
    },
    {
      id: "generate-parentheses",
      title: "Gerar Parênteses",
      difficulty: "Médio",
      leetcode: 22,
      fn: "generateParenthesis",
      params: ["n"],
      compare: "unordered",
      description: `<p>Dado <code>n</code> pares de parênteses, gere <b>todas as combinações bem formadas</b> (cada <code>(</code> fecha na ordem certa). A ordem da resposta não importa.</p>`,
      examples: [
        { input: "n = 3", output: '["((()))","(()())","(())()","()(())","()()()"]' },
        { input: "n = 1", output: '["()"]' },
      ],
      starter: `function generateParenthesis(n) {
  // Dica: acompanhe quantos parênteses já abriu e fechou.
}`,
      tests: [
        { args: [3], expected: ["((()))", "(()())", "(())()", "()(())", "()()()"] },
        { args: [1], expected: ["()"] },
        { args: [2], expected: ["(())", "()()"] },
        {
          args: [4],
          expected: ["(((())))", "((()()))", "((())())", "((()))()", "(()(()))", "(()()())", "(()())()", "(())(())", "(())()()", "()((()))", "()(()())", "()(())()", "()()(())", "()()()()"],
        },
      ],
      hints: [
        "Gerar todas as 2^(2n) strings e filtrar as válidas funciona, mas é desperdício. Pode antes de construir!",
        "Em cada passo você pode colocar '(' se abertos < n, e ')' se fechados < abertos.",
        "Caso base: o tamanho chegou a 2n.",
      ],
      solution: `function generateParenthesis(n) {
  const res = [];
  const path = [];
  function dfs(abertos, fechados) {
    if (path.length === 2 * n) {
      res.push(path.join(""));
      return;
    }
    if (abertos < n) {
      path.push("(");
      dfs(abertos + 1, fechados);
      path.pop();
    }
    if (fechados < abertos) {
      path.push(")");
      dfs(abertos, fechados + 1);
      path.pop();
    }
  }
  dfs(0, 0);
  return res;
}`,
      explanation: `<p>A poda está nas duas condições: nunca abrir mais que <code>n</code> e nunca fechar mais do que abriu. Com elas, <b>todo ramo explorado gera uma resposta válida</b> — nenhum trabalho é jogado fora.</p>`,
      complexity: "Tempo O(4ⁿ / √n) (números de Catalan) · Espaço O(n)",
    },
    {
      id: "word-search",
      title: "Busca de Palavra",
      difficulty: "Médio",
      leetcode: 79,
      fn: "exist",
      params: ["board", "word"],
      description: `<p>Dado um tabuleiro <code>m x n</code> de letras <code>board</code> e uma string <code>word</code>, retorne <code>true</code> se a palavra existe no tabuleiro.</p>
<p>A palavra deve ser formada por letras de células <b>vizinhas na horizontal ou vertical</b>, e a mesma célula não pode ser usada mais de uma vez.</p>`,
      examples: [
        { input: 'board = [["A","B","C","E"],["S","F","C","S"],["A","D","E","E"]], word = "ABCCED"', output: "true" },
        { input: 'board = (o mesmo), word = "ABCB"', output: "false", explanation: "Precisaria reutilizar o B." },
      ],
      starter: `function exist(board, word) {
  
}`,
      tests: [
        { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "ABCCED"], expected: true },
        { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "SEE"], expected: true },
        { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "ABCB"], expected: false },
        { args: [[["a"]], "a"], expected: true },
        { args: [[["a", "b"], ["c", "d"]], "abdc"], expected: true },
        { args: [[["a", "a"]], "aaa"], expected: false },
      ],
      hints: [
        "Tente começar de cada célula. A partir dela, faça um DFS que tenta casar word[k] com a célula atual.",
        "Se a célula casa, marque-a como usada (ex.: troque por '#'), tente os 4 vizinhos com k + 1, e restaure a letra ao voltar.",
        "Caso base: k === word.length → achou. Pode podar fora do tabuleiro, célula usada ou letra diferente.",
      ],
      solution: `function exist(board, word) {
  const m = board.length, n = board[0].length;
  function dfs(r, c, k) {
    if (k === word.length) return true;
    if (r < 0 || c < 0 || r >= m || c >= n || board[r][c] !== word[k]) return false;
    const letra = board[r][c];
    board[r][c] = "#";                       // escolher (marca visitado)
    const achou = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) ||
                  dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
    board[r][c] = letra;                     // desfazer
    return achou;
  }
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (dfs(r, c, 0)) return true;
    }
  }
  return false;
}`,
      explanation: `<p>Backtracking num <b>grid</b>: a "escolha" é entrar numa célula, e o estado a desfazer é a marcação de visitado. Marcar no próprio tabuleiro (com <code>'#'</code>) evita um Set extra; restaurar a letra ao voltar permite que outros caminhos usem essa célula.</p>`,
      complexity: "Tempo O(m · n · 3^L), L = tamanho da palavra · Espaço O(L)",
    },
    {
      id: "n-queens-ii",
      title: "N-Rainhas II",
      difficulty: "Difícil",
      leetcode: 52,
      fn: "totalNQueens",
      params: ["n"],
      description: `<p>O problema das <b>N-Rainhas</b> é colocar <code>n</code> rainhas num tabuleiro <code>n x n</code> de modo que nenhuma ataque outra (mesma linha, coluna ou diagonal).</p>
<p>Dado <code>n</code>, retorne o <b>número de soluções distintas</b>.</p>`,
      examples: [
        { input: "n = 4", output: "2" },
        { input: "n = 1", output: "1" },
      ],
      starter: `function totalNQueens(n) {
  // Dica: uma rainha por linha. Guarde colunas e diagonais ocupadas.
}`,
      tests: [
        { args: [4], expected: 2 },
        { args: [1], expected: 1 },
        { args: [2], expected: 0 },
        { args: [3], expected: 0 },
        { args: [5], expected: 10 },
        { args: [6], expected: 4 },
        { args: [8], expected: 92 },
      ],
      hints: [
        "Como cada linha tem exatamente uma rainha, a recursão decide a coluna da rainha da linha r.",
        "Uma casa (r, c) está sob ataque se a coluna c, a diagonal r - c ou a anti-diagonal r + c já estiverem ocupadas. Use três Sets.",
        "Coloque (adicione aos Sets), recurse para r + 1 e remova dos Sets ao voltar. Conte quando r === n.",
      ],
      solution: `function totalNQueens(n) {
  const cols = new Set(), diag = new Set(), anti = new Set();
  let total = 0;
  function dfs(r) {
    if (r === n) {
      total++;
      return;
    }
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || diag.has(r - c) || anti.has(r + c)) continue; // poda
      cols.add(c); diag.add(r - c); anti.add(r + c);
      dfs(r + 1);
      cols.delete(c); diag.delete(r - c); anti.delete(r + c);
    }
  }
  dfs(0);
  return total;
}`,
      explanation: `<p>A estrutura "uma por linha" já elimina conflitos de linha. Os Sets transformam a checagem de ataque em O(1): todas as casas de uma diagonal ↘ têm o mesmo <code>r - c</code>, e de uma ↙ o mesmo <code>r + c</code>. A poda descarta a maioria das casas sem explorar nada — veja a demo das 4 rainhas.</p>`,
      complexity: "Tempo O(n!) · Espaço O(n)",
    },
  ],
});
