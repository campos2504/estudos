window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "design-hashmap": {
    starter: `class MyHashMap:
    # Sem dict/set: use um array de buckets e trate colisões.

    def __init__(self):
        pass

    def put(self, key: int, value: int) -> None:
        pass

    def get(self, key: int) -> int:
        pass

    def remove(self, key: int) -> None:
        pass
`,
    solution: `class MyHashMap:
    def __init__(self):
        self.B = 1009  # número primo de buckets
        self.buckets = [[] for _ in range(self.B)]

    def _bucket(self, key: int) -> list:
        return self.buckets[key % self.B]

    def put(self, key: int, value: int) -> None:
        b = self._bucket(key)
        for pair in b:
            if pair[0] == key:
                pair[1] = value
                return
        b.append([key, value])

    def get(self, key: int) -> int:
        for k, v in self._bucket(key):
            if k == key:
                return v
        return -1

    def remove(self, key: int) -> None:
        b = self._bucket(key)
        for i, pair in enumerate(b):
            if pair[0] == key:
                # troca com o último e faz pop: remoção O(1)
                b[i] = b[-1]
                b.pop()
                return
`,
  },
  "design-browser-history": {
    starter: `class BrowserHistory:
    # Dica: um array de páginas + índice da atual + índice da última válida.

    def __init__(self, homepage: str):
        pass

    def visit(self, url: str) -> None:
        pass

    def back(self, steps: int) -> str:
        pass

    def forward(self, steps: int) -> str:
        pass
`,
    solution: `class BrowserHistory:
    def __init__(self, homepage: str):
        self.pages = [homepage]
        self.cur = 0
        self.last = 0  # pages[0..last] é o histórico válido

    def visit(self, url: str) -> None:
        self.cur += 1
        if self.cur < len(self.pages):
            self.pages[self.cur] = url  # sobrescreve o "futuro" antigo
        else:
            self.pages.append(url)
        self.last = self.cur

    def back(self, steps: int) -> str:
        self.cur = max(0, self.cur - steps)
        return self.pages[self.cur]

    def forward(self, steps: int) -> str:
        self.cur = min(self.last, self.cur + steps)
        return self.pages[self.cur]
`,
  },
  "lru-cache": {
    starter: `class LRUCache:
    # Dica: dict (chave -> nó) + lista duplamente ligada com sentinelas.

    def __init__(self, capacity: int):
        pass

    def get(self, key: int) -> int:
        pass

    def put(self, key: int, value: int) -> None:
        pass
`,
    solution: `class Node:
    __slots__ = ("key", "val", "prev", "next")

    def __init__(self, key: int = 0, val: int = 0):
        self.key = key
        self.val = val
        self.prev = None
        self.next = None


class LRUCache:
    def __init__(self, capacity: int):
        self.cap = capacity
        self.map = {}             # key -> Node
        self.head = Node()        # sentinela: logo depois dela, o mais recente
        self.tail = Node()        # sentinela: logo antes dela, o menos recente
        self.head.next = self.tail
        self.tail.prev = self.head

    def _remove(self, node: Node) -> None:
        node.prev.next = node.next
        node.next.prev = node.prev

    def _add_front(self, node: Node) -> None:
        node.prev = self.head
        node.next = self.head.next
        self.head.next.prev = node
        self.head.next = node

    def get(self, key: int) -> int:
        node = self.map.get(key)
        if node is None:
            return -1
        self._remove(node)
        self._add_front(node)
        return node.val

    def put(self, key: int, value: int) -> None:
        old = self.map.get(key)
        if old is not None:
            old.val = value
            self._remove(old)
            self._add_front(old)
            return
        node = Node(key, value)
        self.map[key] = node
        self._add_front(node)
        if len(self.map) > self.cap:
            lru = self.tail.prev
            self._remove(lru)
            del self.map[lru.key]  # o nó guarda a chave para isto


# Atalho em Python: OrderedDict já é um dict + lista duplamente ligada.
#   get: self.od.move_to_end(key)
#   put: self.od[key] = value; self.od.move_to_end(key)
#        if len(self.od) > cap: self.od.popitem(last=False)
`,
  },
  "time-based-key-value-store": {
    starter: `class TimeMap:
    # Dica: dict de chave -> lista de (timestamp, valor) + busca binária.

    def __init__(self):
        pass

    def set(self, key: str, value: str, timestamp: int) -> None:
        pass

    def get(self, key: str, timestamp: int) -> str:
        pass
`,
    solution: `class TimeMap:
    def __init__(self):
        self.store = defaultdict(list)  # key -> [(timestamp, valor)], crescente

    def set(self, key: str, value: str, timestamp: int) -> None:
        self.store[key].append((timestamp, value))

    def get(self, key: str, timestamp: int) -> str:
        lst = self.store.get(key)
        if not lst:
            return ""
        # último índice com timestamp_prev <= timestamp
        lo, hi, ans = 0, len(lst) - 1, ""
        while lo <= hi:
            mid = (lo + hi) // 2
            if lst[mid][0] <= timestamp:
                ans = lst[mid][1]
                lo = mid + 1
            else:
                hi = mid - 1
        return ans
`,
  },
  "insert-delete-getrandom": {
    starter: `class RandomizedSet:
    # Dica: lista (para sortear) + dict valor -> índice (para remover em O(1)).

    def __init__(self):
        pass

    def insert(self, val: int) -> bool:
        pass

    def remove(self, val: int) -> bool:
        pass

    def getRandom(self) -> int:
        pass
`,
    solution: `class RandomizedSet:
    def __init__(self):
        self.arr = []
        self.pos = {}  # valor -> índice em arr

    def insert(self, val: int) -> bool:
        if val in self.pos:
            return False
        self.pos[val] = len(self.arr)
        self.arr.append(val)
        return True

    def remove(self, val: int) -> bool:
        if val not in self.pos:
            return False
        i = self.pos[val]
        last = self.arr[-1]
        # move o último para o buraco (funciona mesmo se val for o último)
        self.arr[i] = last
        self.pos[last] = i
        self.arr.pop()
        del self.pos[val]
        return True

    def getRandom(self) -> int:
        return random.choice(self.arr)
`,
  },
  "design-twitter": {
    starter: `class Twitter:
    # Dica: contador global de tempo, dict de tweets por usuário e dict de "seguindo".

    def __init__(self):
        pass

    def postTweet(self, userId: int, tweetId: int) -> None:
        pass

    def getNewsFeed(self, userId: int) -> List[int]:
        pass

    def follow(self, followerId: int, followeeId: int) -> None:
        pass

    def unfollow(self, followerId: int, followeeId: int) -> None:
        pass
`,
    solution: `class Twitter:
    def __init__(self):
        self.time = 0
        self.tweets = defaultdict(list)    # userId -> [(tempo, tweetId)]
        self.following = defaultdict(set)  # userId -> {seguidos}

    def postTweet(self, userId: int, tweetId: int) -> None:
        self.tweets[userId].append((self.time, tweetId))
        self.time += 1

    def getNewsFeed(self, userId: int) -> List[int]:
        users = self.following[userId] | {userId}
        # k-way merge: o heap guarda o tweet mais recente ainda não usado de cada pessoa
        heap = []
        for u in users:
            lst = self.tweets.get(u)
            if lst:
                i = len(lst) - 1
                heappush(heap, (-lst[i][0], lst[i][1], u, i))
        feed = []
        while heap and len(feed) < 10:
            _, tweet_id, u, i = heappop(heap)
            feed.append(tweet_id)
            if i > 0:
                t, tid = self.tweets[u][i - 1]
                heappush(heap, (-t, tid, u, i - 1))
        return feed

    def follow(self, followerId: int, followeeId: int) -> None:
        self.following[followerId].add(followeeId)

    def unfollow(self, followerId: int, followeeId: int) -> None:
        self.following[followerId].discard(followeeId)
`,
  },
  "lfu-cache": {
    starter: `class LFUCache:
    # Dica: chave -> (valor, freq), freq -> chaves em ordem de recência, e minFreq.

    def __init__(self, capacity: int):
        pass

    def get(self, key: int) -> int:
        pass

    def put(self, key: int, value: int) -> None:
        pass
`,
    solution: `class LFUCache:
    def __init__(self, capacity: int):
        self.cap = capacity
        self.items = {}                         # key -> [val, freq]
        self.groups = defaultdict(OrderedDict)  # freq -> chaves, da mais antiga para a mais recente
        self.min_freq = 0

    def _touch(self, key: int) -> None:
        item = self.items[key]
        f = item[1]
        g = self.groups[f]
        del g[key]
        if not g:
            del self.groups[f]
            if self.min_freq == f:
                self.min_freq += 1
        item[1] = f + 1
        self.groups[f + 1][key] = None

    def get(self, key: int) -> int:
        if key not in self.items:
            return -1
        self._touch(key)
        return self.items[key][0]

    def put(self, key: int, value: int) -> None:
        if self.cap <= 0:
            return
        if key in self.items:
            self.items[key][0] = value
            self._touch(key)
            return
        if len(self.items) >= self.cap:
            g = self.groups[self.min_freq]
            victim, _ = g.popitem(last=False)  # a mais antiga do grupo de menor freq
            if not g:
                del self.groups[self.min_freq]
            del self.items[victim]
        self.items[key] = [value, 1]
        self.groups[1][key] = None
        self.min_freq = 1
`,
  },
});
