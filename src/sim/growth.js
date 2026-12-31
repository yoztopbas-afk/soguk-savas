// V0.12: büyümenin iki ayrı sorusu (CW.Growth). Yalnız açıklar, hesabı değiştirmez.
// - why: son 12 ayda büyümeyi ne değiştirdi (puan). Etkenlerin bir yıl önceki ve bugünkü değeri karşılaştırılır; kalan pay yatırım, iş gücü ve teknolojidir. Toplam, ekrandaki büyümeye eşittir.
// - hold: üretimi sürekli ne düşük tutuyor. Bu pay her yıl yeniden düşülmez.
// Durum: s.econ.gw son 13 ayın etken kaydı (Economy.month yazar). Kaydı dolmamış eski oyunda yalnız yasa değişikliği okunur (bildirimlerden).
(function () {
  'use strict';
  var G = CW.Growth = {}, E = CW.Economy, r5 = function (v) { return CW.round(v || 0, 5); };
  var LAWS = ['planning', 'ownership', 'foreigntrade'];
  var base = function (s, L) { return E.sysCore(s, L); }; // yasaların verimi, plan yükü dahil, bugünkü ekonomi büyüklüğünde
  G.snap = function (s) {
    var e = s.econ, y = e.sec, o = {}; E.effTerms(s).forEach(function (x) { o[x[0]] = r5(x[2]); });
    var soft = y.heavy.out + y.consumer.out + y.defense.out + y.infra.out;
    return { L: LAWS.map(function (k) { return s.laws[k]; }), e: r5(e.sysEff || 1), o: o, h: r5(e.harvest || 1), ha: r5(y.agri.out / Math.max(1, e.gdp)), f: r5(CW.Market ? CW.Market.fxCut(s) : 0), c: r5(e.energyCon || 1), ca: r5(soft / Math.max(1, e.gdp)), m: r5(CW.Society ? CW.Society.moralFx(s).prod : 0) };
  };
  G.month = function (s) { var e = s.econ, A = e.gw || (e.gw = []); A.push(G.snap(s)); while (A.length > 13) A.shift(); };
  var lawsOf = function (s, a) { var L = Object.assign({}, s.laws); LAWS.forEach(function (k, i) { L[k] = a[i]; }); return L; };
  // Son 12 ayda değişen ekonomi yasaları (eski kayıt): bildirimdeki "eski → yeni" düzey adlarından
  var fromNotes = function (s) {
    var a = LAWS.map(function (k) { return s.laws[k]; }), D = CW.DATA.laws; s.notes.forEach(function (n) { // yeniden eskiye
      if (n.t <= s.t - 12) return; LAWS.forEach(function (k, i) { if (n.title !== 'Yasa yürürlükte: ' + D[k].name) return; var j = D[k].levels.indexOf(String(n.text).split(' → ')[0]); if (j >= 0) a[i] = j; }); }); return a;
  };
  var LBL = { stag: ['Uzun süredir reform yok: bürokrasi ağırlaştı', 'Reform bürokrasiyi canlandırdı'], ceil: ['Sistemin gelir tavanı ağırlaştı', 'Sistemin gelir tavanı gevşedi'], shock: ['Reformun geçiş sarsıntısı', 'Reform sarsıntısı geçiyor'], short: ['Boş raflar çalışma isteğini düşürdü', 'Raflar doldu, çalışma isteği arttı'], slack: ['Para darlığı: mal satılamadı', 'Para darlığı hafifledi'], mkt: ['Ortak kaybı: makinemizi alan pazar küçüldü', 'Kaybedilen pazarın yeri doldu'], sec: ['Zorunlu çalışma düzeni', 'Zorunlu çalışma kalktı'], line: ['Yönetim çizgisi', 'Yönetim çizgisi'], gap: ['Eski kayıttan geçiş', 'Eski kayıttan geçiş'] };
  // { g, full, rows: [[ad, pay, yasa mı, yasa kodu, önceki düzey]], law: etkisi olan yasa satırı var mı }. Pay: millî gelire oran
  G.why = function (s) {
    var e = s.econ, g = e.growth || 0, A = e.gw || [], full = A.length >= 13, R = [], D = CW.DATA.laws, add = function (n, v, law, was) { if (Math.abs(v) >= 0.0005) R.push(law ? [n, v, 1, law, was] : [n, v, 0]); }, n = full ? A[A.length - 1] : G.snap(s), p = full ? A[0] : null, was = p ? p.L : fromNotes(s), e0 = p ? p.e : n.e;
    LAWS.forEach(function (k, i) { if (was[i] === n.L[i]) return; var a = lawsOf(s, n.L); a[k] = was[i]; add(D[k].name + ': ' + D[k].levels[was[i]] + ' → ' + D[k].levels[n.L[i]], (base(s, lawsOf(s, n.L)) - base(s, a)) / e0, k, was[i]); });
    if (p) {
      var d0 = E.planDrag(s, lawsOf(s, p.L)); add(d0 + p.o.drag > 0 ? 'Ekonomi büyüdü, merkezî planın yükü arttı' : 'Merkezî planın yükü hafifledi (bilgisayar)', (-p.o.drag - d0) / e0);
      Object.keys(LBL).forEach(function (k) { var v = ((n.o[k] || 0) - (p.o[k] || 0)) / e0; add(LBL[k][v < 0 ? 0 : 1], v); });
      add(n.h < p.h ? 'Hasat geçen yıldan kötü' : 'Hasat geçen yıldan iyi', p.ha * (n.h / p.h - 1));
      add(n.f > p.f ? 'Döviz geliri düştü, ithal parça yetmiyor' : 'Döviz darlığı hafifledi', (1 - p.ha) * ((1 - n.f) / (1 - p.f) - 1));
      add(n.c < p.c ? 'Enerji yetmedi' : 'Enerji açığı kapandı', p.ca * (Math.pow(n.c / p.c, 0.6) - 1));
      add(n.m < p.m ? 'Halkın çalışma isteği azaldı' : 'Halkın çalışma isteği arttı', (1 + n.m) / (1 + p.m) - 1);
    }
    R.sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]) || (a[0] < b[0] ? -1 : 1); }); var top = R.slice(0, 4);
    return { g: g, full: full, rows: top.concat([[full ? 'Yatırım, iş gücü, teknoloji ve küçük etkenler' : 'Kalan etkenlerin toplamı', g - CW.sum(top, function (x) { return x[1]; }), 0]]), law: top.some(function (x) { return x[2]; }) };
  };
  var HOLD = { drag: 'Merkezî planlamanın yükü', stag: 'Bürokratik durgunluk (uzun süredir reform yok)', ceil: 'Gelirin sistem tavanına dayanması', shock: 'Reformun geçiş sarsıntısı (geçici)', short: 'Boş raflar', slack: 'Para darlığı', mkt: 'Kaybedilen pazarlar', sec: 'Zorunlu çalışma düzeni', line: 'Yönetim çizgisi' };
  G.hold = function (s) { return E.effTerms(s).filter(function (x) { return HOLD[x[0]] && x[2] <= -0.0005; }).map(function (x) { return [HOLD[x[0]], -x[2], x[0]]; }).sort(function (a, b) { return b[1] - a[1]; }); };
  // Son yılın en büyük eksi kalemi (kalan toplam hariç); yoksa null
  G.cause = function (s) { return G.why(s).rows.slice(0, -1).filter(function (x) { return x[1] < -0.002; })[0] || null; };
  // Tek cümle: sorun kartı ve erken uyarı
  G.text = function (s) {
    var b = G.cause(s), h = G.hold(s).filter(function (x) { return x[2] !== 'shock'; })[0];
    return (b ? 'Son 12 ayda en çok düşüren: ' + b[0] + ' (' + CW.fmt(-b[1] * 100, 1) + ' puan). ' : 'Yatırım ve iş gücü artışı yavaşladı. ') + (h && h[1] >= 0.01 ? h[0] + ' üretimi sürekli yaklaşık %' + CW.fmt(h[1] * 100, 1) + ' düşük tutuyor.' : '');
  };
}());
