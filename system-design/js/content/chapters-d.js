/* Capítulos 12–15: Chat, Autocomplete, YouTube, Google Drive */
(function () {
  'use strict';
  var C = window.SD_CHAPTERS = window.SD_CHAPTERS || [];

  /* ===================== 12. CHAT ===================== */
  C.push({
    id: 'chat',
    num: 12,
    title: 'Sistema de Chat',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 12 (Design A Chat System)',
    short: 'Polling x long polling x WebSocket, serviços stateful x stateless, KV store, IDs de mensagem, sync e presença.',
    objective: 'Projetar um chat estilo WhatsApp/Messenger: 1:1 e grupos pequenos, indicador online, múltiplos dispositivos e push — para 50 milhões de DAU.',
    sections: [
      { t: 'Requisitos', html: `<p>Chat 1:1 com baixa latência, grupos de até 100 pessoas, presença online, vários dispositivos por conta, push notifications, mensagens de até 100.000 caracteres, histórico guardado para sempre, 50 mi DAU.</p>` },
      { t: 'Como o servidor envia mensagens ao cliente', html: `<ul><li><b>Polling</b>: cliente pergunta periodicamente — desperdiça recursos (quase sempre “nada novo”).</li><li><b>Long polling</b>: a conexão fica aberta até chegar algo ou expirar. Problemas: o remetente e o destinatário podem estar em servidores diferentes; o servidor não sabe se o cliente desconectou; ainda ineficiente para usuários pouco ativos.</li><li><b>WebSocket</b>: conexão bidirecional e persistente, iniciada por HTTP e “promovida”. Funciona através de firewalls (portas 80/443). É a escolha para envio e recebimento.</li></ul>` },
      { t: 'Serviços stateless, stateful e de terceiros', html: `<p><b>Stateless</b> (atrás de LB): login, cadastro, perfil, <b>service discovery</b> (ex.: Zookeeper) que indica o melhor chat server para o cliente por localização e capacidade. <b>Stateful</b>: os <b>chat servers</b>, pois cada cliente mantém uma conexão persistente com um deles. <b>Terceiros</b>: push notification.</p>` },
      { t: 'Armazenamento', html: `<p>Dados genéricos (perfil, amigos) em SQL replicado. Histórico de mensagens: volume enorme (bilhões/dia), acesso quase sempre às mensagens recentes, buscas e saltos ocasionais, leitura:escrita ~1:1 → <b>key-value store</b> (HBase no Facebook Messenger, Cassandra no Discord): escala horizontal, baixa latência, lida bem com a cauda longa.</p>` },
      { t: 'Modelo de dados e IDs de mensagem', html: `<p>1:1: chave primária <code>message_id</code>. Grupo: chave composta <code>(channel_id, message_id)</code>, particionada por channel_id. O <code>message_id</code> precisa ser <b>único e ordenável</b> — timestamp não basta (colisões). Opções: Snowflake global ou um gerador de sequência <b>local por canal</b> (mais fácil, unicidade só dentro do canal).</p>` },
      { t: 'Fluxo de mensagens 1:1', html: `<ol><li>A envia ao chat server 1.</li><li>Chat server 1 obtém um ID.</li><li>Envia à fila de sincronização.</li><li>A mensagem é guardada no KV store.</li><li>Se B estiver online → chat server 2 entrega via WebSocket; se offline → push notification.</li></ol><p><b>Múltiplos dispositivos</b>: cada dispositivo guarda <code>cur_max_message_id</code> e busca mensagens com ID maior.</p>` },
      { t: 'Grupos', html: `<p>Para grupos pequenos, a mensagem é copiada para a “caixa de entrada” (fila de sync) de cada membro — simples, mas caro para grupos grandes (por isso o limite). O destinatário recebe de várias origens numa única caixa.</p>` },
      { t: 'Presença online', html: `<p>Presence servers via WebSocket. Login → status online + <code>last_active_at</code>. Desconexões curtas (túnel, metrô) não devem piscar o status: usa-se <b>heartbeat</b> (ex.: a cada 5 s); sem heartbeat por 30 s → offline. Propagação para amigos via modelo publish-subscribe (um canal por par); em grupos grandes, buscar status só ao entrar no grupo ou atualizar manualmente.</p>` }
    ],
    diagram: {
      height: 560,
      nodes: {
        userA: { type: 'mobile', label: 'Usuário A', x: 90, y: 200, w: 140 },
        userB: { type: 'mobile', label: 'Usuário B', x: 90, y: 440, w: 140 },
        lb: { type: 'lb', label: 'Load Balancer', x: 300, y: 70, w: 160 },
        api: { type: 'web', label: 'API Servers\n(login, perfil)', x: 520, y: 70 },
        discovery: { type: 'discovery', label: 'Service Discovery\n(Zookeeper)', x: 790, y: 70, w: 190 },
        chat1: { type: 'ws', label: 'Chat Server 1\n(WebSocket)', x: 330, y: 250, w: 170 },
        chat2: { type: 'ws', label: 'Chat Server 2\n(WebSocket)', x: 330, y: 440, w: 170 },
        idgen: { type: 'idgen', label: 'Gerador de IDs', x: 580, y: 180 },
        mq: { type: 'queue', label: 'Fila de sync\n(por destinatário)', x: 580, y: 345, w: 170 },
        kv: { type: 'nosql', label: 'KV Store\n(histórico)', x: 840, y: 250 },
        presence: { type: 'service', label: 'Presence Servers', x: 600, y: 505, w: 170 },
        push: { type: 'external', label: 'Push Notification', x: 840, y: 430, w: 170 }
      },
      steps: [
        { title: 'WebSocket', text: 'Polling desperdiça recursos e long polling tem limitações. Com WebSocket, cliente e servidor trocam mensagens numa conexão persistente e bidirecional.', nodes: ['userA', 'userB', 'chat1'], edges: [['userA', 'chat1', 'WebSocket', 'both'], ['userB', 'chat1', '', 'both']] },
        { title: 'Serviços stateless', text: 'Login, cadastro e perfil são HTTP comum atrás de um load balancer.', nodes: ['lb', 'api'], edges: [['userA', 'lb', 'HTTP'], ['lb', 'api']] },
        { title: 'Service discovery', text: 'Após o login, o Zookeeper indica o melhor chat server para o cliente (região, capacidade).', nodes: ['discovery'], edges: [['api', 'discovery', 'qual chat server?']] },
        { title: 'Escalando chat servers', text: 'Chat servers são stateful (conexões abertas). A e B podem estar em servidores diferentes.', nodes: ['chat2'], remove: ['userB>chat1'], edges: [['userB', 'chat2', 'WebSocket', 'both']] },
        { title: 'Fluxo da mensagem', text: 'Chat server 1 obtém um ID ordenável, publica na fila de sync do destinatário e o chat server 2 entrega a B.', nodes: ['idgen', 'mq'], edges: [['chat1', 'idgen'], ['chat1', 'mq'], ['mq', 'chat2', 'entrega']] },
        { title: 'Histórico no KV store', text: 'Mensagens são persistidas num KV store (HBase/Cassandra) particionado por canal.', nodes: ['kv'], edges: [['mq', 'kv', 'persiste']] },
        { title: 'Presença', text: 'Clientes mandam heartbeat periódico; sem heartbeat por ~30 s o usuário fica offline. Mudanças são publicadas para amigos (pub/sub).', nodes: ['presence'], edges: [['chat2', 'presence', 'heartbeat']] },
        { title: 'Usuário offline → push', text: 'Se o destinatário está offline, a mensagem vira push notification.', nodes: ['push'], edges: [['mq', 'push', 'offline', 'dashed']] }
      ]
    },
    tradeoffs: [
      { t: 'WebSocket x long polling', d: 'WebSocket é eficiente e bidirecional, mas conexões persistentes exigem servidores stateful e gestão cuidadosa de reconexão.' },
      { t: 'KV store x SQL para mensagens', d: 'KV escala horizontalmente e lida com volume enorme; SQL facilita consultas ad hoc, mas sofre em escala com índices grandes.' },
      { t: 'Cópia por membro em grupos', d: 'Simplifica a sincronização, mas multiplica escrita pelo tamanho do grupo — inviável para grupos enormes.' }
    ],
    interviewer: [
      { q: 'Como garantir a ordem das mensagens?', a: 'IDs ordenáveis por canal (sequência local ou Snowflake) e ordenação no cliente por message_id.' },
      { q: 'Como sincronizar vários dispositivos?', a: 'Cada dispositivo guarda o maior message_id recebido e busca mensagens mais novas no KV store.' },
      { q: 'Como evitar que o status pisque em conexões instáveis?', a: 'Heartbeat periódico com tolerância (ex.: 30 s sem sinal) antes de marcar offline.' },
      { q: 'E se um chat server cair?', a: 'Clientes reconectam; o service discovery aponta outro servidor; mensagens não confirmadas são reenviadas a partir do cur_max_message_id.' }
    ],
    summary: [
      'WebSocket para comunicação bidirecional em tempo real.',
      'Chat servers stateful; APIs e discovery stateless.',
      'KV store para histórico; IDs ordenáveis por canal.',
      'Fila de sync por destinatário; push para offline.',
      'Presença com heartbeat e pub/sub.'
    ],
    quiz: [
      { q: 'Qual protocolo permite comunicação bidirecional persistente iniciada via HTTP?', o: ['Polling', 'Long polling', 'WebSocket', 'SMTP'], a: 2, e: 'O WebSocket começa como HTTP e é promovido a uma conexão bidirecional.' },
      { q: 'Por que chat servers são stateful?', o: ['Guardam o banco de dados', 'Mantêm conexões persistentes com os clientes', 'Fazem cache de imagens', 'Geram IDs'], a: 1, e: 'Cada cliente fica conectado a um servidor específico.' },
      { q: 'Qual armazenamento é recomendado para histórico de mensagens?', o: ['Planilha', 'Key-value store como HBase/Cassandra', 'CDN', 'Fila em memória'], a: 1, e: 'Escala horizontal e baixa latência para o padrão de acesso de chat.' },
      { q: 'Como o presence server detecta que alguém ficou offline?', o: ['Quando o usuário fecha o app explicitamente', 'Ausência de heartbeats por um intervalo', 'Pelo DNS', 'Pelo rate limiter'], a: 1, e: 'Heartbeats evitam piscar o status a cada desconexão rápida.' },
      { q: 'O que faz o service discovery no chat?', o: ['Encontra amigos', 'Escolhe o chat server ideal para o cliente', 'Gera IDs de mensagem', 'Envia push'], a: 1, e: 'Considera localização e capacidade para indicar um chat server.' }
    ],
    sims: ['snowflake']
  });

  /* ===================== 13. AUTOCOMPLETE ===================== */
  C.push({
    id: 'autocomplete',
    num: 13,
    title: 'Autocomplete de busca',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 13 (Design A Search Autocomplete System)',
    short: 'Trie com top-k em cache nos nós, serviço de coleta de dados, atualização semanal e sharding por prefixo.',
    objective: 'Retornar as 5 consultas mais populares que começam com o prefixo digitado, em menos de 100 ms, para 10 milhões de DAU.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Top 5 por popularidade (frequência histórica), só correspondência por prefixo, minúsculas, sem verificação ortográfica. Resposta &lt; 100 ms. 10 mi DAU × 10 buscas/dia × ~20 caracteres (uma requisição por letra) → <b>~24.000 QPS</b> (pico ~48.000). ~20% das buscas são novas → ~0,4 GB/dia de dados novos.</p>` },
      { t: 'Dois serviços', html: `<p><b>Coleta de dados</b>: agrega consultas e frequências. <b>Consulta</b>: dado um prefixo, devolve as top-k. Uma tabela SQL com <code>LIKE 'pre%'</code> funciona para pouco volume, mas não escala.</p>` },
      { t: 'Trie', html: `<p>Árvore em que cada nó é um caractere; o caminho da raiz até o nó forma o prefixo. Nós terminais guardam a frequência. Algoritmo ingênuo: (1) achar o nó do prefixo — O(p); (2) percorrer a subárvore para coletar todos os termos — O(c); (3) ordenar e pegar top-k — O(c log c). Lento quando a subárvore é grande.</p>` },
      { t: 'Otimizações da trie', html: `<ol><li><b>Limitar o tamanho do prefixo</b> (ex.: 50 caracteres) → achar o nó vira O(1).</li><li><b>Cachear top-k em cada nó</b>: cada nó guarda as k consultas mais populares abaixo dele. A busca vira O(1) — troca-se espaço por tempo.</li></ol>` },
      { t: 'Coleta de dados', html: `<p>Atualizar a trie a cada busca é inviável. Fluxo: <b>logs de analytics</b> (append-only) → <b>agregadores</b> (semanal para o Google-like; mais frequente para Twitter) → <b>dados agregados</b> (query, frequência, semana) → <b>workers</b> reconstroem a trie periodicamente → <b>Trie DB</b> (document store com snapshot serializado, ou KV com prefixo → top-k) → <b>Trie Cache</b> em memória.</p>` },
      { t: 'Serviço de consulta', html: `<p>LB → API servers → Trie Cache (se faltar, Trie DB). Otimizações: requisições AJAX, <b>cache no navegador</b> (Google usa <code>cache-control: private, max-age=3600</code>), amostragem de logs.</p>` },
      { t: 'Operações e escala', html: `<p><b>Atualizar</b>: reconstruir semanalmente e trocar a versão. <b>Deletar</b>: um <b>filtro</b> na frente do cache remove sugestões impróprias. <b>Escalar</b>: shard por primeira letra é desbalanceado (muito mais palavras com “c” do que com “x”) — use um <b>shard map manager</b> baseado na distribuição histórica.</p>` }
    ],
    diagram: {
      height: 500,
      nodes: {
        logs: { type: 'storage', label: 'Analytics Logs', x: 100, y: 80, w: 170 },
        agg: { type: 'worker', label: 'Aggregators', x: 330, y: 80, w: 160 },
        aggdata: { type: 'db', label: 'Dados agregados\n(query, freq)', x: 570, y: 80, w: 180 },
        workers: { type: 'worker', label: 'Workers\n(montam a trie)', x: 830, y: 80, w: 170 },
        triedb: { type: 'nosql', label: 'Trie DB', x: 830, y: 240, w: 170 },
        user: { type: 'client', label: 'Usuário', x: 100, y: 400, w: 170 },
        lb: { type: 'lb', label: 'Load Balancer', x: 330, y: 400 },
        api: { type: 'web', label: 'API Servers', x: 570, y: 400, w: 180 },
        triecache: { type: 'cache', label: 'Trie Cache\n(top-k por nó)', x: 830, y: 400, w: 170 }
      },
      steps: [
        { title: 'Logs de busca', text: 'Cada consulta é registrada num log append-only, sem índice.', nodes: ['logs'] },
        { title: 'Agregação', text: 'Agregadores consolidam (query, frequência) por janela — semanal para busca web, mais rápido para tendências.', nodes: ['agg', 'aggdata'], edges: [['logs', 'agg'], ['agg', 'aggdata']] },
        { title: 'Construção da trie', text: 'Workers reconstroem a trie (com top-k em cada nó) e salvam no Trie DB.', nodes: ['workers', 'triedb'], edges: [['aggdata', 'workers'], ['workers', 'triedb', 'semanal']] },
        { title: 'Consulta', text: 'Cada tecla dispara uma requisição AJAX: LB → API → Trie Cache, que responde em O(1) graças ao top-k cacheado nos nós.', nodes: ['user', 'lb', 'api', 'triecache'], edges: [['user', 'lb', 'prefixo'], ['lb', 'api'], ['api', 'triecache'], ['triedb', 'triecache', 'snapshot']] },
        { title: 'Cache do navegador e filtro', text: 'Resultados ficam 1 h no navegador; um filtro remove sugestões impróprias antes de responder.', relabel: { user: 'Usuário\n(cache 1 h local)', api: 'API Servers\n+ filtro' } },
        { title: 'Sharding', text: 'A trie é particionada por faixas de prefixo balanceadas por um shard map manager (não por letra fixa).', relabel: { triedb: 'Trie DB\n(shards por prefixo)', triecache: 'Trie Cache\n(shards)' } }
      ]
    },
    tradeoffs: [
      { t: 'Top-k em cada nó', d: 'Consulta O(1), mas muito mais memória e reconstrução mais cara.' },
      { t: 'Atualização em tempo real x batch', d: 'Batch semanal é simples e estável; tendências em tempo real exigem streaming e tries menores/atualizáveis.' },
      { t: 'Shard por letra x por distribuição', d: 'Por letra é simples mas desbalanceado; por distribuição histórica equilibra a carga, com um componente a mais.' }
    ],
    interviewer: [
      { q: 'Como suportar vários idiomas?', a: 'Armazenar Unicode nos nós da trie.' },
      { q: 'E se as consultas mais buscadas variam por país?', a: 'Tries diferentes por país, servidas via CDN/regionalmente.' },
      { q: 'Como lidar com tendências em tempo real (eventos ao vivo)?', a: 'Reduzir o conjunto de dados com sharding, mudar o ranking para dar peso a consultas recentes e usar processamento de stream (Kafka, Flink, Spark Streaming).' }
    ],
    summary: [
      'Trie com prefixo limitado e top-k cacheado em cada nó → O(1).',
      'Coleta assíncrona: logs → agregadores → workers → Trie DB → cache.',
      'Cache no navegador e requisições AJAX.',
      'Filtro para remover sugestões impróprias.',
      'Sharding pela distribuição histórica de prefixos.'
    ],
    quiz: [
      { q: 'Por que guardar top-k em cada nó da trie?', o: ['Economizar memória', 'Responder em O(1) sem percorrer a subárvore', 'Facilitar deleção', 'Ordenar alfabeticamente'], a: 1, e: 'Troca-se espaço por tempo.' },
      { q: 'Com que frequência a trie é reconstruída no design base?', o: ['A cada busca', 'Periodicamente (ex.: semanal)', 'Nunca', 'A cada segundo'], a: 1, e: 'Atualizar a cada busca seria caro e desnecessário para top-k estáveis.' },
      { q: 'Problema de shardear por primeira letra:', o: ['Muito lento', 'Distribuição desigual (mais palavras com algumas letras)', 'Não suporta Unicode', 'Exige SQL'], a: 1, e: 'Use um shard map manager baseado na distribuição real.' },
      { q: 'Qual a complexidade de achar o nó do prefixo se limitarmos seu tamanho a 50?', o: ['O(1)', 'O(n log n)', 'O(n²)', 'O(c)'], a: 0, e: 'Com tamanho máximo constante, a busca é O(1).' },
      { q: 'Como remover sugestões ofensivas rapidamente?', o: ['Reconstruir a trie imediatamente', 'Uma camada de filtro antes de responder', 'Deletar os logs', 'Aumentar o TTL'], a: 1, e: 'O filtro age imediatamente; a remoção física acontece na próxima reconstrução.' }
    ],
    sims: ['trie']
  });

  /* ===================== 14. YOUTUBE ===================== */
  C.push({
    id: 'youtube',
    num: 14,
    title: 'YouTube',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 14 (Design YouTube)',
    short: 'Upload com URL pré-assinada, transcodificação em DAG, CDN para streaming, otimização de custo e erros.',
    objective: 'Projetar upload e streaming de vídeos para 5 milhões de DAU, com múltiplas resoluções, baixo custo e alta disponibilidade.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Upload e visualização rápidos, várias resoluções e formatos, clientes diversos (mobile, web, TV), criptografia, vídeos de até 1 GB. 5 mi DAU × 5 vídeos vistos/dia; 10% sobem 1 vídeo/dia de 300 MB → <b>150 TB/dia</b> de storage. Custo de CDN (~US$0,02/GB) → ~<b>US$150 mil/dia</b> só para servir — custo é tema central.</p>` },
      { t: 'Alto nível', html: `<p>Três partes: <b>clientes</b>, <b>CDN</b> (vídeos são servidos de lá) e <b>API servers</b> (todo o resto: feed, metadados, cadastro). Não reinvente CDN/blob storage — use serviços de nuvem, como a Netflix faz com AWS.</p>` },
      { t: 'Fluxo de upload', html: `<ol><li>Cliente pede uma <b>URL pré-assinada</b> à API e envia o vídeo direto ao <b>original storage</b> (blob).</li><li><b>Transcoding servers</b> buscam o vídeo e convertem para vários formatos/resoluções.</li><li>O resultado vai para o <b>transcoded storage</b> e é distribuído à <b>CDN</b>.</li><li>Eventos vão para a <b>completion queue</b>; o <b>completion handler</b> atualiza metadados (DB + cache).</li><li>Em paralelo, o cliente atualiza metadados (título, tamanho, formato).</li></ol>` },
      { t: 'Streaming', html: `<p>Protocolos como MPEG-DASH, HLS e WebRTC entregam o vídeo em pedaços, a partir do servidor de borda mais próximo, com taxa de bits adaptativa (muda a resolução conforme a banda).</p>` },
      { t: 'Transcodificação e DAG', html: `<p>Vídeo bruto é enorme; transcodificar reduz tamanho, garante compatibilidade e permite <b>bitrate adaptativo</b>. O pipeline é um <b>DAG</b> (como no Facebook): o vídeo é dividido em vídeo, áudio e metadados; tarefas como inspeção, codificação, thumbnail e marca d'água rodam em paralelo. Componentes: preprocessor (divide em GOPs, gera DAG, cacheia), DAG scheduler, resource manager (filas de tarefas e workers), task workers e armazenamento temporário.</p>` },
      { t: 'Otimizações', html: `<ul><li><b>Upload paralelo</b> em pedaços (GOP) com retomada.</li><li><b>Centros de upload</b> próximos ao usuário (CDN como ponto de upload).</li><li><b>Filas entre etapas</b> para paralelismo e acoplamento fraco.</li><li><b>Segurança</b>: URL pré-assinada, DRM, criptografia AES, marca d'água.</li><li><b>Custo</b>: só vídeos populares na CDN (cauda longa servida pela origem), transcodificar sob demanda conteúdo pouco visto, CDNs regionais/ISPs parceiros.</li></ul>` },
      { t: 'Tratamento de erros', html: `<p><b>Recuperáveis</b> (falha de transcodificação de um segmento): retry e, se persistir, erro ao cliente. <b>Não recuperáveis</b> (formato inválido): parar a tarefa. API caiu? Stateless, vai para outro. Metadados: réplicas e promoção de primário.</p>` }
    ],
    diagram: {
      height: 580,
      nodes: {
        user: { type: 'client', label: 'Usuário', x: 90, y: 290, w: 140 },
        lb: { type: 'lb', label: 'Load Balancer', x: 290, y: 140 },
        api: { type: 'web', label: 'API Servers', x: 500, y: 140 },
        meta: { type: 'db', label: 'Metadata DB\n+ cache', x: 730, y: 60 },
        orig: { type: 'storage', label: 'Original Storage\n(blob)', x: 290, y: 420, w: 170 },
        transcode: { type: 'worker', label: 'Transcoding\n(DAG)', x: 500, y: 420 },
        transcoded: { type: 'storage', label: 'Transcoded\nStorage', x: 720, y: 420 },
        cq: { type: 'queue', label: 'Completion Queue', x: 720, y: 270, w: 170 },
        ch: { type: 'worker', label: 'Completion\nHandler', x: 910, y: 160, w: 150 },
        cdn: { type: 'cdn', label: 'CDN', x: 90, y: 530, w: 140 }
      },
      steps: [
        { title: 'API e metadados', text: 'Clientes falam com API servers (via LB) para tudo que não é o arquivo de vídeo: feed, metadados, cadastro.', nodes: ['user', 'lb', 'api', 'meta'], edges: [['user', 'lb'], ['lb', 'api'], ['api', 'meta']] },
        { title: 'Upload direto para o blob storage', text: 'A API devolve uma URL pré-assinada e o cliente envia o vídeo (em pedaços, com retomada) direto ao storage.', nodes: ['orig'], edges: [['user', 'orig', 'URL pré-assinada']] },
        { title: 'Transcodificação', text: 'Um pipeline em DAG divide vídeo/áudio/metadados e gera várias resoluções, thumbnails e marca d’água em paralelo.', nodes: ['transcode', 'transcoded'], edges: [['orig', 'transcode'], ['transcode', 'transcoded']] },
        { title: 'Conclusão assíncrona', text: 'Eventos de término entram numa fila; o completion handler atualiza o banco e o cache de metadados.', nodes: ['cq', 'ch'], edges: [['transcode', 'cq', 'pronto'], ['cq', 'ch'], ['ch', 'meta']] },
        { title: 'CDN e streaming', text: 'Vídeos transcodificados vão para a CDN; o cliente faz streaming adaptativo (DASH/HLS) do servidor de borda mais próximo.', nodes: ['cdn'], edges: [['transcoded', 'cdn', 'distribui'], ['user', 'cdn', 'streaming']] },
        { title: 'Otimizar custo', text: 'Só vídeos populares ficam na CDN; a cauda longa é servida pela origem e pode ser transcodificada sob demanda.', relabel: { cdn: 'CDN\n(só populares)', transcoded: 'Transcoded\n(cauda longa)' } }
      ]
    },
    tradeoffs: [
      { t: 'CDN para tudo x só populares', d: 'CDN para tudo dá a melhor experiência mas custa muito; servir a cauda longa da origem reduz custo com latência um pouco maior.' },
      { t: 'Transcodificar tudo x sob demanda', d: 'Pré-transcodificar todas as resoluções gasta CPU e storage com vídeos que quase ninguém vê.' },
      { t: 'Construir x comprar', d: 'Blob storage e CDN de nuvem aceleram o produto; construir só compensa em escala extrema.' }
    ],
    interviewer: [
      { q: 'Por que usar URL pré-assinada?', a: 'Permite que só usuários autorizados enviem diretamente ao storage, sem passar o arquivo pelos API servers.' },
      { q: 'Como acelerar uploads?', a: 'Dividir em pedaços (GOP) e enviar em paralelo, com retomada; usar centros de upload próximos.' },
      { q: 'Como escalar a camada de banco?', a: 'Réplicas para leitura e sharding dos metadados.' },
      { q: 'E transmissões ao vivo?', a: 'Exigem latência menor, protocolos diferentes (ex.: WebRTC/RTMP), menos paralelismo (processa-se em tempo real) e tratamento de erros mais rápido.' }
    ],
    summary: [
      'Vídeos via CDN; o resto via API servers.',
      'Upload direto ao blob storage com URL pré-assinada.',
      'Transcodificação em DAG, com filas entre etapas.',
      'Streaming adaptativo (DASH/HLS).',
      'Custo: CDN só para conteúdo popular.'
    ],
    quiz: [
      { q: 'Por que transcodificar vídeos?', o: ['Para aumentar o tamanho', 'Compatibilidade com dispositivos, menor tamanho e bitrate adaptativo', 'Para criptografar', 'Para indexar'], a: 1, e: 'Diferentes dispositivos e redes precisam de formatos e resoluções diferentes.' },
      { q: 'Qual o papel do DAG no pipeline?', o: ['Armazenar vídeos', 'Definir tarefas e dependências que podem rodar em paralelo', 'Balancear carga HTTP', 'Gerar IDs'], a: 1, e: 'Ex.: vídeo, áudio e thumbnails são processados em paralelo.' },
      { q: 'Melhor estratégia de custo de CDN?', o: ['Colocar todos os vídeos na CDN', 'Servir só vídeos populares pela CDN', 'Não usar CDN', 'Duplicar a CDN'], a: 1, e: 'Distribuição de cauda longa: poucos vídeos concentram a maior parte das visualizações.' },
      { q: 'Como o cliente envia o vídeo sem sobrecarregar os API servers?', o: ['Por e-mail', 'Direto ao blob storage com URL pré-assinada', 'Pelo DNS', 'Pelo WebSocket do chat'], a: 1, e: 'A API só autoriza; o tráfego pesado vai direto ao storage.' },
      { q: 'Qual protocolo é usado para streaming adaptativo?', o: ['SMTP', 'MPEG-DASH / HLS', 'FTP', 'DNS'], a: 1, e: 'Entregam o vídeo em segmentos com várias taxas de bits.' }
    ],
    sims: []
  });

  /* ===================== 15. GOOGLE DRIVE ===================== */
  C.push({
    id: 'google-drive',
    num: 15,
    title: 'Google Drive',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 15 (Design Google Drive)',
    short: 'Blocos, delta sync, deduplicação, metadados com consistência forte, notificações por long polling e conflitos.',
    objective: 'Projetar armazenamento e sincronização de arquivos na nuvem para 10 milhões de DAU, com confiabilidade máxima (nunca perder dados).',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Upload/download, sincronização entre dispositivos, histórico de revisões, compartilhamento, notificações de mudança. Arquivos até 10 GB, criptografados. 50 mi usuários cadastrados, 10 mi DAU, 10 GB grátis → <b>500 PB</b> alocados. 2 uploads/dia por usuário → ~240 QPS de upload (pico ~480).</p>` },
      { t: 'Começando simples', html: `<p>Um servidor com Apache + MySQL + diretório <code>/drive</code>. APIs: <b>upload</b> simples e <b>resumable upload</b> (para arquivos grandes e redes instáveis), <b>download</b> e <b>listar revisões</b>. Tudo sobre HTTPS com autenticação. Quando o disco enche: shard por user_id… e depois mover para <b>S3</b> com replicação entre regiões.</p>` },
      { t: 'Arquitetura escalada', html: `<p>LB + API servers stateless; <b>metadata DB</b> (usuários, arquivos, blocos, versões) com cache; <b>block servers</b> que dividem arquivos em <b>blocos</b> (Dropbox usa até 4 MB), comprimem, criptografam e enviam ao cloud storage; <b>cold storage</b> para dados inativos; <b>notification service</b> para avisar clientes de mudanças; <b>fila de backup offline</b> para clientes desconectados.</p>` },
      { t: 'Delta sync e compressão', html: `<p>Ao modificar um arquivo, só os <b>blocos alterados</b> são enviados (delta sync). Compressão por tipo (gzip/bzip2 para texto; algoritmos específicos para imagens/vídeo). Economia enorme de banda.</p>` },
      { t: 'Conflitos de sincronização', html: `<p>Dois usuários editam o mesmo arquivo: <b>vence a primeira versão processada</b>; o outro recebe um conflito e vê as duas cópias (a sua e a do servidor) para mesclar ou escolher.</p>` },
      { t: 'Consistência forte nos metadados', html: `<p>Clientes diferentes não podem ver versões diferentes do mesmo arquivo. Use banco relacional (ACID) para metadados e invalide o cache na escrita, garantindo consistência entre cache e banco.</p>` },
      { t: 'Notificações', html: `<p><b>Long polling</b> (como o Dropbox): a comunicação de mudanças é pouco frequente e unidirecional (servidor → cliente), então WebSocket não é necessário. Ao receber aviso, o cliente fecha a conexão, busca os metadados novos e reabre.</p>` },
      { t: 'Economizando espaço e falhas', html: `<ul><li><b>Deduplicar</b> blocos com o mesmo hash (no nível da conta).</li><li>Estratégia de backup: limitar número de versões; manter só versões valiosas.</li><li>Mover dados inativos para <b>cold storage</b> (S3 Glacier).</li></ul><p>Falhas: LB secundário com heartbeat; block/API servers stateless; storage replicado entre regiões; metadata DB com primário/réplica; notification service com reconexão (cada servidor mantém ~1 milhão de conexões).</p>` }
    ],
    diagram: {
      height: 540,
      nodes: {
        user: { type: 'client', label: 'Usuário\n(web/mobile)', x: 90, y: 280, w: 150 },
        lb: { type: 'lb', label: 'Load Balancer', x: 290, y: 150 },
        api: { type: 'web', label: 'Servidor web', x: 500, y: 150 },
        metacache: { type: 'cache', label: 'Metadata Cache', x: 730, y: 60, w: 170 },
        meta: { type: 'db', label: 'MySQL', x: 730, y: 190, w: 170 },
        block: { type: 'worker', label: 'Block Servers\n(divide, comprime,\ncriptografa)', x: 290, y: 440, w: 180, h: 70 },
        s3: { type: 'storage', label: 'Cloud Storage\n(blocos)', x: 520, y: 440, w: 170 },
        cold: { type: 'storage', label: 'Cold Storage', x: 750, y: 440, w: 160 },
        notif: { type: 'service', label: 'Notification Service\n(long polling)', x: 730, y: 310, w: 200 },
        offline: { type: 'queue', label: 'Fila de backup\noffline', x: 920, y: 190, w: 150 }
      },
      steps: [
        { title: 'Servidor único', text: 'Um servidor web com MySQL e arquivos em /drive. Fácil de começar — e logo o disco enche.', nodes: ['user', 'api', 'meta'], relabel: { api: 'Servidor web\n+ /drive local' }, edges: [['user', 'api', 'upload/download'], ['api', 'meta']] },
        { title: 'LB, API stateless e metadados', text: 'Load balancer, API servers stateless e um metadata DB separado com cache (invalidado em escrita para consistência forte).', nodes: ['lb', 'metacache'], remove: ['user>api'], relabel: { api: 'API Servers', meta: 'Metadata DB\n(SQL, ACID)' }, edges: [['user', 'lb'], ['lb', 'api'], ['api', 'metacache']] },
        { title: 'Block servers + cloud storage', text: 'Arquivos viram blocos (≤ 4 MB) com hash; só blocos novos/alterados sobem (delta sync), comprimidos e criptografados.', nodes: ['block', 's3'], edges: [['user', 'block', 'blocos'], ['block', 's3'], ['block', 'api', 'atualiza metadados', 'dashed']] },
        { title: 'Notificações', text: 'Clientes mantêm long polling no notification service; quando algo muda, buscam os novos metadados.', nodes: ['notif'], edges: [['api', 'notif'], ['notif', 'user', 'long polling', 'dashed']] },
        { title: 'Offline e cold storage', text: 'Mudanças para clientes offline ficam numa fila; blocos inativos migram para cold storage, mais barato.', nodes: ['offline', 'cold'], edges: [['notif', 'offline'], ['s3', 'cold', 'inativos', 'dashed']] }
      ]
    },
    tradeoffs: [
      { t: 'Upload direto ao S3 x via block servers', d: 'Direto é mais rápido, mas compressão/criptografia/chunking teriam de ser feitos no cliente (várias plataformas) e o cliente é menos confiável. Block servers centralizam essa lógica.' },
      { t: 'Long polling x WebSocket', d: 'Notificações de arquivos são raras e unidirecionais — long polling basta e é mais simples.' },
      { t: 'Muitas versões x custo', d: 'Histórico completo é ótimo para o usuário, mas caro; limite versões e use cold storage.' }
    ],
    interviewer: [
      { q: 'Como sincronizar só o que mudou?', a: 'Dividir em blocos com hash; comparar hashes e enviar apenas blocos novos ou alterados (delta sync).' },
      { q: 'Como resolver conflitos?', a: 'A primeira versão processada vence; a segunda vira conflito e o usuário escolhe/mescla.' },
      { q: 'Como economizar armazenamento?', a: 'Deduplicação de blocos por hash, limite de versões e cold storage para dados inativos.' },
      { q: 'Como garantir que todos vejam a mesma versão?', a: 'Metadados em banco ACID e invalidação de cache em toda escrita.' }
    ],
    summary: [
      'Separar metadados (SQL, consistência forte) de blocos (object storage).',
      'Blocos com hash → delta sync e deduplicação.',
      'Compressão e criptografia nos block servers.',
      'Long polling para notificar mudanças.',
      'Cold storage, limite de versões e replicação multi-região.'
    ],
    quiz: [
      { q: 'O que é delta sync?', o: ['Sincronizar o arquivo inteiro sempre', 'Enviar apenas os blocos modificados', 'Sincronizar só à noite', 'Comprimir metadados'], a: 1, e: 'Economiza banda e tempo.' },
      { q: 'Por que long polling para notificações no Drive?', o: ['É bidirecional', 'Mudanças são pouco frequentes e servidor → cliente', 'É mais rápido que WebSocket sempre', 'Exigência do HTTP/2'], a: 1, e: 'WebSocket é ideal para tráfego bidirecional frequente (chat), não é o caso aqui.' },
      { q: 'Onde devem ficar os metadados de arquivos?', o: ['Em blocos no S3', 'Em banco relacional com cache invalidado na escrita', 'Na CDN', 'No cliente'], a: 1, e: 'Consistência forte é requisito: todos devem ver a mesma versão.' },
      { q: 'Como a deduplicação funciona?', o: ['Comparando nomes de arquivo', 'Comparando hashes de blocos', 'Comparando datas', 'Pelo tamanho do arquivo'], a: 1, e: 'Blocos idênticos têm o mesmo hash e são armazenados uma vez.' },
      { q: 'Em um conflito de edição simultânea, o design base:', o: ['Descarta as duas versões', 'Mantém a primeira processada e sinaliza conflito para a outra', 'Mescla automaticamente sempre', 'Bloqueia o arquivo para sempre'], a: 1, e: 'O usuário que recebe o conflito vê as duas cópias e decide.' }
    ],
    sims: []
  });
})();
