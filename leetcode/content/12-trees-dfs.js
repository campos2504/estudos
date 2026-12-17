window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "trees-dfs",
  order: 12,
  title: "Árvores: DFS (recursão)",
  level: "Intermediário",
  icon: "🌳",
  summary: "Resolver o problema para a árvore inteira confiando que a recursão já resolveu para cada subárvore. A pergunta central: o que eu preciso que meus filhos me retornem?",
  signals: [
    "A entrada é uma árvore binária (TreeNode)",
    "A resposta de um nó depende das respostas das subárvores (altura, soma, diâmetro...)",
    "Caminhos da raiz até as folhas (soma de caminho, validar limites)",
    "Comparar/transformar árvores (espelhar, igualdade, ancestral comum)",
    "Precisa visitar todos os nós e a ordem pré/em/pós importa",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/12-trees-dfs.mp4",
      html: `
        <p>Uma árvore é uma estrutura <b>recursiva</b>: cada nó é a raiz de uma árvore menor. Por isso, quase todo problema de árvore vira:</p>
        <ol>
          <li><b>Caso base</b>: nó <code>null</code> → retorne algo trivial (0, true, null...).</li>
          <li><b>Confie na recursão</b>: chame a função para <code>left</code> e <code>right</code> e assuma que ela devolve a resposta certa para cada subárvore.</li>
          <li><b>Combine</b>: use as duas respostas + o valor do nó para responder pelo nó atual.</li>
        </ol>
        <p>Essa forma de andar — descer até o fundo de um galho antes de ir para o próximo — é a <b>DFS</b> (busca em profundidade). A pilha de chamadas da recursão faz o papel da pilha.</p>`,
    },
    {
      title: "Pré, em e pós-ordem",
      html: `
        <p>A diferença é <b>quando</b> você processa o nó em relação aos filhos:</p>
        <ul>
          <li><b>Pré-ordem</b> (nó → esq → dir): decide algo <i>antes</i> de descer. Ideal para <b>passar estado para baixo</b> (soma acumulada, limites min/max).</li>
          <li><b>Em-ordem</b> (esq → nó → dir): numa <b>BST</b>, visita os valores em ordem crescente.</li>
          <li><b>Pós-ordem</b> (esq → dir → nó): precisa da resposta dos filhos <i>primeiro</i>. Ideal para <b>retornar para cima</b> (altura, diâmetro, "achei p ou q").</li>
        </ul>
        <p>A pergunta-chave do padrão: <i>"o que eu preciso que meus filhos me retornem?"</i> — e, às vezes, <i>"o que eu preciso dizer para os meus filhos?"</i></p>`,
    },
    { title: "Veja funcionando: retornar para cima (altura)", demo: "depth" },
    {
      title: "Template: retornar para cima (pós-ordem)",
      html: `<p>Cada chamada devolve um "resumo" da sua subárvore. Se a resposta final não é exatamente o que o pai precisa (ex.: diâmetro), guarde-a numa variável externa e <b>retorne</b> o que o pai precisa (ex.: altura).</p>`,
      code: `function resolver(root) {
  let melhor = 0;                 // resposta global (se precisar)
  function dfs(node) {
    if (!node) return 0;          // caso base
    const esq = dfs(node.left);   // confie na recursão
    const dir = dfs(node.right);
    melhor = Math.max(melhor, esq + dir); // usa os dois lados aqui
    return 1 + Math.max(esq, dir);        // devolve o que o PAI precisa
  }
  dfs(root);
  return melhor;
}`,
    },
    { title: "Veja funcionando: passar estado para baixo (soma do caminho)", demo: "pathsum" },
    {
      title: "Template: passar estado para baixo (pré-ordem)",
      html: `<p>O estado viaja como <b>parâmetro</b>: cada filho recebe uma versão atualizada (soma restante, limites, profundidade). Ao voltar da recursão, o estado do pai continua intacto.</p>`,
      code: `function dfs(node, estado) {
  if (!node) return false;
  const novo = atualizar(estado, node.val);
  if (!node.left && !node.right) return ehResposta(novo); // folha
  return dfs(node.left, novo) || dfs(node.right, novo);
}`,
    },
    {
      title: "Armadilhas comuns + complexidade",
      html: `
        <ul>
          <li>Confundir <b>folha</b> (sem filhos) com <b>null</b>: "caminho raiz-folha" exige parar numa folha de verdade.</li>
          <li>Validar BST olhando só o pai: o limite vem de <b>todos</b> os ancestrais → passe <code>min</code>/<code>max</code> para baixo.</li>
          <li>Retornar a resposta global em vez do que o pai precisa (diâmetro ≠ altura).</li>
          <li>Esquecer que valores podem ser <b>negativos</b> (ex.: max path sum — ignore contribuições negativas com <code>Math.max(0, ...)</code>).</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) tempo (cada nó visitado uma vez) e O(h) espaço da pilha de recursão (h = altura: O(log n) balanceada, O(n) no pior caso).</p>`,
    },
  ],
  demos: [
    {
      id: "depth",
      title: "Profundidade máxima (pós-ordem)",
      frames: function () {
        // formato heap: filhos de i em 2i+1 e 2i+2
        const tree = [3, 9, 20, 4, null, 15, 7, null, null, null, null, 1];
        const F = [];
        const has = (i) => i < tree.length && tree[i] !== null;
        const stack = [];
        const done = [];
        const res = {};
        function dfs(i) {
          if (!has(i)) return 0;
          stack.push(String(tree[i]));
          F.push({ kind: "tree", tree, active: i, done: done.slice(), aux: [{ label: "Pilha de chamadas", items: stack.slice() }], note: `Entrou em ${tree[i]}. Antes de responder, preciso da altura dos filhos → desce.` });
          const L = dfs(2 * i + 1);
          const R = dfs(2 * i + 2);
          const h = 1 + Math.max(L, R);
          res[tree[i]] = h;
          done.push(i);
          F.push({ kind: "tree", tree, active: i, done: done.slice(), aux: [{ label: "Pilha de chamadas", items: stack.slice() }], vars: { esq: L, dir: R, retorna: h }, note: `Filhos de ${tree[i]} devolveram esq = ${L} e dir = ${R}. Retorna 1 + max(${L}, ${R}) = ${h} para o pai.` });
          stack.pop();
          return h;
        }
        F.push({ kind: "tree", tree, note: "Queremos a profundidade máxima. Cada nó vai perguntar aos filhos: \"qual a sua altura?\" (null responde 0)." });
        const ans = dfs(0);
        F.push({ kind: "tree", tree, done: done.slice(), vars: { resposta: ans }, note: `A raiz recebeu as respostas e devolveu ${ans}. Repare: cada nó só terminou DEPOIS dos filhos (pós-ordem).` });
        return F;
      },
    },
    {
      id: "pathsum",
      title: "Existe caminho raiz→folha com soma 22? (pré-ordem)",
      frames: function () {
        const tree = [5, 4, 8, 11, null, 13, 4, 7, 2];
        const target = 22;
        const F = [];
        const has = (i) => i < tree.length && tree[i] !== null;
        const path = [];
        const visited = [];
        let found = false;
        function dfs(i, resto) {
          if (found || !has(i)) return false;
          path.push(i);
          visited.push(i);
          const r = resto - tree[i];
          const leaf = !has(2 * i + 1) && !has(2 * i + 2);
          if (leaf) {
            if (r === 0) {
              found = true;
              F.push({ kind: "tree", tree, active: i, done: path.slice(), aux: [{ label: "Caminho", items: path.map((k) => String(tree[k])) }], vars: { recebeu: resto, resto: r }, note: `Folha ${tree[i]} e o resto chegou a 0! Caminho ${path.map((k) => tree[k]).join(" → ")} soma ${target} ` });
            } else {
              F.push({ kind: "tree", tree, active: i, highlight: path.slice(0, -1), aux: [{ label: "Caminho", items: path.map((k) => String(tree[k])) }], vars: { recebeu: resto, resto: r }, note: `Folha ${tree[i]}, mas sobrou ${r} ≠ 0. Esse caminho não serve → volta.` });
            }
            path.pop();
            return r === 0;
          }
          F.push({ kind: "tree", tree, active: i, highlight: path.slice(0, -1), aux: [{ label: "Caminho", items: path.map((k) => String(tree[k])) }], vars: { recebeu: resto, resto: r }, note: `Em ${tree[i]}: recebi "falta ${resto}". Passo para os filhos "falta ${resto} - ${tree[i]} = ${r}".` });
          const ok = dfs(2 * i + 1, r) || dfs(2 * i + 2, r);
          path.pop();
          return ok;
        }
        F.push({ kind: "tree", tree, vars: { target }, note: "Aqui a informação desce: cada nó diz aos filhos quanto ainda FALTA para chegar em 22." });
        dfs(0, target);
        return F;
      },
    },
  ],
  problems: [
    {
      id: "max-depth-binary-tree",
      title: "Profundidade Máxima da Árvore Binária",
      difficulty: "Fácil",
      leetcode: 104,
      fn: "maxDepth",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, retorne sua <b>profundidade máxima</b>: o número de nós no caminho mais longo da raiz até uma folha.</p>`,
      examples: [
        { input: "root = [3,9,20,null,null,15,7]", output: "3" },
        { input: "root = [1,null,2]", output: "2" },
      ],
      starter: `// TreeNode { val, left, right }
function maxDepth(root) {
  // Dica: o que você precisa que cada filho te retorne?
}`,
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expected: 3 },
        { args: [[1, null, 2]], expected: 2 },
        { args: [[]], expected: 0 },
        { args: [[0]], expected: 1 },
        { args: [[1, 2, 3, 4, null, null, 5, 6]], expected: 4 },
      ],
      hints: [
        "Árvore vazia (null) tem profundidade 0.",
        "A profundidade de um nó é 1 + o maior entre as profundidades dos filhos.",
      ],
      solution: `function maxDepth(root) {
  if (!root) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}`,
      explanation: `<p>O exemplo mais puro de <b>retornar para cima</b>: cada filho devolve a própria altura e o nó combina com <code>1 + max</code>. Pós-ordem, porque só sabemos a resposta depois de ouvir os filhos.</p>`,
      complexity: "Tempo O(n) · Espaço O(h)",
    },
    {
      id: "invert-binary-tree",
      title: "Inverter Árvore Binária",
      difficulty: "Fácil",
      leetcode: 226,
      fn: "invertTree",
      params: ["root"],
      argTypes: ["tree"],
      returnType: "tree",
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, <b>espelhe</b> a árvore (troque esquerda e direita de todos os nós) e retorne a raiz.</p>`,
      examples: [
        { input: "root = [4,2,7,1,3,6,9]", output: "[4,7,2,9,6,3,1]" },
        { input: "root = [2,1,3]", output: "[2,3,1]" },
      ],
      starter: `// TreeNode { val, left, right }
function invertTree(root) {
  
}`,
      tests: [
        { args: [[4, 2, 7, 1, 3, 6, 9]], expected: [4, 7, 2, 9, 6, 3, 1] },
        { args: [[2, 1, 3]], expected: [2, 3, 1] },
        { args: [[]], expected: [] },
        { args: [[1, 2]], expected: [1, null, 2] },
        { args: [[1, 2, 3, 4, null, null, 5]], expected: [1, 3, 2, 5, null, null, 4] },
      ],
      hints: [
        "Para espelhar uma árvore: espelhe a subárvore esquerda, espelhe a direita e troque as duas de lugar.",
        "Caso base: null continua null.",
      ],
      solution: `function invertTree(root) {
  if (!root) return null;
  const left = invertTree(root.left);
  const right = invertTree(root.right);
  root.left = right;
  root.right = left;
  return root;
}`,
      explanation: `<p>Confie na recursão: <code>invertTree(root.left)</code> devolve a subárvore esquerda já espelhada. O nó só precisa trocar os dois lados. Funciona igualmente em pré-ordem (troca primeiro, depois desce).</p>`,
      complexity: "Tempo O(n) · Espaço O(h)",
    },
    {
      id: "same-tree",
      title: "Mesma Árvore",
      difficulty: "Fácil",
      leetcode: 100,
      fn: "isSameTree",
      params: ["p", "q"],
      argTypes: ["tree", "tree"],
      description: `<p>Dadas as raízes <code>p</code> e <code>q</code> de duas árvores binárias, retorne <code>true</code> se elas forem <b>iguais</b>: mesma estrutura e mesmos valores em cada posição.</p>`,
      examples: [
        { input: "p = [1,2,3], q = [1,2,3]", output: "true" },
        { input: "p = [1,2], q = [1,null,2]", output: "false" },
      ],
      starter: `// TreeNode { val, left, right }
function isSameTree(p, q) {
  
}`,
      tests: [
        { args: [[1, 2, 3], [1, 2, 3]], expected: true },
        { args: [[1, 2], [1, null, 2]], expected: false },
        { args: [[1, 2, 1], [1, 1, 2]], expected: false },
        { args: [[], []], expected: true },
        { args: [[1], []], expected: false },
        { args: [[1, 2, 3, 4], [1, 2, 3, 4]], expected: true },
      ],
      hints: [
        "Se os dois são null → iguais. Se só um é null, ou os valores diferem → diferentes.",
        "Senão, as árvores são iguais se as esquerdas forem iguais E as direitas forem iguais.",
      ],
      solution: `function isSameTree(p, q) {
  if (!p && !q) return true;
  if (!p || !q || p.val !== q.val) return false;
  return isSameTree(p.left, q.left) && isSameTree(p.right, q.right);
}`,
      explanation: `<p>DFS em <b>duas árvores ao mesmo tempo</b>. Os casos base cuidam da estrutura (null contra null), e a recursão compara as subárvores correspondentes. O <code>&amp;&amp;</code> interrompe na primeira diferença.</p>`,
      complexity: "Tempo O(n) · Espaço O(h)",
    },
    {
      id: "diameter-binary-tree",
      title: "Diâmetro da Árvore Binária",
      difficulty: "Fácil",
      leetcode: 543,
      fn: "diameterOfBinaryTree",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, retorne o <b>diâmetro</b>: o número de <b>arestas</b> do caminho mais longo entre quaisquer dois nós. Esse caminho pode ou não passar pela raiz.</p>`,
      examples: [
        { input: "root = [1,2,3,4,5]", output: "3", explanation: "Caminho 4 → 2 → 1 → 3 (ou 5 → 2 → 1 → 3)." },
        { input: "root = [1,2]", output: "1" },
      ],
      starter: `// TreeNode { val, left, right }
function diameterOfBinaryTree(root) {
  // Dica: o filho te retorna a ALTURA; o diâmetro fica numa variável externa.
}`,
      tests: [
        { args: [[1, 2, 3, 4, 5]], expected: 3 },
        { args: [[1, 2]], expected: 1 },
        { args: [[]], expected: 0 },
        { args: [[1]], expected: 0 },
        { args: [[1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8]], expected: 6 },
      ],
      hints: [
        "O caminho mais longo que tem um nó como \"ponto mais alto\" mede alturaEsq + alturaDir (em arestas).",
        "Calcule a altura com DFS e, em cada nó, atualize melhor = max(melhor, esq + dir).",
        "Retorne para o pai a altura (1 + max(esq, dir)), não o diâmetro.",
      ],
      solution: `function diameterOfBinaryTree(root) {
  let best = 0;
  function height(node) {
    if (!node) return 0;
    const L = height(node.left);
    const R = height(node.right);
    best = Math.max(best, L + R);
    return 1 + Math.max(L, R);
  }
  height(root);
  return best;
}`,
      explanation: `<p>O caso clássico em que <b>a resposta ≠ o que o pai precisa</b>. O pai só pode estender um caminho que desce por <i>um</i> lado (altura), mas o diâmetro em cada nó usa <i>os dois</i> lados. Por isso o diâmetro vai para uma variável externa enquanto a função retorna a altura.</p>`,
      complexity: "Tempo O(n) · Espaço O(h)",
    },
    {
      id: "path-sum",
      title: "Soma de Caminho",
      difficulty: "Fácil",
      leetcode: 112,
      fn: "hasPathSum",
      params: ["root", "targetSum"],
      argTypes: ["tree"],
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária e um inteiro <code>targetSum</code>, retorne <code>true</code> se existir um caminho da <b>raiz até uma folha</b> cuja soma dos valores seja <code>targetSum</code>.</p>
<p>Uma <b>folha</b> é um nó sem filhos.</p>`,
      examples: [
        { input: "root = [5,4,8,11,null,13,4,7,2,null,null,null,1], targetSum = 22", output: "true", explanation: "5 → 4 → 11 → 2 = 22." },
        { input: "root = [1,2,3], targetSum = 5", output: "false" },
      ],
      starter: `// TreeNode { val, left, right }
function hasPathSum(root, targetSum) {
  // Dica: passe para os filhos quanto ainda falta.
}`,
      tests: [
        { args: [[5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1], 22], expected: true },
        { args: [[1, 2, 3], 5], expected: false },
        { args: [[], 0], expected: false },
        { args: [[1, 2], 1], expected: false },
        { args: [[-2, null, -3], -5], expected: true },
        { args: [[1], 1], expected: true },
      ],
      hints: [
        "Cada nó subtrai o próprio valor do alvo e passa o resto para os filhos.",
        "A verificação acontece só na FOLHA: resto === 0? Árvore vazia nunca tem caminho.",
      ],
      solution: `function hasPathSum(root, targetSum) {
  if (!root) return false;
  const resto = targetSum - root.val;
  if (!root.left && !root.right) return resto === 0;
  return hasPathSum(root.left, resto) || hasPathSum(root.right, resto);
}`,
      explanation: `<p><b>Passar estado para baixo</b>: o "quanto falta" desce como parâmetro (pré-ordem). Cuidado com o caso <code>[1,2], 1</code>: a raiz sozinha soma 1, mas ela não é folha, então não conta.</p>`,
      complexity: "Tempo O(n) · Espaço O(h)",
    },
    {
      id: "validate-bst",
      title: "Validar Árvore Binária de Busca",
      difficulty: "Médio",
      leetcode: 98,
      fn: "isValidBST",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, determine se ela é uma <b>BST válida</b>:</p>
<ul>
<li>A subárvore esquerda de um nó contém apenas valores <b>estritamente menores</b> que ele.</li>
<li>A subárvore direita contém apenas valores <b>estritamente maiores</b>.</li>
<li>As duas subárvores também são BSTs.</li>
</ul>`,
      examples: [
        { input: "root = [2,1,3]", output: "true" },
        { input: "root = [5,1,4,null,null,3,6]", output: "false", explanation: "O 4 está à direita do 5, mas é menor que 5." },
      ],
      starter: `// TreeNode { val, left, right }
function isValidBST(root) {
  // Dica: cada nó precisa estar dentro de um intervalo (min, max).
}`,
      tests: [
        { args: [[2, 1, 3]], expected: true },
        { args: [[5, 1, 4, null, null, 3, 6]], expected: false },
        { args: [[5, 4, 6, null, null, 3, 7]], expected: false },
        { args: [[1, 1]], expected: false },
        { args: [[]], expected: true },
        { args: [[2147483647]], expected: true },
        { args: [[10, 5, 15, null, null, 11, 20]], expected: true },
      ],
      hints: [
        "Comparar só com o pai não basta: em [5,4,6,null,null,3,7], o 3 é menor que o pai 6, mas está à direita do 5.",
        "Passe para baixo um intervalo aberto (lo, hi). Ao ir para a esquerda, hi vira node.val; para a direita, lo vira node.val.",
        "Comece com (-Infinity, Infinity).",
      ],
      solution: `function isValidBST(root) {
  function dfs(node, lo, hi) {
    if (!node) return true;
    if (node.val <= lo || node.val >= hi) return false;
    return dfs(node.left, lo, node.val) && dfs(node.right, node.val, hi);
  }
  return dfs(root, -Infinity, Infinity);
}`,
      explanation: `<p><b>Passar estado para baixo</b>: o intervalo permitido acumula as restrições de <b>todos os ancestrais</b>. Alternativa: uma travessia <b>em-ordem</b> de uma BST visita valores estritamente crescentes — basta conferir se cada valor é maior que o anterior.</p>`,
      complexity: "Tempo O(n) · Espaço O(h)",
    },
    {
      id: "lca-binary-tree",
      title: "Menor Ancestral Comum",
      difficulty: "Médio",
      leetcode: 236,
      fn: "lowestCommonAncestor",
      params: ["root", "p", "q"],
      argTypes: ["tree"],
      description: `<p>Dada uma árvore binária, encontre o <b>menor ancestral comum</b> (LCA) de dois nós: o nó mais profundo que tem os dois como descendentes (um nó é descendente de si mesmo).</p>
<p><b>Adaptação deste app:</b> <code>p</code> e <code>q</code> são os <b>valores</b> (inteiros) dos dois nós, e você deve retornar o <b>valor</b> do ancestral. Os valores da árvore são únicos e <code>p</code> e <code>q</code> sempre existem.</p>`,
      examples: [
        { input: "root = [3,5,1,6,2,0,8,null,null,7,4], p = 5, q = 1", output: "3" },
        { input: "root = [3,5,1,6,2,0,8,null,null,7,4], p = 5, q = 4", output: "5", explanation: "5 é ancestral de 4, e um nó é ancestral de si mesmo." },
      ],
      starter: `// TreeNode { val, left, right }
// p e q são VALORES; retorne o VALOR do ancestral.
function lowestCommonAncestor(root, p, q) {
  // Dica: o que cada subárvore te retorna? "achei p ou q aqui embaixo"?
}`,
      tests: [
        { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 1], expected: 3 },
        { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 4], expected: 5 },
        { args: [[1, 2], 1, 2], expected: 1 },
        { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 6, 4], expected: 5 },
        { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 7, 8], expected: 3 },
        { args: [[1, 2, 3, null, 4], 4, 3], expected: 1 },
      ],
      hints: [
        "Faça a DFS retornar o nó p ou q se encontrar um deles na subárvore (ou null se não encontrar nenhum).",
        "Se o nó atual é p ou q, retorne ele mesmo.",
        "Se a esquerda E a direita retornaram algo, o nó atual é o LCA. Se só um lado retornou, propague esse lado.",
      ],
      solution: `function lowestCommonAncestor(root, p, q) {
  function dfs(node) {
    if (!node) return null;
    if (node.val === p || node.val === q) return node;
    const L = dfs(node.left);
    const R = dfs(node.right);
    if (L && R) return node;
    return L || R;
  }
  const lca = dfs(root);
  return lca ? lca.val : null;
}`,
      explanation: `<p>Pós-ordem com a pergunta certa: <i>"você achou p ou q aí embaixo?"</i>. O primeiro nó (de baixo para cima) que recebe "sim" dos <b>dois</b> lados é o LCA; ele então sobe como resposta. Se um nó é p e o outro está abaixo dele, retornamos p cedo — e está certo, pois p é o próprio ancestral.</p>`,
      complexity: "Tempo O(n) · Espaço O(h)",
    },
    {
      id: "binary-tree-max-path-sum",
      title: "Soma Máxima de Caminho na Árvore",
      difficulty: "Difícil",
      leetcode: 124,
      fn: "maxPathSum",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Um <b>caminho</b> numa árvore binária é uma sequência de nós em que cada par vizinho é ligado por uma aresta; cada nó aparece no máximo uma vez. O caminho não precisa passar pela raiz e tem pelo menos um nó.</p>
<p>A <b>soma</b> do caminho é a soma dos valores dos seus nós. Dada a raiz <code>root</code> (não vazia), retorne a <b>maior soma</b> possível de um caminho. Os valores podem ser negativos.</p>`,
      examples: [
        { input: "root = [1,2,3]", output: "6", explanation: "2 → 1 → 3." },
        { input: "root = [-10,9,20,null,null,15,7]", output: "42", explanation: "15 → 20 → 7." },
      ],
      starter: `// TreeNode { val, left, right }
function maxPathSum(root) {
  // Dica: parecido com o diâmetro, mas somando valores.
}`,
      tests: [
        { args: [[1, 2, 3]], expected: 6 },
        { args: [[-10, 9, 20, null, null, 15, 7]], expected: 42 },
        { args: [[-3]], expected: -3 },
        { args: [[2, -1]], expected: 2 },
        { args: [[-1, -2, -3]], expected: -1 },
        { args: [[5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1]], expected: 48 },
      ],
      hints: [
        "Mesma estrutura do diâmetro: o pai só pode estender um caminho que desce por UM lado; o melhor caminho em cada nó pode usar os DOIS lados.",
        "Defina ganho(node) = node.val + max(0, ganho(esq), ganho(dir)) — ignore um lado se ele for negativo.",
        "Em cada nó, atualize best = max(best, node.val + max(0, esq) + max(0, dir)). Comece best em -Infinity.",
      ],
      solution: `function maxPathSum(root) {
  let best = -Infinity;
  function gain(node) {
    if (!node) return 0;
    const L = Math.max(0, gain(node.left));
    const R = Math.max(0, gain(node.right));
    best = Math.max(best, node.val + L + R);
    return node.val + Math.max(L, R);
  }
  gain(root);
  return best;
}`,
      explanation: `<p>É o <b>diâmetro com pesos</b>. A função retorna ao pai o melhor caminho que <b>desce por um único lado</b> (o único que o pai consegue estender), enquanto a variável global considera o caminho "em V" que usa os dois lados. <code>Math.max(0, ...)</code> descarta subárvores que só atrapalham, e <code>best = -Infinity</code> trata árvores só com negativos.</p>`,
      complexity: "Tempo O(n) · Espaço O(h)",
    },
  ],
});
