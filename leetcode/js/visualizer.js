// Renderiza os frames das demos (array, grid, tree, text) e controla o player passo a passo.
(function () {
  const esc = (v) =>
    String(v === null ? "null" : v === undefined ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const fmtVal = (v) => {
    if (v === null) return "null";
    if (v === Infinity) return "∞";
    if (v === -Infinity) return "-∞";
    if (typeof v === "object") return JSON.stringify(v);
    return v;
  };

  const keyRC = (rc) => rc[0] + "," + rc[1];

  function renderArray(f) {
    const arr = f.array || [];
    const pointers = f.pointers || {};
    const byIndex = {};
    for (const [label, idx] of Object.entries(pointers)) {
      if (idx === null || idx === undefined || idx < 0 || idx >= arr.length) continue;
      (byIndex[idx] = byIndex[idx] || []).push(label);
    }
    const hl = new Set(f.highlight || []);
    const done = new Set(f.done || []);
    const win = f.window;
    const cells = arr
      .map((v, i) => {
        const cls = ["cell"];
        if (done.has(i)) cls.push("done");
        if (win && i >= win[0] && i <= win[1]) cls.push("in-window");
        if (hl.has(i)) cls.push("hl");
        const labels = (byIndex[i] || []).map((l) => `<span class="ptr">${esc(l)}</span>`).join("");
        return `<div class="cell-col">
          <div class="ptrs">${labels}</div>
          <div class="${cls.join(" ")}">${esc(fmtVal(v))}</div>
          <div class="idx">${i}</div>
        </div>`;
      })
      .join("");
    return `<div class="viz-array">${cells || '<span class="muted">[ vazio ]</span>'}</div>`;
  }

  function renderGrid(f) {
    const grid = f.grid || [];
    const hl = new Set((f.highlight || []).map(keyRC));
    const done = new Set((f.done || []).map(keyRC));
    const active = f.active ? keyRC(f.active) : null;
    const cols = grid.reduce((m, r) => Math.max(m, r.length), 0);
    let html = '<table class="viz-grid">';
    if (f.colLabels) {
      html += "<tr>" + (f.rowLabels ? "<th></th>" : "") + f.colLabels.map((c) => `<th>${esc(c)}</th>`).join("") + "</tr>";
    }
    grid.forEach((row, r) => {
      html += "<tr>";
      if (f.rowLabels) html += `<th>${esc(f.rowLabels[r])}</th>`;
      for (let c = 0; c < cols; c++) {
        const k = r + "," + c;
        const cls = [];
        if (done.has(k)) cls.push("done");
        if (hl.has(k)) cls.push("hl");
        if (active === k) cls.push("active");
        const v = row[c];
        html += `<td class="${cls.join(" ")}">${v === undefined ? "" : esc(fmtVal(v))}</td>`;
      }
      html += "</tr>";
    });
    return html + "</table>";
  }

  function renderTree(f) {
    const t = f.tree || [];
    if (!t.length || t[0] === null || t[0] === undefined) return '<div class="muted">(árvore vazia)</div>';
    let last = t.length - 1;
    while (last > 0 && (t[last] === null || t[last] === undefined)) last--;
    const depth = Math.floor(Math.log2(last + 1)) + 1;
    const W = Math.max(320, Math.pow(2, depth - 1) * 56);
    const levelH = 64;
    const H = depth * levelH + 10;
    const pos = (i) => {
      const d = Math.floor(Math.log2(i + 1));
      const p = i - (Math.pow(2, d) - 1);
      return { x: ((p + 0.5) / Math.pow(2, d)) * W, y: d * levelH + 30 };
    };
    const exists = (i) => i <= last && t[i] !== null && t[i] !== undefined;
    const hl = new Set(f.highlight || []);
    const done = new Set(f.done || []);
    let edges = "";
    let nodes = "";
    for (let i = 0; i <= last; i++) {
      if (!exists(i)) continue;
      const a = pos(i);
      if (i > 0 && exists(Math.floor((i - 1) / 2))) {
        const b = pos(Math.floor((i - 1) / 2));
        edges += `<line x1="${b.x}" y1="${b.y}" x2="${a.x}" y2="${a.y}" />`;
      }
      const cls = ["node"];
      if (done.has(i)) cls.push("done");
      if (hl.has(i)) cls.push("hl");
      if (f.active === i) cls.push("active");
      const label = String(fmtVal(t[i]));
      nodes += `<g class="${cls.join(" ")}"><circle cx="${a.x}" cy="${a.y}" r="20" /><text x="${a.x}" y="${a.y + 5}" text-anchor="middle" font-size="${label.length > 3 ? 10 : 14}">${esc(label)}</text></g>`;
    }
    return `<div class="viz-tree"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${edges}${nodes}</svg></div>`;
  }

  function renderFrame(f) {
    let body = "";
    if (f.kind === "array") body = renderArray(f);
    else if (f.kind === "grid") body = renderGrid(f);
    else if (f.kind === "tree") body = renderTree(f);

    const aux = (f.aux || [])
      .map(
        (a) => `<div class="aux"><span class="aux-label">${esc(a.label)}</span>
        <div class="chips">${(a.items || []).length ? a.items.map((x) => `<span class="chip">${esc(fmtVal(x))}</span>`).join("") : '<span class="muted">vazio</span>'}</div></div>`
      )
      .join("");

    const vars = f.vars
      ? `<div class="vars">${Object.entries(f.vars)
          .map(([k, v]) => `<span class="var"><b>${esc(k)}</b> = ${esc(fmtVal(v))}</span>`)
          .join("")}</div>`
      : "";

    return `<div class="viz-body">${body}</div>${aux}${vars}<div class="viz-note">${f.note || ""}</div>`;
  }

  // Monta um player dentro de `container` para a demo informada.
  function mountPlayer(container, demo) {
    let frames;
    try {
      frames = demo.frames();
    } catch (e) {
      container.innerHTML = `<div class="error">Erro ao gerar a demo: ${esc(e.message)}</div>`;
      return () => {};
    }
    let i = 0;
    let timer = null;

    container.innerHTML = `
      <div class="player">
        <div class="player-title">Demonstração — ${esc(demo.title)}</div>
        <div class="player-stage"></div>
        <div class="player-controls">
          <button data-a="first" class="ghost" title="Início" aria-label="Início">|‹</button>
          <button data-a="prev" class="ghost" title="Anterior (←)" aria-label="Anterior">‹</button>
          <button data-a="play" title="Reproduzir">Reproduzir</button>
          <button data-a="next" class="ghost" title="Próximo (→)" aria-label="Próximo">›</button>
          <button data-a="last" class="ghost" title="Fim" aria-label="Fim">›|</button>
          <input type="range" min="0" max="${frames.length - 1}" value="0" />
          <span class="counter"></span>
          <select title="Velocidade">
            <option value="2200">Lento</option>
            <option value="1400" selected>Normal</option>
            <option value="700">Rápido</option>
          </select>
        </div>
      </div>`;

    const stage = container.querySelector(".player-stage");
    const range = container.querySelector("input[type=range]");
    const counter = container.querySelector(".counter");
    const playBtn = container.querySelector('[data-a="play"]');
    const speed = container.querySelector("select");

    const show = () => {
      stage.innerHTML = renderFrame(frames[i]);
      range.value = i;
      counter.textContent = `${i + 1} / ${frames.length}`;
    };
    const stop = () => {
      clearInterval(timer);
      timer = null;
      playBtn.textContent = "Reproduzir";
    };
    const go = (n) => {
      i = Math.max(0, Math.min(frames.length - 1, n));
      show();
    };
    const play = () => {
      if (timer) return stop();
      if (i >= frames.length - 1) i = -1;
      playBtn.textContent = "Pausar";
      const tick = () => {
        if (i >= frames.length - 1) return stop();
        go(i + 1);
      };
      tick();
      timer = setInterval(tick, Number(speed.value));
    };

    container.querySelector(".player-controls").addEventListener("click", (e) => {
      const a = e.target.closest("button")?.dataset.a;
      if (!a) return;
      if (a !== "play") stop();
      if (a === "first") go(0);
      if (a === "prev") go(i - 1);
      if (a === "next") go(i + 1);
      if (a === "last") go(frames.length - 1);
      if (a === "play") play();
    });
    range.addEventListener("input", () => {
      stop();
      go(Number(range.value));
    });
    speed.addEventListener("change", () => {
      if (timer) {
        stop();
        play();
      }
    });

    const onKey = (e) => {
      if (!document.body.contains(container)) return document.removeEventListener("keydown", onKey);
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (e.key === "ArrowRight") { stop(); go(i + 1); }
      if (e.key === "ArrowLeft") { stop(); go(i - 1); }
    };
    document.addEventListener("keydown", onKey);

    show();
    return () => {
      stop();
      document.removeEventListener("keydown", onKey);
    };
  }

  window.LCViz = { mountPlayer, renderFrame };
})();
