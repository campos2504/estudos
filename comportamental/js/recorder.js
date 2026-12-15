/* Gravação de áudio (MediaRecorder) e armazenamento das gravações em IndexedDB.
   BH.audio = { supported(), reason(), start(), save(id, blob, meta), get(id), remove(id), list(), clear() }
   BH.recorderUI(el, { id, label }) → { stop(): Promise, hasClip(), destroy() } */
(function () {
  'use strict';
  var BH = window.BH;
  var DB_NAME = 'bh-audio', STORE = 'clips';
  var dbPromise = null;

  function idbOK() { try { return !!window.indexedDB; } catch (e) { return false; } }
  function db() {
    if (!idbOK()) return Promise.reject(new Error('IndexedDB indisponível'));
    if (!dbPromise) {
      dbPromise = new Promise(function (resolve, reject) {
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore(STORE, { keyPath: 'id' }); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
      dbPromise.catch(function () { dbPromise = null; });
    }
    return dbPromise;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        var t = d.transaction(STORE, mode);
        var r = fn(t.objectStore(STORE));
        t.oncomplete = function () { resolve(r && 'result' in r ? r.result : undefined); };
        t.onerror = function () { reject(t.error); };
      });
    });
  }

  function pickMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    var opts = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < opts.length; i++) if (MediaRecorder.isTypeSupported(opts[i])) return opts[i];
    return '';
  }

  var audio = {
    supported: function () {
      return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext !== false);
    },
    reason: function () {
      if (window.isSecureContext === false) return 'A gravação exige HTTPS ou localhost. Abra o app por um servidor seguro.';
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'Este navegador não dá acesso ao microfone.';
      if (!window.MediaRecorder) return 'Este navegador não suporta gravação de áudio (MediaRecorder).';
      return '';
    },
    // Retorna { stop(): Promise<Blob>, cancel() }
    start: function () {
      return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var mime = pickMime();
        var rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        var chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.start(1000);
        function release() { stream.getTracks().forEach(function (t) { t.stop(); }); }
        return {
          stop: function () {
            return new Promise(function (resolve) {
              rec.onstop = function () { release(); resolve(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' })); };
              if (rec.state !== 'inactive') rec.stop(); else rec.onstop();
            });
          },
          cancel: function () { try { rec.stop(); } catch (e) { /* já parado */ } release(); }
        };
      });
    },
    save: function (id, blob, meta) { return tx('readwrite', function (s) { return s.put(Object.assign({ id: id, blob: blob, type: blob.type, size: blob.size, created: Date.now() }, meta || {})); }); },
    get: function (id) { return tx('readonly', function (s) { return s.get(id); }); },
    remove: function (id) { return tx('readwrite', function (s) { return s.delete(id); }); },
    list: function () { return tx('readonly', function (s) { return s.getAll(); }); },
    clear: function () { return tx('readwrite', function (s) { return s.clear(); }); }
  };
  BH.audio = audio;

  function errMessage(err) {
    var n = err && err.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return 'Permissão de microfone negada. Libere o acesso nas configurações do navegador para gravar.';
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Nenhum microfone encontrado neste dispositivo.';
    if (n === 'NotReadableError') return 'O microfone está em uso por outro aplicativo.';
    return 'Não foi possível acessar o microfone' + (err && err.message ? ' (' + err.message + ')' : '') + '.';
  }

  // Componente de gravação. Mostra estado, grava, salva no IndexedDB e permite ouvir.
  BH.recorderUI = function (el, opts) {
    opts = opts || {};
    var id = opts.id;
    var ctl = null, url = null, has = false, destroyed = false, startedAt = 0, iv = null;
    el.classList.add('rec');

    function setPlayer(blob) {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      has = true;
      el.querySelector('.rec-player').innerHTML = '<audio controls preload="metadata" src="' + url + '"></audio><button type="button" class="btn ghost sm rec-del">Apagar gravação</button>';
      el.querySelector('.rec-del').onclick = function () {
        audio.remove(id).catch(function () {});
        has = false;
        el.querySelector('.rec-player').innerHTML = '';
        if (opts.onChange) opts.onChange(false);
      };
    }
    function msg(text, kind) { var m = el.querySelector('.rec-msg'); m.textContent = text || ''; m.className = 'rec-msg small ' + (kind || 'muted'); }

    if (!audio.supported()) {
      el.innerHTML = '<div class="rec-head"><span class="eyebrow">Gravação</span></div><p class="rec-msg small muted">' + BH.esc(audio.reason()) + ' A prática continua normalmente sem gravação.</p>';
      return { stop: function () { return Promise.resolve(false); }, hasClip: function () { return false; }, destroy: function () {}, available: false };
    }

    el.innerHTML = '<div class="rec-head"><span class="eyebrow">Gravação' + (opts.label ? '<span class="sep">·</span>' + BH.esc(opts.label) : '') + '</span><span class="rec-time mono small"></span></div>' +
      '<div class="row"><button type="button" class="btn rec-btn"><span class="rec-dot"></span><span class="rec-lbl">Gravar resposta</span></button></div>' +
      '<p class="rec-msg small muted">O áudio fica salvo só neste navegador.</p><div class="rec-player"></div>';
    var btn = el.querySelector('.rec-btn'), lbl = el.querySelector('.rec-lbl'), time = el.querySelector('.rec-time');

    audio.get(id).then(function (r) { if (r && r.blob && !destroyed) setPlayer(r.blob); }).catch(function () {});

    function stopRec() {
      if (!ctl) return Promise.resolve(has);
      var c = ctl; ctl = null;
      clearInterval(iv); time.textContent = '';
      el.classList.remove('recording');
      lbl.textContent = 'Gravar de novo';
      return c.stop().then(function (blob) {
        if (!blob.size) { msg('Gravação vazia.', 'warn-text'); return false; }
        var dur = Math.round((Date.now() - startedAt) / 1000);
        return audio.save(id, blob, { dur: dur, label: opts.label || '' }).then(function () {
          if (!destroyed) { setPlayer(blob); msg('Gravação salva (' + BH.fmtTime(dur) + ').'); }
          if (opts.onChange) opts.onChange(true);
          return true;
        }, function () {
          if (!destroyed) { setPlayer(blob); msg('Gravação disponível só nesta tela: não foi possível salvar no navegador.', 'warn-text'); }
          return true;
        });
      });
    }

    var pending = 0, waitTimer = null;
    btn.onclick = function () {
      if (ctl) { stopRec(); return; }
      if (pending) {
        // Cancela um pedido de permissão que ficou sem resposta.
        pending = 0; clearTimeout(waitTimer);
        lbl.textContent = 'Gravar resposta';
        msg('Pedido de microfone cancelado. A prática continua sem gravação.', 'muted');
        return;
      }
      var ticket = pending = Date.now();
      lbl.textContent = 'Cancelar pedido';
      msg('Pedindo permissão de microfone. Responda ao aviso do navegador.');
      waitTimer = setTimeout(function () {
        if (pending === ticket && !destroyed) msg('Ainda sem resposta do pedido de microfone. Responda ao aviso do navegador ou cancele para seguir sem gravar.', 'warn-text');
      }, 6000);
      audio.start().then(function (c) {
        clearTimeout(waitTimer);
        if (destroyed || pending !== ticket) { c.cancel(); return; }
        pending = 0;
        ctl = c; startedAt = Date.now();
        el.classList.add('recording');
        lbl.textContent = 'Parar gravação';
        msg('Gravando.');
        iv = setInterval(function () { time.textContent = BH.fmtTime((Date.now() - startedAt) / 1000); }, 500);
        if (opts.onStart) opts.onStart();
      }, function (err) {
        clearTimeout(waitTimer);
        if (destroyed || pending !== ticket) return;
        pending = 0;
        lbl.textContent = 'Tentar de novo';
        msg(errMessage(err) + ' A prática continua sem gravação.', 'warn-text');
      });
    };

    return {
      stop: stopRec,
      hasClip: function () { return has; },
      recording: function () { return !!ctl; },
      available: true,
      destroy: function () {
        destroyed = true;
        clearInterval(iv); clearTimeout(waitTimer);
        if (ctl) { ctl.stop().then(function (blob) { if (blob.size) audio.save(id, blob, { label: opts.label || '' }).catch(function () {}); }); ctl = null; }
        if (url) setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }
    };
  };

  // Player sob demanda para listas (histórico).
  BH.mountClip = function (el, id) {
    audio.get(id).then(function (r) {
      if (!r || !r.blob) { el.innerHTML = '<span class="muted small">Gravação não encontrada neste navegador.</span>'; return; }
      var url = URL.createObjectURL(r.blob);
      el.innerHTML = '<audio controls preload="metadata" src="' + url + '"></audio>';
    }).catch(function () { el.innerHTML = '<span class="muted small">Gravações indisponíveis neste navegador.</span>'; });
  };
})();
