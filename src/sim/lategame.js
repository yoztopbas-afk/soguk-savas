// V0.6: Geç dönem (1970 sonrası) ve 1991 sonrası dünya.
//  - Yaşlanan liderlik (gerontokrasi): devlet aygıtına yük, kuşak değişimi kararı.
//  - Bilgi devrimi: 1975'ten sonra ABD bilgisayarda hızlanır; geride kalan ve bilgisayar birikimi düşük olan ekonominin tavanı düşer.
//  - Durgunluk ve reform baskısı: beş yıllık büyüme ortalaması düşünce teknokratlar ve reformcular seçenek sunar.
//  - Alkolizm ve sağlık krizi, Batı kredileri, ikinci petrol şoku.
//  - 1991 sonrası: internet, küresel ticaret, uluslararası terör, 2000'lerin petrol patlaması, Çin'in yükselişi.
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var LG = CW.Late = {};
  // Salt okunur dönem karşılaştırması: hayatta kalma tek başarı ölçütü değildir.
  LG.competition = function (s) {
    var e=s.econ, totals=CW.Economy.unionTotals(s), orgs=Object.values(s.orgs).filter(function(o){return o.active&&o.members.indexOf('SU')>=0;}), obligations=0, kept=0, breaches=0;
    s.treaties.forEach(function(t){if(t.parties.indexOf('SU')<0)return;t.clauses.forEach(function(c){if(c.from!=='SU')return;obligations++;if(c.broken)breaches++;else if(c.executed&&(c.live||t.status==='expired'))kept++;});});
    return {perCap:totals.perCap,living:e.ls,technology:CW.sum(Object.keys(s.sci.lvl),function(k){return s.sci.lvl[k];})/Math.max(1,Object.keys(s.sci.lvl).length),domesticDebtRatio:(e.domDebt||0)/Math.max(1,e.gdp*e.P),externalDebtMN:CW.sum(e.debt.filter(function(d){return d.kind==='ext';}),function(d){return d.principal;}),reserves:e.reserves,foodBalance:e.foodBal,militaryRatio:s.countries.SU.mil/Math.max(1,s.us.mil),economicRatio:totals.real/Math.max(1,s.us.gdp),partners:Object.values(s.countries).filter(function(c){return c.alive&&c.id!=='SU'&&c.id!=='USA'&&c.suStatus&&c.suStatus!=='none';}).length,orgCohesion:orgs.length?CW.sum(orgs,function(o){return o.cohesion;})/orgs.length:0,credibility:CW.Statesmanship?CW.Statesmanship.reliability(s,'SU'):0.6,obligations:obligations,kept:kept,breaches:breaches,tension:s.tension,satisfaction:s.satisfaction,stability:s.control};
  };
  LG.avgAge = function (s) { var ids = (s.presidium || []).filter(function (id) { return s.chars[id] && s.chars[id].alive !== false; }); if (!ids.length) return 55; return CW.sum(ids, function (id) { return CW.age(s, s.chars[id]); }) / ids.length; };
  // Bilgi devrimi açığı: tavandan düşülür (Economy.ceilParts içinde)
  LG.infoGap = function (s) {
    if (CW.year(s.t) < 1975) return 0;
    var gap = s.sci.us.computing - s.sci.lvl.computing;
    var T = CW.TUNE.late; return CW.clamp(gap - T.infoGapFree, 0, 3) * T.infoGapK * (1 - (s.econ.digital || 0));
  };
  LG.geroLoad = function (s) { var a = LG.avgAge(s); return a > 64 ? CW.round((a - 64) * 0.4, 1) : 0; };

  LG.month = function (s) {
    var yr = CW.year(s.t), e = s.econ, L = s.late = s.late || { g5: e.growth || 0.04 }, T = CW.TUNE.late;
    L.g5 += ((e.growth || 0) - L.g5) / 60;
    // ABD'de mikroelektronik devrimi (kişisel bilgisayar, ağlar)
    if (yr >= 1975 && yr < 2005) s.sci.us.computing += T.usComputing / 12;
    // Gerontokrasi: kuşak değişimi
    var age = LG.avgAge(s);
    if (yr >= 1965 && age > 67 && (!s.flags.geroCd || s.t > s.flags.geroCd) && CW.chance(s, T.pGero)) { s.flags.geroCd = s.t + 60; CW.Events.queue(s, 'generation_change'); }
    // Durgunluk tartışması
    if (yr >= 1968 && L.g5 < 0.025 && (!s.flags.stagCd || s.t > s.flags.stagCd) && CW.chance(s, T.pStag) && !(CW.Stall && (CW.Stall.recent(s) || s.flags.stallQ !== undefined || CW.Stall.ripe(s)))) { s.flags.stagCd = s.t + 72; CW.Events.queue(s, 'stagnation_debate'); }
    if (CW.Stall) CW.Stall.month(s); // V0.11.4: üç yıl büyümeyen ekonomide tek dosya; eski tartışma o sırada açılmaz
    // Alkolizm ve sağlık
    if (yr >= 1972 && !s.flags.alcohol && e.ls < 2.2 && L.g5 < 0.035 && CW.chance(s, T.pAlcohol)) { s.flags.alcohol = s.t; CW.Events.queue(s, 'alcohol_crisis'); }
    // Batı kredileri
    if (yr >= 1970 && yr <= 1986 && !s.flags.westCredit && (s.us.posture === 'detente' || s.us.doctrine === 'detente') && e.reserves < 4000 && CW.chance(s, T.pCredit)) { s.flags.westCredit = s.t; CW.Events.queue(s, 'western_credits'); }
    // İkinci petrol şoku (İran'da devrim ya da Körfez savaşı)
    if (yr >= 1977 && !s.flags.oilShock2 && s.flags.oilShock && (s.countries.IRN && s.countries.IRN.govSince > s.t - 6 || CW.chance(s, 0.004))) {
      s.flags.oilShock2 = s.t; s.world.shock = -0.01; CW.hist(s, 'İkinci petrol şoku: fiyatlar yeniden ikiye katlandı.', 3, 'economy');
      CW.news(s, 'Körfez\'de kriz: petrol fiyatları yeniden fırladı', { su: 'Kapitalist dünyanın enerji krizi derinleşiyor.', west: 'Benzin kuyrukları geri döndü.', nam: 'Petrol ithalatçısı yoksul ülkeler borç batağında.' }, 3, 'economy');
    }
    // 1991 sonrası dünya
    if (yr >= 1993 && !s.flags.internet && CW.chance(s, T.pInternet)) { s.flags.internet = s.t; CW.Events.queue(s, 'internet_age'); }
    if (yr >= 1992 && !s.flags.wto && CW.chance(s, T.pWto)) { s.flags.wto = s.t; CW.Events.queue(s, 'world_trade'); }
    if (yr >= 1999 && !s.flags.terror && CW.chance(s, T.pTerror)) { s.flags.terror = s.t; CW.Events.queue(s, 'terror_us'); }
    if (yr >= 2000 && !s.flags.oilBoom) { s.flags.oilBoom = s.t; CW.news(s, 'Asya talebiyle petrol fiyatları uzun bir yükselişe geçti', null, 2, 'economy'); }
    if (CW.Post91) CW.Post91.month(s); // V0.8.8
    var C = s.countries.CHN;
    if (C && C.alive && !s.flags.chinaPassSU && C.gdp > e.gdp * 2.6) { s.flags.chinaPassSU = s.t; CW.hist(s, 'Çin ekonomisi Sovyetler Birliği\'ni geçti.', 3, 'world'); CW.note(s, 'world', 'Çin ekonomisi bizi geçti', 'Çin\'in toplam üretimi Sovyet ekonomisini aştı. Pekin artık Asya\'da ve Üçüncü Dünya\'da bizimle eşit ağırlıkta.', 'country:CHN', true); }
  };

  var def = function (d) { CW.Events.DEFS[d.id] = d; };
  var no = function () { return false; };
  var shockAll = function (s, v) { Object.values(s.reps).forEach(function (r) { if (r.status === 'member') r.shock = (r.shock || 0) + v; }); };
  var law = function (s, k, to) { if (s.laws[k] >= to) return; var r = CW.Politics.proposeLaw(s, k, s.laws[k] + 1, true); if (!r.ok) CW.note(s, 'politics', 'Yasa girişimi engellendi', r.msg, 'laws'); };
  def({ id: 'generation_change', defIdx: 1, cat: 'politics', critical: false, repeat: true, title: 'Yaşlanan liderlik', cond: no,
    text: function (s) { return 'Prezidyum üyelerinin yaş ortalaması ' + CW.fmt(LG.avgAge(s)) + '. Toplantılar kısalıyor, kararlar erteleniyor; bakanlıklarda aynı kadrolar yirmi yıldır görevde. Genç sekreterler ve bölge yöneticileri yükselmek istiyor.'; },
    opts: [
      { t: 'Kuşak değişimi: eski kuşağı onurlu emekliliğe gönder', eff: function (s) { var old = (s.presidium || []).filter(function (id) { return s.chars[id] && CW.age(s, s.chars[id]) > 70 && id !== s.leaderId; }); old.slice(0, 3).forEach(function (id) { CW.Politics.retire(s, s.chars[id], 'kuşak değişimiyle onurlu emekliliğe ayrıldı'); }); /* V0.8.1: emeklilik ölüm değildir */ s.power = Math.max(0, s.power - 6); CW.Politics.factionShock(s, { appar: -6, reform: 5, techno: 4 }); CW.hist(s, 'Yaşlı Prezidyum üyeleri emekliye ayrıldı; yeni kuşak yükseldi.', 2, 'politics'); } },
      { t: 'İstikrarı koru: deneyimli kadrolar görevde kalsın', eff: function (s) { CW.Politics.factionShock(s, { appar: 3, reform: -2 }); } }
    ] });
  def({ id: 'stagnation_debate', defIdx: 3, cat: 'economy', critical: false, repeat: true, title: 'Durgunluk tartışması', cond: no,
    text: function (s) { return 'Son beş yılın ortalama büyümesi %' + CW.fmt((s.late.g5 || 0) * 100, 1) + '. Gosplan hedefleri tutturamıyor, teknoloji açığı büyüyor. Teknokratlar ve reformcular Prezidyum\'a dört yol sunuyor.'; },
    opts: [
      { t: 'İşletme reformu: kâr, satış ve özerklik (planlama +1)', eff: function (s) { law(s, 'planning', 3); CW.Politics.factionShock(s, { techno: 4, appar: -3 }); } },
      { t: 'Hızlandırma: yatırımı artır, makine sanayisine yüklen', eff: function (s) { s.econ.policy.invest = Math.min(0.35, s.econ.policy.invest + 0.02); s.econ.tfp *= 0.995; CW.Politics.factionShock(s, { hard: 3, techno: 1 }); CW.Economy.computeBudget(s); } },
      { t: 'Açıklık: basın serbestliği ve yolsuzlukla mücadele (basın +1)', eff: function (s) { law(s, 'press', 3); s.econ.tfp *= 1.01; s.dissent = (s.dissent || 0) + 4; CW.Politics.factionShock(s, { reform: 5, sec: -4, appar: -3 }); } },
      { t: 'Mevcut düzen: disiplin kampanyası yeter', eff: function (s) { CW.Politics.factionShock(s, { appar: 3, reform: -3 }); } }
    ] });
  def({ id: 'alcohol_crisis', defIdx: 1, cat: 'politics', critical: false, once: true, title: 'Alkolizm ve halk sağlığı', cond: no,
    text: 'Sağlık Bakanlığı raporu: alkol tüketimi kişi başına iki katına çıktı, erkeklerde yaşam beklentisi düşüyor, fabrikalarda devamsızlık artıyor. Votka vergisi ise bütçe gelirlerinin önemli bir kalemi.',
    opts: [
      { t: 'Alkol yasağı kampanyası: üretimi kıs, satışı sınırla', eff: function (s) { s.flags.antiAlcohol = s.t; s.econ.tfp *= 1.008; shockAll(s, -6); s.econ.reserves -= 200; CW.Politics.factionShock(s, { reform: 2, appar: -2 }); CW.hist(s, 'Alkol karşıtı kampanya başladı.', 2, 'politics'); } },
      { t: 'Fiyatları artır, tedaviye yatırım yap', eff: function (s) { s.econ.tfp *= 1.003; shockAll(s, -2); } },
      { t: 'Görmezden gel', eff: function (s) { s.econ.tfp *= 0.995; s.flags.alcoholIgnored = s.t; } }
    ] });
  def({ id: 'western_credits', defIdx: 2, cat: 'economy', critical: false, once: true, title: 'Batı bankalarından kredi teklifi', cond: no,
    text: 'Yumuşama ortamında Batı Alman ve Fransız bankaları uzun vadeli kredi teklif ediyor: tahıl, makine ve tüketim malı ithalatı için. Polonya ve Macaristan da benzer krediler alıyor. Faiz bugün düşük; ama borç döviz cinsinden.',
    opts: [
      { t: 'Büyük kredi: 6.000 milyon $, %7, 10 yıl', eff: function (s) { s.econ.reserves += 6000; s.econ.debt.push({ id: CW.uid(s, 'd'), kind: 'ext', lender: 'Batı bankaları konsorsiyumu', principal: 6000, rate: 0.07, term: 120, left: 120 }); CW.Politics.factionShock(s, { techno: 3, hard: -3 }); } },
      { t: 'Sınırlı kredi: 2.000 milyon $, %6,5, 8 yıl', eff: function (s) { s.econ.reserves += 2000; s.econ.debt.push({ id: CW.uid(s, 'd'), kind: 'ext', lender: 'Batı bankaları konsorsiyumu', principal: 2000, rate: 0.065, term: 96, left: 96 }); } },
      { t: 'Reddet: Batı\'ya borçlanmayız', eff: function (s) { CW.Politics.factionShock(s, { hard: 2 }); } }
    ] });
  def({ id: 'internet_age', defIdx: 1, cat: 'science', critical: false, once: true, title: 'Bilgi çağı: uluslararası bilgisayar ağı', cond: no,
    text: 'Batı\'da üniversiteleri ve şirketleri birbirine bağlayan küresel bilgisayar ağı hızla yayılıyor. Bilimler Akademisi katılmak istiyor; KGB, denetlenemeyen bilgi akışından endişeli.',
    opts: [
      { t: 'Ağa tam açıl', eff: function (s) { s.flags.netOpen = s.t; s.econ.digital = Math.min(1, (s.econ.digital || 0) + 0.08); s.dissent = (s.dissent || 0) + 8; s.culture.soft += 4; CW.Politics.factionShock(s, { techno: 5, reform: 4, sec: -6 }); } },
      { t: 'Ulusal ağ: denetimli bağlantı', eff: function (s) { s.flags.netNational = s.t; s.econ.digital = Math.min(1, (s.econ.digital || 0) + 0.04); s.dissent = (s.dissent || 0) + 2; s.control += 1; } },
      { t: 'Yasakla', eff: function (s) { s.econ.digital = Math.max(0, (s.econ.digital || 0) - 0.05); s.culture.soft -= 5; CW.Politics.factionShock(s, { sec: 3, techno: -5 }); } }
    ] });
  def({ id: 'world_trade', defIdx: 1, cat: 'economy', critical: false, once: true, title: 'Küresel ticaret sistemine katılım', cond: no,
    text: 'Dünya ticaret örgütü üyelik müzakeresi öneriyor. Şartlar: gümrük indirimleri, sübvansiyonların azaltılması, yabancı yatırıma açılım. Teknokratlar büyüme fırsatı görüyor; ağır sanayi ve tarım bakanlıkları rekabetten korkuyor.',
    opts: [
      { t: 'Tam üyelik', eff: function (s) { law(s, 'foreigntrade', 2); s.econ.tfp *= 1.015; shockAll(s, -4); CW.Politics.factionShock(s, { techno: 5, hard: -5, appar: -2 }); } },
      { t: 'Aşamalı katılım', eff: function (s) { law(s, 'foreigntrade', 1); s.econ.tfp *= 1.006; } },
      { t: 'Katılma', eff: function (s) { CW.Politics.factionShock(s, { hard: 2 }); } }
    ] });
  def({ id: 'terror_us', defIdx: 0, cat: 'diplomacy', critical: false, once: true, title: 'ABD\'ye büyük terör saldırısı', cond: no,
    text: 'Radikal bir İslamcı örgüt ABD\'de binlerce kişinin öldüğü saldırılar düzenledi. Washington "teröre karşı savaş" ilan ediyor ve dünyadan destek istiyor. Örgütün kökleri Afganistan ve Orta Asya\'ya uzanıyor.',
    opts: [
      { t: 'Tam işbirliği: istihbarat paylaş, hava sahası aç', eff: function (s) { CW.tens(s, -(10)); CW.remember(s, 'USA', 'SU', 'treaty', 15, 'Teröre karşı işbirliği'); s.us.hawk = Math.max(0, s.us.hawk - 0.05); CW.Politics.factionShock(s, { sec: 2, hard: -2 }); } },
      { t: 'Taziye ve sınırlı işbirliği', eff: function (s) { CW.tens(s, -(3)); CW.remember(s, 'USA', 'SU', 'treaty', 4, 'Sovyet taziyesi'); } },
      { t: 'Mesafeli dur: ABD\'nin Orta Asya\'ya girmesine karşı çık', eff: function (s) { CW.tens(s, 2); CW.Politics.factionShock(s, { mil: 2, reform: -2 }); } }
    ] });
})();
