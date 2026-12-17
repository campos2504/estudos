// Verificação do código enquanto se digita, sem executar.
// LCLint.check(code, lang) → [{ line, col, len, msg, sev }]   (line a partir de 1, col a partir de 0, sev: "error" | "warn")
//  - JavaScript: sintaxe pelo acorn (js/vendor/acorn.min.js), variáveis não declaradas, const reatribuída, .length().
//  - Python: heurísticas (parênteses, strings, ':' que falta, indentação, costumes de JavaScript).
//    O erro exato do Python aparece ao executar, com a linha, e também é marcado no editor.
(function () {
  const JS_GLOBALS = new Set(
    (
      "Math JSON Map Set WeakMap WeakSet Array Object Number String Boolean Symbol BigInt Date RegExp Error TypeError RangeError SyntaxError ReferenceError " +
      "Promise Reflect Proxy Intl Infinity NaN undefined globalThis arguments parseInt parseFloat isNaN isFinite structuredClone queueMicrotask " +
      "encodeURIComponent decodeURIComponent Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array Float32Array Float64Array " +
      "BigInt64Array BigUint64Array ArrayBuffer DataView console ListNode TreeNode setTimeout clearTimeout performance"
    ).split(" ")
  );

  const MSG_JS = [
    [/^Unexpected token/, "Símbolo inesperado aqui"],
    [/^Unterminated string constant/, "String sem as aspas de fechamento"],
    [/^Unterminated template/, "Template string (`) sem fechamento"],
    [/^Unterminated comment/, "Comentário /* sem o */ de fechamento"],
    [/^Unterminated regular expression/, "Expressão regular sem a / de fechamento"],
    [/^Unexpected character '(.+)'/, "Caractere inesperado '$1'"],
    [/^Identifier '(.+)' has already been declared/, "'$1' já foi declarado antes (não declare de novo com let/const)"],
    [/^Unexpected keyword '(.+)'/, "Palavra-chave '$1' fora de lugar"],
    [/^The keyword '(.+)' is reserved/, "'$1' é palavra reservada"],
    [/^Unexpected reserved word/, "Palavra reservada fora de lugar"],
    [/^Assigning to rvalue/, "O lado esquerdo do = não pode receber valor"],
    [/^Invalid left-hand side/, "O lado esquerdo não pode receber valor"],
    [/^Unsyntactic break/, "break fora de um laço ou switch"],
    [/^Unsyntactic continue/, "continue fora de um laço"],
    [/^Missing initializer in const declaration/, "const precisa de valor na declaração"],
    [/^Complex binding patterns require an initialization value/, "Desestruturação precisa de valor (= ...)"],
    [/^Duplicate constructor in the same class/, "Construtor duplicado na classe"],
    [/^Illegal return/, "return fora de uma função"],
    [/^Octal literal in strict mode/, "Número começando com 0 não é permitido"],
  ];
  const translate = (raw) => {
    const m = raw.replace(/ \(\d+:\d+\)$/, "");
    for (const [re, pt] of MSG_JS) if (re.test(m)) return m.replace(re, pt);
    return m;
  };

  // Converte deslocamento (índice no texto) em linha/coluna.
  function locOf(code, pos) {
    let line = 1;
    let last = -1;
    for (let i = 0; i < pos && i < code.length; i++) if (code[i] === "\n") (line++, (last = i));
    return { line, col: pos - last - 1 };
  }

  // Parênteses, colchetes e chaves. Recebe a lista de [posição, caractere] já sem strings e comentários.
  function checkBrackets(code, brackets) {
    const pairs = { ")": "(", "]": "[", "}": "{" };
    const stack = [];
    const matched = [];
    for (const [pos, ch] of brackets) {
      if ("([{".includes(ch)) stack.push([pos, ch]);
      else {
        const top = stack.pop();
        if (top) matched.push([top[0], pos, ch]);
        if (!top) return [{ ...locOf(code, pos), len: 1, msg: `'${ch}' fecha algo que não foi aberto`, sev: "error" }];
        if (top[1] !== pairs[ch]) {
          const open = locOf(code, top[0]);
          // ( e [ costumam abrir e fechar na mesma linha: se a linha mudou, o erro está na abertura.
          if (top[1] !== "{" && open.line !== locOf(code, pos).line) return [{ ...open, len: 1, msg: `'${top[1]}' aberto aqui não foi fechado`, sev: "error" }];
          return [{ ...locOf(code, pos), len: 1, msg: `'${ch}' fecha o '${top[1]}' aberto na linha ${open.line}`, sev: "error" }];
        }
      }
    }
    if (stack.length) {
      // Pela indentação, acha o bloco que ficou sem fechar: a } que deveria ser dele está mais à esquerda.
      const indentAt = (pos) => {
        const s = code.lastIndexOf("\n", pos - 1) + 1;
        return code.slice(s).match(/^[ \t]*/)[0].length;
      };
      const closerAlone = (pos) => /^[ \t]*$/.test(code.slice(code.lastIndexOf("\n", pos - 1) + 1, pos));
      const suspect = matched
        .filter(([o, c, ch]) => ch === "}" && closerAlone(c) && indentAt(o) > indentAt(c))
        .sort((a, b) => a[0] - b[0])[0];
      if (suspect) return [{ ...locOf(code, suspect[0]), len: 1, msg: "'{' aberto aqui não foi fechado (falta uma })", sev: "error" }];
      const [pos, ch] = stack[stack.length - 1];
      return [{ ...locOf(code, pos), len: 1, msg: `'${ch}' aberto aqui não foi fechado`, sev: "error" }];
    }
    return [];
  }

  // ------------------------------------------------------------------ JavaScript

  function jsBrackets(code) {
    // Tokenização simples (strings, templates, comentários); regex literais raras ficam de fora.
    const out = [];
    const re = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\[\s\S]|[^`\\])*`?|[()[\]{}]/g;
    let m;
    while ((m = re.exec(code))) if (m[0].length === 1 && "()[]{}".includes(m[0])) out.push([m.index, m[0]]);
    return out;
  }

  function patternNames(p, out) {
    if (!p) return out;
    if (p.type === "Identifier") out.push(p.name);
    else if (p.type === "ObjectPattern") p.properties.forEach((q) => patternNames(q.type === "RestElement" ? q.argument : q.value, out));
    else if (p.type === "ArrayPattern") p.elements.forEach((q) => patternNames(q, out));
    else if (p.type === "AssignmentPattern") patternNames(p.left, out);
    else if (p.type === "RestElement") patternNames(p.argument, out);
    return out;
  }

  function lintJs(code) {
    const acorn = window.acorn;
    if (!acorn) return [];
    let ast;
    try {
      ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", locations: true, allowReturnOutsideFunction: true });
    } catch (e) {
      const br = checkBrackets(code, jsBrackets(code));
      const loc = e.loc || locOf(code, e.pos || 0);
      if (br.length && (e.pos >= code.trimEnd().length || br[0].line <= loc.line)) return br;
      const word = (code.slice(e.pos).match(/^[\w$]+/) || [""])[0];
      return [{ line: loc.line, col: loc.column ?? loc.col, len: Math.max(1, word.length), msg: translate(e.message), sev: "error" }];
    }

    const declared = new Set();
    const constOnly = new Map(); // nome → true enquanto só aparecer como const
    const markDecl = (names, isConst) => {
      for (const n of names) {
        declared.add(n);
        constOnly.set(n, (constOnly.get(n) ?? true) && isConst);
      }
    };
    const refs = [];
    const writes = [];
    const lengthCalls = [];

    const SKIP = new Set(["type", "start", "end", "loc", "range"]);
    (function walk(node, parent, key) {
      if (!node || typeof node.type !== "string") return;
      switch (node.type) {
        case "VariableDeclaration":
          node.declarations.forEach((d) => markDecl(patternNames(d.id, []), node.kind === "const"));
          break;
        case "FunctionDeclaration":
        case "FunctionExpression":
        case "ArrowFunctionExpression":
          if (node.id) markDecl([node.id.name], false);
          node.params.forEach((p) => markDecl(patternNames(p, []), false));
          break;
        case "ClassDeclaration":
        case "ClassExpression":
          if (node.id) markDecl([node.id.name], false);
          break;
        case "CatchClause":
          if (node.param) markDecl(patternNames(node.param, []), false);
          break;
        case "AssignmentExpression":
          if (node.left.type === "Identifier") writes.push(node.left);
          break;
        case "UpdateExpression":
          if (node.argument.type === "Identifier") writes.push(node.argument);
          break;
        case "CallExpression":
          if (node.callee.type === "MemberExpression" && !node.callee.computed && node.callee.property.name === "length") lengthCalls.push(node.callee.property);
          break;
        case "Identifier": {
          const notRef =
            (parent && parent.type === "MemberExpression" && key === "property" && !parent.computed) ||
            (parent && (parent.type === "Property" || parent.type === "MethodDefinition" || parent.type === "PropertyDefinition") && key === "key" && !parent.computed) ||
            (parent && /^(LabeledStatement|BreakStatement|ContinueStatement)$/.test(parent.type) && key === "label") ||
            (parent && parent.type === "MetaProperty") ||
            (parent && parent.type === "UnaryExpression" && parent.operator === "typeof");
          if (!notRef) refs.push(node);
          return;
        }
      }
      for (const k in node) {
        if (SKIP.has(k)) continue;
        const v = node[k];
        if (Array.isArray(v)) v.forEach((c) => c && walk(c, node, k));
        else if (v && typeof v.type === "string") walk(v, node, k);
      }
    })(ast, null, null);

    const diags = [];
    const at = (n) => ({ line: n.loc.start.line, col: n.loc.start.column, len: n.end - n.start });
    for (const n of refs) {
      if (declared.has(n.name) || JS_GLOBALS.has(n.name)) continue;
      const hint = { len: "use arr.length", print: "use console.log", True: "em JS é true", False: "em JS é false", None: "em JS é null", self: "em JS é this" }[n.name];
      diags.push({ ...at(n), msg: `'${n.name}' não foi declarado${hint ? ` (${hint})` : ""}. Ao executar dá ReferenceError.`, sev: "error" });
    }
    for (const n of writes) if (constOnly.get(n.name) === true) diags.push({ ...at(n), msg: `'${n.name}' é const e não pode receber outro valor. Use let.`, sev: "error" });
    for (const n of lengthCalls) diags.push({ ...at(n), msg: "length é propriedade, não função: use .length sem ()", sev: "error" });
    return diags.sort((a, b) => a.line - b.line || a.col - b.col).slice(0, 30);
  }

  // ------------------------------------------------------------------ Python

  const BLOCK_KW = /^(async\s+def|def|class|if|elif|else|for|async\s+for|while|try|except|finally|with|async\s+with)\b/;
  const JS_HABITS = [
    [/&&/, "Em Python use and no lugar de &&"],
    [/\|\|/, "Em Python use or no lugar de ||"],
    [/!(?!=)/, "Em Python use not no lugar de !"],
    [/\+\+|\w--/, "Python não tem ++ / --: use += 1 ou -= 1"],
    [/\belse\s+if\b/, "Em Python é elif"],
    [/\btrue\b/, "Em Python é True (com T maiúsculo)"],
    [/\bfalse\b/, "Em Python é False (com F maiúsculo)"],
    [/\bnull\b|\bundefined\b/, "Em Python é None"],
    [/\b(?:let|const|var)\s+[A-Za-z_]/, "Python não usa let/const/var: só nome = valor"],
    [/\.length\b/, "Em Python use len(x) no lugar de .length"],
    [/\.push\(/, "Em Python use .append() no lugar de .push()"],
  ];

  function lintPy(code) {
    const diags = [];
    const brackets = [];
    // Máscara do código: strings e comentários viram espaços, para as checagens não olharem dentro deles.
    let masked = "";
    let i = 0;
    while (i < code.length) {
      const c = code[i];
      if (c === "#") {
        const j = code.indexOf("\n", i);
        const end = j < 0 ? code.length : j;
        masked += " ".repeat(end - i);
        i = end;
        continue;
      }
      if (c === '"' || c === "'") {
        const triple = code.startsWith(c.repeat(3), i);
        const q = triple ? c.repeat(3) : c;
        let j = i + q.length;
        let closed = false;
        while (j < code.length) {
          if (code[j] === "\\") {
            j += 2;
            continue;
          }
          if (!triple && code[j] === "\n") break;
          if (code.startsWith(q, j)) {
            j += q.length;
            closed = true;
            break;
          }
          j++;
        }
        if (!closed) {
          diags.push({ ...locOf(code, i), len: 1, msg: triple ? "String de três aspas sem fechamento" : "String sem as aspas de fechamento", sev: "error" });
          return diags;
        }
        masked += code.slice(i, j).replace(/[^\n]/g, "_");
        i = j;
        continue;
      }
      if ("()[]{}".includes(c)) brackets.push([i, c]);
      masked += c;
      i++;
    }
    const br = checkBrackets(code, brackets);
    if (br.length) return br;

    // Linhas lógicas (dentro de parênteses a linha continua).
    const lines = masked.split("\n");
    const raw = code.split("\n");
    const indents = [0];
    let depth = 0;
    let prevOpensBlock = false;
    let prevLine = 0;
    for (let n = 0; n < lines.length; n++) {
      const text = lines[n];
      const startDepth = depth;
      for (const ch of text) depth += "([{".includes(ch) ? 1 : ")]}".includes(ch) ? -1 : 0;
      if (startDepth > 0 || !text.trim()) continue;
      // Junta as continuações (parênteses abertos ou \ no fim).
      let logical = text;
      let k = n;
      let d = depth;
      while ((d > 0 || /\\\s*$/.test(lines[k])) && k + 1 < lines.length) {
        k++;
        logical += " " + lines[k].trim();
        for (const ch of lines[k]) d += "([{".includes(ch) ? 1 : ")]}".includes(ch) ? -1 : 0;
      }
      const ws = text.match(/^[ \t]*/)[0];
      const stmt = logical.trim();
      const lineNo = n + 1;

      if (ws.includes("\t") && ws.includes(" ")) diags.push({ line: lineNo, col: 0, len: ws.length, msg: "Mistura de tab e espaços na indentação", sev: "warn" });
      const ind = ws.replace(/\t/g, "    ").length;
      const top = indents[indents.length - 1];
      if (prevOpensBlock) {
        if (ind <= top) diags.push({ line: lineNo, col: 0, len: Math.max(1, stmt.length), msg: `Esperava um bloco indentado aqui (a linha ${prevLine} termina com ':')`, sev: "error" });
        else indents.push(ind);
      } else if (ind > top) {
        diags.push({ line: lineNo, col: 0, len: Math.max(1, ind), msg: "Indentação inesperada (esta linha não está dentro de um bloco)", sev: "error" });
      } else if (ind < top) {
        while (indents.length > 1 && indents[indents.length - 1] > ind) indents.pop();
        if (indents[indents.length - 1] !== ind) diags.push({ line: lineNo, col: 0, len: Math.max(1, ind), msg: "Esta indentação não bate com nenhum nível acima", sev: "error" });
      }

      const kw = stmt.match(BLOCK_KW);
      // ':' fora de parênteses na linha lógica
      let colonAt = -1;
      let dd = 0;
      for (let p = 0; p < stmt.length; p++) {
        const ch = stmt[p];
        if ("([{".includes(ch)) dd++;
        else if (")]}".includes(ch)) dd--;
        else if (ch === ":" && dd === 0 && stmt[p + 1] !== "=") {
          colonAt = p;
          break;
        }
      }
      if (kw && colonAt < 0) {
        const endLine = k + 1;
        diags.push({ line: endLine, col: raw[k].replace(/\s+$/, "").length, len: 1, msg: `Falta ':' no fim do ${kw[1].replace(/\s+/, " ")}`, sev: "error" });
      }
      // Sem ':' também conta como abertura de bloco, para não acusar a linha seguinte em cascata.
      prevOpensBlock = !!kw && (colonAt < 0 || stmt.slice(colonAt + 1).trim() === "");
      prevLine = k + 1;

      for (let p = n; p <= k; p++) {
        for (const [re, msg] of JS_HABITS) {
          const m = lines[p].match(re);
          if (m) diags.push({ line: p + 1, col: m.index, len: m[0].length, msg, sev: "error" });
        }
        const semi = lines[p].replace(/\s+$/, "");
        if (semi.endsWith(";")) diags.push({ line: p + 1, col: semi.length - 1, len: 1, msg: "Python não precisa de ; no fim da linha", sev: "warn" });
        if (p === n && /[{}]\s*$/.test(semi) && /^\s*(if|for|while|def|else|elif)\b|^\s*}\s*$/.test(semi)) diags.push({ line: p + 1, col: semi.length - 1, len: 1, msg: "Python não usa { } para blocos: use ':' e indentação", sev: "error" });
      }
      n = k;
      depth = d;
    }
    if (prevOpensBlock) diags.push({ line: prevLine, col: raw[prevLine - 1].replace(/\s+$/, "").length - 1, len: 1, msg: "O bloco depois de ':' está vazio (use pass)", sev: "error" });
    return diags.sort((a, b) => a.line - b.line || a.col - b.col).slice(0, 30);
  }

  function check(code, lang) {
    try {
      return lang === "py" ? lintPy(code) : lintJs(code);
    } catch (e) {
      return [];
    }
  }

  window.LCLint = { check };
})();
