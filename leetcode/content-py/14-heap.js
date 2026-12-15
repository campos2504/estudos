window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "last-stone-weight": {
    starter: `def lastStoneWeight(stones: List[int]) -> int:
    # Dica: você precisa pegar o MAIOR várias vezes -> max-heap.
    # heapq é min-heap: guarde os valores negados para simular um max-heap.
    pass
`,
    solution: `def lastStoneWeight(stones: List[int]) -> int:
    heap = [-s for s in stones]  # max-heap com valores negados
    heapify(heap)
    while len(heap) > 1:
        y = -heappop(heap)
        x = -heappop(heap)
        if y > x:
            heappush(heap, -(y - x))
    return -heap[0] if heap else 0
`,
  },
  "kth-largest-array": {
    starter: `def findKthLargest(nums: List[int], k: int) -> int:
    # Dica: min-heap de tamanho k. O topo é a resposta.
    pass
`,
    solution: `def findKthLargest(nums: List[int], k: int) -> int:
    heap = []  # min-heap com os k maiores vistos até agora
    for x in nums:
        heappush(heap, x)
        if len(heap) > k:
            heappop(heap)  # expulsa o menor
    return heap[0]
`,
  },
  "top-k-frequent": {
    starter: `def topKFrequent(nums: List[int], k: int) -> List[int]:
    # Dica: conte com Counter, depois Top K pela frequência.
    pass
`,
    solution: `def topKFrequent(nums: List[int], k: int) -> List[int]:
    count = Counter(nums)
    heap = []  # min-heap de tuplas (freq, num), tamanho k
    for num, freq in count.items():
        heappush(heap, (freq, num))
        if len(heap) > k:
            heappop(heap)
    return [num for _, num in heap]
`,
  },
  "k-closest-points": {
    starter: `def kClosest(points: List[List[int]], k: int) -> List[List[int]]:
    # Dica: "K menores" -> MAX-heap de tamanho k (distâncias negadas no heapq).
    pass
`,
    solution: `def kClosest(points: List[List[int]], k: int) -> List[List[int]]:
    heap = []  # max-heap por distância: guarda (-dist², x, y)
    for x, y in points:
        heappush(heap, (-(x * x + y * y), x, y))
        if len(heap) > k:
            heappop(heap)  # expulsa o mais distante
    return [[x, y] for _, x, y in heap]
`,
  },
  "kth-largest-stream": {
    starter: `class KthLargest:
    # Dica: guarde um min-heap com no máximo k elementos.

    def __init__(self, k: int, nums: List[int]):
        pass

    def add(self, val: int) -> int:
        pass
`,
    solution: `class KthLargest:
    def __init__(self, k: int, nums: List[int]):
        self.k = k
        self.heap = []
        for x in nums:
            self.add(x)

    def add(self, val: int) -> int:
        heappush(self.heap, val)
        if len(self.heap) > self.k:
            heappop(self.heap)
        return self.heap[0]
`,
  },
  "median-data-stream": {
    starter: `class MedianFinder:
    # Dica: dois heaps — um com a metade menor (max-heap), outro com a maior (min-heap).

    def __init__(self):
        pass

    def addNum(self, num: int) -> None:
        pass

    def findMedian(self) -> float:
        pass
`,
    solution: `class MedianFinder:
    def __init__(self):
        self.low = []   # max-heap (valores negados): metade menor
        self.high = []  # min-heap: metade maior

    def addNum(self, num: int) -> None:
        heappush(self.low, -num)
        heappush(self.high, -heappop(self.low))      # garante low <= high
        if len(self.high) > len(self.low):
            heappush(self.low, -heappop(self.high))  # rebalanceia os tamanhos

    def findMedian(self) -> float:
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2
`,
  },
  "merge-k-sorted-lists": {
    starter: `def mergeKLists(lists: List[List[int]]) -> List[int]:
    # Aqui cada lista é um array de números (não ListNode).
    # Dica: o heap guarda o próximo candidato de cada lista: (valor, qual_lista, índice).
    pass
`,
    solution: `def mergeKLists(lists: List[List[int]]) -> List[int]:
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]  # (valor, lista, índice)
    heapify(heap)
    res = []
    while heap:
        v, i, j = heappop(heap)
        res.append(v)
        if j + 1 < len(lists[i]):
            heappush(heap, (lists[i][j + 1], i, j + 1))
    return res
`,
  },
});
