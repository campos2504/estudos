window.LC_PATTERNS = window.LC_PATTERNS || [];
window.LC_PATTERNS.push({
  id: "intervals-greedy",
  order: 15,
  title: "Intervalos & Greedy",
  level: "Intermediário",
  icon: "📅",
  summary: "Ordene os intervalos (por início ou por fim) e percorra uma vez tomando a melhor decisão local. Greedy = escolher o que parece melhor agora, quando dá para provar que isso nunca atrapalha o futuro.",
  signals: [
    "A entrada é uma lista de intervalos [início, fim] (reuniões, reservas, faixas)",
    "\"Mesclar\", \"sobrepor\", \"conflito\", \"inserir intervalo\"",
    "\"Mínimo de salas / remoções / flechas\" para lidar com sobreposições",
    "\"Dá para chegar ao fim?\" / \"qual o máximo alcançável?\" percorrendo uma vez",
    "Uma solução por DP parece possível, mas uma escolha local óbvia sempre funciona",
  ],
  lesson: [
    {
      title: "A ideia",
      video: "videos/15-intervals-greedy.mp4",
      html: `
        <p>Intervalos soltos e embaralhados são difíceis de comparar: qualquer um pode sobrepor qualquer outro → <b>O(n²)</b> pares.</p>
        <p>Depois de <b>ordenar por início</b>, só precisamos comparar cada intervalo com o <b>último</b> que guardamos. Se ele não encosta no último, não encosta em nenhum anterior. Uma passada → <b>O(n log n)</b> (por causa da ordenação).</p>
        <p>Dois intervalos <code>[a, b]</code> e <code>[c, d]</code> com <code>a ≤ c</code> se sobrepõem quando <b><code>c ≤ b</code></b> (o segundo começa antes de o primeiro terminar). Atenção a se "encostar" (<code>c == b</code>) conta como sobreposição — cada problema define isso.</p>`,
    },
    { title: "Veja funcionando: mesclar intervalos", demo: "merge" },
    {
      title: "Template: ordenar e mesclar",
      html: `<p>A base de quase todo problema de intervalos. <code>res</code> guarda o resultado; sempre olhamos para o último dele.</p>`,
      code: `function merge(intervals) {
  intervals.sort((a, b) => a[0] - b[0]);       // ordena por início
  const res = [];
  for (const [ini, fim] of intervals) {
    const ultimo = res[res.length - 1];
    if (ultimo && ini <= ultimo[1]) {
      ultimo[1] = Math.max(ultimo[1], fim);    // sobrepõe → estica o último
    } else {
      res.push([ini, fim]);                    // não sobrepõe → novo bloco
    }
  }
  return res;
}`,
    },
    {
      title: "Greedy: quando a escolha local funciona?",
      html: `
        <p>Um algoritmo <b>guloso</b> toma, a cada passo, a decisão que parece melhor <i>agora</i> e nunca volta atrás. É rápido, mas nem sempre é correto — por isso precisamos de um argumento.</p>
        <p>O argumento clássico é a <b>troca</b> (exchange argument): <i>"pegue qualquer solução ótima; se ela não fez a escolha gulosa, troque a escolha dela pela gulosa — a solução continua válida e não piora"</i>. Logo, a escolha gulosa é segura.</p>
        <p>Exemplo: <b>manter o máximo de intervalos sem sobreposição</b>. Ordene por <b>fim</b> e sempre fique com o que <b>termina primeiro</b>. Por quê? Ele deixa o máximo de espaço livre para os próximos. Se uma solução ótima começasse com outro intervalo X, trocar X pelo que termina primeiro não cria conflito (ele termina ainda mais cedo) — então não perdemos nada.</p>
        <p> <b>Por início</b> → bom para <i>mesclar</i>/inserir. <b>Por fim</b> → bom para <i>escolher o máximo de intervalos compatíveis</i> (ou remover o mínimo).</p>`,
    },
    { title: "Veja funcionando: Jump Game guloso", demo: "jump" },
    {
      title: "Template: greedy de alcance",
      html: `<p>Em vez de testar todos os caminhos (backtracking/DP), guarde só <b>a melhor informação até agora</b> — aqui, o ponto mais distante alcançável.</p>`,
      code: `function canReach(nums) {
  let alcance = 0;                        // mais longe que já sei chegar
  for (let i = 0; i < nums.length; i++) {
    if (i > alcance) return false;        // nem chego aqui
    alcance = Math.max(alcance, i + nums[i]);
  }
  return true;
}`,
    },
    {
      title: "Variações, armadilhas e complexidade",
      html: `
        <ul>
          <li><b>Contar sobreposições simultâneas</b> (salas de reunião): separe inícios e fins em dois arrays ordenados e "varra" o tempo, ou use um min-heap com os horários de término.</li>
          <li><b>Inserir</b> num array já ordenado: três fases — antes, sobrepostos (mescla), depois. O(n), sem ordenar.</li>
          <li><b>Greedy com saldo</b> (Gas Station): se o saldo ficar negativo, nenhum ponto anterior serve como início → recomece daqui.</li>
        </ul>
        <p><b>Armadilhas:</b></p>
        <ul>
          <li>Ordenar com <code>sort()</code> sem comparador: em JS ele ordena como <b>texto</b> (<code>[10, 9]</code> fica antes de <code>[9, ...]</code>). Use <code>(a, b) =&gt; a[0] - b[0]</code>.</li>
          <li>Confundir <code>&lt;</code> com <code>&lt;=</code> na hora de decidir se intervalos que só se encostam se sobrepõem.</li>
          <li>Ao mesclar, usar <code>fim</code> em vez de <code>Math.max(ultimo[1], fim)</code> — um intervalo pode estar totalmente dentro do outro.</li>
          <li>Aplicar greedy sem justificar: se não achar um argumento de troca, desconfie (talvez seja DP).</li>
        </ul>
        <p><b>Complexidade típica:</b> O(n log n) tempo pela ordenação, O(n) ou O(1) de espaço extra.</p>`,
    },
  ],
  demos: [
    {
      id: "merge",
      title: "Mesclando [[1,3],[8,10],[2,6],[15,18],[9,12]]",
      frames: function () {
        const iv = [[1, 3], [8, 10], [2, 6], [15, 18], [9, 12]];
        const show = (arr) => arr.map((x) => `[${x[0]},${x[1]}]`);
        const F = [];
        F.push({ kind: "array", array: show(iv), note: "Intervalos fora de ordem: qualquer um pode sobrepor qualquer outro." });
        const s = iv.map((x) => x.slice()).sort((a, b) => a[0] - b[0]);
        F.push({ kind: "array", array: show(s), note: "Passo 1: <b>ordenar por início</b>. Agora só preciso comparar com o último intervalo do resultado." });
        const res = [];
        s.forEach(([ini, fim], i) => {
          const ult = res[res.length - 1];
          if (ult && ini <= ult[1]) {
            const antes = `[${ult[0]},${ult[1]}]`;
            ult[1] = Math.max(ult[1], fim);
            F.push({ kind: "array", array: show(s), pointers: { i }, highlight: [i], done: [...Array(i).keys()], aux: [{ label: "Resultado", items: show(res) }], vars: { inicio: ini, ultimoFim: ult[1] }, note: `[${ini},${fim}] começa em ${ini} ≤ fim do último ${antes} → <b>sobrepõe</b>. Estica o último para [${ult[0]},${ult[1]}].` });
          } else {
            res.push([ini, fim]);
            F.push({ kind: "array", array: show(s), pointers: { i }, highlight: [i], done: [...Array(i).keys()], aux: [{ label: "Resultado", items: show(res) }], vars: { inicio: ini }, note: ult ? `[${ini},${fim}] começa depois de o último terminar (${ult[1]}) → <b>novo bloco</b>.` : `Primeiro intervalo → entra direto no resultado.` });
          }
        });
        F.push({ kind: "array", array: show(res), done: [...Array(res.length).keys()], note: `Pronto! ${s.length} intervalos viraram ${res.length} blocos sem sobreposição. ` });
        return F;
      },
    },
    {
      id: "jump",
      title: "Jump Game: [3,1,0,2,0,1,4]",
      frames: function () {
        const nums = [3, 1, 0, 2, 0, 1, 4];
        const F = [];
        let far = 0;
        F.push({ kind: "array", array: nums, vars: { alcance: 0 }, note: "Cada valor é o tamanho máximo do pulo. Guardamos só <b>alcance</b>: o índice mais distante que já sabemos atingir." });
        for (let i = 0; i < nums.length; i++) {
          if (i > far) {
            F.push({ kind: "array", array: nums, pointers: { i }, highlight: [i], window: [0, far], vars: { alcance: far }, note: `i = ${i} está além do alcance (${far}) → impossível chegar. ` });
            return F;
          }
          const antes = far;
          far = Math.max(far, i + nums[i]);
          F.push({
            kind: "array",
            array: nums,
            pointers: { i },
            highlight: [i],
            window: [0, Math.min(far, nums.length - 1)],
            done: [...Array(i).keys()],
            vars: { alcance: far, "i + nums[i]": i + nums[i] },
            note: far > antes ? `De ${i} consigo ir até ${i + nums[i]} → alcance melhora para <b>${far}</b>.` : `De ${i} só chego a ${i + nums[i]}, que não melhora o alcance (${far}). Tudo bem: não precisamos decidir <i>de onde</i> pular.`,
          });
          if (far >= nums.length - 1) {
            F.push({ kind: "array", array: nums, pointers: { i }, window: [0, nums.length - 1], done: [...Array(nums.length).keys()], vars: { alcance: far }, note: `Alcance ${far} ≥ último índice (${nums.length - 1}) → dá para chegar! Note que passamos pelo 0 no índice 2 sem problema.` });
            return F;
          }
        }
        return F;
      },
    },
  ],
  problems: [
    {
      id: "meeting-rooms",
      title: "Salas de Reunião",
      difficulty: "Fácil",
      leetcode: 252,
      fn: "canAttendMeetings",
      params: ["intervals"],
      description: `<p>Dado um array de horários de reuniões <code>intervals</code>, onde <code>intervals[i] = [início, fim]</code>, determine se uma pessoa consegue participar de <b>todas</b> as reuniões.</p>
<p>Uma reunião que termina em <code>t</code> não conflita com outra que começa em <code>t</code>.</p>`,
      examples: [
        { input: "intervals = [[0,30],[5,10],[15,20]]", output: "false" },
        { input: "intervals = [[7,10],[2,4]]", output: "true" },
      ],
      starter: `function canAttendMeetings(intervals) {
  // Dica: ordene por início e compare vizinhos.
}`,
      tests: [
        { args: [[[0, 30], [5, 10], [15, 20]]], expected: false },
        { args: [[[7, 10], [2, 4]]], expected: true },
        { args: [[]], expected: true },
        { args: [[[1, 5], [5, 10]]], expected: true },
        { args: [[[1, 2]]], expected: true },
        { args: [[[5, 8], [6, 8]]], expected: false },
      ],
      hints: [
        "Se as reuniões estiverem ordenadas por início, um conflito só pode acontecer entre reuniões vizinhas.",
        "Depois de ordenar, se intervals[i][0] < intervals[i-1][1], há conflito.",
      ],
      solution: `function canAttendMeetings(intervals) {
  intervals.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < intervals.length; i++) {
    if (intervals[i][0] < intervals[i - 1][1]) return false;
  }
  return true;
}`,
      explanation: `<p>O primeiro passo do padrão: <b>ordenar por início</b>. Depois disso basta comparar cada reunião com a anterior — se nem a vizinha conflita, nenhuma anterior conflita (elas terminam ainda antes ou o conflito já teria aparecido).</p>`,
      complexity: "Tempo O(n log n) · Espaço O(1)",
    },
    {
      id: "merge-intervals",
      title: "Mesclar Intervalos",
      difficulty: "Médio",
      leetcode: 56,
      fn: "merge",
      params: ["intervals"],
      description: `<p>Dado um array <code>intervals</code> onde <code>intervals[i] = [início, fim]</code>, mescle todos os intervalos que se sobrepõem e retorne um array de intervalos sem sobreposição que cubra todos os da entrada.</p>
<p>Intervalos que apenas se encostam (ex.: <code>[1,4]</code> e <code>[4,5]</code>) também devem ser mesclados. Retorne o resultado <b>ordenado por início</b>.</p>`,
      examples: [
        { input: "intervals = [[1,3],[2,6],[8,10],[15,18]]", output: "[[1,6],[8,10],[15,18]]" },
        { input: "intervals = [[1,4],[4,5]]", output: "[[1,5]]" },
      ],
      starter: `function merge(intervals) {
  
}`,
      tests: [
        { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
        { args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
        { args: [[[1, 4], [0, 4]]], expected: [[0, 4]] },
        { args: [[[1, 4], [2, 3]]], expected: [[1, 4]] },
        { args: [[[1, 1]]], expected: [[1, 1]] },
        { args: [[[5, 6], [1, 2], [3, 4]]], expected: [[1, 2], [3, 4], [5, 6]] },
      ],
      hints: [
        "Ordene por início com um comparador numérico.",
        "Percorra mantendo o resultado; compare o intervalo atual só com o último do resultado.",
        "Se início atual ≤ fim do último, mescle com Math.max — o atual pode estar inteiro dentro do último.",
      ],
      solution: `function merge(intervals) {
  intervals.sort((a, b) => a[0] - b[0]);
  const res = [];
  for (const [ini, fim] of intervals) {
    const ultimo = res[res.length - 1];
    if (ultimo && ini <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], fim);
    else res.push([ini, fim]);
  }
  return res;
}`,
      explanation: `<p>O template exato. Ordenar por início garante que, se o atual não sobrepõe o último bloco, ele também não sobrepõe nada antes. O <code>Math.max</code> cobre o caso de um intervalo contido em outro (<code>[1,4]</code> e <code>[2,3]</code>).</p>`,
      complexity: "Tempo O(n log n) · Espaço O(n) para a saída",
    },
    {
      id: "insert-interval",
      title: "Inserir Intervalo",
      difficulty: "Médio",
      leetcode: 57,
      fn: "insert",
      params: ["intervals", "newInterval"],
      description: `<p>Você recebe <code>intervals</code>, uma lista de intervalos <b>sem sobreposição e ordenada por início</b>, e um intervalo <code>newInterval</code>.</p>
<p>Insira <code>newInterval</code> de forma que a lista continue ordenada e sem sobreposições (mesclando quando necessário). Retorne a nova lista.</p>`,
      examples: [
        { input: "intervals = [[1,3],[6,9]], newInterval = [2,5]", output: "[[1,5],[6,9]]" },
        { input: "intervals = [[1,2],[3,5],[6,7],[8,10],[12,16]], newInterval = [4,8]", output: "[[1,2],[3,10],[12,16]]" },
      ],
      starter: `function insert(intervals, newInterval) {
  // Dica: três fases — antes, sobrepostos, depois.
}`,
      tests: [
        { args: [[[1, 3], [6, 9]], [2, 5]], expected: [[1, 5], [6, 9]] },
        { args: [[[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8]], expected: [[1, 2], [3, 10], [12, 16]] },
        { args: [[], [5, 7]], expected: [[5, 7]] },
        { args: [[[1, 5]], [2, 3]], expected: [[1, 5]] },
        { args: [[[1, 5]], [6, 8]], expected: [[1, 5], [6, 8]] },
        { args: [[[3, 5]], [0, 1]], expected: [[0, 1], [3, 5]] },
        { args: [[[1, 5]], [0, 6]], expected: [[0, 6]] },
      ],
      hints: [
        "A lista já está ordenada: não precisa ordenar de novo, dá para fazer em O(n).",
        "Fase 1: copie os intervalos que terminam antes de newInterval começar. Fase 2: enquanto o intervalo começar antes de newInterval terminar, mescle (min dos inícios, max dos fins).",
        "Fase 3: adicione o newInterval mesclado e copie o resto.",
      ],
      solution: `function insert(intervals, newInterval) {
  const res = [];
  let [ini, fim] = newInterval;
  let i = 0;
  const n = intervals.length;
  while (i < n && intervals[i][1] < ini) res.push(intervals[i++]);
  while (i < n && intervals[i][0] <= fim) {
    ini = Math.min(ini, intervals[i][0]);
    fim = Math.max(fim, intervals[i][1]);
    i++;
  }
  res.push([ini, fim]);
  while (i < n) res.push(intervals[i++]);
  return res;
}`,
      explanation: `<p>Como a entrada já está ordenada, a varredura linear divide a lista em três blocos: os que terminam <b>antes</b> do novo, os que se <b>sobrepõem</b> a ele (que viram um só, crescendo com min/max) e os que começam <b>depois</b>. É a lógica de mesclagem sem o custo da ordenação.</p>`,
      complexity: "Tempo O(n) · Espaço O(n) para a saída",
    },
    {
      id: "non-overlapping-intervals",
      title: "Intervalos Sem Sobreposição",
      difficulty: "Médio",
      leetcode: 435,
      fn: "eraseOverlapIntervals",
      params: ["intervals"],
      description: `<p>Dado um array de intervalos <code>intervals</code>, retorne o <b>número mínimo de intervalos que você precisa remover</b> para que os restantes não se sobreponham.</p>
<p>Intervalos que apenas se encostam (ex.: <code>[1,2]</code> e <code>[2,3]</code>) <b>não</b> se sobrepõem.</p>`,
      examples: [
        { input: "intervals = [[1,2],[2,3],[3,4],[1,3]]", output: "1", explanation: "Removendo [1,3], os demais não se sobrepõem." },
        { input: "intervals = [[1,2],[1,2],[1,2]]", output: "2" },
      ],
      starter: `function eraseOverlapIntervals(intervals) {
  // Dica: remover o mínimo = manter o máximo. Qual intervalo é mais "seguro" manter?
}`,
      tests: [
        { args: [[[1, 2], [2, 3], [3, 4], [1, 3]]], expected: 1 },
        { args: [[[1, 2], [1, 2], [1, 2]]], expected: 2 },
        { args: [[[1, 2], [2, 3]]], expected: 0 },
        { args: [[[1, 100], [11, 22], [1, 11], [2, 12]]], expected: 2 },
        { args: [[[0, 2], [1, 3], [2, 4], [3, 5], [4, 6]]], expected: 2 },
        { args: [[[5, 6]]], expected: 0 },
      ],
      hints: [
        "Minimizar remoções é o mesmo que maximizar quantos intervalos ficam.",
        "Greedy clássico: ordene por FIM. O intervalo que termina primeiro deixa mais espaço para os outros.",
        "Guarde o fim do último mantido; se o próximo começar antes dele, remova o próximo (conte +1); senão, mantenha e atualize o fim.",
      ],
      solution: `function eraseOverlapIntervals(intervals) {
  intervals.sort((a, b) => a[1] - b[1]);
  let removidos = 0;
  let fimAtual = -Infinity;
  for (const [ini, fim] of intervals) {
    if (ini >= fimAtual) fimAtual = fim;  // compatível → mantém
    else removidos++;                     // conflita → remove
  }
  return removidos;
}`,
      explanation: `<p>É o problema de <b>seleção de atividades</b>. Ordenando por <b>fim</b> e mantendo sempre o que termina mais cedo, o argumento de troca garante a otimalidade: em qualquer solução ótima, trocar o primeiro intervalo pelo que termina primeiro não cria conflitos. Ordenar por início aqui falharia (ex.: <code>[1,100]</code> viria primeiro e bloquearia tudo).</p>`,
      complexity: "Tempo O(n log n) · Espaço O(1)",
    },
    {
      id: "jump-game",
      title: "Jogo do Pulo",
      difficulty: "Médio",
      leetcode: 55,
      fn: "canJump",
      params: ["nums"],
      description: `<p>Você começa no índice <code>0</code> de um array <code>nums</code>. Cada elemento <code>nums[i]</code> é o <b>tamanho máximo</b> do pulo a partir daquela posição.</p>
<p>Retorne <code>true</code> se você consegue chegar ao <b>último índice</b>, ou <code>false</code> caso contrário.</p>`,
      examples: [
        { input: "nums = [2,3,1,1,4]", output: "true", explanation: "Pule 1 passo de 0 para 1, depois 3 passos até o fim." },
        { input: "nums = [3,2,1,0,4]", output: "false", explanation: "Todo caminho cai no índice 3, cujo pulo máximo é 0." },
      ],
      starter: `function canJump(nums) {
  // Dica: guarde só o índice mais distante alcançável.
}`,
      tests: [
        { args: [[2, 3, 1, 1, 4]], expected: true },
        { args: [[3, 2, 1, 0, 4]], expected: false },
        { args: [[0]], expected: true },
        { args: [[2, 0, 0]], expected: true },
        { args: [[1, 0, 1]], expected: false },
        { args: [[2, 5, 0, 0]], expected: true },
      ],
      hints: [
        "Testar todos os caminhos de pulo é exponencial. Você não precisa saber QUAL caminho, só se algum existe.",
        "Mantenha 'alcance' = o maior índice que dá para atingir até agora. Em cada i alcançável, alcance = max(alcance, i + nums[i]).",
        "Se em algum momento i > alcance, você ficou preso.",
      ],
      solution: `function canJump(nums) {
  let alcance = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > alcance) return false;
    alcance = Math.max(alcance, i + nums[i]);
  }
  return true;
}`,
      explanation: `<p>Greedy de alcance: se consigo chegar ao índice <code>i</code>, consigo chegar a <b>todos</b> os índices entre 0 e <code>i</code>. Então o conjunto alcançável é sempre um prefixo <code>[0, alcance]</code>, e basta estendê-lo. Não precisamos escolher de onde pular — só acompanhar a melhor fronteira.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "gas-station",
      title: "Posto de Gasolina",
      difficulty: "Médio",
      leetcode: 134,
      fn: "canCompleteCircuit",
      params: ["gas", "cost"],
      description: `<p>Há <code>n</code> postos num circuito circular. O posto <code>i</code> tem <code>gas[i]</code> de combustível, e ir do posto <code>i</code> ao <code>i + 1</code> custa <code>cost[i]</code>.</p>
<p>Você começa com o tanque vazio em algum posto. Retorne o índice do posto inicial que permite dar <b>uma volta completa</b> no sentido horário, ou <code>-1</code> se for impossível. Se existir solução, ela é única.</p>`,
      examples: [
        { input: "gas = [1,2,3,4,5], cost = [3,4,5,1,2]", output: "3" },
        { input: "gas = [2,3,4], cost = [3,4,3]", output: "-1" },
      ],
      starter: `function canCompleteCircuit(gas, cost) {
  
}`,
      tests: [
        { args: [[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], expected: 3 },
        { args: [[2, 3, 4], [3, 4, 3]], expected: -1 },
        { args: [[5], [4]], expected: 0 },
        { args: [[3, 1, 1], [1, 2, 2]], expected: 0 },
        { args: [[1, 2], [2, 1]], expected: 1 },
        { args: [[5, 1, 2, 3, 4], [4, 4, 1, 5, 1]], expected: 4 },
      ],
      hints: [
        "Se a soma total de gas for menor que a soma de cost, é impossível. Caso contrário, existe resposta.",
        "Simule a partir de um início. Se o tanque ficar negativo ao sair do posto i, nenhum posto entre o início e i serve como início.",
        "Então recomece em i + 1 com o tanque zerado. O último início escolhido é a resposta.",
      ],
      solution: `function canCompleteCircuit(gas, cost) {
  let total = 0, tanque = 0, inicio = 0;
  for (let i = 0; i < gas.length; i++) {
    const saldo = gas[i] - cost[i];
    total += saldo;
    tanque += saldo;
    if (tanque < 0) {
      inicio = i + 1;  // nenhum posto até i serve
      tanque = 0;
    }
  }
  return total >= 0 ? inicio : -1;
}`,
      explanation: `<p>A observação gulosa: se partindo de <code>s</code> eu fico sem combustível em <code>i</code>, partir de qualquer posto entre <code>s</code> e <code>i</code> também falha — eu chegaria nele com tanque ≥ 0, ou seja, com <i>pelo menos</i> o que teria começando dali. Isso permite descartar o bloco inteiro e testar tudo numa única passada.</p>`,
      complexity: "Tempo O(n) · Espaço O(1)",
    },
    {
      id: "meeting-rooms-ii",
      title: "Salas de Reunião II",
      difficulty: "Difícil",
      leetcode: 253,
      fn: "minMeetingRooms",
      params: ["intervals"],
      description: `<p>Dado um array de horários de reuniões <code>intervals</code>, onde <code>intervals[i] = [início, fim]</code>, retorne o <b>número mínimo de salas</b> necessárias para que todas aconteçam.</p>
<p>Uma reunião que termina em <code>t</code> libera a sala para outra que começa em <code>t</code>. (No LeetCode este problema é classificado como Médio.)</p>`,
      examples: [
        { input: "intervals = [[0,30],[5,10],[15,20]]", output: "2" },
        { input: "intervals = [[7,10],[2,4]]", output: "1" },
      ],
      starter: `function minMeetingRooms(intervals) {
  // Dica: o que importa é o maior número de reuniões acontecendo ao mesmo tempo.
}`,
      tests: [
        { args: [[[0, 30], [5, 10], [15, 20]]], expected: 2 },
        { args: [[[7, 10], [2, 4]]], expected: 1 },
        { args: [[]], expected: 0 },
        { args: [[[1, 5], [5, 10]]], expected: 1 },
        { args: [[[1, 10], [2, 7], [3, 19], [8, 12], [10, 20], [11, 30]]], expected: 4 },
        { args: [[[1, 2], [1, 2], [1, 2]]], expected: 3 },
      ],
      hints: [
        "A resposta é o máximo de reuniões simultâneas em qualquer instante.",
        "Separe os inícios e os fins em dois arrays e ordene cada um. Percorra os inícios: cada início ocupa uma sala.",
        "Antes de ocupar, libere: enquanto o menor fim ainda não usado for ≤ início atual, uma sala foi liberada (avance o ponteiro de fins).",
      ],
      solution: `function minMeetingRooms(intervals) {
  const inicios = intervals.map((x) => x[0]).sort((a, b) => a - b);
  const fins = intervals.map((x) => x[1]).sort((a, b) => a - b);
  let salas = 0, maximo = 0, e = 0;
  for (const ini of inicios) {
    while (e < fins.length && fins[e] <= ini) {
      salas--;  // uma reunião terminou e liberou a sala
      e++;
    }
    salas++;
    maximo = Math.max(maximo, salas);
  }
  return maximo;
}`,
      explanation: `<p>Uma <b>varredura cronológica</b>: ordenando inícios e fins separadamente, percorremos os eventos na ordem do tempo. Não importa <i>qual</i> reunião terminou — só que uma sala ficou livre. O pico de salas ocupadas é a resposta.</p>
<p>Alternativa equivalente: ordenar por início e manter um <b>min-heap com os horários de término</b> das salas em uso; se o topo ≤ início atual, reaproveite a sala (pop). O tamanho final do heap é a resposta.</p>`,
      complexity: "Tempo O(n log n) · Espaço O(n)",
    },
  ],
});
