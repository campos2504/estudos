/* Roteador por hash + tema + navegação do celular (barra inferior e folha "Mais") */
(function () {
  'use strict';
  var SD = window.SD;
  var cleanup = null;
  var app = document.getElementById('app');

  var ROUTES = {
    '': function (v) { return SD.pages.home(v); },
    trilha: function (v) { return SD.pages.trilha(v); },
    capitulo: function (v, p) { return SD.pages.chapter(v, p[1]); },
    sims: function (v) { return SD.pages.sims(v); },
    sim: function (v, p) { return SD.pages.sim(v, p[1]); },
    praticar: function (v) { return SD.pages.praticar(v); },
    desafios: function (v) { return SD.pages.desafios(v); },
    desafio: function (v, p) { return SD.pages.desafio(v, p[1]); },
    entrevista: function (v) { return SD.pages.entrevista(v); },
    flashcards: function (v) { return SD.pages.flashcards(v); },
    estimativas: function (v) { return SD.pages.estimativas(v); },
    glossario: function (v) { return SD.pages.glossario(v); }
  };
  var NAV = { '': 'home', trilha: 'trilha', capitulo: 'trilha', sims: 'sims', sim: 'sims', desafios: 'desafios', desafio: 'desafios', entrevista: 'entrevista', flashcards: 'flashcards', estimativas: 'estimativas', glossario: 'glossario' };
  /* destino ativo na barra inferior (celular) */
  var TAB = { '': 'home', trilha: 'trilha', capitulo: 'trilha', sims: 'sims', sim: 'sims', praticar: 'praticar', desafios: 'praticar', desafio: 'praticar', entrevista: 'praticar', flashcards: 'praticar', estimativas: 'praticar', glossario: 'praticar' };
  var TITLES = { '': 'Início', trilha: 'Trilha', capitulo: 'Capítulo', sims: 'Simuladores', sim: 'Simulador', praticar: 'Praticar', desafios: 'Desafios', desafio: 'Desafio', entrevista: 'Entrevista simulada', flashcards: 'Flashcards', estimativas: 'Estimativas', glossario: 'Glossário' };

  /* ---------- barra inferior + folha "Mais" (criadas aqui para não depender do HTML) ---------- */
  function ico(path) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }
  var TAB_ICONS = {
    home: '<path d="M4 10.5L12 4l8 6.5V19.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z"/>',
    trilha: '<path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10M4.5 6.5h1.5M4.5 12h1.5M4.5 17.5h1.5"/>',
    sims: '<path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"/><circle cx="15" cy="7.5" r="2"/><circle cx="9" cy="16.5" r="2"/>',
    praticar: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.5 12.2l2.4 2.4 4.8-5.2"/>',
    mais: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };
  var tabbar = document.createElement('nav');
  tabbar.className = 'tabbar';
  tabbar.id = 'tabbar';
  tabbar.setAttribute('aria-label', 'Navegação rápida');
  tabbar.innerHTML =
    '<a href="#/" data-tab="home">' + ico(TAB_ICONS.home) + '<span>Início</span></a>' +
    '<a href="#/trilha" data-tab="trilha">' + ico(TAB_ICONS.trilha) + '<span>Trilha</span></a>' +
    '<a href="#/sims" data-tab="sims">' + ico(TAB_ICONS.sims) + '<span>Simuladores</span></a>' +
    '<a href="#/praticar" data-tab="praticar">' + ico(TAB_ICONS.praticar) + '<span>Praticar</span></a>' +
    '<button type="button" id="menuBtn" aria-expanded="false" aria-controls="sheet" aria-haspopup="dialog">' + ico(TAB_ICONS.mais) + '<span>Mais</span></button>';
  document.body.appendChild(tabbar);

  var backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  var sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.id = 'sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'Menu');
  document.body.appendChild(backdrop);
  document.body.appendChild(sheet);
  var menuBtn = document.getElementById('menuBtn');
  var curKey = '';

  function sheetRow(n, href, title, desc, key) {
    return '<li><a class="index-row' + (NAV[curKey] === key ? ' active' : '') + '" href="' + href + '"><span class="index-num">' + n + '</span>' +
      '<span><span class="index-title">' + title + '</span><span class="index-desc">' + desc + '</span></span><span class="index-meta"></span></a></li>';
  }
  function drawSheet() {
    var light = SD.store.data.theme === 'light';
    var pwa = SD.pwa;
    var install = pwa && pwa.canInstall() ? '<button type="button" class="btn" data-act="install">Instalar app</button>' :
      pwa && pwa.isIOS() && !pwa.isStandalone() ? '<button type="button" class="btn" data-act="ios">Instalar app</button>' : '';
    sheet.innerHTML = '<div class="sheet-grip" aria-hidden="true"></div>' +
      '<div class="sheet-head"><span class="eyebrow">Estudo de System Design</span><button type="button" class="icon-btn" data-act="close" aria-label="Fechar menu">' + SD.toolIcon('close') + '</button></div>' +
      '<div class="sheet-body"><ul class="index">' +
      sheetRow('01', '#/', 'Início', 'Progresso e próximo capítulo', 'home') +
      sheetRow('02', '#/trilha', 'Trilha', SD.chapters().length + ' capítulos na ordem do livro', 'trilha') +
      sheetRow('03', '#/sims', 'Simuladores', SD.SIM_ORDER.length + ' modelos interativos', 'sims') +
      sheetRow('04', '#/desafios', 'Desafios', (window.SD_CHALLENGES || []).length + ' arquiteturas para montar', 'desafios') +
      sheetRow('05', '#/entrevista', 'Entrevista simulada', 'Quatro fases cronometradas', 'entrevista') +
      sheetRow('06', '#/flashcards', 'Flashcards', (window.SD_FLASHCARDS || []).length + ' cartas com repetição espaçada', 'flashcards') +
      sheetRow('07', '#/estimativas', 'Estimativas', 'Exercícios, calculadora e tabelas', 'estimativas') +
      sheetRow('08', '#/glossario', 'Glossário', (window.SD_GLOSSARY || []).length + ' termos', 'glossario') +
      '</ul></div><div class="sheet-foot">' +
      '<button type="button" class="btn' + (install ? '' : ' wide') + '" data-act="theme">' + (light ? 'Usar tema escuro' : 'Usar tema claro') + '</button>' + install + '</div>';
  }
  var lastFocus = null;
  function openSheet() {
    drawSheet();
    lastFocus = document.activeElement;
    sheet.classList.add('open');
    backdrop.classList.add('open');
    menuBtn.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('no-scroll');
    var c = sheet.querySelector('[data-act="close"]');
    if (c) c.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!sheet.classList.contains('open')) return;
    sheet.classList.remove('open');
    backdrop.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('no-scroll');
    if (lastFocus && lastFocus.focus && document.activeElement && sheet.contains(document.activeElement)) lastFocus.focus({ preventScroll: true });
  }
  SD.closeMenu = closeSheet;
  menuBtn.addEventListener('click', function () { if (sheet.classList.contains('open')) closeSheet(); else openSheet(); });
  backdrop.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  sheet.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]');
    if (e.target.closest('a[href]')) { closeSheet(); return; }
    if (!a) return;
    var act = a.dataset.act;
    if (act === 'close') closeSheet();
    else if (act === 'theme') { toggleTheme(); drawSheet(); }
    else if (act === 'install') { closeSheet(); SD.pwa.install(); }
    else if (act === 'ios') { closeSheet(); SD.pwa.showIOSHint(true); }
  });
  /* arrastar a folha para baixo fecha */
  (function () {
    var y0 = null, dy = 0;
    sheet.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('.sheet-grip, .sheet-head') || e.target.closest('button')) return;
      y0 = e.clientY; dy = 0;
      sheet.style.transition = 'none';
      try { sheet.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
    });
    sheet.addEventListener('pointermove', function (e) {
      if (y0 == null) return;
      dy = Math.max(0, e.clientY - y0);
      sheet.style.transform = 'translateY(' + dy + 'px)';
    });
    function end() {
      if (y0 == null) return;
      y0 = null;
      sheet.style.transition = '';
      sheet.style.transform = '';
      if (dy > 70) closeSheet();
    }
    sheet.addEventListener('pointerup', end);
    sheet.addEventListener('pointercancel', end);
  })();

  /* teclado virtual aberto: esconde a barra inferior para não cobrir o campo */
  document.addEventListener('focusin', function (e) {
    if (e.target.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select')) document.documentElement.classList.add('kb-open');
  });
  document.addEventListener('focusout', function () {
    setTimeout(function () {
      var a = document.activeElement;
      if (!a || !a.matches('input, textarea, select')) document.documentElement.classList.remove('kb-open');
    }, 50);
  });

  function route() {
    if (cleanup) {
      try { cleanup(); } catch (e) { /* ignora erros de limpeza */ }
      cleanup = null;
    }
    closeSheet();
    document.documentElement.classList.remove('no-scroll', 'kb-open');
    var parts = (location.hash || '#/').replace(/^#\/?/, '').split('/').map(function (s) {
      try { return decodeURIComponent(s); } catch (e) { return s; }
    });
    var key = parts[0] || '';
    curKey = key;
    var view = document.createElement('div');
    view.className = 'view';
    app.innerHTML = '';
    app.appendChild(view);
    var fn = ROUTES[key];
    if (!fn) {
      view.innerHTML = SD.pageHead('404', 'Página não encontrada', '<a href="#/">Voltar ao início</a>');
    } else {
      var r = fn(view, parts);
      cleanup = typeof r === 'function' ? r : null;
    }
    SD.$$('#nav a').forEach(function (a) { a.classList.toggle('active', a.dataset.nav === NAV[key]); });
    SD.$$('a[data-tab]', tabbar).forEach(function (a) {
      var on = a.dataset.tab === TAB[key];
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var title = TITLES[key] || '';
    if (key === 'capitulo') { var c = SD.chapterById(parts[1]); if (c) title = 'Cap. ' + c.num + ' — ' + c.title; }
    if (key === 'sim' && window.SD_SIMS[parts[1]]) title = window.SD_SIMS[parts[1]].title;
    document.title = (title ? title + ' · ' : '') + 'Estudo de System Design';
    window.scrollTo(0, 0);
  }

  function applyTheme() {
    var light = SD.store.data.theme === 'light';
    document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
    SD.$$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', light ? '#fafaf9' : '#0c0c0d'); });
  }
  function toggleTheme() {
    SD.store.data.theme = SD.store.data.theme === 'light' ? 'dark' : 'light';
    SD.store.save();
    applyTheme();
  }
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);

  applyTheme();
  window.addEventListener('hashchange', route);
  route();
})();
