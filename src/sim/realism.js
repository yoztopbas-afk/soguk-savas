// V0.7: Ekonomik gerçekçilik katmanları.
//  - Göz yumma politikası (rakam şişirmeye karşı tutum): sıkı / göz yum / teşvik et. Oyuncunun ekranlarında her zaman
//    gerçek rakam görünür (ayrı "resmî" rakam yoktur). Şişirme yalnızca dış dünyanın gördüğü rakamı büyütür:
//    çekicilik ve ABD'nin tehdit algısı artar; karşılığında planlama bilgisi bozulur (verimlilik kaybı) ve
//    Parti aygıtı sıkı denetimden hoşlanmaz.
//  - Petrol eğrisi: Batı Sibirya sahaları enerji sektörünü büyütür, ~1980'lerde eski sahalar tükenir;
//    enerji teknolojisi ve Batı'dan teknoloji ithalatı düşüşü yavaşlatır.
//  - Dış maliyetin gizliliği: müttefik ve yardım yükünü Batı yalnızca istihbaratla tahmin eder; yük ağırsa
//    Washington "yorma" stratejisine (silahlanma yarışı, Reagan doktrini) yönelir.
//  - Arka plan demografisi: Müslüman cumhuriyetlerin nüfus payı artar, Slav payı azalır; Orta Asya'da ulusal
//    bilinç ve emek piyasası uyumsuzluğu (hafif verimlilik kaybı).
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var R = CW.Real = {};
  R.PAD = ['Sıkı denetim', 'Göz yum', 'Teşvik et'];
  R.PAD_DESC = [
    'Şişirilmiş raporlar cezalandırılır. Plan bilgisi doğru, verimlilik biraz artar; Parti aygıtı huzursuz. Dış dünya rakamlarımızı olduğu gibi görür.',
    'Geleneksel tutum: küçük şişirmelere göz yumulur. Hafif verimlilik kaybı; dış dünya rakamlarımızı biraz büyük görür.',
    'Başarı raporları teşvik edilir. Aygıt memnun, dış dünya bizi daha güçlü sanar (çekicilik, ama ABD daha çok silahlanır); plan bilgisi bozulur, verimlilik düşer.'
  ];
  var MUSLIM = { KAZ: 0.45, UZB: 0.9, TKM: 0.9, KGZ: 0.75, TJK: 0.9, AZE: 0.85 };
  R.init = function (s) {
    var e = s.econ;
    if (e.policy.pad === undefined) e.policy.pad = 1;
    if (e.padIdx === undefined) e.padIdx = 1.03;
    if (e.oilCurve === undefined) e.oilCurve = 1;
    if (!s.demo) s.demo = { mus: 0.115, slav: 0.76 };
    if (!s.westEst) s.westEst = { gdp: e.gdp, burden: 0 };
  };
  R.setPad = function (s, v) {
    R.init(s); v = CW.clamp(Math.round(v), 0, 2); var old = s.econ.policy.pad; if (old === v) return CW.ok('Değişiklik yok');
    s.econ.policy.pad = v;
    CW.Politics.factionShock(s, v < old ? { appar: -5, techno: 3 } : { appar: 3, techno: -2 });
    return CW.ok('Rapor disiplini: ' + R.PAD[v]);
  };
  // Petrol eğrisi hedefi (enerji sektörü çarpanı)
  R.oilTarget = function (s) {
    var y = CW.year(s.t) + CW.monthOf(s.t) / 12, w = s.flags.wsib, t = 1;
    if (w !== undefined) { var since = (s.t - w) / 12; t += Math.min(0.35, since * 0.035); }
    if (s.flags.ostpolitik !== undefined) t += 0.03;
    if (s.flags.jpnSib !== undefined) t += 0.03;
    var dep0 = Math.max(w !== undefined ? Math.max(1983, CW.year(w) + 18) : 1978, s.flags.oilFrom || 0);
    if (y > dep0) {
      var slow = (s.sci.lvl.energy - CW.DATA.fields.energy.start >= 1.5 ? 0.5 : 1) * (s.econ.policy.techImports >= 2 ? 0.6 : 1);
      t -= w !== undefined ? Math.min(0.3, (y - dep0) * 0.012 * slow) : Math.min(0.15, (y - dep0) * 0.006 * slow); // eski Volga–Ural sahaları daha yavaş ve sınırlı tükenir
    }
    return CW.clamp(t, 0.7, 1.45);
  };
  R.month = function (s) {
    R.init(s);
    var e = s.econ, pad = e.policy.pad, y = CW.year(s.t), D = s.demo;
    // Göz yumma
    e.tfp = (e.tfp || 1) * [1.00012, 0.99996, 0.99985][pad];
    if (s.t % 3 === 0) CW.Politics.factionShock(s, pad === 0 ? { appar: -0.4 } : pad === 2 ? { appar: 0.25 } : {});
    var padT = [1.0, 1.06, 1.15][pad] + Math.min(0.06, Math.max(0, y - 1953) * 0.0015) * pad;
    e.padIdx += (padT - e.padIdx) * 0.02;
    if (pad === 2) s.culture.soft += 0.02;
    if (pad === 2 && e.ls < 1.4 && CW.chance(s, 0.02)) s.culture.cred = Math.max(0, s.culture.cred - 0.01);
    // Petrol eğrisi
    e.oilCurve += (R.oilTarget(s) - e.oilCurve) * 0.03;
    // Batı'nın tahmini (ABD istihbarat kalitesi ~0,7)
    var q = 0.7, seen = 1 + (e.padIdx - 1) * (1 - q * 0.7);
    var B = e.budget && e.budget.exp ? (e.budget.exp.allies || 0) + (e.budget.warCost || 0) : 0;
    var noise = 1 + ((CW.hashStr('we' + Math.floor(s.t / 12)) % 100) / 100 - 0.5) * 0.3;
    s.westEst.gdp += (e.gdp * seen - s.westEst.gdp) * 0.1;
    s.westEst.burden += (B * noise / Math.max(1, e.gdp) - s.westEst.burden) * 0.05;
    // Demografi
    D.mus = CW.clamp(D.mus + D.mus * (1 - D.mus) * 0.019 / 12, 0, 0.4);
    D.slav = CW.clamp(0.875 - D.mus, 0.5, 0.9);
    if (D.mus > 0.15) e.tfp = e.tfp * (1 - (D.mus - 0.15) * 0.0012 / 12 * 10);
  };
  // Cumhuriyet ulusal hareketine demografi katkısı (aylık)
  R.demoNat = function (s, r) { var m = MUSLIM[r.id]; if (!m || !s.demo) return 0; return Math.max(0, s.demo.mus - 0.14) * m * 0.25; };
  // ABD silahlanmasına şişirme katkısı (savunma hedefi)
  R.usArms = function (s) { var e = s.econ; return e.padIdx ? CW.clamp((e.padIdx - 1.05) * 0.04, -0.002, 0.005) : 0; };
  // Doktrin seçimi: Batı yükü ağır görürse "yorma" stratejisi
  R.burdenScore = function (s) { return s.westEst ? CW.clamp((s.westEst.burden - 0.02) * 12, 0, 0.4) : 0; };
  R.summary = function (s) {
    R.init(s); var e = s.econ, usPc = s.us.gdp, suW = s.westEst.gdp * 3.8;
    return { pad: e.policy.pad, padIdx: e.padIdx, westGdp: s.westEst.gdp, realGdp: e.gdp, westRatio: suW / Math.max(1, usPc), burden: s.westEst.burden, realBurden: e.budget && e.budget.exp ? ((e.budget.exp.allies || 0) + (e.budget.warCost || 0)) / Math.max(1, e.gdp) : 0, oil: e.oilCurve, mus: s.demo.mus };
  };
})();
