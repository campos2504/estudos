/* Capítulos 0–3: Fundamentos, Escala, Estimativas e Framework */
(function () {
  'use strict';
  var C = window.SD_CHAPTERS = window.SD_CHAPTERS || [];

  /* ===================== 0. FUNDAMENTOS ===================== */
  C.push({
    id: 'fundamentos',
    num: 0,
    title: 'Fundamentos',
    ref: 'Base conceitual — Kleppmann, “Designing Data-Intensive Applications” (caps. 1, 5, 6, 7, 9) e materiais do ByteByteGo',
    short: 'Latência, throughput, SQL vs NoSQL, replicação, sharding, cache, CDN, filas e consistência.',
    objective: 'Construir o vocabulário mínimo para ler (e falar sobre) qualquer arquitetura: o que medimos, quais blocos usamos e quais garantias cada bloco oferece.',
    sections: [
      { t: 'Latência x throughput', html: `<p><b>Latência</b> é quanto tempo uma operação leva (ex.: 120 ms para responder uma requisição). <b>Throughput</b> é quantas operações o sistema completa por unidade de tempo (ex.: 5.000 requisições/s). Os dois se relacionam, mas não são a mesma coisa: uma rodovia larga tem muito throughput mesmo que cada carro demore para chegar.</p>
        <p>Em entrevistas fale em <b>percentis</b>: p50 (mediana), p95 e p99. A média esconde a cauda — e é a cauda que os usuários mais pesados sentem, porque cada página costuma disparar várias chamadas internas.</p>` },
      { t: 'Disponibilidade e “noves”', html: `<p>Disponibilidade é a fração do tempo em que o sistema responde corretamente. Cada “nove” a mais custa caro:</p>
        <div class="table-wrap"><table><tr><th>SLA</th><th>Indisponível por ano</th><th>Por dia</th></tr>
        <tr><td>99%</td><td>~3,65 dias</td><td>~14,4 min</td></tr>
        <tr><td>99,9%</td><td>~8,77 h</td><td>~1,44 min</td></tr>
        <tr><td>99,99%</td><td>~52,6 min</td><td>~8,6 s</td></tr>
        <tr><td>99,999%</td><td>~5,26 min</td><td>~0,86 s</td></tr></table></div>
        <p>Para subir disponibilidade usamos <b>redundância</b> (mais de uma cópia de cada componente), <b>failover</b> automático e eliminamos <b>pontos únicos de falha</b> (SPOF).</p>` },
      { t: 'Escala vertical x horizontal', html: `<p><b>Vertical (scale up)</b>: máquina maior (mais CPU/RAM). Simples, mas tem teto físico, custo crescente e continua sendo um SPOF. <b>Horizontal (scale out)</b>: mais máquinas atrás de um balanceador. Exige que os servidores sejam <b>stateless</b> (sem estado local de sessão), mas escala quase sem limite e tolera falhas.</p>` },
      { t: 'SQL x NoSQL', html: `<ul>
        <li><b>Relacional (SQL)</b> — PostgreSQL, MySQL: esquema definido, JOINs, transações ACID. Ótimo para dados estruturados e relacionamentos.</li>
        <li><b>Key-value</b> — Redis, DynamoDB: acesso por chave, latência baixíssima.</li>
        <li><b>Wide-column</b> — Cassandra, HBase: escrita massiva, particionado por chave, bom para séries temporais e mensagens.</li>
        <li><b>Documento</b> — MongoDB: JSON flexível, esquema evolui fácil.</li>
        <li><b>Grafo</b> — Neo4j: relacionamentos são o dado principal (redes sociais).</li></ul>
        <p>Regra prática: comece com SQL; escolha NoSQL quando precisar de latência muito baixa, dados sem estrutura, volume gigantesco ou só serializar/deserializar (sem JOINs).</p>` },
      { t: 'Replicação', html: `<p>Manter cópias do mesmo dado em várias máquinas, para disponibilidade e para escalar leituras.</p>
        <ul><li><b>Líder-seguidor</b> (primário/réplica): escritas no líder, leituras nas réplicas. Replicação assíncrona gera <i>replication lag</i>.</li>
        <li><b>Multi-líder</b>: escrita em vários data centers; exige resolver conflitos.</li>
        <li><b>Sem líder</b> (estilo Dynamo): cliente escreve em W réplicas e lê de R; com W + R &gt; N há sobreposição.</li></ul>` },
      { t: 'Particionamento (sharding)', html: `<p>Dividir os dados em pedaços (shards), cada um num servidor. A <b>chave de sharding</b> decide onde cada registro mora: por <b>faixa</b> (range — bom para varreduras, risco de hotspot), por <b>hash</b> (distribui bem, perde ordem) ou por <b>diretório</b> (tabela de lookup flexível, mas é mais um componente). Problemas clássicos: <i>resharding</i>, <i>celebrity/hotspot</i> e JOINs entre shards.</p>` },
      { t: 'Cache e CDN', html: `<p><b>Cache</b> guarda resultados caros em memória (Redis/Memcached) perto da aplicação. Pense em: política de expiração (TTL), política de despejo (LRU, LFU, FIFO), consistência com o banco e <i>thundering herd</i>. <b>CDN</b> é um cache geograficamente distribuído para conteúdo estático (imagens, vídeos, JS/CSS) — o usuário baixa do ponto de presença mais próximo.</p>` },
      { t: 'Filas e processamento assíncrono', html: `<p>Uma <b>fila de mensagens</b> (Kafka, RabbitMQ, SQS) desacopla produtores e consumidores: o produtor publica e segue a vida; workers consomem no seu ritmo. Ganha-se absorção de picos, retentativas e escala independente. O preço é complexidade e consistência eventual. Lembre de garantias de entrega: <i>at-most-once</i>, <i>at-least-once</i> (exige idempotência) e <i>exactly-once</i> (caro).</p>` },
      { t: 'Consistência, CAP e PACELC', html: `<p><b>Consistência forte</b>: toda leitura vê a última escrita. <b>Eventual</b>: réplicas convergem “em algum momento”. Intermediários úteis: <i>read-your-writes</i>, leitura monotônica.</p>
        <p><b>CAP</b>: durante uma partição de rede (P), escolha entre consistência (C) e disponibilidade (A). <b>PACELC</b> completa: se não há partição (E), o trade-off é latência (L) x consistência (C).</p>` }
    ],
    diagram: {
      height: 470,
      nodes: {
        client: { type: 'client', label: 'Usuário', x: 90, y: 235 },
        dns: { type: 'dns', label: 'DNS', x: 90, y: 70 },
        cdn: { type: 'cdn', label: 'CDN\n(estáticos)', x: 90, y: 400 },
        lb: { type: 'lb', label: 'Load Balancer', x: 290, y: 235 },
        web: { type: 'web', label: 'Servidores de\naplicação', x: 490, y: 235 },
        cache: { type: 'cache', label: 'Cache', x: 700, y: 85 },
        db: { type: 'db', label: 'DB primário', x: 700, y: 235 },
        replica: { type: 'replica', label: 'Réplica', x: 900, y: 235, w: 150 },
        queue: { type: 'queue', label: 'Fila', x: 490, y: 400 },
        worker: { type: 'worker', label: 'Workers', x: 700, y: 400 }
      },
      steps: [
        { title: 'Cliente, DNS e servidor', text: 'O navegador pergunta ao DNS qual IP corresponde ao domínio e depois fala HTTP com o servidor. Tudo começa aqui.', nodes: ['client', 'dns', 'web'], edges: [['client', 'dns', 'resolve'], ['client', 'web', 'HTTP']] },
        { title: 'Banco de dados', text: 'Os dados precisam sobreviver a reinícios: entra um banco. Separar banco e aplicação permite escalar cada um independentemente.', nodes: ['db'], edges: [['web', 'db', 'SQL']] },
        { title: 'Load balancer', text: 'Para escalar horizontalmente colocamos um balanceador na frente de vários servidores stateless. Se um cair, o tráfego vai para os outros.', nodes: ['lb'], remove: ['client>web'], edges: [['client', 'lb'], ['lb', 'web']] },
        { title: 'Cache', text: 'Leituras repetidas são servidas da memória (microssegundos) em vez do disco do banco (milissegundos).', nodes: ['cache'], edges: [['web', 'cache', 'get/set']] },
        { title: 'Replicação', text: 'Uma réplica recebe cópia das escritas do primário. Serve leituras e assume em caso de falha.', nodes: ['replica'], edges: [['db', 'replica', 'replica']] },
        { title: 'CDN', text: 'Arquivos estáticos ficam em servidores próximos do usuário, aliviando a origem e reduzindo latência.', nodes: ['cdn'], edges: [['client', 'cdn', 'imagens/JS']] },
        { title: 'Fila + workers', text: 'Tarefas lentas (e-mail, thumbnails, relatórios) vão para uma fila e são processadas por workers de forma assíncrona.', nodes: ['queue', 'worker'], edges: [['web', 'queue', 'publica'], ['queue', 'worker', 'consome'], ['worker', 'db', '', 'dashed']] }
      ]
    },
    tradeoffs: [
      { t: 'Consistência x disponibilidade', d: 'Sob partição de rede, recusar requisições (C) ou responder com dado possivelmente velho (A). Bancos de pagamentos preferem C; feeds sociais preferem A.' },
      { t: 'Latência x consistência (PACELC)', d: 'Mesmo sem falhas, esperar confirmação de várias réplicas aumenta latência. Replicação assíncrona é rápida mas pode perder as últimas escritas.' },
      { t: 'SQL x NoSQL', d: 'SQL dá transações e JOINs; NoSQL dá escala horizontal simples e flexibilidade, mas você implementa relacionamentos na aplicação.' },
      { t: 'Síncrono x assíncrono', d: 'Chamadas síncronas são simples de raciocinar; filas aumentam resiliência e absorvem picos, mas trazem consistência eventual e mais peças para operar.' }
    ],
    interviewer: [
      { q: 'Quando você escolheria NoSQL em vez de SQL?', a: 'Quando o acesso é majoritariamente por chave, o volume exige escala horizontal massiva, a latência precisa ser muito baixa ou os dados não têm estrutura fixa — e não preciso de JOINs/transações complexas.' },
      { q: 'O que acontece se o banco primário cair?', a: 'Uma réplica é promovida (failover). Com replicação assíncrona, escritas recentes podem ser perdidas; por isso se usa replicação semi-síncrona ou consenso em dados críticos.' },
      { q: 'Como você mede se o sistema está “rápido”?', a: 'Com percentis de latência (p50/p95/p99) por endpoint, além de throughput e taxa de erro — os chamados “golden signals”.' },
      { q: 'Por que servidores devem ser stateless?', a: 'Para que qualquer instância atenda qualquer requisição: facilita autoscaling, deploy e tolerância a falhas. O estado vai para banco/cache compartilhado.' }
    ],
    summary: [
      'Latência mede tempo; throughput mede vazão. Use percentis.',
      'Redundância elimina SPOFs e sustenta os “noves” de disponibilidade.',
      'Escale horizontalmente com servidores stateless atrás de load balancer.',
      'Replicação escala leitura e dá disponibilidade; sharding escala escrita e armazenamento.',
      'Cache/CDN reduzem latência; filas desacoplam e absorvem picos.',
      'CAP/PACELC: todo sistema distribuído escolhe entre consistência, disponibilidade e latência.'
    ],
    quiz: [
      { q: 'Um SLA de 99,9% permite aproximadamente quanto tempo de indisponibilidade por ano?', o: ['~52 minutos', '~8,8 horas', '~3,6 dias', '~5 minutos'], a: 1, e: '0,1% de 365 dias ≈ 8,76 horas. 52 min é 99,99% e 5 min é 99,999%.' },
      { q: 'Qual técnica escala principalmente a capacidade de ESCRITA e armazenamento de um banco?', o: ['Adicionar réplicas de leitura', 'Sharding', 'Aumentar o TTL do cache', 'Usar CDN'], a: 1, e: 'Réplicas multiplicam leitura, mas toda escrita continua indo ao primário. Sharding divide os dados (e as escritas) entre servidores.' },
      { q: 'Segundo o teorema CAP, durante uma partição de rede um sistema precisa escolher entre:', o: ['Latência e throughput', 'Consistência e disponibilidade', 'SQL e NoSQL', 'Cache e banco'], a: 1, e: 'Partições são inevitáveis em redes reais; quando acontecem, ou você recusa operações (consistência) ou responde possivelmente desatualizado (disponibilidade).' },
      { q: 'Por que usamos p99 em vez de apenas média de latência?', o: ['Porque é mais fácil de calcular', 'Porque a média esconde a cauda lenta que afeta muitos usuários', 'Porque o p99 é sempre menor', 'Porque SLAs proíbem médias'], a: 1, e: 'Poucas requisições muito lentas quase não movem a média, mas uma página que faz 50 chamadas quase certamente encontra uma lenta.' },
      { q: 'Qual é a principal vantagem de uma fila de mensagens entre web servers e workers?', o: ['Garante consistência forte', 'Elimina a necessidade de banco', 'Desacopla produtores e consumidores e absorve picos', 'Reduz o tamanho das mensagens'], a: 2, e: 'A fila funciona como buffer: produtores não esperam o processamento e workers escalam de forma independente.' },
      { q: 'Entrega “at-least-once” exige que o consumidor seja…', o: ['Stateless', 'Idempotente', 'Síncrono', 'Single-thread'], a: 1, e: 'A mesma mensagem pode chegar duas vezes; processar de novo não pode gerar efeitos duplicados (ex.: cobrar duas vezes).' }
    ],
    sims: ['cache', 'load-balancer', 'quorum', 'sharding']
  });

  /* ===================== 1. ESCALANDO ===================== */
  C.push({
    id: 'escalando',
    num: 1,
    title: 'Escalando de zero a milhões de usuários',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 1 (Scale From Zero To Millions Of Users)',
    short: 'A evolução clássica: servidor único → LB → réplicas → cache → CDN → stateless → multi-DC → filas → sharding.',
    objective: 'Entender, passo a passo, por que cada componente aparece numa arquitetura web típica e qual problema ele resolve.',
    sections: [
      { t: 'Começando com um servidor', html: `<p>Tudo roda numa máquina só: aplicação, banco e arquivos. O DNS traduz o domínio para o IP desse servidor. Funciona para um protótipo, mas é um <b>ponto único de falha</b> e não aguenta crescimento.</p>` },
      { t: 'Separando a camada de dados', html: `<p>Mover o banco para outro servidor permite escalar web e dados independentemente. Escolha SQL por padrão; NoSQL se você precisa de latência muito baixa, dados não estruturados ou volume massivo.</p>` },
      { t: 'Load balancer e escala horizontal', html: `<p>Escala vertical tem limite e não oferece failover. Com um <b>load balancer</b> na frente de vários web servers (acessados por IP privado), se um cair o tráfego vai para os outros; se o tráfego crescer, basta adicionar máquinas.</p>` },
      { t: 'Replicação do banco', html: `<p>Modelo primário/réplica: o primário recebe <b>escritas</b>; réplicas recebem cópias e servem <b>leituras</b> (a maioria das apps lê muito mais do que escreve). Se uma réplica cai, outra assume as leituras; se o primário cai, uma réplica é promovida — possivelmente precisando recuperar dados faltantes.</p>` },
      { t: 'Cache', html: `<p>Uma camada de cache em memória guarda respostas frequentes. Considere: usar cache para dados lidos com frequência e raramente alterados; <b>expiração</b> (nem curta demais, nem longa demais); <b>consistência</b> entre cache e banco; evitar SPOF com múltiplos nós; e a <b>política de despejo</b> (LRU é a mais comum).</p>` },
      { t: 'CDN', html: `<p>Conteúdo estático é servido por uma rede de servidores distribuídos geograficamente. Cuidados: custo (não coloque o que é pouco acessado), TTL, fallback para a origem se a CDN falhar e invalidação (via API ou versionamento de URL, ex. <code>app.js?v=42</code>).</p>` },
      { t: 'Camada web stateless', html: `<p>Se a sessão do usuário fica na memória de um servidor, todas as requisições dele precisam ir para aquele servidor (<i>sticky sessions</i>) — o que dificulta escalar e tolerar falhas. A solução é mover o estado para um armazenamento compartilhado (Redis, NoSQL) e deixar os web servers <b>stateless</b>, prontos para autoscaling.</p>` },
      { t: 'Múltiplos data centers', html: `<p>Com <b>geoDNS</b>, usuários são roteados para o data center mais próximo. Se um DC cai, o tráfego vai para o outro. Desafios: redirecionamento de tráfego, sincronização de dados entre regiões e testar/implantar em todos os locais.</p>` },
      { t: 'Fila de mensagens, logs e automação', html: `<p>Uma fila durável desacopla componentes: produtores publicam tarefas (ex.: processar foto) e workers consomem. Com o sistema crescendo, <b>logs centralizados, métricas</b> (host, agregadas e de negócio) e <b>automação</b> (CI/CD) deixam de ser opcionais.</p>` },
      { t: 'Escalando o banco: sharding', html: `<p>Quando nem a maior máquina aguenta, dividimos os dados por uma <b>chave de shard</b> (ex.: <code>user_id % 4</code>). Problemas: <b>resharding</b> quando um shard enche (consistent hashing ajuda), <b>celebrity problem</b> (hotspot em um shard) e <b>JOINs</b> entre shards (costuma-se desnormalizar).</p>` }
    ],
    diagram: {
      height: 560,
      nodes: {
        dns: { type: 'dns', label: 'DNS', x: 90, y: 75 },
        client: { type: 'client', label: 'Usuários\n(web + mobile)', x: 90, y: 260 },
        cdn: { type: 'cdn', label: 'CDN', x: 90, y: 470 },
        session: { type: 'nosql', label: 'Sessões\n(NoSQL/Redis)', x: 290, y: 75 },
        lb: { type: 'lb', label: 'Load Balancer', x: 290, y: 260 },
        dc2: { type: 'service', label: 'Data Center 2\n(cópia da pilha)', x: 290, y: 470 },
        web1: { type: 'web', label: 'Servidor único\n(web + DB)', x: 490, y: 180 },
        web2: { type: 'web', label: 'Web Server 2', x: 490, y: 340 },
        cache: { type: 'cache', label: 'Cache', x: 700, y: 75 },
        db: { type: 'db', label: 'DB Primário', x: 700, y: 260 },
        replica: { type: 'replica', label: 'DB Réplicas', x: 700, y: 440 },
        queue: { type: 'queue', label: 'Fila', x: 900, y: 180, w: 150 },
        worker: { type: 'worker', label: 'Workers', x: 900, y: 340, w: 150 },
        monitor: { type: 'monitor', label: 'Logs, métricas\ne automação', x: 900, y: 490, w: 150 }
      },
      steps: [
        { title: '1. Servidor único', text: 'Aplicação e banco na mesma máquina. O DNS devolve o IP e o cliente fala HTTP direto com ela. Simples — e um ponto único de falha.', nodes: ['client', 'dns', 'web1'], edges: [['client', 'dns', 'qual IP?'], ['client', 'web1', 'HTTP']] },
        { title: '2. Banco separado', text: 'O banco vai para outra máquina. Agora web e dados escalam de forma independente.', nodes: ['db'], relabel: { web1: 'Web Server' }, edges: [['web1', 'db', 'SQL']] },
        { title: '3. Load balancer', text: 'Um LB com IP público distribui o tráfego entre servidores em rede privada. Um servidor caiu? O LB tira ele da rotação.', nodes: ['lb', 'web2'], remove: ['client>web1'], relabel: { web1: 'Web Server 1' }, edges: [['client', 'lb', 'HTTPS'], ['lb', 'web1'], ['lb', 'web2'], ['web2', 'db']] },
        { title: '4. Replicação primário/réplica', text: 'Escritas vão ao primário; leituras (a maioria) às réplicas. Mais desempenho, confiabilidade e disponibilidade.', nodes: ['replica'], relabel: { db: 'DB Primário\n(escritas)' }, edges: [['db', 'replica', 'replicação'], ['web2', 'replica', 'leituras', 'dashed']] },
        { title: '5. Cache', text: 'Dados quentes ficam em memória. A estratégia típica é cache-aside: tenta o cache, se faltar lê do banco e popula.', nodes: ['cache'], edges: [['web1', 'cache'], ['web2', 'cache']] },
        { title: '6. CDN', text: 'Imagens, vídeos, CSS e JS saem de servidores próximos do usuário. A origem só é consultada quando o conteúdo não está na CDN.', nodes: ['cdn'], edges: [['client', 'cdn', 'estáticos']] },
        { title: '7. Camada web stateless', text: 'Sessões saem da memória dos servidores e vão para um store compartilhado. Qualquer servidor atende qualquer usuário → autoscaling.', nodes: ['session'], edges: [['web1', 'session', 'sessão'], ['web2', 'session']] },
        { title: '8. Múltiplos data centers', text: 'geoDNS envia cada usuário ao DC mais próximo; em caso de falha, 100% do tráfego vai para o DC saudável. Dados precisam ser replicados entre regiões.', nodes: ['dc2'], edges: [['client', 'dc2', 'geoDNS', 'dashed']] },
        { title: '9. Fila de mensagens', text: 'Trabalho pesado vira mensagem na fila; workers processam de forma assíncrona e escalam conforme o tamanho da fila.', nodes: ['queue', 'worker'], edges: [['web1', 'queue', 'tarefas'], ['queue', 'worker'], ['worker', 'db', '', 'dashed']] },
        { title: '10. Logs, métricas e automação', text: 'Em escala, observabilidade e CI/CD são essenciais para detectar problemas e implantar com segurança.', nodes: ['monitor'], edges: [['worker', 'monitor', 'métricas', 'dashed']] },
        { title: '11. Sharding', text: 'O banco é particionado por uma chave (ex.: user_id). Cada shard tem seu primário e réplicas. Cuidado com hotspots e resharding.', relabel: { db: 'DB Primário\n(shards user_id)', replica: 'Réplicas\n(por shard)' } }
      ]
    },
    tradeoffs: [
      { t: 'Escala vertical x horizontal', d: 'Vertical é simples, mas tem teto e é SPOF. Horizontal exige stateless e balanceamento, mas cresce quase sem limite.' },
      { t: 'Sticky session x sessão compartilhada', d: 'Sticky é fácil, mas desbalanceia e perde sessões quando o servidor cai. Store compartilhado acrescenta uma dependência, mas libera o autoscaling.' },
      { t: 'Replicação assíncrona', d: 'Rápida, mas réplicas podem estar atrasadas (lag). Leituras logo após escrita podem não ver o dado — use read-your-writes no primário quando necessário.' },
      { t: 'Sharding', d: 'Escala escrita e armazenamento, mas complica JOINs, transações e rebalanceamento. Adie até ser necessário.' }
    ],
    interviewer: [
      { q: 'Como você lida com um usuário celebridade que sobrecarrega um shard?', a: 'Dedicar shard(s) para celebridades, aplicar cache agressivo para seus dados e/ou sub-particionar a chave (ex.: user_id + bucket).' },
      { q: 'Como você invalidaria um arquivo na CDN?', a: 'Via API de invalidação do provedor ou, preferencialmente, versionando o nome/URL do objeto (fingerprint no nome do arquivo).' },
      { q: 'O que muda ao ir para múltiplos data centers?', a: 'Roteamento geográfico (geoDNS), replicação de dados entre regiões (assíncrona em geral), estratégia de failover e deploy consistente em todos os DCs.' },
      { q: 'Quando o cache vira um problema?', a: 'Quando um nó único é SPOF, quando o TTL causa dados velhos, quando muitas chaves expiram ao mesmo tempo (avalanche) ou quando uma chave quente expira e todos vão ao banco (thundering herd).' }
    ],
    summary: [
      'Mantenha a camada web stateless.',
      'Construa redundância em todos os níveis.',
      'Use cache o máximo que fizer sentido.',
      'Suporte múltiplos data centers.',
      'Sirva estáticos por CDN.',
      'Escale a camada de dados com sharding.',
      'Separe camadas em serviços e use filas.',
      'Monitore o sistema e automatize.'
    ],
    quiz: [
      { q: 'Qual o principal motivo para tornar os web servers stateless?', o: ['Reduzir o uso de CPU', 'Permitir que qualquer servidor atenda qualquer requisição, facilitando escalar e tolerar falhas', 'Eliminar a necessidade de banco', 'Diminuir o tamanho das respostas'], a: 1, e: 'Sem estado local, o LB pode mandar o usuário para qualquer instância, e instâncias podem ser criadas/destruídas livremente.' },
      { q: 'Num modelo primário/réplica, o que acontece normalmente se o primário falhar?', o: ['O sistema fica só-leitura para sempre', 'Uma réplica é promovida a primário', 'O cache assume as escritas', 'A CDN redireciona para outro DC'], a: 1, e: 'Uma réplica é promovida. Em replicação assíncrona pode ser preciso recuperar dados faltantes.' },
      { q: 'Qual destes conteúdos é o melhor candidato para CDN?', o: ['Saldo da conta do usuário', 'Imagens de perfil e arquivos JS/CSS', 'Token de sessão', 'Resultado de pagamento'], a: 1, e: 'Conteúdo estático e amplamente acessado. Dados personalizados e sensíveis não vão para a CDN.' },
      { q: 'Como o tráfego é direcionado ao data center mais próximo?', o: ['Round robin no LB', 'geoDNS', 'Sticky sessions', 'Sharding'], a: 1, e: 'O geoDNS resolve o domínio para IPs diferentes conforme a localização do usuário.' },
      { q: 'O “celebrity problem” em sharding refere-se a:', o: ['Muitos shards vazios', 'Um shard sobrecarregado por acessos concentrados em poucas chaves', 'Falta de réplicas', 'Latência de CDN'], a: 1, e: 'Uma chave muito acessada (ex.: perfil de celebridade) concentra carga em um shard — um hotspot.' }
    ],
    sims: ['load-balancer', 'cache', 'sharding']
  });

  /* ===================== 2. ESTIMATIVAS ===================== */
  C.push({
    id: 'estimativas',
    num: 2,
    title: 'Estimativas back-of-the-envelope',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 2 (Back-of-the-envelope Estimation); números de latência popularizados por Jeff Dean',
    short: 'Potências de 2, números de latência, disponibilidade e como estimar QPS, storage e banda.',
    objective: 'Fazer contas rápidas e defensáveis de QPS, armazenamento, banda e número de servidores — o objetivo é a ordem de grandeza, não a precisão.',
    sections: [
      { t: 'Para que servem', html: `<p>Estimativas validam se um design “cabe” na realidade: precisa de 1 ou 1.000 servidores? 1 TB ou 1 PB? O entrevistador quer ver <b>o processo</b>: premissas explícitas, arredondamento e unidades corretas.</p>` },
      { t: 'Potências de 2', html: `<div class="table-wrap"><table><tr><th>Potência</th><th>Valor aprox.</th><th>Nome</th></tr>
        <tr><td>2<sup>10</sup></td><td>1 mil</td><td>1 KB</td></tr>
        <tr><td>2<sup>20</sup></td><td>1 milhão</td><td>1 MB</td></tr>
        <tr><td>2<sup>30</sup></td><td>1 bilhão</td><td>1 GB</td></tr>
        <tr><td>2<sup>40</sup></td><td>1 trilhão</td><td>1 TB</td></tr>
        <tr><td>2<sup>50</sup></td><td>1 quatrilhão</td><td>1 PB</td></tr></table></div>
        <p>1 caractere ASCII = 1 byte. Um <code>long</code> = 8 bytes. Um UUID = 16 bytes.</p>` },
      { t: 'Números de latência', html: `<ul><li>Memória é rápida; disco é lento. Evite seeks de disco.</li>
        <li>Algoritmos simples de compressão são rápidos — comprima antes de enviar pela rede.</li>
        <li>Ida e volta entre continentes custa ~150 ms: dados precisam estar perto do usuário.</li></ul>
        <p>Veja a tabela completa na página <a href="#/estimativas">Estimativas</a>.</p>` },
      { t: 'Receita de QPS', html: `<ol><li><b>QPS médio</b> = (usuários ativos × ações por usuário por dia) ÷ 86.400 s (arredonde para 10<sup>5</sup>).</li>
        <li><b>Pico</b> ≈ 2× a 3× o médio (diga a premissa).</li>
        <li><b>Leitura x escrita</b>: aplique a razão (ex.: 100:1).</li>
        <li><b>Servidores</b> ≈ pico ÷ capacidade por servidor (ex.: 1.000–10.000 QPS).</li></ol>` },
      { t: 'Receita de armazenamento e banda', html: `<p><b>Storage/dia</b> = escritas/dia × tamanho médio. <b>Total</b> = storage/dia × 365 × anos × fator de replicação (ex.: 3). <b>Banda</b> = bytes/dia ÷ 86.400.</p>
        <div class="callout"><b>Exemplo (estilo Twitter):</b> 300 mi MAU, 50% ativos/dia → 150 mi DAU; 2 tweets/dia → 300 mi tweets/dia → ~3.500 QPS (pico ~7.000). 10% com mídia de 1 MB → 30 TB/dia → ~55 PB em 5 anos.</div>` },
      { t: 'Dicas', html: `<ul><li>Arredonde sem medo: 99.987 / 9,1 ≈ 100.000 / 10.</li><li>Escreva as premissas e as unidades.</li><li>Saiba o que estimar: QPS, pico, storage, cache, número de servidores.</li><li>1 dia ≈ 10<sup>5</sup> s; 1 mês ≈ 2,5 × 10<sup>6</sup> s; 1 ano ≈ 3 × 10<sup>7</sup> s.</li></ul>` }
    ],
    diagram: {
      height: 380,
      nodes: {
        a: { type: 'note', label: 'Premissas\n(DAU, ações/dia)', x: 110, y: 90, w: 170 },
        b: { type: 'service', label: 'QPS médio\n= total/86.400', x: 370, y: 90, w: 170 },
        c: { type: 'service', label: 'Pico\n≈ 2–3× médio', x: 620, y: 90, w: 170 },
        d: { type: 'web', label: 'Servidores\n= pico/QPS máq.', x: 880, y: 90, w: 170 },
        e: { type: 'storage', label: 'Storage/dia\n= escritas × tam.', x: 370, y: 275, w: 170 },
        f: { type: 'db', label: 'Total = dia × 365\n× anos × réplicas', x: 660, y: 220, w: 190 },
        g: { type: 'cdn', label: 'Banda\n= bytes/dia ÷ 86.400', x: 660, y: 330, w: 190 }
      },
      steps: [
        { title: 'Premissas', text: 'Toda estimativa começa declarando números de entrada: usuários ativos, ações por usuário, tamanho médio dos objetos, retenção.', nodes: ['a'] },
        { title: 'QPS médio', text: 'Divida as ações diárias por ~100 mil segundos. 1 milhão de ações/dia ≈ 12 QPS.', nodes: ['b'], edges: [['a', 'b']] },
        { title: 'Pico', text: 'O tráfego não é uniforme: multiplique por um fator de pico (2× é o padrão do livro).', nodes: ['c'], edges: [['b', 'c']] },
        { title: 'Servidores', text: 'Com uma capacidade estimada por máquina, chega-se ao tamanho da frota (e margem para falhas).', nodes: ['d'], edges: [['c', 'd']] },
        { title: 'Armazenamento', text: 'Escritas por dia × tamanho → storage diário; multiplique por retenção e replicação.', nodes: ['e', 'f'], edges: [['a', 'e'], ['e', 'f']] },
        { title: 'Banda', text: 'Bytes por dia divididos por segundos do dia dão a banda média de entrada/saída.', nodes: ['g'], edges: [['e', 'g']] }
      ]
    },
    tradeoffs: [
      { t: 'Precisão x velocidade', d: 'Na entrevista, velocidade e clareza valem mais que casas decimais. Arredonde e siga em frente.' },
      { t: 'Fator de pico', d: 'Subestimar o pico derruba o sistema; superestimar desperdiça dinheiro. Use 2–3× e mencione autoscaling.' },
      { t: 'Replicação no storage', d: 'Lembre que 3 réplicas triplicam o armazenamento bruto — ou use erasure coding (~1,5×) para dados frios.' }
    ],
    interviewer: [
      { q: 'Quantos QPS são 10 milhões de requisições por dia?', a: '10^7 / 10^5 ≈ 100 QPS médios (mais precisamente ~116). Pico ~200–300.' },
      { q: 'Quanto armazenamento para 1 bilhão de registros de 1 KB?', a: '10^9 × 10^3 B = 10^12 B = 1 TB (×3 com replicação).' },
      { q: 'Quanto de memória para cachear 20% das leituras diárias?', a: 'Leituras/dia × tamanho × 0,2. Ex.: 1 bi leituras de 500 B → 500 GB × 0,2 = 100 GB — cabe em poucos nós de cache.' }
    ],
    summary: [
      'O processo importa mais que o resultado exato.',
      '1 dia ≈ 86.400 s ≈ 10^5 s.',
      'Pico ≈ 2–3× a média.',
      'Storage total = dia × retenção × replicação.',
      'Memória ≫ SSD ≫ disco ≫ rede intercontinental em velocidade.'
    ],
    quiz: [
      { q: '2^30 bytes é aproximadamente:', o: ['1 MB', '1 GB', '1 TB', '1 PB'], a: 1, e: '2^10 ≈ mil (KB), 2^20 ≈ milhão (MB), 2^30 ≈ bilhão (GB).' },
      { q: '100 milhões de DAU fazendo 10 leituras/dia geram aproximadamente quantos QPS médios?', o: ['~1.000', '~12.000', '~120.000', '~1,2 milhão'], a: 1, e: '10^9 leituras/dia ÷ ~86.400 ≈ 11.600 QPS.' },
      { q: 'Qual operação é a mais lenta?', o: ['Leitura de 1 MB sequencial da memória', 'Referência ao cache L1', 'Round trip Califórnia → Holanda → Califórnia', 'Leitura aleatória de SSD'], a: 2, e: 'Um round trip intercontinental leva ~150 ms; uma leitura de SSD, ~150 µs; da memória, microssegundos.' },
      { q: '5 milhões de imagens novas por dia, 200 KB cada, por 10 anos (sem replicação):', o: ['~3,6 TB', '~36 TB', '~3,6 PB', '~360 PB'], a: 2, e: '5×10^6 × 2×10^5 B = 10^12 B = 1 TB/dia × 3.650 dias ≈ 3,65 PB.' },
      { q: 'O fator de pico usado com mais frequência nas estimativas do livro é:', o: ['1,1×', '2×', '10×', '100×'], a: 1, e: 'É uma premissa simples e comum: pico ≈ 2× o QPS médio. Diga em voz alta a premissa que adotar.' }
    ],
    sims: []
  });

  /* ===================== 3. FRAMEWORK ===================== */
  C.push({
    id: 'framework',
    num: 3,
    title: 'Framework de 4 passos da entrevista',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 3 (A Framework For System Design Interviews)',
    short: 'Escopo → design de alto nível → deep dive → wrap-up. O que fazer (e evitar) em cada fase.',
    objective: 'Ter um roteiro repetível para conduzir uma entrevista de 45–60 minutos de forma colaborativa, mostrando raciocínio e trade-offs.',
    sections: [
      { t: 'O que o entrevistador avalia', html: `<p>Não existe “resposta certa”. Avalia-se como você <b>colabora</b>, lida com ambiguidade, faz perguntas, justifica escolhas e reconhece trade-offs. Sinais ruins: <i>over-engineering</i>, teimosia, sair desenhando sem entender o problema.</p>` },
      { t: 'Passo 1 — Entender o problema e definir escopo (3–10 min)', html: `<p>Não pule para a solução. Pergunte:</p><ul><li>Quais funcionalidades específicas vamos construir?</li><li>Quantos usuários? Qual o crescimento esperado em 3 meses, 6 meses, 1 ano?</li><li>Qual a stack atual? Que serviços existentes posso reaproveitar?</li><li>Requisitos não funcionais: latência, disponibilidade, consistência, segurança.</li></ul><p>Anote as premissas e confirme com o entrevistador.</p>` },
      { t: 'Passo 2 — Propor o design de alto nível e obter acordo (10–15 min)', html: `<p>Desenhe um blueprint com as caixas principais (clientes, APIs, servidores, armazenamento, cache, CDN, filas). Defina <b>endpoints da API</b> e, se fizer sentido, o <b>esquema de dados</b>. Faça estimativas rápidas para validar a escala. Percorra alguns casos de uso concretos e peça feedback: trate o entrevistador como colega de time.</p>` },
      { t: 'Passo 3 — Deep dive (10–25 min)', html: `<p>Com o desenho aprovado, aprofunde nos componentes mais críticos — geralmente o entrevistador indica quais. Exemplos: no encurtador, a função hash; no chat, latência e presença; no feed, fanout. Gerencie o tempo: não gaste 10 minutos num detalhe irrelevante (ex.: o algoritmo EdgeRank).</p>` },
      { t: 'Passo 4 — Wrap-up (3–5 min)', html: `<p>Identifique gargalos e melhorias, recapitule o design, discuta casos de erro (falha de servidor, perda de rede), operação (métricas, logs, deploy) e como escalar 10× a partir daqui.</p>` },
      { t: 'Faça e não faça', html: `<div class="grid c2"><div class="callout ok"><b>Faça</b><ul><li>Peça esclarecimentos; não assuma.</li><li>Comunique o que está pensando.</li><li>Sugira múltiplas abordagens.</li><li>Desenhe primeiro o alto nível; depois detalhe.</li></ul></div><div class="callout bad"><b>Não faça</b><ul><li>Chegar despreparado para perguntas típicas.</li><li>Começar a desenhar sem entender o requisito.</li><li>Mergulhar num componente cedo demais.</li><li>Ficar em silêncio quando travar — peça uma dica.</li></ul></div></div>` }
    ],
    diagram: {
      height: 300,
      nodes: {
        p1: { type: 'note', label: 'Passo 1 · Escopo\n(3–10 min)', x: 110, y: 140, w: 180 },
        p2: { type: 'note', label: 'Passo 2 · Alto nível\n(10–15 min)', x: 370, y: 140, w: 180 },
        p3: { type: 'note', label: 'Passo 3 · Deep dive\n(10–25 min)', x: 630, y: 140, w: 180 },
        p4: { type: 'note', label: 'Passo 4 · Wrap-up\n(3–5 min)', x: 885, y: 140, w: 180 }
      },
      steps: [
        { title: 'Escopo', text: 'Requisitos funcionais, não funcionais, escala e restrições. Termine com uma lista curta de premissas acordadas.', nodes: ['p1'] },
        { title: 'Alto nível', text: 'Caixas e setas, API e modelo de dados. Use estimativas para validar. Peça feedback.', nodes: ['p2'], edges: [['p1', 'p2', 'acordo']] },
        { title: 'Deep dive', text: 'Aprofunde 2–3 componentes críticos, discutindo alternativas e trade-offs.', nodes: ['p3'], edges: [['p2', 'p3', 'prioridades'], ['p3', 'p2', 'ajustes', 'dashed']] },
        { title: 'Wrap-up', text: 'Gargalos, falhas, monitoramento e próximos passos para 10× de escala.', nodes: ['p4'], edges: [['p3', 'p4']] }
      ]
    },
    tradeoffs: [
      { t: 'Amplitude x profundidade', d: 'Cobrir todos os componentes superficialmente ou poucos com profundidade? Garanta primeiro um design completo de alto nível, depois aprofunde.' },
      { t: 'Perguntar x assumir', d: 'Perguntas demais travam o ritmo; de menos geram design errado. Quando o entrevistador devolver a pergunta, assuma algo razoável e declare.' }
    ],
    interviewer: [
      { q: 'O que você faz se o entrevistador não responder suas perguntas?', a: 'Declaro premissas razoáveis em voz alta (ex.: “vou assumir 10 milhões de DAU”), anoto e sigo — ajustando se ele discordar.' },
      { q: 'Em que momento desenhar o esquema do banco?', a: 'No passo 2, se for relevante para o problema (ex.: encurtador). Em problemas maiores, só as entidades principais.' },
      { q: 'Como encerrar bem a entrevista?', a: 'Recapitulando o design, apontando gargalos, cenários de falha, métricas e próximos passos de escala.' }
    ],
    summary: [
      'Passo 1: perguntas e premissas — nunca pule.',
      'Passo 2: blueprint de alto nível + API + estimativas, com acordo do entrevistador.',
      'Passo 3: deep dive nos pontos críticos, discutindo trade-offs.',
      'Passo 4: gargalos, falhas, operação e escala futura.',
      'Comunique sempre; trate o entrevistador como colega.'
    ],
    quiz: [
      { q: 'Qual é a primeira coisa a fazer numa entrevista de system design?', o: ['Desenhar o banco de dados', 'Fazer perguntas para entender requisitos e escopo', 'Escolher a linguagem de programação', 'Estimar o custo em dólares'], a: 1, e: 'Responder rápido sem entender o problema é um dos maiores sinais negativos.' },
      { q: 'Em uma entrevista de 45 minutos, quanto tempo é razoável para o deep dive?', o: ['1–2 min', '10–25 min', '40 min', 'Nenhum'], a: 1, e: 'O livro sugere aproximadamente 10–25 minutos para o passo 3.' },
      { q: 'O que NÃO é recomendado?', o: ['Sugerir múltiplas abordagens', 'Pedir dica quando travar', 'Mergulhar em detalhes de um componente antes de ter o design de alto nível', 'Comunicar seu raciocínio'], a: 2, e: 'Primeiro o desenho geral com acordo; depois o detalhe.' },
      { q: 'No wrap-up, um bom tópico é:', o: ['Recomeçar o design do zero', 'Gargalos, tratamento de falhas e como escalar 10×', 'Discutir salário', 'Escrever código de produção'], a: 1, e: 'Mostrar visão crítica do próprio design é muito valorizado.' },
      { q: 'Por que fazer estimativas no passo 2?', o: ['Para impressionar com matemática', 'Para validar se o blueprint atende à escala', 'Porque é obrigatório', 'Para definir o salário'], a: 1, e: 'Estimativas mostram se o design se sustenta (ex.: precisa de sharding? cache cabe em memória?).' }
    ],
    sims: []
  });
})();
