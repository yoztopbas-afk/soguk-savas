// V0.10.3: kadro politikası ve liderin mirası (CW.Heritage). "Lider gidince çizgi ne olur?"
//  Kadro (s.cadre): 'loyal' | 'skill' | yok (dengeli). Yalnız Sekreterlik'in kendisinin doldurduğu yerlere bakar (Politics.bestFor, renewPresidium);
//   oyuncunun elle yaptığı atamaya karışmaz. Dengeli ayar eski hesabın aynısıdır.
//  Miras: yeni lider önceki çizgiyi sürdürür (keep), düzeltir (fix) ya da reddeder (reject). İhtimali kendi görüşü, kadronun çizgiye bağlılığı,
//   ülkenin durumu ve hırsı belirler (Hr.odds); hiçbiri sıfır ya da kesin değildir. Prezidyum'daki tek gösterge aynı hesabı okur (Hr.outlook).
//  Yeni liderin tutumu yasaları değiştirmez: çizgi hesabına adlandırılmış kalem olarak girer (Hr.push) ve bir öneri dosyası getirir (legacy).
//   Stalin'in mirası söz konusuysa ve kongre yapılmadıysa dosya XX. Kongre'nin kendisidir (destalin).
// Tutum, tohuma ve kişiye bağlı sabit çekiliştir; oyunun rastgelelik durumuna dokunmaz. Okuma işlevleri durumu değiştirmez.
// Durum: s.cadre; s.her = { t, id, from, to, st, w, wait?, x20? }. Katsayılar CW.TUNE.heritage — KALİBRASYON.
(function () {
  'use strict';
  var Hr = CW.Heritage = {}, Ln = CW.Line;
  var T = function () { return CW.TUNE.heritage; };
  var shock = function (s, m) { CW.Politics.factionShock(s, m); };

  // ---------- Kişinin çizgiye yakınlığı (0–1) ----------
  var FOES = { stalin: ['reform'], kolektif: [], teknokrat: ['hard'], reformist: ['hard', 'sec'] };
  Hr.align = function (s, c, k) { k = k || Ln.cur(s); return CW.clamp(1 - Math.abs((c.reform || 0) - Ln.POS[k]) / 1.1 + (Ln.FAC[k].indexOf(c.faction) >= 0 ? 0.2 : FOES[k].indexOf(c.faction) >= 0 ? -0.15 : 0), 0, 1); };

  // ---------- Kadro politikası ----------
  Hr.CADRE = {
    loyal: { n: 'Çizgime sadık', d: 'Boşalan yerlere önce çizgiye yakın kadrolar gelir. Bedeli: yetenek düşer, öteki hizipler her atamada kırılır.' },
    even: { n: 'Dengeli', d: 'Sekreterlik yönetim yeteneğine, sadakate ve deneyime birlikte bakar.' },
    skill: { n: 'Yetenekli', d: 'Boşalan yerlere işi en iyi bilenler gelir, öteki hizipler memnun olur. Bedeli: çizginin kendi kadrosu soğur, halefin kim olacağı belirsizleşir.' }
  };
  Hr.cadre = function (s) { return s.cadre === 'loyal' || s.cadre === 'skill' ? s.cadre : 'even'; };
  Hr.setCadre = function (s, k) {
    if (!Hr.CADRE[k]) return CW.fail('Geçersiz kadro ayarı'); if (Hr.cadre(s) === k) return CW.fail('Kadro politikası zaten bu');
    if (k === 'even') delete s.cadre; else s.cadre = k; CW.hist(s, 'Kadro politikası: ' + Hr.CADRE[k].n.toLocaleLowerCase('tr') + '.', 1, 'politics');
    return CW.ok('Kadro politikası: ' + Hr.CADRE[k].n + '. Yalnız bundan sonra boşalacak yerlere uygulanır.');
  };
  // Sekreterlik'in aday puanı; dengeli ayarda base (eski hesap) aynen döner. sk: 0–10 yetenek
  Hr.rank = function (s, c, sk, base) {
    var k = Hr.cadre(s), t = T(); return k === 'loyal' ? Hr.align(s, c) * t.wLine + (c.loyal || 0) / 25 + sk * 0.3 - (c.amb || 0) * 1.5 : k === 'skill' ? sk * 2 + (c.sk ? c.sk.adm : 0) * 0.5 : base;
  };
  Hr.spread = function (s) { return Hr.cadre(s) === 'skill' ? T().skillGap : 1; };
  // Sadık kadroyla doldurulan her yer öteki hizipleri kırar; yetenekli kadro onları memnun eder, çizginin kendi kanadını soğutur
  Hr.onFill = function (s, c) {
    var k = Hr.cadre(s), q = T().fillShock; if (k === 'even' || !c) return; var m = {}, F = Ln.FAC[Ln.cur(s)]; Object.keys(s.factions).forEach(function (f) { var own = F.indexOf(f) >= 0; if (k === 'skill') m[f] = own ? -q : q * 0.7; else if (!own && f !== c.faction) m[f] = -q; }); shock(s, m);
  };

  // ---------- Yeni liderin tutumu: ihtimaller ----------
  Hr.share = function (s) { var M = s.presidium.map(function (i) { return s.chars[i]; }).filter(function (c) { return c && c.alive && c.id !== s.leaderId; }); return M.length ? CW.sum(M, function (c) { return Hr.align(s, c); }) / M.length : 0.5; };
  Hr.trouble = function (s) { var e = s.econ; return CW.clamp(Math.max(0, 50 - s.satisfaction) / 40 * 0.6 + Math.max(0, (e.inflAvg || 0) - 0.05) * 2 + Math.max(0, 45 - s.partySupport) / 30 * 0.4 + (e.growth < 0.01 ? 0.2 : 0), 0, 1); };
  Hr.odds = function (s, c) {
    var t = T(), d = 1 - Hr.align(s, c), sh = Hr.share(s) - 0.5, tr = Hr.trouble(s), am = c.amb || 0.5, ec = Ln.congress(s) / CW.TUNE.line.congMax;
    var rj = CW.clamp(t.r0 + t.rView * d + t.rBad * tr + t.rAmb * Math.max(0, am - 0.4) - t.rCadre * sh - t.rCong * ec, t.rMin + t.rMinAmb * am, t.rMax), kk = CW.clamp(t.k0 - t.kView * d + t.kCadre * sh - t.kBad * tr + t.rCong * ec, 0.05, 0.92);
    var why = [['görüşü çizgiden uzak', d - 0.45], ['görüşü çizgiye yakın', 0.3 - d], ['kadro çizgiye bağlı', sh * 1.6 - 0.1], ['kadroda çizgi azınlıkta', -sh * 1.6], ['ülkenin durumu değişim istiyor', tr - 0.35], ['kendi adını yazdırmak isteyen hırslı biri', am - 0.65]].filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).map(function (x) { return x[0]; });
    return { reject: rj, keep: (1 - rj) * kk, fix: (1 - rj) * (1 - kk), why: why };
  };
  // Tek gösterge: çizginin devamı (adayların şansına göre ağırlıklı) ve en güçlü halef
  Hr.outlook = function (s) {
    var C = CW.Politics.successionCandidates(s); if (!C.length) return null; var W = 0, P = 0;
    C.forEach(function (x) { var w = Math.exp((x.score - C[0].score) / T().temp), o = Hr.odds(s, x.c); W += w; P += w * (o.keep + o.fix * 0.5); });
    var o0 = Hr.odds(s, C[0].c), why = o0.why.slice(0, 2); if (C[1] && C[0].score - C[1].score < 5) why = why.slice(0, 1).concat(CW.ek(C[1].c.name, 'e') + ' karşı yarış açık'); // eşit yarışta halef belirsizdir
    return { pct: CW.round(P / W, 2), heir: C[0].c, second: C[1] ? C[1].c : null, why: why, odds: o0 };
  };

  Hr.push = function () { return []; };
})();
