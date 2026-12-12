// V0.8.3: denge katsayıları tek yerde (KALİBRASYON). Oyun dengesini değiştirmek için önce buraya bakın.
// KAPSAM: şimdilik yalnızca V0.8.1–V0.8.3'te eklenen ya da yeniden ayarlanan katsayılar burada. V0.1–V0.8 arasındaki
// eski katsayıların çoğu hâlâ kendi modüllerinde (yanlarında "KALİBRASYON" notuyla) duruyor; taşındıkça bu dosya büyüyecek.
// Kural: bir katsayı buraya taşındığında modüldeki sabit silinir ve CW.TUNE okunur (iki yerde aynı sayı tutulmaz).
(function () {
  'use strict';
  CW.TUNE = {
    // --- Kıtlık (economy.js, politics.js) ---
    short: {
      satSlope: 40,        // kıtlık 0–0.3 arası: memnuniyet −40 × kıtlık
      satKnee: 0.3,        // bu noktadan sonra eğri yumuşar
      satAfterKnee: 22,    // 0.3 üstü: −12 − 22 × (kıtlık − 0.3); kıtlık 1,0'da −27 (V0.8.2'de −40'tı)
      dragKnee: 0.3,       // kıtlığın büyümeyi frenlemeye başladığı düzey
      dragSlope: 0.05,     // büyüme freni: 0.05 × (kıtlık − 0.3)
      dragChronic: 0.004,  // her kronik kıtlık yılı için ek fren
      dragMax: 0.06        // fren tavanı (yıllık büyümeden en fazla 6 puan)
    },
    // --- Döviz ve dış ticaret (economy.js, influence.js) ---
    fx: {
      energyMkt0: 2500,    // dünya enerji pazarının Sovyet satışını emme ölçeği, 1953 (milyon $/ay; ~30 milyar $/yıl). Satış bu ölçeğe yaklaştıkça
                           // ek satışın getirisi azalır: 1988'de ~7 milyar $/ay, 2006'da ~12 milyar $/ay (tarihsel Sovyet/Rusya satışları bunun altında)
      energyMktGrow: 0.03, // yıllık pazar büyümesi
      absorbOn: 0.04,      // ithalat politikası açıkken rezerv hedefi üstündeki fazlanın aylık harcanma oranı
      absorbOnMax: 2.5,    // rezerv hedefin çok üstündeyse oran en fazla bu kat hızlanır
      absorbOff: 0.02,     // politika kapalıyken: hedefin 2 katı üstündeki fazlanın aylık harcanma oranı
      freezeMonths: 36,    // petrol çöküşünde "ithalatı kıs" seçeneğinin süresi
      freezeMult: 0.4,     // kısıntı süresince makine ve tüketim malı ithalatı çarpanı
      surplusShare: 0.25   // "döviz birikti" dosyasında seçeneklerin rezervden aldığı pay
    },
    // --- Diplomasi (diplomacy.js) ---
    dip: {
      refSD: 0.06,             // referandum sonucunun belirsizliği (standart sapma)
      lenderCapGdp: 10,        // tek bir alacaklının toplam kredisi: GSYH (milyar $) × 10 milyon $
      techCooldown: 60,        // aynı alacaklıdan aynı alanda teknoloji transferi aralığı (ay)
      armsGap: 48              // silah sınırlama aşamaları arası en kısa süre (ay)
    }
  };
})();
