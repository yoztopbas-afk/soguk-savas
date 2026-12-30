// V0.10: rutin dosyaların bakanlığa devri (CW.Routine).
// Oyuncu aynı rutin dosyaya art arda aynı cevabı verince, bundan sonra bakanlığın öyle yanıtlamasını isteyebilir.
// Devir yalnız oyuncunun açık isteğiyle başlar, her an geri alınır. Seçenek uygulanamıyorsa ya da döviz payını aşıyorsa dosya yine oyuncuya gelir.
// Kritik dosyalar devredilemez. Rastgelelik kullanmaz. Durum: s.rout = { k: {ev: {a, n}}, on: {ev: {a, since, n}}, log: [] }.
(function () {
  'use strict';
  var R = CW.Routine = {};
  // Devredilebilen dosyalar: kurum ve (varsa) döviz maliyeti
  R.EV = {
    rival_dossier: { who: 'Dışişleri', cost: function (s, x) { return CW.sum((x.ids || []).filter(function (id) { return s.countries[id]; }), function (id) { return CW.Influence.counterCost(s.countries[id], s); }); } },
    rival_offer: { who: 'Dışişleri', cost: function (s, x) { return s.countries[x.cid] ? CW.Influence.counterCost(s.countries[x.cid], s) : 0; } },
    republic_demand: { who: 'Parti Sekreterliği' },
    // Askerî ve siyasi yükümlülük içeren anlaşma devredilse de oyuncuya gelir
    treaty_renew: { who: 'Dışişleri', keep: function (s, x) { return CW.Renew.strategic(s, x) ? 'askerî ya da siyasi yükümlülük içeriyor' : null; } }
  };
  var st = function (s) { if (!s.rout || typeof s.rout !== 'object') s.rout = { k: {}, on: {}, log: [] }; return s.rout; };
  // Sayılar ve parantezler dosyadan dosyaya değişir; aynı cevabı bunlar olmadan tanırız
  R.key = function (t) { return String(t).replace(/\([^)]*\)/g, '').replace(/[\d.,]+/g, '').replace(/\s+/g, ' ').trim(); };
  R.seen = function (s, dec, text) { if (!R.EV[dec.ev] || dec.critical) return; var K = st(s).k, a = R.key(text), o = K[dec.ev]; K[dec.ev] = o && o.a === a ? { a: a, n: o.n + 1 } : { a: a, n: 1 }; };
  // Bu dosya devredilebilir mi? (aynı cevap en az iki kez verildiyse)
  R.offer = function (s, dec) { var o = s.rout && s.rout.k && s.rout.k[dec.ev]; return R.EV[dec.ev] && !dec.critical && o && o.n >= CW.TUNE.rout.same && !(s.rout.on || {})[dec.ev] ? { a: o.a, n: o.n, who: R.EV[dec.ev].who } : null; };
  R.delegate = function (s, ev) {
    var o = s.rout && s.rout.k && s.rout.k[ev]; if (!R.EV[ev] || !o || o.n < CW.TUNE.rout.same) return CW.fail('Bu dosya henüz devredilemez');
    st(s).on[ev] = { a: o.a, since: s.t, n: 0 }; return CW.ok(R.EV[ev].who + ' bundan sonra bu dosyayı aynı cevapla kapatacak: ' + o.a);
  };
  R.recall = function (s, ev) { if (!s.rout || !s.rout.on || !s.rout.on[ev]) return CW.fail('Bu dosya devredilmemiş'); delete s.rout.on[ev]; delete s.rout.k[ev]; return CW.ok('Dosya yeniden size gelecek'); };
  R.month = function (s) {
    var on = s.rout && s.rout.on; if (!on || !Object.keys(on).length) return;
    s.decisions.filter(function (d) { return d.kind === 'event' && !d.critical && !d.kept && on[d.ev]; }).forEach(function (d) {
      var o = on[d.ev], opts = CW.Events.options(s, d), i = -1; opts.forEach(function (x, j) { if (i < 0 && R.key(x.t) === o.a) i = j; });
      var spends = i >= 0 && /karşı teklif/i.test(opts[i].t) && !/ayrı değerlendir/.test(opts[i].t), c = spends && R.EV[d.ev].cost ? R.EV[d.ev].cost(s, d.ctx || {}) : 0;
      var held = R.EV[d.ev].keep ? R.EV[d.ev].keep(s, d.ctx || {}) : null;
      var why = held ? held : i < 0 ? 'verdiğiniz cevap bu dosyada yok' : opts[i].why ? opts[i].why : c > s.econ.reserves * CW.TUNE.rout.cap ? 'tutar döviz rezervinin %' + CW.ek(CW.fmt(CW.TUNE.rout.cap * 100), 'sini') + ' aşıyor' : null;
      var log = function (t) { s.rout.log.unshift({ t: s.t, txt: t }); if (s.rout.log.length > 12) s.rout.log.length = 12; };
      if (why) { d.kept = 1; log(d.title + ': size bırakıldı (' + why + ')'); return; }
      if (!CW.Events.choose(s, d.id, i).ok) return;
      o.n++; s.notes = s.notes.filter(function (n) { return n.link !== 'decision:' + d.id; }); log(d.title + ': ' + opts[i].t);
    });
  };
  R.view = function (s) { var r = s.rout; if (!r) return { list: [], log: [] }; return { list: Object.keys(r.on || {}).map(function (ev) { return { ev: ev, title: CW.Events.DEFS[ev].title, who: R.EV[ev].who, a: r.on[ev].a, n: r.on[ev].n, since: r.on[ev].since }; }), log: r.log || [] }; };
})();
