// Código Python que executa a solução do aluno. É usado no navegador (Pyodide, dentro de um Web Worker)
// e no Node (tools/validate-py.js, com o python3 local). A comparação com o esperado é feita em JS
// (LC_CORE_FACTORY().judge), para que JS e Python sejam julgados exatamente pelas mesmas regras.
//
// Uso em Python: lc_run(code: str, spec_json: str, tests_json: str) -> str (JSON)
//   retorno: {"compileError": "..."} ou {"outputs": [{"actual": ..., "logs": [...], "ms": 1.2} | {"error": "...", ...}]}
var LC_PY_HARNESS = String.raw`
import json, sys, io, time, math, re, traceback
from contextlib import redirect_stdout

sys.setrecursionlimit(4000)

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
    def __repr__(self):
        return "ListNode(" + repr(self.val) + ")"

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
    def __repr__(self):
        return "TreeNode(" + repr(self.val) + ")"

def _arr_to_list(arr):
    dummy = ListNode()
    cur = dummy
    for v in arr or []:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next

def _list_to_arr(head):
    out = []
    guard = 0
    while head is not None and guard < 10001:
        out.append(head.val)
        head = head.next
        guard += 1
    if guard > 10000:
        raise RuntimeError("A lista parece ter um ciclo (mais de 10000 nós).")
    return out

def _arr_to_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    q = [root]
    qi = 0
    i = 1
    while qi < len(q) and i < len(arr):
        node = q[qi]
        qi += 1
        if i < len(arr) and arr[i] is not None:
            node.left = TreeNode(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeNode(arr[i])
            q.append(node.right)
        i += 1
    return root

def _tree_to_arr(root):
    if root is None:
        return []
    out = []
    q = [root]
    qi = 0
    while qi < len(q):
        node = q[qi]
        qi += 1
        if node is not None:
            out.append(node.val)
            q.append(node.left)
            q.append(node.right)
        else:
            out.append(None)
    while out and out[-1] is None:
        out.pop()
    return out

def _conv_in(v, t):
    if t == "list":
        return _arr_to_list(v)
    if t == "tree":
        return _arr_to_tree(v)
    return v

def _conv_out(v, t):
    if t == "list":
        return _list_to_arr(v)
    if t == "tree":
        return _tree_to_arr(v)
    return v

def _plain(v):
    # Converte para algo que json.dumps aceita, no mesmo formato que JSON.stringify do JS produziria.
    if isinstance(v, bool) or v is None or isinstance(v, str):
        return v
    if isinstance(v, int):
        return v
    if isinstance(v, float):
        if math.isnan(v) or math.isinf(v):
            return None
        return v
    if isinstance(v, (list, tuple)):
        return [_plain(x) for x in v]
    if isinstance(v, (set, frozenset)):
        return [_plain(x) for x in v]
    if isinstance(v, dict):
        return {str(k): _plain(x) for k, x in v.items()}
    if isinstance(v, ListNode):
        return _list_to_arr(v)
    if isinstance(v, TreeNode):
        return _tree_to_arr(v)
    if hasattr(v, "__iter__"):
        return [_plain(x) for x in v]
    return repr(v)

def _snake(name):
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()

def _find(obj_or_globals, name):
    if isinstance(obj_or_globals, dict):
        return obj_or_globals.get(name) or obj_or_globals.get(_snake(name))
    return getattr(obj_or_globals, name, None) or getattr(obj_or_globals, _snake(name), None)

def _err(e):
    line = None
    for fr in traceback.extract_tb(e.__traceback__):
        if fr.filename == "solution.py":
            line = fr.lineno
    msg = type(e).__name__ + ": " + str(e)
    if isinstance(e, RecursionError):
        msg = "RecursionError: recursão profunda demais (considere uma versão iterativa)."
    return msg + (" (linha " + str(line) + ")" if line else "")

_PRELUDE = (
    "from typing import *\n"
    "import collections, heapq, math, bisect, itertools, functools, string, random\n"
    "from collections import deque, defaultdict, Counter, OrderedDict\n"
    "from heapq import heappush, heappop, heapify, heappushpop, nlargest, nsmallest\n"
    "from functools import lru_cache, cache, reduce\n"
    "from bisect import bisect_left, bisect_right, insort\n"
    "from math import inf\n"
)

def lc_run(code, spec_json, tests_json):
    spec = json.loads(spec_json)
    tests = json.loads(tests_json)
    design = spec.get("type") == "design"
    name = spec["className"] if design else spec["fn"]

    g = {"__name__": "__main__", "ListNode": ListNode, "TreeNode": TreeNode}
    exec(_PRELUDE, g)
    try:
        exec(compile(code, "solution.py", "exec"), g)
    except SyntaxError as e:
        return json.dumps({"compileError": "SyntaxError: " + str(e.msg) + " (linha " + str(e.lineno) + ")"})
    except Exception as e:
        return json.dumps({"compileError": _err(e)})

    target = _find(g, name)
    if target is None and not design and "Solution" in g:
        try:
            target = _find(g["Solution"](), name)
        except Exception as e:
            return json.dumps({"compileError": _err(e)})
    if target is None:
        kind = "classe" if design else "função"
        return json.dumps({"compileError": "Não encontrei \"" + name + "\". Mantenha o nome original da " + kind + "."})

    types = spec.get("argTypes") or []
    ra = spec.get("returnArg")
    outputs = []
    for t in tests:
        buf = io.StringIO()
        start = time.perf_counter()
        try:
            with redirect_stdout(buf):
                if design:
                    out = []
                    obj = None
                    for i, op in enumerate(t["ops"]):
                        args = t["args"][i] if i < len(t["args"]) else []
                        if i == 0:
                            obj = target(*args)
                            out.append(None)
                        else:
                            m = _find(obj, op)
                            if m is None:
                                raise AttributeError("O método \"" + op + "\" não existe na classe.")
                            r = m(*args)
                            out.append(r)
                    actual = out
                else:
                    args = [_conv_in(a, types[i] if i < len(types) else None) for i, a in enumerate(t["args"])]
                    ret = target(*args)
                    out_t = spec.get("returnType")
                    if ra is not None:
                        ret = args[ra]
                        out_t = types[ra] if ra < len(types) else None
                    actual = _conv_out(ret, out_t)
            ms = (time.perf_counter() - start) * 1000
            outputs.append({"actual": _plain(actual), "logs": buf.getvalue().splitlines()[:100], "ms": ms})
        except Exception as e:
            ms = (time.perf_counter() - start) * 1000
            outputs.append({"error": _err(e), "logs": buf.getvalue().splitlines()[:100], "ms": ms})
    return json.dumps({"outputs": outputs})
`;

if (typeof module !== "undefined" && module.exports) module.exports = LC_PY_HARNESS;
