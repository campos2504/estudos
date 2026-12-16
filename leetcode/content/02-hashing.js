window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "hashing",
  order: 2,
  title: "Hash Map / Hash Set",
  level: "Iniciante",
  icon: "#️⃣",
  summary: "Guardar o que você já viu num Map/Set para responder \"isso existe?\" em O(1), contar frequências e agrupar por chave — trocando um loop interno O(n) por uma consulta instantânea.",
  signals: [
    "\"Já vi esse valor antes?\" / existe duplicata?",
    "Procurar um complemento (x + y = alvo) num array NÃO ordenado",
    "Contar quantas vezes cada elemento/caractere aparece",
    "Agrupar itens que compartilham alguma \"assinatura\" (anagramas, mesmo resto, etc.)",
    "A solução ingênua tem um loop interno só para PROCURAR algo",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/02-hashing.mp4",
      html: `
        <p>Muitas soluções ingênuas têm este formato: para cada elemento, <b>procure</b> outro elemento no array → dois loops → <b>O(n²)</b>.</p>
        <p>Um <b>Hash Set</b> (<code>Set</code>) ou <b>Hash Map</b> (<code>Map</code>) responde "esse valor está aqui?" em <b>O(1)</b> em média.
        Então trocamos o loop interno de busca por uma consulta na tabela → <b>O(n)</b> no total.</p>
        <p>O preço é <b>memória</b>: guardamos até <b>n</b> itens extras. É a troca clássica <i>espaço por tempo</i>.</p>
        <ul>
          <li><b>Set</b>: só preciso saber <i>se</i> já vi (<code>has</code>, <code>add</code>).</li>
          <li><b>Map</b>: preciso associar algo ao valor — um índice, uma contagem, uma lista (<code>get</code>, <code>set</code>).</li>
        </ul>`,
    },
    {
      title: "Por que funciona? (os 3 usos clássicos)",
      html: `
        <ol>
          <li><b>"Já vi isso antes?"</b> — percorra o array uma vez; antes de inserir o elemento, pergunte ao Set se ele já está lá. Detecta duplicatas e complementos.</li>
          <li><b>Contar frequências</b> — <code>map.set(x, (map.get(x) || 0) + 1)</code>. Dois conjuntos de dados são "iguais a menos da ordem" se as contagens batem.</li>
          <li><b>Agrupar por chave</b> — calcule uma <b>assinatura</b> que seja igual para itens "equivalentes" (ex.: a palavra com as letras ordenadas) e use-a como chave do Map.</li>
        </ol>
        <p>A pergunta-chave do padrão: <i>"o que eu preciso <b>lembrar</b> dos elementos que já passaram para decidir sobre o atual em O(1)?"</i></p>`,
    },
    { title: "Veja funcionando: Two Sum com Map", demo: "twosum-map" },
    {
      title: "Template: \"já vi o complemento?\"",
      html: `<p>Percorra uma vez. Para cada elemento, verifique se o que <b>falta</b> já está no Map; só depois guarde o elemento atual (assim ele não casa consigo mesmo).</p>`,
      code: `function complemento(nums, target) {
  const visto = new Map(); // valor -> índice
  for (let i = 0; i < nums.length; i++) {
    const falta = target - nums[i];
    if (visto.has(falta)) return [visto.get(falta), i];
    visto.set(nums[i], i);   // guarda DEPOIS de consultar
  }
  return [];
}`,
    },
    { title: "Veja funcionando: contando frequências", demo: "freq" },
    {
      title: "Templates: contar e agrupar",
      html: `<p><b>Contagem</b> resolve "mesmos elementos, ordem qualquer". <b>Agrupamento</b> usa uma chave canônica: tudo que gera a mesma chave cai no mesmo balde.</p>`,
      code: `// Contar frequências
function contar(arr) {
  const freq = new Map();
  for (const x of arr) freq.set(x, (freq.get(x) || 0) + 1);
  return freq;
}

// Agrupar por uma assinatura
function agrupar(itens, chaveDe) {
  const grupos = new Map();
  for (const item of itens) {
    const k = chaveDe(item);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(item);
  }
  return [...grupos.values()];
}`,
    },
    {
      title: "Armadilhas comuns",
      html: `
        <ul>
          <li>Inserir o elemento no Map <b>antes</b> de procurar o complemento → ele pode casar consigo mesmo (ex.: <code>3 + 3 = 6</code> com um único 3).</li>
          <li>Usar <b>arrays</b> ou objetos como chave de <code>Map</code>: a comparação é por <b>referência</b>! Converta para string (<code>arr.join(',')</code>) antes.</li>
          <li>Usar <code>{}</code> como mapa e esbarrar em chaves herdadas (<code>"constructor"</code>…). Prefira <code>Map</code>.</li>
          <li><code>if (map.get(x))</code> falha quando o valor guardado é <code>0</code> (ex.: índice 0). Use <code>map.has(x)</code>.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) tempo, O(n) espaço. (Ordenar como alternativa daria O(n log n) tempo e O(1) espaço — vale comentar na entrevista.)</p>`,
    },
  ],
  demos: [
    {
      id: "twosum-map",
      title: "Two Sum: procurando o complemento no Map",
      frames: function () {
        const a = [3, 8, 11, 5, 2];
        const target = 13;
        const F = [];
        const seen = new Map();
        const chips = () => [...seen.entries()].map(([v, i]) => `${v}→idx ${i}`);
        F.push({ kind: "array", array: a.slice(), aux: [{ label: "Map (valor→índice)", items: [] }], vars: { target }, note: "Vamos percorrer UMA vez. Para cada número, perguntamos ao Map: o complemento (target − número) já apareceu?" });
        for (let i = 0; i < a.length; i++) {
          const need = target - a[i];
          if (seen.has(need)) {
            const j = seen.get(need);
            F.push({ kind: "array", array: a.slice(), pointers: { i, j }, highlight: [j, i], aux: [{ label: "Map (valor→índice)", items: chips() }], vars: { target, falta: need }, note: `Precisamos de <b>${need}</b> e ele está no Map (índice ${j})! Resposta: [${j}, ${i}] ` });
            break;
          }
          F.push({ kind: "array", array: a.slice(), pointers: { i }, highlight: [i], aux: [{ label: "Map (valor→índice)", items: chips() }], vars: { target, falta: need }, note: `a[${i}] = ${a[i]}. Falta ${need}, que ainda NÃO está no Map. Guardamos ${a[i]}→${i} e seguimos.` });
          seen.set(a[i], i);
        }
        return F;
      },
    },
    {
      id: "freq",
      title: "Contando letras: \"anagram\" vs \"nagaram\"",
      frames: function () {
        const s = "anagram".split("");
        const t = "nagaram".split("");
        const F = [];
        const freq = new Map();
        const chips = () => [...freq.entries()].map(([c, n]) => `${c}: ${n}`);
        F.push({ kind: "array", array: s.slice(), aux: [{ label: "Contagem", items: [] }], note: "Passo 1: percorrer s somando +1 para cada letra." });
        for (let i = 0; i < s.length; i++) {
          freq.set(s[i], (freq.get(s[i]) || 0) + 1);
          F.push({ kind: "array", array: s.slice(), pointers: { i }, highlight: [i], done: [...Array(i).keys()], aux: [{ label: "Contagem", items: chips() }], note: `'${s[i]}' → contagem ${freq.get(s[i])}.` });
        }
        F.push({ kind: "array", array: t.slice(), aux: [{ label: "Contagem", items: chips() }], note: "Passo 2: percorrer t subtraindo 1. Se alguma contagem ficar negativa, não é anagrama." });
        for (let i = 0; i < t.length; i++) {
          freq.set(t[i], (freq.get(t[i]) || 0) - 1);
          const neg = freq.get(t[i]) < 0;
          F.push({ kind: "array", array: t.slice(), pointers: { i }, highlight: [i], done: [...Array(i).keys()], aux: [{ label: "Contagem", items: chips() }], note: neg ? `'${t[i]}' ficou negativo → t tem mais '${t[i]}' que s. Não é anagrama.` : `'${t[i]}' → contagem ${freq.get(t[i])}.` });
          if (neg) return F;
        }
        F.push({ kind: "array", array: t.slice(), done: [...Array(t.length).keys()], aux: [{ label: "Contagem", items: chips() }], note: "Todas as contagens voltaram a 0 → mesmas letras, mesmas quantidades. É anagrama! ✔" });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "contains-duplicate",
      title: "Contém Duplicata",
      difficulty: "Fácil",
      leetcode: 217,
      fn: "containsDuplicate",
      params: ["nums"],
      description: `<p>Dado um array de inteiros <code>nums</code>, retorne <code>true</code> se algum valor aparecer <b>pelo menos duas vezes</b>, e <code>false</code> se todos os elementos forem distintos.</p>`,
      examples: [
        { input: "nums = [1,2,3,1]", output: "true", explanation: "O 1 aparece nos índices 0 e 3." },
        { input: "nums = [1,2,3,4]", output: "false" },
      ],
      starter: `function containsDuplicate(nums) {
  // Dica: um Set lembra o que você já viu.
}`,
      tests: [
        { args: [[1, 2, 3, 1]], expected: true },
        { args: [[1, 2, 3, 4]], expected: false },
        { args: [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]], expected: true },
        { args: [[]], expected: false },
        { args: [[7]], expected: false },
        { args: [[-1, 0, -1]], expected: true },
      ],
      hints: [
        "A versão ingênua compara cada par (O(n²)). Qual estrutura responde \"já vi esse número?\" em O(1)?",
        "Percorra o array mantendo um Set com os valores vistos até agora.",
        "Para cada x: se seen.has(x) → return true; senão seen.add(x). No fim, return false.",
      ],
      solution: `function containsDuplicate(nums) {
  const seen = new Set();
  for (const x of nums) {
    if (seen.has(x)) return true;
    seen.add(x);
  }
  return false;
}`,
      explanation: `<p>O uso mais puro do padrão: <b>"já vi isso antes?"</b>. O Set guarda o passado e cada consulta custa O(1), então uma passada basta. (Atalho válido: <code>new Set(nums).size !== nums.length</code>, mas a versão com loop para cedo na primeira duplicata.)</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "two-sum",
      title: "Two Sum",
      difficulty: "Fácil",
      leetcode: 1,
      fn: "twoSum",
      params: ["nums", "target"],
      description: `<p>Dado um array de inteiros <code>nums</code> (<b>não ordenado</b>) e um inteiro <code>target</code>, retorne os <b>índices</b> dos dois números cuja soma é <code>target</code>.</p>
<p>Existe exatamente uma solução e você não pode usar o mesmo elemento duas vezes. Retorne <code>[i, j]</code> com <code>i &lt; j</code>.</p>`,
      examples: [
        { input: "nums = [2,7,11,15], target = 9", output: "[0,1]", explanation: "nums[0] + nums[1] = 2 + 7 = 9." },
        { input: "nums = [3,2,4], target = 6", output: "[1,2]" },
      ],
      starter: `function twoSum(nums, target) {
  // Dica: para cada número, qual valor está "faltando"?
}`,
      tests: [
        { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
        { args: [[3, 2, 4], 6], expected: [1, 2] },
        { args: [[3, 3], 6], expected: [0, 1] },
        { args: [[-3, 4, 3, 90], 0], expected: [0, 2] },
        { args: [[1, 5, 8, 2], 10], expected: [2, 3] },
        { args: [[0, 4, 3, 0], 0], expected: [0, 3] },
      ],
      hints: [
        "O array não é ordenado, então Two Pointers não serve direto. Para cada nums[i], o par dele é exatamente target - nums[i].",
        "Guarde num Map valor → índice de tudo que já passou. Assim você descobre em O(1) se o complemento já apareceu.",
        "Consulte ANTES de inserir: if (map.has(target - nums[i])) return [map.get(target - nums[i]), i]; depois map.set(nums[i], i).",
      ],
      solution: `function twoSum(nums, target) {
  const seen = new Map(); // valor -> índice
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
      explanation: `<p>Em vez de procurar o par com um loop interno, perguntamos ao <b>Map</b> se o complemento já foi visto. Como o índice guardado é sempre de um elemento anterior, a resposta sai naturalmente com <code>i &lt; j</code>. Consultar antes de inserir evita usar o mesmo elemento duas vezes (caso <code>[3,3]</code>).</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "valid-anagram",
      title: "Anagrama Válido",
      difficulty: "Fácil",
      leetcode: 242,
      fn: "isAnagram",
      params: ["s", "t"],
      description: `<p>Dadas duas strings <code>s</code> e <code>t</code>, retorne <code>true</code> se <code>t</code> for um <b>anagrama</b> de <code>s</code> — ou seja, usa exatamente as mesmas letras, nas mesmas quantidades, em qualquer ordem.</p>`,
      examples: [
        { input: 's = "anagram", t = "nagaram"', output: "true" },
        { input: 's = "rat", t = "car"', output: "false" },
      ],
      starter: `function isAnagram(s, t) {
  // Dica: conte as letras.
}`,
      tests: [
        { args: ["anagram", "nagaram"], expected: true },
        { args: ["rat", "car"], expected: false },
        { args: ["a", "ab"], expected: false },
        { args: ["", ""], expected: true },
        { args: ["aacc", "ccac"], expected: false },
        { args: ["listen", "silent"], expected: true },
      ],
      hints: [
        "\"Mesmos elementos, ordem qualquer\" é sinal de contagem de frequências.",
        "Se os tamanhos forem diferentes, já é false. Senão, conte as letras de s num Map.",
        "Percorra t decrementando a contagem; se alguma ficar negativa (ou não existir), retorne false.",
      ],
      solution: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const freq = new Map();
  for (const c of s) freq.set(c, (freq.get(c) || 0) + 1);
  for (const c of t) {
    const n = (freq.get(c) || 0) - 1;
    if (n < 0) return false;
    freq.set(c, n);
  }
  return true;
}`,
      explanation: `<p>Uso de <b>contagem de frequências</b>: somamos as letras de <code>s</code> e subtraímos as de <code>t</code>. Como os tamanhos são iguais, se nada ficou negativo então tudo zerou. Alternativa: ordenar as duas strings e comparar (O(n log n)).</p>`,
      complexity: "Tempo O(n) · Espaço O(k), k = tamanho do alfabeto",
    },
    {
      id: "group-anagrams",
      title: "Agrupar Anagramas",
      difficulty: "Médio",
      leetcode: 49,
      fn: "groupAnagrams",
      params: ["strs"],
      compare: "unorderedNested",
      description: `<p>Dado um array de strings <code>strs</code>, agrupe os <b>anagramas</b> juntos. A ordem dos grupos e a ordem dentro de cada grupo não importam.</p>`,
      examples: [
        { input: 'strs = ["eat","tea","tan","ate","nat","bat"]', output: '[["bat"],["nat","tan"],["ate","eat","tea"]]' },
        { input: 'strs = [""]', output: '[[""]]' },
      ],
      starter: `function groupAnagrams(strs) {
  // Dica: que "assinatura" é igual para todos os anagramas de uma palavra?
}`,
      tests: [
        { args: [["eat", "tea", "tan", "ate", "nat", "bat"]], expected: [["bat"], ["nat", "tan"], ["ate", "eat", "tea"]] },
        { args: [[""]], expected: [[""]] },
        { args: [["a"]], expected: [["a"]] },
        { args: [["abc", "bca", "cab", "xyz"]], expected: [["abc", "bca", "cab"], ["xyz"]] },
        { args: [["ab", "ba", "ab"]], expected: [["ab", "ba", "ab"]] },
        { args: [["", "b", ""]], expected: [["", ""], ["b"]] },
      ],
      hints: [
        "Agrupar = Map de chave → lista. O desafio é escolher a chave.",
        "Dois anagramas viram a MESMA string quando você ordena suas letras: \"eat\" e \"tea\" → \"aet\".",
        "key = s.split('').sort().join(''); se o Map não tem key, crie []; dê push em s. Retorne [...map.values()].",
      ],
      solution: `function groupAnagrams(strs) {
  const groups = new Map();
  for (const s of strs) {
    const key = s.split("").sort().join("");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  return [...groups.values()];
}`,
      explanation: `<p>Template de <b>agrupar por chave</b>: a palavra com as letras ordenadas é uma assinatura canônica — todos os anagramas geram a mesma. Usamos uma <b>string</b> como chave (arrays seriam comparados por referência). Variação O(n·k): a chave pode ser a contagem das 26 letras, ex.: <code>"1#0#0#...#"</code>.</p>`,
      complexity: "Tempo O(n · k log k), k = tamanho da palavra · Espaço O(n · k)",
    },
    {
      id: "longest-consecutive-sequence",
      title: "Maior Sequência Consecutiva",
      difficulty: "Médio",
      leetcode: 128,
      fn: "longestConsecutive",
      params: ["nums"],
      description: `<p>Dado um array <b>não ordenado</b> de inteiros <code>nums</code>, retorne o tamanho da maior sequência de inteiros <b>consecutivos</b> (ex.: 1, 2, 3, 4) que pode ser formada com seus elementos.</p>
<p>Seu algoritmo deve rodar em <b>O(n)</b> — ou seja, sem ordenar.</p>`,
      examples: [
        { input: "nums = [100,4,200,1,3,2]", output: "4", explanation: "A sequência é [1, 2, 3, 4]." },
        { input: "nums = [0,3,7,2,5,8,4,6,0,1]", output: "9" },
      ],
      starter: `function longestConsecutive(nums) {
  // Dica: com um Set, "x+1 existe?" custa O(1).
}`,
      tests: [
        { args: [[100, 4, 200, 1, 3, 2]], expected: 4 },
        { args: [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]], expected: 9 },
        { args: [[]], expected: 0 },
        { args: [[1, 2, 0, 1]], expected: 3 },
        { args: [[5]], expected: 1 },
        { args: [[1, 3, 5]], expected: 1 },
        { args: [[9, 1, -3, 2, 4, 8, 3, -1, 6, -2, -4, 7]], expected: 4 },
      ],
      hints: [
        "Ordenar resolveria em O(n log n). Para O(n), coloque tudo num Set: assim \"o número x+1 existe?\" é O(1).",
        "Só comece a contar uma sequência a partir do seu INÍCIO: x é início se x-1 NÃO está no Set.",
        "Para cada início x, avance enquanto set.has(x + len) e atualize o melhor. Cada número é visitado no máximo duas vezes → O(n).",
      ],
      solution: `function longestConsecutive(nums) {
  const set = new Set(nums);
  let best = 0;
  for (const x of set) {
    if (set.has(x - 1)) continue; // x não é início de sequência
    let len = 1;
    while (set.has(x + len)) len++;
    best = Math.max(best, len);
  }
  return best;
}`,
      explanation: `<p>O Set transforma "procurar o próximo número" em O(1). O truque para não virar O(n²) é só expandir a partir de quem <b>não tem antecessor</b> (<code>x - 1</code> ausente): cada sequência é percorrida uma única vez. Iterar sobre o Set (e não sobre <code>nums</code>) também ignora duplicatas.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
  ],
});
