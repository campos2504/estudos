window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "number-of-recent-calls": {
    starter: `class RecentCounter:
    def __init__(self):
        pass

    def ping(self, t: int) -> int:
        pass
`,
    solution: `class RecentCounter:
    def __init__(self):
        self.q = deque()

    def ping(self, t: int) -> int:
        self.q.append(t)
        while self.q[0] < t - 3000:  # descarta quem saiu da janela
            self.q.popleft()
        return len(self.q)
`,
  },
  "design-circular-deque": {
    starter: `class MyCircularDeque:
    def __init__(self, k: int):
        pass

    def insertFront(self, value: int) -> bool:
        pass

    def insertLast(self, value: int) -> bool:
        pass

    def deleteFront(self) -> bool:
        pass

    def deleteLast(self) -> bool:
        pass

    def getFront(self) -> int:
        pass

    def getRear(self) -> int:
        pass

    def isEmpty(self) -> bool:
        pass

    def isFull(self) -> bool:
        pass
`,
    solution: `class MyCircularDeque:
    def __init__(self, k: int):
        self.buf = [0] * k
        self.cap = k
        self.head = 0
        self.size = 0

    def insertFront(self, value: int) -> bool:
        if self.isFull():
            return False
        self.head = (self.head - 1) % self.cap
        self.buf[self.head] = value
        self.size += 1
        return True

    def insertLast(self, value: int) -> bool:
        if self.isFull():
            return False
        self.buf[(self.head + self.size) % self.cap] = value
        self.size += 1
        return True

    def deleteFront(self) -> bool:
        if self.isEmpty():
            return False
        self.head = (self.head + 1) % self.cap
        self.size -= 1
        return True

    def deleteLast(self) -> bool:
        if self.isEmpty():
            return False
        self.size -= 1
        return True

    def getFront(self) -> int:
        return -1 if self.isEmpty() else self.buf[self.head]

    def getRear(self) -> int:
        return -1 if self.isEmpty() else self.buf[(self.head + self.size - 1) % self.cap]

    def isEmpty(self) -> bool:
        return self.size == 0

    def isFull(self) -> bool:
        return self.size == self.cap
`,
  },
  "longest-subarray-abs-diff-limit": {
    starter: `def longestSubarray(nums: List[int], limit: int) -> int:
    pass
`,
    solution: `def longestSubarray(nums: List[int], limit: int) -> int:
    max_d = deque()  # índices, valores decrescentes (frente = máximo)
    min_d = deque()  # índices, valores crescentes (frente = mínimo)
    L = best = 0
    for R, x in enumerate(nums):
        while max_d and nums[max_d[-1]] <= x:
            max_d.pop()
        max_d.append(R)
        while min_d and nums[min_d[-1]] >= x:
            min_d.pop()
        min_d.append(R)
        while nums[max_d[0]] - nums[min_d[0]] > limit:
            L += 1
            if max_d[0] < L:
                max_d.popleft()
            if min_d[0] < L:
                min_d.popleft()
        best = max(best, R - L + 1)
    return best
`,
  },
  "jump-game-vi": {
    starter: `def maxResult(nums: List[int], k: int) -> int:
    pass
`,
    solution: `def maxResult(nums: List[int], k: int) -> int:
    n = len(nums)
    dp = [0] * n
    dp[0] = nums[0]
    dq = deque([0])  # índices com dp decrescente
    for i in range(1, n):
        if dq[0] < i - k:
            dq.popleft()
        dp[i] = nums[i] + dp[dq[0]]
        while dq and dp[dq[-1]] <= dp[i]:
            dq.pop()
        dq.append(i)
    return dp[-1]
`,
  },
  "sliding-window-maximum": {
    starter: `def maxSlidingWindow(nums: List[int], k: int) -> List[int]:
    pass
`,
    solution: `def maxSlidingWindow(nums: List[int], k: int) -> List[int]:
    dq = deque()  # índices; valores decrescentes da frente para trás
    res = []
    for i, x in enumerate(nums):
        if dq and dq[0] <= i - k:
            dq.popleft()  # saiu da janela
        while dq and nums[dq[-1]] <= x:
            dq.pop()  # nunca mais será o máximo
        dq.append(i)
        if i >= k - 1:
            res.append(nums[dq[0]])
    return res
`,
  },
  "shortest-subarray-sum-at-least-k": {
    starter: `def shortestSubarray(nums: List[int], k: int) -> int:
    pass
`,
    solution: `def shortestSubarray(nums: List[int], k: int) -> int:
    n = len(nums)
    P = [0] * (n + 1)
    for i, x in enumerate(nums):
        P[i + 1] = P[i] + x
    dq = deque()  # índices com P crescente
    best = inf
    for i in range(n + 1):
        while dq and P[i] - P[dq[0]] >= k:
            best = min(best, i - dq.popleft())
        while dq and P[dq[-1]] >= P[i]:
            dq.pop()
        dq.append(i)
    return -1 if best == inf else best
`,
  },
  "constrained-subsequence-sum": {
    starter: `def constrainedSubsetSum(nums: List[int], k: int) -> int:
    pass
`,
    solution: `def constrainedSubsetSum(nums: List[int], k: int) -> int:
    n = len(nums)
    dp = [0] * n
    dq = deque()  # índices com dp decrescente
    best = -inf
    for i in range(n):
        if dq and dq[0] < i - k:
            dq.popleft()
        prev = max(0, dp[dq[0]]) if dq else 0
        dp[i] = nums[i] + prev
        best = max(best, dp[i])
        while dq and dp[dq[-1]] <= dp[i]:
            dq.pop()
        dq.append(i)
    return best
`,
  },
});
