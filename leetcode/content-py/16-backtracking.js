window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "subsets": {
    starter: `def subsets(nums: List[int]) -> List[List[int]]:
    # Dica: para cada número, duas escolhas — pega ou não pega.
    pass
`,
    solution: `def subsets(nums: List[int]) -> List[List[int]]:
    res = []
    path = []

    def dfs(i: int) -> None:
        if i == len(nums):
            res.append(path[:])  # cópia: path continua sendo modificado
            return
        dfs(i + 1)            # não pega nums[i]
        path.append(nums[i])  # escolher
        dfs(i + 1)            # explorar
        path.pop()            # desfazer

    dfs(0)
    return res
`,
  },
  "permutations": {
    starter: `def permute(nums: List[int]) -> List[List[int]]:
    # Dica: em cada posição, qualquer número ainda não usado pode entrar.
    pass
`,
    solution: `def permute(nums: List[int]) -> List[List[int]]:
    res = []
    path = []
    usado = [False] * len(nums)

    def dfs() -> None:
        if len(path) == len(nums):
            res.append(path[:])
            return
        for i in range(len(nums)):
            if usado[i]:
                continue
            usado[i] = True; path.append(nums[i])   # escolher
            dfs()                                    # explorar
            usado[i] = False; path.pop()             # desfazer

    dfs()
    return res
`,
  },
  "combination-sum": {
    starter: `def combinationSum(candidates: List[int], target: int) -> List[List[int]]:
    pass
`,
    solution: `def combinationSum(candidates: List[int], target: int) -> List[List[int]]:
    candidates.sort()
    res = []
    path = []

    def dfs(inicio: int, resta: int) -> None:
        if resta == 0:
            res.append(path[:])
            return
        for i in range(inicio, len(candidates)):
            if candidates[i] > resta:
                break                          # poda: os próximos são maiores
            path.append(candidates[i])
            dfs(i, resta - candidates[i])      # i (não i + 1): pode reusar
            path.pop()

    dfs(0, target)
    return res
`,
  },
  "letter-combinations": {
    starter: `def letterCombinations(digits: str) -> List[str]:
    teclas = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl",
              "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}
    pass
`,
    solution: `def letterCombinations(digits: str) -> List[str]:
    teclas = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl",
              "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}
    if not digits:
        return []
    res = []
    path = []

    def dfs(i: int) -> None:
        if i == len(digits):
            res.append("".join(path))
            return
        for letra in teclas[digits[i]]:
            path.append(letra)
            dfs(i + 1)
            path.pop()

    dfs(0)
    return res
`,
  },
  "generate-parentheses": {
    starter: `def generateParenthesis(n: int) -> List[str]:
    # Dica: acompanhe quantos parênteses já abriu e fechou.
    pass
`,
    solution: `def generateParenthesis(n: int) -> List[str]:
    res = []
    path = []

    def dfs(abertos: int, fechados: int) -> None:
        if len(path) == 2 * n:
            res.append("".join(path))
            return
        if abertos < n:
            path.append("(")
            dfs(abertos + 1, fechados)
            path.pop()
        if fechados < abertos:
            path.append(")")
            dfs(abertos, fechados + 1)
            path.pop()

    dfs(0, 0)
    return res
`,
  },
  "word-search": {
    starter: `def exist(board: List[List[str]], word: str) -> bool:
    pass
`,
    solution: `def exist(board: List[List[str]], word: str) -> bool:
    m, n = len(board), len(board[0])

    def dfs(r: int, c: int, k: int) -> bool:
        if k == len(word):
            return True
        if r < 0 or c < 0 or r >= m or c >= n or board[r][c] != word[k]:
            return False
        letra = board[r][c]
        board[r][c] = "#"                    # escolher (marca visitado)
        achou = (dfs(r + 1, c, k + 1) or dfs(r - 1, c, k + 1) or
                 dfs(r, c + 1, k + 1) or dfs(r, c - 1, k + 1))
        board[r][c] = letra                  # desfazer
        return achou

    return any(dfs(r, c, 0) for r in range(m) for c in range(n))
`,
  },
  "n-queens-ii": {
    starter: `def totalNQueens(n: int) -> int:
    # Dica: uma rainha por linha. Guarde colunas e diagonais ocupadas.
    pass
`,
    solution: `def totalNQueens(n: int) -> int:
    cols, diag, anti = set(), set(), set()
    total = 0

    def dfs(r: int) -> None:
        nonlocal total
        if r == n:
            total += 1
            return
        for c in range(n):
            if c in cols or (r - c) in diag or (r + c) in anti:
                continue  # poda: casa atacada
            cols.add(c); diag.add(r - c); anti.add(r + c)
            dfs(r + 1)
            cols.remove(c); diag.remove(r - c); anti.remove(r + c)

    dfs(0)
    return total
`,
  },
});
