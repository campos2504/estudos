window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "contains-duplicate": {
    starter: `def containsDuplicate(nums: List[int]) -> bool:
    # Dica: um set lembra o que você já viu.
    pass
`,
    solution: `def containsDuplicate(nums: List[int]) -> bool:
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False
`,
  },
  "two-sum": {
    starter: `def twoSum(nums: List[int], target: int) -> List[int]:
    # Dica: para cada número, qual valor está "faltando"?
    pass
`,
    solution: `def twoSum(nums: List[int], target: int) -> List[int]:
    seen = {}  # valor -> índice
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:
            return [seen[need], i]
        seen[x] = i  # guarda DEPOIS de consultar
    return []
`,
  },
  "valid-anagram": {
    starter: `def isAnagram(s: str, t: str) -> bool:
    # Dica: conte as letras.
    pass
`,
    solution: `def isAnagram(s: str, t: str) -> bool:
    if len(s) != len(t):
        return False
    freq = Counter(s)
    for c in t:
        freq[c] -= 1
        if freq[c] < 0:
            return False
    return True
`,
  },
  "group-anagrams": {
    starter: `def groupAnagrams(strs: List[str]) -> List[List[str]]:
    # Dica: que "assinatura" é igual para todos os anagramas de uma palavra?
    pass
`,
    solution: `def groupAnagrams(strs: List[str]) -> List[List[str]]:
    groups = defaultdict(list)
    for s in strs:
        key = "".join(sorted(s))  # assinatura: letras ordenadas
        groups[key].append(s)
    return list(groups.values())
`,
  },
  "longest-consecutive-sequence": {
    starter: `def longestConsecutive(nums: List[int]) -> int:
    # Dica: com um set, "x+1 existe?" custa O(1).
    pass
`,
    solution: `def longestConsecutive(nums: List[int]) -> int:
    num_set = set(nums)
    best = 0
    for x in num_set:
        if x - 1 in num_set:
            continue  # x não é início de sequência
        length = 1
        while x + length in num_set:
            length += 1
        best = max(best, length)
    return best
`,
  },
});
