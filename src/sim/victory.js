// V0.9.6: zafer yolları, dönüm noktaları (C) ve ABD iç kriz zinciri (D).
// Oyuncu baştan yol seçmez; oyun yaklaşılan yolları gösterir. Zaferden sonra devam edilebilir.
(function () {
  'use strict';
  var V = CW.Victory = {};
  var yr = function (s) { return CW.year(s.t); };
  var allies = V.allies = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent', 'strategic'].indexOf(c.suStatus) >= 0; }).length; };

  // V0.9.6.1: jeopolitik zafer gerçek dünya ekonomisi üzerinden (iki süper güç dahil); blok göstergesi süper güçleri dışarıda bırakır
  // Etki alanı: müttefik ve daha yakın ülkelerin ekonomisi bütünüyle, stratejik ve ekonomik ortaklar kısmen sayılır (blok göstergesinin ağırlıklarından ayrı; GPT ölçümü %40 bu ağırlıklarla)
  V.SPHERE = { soviet: 1, satellite: 1, dependent: 1, ally: 1, strategic: 0.6, econ: 0.25 };
  // V0.11.5: eşit ortak ve tanınan merkez stratejik ortak kadar sayılır (CW.Partner)
  V.wt = function (c, s) { var w = V.SPHERE[c.suStatus] || 0; if (s && w && CW.Pole && CW.Pole.near(s, c.id)) w *= CW.TUNE.pole.wtAl; /* V0.12.1: üçüncü güç merkezinin blokuna geçmiş ortak */ return CW.Partner && CW.Partner.eq(c) ? Math.min(w, V.SPHERE.strategic) : w; };
  V.worldTot = function (s) { return s.econ.gdp * 3.8 + s.us.gdp + CW.sum(Object.values(s.countries), function (c) { return c.alive && c.id !== 'USA' && c.id !== 'SU' ? c.gdp : 0; }); };
  V.worldShare = function (s) {
    var su$ = s.econ.gdp * 3.8, us$ = s.us.gdp, tot = su$ + us$, mine = su$;
    Object.values(s.countries).forEach(function (c) { if (!c.alive || c.id === 'USA' || c.id === 'SU') return; tot += c.gdp; mine += c.gdp * V.wt(c, s); });
    return tot ? mine / tot : 0;
  };
  V.init = function (s) {
    if (!s.vic || typeof s.vic !== 'object') s.vic = { st: {}, won: [], ms: {}, silent: s.t > 12 ? 1 : 0 }; // ortasından yüklenen kayıtta geçmiş dönüm noktaları sessizce işaretlenir
    if (!s.vic.st) s.vic.st = {}; if (!s.vic.won) s.vic.won = []; if (!s.vic.ms) s.vic.ms = {};
    if (!s.usc || typeof s.usc !== 'object') s.usc = { stage: 0, neg: 0, hold: 0, outcome: null, cd: 0, kgbCd: 0 };
    return s.vic;
  };

  // Reform zaferinin koşulları: [sağlandı mı, sağlanmadıysa oyuncuya yazılan neden]. V0.10: enflasyon koşulu eklendi.
  V.reformConds = function (s) {
    var e = s.econ, mx = CW.TUNE.infl.reformMax, inf = e.inflAvg || 0;
    return [
      [yr(s) >= 1995, 'sayım 1995\'te başlar'],
      [s.laws.participation >= 3 || s.laws.planning >= 2, 'çok partili sistem ya da piyasa sosyalizmi yürürlükte değil'],
      [(s.flags.secessions || 0) < 2, 'Birlik\'ten ayrılan cumhuriyetler var'],
      [s.satisfaction >= 45, 'memnuniyet ' + CW.fmt(s.satisfaction, 1) + ' (en az 45)'],
      [e.lsSlow ? e.ls >= e.lsSlow : e.growth > 0, 'yaşam standardı son yılların ortalamasının altında'], // aylık büyüme gürültüsüne bağlı değil
      [inf < mx, '12 aylık enflasyon ' + CW.pct(inf) + ' (' + CW.pct(mx, 0) + ' altında olmalı)' + (CW.Economy.inflWhy(s) ? '. ' + CW.Economy.inflWhy(s) + ' Kalıcı yol: açığı kapatmak ve para basımını kısmak' : '')]
    ];
  };
  // ---------- C1: zafer yolları ----------
  // V0.11.4: ABD krizde küçüldüğü için onu geçmek tek başına zafer değildir; gelir ABD'nin ulaştığı en yüksek düzeye de yaklaşmalı
  V.econConds = function (s) {
    var E = CW.Economy, a = E.catchNow(s), b = E.peakNow(s), m = CW.TUNE.vic.econPeak, f = function (x) { return '%' + CW.fmt(Math.floor(x * 1000 + 1e-9) / 10, 1); };
    return [[a >= 1, 'kişi başı gelir bugünkü ABD\'nin ' + CW.ek(f(a), 'si') + ' (en az %100)', a, 'Bugünkü ABD\'ye göre ' + f(a) + ', gereken %100'], [b >= m, 'kişi başı gelir ABD\'nin ulaştığı en yüksek düzeyin ' + CW.ek(f(b), 'si') + ' (en az %' + CW.fmt(m * 100) + ')', b / m, 'ABD\'nin en yüksek düzeyine göre ' + f(b) + ', gereken %' + CW.fmt(m * 100)]];
  };
  // need: ay sayısı (koşul kesintisiz bu kadar sürmeli); prog: 0..1 yaklaşma
  V.PATHS = [
    { id: 'v_econ', name: 'Ekonomik zafer', need: 60, goal: 'Kişi başı gelirde ABD\'yi geçmek ve 5 yıl önde kalmak; gelir ABD\'nin bugüne kadar ulaştığı en yüksek düzeyin de en az ' + CW.ek('%' + CW.fmt(CW.TUNE.vic.econPeak * 100), 'si') + ' olmalı',
      prog: function (s) { return CW.clamp(Math.min.apply(null, V.econConds(s).map(function (c) { return c[2]; })), 0, 1); },
      miss: function (s) { return V.econConds(s).filter(function (c) { return !c[0]; }).map(function (c) { return c[1]; }); },
      ok: function (s) { return V.econConds(s).every(function (c) { return c[0]; }); } },
    { id: 'v_geo', name: 'Jeopolitik zafer', need: 120, goal: 'Dünya ekonomisinin yarısından fazlasını 10 yıl Moskova\'nın etki alanında tutmak',
      prog: function (s) { return CW.clamp(V.worldShare(s) / 0.5, 0, 1); }, ok: function (s) { return V.worldShare(s) >= 0.5; } },
    { id: 'v_welf', name: 'Refah zaferi', need: 120, goal: 'Halkın refahında ABD\'yi geçmek ve 10 yıl önde kalmak: memnuniyet 60\'ın, kişi başı gelir uydularımızın ortalamasının üstünde. İdeolojik reform şart değildir',
      prog: function (s) { return CW.Welfare.prog(s); }, miss: function (s) { return CW.Welfare.conds(s).filter(function (c) { return !c[0]; }).map(function (c) { return c[1]; }); }, ok: function (s) { return CW.Welfare.ok(s); } }, // V0.11.3
    { id: 'v_coex', name: 'Barış içinde bir arada yaşama', need: 120, goal: 'Silah sınırlamasının son aşaması ve 10 yıl düşük gerilim (12 aylık ortalama 30 altı)',
      prog: function (s) { return CW.clamp(((s.flags.armsControl || 0) / 3) * 0.6 + CW.clamp((60 - s.tension) / 30, 0, 1) * 0.4, 0, 1); },
      ok: function (s) { return (s.flags.armsControl || 0) >= 3 && (s.vic.tens12 !== undefined ? s.vic.tens12 : s.tension) < 30; } }, // 12 aylık ortalama gerilim: tek bir krizin 10 yılı sıfırlamaması için
    { id: 'v_reform', name: 'Reform zaferi', need: 60, goal: 'Çok partili sistem ya da piyasa sosyalizmi yürürlükteyken 1995\'ten itibaren 5 yıl kesintisiz: Birlik ayakta, memnuniyet 45+, yaşam standardı son yılların ortalamasının üstünde, 12 aylık enflasyon %10\'un altında',
      prog: function (s) { var r = Math.max(s.laws.participation / 3, s.laws.planning / 2); return CW.clamp(r, 0, 1) * CW.clamp((yr(s) - 1953) / 47, 0, 1); },
      miss: function (s) { return V.reformConds(s).filter(function (c) { return !c[0]; }).map(function (c) { return c[1]; }); },
      ok: function (s) { return V.reformConds(s).every(function (c) { return c[0]; }); } }, // KALİBRASYON (ölçüm): %1 eşiği tek bir zayıf yılda 51 aylık birikimi sıfırlıyordu // 60 ay kesintisiz: 2000'de kazanmak için reform en geç 1995'te
    { id: 'v_retreat', name: 'ABD\'nin geri çekilmesi', need: 1, goal: 'ABD dünyadan gerçekten çekilir: Avrasya\'daki üsleri ve ittifak garantileri biter, dış yardımı ve savunması (GSYH\'nin %6\'sı altı) düşer, NATO dağılır',
      prog: function (s) { var R = V.retreatState(s); return (R.basesGone + R.aidLow + R.defLow + R.natoGone) / 4; },
      ok: function (s) { return V.retreatDone(s); } }
  ];
  V.FAR_BASES = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && c.region !== 'americas' && c.id !== 'USA' && (c.bases || []).indexOf('USA') >= 0; }); };
  V.retreatState = function (s) {
    var nb = V.FAR_BASES(s).length, nato = s.orgs.NATO;
    return { bases: nb, basesGone: nb === 0 && s.flags.usIsolation ? 1 : 0, aidLow: s.us.aid <= 0.003 ? 1 : 0, defLow: s.us.defense <= 0.06 ? 1 : 0, natoGone: !nato || !nato.active ? 1 : 0 };
  };
  V.retreatDone = function (s) { var R = V.retreatState(s); return yr(s) > 1960 && R.basesGone && R.aidLow && R.defLow && R.natoGone; };
  // Çekilme süreci: ABD kademeli olarak üslerini kapatır, yardımı ve savunmayı keser; dört yıl sonra NATO dağılır
  V.retreatMonth = function (s) {
    var W = s.usc.withdraw; if (!W) return; var u = s.us, k = s.t - W;
    u.aid = Math.max(0.002, u.aid - 0.0003); u.hawk = Math.min(u.hawk, -0.2);
    if (k >= 24 && !s.flags.usIsolation) { s.flags.usIsolation = s.t; CW.note(s, 'diplomacy', 'ABD ittifak garantilerini askıya aldı', 'Washington Japonya, Kore, Filipinler ve Avustralya ile savunma taahhütlerini askıya aldı; savunma bütçesi kesiliyor.', 'power', true); }
    if (k % 4 === 0) { var b = V.FAR_BASES(s); if (b.length) { var c = b[0]; c.bases = c.bases.filter(function (x) { return x !== 'USA'; }); CW.news(s, c.name + ': Amerikan üssü kapandı', null, 1, 'world'); } }
    if (k >= 48 && s.orgs.NATO && s.orgs.NATO.active && CW.Diplomacy.dissolve) CW.Diplomacy.dissolve(s, 'NATO');
    if (V.retreatDone(s)) s.usc.withdraw = 0;
  };
  V.paths = function (s) {
    var G = s.vic || { st: {}, won: [] }; // V0.9.6.1: okuma kayda yazmaz
    return V.PATHS.map(function (p) { var st = (G.st || {})[p.id] || 0, pr = 0; try { pr = p.prog(s); } catch (e) { pr = 0; } return { id: p.id, name: p.name, goal: p.goal, prog: pr, months: st, need: p.need, miss: p.miss ? p.miss(s) : [], won: (G.won || []).indexOf(p.id) >= 0 }; });
  };

  // ---------- C2: dönüm noktaları (her biri bir kez) ----------
  V.MS = [
    ['ms_pc50', 'Kişi başı gelir ABD\'nin yarısına ulaştı', 'Maddison verisine göre SSCB bu düzeye hiç ulaşmadı (en yüksek yaklaşık %36).', function (s) { return CW.Economy.catchNow(s) >= 0.5; }],
    ['ms_pc75', 'Kişi başı gelir ABD\'nin dörtte üçünde', 'Batı Avrupa düzeyi: Moskova\'nın vitrinleri artık Paris\'inkilerle kıyaslanıyor.', function (s) { return CW.Economy.catchNow(s) >= 0.75; }],
    ['ms_pc100', 'Kişi başı gelirde ABD geçildi', 'Kruşçev\'in "sizi gömeceğiz" sözü ekonomide gerçek oldu.', function (s) { return CW.Economy.catchNow(s) >= 1; }],
    ['ms_sat60', 'Halk memnun', 'Memnuniyet ilk kez 60\'ı aştı.', function (s) { return s.satisfaction >= 60; }],
    ['ms_noshort', 'Kuyruklar bitti', 'Kıtlık neredeyse sıfır: raflar dolu.', function (s) { return yr(s) >= 1958 && (s.econ.queue === undefined ? s.econ.shortage : s.econ.queue) < 0.03; }],
    ['ms_bloc25', 'Dünyanın dörtte biri', 'Moskova\'nın etki alanı dünya ekonomisinin %25\'ini aştı.', function (s) { return V.worldShare(s) >= 0.25; }],
    ['ms_bloc40', 'İki eşit kutup', 'Etki alanı dünya ekonomisinin %40\'ını aştı.', function (s) { return V.worldShare(s) >= 0.4; }],
    ['ms_allies15', 'Genişleyen blok', 'Moskova\'ya bağlı on beş ülke.', function (s) { return allies(s) >= 15; }],
    ['ms_allies30', 'Küresel ittifak ağı', 'Moskova\'ya bağlı otuz ülke.', function (s) { return allies(s) >= 30; }],
    ['ms_arms1', 'İlk silah sınırlama antlaşması', 'Süper güçler ilk kez silah sayısında anlaştı.', function (s) { return (s.flags.armsControl || 0) >= 1; }],
    ['ms_arms3', 'Silahlanma yarışı sona erdi', 'Silah sınırlamasının son aşaması imzalandı.', function (s) { return (s.flags.armsControl || 0) >= 3; }],
    ['ms_calm', 'Soğuk Savaş ısındı', 'Gerilim 20\'nin altına indi.', function (s) { return yr(s) >= 1956 && s.tension < 20; }],
    ['ms_nukepar', 'Nükleer denge', 'Stratejik başlıklarda ABD ile eşitlik.', function (s) { return CW.Nuke && s.nuke && CW.Nuke.ratio(s) >= 1; }],
    ['ms_china', 'Çin bölünmesi önlendi', 'Pekin 1965\'te hâlâ Moskova\'nın yanında; ayrılık hiç yaşanmadı.', function (s) { var c = s.countries.CHN; return yr(s) >= 1965 && !s.flags.sinoSplit && !s.flags.sinoSplitEver && c && ['ally', 'satellite', 'dependent', 'strategic'].indexOf(c.suStatus) >= 0; }],
    ['ms_chinaback', 'Çin ile barışma', 'Ayrılıktan sonra Pekin yeniden Moskova\'nın yanında.', function (s) { var c = s.countries.CHN; return !!s.flags.sinoSplitEver && c && ['ally', 'satellite', 'dependent', 'strategic'].indexOf(c.suStatus) >= 0; }],
    ['ms_cuba', 'Karayipler\'de sosyalizm', 'Küba Moskova\'nın müttefiki.', function (s) { var c = s.countries.CUB; return c && ['ally', 'satellite', 'dependent'].indexOf(c.suStatus) >= 0; }],
    ['ms_heg', 'Amerikan yüzyılı bitiyor', 'ABD hegemonyası 0,40\'ın altında.', function (s) { return s.us.hegemony < 0.4; }],
    ['ms_oil', 'Petrol silahı', 'Moskova\'ya bağlı üreticiler Batı\'ya ambargo uyguladı.', function (s) { return !!s.flags.oilWeapon; }],
    ['ms_nostag', 'Durgunluk yaşanmadı', '1985\'te büyüme hâlâ %3\'ün üzerinde (gerçekte ~%1).', function (s) { return yr(s) >= 1985 && yr(s) < 1986 && s.econ.growth > 0.03; }],
    ['ms_1991', 'Birlik 1991\'i aştı', 'Gerçek tarihte Sovyetler Birliği Aralık 1991\'de dağıldı. Seninki ayakta.', function (s) { return yr(s) >= 1992; }],
    ['ms_2000', 'Yeni bin yıl', 'Sovyetler Birliği 2000 yılına girdi.', function (s) { return yr(s) >= 2000; }],
    ['ms_usreform', 'Amerika değişiyor', 'ABD iç krizinden büyük bir reformla çıktı.', function (s) { return s.usc && s.usc.outcome === 'reform'; }]
  ];
  V.milestones = function (s) { var ms = (s.vic && s.vic.ms) || {}; return V.MS.map(function (m) { return { id: m[0], name: m[1], text: m[2], t: ms[m[0]] }; }); }; // t === -1: kayıttan önce, tarihi bilinmiyor

  // ---------- D: ABD iç kriz zinciri ----------
  V.STAGES = ['Olağan', 'Ekonomik kriz', 'Toplumsal huzursuzluk', 'Siyasi kriz'];
  V.OUT = {
    reform: ['Büyük reform dalgası', 'Washington, New Deal benzeri bir reform programıyla krizi aştı: sosyal güvenlik genişliyor, ekonomi toparlanıyor, dış politika yumuşuyor.'],
    right: ['Sağcı ve otoriter yönetim', 'Kriz, olağanüstü yetkilerle yöneten sert bir yönetim doğurdu. Washington dışarıda daha saldırgan.'],
    secession: ['Ayrılma girişimleri', 'Birkaç eyalette ayrılık hareketleri güçlendi. Federal hükümet dikkatini içeriye çevirdi; ordu ve dış taahhütler küçülüyor.'],
    withdrawal: ['Dünyadan çekilme', 'Bitkin bir Amerika izolasyonizme döndü: Avrupa ve Asya\'daki taahhütler gözden geçiriliyor, üsler kapanıyor.'],
    civilwar: ['Amerikan iç savaşı', 'Örgütlü ve güçlü bir sol ile federal hükümet arasındaki çatışma silahlı iç savaşa dönüştü.']
  };
  // V0.9.6.1: örgütlü sol = ABD'deki sol odağın desteği ve komünist partinin gücü/örgütü (sivil haklar ve barış hareketleri sayılmaz)
  V.left = function (s) { var c = s.countries.USA || {}, cp = c.cp || {}; return CW.clamp((c.left || 0) * 0.5 + (cp.str || 0) * 2 + (cp.org || 0) * 0.5, 0, 1); };
  V.uscMonth = function (s) {
    var C = s.usc, u = s.us;
    if (C.cd && s.t < C.cd) return;
    C.grow = u.growth > 0 ? (C.grow || 0) + 1 : 0;
    C.good = u.growth > 0.02 ? (C.good || 0) + 1 : 0; // sağlam büyüme (kriz çıkışı)
    C.neg = C.grow >= 4 ? 0 : CW.clamp(C.neg + (u.growth < 0 ? 1 : 0), 0, 48); // V0.9.6.1: dört ay büyüme daralma sayacını sıfırlar
    var note = function (t, x) { CW.note(s, 'diplomacy', 'ABD: ' + t, x, 'power', true); CW.hist(s, 'ABD\'de ' + t.toLocaleLowerCase('tr') + '.', 2, 'diplomacy'); };
    C.slow = u.growth < 0.01 ? (C.slow || 0) + 1 : Math.max(0, (C.slow || 0) - 2); // V0.9.6.1: uzun süreli durgunluk
    if (C.stage === 0 && (C.neg >= 24 || C.slow >= 36)) { C.stage = 1; note('Ekonomik kriz', (C.neg >= 24 ? 'Amerikan ekonomisi iki yıldır küçülüyor.' : 'Amerikan ekonomisi üç yıldır neredeyse hiç büyümüyor.') + ' İşsizlik artıyor; kriz uzarsa toplumsal huzursuzluğa dönüşebilir.'); }
    if (C.stage >= 1) u.unrest = CW.clamp(u.unrest + 0.006 * (u.growth < 0.01 ? 1 : 0.3), 0, 1); // KALİBRASYON: derin resesyonda huzursuzluk ~5 yılda kritik düzeye çıkar
    if (C.stage === 1 && (C.good || 0) >= 12) { C.stage = 0; C.slow = 0; CW.note(s, 'diplomacy', 'ABD krizi atlattı', 'Amerikan ekonomisi yeniden büyüyor.', 'power'); return; }
    if (C.stage === 1 && u.unrest > 0.45) { C.stage = 2; note('Toplumsal huzursuzluk', 'İşsizler, barış hareketi ve sivil haklar örgütleri sokakta. Başkanın desteği eriyor.'); }
    if (C.stage === 2 && u.unrest < 0.3) { C.stage = 1; return; }
    if (C.stage === 2 && u.unrest > 0.55 && u.approval < 0.32) { C.stage = 3; C.hold = 0; note('Siyasi kriz', 'Kongre ile Beyaz Saray arasında anayasal çıkmaz; meşruiyet sorgulanıyor. Kriz bir yıl içinde bir sonuca bağlanacak.'); }
    if (C.stage === 3) {
      C.rec = u.growth > 0.01 && u.unrest < 0.45 && u.approval > 0.38 ? (C.rec || 0) + 1 : 0; // ABD kendi başına toparlanabilir
      if (C.rec >= 6) { C.stage = 1; C.rec = 0; CW.note(s, 'diplomacy', 'ABD: siyasi kriz yatıştı', 'Ekonomi toparlandı, halk desteği geri döndü; Washington krizi bir uzlaşmayla kapattı.', 'power'); return; }
      if (++C.hold >= 12) V.uscResolve(s);
    }
  };
  V.uscResolve = function (s) {
    var C = s.usc, u = s.us, L = V.left(s);
    var w = { reform: 0.5, right: 0.25 + Math.max(0, u.hawk) * 0.1, secession: 0.1, withdrawal: 0.12 + (u.weariness || 0) * 0.1, civilwar: L > 0.5 && u.unrest > 0.8 ? 0.04 : 0 };
    var tot = CW.sum(Object.keys(w), function (k) { return w[k]; }), r = CW.rng(s) * tot, out = 'reform';
    for (var k in w) { r -= w[k]; if (r <= 0) { out = k; break; } }
    C.outcome = out; C.stage = 0; C.neg = 0; C.cd = s.t + 120;
    if (out === 'reform') { u.growth += 0.015; u.unrest *= 0.5; u.approval = 0.55; u.hawk = CW.clamp(u.hawk - 0.2, -0.8, 1); }
    if (out === 'right') { u.hawk = 1; CW.tens(s, 15); u.unrest *= 0.6; u.approval = 0.45; }
    if (out === 'secession') { u.hegemony = Math.max(0.1, u.hegemony - 0.1); u.mil *= 0.85; u.unrest *= 0.6; }
    if (out === 'withdrawal') { u.hegemony = Math.max(0.1, u.hegemony - 0.15); C.withdraw = s.t; u.unrest *= 0.7; } // çekilme kademeli işler (retreatMonth)
    if (out === 'civilwar') { u.gdp *= 0.7; u.mil *= 0.5; u.hegemony = Math.max(0.05, u.hegemony * 0.4); u.growth = -0.05; u.aid = 0.002; Object.values(s.countries).forEach(function (c) { if (c.bases) c.bases = c.bases.filter(function (x) { return x !== 'USA'; }); }); if (s.orgs.NATO && s.orgs.NATO.active && CW.Diplomacy.dissolve) CW.Diplomacy.dissolve(s, 'NATO'); }
    CW.note(s, 'diplomacy', 'ABD krizinin sonucu: ' + V.OUT[out][0], V.OUT[out][1], 'power', true);
    CW.hist(s, 'ABD iç krizi: ' + V.OUT[out][0].toLocaleLowerCase('tr') + '.', 4, 'diplomacy');
    if (out === 'civilwar') CW.Turn.finish(s, 'us_civilwar');
  };
  // KGB krizi hızlandırabilir; ifşa olursa Amerikan halkı Moskova'ya karşı birleşir
  V.KGB_COST = 400; // milyon $
  V.kgbCheck = function (s) { var C = s.usc || {}; if (!C.stage) return 'ABD\'de derinleştirilecek bir kriz yok'; if (C.kgbCd && s.t < C.kgbCd) return 'KGB ağı yeniden hazırlanıyor (' + (C.kgbCd - s.t) + ' ay)'; if (CW.KGB && CW.KGB.lvl && CW.KGB.lvl(s, 'USA') < 1) return 'ABD\'de KGB istasyonu yok'; if (s.econ.reserves < V.KGB_COST) return 'Döviz yetersiz (' + V.KGB_COST + ' milyon $ gerekir)'; return null; };
  V.kgbDeepen = function (s) {
    var why = V.kgbCheck(s); if (why) return CW.fail(why);
    var u = s.us, lv = CW.KGB && CW.KGB.lvl ? CW.KGB.lvl(s, 'USA') : 1; s.usc.kgbCd = s.t + 12; s.econ.reserves -= V.KGB_COST;
    if (CW.rng(s) < CW.clamp(0.4 - 0.08 * lv, 0.15, 0.4)) { /* güçlü istasyon ifşa riskini düşürür */ u.unrest = Math.max(0, u.unrest - 0.1); u.approval = Math.min(0.9, u.approval + 0.1); u.hawk = CW.clamp(u.hawk + 0.2, -0.8, 1); CW.tens(s, 6);
      CW.hist(s, 'KGB\'nin ABD\'deki kışkırtma ağı ifşa oldu.', 3, 'intel'); return CW.ok('İfşa oldu: Amerikan halkı Moskova\'ya karşı birleşti, kriz hafifledi.'); }
    u.unrest = Math.min(1, u.unrest + 0.05); u.approval = Math.max(0.05, u.approval - 0.02);
    return CW.ok('KGB ağları grevleri ve protestoları büyüttü.');
  };

  V.month = function (s) {
    if (s.phase !== 'play') return;
    var G = V.init(s);
    if (s.flags.sinoSplit) s.flags.sinoSplitEver = 1;
    G.tensH = (G.tensH || []).concat([Math.round(s.tension * 10) / 10]).slice(-12); G.tens12 = CW.sum(G.tensH, function (x) { return x; }) / G.tensH.length; // gerçek 12 aylık ortalama
    CW.Welfare.month(s); V.retreatMonth(s);
    V.MS.forEach(function (m) {
      if (G.ms[m[0]]) return; var ok = false; try { ok = !!m[3](s); } catch (e) { ok = false; }
      if (ok && G.silent) G.ms[m[0]] = -1;
      else if (ok) { G.ms[m[0]] = s.t; CW.hist(s, 'Dönüm noktası: ' + m[1] + '.', 3, 'politics'); CW.note(s, 'politics', 'Dönüm noktası: ' + m[1], m[2], 'overview'); }
    });
    G.silent = 0;
    V.uscMonth(s);
    if (s.phase !== 'play') return;
    for (var i = 0; i < V.PATHS.length; i++) {
      var p = V.PATHS[i]; if (G.won.indexOf(p.id) >= 0) continue;
      var ok2 = false; try { ok2 = !!p.ok(s); } catch (e) { ok2 = false; }
      G.st[p.id] = ok2 ? (G.st[p.id] || 0) + 1 : 0;
      if (G.st[p.id] >= p.need) { G.won.push(p.id); CW.Turn.finish(s, p.id); return; }
    }
  };
})();
