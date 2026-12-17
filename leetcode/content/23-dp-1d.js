window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "dp-1d",
  order: 23,
  title: "Programação Dinâmica 1D",
  level: "Avançado",
  icon: "🧮",
  summary: "Quebrar o problema em subproblemas menores que se REPETEM, resolver cada um uma única vez e guardar a resposta numa tabela dp[i].",
  signals: [
    "Pede o NÚMERO DE MANEIRAS, o MÍNIMO/MÁXIMO, ou \"é possível?\"",
    "A decisão em cada posição depende das decisões anteriores (pegar ou pular, 1 ou 2 passos...)",
    "A solução recursiva óbvia recalcula as mesmas coisas várias vezes",
    "Entrada linear (array, string, número n) e a resposta para o prefixo i ajuda a calcular a de i + 1",
    "Guloso parece funcionar mas tem contraexemplo (ex.: troco com moedas [1, 3, 4] para 6)",
  ],
  lesson: [
    {
      title: "A ideia: não resolva a mesma coisa duas vezes",
      video: "videos/23-dp-1d.mp4",
      html: `
        <p>Programação Dinâmica (DP) é <b>recursão + memória</b>. Ela vale quando o problema tem duas propriedades:</p>
        <ul>
          <li><b>Subestrutura ótima</b>: a resposta do problema grande pode ser montada a partir das respostas de problemas menores do mesmo tipo.</li>
          <li><b>Subproblemas sobrepostos</b>: os mesmos problemas menores aparecem <b>muitas vezes</b>.</li>
        </ul>
        <p>Exemplo clássico: <code>fib(n) = fib(n−1) + fib(n−2)</code>. A recursão direta chama <code>fib(3)</code>, <code>fib(2)</code>... de novo e de novo — o número de chamadas cresce como <b>O(2ⁿ)</b>.
        Se guardarmos cada resultado na primeira vez, cada <code>fib(k)</code> é calculado <b>uma vez</b> → <b>O(n)</b>.</p>
        <p>Veja na animação: primeiro a árvore de chamadas ingênua (os nós destacados são trabalho <b>repetido</b>), depois a mesma árvore com memoização.</p>`,
    },
    { title: "Veja funcionando: a árvore de recursão de fib(5)", demo: "fib-tree" },
    {
      title: "O método em 5 passos (decore isto!)",
      html: `
        <p>Todo problema de DP é resolvido respondendo às mesmas 5 perguntas. Exemplo: <b>Climbing Stairs</b> (de quantas formas subo n degraus dando passos de 1 ou 2?).</p>
        <ol>
          <li><b>Estado</b> — o que <code>dp[i]</code> significa, <b>em palavras</b>.<br><i>dp[i] = número de formas de chegar exatamente ao degrau i.</i></li>
          <li><b>Transição (recorrência)</b> — como <code>dp[i]</code> se calcula a partir de estados menores. Pense na <b>última decisão</b>.<br><i>O último passo foi de 1 (vim de i−1) ou de 2 (vim de i−2): dp[i] = dp[i−1] + dp[i−2].</i></li>
          <li><b>Casos base</b> — os menores estados, que não dependem de ninguém.<br><i>dp[0] = 1 (uma forma: não andar), dp[1] = 1.</i></li>
          <li><b>Ordem de cálculo</b> — quem precisa estar pronto antes de quem.<br><i>dp[i] usa i−1 e i−2 → calcule i crescente.</i></li>
          <li><b>Resposta final</b> — qual estado responde à pergunta.<br><i>dp[n].</i></li>
        </ol>
        <p>O passo 1 é o mais importante e o mais difícil. Se a transição não "fecha", quase sempre o <b>estado</b> está mal definido — ajuste o significado de <code>dp[i]</code> (ex.: "terminando em i" vs. "usando os i primeiros").</p>`,
    },
    {
      title: "Evolução 1 e 2: recursão ingênua → memoização (top-down)",
      html: `
        <p>Comece escrevendo a recorrência como uma função recursiva — é a tradução direta dos passos 2 e 3. Depois adicione um <b>cache</b>: antes de calcular, veja se já sabe a resposta.</p>
        <p>Isso se chama <b>top-down</b>: começamos do problema grande (<code>n</code>) e descemos só até os subproblemas realmente necessários.</p>`,
      code: `// 1) Recursão ingênua: correta, mas O(2^n)
function climb(n) {
  if (n <= 1) return 1;                       // casos base
  return climb(n - 1) + climb(n - 2);         // transição
}

// 2) Memoização (top-down): O(n) tempo, O(n) espaço
function climbMemo(n, memo = new Map()) {
  if (n <= 1) return 1;
  if (memo.has(n)) return memo.get(n);        // já calculado? devolve na hora
  const r = climbMemo(n - 1, memo) + climbMemo(n - 2, memo);
  memo.set(n, r);                             // guarda para a próxima vez
  return r;
}`,
    },
    {
      title: "Evolução 3 e 4: tabulação (bottom-up) → espaço O(1)",
      html: `
        <p><b>Bottom-up</b>: em vez de recursão, preenchemos a tabela <code>dp</code> do menor estado para o maior (passo 4, a ordem). Sem pilha de recursão, sem risco de <i>stack overflow</i>.</p>
        <p>Por fim, repare que <code>dp[i]</code> só olha para <code>dp[i−1]</code> e <code>dp[i−2]</code>: não precisamos da tabela inteira, só de <b>duas variáveis</b>.</p>`,
      code: `// 3) Tabulação (bottom-up): O(n) tempo, O(n) espaço
function climbTab(n) {
  const dp = new Array(n + 1).fill(0);
  dp[0] = 1;                                  // casos base
  dp[1] = 1;
  for (let i = 2; i <= n; i++) {              // ordem: i crescente
    dp[i] = dp[i - 1] + dp[i - 2];            // transição
  }
  return dp[n];                               // resposta
}

// 4) Otimização de espaço: O(n) tempo, O(1) espaço
function climbO1(n) {
  let prev2 = 1, prev1 = 1;                   // dp[i-2], dp[i-1]
  for (let i = 2; i <= n; i++) {
    const cur = prev1 + prev2;
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
    },
    { title: "Veja funcionando: tabela de House Robber", demo: "house-robber" },
    {
      title: "As famílias de DP 1D",
      html: `
        <p>Quase todo DP 1D cai num destes formatos de transição:</p>
        <ul>
          <li><b>Contar caminhos</b> — soma das opções: <code>dp[i] = dp[i−1] + dp[i−2]</code> (Climbing Stairs, Decode Ways).</li>
          <li><b>Pegar ou pular</b> — máximo entre as decisões: <code>dp[i] = max(dp[i−1], dp[i−2] + nums[i])</code> (House Robber).</li>
          <li><b>Mínimo sobre escolhas</b> — testa cada opção: <code>dp[a] = min(dp[a − moeda] + 1)</code> para cada moeda (Coin Change).</li>
          <li><b>Olhar todos os anteriores</b> — <code>dp[i]</code> depende de <b>qualquer</b> <code>j &lt; i</code>: O(n²) (LIS, Word Break).</li>
        </ul>
        <p><b>Dica de estado:</b> "<code>dp[i]</code> = resposta usando os <b>i primeiros</b> elementos" (prefixo) ou "<code>dp[i]</code> = melhor resposta que <b>termina exatamente em i</b>". No segundo caso, a resposta final costuma ser <code>max(dp)</code>, não <code>dp[n−1]</code>.</p>`,
    },
    {
      title: "Armadilhas comuns + complexidade",
      html: `
        <ul>
          <li>Começar pelo código sem escrever o <b>estado em palavras</b>. Escreva antes: "dp[i] = ...".</li>
          <li>Errar o <b>tamanho</b> da tabela: com estado "i primeiros elementos", o array tem <code>n + 1</code> posições e <code>dp[0]</code> é o caso "vazio".</li>
          <li>Casos base errados (ex.: <code>dp[0] = 0</code> em contagem, quando "não fazer nada" é <b>1</b> forma).</li>
          <li>Usar <code>0</code> como "impossível" num problema de mínimo — use <code>Infinity</code> e converta para <code>-1</code> no final.</li>
          <li>Na memoização, esquecer de <b>guardar</b> o resultado (vira recursão ingênua de novo).</li>
        </ul>
        <p><b>Complexidade:</b> (nº de estados) × (custo de cada transição). Ex.: n estados × O(1) = O(n); n estados × olhar todos os anteriores = O(n²).</p>`,
    },
  ],
  demos: [
    {
      id: "fib-tree",
      title: "fib(5): recursão ingênua × memoização",
      frames: function () {
        const F = [];
        const label = (n) => "f(" + n + ")";
        let tree = [];
        const snap = () => Array.from({ length: tree.length }, (_, i) => (tree[i] === undefined ? null : tree[i]));
        F.push({ kind: "text", note: "Vamos calcular <b>fib(5)</b> com a recursão direta <code>fib(n) = fib(n−1) + fib(n−2)</code>, com fib(0) = 0 e fib(1) = 1. Filho da esquerda = n−1, da direita = n−2." });

        // Fase 1: recursão ingênua
        const seen = new Set();
        const repeated = [];
        const done = [];
        let calls = 0;
        function naive(n, pos) {
          tree[pos] = label(n);
          calls++;
          const rep = seen.has(n) && n > 1;
          if (rep) repeated.push(pos);
          seen.add(n);
          let note;
          if (n <= 1) note = `${label(n)} é <b>caso base</b> → retorna ${n} direto.`;
          else if (rep) note = `${label(n)} <b>DE NOVO!</b> Já calculamos esse valor antes, mas a recursão ingênua refaz toda a subárvore.`;
          else note = `Chamando ${label(n)} → precisa de ${label(n - 1)} e ${label(n - 2)}.`;
          F.push({ kind: "tree", tree: snap(), active: pos, highlight: repeated.slice(), done: done.slice(), vars: { chamadas: calls }, note });
          const r = n <= 1 ? n : naive(n - 1, 2 * pos + 1) + naive(n - 2, 2 * pos + 2);
          done.push(pos);
          return r;
        }
        const result = naive(5, 0);
        F.push({
          kind: "tree",
          tree: snap(),
          highlight: repeated.slice(),
          vars: { chamadas: calls, "fib(5)": result },
          note: `Resultado ${result}, mas foram <b>${calls} chamadas</b>. Os nós destacados repetem trabalho já feito (f(3) duas vezes, f(2) três vezes). Isso cresce como O(2ⁿ): fib(40) faria centenas de milhões de chamadas!`,
        });

        // Fase 2: memoização
        tree = [];
        const memo = new Map();
        const memoChips = () => [{ label: "memo", items: [...memo].map(([k, v]) => label(k) + "=" + v) }];
        const hits = [];
        const done2 = [];
        let calls2 = 0;
        F.push({ kind: "text", note: "Agora com <b>memoização</b>: antes de calcular f(n), olhamos num mapa <code>memo</code>. Depois de calcular, guardamos lá." });
        function memoFib(n, pos) {
          tree[pos] = label(n);
          calls2++;
          if (n <= 1) {
            done2.push(pos);
            F.push({ kind: "tree", tree: snap(), active: pos, highlight: hits.slice(), done: done2.slice(), aux: memoChips(), vars: { chamadas: calls2 }, note: `${label(n)} é caso base → retorna ${n}.` });
            return n;
          }
          if (memo.has(n)) {
            hits.push(pos);
            done2.push(pos);
            F.push({ kind: "tree", tree: snap(), active: pos, highlight: hits.slice(), done: done2.slice(), aux: memoChips(), vars: { chamadas: calls2 }, note: `${label(n)} já está no memo (= ${memo.get(n)}) → retorna <b>na hora</b>, sem descer. A subárvore inteira foi economizada!` });
            return memo.get(n);
          }
          F.push({ kind: "tree", tree: snap(), active: pos, highlight: hits.slice(), done: done2.slice(), aux: memoChips(), vars: { chamadas: calls2 }, note: `${label(n)} não está no memo → precisa calcular ${label(n - 1)} + ${label(n - 2)}.` });
          const r = memoFib(n - 1, 2 * pos + 1) + memoFib(n - 2, 2 * pos + 2);
          memo.set(n, r);
          done2.push(pos);
          F.push({ kind: "tree", tree: snap(), active: pos, highlight: hits.slice(), done: done2.slice(), aux: memoChips(), vars: { chamadas: calls2 }, note: `${label(n)} = ${r}. Guarda <b>memo[${n}] = ${r}</b>.` });
          return r;
        }
        const r2 = memoFib(5, 0);
        F.push({
          kind: "tree",
          tree: snap(),
          highlight: hits.slice(),
          done: done2.slice(),
          aux: memoChips(),
          vars: { chamadas: calls2, "fib(5)": r2 },
          note: `Mesmo resultado (${r2}) com só <b>${calls2} chamadas</b> em vez de ${calls}. Cada f(k) é calculado uma única vez → O(n). Isso é DP top-down!`,
        });
        return F;
      },
    },
    {
      id: "house-robber",
      title: "House Robber: preenchendo dp[i] da esquerda para a direita",
      frames: function () {
        const nums = [2, 7, 9, 3, 1];
        const n = nums.length;
        const dp = new Array(n).fill("?");
        const F = [];
        const casas = [{ label: "casas (nums)", items: nums.map((v, i) => i + ":" + v) }];
        F.push({
          kind: "array",
          array: dp.slice(),
          aux: casas,
          note: "<b>Estado:</b> dp[i] = maior valor roubável usando só as casas 0..i (sem roubar duas vizinhas). <b>Transição:</b> dp[i] = max(dp[i−1] <i>(pula a casa i)</i>, dp[i−2] + nums[i] <i>(rouba a casa i)</i>).",
        });
        dp[0] = nums[0];
        F.push({ kind: "array", array: dp.slice(), pointers: { i: 0 }, highlight: [0], aux: casas, note: `<b>Caso base:</b> com uma casa só, roube-a: dp[0] = ${nums[0]}.` });
        dp[1] = Math.max(nums[0], nums[1]);
        F.push({ kind: "array", array: dp.slice(), pointers: { i: 1 }, highlight: [1], aux: casas, note: `<b>Caso base:</b> com duas casas, fique com a maior: dp[1] = max(${nums[0]}, ${nums[1]}) = ${dp[1]}.` });
        for (let i = 2; i < n; i++) {
          const pular = dp[i - 1];
          const roubar = dp[i - 2] + nums[i];
          dp[i] = Math.max(pular, roubar);
          F.push({
            kind: "array",
            array: dp.slice(),
            pointers: { i },
            highlight: [i - 1, i - 2],
            done: [i],
            aux: casas,
            vars: { pular, roubar: `${dp[i - 2]} + ${nums[i]} = ${roubar}` },
            note: `dp[${i}] = max(pular = ${pular}, roubar = dp[${i - 2}] + nums[${i}] = ${roubar}) = <b>${dp[i]}</b> → ${roubar > pular ? "vale a pena roubar a casa " + i : "melhor pular a casa " + i}.`,
          });
        }
        F.push({
          kind: "array",
          array: dp.slice(),
          done: [n - 1],
          aux: casas,
          note: `<b>Resposta:</b> dp[${n - 1}] = ${dp[n - 1]} (casas 0, 2 e 4: 2 + 9 + 1). Como cada dp[i] só usa os 2 anteriores, dá para trocar o array por duas variáveis → espaço O(1).`,
        });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "climbing-stairs",
      title: "Subindo Escadas",
      difficulty: "Fácil",
      leetcode: 70,
      fn: "climbStairs",
      params: ["n"],
      description: `<p>Você está subindo uma escada com <code>n</code> degraus. A cada passo, pode subir <b>1 ou 2</b> degraus.</p>
<p>De quantas formas distintas você pode chegar ao topo?</p>`,
      examples: [
        { input: "n = 2", output: "2", explanation: "1+1 ou 2." },
        { input: "n = 3", output: "3", explanation: "1+1+1, 1+2 ou 2+1." },
      ],
      starter: `function climbStairs(n) {
  
}`,
      tests: [
        { args: [1], expected: 1 },
        { args: [2], expected: 2 },
        { args: [3], expected: 3 },
        { args: [5], expected: 8 },
        { args: [10], expected: 89 },
        { args: [45], expected: 1836311903 },
      ],
      hints: [
        "Estado: dp[i] = número de formas de chegar ao degrau i.",
        "Pense no ÚLTIMO passo: você chegou em i vindo de i−1 ou de i−2. Então dp[i] = dp[i−1] + dp[i−2].",
        "Base: dp[0] = 1 e dp[1] = 1. Como só usa os dois anteriores, duas variáveis bastam.",
      ],
      solution: `function climbStairs(n) {
  let prev2 = 1, prev1 = 1; // dp[0], dp[1]
  for (let i = 2; i <= n; i++) {
    const cur = prev1 + prev2;
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
      explanation: `<p><b>Estado:</b> dp[i] = nº de formas de chegar ao degrau i. <b>Transição:</b> dp[i] = dp[i−1] + dp[i−2] (o último passo foi de 1 ou de 2). <b>Base:</b> dp[0] = dp[1] = 1. <b>Ordem:</b> i crescente. <b>Resposta:</b> dp[n].</p>
<p>É Fibonacci disfarçado! O teste com n = 45 mostra por que a recursão ingênua não serve: ela faria bilhões de chamadas. Aqui usamos a versão com espaço O(1).</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "min-cost-climbing-stairs",
      title: "Escada com Custo Mínimo",
      difficulty: "Fácil",
      leetcode: 746,
      fn: "minCostClimbingStairs",
      params: ["cost"],
      description: `<p><code>cost[i]</code> é o custo de pisar no degrau <code>i</code>. Depois de pagar, você pode subir 1 ou 2 degraus.</p>
<p>Você pode começar no degrau <code>0</code> ou no degrau <code>1</code>. Retorne o custo mínimo para chegar ao <b>topo</b> (a posição <code>n</code>, logo depois do último degrau).</p>`,
      examples: [
        { input: "cost = [10,15,20]", output: "15", explanation: "Comece no degrau 1, pague 15 e suba 2 até o topo." },
        { input: "cost = [1,100,1,1,1,100,1,1,100,1]", output: "6" },
      ],
      starter: `function minCostClimbingStairs(cost) {
  
}`,
      tests: [
        { args: [[10, 15, 20]], expected: 15 },
        { args: [[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]], expected: 6 },
        { args: [[0, 0]], expected: 0 },
        { args: [[5, 10]], expected: 5 },
        { args: [[1, 2, 3, 4]], expected: 4 },
        { args: [[10, 1, 10, 1]], expected: 2 },
      ],
      hints: [
        "Estado: dp[i] = custo mínimo para CHEGAR à posição i (sem ter pago o degrau i ainda).",
        "Para chegar em i, você pisou em i−1 (pagou cost[i−1]) ou em i−2 (pagou cost[i−2]).",
        "Base: dp[0] = dp[1] = 0 (pode começar ali de graça). Resposta: dp[n].",
      ],
      solution: `function minCostClimbingStairs(cost) {
  const n = cost.length;
  let prev2 = 0, prev1 = 0; // dp[0], dp[1]
  for (let i = 2; i <= n; i++) {
    const cur = Math.min(prev1 + cost[i - 1], prev2 + cost[i - 2]);
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
      explanation: `<p><b>Estado:</b> dp[i] = custo mínimo para chegar à posição i. <b>Transição:</b> dp[i] = min(dp[i−1] + cost[i−1], dp[i−2] + cost[i−2]). <b>Base:</b> dp[0] = dp[1] = 0. <b>Resposta:</b> dp[n] (o topo fica <i>depois</i> do último degrau).</p>
<p>Mesma estrutura de Climbing Stairs, mas trocando "somar formas" por "minimizar custo". Definir o estado como "chegar a i" (e não "pisar em i") deixa os casos base triviais.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "house-robber",
      title: "Ladrão de Casas",
      difficulty: "Médio",
      leetcode: 198,
      fn: "rob",
      params: ["nums"],
      description: `<p>Você é um ladrão planejando roubar casas numa rua. <code>nums[i]</code> é o dinheiro na casa <code>i</code>.</p>
<p>Casas <b>vizinhas</b> têm alarmes conectados: roubar duas casas adjacentes na mesma noite chama a polícia. Retorne o valor máximo que dá para roubar sem acionar o alarme.</p>`,
      examples: [
        { input: "nums = [1,2,3,1]", output: "4", explanation: "Casas 0 e 2: 1 + 3." },
        { input: "nums = [2,7,9,3,1]", output: "12", explanation: "Casas 0, 2 e 4: 2 + 9 + 1." },
      ],
      starter: `function rob(nums) {
  
}`,
      tests: [
        { args: [[1, 2, 3, 1]], expected: 4 },
        { args: [[2, 7, 9, 3, 1]], expected: 12 },
        { args: [[5]], expected: 5 },
        { args: [[2, 1]], expected: 2 },
        { args: [[2, 1, 1, 2]], expected: 4 },
        { args: [[0]], expected: 0 },
      ],
      hints: [
        "Estado: dp[i] = maior valor roubável considerando só as casas 0..i.",
        "Na casa i há duas escolhas: PULAR (fica dp[i−1]) ou ROUBAR (dp[i−2] + nums[i], porque a vizinha i−1 fica proibida).",
        "dp[i] = max(dp[i−1], dp[i−2] + nums[i]). Duas variáveis bastam.",
      ],
      solution: `function rob(nums) {
  let prev2 = 0, prev1 = 0; // dp[i-2], dp[i-1]
  for (const x of nums) {
    const cur = Math.max(prev1, prev2 + x);
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
      explanation: `<p><b>Estado:</b> dp[i] = melhor valor com as casas 0..i. <b>Transição:</b> dp[i] = max(dp[i−1], dp[i−2] + nums[i]) — o clássico "pegar ou pular". <b>Base:</b> antes de qualquer casa, 0 (por isso começamos <code>prev2 = prev1 = 0</code>, o que dispensa tratar n = 1 separadamente). <b>Resposta:</b> dp[n−1].</p>
<p>Por que guloso falha? Em [2, 1, 1, 2], pegar "a maior casa disponível" ou "casas alternadas" não dá 4; a DP compara as duas opções em <b>todas</b> as posições.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "house-robber-ii",
      title: "Ladrão de Casas II (rua circular)",
      difficulty: "Médio",
      leetcode: 213,
      fn: "rob",
      params: ["nums"],
      description: `<p>Mesmo problema do Ladrão de Casas, mas agora as casas estão em <b>círculo</b>: a primeira e a última casa são vizinhas.</p>
<p>Retorne o valor máximo que dá para roubar sem roubar duas casas adjacentes.</p>`,
      examples: [
        { input: "nums = [2,3,2]", output: "3", explanation: "Não dá para roubar as casas 0 e 2 (são vizinhas no círculo)." },
        { input: "nums = [1,2,3,1]", output: "4" },
      ],
      starter: `function rob(nums) {
  
}`,
      tests: [
        { args: [[2, 3, 2]], expected: 3 },
        { args: [[1, 2, 3, 1]], expected: 4 },
        { args: [[1, 2, 3]], expected: 3 },
        { args: [[5]], expected: 5 },
        { args: [[2, 1]], expected: 2 },
        { args: [[200, 3, 140, 20, 10]], expected: 340 },
      ],
      hints: [
        "A primeira e a última casa nunca podem ser roubadas juntas.",
        "Então a resposta é o melhor entre: roubar na fileira SEM a última casa, ou na fileira SEM a primeira.",
        "Reaproveite o House Robber linear nos dois intervalos. Cuidado com n = 1.",
      ],
      solution: `function rob(nums) {
  const n = nums.length;
  if (n === 1) return nums[0];
  const linear = (lo, hi) => {
    let prev2 = 0, prev1 = 0;
    for (let i = lo; i <= hi; i++) {
      const cur = Math.max(prev1, prev2 + nums[i]);
      prev2 = prev1;
      prev1 = cur;
    }
    return prev1;
  };
  return Math.max(linear(0, n - 2), linear(1, n - 1));
}`,
      explanation: `<p>Truque de <b>redução</b>: o círculo só adiciona a restrição "não pegar 0 e n−1 juntas". Quebramos em dois problemas lineares — casas [0..n−2] e [1..n−1] — e em cada um usamos exatamente o mesmo <b>estado</b> (dp[i] = melhor até i), <b>transição</b> (max(pular, roubar)) e <b>base</b> (0) do House Robber.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "coin-change",
      title: "Troco com Menos Moedas",
      difficulty: "Médio",
      leetcode: 322,
      fn: "coinChange",
      params: ["coins", "amount"],
      description: `<p>Você recebe moedas de valores <code>coins</code> (quantidade <b>ilimitada</b> de cada) e um valor <code>amount</code>.</p>
<p>Retorne o <b>menor número de moedas</b> que somam exatamente <code>amount</code>. Se for impossível, retorne <code>-1</code>.</p>`,
      examples: [
        { input: "coins = [1,2,5], amount = 11", output: "3", explanation: "5 + 5 + 1." },
        { input: "coins = [2], amount = 3", output: "-1" },
      ],
      starter: `function coinChange(coins, amount) {
  
}`,
      tests: [
        { args: [[1, 2, 5], 11], expected: 3 },
        { args: [[2], 3], expected: -1 },
        { args: [[1], 0], expected: 0 },
        { args: [[1], 2], expected: 2 },
        { args: [[1, 3, 4], 6], expected: 2 },
        { args: [[2, 5, 10, 1], 27], expected: 4 },
        { args: [[186, 419, 83, 408], 6249], expected: 20 },
      ],
      hints: [
        "Guloso (sempre a maior moeda) falha: com [1,3,4] e 6, guloso dá 4+1+1 (3 moedas), mas 3+3 usa 2.",
        "Estado: dp[a] = menor nº de moedas que somam a. A última moeda usada foi alguma c → dp[a] = min(dp[a − c] + 1).",
        "Base: dp[0] = 0; o resto começa em Infinity (impossível). Resposta: dp[amount], ou −1 se continuar Infinity.",
      ],
      solution: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
      explanation: `<p><b>Estado:</b> dp[a] = menor nº de moedas para formar o valor a. <b>Transição:</b> dp[a] = min sobre cada moeda c ≤ a de dp[a − c] + 1 ("a última moeda foi c"). <b>Base:</b> dp[0] = 0; demais = Infinity. <b>Ordem:</b> a crescente (dp[a − c] já está pronto). <b>Resposta:</b> dp[amount] (ou −1).</p>
<p>É a família "mínimo sobre escolhas". O <code>Infinity</code> representa "impossível" e se propaga naturalmente (<code>Infinity + 1 = Infinity</code>).</p>`,
      complexity: "Tempo O(amount · nº de moedas) · Espaço O(amount)",
    },
    {
      id: "decode-ways",
      title: "Formas de Decodificar",
      difficulty: "Médio",
      leetcode: 91,
      fn: "numDecodings",
      params: ["s"],
      description: `<p>Uma mensagem de letras foi codificada assim: <code>'A' → "1"</code>, <code>'B' → "2"</code>, ..., <code>'Z' → "26"</code>.</p>
<p>Dada a string de dígitos <code>s</code>, retorne de <b>quantas formas</b> ela pode ser decodificada. Atenção: <code>"06"</code> não é válido (não existe código com zero à esquerda).</p>`,
      examples: [
        { input: 's = "12"', output: "2", explanation: '"AB" (1 2) ou "L" (12).' },
        { input: 's = "226"', output: "3", explanation: '"BZ" (2 26), "VF" (22 6) ou "BBF" (2 2 6).' },
        { input: 's = "06"', output: "0" },
      ],
      starter: `function numDecodings(s) {
  
}`,
      tests: [
        { args: ["12"], expected: 2 },
        { args: ["226"], expected: 3 },
        { args: ["06"], expected: 0 },
        { args: ["0"], expected: 0 },
        { args: ["10"], expected: 1 },
        { args: ["11106"], expected: 2 },
        { args: ["2101"], expected: 1 },
      ],
      hints: [
        "Estado: dp[i] = nº de formas de decodificar os i PRIMEIROS caracteres. dp[0] = 1 (string vazia: uma forma).",
        "O último pedaço tem 1 dígito (válido se não for '0') ou 2 dígitos (válido se estiver entre 10 e 26).",
        "dp[i] = (s[i−1] ≠ '0' ? dp[i−1] : 0) + (10 ≤ s[i−2..i−1] ≤ 26 ? dp[i−2] : 0).",
      ],
      solution: `function numDecodings(s) {
  const n = s.length;
  const dp = new Array(n + 1).fill(0);
  dp[0] = 1;
  for (let i = 1; i <= n; i++) {
    if (s[i - 1] !== "0") dp[i] += dp[i - 1];
    if (i >= 2) {
      const two = Number(s.slice(i - 2, i));
      if (two >= 10 && two <= 26) dp[i] += dp[i - 2];
    }
  }
  return dp[n];
}`,
      explanation: `<p><b>Estado:</b> dp[i] = formas de decodificar o prefixo de tamanho i. <b>Transição:</b> o último pedaço tem 1 dígito (soma dp[i−1] se não for '0') ou 2 dígitos (soma dp[i−2] se for 10..26). <b>Base:</b> dp[0] = 1. <b>Resposta:</b> dp[n].</p>
<p>É Climbing Stairs com "degraus condicionais": os passos de 1 e 2 só valem se formarem um código válido. Exigir <code>two ≥ 10</code> descarta automaticamente pares como "06".</p>`,
      complexity: "Tempo O(n) · Espaço O(n) (dá para reduzir a O(1) com duas variáveis)",
    },
    {
      id: "word-break",
      title: "Quebra de Palavras",
      difficulty: "Médio",
      leetcode: 139,
      fn: "wordBreak",
      params: ["s", "wordDict"],
      description: `<p>Dada uma string <code>s</code> e um dicionário <code>wordDict</code>, retorne <code>true</code> se <code>s</code> pode ser dividida numa sequência de uma ou mais palavras do dicionário (separadas por espaço).</p>
<p>A mesma palavra do dicionário pode ser usada <b>várias vezes</b>.</p>`,
      examples: [
        { input: 's = "leetcode", wordDict = ["leet","code"]', output: "true" },
        { input: 's = "catsandog", wordDict = ["cats","dog","sand","and","cat"]', output: "false" },
      ],
      starter: `function wordBreak(s, wordDict) {
  
}`,
      tests: [
        { args: ["leetcode", ["leet", "code"]], expected: true },
        { args: ["applepenapple", ["apple", "pen"]], expected: true },
        { args: ["catsandog", ["cats", "dog", "sand", "and", "cat"]], expected: false },
        { args: ["a", ["b"]], expected: false },
        { args: ["aaaaaaa", ["aaaa", "aaa"]], expected: true },
        { args: ["cars", ["car", "ca", "rs"]], expected: true },
      ],
      hints: [
        "Estado: dp[i] = true se o prefixo s[0..i) pode ser quebrado em palavras do dicionário.",
        "dp[i] é true se existe j < i com dp[j] true E s.slice(j, i) no dicionário (a última palavra é s[j..i)).",
        "Base: dp[0] = true (prefixo vazio). Use um Set para consultar o dicionário em O(1).",
      ],
      solution: `function wordBreak(s, wordDict) {
  const dict = new Set(wordDict);
  const n = s.length;
  const dp = new Array(n + 1).fill(false);
  dp[0] = true;
  for (let i = 1; i <= n; i++) {
    for (let j = 0; j < i; j++) {
      if (dp[j] && dict.has(s.slice(j, i))) {
        dp[i] = true;
        break;
      }
    }
  }
  return dp[n];
}`,
      explanation: `<p><b>Estado:</b> dp[i] = "s[0..i) é quebrável". <b>Transição:</b> dp[i] = existe j &lt; i tal que dp[j] e s[j..i) ∈ dicionário ("a última palavra começa em j"). <b>Base:</b> dp[0] = true. <b>Ordem:</b> i crescente. <b>Resposta:</b> dp[n].</p>
<p>Família "olhar todos os anteriores". Note o caso "cars": um guloso pegaria "car" e travaria em "s"; a DP também testa "ca" + "rs".</p>`,
      complexity: "Tempo O(n² · L) por causa do slice · Espaço O(n)",
    },
    {
      id: "longest-increasing-subsequence",
      title: "Maior Subsequência Crescente",
      difficulty: "Médio",
      leetcode: 300,
      fn: "lengthOfLIS",
      params: ["nums"],
      description: `<p>Dado um array de inteiros <code>nums</code>, retorne o tamanho da maior subsequência <b>estritamente crescente</b>.</p>
<p>Uma subsequência mantém a ordem original, mas pode pular elementos (ex.: <code>[3,6,2,7]</code> é subsequência de <code>[0,3,1,6,2,2,7]</code>).</p>`,
      examples: [
        { input: "nums = [10,9,2,5,3,7,101,18]", output: "4", explanation: "Por exemplo [2,3,7,101]." },
        { input: "nums = [7,7,7,7]", output: "1" },
      ],
      starter: `function lengthOfLIS(nums) {
  
}`,
      tests: [
        { args: [[10, 9, 2, 5, 3, 7, 101, 18]], expected: 4 },
        { args: [[0, 1, 0, 3, 2, 3]], expected: 4 },
        { args: [[7, 7, 7, 7]], expected: 1 },
        { args: [[5]], expected: 1 },
        { args: [[4, 10, 4, 3, 8, 9]], expected: 3 },
        { args: [[1, 3, 6, 7, 9, 4, 10, 5, 6]], expected: 6 },
      ],
      hints: [
        "Estado: dp[i] = tamanho da maior subsequência crescente que TERMINA exatamente em nums[i].",
        "Para cada j < i com nums[j] < nums[i], dá para estender a subsequência que termina em j: dp[i] = max(dp[j] + 1).",
        "Base: dp[i] = 1 (só o próprio elemento). A resposta é max(dp), não dp[n−1]!",
      ],
      solution: `function lengthOfLIS(nums) {
  const n = nums.length;
  const dp = new Array(n).fill(1);
  let best = 1;
  for (let i = 1; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
    }
    best = Math.max(best, dp[i]);
  }
  return best;
}`,
      explanation: `<p><b>Estado:</b> dp[i] = tamanho da LIS que <b>termina em i</b>. <b>Transição:</b> dp[i] = 1 + max(dp[j]) para j &lt; i com nums[j] &lt; nums[i]. <b>Base:</b> dp[i] = 1. <b>Resposta:</b> max(dp) — a melhor subsequência pode terminar em qualquer posição.</p>
<p>Por que "terminar em i"? Para estender uma subsequência precisamos saber seu <b>último</b> elemento; esse estado guarda exatamente isso.</p>
<p><b>Versão O(n log n)</b> (patience sorting): mantenha <code>tails</code>, onde <code>tails[k]</code> = menor final possível de uma subsequência crescente de tamanho k+1. Para cada x, faça busca binária pela primeira posição com <code>tails[pos] ≥ x</code> e substitua (ou adicione no fim). A resposta é <code>tails.length</code>.</p>`,
      complexity: "Tempo O(n²) (ou O(n log n) com busca binária) · Espaço O(n)",
    },
  ],
});
