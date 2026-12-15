window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "average-of-levels": {
    starter: `def averageOfLevels(root: Optional[TreeNode]) -> List[float]:
    # TreeNode: .val, .left, .right
    # Dica: BFS com deque e size = len(queue) no início de cada nível.
    pass
`,
    solution: `def averageOfLevels(root: Optional[TreeNode]) -> List[float]:
    if not root:
        return []
    res = []
    queue = deque([root])
    while queue:
        size = len(queue)
        total = 0
        for _ in range(size):
            node = queue.popleft()
            total += node.val
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        res.append(total / size)
    return res
`,
  },
  "min-depth-binary-tree": {
    starter: `def minDepth(root: Optional[TreeNode]) -> int:
    # TreeNode: .val, .left, .right
    # Dica: com BFS, a primeira folha encontrada é a mais rasa.
    pass
`,
    solution: `def minDepth(root: Optional[TreeNode]) -> int:
    if not root:
        return 0
    queue = deque([root])
    depth = 0
    while queue:
        depth += 1
        for _ in range(len(queue)):
            node = queue.popleft()
            if not node.left and not node.right:  # primeira folha = mais rasa
                return depth
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
    return depth
`,
  },
  "level-order-traversal": {
    starter: `def levelOrder(root: Optional[TreeNode]) -> List[List[int]]:
    # TreeNode: .val, .left, .right
    pass
`,
    solution: `def levelOrder(root: Optional[TreeNode]) -> List[List[int]]:
    if not root:
        return []
    res = []
    queue = deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):  # len congelado = tamanho do nível
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        res.append(level)
    return res
`,
  },
  "right-side-view": {
    starter: `def rightSideView(root: Optional[TreeNode]) -> List[int]:
    # TreeNode: .val, .left, .right
    # Dica: qual nó de cada nível é visível pela direita?
    pass
`,
    solution: `def rightSideView(root: Optional[TreeNode]) -> List[int]:
    if not root:
        return []
    res = []
    queue = deque([root])
    while queue:
        size = len(queue)
        for i in range(size):
            node = queue.popleft()
            if i == size - 1:  # último do nível
                res.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
    return res
`,
  },
  "zigzag-level-order": {
    starter: `def zigzagLevelOrder(root: Optional[TreeNode]) -> List[List[int]]:
    # TreeNode: .val, .left, .right
    pass
`,
    solution: `def zigzagLevelOrder(root: Optional[TreeNode]) -> List[List[int]]:
    if not root:
        return []
    res = []
    queue = deque([root])
    left_to_right = True
    while queue:
        level = deque()
        for _ in range(len(queue)):
            node = queue.popleft()
            # a fila segue igual; só muda o lado em que montamos o nível
            if left_to_right:
                level.append(node.val)
            else:
                level.appendleft(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        res.append(list(level))
        left_to_right = not left_to_right
    return res
`,
  },
  "max-width-binary-tree": {
    starter: `def widthOfBinaryTree(root: Optional[TreeNode]) -> int:
    # TreeNode: .val, .left, .right
    # Dica: enfileire (nó, posição); filhos em 2*pos e 2*pos + 1.
    pass
`,
    solution: `def widthOfBinaryTree(root: Optional[TreeNode]) -> int:
    if not root:
        return 0
    best = 0
    level = [(root, 0)]
    while level:
        start = level[0][1]
        end = level[-1][1]
        best = max(best, end - start + 1)
        nxt = []
        for node, pos in level:
            p = pos - start  # normaliza (em Python não estoura, mas mantém os números pequenos)
            if node.left:
                nxt.append((node.left, 2 * p))
            if node.right:
                nxt.append((node.right, 2 * p + 1))
        level = nxt
    return best
`,
  },
});
