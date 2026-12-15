/* Modo entrevista simulada: fases, problemas e rubricas */
(function () {
  'use strict';
  window.SD_INTERVIEW = {
    phases: [
      {
        id: 'escopo', name: 'Requisitos e escopo', min: 5,
        tips: [
          'Quais são as funcionalidades principais? O que está fora do escopo?',
          'Quantos usuários (DAU/MAU)? Qual crescimento esperado?',
          'Qual a razão leitura:escrita?',
          'Requisitos não funcionais: latência, disponibilidade, consistência, durabilidade',
          'Clientes: web, mobile, ambos?',
          'Fiz uma estimativa rápida de QPS e armazenamento?'
        ]
      },
      {
        id: 'alto-nivel', name: 'Design de alto nível', min: 15,
        tips: [
          'Defini os endpoints principais da API?',
          'Desenhei o fluxo ponta a ponta (cliente → LB → serviços → dados)?',
          'Escolhi o armazenamento (SQL x NoSQL) e justifiquei?',
          'Esbocei o modelo de dados das entidades principais?',
          'Percorri um ou dois casos de uso concretos no desenho?',
          'Pedi feedback ao entrevistador antes de aprofundar?'
        ]
      },
      {
        id: 'deep-dive', name: 'Deep dive', min: 20,
        tips: [
          'Qual é o componente mais crítico/difícil deste problema?',
          'Discuti pelo menos duas alternativas e seus trade-offs?',
          'Como o sistema escala (sharding, réplicas, cache)?',
          'Onde estão os gargalos e os pontos únicos de falha?',
          'Como fica a consistência dos dados?',
          'Casos de borda: celebridades, picos, dados duplicados'
        ]
      },
      {
        id: 'wrap-up', name: 'Wrap-up', min: 5,
        tips: [
          'Recapitulei o design em 1 minuto?',
          'Falei de monitoramento, métricas e alertas?',
          'O que acontece quando um componente falha?',
          'Como escalar 10× a partir daqui?',
          'O que eu melhoraria com mais tempo?'
        ]
      }
    ],
    generic: [
      'Fiz perguntas antes de desenhar',
      'Declarei premissas e números explicitamente',
      'Comuniquei o raciocínio em voz alta o tempo todo',
      'Discuti trade-offs em vez de apresentar uma única resposta',
      'Gerenciei o tempo entre as fases',
      'Aceitei e incorporei o feedback do entrevistador'
    ],
    problems: [
      { id: 'encurtador', title: 'Projete um encurtador de URL', ch: 'encurtador', prompt: 'Projete um serviço como o bit.ly que transforma URLs longas em curtas e redireciona os acessos.', key: ['Estimativas: ~1.160 escritas/s, ~11.600 leituras/s, ~36 TB em 10 anos', 'API POST /shorten e GET /{short}', '301 x 302 e impacto em analytics', 'Tamanho do alias: 7 caracteres base62', 'Hash + colisão (Bloom filter) x base62 com ID único', 'Cache short→long para leitura 10:1', 'Rate limiter contra abuso; sharding/replicação do banco'] },
      { id: 'rate-limiter', title: 'Projete um rate limiter', ch: 'rate-limiter', prompt: 'Projete um limitador de taxa no servidor para uma API pública usada por milhões de clientes.', key: ['Onde colocar: middleware/API gateway', 'Comparou pelo menos 2 algoritmos (token bucket, sliding window…)', 'Contadores em Redis com TTL', 'Resposta 429 + headers X-Ratelimit-*', 'Regras configuráveis', 'Race condition (Lua/atomicidade) e sincronização entre instâncias', 'Fail-open x fail-closed; monitoramento'] },
      { id: 'kv-store', title: 'Projete um key-value store distribuído', ch: 'kv-store', prompt: 'Projete um armazenamento chave-valor altamente disponível como o Dynamo.', key: ['Escolha CAP justificada (AP ou CP)', 'Particionamento com consistent hashing + vnodes', 'Replicação em N nós (multi-DC)', 'Quorum N/W/R e W+R>N', 'Versionamento e vector clocks', 'Gossip, hinted handoff e Merkle trees', 'Caminhos de escrita/leitura (memtable, SSTable, Bloom)'] },
      { id: 'id-unico', title: 'Projete um gerador de IDs únicos', ch: 'id-unico', prompt: 'Gere IDs numéricos de 64 bits, únicos e ordenáveis por tempo, a 10.000+ por segundo em vários data centers.', key: ['Comparou multi-master, UUID, ticket server e Snowflake', 'Layout 1 | 41 | 5 | 5 | 12 bits', 'Época customizada e duração (~69 anos)', '4.096 IDs/ms/máquina e o que fazer ao estourar', 'Sincronização de relógio (NTP) e relógio voltando', 'Alta disponibilidade sem coordenação'] },
      { id: 'web-crawler', title: 'Projete um web crawler', ch: 'web-crawler', prompt: 'Crawler para indexar 1 bilhão de páginas por mês para um buscador.', key: ['Estimativas: ~400 páginas/s, ~500 TB/mês', 'Componentes: frontier, downloader, DNS, parser, dedupe, storage', 'BFS e por que não DFS', 'Polidez: filas por host + atraso, robots.txt', 'Prioridade e freshness', 'Dedupe de conteúdo (hash) e URLs (Bloom filter)', 'Spider traps e robustez'] },
      { id: 'notificacoes', title: 'Projete um sistema de notificações', ch: 'notificacoes', prompt: 'Envie push, SMS e e-mail disparados por vários serviços internos.', key: ['Provedores: APNs, FCM, SMS, e-mail', 'Coleta de tokens/contatos', 'Filas por canal + workers', 'Log + retry; dedupe', 'Templates, preferências/opt-out, rate limit', 'Monitoramento de filas e analytics'] },
      { id: 'news-feed', title: 'Projete o news feed', ch: 'news-feed', prompt: 'Feed de uma rede social: publicar posts e ver os posts dos amigos.', key: ['APIs de publicar e ler feed', 'Fanout on write x on read', 'Modelo híbrido para celebridades', 'Graph DB + fila + fanout workers', 'Feed cache com IDs e hidratação', 'Camadas de cache e CDN para mídia'] },
      { id: 'chat', title: 'Projete um app de chat', ch: 'chat', prompt: 'Chat 1:1 e em grupo com indicador online para 50 milhões de DAU.', key: ['Polling x long polling x WebSocket', 'Serviços stateful (chat) x stateless (API) e service discovery', 'KV store para mensagens', 'IDs de mensagem ordenáveis', 'Fluxo 1:1 e grupos (fila por destinatário)', 'Presença com heartbeat e pub/sub', 'Sync multi-dispositivo e push offline'] },
      { id: 'autocomplete', title: 'Projete o autocomplete de busca', ch: 'autocomplete', prompt: 'Sugestões top-5 enquanto o usuário digita, com resposta abaixo de 100 ms.', key: ['Estimativa ~24k QPS', 'Trie e complexidade', 'Top-k em cada nó + prefixo limitado', 'Pipeline de coleta (logs → agregação → workers)', 'Trie DB + Trie cache', 'Cache no navegador, filtro de conteúdo', 'Sharding por distribuição de prefixos'] },
      { id: 'youtube', title: 'Projete o YouTube', ch: 'youtube', prompt: 'Upload e streaming de vídeos para milhões de usuários.', key: ['Estimativas de storage e custo de CDN', 'Upload com URL pré-assinada e em partes', 'Transcodificação em DAG', 'Streaming adaptativo (DASH/HLS) via CDN', 'Fila de conclusão + metadados', 'Otimização de custo (cauda longa)', 'Tratamento de erros'] },
      { id: 'google-drive', title: 'Projete o Google Drive', ch: 'google-drive', prompt: 'Armazenamento e sincronização de arquivos entre dispositivos.', key: ['APIs de upload (resumable), download e revisões', 'Block servers: chunking, compressão, criptografia', 'Delta sync e deduplicação', 'Metadados com consistência forte', 'Long polling para notificações', 'Conflitos de sincronização', 'Cold storage e falhas'] },
      { id: 'email', title: 'Projete um serviço de e-mail', ch: 'email', prompt: 'Um Gmail para 1 bilhão de usuários: enviar, receber, organizar e buscar e-mails com anexos.', key: ['Estimativas: ~100 mil envios/s, centenas de PB/ano de metadados e anexos', 'SMTP entre servidores, IMAP/HTTPS para clientes, registro MX', 'Filas de entrada e saída com retentativa e backoff', 'Metadados em NoSQL particionado por usuário; anexos em object storage', 'Real-time servers (WebSocket) para novos e-mails', 'Anti-spam e entregabilidade: SPF, DKIM, DMARC, reputação de IP', 'Busca: Elasticsearch x índice nativo por usuário'] },
      { id: 'object-storage', title: 'Projete um object storage como o S3', ch: 'object-storage', prompt: 'Armazenamento de objetos com buckets, API REST, 100 PB/ano e durabilidade de 6 noves.', key: ['Bloco x arquivo x objeto', 'Metadata store separado do data store', 'Data routing + placement service (consenso) + data nodes', 'Objetos pequenos em arquivos append-only com tabela de mapeamento', 'Replicação x erasure coding; checksums', 'Versionamento e listagem com metadados shardeados', 'Multipart upload e garbage collection'] },
      { id: 'leaderboard', title: 'Projete um leaderboard em tempo real', ch: 'leaderboard', prompt: 'Ranking mensal de um jogo com 5 milhões de DAU: top 10 e posição de cada jogador em tempo real.', key: ['Estimativas: ~500 atualizações/s (pico ~3 mil)', 'Pontuação só via servidor (anti-fraude)', 'Por que SQL não serve para rank em tempo real', 'Redis sorted set: ZINCRBY, ZREVRANGE, ZREVRANK em O(log n)', 'Persistência: réplica, AOF, histórico em SQL', 'Sharding por faixa de pontuação (e por que não por hash)', 'Empates e alternativa NoSQL'] },
      { id: 'payment', title: 'Projete um sistema de pagamentos', ch: 'payment', prompt: 'Backend de pagamentos de um marketplace: pay-in dos compradores e pay-out aos vendedores, sem cobrança duplicada.', key: ['Pay-in x pay-out; uso de PSP e hosted payment page', 'Persistir evento antes de chamar o PSP; status por payment order', 'Idempotency key e retentativas com backoff', 'Ledger de dupla entrada e wallet', 'Reconciliação com arquivo de liquidação', 'Webhooks, pagamentos pendentes, DLQ', 'Valores como decimal, nunca float'] },
      { id: 'digital-wallet', title: 'Projete uma carteira digital', ch: 'digital-wallet', prompt: 'Transferências entre carteiras a 1 milhão de TPS, com correção transacional e auditoria completa.', key: ['Estimativa: 2 mi operações/s e número de nós', 'Saldos particionados e o problema da atomicidade', '2PC e suas limitações', 'TC/C: reserva, confirmação, cancelamento', 'Saga: compensações, coreografia x orquestração', 'Event sourcing e reprodutibilidade', 'CQRS, snapshots, mmap e Raft'] },
      { id: 'stock-exchange', title: 'Projete uma bolsa de valores', ch: 'stock-exchange', prompt: 'Bolsa eletrônica que casa ordens em tempo real com latência de microssegundos e publica dados de mercado.', key: ['Estimativas: ~43 mil ordens/s, pico ~200 mil', 'Fluxos de trading, market data e reporting', 'Order book: níveis de preço com filas FIFO, cancelamento O(1)', 'Matching por prioridade preço-tempo', 'Sequenciador e determinismo', 'Baixa latência: servidor único, mmap, single-thread, CPU pinning', 'Hot-warm, Raft e multicast de market data'] },
      { id: 'proximity', title: 'Projete um serviço de busca por proximidade', ch: 'proximity', prompt: 'Como o Yelp: encontrar restaurantes e lojas num raio a partir da posição do usuário, para 100 milhões de DAU.', key: ['Estimativa: ~5.000 QPS de busca, escrita rara', 'LBS stateless separado do Business Service', 'Índice geoespacial: geohash x quadtree x S2', 'Célula + 8 vizinhas e precisão pelo raio', 'Tabela (geohash, business_id) com réplicas de leitura', 'Cache por geohash e por business_id', 'Multi-região e filtros'] },
      { id: 'nearby-friends', title: 'Projete o recurso “amigos próximos”', ch: 'nearby-friends', prompt: 'Mostrar amigos a até 8 km com distância e horário, atualizado a cada ~30 s, para 10 milhões de usuários simultâneos.', key: ['Estimativa: ~334 mil atualizações/s e ~14 mi envios/s', 'WebSocket stateful + API REST stateless', 'Cache de posição com TTL; histórico em Cassandra', 'Redis Pub/Sub com canal por usuário', 'Filtro de distância no handler', 'Escala do Pub/Sub com anel de hash e service discovery', 'Drenagem de conexões ao escalar'] },
      { id: 'google-maps', title: 'Projete o Google Maps', ch: 'google-maps', prompt: 'Renderização do mapa, atualização de localização e navegação com ETA para 1 bilhão de DAU.', key: ['Tiles por zoom pré-renderizados via CDN (vector tiles)', 'Estimativa de storage e QPS de posições em lote', 'Location service + Cassandra + Kafka', 'Grafo de ruas em routing tiles hierárquicos', 'Geocoding, shortest path, ETA e ranker', 'Atualização de tráfego a partir do stream', 'ETA adaptativo e rerota por push'] },
      { id: 'message-queue', title: 'Projete uma fila de mensagens distribuída', ch: 'message-queue', prompt: 'Uma plataforma estilo Kafka com alta vazão, retenção de 2 semanas e semânticas de entrega configuráveis.', key: ['Fila tradicional x log retido', 'Tópicos, partições, offsets e chave de partição', 'WAL em segmentos e acesso sequencial', 'Consumer groups, pull e rebalanceamento', 'Replicação, ISR e acks 0/1/all', 'At-most-once, at-least-once e exactly-once', 'Coordenação (ZooKeeper/KRaft) e state storage de offsets'] },
      { id: 'metrics', title: 'Projete um sistema de métricas e alertas', ch: 'metrics', prompt: 'Coletar métricas de infraestrutura de uma frota grande, com dashboards, um ano de retenção e alertas por vários canais.', key: ['Escala: ~10 mi séries; retenção por resolução', 'Modelo de série temporal e TSDB', 'Pull x push e service discovery', 'Kafka entre coleta e armazenamento', 'Onde agregar (agente, ingestão, consulta)', 'Downsampling, delta-of-delta, cold storage', 'Alert manager: regras, dedupe, estado, canais'] },
      { id: 'ad-click', title: 'Projete a agregação de cliques em anúncios', ch: 'ad-click', prompt: 'Contar bilhões de cliques por anúncio por minuto e o top 100, com exatidão para cobrança.', key: ['Estimativa: ~10 mil QPS, pico ~50 mil', 'Dados brutos e agregados (Cassandra + Parquet)', 'Kafka → agregação (map/aggregate/reduce) → Kafka', 'Event time, watermark, tumbling e sliding windows', 'Exactly-once: offset + resultado atômicos, snapshots', 'Hotspots e escala por ad_id', 'Reconciliação e lambda x kappa'] },
      { id: 'hotel', title: 'Projete um sistema de reserva de hotel', ch: 'hotel', prompt: 'Reservas para 5.000 hotéis e 1 milhão de quartos, sem double booking e com overbooking de 10%.', key: ['Estimativa: ~3 reservas/s e funil de QPS', 'API com reservation_id e modelo room_type_inventory', 'Idempotência via chave única', 'Lock pessimista x otimista x constraint', 'Cache de inventário + CDC; banco como fonte da verdade', 'Sharding por hotel_id', 'Microsserviços: Saga/2PC x banco compartilhado'] }
    ]
  };
})();
