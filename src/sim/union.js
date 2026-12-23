// V0.3.1: Oyun içinde Birliğe katılan cumhuriyetlerin ekonomisi (bölgesel hesap).
// 1953'teki 16 cumhuriyet ve RSFSR bölgeleri ortak Birlik ekonomisindedir (değişmedi).
// Sonradan katılan bir ülke kendi yaşam standardı, büyümesi ve nüfusuyla gelir: Rusya'daki halkın kişi başı tüketimi
// bir gecede bölünmez. Moskova'ya gerçek getirisi olur (mal ve hammadde akışı, bütçe geliri, döviz, askerî güç),
// yükü de bütçeye biner (kalkınma aktarımı, güvenlik ve yönetim, devlet aygıtı). Entegrasyon ilerledikçe ikisi de büyür.
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var UN = CW.Union = {};
  UN.RATE = 150 / 570;           // ülke GSYH'si (milyar $) → Birlik sabit fiyat birimi (SSCB 570 $ ↔ 150 birim)
  UN.TRANSFER = [0, 0.06, 0.14]; // kalkınma aktarımı (yerel GSYH payı): yok / temel / yüksek
  UN.TRANSFER_NAMES = ['Aktarım yok', 'Temel aktarım', 'Yüksek kalkınma aktarımı'];
  UN.OIL = ['IRN', 'IRQ', 'SAU', 'KWT', 'LBY', 'VEN', 'IDN', 'ROU', 'NGA', 'DZA', 'AZE'];
  UN.isNew = function (r) { return !!(r && r.econ); };
  UN.list = function (s) { return Object.values(s.reps).filter(function (r) { return r.status === 'member' && r.econ; }); };

  UN.init = function (s, r, c, how) {
    r.econ = { gdp0: c.gdp, gdp: c.gdp, pop0: c.pop, integ: 0, transfer: 1, ls: 1, expect: 1, how: how, mil: c.mil, oil: UN.OIL.indexOf(c.id) >= 0 };
    r.wealth = 0.5;
    s.countries.SU.mil += c.mil * (how === 'voluntary' ? 0.5 : 0.3);
    // V0.4: güçlü ulusal kimlik kalıcıdır (taban); Avrupa'da katılım Batı'yı ağır biçimde tepkilendirir
    var NATB = { POL: 45, HUN: 40, CSK: 30, DDR: 35, ROU: 30, BGR: 15, ALB: 30, YUG: 40, FIN: 50, AUT: 45, MNG: 10, PRK: 25, DRV: 25, CUB: 25, AFG: 40, IRN: 45 };
    r.nat = Math.max(r.nat || 0, NATB[c.id] || 25) + (how === 'voluntary' ? 0 : 20); r.nat0 = r.nat;
    if (c.region === 'europe') {
      CW.tens(s, 6); s.us.hawk = Math.min(0.8, s.us.hawk + 0.05);
      ['USA', 'GBR', 'FRA', 'BRD', 'ITA'].forEach(function (x) { if (s.rel[x]) CW.remember(s, x, 'SU', 'occupation', -15, CW.ek(c.name, 'in') + ' Sovyetler Birliği\'ne katılması'); });
    }
  };
  UN.share = function (r) { return 0.07 + 0.13 * r.econ.integ; };        // Birlik ekonomisine akan mal ve hammadde payı
  UN.revShare = function (r) { return 0.04 + 0.06 * r.econ.integ; };     // doğrudan bütçe geliri payı
  UN.gdpR = function (r) { return r.econ.gdp * UN.RATE; };
  UN.secShare = function (r) { return 0.02 + (r.econ.how === 'voluntary' ? 0 : 0.03) * CW.clamp(r.nat / 70, 0.3, 1.3); };
  UN.weights = function (r) { return r.econ.oil ? { energy: 0.5, agri: 0.15, heavy: 0.15, consumer: 0.2 } : { agri: 0.35, consumer: 0.3, heavy: 0.2, energy: 0.15 }; };
  UN.fx = function (r) { var e = r.econ; return e.oil ? e.gdp * 12 * (0.4 + 0.6 * e.integ) : e.gdp * 2 * e.integ; }; // milyon $/yıl

  // Aylık: yerel ekonomi + Birliğe akışlar. Economy.month içinden, sektör çıktıları hesaplandıktan sonra çağrılır.
  UN.month = function (s, out) {
    var fx = 0, inflow = 0, war = s.counters.casualtiesRecent || 0;
    UN.list(s).forEach(function (r) {
      var e = r.econ;
      var g = 0.025 + 0.008 * r.invest + 0.012 * e.integ - (r.nat > 60 ? 0.015 : 0) - (r.protest > 0.3 ? 0.01 : 0) - war * 2;
      e.gdp *= 1 + g / 12;
      e.integ = Math.min(1, e.integ + (1 / 180) * (1 + 0.5 * r.invest) * CW.clamp(r.trust / 55, 0.4, 1.3));
      e.ls = (e.gdp / r.pop) / (e.gdp0 / e.pop0) * (1 - 0.5 * UN.share(r) + UN.TRANSFER[e.transfer]);
      e.expect += (e.ls * 1.02 - e.expect) * 0.015;
      var amt = UN.gdpR(r) * UN.share(r), w = UN.weights(r);
      Object.keys(w).forEach(function (k) { out[k] += amt * w[k]; });
      inflow += amt; fx += UN.fx(r) / 12;
    });
    s.econ.repInflow = inflow; s.econ.repFx = fx * 12;
    return fx;
  };
  UN.budget = function (s) {
    var P = s.econ.P, rev = 0, tr = 0, sec = 0;
    UN.list(s).forEach(function (r) { var g = UN.gdpR(r); rev += g * UN.revShare(r) * P; tr += g * UN.TRANSFER[r.econ.transfer] * P; sec += g * UN.secShare(r) * P; });
    return { rev: rev, transfer: tr, sec: sec };
  };
  UN.setTransfer = function (s, rid, lvl) {
    var r = s.reps[rid]; if (!r || !r.econ) return CW.fail('Bu cumhuriyetin ayrı bütçesi yok');
    lvl = Math.round(+lvl); if (!(lvl >= 0 && lvl <= 2)) return CW.fail('Geçersiz düzey');
    r.econ.transfer = lvl; CW.Economy.computeBudget(s);
    return CW.ok(r.name + ': ' + UN.TRANSFER_NAMES[lvl]);
  };
  // Yeni cumhuriyetin memnuniyet kalemleri (Politics.repSatParts içinden)
  UN.satParts = function (s, r, union) {
    var e = r.econ, yrs = (s.t - (r.joined || 0)) / 12, i = e.integ;
    var p = [
      ['Temel düzey', 55, 'base'],
      ['Yerel yaşam standardı ile beklenti farkı', 70 * (e.ls / e.expect - 1), 'ls'],
      ['Moskova\'dan kalkınma aktarımı', 0, 'transfer'], // etkisi yaşam standardının içinde; döküm için ayrı gösterilir
      e.how === 'voluntary' ? ['Katılımın ilk yılları', 6 * Math.max(0, 1 - yrs / 5), 'join'] : ['İlhakın bıraktığı öfke', -12 * Math.max(0, 1 - yrs / 10), 'join']
    ];
    // Birlik genelindeki koşullar entegrasyon oranında yansır
    union.forEach(function (x) { if (['base', 'ls', 'wealth'].indexOf(x[2]) < 0) p.push([x[0], x[2] === 'short' || x[2] === 'food' || x[2] === 'infl' || x[2] === 'social' || x[2] === 'foodsub' || x[2] === 'wages' ? x[1] * i : x[1], x[2]]); });
    return p;
  };

  // Teklif ekranı için: katılımın artı ve eksileri (şimdi ve tam entegrasyonda)
  UN.preview = function (s, cid, how) {
    var c = s.countries[cid]; if (!c) return null; how = how || 'voluntary';
    var fake = { econ: { gdp: c.gdp, integ: 0, transfer: 1, how: how, oil: UN.OIL.indexOf(cid) >= 0 }, nat: how === 'voluntary' ? 25 : 70 };
    var row = function (integ) {
      fake.econ.integ = integ; var g = UN.gdpR(fake), P = s.econ.P;
      return { inflow: g * UN.share(fake), inflowPct: g * UN.share(fake) / s.econ.gdp, rev: g * UN.revShare(fake) * P, fx: UN.fx(fake), transfer: g * UN.TRANSFER[1] * P, sec: g * UN.secShare(fake) * P };
    };
    return { now: row(0), full: row(1), mil: c.mil * (how === 'voluntary' ? 0.5 : 0.3), pop: c.pop, sat: how === 'voluntary' ? 60 : 30, nat: how === 'voluntary' ? 25 : 70, tension: how === 'voluntary' ? 3 : 10, oil: fake.econ.oil };
  };
})();
