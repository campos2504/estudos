window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "trees-bfs",
  order: 13,
  title: "Árvores: BFS (por níveis)",
  level: "Intermediário",
  icon: "🌊",
  summary: "Percorrer a árvore camada por camada usando uma fila. Congelando o tamanho da fila no início de cada nível, você sabe exatamente quais nós pertencem a ele.",
  signals: [
    "\"Por nível\", \"camada\", \"linha\" da árvore",
    "O primeiro/último nó de cada nível (vista lateral)",
    "Menor profundidade / caminho mais curto até uma folha",
    "Médias, máximos ou larguras por nível",
    "Ordem zigue-zague ou de baixo para cima",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/13-trees-bfs.mp4",
      html: `
        <p>A DFS mergulha fundo num galho antes de olhar o vizinho. A <b>BFS</b> (busca em largura) faz o contrário: visita <b>todos os nós da profundidade 0</b>, depois <b>todos da profundidade 1</b>, depois os da 2...</p>
        <p>A estrutura que garante essa ordem é a <b>fila</b> (FIFO): quem entra primeiro sai primeiro. Ao tirar um nó, colocamos os filhos <b>no fim</b> da fila — eles só serão processados depois de todos que já estavam esperando, ou seja, depois do nível atual inteiro.</p>`,
    },
    {
      title: "Por que funciona? (o truque do size)",
      html: `
        <p>A fila sozinha mistura níveis: em certo momento ela tem o fim do nível 2 e o começo do nível 3. Para separar, usamos um truque simples:</p>
        <p>No início de cada iteração do loop externo, a fila contém <b>exatamente</b> os nós de um nível. Então guardamos <code>const size = queue.length</code> e processamos <b>só esses</b> <code>size</code> nós. Os filhos que entrarem nesse meio-tempo ficam para a próxima rodada.</p>
        <p>Pronto: dentro do loop interno você sabe o nível, a posição de cada nó no nível (primeiro? último?) e pode montar respostas "por nível".</p>`,
    },
    { title: "Veja funcionando: nível a nível", demo: "levels" },
    {
      title: "Template: BFS por níveis",
      html: `<p>Este esqueleto resolve quase todos os problemas do padrão. Muda só o que você faz com <code>level</code>.</p>`,
      code: `function bfs(root) {
  if (!root) return [];
  const result = [];
  const queue = [root];
  while (queue.length) {
    const size = queue.length;      // congela o nível atual
    const level = [];
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    result.push(level);             // ou média, último, máximo...
  }
  return result;
}`,
    },
    {
      title: "Variações",
      html: `
        <ul>
          <li><b>Vista lateral</b>: guarde só o nó com <code>i === size - 1</code> (último do nível).</li>
          <li><b>Zigue-zague</b>: alterne um booleano a cada nível e inverta <code>level</code> quando necessário.</li>
          <li><b>Menor profundidade</b>: retorne assim que tirar da fila a primeira <b>folha</b> — a BFS garante que ela está no nível mais raso.</li>
          <li><b>Largura</b>: coloque na fila pares <code>[nó, índice]</code>, com filhos em <code>2i</code> e <code>2i+1</code>; a largura é <code>último - primeiro + 1</code>.</li>
        </ul>`,
    },
    { title: "Veja funcionando: largura com índices", demo: "width" },
    {
      title: "Armadilhas comuns + complexidade",
      html: `
        <ul>
          <li>Ler <code>queue.length</code> na condição do <code>for</code> → ela muda enquanto você adiciona filhos! Congele em <code>size</code>.</li>
          <li>Esquecer a árvore vazia: <code>[null]</code> na fila quebra tudo.</li>
          <li><code>queue.shift()</code> é O(n) em JS. Para árvores enormes, use um índice <code>head</code> em vez de remover do início.</li>
          <li>Na largura, índices dobram a cada nível e estouram → <b>normalize</b> subtraindo o primeiro índice do nível.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) tempo e O(w) espaço, onde w é a maior largura (até ~n/2 no último nível).</p>`,
    },
  ],
  demos: [
    {
      id: "levels",
      title: "Level order de [1,2,3,4,5,null,6]",
      frames: function () {
        // formato heap: filhos de i em 2i+1 e 2i+2
        const tree = [1, 2, 3, 4, 5, null, 6];
        const has = (i) => i < tree.length && tree[i] !== null;
        const F = [];
        const done = [];
        const result = [];
        const queue = [0];
        const show = (q) => q.map((i) => String(tree[i]));
        F.push({ kind: "tree", tree, aux: [{ label: "Fila", items: show(queue) }], note: "A fila começa só com a raiz." });
        let depth = 0;
        while (queue.length) {
          const size = queue.length;
          const levelIdx = queue.slice();
          const level = [];
          F.push({ kind: "tree", tree, highlight: levelIdx, done: done.slice(), aux: [{ label: "Fila", items: show(queue) }, { label: "Resultado", items: result.map((l) => "[" + l.join(",") + "]") }], vars: { nível: depth, size }, note: `Início do nível ${depth}: a fila tem ${size} nó(s) — exatamente os desse nível. size = ${size}.` });
          for (let k = 0; k < size; k++) {
            const i = queue.shift();
            level.push(tree[i]);
            const kids = [];
            if (has(2 * i + 1)) { queue.push(2 * i + 1); kids.push(tree[2 * i + 1]); }
            if (has(2 * i + 2)) { queue.push(2 * i + 2); kids.push(tree[2 * i + 2]); }
            done.push(i);
            F.push({ kind: "tree", tree, active: i, highlight: levelIdx, done: done.slice(), aux: [{ label: "Fila", items: show(queue) }, { label: "Nível atual", items: level.map(String) }], vars: { nível: depth, size, k }, note: `Tira ${tree[i]} da fila${kids.length ? ` e coloca os filhos (${kids.join(", ")}) no FIM` : " (é folha, não tem filhos)"}.` });
          }
          result.push(level);
          depth++;
        }
        F.push({ kind: "tree", tree, done: done.slice(), aux: [{ label: "Resultado", items: result.map((l) => "[" + l.join(",") + "]") }], note: "Fila vazia: todos os níveis processados, em ordem." });
        return F;
      },
    },
    {
      id: "width",
      title: "Largura máxima com índices normalizados",
      frames: function () {
        const tree = [1, 3, 2, 5, 3, null, 9];
        const has = (i) => i < tree.length && tree[i] !== null;
        const F = [];
        const done = [];
        let queue = [[0, 0]]; // [índice no heap, posição]
        let best = 0;
        F.push({ kind: "tree", tree, aux: [{ label: "Fila [valor@pos]", items: ["1@0"] }], note: "Cada nó carrega uma posição: filhos de pos ficam em 2·pos e 2·pos+1, como se a árvore fosse completa (nós ausentes também \"ocupam\" lugar)." });
        let depth = 0;
        while (queue.length) {
          const start = queue[0][1];
          const width = queue[queue.length - 1][1] - start + 1;
          best = Math.max(best, width);
          const idx = queue.map((x) => x[0]);
          F.push({ kind: "tree", tree, highlight: idx, done: done.slice(), aux: [{ label: "Fila [valor@pos]", items: queue.map(([i, p]) => `${tree[i]}@${p}`) }], vars: { nível: depth, largura: width, melhor: best }, note: `Nível ${depth}: posições de ${start} a ${queue[queue.length - 1][1]} → largura ${width}. Os buracos no meio contam!` });
          const next = [];
          for (const [i, p] of queue) {
            const norm = p - start;
            if (has(2 * i + 1)) next.push([2 * i + 1, 2 * norm]);
            if (has(2 * i + 2)) next.push([2 * i + 2, 2 * norm + 1]);
            done.push(i);
          }
          if (next.length) F.push({ kind: "tree", tree, highlight: next.map((x) => x[0]), done: done.slice(), aux: [{ label: "Fila [valor@pos]", items: next.map(([i, p]) => `${tree[i]}@${p}`) }], vars: { melhor: best }, note: `Antes de gerar os filhos subtraímos ${start} (a posição do primeiro do nível). Assim os números não explodem, e as diferenças continuam as mesmas.` });
          queue = next;
          depth++;
        }
        F.push({ kind: "tree", tree, done: done.slice(), vars: { resposta: best }, note: `Largura máxima = ${best}.` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "average-of-levels",
      title: "Média dos Níveis",
      difficulty: "Fácil",
      leetcode: 637,
      fn: "averageOfLevels",
      params: ["root"],
      argTypes: ["tree"],
      compare: "float",
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, retorne um array com a <b>média dos valores</b> de cada nível, de cima para baixo. Respostas a até <code>10⁻⁵</code> da correta são aceitas.</p>`,
      examples: [
        { input: "root = [3,9,20,null,null,15,7]", output: "[3.0,14.5,11.0]", explanation: "Nível 0: 3. Nível 1: (9+20)/2 = 14.5. Nível 2: (15+7)/2 = 11." },
      ],
      starter: `// TreeNode { val, left, right }
function averageOfLevels(root) {
  // Dica: BFS com const size = queue.length.
}`,
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expected: [3, 14.5, 11] },
        { args: [[3, 9, 20, 15, 7]], expected: [3, 14.5, 11] },
        { args: [[1]], expected: [1] },
        { args: [[2147483647, 2147483647, 2147483647]], expected: [2147483647, 2147483647] },
        { args: [[1, 2, 3, 4, 5, null, 6]], expected: [1, 2.5, 5] },
        { args: [[]], expected: [] },
      ],
      hints: [
        "Use o template de BFS por níveis.",
        "Dentro do nível, some os valores e divida por size no final.",
      ],
      solution: `function averageOfLevels(root) {
  if (!root) return [];
  const res = [];
  const queue = [root];
  while (queue.length) {
    const size = queue.length;
    let sum = 0;
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      sum += node.val;
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    res.push(sum / size);
  }
  return res;
}`,
      explanation: `<p>O template puro: em vez de guardar a lista de valores do nível, acumulamos a soma. Como <code>size</code> foi congelado, ele é exatamente a quantidade de nós do nível.</p>`,
      complexity: "Tempo O(n) · Espaço O(w)",
    },
    {
      id: "min-depth-binary-tree",
      title: "Profundidade Mínima da Árvore Binária",
      difficulty: "Fácil",
      leetcode: 111,
      fn: "minDepth",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, retorne a <b>profundidade mínima</b>: o número de nós no caminho mais curto da raiz até a <b>folha</b> mais próxima.</p>
<p>Uma folha é um nó sem filhos.</p>`,
      examples: [
        { input: "root = [3,9,20,null,null,15,7]", output: "2", explanation: "3 → 9." },
        { input: "root = [2,null,3,null,4,null,5,null,6]", output: "5", explanation: "A única folha é o 6." },
      ],
      starter: `// TreeNode { val, left, right }
function minDepth(root) {
  // Dica: com BFS, a primeira folha encontrada é a mais rasa.
}`,
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expected: 2 },
        { args: [[2, null, 3, null, 4, null, 5, null, 6]], expected: 5 },
        { args: [[]], expected: 0 },
        { args: [[1]], expected: 1 },
        { args: [[1, 2]], expected: 2 },
        { args: [[1, 2, 3, 4, 5]], expected: 2 },
      ],
      hints: [
        "Cuidado: um nó com só um filho NÃO é folha. Em [1,2], a resposta é 2, não 1.",
        "Faça BFS por níveis contando a profundidade e retorne assim que encontrar um nó sem filhos.",
      ],
      solution: `function minDepth(root) {
  if (!root) return 0;
  const queue = [root];
  let depth = 0;
  while (queue.length) {
    depth++;
    const size = queue.length;
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      if (!node.left && !node.right) return depth;
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
  }
  return depth;
}`,
      explanation: `<p>Por que BFS aqui? Ela explora em ordem de profundidade, então a <b>primeira folha</b> que aparece é a mais rasa e podemos parar na hora — sem visitar o resto da árvore. A DFS também resolve, mas precisa olhar todos os caminhos.</p>`,
      complexity: "Tempo O(n) · Espaço O(w)",
    },
    {
      id: "level-order-traversal",
      title: "Travessia por Níveis",
      difficulty: "Médio",
      leetcode: 102,
      fn: "levelOrder",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, retorne os valores dos nós <b>nível por nível</b>, da esquerda para a direita: um array de arrays, um por nível.</p>`,
      examples: [
        { input: "root = [3,9,20,null,null,15,7]", output: "[[3],[9,20],[15,7]]" },
        { input: "root = []", output: "[]" },
      ],
      starter: `// TreeNode { val, left, right }
function levelOrder(root) {
  
}`,
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expected: [[3], [9, 20], [15, 7]] },
        { args: [[1]], expected: [[1]] },
        { args: [[]], expected: [] },
        { args: [[1, 2, 3, 4, 5, 6, 7]], expected: [[1], [2, 3], [4, 5, 6, 7]] },
        { args: [[1, 2, null, 3, null, 4]], expected: [[1], [2], [3], [4]] },
      ],
      hints: [
        "Use uma fila começando com a raiz (se ela existir).",
        "No início de cada nível, guarde size = queue.length e tire exatamente size nós, adicionando os filhos ao fim.",
      ],
      solution: `function levelOrder(root) {
  if (!root) return [];
  const res = [];
  const queue = [root];
  while (queue.length) {
    const size = queue.length;
    const level = [];
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    res.push(level);
  }
  return res;
}`,
      explanation: `<p>Este é <b>o</b> template. Todo problema deste padrão é uma variação dele — vale a pena escrever até sair de memória.</p>`,
      complexity: "Tempo O(n) · Espaço O(w)",
    },
    {
      id: "right-side-view",
      title: "Vista Lateral Direita",
      difficulty: "Médio",
      leetcode: 199,
      fn: "rightSideView",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Imagine-se do <b>lado direito</b> de uma árvore binária. Retorne os valores dos nós que você consegue ver, de cima para baixo.</p>`,
      examples: [
        { input: "root = [1,2,3,null,5,null,4]", output: "[1,3,4]" },
        { input: "root = [1,2,3,4]", output: "[1,3,4]", explanation: "O 4 está à esquerda, mas é o único do seu nível, então aparece." },
      ],
      starter: `// TreeNode { val, left, right }
function rightSideView(root) {
  // Dica: qual nó de cada nível é visível pela direita?
}`,
      tests: [
        { args: [[1, 2, 3, null, 5, null, 4]], expected: [1, 3, 4] },
        { args: [[1, null, 3]], expected: [1, 3] },
        { args: [[]], expected: [] },
        { args: [[1, 2, 3, 4]], expected: [1, 3, 4] },
        { args: [[1, 2]], expected: [1, 2] },
      ],
      hints: [
        "Você vê exatamente um nó por nível: o mais à direita.",
        "No template de BFS, o último nó do nível é o de índice i === size - 1.",
      ],
      solution: `function rightSideView(root) {
  if (!root) return [];
  const res = [];
  const queue = [root];
  while (queue.length) {
    const size = queue.length;
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      if (i === size - 1) res.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
  }
  return res;
}`,
      explanation: `<p>A BFS por níveis entrega cada nível da esquerda para a direita, então o último nó de cada rodada é o visível. Note o caso <code>[1,2,3,4]</code>: o "lado direito" não é só seguir <code>.right</code> — um nó da esquerda aparece se for o único do nível.</p>`,
      complexity: "Tempo O(n) · Espaço O(w)",
    },
    {
      id: "zigzag-level-order",
      title: "Travessia em Zigue-zague",
      difficulty: "Médio",
      leetcode: 103,
      fn: "zigzagLevelOrder",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, retorne os valores por nível em <b>zigue-zague</b>: o nível 0 da esquerda para a direita, o nível 1 da direita para a esquerda, o nível 2 da esquerda para a direita, e assim por diante.</p>`,
      examples: [
        { input: "root = [3,9,20,null,null,15,7]", output: "[[3],[20,9],[15,7]]" },
      ],
      starter: `// TreeNode { val, left, right }
function zigzagLevelOrder(root) {
  
}`,
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expected: [[3], [20, 9], [15, 7]] },
        { args: [[1]], expected: [[1]] },
        { args: [[]], expected: [] },
        { args: [[1, 2, 3, 4, 5, 6, 7]], expected: [[1], [3, 2], [4, 5, 6, 7]] },
        { args: [[1, 2, 3, 4, null, null, 5]], expected: [[1], [3, 2], [4, 5]] },
      ],
      hints: [
        "Faça a BFS normal por níveis (sempre enfileirando esquerda e depois direita).",
        "Mantenha um booleano leftToRight que alterna a cada nível; quando for false, inverta o array do nível (ou insira com unshift).",
      ],
      solution: `function zigzagLevelOrder(root) {
  if (!root) return [];
  const res = [];
  const queue = [root];
  let leftToRight = true;
  while (queue.length) {
    const size = queue.length;
    const level = [];
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      if (leftToRight) level.push(node.val);
      else level.unshift(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    res.push(level);
    leftToRight = !leftToRight;
  }
  return res;
}`,
      explanation: `<p>A ordem da <b>fila</b> não muda — só a forma como montamos o <code>level</code>. Mexer na ordem de enfileirar os filhos é tentador, mas bagunça os níveis seguintes. (Para evitar o custo do <code>unshift</code>, dá para preencher <code>level[size - 1 - i]</code>.)</p>`,
      complexity: "Tempo O(n) · Espaço O(w)",
    },
    {
      id: "max-width-binary-tree",
      title: "Largura Máxima da Árvore Binária",
      difficulty: "Médio",
      leetcode: 662,
      fn: "widthOfBinaryTree",
      params: ["root"],
      argTypes: ["tree"],
      description: `<p>Dada a raiz <code>root</code> de uma árvore binária, retorne a <b>largura máxima</b> entre todos os níveis.</p>
<p>A largura de um nível é a distância entre o nó mais à esquerda e o mais à direita (ambos não nulos), <b>contando as posições nulas entre eles</b> como se a árvore fosse completa. A resposta cabe num inteiro de 32 bits, mas os índices intermediários podem ser enormes.</p>`,
      examples: [
        { input: "root = [1,3,2,5,3,null,9]", output: "4", explanation: "Último nível: 5, 3, null, 9 → largura 4." },
        { input: "root = [1,3,2,5,null,null,9,6,null,7]", output: "7", explanation: "Último nível: 6 e 7 com 5 posições vazias entre eles." },
      ],
      starter: `// TreeNode { val, left, right }
function widthOfBinaryTree(root) {
  // Dica: enfileire [nó, posição]; filhos em 2*pos e 2*pos + 1.
}`,
      tests: [
        { args: [[1, 3, 2, 5, 3, null, 9]], expected: 4 },
        { args: [[1, 3, 2, 5, null, null, 9, 6, null, 7]], expected: 7 },
        { args: [[1, 3, 2, 5]], expected: 2 },
        { args: [[1]], expected: 1 },
        { args: [[]], expected: 0 },
        { args: [[1, ...Array(60).fill([null, 1]).flat(), 1, 1]], expected: 2 },
      ],
      hints: [
        "Numere os nós como num heap: se um nó está na posição p, os filhos estão em 2p e 2p+1. A largura do nível é últimaPos - primeiraPos + 1.",
        "Use a BFS por níveis guardando [nó, pos] na fila.",
        "Numa corrente de 60 níveis, 2^60 perde precisão em JS. Antes de gerar os filhos, subtraia a posição do primeiro nó do nível.",
      ],
      solution: `function widthOfBinaryTree(root) {
  if (!root) return 0;
  let best = 0;
  let queue = [[root, 0]];
  while (queue.length) {
    const start = queue[0][1];
    const end = queue[queue.length - 1][1];
    best = Math.max(best, end - start + 1);
    const next = [];
    for (const [node, pos] of queue) {
      const p = pos - start; // normaliza para não estourar
      if (node.left) next.push([node.left, 2 * p]);
      if (node.right) next.push([node.right, 2 * p + 1]);
    }
    queue = next;
  }
  return best;
}`,
      explanation: `<p>BFS por níveis carregando a <b>posição</b> de cada nó. Como só importa a <b>diferença</b> entre posições do mesmo nível, podemos subtrair a posição inicial do nível sem mudar a resposta — e isso mantém os números pequenos (o último teste é uma corrente de 60 nós que quebraria sem a normalização). Aqui trocamos o <code>size</code> por uma fila nova <code>next</code> a cada nível, outra forma comum de separar os níveis.</p>`,
      complexity: "Tempo O(n) · Espaço O(w)",
    },
  ],
});
