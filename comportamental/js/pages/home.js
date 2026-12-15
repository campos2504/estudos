/* Início: cabeçalho, métricas e próximos passos. */
(function () {
  'use strict';
  var BH = window.BH;
  BH.pages = BH.pages || {};
  var esc = BH.esc;

  BH.lessonStats = function (l) {
    var seen = Math.min(BH.store.data.lessons[l.id] || 0, l.steps.length);
    return { seen: seen, done: seen >= l.steps.length };
  };

  function nextSteps() {
    var d = BH.store.data, out = [];
    var cov = BH.coverage();
    var due = BH.dueStories();
    var nextLesson = BH.LESSONS.find(function (l) { return !BH.lessonStats(l).done; });
    var lessonsDone = BH.LESSONS.length - BH.LESSONS.filter(function (l) { return !BH.lessonStats(l).done; }).length;

    if (due.length) out.push({ href: '#/revisao', cta: 'Reensaiar ' + (due.length === 1 ? 'a história pendente' : 'as ' + due.length + ' histórias pendentes'), title: 'Reensaie ' + due.length + (due.length === 1 ? ' história pendente' : ' histórias pendentes'), text: 'Fale em voz alta, com cronômetro, antes de reler o texto.' });
    if (nextLesson && lessonsDone < 3) {
      var s = BH.lessonStats(nextLesson);
      out.push({ href: '#/aula/' + nextLesson.id + '/' + Math.min(s.seen, nextLesson.steps.length - 1), cta: (s.seen ? 'Continuar a aula: ' : 'Começar pela aula: ') + nextLesson.title, title: 'Estude: ' + nextLesson.title, text: nextLesson.summary });
    }
    if (d.stories.length === 0) out.push({ href: '#/historia/nova', cta: 'Escrever a primeira história', title: 'Escreva sua primeira história', text: 'Comece pelo projeto de que você mais se orgulha. O editor aponta o que falta enquanto você escreve.' });
    else if (cov.gaps.length) {
      var g = cov.gaps[0];
      out.push({ href: '#/historia/nova/' + g.id, cta: 'Escrever uma história de ' + g.short.toLowerCase(), title: 'Cubra a lacuna: nenhuma história de ' + g.name.toLowerCase(), text: (cov.gaps.length > 1 ? 'Ainda faltam ' + cov.gaps.length + ' competências. ' : '') + g.desc });
    } else if (d.stories.length < 8) out.push({ href: '#/historia/nova', cta: 'Escrever mais uma história', title: 'Chegue a 8 histórias', text: 'Você tem ' + d.stories.length + '. Com 8 a 12, dá para não repetir história em um loop inteiro.' });
    if (d.practices.length < 5) out.push({ href: '#/pratica', cta: 'Praticar uma pergunta', title: 'Pratique perguntas avulsas', text: 'Sorteie uma pergunta, responda em voz alta em 2–3 minutos e avalie.' });
    else if (!d.mocks.length) out.push({ href: '#/simulada', cta: 'Fazer uma entrevista simulada', title: 'Faça uma entrevista simulada', text: 'Cinco ou seis perguntas encadeadas, com follow-ups e relatório no fim.' });
    if (nextLesson && out.length < 4) {
      var s2 = BH.lessonStats(nextLesson);
      if (!out.some(function (o) { return o.href.indexOf('#/aula/' + nextLesson.id) === 0; }))
        out.push({ href: '#/aula/' + nextLesson.id + '/' + Math.min(s2.seen, nextLesson.steps.length - 1), cta: 'Estudar: ' + nextLesson.title, title: 'Estude: ' + nextLesson.title, text: nextLesson.summary });
    }
    if (out.length < 4) out.push({ href: '#/pratica', cta: 'Praticar em inglês', title: 'Treine em inglês', text: 'Use o seletor de idioma da prática para responder às mesmas perguntas em inglês.' });
    return out.slice(0, 4);
  }

  BH.pages.home = function (view) {
    var d = BH.store.data;
    var cov = BH.coverage();
    var due = BH.dueStories().length;
    var steps = nextSteps();
    var first = steps[0];

    view.innerHTML =
      '<section class="intro">' +
        '<div class="eyebrow">Comportamental<span class="sep">·</span>' + BH.QUESTIONS.length + ' perguntas<span class="sep">·</span>' + BH.LPS.length + ' LPs</div>' +
        '<h1>Conte histórias que mostram como você trabalha.</h1>' +
        '<p class="lede">Prepare de 8 a 12 histórias reais no formato STAR, ligue cada uma às competências que o entrevistador avalia e treine em voz alta, com cronômetro e gravação, até a resposta caber em 2 a 3 minutos, em português e em inglês.</p>' +
        '<div class="actions">' +
          (first ? '<a class="btn" href="' + first.href + '">' + esc(first.cta) + '</a>' : '') +
          (first && first.href === '#/pratica' ? '<a class="btn ghost" href="#/simulada">Entrevista simulada</a>' : '<a class="btn ghost" href="#/pratica">Praticar uma pergunta</a>') +
        '</div>' +
      '</section>' +

      '<div class="metrics">' +
        '<a href="#/historias"><b>' + d.stories.length + '</b><span>histórias</span></a>' +
        '<a href="#/matriz"><b>' + cov.pct + '%</b><span>cobertura de competências</span></a>' +
        '<a href="#/historico"><b>' + d.practices.length + '</b><span>práticas</span></a>' +
        '<a href="#/revisao"><b' + (due ? ' class="accent"' : '') + '>' + due + '</b><span>revisões pendentes</span></a>' +
      '</div>' +

      '<section class="section"><div class="eyebrow">Próximos passos</div><ol class="method">' +
        steps.map(function (s) { return '<li><a class="step-link" href="' + s.href + '"><b>' + esc(s.title) + '</b><br>' + esc(s.text) + '</a></li>'; }).join('') +
      '</ol></section>' +

      '<section class="section"><div class="section-head"><div class="eyebrow">Fundamentos<span class="sep">·</span>' + BH.LESSONS.length + ' aulas</div><a class="tag" href="#/aulas">ver todas</a></div><div class="list">' +
        BH.LESSONS.map(function (l, i) {
          var s = BH.lessonStats(l);
          return '<a class="list-row" href="#/aula/' + l.id + '/' + (s.done ? 0 : Math.min(s.seen, l.steps.length - 1)) + '"><span class="lr-num">' + BH.pad(i + 1) + '</span>' +
            '<span><span class="lr-title">' + esc(l.title) + '</span><span class="lr-sub">' + esc(l.summary) + '</span></span>' +
            '<span class="lr-meta">' + (s.done ? '<span class="ok-dot">vista</span>' : s.seen ? '<span class="acc-dot">' + s.seen + '/' + l.steps.length + '</span>' : '<span class="tag">' + l.steps.length + ' passos</span>') + '</span></a>';
        }).join('') +
      '</div></section>' +

      '<section class="section"><div class="eyebrow">Ferramentas</div><div class="list">' +
        tool('#/perguntas', 'Banco de perguntas', BH.QUESTIONS.length + ' perguntas reais em português e inglês, com o que o entrevistador avalia, sinais fortes, sinais de alerta e follow-ups.') +
        tool('#/historias', 'Banco de histórias', 'Editor STAR com contagem de palavras, duração estimada e dicas enquanto você escreve.') +
        tool('#/matriz', 'Matriz de cobertura', 'Competências e Leadership Principles por história, com as lacunas destacadas.') +
        tool('#/pratica', 'Prática', 'Pergunta sorteada, cronômetro com meta de 2–3 minutos, gravação de áudio e autoavaliação.') +
        tool('#/simulada', 'Entrevista simulada', 'De 30 a 45 minutos, com abertura, follow-ups, encerramento e relatório.') +
        tool('#/revisao', 'Revisão espaçada', 'Reensaie cada história em 1, 3, 7 e 14 dias.') +
        tool('#/dados', 'Dados e backup', 'Exportar e importar em JSON, instalar o app.') +
      '</div></section>' +
      '<p class="foot-note">O progresso fica salvo apenas neste navegador. Faça backup em <a href="#/dados">Dados</a>.</p>';

    function tool(href, t, s) { return '<a class="list-row no-num" href="' + href + '"><span><span class="lr-title">' + esc(t) + '</span><span class="lr-sub">' + esc(s) + '</span></span></a>'; }
  };
})();
