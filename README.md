# Estudos para entrevistas técnicas

Três apps estáticos (HTML, CSS e JavaScript, sem build), instaláveis como PWA e com funcionamento offline:

| Pasta | App |
|---|---|
| [`leetcode/`](leetcode/) | LeetCode por padrões: 24 padrões, 159 exercícios em JS e Python, testes de desempenho, revisão espaçada, entrevista simulada |
| [`system-design/`](system-design/) | System Design: 29 capítulos (vol. 1 e 2 de *System Design Interview*), 13 simuladores, desafios, flashcards |
| [`comportamental/`](comportamental/) | Entrevista comportamental: STAR, 107 perguntas (PT/EN), banco de histórias, prática com gravação |

Publicado em https://campos2504.github.io/estudos/

## Rodar localmente

Cada app abre com dois cliques no `index.html` da pasta. Para ter tudo (Python no LeetCode, instalação, offline), sirva por http:

```bash
node leetcode/tools/serve.js 8080   # http://localhost:8080 (serve a pasta do app)
```

## Atualizar a versão publicada

Depois de alterar arquivos de um app, atualize a lista de cache dele (para que quem instalou receba a nova versão) e faça push:

```bash
node leetcode/tools/build-sw-list.js
node system-design/tools/build-sw-list.js
git add -A && git commit -m "..." && git push
```

No app comportamental, incremente `VERSION` em `comportamental/sw.js` (o `tools/validar.js` confere se a lista de arquivos está completa).
