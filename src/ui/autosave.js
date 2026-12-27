// V0.11.2: otomatik kayıt. Son iki kampanyanın son hâli tarayıcıda (IndexedDB, olmazsa localStorage) tutulur; elle alınan yuvalara dokunmaz.
// Ne zaman: her ay ilerleyince, sekme arkaya geçince ve kararlardan sonra (30 saniyede bir, değişiklik varsa). Oyun durumunu değiştirmez.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, A = U.Auto = { ok: null, list: [] }, KEY = 'sogukSavas.oto', db = null, last = '', at = 0, busy = false;
  var idb = function (cb) {
    if (db) return cb(db); var rq; try { rq = indexedDB.open('sogukSavas', 1); } catch (e) { return cb(null); }
    rq.onupgradeneeded = function () { rq.result.createObjectStore('oto'); }; rq.onsuccess = function () { db = rq.result; cb(db); }; rq.onerror = rq.onblocked = function () { cb(null); };
  };
  var ls = { get: function () { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }, put: function (L) { try { localStorage.setItem(KEY, JSON.stringify(L.slice(0, 1))); return true; } catch (e) { return false; } } };
  A.read = function (cb) {
    idb(function (d) {
      if (!d) return cb(ls.get()); var q; try { q = d.transaction('oto').objectStore('oto').get('liste'); } catch (e) { return cb(ls.get()); }
      q.onsuccess = function () { cb(q.result && q.result.length ? q.result : ls.get()); }; q.onerror = function () { cb(ls.get()); };
    });
  };
  A.write = function (L, cb) {
    idb(function (d) {
      var alt = function () { cb(ls.put(L)); }; if (!d) return alt(); var t; try { t = d.transaction('oto', 'readwrite'); t.objectStore('oto').put(L, 'liste'); } catch (e) { return alt(); }
      t.oncomplete = function () { cb(true); }; t.onerror = t.onabort = alt;
    });
  };
  var idOf = function (s) { return s.plog && s.plog.id || 't' + s.seed; }, mark = function (s) { return idOf(s) + '|' + s.t + '|' + s.day + '|' + s.uid + '|' + s.rng + '|' + s.decisions.length + '|' + JSON.stringify(s.econ.policy); };
  // force: aralığa bakmadan kaydet (ay sonu ve sekme arkaya geçerken)
  A.save = function (force) {
    var s = U.s; if (!s || s.phase !== 'play' || busy || $on('start')) return; var m = mark(s); if (m === last || !force && Date.now() - at < 30000) return;
    var rec = { id: idOf(s), d: CW.dayStr(s.t, s.day), who: CW.leader(s).name, at: Date.now(), txt: CW.Save.serialize(s) }; busy = true;
    A.read(function (L) { L = [rec].concat(L.filter(function (x) { return x.id !== rec.id; })).slice(0, 2); A.write(L, function (ok) { busy = false; if (ok) { last = m; at = Date.now(); A.list = L; } if (A.ok === null && !ok) U.toast('Bu tarayıcıda otomatik kayıt çalışmıyor. Oyununuzu Kayıt ve ayarlar ekranından dosyaya aktarın.', 'bad'); A.ok = ok; }); });
  };
  var $on = function (id) { var e = document.getElementById(id); return !!e && e.classList.contains('open'); };
  H.autoLoad = function (el) {
    var x = A.list.filter(function (r) { return r.id === el.dataset.v; })[0]; if (!x) return U.toast('Otomatik kayıt bulunamadı', 'bad'); var r = CW.Save.deserialize(x.txt); if (!r.ok) return U.toast(r.msg, 'bad');
    U.stopAuto(); U.setState(r.state); document.getElementById('start').classList.remove('open'); U.toast('Kaldığınız yerden: ' + x.d, 'good'); U.checkDecisions();
  };
  var btns = function () { return A.list.map(function (x, i) { return '<button class="tbtn' + (i ? '' : ' primary') + '" data-a="autoLoad" data-v="' + E(x.id) + '" style="height:auto;min-height:40px;padding:6px 16px;white-space:normal">' + (i ? 'Önceki oyun: ' : 'Kaldığın yerden devam et: ') + E(x.d + ' · ' + x.who) + '</button>'; }).join(' '); };
  U.autoBlock = function () { return '<div class="card row small"><b>Otomatik kayıt</b><span>' + (A.ok === false ? 'Bu tarayıcıda çalışmıyor. Oyununuzu dosyaya aktarın.' : A.list.length ? 'Son kayıt: ' + E(A.list[0].d) + '. Oyun her ay ve siz başka uygulamaya geçince kendini kaydeder.' : 'Oyun her ay ve siz başka uygulamaya geçince kendini kaydeder.') + '</span></div>'; };
  U.hook('start', function () { A.read(function (L) { A.list = L; var b = document.querySelector('#start .subtitle'); if (!L.length || !b || document.getElementById('otoRow')) return; b.insertAdjacentHTML('afterend', '<div class="row" id="otoRow" style="margin:12px 0;flex-wrap:wrap">' + btns() + '</div>'); }); });
  U.hook('postAdvance', function () { A.save(!U.auto); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') A.save(true); });
  window.addEventListener('pagehide', function () { A.save(true); });
  setInterval(function () { if (document.visibilityState !== 'hidden') A.save(false); }, 10000);
})();
