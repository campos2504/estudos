/* PWA: registro do service worker (só em http/https), aviso discreto de instalação e dica do iOS */
(function () {
  'use strict';
  var SD = (window.SD = window.SD || {});
  var KEY = 'sd-pwa-v1';
  var deferred = null;
  var bar = null;
  var web = /^https?:$/.test(location.protocol);
  var ua = navigator.userAgent || '';
  // iPadOS se apresenta como Mac; exige Safari "de verdade" para não confundir com emuladores/desktop com toque
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && /Version\/[\d.]+.*Safari/.test(ua) && !/Chrome|Android/.test(ua));

  function prefs() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function setPref(k, v) { var p = prefs(); p[k] = v; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* sem armazenamento */ } }
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function esc(s) { return SD.esc ? SD.esc(s) : String(s); }

  function hideBar() { if (bar) { bar.remove(); bar = null; } }
  /* Barra discreta no rodapé: texto + ações [{ label, cls, fn }] */
  function showBar(html, actions) {
    hideBar();
    bar = document.createElement('div');
    bar.className = 'install-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<div class="txt">' + html + '</div>' + actions.map(function (a, i) {
      return a.icon
        ? '<button type="button" class="icon-btn" data-i="' + i + '" aria-label="' + esc(a.label) + '" title="' + esc(a.label) + '">' + a.icon + '</button>'
        : '<button type="button" class="btn sm ' + (a.cls || '') + '" data-i="' + i + '">' + esc(a.label) + '</button>';
    }).join('');
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]');
      if (b) actions[+b.dataset.i].fn();
    });
    document.body.appendChild(bar);
  }
  var X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var SHARE = '<svg class="ios-share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';

  function install() {
    if (!deferred) return;
    hideBar();
    var p = deferred;
    deferred = null;
    p.prompt();
    if (p.userChoice) p.userChoice.then(function (r) { if (r && r.outcome === 'dismissed') setPref('dismissed', Date.now()); });
  }
  function offerInstall() {
    if (!deferred || isStandalone()) return;
    var d = prefs().dismissed;
    if (d && Date.now() - d < 30 * 86400000) return;
    showBar('<b>Instalar o app</b>Abre em tela cheia e funciona offline.', [
      { label: 'Instalar', cls: 'primary', fn: install },
      { label: 'Agora não', icon: X, fn: function () { setPref('dismissed', Date.now()); hideBar(); } }
    ]);
  }
  function showIOSHint(force) {
    if (!force && (prefs().iosHint || isStandalone())) return;
    showBar('<b>Instale no iPhone</b>Toque em ' + SHARE + ' Compartilhar e depois em “Adicionar à Tela de Início”.', [
      { label: 'Entendi', fn: function () { setPref('iosHint', 1); hideBar(); } }
    ]);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    setTimeout(offerInstall, 2500);
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    hideBar();
    setPref('installed', 1);
    if (SD.toast) SD.toast('App instalado');
  });

  if (web && isIOS && !isStandalone() && !prefs().iosHint) setTimeout(function () { showIOSHint(false); }, 4000);

  if (web && 'serviceWorker' in navigator) {
    var hadController = !!navigator.serviceWorker.controller;
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) { hadController = true; return; }
      if (reloading) return;
      showBar('<b>Conteúdo atualizado</b>Recarregue para usar a versão nova.', [
        { label: 'Recarregar', cls: 'primary', fn: function () { reloading = true; location.reload(); } },
        { label: 'Depois', icon: X, fn: hideBar }
      ]);
    });
    var register = function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* sem SW: o app continua funcionando online */ });
    };
    if (document.readyState === 'complete') register(); else window.addEventListener('load', register);
  }

  SD.pwa = {
    canInstall: function () { return !!deferred; },
    install: install,
    isIOS: function () { return isIOS; },
    isStandalone: isStandalone,
    showIOSHint: showIOSHint
  };
})();
