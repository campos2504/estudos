window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "running-sum-1d-array": {
    starter: `def runningSum(nums: List[int]) -> List[int]:
    pass
`,
    solution: `def runningSum(nums: List[int]) -> List[int]:
    res = []
    total = 0
    for x in nums:
        total += x
        res.append(total)
    return res
`,
  },
  "range-sum-query-immutable": {
    starter: `class NumArray:
    def __init__(self, nums: List[int]):
        # Dica: pré-calcule algo aqui para que sumRange seja O(1).
        pass

    def sumRange(self, left: int, right: int) -> int:
        pass
`,
    solution: `class NumArray:
    def __init__(self, nums: List[int]):
        # prefix[i] = soma dos i primeiros elementos
        self.prefix = [0] * (len(nums) + 1)
        for i, x in enumerate(nums):
            self.prefix[i + 1] = self.prefix[i] + x

    def sumRange(self, left: int, right: int) -> int:
        return self.prefix[right + 1] - self.prefix[left]
`,
  },
  "find-pivot-index": {
    starter: `def pivotIndex(nums: List[int]) -> int:
    pass
`,
    solution: `def pivotIndex(nums: List[int]) -> int:
    total = sum(nums)
    left = 0
    for i, x in enumerate(nums):
        if left == total - left - x:
            return i
        left += x
    return -1
`,
  },
  "product-except-self": {
    starter: `def productExceptSelf(nums: List[int]) -> List[int]:
    pass
`,
    solution: `def productExceptSelf(nums: List[int]) -> List[int]:
    n = len(nums)
    answer = [1] * n
    prefix = 1
    for i in range(n):  # produto de tudo à esquerda
        answer[i] = prefix
        prefix *= nums[i]
    suffix = 1
    for i in range(n - 1, -1, -1):  # vezes produto de tudo à direita
        answer[i] *= suffix
        suffix *= nums[i]
    return answer
`,
  },
  "subarray-sum-equals-k": {
    starter: `def subarraySum(nums: List[int], k: int) -> int:
    pass
`,
    solution: `def subarraySum(nums: List[int], k: int) -> int:
    seen = defaultdict(int)  # soma de prefixo -> quantas vezes apareceu
    seen[0] = 1
    total = count = 0
    for x in nums:
        total += x
        count += seen[total - k]
        seen[total] += 1
    return count
`,
  },
  "contiguous-array": {
    starter: `def findMaxLength(nums: List[int]) -> int:
    pass
`,
    solution: `def findMaxLength(nums: List[int]) -> int:
    first = {0: -1}  # soma -> primeiro índice em que apareceu
    total = best = 0
    for j, x in enumerate(nums):
        total += 1 if x == 1 else -1
        if total in first:
            best = max(best, j - first[total])
        else:
            first[total] = j
    return best
`,
  },
});
