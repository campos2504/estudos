/* Capítulos 23–28 (Volume 2): E-mail distribuído, Object Storage, Leaderboard, Pagamentos, Carteira digital, Bolsa de valores */
(function () {
  'use strict';
  var C = window.SD_CHAPTERS = window.SD_CHAPTERS || [];

  /* ===================== 23. E-MAIL DISTRIBUÍDO ===================== */
  C.push({
    id: 'email',
    num: 23,
    title: 'Serviço de e-mail distribuído',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 8 (Distributed Email Service)',
    short: 'SMTP/IMAP, filas de envio e recebimento, metadados x anexos, busca, anti-spam, entregabilidade e retentativas.',
    objective: 'Projetar um serviço de e-mail na escala do Gmail/Outlook: 1 bilhão de usuários enviando, recebendo, organizando e buscando mensagens, com anexos, filtro de spam e entrega confiável.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Enviar e receber e-mails, listar por pasta, marcar como lido, buscar por remetente/assunto/corpo, threads, anti-spam e antivírus. Não funcionais: confiabilidade (nunca perder mensagem), disponibilidade, escalabilidade e baixa latência para o webmail.</p>
        <ul><li>1 bi usuários × 10 e-mails enviados/dia ÷ 10<sup>5</sup> s → <b>~100.000 envios/s</b>.</li>
        <li>Recebidos: ~40/dia por usuário × 50 KB de metadados → 40 × 50 KB × 365 × 1 bi ≈ <b>730 PB/ano</b> só de metadados.</li>
        <li>20% com anexo de ~500 KB → 40 × 0,2 × 500 KB × 365 × 1 bi ≈ <b>1.460 PB/ano</b> de anexos.</li></ul>
        <p>Conclusão: é um problema de <b>armazenamento</b> antes de ser um problema de QPS.</p>` },
      { t: 'Protocolos', html: `<ul><li><b>SMTP</b>: padrão para <i>enviar</i> e-mail de um servidor a outro. O remetente descobre o servidor do destinatário consultando o <b>registro MX</b> no DNS do domínio.</li>
        <li><b>POP3</b>: o cliente baixa as mensagens e normalmente elas são apagadas do servidor — ruim para vários dispositivos.</li>
        <li><b>IMAP</b>: as mensagens ficam no servidor; o cliente sincroniza pastas e baixa só o necessário. Padrão para multi-dispositivo.</li>
        <li><b>HTTPS</b> (e JMAP): o webmail moderno conversa com APIs HTTP próprias, não com IMAP.</li></ul>` },
      { t: 'Por que o servidor tradicional não escala', html: `<p>Servidores clássicos guardam cada mensagem como um arquivo em disco local (formato <code>Maildir</code>). Com bilhões de caixas: o I/O de disco vira gargalo, não há replicação nem alta disponibilidade, a busca é lenta e um servidor perdido significa caixas perdidas. A solução distribuída separa <b>metadados</b>, <b>anexos</b>, <b>índice de busca</b> e <b>cache</b> em camadas especializadas.</p>` },
      { t: 'Arquitetura distribuída', html: `<ul><li><b>Web servers</b> (stateless): login, enviar, listar pastas, carregar mensagens.</li>
        <li><b>Real-time servers</b> (stateful, WebSocket com fallback para long polling): empurram e-mails novos para quem está online.</li>
        <li><b>Metadata DB</b>: assunto, remetente, pasta, flags — consultado por usuário.</li>
        <li><b>Attachment store</b>: object storage (tipo S3) para anexos de até ~25 MB.</li>
        <li><b>Cache distribuído</b>: e-mails recentes do usuário, que concentram as leituras.</li>
        <li><b>Search store</b>: índice invertido para busca de texto completo.</li></ul>` },
      { t: 'Fluxos de envio e recebimento', html: `<p><b>Envio</b>: web server valida (tamanho, rate limit, destinatários) → se o destinatário é do mesmo provedor, entrega interna; senão vai para a <b>outgoing queue</b> → <b>SMTP outgoing workers</b> passam por antispam/antivírus e entregam ao provedor de destino; o e-mail é gravado em “Enviados”. Falhas temporárias (servidor destino fora, greylisting) voltam para a fila com <b>backoff exponencial</b> por horas/dias; falhas definitivas geram uma mensagem de <i>bounce</i>.</p>
        <p><b>Recebimento</b>: <b>SMTP servers</b> de entrada aplicam políticas (lista de bloqueio, SPF/DKIM/DMARC, tamanho) → anexos grandes vão direto ao object storage → <b>incoming queue</b> amortece picos → <b>mail processing workers</b> filtram spam/vírus, gravam metadados, cache e índice → se o destinatário está online, o real-time server o notifica.</p>` },
      { t: 'Modelo de metadados', html: `<p>Todas as consultas são <b>por usuário</b>: listar pastas, listar e-mails de uma pasta em ordem cronológica, marcar lido, buscar thread. Um banco NoSQL de colunas largas (estilo Bigtable/Cassandra) encaixa bem: chave de partição <code>user_id</code>; tabela <code>emails_by_folder</code> com partição <code>(user_id, folder_id)</code> e clustering por <code>email_id</code> (TIMEUUID, decrescente). Como NoSQL não filtra bem por coluna que não é chave, “não lidos” vira uma <b>tabela desnormalizada</b> (mover a linha ao marcar como lido). Threads usam os cabeçalhos <code>Message-Id</code>, <code>In-Reply-To</code> e <code>References</code>.</p>
        <p>Consistência: uma caixa postal deve ter <b>um único primário</b>; durante failover é melhor ficar indisponível alguns segundos do que mostrar a caixa errada.</p>` },
      { t: 'Entregabilidade e anti-spam', html: `<ul><li><b>SPF</b> (quais IPs podem enviar pelo domínio), <b>DKIM</b> (assinatura criptográfica) e <b>DMARC</b> (política quando falham).</li>
        <li><b>IPs dedicados</b> e <b>aquecimento</b> gradual de IPs novos; separar e-mail transacional de marketing.</li>
        <li>Banir rapidamente contas que enviam spam; ouvir os <b>feedback loops</b> dos provedores (reclamações).</li>
        <li>Filtros com reputação do remetente, regras e modelos de ML.</li></ul>` },
      { t: 'Busca e escala', html: `<p><b>Opção 1 — Elasticsearch</b>: indexação assíncrona via Kafka, agrupando documentos por <code>user_id</code>. Maduro, mas é mais um sistema a manter consistente. <b>Opção 2 — busca nativa</b> embutida no storage: índice por usuário em estrutura LSM (ex.: RocksDB), otimizada para muitas escritas. E-mail tem escrita intensa (todo e-mail recebido é indexado) e busca só dentro da própria caixa — por isso grandes provedores constroem a sua.</p><p>Escala: tudo particionado por usuário, replicado entre data centers; usuário roteado ao DC mais próximo.</p>` }
    ],
    diagram: {
      height: 570,
      nodes: {
        user: { type: 'client', label: 'Usuário\n(webmail/app)', x: 90, y: 200, w: 140 },
        lb: { type: 'lb', label: 'Load Balancer', x: 280, y: 90, w: 150 },
        web: { type: 'web', label: 'Web Servers', x: 480, y: 90 },
        meta: { type: 'nosql', label: 'Metadata DB', x: 480, y: 230 },
        cache: { type: 'cache', label: 'Cache\n(e-mails recentes)', x: 690, y: 230, w: 150 },
        outq: { type: 'queue', label: 'Outgoing Queue', x: 690, y: 90, w: 150 },
        smtpOut: { type: 'worker', label: 'SMTP Outgoing\nWorkers', x: 890, y: 90, w: 150 },
        extern: { type: 'external', label: 'Outros provedores\n(registro MX)', x: 890, y: 230, w: 160 },
        smtpIn: { type: 'service', label: 'SMTP Servers\n(entrada)', x: 890, y: 380, w: 150 },
        inq: { type: 'queue', label: 'Incoming Queue', x: 690, y: 380, w: 150 },
        proc: { type: 'worker', label: 'Mail Processing\n(spam, vírus)', x: 480, y: 380 },
        attach: { type: 'storage', label: 'Attachment Store\n(object storage)', x: 480, y: 515, w: 170 },
        rt: { type: 'ws', label: 'Real-time Servers\n(WebSocket)', x: 240, y: 320, w: 170 },
        search: { type: 'search', label: 'Search Store', x: 260, y: 500 }
      },
      steps: [
        { title: 'Webmail e web servers', text: 'O cliente fala HTTPS com web servers stateless atrás de um load balancer: login, listar pastas, abrir e enviar mensagens.', nodes: ['user', 'lb', 'web'], edges: [['user', 'lb', 'HTTPS'], ['lb', 'web']] },
        { title: 'Metadados e cache', text: 'Metadados (assunto, remetente, pasta, lido) ficam num banco particionado por usuário; os e-mails recentes, que concentram as leituras, ficam em cache.', nodes: ['meta', 'cache'], edges: [['web', 'meta'], ['web', 'cache']] },
        { title: 'Envio pela fila', text: 'Enviar não espera o SMTP remoto: o e-mail vai para a outgoing queue e workers o entregam ao servidor do destinatário (achado pelo registro MX). Falhas temporárias voltam para a fila com backoff.', nodes: ['outq', 'smtpOut', 'extern'], edges: [['web', 'outq', 'enviar'], ['outq', 'smtpOut'], ['smtpOut', 'extern', 'SMTP']] },
        { title: 'Recebimento', text: 'Servidores SMTP de entrada checam políticas (bloqueios, SPF/DKIM/DMARC, tamanho) e enfileiram. A fila absorve picos e desacopla a recepção do processamento.', nodes: ['smtpIn', 'inq'], edges: [['extern', 'smtpIn', 'SMTP'], ['smtpIn', 'inq']] },
        { title: 'Processamento', text: 'Workers filtram spam e vírus, gravam metadados e atualizam o cache. Mensagens suspeitas vão para a pasta de spam em vez de serem descartadas.', nodes: ['proc'], edges: [['inq', 'proc'], ['proc', 'meta', 'grava'], ['proc', 'cache']] },
        { title: 'Anexos separados', text: 'Anexos são grandes e imutáveis: vão para um object storage e o metadado guarda só a referência. O banco de metadados continua enxuto.', nodes: ['attach'], edges: [['proc', 'attach', 'anexos']] },
        { title: 'Entrega em tempo real', text: 'Se o destinatário está online, o real-time server (WebSocket, com fallback para long polling) empurra a novidade. Offline, o cliente sincroniza ao reconectar.', nodes: ['rt'], edges: [['user', 'rt', 'WebSocket', 'both'], ['proc', 'rt', 'notifica']] },
        { title: 'Busca', text: 'Cada e-mail recebido é indexado (índice invertido por usuário). Busca é sempre dentro da própria caixa, com muito mais escritas que consultas.', nodes: ['search'], edges: [['proc', 'search', 'indexa']] }
      ]
    },
    tradeoffs: [
      { t: 'Elasticsearch x busca nativa', d: 'Elasticsearch é pronto e flexível, mas duplica dados e exige sincronização (Kafka). Busca embutida no storage (LSM por usuário) é mais eficiente para escrita intensa, porém exige muito investimento de engenharia.' },
      { t: 'Consistência x disponibilidade da caixa', d: 'Um primário por caixa postal garante que o usuário nunca veja estado divergente; o preço é uma janela curta de indisponibilidade durante failover.' },
      { t: 'Metadados desnormalizados', d: 'Tabelas como “não lidos” tornam as consultas baratas em NoSQL, mas cada ação (marcar lido, mover) vira várias escritas que precisam ficar coerentes.' },
      { t: 'Retentar x devolver (bounce)', d: 'Retentar por mais tempo aumenta a chance de entrega, mas atrasa o aviso de falha ao remetente e ocupa a fila.' }
    ],
    interviewer: [
      { q: 'Como o servidor descobre para onde enviar um e-mail externo?', a: 'Consulta o registro MX do domínio do destinatário no DNS e abre uma sessão SMTP com o servidor de maior prioridade disponível.' },
      { q: 'O que acontece se o servidor de destino está fora do ar?', a: 'A mensagem volta para a fila de saída e é retentada com backoff exponencial por um período (horas ou dias). Esgotado o prazo, o remetente recebe um bounce.' },
      { q: 'Por que separar anexos dos metadados?', a: 'Anexos são grandes, imutáveis e raramente lidos; num object storage ficam baratos e duráveis, enquanto o banco de metadados permanece pequeno e rápido.' },
      { q: 'Como reduzir a chance de seus e-mails caírem no spam alheio?', a: 'Configurar SPF, DKIM e DMARC, usar IPs dedicados aquecidos gradualmente, separar marketing de transacional e banir rapidamente contas abusivas.' },
      { q: 'Como modelar “e-mails não lidos” num banco NoSQL?', a: 'Desnormalizando: manter uma tabela própria de não lidos por usuário/pasta, e mover a linha entre tabelas quando o estado muda.' }
    ],
    summary: [
      'SMTP entre servidores; IMAP/HTTPS para os clientes; MX no DNS diz para onde entregar.',
      'Filas de entrada e saída desacoplam recepção, processamento e envio — com retentativa e backoff.',
      'Metadados (NoSQL por usuário) separados de anexos (object storage).',
      'Real-time servers com WebSocket para avisar novos e-mails.',
      'Anti-spam e entregabilidade: SPF, DKIM, DMARC, reputação de IP.',
      'Busca com índice por usuário, otimizado para escrita intensa.'
    ],
    quiz: [
      { q: 'Qual protocolo é usado para transferir e-mail de um servidor para outro?', o: ['IMAP', 'POP3', 'SMTP', 'WebSocket'], a: 2, e: 'SMTP é o protocolo de envio entre servidores; IMAP e POP3 servem para o cliente ler a caixa.' },
      { q: 'Por que IMAP é preferível a POP3 para quem usa vários dispositivos?', o: ['É mais rápido para enviar', 'As mensagens permanecem no servidor e são sincronizadas', 'Criptografa os anexos', 'Não precisa de DNS'], a: 1, e: 'POP3 tipicamente baixa e apaga; IMAP mantém o estado no servidor.' },
      { q: 'Onde devem ficar os anexos?', o: ['Na mesma linha do metadado', 'Num object storage, com referência no metadado', 'No cache', 'No índice de busca'], a: 1, e: 'Anexos são grandes e imutáveis — object storage é barato e durável.' },
      { q: 'O que acontece com um envio quando o servidor de destino está temporariamente indisponível?', o: ['É descartado', 'Volta para a fila e é retentado com backoff', 'É entregue ao spam', 'É enviado por POP3'], a: 1, e: 'Falhas temporárias são retentadas; só ao esgotar o prazo o remetente recebe um bounce.' },
      { q: 'Qual mecanismo assina criptograficamente o e-mail para provar a origem do domínio?', o: ['SPF', 'DKIM', 'MX', 'IMAP'], a: 1, e: 'DKIM adiciona uma assinatura verificável com a chave pública publicada no DNS; SPF lista IPs autorizados.' },
      { q: 'Qual a característica dominante da carga de busca em e-mail?', o: ['Leitura muito maior que escrita', 'Escrita intensa: todo e-mail recebido precisa ser indexado', 'Busca global entre todos os usuários', 'Sem necessidade de índice'], a: 1, e: 'Cada e-mail gera indexação, e a busca é restrita à própria caixa — por isso índices LSM por usuário funcionam bem.' }
    ],
    sims: []
  });

  /* ===================== 24. OBJECT STORAGE ===================== */
  C.push({
    id: 'object-storage',
    num: 24,
    title: 'Object Storage (estilo S3)',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 9 (S3-like Object Storage)',
    short: 'Data store x metadata store, replicação x erasure coding, arquivos append-only, versionamento, multipart upload e garbage collection.',
    objective: 'Projetar um armazenamento de objetos como o Amazon S3: buckets, upload e download via REST, versionamento e multipart, com 100 PB por ano, durabilidade de 6 noves e disponibilidade de 4 noves.',
    sections: [
      { t: 'Bloco, arquivo e objeto', html: `<div class="table-wrap"><table><tr><th>Tipo</th><th>Acesso</th><th>Bom para</th></tr>
        <tr><td>Bloco</td><td>Volumes brutos (SAN, iSCSI)</td><td>Bancos de dados, VMs — máximo desempenho</td></tr>
        <tr><td>Arquivo</td><td>Hierarquia de diretórios (NFS, SMB)</td><td>Compartilhamento de arquivos em rede</td></tr>
        <tr><td>Objeto</td><td>API REST, namespace plano</td><td>Grandes volumes de dados imutáveis, backups, mídia</td></tr></table></div>
        <p>Objetos são <b>imutáveis</b> (substitui-se, não se edita no meio), identificados por <code>bucket + chave</code>, com payload e metadados. Escala praticamente ilimitada, menor custo, latência maior.</p>` },
      { t: 'Requisitos e estimativas', html: `<p>Criar buckets, upload/download, listar, versionamento; objetos de poucos KB a vários GB. Tamanhos: 20% pequenos (~0,5 MB), 60% médios (~32 MB), 20% grandes (~200 MB) → média ≈ 59 MB. Com 100 PB e 40% de utilização: 0,4 × 100 PB ÷ 59 MB ≈ <b>680 milhões de objetos</b>; a 1 KB de metadado cada, ≈ <b>0,68 TB de metadados</b> — pequeno perto dos dados.</p>` },
      { t: 'Separar dados de metadados', html: `<p>Como o inode do UNIX separa os atributos do conteúdo do arquivo, o object storage separa: <b>metadata store</b> (mutável, pequeno: nome → ID do objeto, bucket, ACL) e <b>data store</b> (imutável, enorme: ID → bytes). A <b>API service</b> stateless orquestra, depois de autenticar e autorizar no <b>IAM</b>. Upload: cria o objeto no data store (recebe um UUID) e então grava <code>(bucket, nome) → UUID</code> no metadata store.</p>` },
      { t: 'Data store por dentro', html: `<ul><li><b>Data routing service</b>: stateless; pergunta ao placement service onde gravar e lê/escreve nos data nodes.</li>
        <li><b>Placement service</b>: mantém o mapa virtual do cluster (data centers, racks, nós) e recebe heartbeats. Crítico: roda como cluster de 5–7 nós com consenso (Raft/Paxos).</li>
        <li><b>Data nodes</b>: guardam os bytes. O primário replica para os secundários; responder após <i>todas</i> as réplicas dá consistência forte com mais latência, após só algumas dá menor latência com risco.</li></ul>` },
      { t: 'Como os bytes ficam em disco', html: `<p>Um arquivo por objeto desperdiça blocos (objetos pequenos) e esgota inodes. Em vez disso, objetos são <b>anexados</b> a um arquivo grande (append-only). Quando ele chega a alguns GB, vira <b>read-only</b> e abre-se outro. Cada data node mantém uma tabela local (ex.: SQLite/RocksDB) <code>object_id → (arquivo, offset, tamanho)</code>. Gravações concorrentes usam um arquivo por núcleo para não serializar.</p>` },
      { t: 'Durabilidade: replicação x erasure coding', html: `<p><b>Replicação 3×</b> em domínios de falha diferentes (racks/zonas): leitura simples e rápida, ~6 noves de durabilidade, <b>200% de overhead</b>.</p>
        <p><b>Erasure coding</b> (ex.: 8+4): o dado vira 8 pedaços + 4 de paridade espalhados; qualquer 8 dos 12 reconstroem tudo. Tolera 4 falhas com <b>50% de overhead</b> e ~11 noves, mas leitura e reconstrução são mais caras (CPU, várias máquinas). Contra <b>corrupção silenciosa</b>, guarda-se um checksum (MD5/SHA) por objeto e por arquivo.</p>` },
      { t: 'Metadados, listagem e versionamento', html: `<p>Tabela <code>bucket</code> (pequena) e tabela <code>object</code> (grande, shardeada por <code>hash(bucket, nome)</code>). Listar por prefixo fica caro com esse sharding: é preciso consultar todos os shards (scatter-gather) ou manter uma tabela de listagem desnormalizada por bucket.</p>
        <p><b>Versionamento</b>: em vez de sobrescrever, cada upload insere uma linha com <code>object_version</code> (TIMEUUID); a leitura pega a mais recente. Excluir insere um <b>delete marker</b> — a versão anterior continua recuperável.</p>` },
      { t: 'Multipart upload e garbage collection', html: `<p><b>Multipart</b>: o cliente inicia o upload (recebe um <code>uploadId</code>), envia partes em paralelo (cada uma devolve um <code>ETag</code>), retenta só as que falharam e finaliza enviando a lista de partes; o storage monta o objeto. Partes antigas viram lixo.</p>
        <p><b>Garbage collection</b>: objetos apagados, versões expiradas e multiparts abortados são marcados (exclusão “preguiçosa”). Um compactador copia periodicamente os objetos vivos de vários arquivos read-only para um arquivo novo, atualiza a tabela de mapeamento e libera os antigos — o mesmo em todas as réplicas.</p>` }
    ],
    diagram: {
      height: 540,
      nodes: {
        user: { type: 'client', label: 'Cliente\n(SDK / REST)', x: 90, y: 260, w: 140 },
        lb: { type: 'lb', label: 'Load Balancer', x: 270, y: 260, w: 140 },
        api: { type: 'web', label: 'API Service', x: 460, y: 260 },
        iam: { type: 'service', label: 'IAM\n(authN / authZ)', x: 460, y: 90 },
        meta: { type: 'db', label: 'Metadata Store', x: 460, y: 450 },
        routing: { type: 'service', label: 'Data Routing\nService', x: 680, y: 260 },
        placement: { type: 'discovery', label: 'Placement Service\n(Raft)', x: 680, y: 90 },
        dn1: { type: 'storage', label: 'Data node\nprimário', x: 890, y: 260, w: 150 },
        dn2: { type: 'storage', label: 'Data node\nsecundário', x: 890, y: 120, w: 150 },
        dn3: { type: 'storage', label: 'Data node\nsecundário', x: 890, y: 400, w: 150 },
        gc: { type: 'worker', label: 'Garbage Collector\n+ compactação', x: 680, y: 470, w: 170 }
      },
      steps: [
        { title: 'API REST', text: 'Clientes usam uma API REST (PUT/GET de objetos, criação de buckets). A API service é stateless e fica atrás de um load balancer.', nodes: ['user', 'lb', 'api'], edges: [['user', 'lb', 'HTTP'], ['lb', 'api']] },
        { title: 'Identidade e permissão', text: 'Toda requisição é autenticada e autorizada (políticas de bucket, ACLs) antes de tocar nos dados.', nodes: ['iam'], edges: [['api', 'iam', 'authN/authZ']] },
        { title: 'Metadata store separado', text: 'Nome do objeto, bucket, versão e ID ficam num store de metadados pequeno e mutável — como o inode separa atributos do conteúdo.', nodes: ['meta'], edges: [['api', 'meta', 'nome → UUID']] },
        { title: 'Data store: roteamento e placement', text: 'O data routing service pergunta ao placement service (mapa do cluster, mantido por consenso) em quais nós gravar.', nodes: ['routing', 'placement'], edges: [['api', 'routing', 'bytes'], ['routing', 'placement', 'onde gravar?']] },
        { title: 'Data nodes e replicação', text: 'O primário grava e replica para secundários em outros racks/zonas. Os nós mandam heartbeats ao placement service, que detecta falhas.', nodes: ['dn1', 'dn2', 'dn3'], edges: [['routing', 'dn1', 'grava'], ['dn1', 'dn2', 'replica'], ['dn1', 'dn3', 'replica'], ['placement', 'dn2', 'heartbeat', 'dashed']] },
        { title: 'Arquivos append-only + checksum', text: 'Objetos pequenos são anexados a arquivos grandes; uma tabela local mapeia object_id → (arquivo, offset, tamanho). Checksums detectam corrupção silenciosa.', relabel: { dn1: 'Primário\n(append-only)', dn2: 'Secundário\n(append-only)', dn3: 'Secundário\n(append-only)' } },
        { title: 'Erasure coding', text: 'Em vez de 3 cópias (200% extra), 8 pedaços de dados + 4 de paridade: tolera 4 falhas com só 50% extra, ao custo de leituras e reparos mais caros.', relabel: { dn1: 'Pedaços 1–4\n(EC 8+4)', dn2: 'Pedaços 5–8', dn3: 'Paridade 1–4' } },
        { title: 'Versionamento e multipart', text: 'Cada upload vira uma nova versão (delete insere um marcador). Arquivos grandes sobem em partes paralelas e o storage as monta ao final.', relabel: { meta: 'Metadata Store\n(versões)', user: 'Cliente\n(multipart)' } },
        { title: 'Garbage collection', text: 'Versões expiradas, objetos apagados e partes órfãs são marcados; a compactação copia os objetos vivos para arquivos novos e libera espaço.', nodes: ['gc'], edges: [['gc', 'meta', 'apagados'], ['gc', 'dn3', 'compacta']] }
      ]
    },
    tradeoffs: [
      { t: 'Replicação x erasure coding', d: 'Replicação é simples e lê rápido, mas custa 200% extra. Erasure coding economiza espaço e tolera mais falhas, com leitura/reparo mais lentos e mais CPU — ideal para dados frios.' },
      { t: 'Ack de todas as réplicas x de algumas', d: 'Esperar todas dá consistência forte e mais latência; responder após parte delas reduz latência e aceita uma janela de risco.' },
      { t: 'Sharding por hash x listagem', d: 'Hash de (bucket, nome) distribui bem, mas listar por prefixo exige consultar todos os shards ou manter uma tabela de listagem desnormalizada.' },
      { t: 'Um arquivo por objeto x arquivos grandes', d: 'Um arquivo por objeto é simples, mas desperdiça blocos e inodes; agrupar exige tabela de mapeamento e compactação.' }
    ],
    interviewer: [
      { q: 'Por que separar metadados do data store?', a: 'Têm padrões opostos: metadados são pequenos, mutáveis e consultados com filtros; dados são enormes e imutáveis. Separar permite otimizar e escalar cada um independentemente.' },
      { q: 'Como garantir 6 noves de durabilidade?', a: 'Replicar (ou aplicar erasure coding) entre domínios de falha independentes — racks, zonas de disponibilidade — e verificar checksums para detectar corrupção.' },
      { q: 'Como funciona o versionamento?', a: 'Cada upload cria uma nova linha de metadado com um object_version ordenável; leituras pegam a mais recente e delete apenas insere um delete marker.' },
      { q: 'O que fazer se uma parte do multipart upload falhar?', a: 'Retentar só aquela parte. Ao final, o cliente envia a lista de partes com seus ETags; partes de uploads abortados são limpas pelo garbage collector.' },
      { q: 'Como listar objetos de um bucket com metadados shardeados por hash?', a: 'Scatter-gather em todos os shards com paginação, ou uma tabela de listagem desnormalizada particionada por bucket.' }
    ],
    summary: [
      'Object storage: namespace plano, objetos imutáveis, API REST.',
      'Metadata store (pequeno, mutável) separado do data store (enorme, imutável).',
      'Placement service com consenso + data routing + data nodes replicados.',
      'Objetos anexados a arquivos grandes, com tabela de mapeamento e checksums.',
      'Replicação 3× (simples) x erasure coding 8+4 (barato e mais durável).',
      'Versionamento com delete marker, multipart upload e garbage collection.'
    ],
    quiz: [
      { q: 'Qual característica define um objeto em object storage?', o: ['É editável byte a byte', 'É imutável e acessado por chave via API', 'Fica numa hierarquia de diretórios', 'Exige um volume montado'], a: 1, e: 'Objetos são substituídos inteiros; o namespace é plano (bucket + chave).' },
      { q: 'Qual o overhead de armazenamento de erasure coding 8+4?', o: ['200%', '100%', '50%', '0%'], a: 2, e: '4 pedaços de paridade para 8 de dados = 50% a mais (contra 200% da replicação tripla).' },
      { q: 'Por que agrupar objetos pequenos em arquivos grandes?', o: ['Para criptografar', 'Evitar desperdício de blocos e esgotamento de inodes', 'Para facilitar edição', 'Para usar menos CPU na leitura'], a: 1, e: 'Um arquivo por objeto desperdiça espaço e metadados do sistema de arquivos.' },
      { q: 'O que acontece ao apagar um objeto num bucket versionado?', o: ['Todas as versões somem', 'Um delete marker é inserido; versões anteriores continuam recuperáveis', 'O bucket é apagado', 'Nada'], a: 1, e: 'O delete marker vira a versão “atual”; as anteriores seguem existindo.' },
      { q: 'Qual componente do data store precisa de consenso (Raft/Paxos)?', o: ['Data routing service', 'Placement service', 'Load balancer', 'Cliente'], a: 1, e: 'O placement service mantém o mapa do cluster — é crítico e por isso roda replicado com consenso.' },
      { q: 'Qual a vantagem do multipart upload?', o: ['Reduz o tamanho do objeto', 'Partes em paralelo e retentativa só da parte que falhou', 'Dispensa metadados', 'Garante criptografia'], a: 1, e: 'Uploads grandes ficam mais rápidos e resilientes a falhas de rede.' }
    ],
    sims: []
  });

  /* ===================== 25. LEADERBOARD ===================== */
  C.push({
    id: 'leaderboard',
    num: 25,
    title: 'Leaderboard de jogo em tempo real',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 10 (Real-time Gaming Leaderboard)',
    short: 'Redis sorted sets (skip list), top-K, rank do usuário, por que não SQL, sharding por faixa de pontuação e alternativa NoSQL.',
    objective: 'Projetar o ranking mensal de um jogo mobile com 5 milhões de DAU: top 10 ao vivo, posição de qualquer jogador e seus vizinhos, atualizados em tempo real a cada vitória.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Cada partida vencida vale 1 ponto; o ranking é mensal (zera todo mês). Exibir o <b>top 10</b>, a <b>posição de um jogador</b> e, como extra, os jogadores <b>4 acima e 4 abaixo</b>. Atualização em tempo real.</p>
        <ul><li>5 mi DAU × 10 partidas/dia ÷ 10<sup>5</sup> s ≈ <b>500–600 atualizações/s</b>; pico 5× ≈ <b>3.000/s</b>.</li>
        <li>Leitura do top 10: ao abrir o jogo, ~1 vez por dia por usuário → ~50 QPS.</li>
        <li>25 mi MAU × (ID 24 bytes + pontuação 2 bytes) ≈ <b>650 MB</b> — cabe num único nó Redis, mesmo com o overhead da skip list.</li></ul>` },
      { t: 'API e quem pode pontuar', html: `<ul><li><code>POST /v1/scores</code> — <b>interna</b>: só o game service chama, após validar a vitória.</li><li><code>GET /v1/scores</code> — top 10.</li><li><code>GET /v1/scores/{user_id}</code> — rank e pontuação de um jogador.</li></ul>
        <p>O cliente nunca envia a própria pontuação: seria trivial fraudar (interceptar e alterar a requisição). Em jogos online o servidor é autoritativo; o game service conhece o resultado.</p>` },
      { t: 'Por que não um banco relacional', html: `<p>Tabela <code>(user_id, score)</code> + <code>ORDER BY score DESC</code> funciona com poucos usuários. Com milhões de linhas mudando centenas de vezes por segundo, calcular o <b>rank</b> de um jogador exige contar quantos têm pontuação maior — varredura cara a cada consulta. Cachear o resultado elimina o “tempo real”. Índice ajuda no top 10, mas não no rank arbitrário.</p>` },
      { t: 'Redis sorted set', html: `<p>Estrutura que mantém membros únicos ordenados por pontuação, implementada com uma <b>tabela hash</b> (membro → pontuação) e uma <b>skip list</b> (lista ordenada com “atalhos” em vários níveis, que dão busca, inserção e remoção em O(log n)).</p>
        <div class="table-wrap"><table><tr><th>Comando</th><th>Uso</th><th>Custo</th></tr>
        <tr><td><code>ZINCRBY lb 1 user</code></td><td>+1 ponto (cria se não existe)</td><td>O(log n)</td></tr>
        <tr><td><code>ZREVRANGE lb 0 9 WITHSCORES</code></td><td>top 10</td><td>O(log n + m)</td></tr>
        <tr><td><code>ZREVRANK lb user</code></td><td>posição do jogador</td><td>O(log n)</td></tr>
        <tr><td><code>ZREVRANGE lb r-4 r+4</code></td><td>vizinhos ±4</td><td>O(log n + m)</td></tr></table></div>
        <p>Uma chave por mês (<code>leaderboard_2026_12</code>): o reset mensal é só começar a usar outra chave; as antigas vão para armazenamento frio.</p>` },
      { t: 'Arquitetura e persistência', html: `<p>Cliente → <b>game service</b> (valida a vitória) → <b>leaderboard service</b> → Redis. Leituras vão direto ao leaderboard service. Se outros consumidores precisam do evento (analytics, push), coloca-se uma <b>fila (Kafka)</b> entre game service e leaderboard.</p>
        <p>Redis pode perder dados: use <b>réplica</b> (failover) e persistência (AOF/snapshot). O histórico de partidas fica num banco relacional (<code>user_id, game_id, timestamp</code>), permitindo reconstruir o ranking. Perfis (nome, avatar) ficam numa tabela de usuários; o top 10 já enriquecido pode ir para um cache.</p>
        <p><b>Empates</b>: desempatar por quem atingiu a pontuação primeiro — por exemplo, compondo a pontuação com o timestamp ou guardando o instante da última atualização.</p>` },
      { t: 'Escalando para 500 milhões de DAU', html: `<p><b>Partição fixa por faixa de pontuação</b> (ex.: 1–100, 101–200…): cada shard é um sorted set. O <b>top 10</b> vem do shard de maior faixa. O <b>rank</b> do jogador = posição dentro do seu shard + soma do tamanho (<code>ZCARD</code>) de todos os shards de faixa maior. Quando o jogador sobe de faixa, sai de um shard e entra no próximo. Risco: faixas desequilibradas — ajuste as fronteiras pela distribuição real.</p>
        <p><b>Partição por hash</b> (Redis Cluster): distribui bem, mas o top 10 vira <b>scatter-gather</b> (top 10 de cada shard e mescla) e o rank exato exige consultar todos os shards — por isso a partição por faixa é preferida.</p>` },
      { t: 'Alternativa NoSQL', html: `<p>Em DynamoDB: chave de partição <code>game#mês</code> e índice secundário ordenado pela pontuação. Uma partição só vira <b>hot partition</b>; aplica-se <b>write sharding</b> (<code>game#mês#p</code>, com p = user_id % N). Top 10 = top 10 de cada partição e mescla. O rank exato fica caro; costuma-se mostrar um <b>percentil</b> (“você está no top 10%”).</p>` }
    ],
    diagram: {
      height: 520,
      nodes: {
        player: { type: 'mobile', label: 'Jogador', x: 90, y: 250, w: 140 },
        game: { type: 'service', label: 'Game Service\n(valida a partida)', x: 310, y: 120, w: 170 },
        lbsvc: { type: 'service', label: 'Leaderboard\nService', x: 310, y: 390, w: 170 },
        redis: { type: 'cache', label: 'Redis\n(sorted set do mês)', x: 570, y: 390, w: 180 },
        mysql: { type: 'db', label: 'MySQL\n(partidas, perfis)', x: 830, y: 230, w: 170 },
        replica: { type: 'replica', label: 'Réplica Redis', x: 830, y: 470, w: 160 },
        q: { type: 'queue', label: 'Kafka', x: 570, y: 120, w: 150 },
        analytics: { type: 'worker', label: 'Analytics / push', x: 830, y: 70, w: 160 }
      },
      steps: [
        { title: 'Vitória validada no servidor', text: 'O jogador termina a partida; o game service, que é autoritativo, valida o resultado. O cliente nunca informa a própria pontuação.', nodes: ['player', 'game'], edges: [['player', 'game', 'partida vencida']] },
        { title: 'Leaderboard service', text: 'O game service chama a API interna de pontuação. O cliente consulta top 10 e o próprio rank direto no leaderboard service.', nodes: ['lbsvc'], edges: [['game', 'lbsvc', 'score +1'], ['player', 'lbsvc', 'top 10 / meu rank']] },
        { title: 'Sorted set: escrita', text: 'ZINCRBY leaderboard_2026_12 1 user atualiza a pontuação em O(log n). A skip list mantém tudo ordenado continuamente.', nodes: ['redis'], edges: [['lbsvc', 'redis', 'ZINCRBY']] },
        { title: 'Sorted set: leitura', text: 'Top 10: ZREVRANGE 0 9. Rank: ZREVRANK em O(log n). Vizinhos: ZREVRANGE de rank−4 a rank+4. Nada de varrer milhões de linhas.', edges: [['lbsvc', 'redis', 'ZREVRANGE / ZREVRANK']] },
        { title: 'Perfis e histórico', text: 'Nomes e avatares vêm da tabela de usuários; o histórico de partidas fica num banco relacional e permite reconstruir o ranking se o Redis se perder.', nodes: ['mysql'], edges: [['lbsvc', 'mysql', 'perfis']] },
        { title: 'Durabilidade do Redis', text: 'Réplica com failover automático e persistência (AOF/snapshot) reduzem o risco de perder o ranking em memória.', nodes: ['replica'], edges: [['redis', 'replica', 'replica']] },
        { title: 'Fila para vários consumidores', text: 'Com Kafka, o evento de vitória alimenta o leaderboard, analytics e notificações de forma desacoplada.', nodes: ['q', 'analytics'], remove: ['game>lbsvc'], edges: [['game', 'q', 'vitória'], ['q', 'lbsvc'], ['q', 'analytics']] },
        { title: 'Sharding por faixa de pontuação', text: 'Com 500 mi DAU, cada faixa de pontuação vira um shard. Top 10 vem do shard mais alto; rank = posição no shard + ZCARD dos shards acima.', relabel: { redis: 'Redis Cluster\n(shards por faixa)', replica: 'Réplicas\npor shard' } }
      ]
    },
    tradeoffs: [
      { t: 'Redis x SQL', d: 'Sorted set dá top-K e rank em O(log n) com tudo em memória; SQL exige varreduras para o rank e só escala com cache, perdendo o tempo real.' },
      { t: 'Sharding por faixa x por hash', d: 'Por faixa: top-K num shard e rank somando ZCARD dos superiores, mas exige mover jogadores e rebalancear faixas. Por hash: distribuição uniforme, porém top-K por scatter-gather e rank exato caro.' },
      { t: 'Rank exato x percentil', d: 'Em NoSQL com write sharding, o rank exato é caro; um percentil aproximado costuma bastar para o jogador.' },
      { t: 'Chamada direta x fila', d: 'Direta é mais simples e rápida; a fila desacopla e permite vários consumidores, ao custo de latência e mais um componente.' }
    ],
    interviewer: [
      { q: 'Por que não deixar o cliente enviar a própria pontuação?', a: 'Seria trivial fraudar alterando a requisição. O servidor de jogo, que conhece o resultado, é quem pontua via API interna.' },
      { q: 'Qual a complexidade de obter o rank de um jogador num sorted set?', a: 'O(log n) com ZREVRANK, graças à skip list com contagem de saltos (span) em cada nível.' },
      { q: 'Como lidar com empates?', a: 'Desempatar por quem chegou primeiro, compondo a pontuação com o timestamp (ex.: score + (1 − t/T)) ou guardando o instante da última atualização.' },
      { q: 'Como calcular o rank com shards por faixa de pontuação?', a: 'Posição dentro do shard do jogador + soma do ZCARD de todos os shards com faixas maiores.' },
      { q: 'E se o Redis cair?', a: 'Failover para a réplica; se tudo se perder, reconstruir a partir do histórico de partidas no banco relacional.' }
    ],
    summary: [
      'Servidor autoritativo: só o game service pontua.',
      'Redis sorted set (hash + skip list): ZINCRBY, ZREVRANGE e ZREVRANK em O(log n).',
      'Uma chave por mês; reset é trocar de chave.',
      'Réplica + persistência + histórico em SQL para não perder o ranking.',
      'Escala: shards por faixa de pontuação (top-K no shard mais alto; rank somando ZCARD).',
      'Alternativa NoSQL com write sharding e rank por percentil.'
    ],
    quiz: [
      { q: 'Quais estruturas compõem um Redis sorted set?', o: ['Árvore B e heap', 'Tabela hash e skip list', 'Lista ligada simples', 'Trie e Bloom filter'], a: 1, e: 'A hash dá a pontuação em O(1); a skip list mantém a ordem com operações O(log n).' },
      { q: 'Qual comando devolve a posição de um jogador no ranking decrescente?', o: ['ZADD', 'ZREVRANK', 'ZCARD', 'ZSCORE'], a: 1, e: 'ZREVRANK devolve o índice (0 = primeiro) na ordem decrescente.' },
      { q: 'Por que o banco relacional sofre para mostrar o rank em tempo real?', o: ['Não suporta inteiros', 'Calcular o rank exige contar/varrer muitas linhas a cada consulta', 'Não tem índices', 'Não aceita UPDATE'], a: 1, e: 'Com milhões de linhas mudando, ORDER BY/COUNT a cada pedido não escala.' },
      { q: 'Com shards por faixa de pontuação, como obter o top 10?', o: ['Consultar todos os shards e mesclar', 'Ler o shard da faixa mais alta', 'Varrer o MySQL', 'Impossível'], a: 1, e: 'Os maiores escores estão no shard de faixa mais alta (se ele tiver ao menos 10 jogadores).' },
      { q: 'Como fica o rank exato com sharding por hash?', o: ['Barato: um shard só', 'Caro: é preciso contar em todos os shards', 'Igual a um sorted set único', 'Calculado pelo cliente'], a: 1, e: 'Jogadores de todas as faixas estão em todos os shards — o rank depende de todos.' },
      { q: 'Como implementar o reset mensal do ranking?', o: ['Zerar cada jogador com um script', 'Usar uma chave nova por mês', 'Apagar o Redis', 'Reiniciar o servidor'], a: 1, e: 'Ex.: leaderboard_2026_12; a chave antiga vira histórico.' }
    ],
    sims: ['leaderboard']
  });

  /* ===================== 26. PAGAMENTOS ===================== */
  C.push({
    id: 'payment',
    num: 26,
    title: 'Sistema de pagamentos',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 11 (Payment System)',
    short: 'Pay-in/pay-out, PSP, ledger de dupla entrada, idempotency key, reconciliação, retentativas e exactly-once efetivo.',
    objective: 'Projetar o backend de pagamentos de um marketplace: receber do comprador (pay-in) e repassar aos vendedores (pay-out) com correção absoluta — nenhuma cobrança duplicada, nenhum centavo perdido.',
    sections: [
      { t: 'Escopo e estimativas', html: `<p>Pay-in: o comprador paga o marketplace; pay-out: o marketplace repassa aos vendedores. Cartões são processados por um <b>PSP</b> (Payment Service Provider, ex.: Stripe, Adyen) — o sistema <b>não guarda dados de cartão</b>, evitando o peso do PCI DSS.</p>
        <p>1 mi transações/dia ÷ 10<sup>5</sup> s ≈ <b>10 TPS</b>. Throughput não é o problema: o desafio é <b>correção, confiabilidade e consistência</b> entre serviços e com parceiros externos.</p>` },
      { t: 'Fluxo de pay-in', html: `<ol><li>O checkout gera um <b>evento de pagamento</b> (que pode conter pedidos de vários vendedores).</li><li>O <b>payment service</b> grava o evento no banco <i>antes</i> de agir e faz checagens de risco (antifraude, AML).</li><li>Para cada <b>payment order</b> (um por vendedor), o <b>payment executor</b> chama o PSP.</li><li>Com sucesso, o <b>wallet</b> atualiza o saldo do vendedor e o <b>ledger</b> registra a movimentação.</li></ol>
        <p>API: <code>POST /v1/payments</code> com <code>checkout_id</code> e a lista de <code>payment_orders</code> (<code>seller_account, amount, currency, payment_order_id</code>). <b>Valor como string decimal</b>, nunca float — arredondamento binário corrompe dinheiro.</p>` },
      { t: 'Ledger de dupla entrada', html: `<p>Toda transação registra <b>duas entradas de mesmo valor</b>: um débito numa conta e um crédito em outra. A soma de todas as entradas é sempre <b>zero</b> — qualquer desvio indica erro. O ledger é <b>append-only</b>: corrige-se com uma nova transação de estorno, nunca editando.</p>
        <div class="table-wrap"><table><tr><th>Conta</th><th>Débito</th><th>Crédito</th></tr><tr><td>comprador</td><td>R$ 100</td><td></td></tr><tr><td>vendedor</td><td></td><td>R$ 100</td></tr></table></div>` },
      { t: 'Integração com o PSP', html: `<p>Com <b>hosted payment page</b>, o cartão é digitado numa página/SDK do PSP: o payment service registra o pagamento no PSP (enviando um <b>token/idempotency key</b> próprio), recebe um token e o cliente completa o pagamento direto com o PSP. O resultado volta por <b>redirect</b> e por <b>webhook</b> (assíncrono) — o webhook é a fonte confiável. Pagamentos podem ficar <b>pendentes</b> (3-D Secure, análise manual).</p>` },
      { t: 'Idempotência e exactly-once', html: `<p>Retentar é inevitável (timeouts, respostas perdidas, clique duplo). <b>Exactly-once efetivo = at-least-once + idempotência</b>:</p>
        <ul><li><b>At-least-once</b>: retentar com <b>backoff exponencial</b> (+ jitter) até ter uma resposta definitiva; falhas persistentes vão para a <b>dead letter queue</b>.</li>
        <li><b>At-most-once</b>: cada requisição leva uma <b>idempotency key</b> (ex.: <code>payment_order_id</code> no header). O servidor guarda a chave com restrição de unicidade: se ela já existe, devolve o resultado anterior em vez de cobrar de novo. O mesmo token vai ao PSP.</li></ul>` },
      { t: 'Reconciliação', html: `<p>Serviços falham entre etapas e mensagens se perdem. Todo dia o PSP envia um <b>arquivo de liquidação</b> (settlement); a reconciliação compara-o com o ledger e o wallet. Divergências são classificadas: corrigíveis automaticamente, corrigíveis manualmente pela equipe financeira, ou que exigem investigação. É a última linha de defesa da consistência.</p>` },
      { t: 'Consistência e falhas', html: `<ul><li><b>Status persistente</b> por payment order (<code>NOT_STARTED → EXECUTING → SUCCESS/FAILED</code>), com flags <code>ledger_updated</code> e <code>wallet_updated</code>: após um crash, retoma-se do ponto certo.</li>
        <li>Entre serviços internos: mensagens duráveis (Kafka) e consumidores idempotentes; atualizações que precisam ser atômicas em vários serviços usam <b>Saga</b> ou TC/C.</li>
        <li>Réplicas: ler do primário para dados financeiros, ou usar consenso (Raft) para evitar ler estado atrasado.</li>
        <li>Segurança: TLS, tokenização, rate limiting, antifraude, 3-D Secure.</li></ul>` },
      { t: 'Pay-out', html: `<p>Repassar aos vendedores é análogo, mas usa um provedor de pay-out (ex.: Tipalti) que deposita em contas bancárias. Envolve requisitos regulatórios (KYC), prazos de liquidação e reservas para estornos (chargebacks).</p>` }
    ],
    diagram: {
      height: 520,
      nodes: {
        buyer: { type: 'client', label: 'Comprador\n(checkout)', x: 90, y: 250, w: 140 },
        paysvc: { type: 'service', label: 'Payment Service', x: 300, y: 250, w: 170 },
        paydb: { type: 'db', label: 'Payment DB\n(eventos, ordens)', x: 300, y: 430, w: 170 },
        executor: { type: 'worker', label: 'Payment Executor', x: 530, y: 250, w: 170 },
        psp: { type: 'external', label: 'PSP\n(Stripe, Adyen…)', x: 790, y: 250, w: 170 },
        card: { type: 'external', label: 'Bandeiras\ne bancos', x: 790, y: 90, w: 170 },
        ledger: { type: 'db', label: 'Ledger\n(dupla entrada)', x: 530, y: 90, w: 170 },
        wallet: { type: 'db', label: 'Wallet\n(saldo do vendedor)', x: 300, y: 90, w: 170 },
        retryq: { type: 'queue', label: 'Retry queue\n+ DLQ', x: 530, y: 430, w: 170 },
        recon: { type: 'worker', label: 'Reconciliação', x: 790, y: 430, w: 170 }
      },
      steps: [
        { title: 'Evento de pagamento', text: 'O checkout gera um evento de pagamento com uma ou mais payment orders (uma por vendedor). Cada uma carrega um ID único que servirá de idempotency key.', nodes: ['buyer', 'paysvc'], edges: [['buyer', 'paysvc', 'checkout']] },
        { title: 'Persistir antes de agir', text: 'O payment service grava o evento e as ordens com status NOT_STARTED antes de chamar qualquer parceiro — assim um crash nunca “esquece” um pagamento em andamento.', nodes: ['paydb'], edges: [['paysvc', 'paydb', 'grava']] },
        { title: 'Executor e PSP', text: 'O executor chama o PSP enviando a idempotency key. Se a resposta se perder e houver retentativa, o PSP reconhece a chave e não cobra de novo.', nodes: ['executor', 'psp'], edges: [['paysvc', 'executor', 'payment order'], ['executor', 'psp', 'cobrança + chave']] },
        { title: 'Rede de cartões', text: 'O PSP fala com bandeiras e bancos emissores. O resultado pode ser imediato ou ficar pendente (3-D Secure, análise) e chegar depois por webhook.', nodes: ['card'], edges: [['psp', 'card', 'autoriza']] },
        { title: 'Ledger de dupla entrada', text: 'Cada sucesso gera um débito e um crédito de mesmo valor. Append-only: a soma de todas as entradas é sempre zero.', nodes: ['ledger'], edges: [['executor', 'ledger', 'débito + crédito']] },
        { title: 'Wallet do vendedor', text: 'O saldo a receber do vendedor é atualizado. Flags ledger_updated/wallet_updated permitem retomar exatamente onde parou após uma falha.', nodes: ['wallet'], edges: [['paysvc', 'wallet', 'saldo']] },
        { title: 'Retentativas', text: 'Falhas transitórias vão para uma retry queue com backoff exponencial; falhas persistentes, para a dead letter queue para análise. At-least-once + idempotência = exactly-once efetivo.', nodes: ['retryq'], edges: [['executor', 'retryq', 'falha', 'both']] },
        { title: 'Reconciliação', text: 'Diariamente, o arquivo de liquidação do PSP é comparado com o ledger. Divergências são corrigidas automática ou manualmente — a rede de segurança final.', nodes: ['recon'], edges: [['psp', 'recon', 'liquidação diária'], ['recon', 'ledger', 'compara']] }
      ]
    },
    tradeoffs: [
      { t: 'Hosted page x formulário próprio', d: 'A página do PSP tira o cartão do seu escopo PCI e simplifica; o formulário próprio dá controle total de UX, com custo enorme de compliance.' },
      { t: 'Síncrono x assíncrono entre serviços', d: 'Chamadas síncronas são simples, mas acoplam disponibilidade e latência; com Kafka, cada serviço consome no seu ritmo e falhas não se propagam, ao custo de consistência eventual.' },
      { t: 'Retentar agressivamente x conservador', d: 'Mais retentativas aumentam a taxa de sucesso, mas pressionam o PSP; backoff exponencial com jitter e limite máximo equilibra.' },
      { t: 'Ler do primário x da réplica', d: 'Réplicas aliviam o primário, mas podem estar atrasadas — inaceitável para decisões sobre dinheiro.' }
    ],
    interviewer: [
      { q: 'Como evitar cobrar duas vezes se o usuário clicar duas vezes em “Pagar”?', a: 'O cliente gera uma idempotency key por tentativa de checkout; o servidor guarda a chave com unicidade e, ao vê-la de novo, devolve o resultado anterior sem processar de novo.' },
      { q: 'O PSP cobrou, mas a resposta se perdeu por timeout. E agora?', a: 'Retentar com a mesma idempotency key: o PSP reconhece e devolve o resultado original. Em último caso, a reconciliação diária detecta a divergência.' },
      { q: 'Por que usar ledger de dupla entrada?', a: 'Toda movimentação tem origem e destino; a soma das entradas é zero, o que torna erros detectáveis e o histórico auditável.' },
      { q: 'Por que não usar float para valores?', a: 'Ponto flutuante binário não representa decimais exatamente; somas acumulam erro. Use decimal/inteiro em centavos e transporte como string.' },
      { q: 'O que é reconciliação e quando ela age?', a: 'Comparação periódica entre os registros internos (ledger/wallet) e o arquivo de liquidação do PSP; trata divergências que escaparam das retentativas e da idempotência.' }
    ],
    summary: [
      'Correção acima de throughput: ~10 TPS, zero tolerância a erro.',
      'Persistir o evento antes de chamar o PSP; status por payment order.',
      'Idempotency key + retentativa com backoff = exactly-once efetivo.',
      'Ledger de dupla entrada, append-only, sempre balanceado.',
      'Hosted payment page e webhooks com o PSP; não guardar cartão.',
      'Reconciliação diária como última linha de defesa.'
    ],
    quiz: [
      { q: 'Qual combinação produz “exactly-once” efetivo?', o: ['At-most-once + cache', 'At-least-once (retentativas) + idempotência', 'Exactly-once nativo da rede', 'Sem retentativas'], a: 1, e: 'Retentar garante que algo aconteça; a idempotência garante que aconteça só uma vez.' },
      { q: 'Qual o papel da idempotency key?', o: ['Criptografar o cartão', 'Identificar a operação para que repetições devolvam o resultado anterior', 'Balancear carga', 'Ordenar mensagens'], a: 1, e: 'Com a chave única gravada, uma segunda requisição igual não gera nova cobrança.' },
      { q: 'Num ledger de dupla entrada, a soma de todas as entradas deve ser:', o: ['Positiva', 'Igual ao saldo do vendedor', 'Zero', 'Igual ao total vendido'], a: 2, e: 'Cada débito tem um crédito de mesmo valor.' },
      { q: 'O que é reconciliação?', o: ['Retentar pagamentos', 'Comparar registros internos com o arquivo de liquidação do PSP', 'Gerar faturas', 'Fazer backup do banco'], a: 1, e: 'Detecta divergências que sobreviveram a todas as outras proteções.' },
      { q: 'Por que usar hosted payment page do PSP?', o: ['É mais bonita', 'Os dados do cartão não passam pelo seu sistema (menos escopo PCI DSS)', 'É mais rápida', 'Dispensa o webhook'], a: 1, e: 'O cartão é digitado no ambiente do PSP, que já é certificado.' },
      { q: 'Como representar valores monetários?', o: ['float', 'double', 'Decimal/inteiro em centavos, transportado como string', 'Número em notação científica'], a: 2, e: 'Evita erros de arredondamento do ponto flutuante binário.' }
    ],
    sims: ['payment']
  });

  /* ===================== 27. CARTEIRA DIGITAL ===================== */
  C.push({
    id: 'digital-wallet',
    num: 27,
    title: 'Carteira digital',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 12 (Digital Wallet)',
    short: 'Transferências entre carteiras a 1 milhão de TPS: 2PC, TC/C, Saga, event sourcing, CQRS e replicação com Raft.',
    objective: 'Projetar o backend de uma carteira digital (estilo PayPal) que transfere saldo entre contas a 1 milhão de transações por segundo, com correção transacional e histórico reprodutível para auditoria.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Transferir saldo entre duas carteiras; 1.000.000 TPS; disponibilidade 99,99%; <b>reprodutibilidade</b>: poder reconstruir qualquer saldo histórico a partir dos dados.</p>
        <p>Cada transferência = 2 operações (debitar e creditar) → <b>2 mi operações/s</b>. Se um nó de banco relacional sustenta ~1.000 TPS, seriam <b>2.000 nós</b>; a 10.000 TPS por nó, 200. Por isso o throughput por nó é decisivo no desenho.</p>` },
      { t: 'Primeira ideia: saldos em memória', html: `<p>Um mapa <code>conta → saldo</code> em Redis, particionado por <code>hash(conta) % N</code>; a configuração das partições fica no <b>ZooKeeper</b>; um <b>wallet service</b> stateless recebe a transferência, debita a conta A e credita a conta B. Problema: A e B estão em nós diferentes — se o serviço cair entre as duas escritas, o dinheiro some. Precisamos de <b>atomicidade distribuída</b>.</p>` },
      { t: 'Two-phase commit (2PC)', html: `<p>Um <b>coordenador</b> pede a todos os bancos que preparem a transação (<i>prepare</i>: executam e mantêm locks); se todos responderem “ok”, manda <i>commit</i>; senão, <i>abort</i>. Garantia forte e transparente para a aplicação, mas: locks seguram recursos durante toda a coordenação (lento), o coordenador é ponto único de falha e todos os bancos precisam suportar o protocolo (ex.: XA).</p>` },
      { t: 'Try-Confirm/Cancel (TC/C)', html: `<p>Compensação no nível do negócio, com duas fases de transações <b>locais e independentes</b>:</p>
        <ol><li><b>Try</b>: reserva — debita A (o saldo fica bloqueado/indisponível); em B, nada.</li><li><b>Confirm</b>: se tudo deu certo, credita B. <b>Cancel</b>: se algo falhou, devolve o valor a A.</li></ol>
        <p>Não segura locks entre fases e funciona com qualquer banco. Exige uma <b>tabela de status de fase</b> (para recuperar após crash) e tratar casos como <i>cancel</i> chegando antes do <i>try</i>. Sempre reservar o débito primeiro: um crédito prematuro poderia ser gasto pelo destinatário.</p>` },
      { t: 'Saga', html: `<p>Sequência <b>linear</b> de transações locais; se o passo <i>k</i> falha, executam-se as <b>compensações</b> dos passos anteriores em ordem reversa. Coordenação por <b>coreografia</b> (serviços reagem a eventos uns dos outros) ou <b>orquestração</b> (um coordenador dirige — preferível em fluxos financeiros, mais fácil de entender). TC/C pode executar operações em paralelo; Saga é sequencial e mais simples de raciocinar, mas a latência soma os passos.</p>` },
      { t: 'Event sourcing', html: `<p>Em vez de guardar só o saldo atual, guarda-se a <b>sequência imutável de eventos</b>. Fluxo: <b>comando</b> (“transferir R$ 10 de A para B”, na fila) → validação contra o estado → <b>evento</b> (“A debitado em R$ 10”) gravado → estado atualizado aplicando o evento. Como o estado é função determinística dos eventos, é possível <b>reproduzir</b> qualquer momento do passado — perfeito para auditoria.</p>` },
      { t: 'CQRS e desempenho', html: `<p><b>CQRS</b>: um lado só escreve (processa comandos e publica eventos); vários lados de leitura constroem visões otimizadas a partir dos eventos (saldo para consulta, extrato, relatórios), aceitando atraso.</p>
        <p>Para desempenho: comandos e eventos em <b>arquivos locais append-only</b> (com <b>mmap</b>) em vez de fila remota; estado em RocksDB local; <b>snapshots</b> periódicos para não reprocessar tudo. Para confiabilidade: o log de eventos é replicado com <b>Raft</b> (cada partição de contas é um grupo Raft). Transferências entre partições combinam event sourcing com TC/C ou Saga — o próprio coordenador também é event-sourced.</p>` }
    ],
    diagram: {
      height: 540,
      nodes: {
        user: { type: 'client', label: 'Usuário', x: 80, y: 270, w: 130 },
        api: { type: 'web', label: 'Wallet API', x: 260, y: 270, w: 150 },
        zk: { type: 'discovery', label: 'ZooKeeper\n(partições)', x: 260, y: 90, w: 150 },
        coord: { type: 'service', label: 'Coordenador', x: 470, y: 270, w: 170 },
        shardA: { type: 'nosql', label: 'Partição A\n(conta A)', x: 690, y: 150, w: 170 },
        shardB: { type: 'nosql', label: 'Partição B\n(conta B)', x: 690, y: 400, w: 170 },
        evlog: { type: 'storage', label: 'Event log\n(append-only)', x: 890, y: 150, w: 150 },
        raft: { type: 'replica', label: 'Réplicas Raft', x: 890, y: 300, w: 150 },
        read: { type: 'cache', label: 'Read model\n(CQRS)', x: 890, y: 460, w: 150 }
      },
      steps: [
        { title: 'Pedido de transferência', text: 'O usuário pede para transferir saldo da conta A para a conta B. A API é stateless.', nodes: ['user', 'api'], edges: [['user', 'api', 'transferir']] },
        { title: 'Saldos particionados', text: 'Saldos ficam em partições (ex.: em memória), localizadas via ZooKeeper. A e B podem estar em partições diferentes: duas escritas separadas não são atômicas.', nodes: ['zk', 'shardA', 'shardB'], edges: [['api', 'zk', 'onde está?'], ['api', 'shardA', '−R$'], ['api', 'shardB', '+R$']] },
        { title: 'Two-phase commit', text: 'Um coordenador manda prepare a todos (executam e seguram locks) e depois commit. Correto, mas lento e com o coordenador como ponto único de falha.', nodes: ['coord'], remove: ['api>shardA', 'api>shardB'], relabel: { coord: 'Coordenador\n2PC' }, edges: [['api', 'coord'], ['coord', 'shardA', 'prepare → commit'], ['coord', 'shardB', 'prepare → commit']] },
        { title: 'TC/C', text: 'Try reserva o débito em A (transação local); Confirm credita B. Nenhum lock atravessa as fases; uma tabela de status permite retomar após falhas.', relabel: { coord: 'Coordenador\nTC/C' }, edges: [['coord', 'shardA', 'Try: reserva'], ['coord', 'shardB', 'Confirm: credita']] },
        { title: 'Saga orquestrada', text: 'Passos locais em sequência: (1) debita A, (2) credita B. Simples de entender e auditar; latência é a soma dos passos.', relabel: { coord: 'Orquestrador\nSaga' }, edges: [['coord', 'shardA', '1. debita'], ['coord', 'shardB', '2. credita']] },
        { title: 'Compensação', text: 'Se o crédito em B falha, a Saga executa a compensação do passo anterior: estorna o débito de A. O dinheiro nunca some nem duplica.', relabel: { shardB: 'Partição B\n(falhou)' }, edges: [['coord', 'shardB', '2. credita — falhou', 'dashed'], ['coord', 'shardA', 'compensa: estorna']] },
        { title: 'Event sourcing', text: 'Cada partição valida comandos e grava eventos imutáveis num log append-only; o saldo é derivado deles e qualquer estado passado pode ser reproduzido.', relabel: { shardB: 'Partição B\n(conta B)', shardA: 'Partição A\n(comando → evento)' }, nodes: ['evlog'], edges: [['shardA', 'evlog', 'eventos']] },
        { title: 'Replicação com Raft', text: 'O log de eventos é replicado num grupo Raft: um líder e seguidores; um evento só vale depois de gravado na maioria.', nodes: ['raft'], edges: [['evlog', 'raft', 'Raft']] },
        { title: 'CQRS', text: 'Lados de leitura consomem os eventos e mantêm visões prontas para consulta (saldo, extrato), separadas do caminho de escrita.', nodes: ['read'], edges: [['raft', 'read', 'projeções']] }
      ]
    },
    tradeoffs: [
      { t: '2PC x TC/C', d: '2PC é transparente para a aplicação, mas segura locks e depende do coordenador. TC/C não bloqueia e funciona com qualquer banco, ao custo de lógica de compensação e estados intermediários visíveis.' },
      { t: 'TC/C x Saga', d: 'TC/C permite paralelizar as fases; Saga é linear, mais simples de raciocinar e auditar, com latência somada.' },
      { t: 'Coreografia x orquestração', d: 'Coreografia não tem coordenador central, mas o fluxo fica espalhado e difícil de depurar; orquestração centraliza a lógica num componente.' },
      { t: 'Event sourcing x estado atual', d: 'Event sourcing dá auditoria e reprodutibilidade completas, mas aumenta armazenamento e complexidade (snapshots, versionamento de eventos).' }
    ],
    interviewer: [
      { q: 'Por que não basta debitar A e creditar B com duas chamadas?', a: 'Se algo falhar entre as duas escritas, o dinheiro some ou duplica. É preciso atomicidade distribuída (2PC, TC/C ou Saga).' },
      { q: 'No TC/C, por que reservar o débito primeiro?', a: 'Se o crédito viesse antes e a operação fosse cancelada, o destinatário poderia já ter gasto o valor. Reservar o débito garante que o dinheiro existe e está bloqueado.' },
      { q: 'O que acontece numa Saga se o passo 2 falha?', a: 'Executam-se as compensações dos passos já concluídos em ordem reversa — aqui, estornar o débito de A.' },
      { q: 'Como o event sourcing ajuda na auditoria?', a: 'Os eventos imutáveis permitem reconstruir o saldo em qualquer instante e explicar cada mudança; o estado é uma função determinística do log.' },
      { q: 'Como tornar o event sourcing rápido e confiável?', a: 'Logs locais append-only com mmap, snapshots periódicos, estado em RocksDB e replicação do log com Raft.' }
    ],
    summary: [
      '1 mi TPS = 2 mi operações/s: throughput por nó define quantos nós.',
      'Saldos particionados exigem atomicidade distribuída.',
      '2PC (bloqueante) x TC/C (reserva + confirma/cancela) x Saga (passos + compensações).',
      'Event sourcing: comandos → eventos imutáveis → estado reprodutível.',
      'CQRS separa escrita de visões de leitura.',
      'Desempenho com mmap e snapshots; confiabilidade com Raft.'
    ],
    quiz: [
      { q: 'Qual a principal desvantagem do 2PC?', o: ['Não garante atomicidade', 'Segura locks durante a coordenação e depende de um coordenador', 'Só funciona com NoSQL', 'Não suporta rollback'], a: 1, e: 'É bloqueante e o coordenador é ponto único de falha.' },
      { q: 'No TC/C, o que acontece na fase Try de uma transferência?', o: ['Credita B', 'Reserva/debita o valor de A', 'Apaga A', 'Nada'], a: 1, e: 'O débito é reservado primeiro; o crédito vem no Confirm.' },
      { q: 'Numa Saga, como desfazer passos já concluídos?', o: ['Rollback do banco global', 'Transações de compensação em ordem reversa', 'Ignorar', 'Reiniciar o servidor'], a: 1, e: 'Cada passo tem uma compensação de negócio.' },
      { q: 'O que o event sourcing armazena como fonte da verdade?', o: ['Somente o saldo atual', 'A sequência imutável de eventos', 'Snapshots diários', 'Logs de erro'], a: 1, e: 'O estado é derivado dos eventos e pode ser reproduzido.' },
      { q: 'O que é CQRS?', o: ['Um tipo de banco', 'Separar o modelo de escrita (comandos) dos modelos de leitura', 'Um protocolo de consenso', 'Um algoritmo de cache'], a: 1, e: 'Command Query Responsibility Segregation.' },
      { q: 'Para que servem snapshots no event sourcing?', o: ['Apagar eventos', 'Evitar reprocessar todo o log ao reconstruir o estado', 'Criptografar', 'Substituir o Raft'], a: 1, e: 'Recupera-se o snapshot mais recente e aplica-se só os eventos posteriores.' }
    ],
    sims: ['payment']
  });

  /* ===================== 28. BOLSA DE VALORES ===================== */
  C.push({
    id: 'stock-exchange',
    num: 28,
    title: 'Bolsa de valores',
    ref: 'Alex Xu & Sahn Lam — System Design Interview Vol. 2, Cap. 13 (Stock Exchange)',
    short: 'Order book, matching engine determinístico, sequenciador, caminho crítico de baixa latência com mmap, market data e failover.',
    objective: 'Projetar uma bolsa eletrônica: receber ordens limite de corretoras, casá-las em tempo real por preço e tempo, publicar dados de mercado — com latência de microssegundos a milissegundos e resultado determinístico.',
    sections: [
      { t: 'Requisitos e estimativas', html: `<p>Ordens limite de compra e venda e cancelamento; execução (matching) em tempo real; dados de mercado (book e candles); checagens de risco (ex.: no máximo 1 milhão de ações de um papel por dia por usuário) e de saldo. 100 símbolos, ~1 bilhão de ordens/dia; disponibilidade 99,99%; latência baixa e <b>previsível</b> (p99 importa mais que a média).</p>
        <p>Pregão de 6,5 h ≈ 23.400 s → 10<sup>9</sup> ÷ 23.400 ≈ <b>43.000 ordens/s</b>; pico de abertura/fechamento ~5× ≈ <b>215.000/s</b>.</p>` },
      { t: 'Conceitos de mercado', html: `<ul><li><b>Corretora</b> (broker): intermediária entre investidor e bolsa; fala com a bolsa pelo protocolo <b>FIX</b>.</li>
        <li><b>Ordem limite</b>: compra/venda a um preço máximo/mínimo; <b>ordem a mercado</b>: executa já no melhor preço disponível.</li>
        <li><b>Order book</b>: lista de ofertas de compra (<i>bids</i>, preço decrescente) e de venda (<i>asks</i>, crescente) de um símbolo; a diferença entre o melhor ask e o melhor bid é o <b>spread</b>.</li>
        <li><b>Market data</b>: L1 (melhor bid/ask), L2 (profundidade por nível de preço), L3 (cada ordem); <b>candlestick</b> (abertura, máxima, mínima, fechamento e volume por intervalo).</li></ul>` },
      { t: 'Três fluxos', html: `<p><b>Trading flow</b> (caminho crítico, latência mínima): client gateway (autenticação, validação, rate limit) → <b>order manager</b> (risco, saldo) → <b>sequenciador</b> → <b>matching engine</b> → sequenciador de saída → order manager → gateway (execuções).</p>
        <p><b>Market data flow</b>: matching engine → <b>market data publisher</b> (monta candles e book L2) → data service → corretoras.</p>
        <p><b>Reporting flow</b>: fora do caminho crítico — reporter grava ordens e execuções para compliance, liquidação e conciliação.</p>` },
      { t: 'Order book e matching', html: `<p>Um book por símbolo. Cada <b>nível de preço</b> guarda uma <b>fila FIFO</b> (lista duplamente encadeada) de ordens; um mapa <code>order_id → nó</code> permite cancelar em O(1). Regra comum: <b>prioridade preço-tempo</b> — melhor preço primeiro; no mesmo preço, quem chegou antes. Uma ordem de compra que cruza o melhor ask executa (total ou parcialmente) contra as ordens mais antigas daquele nível; o que sobrar entra no book.</p>` },
      { t: 'Sequenciador e determinismo', html: `<p>O sequenciador carimba cada ordem de entrada (e cada execução de saída) com um <b>número sequencial sem lacunas</b>. Isso garante ordem justa, permite detectar mensagens perdidas e funciona como <b>event store</b>. O matching engine é <b>determinístico</b>: a mesma sequência de entrada sempre produz a mesma saída. Assim, uma réplica que reprocessa a mesma sequência chega ao mesmo estado — base do failover e da auditoria.</p>` },
      { t: 'Latência: tudo num servidor', html: `<p>Cada salto de rede custa dezenas de µs. Por isso o caminho crítico roda <b>num único servidor</b>: gateway, order manager, sequenciador e matching engine são processos que trocam eventos por <b>memória compartilhada (mmap</b> em <code>/dev/shm</code>), sem disco nem rede. Cada componente é um <b>loop single-thread</b> fixado num núcleo de CPU (<b>CPU pinning</b>): sem locks, sem troca de contexto, latência estável. Evitam-se pausas de garbage collector e alocações no caminho quente. O resultado são latências de dezenas de microssegundos no p99.</p>` },
      { t: 'Market data e justiça', html: `<p>O publisher mantém candles e o book L2 em <b>ring buffers</b> pré-alocados. A distribuição usa <b>multicast UDP</b> para que todos os participantes recebam ao mesmo tempo. <b>Colocation</b> (servidores da corretora no data center da bolsa) é um serviço pago: reduz a latência, mas não quebra a ordem justa do sequenciador.</p>` },
      { t: 'Resiliência e segurança', html: `<p>Matching engine em <b>hot-warm</b>: o primário processa e o secundário recebe a mesma sequência de eventos, mantendo estado idêntico (determinismo) sem publicar. Se o primário falha (heartbeat), o secundário assume em segundos. Para falhas de máquina inteira, replica-se o event store num cluster com <b>Raft</b>. Contra DDoS: separar serviços públicos dos privados, cachear dados de mercado, rate limiting e listas de permissão.</p>` }
    ],
    diagram: {
      height: 540,
      groups: [{ label: 'Servidor único · mmap', x: 196, y: 206, w: 788, h: 108, fromStep: 6 }],
      nodes: {
        broker: { type: 'client', label: 'Corretora\n(FIX)', x: 95, y: 260, w: 140 },
        gateway: { type: 'gateway', label: 'Client Gateway', x: 290, y: 260, w: 150 },
        om: { type: 'service', label: 'Order Manager\n(risco)', x: 470, y: 260, w: 150 },
        wallet: { type: 'db', label: 'Saldos\ne limites', x: 470, y: 90, w: 150 },
        seq: { type: 'idgen', label: 'Sequenciador', x: 680, y: 260, w: 150 },
        me: { type: 'service', label: 'Matching Engine\n(order books)', x: 890, y: 260, w: 150 },
        mdp: { type: 'worker', label: 'Market Data\nPublisher', x: 890, y: 450, w: 150 },
        ds: { type: 'cache', label: 'Data Service\n(candles, L2)', x: 680, y: 450, w: 170 },
        reporter: { type: 'worker', label: 'Reporter', x: 890, y: 90, w: 150 },
        repdb: { type: 'db', label: 'Reporting DB', x: 680, y: 90, w: 160 }
      },
      steps: [
        { title: 'Corretora e gateway', text: 'Corretoras enviam ordens via FIX ao client gateway, que autentica, valida o formato e aplica rate limiting — e nada mais, para não acrescentar latência.', nodes: ['broker', 'gateway'], edges: [['broker', 'gateway', 'ordem']] },
        { title: 'Order manager e risco', text: 'O order manager checa limites de risco e reserva saldo (ou ações) antes de a ordem seguir. Ordens rejeitadas param aqui.', nodes: ['om', 'wallet'], edges: [['gateway', 'om'], ['om', 'wallet', 'saldo / limites']] },
        { title: 'Sequenciador', text: 'Cada ordem recebe um número sequencial sem lacunas: define a ordem justa, permite detectar perdas e serve de event store para replay.', nodes: ['seq'], edges: [['om', 'seq', 'nº seq']] },
        { title: 'Matching engine', text: 'Um order book por símbolo, com filas FIFO por nível de preço. Casamento por prioridade preço-tempo; execuções voltam pelo sequenciador de saída.', nodes: ['me'], edges: [['seq', 'me', '', 'both']] },
        { title: 'Market data', text: 'O publisher monta candles e book L2 a partir das execuções; o data service distribui às corretoras (multicast, para todos receberem juntos).', nodes: ['mdp', 'ds'], edges: [['me', 'mdp', 'eventos'], ['mdp', 'ds'], ['ds', 'broker', 'market data', 'dashed']] },
        { title: 'Reporting fora do caminho crítico', text: 'Ordens e execuções são gravadas para compliance e liquidação de forma assíncrona — o caminho crítico nunca espera o banco.', nodes: ['reporter', 'repdb'], edges: [['me', 'reporter', 'execuções', 'dashed'], ['reporter', 'repdb']] },
        { title: 'Baixa latência com mmap', text: 'O caminho crítico roda num único servidor; componentes trocam eventos por memória compartilhada (mmap), cada um num loop single-thread fixado num núcleo de CPU.', relabel: { me: 'Matching Engine\n(1 thread, CPU fixa)' } },
        { title: 'Determinismo e failover', text: 'O matching engine é determinístico: um secundário reprocessa a mesma sequência e mantém estado idêntico, pronto para assumir se o primário falhar.', relabel: { me: 'Matching Engine\n(primário + hot-warm)', seq: 'Sequenciador\n(event store)' } }
      ]
    },
    tradeoffs: [
      { t: 'Servidor único x distribuído', d: 'Tudo num servidor com mmap elimina saltos de rede e dá latência de microssegundos; o preço é escalar verticalmente (shard por símbolo) e depender de failover bem feito.' },
      { t: 'Single-thread x multi-thread', d: 'Um loop por núcleo evita locks e troca de contexto, com latência estável; multi-thread tem mais vazão teórica, mas cauda de latência pior e não determinismo.' },
      { t: 'Hot-warm x cluster com consenso', d: 'Hot-warm é rápido e simples numa máquina; Raft entre máquinas tolera falha total de servidor, com custo de latência para replicar.' },
      { t: 'Multicast UDP x TCP', d: 'Multicast entrega a todos ao mesmo tempo (justiça) com pouca latência, mas exige tratar perda de pacotes (retransmissão por sequência).' }
    ],
    interviewer: [
      { q: 'Por que o matching engine precisa ser determinístico?', a: 'Para que réplicas reprocessando a mesma sequência de eventos cheguem ao mesmo estado — viabiliza failover, auditoria e replay.' },
      { q: 'Qual o papel do sequenciador?', a: 'Atribuir números sequenciais sem lacunas a entradas e saídas: ordem justa, detecção de perdas e um event store para recuperar estado.' },
      { q: 'Como cancelar uma ordem em O(1)?', a: 'Um mapa order_id → nó da lista duplamente encadeada no nível de preço; remove-se o nó diretamente.' },
      { q: 'Por que usar mmap em vez de Kafka no caminho crítico?', a: 'Kafka adiciona rede e disco (milissegundos). Memória compartilhada entre processos no mesmo servidor custa microssegundos.' },
      { q: 'Como garantir justiça na distribuição de market data?', a: 'Multicast para todos ao mesmo tempo e regras claras de colocation; a ordem de execução é sempre a do sequenciador.' }
    ],
    summary: [
      'Três fluxos: trading (crítico), market data e reporting (assíncrono).',
      'Order book por símbolo: níveis de preço com filas FIFO; prioridade preço-tempo.',
      'Sequenciador dá ordem justa e funciona como event store.',
      'Matching engine determinístico → hot-warm e replay.',
      'Baixa latência: um servidor, mmap, loops single-thread com CPU pinning.',
      'Market data via ring buffers e multicast.'
    ],
    quiz: [
      { q: 'O que é o spread?', o: ['Taxa da corretora', 'Diferença entre o melhor preço de venda (ask) e o de compra (bid)', 'Volume diário', 'Número de ordens'], a: 1, e: 'Quanto menor o spread, mais líquido o ativo.' },
      { q: 'Qual a regra de prioridade mais comum no matching?', o: ['Maior quantidade primeiro', 'Preço, depois tempo de chegada', 'Aleatória', 'Corretora com mais volume'], a: 1, e: 'Melhor preço vence; no mesmo preço, quem chegou antes.' },
      { q: 'Por que o caminho crítico roda num único servidor?', o: ['Economia de licença', 'Evitar saltos de rede e obter latência de microssegundos', 'Facilitar backups', 'Exigência do FIX'], a: 1, e: 'Comunicação via mmap custa muito menos que rede.' },
      { q: 'O que o determinismo do matching engine permite?', o: ['Executar mais rápido', 'Réplicas chegarem ao mesmo estado reprocessando a mesma sequência', 'Dispensar o sequenciador', 'Usar float para preços'], a: 1, e: 'É a base do hot-warm e da auditoria.' },
      { q: 'Onde fica o reporting (compliance, liquidação)?', o: ['No caminho crítico, síncrono', 'Fora do caminho crítico, assíncrono', 'No gateway', 'No navegador'], a: 1, e: 'Gravar em banco no caminho crítico aumentaria a latência.' },
      { q: 'Qual estrutura permite cancelar uma ordem em O(1)?', o: ['Array ordenado', 'Mapa order_id → nó de lista duplamente encadeada', 'Árvore B em disco', 'Fila simples'], a: 1, e: 'Acesso direto ao nó e remoção sem varrer o nível de preço.' }
    ],
    sims: []
  });
})();
