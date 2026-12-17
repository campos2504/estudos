// Área de trabalho do exercício (enunciado + editor + resultados), compartilhada pelos modos:
//   normal    página do exercício na trilha
//   blind     prática mista: padrão oculto, dicas só da sessão
//   review    revisão espaçada: padrão oculto, código zerado
//   interview entrevista simulada: padrão oculto, sem dicas nem solução
(function () {
  const A = () => window.LCApp;
  const PY_LOADING = "Carregando Python (~10 MB, apenas na primeira vez)…";

  const ERROR_CATS = [
    { id: "off-by-one", label: "Off-by-one" },
    { id: "borda", label: "Caso de borda" },
    { id: "enunciado", label: "Entendi errado o enunciado" },
    { id: "lento", label: "Complexidade / lento" },
    { id: "sintaxe", label: "Erro de sintaxe / linguagem" },
    { id: "padrao", label: "Lógica do padrão" },
    { id: "outro", label: "Outro" },
  ];

  const QUICK_KEYS = [["Tab", "\t"], ["(", "("], [")", ")"], ["[", "["], ["]", "]"], ["{", "{"], ["}", "}"], [":", ":"], [";", ";"], ["=", "="], ["<", "<"], [">", ">"], ['"', '"'], ["'", "'"]];

  const runner = () => window.LCRunner || {};
  function perfInfo(prob) {
    try {
      if (runner().perfInfo) return runner().perfInfo(prob);
    } catch {}
    const d = window.LC_PERF && window.LC_PERF[prob.id];
    return d ? { expected: d.expected, limitMs: d.limitMs || 1000, pyLimitMs: d.pyLimitMs || 4000, count: null } : null;
  }
  const pyData = (prob) => (window.LC_PY && window.LC_PY[prob.id]) || null;
  const pyExecutable = () => !!runner().pythonStatus && (!runner().pythonAvailable || runner().pythonAvailable());

  function parseComplexity(s) {
    const m = /Tempo\s+(.+?)\s*·\s*Espaço\s+(.+)$/.exec(s || "");
    return m ? { time: m[1].trim(), space: m[2].trim() } : { time: (s || "").trim(), space: "" };
  }
  function refComplexity(prob) {
    const c = parseComplexity(prob.complexity);
    const pi = perfInfo(prob);
    return { time: (pi && pi.expected) || c.time, space: c.space };
  }
  const normO = (s) => {
    let x = String(s || "")
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[·*×]/g, "")
      .replace(/\^2/g, "²")
      .replace(/\^3/g, "³")
      .replace(/log\(([a-z])\)/g, "log$1");
    if (x && !x.startsWith("o(")) x = `o(${x})`;
    return x;
  };
  // true / false, ou null quando não há referência para comparar.
  function sameComplexity(declared, ref) {
    if (!ref || !declared) return null;
    const cands = String(ref).match(/O\((?:[^()]|\([^()]*\))*\)/g) || [ref];
    const d = normO(declared);
    return cands.some((c) => normO(c) === d);
  }

  const memCode = {};

  function mount(container, opts) {
    const app = A();
    const { state, save, esc, diff } = app;
    const { p, prob, mode } = opts;
    const normal = mode === "normal";
    const interview = mode === "interview";
    const hidePattern = !normal || !!state.settings.hidePattern;
    const allowHelp = !interview;
    const py = pyData(prob);
    const target = refComplexity(prob);
    const pi = perfInfo(prob);

    // Código: no modo normal, salvo por linguagem; nos outros, o chamador decide (ou memória da sessão).
    const store =
      opts.codeStore ||
      (normal
        ? {
            get: (l) => (l === "py" ? state.codePy[prob.id] : state.code[prob.id]),
            set: (l, v) => {
              if (l === "py") state.codePy[prob.id] = v;
              else state.code[prob.id] = v;
              save();
            },
            clear: (l) => {
              if (l === "py") delete state.codePy[prob.id];
              else delete state.code[prob.id];
              save();
            },
          }
        : {
            get: (l) => memCode[`${mode}:${prob.id}:${l}`],
            set: (l, v) => (memCode[`${mode}:${prob.id}:${l}`] = v),
            clear: (l) => delete memCode[`${mode}:${prob.id}:${l}`],
          });
    if (opts.fresh) {
      store.clear("js");
      store.clear("py");
    }

    const starterOf = (l) => (l === "py" && py ? py.starter : prob.starter);
    const solutionOf = (l) => (l === "py" && py ? py.solution : prob.solution);
    let lang = (opts.lang || state.settings.lang) === "py" && py ? "py" : "js";

    // Explicar antes de codar: interview passa o seu próprio gate; no modo normal vem das configurações.
    const gate =
      opts.gate ||
      (normal && state.settings.explainFirst
        ? {
            get: () => state.explain[prob.id] || null,
            set: (plan) => {
              state.explain[prob.id] = plan;
              save();
            },
          }
        : null);

    let hintsN = normal ? state.hints[prob.id] || 0 : 0;
    let usedHelp = false;
    let solutionOpen = false;
    let solvedHere = false;
    let runs = 0;
    let failedRuns = 0;
    let running = false;
    let editor = null;

    const examples = (prob.examples || [])
      .map(
        (ex, k) => `<div class="example"><div class="example-label">Exemplo ${k + 1}</div>
        <pre><span class="k">Entrada:</span> ${esc(ex.input)}\n<span class="k">Saída:</span>   ${esc(ex.output)}${ex.explanation ? `\n<span class="k">Por quê:</span>  ${esc(ex.explanation)}` : ""}</pre></div>`
      )
      .join("");

    const targetHtml =
      !interview && target.time
        ? `<span class="target" title="${pi ? "Há testes de desempenho com entradas grandes" : "Complexidade da solução de referência"}">Meta: ${esc(target.time)} tempo${pi ? '<span class="sep">·</span>testes de desempenho' : ""}</span>`
        : "";

    const reminder = normal
      ? hidePattern
        ? `<div class="pattern-reminder">Padrão oculto. <button class="link" data-toggle-pattern>Mostrar padrão</button></div>`
        : `<div class="pattern-reminder">Padrão: ${esc(p.title)}. <a href="#/p/${p.id}/aula/0">Rever a aula</a><span class="sep">·</span><button class="link" data-toggle-pattern>Ocultar padrão</button></div>`
      : "";

    container.innerHTML = `
      <div class="workspace" data-mtab="desc">
        <nav class="mtabs" aria-label="Seções do exercício">
          <button data-m="desc" class="active">Problema</button>
          <button data-m="code">Código</button>
          <button data-m="res">Resultado<span class="mt-dot"></span></button>
        </nav>
        <section class="ws-left">
          <div class="prob-head">
            <div class="eyebrow">${opts.eyebrow || ""}</div>
            <h1>${esc(prob.title)}</h1>
            <div class="prob-meta">
              ${diff(prob.difficulty)}
              ${targetHtml}
              ${prob.leetcode && !hidePattern ? `<a target="_blank" rel="noopener" href="https://leetcode.com/problemset/?search=${prob.leetcode}">LeetCode ${prob.leetcode} ↗</a>` : ""}
              ${normal && state.solved[prob.id] ? '<span class="solved-tag">resolvido</span>' : ""}
            </div>
          </div>
          <div class="ws-outcome"></div>
          ${
            allowHelp
              ? `<nav class="subtabs"><button data-tab="desc" class="active">Enunciado</button><button data-tab="hints">Dicas <span class="tag hint-count"></span></button><button data-tab="sol">Solução</button></nav>`
              : '<div class="subtabs-gap"></div>'
          }
          <div class="tab-pane" data-pane="desc">
            <div class="desc">${prob.description}</div>
            ${examples}
            ${reminder}
          </div>
          ${allowHelp ? `<div class="tab-pane hidden" data-pane="hints"><div class="hints"></div></div><div class="tab-pane hidden" data-pane="sol"><div class="solution"></div></div>` : ""}
          ${opts.footHtml || ""}
        </section>
        <section class="ws-right">
          <div class="ws-code"></div>
          <div class="results" id="results" aria-live="polite"><div class="muted">Execute os testes com <span class="only-hover">Cmd/Ctrl + Enter</span><span class="only-touch">o botão Executar</span>. A saída de <code>${lang === "py" ? "print" : "console.log"}</code> aparece em cada teste.</div></div>
        </section>
      </div>`;

    const $ = (sel) => container.querySelector(sel);
    const ws = $(".workspace");
    const results = $("#results");
    const outcomeBox = $(".ws-outcome");

    // ---- Abas (celular) ----
    const setTab = (m) => {
      ws.dataset.mtab = m;
      container.querySelectorAll(".mtabs button").forEach((b) => b.classList.toggle("active", b.dataset.m === m));
    };
    $(".mtabs").addEventListener("click", (e) => {
      const m = e.target.closest("button")?.dataset.m;
      if (m) setTab(m);
    });
    const isMobile = () => window.matchMedia("(max-width: 760px)").matches;

    // ---- Subabas ----
    const showSub = (tab) => {
      container.querySelectorAll(".subtabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
      container.querySelectorAll(".tab-pane").forEach((pane) => pane.classList.toggle("hidden", pane.dataset.pane !== tab));
    };
    $(".subtabs")?.addEventListener("click", (e) => {
      const tab = e.target.closest("button")?.dataset.tab;
      if (tab) showSub(tab);
    });

    const tp = $("[data-toggle-pattern]");
    if (tp)
      tp.onclick = () => {
        state.settings.hidePattern = !state.settings.hidePattern;
        save();
        app.route();
      };

    // ---- Dicas ----
    const renderHints = () => {
      if (!allowHelp) return;
      const box = $(".hints");
      box.innerHTML =
        prob.hints
          .slice(0, hintsN)
          .map((h, k) => `<div class="hint"><div class="hint-label">Dica ${k + 1}</div><p>${h}</p></div>`)
          .join("") +
        (hintsN < prob.hints.length
          ? `<button class="ghost" data-hint>Revelar dica ${hintsN + 1} de ${prob.hints.length}</button>${
              mode === "review" && hintsN === 0 ? '<p class="muted small" style="margin-top:10px">Usar dica nesta revisão faz o exercício voltar para o intervalo de 1 dia.</p>' : ""
            }`
          : `<p class="muted">Todas as dicas foram reveladas. Se ainda estiver travado, consulte a solução e depois reescreva-a sem olhar.</p>`);
      $(".hint-count").textContent = `${hintsN}/${prob.hints.length}`;
      const btn = box.querySelector("[data-hint]");
      if (btn)
        btn.onclick = () => {
          hintsN++;
          usedHelp = true;
          if (normal) {
            state.hints[prob.id] = hintsN;
            save();
          }
          opts.onHelp && opts.onHelp("hint");
          renderHints();
        };
    };
    renderHints();

    // ---- Solução ----
    const planHtml = (plan) =>
      plan
        ? `<div class="compare-col"><div class="eyebrow">Sua abordagem</div><p class="plan-text">${esc(plan.approach)}</p>
           <p class="complexity">Tempo ${esc(plan.time)} · Espaço ${esc(plan.space)}</p></div>`
        : "";
    const renderSolution = () => {
      if (!allowHelp) return;
      const box = $(".solution");
      if (!solutionOpen) {
        if (normal) {
          box.innerHTML = `<p class="muted">Tente resolver antes. Ver a solução cedo demais atrapalha a fixação do padrão.</p>
            <button class="ghost" data-show-sol>Mostrar solução</button>`;
          box.querySelector("[data-show-sol]").onclick = () => {
            if (state.solved[prob.id] || confirm("Mostrar a solução? Considere usar as dicas primeiro.")) openSolution();
          };
        } else {
          box.innerHTML = `<p class="muted">${
            mode === "review" ? "Ver a solução encerra esta revisão como não lembrada: o exercício volta para o intervalo de 1 dia." : "Ver a solução encerra a tentativa. Antes, você vai indicar qual padrão acha que se aplica."
          }</p><button class="ghost" data-give-up>Desistir e ver a solução</button>`;
          box.querySelector("[data-give-up]").onclick = () => {
            if (!confirm("Desistir deste exercício e ver a solução?")) return;
            usedHelp = true;
            opts.onHelp && opts.onHelp("solution");
            if (opts.onGiveUp) opts.onGiveUp();
            else openSolution();
          };
        }
        return;
      }
      const plan = gate ? gate.get() : normal ? state.explain[prob.id] : null;
      const ref = `<div class="explanation">${prob.explanation}</div>
          ${prob.complexity ? `<p class="complexity">${esc(prob.complexity)}</p>` : ""}`;
      box.innerHTML = `
        ${plan ? `<div class="compare">${planHtml(plan)}<div class="compare-col"><div class="eyebrow">Referência</div>${ref}</div></div>` : ref}
        <div class="sol-lang"><span class="lang">${lang === "py" ? "solution.py" : "solution.js"}</span></div>
        <pre class="code-block">${LCEditor.highlight(solutionOf(lang), lang)}</pre>
        <button class="ghost" data-load-sol>Carregar no editor</button>`;
      box.querySelector("[data-load-sol]").onclick = () => {
        if (!editor) return;
        if (!confirm("Substituir o código do editor pela solução?")) return;
        editor.value = solutionOf(lang);
        store.set(lang, editor.value);
      };
    };
    function openSolution() {
      solutionOpen = true;
      renderSolution();
      showSub("sol");
      if (isMobile()) setTab("desc");
    }
    renderSolution();

    // ---- Editor / gate ----
    const codeBox = $(".ws-code");

    function renderGate() {
      ws.classList.add("gated");
      const prev = gate.get() || {};
      codeBox.innerHTML = `
        <form class="plan" autocomplete="off">
          <div class="eyebrow">Antes de codar</div>
          <h3>Explique sua abordagem</h3>
          <p class="muted small">Descreva a ideia em poucas frases, como faria em voz alta numa entrevista, e estime a complexidade. O editor é liberado em seguida.</p>
          <label class="field"><span>Abordagem</span><textarea name="approach" rows="5" placeholder="Qual estrutura de dados usar, como percorrer a entrada, por que funciona e quais casos de borda tratar.">${esc(prev.approach || "")}</textarea></label>
          <div class="field-row">
            <label class="field"><span>Tempo</span><input name="time" placeholder="O(n)" value="${esc(prev.time || "")}" autocapitalize="off" /></label>
            <label class="field"><span>Espaço</span><input name="space" placeholder="O(1)" value="${esc(prev.space || "")}" autocapitalize="off" /></label>
          </div>
          <div class="row"><button type="submit">Liberar editor</button><span class="muted small" data-plan-msg></span></div>
        </form>`;
      const form = codeBox.querySelector("form");
      form.onsubmit = (e) => {
        e.preventDefault();
        const approach = form.approach.value.trim();
        const time = form.time.value.trim();
        const space = form.space.value.trim();
        const msg = form.querySelector("[data-plan-msg]");
        if (approach.length < 15) return (msg.textContent = "Escreva a abordagem com um pouco mais de detalhe.");
        if (!time || !space) return (msg.textContent = "Preencha a complexidade de tempo e de espaço.");
        gate.set({ approach, time, space, at: Date.now() });
        renderEditor();
        renderSolution();
      };
    }

    function langNote() {
      const note = codeBox.querySelector(".lang-note");
      if (!note) return;
      let t = "";
      if (!py && state.settings.lang === "py") t = "Este exercício ainda não tem versão em Python; usando JavaScript.";
      else if (lang === "py" && runner().pythonAvailable && !runner().pythonAvailable())
        t = "Python precisa do app servido por http(s). Abrindo o arquivo direto do disco, só JavaScript executa.";
      else if (lang === "py" && !runner().pythonStatus) t = "A execução em Python não está disponível nesta versão.";
      else if (lang === "py" && runner().pythonStatus() !== "ready") t = "O Python roda no navegador: o interpretador (~10 MB) é baixado na primeira execução.";
      note.textContent = t;
      note.classList.toggle("hidden", !t);
    }

    function renderEditor() {
      ws.classList.remove("gated");
      const plan = gate ? gate.get() : null;
      codeBox.innerHTML = `
        ${
          plan
            ? `<details class="plan-note"><summary><span class="eyebrow">Sua abordagem</span><span class="complexity">Tempo ${esc(plan.time)} · Espaço ${esc(plan.space)}</span></summary><p>${esc(plan.approach)}</p>${
                interview ? "" : '<button class="link small" data-edit-plan>Editar</button>'
              }</details>`
            : ""
        }
        <div class="editor-toolbar">
          <div class="seg" role="group" aria-label="Linguagem">
            <button data-lang="js" class="${lang === "js" ? "active" : ""}">JavaScript</button>
            <button data-lang="py" class="${lang === "py" ? "active" : ""}" ${py ? "" : 'disabled title="Este exercício ainda não tem versão em Python"'}>Python</button>
          </div>
          <span class="spacer"></span>
          <button class="ghost small" id="btn-reset" title="Voltar ao código inicial">Resetar</button>
          <button class="small" id="btn-run" title="Cmd/Ctrl + Enter">Executar<span class="hide-sm">testes</span></button>
        </div>
        <p class="lang-note small hidden"></p>
        <div id="editor-mount"></div>
        <div class="quickkeys" aria-label="Teclas rápidas">
          <div class="qk-keys">${QUICK_KEYS.map(([l, v]) => `<button type="button" tabindex="-1" data-k="${esc(v)}">${esc(l)}</button>`).join("")}</div>
          <button type="button" tabindex="-1" class="qk-run" data-run>Executar</button>
        </div>`;

      editor = LCEditor.create(codeBox.querySelector("#editor-mount"), store.get(lang) ?? starterOf(lang), {
        lang,
        complete: !interview,
        lint: !interview,
        onChange: (v) => store.set(lang, v),
        onRun: () => run(),
      });
      langNote();

      const ep = codeBox.querySelector("[data-edit-plan]");
      if (ep) ep.onclick = () => renderGate();

      codeBox.querySelector(".seg").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-lang]");
        if (!b || b.disabled || b.dataset.lang === lang) return;
        lang = b.dataset.lang;
        state.settings.lang = lang;
        save();
        codeBox.querySelectorAll(".seg button").forEach((x) => x.classList.toggle("active", x.dataset.lang === lang));
        editor.setLang(lang);
        editor.value = store.get(lang) ?? starterOf(lang);
        langNote();
        if (solutionOpen) renderSolution();
      });

      codeBox.querySelector("#btn-reset").onclick = () => {
        if (!confirm("Descartar seu código e voltar ao inicial?")) return;
        editor.value = starterOf(lang);
        store.clear(lang);
      };
      codeBox.querySelector("#btn-run").onclick = () => run();
      setupQuickKeys();
    }

    // Barra de teclas rápidas: no celular, flutua logo acima do teclado enquanto o editor tem foco.
    function setupQuickKeys() {
      const bar = codeBox.querySelector(".quickkeys");
      const ta = editor.textarea;
      const vv = window.visualViewport;
      const act = (b) => {
        if (b.dataset.run !== undefined) {
          ta.blur();
          return run();
        }
        ta.focus();
        editor.insert(b.dataset.k);
      };
      bar.addEventListener("touchstart", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        e.preventDefault();
        act(b);
      }, { passive: false });
      bar.addEventListener("mousedown", (e) => e.preventDefault());
      bar.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (b) act(b);
      });
      const place = () => {
        if (!vv) return;
        const off = window.innerHeight - vv.height - vv.offsetTop;
        bar.style.bottom = Math.max(0, off) + "px";
      };
      ta.addEventListener("focus", () => {
        if (!isMobile()) return;
        bar.classList.add("floating");
        document.body.classList.add("kb-open");
        place();
      });
      ta.addEventListener("blur", () => {
        bar.classList.remove("floating");
        document.body.classList.remove("kb-open");
        bar.style.bottom = "";
      });
      if (vv) {
        vv.addEventListener("resize", place);
        vv.addEventListener("scroll", place);
        app.onCleanup(() => {
          vv.removeEventListener("resize", place);
          vv.removeEventListener("scroll", place);
          document.body.classList.remove("kb-open");
        });
      }
    }

    if (gate && !gate.get()) renderGate();
    else renderEditor();

    // ---- Execução ----
    const setDot = (cls) => {
      const d = container.querySelector(".mt-dot");
      d.className = "mt-dot " + (cls || "");
    };

    function perfHtml(pr) {
      if (!pr) return "";
      if (pr.skipped) return "";
      if (pr.compileError) return `<div class="perf"><div class="eyebrow">Desempenho</div><pre class="error">${esc(pr.compileError)}</pre></div>`;
      return `<div class="perf">
        <div class="eyebrow">Desempenho<span class="sep">·</span>esperado ${esc(pi ? pi.expected : target.time)}</div>
        <div class="perf-table" role="table">
          <div class="perf-row perf-head" role="row"><span>Entrada</span><span>Seu tempo</span><span>Referência</span><span>Limite</span></div>
          ${pr.perf
            .map(
              (r) => `<div class="perf-row ${r.pass ? "pass" : "fail"}" role="row">
              <span class="perf-label"><span class="mark">${r.pass ? "✓" : "✕"}</span>${esc(r.label)}</span>
              <span class="perf-ms" data-l="Seu tempo">${r.timedOut ? "&gt; " : ""}${r.ms} ms</span>
              <span data-l="Referência">${r.refMs} ms</span>
              <span data-l="Limite">${r.limitMs} ms</span>
              ${r.error && !r.slow ? `<span class="perf-err error">${esc(r.error)}</span>` : r.timedOut ? `<span class="perf-err muted">${esc(r.error)}</span>` : ""}
            </div>`
            )
            .join("")}
        </div>
      </div>`;
    }

    function diaryHtml(defCat) {
      return `<div class="diary-pick" data-def="${defCat || ""}">
        <div class="eyebrow">Por que falhou?<span class="sep">·</span>diário de erros</div>
        <div class="chipset">${ERROR_CATS.map((c) => `<button type="button" class="chip-btn ${c.id === defCat ? "on" : ""}" data-cat="${c.id}">${c.label}</button>`).join("")}</div>
        <div class="diary-row"><input class="input" placeholder="Nota opcional" maxlength="300" /><button class="small" data-save-err ${defCat ? "" : "disabled"}>Registrar</button></div>
      </div>`;
    }
    function bindDiary(L) {
      const box = results.querySelector(".diary-pick");
      if (!box) return;
      let cat = box.dataset.def || null;
      const saveBtn = box.querySelector("[data-save-err]");
      box.querySelector(".chipset").addEventListener("click", (e) => {
        const b = e.target.closest("[data-cat]");
        if (!b) return;
        cat = b.dataset.cat;
        box.querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("on", x === b));
        saveBtn.disabled = false;
      });
      saveBtn.onclick = () => {
        if (!cat) return;
        state.errors.push({ at: Date.now(), probId: prob.id, patternId: p.id, lang: L, cat, note: box.querySelector("input").value.trim(), mode });
        save();
        box.innerHTML = `<p class="muted small">Registrado no diário de erros. <a href="#/erros">Ver diário</a></p>`;
      };
    }

    async function run() {
      if (running || !editor) return;
      running = true;
      runs++;
      const code = editor.value;
      const L = lang;
      const runBtn = codeBox.querySelector("#btn-run");
      const qkRun = codeBox.querySelector(".qk-run");
      [runBtn, qkRun].forEach((b) => b && (b.disabled = true));
      if (runBtn) runBtn.textContent = "Executando…";
      results.dataset.state = "running";
      delete results.dataset.solved;
      results.innerHTML = '<div class="muted run-status">Executando testes…</div>';
      setDot("");
      if (isMobile()) setTab("res");
      const status = () => results.querySelector(".run-status");
      const onStatus = (msg) => {
        const s = status();
        if (s) s.textContent = msg;
      };
      if (L === "py" && runner().pythonStatus && pyExecutable() && runner().pythonStatus() !== "ready") onStatus(PY_LOADING);
      opts.onRunStart && opts.onRunStart();

      let res;
      try {
        if (L === "py" && !runner().pythonStatus) res = { compileError: "A execução em Python não está disponível nesta versão." };
        else res = await runner().run(code, prob, { lang: L, onStatus });
      } catch (e) {
        res = { compileError: String((e && e.message) || e) };
      }
      const envError = L === "py" && !pyExecutable();
      const runErr = res.compileError || (res.results || []).map((r) => r.error).find((m) => m && /\(linha \d+\)/.test(m));
      if (runErr && editor && editor.setRunError && editor.value === code) editor.setRunError(runErr);

      let testsPass = false;
      let perfPass = false;
      let perf = null;
      let html = "";
      if (res.compileError) {
        html = `<div class="result-summary fail"><span>Erro ao executar</span></div><pre class="error">${esc(res.compileError)}</pre>`;
      } else {
        const passed = res.results.filter((r) => r.pass).length;
        const total = res.results.length;
        testsPass = passed === total;
        if (testsPass && pi && runner().runPerf) {
          results.innerHTML = `<div class="result-summary pass"><span>Testes passaram <span class="count">${passed}/${total}</span></span></div><div class="muted run-status">Executando testes de desempenho…</div>`;
          try {
            perf = await runner().runPerf(code, prob, { lang: L, onStatus });
          } catch (e) {
            perf = { compileError: String((e && e.message) || e) };
          }
          perfPass = !!(perf && (perf.skipped || (perf.perf && perf.perf.every((x) => x.pass))));
        } else perfPass = testsPass;

        const slow = perf && perf.perf && perf.perf.some((x) => x.slow);
        const firstFail = res.results.findIndex((x) => !x.pass);
        const solved = testsPass && perfPass;
        const showNext = solved && opts.next;
        let title;
        if (solved) title = `Resolvido <span class="count">${passed}/${total}</span>`;
        else if (!testsPass) title = `Alguns testes falharam <span class="count">${passed}/${total}</span>`;
        else if (slow) title = "Correto, mas lento demais para entradas grandes";
        else title = "Correto nos testes, mas falhou nas entradas grandes";
        html = `
          <div class="result-summary ${solved ? "pass" : "fail"}">
            <span>${title}</span>
            ${showNext ? `<a class="btn small" href="${opts.next.href}">${esc(opts.next.label)} →</a>` : ""}
          </div>
          ${testsPass && !perfPass && slow ? `<p class="perf-msg">Complexidade esperada: <span class="complexity">${esc(pi.expected)}</span>. A solução atual passa nos exemplos, mas não escala.</p>` : ""}
          ${solved && prob.complexity && !interview ? `<p class="muted small">Complexidade de referência: <span class="complexity">${esc(prob.complexity)}</span>. Compare com a sua na aba Solução.</p>` : ""}
          ${perfHtml(perf)}
          ${testsPass && pi && !runner().runPerf ? '<p class="muted small">Testes de desempenho indisponíveis nesta versão.</p>' : ""}
          ${testsPass && perf ? '<div class="eyebrow tests-label">Testes</div>' : ""}
          ${res.results
            .map(
              (r, k) => `<details class="test ${r.pass ? "pass" : "fail"}" ${k === firstFail ? "open" : ""}>
              <summary><span class="mark">${r.pass ? "✓" : "✕"}</span>Teste ${k + 1}<span class="ms">${r.ms} ms</span></summary>
              <div class="test-body">
                <span class="tl">Entrada</span><pre>${esc(r.input)}</pre>
                <span class="tl">Esperado</span><pre>${esc(r.expected)}</pre>
                ${r.error ? `<span class="tl">Erro</span><pre class="error">${esc(r.error)}</pre>` : `<span class="tl">Obtido</span><pre>${esc(r.actual)}</pre>`}
                ${r.logs && r.logs.length ? `<span class="tl">${L === "py" ? "print" : "console.log"}</span><pre class="logs">${esc(r.logs.join("\n"))}</pre>` : ""}
              </div>
            </details>`
            )
            .join("")}`;
      }
      const solved = testsPass && perfPass;
      const slowFail = testsPass && !perfPass && perf && perf.perf && perf.perf.some((x) => x.slow);
      if (!solved && !envError) {
        if (!res.compileError) failedRuns++;
        html += diaryHtml(res.compileError ? "sintaxe" : slowFail ? "lento" : "");
      }
      results.innerHTML = html;
      bindDiary(L);
      langNote();
      results.dataset.state = "done";
      results.dataset.solved = solved ? "1" : "0";
      setDot(solved ? "pass" : "fail");
      [runBtn, qkRun].forEach((b) => b && (b.disabled = false));
      if (runBtn) runBtn.innerHTML = 'Executar<span class="hide-sm">testes</span>';
      running = false;

      const info = { solved, testsPass, perfPass, compileError: res.compileError || null, envError, lang: L, firstSolve: solved && !solvedHere };
      if (solved) {
        app.markSolved(prob.id);
        const tag = container.querySelector(".prob-meta");
        if (normal && tag && !tag.querySelector(".solved-tag")) tag.insertAdjacentHTML("beforeend", '<span class="solved-tag">resolvido</span>');
      }
      opts.onRun && opts.onRun(info);
      if (solved && !solvedHere) {
        solvedHere = true;
        opts.onSolved && opts.onSolved(info);
      }
    }

    return {
      get usedHelp() {
        return usedHelp;
      },
      get runs() {
        return runs;
      },
      get failedRuns() {
        return failedRuns;
      },
      get lang() {
        return lang;
      },
      get editor() {
        return editor;
      },
      openSolution,
      setTab,
      // Mostra um bloco de resultado (ex.: pergunta de reconhecimento) no topo do enunciado.
      outcome(html) {
        outcomeBox.innerHTML = html;
        if (isMobile()) setTab("desc");
        outcomeBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
        return outcomeBox;
      },
    };
  }

  window.LCWorkspace = { mount, ERROR_CATS, perfInfo, refComplexity, parseComplexity, sameComplexity };
})();
