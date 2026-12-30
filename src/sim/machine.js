// V0.12.1: makine bağımlılığı (CW.Mach). Bir ülkenin fabrikalarındaki makine ve yedek parça kimden geliyor: bizden, ABD'den, üçüncü güç merkezinden ya da kendinden.
// Pay; statü, ticaret anlaşması, çalışan tesisler, makine ihracatımız (takım tezgâhı) ve satıcının sanayi düzeyinden hesaplanır, yavaş değişir.
// Sovyet makinesine bağlı ortağın ihtiyacı ve kalma ihtimali artar, BM'de bizi destekleme eğilimi büyür. Daha iyi ya da ucuz satıcı çıkınca pay düşer.
// Durum: s.mach, ülke başına üç pay (su, us, po; 0–1 arası, kalanı kendi üretimi). Kayıt yoksa bugünkü hedef okunur; okuma durumu değiştirmez. Katsayılar CW.TUNE.mach.
(function () {
  'use strict';
  var M = CW.Mach = {}, L = CW.Loop;
  var T = function () { return CW.TUNE.mach; };
  M.out = function (s, id) { var c = s.countries[id]; return !c || !c.alive || id === 'SU' || id === 'USA' || !s.rel[id] || !CW.Polity.real(c); };
  // Takım tezgâhı fabrikalarımızın sayısı (büyüklükleriyle)
  M.tools = function (s) { return CW.sum(L.list(s).filter(function (i) { return !i.id && i.k === 'tool' && i.st === 'on'; }), function (i) { return i.sz || 1; }); };
  // Sovyet makinesinin niteliği: 1 = Amerikan malına denk
  M.quality = function (s) { return CW.clamp(1 + (s.sci.lvl.industry - s.sci.us.industry) * T().q + Math.min(T().toolMax, M.tools(s) * T().tool), T().qMin, T().qMax); };
  M.ctx = function (s) { var us = {}; ((s.loop || {}).us || []).forEach(function (x) { if (x.ok) us[x.id] = (us[x.id] || 0) + 1; }); return { d: L.deals(s), us: us, q: M.quality(s), pc: s.us.gdp / Math.max(1, s.countries.USA ? s.countries.USA.pop : 160) }; };
  M.target = function (s, id, x) {
    x = x || M.ctx(s); var t = T(), c = s.countries[id], d = x.d[id], P = CW.Pole, a = P && P.al(s, id), side = CW.UsNeeds.side(s, id);
    var su = ((t.st[c.suStatus] || 0) + (d ? d.lv / 3 * t.deal : 0) + Math.min(3, CW.Needs.plants(s, id)) * t.plant) * x.q;
    var us = t.usBase + (side ? t.usSide : 0) + Math.max(0, -CW.orient(s, id)) * t.usLean + Math.min(3, x.us[id] || 0) * t.plant; if (c.suStatus === 'satellite') us *= 0.2;
    var po = a ? (a.on !== undefined ? t.poIn : a.v / 100 * t.poNear) : 0, ownW = CW.clamp(c.gdp / Math.max(0.1, c.pop) / x.pc, 0, 1) * t.own + t.own0, sum = su + us + po + ownW;
    return { su: su / sum, us: us / sum, po: po / sum };
  };
  M.of = function (s, id) { if (M.out(s, id)) return { su: 0, us: 0, po: 0 }; return s.mach && s.mach[id] || M.target(s, id); };
  // Üç ayda bir, ülkeler aylara dağılmış
  M.month = function (s) {
    var R = s.mach || (s.mach = {}), x = M.ctx(s), t = T(), r3 = function (v) { return Math.round(v * 1000) / 1000; };
    Object.keys(R).forEach(function (id) { if (M.out(s, id)) delete R[id]; });
    Object.keys(s.countries).forEach(function (id) {
      if (R[id] && (s.t + CW.hashStr(id)) % 3 !== 0 || M.out(s, id)) return; var g = M.target(s, id, x), r = R[id]; if (!r) { R[id] = { su: r3(g.su), us: r3(g.us), po: r3(g.po) }; return; }
      ['su', 'us', 'po'].forEach(function (k) { r[k] = r3(r[k] + CW.clamp((g[k] - r[k]) * t.rate, -t.step, t.step)); });
    });
  };
  // Ucuz makine teklifi tuttu: pay hemen biraz kayar, eski satıcılardan eksilir
  M.push = function (s, id, k, v) { var r = s.mach && s.mach[id]; if (!r) return; var o = ['su', 'us', 'po'].filter(function (x) { return x !== k; }), f = 1 - v; o.forEach(function (x) { r[x] = Math.round(r[x] * f * 1000) / 1000; }); r[k] = Math.round((r[k] + v * (1 - r[k])) * 1000) / 1000; };
  // İhtiyaç, kalma ihtimali ve BM desteği
  M.bond = function (s, id) { return Math.max(0, M.of(s, id).su - T().from); };
  M.need = function (s, id) { return M.bond(s, id) * T().need; };
  M.votes = function (s) { return CW.sum(Object.keys(s.mach || {}), function (id) { return CW.isMember(s, 'UN', id) ? M.bond(s, id) : 0; }) * T().vote; };
  // Ortaklara makine ihracatından yıllık ek döviz (milyon $): takım tezgâhı fabrikaları büyütür
  M.NAME = { su: 'Sovyet', us: 'Amerikan' };
  M.line = function (s, id) {
    if (M.out(s, id)) return null; var r = M.of(s, id), P = CW.Pole, C = P && P.cur(s), k = r.su >= T().show ? 'su' : ['su', 'us', 'po'].sort(function (a, b) { return r[b] - r[a]; })[0]; if (r[k] < 0.1) return null;
    var pay = function (v) { return CW.ek('%' + CW.fmt(v * 100), 'si'); }, who = k === 'po' && C ? CW.ek(P.name(s, C.id), 'in') + ' makinesiyle' : M.NAME[k] + ' makinesiyle'; return 'Fabrikalarının ' + pay(r[k]) + ' ' + who + ' çalışıyor.';
  };
})();
