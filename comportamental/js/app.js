/* Roteador por hash, navegação e tema. */
(function () {
  'use strict';
  var BH = window.BH;
  var P = BH.pages;
  var app = document.getElementById('app');
  var cleanup = null;

  var ROUTES = {
    '': function (v) { return P.home(v); },
    aulas: function (v) { return P.aulas(v); },
    aula: function (v, p) { return P.aula(v, p[1], Number(p[2] || 0)); },
    perguntas: function (v, p) { return P.perguntas(v, p[1], p[2]); },
    pergunta: function (v, p) { return P.pergunta(v, p[1]); },
    historias: function (v) { return P.historias(v); },
    historia: function (v, p) { return P.historia(v, p[1], p[2]); },
    matriz: function (v) { return P.matriz(v); },
    revisao: function (v, p) { return P.revisao(v, p[1]); },
    pratica: function (v, p) { return P.pratica(v, p[1]); },
    simulada: function (v, p) { return P.simulada(v, p[1], p[2]); },
    historico: function (v) { return P.historico(v); },
    dados: function (v) { return P.dados(v); }
  };
  var NAV = { '': 'home', aulas: 'aulas', aula: 'aulas', perguntas: 'perguntas', pergunta: 'perguntas', historias: 'historias', historia: 'historias', matriz: 'historias', revisao: 'historias', pratica: 'pratica', simulada: 'pratica', historico: 'pratica', dados: 'home' };
  var TITLES = { '': '', aulas: 'Fundamentos', aula: 'Aula', perguntas: 'Perguntas', pergunta: 'Pergunta', historias: 'Histórias', historia: 'História', matriz: 'Matriz de cobertura', revisao: 'Revisão', pratica: 'Prática', simulada: 'Entrevista simulada', historico: 'Histórico', dados: 'Dados' };

  BH.updateBadges = function () {
    var n = BH.dueStories().length;
    BH.$$('[data-due]').forEach(function (el) { el.textContent = n ? String(n) : ''; el.title = n ? n + ' revisão(ões) pendente(s)' : ''; });
  };

  function route() {
    if (cleanup) { try { cleanup(); } catch (e) { /* ignora erros de limpeza */ } cleanup = null; }
    var parts = (location.hash || '#/').replace(/^#\/?/, '').split('/').map(function (s) {
      try { return decodeURIComponent(s); } catch (e) { return s; }
    });
    var key = parts[0] || '';
    var view = document.createElement('div');
    view.className = 'view';
    app.innerHTML = '';
    app.appendChild(view);
    var fn = ROUTES[key];
    if (!fn) {
      view.innerHTML = '<div class="page-head"><div class="eyebrow">404</div><h1>Página não encontrada</h1><p class="lede"><a href="#/">Voltar ao início</a></p></div>';
    } else {
      var r = fn(view, parts);
      cleanup = typeof r === 'function' ? r : null;
    }
    BH.$$('[data-nav]').forEach(function (a) {
      var on = a.dataset.nav === NAV[key];
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var t = view.getAttribute('data-title') || TITLES[key] || '';
    document.title = (t ? t + ' · ' : '') + 'Estudo Comportamental';
    BH.updateBadges();
    window.scrollTo(0, 0);
  }
  BH.rerender = route;

  document.getElementById('themeToggle').addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('bh-theme', next); } catch (e) { /* sem armazenamento */ }
  });

  window.addEventListener('hashchange', route);
  route();
})();
