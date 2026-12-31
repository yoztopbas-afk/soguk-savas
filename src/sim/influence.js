// V0.4: Etki ve rekabet. Eylemlerin gerçek, birikimli sonuçları:
//  - Her ülkede bir komünist parti (güç, yasallık, örgütlenme). Seçimlere girer, koalisyona/iktidara gelebilir; Batı karşı önlem alır.
//  - Sovyet yardımı, kredisi, silahı ve danışmanları "bağımlılık" biriktirir: güveni, solu ve statü yolunu besler.
//  - Dış tehdit (düşman komşular, ABD/Çin baskısı) ülkeleri Moskova'nın koruması altına iter; Sovyet askerî gücü güvence değerini belirler.
//  - ABD ile nüfuz rekabeti: ortaklığı kaptırmanın bedeli var (ticaret, anlaşmalar, ABD'nin kazancı); kaptırmadan önce uyarı ve karşılık.
//  - Blok ekonomisi: etki alanı pazar, hammadde ve döviz getirir; ABD'nin büyümesi kendi pazarlarına bağlıdır.
//  - Kırmızı hat: Washington ile sürekli kanal (zirve, silah sınırlama, tahıl, esir takası).
//  - İç muhalefet: eğitim ve refahla büyüyen aydın hoşnutsuzluğu; baskı bastırır ama bedeli var.
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var I = CW.Influence = {};
  var STW = { none: 0, econ: 0.25, strategic: 0.4, ally: 0.55, dependent: 0.75, satellite: 0.9, soviet: 1 };
  I.STW = STW; // V0.9.6.1: zafer ölçüsü aynı ağırlıkları kullanır
  // V0.11.5: ülkenin etki ağırlığı. Eşit ortak ve tanınan bölgesel merkez en çok stratejik ortak kadar sayılır; statüsü değişmez
  I.wt = function (c) { var w = STW[c.suStatus || 'none'] || 0; return CW.Partner && CW.Partner.eq(c) ? Math.min(w, STW.strategic) : w; };
  // Statüden gelen dövizin payı (V0.11.1: bir kısmı ticarete taşındı) ve bir ülkeden gelen yıllık tutar (milyon $); w: başka bir ağırlıkla
  I.stF = function (s) { var L = CW.Loop ? CW.Loop.init(s) : null, t = CW.TUNE.loop; return L ? 1 - (1 - t.status) * (L.t0 <= 1 ? 1 : CW.clamp((s.t - L.t0) / t.statusMonths, 0, 1)) : 1; };
  I.fxWt = function (c) { var w = I.wt(c); return (c.flags || {}).ownT !== undefined ? Math.min(w, STW.econ) : w; };
  I.statFx = function (s, c, w) { return c.gdp * (w === undefined ? I.fxWt(c) : Math.min(w, I.fxWt(c))) * 0.9 * (c.suStatus === 'satellite' || c.suStatus === 'soviet' ? 1 : I.stF(s)); };
  // 1953'te komünist partisi yasaklı olan ülkeler (yaklaşık)
  var BANNED53 = ['GRC', 'TUR', 'ESP', 'PRT', 'IRN', 'KOR', 'TWN', 'ZAF', 'EGY', 'IRQ', 'SAU', 'JOR', 'PAK', 'THA', 'PHL', 'ARG', 'BRA', 'VEN', 'COL', 'PER', 'GTM', 'NIC', 'HND', 'SLV', 'DOM', 'HTI', 'PRY', 'CUB', 'SYR', 'LBN', 'ETH', 'YEM', 'OMN', 'AFG', 'NPL', 'LBR'];
  var CP0 = { ITA: 0.23, FRA: 0.26, FIN: 0.22, ISL: 0.16, IDN: 0.16, IND: 0.05, CHL: 0.1, GBR: 0.01, USA: 0.005, BRD: 0.02, BEL: 0.08, NLD: 0.06, LUX: 0.1, DNK: 0.05, NOR: 0.05, SWE: 0.04, AUT: 0.05, JPN: 0.05, LKA: 0.06, MMR: 0.05, IRN: 0.1, GRC: 0.1, CUB: 0.06, IRQ: 0.05, SYR: 0.05, SDN: 0.04 };

  // ---------- Komünist parti ----------
  I.cp = function (s, c) {
    if (c.cp) return c.cp;
    var legal = c.gov === 'democracy' && BANNED53.indexOf(c.id) < 0;
    var str = CP0[c.id] !== undefined ? CP0[c.id] : c.left * 0.35;
    c.cp = { str: str, legal: c.gov === 'communist' ? true : legal, org: CW.clamp(0.15 + c.left * 0.4 + str, 0.05, 0.8), ban: 0 };
    return c.cp;
  };
  I.depOf = function (c) { return c.dep || 0; };
  // KALİBRASYON: aidSU/aidUS yakın dönemde birikmiş destek endeksleridir; yıllık yardım tutarı değildir.
  // Yardım tek başına azalan getiri sağlar; rakip finansmanı, ticaret ve güvenlik bağları ayrı değerlendirilir.
  I.dependencyTarget = function (s, c) {
    var r = s.rel[c.id].SU, g = Math.max(0.1, c.gdp), a = Math.max(0, c.aidSU || 0) / g, b = Math.max(0, c.aidUS || 0) / g;
    var aid = 60 * a / (0.12 + a + b), m = Math.max(0, c.milAid || 0);
    var arms = 25 * m / (m + Math.max(2, c.mil * 0.5));
    return CW.clamp(aid + arms + (c.bases.indexOf('SU') >= 0 ? 10 : 0) + CW.clamp(r.econ, 0, 100) * 0.2 + (c.suGuarantee ? 10 : 0) + Math.min(8, (c.techGift || 0) * 2), 0, 100);
  };
  // Dış tehdit: düşman komşular, ABD/Çin baskısı (0–100)
  I.threat = function (s, cid) {
    var c = s.countries[cid]; if (!c) return 0;
    var nb = 0; CW.neighbors(s, cid).forEach(function (n) { if (n !== 'SU') nb = Math.max(nb, s.pairs[CW.Diplomacy.pk(n, cid)] || 0); });
    var us = s.rel[cid] && CW.orient(s, cid) > 0.1 ? s.rel[cid].USA.threat : 0;
    var chn = s.flags.sinoSplit && cid !== 'CHN' && CW.neighbors(s, cid).indexOf('CHN') >= 0 ? 25 : 0;
    var war = CW.World.atWar(s, cid) ? 30 : 0;
    return CW.clamp(Math.max(nb, us, chn) + war * 0.5, 0, 100);
  };
  // V0.9.5 (B): ABD ekonomisine baskı kanalları. Ekonomik ortaklık tek başına etkisizdir; önemli olan petrol, stratejik maden, pazar ve silahlanma yüküdür.
  I.OIL = { SAU: 0.2, IRN: 0.12, IRQ: 0.07, KWT: 0.07, ARE: 0.05, LBY: 0.07, NGA: 0.06, VEN: 0.07, DZA: 0.03, IDN: 0.03, QAT: 0.02, MEX: 0.03, AGO: 0.02, GAB: 0.01 };
  I.MIN = { COD: 0.3, ZAF: 0.25, ZMB: 0.2, CHL: 0.15, ZWE: 0.1, GIN: 0.1 };
  I.share = function (s, T) { return CW.sum(Object.keys(T), function (id) { var c = s.countries[id]; return c && c.alive && c.suStatus && c.suStatus !== 'none' ? T[id] * I.wt(c) : 0; }); };
  I.usPressure = function (s) {
    var yr = CW.year(s.t), u = s.us, oilW = CW.clamp((yr - 1955) / 15, 0.2, 1), adapt = u.oilAdapt || 0;
    var oilSh = I.oilShare(s), minSh = I.share(s, I.MIN), weapon = s.flags.oilWeapon && s.t < s.flags.oilWeapon;
    var ch = {
      oil: -oilSh * 0.012 * oilW * (1 - adapt) - (weapon ? 0.02 * CW.clamp(oilSh / 0.3, 0, 1) * (1 - adapt) : 0),
      minerals: -minSh * 0.004,
      markets: Math.min(0, u.blocAdj || 0),
      arms: -0.004 * CW.clamp(I.milRatio(s) - 1.3, 0, 1) // tarihî eşitlik düzeyi (≈1,0–1,25) ABD'nin kalibre büyümesinde zaten var
    };
    var tot = CW.clamp(ch.oil + ch.minerals + ch.arms, -0.03, 0);
    return { ch: ch, tot: tot, oilSh: oilSh, minSh: minSh, weapon: weapon, adapt: adapt };
  };
  I.usPressureMonth = function (s) {
    var P = I.usPressure(s), u = s.us; u.press = { oil: P.ch.oil, minerals: P.ch.minerals, markets: P.ch.markets, arms: P.ch.arms, tot: P.tot };
    u.growth += P.tot * 0.12;
    // ABD cevap verir: baskı sürerse uyum sağlar (stratejik rezerv, tasarruf, yeni kaynaklar) ve sertleşir
    u.oilAdapt = CW.clamp((u.oilAdapt || 0) + (P.ch.oil < -0.003 ? 0.004 : -0.001), 0, 0.6);
    if (P.tot < -0.008) { u.hawk = CW.clamp(u.hawk + 0.004, -0.8, 1); u.contain = (u.contain || 0) + 0.01; }
  };
  I.oilMembers = function (s) { return Object.keys(I.OIL).filter(function (id) { var c = s.countries[id]; return c && c.alive && I.wt(c) >= 0.55; }); }; // müttefik ve daha yakın
  I.oilShare = function (s) { return CW.sum(I.oilMembers(s), function (id) { return I.OIL[id]; }); };
  I.oilWeaponCheck = function (s) {
    var P = I.usPressure(s);
    if (CW.year(s.t) < 1960) return 'Petrol henüz Batı ekonomisinin can damarı değil (1960 sonrası)';
    if (P.oilSh < 0.25) return 'Ambargoya katılacak müttefik üreticilerin dünya petrol ihracatındaki payı %25\'in altında (şu an %' + CW.fmt(P.oilSh * 100) + ')';
    if (s.flags.oilWeaponCd && s.t < s.flags.oilWeaponCd) return 'Üreticiler yeni bir ambargoya hazır değil (' + CW.fmt((s.flags.oilWeaponCd - s.t) / 12, 1) + ' yıl)';
    return null;
  };
  I.oilWeapon = function (s) {
    var why = I.oilWeaponCheck(s); if (why) return CW.fail(why);
    s.flags.oilWeapon = s.t + 12; s.flags.oilWeaponCd = s.t + 120; CW.tens(s, 8);
    s.us.hawk = CW.clamp(s.us.hawk + 0.15, -0.8, 1);
    I.oilMembers(s).forEach(function (id) { if (s.rel[id] && s.rel[id].USA) s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust - 10, -100, 100); }); // V0.9.6.1: yalnız ambargoya katılanlar
    CW.hist(s, 'Moskova\'ya yakın petrol üreticileri Batı\'ya ambargo uyguluyor.', 2, 'diplomacy');
    return CW.ok('Petrol ambargosu başladı: bir yıl boyunca ABD büyümesi düşecek; Washington sertleşiyor.');
  };
  I.milRatio = function (s) { return s.countries.SU.mil / Math.max(1, s.us.mil) / (CW.Rivals ? CW.Rivals.sdiFactor(s) : 1); }; // 1953: 0,9 (SSCB 90 / ABD 100)

  // V0.11.1: çok düşük savunma harcamasının bedeli. s.prot 0–1: müttefiklerin korumamıza güvensizliği; yıllar içinde birikir, harcama artınca toparlanır.
  // Eşik savunma payıdır ve Washington da silahsızlanıyorsa onunla birlikte iner; varsayılan oyunda (%9) hiç birikmez.
  I.protNeed = function (s) { var t = CW.TUNE.prot; return Math.min(t.need, t.usShare * s.us.defense); };
  // V0.11.2: zayıflık ancak gerilimle birlikte risktir. Gerilim düşükse ve silah sınırlama anlaşması yürürlükteyse düşük savunma güvenlidir.
  I.heat = function (s) { var t = CW.TUNE.prot, x = CW.clamp((s.tension - t.hot[0]) / (t.hot[1] - t.hot[0]), 0, 1); if (s.crisis) return Math.max(x, 0.8); return s.flags.armsControl && s.tension < t.calm ? x * t.treaty : x; };
  I.protWeak = function (s, def) { var n = I.protNeed(s); return CW.clamp((n - (def === undefined ? s.econ.policy.defense : def)) / (n * 0.6), 0, 1); };
  // Güçlü ordu (0–1): savunma payı bir yıl boyunca %9'un üstünde tutulduysa ve askerî denge lehimizeyse. s.shd: harcamanın aylarla biriken karşılığı; kaydırıcıyı krizde bir ay açmak yetmez. Korunmak isteyen ortak güvenir, krizde Washington daha kolay geri adım atar; bedeli para, gerilim ve Batı'nın birbirine sarılmasıdır.
  I.shieldPay = function (d) { return CW.clamp((d - 0.09) / 0.04, 0, 1); };
  I.shield = function (s) { return CW.round((s.shd || 0) * CW.clamp((I.milRatio(s) - 0.7) / 0.4, 0, 1), 3); };
  I.shieldMonth = function (s) { var g = I.shieldPay(s.econ.policy.defense), v = s.shd || 0; if (!g && !v) return; s.shd = CW.round(v + CW.clamp(g - v, -1 / CW.TUNE.prot.build, 1 / CW.TUNE.prot.build), 4); };
  I.protTarget = function (s, def) { return I.protWeak(s, def) * I.heat(s); };
  I.protWhy = function (s) { return 'Savunmaya ekonominin yalnız ' + CW.ek('%' + CW.fmt(s.econ.policy.defense * 100, 1), 'si') + ' ayrılıyor (ABD %' + CW.fmt(s.us.defense * 100, 1) + '); en az ' + CW.ek('%' + CW.fmt(I.protNeed(s) * 100, 1), 'si') + ' beklenir'; };
  // Ortak korunmak için mi yanımızda? Savaş, düşman komşu, verdiğimiz güvence ya da (müttefik veya muhtaç ülkede) ABD baskısı. Ticaret, yatırım ve kredi için gelen etkilenmez. Dönen: sebep ya da null
  I.leans = function (s, id) {
    var c = s.countries[id], N = CW.Needs; if (!c || !c.alive || !s.rel[id] || !N || N.out(s, id) || !c.suGuarantee && ['econ', 'strategic', 'ally', 'dependent'].indexOf(c.suStatus) < 0) return null;
    var P = N.parts(s, id).filter(function (p) { return (p[2] === 'sec' || p[2] === 'us' && /baskı/.test(p[0]) && (c.suStatus === 'ally' || c.suStatus === 'dependent' || N.needy(s, id))) && p[1] >= CW.TUNE.prot.lean; }).sort(function (a, b) { return b[1] - a[1]; })[0];
    return P ? P[0] : c.suGuarantee ? 'güvenlik garantimiz var' : null;
  };
  I.protected = function (s) { return Object.values(s.countries).filter(function (c) { return I.leans(s, c.id); }); };
  I.leanTxt = function (s, n) { var A = I.protected(s), L = A.slice().sort(function (a, b) { return b.gdp - a.gdp || (a.id < b.id ? -1 : 1); }).slice(0, n || 4).map(function (c) { return CW.cname(s, c.id); }); return A.length ? L.join(', ') + (A.length > L.length ? ' ve ' + (A.length - L.length) + ' ülke' : '') : ''; };

  I.protMonth = function (s) {
    var t = CW.TUNE.prot, tg = I.protTarget(s), p = s.prot || 0; if (!tg && !p) return;
    var d = tg - p, q = s.prot = CW.round(CW.clamp(p + CW.clamp(d, -1 / t.down, tg / t.up), 0, 1), 4); // güvene etkisi World.explain'de: yalnız korunmak için yanımızda olanlar
    t.notes.forEach(function (n, i) { if (p < n && q >= n) CW.note(s, 'military', i ? 'Müttefikler korumamıza güvenmiyor' : 'Müttefikler korumamızdan kuşku duymaya başladı', I.protWhy(s) + ', gerilim ' + CW.fmt(s.tension) + '. ' + (I.protected(s).length ? 'Korumamıza yaslananlar: ' + I.leanTxt(s) + '. ' : '') + 'Krizlerde pazarlık şansımız ' + CW.fmt(t.crisis * q * 100) + ' puan az. Harcama artarsa ya da gerilim düşerse toparlanır.', 'military'); });
    if (p > 0 && q === 0) CW.note(s, 'military', 'Müttefiklerin korumamıza güveni yerine geldi', 'Savunma harcaması yeniden yeterli görülüyor.', 'military');
  };

  // ---------- Aylık ----------
  I.month = function (s) {
    var yr = CW.year(s.t);
    s.bloc = s.bloc || { su0: null, us0: null };
    var tot = 0, suW = 0, usW = 0, suFx = 0, rivalQ = [], mkSU = 0, mkUS = 0;
    var trd = {}; s.treaties.forEach(function (t) { if (t.status !== 'active' || t.parties.indexOf('SU') < 0) return; var lv = 0; t.clauses.forEach(function (k) { if (k.live && k.type === 'trade') lv = Math.max(lv, k.lvl || 1); if (k.live && k.type === 'clearing') lv = Math.max(lv, 1); }); if (lv) t.parties.forEach(function (p) { trd[p] = Math.max(trd[p] || 0, lv); }); }); // V0.9.6.1: ticaret derinliği (düzey 1–3)
    var stF = I.stF(s); // V0.11.1: statü geliri ticarete taşındı
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || c.id === 'SU' || c.id === 'USA' || /^INS_|^REB_/.test(c.id)) return;
      var cp = I.cp(s, c), rel = s.rel[c.id]; if (!rel) return;
      // Bağımlılık: Sovyet yardımı, kredisi, silahı, üsleri ve ticaret
      var depT = I.dependencyTarget(s, c);
      c.dep = (c.dep || 0) + (depT - (c.dep || 0)) * 0.03;
      // Bağımlılık güveni ve solu besler (yavaş, birikimli)
      rel.SU.trust = CW.clamp(rel.SU.trust + c.dep * 0.0015 - (c.dep > 60 && c.gov !== 'communist' ? 0.03 : 0), -100, 100);
      // Parti: örgütlenme gizli/açık destekle büyür, baskıyla küçülür
      var fund = c.leftFund || 0;
      if (cp.base === undefined) cp.base = cp.str;
      var orgT = 0.12 + c.left * 0.5 + cp.base * 0.6 + (cp.legal ? 0.06 : -0.04) - (!cp.legal && (c.gov === 'military' || c.gov === 'authoritarian') ? 0.06 : 0);
      cp.org = CW.clamp(cp.org + (orgT - cp.org) * 0.01 + fund * 0.12 + c.dep * 0.00004, 0.02, 1);
      cp.base *= 0.9995; // tarihsel taban zamanla aşınır (Moskova'nın çekiciliği yenilemezse)
      // KALİBRASYON: sendikal/sosyal demokrat destek, komünist partinin kendi tabanından bağımsız biçimde parti gücüne dönüşmez.
      var strT = CW.clamp(cp.base * 0.75 + Math.min(c.left, cp.base * 2) * 0.2 + cp.org * 0.1 + (s.culture.soft - 50) * 0.0004 + fund * 0.9 - (cp.legal ? 0 : 0.04), 0, 0.7);
      cp.str += (strT - cp.str) * 0.02;
      // V0.9.7: taviz demokrasi dışında da uygulanır; orada parti rejimin denetimindeki cephe içinde yasaldır (seçimle iktidara gelemez)
      if (c.flags.leftLegal && !cp.legal && c.gov !== 'communist') { cp.legal = true; cp.front = c.gov !== 'democracy'; CW.news(s, c.name + ': komünist parti ' + (cp.front ? 'rejim cephesi içinde yasal' : 'yeniden yasal'), null, 1, 'world'); }
      if (cp.legal && cp.front && c.gov === 'democracy') cp.front = false;
      // Batı karşı önlemi: güçlenen partiyi yasaklatma (ABD'ye yakın demokrasilerde)
      if (cp.legal && c.gov !== 'communist' && !(c.region === 'europe' && c.gov === 'democracy') && cp.str > 0.2 && rel.USA.trust > 15 && CW.orient(s, c.id) < 0 && (!cp.ban || s.t - cp.ban > 60) && CW.chance(s, 0.002 + (cp.str - 0.2) * 0.02)) {
        cp.legal = false; cp.front = false; cp.ban = s.t; cp.org *= 0.7;
        if (c.flags.leftLegal) { CW.remember(s, 'SU', c.id, 'violation', -10, c.name + ' komünist partiyi yeniden yasakladı'); CW.Diplomacy.leftRevoke(s, c); }
        CW.note(s, 'world', c.name + ' komünist partiyi yasakladı', 'Washington\'ın baskısıyla parti kapatıldı; örgüt yeraltına çekildi. Gizli finansman örgütü ayakta tutabilir.', 'country:' + c.id);
        CW.hist(s, c.name + ' komünist partiyi yasakladı.', 1, 'world');
      }
      // Etki alanı ekonomisi
      var w = I.wt(c), g = c.gdp;
      tot += g; suW += g * w; if (w === 0 && CW.orient(s, c.id) < -0.25) usW += g;
      // V0.9.6.1: ABD'nin pazar kaybı statüden değil Sovyet ticaretine yönelimden: blok üyeleri ticaretini çoğunlukla SSCB'ye yöneltir; diğerlerinde yalnız ticaret anlaşması sayılır, ABD ile ticaret sürer
      // Statü sırası korunur (daha yakın statü hiçbir zaman daha az saymaz); ticaret anlaşmasının düzeyi yönelimi artırır
      var baseR = { satellite: 0.5, dependent: 0.4, ally: 0.3, strategic: 0.1, econ: 0, none: 0 }[c.suStatus || 'none'] || 0, lvT = Math.min(3, trd[c.id] || 0);
      var redir = Math.min(0.85, baseR + lvT * 0.12);
      mkSU += g * redir; if (CW.orient(s, c.id) < -0.25) mkUS += g * (1 - redir); // ABD pazarı yalnız yönelime bağlı; Sovyet statüsü onu büyütmez // ABD pazarı: Batı yanlısı ülkelerin Sovyetlere yönelmeyen ticareti
      suFx += g * (c.suStatus === 'econ' && !trd[c.id] ? 0.08 : I.fxWt(c)) * 0.9 * (c.suStatus === 'satellite' || c.suStatus === 'soviet' ? 1 : stF); // milyon $/yıl: ticaret fazlası, hammadde, ödeme (V0.9 düzeltme: ticaret anlaşması olmayan ekonomik ortak az döviz getirir)
      // Kaptırma riski: ABD ortağımıza göz dikti
      // V0.9.3: rakip dosyası gerçek ABD teklifi oluşturulduğunda açılır (Statesmanship.usStrategy).
      // Statü kaybının sonuçları
      var last = c.flags.lastSt || c.suStatus || 'none';
      if ((STW[last] || 0) > 0 && (STW[c.suStatus || 'none'] || 0) < (STW[last] || 0) && !c.flags.stDropOk) I.lost(s, c, last);
      if (CW.Mach && c.flags.lastSt) { var w0 = STW[last] || 0, w1 = STW[c.suStatus || 'none'] || 0; if (w1 < w0) { var lv = CW.Mach.lose(s, c.id, w0, w1), PC = CW.Pole && CW.Pole.cur(s); if (lv && PC && PC.y && PC.y.y === CW.year(s.t)) PC.y.lost = CW.round((PC.y.lost || 0) + lv, 2); } else if (w1 > w0 && w1 >= STW.econ) CW.Mach.regain(s, c.id); } // V0.12.3
      c.flags.lastSt = c.suStatus || 'none'; c.flags.stDropOk = false;
    });
    I.rivalMonth(s, rivalQ);
    // Blok payları ve ekonomik etkileri
    var su = tot ? suW / tot : 0, us = tot ? usW / tot : 0;
    if (s.bloc.su0 === null) { s.bloc.su0 = su; s.bloc.us0 = us; }
    var mk = tot ? mkSU / tot : 0, umk = tot ? mkUS / tot : 0; if (s.bloc.mk0 === undefined) s.bloc.mk0 = mk; if (s.bloc.umk0 === undefined) s.bloc.umk0 = umk;
    s.bloc.su = su; s.bloc.us = us; s.bloc.fx = suFx; s.bloc.mk = mk;
    s.econ.reserves += suFx / 12;
    s.econ.blocFx = suFx;
    // ABD'nin büyümesi pazarlarına bağlı (US.month'tan sonra uygulanır: bir sonraki ay hedefe girer)
    // V0.9 (§13.3): ABD'nin büyümesi kendi dinamiklerinden; blok payı yalnızca ticaret ve pazar üzerinden sınırlı etki
    s.bloc.umk = umk; s.us.blocAdj = CW.clamp((umk - s.bloc.umk0) * 0.03 - (mk - s.bloc.mk0) * 0.05, -0.004, 0.004); // V0.9.6.1: iki taraf da ticaretten // V0.9.6.1: Sovyet ticaretine kayan pazar
    s.us.growth += s.us.blocAdj * 0.12;
    I.usPressureMonth(s); // V0.9.5 (B)
    // Sovyet askerî gücü savunma harcamasına ve teknolojiye bağlı (V0.4 öncesi sabitti). Projeler ve katılımların eklediği güç korunur.
    var SU = s.countries.SU, e = s.econ;
    if (s.milLast === undefined) { s.milLast = SU.mil; s.milExtra = 0; s.milCore = SU.mil; }
    s.milExtra += SU.mil - s.milLast;
    var x = Math.max(0.2, e.gdp * e.policy.defense / (150 * 0.09)), dl = s.sci.lvl.defense - CW.DATA.fields.defense.start;
    var coreT = 90 * Math.pow(x, 0.8) * (1 + 0.04 * Math.min(dl, s.sci.us.defense - CW.DATA.fields.defense.start + 1.5)) * (1 + 0.04 * CW.clamp((CW.Economy.useLvl ? CW.Economy.useLvl(s, 'defense') : s.sci.lvl.defense) - s.sci.us.defense, -2, 1)) /* V0.9: teçhizatın rakibe göre teknolojik düzeyi */ * (s.flags.armsControl ? 1 - 0.05 * s.flags.armsControl : 1) * (CW.Nuke ? CW.Nuke.convMult(s) : 1);
    // V0.9 (§13.6): teçhizat yaşlanır. Ortalama yaş her ay bir ay artar; alım (savunma harcamasıyla orantılı) stoğu yeniler.
    // Varsayılan harcamada yaş ~8 yılda dengelenir (çarpan 1); alım kısılırsa ordu kâğıt üstünde büyük ama eski kalır.
    if (s.milAge === undefined) s.milAge = 8;
    s.milAge = CW.round(s.milAge + 1 / 12 - 0.125 / 12 * Math.pow(x, 0.7) * s.milAge, 4);
    var ageM = CW.clamp(1 - 0.025 * (s.milAge - 8), 0.75, 1.08); s.milAgeM = CW.round(ageM, 3); coreT *= ageM;
    s.milCore += (coreT - s.milCore) * 0.02;
    SU.mil = s.milCore + s.milExtra; s.milLast = SU.mil;
    // Askerî zayıflık: ABD şahinleşir, müttefikler güvencenin değerini sorgular
    var mr = I.milRatio(s);
    // V0.9 (§13.6): zayıflığın bedeli — ordu hizbi hoşnutsuz, müttefikler Sovyet güvencesine güvenmez
    if (mr < 0.7) { CW.Politics.factionShock && s.t % 6 === 0 && CW.Politics.factionShock(s, { mil: -1.5 * (0.7 - mr) * 10 }); Object.keys(s.countries).forEach(function (id) { var c = s.countries[id]; if (!(s.prot > 0) && I.leans(s, id)) s.rel[id].SU.trust = CW.clamp(s.rel[id].SU.trust - (0.7 - mr) * 0.15, -100, 100); }); }
    if (mr < 0.6) { s.us.hawk = Math.min(0.8, s.us.hawk + 0.002); CW.tens(s, 0.04); if (!s.flags.weakNote || s.t - s.flags.weakNote > 36) { s.flags.weakNote = s.t; CW.note(s, 'military', 'Genelkurmay: askerî denge aleyhimize', 'Kızıl Ordu\'nun gücü ABD\'nin gerisinde kaldı (oran ' + CW.fmt(mr * 100) + '%). Washington daha saldırgan davranıyor, müttefiklerimiz Sovyet güvencesinin değerini sorguluyor.', 'military'); } }
    I.protMonth(s); I.shieldMonth(s); var sh = I.shield(s); if (sh > 0) CW.tens(s, CW.TUNE.prot.strongTens * sh);
    // İç muhalefet
    I.dissent(s);
    s.culture.soft = CW.clamp(s.culture.soft, 0, 100); // V0.4.1: olay ve projeler sınırı aşamaz
    // Rezerv fazlası: kullanmak için karar dosyası
    // V0.10.2: yalnız gerçekten başlatılabilecek büyük bir proje varsa sorulur; yüksek rezervin kendisi cezalandırılmaz
    if (s.econ.reserves > 6000 + s.econ.gdp * 15 && (!s.flags.fxCd || s.t > s.flags.fxCd) && CW.FX.bigList(s).some(function (b) { return !b.why; })) { s.flags.fxCd = s.t + CW.TUNE.fx.askGap; CW.Events.queue(s, 'fx_surplus', { p: I.surplusPicks(s).map(function (b) { return [b.k, b.id]; }) }); }
    // Bilim kurumu
    I.science(s);
  };
  // Statü kaybı siyasi nüfuzu azaltır; geçerli anlaşmalar kendi ihlal ve sona erme kurallarını izler.
  I.lost = function (s, c, from) {
    var y = CW.Needs ? CW.Needs.lostWhy(s, c) : null; if (y && c.flags.lostWhy && c.flags.lostWhy.why === y && s.t - c.flags.lostWhy.t <= 1) c.flags.lostWhy.from = from; else if (y) CW.Needs.mark(s, c, y, from); else if (CW.Needs) { c.flags.lostWhy = { t: s.t, why: 'sebep kaydedilmedi', from: from, bad: 1 }; } // V0.11.2: sebepsiz ayrılık hatadır (testi var)
    c.flags.stLost = s.t; // V0.9 düzeltme: yakın zamanda ortaklığı bitiren ülke hemen geri dönmez
    s.us.hegemony = Math.min(1, s.us.hegemony + c.gdp / 40000);
    CW.remember(s, 'SU', c.id, 'snub', -8, c.name + ' Moskova ile ortaklığı bitirdi');
    if (CW.Loop) CW.Loop.review(s, c.id); // V0.11.1: yatırımların dört sonucu
    CW.hist(s, c.name + ' Sovyet ' + CW.World.statusName(from).toLocaleLowerCase('tr') + ' statüsünden çıktı' + (y ? ': ' + y : '') + '.', 2, 'diplomacy');
    CW.note(s, 'diplomacy', c.name + ' Moskova\'dan uzaklaştı', 'Statü: ' + CW.World.statusName(from) + ' → ' + CW.World.statusName(c.suStatus || 'none') + '. ' + (y ? 'Sebep: ' + y + '. ' : '') + 'Geçerli anlaşmalar yürürlükte; siyasi nüfuz payımız küçüldü ve ABD nüfuzunu genişletti.', 'country:' + c.id);
  };

  // ---------- İç muhalefet (aydınlar, gençlik) ----------
  I.dissent = function (s) {
    var L = s.laws, e = s.econ, yr = CW.year(s.t);
    var edu = CW.clamp((yr - 1953) / 35, 0, 1) * 0.6 + CW.clamp((e.policy.social - 0.04) * 5, 0, 0.4);
    var dT = 6 + 34 * edu + 10 * CW.clamp(Math.log(Math.max(1, e.ls)) / Math.log(4), 0, 1) + 5 * L.press + 3 * (s.culture.exchange ? 1 : 0)
      - (L.security === 0 ? 10 : L.security === 1 ? 4 : 0) - (L.press === 0 ? 4 : 0) + (s.counters.repression ? 2 : 0) + (e.growth < 0.02 ? 6 : 0) + (CW.USPol ? CW.USPol.infoDissent(s) - 4 : 0)
      + CW.clamp(((s.flags.malaise || 0) - 12) * 0.12, 0, 10); // V0.9.5 (F): süren orta düzey hoşnutsuzluk reform taleplerini büyütür
    dT += CW.Line ? CW.Line.eff(s, 'dis') : 0; // V0.10.3
    s.dissent = (s.dissent === undefined ? 5 : s.dissent);
    s.dissent += (CW.clamp(dT, 0, 100) - s.dissent) * 0.02;
    s.unrest += s.dissent / 900;
    if (s.factions.reform) s.factions.reform.shock = (s.factions.reform.shock || 0) + s.dissent / 2000;
  };

  // ---------- Bilim kurumu: tavsiye ve yetki ----------
  I.science = function (s) {
    var Sc = CW.Science; if (!Sc || !CW.DATA.projects) return;
    var avail = CW.DATA.projects.filter(function (p) { return s.sci.done.indexOf(p.id) < 0 && !s.sci.active.some(function (a) { return a.id === p.id; }) && !Sc.canStart(s, p.id); });
    if (CW.Grand && s.flags.sciAuto && s.sci.active.length < 3 && s.t % 3 === 0 && !CW.Grand.of(s, 'net') && !CW.Grand.check(s, 'net')) { CW.Grand.start(s, 'net'); return; } // V0.12.1: Akademi'nin eskiden tek adımda başlattığı iş
    if (s.flags.sciAuto && s.sci.active.length < 3 && avail.length && s.t % 3 === 0) {
      var pick = avail.sort(function (a, b) { return (a.race ? -1 : 0) - (b.race ? -1 : 0) || a.cost - b.cost; })[0];
      var r = Sc.start(s, pick.id); if (r && r.ok) CW.news(s, 'Bilimler Akademisi yeni bir devlet projesi başlattı: ' + pick.name, null, 1, 'science');
    } else if (!s.flags.sciAuto && avail.length && s.sci.active.length < 2 && (!s.flags.sciAdvice || s.t - s.flags.sciAdvice >= 12)) {
      s.flags.sciAdvice = s.t;
      CW.note(s, 'science', 'Bilimler Akademisi öneriyor: ' + avail.slice(0, 3).map(function (p) { return p.name; }).join(', '), 'Başlatılabilecek ' + avail.length + ' devlet projesi var. Bilim ekranından başlatabilir ya da "Akademiye yetki ver" ile uygun projeleri kurumun başlatmasına izin verebilirsiniz.', 'science');
    }
  };

  // ---------- Kırmızı hat: Washington ile sürekli kanal ----------
  I.HOT = {
    summit: { name: 'Zirve önerisi', desc: 'Liderler buluşur. Gerilim −8, ABD\'nin güveni artar, şahinler yumuşar.', cd: 24 },
    arms: { name: 'Silah sınırlama görüşmeleri', desc: 'İki taraf da silahlanma yükünü azaltır: ABD savunma harcaması düşer, biz de savunma bütçesini ordu tepkisi olmadan kısabiliriz. Ordu hizbi rahatsız olur.', cd: 48 },
    grain: { name: 'Tahıl ve teknoloji alımı', desc: 'Washington\'dan uygun koşullu tahıl ve makine. Döviz −400 milyon $, gıda dengesi ve verimlilik artar.', cd: 12 },
    swap: { name: 'Esir ve casus takası', desc: 'Küçük bir güven adımı; gerilim −3.', cd: 12 }
  };
  I.hotline = function (s, k) {
    var H = I.HOT[k]; if (!H) return CW.fail('Bilinmeyen eylem');
    if (!s.flags.hotline) return CW.fail('Kremlin–Beyaz Saray hattı henüz kurulmadı (ilk nükleer krizden sonra önerilir)');
    var cd = s.flags['hot_' + k]; if (cd && s.t < cd) return CW.fail('Bu kanal ' + (cd - s.t) + ' ay sonra yeniden kullanılabilir');
    var u = s.us, tr = s.rel.USA.SU.trust;
    if (k === 'summit') { if (s.crisis) return CW.fail('Kriz sürerken zirve yapılamaz; kriz yönetimini kullanın'); CW.tens(s, -(8)); CW.remember(s, 'USA', 'SU', 'visit', 8, 'Zirve'); u.hawk = Math.max(-0.8, u.hawk - 0.05); }
    if (k === 'arms') {
      if (tr < -35) return CW.fail('Washington\'ın güveni çok düşük (' + CW.fmt(tr) + '); önce zirve ya da küçük adımlar gerekli');
      if ((s.flags.armsControl || 0) >= 3) return CW.fail('Silah sınırlamanın bütün aşamaları tamamlandı');
      var lastA = Math.max(s.flags.armsTreatyT === undefined ? -1e9 : s.flags.armsTreatyT, s.flags.armsAppliedT === undefined ? -1e9 : s.flags.armsAppliedT); if (s.t - lastA < CW.TUNE.dip.armsGap) return CW.fail('Son silah sınırlama anlaşmasından bu yana ' + CW.TUNE.dip.armsGap + ' ay geçmedi'); // V0.9.6.1
      s.flags.armsControl = Math.min(3, (s.flags.armsControl || 0) + 1); s.flags.armsTreatyT = s.t; s.flags.armsAppliedT = s.t; u.defense = Math.max(0.04, u.defense - 0.006); CW.tens(s, -(10));
      CW.Politics.factionShock(s, { mil: -4, reform: 3, techno: 2 }); CW.remember(s, 'USA', 'SU', 'treaty', 10, 'Silah sınırlama anlaşması');
      CW.hist(s, 'SSCB ve ABD silah sınırlama anlaşması imzaladı (aşama ' + s.flags.armsControl + ').', 2, 'diplomacy');
    }
    if (k === 'grain') { if (s.econ.reserves < 400) return CW.fail('Yetersiz döviz (400 milyon $ gerekli)'); if (u.cocom && tr < -20) return CW.fail('Washington ihracat kısıtlamaları nedeniyle reddediyor'); s.econ.reserves -= 400; s.econ.foodBal = Math.min(1.08, s.econ.foodBal + 0.04); s.econ.tfp *= 1.004; CW.remember(s, 'USA', 'SU', 'treaty', 3, 'Tahıl anlaşması'); }
    if (k === 'swap') { CW.tens(s, -(3)); CW.remember(s, 'USA', 'SU', 'visit', 4, 'Esir takası'); }
    s.flags['hot_' + k] = s.t + H.cd;
    return CW.ok(H.name + ' gerçekleşti.');
  };

  // ---------- Statü yolu için yardımcılar (Diplomacy.statusParts kullanır) ----------
  I.statusExtra = function (s, xid, st, add) {
    var c = s.countries[xid]; if (!c) return;
    var rank = CW.Diplomacy.RANK[st] || 0, dep = c.dep || 0, th = I.threat(s, xid), mr = I.milRatio(s), cp = I.cp(s, c);
    if (rank >= 2 && rank <= 5) add('Sovyet yardımına bağımlılık (' + CW.fmt(dep) + ')', dep * (rank >= 4 ? 0.4 : 0.2));
    if (rank >= 3 && rank <= 5) add('Dış tehdit (' + CW.fmt(th) + '): Moskova\'nın korumasına ihtiyaç', th * 0.3);
    if (rank >= 3 && rank <= 5) { add('Sovyet askerî gücünün güvenilirliği', CW.clamp((mr - 0.8) * 25, -20, 10)); if (s.prot > 0 && I.leans(s, c.id)) add('Savunmamız zayıf: korumamıza güven azaldı', -CW.TUNE.prot.status * s.prot); }
    if (rank >= 4 && c.gov !== 'communist') add('Komünist partinin gücü (%' + CW.fmt(cp.str * 100) + ')', cp.str * 30);
    if (st === 'soviet' && c.region === 'europe') add('Avrupa\'da güçlü ulusal kimlik', -15);
  };

  // ---------- V0.9: Washington teklifleri tek Dışişleri dosyasında ----------
  // Stratejik ülkeler (büyük ekonomi veya Sovyet üssü) her zaman oyuncunun kararıdır; rutin ülkeler oyuncunun
  // verdiği yetki ve yıllık bütçe çerçevesinde bakanlıkça yanıtlanır. Otomasyon bütçeyi ve yetkiyi aşmaz.
  I.fa = function (s) { if (!s.fa) s.fa = { rival: { mode: 'ask', cap: 0, spent: 0, year: CW.year(s.t) }, log: [] }; var r = s.fa.rival; if (r.year !== CW.year(s.t)) { r.year = CW.year(s.t); r.spent = 0; } return s.fa; };
  I.strategic = function (s, c) { return c.gdp >= 45 || (c.bases || []).indexOf('SU') >= 0; };
  // V0.11.5: büyük ekonomide bedel büyüklükten yavaş artar (TUNE.rival.costAt üstünde), yoksa hiçbir rezerv yetmez
  I.counterCost = function (c, s, raw) { var t = CW.TUNE.rival, g = c.gdp <= t.costAt ? c.gdp : t.costAt * Math.pow(c.gdp / t.costAt, t.costPow); return Math.round(Math.max(60, g * 4) * (s && !raw && CW.Pole && CW.Pole.costK ? CW.Pole.costK(s) : 1)); }; // V0.12.1: s verilince önderliği paylaşmanın indirimi de sayılır // bedel ülkenin büyüklüğüne bağlıdır; bizim rezervimize değil
  // V0.10.2: aynı ülkeye tekrarlanan teklifin etkisi azalır, yıllar içinde toparlanır. c.flags.ctr = { v: son tekliflerin ağırlığı, t }
  I.ctrNow = function (s, c) { var x = c.flags && c.flags.ctr; return x ? x.v * Math.exp(-(s.t - x.t) / CW.TUNE.rival.ctrMonths) : 0; };
  I.ctrMult = function (s, c) { return 1 / (1 + CW.TUNE.rival.ctrK * I.ctrNow(s, c)); };
  // Ortaklığın kopacağı güven eşiğine uzaklık (eşikler diplomacy.js aylık adımındakiyle aynı: müttefik −10, ortak −25) ve gerçek kaybetme riski
  I.margin = function (s, c) { var r = s.rel[c.id]; return (r ? r.SU.trust : 0) + (c.suStatus === 'econ' || c.suStatus === 'strategic' ? 25 : 10); };
  I.atRisk = function (s, c) { var r = s.rel[c.id]; if (r && (CW.Surge && CW.Surge.atRisk(s, c.id) || CW.Pole && CW.Pole.risk(s, c.id))) return true; return !!r && I.margin(s, c) < CW.TUNE.rival.riskMargin && r.USA.trust > r.SU.trust; };
  // Bakanlığa önerilen yıllık yetki: rutin ortakların karşı teklif bedellerine göre
  I.faCap = function (s, all) { var tot = CW.sum(Object.values(s.countries).filter(function (c) { return c.alive && s.rel[c.id] && ['econ', 'strategic', 'ally', 'dependent'].indexOf(c.suStatus) >= 0 && (all || !I.strategic(s, c)); }), function (c) { return I.counterCost(c, s); }); return Math.max(300, Math.round(tot * CW.TUNE.rival.capShare / 100) * 100); };
  // V0.12: son iki yılda Washington'ın tekliflerini karşılamak için gereken para. s.fa.rival.need: { t0: ilk kayıt, l: [[ay, milyon $]] }
  I.needAdd = function (s, v) { if (!v) return; var r = I.fa(s).rival, n = r.need || (r.need = { t0: s.t, l: [] }), T = CW.TUNE.rules; n.l = n.l.filter(function (x) { return s.t - x[0] < T.need; }); n.l.push([s.t, Math.round(v)]); };
  // Yıllık ihtiyaç: iki yılın ortalaması, ama tek seferde gelen en büyük ihtiyaçtan az değil. Kayıt yoksa null (yalnız okur)
  I.needYear = function (s) {
    var n = s.fa && s.fa.rival && s.fa.rival.need, T = CW.TUNE.rules, L = n ? n.l.filter(function (x) { return s.t - x[0] < T.need; }) : []; if (!L.length) return null;
    return Math.max(CW.sum(L, function (x) { return x[1]; }) / CW.clamp((s.t - n.t0) / 12, 1, T.need / 12), Math.max.apply(null, L.map(function (x) { return x[1]; })));
  };
  // Önerilen yıllık sınır: gerçek ihtiyaç (kayıt yoksa ortakların bedeli), ama döviz rezervinin dörtte birinden çok değil
  I.faDef = function (s) { var y = I.needYear(s), T = CW.TUNE.rules, ist = y === null ? I.faCap(s, true) : Math.ceil(y * T.needK / 50) * 50; return Math.min(ist, Math.max(0, Math.floor(s.econ.reserves * T.rivalRes / 10) * 10)); };
  // Kural açıkken sınırı aşan dosya: sebep ve sınırı yükselten seçenek. Sınır yalnız oyuncu bu seçeneği seçince yükselir
  I.over = function (s, cost) {
    if (!I.fa0(s)) return ''; var r = s.fa.rival, u = r.year === CW.year(s.t) ? r.spent : 0; if (u + cost <= r.cap) return s.econ.reserves < cost ? 'Kalıcı kural açık, ama döviz rezervi bu teklifi karşılamaya yetmiyor. ' : '';
    return 'Kalıcı kural açık, ama yıllık sınır aşıldığı için dosya size geldi: sınır ' + CW.fmt(r.cap) + ' milyon $, bu yıl harcanan ' + CW.fmt(u) + ' milyon $, bu dosyanın bedeli ' + CW.fmt(cost) + ' milyon $. ';
  };
  I.raiseOpt = function (s, cost, eff) {
    if (!I.fa0(s)) return null; var r = s.fa.rival, u = r.year === CW.year(s.t) ? r.spent : 0; if (u + cost <= r.cap) return null; var X = Math.max(Math.ceil((u + cost) / 50) * 50, I.faDef(s));
    return { t: 'Karşıla ve yıllık sınırı ' + CW.fmt(X) + ' milyon $\'a çıkar', now: 'Bu dosya için ' + CW.fmt(cost) + ' milyon $ ödenir; güven ve bağımlılık artar.', later: 'Bakanlık bundan sonra bu sınıra kadar size sormadan karşılar. Sınırı Dosyalar ekranından düşürebilirsiniz.', ok: function (s2) { return s2.econ.reserves >= cost ? null : 'Yetersiz döviz'; }, eff: function (s2) { var q = I.fa(s2).rival; q.cap = X; q.spent += cost; eff(s2); } };
  };
  I.counter = function (s, c, by) {
    var cost = I.counterCost(c, s); if (s.econ.reserves < cost) return false;
    var k = I.ctrMult(s, c);
    s.econ.reserves -= cost; c.aidSU = (c.aidSU || 0) + cost / 1000 * 1.2;
    s.rel[c.id].SU.trust = CW.clamp(s.rel[c.id].SU.trust + 14 * k, -100, 100); c.dep = Math.min(100, (c.dep || 0) + 8 * k);
    CW.remember(s, c.id, 'SU', 'aid', CW.round(10 * k, 1), 'Sovyet karşı teklifi'); I.ctrHit(s, c); if (by) { I.fa(s).rival.spent += cost; }
    return true;
  };
  I.ctrHit = function (s, c) { c.flags = c.flags || {}; c.flags.ctr = { v: CW.round(I.ctrNow(s, c) + 1, 3), t: s.t }; if (CW.USStrat && CW.USStrat.answered) CW.USStrat.answered(s, c.id); if (CW.Pole) CW.Pole.answered(s, c.id); };
  I.letGo = function (s, c) { s.rel[c.id].SU.trust = CW.clamp(s.rel[c.id].SU.trust - 4, -100, 100); };
  I.faLog = function (s, txt) { var f = I.fa(s); f.log.unshift({ t: s.t, txt: txt }); if (f.log.length > 24) f.log.length = 24; };
  I.routine = function (s, ids) {
    var f = I.fa(s), r = f.rival, done = [], left = [];
    ids.forEach(function (id) {
      var c = s.countries[id]; if (!c) return;
      if (r.mode === 'auto' && r.spent + I.counterCost(c, s) <= r.cap && I.counter(s, c, true)) done.push(c.name);
      else { I.letGo(s, c); left.push(c.name); }
    });
    if (done.length || left.length) {
      var txt = (done.length ? 'Karşı teklif: ' + done.join(', ') + '. ' : '') + (left.length ? 'Yanıtsız bırakıldı: ' + left.join(', ') + '.' : '') + (r.mode === 'auto' ? ' Yıllık yetki: ' + CW.fmt(r.spent) + ' / ' + CW.fmt(r.cap) + ' milyon $.' : '');
      I.faLog(s, txt);
      // KALİBRASYON: otomatik rutin işlemler günlüğe geçer; oyuncu bunlar için sürekli bildirim almaz.
      if (r.mode === 'auto' && (r.lastRoutineNote === undefined || s.t - r.lastRoutineNote >= 6)) { r.lastRoutineNote = s.t; CW.note(s, 'diplomacy', 'Dışişleri: Washington tekliflerine rutin yanıt', txt, 'diplomacy'); }
    }
  };
  // V0.11.5: yıllık sınıra sığanlar: önce kaybedilme riski olan, sonra ucuz olan. Kural zaten açıksa fa0 doğrudur. İkisi de yalnız okur
  I.fa0 = function (s) { var r = s.fa && s.fa.rival; return !!(r && r.mode === 'auto' && r.all); };
  I.fit = function (s, ids, cap) { var r = s.fa && s.fa.rival, left = Math.min(cap - (r && r.year === CW.year(s.t) ? r.spent : 0), s.econ.reserves), C = function (id) { return s.countries[id]; }; return ids.slice().sort(function (a, b) { return I.atRisk(s, C(b)) - I.atRisk(s, C(a)) || I.counterCost(C(a), s) - I.counterCost(C(b), s) || (a < b ? -1 : 1); }).filter(function (id) { var v = I.counterCost(C(id), s); if (v > left) return false; left -= v; return true; }); };
  // V0.11.1: kalıcı kural (r.all) — yıllık sınıra kadar her ortağa karşı teklif; sınırı aşanlar döner ve oyuncuya sorulur
  I.cover = function (s, ids) {
    var r = I.fa(s).rival, done = [], v0 = r.spent, left = ids.filter(function (id) { var c = s.countries[id]; if (r.spent + I.counterCost(c, s) <= r.cap && I.counter(s, c, true)) { done.push(c.name); return false; } return true; });
    if (done.length) { I.faLog(s, 'Kuralla karşı teklif: ' + done.join(', ') + ' (' + CW.fmt(r.spent - v0) + ' milyon $).'); CW.Rules.count(s, 'rival', done.length); s.rules.y.usd = (s.rules.y.usd || 0) + r.spent - v0; }
    return left;
  };
  I.rivalMonth = function (s, ids) {
    if (!ids.length && !(s.fa && s.fa.rival && (s.fa.rival.pending || []).length)) return;
    var r = I.fa(s).rival;
    var all = (r.pending || []).concat(ids).filter(function (id, i, a) { return a.indexOf(id) === i && s.countries[id] && s.countries[id].alive; });
    var strat = all.filter(function (id) { return I.strategic(s, s.countries[id]); }), rout = all.filter(function (id) { return strat.indexOf(id) < 0; });
    r.pending = []; I.needAdd(s, CW.sum(ids.filter(function (id) { return s.countries[id] && s.countries[id].alive; }), function (id) { return I.counterCost(s.countries[id], s); }));
    if (r.mode === 'auto' && r.all) strat = I.cover(s, all);
    else if (r.mode === 'ask') strat = strat.concat(rout); else I.routine(s, rout);
    if (!strat.length) return;
    // V0.10.2: stratejik ülkeler de toplu dosyadadır; dosya yılda en çok bir kez gelir. Yalnız gerçekten kaybedilebilecek ülke bekletilmez.
    var T = CW.TUNE.rival, d = s.decisions.filter(function (x) { return x.ev === 'rival_dossier'; })[0], C = function (id) { return s.countries[id]; };
    r.urg = r.urg || {}; var urgent = strat.filter(function (id) { return I.atRisk(s, C(id)) && (r.urg[id] === undefined || s.t - r.urg[id] >= T.askGap); }), due = r.lastAsk === undefined || s.t - r.lastAsk >= T.askGap;
    if (!d && !urgent.length) {
      if (!due) { r.pending = strat; return; }
      if (!strat.some(function (id) { return I.margin(s, C(id)) < T.safeMargin; })) { I.faLog(s, 'Bize güveni yüksek ortaklar Washington\'ın teklifini kendileri geri çevirdi: ' + strat.map(function (id) { return C(id).name; }).join(', ') + '.'); return; }
    }
    urgent.forEach(function (id) { r.urg[id] = s.t; }); r.lastAsk = s.t;
    if (d) {
      d.ctx.ids = d.ctx.ids.concat(strat).filter(function (id, i, a) { return a.indexOf(id) === i; });
      var def = CW.Events.DEFS.rival_dossier; d.text = def.text(s, d.ctx); d.optLabels = def.opts(s, d.ctx).map(function (o) { return { t: o.t, danger: !!o.danger }; });
    } else CW.Events.queue(s, 'rival_dossier', { ids: strat });
  };

  // ---------- Karar dosyaları ----------
  var def = function (d) { CW.Events.DEFS[d.id] = d; };
  def({ id: 'rival_offer', cat: 'diplomacy', critical: false, repeat: true, title: 'Washington ortağımıza göz dikti',
    cond: function () { return false; }, // yalnızca nüfuz modülü kuyruğa alır
    text: function (s, x) { var c = s.countries[x.cid], r = s.rel[x.cid]; if (!c || !r) return 'Ortaklık tehlikede.'; return I.over(s, I.counterCost(c, s)) + c.name + ' ile ortaklığımız (' + CW.World.statusName(c.suStatus) + ') tehlikede. ABD ekonomik yardım ve siyasi işbirliği teklif ediyor; ' + CW.ek(c.name, 'in') + ' Washington\'a güveni ' + CW.fmt(r.USA.trust) + ', bize ' + CW.fmt(r.SU.trust) + '. Ortaklığın zayıflaması ticari ayrıcalıklarımızı, pazar ve hammadde payımızı riske atar. Geçerli anlaşmalar kendi şartlarına göre sürer.'; },
    opts: function (s, x) {
      var c = s.countries[x.cid], cost = I.counterCost(c, s), up = I.raiseOpt(s, cost, function (s2) { I.counter(s2, c, false); });
      return (up ? [up] : []).concat([
        { t: 'Karşı teklif: kalkınma yardımı ve kredi (' + cost + ' milyon $)', ok: function (s2) { return s2.econ.reserves >= cost ? null : 'Yetersiz döviz'; }, eff: function (s2) { I.counter(s2, c, false); } },
        { t: 'Baskı: ticaret ayrıcalıklarını kesmekle tehdit et', eff: function (s2) { if (CW.chance(s2, 0.25 + (c.dep || 0) / 200)) { s2.rel[c.id].SU.trust = CW.clamp(s2.rel[c.id].SU.trust + 4, -100, 100); CW.remember(s2, c.id, 'SU', 'threat', -6, 'Moskova\'nın ticaret baskısı'); } else { c.flags.stDropOk = false; if (CW.Needs) CW.Needs.mark(s2, c, 'ticareti kesme tehdidimiz'); c.suStatus = 'none'; CW.remember(s2, c.id, 'SU', 'threat', -14, 'Moskova\'nın ticaret baskısı'); } } },
        { t: 'Bırak: zorlamayalım', eff: function (s2) { s2.rel[c.id].SU.trust = CW.clamp(s2.rel[c.id].SU.trust - 4, -100, 100); } }
      ]);
    } });
  // V0.12.1: teklifin sahibi Washington ya da üçüncü güç merkezi; ikisi tek dosyada birleşir
  I.who = function (s, ids) { var P = CW.Pole, C = P && P.cur(s), po = C ? ids.filter(function (id) { return P.risk(s, id); }) : [], n = C ? P.name(s, C.id) : '', all = po.length > 0 && po.length === ids.length; return { po: po, name: n, all: all, txt: all ? n : po.length ? 'Washington ve ' + n : 'Washington' }; };
  var names = function (s, ids) { return ids.map(function (id) { return s.countries[id] && s.countries[id].name; }).filter(Boolean); };
  def({ id: 'rival_dossier', cat: 'diplomacy', critical: false, repeat: true, title: 'Dışişleri raporu: Washington ortaklarımıza teklif sundu',
    titleFn: function (s, x) { var W = I.who(s, x.ids || []); return 'Dışişleri raporu: ' + W.txt + ' ortaklarımıza teklif sundu'; },
    cond: function () { return false; },
    text: function (s, x) {
      var ids = (x.ids || []).filter(function (id) { return s.countries[id] && s.countries[id].alive; });
      var st = ids.filter(function (id) { return I.strategic(s, s.countries[id]); }), ro = ids.filter(function (id) { return st.indexOf(id) < 0; });
      var tot = ids.reduce(function (a, id) { return a + I.counterCost(s.countries[id], s); }, 0);
      var rk = ids.filter(function (id) { return I.atRisk(s, s.countries[id]); }), tired = ids.filter(function (id) { return I.ctrMult(s, s.countries[id]) < 0.75; });
      var W = I.who(s, ids); return I.over(s, tot) + (W.po.length && !W.all ? CW.ek(W.name, 'in') + ' teklifiyle gitmek üzere olan: ' + names(s, W.po).join(', ') + '. ' : '') + W.txt + ' son dönemde ' + ids.length + ' ortağımıza ekonomik yardım ve siyasi işbirliği teklifi sundu. ' +
        (rk.length ? 'Gerçekten kaybedilebilecek olanlar: ' + names(s, rk).join(', ') + '. ' : 'Hiçbiri kopma noktasında değil; cevapsız kalırsak güven biraz azalır. ') +
        (CW.Surge && ids.some(function (id) { return CW.Surge.atRisk(s, id); }) ? 'Bu, hızlı yakınlaşmamıza karşı başlatılan atağın parçası: karşılık vermediğimiz riskli ülke altı ay sonra bir basamak uzaklaşır. ' : '') +
        (st.length ? 'Stratejik önemde: ' + names(s, st).join(', ') + '; bunların kaybı ticaret anlaşmalarını ve bölgedeki konumumuzu sarsar. ' : '') +
        (ro.length ? 'Rutin: ' + names(s, ro).join(', ') + '; bakanlık bu ülkelere verilecek yanıtın kendisine bırakılmasını öneriyor. ' : '') +
        (tired.length ? 'Son yıllarda sık teklif verdiğimiz ülkelerde yeni teklifin etkisi azaldı: ' + tired.map(function (id) { return s.countries[id].name + ' (%' + Math.round(I.ctrMult(s, s.countries[id]) * 100) + ')'; }).join(', ') + '. ' : '') +
        'Hepsine karşı teklif toplam ' + CW.fmt(tot) + ' milyon $ tutar.';
    },
    opts: function (s, x) {
      var ids = (x.ids || []).filter(function (id) { return s.countries[id] && s.countries[id].alive; });
      var st = ids.filter(function (id) { return I.strategic(s, s.countries[id]); }), ro = ids.filter(function (id) { return st.indexOf(id) < 0; });
      var tot = ids.reduce(function (a, id) { return a + I.counterCost(s.countries[id], s); }, 0);
      var cap = I.faDef(s), sum = function (L) { return CW.sum(L, function (id) { return I.counterCost(s.countries[id], s); }); }, rk = ids.filter(function (id) { return I.atRisk(s, s.countries[id]); }), rkC = sum(rk);
      var o = [], after = 'Karşılık gören Washington aynı teklifi yinelemez, başka bir yöntem dener. Aynı ülkeye yeni teklifin etkisi birkaç yıl azalır.';
      if (rk.length && rk.length < ids.length) o.push({ t: 'Yalnız kaybedilme riski olanlara karşı teklif (' + rk.length + ' ülke, ' + CW.fmt(rkC) + ' milyon $)', now: names(s, rk).join(', ') + ': güven ve bağımlılık artar. Ötekilerde güven biraz azalır.', later: after, ok: function (s2) { return s2.econ.reserves >= rkC ? null : 'Yetersiz döviz'; }, eff: function (s2) { ids.forEach(function (id) { if (rk.indexOf(id) >= 0) I.counter(s2, s2.countries[id], false); else I.letGo(s2, s2.countries[id]); }); } });
      o.push({ t: 'Hepsine karşı teklif (' + CW.fmt(tot) + ' milyon $)', now: 'Hepsinde güven ve bağımlılık artar.', later: after, ok: function (s2) { return s2.econ.reserves >= tot ? null : 'Yetersiz döviz'; }, eff: function (s2) { ids.forEach(function (id) { I.counter(s2, s2.countries[id], false); }); } });
      var up = I.raiseOpt(s, tot, function (s2) { ids.forEach(function (id) { I.counter(s2, s2.countries[id], false); }); }); if (up) o.push(up);
      var fit = I.fit(s, ids, cap), out = ids.filter(function (id) { return fit.indexOf(id) < 0; }), auto = I.fa0(s);
      if (!auto) o.push({ t: 'Bakanlığa yetki ver: yılda en çok ' + CW.fmt(cap) + ' milyon $', now: fit.length ? 'Şimdi sınıra sığanlar karşılanır: ' + names(s, fit).join(', ') + ' (' + CW.fmt(sum(fit)) + ' milyon $).' : 'Sınır bugün hiçbirine yetmiyor; bakanlık sonraki teklifleri bu sınıra kadar karşılar.', later: (out.length ? 'Sığmayanlar size ayrıca sorulur: ' + names(s, out).join(', ') + '. ' : '') + 'Kuralı ve sınırı Dosyalar ekranından değiştirebilirsiniz.', ok: function () { return cap > 0 ? null : 'Yetersiz döviz'; }, eff: function (s2) { var r = I.fa(s2).rival; r.mode = 'auto'; r.all = 1; r.cap = cap; var left = I.cover(s2, I.fit(s2, ids, cap)).concat(out); if (left.length) CW.Events.queue(s2, 'rival_dossier', { ids: left }); } });
      o.push({ t: 'Mevcut politikayı koru: ek teklif yok', now: 'Para harcanmaz; bu ülkelerde Moskova\'ya güven biraz azalır.', later: 'Güveni zaten düşük olan ortak kopabilir. Yeni dosya en erken bir yıl sonra gelir.', eff: function (s2) { ids.forEach(function (id) { I.letGo(s2, s2.countries[id]); }); } });
      o.push({ t: 'Müdahale etme: rutin ülkelerde bundan sonra da yanıt verme', now: 'Para harcanmaz; bu ülkelerde Moskova\'ya güven biraz azalır.', later: 'Rutin ülkeler artık sorulmaz ve her teklifte biraz daha uzaklaşır; stratejik ülkeler yine sorulur.', eff: function (s2) { I.fa(s2).rival.mode = 'none'; ids.forEach(function (id) { I.letGo(s2, s2.countries[id]); }); } });
      return o;
    } });
  // V0.10.2: fazla döviz tek seferlik etkiler yerine birkaç büyük ve kalıcı projeye bağlanır (FX.BIG). En çok üç aday sunulur:
  // sıradaki Batı fabrikası, Avrupa boru hattı ve bir ortak ülkede sanayi bölgesi. Bedel rezerve değil projenin kendisine bağlıdır.
  I.surplusPicks = function (s) { var L = CW.FX.bigList(s), p = L.filter(function (b) { return CW.FX.BIG[b.k].kind === 'plant'; }), o = p.filter(function (b) { return !b.why; })[0] || p[0]; return (o ? [o] : []).concat(L.filter(function (b) { return CW.FX.BIG[b.k].kind !== 'plant'; })); };
  def({ id: 'fx_surplus', cat: 'economy', critical: false, repeat: true, title: 'Döviz rezervi birikti', cond: function () { return false; },
    text: function (s) {
      var R = CW.Economy.oilRisk(s);
      return 'Döviz rezervimiz ' + CW.fmt(s.econ.reserves / 1000, 1) + ' milyar $; güvenlik hedefimiz ' + CW.fmt(CW.FX.target(s) / 1000, 1) + ' milyar $. ' + (R ? 'İhracatımızın ' + CW.ek(CW.pct(R.share, 0), 'si') + ' enerji: petrol fiyatı yarıya inerse yılda ' + CW.fmt(R.loss / 1000, 1) + ' milyar $ kaybederiz. ' : '') + 'Gosplan fazlanın petrole bağlı olmayan kalıcı bir projeye bağlanmasını öneriyor. Rezervi elde tutmanın bir cezası yok; kötü yıllar için güvencedir.';
    },
    opts: function (s, x) { // adaylar dosya açılırken sabitlenir (x.p); koşullar o an yeniden denetlenir
      return (x && x.p ? x.p.map(function (q) { return CW.FX.bigInfo(s, q[0], q[1] || undefined); }) : I.surplusPicks(s)).map(function (b) {
        return { t: b.name + (b.sup ? ' (satıcı: ' + CW.cname(s, b.sup) + ')' : '') + ' — ' + CW.fmt(b.cost) + ' milyon $, ' + b.months + ' ay', ok: function (s2) { return CW.FX.bigCheck(s2, b.k, b.id || undefined); }, now: CW.fmt(b.adv) + ' milyon $ peşin ödenir, kalanı ' + b.months + ' ayda taksitle.', later: b.gain + ' ' + b.risk, eff: function (s2) { CW.FX.bigStart(s2, b.k, b.id || undefined); } };
      }).concat([{ t: 'Rezervi koru', now: 'Para harcanmaz; petrol fiyatı düşerse rezerv kaybı karşılar.', later: 'Projeler Ekonomi ekranındaki döviz bölümünden her zaman başlatılabilir; dosya beş yıl gelmez.', eff: function (s2) { s2.flags.fxCd = s2.t + 60; } }]);
    } });
})();
