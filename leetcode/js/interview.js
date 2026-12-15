// Entrevista simulada (#/entrevista): 45 minutos, 2 problemas sorteados com o padrão oculto,
// explicação obrigatória antes do código, resumo com autoavaliação e histórico.
(function () {
  const A = () => window.LCApp;
  const Pages = (window.LCPages = window.LCPages || {});
  const DURATION = 45 * 60 * 1000;
  const CRITERIA = [
    { id: "comunicacao", label: "Comunicação", desc: "Explicou a ideia com clareza antes e durante o código." },
    { id: "solucao", label: "Solução", desc: "Chegou a uma abordagem correta e com boa complexidade." },
    { id: "codigo", label: "Código", desc: "Código limpo, nomes claros, sem retrabalho." },
    { id: "testes", label: "Testes", desc: "Pensou em casos de borda e verificou antes de executar." },
  ];
  const SCALE = ["", "Fraco", "Regular", "Bom", "Ótimo"];

  function pick() {
    const app = A();
    const { state, shuffle } = app;
    const studied = new Set(app.studiedPatterns().map((p) => p.id));
    let pool = app.allProblems();
    if (state.settings.practicePool !== "all") {
      const s = pool.filter((x) => studied.has(x.pattern.id));
      if (s.filter((x) => x.prob.difficulty !== "Difícil").length && s.filter((x) => x.prob.difficulty !== "Fácil").length > 1) pool = s;
    }
    const first = shuffle(pool.filter((x) => x.prob.difficulty === "Fácil" || x.prob.difficulty === "Médio"))[0];
    const second =
      shuffle(pool.filter((x) => (x.prob.difficulty === "Médio" || x.prob.difficulty === "Difícil") && x.prob.id !== first.prob.id && x.pattern.id !== first.pattern.id))[0] ||
      shuffle(pool.filter((x) => x.prob.id !== first.prob.id))[0];
    return [first, second].map((x) => ({ id: x.prob.id, patternId: x.pattern.id, plan: null, code: {}, runs: 0, solved: false, solvedAt: null, timeMs: 0 }));
  }

  function start() {
    const { state, save } = A();
    state.interview = { startedAt: Date.now(), durationMs: DURATION, idx: 0, problems: pick() };
    save();
    location.hash = "#/entrevista/sessao";
  }

  function finish() {
    const app = A();
    const { state, save } = app;
    const iv = state.interview;
    if (!iv) return;
    const endedAt = Date.now();
    const record = {
      at: iv.startedAt,
      endedAt,
      usedMs: Math.min(endedAt - iv.startedAt, iv.durationMs),
      durationMs: iv.durationMs,
      problems: iv.problems.map((x) => {
        const f = app.findProblem(x.id);
        return {
          id: x.id,
          patternId: x.patternId,
          title: f ? f.prob.title : x.id,
          difficulty: f ? f.prob.difficulty : "",
          plan: x.plan,
          runs: x.runs,
          solved: x.solved,
          solvedAt: x.solvedAt,
          timeMs: x.timeMs,
          lang: x.lang || "js",
          ref: f ? LCWorkspace.refComplexity(f.prob) : null,
          code: x.code,
        };
      }),
      self: {},
    };
    state.interviews.unshift(record);
    state.interview = null;
    save();
    location.hash = "#/entrevista/h/0";
  }

  const remaining = (iv) => iv.startedAt + iv.durationMs - Date.now();

  function renderSession() {
    const app = A();
    const { state, save, view, crumbs, esc, $ } = app;
    const iv = state.interview;
    if (!iv) return (location.hash = "#/entrevista");
    if (remaining(iv) <= 0) return finish();
    app.renderSidebar(null);
    app.setTitle(`Entrevista · ${app.fmtDur(remaining(iv))}`);
    const cur = iv.problems[iv.idx];
    const f = app.findProblem(cur.id);
    if (!f) return finish();

    view.innerHTML = `
      ${crumbs(["Início", "#/"], ["Entrevista simulada", "#/entrevista"], `Problema ${iv.idx + 1}`)}
      <div class="iv-bar">
        <div class="iv-steps">${iv.problems
          .map((x, k) => `<button class="iv-step ${k === iv.idx ? "active" : ""} ${x.solved ? "done" : ""}" data-go="${k}"><span class="tag">${k + 1}</span>Problema ${k + 1}${x.solved ? '<span class="iv-ok">resolvido</span>' : ""}</button>`)
          .join("")}</div>
        <span class="spacer"></span>
        <span class="iv-timer" aria-live="off"><span class="eyebrow">Restante</span><b id="iv-time">${app.fmtDur(remaining(iv))}</b></span>
        <button class="ghost small" id="iv-end">Encerrar</button>
      </div>
      <div class="ws-mount"></div>`;

    const ws = LCWorkspace.mount($(".ws-mount", view), {
      p: f.pattern,
      prob: f.prob,
      mode: "interview",
      lang: cur.lang,
      eyebrow: `Entrevista<span class="sep">·</span>problema ${iv.idx + 1} de ${iv.problems.length}<span class="sep">·</span>padrão oculto`,
      codeStore: {
        get: (l) => cur.code[l],
        set: (l, v) => {
          cur.code[l] = v;
          cur.lang = l;
          save();
        },
        clear: (l) => {
          delete cur.code[l];
          save();
        },
      },
      gate: {
        get: () => cur.plan,
        set: (plan) => {
          cur.plan = plan;
          save();
        },
      },
      footHtml:
        iv.idx < iv.problems.length - 1
          ? `<div class="prob-nav"><span></span><button class="ghost" data-go="${iv.idx + 1}">Próximo problema →</button></div>`
          : `<div class="prob-nav">${iv.idx > 0 ? `<button class="ghost" data-go="${iv.idx - 1}">← Problema anterior</button>` : "<span></span>"}<button class="ghost" data-finish>Encerrar e ver resumo</button></div>`,
      onRunStart: () => {
        cur.runs++;
        save();
      },
      onRun: (info) => {
        cur.lang = info.lang;
        save();
      },
      onSolved: () => {
        cur.solved = true;
        cur.solvedAt = Date.now() - iv.startedAt;
        save();
        const last = iv.idx === iv.problems.length - 1 || iv.problems.every((x) => x.solved);
        const box = ws.outcome(`<div class="result-line pass">Problema ${iv.idx + 1} resolvido em ${app.fmtDur(cur.timeMs)}.</div>
          <div class="row" style="margin-bottom:18px">${
            last ? '<button data-finish>Encerrar e ver resumo</button>' : `<button data-go="${iv.idx + 1}">Próximo problema →</button>`
          }</div>`);
        bindNav(box);
        const step = view.querySelector(`.iv-step[data-go="${iv.idx}"]`);
        if (step && !step.querySelector(".iv-ok")) {
          step.classList.add("done");
          step.insertAdjacentHTML("beforeend", '<span class="iv-ok">resolvido</span>');
        }
      },
    });

    function bindNav(root) {
      root.querySelectorAll("[data-go]").forEach((b) => {
        b.onclick = () => {
          const k = Number(b.dataset.go);
          if (k === iv.idx) return;
          iv.idx = k;
          save();
          app.route();
        };
      });
      root.querySelectorAll("[data-finish]").forEach((b) => {
        b.onclick = () => {
          if (iv.problems.every((x) => x.solved) || confirm("Encerrar a entrevista agora?")) finish();
        };
      });
    }
    bindNav(view);
    $("#iv-end").onclick = () => {
      if (confirm("Encerrar a entrevista agora? O tempo restante será descartado.")) finish();
    };

    // Cronômetro: conta o tempo do problema atual e encerra ao chegar a zero.
    let lastTick = Date.now();
    let sinceSave = 0;
    const timer = setInterval(() => {
      if (!A().state.interview) return clearInterval(timer);
      const now = Date.now();
      const delta = Math.min(now - lastTick, 2000);
      lastTick = now;
      if (!cur.solved) cur.timeMs += delta;
      sinceSave += delta;
      if (sinceSave > 5000) {
        sinceSave = 0;
        save();
      }
      const left = remaining(iv);
      const el = document.getElementById("iv-time");
      app.setTitle(`Entrevista · ${app.fmtDur(left)}`);
      if (el) {
        el.textContent = app.fmtDur(left);
        el.parentNode.classList.toggle("low", left < 5 * 60 * 1000);
      }
      if (left <= 0) {
        clearInterval(timer);
        finish();
      }
    }, 1000);
    app.onCleanup(() => {
      clearInterval(timer);
      save();
    });
  }

  function verdict(declared, ref) {
    const esc = A().esc;
    const same = LCWorkspace.sameComplexity(declared, ref);
    return `<span class="cx-decl">${declared ? esc(declared) : "—"}</span><span class="cx-ref">referência ${ref ? esc(ref) : "—"}</span>${
      same === null ? "" : `<span class="cx-v ${same ? "ok" : "bad"}">${same ? "confere" : "difere"}</span>`
    }`;
  }

  function renderSummary(i) {
    const app = A();
    const { state, save, view, crumbs, esc, $ } = app;
    const rec = state.interviews[i];
    if (!rec) return (location.hash = "#/entrevista");
    app.renderSidebar(null);
    app.setTitle("Resumo da entrevista");
    const solved = rec.problems.filter((x) => x.solved).length;
    const runs = rec.problems.reduce((n, x) => n + (x.runs || 0), 0);

    view.innerHTML = `
      ${crumbs(["Início", "#/"], ["Entrevista simulada", "#/entrevista"], "Resumo")}
      <div class="page wide">
        <div class="eyebrow">Entrevista simulada<span class="sep">·</span>${app.fmtDateTime(rec.at)}</div>
        <h1>Resumo da entrevista</h1>
        <div class="metrics">
          <div><b>${solved}<span class="muted">/${rec.problems.length}</span></b><span>problemas resolvidos</span></div>
          <div><b>${app.fmtDur(rec.usedMs)}</b><span>de ${Math.round(rec.durationMs / 60000)} minutos</span></div>
          <div><b>${runs}</b><span>execuções</span></div>
        </div>

        ${rec.problems
          .map((x, k) => {
            const f = app.findProblem(x.id);
            const pat = app.PATTERNS.find((p) => p.id === x.patternId);
            return `<section class="section iv-prob">
            <div class="section-head"><div class="eyebrow">Problema ${k + 1}<span class="sep">·</span>${esc(pat ? pat.title : "")}</div>${f ? `<a class="small" href="#/p/${f.pattern.id}/ex/${f.prob.id}">Abrir exercício</a>` : ""}</div>
            <h2>${esc(x.title)} ${app.diff(x.difficulty)}</h2>
            <dl class="kv">
              <dt>Resultado</dt><dd>${x.solved ? '<span class="ok-text">resolvido</span>' : '<span class="bad-text">não resolvido</span>'}</dd>
              <dt>Tempo gasto</dt><dd class="mono">${app.fmtDur(x.timeMs || 0)}</dd>
              <dt>Execuções</dt><dd class="mono">${x.runs || 0}</dd>
              <dt>Linguagem</dt><dd>${x.lang === "py" ? "Python" : "JavaScript"}</dd>
              <dt>Tempo declarado</dt><dd class="cx">${verdict(x.plan && x.plan.time, x.ref && x.ref.time)}</dd>
              <dt>Espaço declarado</dt><dd class="cx">${verdict(x.plan && x.plan.space, x.ref && x.ref.space)}</dd>
            </dl>
            ${x.plan ? `<div class="eyebrow" style="margin-top:18px">Sua abordagem</div><p class="plan-text">${esc(x.plan.approach)}</p>` : '<p class="muted">Abordagem não registrada (o problema não foi iniciado).</p>'}
          </section>`;
          })
          .join("")}

        <section class="section">
          <div class="eyebrow">Autoavaliação<span class="sep">·</span>1 a 4</div>
          <div class="rubric">${CRITERIA.map(
            (c) => `<div class="rubric-row">
              <div><div class="set-title">${c.label}</div><p class="set-desc">${c.desc}</p></div>
              <div class="seg score" data-c="${c.id}">${[1, 2, 3, 4]
                .map((n) => `<button data-v="${n}" class="${(rec.self || {})[c.id] === n ? "active" : ""}" title="${SCALE[n]}">${n}</button>`)
                .join("")}</div>
            </div>`
          ).join("")}</div>
          <p class="muted small" id="self-avg"></p>
        </section>

        <div class="intro-actions"><a class="btn" href="#/entrevista">Voltar</a><button class="ghost" id="iv-del">Excluir do histórico</button></div>
      </div>`;

    const avg = () => {
      const v = Object.values(rec.self || {});
      $("#self-avg").textContent = v.length ? `Média: ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} de 4 (${v.length} de ${CRITERIA.length} critérios).` : "Avalie cada critério de 1 (fraco) a 4 (ótimo).";
    };
    avg();
    view.querySelector(".rubric").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-v]");
      if (!b) return;
      const seg = b.closest("[data-c]");
      rec.self = rec.self || {};
      rec.self[seg.dataset.c] = Number(b.dataset.v);
      save();
      seg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
      avg();
    });
    $("#iv-del").onclick = () => {
      if (!confirm("Excluir esta entrevista do histórico?")) return;
      state.interviews.splice(i, 1);
      save();
      location.hash = "#/entrevista";
    };
  }

  function renderLanding() {
    const app = A();
    const { state, save, view, crumbs, esc, $ } = app;
    app.renderSidebar(null);
    app.setTitle("Entrevista simulada");
    const iv = state.interview;
    const active = iv && remaining(iv) > 0;
    if (iv && !active) return finish();
    const kind = state.settings.practicePool === "all" ? "all" : "studied";

    view.innerHTML = `
      ${crumbs(["Início", "#/"], "Entrevista simulada")}
      <div class="page">
        <div class="eyebrow">Entrevista simulada<span class="sep">·</span>45 minutos</div>
        <h1>Simule uma entrevista técnica</h1>
        <p class="lede">Dois problemas sorteados: o primeiro fácil ou médio, o segundo médio ou difícil. O padrão fica oculto, não há dicas nem solução,
        e o editor só é liberado depois que você explica a abordagem e estima a complexidade.</p>
        ${
          active
            ? `<p class="notice">Entrevista em andamento: ${app.fmtDur(remaining(iv))} restantes.</p>
               <div class="intro-actions"><a class="btn" href="#/entrevista/sessao">Continuar</a><button class="ghost" id="iv-abort">Encerrar</button></div>`
            : `<div class="set-row compact">
                <div><div class="set-title">Sortear de</div><p class="set-desc">${kind === "studied" ? "Padrões com aula concluída (todos, se ainda não houver o suficiente)." : "Todos os padrões."}</p></div>
                <div class="seg" id="pool"><button data-v="studied" class="${kind === "studied" ? "active" : ""}">Padrões estudados</button><button data-v="all" class="${kind === "all" ? "active" : ""}">Todos</button></div>
              </div>
              <div class="intro-actions"><button id="iv-start">Começar entrevista</button></div>`
        }
        <ol class="method">
          <li><b>Entenda e explique.</b> Leia o enunciado, escreva a abordagem e a complexidade de tempo e espaço.</li>
          <li><b>Codifique.</b> Execute os testes quantas vezes quiser; cada execução é contada.</li>
          <li><b>Gerencie o tempo.</b> O cronômetro é único para os dois problemas. Ao zerar, a entrevista termina.</li>
          <li><b>Avalie-se.</b> No resumo, compare sua complexidade com a de referência e dê notas de 1 a 4.</li>
        </ol>

        <section class="section">
          <div class="section-head"><div class="eyebrow">Histórico<span class="sep">·</span>${state.interviews.length}</div></div>
          ${
            state.interviews.length
              ? `<div class="rv-list">${state.interviews
                  .map((r, i) => {
                    const v = Object.values(r.self || {});
                    const solved = r.problems.filter((x) => x.solved).length;
                    return `<a class="rv-row link-row" href="#/entrevista/h/${i}">
                      <span class="rv-when">${app.fmtDate(r.at)}</span>
                      <span class="rv-title">${r.problems.map((x) => esc(x.title)).join(" · ")}<span class="rv-sub">${app.fmtDur(r.usedMs)} usados · ${r.problems.reduce((n, x) => n + (x.runs || 0), 0)} execuções${
                        v.length ? ` · autoavaliação ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}` : ""
                      }</span></span>
                      <span class="rv-score ${solved === r.problems.length ? "ok" : ""}">${solved}/${r.problems.length}</span>
                    </a>`;
                  })
                  .join("")}</div>`
              : '<p class="empty">Nenhuma entrevista realizada ainda.</p>'
          }
        </section>
      </div>`;

    const s = $("#iv-start");
    if (s) s.onclick = start;
    const pool = $("#pool");
    if (pool)
      pool.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        state.settings.practicePool = b.dataset.v;
        save();
        renderLanding();
      });
    const ab = $("#iv-abort");
    if (ab)
      ab.onclick = () => {
        if (confirm("Encerrar a entrevista em andamento?")) finish();
      };
  }

  Pages.interview = function (parts) {
    if (parts[0] === "sessao") return renderSession();
    if (parts[0] === "h") return renderSummary(Number(parts[1] || 0));
    return renderLanding();
  };
})();
