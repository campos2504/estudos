window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "climbing-stairs": {
    starter: `def climbStairs(n: int) -> int:
    # Dica: dp[i] = dp[i - 1] + dp[i - 2]. Só precisa das duas últimas.
    pass
`,
    solution: `def climbStairs(n: int) -> int:
    prev2, prev1 = 1, 1  # dp[0], dp[1]
    for _ in range(2, n + 1):
        prev2, prev1 = prev1, prev1 + prev2
    return prev1
`,
  },
  "min-cost-climbing-stairs": {
    starter: `def minCostClimbingStairs(cost: List[int]) -> int:
    # Dica: dp[i] = custo mínimo para CHEGAR ao degrau i (o topo é i = n).
    pass
`,
    solution: `def minCostClimbingStairs(cost: List[int]) -> int:
    prev2, prev1 = 0, 0  # dp[0], dp[1]
    for i in range(2, len(cost) + 1):
        prev2, prev1 = prev1, min(prev1 + cost[i - 1], prev2 + cost[i - 2])
    return prev1
`,
  },
  "house-robber": {
    starter: `def rob(nums: List[int]) -> int:
    # Dica: em cada casa, pule (dp[i-1]) ou roube (dp[i-2] + valor).
    pass
`,
    solution: `def rob(nums: List[int]) -> int:
    prev2, prev1 = 0, 0  # dp[i-2], dp[i-1]
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1
`,
  },
  "house-robber-ii": {
    starter: `def rob(nums: List[int]) -> int:
    # Dica: casas em círculo. Rode o House Robber sem a última e sem a primeira.
    pass
`,
    solution: `def rob(nums: List[int]) -> int:
    if len(nums) == 1:
        return nums[0]

    def linear(houses: List[int]) -> int:
        prev2, prev1 = 0, 0
        for x in houses:
            prev2, prev1 = prev1, max(prev1, prev2 + x)
        return prev1

    return max(linear(nums[:-1]), linear(nums[1:]))
`,
  },
  "coin-change": {
    starter: `def coinChange(coins: List[int], amount: int) -> int:
    # Dica: dp[a] = menor número de moedas para formar a; dp[0] = 0.
    pass
`,
    solution: `def coinChange(coins: List[int], amount: int) -> int:
    dp = [0] + [inf] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return -1 if dp[amount] == inf else dp[amount]
`,
  },
  "decode-ways": {
    starter: `def numDecodings(s: str) -> int:
    # Dica: dp[i] = formas de decodificar os i primeiros caracteres; olhe 1 e 2 dígitos para trás.
    pass
`,
    solution: `def numDecodings(s: str) -> int:
    n = len(s)
    dp = [0] * (n + 1)
    dp[0] = 1
    for i in range(1, n + 1):
        if s[i - 1] != "0":
            dp[i] += dp[i - 1]
        if i >= 2 and 10 <= int(s[i - 2:i]) <= 26:
            dp[i] += dp[i - 2]
    return dp[n]
`,
  },
  "word-break": {
    starter: `def wordBreak(s: str, wordDict: List[str]) -> bool:
    # Dica: dp[i] = o prefixo s[:i] pode ser quebrado. Procure j com dp[j] e s[j:i] no dicionário.
    pass
`,
    solution: `def wordBreak(s: str, wordDict: List[str]) -> bool:
    words = set(wordDict)
    n = len(s)
    dp = [False] * (n + 1)
    dp[0] = True
    for i in range(1, n + 1):
        for j in range(i):
            if dp[j] and s[j:i] in words:
                dp[i] = True
                break
    return dp[n]
`,
  },
  "longest-increasing-subsequence": {
    starter: `def lengthOfLIS(nums: List[int]) -> int:
    # Dica: dp[i] = maior subsequência crescente que TERMINA em i.
    pass
`,
    solution: `def lengthOfLIS(nums: List[int]) -> int:
    n = len(nums)
    dp = [1] * n
    for i in range(1, n):
        for j in range(i):
            if nums[j] < nums[i] and dp[j] + 1 > dp[i]:
                dp[i] = dp[j] + 1
    return max(dp)
`,
  },
});
