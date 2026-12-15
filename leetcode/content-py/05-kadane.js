window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "maximum-subarray": {
    starter: `def maxSubArray(nums: List[int]) -> int:
    pass
`,
    solution: `def maxSubArray(nums: List[int]) -> int:
    atual = melhor = nums[0]
    for x in nums[1:]:
        atual = max(x, atual + x)  # estende ou recomeça
        melhor = max(melhor, atual)
    return melhor
`,
  },
  "maximum-absolute-sum-subarray": {
    starter: `def maxAbsoluteSum(nums: List[int]) -> int:
    pass
`,
    solution: `def maxAbsoluteSum(nums: List[int]) -> int:
    cur_max = cur_min = best = worst = 0
    for x in nums:
        cur_max = max(x, cur_max + x)
        cur_min = min(x, cur_min + x)
        best = max(best, cur_max)
        worst = min(worst, cur_min)
    return max(best, -worst)
`,
  },
  "maximum-sum-circular-subarray": {
    starter: `def maxSubarraySumCircular(nums: List[int]) -> int:
    pass
`,
    solution: `def maxSubarraySumCircular(nums: List[int]) -> int:
    cur_max = cur_min = total = 0
    best, worst = -inf, inf
    for x in nums:
        cur_max = max(x, cur_max + x)
        best = max(best, cur_max)
        cur_min = min(x, cur_min + x)
        worst = min(worst, cur_min)
        total += x
    # se tudo é negativo, o "circular" seria o vazio: fica com best
    return best if best < 0 else max(best, total - worst)
`,
  },
  "maximum-product-subarray": {
    starter: `def maxProduct(nums: List[int]) -> int:
    pass
`,
    solution: `def maxProduct(nums: List[int]) -> int:
    max_aqui = min_aqui = melhor = nums[0]
    for x in nums[1:]:
        a, b = max_aqui * x, min_aqui * x  # negativo troca max e min
        max_aqui = max(x, a, b)
        min_aqui = min(x, a, b)
        melhor = max(melhor, max_aqui)
    return melhor
`,
  },
  "longest-turbulent-subarray": {
    starter: `def maxTurbulenceSize(arr: List[int]) -> int:
    pass
`,
    solution: `def maxTurbulenceSize(arr: List[int]) -> int:
    up = down = best = 1
    for i in range(1, len(arr)):
        if arr[i - 1] < arr[i]:
            up, down = down + 1, 1
        elif arr[i - 1] > arr[i]:
            up, down = 1, up + 1
        else:
            up = down = 1
        best = max(best, up, down)
    return best
`,
  },
  "maximum-subarray-sum-one-deletion": {
    starter: `def maximumSum(arr: List[int]) -> int:
    pass
`,
    solution: `def maximumSum(arr: List[int]) -> int:
    sem, com, melhor = arr[0], -inf, arr[0]
    for x in arr[1:]:
        # com: já usou a deleção (apaga x agora, ou apagou antes e soma x)
        com = max(sem, com + x)
        sem = max(x, sem + x)
        melhor = max(melhor, sem, com)
    return melhor
`,
  },
});
