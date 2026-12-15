// Pulado: longest-common-prefix (comparar as strings caractere a caractere já é O(S), igual à trie).
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "implement-trie": {
    expected: "O(L) por operação",
    tests: (rnd) => {
      const ops = ["Trie"], args = [[]];
      const words = [];
      for (let i = 0; i < 40000; i++) {
        const w = rnd.string(rnd.int(8, 12));
        words.push(w);
        ops.push("insert");
        args.push([w]);
      }
      for (let i = 0; i < 40000; i++) {
        const w = words[rnd.int(0, words.length - 1)];
        if (i % 2 === 0) {
          ops.push("search");
          args.push([rnd() < 0.5 ? w : rnd.string(10)]);
        } else {
          ops.push("startsWith");
          args.push([rnd() < 0.5 ? w.slice(0, rnd.int(1, w.length)) : rnd.string(6)]);
        }
      }
      return [{ label: "40.000 insert + 40.000 consultas", ops, args }];
    },
    // Guarda as palavras numa lista e varre a lista inteira a cada consulta: O(N·L) por consulta.
    naive: `class Trie {
  constructor() {
    this.words = [];
  }
  insert(word) {
    this.words.push(word);
  }
  search(word) {
    for (const w of this.words) if (w === word) return true;
    return false;
  }
  startsWith(prefix) {
    for (const w of this.words) if (w.startsWith(prefix)) return true;
    return false;
  }
}`,
  },
  "design-add-search-words": {
    expected: "O(L) por addWord; busca proporcional aos ramos explorados na trie",
    tests: (rnd) => {
      const ops = ["WordDictionary"], args = [[]];
      const words = [];
      for (let i = 0; i < 30000; i++) {
        const w = rnd.string(8);
        words.push(w);
        ops.push("addWord");
        args.push([w]);
      }
      for (let i = 0; i < 30000; i++) {
        const base = rnd() < 0.5 ? words[rnd.int(0, words.length - 1)] : rnd.string(8);
        const q = base.split("");
        const dots = rnd() < 0.8 ? rnd.int(0, 1) : 2;
        for (let d = 0; d < dots; d++) q[rnd.int(0, q.length - 1)] = ".";
        ops.push("search");
        args.push([q.join("")]);
      }
      return [{ label: "30.000 addWord + 30.000 search (até 2 pontos), palavras de 8 letras", ops, args }];
    },
    // Compara a consulta com cada palavra guardada: O(N·L) por busca.
    naive: `class WordDictionary {
  constructor() {
    this.words = [];
  }
  addWord(word) {
    this.words.push(word);
  }
  search(word) {
    for (const w of this.words) {
      if (w.length !== word.length) continue;
      let ok = true;
      for (let i = 0; i < w.length; i++) {
        if (word[i] !== "." && word[i] !== w[i]) { ok = false; break; }
      }
      if (ok) return true;
    }
    return false;
  }
}`,
  },
  "word-search-ii": {
    expected: "O(m·n·4^L) compartilhado entre as palavras",
    tests: (rnd) => {
      // Grade quase toda de "a": milhares de palavras com o prefixo comum "aaaaaa" e final ausente
      // obrigam a busca palavra por palavra a refazer a mesma exploração para cada uma.
      const board = Array.from({ length: 12 }, () => new Array(12).fill("a"));
      board[rnd.int(0, 11)][rnd.int(0, 11)] = "b";
      const words = new Set(["aaab", "aaaaaab", "ba", "abba"]);
      while (words.size < 3000) words.add("aaaaaa" + rnd.string(3, "cdefghijklmnopqrstuvwxyz"));
      return [{ label: "grade 12x12, 3.000 palavras com prefixo comum", args: [board, [...words]] }];
    },
    // Roda a busca de uma palavra (Word Search) para cada palavra separadamente.
    naive: `function findWords(board, words) {
  const m = board.length, n = board[0].length;
  const exist = (word) => {
    const dfs = (r, c, k) => {
      if (k === word.length) return true;
      if (r < 0 || c < 0 || r >= m || c >= n || board[r][c] !== word[k]) return false;
      const ch = board[r][c];
      board[r][c] = "#";
      const ok = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
      board[r][c] = ch;
      return ok;
    };
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) if (dfs(r, c, 0)) return true;
    return false;
  };
  return [...new Set(words)].filter(exist);
}`,
  },
});
