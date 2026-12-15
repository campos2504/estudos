/* Simulador: pagamento idempotente (PSP + ledger de dupla entrada) e Saga de transferência */
(function () {
  'use strict';
  var SD = window.SD;
  var STEP_MS = 700;

  var FAULTS = {
    none: { name: 'Nenhuma falha', desc: 'Fluxo feliz: uma requisição, uma cobrança, uma transação no ledger.' },
    pspTimeout: { name: 'Timeout após o PSP cobrar', desc: 'O PSP cobra, mas a resposta não chega ao payment service, que retenta a chamada.' },
    lostResponse: { name: 'Resposta perdida para o cliente', desc: 'Tudo dá certo no servidor, mas a resposta se perde; o app reenvia o pedido.' },
    doubleClick: { name: 'Clique duplo do usuário', desc: 'Duas requisições do mesmo checkout chegam quase ao mesmo tempo.' },
    decline: { name: 'PSP recusa o cartão', desc: 'Falha definitiva: não há cobrança nem lançamento no ledger.' }
  };
  var SAGA_FAULTS = {
    none: 'Nenhuma falha',
    credit: 'Crédito em B falha (conta bloqueada)',
    funds: 'Saldo insuficiente em A',
    crash: 'Coordenador cai após o débito'
  };

  function brl(v) { return 'R$ ' + SD.fmt(v, 2); }

  /* desenho de fluxo: caixas + arestas; a aresta ativa fica destacada com rótulo */
  function flowSVG(W, H, nodes, edges, active, mk) {
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
    s += '<defs>' + ['accent', 'bad', 'warn', 'ok'].map(function (c) {
      return '<marker id="' + mk + '-' + c + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="var(--' + c + ')"/></marker>';
    }).join('') + '</defs>';
    edges.forEach(function (e) {
      var a = nodes[e[0]], b = nodes[e[1]];
      var p1 = SD.borderPoint(a, b.x, b.y, 2), p2 = SD.borderPoint(b, a.x, a.y, 2);
      s += '<line x1="' + p1.x.toFixed(1) + '" y1="' + p1.y.toFixed(1) + '" x2="' + p2.x.toFixed(1) + '" y2="' + p2.y.toFixed(1) + '" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="3 4"/>';
    });
    var lbl = '';
    if (active && nodes[active.from] && nodes[active.to] && active.from !== active.to) {
      var a = nodes[active.from], b = nodes[active.to];
      var c = active.kind || 'accent';
      var off = active.offset || 0;
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var ox = -dy / len * off, oy = dx / len * off;
      var p1 = SD.borderPoint(a, b.x, b.y, 4), p2 = SD.borderPoint(b, a.x, a.y, 7);
      s += '<line x1="' + (p1.x + ox).toFixed(1) + '" y1="' + (p1.y + oy).toFixed(1) + '" x2="' + (p2.x + ox).toFixed(1) + '" y2="' + (p2.y + oy).toFixed(1) + '" stroke="var(--' + c + ')" stroke-width="2"' + (active.lost ? ' stroke-dasharray="6 5"' : '') + ' marker-end="url(#' + mk + '-' + c + ')"/>';
      var mx = (p1.x + p2.x) / 2 + ox, my = (p1.y + p2.y) / 2 + oy;
      var horiz = Math.abs(dx) > Math.abs(dy);
      var tw = Math.min(260, active.label.length * 6.3 + 14);
      var ty = horiz ? my - 22 : my - 9;
      var tx = horiz ? mx : mx + tw / 2 + 8;
      lbl = '<rect x="' + (tx - tw / 2).toFixed(1) + '" y="' + (ty - 11).toFixed(1) + '" width="' + tw.toFixed(1) + '" height="19" rx="4" style="fill:var(--surface);stroke:var(--' + c + ')" stroke-width="1"/>' +
        '<text x="' + tx.toFixed(1) + '" y="' + (ty + 2.5).toFixed(1) + '" text-anchor="middle" fill="var(--text)" font-size="11" font-family="var(--mono)">' + SD.esc(active.label) + '</text>';
    }
    Object.keys(nodes).forEach(function (id) {
      var n = nodes[id];
      var on = active && (active.from === id || active.to === id);
      var col = n.color || 'var(--c-compute)';
      s += '<g><rect x="' + (n.x - n.w / 2) + '" y="' + (n.y - n.h / 2) + '" width="' + n.w + '" height="' + n.h + '" rx="6" style="fill:color-mix(in srgb, ' + col + ' ' + (on ? 14 : 7) + '%, var(--surface));stroke:' + (n.alert ? 'var(--bad)' : col) + '" stroke-width="' + (on || n.alert ? 1.8 : 1.2) + '"/>' +
        '<text x="' + n.x + '" y="' + (n.y - (n.sub ? 3 : -4)) + '" text-anchor="middle" fill="var(--text)" font-size="12.5" font-weight="500">' + SD.esc(n.label) + '</text>' +
        (n.sub ? '<text x="' + n.x + '" y="' + (n.y + 14) + '" text-anchor="middle" fill="' + (n.alert ? 'var(--bad)' : 'var(--muted)') + '" font-size="10.5" font-family="var(--mono)">' + SD.esc(n.sub) + '</text>' : '') + '</g>';
    });
    s += lbl + '</svg>';
    return s;
  }

  window.SD_SIMS['payment'] = {
    title: 'Pagamento idempotente & Saga',
    ch: 'payment',
    desc: 'Injete falhas (timeout após o PSP cobrar, resposta perdida, clique duplo) com e sem idempotency key e veja se há cobrança duplicada; ledger de dupla entrada sempre balanceado; e uma Saga de transferência com compensação e linha do tempo de eventos.',
    mount: function (root) {
      var mk = SD.uid('pay');
      var st = {
        mode: 'pay', useKey: true, fault: 'none', amount: 100,
        orders: [], idem: {}, charges: [], ledger: [], txSeq: 0, chSeq: 0, ordSeq: 0,
        queue: [], running: false, active: null, timeline: [], recon: null,
        saga: { A: 500, B: 200, events: [], evSeq: 0, state: null, amount: 100, fault: 'none', coord: true, done: 0, cancelled: 0, lost: 0, run: [], replay: null }
      };
      var timer = null;

      root.innerHTML =
        '<div class="tabs" id="py-tabs"><button data-m="pay" class="active">Pagamento idempotente</button><button data-m="saga">Saga de transferência</button></div>' +
        '<div class="sim-layout"><div class="sim-controls" id="py-ctl"></div><div class="sim-stage" id="py-stage"></div></div>';
      var $ = function (s) { return root.querySelector(s); };

      /* ---------- motor de animação ---------- */
      function enqueue(frames) { st.queue = st.queue.concat(frames); if (!st.running) next(); }
      function next() {
        clearTimeout(timer);
        var f = st.queue.shift();
        if (!f) { st.running = false; st.active = null; render(); return; }
        st.running = true;
        if (f.fx) f.fx();
        st.active = f.from ? f : null;
        if (f.text) (st.mode === 'pay' ? st.timeline : st.saga.run).push({ text: f.text, kind: f.kind || '' });
        render();
        timer = setTimeout(next, f.wait != null ? f.wait : STEP_MS);
      }
      function stopAnim() { clearTimeout(timer); st.queue = []; st.running = false; st.active = null; }

      /* ================= MODO 1: pagamento idempotente ================= */
      function capturedFor(o) { return st.charges.filter(function (c) { return c.order === o && c.status === 'capturada'; }); }
      function ledgerTx(o) {
        var pay = {}, rev = {};
        st.ledger.forEach(function (l) { if (l.order === o) (l.kind === 'estorno' ? rev : pay)[l.tx] = true; });
        return Object.keys(pay).length - Object.keys(rev).length;
      }
      function pspCharge(order, key) {
        if (st.useKey) {
          var ex = st.charges.filter(function (c) { return c.key === key; })[0];
          if (ex) return { charge: ex, reused: true };
        }
        var ch = { id: 'ch_' + (++st.chSeq), order: order.id, key: st.useKey ? key : '—', amount: order.amount, status: 'capturada' };
        st.charges.push(ch);
        return { charge: ch, reused: false };
      }
      function postLedger(order, kind) {
        var tx = 'tx' + (++st.txSeq);
        if (kind === 'estorno') {
          st.ledger.push({ tx: tx, order: order, kind: kind, acct: 'vendedor (a receber)', debit: st.amountOf(order), credit: 0 });
          st.ledger.push({ tx: tx, order: order, kind: kind, acct: 'comprador', debit: 0, credit: st.amountOf(order) });
        } else {
          st.ledger.push({ tx: tx, order: order.id, kind: 'pagamento', acct: 'comprador', debit: order.amount, credit: 0 });
          st.ledger.push({ tx: tx, order: order.id, kind: 'pagamento', acct: 'vendedor (a receber)', debit: 0, credit: order.amount });
        }
        return tx;
      }
      st.amountOf = function (oid) { var o = st.orders.filter(function (x) { return x.id === oid; })[0]; return o ? o.amount : 0; };

      /* constrói os quadros de uma requisição do cliente ao payment service */
      function requestFrames(order, opts) {
        opts = opts || {};
        var key = order.key;
        var F = [];
        var tag = opts.tag ? ' (' + opts.tag + ')' : '';
        F.push({ from: 'client', to: 'ps', label: 'POST /payments' + (st.useKey ? ' · Key ' + key : ''), text: 'Cliente envia o pagamento do pedido #' + order.id + tag + (st.useKey ? ' com Idempotency-Key ' + key : ' sem idempotency key') + '.', offset: opts.offset || 0 });
        if (st.useKey) {
          F.push({
            from: 'ps', to: 'idem', label: 'INSERT ' + key + ' (UNIQUE)', fx: function () {
              var cur = st.idem[key];
              F.ctx = { state: cur ? cur.status : null };
              if (!cur) st.idem[key] = { status: 'EXECUTING', order: order.id };
            }, text: 'Payment service tenta gravar a chave com restrição de unicidade.'
          });
          F.push({
            dyn: function () {
              var s = F.ctx && F.ctx.state;
              if (s === 'SUCCESS') return [
                { from: 'idem', to: 'ps', label: 'já existe: SUCCESS', kind: 'ok', text: 'A chave já existe com status SUCCESS: nada é cobrado de novo.' },
                { from: 'ps', to: 'client', label: '200 · resposta armazenada', kind: 'ok', text: 'O cliente recebe a mesma resposta da primeira vez. Nenhuma cobrança extra.' }];
              if (s === 'EXECUTING') return [
                { from: 'idem', to: 'ps', label: 'conflito: EXECUTING', kind: 'warn', text: 'A chave já está em processamento (o outro clique chegou antes).' },
                { from: 'ps', to: 'client', label: '409 · em processamento', kind: 'warn', text: 'A requisição duplicada é recusada com 409; o cliente aguarda o resultado da primeira.', offset: opts.offset || 0 }];
              if (s === 'FAILED') return [
                { from: 'idem', to: 'ps', label: 'já existe: FAILED', kind: 'warn', text: 'A chave registrou uma falha definitiva; a mesma resposta é devolvida.' },
                { from: 'ps', to: 'client', label: '402 · recusado', kind: 'bad', text: 'Retentar com a mesma chave devolve a mesma recusa.' }];
              return [{ from: 'idem', to: 'ps', label: 'ok: chave nova', kind: 'ok', text: 'Chave nova: status EXECUTING. Segue o processamento.' }].concat(chargeFrames(order, opts));
            }
          });
        } else {
          F = F.concat(chargeFrames(order, opts));
        }
        return F;
      }
      function chargeFrames(order, opts) {
        var key = order.key;
        var F = [];
        var res = {};
        F.push({ from: 'ps', to: 'psp', label: 'cobrar ' + brl(order.amount) + (st.useKey ? ' · key ' + key : ''), text: 'Payment service chama o PSP.', offset: opts.offset || 0 });
        if (st.fault === 'decline' && !opts.retry) {
          F.push({ from: 'psp', to: 'ps', label: '402 · cartão recusado', kind: 'bad', text: 'O PSP recusa: falha definitiva, sem retentativa.' });
          F.push({ from: 'ps', to: 'idem', label: key + ' = FAILED', fx: function () { if (st.useKey) st.idem[key].status = 'FAILED'; order.status = 'FAILED'; }, text: 'Status FAILED gravado; nada vai ao ledger.', skip: !st.useKey });
          F.push({ from: 'ps', to: 'client', label: '402 · recusado', kind: 'bad', fx: function () { order.status = 'FAILED'; }, text: 'Cliente informado da recusa.' });
          return F.filter(function (f) { return !f.skip; });
        }
        F.push({ fx: function () { var r = pspCharge(order, key); res.ch = r.charge; res.reused = r.reused; }, wait: 0 });
        if (st.fault === 'pspTimeout' && !opts.retry) {
          F.push({ from: 'psp', to: 'ps', label: 'resposta perdida (timeout)', kind: 'bad', lost: true, text: 'O PSP cobrou, mas a resposta não chegou: para o payment service, o resultado é desconhecido.' });
          F.push({ from: 'ps', to: 'ps', label: '', text: 'Retentativa após backoff exponencial (200 ms, 400 ms…).', kind: 'warn' });
          return F.concat(chargeFrames(order, { retry: true, offset: opts.offset }));
        }
        F.push({
          dyn: function () {
            var dup = !res.reused && capturedFor(order.id).length > 1;
            return [{ from: 'psp', to: 'ps', label: '200 · ' + res.ch.id + (res.reused ? ' (já existia)' : ''), kind: res.reused ? 'ok' : dup ? 'bad' : 'ok', text: res.reused ? 'O PSP reconhece a chave e devolve a cobrança original ' + res.ch.id + ': nada é cobrado de novo.' : dup ? 'O PSP criou OUTRA cobrança (' + res.ch.id + ') para o mesmo pedido: cobrança duplicada.' : 'Cobrança ' + res.ch.id + ' capturada.' }];
          }
        });
        var tx = {};
        F.push({ from: 'ps', to: 'ledger', label: 'débito + crédito ' + brl(order.amount), fx: function () { tx.id = postLedger(order); }, text: 'Ledger recebe duas entradas de mesmo valor (débito comprador, crédito vendedor).' });
        if (st.useKey) F.push({ from: 'ps', to: 'idem', label: key + ' = SUCCESS', fx: function () { st.idem[key].status = 'SUCCESS'; }, text: 'Chave marcada como SUCCESS, guardando a resposta.' });
        if (st.fault === 'lostResponse' && !opts.clientRetry) {
          F.push({ from: 'ps', to: 'client', label: 'resposta perdida', kind: 'bad', lost: true, fx: function () { order.status = 'PAGO'; }, text: 'A resposta de sucesso se perde na rede; o app acha que falhou.' });
          F.push({ from: 'client', to: 'client', label: '', kind: 'warn', text: 'O app reenvia o mesmo pedido.' });
          return F.concat(requestFrames(order, { clientRetry: true, tag: 'reenvio' }));
        }
        F.push({ from: 'ps', to: 'client', label: '200 · pago', kind: 'ok', fx: function () { order.status = 'PAGO'; }, text: 'Cliente recebe a confirmação.', offset: opts.offset || 0 });
        return F;
      }
      /* expande quadros dinâmicos em tempo de execução */
      function expand(frames) {
        var out = [];
        frames.forEach(function (f) {
          if (f.dyn) out.push({ fx: function () { st.queue = expand(f.dyn()).concat(st.queue); }, wait: 0 });
          else out.push(f);
        });
        return out;
      }
      function pay() {
        if (st.running) return;
        var o = { id: ++st.ordSeq, key: 'pay_' + (100 + st.ordSeq), amount: st.amount, status: 'PENDENTE', fault: st.fault, withKey: st.useKey };
        st.orders.push(o);
        st.timeline = [];
        st.recon = null;
        var frames;
        if (st.fault === 'doubleClick') {
          // dois cliques: a segunda requisição chega logo depois da primeira
          var r1 = requestFrames(o, { tag: 'clique 1' });
          var r2 = requestFrames(o, { tag: 'clique 2', offset: 8 });
          frames = [r1[0], r2[0]].concat(r1.slice(1, 2), r2.slice(1, 2), r1.slice(2), r2.slice(2));
        } else frames = requestFrames(o);
        enqueue(expand(frames));
      }
      function reconcile() {
        if (st.running) return;
        var found = [];
        st.orders.forEach(function (o) {
          var cap = capturedFor(o.id);
          var lt = ledgerTx(o.id);
          if (cap.length > lt) {
            // o PSP cobrou sem lançamento correspondente no ledger: estorna as cobranças sem par
            cap.slice(lt).forEach(function (c) { c.status = 'estornada'; });
            found.push({ o: o.id, msg: 'PSP tem ' + cap.length + ' cobrança(s) e o ledger ' + lt + ' transação(ões). ' + (cap.length - lt) + ' cobrança(s) sem lançamento estornada(s) no PSP.' });
          } else if (cap.length > 1) {
            // as duas pontas registraram, mas é o mesmo checkout: duplicidade de negócio
            cap.slice(1).forEach(function (c) { c.status = 'estornada'; postLedger(o.id, 'estorno'); });
            found.push({ o: o.id, msg: cap.length + ' cobranças e ' + lt + ' transações para o MESMO checkout: duplicidade. Estorno no PSP + transação de estorno no ledger (que continua balanceado).' });
          } else if (cap.length < lt) {
            found.push({ o: o.id, msg: 'ledger registra mais do que o PSP cobrou — investigação manual.' });
          }
        });
        st.recon = found;
        render();
      }

      /* ================= MODO 2: Saga ================= */
      var SG = st.saga;
      function sagaEvent(type, part, delta, kind) {
        SG.events.push({ n: ++SG.evSeq, type: type, part: part, delta: delta || 0, kind: kind || '', tr: SG.trId });
      }
      function transfer() {
        if (st.running) return;
        var v = SG.amount, fault = SG.fault;
        SG.trId = (SG.trId || 0) + 1;
        SG.run = []; SG.replay = null;
        SG.state = null;
        var F = [];
        if (SG.coord) {
          F.push({ fx: function () { SG.state = 'INICIADA'; sagaEvent('TransferênciaIniciada', 'coord', 0); }, text: 'Coordenador registra no seu log: transferência #' + SG.trId + ' de ' + brl(v) + ' de A para B.', from: 'api', to: 'coord', label: 'transferir ' + brl(v) });
          F.push({ from: 'coord', to: 'pa', label: '1. debitar ' + brl(v), text: 'Passo 1 (transação local na partição de A): debitar.' });
          if (fault === 'funds' && SG.A < v) {
            F.push({ from: 'pa', to: 'coord', label: 'recusado: saldo insuficiente', kind: 'bad', fx: function () { sagaEvent('DébitoRecusado', 'A', 0, 'bad'); }, text: 'Débito recusado. Como nenhum passo foi concluído, não há o que compensar.' });
            F.push({ fx: function () { SG.state = 'CANCELADA'; SG.cancelled++; sagaEvent('TransferênciaCancelada', 'coord', 0, 'warn'); }, text: 'Saga encerrada como CANCELADA.', kind: 'warn', wait: 300 });
            return enqueue(F);
          }
          if (fault === 'funds') { SG.run.push({ text: 'Saldo de A é suficiente para ' + brl(v) + ' — aumente o valor para ver a recusa.', kind: 'warn' }); }
          F.push({ from: 'pa', to: 'coord', label: 'ok · A −' + SG.amount, kind: 'ok', fx: function () { SG.A -= v; SG.state = 'DEBITADA'; sagaEvent('A_Debitada', 'A', -v, 'ok'); }, text: 'A debitada. Evento gravado no log da partição A.' });
          if (fault === 'crash') {
            F.push({ fx: function () { SG.state = 'DEBITADA'; SG.crashed = true; }, from: 'coord', to: 'coord', label: '', text: 'O coordenador CAI antes do passo 2. O dinheiro está “em trânsito”: saiu de A e ainda não chegou a B.', kind: 'bad', wait: 1100 });
            F.push({ fx: function () { SG.crashed = false; sagaEvent('CoordenadorRetomou', 'coord', 0, 'warn'); }, text: 'Coordenador reinicia, lê o log da saga (último evento: A_Debitada) e retoma do passo 2.', kind: 'warn' });
          }
          F.push({ from: 'coord', to: 'pb', label: '2. creditar ' + brl(v), text: 'Passo 2 (transação local na partição de B): creditar.' });
          if (fault === 'credit') {
            F.push({ from: 'pb', to: 'coord', label: 'falhou: conta bloqueada', kind: 'bad', fx: function () { SG.state = 'COMPENSANDO'; sagaEvent('CréditoFalhou', 'B', 0, 'bad'); }, text: 'Crédito falhou. A Saga entra em compensação, em ordem reversa.' });
            F.push({ from: 'coord', to: 'pa', label: 'compensar: estornar ' + brl(v), kind: 'warn', text: 'Compensação do passo 1: devolver o valor a A.' });
            F.push({ from: 'pa', to: 'coord', label: 'ok · A +' + v, kind: 'ok', fx: function () { SG.A += v; sagaEvent('A_Estornada', 'A', v, 'warn'); }, text: 'Estorno aplicado. O total do sistema voltou ao original.' });
            F.push({ fx: function () { SG.state = 'CANCELADA'; SG.cancelled++; sagaEvent('TransferênciaCancelada', 'coord', 0, 'warn'); }, text: 'Saga encerrada como CANCELADA (compensada).', kind: 'warn', wait: 300 });
          } else {
            F.push({ from: 'pb', to: 'coord', label: 'ok · B +' + v, kind: 'ok', fx: function () { SG.B += v; SG.state = 'CREDITADA'; sagaEvent('B_Creditada', 'B', v, 'ok'); }, text: 'B creditada.' });
            F.push({ fx: function () { SG.state = 'CONCLUÍDA'; SG.done++; sagaEvent('TransferênciaConcluída', 'coord', 0, 'ok'); }, text: 'Saga CONCLUÍDA.', kind: 'ok', wait: 300 });
          }
        } else {
          F.push({ from: 'api', to: 'pa', label: 'UPDATE A −' + v, text: 'Sem coordenação: a API faz duas escritas independentes. Primeiro debita A.' });
          if (fault === 'funds' && SG.A < v) {
            F.push({ from: 'pa', to: 'api', label: 'recusado', kind: 'bad', fx: function () { sagaEvent('DébitoRecusado', 'A', 0, 'bad'); }, text: 'Débito recusado; nada mudou.' });
            return enqueue(F);
          }
          F.push({ fx: function () { SG.A -= v; sagaEvent('A_Debitada', 'A', -v, 'ok'); }, text: 'A debitada.', kind: 'ok', wait: 300 });
          if (fault === 'crash') {
            F.push({ fx: function () { SG.lost += v; SG.crashed = true; }, from: 'api', to: 'api', label: '', text: 'A API cai entre as duas escritas. Ninguém lembra que faltava creditar B: ' + brl(v) + ' sumiram.', kind: 'bad', wait: 1100 });
            F.push({ fx: function () { SG.crashed = false; }, text: 'Sem log de saga, não há como retomar nem compensar.', kind: 'bad', wait: 300 });
            return enqueue(F);
          }
          F.push({ from: 'api', to: 'pb', label: 'UPDATE B +' + v, text: 'Depois tenta creditar B.' });
          if (fault === 'credit') {
            F.push({ from: 'pb', to: 'api', label: 'falhou', kind: 'bad', fx: function () { SG.lost += v; sagaEvent('CréditoFalhou', 'B', 0, 'bad'); }, text: 'O crédito falhou e não existe compensação: o dinheiro saiu de A e não chegou a B.' });
          } else {
            F.push({ from: 'pb', to: 'api', label: 'ok', kind: 'ok', fx: function () { SG.B += v; sagaEvent('B_Creditada', 'B', v, 'ok'); }, text: 'Funcionou — desta vez. Sem falhas, as duas escritas bastam.' });
          }
        }
        enqueue(F);
      }
      function replay() {
        var a = 500, b = 200;
        SG.events.forEach(function (e) { if (e.part === 'A') a += e.delta; if (e.part === 'B') b += e.delta; });
        SG.replay = { a: a, b: b, n: SG.events.length };
        render();
      }

      /* ---------- controles ---------- */
      function controlsHTML() {
        if (st.mode === 'pay') {
          return '<div class="card flat"><h4>Idempotência</h4><label class="check"><input type="checkbox" id="py-key"' + (st.useKey ? ' checked' : '') + '> Usar idempotency key (chave única por checkout)</label></div>' +
            '<div class="card flat"><h4>Falha no próximo pagamento</h4><div class="stack">' + Object.keys(FAULTS).map(function (k) {
              return '<label class="check"><input type="radio" name="py-fault" value="' + k + '"' + (st.fault === k ? ' checked' : '') + '> <span><span style="color:var(--text)">' + FAULTS[k].name + '</span><br><span class="small muted">' + FAULTS[k].desc + '</span></span></label>';
            }).join('') + '</div></div>' +
            '<div class="card flat"><label class="field">Valor: <span class="val">' + brl(st.amount) + '</span><input type="range" id="py-amt" min="10" max="500" step="10" value="' + st.amount + '"></label>' +
            '<div class="stack mt"><button class="btn primary" id="py-pay">Pagar ' + brl(st.amount) + '</button><button class="btn" id="py-recon">Rodar reconciliação</button></div>' +
            '<button class="btn ghost sm mt" id="py-reset">Reiniciar</button></div>';
        }
        return '<div class="card flat"><h4>Coordenação</h4><div class="tabs seg" id="sg-coord"><button data-c="1"' + (SG.coord ? ' class="active"' : '') + '>Saga</button><button data-c="0"' + (!SG.coord ? ' class="active"' : '') + '>Sem coordenação</button></div>' +
          '<p class="small muted mt">' + (SG.coord ? 'Cada passo é uma transação local registrada no log do coordenador; falhas disparam compensações em ordem reversa.' : 'Duas escritas soltas em partições diferentes — o que pode dar errado?') + '</p></div>' +
          '<div class="card flat"><h4>Falha na próxima transferência</h4><div class="stack">' + Object.keys(SAGA_FAULTS).map(function (k) {
            return '<label class="check"><input type="radio" name="sg-fault" value="' + k + '"' + (SG.fault === k ? ' checked' : '') + '> ' + SAGA_FAULTS[k] + '</label>';
          }).join('') + '</div></div>' +
          '<div class="card flat"><label class="field">Valor: <span class="val">' + brl(SG.amount) + '</span><input type="range" id="sg-amt" min="50" max="800" step="50" value="' + SG.amount + '"></label>' +
          '<div class="stack mt"><button class="btn primary" id="sg-go">Transferir A → B</button><button class="btn" id="sg-replay">Reconstruir saldos (replay dos eventos)</button></div>' +
          '<button class="btn ghost sm mt" id="sg-reset">Reiniciar</button></div>';
      }
      function bindControls() {
        var c = $('#py-ctl');
        c.innerHTML = controlsHTML();
        if (st.mode === 'pay') {
          $('#py-key').addEventListener('change', function (e) { st.useKey = e.target.checked; render(); });
          SD.$$('input[name="py-fault"]', c).forEach(function (r) { r.addEventListener('change', function (e) { st.fault = e.target.value; }); });
          $('#py-amt').addEventListener('input', function (e) { st.amount = +e.target.value; e.target.previousElementSibling.textContent = brl(st.amount); $('#py-pay').textContent = 'Pagar ' + brl(st.amount); });
          $('#py-pay').addEventListener('click', pay);
          $('#py-recon').addEventListener('click', reconcile);
          $('#py-reset').addEventListener('click', function () {
            stopAnim();
            st.orders = []; st.idem = {}; st.charges = []; st.ledger = []; st.txSeq = 0; st.chSeq = 0; st.ordSeq = 0; st.timeline = []; st.recon = null;
            render();
          });
        } else {
          $('#sg-coord').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || st.running) return; SG.coord = b.dataset.c === '1'; bindControls(); render(); });
          SD.$$('input[name="sg-fault"]', c).forEach(function (r) { r.addEventListener('change', function (e) { SG.fault = e.target.value; }); });
          $('#sg-amt').addEventListener('input', function (e) { SG.amount = +e.target.value; e.target.previousElementSibling.textContent = brl(SG.amount); });
          $('#sg-go').addEventListener('click', transfer);
          $('#sg-replay').addEventListener('click', replay);
          $('#sg-reset').addEventListener('click', function () {
            stopAnim();
            SG.A = 500; SG.B = 200; SG.events = []; SG.evSeq = 0; SG.state = null; SG.done = 0; SG.cancelled = 0; SG.lost = 0; SG.run = []; SG.replay = null; SG.trId = 0; SG.crashed = false;
            render();
          });
        }
      }

      /* ---------- render ---------- */
      function renderPay() {
        var keys = Object.keys(st.idem).length;
        var dupOrders = st.orders.filter(function (o) { return capturedFor(o.id).length > 1; }).length;
        var dupCount = st.orders.reduce(function (a, o) { return a + Math.max(0, capturedFor(o.id).length - 1); }, 0);
        var sumD = st.ledger.reduce(function (a, l) { return a + l.debit; }, 0);
        var sumC = st.ledger.reduce(function (a, l) { return a + l.credit; }, 0);
        var captured = st.charges.filter(function (c) { return c.status === 'capturada'; });
        var nodes = {
          client: { x: 80, y: 70, w: 140, h: 52, label: 'Cliente', sub: st.orders.length + ' checkout(s)', color: 'var(--c-edge)' },
          ps: { x: 330, y: 70, w: 170, h: 52, label: 'Payment Service', sub: st.useKey ? 'com idempotency key' : 'sem idempotency key', color: 'var(--c-compute)' },
          psp: { x: 600, y: 70, w: 150, h: 52, label: 'PSP', sub: captured.length + ' cobrança(s)', color: 'var(--c-other)', alert: dupCount > 0 },
          idem: { x: 330, y: 215, w: 170, h: 52, label: 'Chaves (UNIQUE)', sub: st.useKey ? keys + ' chave(s)' : 'desligado', color: 'var(--c-data)' },
          ledger: { x: 600, y: 215, w: 150, h: 52, label: 'Ledger', sub: 'Σ déb − Σ créd = ' + SD.fmt(sumD - sumC, 2), color: 'var(--c-data)' }
        };
        var edges = [['client', 'ps'], ['ps', 'psp'], ['ps', 'idem'], ['ps', 'ledger']];
        var A = st.active;
        var html = '<div class="kpis"><div class="kpi"><b>' + st.orders.length + '</b><small>checkouts (intenção de pagar)</small></div>' +
          '<div class="kpi"><b>' + captured.length + '</b><small>cobranças capturadas no PSP</small></div>' +
          '<div class="kpi ' + (dupCount ? 'bad' : 'ok') + '"><b>' + dupCount + '</b><small>cobranças duplicadas' + (dupOrders ? ' (' + dupOrders + ' pedido(s))' : '') + '</small></div>' +
          '<div class="kpi ' + (sumD === sumC ? 'ok' : 'bad') + '"><b>' + (sumD === sumC ? 'balanceado' : 'ERRO') + '</b><small>ledger: Σ débitos = Σ créditos</small></div></div>' +
          '<div id="py-svg">' + flowSVG(700, 260, nodes, edges, A && A.from !== A.to ? A : null, mk) + '</div>';
        html += '<h4 class="mt">Linha do tempo do último pagamento</h4><div class="log" style="max-height:none">' + (st.timeline.length ? st.timeline.map(function (t, i) {
          return '<div><span class="muted">' + SD.pad2(i + 1) + '</span>  <span class="' + (t.kind === 'bad' ? 'bad-text' : t.kind === 'warn' ? 'warn-text' : t.kind === 'ok' ? 'ok-text' : '') + '">' + SD.esc(t.text) + '</span></div>';
        }).join('') : '<div class="muted">Escolha uma falha e clique em Pagar.</div>') + '</div>';
        if (st.recon) {
          html += '<div class="callout ' + (st.recon.length ? 'warn' : 'ok') + ' small mt"><b>Reconciliação com o arquivo de liquidação do PSP:</b> ' + (st.recon.length ? '<ul style="margin:6px 0 0">' + st.recon.map(function (r) { return '<li>Pedido #' + r.o + ': ' + SD.esc(r.msg) + '</li>'; }).join('') + '</ul>' : 'nenhuma divergência — PSP e ledger batem.') + '</div>';
        }
        html += '<div class="grid mt" style="grid-template-columns:repeat(auto-fit, minmax(400px, 1fr))"><div><h4>PSP · cobranças</h4><div class="table-wrap"><table><tr><th>Cobrança</th><th>Pedido</th><th>Chave</th><th style="text-align:right">Valor</th><th>Status</th></tr>' +
          (st.charges.length ? st.charges.slice(-8).map(function (c) {
            var dup = c.status === 'capturada' && capturedFor(c.order).indexOf(c) > 0;
            return '<tr><td class="num">' + c.id + '</td><td class="num">#' + c.order + '</td><td class="num">' + SD.esc(c.key) + '</td><td class="num" style="white-space:nowrap;text-align:right">' + brl(c.amount) + '</td><td>' + (c.status === 'estornada' ? '<span class="pill warn">estornada</span>' : dup ? '<span class="pill bad">duplicada</span>' : '<span class="pill ok">capturada</span>') + '</td></tr>';
          }).join('') : '<tr><td colspan="5" class="muted">Nenhuma cobrança.</td></tr>') + '</table></div></div>' +
          '<div><h4>Ledger · dupla entrada</h4><div class="table-wrap"><table><tr><th>Tx</th><th>Conta</th><th style="text-align:right">Débito</th><th style="text-align:right">Crédito</th></tr>' +
          (st.ledger.length ? st.ledger.slice(-8).map(function (l) {
            return '<tr><td class="num">' + l.tx + (l.kind === 'estorno' ? ' <span class="small warn-text">estorno</span>' : '') + '</td><td>' + SD.esc(l.acct) + ' <span class="muted small">#' + l.order + '</span></td><td class="num" style="white-space:nowrap;text-align:right">' + (l.debit ? brl(l.debit) : '') + '</td><td class="num" style="white-space:nowrap;text-align:right">' + (l.credit ? brl(l.credit) : '') + '</td></tr>';
          }).join('') : '<tr><td colspan="4" class="muted">Sem lançamentos.</td></tr>') +
          '<tr><td colspan="2" style="color:var(--text);font-weight:600">Total</td><td class="num" style="white-space:nowrap;text-align:right;color:var(--text)">' + brl(sumD) + '</td><td class="num" style="white-space:nowrap;text-align:right;color:var(--text)">' + brl(sumC) + '</td></tr></table></div></div></div>' +
          '<div class="callout accent small mt"><b>Experimente:</b> desligue a idempotency key e escolha “Timeout após o PSP cobrar” ou “Clique duplo”: o PSP cobra duas vezes. O ledger continua balanceado — balanceamento não detecta duplicidade de negócio; quem pega é a <b>reconciliação</b>. Religue a chave e repita: a segunda tentativa devolve o resultado da primeira.</div>';
        return html;
      }
      function renderSaga() {
        var total = SG.A + SG.B;
        var ok = total === 700;
        var transit = SG.coord && (SG.state === 'DEBITADA' || SG.state === 'COMPENSANDO');
        var nodes = {
          api: { x: 90, y: 60, w: 130, h: 50, label: 'API', sub: SG.coord ? '' : 'escreve direto', color: 'var(--c-edge)', alert: !SG.coord && SG.crashed },
          coord: { x: 350, y: 60, w: 190, h: 50, label: SG.coord ? 'Coordenador (Saga)' : 'sem coordenador', sub: SG.coord ? (SG.crashed ? 'FORA DO AR' : 'log da saga') : '—', color: SG.coord ? 'var(--c-compute)' : 'var(--border-strong)', alert: SG.coord && SG.crashed },
          pa: { x: 200, y: 210, w: 180, h: 56, label: 'Partição 1 · conta A', sub: brl(SG.A), color: 'var(--c-data)' },
          pb: { x: 500, y: 210, w: 180, h: 56, label: 'Partição 2 · conta B', sub: brl(SG.B), color: 'var(--c-data)' }
        };
        var edges = SG.coord ? [['api', 'coord'], ['coord', 'pa'], ['coord', 'pb']] : [['api', 'pa'], ['api', 'pb']];
        var A = st.active;
        var states = ['INICIADA', 'DEBITADA', 'CREDITADA', 'CONCLUÍDA'];
        var comp = ['COMPENSANDO', 'CANCELADA'];
        function pill(s) {
          var cur = SG.state === s;
          var cls = cur ? (s === 'CONCLUÍDA' ? 'ok' : s === 'CANCELADA' || s === 'COMPENSANDO' ? 'warn' : 'accent') : '';
          return '<span class="pill ' + cls + '" style="' + (cur ? 'color:var(--text);border-color:var(--text-2)' : 'opacity:.55') + '">' + s + '</span>';
        }
        var html = '<div class="kpis"><div class="kpi"><b>' + brl(SG.A) + '</b><small>saldo de A</small></div><div class="kpi"><b>' + brl(SG.B) + '</b><small>saldo de B</small></div>' +
          '<div class="kpi ' + (ok ? 'ok' : transit ? 'warn' : 'bad') + '"><b>' + brl(total) + '</b><small>total no sistema ' + (ok ? '(invariante: R$ 700 ✓)' : transit ? '— ' + brl(700 - total) + ' em trânsito na saga' : '— deveria ser R$ 700') + '</small></div>' +
          '<div class="kpi"><b>' + SG.done + ' / ' + SG.cancelled + '</b><small>concluídas / canceladas</small></div></div>' +
          (SG.coord ? '<div class="row small" style="gap:6px;margin-bottom:10px"><span class="muted mono" style="font-size:11px">ESTADO DA SAGA</span>' + states.map(pill).join('<span class="muted">→</span>') + '<span class="muted" style="margin:0 4px">|</span>' + comp.map(pill).join('<span class="muted">→</span>') + '</div>' : '') +
          '<div id="sg-svg">' + flowSVG(700, 260, nodes, edges, A && A.from !== A.to ? A : null, mk) + '</div>';
        html += '<h4 class="mt">Linha do tempo de eventos (log append-only)</h4>' + timelineSVG();
        html += '<div class="grid c2 mt"><div><h4>Narração da última transferência</h4><div class="log" style="max-height:240px">' + (SG.run.length ? SG.run.map(function (t, i) {
          return '<div><span class="muted">' + SD.pad2(i + 1) + '</span>  <span class="' + (t.kind === 'bad' ? 'bad-text' : t.kind === 'warn' ? 'warn-text' : t.kind === 'ok' ? 'ok-text' : '') + '">' + SD.esc(t.text) + '</span></div>';
        }).join('') : '<div class="muted">Escolha uma falha e transfira.</div>') + '</div></div>' +
          '<div><h4>Event sourcing</h4>' + (SG.replay ? '<div class="callout ' + (SG.replay.a === SG.A && SG.replay.b === SG.B ? 'ok' : 'bad') + ' small" style="margin-top:0"><b>Replay de ' + SG.replay.n + ' eventos</b> a partir do estado inicial (A = R$ 500, B = R$ 200): A = ' + brl(SG.replay.a) + ', B = ' + brl(SG.replay.b) + (SG.replay.a === SG.A && SG.replay.b === SG.B ? ' — idêntico ao estado atual. O saldo é uma função determinística do log.' : ' — difere do estado atual!') + '</div>' : '<p class="small muted">O saldo é derivado dos eventos. Clique em “Reconstruir saldos” para refazê-lo do zero a partir do log.</p>') +
          (SG.lost ? '<div class="callout bad small"><b>' + brl(SG.lost) + ' desapareceram</b> em transferências sem coordenação: o débito aconteceu e o crédito não.</div>' : '') + '</div></div>' +
          '<div class="callout accent small mt"><b>Experimente:</b> “Crédito em B falha” com a Saga (compensação devolve o dinheiro) e depois sem coordenação (o total cai abaixo de R$ 700). Teste também “Coordenador cai após o débito”: com o log da saga ele retoma do ponto certo.</div>';
        return html;
      }
      function timelineSVG() {
        var ev = SG.events.slice(-8);
        if (!ev.length) return '<p class="small muted">Nenhum evento ainda.</p>';
        var W = 760, H = 140, step = (W - 60) / Math.max(1, ev.length - 1);
        var s = '<svg viewBox="0 0 ' + W + ' ' + H + '"><line x1="30" y1="40" x2="' + (W - 30) + '" y2="40" stroke="var(--border-strong)" stroke-width="1"/>';
        ev.forEach(function (e, i) {
          var x = ev.length === 1 ? 30 : 30 + i * step;
          var col = e.kind === 'bad' ? 'var(--bad)' : e.kind === 'warn' ? 'var(--warn)' : e.kind === 'ok' ? 'var(--ok)' : 'var(--accent)';
          var last = i === ev.length - 1;
          var anchor = i === 0 ? 'start' : last && ev.length > 1 ? 'end' : 'middle';
          // rótulos alternados em duas linhas para não se sobreporem
          var ly = i % 2 ? 100 : 66;
          s += '<line x1="' + x.toFixed(1) + '" y1="46" x2="' + x.toFixed(1) + '" y2="' + (ly - 12) + '" stroke="var(--border)" stroke-width="1"/>';
          s += '<circle cx="' + x.toFixed(1) + '" cy="40" r="' + (last ? 7 : 5.5) + '" fill="' + (last ? col : 'var(--surface)') + '" stroke="' + col + '" stroke-width="1.6"/>';
          s += '<text x="' + x.toFixed(1) + '" y="22" text-anchor="' + anchor + '" fill="var(--muted)" font-size="10" font-family="var(--mono)">#' + e.n + ' · T' + e.tr + '</text>';
          s += '<text x="' + x.toFixed(1) + '" y="' + ly + '" text-anchor="' + anchor + '" fill="var(--text)" font-size="10.5" font-weight="500">' + SD.esc(e.type) + '</text>';
          s += '<text x="' + x.toFixed(1) + '" y="' + (ly + 15) + '" text-anchor="' + anchor + '" fill="' + col + '" font-size="10" font-family="var(--mono)">' + (e.part === 'coord' ? 'coordenador' : 'partição ' + e.part) + (e.delta ? ' ' + (e.delta > 0 ? '+' : '−') + Math.abs(e.delta) : '') + '</text>';
        });
        s += '</svg>';
        return '<div style="overflow-x:auto">' + s + '</div>';
      }
      function render() {
        SD.$$('#py-tabs button', root).forEach(function (b) { b.classList.toggle('active', b.dataset.m === st.mode); });
        $('#py-stage').innerHTML = st.mode === 'pay' ? renderPay() : renderSaga();
        var go = $(st.mode === 'pay' ? '#py-pay' : '#sg-go');
        if (go) go.disabled = st.running;
        var rc = $('#py-recon');
        if (rc) rc.disabled = st.running;
      }

      $('#py-tabs').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b || b.dataset.m === st.mode) return;
        stopAnim();
        st.mode = b.dataset.m;
        bindControls();
        render();
      });
      bindControls();
      render();
      return function () { clearTimeout(timer); };
    }
  };
})();
