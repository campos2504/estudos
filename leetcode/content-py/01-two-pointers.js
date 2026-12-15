window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "valid-palindrome": {
    starter: `def isPalindrome(s: str) -> bool:
    # Dica: L no início, R no fim. Pule o que não for letra/número.
    pass
`,
    solution: `def isPalindrome(s: str) -> bool:
    L, R = 0, len(s) - 1
    while L < R:
        if not s[L].isalnum():
            L += 1
        elif not s[R].isalnum():
            R -= 1
        elif s[L].lower() != s[R].lower():
            return False
        else:
            L += 1
            R -= 1
    return True
`,
  },
  "move-zeroes": {
    starter: `def moveZeroes(nums: List[int]) -> None:
    # Modifique nums diretamente.
    pass
`,
    solution: `def moveZeroes(nums: List[int]) -> None:
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write], nums[read] = nums[read], nums[write]
            write += 1
`,
  },
  "two-sum-ii": {
    starter: `def twoSum(numbers: List[int], target: int) -> List[int]:
    pass
`,
    solution: `def twoSum(numbers: List[int], target: int) -> List[int]:
    L, R = 0, len(numbers) - 1
    while L < R:
        s = numbers[L] + numbers[R]
        if s == target:
            return [L + 1, R + 1]
        if s < target:
            L += 1
        else:
            R -= 1
    return []
`,
  },
  "three-sum": {
    starter: `def threeSum(nums: List[int]) -> List[List[int]]:
    pass
`,
    solution: `def threeSum(nums: List[int]) -> List[List[int]]:
    nums.sort()
    res = []
    for i in range(len(nums) - 2):
        if i > 0 and nums[i] == nums[i - 1]:
            continue
        L, R = i + 1, len(nums) - 1
        while L < R:
            s = nums[i] + nums[L] + nums[R]
            if s == 0:
                res.append([nums[i], nums[L], nums[R]])
                while L < R and nums[L] == nums[L + 1]:
                    L += 1
                while L < R and nums[R] == nums[R - 1]:
                    R -= 1
                L += 1
                R -= 1
            elif s < 0:
                L += 1
            else:
                R -= 1
    return res
`,
  },
  "container-most-water": {
    starter: `def maxArea(height: List[int]) -> int:
    pass
`,
    solution: `def maxArea(height: List[int]) -> int:
    L, R, best = 0, len(height) - 1, 0
    while L < R:
        best = max(best, min(height[L], height[R]) * (R - L))
        if height[L] < height[R]:
            L += 1
        else:
            R -= 1
    return best
`,
  },
  "trapping-rain-water": {
    starter: `def trap(height: List[int]) -> int:
    pass
`,
    solution: `def trap(height: List[int]) -> int:
    L, R = 0, len(height) - 1
    left_max = right_max = water = 0
    while L < R:
        left_max = max(left_max, height[L])
        right_max = max(right_max, height[R])
        if left_max < right_max:
            water += left_max - height[L]
            L += 1
        else:
            water += right_max - height[R]
            R -= 1
    return water
`,
  },
});
