// V0.11.3: reformun hızı ve bedeli (CW.Reform).
// - Kazanç birden gelmez: planlama ve mülkiyet reformunun verim artışı (e.refGap) yıllar içinde yerleşir; üst üste reform yerleşmeyi yavaşlatır.
// - Sancı (e.trans): her ekonomik yasa adımı geçici işsizlik ve belirsizlik yükü getirir. Tek adım hafiftir, kısa sürede üst üste binen adımlar orantısız ağırlaşır; sosyal harcama yumuşatır.
// - Alışma (e.freeHab): basın, haklar ve katılımın memnuniyet katkısının bir bölümü zamanla olağan sayılır.
// Rastgelelik kullanmaz; yasa değişmeyen oyunda etkisi yoktur. Katsayılar CW.TUNE.reform.
(function () {
  'use strict';
  var R = CW.Reform = {}, T = function () { return CW.TUNE.reform; };
  R.free = function (L) { return 2 * L.press + 2 * L.rights + 3 * L.participation; };
  // Bir yasa adımının getirdiği yük: yürürlüğe giren, önerilen ve bekleyen yasada aynı hesap
  R.load = function (law, from, to) { return CW.Economy.ECOLAWS.indexOf(law) >= 0 && to > from ? (T().w[law] || 0.5) * (law === 'prices' && to === 2 ? 1.5 : 1) * (to - from) : 0; };
  R.onLaw = function (s, law, old, to) {
    var e = s.econ; if (CW.Economy.ECOLAWS.indexOf(law) < 0) return; var B = CW.deep(s.laws); B[law] = old;
    var d = CW.Economy.sysCore(s, s.laws) - CW.Economy.sysCore(s, B); e.refGap = CW.round(Math.max(0, (e.refGap || 0) + d), 5);
    if (to > old) e.trans = CW.round((e.trans || 0) + R.load(law, old, to), 4);
  };
  R.months = function (s) { return T().settle * (1 + T().slow * Math.max(0, (s.econ.trans || 0) - 2)); };
  R.month = function (s) {
    var e = s.econ, f = R.free(s.laws); if (e.refGap) { e.refGap *= 1 - 1 / R.months(s); if (e.refGap < 0.0005) e.refGap = 0; }
    if (e.trans) { e.trans *= T().fade; if (e.trans < 0.05) e.trans = 0; }
    if (e.freeHab === undefined) e.freeHab = 0; e.freeHab += (f - e.freeHab) / T().habit; if (Math.abs(e.freeHab) < 1e-4) e.freeHab = 0;
  };
  R.effLoss = function (e) { return (e.refGap || 0) + Math.min(T().effMax, T().eff * (e.trans || 0)); };
  R.soft = function (s) { return 1 - CW.clamp((s.econ.policy.social - 0.06) / 0.06, 0, 1) * T().social; };
  R.pain = function (s, load) { var x = load === undefined ? s.econ.trans || 0 : load; return x ? -Math.min(T().painMax, T().pain * Math.pow(x, T().pow)) * R.soft(s) : 0; };
  R.freeTerm = function (s) { return R.free(s.laws) - T().taken * Math.min(R.free(s.laws), s.econ.freeHab || 0); };
  // Yeni bir adımın getireceği ek sancı (öneri ekranı)
  R.preview = function (s, laws) {
    var add = CW.sum(laws, function (x) { return R.load(x.law, s.laws[x.law], x.to); });
    var wait = CW.sum(s.pendingLaws, function (p) { return laws.some(function (x) { return x.law === p.law; }) ? 0 : R.load(p.law, s.laws[p.law], p.to); }), now = (s.econ.trans || 0) + wait;
    return { add: add, now: now, pain: R.pain(s, now + add), was: R.pain(s, now) };
  };
})();
