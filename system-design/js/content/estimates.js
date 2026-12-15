/* Tabelas de referência e geradores de exercícios de estimativa */
(function () {
  'use strict';
  var SD = window.SD;
  var DAY = 86400;

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function f(n, d) { return SD.fmt(n, d == null ? 2 : d); }

  window.SD_ESTIMATES = {
    powers: [
      ['2^10', '1.024', '≈ 1 mil', '1 KB (kilobyte)'],
      ['2^20', '1.048.576', '≈ 1 milhão', '1 MB (megabyte)'],
      ['2^30', '1.073.741.824', '≈ 1 bilhão', '1 GB (gigabyte)'],
      ['2^40', '≈ 1,1 × 10^12', '≈ 1 trilhão', '1 TB (terabyte)'],
      ['2^50', '≈ 1,13 × 10^15', '≈ 1 quatrilhão', '1 PB (petabyte)']
    ],
    latency: [
      ['Referência ao cache L1', 0.5],
      ['Branch mispredict', 5],
      ['Referência ao cache L2', 7],
      ['Lock/unlock de mutex', 100],
      ['Referência à memória principal', 100],
      ['Comprimir 1 KB com Zippy/Snappy', 10000],
      ['Enviar 2 KB numa rede de 1 Gbps', 20000],
      ['Leitura aleatória de 4 KB em SSD', 150000],
      ['Ler 1 MB sequencial da memória', 250000],
      ['Round trip dentro do mesmo data center', 500000],
      ['Ler 1 MB sequencial de SSD', 1000000],
      ['Seek de disco (HDD)', 10000000],
      ['Ler 1 MB sequencial da rede (1 Gbps)', 10000000],
      ['Ler 1 MB sequencial de disco (HDD)', 30000000],
      ['Pacote Califórnia → Holanda → Califórnia', 150000000]
    ],
    availability: [
      ['99%', '3,65 dias', '7,31 h', '14,4 min'],
      ['99,9%', '8,77 h', '43,8 min', '1,44 min'],
      ['99,99%', '52,6 min', '4,38 min', '8,64 s'],
      ['99,999%', '5,26 min', '26,3 s', '864 ms'],
      ['99,9999%', '31,6 s', '2,63 s', '86,4 ms']
    ],
    tips: [
      '1 dia ≈ 86.400 s ≈ 10^5 s',
      '1 milhão de req/dia ≈ 12 QPS',
      '1 bilhão de req/dia ≈ 12.000 QPS',
      'Pico ≈ 2× a média (diga a premissa)',
      '1 ano ≈ 3,15 × 10^7 s',
      '1 KB × 1 bilhão = 1 TB'
    ],
    generators: [
      function social() {
        var mau = pick([200, 300, 500]) * 1e6, pct = pick([0.5, 0.6]), posts = pick([2, 3]), media = pick([0.1, 0.2]), size = pick([1, 2]), years = 5;
        var dau = mau * pct, perDay = dau * posts, qps = perDay / DAY, peak = qps * 2;
        var mediaDay = perDay * media * size * 1e6, total = mediaDay * 365 * years;
        return {
          title: 'Rede social estilo Twitter',
          text: SD.fmtBig(mau) + ' de usuários ativos mensais; ' + (pct * 100) + '% usam o app todo dia. Cada usuário diário publica ' + posts + ' posts/dia. ' + (media * 100) + '% dos posts têm mídia de ' + size + ' MB. Pico = 2× a média. Mídia guardada por ' + years + ' anos (ignore replicação).',
          fields: [
            { label: 'QPS médio de publicação', unit: 'posts/s', value: qps },
            { label: 'QPS de pico', unit: 'posts/s', value: peak },
            { label: 'Armazenamento de mídia por dia', unit: 'TB', value: mediaDay / 1e12 },
            { label: 'Armazenamento de mídia em ' + years + ' anos', unit: 'PB', value: total / 1e15 }
          ],
          steps: [
            'DAU = ' + SD.fmtBig(mau) + ' × ' + pct + ' = <b>' + SD.fmtBig(dau) + '</b>',
            'Posts/dia = ' + SD.fmtBig(dau) + ' × ' + posts + ' = <b>' + SD.fmtBig(perDay) + '</b>',
            'QPS = ' + SD.fmtBig(perDay) + ' ÷ 86.400 ≈ <b>' + f(qps, 0) + '</b> (atalho: ÷ 10^5 ≈ ' + f(perDay / 1e5, 0) + ')',
            'Pico = 2 × ' + f(qps, 0) + ' ≈ <b>' + f(peak, 0) + '</b>',
            'Mídia/dia = ' + SD.fmtBig(perDay) + ' × ' + media + ' × ' + size + ' MB = <b>' + SD.fmtBytes(mediaDay) + '</b>',
            'Em ' + years + ' anos = ' + SD.fmtBytes(mediaDay) + ' × 365 × ' + years + ' ≈ <b>' + SD.fmtBytes(total) + '</b>'
          ]
        };
      },
      function shortener() {
        var writes = pick([50, 100, 200]) * 1e6, ratio = pick([10, 100]), years = pick([5, 10]), size = pick([100, 200, 500]);
        var wq = writes / DAY, rq = wq * ratio, records = writes * 365 * years, storage = records * size;
        return {
          title: 'Encurtador de URL',
          text: SD.fmtBig(writes) + ' URLs encurtadas por dia. Razão leitura:escrita de ' + ratio + ':1. Serviço roda por ' + years + ' anos. Cada registro ocupa ~' + size + ' bytes.',
          fields: [
            { label: 'QPS de escrita', unit: 'req/s', value: wq },
            { label: 'QPS de leitura', unit: 'req/s', value: rq },
            { label: 'Total de registros', unit: 'bilhões', value: records / 1e9 },
            { label: 'Armazenamento total', unit: 'TB', value: storage / 1e12 }
          ],
          steps: [
            'Escrita = ' + SD.fmtBig(writes) + ' ÷ 86.400 ≈ <b>' + f(wq, 0) + '/s</b>',
            'Leitura = ' + f(wq, 0) + ' × ' + ratio + ' ≈ <b>' + f(rq, 0) + '/s</b>',
            'Registros = ' + SD.fmtBig(writes) + ' × 365 × ' + years + ' = <b>' + SD.fmtBig(records) + '</b>',
            'Storage = ' + SD.fmtBig(records) + ' × ' + size + ' B ≈ <b>' + SD.fmtBytes(storage) + '</b>',
            'Base62: 62^7 ≈ 3,5 tri ≥ ' + SD.fmtBig(records) + ' → 7 caracteres bastam' + (records > 3.5e12 ? ' (aqui precisaria de 8!)' : '')
          ]
        };
      },
      function chat() {
        var dau = pick([50, 100, 500]) * 1e6, msgs = pick([20, 40, 100]), size = pick([100, 200]);
        var perDay = dau * msgs, qps = perDay / DAY, peak = qps * 2, storageDay = perDay * size;
        return {
          title: 'App de chat',
          text: SD.fmtBig(dau) + ' de usuários ativos por dia; cada um envia ' + msgs + ' mensagens/dia de ~' + size + ' bytes. Pico = 2× a média.',
          fields: [
            { label: 'Mensagens por segundo (média)', unit: 'msg/s', value: qps },
            { label: 'Mensagens por segundo (pico)', unit: 'msg/s', value: peak },
            { label: 'Armazenamento por dia', unit: 'GB', value: storageDay / 1e9 },
            { label: 'Armazenamento por ano', unit: 'TB', value: storageDay * 365 / 1e12 }
          ],
          steps: [
            'Mensagens/dia = ' + SD.fmtBig(dau) + ' × ' + msgs + ' = <b>' + SD.fmtBig(perDay) + '</b>',
            'Média = ' + SD.fmtBig(perDay) + ' ÷ 86.400 ≈ <b>' + f(qps, 0) + '/s</b>',
            'Pico = 2 × média ≈ <b>' + f(peak, 0) + '/s</b>',
            'Storage/dia = ' + SD.fmtBig(perDay) + ' × ' + size + ' B = <b>' + SD.fmtBytes(storageDay) + '</b>',
            'Storage/ano = ' + SD.fmtBytes(storageDay) + ' × 365 ≈ <b>' + SD.fmtBytes(storageDay * 365) + '</b>'
          ]
        };
      },
      function video() {
        var dau = pick([5, 10, 20]) * 1e6, up = pick([0.01, 0.05, 0.1]), size = pick([100, 300, 500]), views = pick([3, 5]), price = 0.02;
        var uploads = dau * up, storageDay = uploads * size * 1e6, viewBytes = dau * views * size * 1e6;
        var cost = viewBytes / 1e9 * price;
        return {
          title: 'Plataforma de vídeo',
          text: SD.fmtBig(dau) + ' DAU. ' + (up * 100) + '% sobem 1 vídeo por dia; vídeo médio de ' + size + ' MB. Cada usuário assiste ' + views + ' vídeos/dia (considere o vídeo inteiro de ' + size + ' MB). CDN custa US$ 0,02 por GB servido.',
          fields: [
            { label: 'Uploads por dia', unit: 'vídeos', value: uploads },
            { label: 'Armazenamento novo por dia', unit: 'TB', value: storageDay / 1e12 },
            { label: 'Custo diário de CDN', unit: 'US$', value: cost }
          ],
          steps: [
            'Uploads/dia = ' + SD.fmtBig(dau) + ' × ' + up + ' = <b>' + SD.fmtBig(uploads) + '</b>',
            'Storage/dia = ' + SD.fmtBig(uploads) + ' × ' + size + ' MB = <b>' + SD.fmtBytes(storageDay) + '</b>',
            'Bytes servidos = ' + SD.fmtBig(dau) + ' × ' + views + ' × ' + size + ' MB = ' + SD.fmtBytes(viewBytes),
            'Custo = ' + f(viewBytes / 1e9, 0) + ' GB × US$ 0,02 ≈ <b>US$ ' + f(cost, 0) + '/dia</b> — por isso só vídeos populares vão para a CDN'
          ]
        };
      },
      function cache() {
        var qps = pick([10, 20, 50]) * 1e3, size = pick([1, 2, 5]), hot = 0.2, node = 64;
        var reads = qps * DAY, mem = reads * size * 1e3 * hot, nodes = Math.ceil(mem / (node * 1e9));
        return {
          title: 'Dimensionando um cache',
          text: 'Uma API recebe em média ' + SD.fmt(qps) + ' leituras/s, cada resposta com ~' + size + ' KB. Pela regra 80/20, queremos cachear 20% dos dados lidos por dia. Cada nó de cache tem ' + node + ' GB de RAM.',
          fields: [
            { label: 'Leituras por dia', unit: 'bilhões', value: reads / 1e9 },
            { label: 'Memória de cache necessária', unit: 'GB', value: mem / 1e9 },
            { label: 'Nós de cache', unit: 'nós', value: nodes }
          ],
          steps: [
            'Leituras/dia = ' + SD.fmt(qps) + ' × 86.400 ≈ <b>' + SD.fmtBig(reads) + '</b>',
            'Bytes lidos/dia = ' + SD.fmtBig(reads) + ' × ' + size + ' KB = ' + SD.fmtBytes(reads * size * 1e3),
            'Cache (20%) = <b>' + SD.fmtBytes(mem) + '</b>',
            'Nós = ' + f(mem / 1e9, 0) + ' GB ÷ ' + node + ' GB ≈ <b>' + nodes + '</b> (some réplicas/margem na prática)'
          ]
        };
      },
      function servers() {
        var dau = pick([10, 50, 100]) * 1e6, req = pick([20, 50]), peakF = pick([2, 3]), cap = pick([500, 1000, 2000]);
        var avg = dau * req / DAY, peak = avg * peakF, n = Math.ceil(peak / cap);
        return {
          title: 'Quantos servidores de API?',
          text: SD.fmtBig(dau) + ' DAU fazendo ' + req + ' requisições/dia cada. Pico = ' + peakF + '× a média. Cada servidor aguenta ~' + SD.fmt(cap) + ' QPS.',
          fields: [
            { label: 'QPS médio', unit: 'req/s', value: avg },
            { label: 'QPS de pico', unit: 'req/s', value: peak },
            { label: 'Servidores no pico', unit: 'servidores', value: n }
          ],
          steps: [
            'Requisições/dia = ' + SD.fmtBig(dau) + ' × ' + req + ' = ' + SD.fmtBig(dau * req),
            'Média = ÷ 86.400 ≈ <b>' + f(avg, 0) + ' QPS</b>',
            'Pico = × ' + peakF + ' ≈ <b>' + f(peak, 0) + ' QPS</b>',
            'Servidores = ' + f(peak, 0) + ' ÷ ' + SD.fmt(cap) + ' ≈ <b>' + n + '</b> (+ margem N+1/N+2 para falhas)'
          ]
        };
      }
    ]
  };
})();
