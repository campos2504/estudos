window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "transpose-matrix": {
    starter: `def transpose(matrix: List[List[int]]) -> List[List[int]]:
    pass
`,
    solution: `def transpose(matrix: List[List[int]]) -> List[List[int]]:
    m, n = len(matrix), len(matrix[0])
    res = [[0] * m for _ in range(n)]
    for r in range(m):
        for c in range(n):
            res[c][r] = matrix[r][c]
    return res
`,
  },
  "toeplitz-matrix": {
    starter: `def isToeplitzMatrix(matrix: List[List[int]]) -> bool:
    pass
`,
    solution: `def isToeplitzMatrix(matrix: List[List[int]]) -> bool:
    for r in range(1, len(matrix)):
        for c in range(1, len(matrix[0])):
            if matrix[r][c] != matrix[r - 1][c - 1]:
                return False
    return True
`,
  },
  "spiral-matrix": {
    starter: `def spiralOrder(matrix: List[List[int]]) -> List[int]:
    pass
`,
    solution: `def spiralOrder(matrix: List[List[int]]) -> List[int]:
    res = []
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1
    while top <= bottom and left <= right:
        for c in range(left, right + 1):
            res.append(matrix[top][c])
        top += 1
        for r in range(top, bottom + 1):
            res.append(matrix[r][right])
        right -= 1
        if top <= bottom:
            for c in range(right, left - 1, -1):
                res.append(matrix[bottom][c])
            bottom -= 1
        if left <= right:
            for r in range(bottom, top - 1, -1):
                res.append(matrix[r][left])
            left += 1
    return res
`,
  },
  "rotate-image": {
    starter: `def rotate(matrix: List[List[int]]) -> None:
    # Modifique matrix diretamente.
    pass
`,
    solution: `def rotate(matrix: List[List[int]]) -> None:
    n = len(matrix)
    # 1) transpõe
    for r in range(n):
        for c in range(r + 1, n):
            matrix[r][c], matrix[c][r] = matrix[c][r], matrix[r][c]
    # 2) inverte cada linha
    for linha in matrix:
        linha.reverse()
`,
  },
  "set-matrix-zeroes": {
    starter: `def setZeroes(matrix: List[List[int]]) -> None:
    # Modifique matrix diretamente.
    pass
`,
    solution: `def setZeroes(matrix: List[List[int]]) -> None:
    m, n = len(matrix), len(matrix[0])
    linha0 = any(matrix[0][c] == 0 for c in range(n))
    coluna0 = any(matrix[r][0] == 0 for r in range(m))
    # usa a linha 0 e a coluna 0 como marcadores
    for r in range(1, m):
        for c in range(1, n):
            if matrix[r][c] == 0:
                matrix[r][0] = matrix[0][c] = 0
    for r in range(1, m):
        for c in range(1, n):
            if matrix[r][0] == 0 or matrix[0][c] == 0:
                matrix[r][c] = 0
    if linha0:
        for c in range(n):
            matrix[0][c] = 0
    if coluna0:
        for r in range(m):
            matrix[r][0] = 0
`,
  },
  "valid-sudoku": {
    starter: `def isValidSudoku(board: List[List[str]]) -> bool:
    pass
`,
    solution: `def isValidSudoku(board: List[List[str]]) -> bool:
    linhas = [set() for _ in range(9)]
    colunas = [set() for _ in range(9)]
    blocos = [set() for _ in range(9)]
    for r in range(9):
        for c in range(9):
            d = board[r][c]
            if d == ".":
                continue
            b = (r // 3) * 3 + c // 3
            if d in linhas[r] or d in colunas[c] or d in blocos[b]:
                return False
            linhas[r].add(d)
            colunas[c].add(d)
            blocos[b].add(d)
    return True
`,
  },
  "game-of-life": {
    starter: `def gameOfLife(board: List[List[int]]) -> None:
    # Modifique board diretamente.
    pass
`,
    solution: `def gameOfLife(board: List[List[int]]) -> None:
    m, n = len(board), len(board[0])
    # bit 0 = estado atual, bit 1 = próximo estado
    for r in range(m):
        for c in range(n):
            vivos = 0
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    if dr == 0 and dc == 0:
                        continue
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < m and 0 <= nc < n:
                        vivos += board[nr][nc] & 1
            vivo = board[r][c] & 1
            if (vivo and vivos in (2, 3)) or (not vivo and vivos == 3):
                board[r][c] |= 2
    for r in range(m):
        for c in range(n):
            board[r][c] >>= 1
`,
  },
});
