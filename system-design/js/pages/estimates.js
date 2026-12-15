/* Estimativas: tabelas de referência, treino com exercícios gerados e calculadora */
(function () {
  'use strict';
  var SD = window.SD;

  function fmtNs(ns) {
    if (ns >= 1e6) return SD.fmt(ns / 1e6, 1) + ' ms';
    if (ns >= 1e3) return SD.fmt(ns / 1e3, 1) + ' µs';
    return SD.fmt(ns, 1) + ' ns';
  }

  SD.pages.estimativas = function (el) {
    var E = window.SD_ESTIMATES;
    var st = { ex: null, checked: false, stats: { tried: 0, ok: 0 } };

    el.innerHTML = SD.pageHead('Prática · back-of-the-envelope', 'Estimativas',
      'Contas de QPS, armazenamento, banda e frota. O objetivo é acertar a ordem de grandeza, não o valor exato.') +
      '<div class="tabs"><button data-t="treino" class="active">Treino</button><button data-t="calc">Calculadora</button><button data-t="tabelas">Tabelas de referência</button></div>' +
      '<div id="es-treino"></div><div id="es-calc" class="hidden"></div><div id="es-tabelas" class="hidden"></div>';
    var $ = function (s) { return el.querySelector(s); };

    /* No celular o teclado numérico não tem letras: estes botões acrescentam o sufixo ao último campo focado */
    function suffixBar() {
      return '<div class="suffix-bar only-touch" aria-label="Inserir sufixo"><span class="eyebrow">sufixo</span>' +
        [['k', 'mil'], ['M', 'milhão'], ['B', 'bilhão'], ['T', 'trilhão']].map(function (x) {
          return '<button type="button" class="btn sm" data-suffix="' + x[0] + '" aria-label="' + x[1] + '">' + x[0] + '</button>';
        }).join('') + '</div>';
    }
    var lastInput = null;
    el.addEventListener('focusin', function (e) {
      if (!e.target.matches('input[inputmode="decimal"]')) return;
      lastInput = e.target;
      // leva a barra de sufixos para logo abaixo do campo focado (fica visível acima do teclado)
      var card = e.target.closest('.card'), bar = card && card.querySelector('.suffix-bar');
      var anchor = e.target.closest('.ex-field, label.field');
      if (bar && anchor && anchor.nextSibling !== bar) anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    });
    el.addEventListener('pointerdown', function (e) { if (e.target.closest('[data-suffix]')) e.preventDefault(); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-suffix]');
      if (!b) return;
      var inp = lastInput && el.contains(lastInput) && !lastInput.closest('.hidden') ? lastInput : b.closest('.card').querySelector('input[inputmode="decimal"]');
      if (!inp) return;
      inp.value = inp.value.replace(/\s*[kmbt]$/i, '') + b.dataset.suffix;
      inp.focus();
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });

    /* ---------- tabelas ---------- */
    var maxLog = Math.log10(E.latency[E.latency.length - 1][1]);
    $('#es-tabelas').innerHTML =
      '<div class="grid c2"><div class="card"><h4 class="eyebrow-h">Potências de 2</h4><div class="table-wrap"><table><tr><th>Potência</th><th>Valor exato</th><th>Aprox.</th><th>Unidade</th></tr>' +
      E.powers.map(function (r) { return '<tr><td class="mono">' + r[0] + '</td><td class="mono">' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>'; }).join('') + '</table></div>' +
      '<h4 class="eyebrow-h" style="margin-top:24px">Atalhos</h4><ul class="text-2">' + E.tips.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card"><h4 class="eyebrow-h">Disponibilidade</h4><div class="table-wrap"><table><tr><th>SLA</th><th>Por ano</th><th>Por mês</th><th>Por dia</th></tr>' +
      E.availability.map(function (r) { return '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>'; }).join('') + '</table></div>' +
      '<p class="small muted">Componentes em série multiplicam disponibilidades (99,9% × 99,9% ≈ 99,8%); em paralelo, a indisponibilidade é que se multiplica (1 − 0,001² ≈ 99,9999%).</p></div></div>' +
      '<div class="card mt"><h4 class="eyebrow-h">Latências de referência</h4><h3>Números que todo programador deveria conhecer</h3><p class="small muted">Valores aproximados (popularizados por Jeff Dean). A barra está em escala logarítmica.</p><div class="bars">' +
      E.latency.map(function (r) {
        var w = Math.max(2, (Math.log10(r[1]) + 1) / (maxLog + 1) * 100);
        var col = 'var(--muted)';
        return '<div class="bar-row lat"><span class="small">' + r[0] + '</span><div class="bar"><span style="width:' + w + '%;background:' + col + '"></span></div><span class="v">' + fmtNs(r[1]) + '</span></div>';
      }).join('') + '</div><div class="callout small mt">Se 1 ns fosse 1 segundo: ler da memória levaria ~1,7 min, um seek de disco ~4 meses e um round trip intercontinental ~4,8 anos.</div></div>';

    /* ---------- treino ---------- */
    function newExercise() {
      st.ex = SD.pick(E.generators)();
      st.checked = false;
      drawTreino();
    }
    function verdict(user, ans) {
      if (isNaN(user)) return { cls: 'bad', txt: 'número inválido' };
      if (ans === 0) return user === 0 ? { cls: 'ok', txt: 'exato' } : { cls: 'bad', txt: 'fora' };
      if (user <= 0) return { cls: 'bad', txt: 'fora da ordem de grandeza' };
      var r = Math.abs(Math.log10(user / ans));
      if (r <= Math.log10(1.3)) return { cls: 'ok', txt: 'excelente', pass: true };
      if (r <= 0.5) return { cls: 'warn', txt: 'aceito (mesma ordem de grandeza)', pass: true };
      return { cls: 'bad', txt: 'fora (' + (user > ans ? 'alto' : 'baixo') + ' demais)' };
    }
    function drawTreino() {
      var ex = st.ex;
      $('#es-treino').innerHTML = '<div class="card"><div class="row between"><h4 class="eyebrow-h" style="margin:0">Exercício</h4><span class="pill">acertos na sessão ' + st.stats.ok + '/' + st.stats.tried + '</span></div>' +
        '<h3 class="mt" style="margin-top:8px">' + SD.esc(ex.title) + '</h3><p class="text-2 measure" style="font-size:16px">' + SD.esc(ex.text) + '</p>' +
        '<div>' + ex.fields.map(function (f, i) {
          return '<div class="ex-field"><span>' + SD.esc(f.label) + '</span><input type="text" data-f="' + i + '" placeholder="ex.: 3500, 3.5k, 2e6" inputmode="decimal" enterkeyhint="done" autocomplete="off"><span class="muted small">' + SD.esc(f.unit) + ' <span data-v="' + i + '"></span></span></div>';
        }).join('') + '</div>' + suffixBar() +
        '<p class="small muted">Aceita sufixos: k/mil, M/mi, B/bi, T/tri. Respostas a até ~3× do valor de referência são aceitas (mesma ordem de grandeza).</p>' +
        '<div class="row"><button class="btn primary" id="ex-check">Verificar</button><button class="btn" id="ex-show">Mostrar resolução</button><button class="btn ghost" id="ex-new">Novo exercício</button></div>' +
        '<div id="ex-steps" class="mt"></div></div>';
      $('#ex-check').addEventListener('click', check);
      $('#ex-show').addEventListener('click', showSteps);
      $('#ex-new').addEventListener('click', newExercise);
      SD.$$('input[data-f]', el).forEach(function (inp) { inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); }); });
    }
    function check() {
      var allPass = true, any = false;
      st.ex.fields.forEach(function (f, i) {
        var inp = el.querySelector('input[data-f="' + i + '"]');
        var raw = inp.value.trim();
        var out = el.querySelector('[data-v="' + i + '"]');
        if (!raw) { out.innerHTML = ''; allPass = false; return; }
        any = true;
        var v = verdict(SD.parseNum(raw), f.value);
        if (!v.pass) allPass = false;
        out.innerHTML = '<span class="pill ' + v.cls + '">' + v.txt + '</span>';
      });
      if (!any) { SD.toast('Preencha ao menos um campo'); return; }
      if (!st.checked) { st.checked = true; st.stats.tried++; if (allPass) st.stats.ok++; }
      if (allPass) SD.toast('Todas as respostas dentro da ordem de grandeza');
    }
    function showSteps() {
      $('#ex-steps').innerHTML = '<div class="callout accent ex-steps"><b>Resolução passo a passo</b><ol>' + st.ex.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
        '<div class="table-wrap"><table><tr><th>Pergunta</th><th>Referência</th></tr>' + st.ex.fields.map(function (f) {
          return '<tr><td>' + SD.esc(f.label) + '</td><td class="mono">' + SD.fmt(f.value, f.value < 10 ? 2 : 0) + ' ' + SD.esc(f.unit) + '</td></tr>';
        }).join('') + '</table></div></div>';
    }

    /* ---------- calculadora ---------- */
    $('#es-calc').innerHTML = '<div class="grid c2"><div class="card"><h4 class="eyebrow-h">Entradas</h4>' +
      '<label class="field">Usuários ativos por dia (DAU)<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-dau" value="100M"></label>' +
      '<label class="field mt">Leituras por usuário por dia<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-reads" value="20"></label>' +
      '<label class="field mt">Escritas por usuário por dia<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-writes" value="2"></label>' +
      '<label class="field mt">Tamanho médio de um objeto escrito (bytes)<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-size" value="1k"></label>' +
      '<label class="field mt">Tamanho médio de uma resposta de leitura (bytes)<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-rsize" value="10k"></label>' +
      '<label class="field mt">Fator de pico<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-peak" value="2"></label>' +
      '<label class="field mt">Retenção (anos)<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-years" value="5"></label>' +
      '<label class="field mt">Fator de replicação<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-rep" value="3"></label>' +
      '<label class="field mt">QPS suportado por servidor<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-cap" value="2000"></label>' +
      '<label class="field mt">% das leituras diárias a cachear<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" id="k-hot" value="20"></label>' + suffixBar() + '</div>' +
      '<div class="card"><h4 class="eyebrow-h">Resultados</h4><div id="k-out"></div></div></div>';
    function calc() {
      var g = function (id) { return SD.parseNum(el.querySelector('#k-' + id).value); };
      var dau = g('dau'), reads = g('reads'), writes = g('writes'), size = g('size'), rsize = g('rsize'), peak = g('peak'), years = g('years'), rep = g('rep'), cap = g('cap'), hot = g('hot');
      if ([dau, reads, writes, size, rsize, peak, years, rep, cap, hot].some(isNaN)) { $('#k-out').innerHTML = '<p class="bad-text">Algum campo tem valor inválido.</p>'; return; }
      var rq = dau * reads / 86400, wq = dau * writes / 86400;
      var day = dau * writes * size;
      var total = day * 365 * years * rep;
      var bwIn = day / 86400, bwOut = dau * reads * rsize / 86400;
      var cacheMem = dau * reads * rsize * hot / 100;
      var servers = Math.ceil((rq + wq) * peak / cap);
      var rows = [
        ['QPS de leitura (média)', SD.fmt(rq, 0), 'DAU × leituras ÷ 86.400'],
        ['QPS de escrita (média)', SD.fmt(wq, 0), 'DAU × escritas ÷ 86.400'],
        ['QPS total de pico', SD.fmt((rq + wq) * peak, 0), '(leitura + escrita) × pico'],
        ['Razão leitura:escrita', writes ? SD.fmt(reads / writes, 1) + ':1' : '—', ''],
        ['Novos dados por dia', SD.fmtBytes(day), 'escritas/dia × tamanho'],
        ['Armazenamento total', SD.fmtBytes(total), '× 365 × anos × replicação'],
        ['Banda de entrada', SD.fmtBytes(bwIn) + '/s', 'dados/dia ÷ 86.400'],
        ['Banda de saída', SD.fmtBytes(bwOut) + '/s', 'leituras × resposta ÷ 86.400'],
        ['Memória de cache', SD.fmtBytes(cacheMem), 'bytes lidos/dia × % quente'],
        ['Servidores de aplicação (pico)', servers, 'pico ÷ QPS por servidor']
      ];
      $('#k-out').innerHTML = '<div class="table-wrap"><table><tr><th>Métrica</th><th>Valor</th><th>Fórmula</th></tr>' + rows.map(function (r) {
        return '<tr><td>' + r[0] + '</td><td class="mono" style="white-space:nowrap">' + r[1] + '</td><td class="small muted">' + r[2] + '</td></tr>';
      }).join('') + '</table></div><p class="small muted">Dica: tente os números do Twitter (150M DAU, 2 escritas de ~1 KB) ou do chat (50M DAU, 40 mensagens de 100 B).</p>';
    }
    $('#es-calc').addEventListener('input', calc);
    calc();

    el.querySelector('.tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]');
      if (!b) return;
      SD.$$('.tabs button', el).forEach(function (x) { x.classList.toggle('active', x === b); });
      ['treino', 'calc', 'tabelas'].forEach(function (t) { $('#es-' + t).classList.toggle('hidden', t !== b.dataset.t); });
    });
    newExercise();
  };

  /* ---------- glossário ---------- */
  SD.pages.glossario = function (el) {
    var G = window.SD_GLOSSARY.slice().sort(function (a, b) { return a.term.localeCompare(b.term, 'pt-BR'); });
    el.innerHTML = SD.pageHead('Referência · ' + G.length + ' termos', 'Glossário', 'Pesquise por nome ou definição. Cada termo indica o capítulo em que aparece.') +
      '<input type="search" id="gl-q" placeholder="Buscar: quorum, cache, WebSocket…" style="width:100%;max-width:480px" autofocus aria-label="Buscar no glossário"><div id="gl-list" class="mt"></div>';
    function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function hl(text, q) {
      if (!q) return SD.esc(text);
      var nt = norm(text), i = nt.indexOf(q);
      if (i < 0) return SD.esc(text);
      return SD.esc(text.slice(0, i)) + '<mark>' + SD.esc(text.slice(i, i + q.length)) + '</mark>' + SD.esc(text.slice(i + q.length));
    }
    function draw() {
      var q = norm(el.querySelector('#gl-q').value.trim());
      var list = G.filter(function (g) { return !q || norm(g.term).indexOf(q) >= 0 || norm(g.def).indexOf(q) >= 0; });
      var letter = null;
      el.querySelector('#gl-list').innerHTML = list.length ? list.map(function (g) {
        var ch = SD.chapterById(g.ch);
        var L = norm(g.term).charAt(0).toUpperCase();
        var head = '';
        if (!q && L !== letter) { letter = L; head = '<div class="gl-letter"><span class="eyebrow">' + SD.esc(L) + '</span></div>'; }
        return head + '<div class="gl-item"><b>' + hl(g.term, q) + '</b><p>' + hl(g.def, q) + '</p>' + (ch ? '<a class="pill" href="#/capitulo/' + ch.id + '">cap. ' + SD.pad2(ch.num) + '</a>' : '<span></span>') + '</div>';
      }).join('') : '<p class="muted">Nenhum termo encontrado.</p>';
    }
    el.querySelector('#gl-q').addEventListener('input', draw);
    draw();
  };
})();
