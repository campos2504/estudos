window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "number-of-1-bits": {
    starter: `def hammingWeight(n: int) -> int:
    # Dica: n & (n - 1) apaga o bit 1 mais baixo (Kernighan).
    pass
`,
    solution: `def hammingWeight(n: int) -> int:
    # Em Python o int não tem 32 bits: um negativo teria infinitos 1s à esquerda e o laço
    # nunca acabaria. A máscara 0xFFFFFFFF garante que olhamos só os 32 bits (como em JS/Java).
    n &= 0xFFFFFFFF
    count = 0
    while n:
        n &= n - 1
        count += 1
    return count
`,
  },
  "single-number": {
    starter: `def singleNumber(nums: List[int]) -> int:
    # Dica: x ^ x = 0 e x ^ 0 = x.
    pass
`,
    solution: `def singleNumber(nums: List[int]) -> int:
    acc = 0
    for x in nums:
        acc ^= x
    return acc
`,
  },
  "missing-number": {
    starter: `def missingNumber(nums: List[int]) -> int:
    # Dica: faça XOR de todos os índices 0..n com todos os valores.
    pass
`,
    solution: `def missingNumber(nums: List[int]) -> int:
    acc = len(nums)
    for i, x in enumerate(nums):
        acc ^= i ^ x
    return acc
`,
  },
  "counting-bits": {
    starter: `def countBits(n: int) -> List[int]:
    # Dica: bits(i) = bits(i >> 1) + (i & 1).
    pass
`,
    solution: `def countBits(n: int) -> List[int]:
    ans = [0] * (n + 1)
    for i in range(1, n + 1):
        ans[i] = ans[i >> 1] + (i & 1)
    return ans
`,
  },
  "reverse-bits": {
    starter: `def reverseBits(n: int) -> int:
    # Dica: 32 vezes: empurre o bit mais baixo de n para a direita do resultado.
    pass
`,
    solution: `def reverseBits(n: int) -> int:
    # Em JS é preciso ">>> 0" para enxergar o resultado como sem sinal. Em Python o int
    # não tem sinal fixo nem limite: basta fazer exatamente 32 rodadas (o resultado já cabe
    # em 32 bits e é não negativo).
    n &= 0xFFFFFFFF
    res = 0
    for _ in range(32):
        res = (res << 1) | (n & 1)
        n >>= 1
    return res
`,
  },
  "single-number-ii": {
    starter: `def singleNumber(nums: List[int]) -> int:
    # Dica: para cada um dos 32 bits, conte quantos números o têm ligado; se não for múltiplo de 3...
    pass
`,
    solution: `def singleNumber(nums: List[int]) -> int:
    res = 0
    for i in range(32):
        count = sum((x >> i) & 1 for x in nums)
        if count % 3:
            res |= 1 << i
    # Em JS/Java, ligar o bit 31 já torna o número negativo (complemento de dois em 32 bits).
    # Em Python, res fica como um inteiro positivo de até 32 bits: se o bit 31 estiver ligado,
    # convertemos de volta para negativo subtraindo 2^32.
    if res >= 1 << 31:
        res -= 1 << 32
    return res
`,
  },
  "sum-of-two-integers": {
    starter: `def getSum(a: int, b: int) -> int:
    # Dica: a ^ b soma sem vai-um; (a & b) << 1 é o vai-um. Repita até não sobrar vai-um.
    # Cuidado: em Python o int não tem 32 bits.
    pass
`,
    solution: `def getSum(a: int, b: int) -> int:
    # Em JS/Java o vai-um "cai para fora" dos 32 bits e o laço termina. Em Python o int cresce
    # sem limite, então com negativos o vai-um andaria para a esquerda para sempre.
    # Solução: simular 32 bits com a máscara e, no fim, reinterpretar o bit 31 como sinal.
    MASK = 0xFFFFFFFF
    a &= MASK
    b &= MASK
    while b:
        carry = ((a & b) << 1) & MASK
        a = a ^ b
        b = carry
    return a if a <= 0x7FFFFFFF else ~(a ^ MASK)
`,
  },
});
