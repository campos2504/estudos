/* Capítulos 16–22 (Volume 2, parte A): Proximity Service, Nearby Friends, Google Maps,
   Fila de mensagens distribuída, Métricas e alertas, Agregação de cliques, Reserva de hotel */
(function () {
  'use strict';
  var C = window.SD_CHAPTERS = window.SD_CHAPTERS || [];

  /* ===================== 16. PROXIMITY SERVICE ===================== */
  C.push({
    id: 'proximity',
    num: 16,
    title: 'Proximity Service',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 1 (Proximity Service)',
    short: 'Busca de lugares próximos (estilo Yelp): geohash, quadtree, Google S2, serviço de leitura stateless e cache por célula.',
    objective: 'Projetar um serviço que, dada a posição do usuário e um raio, devolve os estabelecimentos próximos — para 100 milhões de DAU e 200 milhões de negócios cadastrados.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Funcional: buscar negócios num raio (0,5 a 20 km) a partir de latitude/longitude; donos cadastram e editam negócios (a mudança pode aparecer só no dia seguinte); ver a página de um negócio. Não funcional: baixa latência, privacidade da localização e alta disponibilidade com picos em horários de refeição.</p><p>100 mi DAU × 5 buscas/dia ÷ 10<sup>5</sup> s ≈ <b>5.000 QPS de busca</b>. As escritas (edições de negócios) são raras: o sistema é fortemente <b>read-heavy</b>.</p>` },
      { t: 'API e serviços', html: `<p><code>GET /v1/search/nearby?latitude=…&amp;longitude=…&amp;radius=…</code> devolve uma lista paginada de negócios; <code>/v1/businesses/{id}</code> faz o CRUD. Dois serviços separados: o <b>LBS</b> (location-based service), stateless e só de leitura, que responde às buscas; e o <b>Business Service</b>, que recebe escritas dos donos e leituras de detalhe. Cada um escala de forma independente.</p>` },
      { t: 'Por que não um índice comum', html: `<p>A consulta ingênua <code>WHERE lat BETWEEN … AND lng BETWEEN …</code> usa dois índices unidimensionais e precisa intersectar conjuntos enormes. A ideia de todo índice geoespacial é <b>reduzir duas dimensões a uma</b>: dividir o mapa em regiões e dar a cada região uma chave pesquisável. Uma grade de tamanho fixo é simples, mas a densidade é muito desigual (centro de cidade x oceano).</p>` },
      { t: 'Geohash', html: `<p>Divide o mundo recursivamente ao meio, alternando longitude e latitude; os bits intercalados viram uma string <b>base32</b>. Cada caractere a mais refina a célula: 4 caracteres ≈ 39 × 19,5 km, 5 ≈ 4,9 × 4,9 km, 6 ≈ 1,2 km × 609 m. Lugares com <b>prefixo comum</b> estão próximos, então a busca vira uma consulta por prefixo.</p><p>Dois cuidados: (1) pontos muito próximos podem estar em células vizinhas com prefixos totalmente diferentes (borda do equador ou de células grandes) — por isso se consulta a <b>célula atual + 8 vizinhas</b>; (2) se vierem poucos resultados, remove-se o último caractere para ampliar a área.</p>` },
      { t: 'Quadtree e Google S2', html: `<p><b>Quadtree</b>: árvore em memória que subdivide um quadrante em quatro enquanto ele tiver mais de ~100 negócios — a grade se adapta à densidade. Para 200 mi negócios, ~2 mi folhas e ~1,7 GB de memória; a árvore é montada na inicialização do servidor (minutos), o que pede deploy gradual. Atualizar é mais complexo que no geohash.</p><p><b>Google S2</b>: projeta a esfera numa curva de Hilbert, que preserva localidade em 1D. Permite cobrir regiões arbitrárias com células de tamanhos variados (ótimo para <b>geofencing</b>), mas é mais difícil de explicar numa entrevista.</p>` },
      { t: 'Modelo de dados e escala', html: `<p>Tabela de negócios (fonte da verdade) + <b>tabela de índice geográfico</b> com uma linha por par <code>(geohash, business_id)</code> — melhor que guardar uma lista JSON por geohash, que exigiria travas a cada atualização. O índice inteiro cabe em poucos GB: não precisa de sharding, basta <b>réplicas de leitura</b>. A tabela de negócios, maior, pode ser shardeada por <code>business_id</code>.</p>` },
      { t: 'Cache', html: `<p>Chaves por geohash e não pela coordenada exata (que muda a cada passo do usuário). Dois caches Redis: <code>geohash → [business_ids]</code> para as precisões 4, 5 e 6 (~200 mi × 8 bytes × 3 ≈ 5 GB) e <code>business_id → objeto</code>. Um job periódico os atualiza. Implantar em várias regiões aproxima o serviço do usuário e respeita leis de privacidade locais.</p>` }
    ],
    diagram: {
      height: 500,
      nodes: {
        user: { type: 'mobile', label: 'Usuário / dono', x: 85, y: 260, w: 140 },
        lb: { type: 'lb', label: 'Load Balancer', x: 265, y: 260, w: 150 },
        lbs: { type: 'service', label: 'LBS\n(busca, read-only)', x: 470, y: 140, w: 170 },
        biz: { type: 'web', label: 'Business Service\n(CRUD)', x: 470, y: 400, w: 170 },
        geo: { type: 'cache', label: 'Redis\ngeohash → IDs', x: 710, y: 60, w: 180 },
        bcache: { type: 'cache', label: 'Redis\nid → negócio', x: 710, y: 180, w: 180 },
        replica: { type: 'replica', label: 'Réplicas\n(leitura)', x: 710, y: 300, w: 180 },
        db: { type: 'db', label: 'DB Primário\n(negócios + geo index)', x: 710, y: 430, w: 180 },
        job: { type: 'worker', label: 'Job de sync\n(diário)', x: 905, y: 180, w: 150 }
      },
      steps: [
        { title: 'Dois caminhos de API', text: 'A busca por proximidade (leitura, ~5.000 QPS) e o CRUD de negócios (escrita rara) têm perfis opostos: o load balancer roteia por caminho para serviços separados.', nodes: ['user', 'lb', 'lbs', 'biz'], edges: [['user', 'lb'], ['lb', 'lbs', '/search/nearby'], ['lb', 'biz', '/businesses']] },
        { title: 'Banco read-heavy', text: 'Escritas vão ao primário; as buscas leem de réplicas. Um pequeno atraso de replicação é aceitável, pois edições só precisam aparecer no dia seguinte.', nodes: ['db', 'replica'], edges: [['biz', 'db', 'escritas'], ['db', 'replica', 'replicação'], ['lbs', 'replica', 'leitura']] },
        { title: 'Índice geoespacial', text: 'A tabela de geo index guarda (geohash, business_id). Buscar “negócios na célula 6gycf” vira uma consulta por prefixo indexada, em vez de intersectar faixas de latitude e longitude.', relabel: { replica: 'Réplicas\n(geo index)' } },
        { title: 'Célula + 8 vizinhas', text: 'O LBS escolhe a precisão do geohash pelo raio (ex.: 1 km → 5 caracteres), calcula a célula do usuário e as 8 vizinhas e consulta as nove. Isso resolve o problema de borda: o vizinho mais próximo pode ter outro prefixo.', relabel: { lbs: 'LBS\n(célula + 8 vizinhas)' } },
        { title: 'Cache por geohash', text: 'A posição exata muda a cada passo, mas a célula não. O cache usa a chave geohash → lista de IDs, pré-calculada para as precisões 4, 5 e 6.', nodes: ['geo'], edges: [['lbs', 'geo', 'IDs por célula']] },
        { title: 'Hidratação dos negócios', text: 'Com os IDs em mãos, o LBS busca os dados de cada negócio no cache id → objeto, calcula a distância real, filtra pelo raio e ordena.', nodes: ['bcache'], edges: [['lbs', 'bcache', 'detalhes']] },
        { title: 'Atualização periódica', text: 'Um job noturno relê as réplicas e reconstrói os caches. Mudanças de donos de negócio entram no próximo ciclo, o que cumpre o requisito com uma arquitetura bem simples.', nodes: ['job'], edges: [['job', 'replica', 'lê'], ['job', 'geo'], ['job', 'bcache']] },
        { title: 'Multi-região e filtros', text: 'O LBS é stateless e pode ser replicado por região (latência menor e conformidade com leis de privacidade). Filtros como “aberto agora” ou categoria são aplicados depois de obter os candidatos da célula.', relabel: { lb: 'Load Balancer\n(por região)' } }
      ]
    },
    tradeoffs: [
      { t: 'Geohash x quadtree', d: 'Geohash é simples, armazenável numa tabela e fácil de atualizar, mas a precisão é fixa por consulta. A quadtree se adapta à densidade e responde bem a “os k mais próximos”, porém vive em memória, demora a ser reconstruída e é mais difícil de atualizar.' },
      { t: 'Linha por (geohash, id) x lista por geohash', d: 'A lista JSON por célula economiza linhas, mas toda inclusão ou remoção precisa travar e reescrever a lista. Uma linha por par é trivial de atualizar e indexar.' },
      { t: 'Precisão maior x menor', d: 'Células grandes trazem candidatos demais (mais distância a calcular); células pequenas demais deixam o círculo de busca escapar das nove células consultadas.' },
      { t: 'Atualização diária x em tempo real', d: 'Aceitar que edições apareçam no dia seguinte permite caches reconstruídos em lote e nenhum mecanismo de invalidação complexo.' }
    ],
    interviewer: [
      { q: 'Por que consultar as 8 células vizinhas?', a: 'Dois pontos a poucos metros de distância podem estar em células diferentes, e até com prefixos completamente distintos em fronteiras grandes. Consultar o bloco 3×3 garante cobertura do raio ao redor do usuário.' },
      { q: 'E se a busca devolver poucos negócios?', a: 'Diminuir a precisão (remover o último caractere do geohash) e repetir, ampliando a área até atingir um mínimo de resultados ou o raio máximo.' },
      { q: 'Precisa shardear o índice geográfico?', a: 'Normalmente não: o índice cabe em memória/um servidor. Réplicas de leitura dão conta dos 5.000 QPS e evitam a complexidade de shards geográficos com hotspots.' },
      { q: 'Por que não usar a coordenada exata como chave de cache?', a: 'Ela muda continuamente e quase nunca se repete; a taxa de acerto seria perto de zero. A célula geohash agrupa usuários próximos sob a mesma chave.' },
      { q: 'Como lidar com atualizações frequentes de posição (ex.: food trucks)?', a: 'Aí a quadtree ou estruturas em memória atualizáveis fazem mais sentido, ou um geohash com cache invalidado por evento em vez do job diário.' }
    ],
    summary: [
      'Separar o LBS (leitura, stateless) do Business Service (CRUD).',
      'Índice geoespacial reduz 2D para 1D: geohash, quadtree ou S2.',
      'Consultar a célula atual + 8 vizinhas; reduzir a precisão se faltar resultado.',
      'Geo index pequeno → réplicas de leitura em vez de sharding.',
      'Cache por geohash (precisões 4–6) e por business_id, atualizado em lote.'
    ],
    quiz: [
      { q: 'Qual a principal vantagem de um índice geoespacial como o geohash?', o: ['Compactar imagens do mapa', 'Transformar uma busca 2D em busca por prefixo 1D', 'Eliminar a necessidade de banco de dados', 'Garantir consistência forte'], a: 1, e: 'Prefixos comuns indicam proximidade, permitindo usar índices comuns de string.' },
      { q: 'Por que a busca consulta 9 células?', o: ['Para balancear carga entre 9 servidores', 'Porque pontos próximos podem cair em células vizinhas', 'Porque o geohash tem 9 caracteres', 'Para evitar cache'], a: 1, e: 'O problema de borda faz o vizinho mais próximo estar fora da célula do usuário.' },
      { q: 'O que caracteriza a quadtree?', o: ['Grade fixa de 1 km', 'Subdivisão adaptativa por densidade, mantida em memória', 'Curva de Hilbert na esfera', 'Hash consistente de coordenadas'], a: 1, e: 'Quadrantes se dividem enquanto tiverem negócios demais; áreas vazias ficam com folhas grandes.' },
      { q: 'Qual a chave de cache recomendada para buscas por proximidade?', o: ['Latitude e longitude exatas', 'O geohash da célula', 'O IP do usuário', 'O horário da busca'], a: 1, e: 'Coordenadas exatas raramente se repetem; a célula agrupa buscas vizinhas.' },
      { q: 'Por que o índice geográfico costuma dispensar sharding?', o: ['Ele é pequeno e o tráfego é de leitura, resolvido com réplicas', 'Bancos SQL não suportam sharding', 'Geohash é sempre único', 'Porque as escritas são em tempo real'], a: 0, e: 'Poucos GB cabem num servidor; réplicas resolvem a escala de leitura.' },
      { q: 'O Google S2 é especialmente bom para:', o: ['Gerar IDs', 'Geofencing e cobertura de regiões arbitrárias', 'Compressão de séries temporais', 'Rate limiting'], a: 1, e: 'O region cover do S2 mistura células de níveis diferentes para cobrir polígonos.' }
    ],
    sims: ['geohash']
  });

  /* ===================== 17. NEARBY FRIENDS ===================== */
  C.push({
    id: 'nearby-friends',
    num: 17,
    title: 'Nearby Friends',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 2 (Nearby Friends)',
    short: 'Localização de amigos em tempo quase real: WebSocket, cache de posição com TTL, Redis Pub/Sub com um canal por usuário e fan-out.',
    objective: 'Mostrar a cada usuário quais amigos estão a até 8 km, com distância e horário da última atualização, atualizando a lista a cada ~30 s para 10 milhões de usuários simultâneos.',
    sections: [
      { t: 'Requisitos', html: `<p>Ver amigos próximos (raio de ~8 km) com distância e timestamp; atualizar a lista a cada poucos segundos; amigos inativos por mais de 10 min somem da lista. Não funcional: baixa latência, confiabilidade razoável (perder uma atualização ocasional é aceitável) e <b>consistência eventual</b> da posição.</p>` },
      { t: 'Estimativas', html: `<p>1 bi usuários, 10% usam o recurso → 100 mi DAU; 10% simultâneos → <b>10 mi conexões</b>. Uma atualização a cada 30 s → 10 mi ÷ 30 ≈ <b>334 mil atualizações/s</b>. Cada usuário tem ~400 amigos; se 10% estiverem online, cada atualização é entregue a ~40 pessoas → <b>~14 mi mensagens/s</b> de fan-out. É um problema de escrita e distribuição, não de leitura.</p>` },
      { t: 'Por que não P2P nem polling', html: `<p>Conexões peer-to-peer entre celulares são frágeis (redes móveis, bateria). O padrão é um <b>backend compartilhado</b>: recebe a posição, descobre quem deve recebê-la e encaminha. Polling geraria tráfego enorme e atrasado — a escolha é <b>WebSocket</b>, bidirecional e persistente.</p>` },
      { t: 'Componentes', html: `<ul><li><b>API REST stateless</b>: amigos, perfil, configurações.</li><li><b>Servidores WebSocket</b> (stateful): recebem posições e empurram as dos amigos.</li><li><b>Cache de localização</b> (Redis): última posição por usuário com <b>TTL</b> — expirou, está inativo.</li><li><b>Banco de histórico</b> (Cassandra): carga pesada de escrita, útil para ML e analytics.</li><li><b>Redis Pub/Sub</b>: um canal leve por usuário; os amigos online assinam.</li></ul>` },
      { t: 'Fluxo de atualização', html: `<ol><li>O app envia a posição pela conexão WebSocket.</li><li>O servidor grava no histórico e atualiza o cache (renovando o TTL).</li><li>Publica a posição no canal do usuário no Pub/Sub.</li><li>Cada handler de conexão de um amigo inscrito recebe a mensagem, calcula a distância e, se estiver no raio, envia ao app do amigo com o timestamp.</li></ol>` },
      { t: 'Inicialização e amizades', html: `<p>Ao conectar: o servidor busca a lista de amigos, lê as posições em lote no cache, calcula distâncias e <b>assina o canal de todos os amigos</b> (ativos ou não — canais sem tráfego quase não custam). Ao adicionar ou remover um amigo, um callback assina ou cancela a assinatura correspondente.</p>` },
      { t: 'Escalando cada camada', html: `<ul><li><b>WebSocket</b>: ao remover um nó, marque-o como “drenando” no LB e espere as conexões migrarem.</li><li><b>Cache de posição</b>: 10 mi × ~100 bytes cabe num Redis, mas 334 mil escritas/s não — shardear por <code>user_id</code>.</li><li><b>Pub/Sub</b>: o gargalo é CPU do fan-out (~14 mi envios/s → ~100 servidores). Cluster distribuído por um <b>anel de hash</b> registrado em service discovery (etcd/ZooKeeper). É stateful: redimensionar força reassinaturas em massa, então sobre-provisione e mude em horário de baixa.</li></ul>` },
      { t: 'Extensão: pessoas aleatórias próximas', html: `<p>Para “pessoas próximas” sem amizade, crie <b>um canal por célula geohash</b>: o usuário publica no canal da sua célula e assina a própria célula + vizinhas. A mesma infraestrutura serve, trocando a chave do canal.</p>` }
    ],
    diagram: {
      height: 520,
      nodes: {
        mobA: { type: 'mobile', label: 'Usuário A', x: 90, y: 140, w: 140 },
        mobB: { type: 'mobile', label: 'Amigo B', x: 90, y: 420, w: 140 },
        lb: { type: 'lb', label: 'Load Balancer', x: 270, y: 270 },
        api: { type: 'web', label: 'API REST\n(amigos, perfil)', x: 480, y: 80, w: 170 },
        ws: { type: 'ws', label: 'WebSocket Servers\n(stateful)', x: 480, y: 270, w: 180 },
        userdb: { type: 'db', label: 'User DB\n(amizades)', x: 750, y: 60, w: 170 },
        loc: { type: 'cache', label: 'Redis: posição\n(TTL 10 min)', x: 750, y: 190, w: 190 },
        hist: { type: 'nosql', label: 'Histórico de\nposições', x: 750, y: 320, w: 180 },
        pubsub: { type: 'queue', label: 'Redis Pub/Sub\n(canal por usuário)', x: 480, y: 450, w: 200 },
        sd: { type: 'discovery', label: 'Service Discovery\n(anel de hash)', x: 780, y: 450, w: 190 }
      },
      steps: [
        { title: 'Duas portas de entrada', text: 'Chamadas comuns (perfil, amigos) vão por HTTP à API stateless; a posição trafega por uma conexão WebSocket persistente com um servidor stateful.', nodes: ['mobA', 'lb', 'api', 'ws'], edges: [['mobA', 'lb'], ['lb', 'api', 'HTTP'], ['lb', 'ws']] },
        { title: 'Dados de amizade', text: 'A lista de amigos fica num banco relacional. O servidor WebSocket a consulta ao inicializar a conexão do usuário.', nodes: ['userdb'], edges: [['api', 'userdb'], ['ws', 'userdb', 'amigos']] },
        { title: 'Posição com TTL', text: 'A cada ~30 s o app envia lat/lng. O servidor grava no cache com TTL: se o usuário parar de enviar, a chave expira e ele deixa de aparecer como próximo.', nodes: ['loc'], edges: [['ws', 'loc', 'lat, lng, ts']] },
        { title: 'Histórico', text: 'As posições também vão para um banco orientado a escrita (Cassandra), usado por analytics e modelos — fora do caminho crítico.', nodes: ['hist'], edges: [['ws', 'hist']] },
        { title: 'Publica no canal do usuário', text: 'A posição é publicada no canal de A no Redis Pub/Sub. Canais são baratos: cada usuário tem o seu, mesmo que ninguém esteja ouvindo.', nodes: ['pubsub'], edges: [['ws', 'pubsub', 'publica / assina', 'both']] },
        { title: 'Fan-out para os amigos', text: 'Os handlers das conexões dos amigos de A assinam o canal de A. Cada um recebe a posição, calcula a distância e só envia ao app se estiver dentro do raio.', nodes: ['mobB'], edges: [['ws', 'mobB', 'só se < 8 km', 'dashed']] },
        { title: 'Inicialização da conexão', text: 'Ao conectar, o servidor lê em lote as posições dos amigos no cache, envia as que estão próximas e assina os canais de todos eles. Adicionar ou remover amizade dispara assinar/cancelar.', relabel: { ws: 'WebSocket Servers\n(assina amigos)' } },
        { title: 'Pub/Sub em cluster', text: 'Com ~14 mi envios/s, o Pub/Sub vira um cluster (~100 nós). Um anel de hash no service discovery diz qual nó guarda cada canal. Redimensionar exige reassinaturas: faça com folga e fora do pico.', nodes: ['sd'], relabel: { pubsub: 'Cluster Pub/Sub\n(shard por canal)' }, edges: [['pubsub', 'sd', 'anel de hash']] }
      ]
    },
    tradeoffs: [
      { t: 'Redis Pub/Sub x Kafka/fila durável', d: 'Pub/Sub é leve e permite milhões de canais, mas não guarda mensagens — se o assinante estiver fora, perde a atualização. Aqui isso é aceitável, pois uma nova posição chega em 30 s.' },
      { t: 'Assinar todos os amigos x só os ativos', d: 'Assinar todos simplifica (sem rastrear quem ficou online) e canais ociosos custam só memória; a alternativa reduz memória com mais lógica de estado.' },
      { t: 'Cálculo de distância no servidor', d: 'Filtrar por raio no handler economiza banda e bateria do celular, ao custo de CPU no backend.' },
      { t: 'Cluster stateful', d: 'Pub/Sub e WebSocket guardam estado (assinaturas e conexões): escalar exige drenagem e reassinatura, então se sobre-provisiona em vez de escalar a cada minuto.' }
    ],
    interviewer: [
      { q: 'Por que não guardar a posição só no banco?', a: 'São 334 mil escritas/s e só a última posição importa para o recurso. Um cache com TTL dá baixa latência e expira usuários inativos automaticamente; o banco fica para histórico.' },
      { q: 'Como lidar com usuários com milhares de amigos?', a: 'Há limite de amizades (ex.: 5.000), e os assinantes de um canal se espalham por muitos servidores WebSocket, então a carga se distribui pelo cluster.' },
      { q: 'O que acontece se um nó do Pub/Sub cair?', a: 'O service discovery atualiza o anel e os servidores WebSocket reassinam os canais afetados no novo nó. Algumas atualizações se perdem, mas a próxima chega em segundos.' },
      { q: 'Como remover um servidor WebSocket sem derrubar usuários?', a: 'Marcá-lo como drenando no load balancer: não recebe novas conexões e as existentes migram aos poucos (reconexão do cliente) antes do desligamento.' },
      { q: 'Como mostrar pessoas próximas que não são amigas?', a: 'Canais por célula geohash: publicar no canal da própria célula e assinar a célula atual e as vizinhas.' }
    ],
    summary: [
      'WebSocket para enviar e receber posições em tempo quase real.',
      'Cache de posição com TTL; histórico em banco de escrita pesada.',
      'Redis Pub/Sub com um canal por usuário; amigos assinam.',
      'Filtro de distância no servidor antes de enviar.',
      'Pub/Sub e WebSocket são stateful: escalar com anel de hash, drenagem e folga.'
    ],
    quiz: [
      { q: 'Quantas atualizações de posição por segundo com 10 mi usuários simultâneos enviando a cada 30 s?', o: ['~3.300', '~334 mil', '~10 mi', '~30 mil'], a: 1, e: '10.000.000 ÷ 30 ≈ 333 mil por segundo.' },
      { q: 'Para que serve o TTL no cache de posição?', o: ['Compressão', 'Expirar automaticamente usuários inativos', 'Ordenar amigos', 'Criptografar a posição'], a: 1, e: 'Sem atualização no período, a chave expira e o usuário some da lista.' },
      { q: 'Qual o papel do Redis Pub/Sub no design?', o: ['Guardar o histórico permanente', 'Encaminhar a posição de um usuário a todos os amigos inscritos', 'Balancear carga HTTP', 'Gerar IDs'], a: 1, e: 'Cada usuário tem um canal; quem é amigo e está online assina.' },
      { q: 'Por que os servidores WebSocket são difíceis de escalar para baixo?', o: ['São stateless', 'Mantêm conexões persistentes que precisam ser drenadas', 'Usam SQL', 'Não usam load balancer'], a: 1, e: 'É preciso parar novas conexões e esperar as existentes migrarem.' },
      { q: 'Onde é feito o filtro “amigo está a menos de 8 km”?', o: ['No app do remetente', 'No handler do servidor WebSocket do assinante', 'No banco de histórico', 'No DNS'], a: 1, e: 'O handler recebe a posição do amigo e calcula a distância antes de enviar.' },
      { q: 'Qual é o principal gargalo do cluster de Pub/Sub?', o: ['Disco', 'CPU para o fan-out das mensagens', 'Latência do DNS', 'Tamanho das chaves'], a: 1, e: 'A memória dos canais é modesta; o envio de ~14 mi mensagens/s exige muitos nós.' }
    ],
    sims: []
  });

  /* ===================== 18. GOOGLE MAPS ===================== */
  C.push({
    id: 'google-maps',
    num: 18,
    title: 'Google Maps',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 3 (Google Maps)',
    short: 'Tiles de mapa via CDN, serviço de localização write-heavy, roteamento em grafo hierárquico por tiles, ETA com tráfego e rerota.',
    objective: 'Projetar um app de mapas para 1 bilhão de DAU com três funções: renderizar o mapa, atualizar a posição do usuário e navegar com rota e ETA que reagem ao trânsito.',
    sections: [
      { t: 'Requisitos e escopo', html: `<p>Foco em três recursos: <b>atualização de localização</b>, <b>navegação com ETA</b> e <b>renderização do mapa</b>. Não funcional: rotas corretas, renderização suave, pouco consumo de dados e bateria, alta disponibilidade. Conceitos básicos: projeção (Web Mercator achata a esfera), <b>geocoding</b> (endereço → lat/lng) e geohash para indexar regiões.</p>` },
      { t: 'Tiles do mapa', html: `<p>O mundo é cortado em imagens de 256 × 256 px em ~21 níveis de zoom; cada nível tem 4× mais tiles que o anterior (nível 0: 1 tile). O cliente só baixa os tiles visíveis no zoom atual. No zoom máximo são ~4,4 trilhões de tiles; a 100 KB cada, ~440 PB — mas ~90% é oceano, deserto ou mato, que comprime muito: na prática, algo como <b>~100 PB</b> somando todos os níveis.</p><p>Tiles são <b>pré-renderizados e estáticos</b>: servidos por CDN a partir de object storage. A URL do tile sai de (zoom, x, y) ou do geohash, calculada no próprio cliente. <b>Vector tiles</b> (dados vetoriais desenhados com WebGL) são menores e permitem zoom suave.</p>` },
      { t: 'Roteamento em grafo', html: `<p>Ruas viram um grafo (cruzamentos = nós, trechos = arestas). Um grafo mundial não cabe na memória de um algoritmo de caminho mínimo, então ele é quebrado em <b>routing tiles</b> por região geográfica, carregados sob demanda. Para viagens longas há uma <b>hierarquia</b> de três níveis: ruas locais (tiles pequenos), avenidas e rodovias (tiles grandes). Algoritmos da família A* percorrem os níveis subindo para rodovias e descendo perto do destino.</p>` },
      { t: 'Estimativas', html: `<p>Navegação média de 35 min/semana por usuário → ~5 bi min/dia. Se o GPS fosse enviado a cada segundo, seriam ~3 mi QPS; o cliente <b>agrupa posições e envia a cada 15 s</b> → <b>~200 mil QPS</b> (pico ~1 mi). Tiles: com CDN, cada usuário baixa alguns MB por dia de navegação.</p>` },
      { t: 'Serviço de localização', html: `<p>Recebe lotes de posições, grava num banco otimizado para escrita (<b>Cassandra</b>, chave <code>(user_id, timestamp)</code>) e publica num stream (<b>Kafka</b>). Vários consumidores usam esse stream: atualização de tráfego em tempo real, detecção de novas ruas, melhoria de ETA, personalização e analytics.</p>` },
      { t: 'Serviço de navegação', html: `<ol><li><b>Geocoding</b> converte origem/destino em coordenadas (banco chave-valor, ex.: Redis — muita leitura).</li><li><b>Route planner</b> pede ao <b>shortest path service</b> as k melhores rotas, calculadas só sobre a topologia (tiles do object storage, cacheados).</li><li>O <b>ETA service</b> estima o tempo de cada rota com tráfego atual e histórico (ML).</li><li>O <b>ranker</b> aplica preferências (evitar pedágio, rodovia) e ordena.</li></ol><p><b>Updaters</b> assíncronos mantêm os routing tiles e o banco de tráfego atualizados a partir do stream.</p>` },
      { t: 'ETA adaptativo e rerota', html: `<p>Durante a navegação, o trânsito muda. O sistema mantém quais usuários estão navegando em quais tiles; quando um incidente afeta um tile, recalcula ETA/rota só para os afetados e <b>empurra</b> a atualização ao app (WebSocket, mais eficiente que polling para muitos usuários ativos).</p>` }
    ],
    diagram: {
      height: 580,
      nodes: {
        mob: { type: 'mobile', label: 'App mobile', x: 85, y: 300, w: 140 },
        cdn: { type: 'cdn', label: 'CDN\n(tiles)', x: 85, y: 470, w: 140 },
        tiles: { type: 'storage', label: 'Tiles pré-\nrenderizados', x: 265, y: 535, w: 160 },
        lb: { type: 'lb', label: 'Load Balancer', x: 265, y: 300, w: 150 },
        loc: { type: 'service', label: 'Location Service', x: 460, y: 80, w: 170 },
        locdb: { type: 'nosql', label: 'Location DB\n(Cassandra)', x: 690, y: 190, w: 170 },
        kafka: { type: 'queue', label: 'Kafka\n(posições)', x: 690, y: 80, w: 170 },
        traffic: { type: 'worker', label: 'Traffic Update\nService', x: 900, y: 80, w: 160 },
        trafficDb: { type: 'nosql', label: 'Tráfego\n(atual + histórico)', x: 900, y: 200, w: 160 },
        nav: { type: 'service', label: 'Navigation Service', x: 460, y: 330, w: 170 },
        geocode: { type: 'cache', label: 'Geocoding DB\n(Redis)', x: 460, y: 450, w: 170 },
        planner: { type: 'service', label: 'Route Planner\n(+ ranker)', x: 690, y: 330, w: 170 },
        eta: { type: 'service', label: 'ETA Service\n(ML)', x: 900, y: 330, w: 160 },
        sp: { type: 'service', label: 'Shortest Path\n(A* em tiles)', x: 690, y: 460, w: 170 },
        routing: { type: 'storage', label: 'Routing tiles\n(S3 + cache)', x: 900, y: 470, w: 160 }
      },
      steps: [
        { title: 'Tiles estáticos pela CDN', text: 'O mapa é um mosaico de imagens pré-renderizadas por nível de zoom. O app calcula as URLs dos tiles visíveis e baixa da CDN, que busca no object storage em caso de miss.', nodes: ['mob', 'cdn', 'tiles'], edges: [['mob', 'cdn', 'zoom, x, y'], ['cdn', 'tiles', 'origem']] },
        { title: 'Serviços dinâmicos', text: 'O restante passa por um load balancer: posições do usuário para o Location Service e pedidos de rota para o Navigation Service.', nodes: ['lb', 'loc', 'nav'], edges: [['mob', 'lb'], ['lb', 'loc', 'lote a cada 15 s'], ['lb', 'nav']] },
        { title: 'Banco de escrita pesada', text: 'Cerca de 200 mil lotes por segundo: um banco como Cassandra, particionado por usuário e ordenado por tempo, absorve a escrita.', nodes: ['locdb'], edges: [['loc', 'locdb', 'write-heavy']] },
        { title: 'Stream de posições', text: 'As posições também vão para o Kafka. Vários consumidores independentes aproveitam o mesmo stream sem sobrecarregar o serviço de localização.', nodes: ['kafka'], edges: [['loc', 'kafka']] },
        { title: 'Tráfego em tempo real', text: 'O Traffic Update Service agrega velocidades por trecho de rua e mantém o banco de tráfego atual e histórico, insumo para o ETA.', nodes: ['traffic', 'trafficDb'], edges: [['kafka', 'traffic'], ['traffic', 'trafficDb']] },
        { title: 'Geocoding', text: 'Endereços de origem e destino viram coordenadas consultando um banco chave-valor de leitura muito alta.', nodes: ['geocode'], edges: [['nav', 'geocode', 'endereço → lat/lng']] },
        { title: 'Caminho mínimo em routing tiles', text: 'O shortest path service carrega só os tiles do grafo necessários (hierarquia: ruas locais, avenidas, rodovias) e roda uma variante de A* para devolver as k melhores rotas.', nodes: ['planner', 'sp', 'routing'], edges: [['nav', 'planner'], ['planner', 'sp', 'k rotas'], ['sp', 'routing']] },
        { title: 'ETA e ranking', text: 'Cada rota candidata recebe um ETA previsto com tráfego atual e histórico. O ranker aplica filtros do usuário (sem pedágio, sem rodovia) e escolhe a ordem final.', nodes: ['eta'], edges: [['planner', 'eta'], ['eta', 'trafficDb']] },
        { title: 'ETA adaptativo e rerota', text: 'O sistema sabe quais usuários navegam em cada tile. Quando o trânsito muda num tile, recalcula a rota só dos afetados e empurra a atualização ao app por uma conexão persistente.', remove: ['lb>nav'], relabel: { nav: 'Navigation Service\n(rerota ativa)' }, edges: [['lb', 'nav', '', 'both']] }
      ]
    },
    tradeoffs: [
      { t: 'Tiles raster x vector tiles', d: 'Imagens são simples e universais; vetores ocupam menos banda, permitem zoom contínuo e estilos dinâmicos, mas exigem renderização no cliente (WebGL).' },
      { t: 'Pré-renderizar x gerar sob demanda', d: 'Pré-renderizar ocupa muito storage mas é perfeito para CDN; gerar sob demanda economiza disco e gasta CPU a cada miss.' },
      { t: 'Enviar GPS a cada segundo x em lote', d: 'Lotes de 15 s reduzem ~15× o QPS e a bateria, com o custo de dados de tráfego um pouco menos frescos.' },
      { t: 'Grafo inteiro x routing tiles hierárquicos', d: 'O grafo mundial não cabe em memória; tiles carregados sob demanda limitam a memória, e a hierarquia evita explorar ruas locais em viagens longas.' }
    ],
    interviewer: [
      { q: 'Como o cliente sabe quais tiles baixar?', a: 'Calcula a partir do nível de zoom e da área visível os índices (x, y) ou geohashes dos tiles e monta as URLs da CDN — sem consultar o servidor. Um serviço de URL de tiles é opcional para poder mudar o esquema depois.' },
      { q: 'Por que separar shortest path de ETA?', a: 'O caminho mínimo depende só da topologia, que muda pouco e pode ser cacheada. O ETA depende do trânsito, que muda a cada minuto. Separar permite reaproveitar rotas e atualizar o ETA rapidamente.' },
      { q: 'Por que Cassandra para posições?', a: 'Escrita muito alta, acesso por usuário e tempo, consistência eventual aceitável e escala horizontal simples.' },
      { q: 'Como avisar usuários afetados por um acidente?', a: 'Manter um índice de usuários ativos por routing tile; quando um tile tem mudança relevante, recalcular só para esses usuários e enviar via WebSocket/push.' },
      { q: 'Como economizar dados no celular?', a: 'CDN com cache local de tiles, vector tiles e envio de posições em lote.' }
    ],
    summary: [
      'Mapa = tiles estáticos por zoom, servidos por CDN (vector tiles economizam banda).',
      'Posições em lote → Cassandra + Kafka para consumidores de tráfego e analytics.',
      'Roteamento: grafo de ruas em routing tiles hierárquicos + A*.',
      'Navegação: geocoding → k rotas → ETA com tráfego → ranker.',
      'ETA adaptativo: rastrear usuários por tile e empurrar rerotas.'
    ],
    quiz: [
      { q: 'Quantos tiles há no nível de zoom n (com 1 tile no nível 0)?', o: ['2n', '4^n', 'n²', '256n'], a: 1, e: 'Cada tile se divide em 4 no nível seguinte.' },
      { q: 'Por que os tiles combinam tão bem com CDN?', o: ['São dinâmicos por usuário', 'São estáticos e iguais para todos', 'Exigem autenticação forte', 'Mudam a cada segundo'], a: 1, e: 'Conteúdo estático e compartilhado é o caso ideal de cache de borda.' },
      { q: 'O que são routing tiles?', o: ['Imagens do mapa', 'Pedaços do grafo de ruas carregados sob demanda pelo algoritmo de rota', 'Caches de geocoding', 'Logs de GPS'], a: 1, e: 'Dividir o grafo permite rodar o caminho mínimo sem carregar o mundo inteiro.' },
      { q: 'Por que o cliente envia posições em lote?', o: ['Para criptografar', 'Para reduzir QPS e consumo de bateria', 'Porque o GPS só funciona a cada 15 s', 'Para usar SQL'], a: 1, e: 'Agrupar reduz drasticamente o número de requisições.' },
      { q: 'Qual componente considera o trânsito atual?', o: ['Shortest path service', 'ETA service', 'Geocoding', 'CDN'], a: 1, e: 'O caminho mínimo usa só a topologia; o ETA usa tráfego atual e histórico.' },
      { q: 'A hierarquia de routing tiles serve para:', o: ['Comprimir imagens', 'Evitar explorar ruas locais em viagens longas', 'Gerar IDs de ruas', 'Autenticar motoristas'], a: 1, e: 'Rotas longas sobem para tiles de rodovias e só descem perto da origem e do destino.' }
    ],
    sims: []
  });

  /* ===================== 19. DISTRIBUTED MESSAGE QUEUE ===================== */
  C.push({
    id: 'message-queue',
    num: 19,
    title: 'Fila de mensagens distribuída',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 4 (Distributed Message Queue)',
    short: 'Estilo Kafka: tópicos, partições, consumer groups, offsets, WAL em segmentos, replicação com ISR, níveis de ack e semânticas de entrega.',
    objective: 'Projetar uma fila de mensagens distribuída com alta vazão, retenção configurável (ex.: 2 semanas), ordem por partição, consumo repetível e entrega at-most-once, at-least-once ou exactly-once.',
    sections: [
      { t: 'Fila tradicional x log de eventos', html: `<p>Filas clássicas (RabbitMQ) removem a mensagem quando ela é consumida e mantêm pouco em memória. Plataformas de streaming (Kafka, Pulsar) guardam um <b>log</b> durante a retenção: a mesma mensagem pode ser lida por vários grupos e <b>reprocessada</b>. O design aqui segue o segundo modelo. Benefícios gerais: desacoplamento, escala independente de produtores e consumidores, absorção de picos e entrega assíncrona.</p>` },
      { t: 'Modelos e vocabulário', html: `<ul><li><b>Tópico</b>: categoria nomeada de mensagens.</li><li><b>Partição</b>: shard de um tópico; ordem garantida <i>dentro</i> da partição. Mensagens com a mesma chave vão para a mesma partição (<code>hash(key) % N</code>).</li><li><b>Offset</b>: posição da mensagem na partição.</li><li><b>Broker</b>: servidor que hospeda partições.</li><li><b>Consumer group</b>: conjunto de consumidores que dividem o tópico; cada partição é lida por <b>um</b> consumidor do grupo. Um grupo emula ponto a ponto; vários grupos emulam publish-subscribe.</li></ul>` },
      { t: 'Armazenamento: WAL em segmentos', html: `<p>Cada partição é um <b>write-ahead log</b>: só se acrescenta no fim, em arquivos de segmento; o segmento ativo recebe escritas e os antigos são apagados quando vencem a retenção. Acesso <b>sequencial</b> em disco é muito rápido (e o page cache do SO ajuda), então HDDs baratos bastam. Bancos de dados genéricos não servem: padrão write-heavy e read-heavy ao mesmo tempo, sem updates nem buscas aleatórias.</p>` },
      { t: 'Produtor e consumidor', html: `<p>O produtor tem uma camada de <b>roteamento</b> (descobre o líder da partição) e um <b>buffer</b> para enviar em lote — lotes maiores aumentam a vazão e a latência. Consumidores fazem <b>pull</b>: controlam o próprio ritmo, agrupam leituras e reprocessam quando quiserem (push sobrecarregaria consumidores lentos).</p><p><b>Rebalanceamento</b>: um broker atua como <b>coordenador</b> do grupo, recebe heartbeats e, quando um consumidor entra, sai ou para de responder, redistribui as partições. Enquanto isso o grupo pausa.</p>` },
      { t: 'Replicação e ISR', html: `<p>Cada partição tem um <b>líder</b> e seguidores em outros brokers. Produtores escrevem só no líder; seguidores puxam as novidades. As <b>ISR</b> (in-sync replicas) são as réplicas que acompanham o líder dentro de um limite de atraso. O <i>committed offset</i> só avança quando todas as ISR têm a mensagem; se o líder cai, um membro da ISR assume sem perda.</p>` },
      { t: 'Níveis de ack', html: `<ul><li><b>acks=all</b>: espera todas as ISR — mais durável, mais lento.</li><li><b>acks=1</b>: espera só o líder — perde a mensagem se ele cair antes de replicar.</li><li><b>acks=0</b>: não espera nada — máxima vazão, entrega não garantida (ex.: métricas).</li></ul>` },
      { t: 'Semânticas de entrega', html: `<ul><li><b>At-most-once</b>: produtor sem retry (acks=0) e consumidor faz <b>commit do offset antes de processar</b>. Se cair no meio, a mensagem se perde, mas nunca duplica.</li><li><b>At-least-once</b>: produtor com acks=1/all e retry; consumidor faz <b>commit depois de processar</b>. Se cair antes do commit, a mensagem é reprocessada — exige consumidor <b>idempotente</b>.</li><li><b>Exactly-once</b>: produtor idempotente (ID + número de sequência) e transações que gravam resultado e offset juntos. Mais caro; usado em pagamentos e contabilidade.</li></ul>` },
      { t: 'Coordenação e extras', html: `<p>Metadados (tópicos, partições, réplicas) e eleição de líderes ficam num serviço de coordenação (ZooKeeper ou o modo KRaft do próprio Kafka); os offsets confirmados de cada grupo ficam num <b>state storage</b> (no Kafka, um tópico interno). Extras comuns: filtro por tags, mensagens atrasadas/agendadas (tópicos temporários por atraso) e escalar adicionando partições — lembrando que isso muda o mapeamento chave → partição.</p>` }
    ],
    diagram: {
      height: 540,
      nodes: {
        prod: { type: 'service', label: 'Produtores\n(buffer + rota)', x: 95, y: 300, w: 160 },
        zk: { type: 'discovery', label: 'ZooKeeper / KRaft\n(metadados, líderes)', x: 450, y: 60, w: 200 },
        b1: { type: 'queue', label: 'Broker 1\nP0 líder', x: 300, y: 220, w: 180 },
        b2: { type: 'queue', label: 'Broker 2', x: 600, y: 220, w: 180 },
        b3: { type: 'queue', label: 'Broker 3', x: 450, y: 390, w: 180 },
        c1: { type: 'worker', label: 'Consumidor 1\n(grupo A)', x: 850, y: 200, w: 150 },
        c2: { type: 'worker', label: 'Consumidor 2\n(grupo A)', x: 850, y: 330, w: 150 },
        state: { type: 'nosql', label: 'State storage\n(offsets do grupo)', x: 650, y: 480, w: 190 }
      },
      steps: [
        { title: 'Produtor e broker', text: 'Produtores publicam mensagens (chave, valor) num tópico hospedado por brokers. Diferente de uma fila clássica, a mensagem fica retida e pode ser relida.', nodes: ['prod', 'b1'], edges: [['prod', 'b1', 'publica']] },
        { title: 'Tópico em partições', text: 'O tópico é dividido em partições espalhadas pelos brokers. A camada de roteamento do produtor escolhe a partição por hash(chave) % N: mesma chave, mesma partição, ordem preservada.', nodes: ['b2', 'b3'], relabel: { b2: 'Broker 2\nP1 líder', b3: 'Broker 3\nP2 líder' }, edges: [['prod', 'b3', 'hash(chave) % N']] },
        { title: 'Log append-only', text: 'Cada partição é um WAL em segmentos. Escrever só no fim e ler sequencialmente torna o disco rápido; segmentos vencidos pela retenção são apagados inteiros.', relabel: { b1: 'Broker 1\nP0 líder (WAL)' } },
        { title: 'Replicação e ISR', text: 'P0 tem réplicas seguidoras nos brokers 2 e 3, que puxam do líder. As réplicas em dia formam a ISR; se o líder cair, uma delas é promovida sem perda.', relabel: { b2: 'Broker 2\nP1 líder · P0 réplica', b3: 'Broker 3\nP2 líder · P0 réplica' }, edges: [['b2', 'b1', 'replica P0'], ['b3', 'b1', 'replica P0']] },
        { title: 'Níveis de ack', text: 'Com acks=all o líder só confirma ao produtor quando todas as ISR têm a mensagem. acks=1 confirma após gravar no líder; acks=0 nem espera resposta.', remove: ['prod>b1'], edges: [['prod', 'b1', 'acks=all', 'both']] },
        { title: 'Consumer group (pull)', text: 'Cada partição é atribuída a um único consumidor do grupo, que puxa do líder no seu ritmo. Mais consumidores que partições significa consumidores ociosos.', nodes: ['c1', 'c2'], edges: [['b2', 'c1', 'pull P1'], ['b3', 'c2', 'pull P2']] },
        { title: 'Offsets confirmados', text: 'O consumidor registra até onde processou. Confirmar depois de processar dá at-least-once (pode reprocessar); confirmar antes dá at-most-once (pode perder).', nodes: ['state'], edges: [['c2', 'state', 'commit offset']] },
        { title: 'Coordenação e rebalanceamento', text: 'O serviço de coordenação guarda metadados e elege líderes. O coordenador do grupo monitora heartbeats e, se um consumidor entra ou cai, redistribui as partições a partir dos offsets confirmados.', nodes: ['zk'], edges: [['zk', 'b1'], ['zk', 'b2'], ['zk', 'c1', 'rebalanceamento', 'dashed']] }
      ]
    },
    tradeoffs: [
      { t: 'Lotes maiores x latência', d: 'Agrupar mensagens no produtor, no broker e no consumidor multiplica a vazão, mas cada mensagem espera o lote encher ou o tempo limite.' },
      { t: 'acks=all x acks=1 x acks=0', d: 'Durabilidade contra latência e vazão: all sobrevive à queda do líder; 1 é um meio-termo; 0 serve para dados descartáveis como métricas.' },
      { t: 'Mais partições', d: 'Aumentam o paralelismo de consumo, mas há mais arquivos, mais eleições de líder e a ordem só vale dentro de cada partição.' },
      { t: 'Pull x push para consumidores', d: 'Pull respeita o ritmo do consumidor e facilita lotes e replays; push tem latência menor mas pode sobrecarregar consumidores lentos.' },
      { t: 'Exactly-once', d: 'Elimina duplicatas e perdas, mas exige produtor idempotente e transações, com custo em latência e complexidade.' }
    ],
    interviewer: [
      { q: 'Como garantir ordem das mensagens de um mesmo pedido?', a: 'Usar o order_id como chave: todas as mensagens dele caem na mesma partição, que é ordenada. A ordem global do tópico não é garantida.' },
      { q: 'O consumidor caiu depois de processar e antes de confirmar. O que acontece?', a: 'No rebalanceamento, outro consumidor recomeça do último offset confirmado e reprocessa essas mensagens (at-least-once). Por isso o processamento deve ser idempotente.' },
      { q: 'Por que não usar um banco de dados como armazenamento?', a: 'O padrão é escrita e leitura sequenciais em altíssima vazão, sem updates nem buscas aleatórias; um log append-only em disco é muito mais eficiente.' },
      { q: 'O que é a ISR e por que importa?', a: 'É o conjunto de réplicas sincronizadas com o líder. Mensagens só são consideradas confirmadas quando estão em todas as ISR, então qualquer uma delas pode virar líder sem perda.' },
      { q: 'Como implementar mensagens atrasadas?', a: 'Enviar para tópicos temporários por faixa de atraso e um serviço que, ao vencer o prazo, repassa ao tópico de destino.' }
    ],
    summary: [
      'Log retido (não apagado ao consumir): permite múltiplos grupos e replay.',
      'Tópico → partições → offsets; ordem só dentro da partição; chave escolhe a partição.',
      'WAL em segmentos com acesso sequencial e retenção por tempo.',
      'Replicação líder/seguidores, ISR e acks 0/1/all.',
      'Consumer groups com pull, rebalanceamento e commit de offset definindo a semântica de entrega.'
    ],
    quiz: [
      { q: 'Dentro de um consumer group, quantos consumidores leem a mesma partição ao mesmo tempo?', o: ['Todos', 'Exatamente um', 'Dois, para redundância', 'Nenhum, o broker empurra'], a: 1, e: 'Cada partição é atribuída a um único consumidor do grupo.' },
      { q: 'Commit do offset ANTES de processar resulta em:', o: ['Exactly-once', 'At-least-once', 'At-most-once', 'Ordem global'], a: 2, e: 'Se o consumidor cair durante o processamento, a mensagem já está confirmada e é perdida.' },
      { q: 'Qual configuração de ack é a mais durável?', o: ['acks=0', 'acks=1', 'acks=all', 'Não existe diferença'], a: 2, e: 'acks=all espera todas as réplicas da ISR.' },
      { q: 'Por que discos rotacionais funcionam bem numa fila estilo Kafka?', o: ['Acesso sequencial em log append-only', 'Porque não há escrita', 'Porque usam SQL', 'Porque os dados ficam só em memória'], a: 0, e: 'Leitura e escrita sequenciais aproveitam bem até HDDs baratos.' },
      { q: 'O que acontece com 3 partições e 5 consumidores no mesmo grupo?', o: ['Cada partição é lida por dois consumidores', 'Dois consumidores ficam ociosos', 'O broker cria mais partições automaticamente', 'O grupo falha'], a: 1, e: 'O paralelismo máximo de um grupo é o número de partições.' },
      { q: 'O que garante a ordem das mensagens de um mesmo usuário?', o: ['Usar o user_id como chave de partição', 'Usar acks=0', 'Ter muitos consumidores', 'Usar push'], a: 0, e: 'Mesma chave → mesma partição → ordem preservada.' }
    ],
    sims: ['message-queue']
  });

  /* ===================== 20. METRICS MONITORING & ALERTING ===================== */
  C.push({
    id: 'metrics',
    num: 20,
    title: 'Monitoramento de métricas e alertas',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 5 (Metrics Monitoring and Alerting System)',
    short: 'Séries temporais, coleta pull x push, Kafka no pipeline, agregação, downsampling, consultas e regras de alerta.',
    objective: 'Projetar um sistema interno de métricas de infraestrutura (CPU, memória, requisições, filas) para uma frota grande, com dashboards, retenção de 1 ano em resolução decrescente e alertas por vários canais.',
    sections: [
      { t: 'Escopo e escala', html: `<p>Métricas operacionais, não logs (ELK) nem tracing distribuído. 1.000 pools × 100 máquinas × ~100 métricas ≈ <b>10 milhões de séries</b>. Retenção: dados brutos por 7 dias, resolução de 1 min por 30 dias e de 1 h por 1 ano. Alertas por e-mail, telefone, PagerDuty e webhooks. Requisitos: escalável, baixa latência de consulta, confiável (não perder alertas) e flexível.</p>` },
      { t: 'Modelo de dados: série temporal', html: `<p>Uma série é identificada pelo <b>nome da métrica</b> + um conjunto de <b>labels</b> (<code>host=web-01, region=sa-east</code>) e contém pares <code>(timestamp, valor)</code>. Ex. em line protocol: <code>cpu.load host=web-01,region=sa-east 1700000000 0,62</code>. Padrão de carga: <b>escrita constante e pesada</b>; leitura em rajadas (dashboards e avaliação de alertas).</p>` },
      { t: 'Armazenamento', html: `<p>Bancos genéricos até armazenam, mas sofrem com a escrita e com consultas como “média móvel por label”. <b>Time-series DBs</b> (InfluxDB, Prometheus, OpenTSDB, Timescale) são feitos para isso: compressão específica, índices por label e linguagens próprias (PromQL, Flux). Um nó InfluxDB de 8 cores aguenta centenas de milhares de escritas/s. Mantenha labels de <b>baixa cardinalidade</b>.</p>` },
      { t: 'Pull x push', html: `<p><b>Pull</b> (Prometheus): coletores raspam um endpoint <code>/metrics</code> de cada alvo, descobertos via <b>service discovery</b> (etcd/ZooKeeper); vários coletores dividem os alvos com consistent hashing. Detecta naturalmente alvo fora do ar e evita dados falsos.</p><p><b>Push</b> (CloudWatch, Graphite): um agente em cada máquina agrega e envia a coletores atrás de um LB. Melhor para jobs de vida curta, máquinas atrás de firewall e latência baixa (UDP). Na prática, grandes empresas usam os dois.</p>` },
      { t: 'Pipeline escalável', html: `<p>Coletores escrevendo direto no TSDB perdem dados quando o banco fica lento. Colocar <b>Kafka</b> no meio desacopla coleta e armazenamento e retém dados durante falhas; particionar por nome de métrica (e label) permite agregar por partição. Consumidores de stream (Flink, Spark) processam e gravam no TSDB. Alternativa sem Kafka: TSDB em memória com escrita massiva, como o Gorilla do Facebook.</p>` },
      { t: 'Onde agregar', html: `<ul><li><b>No agente</b>: contadores simples somados antes de enviar.</li><li><b>Na ingestão</b> (stream antes do banco): grava muito menos, mas perde a precisão original e sofre com dados atrasados.</li><li><b>Na consulta</b>: sem perda, porém consultas mais lentas.</li></ul>` },
      { t: 'Consulta e espaço', html: `<p>A maioria das consultas olha as últimas ~26 horas, então dados recentes ficam “quentes” e um cache na frente do TSDB ajuda dashboards repetitivos. Para espaço: <b>delta / delta-of-delta</b> nos timestamps (intervalos quase constantes viram poucos bits), compressão de valores, <b>downsampling</b> (bruto → 1 min → 1 h) e <b>cold storage</b> para dados antigos.</p>` },
      { t: 'Alertas e visualização', html: `<p>Regras em arquivos (YAML), cacheadas. O <b>alert manager</b> consulta o query service em intervalos; se uma regra é violada pelo tempo configurado, cria um evento. Ele <b>deduplica e agrupa</b> alertas de várias instâncias, aplica controle de acesso, guarda o estado (inactive → pending → firing → resolved) num alert store e publica em Kafka para consumidores que notificam cada canal, com retry. Visualização: use algo pronto como Grafana.</p>` }
    ],
    diagram: {
      height: 580,
      nodes: {
        src: { type: 'service', label: 'Fontes de métricas\n(servidores, DBs, filas)', x: 105, y: 90, w: 190 },
        coll: { type: 'worker', label: 'Coletores\n(pull / push)', x: 330, y: 90, w: 160 },
        sd: { type: 'discovery', label: 'Service Discovery\n(etcd / ZooKeeper)', x: 330, y: 230, w: 180 },
        kafka: { type: 'queue', label: 'Kafka\n(partição por métrica)', x: 560, y: 90, w: 180 },
        cons: { type: 'worker', label: 'Consumidores\n(Flink: agregação)', x: 790, y: 90, w: 180 },
        tsdb: { type: 'nosql', label: 'Time-series DB', x: 790, y: 250, w: 190 },
        cold: { type: 'storage', label: 'Cold storage\n(downsampled)', x: 560, y: 200, w: 160 },
        query: { type: 'service', label: 'Query Service\n(+ cache)', x: 560, y: 330, w: 170 },
        viz: { type: 'client', label: 'Dashboards\n(Grafana)', x: 330, y: 380, w: 160 },
        alert: { type: 'service', label: 'Alert Manager', x: 790, y: 420, w: 170 },
        rules: { type: 'storage', label: 'Regras de alerta\n(YAML + cache)', x: 560, y: 500, w: 180 },
        channels: { type: 'external', label: 'E-mail, SMS,\nPagerDuty, webhook', x: 790, y: 530, w: 180 }
      },
      steps: [
        { title: 'Coleta', text: 'Cada alvo expõe métricas; no modelo pull, coletores raspam o endpoint /metrics em intervalos fixos. No modelo push, um agente local envia aos coletores.', nodes: ['src', 'coll'], edges: [['coll', 'src']] },
        { title: 'Descoberta de alvos', text: 'Máquinas sobem e descem o tempo todo. O service discovery informa aos coletores a lista atual de alvos; consistent hashing divide os alvos entre coletores.', nodes: ['sd'], edges: [['coll', 'sd', 'lista de alvos']] },
        { title: 'Kafka desacopla', text: 'Coletores publicam no Kafka. Se o banco ficar lento ou fora do ar, os dados esperam retidos no log em vez de se perderem.', nodes: ['kafka'], edges: [['coll', 'kafka']] },
        { title: 'Agregação em stream', text: 'Consumidores (Flink/Spark) leem por partição e podem pré-agregar (ex.: somar contadores por minuto) antes de gravar, reduzindo o volume.', nodes: ['cons'], edges: [['kafka', 'cons']] },
        { title: 'Time-series DB', text: 'Séries identificadas por nome + labels, com compressão delta-of-delta nos timestamps e índice por label. A escrita é contínua e pesada.', nodes: ['tsdb'], edges: [['cons', 'tsdb', 'escrita contínua']] },
        { title: 'Downsampling e cold storage', text: 'Depois de 7 dias, dados brutos viram médias de 1 min; depois de 30 dias, de 1 h. O que é antigo migra para armazenamento barato.', nodes: ['cold'], edges: [['tsdb', 'cold']] },
        { title: 'Consultas e dashboards', text: 'Um query service (ou a linguagem do próprio TSDB, como PromQL) atende dashboards. Um cache absorve os painéis que todos abrem ao mesmo tempo.', nodes: ['query', 'viz'], edges: [['query', 'tsdb'], ['viz', 'query']] },
        { title: 'Alertas', text: 'O alert manager carrega as regras, avalia-as periodicamente via query service, deduplica e agrupa eventos, guarda o estado e notifica os canais com retry.', nodes: ['alert', 'rules', 'channels'], edges: [['alert', 'rules', 'lê regras'], ['alert', 'query', 'avalia'], ['alert', 'channels', 'notifica']] }
      ]
    },
    tradeoffs: [
      { t: 'Pull x push', d: 'Pull facilita depuração e detecta alvo caído; push lida melhor com jobs curtos, firewalls e alta frequência. Muitas empresas usam ambos.' },
      { t: 'Agregar na ingestão x na consulta', d: 'Na ingestão grava-se muito menos, mas perde-se o dado bruto; na consulta preserva-se tudo, com leituras mais lentas.' },
      { t: 'Kafka no pipeline', d: 'Ganha-se durabilidade e desacoplamento ao custo de mais um sistema para operar; um TSDB em memória com escrita massiva é a alternativa.' },
      { t: 'Retenção x resolução', d: 'Downsampling permite guardar um ano de histórico barato, mas picos curtos desaparecem nas médias.' }
    ],
    interviewer: [
      { q: 'Por que não usar MySQL para métricas?', a: 'A carga é escrita contínua massiva e consultas analíticas por janela e label. TSDBs comprimem muito melhor, indexam labels e oferecem funções de janela nativas.' },
      { q: 'Como evitar alertas duplicados quando 100 instâncias violam a mesma regra?', a: 'O alert manager agrupa e deduplica eventos pela regra e labels antes de notificar, e mantém estado para não reenviar um alerta já disparado.' },
      { q: 'O que é cardinalidade e por que importa?', a: 'É o número de combinações distintas de labels. Labels como user_id criam milhões de séries, explodindo memória e índices do TSDB.' },
      { q: 'Como lidar com jobs batch que vivem segundos?', a: 'Push: o job envia as métricas antes de terminar (ex.: via gateway de push), já que o coletor pull pode nunca alcançá-lo.' },
      { q: 'Como reduzir espaço sem perder tendências?', a: 'Delta-of-delta e compressão, downsampling por idade e cold storage para dados antigos.' }
    ],
    summary: [
      'Série temporal = nome + labels + pares (timestamp, valor).',
      'TSDB especializado; labels de baixa cardinalidade.',
      'Coleta pull (com service discovery) ou push (agentes + LB).',
      'Kafka entre coletores e banco; agregação em stream.',
      'Downsampling e cold storage; alert manager com dedupe, estado e canais.'
    ],
    quiz: [
      { q: 'Qual o padrão típico de carga de um sistema de métricas?', o: ['Leitura pesada, escrita rara', 'Escrita constante e pesada, leitura em rajadas', 'Só leitura', 'Escrita só à noite'], a: 1, e: 'Milhões de séries são escritas continuamente; dashboards e alertas leem em picos.' },
      { q: 'Uma vantagem do modelo pull é:', o: ['Funcionar melhor com jobs de vida curta', 'Detectar facilmente quando um alvo está fora do ar', 'Atravessar firewalls com facilidade', 'Usar UDP'], a: 1, e: 'Se o scrape falha, o coletor sabe que o alvo caiu.' },
      { q: 'O que é downsampling?', o: ['Apagar todas as métricas antigas', 'Reduzir a resolução de dados antigos (ex.: 1 min → 1 h)', 'Comprimir imagens', 'Diminuir o número de coletores'], a: 1, e: 'Mantém tendências de longo prazo com muito menos espaço.' },
      { q: 'Por que colocar Kafka entre coletores e o TSDB?', o: ['Para aumentar a latência', 'Para desacoplar e não perder dados se o banco ficar indisponível', 'Para gerar dashboards', 'Para substituir o TSDB'], a: 1, e: 'O log retém os dados até o banco conseguir consumir.' },
      { q: 'O que o alert manager faz além de avaliar regras?', o: ['Apenas envia e-mails', 'Deduplica, agrupa, guarda estado e faz retry das notificações', 'Coleta métricas', 'Renderiza gráficos'], a: 1, e: 'Sem dedupe e estado, um incidente geraria centenas de alertas repetidos.' }
    ],
    sims: ['message-queue']
  });

  /* ===================== 21. AD CLICK EVENT AGGREGATION ===================== */
  C.push({
    id: 'ad-click',
    num: 21,
    title: 'Agregação de cliques em anúncios',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 6 (Ad Click Event Aggregation)',
    short: 'Streaming de cliques: janelas tumbling e sliding, event time e watermark, exactly-once, reconciliação e lambda x kappa.',
    objective: 'Agregar bilhões de cliques em anúncios por dia, respondendo em poucos minutos quantos cliques cada anúncio teve por minuto e quais são os 100 mais clicados — com exatidão suficiente para cobrança.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Consultas: contagem de cliques de um <code>ad_id</code> nos últimos M minutos; top 100 anúncios do último minuto (configurável); filtros por IP, país, usuário. Não funcional: <b>correção</b> (dados usados em cobrança e leilões RTB), lidar com eventos atrasados e duplicados, robustez a falhas, latência fim a fim de poucos minutos.</p><p>1 bi cliques/dia → ~<b>10 mil QPS</b> (pico ~50 mil). 0,1 KB por evento → ~100 GB/dia, ~3 TB/mês.</p>` },
      { t: 'Dados brutos e agregados', html: `<p>Evento bruto: <code>(ad_id, click_timestamp, user_id, ip, country)</code>. Agregado: <code>(ad_id, click_minute, filter_id, count)</code>. <b>Guarde os dois</b>: o agregado atende consultas rapidamente; o bruto é backup e permite recalcular quando há bug ou reconciliação. Banco: escrita pesada, consultas por intervalo de tempo → <b>Cassandra</b>; brutos em object storage colunar (Parquet/ORC).</p>` },
      { t: 'Arquitetura assíncrona', html: `<p>Log watcher → <b>Kafka (eventos brutos)</b> → <b>serviço de agregação</b> → <b>Kafka (resultados)</b> → database writer → banco de agregados; em paralelo, um writer grava os brutos. O serviço de agregação é um DAG estilo MapReduce: <b>map</b> (filtra e distribui por <code>ad_id</code>), <b>aggregate</b> (conta por minuto em memória) e <b>reduce</b> (junta resultados parciais, ex.: top 100 global). A segunda fila existe para poder confirmar resultado e offset de forma atômica (exactly-once).</p>` },
      { t: 'Event time x processing time', html: `<p><b>Processing time</b> (quando o servidor processa) é simples, mas eventos atrasados caem no minuto errado. <b>Event time</b> (quando o clique aconteceu) é correto — o certo para cobrança — mas exige lidar com atrasos. Uma <b>watermark</b> estende cada janela por alguns segundos para esperar retardatários: maior = mais preciso e mais lento. O que chega depois da watermark é corrigido na reconciliação.</p>` },
      { t: 'Janelas', html: `<ul><li><b>Tumbling</b>: janelas fixas que não se sobrepõem — ideal para “cliques por minuto”.</li><li><b>Sliding</b>: janela de tamanho fixo que desliza — ideal para “top 100 nos últimos M minutos”.</li><li>Também existem hopping (fixas com sobreposição) e session (separadas por inatividade).</li></ul>` },
      { t: 'Exactly-once e falhas', html: `<p>Cliques duplicados podem vir do cliente (fraude, retry) ou do servidor (agregador cai depois de enviar o resultado e antes de confirmar o offset). Solução: guardar o offset processado em storage externo e fazer <b>numa transação</b> “enviar resultado + gravar offset + confirmar ao Kafka”. Para recuperar rápido, o agregador grava <b>snapshots</b> do estado (offset + contagens + top N) periodicamente e reconstrói a partir do último.</p>` },
      { t: 'Escala e hotspots', html: `<p>Partições do Kafka por <code>ad_id</code>; agregadores escalam junto (lembrar do rebalanceamento). Anúncios muito populares viram hotspot: o gerenciador de recursos aloca nós extras e divide os eventos daquele anúncio, somando depois. Banco de agregados escala horizontalmente (Cassandra com consistent hashing).</p>` },
      { t: 'Reconciliação, lambda e kappa', html: `<p><b>Reconciliação</b>: um job batch diário reordena os brutos por event time e compara com o resultado em tempo real; divergências viram correções. <b>Lambda</b>: dois caminhos (batch + streaming) com duas bases de código. <b>Kappa</b>: um único caminho de streaming; recalcular = reprocessar os brutos pelo mesmo pipeline. O design aqui segue kappa, com reconciliação como verificação.</p>` }
    ],
    diagram: {
      height: 580,
      nodes: {
        logw: { type: 'storage', label: 'Log watcher\n(cliques)', x: 90, y: 280, w: 150 },
        k1: { type: 'queue', label: 'Kafka\n(eventos brutos)', x: 290, y: 280, w: 160 },
        agg: { type: 'worker', label: 'Aggregation Service\n(map → aggregate → reduce)', x: 520, y: 280, w: 220 },
        k2: { type: 'queue', label: 'Kafka\n(contagens)', x: 770, y: 280, w: 150 },
        raww: { type: 'worker', label: 'Raw writer', x: 290, y: 140, w: 160 },
        rawdb: { type: 'storage', label: 'Dados brutos\n(S3 / Parquet)', x: 520, y: 140, w: 170 },
        dbw: { type: 'worker', label: 'Database\nwriter', x: 770, y: 420, w: 150 },
        aggdb: { type: 'nosql', label: 'Aggregation\nDB (Cassandra)', x: 925, y: 420, w: 140 },
        query: { type: 'service', label: 'Query Service', x: 770, y: 540, w: 150 },
        dash: { type: 'client', label: 'Dashboards\n(anunciantes, RTB)', x: 520, y: 540, w: 180 },
        recon: { type: 'worker', label: 'Reconciliação\n(batch diário)', x: 925, y: 280, w: 140 }
      },
      steps: [
        { title: 'Ingestão', text: 'Os servidores de anúncios registram cliques em log; um watcher envia cada evento para o Kafka, que absorve picos de até ~50 mil eventos/s.', nodes: ['logw', 'k1'], edges: [['logw', 'k1']] },
        { title: 'Guardar o bruto', text: 'Um consumidor separado grava os eventos brutos em formato colunar. É a fonte da verdade para recalcular e reconciliar.', nodes: ['raww', 'rawdb'], edges: [['k1', 'raww'], ['raww', 'rawdb']] },
        { title: 'Agregação em DAG', text: 'Map distribui por ad_id, aggregate conta cliques por minuto em memória e reduce combina os parciais (por exemplo, o top 100 global).', nodes: ['agg'], edges: [['k1', 'agg']] },
        { title: 'Janelas e watermark', text: 'A contagem usa event time em janelas tumbling de 1 min (e sliding para o top N). A watermark segura cada janela alguns segundos extras para esperar eventos atrasados.', relabel: { agg: 'Aggregation Service\n(janela 1 min + watermark)' } },
        { title: 'Segunda fila', text: 'Os resultados vão para outro tópico. Assim é possível, numa transação, publicar o resultado e confirmar o offset de entrada: a base do exactly-once.', nodes: ['k2'], edges: [['agg', 'k2']] },
        { title: 'Persistência dos agregados', text: 'Um database writer grava (ad_id, minuto, filtro, contagem) no Cassandra, otimizado para escrita pesada e consultas por intervalo de tempo.', nodes: ['dbw', 'aggdb'], edges: [['k2', 'dbw'], ['dbw', 'aggdb']] },
        { title: 'Consulta', text: 'Dashboards de anunciantes e o leilão em tempo real consultam o query service, que lê só agregados pré-calculados.', nodes: ['query', 'dash'], edges: [['query', 'aggdb'], ['dash', 'query']] },
        { title: 'Exactly-once e snapshots', text: 'O agregador guarda offsets em storage externo e grava snapshots periódicos do estado. Se cair, outro nó retoma do snapshot e reprocessa só o trecho seguinte, sem contar duas vezes.', relabel: { agg: 'Aggregation Service\n(offsets + snapshots)' } },
        { title: 'Reconciliação diária', text: 'Um job batch recalcula as contagens a partir dos brutos ordenados por event time e compara com o tempo real, corrigindo eventos que chegaram depois da watermark.', nodes: ['recon'], edges: [['rawdb', 'recon'], ['recon', 'aggdb', 'compara']] }
      ]
    },
    tradeoffs: [
      { t: 'Event time x processing time', d: 'Event time é correto para cobrança, mas exige watermark e tratamento de atrasos; processing time é simples e impreciso quando há atrasos.' },
      { t: 'Watermark curta x longa', d: 'Curta reduz a latência e deixa mais eventos para a reconciliação; longa melhora a precisão com resultados mais demorados.' },
      { t: 'Guardar brutos x só agregados', d: 'Brutos custam storage, mas permitem recalcular após bugs e reconciliar; só agregados são baratos e irrecuperáveis.' },
      { t: 'Lambda x kappa', d: 'Lambda mantém dois pipelines (batch e stream) e duas bases de código; kappa usa um único pipeline de stream e reprocessa brutos para recalcular.' },
      { t: 'Exactly-once', d: 'Necessário quando há dinheiro envolvido, mas transações e snapshots aumentam latência e complexidade.' }
    ],
    interviewer: [
      { q: 'Qual janela usar para “top 100 dos últimos 5 minutos”?', a: 'Sliding window de 5 minutos, recalculada a cada minuto, combinando os top N parciais no reduce.' },
      { q: 'O que fazer com um clique que chega 10 minutos atrasado?', a: 'Se passou da watermark, não entra na janela em tempo real; a reconciliação diária a partir dos brutos (por event time) corrige a contagem.' },
      { q: 'Como evitar contar duas vezes após a queda de um agregador?', a: 'Gravar o offset processado externamente e, numa transação, publicar o resultado e confirmar o offset; recuperar a partir de snapshots do estado.' },
      { q: 'Como lidar com um anúncio que recebe muito mais cliques?', a: 'Detectar o hotspot e alocar mais nós de agregação para ele, dividindo os eventos e somando os parciais.' },
      { q: 'Como suportar filtros (país, dispositivo)?', a: 'Pré-definir dimensões (star schema) e agregar por (ad_id, minuto, filter_id), trocando espaço por consultas rápidas.' }
    ],
    summary: [
      'Kafka → agregação (map/aggregate/reduce) → Kafka → banco de agregados.',
      'Guardar brutos (Parquet) e agregados (Cassandra).',
      'Event time com watermark; tumbling para contagem e sliding para top N.',
      'Exactly-once: offset + resultado numa transação e snapshots para recuperar.',
      'Reconciliação diária; arquitetura kappa.'
    ],
    quiz: [
      { q: 'Qual tipo de janela calcula “cliques por minuto” sem sobreposição?', o: ['Sliding', 'Tumbling', 'Session', 'Global'], a: 1, e: 'Tumbling windows são fixas e não se sobrepõem.' },
      { q: 'Para que serve a watermark?', o: ['Criptografar eventos', 'Esperar um pouco por eventos atrasados antes de fechar a janela', 'Marcar anúncios fraudulentos', 'Dividir partições'], a: 1, e: 'Estender a janela captura retardatários, trocando latência por precisão.' },
      { q: 'Por que guardar os eventos brutos?', o: ['Não há motivo', 'Permitir recalcular e reconciliar os agregados', 'Acelerar o dashboard', 'Evitar o Kafka'], a: 1, e: 'Brutos são a fonte da verdade quando há bug ou atraso.' },
      { q: 'Qual a diferença central entre lambda e kappa?', o: ['Kappa tem dois pipelines', 'Lambda tem caminhos batch e stream separados; kappa usa um só pipeline de stream', 'Lambda não usa banco', 'Não há diferença'], a: 1, e: 'Kappa reprocessa dados históricos pelo mesmo pipeline de streaming.' },
      { q: 'Por que event time é preferível para cobrança?', o: ['É mais rápido', 'Reflete quando o clique realmente aconteceu', 'Dispensa watermark', 'Usa menos memória'], a: 1, e: 'Processing time pode jogar cliques atrasados no minuto errado.' },
      { q: 'O que torna possível o exactly-once neste design?', o: ['acks=0', 'Gravar resultado e offset atomicamente, com snapshots de estado', 'Usar UDP', 'Apagar duplicatas manualmente'], a: 1, e: 'Sem atomicidade, uma queda entre publicar e confirmar causa duplicação ou perda.' }
    ],
    sims: ['message-queue']
  });

  /* ===================== 22. HOTEL RESERVATION ===================== */
  C.push({
    id: 'hotel',
    num: 22,
    title: 'Sistema de reserva de hotel',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 7 (Hotel Reservation System)',
    short: 'Consistência de inventário: double booking, idempotência, lock pessimista x otimista x constraint, cache de inventário e microsserviços.',
    objective: 'Projetar reservas para uma rede com 5.000 hotéis e 1 milhão de quartos, sem vender o mesmo quarto duas vezes (com overbooking controlado de 10%) e aguentando picos de eventos.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Ver hotel e quartos, reservar, cancelar, painel administrativo para hotéis, preços que variam por dia e <b>overbooking</b> de até 10%. Não funcional: alta concorrência em datas populares, latência moderada e, acima de tudo, <b>consistência do inventário</b>.</p><p>1 mi quartos × 70% ocupação ÷ 3 noites em média ≈ <b>240 mil reservas/dia ≈ 3 por segundo</b>. Funil: ~300 QPS vendo detalhes, ~30 QPS na página de checkout, ~3 TPS confirmando. O desafio não é volume, é <b>correção sob concorrência</b>.</p>` },
      { t: 'API e modelo de dados', html: `<p><code>POST /v1/reservations</code> com <code>hotelId, roomTypeId, startDate, endDate</code> e um <b><code>reservationId</code></b> gerado no início do checkout (chave de idempotência). Banco <b>relacional</b>: leitura predominante, transações ACID e modelo bem estruturado.</p><p>Reserva-se um <b>tipo de quarto</b>, não um quarto específico (o número sai no check-in). Tabela central: <code>room_type_inventory(hotel_id, room_type_id, date, total_inventory, total_reserved)</code> — uma linha por tipo e por dia. 5.000 hotéis × 20 tipos × 730 dias ≈ 73 mi linhas: cabe num banco, com réplicas.</p>` },
      { t: 'Serviços', html: `<p>Hotel service (dados estáticos, fortemente cacheados), rate service (preço por dia), reservation service, payment service e hotel management (admin). API gateway na frente (autenticação, rate limiting) e CDN para estáticos. Comunicação interna por RPC.</p>` },
      { t: 'Problema 1: o mesmo usuário clica duas vezes', html: `<p>Desabilitar o botão no cliente ajuda, mas não basta (o cliente pode reenviar). A API precisa ser <b>idempotente</b>: o <code>reservation_id</code>, criado ao abrir o checkout, é a chave primária da tabela de reservas. A segunda tentativa viola a <b>unique constraint</b> e simplesmente devolve a reserva existente.</p>` },
      { t: 'Problema 2: dois usuários, último quarto', html: `<p>Ambos leem <code>total_reserved</code> = 99 de 100, ambos verificam que cabe e ambos gravam — <b>double booking</b>. Três soluções:</p><ul><li><b>Lock pessimista</b> (<code>SELECT … FOR UPDATE</code>): impede a corrida, mas segura travas, arrisca deadlocks e escala mal.</li><li><b>Lock otimista</b>: coluna <code>version</code>; o update só vale se a versão não mudou (<code>WHERE version = v</code>), senão o cliente tenta de novo. Ótimo com pouca disputa; sob muita disputa, muitas falhas.</li><li><b>Constraint no banco</b>: <code>CHECK (total_inventory * 1.1 - total_reserved &gt;= 0)</code>; o banco rejeita o update que estoura. Simples, comportamento parecido com o otimista; nem todo banco suporta e a regra fica fora do código.</li></ul><p>Com ~3 TPS, otimista ou constraint são as escolhas recomendadas.</p>` },
      { t: 'Escala para picos', html: `<p>Se o sistema virar um site de viagens com 1.000× mais tráfego: <b>shardear por <code>hotel_id</code></b> (todas as consultas incluem o hotel) e colocar um <b>cache de inventário</b> (Redis, chave <code>hotel:tipo:data</code> → disponível) para filtrar a maioria das tentativas sem tocar o banco. O banco continua sendo a fonte da verdade e faz a validação final; o cache é atualizado de forma assíncrona via <b>CDC</b> (ex.: Debezium). Uma inconsistência momentânea é aceitável porque o banco barra o excesso.</p>` },
      { t: 'Microsserviços e consistência', html: `<p>Se reserva e pagamento tiverem bancos separados, uma reserva vira uma transação distribuída: <b>2PC</b> (bloqueante, sensível a falha do coordenador) ou <b>Saga</b> (passos locais com compensações, consistência eventual). Muitas empresas são pragmáticas: mantêm reserva e inventário no <b>mesmo banco relacional</b> e evitam o problema onde ele mais importa.</p>` }
    ],
    diagram: {
      height: 520,
      nodes: {
        user: { type: 'client', label: 'Hóspede', x: 85, y: 250, w: 140 },
        cdn: { type: 'cdn', label: 'CDN', x: 85, y: 420, w: 140 },
        gw: { type: 'gateway', label: 'API Gateway\n(auth, rate limit)', x: 280, y: 250, w: 170 },
        hotel: { type: 'service', label: 'Hotel Service', x: 510, y: 70, w: 170 },
        rate: { type: 'service', label: 'Rate Service\n(preço por dia)', x: 510, y: 180, w: 170 },
        res: { type: 'service', label: 'Reservation Service', x: 510, y: 300, w: 190 },
        pay: { type: 'service', label: 'Payment Service', x: 510, y: 440, w: 170 },
        hcache: { type: 'cache', label: 'Cache de hotéis', x: 760, y: 70, w: 170 },
        inv: { type: 'cache', label: 'Cache de inventário\n(Redis)', x: 780, y: 180, w: 200 },
        db: { type: 'db', label: 'Reservation DB\n(reservas + inventário)', x: 780, y: 300, w: 200 },
        cdc: { type: 'worker', label: 'CDC', x: 950, y: 240, w: 90 },
        psp: { type: 'external', label: 'Provedor de\npagamento', x: 780, y: 440, w: 170 }
      },
      steps: [
        { title: 'Borda', text: 'Páginas e imagens vêm da CDN. Chamadas de API passam por um gateway que autentica e limita a taxa, protegendo o sistema em picos de eventos.', nodes: ['user', 'cdn', 'gw'], edges: [['user', 'gw'], ['user', 'cdn', 'estáticos']] },
        { title: 'Hotéis e preços', text: 'Dados de hotel quase não mudam e são muito lidos: cache agressivo. O rate service calcula o preço de cada noite.', nodes: ['hotel', 'rate', 'hcache'], edges: [['gw', 'hotel'], ['gw', 'rate'], ['hotel', 'hcache']] },
        { title: 'Reserva e inventário', text: 'O reservation service grava a reserva e incrementa total_reserved por tipo de quarto e por dia, na mesma transação do banco relacional.', nodes: ['res', 'db'], edges: [['gw', 'res'], ['res', 'db']] },
        { title: 'Idempotência', text: 'O reservation_id nasce ao abrir o checkout e é a chave primária. Um clique duplo ou retry tenta inserir o mesmo ID e é barrado pela unique constraint, devolvendo a reserva já existente.', relabel: { res: 'Reservation Service\n(reservation_id único)' } },
        { title: 'Sem double booking', text: 'Para dois hóspedes disputando o último quarto, o update de inventário usa lock otimista (coluna version) ou uma constraint CHECK: só um vence, o outro recebe erro e tenta de novo.', relabel: { db: 'Reservation DB\n(lock otimista / CHECK)' } },
        { title: 'Pagamento', text: 'O pagamento é um serviço separado que fala com o provedor externo. Se os bancos forem separados, a consistência entre reserva e pagamento exige Saga (com compensação) ou 2PC.', nodes: ['pay', 'psp'], edges: [['res', 'pay'], ['pay', 'psp']] },
        { title: 'Cache de inventário', text: 'Em escala de site de viagens, um Redis com a disponibilidade por hotel, tipo e data filtra as tentativas sem vaga. O banco ainda faz a validação final; CDC propaga as mudanças para o cache.', nodes: ['inv', 'cdc'], edges: [['res', 'inv', 'pré-checagem'], ['db', 'cdc'], ['cdc', 'inv']] },
        { title: 'Sharding por hotel', text: 'Toda consulta inclui hotel_id, então ele é a chave de shard natural: 16 shards dividem picos de dezenas de milhares de QPS em fatias de poucos milhares.', relabel: { db: 'Reservation DB\n(shards por hotel_id)' } }
      ]
    },
    tradeoffs: [
      { t: 'Lock pessimista', d: 'Impede conflitos por construção, mas mantém linhas travadas, arrisca deadlocks e derruba a vazão sob carga.' },
      { t: 'Lock otimista', d: 'Sem travas e rápido com pouca disputa; sob disputa alta, muitas tentativas falham e precisam ser repetidas.' },
      { t: 'Constraint no banco', d: 'Mínimo de código e correção garantida pelo banco; regra fica fora do controle de versão do código e nem todo banco oferece CHECK.' },
      { t: 'Cache de inventário', d: 'Absorve picos de leitura de disponibilidade, mas pode divergir do banco por instantes — aceitável só porque o banco faz a checagem final.' },
      { t: 'Microsserviços x banco compartilhado', d: 'Bancos separados dão autonomia às equipes, mas transformam a reserva numa transação distribuída (Saga/2PC). Juntar reserva e inventário num banco simplifica a consistência.' }
    ],
    interviewer: [
      { q: 'Como evitar que um clique duplo crie duas reservas?', a: 'Gerar o reservation_id antes da confirmação e usá-lo como chave primária (chave de idempotência). O segundo insert viola a unicidade e retorna a reserva original.' },
      { q: 'Por que não usar lock pessimista?', a: 'Funciona, mas trava linhas por toda a transação, pode gerar deadlocks e limita a escala. Com baixa disputa, lock otimista ou constraint são mais leves.' },
      { q: 'Como suportar overbooking de 10%?', a: 'A checagem compara total_reserved + n com total_inventory × 1,1, seja no código com lock otimista, seja numa constraint CHECK.' },
      { q: 'O cache de inventário pode vender um quarto que não existe?', a: 'Não: ele só pré-filtra. A reserva final é validada no banco com constraint/lock otimista, que é a fonte da verdade.' },
      { q: 'Como manter reserva e pagamento consistentes em bancos diferentes?', a: 'Saga com eventos e ações compensatórias (ex.: cancelar a reserva se o pagamento falhar) ou 2PC; ou manter os dados críticos no mesmo banco.' }
    ],
    summary: [
      'Reservar por tipo de quarto; inventário por (hotel, tipo, data).',
      'Banco relacional com ACID como fonte da verdade.',
      'Idempotência via reservation_id como chave primária.',
      'Double booking: lock otimista ou constraint CHECK (pessimista escala mal).',
      'Escala: shard por hotel_id, cache de inventário via CDC; Saga/2PC se os bancos forem separados.'
    ],
    quiz: [
      { q: 'Quantas reservas por segundo, aproximadamente, para 1 mi quartos, 70% de ocupação e 3 noites em média?', o: ['~3', '~300', '~30 mil', '~3 mi'], a: 0, e: '1 mi × 0,7 ÷ 3 ≈ 233 mil reservas/dia ≈ 3 por segundo.' },
      { q: 'O que torna a API de reserva idempotente?', o: ['Desabilitar o botão no cliente', 'Um reservation_id gerado antes e usado como chave única', 'Usar GET em vez de POST', 'Um cache Redis'], a: 1, e: 'O banco rejeita a segunda inserção com o mesmo ID.' },
      { q: 'Como funciona o lock otimista?', o: ['Trava a linha até o commit', 'Usa uma coluna de versão e falha o update se ela mudou', 'Bloqueia a tabela inteira', 'Usa uma fila'], a: 1, e: 'O update inclui WHERE version = v; se outro escreveu antes, nada é atualizado e tenta-se de novo.' },
      { q: 'Quando o lock otimista performa mal?', o: ['Com pouca disputa', 'Com muita disputa pelo mesmo registro', 'Com leituras', 'Com réplicas'], a: 1, e: 'Muitas transações falham e repetem.' },
      { q: 'Qual a melhor chave de shard para o banco de reservas?', o: ['reservation_id aleatório', 'hotel_id', 'data de check-in', 'país do hóspede'], a: 1, e: 'Todas as consultas incluem o hotel, mantendo cada operação num único shard.' },
      { q: 'Quem faz a validação final de disponibilidade quando há cache de inventário?', o: ['O cache', 'O banco de dados', 'O cliente', 'A CDN'], a: 1, e: 'O cache só pré-filtra; o banco é a fonte da verdade.' }
    ],
    sims: []
  });
})();
