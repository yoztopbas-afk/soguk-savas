// V0.8.8: Oynanış günlüğü arayüzü (Kayıt ve ayarlar). Simülasyon tarafı: sim/playlog.js.
// Yayınlanan sayfada her Ocak bir önceki yılın kaydı sayfanın veri deposuna gönderilir ("playlog/<kampanya>-<yıl>").
// Depo yoksa (dosya olarak açılan oyun, oturum kapalı) hiçbir şey gönderilmez; metin kopyalanabilir ya da indirilebilir.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, PG = CW.PlayLog;
  U.plogSt = { db: null, last: null, err: null, busy: false };
  var dbp = null;
  var getDb = function () {
    if (dbp) return dbp;
    var cl = window.claude;
    if (!cl || typeof cl.use !== 'function') { U.plogSt.db = false; return (dbp = Promise.resolve(null)); }
    dbp = cl.use('db').then(function (db) { U.plogSt.db = !!db; return db; }, function () { U.plogSt.db = false; return null; });
    return dbp;
  };
  var clean = function (o) { return JSON.parse(JSON.stringify(o)); }; // undefined alanları at
  U.plogSend = function (s, years, quiet) {
    var P = PG.init(s); if (!P.on) return;
    getDb().then(function (db) {
      if (!db) { if (!quiet) U.toast('Veri deposu bu görünümde yok; günlüğü "Kopyala" ile gönderebilirsiniz.', 'bad'); return; }
      U.plogSt.busy = true;
      var meta = { ver: CW.VERSION, campaign: P.id, seed: s.seed, start: CW.dateStr(P.start), now: CW.dateStr(s.t), leader: CW.leader(s) ? CW.leader(s).name : '', at: Date.now(), years: P.yrs.map(function (x) { return x.y; }) };
      var jobs = [db.doc('playlog/' + P.id + '-meta').set(clean(meta))];
      years.forEach(function (y) { var d = PG.yearDoc(s, y); d.at = Date.now(); if (d.summary || d.decisions.length || d.actions.length) jobs.push(db.doc('playlog/' + P.id + '-' + y).set(clean(d))); });
      return Promise.all(jobs).then(function () {
        U.plogSt.busy = false; U.plogSt.err = null; U.plogSt.last = CW.dateStr(s.t); P.sent = Math.max(P.sent, years.length ? Math.max.apply(null, years) : P.sent);
        if (!quiet) U.toast('Günlük gönderildi (' + years.join(', ') + ')', 'good');
      });
    }).catch(function (e) { U.plogSt.busy = false; U.plogSt.err = String(e && e.message || e).slice(0, 120); if (!quiet) U.toast('Günlük gönderilemedi', 'bad'); });
  };
  // Her Ocak: biten yılı gönder (sessiz)
  U.hook('postAdvance', function () {
    var s = U.s; if (!s || !s.plog || !s.plog.on || CW.monthOf(s.t) !== 0) return;
    var y = CW.year(s.t) - 1; if (y <= s.plog.sent) return;
    var ys = []; for (var k = Math.max(CW.year(s.plog.start), s.plog.sent + 1); k <= y; k++) ys.push(k);
    U.plogSend(s, ys.slice(-5), true);
  });
  U.hook('start', function () { getDb(); });
  U.plogBlock = function (s) {
    var P = PG.init(s), st = U.plogSt;
    var where = st.db === true ? 'Yayınlanan sayfanın veri deposuna, her Ocak otomatik gönderiliyor' + (st.last ? ' (son gönderim: ' + E(st.last) + ')' : '') + '.' : st.db === false ? 'Bu görünümde veri deposu yok; günlük yalnızca bu kayıtta tutuluyor. Kopyalayıp geliştiriciye iletebilirsiniz.' : 'Veri deposu kontrol ediliyor.';
    return '<h3>Oynanış günlüğü</h3><p class="small">Denge ayarını gerçek oynanışa göre yapmak için: yaptığınız eylemler, karar dosyalarındaki seçimleriniz ve her yılın özeti (GSYH, memnuniyet, parti desteği, bütçe, plan, savaşlar…). Kişisel bilgi yok. ' + where + (st.err ? ' <span class="neg">Hata: ' + E(st.err) + '</span>' : '') + '</p>' +
      '<p class="small muted">Günlük: ' + P.yrs.length + ' yıl özeti, ' + P.acts.length + ' eylem · kampanya ' + E(P.id) + '</p>' +
      '<div class="row">' + U.btn(P.on ? 'Günlüğü kapat' : 'Günlüğü aç', 'plogToggle', null, null, 'sm sec') +
      U.btn('Şimdi gönder', 'plogSend', null, !P.on ? 'Günlük kapalı' : st.db === false ? 'Veri deposu yok' : null, 'sm sec') +
      U.btn('Kopyala', 'plogCopy', null, null, 'sm sec') + U.btn('İndir', 'plogSave', null, null, 'sm sec') + '</div>';
  };
  H.plogToggle = function () { var P = PG.init(U.s); P.on = !P.on; U.toast(P.on ? 'Oynanış günlüğü açık' : 'Oynanış günlüğü kapalı'); U.render(); };
  H.plogSend = function () { var s = U.s, P = PG.init(s), ys = []; for (var k = CW.year(P.start); k <= CW.year(s.t); k++) ys.push(k); U.plogSend(s, ys.slice(-12), false); setTimeout(U.render, 1500); };
  H.plogCopy = function () { U.copyText(PG.text(U.s), 'Oynanış günlüğü'); };
  H.plogSave = function () { U.saveFile('oynanis-gunlugu-' + CW.year(U.s.t) + '.txt', PG.text(U.s), 'text/plain'); };
})();
