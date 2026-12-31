// V0.8.3: denge katsayıları tek yerde (KALİBRASYON). Oyun dengesini değiştirmek için önce buraya bakın.
// KAPSAM: şimdilik yalnızca V0.8.1–V0.8.3'te eklenen ya da yeniden ayarlanan katsayılar burada. V0.1–V0.8 arasındaki
// eski katsayıların çoğu hâlâ kendi modüllerinde (yanlarında "KALİBRASYON" notuyla) duruyor; taşındıkça bu dosya büyüyecek.
// Kural: bir katsayı buraya taşındığında modüldeki sabit silinir ve CW.TUNE okunur (iki yerde aynı sayı tutulmaz).
(function () {
  'use strict';
  CW.TUNE = {
    // KALİBRASYON: tarımda makineleşme ve girdilerin olgun dönemde yayılması; tarihsel kesinlik değildir.
    agri: { earlyRate: 0.027, catchupYears: 25, lateRate: 0.01 },
    // KALİBRASYON: iç piyasada tasarruf akışı ve borç çevirme güveni; bir borç tavanı değildir.
    credit: { savingShare: 0.15, liquidShare: 0.5, debtKnee: 0.5, inflationKnee: 0.08, serviceKnee: 0.2, protest: 2 },
    // KALİBRASYON: siyasi pazarlık modeli; tarihsel kişilik veya suçlama değildir.
    geo: { memoryMonths: 60, personalWeight: 0.35, credWeight: 15, promiseGain: 0.02, promiseLoss: 0.08, talkMonths: 6, reviewMonths: 3, offerMonths: 3, maxOffers: 2, usCarryMonths: 6, aidFraction: 0.2, aidMax: 120, leaderWaste: 0.25, covertCost: 12, allyGrant: 140, allyStability: 0.02, covertMonthly: 2, rebelCost: 60, warFraction: 0.1, crisisCooldown: 60, supportStep: 0.02, supportCap: 0.1, reviewCooldown: 24,
    persona: { low: 0.25, range: 501, sovShare: 0.7, cap: 20, diplomacy: 2, ideology: 4, reliability: 8, baseCost: 18, accessCost: 5, pragmaticGain: 3, guaranteeGain: 2, ambitionGain: 3, scoreLow: -30, scoreHigh: 15 },
    network: { maturity: 60, clearing: 0.6, trade: 0.2, tech: 0.05, aid: 0.1, cap: 0.75, bw: 0.15, economic: 0.5, dollarCap: 0.8 } },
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
    // --- V0.10: hayat pahalılığı (economy.js, politics.js, victory.js) — KALİBRASYON ---
    infl: {
      months: 12,          // enflasyon ortalamasının süresi: tek aylık fiyat sıçraması cezalandırılmaz
      satKnee: 0.05,       // bu yıllık ortalamaya kadar halk pahalılıktan şikâyet etmez (müdahalesiz oyunda en yüksek %1,9)
      satSlope: 40,        // üstü: memnuniyet −40 × (ortalama − %5); %10'da −2, %20'de −6
      satMax: 10,          // en büyük kayıp (%30 ve üstü)
      reformMax: 0.1       // reform zaferi için en yüksek 12 aylık ortalama
    },
    // --- Döviz ve dış ticaret (economy.js, influence.js) ---
    aidCut: 18, // V0.11.1: tek taraflı feshin hafıza bedeli (Diplomacy.cancel); süren yardımı küçülten imza bunun azalan paya düşen kadarını öder
    rules: { rivalRes: 0.25, rep: 1, state: 0.5, req: 3, home: 3, plant: 6, orgRes: 2000, habit: 3, need: 24, needK: 1.1 }, // V0.11.1: kalıcı dosya kurallarının ilk yıllık sınırı (milyar ₽) — KALİBRASYON
    usn: { // V0.11.2: Washington'un ortaklarının ABD'ye ihtiyacı (sim/usneeds.js), 0–100 — KALİBRASYON
      base: 18, threat: 0.6, thMax: 30, front: 22, war: 25, riv: 0.3, rivMax: 20, samePact: 10, market: 22, marketTo: 0.75, embargo: 25, size: 0.02, sizeMax: 12, auto: 14, sec: 12, near: 14, noteGdp: 80, su: 0.25, pact: 8, weary: 12,
      on: 34, off: 24, leave: 15, up: 1.5, down: 0.8, wait: 18, stay: 60, leaveP: 0.35, away: 180, pay: 1.2, payMax: 500, payK: 14, payLen: 96, payGap: 144, trustLoose: 8
    },
    hot: { at: 0.05, norm: 0.045, free: 84, half: 120, relAt: 0.1, relK: 0.8, relMin: 0.4 }, // V0.11.5: hızlı büyümenin yavaşlaması (World.cool): hızlı sayılan büyüme, inilen olağan hız, ilk hızlı aylar, fazlalığın yarılanma süresi (ay), gelir ABD'ye yaklaştıkça azalma — KALİBRASYON
    prt: { // V0.11.5: güçlenen ortak (sim/partner.js) — KALİBRASYON
      eco: 0.6, from: 0.5, ecoMin: 0.2, // büyüklük oranında ekonominin payı (kalanı güç puanı); isteğin başladığı oran; bakılacak en küçük ekonomi
      sizeK: 25, sizeMax: 40, growK: 10, growMax: 15, lead: 14, auto: 10, ind: 5, sov: 20, // iten kalemler
      trust: 0.35, trustMax: 30, trustLow: 12, need: 0.35, tie: 0.35, tieMax: 14, dep: 0.15, plant: 3, kept: 4, // tutan kalemler
      ambK: 1.5, ambMax: 1, leadMax: 1.4, // büyüklüğün doğurduğu önderlik isteği
      gripAt: 0.8, gripK: 0.6, gripMin: 0.35, deepAt: 50, deepK: 0.6, // bizi geçen ülkede ihtiyacın ve anlaşmaların tutma gücü; 50'nin üstündeki güven ayrıca tutar
      on: 10, up0: 3, upK: 0.3, upMax: 9, sig: 50, old: 45, regrow: 1.25, regrowBig: 1.08, tollA: 0.02, tollK: 0.035, tollMax: 0.12, tollRes: 0.5, tollRoom: 0.6, tollM: 60, balBig: 0.8, balGdp: 0.01, /* bizi geçen ülke: konuyu yeniden açan büyüme; karşılığın yıllık ek bedeli (ihracat geliri + rezervin yarısı içinden pay, ekonomisi bizi geçtikçe artar), rezervin kaldırabileceği pay, süre (ay); Dengele çarpanı ve GSYH tavanı */ gap: 9, warn: 12, again: 96, load: 5, // load: isteğin yıllık tempoda tuttuğu ek yer; istek eşiği; üç aylık birikim (100'de gelir); işaretin geldiği birikim; eski kayıtta başlangıç tavanı; kapanan konuyu yeniden açan büyüme; iki istek arası, haberden sonra ve aynı ülkede en az ay
      stay: 0.95, stayK: 0.009, grant: 10, pres: 2, sweet: 6, market: 6, marketUS: 4, // kalma ihtimali; tanımanın ve karşılığın güven etkisi
      small: 0.4, fol: 25, folMin: 2, pull: 2, pullTie: 4, bal: 8, balOwn: 4, balK: 0.0012, balMin: 0.3, balMax: 3, // çevresi: küçük komşu, bağlı sayılan güven, yıllık çekim; dengelemenin karşılığı ve gideri (milyar ₽)
      usK: 40, usMax: 16, usEq: 8 // ABD'nin güçlü ortağı: ihtiyacı düşüren kalem; eşit sayılan ortağın pakttan ayrılma eşiği bu kadar düşer
    },
    lgoal: { // V0.12: yeni liderin hedefi (sim/leadgoal.js) — KALİBRASYON
      gorus: 2, hizip: 0.8, agir: 1.1, donem: 0.6, ihtiyac: 1.5, pay: 1, tekrar: 1.5, // hedef seçiminde görüş, hizip, devralınan en ağır sorun, dönem, ihtiyaç ve kişiye bağlı küçük pay; önceki liderin hedefini yinelemenin eksisi
      enAz: 1.15, trend: 0.06, ek: 0.01, refah: 0.07, ihrYil: 1960, abd: -60, bilim: 0.75, tut: 3, // büyüyen ölçülerde en az artış, sayılan en yüksek büyüme ve üstüne istenen yıllık pay; cumhuriyet refahında artış; ihracat hedefinin başladığı yıl (1950'lerde ihracat kendiliğinden hızla büyür); silah anlaşması için en düşük ABD güveni; uzay projesi için gereken bilim payı; hedefin üst üste tutulacağı ay
      guc: 6, onay: 5, itibar: 2, bedel: 8 // ödül: liderlik gücü, hizip onayı, itibar; hedefi değiştirmenin bedeli (liderlik gücü)
    },
    recl: { // V0.12: geri alma savaşı (sim/reclaim.js) — KALİBRASYON
      p: 0.5, bekle: 48, ara: 24, uyari: 10, uyariEk: 5, ctrl0: 0.15, // koşulu tutan ülkenin üç ayda bir niyetlenme payı; son savaştan sonra ve boşa çıkan niyetten sonra bekleme (ay); uyarı ile savaş arası (ay)
      oran: 1.1, dus: 35, ww: 0.25, stab: 0.35, // ordu gücü oranı, düşmanlık, savaş yorgunluğu ve istikrar eşikleri
      vazA: 12, vazB: 6, dinle: 10, // vazgeçirmenin güven etkisi; bizi dinlemesi için gereken güven
      nuk: { GBR: 1952, FRA: 1960, IND: 1998, PAK: 1998 } // nükleer silahın edinildiği yıl (Çin'inki oyundan okunur)
    },
    // V0.12: süren tutum. bes: seviye 5'te kaç ayda bir yeniden sorulur; her: 1 olursa eskisi gibi her ay sorulur (yalnız ölçüm ve test)
    krizDosya: { bes: 3, her: 0 },
    // V0.12: savaşta ateşkes teklifi (Military.offer). fark: aynı teklifin yeniden gelmesi için bölge kontrolünde ya da moralde gereken değişme; pes: ABD'den sonra onunla girenlerin çekilme süresi (ay);
    // sart: "tarafsız kal, ABD ile bağını kes" şartının ihtimali; ay: tarafsızlık süresi; ustun: başka ülkelerin savaşında ateşkesi kabul etmeyen, açıkça kazanan taraf — KALİBRASYON
    baris: { fark: 0.12, pes: 3, ay: 120, sart: { taban: 0.05, bolge: 0.8, ordu: 0.6, moral: 0.8, esik: 0.6, az: 0.02, cok: 0.9 }, ustun: { bolge: 0.65, ordu: 0.55, moral: 0.5, once: 0.03 } },
    kriz: { usCap: 2, suCap: 4 }, // V0.12: kriz uzlaşmasından sonra ABD'nin ve bizim o savaşa verebileceğimiz en yüksek destek (Military.LEVELS) — KALİBRASYON
    riv: { // V0.11.5: bölgesel rekabetler (sim/rivalry.js) — KALİBRASYON
      nation: 80, from: 30, go: 100, old0: 60, weight: 2, rest: 24, again: 60, know: 20, shift: 0.1, // bölünmüş uluslar sayılmaz; birikimin başladığı düşmanlık; dosya eşiği; eski kayıtta başlangıç tavanı; dosyanın yıllık tempoda fazladan yeri (rutin dosyalar bekler, toplam artmaz); iki dosya ve aynı ikili arası en az ay; dengenin kayması
      old: 0.06, zone: 1, mil: 0.8, even: 0.8, camps: 1.5, pact: 4, // üç aylık kalemler
      gain: 8, loss: 6, lossClose: 4, heat: 6, arm: 0.06, aidK: 0.004, aidMin: 0.2, aidMax: 3, us: 6, usMin: -40, refuse: -30, // taraf tutmak
      med: 0.35, medTr: 0.003, medH: 0.004, medSide: 0.15, calm: 25, medGain: 5, medPres: 2, // arabuluculuk
      armFrom: 40, armAdd: 1, armMax: 3, armK: 2.5, loseAt: 0.45, // armK: kaybeden tarafa verilen silahın cephedeki etkisi; loseAt: bu payın altındaki taraf kaybediyor sayılır
      // iç savaşta rakibe karşı silah desteği: en çok silah ve ikmal, birlik göndermez
    },
    pole: { // V0.12.1: üçüncü güç merkezi (sim/pole.js, poleact.js, polepath.js) — KALİBRASYON
      pow: 0.6, sov: 0.6, fol: 25, folMin: 3, folEase: 2, /* V0.12.2: ekonomisi iki süper gücü de geçen ülkede gereken çevre, iki katta folEase ülke azalır (en az 1) */ folEco: 10, folMin0: 8, freeEU: 0.6, euHalf: 0.7, /* ekonomisi küçük süper gücün iki katı olan ülkede güven eşiği folEco puan düşer, folMin0'ın altına inmez; topluluğun Washington'dan kopmuş ekonomi payı */ // süper güçlerden küçüğüne oranla güç puanı; egemenlik (toplulukta uyum); ona güvenen ülke sayılacak güven ve en az sayısı
      keep: 0.8, warn: 12, fade: 60, // süren güç merkezinde eşiklerin gevşemesi; doğuştan önceki haber (ay); koşulsuz geçince sönen süre (ay)
      join: 100, hit: 24, risk: 60, answer: 45, cool: 0.4, coolGrip: 2, // yakınlığın kendi blokuna geçiş eşiği; tutan hamlenin payı; "kaybedilebilir" sayılan yakınlık; karşı teklifin geri aldığı; aylık kendiliğinden sönme ve bugünkü hamisine bağlı ülkede eklenen sönme
      aid: 0.002, carry: 12, upkeep: 1, crowd: 50, /* blok crowd ülkeye varınca üye başına gider iki kat */ keepM: 3, minP: 0.12, big: 1.6, bigAt: 80, bigCash: 4, /* V0.12.2: hamle sayısını bütçe belirler; bloğun kaç aylık gideri kenarda tutulur; denenmeye değer en düşük ihtimal; iki kat bedelli büyük paketin etkisi, hangi ekonomiden (milyar $) sonra ve bedelinin kaç katı para varken */ fadeAl: 3, off: 50, orgMin: 4, // yıllık bütçe (ekonomisinin payı, ABD yardım bütçesiyle aynı ölçek), birikebilecek ay, bloktaki ülkenin yıllık gideri (teklif bedelinin payı), parasız kalınca aylık gevşeme, ayrılma eşiği, kuruluş için ülke
      base: 0.42, need: 0.3, trust: 0.3, region: 0.12, hold: 0.35, plant: 0.05, dep: 0.15, mach: 0.25, usHold: 0.5, axP: 0.06, // hamlenin tutma ihtimali
      wait0: 3, wait1: 10, waitG0: 0.35, waitG1: 0.65, focus: 30, // V0.12.3: aynı ülkeye iki hamle arası (ay): bağı waitG0'ın altındakine wait0, waitG1'in üstündekine wait1; yakınlaşmış ülkeyi bitirme önceliği
      near: 0.04, spread: 4, wary: 2.5, waryAt: 0.04, // V0.12.2: blokundaki komşu başına ihtimal ve geçişte komşuya sıçrayan yakınlık; kattığı ülkelerin dünya payı waryAt'ı aşan bloktan çekinme
      gNeed0: 0.55, gNeed: 0.9, gTop: 1.2, gGrip: 1.3, gMin: 6, gMax: 75, kTrust: 0.45, kNeed: 0.35, kMach: 0.3, kPlant: 0.07, askGdp: 0.06, // hamlenin yakınlık kazancı: ülkenin ihtiyacı ve bugünkü hamisine bağı (güven, ihtiyaç, makine, tesis); dosya açtıran ortağın ekonomimize oranı
      pull: 3, leave: 8, wtAl: 0.4, axAt: 15, usNear: 8, // tutan teklifin ve geçişin güven bedeli; onun blokundaki ortağın dünya payımızdaki ağırlığı; eksen eşiği; Washington'a ihtiyacı azaltması
      slumpAt: 0.08, slumpLen: 36, slumpGap: 72, slumpG: 0.002, slumpP: 0.12, machPush: 0.08, // iç sorun: yıllık ihtimal, süre, en az ara (ay), aylık büyüme kaybı, hamleye etkisi; ucuz makinenin pay kazancı
      shareP: 0.12, shareGrow: 0.0022, shareCost: 0.6, shareTrust: 12, sharePres: 4, raceTrust: 10, racePres: 3, raceTens: 4, raceCap: 0.35, raceRes: 0.2,
      usTens1: 10, usCalm: 0.3, usTrust: 12, usPole: 10, usRed: 5, usHard: 0.12, usP: 0.35, usGain: 0.75, usBack: 8, usTens: 4,
      splitTens: 8, splitCalm: 0.2, splitSale: 0.25, splitGrow: 0.002, splitTrust: 14, splitMem: 14, splitBack: 12 // dört yolun kazancı ve bedeli
    },
    grand: { // V0.12.1: büyük ulusal işler (sim/grand.js) — KALİBRASYON
      comp: 3, space: 4.5, minP: 4, crowd: 0.25, fastCost: 1.45, fastTime: 0.7, fxPow: 0.7, maxDebt: 0.9, // koşullar; aynı anda süren her iş için bedel artışı; hızlı yürütme; dövizin ekonomiyle büyümesi; durma sınırı (iç borç / ekonomi)
      drag: 0.25, floor: 0.2, waste: 0.5, ceil: 0.1, dist: 0.25, // bilgisayar ağının plan yüküne, en düşük yüke, israfa, merkezî sistemin gelir tavanına ve (fazla paradan doğan) mal kuyruğuna etkisi
      pop: 0.6, kEn: 6, kHv: 6, kIn: 6, trade: 0.25, mach: 0.2, hold: 0.12 // Sibirya'ya gelen nüfus (milyon), eklenen sermaye; ortak pazarın ticarete, makine bağına ve ortağı tutmaya etkisi
    },
    era: { // V0.12.1: geç dönemin beş konusu (sim/era.js) — KALİBRASYON
      from: 4.2, media: 4.8, atom: 3.2, // konuların açıldığı dünya düzeyi: bilgisayar, kitle yayını, nükleer teknoloji (ABD'nin bilim düzeyi)
      gap: 18, topic: 60, same: 120, hold: 7, // iki konu, aynı konu ve aynı konu+ülke arası (ay); konu masadayken rutin dosyaların beklediği süre
      strain: 0.45, owe: 4, foe: 40, nukeGdp: 30, air: 0.42, old: 0.45, splitStab: 0.34 // ödeme sıkıntısı, borcun ekonomiye oranı (milyon $ / milyar $), düşmanlık, ekonomi, yayın etkisi, yaşlanma yükü, istikrar eşikleri
    },
    living: { trans: 0.6, car: 0.05, carMax: 0.15 }, // V0.12.1: yaşam standardı göstergeleri: ulaşım beklentisi, otomobilin payı (sim/living.js)
    mach: { // V0.12.1: ortağın fabrikalarındaki makine payı (sim/machine.js) — KALİBRASYON
      st: { satellite: 0.8, soviet: 0.8, dependent: 0.6, ally: 0.45, strategic: 0.25, econ: 0.1 }, deal: 0.3, plant: 0.1, // Sovyet payını kuran kalemler: statü, ticaret anlaşması, çalışan tesis
      q: 0.07, qMin: 0.6, qMax: 1.25, tool: 0.04, toolMax: 0.25, // satıcının niteliği: sanayi düzeyi farkı, takım tezgâhı fabrikası
      usBase: 0.12, usSide: 0.35, usLean: 0.3, poNear: 0.2, poIn: 0.6, own: 1, own0: 0.12, // Amerikan, üçüncü güç ve kendi üretimi
      rate: 0.12, step: 0.02, from: 0.3, need: 18, stay: 0.15, vote: 0.12, org: 15, show: 0.15, sell: 0.04, sellKeep: 0.4, sellLen: 72, sellTool: 0.1, sellMax: 0.12, /* V0.12.3: bizden aldığı makinenin ekonomisine oranı; ortak dönene kadar kalan pay; geri kalanın yeni pazarla kapanma süresi (ay) ve takım tezgâhı fabrikasının etkisi; üretimdeki en büyük kayıp */ // üç aylık değişim ve sınırı; bağ sayılmaya başlayan pay; ihtiyaca, kalmaya, oylara ve kuruluşlara etkisi
    },
    needs: { // V0.11.2: kim kime muhtaç (sim/needs.js), 0–100 — KALİBRASYON
      on: 35, off: 25, up: 5, down: 1.5, gap: 6, // muhtaç sayılma ve ihtiyacın bitme eşiği; aylık artış ve azalış; haberden sonra en az ay
      embargo: 25, pressMin: 15, press: 0.6, pressMax: 30, war: 30, rivMin: 30, riv: 0.4, rivMax: 24, noArms: 15, noBuy: 10, noLoan: 8, poor: 2.5, usGood: 0.6, pact: 40,
      armsUS: 10, armsW: 15, altChn: 25, buyUS: 0, buyW: 15, loanW: 20, // başka kapının açık sayıldığı güven
      good: 20, goodK: 150, goodMax: 45, border: 15, usNear: 12, pactNear: 8, size: 8, sizeMax: 28, // bizim ihtiyacımız
      tier: { econ: 0.5, strategic: 1, ally: 1.5 }, ourK: 1, bigMin: 0.4, cred: 6, credMax: 1500, credOur: 45, credEnough: 0.6, ownBloc: 25, hostile: -25, heldMin: 60, heldArms: 36, heldRate: 0.05, bind: 24, fxYears: 1, // isteğin büyüklüğü
      rich: 0.3, richGdp: 200, richBig: 0.2, deal: { fuel: 0.4, order: 0.6 }, dealMax: 400, // zengin ülke eşiği (ABD kişi başı gelirinin payı) ve mal sözleşmesinin yıllık döviz bedeli (milyon $ / milyar $ GSYH)
      cheap: 1.25, baseK: 0.4, wantTrust: 6, // bizim isteğimiz: ucuz mal, üs; güven bedeli
      stay: 0.25, stayTrust: 0.003, stayPlant: 0.12, stayKept: 0.08, stayBroken: 0.15, stayAsk: 0.12, toEcon: 20, toUS: 6, refuseUS: 3,
      renew: 120, renewMin: 3, status: 0.25, broken: 12, holdMax: 12, appGap: 24, appAgain: 60, appMax: 6, appTrust: 35, askWait: 3, askGap: 12, top: 3, lostShow: 60
    },
    order: { // V0.11.1: yakınlaşma emri (sim/orders.js) — KALİBRASYON
      visitMin: 2, gap: 6, // ziyaret bu kadar güven getirecekse yapılır; aynı ülkeyle anlaşmalar arası ay
      aidMax: 200, rival: 2, // yardım tavanı (mn $); yakın bir ülkenin bu kadar güven kaybı oyuncuya sorulur
      gapAsk: 0.03, // paket seçimi bütçe açığını ekonominin bu payının üstüne çıkarıyorsa onay istenir
      patience: 12, minGain: 2 // bu kadar ay belirgin ilerleme yoksa emir sebebiyle biter
    },
    prot: { need: 0.055, usShare: 0.6, up: 60, down: 30, trust: 28, status: 12, crisis: 0.25, stand: 0.6, line: 0.5, hold: 0.8, hard: 0.4, cave: 0.5, offer: 0.5, sat: 14, hot: [30, 60], calm: 50, treaty: 0.2, lean: 8, build: 12, strong: 0.12, strongTrust: 12, strongFear: 10, strongTens: 0.05, notes: [0.2, 0.5] }, // V0.11.1: çok düşük savunma (Influence.prot): savunma payı eşiği, ABD payına göre üst sınırı, güvensizliğin birikme ve toparlanma süresi (ay), aylık güven kaybı, statü ve kriz etkisi — KALİBRASYON
    loop: { // V0.11.1: ana döngü (sim/loop.js)
      trade: [0.006, 0.012, 0.02], // ticaret düzeyi başına yıllık değişim, ülke GSYH'sinin payı
      tradeRef: 25, tradePow: 0.65, tradeRes: 1.8, // hacim: 25 milyar $'lık ülkeye göre, GSYH'nin 0,65. kuvvetiyle artar; petrol, metal, tahıl satan ülke 1,8 kat
      oilOwn: 0.4,         // enerji üretiminin petrol ve gaz payı (geri kalanı kömür ve elektrik)
      rivalFloor: 60, rivalGap: 36, // Washington'un rakip teklifi: ülkenin bize kattığı en az değer (milyon $/yıl), iki teklif arası (ay)
      gain: 0.35,          // alınan malın, verilenin değeri düşüldükten sonra kalan net kazancı
      tradeFx: 0.1,        // blok dışı ticaretin net döviz getirisi
      tradeCap: 0.08,      // toplam hacim ekonominin bu payına yaklaştıkça ek anlaşmanın kazancı yarıya iner
      status: 0.5,         // müttefik ve ortakların statüden gelen dövizinin kalan payı (geri kalanı ticarete taşındı)
      statusMonths: 60,    // eski kayıtlarda bu sürede kademeli iner
      machK: 0.6,           // makine kazancının sermayeye dönüşen payı
      metalOwn: 0.12, metalMax: 0.03,
      depWarn: 0.15,       // tek ülkenin tedarik payı bunu aşarsa uyarılır
      fert: 0.02, fertMax: 0.05, port: 0.008, portMax: 0.04, toolTfp: 0.003, // V0.12.1: kimya tesisinin hasada, demiryolunun dış ticarete, takım tezgâhının sanayi verimine katkısı
      homeK: 3.2, homeMax: 0.32, /* yurt içi yatırımın ortalama yıllık getirisi bedelin bu payını aşamaz */ same: 0.82, crowd: 14, crowdKnee: 0.02,
      size: 0.03, sizeMin: 60, sizeMax: 1800, carry: 0.08, minCov: 0.25, /* eksik kartının dış önerisi: ülkenin taşıyabileceği en büyük tesis (GSYH payı), kapatması gereken en az pay */ usdShare: 0.35,
      badTerms: 0.6, terms: 0, buy: -15, seize: -40, buyout: 0.6,
      usWeight: 9, usFloor: 25, usInv: 40,
      oilSupply: 0.6, oilWorld: 9000, // dünya petrol ticareti, 1953 (milyon $)
      toRub: 0.85, toFx: 0.55, toFxCap: 0.012, till: 0.004, sweepM: 1,
      debtSteps: [0.4, 0.6, 0.8], debtGap: 48, debtDef: 0.03, // Maliye Bakanı'nın borç dosyası: eşikler, en kısa ara (ay), en az yıllık açık (GSYH payı)
      cutDefense: 0.02, cutAid: 0.65, cutMonths: 60,
      slackKnee: 0.08, slackMax: 0.7, slackEff: 0.06, slackTfp: 0.012, slackTax: 0.7, // para darlığı: halkın elindeki para malın bu kadar altına inince satışlar, vergi ve verimlilik düşer
      hoard: 0.08, hoardGap: 60, hoardKeep: 0.03, // hazine ekonominin bu payını aşınca ve para darsa Maliye Bakanı sorar
      varPrices: [0.06, 0.03, 0], varPlan: [0.05, 0.03, 0.01, 0], varStag: 0.5, varLeft: 0.35, vary: { ref: 0.0108, cons: 0.25, plant: 0.06, plantMax: 0.2, imp: 0.2, impRef: 0.25, dig: 0.3, min: -0.25, max: 0.6, up: 48, down: 96 }, /* V0.12.1: çabanın çeşit açığına etkisi: kalem ağırlıkları, sınırlar, yerleşme ve gerileme süresi (ay); açığın kapanmayan payı */ // çeşit ve kalite eksiği: sabit fiyat + merkezî plan rafları en çok ~%86–89 doldurur
      wageMonths: 36       // ücret artışı bu süreden sonra kendiliğinden normale döner
    },
    home: { sizeMin: 0.35, sizePop: 25, again: 0.6, wealth: 0.035, trust: 6, natUp: 2, natDown: 2, migNat: 45, vary: 0.012, varMax: 0.03, shock: 1.5, stop: 6, gap: 24, first: 15, minBal: -0.01, maxDebt: 0.4 }, // V0.11.3: iç yatırımın yeri ve önerileri (sim/homeinv.js) — KALİBRASYON
    // V0.11.3: toplu yakınlaşmaya Washington'ın karşılığı: ölçüm penceresi ve atağın süresi (ay), tepki doğuran dünya ekonomisi payı, en çok güç, aylık baskı ve bizdeki karşılığı, bir turda en çok hedef, ilk turun ve sonucun gecikmesi (ay), teklifin ve karşı teklifimizin ağırlığı, ABD'nin yıllık büyüme bedeli — KALİBRASYON
    surge: { window: 24, last: 36, from: 0.02, max: 4, push: 0.14, pull: 0.7, top: 12, first: 3, wait: 6, bid: 10, bidTrust: 0.5, ctr: 40, tens: 2, hawk: 0.02, cost: 0.0006 },
    // V0.11.3: reformun yerleşme süresi (ay) ve üst üste reformda yavaşlaması; yasa adımının sancı yükü, sönme hızı, verim ve memnuniyet bedeli, sosyal harcamanın yumuşatması; özgürlüklere alışma — KALİBRASYON
    reform: { settle: 36, slow: 0.15, w: { planning: 1, ownership: 1, prices: 1, foreigntrade: 0.5, agri: 0.5 }, fade: 0.98, eff: 0.008, effMax: 0.08, pain: 2.5, pow: 1.4, painMax: 32, social: 0.5, habit: 48, taken: 0.7 },
    // V0.11.3: savunma ek vergisi: başladığı pay, karşıladığı bölüm, aylık adım, devreye girdiği bütçe dengesi, yaşam standardına etkisi — KALİBRASYON
    defTax: { from: 0.09, cover: 1, step: 0.002, need: -0.01, ls: 2.2 },
    // V0.11.3: refah karşılaştırması: kalem ağırlıkları, konut ve hizmette tam puan düzeyi, ABD'nin kapsayıcılığı, gereken memnuniyet — KALİBRASYON
    welfare: { w: { live: 30, shelf: 15, serv: 30, calm: 10, mood: 10, free: 5 }, full: 1.5, usServ: 0.6, sat: 60 },
    lawBack: { lose: 1.3, calm: 0.5, power: 2 }, // V0.11.3: uygulanan düzenlemeyi geri çekmenin bedeli
    moral: { mid: 50, calm: 5, up: 25, down: 25, months: 36, prodUp: 0.08, prodDown: 0.03, tfp: 0.003, sci: 0.12, ctl: 8 }, // V0.11.3: çalışma isteği (Society.moral*): nötr memnuniyet, uçlara uzaklık, birikme süresi (ay), üretim payı, yıllık verim, bilim, kontrol puanı — KALİBRASYON
    usoil: { share: 0.6, months: 84 }, // V0.11.2: ABD'nin pahalı petrole uyumu: en çok bu payı, ortalama bu sürede (Moskova'nın petrol baskısındaki 0,6 tavanıyla aynı) — KALİBRASYON
    market: { // V0.11.6: dünya pazarı (sim/market.js) — KALİBRASYON
      norm: 0.04, trend: 96, boomMax: 0.35, dem: { oil: 1, metal: 1, iron: 1.1, uran: 0.6, grain: 0.5 }, // dünya ekonomisinin olağan büyümesi; eğilimin yumuşatma süresi (ay); talebin fiyata etkisi
      share: { oil: { SAU: 0.17, IRN: 0.11, IRQ: 0.07, KWT: 0.07, VEN: 0.1, LBY: 0.06, DZA: 0.03, NGA: 0.05, IDN: 0.03, MEX: 0.05, AGO: 0.02, ROU: 0.01 }, metal: { CHL: 0.15, ZMB: 0.08, COD: 0.08, ZAF: 0.1, GIN: 0.05, TUR: 0.02, CUB: 0.03, PNG: 0.02 }, grain: { CAN: 0.18, AUS: 0.12, ARG: 0.1, FRA: 0.1 }, uran: { CAN: 0.25, NER: 0.08, NAM: 0.08 }, iron: { AUS: 0.2, BRA: 0.15, CAN: 0.1, BRD: 0.12, POL: 0.1, IND: 0.04, CHN: 0.03 } }, // üreticinin dünya ticaretindeki payı
      warCut: 0.4, war: 1.6, // savaşan üreticinin pazardan çekilen payı; fiyata etkisi
      resp: { oil: 0.75, metal: 0.8, iron: 0.9, uran: 0.8, grain: 0.8 }, lag: 72, dry: 0.4, old: 0.5, // fiyata verilen uzun vadeli karşılık (yeni saha + tasarruf), gecikmesi (ay), düşük fiyatta alt sınır, eski kayıtta birikmiş payı
      size: { metal: 4500, iron: 5000, uran: 300, grain: 3000 }, grow: 0.04, buy: 0.5, buyMax: 0.35, ours: 0.6, oursMax: 0.4, tech: 0.05, arms: 0.25, speed: 0.04, lo: 0.5, hi: 3,
      glut: 0.38, crashP: 0.014, crashFrom: 1.4, crashGap: 144, crashWar: 0.05, // fazla arz eşiği, aylık çöküş ihtimali, en düşük fiyat, iki çöküş arası (ay)
      plant: 0.7, // dış tesisin döviz getirisinin fiyata bağlı payı
      hab: 54, habSlack: 0.04, habKeep: 0.6, habMonths: 24, habK: 0.9, habFree: 0.01, habMax: 0.09, noteAt: 0.012 // gelire alışma süresi (ay), sayılmayan küçük düşüş, rezervin güvenlik payı ve harcanma süresi, üretime etkisi ve tavanı
    },
    age: { from: 75, ill: 0.35, sick: 2, strain: 0.3, strainMax: 4, slow: 0.2, floor: 0.1, slowIn: 12 }, // slow: yaşlı ve hasta liderde devlet aygıtının en çok yavaşlaması (floor: bu sağlıkta tamamı; slowIn: yerleşme ayı). V0.12: ağır hastalığın ölüm ihtimaline etkisi: başladığı yaş ve sağlık, en çok kat; hasta liderin göreve devam ettikçe yıpranması — KALİBRASYON
    cmd: { fast: [0.25, 0.08, 0, 0], cheap: [0.12, 0.04, 0, 0], shock: [0.5, 0.8, 1.1, 1.2], profit: [0.8, 0.6, 0.45, 0.3], waste: 0.05, size: 2.2 }, // V0.12: merkezî planlamanın artıları (planlama yasasının dört düzeyi): devlet projelerinin hızı ve yurt içi yatırımın ucuzluğu, döviz ve enerji şokunun geçen payı; işletme kârından devlete kalan pay; yatırım israfı ve tam oturduğu ekonomi büyüklüğü (1953 katı) — KALİBRASYON
    debt: { knee: 0.4, k: 0.3, max: 0.3, months: 24, cost: 0.25, costMax: 0.25 }, // V0.11.6: ağır iç borç: eşik (ekonomi payı), yatırımdan çektiği pay, tavanı, yerleşme süresi (ay); yeni projenin pahalanması — KALİBRASYON
    plant: { // V0.11.6: tesis eskimesi (sim/plant.js) — KALİBRASYON
      from: 15, rate: 0.05, min: 0.25, longLife: 2, spread: 8, last: 20, // tam verimli yıl, sonra yıllık kayıp, taban; baraj ve liman ömrü; eski kayıtta eskimenin yayıldığı yıl; yenilemenin yazılan ömrü
      auto: 17, share: 0.013, keep: 0.6, debt: 0.6, // bakanlığın yenileme yaşı; yıllık yük tavanı (ekonomi payı); rezerv ve borç sınırı
      cost: 0.75, months: 8, up: 1.1, half: 0.5, domCost: 1.1, domMonths: 16, domUp: 0.85, domLife: 0.75, // bedel (konulan paranın payı), süre, yenilenince verim, çalışma sırasında verim; yerli makine
      bigShare: 0.05, bigMin: 60, gap: 18, sell: 0.6, sellBond: 5, // büyük tesis: getirideki pay ve en az getiri (milyon $); iki dosya arası (ay); satış bedeli, bağ
      acc: 0.0015, accMax: 0.01, accWear: 0.6, accGap: 36, accCut: 0.7
    },
    supply: { // V0.11.2: büyüyen sanayi mal ister (sim/supply.js), milyar ₽/yıl — KALİBRASYON
      heavy: 0.04, defense: 0.03, elec: 0.0055, thrift: 0.014, // metal: ağır sanayi, savunma, elektronik (tüketim sanayisi × bilgisayar düzeyi) payı; yıllık tasarruf
      metalOwn: 2.1, kaz: 0.25, deplete: 0.02, metalTrade: 0.5, machPay: 0.8, // yerli metal, 1953 (ağır sanayi sermayesiyle büyür); Kazakistan payı; yatakların yıllık fakirleşmesi; ticaretle gelen malın metal payı; karşılığında ağır sanayiden eksilen makine
      plant: 0.06, plantGrow: 0.08, plantMax: 4, arms: 0.04, uranOwn: 0.05, uranSeen: 0.02, uranTrade: 0.04, uranBloc: { DDR: 0.04, CSK: 0.015 }, uranEnergy: 0.5,
      ironHeavy: 0.05, ironInfra: 0.03, ironThrift: 0.014, ironBuild: 0.1, ironOwn: 1.2, ironLag: 36, ironUkr: 0.5, ironKursk: 0.1, ironKaz: 0.12, ironTrade: 0.25, ironBloc: 0.12, ironTight: 0.97, // V0.11.6 kömür ve demir: ağır sanayi, altyapı ve inşaat payı, yıllık tasarruf; yerli üretimin ihtiyaca oranı ve gecikmesi (ay), Ukrayna payı, Kursk'un ondan aldığı, Kazakistan payı; ticaretle gelen pay, Polonya kömürü; seçeneğin göründüğü sınır
      buy: 0.11, price: 1.2, // bakanlığın olağan alımı: ihtiyacın payı; dünya fiyatı çarpanı
      months: 12, slack: 0.01, slowK: 2, slowMax: 0.3, elecSlow: 0.5, build: 0.14, paceK: 2.2, paceMax: 0.6, shelfK: 0.25, shelfMax: 0.06, // eksiğin yumuşatma süresi; yatırım verimine etkisi ve tavanı; otomasyona yansıyan payı; süren inşaatın metal payı, inşaat gecikmesi ve tavanı, raflara etkisi ve tavanı
      tradeTrust: -20, // karttaki ticaret önerisi için en az güven (altında şartlar zaten kötüleşir); anlaşmayı ülke kendisi kabul etmelidir
      homeAim: 0.75, homeMax: 3, homeLate: 0.5, // yerli tesis eksiğin bu payını hedefler (yarısı ile tamamı arası); olağan büyüklüğün en çok katı; en büyük tesiste sürenin uzaması
      big: { metal: 0.04, iron: 0.05, grain: 0.06, uran: 0.08 }, lost: 0.03 // kartın açıldığı eksik; tedarikçi kaybı sayılan pay
    },
    fx: {
      energyMkt0: 820,     // V0.10.2: dünya enerji pazarının Sovyet satışını emme ölçeği, 1953 (taban fiyatla milyon $/ay). Sınır satılan MİKTARDADIR:
                           // satış ölçeğe yaklaştıkça ek satış alıcı bulmaz; fiyat ise geliri bire bir değiştirir. V0.10.1'de sınır gelirdeydi (1800) ve
                           // çok satan bir ülke için fiyat düşüşünü neredeyse tümüyle yutuyordu. Fiyat ~2,2 iken iki ölçü aynı geliri verir.
      contract: 0.25,      // V0.10.2: Avrupa boru hattı satışın bu payını uzun vadeli sözleşmeye bağlar (fiyatı yavaş değişir)
      contractMonths: 36,  // sözleşme fiyatının petrol fiyatını izleme süresi (ay)
      machShare: 0.03,     // V0.10.2: makine ve işlenmiş mal ihracatı: ağır sanayi üretiminin payı (kalite çarpanı 1 iken)
      machQ0: 0.8,         // Sovyet sanayi teknolojisi ABD'nin %80'inin altındaysa mal satılamaz
      machQw: 0.2,         // bu kadar üstünde çarpan 1 olur
      machQmax: 1.5,       // kalite çarpanının tavanı
      machLaw: 0.5,        // dış ticaret yasasının her basamağı makine ihracatını bu kadar artırır
      shelfShift: 1,       // V0.10.2: raf boşaldıkça otomatik ithalatın tüketim malı payı %60'tan bu eğimle artar (kıtlık × eğim)
      shelfMax: 0.9,       // tüketim malı payının tavanı
      shelfMonths: 8,      // raf durumunun ortalama süresi (ay): ithalat her ay yön değiştirmez
      shelfStock: 6,       // V0.11.4: ithal tüketim malı deposu: her ay depodakinin 1/6'sı raflara çıkar (alım tek ay kesilince raf birkaç puandan fazla düşmez)
      shelfKnee: 0.04, shelfTake: 0.7, // bakanlık yönetimi: kıtlık bu eşiği aşınca öteki kanallardan en çok bu pay tüketim malına kayar
      shelfCash: 1.5, cashKnee: 0.15, // V0.10.3.1: ithal tüketim malının perakende satışı fazla parayı çeker (iç fiyatın katı); fazla para bu orandan azsa çekmez
      shelfRush: 1, rushKnee: 0.4,     // V0.10.3.1: ortalama kıtlık bu eşiği aşınca otomatik ithalatın hızı en çok (1 + shelfRush) katına çıkar
      trade: 0.0005,       // dış satışın bütçeye katkısı (milyar ₽ / milyon $)
      // V0.10.2: büyük ve kalıcı döviz projeleri (fx.js FX.BIG). KALİBRASYON
      bigRef: 350,         // proje bedeli ekonominin boyuyla ölçeklenir: bedel = taban × GSYH / bu değer
      bigMin: 0.6, bigMax: 1.8,
      bigAdvance: 0.25,    // imzada ödenen pay; kalanı aylık taksit
      bigExp: 0.18,        // biten fabrikanın yıllık döviz getirisi (bedelin payı)
      bigGoods: 0.12,      // biten fabrikanın raflara yıllık katkısı (bedelin ruble karşılığının payı)
      zoneExp: 0.14, zoneGoods: 0.08, zoneMax: 3,
      bigOver: 0.015,      // aylık maliyet aşımı olasılığı (proje başına en çok bir kez, kalan taksit %20 artar, 4 ay gecikme)
      bigWait: 24,         // proje bu kadar ay durursa iptal olur, ödenen para yanar
      askGap: 48,          // "döviz birikti" dosyası en erken bu kadar ay sonra yinelenir
      energyMktGrow: 0.025, // yıllık pazar büyümesi
      absorbOn: 0.04,      // ithalat politikası açıkken rezerv hedefi üstündeki fazlanın aylık harcanma oranı
      absorbOnMax: 2.5,    // rezerv hedefin çok üstündeyse oran en fazla bu kat hızlanır
      absorbOff: 0.02,     // politika kapalıyken: hedefin 2 katı üstündeki fazlanın aylık harcanma oranı
      freezeMonths: 36,    // petrol çöküşünde "ithalatı kıs" seçeneğinin süresi
      freezeLift: 2,       // V0.10.2: rezerv güvenlik hedefinin bu katını aşınca ithalat kısıntısı erken kalkar (para dururken raf boş kalmaz)
      freezeMult: 0.4      // kısıntı süresince makine ve tüketim malı ithalatı çarpanı
    },
    // --- V0.10.2: dosya temposu (events.js). KALİBRASYON ---
    pace: { quiet: 14 }, // bir yılda bu kadar dosya geldiyse ülkelerin aciliyeti olmayan talepleri ertesi yılı bekler
    // --- V0.10.2: başkanlık seçimi (world.js U.election). KALİBRASYON ---
    uspres: { voteK: 0.2, voteMin: 0.505, voteMax: 0.6, again: 0.04 }, // oy payı = 0,5 + (iktidar partisinin kazanma şansı − 0,5) × voteK; yeniden seçilenin onay artışı
    // --- V0.10.2: Washington'ın ortaklarımıza teklifleri (influence.js, usstrat.js). KALİBRASYON ---
    rival: {
      costAt: 100, costPow: 0.4, // V0.11.5: karşı teklif bedeli bu ekonomiye (milyar $) kadar doğrusal, üstünde yavaş artar
      ctrK: 0.7,           // aynı ülkeye tekrarlanan karşı teklifin etkisi: 1 / (1 + ctrK × son teklifler)
      ctrMonths: 48,       // önceki tekliflerin etkisi bu sürede unutulur (üstel)
      askGap: 12,          // toplu dosya en çok bu kadar ayda bir gelir
      riskMargin: 15,      // güven, ortaklığın koptuğu eşiğe bu kadar yaklaşmışsa ülke gerçekten kaybedilebilir
      safeMargin: 60,      // eşikten bu kadar uzaktaki ortak için dosya açılmaz
      capShare: 0.35,      // bakanlığa önerilen yıllık yetki: rutin ortaklara karşı tekliflerin toplam bedelinin payı (rezerve bağlı değil)
      avoid: 0.5,          // karşılık gören ABD, son tekliflerin ağırlığı bunun altına inene dek aynı yardımı yinelemez
      metLen: 36, metTrust: 0.12, metEcon: 0.05, metOpp: 0.08, quit: 96 // yöntem değişikliğinin süresi (ay) ve aylık etkileri; yöntemleri tükenen ABD bu süre vazgeçer
    },
    // --- V0.8.6: Tarihin hükmü (legacy.js). "Tarihe yakın gidişat = 50" ölçeğinin referansları. KALİBRASYON ---
    legacy: {
      ecReal: [[1953, 0.36], [1960, 0.36], [1970, 0.38], [1980, 0.37], [1989, 0.35]],            // gerçek SSCB/ABD ekonomi oranı (advisor.js A.REAL ile aynı kaynak)
      ecPassive: [[1989, 0.35], [1993, 0.32], [1998, 0.30], [2003, 0.27], [2050, 0.25]],           // 1989 sonrası: müdahalesiz oyunun gidişatı (Sovyet düzeni sürerse)
      sat: [[1953, 46], [1963, 45.2], [1973, 42.8], [1983, 40.9], [1993, 35.7], [2003, 31.3], [2050, 30]], // müdahalesiz oyun, 10 yıllık ortalama memnuniyet (3 tohum, V0.8.6 ölçümü)
      power: [[1953, 0.5], [1963, 0.52], [1973, 0.5], [1983, 0.48], [1988, 0.41], [1993, 0.37], [2003, 0.3], [2050, 0.28]], // müdahalesiz oyun, toplam güç oranı
      control: [[1953, 79], [1963, 77.4], [1973, 76.4], [1983, 74.4], [1993, 66.2], [2003, 60.5], [2050, 58]],
      allies: 10,                                                                                 // müdahalesiz oyunda uydu+müttefik+bağımlı+stratejik ortak (1958–2003 arası ~10)
      costReal: [[1953, 0], [1956.8, 0], [1957, 3], [1968.5, 3], [1968.7, 6], [1979.9, 6], [1989, 9], [2050, 9]], // gerçek tarihin bedeli: 1956 ve 1968 müdahaleleri, Afganistan (~15 bin kayıp)
      costW: { repression: 1, interventions: 3, casualties: 0.2, famine: 0.5, purges: 2 },          // bedel puanı: kayıplar bin kişi
      weights: { eco: 20, people: 20, power: 15, reach: 15, state: 15, cost: 15 }
    },
    // --- V0.8.8: modüllerden taşınan katsayılar (değerler aynı) ---
    // Yabancı liderler (leaders.js): aylık ölüm olasılığı = death0 × e^((yaş − 60) / deathK); darbe olasılıkları rejime göre
    leaders: { death0: 0.00045, deathK: 8.5, coupMonarchy: 0.0006, coupAuth: 0.0012, coupAuthStab: 0.01, coupAuthOld: 0.0008, coupComm: 0.0004, coupCommOld: 0.0006, coupOther: 0.0008, histPush: 0.04 },
    // Geç dönem (lategame.js): aylık tetiklenme olasılıkları ve bilgi devrimi açığı
    late: { usComputing: 0.035, infoGapFree: 0.5, infoGapK: 0.05, pGero: 0.02, pStag: 0.03, pAlcohol: 0.006, pCredit: 0.02, pInternet: 0.03, pWto: 0.015, pTerror: 0.012 },
    // --- V0.8.8: Prezidyum'da kişisel hırslar (ambition.js). KALİBRASYON ---
    amb: {
      retireAge: 70, askRetireAge: 73, throneAmb: 0.68, rivalAmb: 0.45,
      // liderlik desteğinin hedefi: taban + (50 − liderlik gücü)·k + (50 − parti desteği)·k + başarısız planın itibar kaybı·k + (hizip ağırlığı − %14)·k + (yönetim becerisi − 5)·k
      tBase: 22, tPower: 0.9, tParty: 0.7, tPlan: 2, tFac: 0.6, tAdm: 3, rate: 0.03,
      throneLoyal: 0.12,          // liderliğe oynayanın sadakat kaybı = destek × k
      empOk: 8, empBad: -12, retireMood: 5,
      challengeAt: 55, challengePower: 52, challengeCd: 30, concede: 35, winAt: 15,
      denounceEvery: 30, decadeBoost: 8, planBoost: 2
    },
    // --- V0.8.7: Beş yıllık planlar (plan.js). KALİBRASYON ---
    plan: {
      // hedefin Gosplan tahmininden farkı (yıllık büyüme, puan); yaşam standardında yarısı uygulanır
      ambDelta: [-0.008, 0, 0.01, 0.02],
      // Gosplan'ın tahmin düzeltmesi (yıllık, puan): 36 aylık tahmin bilimsel ilerlemeyi ve petrol eğrisini içermez.
      // V0.8.7 ölçümü (3 tohum × 9 plan, müdahalesiz): gerçekleşen − tahmin farkı ortalaması; sapma 0,15–0,8 puan.
      fcBias: { gdp: 0.007, ls: 0.012, consumer: 0.008, agri: 0.004, energy: 0.007, housing: 0.008 },
      // seferberlik: hedef iddialıysa ilk yıllarda verimlilik artışı (yıllık) ve kaç yıl sürdüğü
      mob: [0, 0, 0.0025, 0.005], mobYears: [0, 0, 3, 2],
      // geride kalan iddialı planda "fırtına" (kalitesiz acele üretim) kaybı (yıllık) ve rapor şişirme baskısı (aylık)
      storm: [0, 0, 0.002, 0.005], padPush: 0.0003,
      behindAt: 0.85,           // gerçekleşme bunun altındaysa plan "geride"
      // itibar: (gerçekleşme − 0,9) × credK × hedef çarpanı; başarısızlıkta iddialı planın bedeli daha ağır
      credK: 30, credCapF: 1.1, credMax: 8, credMin: -10, credUp: [0.5, 1, 1.3, 1.5], credDown: [0.7, 1, 1.3, 1.6], credDecay: 0.98,
      reviseCred: -3,           // planı revize etmenin itibar bedeli
      // halkın memnuniyeti: tutulan/tutulmayan tüketim vaatleri (puan, ayda %3 söner)
      satKept: 2, satKeptCons: 1, satBrokenK: 8, satBrokenMax: 4, satDecay: 0.97,
      // ağırlıklar (genel gerçekleşme)
      w: { gdp: 0.3, ls: 0.2, consumer: 0.15, agri: 0.15, energy: 0.1, housing: 0.1 },
      // fırtına seçeneği: 12 ay ek verimlilik, ardından 12 ay daha büyük kayıp (yıllık)
      stormUp: 0.005, stormDown: 0.0075, stormSat: -1.5
    },
    // KALİBRASYON: gizlilik ve arabuluculuk siyasi sonuçları; tarihsel kesinlik değildir.
    protocol: { leakTrust: 4, leakCred: 0.03, ciaLeakAt: 0.75, leakMonths: 12, mediationTrust: 3, mediationHost: 0.05, planFocus: 3, planTrust: 25, planMonths: 36, profileWeight: 2, maintenanceValue: 4, waiveMonths: 12, sanctionTrust: 6, protestTrust: 2 },
    // KALİBRASYON: hazine projelerinin süreleri mevcut üretim programları ölçeğindedir.
    // Hizmet eğimi mevcut sosyal bütçe kalemiyle aynı; genel memnuniyet/kıtlık dengesi değişmez.
    treasury: {investMonths:{agri:36,energy:48,heavy:48,consumer:24,defense:48,infra:60,housing:60,social:36},supportMonths:12,projectLoad:2,serviceSatSlope:150,oldTransitionFloor:0.005},
    // --- Diplomasi (diplomacy.js) ---
    dip: {
      refSD: 0.06,             // referandum sonucunun belirsizliği (standart sapma)
      lenderCapGdp: 10,        // tek bir alacaklının toplam kredisi: GSYH (milyar $) × 10 milyon $
      techCooldown: 60,        // aynı alacaklıdan aynı alanda teknoloji transferi aralığı (ay)
      foreignArmsMonthly: 0.15, // KALİBRASYON: üçüncü tarafın aylık azami teçhizat aktarımı
      foreignArmsRetain: 0.98, // KALİBRASYON: yabancı teçhizatın aylık elde kalma payı
      yardFear: 12, yardGap: 36, refuseGap: 120, armsGap: 48,             // silah sınırlama aşamaları arası en kısa süre (ay)
      visitGain: 5,            // V0.10: üst düzey ziyaretin güven etkisi
      visitFade: 0.3,          // V0.10: aynı 6 ay içindeki her yeni ziyaretin etki çarpanı
      visitMin: 0.2,           // V0.10: bunun altındaki etki sıfır sayılır
      // V0.10: sol partilere izin. Moskova'ya bağlılık iç riski hafifletir: statü payı + güven payı (20 üstü her 8 puan 1, en çok 5); madde hiçbir zaman kazanca dönmez
      left: { status: { econ: 2, strategic: 5, ally: 9, dependent: 15, satellite: 22 }, from: 20, div: 8, max: 5, floor: -3 },
      // V0.10: tarafsızlık. Batı paktından ayrılmak için gereken güven; güvenin ve ABD bağının etkisi; imzadan sonra ABD'nin tepkisi;
      // tarafsızlıktan ittifaka geçiş (en az süre ve güven); tarafsızlık yıllarında birikip ortaklığı kolaylaştıran bağ; yenileme penceresi (ay)
      neut: { trust: 20, easeDiv: 4, easeMax: 14, usDiv: 8, usFrom: 20, tens: 6, hawk: 0.04, usMem: -8, coh: -0.04, allyAge: 24, allyTrust: 45, bondYr: 2, bondMax: 8, bondKeep: 60, renew: 12 }
    },
    // --- V0.10: rutin dosyaların devri (routine.js) — KALİBRASYON ---
    // KALİBRASYON: anlaşma uzatma (renew.js): rapor aralığı (ay); raporu açtıran en yakın bitiş; rapora birlikte alınan bitişler; uzatma süresi alt/üst; ülkenin kendisinin teklif ettiği güven
    renew: { every: 3, warn: 6, group: 12, min: 24, max: 120, trust: 10 },
    sys: { settle: 36 }, // KALİBRASYON: eski kayıtta verim farkının sıfıra indiği süre (ay)
    vic: { econPeak: 0.9 }, // KALİBRASYON: ekonomik zafer için ABD'nin ulaştığı en yüksek kişi başı gelirin en az bu kadarı
    stall: { years: 3, flat: 0.01, gap: 60, lossMonths: 36, lawMonths: 60, minLoss: 0.005, relief: 0.1, minGain: 0.005, top: 3, early: 24, retry: 12, retryShock: 3 }, // KALİBRASYON: (early: nedene dokunmayan yasanın denemesi bu ayda kesilir; retry: önerilecek şey yoksa, retryShock: neden reform sarsıntısıysa yeniden bakma arası) durgunluk dosyası: büyümeden geçen yıl, büyüme sayılmayan toplam artış, iki dosya arası ay, neden ve yasa denemesinin süresi, sayılan en küçük kayıp, yasanın azaltması gereken pay, önerilen en az kazanç, neden sayısı
    stag: { rate: 0.004, grace: 10, max: 0.06, heal: 0.0015 }, // KALİBRASYON: bürokratik durgunluk: yıllık birikme, reformdan sonra başlamadan geçen yıl, üst sınır, reformdan sonra aylık azalma
    sci: { usFirst: 0.08 }, // KALİBRASYON: Sovyet "ilk"i başına ABD uzay araştırmasının yıllık hızlanması (seviye)
    rout: { same: 2, cap: 0.08 }, // kaç aynı cevaptan sonra devredilebilir; bakanlığın tek dosyada kullanabileceği döviz payı
    jupiter: { from: 1959, to: 1970 }, // Türkiye'deki orta menzilli ABD füzeleri: konuşlandırma ve (kriz çıkmazsa) eskiyip çekilme yılı
    // --- V0.10.1: ABD'nin kendi toparlanma programları (uspolitics.js) — KALİBRASYON ---
    // wait: krizin kaçıncı ayında program aranır; bill: Kongre süresi; run: uygulama; check: ara değerlendirme; pain/drag/appr/unrest: bedel; gap: yeniden deneme arası;
    // fail/failPress: her değerlendirmede çökme ihtimali ve Sovyet baskısının eklediği; failUnrest/failMax/failBill: çöken programın huzursuzluğa katkısı, üst sayısı, Kongre'de reddedilenin ağırlığı; press: tam baskı sayılan büyüme kaybı;
    // fisc: gelir artışı (GSYH payı); mon/monRamp: enflasyonun açığa duyarlılığındaki azalma ve yerleşme süresi; cut/hold: savunma payı indirimi ve kalıcılığı; erode: kazanımın aşınma süresi;
    // nato/heg: revizyonun ittifaka ve dolara bedeli; mandate/transit/adminDrop: yeni yönetimin yetki süresi, geçişi, eski programı bırakma ihtimali; defMin: revizyonun gerektirdiği savunma payı; easeInfl: faiz indirimine izin veren enflasyon
    usrec: { wait: 12, bill: 6, run: 30, check: 10, pain: 18, drag: 0.02, appr: 0.03, unrest: 0.05, gap: 18, fail: 0.08, failPress: 0.25, failUnrest: 0.1, failMax: 4, failBill: 0.5, press: 0.015, fisc: 0.025, mon: 0.55, monRamp: 15, cut: 0.03, hold: 60, erode: 240, nato: 0.04, heg: 0.02, mandate: 18, transit: 6, adminDrop: 0.35, defMin: 0.095, easeInfl: 0.05 },
    // --- V0.10: ABD'nin karşı stratejisi (usstrat.js) — KALİBRASYON ---
    uss: { altMax: 0.18, cocom: 1.08, space: 3.5, med: 2, gap: 24,
      // Ekonomik blok ve Çin çizgileri: 10 yıllık artış ve düzey ölçekleri (dünya ekonomisi payı); basamak süreleri (ay); basamak başına ihracat kaybı; dosya aralığı; yaptırım süresi ve kaybı
      ecGrow: 0.02, ecLevel: 0.05, chnGdp: 0.24, chnTrust: 45, lvl2: 36, lvl3: 84, tradeHit: 0.05, evGap: 30, sancLen: 36, sancHit: 0.12, cutRank: 0.5 }, // alternatif enerjinin en yüksek pazar kaybı; CoCom araştırma maliyeti; iş birliği eşikleri; teklifler arası en az süre (ay)
    // --- V0.10: toplumun gelişme aşamaları (society.js) — KALİBRASYON ---
    soc: { ls: 2, edu: 0.3, eduMax: 0.9, gain: 1.3, // yaşam standardının ve birikmiş eğitimin düzeye katkısı; aşama başına memnuniyet kazancı
      // V0.10.2: beklenti farkı bu puanın üstünde yavaşlar (hızlı büyüme memnuniyeti 76–80'de kilitliyordu)
      lsKnee: 6, lsSoft: 0.4,
      // V0.10.2: konut, mal ve hizmet kalitesi. Beklenen düzey = 1 + eğim × aşama (1953 = 1); kalem en çok ± qualMax × aşama / 3
      hous: 0.45, goods: 0.4, serv: 0.35, qualK: 2.5, qualMax: 8, qualMin: 0.3 }, // qualMin: karşılanmayan beklentinin aşama başına en büyük eksisi
    // --- V0.10: çok aşamalı blok içi krizler (bloc.js) — KALİBRASYON ---
    bloc: { thrGo: 100, sameGap: 72, pairGap: 144, fade: 240, again: 55, againKind: 40, againPair: 220, againOpen: 90, // V0.10.3: krizin açılma eşiği; aynı ülke ya da konu, aynı ikili için en az ara (ay); geçmiş krizlerin sönümü ve eşiğe katkısı
      ln: { destalin: 54, partial: 18, scriptGap: 36,
        homeBase: 34, homeFear: 0.5, homeMood: 54, homeAt: 52, homeK: 1.6, slowG: 0.045, slowK: 500, sameBase: 26, badTrust: 10, tense: 25, tenseK: 0.8 }, // V0.10.3.1 home: geçim sıkıntısından doğan hareket (halk havası ve yavaş büyüme); same: çizgisi aynı iki müttefikin anlaşmazlığı (tense: bu güvenin altı gerginlik sayılır).
      thr: 38, up: 0.3, rest: 42, give: 14, fear: 28, resent: 9, noAdd: 8, condCut: 8, yield: 22, breach: 5, trustDrop: 25 }, // breach: uzlaşmayı bozan Moskova adımının en az ağırlığı; trustDrop: uzlaşmayı yeniden açan güven kaybı
    // baskının birikme eşiği ve hızı; iki kriz arası sakin süre (ay); yayılma: örnek, korku, kırgınlık; ret/koşul etkisi; geri adım eşiği
    // --- V0.10: Prezidyum hafızası ve ittifakları (alliance.js) — KALİBRASYON ---
    alli: { half: 48, memMax: 14, join: 4, stick: 1.5, leadAmb: 0.45, turnAt: 72, ally: 5, voteMax: 8, succ: 7, heir: 14, heirBoost: 6, raceGap: 96, raceOld: 48, raceTenure: 96, raceAge: 68, raceClose: 14,
      // İttifakın siyasi gücü: yasa oylamasında kişi başına ağırlık ve tavan; kırgınlığın ölçüsü; atamaya itiraz eşikleri; siyasi fatura koşulları; ortak kırgınlığın meydan okumaya katkısı; yarışı kaybeden önderin yeni lidere karşı ilk desteği
      lawK: 0.018, lawMax: 0.09, lawMin: 0.15, hostAt: 60, hostSpan: 30, vetoHost: 0.35, vetoPower: 50, demGap: 48, demAge: 12, demHost: 0.3, demPart: 0.55, resentK: 0.45, resentMax: 14, loserBoost: 12 }, // hafızanın yarı ömrü (ay); ittifak eşiği; müttefik başına liderlik desteği ve halef puanı; veliaht yarışı koşulları
    // --- V0.10.4: büyük anların kalıcı katkısı (moments.js) — KALİBRASYON; oyunu kolaylaştırmayacak kadar küçük tutulur ---
    mom: { cool: 35, coolMax: 55, lowShort: 0.2, lowSat: 40, // Washington'ın yumuşak konuştuğu gerilim; halkın buruk konuştuğu kıtlık ve memnuniyet
      // sci: araştırma üretimine oran; soft: çekiciliğin yöneldiği düzey; pres: erimeyen itibar; sat, party, power: puan
      gift: { uydu: { sci: 0.01 }, insanli: { sci: 0.01 }, ay: { sci: 0.02 }, istasyon: { sci: 0.01 }, // çekicilik/itibar ödülünü proje zaten veriyor
        kuyruk: { sat: 1, party: 1 }, pc50: { soft: 1 }, pc75: { soft: 1 }, pc100: { soft: 2 }, bati: { pres: 2 }, cin: { pres: 2 }, // 1 itibar çekiciliği 0,8, hizip onayını 0,3 artırır
        nuke: { power: 2 }, arms: { pres: 1, soft: 1 }, birlik: { party: 2 } } },
    // --- V0.10.3: Moskova'nın çizgisi ve uyum (line.js) — KALİBRASYON ---
    line: { speed: 0.035, fast: 0.07, fastGap: 8, lead: 5, // V0.10.3.1 fast: yasalar en az fastGap puan farkla başka çizgiyi gösterirken aylık hız (dönüş 5–6 yıldan 2–3 yıla iner)
      trust: 3, mood: 2, // aylık yaklaşma; çizgi değişimi için fark; bir uyum puanının güvene ve uydudaki halk havasına etkisi
      congMax: 14, congHalf: 36, congHold: 0.5, congCost: 0.6, // kongrenin en yüksek ağırlığı, yarı ömrü (ay), çizgiyi tutma payı, gideri (milyar ₽)
      schHalf: 48, schCost: 0.15, wingCost: 0.4 }, // kadro eğitiminin yarı ömrü; eğitim (ülke büyüklüğüyle artar) ve yakın kanat gideri (milyar ₽)
    // --- V0.10.3: kadro politikası ve liderin mirası (heritage.js) — KALİBRASYON ---
    heritage: { wLine: 10, fillShock: 1.5, skillGap: 0.5, temp: 8, half: 60, opAt: 0.32, worry: 0.35, open: 0.1, // sadık kadroda çizgi yakınlığının ağırlığı; her atamada öteki hiziplerin kırgınlığı; yetenekli kadroda adaylar arası farkın daralması; halef şansının keskinliği; tutumun yarı ömrü (ay); veliaht dosyasını açan ret ihtimali; devir özetinde kaygı eşiği ve reform yanlısı sayılan görüş
      r0: 0.02, rView: 0.5, rBad: 0.22, rAmb: 0.18, rCadre: 0.55, rCong: 0.12, rMin: 0.03, rMinAmb: 0.12, rMax: 0.85, // çizgiyi reddetme ihtimali: görüş farkı, kötü durum, hırs; kadro ve kongre düşürür; taban ve tavan
      k0: 0.7, kView: 0.55, kCadre: 0.5, kBad: 0.2, // reddetmeyen liderin çizgiyi aynen sürdürme payı
      keep: 5, fix: 6, reject: 12 }, // tutumun çizgi hesabına kattığı puan
    // --- V0.10: ülkelerin stratejik hedefleri (goals.js) — KALİBRASYON ---
    goals: { min: 0.35, balance: 35, leadDrift: 1.5 }, // hedef eşiği; bağlantısız ülkenin denge aradığı güven farkı; önderlik isteyen ortağın yıllık soğuması
    // --- V0.11.4: toprak (territory.js) — KALİBRASYON ---
    // V0.11.4 Parça 3 (KALİBRASYON): cumhuriyeti Rusya'ya bağlamak (CW.Merge)
    merge: {
      // yerli: cumhuriyete adını veren halkın payı (1959 sayımına yakın); listede olmayan yeni üyede yerliYok
      yerli: { KFS: 0.17, UKR: 0.77, BLR: 0.81, EST: 0.75, LVA: 0.62, LTU: 0.79, MDA: 0.65, GEO: 0.64, ARM: 0.88, AZE: 0.67, KAZ: 0.3, UZB: 0.62, TKM: 0.61, KGZ: 0.41, TJK: 0.53 }, yerliYok: 0.95,
      dil: 30, nufus: 8, nat: 0.6, kadro: 60, temsil: 6, federal: 6, uzak: 6, kolay: 20, orta: 40, zor: 50, // zorluk kalemleri ve sınırları
      iknaAy: 48, iknaZor: 2, iknaBol: 80, durGuven: 45, durNat: 65, para: 0.03, paraKisi: 0.02, retGuven: 10, sonme: 0.04, // ikna: süre, durma eşikleri, yıllık para (milyar ₽)
      dayatAy: 6, dayatZor: 6, dayatBol: 110, dayatGuven: 20, digerNat: 2, direnNat: 12, gizli0: 0.15, gizli: 0.18, gizliTavan: 60, // dayatma: süre, bedel, gizli milliyetçiliğin başlangıcı ve aylık artışı
      patDenetim: 45, patEsik: 15, patP: 0.03, ara: 60, kadroDus: 0.008, guc: 0.3, gucKisi: 0.03, gucTavan: 3, unutAy: 180, memDus: 6, guvDus: 12, cizgi: 6, cizgiTavan: 12, cizgiAy: 84
    },
    land: {
      isaret: 24, buyuk: 8,                      // V0.12 — KALİBRASYON: zorla devrin haritada işaretli kaldığı ay; üretimde ilk kaç ülke "büyük" sayılır (bildirim)
      pay: { isgal: 0.1, ilhak: 0.5, butun: 1 }, // bölgenin nüfus ve üretiminin sahibinin hesabına geçen payı; kalanı bölgede bekler, kaybolmaz
      ay: { isgal: 120, ilhak: 180 },            // hız 1 iken bir sonraki aşamaya kadar geçen ay
      hiz: { taban: 0.35, eski: 0.35, bag: 0.4, rejim: 0.15, yat: 0.35, tesis: 0.2, ist: 1.6, istOrta: 0.42, istDus: 3.4, refah: 0.3, max: 2 }, // yakınlık, yatırım ve istikrarın ağırlığı
      hizRiza: 0.45, hizTam: -0.35,             // anlaşmayla geçen bölge daha çabuk, bütünüyle ilhak edilen ülke daha yavaş bütünleşir
      savas: { tut: { geri: 0.2, talep: 0.35, eski: 0.4, ilgi: 0.5, komsu: 0.65, uzak: 0.85 }, enCok: 2, zafer: 0.6, yutPay: 0.12, yutOrdu: 4, yutAbd: 25, yutP: 0.35 }, // bölgenin elde sayıldığı denetim oranı; bir savaşta en çok bölge; küçük komşunun bütünüyle ilhak hedefi olması
      tepki: { sahip: -20, komsu: -6, komsuTam: -15, abd: -8, abdTam: -20, ger: 6, gerTam: 8, itibar: 2, guc: 6 }, // sınır değişikliğine tepki; tam ilhak en ağırı
      masa: { taban: 14, uretim: 160, nufus: 50, egemen: 10, super: 60, kaynak: 4, sebep: 6, asil: 12, ayri: 5, uzak: 8, tani: 10, talep: 12, kazTavan: 22, para: 260, paraTavan: 45, zayif: 0.35, itibar: 2, cumMil: 5, cumMem: 6, isteYil: 1956, isteGuven: 0, aiGuven: 35, aiP: 0.06, // toprağın masadaki değeri (Diplomacy.value ölçeği)
      // V0.12: anlaşmayla alınan bölgenin geri satışı: verilen her şeyin değerine eklenen bağlılık payı; kendi eski toprağını geri alanın payı ve ek isteksizliği.
      // deger: para dışı maddelerin karşılığı (milyon $). Sahibin verdiği cömertçe, bizim vereceğimiz yalnız peşin para ve bölge olarak sayılır, böylece sat-geri al turu kâr bırakmaz
      geri: { bag: 0.25, kendi: 1, zor: 20, bolge: 250, pay: 0.5, deger: { trade: 150, clearing: 100, credit: 0.3, base: 600, tech: 300, mil_aid: 200, diger: 200 } } },
      garnizon: { isgal: 0.05, ilhak: 0.012 }, kayip: 0.012, // elde tutma gideri (milyon kişi başına yılda milyar ₽) ve işgalde aylık kayıp (bin asker)
      isyan: 0.03, isyanStab: 0.03,              // bütünleşme sıfıra inmiş bölgede aylık ayaklanma payı ve istikrar bedeli
      buyume: 0.02,                              // deniz aşırı yönetilen yerlerin yıllık nüfus ve üretim artışı
      // Bölgenin kendi toprağı içindeki payı: [nüfus, üretim]. 1950'lerin kaba paylarıdır; ülke toplamını değiştirmez
      rg: { TUR_S: [0.09, 0.22], NOR_F: [0.02, 0.02], POL_W: [0.25, 0.3], ROU_T: [0.32, 0.35], ITA_S: [0.095, 0.06], ITA_R: [0.006, 0.008], ESP_C: [0.115, 0.2], ESP_B: [0.05, 0.11], FRA_C: [0.004, 0.003], GBR_N: [0.027, 0.02], GBR_S: [0.1, 0.09], GRC_M: [0.25, 0.2], BEL_W: [0.34, 0.38], GIB: [0.0005, 0.0008],
        TUR_E: [0.03, 0.015], TUR_H: [0.015, 0.018], IRN_K: [0.1, 0.2], IRN_A: [0.16, 0.13], IRQ_K: [0.17, 0.2], IRQ_B: [0.1, 0.22], SYR_G: [0.03, 0.02], EGY_S: [0.005, 0.02], EGY_K: [0.03, 0.06], SAU_E: [0.1, 0.45], YEM_S: [0.2, 0.25], OMN_D: [0.1, 0.08],
        AFG_N: [0.3, 0.3], PAK_B: [0.035, 0.03], PAK_N: [0.17, 0.12], PAK_K: [0.03, 0.015], IND_K: [0.011, 0.009], IND_P: [0.045, 0.06], IND_E: [0.025, 0.025], IND_G: [0.0015, 0.002], LKA_N: [0.16, 0.12], MMR_S: [0.15, 0.1],
        CHN_X: [0.009, 0.01], CHN_A: [0.00005, 0.00005], CHN_M: [0.075, 0.15], CHN_T: [0.002, 0.0015], CHN_I: [0.012, 0.015], CHN_S: [0.12, 0.12], HKG: [0.004, 0.012], JPN_H: [0.05, 0.05], JPN_O: [0.01, 0.006],
        IDN_A: [0.015, 0.02], IDN_S: [0.16, 0.25], IDN_C: [0.075, 0.05], IDN_P: [0.008, 0.006], MYS_B: [0.15, 0.13], PHL_M: [0.17, 0.13], PNG_B: [0.03, 0.1],
        SU_K: [0.003, 0.003], SU_S: [0.14, 0.16], SU_P: [0.055, 0.05], SU_C: [0.2, 0.15], SU_T: [0.17, 0.18], UKR_W: [0.19, 0.11], KAZ_N: [0.35, 0.35], MDA_T: [0.15, 0.3], GEO_A: [0.11, 0.12], GEO_O: [0.025, 0.015], AZE_K: [0.04, 0.025],
        ETH_O: [0.06, 0.03], ETH_T: [0.09, 0.06], SDN_D: [0.13, 0.06], COD_K: [0.12, 0.35], COD_S: [0.16, 0.17], COD_E: [0.25, 0.13], NGA_B: [0.22, 0.25], NGA_N: [0.54, 0.35], AGO_C: [0.012, 0.04], AGO_S: [0.06, 0.03], LBY_C: [0.28, 0.3], TCD_N: [0.03, 0.01], DZA_S: [0.06, 0.12], DZA_T: [0.002, 0.004],
        ZAF_N: [0.18, 0.16], KEN_N: [0.03, 0.01], MLI_A: [0.08, 0.04], NER_A: [0.04, 0.05], CAN_Q: [0.29, 0.26], CAN_A: [0.067, 0.08], USA_A: [0.001, 0.001], USA_T: [0.05, 0.045], MEX_C: [0.04, 0.03], PAN_K: [0.05, 0.1], VEN_Z: [0.13, 0.3], GUY_E: [0.08, 0.06], BOL_S: [0.09, 0.1], CHL_A: [0.08, 0.18], ARG_P: [0.03, 0.05], BRA_A: [0.04, 0.025], CUB_O: [0.31, 0.26] },
      // Çok topraklı ülkede ana toprak dışındakilerin payı: [nüfus, üretim]; kalan ana topraktadır
      tw: { PRI: [0.014, 0.003], GRL: [0.005, 0.005], SVK: [0.28, 0.2], SVN: [0.088, 0.16], HRV: [0.23, 0.26], BIH: [0.167, 0.13], MNE: [0.025, 0.02], MKD: [0.077, 0.05], XKX: [0.048, 0.02], ERI: [0.055, 0.08], NAM: [0.035, 0.05], PSE: [0.53, 0.4], BGD: [0.55, 0.45], PNG: [0.15, 0.01], KRM: [0.07, 0.06] },
      // 1953'te başkasının yönettiği yerler: [nüfus (milyon), üretim (milyar $)]. 1953 ülke rakamları bunları içermez; ayrı hesapta durur
      y53: { ITA_R: [0.37, 0.7], YEM_S: [0.95, 0.6], IND_G: [0.6, 0.4], HKG: [2.3, 3], JPN_O: [0.8, 0.8], IDN_P: [0.75, 0.4], PAN_K: [0.05, 0.2] },
      // Tarihî devirler: bu yıldan sonra koşulu tutarsa aylık olasılıkla
      dev: { ITA_R: [1954.8, 0.6], IND_G: [1961.95, 0.4], IDN_P: [1962.75, 0.3], MYS_B: [1963.7, 0.4], YEM_S: [1967.9, 0.4], JPN_O: [1972.35, 0.5], PAN_K: [1979.75, 0.3], HKG: [1997.5, 0.9] },
      ic: { yakin: 3, yakinMax: 3, /* V0.11.4: komünist gücün komünist gerillaya yakınlığı (75 güvene denk) ve en yüksek desteği: silah ve ikmal, birlik göndermez */ firm: [0.3, 0.7], dest: 3, ay: 12, bolMin: 0.08, bolMax: 0.6, yorgun: 0.5, ortakStab: 0.12, // bölünme: iki taraf da elindekini tutuyor, ikisinin de destekçisi var; ortak hükümet: ikisi de yorgun, dış destek zayıf
        donBekle: 36, donStab: 0.4, donP: 0.12, donBit: 0.55, donYil: 8, birBekle: 60, birP: 0.12, birGuven: 25, birZayif: 0.25 } // donmuş çatışmanın yeniden alevlenmesi (yılda), sönmesi; iki parçanın birleşmesi
    },
    // --- V0.10: karar zincirleri (consequence.js) — KALİBRASYON ---
    conseq: {
      aidFade: 4, aidDrop: 12, aidFloor: 42, // yardımın yatıştırdığı havanın yeniden bozulmuş sayılması (0–100 ölçeği)
      crushMood: 44,           // bastırılan hareketin geri döneceği hava eşiği
      fearLocal: 0.6,          // yerel sıkıyönetimin bıraktığı korku (askerî müdahale 1)
      fearBase: 0.004, fearLeader: 0.008, fearPress: 0.01, fearFlow: 0.25, fearFlowK: 0.04, // korkunun aylık dağılması
      chnGrow: 1.5, chnMin: 1.3, chnGift: 0.05, chnLvl: 0.2, // Çin'in eşitlik isteyeceği büyüme katı
      maxFire: 2,              // aynı hesap aynı ülkede en çok kaç kez sonuç doğurur
      packDep: 15, packTrust: 10, // kalkınma paketi: bağımlılık eşiği; dostça pazarlık için güven
      milCut: 0.02, milTension: 60, milMood: 48, // savunma payındaki kesinti; generallerin tepkisi için gerilim ve ordu desteği
      shakyTrust: 25, shakyThreat: 15, // güvencesini sorgulayan müttefik: Moskova'ya güven üst sınırı, ABD'den tehdit alt sınırı
      westWindow: 60, westSteps: 3, westHard: 40, westWin: 50, // Batı anlaşmaları (60 ayda), ortodoks hizip desteği, Merkez Komitesi eşiği
      waveFear: 0.4, purgePower: 38, armUp: 0.03, armSat: 46, armDrop: 3, armGrowth: 0.012, // tutuklama dosyasının açıldığı güç; silahlanma sayılan artış ve hesabın sorulduğu koşullar
      blocMin: 4, blocGrow: 1.4, pressSat: 48, pressNat: 48, // ekonomik blok: en az ortak ve büyüme katı; açık basın: memnuniyet ve ulusal talep eşiği
      leftUp: 0.04, leftOrg: 0.35 // halk cephesi: solun artışı ve parti örgütü
    }
  };
})();
