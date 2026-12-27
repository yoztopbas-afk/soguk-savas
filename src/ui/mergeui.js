// V0.11.4 Parça 3: cumhuriyet dosyasında "Rusya'ya bağlamak" bölümü. Süre, olasılık ve bedel düğmeden önce yazar.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, Me = CW.Merge, yil = function (m) { return m < 24 ? m + ' ay' : '~' + CW.fmt(m / 12) + ' yıl'; };
  U.mergeBlock = function (s, r) {
    if (r.status !== 'member' || /^R_/.test(r.id)) return ''; var h = '<h3>Rusya\'ya bağlamak</h3><div id="repMerge">', x = r.rus;
    if (Me.done(r)) return h + '<p class="small">' + CW.dateStr(x.t) + ' tarihinde ' + (x.how === 'ikna' ? 'kendi isteğiyle' : 'zorla') + ' bağlandı. Ayrılma hakkı yok; ulusal kimlik sürüyor.' + (x.how === 'dayat' ? ' KGB tahmini: gizli milliyetçilik <b>' + Me.word(x.hid || 0) + '</b>, denetim ya da yasalar gevşerse açığa çıkar.' : ' Ulusal hareket her yıl biraz azalıyor.') + '</p>' + U.btn('Statüsünü geri ver', 'repRusBack', { id: r.id }, null, 'sec') + '</div>';
    if (x) { var v = Me.speed(r), q0 = Me.quote(s, Object.assign({}, r, { rus: undefined }), x.how); return h + '<p class="small"><b>' + (x.how === 'ikna' ? 'İkna' : 'Dayatma') + ' sürüyor:</b> %' + CW.fmt(Math.min(100, x.pr / x.need * 100)) + '. ' + (x.how === 'ikna' && !v ? '<span class="neg">Durdu: ' + q0.stop + '.</span>' : 'Kalan ' + yil(Math.max(1, Math.ceil((x.need - x.pr) / (x.how === 'ikna' ? v : 1)))) + '.') + ' Bugünkü koşullarla kabul olasılığı %' + CW.fmt(q0.p * 100) + '.</p>' + U.btn('Süreci durdur', 'repRusStop', { id: r.id }, null, 'sec') + '</div>'; }
    var Z = Me.hard(s, r); h += '<p class="small">Zorluk: <b>' + Z.ad + '</b> (' + CW.fmt(Z.v) + '/100) — ' + Z.parts.map(function (p) { return E(p[0]) + ' ' + (p[1] > 0 ? '+' : '−') + CW.fmt(Math.abs(p[1])); }).join(', ') + '. Kazancı: ayrılma hakkı kalkar, merkez güçlenir.</p>';
    ['ikna', 'dayat'].forEach(function (k) { var q = Me.quote(s, r, k), why = q.why || (k === 'ikna' && q.stop ? 'Şimdi başlatılamaz: ' + q.stop : null); h += '<div class="card small"><b>' + (k === 'ikna' ? 'İkna' : 'Dayatma') + '</b> · ' + yil(q.ay) + ' · olasılık %' + CW.fmt(q.p * 100) + '<br>' + E(q.txt) + '<div class="row" style="margin-top:4px">' + U.btn(k === 'ikna' ? 'İknayı başlat' : 'Dayat', 'repRus', { id: r.id, v: k }, why, k === 'dayat' ? 'danger' : '') + '</div></div>'; });
    return h + '</div>';
  };
  H.repRus = function (el) {
    var id = el.dataset.id, k = el.dataset.v, r = U.s.reps[id], q;
    if (k === 'dayat') { q = Me.quote(U.s, r, k); if (!U.conf(CW.ek(r.name, 'in') + ' statüsü zorla kaldırılsın mı? Olasılık %' + CW.fmt(q.p * 100) + '. ' + q.txt)) return; }
    U.res(Me.start(U.s, id, k));
  };
  H.repRusStop = function (el) { U.res(Me.stop(U.s, el.dataset.id)); };
  H.repRusBack = function (el) { U.res(Me.back(U.s, el.dataset.id)); };
})();
