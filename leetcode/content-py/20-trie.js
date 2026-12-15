window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "longest-common-prefix": {
    starter: `def longestCommonPrefix(strs: List[str]) -> str:
    # Dica: insira tudo numa trie e desça enquanto o nó tiver um único filho e não for fim de palavra.
    pass
`,
    solution: `def longestCommonPrefix(strs: List[str]) -> str:
    END = "$"  # marca de fim de palavra dentro do próprio dict
    root = {}
    for w in strs:
        node = root
        for c in w:
            node = node.setdefault(c, {})
        node[END] = True
    prefix = []
    node = root
    while END not in node and len(node) == 1:
        c = next(iter(node))
        prefix.append(c)
        node = node[c]
    return "".join(prefix)
`,
  },
  "implement-trie": {
    starter: `class Trie:
    # Dica: cada nó tem um dict de filhos e um flag de fim de palavra.

    def __init__(self):
        pass

    def insert(self, word: str) -> None:
        pass

    def search(self, word: str) -> bool:
        pass

    def startsWith(self, prefix: str) -> bool:
        pass
`,
    solution: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.end = False


class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word: str) -> None:
        node = self.root
        for c in word:
            if c not in node.children:
                node.children[c] = TrieNode()
            node = node.children[c]
        node.end = True

    def _walk(self, s: str) -> Optional[TrieNode]:
        node = self.root
        for c in s:
            node = node.children.get(c)
            if node is None:
                return None
        return node

    def search(self, word: str) -> bool:
        node = self._walk(word)
        return node is not None and node.end

    def startsWith(self, prefix: str) -> bool:
        return self._walk(prefix) is not None
`,
  },
  "design-add-search-words": {
    starter: `class WordDictionary:
    # Dica: trie normal; no search, o "." tenta todos os filhos (DFS).

    def __init__(self):
        pass

    def addWord(self, word: str) -> None:
        pass

    def search(self, word: str) -> bool:
        pass
`,
    solution: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.end = False


class WordDictionary:
    def __init__(self):
        self.root = TrieNode()

    def addWord(self, word: str) -> None:
        node = self.root
        for c in word:
            if c not in node.children:
                node.children[c] = TrieNode()
            node = node.children[c]
        node.end = True

    def search(self, word: str) -> bool:
        def dfs(node: TrieNode, i: int) -> bool:
            if i == len(word):
                return node.end
            c = word[i]
            if c == ".":
                return any(dfs(child, i + 1) for child in node.children.values())
            nxt = node.children.get(c)
            return nxt is not None and dfs(nxt, i + 1)

        return dfs(self.root, 0)
`,
  },
  "word-search-ii": {
    starter: `def findWords(board: List[List[str]], words: List[str]) -> List[str]:
    # Dica: monte uma trie com as palavras e faça um DFS na grade descendo pela trie ao mesmo tempo.
    pass
`,
    solution: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.word = None  # palavra completa que termina aqui


def findWords(board: List[List[str]], words: List[str]) -> List[str]:
    root = TrieNode()
    for w in words:
        node = root
        for c in w:
            if c not in node.children:
                node.children[c] = TrieNode()
            node = node.children[c]
        node.word = w
    m, n = len(board), len(board[0])
    res = []

    def dfs(r: int, c: int, parent: TrieNode) -> None:
        ch = board[r][c]
        node = parent.children.get(ch)
        if node is None:
            return                  # poda: prefixo inexistente
        if node.word is not None:
            res.append(node.word)
            node.word = None        # evita duplicatas
        board[r][c] = "#"           # marca como visitada
        if r > 0:
            dfs(r - 1, c, node)
        if r + 1 < m:
            dfs(r + 1, c, node)
        if c > 0:
            dfs(r, c - 1, node)
        if c + 1 < n:
            dfs(r, c + 1, node)
        board[r][c] = ch            # desfaz (backtracking)

    for r in range(m):
        for c in range(n):
            dfs(r, c, root)
    return res
`,
  },
});
