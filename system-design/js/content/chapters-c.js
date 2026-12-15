/* Capítulos 8–11: Encurtador, Web Crawler, Notificações, News Feed */
(function () {
  'use strict';
  var C = window.SD_CHAPTERS = window.SD_CHAPTERS || [];

  /* ===================== 8. ENCURTADOR ===================== */
  C.push({
    id: 'encurtador',
    num: 8,
    title: 'Encurtador de URL',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 8 (Design A URL Shortener)',
    short: 'API, redirecionamento 301 x 302, hash + colisão x base62 com ID único, cache para leituras.',
    objective: 'Projetar um serviço estilo TinyURL: transformar URLs longas em aliases curtos e redirecionar rapidamente, com 100 milhões de URLs/dia.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Funcional: encurtar e redirecionar. Não funcional: alta disponibilidade, escala e tolerância a falhas. Premissas: 100 mi URLs/dia → <b>~1.160 escritas/s</b>; leitura 10:1 → <b>~11.600 leituras/s</b>. Em 10 anos: 100 mi × 365 × 10 = <b>365 bilhões</b> de registros × ~100 bytes ≈ <b>36,5 TB</b>.</p>` },
      { t: 'API', html: `<ul><li><code>POST /api/v1/data/shorten</code> com <code>{longUrl}</code> → retorna <code>shortURL</code>.</li><li><code>GET /api/v1/{shortUrl}</code> → redireciona para a URL longa.</li></ul>` },
      { t: '301 x 302', html: `<p><b>301 (Moved Permanently)</b>: o navegador cacheia; requisições seguintes nem chegam ao serviço → menos carga. <b>302 (Found / temporário)</b>: toda visita passa pelo serviço → permite <b>analytics</b> (cliques, origem). Escolha conforme a prioridade.</p>` },
      { t: 'Tamanho do hash', html: `<p>Usando <code>[0-9a-zA-Z]</code> = 62 caracteres. Precisamos de 62<sup>n</sup> ≥ 365 bilhões → <b>n = 7</b> (62<sup>7</sup> ≈ 3,5 trilhões).</p>` },
      { t: 'Abordagem 1: hash + resolução de colisão', html: `<p>Aplica-se CRC32, MD5 ou SHA-1 na URL longa e pega-se os 7 primeiros caracteres. Pode haver <b>colisão</b>: concatena-se uma string predefinida e refaz o hash até não colidir. Consultar o banco a cada tentativa é caro → um <b>Bloom filter</b> ajuda. Vantagem: não precisa de gerador de IDs; a mesma URL tende a gerar o mesmo alias.</p>` },
      { t: 'Abordagem 2: conversão para base 62', html: `<p>Um <b>gerador de IDs únicos</b> (ex.: Snowflake) gera o ID e ele é convertido para base 62 (ex.: 11157 → “2TX”). Sem colisões por construção. Desvantagens: tamanho do alias varia com o ID; o próximo alias é previsível (questão de segurança); depende de um gerador distribuído.</p>` },
      { t: 'Fluxos', html: `<p><b>Encurtar</b>: a URL longa já existe no banco? Devolve o alias existente. Senão: gera ID → base62 → salva (id, shortURL, longURL). <b>Redirecionar</b>: LB → web server → procura no cache (short→long) → se faltar, busca no banco e popula o cache → responde 301/302 com <code>Location</code>.</p>` },
      { t: 'Wrap-up', html: `<p>Rate limiter contra abuso de criação, web tier stateless, replicação e sharding do banco, analytics de cliques e disponibilidade.</p>` }
    ],
    diagram: {
      height: 480,
      nodes: {
        client: { type: 'client', label: 'Cliente', x: 90, y: 240, w: 140 },
        lb: { type: 'lb', label: 'Load Balancer', x: 290, y: 240 },
        web: { type: 'web', label: 'Web Servers', x: 500, y: 240 },
        cache: { type: 'cache', label: 'Cache\n(short → long)', x: 760, y: 110 },
        db: { type: 'db', label: 'DB\n(id, short, long)', x: 760, y: 370 },
        idgen: { type: 'idgen', label: 'Gerador de IDs\n+ base62', x: 500, y: 410, w: 170 }
      },
      steps: [
        { title: 'API de encurtar', text: 'O cliente envia a URL longa via POST e recebe o alias curto.', nodes: ['client', 'web'], edges: [['client', 'web', 'POST /shorten']] },
        { title: 'Redirecionamento', text: 'GET /{short} responde 301 (permanente, cacheado pelo navegador) ou 302 (temporário, permite analytics) com o header Location.', edges: [['web', 'client', '301/302', 'dashed']] },
        { title: 'Armazenamento', text: 'Tabela simples (id, shortURL, longURL). Índice em shortURL e em longURL para deduplicar.', nodes: ['db'], edges: [['web', 'db']] },
        { title: 'ID único + base62', text: 'Um gerador distribuído produz IDs que viram strings base62 de ~7 caracteres, sem colisões.', nodes: ['idgen'], edges: [['web', 'idgen', 'novo id']] },
        { title: 'Load balancer', text: 'Web tier stateless atrás de LB para escalar e tolerar falhas.', nodes: ['lb'], remove: ['client>web', 'web>client'], edges: [['client', 'lb'], ['lb', 'web'], ['lb', 'client', '301/302', 'dashed']] },
        { title: 'Cache', text: 'Leituras são 10× as escritas: o mapeamento short → long fica em cache e a maioria dos redirects nem toca o banco.', nodes: ['cache'], edges: [['web', 'cache', 'short→long']] }
      ]
    },
    tradeoffs: [
      { t: 'Hash + colisão x base62', d: 'Hash tem tamanho fixo e não precisa de gerador, mas exige checar colisões (Bloom filter). Base62 nunca colide, mas depende de gerador de IDs e é previsível.' },
      { t: '301 x 302', d: '301 reduz carga no servidor; 302 permite medir cliques.' },
      { t: 'Cache', d: 'Mapeamentos raramente mudam, então o cache é quase perfeito — o desafio é o tamanho do conjunto quente.' }
    ],
    interviewer: [
      { q: 'Quantos caracteres o alias precisa ter?', a: 'O menor n tal que 62^n ≥ total de URLs esperadas; para 365 bi em 10 anos, n = 7.' },
      { q: 'Como evitar que alguém enumere URLs sequenciais?', a: 'Embaralhar o ID (ex.: permutação/criptografia de formato), usar IDs não sequenciais ou adicionar caracteres aleatórios.' },
      { q: 'Como lidar com a mesma URL longa enviada duas vezes?', a: 'Consultar índice por longURL (ou hash dela) e reutilizar o alias existente.' },
      { q: 'Como contar cliques?', a: 'Usar 302 e registrar eventos em fila/stream para processamento assíncrono de analytics.' }
    ],
    summary: [
      '~1.160 escritas/s, ~11.600 leituras/s, ~36,5 TB em 10 anos.',
      '7 caracteres base62 bastam.',
      'Base62 sobre ID único evita colisões; hash precisa resolvê-las.',
      '301 para desempenho, 302 para analytics.',
      'Cache short→long resolve a maior parte das leituras.'
    ],
    quiz: [
      { q: 'Qual código de redirecionamento facilita analytics de cliques?', o: ['301', '302', '404', '500'], a: 1, e: 'Com 302 o navegador não guarda o redirecionamento; cada clique passa pelo serviço.' },
      { q: 'Qual o menor tamanho base62 que cobre ~365 bilhões de URLs?', o: ['5', '6', '7', '10'], a: 2, e: '62^6 ≈ 56,8 bi (insuficiente); 62^7 ≈ 3,5 tri.' },
      { q: 'Qual a principal desvantagem da abordagem hash + colisão?', o: ['IDs previsíveis', 'Precisa verificar colisões (consultas ao banco ou Bloom filter)', 'Não funciona com 7 caracteres', 'Exige NTP'], a: 1, e: 'Cortar o hash para 7 caracteres torna colisões possíveis; cada candidato precisa ser verificado.' },
      { q: 'Por que o cache é tão eficaz neste sistema?', o: ['Porque as URLs são grandes', 'Porque é leitura-intensivo e os mapeamentos raramente mudam', 'Porque o banco é NoSQL', 'Porque usa 302'], a: 1, e: 'Dados imutáveis e muito lidos são o caso ideal para cache.' },
      { q: 'Converter 61 para base62 (0-9, a-z, A-Z) resulta em:', o: ['“Z”', '“z”', '“10”', '“9”'], a: 0, e: '0-9 = 0..9, a-z = 10..35, A-Z = 36..61. Logo 61 = “Z”.' }
    ],
    sims: ['url-shortener', 'snowflake']
  });

  /* ===================== 9. WEB CRAWLER ===================== */
  C.push({
    id: 'web-crawler',
    num: 9,
    title: 'Web Crawler',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 9 (Design A Web Crawler)',
    short: 'URL frontier com polidez e prioridade, BFS, deduplicação de conteúdo e URLs, robots.txt e armadilhas.',
    objective: 'Projetar um crawler escalável para indexação de busca: 1 bilhão de páginas/mês, robusto, educado com os sites e extensível.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Propósito: indexação para busca. 1 bi páginas/mês → <b>~400 páginas/s</b> (pico ~800). Página média de 500 KB → <b>500 TB/mês</b>; guardando 5 anos → <b>30 PB</b>. Características: escalabilidade (paralelismo), robustez (HTML ruim, servidores lentos, links maliciosos), <b>polidez</b> (não sobrecarregar sites) e extensibilidade (novos tipos de conteúdo).</p>` },
      { t: 'Componentes', html: `<ul><li><b>URLs semente</b>: ponto de partida (por país, por tema).</li><li><b>URL Frontier</b>: fila de URLs a baixar.</li><li><b>HTML Downloader</b> + <b>DNS Resolver</b> (com cache — DNS é gargalo).</li><li><b>Content Parser</b>: valida/parsa HTML.</li><li><b>Content Seen?</b>: compara hash da página para evitar duplicatas (~30% da web).</li><li><b>Content Storage</b>: disco para a maioria, memória para conteúdo popular.</li><li><b>URL Extractor</b> → <b>URL Filter</b> (extensões, blacklist) → <b>URL Seen?</b> (Bloom filter/hash table) → <b>URL Storage</b>.</li></ul>` },
      { t: 'BFS e não DFS', html: `<p>A web é um grafo; DFS pode ir fundo demais. Usa-se <b>BFS</b> (fila FIFO), mas BFS ingênuo tem dois problemas: muitos links do mesmo host disparam requisições em sequência ao mesmo servidor (<b>falta de polidez</b>), e todas as URLs têm a mesma prioridade.</p>` },
      { t: 'URL Frontier: polidez e prioridade', html: `<p><b>Polidez</b>: uma fila por host; cada worker consome de uma fila só e espera um intervalo entre downloads. <b>Prioridade</b>: um <i>prioritizer</i> calcula importância (PageRank, tráfego, frequência de atualização) e distribui em filas de prioridade; a seleção é enviesada para as filas altas. <b>Front queues</b> cuidam de prioridade; <b>back queues</b> de polidez. <b>Freshness</b>: recrawl conforme histórico de atualização. A maior parte da fila fica em disco, com buffers em memória.</p>` },
      { t: 'Downloader', html: `<p>Respeite <code>robots.txt</code> (cacheado). Otimizações: crawl distribuído, cache de DNS, localidade geográfica dos crawlers, timeout curto.</p>` },
      { t: 'Robustez e conteúdo problemático', html: `<p>Consistent hashing para distribuir carga entre downloaders, salvar estado para recuperação, tratar exceções sem derrubar o sistema. Evitar <b>spider traps</b> (URLs infinitas como <code>/foo/bar/foo/bar/...</code>) com limite de tamanho/profundidade, filtrar spam e conteúdo duplicado. Páginas renderizadas por JS exigem renderização server-side.</p>` }
    ],
    diagram: {
      height: 530,
      nodes: {
        seed: { type: 'note', label: 'URLs semente', x: 100, y: 80, w: 170 },
        frontier: { type: 'queue', label: 'URL Frontier', x: 100, y: 260, w: 180 },
        urlstore: { type: 'db', label: 'URL Storage', x: 100, y: 450, w: 170 },
        dnsr: { type: 'dns', label: 'DNS Resolver\n(com cache)', x: 340, y: 80, w: 170 },
        downloader: { type: 'worker', label: 'HTML\nDownloader', x: 340, y: 260, w: 170 },
        urlseen: { type: 'service', label: 'URL Seen?\n(Bloom filter)', x: 340, y: 450, w: 170 },
        seen: { type: 'service', label: 'Content Seen?\n(hash da página)', x: 600, y: 80, w: 180 },
        parser: { type: 'service', label: 'Content Parser', x: 600, y: 260, w: 170 },
        filter: { type: 'service', label: 'URL Filter', x: 600, y: 450, w: 170 },
        contentstore: { type: 'storage', label: 'Content Storage', x: 870, y: 80, w: 170 },
        extractor: { type: 'service', label: 'URL Extractor', x: 870, y: 260, w: 170 }
      },
      steps: [
        { title: 'Semente → frontier → download', text: 'URLs semente alimentam a frontier; o downloader resolve DNS (com cache) e baixa as páginas.', nodes: ['seed', 'frontier', 'downloader', 'dnsr'], edges: [['seed', 'frontier'], ['frontier', 'downloader'], ['downloader', 'dnsr']] },
        { title: 'Parser', text: 'Páginas malformadas são descartadas; o parser roda fora do downloader para não atrasar o download.', nodes: ['parser'], edges: [['downloader', 'parser']] },
        { title: 'Conteúdo duplicado', text: 'Comparar o hash da página evita guardar a mesma página de novo (~30% da web é duplicada).', nodes: ['seen', 'contentstore'], edges: [['parser', 'seen'], ['seen', 'contentstore', 'novo']] },
        { title: 'Extrair e filtrar URLs', text: 'Links da página são extraídos e normalizados (relativo → absoluto); o filtro remove extensões, blacklist e armadilhas.', nodes: ['extractor', 'filter'], edges: [['seen', 'extractor'], ['extractor', 'filter']] },
        { title: 'URL já vista? → volta à frontier', text: 'URLs novas vão para storage e para a frontier, fechando o ciclo BFS.', nodes: ['urlseen', 'urlstore'], edges: [['filter', 'urlseen'], ['urlseen', 'urlstore'], ['urlseen', 'frontier', 'novas']] },
        { title: 'Frontier com polidez e prioridade', text: 'Front queues (prioridade) + back queues (uma por host, com intervalo entre downloads). A maior parte fica em disco.', relabel: { frontier: 'URL Frontier\n(prioridade + host)' } }
      ]
    },
    tradeoffs: [
      { t: 'BFS x DFS', d: 'BFS explora amplamente e combina com filas; DFS pode ficar preso em sites profundos. BFS precisa de polidez e prioridade.' },
      { t: 'Memória x disco na frontier', d: 'Centenas de milhões de URLs não cabem em memória; buffers em memória com persistência em disco equilibram custo e velocidade.' },
      { t: 'Bloom filter', d: 'Pouca memória para “já vi essa URL?”, mas falsos positivos fazem pular algumas URLs novas.' }
    ],
    interviewer: [
      { q: 'Como evitar sobrecarregar um site?', a: 'Uma fila por host consumida por um único worker com atraso entre downloads e respeito ao robots.txt.' },
      { q: 'Como detectar páginas duplicadas?', a: 'Comparando hashes/fingerprints do conteúdo (ou simhash para quase-duplicatas), não a página inteira caractere a caractere.' },
      { q: 'O que é uma spider trap?', a: 'Estrutura que gera infinitas URLs (calendários, diretórios recursivos). Mitiga-se com tamanho máximo de URL, limite de profundidade e filtros manuais.' }
    ],
    summary: [
      'Fluxo: seed → frontier → downloader → parser → dedupe → storage → extrator → filtro → URL seen → frontier.',
      'BFS com polidez (filas por host) e prioridade (front queues).',
      'Cache de DNS e crawlers distribuídos geograficamente.',
      'Deduplicação de conteúdo e URLs; cuidado com spider traps.'
    ],
    quiz: [
      { q: 'Como o URL Frontier garante polidez?', o: ['Baixando tudo em paralelo', 'Usando uma fila por host com um worker e atraso entre downloads', 'Ignorando robots.txt', 'Usando DFS'], a: 1, e: 'Assim nunca há rajadas de requisições ao mesmo servidor.' },
      { q: 'Por que fazer cache de DNS no crawler?', o: ['DNS é gratuito', 'Resolução DNS é lenta e síncrona em muitas bibliotecas — vira gargalo', 'Para segurança', 'Para comprimir HTML'], a: 1, e: 'Respostas DNS podem levar dezenas a centenas de ms.' },
      { q: 'Qual estrutura é usada para “URL já vista?” com pouca memória?', o: ['Trie', 'Bloom filter', 'Heap', 'Lista ligada'], a: 1, e: 'Bloom filter responde “talvez sim / certamente não” com memória reduzida.' },
      { q: 'Aproximadamente quantas páginas por segundo para 1 bi/mês?', o: ['~40', '~400', '~4.000', '~40.000'], a: 1, e: '10^9 / (30 × 86.400) ≈ 385 ≈ 400 páginas/s.' },
      { q: 'Uma URL infinita do tipo /a/b/a/b/a/b… é um exemplo de:', o: ['Bloom filter', 'Spider trap', 'Hinted handoff', 'Sharding'], a: 1, e: 'Armadilhas que fazem o crawler girar sem fim; limite o tamanho/profundidade.' }
    ],
    sims: []
  });

  /* ===================== 10. NOTIFICAÇÕES ===================== */
  C.push({
    id: 'notificacoes',
    num: 10,
    title: 'Sistema de Notificações',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 10 (Design A Notification System)',
    short: 'Push iOS/Android, SMS e e-mail com filas por canal, workers, retry, logs, templates e preferências.',
    objective: 'Enviar milhões de notificações por dia (push, SMS e e-mail) de forma confiável, desacoplada e escalável.',
    sections: [
      { t: 'Requisitos', html: `<p>Tipos: push (iOS/Android), SMS e e-mail. Quase tempo real (alguns segundos de atraso são aceitáveis). Dispositivos: iOS, Android, desktop. Disparadas por apps clientes ou agendadas no servidor. Usuários podem fazer <b>opt-out</b>. Escala: 10 mi push mobile, 1 mi SMS e 5 mi e-mails por dia.</p>` },
      { t: 'Provedores', html: `<ul><li><b>iOS</b>: provider monta a mensagem (device token + payload) e envia ao <b>APNs</b>.</li><li><b>Android</b>: <b>FCM</b> (Firebase Cloud Messaging).</li><li><b>SMS</b>: provedores como Twilio, Nexmo.</li><li><b>E-mail</b>: próprio servidor ou serviços como SendGrid, Mailchimp (melhor entregabilidade e analytics).</li></ul>` },
      { t: 'Coleta de contatos', html: `<p>Na instalação/cadastro, a API coleta device tokens, telefone e e-mail e salva no banco: tabela <i>user</i> (e-mail, telefone) e tabela <i>device</i> (token, tipo, user_id) — um usuário pode ter vários dispositivos.</p>` },
      { t: 'Design inicial e seus problemas', html: `<p>Um único servidor de notificação chamando os provedores diretamente é <b>SPOF</b>, difícil de escalar (banco, cache e processamento juntos) e sofre com picos — processar e enviar no mesmo fluxo vira gargalo.</p>` },
      { t: 'Design melhorado', html: `<p>Banco e cache saem do servidor; servidores de notificação escaláveis atrás de LB; <b>uma fila por tipo de notificação</b> (se o provedor de SMS cair, push continua); <b>workers</b> consomem e chamam os provedores. Os servidores de notificação oferecem API interna, fazem validação, autenticação (só serviços confiáveis) e rate limiting, e buscam dados (tokens, preferências) em cache/banco.</p>` },
      { t: 'Confiabilidade', html: `<p><b>Não perder notificações</b>: persistir em um <i>notification log</i> e implementar <b>retry</b> (com backoff). <b>Exatamente uma vez?</b> Impossível garantir na prática; reduz-se duplicatas com <b>dedupe por event ID</b> antes de enviar.</p>` },
      { t: 'Funcionalidades extras', html: `<ul><li><b>Templates</b> com parâmetros para formato consistente.</li><li><b>Preferências</b> por canal (opt-in/out) checadas antes de enviar.</li><li><b>Rate limiting</b> por usuário para não irritar.</li><li><b>Segurança</b>: appKey/appSecret para a API.</li><li><b>Monitoramento</b> do tamanho das filas (escalar workers) e <b>analytics</b> de abertura/clique.</li></ul>` }
    ],
    diagram: {
      height: 560,
      nodes: {
        services: { type: 'service', label: 'Serviços\n(cobrança, envio…)', x: 95, y: 280, w: 170 },
        notif: { type: 'web', label: 'Servidores de\nnotificação', x: 310, y: 280, w: 190 },
        cache: { type: 'cache', label: 'Cache\n(usuários, tokens)', x: 310, y: 90, w: 170 },
        db: { type: 'db', label: 'DB (usuários,\ndispositivos, log)', x: 310, y: 470, w: 170 },
        qios: { type: 'queue', label: 'Fila iOS', x: 530, y: 100, w: 140 },
        qand: { type: 'queue', label: 'Fila Android', x: 530, y: 220, w: 140 },
        qsms: { type: 'queue', label: 'Fila SMS', x: 530, y: 340, w: 140 },
        qmail: { type: 'queue', label: 'Fila E-mail', x: 530, y: 460, w: 140 },
        workers: { type: 'worker', label: 'Workers', x: 720, y: 280, w: 140 },
        apns: { type: 'external', label: 'APNs', x: 910, y: 100, w: 140 },
        fcm: { type: 'external', label: 'FCM', x: 910, y: 220, w: 140 },
        twilio: { type: 'external', label: 'Twilio (SMS)', x: 910, y: 340, w: 140 },
        sendgrid: { type: 'external', label: 'SendGrid', x: 910, y: 460, w: 140 }
      },
      steps: [
        { title: 'Design inicial', text: 'Serviços chamam um servidor de notificação que fala direto com APNs, FCM, SMS e e-mail. Simples, mas SPOF e acoplado.', nodes: ['services', 'notif', 'apns', 'fcm', 'twilio', 'sendgrid'], edges: [['services', 'notif'], ['notif', 'apns'], ['notif', 'fcm'], ['notif', 'twilio'], ['notif', 'sendgrid']] },
        { title: 'Cache e banco separados', text: 'Dados de usuário, tokens de dispositivo e preferências ficam em banco + cache compartilhados.', nodes: ['cache', 'db'], edges: [['notif', 'cache'], ['notif', 'db']] },
        { title: 'Filas por canal + workers', text: 'O servidor só valida e enfileira. Uma fila por canal isola falhas; workers fazem as chamadas externas.', nodes: ['qios', 'qand', 'qsms', 'qmail', 'workers'], remove: ['notif>apns', 'notif>fcm', 'notif>twilio', 'notif>sendgrid'], edges: [['notif', 'qios'], ['notif', 'qand'], ['notif', 'qsms'], ['notif', 'qmail'], ['qios', 'workers'], ['qand', 'workers'], ['qsms', 'workers'], ['qmail', 'workers'], ['workers', 'apns'], ['workers', 'fcm'], ['workers', 'twilio'], ['workers', 'sendgrid']] },
        { title: 'Confiabilidade', text: 'Workers registram cada envio no log; falhas voltam para a fila com retry e backoff. Dedupe por event ID reduz duplicatas.', relabel: { workers: 'Workers\n(retry + dedupe)' } },
        { title: 'Controles extras', text: 'Autenticação de serviços, rate limiting por usuário, templates e checagem de opt-out antes de enfileirar.', relabel: { notif: 'Notificação: auth,\nrate limit, templates' } }
      ]
    },
    tradeoffs: [
      { t: 'Fila única x filas por canal', d: 'Filas separadas isolam falhas e permitem escalar workers por canal, ao custo de mais infraestrutura.' },
      { t: 'At-least-once x duplicatas', d: 'Retry garante entrega, mas pode duplicar; dedupe por ID mitiga.' },
      { t: 'Provedor próprio x terceiro', d: 'Terceiros (SendGrid, Twilio) dão entregabilidade e analytics, mas custam e criam dependência externa.' }
    ],
    interviewer: [
      { q: 'O que acontece se o provedor de SMS ficar fora do ar?', a: 'A fila de SMS acumula, os workers fazem retry com backoff e os outros canais seguem normalmente.' },
      { q: 'Como evitar notificações duplicadas?', a: 'Cada evento tem ID; o worker verifica se já foi enviado antes de enviar (dedupe).' },
      { q: 'Como respeitar preferências do usuário?', a: 'Tabela de configurações (user_id, canal, opt_in) consultada antes de enfileirar.' }
    ],
    summary: [
      'Push via APNs/FCM; SMS e e-mail via provedores.',
      'Servidores de notificação validam, autenticam e enfileiram.',
      'Filas por canal + workers desacoplam e absorvem picos.',
      'Log + retry para não perder; dedupe para não duplicar.',
      'Templates, preferências, rate limit e monitoramento.'
    ],
    quiz: [
      { q: 'Por que usar uma fila separada por tipo de notificação?', o: ['Para economizar memória', 'Para que a falha de um provedor não afete os outros canais', 'Porque APNs exige', 'Para ordenar alfabeticamente'], a: 1, e: 'Isolamento de falhas e escala independente.' },
      { q: 'Qual serviço entrega push para Android?', o: ['APNs', 'FCM', 'Twilio', 'SendGrid'], a: 1, e: 'Firebase Cloud Messaging.' },
      { q: 'É possível garantir entrega exatamente uma vez na prática?', o: ['Sim, sempre', 'Não; usa-se at-least-once com dedupe', 'Só com SMS', 'Só com cache'], a: 1, e: 'Sistemas distribuídos aproximam exactly-once com retentativas + deduplicação.' },
      { q: 'Onde ficam os device tokens?', o: ['No APNs', 'Em tabela de dispositivos no banco (com cache)', 'No navegador', 'Na CDN'], a: 1, e: 'Coletados na instalação/login e associados ao usuário.' },
      { q: 'Qual métrica indica que precisamos de mais workers?', o: ['Tamanho da fila crescendo', 'Número de templates', 'Uso de CDN', 'TTL do cache'], a: 0, e: 'Fila crescendo = consumo abaixo da produção.' }
    ],
    sims: []
  });

  /* ===================== 11. NEWS FEED ===================== */
  C.push({
    id: 'news-feed',
    num: 11,
    title: 'News Feed',
    ref: 'Alex Xu — System Design Interview Vol. 1, Cap. 11 (Design A News Feed System)',
    short: 'Publicação e leitura do feed, fanout on write x on read, modelo híbrido e camadas de cache.',
    objective: 'Projetar o feed de uma rede social: publicar posts e montar o feed de cada usuário com os posts dos amigos, para 10 milhões de DAU.',
    sections: [
      { t: 'Requisitos', html: `<p>Publicar posts e ver o feed dos amigos (ordem cronológica reversa, para simplificar). Até 5.000 amigos por usuário, 10 mi DAU, posts com texto, imagem e vídeo. Web e mobile.</p>` },
      { t: 'APIs', html: `<ul><li><code>POST /v1/me/feed</code> — publica (content, auth_token).</li><li><code>GET /v1/me/feed</code> — retorna o feed.</li></ul>` },
      { t: 'Publicação (feed publishing)', html: `<p>Web servers autenticam e aplicam rate limit. O <b>post service</b> persiste no banco e no cache de posts. O <b>fanout service</b> distribui o post ID para o feed dos amigos. O <b>notification service</b> avisa os amigos.</p>` },
      { t: 'Fanout on write (push)', html: `<p>O feed é pré-calculado na publicação: o post é inserido no cache de feed de cada amigo. <b>Prós</b>: leitura rápida, feed em tempo real. <b>Contras</b>: usuário com muitos amigos (celebridade) gera fanout lento e caro (<i>hotkey problem</i>); desperdício com usuários inativos.</p>` },
      { t: 'Fanout on read (pull)', html: `<p>O feed é montado só quando o usuário abre. <b>Prós</b>: nada é desperdiçado com inativos, sem hotkey. <b>Contras</b>: leitura lenta.</p>` },
      { t: 'Modelo híbrido', html: `<p>Push para a maioria dos usuários; <b>pull para celebridades</b> (os seguidores buscam os posts delas na leitura). Consistent hashing ajuda a distribuir requisições e reduzir hotkeys.</p>` },
      { t: 'Detalhes do fanout', html: `<ol><li>Buscar IDs dos amigos no <b>graph DB</b>.</li><li>Filtrar via configurações (amigos silenciados, privacidade) no cache de usuários.</li><li>Enviar lista + post ID para uma <b>fila</b>.</li><li><b>Fanout workers</b> gravam <code>&lt;post_id, user_id&gt;</code> no <b>news feed cache</b> — só IDs, para economizar memória, com limite de tamanho (quase ninguém rola milhares de posts).</li></ol>` },
      { t: 'Leitura do feed e caches', html: `<p>O <b>news feed service</b> lê os post IDs do cache e <b>hidrata</b> com dados completos de usuários e posts (caches próprios); mídia vem da <b>CDN</b>. Camadas de cache: news feed, conteúdo (posts quentes), social graph, ações (likes, replies) e contadores.</p>` }
    ],
    diagram: {
      height: 560,
      nodes: {
        user: { type: 'client', label: 'Usuários', x: 90, y: 270, w: 140 },
        cdn: { type: 'cdn', label: 'CDN (mídia)', x: 90, y: 470, w: 140 },
        lb: { type: 'lb', label: 'Load Balancer', x: 270, y: 270, w: 150 },
        web: { type: 'web', label: 'Web Servers\n(auth + rate limit)', x: 460, y: 270, w: 180 },
        post: { type: 'service', label: 'Post Service', x: 660, y: 80 },
        postdb: { type: 'db', label: 'Post DB\n+ Post Cache', x: 890, y: 80, w: 150 },
        fanout: { type: 'service', label: 'Fanout Service', x: 660, y: 230, w: 170 },
        graph: { type: 'nosql', label: 'Graph DB\n(amizades)', x: 890, y: 230, w: 150 },
        mq: { type: 'queue', label: 'Fila', x: 890, y: 380, w: 150 },
        workers: { type: 'worker', label: 'Fanout Workers', x: 890, y: 510, w: 150 },
        feedcache: { type: 'cache', label: 'News Feed Cache\n<post_id, user_id>', x: 640, y: 510, w: 190 },
        feedsvc: { type: 'service', label: 'News Feed\nService', x: 420, y: 470, w: 150 },
        hcache: { type: 'cache', label: 'Caches de posts\ne usuários', x: 250, y: 515 }
      },
      steps: [
        { title: 'Publicar um post', text: 'Usuário → LB → web servers (auth, rate limit) → post service, que grava no banco e no cache de posts.', nodes: ['user', 'lb', 'web', 'post', 'postdb'], edges: [['user', 'lb'], ['lb', 'web'], ['web', 'post'], ['post', 'postdb']] },
        { title: 'Fanout service', text: 'Descobre quem são os amigos (graph DB) e filtra por configurações (silenciados, privacidade).', nodes: ['fanout', 'graph'], edges: [['web', 'fanout'], ['fanout', 'graph', 'amigos']] },
        { title: 'Fanout assíncrono', text: 'A lista de amigos + post_id vai para a fila; workers gravam o post_id no feed (em cache) de cada amigo.', nodes: ['mq', 'workers', 'feedcache'], edges: [['fanout', 'mq'], ['mq', 'workers'], ['workers', 'feedcache', 'push']] },
        { title: 'Ler o feed', text: 'O news feed service pega os IDs no cache e hidrata com posts e usuários a partir dos caches.', nodes: ['feedsvc', 'hcache'], edges: [['web', 'feedsvc', 'GET /feed'], ['feedsvc', 'feedcache', 'IDs'], ['feedsvc', 'hcache', 'hidrata', 'dashed']] },
        { title: 'CDN para mídia', text: 'Imagens e vídeos são servidos pela CDN.', nodes: ['cdn'], edges: [['user', 'cdn']] },
        { title: 'Fanout híbrido', text: 'Push para usuários comuns; para celebridades, o feed puxa os posts delas na hora da leitura.', relabel: { fanout: 'Fanout híbrido\n(pull p/ celebs)' } }
      ]
    },
    tradeoffs: [
      { t: 'Push x pull', d: 'Push: leitura rápida, escrita cara (celebridades). Pull: escrita barata, leitura lenta. Híbrido é o padrão.' },
      { t: 'Guardar IDs x objetos no feed cache', d: 'IDs economizam muita memória e evitam inconsistência, mas exigem hidratação na leitura.' },
      { t: 'Ordem cronológica x ranking', d: 'Cronológico é simples e previsível; ranking por relevância exige ML e features extras.' }
    ],
    interviewer: [
      { q: 'Como lidar com uma celebridade com 100 milhões de seguidores?', a: 'Não fazer fanout de seus posts; os seguidores puxam os posts dela na leitura e mesclam com o feed pré-calculado.' },
      { q: 'O que guardar no news feed cache?', a: 'Só <post_id, user_id>, com limite de tamanho (ex.: últimos 500), e hidratar os detalhes na leitura.' },
      { q: 'Como escalar o banco?', a: 'Réplicas de leitura, sharding (vertical/horizontal), SQL x NoSQL conforme acesso, consistência e stateless no web tier.' }
    ],
    summary: [
      'Dois fluxos: publicação e leitura do feed.',
      'Fanout on write para maioria; on read para celebridades.',
      'Fila + workers para fanout assíncrono.',
      'Feed cache guarda só IDs; hidratação via caches de posts/usuários.',
      'Mídia via CDN; várias camadas de cache.'
    ],
    quiz: [
      { q: 'Qual a principal desvantagem do fanout on write?', o: ['Leitura lenta', 'Custo alto para usuários com muitos seguidores (hotkey)', 'Não funciona com cache', 'Exige DFS'], a: 1, e: 'Um post de celebridade gera milhões de escritas.' },
      { q: 'No modelo híbrido, quem usa pull?', o: ['Usuários inativos', 'Os seguidores ao ler posts de celebridades', 'Todos', 'Ninguém'], a: 1, e: 'Posts de celebridades são buscados na leitura e mesclados.' },
      { q: 'O news feed cache armazena preferencialmente:', o: ['Posts completos com mídia', 'Pares <post_id, user_id>', 'HTML renderizado', 'Senhas'], a: 1, e: 'Economiza memória; detalhes vêm dos caches de posts e usuários.' },
      { q: 'Onde ficam as relações de amizade no design do livro?', o: ['Graph DB', 'CDN', 'Fila', 'Object storage'], a: 0, e: 'Graph DBs são naturais para consultar relações.' },
      { q: 'Vantagem do fanout on read:', o: ['Feed sempre pré-computado', 'Não desperdiça trabalho com usuários inativos', 'Leitura mais rápida', 'Elimina cache'], a: 1, e: 'O feed só é montado quando alguém de fato o abre.' }
    ],
    sims: ['cache']
  });
})();
