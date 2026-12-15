window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "find-if-path-exists": {
    starter: `def validPath(n: int, edges: List[List[int]], source: int, destination: int) -> bool:
    # Dica: Union-Find. Una as pontas de cada aresta e compare as raízes no final.
    pass
`,
    solution: `class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:  # path compression (iterativa)
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra  # union by rank
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1
        return True


def validPath(n: int, edges: List[List[int]], source: int, destination: int) -> bool:
    uf = UnionFind(n)
    for u, v in edges:
        uf.union(u, v)
    return uf.find(source) == uf.find(destination)
`,
  },
  "number-connected-components": {
    starter: `def countComponents(n: int, edges: List[List[int]]) -> int:
    # Dica: comece com n componentes; cada união bem-sucedida tira 1.
    pass
`,
    solution: `class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:  # path compression (iterativa)
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra  # union by rank
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1
        return True


def countComponents(n: int, edges: List[List[int]]) -> int:
    uf = UnionFind(n)
    count = n
    for a, b in edges:
        if uf.union(a, b):
            count -= 1
    return count
`,
  },
  "course-schedule": {
    starter: `def canFinish(numCourses: int, prerequisites: List[List[int]]) -> bool:
    # Dica: Kahn. Fila com quem tem grau de entrada 0; conte quantos saem.
    pass
`,
    solution: `def canFinish(numCourses: int, prerequisites: List[List[int]]) -> bool:
    adj = [[] for _ in range(numCourses)]
    indeg = [0] * numCourses
    for a, b in prerequisites:
        adj[b].append(a)
        indeg[a] += 1
    queue = deque(i for i in range(numCourses) if indeg[i] == 0)
    done = 0
    while queue:
        u = queue.popleft()
        done += 1
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return done == numCourses
`,
  },
  "redundant-connection": {
    starter: `def findRedundantConnection(edges: List[List[int]]) -> List[int]:
    # Dica: Union-Find. A primeira aresta cujas pontas já estão juntas fecha um ciclo.
    pass
`,
    solution: `class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:  # path compression (iterativa)
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra  # union by rank
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1
        return True


def findRedundantConnection(edges: List[List[int]]) -> List[int]:
    uf = UnionFind(len(edges) + 1)
    for a, b in edges:
        if not uf.union(a, b):
            return [a, b]
    return []
`,
  },
  "course-schedule-ii": {
    starter: `def findOrder(numCourses: int, prerequisites: List[List[int]]) -> List[int]:
    # Dica: Kahn de novo, mas guarde a ordem em que os nós saem da fila.
    pass
`,
    solution: `def findOrder(numCourses: int, prerequisites: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(numCourses)]
    indeg = [0] * numCourses
    for a, b in prerequisites:
        adj[b].append(a)
        indeg[a] += 1
    queue = deque(i for i in range(numCourses) if indeg[i] == 0)
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return order if len(order) == numCourses else []
`,
  },
  "alien-dictionary": {
    starter: `def alienOrder(words: List[str]) -> str:
    # Dica: compare palavras vizinhas; a primeira letra diferente gera uma aresta. Depois, Kahn.
    pass
`,
    solution: `def alienOrder(words: List[str]) -> str:
    # dict como "conjunto ordenado": mantém a ordem de inserção (set não mantém).
    adj = {c: {} for w in words for c in w}
    indeg = {c: 0 for c in adj}
    for a, b in zip(words, words[1:]):
        if len(a) > len(b) and a.startswith(b):
            return ""
        for x, y in zip(a, b):
            if x != y:
                if y not in adj[x]:
                    adj[x][y] = True
                    indeg[y] += 1
                break  # só a PRIMEIRA diferença importa
    queue = deque(c for c, d in indeg.items() if d == 0)
    out = []
    while queue:
        c = queue.popleft()
        out.append(c)
        for nx in adj[c]:
            indeg[nx] -= 1
            if indeg[nx] == 0:
                queue.append(nx)
    return "".join(out) if len(out) == len(adj) else ""
`,
  },
});
