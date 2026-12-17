window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "bit-manipulation",
  order: 21,
  title: "Manipulação de Bits",
  level: "Intermediário",
  icon: "⊕",
  summary: "Trabalhar diretamente com a representação binária dos números: AND, OR, XOR e deslocamentos resolvem em O(1) de memória problemas de contagem, paridade, elemento único e subconjuntos.",
  signals: [
    "\"Todo elemento aparece duas (ou três) vezes, exceto um\"",
    "Contar bits 1, inverter bits, verificar potência de 2",
    "Restrição de O(1) de memória extra onde um hash map resolveria",
    "Proibição de usar + ou - (somar com operadores de bit)",
    "Enumerar todos os subconjuntos de um conjunto pequeno (n ≤ ~20) com uma máscara",
    "Números de 32 bits \"sem sinal\" (unsigned) na entrada ou na saída",
  ],
  lesson: [
    {
      title: "A ideia: o número visto como bits",
      video: "videos/21-bit-manipulation.mp4",
      html: `
        <p>Todo inteiro é uma sequência de bits. <code>13</code> em binário é <code>1101</code> = 8 + 4 + 0 + 1. O bit da posição <code>i</code> vale <code>2^i</code>.</p>
        <p>Os operadores agem <b>bit a bit</b>, todos ao mesmo tempo:</p>
        <ul>
          <li><code>a &amp; b</code> (AND): 1 só onde <b>ambos</b> são 1. Serve para <b>testar</b> e <b>apagar</b> bits.</li>
          <li><code>a | b</code> (OR): 1 onde <b>algum</b> é 1. Serve para <b>ligar</b> bits.</li>
          <li><code>a ^ b</code> (XOR): 1 onde são <b>diferentes</b>. Serve para <b>inverter</b> bits e cancelar pares.</li>
          <li><code>~a</code> (NOT): inverte todos os bits. Em complemento de dois, <code>~a === -a - 1</code>.</li>
          <li><code>a &lt;&lt; k</code>: desloca para a esquerda, equivale a multiplicar por <code>2^k</code>.</li>
          <li><code>a &gt;&gt; k</code>: desloca para a direita <b>preservando o sinal</b> (divisão por <code>2^k</code> arredondando para baixo).</li>
          <li><code>a &gt;&gt;&gt; k</code>: desloca para a direita <b>preenchendo com 0</b> (trata o número como sem sinal).</li>
        </ul>`,
    },
    {
      title: "Em JavaScript: 32 bits com sinal",
      html: `
        <p>Números em JS são <code>double</code> de 64 bits, mas <b>todo operador de bit converte o operando para um inteiro de 32 bits com sinal</b> (complemento de dois) antes de operar. Consequências:</p>
        <ul>
          <li>O bit 31 é o <b>bit de sinal</b>: <code>1 &lt;&lt; 31</code> dá <code>-2147483648</code>, não 2147483648.</li>
          <li>Valores acima de 32 bits são <b>truncados</b>: <code>2 ** 32 | 0</code> dá <code>0</code>.</li>
          <li>Para ler o resultado como <b>sem sinal</b> (0 a 4294967295), use <code>x &gt;&gt;&gt; 0</code>. Ex.: <code>-1 &gt;&gt;&gt; 0 === 4294967295</code>.</li>
          <li>Num loop que desloca para a direita até zerar, use <code>&gt;&gt;&gt;</code>. Com <code>&gt;&gt;</code>, um número negativo vira <code>-1</code> e o loop nunca termina.</li>
        </ul>
        <p>Para ver os bits: <code>(x &gt;&gt;&gt; 0).toString(2).padStart(32, "0")</code>.</p>`,
    },
    {
      title: "Os truques que mais aparecem",
      html: `
        <ul>
          <li><code>(n &gt;&gt; i) &amp; 1</code>: lê o bit <code>i</code>. <code>n | (1 &lt;&lt; i)</code> liga, <code>n &amp; ~(1 &lt;&lt; i)</code> desliga, <code>n ^ (1 &lt;&lt; i)</code> inverte.</li>
          <li><code>n &amp; (n - 1)</code>: <b>apaga o bit 1 mais baixo</b>. Subtrair 1 transforma o sufixo <code>100…0</code> em <code>011…1</code>; o AND zera esse trecho. Aplicações: contar bits 1 em O(nº de uns) e testar potência de 2 (<code>n &gt; 0 &amp;&amp; (n &amp; (n - 1)) === 0</code>).</li>
          <li><code>n &amp; -n</code>: <b>isola o bit 1 mais baixo</b> (porque <code>-n = ~n + 1</code>). Base da Fenwick Tree.</li>
          <li><b>XOR cancela pares</b>: <code>x ^ x = 0</code>, <code>x ^ 0 = x</code>, e o XOR é comutativo e associativo. Fazendo XOR de todos os elementos, tudo que aparece duas vezes some, em qualquer ordem.</li>
        </ul>`,
    },
    { title: "Veja funcionando: XOR acumulado", demo: "xor-single" },
    {
      title: "Template: operações básicas",
      html: `<p>Estas linhas resolvem a maior parte dos problemas Fáceis do padrão.</p>`,
      code: `const getBit   = (n, i) => (n >> i) & 1;
const setBit   = (n, i) => n | (1 << i);
const clearBit = (n, i) => n & ~(1 << i);
const flipBit  = (n, i) => n ^ (1 << i);

function contarUns(n) {        // Brian Kernighan: uma volta por bit 1
  let c = 0;
  while (n !== 0) {
    n &= n - 1;                  // apaga o 1 mais baixo
    c++;
  }
  return c;
}

function unico(nums) {         // todo mundo aparece 2 vezes, menos um
  let acc = 0;
  for (const x of nums) acc ^= x;
  return acc;
}`,
    },
    { title: "Veja funcionando: n & (n − 1)", demo: "kernighan" },
    {
      title: "Máscaras: subconjuntos como números",
      html: `
        <p>Um subconjunto de <code>n</code> elementos pode ser representado por um número de <code>n</code> bits: o bit <code>i</code> ligado significa "o elemento i está no subconjunto". Os números de <code>0</code> a <code>2^n - 1</code> enumeram <b>todos</b> os subconjuntos, sem recursão.</p>
        <p>A mesma ideia vale para <b>estado compacto</b>: um conjunto de letras minúsculas cabe em 26 bits (<code>mask |= 1 &lt;&lt; (c - 97)</code>), e duas palavras não têm letras em comum se <code>maskA &amp; maskB === 0</code>. É também a base da DP com bitmask (ex.: caixeiro-viajante para n ≤ 20).</p>
        <p><b>Somar sem +</b>: <code>a ^ b</code> é a soma sem os "vai-um", e <code>(a &amp; b) &lt;&lt; 1</code> são os "vai-um". Repita até não sobrar "vai-um".</p>`,
      code: `function subconjuntos(nums) {
  const n = nums.length, res = [];
  for (let mask = 0; mask < (1 << n); mask++) {
    const sub = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) sub.push(nums[i]);
    res.push(sub);
  }
  return res;
}`,
    },
    {
      title: "Armadilhas e complexidade",
      html: `
        <ul>
          <li><b>Precedência</b>: <code>&amp;</code>, <code>|</code> e <code>^</code> têm precedência <b>menor</b> que <code>===</code>. <code>n &amp; 1 === 0</code> é lido como <code>n &amp; (1 === 0)</code>. Use parênteses sempre.</li>
          <li>Retornar um valor "sem sinal" sem <code>&gt;&gt;&gt; 0</code>: aparece negativo quando o bit 31 está ligado.</li>
          <li><code>1 &lt;&lt; 32</code> em JS é <code>1</code> (o deslocamento usa só os 5 bits baixos de k). Máscaras com mais de 31 elementos não cabem num número.</li>
          <li>Loops com <code>&gt;&gt;</code> em números negativos não terminam; use <code>&gt;&gt;&gt;</code> ou um <code>for</code> de 32 iterações.</li>
          <li>XOR resolve "aparece 2 vezes", mas não "aparece 3 vezes": aí é preciso contar cada bit módulo 3.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(1) por operação, O(32) = O(1) para percorrer os bits, O(n) para varrer o array, e O(1) de espaço. Enumerar máscaras: O(2^n · n).</p>`,
    },
  ],
  demos: [
    {
      id: "xor-single",
      title: "Single Number: XOR de [4, 1, 2, 1, 2]",
      frames: function () {
        const nums = [4, 1, 2, 1, 2];
        const bin = (x) => x.toString(2).padStart(3, "0");
        const F = [];
        let acc = 0;
        F.push({
          kind: "array",
          array: nums.slice(),
          vars: { acc: `${bin(acc)} (${acc})` },
          note: "Todos aparecem duas vezes, menos um. Começamos com acc = 0, porque x ^ 0 = x.",
        });
        for (let i = 0; i < nums.length; i++) {
          const antes = acc;
          acc ^= nums[i];
          F.push({
            kind: "array",
            array: nums.slice(),
            pointers: { i },
            highlight: [i],
            done: [...Array(i).keys()],
            vars: { acc: `${bin(acc)} (${acc})` },
            aux: [{ label: "conta", items: [`${bin(antes)}`, `^ ${bin(nums[i])}`, `= ${bin(acc)}`] }],
            note: `acc = ${antes} ^ ${nums[i]} = <b>${acc}</b>. Bits iguais viram 0, bits diferentes viram 1.${
              nums.indexOf(nums[i]) < i ? ` O ${nums[i]} já tinha entrado antes, então seus bits se <b>cancelaram</b>.` : ""
            }`,
          });
        }
        F.push({
          kind: "array",
          array: nums.slice(),
          done: [...Array(nums.length).keys()],
          highlight: [nums.indexOf(acc)],
          vars: { resposta: acc },
          note: `Fim: os pares 1^1 e 2^2 viraram 0 (a ordem não importa, o XOR é comutativo e associativo). Sobrou <b>${acc}</b>. Tempo O(n), memória O(1).`,
        });
        return F;
      },
    },
    {
      id: "kernighan",
      title: "Contar bits 1 de 44 com n & (n − 1)",
      frames: function () {
        const W = 8;
        const bits = (x) => x.toString(2).padStart(W, "0").split("").map(Number);
        const colLabels = Array.from({ length: W }, (_, k) => String(W - 1 - k));
        const lowCol = (x) => W - 1 - Math.log2(x & -x);
        let n = 44;
        let count = 0;
        const F = [];
        F.push({
          kind: "grid",
          grid: [bits(n)],
          rowLabels: [`n = ${n}`],
          colLabels,
          vars: { n, count },
          note: "44 em binário é 00101100 (as colunas são as posições dos bits). Cada passo de <code>n &amp;= n - 1</code> apaga exatamente um bit 1, então o loop roda tantas vezes quanto há bits ligados.",
        });
        while (n !== 0) {
          const m = n - 1;
          const r = n & m;
          const c = lowCol(n);
          const changed = [];
          for (let k = c; k < W; k++) changed.push([0, k], [1, k]);
          F.push({
            kind: "grid",
            grid: [bits(n), bits(m)],
            rowLabels: [`n = ${n}`, `n − 1 = ${m}`],
            colLabels,
            active: [0, c],
            highlight: changed,
            vars: { n, count },
            note: `Subtrair 1 de ${n}: o bit 1 mais baixo (posição ${W - 1 - c}) vira 0 e todos os zeros à direita dele viram 1. À esquerda, nada muda.`,
          });
          count++;
          F.push({
            kind: "grid",
            grid: [bits(n), bits(m), bits(r)],
            rowLabels: [`n = ${n}`, `n − 1 = ${m}`, `n & (n−1) = ${r}`],
            colLabels,
            active: [2, c],
            done: [[2, c]],
            vars: { n: r, count },
            note: `O AND mantém só o que os dois têm em comum: o trecho alterado zera e o resto fica igual. n = ${r}, count = ${count}.`,
          });
          n = r;
        }
        F.push({
          kind: "grid",
          grid: [bits(0)],
          rowLabels: ["n = 0"],
          colLabels,
          vars: { count },
          note: `n chegou a 0 após <b>${count}</b> iterações: 44 tem ${count} bits 1. Um loop bit a bit faria 6 voltas (até o bit mais alto); este faz só uma por bit ligado.`,
        });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "number-of-1-bits",
      title: "Número de Bits 1",
      difficulty: "Fácil",
      leetcode: 191,
      fn: "hammingWeight",
      params: ["n"],
      description: `<p>Dado um inteiro <code>n</code> (tratado como 32 bits sem sinal, de <code>0</code> a <code>4294967295</code>), retorne quantos bits <code>1</code> ele tem na representação binária (o chamado <i>peso de Hamming</i>).</p>`,
      examples: [
        { input: "n = 11", output: "3", explanation: "11 = 1011 em binário." },
        { input: "n = 2147483645", output: "30", explanation: "1111111111111111111111111111101: 31 bits, um deles 0." },
      ],
      starter: `function hammingWeight(n) {
  
}`,
      tests: [
        { args: [11], expected: 3 },
        { args: [128], expected: 1 },
        { args: [2147483645], expected: 30 },
        { args: [0], expected: 0 },
        { args: [1], expected: 1 },
        { args: [4294967293], expected: 31 },
      ],
      hints: [
        "Solução direta: some n & 1 e desloque n >>> 1 até n virar 0.",
        "Use >>> e não >>: valores ≥ 2^31 viram negativos nos operadores de bit, e com >> o loop nunca termina.",
        "Mais elegante: n &= n - 1 apaga o bit 1 mais baixo. Conte quantas vezes isso acontece até n === 0.",
      ],
      solution: `function hammingWeight(n) {
  let count = 0;
  while (n !== 0) {
    n &= n - 1;
    count++;
  }
  return count;
}`,
      explanation: `<p>Truque de Brian Kernighan: cada <code>n &amp; (n - 1)</code> remove exatamente um bit 1, então o loop executa uma vez por bit ligado. Funciona mesmo para entradas acima de 2^31: após o primeiro <code>&amp;</code> o valor vira um int32 negativo, mas os bits são os mesmos e o processo termina em 0 do mesmo jeito.</p>`,
      complexity: "Tempo O(nº de bits 1) ≤ O(32) · Espaço O(1)",
    },
    {
      id: "single-number",
      title: "Número Único",
      difficulty: "Fácil",
      leetcode: 136,
      fn: "singleNumber",
      params: ["nums"],
      description: `<p>Dado um array não vazio <code>nums</code> em que todo elemento aparece <b>duas vezes</b>, exceto um que aparece uma vez, encontre esse elemento.</p>
<p>Use tempo linear e apenas <b>O(1)</b> de memória extra.</p>`,
      examples: [
        { input: "nums = [4,1,2,1,2]", output: "4" },
        { input: "nums = [2,2,1]", output: "1" },
      ],
      starter: `function singleNumber(nums) {
  
}`,
      tests: [
        { args: [[2, 2, 1]], expected: 1 },
        { args: [[4, 1, 2, 1, 2]], expected: 4 },
        { args: [[1]], expected: 1 },
        { args: [[-1, -1, -2]], expected: -2 },
        { args: [[0, 7, 7]], expected: 0 },
        { args: [[3, 5, 9, 5, 3]], expected: 9 },
      ],
      hints: [
        "Um Set resolve, mas usa O(n) de memória. Qual operação faz um número \"se anular\" consigo mesmo?",
        "x ^ x = 0 e x ^ 0 = x. O XOR não depende da ordem.",
      ],
      solution: `function singleNumber(nums) {
  let acc = 0;
  for (const x of nums) acc ^= x;
  return acc;
}`,
      explanation: `<p>XOR de todos os elementos: cada par se cancela (<code>x ^ x = 0</code>), independentemente da posição, e sobra só o elemento único. Números negativos funcionam igual, pois o XOR atua sobre os bits em complemento de dois.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "missing-number",
      title: "Número Faltando",
      difficulty: "Fácil",
      leetcode: 268,
      fn: "missingNumber",
      params: ["nums"],
      description: `<p>Dado um array <code>nums</code> com <code>n</code> números <b>distintos</b> no intervalo <code>[0, n]</code>, retorne o único número desse intervalo que está faltando.</p>`,
      examples: [
        { input: "nums = [3,0,1]", output: "2", explanation: "n = 3; o intervalo é [0, 3] e falta o 2." },
        { input: "nums = [0,1]", output: "2" },
      ],
      starter: `function missingNumber(nums) {
  
}`,
      tests: [
        { args: [[3, 0, 1]], expected: 2 },
        { args: [[0, 1]], expected: 2 },
        { args: [[9, 6, 4, 2, 3, 5, 7, 0, 1]], expected: 8 },
        { args: [[0]], expected: 1 },
        { args: [[1]], expected: 0 },
        { args: [[1, 2]], expected: 0 },
      ],
      hints: [
        "Se você fizer XOR de todos os números de 0 a n e de todos os elementos do array, o que sobra?",
        "Cada número presente aparece duas vezes (uma no intervalo, outra no array) e se cancela. Dá para fazer em um único loop: acc ^= i ^ nums[i], começando com acc = n.",
      ],
      solution: `function missingNumber(nums) {
  let acc = nums.length;
  for (let i = 0; i < nums.length; i++) acc ^= i ^ nums[i];
  return acc;
}`,
      explanation: `<p>Mesma ideia do Número Único: juntando os índices <code>0..n</code> com os valores do array, todo número presente aparece duas vezes e se cancela. Começar com <code>acc = n</code> inclui o último valor do intervalo, que não é índice. A alternativa com a soma de Gauss (<code>n(n+1)/2 - soma</code>) também é O(1), mas em linguagens com inteiros de tamanho fixo pode estourar; o XOR não estoura.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "counting-bits",
      title: "Contando Bits",
      difficulty: "Fácil",
      leetcode: 338,
      fn: "countBits",
      params: ["n"],
      description: `<p>Dado um inteiro <code>n</code>, retorne um array <code>ans</code> de tamanho <code>n + 1</code> em que <code>ans[i]</code> é a quantidade de bits <code>1</code> na representação binária de <code>i</code>.</p>
<p>Desafio: faça em O(n), sem contar os bits de cada número separadamente.</p>`,
      examples: [
        { input: "n = 2", output: "[0,1,1]" },
        { input: "n = 5", output: "[0,1,1,2,1,2]" },
      ],
      starter: `function countBits(n) {
  
}`,
      tests: [
        { args: [2], expected: [0, 1, 1] },
        { args: [5], expected: [0, 1, 1, 2, 1, 2] },
        { args: [0], expected: [0] },
        { args: [1], expected: [0, 1] },
        { args: [8], expected: [0, 1, 1, 2, 1, 2, 2, 3, 1] },
        { args: [15], expected: [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4] },
      ],
      hints: [
        "Use as respostas já calculadas para números menores (programação dinâmica).",
        "i >> 1 é i sem o último bit, e é menor que i. Então ans[i] = ans[i >> 1] + (i & 1).",
        "Alternativa: i & (i - 1) é i sem o bit 1 mais baixo, logo ans[i] = ans[i & (i - 1)] + 1.",
      ],
      solution: `function countBits(n) {
  const ans = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) ans[i] = ans[i >> 1] + (i & 1);
  return ans;
}`,
      explanation: `<p>Bits + DP: deslocar para a direita descarta o último bit e produz um número menor, cuja resposta já está pronta. Basta somar o bit descartado (<code>i &amp; 1</code>). Cada posição custa O(1).</p>`,
      complexity: "Tempo O(n) · Espaço O(1) além da saída",
    },
    {
      id: "reverse-bits",
      title: "Inverter Bits",
      difficulty: "Médio",
      leetcode: 190,
      fn: "reverseBits",
      params: ["n"],
      description: `<p>Inverta a ordem dos bits de um inteiro de <b>32 bits sem sinal</b> <code>n</code>: o bit 0 vai para a posição 31, o bit 1 para a 30, e assim por diante.</p>
<p>Entrada e saída são números <b>sem sinal</b>, entre <code>0</code> e <code>4294967295</code>.</p>`,
      examples: [
        { input: "n = 43261596", output: "964176192", explanation: "00000010100101000001111010011100 → 00111001011110000010100101000000." },
        { input: "n = 4294967293", output: "3221225471", explanation: "11111111111111111111111111111101 → 10111111111111111111111111111111." },
      ],
      starter: `function reverseBits(n) {
  
}`,
      tests: [
        { args: [43261596], expected: 964176192 },
        { args: [4294967293], expected: 3221225471 },
        { args: [0], expected: 0 },
        { args: [1], expected: 2147483648 },
        { args: [2147483648], expected: 1 },
        { args: [4294967295], expected: 4294967295 },
      ],
      hints: [
        "Repita 32 vezes: pegue o último bit de n (n & 1) e coloque-o no fim do resultado deslocado (res << 1).",
        "Avance n com n >>>= 1 (zero à esquerda), nunca com >>.",
        "res << 1 pode ficar negativo quando o bit 31 é ligado. Converta no final com res >>> 0.",
      ],
      solution: `function reverseBits(n) {
  let res = 0;
  for (let i = 0; i < 32; i++) {
    res = (res << 1) | (n & 1);
    n >>>= 1;
  }
  return res >>> 0;
}`,
      explanation: `<p>É como inverter os dígitos de um número, mas em base 2: tiramos o bit menos significativo de <code>n</code> e empurramos para dentro de <code>res</code> pela direita. O loop tem exatamente 32 voltas, para que zeros à esquerda também sejam invertidos. A questão específica do JS é o sinal: os operadores trabalham em int32, então o resultado precisa de <code>&gt;&gt;&gt; 0</code> para voltar a ser sem sinal.</p>`,
      complexity: "Tempo O(32) = O(1) · Espaço O(1)",
    },
    {
      id: "single-number-ii",
      title: "Número Único II",
      difficulty: "Médio",
      leetcode: 137,
      fn: "singleNumber",
      params: ["nums"],
      description: `<p>Dado um array <code>nums</code> em que todo elemento aparece <b>três vezes</b>, exceto um que aparece exatamente uma vez, encontre esse elemento.</p>
<p>Use tempo linear e O(1) de memória extra. Os números podem ser negativos (cabem em 32 bits com sinal).</p>`,
      examples: [
        { input: "nums = [2,2,3,2]", output: "3" },
        { input: "nums = [0,1,0,1,0,1,99]", output: "99" },
      ],
      starter: `function singleNumber(nums) {
  
}`,
      tests: [
        { args: [[2, 2, 3, 2]], expected: 3 },
        { args: [[0, 1, 0, 1, 0, 1, 99]], expected: 99 },
        { args: [[-2, -2, 1, 1, 4, 1, 4, 4, -4, -2]], expected: -4 },
        { args: [[5]], expected: 5 },
        { args: [[-1, -1, -1, -7]], expected: -7 },
        { args: [[30000, 500, 100, 30000, 100, 30000, 100]], expected: 500 },
      ],
      hints: [
        "XOR não funciona: três cópias de x dão x ^ x ^ x = x.",
        "Olhe um bit de cada vez. Conte quantos números têm o bit i ligado. Se a contagem não for múltipla de 3, o número único tem esse bit ligado.",
        "Monte a resposta com res |= 1 << i. No bit 31, isso a torna negativa, que é exatamente o correto em complemento de dois.",
      ],
      solution: `function singleNumber(nums) {
  let res = 0;
  for (let i = 0; i < 32; i++) {
    let count = 0;
    for (const x of nums) count += (x >> i) & 1;
    if (count % 3 !== 0) res |= 1 << i;
  }
  return res;
}`,
      explanation: `<p>Generalização do XOR: em cada posição de bit, os números repetidos contribuem com múltiplos de 3, então <code>count % 3</code> é exatamente o bit do número único. São 32 passadas pelo array, ainda O(n). Existe uma versão de passada única com duas variáveis, <code>ones</code> e <code>twos</code>, que implementa um contador módulo 3 por bit: <code>ones = (ones ^ x) &amp; ~twos; twos = (twos ^ x) &amp; ~ones;</code>.</p>`,
      complexity: "Tempo O(32 · n) = O(n) · Espaço O(1)",
    },
    {
      id: "sum-of-two-integers",
      title: "Soma de Dois Inteiros",
      difficulty: "Difícil",
      leetcode: 371,
      fn: "getSum",
      params: ["a", "b"],
      description: `<p>Dados dois inteiros <code>a</code> e <code>b</code>, retorne a soma deles <b>sem usar os operadores <code>+</code> e <code>-</code></b>.</p>
<p>Os valores estão entre <code>-1000</code> e <code>1000</code>.</p>`,
      examples: [
        { input: "a = 1, b = 2", output: "3" },
        { input: "a = -5, b = -7", output: "-12" },
      ],
      starter: `function getSum(a, b) {
  // Sem + e sem -.
}`,
      tests: [
        { args: [1, 2], expected: 3 },
        { args: [2, 3], expected: 5 },
        { args: [-1, 1], expected: 0 },
        { args: [-5, -7], expected: -12 },
        { args: [0, 0], expected: 0 },
        { args: [1000, -1], expected: 999 },
        { args: [-1000, 999], expected: -1 },
      ],
      hints: [
        "Pense na soma binária coluna a coluna: 1 + 1 = 0 e vai 1. Que operador dá a soma sem o \"vai-um\"? E qual dá onde há \"vai-um\"?",
        "a ^ b é a soma sem os vai-um; (a & b) << 1 são os vai-um, já na posição onde devem ser somados.",
        "Repita: a = a ^ b, b = carry, até b === 0. Em JS os operadores trabalham em 32 bits, então negativos funcionam sozinhos (o vai-um sai pelo bit 31 e some).",
      ],
      solution: `function getSum(a, b) {
  while (b !== 0) {
    const carry = (a & b) << 1;
    a = a ^ b;
    b = carry;
  }
  return a;
}`,
      explanation: `<p>É o somador de um circuito digital: XOR calcula a soma de cada coluna ignorando o vai-um, e AND seguido de deslocamento calcula os vai-um. Somar esses dois números é o mesmo problema, então repetimos até não haver vai-um. Com negativos, o complemento de dois faz a conta dar certo: em <code>-1 + 1</code>, o vai-um percorre todos os bits e é descartado ao passar do bit 31, deixando 0. Em Python (inteiros sem limite) isso exigiria uma máscara de 32 bits; em JS o truncamento é automático.</p>`,
      complexity: "Tempo O(32) = O(1) · Espaço O(1)",
    },
  ],
});
