window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "binary-search-basic": {
    starter: `def search(nums: List[int], target: int) -> int:
    # Dica: lo = 0, hi = n - 1, e olhe sempre o meio.
    pass
`,
    solution: `def search(nums: List[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
`,
  },
  "search-insert-position": {
    starter: `def searchInsert(nums: List[int], target: int) -> int:
    # Dica: é o "primeiro índice com nums[i] >= target" (lower bound).
    pass
`,
    solution: `def searchInsert(nums: List[int], target: int) -> int:
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] >= target:
            hi = mid
        else:
            lo = mid + 1
    return lo  # o mesmo que bisect.bisect_left(nums, target)
`,
  },
  "find-min-rotated": {
    starter: `def findMin(nums: List[int]) -> int:
    # Dica: compare nums[mid] com nums[hi].
    pass
`,
    solution: `def findMin(nums: List[int]) -> int:
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1  # o mínimo está à direita de mid
        else:
            hi = mid
    return nums[lo]
`,
  },
  "search-rotated": {
    starter: `def search(nums: List[int], target: int) -> int:
    # Dica: em todo passo, pelo menos UMA das metades está ordenada.
    pass
`,
    solution: `def search(nums: List[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:
            # metade esquerda ordenada
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:
            # metade direita ordenada
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
`,
  },
  "koko-eating-bananas": {
    starter: `def minEatingSpeed(piles: List[int], h: int) -> int:
    # Dica: busque no intervalo de respostas [1, max(piles)].
    pass
`,
    solution: `def minEatingSpeed(piles: List[int], h: int) -> int:
    def consegue(k: int) -> bool:
        # -(-p // k) == ceil(p / k) sem float
        return sum(-(-p // k) for p in piles) <= h

    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if consegue(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
`,
  },
  "median-two-sorted-arrays": {
    starter: `def findMedianSortedArrays(nums1: List[int], nums2: List[int]) -> float:
    # Dica: faça binary search sobre QUANTOS elementos do menor array
    # ficam na metade esquerda.
    pass
`,
    solution: `def findMedianSortedArrays(nums1: List[int], nums2: List[int]) -> float:
    if len(nums1) > len(nums2):
        nums1, nums2 = nums2, nums1
    m, n = len(nums1), len(nums2)
    half = (m + n + 1) // 2
    lo, hi = 0, m
    while lo <= hi:
        i = (lo + hi) // 2  # quantos de nums1 vão para a esquerda
        j = half - i        # quantos de nums2 vão para a esquerda
        L1 = nums1[i - 1] if i > 0 else -inf
        R1 = nums1[i] if i < m else inf
        L2 = nums2[j - 1] if j > 0 else -inf
        R2 = nums2[j] if j < n else inf
        if L1 <= R2 and L2 <= R1:
            if (m + n) % 2 == 1:
                return max(L1, L2)
            return (max(L1, L2) + min(R1, R2)) / 2
        if L1 > R2:
            hi = i - 1
        else:
            lo = i + 1
    return 0.0
`,
  },
});
