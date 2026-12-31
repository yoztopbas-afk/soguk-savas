// Sovyet ekonomisi: sektörler, iş gücü, sermaye, enerji, gıda, para, fiyatlar, bütçe, borç, döviz.
// Tüm katsayılar KALİBRASYON değerleridir; tarihsel istatistik değildir.
(function () {
  'use strict';
  var S = CW.SECTORS;
  var E = CW.Economy = {};
  var FIELD = { agri: 'agri', energy: 'energy', heavy: 'industry', consumer: 'industry', defense: 'defense', infra: 'transport', housing: 'industry', social: 'medicine' };
  E.PLAN_NAMES = ['Merkezî planlı ekonomi', 'Özerk işletmeli planlı ekonomi', 'Piyasa sosyalizmi', 'Piyasa ekonomisi'];
  E.RUB_USD = 0.25; // 1 milyar ruble iç değerin dünya fiyatlarıyla ~250 milyon $ karşılığı (kalibrasyon)

  E.model = function (s) {
    var L = s.laws, n = E.PLAN_NAMES[L.planning];
    if (L.planning === 0 && L.ownership >= 1) n = 'Kooperatif destekli planlı ekonomi';
    if (L.planning >= 2 && L.ownership >= 3) n = 'Karma ekonomi';
    return n;
  };
  // Birlik ekonomisinin nüfusu: 1953 cumhuriyetleri (sonradan katılanların ayrı bölgesel hesabı var: CW.Union)
  E.pop = function (s) { return CW.sum(Object.values(s.reps).filter(function (r) { return r.status === 'member' && !r.econ; }), function (r) { return r.pop; }); };
  // Bölgesel üretimin merkeze akan payı e.gdp içinde zaten vardır; toplamda bir kez sayılır.
  E.unionTotals = function (s) {
    var e = s.econ, regions = CW.Union ? CW.sum(CW.Union.list(s), CW.Union.gdpR) : 0;
    var center = Math.max(0, e.gdp - (e.repInflow || 0)), real = center + regions, pop = E.popAll(s);
    return { pop: pop, centerPop: E.pop(s), center: center, regions: regions, real: real, nominal: real * e.P, perCap: pop > 0 ? real * 1000 / pop : 0 };
  };
  E.popAll = function (s) { return CW.sum(Object.values(s.reps).filter(function (r) { return r.status === 'member'; }), function (r) { return r.pop; }); };
  E.satellites = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && (c.suStatus === 'satellite' || c.suStatus === 'dependent'); }).length; };
  // V0.9 (§13.1): etki alanının bedeli her müttefikin somut durumundan. Ortalama ~0,2 mlr ₽/yıl (V0.8.8 sabitiyle aynı düzey);
  // istikrarsız, savaş görmüş, Sovyet enerjisine bağımlı ya da halkı hoşnutsuz müttefik daha pahalıdır.
  E.allyCost = function (s) {
    var out = [], cut = s.flags.alliedEnergyCut ? 0.4 : 1, oil = s.econ.oilIdx || 1;
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || (c.suStatus !== 'satellite' && c.suStatus !== 'dependent')) return;
      var dep = s.ties && s.ties[c.id] && s.ties[c.id].SU ? s.ties[c.id].SU.dep || 0 : 0;
      var en = 0.07 * Math.min(2.5, c.gdp / 40) * (0.6 + 0.4 * oil) * cut, st = Math.max(0, 0.6 - c.stab) * 0.25, war = (c.warDamage || 0) * 0.6 + (c.recon > 0 ? 0.05 : 0);
      var dis = CW.Polity && c.pol ? CW.clamp(CW.Polity.discontent(s, c).v || 0, 0, 1) * 0.08 : 0, base = 0.06 + dep / 2000;
      var v = (base + en + st + war + dis) * s.econ.P; out.push({ id: c.id, v: CW.round(v, 3), en: CW.round(en * s.econ.P, 3), st: CW.round((st + dis) * s.econ.P, 3), war: CW.round(war * s.econ.P, 3) });
    });
    return out.sort(function (a, b) { return b.v - a.v; });
  };

  // V0.5.3: ekonomik sistemin ulaşabileceği kişi başı gelir tavanı (ABD = 1).
  // Plan ekonomisi ~0,45 (gerçekte en iyi sosyalist ekonomiler bunu geçemedi); piyasa reformları +0,40'a kadar (Japonya düzeyi ~0,85);
  // bilgisayar ve otomasyon birikimi +0,30'a kadar. Hepsi birden: ~1,15 — çok iyi yönetilen SSCB ABD'yi kişi başında bile geçebilir.
  E.ceilParts = function (s) {
    var L = s.laws, d = s.sci.done, dg = s.econ.digital || 0;
    var Q = [
      ['Ekonomik sistemin temeli (merkezî plan)', 0.45],
      ['Planlama reformu', [0, 0.07, 0.14, 0.18][L.planning]],
      ['Mülkiyet reformu', [0, 0.04, 0.08, 0.12][L.ownership]],
      ['Fiyat reformu', [0, 0.03, 0.05][L.prices]],
      ['Dış ticaretin açılması', [0, 0.02, 0.05][L.foreigntrade]],
      ['Bilgisayar ve otomasyon birikimi', 0.3 * dg]
    ].concat(CW.Grand && CW.Grand.of(s, 'net') && CW.Grand.lv(s, 'net') ? [['Ulusal bilgisayar ağı (merkezî planda)', CW.TUNE.grand.ceil * CW.Grand.share(s, 'net') * [1, 0.6, 0.3, 0][L.planning]]] : []).concat(CW.Late && CW.Late.infoGap(s) > 0 ? [['Bilgi devriminden geri kalma (ABD bilgisayarda önde)', -CW.Late.infoGap(s)]] : []);
    if (s.econ.mkt && s.econ.mkt.e > 0) Q.push(['Kaybedilen pazarlar: makinemizi alan ortaklar gitti', -s.econ.mkt.e * CW.sum(Q, function (p) { return p[1]; })]); // V0.12.3: dar pazar daha düşük geliri taşır; yoksa tavandaki ekonomide kayıp kendiliğinden kapanıyordu
    return Q;
  };
  E.catchNow = function (s) { var e = s.econ; if (e.catchRatio) return e.catchRatio; return (e.gdp * 3.8 / Math.max(50, E.pop(s))) / E.usPc(s); };
  // V0.11.4: ABD'nin ulaştığı en yüksek kişi başı gelir. Teknoloji sınırı krizle geri gitmez: tavan, sistem verimi ve yakalama hızı bu zirveye bakar;
  // ekonomik zafer, refah puanı ve ekrandaki "ABD'nin yüzde kaçı" bugünkü orana (catchRatio) bakmayı sürdürür.
  E.usPc = function (s, gdp, t) { return (gdp === undefined ? s.us.gdp : gdp) / (160 * Math.pow(1.012, (t === undefined ? s.t : t) / 12)); };
  // Eski kayıtta zirve: istatistiklerdeki en yüksek değer, yoksa bugünkü (yalnız okur)
  E.peakOf = function (s) { return (s.stats || []).reduce(function (m, x) { return x && x.ugdp > 0 && x.t <= s.t ? Math.max(m, E.usPc(s, x.ugdp, x.t)) : m; }, E.usPc(s)); };
  E.peakNow = function (s) { var e = s.econ; return e.peakRatio || E.catchNow(s) * E.usPc(s) / Math.max(E.usPc(s), e.usPeak || E.peakOf(s)); };
  E.ceiling = function (s) { return CW.sum(E.ceilParts(s), function (p) { return p[1]; }); };
  // Dijital birikim: bilgisayar seviyesi, otomasyon ve OGAS ile hedeflenir; yerleşmesi yıllar sürer (yarı ömür ~5 yıl).
  E.digitalTarget = function (s) {
    var d = s.sci.done, c = CW.clamp((s.sci.lvl.computing - 1.5) / 6, 0, 1);
    return CW.clamp(c * (0.45 + (d.indexOf('automation') >= 0 ? 0.25 : 0) + 0.3 * E.netShare(s) + (s.flags.microelec ? 0.15 : 0)), 0, 1);
  };
  // Bürokratik durgunluk: son ekonomi reformundan sonra birikir. V0.10.1: reform onu bir ayda silmez; reform anındaki
  // düzeyden (flags.stagFrom) kademeli iner. Aya bağlı saf hesap olduğu için önizleme ve tahmin de aynı sonucu görür.
  E.stagAt = function (s) {
    var S = CW.TUNE.stag, m = s.t - (s.flags.lastReform || 0);
    return Math.max(CW.clamp(S.rate * (m / 12 - S.grace), 0, S.max), (s.flags.stagFrom || 0) - S.heal * m, 0);
  };
  // Yalnız ekonomi yasaları reform sayılır; bir yasanın daha önce yürürlükte olmuş düzeyine dönmek sayılmaz (ileri geri değiştirmek kazanç vermez).
  E.ECOLAWS = ['planning', 'ownership', 'prices', 'foreigntrade', 'agri'];
  E.reformDone = function (s, law, old, to) {
    if (E.ECOLAWS.indexOf(law) < 0) return false;
    var A = s.flags.ecoSeen || (s.flags.ecoSeen = {}), L = A[law] || (A[law] = [CW.DATA.lawStart[law]]);
    if (L.indexOf(old) < 0) L.push(old); if (L.indexOf(to) >= 0) return false;
    L.push(to); s.flags.stagFrom = E.stagAt(s); s.flags.lastReform = s.t; return true;
  };
  // Planlama karmaşıklığı: ekonomi büyüdükçe merkezî planın yükü artar; bilgisayar ve reform azaltır
  // V0.12.1: ulusal bilgisayar ağının biten payı 0–1 (sim/grand.js); eski kayıtta biten OGAS 1 sayılır
  E.netShare = function (s) { return CW.Grand ? CW.Grand.share(s, 'net') : s.sci.done.indexOf('ogas') >= 0 ? 1 : 0; };
  E.addK = function (s, k, v) { s.econ.sec[k].K += v * s.econ.gdp / s.econ.gdp0; };
  E.planDrag = function (s, L) {
    var e = s.econ, og = E.netShare(s), G = CW.TUNE.grand, compL = Math.min(s.sci.lvl.computing, s.sci.us.computing + 1), comp = Math.max(0.55 - G.floor * og, 1 - 0.05 * (compL - 0.5) - G.drag * og);
    return 0.17 * [1, 0.65, 0.35, 0.1][L.planning] * Math.log(Math.max(1, e.gdp / e.gdp0)) * comp;
  };
  // V0.12: merkezî planlamanın karşılığı. Devlet kaynağı tek emirle kaydırır: büyük projeler hızlanır, dış şok yumuşar. Yatırım israfı ekonomi büyüdükçe doğar (sanayileşme yıllarında yoktur).
  E.cmd = function (s, k, L) { return CW.TUNE.cmd[k][(L || s.laws).planning]; };
  E.planWaste = function (s, L) { var t = CW.TUNE.cmd, e = s.econ; return (L || s.laws).planning === 0 ? t.waste * CW.clamp(Math.log(Math.max(1, e.gdp / e.gdp0)) / Math.log(t.size), 0, 1) * (1 - CW.TUNE.grand.waste * E.netShare(s)) : 0; };
  // Yasanın bugünkü artıları ve bedeli, ekran için: { up: [..], down: [..] }
  E.planView = function (s, lv) {
    var L = Object.assign({}, s.laws, { planning: lv }), p = function (v) { v = CW.round(v * 100, 1); return '%' + CW.fmt(v, v % 1 ? 1 : 0); }, up = [], dn = [], f = E.cmd(s, 'fast', L), c = E.cmd(s, 'cheap', L), k = E.cmd(s, 'shock', L), b = [0, 0.06, 0.12, 0.15][lv], d = E.planDrag(s, L), w = E.planWaste(s, L);
    if (f) up.push('devlet programları, yurt içi yatırım, silah ve uzay projeleri ' + p(f) + ' daha hızlı'); if (c) up.push('yurt içi yatırım ' + p(c) + ' ucuz'); if (k < 1) up.push('döviz ve enerji darlığında üretim kaybı ' + p(1 - k) + ' az'); up.push('işletme kârının ' + CW.ek(p(E.cmd(s, 'profit', L)), 'si') + ' bütçeye kalır'); if (b) up.push('verim +' + p(b)); if (lv) up.push('raflarda çeşit artar, teknoloji daha hızlı yayılır');
    if (d >= 0.001) dn.push('planın yükü üretimi ' + p(d) + ' düşük tutar'); if (w >= 0.001) dn.push('yatırımın ' + CW.ek(p(w), 'si') + ' israf olur'); if (!lv) dn.push('raflarda çeşit az'); else dn.push('kârın kalanı işletmelerde yatırıma gider, bütçe geliri azalır'); if (k > 1) dn.push('döviz ve enerji darlığında üretim kaybı ' + p(k - 1) + ' çok'); return { up: up, down: dn };
  };
  E.sysCore = function (s, L) { return [1.0, 1.06, 1.12, 1.15][L.planning] + [0, 0.02, 0.035, 0.05][L.ownership] + L.foreigntrade * 0.01 - E.planDrag(s, L); };
  E.sysEff = function (s) {
    var e = s.econ, L = s.laws;
    var base = [1.0, 1.06, 1.12, 1.15][L.planning] + [0, 0.02, 0.035, 0.05][L.ownership] + L.foreigntrade * 0.01;
    e.drag = E.planDrag(s, L);
    e.stag = E.stagAt(s);
    var gulag = L.security === 0 ? 0.02 : 0;
    var hs = 0.01; // V0.9 karar A: ekonomi başkanının yeteneği verimliliği değiştirmez; 1953 değeri sabit (KALİBRASYON)
    var aut = (s.inst.economy.autonomy - 1) * 0.01;
    // V0.8.1: kıtlığın gerçek sonuçları — alınacak mal yoksa çalışma isteği düşer; kronik kıtlık bunu kalıcılaştırır
    var TS = CW.TUNE.short; e.shortDrag = Math.min(TS.dragMax, TS.dragSlope * Math.max(0, (e.shortage || 0) - TS.dragKnee) + TS.dragChronic * (e.shortAcc || 0)); // en fazla %6 (kalibrasyon: kıtlık sarmalı yaratmamalı)
    e.slackDrag = CW.TUNE.loop.slackEff * E.slack(e); // V0.11.1: para darlığında mal satılamaz
    return base - e.drag - e.shock - e.stag - gulag + hs + aut - e.shortDrag - e.slackDrag - (e.mkt ? e.mkt.e : 0) - CW.Reform.effLoss(e) + (CW.Line ? CW.Line.eff(s, 'eff') : 0); // V0.10.3: teknokrat çizginin küçük artısı
  };

  // V0.11.4: büyümeyi aşağı çeken kalemler, aylık hesabın kullandığı değerlerle: [anahtar, ad, bugünkü değer (eksi = frenliyor), 1 = ekonomik sistemin kendisi (yatırımla giderilmez)].
  // Yeni bir verim kaybı eklenirse buraya da yazılır (sysEff ile toplamı testle denetlenir). Tahmin kopyasında e.off içine yazılan anahtar o freni kapatır, oyunda e.off hiç yoktur.
  E.effTerms = function (s) {
    var e = s.econ, L = s.laws, w = e.ceil ? -0.3 * Math.max(0, E.peakNow(s) - Math.max(0.55, 0.75 * e.ceil)) : 0;
    return [
      ['drag', 'Merkezî planlamanın yükü: ekonomi büyüdükçe her şeyi merkezden yönetmek zorlaşıyor', -(e.drag || 0), 1],
      ['stag', 'Bürokratik durgunluk: uzun süredir yeni ekonomi reformu yok', -(e.stag || 0), 1],
      ['ceil', 'Gelir, ekonomik sistemin taşıyabildiği tavana dayandı', w, 1],
      ['shock', 'Reform geçişinin sarsıntısı', -(e.shock || 0) - CW.Reform.effLoss(e), 1],
      ['short', 'Boş raflar çalışma isteğini düşürüyor', -(e.shortDrag || 0)],
      ['slack', 'Para darlığı: üretilen mal satılamıyor', -(e.slackDrag || 0)],
      ['mkt', 'Kaybedilen pazarlar: makinemizi alan ortaklar gitti', -(e.mkt ? e.mkt.e : 0)],
      ['sec', 'Zorunlu çalışma düzeni', L.security === 0 ? -0.02 : 0, 1],
      ['line', 'Yönetim çizgisinin verime etkisi', CW.Line ? CW.Line.eff(s, 'eff') : 0, 1],
      ['gap', 'Eski kayıttan yeni verim hesabına geçiş', -E.gapLeft(s), 1]
    ];
  };
  E.trend = function (s, peak) { return (-0.006 + 0.03 * Math.exp(-s.t / 200)) * CW.clamp(1.3 - (peak || 0.3), -0.3, 1); };
  E.erode = function (peak, ceil) { return peak > ceil ? Math.min(0.005, 0.024 * (peak / ceil - 1)) : 0; };
  E.brakes = function (s) {
    var e = s.econ, pk = E.peakNow(s), K = 0, less = 0, m = CW.Society ? CW.Society.moralFx(s).prod : 0, R = CW.Supply;
    S.forEach(function (k) { K += e.sec[k].K; if (e.invK) less += Math.min(0, e.invK[k] - 0.045 * e.sec[k].K); });
    return E.effTerms(s).map(function (x) { return x[0] === 'ceil' ? [x[0], x[1], x[2] - 12 * E.erode(pk, e.ceil || 9), x[3]] : x; }).concat([
      ['trend', 'Yeni teknoloji üretime yavaş geçiyor', Math.min(0, E.trend(s, pk))],
      ['cap', 'Yatırım, eskiyen makineleri yenilemeye yetmiyor', less / Math.max(1, K)],
      ['energy', 'Enerji üretimi ihtiyacı karşılamıyor', (e.energyCon || 1) - 1],
      ['metal', R && R.slow(s, 'iron') < R.slow(s, 'metal') ? 'Kömür ve demir eksiği yatırımı yavaşlatıyor' : 'Metal eksiği üretimi ve yatırımı yavaşlatıyor', R ? R.secMult(s, 'heavy') - 1 - R.goodsCut(s) : 0],
      ['fx', 'Döviz geliri düştü: ithal parça ve mal yetmiyor', CW.Market ? -CW.Market.fxCut(s) : 0],
      ['debt', 'Ağır borç yatırımın parasını çekiyor', -(e.debtDrag || 0)],
      ['moral', 'Halkın çalışma isteği düşük', Math.min(0, m)],
      ['harvest', 'Zayıf hasat', Math.min(0, (e.harvest || 1) - 1)]
    ]);
  };
  // V0.11.4: tavanın ölçüsü değişince eski kayıtta verim birden sıçramasın: aradaki fark (e.effGap) ilk ayda kaydedilir ve TUNE.sys.settle ayda sıfıra iner.
  // Yeni oyunda fark sıfırdır, alan oluşmaz. sysEff artışına genel sınır konmaz: hızlı reformun kazancını siliyordu (ölçüldü).
  E.gapLeft = function (s) { var e = s.econ; return e.effGap ? e.effGap * CW.clamp(1 - (s.t - e.effGapT) / CW.TUNE.sys.settle, 0, 1) : 0; };

  // V0.9 (§13.4): keşif ile ekonomide kullanım ayrı süreçler. Üretim verimliliği araştırma düzeyinden değil yaygınlaşma
  // düzeyinden (s.sci.dif) hesaplanır; yaygınlaşma araştırmayı gecikmeyle izler, hızı yatırım, eğitim ve sosyal harcama,
  // bilgisayar altyapısı, teknoloji ithalatı ve planlama yasalarına bağlıdır. DIFLAG: müdahalesiz oyundaki ortalama gecikme
  // (KALİBRASYON: pasif oyunun üretimi V0.8.8 ile aynı kalsın diye eklenir; oyuncu yaygınlaşmayı hızlandırırsa kazanır).
  E.DIFLAG = 0.45;
  // V0.11.1: para darlığı (0–0,7). Bütçe fazlası hazinede birikince halkın elindeki para malı almaya yetmez.
  E.slack = function (e) { var T = CW.TUNE.loop; return CW.clamp(-(e.overhang || 0) - T.slackKnee, 0, T.slackMax); };
  // Çeşit ve kalite eksiği: kuyruk olmasa da sabit fiyat ve merkezî planla raflar tam dolmaz
  // V0.12.1: açığın büyüklüğünü yasa belirler; tüketim yatırımı, otomobil ve elektronik fabrikaları, ithal mal ve bilgisayar birikimi (e.vary) onu yıllar içinde daraltır, ihmal genişletir.
  // Çaba yasanın açığını bütünüyle kapatamaz (varLeft): aynı çabayla reform her zaman daha dolu raf verir.
  E.varLaw = function (s, L) { var T = CW.TUNE.loop; L = L || s.laws; var g = T.varPrices[L.prices] + T.varPlan[L.planning]; return g + T.varStag * g / 0.11 * (s.econ.stag || 0); };
  E.variety = function (s) { var T = CW.TUNE.loop, g = E.varLaw(s); return Math.max(0, g * T.varLeft, g * (1 - (s.econ.vary || 0)) - (CW.HomeInv ? CW.HomeInv.varCut(s) : 0)); };
  // Çabanın kalemleri: [ad, hedefe katkısı]
  E.varParts = function (s) {
    var e = s.econ, T = CW.TUNE.loop.vary, tot = CW.sum(S, function (k) { return e.inv[k]; }) || 1, rel = e.inv.consumer / tot * e.policy.invest / T.ref, im = (e.consImpR || 0) / Math.max(1, e.sec.consumer.out), L = CW.Loop, f = L ? L.force(s, 'auto') + L.force(s, 'elec') + L.force(s, 'factory') * 0.5 : 0;
    return [['tüketim sanayisine yatırım', T.cons * CW.clamp(rel - 1, -1, 1.5)], ['otomobil, elektronik ve tüketim malı fabrikaları', Math.min(T.plantMax, f * T.plant)], ['ithal tüketim malı', T.imp * CW.clamp(im / T.impRef, 0, 1)], ['bilgisayar birikimi', T.dig * (e.digital || 0)]];
  };
  E.varTarget = function (s) { return CW.clamp(CW.sum(E.varParts(s), function (x) { return x[1]; }), CW.TUNE.loop.vary.min, CW.TUNE.loop.vary.max); };
  E.varMonth = function (s) { var e = s.econ, v = e.vary || 0, g = E.varTarget(s), T = CW.TUNE.loop.vary; e.vary = CW.round(v + (g - v) / (g > v ? T.up : T.down), 5); };
  E.varTxt = function (s) {
    var g = E.varLaw(s), v = s.econ.vary || 0, P = E.varParts(s).sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); }), t = E.varTarget(s), p = P[0]; if (g < 0.005) return 'Raflarda çeşit eksiği yok: fiyatlar ve planlama serbest.';
    return 'Raflarda çeşit eksiği %' + CW.fmt(E.variety(s) * 100, 1) + '. Bunun kaynağı fiyat ve planlama yasası (%' + CW.fmt(g * 100, 1) + '); ' + (v >= 0 ? 'çabanız bunun ' + CW.ek('%' + CW.fmt(Math.max(0, 1 - E.variety(s) / g) * 100), 'i') + ' kapattı' : 'ihmal açığı büyüttü') + '. ' + (Math.abs(t - v) < 0.01 ? 'Şimdilik değişmiyor' : t > v ? 'Yavaş yavaş azalıyor' : 'Yavaş yavaş artıyor') + (Math.abs(p[1]) > 0.005 ? '; en büyük etki: ' + p[0] + (p[1] < 0 ? ' az' : '') : '') + '.';
  };
  E.difRate = function (s) {
    var e = s.econ, P = e.policy, L = s.laws, dig = e.digital || 0;
    var inv = Math.sqrt(Math.max(0.02, P.invest) / 0.12), soc = 0.85 + 0.15 * Math.sqrt(Math.max(0.01, P.social) / 0.06);
    return CW.clamp((1 / 36) * inv * soc * (1 + 0.4 * dig) * (s.flags.microelec ? 1.15 : 1) * (P.techImports && !s.us.cocom ? 1.12 : P.techImports ? 1.04 : 1) * [1, 1.04, 1.08, 1.1][L.planning || 0], 1 / 120, 1 / 12);
  };
  E.diffuse = function (s) {
    var sc = s.sci; if (!sc.dif) { sc.dif = {}; Object.keys(sc.lvl).forEach(function (f) { sc.dif[f] = sc.lvl[f]; }); }
    var r = E.difRate(s); s.econ.difRate = CW.round(r * 12, 3);
    Object.keys(sc.lvl).forEach(function (f) { if (sc.dif[f] === undefined) sc.dif[f] = sc.lvl[f]; sc.dif[f] = CW.round(sc.dif[f] + (sc.lvl[f] - sc.dif[f]) * r, 4); });
  };
  E.useLvl = function (s, f) { var sc = s.sci; return sc.dif && sc.dif[f] !== undefined ? Math.min(sc.lvl[f], sc.dif[f] + E.DIFLAG) : sc.lvl[f]; };
  E.techMult = function (s, k) {
    var f = FIELD[k], us = s.sci.us[f], lv = Math.min(E.useLvl(s, f), us + 1.5), st = CW.DATA.fields[f].start; // sınırın ötesi üretime yavaş yansır
    var m = 1 + 0.07 * (lv - st);
    var gap = Math.max(0, us - lv - 0.5); m *= (1 - 0.05 * gap);
    var d = s.sci.done;
    if (k === 'agri' && d.indexOf('agrochem') >= 0) m *= 1.1; if (k === 'agri' && CW.Loop) m *= 1 + CW.Loop.fert(s); // V0.12.1: kimya tesisinin gübresi
    if ((k === 'heavy' || k === 'consumer') && d.indexOf('automation') >= 0) m *= 1.08;
    if ((k === 'heavy' || k === 'consumer') && d.indexOf('micro') >= 0) m *= 1.05;
    if (k === 'energy') { if (d.indexOf('npp') >= 0) m *= 1.08; if (d.indexOf('hydro') >= 0) m *= 1.06; if (d.indexOf('fusion') >= 0) m *= 1.1; }
    if (k === 'consumer') m *= [1, 1.05, 1.12, 1.15][s.laws.ownership];
    if (k === 'agri') m *= [1, 1.1, 1.22, 1.3][s.laws.agri];
    return m;
  };

  // Aylık ruble finansmanı: önce vadesi gelen anapara ve bütçe dengesi, sonra hazine, emisyon ve tahvil.
  // Hazine bir döviz rezervi değildir. Eski kayıtlarda geçmiş fazlalar tahmin edilmez; bakiye sıfırdan başlar.
  E.creditTerms = function (e, B) {
    var C = CW.TUNE.credit, nominal = Math.max(1, e.gdp * e.P), due = (B.principalDue || 0) / 12;
    var stress = Math.max(0, (e.domDebt || 0) / nominal - C.debtKnee) + 2 * Math.max(0, (e.inflY || 0) - C.inflationKnee) + 2 * Math.max(0, (B.exp && B.exp.interest || 0) / Math.max(1, B.R || nominal * 0.3) - C.serviceKnee);
    var confidence = 1 / (1 + stress), liquid = Math.max(0, e.M) * C.liquidShare * confidence;
    return { confidence: confidence, available: liquid, monthly: Math.min(liquid, (nominal * C.savingShare / 12 + due) * confidence) };
  };
  // V0.10.3: enflasyonun bütçe kaynağı. Ölçüm: açık sürerken faiz artırmak 3–4 yıl sonra ters tepiyor; kalıcı düşüş açığın kapanmasıyla geliyor.
  var bigGap = function (e) { var B = e.budget; return !!B && B.bal < -0.01 * e.gdp * e.P; };
  E.inflWhy = function (s) { var e = s.econ, f = e.finance; if (!bigGap(e)) return ''; var p = f && f.emission > 0 ? f.emission * 12 / (e.gdp * e.P) : 0; return 'Bütçe açığı GSYH\'nin ' + CW.pct(-e.budget.bal / (e.gdp * e.P), 1) + ' kadarı' + (p > 0.002 ? '; yılda GSYH\'nin ' + CW.pct(p, 1) + ' kadar para basılıyor.' : '.'); };
  E.financing = function (e, B) {
    var bal = B.bal / 12, due = (B.principalDue || 0) / 12, cash = Math.max(0, e.treasury || 0);
    var gap = Math.max(0, due - bal), draw = Math.min(cash, gap), deposit = Math.max(0, bal - due);
    var emission = Math.max(0, -bal - draw - (B.exp && B.exp.projects || 0) / 12) * e.policy.emission; // V0.11.1: yatırım taksiti para basılarak değil borçla ödenir
    var wanted = Math.max(0, gap - draw - emission), terms = E.creditTerms(e, B), bonds = Math.min(wanted, terms.monthly);
    var forced = wanted - bonds;
    return { due: due, draw: draw, deposit: deposit, emission: emission + forced, policyEmission: emission, forcedEmission: forced, bonds: bonds, capacity: terms.monthly, confidence: terms.confidence, cash: cash + deposit - draw };
  };

  // V0.11.4: ithal tüketim malı önce depoya, oradan raflara gider: her ay depodakinin 1/shelfStock'u satılır. Toplam mal korunur (giren = satılan + depoda kalan);
  // bir ay kesilen alım rafı az etkiler, aylarca süren kesintide depo biter ve raflar boşalır. buy ve dönen değer yıllık hızdır (milyar ₽), depo milyar ₽.
  E.consRate = function (usd) { return usd * 12 / 1000 / E.RUB_USD * 0.5; };
  E.consShelf = function (e, buy) {
    var N = CW.TUNE.fx.shelfStock, T = e.trade, last = T && T.imp > 0 && e.impSm > 0 ? E.consRate(e.impSm * T.consImp / T.imp / 12) : buy; // depo kaydı olmayan oyunda: son yılın ortalama alımıyla dengedeki depo (tek ayın kesintisi başlangıcı bozmaz)
    var stk = (e.consStk === undefined ? last / 12 * (N - 1) : e.consStk) + buy / 12, out = stk / N; e.consStk = stk - out; return out * 12;
  };
  E.month = function (s) {
    E.diffuse(s); // V0.9: teknolojinin ekonomide yaygınlaşması
    var funded=null;
    var e = s.econ, P = e.policy, L = s.laws, TA = CW.TUNE.agri, off = e.off || {}; // off: yalnız tahmin kopyasında (E.brakes)
    if (CW.Society) CW.Society.moralMonth(s); var mor = CW.Society ? CW.Society.moralFx(s) : { prod: 0, tfp: 0 }; // V0.11.3 (tarımda düşüşün azı yansır: köylünün kendi bahçesi aynı kalır)
    var pop = E.pop(s); e.popTotal = pop;
    e.labor = pop * 0.505 * (L.security === 0 ? 0.985 : 1) * (1 - Math.min(0.05, s.counters.casualtiesRecent || 0));
    // Hasat (bölgesel) — ulusal tarım çarpanı
    var wsum = 0, hs = 0; Object.values(s.reps).forEach(function (r) { if (r.status !== 'member' || r.econ) return; wsum += r.w.agri; hs += r.w.agri * r.harvest; });
    var harvest = wsum ? hs / wsum : 1, h0 = e.harvest; if (off.harvest) harvest = Math.max(1, harvest); e.harvest = harvest;
    if (h0 !== undefined && Math.abs(harvest - h0) >= 0.03 && !s._fc) { var hp = (harvest / h0 - 1) * (e.sec.agri.out || 0) / Math.max(1, e.gdp); CW.note(s, 'economy', harvest < h0 ? 'Bu yıl hasat zayıf' : 'Bu yıl hasat iyi', 'Tarım üretimi geçen yıla göre %' + CW.fmt(Math.abs(harvest / h0 - 1) * 100) + (harvest < h0 ? ' az' : ' fazla') + '; ekonomiyi yaklaşık %' + CW.fmt(Math.abs(hp) * 100, 1) + (harvest < h0 ? ' küçültür' : ' büyütür') + '. Sebep hava: gelecek hasada kadar sürer, politikanızın sonucu değildir.', 'economy'); }
    // İş gücü dağılımı (yapısal dönüşüm)
    var years = s.t / 12, agriTarget = Math.max(0.17, 0.45 - years * 0.0075 * (1 + 0.3 * L.agri) - 0.03 * (s.sci.lvl.agri - 0.8)); // V0.7: tarihte 1980'de ~%20
    var wk = {}; S.forEach(function (k) { if (k !== 'agri') wk[k] = e.lab0[k] * Math.pow(e.sec[k].K / e.sec[k].K0, 0.5); });
    var Ksum = CW.sum(Object.keys(wk), function (k) { return wk[k]; });
    S.forEach(function (k) {
      var tgt = k === 'agri' ? agriTarget : (1 - agriTarget) * wk[k] / Ksum;
      e.lab[k] += (tgt - e.lab[k]) * 0.02;
    });
    var ls = CW.sum(S, function (k) { return e.lab[k]; }); S.forEach(function (k) { e.lab[k] /= ls; });
    // Üretim
    // Teknoloji sınırına yakınsama: kişi başı gelir ABD'ye yaklaştıkça yakalama büyümesi azalır
    var usPc = E.usPc(s), suPc = e.gdp * 3.8 / Math.max(50, pop);
    var oldSave = e.usPeak === undefined; e.catchRatio = suPc / usPc; e.usPeak = Math.max(e.usPeak || E.peakOf(s), usPc); var peak = e.peakRatio = suPc / e.usPeak;
    // V0.5.3: dijital birikim gecikmeyle yerleşir; sistem tavanını aşan gelir sürdürülemez (karışık strateji testi: tavansız SSCB 2003'te ABD'nin 2,4 katıydı)
    var dT = E.digitalTarget(s); e.digital = (e.digital || 0) + (dT - (e.digital || 0)) * (dT > (e.digital || 0) ? 0.0115 * (CW.Supply ? CW.Supply.secMult(s, 'digital') : 1) : 0.004);
    e.ceil = E.ceiling(s);
    if (peak > e.ceil && !off.ceil) e.tfp *= 1 - E.erode(peak, e.ceil); // ayda en fazla %0,5
    var eff = E.sysEff(s) - 0.3 * Math.max(0, peak - Math.max(0.55, 0.75 * e.ceil));
    if (oldSave) { var gap = 0.3 * (Math.max(0, e.catchRatio - Math.max(0.55, 0.75 * e.ceil)) - Math.max(0, peak - Math.max(0.55, 0.75 * e.ceil))); if (gap > 0.001) { e.effGap = CW.round(gap, 5); e.effGapT = s.t; } }
    if (e.effGap) { var gl = E.gapLeft(s); if (gl > 0) eff -= gl; else { delete e.effGap; delete e.effGapT; } }
    e.sysEff = eff; if (e.off) { E.effTerms(s).forEach(function (x) { if (off[x[0]] && x[2] < 0) eff -= x[2]; }); if (off.moral) mor = { prod: Math.max(0, mor.prod), tfp: Math.max(0, mor.tfp) }; }
    e.tfp = (e.tfp || 1) * (1 + ((off.trend ? Math.max(0, E.trend(s, peak)) : E.trend(s, peak)) + 0.004 * (P.techImports && !s.us.cocom ? 1 : P.techImports ? 0.4 : 0) + 0.002 * L.foreigntrade + 0.005 * (e.digital || 0) + mor.tfp) / 12);
    var ec = off.energy ? 1 : e.energyCon || 1, fxM = CW.Market && !off.fx ? 1 - CW.Market.fxCut(s) : 1; // V0.11.6: döviz geliri düşünce ithal parça yetmez
    var LF = CW.Loop ? CW.Loop.flows(s) : null, LG = LF ? LF.g : { oil: 0, metal: 0, grain: 0, mach: 0, cons: 0 }, metalM = 1 + Math.min(CW.TUNE.loop.metalMax, LG.metal * (CW.Supply ? CW.Supply.spare(s) : 1) / Math.max(1, e.sec.heavy.out + e.sec.consumer.out)); e.loopG = LG; // V0.11.1: ticaretten ve dış tesislerden gelen mal
    var out = {};
    S.forEach(function (k) {
      var sec = e.sec[k];
      var y = sec.A0 * e.tfp * E.techMult(s, k) * eff * (1 + mor.prod * (k === 'agri' && mor.prod < 0 ? 0.3 : 1)) * (k === 'energy' || k === 'agri' ? 1 : fxM) * Math.pow(sec.K, CW.ALPHA) * Math.pow(e.labor * e.lab[k], 1 - CW.ALPHA);
      if (k === 'agri') y *= harvest * (1 + TA.earlyRate * Math.min(years, TA.catchupYears) + TA.lateRate * Math.max(0, years - TA.catchupYears));
      if (k === 'energy') y *= e.oilCurve || 1; // V0.7: petrol eğrisi (Batı Sibirya ve tükenme)
      if (k === 'heavy' || k === 'consumer' || k === 'defense' || k === 'infra') y *= Math.pow(ec, 0.6 * E.cmd(s, 'shock')) * (k === 'infra' ? 1 : metalM);
      if (k === 'consumer' && CW.Supply && !off.metal) y *= 1 - CW.Supply.goodsCut(s); // V0.11.2: metal eksiği elektronik ve ev aletlerini azaltır
      sec.out = y; out[k] = y;
    });
    var repFx = CW.Union ? CW.Union.month(s, out) : 0; // V0.3.1: yeni cumhuriyetlerden mal/hammadde akışı ve döviz
    S.forEach(function (k) { e.sec[k].out = out[k]; });
    e.gdpPrev = e.gdp; e.gdp = CW.sum(S, function (k) { return out[k]; });
    // Enerji dengesi
    var sats = E.satellites(s);
    var need = 0.15 * out.heavy + 0.1 * out.defense + 0.06 * out.consumer + 0.04 * out.agri + 0.06 * out.infra + 0.03 * out.housing;
    var allied = 0.15 * sats * (s.flags.alliedEnergyCut ? 0.4 : 1);
    var enSup = out.energy + LG.oil, surplus = enSup - need - allied;
    e.energyBal = enSup / (need + allied);
    e.energyCon = surplus < 0 ? CW.clamp((enSup - allied) / need, 0.6, 1) : 1;
    // Gıda dengesi ve tahıl ithalatı
    var foodNeed = E.foodNeed(s, pop);
    var foodSup = out.agri * 0.98 + LG.grain; var imp$ = 0; var importedFood = 0;
    var deficit = foodNeed - foodSup;
    if (deficit > 0 && P.grainAuto) {
      var cost$ = deficit * 1000 * E.RUB_USD * e.grainPrice * (CW.Powers ? CW.Powers.grainMult(s) : 1) / 12;
      var afford = Math.max(0, e.reserves - 150);
      var buy = Math.min(cost$, afford);
      importedFood = deficit * (cost$ > 0 ? buy / cost$ : 0); imp$ += buy; e.grainImport = buy * 12;
    } else e.grainImport = 0;
    var res$ = CW.Supply && s.loop && LF ? CW.Supply.month(s, LF) : 0; imp$ += res$; // V0.11.2: metal ve uranyum ihtiyacı, bakanlığın olağan alımı
    var foodAvail = foodSup + importedFood;
    e.foodBal = foodAvail / foodNeed;
    var grainExp$ = e.foodBal > 1.06 ? (foodAvail - foodNeed * 1.04) * 1000 * E.RUB_USD * 0.8 * e.grainPrice / 12 : 0;
    if (grainExp$ > 0) { foodAvail = foodNeed * 1.04; e.foodBal = 1.04; }
    // Döviz (milyon $ / ay). V0.10.2: enerji satışının miktarı (taban fiyatla) ve fiyatı ayrı hesaplanır
    var energyVol$ = Math.max(0, surplus) * 1000 * E.RUB_USD * 0.8 / 12 * (s.sci.done.indexOf('gasexport') >= 0 ? 1.6 : 1);
    // V0.8.3: dünya enerji pazarı sınırsız değil — satış büyüdükçe alıcı bulmak zorlaşır (KALİBRASYON: CW.TUNE.fx.energyMkt0 ve energyMktGrow)
    var TF = CW.TUNE.fx, eCap = TF.energyMkt0 * Math.pow(1 + TF.energyMktGrow, Math.max(0, CW.year(s.t) - 1953)) * (CW.USStrat ? CW.USStrat.energy(s) : 1) * (s.flags.pipeline ? 1.3 : 1) /* V0.9: Avrupa'ya gaz boru hattı pazarı genişletir */, energySold$ = eCap * (1 - Math.exp(-energyVol$ / eCap)); e.energyMkt = energyVol$ > 0 ? energySold$ / energyVol$ : 1;
    e.oilSm = e.oilSm === undefined ? e.oilIdx : e.oilSm + (e.oilIdx - e.oilSm) / TF.contractMonths;
    var energyExp$ = energySold$ * E.energyPrice(s);
    var rawExp$ = out.heavy * 0.02 * 1000 * E.RUB_USD / 12;
    var gold$ = P.gold > 0 ? Math.min(P.gold, e.gold) * 1.15 : 0; if (gold$) { e.gold -= Math.min(P.gold, e.gold); P.gold = 0; }
    var tradeT = E.treatyTrade(s), usT = (CW.USStrat ? CW.USStrat.tradeMult(s) : 1) * (1 + (CW.Loop ? CW.Loop.port(s) : 0)); if (usT !== 1) tradeT = Object.assign({}, tradeT, { exp: tradeT.exp * usT }); // V0.10: ekonomik kuşatma
    var mfgExp$ = E.mfgExp(s, out.heavy) * usT / 12, big = CW.FX && CW.FX.yields ? CW.FX.yields(s) : { exp: 0, goods: 0 }; // V0.10.2: makine ve işlenmiş mal; biten büyük projeler
    var exp$ = energyExp$ + rawExp$ + grainExp$ + tradeT.exp + gold$ + (e.armsExp || 0) / 12 + mfgExp$ + big.exp / 12 + (LF ? LF.invFx / 12 : 0) + repFx;
    if (CW.Market) { imp$ += CW.Market.fxShock(s, (exp$ - gold$) * 12); if (!s._fc) CW.Market.note(s); } // V0.11.6
    var machImp$ = (P.techImports ? 25 + 15 * L.foreigntrade : 0) * (s.us.cocom ? 0.6 : 1) * (1 + e.gdp / e.gdp0 * 0.3);
    var consImp$ = P.consumerImports * 20 * (1 + L.foreigntrade * 0.5);
    // Dış Ticaret Bakanlığı: rezerv hedefin üzerindeyse fazladan Batı malı ve makinesi ithal eder
    var target = 1500 + 6 * (machImp$ + consImp$ + 30);
    // V0.8.3: ithalat politikası kapalı olsa da bakanlık, rezerv hedefin 2 katını aşınca fazlayı yavaşça tüketim malı ve makineye harcar (atıl döviz birikmez)
    e.shortSm = e.shortSm === undefined ? e.shortage || 0 : e.shortSm + ((e.queue === undefined ? e.shortage || 0 : e.queue) - e.shortSm) / TF.shelfMonths; // V0.10.2: ithalat kararı tek ayın değil son ayların raf durumuna bakar
    var fxAuto = !!(s.fx && s.fx.auto); // V0.9.7: bakanlık devredeyse fazlayı yalnız bakanlık harcar (tek mekanizma)
    var autoImp$ = fxAuto ? 0 : P.techImports && e.reserves > target ? (e.reserves - target) * TF.absorbOn * CW.clamp(e.reserves / (3 * target), 1, TF.absorbOnMax) : (e.reserves > target * 2 ? (e.reserves - target * 2) * TF.absorbOff : 0); e.autoImp = autoImp$ * 12;
    if (!fxAuto && autoImp$ > 0) autoImp$ *= 1 + TF.shelfRush * CW.clamp(((e.shortSm || 0) - TF.rushKnee) / 0.4, 0, 1), e.autoImp = autoImp$ * 12; // V0.10.3.1: raflar uzun süredir boşsa fazla döviz daha hızlı mala çevrilir (güvenlik hedefine dokunmaz)
    var rcap = E.resCap(s); if (rcap && e.reserves > rcap) { /* V0.9.5 (A3) atıl rezerv ithalata döner; V0.9.6.1 yıllık birim */ autoImp$ += (e.reserves - rcap) * 0.1; e.autoImp = autoImp$ * 12; }
    var shelf = Math.min(TF.shelfMax, 0.6 + (e.shortSm || 0) * TF.shelfShift); // V0.10.2: raflar boşken fazla döviz önce tüketim malına gider
    consImp$ += autoImp$ * shelf + (e.fxCons || 0); e.fxCons = 0; /* V0.9.7: bakanlığın tüketim malı alımı burada, ithalat olarak bir kez ödenir */
    machImp$ += autoImp$ * (1 - shelf); // KALİBRASYON: aynı dönemde sınırsız makine ithalatı sınırsız verimlilik artışı yaratmaz.
    var importGain = autoImp$ * (1 - shelf) / 1e6; e.tfp = (e.tfp || 1) * (1 + importGain / (1 + importGain / 0.001));
    // V0.4.1: döviz yoksa makine ve tüketim malı ithalatı yapılamaz (rezerv 300 milyon $'ın altında orantılı kısılır)
    if (s.flags.importFreeze !== undefined && s.t < s.flags.importFreeze && CW.FX && e.reserves > Math.max(6000, CW.FX.target(s) * TF.freezeLift)) { s.flags.importFreeze = s.t; if (!s._fc) CW.note(s, 'economy', 'İthalat kısıntısı erken kalktı', 'Rezerv ' + CW.fmt(e.reserves / 1000, 1) + ' milyar $: güvenlik hedefinin iki katını aştı. Rafları boş tutmanın gereği kalmadı.', 'economy'); }
    if (s.flags.importFreeze !== undefined && s.t < s.flags.importFreeze) { machImp$ *= CW.TUNE.fx.freezeMult; consImp$ *= CW.TUNE.fx.freezeMult; }
    var fxRoom = CW.clamp((e.reserves + exp$ - tradeT.imp) / 300, 0, 1);
    if (fxRoom < 1) { machImp$ *= fxRoom; consImp$ *= fxRoom; e.importCut = 1 - fxRoom; } else e.importCut = 0;
    imp$ += machImp$ + consImp$ + tradeT.imp;
    // Dış borç servisi
    var fserv = 0; e.debt.forEach(function (d) { if (d.kind !== 'ext' || d.left <= 0) return; var pay = d.principal * d.rate / 12 + d.principal / d.left; d.pay = pay; fserv += pay; });
    var consSold = E.consShelf(e, E.consRate(consImp$));
    e.trade = { exp: exp$ * 12, imp: imp$ * 12, energyExp: energyExp$ * 12, grainImp: e.grainImport, resImp: res$ * 12, machImp: machImp$ * 12, consImp: consImp$ * 12, rawExp: rawExp$ * 12, mfgExp: mfgExp$ * 12, armsExp: e.armsExp || 0, projExp: big.exp, invExp: LF ? LF.invFx : 0, treatyExp: tradeT.exp * 12, treatyImp: tradeT.imp * 12, debtServ: fserv * 12 };
    e.impSm = e.impSm === undefined ? imp$ * 12 : e.impSm + (imp$ * 12 - e.impSm) / 12; // V0.10.2: güvenlik hedefi tek ayın değil son yılın ithalatına bakar
    e.reserves += exp$ - imp$;
    if (e.reserves >= fserv) {
      e.reserves -= fserv; e.arrears = 0;
      e.debt.forEach(function (d) { if (d.kind !== 'ext' || d.left <= 0) return; d.principal -= d.principal / d.left; d.left--; });
      e.rating = Math.min(85, (e.rating === undefined ? 70 : e.rating) + 0.1);
    } else {
      e.arrears = (e.arrears || 0) + 1;
      // gecikme faizi: ödenmeyen taksit anaparaya eklenir (+2 puan ceza); kredi notu düşer
      e.debt.forEach(function (d) { if (d.kind === 'ext' && d.left > 0) d.principal += d.principal * (d.rate + 0.02) / 12; });
      e.rating = Math.max(0, (e.rating === undefined ? 70 : e.rating) - 6);
      E.arrearsCrisis(s);
    }
    e.debt = e.debt.filter(function (d) { return d.left > 0 && d.principal > 0; });
    // Tüketim ve yaşam standardı
    var consImpR = consSold + big.goods + LG.cons + (s.loop && s.loop.goods ? s.loop.goods * 6 : 0); if (s.loop) s.loop.goods = 0; e.consImpR = consImpR; // V0.10.2: Batı lisanslı fabrikaların malı da raflara girer
    var G = out.consumer + foodAvail * 0.6 + out.housing + consImpR; // V0.9.5 (E1): ithal tüketim malı da raflara girer
    var ls0 = 1 / ((22 + 39 * 0.6 + 5 + 10 * 0.8) / 189);
    e.ls = (1 - CW.TUNE.defTax.ls * (e.defTax || 0)) * ls0 * (out.consumer + foodAvail * 0.6 + out.housing * 1.0 + out.social * 0.8 + consImpR) / pop;
    e.lsSlow = e.lsSlow ? e.lsSlow + (e.ls - e.lsSlow) / 60 : e.ls / 1.075; // V0.9.5 (E2): yaklaşık beş yıllık yaşam standardı ortalaması
    // Para, fiyatlar, kıtlık
    e.foodAvail = foodAvail;
    E.computeBudget(s, { out: out, foodAvail: foodAvail });
    var B = e.budget;
    funded=E.treasuryMonth?E.treasuryMonth(s):null;
    var nomG = (e.gdp / e.gdpPrev - 1);
    var wagePush = [-0.002, 0.0, 0.004][P.wages + 1];
    var absorb = (P.rate - 0.03) * 0.25 / 12;
    var finance = E.financing(e, B); e.finance = finance;
    e.apPaid = e.autoProg || 0; // V0.9.6.1: bu ay bütçeden ödenen oran; sermaye artışı bununla yapılır
    E.fiscalStabilizer(e, B);
    // Satılamayan tahvil ücretsiz kaynak değildir: açıkça kaydedilen emisyon ve siyasi bedel doğurur.
    s.unrest += Math.min(2, finance.forcedEmission / Math.max(1, e.gdp * e.P) * 12 * CW.TUNE.credit.protest);
    // V0.10.3.1 (ölçüm: docs/raporlar/V0.10.3.1_RAF_OLCUMU.md): ithal mal ruble ile satılır ve halkın elindeki fazla parayı geri çeker. Önceden mal rafa giriyor ama
    //  birikmiş para yerinde kalıyordu; ücret artışının parası yıllarca biriktiği için hiçbir ithalat yetmiyordu. Fazla para azsa etki yoktur.
    var soak = consSold * e.P / 12 * TF.shelfCash * CW.clamp(((e.overhang || 0) - TF.cashKnee) / 0.2, 0, 1); e.cashBack = soak * 12;
    e.M = Math.max(10, e.M * (1 + 0.85 * nomG + wagePush - absorb) + finance.emission + finance.draw - finance.deposit - soak);
    var f = CW.clamp([0.05, 0.45, 0.9][L.prices] + 0.05 * L.ownership, 0, 0.95);
    var O = e.M / (e.kM * G * e.P) - 1;
    var Pprev = e.P;
    e.P *= 1 + f * CW.clamp(O, -0.02, 0.5) * 0.25 + (s.econ.costPush || 0) / 12;
    e.costPush = (e.costPush || 0) * 0.9;
    e.overhang = e.M / (e.kM * G * e.P) - 1;
    e.inflM = e.P / Pprev - 1;
    e.shortParts = { money: (1 - f) * Math.max(0, e.overhang) * 2.2 * (1 - CW.TUNE.grand.dist * E.netShare(s) * [1, 0.6, 0.3, 0][s.laws.planning]), food: Math.max(0, 1 - e.foodBal) * 1.5, goods: Math.max(0, 1 - e.energyCon) * 0.5 }; // V0.9.5 (E4)
    e.queue = CW.clamp(e.shortParts.money + e.shortParts.food + e.shortParts.goods, 0, 1); // kuyruk: para, gıda ve enerjiden
    E.varMonth(s); e.shortParts.variety = Math.max(0, E.variety(s) - e.queue); e.shortParts.metal = CW.Supply ? CW.Supply.goodsCut(s) : 0; e.shortage = Math.min(1, e.queue + e.shortParts.variety + e.shortParts.metal);
    if (!off.slack) e.tfp *= 1 - CW.TUNE.loop.slackTfp * E.slack(e) / 12;
    e.shortAcc = CW.clamp((e.shortAcc || 0) + (e.shortage > 0.4 ? 1 : e.shortage < 0.25 ? -1.5 : -0.5) / 12, 0, 8); // kronik kıtlık (yıl)
    e.blackMkt = 0.35 * Math.max(0, e.shortage - 0.25); // karaborsaya kaçan tüketim malı payı
    // Önce eski tahvillerin taksitleri ödenir; yeni ihraç aynı ay ikinci bir taksit doğurmaz.
    e.treasury = finance.cash;
    e.debt.forEach(function (d) { if (d.kind !== 'dom' || d.left <= 0) return; d.principal -= d.principal / d.left; d.left--; });
    if (finance.bonds > 0) E.addDomestic(s, finance.bonds, B.bal < 0 ? 'Otomatik açık finansmanı (devlet tahvili)' : 'Tahvil çevirme', 120);
    e.domDebt = CW.sum(e.debt.filter(function (d) { return d.kind === 'dom'; }), function (d) { return d.principal; });
    e.extDebt = CW.sum(e.debt.filter(function (d) { return d.kind === 'ext'; }), function (d) { return d.principal; });
    if (CW.Loop) { CW.Loop.sweep(s); if (P.wages > 0) { e.wageT = (e.wageT || 0) + 1; if (e.wageT >= CW.TUNE.loop.wageMonths) { P.wages = 0; e.wageT = 0; if (!s._fc) CW.note(s, 'economy', 'Ücret artışı sona erdi', 'Üç yıllık ücret artışı tamamlandı ve ücretler yeniden üretimle birlikte artıyor. Süresiz artış, malın yetişemediği parayı biriktirip rafları boşaltır. İsterseniz yeniden başlatabilirsiniz.', 'economy'); } } else e.wageT = 0; }
    // Sermaye birikimi
    var entInv = 0.18 * (out.energy + out.heavy + out.consumer) * (1 - E.cmd(s, 'profit')) + 0.03 * out.agri;
    var stateInv = P.invest * e.gdp * (B.cut ? 0.85 : 1);
    var progInv = (CW.Supply ? CW.Supply.pace(s) : 1) * CW.sum(e.programs, function (p) { return p.inv || 0; });
    e.debtDrag = CW.round((e.debtDrag || 0) + (E.debtTarget(s) - (e.debtDrag || 0)) / CW.TUNE.debt.months, 5); if (e.debtDrag < 1e-4) e.debtDrag = 0; if (CW.Mach) CW.Mach.mktMonth(s); // V0.11.6: ağır borç yatırımın parasını çeker
    var totInv = (stateInv + entInv) * (off.debt ? 1 : 1 - e.debtDrag); e.totInv = totInv + progInv + (funded?CW.sum(Object.values(funded)):0);
    var ieff = CW.clamp(0.85 + 0.1 * eff - E.planWaste(s), 0.6, 1.1);
    var wsh = CW.sum(S, function (k) { return e.inv[k]; });
    var apInv = (e.apPaid !== undefined ? e.apPaid : (e.autoProg || 0)) * e.gdp, AP = { housing: 0.5, consumer: 0.3, social: 0.2 };
    e.invK = {}; S.forEach(function (k) {
      var inv = totInv * e.inv[k] / wsh;
      if(funded&&funded[k])inv+=funded[k];
      if (AP[k]) inv += apInv * AP[k]; if (k === 'heavy') inv += LG.mach * CW.TUNE.loop.machK - (CW.Supply ? CW.Supply.machPay(s) : 0);
      e.programs.forEach(function (p) { if (p.sec === k) inv += p.inv * (CW.Supply ? CW.Supply.pace(s) : 1); });
      e.invK[k] = inv * ieff; if (CW.Supply && !off.metal) inv *= CW.Supply.secMult(s, k); // V0.11.2: eksik mal sektörün büyümesini yavaşlatır
      var dK = (inv * ieff - 0.045 * e.sec[k].K) / 12; e.sec[k].K += off.cap ? Math.max(0, dK) : dK;
    });
    // Programlar
    var cspd = CW.Cap.speed(s), mspd = CW.Supply ? CW.Supply.pace(s) : 1;
    e.programs.forEach(function (p) { p.left = CW.round(p.left - cspd * mspd, 2); if (mspd < 1) p.late = CW.round((p.late || 0) + 1 - mspd, 3); if (p.onMonth) E.PROG[p.id].onMonth && E.PROG[p.id].onMonth(s, p); });
    e.programs.filter(function (p) { return p.left <= 0; }).forEach(function (p) { E.PROG[p.id].done && E.PROG[p.id].done(s, p); CW.note(s, 'economy', 'Program tamamlandı: ' + E.PROG[p.id].name, ''); CW.hist(s, E.PROG[p.id].name + ' tamamlandı.', 1, 'economy'); });
    e.programs = e.programs.filter(function (p) { return p.left > 0; });
    e.shock *= 0.96; if (s.flags.festivalCost) { s.flags.festivalCost = s.flags.festivalCost * 0.5 < 0.005 ? 0 : s.flags.festivalCost * 0.5; }
    // Yıllık büyüme
    var h = e.history; h.push(e.gdp); if (h.length > 13) h.shift(); if (CW.Growth && !s._fc) CW.Growth.month(s);
    e.growth = h.length >= 13 ? h[12] / h[0] - 1 : (h.length >= 4 ? Math.pow(h[h.length - 1] / h[0], 12 / (h.length - 1)) - 1 : 0.05) * (h.length >= 4 ? 1 : 1);
    if (h.length < 13) e.growth = CW.clamp(e.growth, -0.05, 0.12);
    e.inflY = Math.pow(1 + e.inflM, 12) - 1;
    var inflNow = Math.max(0, e.inflY); // V0.10: hayat pahalılığı 12 aylık ortalamaya bakar
    e.inflAvg = e.inflAvg === undefined ? inflNow : e.inflAvg + (inflNow - e.inflAvg) / CW.TUNE.infl.months;
    // Nüfus
    var gpop = 0.0145 - 0.006 * CW.clamp(e.ls - 1, 0, 1.5) + 0.002 * CW.clamp(s.sci.lvl.medicine - 1, 0, 1.5) - Math.min(0.011, 0.00035 * Math.max(0, CW.year(s.t) - 1955)) - // V0.5.2: tıbbın etkisi sınırlı, doğurganlık zamanla düşer (önceden aktif oyunda nüfus yılda %3 artıyordu)
       (e.foodBal < 0.9 ? (0.9 - e.foodBal) * 0.2 : 0);
    Object.values(s.reps).forEach(function (r) {
      if (r.status !== 'member') return;
      var extra = /Müslüman/.test(r.culture) ? 0.01 : (/Lüteriyen/.test(r.culture) ? -0.007 : 0);
      r.pop *= 1 + (gpop + extra) / 12;
    });
    if (e.foodBal < 0.85) { s.counters.famine += 1; }
  };

  // V0.9 (§13.2): ticaret bağımlılığı — kalem ve ortak bazında. Tahıl ve makine tedarikçileri ilişki ve ambargoya göre
  // ağırlıklandırılır; enerji alıcıları blok ve boru hattına göre; anlaşmalı ticaret anlaşmaların kendisinden.
  var DEPW = { grain: { USA: 0.45, CAN: 0.2, ARG: 0.15, AUS: 0.12, FRA: 0.08 }, mach: { BRD: 0.3, JPN: 0.2, FRA: 0.15, ITA: 0.12, GBR: 0.1, FIN: 0.08, AUT: 0.05 }, energy: { BRD: 0.2, ITA: 0.12, FRA: 0.1, AUT: 0.05, FIN: 0.06 } };
  E.depTable = function (s) {
    var e = s.econ, T = e.trade || {}, rows = [];
    var part = function (W, k) { var out = []; Object.keys(W).forEach(function (id) { var c = s.countries[id], r = s.rel[id]; if (!c || !c.alive || !r) return; var w = W[id] * CW.clamp(1 + r.SU.econ / 100, 0.2, 2) * (r.SU.trust < -60 ? 0.2 : 1) * (k === 'mach' && s.us.cocom ? (id === 'FIN' || id === 'AUT' ? 1 : 0.5) : 1) * (k === 'energy' && s.flags.pipeline ? 1.6 : 1); if (k === 'energy' && CW.inBloc(s, id) > 0) w = 0; out.push({ id: id, w: w }); }); return out; };
    var mk = function (k, label, val, P, dir) {
      var tot = CW.sum(P, function (p) { return p.w; }) || 1, ps = P.map(function (p) { return { id: p.id, sh: CW.round(p.w / tot, 3), trust: s.rel[p.id] ? Math.round(s.rel[p.id].SU.trust) : 0 }; }).filter(function (p) { return p.sh > 0.005; }).sort(function (a, b) { return b.sh - a.sh; });
      var hhi = CW.sum(ps, function (p) { return p.sh * p.sh; }), top = ps[0];
      rows.push({ k: k, label: label, val: Math.round(val || 0), dir: dir, partners: ps.slice(0, 4), hhi: CW.round(hhi, 3), risk: !!(top && val > 50 && top.sh >= 0.4 && top.trust < 0) });
    };
    if ((T.grainImp || 0) > 0) mk('grain', 'Tahıl ithalatı', T.grainImp, part(DEPW.grain, 'grain'), -1);
    if ((T.machImp || 0) > 0) mk('mach', 'Makine ve teknoloji ithalatı', T.machImp, part(DEPW.mach, 'mach'), -1);
    var bloc = Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'SU' && CW.inBloc(s, c.id) > 0; }), EP = part(DEPW.energy, 'energy');
    bloc.forEach(function (c) { EP.push({ id: c.id, w: 0.04 * Math.min(3, c.gdp / 30) }); });
    if ((T.energyExp || 0) > 0) mk('energy', 'Enerji ihracatı (döviz getiren)', T.energyExp, EP, 1);
    var seen = {}, TP = [];
    s.treaties.forEach(function (t) { if (t.status !== 'active') return; t.clauses.forEach(function (c) { if (!c.live || c.type !== 'trade' || (c.from !== 'SU' && c.to !== 'SU')) return; var o = c.from === 'SU' ? c.to : c.from, oc = s.countries[o]; if (!oc || CW.inBloc(s, o) > 0) return; var lv = c.lvl || 1; if ((seen[o] || 0) >= lv) return; seen[o] = lv; }); });
    Object.keys(seen).forEach(function (o) { var oc = s.countries[o]; if (oc && oc.alive) TP.push({ id: o, w: seen[o] * Math.sqrt(oc.gdp) }); });
    if (TP.length && (T.treatyExp || 0) > 0) mk('treaty', 'Anlaşmalı ticaret', T.treatyExp, TP, 1);
    return rows;
  };
  // V0.10.2: enerji satış fiyatı. Avrupa boru hattı satışın bir bölümünü uzun vadeli sözleşmeye bağlar; o bölümün fiyatı yavaş değişir.
  E.energyPrice = function (s) { var e = s.econ, q = s.flags.pipeline ? CW.TUNE.fx.contract : 0; return e.oilIdx * (1 - q) + (e.oilSm === undefined ? e.oilIdx : e.oilSm) * q; };
  // V0.10.2: makine ve işlenmiş mal ihracatı (milyon $/yıl): ağır sanayinin büyüklüğü, teknolojinin ABD'ye oranı ve dış ticaret yasası
  E.mfgExp = function (s, heavy) {
    var T = CW.TUNE.fx, us = s.sci.us.industry || 1, q = CW.clamp((E.useLvl(s, 'industry') / us - T.machQ0) / T.machQw, 0, T.machQmax);
    return (heavy === undefined ? s.econ.sec.heavy.out : heavy) * 1000 * E.RUB_USD * T.machShare * q * (1 + T.machLaw * s.laws.foreigntrade);
  };
  // V0.10.2: petrol riski — enerjinin ihracattaki payı ve fiyat yarıya inerse ilk yılki kayıp. Yalnız okur.
  E.oilRisk = function (s) {
    var e = s.econ, T = e.trade || {}; if (!(T.exp > 0)) return null;
    var en = T.energyExp || 0, q = s.flags.pipeline ? CW.TUNE.fx.contract * (e.oilSm === undefined ? e.oilIdx : e.oilSm) / Math.max(0.01, E.energyPrice(s)) : 0, loss = en * 0.5 * (1 - q);
    var tgt = CW.FX ? CW.FX.target(s) : 1500, free = Math.max(0, e.reserves - tgt);
    return { share: en / T.exp, energy: en, loss: loss, imp: (T.imp || 0) > 0 ? loss / T.imp : 0, bud: loss * CW.TUNE.fx.trade, cut: CW.Market ? CW.Market.cutFor(s, loss) : 0, cover: loss > 0 ? free / loss : 99, contract: q, lvl: en / T.exp >= 0.6 ? 3 : en / T.exp >= 0.4 ? 2 : 1 };
  };
  E.foodNeed = function (s, pop) { return 39 * ((pop || E.pop(s)) / 189) * (1 + 0.25 * (s.econ.ls - 1)); };
  E.treatyTrade = function (s) {
    if (CW.Loop) return { exp: CW.Loop.flows(s).fx / 12, imp: 0 }; // V0.11.1: mal değişimi CW.Loop'ta; burada yalnız net döviz
    var ex = 0, im = 0, seen = {};
    s.treaties.forEach(function (t) {
      if (t.status !== 'active') return;
      t.clauses.forEach(function (c) {
        if (!c.live || (c.type !== 'trade' && c.type !== 'clearing')) return;
        if (c.from !== 'SU' && c.to !== 'SU') return; // V0.4.1: SSCB'nin taraf olmadığı anlaşmalar Sovyet ticaretini etkilemez
        var other = c.from === 'SU' ? c.to : c.from; var oc = s.countries[other]; if (!oc) return;
        var lv = c.lvl || 1; if (seen[other] !== undefined && seen[other] >= lv) return; // aynı ülkeyle birden fazla ticaret anlaşması toplanmaz: en yüksek düzey geçerli
        var prev = seen[other] || 0; seen[other] = lv;
        var vol = (lv - prev) * Math.sqrt(oc.gdp) * 1.5;
        if (c.type === 'trade' && CW.inBloc(s, other) <= 0) { ex += vol * 1.1; im += vol; }
      });
    });
    return { exp: ex / 12, imp: im / 12 };
  };

  E.computeBudget = function (s, ctx) {
    var e = s.econ, P = e.policy, L = s.laws;
    var o = ctx ? ctx.out : (function () { var r = {}; S.forEach(function (k) { r[k] = e.sec[k].out; }); return r; })();
    var food = ctx ? ctx.foodAvail : (e.foodAvail !== undefined ? e.foodAvail : o.agri); // V0.9.5: ekrandaki bütçe aylık hesapla aynı gıda arzını kullanır
    var g = e.gdp * e.P;
    var rev = {
      turnover: 0.42 * (o.consumer + food) * e.P * (L.prices >= 2 ? 0.7 : 1) * (1 - (e.taxRelief || 0)) * (1 - (e.blackMkt || 0)) * (1 - CW.TUNE.loop.slackTax * E.slack(e)), // V0.8.1: karaborsa devir vergisini düşürür
      profit: 0.18 * (o.energy + o.heavy + o.consumer) * e.P * E.cmd(s, 'profit'),
      income: 0.075 * g, socialIns: 0.03 * g, private: 0.02 * L.ownership * g,
      trade: (e.trade.exp || 0) * CW.TUNE.fx.trade
    };
    if (e.defTax) rev.defTax = e.defTax * g; // V0.11.3: yüksek savunma payını karşılayan ek tüketim vergisi
    var UB = CW.Union ? CW.Union.budget(s) : { rev: 0, transfer: 0, sec: 0 };
    if (UB.rev || UB.transfer) rev.republics = UB.rev;
    var warCost = CW.sum(s.wars.filter(function (w) { return w.active; }), function (w) { return CW.Military.suCost(s, w); });
    var projCost = CW.sum(s.sci.active, function (p) { var d = CW.DATA.projects.filter(function (x) { return x.id === p.id; })[0]; return d ? d.cost / d.months * 12 * (CW.Supply && CW.Supply.arms(d) ? CW.Supply.pace(s) : 1) : 0; });
    var aidCost = CW.Diplomacy ? CW.Diplomacy.suAidCost(s) : 0;
    var regional = CW.sum(Object.values(s.reps), function (r) { return r.invest && r.status === 'member' ? 0.25 * r.invest * Math.max(0.5, r.pop / 10) : 0; });
    var orgCost = CW.sum(Object.values(s.orgs), function (og) { return og.active && og.leader === 'SU' && og.ben.devfund ? 0.4 + 0.05 * og.members.length : 0; });
    var exp = {
      invest: P.invest * g, defense: P.defense * g + warCost, social: P.social * g * (1 + 0.15 * L.rights),
      science: P.science * g + projCost, subsidy: [0, 1.5, 3.5][P.foodSub] * e.P + 0.8 * L.agri * e.P,
      admin: 0.012 * g * (1 + 0.04 * E.satellites(s) + (L.federal === 0 ? 0.1 : 0)) + regional,
      allies: (CW.sum(E.allyCost(s), function (a) { return a.v; }) + aidCost + orgCost) * (CW.Loop ? CW.Loop.aidMult(s) : 1) + (CW.Powers ? CW.Powers.extCost(s) : 0),
      culture: P.culture * g + (s.culture.exchange ? 0.15 : 0) + (s.culture.fairs ? 0.1 : 0) + 0.12 * s.culture.sports + (s.flags.festivalCost || 0) * 12,
      intel: P.intel * g, interest: CW.sum(e.debt.filter(function (d) { return d.kind === 'dom'; }), function (d) { return d.principal * d.rate; }),
      programs: (CW.Supply ? CW.Supply.pace(s) : 1) * CW.sum(e.programs, function (p) { return p.cost; }), projects: CW.Loop ? CW.Loop.budget(s) : 0,
      autoProg: (e.autoProg || 0) * g // V0.9.5 (A2): kalıcı fazlanın konut ve tüketim programına aktarılması
    };
    if (UB.rev || UB.transfer) { exp.repTransfer = UB.transfer; exp.repSec = UB.sec; }
    if (CW.USPol) { var jc = CW.USPol.jamCost(s); if (jc > 0) exp.jamming = jc; }
    if (CW.Empire) { var ac = CW.Empire.adminCost(s); if (ac > 0) exp.unionAdmin = ac; var ic = CW.Empire.insCost(s); if (ic > 0) exp.insurgency = ic; }
    var R = CW.sum(Object.values(rev)), X = CW.sum(Object.values(exp));
    var principalDue = CW.sum(e.debt.filter(function (d) { return d.kind === 'dom' && d.left > 0; }), function (d) { return d.principal / d.left * 12; });
    e.budget = { rev: rev, exp: exp, R: R, X: X, bal: R - X, principalDue: principalDue, warCost: warCost };
    return e.budget;
  };

  E.RES_CAP = 12000; // V0.9.7'den beri yalnız yedek; tavan dinamik (E.resCap)
  E.resCap = function (s) { var f = s.fx; if (f && f.auto) return CW.FX ? CW.FX.floor(s) * 4 : 0; /* bakanlık yönetiyorsa yalnız son çare */ return CW.FX ? Math.max(E.RES_CAP, CW.FX.floor(s) * 2) : E.RES_CAP; }; // kullanıcı kararı (karma tavan): en az 12 milyar $, ithalat büyüdükçe daha fazla
  // V0.9.5 (A2): Maliye kalıcı fazlayı (GSYH'nin %3'ünün üstü) kapasite sınırıyla konut, tüketim malı ve hizmet yatırımına aktarır.
  E.fiscalStabilizer = function (e, B) {
    var g = Math.max(1, e.gdp * e.P);
    // V0.11.3: olağanın (%9) üstündeki savunma payı borca ve boş rafa değil halkın tüketimine yazılır: bütçe açıksa ek vergi, harcama inince kalkar
    var D = CW.TUNE.defTax, dt = e.defTax || 0, top = D.cover * Math.max(0, e.policy.defense - D.from); if (top || dt) e.defTax = CW.round(CW.clamp(dt + (B.bal / g < D.need ? D.step : B.bal / g > D.need + 0.015 ? -D.step : 0), Math.max(0, Math.min(dt - 2 * D.step, top)), Math.max(top, dt - 2 * D.step)), 5);
    e.balAvg = e.balAvg === undefined ? B.bal / g : e.balAvg + (B.bal / g - e.balAvg) / 12;
    var room = (e.shortage || 0) - ((e.shortParts || {}).metal || 0) < 0.15, ap = e.autoProg || 0, tr = e.taxRelief || 0;
    if (e.balAvg > 0.03) { if (ap < 0.05) ap += 0.002; else if (room) tr += 0.01; } // önce kapasite sınırlı yatırım, sonra vergi indirimi
    else if (e.balAvg < 0.01) { if (tr > 0) tr -= 0.004; else ap -= 0.002; }
    if (!room) tr -= 0.004; // kıtlık varsa indirim geri alınır
    e.autoProg = CW.clamp(ap, 0, 0.05); e.taxRelief = CW.clamp(tr, 0, 0.4);
  };
  // V0.11.6: ağır iç borç. Devlet tahvili, işletmelerin ve bakanlıkların yatırıma ayıracağı parayı çeker; yeni projenin finansmanı da pahalılaşır.
  // Eşiğin altında etkisi yoktur; etki yavaş birikir ve borç azaldıkça yavaş söner. Yatırım projesi (Loop) kesilmez: verimli yatırım borç yükünü hafifletebilir.
  E.debtRatio = function (s) { var e = s.econ; return (e.domDebt || 0) / Math.max(1, e.gdp * e.P); };
  E.debtTarget = function (s) { var t = CW.TUNE.debt; return CW.clamp((E.debtRatio(s) - t.knee) * t.k, 0, t.max); };
  E.debtCost = function (s) { var t = CW.TUNE.debt; return 1 + CW.clamp((E.debtRatio(s) - t.knee) * t.cost, 0, t.costMax); }; // yeni projenin bedel çarpanı
  E.domRate = function (s) { var e = s.econ; return e.policy.rate + 0.01 + 0.05 * Math.max(0, e.domDebt / (e.gdp * e.P) - 0.25) + 0.5 * Math.max(0, e.inflY || 0); };
  E.extRate = function (s, lender) {
    var e = s.econ, ex = Math.max(1, e.trade.exp || 1);
    var prem = 0.01 + 0.04 * Math.max(0, (e.extDebt || 0) / ex - 0.5) + (e.reserves < 500 ? 0.02 : 0) + (e.defaulted ? 0.05 : 0);
    if (lender && s.rel[lender]) prem -= s.rel[lender].SU.trust / 2500;
    return Math.max(0.01, s.us.rate + 0.01 + prem);
  };
  // V0.9 (§13.7): iç borç sürdürülebilirliği. Borç/GSYH yolunu faiz, büyüme ve faiz dışı denge ile 10 yıl ileri yürütür
  // (kartopu: r > g iken faiz dışı açık borcu katlanarak büyütür). Uyarı ve ekonomi ekranı bu yoldan okur.
  E.debtPath = function (s) {
    var e = s.econ, gp = e.gdp * e.P, d = (e.domDebt || 0) / gp, B = e.budget || {}, X = B.exp || {};
    var r = e.debt.length ? CW.sum(e.debt.filter(function (x) { return x.kind === 'dom'; }), function (x) { return x.principal * x.rate; }) / Math.max(1e-6, e.domDebt || 0) : E.domRate(s);
    if (!(e.domDebt > 0)) r = E.domRate(s);
    var g = (isFinite(e.growth) ? e.growth : 0.03) + Math.max(0, e.inflY || 0), pb = ((B.bal || 0) + (X.interest || 0)) / gp, path = [CW.round(d, 3)];
    for (var y = 1; y <= 10; y++) { d = Math.max(0, d * (1 + r) / (1 + g) - pb); path.push(CW.round(d, 3)); }
    var snow = r > g && pb < 0;
    return { now: path[0], r: CW.round(r, 4), g: CW.round(g, 4), pb: CW.round(pb, 4), path: path, y10: path[10], snow: snow, bad: path[10] > 0.6 || (snow && path[10] > path[0] * 1.5 && path[10] > 0.3) };
  };
  E.addDomestic = function (s, amt, label, term) {
    var e = s.econ; if (amt <= 0) return;
    var rate = E.domRate(s);
    var last = e.debt[e.debt.length - 1];
    var key = CW.year(s.t);
    if (last && last.kind === 'dom' && last.auto === key && Math.abs(last.rate - rate) < 0.01) { last.principal += amt; return; }
    e.debt.push({ id: CW.uid(s, 'd'), kind: 'dom', lender: label + ' ' + key, principal: amt, rate: rate, term: term, left: term, auto: key });
  };
  E.arrearsCrisis = function (s) {
    var e = s.econ;
    if (e.arrears === 1) {
      CW.note(s, 'economy', 'Dış borç ödemesi yapılamadı', 'Döviz rezervleri dış borç servisini karşılamıyor. Alacaklılarla yapılandırma görüşülmeli; aksi hâlde temerrüt ilan edilecek.', 'economy', true);
      CW.Events.queue(s, 'debt_arrears');
    }
    if (e.arrears >= 3 && !e.defaulted) {
      e.defaulted = s.t; s.flags.defaulted = s.t;
      var lenders = {}; e.debt.forEach(function (d) { if (d.kind === 'ext') lenders[d.lender] = 1; });
      Object.keys(lenders).forEach(function (l) { if (s.countries[l]) CW.remember(s, l, 'SU', 'violation', -35, 'SSCB dış borçlarında temerrüde düştü'); });
      CW.hist(s, 'SSCB dış borç ödemelerini durdurdu (temerrüt).', 3, 'economy');
      CW.news(s, 'Moskova dış borç ödemelerini askıya aldı', { su: 'Emperyalist bankaların tefeci faizleri reddedildi.', west: 'Sovyet ekonomisinde döviz krizi: Moskova temerrüde düştü.', nam: 'SSCB\'nin döviz krizi kalkınma kredilerini tehlikeye atıyor.' }, 3, 'economy');
    }
  };

  // --- Oyuncu eylemleri ---
  var LIM = { invest: [0.05, 0.32], defense: [0.03, 0.3], social: [0.03, 0.16], science: [0.003, 0.05], culture: [0, 0.01], intel: [0.001, 0.02], rate: [0.005, 0.2], emission: [0, 1] };
  E.setPolicy = function (s, key, val) {
    var P = s.econ.policy, nc = s.flags.newCourse;
    // V0.5.3: liderlik değişiminden sonra Prezidyum'un "yeni rota" kararı 3 yıl bağlayıcıdır
    if (nc && s.t < nc.until) {
      if (key === 'social' && +val < nc.social - 0.005) return CW.fail('Prezidyum\'un yeni rota kararı ' + (nc.until - s.t) + ' ay daha sosyal harcamaların kısılmasına izin vermiyor.');
      if (key === 'defense' && +val > nc.defense + 0.005) return CW.fail('Prezidyum\'un yeni rota kararı ' + (nc.until - s.t) + ' ay daha savunma harcamasının artırılmasına izin vermiyor.');
      if ((key === 'foodSub' && +val < 2) || (key === 'consumerImports' && +val < 2)) return CW.fail('Prezidyum\'un yeni rota kararı ' + (nc.until - s.t) + ' ay daha tüketimden kısılmasına izin vermiyor.');
    }
    if (LIM[key]) { val = +val; if (isNaN(val)) return CW.fail('Geçersiz değer'); var old = P[key]; P[key] = CW.clamp(val, LIM[key][0], LIM[key][1]); if (key === 'defense' && CW.Conseq) { CW.Conseq.arming(s, old, P.defense); CW.Conseq.defense(s, old, P.defense); } }
    else if (key === 'foodSub') P.foodSub = CW.clamp(Math.round(+val), 0, 2);
    else if (key === 'wages') P.wages = CW.clamp(Math.round(+val), -1, 1);
    else if (key === 'consumerImports') P.consumerImports = CW.clamp(Math.round(+val), 0, 3);
    else if (key === 'grainAuto' || key === 'techImports') P[key] = !!val;
    else return CW.fail('Bilinmeyen politika');
    E.computeBudget(s);
    return CW.ok();
  };
  E.setShares = function (s, shares) {
    var tot = 0; S.forEach(function (k) { var v = +shares[k]; if (!(v >= 0)) v = 0; tot += v; });
    if (tot <= 0) return CW.fail('En az bir sektöre pay verilmeli');
    S.forEach(function (k) { s.econ.inv[k] = Math.max(0, +shares[k] || 0) / tot; });
    return CW.ok('Yatırım öncelikleri güncellendi');
  };
  E.issueBonds = function (s, amt, term) {
    amt = +amt; term = +term;
    if (!isFinite(amt) || !(amt > 0) || amt > s.econ.gdp * s.econ.P * 0.2) return CW.fail('Tahvil tutarı GSYH\'nin %20\'sini aşamaz');
    if ([60, 120, 240].indexOf(term) < 0) return CW.fail('Vade 60, 120 veya 240 ay olmalı');
    var terms = E.creditTerms(s.econ, s.econ.budget);
    if (amt > terms.available) return CW.fail('İç piyasanın mevcut tasarruf ve kredi güveni bu tahvili karşılamıyor');
    var rate = E.domRate(s) + (term === 240 ? 0.005 : term === 60 ? -0.005 : 0);
    s.econ.debt.push({ id: CW.uid(s, 'd'), kind: 'dom', lender: 'Devlet tahvili ' + CW.year(s.t), principal: amt, rate: rate, term: term, left: term });
    s.econ.M -= amt; s.econ.treasury = (s.econ.treasury || 0) + amt; // Halktan hazineye ruble aktarımı; yeni para yaratılmaz.
    s.econ.domDebt += amt;
    return CW.ok(CW.fmt(amt, 1) + ' milyar ruble tahvil %' + CW.fmt(rate * 100, 1) + ' faizle ihraç edildi. Piyasadaki para fazlası azaldı.');
  };
  E.repay = function (s, id, amount) {
    var d = s.econ.debt.filter(function (x) { return x.id === id; })[0]; if (!d) return CW.fail('Borç bulunamadı');
    amount=amount===undefined?d.principal:amount;
    if(typeof amount!=='number'||!isFinite(amount)||amount<=0||amount>d.principal)return CW.fail('Ödeme pozitif, sonlu ve kalan anaparayı aşmayan bir tutar olmalı');
    if (d.kind === 'ext') { if (s.econ.reserves < amount + 100) return CW.fail('Yetersiz döviz rezervi'); s.econ.reserves -= amount; }
    else {
      if ((s.econ.treasury || 0) < amount) return CW.fail('Erken anapara ödemesi için hazinede yeterli ruble yok');
      s.econ.treasury -= amount; s.econ.M += amount;
    }
    d.principal = Math.max(0,d.principal-amount); if(d.principal===0){d.left=0;s.econ.debt = s.econ.debt.filter(function (x) { return x !== d; });}
    s.econ.domDebt = CW.sum(s.econ.debt.filter(function (x) { return x.kind === 'dom'; }), function (x) { return x.principal; });
    s.econ.extDebt = CW.sum(s.econ.debt.filter(function (x) { return x.kind === 'ext'; }), function (x) { return x.principal; });
    E.computeBudget(s);
    return CW.ok((d.principal>0?'Kısmi anapara ödendi':'Borç erken kapatıldı') + (d.kind === 'dom' ? ' (hazine ruble bakiyesinden)' : ' (döviz rezervinden)'));
  };
  E.restructure = function (s, id) {
    var d = s.econ.debt.filter(function (x) { return x.id === id; })[0]; if (!d) return CW.fail('Borç bulunamadı');
    if (d.restructured) return CW.fail('Bu borç zaten yapılandırıldı');
    d.left += 60; d.rate += 0.01; d.restructured = true;
    if (d.kind === 'ext') {
      if (s.countries[d.lenderId]) { CW.remember(s, d.lenderId, 'SU', 'restructure', -6, 'SSCB borç vadesini uzatmak zorunda kaldı'); }
      s.econ.arrears = 0;
    } else { s.satisfaction -= 1; }
    return CW.ok('Vade 60 ay uzatıldı, faiz +1 puan.');
  };
  E.sellGold = function (s, tonnes) { tonnes = +tonnes; if (!(tonnes > 0) || tonnes > s.econ.gold) return CW.fail('Geçersiz altın miktarı'); s.econ.policy.gold = tonnes; return CW.ok(tonnes + ' ton altın bu ay satılacak (~' + CW.fmt(tonnes * 1.15) + ' milyon $)'); };
  E.buyGrain = function (s, usd) {
    usd = +usd; var e = s.econ; if (!(usd > 0) || usd > e.reserves) return CW.fail('Yetersiz döviz');
    e.reserves -= usd; var amt = usd / (1000 * E.RUB_USD * e.grainPrice);
    e.sec.agri.out += amt; e.foodBal = Math.min(1.1, e.foodBal + amt / 39); e.shortage = Math.max(0, e.shortage - amt / 39);
    s.flags.grainStock = (s.flags.grainStock || 0) + amt;
    return CW.ok('Tahıl alındı; stoklar ' + CW.fmt(amt, 2) + ' milyar ruble değerinde arttı.');
  };

  // Devlet ekonomik programları (Bakanlar Kurulu)
  E.PROG = {
    virgin: { name: 'Bakir Topraklar Kampanyası', months: 36, cost: 2.5, sec: 'agri', inv: 3, desc: 'Kazakistan ve Sibirya\'da milyonlarca hektar yeni ekim alanı. Kısa vadede büyük hasat, uzun vadede erozyon riski.',
      start: function (s) { s.reps.KAZ.w.agri += 0.03; s.reps.R_WSB.w.agri += 0.015; s.reps.KAZ.pop += 0.4; s.flags.virgin = s.t; } },
    housing: { name: 'Kitlesel konut programı', months: 60, cost: 3, sec: 'housing', inv: 4, desc: 'Prefabrik apartmanlarla şehirlerdeki konut sıkıntısını azaltır.' },
    consumer: { name: 'Tüketim malları seferberliği', months: 24, cost: 1.5, sec: 'consumer', inv: 3, desc: 'Hafif sanayiye ek yatırım; kıtlıkları hızla azaltır.' },
    chem: { name: 'Kimya sanayisi programı', months: 48, cost: 2, sec: 'heavy', inv: 3, desc: 'Gübre, plastik ve sentetik elyaf teknolojisi: tarım ve sanayi bilgisini ilerletir, tesis kurmaz. Kimya tesisi yapıldıysa kazancı azalır.', done: function (s) { var k = CW.Loop ? CW.Loop.kinDim(s, 'chem') : 1; s.sci.lvl.agri += 0.15 * k; s.sci.lvl.industry += 0.1 * k; } },
    rail: { name: 'Demiryolu elektrifikasyonu ve BAM', months: 60, cost: 2.5, sec: 'infra', inv: 3.5, desc: 'Ulaşım verimliliği, Sibirya kalkınması.', done: function (s) { s.sci.lvl.transport += 0.2; s.reps.R_ESB.wealth += 0.05; s.reps.R_FEA.wealth += 0.05; } },
    // V0.9 (§13.8): geç dönem kaynak kullanımları — biriken gücü harcamanın yolları
    pipeline: { name: 'Avrupa\'ya doğal gaz boru hattı', months: 54, cost: 2.5, sec: 'energy', inv: 4, desc: 'Batı Avrupa\'ya uzun vadeli gaz ihracatı: enerji pazarını genişletir, Avrupa ile bağımlılığı karşılıklı hale getirir. ABD itiraz eder.', req: function (s) { return CW.year(s.t) >= 1968 && !!s.flags.wsib; }, start: function (s) { s.us.hawk = Math.min(0.8, s.us.hawk + 0.02); }, done: function (s) { s.flags.pipeline = s.t; ['BRD', 'FRA', 'ITA', 'AUT'].forEach(function (id) { var c = s.countries[id]; if (c && c.alive && s.rel[id]) { s.rel[id].SU.econ = Math.min(100, s.rel[id].SU.econ + 8); CW.remember && CW.remember(s, id, 'SU', 'aid', 3, 'Uzun vadeli gaz anlaşması'); } }); } },
    nuclear: { name: 'Nükleer enerji programı', months: 72, cost: 2.5, sec: 'energy', inv: 4.5, desc: 'Santral zinciri: petrol ve gazı ihracata bırakır, enerji teknolojisini ilerletir.', req: function (s) { return CW.year(s.t) >= 1965 && s.sci.lvl.energy >= 3; }, done: function (s) { s.sci.lvl.energy += 0.2; s.reps.UKR.w.energy += 0.03; s.reps.R_MOS.w.energy += 0.02; } },
    agrocomplex: { name: 'Tarım-sanayi kompleksleri', months: 48, cost: 2, sec: 'agri', inv: 3, desc: 'Kolhozların depolama, işleme ve ulaşımla birleştirilmesi: hasat kaybını azaltır, tahıl ithalatını düşürür.', req: function (s) { return CW.year(s.t) >= 1972; }, done: function (s) { s.sci.lvl.agri += 0.25; if (s.sci.dif) s.sci.dif.agri += 0.2; } },
    microelec: { name: 'Mikroelektronik ve kişisel bilgisayar programı', months: 60, cost: 3, sec: 'heavy', inv: 4, desc: 'Yarı iletken fabrikaları ve okullara bilgisayar: yeni teknolojinin ekonomide yaygınlaşmasını hızlandırır.', req: function (s) { return CW.year(s.t) >= 1978 && s.sci.lvl.computing >= 4; }, done: function (s) { s.sci.lvl.computing += 0.3; s.flags.microelec = s.t; } },
    oilfields: { name: 'Batı Sibirya petrol sahaları', months: 48, cost: 3, sec: 'energy', inv: 4, desc: 'Büyük enerji ihracatı potansiyeli.', req: function (s) { return CW.year(s.t) >= 1960; }, done: function (s) { s.reps.R_WSB.w.energy += 0.1; s.reps.R_WSB.wealth += 0.05; s.flags.wsib = s.t; } }
  };
  E.startProgram = function (s, id) {
    var p = E.PROG[id]; if (!p) return CW.fail('Program yok');
    if (s.econ.programs.some(function (x) { return x.id === id; })) return CW.fail('Program zaten yürütülüyor');
    if (s.flags['prog_' + id] && id !== 'consumer' && id !== 'housing') return CW.fail('Bu program daha önce uygulandı');
    if (p.req && !p.req(s)) return CW.fail('Koşullar henüz oluşmadı');
    s.econ.programs.push({ id: id, left: p.months, cost: p.cost, inv: p.inv, sec: p.sec });
    s.flags['prog_' + id] = s.t; if (p.start) p.start(s);
    CW.hist(s, p.name + ' başlatıldı.', 2, 'economy');
    E.computeBudget(s);
    return CW.ok(p.name + ' başlatıldı.');
  };

  // --- Bakanlık analizi: sorunların nedenleri ve çözüm paketleri ---
  E.analyze = function (s) {
    var e = s.econ, B = e.budget, out = [], pk = [];
    var add = function (id, sev, text, cause) { out.push({ id: id, sev: sev, text: text, cause: cause }); };
    if (e.shortage - ((e.shortParts || {}).metal || 0) > 0.15) add('short', e.shortage > 0.35 ? 3 : 2, 'Tüketim mallarında kıtlık: raflar %' + CW.fmt(Math.floor(100 - e.shortage * 100)) + ' dolu', 'Nüfusun elindeki para (' + CW.fmt(e.M, 1) + ' milyar) satın alınabilir mal arzını aşıyor; sabit fiyatlar nedeniyle fazla talep kuyruklara dönüşüyor. ' + (e.policy.wages > 0 ? 'Ücretler üretimden hızlı artıyor: halkın elindeki para her yıl yaklaşık %5 fazladan büyüyor. ' : '') + (e.policy.emission > 0.5 && B.bal < 0 ? 'Bütçe açığının çoğu para basılarak kapatılıyor.' : '') + (e.inv.consumer < 0.12 ? ' Tüketim malları yatırım payı düşük.' : '') + (CW.FX && e.reserves > 2 * CW.FX.target(s) ? ' Kasadaki döviz tek başına raf doldurmaz: fazla para rubledir, ithalat bunun ancak bir bölümünü karşılar.' + (e.cashBack > 0 ? ' İthal malın satışı yılda ' + CW.fmt(e.cashBack, 1) + ' milyar ₽ fazla parayı geri çekiyor.' : '') : ''));
    if (e.foodBal < 0.98) add('food', e.foodBal < 0.9 ? 3 : 2, 'Gıda açığı (' + CW.pct(e.foodBal - 1) + ')', 'Tarım çıktısı ihtiyacın altında' + (e.harvest < 0.95 ? '; bu yıl hasat zayıf (çarpan ' + CW.fmt(e.harvest, 2) + ')' : '') + (s.laws.agri === 0 ? '; düşük alım fiyatları köylünün üretim teşvikini kırıyor' : '') + '.');
    if (B.bal < -0.03 * e.gdp * e.P) add('deficit', 2, 'Bütçe açığı ' + CW.fmt(-B.bal, 1) + ' milyar ruble', 'Harcamalar gelirleri aşıyor: en büyük kalemler yatırım (' + CW.fmt(B.exp.invest, 1) + ') ve savunma (' + CW.fmt(B.exp.defense, 1) + ').');
    if (e.reserves < 400) add('fx', 3, 'Döviz rezervleri kritik (' + CW.fmt(e.reserves) + ' milyon $)', 'İthalat ve dış borç servisi ihracat gelirlerini aşıyor.');
    if (e.growth < 0.02) add('growth', 2, 'Büyüme yavaşladı (' + CW.pct(e.growth) + ')', CW.Growth.text(s));
    if (e.energyBal < 1) add('energy', 2, 'Enerji açığı', 'Sanayi talebi enerji üretimini aşıyor; sanayi çıktısı kısılıyor.');
    if (e.inflY > 0.06) add('infl', 2, 'Enflasyon ' + CW.pct(e.inflY), E.inflWhy(s) || 'Esnek fiyatlı sektörlerde para arzı mal arzından hızlı büyüyor.');
    var debtGdp = (e.domDebt) / (e.gdp * e.P); if (debtGdp > 0.5) add('debt', 2, 'İç borç GSYH\'nin ' + CW.ek(CW.pct(debtGdp, 0), 'si'), 'Faiz yükü ' + CW.fmt(B.exp.interest, 1) + ' milyar ruble.');
    var has = function (id) { return out.some(function (p) { return p.id === id; }); };
    if (has('short') || has('food')) pk.push({ id: 'consumer_push', name: 'Tüketime öncelik paketi', desc: 'Yatırımların %8\'i ağır sanayi ve savunmadan tüketim malları, konut ve tarıma kaydırılır. Etkisi 1–2 yılda görülür.' });
    if (has('short') || has('infl')) pk.push({ id: 'tighten', name: 'Para sıkılaştırma', desc: 'Faiz +2 puan, açığın para basılarak finansmanı %20\'ye iner. Kıtlık/enflasyon azalır, borç faizi artar.' + (bigGap(e) ? ' Bütçe açığı sürerse birkaç yıl içinde ters teper.' : '') });
    if (has('short') && s.laws.prices === 0) pk.push({ id: 'price_adjust', name: 'Resmî fiyat düzeltmesi', desc: 'Devlet fiyatları %10 artırılır: para fazlası emilir ama halk memnuniyeti düşer.' });
    if (has('food')) pk.push({ id: 'grain_buy', name: 'Acil tahıl alımı', desc: 'Rezervlerden 300 milyon $ ile dış piyasadan tahıl alınır.' });
    if (has('deficit') || has('debt') || has('infl') && bigGap(e)) pk.push({ id: 'austerity', name: 'Mali disiplin', desc: 'Devlet yatırımı −2 puan, savunma −1 puan. Açık kapanır, büyüme yavaşlar.' });
    if (has('fx')) pk.push({ id: 'export_push', name: 'Döviz seferberliği', desc: '50 ton altın satışı, tüketim malı ithalatının durdurulması, enerji yatırımına öncelik.' });
    var lf = has('growth') && s.laws.planning === 0 ? E.lawFix(s) : null; // V0.12: yasa önerisi zaten planlamayı gösteriyorsa aynı öneri ikinci kez yazılmaz
    if (has('growth') && s.laws.planning === 0 && !(lf && lf.law === 'planning')) pk.push({ id: 'reform_hint', name: 'Ekonomik yönetim reformu öner', desc: 'İşletme özerkliği reformunu siyaset masasına taşı (Siyaset → Reform paketleri).' });
    if (has('energy')) pk.push({ id: 'energy_push', name: 'Enerji önceliği', desc: 'Enerji sektörünün yatırım payı artırılır.' });
    return { problems: out, packages: pk };
  };
  // ================= V0.2: Karar katmanı (lider bakışı) =================
  // Ekonomi ekranının ilk katmanı: durum, ana sorun, nedeni ve uygulanabilir seçenekler (maliyet, süre, beklenen sonuç, risk).
  // Yalnızca simülasyonun gerçekten desteklediği seçenekler sunulur; her seçenek E.applyOption ile gerçek bir değişiklik yapar.
  var shiftPreview = function (s, from, to, amt) { var e = s.econ, take = 0; from.forEach(function (k) { take += Math.min(e.inv[k] * 0.5, amt / from.length); }); return take; };
  var outGain = function (s, k, extraPerYear, years) { var e = s.econ, K = e.sec[k].K; return CW.ALPHA * (extraPerYear * years * 0.9) / K; };
  E.brief = function (s) {
    var e = s.econ, A = E.analyze(s), st = s.stats, prev = st[Math.max(0, st.length - 13)] || st[0], last3 = st[Math.max(0, st.length - 4)] || st[0];
    var sev = A.problems.length ? Math.max.apply(null, A.problems.map(function (p) { return p.sev; })) : 0;
    var tone = sev >= 3 ? 'bad' : (sev === 2 || e.growth < 0.03) ? 'mixed' : 'good';
    var lines = [];
    lines.push('Ekonomi yılda ' + CW.pct(e.growth) + ' ' + (e.growth >= 0 ? 'büyüyor' : 'küçülüyor') + (prev && st.length > 12 ? '; bir yıl önce ' + CW.pct(prev.gr) + ' idi.' : '.'));
    var lsr = e.ls / e.expect;
    lines.push('Yaşam standardı ' + CW.fmt(e.ls, 2) + ' (1953 = 1,00); halkın beklentisinin ' + (lsr >= 1 ? 'üzerinde' : lsr > 0.97 ? 'biraz altında' : 'belirgin biçimde altında') + '.');
    lines.push('Bütçe ' + (e.budget.bal >= 0 ? 'fazla veriyor (' + CW.fmt(e.budget.bal, 1) : 'açık veriyor (' + CW.fmt(-e.budget.bal, 1)) + ' milyar ruble/yıl); döviz rezervi ' + CW.fmt(e.reserves) + ' milyon $' + (last3 ? ' (' + (e.reserves - last3.res >= 0 ? '+' : '−') + CW.fmt(Math.abs(e.reserves - last3.res)) + ', son 3 ay)' : '') + '.');
    var OR = E.oilRisk(s); if (OR && OR.lvl >= 2 && OR.loss > 200) lines.push('İhracatın ' + CW.ek('%' + CW.fmt(OR.share * 100), 'si') + ' enerji: petrol fiyatı yarıya inerse yılda ' + CW.fmt(OR.loss / 1000, 1) + ' milyar $ kaybederiz.'); // V0.10.2
    var head = tone === 'good' ? 'Ekonomi sağlıklı işliyor' : tone === 'mixed' ? 'Ekonomi çalışıyor ama sorunlar birikiyor' : 'Ekonomide acil müdahale gerektiren bir sorun var';
    var main = A.problems.slice().sort(function (a, b) { return b.sev - a.sev; })[0] || null;
    var opts = main ? E.options(s, main.id) : E.options(s, 'none');
    return { tone: tone, head: head, lines: lines, main: main, problems: A.problems, options: opts };
  };
  // V0.12: büyüme sorununda önerilecek yasa. Sebep CW.Growth'tan okunur: son yılı en çok bir yasa düşürdüyse önceki düzeye dönüş,
  // değilse üretimi en çok plan yükü ya da durgunluk düşük tutuyorsa ilgili ekonomi yasasının sonraki düzeyi. Yoksa null.
  E.lawFix = function (s) {
    var b = CW.Growth.cause(s), h = CW.Growth.hold(s)[0], D = CW.DATA.laws, sup = function (k, to) { return CW.Politics.lawSupport(s, k, to).total; }, x = null;
    if (b && b[2]) x = { law: b[3], to: s.laws[b[3]] + (b[4] > s.laws[b[3]] ? 1 : -1), back: 1, v: -b[1] };
    else if (h && h[1] >= 0.01 && h[2] === 'drag' && s.laws.planning + 1 < D.planning.levels.length) x = { law: 'planning', to: s.laws.planning + 1, v: h[1], n: h[0] };
    else if (h && h[1] >= 0.01 && h[2] === 'stag') E.ECOLAWS.forEach(function (k) { // görülmüş düzeye dönmek durgunluğu kırmaz (E.reformDone)
      var to = s.laws[k] + 1, seen = (s.flags.ecoSeen || {})[k] || []; if (to >= D[k].levels.length || seen.indexOf(to) >= 0) return; var v = sup(k, to); if (!x || v > x.sup) x = { law: k, to: to, v: h[1], n: h[0], sup: v };
    });
    if (!x) return null; x.sup = sup(x.law, x.to); x.pend = s.pendingLaws.filter(function (p) { return p.law === x.law; })[0] || null; return x;
  };
  var lawOption = function (s) {
    var x = E.lawFix(s); if (!x) return null; var d = CW.DATA.laws[x.law], ad = d.name + ' → ' + d.levels[x.pend ? x.pend.to : x.to], p = '%' + CW.fmt(x.sup * 100), left = x.pend ? Math.ceil(x.pend.left) : d.months;
    return { id: 'law:' + x.law + ':' + x.to, nav: 'laws', busy: x.pend ? 1 : 0, name: x.pend ? 'Zaten uygulanıyor: ' + ad + ' (' + left + ' ay kaldı)' : (x.back ? 'Yasayı geri al: ' : 'Yasa öner: ') + ad + ' (Merkez Komitesi desteği ' + p + ', ' + left + ' ay)', cost: 'Para istemez; karşı çıkan hizipler tepki gösterir', time: left + ' ay (yasa)',
      expect: x.back ? 'Son 12 ayda büyümeyi en çok bu değişiklik düşürdü (' + CW.fmt(x.v * 100, 1) + ' puan); önceki düzey bu kaybı geri alır' : x.n + ' üretimi yaklaşık %' + CW.fmt(x.v * 100, 1) + ' düşük tutuyor; bu yasa onu hafifletir', risk: 'Merkez Komitesi desteği ' + p + (x.sup < 0.45 ? ' — yetersiz (%45 gerekir); dayatmak için liderlik gücü en az 55 olmalı' : '') + '.' };
  };
  E.options = function (s, pid) {
    var e = s.econ, P = e.policy, o = [], tot = e.totInv || (P.invest * e.gdp * 1.6);
    var keep = function (txt) { o.push({ id: 'keep', name: 'Mevcut politikayı sürdür', cost: 'Ek maliyet yok', time: '—', expect: txt, risk: 'Sorun kendiliğinden düzelmezse etkisi büyür.' }); };
    if (pid === 'food') {
      var mv = shiftPreview(s, ['heavy', 'defense'], ['agri'], 0.06) * tot;
      o.push({ id: 'agri_invest', name: 'Tarıma yatırım yap', cost: 'Ağır sanayi ve savunma yatırımından yılda ~' + CW.fmt(mv, 1) + ' milyar ₽ kaydırılır', time: '12–24 ay', expect: 'İki yılda tarım çıktısı yaklaşık %' + CW.fmt(outGain(s, 'agri', mv, 2) * 100, 1) + ' artar (azalan getiriyle)', risk: 'Ordu ve ağır sanayi lobisi tepki gösterir; sanayi büyümesi yavaşlar.' });
      if (s.laws.agri === 0 && !s.pendingLaws.some(function (p) { return p.law === 'agri'; })) { var sup = CW.Politics.lawSupport(s, 'agri', 1).total; o.push({ id: 'agri_prices', name: 'Planda tarıma öncelik: alım fiyatlarını yükselt', cost: 'Bütçeye yılda ~' + CW.fmt(0.8 * e.P, 1) + ' milyar ₽ ek yük', time: CW.DATA.laws.agri.months + ' ay (yasa)', expect: 'Köylünün üretim teşviki artar; gıda arzı kalıcı olarak iyileşir', risk: 'Merkez Komitesi desteği %' + CW.fmt(sup * 100) + (sup < 0.45 ? ' — yetersiz, önce hizipleri ikna etmek gerekir' : '') + '.', dis: sup < 0.45 ? 'Merkez Komitesi desteği yetersiz' : null }); }
      o.push({ id: 'grain_buy', name: 'Dışarıdan tahıl ithal et', cost: '300 milyon $ döviz (rezerv ' + CW.fmt(e.reserves) + ')', time: 'Hemen', expect: 'Bu yılın açığı kapanır; üretim artmaz', risk: 'Döviz rezervi azalır; dış borç ödemeleri zorlaşabilir.', dis: e.reserves < 300 ? 'Döviz rezervi yetersiz' : null });
      if (P.foodSub > 0) o.push({ id: 'food_dist', name: 'Tüketim ve dağıtımı değiştir: gıda sübvansiyonunu azalt', cost: 'Bütçede yılda ~' + CW.fmt(([0, 1.5, 3.5][P.foodSub] - [0, 1.5, 3.5][P.foodSub - 1]) * e.P, 1) + ' milyar ₽ tasarruf', time: 'Hemen', expect: 'Fiyatlar yükselir, talep ve kuyruklar azalır', risk: 'Halk memnuniyeti düşer; fiyat protestoları olabilir.' });
      keep('Gıda açığı sürerse otomatik tahıl ithalatı ' + (P.grainAuto ? 'döviz harcamaya devam eder' : 'kapalı; kıtlık derinleşir') + '. Yeni hasat Haziran\'da.');
    } else if (pid === 'short') {
      var mv2 = shiftPreview(s, ['heavy', 'defense'], ['consumer', 'housing', 'agri'], 0.08) * tot;
      o.push({ id: 'consumer_push', name: 'Tüketim mallarına öncelik ver', cost: 'Ağır sanayi/savunmadan yılda ~' + CW.fmt(mv2, 1) + ' milyar ₽ kayar', time: '12–24 ay', expect: 'Mal arzı artar, kıtlık azalır', risk: 'Ordu ve sanayi lobisi tepkili; savunma üretimi yavaşlar.' });
      o.push({ id: 'tighten', name: 'Para basımını kıs, faizi artır', cost: 'Borçlanma maliyeti artar', time: '3–6 ay', expect: 'Halkın elindeki fazla para büyümez; kuyruklar kısalır', risk: 'Açık tahvillerle kapanır; faiz yükü artar.' });
      if (P.wages > 0) o.push({ id: 'wage_hold', name: 'Ücret artışını üretime bağla', cost: 'Ücret politikası "Ücret artışı"ndan "Verimlilikle uyumlu"ya geçer', time: '6–24 ay', expect: 'Halkın eline geçen para mal üretiminden hızlı artmaz; kıtlık birikmez', risk: 'Memnuniyet hemen ~2 puan düşer; uzun vadede kuyruklar kısalır.' });
      if (s.laws.prices === 0) o.push({ id: 'price_adjust', name: 'Devlet fiyatlarını %10 artır', cost: 'Yok', time: 'Hemen', expect: 'Para fazlası emilir', risk: 'Memnuniyet hemen ~6 puan düşer; protesto riski.' });
      if (P.consumerImports < 3) o.push({ id: 'cons_import', name: 'Tüketim malı ithalatını artır', cost: 'Yılda ~' + CW.fmt((P.consumerImports + 1) * 120) + ' milyon $ döviz', time: '1–3 ay', expect: 'Raflar hızla dolar', risk: 'Döviz rezervi erir; kalıcı çözüm değildir.', dis: e.reserves < 300 ? 'Döviz rezervi düşük' : null });
      keep('Kıtlık sürerse memnuniyet aşınır ve kara borsa büyür.');
    } else if (pid === 'deficit' || pid === 'debt') {
      o.push({ id: 'austerity', name: 'Mali disiplin: yatırım ve savunmayı kıs', cost: 'Devlet yatırımı −2, savunma −1 puan', time: 'Hemen', expect: 'Açık yılda ~' + CW.fmt(0.03 * e.gdp * e.P, 1) + ' milyar ₽ azalır', risk: 'Büyüme yavaşlar; ordu ve teknokratlar tepkili.' });
      o.push({ id: 'bonds', name: '5 milyar ₽ devlet tahvili ihraç et', cost: 'Faiz %' + CW.fmt(E.domRate(s) * 100, 1) + ', 120 ay', time: 'Hemen', expect: 'Açığın para basılarak finansmanı azalır; kıtlık baskısı düşer', risk: 'Borçlanma gelir değildir: faiz yükü sonraki yıllarda bütçeyi sıkıştırır.' });
      keep('Açık ' + CW.pct(P.emission, 0) + ' oranında para basılarak kapanmaya devam eder; kıtlık ve fiyat baskısı birikir.');
    } else if (pid === 'fx') {
      o.push({ id: 'export_push', name: 'Döviz seferberliği', cost: e.gold >= 50 ? '50 ton altın satışı; tüketim ithalatı durur' : 'Tüketim ithalatı durur', time: '1–12 ay', expect: 'Rezerv ~' + CW.fmt(e.gold >= 50 ? 57 : 0) + ' milyon $ artar, ithalat gideri düşer; enerji ihracatı büyür', risk: 'Raflardaki ithal mallar azalır.' });
      o.push({ id: 'loan', name: 'Dış kredi müzakere et', cost: 'Faiz ve vade; alacaklının şartları', time: 'Görüşmeye bağlı', expect: 'Rezerv sıkıntısı ertelenir', risk: 'Dış borç döviz rezervinden ödenir; erteleme kalıcı çözüm değildir.' });
      keep('Rezerv tükenirse borç ödemeleri gecikir ve temerrüt riski doğar.');
    } else if (pid === 'growth') {
      var lo = lawOption(s); if (lo) o.push(lo);
      o.push({ id: 'invest_up', name: 'Devlet yatırımını artır (+2 puan)', cost: 'Yılda ~' + CW.fmt(0.02 * e.gdp * e.P, 1) + ' milyar ₽', time: '12–36 ay', expect: 'Sermaye birikir; etkisi azalan getiriyle sınırlı', risk: 'Bütçe açığı ve kıtlık baskısı artar.' });
      if (s.laws.planning === 0) { var ks = CW.Politics.packageInfo(s, 'kosygin'); if (ks && ks.changes.length) o.push({ id: 'reform', name: 'Ekonomik yönetim reformunu Merkez Komitesi\'ne sun', cost: 'Geçiş şoku (birkaç yıl)', time: ks.months + ' ay', expect: lo && /^law:planning/.test(lo.id) ? 'Yukarıdaki yasayı fiyat yasasıyla birlikte tek oylamada geçirir' : 'İşletme özerkliği verimliliği artırır', risk: 'Destek %' + CW.fmt(ks.support * 100) + '; aygıt ve sertlik yanlıları tepkili.', dis: ks.support < 0.42 ? 'Merkez Komitesi desteği yetersiz' : null }); }
      if (!P.techImports) o.push({ id: 'tech_on', name: 'Batı makine ve teknoloji ithalatını aç', cost: 'Yılda döviz harcaması', time: '6–24 ay', expect: 'Teknolojik eskime yavaşlar', risk: 'Döviz rezervi; CoCom kısıtlamaları etkiyi sınırlar.' });
      o.push({ id: 'sci_up', name: 'Bilim bütçesini artır', cost: 'GSYH\'nin +%0,2\'si', time: 'Yıllar', expect: 'Verimlilik uzun vadede artar', risk: 'Kısa vadede sonuç yok.' });
      keep('Planlama yükü ve azalan getiri büyümeyi yavaşlatmaya devam eder.');
    } else if (pid === 'energy') {
      o.push({ id: 'energy_push', name: 'Enerji sektörüne öncelik', cost: 'Sanayi ve konut yatırımından kaydırma', time: '12–24 ay', expect: 'Enerji üretimi artar; sanayi kısıntısı biter', risk: 'Tüketim malı arzı yavaşlar.' });
      keep('Enerji açığı sanayi çıktısını kısmaya devam eder.');
    } else if (pid === 'infl') {
      o.push({ id: 'tighten', name: 'Para basımını kıs, faizi artır', cost: 'Borçlanma maliyeti', time: '3–6 ay', expect: 'Enflasyon ilk yıllarda geriler', risk: bigGap(e) ? 'Bütçe açığı sürüyor: tahvil faizi birikir, piyasa doyunca para yine basılır ve enflasyon birkaç yıl sonra daha yüksek döner.' : 'Faiz yükü.' });
      if (bigGap(e)) o.push({ id: 'austerity', name: 'Açığı kapat: yatırım ve savunmayı kıs', cost: 'Devlet yatırımı −2, savunma −1 puan', time: '12–24 ay', expect: 'Para basma ihtiyacı azalır; enflasyondaki düşüş kalıcı olur', risk: 'Büyüme yavaşlar; ordu ve teknokratlar tepkili.' });
      keep('Fiyatlar artmaya devam eder; 12 aylık ortalama %5\'i aştıkça hayat pahalılığı memnuniyeti düşürür.');
    } else {
      o.push({ id: 'invest_up', name: 'Büyümeyi hızlandır: devlet yatırımını artır', cost: 'Yılda ~' + CW.fmt(0.02 * e.gdp * e.P, 1) + ' milyar ₽', time: '12–36 ay', expect: 'Sermaye birikimi', risk: 'Bütçe dengesi bozulabilir.' });
      o.push({ id: 'consumer_push', name: 'Refahı artır: tüketim mallarına yatırım', cost: 'Ağır sanayiden kaydırma', time: '12–24 ay', expect: 'Yaşam standardı ve memnuniyet artar', risk: 'Ordu ve sanayi lobisi tepkili.' });
      keep('Ekonomi mevcut rotasında ilerler.');
    }
    return o;
  };
  E.applyOption = function (s, id) {
    var e = s.econ, P = e.policy;
    switch (id) {
      case 'keep': return CW.ok('Mevcut politika sürdürülüyor.');
      case 'agri_invest': var sh = function (from, to, amt) { var take = 0; from.forEach(function (k) { var d = Math.min(e.inv[k] * 0.5, amt / from.length); e.inv[k] -= d; take += d; }); to.forEach(function (k) { e.inv[k] += take / to.length; }); }; sh(['heavy', 'defense'], ['agri'], 0.06); CW.Politics.factionShock(s, { mil: -3, hard: -2, techno: 1 }); E.computeBudget(s); return CW.ok('Yatırım tarıma kaydırıldı; sonuçlar 1–2 yıl içinde görülecek.');
      case 'agri_prices': return CW.Politics.proposeLaw(s, 'agri', 1);
      case 'food_dist': return E.setPolicy(s, 'foodSub', Math.max(0, P.foodSub - 1));
      case 'cons_import': return E.setPolicy(s, 'consumerImports', Math.min(3, P.consumerImports + 1));
      case 'wage_hold': return E.setPolicy(s, 'wages', 0);
      case 'bonds': return E.issueBonds(s, 5, 120);
      case 'invest_up': return E.setPolicy(s, 'invest', Math.min(0.32, P.invest + 0.02));
      case 'sci_up': return E.setPolicy(s, 'science', Math.min(0.05, P.science + 0.002));
      case 'tech_on': return E.setPolicy(s, 'techImports', true);
      case 'reform': return CW.Politics.enactPackage(s, 'kosygin');
      case 'loan': return CW.ok('Diplomasi masasından kredi görüşmesi açın.', { openLoan: true });
      default: return E.applyPackage(s, id);
    }
  };
  E.applyPackage = function (s, id) {
    var e = s.econ, P = e.policy;
    var shift = function (from, to, amt) { var take = 0; from.forEach(function (k) { var d = Math.min(e.inv[k] * 0.5, amt / from.length); e.inv[k] -= d; take += d; }); to.forEach(function (k) { e.inv[k] += take / to.length; }); };
    switch (id) {
      case 'consumer_push': shift(['heavy', 'defense'], ['consumer', 'housing', 'agri'], 0.08); CW.Politics.factionShock(s, { mil: -4, hard: -3, reform: 3, techno: 1 }); break;
      case 'tighten': P.rate = Math.min(0.2, P.rate + 0.02); P.emission = Math.min(P.emission, 0.2); break;
      case 'price_adjust': e.P *= 1.1; s.satisfaction -= 6; Object.values(s.reps).forEach(function (r) { r.sat -= 6; }); CW.hist(s, 'Devlet perakende fiyatlarını %10 artırdı.', 2, 'economy'); break;
      case 'grain_buy': return E.buyGrain(s, Math.min(300, e.reserves));
      case 'austerity': P.invest = Math.max(0.05, P.invest - 0.02); P.defense = Math.max(0.03, P.defense - 0.01); CW.Politics.factionShock(s, { mil: -3, techno: -2 }); break;
      case 'export_push': if (e.gold >= 50) P.gold = 50; P.consumerImports = 0; shift(['consumer', 'housing'], ['energy'], 0.04); break;
      case 'energy_push': shift(['heavy', 'consumer', 'housing'], ['energy'], 0.06); break;
      case 'reform_hint': return CW.ok('Siyaset panelinde "Ekonomik yönetim reformu" paketini inceleyebilirsiniz.');
      default: return CW.fail('Paket yok');
    }
    E.computeBudget(s);
    return CW.ok('Paket uygulandı.');
  };
})();
