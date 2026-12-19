// V0.9.6: zafer yolları, dönüm noktaları (C) ve ABD iç kriz zinciri (D).
// Oyuncu baştan yol seçmez; oyun yaklaşılan yolları gösterir. Zaferden sonra devam edilebilir.
(function () {
  'use strict';
  var V = CW.Victory = {};
  var yr = function (s) { return CW.year(s.t); };
  var allies = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent', 'strategic'].indexOf(c.suStatus) >= 0; }).length; };

  V.init = function (s) {
    if (!s.vic || typeof s.vic !== 'object') s.vic = { st: {}, won: [], ms: {}, silent: s.t > 12 ? 1 : 0 }; // ortasından yüklenen kayıtta geçmiş dönüm noktaları sessizce işaretlenir
    if (!s.vic.st) s.vic.st = {}; if (!s.vic.won) s.vic.won = []; if (!s.vic.ms) s.vic.ms = {};
    if (!s.usc || typeof s.usc !== 'object') s.usc = { stage: 0, neg: 0, hold: 0, outcome: null, cd: 0, kgbCd: 0 };
    return s.vic;
  };

  // ---------- C1: zafer yolları ----------
  // need: ay sayısı (koşul kesintisiz bu kadar sürmeli); prog: 0..1 yaklaşma
  V.PATHS = [
    { id: 'v_econ', name: 'Ekonomik zafer', need: 60, goal: 'Kişi başı gelirde ABD\'yi geçmek ve 5 yıl önde kalmak',
      prog: function (s) { return CW.clamp(CW.Economy.catchNow(s), 0, 1); }, ok: function (s) { return CW.Economy.catchNow(s) >= 1; } },
    { id: 'v_geo', name: 'Jeopolitik zafer', need: 120, goal: 'Dünya ekonomisinin yarısından fazlasını 10 yıl Moskova\'nın etki alanında tutmak',
      prog: function (s) { return CW.clamp(((s.bloc && s.bloc.su) || 0) / 0.5, 0, 1); }, ok: function (s) { return ((s.bloc && s.bloc.su) || 0) >= 0.5; } },
    { id: 'v_coex', name: 'Barış içinde bir arada yaşama', need: 120, goal: 'Silah sınırlamasının son aşaması ve 10 yıl düşük gerilim (30 altı)',
      prog: function (s) { return CW.clamp(((s.flags.armsControl || 0) / 3) * 0.6 + CW.clamp((60 - s.tension) / 30, 0, 1) * 0.4, 0, 1); },
      ok: function (s) { return (s.flags.armsControl || 0) >= 3 && s.tension < 30; } },
    { id: 'v_reform', name: 'Reform zaferi', need: 1, goal: 'Çok partili sisteme ya da piyasa sosyalizmine geçip Birliği dağılmadan 2000\'e taşımak',
      prog: function (s) { var r = Math.max(s.laws.participation / 3, s.laws.planning / 2); return CW.clamp(r, 0, 1) * CW.clamp((yr(s) - 1953) / 47, 0, 1); },
      ok: function (s) { return yr(s) >= 2000 && (s.laws.participation >= 3 || s.laws.planning >= 2) && (s.flags.secessions || 0) < 2 && s.satisfaction >= 40; } },
    { id: 'v_retreat', name: 'ABD\'nin geri çekilmesi', need: 1, goal: 'ABD dünyadan çekilir ya da NATO dağılır',
      prog: function (s) { return CW.clamp((0.6 - s.us.hegemony) / 0.3, 0, 1) * 0.7 + (s.usc && s.usc.stage ? s.usc.stage / 3 * 0.3 : 0); },
      ok: function (s) { return !!s.flags.usWithdraw || (yr(s) > 1960 && s.orgs.NATO && !s.orgs.NATO.active); } }
  ];
  V.paths = function (s) {
    V.init(s);
    return V.PATHS.map(function (p) { var st = s.vic.st[p.id] || 0; return { id: p.id, name: p.name, goal: p.goal, prog: p.prog(s), months: st, need: p.need, won: s.vic.won.indexOf(p.id) >= 0 }; });
  };

  // ---------- C2: dönüm noktaları (her biri bir kez) ----------
  V.MS = [
    ['ms_pc50', 'Kişi başı gelir ABD\'nin yarısına ulaştı', 'Gerçek tarihte SSCB bu düzeye hiç ulaşmadı (en yüksek ~%35).', function (s) { return CW.Economy.catchNow(s) >= 0.5; }],
    ['ms_pc75', 'Kişi başı gelir ABD\'nin dörtte üçünde', 'Batı Avrupa düzeyi: Moskova\'nın vitrinleri artık Paris\'inkilerle kıyaslanıyor.', function (s) { return CW.Economy.catchNow(s) >= 0.75; }],
    ['ms_pc100', 'Kişi başı gelirde ABD geçildi', 'Kruşçev\'in "sizi gömeceğiz" sözü ekonomide gerçek oldu.', function (s) { return CW.Economy.catchNow(s) >= 1; }],
    ['ms_sat60', 'Halk memnun', 'Memnuniyet ilk kez 60\'ı aştı.', function (s) { return s.satisfaction >= 60; }],
    ['ms_noshort', 'Kuyruklar bitti', 'Kıtlık neredeyse sıfır: raflar dolu.', function (s) { return yr(s) >= 1958 && s.econ.shortage < 0.03; }],
    ['ms_bloc25', 'Dünyanın dörtte biri', 'Moskova\'nın etki alanı dünya ekonomisinin %25\'ini aştı.', function (s) { return s.bloc && s.bloc.su >= 0.25; }],
    ['ms_bloc40', 'İki eşit kutup', 'Etki alanı dünya ekonomisinin %40\'ını aştı.', function (s) { return s.bloc && s.bloc.su >= 0.4; }],
    ['ms_allies15', 'Genişleyen blok', 'Moskova\'ya bağlı on beş ülke.', function (s) { return allies(s) >= 15; }],
    ['ms_allies30', 'Küresel ittifak ağı', 'Moskova\'ya bağlı otuz ülke.', function (s) { return allies(s) >= 30; }],
    ['ms_arms1', 'İlk silah sınırlama antlaşması', 'Süper güçler ilk kez silah sayısında anlaştı.', function (s) { return (s.flags.armsControl || 0) >= 1; }],
    ['ms_arms3', 'Silahlanma yarışı sona erdi', 'Silah sınırlamasının son aşaması imzalandı.', function (s) { return (s.flags.armsControl || 0) >= 3; }],
    ['ms_calm', 'Soğuk Savaş ısındı', 'Gerilim 20\'nin altına indi.', function (s) { return yr(s) >= 1956 && s.tension < 20; }],
    ['ms_nukepar', 'Nükleer denge', 'Stratejik başlıklarda ABD ile eşitlik.', function (s) { return CW.Nuke && s.nuke && CW.Nuke.ratio(s) >= 1; }],
    ['ms_china', 'Çin bölünmesi önlendi', 'Pekin 1965\'te hâlâ Moskova\'nın yanında.', function (s) { var c = s.countries.CHN; return yr(s) >= 1965 && c && ['ally', 'satellite', 'dependent', 'strategic'].indexOf(c.suStatus) >= 0; }],
    ['ms_cuba', 'Karayipler\'de sosyalizm', 'Küba Moskova\'nın müttefiki.', function (s) { var c = s.countries.CUB; return c && ['ally', 'satellite', 'dependent'].indexOf(c.suStatus) >= 0; }],
    ['ms_heg', 'Amerikan yüzyılı bitiyor', 'ABD hegemonyası 0,40\'ın altında.', function (s) { return s.us.hegemony < 0.4; }],
    ['ms_oil', 'Petrol silahı', 'Moskova\'ya bağlı üreticiler Batı\'ya ambargo uyguladı.', function (s) { return !!s.flags.oilWeapon; }],
    ['ms_nostag', 'Durgunluk yaşanmadı', '1985\'te büyüme hâlâ %3\'ün üzerinde (gerçekte ~%1).', function (s) { return yr(s) >= 1985 && yr(s) < 1986 && s.econ.growth > 0.03; }],
    ['ms_1991', 'Birlik 1991\'i aştı', 'Gerçek tarihte Sovyetler Birliği Aralık 1991\'de dağıldı. Seninki ayakta.', function (s) { return yr(s) >= 1992; }],
    ['ms_2000', 'Yeni bin yıl', 'Sovyetler Birliği 2000 yılına girdi.', function (s) { return yr(s) >= 2000; }],
    ['ms_usreform', 'Amerika değişiyor', 'ABD iç krizinden büyük bir reformla çıktı.', function (s) { return s.usc && s.usc.outcome === 'reform'; }]
  ];
  V.milestones = function (s) { V.init(s); return V.MS.map(function (m) { return { id: m[0], name: m[1], text: m[2], t: s.vic.ms[m[0]] }; }); };

  // ---------- D: ABD iç kriz zinciri ----------
  V.STAGES = ['Olağan', 'Ekonomik kriz', 'Toplumsal huzursuzluk', 'Siyasi kriz'];
  V.OUT = {
    reform: ['Büyük reform dalgası', 'Washington, New Deal benzeri bir reform programıyla krizi aştı: sosyal güvenlik genişliyor, ekonomi toparlanıyor, dış politika yumuşuyor.'],
    right: ['Sağcı ve otoriter yönetim', 'Kriz, olağanüstü yetkilerle yöneten sert bir yönetim doğurdu. Washington dışarıda daha saldırgan.'],
    secession: ['Ayrılma girişimleri', 'Birkaç eyalette ayrılık hareketleri güçlendi. Federal hükümet dikkatini içeriye çevirdi; ordu ve dış taahhütler küçülüyor.'],
    withdrawal: ['Dünyadan çekilme', 'Bitkin bir Amerika izolasyonizme döndü: Avrupa ve Asya\'daki taahhütler gözden geçiriliyor, üsler kapanıyor.'],
    civilwar: ['Amerikan iç savaşı', 'Örgütlü ve güçlü bir sol ile federal hükümet arasındaki çatışma silahlı iç savaşa dönüştü.']
  };
  V.left = function (s) { var P = s.uspol || {}; return CW.clamp((P.civil || 0) + (P.peace || 0), 0, 1); };
  V.uscMonth = function (s) {
    var C = s.usc, u = s.us;
    if (C.cd && s.t < C.cd) return;
    C.neg = CW.clamp(C.neg + (u.growth < 0 ? 1 : -0.5), 0, 48);
    var note = function (t, x) { CW.note(s, 'diplomacy', 'ABD: ' + t, x, 'power', true); CW.hist(s, 'ABD\'de ' + t.toLowerCase() + '.', 2, 'diplomacy'); };
    if (C.stage === 0 && C.neg >= 24) { C.stage = 1; note('Ekonomik kriz', 'Amerikan ekonomisi iki yıldır küçülüyor. İşsizlik artıyor; kriz uzarsa toplumsal huzursuzluğa dönüşebilir.'); }
    if (C.stage >= 1) u.unrest = CW.clamp(u.unrest + 0.006 * (u.growth < 0 ? 1 : 0.3), 0, 1); // KALİBRASYON: derin resesyonda huzursuzluk ~5 yılda kritik düzeye çıkar
    if (C.stage === 1 && C.neg <= 0) { C.stage = 0; CW.note(s, 'diplomacy', 'ABD krizi atlattı', 'Amerikan ekonomisi yeniden büyüyor.', 'power'); return; }
    if (C.stage === 1 && u.unrest > 0.45) { C.stage = 2; note('Toplumsal huzursuzluk', 'İşsizler, barış hareketi ve sivil haklar örgütleri sokakta. Başkanın desteği eriyor.'); }
    if (C.stage === 2 && u.unrest < 0.3) { C.stage = 1; return; }
    if (C.stage === 2 && u.unrest > 0.55 && u.approval < 0.32) { C.stage = 3; C.hold = 0; note('Siyasi kriz', 'Kongre ile Beyaz Saray arasında anayasal çıkmaz; meşruiyet sorgulanıyor. Kriz bir yıl içinde bir sonuca bağlanacak.'); }
    if (C.stage === 3 && ++C.hold >= 12) V.uscResolve(s);
  };
  V.uscResolve = function (s) {
    var C = s.usc, u = s.us, L = V.left(s);
    var w = { reform: 0.5, right: 0.25 + Math.max(0, u.hawk) * 0.1, secession: 0.1, withdrawal: 0.12 + (u.weariness || 0) * 0.1, civilwar: L > 0.7 && u.unrest > 0.8 ? 0.04 : 0 };
    var tot = CW.sum(Object.keys(w), function (k) { return w[k]; }), r = CW.rng(s) * tot, out = 'reform';
    for (var k in w) { r -= w[k]; if (r <= 0) { out = k; break; } }
    C.outcome = out; C.stage = 0; C.neg = 0; C.cd = s.t + 120;
    if (out === 'reform') { u.growth += 0.015; u.unrest *= 0.5; u.approval = 0.55; u.hawk = CW.clamp(u.hawk - 0.2, -0.8, 1); }
    if (out === 'right') { u.hawk = 1; CW.tens(s, 15); u.unrest *= 0.6; u.approval = 0.45; }
    if (out === 'secession') { u.hegemony = Math.max(0.1, u.hegemony - 0.1); u.mil *= 0.85; u.unrest *= 0.6; }
    if (out === 'withdrawal') { u.hegemony = Math.max(0.1, u.hegemony - 0.15); s.flags.usWithdraw = s.t; u.unrest *= 0.7; }
    CW.note(s, 'diplomacy', 'ABD krizinin sonucu: ' + V.OUT[out][0], V.OUT[out][1], 'power', true);
    CW.hist(s, 'ABD iç krizi: ' + V.OUT[out][0].toLowerCase() + '.', 4, 'diplomacy');
    if (out === 'civilwar') CW.Turn.finish(s, 'us_civilwar');
  };
  // KGB krizi hızlandırabilir; ifşa olursa Amerikan halkı Moskova'ya karşı birleşir
  V.kgbCheck = function (s) { V.init(s); if (!s.usc.stage) return 'ABD\'de derinleştirilecek bir kriz yok'; if (s.usc.kgbCd && s.t < s.usc.kgbCd) return 'KGB ağı yeniden hazırlanıyor (' + (s.usc.kgbCd - s.t) + ' ay)'; return null; };
  V.kgbDeepen = function (s) {
    var why = V.kgbCheck(s); if (why) return CW.fail(why);
    var u = s.us; s.usc.kgbCd = s.t + 12;
    if (CW.rng(s) < 0.25) { u.unrest = Math.max(0, u.unrest - 0.1); u.approval = Math.min(0.9, u.approval + 0.1); u.hawk = CW.clamp(u.hawk + 0.2, -0.8, 1); CW.tens(s, 6);
      CW.hist(s, 'KGB\'nin ABD\'deki kışkırtma ağı ifşa oldu.', 3, 'intel'); return CW.ok('İfşa oldu: Amerikan halkı Moskova\'ya karşı birleşti, kriz hafifledi.'); }
    u.unrest = Math.min(1, u.unrest + 0.05); u.approval = Math.max(0.05, u.approval - 0.02);
    return CW.ok('KGB ağları grevleri ve protestoları büyüttü.');
  };

  V.month = function (s) {
    if (s.phase !== 'play') return;
    var G = V.init(s);
    V.MS.forEach(function (m) {
      if (G.ms[m[0]]) return; var ok = false; try { ok = !!m[3](s); } catch (e) { ok = false; }
      if (ok && G.silent) G.ms[m[0]] = s.t;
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
