/* Dados: exportar e importar JSON, instalar o app, apagar tudo. */
(function () {
  'use strict';
  var BH = window.BH;
  var esc = BH.esc;

  BH.pages.dados = function (view) {
    var d = BH.store.data;
    var pwa = window.BHPWA;
    view.innerHTML =
      BH.crumbs(['Início', '#/'], 'Dados') +
      '<header class="page-head"><div class="eyebrow">Dados e backup</div><h1>Seus dados ficam neste navegador</h1>' +
      '<p class="lede">Histórias, práticas, simulações e progresso das aulas são salvos localmente. Exporte um arquivo JSON para guardar ou levar para outro dispositivo.</p></header>' +
      '<div class="practice">' +
      '<div class="metrics" style="margin-top:0"><div><b>' + d.stories.length + '</b><span>histórias</span></div><div><b>' + d.practices.length + '</b><span>práticas</span></div><div><b>' + d.mocks.length + '</b><span>simulações</span></div><div><b id="d-audio">—</b><span>gravações</span></div></div>' +
      '<section class="section"><div class="eyebrow">Exportar</div><p class="text-2">Gera um arquivo <code>.json</code> com tudo, exceto as gravações de áudio, que ficam só neste navegador.</p>' +
      '<div class="actions"><button type="button" class="btn" id="d-export">Exportar JSON</button></div></section>' +
      '<section class="section"><div class="eyebrow">Importar</div><p class="text-2">Escolha um arquivo exportado por este app.</p>' +
      '<div class="seg" role="group" aria-label="Modo de importação" id="d-mode"><button type="button" data-mode="merge" aria-pressed="true">Mesclar com os atuais</button><button type="button" data-mode="replace" aria-pressed="false">Substituir tudo</button></div>' +
      '<label class="field mt">Arquivo<input type="file" id="d-file" accept="application/json,.json"></label><p class="small mt" id="d-msg"></p></section>' +
      '<section class="section"><div class="eyebrow">Instalar</div><p class="text-2" id="d-install-txt">Instalado, o app abre em tela cheia e funciona offline.</p><div class="actions" id="d-install-row"></div></section>' +
      '<section class="section"><div class="eyebrow">Apagar</div><p class="text-2">Remove histórias, práticas, simulações, progresso e gravações deste navegador.</p><div class="actions"><button type="button" class="btn danger" id="d-reset">Apagar todos os dados</button></div></section>' +
      '</div>';

    BH.audio.list().then(function (l) { BH.$('#d-audio', view).textContent = String(l.length); }).catch(function () { BH.$('#d-audio', view).textContent = '0'; });

    BH.$('#d-export', view).onclick = function () {
      var dt = new Date();
      BH.download('estudo-comportamental-' + dt.getFullYear() + BH.pad(dt.getMonth() + 1) + BH.pad(dt.getDate()) + '.json', BH.store.exportJSON());
      BH.toast('Arquivo exportado.');
    };
    var mode = 'merge';
    BH.$$('#d-mode [data-mode]', view).forEach(function (b) {
      b.onclick = function () { mode = b.dataset.mode; BH.$$('#d-mode [data-mode]', view).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); };
    });
    BH.$('#d-file', view).onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      var msg = BH.$('#d-msg', view);
      if (!f) return;
      if (mode === 'replace' && !confirm('Substituir todos os dados atuais pelo conteúdo do arquivo?')) { e.target.value = ''; return; }
      f.text().then(function (txt) {
        try {
          var r = BH.store.importJSON(txt, mode);
          msg.className = 'small mt ok-text';
          msg.textContent = (mode === 'merge' ? 'Mesclado: ' : 'Importado: ') + r.stories + ' histórias, ' + r.practices + ' práticas, ' + r.mocks + ' simulações.';
          BH.updateBadges();
          BH.toast('Dados importados.');
          setTimeout(function () { if (location.hash === '#/dados') BH.rerender(); }, 1200);
        } catch (err) {
          msg.className = 'small mt bad-text';
          msg.textContent = err.message;
        }
        e.target.value = '';
      });
    };

    function renderInstall() {
      var row = BH.$('#d-install-row', view), txt = BH.$('#d-install-txt', view);
      if (!row) return;
      if (pwa && pwa.isStandalone()) { txt.textContent = 'O app já está instalado e rodando em modo app.'; row.innerHTML = ''; return; }
      if (pwa && pwa.canInstall()) {
        row.innerHTML = '<button type="button" class="btn" id="d-install">Instalar app</button>';
        BH.$('#d-install', view).onclick = function () { pwa.promptInstall().then(function (r) { if (r === 'accepted') BH.toast('App instalado.'); renderInstall(); }); };
      } else if (pwa && pwa.isIOS()) {
        row.innerHTML = '<p class="muted small">' + esc(pwa.iosHint) + '</p>';
      } else if (location.protocol === 'file:') {
        row.innerHTML = '<p class="muted small">Para instalar, abra o app por um servidor (<code>node tools/serve.js</code>) ou pela versão publicada. Aberto como arquivo local, o navegador não oferece instalação.</p>';
      } else {
        row.innerHTML = '<p class="muted small">Use o menu do navegador: "Instalar app" ou "Adicionar à tela inicial".</p>';
      }
    }
    renderInstall();
    window.addEventListener('bh-pwa-installable', renderInstall);

    BH.$('#d-reset', view).onclick = function () {
      if (!confirm('Apagar todos os dados deste app neste navegador? Esta ação não pode ser desfeita.')) return;
      BH.store.reset();
      BH.audio.clear().catch(function () {}).then(function () { BH.toast('Dados apagados.'); location.hash = '#/'; BH.rerender(); });
    };
    return function () { window.removeEventListener('bh-pwa-installable', renderInstall); };
  };
})();
