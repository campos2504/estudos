window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "linked-list",
  order: 10,
  title: "Linked List: Fast & Slow + Reversão",
  level: "Intermediário",
  icon: "🔗",
  summary: "Manipular listas ligadas só com ponteiros: nó dummy para simplificar bordas, reversão in-place com prev/curr/next, ponteiros rápido/lento para achar o meio e gap de n nós para achar o n-ésimo do fim.",
  signals: [
    "A entrada é uma lista ligada (ListNode)",
    "Achar o MEIO da lista, ou detectar ciclo",
    "\"n-ésimo nó a partir do FIM\" em uma única passada",
    "Inverter a lista (toda ou em partes) com O(1) de memória",
    "Juntar/intercalar listas, ou a cabeça da lista pode mudar (use dummy)",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/10-linked-list.mp4",
      html: `
        <p>Uma lista ligada não tem índices: para chegar no 5º nó você precisa andar 5 vezes <code>.next</code>. Quase todo problema de lista ligada se resolve combinando <b>quatro truques</b>:</p>
        <ul>
          <li><b>Nó dummy</b>: um nó falso antes da cabeça. Assim, remover/inserir no início vira um caso normal.</li>
          <li><b>Reversão in-place</b>: três ponteiros <code>prev</code>, <code>curr</code>, <code>next</code> invertem as setas uma a uma.</li>
          <li><b>Rápido &amp; lento</b>: <code>slow</code> anda 1, <code>fast</code> anda 2. Quando <code>fast</code> chega ao fim, <code>slow</code> está no <b>meio</b>.</li>
          <li><b>Gap de n nós</b>: adiante <code>fast</code> n passos e depois ande os dois juntos. Quando <code>fast</code> acaba, <code>slow</code> está n nós antes do fim.</li>
        </ul>`,
    },
    {
      title: "Por que funciona?",
      html: `
        <p><b>Reversão:</b> antes de mudar <code>curr.next</code> guardamos o resto da lista em <code>next</code> (senão perdemos ele para sempre!). Então apontamos <code>curr.next = prev</code> e andamos os dois ponteiros. Ao final, <code>prev</code> é a nova cabeça.</p>
        <p><b>Rápido &amp; lento:</b> como <code>fast</code> percorre o dobro da distância, quando ele percorreu n nós, <code>slow</code> percorreu n/2. Sem precisar contar o tamanho antes.</p>
        <p><b>Gap:</b> a distância entre os dois ponteiros fica <b>fixa</b> em n. Quando o da frente cai no fim, o de trás está exatamente n atrás.</p>
        <p>A regra de ouro: <i>desenhe as setas no papel e decida a ORDEM das atribuições antes de escrever o código.</i></p>`,
    },
    { title: "Veja funcionando: reversão in-place", demo: "reverse" },
    {
      title: "Template: reversão e dummy",
      html: `<p>Decore a reversão: ela aparece sozinha ou como peça de problemas maiores (palíndromo, reorder, k-group).</p>`,
      code: `function reverse(head) {
  let prev = null, curr = head;
  while (curr) {
    const next = curr.next; // 1. guarda o resto
    curr.next = prev;       // 2. inverte a seta
    prev = curr;            // 3. avança prev
    curr = next;            // 4. avança curr
  }
  return prev;              // nova cabeça
}

function comDummy(head) {
  const dummy = new ListNode(0, head);
  let tail = dummy;
  // ... vá pendurando nós em tail.next ...
  return dummy.next;        // cabeça real (mesmo que tenha mudado)
}`,
    },
    { title: "Veja funcionando: rápido & lento", demo: "fastslow" },
    {
      title: "Template: rápido & lento e gap",
      html: `<p>A condição <code>fast &amp;&amp; fast.next</code> evita acessar <code>.next</code> de <code>null</code>. Com número par de nós, <code>slow</code> termina no <b>segundo</b> meio.</p>`,
      code: `function meio(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}

function nEsimoDoFim(head, n) {
  const dummy = new ListNode(0, head);
  let fast = dummy, slow = dummy;
  for (let i = 0; i < n; i++) fast = fast.next; // abre o gap
  while (fast.next) { fast = fast.next; slow = slow.next; }
  return slow; // slow.next é o n-ésimo do fim
}`,
    },
    {
      title: "Armadilhas comuns + complexidade",
      html: `
        <ul>
          <li>Mudar <code>curr.next</code> <b>antes</b> de guardar o próximo → a lista se perde.</li>
          <li>Acessar <code>fast.next.next</code> sem checar <code>fast.next</code> → erro de <code>null</code>.</li>
          <li>Esquecer o caso em que a <b>cabeça</b> é removida/alterada → use dummy.</li>
          <li>Criar <b>ciclos</b> sem querer: ao reorganizar, lembre de terminar a lista com <code>.next = null</code>.</li>
          <li>Testar sempre: lista vazia, 1 nó, 2 nós.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) tempo, O(1) espaço (só ponteiros).</p>`,
    },
  ],
  demos: [
    {
      id: "reverse",
      title: "Invertendo 1 → 2 → 3 → 4 → 5",
      frames: function () {
        const vals = [1, 2, 3, 4, 5];
        const n = vals.length;
        // next[i] = índice para onde o nó i aponta (-1 = null)
        const nxt = vals.map((_, i) => (i + 1 < n ? i + 1 : -1));
        const F = [];
        const arrows = () => vals.map((v, i) => `${v}→${nxt[i] === -1 ? "null" : vals[nxt[i]]}`);
        let prev = -1;
        let curr = 0;
        F.push({ kind: "array", array: vals, pointers: { curr }, aux: [{ label: "Setas", items: arrows() }], vars: { prev: "null" }, note: "prev começa em null (fora da lista) e curr na cabeça. Os chips mostram para onde cada nó aponta." });
        while (curr !== -1) {
          const next = nxt[curr];
          const ptrs = { curr };
          if (prev !== -1) ptrs.prev = prev;
          if (next !== -1) ptrs.next = next;
          F.push({ kind: "array", array: vals, pointers: ptrs, highlight: [curr], done: [...Array(curr).keys()], aux: [{ label: "Setas", items: arrows() }], vars: { prev: prev === -1 ? "null" : vals[prev], next: next === -1 ? "null" : vals[next] }, note: `1. Guarda next = ${next === -1 ? "null" : vals[next]} para não perder o resto da lista.` });
          nxt[curr] = prev;
          F.push({ kind: "array", array: vals, pointers: ptrs, highlight: [curr], done: [...Array(curr + 1).keys()], aux: [{ label: "Setas", items: arrows() }], vars: { prev: prev === -1 ? "null" : vals[prev], next: next === -1 ? "null" : vals[next] }, note: `2. Inverte a seta: ${vals[curr]}.next = ${prev === -1 ? "null" : vals[prev]}. 3–4. Avança prev = curr e curr = next.` });
          prev = curr;
          curr = next;
        }
        F.push({ kind: "array", array: vals, pointers: { prev }, done: [...Array(n).keys()], aux: [{ label: "Setas", items: arrows() }], vars: { curr: "null" }, note: `curr virou null: acabou. prev (${vals[prev]}) é a nova cabeça: 5 → 4 → 3 → 2 → 1.` });
        return F;
      },
    },
    {
      id: "fastslow",
      title: "Achando o meio de 1 → 2 → 3 → 4 → 5 → 6 → 7",
      frames: function () {
        const vals = [1, 2, 3, 4, 5, 6, 7];
        const n = vals.length;
        const F = [];
        let slow = 0;
        let fast = 0;
        F.push({ kind: "array", array: vals, pointers: { slow, fast }, note: "Os dois começam na cabeça. slow anda 1 nó por vez, fast anda 2." });
        while (fast !== -1 && fast + 1 < n) {
          slow = slow + 1;
          fast = fast + 2 < n ? fast + 2 : -1;
          const ptrs = { slow };
          if (fast !== -1) ptrs.fast = fast;
          F.push({ kind: "array", array: vals, pointers: ptrs, highlight: [slow], note: fast === -1 ? "fast caiu para fora (null)." : `slow → ${vals[slow]}, fast → ${vals[fast]}. fast já percorreu o dobro de slow.` });
        }
        F.push({ kind: "array", array: vals, pointers: { slow, fast }, done: [slow], note: `fast.next é null: fast chegou ao último nó. slow está no meio: ${vals[slow]} ✔` });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "reverse-linked-list",
      title: "Inverter Lista Ligada",
      difficulty: "Fácil",
      leetcode: 206,
      fn: "reverseList",
      params: ["head"],
      argTypes: ["list"],
      returnType: "list",
      description: `<p>Dada a cabeça <code>head</code> de uma lista ligada, inverta a lista e retorne a <b>nova cabeça</b>.</p>
<p>Tente fazer in-place, com O(1) de memória extra.</p>`,
      examples: [
        { input: "head = [1,2,3,4,5]", output: "[5,4,3,2,1]" },
        { input: "head = []", output: "[]" },
      ],
      starter: `// ListNode { val, next }
function reverseList(head) {
  // Dica: três ponteiros — prev, curr e next.
}`,
      tests: [
        { args: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1] },
        { args: [[1, 2]], expected: [2, 1] },
        { args: [[]], expected: [] },
        { args: [[7]], expected: [7] },
        { args: [[3, 3, 1]], expected: [1, 3, 3] },
      ],
      hints: [
        "Comece com prev = null e curr = head.",
        "Em cada passo: guarde curr.next, aponte curr.next para prev e avance os dois.",
        "No fim, prev é a nova cabeça.",
      ],
      solution: `function reverseList(head) {
  let prev = null, curr = head;
  while (curr) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}`,
      explanation: `<p>O template de reversão. A ordem das 4 atribuições é tudo: guardar o próximo <b>antes</b> de inverter a seta garante que nunca perdemos o resto da lista.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "middle-linked-list",
      title: "Meio da Lista Ligada",
      difficulty: "Fácil",
      leetcode: 876,
      fn: "middleNode",
      params: ["head"],
      argTypes: ["list"],
      returnType: "list",
      description: `<p>Dada a cabeça <code>head</code> de uma lista ligada, retorne o <b>nó do meio</b>. Se houver dois nós do meio, retorne o <b>segundo</b>.</p>
<p>(O resultado é mostrado como a lista a partir do nó retornado.)</p>`,
      examples: [
        { input: "head = [1,2,3,4,5]", output: "[3,4,5]", explanation: "O meio é o nó 3." },
        { input: "head = [1,2,3,4,5,6]", output: "[4,5,6]", explanation: "Os meios são 3 e 4; retornamos o segundo." },
      ],
      starter: `// ListNode { val, next }
function middleNode(head) {
  // Dica: um ponteiro anda 1, o outro anda 2.
}`,
      tests: [
        { args: [[1, 2, 3, 4, 5]], expected: [3, 4, 5] },
        { args: [[1, 2, 3, 4, 5, 6]], expected: [4, 5, 6] },
        { args: [[1]], expected: [1] },
        { args: [[1, 2]], expected: [2] },
        { args: [[]], expected: [] },
      ],
      hints: [
        "Você poderia contar os nós e depois andar n/2, mas dá para fazer em uma passada.",
        "slow = slow.next; fast = fast.next.next — enquanto fast && fast.next.",
      ],
      solution: `function middleNode(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}`,
      explanation: `<p>Ponteiros <b>rápido &amp; lento</b>. Quando <code>fast</code> não consegue mais dar dois passos, <code>slow</code> percorreu metade da lista. Com tamanho par, essa condição de parada deixa <code>slow</code> no segundo meio.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "merge-two-sorted-lists",
      title: "Mesclar Duas Listas Ordenadas",
      difficulty: "Fácil",
      leetcode: 21,
      fn: "mergeTwoLists",
      params: ["list1", "list2"],
      argTypes: ["list", "list"],
      returnType: "list",
      description: `<p>Você recebe as cabeças de duas listas ligadas <b>ordenadas</b>, <code>list1</code> e <code>list2</code>.</p>
<p>Junte-as em uma única lista ordenada, <b>reaproveitando os nós</b> das duas, e retorne a cabeça da lista resultante.</p>`,
      examples: [
        { input: "list1 = [1,2,4], list2 = [1,3,4]", output: "[1,1,2,3,4,4]" },
        { input: "list1 = [], list2 = [0]", output: "[0]" },
      ],
      starter: `// ListNode { val, next }
function mergeTwoLists(list1, list2) {
  // Dica: um nó dummy evita tratar a cabeça como caso especial.
}`,
      tests: [
        { args: [[1, 2, 4], [1, 3, 4]], expected: [1, 1, 2, 3, 4, 4] },
        { args: [[], []], expected: [] },
        { args: [[], [0]], expected: [0] },
        { args: [[5], [1, 2, 3]], expected: [1, 2, 3, 5] },
        { args: [[1, 3, 5, 7], [2, 4]], expected: [1, 2, 3, 4, 5, 7] },
      ],
      hints: [
        "Crie dummy = new ListNode() e tail = dummy. Você vai pendurar nós em tail.next.",
        "Enquanto as duas listas têm nós, pendure o menor e avance aquela lista.",
        "Quando uma acabar, pendure o resto da outra de uma vez: tail.next = list1 || list2.",
      ],
      solution: `function mergeTwoLists(list1, list2) {
  const dummy = new ListNode();
  let tail = dummy;
  while (list1 && list2) {
    if (list1.val <= list2.val) {
      tail.next = list1;
      list1 = list1.next;
    } else {
      tail.next = list2;
      list2 = list2.next;
    }
    tail = tail.next;
  }
  tail.next = list1 || list2;
  return dummy.next;
}`,
      explanation: `<p>O <b>nó dummy</b> resolve a pergunta "quem é a cabeça?": ela é simplesmente <code>dummy.next</code>. Sem ele, precisaríamos de um <code>if</code> especial para o primeiro nó.</p>`,
      complexity: "Tempo O(m + n) · Espaço O(1)",
    },
    {
      id: "palindrome-linked-list",
      title: "Lista Ligada Palíndromo",
      difficulty: "Fácil",
      leetcode: 234,
      fn: "isPalindrome",
      params: ["head"],
      argTypes: ["list"],
      description: `<p>Dada a cabeça <code>head</code> de uma lista ligada, retorne <code>true</code> se ela for um <b>palíndromo</b> (lida igual nos dois sentidos).</p>
<p>Desafio: O(n) de tempo e <b>O(1)</b> de memória extra.</p>`,
      examples: [
        { input: "head = [1,2,2,1]", output: "true" },
        { input: "head = [1,2]", output: "false" },
      ],
      starter: `// ListNode { val, next }
function isPalindrome(head) {
  // Dica: ache o meio, inverta a segunda metade e compare.
}`,
      tests: [
        { args: [[1, 2, 2, 1]], expected: true },
        { args: [[1, 2]], expected: false },
        { args: [[1, 2, 3, 2, 1]], expected: true },
        { args: [[1]], expected: true },
        { args: [[]], expected: true },
        { args: [[1, 2, 3, 1]], expected: false },
      ],
      hints: [
        "Copiar para um array resolve, mas usa O(n). Para O(1), combine os dois truques do padrão.",
        "Use rápido & lento para achar o meio.",
        "Inverta a lista a partir do meio e compare nó a nó com o início.",
      ],
      solution: `function isPalindrome(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let prev = null;
  while (slow) {
    const next = slow.next;
    slow.next = prev;
    prev = slow;
    slow = next;
  }
  let a = head, b = prev;
  while (b) {
    if (a.val !== b.val) return false;
    a = a.next;
    b = b.next;
  }
  return true;
}`,
      explanation: `<p>Combinação de <b>rápido &amp; lento</b> (achar o meio) com <b>reversão</b> (segunda metade de trás para frente). Depois é só andar com dois ponteiros comparando — igual ao palíndromo de string, mas sem índices. Com tamanho ímpar, o nó do meio fica nas duas metades e é comparado com ele mesmo, o que não atrapalha.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "remove-nth-from-end",
      title: "Remover o N-ésimo Nó do Fim",
      difficulty: "Médio",
      leetcode: 19,
      fn: "removeNthFromEnd",
      params: ["head", "n"],
      argTypes: ["list"],
      returnType: "list",
      description: `<p>Dada a cabeça <code>head</code> de uma lista ligada, remova o <code>n</code>-ésimo nó <b>a partir do fim</b> e retorne a cabeça da lista.</p>
<p>É garantido que <code>1 ≤ n ≤ tamanho da lista</code>. Desafio: faça em <b>uma única passada</b>.</p>`,
      examples: [
        { input: "head = [1,2,3,4,5], n = 2", output: "[1,2,3,5]" },
        { input: "head = [1], n = 1", output: "[]" },
      ],
      starter: `// ListNode { val, next }
function removeNthFromEnd(head, n) {
  // Dica: dummy + dois ponteiros separados por n nós.
}`,
      tests: [
        { args: [[1, 2, 3, 4, 5], 2], expected: [1, 2, 3, 5] },
        { args: [[1], 1], expected: [] },
        { args: [[1, 2], 1], expected: [1] },
        { args: [[1, 2], 2], expected: [2] },
        { args: [[1, 2, 3, 4, 5], 5], expected: [2, 3, 4, 5] },
        { args: [[10, 20, 30], 1], expected: [10, 20] },
      ],
      hints: [
        "Para remover um nó você precisa parar no nó ANTERIOR a ele.",
        "Comece fast e slow num dummy antes da cabeça. Avance fast n vezes.",
        "Ande os dois até fast.next ser null. Agora slow.next é o nó a remover: slow.next = slow.next.next.",
      ],
      solution: `function removeNthFromEnd(head, n) {
  const dummy = new ListNode(0, head);
  let fast = dummy, slow = dummy;
  for (let i = 0; i < n; i++) fast = fast.next;
  while (fast.next) {
    fast = fast.next;
    slow = slow.next;
  }
  slow.next = slow.next.next;
  return dummy.next;
}`,
      explanation: `<p><b>Gap de n nós</b>: a distância fixa entre os ponteiros transforma "n-ésimo do fim" em "quando o da frente chegar ao fim". O <b>dummy</b> cuida do caso em que a própria cabeça é removida (n = tamanho).</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "reorder-list",
      title: "Reordenar Lista",
      difficulty: "Médio",
      leetcode: 143,
      fn: "reorderList",
      params: ["head"],
      argTypes: ["list"],
      returnArg: 0,
      description: `<p>Dada a lista <code>L0 → L1 → … → Ln-1 → Ln</code>, reorganize-a para:</p>
<p><code>L0 → Ln → L1 → Ln-1 → L2 → Ln-2 → …</code></p>
<p>Você não pode alterar os valores, apenas os ponteiros. Faça <b>in-place</b>; a função não precisa retornar nada.</p>`,
      examples: [
        { input: "head = [1,2,3,4]", output: "[1,4,2,3]" },
        { input: "head = [1,2,3,4,5]", output: "[1,5,2,4,3]" },
      ],
      starter: `// ListNode { val, next }
function reorderList(head) {
  // Dica: meio → inverter a 2ª metade → intercalar.
}`,
      tests: [
        { args: [[1, 2, 3, 4]], expected: [1, 4, 2, 3] },
        { args: [[1, 2, 3, 4, 5]], expected: [1, 5, 2, 4, 3] },
        { args: [[1]], expected: [1] },
        { args: [[1, 2]], expected: [1, 2] },
        { args: [[]], expected: [] },
        { args: [[1, 2, 3, 4, 5, 6]], expected: [1, 6, 2, 5, 3, 4] },
      ],
      hints: [
        "O resultado intercala a primeira metade com a segunda metade INVERTIDA.",
        "Ache o meio com rápido & lento e corte a lista ali (meio.next = null).",
        "Inverta a segunda metade e intercale: pegue um da primeira, um da segunda, e assim por diante.",
      ],
      solution: `function reorderList(head) {
  if (!head || !head.next) return;
  // 1. acha o fim da primeira metade
  let slow = head, fast = head;
  while (fast.next && fast.next.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  // 2. corta e inverte a segunda metade
  let second = slow.next;
  slow.next = null;
  let prev = null;
  while (second) {
    const next = second.next;
    second.next = prev;
    prev = second;
    second = next;
  }
  // 3. intercala
  let a = head, b = prev;
  while (b) {
    const an = a.next, bn = b.next;
    a.next = b;
    b.next = an;
    a = an;
    b = bn;
  }
}`,
      explanation: `<p>Três peças do padrão encaixadas: <b>rápido &amp; lento</b> para dividir, <b>reversão</b> para ter acesso ao fim "de trás para frente" e uma <b>intercalação</b> com ponteiros. Cortar a lista no meio (<code>slow.next = null</code>) é essencial para não criar ciclos.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "reverse-nodes-k-group",
      title: "Inverter Nós em Grupos de k",
      difficulty: "Difícil",
      leetcode: 25,
      fn: "reverseKGroup",
      params: ["head", "k"],
      argTypes: ["list"],
      returnType: "list",
      description: `<p>Dada a cabeça <code>head</code> de uma lista ligada, inverta os nós de <code>k</code> em <code>k</code> e retorne a lista modificada.</p>
<p>Se o número de nós não for múltiplo de <code>k</code>, os nós que sobrarem no fim ficam <b>como estão</b>. Altere apenas os ponteiros, não os valores.</p>`,
      examples: [
        { input: "head = [1,2,3,4,5], k = 2", output: "[2,1,4,3,5]" },
        { input: "head = [1,2,3,4,5], k = 3", output: "[3,2,1,4,5]" },
      ],
      starter: `// ListNode { val, next }
function reverseKGroup(head, k) {
  // Dica: dummy + para cada grupo: checar se tem k nós, inverter, religar.
}`,
      tests: [
        { args: [[1, 2, 3, 4, 5], 2], expected: [2, 1, 4, 3, 5] },
        { args: [[1, 2, 3, 4, 5], 3], expected: [3, 2, 1, 4, 5] },
        { args: [[1, 2, 3, 4, 5], 1], expected: [1, 2, 3, 4, 5] },
        { args: [[1, 2, 3, 4], 4], expected: [4, 3, 2, 1] },
        { args: [[1, 2, 3, 4, 5, 6], 3], expected: [3, 2, 1, 6, 5, 4] },
        { args: [[1], 2], expected: [1] },
      ],
      hints: [
        "Use um dummy e um ponteiro groupPrev = nó logo antes do grupo atual.",
        "A partir de groupPrev, ande k nós para achar o fim do grupo (kth). Se não existir, pare.",
        "Inverta o grupo usando groupNext = kth.next como 'prev' inicial; depois religue groupPrev.next ao novo início e avance groupPrev para o antigo início (agora fim do grupo).",
      ],
      solution: `function reverseKGroup(head, k) {
  const dummy = new ListNode(0, head);
  let groupPrev = dummy;
  while (true) {
    let kth = groupPrev;
    for (let i = 0; i < k && kth; i++) kth = kth.next;
    if (!kth) break;
    const groupNext = kth.next;
    // inverte o grupo; o primeiro nó passa a apontar para groupNext
    let prev = groupNext, curr = groupPrev.next;
    while (curr !== groupNext) {
      const next = curr.next;
      curr.next = prev;
      prev = curr;
      curr = next;
    }
    const oldFirst = groupPrev.next;
    groupPrev.next = kth;    // kth virou o início do grupo
    groupPrev = oldFirst;    // o antigo primeiro virou o último
  }
  return dummy.next;
}`,
      explanation: `<p>É a <b>reversão</b> do template aplicada a um trecho. Dois detalhes deixam o código limpo: começar <code>prev</code> em <code>groupNext</code> (assim o grupo invertido já fica ligado ao resto) e o <b>dummy</b>, que torna o primeiro grupo igual aos outros. Contar k nós antes de inverter garante que o resto incompleto não seja mexido.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
  ],
});
