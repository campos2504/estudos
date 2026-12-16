(function () {
  const PATTERNS = (window.LC_PATTERNS || []).slice().sort((a, b) => a.order - b.order);
  const PHASES = [
    { title: "Arrays e strings", from: 1, to: 6 },
    { title: "Pilhas, filas, busca e listas", from: 7, to: 11 },
    { title: "Árvores, heaps e recursão", from: 12, to: 16 },
    { title: "Grafos e tries", from: 17, to: 20 },
    { title: "Bits e matemática", from: 21, to: 22 },
    { title: "Programação dinâmica", from: 23, to: 99 },
  ];
  const inPhase = (ph) => PATTERNS.filter((p) => p.order >= ph.from && p.order <= ph.to);
  const STORE_KEY = "lc-estudo-v1";

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const num = (n) => String(n).padStart(2, "0");
  const view = $("#view");
  let cleanup = [];

  // ---------- Progresso ----------
  // Campos novos são adicionados com padrão; o formato antigo continua válido.
  const defaults = () => ({
    lessons: {},
    solved: {},
    code: {},
    codePy: {},
    hints: {},
    quiz: { right: 0, total: 0 },
    last: null,
    settings: { lang: "js", explainFirst: false, hidePattern: false, practicePool: "studied" },
    explain: {},
    srs: {},
    recog: { right: 0, total: 0, log: [] },
    errors: [],
    interviews: [],
    interview: null,
  });
  let loaded = {};
  try {
    loaded = JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {};
  } catch {}
  const state = Object.assign(defaults(), loaded);
  state.settings = Object.assign(defaults().settings, loaded.settings || {});
  state.recog = Object.assign(defaults().recog, loaded.recog || {});
  const save = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Não foi possível salvar o progresso:", e);
    }
  };

  const allProblems = () => PATTERNS.flatMap((p) => p.problems.map((prob) => ({ pattern: p, prob })));
  const findProblem = (id) => {
    for (const p of PATTERNS) {
      const idx = p.problems.findIndex((x) => x.id === id);
      if (idx >= 0) return { pattern: p, prob: p.problems[idx], idx };
    }
    return null;
  };
  const patternStats = (p) => {
    const solved = p.problems.filter((x) => state.solved[x.id]).length;
    const lessonSeen = Math.min(state.lessons[p.id] || 0, p.lesson.length);
    return { solved, total: p.problems.length, lessonDone: lessonSeen >= p.lesson.length, lessonSeen };
  };
  const studiedPatterns = () => PATTERNS.filter((p) => patternStats(p).lessonDone);
  const diffClass = (d) => ({ Fácil: "easy", Médio: "medium", Difícil: "hard" })[d] || "";
  const diff = (d) => `<span class="diff ${diffClass(d)}">${esc(d)}</span>`;
  const crumbs = (...parts) =>
    `<div class="crumbs">${parts.map((p) => (Array.isArray(p) ? `<a href="${p[1]}">${esc(p[0])}</a>` : esc(p))).join('<span class="sep">/</span>')}</div>`;
  const fmtDate = (t) => {
    const d = new Date(t);
    const opts = { day: "2-digit", month: "short" };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
    return d.toLocaleDateString("pt-BR", opts).replace(/\.$/, "");
  };
  const fmtDateTime = (t) =>
    new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  const fmtDur = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  const dueCount = () => (window.LCSRS ? LCSRS.due(state.srs).filter((d) => findProblem(d.id)).length : 0);
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function markSolved(id) {
    if (!state.solved[id]) state.solved[id] = Date.now();
    if (window.LCSRS) LCSRS.schedule(state.srs, id);
    save();
    renderSidebar(sidebarActive);
  }

  // ---------- Topbar ----------
  const topbar = $(".topbar");
  let titleEl = $("#topbar-title");
  if (!titleEl && topbar) {
    titleEl = document.createElement("div");
    titleEl.id = "topbar-title";
    const menu = $("#menu-toggle");
    if (menu && menu.parentNode === topbar) menu.after(titleEl);
    else topbar.prepend(titleEl);
  }
  function setTitle(t) {
    if (titleEl) titleEl.textContent = t || "";
    document.title = t ? `${t} — Estudo LeetCode` : "Estudo LeetCode — Padrões";
  }

  // ---------- Sidebar ----------
  let sidebarActive = null;
  const TOOLS = [
    { href: "#/revisao", key: "revisao", label: "Revisão", count: () => dueCount() },
    { href: "#/pratica", key: "pratica", label: "Prática mista" },
    { href: "#/entrevista", key: "entrevista", label: "Entrevista simulada" },
    { href: "#/erros", key: "erros", label: "Diário de erros" },
    { href: "#/quiz", key: "quiz", label: "Reconhecimento" },
    { href: "#/config", key: "config", label: "Configurações" },
  ];

  function renderSidebar(activeId) {
    sidebarActive = activeId;
    $("#nav").innerHTML = PHASES.map((ph) => {
      const items = inPhase(ph);
      if (!items.length) return "";
      return `<div class="nav-level">${ph.title}</div>${items
        .map((p) => {
          const s = patternStats(p);
          return `<a href="#/p/${p.id}" class="nav-item ${p.id === activeId ? "active" : ""}">
            <span class="nav-num">${num(p.order)}</span>
            <span>${esc(p.title)}</span>
            <span class="nav-count ${s.solved === s.total ? "complete" : ""}">${s.solved}/${s.total}</span>
          </a>`;
        })
        .join("")}`;
    }).join("");

    const foot = $(".nav-foot");
    if (foot) {
      const route = location.hash.replace(/^#\/?/, "").split("/")[0];
      foot.innerHTML =
        `<div class="nav-level">Treino</div>` +
        TOOLS.map((t) => {
          const c = t.count ? t.count() : null;
          return `<a href="${t.href}" class="nav-tool ${route === t.key ? "active" : ""}"><span>${t.label}</span>${
            c !== null ? `<span class="nav-badge ${c ? "on" : ""}" data-due="${c}">${c}</span>` : ""
          }</a>`;
        }).join("");
    }

    const all = allProblems();
    const solved = all.filter((x) => state.solved[x.prob.id]).length;
    const pct = all.length ? Math.round((solved / all.length) * 100) : 0;
    $("#global-progress").innerHTML = `<div class="gp-label"><span>${solved} / ${all.length} exercícios</span><span>${pct}%</span></div><div class="bar"><i style="width:${pct}%"></i></div>`;
  }

  // ---------- Home ----------
  function nextStep() {
    for (const p of PATTERNS) {
      const s = patternStats(p);
      if (!s.lessonDone) return { href: `#/p/${p.id}/aula/${Math.min(s.lessonSeen, p.lesson.length - 1)}`, label: `${p.title}: aula` };
      const prob = p.problems.find((x) => !state.solved[x.id]);
      if (prob) return { href: `#/p/${p.id}/ex/${prob.id}`, label: `${p.title}: ${prob.title}` };
    }
    return null;
  }

  function reviewRows(items, { actions = true, limit = Infinity } = {}) {
    return items
      .slice(0, limit)
      .map((d) => {
        const f = findProblem(d.id);
        if (!f) return "";
        const when =
          d.overdue !== undefined
            ? d.overdue > 0
              ? `<span class="late">atrasada ${d.overdue} ${d.overdue === 1 ? "dia" : "dias"}</span>`
              : "hoje"
            : `em ${d.inDays} ${d.inDays === 1 ? "dia" : "dias"}`;
        const ivl = LCSRS.INTERVALS[d.entry.step || 0];
        return `<div class="rv-row" data-id="${d.id}">
          <span class="rv-when">${when}</span>
          <span class="rv-title">${d.overdue !== undefined ? `<a href="#/revisao/${d.id}">${esc(f.prob.title)}</a>` : esc(f.prob.title)}<span class="rv-sub">intervalo ${ivl} ${ivl === 1 ? "dia" : "dias"}${d.entry.reviews ? ` · ${d.entry.reviews} ${d.entry.reviews === 1 ? "revisão" : "revisões"}` : ""}</span></span>
          ${diff(f.prob.difficulty)}
          ${
            actions
              ? `<span class="rv-actions">${d.overdue !== undefined ? `<a class="btn small" href="#/revisao/${d.id}">Revisar</a><button class="ghost small" data-act="postpone">Adiar</button>` : ""}<button class="link small" data-act="remove">Remover</button></span>`
              : ""
          }
        </div>`;
      })
      .join("");
  }

  function bindReviewActions(root, rerender) {
    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const id = btn.closest("[data-id]")?.dataset.id;
      if (!id) return;
      if (btn.dataset.act === "postpone") LCSRS.postpone(state.srs, id);
      if (btn.dataset.act === "remove") {
        if (!confirm("Remover este exercício da revisão espaçada?")) return;
        LCSRS.remove(state.srs, id);
      }
      save();
      rerender();
    });
  }

  function renderHome() {
    renderSidebar(null);
    setTitle("Início");
    const next = nextStep();
    const all = allProblems();
    const solved = all.filter((x) => state.solved[x.prob.id]).length;
    const lessonsDone = PATTERNS.filter((p) => patternStats(p).lessonDone).length;
    const started = solved > 0 || Object.keys(state.lessons).length > 0;
    const due = window.LCSRS ? LCSRS.due(state.srs).filter((d) => findProblem(d.id)) : [];
    const quizPct = state.quiz.total ? Math.round((state.quiz.right / state.quiz.total) * 100) + "%" : "—";

    const tools = [
      { href: "#/revisao", title: "Revisão", desc: "Exercícios resolvidos voltam em 1, 3, 7, 21 e 60 dias, sem dicas.", meta: due.length ? `${due.length} ${due.length === 1 ? "pendente" : "pendentes"} hoje` : "nada pendente", on: due.length > 0 },
      { href: "#/pratica", title: "Prática mista", desc: "Exercícios sorteados com o padrão oculto, como numa entrevista.", meta: state.recog.total ? `${Math.round((state.recog.right / state.recog.total) * 100)}% de reconhecimento` : "" },
      { href: "#/entrevista", title: "Entrevista simulada", desc: "45 minutos, dois problemas, explicação antes do código.", meta: state.interviews.length ? `${state.interviews.length} ${state.interviews.length === 1 ? "realizada" : "realizadas"}` : "" },
      { href: "#/erros", title: "Diário de erros", desc: "Por que suas execuções falham, por categoria e por padrão.", meta: state.errors.length ? `${state.errors.length} ${state.errors.length === 1 ? "registro" : "registros"}` : "" },
      { href: "#/quiz", title: "Reconhecimento", desc: "Leia o enunciado e identifique o padrão.", meta: state.quiz.total ? `${quizPct} de acerto` : "" },
    ];

    view.innerHTML = `
      <section class="intro">
        <div class="eyebrow">Estudo de algoritmos<span class="sep">·</span>${PATTERNS.length} padrões</div>
        <h1>Resolva problemas de LeetCode reconhecendo o padrão.</h1>
        <p class="lede">A maioria das questões de entrevista é variação de poucos padrões. Cada padrão aqui tem uma aula com
        animação passo a passo e uma sequência de exercícios com testes automáticos, do mais simples ao mais difícil.</p>
        <div class="intro-actions">
          ${next ? `<a class="btn" href="${next.href}">${started ? "Continuar" : "Começar"}: ${esc(next.label)}</a>` : `<span class="muted">Trilha concluída.</span>`}
          ${due.length ? `<a class="btn ghost" href="#/revisao">Revisar hoje<span class="btn-count">${due.length}</span></a>` : `<a class="btn ghost" href="#/quiz">Treinar reconhecimento</a>`}
        </div>
      </section>

      <div class="metrics">
        <div><b>${solved}<span class="muted">/${all.length}</span></b><span>exercícios resolvidos</span></div>
        <div><b>${lessonsDone}<span class="muted">/${PATTERNS.length}</span></b><span>aulas concluídas</span></div>
        <div><b>${due.length}</b><span>revisões para hoje</span></div>
        <div><b>${quizPct}</b><span>acerto no quiz</span></div>
      </div>

      ${
        due.length
          ? `<section class="section">
          <div class="section-head"><div class="eyebrow">Revisão de hoje<span class="sep">·</span>${due.length}</div><a class="small" href="#/revisao">Ver todas</a></div>
          <div class="rv-list" id="home-review">${reviewRows(due, { limit: 5 })}</div>
        </section>`
          : ""
      }

      <section class="section">
        <div class="eyebrow">Treino</div>
        <div class="tool-list">${tools
          .map(
            (t) => `<a class="tool-row" href="${t.href}">
            <span class="tool-title">${t.title}</span>
            <span class="tool-desc">${t.desc}</span>
            <span class="tool-meta ${t.on ? "on" : ""}">${t.meta}</span>
          </a>`
          )
          .join("")}</div>
      </section>

      <section class="section">
        <div class="eyebrow">Método</div>
        <ol class="method">
          <li><b>Estude a aula.</b> Entenda a ideia, por que ela funciona e acompanhe a animação até conseguir prever o próximo passo.</li>
          <li><b>Memorize o template.</b> O esqueleto de código se repete em todos os problemas do padrão.</li>
          <li><b>Resolva em ordem.</b> Use as dicas uma de cada vez antes de abrir a solução, e depois reescreva sem olhar.</li>
          <li><b>Revise e misture.</b> Refaça os exercícios nas revisões e pratique com o padrão oculto para treinar o reconhecimento.</li>
        </ol>
      </section>

      ${PHASES.map((ph, k) => {
        const items = inPhase(ph);
        if (!items.length) return "";
        return `<section class="section">
          <div class="section-head"><div class="eyebrow">Fase ${k + 1}<span class="sep">·</span>${ph.title}</div></div>
          <div class="track">${items
            .map((p) => {
              const s = patternStats(p);
              return `<a class="track-row" href="#/p/${p.id}">
                <span class="tr-num">${num(p.order)}</span>
                <span><span class="tr-title">${esc(p.title)}</span> <span class="tag">${esc(p.level)}</span><span class="tr-sum">${esc(p.summary)}</span></span>
                <span class="tr-lesson ${s.lessonDone ? "ok" : ""}">${s.lessonDone ? "aula vista" : s.lessonSeen ? `aula ${s.lessonSeen}/${p.lesson.length}` : "aula —"}</span>
                <span class="tr-prog">${s.solved}/${s.total} exercícios<div class="bar"><i style="width:${(s.solved / s.total) * 100}%"></i></div></span>
              </a>`;
            })
            .join("")}</div>
        </section>`;
      }).join("")}

      <p class="muted small" style="margin-top:48px"><a class="muted" href="#/config">Configurações, exportar e apagar progresso</a></p>`;

    const hr = $("#home-review");
    if (hr) bindReviewActions(hr, renderHome);
  }

  // ---------- Padrão ----------
  function patternHeader(p, tab) {
    const s = patternStats(p);
    return `
      ${crumbs(["Início", "#/"], p.title)}
      <header class="pattern-head">
        <div class="eyebrow">Padrão ${num(p.order)}<span class="sep">·</span>${esc(p.level)}</div>
        <h1>${esc(p.title)}</h1>
        <p>${esc(p.summary)}</p>
      </header>
      <nav class="tabs">
        <a href="#/p/${p.id}/aula/0" class="${tab === "aula" ? "active" : ""}">Aula<span class="tag">${s.lessonDone ? "concluída" : `${p.lesson.length} passos`}</span></a>
        <a href="#/p/${p.id}/ex" class="${tab === "ex" ? "active" : ""}">Exercícios<span class="tag">${s.solved}/${s.total}</span></a>
      </nav>`;
  }

  // Swipe esquerda/direita no palco da animação avança/volta um passo.
  function addSwipe(container) {
    const stage = $(".player-stage", container);
    if (!stage) return;
    let x0 = null;
    let y0 = null;
    stage.addEventListener("touchstart", (e) => {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      $(`[data-a="${dx < 0 ? "next" : "prev"}"]`, container)?.click();
    });
  }

  function renderLesson(p, stepIdx) {
    const steps = p.lesson;
    const i = Math.max(0, Math.min(steps.length - 1, stepIdx));
    const step = steps[i];
    state.lessons[p.id] = Math.max(state.lessons[p.id] || 0, i + 1);
    state.last = location.hash;
    save();
    renderSidebar(p.id);
    setTitle(p.title);

    const signals =
      i === 0 && p.signals
        ? `<div class="signals"><div class="eyebrow">Sinais de que o problema pede este padrão</div><ul>${p.signals.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>`
        : "";

    view.innerHTML = `
      ${patternHeader(p, "aula")}
      <div class="lesson">
        <ol class="toc">${steps
          .map(
            (s, k) =>
              `<li class="${k === i ? "active" : k < (state.lessons[p.id] || 0) ? "seen" : ""}"><a href="#/p/${p.id}/aula/${k}"><span>${esc(s.title)}</span></a></li>`
          )
          .join("")}</ol>
        <article class="lesson-step">
          <div class="eyebrow">Passo ${i + 1} de ${steps.length}</div>
          <h2>${esc(step.title)}</h2>
          ${step.video ? `<video class="lesson-video" src="${esc(step.video)}" controls preload="metadata" playsinline></video>` : ""}
          <div class="content">${step.html || ""}</div>
          ${step.code ? `<pre class="code-block">${LCEditor.highlight(step.code)}</pre>` : ""}
          ${step.demo ? `<div class="demo-mount"></div><p class="muted small demo-help"><span class="only-hover">Use as setas ← e → do teclado para avançar.</span><span class="only-touch">Deslize para os lados para avançar ou voltar.</span></p>` : ""}
          ${signals}
          <div class="lesson-nav">
            ${i > 0 ? `<a class="btn ghost" href="#/p/${p.id}/aula/${i - 1}">Anterior</a>` : "<span></span>"}
            ${
              i < steps.length - 1
                ? `<a class="btn" href="#/p/${p.id}/aula/${i + 1}"><span class="hide-sm">Próximo: ${esc(steps[i + 1].title)}</span><span class="show-sm">Próximo</span></a>`
                : `<a class="btn" href="#/p/${p.id}/ex/${p.problems[0].id}">Ir para os exercícios</a>`
            }
          </div>
        </article>
      </div>`;

    if (step.demo) {
      const demo = (p.demos || []).find((d) => d.id === step.demo);
      if (demo) {
        const mount = $(".demo-mount");
        cleanup.push(LCViz.mountPlayer(mount, demo));
        addSwipe(mount);
      }
    }
  }

  function renderProblemList(p) {
    renderSidebar(p.id);
    setTitle(p.title);
    view.innerHTML = `
      ${patternHeader(p, "ex")}
      <p class="muted" style="max-width:68ch">Resolva em ordem: cada exercício aplica o padrão de forma um pouco mais elaborada que o anterior.</p>
      <div class="problem-list">${p.problems
        .map((prob, k) => {
          const started = state.code[prob.id] || state.codePy[prob.id];
          return `<a class="problem-row" href="#/p/${p.id}/ex/${prob.id}">
          <span class="status ${state.solved[prob.id] ? "solved" : started ? "started" : ""}" title="${state.solved[prob.id] ? "Resolvido" : started ? "Em andamento" : "Não iniciado"}"></span>
          <span class="pr-num">${num(k + 1)}</span>
          <span class="pr-title">${esc(prob.title)}</span>
          <span class="tag">${prob.leetcode ? `LC ${prob.leetcode}` : ""}</span>
          ${diff(prob.difficulty)}
        </a>`;
        })
        .join("")}</div>`;
  }

  // ---------- Exercício (modo normal) ----------
  function renderProblem(p, probId) {
    const idx = p.problems.findIndex((x) => x.id === probId);
    if (idx < 0) return renderProblemList(p);
    const prob = p.problems[idx];
    const prev = p.problems[idx - 1];
    const next = p.problems[idx + 1];
    const nextPattern = PATTERNS[PATTERNS.indexOf(p) + 1];
    const hide = !!state.settings.hidePattern;
    state.last = location.hash;
    save();
    renderSidebar(hide ? null : p.id);
    setTitle(prob.title);

    view.innerHTML = `${hide ? crumbs(["Início", "#/"], "Exercício") : crumbs(["Início", "#/"], [p.title, `#/p/${p.id}/ex`], prob.title)}<div class="ws-mount"></div>`;
    const nextHref = next ? `#/p/${p.id}/ex/${next.id}` : nextPattern ? `#/p/${nextPattern.id}/aula/0` : "#/";
    LCWorkspace.mount($(".ws-mount", view), {
      p,
      prob,
      mode: "normal",
      eyebrow: hide ? "Exercício<span class=\"sep\">·</span>padrão oculto" : `Exercício ${idx + 1} de ${p.problems.length}<span class="sep">·</span>${esc(p.title)}`,
      next: { href: nextHref, label: next ? "Próximo exercício" : nextPattern ? "Próximo padrão" : "Início" },
      footHtml: `<div class="prob-nav">
          ${prev ? `<a class="btn ghost" href="#/p/${p.id}/ex/${prev.id}">← ${hide ? "Anterior" : esc(prev.title)}</a>` : "<span></span>"}
          ${
            next
              ? `<a class="btn ghost" href="#/p/${p.id}/ex/${next.id}">${hide ? "Próximo" : esc(next.title)} →</a>`
              : nextPattern && !hide
              ? `<a class="btn ghost" href="#/p/${nextPattern.id}/aula/0">${esc(nextPattern.title)} →</a>`
              : "<span></span>"
          }
        </div>`,
    });
  }

  // ---------- Quiz ----------
  function renderQuiz() {
    renderSidebar(null);
    setTitle("Reconhecimento");
    const pool = allProblems();
    if (pool.length < 4) {
      view.innerHTML = "<p>Conteúdo insuficiente para o quiz.</p>";
      return;
    }
    const { pattern, prob } = pool[Math.floor(Math.random() * pool.length)];
    const others = shuffle(PATTERNS.filter((x) => x.id !== pattern.id)).slice(0, 3);
    const options = shuffle([pattern, ...others]);
    const rc = state.recog;

    view.innerHTML = `
      ${crumbs(["Início", "#/"], "Reconhecimento")}
      <div class="quiz">
        <div class="eyebrow">Qual padrão resolve este problema?<span class="sep">·</span>Placar ${state.quiz.right}/${state.quiz.total}</div>
        <h1>Reconhecimento de padrões</h1>
        <p class="muted">Leia o enunciado e escolha o padrão mais adequado.${
          rc.total ? ` Na prática mista e nas revisões você acertou o padrão em ${rc.right} de ${rc.total} exercícios (${Math.round((rc.right / rc.total) * 100)}%).` : ""
        }</p>
        <div class="quiz-card">
          <h2>${esc(prob.title)}</h2>
          <div class="desc">${prob.description}</div>
        </div>
        <div class="quiz-options">${options.map((o) => `<button class="quiz-opt" data-id="${o.id}"><span class="tag">${num(o.order)}</span>${esc(o.title)}</button>`).join("")}</div>
        <div id="quiz-feedback"></div>
      </div>`;

    view.querySelector(".quiz-options").addEventListener("click", (e) => {
      const btn = e.target.closest(".quiz-opt");
      if (!btn || view.querySelector(".quiz-opt.right")) return;
      const ok = btn.dataset.id === pattern.id;
      state.quiz.total++;
      if (ok) state.quiz.right++;
      save();
      view.querySelectorAll(".quiz-opt").forEach((b) => {
        if (b.dataset.id === pattern.id) b.classList.add("right");
        else if (b === btn) b.classList.add("wrong");
        b.disabled = true;
      });
      $("#quiz-feedback").innerHTML = `
        <div class="feedback ${ok ? "pass" : "fail"}">
          <h3>${ok ? "Correto" : `Resposta: ${esc(pattern.title)}`}</h3>
          ${pattern.signals ? `<div class="eyebrow">Sinais do padrão</div><ul>${pattern.signals.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
          <div class="row">
            <button id="quiz-next">Próxima pergunta</button>
            <a class="btn ghost" href="#/p/${pattern.id}/ex/${prob.id}">Resolver este exercício</a>
          </div>
        </div>`;
      $("#quiz-next").onclick = renderQuiz;
    });
  }

  // ---------- Configurações ----------
  function renderConfig() {
    renderSidebar(null);
    setTitle("Configurações");
    const s = state.settings;
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("lc-"));
    const bytes = keys.reduce((n, k) => n + (localStorage.getItem(k) || "").length, 0);

    view.innerHTML = `
      ${crumbs(["Início", "#/"], "Configurações")}
      <div class="page">
        <div class="eyebrow">Preferências</div>
        <h1>Configurações</h1>
        <div class="settings">
          <div class="set-row">
            <div><div class="set-title">Linguagem padrão</div><p class="set-desc">Usada ao abrir um exercício. O código é salvo separadamente para cada linguagem.${
              window.LCRunner && LCRunner.pythonAvailable && !LCRunner.pythonAvailable()
                ? " Python precisa do app servido por http(s); abrindo o arquivo direto do disco, só JavaScript executa."
                : " Python é baixado (~10 MB) na primeira execução."
            }</p></div>
            <div class="seg" id="set-lang"><button data-v="js" class="${s.lang !== "py" ? "active" : ""}">JavaScript</button><button data-v="py" class="${s.lang === "py" ? "active" : ""}">Python</button></div>
          </div>
          <label class="set-row">
            <div><div class="set-title">Explicar antes de codar</div><p class="set-desc">Exige escrever a abordagem e a complexidade antes de liberar o editor. O texto fica salvo e aparece ao lado da solução.</p></div>
            <input type="checkbox" class="switch" id="set-explain" ${s.explainFirst ? "checked" : ""} />
          </label>
          <label class="set-row">
            <div><div class="set-title">Ocultar o padrão nos exercícios</div><p class="set-desc">Esconde o nome do padrão no cabeçalho, no caminho e no lembrete da página do exercício.</p></div>
            <input type="checkbox" class="switch" id="set-hide" ${s.hidePattern ? "checked" : ""} />
          </label>
        </div>

        <div class="eyebrow" style="margin-top:40px">Dados</div>
        <div class="settings">
          <div class="set-row">
            <div><div class="set-title">Exportar progresso</div><p class="set-desc">Baixa um arquivo JSON com todo o progresso salvo neste navegador (${keys.length} ${keys.length === 1 ? "chave" : "chaves"}, ${(bytes / 1024).toFixed(1)} KB).</p></div>
            <button class="ghost" id="btn-export">Exportar JSON</button>
          </div>
          <div class="set-row">
            <div><div class="set-title">Importar progresso</div><p class="set-desc">Substitui o progresso atual pelo de um arquivo exportado.</p><p class="set-desc" id="import-msg"></p></div>
            <label class="btn ghost file-btn">Importar JSON<input type="file" accept="application/json,.json" id="file-import" hidden /></label>
          </div>
          <div class="set-row">
            <div><div class="set-title">Apagar progresso</div><p class="set-desc">Remove aulas vistas, exercícios resolvidos, códigos, revisões, diário e histórico de entrevistas.</p></div>
            <button class="ghost danger" id="btn-reset-all">Apagar tudo</button>
          </div>
        </div>
      </div>`;

    $("#set-lang").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      s.lang = b.dataset.v;
      save();
      renderConfig();
    });
    $("#set-explain").onchange = (e) => {
      s.explainFirst = e.target.checked;
      save();
    };
    $("#set-hide").onchange = (e) => {
      s.hidePattern = e.target.checked;
      save();
    };
    $("#btn-export").onclick = () => {
      save();
      const data = {};
      Object.keys(localStorage)
        .filter((k) => k.startsWith("lc-"))
        .forEach((k) => (data[k] = localStorage.getItem(k)));
      const blob = new Blob([JSON.stringify({ app: "estudo-leetcode", version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `estudo-leetcode-progresso-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 1000);
    };
    $("#file-import").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const msg = $("#import-msg");
      try {
        const json = JSON.parse(await file.text());
        const data = json && json.data;
        if (!data || typeof data !== "object" || !Object.keys(data).some((k) => k.startsWith("lc-"))) throw new Error("arquivo sem dados do app");
        if (!confirm("Substituir o progresso atual pelo do arquivo?")) return;
        Object.keys(localStorage)
          .filter((k) => k.startsWith("lc-"))
          .forEach((k) => localStorage.removeItem(k));
        Object.entries(data).forEach(([k, v]) => {
          if (k.startsWith("lc-")) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
        });
        location.hash = "#/";
        location.reload();
      } catch (err) {
        msg.textContent = "Não foi possível importar: " + err.message + ".";
        msg.classList.add("error");
      }
    };
    $("#btn-reset-all").onclick = () => {
      if (!confirm("Apagar todo o progresso, códigos salvos, revisões, diário de erros e entrevistas?")) return;
      localStorage.removeItem(STORE_KEY);
      location.hash = "#/";
      location.reload();
    };
  }

  // ---------- API compartilhada com os módulos (workspace, estudo, entrevista) ----------
  window.LCApp = {
    PATTERNS,
    state,
    save,
    view,
    $,
    esc,
    num,
    diff,
    diffClass,
    crumbs,
    fmtDate,
    fmtDateTime,
    fmtDur,
    shuffle,
    allProblems,
    findProblem,
    patternStats,
    studiedPatterns,
    renderSidebar,
    refreshSidebar: () => renderSidebar(sidebarActive),
    setTitle,
    markSolved,
    reviewRows,
    bindReviewActions,
    onCleanup: (fn) => cleanup.push(fn),
    route: () => route(),
  };

  // ---------- Roteamento ----------
  function route() {
    cleanup.forEach((fn) => {
      try {
        fn && fn();
      } catch (e) {
        console.warn(e);
      }
    });
    cleanup = [];
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    window.scrollTo(0, 0);
    document.body.classList.remove("nav-open");
    document.body.dataset.route = parts[0] || "home";

    if (parts[0] === "p") {
      const p = PATTERNS.find((x) => x.id === parts[1]);
      if (!p) return renderHome();
      if (parts[2] === "aula") return renderLesson(p, Number(parts[3] || 0));
      if (parts[2] === "ex" && parts[3]) return renderProblem(p, parts[3]);
      if (parts[2] === "ex") return renderProblemList(p);
      const s = patternStats(p);
      return s.lessonDone ? renderProblemList(p) : renderLesson(p, Math.min(s.lessonSeen, p.lesson.length - 1));
    }
    const P = window.LCPages || {};
    if (parts[0] === "quiz") return renderQuiz();
    if (parts[0] === "config") return renderConfig();
    if (parts[0] === "pratica" && P.practice) return P.practice(parts.slice(1));
    if (parts[0] === "revisao" && P.review) return P.review(parts.slice(1));
    if (parts[0] === "erros" && P.errors) return P.errors(parts.slice(1));
    if (parts[0] === "entrevista" && P.interview) return P.interview(parts.slice(1));
    renderHome();
  }

  const setTheme = (t) => {
    document.documentElement.dataset.theme = t;
    localStorage.setItem("lc-theme", t);
  };
  document.documentElement.dataset.theme =
    new URLSearchParams(location.search).get("theme") || localStorage.getItem("lc-theme") || "dark";
  $("#theme-toggle").onclick = () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  $("#menu-toggle").onclick = (e) => {
    e.stopPropagation();
    document.body.classList.toggle("nav-open");
  };
  // Toque fora do menu deslizante fecha o menu.
  document.addEventListener("click", (e) => {
    if (document.body.classList.contains("nav-open") && !e.target.closest("#sidebar")) document.body.classList.remove("nav-open");
  });

  window.addEventListener("hashchange", route);
  route();
})();
