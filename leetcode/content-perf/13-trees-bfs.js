// Pulado: min-depth-binary-tree (a DFS completa também é O(n); não há força bruta natural assintoticamente pior).
window.LC_PERF = window.LC_PERF || {};
(() => {
  // Árvore "espinha": um caminho de `spine` nós pela esquerda; cada nó da espinha tem à direita
  // uma subárvore perfeita de altura `k`. Profunda (h ≈ spine) e com largura limitada (≈ 2^(k+1)),
  // o que mantém a referência iterativa rápida e faz a BFS "um nível por vez via DFS" custar O(n·h).
  const spineTree = (rnd, spine, k) => {
    const val = () => rnd.int(-1000, 1000);
    const perfect = (h) => (h === 0 ? null : { val: val(), left: perfect(h - 1), right: perfect(h - 1) });
    const root = { val: val(), left: null, right: perfect(k) };
    let cur = root;
    for (let i = 1; i < spine; i++) {
      cur.left = { val: val(), left: null, right: perfect(k) };
      cur = cur.left;
    }
    const out = [];
    const queue = [root];
    for (let h = 0; h < queue.length; h++) {
      const node = queue[h];
      if (node) {
        out.push(node.val);
        queue.push(node.left, node.right);
      } else out.push(null);
    }
    while (out.length && out[out.length - 1] === null) out.pop();
    return out;
  };
  const tests = (rnd) => [{ label: "n ≈ 160.000, altura ≈ 5.000", args: [spineTree(rnd, 5000, 5)] }];

  Object.assign(window.LC_PERF, {
    "average-of-levels": {
      expected: "O(n)",
      tests,
      // Mede a altura e, para cada nível d, faz uma DFS até a profundidade d: O(n·h).
      naive: `function averageOfLevels(root) {
  const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
  const h = height(root);
  const res = [];
  for (let d = 0; d < h; d++) {
    let sum = 0, count = 0;
    const visit = (node, depth) => {
      if (!node) return;
      if (depth === d) { sum += node.val; count++; return; }
      visit(node.left, depth + 1);
      visit(node.right, depth + 1);
    };
    visit(root, 0);
    res.push(sum / count);
  }
  return res;
}`,
    },
    "level-order-traversal": {
      expected: "O(n)",
      tests,
      naive: `function levelOrder(root) {
  const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
  const h = height(root);
  const res = [];
  for (let d = 0; d < h; d++) {
    const level = [];
    const visit = (node, depth) => {
      if (!node) return;
      if (depth === d) { level.push(node.val); return; }
      visit(node.left, depth + 1);
      visit(node.right, depth + 1);
    };
    visit(root, 0);
    res.push(level);
  }
  return res;
}`,
    },
    "right-side-view": {
      expected: "O(n)",
      tests,
      // Para cada nível, DFS da direita para a esquerda até achar o primeiro nó daquele nível.
      naive: `function rightSideView(root) {
  const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
  const h = height(root);
  const res = [];
  for (let d = 0; d < h; d++) {
    const find = (node, depth) => {
      if (!node) return null;
      if (depth === d) return node.val;
      const r = find(node.right, depth + 1);
      return r !== null ? r : find(node.left, depth + 1);
    };
    res.push(find(root, 0));
  }
  return res;
}`,
    },
    "zigzag-level-order": {
      expected: "O(n)",
      tests,
      naive: `function zigzagLevelOrder(root) {
  const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
  const h = height(root);
  const res = [];
  for (let d = 0; d < h; d++) {
    const level = [];
    const visit = (node, depth) => {
      if (!node) return;
      if (depth === d) { level.push(node.val); return; }
      visit(node.left, depth + 1);
      visit(node.right, depth + 1);
    };
    visit(root, 0);
    if (d % 2 === 1) level.reverse();
    res.push(level);
  }
  return res;
}`,
    },
    "max-width-binary-tree": {
      expected: "O(n)",
      tests,
      // Uma DFS por nível com posições em BigInt (sem normalizar): O(n·h) operações com números enormes.
      naive: `function widthOfBinaryTree(root) {
  const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
  const h = height(root);
  let best = 0n;
  for (let d = 0; d < h; d++) {
    let lo = null, hi = null;
    const visit = (node, depth, pos) => {
      if (!node) return;
      if (depth === d) {
        if (lo === null || pos < lo) lo = pos;
        if (hi === null || pos > hi) hi = pos;
        return;
      }
      visit(node.left, depth + 1, 2n * pos);
      visit(node.right, depth + 1, 2n * pos + 1n);
    };
    visit(root, 0, 0n);
    if (lo !== null && hi - lo + 1n > best) best = hi - lo + 1n;
  }
  return Number(best);
}`,
    },
  });
})();
