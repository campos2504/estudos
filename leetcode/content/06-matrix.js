window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "matrix",
  order: 6,
  title: "Matrizes: Percurso e Transformação",
  level: "Iniciante",
  icon: "⊞",
  summary: "Navegar por uma matriz com índices (linha, coluna), vetores de direção e fronteiras; transformar in-place com transposição, inversão, marcadores na própria matriz e codificação de estados.",
  signals: [
    "A entrada é um grid / matriz / tabuleiro",
    "Pede um percurso em ordem específica (espiral, diagonal, zigue-zague)",
    "Rotacionar, espelhar ou transpor",
    "\"Faça in-place\" ou \"use O(1) de memória extra\" numa matriz",
    "Cada célula depende dos vizinhos e todas mudam \"ao mesmo tempo\"",
  ],
  lesson: [
    {
      title: "Índices e vizinhos",
      video: "videos/06-matrix.mp4",
      html: `
        <p>Uma matriz <code>m × n</code> é um array de linhas: <code>matrix[r][c]</code>, com <code>r</code> de 0 a <code>m − 1</code> (linha) e <code>c</code> de 0 a <code>n − 1</code> (coluna). <code>m = matrix.length</code> e <code>n = matrix[0].length</code>.</p>
        <p>Para visitar vizinhos sem escrever quatro <code>if</code>s parecidos, use um array de direções e uma checagem de limites (código abaixo).</p>
        <p>Para 8 vizinhos (incluindo diagonais), percorra <code>dr</code> e <code>dc</code> em <code>{−1, 0, 1}</code> pulando <code>(0, 0)</code>.</p>
        <p>Relações úteis: na mesma <b>diagonal principal</b>, <code>r − c</code> é constante; na mesma <b>antidiagonal</b>, <code>r + c</code> é constante; o bloco 3×3 de uma célula de Sudoku é <code>Math.floor(r / 3) * 3 + Math.floor(c / 3)</code>.</p>`,
      code: `const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // direita, baixo, esquerda, cima
for (const [dr, dc] of dirs) {
  const nr = r + dr, nc = c + dc;
  if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue; // fora da matriz
  // usa matrix[nr][nc]
}`,
    },
    {
      title: "Percurso em espiral: quatro fronteiras",
      html: `
        <p>Mantenha quatro limites: <code>top</code>, <code>bottom</code>, <code>left</code>, <code>right</code>. Cada volta da espiral percorre quatro lados e encolhe a fronteira correspondente:</p>
        <ol>
          <li>linha <code>top</code> da esquerda para a direita, depois <code>top++</code>;</li>
          <li>coluna <code>right</code> de cima para baixo, depois <code>right--</code>;</li>
          <li>linha <code>bottom</code> da direita para a esquerda (se ainda existir), depois <code>bottom--</code>;</li>
          <li>coluna <code>left</code> de baixo para cima (se ainda existir), depois <code>left++</code>.</li>
        </ol>
        <p>As checagens "se ainda existir" evitam repetir células quando sobra uma única linha ou coluna no meio.</p>`,
    },
    { title: "Veja funcionando: espiral numa 4×4", demo: "spiral" },
    {
      title: "Template: espiral",
      html: `<p>O mesmo esqueleto serve para <b>preencher</b> uma matriz em espiral (Spiral Matrix II): troque a leitura por escrita.</p>`,
      code: `function espiral(matrix) {
  const res = [];
  let top = 0, bottom = matrix.length - 1;
  let left = 0, right = matrix[0].length - 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) res.push(matrix[top][c]);
    top++;
    for (let r = top; r <= bottom; r++) res.push(matrix[r][right]);
    right--;
    if (top <= bottom) {
      for (let c = right; c >= left; c--) res.push(matrix[bottom][c]);
      bottom--;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r--) res.push(matrix[r][left]);
      left++;
    }
  }
  return res;
}`,
    },
    {
      title: "Rotação 90° = transpor + inverter linhas",
      html: `
        <p>Girar no sentido horário leva a célula <code>(r, c)</code> para <code>(c, n − 1 − r)</code>. Dá para fazer isso em dois passos simples, ambos in-place:</p>
        <ul>
          <li><b>Transpor</b>: <code>(r, c) → (c, r)</code>. Troque <code>matrix[r][c]</code> com <code>matrix[c][r]</code> apenas para <code>c &gt; r</code> (senão desfaz a troca).</li>
          <li><b>Inverter cada linha</b>: <code>(c, r) → (c, n − 1 − r)</code>.</li>
        </ul>
        <p>Composição: <code>(r, c) → (c, r) → (c, n − 1 − r)</code>, exatamente a rotação. Para anti-horário, inverta as <b>colunas</b> (ou a ordem das linhas) em vez das linhas.</p>`,
    },
    { title: "Veja funcionando: rotação de uma 3×3", demo: "rotate" },
    {
      title: "Template: rotação in-place",
      html: `<p>Só funciona assim para matrizes quadradas. Para retangulares, a transposta tem outro formato e precisa de uma matriz nova.</p>`,
      code: `function rotacionar(matrix) {
  const n = matrix.length;
  for (let r = 0; r < n; r++)
    for (let c = r + 1; c < n; c++)
      [matrix[r][c], matrix[c][r]] = [matrix[c][r], matrix[r][c]];
  for (const linha of matrix) linha.reverse();
}`,
    },
    {
      title: "A matriz como memória: marcadores e estados codificados",
      html: `
        <p>Quando o problema pede O(1) de espaço extra, a própria matriz pode guardar a informação auxiliar.</p>
        <p><b>Marcadores na primeira linha/coluna</b> (Set Matrix Zeroes): em vez de arrays <code>zeroLinha[m]</code> e <code>zeroColuna[n]</code>, use <code>matrix[r][0]</code> e <code>matrix[0][c]</code> como essas flags. Como a primeira linha e a primeira coluna também são dados, guarde antes, em duas variáveis, se elas próprias precisam ser zeradas. Processe o interior primeiro e as bordas por último.</p>
        <p><b>Atualização simultânea</b> (Game of Life): todas as células mudam "ao mesmo tempo", então ler um vizinho já atualizado é um erro. Em vez de copiar a matriz, codifique os dois estados no mesmo número. Com bits: o bit 0 é o estado atual e o bit 1 é o próximo.</p>`,
      code: `// Game of Life: bit 0 = agora, bit 1 = próxima geração
for (let r = 0; r < m; r++)
  for (let c = 0; c < n; c++) {
    const vivos = contarVizinhos(board, r, c); // lê só (board[x][y] & 1)
    const vivo = board[r][c] & 1;
    if ((vivo && (vivos === 2 || vivos === 3)) || (!vivo && vivos === 3))
      board[r][c] |= 2; // marca "vivo na próxima"
  }
for (let r = 0; r < m; r++)
  for (let c = 0; c < n; c++) board[r][c] >>= 1; // promove o próximo estado`,
    },
    {
      title: "Armadilhas e complexidade",
      html: `
        <ul>
          <li>Trocar <code>m</code> e <code>n</code> (linhas × colunas) em matrizes não quadradas. Teste sempre com uma 2×3.</li>
          <li>Criar linhas com <code>new Array(m).fill([])</code>: todas as linhas viram o <b>mesmo</b> array. Use <code>Array.from({ length: m }, () => new Array(n).fill(0))</code>.</li>
          <li>Na transposição in-place, percorrer o triângulo inteiro (troca duas vezes e volta ao original).</li>
          <li>Na espiral, esquecer as checagens <code>top &lt;= bottom</code> / <code>left &lt;= right</code> antes dos lados 3 e 4.</li>
          <li>Em atualização simultânea, ler valores já sobrescritos. Codifique o estado ou use uma cópia.</li>
        </ul>
        <p><b>Complexidade típica:</b> O(m·n) de tempo (cada célula visitada um número constante de vezes) e O(1) de espaço extra nas versões in-place.</p>`,
    },
  ],
  demos: [
    {
      id: "spiral",
      title: "Percurso em espiral numa matriz 4×4",
      frames: function () {
        const n = 4;
        const g = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c + 1));
        const rowLabels = ["r0", "r1", "r2", "r3"];
        const colLabels = ["c0", "c1", "c2", "c3"];
        const F = [];
        const path = [];
        const res = [];
        let top = 0;
        let bottom = n - 1;
        let left = 0;
        let right = n - 1;
        const bounds = () => ({ top, bottom, left, right });
        const visit = (r, c, lado) => {
          path.push([r, c]);
          res.push(g[r][c]);
          F.push({ kind: "grid", grid: g.map((x) => x.slice()), rowLabels, colLabels, active: [r, c], done: path.slice(0, -1).map((p) => p.slice()), aux: [{ label: "saída", items: res.slice() }], vars: bounds(), note: `${lado}: visita (${r}, ${c}) = ${g[r][c]}.` });
        };
        F.push({ kind: "grid", grid: g.map((x) => x.slice()), rowLabels, colLabels, vars: bounds(), note: "Quatro fronteiras: top = 0, bottom = 3, left = 0, right = 3. Cada lado percorrido encolhe uma delas." });
        while (top <= bottom && left <= right) {
          for (let c = left; c <= right; c++) visit(top, c, `Linha top = ${top}, para a direita`);
          top++;
          for (let r = top; r <= bottom; r++) visit(r, right, `Coluna right = ${right}, para baixo`);
          right--;
          if (top <= bottom) {
            for (let c = right; c >= left; c--) visit(bottom, c, `Linha bottom = ${bottom}, para a esquerda`);
            bottom--;
          }
          if (left <= right) {
            for (let r = bottom; r >= top; r--) visit(r, left, `Coluna left = ${left}, para cima`);
            left++;
          }
          if (top <= bottom && left <= right) {
            F.push({ kind: "grid", grid: g.map((x) => x.slice()), rowLabels, colLabels, done: path.map((p) => p.slice()), aux: [{ label: "saída", items: res.slice() }], vars: bounds(), note: `Volta completa. As fronteiras encolheram para top = ${top}, bottom = ${bottom}, left = ${left}, right = ${right}: sobra a matriz interna.` });
          }
        }
        F.push({ kind: "grid", grid: g.map((x) => x.slice()), rowLabels, colLabels, done: path.map((p) => p.slice()), aux: [{ label: "saída", items: res.slice() }], vars: bounds(), note: `top > bottom: acabou. Cada uma das 16 células foi visitada uma vez, O(m·n).` });
        return F;
      },
    },
    {
      id: "rotate",
      title: "Rotação 90° horária: transpor e inverter linhas",
      frames: function () {
        const g = [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ];
        const n = g.length;
        const rowLabels = ["r0", "r1", "r2"];
        const colLabels = ["c0", "c1", "c2"];
        const F = [];
        const snap = (extra) => Object.assign({ kind: "grid", grid: g.map((x) => x.slice()), rowLabels, colLabels }, extra);
        F.push(snap({ note: "Matriz original. Objetivo: girar 90° no sentido horário, in-place." }));
        for (let r = 0; r < n; r++) {
          for (let c = r + 1; c < n; c++) {
            F.push(snap({ highlight: [[r, c], [c, r]], vars: { fase: "transpor" }, note: `Transpor: trocar (${r}, ${c}) = ${g[r][c]} com (${c}, ${r}) = ${g[c][r]}. Só c > r, para não desfazer a troca.` }));
            [g[r][c], g[c][r]] = [g[c][r], g[r][c]];
          }
        }
        F.push(snap({ done: [[0, 0], [1, 1], [2, 2]], vars: { fase: "transpor" }, note: "Transposta pronta: linhas viraram colunas. A diagonal principal não se moveu." }));
        for (let r = 0; r < n; r++) {
          F.push(snap({ highlight: [...Array(n).keys()].map((c) => [r, c]), vars: { fase: "inverter" }, note: `Inverter a linha ${r}: [${g[r].join(", ")}] vira [${g[r].slice().reverse().join(", ")}].` }));
          g[r].reverse();
        }
        F.push(snap({ done: [...Array(n * n).keys()].map((k) => [Math.floor(k / n), k % n]), note: "Rotação concluída: a primeira coluna original (1, 4, 7) virou a primeira linha de trás para frente (7, 4, 1)." }));
        return F;
      },
    },
  ],
  problems: [
    {
      id: "transpose-matrix",
      title: "Matriz Transposta",
      difficulty: "Fácil",
      leetcode: 867,
      fn: "transpose",
      params: ["matrix"],
      description: `<p>Dada uma matriz <code>matrix</code> de tamanho <code>m × n</code>, retorne a sua <b>transposta</b>.</p>
<p>A transposta espelha a matriz pela diagonal principal: linhas viram colunas, ou seja, <code>resultado[c][r] = matrix[r][c]</code>.</p>`,
      examples: [
        { input: "matrix = [[1,2,3],[4,5,6],[7,8,9]]", output: "[[1,4,7],[2,5,8],[3,6,9]]" },
        { input: "matrix = [[1,2,3],[4,5,6]]", output: "[[1,4],[2,5],[3,6]]" },
      ],
      starter: `function transpose(matrix) {
  
}`,
      tests: [
        { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [[1, 4, 7], [2, 5, 8], [3, 6, 9]] },
        { args: [[[1, 2, 3], [4, 5, 6]]], expected: [[1, 4], [2, 5], [3, 6]] },
        { args: [[[1]]], expected: [[1]] },
        { args: [[[1, 2]]], expected: [[1], [2]] },
        { args: [[[1], [2], [3]]], expected: [[1, 2, 3]] },
        { args: [[[-1, 0], [5, -7]]], expected: [[-1, 5], [0, -7]] },
      ],
      hints: [
        "A resposta tem n linhas e m colunas (formato invertido).",
        "Crie a matriz nova com Array.from({ length: n }, () => new Array(m)) e preencha res[c][r] = matrix[r][c].",
      ],
      solution: `function transpose(matrix) {
  const m = matrix.length, n = matrix[0].length;
  const res = Array.from({ length: n }, () => new Array(m));
  for (let r = 0; r < m; r++)
    for (let c = 0; c < n; c++) res[c][r] = matrix[r][c];
  return res;
}`,
      explanation: `<p>Exercício de índices: a célula <code>(r, c)</code> vai para <code>(c, r)</code>. Como a matriz pode ser retangular, o resultado tem formato <code>n × m</code> e não dá para fazer in-place. Essa é a primeira metade da rotação.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(m·n) (a saída)",
    },
    {
      id: "toeplitz-matrix",
      title: "Matriz de Toeplitz",
      difficulty: "Fácil",
      leetcode: 766,
      fn: "isToeplitzMatrix",
      params: ["matrix"],
      description: `<p>Dada uma matriz <code>m × n</code>, retorne <code>true</code> se ela for de <b>Toeplitz</b>: toda diagonal que vai do canto superior esquerdo para o inferior direito tem todos os elementos iguais.</p>`,
      examples: [
        { input: "matrix = [[1,2,3,4],[5,1,2,3],[9,5,1,2]]", output: "true", explanation: "As diagonais são [9], [5,5], [1,1,1], [2,2,2], [3,3] e [4]." },
        { input: "matrix = [[1,2],[2,2]]", output: "false" },
      ],
      starter: `function isToeplitzMatrix(matrix) {
  
}`,
      tests: [
        { args: [[[1, 2, 3, 4], [5, 1, 2, 3], [9, 5, 1, 2]]], expected: true },
        { args: [[[1, 2], [2, 2]]], expected: false },
        { args: [[[7]]], expected: true },
        { args: [[[1, 2, 3]]], expected: true },
        { args: [[[1], [2]]], expected: true },
        { args: [[[3, 4], [5, 3], [6, 5]]], expected: true },
        { args: [[[1, 2, 3], [4, 1, 5]]], expected: false },
      ],
      hints: [
        "Na mesma diagonal, a célula (r, c) tem como vizinha anterior a (r − 1, c − 1).",
        "Basta comparar cada célula fora da primeira linha e da primeira coluna com a sua vizinha de cima à esquerda.",
      ],
      solution: `function isToeplitzMatrix(matrix) {
  for (let r = 1; r < matrix.length; r++)
    for (let c = 1; c < matrix[0].length; c++)
      if (matrix[r][c] !== matrix[r - 1][c - 1]) return false;
  return true;
}`,
      explanation: `<p>Na diagonal principal, <code>r − c</code> é constante; andar na diagonal é somar <code>(+1, +1)</code>. Em vez de percorrer cada diagonal, comparamos cada célula com a anterior na mesma diagonal: se todas as comparações locais passam, cada diagonal inteira é constante.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(1)",
    },
    {
      id: "spiral-matrix",
      title: "Matriz em Espiral",
      difficulty: "Médio",
      leetcode: 54,
      fn: "spiralOrder",
      params: ["matrix"],
      description: `<p>Dada uma matriz <code>m × n</code>, retorne todos os seus elementos em <b>ordem espiral</b>: começando no canto superior esquerdo, indo para a direita, descendo, voltando para a esquerda, subindo, e assim por diante em direção ao centro.</p>`,
      examples: [
        { input: "matrix = [[1,2,3],[4,5,6],[7,8,9]]", output: "[1,2,3,6,9,8,7,4,5]" },
        { input: "matrix = [[1,2,3,4],[5,6,7,8],[9,10,11,12]]", output: "[1,2,3,4,8,12,11,10,9,5,6,7]" },
      ],
      starter: `function spiralOrder(matrix) {
  
}`,
      tests: [
        { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [1, 2, 3, 6, 9, 8, 7, 4, 5] },
        { args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]], expected: [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7] },
        { args: [[[1]]], expected: [1] },
        { args: [[[1, 2, 3]]], expected: [1, 2, 3] },
        { args: [[[1], [2], [3]]], expected: [1, 2, 3] },
        { args: [[[1, 2], [3, 4], [5, 6]]], expected: [1, 2, 4, 6, 5, 3] },
      ],
      hints: [
        "Mantenha quatro fronteiras: top, bottom, left, right.",
        "Percorra a linha top, a coluna right, a linha bottom (ao contrário) e a coluna left (de baixo para cima), encolhendo a fronteira após cada lado.",
        "Antes dos lados 3 e 4, confira se top <= bottom e left <= right; senão você repete células em matrizes com uma linha ou coluna sobrando.",
      ],
      solution: `function spiralOrder(matrix) {
  const res = [];
  let top = 0, bottom = matrix.length - 1;
  let left = 0, right = matrix[0].length - 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) res.push(matrix[top][c]);
    top++;
    for (let r = top; r <= bottom; r++) res.push(matrix[r][right]);
    right--;
    if (top <= bottom) {
      for (let c = right; c >= left; c--) res.push(matrix[bottom][c]);
      bottom--;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r--) res.push(matrix[r][left]);
      left++;
    }
  }
  return res;
}`,
      explanation: `<p>O template de quatro fronteiras. Cada lado consome uma linha ou coluna inteira e a fronteira correspondente encolhe, então cada célula é lida uma vez. As duas checagens extras tratam o centro quando sobra uma única linha ou coluna.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(1) (fora a saída)",
    },
    {
      id: "rotate-image",
      title: "Rotacionar Imagem",
      difficulty: "Médio",
      leetcode: 48,
      fn: "rotate",
      params: ["matrix"],
      returnArg: 0,
      description: `<p>Você recebe uma matriz <code>n × n</code> representando uma imagem. Rotacione a imagem <b>90 graus no sentido horário</b>.</p>
<p>A rotação deve ser feita <b>in-place</b>: modifique a matriz recebida diretamente, sem alocar outra matriz. A função não precisa retornar nada.</p>`,
      examples: [
        { input: "matrix = [[1,2,3],[4,5,6],[7,8,9]]", output: "[[7,4,1],[8,5,2],[9,6,3]]" },
        { input: "matrix = [[5,1,9,11],[2,4,8,10],[13,3,6,7],[15,14,12,16]]", output: "[[15,13,2,5],[14,3,4,1],[12,6,8,9],[16,7,10,11]]" },
      ],
      starter: `function rotate(matrix) {
  // Modifique matrix diretamente.
}`,
      tests: [
        { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [[7, 4, 1], [8, 5, 2], [9, 6, 3]] },
        { args: [[[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]], expected: [[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]] },
        { args: [[[1]]], expected: [[1]] },
        { args: [[[1, 2], [3, 4]]], expected: [[3, 1], [4, 2]] },
        { args: [[[0, 0, 1], [0, 0, 0], [0, 0, 0]]], expected: [[0, 0, 0], [0, 0, 0], [0, 0, 1]] },
      ],
      hints: [
        "Na rotação horária, (r, c) vai para (c, n − 1 − r). Tente decompor isso em duas operações simples.",
        "Transpor leva (r, c) para (c, r). O que falta para chegar em (c, n − 1 − r)?",
        "Transponha (trocando só com c > r) e depois inverta cada linha.",
      ],
      solution: `function rotate(matrix) {
  const n = matrix.length;
  for (let r = 0; r < n; r++)
    for (let c = r + 1; c < n; c++)
      [matrix[r][c], matrix[c][r]] = [matrix[c][r], matrix[r][c]];
  for (const linha of matrix) linha.reverse();
}`,
      explanation: `<p>Transpor + inverter linhas compõe exatamente <code>(r, c) → (c, n − 1 − r)</code>. As duas operações são trocas in-place, então o espaço extra é O(1). Uma alternativa é girar em "anéis", trocando quatro células por vez, mas é mais fácil errar índices.</p>`,
      complexity: "Tempo O(n²) · Espaço O(1)",
    },
    {
      id: "set-matrix-zeroes",
      title: "Zerar Linhas e Colunas",
      difficulty: "Médio",
      leetcode: 73,
      fn: "setZeroes",
      params: ["matrix"],
      returnArg: 0,
      description: `<p>Dada uma matriz <code>m × n</code>, se um elemento for <code>0</code>, zere <b>toda a sua linha e toda a sua coluna</b>.</p>
<p>Faça isso <b>in-place</b>. Desafio: use apenas O(1) de memória extra.</p>`,
      examples: [
        { input: "matrix = [[1,1,1],[1,0,1],[1,1,1]]", output: "[[1,0,1],[0,0,0],[1,0,1]]" },
        { input: "matrix = [[0,1,2,0],[3,4,5,2],[1,3,1,5]]", output: "[[0,0,0,0],[0,4,5,0],[0,3,1,0]]" },
      ],
      starter: `function setZeroes(matrix) {
  // Modifique matrix diretamente.
}`,
      tests: [
        { args: [[[1, 1, 1], [1, 0, 1], [1, 1, 1]]], expected: [[1, 0, 1], [0, 0, 0], [1, 0, 1]] },
        { args: [[[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]]], expected: [[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]] },
        { args: [[[1]]], expected: [[1]] },
        { args: [[[1, 0]]], expected: [[0, 0]] },
        { args: [[[1], [0], [1]]], expected: [[0], [0], [0]] },
        { args: [[[1, 2, 3], [4, 5, 6]]], expected: [[1, 2, 3], [4, 5, 6]] },
        { args: [[[1, 2, 3, 4], [5, 0, 7, 8], [0, 10, 11, 12], [13, 14, 15, 0]]], expected: [[0, 0, 3, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] },
      ],
      hints: [
        "Zerar enquanto varre cria zeros falsos, que zeram mais do que deviam. Primeiro registre, depois aplique.",
        "Versão O(m + n): dois arrays booleanos, um para linhas e outro para colunas.",
        "Versão O(1): use matrix[r][0] e matrix[0][c] como flags. Guarde antes, em duas variáveis, se a primeira linha e a primeira coluna têm zero, e zere-as por último.",
      ],
      solution: `function setZeroes(matrix) {
  const m = matrix.length, n = matrix[0].length;
  let linha0 = false, coluna0 = false;
  for (let c = 0; c < n; c++) if (matrix[0][c] === 0) linha0 = true;
  for (let r = 0; r < m; r++) if (matrix[r][0] === 0) coluna0 = true;
  for (let r = 1; r < m; r++)
    for (let c = 1; c < n; c++)
      if (matrix[r][c] === 0) matrix[r][0] = matrix[0][c] = 0;
  for (let r = 1; r < m; r++)
    for (let c = 1; c < n; c++)
      if (matrix[r][0] === 0 || matrix[0][c] === 0) matrix[r][c] = 0;
  if (linha0) for (let c = 0; c < n; c++) matrix[0][c] = 0;
  if (coluna0) for (let r = 0; r < m; r++) matrix[r][0] = 0;
}`,
      explanation: `<p>A própria matriz serve de memória: a primeira coluna marca quais linhas zerar e a primeira linha marca quais colunas. Como essas bordas também são dados, guardamos antes se elas precisam ser zeradas e só as alteramos no final, depois de ler as marcações do interior.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(1)",
    },
    {
      id: "valid-sudoku",
      title: "Sudoku Válido",
      difficulty: "Médio",
      leetcode: 36,
      fn: "isValidSudoku",
      params: ["board"],
      description: `<p>Determine se um tabuleiro de Sudoku <code>9 × 9</code> é válido. Apenas as células preenchidas precisam ser verificadas:</p>
<ul>
  <li>cada linha contém os dígitos 1–9 sem repetição;</li>
  <li>cada coluna contém os dígitos 1–9 sem repetição;</li>
  <li>cada um dos nove blocos 3×3 contém os dígitos 1–9 sem repetição.</li>
</ul>
<p>As células são strings: um dígito de <code>"1"</code> a <code>"9"</code> ou <code>"."</code> para vazia. O tabuleiro não precisa ter solução, só não pode violar as regras.</p>`,
      examples: [
        { input: 'board = [["5","3",".",".","7",".",".",".","."], ["6",".",".","1","9","5",".",".","."], ...]', output: "true" },
        { input: 'O mesmo tabuleiro com "8" no canto superior esquerdo', output: "false", explanation: "Há dois 8 na primeira coluna e no primeiro bloco." },
      ],
      starter: `function isValidSudoku(board) {
  
}`,
      tests: [
        {
          args: [["53..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1", "7...2...6", ".6....28.", "...419..5", "....8..79"].map((r) => r.split(""))],
          expected: true,
        },
        {
          args: [["83..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1", "7...2...6", ".6....28.", "...419..5", "....8..79"].map((r) => r.split(""))],
          expected: false,
        },
        { args: [Array.from({ length: 9 }, () => ".........".split(""))], expected: true },
        {
          args: [["1.......1", ".........", ".........", ".........", ".........", ".........", ".........", ".........", "........."].map((r) => r.split(""))],
          expected: false,
        },
        {
          args: [["....7....", ".........", ".........", ".........", ".........", ".........", ".........", ".........", "....7...."].map((r) => r.split(""))],
          expected: false,
        },
        {
          args: [["3........", ".3.......", ".........", ".........", ".........", ".........", ".........", ".........", "........."].map((r) => r.split(""))],
          expected: false,
        },
        {
          args: [["123456789", "456789123", "789123456", ".........", ".........", ".........", ".........", ".........", "........."].map((r) => r.split(""))],
          expected: true,
        },
      ],
      hints: [
        "Use um Set para cada linha, cada coluna e cada bloco (27 conjuntos) e percorra o tabuleiro uma vez.",
        "O índice do bloco da célula (r, c) é Math.floor(r / 3) * 3 + Math.floor(c / 3).",
        "Ignore as células \".\". Se o dígito já estiver em algum dos três Sets correspondentes, retorne false.",
      ],
      solution: `function isValidSudoku(board) {
  const linhas = Array.from({ length: 9 }, () => new Set());
  const colunas = Array.from({ length: 9 }, () => new Set());
  const blocos = Array.from({ length: 9 }, () => new Set());
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const d = board[r][c];
      if (d === ".") continue;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      if (linhas[r].has(d) || colunas[c].has(d) || blocos[b].has(d)) return false;
      linhas[r].add(d);
      colunas[c].add(d);
      blocos[b].add(d);
    }
  }
  return true;
}`,
      explanation: `<p>A parte de matriz é o mapeamento de índices: cada célula pertence a exatamente uma linha <code>r</code>, uma coluna <code>c</code> e um bloco <code>floor(r/3)*3 + floor(c/3)</code>. Com isso, uma única passada com Sets verifica as três regras ao mesmo tempo.</p>`,
      complexity: "Tempo O(81) = O(1) · Espaço O(81) = O(1)",
    },
    {
      id: "game-of-life",
      title: "Jogo da Vida",
      difficulty: "Difícil",
      leetcode: 289,
      fn: "gameOfLife",
      params: ["board"],
      returnArg: 0,
      description: `<p>O tabuleiro <code>m × n</code> tem células vivas (<code>1</code>) e mortas (<code>0</code>). Cada célula interage com seus <b>8 vizinhos</b> (horizontais, verticais e diagonais) segundo as regras:</p>
<ol>
  <li>célula viva com menos de 2 vizinhos vivos morre;</li>
  <li>célula viva com 2 ou 3 vizinhos vivos continua viva;</li>
  <li>célula viva com mais de 3 vizinhos vivos morre;</li>
  <li>célula morta com exatamente 3 vizinhos vivos nasce.</li>
</ol>
<p>Todas as células são atualizadas <b>simultaneamente</b>. Atualize <code>board</code> <b>in-place</b> para a próxima geração. A função não precisa retornar nada.</p>`,
      examples: [{ input: "board = [[0,1,0],[0,0,1],[1,1,1],[0,0,0]]", output: "[[0,0,0],[1,0,1],[0,1,1],[0,1,0]]" }],
      starter: `function gameOfLife(board) {
  // Modifique board diretamente.
}`,
      tests: [
        { args: [[[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]]], expected: [[0, 0, 0], [1, 0, 1], [0, 1, 1], [0, 1, 0]] },
        { args: [[[1, 1], [1, 0]]], expected: [[1, 1], [1, 1]] },
        { args: [[[1]]], expected: [[0]] },
        { args: [[[0]]], expected: [[0]] },
        { args: [[[0, 1, 0], [0, 1, 0], [0, 1, 0]]], expected: [[0, 0, 0], [1, 1, 1], [0, 0, 0]] },
        { args: [[[1, 1], [1, 1]]], expected: [[1, 1], [1, 1]] },
        { args: [[[1, 1, 1], [1, 1, 1], [1, 1, 1]]], expected: [[1, 0, 1], [0, 0, 0], [1, 0, 1]] },
      ],
      hints: [
        "Se você atualizar uma célula e depois ler esse valor como vizinho de outra, a simulação fica errada. Precisa guardar o estado antigo.",
        "Uma cópia da matriz resolve com O(m·n) de espaço. Para O(1), guarde dois estados no mesmo número.",
        "Bit 0 = estado atual, bit 1 = próximo estado. Conte vizinhos com (board[x][y] & 1), marque board[r][c] |= 2 quando ela viver na próxima geração e, no fim, faça board[r][c] >>= 1.",
      ],
      solution: `function gameOfLife(board) {
  const m = board.length, n = board[0].length;
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      let vivos = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < m && nc >= 0 && nc < n) vivos += board[nr][nc] & 1;
        }
      const vivo = board[r][c] & 1;
      if ((vivo && (vivos === 2 || vivos === 3)) || (!vivo && vivos === 3)) board[r][c] |= 2;
    }
  }
  for (let r = 0; r < m; r++)
    for (let c = 0; c < n; c++) board[r][c] >>= 1;
}`,
      explanation: `<p>Junta as duas ferramentas do módulo: vizinhança de 8 direções com checagem de limites e <b>codificação de estados</b> para atualização simultânea. Durante a primeira passada, o bit 0 continua sendo o estado antigo (só escrevemos no bit 1), então todos os vizinhos são lidos corretamente. A segunda passada promove o bit 1 para o estado atual.</p>`,
      complexity: "Tempo O(m·n) · Espaço O(1)",
    },
  ],
});
