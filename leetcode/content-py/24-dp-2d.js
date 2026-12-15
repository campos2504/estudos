window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "unique-paths": {
    starter: `def uniquePaths(m: int, n: int) -> int:
    # Dica: caminhos(r, c) = caminhos(r - 1, c) + caminhos(r, c - 1). Uma linha basta.
    pass
`,
    solution: `def uniquePaths(m: int, n: int) -> int:
    row = [1] * n
    for _ in range(1, m):
        for c in range(1, n):
            row[c] += row[c - 1]
    return row[n - 1]
`,
  },
  "minimum-path-sum": {
    starter: `def minPathSum(grid: List[List[int]]) -> int:
    # Dica: dp[r][c] = grid[r][c] + min(cima, esquerda); cuidado com a primeira linha/coluna.
    pass
`,
    solution: `def minPathSum(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    dp = [[0] * n for _ in range(m)]
    for r in range(m):
        for c in range(n):
            if r == 0 and c == 0:
                dp[r][c] = grid[0][0]
            elif r == 0:
                dp[r][c] = dp[r][c - 1] + grid[r][c]
            elif c == 0:
                dp[r][c] = dp[r - 1][c] + grid[r][c]
            else:
                dp[r][c] = grid[r][c] + min(dp[r - 1][c], dp[r][c - 1])
    return dp[m - 1][n - 1]
`,
  },
  "longest-common-subsequence": {
    starter: `def longestCommonSubsequence(text1: str, text2: str) -> int:
    # Dica: dp[i][j] = LCS dos prefixos text1[:i] e text2[:j].
    pass
`,
    solution: `def longestCommonSubsequence(text1: str, text2: str) -> int:
    m, n = len(text1), len(text2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if text1[i - 1] == text2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]
`,
  },
  "partition-equal-subset-sum": {
    starter: `def canPartition(nums: List[int]) -> bool:
    # Dica: mochila 0/1 buscando soma total // 2. Percorra as somas de trás para frente.
    pass
`,
    solution: `def canPartition(nums: List[int]) -> bool:
    total = sum(nums)
    if total % 2:
        return False
    target = total // 2
    dp = [False] * (target + 1)
    dp[0] = True
    for x in nums:
        for s in range(target, x - 1, -1):  # de trás para frente: cada item uma vez só
            if dp[s - x]:
                dp[s] = True
    return dp[target]
`,
  },
  "coin-change-ii": {
    starter: `def change(amount: int, coins: List[int]) -> int:
    # Dica: mochila ilimitada contando combinações; laço externo nas moedas.
    pass
`,
    solution: `def change(amount: int, coins: List[int]) -> int:
    dp = [1] + [0] * amount
    for c in coins:  # moedas por fora: conta combinações, não permutações
        for s in range(c, amount + 1):
            dp[s] += dp[s - c]
    return dp[amount]
`,
  },
  "edit-distance": {
    starter: `def minDistance(word1: str, word2: str) -> int:
    # Dica: dp[i][j] = 1 + min(substituir, apagar, inserir) quando os caracteres diferem.
    pass
`,
    solution: `def minDistance(word1: str, word2: str) -> int:
    m, n = len(word1), len(word2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i
    for j in range(n + 1):
        dp[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if word1[i - 1] == word2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]
`,
  },
  "longest-palindromic-substring": {
    starter: `def longestPalindrome(s: str) -> str:
    # Dica: dp[i][j] = s[i..j] é palíndromo se s[i] == s[j] e o miolo também for.
    pass
`,
    solution: `def longestPalindrome(s: str) -> str:
    n = len(s)
    dp = [[False] * n for _ in range(n)]
    start, best = 0, 1
    for i in range(n - 1, -1, -1):  # i de trás para frente: dp[i + 1] já está pronto
        for j in range(i, n):
            if s[i] == s[j] and (j - i < 3 or dp[i + 1][j - 1]):
                dp[i][j] = True
                if j - i + 1 > best:
                    best = j - i + 1
                    start = i
    return s[start:start + best]
`,
  },
  "regular-expression-matching": {
    starter: `def isMatch(s: str, p: str) -> bool:
    # Dica: dp[i][j] = s[:i] casa com p[:j]. Um "*" pode usar zero cópias ou mais uma.
    pass
`,
    solution: `def isMatch(s: str, p: str) -> bool:
    m, n = len(s), len(p)
    dp = [[False] * (n + 1) for _ in range(m + 1)]
    dp[0][0] = True
    for j in range(2, n + 1):
        if p[j - 1] == "*":
            dp[0][j] = dp[0][j - 2]

    def same(c: str, pc: str) -> bool:
        return pc == "." or pc == c

    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == "*":
                # zero cópias do x* OU consome s[i-1] e continua no mesmo x*
                dp[i][j] = dp[i][j - 2] or (same(s[i - 1], p[j - 2]) and dp[i - 1][j])
            else:
                dp[i][j] = same(s[i - 1], p[j - 1]) and dp[i - 1][j - 1]
    return dp[m][n]
`,
  },
});
