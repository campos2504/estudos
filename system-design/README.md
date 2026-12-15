# Estudo de System Design (interativo, em português)

App web **100% estático** para aprender System Design de forma prática: 29 capítulos com diagramas que se constroem passo a passo, 13 simuladores, desafios de "monte a arquitetura", treino de estimativas, flashcards com repetição espaçada, glossário e entrevista simulada.

O conteúdo foi escrito com palavras próprias, seguindo a ordem do livro **System Design Interview – An Insider's Guide** (Alex Xu, vol. 1 e vol. 2, este com Sahn Lam), além de conceitos de **Designing Data-Intensive Applications** (Martin Kleppmann) e do **ByteByteGo**. Cada capítulo indica o capítulo de referência do livro.

## Como abrir

Não precisa instalar nada, compilar nem rodar servidor:

1. Abra a pasta `estudo-system-design` no Finder.
2. Dê dois cliques em **`index.html`** (abre no navegador padrão).

Funciona offline, via `file://`.

### Como app (PWA) no celular ou no computador

Servido por http(s), o app é instalável e funciona offline:

```bash
node tools/serve.js 8080   # http://localhost:8080
```

No Chrome/Android aparece "Instalar app"; no iPhone use Compartilhar → Adicionar à Tela de Início. Para usar no celular, o app precisa estar publicado (ex.: GitHub Pages).

Depois de alterar arquivos, atualize a lista do service worker para que a nova versão chegue a quem já instalou:

```bash
node tools/build-sw-list.js
```

> O progresso (capítulos lidos, quizzes, desafios, flashcards, anotações da entrevista e tema) fica salvo no `localStorage` **deste navegador**. O botão **Resetar** na página inicial apaga tudo.

## O que tem

| Área | Conteúdo |
|---|---|
| **Trilha (29 capítulos)** | **Vol. 1:** 0 Fundamentos · 1 Escalando de zero a milhões · 2 Estimativas · 3 Framework de 4 passos · 4 Rate Limiter · 5 Consistent Hashing · 6 Key-Value Store · 7 IDs únicos (Snowflake) · 8 Encurtador de URL · 9 Web Crawler · 10 Notificações · 11 News Feed · 12 Chat · 13 Autocomplete · 14 YouTube · 15 Google Drive<br>**Vol. 2:** 16 Proximity Service · 17 Nearby Friends · 18 Google Maps · 19 Fila de mensagens distribuída · 20 Monitoramento de métricas · 21 Agregação de cliques em anúncios · 22 Reserva de hotel · 23 E-mail distribuído · 24 Object Storage (S3) · 25 Leaderboard · 26 Pagamentos · 27 Carteira digital · 28 Bolsa de valores |
| **Cada capítulo** | Objetivo, seções curtas, **diagrama em SVG construído passo a passo** ("Próximo passo" adiciona componentes e explica por quê), trade-offs, perguntas que o entrevistador faz (com resposta), resumo, links para simuladores/desafio e **quiz** de 5–6 perguntas com explicação |
| **Simuladores (13)** | Consistent Hashing (anel, nós virtuais, chaves movidas x hash % N) · Rate Limiter (5 algoritmos em tempo real, rajadas, linha do tempo 200/429) · Cache (LRU/LFU/FIFO/ótimo + cache-aside/write-through/write-back animados) · Load Balancer (RR, weighted, least connections, IP hash, health check) · Snowflake (64 bits clicáveis, decodificação) · Encurtador (base62 passo a passo, hash+colisão x contador) · Trie/Autocomplete (top-k e custo da consulta) · Replicação & Quorum (N/W/R, nós caindo, CAP, read repair, hinted handoff) · Sharding (range, hash, consistent hashing, diretório, celebridade, resharding) · Geohash & Proximidade (células, vizinhas, problema de borda, quadtree) · Fila de mensagens estilo Kafka (partições, consumer groups, offsets, rebalanceamento, at-least/at-most-once) · Leaderboard (sorted set, skip list, sharding por faixa) · Pagamento idempotente & Saga (falhas injetáveis, ledger de dupla entrada, compensação) |
| **Desafios (13)** | Monte a arquitetura clicando na paleta, arrastando e conectando componentes; avaliação por checklist de requisitos com nota, explicação do que faltou e solução de referência |
| **Entrevista simulada** | Sorteio entre 24 problemas, cronômetro por fase (5/15/20/5 min), checklist de perguntas, anotações por fase e autoavaliação com gabarito |
| **Flashcards** | 129 cartas cobrindo todos os capítulos, sistema Leitner (5 caixas), atalhos de teclado (Espaço, 1, 2, 3) |
| **Estimativas** | Tabelas (potências de 2, latências, disponibilidade), exercícios gerados aleatoriamente com correção por ordem de grandeza e resolução passo a passo, e calculadora |
| **Glossário** | 126 termos pesquisáveis com link para o capítulo |

Tema escuro (padrão) e claro. No celular: barra de navegação inferior, diagramas com pinça/zoom e swipe entre passos, desafios montados por toque e flashcards com swipe.

## Estrutura

```
index.html
css/styles.css
js/util.js            utilitários, hash, formatação, progresso (localStorage)
js/diagram.js         renderizador de diagramas SVG (caixas + setas)
js/app.js             roteamento por hash (#/, #/capitulo/:id, #/sim/:id, #/desafio/:id, …)
js/content/*.js       dados: capítulos, flashcards, glossário, desafios, entrevista, estimativas
js/sims/*.js          um simulador por arquivo (window.SD_SIMS)
js/pages/*.js         páginas (início, capítulo, simuladores, desafios, entrevista, flashcards, estimativas/glossário)
tools/validar.js      validação estrutural do conteúdo (Node)
```

Somente `<script src>` clássicos (sem ES modules, sem `fetch` de arquivos locais e sem CDN), para funcionar abrindo o arquivo direto. Arquivos de PWA: `manifest.webmanifest`, `sw.js`, `js/pwa.js`, `icons/`, `tools/serve.js`, `tools/build-sw-list.js`.

### Rotas

`#/` · `#/trilha` · `#/capitulo/:id` · `#/sims` · `#/sim/:id` · `#/desafios` · `#/desafio/:id` · `#/entrevista` · `#/flashcards` · `#/estimativas` · `#/glossario`

## Verificação (para quem for editar)

```bash
# sintaxe de todos os scripts
for f in $(find js -name '*.js'); do node --check "$f"; done

# estrutura do conteúdo: capítulos, quizzes válidos, diagramas sem nós sobrepostos,
# soluções de referência dos desafios tirando 100, geradores de exercícios, etc.
node tools/validar.js
```

### Como adicionar conteúdo

- **Capítulo**: `window.SD_CHAPTERS.push({...})` num arquivo de `js/content/` (veja os existentes; o diagrama usa `nodes` com posições num viewBox de 1000 px de largura e `steps` com `nodes`, `edges`, `remove` e `relabel`).
- **Flashcard**: adicione uma linha `[idDoCapitulo, frente, verso]` em `js/content/flashcards.js` (no fim da lista, para não mudar os IDs existentes).
- **Desafio**: objeto em `js/content/challenges.js` com `checks` (`has`, `any`, `min`, `edge`) e `reference`.
- **Simulador**: `window.SD_SIMS['id'] = { title, ch, desc, mount(root) { …; return cleanup } }` e inclua o `<script>` no `index.html` (a ordem na lista é calculada automaticamente).
