/* Capítulos 4–7: Rate Limiter, Consistent Hashing, Key-Value Store, IDs únicos */
(function () {
  'use strict';
  var C = window.SD_CHAPTERS = window.SD_CHAPTERS || [];

  /* ===================== 4. RATE LIMITER ===================== */
  C.push({
    id: 'rate-limiter',
    num: 4,
    title: 'Rate Limiter',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 4 (Design A Rate Limiter)',
    short: 'Token bucket, leaking bucket, janelas fixas e deslizantes, Redis, headers 429 e limitação distribuída.',
    objective: 'Projetar um limitador de taxa no lado do servidor que proteja APIs contra abuso e picos, com baixa latência e funcionando em vários servidores.',
    sections: [
      { t: 'Por que limitar', html: `<ul><li>Evitar <b>DoS</b> (intencional ou acidental) que esgota recursos.</li><li><b>Reduzir custo</b> — especialmente com APIs pagas de terceiros.</li><li>Impedir que um cliente ruidoso prejudique os demais.</li></ul><p>Requisitos típicos: limitar com precisão, baixa latência, pouca memória, funcionar de forma distribuída, avisar claramente o cliente (HTTP <code>429 Too Many Requests</code>) e tolerar falhas (se o limitador cair, o sistema continua).</p>` },
      { t: 'Onde colocar', html: `<p>No cliente é inseguro (pode ser forjado). No servidor, como <b>middleware</b> antes das APIs, ou no <b>API Gateway</b> (serviço gerenciado que já faz autenticação, TLS, whitelist de IP etc.). A escolha depende da stack, de quem vai manter e se você precisa de um algoritmo específico.</p>` },
      { t: 'Token bucket', html: `<p>Um balde com capacidade <i>C</i> recebe tokens a uma taxa fixa. Cada requisição consome um token; sem token → rejeita. Permite <b>rajadas curtas</b> até C. Simples e eficiente em memória — usado por Amazon e Stripe. Parâmetros: tamanho do balde e taxa de reabastecimento.</p>` },
      { t: 'Leaking bucket', html: `<p>Requisições entram numa fila FIFO de tamanho fixo e saem a uma taxa constante. Fila cheia → descarta. Bom para <b>vazão estável</b> (ex.: Shopify), mas uma rajada enche a fila com requisições antigas e as novas são descartadas.</p>` },
      { t: 'Fixed window counter', html: `<p>O tempo é dividido em janelas fixas (ex.: cada minuto) com um contador. Simples e barato, mas um pico na <b>borda entre duas janelas</b> pode deixar passar até 2× o limite num intervalo curto.</p>` },
      { t: 'Sliding window log', html: `<p>Guarda o timestamp de cada requisição (ex.: sorted set no Redis). A cada requisição, remove os timestamps mais antigos que a janela e conta o restante. <b>Muito preciso</b>, mas consome muita memória (guarda até requisições rejeitadas, na versão do livro).</p>` },
      { t: 'Sliding window counter', html: `<p>Híbrido: estima as requisições na janela móvel como <code>atual + anterior × (fração da janela anterior que ainda se sobrepõe)</code>. Suaviza picos e usa pouca memória; é uma aproximação (assume distribuição uniforme na janela anterior), mas com erro baixo na prática.</p>` },
      { t: 'Arquitetura e regras', html: `<p>Contadores ficam num cache em memória (Redis com <code>INCR</code> e <code>EXPIRE</code>) — banco em disco seria lento demais. Regras (ex.: “5 mensagens de marketing por dia”, “5 logins por minuto”) ficam em arquivos de configuração, carregadas por workers para um cache. A resposta inclui headers como <code>X-Ratelimit-Remaining</code>, <code>X-Ratelimit-Limit</code> e <code>X-Ratelimit-Retry-After</code>. Requisições limitadas podem ser descartadas ou enfileiradas para depois.</p>` },
      { t: 'Ambiente distribuído', html: `<p><b>Race condition</b>: dois servidores leem o contador 3, ambos escrevem 4. Soluções: scripts Lua atômicos ou sorted sets no Redis (locks são lentos). <b>Sincronização</b>: com vários limitadores, use um store centralizado (Redis) em vez de sticky sessions. Otimizações: data centers na borda, consistência eventual entre regiões. Monitore se as regras estão rígidas ou frouxas demais.</p>` }
    ],
    diagram: {
      height: 500,
      nodes: {
        q: { type: 'queue', label: 'Fila (requisições\nlimitadas)', x: 320, y: 75, w: 170 },
        client: { type: 'client', label: 'Clientes', x: 90, y: 250, w: 140 },
        rl: { type: 'ratelimiter', label: 'Rate Limiter\n(middleware)', x: 320, y: 250, w: 170 },
        api: { type: 'web', label: 'API Servers', x: 580, y: 160 },
        redis: { type: 'cache', label: 'Redis\n(contadores)', x: 580, y: 330 },
        rulecache: { type: 'cache', label: 'Cache de regras', x: 320, y: 440, w: 170 },
        ruleworker: { type: 'worker', label: 'Workers\n(carregam regras)', x: 620, y: 440, w: 170 },
        rules: { type: 'storage', label: 'Regras\n(YAML em disco)', x: 880, y: 440, w: 170 }
      },
      steps: [
        { title: 'Sem limitação', text: 'Clientes chamam as APIs diretamente. Um cliente abusivo pode derrubar tudo.', nodes: ['client', 'api'], edges: [['client', 'api', 'HTTP']] },
        { title: 'Middleware de rate limiting', text: 'Toda requisição passa pelo limitador antes de chegar às APIs.', nodes: ['rl'], remove: ['client>api'], edges: [['client', 'rl'], ['rl', 'api', 'permitida']] },
        { title: 'Contadores no Redis', text: 'Contadores/baldes vivem em memória com TTL. INCR e EXPIRE são rápidos e atômicos.', nodes: ['redis'], edges: [['rl', 'redis', 'INCR / EXPIRE']] },
        { title: 'Rejeitando com 429', text: 'Excedeu? Responde 429 Too Many Requests com headers X-Ratelimit-Remaining, Limit e Retry-After.', edges: [['rl', 'client', '429', 'dashed']] },
        { title: 'Regras configuráveis', text: 'Regras ficam em disco; workers as carregam periodicamente para um cache que o limitador consulta.', nodes: ['rules', 'ruleworker', 'rulecache'], edges: [['rules', 'ruleworker'], ['ruleworker', 'rulecache'], ['rulecache', 'rl', 'regras']] },
        { title: 'Enfileirar excedentes (opcional)', text: 'Em vez de descartar, algumas requisições (ex.: pedidos) podem ser enfileiradas para processar depois.', nodes: ['q'], edges: [['rl', 'q', 'opcional', 'dashed']] },
        { title: 'Distribuído', text: 'Vários limitadores stateless compartilham o mesmo Redis; scripts Lua garantem atomicidade (sem race condition).', relabel: { rl: 'Rate Limiters\n(N instâncias)', redis: 'Redis central\n(script Lua)' } }
      ]
    },
    tradeoffs: [
      { t: 'Token bucket x leaking bucket', d: 'Token permite rajadas; leaking garante vazão constante. Escolha conforme o backend tolera picos ou não.' },
      { t: 'Precisão x memória', d: 'Sliding log é exato mas guarda cada timestamp; sliding counter e fixed window usam O(1) por cliente.' },
      { t: 'Centralizado x local', d: 'Redis central dá limite global exato, mas adiciona latência de rede; contadores locais são rápidos, mas o limite vira aproximado.' },
      { t: 'Fail-open x fail-closed', d: 'Se o Redis cair, deixar passar tudo (disponibilidade) ou bloquear tudo (proteção)? A maioria escolhe fail-open.' }
    ],
    interviewer: [
      { q: 'Como identificar o cliente?', a: 'Por user ID (autenticado), API key ou IP — cada uma com prós e contras (IPs compartilhados via NAT, por exemplo).' },
      { q: 'Como evitar race conditions no contador?', a: 'Operações atômicas do Redis (INCR), scripts Lua ou estruturas como sorted sets, evitando locks distribuídos.' },
      { q: 'Hard limit x soft limit?', a: 'Hard nunca permite exceder; soft permite exceder por pouco tempo (absorver rajadas).' },
      { q: 'Como o cliente deve reagir ao 429?', a: 'Respeitar Retry-After, usar backoff exponencial com jitter e cachear para evitar chamadas repetidas.' }
    ],
    summary: [
      'Cinco algoritmos: token bucket, leaking bucket, fixed window, sliding log e sliding counter.',
      'Contadores em memória (Redis) com TTL; regras em configuração.',
      'Responda 429 com headers informativos.',
      'Distribuído: store central + operações atômicas (Lua).',
      'Limitação pode existir em várias camadas (L3 com iptables, L7 com HTTP).'
    ],
    quiz: [
      { q: 'Qual algoritmo permite rajadas curtas até a capacidade do balde?', o: ['Leaking bucket', 'Token bucket', 'Fixed window', 'Nenhum'], a: 1, e: 'Tokens acumulados até a capacidade podem ser gastos de uma vez, permitindo uma rajada.' },
      { q: 'Qual é a fraqueza clássica do fixed window counter?', o: ['Consome muita memória', 'Pico na borda entre janelas pode permitir até 2× o limite', 'Não funciona com Redis', 'Não permite configurar limites'], a: 1, e: 'Ex.: limite 5/min; 5 requisições às 0:59 e 5 às 1:01 → 10 em 2 segundos.' },
      { q: 'Qual código HTTP indica rate limiting?', o: ['403', '404', '429', '503'], a: 2, e: '429 Too Many Requests, idealmente com Retry-After.' },
      { q: 'Por que guardar contadores em Redis e não em banco relacional?', o: ['Redis é mais barato em disco', 'Acesso em memória é muito mais rápido e oferece INCR/EXPIRE', 'SQL não suporta números', 'Por segurança'], a: 1, e: 'O limitador está no caminho de toda requisição; precisa de latência de microssegundos/poucos ms.' },
      { q: 'Sliding window counter: limite 7/min, 5 req no minuto anterior, 3 no atual, e estamos a 30% do minuto atual. Estimativa?', o: ['8 → rejeita', '6,5 → aceita', '3 → aceita', '5 → aceita'], a: 1, e: '3 + 5 × 0,7 = 6,5 < 7 → aceita (arredondando para baixo, 6).' },
      { q: 'Como resolver race condition entre limitadores distribuídos?', o: ['Sticky sessions', 'Scripts Lua / operações atômicas no Redis', 'Aumentar o TTL', 'Usar CDN'], a: 1, e: 'A operação “ler, checar e incrementar” deve ser atômica no store central.' }
    ],
    sims: ['rate-limiter']
  });

  /* ===================== 5. CONSISTENT HASHING ===================== */
  C.push({
    id: 'consistent-hashing',
    num: 5,
    title: 'Consistent Hashing',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 5 (Design Consistent Hashing)',
    short: 'Anel de hash, nós virtuais e por que só ~k/n chaves mudam de lugar quando o cluster muda.',
    objective: 'Distribuir chaves entre servidores de forma que adicionar ou remover servidores mova o mínimo possível de dados.',
    sections: [
      { t: 'O problema do hash módulo N', html: `<p>A forma ingênua é <code>servidor = hash(chave) % N</code>. Funciona enquanto N é fixo. Quando um servidor sai (N: 4 → 3), <b>quase todas as chaves</b> mudam de servidor — tempestade de cache misses ou migração massiva de dados.</p>` },
      { t: 'O anel de hash', html: `<p>Imagine o espaço de saída do hash (ex.: 0 a 2<sup>32</sup>−1, ou 2<sup>160</sup> no SHA-1) dobrado num círculo. Servidores são posicionados no anel pelo hash do nome/IP. Cada chave é posicionada pelo seu hash e pertence ao <b>primeiro servidor encontrado no sentido horário</b>.</p>` },
      { t: 'Adicionando e removendo servidores', html: `<p>Ao adicionar um servidor, só as chaves entre ele e seu antecessor (anti-horário) mudam. Ao remover, só as chaves dele vão para o sucessor. Em média, apenas <b>k/n</b> chaves se movem (k = chaves, n = servidores).</p>` },
      { t: 'Problemas da abordagem básica', html: `<p>Com poucos servidores, as <b>partições</b> (trechos do anel) ficam de tamanhos muito diferentes, e a <b>distribuição de chaves</b> fica desbalanceada — um servidor pode receber a maioria das chaves.</p>` },
      { t: 'Nós virtuais', html: `<p>Cada servidor físico aparece várias vezes no anel (S0_0, S0_1, …). Com 100–200 nós virtuais por servidor, o desvio padrão da carga cai para ~5–10% da média. Bônus: servidores mais potentes podem ter mais nós virtuais. Custo: mais metadados para guardar.</p>` },
      { t: 'Onde é usado', html: `<p>Amazon Dynamo e Apache Cassandra (particionamento), Discord (chat), Akamai (CDN), Maglev (load balancer do Google), Memcached clients e sistemas de cache distribuído.</p>` }
    ],
    diagram: {
      height: 470,
      nodes: {
        client: { type: 'client', label: 'Requisição\n(chave k)', x: 100, y: 235, w: 150 },
        router: { type: 'service', label: 'hash(k) mod 4', x: 360, y: 235, w: 180 },
        s0: { type: 'cache', label: 'Servidor 0', x: 650, y: 60 },
        s1: { type: 'cache', label: 'Servidor 1', x: 650, y: 175 },
        s2: { type: 'cache', label: 'Servidor 2', x: 650, y: 295 },
        s3: { type: 'cache', label: 'Servidor 3', x: 650, y: 410 },
        s4: { type: 'cache', label: 'Servidor 4\n(novo)', x: 890, y: 235, w: 150, color: 'var(--accent)' }
      },
      steps: [
        { title: 'Hash módulo N', text: 'Com 4 servidores, a chave vai para hash(k) % 4. Distribuição uniforme — enquanto N não muda.', nodes: ['client', 'router', 's0', 's1', 's2', 's3'], edges: [['client', 'router'], ['router', 's0'], ['router', 's1'], ['router', 's2'], ['router', 's3']] },
        { title: 'Um servidor cai…', text: 'Agora é hash(k) % 3: a maioria das chaves muda de servidor, inclusive as que estavam em servidores saudáveis. Cache misses em massa.', remove: ['s3'], relabel: { router: 'hash(k) mod 3\n(quase tudo move)' } },
        { title: 'Anel de hash', text: 'Servidores e chaves vão para o mesmo espaço circular. Cada chave pertence ao próximo servidor no sentido horário.', nodes: ['s3'], relabel: { router: 'Anel de hash\n(sentido horário)' }, edges: [['router', 's3']] },
        { title: 'Adicionando um servidor', text: 'O servidor 4 entra no anel: só as chaves entre ele e o antecessor migram (≈ k/n). O resto fica onde está.', nodes: ['s4'], edges: [['router', 's4', 'só ~k/n']] },
        { title: 'Nós virtuais', text: 'Cada servidor ocupa centenas de posições no anel, equilibrando a carga e permitindo pesos diferentes.', relabel: { s0: 'Servidor 0\n(×150 vnodes)', s1: 'Servidor 1\n(×150 vnodes)', s2: 'Servidor 2\n(×150 vnodes)', s3: 'Servidor 3\n(×150 vnodes)', s4: 'Servidor 4\n(×150 vnodes)' } }
      ]
    },
    tradeoffs: [
      { t: 'Mais nós virtuais', d: 'Melhor balanceamento, porém mais memória para o mapa do anel e buscas um pouco mais caras (busca binária num array maior).' },
      { t: 'Consistent hashing x tabela de diretório', d: 'O anel é descentralizado e determinístico; um diretório dá controle fino de placement, mas é um componente a mais (e possível SPOF).' }
    ],
    interviewer: [
      { q: 'Quantas chaves se movem ao adicionar um servidor?', a: 'Em média k/n — apenas as do intervalo entre o novo servidor e seu antecessor no anel.' },
      { q: 'Como encontrar rapidamente o servidor de uma chave?', a: 'Mantendo as posições dos (v)nós ordenadas e fazendo busca binária pelo primeiro ≥ hash(k), com wrap-around.' },
      { q: 'Como lidar com servidores de capacidades diferentes?', a: 'Dando mais nós virtuais aos servidores mais potentes (peso proporcional).' }
    ],
    summary: [
      'Hash módulo N redistribui quase tudo quando N muda.',
      'No anel, a chave pertence ao próximo servidor no sentido horário.',
      'Mudanças afetam só ~k/n chaves.',
      'Nós virtuais equilibram a carga e permitem pesos.',
      'Base de Dynamo, Cassandra, CDNs e caches distribuídos.'
    ],
    quiz: [
      { q: 'Com hash % N, o que acontece quando N muda de 4 para 3?', o: ['Só as chaves do servidor removido mudam', 'A maioria das chaves muda de servidor', 'Nenhuma chave muda', 'Exatamente metade muda'], a: 1, e: 'O módulo muda para quase todas as chaves; em geral ~75% são remapeadas.' },
      { q: 'No anel, uma chave é atribuída a qual servidor?', o: ['Ao mais próximo em qualquer direção', 'Ao primeiro no sentido horário a partir da posição da chave', 'Ao servidor com menos chaves', 'Aleatoriamente'], a: 1, e: 'Convenção: anda-se no sentido horário até encontrar um servidor.' },
      { q: 'Para que servem os nós virtuais?', o: ['Reduzir latência de rede', 'Equilibrar a distribuição de chaves e permitir pesos', 'Criptografar as chaves', 'Substituir réplicas'], a: 1, e: 'Muitas posições por servidor reduzem a variância do tamanho das partições.' },
      { q: 'Adicionando 1 servidor a um cluster de 9 com 900 mil chaves, quantas se movem aproximadamente?', o: ['~0', '~90 mil', '~450 mil', '~810 mil'], a: 1, e: 'O novo servidor fica com ~1/10 das chaves: ~90 mil.' },
      { q: 'Qual destes sistemas usa consistent hashing para particionar dados?', o: ['MySQL single node', 'Apache Cassandra', 'SQLite', 'Excel'], a: 1, e: 'Cassandra (e Dynamo) usam o anel com vnodes.' }
    ],
    sims: ['consistent-hashing']
  });

  /* ===================== 6. KEY-VALUE STORE ===================== */
  C.push({
    id: 'kv-store',
    num: 6,
    title: 'Key-Value Store distribuído',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 6 (Design A Key-value Store); Amazon Dynamo paper; DDIA cap. 5',
    short: 'CAP, particionamento, replicação, quorum N/W/R, vector clocks, gossip, hinted handoff e Merkle trees.',
    objective: 'Projetar um armazenamento chave-valor com put/get, alta disponibilidade, escala horizontal e consistência ajustável.',
    sections: [
      { t: 'Requisitos', html: `<p>Pares pequenos (&lt; 10 KB), capacidade de guardar big data, alta disponibilidade (responde mesmo com falhas), escala automática, consistência ajustável e baixa latência. API: <code>put(key, value)</code> e <code>get(key)</code>.</p>` },
      { t: 'Teorema CAP na prática', html: `<p><b>CP</b>: bloqueia escritas quando réplicas não se falam (consistência acima de tudo — ex.: bancos). <b>AP</b>: continua aceitando leituras/escritas e reconcilia depois (consistência eventual). <b>CA</b> não existe em sistemas distribuídos reais, porque partições de rede acontecem.</p>` },
      { t: 'Particionamento e replicação', html: `<p>Use <b>consistent hashing</b> com nós virtuais para particionar. Para replicar, a chave é copiada para os <b>N primeiros servidores distintos</b> no sentido horário do anel — de preferência em data centers diferentes.</p>` },
      { t: 'Quorum: N, W, R', html: `<p><b>N</b> = número de réplicas; <b>W</b> = confirmações necessárias para uma escrita ter sucesso; <b>R</b> = respostas necessárias numa leitura. Um coordenador repassa as operações.</p><ul><li><b>W + R &gt; N</b> → consistência forte (ao menos uma réplica sobreposta tem o dado mais novo). Típico: N=3, W=R=2.</li><li>R=1, W=N → leitura rápida. W=1, R=N → escrita rápida.</li><li>W + R ≤ N → consistência forte não garantida.</li></ul>` },
      { t: 'Modelos de consistência e vector clocks', html: `<p>Com consistência eventual, escritas concorrentes geram <b>conflitos</b>. Um <b>vector clock</b> é uma lista de pares [servidor, versão] por dado. Se todos os contadores de X são ≤ os de Y, X é ancestral de Y (sem conflito). Se há componentes maiores dos dois lados, são <b>irmãos</b> → conflito que o cliente resolve na leitura. Desvantagens: complexidade no cliente e crescimento do vetor (limita-se o tamanho).</p>` },
      { t: 'Detecção de falhas: gossip', html: `<p>Heartbeat de todos para todos não escala. No <b>gossip protocol</b>, cada nó mantém uma lista de membros com contadores de heartbeat, incrementa o próprio e envia periodicamente para nós aleatórios, que repassam. Se o contador de alguém não avança por um tempo, ele é considerado offline.</p>` },
      { t: 'Falhas temporárias: sloppy quorum e hinted handoff', html: `<p>Em vez de exigir as réplicas “oficiais”, escolhe-se os primeiros W/R servidores <b>saudáveis</b> no anel. Se um nó está fora, outro recebe a escrita temporariamente com uma “dica” (<b>hint</b>) e a devolve quando o dono voltar.</p>` },
      { t: 'Falhas permanentes: anti-entropia com Merkle trees', html: `<p>Para sincronizar réplicas, compara-se <b>Merkle trees</b> (árvores de hashes por faixa de chaves). Se as raízes batem, tudo igual; senão desce-se só pelos ramos diferentes — transferindo apenas o que diverge.</p>` },
      { t: 'Caminhos de escrita e leitura (estilo Cassandra)', html: `<p><b>Escrita</b>: grava no commit log → memtable em memória → quando cheia, despeja em <b>SSTable</b> no disco. <b>Leitura</b>: memtable; se não achar, consulta o <b>Bloom filter</b> para saber quais SSTables podem ter a chave, lê e retorna.</p>` }
    ],
    diagram: {
      height: 530,
      nodes: {
        client: { type: 'client', label: 'Cliente', x: 100, y: 60, w: 140 },
        n0: { type: 'nosql', label: 'n0 (coordenador)', x: 500, y: 60, w: 170 },
        n1: { type: 'nosql', label: 'n1', x: 690, y: 170, w: 140 },
        n2: { type: 'nosql', label: 'n2', x: 690, y: 360, w: 140 },
        n3: { type: 'nosql', label: 'n3', x: 500, y: 470, w: 140 },
        n4: { type: 'nosql', label: 'n4', x: 310, y: 360, w: 140 },
        n5: { type: 'nosql', label: 'n5', x: 310, y: 170, w: 140 },
        wp: { type: 'note', label: 'Escrita local:\nlog → memtable → SSTable', x: 880, y: 60, w: 215 },
        rp: { type: 'note', label: 'Leitura local:\nmemtable → Bloom → SSTable', x: 880, y: 470, w: 215 }
      },
      steps: [
        { title: 'Anel de nós', text: 'Seis nós num anel de consistent hashing. A chave k cai na partição de n0, que atua como coordenador.', nodes: ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'client'], edges: [['client', 'n0', 'put(k, v)']] },
        { title: 'Replicação N=3', text: 'O coordenador replica para os próximos 2 nós distintos no sentido horário (n1, n2). Com W=2, responde ao cliente quando 2 confirmarem.', edges: [['n0', 'n1', 'réplica'], ['n0', 'n2', 'réplica']] },
        { title: 'Gossip', text: 'Nós trocam listas de membros com contadores de heartbeat com vizinhos aleatórios. Quem para de avançar é marcado como offline.', edges: [['n3', 'n4', 'gossip', 'dashed'], ['n4', 'n5', 'gossip', 'dashed'], ['n5', 'n0', '', 'dashed']] },
        { title: 'Hinted handoff', text: 'n2 caiu. Com sloppy quorum, n3 recebe a escrita temporariamente com uma dica e a devolve quando n2 voltar.', relabel: { n2: 'n2 (fora do ar)' }, edges: [['n0', 'n3', 'hint', 'dashed']] },
        { title: 'Anti-entropia (Merkle)', text: 'n2 voltou. Réplicas comparam Merkle trees e transferem só os buckets divergentes.', relabel: { n2: 'n2 (sincronizando)' }, remove: ['n0>n3'], edges: [['n3', 'n2', 'devolve hint'], ['n1', 'n2', 'Merkle sync', 'dashed']] },
        { title: 'Caminhos locais', text: 'Em cada nó: escrita vai para commit log e memtable (depois SSTable); leitura usa memtable, Bloom filter e SSTables.', nodes: ['wp', 'rp'] }
      ]
    },
    tradeoffs: [
      { t: 'Valores de W e R', d: 'W e R menores → menor latência e maior disponibilidade, mas menos consistência. W + R > N dá consistência forte (no modelo de quorum).' },
      { t: 'AP x CP', d: 'Carrinho de compras (Dynamo) prefere aceitar escritas sempre (AP) e reconciliar; saldo bancário prefere CP.' },
      { t: 'Vector clocks x last-write-wins', d: 'Vector clocks detectam conflitos reais, mas empurram complexidade ao cliente; LWW é simples, mas perde escritas concorrentes.' }
    ],
    interviewer: [
      { q: 'Com N=3, quais W e R garantem consistência forte?', a: 'Qualquer combinação com W + R > 3, como W=2/R=2, W=3/R=1 ou W=1/R=3.' },
      { q: 'Como detectar um nó morto sem heartbeat all-to-all?', a: 'Gossip protocol: cada nó propaga a lista de membros com contadores; contador parado por X segundos → offline.' },
      { q: 'O que é read repair?', a: 'Ao ler de várias réplicas e notar versões velhas, o coordenador atualiza essas réplicas com a versão mais nova.' },
      { q: 'Como lidar com a queda de um data center inteiro?', a: 'Replicando entre data centers; o anel posiciona réplicas em DCs distintos.' }
    ],
    summary: [
      'Big data → consistent hashing; leituras altamente disponíveis → replicação multi-DC.',
      'Escritas altamente disponíveis → versionamento + vector clocks.',
      'Consistência ajustável → quorum (N, W, R).',
      'Falhas temporárias → sloppy quorum + hinted handoff; permanentes → Merkle trees.',
      'Detecção de falhas → gossip.'
    ],
    quiz: [
      { q: 'Com N=3, W=1, R=1, o sistema é otimizado para…', o: ['Consistência forte', 'Baixa latência, com consistência fraca', 'Escritas lentas', 'Nada'], a: 1, e: 'W + R = 2 ≤ 3: rápido, mas uma leitura pode não ver a última escrita.' },
      { q: 'Vector clocks D([Sx,2],[Sy,1]) e D([Sx,1],[Sz,1]) são:', o: ['O primeiro é ancestral do segundo', 'O segundo é ancestral do primeiro', 'Conflitantes (irmãos)', 'Iguais'], a: 2, e: 'O primeiro tem Sx maior; o segundo tem Sz que o primeiro não tem → nenhum domina o outro.' },
      { q: 'Para que servem Merkle trees num KV store?', o: ['Criptografar valores', 'Detectar e sincronizar diferenças entre réplicas transferindo pouco dado', 'Ordenar chaves', 'Balancear carga'], a: 1, e: 'Compara-se hashes de cima para baixo e só os buckets diferentes são transferidos.' },
      { q: 'O que é hinted handoff?', o: ['Transferir liderança', 'Outro nó guarda temporariamente a escrita de um nó indisponível e a devolve depois', 'Um tipo de cache', 'Um algoritmo de compressão'], a: 1, e: 'Mantém escritas disponíveis durante falhas temporárias.' },
      { q: 'Por que um sistema “CA” não é viável na prática?', o: ['Porque é caro', 'Porque partições de rede são inevitáveis', 'Porque viola ACID', 'Porque não há algoritmos'], a: 1, e: 'Falhas de rede acontecem; o sistema precisa decidir entre C e A quando ocorrem.' },
      { q: 'Qual estrutura evita ler todas as SSTables para descobrir onde está uma chave?', o: ['Bloom filter', 'Trie', 'Fila', 'Vector clock'], a: 0, e: 'O Bloom filter diz “talvez esteja” ou “certamente não está” com pouca memória.' }
    ],
    sims: ['quorum', 'consistent-hashing']
  });

  /* ===================== 7. IDs ÚNICOS ===================== */
  C.push({
    id: 'id-unico',
    num: 7,
    title: 'Gerador de IDs únicos distribuído',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 7 (Design A Unique ID Generator In Distributed Systems); Twitter Snowflake',
    short: 'Multi-master, UUID, ticket server e Snowflake (64 bits ordenáveis por tempo).',
    objective: 'Gerar IDs únicos, numéricos, de 64 bits, ordenáveis por tempo e em altíssima vazão (10.000+/s) em vários servidores.',
    sections: [
      { t: 'Requisitos', html: `<p>IDs únicos, apenas numéricos, cabendo em 64 bits, <b>ordenados por data</b> (aproximadamente) e geração de mais de 10.000 IDs por segundo. O <code>auto_increment</code> de um único banco não escala nem é tolerante a falhas.</p>` },
      { t: 'Multi-master replication', html: `<p>Cada um de k bancos usa auto_increment com passo k (servidor 1: 1, 3, 5…; servidor 2: 2, 4, 6…). Problemas: difícil escalar para vários DCs, IDs não crescem com o tempo entre servidores e adicionar/remover servidores é complicado.</p>` },
      { t: 'UUID', html: `<p>128 bits gerados localmente, sem coordenação; colisão é praticamente impossível. Mas: 128 bits (não 64), não ordenável por tempo e pode ser não numérico.</p>` },
      { t: 'Ticket server', html: `<p>Um banco centralizado com auto_increment entrega IDs (abordagem do Flickr). Simples e numérico, mas é um <b>SPOF</b>; vários ticket servers trazem problemas de sincronização.</p>` },
      { t: 'Twitter Snowflake', html: `<p>Divide os 64 bits em seções: <b>1 bit</b> de sinal (0) · <b>41 bits</b> de timestamp em ms desde uma época customizada (~69 anos) · <b>5 bits</b> de datacenter (32) · <b>5 bits</b> de máquina (32 por DC) · <b>12 bits</b> de sequência (4.096 IDs por ms por máquina, zerada a cada ms). Datacenter e máquina são definidos na inicialização; timestamp e sequência são gerados em execução.</p>` },
      { t: 'Pontos de atenção', html: `<ul><li><b>Sincronização de relógio</b>: máquinas com relógios diferentes geram IDs fora de ordem → NTP. Se o relógio voltar no tempo, o gerador deve esperar ou falhar.</li><li><b>Ajuste das seções</b>: menos bits de sequência e mais de timestamp para apps de baixa concorrência e longa duração.</li><li><b>Alta disponibilidade</b>: o gerador é crítico — cada servidor tem o seu, sem coordenação.</li></ul>` }
    ],
    diagram: {
      height: 440,
      nodes: {
        web1: { type: 'web', label: 'Web Server 1', x: 120, y: 110, w: 190 },
        web2: { type: 'web', label: 'Web Server 2', x: 120, y: 330, w: 190 },
        db1: { type: 'db', label: 'MySQL A\n(1, 3, 5, …)', x: 440, y: 110 },
        db2: { type: 'db', label: 'MySQL B\n(2, 4, 6, …)', x: 440, y: 330 },
        ticket: { type: 'idgen', label: 'Ticket Server\n(SPOF)', x: 440, y: 220 },
        ntp: { type: 'external', label: 'NTP\n(sincroniza relógio)', x: 440, y: 220, w: 180 },
        layout: { type: 'idgen', label: '0 | 41 ts | 5 dc\n| 5 máquina | 12 seq', x: 790, y: 220, w: 230 }
      },
      steps: [
        { title: 'Multi-master', text: 'Cada banco incrementa de k em k. Funciona, mas IDs não seguem o tempo entre servidores e escalar é difícil.', nodes: ['web1', 'web2', 'db1', 'db2'], edges: [['web1', 'db1'], ['web2', 'db2']] },
        { title: 'UUID', text: 'Cada servidor gera seu próprio UUID de 128 bits. Sem coordenação — mas grande demais e sem ordem temporal.', remove: ['db1', 'db2'], relabel: { web1: 'Web Server 1\n+ UUID local', web2: 'Web Server 2\n+ UUID local' } },
        { title: 'Ticket server', text: 'Um banco central entrega números sequenciais. Simples, mas é um ponto único de falha.', nodes: ['ticket'], relabel: { web1: 'Web Server 1', web2: 'Web Server 2' }, edges: [['web1', 'ticket', 'próximo id?'], ['web2', 'ticket']] },
        { title: 'Snowflake', text: 'Cada servidor gera IDs localmente combinando timestamp, datacenter, máquina e sequência — único, ordenável e sem coordenação.', remove: ['ticket'], nodes: ['layout'], relabel: { web1: 'Web Server 1\n+ gerador Snowflake', web2: 'Web Server 2\n+ gerador Snowflake' }, edges: [['web1', 'layout', 'gera'], ['web2', 'layout', 'gera']] },
        { title: 'Relógios sincronizados', text: 'NTP mantém os relógios alinhados para preservar a ordem aproximada dos IDs.', nodes: ['ntp'], edges: [['ntp', 'web1', '', 'dashed'], ['ntp', 'web2', '', 'dashed']] }
      ]
    },
    tradeoffs: [
      { t: 'UUID x Snowflake', d: 'UUID é trivial e sem configuração, mas ocupa 128 bits e piora índices B-tree (inserções aleatórias). Snowflake é compacto e ordenado, mas exige IDs de máquina únicos e relógio confiável.' },
      { t: 'Bits de timestamp x sequência', d: 'Mais bits de sequência = mais IDs por ms; mais bits de tempo = vida útil maior.' },
      { t: 'Ordem total x aproximada', d: 'Snowflake ordena bem por tempo, mas IDs de máquinas diferentes no mesmo ms não têm ordem causal garantida.' }
    ],
    interviewer: [
      { q: 'Por quanto tempo 41 bits de timestamp em ms duram?', a: '2^41 ms ≈ 69 anos a partir da época escolhida.' },
      { q: 'O que acontece se uma máquina gerar mais de 4.096 IDs no mesmo ms?', a: 'Espera até o próximo milissegundo para continuar a sequência.' },
      { q: 'E se o relógio voltar no tempo?', a: 'O gerador detecta timestamp menor que o último usado e espera/recusa para não gerar duplicatas.' }
    ],
    summary: [
      'Requisitos: único, numérico, 64 bits, ordenável por tempo, alta vazão.',
      'Multi-master, UUID e ticket server têm limitações.',
      'Snowflake: 1 + 41 + 5 + 5 + 12 bits.',
      'Cuidado com relógio (NTP) e ajuste das seções.'
    ],
    quiz: [
      { q: 'Quantos bits de sequência tem o Snowflake e quantos IDs isso permite por ms por máquina?', o: ['10 bits / 1.024', '12 bits / 4.096', '16 bits / 65.536', '8 bits / 256'], a: 1, e: '2^12 = 4.096 IDs por milissegundo por máquina.' },
      { q: 'Por que UUID não atende aos requisitos do capítulo?', o: ['Colide com frequência', 'Tem 128 bits e não é ordenável por tempo', 'Exige servidor central', 'É lento demais'], a: 1, e: 'O requisito pede 64 bits e ordenação por data.' },
      { q: 'Qual o principal problema do ticket server?', o: ['IDs muito grandes', 'Ponto único de falha', 'Não é numérico', 'Precisa de NTP'], a: 1, e: 'É um banco central; se cair, ninguém consegue IDs.' },
      { q: 'O bit mais significativo do Snowflake é…', o: ['Parte do timestamp', 'Reservado (sinal), sempre 0', 'ID da máquina', 'Sequência'], a: 1, e: 'Mantém o número positivo em inteiros com sinal.' },
      { q: 'Qual seção do Snowflake garante a ordenação aproximada por tempo?', o: ['Sequência', 'Datacenter', 'Timestamp nos bits mais altos', 'Máquina'], a: 2, e: 'Como o timestamp ocupa os bits mais significativos, IDs maiores são mais recentes.' }
    ],
    sims: ['snowflake']
  });
})();
