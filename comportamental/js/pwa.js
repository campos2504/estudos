/* PWA: registra o service worker (só em http/https) e expõe a instalação.
   window.BHPWA = { canInstall(), promptInstall(), isIOS(), isStandalone(), iosHint }
   Evento em window: 'bh-pwa-installable'. */
(function () {
  'use strict';
  var deferred = null;
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isStandalone() { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function fire(name) { window.dispatchEvent(new CustomEvent(name)); }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; fire('bh-pwa-installable'); });
  window.addEventListener('appinstalled', function () { deferred = null; fire('bh-pwa-installable'); });

  window.BHPWA = {
    canInstall: function () { return !!deferred; },
    promptInstall: function () {
      if (!deferred) return Promise.resolve('unavailable');
      var ev = deferred; deferred = null;
      ev.prompt();
      return ev.userChoice.then(function (c) { return c && c.outcome === 'accepted' ? 'accepted' : 'dismissed'; }, function () { return 'dismissed'; });
    },
    isIOS: isIOS,
    isStandalone: isStandalone,
    iosHint: 'No iPhone ou iPad: toque em Compartilhar e depois em "Adicionar à Tela de Início".'
  };

  window.addEventListener('load', function () {
    if ((location.protocol === 'http:' || location.protocol === 'https:') && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function (err) { console.warn('Service worker não registrado:', err); });
    }
  });
})();
