# Estudo LeetCode — por padrões

App para aprender a resolver problemas de LeetCode **por padrões**, do mais simples (Two Pointers) ao mais difícil (Programação Dinâmica 2D). São 24 padrões e 159 exercícios, em JavaScript e Python.

## O que tem

- **Aula passo a passo** de cada padrão: a ideia, por que funciona, sinais no enunciado, templates, armadilhas e complexidade, com **animações** que executam o algoritmo um passo por vez.
- **Exercícios em ordem de dificuldade** com editor, testes automáticos, dicas progressivas e solução comentada, em **JavaScript ou Python**.
- **Testes de desempenho**: 110 exercícios têm entradas grandes. Uma solução correta mas lenta (ex.: O(n²) quando o padrão dá O(n)) é reprovada com a complexidade esperada. O exercício só conta como resolvido quando passa nos dois.
- **Revisão espaçada**: exercícios resolvidos voltam em 1, 3, 7, 21 e 60 dias para serem refeitos do zero, sem o nome do padrão.
- **Prática mista (modo cego)**: exercícios sorteados sem revelar o padrão; no fim você diz qual padrão usou.
- **Entrevista simulada**: 45 minutos, 2 problemas, explicação da abordagem e complexidade antes de codar, resumo e autoavaliação.
- **Diário de erros**: ao falhar, marque o motivo (off-by-one, caso de borda, complexidade…) e acompanhe onde você mais erra.
- **Reconhecimento**: quiz "qual padrão resolve este problema?".
- **Configurações**: linguagem padrão, "explicar antes de codar", exportar/importar progresso.

## Como abrir

**No computador, sem instalar nada:** dois cliques em `index.html`. Tudo funciona, exceto o Python (o navegador bloqueia o Python em arquivos abertos direto do disco).

**Completo, com Python e instalável como app:**

```bash
node tools/serve.js 8080   # abra http://localhost:8080
```

O Python (Pyodide) é baixado uma vez (~10 MB) e depois funciona offline.

**No celular:** publique a pasta (ex.: GitHub Pages) e abra o endereço. No Android/Chrome aparece "Instalar app"; no iPhone use Compartilhar → Adicionar à Tela de Início. O layout do exercício no celular usa abas (Enunciado | Código | Resultado) e uma barra de teclas rápidas acima do teclado.

O progresso fica salvo no navegador (`localStorage`). Use Configurações → Exportar para levar para outro aparelho.

## Trilha

| Fase | # | Padrão |
|------|---|--------|
| Arrays e strings | 01 | Two Pointers |
| | 02 | Hash Map / Hash Set |
| | 03 | Sliding Window |
| | 04 | Prefix Sum |
| | 05 | Kadane (Subarray Máximo) |
| | 06 | Matrizes: Percurso e Transformação |
| Pilhas, filas, busca e listas | 07 | Stack & Monotonic Stack |
| | 08 | Fila Monotônica (Deque) |
| | 09 | Binary Search |
| | 10 | Linked List: Fast & Slow + Reversão |
| | 11 | Design de Estruturas (LRU e cia.) |
| Árvores, heaps e recursão | 12 | Árvores: DFS |
| | 13 | Árvores: BFS |
| | 14 | Heap / Top K |
| | 15 | Intervalos & Greedy |
| | 16 | Backtracking |
| Grafos e tries | 17 | Grafos: DFS & BFS |
| | 18 | Grafos com Peso: Dijkstra, Bellman-Ford e MST |
| | 19 | Ordenação Topológica & Union-Find |
| | 20 | Trie |
| Bits e matemática | 21 | Manipulação de Bits |
| | 22 | Matemática & Simulação |
| Programação dinâmica | 23 | Programação Dinâmica 1D |
| | 24 | Programação Dinâmica 2D |

## Editor

- `Cmd/Ctrl + Enter` roda os testes; `Tab` / `Shift + Tab` indentam.
- Autocomplete enquanto digita: palavras-chave, funções e métodos mais usados (`Math.`, `Map`, `heapq.`, métodos de array/string…) e nomes do seu próprio código. `↑`/`↓` escolhem, `Tab` ou `Enter` aceitam, `Esc` fecha, `Ctrl + Espaço` abre na hora. Desligado na entrevista simulada.
- Verificação enquanto digita (também desligada na entrevista): sublinha o erro, pinta a linha e lista os problemas embaixo do editor (clique para ir até a linha).
  - JavaScript: erros de sintaxe (pelo [acorn](https://github.com/acornjs/acorn), em `js/vendor/`), variável não declarada (`len(arr)`, nome digitado errado), `const` reatribuída, `.length()`.
  - Python: parêntese ou string sem fechar, `:` que falta, indentação, e costumes de JS (`&&`, `||`, `!`, `++`, `true`, `null`, `else if`, `.push`). O erro exato do Python aparece ao executar.
  - Erros ao executar mostram a linha (também em JS) e ficam marcados no editor.
  - `node tools/validate-lint.js` confere que nenhuma solução de referência gera falso alarme.
- `console.log` (JS) e `print` (Python) aparecem em cada teste.
- `ListNode` e `TreeNode` já existem, como no LeetCode. Em Python, os imports comuns (`collections`, `heapq`, `List`, `Optional`…) já estão disponíveis.
- O código roda isolado num Web Worker com limite de tempo, então um loop infinito não trava a página.

## Estrutura

```
index.html
css/styles.css
js/app.js              rotas e telas
js/workspace.js        tela do exercício (editor, testes, desempenho, diário de erros)
js/study.js            prática mista, reconhecimento, diário, configurações
js/srs.js              revisão espaçada
js/interview.js        entrevista simulada
js/visualizer.js       player das animações
js/editor.js           editor com destaque de sintaxe (JS e Python)
js/runner.js           executores JS e Python (Pyodide) em Web Workers, com timeout
js/runner-core.js      motor de testes e julgamento (compartilhado com o Node)
js/py-harness.js       executor Python (o mesmo no navegador e no python3 local)
js/pwa.js, sw.js, manifest.webmanifest, icons/   app instalável e offline
content/NN-*.js        aula, demos e exercícios de cada padrão
content-py/NN-*.js     starter e solução em Python
content-perf/NN-*.js   testes de desempenho (entradas grandes + solução ingênua que deve reprovar)
tools/                 validadores, testes no navegador e servidor local
```

## Verificação

```bash
node tools/validate.js          # estrutura + soluções JS x testes
node tools/validate-py.js       # soluções Python x testes (python3 local); --perf inclui desempenho
node tools/validate-perf.js     # referência passa e solução ingênua reprova em cada teste de desempenho
node tools/smoke.js             # app inteiro no Chrome headless (file://)
node tools/test-runner-browser.js   # JS + Python + PWA + offline no Chrome (~20 min)
node tools/build-sw-list.js     # depois de alterar arquivos: atualiza o cache do app instalado
```
