// Pulados: design-browser-history (as soluções naturais já fazem visit/back/forward em O(1) ou O(steps)).
// insert-delete-getrandom: o teste usa só insert/remove, porque o resultado de getRandom é aleatório.
window.LC_PERF = window.LC_PERF || {};
Object.assign(window.LC_PERF, {
  "design-hashmap": {
    expected: "O(1) em média por operação",
    tests: (rnd) => {
      const ops = ["MyHashMap"], args = [[]];
      const keys = [];
      for (let i = 0; i < 50000; i++) {
        const k = rnd.int(0, 1000000);
        keys.push(k);
        ops.push("put");
        args.push([k, rnd.int(0, 1000000)]);
      }
      for (let i = 0; i < 50000; i++) {
        const r = rnd();
        const k = rnd() < 0.8 ? keys[rnd.int(0, keys.length - 1)] : rnd.int(0, 1000000);
        if (r < 0.6) { ops.push("get"); args.push([k]); }
        else if (r < 0.8) { ops.push("put"); args.push([k, rnd.int(0, 1000000)]); }
        else { ops.push("remove"); args.push([k]); }
      }
      return [{ label: "100.000 operações, ~50.000 chaves", ops, args }];
    },
    // Uma lista única de pares com busca linear: O(n) por operação.
    naive: `class MyHashMap {
  constructor() {
    this.pairs = [];
  }

  find(key) {
    for (let i = 0; i < this.pairs.length; i++) if (this.pairs[i][0] === key) return i;
    return -1;
  }

  put(key, value) {
    const i = this.find(key);
    if (i === -1) this.pairs.push([key, value]);
    else this.pairs[i][1] = value;
  }

  get(key) {
    const i = this.find(key);
    return i === -1 ? -1 : this.pairs[i][1];
  }

  remove(key) {
    const i = this.find(key);
    if (i !== -1) this.pairs.splice(i, 1);
  }
}`,
  },
  "lru-cache": {
    expected: "O(1) por operação",
    tests: (rnd) => {
      const cap = 30000;
      const ops = ["LRUCache"], args = [[cap]];
      for (let i = 0; i < cap; i++) {
        ops.push("put");
        args.push([i, rnd.int(0, 100000)]);
      }
      for (let i = 0; i < 70000; i++) {
        const k = rnd.int(0, 2 * cap);
        if (rnd() < 0.5) { ops.push("get"); args.push([k]); }
        else { ops.push("put"); args.push([k, rnd.int(0, 100000)]); }
      }
      return [{ label: "capacidade 30.000, 100.000 operações", ops, args }];
    },
    // Array de pares em ordem de uso, com busca linear: O(capacidade) por operação.
    naive: `class LRUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.items = []; // { key, val }, do menos para o mais recente
  }

  get(key) {
    const i = this.items.findIndex((it) => it.key === key);
    if (i === -1) return -1;
    const [it] = this.items.splice(i, 1);
    this.items.push(it);
    return it.val;
  }

  put(key, value) {
    const i = this.items.findIndex((it) => it.key === key);
    if (i !== -1) this.items.splice(i, 1);
    this.items.push({ key, val: value });
    if (this.items.length > this.cap) this.items.shift();
  }
}`,
  },
  "time-based-key-value-store": {
    expected: "O(log n) por get",
    tests: (rnd) => {
      const n = 60000;
      const keys = ["a", "b"];
      const ops = ["TimeMap"], args = [[]];
      let t = 0;
      for (let i = 0; i < n; i++) {
        t += rnd.int(1, 5);
        ops.push("set");
        args.push([keys[i % 2], rnd.string(3), t]);
      }
      for (let i = 0; i < n; i++) {
        ops.push("get");
        args.push([keys[rnd.int(0, 1)], rnd.int(0, t + 10)]);
      }
      return [{ label: "60.000 set + 60.000 get", ops, args }];
    },
    // get percorre a lista da chave inteira: O(n) por consulta.
    naive: `class TimeMap {
  constructor() {
    this.store = new Map();
  }

  set(key, value, timestamp) {
    if (!this.store.has(key)) this.store.set(key, []);
    this.store.get(key).push([timestamp, value]);
  }

  get(key, timestamp) {
    let ans = "";
    for (const [ts, v] of this.store.get(key) || []) if (ts <= timestamp) ans = v;
    return ans;
  }
}`,
  },
  "insert-delete-getrandom": {
    expected: "O(1) em média por operação",
    limitMs: 500,
    tests: (rnd) => {
      const ops = ["RandomizedSet"], args = [[]];
      const vals = rnd.shuffle(Array.from({ length: 100000 }, (_, i) => i * 3 - 150000));
      for (const v of vals) {
        ops.push("insert");
        args.push([v]);
      }
      for (let i = 0; i < 100000; i++) {
        const v = vals[rnd.int(0, vals.length - 1)];
        ops.push(rnd() < 0.5 ? "remove" : "insert");
        args.push([v]);
      }
      return [{ label: "200.000 inserções e remoções", ops, args }];
    },
    // Só um array: includes/indexOf/splice custam O(n) por operação.
    naive: `class RandomizedSet {
  constructor() {
    this.arr = [];
  }

  insert(val) {
    if (this.arr.includes(val)) return false;
    this.arr.push(val);
    return true;
  }

  remove(val) {
    const i = this.arr.indexOf(val);
    if (i === -1) return false;
    this.arr.splice(i, 1);
    return true;
  }

  getRandom() {
    return this.arr[Math.floor(Math.random() * this.arr.length)];
  }
}`,
  },
  "design-twitter": {
    expected: "O(seguidos · 10) por getNewsFeed",
    tests: (rnd) => {
      const users = 20;
      const ops = ["Twitter"], args = [[]];
      for (let a = 1; a <= users; a++)
        for (let b = 1; b <= users; b++)
          if (a !== b) { ops.push("follow"); args.push([a, b]); }
      for (let i = 0; i < 40000; i++) {
        ops.push("postTweet");
        args.push([rnd.int(1, users), i]);
      }
      for (let i = 0; i < 5000; i++) {
        ops.push("getNewsFeed");
        args.push([rnd.int(1, users)]);
      }
      return [{ label: "20 usuários, 40.000 tweets, 5.000 feeds", ops, args }];
    },
    // getNewsFeed junta TODOS os tweets dos seguidos e ordena: O(T log T) por chamada.
    naive: `class Twitter {
  constructor() {
    this.time = 0;
    this.tweets = [];             // [tempo, autor, id]
    this.following = new Map();
  }

  postTweet(userId, tweetId) {
    this.tweets.push([this.time++, userId, tweetId]);
  }

  getNewsFeed(userId) {
    const f = this.following.get(userId) || new Set();
    return this.tweets
      .filter((t) => t[1] === userId || f.has(t[1]))
      .sort((a, b) => b[0] - a[0])
      .slice(0, 10)
      .map((t) => t[2]);
  }

  follow(followerId, followeeId) {
    if (!this.following.has(followerId)) this.following.set(followerId, new Set());
    this.following.get(followerId).add(followeeId);
  }

  unfollow(followerId, followeeId) {
    const s = this.following.get(followerId);
    if (s) s.delete(followeeId);
  }
}`,
  },
  "lfu-cache": {
    expected: "O(1) por operação",
    tests: (rnd) => {
      const cap = 20000;
      const ops = ["LFUCache"], args = [[cap]];
      for (let i = 0; i < 100000; i++) {
        const k = rnd.int(0, 3 * cap);
        if (rnd() < 0.4) { ops.push("get"); args.push([k]); }
        else { ops.push("put"); args.push([k, rnd.int(0, 100000)]); }
      }
      return [{ label: "capacidade 20.000, 100.000 operações", ops, args }];
    },
    // Guarda frequência e último uso; para despejar, varre todas as chaves: O(capacidade) por despejo.
    naive: `class LFUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.items = new Map(); // key -> { val, freq, used }
    this.clock = 0;
  }

  get(key) {
    const it = this.items.get(key);
    if (!it) return -1;
    it.freq++;
    it.used = this.clock++;
    return it.val;
  }

  put(key, value) {
    if (this.cap <= 0) return;
    const it = this.items.get(key);
    if (it) {
      it.val = value;
      it.freq++;
      it.used = this.clock++;
      return;
    }
    if (this.items.size >= this.cap) {
      let victim = null, best = null;
      for (const [k, v] of this.items)
        if (!best || v.freq < best.freq || (v.freq === best.freq && v.used < best.used)) { best = v; victim = k; }
      this.items.delete(victim);
    }
    this.items.set(key, { val: value, freq: 1, used: this.clock++ });
  }
}`,
  },
});
