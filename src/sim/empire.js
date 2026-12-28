// V0.5: İmparatorluk yönetimi. Birlik büyüdükçe yönetmek zorlaşır:
//  - Her cumhuriyetin kendi profili var (din, tarım ağırlığı, Batı ile kıyas, dil farkı, başlangıç güveni): Moskova'nın
//    politikaları her cumhuriyette farklı sonuç doğurur; cumhuriyetler aynı memnuniyet/güven değerine yakınsamaz.
//  - Cumhuriyetler arası anlaşmazlıklar (toprak, su, azınlıklar, tarih) birikir ve Moskova'nın hakemliğini gerektirir.
//  - Yeni üyeler temsil ve yetki ister; reddedilirse küskünlük ve milliyetçilik büyür.
//  - Birliğin büyüklüğü yönetim maliyeti ve devlet aygıtına koordinasyon yükü getirir.
//  - Genişleme yorgunluğu: kısa sürede çok katılım komşuları korkutur, sıradaki katılımı zorlaştırır.
//  - ABD çevreleme stratejisi geliştirir: komşulara yardım ve üs, teknoloji ambargosu, yeni cumhuriyetlerde ayrılıkçılara gizli destek.
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var EM = CW.Empire = {};
  // rel: din; agr: tarım ağırlığı; west: Batı ile kıyas; lang: dil/kültür farkı (0–1); t0: güven farkı
  EM.PROF = {
    UKR: { rel: 'orthodox', agr: 0.45, lang: 0.4, t0: 0 }, BLR: { rel: 'orthodox', agr: 0.5, lang: 0.25, t0: 5 }, KFS: { rel: 'protestant', agr: 0.3, lang: 0.6, t0: -5 },
    EST: { rel: 'protestant', agr: 0.3, west: 1, lang: 0.9, t0: -15 }, LVA: { rel: 'protestant', agr: 0.35, west: 1, lang: 0.9, t0: -12 }, LTU: { rel: 'catholic', agr: 0.45, west: 1, lang: 0.9, t0: -15 },
    MDA: { rel: 'orthodox', agr: 0.7, lang: 0.6, t0: -3 }, GEO: { rel: 'orthodox', agr: 0.5, lang: 0.85, t0: 0 }, ARM: { rel: 'orthodox', agr: 0.45, lang: 0.85, t0: 3 }, AZE: { rel: 'muslim', agr: 0.5, lang: 0.8, t0: 0 },
    KAZ: { rel: 'muslim', agr: 0.55, lang: 0.6, t0: 2 }, UZB: { rel: 'muslim', agr: 0.7, lang: 0.8, t0: 0 }, TKM: { rel: 'muslim', agr: 0.7, lang: 0.8, t0: 0 }, KGZ: { rel: 'muslim', agr: 0.7, lang: 0.75, t0: 2 }, TJK: { rel: 'muslim', agr: 0.75, lang: 0.85, t0: 0 },
    POL: { rel: 'catholic', agr: 0.45, west: 1, lang: 1, t0: -18 }, HUN: { rel: 'catholic', agr: 0.35, west: 1, lang: 1, t0: -12 }, CSK: { rel: 'catholic', agr: 0.25, west: 1, lang: 1, t0: -8 },
    DDR: { rel: 'protestant', agr: 0.2, west: 1.5, lang: 1, t0: -10 }, ROU: { rel: 'orthodox', agr: 0.55, lang: 1, t0: -8 }, BGR: { rel: 'orthodox', agr: 0.5, lang: 0.6, t0: 8 },
    ALB: { rel: 'muslim', agr: 0.6, lang: 1, t0: -5 }, YUG: { rel: 'orthodox', agr: 0.45, west: 0.5, lang: 1, t0: -15 }, MNG: { rel: 'buddhist', agr: 0.7, lang: 0.9, t0: 10 },
    PRK: { rel: 'secular', agr: 0.5, lang: 1, t0: 0 }, DRV: { rel: 'buddhist', agr: 0.75, lang: 1, t0: 0 }, CUB: { rel: 'catholic', agr: 0.5, lang: 1, t0: 5 },
    FIN: { rel: 'protestant', agr: 0.25, west: 1.5, lang: 1, t0: -25 }, AUT: { rel: 'catholic', agr: 0.2, west: 1.5, lang: 1, t0: -25 }, AFG: { rel: 'muslim', agr: 0.85, lang: 1, t0: -15 }, IRN: { rel: 'muslim', agr: 0.5, lang: 1, t0: -15 }
  };
  EM.prof = function (r) { return EM.PROF[r.id] || (/^R_/.test(r.id) ? { rel: 'orthodox', agr: 0.4, lang: 0, t0: 5 } : { rel: /Müslüman/.test(r.culture || '') ? 'muslim' : /Katolik/.test(r.culture || '') ? 'catholic' : 'orthodox', agr: 0.5, lang: 0.8, t0: 0 }); };
  // Cumhuriyetler arası anlaşmazlıklar (ikisi de Birlikteyse etkin)
  EM.PAIRS = [
    ['ARM', 'AZE', 22, 'Dağlık Karabağ ve Nahçıvan'], ['UZB', 'TJK', 12, 'Buhara–Semerkant ve su paylaşımı'], ['UZB', 'KGZ', 10, 'Fergana vadisi sınırları ve su'],
    ['KAZ', 'UZB', 6, 'Aral havzası suyu'], ['GEO', 'ARM', 6, 'Cavaheti Ermenileri'], ['GEO', 'AZE', 5, 'Borçalı Azerileri'], ['MDA', 'UKR', 6, 'Transdinyester ve Bucak'],
    ['LTU', 'BLR', 6, 'Vilnius bölgesi'], ['POL', 'UKR', 16, 'Galiçya ve 1940\'ların hesaplaşması'], ['POL', 'LTU', 14, 'Vilnius ve Polonya azınlığı'], ['POL', 'BLR', 8, 'Batı Beyaz Rusya'],
    ['HUN', 'ROU', 24, 'Transilvanya Macarları'], ['CSK', 'HUN', 14, 'Güney Slovakya Macarları'], ['DDR', 'POL', 16, 'Oder-Neisse sınırı ve sürgünler'], ['ROU', 'MDA', 14, 'Besarabya ve Moldova kimliği'],
    ['BGR', 'YUG', 14, 'Makedonya sorunu'], ['ALB', 'YUG', 24, 'Kosova'], ['ROU', 'UKR', 8, 'Kuzey Bukovina'], ['FIN', 'KFS', 18, 'Karelya'], ['MNG', 'R_ESB', 4, 'Buryat-Moğol bağları'], ['AFG', 'TJK', 6, 'Kuzey Afganistan Tacikleri'], ['AFG', 'UZB', 5, 'Özbek aşiretleri'], ['IRN', 'AZE', 14, 'Güney Azerbaycan']
  ];
  var mem = function (s, id) { var r = s.reps[id]; return r && r.status === 'member'; };
  EM.newReps = function (s) { return Object.values(s.reps).filter(function (r) { return r.status === 'member' && r.econ; }); };
  EM.recentJoins = function (s, months) { return Object.values(s.reps).filter(function (r) { return r.joined !== undefined && r.econ && s.t - r.joined < months; }).length; };
  EM.disputes = function (s) {
    s.disputes = s.disputes || {};
    return EM.PAIRS.filter(function (p) { return mem(s, p[0]) && mem(s, p[1]); }).map(function (p) { var k = p[0] + '|' + p[1]; if (s.disputes[k] === undefined) s.disputes[k] = p[2]; return { a: p[0], b: p[1], k: k, lv: s.disputes[k], what: p[3] }; });
  };
  EM.repDispute = function (s, rid) { return EM.disputes(s).filter(function (d) { return d.a === rid || d.b === rid; }); };

  // Memnuniyet kalemleri (Politics.repSatParts içine eklenir)
  EM.satParts = function (s, r) {
    var p = EM.prof(r), L = s.laws, out = [];
    if (/^R_/.test(r.id)) return out;
    out.push(['Tarım politikası (köylü nüfus %' + CW.fmt(p.agr * 100) + ')', (p.agr - 0.45) * [-10, 0, 5, 6][L.agri], 'agri']);
    if (p.west) { var gap = CW.clamp((s.us.gdp / 1600) / Math.max(0.5, s.econ.gdp / 150), 0.5, 3); out.push(['Batı ile kıyaslama', -p.west * (1 + 1.5 * (gap - 1)) + (L.press >= 2 ? 1 : 0) + (s.culture.exchange ? 1 : 0), 'west']); }
    if (p.lang > 0.5) out.push(['Dil ve kültür politikası', r.lang ? 2 : -2 * p.lang * (s.laws.federal === 0 ? 2 : 1), 'lang']);
    var fd = CW.Merge.fade(s, r); if (fd) out.push(['Zorla kaldırılan cumhuriyet statüsü', -CW.TUNE.merge.memDus * fd, 'rus']);
    if (r.voice) out.push(['Birlik yönetiminde temsil', 3, 'voice']); else if (r.refused !== undefined && s.t - r.refused < 60) out.push(['Temsil talebinin reddi', -5, 'voice']);
    var d = EM.repDispute(s, r.id); if (d.length) out.push(['Komşu cumhuriyetle anlaşmazlık', -CW.sum(d, function (x) { return x.lv; }) / 12, 'disp']);
    return out;
  };
  EM.trustOff = function (r) { return EM.prof(r).t0 || 0; };

  // V0.5.1: silahlı direniş. İlhak edilen ya da güveni çökmüş, milliyetçiliği yüksek cumhuriyetlerde gerilla hareketi doğar.
  EM.annexed = function (r) { return r.how === 'annex' || (r.econ && r.econ.how === 'annex'); };
  EM.resistTarget = function (s, r) {
    if (/^R_/.test(r.id) || r.status !== 'member') return 0;
    // İlhak edilen ülkede direniş kolay doğar; 1953 cumhuriyetlerinde ancak milliyetçilik çok yüksek ve güven çökmüşse (V0.5.2: Baltıklarda 1969 isyanı fazla erkendi)
    var base = EM.annexed(r) ? CW.clamp((r.nat - 55) / 45, 0, 1) * CW.clamp((55 - r.trust) / 55, 0, 1) * 1.2 : CW.clamp((r.nat + (CW.Merge.done(r) ? (r.rus.hid || 0) / 2 : 0) - 70) / 30, 0, 1) * CW.clamp((40 - r.trust) / 40, 0, 1) * 0.8;
    return CW.clamp(base + (r.econ ? (s.us.contain || 0) * 0.04 : 0) - (r.repressed ? 0.15 : 0), 0, 1);
  };
  EM.insurgents = function (s) { return Object.values(s.reps).filter(function (r) { return r.status === 'member' && (r.resist || 0) > 0.15; }); };
  EM.insCost = function (s) { return CW.sum(EM.insurgents(s), function (r) { return r.resist * Math.min(25, r.pop) * 0.04; }) * s.econ.P + CW.Land.garrison(s) * s.econ.P; };

  // Aylık
  EM.month = function (s) {
    var yr = CW.year(s.t), u = s.us; CW.Merge.month(s);
    // V0.5.2: uzun süren derin hoşnutsuzluk genel greve dönüşür
    s.flags.lowSat = s.satisfaction < 15 ? (s.flags.lowSat || 0) + 1 : Math.max(0, (s.flags.lowSat || 0) - 2);
    // V0.5.3: kronik hoşnutsuzluk (toplam ay). 24 ayda Prezidyum lideri değiştirmeye kalkar; 60 aydan sonra devletin denetimi aşınır.
    s.flags.chronic = s.satisfaction < 20 ? (s.flags.chronic || 0) + 1 : s.satisfaction >= 25 ? Math.max(0, (s.flags.chronic || 0) - 0.5) : (s.flags.chronic || 0);
    if (s.flags.chronic >= 24 && (!s.flags.ousterCd || s.t > s.flags.ousterCd) && s.phase === 'play') { s.flags.ousterCd = s.t + 36; CW.Events.queue(s, 'leader_ouster'); }
    // 60 aydan sonra devletin dayanağı birikerek aşınır (terör yavaşlatır, durduramaz); memnuniyet düzelince yavaşça toparlanır
    var terror = s.laws.security === 0 ? 0.4 : 1;
    // V0.9.5 (F): kademeli yıpranma. 45–59 yönetilebilir; 35–44 reform talepleri ve parti tabanında hafif aşınma; 25–34 kronik aşınma; <25 mevcut kriz mekanizmaları.
    var sat = s.satisfaction, mal = s.flags.malaise || 0, mal2 = s.flags.malaise2 || 0;
    s.flags.malaise = mal = CW.clamp(mal + (sat < 45 ? 1 : sat >= 50 ? -1 : -0.3), 0, 120);
    s.flags.malaise2 = mal2 = CW.clamp(sat < 35 ? mal2 + 1 : mal2 - 2, 0, 120); // V0.9.6.1: 35 altı için ayrı sayaç
    var mildErode = sat < 35 && mal2 > 24 && (s.flags.erosion || 0) < 8 ? 0.05 * terror : 0;
    s.flags.erosion = CW.clamp((s.flags.erosion || 0) + (s.flags.chronic > 60 ? 0.3 * terror : mildErode ? mildErode : -0.1), 0, 45);
    if (sat < 35 && mal2 > 24) Object.values(s.reps).forEach(function (r) { if (r.status === 'member') r.trust -= 0.02; });
    if (mal >= 24 && (!s.flags.malaiseNote || s.t - s.flags.malaiseNote > 120)) { s.flags.malaiseNote = s.t; CW.note(s, 'politics', sat < 35 && mal2 > 24 ? 'Kronik hoşnutsuzluk devleti yıpratıyor' : 'Reform talepleri büyüyor', sat < 35 && mal2 > 24 ? 'Memnuniyet iki yıldır 35\'in altında. Cumhuriyetlerin Moskova\'ya güveni ve devletin denetimi yavaşça aşınıyor. Memnuniyet 50\'nin üzerine çıkarsa aşınma durur ve geri döner.' : 'Memnuniyet uzun süredir 45\'in altında. Aydınlar ve gençlik reform istiyor, parti tabanı hafifçe aşınıyor. Memnuniyet 50\'nin üzerine çıkarsa bu baskı azalır.'); }
    if (s.flags.erosion >= 15 && !s.flags.erosionNote) { s.flags.erosionNote = s.t; CW.note(s, 'politics', 'Devletin dayanağı aşınıyor', 'Yıllardır süren hoşnutsuzluk parti kadrolarını, milisleri ve orduyu yıpratıyor. Denetim düşmeye devam ederse merkezî yönetim çözülecek. Halkın yaşam koşullarını düzeltmek tek kalıcı çare.', 'politics', true); }
    if (s.flags.lowSat >= 18 && (!s.flags.unrestCd || s.t > s.flags.unrestCd)) { s.flags.unrestCd = s.t + 30; s.flags.unrestN = (s.flags.unrestN || 0) + 1; CW.Events.queue(s, 'mass_unrest'); }
    Object.values(s.reps).forEach(function (r) {
      r.trust = CW.clamp(r.trust, 0, 100); r.nat = CW.clamp(r.nat, 0, 100);
      if (r.status !== 'member') { r.resist = 0; return; }
      var tg = EM.resistTarget(s, r), was = r.resist || 0;
      r.resist = CW.clamp(was + (tg - was) * (tg > was ? 0.06 : 0.03), 0, 1);
      if (r.resist > 0.15) {
        s.counters.insCas = (s.counters.insCas || 0) + r.resist * Math.min(25, r.pop) * 0.012;
        r.protest = Math.max(r.protest, r.resist * 0.8);
        if (was <= 0.15) { CW.hist(s, CW.ek(r.name, 'de') + ' silahlı direniş başladı.', 2, 'politics'); CW.note(s, 'politics', r.name + ': silahlı direniş', 'Ormanlarda ve dağlarda örgütlenen gruplar garnizonlara ve parti kadrolarına saldırıyor. Kayıplar ve güvenlik giderleri artacak.', 'republic:' + r.id, true); }
        if (r.resist > 0.35 && (!r.insCd || s.t > r.insCd) && !s.decisions.some(function (d) { return d.ev === 'rep_insurgency'; })) { r.insCd = s.t + 30; CW.Events.queue(s, 'rep_insurgency', { rep: r.id }); }
      }
    });
    // Anlaşmazlıklar: milliyetçilik ve hoşnutsuzlukla büyür, hakemlik ve zamanla söner
    EM.disputes(s).forEach(function (d) {
      var A = s.reps[d.a], B = s.reps[d.b], drive = (A.nat + B.nat) / 2 - 30 + (60 - (A.sat + B.sat) / 2) * 0.4 + (s.laws.federal >= 2 ? 3 : 0) + (s.laws.press >= 2 ? 4 : 0);
      s.disputes[d.k] = CW.clamp(d.lv + drive * 0.006 - (s.control - 60) * 0.002, 0, 100);
      if (s.disputes[d.k] > 25 && CW.chance(s, 0.006 + (s.disputes[d.k] - 25) * 0.0005) && !s.decisions.some(function (x) { return x.ev === 'rep_dispute'; })) CW.Events.queue(s, 'rep_dispute', { a: d.a, b: d.b });
    });
    // Temsil talepleri: yeni üyeler ve güçlü kimlikli cumhuriyetler
    Object.values(s.reps).forEach(function (r) {
      if (r.status !== 'member' || r.voice || /^R_/.test(r.id) || CW.Merge.done(r)) return;
      var p = EM.prof(r), yrs = r.joined !== undefined ? (s.t - r.joined) / 12 : 99;
      var want = (r.econ ? yrs >= 3 : true) && r.nat > (r.econ ? 30 : 50) && p.lang > 0.5 && (!r.voiceCd || s.t > r.voiceCd);
      if (want && CW.chance(s, 0.01)) { r.voiceCd = s.t + 48; CW.Events.queue(s, 'rep_voice', { rep: r.id }); }
    });
    // ABD çevreleme stratejisi
    // KALİBRASYON: sürekli genişleme karşısında çevreleme yalnızca zamanla sıfıra inmez.
    var pressure = u.rivalPressure || 0, contain = Math.max(0, (u.contain || 0) - 0.025);
    u.contain = CW.clamp(contain + Math.max(0, pressure - contain) * 0.06, 0, 5);
    if (u.cocomPlus && u.contain < 1) { u.cocomPlus = false; CW.news(s, 'Batı, Sovyetlere yönelik ek teknoloji kısıtlamalarını gevşetti', null, 1, 'world'); }
    if (u.contain > 0.3) {
      CW.tens(s, 0.03 * u.contain);
      if (CW.chance(s, 0.02 * u.contain)) {
        var nb = CW.neighbors(s, 'SU').filter(function (o) { var C = s.countries[o]; return C && C.alive && o !== 'USA' && (C.suStatus || 'none') === 'none' && s.rel[o] && s.rel[o].USA; });
        if (nb.length) { var o = CW.pick(s, nb), C = s.countries[o]; s.rel[o].USA.trust = CW.clamp(s.rel[o].USA.trust + 6, -100, 100); C.aidUS = (C.aidUS || 0) + 0.2; if (CW.chance(s, 0.25) && C.bases.indexOf('USA') < 0) C.bases.push('USA'); CW.news(s, 'Washington ' + CW.ek(C.name, 'e') + ' çevreleme yardımı ve askerî destek verdi', null, 1, 'world'); }
      }
      if (u.contain > 1 && CW.chance(s, 0.008 * u.contain)) {
        var nr = EM.newReps(s).filter(function (r) { return r.nat > 25; });
        if (nr.length) { var R = CW.pick(s, nr); R.nat += 4; R.protest = (R.protest || 0) + 0.08; var seen = CW.chance(s, 0.3 + (s.intel.q || 0.3) * 0.5); if (seen) CW.note(s, 'intel', 'KGB: ' + CW.ek(R.name, 'de') + ' ayrılıkçılara Batı desteği', 'Batılı servislerin ' + CW.ek(R.name, 'deki') + ' milliyetçi gruplara para, radyo yayını ve yayın desteği verdiği tespit edildi.', 'republic:' + R.id); }
      }
      if (u.contain > 2 && !u.cocomPlus) { u.cocomPlus = true; u.cocom = true; CW.note(s, 'world', 'Batı teknoloji ambargosunu sıkılaştırdı', 'Sovyet askerî ve siyasi genişlemesine karşı CoCom listeleri genişletildi ve yeniden yürürlüğe kondu: bilişim ve sanayi araştırmaları %15 daha pahalı. Çevreleme baskısı 1\'in altına inince sıkılaştırma kalkar.', null); CW.hist(s, 'Batı, Sovyet genişlemesine karşı teknoloji ambargosunu sıkılaştırdı.', 2, 'world'); }
    }
  };
  // Birlik genişlediğinde çağrılır (Politics.addRepublic)
  EM.onJoin = function (s, c, how) {
    var w = c.region === 'europe' ? 1.2 : c.region === 'asia' || c.region === 'mideast' ? 1 : 0.6;
    s.us.contain = Math.min(5, (s.us.contain || 0) + w * (how === 'annex' ? 1.5 : 1));
    var r = s.reps[c.id]; if (r) { var p = EM.prof(r); r.trust = CW.clamp(r.trust + (p.t0 || 0), 0, 100); r.culture = ({ catholic: 'Katolik', muslim: 'Müslüman', protestant: 'Protestan', orthodox: 'Ortodoks', buddhist: 'Budist', secular: 'Laik' })[p.rel] + ', ' + c.name.replace(/ \(.*\)/, '') + ' kimliği'; }
  };
  // Statü değerlendirmesine ek kalemler (yalnız yükseltmelerde)
  EM.statusExtra = function (s, xid, st, cur, add) {
    var rk = CW.Diplomacy.RANK[st] || 0, X = s.countries[xid]; if (rk < 4) return;
    var rj = EM.recentJoins(s, 120);
    if (rj) add('Genişleme yorgunluğu: son 10 yılda ' + rj + ' katılım', -(st === 'soviet' ? 12 : 3) * rj);
    if (st === 'soviet' && EM.recentJoins(s, 36)) add('Birlik son katılımı henüz hazmetmedi (3 yıl)', -20);
    if ((s.us.contain || 0) > 0.5) add('ABD çevreleme politikası', -Math.min(15, s.us.contain * 3));
    if (st === 'soviet' && CW.year(s.t) < 1956) add('Stalin sonrası liderlik mücadelesi: genişleme gündemde değil', -40);
    if (st === 'soviet') {
      var since = X.flags && X.flags.stSince !== undefined ? s.t - X.flags.stSince : 999;
      if (cur !== 'satellite') add('Önce uzun bir uydu dönemi gerekir', -30);
      else if (since < 60) add('Uydu dönemi henüz kısa (' + since + '/60 ay)', -Math.round((60 - since) * 0.5));
      var n = EM.newReps(s).length; if (n) add('Birliğin büyüklüğü (' + n + ' yeni cumhuriyet)', -2 * n);
      if (EM.link(s, X.id) === 'far') add('Birlikten uzak: arada başka ülkeler var', -20);
    }
  };
  // V0.5.2: Birliğe katılım için kara sınırı (ya da dar boğaz: Arnavutluk, Küba yok)
  EM.contiguous = function (s, cid) { return CW.neighbors(s, cid).indexOf('SU') >= 0; };
  // V0.11.3: Birliğe ulaşım. near: kara sınırı; bloc: uydularımız üzerinden kesintisiz bağlı (Bulgaristan, Doğu Almanya); far: arada başka ülkeler var. Uzaklık yasak değil bedeldir.
  EM.link = function (s, cid) {
    if (EM.contiguous(s, cid)) return 'near'; var seen = {}, q = [cid]; seen[cid] = 1;
    while (q.length) { var N = CW.neighbors(s, q.shift()); for (var i = 0; i < N.length; i++) { var c = s.countries[N[i]]; if (seen[N[i]] || !c || !c.alive || c.suStatus !== 'satellite') continue; if (EM.contiguous(s, N[i])) return 'bloc'; seen[N[i]] = 1; q.push(N[i]); } }
    return 'far';
  };
  EM.linkTxt = function (s, cid) {
    var k = EM.link(s, cid), chn = s.countries.CHN && s.countries.CHN.alive && cid !== 'CHN' && CW.neighbors(s, cid).indexOf('CHN') >= 0; if (k === 'near') return ''; if (k === 'bloc') return 'Birlikle kara sınırı yok, uydularımız üzerinden bağlı: yönetmesi biraz daha pahalı.';
    return 'Birlikten uzak: Washington katılımı krizle karşılar, yönetim gideri üç katına çıkar' + (chn ? ', Pekin bunu tehdit sayar' : '') + '.';
  };
  // Uzak ülke katılınca: ABD krizi ve komşu Çin'in tepkisi
  EM.farJoin = function (s, cid) {
    var N = CW.neighbors(s, cid); s.us.hawk = Math.min(0.8, s.us.hawk + 0.06);
    return function () { if (N.indexOf('CHN') >= 0 && s.countries.CHN.alive) CW.remember(s, 'CHN', 'SU', 'threat', -15, 'Moskova güney komşumuzu Birliğe kattı'); if (s.crisis) CW.tens(s, 10); else CW.Military.crisisCheck(s, 'union_' + cid); };
  };
  // Halkoylamasında ulusal kimlik ve uydu döneminin süresi
  EM.NATB = { POL: 45, HUN: 40, CSK: 30, DDR: 35, ROU: 30, BGR: 15, ALB: 30, YUG: 40, FIN: 50, AUT: 45, MNG: 10, PRK: 25, DRV: 25, CUB: 25, AFG: 40, IRN: 45 };
  EM.refPenalty = function (s, cid) {
    var X = s.countries[cid], since = X.flags && X.flags.stSince !== undefined ? s.t - X.flags.stSince : 120;
    return (EM.NATB[cid] || 25) / 250 - Math.min(0.08, since / 1500) + EM.recentJoins(s, 120) * 0.03 + (X.cp ? -0.1 * Math.max(0, X.cp.str - 0.3) : 0);
  };
  // Yönetim maliyeti ve koordinasyon yükü
  EM.adminCost = function (s) { var n = CW.sum(EM.newReps(s), function (r) { return r.link === 'far' ? 3 : r.link === 'bloc' ? 1.3 : 1; }); return n ? s.econ.gdp * s.econ.P * 0.0005 * Math.pow(n, 1.2) : 0; };
  EM.coordLoad = function (s) { var n = EM.newReps(s).length, d = EM.disputes(s).filter(function (x) { return x.lv > 30; }).length, ins = CW.sum(EM.insurgents(s), function (r) { return r.resist * 3; }); return CW.round(n * 0.5 + d * 0.4 + ins, 1); };

  // ---------- Oyuncu eylemleri ----------
  EM.grantVoice = function (s, rid) {
    var r = s.reps[rid]; if (!r || r.status !== 'member' || /^R_/.test(rid)) return CW.fail('Geçersiz');
    if (r.voice) return CW.fail('Zaten temsil ediliyor'); if (CW.Merge.done(r)) return CW.fail('Rusya\'ya bağlı; ayrı temsil edilmiyor');
    var n = Object.values(s.reps).filter(function (x) { return x.voice; }).length;
    if (n >= 6) return CW.fail('Prezidyum ve bakanlıklarda yeni kontenjan açılamaz (en çok 6 cumhuriyet)');
    r.voice = { t: s.t }; r.trust += 10; r.nat = Math.max(0, r.nat - 5); delete r.refused;
    CW.Politics.factionShock(s, { nat: 3, hard: -3, appar: -2 });
    CW.hist(s, r.name + ' Birlik yönetiminde temsil kazandı.', 1, 'politics');
    return CW.ok(r.name + ' Birlik yönetiminde temsil edilecek (güven +10).');
  };
  EM.commission = function (s, k) {
    var d = EM.disputes(s).filter(function (x) { return x.k === k; })[0]; if (!d) return CW.fail('Anlaşmazlık yok');
    if (d.lv < 8) return CW.fail('Gerginlik zaten düşük');
    s.flags.commission = s.flags.commission || {};
    if (s.flags.commission[k] !== undefined && s.t - s.flags.commission[k] < 36) return CW.fail('Ortak komisyon ' + (s.t - s.flags.commission[k]) + ' ay önce kuruldu; sonuçları bekleniyor');
    s.flags.commission[k] = s.t; CW.Economy.addDomestic(s, 1.5, 'Cumhuriyetler arası kalkınma fonu', 60);
    s.disputes[k] = Math.max(0, d.lv - 15); s.reps[d.a].trust += 2; s.reps[d.b].trust += 2;
    return CW.ok(s.reps[d.a].name + ' – ' + s.reps[d.b].name + ' ortak komisyonu kuruldu (gerginlik −15, 1,5 mlr ₽).');
  };
  // Arayüz için özet
  EM.summary = function (s) {
    var nr = EM.newReps(s), ds = EM.disputes(s);
    return { n: nr.length, recent: EM.recentJoins(s, 120), contain: s.us.contain || 0, cocom: !!s.us.cocomPlus, admin: EM.adminCost(s), coord: EM.coordLoad(s),
      ins: EM.insurgents(s).map(function (r) { return r.name + ' %' + CW.fmt(r.resist * 100); }), hot: ds.filter(function (d) { return d.lv > 25; }).length, worst: ds.sort(function (a, b) { return b.lv - a.lv; })[0] || null,
      voice: Object.values(s.reps).filter(function (r) { return r.voice && r.status === 'member'; }).length };
  };
  EM.RELN = { catholic: 'Katolik', muslim: 'Müslüman', protestant: 'Protestan', orthodox: 'Ortodoks', buddhist: 'Budist', secular: 'Laik' };

  // ---------- Karar dosyaları ----------
  var def = function (d) { CW.Events.DEFS[d.id] = d; };
  def({ id: 'rep_dispute', defIdx: 2, cat: 'politics', critical: false, repeat: true, title: 'Cumhuriyetler arası anlaşmazlık', cond: function () { return false; },
    text: function (s, x) { var A = s.reps[x.a], B = s.reps[x.b], d = EM.disputes(s).filter(function (z) { return z.a === x.a && z.b === x.b; })[0]; if (!A || !B || !d) return 'Anlaşmazlık sona erdi.'; return A.name + ' ile ' + B.name + ' arasında "' + d.what + '" konusu yeniden alevlendi (gerginlik ' + CW.fmt(d.lv) + '). İki parti yönetimi de Moskova\'dan kendi lehine karar bekliyor.'; },
    opts: function (s, x) {
      var A = s.reps[x.a], B = s.reps[x.b], k = x.a + '|' + x.b; if (!A || !B) return [{ t: 'Tamam', eff: function () { } }];
      var lower = function (s2, v) { s2.disputes[k] = Math.max(0, (s2.disputes[k] || 0) - v); };
      return [
        { t: 'Moskova hakemliği: ' + A.name + ' lehine karar', eff: function (s2) { A.trust += 6; B.trust -= 9; B.nat += 5; lower(s2, 12); } },
        { t: 'Moskova hakemliği: ' + B.name + ' lehine karar', eff: function (s2) { B.trust += 6; A.trust -= 9; A.nat += 5; lower(s2, 12); } },
        { t: 'Ortak komisyon ve kalkınma fonu (1,5 mlr ₽)', eff: function (s2) { CW.Economy.addDomestic(s2, 1.5, 'Cumhuriyetler arası kalkınma fonu', 60); A.trust += 2; B.trust += 2; lower(s2, 20); } },
        { t: 'Tartışmayı yasakla, iki tarafı da sustur', eff: function (s2) { s2.control += 1; A.nat += 3; B.nat += 3; A.repressed = (A.repressed || 0) + 8; B.repressed = (B.repressed || 0) + 8; lower(s2, 6); } }
      ];
    } });
  def({ id: 'rep_insurgency', defIdx: 1, cat: 'politics', critical: true, repeat: true, title: 'Silahlı direniş', cond: function () { return false; },
    text: function (s, x) { var r = s.reps[x.rep]; if (!r) return ''; return CW.ek(r.name, 'de') + ' silahlı direniş büyüyor (yoğunluk %' + CW.fmt((r.resist || 0) * 100) + '). Ulusal hareket ' + CW.fmt(r.nat) + ', Moskova\'ya güven ' + CW.fmt(r.trust) + (EM.annexed(r) ? '. Halk ilhakı kabul etmedi.' : '.') + ' İçişleri ve Genelkurmay ne yapılacağını soruyor.'; },
    opts: [
      { t: 'Kapsamlı askerî harekât', eff: function (s, x) { var r = s.reps[x.rep]; if (!r) return; r.resist *= 0.5; r.nat += 5; r.trust -= 5; r.repressed = (r.repressed || 0) + 20; s.counters.insCas = (s.counters.insCas || 0) + Math.min(25, r.pop) * 0.25; s.counters.repression++; CW.remember(s, 'USA', 'SU', 'intervention', -6, CW.ek(r.name, 'de') + ' kanlı harekât'); CW.Politics.factionShock(s, { mil: 2, sec: 3, reform: -4 }); } },
      { t: 'Af, yerel kadrolar ve dil hakları', eff: function (s, x) { var r = s.reps[x.rep]; if (!r) return; r.resist *= 0.7; r.trust += 12; r.nat = Math.max(0, r.nat - 6); r.lang = true; r.autonomy = Math.max(r.autonomy, 1); CW.Politics.factionShock(s, { nat: 4, hard: -4, sec: -3 }); } },
      { t: 'Toplu sürgün', ok: function (s) { return s.laws.security <= 1 ? null : 'Güvenlik aygıtı yasaları buna izin vermiyor'; }, eff: function (s, x) { var r = s.reps[x.rep]; if (!r) return; r.resist *= 0.3; r.pop *= 0.96; r.trust -= 20; r.nat0 = Math.max(r.nat0 || 0, r.nat); r.repressed = (r.repressed || 0) + 40; s.counters.repression++; s.culture.soft -= 6; ['USA', 'GBR', 'FRA', 'BRD'].forEach(function (o) { if (s.countries[o] && s.countries[o].alive) CW.remember(s, o, 'SU', 'intervention', -10, r.name + ' halkının sürgünü'); }); CW.hist(s, r.name + ' halkının bir bölümü Sibirya ve Orta Asya\'ya sürüldü.', 3, 'politics'); } },
      { t: 'Çekil: bağımsızlığını tanı', eff: function (s, x) { CW.Events.secede(s, x.rep, 'silahlı direniş sonrası Moskova\'nın çekilmesi'); CW.Politics.factionShock(s, { mil: -6, hard: -8, reform: 3 }); } }
    ] });
  var allShock = function (s, v) { Object.values(s.reps).forEach(function (r) { if (r.status === 'member') r.shock = (r.shock || 0) + v; }); };
  def({ id: 'mass_unrest', defIdx: 0, cat: 'politics', critical: true, repeat: true, title: 'Genel grev ve ayaklanma', cond: function () { return false; },
    text: function (s) { return 'Halkın memnuniyeti ' + CW.fmt(s.satisfaction) + ' ile bir buçuk yıldır dibe vurmuş durumda (kıtlık %' + CW.fmt(s.econ.shortage * 100) + '). Büyük sanayi kentlerinde genel grev başladı, işçiler parti binalarının önünde. ' + (s.flags.unrestN > 1 ? 'Bu, son yıllardaki ' + s.flags.unrestN + '. büyük dalga. ' : '') + 'Prezidyum acil toplandı.'; },
    opts: [
      { t: 'Acil tüketim paketi: savunmayı kıs, tüketim malı ve tahıl ithal et (−1.500 milyon $)', eff: function (s) { var P = s.econ.policy; P.defense = Math.max(0.05, P.defense - 0.02); P.consumerImports = Math.max(P.consumerImports || 0, 2); P.foodSub = 2; s.econ.reserves -= 1500; allShock(s, 8); CW.Politics.factionShock(s, { mil: -6, hard: -3, reform: 4, techno: 3 }); CW.Economy.computeBudget(s); CW.hist(s, 'Genel grevin ardından acil tüketim paketi açıklandı.', 2, 'politics'); } },
      { t: 'Sıkıyönetim ilan et', eff: function (s) { s.control += 8; s.counters.insCas = (s.counters.insCas || 0) + 0.4; s.counters.repression++; s.culture.soft -= 8; s.culture.cred = Math.max(0, s.culture.cred - 0.05); allShock(s, -6); s.dissent = (s.dissent || 0) + 4; CW.Politics.factionShock(s, { sec: 4, hard: 3, reform: -8, techno: -4 }); CW.remember(s, 'USA', 'SU', 'intervention', -5, 'Sovyet kentlerinde sıkıyönetim');
        // V0.5.2: tekrar tekrar sıkıyönetim ordunun sabrını tüketir (karışık test: sert çizgi 30 yıl memnuniyet 1–10 ile ayakta kaldı)
        var risk = Math.min(0.6, 0.15 * Math.max(0, (s.flags.unrestN || 0) - 2));
        if (CW.chance(s, risk)) { s.control -= 15; s.power = Math.max(0, s.power - 12); s.flags.revoltCooldown = 0; CW.Politics.factionShock(s, { mil: -10, hard: -4 }); CW.hist(s, 'Ordu birlikleri grevcilere ateş açmayı reddetti; Prezidyum\'da liderliğe karşı hareket başladı.', 3, 'politics'); CW.Events.queue(s, 'presidium_revolt'); }
        else CW.hist(s, 'Genel grev sıkıyönetimle bastırıldı.', 3, 'politics'); } },
      { t: 'Hükümeti feda et: Bakanlar Kurulu başkanını görevden al', eff: function (s) { s.power = Math.max(0, s.power - 8); allShock(s, 4); CW.Politics.factionShock(s, { appar: -4 }); CW.hist(s, 'Genel grevin ardından hükümet görevden alındı.', 2, 'politics'); } }
    ] });
  def({ id: 'leader_ouster', defIdx: 0, cat: 'politics', critical: true, repeat: true, title: 'Prezidyum liderliği sorguluyor', cond: function () { return false; },
    text: function (s) { return 'Halk iki yıldır derin bir hoşnutsuzluk içinde (memnuniyet ' + CW.fmt(s.satisfaction) + '). Prezidyum üyeleri, Novoçerkassk ve Doğu Berlin\'in tekrarlanmasından korkuyor ve liderin görevi bırakmasını istiyor. Yeni bir kolektif yönetim tüketime dönen bir "yeni rota" ilan etmeye hazır.'; },
    opts: [
      { t: 'Görevi bırak: yeni yönetim tüketim yönlü "yeni rota" ilan etsin', eff: function (s) { var P = s.econ.policy; P.defense = Math.max(0.06, P.defense - 0.025); P.social = Math.min(0.1, P.social + 0.015); P.consumerImports = Math.max(P.consumerImports || 0, 2); P.foodSub = 2; s.flags.chronic = Math.round((s.flags.chronic || 0) * 0.75); s.flags.lowSat = 0; s.flags.newCourse = { until: s.t + 36, defense: P.defense, social: P.social }; Object.values(s.reps).forEach(function (r) { if (r.status === 'member') r.shock = (r.shock || 0) + 10; }); var c = CW.Politics.successionCandidates ? CW.Politics.successionCandidates(s) : []; var nx = c && c[0] && (c[0].c || c[0]); if (nx && nx.id && nx.id !== s.leaderId) CW.Politics.setLeader(s, nx.id, 'Prezidyum kararıyla görevden alındı'); s.power = Math.max(25, s.power - 10); CW.Economy.computeBudget(s); CW.hist(s, 'Halkın hoşnutsuzluğu karşısında Prezidyum lideri değiştirdi; yeni yönetim tüketime dönük bir rota ilan etti.', 4, 'politics'); } },
      { t: 'Direnin: üyeleri tasfiye et (liderlik gücü 75 gerekir)', ok: function (s) { return s.power >= 75 ? null : 'Liderlik gücü yetersiz (' + CW.fmt(s.power) + '/75)'; }, eff: function (s) { s.power -= 20; s.control -= 6; s.counters.purges++; CW.Politics.factionShock(s, { appar: -10, reform: -8, techno: -6, mil: -4 }); s.flags.chronic = 12; CW.hist(s, 'Lider Prezidyum\'daki muhalefeti tasfiye ederek görevde kaldı.', 3, 'politics'); } }
    ] });
  def({ id: 'rep_voice', defIdx: 1, cat: 'politics', critical: false, repeat: true, title: 'Cumhuriyet temsil istiyor', cond: function () { return false; },
    text: function (s, x) { var r = s.reps[x.rep]; if (!r) return ''; return r.name + ' parti yönetimi, Birlik kararlarında daha fazla söz hakkı istiyor: Prezidyum\'da bir temsilci, bakanlıklarda kadro ve kendi ekonomik planlaması üzerinde yetki. Ulusal hareket ' + CW.fmt(r.nat) + ', Moskova\'ya güven ' + CW.fmt(r.trust) + '.'; },
    opts: [
      { t: 'Prezidyum\'a aday üye ve bakanlıklarda kadro ver', ok: function (s) { return Object.values(s.reps).filter(function (x) { return x.voice; }).length >= 6 ? 'Kontenjan dolu (6 cumhuriyet)' : null; }, eff: function (s, x) { EM.grantVoice(s, x.rep); } },
      { t: 'Ekonomik özerklik ver (kendi planlaması)', eff: function (s, x) { CW.Politics.repAutonomy(s, x.rep); } },
      { t: 'Reddet: Birlik tek merkezden yönetilir', eff: function (s, x) { var r = s.reps[x.rep]; if (!r) return; r.refused = s.t; r.trust -= 8; r.nat += 5; CW.Politics.factionShock(s, { hard: 2 }); } }
    ] });
})();
