window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "best-time-buy-sell-stock": {
    starter: `def maxProfit(prices: List[int]) -> int:
    # Dica: L = dia de compra, R = dia de venda.
    pass
`,
    solution: `def maxProfit(prices: List[int]) -> int:
    L, best = 0, 0
    for R in range(1, len(prices)):
        if prices[R] < prices[L]:
            L = R  # achou compra mais barata
        else:
            best = max(best, prices[R] - prices[L])
    return best
`,
  },
  "maximum-average-subarray-i": {
    starter: `def findMaxAverage(nums: List[int], k: int) -> float:
    # Dica: janela de tamanho fixo.
    pass
`,
    solution: `def findMaxAverage(nums: List[int], k: int) -> float:
    total = sum(nums[:k])
    best = total
    for R in range(k, len(nums)):
        total += nums[R] - nums[R - k]  # entra R, sai R - k
        best = max(best, total)
    return best / k
`,
  },
  "longest-substring-without-repeating": {
    starter: `def lengthOfLongestSubstring(s: str) -> int:
    pass
`,
    solution: `def lengthOfLongestSubstring(s: str) -> int:
    in_win = set()
    L = best = 0
    for R, c in enumerate(s):
        while c in in_win:  # encolhe até remover a repetição
            in_win.remove(s[L])
            L += 1
        in_win.add(c)
        best = max(best, R - L + 1)
    return best
`,
  },
  "longest-repeating-character-replacement": {
    starter: `def characterReplacement(s: str, k: int) -> int:
    pass
`,
    solution: `def characterReplacement(s: str, k: int) -> int:
    count = defaultdict(int)
    L = max_freq = best = 0
    for R, c in enumerate(s):
        count[c] += 1
        max_freq = max(max_freq, count[c])
        # trocas necessárias = tamanho - letra mais frequente
        while R - L + 1 - max_freq > k:
            count[s[L]] -= 1
            L += 1
        best = max(best, R - L + 1)
    return best
`,
  },
  "permutation-in-string": {
    starter: `def checkInclusion(s1: str, s2: str) -> bool:
    pass
`,
    solution: `def checkInclusion(s1: str, s2: str) -> bool:
    n = len(s1)
    if n > len(s2):
        return False
    idx = lambda c: ord(c) - 97
    need = [0] * 26
    win = [0] * 26
    for i in range(n):
        need[idx(s1[i])] += 1
        win[idx(s2[i])] += 1
    matches = sum(1 for i in range(26) if need[i] == win[i])
    for R in range(n, len(s2)):
        if matches == 26:
            return True
        # entra s2[R]
        ins = idx(s2[R])
        if win[ins] == need[ins]:
            matches -= 1
        win[ins] += 1
        if win[ins] == need[ins]:
            matches += 1
        # sai s2[R - n]
        out = idx(s2[R - n])
        if win[out] == need[out]:
            matches -= 1
        win[out] -= 1
        if win[out] == need[out]:
            matches += 1
    return matches == 26
`,
  },
  "minimum-window-substring": {
    starter: `def minWindow(s: str, t: str) -> str:
    pass
`,
    solution: `def minWindow(s: str, t: str) -> str:
    need = Counter(t)
    win = defaultdict(int)
    formed = L = 0
    best_len, best_L = inf, 0
    for R, c in enumerate(s):
        win[c] += 1
        if c in need and win[c] == need[c]:
            formed += 1
        while formed == len(need):  # janela válida: tenta encolher
            if R - L + 1 < best_len:
                best_len, best_L = R - L + 1, L
            d = s[L]
            win[d] -= 1
            if d in need and win[d] < need[d]:
                formed -= 1
            L += 1
    return "" if best_len == inf else s[best_L:best_L + best_len]
`,
  },
});
