window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "flood-fill": {
    starter: `def floodFill(image: List[List[int]], sr: int, sc: int, color: int) -> List[List[int]]:

    return image
`,
    solution: `def floodFill(image: List[List[int]], sr: int, sc: int, color: int) -> List[List[int]]:
    original = image[sr][sc]
    if original == color:
        return image  # nada muda (e evita loop infinito)
    m, n = len(image), len(image[0])
    # DFS com pilha explícita: em Python, recursão em grids grandes estoura o limite
    stack = [(sr, sc)]
    image[sr][sc] = color  # pinta = marca visitado
    while stack:
        r, c = stack.pop()
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < m and 0 <= nc < n and image[nr][nc] == original:
                image[nr][nc] = color
                stack.append((nr, nc))
    return image
`,
  },
  "number-of-islands": {
    starter: `def numIslands(grid: List[List[str]]) -> int:
    pass
`,
    solution: `def numIslands(grid: List[List[str]]) -> int:
    m, n = len(grid), len(grid[0])

    def afundar(r: int, c: int) -> None:
        # DFS iterativo: transforma a ilha inteira em "0"
        grid[r][c] = "0"
        stack = [(r, c)]
        while stack:
            r, c = stack.pop()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == "1":
                    grid[nr][nc] = "0"
                    stack.append((nr, nc))

    ilhas = 0
    for r in range(m):
        for c in range(n):
            if grid[r][c] == "1":
                ilhas += 1
                afundar(r, c)
    return ilhas
`,
  },
  "max-area-island": {
    starter: `def maxAreaOfIsland(grid: List[List[int]]) -> int:
    # Dica: faça o DFS RETORNAR o tamanho da ilha.
    pass
`,
    solution: `def maxAreaOfIsland(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])

    def area(r: int, c: int) -> int:
        # DFS iterativo que conta as células visitadas
        grid[r][c] = 0
        stack = [(r, c)]
        total = 0
        while stack:
            r, c = stack.pop()
            total += 1
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == 1:
                    grid[nr][nc] = 0  # visitado
                    stack.append((nr, nc))
        return total

    best = 0
    for r in range(m):
        for c in range(n):
            if grid[r][c] == 1:
                best = max(best, area(r, c))
    return best
`,
  },
  "rotting-oranges": {
    starter: `def orangesRotting(grid: List[List[int]]) -> int:
    # Dica: BFS multi-fonte — todas as podres começam na fila.
    pass
`,
    solution: `def orangesRotting(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    fila = deque()
    frescas = 0
    for r in range(m):
        for c in range(n):
            if grid[r][c] == 2:
                fila.append((r, c))
            elif grid[r][c] == 1:
                frescas += 1
    minutos = 0
    while fila and frescas > 0:
        for _ in range(len(fila)):  # uma camada = um minuto
            r, c = fila.popleft()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == 1:
                    grid[nr][nc] = 2  # apodrece = visitado
                    frescas -= 1
                    fila.append((nr, nc))
        minutos += 1
    return minutos if frescas == 0 else -1
`,
  },
  "pacific-atlantic": {
    starter: `def pacificAtlantic(heights: List[List[int]]) -> List[List[int]]:
    # Dica: pense ao contrário — de cada oceano, quem a água "sobe" para alcançar?
    pass
`,
    solution: `def pacificAtlantic(heights: List[List[int]]) -> List[List[int]]:
    m, n = len(heights), len(heights[0])

    def alcancaveis(fontes: List[Tuple[int, int]]) -> Set[Tuple[int, int]]:
        # DFS multi-fonte a partir da borda, só "subindo" (altura >=)
        vis = set(fontes)
        stack = list(fontes)
        while stack:
            r, c = stack.pop()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if (0 <= nr < m and 0 <= nc < n and (nr, nc) not in vis
                        and heights[nr][nc] >= heights[r][c]):
                    vis.add((nr, nc))
                    stack.append((nr, nc))
        return vis

    pac = alcancaveis([(r, 0) for r in range(m)] + [(0, c) for c in range(n)])
    atl = alcancaveis([(r, n - 1) for r in range(m)] + [(m - 1, c) for c in range(n)])
    return [[r, c] for r, c in pac & atl]
`,
  },
  "shortest-path-binary-matrix": {
    starter: `def shortestPathBinaryMatrix(grid: List[List[int]]) -> int:
    pass
`,
    solution: `def shortestPathBinaryMatrix(grid: List[List[int]]) -> int:
    n = len(grid)
    if grid[0][0] == 1 or grid[n - 1][n - 1] == 1:
        return -1
    DIRS = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]
    fila = deque([(0, 0, 1)])  # (r, c, tamanho do caminho)
    grid[0][0] = 1             # visitado
    while fila:
        r, c, d = fila.popleft()
        if r == n - 1 and c == n - 1:
            return d
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n and grid[nr][nc] == 0:
                grid[nr][nc] = 1  # marca ao enfileirar
                fila.append((nr, nc, d + 1))
    return -1
`,
  },
  "word-ladder": {
    starter: `def ladderLength(beginWord: str, endWord: str, wordList: List[str]) -> int:
    # Dica: cada palavra é um vértice; mudar uma letra é uma aresta.
    pass
`,
    solution: `def ladderLength(beginWord: str, endWord: str, wordList: List[str]) -> int:
    palavras = set(wordList)
    if endWord not in palavras:
        return 0
    letras = "abcdefghijklmnopqrstuvwxyz"
    palavras.discard(beginWord)
    fila = deque([beginWord])
    nivel = 1
    while fila:
        for _ in range(len(fila)):
            palavra = fila.popleft()
            if palavra == endWord:
                return nivel
            for i in range(len(palavra)):
                for ch in letras:
                    cand = palavra[:i] + ch + palavra[i + 1:]
                    if cand in palavras:
                        palavras.remove(cand)  # visitado
                        fila.append(cand)
        nivel += 1
    return 0
`,
  },
});
