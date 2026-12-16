window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "two-pointers",
  order: 1,
  title: "Two Pointers",
  level: "Iniciante",
  icon: "👉👈",
  summary: "Dois índices percorrendo a estrutura (das pontas para o meio, ou no mesmo sentido) para evitar loops aninhados O(n²).",
  signals: [
    "Array ou string ORDENADO (ou que você pode ordenar)",
    "Procurar par / tripla com uma soma ou condição",
    "Comparar elementos das pontas (palíndromo, espelho)",
    "Modificar o array in-place (remover, mover, compactar)",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/01-two-pointers.mp4",
      html: `
        <p>A solução ingênua para "achar um par com soma X" testa <b>todos os pares</b>: dois <code>for</code> aninhados → <b>O(n²)</b>.</p>
        <p>Com <b>Two Pointers</b> usamos dois índices que andam de forma inteligente. Cada passo <b>descarta</b> uma parte das possibilidades,
        então percorremos o array <b>uma única vez</b> → <b>O(n)</b>.</p>
        <p>Existem duas variações principais:</p>
        <ul>
          <li><b>Convergentes</b>: <code>L</code> começa no início, <code>R</code> no fim, e eles andam um em direção ao outro.</li>
          <li><b>Mesmo sentido (leitor/escritor)</b>: um ponteiro <i>lê</i> todos os elementos e o outro marca onde <i>escrever</i> o próximo válido.</li>
        </ul>`,
    },
    {
      title: "Por que funciona? (o segredo)",
      html: `
        <p>Num array <b>ordenado</b>, com <code>L</code> na ponta esquerda e <code>R</code> na direita:</p>
        <ul>
          <li>Se <code>a[L] + a[R]</code> é <b>pequena demais</b>, nenhum par usando <code>a[L]</code> serve — porque <code>a[R]</code> já é o maior disponível. Então <b>descartamos L</b> (<code>L++</code>).</li>
          <li>Se é <b>grande demais</b>, nenhum par com <code>a[R]</code> serve — <code>a[L]</code> já é o menor. Então <b>descartamos R</b> (<code>R--</code>).</li>
        </ul>
        <p>Cada passo elimina um elemento com <b>certeza</b>. Essa é a pergunta-chave do padrão:
        <i>"que informação me permite descartar uma ponta com segurança?"</i></p>`,
    },
    { title: "Veja funcionando: convergentes", demo: "converge" },
    {
      title: "Template: convergentes",
      html: `<p>Use quando precisar comparar elementos das pontas ou buscar pares num array ordenado.</p>`,
      code: `function twoPointers(arr, target) {
  let L = 0, R = arr.length - 1;
  while (L < R) {
    const atual = arr[L] + arr[R];   // ou a condição do problema
    if (atual === target) return [L, R];
    if (atual < target) L++;         // preciso de um valor maior
    else R--;                        // preciso de um valor menor
  }
  return [-1, -1];
}`,
    },
    { title: "Veja funcionando: leitor / escritor", demo: "readwrite" },
    {
      title: "Template: leitor / escritor",
      html: `<p>Use para filtrar/compactar um array <b>in-place</b> com O(1) de memória extra. <code>write</code> sempre aponta para a próxima posição livre.</p>`,
      code: `function compactar(arr) {
  let write = 0;
  for (let read = 0; read < arr.length; read++) {
    if (manter(arr[read])) {
      arr[write] = arr[read];
      write++;
    }
  }
  return write; // novo tamanho "útil"
}`,
    },
    {
      title: "Armadilhas comuns",
      html: `
        <ul>
          <li>Esquecer de <b>ordenar</b> antes (convergentes só funciona com ordem!). Ordenar custa O(n log n).</li>
          <li>Usar <code>L &lt;= R</code> quando o par precisa de dois elementos <b>diferentes</b> → use <code>L &lt; R</code>.</li>
          <li>Em problemas de tripla (3Sum), esquecer de <b>pular duplicatas</b> e gerar respostas repetidas.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n) tempo, O(1) espaço (+ O(n log n) se precisar ordenar).</p>`,
    },
  ],
  demos: [
    {
      id: "converge",
      title: "Par com soma 18 num array ordenado",
      frames: function () {
        const a = [1, 3, 4, 6, 8, 10, 13];
        const target = 18;
        const F = [];
        let L = 0;
        let R = a.length - 1;
        F.push({ kind: "array", array: a, pointers: { L, R }, vars: { target }, note: "Array ordenado. L começa no início e R no fim." });
        while (L < R) {
          const s = a[L] + a[R];
          if (s === target) {
            F.push({ kind: "array", array: a, pointers: { L, R }, highlight: [L, R], vars: { target, soma: s }, note: `${a[L]} + ${a[R]} = ${s}. Achamos o par! ` });
            break;
          }
          if (s < target) {
            F.push({ kind: "array", array: a, pointers: { L, R }, highlight: [L, R], vars: { target, soma: s }, note: `${a[L]} + ${a[R]} = ${s} é MENOR que ${target}. Precisamos de um número maior → L anda para a direita.` });
            L++;
          } else {
            F.push({ kind: "array", array: a, pointers: { L, R }, highlight: [L, R], vars: { target, soma: s }, note: `${a[L]} + ${a[R]} = ${s} é MAIOR que ${target}. Precisamos de um número menor → R anda para a esquerda.` });
            R--;
          }
        }
        return F;
      },
    },
    {
      id: "readwrite",
      title: "Mover zeros para o fim (leitor/escritor)",
      frames: function () {
        const a = [0, 1, 0, 3, 12];
        const F = [];
        let w = 0;
        F.push({ kind: "array", array: a.slice(), pointers: { write: 0, read: 0 }, note: "write marca onde colocar o próximo número diferente de zero." });
        for (let r = 0; r < a.length; r++) {
          if (a[r] !== 0) {
            [a[w], a[r]] = [a[r], a[w]];
            F.push({ kind: "array", array: a.slice(), pointers: { write: w, read: r }, highlight: [w, r], done: [...Array(w + 1).keys()], note: `a[read] = ${a[w]} não é zero → troca com a posição write e avança write.` });
            w++;
          } else {
            F.push({ kind: "array", array: a.slice(), pointers: { write: w, read: r }, highlight: [r], done: [...Array(w).keys()], note: "a[read] é zero → só o leitor avança." });
          }
        }
        F.push({ kind: "array", array: a.slice(), done: [...Array(w).keys()], note: "Pronto! Os não-zeros ficaram na frente, na ordem original, e os zeros no fim." });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "valid-palindrome",
      title: "Palíndromo Válido",
      difficulty: "Fácil",
      leetcode: 125,
      fn: "isPalindrome",
      params: ["s"],
      description: `<p>Uma frase é palíndromo se, após converter letras maiúsculas para minúsculas e <b>remover todos os caracteres não alfanuméricos</b>, ela é lida igual de trás para frente.</p>
<p>Dada a string <code>s</code>, retorne <code>true</code> se ela for palíndromo, ou <code>false</code> caso contrário.</p>`,
      examples: [
        { input: 's = "A man, a plan, a canal: Panama"', output: "true", explanation: '"amanaplanacanalpanama" é palíndromo.' },
        { input: 's = "race a car"', output: "false" },
      ],
      starter: `function isPalindrome(s) {
  // Dica: L no início, R no fim. Pule o que não for letra/número.
}`,
      tests: [
        { args: ["A man, a plan, a canal: Panama"], expected: true },
        { args: ["race a car"], expected: false },
        { args: [" "], expected: true },
        { args: ["0P"], expected: false },
        { args: ["ab_a"], expected: true },
        { args: ["Was it a car or a cat I saw?"], expected: true },
      ],
      hints: [
        "Compare o caractere da esquerda com o da direita, andando em direção ao meio.",
        "Use um regex como /[a-z0-9]/i para saber se um caractere é alfanumérico e pule os que não forem.",
        "Compare sempre em minúsculas: s[L].toLowerCase() !== s[R].toLowerCase() → false.",
      ],
      solution: `function isPalindrome(s) {
  const ok = (c) => /[a-z0-9]/i.test(c);
  let L = 0, R = s.length - 1;
  while (L < R) {
    if (!ok(s[L])) { L++; continue; }
    if (!ok(s[R])) { R--; continue; }
    if (s[L].toLowerCase() !== s[R].toLowerCase()) return false;
    L++; R--;
  }
  return true;
}`,
      explanation: `<p>Ponteiros <b>convergentes</b>: comparamos as pontas e vamos fechando. Caracteres inválidos são pulados sem criar uma string nova, então o espaço é O(1).</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "move-zeroes",
      title: "Mover Zeros",
      difficulty: "Fácil",
      leetcode: 283,
      fn: "moveZeroes",
      params: ["nums"],
      returnArg: 0,
      description: `<p>Dado um array <code>nums</code>, mova todos os <code>0</code> para o final mantendo a ordem relativa dos elementos diferentes de zero.</p>
<p>Faça isso <b>in-place</b> (modificando o próprio array), sem criar uma cópia. A função não precisa retornar nada.</p>`,
      examples: [{ input: "nums = [0,1,0,3,12]", output: "[1,3,12,0,0]" }],
      starter: `function moveZeroes(nums) {
  // Modifique nums diretamente.
}`,
      tests: [
        { args: [[0, 1, 0, 3, 12]], expected: [1, 3, 12, 0, 0] },
        { args: [[0]], expected: [0] },
        { args: [[1, 2, 3]], expected: [1, 2, 3] },
        { args: [[0, 0, 1]], expected: [1, 0, 0] },
        { args: [[4, 0, 5, 0, 0, 6]], expected: [4, 5, 6, 0, 0, 0] },
      ],
      hints: [
        "Padrão leitor/escritor: um ponteiro lê todos os elementos, outro marca onde escrever.",
        "Quando o leitor achar um número diferente de zero, troque nums[write] com nums[read] e avance write.",
      ],
      solution: `function moveZeroes(nums) {
  let write = 0;
  for (let read = 0; read < nums.length; read++) {
    if (nums[read] !== 0) {
      [nums[write], nums[read]] = [nums[read], nums[write]];
      write++;
    }
  }
}`,
      explanation: `<p><code>write</code> é a fronteira: tudo à esquerda dele já é não-zero e está na ordem certa. Trocar (em vez de só copiar) empurra os zeros para trás automaticamente.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "two-sum-ii",
      title: "Two Sum II – Array Ordenado",
      difficulty: "Médio",
      leetcode: 167,
      fn: "twoSum",
      params: ["numbers", "target"],
      description: `<p>Dado um array <code>numbers</code> <b>ordenado em ordem crescente</b>, encontre dois números cuja soma seja <code>target</code>.</p>
<p>Retorne os índices <b>começando em 1</b> como <code>[index1, index2]</code>, com <code>index1 &lt; index2</code>. Existe exatamente uma solução e você não pode usar o mesmo elemento duas vezes. Use apenas O(1) de memória extra.</p>`,
      examples: [{ input: "numbers = [2,7,11,15], target = 9", output: "[1,2]", explanation: "2 + 7 = 9 → índices 1 e 2." }],
      starter: `function twoSum(numbers, target) {
  
}`,
      tests: [
        { args: [[2, 7, 11, 15], 9], expected: [1, 2] },
        { args: [[2, 3, 4], 6], expected: [1, 3] },
        { args: [[-1, 0], -1], expected: [1, 2] },
        { args: [[1, 2, 3, 4, 4, 9, 56, 90], 8], expected: [4, 5] },
        { args: [[5, 25, 75], 100], expected: [2, 3] },
      ],
      hints: [
        "O array está ordenado: isso é o sinal clássico de ponteiros convergentes.",
        "Soma pequena → L++. Soma grande → R--.",
        "Lembre de somar 1 nos índices ao retornar.",
      ],
      solution: `function twoSum(numbers, target) {
  let L = 0, R = numbers.length - 1;
  while (L < R) {
    const s = numbers[L] + numbers[R];
    if (s === target) return [L + 1, R + 1];
    if (s < target) L++;
    else R--;
  }
  return [];
}`,
      explanation: `<p>Exatamente o template convergente. Como o array é ordenado, cada comparação descarta com segurança uma das pontas.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "three-sum",
      title: "3Sum",
      difficulty: "Médio",
      leetcode: 15,
      fn: "threeSum",
      params: ["nums"],
      compare: "unorderedNested",
      description: `<p>Dado um array <code>nums</code>, retorne todas as triplas <code>[nums[i], nums[j], nums[k]]</code> com <code>i</code>, <code>j</code> e <code>k</code> distintos e <code>nums[i] + nums[j] + nums[k] == 0</code>.</p>
<p>A resposta <b>não pode conter triplas duplicadas</b>. A ordem das triplas não importa.</p>`,
      examples: [{ input: "nums = [-1,0,1,2,-1,-4]", output: "[[-1,-1,2],[-1,0,1]]" }],
      starter: `function threeSum(nums) {
  
}`,
      tests: [
        { args: [[-1, 0, 1, 2, -1, -4]], expected: [[-1, -1, 2], [-1, 0, 1]] },
        { args: [[0, 1, 1]], expected: [] },
        { args: [[0, 0, 0]], expected: [[0, 0, 0]] },
        { args: [[0, 0, 0, 0]], expected: [[0, 0, 0]] },
        { args: [[-2, 0, 1, 1, 2]], expected: [[-2, 0, 2], [-2, 1, 1]] },
        { args: [[3, -2, 1, 0]], expected: [] },
      ],
      hints: [
        "Ordene o array primeiro.",
        "Fixe o primeiro número nums[i] e procure um par com soma -nums[i] no resto usando Two Sum II (convergentes).",
        "Para evitar duplicatas: pule nums[i] igual ao anterior e, após achar uma tripla, pule valores repetidos de L e R.",
      ],
      solution: `function threeSum(nums) {
  nums.sort((a, b) => a - b);
  const res = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let L = i + 1, R = nums.length - 1;
    while (L < R) {
      const s = nums[i] + nums[L] + nums[R];
      if (s === 0) {
        res.push([nums[i], nums[L], nums[R]]);
        while (L < R && nums[L] === nums[L + 1]) L++;
        while (L < R && nums[R] === nums[R - 1]) R--;
        L++; R--;
      } else if (s < 0) L++;
      else R--;
    }
  }
  return res;
}`,
      explanation: `<p>Reduzimos 3Sum a <b>n</b> execuções de Two Sum II: um loop fixa o primeiro elemento e os ponteiros convergentes acham o par. Ordenar ajuda duas vezes: habilita os ponteiros e deixa duplicatas vizinhas, fáceis de pular.</p>`,
      complexity: "Tempo O(n²) · Espaço O(1) (fora a saída)",
    },
    {
      id: "container-most-water",
      title: "Container com Mais Água",
      difficulty: "Médio",
      leetcode: 11,
      fn: "maxArea",
      params: ["height"],
      description: `<p>Você recebe <code>height</code>, onde cada valor é a altura de uma linha vertical na posição <code>i</code>.</p>
<p>Escolha duas linhas que, junto com o eixo x, formem o recipiente que armazena <b>mais água</b>. A área é <code>min(height[L], height[R]) * (R - L)</code>. Retorne a área máxima.</p>`,
      examples: [{ input: "height = [1,8,6,2,5,4,8,3,7]", output: "49", explanation: "Linhas nas posições 1 e 8: min(8,7) * 7 = 49." }],
      starter: `function maxArea(height) {
  
}`,
      tests: [
        { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
        { args: [[1, 1]], expected: 1 },
        { args: [[4, 3, 2, 1, 4]], expected: 16 },
        { args: [[1, 2, 1]], expected: 2 },
        { args: [[2, 3, 10, 5, 7, 8, 9]], expected: 36 },
      ],
      hints: [
        "Comece com a maior largura possível: L = 0 e R = n - 1.",
        "A área é limitada pela linha MAIS BAIXA. Mover a mais alta nunca aumenta a área (a largura diminui e a altura continua limitada).",
        "Então sempre mova o ponteiro da linha mais baixa.",
      ],
      solution: `function maxArea(height) {
  let L = 0, R = height.length - 1, best = 0;
  while (L < R) {
    best = Math.max(best, Math.min(height[L], height[R]) * (R - L));
    if (height[L] < height[R]) L++;
    else R--;
  }
  return best;
}`,
      explanation: `<p>O raciocínio de <b>descarte seguro</b>: a linha mais baixa já deu sua melhor área possível (com a maior largura disponível), então podemos descartá-la.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "trapping-rain-water",
      title: "Água da Chuva Presa",
      difficulty: "Difícil",
      leetcode: 42,
      fn: "trap",
      params: ["height"],
      description: `<p>Dados <code>n</code> inteiros não negativos representando um mapa de elevação onde cada barra tem largura 1, calcule quanta água fica presa depois de chover.</p>`,
      examples: [{ input: "height = [0,1,0,2,1,0,1,3,2,1,2,1]", output: "6" }],
      starter: `function trap(height) {
  
}`,
      tests: [
        { args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
        { args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
        { args: [[]], expected: 0 },
        { args: [[3, 0, 3]], expected: 3 },
        { args: [[1, 2, 3, 4]], expected: 0 },
        { args: [[5, 4, 1, 2]], expected: 1 },
      ],
      hints: [
        "A água em cima da posição i é: min(maiorÀEsquerda, maiorÀDireita) - height[i].",
        "Use L e R guardando leftMax e rightMax. O lado com o máximo MENOR é o que limita a água.",
        "Se leftMax < rightMax, a água em L é leftMax - height[L] com certeza (o lado direito tem algo maior). Processe L e avance.",
      ],
      solution: `function trap(height) {
  let L = 0, R = height.length - 1;
  let leftMax = 0, rightMax = 0, water = 0;
  while (L < R) {
    leftMax = Math.max(leftMax, height[L]);
    rightMax = Math.max(rightMax, height[R]);
    if (leftMax < rightMax) {
      water += leftMax - height[L];
      L++;
    } else {
      water += rightMax - height[R];
      R--;
    }
  }
  return water;
}`,
      explanation: `<p>A versão simples usa dois arrays de prefixo (O(n) de espaço). Com ponteiros convergentes basta saber qual lado é o <b>gargalo</b>: se <code>leftMax &lt; rightMax</code>, o nível da água em <code>L</code> já está decidido por <code>leftMax</code>, não importa o que exista entre L e R.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
  ],
});
