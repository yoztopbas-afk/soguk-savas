// V0.8.8: Oynanış günlüğü (CW.PlayLog). Yalnızca kayıt tutar: RNG'ye, CW.uid'ye, oyun geçmişine ve oyunun gidişatına dokunmaz.
//  - Oyuncunun arayüzden yaptığı eylemler (U.res üzerinden gelen sonuçlar): s.plog.acts
//  - Her Ocak bir önceki yılın özeti: s.plog.yrs
//  - Karar dosyalarındaki seçimler zaten oyun geçmişinde ("… — karar: …"); günlük metni onları oradan alır.
// Amaç: gerçek oynanışa göre denge ayarı. Günlük kapatılabilir (s.plog.on). Yayınlanan sayfada yıl özetleri sayfanın
// veri deposuna gönderilir (ui/playlogui.js); depo yoksa metin kopyalanabilir.
(function () {
  'use strict';
  var PG = CW.PlayLog = {};
  PG.MAX_ACTS = 2500;
  var r1 = function (x) { return Math.round(x * 10) / 10; }, r2 = function (x) { return Math.round(x * 100) / 100; };
  PG.fresh = function (s) {
    var h = 0, k = String(s.seed || 0) + '|' + (s.leaders && s.leaders[0] ? s.leaders[0].name : '') + '|' + s.t;
    for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return { id: 'c' + h.toString(36) + '-' + String(s.seed || 0), on: true, start: s.t, yrs: [], acts: [], sent: -1 };
  };
  PG.init = function (s) { if (!s.plog || typeof s.plog !== 'object') s.plog = PG.fresh(s); return s.plog; };
  PG.summary = function (s) {
    var e = s.econ, P = CW.Turn.power ? CW.Turn.power(s) : null, us = s.us || {}, L = CW.leader(s), sc = CW.Legacy ? CW.Legacy.score(s) : null, pl = s.plan && s.plan.cur && CW.Plan ? CW.Plan.progress(s, s.plan.cur) : null;
    return {
      y: CW.year(s.t) - 1, t: s.t, leader: L ? L.name : '', gdp: r1(e.gdp), growth: r2(e.growth * 100), ls: r2(e.ls), sat: r1(s.satisfaction), party: r1(s.partySupport), control: r1(s.control),
      unrest: r1(s.unrest || 0), dissent: r1(s.dissent || 0), food: r2(e.foodBal), energy: r2(e.energyBal), shortage: r2(e.shortage), budget: r1(e.budget ? e.budget.bal : 0), reserves: r1(e.reserves), extDebt: r1(e.extDebt || 0),
      inv: CW.deep(e.inv), defense: r2((e.policy.defense || 0) * 100), power: P ? r2(P.ratio) : null, allies: CW.Turn.statLine(s).allies,
      wars: s.wars.filter(function (w) { return w.active && (w.suSide || w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); }).length,
      plan: pl ? { n: s.plan.cur.n, F: r2(pl.F), amb: s.plan.cur.amb, orient: s.plan.cur.orient } : null, legacy: sc ? sc.total : null, usPres: us.presName || ''
    };
  };
  // Oyuncu eylemi (arayüzden): a = eylem adı, r = sonuç
  PG.action = function (s, a, r, det) {
    var P = PG.init(s); if (!P.on || !r) return;
    P.acts.push({ t: s.t, d: s.day || 1, a: String(a || '').slice(0, 24), ok: r.ok ? 1 : 0, m: String(r.msg || '').slice(0, 160), x: det ? String(det).slice(0, 60) : undefined });
    if (P.acts.length > PG.MAX_ACTS) P.acts.splice(0, P.acts.length - PG.MAX_ACTS);
  };
  // Aylık kapanıştan (yalnızca Ocak'ta iş yapar)
  PG.month = function (s) {
    var P = PG.init(s); if (!P.on || CW.monthOf(s.t) !== 0 || s.t <= P.start) return;
    P.yrs.push(PG.summary(s));
  };
  PG.end = function (s, kind) { var P = PG.init(s); P.acts.push({ t: s.t, d: s.day || 1, a: 'son', ok: 1, m: 'Kampanya sonu: ' + kind }); };

  // Bir yılın kaydı (veri deposu ve metin için)
  PG.decisionsOf = function (s, y) {
    var a = CW.Plan ? CW.Plan.tJan(y) : 12 * (y - 1953) - 2, b = a + 12;
    return s.history.filter(function (h) { return h.t >= a && h.t < b && / — karar: /.test(h.text); }).map(function (h) { return { t: h.t, x: h.text.slice(0, 200) }; });
  };
  PG.yearDoc = function (s, y) {
    var P = PG.init(s), a = CW.Plan ? CW.Plan.tJan(y) : 12 * (y - 1953) - 2, b = a + 12;
    return { ver: CW.VERSION || '', campaign: P.id, year: y, summary: P.yrs.filter(function (x) { return x.y === y; })[0] || null,
      decisions: PG.decisionsOf(s, y), actions: P.acts.filter(function (x) { return x.t >= a && x.t < b; }) };
  };
  PG.text = function (s) {
    var P = PG.init(s), out = [], y0 = CW.year(P.start), y1 = CW.year(s.t);
    out.push('Soğuk Savaş oynanış günlüğü · sürüm ' + (CW.VERSION || '') + ' · kampanya ' + P.id + ' · tohum ' + s.seed);
    out.push('Başlangıç: ' + CW.dateStr(P.start) + ' · şu an: ' + CW.dateStr(s.t) + ' · lider: ' + (CW.leader(s) ? CW.leader(s).name : ''));
    for (var y = y0; y <= y1; y++) {
      var d = PG.yearDoc(s, y); if (!d.summary && !d.decisions.length && !d.actions.length) continue;
      out.push('', '== ' + y + ' ==');
      var m = d.summary;
      if (m) out.push('Özet (Ocak ' + (y + 1) + '): lider ' + m.leader + ' · GSYH ' + m.gdp + ' (büyüme %' + m.growth + ') · memnuniyet ' + m.sat + ' · parti ' + m.party + ' · kontrol ' + m.control + ' · gıda ' + m.food + ' · kıtlık ' + m.shortage + ' · bütçe ' + m.budget + ' · döviz ' + m.reserves + ' · dış borç ' + m.extDebt + ' · savunma %' + m.defense + ' · güç ' + m.power + ' · müttefik ' + m.allies + ' · savaş ' + m.wars + (m.plan ? ' · plan ' + m.plan.n + '. %' + Math.round(m.plan.F * 100) : '') + (m.legacy !== null ? ' · karne ' + m.legacy : ''));
      d.decisions.forEach(function (x) { out.push('  [' + CW.dateStr(x.t) + '] ' + x.x); });
      d.actions.forEach(function (x) { out.push('  (' + CW.dateStr(x.t) + ' ' + x.d + '. gün) ' + x.a + (x.ok ? '' : ' [olmadı]') + ': ' + x.m); });
    }
    return out.join('\n');
  };
})();
