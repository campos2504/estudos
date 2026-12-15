window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "network-delay-time": {
    starter: `def networkDelayTime(times: List[List[int]], n: int, k: int) -> int:
    # Dica: Dijkstra a partir de k (heapq com tuplas (dist, nó)); a resposta é a maior distância.
    pass
`,
    solution: `def networkDelayTime(times: List[List[int]], n: int, k: int) -> int:
    adj = [[] for _ in range(n + 1)]
    for u, v, w in times:
        adj[u].append((v, w))
    dist = [inf] * (n + 1)
    dist[k] = 0
    heap = [(0, k)]
    while heap:
        d, u = heappop(heap)
        if d > dist[u]:
            continue  # entrada velha no heap
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heappush(heap, (dist[v], v))
    ans = max(dist[1:])
    return -1 if ans == inf else ans
`,
  },
  "path-max-probability": {
    starter: `def maxProbability(n: int, edges: List[List[int]], succProb: List[float], start_node: int, end_node: int) -> float:
    # Dica: Dijkstra "ao contrário": maximize o produto. heapq é min-heap, então guarde -prob.
    pass
`,
    solution: `def maxProbability(n: int, edges: List[List[int]], succProb: List[float], start_node: int, end_node: int) -> float:
    adj = [[] for _ in range(n)]
    for (a, b), q in zip(edges, succProb):
        adj[a].append((b, q))
        adj[b].append((a, q))
    prob = [0.0] * n
    prob[start_node] = 1.0
    heap = [(-1.0, start_node)]  # max-heap: prob negativa
    while heap:
        p, u = heappop(heap)
        p = -p
        if u == end_node:
            return p
        if p < prob[u]:
            continue
        for v, q in adj[u]:
            if p * q > prob[v]:
                prob[v] = p * q
                heappush(heap, (-prob[v], v))
    return 0.0
`,
  },
  "min-cost-connect-points": {
    starter: `def minCostConnectPoints(points: List[List[int]]) -> int:
    # Dica: Prim no grafo completo. Guarde a menor distância de cada ponto até a árvore.
    pass
`,
    solution: `def minCostConnectPoints(points: List[List[int]]) -> int:
    # Prim O(n²): no grafo completo é melhor que heap ou Kruskal.
    n = len(points)
    min_dist = [inf] * n
    in_tree = [False] * n
    min_dist[0] = 0
    total = 0
    for _ in range(n):
        u = -1
        for i in range(n):
            if not in_tree[i] and (u == -1 or min_dist[i] < min_dist[u]):
                u = i
        in_tree[u] = True
        total += min_dist[u]
        ux, uy = points[u]
        for v in range(n):
            if not in_tree[v]:
                d = abs(ux - points[v][0]) + abs(uy - points[v][1])
                if d < min_dist[v]:
                    min_dist[v] = d
    return total
`,
  },
  "path-minimum-effort": {
    starter: `def minimumEffortPath(heights: List[List[int]]) -> int:
    # Dica: Dijkstra na grade, mas o "custo" do caminho é o MAIOR salto, não a soma.
    pass
`,
    solution: `def minimumEffortPath(heights: List[List[int]]) -> int:
    R, C = len(heights), len(heights[0])
    effort = [[inf] * C for _ in range(R)]
    effort[0][0] = 0
    heap = [(0, 0, 0)]
    while heap:
        e, r, c = heappop(heap)
        if r == R - 1 and c == C - 1:
            return e
        if e > effort[r][c]:
            continue
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C:
                novo = max(e, abs(heights[nr][nc] - heights[r][c]))
                if novo < effort[nr][nc]:
                    effort[nr][nc] = novo
                    heappush(heap, (novo, nr, nc))
    return 0
`,
  },
  "cheapest-flights-k-stops": {
    starter: `def findCheapestPrice(n: int, flights: List[List[int]], src: int, dst: int, k: int) -> int:
    # Dica: Bellman-Ford com k + 1 rodadas, relaxando a partir de uma CÓPIA das distâncias.
    pass
`,
    solution: `def findCheapestPrice(n: int, flights: List[List[int]], src: int, dst: int, k: int) -> int:
    dist = [inf] * n
    dist[src] = 0
    for _ in range(k + 1):
        prev = dist[:]  # usa só as distâncias da rodada anterior
        for u, v, w in flights:
            if prev[u] != inf and prev[u] + w < dist[v]:
                dist[v] = prev[u] + w
    return -1 if dist[dst] == inf else dist[dst]
`,
  },
  "find-city-threshold": {
    starter: `def findTheCity(n: int, edges: List[List[int]], distanceThreshold: int) -> int:
    # Dica: Floyd-Warshall para todas as distâncias; em empate, fique com o maior índice.
    pass
`,
    solution: `def findTheCity(n: int, edges: List[List[int]], distanceThreshold: int) -> int:
    d = [[0 if i == j else inf for j in range(n)] for i in range(n)]
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
        d[v][u] = min(d[v][u], w)
    for k in range(n):
        dk = d[k]
        for i in range(n):
            di = d[i]
            dik = di[k]
            if dik == inf:
                continue
            for j in range(n):
                if dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]

    best, best_count = -1, inf
    for i in range(n):
        count = sum(1 for j in range(n) if j != i and d[i][j] <= distanceThreshold)
        if count <= best_count:
            best_count = count
            best = i
    return best
`,
  },
  "swim-rising-water": {
    starter: `def swimInWater(grid: List[List[int]]) -> int:
    # Dica: Dijkstra onde o custo do caminho é o maior valor de célula visitado.
    pass
`,
    solution: `def swimInWater(grid: List[List[int]]) -> int:
    n = len(grid)
    best = [[inf] * n for _ in range(n)]
    best[0][0] = grid[0][0]
    heap = [(grid[0][0], 0, 0)]
    while heap:
        t, r, c = heappop(heap)
        if r == n - 1 and c == n - 1:
            return t
        if t > best[r][c]:
            continue
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n:
                nt = max(t, grid[nr][nc])
                if nt < best[nr][nc]:
                    best[nr][nc] = nt
                    heappush(heap, (nt, nr, nc))
    return -1
`,
  },
});
