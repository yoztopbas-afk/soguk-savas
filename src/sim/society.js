// V0.10 Aşama 6: toplumun gelişme aşamaları (CW.Society).
// Toplum tarihe göre değil gelişmişliğine göre değişir: temel ihtiyaçlar (0) → tüketim toplumu (1) → eğitimli toplum (2) → gelişmiş toplum (3).
// Düzey sürekli bir sayıdır (0–3): yaşam standardı (econ.ls) ve birikmiş eğitim (s.soc.edu: sosyal harcamayla dolar).
// Aşama, memnuniyet kalemlerinin ağırlığını değiştirir (Politics.repSatParts). Başarı cezalandırılmaz: gelişmişliğin kendisi
// adlandırılmış bir artı kalemdir ve yeni beklentiler karşılandığında ağırlık artıyı da büyütür. Rastgelelik kullanmaz.
(function () {
  'use strict';
  var S = CW.Society = {};
  var T = function () { return CW.TUNE.soc; };
  S.STAGES = [
    { name: 'Temel ihtiyaçlar', txt: 'Halk önce ekmek, kömür ve bir oda istiyor.', want: 'gıda, fiyat desteği, barınma' },
    { name: 'Tüketim toplumu', txt: 'Karnı doyan aileler buzdolabı, televizyon ve kendilerine ait bir daire bekliyor.', want: 'raflarda mal, ücret, konut kalitesi' },
    { name: 'Eğitimli toplum', txt: 'Üniversiteyi bitiren kuşak kariyer, teknoloji ve daha az gözetim istiyor.', want: 'iyi hizmet, kişisel özgürlük, daha az baskı' },
    { name: 'Gelişmiş toplum', txt: 'Yurttaşlar yönetimde söz ve Batı düzeyinde hizmet istiyor.', want: 'siyasi katılım, hukuk, hizmet kalitesi' }
  ];
  // Kalem ağırlıkları, aşamalar arasında doğrusal geçişle (KALİBRASYON). Yazılmayan kalem değişmez.
  S.W = { food: [1.2, 1, 0.9, 0.8], foodsub: [1.3, 1, 0.6, 0.3], 'short': [1, 1.08, 1, 0.9], wages: [1, 1.2, 1, 0.8], social: [1, 1, 1.2, 1.4], free: [0.6, 1, 1.5, 2], sec: [0.9, 1, 1.25, 1.5], progress: [1, 1.1, 1, 0.9] };
  S.level = function (s) { var e = s.econ, edu = s.soc ? s.soc.edu : 0; return CW.clamp((e.ls - 1) * T().ls + Math.min(T().eduMax, edu * T().edu), 0, 3); };
  S.stage = function (s) { return Math.min(3, Math.floor(S.level(s) + 1e-9)); };
  S.weight = function (lv, k) { var w = S.W[k]; if (!w) return 1; var i = Math.min(2, Math.floor(lv)), f = lv - i; return w[i] + (w[i + 1] - w[i]) * f; };
  // Memnuniyet kalemlerine uygula (Politics.repSatParts içinden)
  var memo = { lv: -1, w: null }; // aynı ayda bütün cumhuriyetler aynı ağırlıkları kullanır (yalnızca hız)
  S.apply = function (s, parts, lv) { if (memo.lv !== lv) { memo.w = {}; Object.keys(S.W).forEach(function (k) { memo.w[k] = S.weight(lv, k); }); memo.lv = lv; } var mw = memo.w; for (var i = 0; i < parts.length; i++) { var p = parts[i], w = mw[p[2]]; if (w !== undefined && w !== 1 && p[1]) p[1] *= w; } parts.push(['Gelişmişliğin kazanımları', T().gain * lv, 'devel']); return parts; };
  S.month = function (s) {
    if (!s.soc) s.soc = { edu: 0, top: S.stage(s) };
    s.soc.edu = CW.round(Math.min(3, s.soc.edu + s.econ.policy.social / 0.06 / 120), 5); // başlangıç politikasıyla on yılda 1
    var g = S.stage(s); if (g <= s.soc.top) return; s.soc.top = g; s.soc.since = s.t;
    CW.hist(s, 'Sovyet toplumu yeni bir aşamaya girdi: ' + S.STAGES[g].name.toLocaleLowerCase('tr') + '.', 2, 'politics');
    CW.note(s, 'politics', 'Toplum değişiyor: ' + S.STAGES[g].name, S.STAGES[g].txt + ' Bundan sonra memnuniyette ağırlığı artanlar: ' + S.STAGES[g].want + '. Bu beklentiler karşılandığında kazandırdıkları da büyür.', 'politics', true);
  };
  // Oyuncunun gördüğü: aşama, sonraki aşamaya yol ve şu anki beklentilerin karşılanma durumu
  S.view = function (s) {
    var lv = S.level(s), g = S.stage(s), L = s.laws, e = s.econ, P = e.policy, c = [];
    var add = function (t, ok) { c.push({ t: t, ok: ok }); };
    if (g === 0) { add('Gıda yeterli', e.foodBal >= 0.98); add('Gıda fiyat desteği', P.foodSub >= 1); }
    if (g <= 1) { add('Raflar dolu (kıtlık 15 altında)', e.shortage < 0.15); if (g === 1) add('Ücretler dondurulmamış', P.wages >= 0); }
    if (g >= 2) { add('Eğitim ve sağlık payı en az %7', P.social >= 0.07); add('Güvenlik aygıtı sınırlandırılmış', L.security >= 2); }
    if (g === 2) add('Kişisel haklar genişletilmiş', L.rights >= 1);
    if (g === 3) add('Siyasi katılım genişletilmiş', L.participation >= 1);
    var up = Object.keys(S.W).filter(function (k) { return S.weight(lv, k) >= 1.08; }), dn = Object.keys(S.W).filter(function (k) { return S.weight(lv, k) <= 0.92; });
    return { lv: lv, g: g, st: S.STAGES[g], next: g < 3 ? S.STAGES[g + 1] : null, pct: g < 3 ? Math.round((lv - g) * 100) : 100, wants: c, up: up, dn: dn };
  };
})();
