window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "math",
  order: 22,
  title: "Matemática & Simulação",
  level: "Intermediário",
  icon: "π",
  summary: "Problemas em que a estrutura de dados importa pouco e a chave é uma ideia numérica: manipular dígitos, evitar overflow, exponenciação rápida, MDC, crivo de primos, ciclos em sequências e contas feitas à mão, dígito a dígito.",
  signals: [
    "Operar sobre os DÍGITOS de um número (inverter, somar, verificar palíndromo)",
    "\"Se o resultado sair do intervalo de 32 bits, retorne 0\"",
    "Potência com expoente enorme, ou resultado \"módulo 10⁹ + 7\"",
    "Contar ou listar primos até n",
    "Sequência gerada por uma regra que pode entrar em loop",
    "Números como STRINGS grandes demais para caber num tipo numérico",
    "\"Implemente uma calculadora\" / avaliar uma expressão",
  ],
  lesson: [
    {
      title: "A ideia: dígitos com % 10 e divisão inteira",
      video: "videos/22-math.mp4",
      html: `
        <p>Em base 10, <code>x % 10</code> é o <b>último dígito</b> e a divisão inteira por 10 o <b>remove</b>. Esse par de operações percorre um número da direita para a esquerda:</p>
        <pre>while (x !== 0) { const d = x % 10; x = Math.trunc(x / 10); }</pre>
        <p>Para <b>montar</b> um número dígito a dígito, faça o caminho inverso: <code>r = r * 10 + d</code>.</p>
        <p>Detalhes do JavaScript:</p>
        <ul>
          <li>Não há divisão inteira. Use <code>Math.trunc(x / 10)</code>, que corta em direção ao zero. <code>Math.floor</code> erra com negativos: <code>Math.floor(-123 / 10) === -13</code>.</li>
          <li><code>%</code> mantém o sinal do dividendo: <code>-123 % 10 === -3</code>. Isso é conveniente para inverter números negativos sem tratar o sinal à parte.</li>
          <li>Truques com <code>| 0</code> também truncam, mas só funcionam dentro de 32 bits.</li>
        </ul>`,
    },
    {
      title: "Overflow: os limites de 32 bits",
      html: `
        <p>Muitos enunciados simulam um inteiro de 32 bits com sinal: de <code>-2³¹ = -2147483648</code> até <code>2³¹ - 1 = 2147483647</code>. Em JS os números são <code>double</code> e só perdem precisão acima de <code>Number.MAX_SAFE_INTEGER = 2⁵³ - 1</code>, então a conta em si não "estoura"; você precisa <b>verificar o limite explicitamente</b>.</p>
        <p>A forma "portável" (que funcionaria em C ou Java) checa <b>antes</b> de multiplicar: se <code>r &gt; Math.trunc(MAX / 10)</code>, ou se <code>r</code> é igual a esse valor e o próximo dígito é maior que 7, então <code>r * 10 + d</code> passaria do máximo.</p>
        <p>Acima de 2⁵³, use <code>BigInt</code> (<code>123n</code>) ou faça a conta como <b>string</b>, dígito a dígito. Em problemas "módulo 10⁹ + 7", aplique <code>%</code> a cada passo; produtos de dois valores perto de 10⁹ já passam de 2⁵³, então use BigInt nessa multiplicação.</p>`,
    },
    {
      title: "Exponenciação rápida",
      html: `
        <p>Calcular <code>x^n</code> multiplicando n vezes custa O(n). Com n = 2³¹ isso é inviável.</p>
        <p>Escreva o expoente em binário. <code>13 = 1101₂ = 8 + 4 + 1</code>, logo <code>x¹³ = x⁸ · x⁴ · x¹</code>. As potências <code>x, x², x⁴, x⁸, …</code> saem elevando ao quadrado a anterior. Então percorremos os bits de n: a cada passo a base é elevada ao quadrado, e quando o bit atual é 1 multiplicamos a base no resultado. São apenas <b>O(log n)</b> multiplicações.</p>
        <p>Expoente negativo: <code>x^(-n) = (1/x)^n</code>. Cuidado: em JS, use <code>n % 2</code> e <code>Math.floor(n / 2)</code> em vez de <code>n &amp; 1</code> e <code>n &gt;&gt; 1</code>. Para n = -2³¹, <code>-n = 2³¹</code> não cabe em int32 e os operadores de bit o transformam de volta em negativo.</p>`,
      code: `function fastPow(x, n) {
  if (n < 0) { x = 1 / x; n = -n; }
  let result = 1;
  while (n > 0) {
    if (n % 2 === 1) result *= x;   // bit atual ligado: entra no produto
    x *= x;                         // x, x², x⁴, x⁸, ...
    n = Math.floor(n / 2);          // próximo bit
  }
  return result;
}
// Com módulo: result = (result * x) % MOD; x = (x * x) % MOD  (use BigInt se passar de 2^53)`,
    },
    { title: "Veja funcionando: 3¹³", demo: "fast-pow" },
    {
      title: "MDC (Euclides) e crivo de Eratóstenes",
      html: `
        <p><b>Euclides:</b> <code>mdc(a, b) = mdc(b, a % b)</code>, e <code>mdc(a, 0) = a</code>. Todo divisor comum de a e b também divide <code>a % b</code>, então o par muda mas o MDC não. O resto cai rápido: O(log min(a, b)). O MMC sai de graça: <code>mmc(a, b) = a / mdc(a, b) * b</code> (dividir antes evita overflow).</p>
        <p><b>Crivo:</b> para achar todos os primos até n, em vez de testar cada número, <b>riscamos os múltiplos</b> de cada primo. Dois detalhes deixam o crivo rápido:</p>
        <ul>
          <li>Só precisamos de <code>p</code> com <code>p * p ≤ n</code>: todo composto ≤ n tem um fator primo ≤ √n.</li>
          <li>Comece a riscar em <code>p * p</code>: múltiplos menores, como <code>2p</code> ou <code>3p</code>, já foram riscados por primos menores.</li>
        </ul>
        <p>Custo: O(n log log n), praticamente linear.</p>`,
      code: `function mdc(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function crivo(n) {                       // primos < n
  const composto = new Uint8Array(n);
  const primos = [];
  for (let p = 2; p < n; p++) {
    if (composto[p]) continue;
    primos.push(p);
    for (let m = p * p; m < n; m += p) composto[m] = 1;
  }
  return primos;
}`,
    },
    { title: "Veja funcionando: crivo até 30", demo: "sieve" },
    {
      title: "Ciclos em sequências (Floyd)",
      html: `
        <p>Quando uma regra <code>x → f(x)</code> é aplicada repetidamente e os valores ficam presos num conjunto finito, a sequência <b>inevitavelmente</b> repete um valor e entra em ciclo. Pergunta típica: "chega a 1 ou fica em loop para sempre?".</p>
        <p>Duas formas de detectar:</p>
        <ul>
          <li><b>Set de vistos</b>: simples, O(tamanho do caminho) de memória.</li>
          <li><b>Tartaruga e lebre</b> (Floyd, o mesmo da lista ligada): <code>slow</code> anda 1 passo, <code>fast</code> anda 2. Se há ciclo, eles se encontram dentro dele. Memória O(1).</li>
        </ul>`,
      code: `function entraEmCiclo(start, f, alvo) {
  let slow = start, fast = f(start);
  while (fast !== alvo && slow !== fast) {
    slow = f(slow);
    fast = f(f(fast));
  }
  return fast !== alvo;               // encontraram-se fora do alvo → ciclo
}`,
    },
    {
      title: "Aritmética de strings, dígito a dígito",
      html: `
        <p>Quando os números não cabem num tipo numérico (ou o enunciado proíbe converter), refaça a conta do ensino fundamental: percorra os dígitos <b>da direita para a esquerda</b>, mantendo o <b>vai-um</b>. O dígito de um caractere é <code>c.charCodeAt(0) - 48</code> (ou <code>+c</code>).</p>
        <p>Na <b>multiplicação</b>, o produto dos dígitos <code>i</code> e <code>j</code> (contando da esquerda) cai nas posições <code>i + j</code> e <code>i + j + 1</code> de um array com <code>m + n</code> posições. Acumule tudo e propague os vai-uns.</p>
        <p>O mesmo espírito de <b>simulação</b> serve para expressões: leia caractere a caractere, monte números de vários dígitos com <code>num = num * 10 + d</code> e mantenha o estado (sinal atual, resultado parcial, pilha para parênteses).</p>`,
      code: `function somaStrings(a, b) {
  let i = a.length - 1, j = b.length - 1, carry = 0, out = [];
  while (i >= 0 || j >= 0 || carry) {
    const s = (i >= 0 ? +a[i--] : 0) + (j >= 0 ? +b[j--] : 0) + carry;
    out.push(s % 10);
    carry = Math.floor(s / 10);
  }
  return out.reverse().join("");
}`,
    },
    {
      title: "Armadilhas e complexidade",
      html: `
        <ul>
          <li><code>Math.floor</code> em vez de <code>Math.trunc</code> com números negativos.</li>
          <li>Verificar o overflow <b>depois</b> de já ter estourado (em linguagens de tamanho fixo o valor já está corrompido).</li>
          <li>Usar <code>&gt;&gt;</code> ou <code>&amp;</code> com números maiores que 2³¹ - 1: os operadores de bit truncam para 32 bits.</li>
          <li>Comparar floats com <code>===</code>: <code>0.1 + 0.2 !== 0.3</code>. Compare com tolerância.</li>
          <li>Esquecer casos de borda: 0, números negativos, 1 (não é primo), zeros à esquerda ("0" × "52" deve dar "0", não "00").</li>
        </ul>
        <p><b>Complexidade:</b> dígitos O(log₁₀ n) · exponenciação O(log n) · MDC O(log min(a, b)) · crivo O(n log log n) tempo e O(n) espaço · multiplicação de strings O(m · n).</p>`,
    },
  ],
  demos: [
    {
      id: "fast-pow",
      title: "Exponenciação rápida: 3¹³",
      frames: function () {
        let x = 3;
        let n = 13;
        const bitsMsb = n.toString(2).split("").map(Number);
        const L = bitsMsb.length;
        const colLabels = Array.from({ length: L }, (_, k) => `bit ${L - 1 - k}`);
        const pot = new Array(L).fill("");
        const F = [];
        let result = 1;
        const grid = () => [bitsMsb.slice(), pot.slice()];
        F.push({
          kind: "grid",
          grid: grid(),
          rowLabels: ["bits de 13", "3^(2^i)"],
          colLabels,
          vars: { result, base: x, n },
          note: "13 em binário é 1101 = 8 + 4 + 1, logo 3¹³ = 3⁸ · 3⁴ · 3¹. Vamos ler os bits da direita para a esquerda, elevando a base ao quadrado a cada passo.",
        });
        let i = 0;
        const usados = [];
        while (n > 0) {
          const col = L - 1 - i;
          const bit = n % 2;
          pot[col] = x;
          if (bit === 1) {
            const antes = result;
            result *= x;
            usados.push([1, col]);
            F.push({
              kind: "grid",
              grid: grid(),
              rowLabels: ["bits de 13", "3^(2^i)"],
              colLabels,
              active: [0, col],
              highlight: [[1, col]],
              done: usados.slice(),
              vars: { result, base: x, n },
              note: `Bit ${i} = 1 (n = ${n} é ímpar). A base atual vale 3^${2 ** i} = ${x}, então ela entra no produto: result = ${antes} × ${x} = <b>${result}</b>.`,
            });
          } else {
            F.push({
              kind: "grid",
              grid: grid(),
              rowLabels: ["bits de 13", "3^(2^i)"],
              colLabels,
              active: [0, col],
              done: usados.slice(),
              vars: { result, base: x, n },
              note: `Bit ${i} = 0 (n = ${n} é par). A potência 3^${2 ** i} = ${x} não faz parte do produto; result continua ${result}.`,
            });
          }
          x = x * x;
          n = Math.floor(n / 2);
          i++;
          if (n > 0) {
            F.push({
              kind: "grid",
              grid: grid(),
              rowLabels: ["bits de 13", "3^(2^i)"],
              colLabels,
              done: usados.slice(),
              vars: { result, base: x, n },
              note: `Base ao quadrado: agora vale 3^${2 ** i} = ${x}. n = ${n} (descartamos o bit já lido).`,
            });
          }
        }
        F.push({
          kind: "grid",
          grid: grid(),
          rowLabels: ["bits de 13", "3^(2^i)"],
          colLabels,
          done: usados.slice(),
          vars: { result },
          note: `n chegou a 0. 3¹³ = 3 × 81 × 6561 = <b>${result}</b>, com ${usados.length} multiplicações no resultado e ${i - 1} quadrados, em vez de 12 multiplicações seguidas. Com n = 2³¹ seriam cerca de 31 passos.`,
        });
        return F;
      },
    },
    {
      id: "sieve",
      title: "Crivo de Eratóstenes até 30",
      frames: function () {
        const N = 30;
        const ROWS = 3;
        const COLS = 10;
        const composto = new Array(N + 1).fill(false);
        composto[0] = composto[1] = true;
        const pos = (v) => [Math.floor((v - 1) / COLS), (v - 1) % COLS];
        const grid = (mostrar) =>
          Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: COLS }, (_, c) => {
              const v = r * COLS + c + 1;
              return composto[v] && !(mostrar && mostrar.has(v)) ? "×" : v;
            })
          );
        const primosConfirmados = [];
        const F = [];
        F.push({
          kind: "grid",
          grid: grid(),
          note: "Números de 1 a 30. O 1 não é primo e já começa riscado (×). Vamos processar cada p com p × p ≤ 30, ou seja, p ≤ 5.",
        });
        for (let p = 2; p * p <= N; p++) {
          if (composto[p]) {
            F.push({
              kind: "grid",
              grid: grid(),
              active: pos(p),
              done: primosConfirmados.map(pos),
              vars: { p },
              note: `${p} já está riscado (é múltiplo de um primo menor). Seus múltiplos também já foram riscados, então pulamos.`,
            });
            continue;
          }
          primosConfirmados.push(p);
          const marcados = [];
          for (let m = p * p; m <= N; m += p) {
            if (!composto[m]) marcados.push(m);
            composto[m] = true;
          }
          F.push({
            kind: "grid",
            grid: grid(new Set(marcados)),
            active: pos(p),
            highlight: marcados.map(pos),
            done: primosConfirmados.map(pos),
            vars: { p, "começa em": p * p },
            note: `${p} não foi riscado, então é <b>primo</b>. Riscamos seus múltiplos a partir de ${p}² = ${p * p}, de ${p} em ${p}. Riscados agora: ${marcados.length ? marcados.join(", ") : "nenhum novo"}. Múltiplos menores que ${p * p} já tinham sido riscados.`,
          });
          F.push({
            kind: "grid",
            grid: grid(),
            done: primosConfirmados.map(pos),
            vars: { p },
            note: `Múltiplos de ${p} riscados.`,
          });
        }
        const primos = [];
        for (let v = 2; v <= N; v++) if (!composto[v]) primos.push(v);
        F.push({
          kind: "grid",
          grid: grid(),
          done: primos.map(pos),
          vars: { primos: primos.length },
          note: `6 × 6 = 36 &gt; 30, então paramos: todo composto até 30 tem um fator ≤ 5 e já foi riscado. Os que sobraram são primos: ${primos.join(", ")} (${primos.length} no total).`,
        });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "palindrome-number",
      title: "Número Palíndromo",
      difficulty: "Fácil",
      leetcode: 9,
      fn: "isPalindrome",
      params: ["x"],
      description: `<p>Dado um inteiro <code>x</code>, retorne <code>true</code> se ele for um palíndromo (lido igual de trás para frente) e <code>false</code> caso contrário.</p>
<p>Desafio: resolva sem converter o número para string.</p>`,
      examples: [
        { input: "x = 121", output: "true" },
        { input: "x = -121", output: "false", explanation: "De trás para frente fica 121-." },
        { input: "x = 10", output: "false" },
      ],
      starter: `function isPalindrome(x) {
  
}`,
      tests: [
        { args: [121], expected: true },
        { args: [-121], expected: false },
        { args: [10], expected: false },
        { args: [0], expected: true },
        { args: [12321], expected: true },
        { args: [1221], expected: true },
        { args: [123], expected: false },
      ],
      hints: [
        "Negativos nunca são palíndromos. Números terminados em 0 (exceto o próprio 0) também não.",
        "Inverta só a METADE direita: tire dígitos de x com % 10 e monte rev = rev * 10 + d enquanto x > rev.",
        "No fim, compare x === rev (quantidade par de dígitos) ou x === Math.trunc(rev / 10) (ímpar, o dígito do meio fica em rev).",
      ],
      solution: `function isPalindrome(x) {
  if (x < 0 || (x % 10 === 0 && x !== 0)) return false;
  let rev = 0;
  while (x > rev) {
    rev = rev * 10 + (x % 10);
    x = Math.trunc(x / 10);
  }
  return x === rev || x === Math.trunc(rev / 10);
}`,
      explanation: `<p>Extração de dígitos com <code>% 10</code> e <code>Math.trunc(x / 10)</code>. Inverter só metade evita qualquer risco de overflow e para no meio: quando <code>rev</code> alcança <code>x</code>, já temos as duas metades para comparar. O caso "termina em 0" precisa ser tratado antes, porque a metade invertida perderia esse zero.</p>`,
      complexity: "Tempo O(log₁₀ n) · Espaço O(1)",
    },
    {
      id: "plus-one",
      title: "Mais Um",
      difficulty: "Fácil",
      leetcode: 66,
      fn: "plusOne",
      params: ["digits"],
      description: `<p>Um inteiro grande não negativo é representado pelo array <code>digits</code>, do dígito mais significativo para o menos significativo, sem zeros à esquerda.</p>
<p>Some 1 ao número e retorne o array de dígitos resultante.</p>`,
      examples: [
        { input: "digits = [1,2,3]", output: "[1,2,4]" },
        { input: "digits = [9,9]", output: "[1,0,0]" },
      ],
      starter: `function plusOne(digits) {
  
}`,
      tests: [
        { args: [[1, 2, 3]], expected: [1, 2, 4] },
        { args: [[4, 3, 2, 1]], expected: [4, 3, 2, 2] },
        { args: [[9]], expected: [1, 0] },
        { args: [[9, 9, 9]], expected: [1, 0, 0, 0] },
        { args: [[0]], expected: [1] },
        { args: [[1, 9, 9]], expected: [2, 0, 0] },
        { args: [[6, 1, 4, 5, 3, 9, 0, 1, 9, 5, 1, 8, 6, 7, 0, 5, 5, 4, 3]], expected: [6, 1, 4, 5, 3, 9, 0, 1, 9, 5, 1, 8, 6, 7, 0, 5, 5, 4, 4] },
      ],
      hints: [
        "Não converta para número: o array pode ter mais dígitos do que cabe com precisão num Number.",
        "Ande da direita para a esquerda. Se o dígito é menor que 9, some 1 e retorne. Se é 9, ele vira 0 e o vai-um segue.",
        "Se todos eram 9, o resultado é 1 seguido de zeros: adicione 1 no início.",
      ],
      solution: `function plusOne(digits) {
  for (let i = digits.length - 1; i >= 0; i--) {
    if (digits[i] < 9) {
      digits[i]++;
      return digits;
    }
    digits[i] = 0;
  }
  digits.unshift(1);
  return digits;
}`,
      explanation: `<p>Aritmética dígito a dígito com vai-um, no seu caso mais simples. O vai-um só continua enquanto encontra 9, então na maioria dos casos o loop para logo no fim do array. O último teste mostra por que não converter: um número com 19 dígitos passa de 2⁵³ e perderia precisão.</p>`,
      complexity: "Tempo O(n) · Espaço O(1) (O(n) apenas quando todos são 9)",
    },
    {
      id: "happy-number",
      title: "Número Feliz",
      difficulty: "Fácil",
      leetcode: 202,
      fn: "isHappy",
      params: ["n"],
      description: `<p>Um número é <b>feliz</b> se, ao substituí-lo repetidamente pela soma dos quadrados de seus dígitos, ele chega a <code>1</code>. Se o processo entrar num ciclo que não inclui 1, o número não é feliz.</p>
<p>Dado <code>n</code> positivo, retorne <code>true</code> se ele for feliz.</p>`,
      examples: [
        { input: "n = 19", output: "true", explanation: "1² + 9² = 82 → 8² + 2² = 68 → 6² + 8² = 100 → 1² + 0² + 0² = 1." },
        { input: "n = 2", output: "false" },
      ],
      starter: `function isHappy(n) {
  
}`,
      tests: [
        { args: [19], expected: true },
        { args: [2], expected: false },
        { args: [1], expected: true },
        { args: [7], expected: true },
        { args: [4], expected: false },
        { args: [100], expected: true },
        { args: [116], expected: false },
      ],
      hints: [
        "Escreva next(n): some o quadrado de cada dígito usando % 10 e Math.trunc(n / 10).",
        "A sequência ou chega a 1, ou repete algum valor (os valores ficam limitados a poucas centenas). Repetir = ciclo = não feliz.",
        "Detecte o ciclo com um Set, ou com tartaruga e lebre (slow = next(slow), fast = next(next(fast))) para memória O(1).",
      ],
      solution: `function isHappy(n) {
  const next = (x) => {
    let s = 0;
    while (x > 0) {
      const d = x % 10;
      s += d * d;
      x = Math.trunc(x / 10);
    }
    return s;
  };
  let slow = n, fast = next(n);
  while (fast !== 1 && slow !== fast) {
    slow = next(slow);
    fast = next(next(fast));
  }
  return fast === 1;
}`,
      explanation: `<p>Dígitos + <b>detecção de ciclo</b>. Um número de d dígitos vai para no máximo 81·d, então a sequência cai rapidamente abaixo de algumas centenas e precisa repetir valores. Floyd trata a sequência como uma lista ligada implícita: se há ciclo sem o 1, a lebre alcança a tartaruga; se chega a 1, a lebre chega primeiro (e 1 → 1 também é um ciclo, só que o "feliz").</p>`,
      complexity: "Tempo O(log n) · Espaço O(1)",
    },
    {
      id: "reverse-integer",
      title: "Inverter Inteiro",
      difficulty: "Médio",
      leetcode: 7,
      fn: "reverse",
      params: ["x"],
      description: `<p>Dado um inteiro de 32 bits com sinal <code>x</code>, retorne <code>x</code> com os dígitos invertidos. Se o resultado sair do intervalo <code>[-2³¹, 2³¹ - 1]</code>, retorne <code>0</code>.</p>
<p>Suponha que o ambiente não permite guardar inteiros de 64 bits.</p>`,
      examples: [
        { input: "x = 123", output: "321" },
        { input: "x = -123", output: "-321" },
        { input: "x = 120", output: "21" },
      ],
      starter: `function reverse(x) {
  
}`,
      tests: [
        { args: [123], expected: 321 },
        { args: [-123], expected: -321 },
        { args: [120], expected: 21 },
        { args: [0], expected: 0 },
        { args: [1534236469], expected: 0 },
        { args: [-2147483648], expected: 0 },
        { args: [1463847412], expected: 2147483641 },
        { args: [-2147483412], expected: -2143847412 },
      ],
      hints: [
        "Use d = x % 10 e x = Math.trunc(x / 10). Em JS, % preserva o sinal, então negativos funcionam sem tratamento especial.",
        "Monte r = r * 10 + d. Antes de multiplicar, verifique se o resultado vai sair do intervalo.",
        "Estoura para cima se r > 214748364, ou r === 214748364 e d > 7. Para baixo: r < -214748364, ou r === -214748364 e d < -8.",
      ],
      solution: `function reverse(x) {
  const MAX10 = 214748364;   // Math.trunc((2 ** 31 - 1) / 10)
  let r = 0;
  while (x !== 0) {
    const d = x % 10;
    x = Math.trunc(x / 10);
    if (r > MAX10 || (r === MAX10 && d > 7)) return 0;
    if (r < -MAX10 || (r === -MAX10 && d < -8)) return 0;
    r = r * 10 + d;
  }
  return r;
}`,
      explanation: `<p>Montagem de número dígito a dígito com <b>checagem de overflow antes</b> da operação: como <code>r * 10 + d</code> poderia estourar, comparamos <code>r</code> com <code>MAX / 10</code> e, no empate, olhamos o último dígito (7 para o máximo 2147483647, 8 para o mínimo -2147483648). Em JS daria para montar e checar depois, mas o enunciado pede a versão que funciona em qualquer linguagem. O teste 1534236469 invertido daria 9646324351, fora do intervalo.</p>`,
      complexity: "Tempo O(log₁₀ x) · Espaço O(1)",
    },
    {
      id: "pow-x-n",
      title: "Pow(x, n)",
      difficulty: "Médio",
      leetcode: 50,
      fn: "myPow",
      params: ["x", "n"],
      compare: "float",
      description: `<p>Implemente <code>pow(x, n)</code>, que calcula <code>x</code> elevado a <code>n</code>, sem usar <code>Math.pow</code> nem <code>**</code>.</p>
<p><code>n</code> é um inteiro de 32 bits (pode ser negativo, inclusive <code>-2³¹</code>). Respostas com erro de até 1e-5 são aceitas.</p>`,
      examples: [
        { input: "x = 2.00000, n = 10", output: "1024.00000" },
        { input: "x = 2.10000, n = 3", output: "9.26100" },
        { input: "x = 2.00000, n = -2", output: "0.25000", explanation: "2⁻² = 1/2² = 1/4." },
      ],
      starter: `function myPow(x, n) {
  
}`,
      tests: [
        { args: [2, 10], expected: 1024 },
        { args: [2.1, 3], expected: 9.261 },
        { args: [2, -2], expected: 0.25 },
        { args: [0.5, 0], expected: 1 },
        { args: [-2, 3], expected: -8 },
        { args: [1, -2147483648], expected: 1 },
        { args: [2, -2147483648], expected: 0 },
        { args: [-1, 2147483647], expected: -1 },
      ],
      hints: [
        "Multiplicar n vezes é O(n): com n ≈ 2·10⁹ fica lento demais. Use x^n = (x²)^(n/2).",
        "Expoente negativo: troque x por 1/x e n por -n.",
        "Leia os bits de n com n % 2 e Math.floor(n / 2), não com & e >>: -(-2³¹) = 2³¹ não cabe em 32 bits com sinal.",
      ],
      solution: `function myPow(x, n) {
  if (n < 0) {
    x = 1 / x;
    n = -n;
  }
  let result = 1;
  while (n > 0) {
    if (n % 2 === 1) result *= x;
    x *= x;
    n = Math.floor(n / 2);
  }
  return result;
}`,
      explanation: `<p>Exponenciação rápida: cada bit 1 do expoente contribui com a potência <code>x^(2^i)</code> correspondente, e essas potências saem de elevar ao quadrado repetidamente. São no máximo 32 iterações. A armadilha clássica é n = -2³¹: em linguagens com int de 32 bits, <code>-n</code> estoura; em JS, o perigo é usar operadores de bit, que reconverteriam 2³¹ para -2³¹.</p>`,
      complexity: "Tempo O(log n) · Espaço O(1)",
    },
    {
      id: "count-primes",
      title: "Contar Primos",
      difficulty: "Médio",
      leetcode: 204,
      fn: "countPrimes",
      params: ["n"],
      description: `<p>Dado um inteiro <code>n</code>, retorne a quantidade de números primos <b>estritamente menores</b> que <code>n</code>.</p>`,
      examples: [
        { input: "n = 10", output: "4", explanation: "2, 3, 5 e 7." },
        { input: "n = 0", output: "0" },
      ],
      starter: `function countPrimes(n) {
  
}`,
      tests: [
        { args: [10], expected: 4 },
        { args: [0], expected: 0 },
        { args: [1], expected: 0 },
        { args: [2], expected: 0 },
        { args: [3], expected: 1 },
        { args: [30], expected: 10 },
        { args: [10000], expected: 1229 },
      ],
      hints: [
        "Testar cada número com divisões até √k custa O(n√n). Dá para fazer bem melhor riscando múltiplos.",
        "Crivo de Eratóstenes: um array de booleanos; para cada p ainda não riscado, risque p², p² + p, p² + 2p, ...",
        "Só é preciso rodar o loop externo enquanto p * p < n. No final, conte os não riscados de 2 até n - 1.",
      ],
      solution: `function countPrimes(n) {
  if (n < 3) return 0;
  const composto = new Uint8Array(n);
  for (let p = 2; p * p < n; p++) {
    if (composto[p]) continue;
    for (let m = p * p; m < n; m += p) composto[m] = 1;
  }
  let count = 0;
  for (let i = 2; i < n; i++) if (!composto[i]) count++;
  return count;
}`,
      explanation: `<p>Crivo de Eratóstenes, exatamente como na demo. Começar em <code>p²</code> e parar o loop externo em √n são as duas otimizações que importam. <code>Uint8Array</code> usa 1 byte por posição e já começa zerado, o que é bem mais leve que um array de booleanos comum para n na casa dos milhões.</p>`,
      complexity: "Tempo O(n log log n) · Espaço O(n)",
    },
    {
      id: "multiply-strings",
      title: "Multiplicar Strings",
      difficulty: "Médio",
      leetcode: 43,
      fn: "multiply",
      params: ["num1", "num2"],
      description: `<p>Dados dois inteiros não negativos <code>num1</code> e <code>num2</code> representados como strings, retorne o produto deles, também como string.</p>
<p>Não use bibliotecas de inteiros grandes (nem <code>BigInt</code>) e não converta as entradas diretamente para número.</p>`,
      examples: [
        { input: 'num1 = "2", num2 = "3"', output: '"6"' },
        { input: 'num1 = "123", num2 = "456"', output: '"56088"' },
      ],
      starter: `function multiply(num1, num2) {
  
}`,
      tests: [
        { args: ["2", "3"], expected: "6" },
        { args: ["123", "456"], expected: "56088" },
        { args: ["0", "52"], expected: "0" },
        { args: ["999", "999"], expected: "998001" },
        { args: ["9", "99"], expected: "891" },
        { args: ["123456789", "987654321"], expected: "121932631112635269" },
      ],
      hints: [
        "O produto de um número com m dígitos por outro com n dígitos tem no máximo m + n dígitos. Crie um array de zeros desse tamanho.",
        "O produto dos dígitos num1[i] e num2[j] contribui para as posições i + j (vai-um) e i + j + 1 (unidade) do resultado.",
        "Percorra i e j de trás para frente: some o produto em pos[i + j + 1], depois mova o excesso (Math.floor(soma / 10)) para pos[i + j]. No final, remova os zeros à esquerda.",
      ],
      solution: `function multiply(num1, num2) {
  if (num1 === "0" || num2 === "0") return "0";
  const m = num1.length, n = num2.length;
  const pos = new Array(m + n).fill(0);
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      const mul = (num1.charCodeAt(i) - 48) * (num2.charCodeAt(j) - 48);
      const sum = mul + pos[i + j + 1];
      pos[i + j + 1] = sum % 10;
      pos[i + j] += Math.floor(sum / 10);
    }
  }
  let k = 0;
  while (k < pos.length - 1 && pos[k] === 0) k++;
  return pos.slice(k).join("");
}`,
      explanation: `<p>A multiplicação do caderno, organizada por <b>posição</b>: em vez de montar linhas parciais e somá-las, cada par de dígitos deposita seu produto diretamente nas casas <code>i + j</code> e <code>i + j + 1</code>. Como percorremos da direita para a esquerda, o vai-um em <code>pos[i + j]</code> é absorvido nas iterações seguintes. O último teste dá cerca de 1,2·10¹⁷, acima de 2⁵³, então a conversão para Number perderia dígitos.</p>`,
      complexity: "Tempo O(m · n) · Espaço O(m + n)",
    },
    {
      id: "basic-calculator",
      title: "Calculadora Básica",
      difficulty: "Difícil",
      leetcode: 224,
      fn: "calculate",
      params: ["s"],
      description: `<p>Dada uma string <code>s</code> com uma expressão válida, avalie-a e retorne o resultado. A expressão contém dígitos, <code>+</code>, <code>-</code>, parênteses e espaços.</p>
<p>O <code>-</code> também pode ser <b>unário</b> (como em <code>"-(2+3)"</code> ou <code>"1-(-2)"</code>). Não use <code>eval</code>.</p>`,
      examples: [
        { input: 's = "1 + 1"', output: "2" },
        { input: 's = " 2-1 + 2 "', output: "3" },
        { input: 's = "(1+(4+5+2)-3)+(6+8)"', output: "23" },
      ],
      starter: `function calculate(s) {
  
}`,
      tests: [
        { args: ["1 + 1"], expected: 2 },
        { args: [" 2-1 + 2 "], expected: 3 },
        { args: ["(1+(4+5+2)-3)+(6+8)"], expected: 23 },
        { args: ["-(2+3)"], expected: -5 },
        { args: ["1-(     -2)"], expected: 3 },
        { args: ["2147483647"], expected: 2147483647 },
        { args: ["- (3 + (4 + 5))"], expected: -12 },
        { args: ["10 - (2 - (3 - 4))"], expected: 7 },
      ],
      hints: [
        "Sem parênteses é só uma simulação: leia números de vários dígitos (num = num * 10 + d), e ao achar + ou - some sign * num ao resultado e atualize sign.",
        "Um '(' começa uma subexpressão nova. Guarde numa pilha o resultado acumulado até ali e o sinal que vem antes do parêntese, e recomece com result = 0, sign = 1.",
        "No ')', feche o número pendente, desempilhe o sinal e o resultado anterior: result = anterior + sinal * result. O '-' unário funciona sozinho, porque é tratado como 0 - (...).",
      ],
      solution: `function calculate(s) {
  const stack = [];
  let result = 0, num = 0, sign = 1;
  for (const c of s) {
    if (c >= "0" && c <= "9") {
      num = num * 10 + (c.charCodeAt(0) - 48);
    } else if (c === "+" || c === "-") {
      result += sign * num;
      num = 0;
      sign = c === "+" ? 1 : -1;
    } else if (c === "(") {
      stack.push(result, sign);
      result = 0;
      sign = 1;
    } else if (c === ")") {
      result += sign * num;
      num = 0;
      const prevSign = stack.pop();
      const prevResult = stack.pop();
      result = prevResult + prevSign * result;
    }
  }
  return result + sign * num;
}`,
      explanation: `<p><b>Simulação</b> com estado mínimo: <code>result</code> (soma até agora), <code>num</code> (número sendo lido, dígito a dígito) e <code>sign</code> (sinal que será aplicado a ele). Parênteses abrem um "contexto" novo; a pilha guarda o contexto anterior e o sinal que multiplica o parêntese inteiro. O menos unário não precisa de tratamento especial: em <code>"-(2+3)"</code> o resultado parcial é 0 e o sinal é -1, ou seja, 0 - 5. Cada caractere é processado uma vez.</p>`,
      complexity: "Tempo O(n) · Espaço O(n) (profundidade dos parênteses)",
    },
  ],
});
