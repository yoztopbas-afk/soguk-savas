// V0.12.1: makine bağımlılığı (CW.Mach). Bir ülkenin fabrikalarındaki makine ve yedek parça kimden geliyor: bizden, ABD'den, üçüncü güç merkezinden ya da kendinden.
// Pay; statü, ticaret anlaşması, çalışan tesisler, makine ihracatımız (takım tezgâhı) ve satıcının sanayi düzeyinden hesaplanır, yavaş değişir.
// Sovyet makinesine bağlı ortağın ihtiyacı ve kalma ihtimali artar, BM'de bizi destekleme eğilimi büyür. Daha iyi ya da ucuz satıcı çıkınca pay düşer.
// Durum: s.mach, ülke başına { su, us, th: { tedarikçi: pay } }; 0–1 arası, kalanı kendi üretimi. V0.12.3: üçüncü ülkenin payı kimin makinesiyse onda kalır; güç merkezi sönse de başkasına geçmez, yavaşça azalır. Kayıt yoksa bugünkü hedef okunur; okuma durumu değiştirmez. Katsayılar CW.TUNE.mach.
(function () {
  'use strict';
  var M = CW.Mach = {}, L = CW.Loop;
  var T = function () { return CW.TUNE.mach; };
  M.out = function (s, id) { var c = s.countries[id]; return !c || !c.alive || id === 'SU' || id === 'USA' || !s.rel[id] || !CW.Polity.real(c); };
  // Takım tezgâhı fabrikalarımızın sayısı (büyüklükleriyle)
  M.tools = function (s) { return L.force(s, 'tool'); };
  // Sovyet makinesinin niteliği: 1 = Amerikan malına denk
  M.quality = function (s) { return CW.clamp(1 + (s.sci.lvl.industry - s.sci.us.industry) * T().q + Math.min(T().toolMax, M.tools(s) * T().tool), T().qMin, T().qMax); };
  M.ctx = function (s) { var us = {}; ((s.loop || {}).us || []).forEach(function (x) { if (x.ok) us[x.id] = (us[x.id] || 0) + 1; }); return { d: L.deals(s), us: us, q: M.quality(s), pc: s.us.gdp / Math.max(1, s.countries.USA ? s.countries.USA.pop : 160) }; };
  M.target = function (s, id, x) {
    x = x || M.ctx(s); var t = T(), c = s.countries[id], d = x.d[id], P = CW.Pole, a = P && P.al(s, id), side = CW.UsNeeds.side(s, id);
    var su = ((t.st[c.suStatus] || 0) + (d ? d.lv / 3 * t.deal : 0) + Math.min(3, CW.Needs.plants(s, id)) * t.plant) * x.q * (1 + (t.st[c.suStatus] && CW.Grand ? CW.Grand.mach(s) : 0));
    var us = t.usBase + (side ? t.usSide : 0) + Math.max(0, -CW.orient(s, id)) * t.usLean + Math.min(3, x.us[id] || 0) * t.plant; if (c.suStatus === 'satellite') us *= 0.2;
    var po = a ? (a.on !== undefined ? t.poIn : a.v / 100 * t.poNear) : 0, ownW = CW.clamp(c.gdp / Math.max(0.1, c.pop) / x.pc, 0, 1) * t.own + t.own0, sum = su + us + po + ownW;
    return { su: su / sum, us: us / sum, po: po / sum };
  };
  // Bugünkü üçüncü güç merkezinin tedarikçi kimliği (ülke ya da topluluk)
  M.polid = function (s) { var C = CW.Pole && CW.Pole.cur(s); return C ? C.id : null; };
  // po: bugünkü güç merkezinin payı; th: bütün üçüncü tedarikçiler
  M.of = function (s, id) {
    if (M.out(s, id)) return { su: 0, us: 0, po: 0, th: {} }; var r = s.mach && s.mach[id], k = M.polid(s), g; if (r) return { su: r.su, us: r.us, po: k && r.th && r.th[k] || 0, th: r.th || {} };
    g = M.target(s, id); g.th = {}; if (k && g.po) g.th[k] = g.po; return g;
  };
  // Üç ayda bir, ülkeler aylara dağılmış
  M.month = function (s) {
    var R = s.mach || (s.mach = {}), x = M.ctx(s), t = T(), P = M.polid(s), r3 = function (v) { return Math.round(v * 1000) / 1000; }, go = function (a, b) { return r3(a + CW.clamp((b - a) * t.rate, -t.step, t.step)); };
    Object.keys(R).forEach(function (id) { if (M.out(s, id)) delete R[id]; });
    Object.keys(s.countries).forEach(function (id) {
      if (R[id] && (s.t + CW.hashStr(id)) % 3 !== 0 || M.out(s, id)) return; var g = M.target(s, id, x), r = R[id]; if (!r) { r = R[id] = { su: r3(g.su), us: r3(g.us) }; if (P && r3(g.po)) { r.th = {}; r.th[P] = r3(g.po); } return; }
      r.su = go(r.su, g.su); r.us = go(r.us, g.us); var h = r.th || {}, n = 0; if (P && h[P] === undefined && g.po > 0) h[P] = 0;
      Object.keys(h).forEach(function (k) { h[k] = go(h[k], k === P ? g.po : 0); if (h[k] <= 0.004 && !(k === P && g.po > 0)) delete h[k]; else n++; }); if (n) r.th = h; else delete r.th;
    });
  };
  // Ucuz makine teklifi tuttu: pay hemen biraz kayar, eski satıcılardan eksilir
  M.push = function (s, id, k, v) {
    var r = s.mach && s.mach[id], p = M.polid(s), w = function (x) { return Math.round(x * 1000) / 1000; }, f = 1 - v, h; if (!r || k === 'po' && !p) return;
    h = r.th || {}; ['su', 'us'].forEach(function (x) { r[x] = w(r[x] * f + (x === k ? v : 0)); }); Object.keys(h).forEach(function (x) { h[x] = w(h[x] * f); }); if (k === 'po') { h[p] = w((h[p] || 0) + v); r.th = h; }
  };
  // ---------- V0.12.3: kaybedilen pazar ----------
  // Ortak fabrikaları için bizden makine ve yedek parça alır. Statüsü düşünce bu satışın bir bölümü bir yıl içinde yok olur ve üretim düşer.
  // Kaybın çoğu yıllar içinde yeni pazarla kapanır (takım tezgâhı fabrikaları hızlandırır); bir bölümü ortak dönene kadar kalır. Döviz kaybı ayrıca statü gelirinde sayılır, burada sayılmaz.
  // Durum: s.econ.mkt = { a: geçici, b: kalıcı kayıp (milyar $/yıl), e: üretime yansımış pay }
  M.sale = function (s, id) { var c = s.countries[id]; return M.out(s, id) ? 0 : c.gdp * M.of(s, id).su * T().sell; };
  M.lose = function (s, id, w0, w1) {
    if (!(w0 > 0) || w0 === w1) return 0; var c = s.countries[id], K = s.econ.mkt || { a: 0, b: 0, e: 0 }, v, f = c.flags || (c.flags = {});
    if (w1 < w0) { v = M.sale(s, id) * (1 - w1 / w0) * (f.mktSoft ? CW.TUNE.pole.splitSale : 1); delete f.mktSoft; if (v < 0.01) return 0; K.a = CW.round(K.a + v * (1 - T().sellKeep), 3); K.b = CW.round(K.b + v * T().sellKeep, 3); f.mktB = CW.round((f.mktB || 0) + v * T().sellKeep, 3); s.econ.mkt = K; return v; }
    return 0;
  };
  // Ortak geri dönünce kalıcı kaybın onun payı silinir
  M.regain = function (s, id) { var c = s.countries[id], K = s.econ.mkt, v = c.flags && c.flags.mktB; if (!v) return; if (K) K.b = Math.max(0, CW.round(K.b - v, 3)); delete c.flags.mktB; };
  M.mktMonth = function (s) {
    var K = s.econ.mkt, t = T(); if (!K) return; K.a = CW.round(K.a * (1 - (1 + Math.min(1, M.tools(s) * t.sellTool)) / t.sellLen), 3); if (K.a < 0.01) K.a = 0;
    var g = CW.clamp((K.a + K.b) / Math.max(1, s.econ.gdp * 3.8), 0, t.sellMax); K.e = CW.round(K.e + (g - K.e) / 12, 5); if (!K.a && !K.b && K.e < 1e-4) delete s.econ.mkt;
  };
  M.lossText = function (s, id) {
    var c = s.countries[id], I = CW.Influence; if (M.out(s, id) || !(I.wt(c) > 0)) return null; var v = M.sale(s, id) * 1000, d = I.statFx(s, c), p = v / 1000 / Math.max(1, s.econ.gdp * 3.8); if (v + d < 5) return null;
    return 'Giderse kaybımız: yılda ' + CW.Loop.usd(v) + ' makine satışı' + (p >= 0.0005 ? ' (millî gelirin ' + CW.ek('%' + CW.fmt(p * 100, 1), 'si') + ')' : '') + ' ve ' + CW.Loop.usd(d) + ' döviz.';
  };
  // İhtiyaç, kalma ihtimali ve BM desteği
  M.bond = function (s, id) { return Math.max(0, M.of(s, id).su - T().from); };
  M.need = function (s, id) { return M.bond(s, id) * T().need; };
  M.votes = function (s) { return CW.sum(Object.keys(s.mach || {}), function (id) { return CW.isMember(s, 'UN', id) ? M.bond(s, id) : 0; }) * T().vote; };
  M.NAME = { su: 'Sovyet', us: 'Amerikan' };
  // Satıcıların payı büyükten küçüğe: [ad, pay, kimlik]
  M.sellers = function (s, id) { var r = M.of(s, id), L = [[M.NAME.su, r.su, 'su'], [M.NAME.us, r.us, 'us']]; Object.keys(r.th).forEach(function (k) { L.push([CW.ek(k === CW.Pole.EU ? CW.Pole.name(s, k) : CW.cname(s, k), 'in'), r.th[k], k]); }); return L.sort(function (a, b) { return b[1] - a[1] || (a[2] < b[2] ? -1 : 1); }); };
  M.line = function (s, id) {
    if (M.out(s, id)) return null; var L = M.sellers(s, id), b = L[0], su = L.filter(function (x) { return x[2] === 'su'; })[0]; if (su[1] >= T().show) b = su; if (b[1] < 0.1) return null;
    return 'Fabrikalarının ' + CW.ek('%' + CW.fmt(b[1] * 100), 'si') + ' ' + b[0] + ' makinesiyle çalışıyor' + (b[2] === 'su' && L[0] !== su ? '; ' + CW.ek('%' + CW.fmt(L[0][1] * 100), 'si') + ' ' + L[0][0] : '') + '.';
  };
  // Eski kayıt (V0.12.2 ve öncesi): 'po' payı bugünkü güç merkezine yazılır; merkez yoksa kendi üretimine kalır
  M.fromOld = function (s) { var R = s.mach || {}, k = M.polid(s); Object.keys(R).forEach(function (id) { var r = R[id]; if (r.po === undefined) return; if (r.po > 0 && k) { r.th = r.th || {}; r.th[k] = r.po; } delete r.po; }); };
})();
