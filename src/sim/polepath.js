// V0.12.1: oyuncunun yeni güç merkezine karşı dört yolu (CW.Pole.PATHS). İlk dosyada seçilir, Diplomasi ekranından her zaman değiştirilir.
//  share: liderliği paylaş · race: yarış (yıllık bütçe) · us: ABD ile yakınlaş · split: bölgelere ayır
// Kazancı ve bedeli seçmeden önce yazılır; aynı kazanç bir güç merkezi için bir kez alınır (C.did), yol değiştirip geri dönmek yeniden kazandırmaz.
// Durum: s.pole.cur = { path, pt: seçildiği ay, did: { yol: ay }, cap: yarış bütçesi (milyon $), capY, used }
(function () {
  'use strict';
  var Po = CW.Pole, H = CW.Conseq.h, V = CW.Victory;
  var T = function () { return CW.TUNE.pole; }, low = function (t) { return t.toLocaleLowerCase('tr'); };
  Po.PATHS = { share: 'Liderliği paylaş', race: 'Yarış', us: 'ABD ile yakınlaş', split: 'Bölgelere ayır' };
  Po.path = function (s) { var C = Po.cur(s); return C && C.path || null; };
  var ours = function (s) { return Object.keys(s.countries).filter(function (id) { var c = s.countries[id]; return c.alive && s.rel[id] && { ally: 1, strategic: 1, econ: 1 }[c.suStatus] && !Po.has(s, id); }); };
  // Bölge anlaşmasında ona bırakılacak ortaklarımız; uydular ve SSCB'ye bağımlı ülkeler pazarlık konusu değildir
  Po.ceded = function (s) { var C = Po.cur(s), rg = C && Po.region(s, C); return ours(s).filter(function (id) { return s.countries[id].region === rg; }).sort(function (a, b) { return s.countries[b].gdp - s.countries[a].gdp || (a < b ? -1 : 1); }); };
  var pct = function (v) { return '%' + CW.fmt(v * 100, 1); }, nm = function (s, L) { return L.slice(0, 4).map(function (id) { return CW.cname(s, id); }).join(', ') + (L.length > 4 ? ' ve ' + (L.length - 4) + ' ülke daha' : ''); };
  // Ortak tutmanın bedeli (Influence.counterCost çarpanı)
  Po.costK = function (s) { return Po.path(s) === 'share' ? T().shareCost : 1; };
  Po.capDef = function (s) { var C = Po.cur(s); return Math.max(200, CW.Influence.faDef(s), C ? Math.floor(Math.min(Po.budget(s, C) * T().raceCap, s.econ.reserves * T().raceRes) / 100) * 100 : 0); }; // V0.12.2: öneri rakibin bütçesine ve rezervimize göre
  // Seçmeden önce yazılan metin: { now, later }
  Po.pathInfo = function (s, k, cap) {
    var C = Po.cur(s), t = T(), n = Po.name(s, C.id), first = !(C.did && C.did[k] !== undefined), w = V.worldShare(s), O = ours(s), L = Po.ceded(s), leave = C.path === 'us' ? ' Washington\'un güveni ' + t.usBack + ' puan düşer, gerilim +' + t.usTens + '.' : C.path === 'split' ? ' Bölge anlaşması bozulur; ' + CW.ek(n, 'in') + ' güveni ' + t.splitBack + ' puan düşer.' : '';
    if (k === 'share') return { now: (first ? CW.ek(n, 'in') + ' güveni zamanla +' + t.shareTrust + ', itibar −' + t.sharePres + '.' : 'Yeni bir güven kazancı yok.') + ' Ortaklara karşı teklifin bedeli %' + CW.fmt((1 - t.shareCost) * 100) + ' düşer.' + leave, later: 'Barış sürer; ortak üretim ve açık pazar gelirimizi yılda %' + CW.fmt(t.shareGrow * 100, 2) + ' daha hızlı büyütür. ' + CW.ek(n, 'in') + ' ortaklarımıza teklifinin tutma ihtimali %' + CW.fmt(t.shareP * 100) + ' artar; ona kayan ortak bizimle yalnız ekonomik ortak kalır ve dünya payımızda daha az sayılır.' };
    if (k === 'race') return { now: 'Yılda en çok ' + CW.fmt(cap) + ' milyon $ döviz: önem sırası olmadan, gelen her teklif bu sınıra kadar size sorulmadan karşılanır.' + (first ? ' İtibar +' + t.racePres + ', gerilim +' + t.raceTens + ', ' + CW.ek(n, 'in') + ' güveni −' + t.raceTrust + '.' : '') + leave, later: 'Ortaklar tutulur, döviz azalır. Sınır yetmezse kalan ülkeler gidebilir. ' + n + ' zayıf bir Washington ile yakınlaşabilir. Sınırı Diplomasi ekranından değiştirirsiniz.' };
    if (k === 'us') return { now: (first ? 'Gerilim −' + t.usTens1 + ', Washington\'un güveni +' + t.usTrust + '. ' : '') + 'Sertlik yanlıları ve ordu kızar, ' + CW.ek(n, 'in') + ' güveni −' + t.usPole + '; komünist ortakların güveni −' + t.usRed + '.' + leave, later: 'İki eski rakip birlikte dengeler: ' + CW.ek(n, 'in') + ' tekliflerinin tutma ihtimali yaklaşık %' + CW.fmt(t.usP * 100) + ' oranında düşer, tutan teklif de %' + CW.fmt((1 - t.usGain) * 100) + ' daha az yaklaştırır; Washington ortaklarımıza yeni teklif götürmez. Dünya gerilimi her yıl iner; en sakin yol budur. Yol sürdükçe sertlik yanlılarının hoşnutsuzluğu birikir.' };
    var tot = V.worldTot(s), lose = CW.sum(L, function (id) { return s.countries[id].gdp * V.wt(s.countries[id], s); }) / tot;
    return { now: (L.length ? 'Yakın çevresindeki ortaklarımız onun olur: ' + nm(s, L) + '. Dünya payımız ' + pct(w) + ' yerine ' + pct(w - lose) + ' olur. ' : 'Yakın çevresinde bırakacağımız ortak yok. ') + (first ? 'Gerilim −' + t.splitTens + ', ' + CW.ek(n, 'in') + ' güveni zamanla +' + t.splitTrust + '.' : '') + leave, later: 'Anlaşma ticareti korur: bıraktığımız ortaklara makine satışımızın yalnız %' + CW.fmt(t.splitSale * 100) + ' kadarı kaybolur, güvenceli sınır ve pazar gelirimizi yılda %' + CW.fmt(t.splitGrow * 100, 2) + ' daha hızlı büyütür. Dünya gerilimi her yıl iner. Bölgesinin dışındaki ' + (O.length - L.length) + ' ortağımıza teklif götürmez, onları tutmak için para gerekmez. Ayrıldığımız ortaklar bunu hatırlar (güven −' + t.splitMem + ') ve kolay dönmez.' };
  };
  Po.setPath = function (s, k, cap) {
    var C = Po.cur(s), t = T(); if (!C) return CW.fail('Üçüncü bir güç merkezi yok'); if (!Po.PATHS[k]) return CW.fail('Bilinmeyen yol'); if (C.path === k) return k === 'race' && cap !== undefined ? Po.setCap(s, cap) : CW.fail('Bu yol zaten yürürlükte');
    var L = Po.lead(s, C.id), n = Po.name(s, C.id), was = C.path, first = !(C.did && C.did[k] !== undefined), F = CW.Politics.factionShock, r = s.rel[L], us = s.rel.USA && s.rel.USA.SU, ced = k === 'split' ? Po.ceded(s) : [];
    if (was === 'us') { if (us) us.trust = CW.clamp(us.trust - t.usBack, -100, 100); CW.tens(s, t.usTens); } if (was === 'split') r.SU.trust = CW.clamp(r.SU.trust - t.splitBack, -100, 100);
    C.path = k; C.pt = s.t; C.did = C.did || {}; C.did[k] = C.did[k] === undefined ? s.t : C.did[k]; delete C.cap;
    if (k === 'share' && first) { H.rem(s, L, 'treaty', t.shareTrust, 'Moskova önderliği bizimle paylaştı'); s.culture.prestige -= t.sharePres; }
    if (k === 'race') { C.cap = Math.max(0, Math.round(cap === undefined ? Po.capDef(s) : cap)); if (first) { s.culture.prestige += t.racePres; CW.tens(s, t.raceTens); H.rem(s, L, 'snub', -t.raceTrust, 'Moskova bizimle yarışmayı seçti'); F(s, { hard: 2, mil: 2 }); } }
    if (k === 'us') { if (first) { CW.tens(s, -t.usTens1); CW.remember(s, 'USA', 'SU', 'treaty', t.usTrust, 'Yeni güce karşı yakınlaşma'); ours(s).forEach(function (id) { if (s.countries[id].gov === 'communist') s.rel[id].SU.trust = CW.clamp(s.rel[id].SU.trust - t.usRed, -100, 100); }); } F(s, { hard: -6, mil: -4, reform: 3 }); H.rem(s, L, 'snub', -t.usPole, 'Moskova Washington ile bize karşı yakınlaştı'); }
    if (k === 'split') {
      if (first) { CW.tens(s, -t.splitTens); H.rem(s, L, 'treaty', t.splitTrust, 'Moskova çevremizdeki önderliğimizi kabul etti'); }
      ced.forEach(function (id) { var c = s.countries[id]; H.rem(s, id, 'snub', -t.splitMem, 'Moskova bizi ' + CW.ek(n, 'e') + ' bıraktı'); c.flags = c.flags || {}; c.flags.mktSoft = 1; CW.Needs.drop(s, c, 'none', 'bölge anlaşmasıyla ' + CW.ek(n, 'e') + ' bırakıldı'); C.al[id] = { v: t.join, t: s.t, on: s.t }; });
      Object.keys(C.al).forEach(function (id) { if (C.al[id].on === undefined && !Po.can(s, C, id)) delete C.al[id]; }); F(s, { hard: -2, mil: -2, techno: 1 });
    }
    s.mapDirty = true; var txt = 'Moskova\'nın ' + CW.ek(n, 'e') + ' karşı yolu: ' + low(Po.PATHS[k]).replace('abd', 'ABD') + (ced.length ? '. Bırakılan ortaklar: ' + nm(s, ced) : '') + '.'; CW.hist(s, txt, 2, 'diplomacy'); return CW.ok(txt);
  };
  Po.setCap = function (s, v) { var C = Po.cur(s); if (!C || C.path !== 'race') return CW.fail('Yarış yolu seçili değil'); C.cap = Math.max(0, Math.round(+v || 0)); return CW.ok('Yarış bütçesi: yılda en çok ' + CW.fmt(C.cap) + ' milyon $'); };
  Po.pathMonth = function (s, C) {
    var t = T(); if (C.path === 'share') s.econ.tfp *= 1 + t.shareGrow / 12; if (C.path === 'split') { CW.tens(s, -t.splitCalm); s.econ.tfp *= 1 + t.splitGrow / 12; } if (C.path !== 'us') return; CW.tens(s, -t.usCalm); CW.Politics.factionShock(s, { hard: -t.usHard, mil: -t.usHard / 2 }); var u = s.rel.USA && s.rel.USA.SU; if (u && s.t % 12 === 0) u.trust = CW.clamp(u.trust + 1, -100, 100);
  };
  Po.pathOpts = function (s, id) {
    if (!Po.cur(s)) return [{ t: 'Raporu al', now: 'Güç merkezi artık yok.', eff: function () {} }]; var cap = Po.capDef(s);
    return ['share', 'race', 'us', 'split'].map(function (k) { var i = Po.pathInfo(s, k, cap); return { t: Po.PATHS[k] + (k === 'race' ? ': yılda en çok ' + CW.fmt(cap) + ' milyon $' : ''), now: i.now, later: i.later, eff: function (s2) { Po.setPath(s2, k, cap); } }; });
  };
})();
