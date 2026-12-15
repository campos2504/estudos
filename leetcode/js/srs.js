// Revisão espaçada: agenda revisões de exercícios resolvidos em 1, 3, 7, 21 e 60 dias.
// Funções puras sobre o objeto `srs` salvo no progresso: { [problemId]: { step, due, added, reviews, lapses, last, removed? } }
(function () {
  const INTERVALS = [1, 3, 7, 21, 60];
  const DAY = 86400000;

  const startOfDay = (t) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const addDays = (t, n) => {
    const d = new Date(startOfDay(t));
    d.setDate(d.getDate() + n);
    return d.getTime();
  };
  const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);

  // Primeira resolução: entra na fila com revisão em 1 dia. Itens removidos pelo aluno não voltam sozinhos.
  function schedule(srs, id, now = Date.now()) {
    const cur = srs[id];
    if (cur) return cur.removed ? null : cur;
    srs[id] = { step: 0, due: addDays(now, INTERVALS[0]), added: now, reviews: 0, lapses: 0, last: null };
    return srs[id];
  }

  // Resultado de uma revisão: sucesso avança o intervalo; ajuda, solução ou falha voltam para 1 dia.
  function record(srs, id, success, now = Date.now()) {
    const e = srs[id] || (srs[id] = { step: 0, due: now, added: now, reviews: 0, lapses: 0, last: null });
    delete e.removed;
    e.reviews = (e.reviews || 0) + 1;
    if (success) {
      e.step = Math.min((e.step || 0) + 1, INTERVALS.length - 1);
    } else {
      e.step = 0;
      e.lapses = (e.lapses || 0) + 1;
    }
    e.last = { at: now, success };
    e.due = addDays(now, INTERVALS[e.step]);
    return e;
  }

  function postpone(srs, id, now = Date.now(), days = 1) {
    const e = srs[id];
    if (!e) return;
    e.due = addDays(Math.max(now, e.due), days);
  }

  function remove(srs, id) {
    if (srs[id]) srs[id] = { removed: true, at: Date.now() };
  }

  const active = (srs) => Object.entries(srs || {}).filter(([, e]) => e && !e.removed && e.due);

  // Pendentes até o fim de hoje, os mais atrasados primeiro.
  function due(srs, now = Date.now()) {
    const limit = addDays(now, 1);
    return active(srs)
      .filter(([, e]) => e.due < limit)
      .map(([id, e]) => ({ id, entry: e, overdue: Math.max(0, daysBetween(e.due, now)) }))
      .sort((a, b) => a.entry.due - b.entry.due);
  }

  function upcoming(srs, now = Date.now()) {
    const limit = addDays(now, 1);
    return active(srs)
      .filter(([, e]) => e.due >= limit)
      .map(([id, e]) => ({ id, entry: e, inDays: daysBetween(now, e.due) }))
      .sort((a, b) => a.entry.due - b.entry.due);
  }

  window.LCSRS = { INTERVALS, schedule, record, postpone, remove, due, upcoming, addDays, daysBetween, startOfDay };
})();
