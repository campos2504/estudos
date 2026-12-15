// Nenhum problema deste padrão tem teste de desempenho:
//   reverse-linked-list, middle-linked-list, merge-two-sorted-lists, palindrome-linked-list, remove-nth-from-end,
//   reverse-nodes-k-group: as soluções naturais (inclusive copiar os valores para um array) já são O(n) ou O(n log n);
//     o ganho do padrão é de memória, não de tempo.
//   reorder-list: a força bruta comum (achar o último nó a cada passo) é O(n²), mas listas devolvidas são limitadas
//     a 10.000 nós, e com n = 10.000 ela ainda roda em poucas dezenas de ms (não dá para separar com segurança).
window.LC_PERF = window.LC_PERF || {};
