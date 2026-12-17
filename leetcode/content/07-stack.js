window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "stack",
  order: 7,
  title: "Stack & Monotonic Stack",
  level: "Intermediário",
  icon: "🥞",
  summary: "Pilha (LIFO) para casar pares e lidar com aninhamento; pilha monotônica para achar o \"próximo maior/menor\" de cada elemento em O(n) total.",
  signals: [
    "Pares que abrem e fecham: parênteses, tags, chamadas aninhadas",
    "\"O mais recente ainda não resolvido\" decide o próximo passo",
    "Avaliar expressões (notação polonesa, calculadoras)",
    "\"Próximo maior\", \"próximo menor\", \"quantos dias até…\"",
    "Para cada barra/elemento, até onde ele se estende para os lados",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/07-stack.mp4",
      html: `
        <p>Uma <b>pilha</b> é LIFO: o último a entrar é o primeiro a sair. Em JS, um array com <code>push</code>/<code>pop</code> e o topo em <code>stack[stack.length - 1]</code> — tudo O(1).</p>
        <p>Use pilha quando o problema tem estrutura de <b>aninhamento</b>: o elemento que precisa ser resolvido agora é sempre o <b>mais recente</b> que ainda está pendente.</p>
        <ul>
          <li><b>Pilha clássica</b>: casar <code>(</code> com <code>)</code>, desfazer operações, avaliar expressões.</li>
          <li><b>Pilha monotônica</b>: a pilha guarda elementos "esperando resposta" em ordem crescente ou decrescente. Quem chega pode <b>resolver</b> vários pendentes de uma vez.</li>
        </ul>`,
    },
    {
      title: "Por que funciona? (pares e aninhamento)",
      html: `
        <p>Em <code>{ [ ( ) ] }</code>, o <code>)</code> precisa fechar o abridor <b>mais recente</b> ainda aberto. É exatamente o topo da pilha.</p>
        <p>Regra: abridor → <code>push</code>. Fechador → o topo tem que ser o abridor correspondente; se for, <code>pop</code>. No fim, a pilha tem que estar <b>vazia</b> (nada ficou aberto).</p>`,
    },
    { title: "Veja funcionando: parênteses", demo: "parens" },
    {
      title: "Template: pilha de pares",
      code: `function balanceado(s) {
  const par = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const c of s) {
    if (c in par) {                        // fechador
      if (stack.pop() !== par[c]) return false;
    } else {
      stack.push(c);                       // abridor
    }
  }
  return stack.length === 0;
}`,
      html: `<p>O mesmo esqueleto serve para avaliar expressões: números entram na pilha; um operador consome os dois do topo e empilha o resultado.</p>`,
    },
    {
      title: "Pilha monotônica: o \"próximo maior\"",
      html: `
        <p>Para cada elemento, queremos o <b>próximo elemento maior</b> à direita. Força bruta: O(n²).</p>
        <p>Mantenha uma pilha de <b>índices ainda sem resposta</b>. Os valores nela ficam em ordem <b>decrescente</b> do fundo para o topo (se houvesse um menor abaixo de um maior, o maior já teria resolvido o menor).</p>
        <p>Quando chega <code>a[i]</code>: <b>enquanto</b> o topo for menor que <code>a[i]</code>, <code>a[i]</code> é a resposta dele → <code>pop</code>. Depois, <code>push(i)</code>.</p>
        <p>Cada índice entra e sai da pilha <b>no máximo uma vez</b> → O(n) total, mesmo com o <code>while</code> dentro do <code>for</code>.</p>`,
    },
    { title: "Veja funcionando: pilha monotônica", demo: "monotonic" },
    {
      title: "Template: pilha monotônica",
      html: `<p>Troque <code>&lt;</code> por <code>&gt;</code> para "próximo menor". Percorra da direita para a esquerda se quiser o "anterior".</p>`,
      code: `function proximoMaior(nums) {
  const res = new Array(nums.length).fill(-1);
  const stack = []; // índices esperando resposta (valores decrescentes)
  for (let i = 0; i < nums.length; i++) {
    while (stack.length && nums[stack[stack.length - 1]] < nums[i]) {
      const j = stack.pop();
      res[j] = nums[i];          // ou i - j para "distância"
    }
    stack.push(i);
  }
  return res;                    // quem sobrou na pilha não tem maior
}`,
    },
    {
      title: "Armadilhas comuns",
      html: `
        <ul>
          <li><code>pop()</code> em pilha vazia retorna <code>undefined</code> em JS (não dá erro) — isso pode esconder bugs. Verifique <code>stack.length</code>.</li>
          <li>Esquecer de checar se a pilha ficou <b>vazia no fim</b> (ex.: <code>"(("</code>).</li>
          <li>Guardar <b>valores</b> quando precisa de <b>índices</b> (distâncias, larguras). Na dúvida, guarde índices.</li>
          <li><code>&lt;</code> vs <code>&lt;=</code> no while muda como empates são tratados — pense em elementos iguais.</li>
          <li>Ordem dos operandos em expressões: o primeiro <code>pop()</code> é o operando da <b>direita</b>.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) tempo (cada elemento entra/sai uma vez), O(n) espaço.</p>`,
    },
  ],
  demos: [
    {
      id: "parens",
      title: "Validando \"{[()]}(]\"",
      frames: function () {
        const s = "{[()]}(]".split("");
        const pair = { ")": "(", "]": "[", "}": "{" };
        const F = [];
        const stack = [];
        F.push({ kind: "array", array: s.slice(), aux: [{ label: "Pilha (topo à direita)", items: [] }], note: "Abridores entram na pilha; cada fechador precisa casar com o TOPO." });
        for (let i = 0; i < s.length; i++) {
          const c = s[i];
          if (c in pair) {
            const top = stack[stack.length - 1];
            if (top !== pair[c]) {
              F.push({ kind: "array", array: s.slice(), pointers: { i }, highlight: [i], done: [...Array(i).keys()], aux: [{ label: "Pilha (topo à direita)", items: stack.slice() }], note: `'${c}' precisa de '${pair[c]}' no topo, mas o topo é '${top}'. <b>Inválido!</b> ✖` });
              return F;
            }
            stack.pop();
            F.push({ kind: "array", array: s.slice(), pointers: { i }, highlight: [i], done: [...Array(i).keys()], aux: [{ label: "Pilha (topo à direita)", items: stack.slice() }], note: `'${c}' fecha o '${pair[c]}' do topo → pop.` });
          } else {
            stack.push(c);
            F.push({ kind: "array", array: s.slice(), pointers: { i }, highlight: [i], done: [...Array(i).keys()], aux: [{ label: "Pilha (topo à direita)", items: stack.slice() }], note: `'${c}' é abridor → push.` });
          }
        }
        F.push({ kind: "text", note: stack.length ? "Sobrou algo aberto na pilha → inválido." : "Pilha vazia no fim → válido." });
        return F;
      },
    },
    {
      id: "monotonic",
      title: "Daily Temperatures: dias até esquentar",
      frames: function () {
        const t = [73, 74, 75, 71, 69, 72, 76, 73];
        const res = new Array(t.length).fill(0);
        const stack = [];
        const F = [];
        const chips = () => stack.map((j) => `${t[j]} (idx ${j})`);
        const answered = () => res.map((v, j) => (v > 0 ? j : -1)).filter((j) => j >= 0);
        F.push({ kind: "array", array: t.slice(), aux: [{ label: "Pilha (esperando)", items: [] }, { label: "Resposta", items: res.slice() }], note: "A pilha guarda dias que ainda esperam um dia mais quente. Temperaturas decrescem do fundo ao topo." });
        for (let i = 0; i < t.length; i++) {
          while (stack.length && t[stack[stack.length - 1]] < t[i]) {
            const j = stack.pop();
            res[j] = i - j;
            F.push({ kind: "array", array: t.slice(), pointers: { i, topo: j }, highlight: [i, j], done: answered(), aux: [{ label: "Pilha (esperando)", items: chips() }, { label: "Resposta", items: res.slice() }], note: `${t[i]} > ${t[j]}: o dia ${j} esperou ${i} − ${j} = <b>${i - j}</b> dia(s). Pop!` });
          }
          stack.push(i);
          F.push({ kind: "array", array: t.slice(), pointers: { i }, highlight: [i], done: answered(), aux: [{ label: "Pilha (esperando)", items: chips() }, { label: "Resposta", items: res.slice() }], note: `Empilha o dia ${i} (${t[i]}°) para esperar um dia mais quente.` });
        }
        F.push({ kind: "array", array: t.slice(), done: answered(), aux: [{ label: "Pilha (esperando)", items: chips() }, { label: "Resposta", items: res.slice() }], note: "Quem sobrou na pilha nunca viu um dia mais quente → fica 0. Cada dia entrou e saiu uma vez: O(n)." });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "valid-parentheses",
      title: "Parênteses Válidos",
      difficulty: "Fácil",
      leetcode: 20,
      fn: "isValid",
      params: ["s"],
      description: `<p>Dada uma string <code>s</code> contendo apenas <code>'('</code>, <code>')'</code>, <code>'{'</code>, <code>'}'</code>, <code>'['</code> e <code>']'</code>, determine se ela é válida:</p>
<ul>
  <li>Todo abridor é fechado pelo <b>mesmo tipo</b>;</li>
  <li>Os abridores são fechados na <b>ordem correta</b>;</li>
  <li>Todo fechador tem um abridor correspondente.</li>
</ul>`,
      examples: [
        { input: 's = "()[]{}"', output: "true" },
        { input: 's = "([)]"', output: "false", explanation: "O ')' tenta fechar o '[' mais recente." },
      ],
      starter: `function isValid(s) {
  // Dica: o fechador precisa casar com o abridor MAIS RECENTE.
}`,
      tests: [
        { args: ["()"], expected: true },
        { args: ["()[]{}"], expected: true },
        { args: ["(]"], expected: false },
        { args: ["([])"], expected: true },
        { args: ["([)]"], expected: false },
        { args: ["(("], expected: false },
        { args: ["]"], expected: false },
      ],
      hints: [
        "\"Mais recente ainda aberto\" = topo de uma pilha.",
        "Abridor → push. Fechador → o topo precisa ser o abridor do mesmo tipo; se não for (ou a pilha estiver vazia), é inválido.",
        "Use um mapa { ')': '(', ']': '[', '}': '{' } e, no fim, retorne stack.length === 0.",
      ],
      solution: `function isValid(s) {
  const pair = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const c of s) {
    if (c in pair) {
      if (stack.pop() !== pair[c]) return false;
    } else {
      stack.push(c);
    }
  }
  return stack.length === 0;
}`,
      explanation: `<p>O template de <b>pilha de pares</b>. Note que <code>stack.pop()</code> numa pilha vazia retorna <code>undefined</code>, que nunca é igual a um abridor — então o caso <code>"]"</code> é tratado sem <code>if</code> extra. A checagem final pega abridores que sobraram.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "next-greater-element-i",
      title: "Próximo Elemento Maior I",
      difficulty: "Fácil",
      leetcode: 496,
      fn: "nextGreaterElement",
      params: ["nums1", "nums2"],
      description: `<p>O <b>próximo elemento maior</b> de <code>x</code> num array é o primeiro elemento <b>à direita</b> de <code>x</code> que é maior que ele.</p>
<p>Você recebe dois arrays de valores distintos, <code>nums1</code> e <code>nums2</code>, onde <code>nums1</code> é subconjunto de <code>nums2</code>. Para cada <code>nums1[i]</code>, encontre-o em <code>nums2</code> e retorne o seu próximo elemento maior <b>em nums2</b> (ou <code>-1</code> se não houver).</p>`,
      examples: [
        { input: "nums1 = [4,1,2], nums2 = [1,3,4,2]", output: "[-1,3,-1]", explanation: "4 não tem maior à direita; o próximo maior de 1 é 3; 2 está no fim." },
      ],
      starter: `function nextGreaterElement(nums1, nums2) {
  
}`,
      tests: [
        { args: [[4, 1, 2], [1, 3, 4, 2]], expected: [-1, 3, -1] },
        { args: [[2, 4], [1, 2, 3, 4]], expected: [3, -1] },
        { args: [[1], [1]], expected: [-1] },
        { args: [[1, 3, 5, 2, 4], [6, 5, 4, 3, 2, 1, 7]], expected: [7, 7, 7, 7, 7] },
        { args: [[3, 1], [1, 3, 2, 5]], expected: [5, 3] },
      ],
      hints: [
        "Calcule o próximo maior de TODOS os elementos de nums2 de uma vez, com uma pilha monotônica.",
        "Pilha de valores esperando resposta. Ao ler x: enquanto o topo < x, o próximo maior do topo é x → guarde num Map (topo → x) e pop. Depois push(x).",
        "Por fim, monte a resposta com nums1.map(v => map.has(v) ? map.get(v) : -1).",
      ],
      solution: `function nextGreaterElement(nums1, nums2) {
  const next = new Map();
  const stack = [];
  for (const x of nums2) {
    while (stack.length && stack[stack.length - 1] < x) {
      next.set(stack.pop(), x);
    }
    stack.push(x);
  }
  return nums1.map((v) => (next.has(v) ? next.get(v) : -1));
}`,
      explanation: `<p>O template de <b>pilha monotônica</b> resolve "próximo maior" para todos os elementos de <code>nums2</code> em O(n). Como os valores são distintos, podemos guardar a resposta num <b>Map valor → próximo maior</b> e responder cada consulta de <code>nums1</code> em O(1).</p>`,
      complexity: "Tempo O(n + m) · Espaço O(n)",
    },
    {
      id: "min-stack",
      title: "Pilha com Mínimo",
      difficulty: "Médio",
      leetcode: 155,
      type: "design",
      className: "MinStack",
      description: `<p>Projete uma pilha que suporte, todas em <b>O(1)</b>:</p>
<ul>
  <li><code>push(val)</code> — empilha <code>val</code>;</li>
  <li><code>pop()</code> — remove o topo;</li>
  <li><code>top()</code> — retorna o topo;</li>
  <li><code>getMin()</code> — retorna o <b>menor</b> elemento da pilha.</li>
</ul>
<p><code>pop</code>, <code>top</code> e <code>getMin</code> só serão chamados com a pilha não vazia.</p>`,
      examples: [
        {
          input: "MinStack()\npush(-2)\npush(0)\npush(-3)\ngetMin()\npop()\ntop()\ngetMin()",
          output: "[null,null,null,null,-3,null,0,-2]",
        },
      ],
      starter: `class MinStack {
  constructor() {
    
  }

  push(val) {
    
  }

  pop() {
    
  }

  top() {
    
  }

  getMin() {
    
  }
}`,
      tests: [
        {
          ops: ["MinStack", "push", "push", "push", "getMin", "pop", "top", "getMin"],
          args: [[], [-2], [0], [-3], [], [], [], []],
          expected: [null, null, null, null, -3, null, 0, -2],
        },
        { ops: ["MinStack", "push", "push", "getMin", "pop", "getMin"], args: [[], [1], [1], [], [], []], expected: [null, null, null, 1, null, 1] },
        {
          ops: ["MinStack", "push", "getMin", "push", "getMin", "push", "getMin", "pop", "top", "pop", "getMin"],
          args: [[], [5], [], [3], [], [7], [], [], [], [], []],
          expected: [null, null, 5, null, 3, null, 3, null, 3, null, 5],
        },
        { ops: ["MinStack", "push", "top", "getMin"], args: [[], [42], [], []], expected: [null, null, 42, 42] },
        {
          ops: ["MinStack", "push", "push", "push", "getMin", "pop", "getMin", "pop", "getMin"],
          args: [[], [3], [2], [1], [], [], [], [], []],
          expected: [null, null, null, null, 1, null, 2, null, 3],
        },
      ],
      hints: [
        "Recalcular o mínimo a cada getMin seria O(n). O que muda o mínimo? Só push e pop — e a pilha desfaz na ordem inversa.",
        "Guarde, junto com cada elemento, o mínimo da pilha NAQUELE momento. Quando der pop, o mínimo anterior \"volta\" sozinho.",
        "push(val): stack.push([val, Math.min(val, minAtual)]). getMin(): topo[1]. top(): topo[0].",
      ],
      solution: `class MinStack {
  constructor() {
    this.stack = []; // pares [valor, mínimo até aqui]
  }

  push(val) {
    const min = this.stack.length ? Math.min(val, this.getMin()) : val;
    this.stack.push([val, min]);
  }

  pop() {
    this.stack.pop();
  }

  top() {
    return this.stack[this.stack.length - 1][0];
  }

  getMin() {
    return this.stack[this.stack.length - 1][1];
  }
}`,
      explanation: `<p>A natureza LIFO da pilha é o que torna isto possível: cada nível da pilha é um "estado" que só é desfeito na ordem inversa. Guardando o mínimo <b>de cada estado</b> junto com o valor, o <code>pop</code> restaura automaticamente o mínimo anterior. Variação: uma segunda pilha só com os mínimos.</p>`,
      complexity: "Todas as operações O(1) · Espaço O(n)",
    },
    {
      id: "evaluate-reverse-polish-notation",
      title: "Avaliar Notação Polonesa Reversa",
      difficulty: "Médio",
      leetcode: 150,
      fn: "evalRPN",
      params: ["tokens"],
      description: `<p>Avalie uma expressão em <b>notação polonesa reversa</b> (pós-fixa), dada como array de strings <code>tokens</code>. Os operadores são <code>+</code>, <code>-</code>, <code>*</code> e <code>/</code>; cada operando é um inteiro.</p>
<p>A divisão entre inteiros <b>trunca em direção ao zero</b> (ex.: <code>-7 / 2 = -3</code>). A expressão é sempre válida e não há divisão por zero.</p>`,
      examples: [
        { input: 'tokens = ["2","1","+","3","*"]', output: "9", explanation: "((2 + 1) * 3) = 9" },
        { input: 'tokens = ["4","13","5","/","+"]', output: "6", explanation: "(4 + (13 / 5)) = 4 + 2 = 6" },
      ],
      starter: `function evalRPN(tokens) {
  
}`,
      tests: [
        { args: [["2", "1", "+", "3", "*"]], expected: 9 },
        { args: [["4", "13", "5", "/", "+"]], expected: 6 },
        { args: [["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"]], expected: 22 },
        { args: [["3", "-4", "/"]], expected: 0 },
        { args: [["7"]], expected: 7 },
        { args: [["7", "-2", "/"]], expected: -3 },
        { args: [["5", "8", "-"]], expected: -3 },
      ],
      hints: [
        "Na notação pós-fixa, um operador sempre age sobre os DOIS resultados mais recentes → pilha.",
        "Número → push. Operador → b = pop(), a = pop() (nessa ordem!), push(a op b).",
        "Para a divisão truncada em direção ao zero, use Math.trunc(a / b) (Math.floor erraria para negativos).",
      ],
      solution: `function evalRPN(tokens) {
  const ops = {
    "+": (a, b) => a + b,
    "-": (a, b) => a - b,
    "*": (a, b) => a * b,
    "/": (a, b) => Math.trunc(a / b),
  };
  const stack = [];
  for (const tok of tokens) {
    if (tok in ops) {
      const b = stack.pop();
      const a = stack.pop();
      stack.push(ops[tok](a, b));
    } else {
      stack.push(Number(tok));
    }
  }
  return stack[0];
}`,
      explanation: `<p>A pilha guarda os <b>resultados parciais pendentes</b>. Cada operador consome os dois mais recentes e empilha o resultado — o "aninhamento" da expressão é resolvido de dentro para fora naturalmente. Cuidados: a ordem dos operandos (o primeiro <code>pop</code> é o da direita) e <code>Math.trunc</code> para a divisão.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "daily-temperatures",
      title: "Temperaturas Diárias",
      difficulty: "Médio",
      leetcode: 739,
      fn: "dailyTemperatures",
      params: ["temperatures"],
      description: `<p>Dado o array <code>temperatures</code> com as temperaturas de cada dia, retorne <code>answer</code> onde <code>answer[i]</code> é <b>quantos dias</b> você precisa esperar depois do dia <code>i</code> para ter uma temperatura <b>mais quente</b>. Se nunca acontecer, <code>answer[i] = 0</code>.</p>`,
      examples: [{ input: "temperatures = [73,74,75,71,69,72,76,73]", output: "[1,1,4,2,1,1,0,0]" }],
      starter: `function dailyTemperatures(temperatures) {
  
}`,
      tests: [
        { args: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
        { args: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
        { args: [[30, 60, 90]], expected: [1, 1, 0] },
        { args: [[50]], expected: [0] },
        { args: [[90, 80, 70]], expected: [0, 0, 0] },
        { args: [[70, 70, 71]], expected: [2, 1, 0] },
      ],
      hints: [
        "É o \"próximo maior\" — mas a resposta é a DISTÂNCIA até ele. Então guarde ÍNDICES na pilha.",
        "A pilha guarda dias ainda sem resposta, com temperaturas decrescentes. Um dia mais quente resolve todos os do topo que forem mais frios.",
        "while (stack.length && t[topo] < t[i]) { j = stack.pop(); ans[j] = i - j; } depois stack.push(i).",
      ],
      solution: `function dailyTemperatures(temperatures) {
  const ans = new Array(temperatures.length).fill(0);
  const stack = []; // índices esperando um dia mais quente
  for (let i = 0; i < temperatures.length; i++) {
    while (stack.length && temperatures[stack[stack.length - 1]] < temperatures[i]) {
      const j = stack.pop();
      ans[j] = i - j;
    }
    stack.push(i);
  }
  return ans;
}`,
      explanation: `<p><b>Pilha monotônica decrescente</b> de índices. Cada dia entra uma vez e sai uma vez (quando aparece o primeiro dia mais quente), então o <code>while</code> interno soma O(n) no total. Usar <code>&lt;</code> (e não <code>&lt;=</code>) garante que temperaturas iguais não contam como "mais quente".</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
    {
      id: "largest-rectangle-in-histogram",
      title: "Maior Retângulo no Histograma",
      difficulty: "Difícil",
      leetcode: 84,
      fn: "largestRectangleArea",
      params: ["heights"],
      description: `<p>Dado o array <code>heights</code> com as alturas das barras de um histograma (cada barra tem largura 1), retorne a <b>área do maior retângulo</b> que cabe dentro do histograma.</p>`,
      examples: [
        { input: "heights = [2,1,5,6,2,3]", output: "10", explanation: "Barras 5 e 6: altura 5 × largura 2 = 10." },
        { input: "heights = [2,4]", output: "4" },
      ],
      starter: `function largestRectangleArea(heights) {
  
}`,
      tests: [
        { args: [[2, 1, 5, 6, 2, 3]], expected: 10 },
        { args: [[2, 4]], expected: 4 },
        { args: [[1]], expected: 1 },
        { args: [[2, 2, 2]], expected: 6 },
        { args: [[6, 2, 5, 4, 5, 1, 6]], expected: 12 },
        { args: [[1, 2, 3, 4, 5]], expected: 9 },
        { args: [[0]], expected: 0 },
      ],
      hints: [
        "Para cada barra i, o maior retângulo com altura heights[i] vai do PRIMEIRO MENOR à esquerda até o PRIMEIRO MENOR à direita. Isso é \"próximo menor\" → pilha monotônica CRESCENTE.",
        "Mantenha índices com alturas crescentes. Quando chega uma barra menor, ela é o \"próximo menor à direita\" do topo; e o novo topo (após o pop) é o \"menor à esquerda\".",
        "Ao dar pop em j: altura = h[j]; largura = i - (topo após pop) - 1, ou i se a pilha esvaziou. Adicione uma barra 0 no fim para esvaziar a pilha.",
      ],
      solution: `function largestRectangleArea(heights) {
  const stack = []; // índices com alturas crescentes
  let best = 0;
  for (let i = 0; i <= heights.length; i++) {
    const h = i === heights.length ? 0 : heights[i]; // sentinela no fim
    while (stack.length && heights[stack[stack.length - 1]] > h) {
      const height = heights[stack.pop()];
      const left = stack.length ? stack[stack.length - 1] : -1;
      best = Math.max(best, height * (i - left - 1));
    }
    stack.push(i);
  }
  return best;
}`,
      explanation: `<p><b>Pilha monotônica crescente</b>: quando uma barra é retirada, sabemos ao mesmo tempo seu limite direito (a barra atual, primeira menor) e seu limite esquerdo (o novo topo, primeiro menor à esquerda). Logo, cada barra calcula seu maior retângulo uma única vez. A sentinela de altura 0 no fim força o processamento das barras que sobraram.</p>`,
      complexity: "Tempo O(n) · Espaço O(n)",
    },
  ],
});
