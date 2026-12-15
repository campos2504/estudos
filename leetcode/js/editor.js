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

  function create(container, initial, { onChange, onRun, lang = "js" } = {}) {
    container.innerHTML = `
      <div class="editor">
        <div class="gutter"></div>
        <div class="code-area">
          <pre class="hl" aria-hidden="true"></pre>
          <textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Editor de código"></textarea>
        </div>
      </div>`;
    const ta = container.querySelector("textarea");
    const pre = container.querySelector("pre");
    const gutter = container.querySelector(".gutter");
    ta.value = initial;
    let curLang = lang;
    const unit = () => (curLang === "py" ? "    " : "  ");

    const refresh = () => {
      pre.innerHTML = highlight(ta.value, curLang);
      const lines = ta.value.split("\n").length;
      gutter.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join("<br>");
      syncScroll();
    };
    const syncScroll = () => {
      pre.scrollTop = ta.scrollTop;
      pre.scrollLeft = ta.scrollLeft;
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

    ta.addEventListener("input", () => {
      refresh();
      onChange && onChange(ta.value);
    });
    ta.addEventListener("scroll", syncScroll);
    ta.addEventListener("keydown", (e) => {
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
    return {
      get value() {
        return ta.value;
      },
      set value(v) {
        ta.value = v;
        refresh();
      },
      get lang() {
        return curLang;
      },
      setLang(l) {
        curLang = l;
        refresh();
      },
      // Insere texto na posição do cursor (usado pela barra de teclas rápidas no celular).
      insert(text) {
        if (text === "\t") text = unit();
        insert(text);
      },
      textarea: ta,
      focus: () => ta.focus(),
    };
  }

  window.LCEditor = { create, highlight };
})();
