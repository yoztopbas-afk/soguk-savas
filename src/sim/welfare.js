// V0.11.3: refah karşılaştırması ve refah zaferi (CW.Welfare).
// İki süper güç aynı kalemlerle ve aynı ağırlıklarla puanlanır; ideolojik reform koşul değildir (özgürlük yalnız küçük bir kalemdir).
// Blok kıyası: kişi başı gelirimiz uydularımızın ortalamasının üstünde olmalı. Yalnız okur; 12 aylık ortalama s.vic.wf'te durur. Rastgelelik yok.
(function () {
  'use strict';
  var W = CW.Welfare = {}, T = function () { return CW.TUNE.welfare; };
  W.ITEMS = [['live', 'Gelir (savunma çıkınca halka kalan)'], ['shelf', 'Dolu raflar'], ['serv', 'Konut, sağlık, eğitim ve iş güvencesi'], ['calm', 'Fiyat istikrarı ve huzur'], ['mood', 'Halkın hoşnutluğu'], ['free', 'Kişisel özgürlükler']];
  // Kalemlerin 0–1 karşılığı; gelirde ABD = 1 (bizimki en çok 1,2)
  W.TOP = 1.2;
  W.su = function (s) {
    var e = s.econ, u = s.us, q = CW.Society.quality(s).r, L = s.laws;
    return {
      live: CW.clamp(CW.Economy.catchNow(s) * (1 - e.policy.defense) / (1 - u.defense), 0, W.TOP), shelf: CW.clamp(1 - (e.shortage || 0), 0, 1),
      serv: CW.clamp((q.hous + q.serv) / 2 / T().full + CW.Reform.pain(s) / 100, 0, 1),
      calm: CW.clamp(1 - 3 * Math.max(0, (e.inflAvg || 0) - 0.02) - (s.unrest || 0) / 50, 0, 1), mood: CW.clamp(s.satisfaction / 100, 0, 1),
      free: CW.clamp((CW.Reform.free(L) + L.security + L.religion) / 27, 0, 1)
    };
  };
  W.us = function (s) {
    var u = s.us, ref = s.usc && s.usc.outcome === 'reform';
    return {
      live: 1, shelf: 1, serv: CW.clamp(T().usServ + (u.reformCivil ? 0.05 : 0) + (ref ? 0.15 : 0) - CW.clamp((u.unemp - 0.045) * 4, 0, 0.25), 0, 1),
      calm: CW.clamp(1 - 3 * Math.max(0, u.infl - 0.02) - 2 * u.unrest, 0, 1), mood: CW.clamp(0.55 + (u.approval - 0.5) * 0.5 - u.unrest, 0, 1), free: 0.9
    };
  };
  W.score = function (x) { return CW.sum(W.ITEMS, function (i) { return x[i[0]] * T().w[i[0]]; }); };
  W.pc = function (s) { return s.econ.gdp * 3.8 / Math.max(50, CW.Economy.pop(s)); };
  W.bloc = function (s) { var g = 0, p = 0; Object.values(s.countries).forEach(function (c) { if (c.alive && c.suStatus === 'satellite') { g += c.gdp; p += c.pop; } }); return p ? g / p : 0; };
  W.now = function (s) { var a = W.su(s), b = W.us(s), bl = W.bloc(s); return { a: a, b: b, su: W.score(a), us: W.score(b), sat: s.satisfaction, bloc: bl ? W.pc(s) / bl : 0 }; };
  W.month = function (s) {
    var n = W.now(s), G = s.vic; G.wfH = (G.wfH || []).concat([[CW.round(n.su - n.us, 2), CW.round(n.sat, 1)]]).slice(-12);
    G.wf = { d: CW.round(CW.sum(G.wfH, function (x) { return x[0]; }) / G.wfH.length, 2), sat: CW.round(CW.sum(G.wfH, function (x) { return x[1]; }) / G.wfH.length, 1) };
  };
  W.conds = function (s) {
    var n = W.now(s), g = s.vic && s.vic.wf || { d: n.su - n.us, sat: n.sat };
    return [
      [g.d > 0, 'refah puanımız ABD\'nin ' + CW.fmt(Math.max(0.1, -g.d), 1) + ' puan gerisinde (12 aylık ortalama)'],
      [g.sat >= T().sat, 'memnuniyet ' + CW.fmt(g.sat, 1) + ' (en az ' + T().sat + ')'],
      [!n.bloc || n.bloc >= 1, 'kişi başı gelirimiz uydularımızın ortalamasının altında (%' + CW.fmt(n.bloc * 100) + ')']
    ];
  };
  W.ok = function (s) { return W.conds(s).every(function (c) { return c[0]; }); };
  W.prog = function (s) { var n = W.now(s), g = s.vic && s.vic.wf || { d: n.su - n.us, sat: n.sat }; return CW.clamp(1 + g.d / 40, 0, 1) * CW.clamp(g.sat / T().sat, 0, 1) * (n.bloc ? CW.clamp(n.bloc, 0, 1) : 1); };
  // Ekran: kalem kalem iki taraf (ağırlıklı puan)
  W.view = function (s) { var n = W.now(s); return { rows: W.ITEMS.map(function (i) { var w = T().w[i[0]]; return { name: i[1], su: n.a[i[0]] * w, us: n.b[i[0]] * w, max: w }; }), su: n.su, us: n.us, bloc: n.bloc, live: CW.round(T().w.live * W.TOP, 1) }; };
})();
