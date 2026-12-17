// Editor leve: textarea + camada de syntax highlight, numeração de linhas, Tab e auto-indentação.
// Suporta JavaScript (padrão) e Python (opção `lang: "py"`).
(function () {
  const KW_JS = new Set(
    "break case catch class const continue default delete do else export extends finally for function if in instanceof let new of return static super switch this throw try typeof var void while yield async await null undefined true false".split(" ")
  );
  const KW_PY = new Set(
    "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self".split(" ")
  );

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // Autocomplete: palavras-chave, APIs mais usadas em exercícios e identificadores do próprio código.
  const words = (s) => s.split(" ");
  const API = {
    js: {
      globals: words("Math Map Set Array Object Number String JSON console Infinity NaN parseInt parseFloat isNaN BigInt WeakMap Symbol Boolean ListNode TreeNode"),
      members: {
        Math: words("max min floor ceil abs round sqrt pow trunc sign log log2 log10 hypot random PI"),
        Number: words("MAX_SAFE_INTEGER MIN_SAFE_INTEGER POSITIVE_INFINITY NEGATIVE_INFINITY isInteger isFinite parseInt parseFloat"),
        Array: words("from isArray of"),
        Object: words("keys values entries fromEntries assign freeze"),
        String: words("fromCharCode fromCodePoint"),
        JSON: words("stringify parse"),
        console: words("log error table"),
      },
      generic: words(
        "val next left right length push pop shift unshift slice splice concat indexOf lastIndexOf includes join reverse sort map filter reduce forEach find findIndex findLast some every fill flat at keys values entries size get set has add delete clear charAt charCodeAt codePointAt split substring toLowerCase toUpperCase trim startsWith endsWith repeat padStart padEnd localeCompare toString toFixed"
      ),
    },
    py: {
      globals: words(
        "len range enumerate zip sorted reversed sum min max abs print list dict set tuple str int float bool map filter any all isinstance ord chr divmod pow heapq collections bisect math functools itertools deque defaultdict Counter List Optional inf ListNode TreeNode"
      ),
      members: {
        heapq: words("heappush heappop heapify heappushpop heapreplace nlargest nsmallest"),
        collections: words("deque defaultdict Counter OrderedDict"),
        math: words("inf sqrt isqrt floor ceil gcd lcm log log2 comb perm"),
        bisect: words("bisect_left bisect_right insort"),
        itertools: words("accumulate permutations combinations product chain"),
        functools: words("lru_cache cache reduce cmp_to_key"),
      },
      generic: words(
        "val next left right append pop extend insert remove index count sort reverse copy clear keys values items get setdefault update add discard union intersection difference split join strip lower upper isalnum isalpha isdigit startswith endswith find replace appendleft popleft most_common"
      ),
    },
  };
  const IDENT = /[A-Za-z_$][\w$]*/g;

  const TOKEN_JS = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
  const TOKEN_PY = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[rbfu]?"(?:\\.|[^"\\\n])*"|[rbfu]?'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w]*)/g;

  function highlight(code, lang) {
    const py = lang === "py";
    const KW = py ? KW_PY : KW_JS;
    const TOKEN = py ? TOKEN_PY : TOKEN_JS;
    TOKEN.lastIndex = 0;
    let out = "";
    let last = 0;
    code.replace(TOKEN, (m, comment, str, num, word, offset) => {
      out += esc(code.slice(last, offset));
      if (comment) out += `<span class="t-com">${esc(m)}</span>`;
      else if (str) out += `<span class="t-str">${esc(m)}</span>`;
      else if (num) out += `<span class="t-num">${m}</span>`;
      else if (KW.has(word)) out += `<span class="t-kw">${m}</span>`;
      else if (code[offset + m.length] === "(") out += `<span class="t-fn">${m}</span>`;
      else out += m;
      last = offset + m.length;
      return m;
    });
    return out + esc(code.slice(last)) + "\n";
  }

  function autocomplete(ta, area, getLang, insert) {
    const box = document.createElement("ul");
    box.className = "ac hidden";
    box.setAttribute("role", "listbox");
    area.appendChild(box);
    const coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
    let items = [];
    let sel = 0;
    let start = 0;
    let open = false;
    let accepting = false;

    const close = () => {
      if (!open) return;
      open = false;
      box.classList.add("hidden");
    };

    // Texto da linha antes do cursor está dentro de comentário ou string?
    const inCommentOrString = (before, py) => {
      const noStr = before.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "");
      if (/["'`]/.test(noStr)) return true;
      return py ? noStr.includes("#") : noStr.includes("//");
    };

    function suggest(manual) {
      const lang = getLang();
      const api = API[lang];
      const { selectionStart: pos, selectionEnd, value } = ta;
      if (pos !== selectionEnd) return close();
      const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
      const before = value.slice(lineStart, pos);
      if (inCommentOrString(before, lang === "py")) return close();
      const prefix = (before.match(/[A-Za-z_$][\w$]*$/) || [""])[0];
      if (/^\d/.test(prefix)) return close();
      const dot = before[before.length - prefix.length - 1] === ".";
      if (!dot && !prefix && !manual) return close();

      let pool;
      if (dot) {
        const obj = (before.slice(0, before.length - prefix.length - 1).match(/[A-Za-z_$][\w$]*$/) || [""])[0];
        const known = api.members[obj];
        const fromDoc = [...value.matchAll(/\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1]);
        pool = known ? known.map((w) => [w, "api"]) : [...api.generic.map((w) => [w, "api"]), ...fromDoc.map((w) => [w, "var"])];
      } else {
        const kw = lang === "py" ? KW_PY : KW_JS;
        const counts = {};
        for (const w of value.match(IDENT) || []) counts[w] = (counts[w] || 0) + 1;
        if (prefix) counts[prefix]--;
        const docWords = Object.keys(counts).filter((w) => counts[w] > 0 && !kw.has(w) && !/^\d/.test(w));
        pool = [...docWords.map((w) => [w, "var"]), ...api.globals.map((w) => [w, "api"]), ...[...kw].map((w) => [w, "kw"])];
      }

      const lower = prefix.toLowerCase();
      const seen = new Set();
      items = pool
        .filter(([w]) => {
          if (seen.has(w) || w === prefix || !w.toLowerCase().startsWith(lower)) return false;
          seen.add(w);
          return true;
        })
        .sort((a, b) => (b[0].startsWith(prefix) - a[0].startsWith(prefix)) || (a[1] === "var" ? -1 : 0) - (b[1] === "var" ? -1 : 0) || a[0].length - b[0].length || a[0].localeCompare(b[0]))
        .slice(0, 8);
      if (!items.length) return close();
      start = pos - prefix.length;
      sel = 0;
      render(before.length - prefix.length, value.slice(0, lineStart).split("\n").length - 1);
    }

    const charWidth = () => {
      const probe = document.createElement("span");
      probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;font:inherit;font-family:var(--mono)";
      probe.textContent = "x".repeat(40);
      area.appendChild(probe);
      const w = probe.getBoundingClientRect().width / 40;
      probe.remove();
      return w;
    };

    function render(col, line) {
      box.innerHTML = items
        .map(([w, kind], i) => `<li role="option" data-i="${i}" class="${i === sel ? "active" : ""}"><span>${esc(w)}</span><small>${kind === "kw" ? "palavra-chave" : kind === "api" ? "built-in" : "seu código"}</small></li>`)
        .join("");
      box.classList.remove("hidden");
      open = true;
      const cs = getComputedStyle(ta);
      const lh = parseFloat(cs.lineHeight) || 21;
      const caretX = parseFloat(cs.paddingLeft) + col * charWidth() - ta.scrollLeft;
      const caretY = parseFloat(cs.paddingTop) + line * lh - ta.scrollTop;
      const below = caretY + lh + 2;
      const h = box.offsetHeight;
      box.style.top = (below + h > area.clientHeight && caretY - h - 2 > 0 ? caretY - h - 2 : below) + "px";
      box.style.left = Math.max(4, Math.min(caretX, area.clientWidth - box.offsetWidth - 4)) + "px";
    }

    function accept(i = sel) {
      const [w] = items[i];
      close();
      ta.setSelectionRange(start, ta.selectionStart);
      accepting = true;
      insert(w);
      accepting = false;
    }

    box.addEventListener("mousedown", (e) => e.preventDefault());
    box.addEventListener("click", (e) => {
      const li = e.target.closest("li");
      if (li) accept(+li.dataset.i);
    });
    ta.addEventListener("blur", close);
    ta.addEventListener("mousedown", close);

    return {
      close,
      acceptIfOpen() {
        if (!open) return false;
        accept();
        return true;
      },
      onInput(e) {
        if (accepting) return;
        if (e && e.inputType && !e.inputType.startsWith("insert") && e.inputType !== "deleteContentBackward") return close();
        const ch = ta.value[ta.selectionStart - 1];
        if (e && e.inputType === "deleteContentBackward" && !open) return;
        if (ch && /[\w$.]/.test(ch)) suggest(false);
        else close();
      },
      // Retorna true se a tecla foi tratada pelo autocomplete.
      onKey(e) {
        if (e.key === " " && e.ctrlKey) {
          e.preventDefault();
          suggest(true);
          return true;
        }
        if (!open) return false;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          sel = (sel + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
          box.querySelectorAll("li").forEach((li, i) => li.classList.toggle("active", i === sel));
          box.children[sel].scrollIntoView({ block: "nearest" });
          return true;
        }
        if (e.key === "Tab" || (e.key === "Enter" && !coarse && !e.metaKey && !e.ctrlKey)) {
          e.preventDefault();
          accept();
          return true;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          close();
          return true;
        }
        if (["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown", "Enter"].includes(e.key)) close();
        return false;
      },
    };
  }

  function create(container, initial, { onChange, onRun, lang = "js", complete = true, lint = true } = {}) {
    container.innerHTML = `
      <div class="editor">
        <div class="gutter"></div>
        <div class="code-area">
          <pre class="hl" aria-hidden="true"></pre>
          <pre class="marks" aria-hidden="true"></pre>
          <textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Editor de código"></textarea>
        </div>
      </div>
      ${lint ? '<div class="problems" aria-live="polite"></div>' : ""}`;
    const ta = container.querySelector("textarea");
    const pre = container.querySelector("pre.hl");
    const marks = container.querySelector("pre.marks");
    const probs = container.querySelector(".problems");
    const gutter = container.querySelector(".gutter");
    ta.value = initial;
    let curLang = lang;
    const unit = () => (curLang === "py" ? "    " : "  ");

    // Problemas: os da verificação ao vivo + o erro da última execução (some ao editar).
    let diags = [];
    let runDiags = [];
    let lintTimer = null;
    const allDiags = () => [...runDiags, ...diags];

    const refresh = () => {
      pre.innerHTML = highlight(ta.value, curLang);
      paintGutter();
      syncScroll();
    };
    const paintGutter = () => {
      const lines = ta.value.split("\n").length;
      const byLine = {};
      for (const d of allDiags()) if (!byLine[d.line] || d.sev === "error") byLine[d.line] = d;
      gutter.innerHTML = Array.from({ length: lines }, (_, i) => {
        const d = byLine[i + 1];
        return d ? `<span class="${d.sev}" title="${esc(d.msg)}">${i + 1}</span>` : `<span>${i + 1}</span>`;
      }).join("");
    };
    const lineStarts = (text) => {
      const s = [0];
      for (let i = 0; i < text.length; i++) if (text[i] === "\n") s.push(i + 1);
      return s;
    };
    const offsetOf = (starts, text, d) => {
      const ls = starts[Math.min(d.line, starts.length) - 1];
      const le = text.indexOf("\n", ls) < 0 ? text.length : text.indexOf("\n", ls);
      const s = Math.min(ls + Math.max(0, d.col), le);
      return [s, Math.min(s + Math.max(1, d.len || 1), le)];
    };
    const paintMarks = () => {
      if (!lint) return;
      const text = ta.value;
      const starts = lineStarts(text);
      const ranges = allDiags()
        .map((d) => [...offsetOf(starts, text, d), d.sev])
        .sort((a, b) => a[0] - b[0]);
      let html = "";
      let cur = 0;
      for (const [s, e, sev] of ranges) {
        if (s < cur) continue;
        html += esc(text.slice(cur, s)) + `<span class="mk ${sev}">${s < e ? esc(text.slice(s, e)) : " "}</span>`;
        cur = e;
      }
      marks.innerHTML = html + esc(text.slice(cur)) + "\n";
      syncScroll();
    };
    const goTo = (d) => {
      const [s] = offsetOf(lineStarts(ta.value), ta.value, d);
      ta.focus();
      ta.setSelectionRange(s, s);
      const lh = parseFloat(getComputedStyle(ta).lineHeight) || 21;
      ta.scrollTop = Math.max(0, (d.line - 3) * lh);
    };
    const paintProblems = () => {
      if (!probs) return;
      const all = allDiags();
      if (!all.length) {
        probs.innerHTML = `<span class="ok">✓ Nenhum problema encontrado</span>`;
        return;
      }
      const shown = all.slice(0, 3);
      probs.innerHTML =
        shown.map((d, i) => `<button type="button" class="${d.sev}" data-i="${i}">${d.sev === "error" ? "✖" : "⚠"} Linha ${d.line}: ${esc(d.msg)}</button>`).join("") +
        (all.length > 3 ? `<span class="more">+ ${all.length - 3} outro(s) problema(s)</span>` : "");
      probs.querySelectorAll("button").forEach((b) => (b.onclick = () => goTo(shown[+b.dataset.i])));
    };
    const runLint = () => {
      clearTimeout(lintTimer);
      diags = lint && window.LCLint ? window.LCLint.check(ta.value, curLang) : [];
      paintMarks();
      paintGutter();
      paintProblems();
    };
    const syncScroll = () => {
      pre.scrollTop = ta.scrollTop;
      pre.scrollLeft = ta.scrollLeft;
      marks.scrollTop = ta.scrollTop;
      marks.scrollLeft = ta.scrollLeft;
      gutter.scrollTop = ta.scrollTop;
    };
    const insert = (text) => {
      // execCommand mantém o desfazer (Cmd+Z) funcionando.
      if (!document.execCommand("insertText", false, text)) {
        const s = ta.selectionStart;
        ta.setRangeText(text, s, ta.selectionEnd, "end");
        ta.dispatchEvent(new Event("input"));
      }
    };

    const ac = complete ? autocomplete(ta, container.querySelector(".code-area"), () => curLang, insert) : null;

    ta.addEventListener("input", (e) => {
      // Enquanto digita, os sublinhados somem (ficariam fora do lugar) e voltam após uma pausa.
      if (lint) {
        marks.innerHTML = "";
        runDiags = [];
        clearTimeout(lintTimer);
        lintTimer = setTimeout(runLint, 500);
      }
      refresh();
      onChange && onChange(ta.value);
      if (ac) ac.onInput(e);
    });
    ta.addEventListener("scroll", () => {
      syncScroll();
      if (ac) ac.close();
    });
    ta.addEventListener("keydown", (e) => {
      if (ac && ac.onKey(e)) return;
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        onRun && onRun();
        return;
      }
      if (e.key === "Tab") {
        e.preventDefault();
        const { selectionStart: s, selectionEnd: en, value } = ta;
        const u = unit();
        if (s !== en && value.slice(s, en).includes("\n")) {
          const lineStart = value.lastIndexOf("\n", s - 1) + 1;
          const block = value.slice(lineStart, en);
          const changed = e.shiftKey ? block.replace(new RegExp(`^ {1,${u.length}}`, "gm"), "") : block.replace(/^/gm, u);
          ta.setSelectionRange(lineStart, en);
          insert(changed);
          ta.setSelectionRange(lineStart, lineStart + changed.length);
        } else if (!e.shiftKey) {
          insert(u);
        }
        return;
      }
      if (e.key === "Enter") {
        const { selectionStart: s, value } = ta;
        const lineStart = value.lastIndexOf("\n", s - 1) + 1;
        const indent = value.slice(lineStart).match(/^\s*/)[0].slice(0, s - lineStart);
        const prev = value[s - 1];
        const next = value[s];
        const u = unit();
        e.preventDefault();
        if ((prev === "{" && next === "}") || (prev === "[" && next === "]") || (prev === "(" && next === ")")) {
          insert("\n" + indent + u + "\n" + indent);
          ta.setSelectionRange(s + indent.length + 1 + u.length, s + indent.length + 1 + u.length);
        } else {
          const opens = prev === "{" || prev === "[" || prev === "(" || (curLang === "py" && /:\s*$/.test(value.slice(lineStart, s)));
          insert("\n" + indent + (opens ? u : ""));
        }
        return;
      }
      const pairs = { "{": "}", "[": "]", "(": ")" };
      if (pairs[e.key] && ta.selectionStart === ta.selectionEnd) {
        const next = ta.value[ta.selectionStart];
        if (!next || /[\s)\]};,:]/.test(next)) {
          e.preventDefault();
          const s = ta.selectionStart;
          insert(e.key + pairs[e.key]);
          ta.setSelectionRange(s + 1, s + 1);
        }
        return;
      }
      if (["}", "]", ")"].includes(e.key) && ta.value[ta.selectionStart] === e.key && ta.selectionStart === ta.selectionEnd) {
        e.preventDefault();
        ta.setSelectionRange(ta.selectionStart + 1, ta.selectionStart + 1);
      }
    });

    refresh();
    runLint();
    return {
      get value() {
        return ta.value;
      },
      set value(v) {
        ta.value = v;
        if (ac) ac.close();
        runDiags = [];
        refresh();
        runLint();
      },
      get lang() {
        return curLang;
      },
      setLang(l) {
        curLang = l;
        if (ac) ac.close();
        runDiags = [];
        refresh();
        runLint();
      },
      // Marca no editor o erro da execução, se a mensagem trouxer "(linha N)".
      setRunError(msg) {
        if (!lint) return;
        const m = String(msg || "").match(/\(linha (\d+)\)/);
        const line = m ? +m[1] : 0;
        const lines = ta.value.split("\n");
        if (!line || line > lines.length) return;
        const col = lines[line - 1].match(/^\s*/)[0].length;
        runDiags = [{ line, col, len: Math.max(1, lines[line - 1].trimEnd().length - col), msg: "Ao executar: " + String(msg).replace(/\s*\(linha \d+\)/, ""), sev: "error" }];
        paintMarks();
        paintGutter();
        paintProblems();
      },
      // Problemas encontrados agora (usado nos testes).
      get problems() {
        return allDiags();
      },
      // Insere texto na posição do cursor (usado pela barra de teclas rápidas no celular).
      // Tab com sugestão aberta aceita a sugestão, como no teclado físico.
      insert(text) {
        if (text === "\t" && ac && ac.acceptIfOpen()) return;
        if (text === "\t") text = unit();
        insert(text);
      },
      textarea: ta,
      focus: () => ta.focus(),
    };
  }

  window.LCEditor = { create, highlight };
})();
