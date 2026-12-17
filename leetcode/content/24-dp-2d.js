window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "dp-2d",
  order: 24,
  title: "Programação Dinâmica 2D",
  level: "Avançado",
  icon: "🧩",
  summary: "DP quando o estado precisa de DOIS números: posição numa grade, prefixos de duas strings, ou (item, capacidade) na mochila. A resposta vive numa tabela dp[i][j].",
  signals: [
    "Grade/matriz com movimentos restritos (só direita/baixo) e pergunta de contagem ou custo mínimo",
    "DUAS strings/arrays comparados (subsequência comum, distância de edição, casamento de padrão)",
    "\"Escolher um subconjunto\" com soma/capacidade alvo (mochila)",
    "Pergunta sobre SUBSTRINGS s[i..j] (palíndromos, intervalos)",
    "Uma DP 1D que \"não fecha\" porque falta uma segunda informação no estado",
  ],
  lesson: [
    {
      title: "A ideia: quando um número só não basta",
      video: "videos/24-dp-2d.mp4",
      html: `
        <p>Em DP 1D, <code>dp[i]</code> resumia tudo o que importava. Às vezes o subproblema precisa de <b>duas coordenadas</b> para ser descrito:</p>
        <ul>
          <li><b>Grade:</b> <code>dp[r][c]</code> = resposta para chegar na célula (r, c).</li>
          <li><b>Duas strings:</b> <code>dp[i][j]</code> = resposta para os prefixos <code>a[0..i)</code> e <code>b[0..j)</code>.</li>
          <li><b>Mochila:</b> <code>dp[i][s]</code> = resposta usando os <code>i</code> primeiros itens com capacidade/soma <code>s</code>.</li>
          <li><b>Intervalos:</b> <code>dp[i][j]</code> = resposta para o trecho <code>s[i..j]</code>.</li>
        </ul>
        <p>O método é <b>o mesmo</b> do DP 1D — só que agora a tabela é uma matriz, e vale muito a pena <b>desenhá-la</b> no papel.</p>`,
    },
    {
      title: "O método em 5 passos, agora numa tabela",
      html: `
        <ol>
          <li><b>Estado:</b> escreva em palavras o que <code>dp[i][j]</code> significa.</li>
          <li><b>Transição:</b> olhe a <b>última decisão</b> (último movimento, último caractere, último item) e escreva <code>dp[i][j]</code> em função de células "menores" — normalmente <code>[i−1][j]</code>, <code>[i][j−1]</code> e <code>[i−1][j−1]</code>.</li>
          <li><b>Casos base:</b> a <b>linha 0</b> e a <b>coluna 0</b> (string vazia, nenhum item, primeira linha da grade).</li>
          <li><b>Ordem:</b> garanta que as dependências já estejam calculadas — em geral linha por linha, da esquerda para a direita.</li>
          <li><b>Resposta:</b> quase sempre o canto <code>dp[m][n]</code>.</li>
        </ol>
        <p>A evolução é a mesma do 1D: recursão <code>f(i, j)</code> → memo com chave <code>i + "," + j</code> → tabela <code>(m+1) × (n+1)</code> → <b>otimização de espaço</b>: se a linha i só depende da linha i−1, guarde <b>uma linha</b> só.</p>`,
    },
    {
      title: "Família 1: DP em grade",
      html: `
        <p><b>Unique Paths:</b> de quantas formas o robô vai do canto superior esquerdo ao inferior direito andando só ↓ ou →?</p>
        <ul>
          <li><b>Estado:</b> dp[r][c] = nº de caminhos até (r, c).</li>
          <li><b>Transição:</b> o último movimento veio de cima ou da esquerda → dp[r][c] = dp[r−1][c] + dp[r][c−1].</li>
          <li><b>Base:</b> primeira linha e primeira coluna valem 1 (só há um jeito: em linha reta).</li>
        </ul>
        <p>Como cada linha só usa a de cima, um array de uma linha basta: <code>row[c] += row[c−1]</code> (o <code>row[c]</code> antigo é o "de cima").</p>`,
      code: `function uniquePaths(m, n) {
  // versão 2D (clara)
  const dp = Array.from({ length: m }, () => new Array(n).fill(1)); // bases = 1
  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) {
      dp[r][c] = dp[r - 1][c] + dp[r][c - 1];
    }
  }
  return dp[m - 1][n - 1];
}

function uniquePathsO_n(m, n) {
  // versão com uma linha só
  const row = new Array(n).fill(1);
  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) row[c] += row[c - 1]; // row[c] (de cima) + row[c-1] (esquerda)
  }
  return row[n - 1];
}`,
    },
    {
      title: "Família 2: duas strings (LCS e Edit Distance)",
      html: `
        <p><b>Longest Common Subsequence</b> de <code>a</code> e <code>b</code>:</p>
        <ul>
          <li><b>Estado:</b> dp[i][j] = tamanho da LCS entre os prefixos <code>a[0..i)</code> e <code>b[0..j)</code>.</li>
          <li><b>Transição</b> — olhe os <b>últimos caracteres</b> <code>a[i−1]</code> e <code>b[j−1]</code>:
            <ul>
              <li>Iguais → fazem parte da LCS: dp[i][j] = dp[i−1][j−1] + 1 (diagonal).</li>
              <li>Diferentes → um deles sobra: dp[i][j] = max(dp[i−1][j], dp[i][j−1]) (cima ou esquerda).</li>
            </ul></li>
          <li><b>Base:</b> dp[0][*] = dp[*][0] = 0 (string vazia não tem nada em comum).</li>
          <li><b>Resposta:</b> dp[m][n].</li>
        </ul>
        <p><b>Edit Distance</b> usa a mesma tabela, trocando a pergunta: iguais → dp[i−1][j−1] (custo 0); diferentes → 1 + min(substituir ↖, apagar ↑, inserir ←). Base: dp[i][0] = i, dp[0][j] = j.</p>`,
    },
    { title: "Veja funcionando: tabela da LCS", demo: "lcs" },
    {
      title: "Template: DP de duas strings",
      html: `<p>A linha e a coluna extras (índice 0 = "prefixo vazio") eliminam os casos especiais de borda.</p>`,
      code: `function lcs(a, b) {
  const m = a.length, n = b.length;
  // dp[i][j] = LCS de a[0..i) e b[0..j); linha/coluna 0 = string vazia
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;       // ↖ casa
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);             // ↑ ou ←
    }
  }
  return dp[m][n];
}`,
    },
    {
      title: "Família 3: mochila (knapsack)",
      html: `
        <p><b>Mochila 0/1</b> — cada item pode ser usado <b>no máximo uma vez</b>. Ex.: existe subconjunto de <code>nums</code> com soma <code>T</code>?</p>
        <ul>
          <li><b>Estado:</b> dp[i][s] = dá para formar soma s usando só os i primeiros itens?</li>
          <li><b>Transição:</b> o item i é <b>pulado</b> (dp[i−1][s]) ou <b>usado</b> (dp[i−1][s − x]).</li>
          <li><b>Base:</b> dp[0][0] = true (nenhum item, soma 0); dp[0][s&gt;0] = false.</li>
        </ul>
        <p><b>Compressão para 1D — a ordem do loop importa!</b></p>
        <ul>
          <li><b>0/1:</b> percorra <code>s</code> de <b>trás para frente</b>. Assim <code>dp[s − x]</code> ainda é o valor da linha anterior (item não usado ainda).</li>
          <li><b>Ilimitada</b> (Coin Change II): percorra <code>s</code> <b>para frente</b>: <code>dp[s − x]</code> já pode incluir o item atual → reusar é permitido.</li>
          <li><b>Contar combinações</b> (ordem não importa): loop de <b>itens por fora</b>, somas por dentro. Se inverter, você conta permutações (1+2 e 2+1 viram coisas diferentes).</li>
        </ul>`,
      code: `// 0/1: cada item uma vez → s DECRESCENTE
function subsetSum(nums, T) {
  const dp = new Array(T + 1).fill(false);
  dp[0] = true;
  for (const x of nums) {
    for (let s = T; s >= x; s--) dp[s] = dp[s] || dp[s - x];
  }
  return dp[T];
}

// ilimitada, contando combinações → itens por fora, s CRESCENTE
function countWays(coins, T) {
  const dp = new Array(T + 1).fill(0);
  dp[0] = 1;
  for (const c of coins) {
    for (let s = c; s <= T; s++) dp[s] += dp[s - c];
  }
  return dp[T];
}`,
    },
    { title: "Veja funcionando: mochila 0/1", demo: "knapsack" },
    {
      title: "Armadilhas comuns + complexidade",
      html: `
        <ul>
          <li>Confundir índices: com a linha/coluna extra, o caractere do estado <code>i</code> é <code>a[i − 1]</code>.</li>
          <li>Criar a matriz com <code>new Array(m).fill(new Array(n))</code> — todas as linhas viram <b>o mesmo array</b>! Use <code>Array.from</code>.</li>
          <li>Na mochila 1D, errar a direção do loop (0/1 para frente = usa o item várias vezes).</li>
          <li>Em problemas de intervalo (<code>dp[i][j]</code> para <code>s[i..j]</code>), calcular na ordem errada: <code>dp[i][j]</code> depende de <code>dp[i+1][j−1]</code>, então percorra <code>i</code> <b>decrescente</b> (ou por tamanho crescente).</li>
          <li>Base da primeira linha/coluna errada (ex.: em Edit Distance, dp[i][0] = i, não 0).</li>
        </ul>
        <p><b>Complexidade:</b> O(m · n) estados × O(1) por transição = <b>O(m · n)</b> tempo. Espaço O(m · n), ou O(n) guardando só a linha anterior.</p>`,
    },
  ],
  demos: [
    {
      id: "lcs",
      title: 'LCS de "abcde" e "ace"',
      frames: function () {
        const a = "abcde";
        const b = "ace";
        const m = a.length;
        const n = b.length;
        const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 || j === 0 ? 0 : "")));
        const rowLabels = ["∅", ...a];
        const colLabels = ["∅", ...b];
        const copy = () => dp.map((r) => r.slice());
        const F = [];
        F.push({
          kind: "grid",
          grid: copy(),
          rowLabels,
          colLabels,
          note: "<b>Estado:</b> dp[i][j] = LCS entre os i primeiros caracteres de \"abcde\" (linhas) e os j primeiros de \"ace\" (colunas). <b>Base:</b> linha ∅ e coluna ∅ valem 0 (string vazia).",
        });
        for (let i = 1; i <= m; i++) {
          for (let j = 1; j <= n; j++) {
            let note;
            let deps;
            if (a[i - 1] === b[j - 1]) {
              dp[i][j] = dp[i - 1][j - 1] + 1;
              deps = [[i - 1, j - 1]];
              note = `'${a[i - 1]}' = '${b[j - 1]}' → caracteres iguais entram na LCS: diagonal + 1 = ${dp[i - 1][j - 1]} + 1 = <b>${dp[i][j]}</b>.`;
            } else {
              dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
              deps = [[i - 1, j], [i, j - 1]];
              note = `'${a[i - 1]}' ≠ '${b[j - 1]}' → descarta um dos dois: max(cima = ${dp[i - 1][j]}, esquerda = ${dp[i][j - 1]}) = <b>${dp[i][j]}</b>.`;
            }
            F.push({ kind: "grid", grid: copy(), rowLabels, colLabels, active: [i, j], highlight: deps, vars: { i, j }, note });
          }
        }
        // reconstrução
        const path = [];
        let i = m;
        let j = n;
        let s = "";
        while (i > 0 && j > 0) {
          if (a[i - 1] === b[j - 1]) {
            path.push([i, j]);
            s = a[i - 1] + s;
            i--;
            j--;
          } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
          else j--;
        }
        F.push({
          kind: "grid",
          grid: copy(),
          rowLabels,
          colLabels,
          active: [m, n],
          done: path,
          vars: { LCS: dp[m][n], subsequência: s },
          note: `<b>Resposta:</b> dp[${m}][${n}] = ${dp[m][n]}. Voltando do canto pelas diagonais "de casamento" (células verdes) recuperamos a própria subsequência: "${s}".`,
        });
        return F;
      },
    },
    {
      id: "knapsack",
      title: "Mochila 0/1: algum subconjunto de [2, 3, 5] soma 5?",
      frames: function () {
        const nums = [2, 3, 5];
        const T = 5;
        const Y = "✔";
        const N = "✗";
        const dp = Array.from({ length: nums.length + 1 }, (_, i) => Array.from({ length: T + 1 }, (_, s) => (s === 0 ? Y : i === 0 ? N : "")));
        const rowLabels = ["∅", ...nums.map((x) => "+" + x)];
        const colLabels = Array.from({ length: T + 1 }, (_, s) => "s=" + s);
        const copy = () => dp.map((r) => r.slice());
        const F = [];
        F.push({
          kind: "grid",
          grid: copy(),
          rowLabels,
          colLabels,
          note: "<b>Estado:</b> dp[i][s] = dá para formar a soma s usando só os i primeiros itens? <b>Base:</b> soma 0 sempre dá (não pegar nada) → coluna s=0 é ✔; sem itens, nenhuma soma positiva → linha ∅ é ✗.",
        });
        for (let i = 1; i <= nums.length; i++) {
          const x = nums[i - 1];
          for (let s = 1; s <= T; s++) {
            const pular = dp[i - 1][s] === Y;
            const pode = s >= x;
            const usar = pode && dp[i - 1][s - x] === Y;
            dp[i][s] = pular || usar ? Y : N;
            const deps = pode ? [[i - 1, s], [i - 1, s - x]] : [[i - 1, s]];
            let note = `Item ${x}, soma ${s}: pular → dp[${i - 1}][${s}] = ${pular ? Y : N}`;
            note += pode ? `; usar → dp[${i - 1}][${s - x}] = ${usar ? Y : N}` : `; usar é impossível (${x} &gt; ${s})`;
            note += `. Resultado: <b>${dp[i][s]}</b>.`;
            F.push({ kind: "grid", grid: copy(), rowLabels, colLabels, active: [i, s], highlight: deps, vars: { item: x, s }, note });
          }
        }
        F.push({
          kind: "grid",
          grid: copy(),
          rowLabels,
          colLabels,
          done: [[nums.length, T]],
          note: `<b>Resposta:</b> dp[${nums.length}][${T}] = ${dp[nums.length][T]} (2 + 3 = 5, ou o próprio 5). Repare que cada linha só olha a linha de cima: com um array 1D percorrido de trás para frente, o espaço cai para O(T).`,
        });
        return F;
      },
    },
  ],
  problems: [
    {
      id: "unique-paths",
      title: "Caminhos Únicos",
      difficulty: "Médio",
      leetcode: 62,
      fn: "uniquePaths",
      params: ["m", "n"],
      description: `<p>Um robô está no canto superior esquerdo de uma grade <code>m x n</code> e quer chegar ao canto inferior direito. Ele só pode se mover para <b>baixo</b> ou para a <b>direita</b>.</p>
<p>Quantos caminhos distintos existem?</p>`,
      examples: [
        { input: "m = 3, n = 7", output: "28" },
        { input: "m = 3, n = 2", output: "3", explanation: "→↓↓, ↓→↓, ↓↓→." },
      ],
      starter: `function uniquePaths(m, n) {
  
}`,
      tests: [
        { args: [3, 7], expected: 28 },
        { args: [3, 2], expected: 3 },
        { args: [1, 1], expected: 1 },
        { args: [1, 5], expected: 1 },
        { args: [7, 3], expected: 28 },
        { args: [10, 10], expected: 48620 },
      ],
      hints: [
        "Estado: dp[r][c] = nº de caminhos do início até (r, c).",
        "O último movimento veio de cima ou da esquerda: dp[r][c] = dp[r−1][c] + dp[r][c−1].",
        "Primeira linha e primeira coluna valem 1. Dá para usar um array de uma linha só.",
      ],
      solution: `function uniquePaths(m, n) {
  const row = new Array(n).fill(1);
  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) row[c] += row[c - 1];
  }
  return row[n - 1];
}`,
      explanation: `<p><b>Estado:</b> dp[r][c] = caminhos até (r, c). <b>Transição:</b> dp[r][c] = dp[r−1][c] + dp[r][c−1]. <b>Base:</b> linha 0 e coluna 0 = 1. <b>Ordem:</b> linha a linha, esquerda → direita. <b>Resposta:</b> dp[m−1][n−1].</p>
<p>Com uma linha só: antes da atualização, <code>row[c]</code> guarda o valor "de cima"; <code>row[c−1]</code> já foi atualizado e é o "da esquerda". (Curiosidade: a resposta é o binomial C(m+n−2, m−1).)</p>`,
      complexity: "Tempo O(m · n) · Espaço O(n)",
    },
    {
      id: "minimum-path-sum",
      title: "Caminho de Soma Mínima",
      difficulty: "Médio",
      leetcode: 64,
      fn: "minPathSum",
      params: ["grid"],
      description: `<p>Dada uma grade <code>m x n</code> de números não negativos, encontre um caminho do canto superior esquerdo ao inferior direito que <b>minimize a soma</b> dos números no caminho.</p>
<p>Você só pode se mover para <b>baixo</b> ou para a <b>direita</b>.</p>`,
      examples: [
        { input: "grid = [[1,3,1],[1,5,1],[4,2,1]]", output: "7", explanation: "1 → 3 → 1 → 1 → 1." },
      ],
      starter: `function minPathSum(grid) {
  
}`,
      tests: [
        { args: [[[1, 3, 1], [1, 5, 1], [4, 2, 1]]], expected: 7 },
        { args: [[[1, 2, 3], [4, 5, 6]]], expected: 12 },
        { args: [[[5]]], expected: 5 },
        { args: [[[1, 2], [1, 1]]], expected: 3 },
        { args: [[[1], [2], [3]]], expected: 6 },
        { args: [[[1, 2, 5], [3, 2, 1]]], expected: 6 },
      ],
      hints: [
        "Estado: dp[r][c] = menor soma de um caminho do início até (r, c), incluindo grid[r][c].",
        "dp[r][c] = grid[r][c] + min(dp[r−1][c], dp[r][c−1]).",
        "Na primeira linha/coluna só existe um vizinho anterior — trate-as como soma acumulada.",
      ],
      solution: `function minPathSum(grid) {
  const m = grid.length, n = grid[0].length;
  const dp = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (r === 0 && c === 0) dp[r][c] = grid[0][0];
      else if (r === 0) dp[r][c] = dp[r][c - 1] + grid[r][c];
      else if (c === 0) dp[r][c] = dp[r - 1][c] + grid[r][c];
      else dp[r][c] = grid[r][c] + Math.min(dp[r - 1][c], dp[r][c - 1]);
    }
  }
  return dp[m - 1][n - 1];
}`,
      explanation: `<p><b>Estado:</b> dp[r][c] = custo mínimo para chegar a (r, c). <b>Transição:</b> grid[r][c] + min(cima, esquerda). <b>Base:</b> dp[0][0] = grid[0][0]; primeira linha e coluna são somas acumuladas (um único caminho). <b>Resposta:</b> dp[m−1][n−1].</p>
<p>Mesma estrutura de Unique Paths trocando "somar caminhos" por "minimizar custo" — exatamente como Climbing Stairs → Min Cost Climbing Stairs no DP 1D.</p>`,
      complexity: "Tempo O(m · n) · Espaço O(m · n) (ou O(n) com uma linha)",
    },
    {
      id: "longest-common-subsequence",
      title: "Maior Subsequência Comum",
      difficulty: "Médio",
      leetcode: 1143,
      fn: "longestCommonSubsequence",
      params: ["text1", "text2"],
      description: `<p>Dadas duas strings <code>text1</code> e <code>text2</code>, retorne o tamanho da sua <b>maior subsequência comum</b>. Se não houver, retorne <code>0</code>.</p>
<p>Uma subsequência é obtida apagando zero ou mais caracteres sem mudar a ordem dos restantes (ex.: <code>"ace"</code> é subsequência de <code>"abcde"</code>).</p>`,
      examples: [
        { input: 'text1 = "abcde", text2 = "ace"', output: "3", explanation: '"ace".' },
        { input: 'text1 = "abc", text2 = "def"', output: "0" },
      ],
      starter: `function longestCommonSubsequence(text1, text2) {
  
}`,
      tests: [
        { args: ["abcde", "ace"], expected: 3 },
        { args: ["abc", "abc"], expected: 3 },
        { args: ["abc", "def"], expected: 0 },
        { args: ["a", "a"], expected: 1 },
        { args: ["bsbininm", "jmjkbkjkv"], expected: 1 },
        { args: ["ezupkr", "ubmrapg"], expected: 2 },
      ],
      hints: [
        "Estado: dp[i][j] = LCS dos prefixos text1[0..i) e text2[0..j). Use uma tabela (m+1) × (n+1).",
        "Se text1[i−1] === text2[j−1]: dp[i][j] = dp[i−1][j−1] + 1.",
        "Senão: dp[i][j] = max(dp[i−1][j], dp[i][j−1]). Base: linha e coluna 0 valem 0.",
      ],
      solution: `function longestCommonSubsequence(text1, text2) {
  const m = text1.length, n = text2.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (text1[i - 1] === text2[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[m][n];
}`,
      explanation: `<p><b>Estado:</b> dp[i][j] = LCS de text1[0..i) e text2[0..j). <b>Transição:</b> últimos caracteres iguais → diagonal + 1; diferentes → max(cima, esquerda), pois pelo menos um deles não está na LCS. <b>Base:</b> dp[0][*] = dp[*][0] = 0. <b>Ordem:</b> linha a linha. <b>Resposta:</b> dp[m][n].</p>
<p>Este é o "molde" de quase toda DP de duas strings — compare com Edit Distance logo abaixo.</p>`,
      complexity: "Tempo O(m · n) · Espaço O(m · n) (ou O(min(m, n)) com duas linhas)",
    },
    {
      id: "partition-equal-subset-sum",
      title: "Partição em Subconjuntos de Soma Igual",
      difficulty: "Médio",
      leetcode: 416,
      fn: "canPartition",
      params: ["nums"],
      description: `<p>Dado um array de inteiros positivos <code>nums</code>, retorne <code>true</code> se for possível dividi-lo em <b>dois subconjuntos</b> com a <b>mesma soma</b>.</p>`,
      examples: [
        { input: "nums = [1,5,11,5]", output: "true", explanation: "[1, 5, 5] e [11]." },
        { input: "nums = [1,2,3,5]", output: "false" },
      ],
      starter: `function canPartition(nums) {
  
}`,
      tests: [
        { args: [[1, 5, 11, 5]], expected: true },
        { args: [[1, 2, 3, 5]], expected: false },
        { args: [[1, 1]], expected: true },
        { args: [[1]], expected: false },
        { args: [[2, 2, 3, 5]], expected: false },
        { args: [[3, 3, 3, 4, 5]], expected: true },
        { args: [[100]], expected: false },
      ],
      hints: [
        "Se a soma total é ímpar, é impossível. Senão, a pergunta vira: existe subconjunto com soma total/2?",
        "Mochila 0/1: dp[s] = dá para formar a soma s com os itens vistos até agora. dp[0] = true.",
        "Para cada número x, percorra s de target até x (DECRESCENTE): dp[s] = dp[s] || dp[s − x].",
      ],
      solution: `function canPartition(nums) {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2 !== 0) return false;
  const target = total / 2;
  const dp = new Array(target + 1).fill(false);
  dp[0] = true;
  for (const x of nums) {
    for (let s = target; s >= x; s--) {
      if (dp[s - x]) dp[s] = true;
    }
  }
  return dp[target];
}`,
      explanation: `<p><b>Redução:</b> dividir em duas metades iguais ⇔ achar um subconjunto com soma <code>total / 2</code>. <b>Estado:</b> dp[i][s] = dá para somar s com os i primeiros itens. <b>Transição:</b> dp[i][s] = dp[i−1][s] (pula) || dp[i−1][s − x] (usa). <b>Base:</b> dp[0][0] = true. <b>Resposta:</b> dp[n][total/2].</p>
<p>Comprimimos para 1D percorrendo <code>s</code> de <b>trás para frente</b>: assim <code>dp[s − x]</code> ainda representa a linha anterior e cada número é usado no máximo uma vez (mochila 0/1).</p>`,
      complexity: "Tempo O(n · soma) · Espaço O(soma)",
    },
    {
      id: "coin-change-ii",
      title: "Troco II (contar combinações)",
      difficulty: "Médio",
      leetcode: 518,
      fn: "change",
      params: ["amount", "coins"],
      description: `<p>Você recebe um valor <code>amount</code> e moedas <code>coins</code> (quantidade <b>ilimitada</b> de cada).</p>
<p>Retorne o número de <b>combinações</b> de moedas que somam <code>amount</code>. A ordem não importa: <code>1+2</code> e <code>2+1</code> contam como a mesma combinação. Se não houver nenhuma, retorne <code>0</code>.</p>`,
      examples: [
        { input: "amount = 5, coins = [1,2,5]", output: "4", explanation: "5 | 2+2+1 | 2+1+1+1 | 1+1+1+1+1." },
        { input: "amount = 3, coins = [2]", output: "0" },
      ],
      starter: `function change(amount, coins) {
  
}`,
      tests: [
        { args: [5, [1, 2, 5]], expected: 4 },
        { args: [3, [2]], expected: 0 },
        { args: [10, [10]], expected: 1 },
        { args: [0, [7]], expected: 1 },
        { args: [4, [1, 2, 3]], expected: 4 },
        { args: [12, [2, 3, 5]], expected: 5 },
      ],
      hints: [
        "Mochila ILIMITADA contando formas. dp[s] = nº de combinações que somam s. dp[0] = 1 (não usar nada).",
        "Coloque o loop das MOEDAS por fora e o das somas por dentro — isso impede contar 1+2 e 2+1 separadamente.",
        "Como as moedas podem se repetir, percorra s CRESCENTE: dp[s] += dp[s − c].",
      ],
      solution: `function change(amount, coins) {
  const dp = new Array(amount + 1).fill(0);
  dp[0] = 1;
  for (const c of coins) {
    for (let s = c; s <= amount; s++) {
      dp[s] += dp[s - c];
    }
  }
  return dp[amount];
}`,
      explanation: `<p><b>Estado:</b> dp[i][s] = nº de combinações que somam s usando só as i primeiras moedas. <b>Transição:</b> dp[i][s] = dp[i−1][s] (não usa a moeda i) + dp[i][s − c] (usa mais uma moeda i — note o <b>i</b>, não i−1: pode repetir). <b>Base:</b> dp[*][0] = 1. <b>Resposta:</b> dp[n][amount].</p>
<p>Na versão 1D, <b>s crescente</b> faz <code>dp[s − c]</code> já incluir a moeda atual (ilimitada), e <b>moedas por fora</b> garante que cada combinação é contada numa ordem canônica só. Inverter os loops contaria <i>permutações</i> (para amount = 5 daria 9, não 4).</p>`,
      complexity: "Tempo O(amount · nº de moedas) · Espaço O(amount)",
    },
    {
      id: "edit-distance",
      title: "Distância de Edição",
      difficulty: "Médio",
      leetcode: 72,
      fn: "minDistance",
      params: ["word1", "word2"],
      description: `<p>Dadas <code>word1</code> e <code>word2</code>, retorne o <b>número mínimo de operações</b> para transformar <code>word1</code> em <code>word2</code>.</p>
<p>Operações permitidas em <code>word1</code>: <b>inserir</b> um caractere, <b>apagar</b> um caractere, <b>substituir</b> um caractere.</p>`,
      examples: [
        { input: 'word1 = "horse", word2 = "ros"', output: "3", explanation: "horse → rorse (troca h) → rose (apaga r) → ros (apaga e)." },
        { input: 'word1 = "intention", word2 = "execution"', output: "5" },
      ],
      starter: `function minDistance(word1, word2) {
  
}`,
      tests: [
        { args: ["horse", "ros"], expected: 3 },
        { args: ["intention", "execution"], expected: 5 },
        { args: ["", ""], expected: 0 },
        { args: ["", "abc"], expected: 3 },
        { args: ["abc", "abc"], expected: 0 },
        { args: ["a", "b"], expected: 1 },
        { args: ["kitten", "sitting"], expected: 3 },
      ],
      hints: [
        "Estado: dp[i][j] = mínimo de operações para transformar word1[0..i) em word2[0..j).",
        "Base: dp[i][0] = i (apagar tudo) e dp[0][j] = j (inserir tudo).",
        "Últimos caracteres iguais → dp[i−1][j−1]. Diferentes → 1 + min(dp[i−1][j−1] (substituir), dp[i−1][j] (apagar), dp[i][j−1] (inserir)).",
      ],
      solution: `function minDistance(word1, word2) {
  const m = word1.length, n = word2.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (word1[i - 1] === word2[j - 1]) dp[i][j] = dp[i - 1][j - 1];
      else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[m][n];
}`,
      explanation: `<p><b>Estado:</b> dp[i][j] = distância entre os prefixos word1[0..i) e word2[0..j). <b>Transição</b> (última operação): caracteres iguais → nada a fazer, dp[i−1][j−1]; senão 1 + min de <b>substituir</b> (↖), <b>apagar</b> word1[i−1] (↑) ou <b>inserir</b> word2[j−1] (←). <b>Base:</b> dp[i][0] = i, dp[0][j] = j. <b>Resposta:</b> dp[m][n].</p>
<p>Mesma tabela e mesmas três direções da LCS; o que muda é a pergunta (mínimo de custo) e os casos base.</p>`,
      complexity: "Tempo O(m · n) · Espaço O(m · n)",
    },
    {
      id: "longest-palindromic-substring",
      title: "Maior Substring Palíndroma",
      difficulty: "Médio",
      leetcode: 5,
      fn: "longestPalindrome",
      params: ["s"],
      description: `<p>Dada uma string <code>s</code>, retorne a <b>maior substring</b> de <code>s</code> que é um palíndromo.</p>
<p><i>Observação: os testes daqui foram escolhidos para que a resposta seja única.</i></p>`,
      examples: [
        { input: 's = "cbbd"', output: '"bb"' },
        { input: 's = "forgeeksskeegfor"', output: '"geeksskeeg"' },
      ],
      starter: `function longestPalindrome(s) {
  
}`,
      // Só testes com resposta única (ex.: "babad" foi evitado, pois "bab" e "aba" seriam válidas).
      tests: [
        { args: ["cbbd"], expected: "bb" },
        { args: ["a"], expected: "a" },
        { args: ["racecar"], expected: "racecar" },
        { args: ["forgeeksskeegfor"], expected: "geeksskeeg" },
        { args: ["xabbay"], expected: "abba" },
        { args: ["aaaa"], expected: "aaaa" },
        { args: ["abacdfgdcaba"], expected: "aba" },
      ],
      hints: [
        "Estado de intervalo: dp[i][j] = true se s[i..j] é palíndromo.",
        "s[i..j] é palíndromo se s[i] === s[j] E o miolo s[i+1..j−1] também é (ou o trecho tem tamanho ≤ 3).",
        "dp[i][j] depende de dp[i+1][j−1]: percorra i de trás para frente e j de i para frente. Guarde o maior intervalo verdadeiro.",
      ],
      solution: `function longestPalindrome(s) {
  const n = s.length;
  const dp = Array.from({ length: n }, () => new Array(n).fill(false));
  let start = 0, best = 1;
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i; j < n; j++) {
      if (s[i] === s[j] && (j - i < 3 || dp[i + 1][j - 1])) {
        dp[i][j] = true;
        if (j - i + 1 > best) {
          best = j - i + 1;
          start = i;
        }
      }
    }
  }
  return s.slice(start, start + best);
}`,
      explanation: `<p><b>Estado:</b> dp[i][j] = s[i..j] é palíndromo. <b>Transição:</b> dp[i][j] = (s[i] === s[j]) && dp[i+1][j−1] — as pontas casam e o miolo é palíndromo. <b>Base:</b> trechos de tamanho 1, 2 e 3 só precisam das pontas iguais (<code>j − i &lt; 3</code>). <b>Ordem:</b> como dependemos da linha <b>i+1</b>, i vai <b>decrescendo</b>. <b>Resposta:</b> o maior (i, j) verdadeiro.</p>
<p><b>Alternativa</b> com O(1) de espaço: "expandir ao redor do centro" — para cada um dos 2n−1 centros, abra dois ponteiros enquanto as pontas forem iguais. Mesmo O(n²) de tempo.</p>`,
      complexity: "Tempo O(n²) · Espaço O(n²)",
    },
    {
      id: "regular-expression-matching",
      title: "Casamento de Expressão Regular",
      difficulty: "Difícil",
      leetcode: 10,
      fn: "isMatch",
      params: ["s", "p"],
      description: `<p>Implemente o casamento de expressão regular entre a string <code>s</code> e o padrão <code>p</code>, com suporte a:</p>
<ul>
  <li><code>'.'</code> casa com <b>qualquer</b> caractere.</li>
  <li><code>'*'</code> casa com <b>zero ou mais</b> repetições do elemento <b>anterior</b>.</li>
</ul>
<p>O casamento deve cobrir a string <b>inteira</b> (não só uma parte). Garantia: todo <code>'*'</code> tem um caractere válido antes dele.</p>`,
      examples: [
        { input: 's = "aa", p = "a"', output: "false" },
        { input: 's = "aa", p = "a*"', output: "true", explanation: "'a*' = zero ou mais 'a'." },
        { input: 's = "aab", p = "c*a*b"', output: "true", explanation: "c* vira zero 'c', a* vira 'aa'." },
      ],
      starter: `function isMatch(s, p) {
  
}`,
      tests: [
        { args: ["aa", "a"], expected: false },
        { args: ["aa", "a*"], expected: true },
        { args: ["ab", ".*"], expected: true },
        { args: ["aab", "c*a*b"], expected: true },
        { args: ["mississippi", "mis*is*p*."], expected: false },
        { args: ["", "a*b*"], expected: true },
        { args: ["ab", ".*c"], expected: false },
      ],
      hints: [
        "Estado: dp[i][j] = os i primeiros caracteres de s casam com os j primeiros de p? Base: dp[0][0] = true; dp[0][j] = true se p[j−1] é '*' e dp[0][j−2] (ex.: \"a*b*\" casa com vazio).",
        "Se p[j−1] é letra ou '.': dp[i][j] = (s[i−1] casa com p[j−1]) && dp[i−1][j−1].",
        "Se p[j−1] é '*' (com x = p[j−2]): ZERO repetições → dp[i][j−2]; OU UMA a mais → (s[i−1] casa com x) && dp[i−1][j].",
      ],
      solution: `function isMatch(s, p) {
  const m = s.length, n = p.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(false));
  dp[0][0] = true;
  for (let j = 2; j <= n; j++) {
    if (p[j - 1] === "*") dp[0][j] = dp[0][j - 2];
  }
  const same = (c, pc) => pc === "." || pc === c;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (p[j - 1] === "*") {
        dp[i][j] = dp[i][j - 2] || (same(s[i - 1], p[j - 2]) && dp[i - 1][j]);
      } else {
        dp[i][j] = same(s[i - 1], p[j - 1]) && dp[i - 1][j - 1];
      }
    }
  }
  return dp[m][n];
}`,
      explanation: `<p><b>Estado:</b> dp[i][j] = s[0..i) casa com p[0..j). <b>Transição</b> pelo último símbolo do padrão:</p>
<ul>
  <li>Letra ou '.': precisa casar com s[i−1] e o resto ser casamento → dp[i−1][j−1] (diagonal, como na LCS).</li>
  <li><code>x*</code>: <b>zero</b> cópias de x → ignora o par, dp[i][j−2]; <b>ou</b> s[i−1] casa com x e "consumimos" esse caractere mantendo o <code>x*</code> disponível → dp[i−1][j] (é aqui que o "ou mais" acontece: a mesma coluna j é reusada).</li>
</ul>
<p><b>Base:</b> dp[0][0] = true; a linha 0 só é verdadeira para padrões que somem inteiros (<code>a*b*c*</code>). <b>Resposta:</b> dp[m][n]. É o mesmo molde de duas strings, com uma transição extra para o <code>*</code>.</p>`,
      complexity: "Tempo O(m · n) · Espaço O(m · n)",
    },
  ],
});
