// V0.7: Nükleer denge.
//  - Stratejik savaş başlığı sayıları: ABD tarihsel eğriye ve doktrine göre; SSCB savunma harcaması, nükleer öncelik
//    ve teknolojiye göre. Oran 0,7'yi geçince "nükleer denge (parite)" kurulur.
//  - Nükleer öncelik (0–2): yüksek öncelik konvansiyonel gücü azaltır.
//  - Kriz pazarlığında ABD'nin kararlılığı nükleer orana bağlıdır.
//  - Silah sınırlama aşamaları (Kremlin–Beyaz Saray hattı) SALT I / SALT II / INF adlarını alır; aşama başlık
//    hedeflerini düşürür. Gizli ihlal seçeneği: sınır uygulanmaz, ama deşifre olursa anlaşma çöker.
// Katsayılar KALİBRASYON değerleridir; tarihsel eğriler yaklaşık değerlerdir.
(function () {
  'use strict';
  var N = CW.Nuke = {};
  var US_H = [[1953, 1000], [1957, 2000], [1962, 3500], [1967, 4000], [1971, 4500], [1975, 7500], [1980, 9500], [1986, 12000], [1990, 10500], [1995, 7500], [2000, 6000], [2006, 5000]];
  var SU_H = [[1953, 50], [1957, 150], [1962, 300], [1966, 900], [1970, 2400], [1975, 5000], [1980, 8500], [1986, 10500], [1990, 10000], [1995, 7000], [2000, 5500], [2006, 4500]];
  var interp = function (T, y) { if (y <= T[0][0]) return T[0][1]; for (var i = 1; i < T.length; i++) if (y <= T[i][0]) { var a = T[i - 1], b = T[i], f = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * f; } return T[T.length - 1][1]; };
  N.PRIO = ['Asgari caydırıcılık', 'Dengeli', 'Nükleer öncelik'];
  N.STAGE = ['', 'SALT I ve ABM Antlaşması', 'SALT II', 'Orta menzilli füzeler (INF) ve stratejik indirim'];
  N.init = function (s) { if (!s.nuke) { var y = CW.year(s.t || 0), su = interp(SU_H, y), us = interp(US_H, y); s.nuke = { su: su, us: us, prio: 1, parity: su / us >= 0.65 ? s.t : null, cheat: false, ratif: {} }; for (var a = 1; a <= (s.flags.armsControl || 0); a++) s.nuke.ratif[a] = s.t; } };
  N.ratio = function (s) { N.init(s); return s.nuke.su / Math.max(1, s.nuke.us); };
  N.convMult = function (s) { return s.nuke ? [1.05, 1, 0.92][s.nuke.prio] : 1; };
  N.resolveAdj = function (s) { var r = N.ratio(s); return CW.clamp((0.5 - r) * 0.3, -0.1, 0.15); };
  N.escMult = function (s) { return CW.clamp(0.7 + 0.5 * N.ratio(s), 0.7, 1.3); };
  N.setPrio = function (s, v) {
    N.init(s); v = CW.clamp(Math.round(v), 0, 2); if (v === s.nuke.prio) return CW.ok('Değişiklik yok');
    var up = v > s.nuke.prio; s.nuke.prio = v;
    CW.Politics.factionShock(s, up ? { mil: 2, techno: -1 } : { mil: -3, techno: 1 });
    return CW.ok('Nükleer öncelik: ' + N.PRIO[v] + (v === 2 ? ' (konvansiyonel güç %8 azalır)' : v === 0 ? ' (konvansiyonel güç %5 artar)' : ''));
  };
  N.setCheat = function (s, on) {
    N.init(s); s.nuke.cheat = !!on;
    if (on) CW.Politics.factionShock(s, { mil: 2, reform: -1 });
    return CW.ok(on ? 'Silah sınırlama tavanları gizlice aşılacak. Deşifre olursa anlaşma çöker.' : 'Anlaşmalara uyulacak.');
  };
  N.month = function (s) {
    N.init(s);
    var K = s.nuke, y = CW.year(s.t) + CW.monthOf(s.t) / 12, e = s.econ, u = s.us, ac = s.flags.armsControl || 0;
    // ABD
    var usT = interp(US_H, y) * (u.doctrine === 'reagan' ? 1.06 : u.doctrine === 'detente' ? 0.97 : 1) * (1 - 0.05 * ac);
    if (y > 1986 && N.ratio(s) < 0.4) usT *= 0.9; // rakip zayıfsa indirim
    K.us += (usT - K.us) * 0.05;
    // SSCB: harcama, öncelik, teknoloji
    var x = Math.max(0.2, e.gdp * e.policy.defense / (150 * 0.09)), hx = Math.pow(1.045, Math.min(y - 1953, 36)) * Math.pow(1.015, Math.max(0, y - 1989));
    var spend = CW.clamp(x / hx, 0.3, 2);
    var tech = 1 + 0.08 * CW.clamp(s.sci.lvl.space - CW.DATA.fields.space.start, -1, 3);
    var cap = K.cheat ? 1 : 1 - 0.05 * ac;
    var suT = interp(SU_H, y) * Math.pow(spend, 0.8) * [0.6, 1, 1.45][K.prio] * tech * cap;
    K.su += (suT - K.su) * 0.05;
    var r = K.su / Math.max(1, K.us);
    if (!K.parity && r >= 0.65) {
      K.parity = s.t; s.culture.prestige += 2; u.hawk = Math.max(-0.8, u.hawk - 0.03);
      CW.hist(s, 'Nükleer denge kuruldu: Sovyet stratejik gücü ABD\'ninkiyle boy ölçüşüyor.', 3, 'military');
      CW.news(s, 'Pentagon: Sovyetler stratejik dengeyi yakaladı', { su: 'Sovyet caydırıcılığı barışın teminatıdır.', west: 'Amerikan nükleer üstünlüğü sona erdi; silah kontrolü kaçınılmaz.', nam: 'İki süper güç dehşet dengesinde.' }, 3, 'military');
      CW.note(s, 'military', 'Nükleer denge (parite)', 'ABD krizlerde daha temkinli olacak; silah sınırlama görüşmeleri için güçlü bir konumdayız.', 'military', true);
    } else if (K.parity && r < 0.55 && s.t - K.parity > 24) { K.parity = null; CW.note(s, 'military', 'Nükleer denge kaybedildi', 'Stratejik güç oranı 0,55\'in altına düştü. ABD krizlerde daha kararlı davranacak.', 'military', true); }
    // Gizli ihlal: yılda bir deşifre şansı
    if (K.cheat && ac > 0 && CW.monthOf(s.t) === 6 && CW.chance(s, 0.25)) {
      s.flags.armsControl = ac - 1; K.cheat = false; s.tension += 8; u.hawk = Math.min(0.9, u.hawk + 0.08);
      CW.remember(s, 'USA', 'SU', 'violation', -12, 'Silah sınırlama anlaşmasının gizli ihlali');
      CW.hist(s, 'ABD uyduları Sovyet ihlalini belgeledi; ' + (N.STAGE[ac] || 'silah sınırlama anlaşması') + ' çöktü.', 3, 'military');
      CW.note(s, 'military', 'Gizli ihlal deşifre oldu', 'Silah sınırlama aşaması ' + ac + ' → ' + (ac - 1) + '. Gerilim +8, Washington şahinleşti.', 'military', true);
    }
    // Senato onayı (aşama başına bir kez)
    if (ac > 0 && K.ratif[ac] === undefined) {
      var hc = s.uspol ? s.uspol.hawkC : 0.5, ok = CW.rng(s) > CW.clamp((hc - 0.5) * 1.6, 0, 0.6);
      K.ratif[ac] = ok ? s.t : -1;
      if (!ok) { u.defense = Math.min(0.2, u.defense + 0.004); CW.hist(s, 'ABD Senatosu ' + (N.STAGE[ac] || 'anlaşmayı') + ' onaylamadı; taraflar sınırlara gayriresmî uyuyor.', 2, 'diplomacy'); }
      else CW.hist(s, (N.STAGE[ac] || 'Silah sınırlama anlaşması') + ' ABD Senatosu\'nda onaylandı.', 1, 'diplomacy');
    }
  };
  N.usEst = function (s) { var q = s.intel.q || 0.3, err = ((CW.hashStr('nk' + Math.floor(s.t / 12)) % 100) / 100 - 0.5) * (1 - q) * 0.3; return s.nuke.us * (1 + err); };
  N.summary = function (s) { N.init(s); var K = s.nuke; return { su: K.su, usEst: N.usEst(s), ratio: K.su / Math.max(1, N.usEst(s)), parity: K.parity, prio: K.prio, cheat: K.cheat, stage: s.flags.armsControl || 0, ratif: K.ratif }; };
})();
