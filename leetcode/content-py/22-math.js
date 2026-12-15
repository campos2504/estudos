window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "palindrome-number": {
    starter: `def isPalindrome(x: int) -> bool:
    # Dica: inverta só a metade de trás do número e compare com a da frente.
    pass
`,
    solution: `def isPalindrome(x: int) -> bool:
    if x < 0 or (x % 10 == 0 and x != 0):
        return False
    rev = 0
    while x > rev:
        rev = rev * 10 + x % 10
        x //= 10
    return x == rev or x == rev // 10
`,
  },
  "plus-one": {
    starter: `def plusOne(digits: List[int]) -> List[int]:
    # Dica: ande da direita para a esquerda; 9 vira 0 e o vai-um continua.
    pass
`,
    solution: `def plusOne(digits: List[int]) -> List[int]:
    for i in range(len(digits) - 1, -1, -1):
        if digits[i] < 9:
            digits[i] += 1
            return digits
        digits[i] = 0
    return [1] + digits  # todos eram 9
`,
  },
  "happy-number": {
    starter: `def isHappy(n: int) -> bool:
    # Dica: a sequência ou chega a 1 ou entra em ciclo. Use slow/fast (Floyd).
    pass
`,
    solution: `def isHappy(n: int) -> bool:
    def nxt(x: int) -> int:
        s = 0
        while x > 0:
            x, d = divmod(x, 10)
            s += d * d
        return s

    slow, fast = n, nxt(n)
    while fast != 1 and slow != fast:
        slow = nxt(slow)
        fast = nxt(nxt(fast))
    return fast == 1
`,
  },
  "reverse-integer": {
    starter: `def reverse(x: int) -> int:
    # Dica: tire dígitos com % 10 e verifique o estouro de 32 bits ANTES de multiplicar por 10.
    # Cuidado: em Python, -123 % 10 == 7 (o resto segue o sinal do divisor).
    pass
`,
    solution: `def reverse(x: int) -> int:
    # Em Python o int não estoura e % / // arredondam para -infinito (-123 % 10 == 7).
    # Por isso trabalhamos com o valor absoluto e devolvemos o sinal no fim.
    # O limite de 32 bits é checado à mão antes de cada "r * 10 + d", como em JS/Java.
    sign = -1 if x < 0 else 1
    x = abs(x)
    limit = 2**31 - 1 if sign > 0 else 2**31   # 2147483647 ou 2147483648
    MAX10, last = divmod(limit, 10)             # 214748364 e 7 (ou 8)
    r = 0
    while x:
        x, d = divmod(x, 10)
        if r > MAX10 or (r == MAX10 and d > last):
            return 0
        r = r * 10 + d
    return sign * r
`,
  },
  "pow-x-n": {
    starter: `def myPow(x: float, n: int) -> float:
    # Dica: exponenciação rápida. Expoente negativo: use 1/x e -n.
    pass
`,
    solution: `def myPow(x: float, n: int) -> float:
    if n < 0:
        x = 1 / x
        n = -n
    result = 1.0
    while n > 0:
        if n & 1:          # bit atual do expoente ligado
            result *= x
        x *= x
        n >>= 1
    return result
`,
  },
  "count-primes": {
    starter: `def countPrimes(n: int) -> int:
    # Dica: crivo de Eratóstenes; risque múltiplos a partir de p * p.
    pass
`,
    solution: `def countPrimes(n: int) -> int:
    if n < 3:
        return 0
    composto = bytearray(n)  # 0 = primo (até prova em contrário)
    composto[0] = composto[1] = 1
    p = 2
    while p * p < n:
        if not composto[p]:
            # Atribuição por fatia: risca todos os múltiplos de p a partir de p*p de uma vez.
            composto[p * p::p] = b"\\x01" * len(range(p * p, n, p))
        p += 1
    return n - sum(composto)
`,
  },
  "multiply-strings": {
    starter: `def multiply(num1: str, num2: str) -> str:
    # Dica: o produto dos dígitos i e j cai nas posições i + j e i + j + 1 do resultado.
    pass
`,
    solution: `def multiply(num1: str, num2: str) -> str:
    if num1 == "0" or num2 == "0":
        return "0"
    m, n = len(num1), len(num2)
    pos = [0] * (m + n)
    for i in range(m - 1, -1, -1):
        a = ord(num1[i]) - 48
        for j in range(n - 1, -1, -1):
            s = a * (ord(num2[j]) - 48) + pos[i + j + 1]
            pos[i + j + 1] = s % 10
            pos[i + j] += s // 10
    k = 0
    while k < len(pos) - 1 and pos[k] == 0:
        k += 1
    return "".join(map(str, pos[k:]))
`,
  },
  "basic-calculator": {
    starter: `def calculate(s: str) -> int:
    # Dica: acumule result/sign; ao abrir "(", empilhe (result, sign) e recomece.
    pass
`,
    solution: `def calculate(s: str) -> int:
    stack = []
    result, num, sign = 0, 0, 1
    for c in s:
        if c.isdigit():
            num = num * 10 + int(c)
        elif c in "+-":
            result += sign * num
            num = 0
            sign = 1 if c == "+" else -1
        elif c == "(":
            stack.append((result, sign))
            result, sign = 0, 1
        elif c == ")":
            result += sign * num
            num = 0
            prev_result, prev_sign = stack.pop()
            result = prev_result + prev_sign * result
    return result + sign * num
`,
  },
});
