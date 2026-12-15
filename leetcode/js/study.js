// Telas de estudo ativo: prática mista (#/pratica), revisão espaçada (#/revisao) e diário de erros (#/erros).
(function () {
  const A = () => window.LCApp;
  const Pages = (window.LCPages = window.LCPages || {});

  // Pergunta "Qual padrão você usou?" com 4 opções; registra o acerto e revela o padrão.
  function askPattern(ws, pattern, prob, source, extraHtml, onAnswered) {
    const { PATTERNS, state, save, esc, num, shuffle } = A();
    const options = shuffle([pattern, ...shuffle(PATTERNS.filter((x) => x.id !== pattern.id)).slice(0, 3)]);
    const box = ws.outcome(`
      <div class="recog">
        ${extraHtml || ""}
        <div class="eyebrow">Reconhecimento</div>
        <h3>Qual padrão você usou?</h3>
        <div class="quiz-options">${options.map((o) => `<button class="quiz-opt" data-id="${o.id}"><span class="tag">${num(o.order)}</span>${esc(o.title)}</button>`).join("")}</div>
        <div class="recog-after"></div>
      </div>`);
    box.querySelector(".quiz-options").addEventListener("click", (e) => {
      const btn = e.target.closest(".quiz-opt");
      if (!btn || box.querySelector(".quiz-opt.right")) return;
      const ok = btn.dataset.id === pattern.id;
      state.recog.total++;
      if (ok) state.recog.right++;
      state.recog.log = (state.recog.log || []).concat({ at: Date.now(), probId: prob.id, patternId: pattern.id, chosen: btn.dataset.id, ok, source }).slice(-500);
      save();
      box.querySelectorAll(".quiz-opt").forEach((b) => {
        if (b.dataset.id === pattern.id) b.classList.add("right");
        else if (b === btn) b.classList.add("wrong");
        b.disabled = true;
      });
      box.querySelector(".recog-after").innerHTML = `
        <div class="feedback ${ok ? "pass" : "fail"}">
          <h3>${ok ? "Correto" : "Não era esse"}: ${esc(pattern.title)}</h3>
          ${pattern.signals ? `<div class="eyebrow">Sinais do padrão</div><ul>${pattern.signals.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
          <div class="row" data-actions></div>
        </div>`;
      onAnswered && onAnswered(ok, box.querySelector("[data-actions]"));
    });
  }

  // ---------- Prática mista ----------
  function practicePool(kind) {
    const { allProblems, studiedPatterns } = A();
    if (kind === "all") return allProblems();
    const ids = new Set(studiedPatterns().map((p) => p.id));
    return allProblems().filter((x) => ids.has(x.pattern.id));
  }

  function draw(exclude) {
    const { state } = A();
    let pool = practicePool(state.settings.practicePool);
    if (!pool.length) return null;
    // Prefere exercícios ainda não resolvidos, mas mantém alguns resolvidos na mistura.
    const unsolved = pool.filter((x) => !state.solved[x.prob.id]);
    if (unsolved.length && Math.random() < 0.7) pool = unsolved;
    const choices = pool.length > 1 ? pool.filter((x) => x.prob.id !== exclude) : pool;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  Pages.practice = function (parts) {
    const app = A();
    const { state, save, view, crumbs, esc, $ } = app;
    app.renderSidebar(null);

    if (parts[0] === "ex" && parts[1]) {
      const f = app.findProblem(parts[1]);
      if (!f) return (location.hash = "#/pratica");
      app.setTitle("Prática mista");
      view.innerHTML = `${crumbs(["Início", "#/"], ["Prática mista", "#/pratica"], "Exercício sorteado")}<div class="ws-mount"></div>`;
      let asked = false;
      const ws = LCWorkspace.mount($(".ws-mount", view), {
        p: f.pattern,
        prob: f.prob,
        mode: "blind",
        fresh: true,
        eyebrow: `Prática mista<span class="sep">·</span>padrão oculto`,
        footHtml: `<div class="prob-nav"><a class="btn ghost" href="#/pratica">← Prática mista</a><button class="ghost" data-draw>Sortear outro</button></div>`,
        onSolved: () => ask(true),
        onGiveUp: () => ask(false),
      });
      const next = () => {
        const d = draw(f.prob.id);
        if (d) location.hash = `#/pratica/ex/${d.prob.id}`;
      };
      $("[data-draw]", view).onclick = next;
      function ask(solved) {
        if (asked) {
          if (!solved) ws.openSolution();
          return;
        }
        asked = true;
        askPattern(
          ws,
          f.pattern,
          f.prob,
          "pratica",
          `<div class="result-line ${solved ? "pass" : "fail"}">${solved ? "Resolvido." : "Tentativa encerrada."}</div>`,
          (ok, actions) => {
            actions.innerHTML = `<button data-next>Sortear próximo</button>${solved ? `<button class="ghost" data-sol>Ver solução</button>` : ""}<a class="btn ghost" href="#/p/${f.pattern.id}/aula/0">Rever a aula</a>`;
            actions.querySelector("[data-next]").onclick = next;
            const sb = actions.querySelector("[data-sol]");
            if (sb) sb.onclick = () => ws.openSolution();
            if (!solved) ws.openSolution();
          }
        );
      }
      return;
    }

    app.setTitle("Prática mista");
    const kind = state.settings.practicePool === "all" ? "all" : "studied";
    const studied = practicePool("studied").length;
    const all = practicePool("all").length;
    const rc = state.recog;
    const recent = (rc.log || []).filter((x) => x.source === "pratica").slice(-8).reverse();
    view.innerHTML = `
      ${crumbs(["Início", "#/"], "Prática mista")}
      <div class="page">
        <div class="eyebrow">Prática mista<span class="sep">·</span>padrão oculto</div>
        <h1>Exercícios sorteados, sem saber o padrão</h1>
        <p class="lede">Na entrevista ninguém diz qual técnica usar. Aqui o exercício é sorteado e o padrão fica escondido no caminho, no cabeçalho e nas dicas.
        Depois de resolver ou desistir, você diz qual padrão usou e só então ele é revelado.</p>
        <div class="set-row compact">
          <div><div class="set-title">Sortear de</div><p class="set-desc">${kind === "studied" ? `${studied} exercícios dos padrões com aula concluída.` : `${all} exercícios de todos os padrões.`}</p></div>
          <div class="seg" id="pool"><button data-v="studied" class="${kind === "studied" ? "active" : ""}">Padrões estudados</button><button data-v="all" class="${kind === "all" ? "active" : ""}">Todos</button></div>
        </div>
        ${
          kind === "studied" && !studied
            ? `<p class="notice">Você ainda não concluiu nenhuma aula. Estude um padrão primeiro ou sorteie entre todos.</p>`
            : ""
        }
        <div class="intro-actions"><button id="btn-draw" ${kind === "studied" && !studied ? "disabled" : ""}>Sortear exercício</button></div>

        <div class="metrics">
          <div><b>${rc.total ? Math.round((rc.right / rc.total) * 100) + "%" : "—"}</b><span>reconhecimento do padrão</span></div>
          <div><b>${rc.right}<span class="muted">/${rc.total}</span></b><span>acertos</span></div>
        </div>
        ${
          recent.length
            ? `<section class="section"><div class="eyebrow">Últimas tentativas</div><div class="rv-list">${recent
                .map((r) => {
                  const f = app.findProblem(r.probId);
                  const chosen = app.PATTERNS.find((x) => x.id === r.chosen);
                  if (!f) return "";
                  return `<div class="rv-row plain"><span class="rv-when ${r.ok ? "ok" : "late"}">${r.ok ? "acertou" : "errou"}</span><span class="rv-title">${esc(f.prob.title)}<span class="rv-sub">${esc(f.pattern.title)}${!r.ok && chosen ? ` · você disse ${esc(chosen.title)}` : ""}</span></span>${app.diff(f.prob.difficulty)}<span class="rv-actions"><span class="muted small">${app.fmtDate(r.at)}</span></span></div>`;
                })
                .join("")}</div></section>`
            : ""
        }
      </div>`;
    $("#pool").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      state.settings.practicePool = b.dataset.v;
      save();
      Pages.practice([]);
    });
    $("#btn-draw").onclick = () => {
      const d = draw();
      if (d) location.hash = `#/pratica/ex/${d.prob.id}`;
    };
  };

  // ---------- Revisão espaçada ----------
  Pages.review = function (parts) {
    const app = A();
    const { state, save, view, crumbs, esc, $ } = app;
    app.renderSidebar(null);

    if (parts[0]) {
      const f = app.findProblem(parts[0]);
      if (!f) return (location.hash = "#/revisao");
      app.setTitle("Revisão");
      const entry = state.srs[f.prob.id];
      view.innerHTML = `${crumbs(["Início", "#/"], ["Revisão", "#/revisao"], "Exercício")}<div class="ws-mount"></div>`;
      let recorded = false;
      let failed = false;
      const ws = LCWorkspace.mount($(".ws-mount", view), {
        p: f.pattern,
        prob: f.prob,
        mode: "review",
        fresh: true,
        eyebrow: `Revisão${entry && !entry.removed ? `<span class="sep">·</span>intervalo ${LCSRS.INTERVALS[entry.step || 0]} ${LCSRS.INTERVALS[entry.step || 0] === 1 ? "dia" : "dias"}` : ""}<span class="sep">·</span>padrão oculto`,
        footHtml: `<div class="prob-nav"><a class="btn ghost" href="#/revisao">← Revisão de hoje</a><span></span></div>`,
        onRun: (info) => {
          if (!info.solved && !info.compileError && !info.envError) failed = true;
        },
        onSolved: () => finish(true),
        onGiveUp: () => finish(false),
      });
      function finish(solved) {
        if (recorded) {
          if (!solved) ws.openSolution();
          return;
        }
        recorded = true;
        const success = solved && !ws.usedHelp && !failed;
        const e = LCSRS.record(state.srs, f.prob.id, success);
        save();
        app.refreshSidebar();
        const days = LCSRS.INTERVALS[e.step];
        const why = success ? "Lembrou sem ajuda" : !solved ? "Não resolvido" : ws.usedHelp ? "Resolvido com dica" : "Resolvido depois de uma execução com falha";
        askPattern(
          ws,
          f.pattern,
          f.prob,
          "revisao",
          `<div class="result-line ${success ? "pass" : "fail"}">${why}. Próxima revisão em ${days} ${days === 1 ? "dia" : "dias"}.</div>`,
          (ok, actions) => {
            const nextDue = LCSRS.due(state.srs).find((d) => d.id !== f.prob.id && app.findProblem(d.id));
            actions.innerHTML = `${nextDue ? `<a class="btn" href="#/revisao/${nextDue.id}">Próxima revisão</a>` : `<a class="btn" href="#/revisao">Revisão de hoje</a>`}${
              solved ? '<button class="ghost" data-sol>Ver solução</button>' : ""
            }<a class="btn ghost" href="#/p/${f.pattern.id}/aula/0">Rever a aula</a>`;
            const sb = actions.querySelector("[data-sol]");
            if (sb) sb.onclick = () => ws.openSolution();
            if (!solved) ws.openSolution();
          }
        );
      }
      return;
    }

    app.setTitle("Revisão");
    const due = LCSRS.due(state.srs).filter((d) => app.findProblem(d.id));
    const up = LCSRS.upcoming(state.srs).filter((d) => app.findProblem(d.id));
    view.innerHTML = `
      ${crumbs(["Início", "#/"], "Revisão")}
      <div class="page">
        <div class="eyebrow">Revisão espaçada<span class="sep">·</span>1, 3, 7, 21 e 60 dias</div>
        <h1>Revisão de hoje</h1>
        <p class="lede">Cada exercício resolvido volta para revisão em intervalos crescentes. A revisão abre com o código zerado e o padrão oculto.
        Resolver sem dica e sem falhas avança para o próximo intervalo; usar dica, ver a solução ou falhar volta para 1 dia.</p>
        <div class="intro-actions">${due.length ? `<a class="btn" href="#/revisao/${due[0].id}">Começar revisão<span class="btn-count">${due.length}</span></a>` : ""}</div>
        <section class="section">
          <div class="section-head"><div class="eyebrow">Pendentes<span class="sep">·</span>${due.length}</div></div>
          <div class="rv-list" id="rv-due">${due.length ? app.reviewRows(due) : '<p class="empty">Nada para revisar hoje. Resolva exercícios para que eles entrem na fila.</p>'}</div>
        </section>
        <section class="section">
          <div class="section-head"><div class="eyebrow">Próximas<span class="sep">·</span>${up.length}</div></div>
          <div class="rv-list" id="rv-up">${up.length ? app.reviewRows(up) : '<p class="empty">Nenhuma revisão agendada.</p>'}</div>
        </section>
      </div>`;
    app.bindReviewActions($("#rv-due"), () => Pages.review([]));
    app.bindReviewActions($("#rv-up"), () => Pages.review([]));
  };

  // ---------- Diário de erros ----------
  Pages.errors = function (parts) {
    const app = A();
    const { state, save, view, crumbs, esc, $ } = app;
    const CATS = LCWorkspace.ERROR_CATS;
    const catLabel = (id) => (CATS.find((c) => c.id === id) || { label: id }).label;
    const filter = parts[0] || null;
    app.renderSidebar(null);
    app.setTitle("Diário de erros");

    const entries = state.errors.map((e, i) => Object.assign({ i }, e));
    const byCat = CATS.map((c) => ({ key: c.id, label: c.label, n: entries.filter((e) => e.cat === c.id).length })).filter((x) => x.n);
    const patCount = {};
    entries.forEach((e) => (patCount[e.patternId] = (patCount[e.patternId] || 0) + 1));
    const byPat = Object.entries(patCount)
      .map(([id, n]) => ({ key: id, label: (app.PATTERNS.find((p) => p.id === id) || { title: id }).title, n }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 8);
    const bars = (rows, linkCat) => {
      const max = Math.max(1, ...rows.map((r) => r.n));
      return `<div class="bars">${rows
        .map(
          (r) => `<${linkCat ? `a href="#/erros/${filter === r.key ? "" : r.key}"` : "div"} class="bar-row ${filter === r.key ? "active" : ""}">
          <span class="bar-label">${esc(r.label)}</span>
          <span class="bar-track"><i style="width:${(r.n / max) * 100}%"></i></span>
          <span class="bar-n">${r.n}</span>
        </${linkCat ? "a" : "div"}>`
        )
        .join("")}</div>`;
    };
    const list = entries.filter((e) => !filter || e.cat === filter).reverse();

    view.innerHTML = `
      ${crumbs(["Início", "#/"], "Diário de erros")}
      <div class="page wide">
        <div class="eyebrow">Diário de erros<span class="sep">·</span>${entries.length} ${entries.length === 1 ? "registro" : "registros"}</div>
        <h1>Por que suas soluções falham</h1>
        <p class="lede">Quando uma execução falhar, escolha o motivo abaixo dos resultados. Com o tempo, os padrões de erro aparecem aqui.</p>
        ${
          entries.length
            ? `<div class="stats-grid">
            <section><div class="eyebrow">Por categoria</div>${bars(byCat, true)}</section>
            <section><div class="eyebrow">Por padrão</div>${bars(byPat, false)}</section>
          </div>
          <section class="section">
            <div class="section-head"><div class="eyebrow">Registros${filter ? `<span class="sep">·</span>${esc(catLabel(filter))}` : ""}</div>${filter ? '<a class="small" href="#/erros">Mostrar todos</a>' : ""}</div>
            <div class="err-list">${list
              .map((e) => {
                const f = app.findProblem(e.probId);
                return `<div class="err-row" data-i="${e.i}">
                  <span class="err-date">${app.fmtDateTime(e.at)}</span>
                  <span class="err-main">
                    ${f ? `<a href="#/p/${f.pattern.id}/ex/${f.prob.id}">${esc(f.prob.title)}</a>` : esc(e.probId)}
                    <span class="err-sub">${f ? esc(f.pattern.title) : ""}<span class="sep">·</span>${e.lang === "py" ? "Python" : "JavaScript"}</span>
                    ${e.note ? `<span class="err-note">${esc(e.note)}</span>` : ""}
                  </span>
                  <span class="err-cat">${esc(catLabel(e.cat))}</span>
                  <button class="link small" data-del>Excluir</button>
                </div>`;
              })
              .join("")}</div>
          </section>`
            : `<p class="empty">Nenhum erro registrado ainda.</p>`
        }
      </div>`;
    const el = $(".err-list");
    if (el)
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-del]");
        if (!b) return;
        const i = Number(b.closest("[data-i]").dataset.i);
        state.errors.splice(i, 1);
        save();
        Pages.errors(parts);
      });
  };

  window.LCStudy = { askPattern };
})();
