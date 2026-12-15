/* Utilitários compartilhados + armazenamento do progresso (localStorage) */
(function () {
  'use strict';
  var SD = (window.SD = window.SD || {});
  SD.pages = SD.pages || {};
  window.SD_CHAPTERS = window.SD_CHAPTERS || [];
  window.SD_SIMS = window.SD_SIMS || {};

  SD.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  SD.$ = function (sel, root) { return (root || document).querySelector(sel); };
  SD.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Hash 32 bits (FNV-1a + mistura final estilo murmur) — determinístico e bem distribuído */
  SD.hash32 = function (str) {
    var h = 0x811c9dc5;
    str = String(str);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  };

  /* CRC32 clássico (usado no simulador de encurtador) */
  var CRC_TABLE = null;
  SD.crc32 = function (str) {
    if (!CRC_TABLE) {
      CRC_TABLE = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        CRC_TABLE[n] = c >>> 0;
      }
    }
    var crc = 0xffffffff;
    var bytes = unescape(encodeURIComponent(String(str)));
    for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes.charCodeAt(i)) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  };

  SD.fmt = function (n, digits) {
    if (n == null || isNaN(n)) return '—';
    if (digits == null) digits = 2;
    return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: digits });
  };
  /* Formata número grande com sufixo (mil, mi, bi, tri) */
  SD.fmtBig = function (n) {
    var a = Math.abs(n);
    if (a >= 1e12) return SD.fmt(n / 1e12, 2) + ' tri';
    if (a >= 1e9) return SD.fmt(n / 1e9, 2) + ' bi';
    if (a >= 1e6) return SD.fmt(n / 1e6, 2) + ' mi';
    if (a >= 1e3) return SD.fmt(n / 1e3, 2) + ' mil';
    return SD.fmt(n, 2);
  };
  SD.fmtBytes = function (b) {
    var units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
    var i = 0;
    var v = b;
    while (Math.abs(v) >= 1000 && i < units.length - 1) { v /= 1000; i++; }
    return SD.fmt(v, 2) + ' ' + units[i];
  };
  /* Aceita "1.5k", "2,5M", "3e6", "1 200", "10 mil", "2 bi" */
  SD.parseNum = function (str) {
    if (str == null) return NaN;
    var s = String(str).trim().toLowerCase().replace(/\s+/g, '');
    if (!s) return NaN;
    var mult = 1;
    var m = s.match(/^([-+0-9.,e]+)(k|mil|m|mi|milhões|milhoes|b|bi|bilhões|bilhoes|g|t|tri)?$/);
    if (!m) return NaN;
    var num = m[1];
    if (num.indexOf(',') >= 0 && num.indexOf('.') >= 0) num = num.replace(/\./g, '').replace(',', '.');
    else if (num.indexOf(',') >= 0) num = num.replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(num)) num = num.replace(/\./g, '');
    var suf = m[2] || '';
    if (suf === 'k' || suf === 'mil') mult = 1e3;
    else if (suf === 'm' || suf === 'mi' || suf.indexOf('milh') === 0) mult = 1e6;
    else if (suf === 'b' || suf === 'bi' || suf === 'g' || suf.indexOf('bilh') === 0) mult = 1e9;
    else if (suf === 't' || suf === 'tri') mult = 1e12;
    var v = parseFloat(num);
    return isNaN(v) ? NaN : v * mult;
  };

  SD.randInt = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  SD.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  SD.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  SD.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  SD.uid = (function () { var n = 0; return function (p) { n++; return (p || 'id') + n; }; })();

  SD.toast = function (msg) {
    var t = document.getElementById('sd-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'sd-toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(SD._toastT);
    SD._toastT = setTimeout(function () { t.classList.remove('show'); }, 2200);
  };

  /* -------- Progresso -------- */
  var KEY = 'sd-estudo-progresso-v1';
  function defaults() {
    return { read: {}, quiz: {}, challenges: {}, flash: {}, sims: {}, notes: {}, theme: 'dark' };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      var d = JSON.parse(raw);
      var def = defaults();
      Object.keys(def).forEach(function (k) { if (d[k] == null) d[k] = def[k]; });
      return d;
    } catch (e) {
      return defaults();
    }
  }
  SD.store = {
    data: load(),
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* armazenamento indisponível */ }
    },
    reset: function () {
      var theme = this.data.theme;
      this.data = defaults();
      this.data.theme = theme;
      this.save();
    }
  };

  SD.chapters = function () {
    return window.SD_CHAPTERS.slice().sort(function (a, b) { return a.num - b.num; });
  };
  SD.chapterById = function (id) {
    return window.SD_CHAPTERS.filter(function (c) { return c.id === id || String(c.num) === String(id); })[0];
  };

  SD.progress = function () {
    var d = SD.store.data;
    var chs = SD.chapters();
    var read = chs.filter(function (c) { return d.read[c.id]; }).length;
    var qTotal = 0, qBest = 0;
    chs.forEach(function (c) {
      qTotal += c.quiz.length;
      if (d.quiz[c.id]) qBest += Math.min(d.quiz[c.id].best || 0, c.quiz.length);
    });
    var chals = window.SD_CHALLENGES || [];
    var chDone = chals.filter(function (c) { return (d.challenges[c.id] || 0) >= 70; }).length;
    var cards = window.SD_FLASHCARDS || [];
    var mastered = cards.filter(function (c) { return d.flash[c.id] && d.flash[c.id].box >= 4; }).length;
    var parts = [
      { key: 'read', label: 'Capítulos lidos', done: read, total: chs.length },
      { key: 'quiz', label: 'Acertos nos quizzes', done: qBest, total: qTotal },
      { key: 'chal', label: 'Desafios concluídos (≥70)', done: chDone, total: chals.length },
      { key: 'flash', label: 'Flashcards dominados', done: mastered, total: cards.length }
    ];
    var pct = parts.reduce(function (s, p) { return s + (p.total ? p.done / p.total : 0); }, 0) / parts.length;
    return { pct: Math.round(pct * 100), parts: parts };
  };

  SD.progressBar = function (pct, cls) {
    return '<div class="progress ' + (cls || '') + '"><span style="width:' + SD.clamp(pct, 0, 100) + '%"></span></div>';
  };

  /* Numeração em duas casas ("05") usada como identificador visual */
  SD.pad2 = function (n) { return String(n).padStart(2, '0'); };

  /* Ícones SVG de traço fino, monocromáticos (herdam currentColor) */
  var ICONS = {
    check: '<path d="M3.5 8.5l3 3 6-7"/>',
    x: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>'
  };
  SD.icon = function (name) {
    return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };

  /* Cabeçalho editorial: eyebrow mono + título + texto de apoio */
  SD.pageHead = function (eyebrow, title, lead, extra) {
    return '<header class="page-head">' + (eyebrow ? '<span class="eyebrow">' + eyebrow + '</span>' : '') +
      '<h1>' + title + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + (extra || '') + '</header>';
  };
})();
