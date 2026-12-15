/* Páginas: lista de simuladores e simulador individual */
(function () {
  'use strict';
  var SD = window.SD;

  SD.pages.sims = function (el) {
    el.innerHTML = SD.pageHead('Interativo · ' + SD.SIM_ORDER.length + ' simuladores', 'Simuladores',
      'Modelos executáveis dos mecanismos discutidos nos capítulos. Altere os parâmetros, provoque falhas e compare o comportamento de cada estratégia.') +
      '<ul class="index">' + SD.SIM_ORDER.map(function (id) { return SD.simRow(id, { desc: true }); }).join('') + '</ul>';
  };

  SD.pages.sim = function (el, id) {
    var sim = window.SD_SIMS[id];
    if (!sim) { el.innerHTML = SD.pageHead('Erro', 'Simulador não encontrado', '<a href="#/sims">Ver simuladores</a>'); return null; }
    var ch = SD.chapterById(sim.ch);
    SD.store.data.sims[id] = true;
    SD.store.save();
    var i = SD.SIM_ORDER.indexOf(id);
    var prev = SD.SIM_ORDER[i - 1], next = SD.SIM_ORDER[i + 1];
    el.innerHTML = '<a href="#/sims" class="crumb">← Simuladores</a>' +
      '<header class="page-head mt"><span class="eyebrow">Simulador ' + SD.pad2(i + 1) + (ch ? ' · <a class="eyebrow" href="#/capitulo/' + ch.id + '">Cap. ' + SD.pad2(ch.num) + ' ' + SD.esc(ch.title) + '</a>' : '') + '</span>' +
      '<h1>' + SD.esc(sim.title) + '</h1><p class="lead">' + SD.esc(sim.desc) + '</p></header>' +
      '<div id="sim-root"></div>' +
      '<nav class="ch-nav" aria-label="Outros simuladores"><span>' + (prev ? '<a class="navlink" href="#/sim/' + prev + '"><span class="eyebrow">← Anterior</span><span class="t">' + SD.esc(window.SD_SIMS[prev].title) + '</span></a>' : '') + '</span><span class="mid"></span>' +
      '<span class="next">' + (next ? '<a class="navlink" href="#/sim/' + next + '"><span class="eyebrow">Próximo →</span><span class="t">' + SD.esc(window.SD_SIMS[next].title) + '</span></a>' : '') + '</span></nav>';
    return sim.mount(el.querySelector('#sim-root'));
  };
})();
