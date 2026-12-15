# Estudo Comportamental

App de estudo para **entrevista comportamental** (behavioral interview), em português, com os termos em inglês usados no mercado ("Tell me about yourself", Leadership Principles). Usa o mesmo sistema visual dos apps irmãos *Estudo LeetCode* e *Estudo de System Design*, com acento violeta.

HTML, CSS e JavaScript puros: não precisa de build nem de dependências. Funciona aberto como arquivo e por servidor, e pode ser instalado como app (PWA) no celular.

## Como abrir

- **Direto:** abra `index.html` no navegador. Tudo funciona, exceto a instalação como app e o modo offline. A gravação de áudio depende do navegador permitir microfone em `file://`.
- **Com servidor (recomendado):**
  ```sh
  node tools/serve.js        # http://localhost:8080
  node tools/serve.js 3000   # outra porta
  ```
  Em `localhost` a gravação de áudio, o service worker e a instalação funcionam.
- **Tema:** botão no topo, ou `?theme=light` / `?theme=dark` na URL.

## Como instalar no celular

Publique a pasta em qualquer hospedagem estática com HTTPS (GitHub Pages, Netlify etc.) e abra no celular:

- **Android (Chrome):** menu → "Instalar app". Também aparece em *Dados → Instalar*.
- **iPhone/iPad (Safari):** Compartilhar → "Adicionar à Tela de Início".

Depois da primeira visita, o app funciona offline.

## O que tem

- **Fundamentos** (11 aulas, 41 passos): o que a entrevista avalia; método STAR e as variações CAR, SOAR e STAR-L, com resposta fraca e resposta forte anotadas lado a lado; "Tell me about yourself" (presente, passado, futuro); "Why this company?" e "Why are you leaving?"; fracassos e pontos fracos; perguntas para fazer ao entrevistador; armadilhas comuns; diferenças por senioridade (júnior, pleno, sênior e staff); os 16 Amazon Leadership Principles e como mapear suas histórias a eles; como montar o banco de histórias; entrevistas em inglês (frases, conectores, vocabulário de impacto e erros comuns de quem fala português).
- **Banco de perguntas** (107): 15 categorias (motivação mais 14 competências: liderança, conflito, falha, ambiguidade, prioridade, influência sem autoridade, feedback, impacto, equipe, cliente, inovação, aprendizado, decisão com dados e ética). Cada pergunta tem versão em inglês, o que o entrevistador quer avaliar, sinais de resposta forte, sinais de alerta, follow-ups comuns, competências, LPs e empresas onde é comum (Amazon, Google, Meta). Busca e filtros.
- **Banco de histórias:** editor STAR com contagem de palavras e tempo de fala por campo (140 palavras/min), proporção entre as partes, dicas enquanto você escreve ("use 'eu'", "inclua um número", "qual foi o conflito?"), versão curta (1 min) com rascunho automático, versão longa (3 min), competências e LPs marcados, e as perguntas que a história responde.
- **Matriz de cobertura:** competências × histórias e LPs × histórias, com as lacunas destacadas ("nenhuma história de falha").
- **Sugestão de história** para cada pergunta, a partir das competências e LPs marcados.
- **Prática:** sorteio filtrado por categoria, empresa e idioma (português, inglês ou alternado); cronômetro com meta de 2 a 3 minutos; gravação de áudio (MediaRecorder, salva no IndexedDB); autoavaliação com 6 critérios e nota de 0 a 10; anotações.
- **Entrevista simulada** de 30 ou 45 minutos: "Tell me about yourself", 3 ou 4 perguntas de categorias diferentes, follow-ups sorteados ("Qual foi o SEU papel exatamente?", "E se fosse de novo?") e "Do you have any questions for us?". Cronômetro por resposta, gravação opcional e relatório final.
- **Histórico:** gráfico da evolução das notas, critérios mais esquecidos, média por categoria, práticas com gravações e simulações.
- **Revisão espaçada:** cada história volta para ser reensaiada em 1, 3, 7 e 14 dias. O total pendente aparece na home e na navegação.
- **Dados:** exportar e importar em JSON (mesclar ou substituir). As gravações ficam só no navegador e não entram no arquivo.

Sem microfone, sem permissão ou sem suporte a gravação, o app avisa e a prática segue normalmente.

## Estrutura

```
index.html               shell, navegação (topo no desktop, barra inferior no celular)
manifest.webmanifest     PWA
sw.js                    service worker: pré-cache versionado + stale-while-revalidate
css/styles.css           tokens (escuro/claro), layout mobile-first
icons/                   SVG, 192, 512, maskable e apple-touch-icon
js/content/              base.js (competências, 16 LPs, follow-ups, checklist),
                         aulas.js, perguntas-1.js e perguntas-2.js
js/util.js               armazenamento, análise de texto, revisão espaçada, cronômetro
js/recorder.js           MediaRecorder + IndexedDB
js/pages/                uma tela por arquivo
js/app.js                roteamento por hash e tema
tools/                   serve, validar, verificar, gravacao, icons
```

Os dados do usuário ficam no `localStorage` (chave `bh-estudo-v1`) e as gravações no IndexedDB (`bh-audio`).

## Verificação

```sh
node tools/validar.js     # estrutura do conteúdo, ids, LPs, inglês, SRS, import/export, lista do SW
node tools/verificar.js   # Chrome headless: todas as rotas no celular e no desktop, fluxos, SW e offline
node tools/gravacao.js    # gravação real com o microfone falso do Chrome
node tools/icons.js       # regenera os ícones a partir do SVG
```

`verificar.js` sobe o `serve.js`, visita as 236 rotas (todas as aulas e perguntas) em 390×844 e 1440×900, nos dois temas, e falha se houver erro de console ou overflow horizontal. Também cria uma história, pratica sem microfone, faz uma simulada completa, revisa, exporta e importa, desliga o servidor e recarrega offline. As screenshots são salvas como `bh-*.png` em `$TMPDIR`, ou na pasta indicada em `--shots=`.

Ao alterar arquivos do app, incremente `VERSION` em `sw.js` para os usuários receberem a versão nova.
