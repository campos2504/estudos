window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "valid-parentheses": {
    starter: `def isValid(s: str) -> bool:
    # Dica: o fechador precisa casar com o abridor MAIS RECENTE.
    pass
`,
    solution: `def isValid(s: str) -> bool:
    pair = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in s:
        if c in pair:
            if not stack or stack.pop() != pair[c]:
                return False
        else:
            stack.append(c)
    return not stack
`,
  },
  "next-greater-element-i": {
    starter: `def nextGreaterElement(nums1: List[int], nums2: List[int]) -> List[int]:
    pass
`,
    solution: `def nextGreaterElement(nums1: List[int], nums2: List[int]) -> List[int]:
    nxt = {}
    stack = []  # valores ainda esperando um maior (decrescente)
    for x in nums2:
        while stack and stack[-1] < x:
            nxt[stack.pop()] = x
        stack.append(x)
    return [nxt.get(v, -1) for v in nums1]
`,
  },
  "min-stack": {
    starter: `class MinStack:
    def __init__(self):
        pass

    def push(self, val: int) -> None:
        pass

    def pop(self) -> None:
        pass

    def top(self) -> int:
        pass

    def getMin(self) -> int:
        pass
`,
    solution: `class MinStack:
    def __init__(self):
        self.stack = []  # pares (valor, mínimo até aqui)

    def push(self, val: int) -> None:
        m = min(val, self.stack[-1][1]) if self.stack else val
        self.stack.append((val, m))

    def pop(self) -> None:
        self.stack.pop()

    def top(self) -> int:
        return self.stack[-1][0]

    def getMin(self) -> int:
        return self.stack[-1][1]
`,
  },
  "evaluate-reverse-polish-notation": {
    starter: `def evalRPN(tokens: List[str]) -> int:
    pass
`,
    solution: `def evalRPN(tokens: List[str]) -> int:
    ops = {
        "+": lambda a, b: a + b,
        "-": lambda a, b: a - b,
        "*": lambda a, b: a * b,
        "/": lambda a, b: int(a / b),  # trunca em direção a zero
    }
    stack = []
    for tok in tokens:
        if tok in ops:
            b = stack.pop()
            a = stack.pop()
            stack.append(ops[tok](a, b))
        else:
            stack.append(int(tok))
    return stack[0]
`,
  },
  "daily-temperatures": {
    starter: `def dailyTemperatures(temperatures: List[int]) -> List[int]:
    pass
`,
    solution: `def dailyTemperatures(temperatures: List[int]) -> List[int]:
    ans = [0] * len(temperatures)
    stack = []  # índices esperando um dia mais quente
    for i, t in enumerate(temperatures):
        while stack and temperatures[stack[-1]] < t:
            j = stack.pop()
            ans[j] = i - j
        stack.append(i)
    return ans
`,
  },
  "largest-rectangle-in-histogram": {
    starter: `def largestRectangleArea(heights: List[int]) -> int:
    pass
`,
    solution: `def largestRectangleArea(heights: List[int]) -> int:
    stack = []  # índices com alturas crescentes
    best = 0
    n = len(heights)
    for i in range(n + 1):
        h = 0 if i == n else heights[i]  # sentinela no fim
        while stack and heights[stack[-1]] > h:
            height = heights[stack.pop()]
            left = stack[-1] if stack else -1
            best = max(best, height * (i - left - 1))
        stack.append(i)
    return best
`,
  },
});
