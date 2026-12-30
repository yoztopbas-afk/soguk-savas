// V0.12.1: yaşam standardının beş göstergesi (CW.Living). Yalnız okur: oyunun zaten hesapladığı sayılardan türer, yönetilmez ve ayrı bir etkisi yoktur.
// Raf ve hizmet ölçüleri CW.Welfare ile aynı kaynaktan (Society.quality, econ.shortage) gelir; iki ekran çelişmez. 100 = gelişmiş bir ülkenin düzeyi.
(function () {
  'use strict';
  var V = CW.Living = {}, E = CW.Economy, c1 = function (v) { return CW.clamp(v, 0, 1); };
  var share = function (s, k) { var e = s.econ, tot = CW.sum(Object.values(e.inv), function (x) { return x; }) || 1; return e.inv[k] / tot * e.policy.invest; };
  // Her gösterge: puan ve kalemler [yükseltince yazılan, düşürünce yazılan, katkı]
  V.parts = function (s) {
    var e = s.econ, q = CW.Society.quality(s).r, P = e.shortParts || {}, full = CW.TUNE.welfare.full, L = CW.Loop, lv = CW.Society.level(s), F = CW.TUNE.living, force = function (k) { return L ? L.force(s, k) : 0; };
    var infra = e.sec.infra.out / 8 * 189 / Math.max(1, E.pop(s)) / (1 + F.trans * lv), car = Math.min(F.carMax, (force('auto') + (((s.fx || {}).built || []).some(function (b) { return b.k === 'auto'; }) ? 1 : 0)) * F.car), law = E.varLaw(s), vr = E.variety(s);
    var house = share(s, 'housing') / 0.0108 - 1, prog = e.programs.some(function (p) { return p.id === 'housing'; }) ? 0.4 : 0;
    return [
      { k: 'temel', name: 'Temel ihtiyaçlar', v: c1(0.55 * c1((e.foodBal - 0.7) / 0.32) + 0.45 * (1 - c1((e.queue || 0) * 2)) - Math.max(0, (e.inflAvg || 0) - 0.03)), P: [['gıda ihtiyacı karşılıyor', 'gıda yetmiyor', e.foodBal >= 0.99 ? 0.1 : (e.foodBal - 0.99) * 3], ['kuyruklar kısa', 'halkın parası maldan fazla, kuyruk var', (P.money || 0) > 0.01 ? -(P.money || 0) * 2 : 0.05], ['', 'fiyatlar hızlı artıyor', -Math.max(0, (e.inflAvg || 0) - 0.03) * 3], ['', 'enerji kesintisi üretimi düşürüyor', -(P.goods || 0) * 2]] },
      { k: 'konut', name: 'Konut', v: c1(q.hous / full), P: [['konuta ayrılan yatırım', 'konuta ayrılan yatırım az', house * 0.5], ['kitlesel konut programı sürüyor', '', prog], ['yurt içi konut yatırımları', '', force('housing') * 0.15], ['', 'nüfus ve beklenti konuttan hızlı büyüyor', -Math.max(0, 1 - q.hous) * 0.6]] },
      { k: 'cesit', name: 'Ürün çeşidi', v: c1(0.5 * c1(1 - vr / 0.15) + 0.5 * c1(q.goods / full) - (P.metal || 0)), P: E.varParts(s).map(function (x) { return [x[0], x[0] + ' az', x[1]]; }).concat([['', 'sabit fiyat ve merkezî plan', -law * 3], ['', 'metal eksiği ev aletlerini azaltıyor', -(P.metal || 0) * 4]]) },
      { k: 'ulasim', name: 'Ulaşım', v: c1(infra / full + car), P: [['altyapı yatırımı', 'altyapıya ayrılan yatırım az', (share(s, 'infra') / 0.0132 - 1) * 0.4], ['otomobil fabrikaları', '', car * 2], ['yeni demiryolu hatları', '', force('rail') * 0.12], ['ulaşım teknolojisi', 'ulaşım teknolojisi geride', (E.useLvl(s, 'transport') - s.sci.us.transport) * 0.15]] },
      { k: 'hizmet', name: 'Sağlık ve eğitim', v: c1(q.serv / full), P: [['sosyal harcama', 'sosyal harcama az', (e.policy.social / 0.06 - 1) * 0.6], ['sağlık ve okul yatırımı', 'sağlık ve okul yatırımı az', (share(s, 'social') / 0.0072 - 1) * 0.3], ['tıptaki ilerleme', 'tıp ABD\'nin gerisinde', (E.useLvl(s, 'medicine') - s.sci.us.medicine) * 0.15]] }
    ];
  };
  V.view = function (s) {
    return V.parts(s).map(function (x) {
      var p = x.P.filter(function (y) { return (y[2] > 0 ? y[0] : y[1]) && Math.abs(y[2]) > 0.005; }).sort(function (a, b) { return Math.abs(b[2]) - Math.abs(a[2]); })[0];
      return { k: x.k, name: x.name, v: Math.round(x.v * 100), up: p ? p[2] > 0 : null, why: p ? (p[2] > 0 ? 'En çok yükselten: ' + p[0] : 'En çok düşüren: ' + p[1]) + '.' : 'Belirgin bir etken yok.' };
    });
  };
})();
