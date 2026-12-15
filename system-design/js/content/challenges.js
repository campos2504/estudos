/* Desafios "monte a arquitetura".
   Regras de checklist:
   - { has: 'tipo' }                 existe ao menos um nó do tipo
   - { any: ['t1','t2'] }            existe nó de algum dos tipos
   - { min: ['tipo', n] }            pelo menos n nós do tipo
   - { edge: [A, B] }                existe ligação (qualquer direção) entre um nó de tipo A e um de tipo B
                                     (A e B podem ser string ou lista de tipos) */
(function () {
  'use strict';
  var CLIENT = ['client', 'mobile'];
  var ENTRY = ['lb', 'gateway'];
  var DBS = ['db', 'nosql'];

  window.SD_CHALLENGES = [
    {
      id: 'escalar-web',
      title: 'App web para 1 milhão de usuários',
      ch: 'escalando',
      level: 'Iniciante',
      context: 'Uma startup cresceu e o servidor único não aguenta mais. Monte a arquitetura para 1 milhão de usuários.',
      functional: ['Usuários navegam em páginas com imagens e fazem login', 'Leitura de perfis e posts; escrita ocasional'],
      nonfunctional: ['Alta disponibilidade (nenhum SPOF óbvio)', 'Leitura ~10× maior que escrita', 'Estáticos rápidos no mundo todo', 'Escalar horizontalmente (web stateless)'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 2, label: 'Clientes entram por um load balancer', why: 'O LB distribui carga e remove servidores com falha — sem ele, cada web server é um SPOF.' },
        { rule: { edge: [ENTRY, 'web'] }, w: 2, label: 'LB → web servers', why: 'Web tier escalável horizontalmente atrás do LB.' },
        { rule: { edge: ['web', DBS] }, w: 2, label: 'Web servers acessam um banco', why: 'Dados persistentes em camada separada.' },
        { rule: { edge: ['db', 'replica'] }, w: 2, label: 'Banco com réplica', why: 'Alta disponibilidade + escala de leitura (leitura 10:1).' },
        { rule: { edge: ['web', 'cache'] }, w: 2, label: 'Cache para leituras', why: 'Leitura muito maior que escrita → cache reduz carga no banco.' },
        { rule: { edge: [CLIENT, 'cdn'] }, w: 1, label: 'CDN para estáticos', why: 'Imagens/JS/CSS servidos perto do usuário.' },
        { rule: { any: ['nosql', 'cache'] }, w: 1, label: 'Sessões em store compartilhado', why: 'Web stateless exige sessão fora da memória do servidor.' },
        { rule: { has: 'monitor' }, w: 1, label: 'Logs e métricas', why: 'Em escala, observabilidade é obrigatória.' }
      ],
      reference: {
        height: 460,
        nodes: {
          c: { type: 'client', label: 'Usuários', x: 90, y: 220, w: 140 },
          cdn: { type: 'cdn', label: 'CDN', x: 90, y: 400, w: 140 },
          lb: { type: 'lb', label: 'Load Balancer', x: 290, y: 220 },
          w: { type: 'web', label: 'Web Servers\n(stateless)', x: 490, y: 220 },
          s: { type: 'nosql', label: 'Sessões', x: 490, y: 70 },
          ca: { type: 'cache', label: 'Cache', x: 700, y: 70 },
          db: { type: 'db', label: 'DB Primário', x: 700, y: 220 },
          r: { type: 'replica', label: 'Réplicas', x: 900, y: 220, w: 150 },
          m: { type: 'monitor', label: 'Logs & Métricas', x: 490, y: 400 }
        },
        edges: [['c', 'lb'], ['c', 'cdn'], ['lb', 'w'], ['w', 's'], ['w', 'ca'], ['w', 'db'], ['db', 'r'], ['w', 'm', '', 'dashed']]
      }
    },
    {
      id: 'encurtador',
      title: 'Encurtador de URL',
      ch: 'encurtador',
      level: 'Iniciante',
      context: 'Construa um serviço como o TinyURL.',
      functional: ['Gerar alias curto para uma URL longa', 'Redirecionar o alias para a URL original'],
      nonfunctional: ['100 milhões de URLs criadas por dia', 'Leitura 10:1 em relação à escrita', 'Aliases sem colisão', 'Alta disponibilidade e baixa latência', 'Evitar abuso na criação'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 2, label: 'Entrada via load balancer', why: 'Web tier stateless e redundante.' },
        { rule: { edge: [ENTRY, 'web'] }, w: 1, label: 'LB → web servers', why: 'Servidores de aplicação escaláveis.' },
        { rule: { edge: ['web', DBS] }, w: 2, label: 'Banco com o mapeamento short → long', why: 'Persistência de ~365 bi registros em 10 anos.' },
        { rule: { edge: ['web', 'cache'] }, w: 3, label: 'Cache short → long', why: 'Leitura 10:1 e dados imutáveis → cache resolve a maioria dos redirects.' },
        { rule: { edge: ['web', 'idgen'] }, w: 2, label: 'Gerador de IDs (base62)', why: 'Evita colisões por construção.' },
        { rule: { any: ['replica'] }, w: 1, label: 'Réplica do banco', why: 'Alta disponibilidade e leitura.' },
        { rule: { any: ['ratelimiter', 'gateway'] }, w: 1, label: 'Rate limiter', why: 'Impede abuso na criação de URLs.' }
      ],
      reference: {
        height: 430,
        nodes: {
          c: { type: 'client', label: 'Cliente', x: 90, y: 200, w: 140 },
          rl: { type: 'ratelimiter', label: 'Rate Limiter', x: 280, y: 70 },
          lb: { type: 'lb', label: 'Load Balancer', x: 280, y: 200 },
          w: { type: 'web', label: 'Web Servers', x: 490, y: 200 },
          id: { type: 'idgen', label: 'Gerador de IDs\n+ base62', x: 490, y: 360 },
          ca: { type: 'cache', label: 'Cache\nshort → long', x: 720, y: 80 },
          db: { type: 'db', label: 'DB URLs', x: 720, y: 240 },
          r: { type: 'replica', label: 'Réplica', x: 900, y: 360, w: 150 }
        },
        edges: [['c', 'lb'], ['lb', 'rl', '', 'dashed'], ['lb', 'w'], ['w', 'id'], ['w', 'ca'], ['w', 'db'], ['db', 'r']]
      }
    },
    {
      id: 'chat',
      title: 'Chat 1:1 e em grupo',
      ch: 'chat',
      level: 'Intermediário',
      context: 'Projete um app de mensagens para 50 milhões de DAU.',
      functional: ['Mensagens 1:1 e grupos pequenos', 'Indicador online/offline', 'Histórico permanente', 'Notificação quando offline'],
      nonfunctional: ['Baixa latência (tempo real)', 'Vários dispositivos por usuário', 'Mensagens ordenadas'],
      checks: [
        { rule: { edge: [CLIENT, 'ws'] }, w: 3, label: 'Clientes conectados por WebSocket', why: 'Tempo real bidirecional sem polling.' },
        { rule: { edge: [CLIENT, ENTRY] }, w: 1, label: 'APIs stateless atrás de LB', why: 'Login, cadastro e perfil via HTTP comum.' },
        { rule: { has: 'discovery' }, w: 1, label: 'Service discovery', why: 'Escolhe o chat server ideal para cada cliente.' },
        { rule: { edge: ['ws', 'queue'] }, w: 2, label: 'Fila de sincronização entre chat servers', why: 'Remetente e destinatário podem estar em servidores diferentes.' },
        { rule: { any: ['nosql'] }, w: 2, label: 'KV store para histórico', why: 'Volume enorme, acesso a dados recentes, escala horizontal.' },
        { rule: { has: 'idgen' }, w: 1, label: 'IDs ordenáveis de mensagem', why: 'Ordenação confiável e sincronização multi-dispositivo.' },
        { rule: { has: 'presence' }, w: 2, label: 'Presence servers', why: 'Indicador online com heartbeat.' },
        { rule: { any: ['push'] }, w: 1, label: 'Push para usuários offline', why: 'APNs/FCM quando o destinatário não está conectado.' }
      ],
      reference: {
        height: 470,
        nodes: {
          a: { type: 'mobile', label: 'Usuário A', x: 90, y: 150, w: 140 },
          b: { type: 'mobile', label: 'Usuário B', x: 90, y: 370, w: 140 },
          lb: { type: 'lb', label: 'Load Balancer', x: 300, y: 60 },
          api: { type: 'web', label: 'API Servers', x: 520, y: 60 },
          d: { type: 'discovery', label: 'Service Discovery', x: 780, y: 60, w: 180 },
          c1: { type: 'ws', label: 'Chat Servers', x: 320, y: 260 },
          id: { type: 'idgen', label: 'Gerador de IDs', x: 560, y: 180 },
          q: { type: 'queue', label: 'Fila de sync', x: 560, y: 330 },
          kv: { type: 'nosql', label: 'KV Store', x: 800, y: 250 },
          p: { type: 'presence', label: 'Presence', x: 320, y: 420 },
          push: { type: 'push', label: 'Push', x: 800, y: 410 }
        },
        edges: [['a', 'lb'], ['lb', 'api'], ['api', 'd'], ['a', 'c1', '', 'both'], ['b', 'c1', '', 'both'], ['c1', 'id'], ['c1', 'q'], ['q', 'kv'], ['q', 'push', 'offline', 'dashed'], ['b', 'p', 'heartbeat']]
      }
    },
    {
      id: 'news-feed',
      title: 'News Feed',
      ch: 'news-feed',
      level: 'Intermediário',
      context: 'Feed de rede social com 10 milhões de DAU e até 5.000 amigos por usuário.',
      functional: ['Publicar posts com texto e mídia', 'Ver o feed com posts dos amigos'],
      nonfunctional: ['Feed carrega rápido', 'Publicação não pode travar com muitos seguidores', 'Mídia servida globalmente'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 1, label: 'Entrada via LB', why: 'Web tier escalável.' },
        { rule: { edge: [ENTRY, 'web'] }, w: 1, label: 'LB → web servers', why: 'Autenticação e rate limit na borda.' },
        { rule: { any: DBS }, w: 1, label: 'Banco de posts', why: 'Persistência dos posts.' },
        { rule: { has: 'graph' }, w: 2, label: 'Graph DB de amizades', why: 'O fanout precisa da lista de amigos.' },
        { rule: { edge: ['queue', 'worker'] }, w: 3, label: 'Fanout assíncrono (fila + workers)', why: 'Publicar não espera escrever em milhares de feeds.' },
        { rule: { edge: ['worker', 'cache'] }, w: 2, label: 'Workers gravam no feed cache', why: 'Feed pré-computado (fanout on write).' },
        { rule: { edge: ['web', 'cache'] }, w: 1, label: 'Leitura do feed via cache', why: 'Feed rápido a partir de IDs em memória.' },
        { rule: { edge: [CLIENT, 'cdn'] }, w: 1, label: 'CDN para mídia', why: 'Imagens e vídeos perto do usuário.' }
      ],
      reference: {
        height: 470,
        nodes: {
          u: { type: 'client', label: 'Usuários', x: 90, y: 220, w: 140 },
          cdn: { type: 'cdn', label: 'CDN', x: 90, y: 400, w: 140 },
          lb: { type: 'lb', label: 'Load Balancer', x: 280, y: 220 },
          w: { type: 'web', label: 'Web Servers', x: 480, y: 220 },
          p: { type: 'db', label: 'Post DB', x: 700, y: 70 },
          g: { type: 'graph', label: 'Graph DB', x: 900, y: 70, w: 150 },
          q: { type: 'queue', label: 'Fila de fanout', x: 700, y: 220 },
          wk: { type: 'worker', label: 'Fanout Workers', x: 900, y: 220, w: 160 },
          fc: { type: 'cache', label: 'News Feed Cache', x: 700, y: 390, w: 170 }
        },
        edges: [['u', 'lb'], ['u', 'cdn'], ['lb', 'w'], ['w', 'p'], ['w', 'q'], ['q', 'wk'], ['wk', 'g', 'amigos'], ['wk', 'fc'], ['w', 'fc', 'lê feed']]
      }
    },
    {
      id: 'notificacoes',
      title: 'Sistema de notificações',
      ch: 'notificacoes',
      level: 'Intermediário',
      context: 'Envie push, SMS e e-mail para milhões de usuários por dia.',
      functional: ['Push iOS/Android, SMS e e-mail', 'Disparo por outros serviços internos', 'Opt-out por canal'],
      nonfunctional: ['Não perder notificações', 'Falha de um provedor não afeta os outros', 'Absorver picos', 'Evitar spam ao usuário'],
      checks: [
        { rule: { edge: ['service', ['web', 'gateway', 'lb']] }, w: 1, label: 'Serviços internos chamam os servidores de notificação', why: 'API interna, autenticada.' },
        { rule: { min: ['queue', 2] }, w: 3, label: 'Filas separadas por canal', why: 'Isolamento de falhas entre push, SMS e e-mail.' },
        { rule: { edge: ['queue', 'worker'] }, w: 2, label: 'Workers consomem as filas', why: 'Escala independente e retry.' },
        { rule: { edge: ['worker', ['external', 'push']] }, w: 2, label: 'Workers chamam provedores (APNs/FCM/SMS/e-mail)', why: 'Envio efetivo via terceiros.' },
        { rule: { any: DBS }, w: 1, label: 'Banco (tokens, preferências, log)', why: 'Log permite retry e auditoria; preferências permitem opt-out.' },
        { rule: { has: 'cache' }, w: 1, label: 'Cache de usuários/tokens', why: 'Evita bater no banco a cada notificação.' },
        { rule: { any: ['ratelimiter', 'gateway'] }, w: 1, label: 'Rate limiting por usuário', why: 'Evita bombardear usuários.' }
      ],
      reference: {
        height: 470,
        nodes: {
          s: { type: 'service', label: 'Serviços internos', x: 95, y: 230, w: 170 },
          n: { type: 'web', label: 'Servidores de\nnotificação', x: 300, y: 230, w: 170 },
          rl: { type: 'ratelimiter', label: 'Rate Limiter', x: 300, y: 70 },
          ca: { type: 'cache', label: 'Cache', x: 300, y: 400 },
          db: { type: 'db', label: 'DB + log', x: 95, y: 400, w: 150 },
          q1: { type: 'queue', label: 'Fila push', x: 520, y: 110, w: 140 },
          q2: { type: 'queue', label: 'Fila SMS', x: 520, y: 230, w: 140 },
          q3: { type: 'queue', label: 'Fila e-mail', x: 520, y: 350, w: 140 },
          wk: { type: 'worker', label: 'Workers', x: 710, y: 230, w: 140 },
          p: { type: 'push', label: 'APNs / FCM', x: 900, y: 110, w: 150 },
          e: { type: 'external', label: 'SMS / E-mail', x: 900, y: 350, w: 150 }
        },
        edges: [['s', 'n'], ['n', 'rl', '', 'dashed'], ['n', 'ca'], ['ca', 'db', '', 'dashed'], ['n', 'q1'], ['n', 'q2'], ['n', 'q3'], ['q1', 'wk'], ['q2', 'wk'], ['q3', 'wk'], ['wk', 'p'], ['wk', 'e']]
      }
    },
    {
      id: 'web-crawler',
      title: 'Web crawler',
      ch: 'web-crawler',
      level: 'Intermediário',
      context: 'Crawler para indexação de busca: 1 bilhão de páginas por mês.',
      functional: ['Baixar páginas a partir de URLs semente', 'Extrair links e continuar', 'Guardar o HTML'],
      nonfunctional: ['Polidez com os sites', 'Evitar duplicatas', 'Robustez a páginas ruins', 'Escala (~400 páginas/s)'],
      checks: [
        { rule: { edge: ['queue', 'worker'] }, w: 3, label: 'URL frontier (fila) alimenta downloaders', why: 'BFS com filas por host garante polidez.' },
        { rule: { edge: ['worker', 'dns'] }, w: 2, label: 'Resolver DNS (com cache)', why: 'DNS é gargalo clássico do crawler.' },
        { rule: { edge: ['worker', ['service', 'storage']] }, w: 1, label: 'Downloader entrega para parser/armazenamento', why: 'Separar download de parsing.' },
        { rule: { has: 'storage' }, w: 2, label: 'Content storage', why: 'Petabytes de HTML → object storage/disco.' },
        { rule: { any: DBS }, w: 1, label: 'URL storage', why: 'Registro das URLs visitadas.' },
        { rule: { min: ['service', 2] }, w: 2, label: 'Parser + deduplicação (content/URL seen)', why: 'Evitar processar conteúdo e URLs repetidos.' },
        { rule: { edge: ['service', 'queue'] }, w: 1, label: 'Novas URLs voltam para a frontier', why: 'Fecha o ciclo BFS.' }
      ],
      reference: {
        height: 430,
        nodes: {
          f: { type: 'queue', label: 'URL Frontier', x: 100, y: 200, w: 170 },
          d: { type: 'worker', label: 'Downloaders', x: 330, y: 200 },
          dns: { type: 'dns', label: 'DNS Resolver', x: 330, y: 60 },
          p: { type: 'service', label: 'Parser +\nContent Seen?', x: 570, y: 200, w: 170 },
          st: { type: 'storage', label: 'Content Storage', x: 830, y: 200, w: 170 },
          x: { type: 'service', label: 'Extractor + Filter\n+ URL Seen?', x: 570, y: 360, w: 190 },
          db: { type: 'nosql', label: 'URL Storage', x: 330, y: 360 }
        },
        edges: [['f', 'd'], ['d', 'dns'], ['d', 'p'], ['p', 'st'], ['p', 'x'], ['x', 'db'], ['x', 'f', 'novas URLs']]
      }
    },
    {
      id: 'youtube',
      title: 'Plataforma de vídeo',
      ch: 'youtube',
      level: 'Avançado',
      context: 'Upload e streaming de vídeos para 5 milhões de DAU.',
      functional: ['Upload de vídeos de até 1 GB', 'Assistir em várias resoluções', 'Metadados (título, views)'],
      nonfunctional: ['Streaming suave no mundo todo', 'Upload confiável', 'Custo controlado'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 1, label: 'API via LB', why: 'Metadados, feed e autorização.' },
        { rule: { edge: ['web', DBS] }, w: 1, label: 'Banco de metadados', why: 'Título, tamanho, URLs, views.' },
        { rule: { edge: [CLIENT, 'storage'] }, w: 2, label: 'Upload direto ao object storage', why: 'URL pré-assinada evita passar GBs pelos API servers.' },
        { rule: { edge: ['storage', 'worker'] }, w: 3, label: 'Transcodificação', why: 'Várias resoluções/formatos e bitrate adaptativo.' },
        { rule: { edge: [CLIENT, 'cdn'] }, w: 3, label: 'Streaming via CDN', why: 'Vídeo perto do usuário.' },
        { rule: { has: 'queue' }, w: 1, label: 'Fila entre etapas', why: 'Desacopla transcodificação e atualização de metadados.' },
        { rule: { has: 'cache' }, w: 1, label: 'Cache de metadados', why: 'Leitura de metadados é muito frequente.' }
      ],
      reference: {
        height: 470,
        nodes: {
          u: { type: 'client', label: 'Usuário', x: 90, y: 230, w: 140 },
          lb: { type: 'lb', label: 'Load Balancer', x: 290, y: 90 },
          api: { type: 'web', label: 'API Servers', x: 500, y: 90 },
          ca: { type: 'cache', label: 'Metadata Cache', x: 730, y: 40, w: 170 },
          db: { type: 'db', label: 'Metadata DB', x: 730, y: 140, w: 170 },
          o: { type: 'storage', label: 'Original Storage', x: 290, y: 330, w: 170 },
          t: { type: 'worker', label: 'Transcoding', x: 500, y: 330 },
          q: { type: 'queue', label: 'Completion Queue', x: 730, y: 260, w: 170 },
          ts: { type: 'storage', label: 'Transcoded', x: 730, y: 400, w: 170 },
          cdn: { type: 'cdn', label: 'CDN', x: 90, y: 420, w: 130 }
        },
        edges: [['u', 'lb'], ['lb', 'api'], ['api', 'ca'], ['api', 'db'], ['u', 'o', 'upload'], ['o', 't'], ['t', 'q'], ['q', 'db', '', 'dashed'], ['t', 'ts'], ['ts', 'cdn'], ['u', 'cdn', 'streaming', 'dashed']]
      }
    },
    {
      id: 'google-drive',
      title: 'Armazenamento e sync de arquivos',
      ch: 'google-drive',
      level: 'Avançado',
      context: 'Um Google Drive/Dropbox para 10 milhões de DAU.',
      functional: ['Upload/download de arquivos até 10 GB', 'Sincronizar entre dispositivos', 'Histórico de versões', 'Notificar mudanças'],
      nonfunctional: ['Nunca perder dados', 'Economizar banda (sync só do que mudou)', 'Consistência forte de metadados'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 1, label: 'API via LB', why: 'Metadados e autenticação.' },
        { rule: { edge: [CLIENT, 'block'] }, w: 3, label: 'Block servers (chunking, compressão, criptografia)', why: 'Permite delta sync e deduplicação.' },
        { rule: { edge: ['block', 'storage'] }, w: 2, label: 'Blocos no cloud storage', why: 'Durável e replicado entre regiões.' },
        { rule: { edge: ['web', 'db'] }, w: 2, label: 'Metadados em banco relacional', why: 'Consistência forte (ACID).' },
        { rule: { has: 'cache' }, w: 1, label: 'Cache de metadados', why: 'Leituras frequentes; invalidado em escrita.' },
        { rule: { any: ['service', 'ws'] }, w: 2, label: 'Serviço de notificação (long polling)', why: 'Avisar os outros dispositivos sobre mudanças.' },
        { rule: { has: 'queue' }, w: 1, label: 'Fila de backup offline', why: 'Mudanças pendentes para clientes desconectados.' }
      ],
      reference: {
        height: 450,
        nodes: {
          u: { type: 'client', label: 'Usuário', x: 90, y: 220, w: 140 },
          lb: { type: 'lb', label: 'Load Balancer', x: 290, y: 100 },
          api: { type: 'web', label: 'API Servers', x: 500, y: 100 },
          ca: { type: 'cache', label: 'Metadata Cache', x: 740, y: 40, w: 170 },
          db: { type: 'db', label: 'Metadata DB', x: 740, y: 150, w: 170 },
          b: { type: 'block', label: 'Block Servers', x: 290, y: 360 },
          s3: { type: 'storage', label: 'Cloud Storage', x: 520, y: 360 },
          n: { type: 'service', label: 'Notificação\n(long polling)', x: 740, y: 270, w: 170 },
          q: { type: 'queue', label: 'Fila offline', x: 740, y: 390, w: 170 }
        },
        edges: [['u', 'lb'], ['lb', 'api'], ['api', 'ca'], ['api', 'db'], ['u', 'b', 'blocos'], ['b', 's3'], ['api', 'n'], ['n', 'u', '', 'dashed'], ['n', 'q']]
      }
    },
    {
      id: 'autocomplete',
      title: 'Autocomplete de busca',
      ch: 'autocomplete',
      level: 'Intermediário',
      context: 'Sugestões top-5 enquanto o usuário digita, para 10 milhões de DAU.',
      functional: ['Retornar as 5 consultas mais populares para o prefixo', 'Atualizar popularidade com o tempo'],
      nonfunctional: ['Resposta < 100 ms', '~24 mil QPS', 'Remover sugestões impróprias'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 1, label: 'Entrada via LB', why: 'API escalável.' },
        { rule: { edge: ['web', 'cache'] }, w: 3, label: 'Trie em cache (memória)', why: 'Consulta O(1) com top-k por nó.' },
        { rule: { edge: ['cache', DBS] }, w: 2, label: 'Trie DB persistente', why: 'Snapshot para recarregar o cache.' },
        { rule: { has: 'storage' }, w: 1, label: 'Logs de busca', why: 'Fonte de dados para frequências.' },
        { rule: { has: 'worker' }, w: 2, label: 'Agregadores/workers', why: 'Reconstroem a trie periodicamente fora do caminho da consulta.' },
        { rule: { edge: ['worker', DBS] }, w: 1, label: 'Workers gravam a trie', why: 'Atualização semanal/batch.' }
      ],
      reference: {
        height: 400,
        nodes: {
          u: { type: 'client', label: 'Usuário', x: 90, y: 300, w: 140 },
          lb: { type: 'lb', label: 'Load Balancer', x: 300, y: 300 },
          api: { type: 'web', label: 'API + filtro', x: 520, y: 300 },
          tc: { type: 'cache', label: 'Trie Cache', x: 780, y: 300 },
          l: { type: 'storage', label: 'Logs de busca', x: 90, y: 90, w: 150 },
          a: { type: 'worker', label: 'Agregadores\n+ workers', x: 400, y: 90 },
          db: { type: 'nosql', label: 'Trie DB', x: 780, y: 90 }
        },
        edges: [['u', 'lb'], ['lb', 'api'], ['api', 'tc'], ['l', 'a'], ['a', 'db', 'semanal'], ['db', 'tc', 'snapshot']]
      }
    },
    {
      id: 'leaderboard',
      title: 'Leaderboard de jogo em tempo real',
      ch: 'leaderboard',
      level: 'Intermediário',
      context: 'Ranking mensal de um jogo mobile com 5 milhões de DAU, atualizado a cada partida vencida.',
      functional: ['Registrar +1 ponto por vitória', 'Mostrar o top 10', 'Mostrar a posição do jogador e seus vizinhos'],
      nonfunctional: ['Atualização em tempo real (~3 mil escritas/s no pico)', 'Impedir que o cliente forje a pontuação', 'Não perder o ranking se um nó cair'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 1, label: 'Entrada via load balancer/gateway', why: 'Serviços stateless escaláveis atrás da borda.' },
        { rule: { min: ['service', 2] }, w: 2, label: 'Game service separado do leaderboard service', why: 'Só o servidor de jogo, que conhece o resultado, pode pontuar (anti-fraude).' },
        { rule: { edge: ['service', 'cache'] }, w: 3, label: 'Leaderboard em Redis (sorted set)', why: 'ZINCRBY, ZREVRANGE e ZREVRANK em O(log n), sem varrer milhões de linhas.' },
        { rule: { edge: ['cache', 'replica'] }, w: 2, label: 'Réplica do Redis', why: 'Failover rápido para não perder o ranking em memória.' },
        { rule: { edge: ['service', DBS] }, w: 1, label: 'Banco com histórico de partidas e perfis', why: 'Permite reconstruir o ranking e enriquecer o top 10 com nomes e avatares.' },
        { rule: { has: 'queue' }, w: 1, label: 'Fila de eventos de vitória', why: 'Desacopla o jogo do leaderboard e alimenta outros consumidores (analytics, push).' }
      ],
      reference: {
        height: 430,
        nodes: {
          p: { type: 'mobile', label: 'Jogador', x: 90, y: 230, w: 140 },
          lb: { type: 'lb', label: 'Load Balancer', x: 270, y: 230, w: 150 },
          g: { type: 'service', label: 'Game Service', x: 470, y: 100 },
          l: { type: 'service', label: 'Leaderboard\nService', x: 470, y: 340 },
          q: { type: 'queue', label: 'Kafka', x: 720, y: 60, w: 150 },
          db: { type: 'db', label: 'MySQL\n(partidas, perfis)', x: 720, y: 190, w: 160 },
          r: { type: 'cache', label: 'Redis\n(sorted set)', x: 720, y: 340 },
          rep: { type: 'replica', label: 'Réplica', x: 900, y: 340, w: 140 }
        },
        edges: [['p', 'lb'], ['lb', 'g', 'partida'], ['lb', 'l', 'top 10 / rank'], ['g', 'q', 'vitória'], ['q', 'l'], ['l', 'r', 'ZINCRBY'], ['r', 'rep'], ['l', 'db']]
      }
    },
    {
      id: 'payment',
      title: 'Sistema de pagamentos',
      ch: 'payment',
      level: 'Avançado',
      context: 'Backend de pagamentos de um marketplace: o comprador paga no checkout e o valor é repassado aos vendedores.',
      functional: ['Cobrar o comprador via cartão', 'Registrar o valor a receber de cada vendedor', 'Consultar o status de um pagamento'],
      nonfunctional: ['Nunca cobrar duas vezes (retentativas e cliques duplos)', 'Nunca perder um pagamento em andamento', 'Registros contábeis auditáveis', 'Detectar divergências com o provedor'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 1, label: 'Entrada via gateway/load balancer', why: 'Autenticação, TLS e rate limiting na borda.' },
        { rule: { edge: [ENTRY, ['service', 'web']] }, w: 1, label: 'Payment service atrás da borda', why: 'Orquestra o pagamento e guarda a idempotency key.' },
        { rule: { edge: ['service', 'db'] }, w: 2, label: 'Banco relacional para eventos e ordens', why: 'Persistir o pagamento (com status) antes de chamar o PSP; ACID e unicidade da chave.' },
        { rule: { min: ['db', 2] }, w: 2, label: 'Ledger separado (dupla entrada)', why: 'Registro contábil append-only, sempre balanceado.' },
        { rule: { edge: [['service', 'worker'], 'external'] }, w: 3, label: 'Integração com o PSP', why: 'O cartão é processado por um provedor (hosted page), com idempotency key nas chamadas.' },
        { rule: { edge: [['service', 'worker'], 'queue'] }, w: 2, label: 'Fila de retentativas e DLQ', why: 'Falhas transitórias são retentadas com backoff; as persistentes vão para análise.' },
        { rule: { has: 'worker' }, w: 1, label: 'Executor/reconciliação assíncronos', why: 'A reconciliação diária com o arquivo de liquidação é a última linha de defesa.' }
      ],
      reference: {
        height: 470,
        nodes: {
          c: { type: 'client', label: 'Comprador', x: 90, y: 220, w: 140 },
          gw: { type: 'gateway', label: 'API Gateway', x: 270, y: 220, w: 150 },
          ps: { type: 'service', label: 'Payment Service', x: 480, y: 220, w: 170 },
          pdb: { type: 'db', label: 'Payment DB', x: 480, y: 390, w: 170 },
          wallet: { type: 'db', label: 'Wallet', x: 480, y: 70, w: 170 },
          ex: { type: 'worker', label: 'Payment Executor', x: 700, y: 220, w: 160 },
          ledger: { type: 'db', label: 'Ledger', x: 700, y: 70, w: 160 },
          q: { type: 'queue', label: 'Retry + DLQ', x: 700, y: 390, w: 160 },
          psp: { type: 'external', label: 'PSP', x: 900, y: 220, w: 150 },
          rec: { type: 'worker', label: 'Reconciliação', x: 900, y: 390, w: 150 }
        },
        edges: [['c', 'gw'], ['gw', 'ps'], ['ps', 'pdb'], ['ps', 'wallet'], ['ps', 'ex'], ['ex', 'psp', 'idempotency key'], ['ex', 'ledger'], ['ex', 'q', '', 'both'], ['psp', 'rec', 'liquidação'], ['rec', 'ledger']]
      }
    },
    {
      id: 'proximity',
      title: 'Busca de lugares próximos',
      ch: 'proximity',
      level: 'Intermediário',
      context: 'Um app estilo Yelp: 100 milhões de DAU buscam restaurantes e lojas próximos; 200 milhões de negócios cadastrados.',
      functional: ['Buscar negócios num raio a partir de latitude/longitude', 'Donos cadastram e editam negócios (pode aparecer no dia seguinte)', 'Ver detalhes de um negócio'],
      nonfunctional: ['~5.000 QPS de busca, escrita rara', 'Baixa latência', 'Alta disponibilidade'],
      checks: [
        { rule: { edge: [CLIENT, ENTRY] }, w: 1, label: 'Entrada via load balancer', why: 'Roteia por caminho para serviços diferentes.' },
        { rule: { edge: [ENTRY, 'service'] }, w: 2, label: 'Serviço de busca (LBS) separado', why: 'Busca é stateless e só de leitura: escala independente do CRUD.' },
        { rule: { edge: [ENTRY, 'web'] }, w: 1, label: 'Business service para o CRUD', why: 'Escritas e detalhes têm outro perfil de carga.' },
        { rule: { edge: ['service', 'cache'] }, w: 3, label: 'Cache por geohash', why: 'geohash → IDs e id → negócio evitam ir ao banco a cada busca.' },
        { rule: { edge: ['service', ['replica', 'db']] }, w: 2, label: 'LBS lê o índice geográfico', why: 'Tabela (geohash, business_id) consultada por prefixo.' },
        { rule: { edge: ['db', 'replica'] }, w: 2, label: 'Primário + réplicas de leitura', why: 'Read-heavy: o índice é pequeno e escala com réplicas, sem sharding.' },
        { rule: { edge: ['web', 'db'] }, w: 1, label: 'Escritas no primário', why: 'Fonte da verdade dos negócios.' },
        { rule: { has: 'worker' }, w: 1, label: 'Job que reconstrói os caches', why: 'Edições entram no próximo ciclo (requisito de atualização diária).' }
      ],
      reference: {
        height: 440,
        nodes: {
          u: { type: 'mobile', label: 'Usuário', x: 90, y: 220, w: 140 },
          lb: { type: 'lb', label: 'Load Balancer', x: 280, y: 220 },
          lbs: { type: 'service', label: 'LBS (busca)', x: 490, y: 110 },
          biz: { type: 'web', label: 'Business Service', x: 490, y: 340, w: 170 },
          ca: { type: 'cache', label: 'Cache geohash', x: 740, y: 60 },
          rep: { type: 'replica', label: 'Réplicas\n(geo index)', x: 740, y: 200 },
          db: { type: 'db', label: 'DB Primário', x: 740, y: 340 },
          job: { type: 'worker', label: 'Job de sync', x: 920, y: 130, w: 140 }
        },
        edges: [['u', 'lb'], ['lb', 'lbs'], ['lb', 'biz'], ['lbs', 'ca'], ['lbs', 'rep'], ['biz', 'db'], ['db', 'rep'], ['job', 'ca'], ['job', 'rep']]
      }
    },
    {
      id: 'message-queue',
      title: 'Fila de mensagens distribuída',
      ch: 'message-queue',
      level: 'Avançado',
      context: 'Monte a plataforma de mensageria (estilo Kafka) usada por vários times: o serviço de pedidos publica eventos lidos pelos times de estoque e de analytics.',
      functional: ['Produtores publicam mensagens com chave', 'Vários grupos de consumidores leem o mesmo tópico', 'Mensagens podem ser relidas durante a retenção (2 semanas)'],
      nonfunctional: ['Alta vazão', 'Ordem por chave', 'Não perder mensagens se um broker cair', 'Escalar consumidores'],
      checks: [
        { rule: { edge: ['service', 'queue'] }, w: 2, label: 'Produtores publicam nos brokers', why: 'A camada de roteamento do produtor envia ao líder da partição.' },
        { rule: { min: ['queue', 3] }, w: 3, label: 'Vários brokers', why: 'Partições espalhadas e réplicas em máquinas diferentes.' },
        { rule: { edge: ['queue', 'queue'] }, w: 2, label: 'Replicação entre brokers', why: 'Seguidores puxam do líder; a ISR permite failover sem perda.' },
        { rule: { edge: ['queue', 'worker'] }, w: 2, label: 'Consumidores puxam das partições', why: 'Consumer groups com pull: cada partição para um consumidor do grupo.' },
        { rule: { has: 'discovery' }, w: 2, label: 'Coordenação (ZooKeeper/KRaft)', why: 'Metadados do cluster e eleição de líderes.' },
        { rule: { edge: ['worker', ['nosql', 'db']] }, w: 1, label: 'Offsets em state storage', why: 'Saber de onde retomar após falha ou rebalanceamento.' },
        { rule: { has: 'monitor' }, w: 1, label: 'Monitorar lag e ISR', why: 'Lag crescente e réplicas fora da ISR são os primeiros sinais de problema.' }
      ],
      reference: {
        height: 460,
        nodes: {
          p: { type: 'service', label: 'Produtores', x: 95, y: 230, w: 150 },
          zk: { type: 'discovery', label: 'ZooKeeper / KRaft', x: 420, y: 60, w: 190 },
          b1: { type: 'queue', label: 'Broker 1', x: 330, y: 200 },
          b2: { type: 'queue', label: 'Broker 2', x: 560, y: 200 },
          b3: { type: 'queue', label: 'Broker 3', x: 445, y: 350 },
          c1: { type: 'worker', label: 'Consumidores\n(grupo estoque)', x: 840, y: 150, w: 170 },
          c2: { type: 'worker', label: 'Consumidores\n(grupo analytics)', x: 840, y: 290, w: 170 },
          st: { type: 'nosql', label: 'Offsets', x: 650, y: 420, w: 150 },
          m: { type: 'monitor', label: 'Monitoramento\n(lag, ISR)', x: 95, y: 400 }
        },
        edges: [['p', 'b1'], ['p', 'b3'], ['b2', 'b1', 'réplica'], ['b3', 'b1', 'réplica'], ['zk', 'b1'], ['zk', 'b2'], ['b2', 'c1', 'pull'], ['b3', 'c2', 'pull'], ['c2', 'st', 'offsets'], ['m', 'b3', '', 'dashed']]
      }
    }
  ];
})();
