window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "max-depth-binary-tree": {
    starter: `def maxDepth(root: Optional[TreeNode]) -> int:
    # TreeNode: .val, .left, .right
    # Dica: o que você precisa que cada filho te retorne?
    pass
`,
    solution: `def maxDepth(root: Optional[TreeNode]) -> int:
    if not root:
        return 0
    return 1 + max(maxDepth(root.left), maxDepth(root.right))
`,
  },
  "invert-binary-tree": {
    starter: `def invertTree(root: Optional[TreeNode]) -> Optional[TreeNode]:
    # TreeNode: .val, .left, .right
    pass
`,
    solution: `def invertTree(root: Optional[TreeNode]) -> Optional[TreeNode]:
    if not root:
        return None
    # espelha as subárvores e troca os lados
    root.left, root.right = invertTree(root.right), invertTree(root.left)
    return root
`,
  },
  "same-tree": {
    starter: `def isSameTree(p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
    # TreeNode: .val, .left, .right
    pass
`,
    solution: `def isSameTree(p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
    if not p and not q:
        return True
    if not p or not q or p.val != q.val:
        return False
    return isSameTree(p.left, q.left) and isSameTree(p.right, q.right)
`,
  },
  "diameter-binary-tree": {
    starter: `def diameterOfBinaryTree(root: Optional[TreeNode]) -> int:
    # TreeNode: .val, .left, .right
    # Dica: o filho te retorna a ALTURA; o diâmetro fica numa variável externa.
    pass
`,
    solution: `def diameterOfBinaryTree(root: Optional[TreeNode]) -> int:
    best = 0

    def height(node: Optional[TreeNode]) -> int:
        nonlocal best
        if not node:
            return 0
        L = height(node.left)
        R = height(node.right)
        best = max(best, L + R)   # caminho que "dobra" neste nó
        return 1 + max(L, R)      # o pai só estende um lado

    height(root)
    return best
`,
  },
  "path-sum": {
    starter: `def hasPathSum(root: Optional[TreeNode], targetSum: int) -> bool:
    # TreeNode: .val, .left, .right
    # Dica: passe para os filhos quanto ainda falta.
    pass
`,
    solution: `def hasPathSum(root: Optional[TreeNode], targetSum: int) -> bool:
    if not root:
        return False
    resto = targetSum - root.val
    if not root.left and not root.right:  # só conta na folha
        return resto == 0
    return hasPathSum(root.left, resto) or hasPathSum(root.right, resto)
`,
  },
  "validate-bst": {
    starter: `def isValidBST(root: Optional[TreeNode]) -> bool:
    # TreeNode: .val, .left, .right
    # Dica: cada nó precisa estar dentro de um intervalo (lo, hi).
    pass
`,
    solution: `def isValidBST(root: Optional[TreeNode]) -> bool:
    def dfs(node: Optional[TreeNode], lo: float, hi: float) -> bool:
        if not node:
            return True
        if not (lo < node.val < hi):
            return False
        return dfs(node.left, lo, node.val) and dfs(node.right, node.val, hi)

    return dfs(root, -inf, inf)
`,
  },
  "lca-binary-tree": {
    starter: `def lowestCommonAncestor(root: Optional[TreeNode], p: int, q: int) -> int:
    # TreeNode: .val, .left, .right
    # p e q são VALORES; retorne o VALOR do ancestral.
    # Dica: o que cada subárvore te retorna? "achei p ou q aqui embaixo"?
    pass
`,
    solution: `def lowestCommonAncestor(root: Optional[TreeNode], p: int, q: int) -> int:
    def dfs(node: Optional[TreeNode]) -> Optional[TreeNode]:
        if not node:
            return None
        if node.val == p or node.val == q:
            return node
        L = dfs(node.left)
        R = dfs(node.right)
        if L and R:        # um de cada lado: este nó é o LCA
            return node
        return L or R

    lca = dfs(root)
    return lca.val if lca else None
`,
  },
  "binary-tree-max-path-sum": {
    starter: `def maxPathSum(root: Optional[TreeNode]) -> int:
    # TreeNode: .val, .left, .right
    # Dica: parecido com o diâmetro, mas somando valores.
    pass
`,
    solution: `def maxPathSum(root: Optional[TreeNode]) -> int:
    best = -inf

    def gain(node: Optional[TreeNode]) -> int:
        nonlocal best
        if not node:
            return 0
        L = max(0, gain(node.left))    # ignora lados negativos
        R = max(0, gain(node.right))
        best = max(best, node.val + L + R)  # caminho em "V"
        return node.val + max(L, R)          # o pai só estende um lado

    gain(root)
    return best
`,
  },
});
