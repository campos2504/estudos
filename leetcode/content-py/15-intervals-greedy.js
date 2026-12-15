window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "meeting-rooms": {
    starter: `def canAttendMeetings(intervals: List[List[int]]) -> bool:
    # Dica: ordene por início e compare vizinhos.
    pass
`,
    solution: `def canAttendMeetings(intervals: List[List[int]]) -> bool:
    intervals.sort(key=lambda x: x[0])
    for i in range(1, len(intervals)):
        if intervals[i][0] < intervals[i - 1][1]:
            return False
    return True
`,
  },
  "merge-intervals": {
    starter: `def merge(intervals: List[List[int]]) -> List[List[int]]:
    pass
`,
    solution: `def merge(intervals: List[List[int]]) -> List[List[int]]:
    intervals.sort(key=lambda x: x[0])
    res = []
    for ini, fim in intervals:
        if res and ini <= res[-1][1]:
            res[-1][1] = max(res[-1][1], fim)  # sobrepõe o último: estende
        else:
            res.append([ini, fim])
    return res
`,
  },
  "insert-interval": {
    starter: `def insert(intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]:
    # Dica: três fases — antes, sobrepostos, depois.
    pass
`,
    solution: `def insert(intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]:
    res = []
    ini, fim = newInterval
    i, n = 0, len(intervals)
    # 1. terminam antes do novo começar
    while i < n and intervals[i][1] < ini:
        res.append(intervals[i])
        i += 1
    # 2. sobrepõem o novo: viram um só
    while i < n and intervals[i][0] <= fim:
        ini = min(ini, intervals[i][0])
        fim = max(fim, intervals[i][1])
        i += 1
    res.append([ini, fim])
    # 3. começam depois
    res.extend(intervals[i:])
    return res
`,
  },
  "non-overlapping-intervals": {
    starter: `def eraseOverlapIntervals(intervals: List[List[int]]) -> int:
    # Dica: remover o mínimo = manter o máximo. Qual intervalo é mais "seguro" manter?
    pass
`,
    solution: `def eraseOverlapIntervals(intervals: List[List[int]]) -> int:
    intervals.sort(key=lambda x: x[1])  # ordena por FIM
    removidos = 0
    fim_atual = -inf
    for ini, fim in intervals:
        if ini >= fim_atual:
            fim_atual = fim   # compatível -> mantém
        else:
            removidos += 1    # conflita -> remove
    return removidos
`,
  },
  "jump-game": {
    starter: `def canJump(nums: List[int]) -> bool:
    # Dica: guarde só o índice mais distante alcançável.
    pass
`,
    solution: `def canJump(nums: List[int]) -> bool:
    alcance = 0
    for i, x in enumerate(nums):
        if i > alcance:
            return False  # ficou preso antes de chegar aqui
        alcance = max(alcance, i + x)
    return True
`,
  },
  "gas-station": {
    starter: `def canCompleteCircuit(gas: List[int], cost: List[int]) -> int:
    pass
`,
    solution: `def canCompleteCircuit(gas: List[int], cost: List[int]) -> int:
    total = tanque = inicio = 0
    for i in range(len(gas)):
        saldo = gas[i] - cost[i]
        total += saldo
        tanque += saldo
        if tanque < 0:
            inicio = i + 1  # nenhum posto até i serve
            tanque = 0
    return inicio if total >= 0 else -1
`,
  },
  "meeting-rooms-ii": {
    starter: `def minMeetingRooms(intervals: List[List[int]]) -> int:
    # Dica: o que importa é o maior número de reuniões acontecendo ao mesmo tempo.
    pass
`,
    solution: `def minMeetingRooms(intervals: List[List[int]]) -> int:
    inicios = sorted(x[0] for x in intervals)
    fins = sorted(x[1] for x in intervals)
    salas = maximo = e = 0
    for ini in inicios:
        while e < len(fins) and fins[e] <= ini:
            salas -= 1  # uma reunião terminou e liberou a sala
            e += 1
        salas += 1
        maximo = max(maximo, salas)
    return maximo

# Alternativa: ordenar por início e manter um min-heap com os términos das salas em uso;
# se heap[0] <= início atual, heapreplace (reaproveita a sala); senão heappush. Resposta: len(heap).
`,
  },
});
