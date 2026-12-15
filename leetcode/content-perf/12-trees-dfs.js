// Pulados: max-depth-binary-tree, invert-binary-tree, same-tree, path-sum (toda solução natural já é O(n)).
// Nos demais, a força bruta recalcula algo da subárvore em cada nó: O(n·h). As entradas são uma "vassoura":
// um caminho longo que termina numa árvore com 128 correntes compridas. A largura de cada nível fica pequena
// (a conversão do array level-order continua rápida) e a altura fica em ~2.000 (sem estourar a recursão).
window.LC_PERF = window.LC_PERF || {};
(() => {
  const SPINE = 1000, LEAVES = 128, CHAIN = 1000;

  // Monta a forma da árvore (ids com filhos L/R) e devolve { n, L, R, order } onde order é a ordem in-order dos ids.
  function shape() {
    const L = [], R = [];
    const add = () => (L.push(-1), R.push(-1), L.length - 1);
    let cur = add();
    for (let i = 1; i < SPINE; i++) cur = L[cur] = add();
    // árvore completa com LEAVES folhas pendurada no fim do caminho
    let level = [cur];
    while (level.length < LEAVES) {
      const next = [];
      for (const v of level) next.push((L[v] = add()), (R[v] = add()));
      level = next;
    }
    for (const leaf of level) {
      let c = leaf;
      for (let i = 0; i < CHAIN; i++) c = L[c] = add();
    }
    const order = [], stack = [];
    let v = 0;
    while (stack.length || v !== -1) {
      while (v !== -1) {
        stack.push(v);
        v = L[v];
      }
      v = stack.pop();
      order.push(v);
      v = R[v];
    }
    return { n: L.length, L, R, order };
  }

  // Serializa no formato level-order do LeetCode com o valor val(id).
  function levelOrder({ L, R }, val) {
    const out = [val(0)], queue = [0];
    for (let h = 0; h < queue.length; h++) {
      for (const c of [L[queue[h]], R[queue[h]]]) {
        if (c === -1) out.push(null);
        else {
          out.push(val(c));
          queue.push(c);
        }
      }
    }
    while (out[out.length - 1] === null) out.pop();
    return out;
  }

  Object.assign(window.LC_PERF, {
    "diameter-binary-tree": {
      expected: "O(n)",
      tests: () => [{ label: "n ≈ 129.000, altura ≈ 2.000", args: [levelOrder(shape(), () => 0)] }],
      // Calcula a altura das subárvores de novo em cada nó: O(n·h).
      naive: `function diameterOfBinaryTree(root) {
  const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
  if (!root) return 0;
  return Math.max(
    height(root.left) + height(root.right),
    diameterOfBinaryTree(root.left),
    diameterOfBinaryTree(root.right)
  );
}`,
    },
    "validate-bst": {
      expected: "O(n)",
      tests: () => {
        const sh = shape();
        const rank = new Array(sh.n);
        sh.order.forEach((id, i) => (rank[id] = i));
        return [{ label: "n ≈ 129.000, altura ≈ 2.000, BST válida", args: [levelOrder(sh, (id) => rank[id])] }];
      },
      // Para cada nó, procura o máximo da subárvore esquerda e o mínimo da direita: O(n·h).
      naive: `function isValidBST(root) {
  const max = (node) => (node ? Math.max(node.val, max(node.left), max(node.right)) : -Infinity);
  const min = (node) => (node ? Math.min(node.val, min(node.left), min(node.right)) : Infinity);
  if (!root) return true;
  if (root.left && max(root.left) >= root.val) return false;
  if (root.right && min(root.right) <= root.val) return false;
  return isValidBST(root.left) && isValidBST(root.right);
}`,
    },
    "lca-binary-tree": {
      expected: "O(n)",
      tests: () => {
        // Valores distintos; p e q são as pontas das duas últimas correntes (as últimas visitadas numa DFS).
        const sh = shape();
        return [{ label: "n ≈ 129.000, altura ≈ 2.000", args: [levelOrder(sh, (id) => id + 1), sh.n, sh.n - CHAIN] }];
      },
      // Em cada nó, procura p e q na subárvore esquerda para decidir o lado: O(n·h).
      naive: `function lowestCommonAncestor(root, p, q) {
  const has = (node, v) => !!node && (node.val === v || has(node.left, v) || has(node.right, v));
  let node = root;
  while (node) {
    if (node.val === p || node.val === q) return node.val;
    const pl = has(node.left, p), ql = has(node.left, q);
    if (pl && ql) node = node.left;
    else if (!pl && !ql) node = node.right;
    else return node.val;
  }
  return null;
}`,
    },
    "binary-tree-max-path-sum": {
      expected: "O(n)",
      tests: (rnd) => [{ label: "n ≈ 129.000, altura ≈ 2.000", args: [levelOrder(shape(), () => rnd.int(-1000, 1000))] }],
      // Recalcula o melhor caminho descendente de cada filho em cada nó: O(n·h).
      naive: `function maxPathSum(root) {
  const down = (node) => (node ? node.val + Math.max(0, down(node.left), down(node.right)) : 0);
  let best = -Infinity;
  const visit = (node) => {
    if (!node) return;
    best = Math.max(best, node.val + Math.max(0, down(node.left)) + Math.max(0, down(node.right)));
    visit(node.left);
    visit(node.right);
  };
  visit(root);
  return best;
}`,
    },
  });
})();
