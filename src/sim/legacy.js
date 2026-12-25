// V0.8.6: Tarihin hükmü — karne, on yıllık değerlendirmeler, dönem (lider) bölümleri ve tarihten ayrılış noktaları.
// Bu modül KAYIT TUTAR, simülasyonu DEĞİŞTİRMEZ: oyunun RNG'sine, CW.uid sayacına ve tarihçeye dokunmaz; yalnızca
// s.legacy, s.leaders[i].score ve s.notes'a yazar. Puanlar "tarihe yakın gidişat = 50" ölçeğindedir:
//  - Ekonomi: SSCB/ABD ekonomi oranı, gerçek SSCB verisine göre (1953–1989); sonrasında müdahalesiz oyunun gidişatına göre.
//  - Halk, Güç, Nüfuz, Devlet: müdahalesiz (pasif) oyunun aynı yıldaki ortalamasına göre. Bu gidişat tarih testinde (history.cjs)
//    gerçek verinin bandında doğrulanmıştır; yine de bir KALİBRASYON değeridir, tarihsel ölçüm değildir.
//  - Bedel: gerçek tarihin bilinen bedeline göre (1956 Macaristan, 1968 Çekoslovakya, 1979–89 Afganistan).
(function () {
  'use strict';
  var L = CW.Legacy = {};
  var T = function () { return CW.TUNE.legacy; };
  var interp = function (tab, y) { if (y <= tab[0][0]) return tab[0][1]; for (var i = 1; i < tab.length; i++) if (y <= tab[i][0]) { var a = tab[i - 1], b = tab[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return tab[tab.length - 1][1]; };
  var cl = function (v) { return CW.clamp(Math.round(v), 0, 100); };
  L.DIMS = [
    ['eco', 'Ekonomi', 'SSCB ekonomisinin ABD\'ye oranı'],
    ['people', 'Halk', 'Son on yılın ortalama memnuniyeti'],
    ['power', 'Güç', 'Ekonomi, bilim, çekicilik ve askerî güçten oluşan toplam güç oranı (SSCB/ABD)'],
    ['reach', 'Nüfuz', 'Uydu, müttefik, bağımlı ve stratejik ortak sayısı'],
    ['state', 'Devlet', 'Devlet kontrolü, kaybedilen ve katılan cumhuriyetler'],
    ['cost', 'Bedel', 'Baskı, askerî müdahale, kayıp, kıtlık ve tasfiyelerin insani bedeli (düşük bedel = yüksek puan)']
  ];
  L.GRADES = [[80, 'Olağanüstü'], [62, 'Başarılı'], [42, 'Tarihe yakın'], [22, 'Zayıf'], [-1, 'Felaket']];
  L.grade = function (v) { for (var i = 0; i < L.GRADES.length; i++) if (v > L.GRADES[i][0]) return L.GRADES[i][1]; return L.GRADES[L.GRADES.length - 1][1]; };
  L.yearOf = function (t) { return 1953 + (t + 2) / 12; };
  L.costOf = function (C) { var W = T().costW; return (C.repression || 0) * W.repression + (C.interventions || 0) * W.interventions + (C.casualties || 0) * W.casualties + (C.famine || 0) * W.famine + (C.purges || 0) * W.purges; };
  L.allies = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent', 'strategic'].indexOf(c.suStatus) >= 0; }).length; };
  // Bugünkü karne (yalnızca okur)
  L.score = function (s) {
    var R = T(), y = L.yearOf(s.t), e = s.econ, out = {}, raw = {};
    var ecRef = y <= 1989 ? interp(R.ecReal, y) : interp(R.ecPassive, y), ec = e.gdp * 3.8 / Math.max(1, s.us.gdp);
    raw.eco = ec; out.eco = cl(50 + 50 * Math.log(Math.max(0.01, ec) / ecRef) / Math.log(1 / ecRef));
    var st = s.stats.slice(-120), sat = st.length ? CW.sum(st, function (x) { return x.sat; }) / st.length : s.satisfaction;
    raw.people = sat; out.people = cl(50 + 2 * (sat - interp(R.sat, y)));
    var pw = CW.Turn.power(s).ratio, pref = interp(R.power, y);
    raw.power = pw; out.power = cl(50 + 50 * Math.log(Math.max(0.01, pw) / pref) / Math.log(1 / pref));
    var al = L.allies(s); raw.reach = al; out.reach = cl(50 + 4 * (al - R.allies));
    var newReps = Object.values(s.reps).filter(function (r) { return r.status === 'member' && r.econ && r.joined !== undefined; }).length, sec = s.flags.secessions || 0;
    raw.state = s.control; out.state = cl(50 + 1.5 * (s.control - interp(R.control, y)) - 12 * sec + 2 * Math.min(5, newReps));
    var cost = L.costOf(s.counters), cref = interp(R.costReal, y);
    raw.cost = cost; out.cost = cl(50 + 12 * Math.log((cref + 1) / (cost + 1)) / Math.LN2); // bedelin yarıya inmesi +12, iki katına çıkması −12
    var W = R.weights, tot = 0, wsum = 0; L.DIMS.forEach(function (d) { tot += out[d[0]] * W[d[0]]; wsum += W[d[0]]; });
    return { t: s.t, sc: out, raw: raw, total: Math.round(tot / wsum), grade: L.grade(tot / wsum), ref: { eco: ecRef, people: interp(R.sat, y), power: pref, reach: R.allies, state: interp(R.control, y), cost: cref } };
  };
  // Eski kayıtlar için geçmiş on yılların yaklaşık karnesi: aylık istatistiklerden yalnızca ekonomi, halk ve devlet hesaplanabilir
  L.scoreFromStats = function (s, t) {
    var R = T(), st = s.stats.filter(function (x) { return x.t <= t; }); if (!st.length) return null;
    var last = st[st.length - 1], y = L.yearOf(t), out = {}, raw = {};
    if (last.ugdp) { var ecRef = y <= 1989 ? interp(R.ecReal, y) : interp(R.ecPassive, y), ec = last.gdp * 3.8 / last.ugdp; raw.eco = ec; out.eco = cl(50 + 50 * Math.log(Math.max(0.01, ec) / ecRef) / Math.log(1 / ecRef)); }
    var w = st.slice(-120), sat = CW.sum(w, function (x) { return x.sat; }) / w.length; raw.people = sat; out.people = cl(50 + 2 * (sat - interp(R.sat, y)));
    if (last.ctl !== undefined) { raw.state = last.ctl; out.state = cl(50 + 1.5 * (last.ctl - interp(R.control, y))); }
    var W = R.weights, tot = 0, wsum = 0; Object.keys(out).forEach(function (k) { tot += out[k] * W[k]; wsum += W[k]; });
    return { t: t, sc: out, raw: raw, total: Math.round(tot / wsum), grade: L.grade(tot / wsum), partial: true };
  };

  // ---------- Prezidyum'un karnesi: her hizbin önem verdiği alanlar ----------
  L.FACVIEW = {
    mil: { w: { power: 2, reach: 1 }, n: 'Ordu' }, sec: { w: { state: 2, reach: 1 }, n: 'Güvenlik aygıtı' }, hard: { w: { reach: 1.5, state: 1.5 }, n: 'Sertlik yanlıları' },
    reform: { w: { people: 1.5, eco: 1, cost: 1 }, n: 'Reformcular' }, techno: { w: { eco: 2, power: 0.5 }, n: 'Teknokratlar' }, appar: { w: { state: 1, people: 1 }, n: 'Parti aygıtı' }, nat: { w: { state: 1, people: 1 }, n: 'Cumhuriyet kadroları' }
  };
  L.verdicts = function (s, sc) {
    var facs = {}; (s.presidium || []).forEach(function (id) { var c = s.chars[id]; if (c && c.faction && id !== s.leaderId) facs[c.faction] = (facs[c.faction] || 0) + 1; });
    return Object.keys(facs).filter(function (f) { return L.FACVIEW[f]; }).map(function (f) {
      var V = L.FACVIEW[f], tot = 0, ws = 0, worst = null, best = null;
      Object.keys(V.w).forEach(function (k) { var v = sc.sc[k]; if (v === undefined) return; tot += v * V.w[k]; ws += V.w[k]; if (!worst || v < sc.sc[worst]) worst = k; if (!best || v > sc.sc[best]) best = k; });
      if (!ws) return null; var m = tot / ws, nm = function (k) { return L.DIMS.filter(function (d) { return d[0] === k; })[0][1].toLocaleLowerCase('tr'); };
      return { f: f, name: V.n, members: facs[f], v: m, mood: m >= 58 ? 'memnun' : m >= 42 ? 'kararsız' : 'hoşnutsuz', why: m >= 58 ? nm(best) + ' alanındaki sonuçları övüyor' : nm(worst) + ' alanındaki sonuçları eleştiriyor' };
    }).filter(Boolean).sort(function (a, b) { return b.members - a.members; });
  };

  // ---------- Kayıt ----------
  L.init = function (s) { if (!s.legacy || typeof s.legacy !== 'object' || Array.isArray(s.legacy)) s.legacy = { decades: [] }; if (!Array.isArray(s.legacy.decades)) s.legacy.decades = []; return s.legacy; };
  var note = function (s, title, text, crit) { // kimlik CW.uid kullanmaz (simülasyon sayaçlarına dokunmaz)
    s.notes.unshift({ id: 'lg' + s.t + '_' + CW.hashStr(title), t: s.t, kind: 'legacy', title: title, text: text || '', link: 'book', read: false, critical: !!crit });
    if (s.notes.length > 250) s.notes.length = 250;
  };
  L.decadeName = function (k) { return (1953 + 10 * (k - 1)) + '–' + (1953 + 10 * k); };
  // V0.9.6: on yıl raporunda gerçek tarihle karşılaştırma (yaklaşık; KALİBRASYON değil, bilgi amaçlı)
  L.REAL_PC = { 1: 33, 2: 35, 3: 33, 4: 20, 5: 22 };
  L.histCompare = function (s, k) {
    var real = L.REAL_PC[k]; if (!real || !CW.Economy.catchNow) return '';
    var mine = Math.round(CW.Economy.catchNow(s) * 100);
    return 'Gerçek tarihte ' + CW.ek((1953 + 10 * k), 'de') + ' SSCB\'nin kişi başı geliri ABD\'nin yaklaşık %' + CW.ek(real, 'siydi') + '; seninki %' + mine + ' (' + (mine >= real ? '+' : '') + (mine - real) + ' puan).';
  };
  L.month = function (s) {
    if (L.off || s.phase !== 'play' || s.t <= 0 || s.t % 120 !== 0) return;
    var G = L.init(s), k = s.t / 120; if (G.decades.some(function (d) { return d.k === k; })) return;
    var sc = L.score(s), prev = G.decades[G.decades.length - 1];
    var d = { k: k, from: s.t - 120, to: s.t, sc: sc.sc, raw: sc.raw, total: sc.total, grade: sc.grade, leader: CW.leader(s).name, views: L.verdicts(s, sc) };
    G.decades.push(d);
    note(s, 'On yılın değerlendirmesi: ' + L.decadeName(k) + ' — ' + sc.grade + ' (' + sc.total + '/100)', 'Tarihe yakın gidişat 50 puandır.' + (prev ? ' Önceki on yıl: ' + prev.total + '.' : '') + ' ' + L.histCompare(s, k) + ' Ayrıntılar Tarih kitabında.');
  };
  L.onTermEnd = function (s, term) { if (L.off) return; try { var sc = L.score(s); term.score = { total: sc.total, grade: sc.grade, sc: sc.sc }; } catch (e) { /* karne hesaplanamazsa bölüm puansız kalır */ } };
  // Eski kayıt: geçmiş on yılları istatistiklerden yaklaşık olarak doldurur (bildirim üretmez)
  L.backfill = function (s) {
    var G = L.init(s);
    for (var k = 1; k * 120 <= s.t; k++) {
      if (G.decades.some(function (d) { return d.k === k; })) continue;
      var sc = L.scoreFromStats(s, k * 120); if (!sc) continue;
      G.decades.push({ k: k, from: (k - 1) * 120, to: k * 120, sc: sc.sc, raw: sc.raw, total: sc.total, grade: sc.grade, partial: true, views: [] });
    }
    G.decades.sort(function (a, b) { return a.k - b.k; });
  };

  // ---------- Dönem başlığı: dönemin baskın karakteri ----------
  // Dönemin başlangıç verisi yoksa (ilk lider ya da eski kayıt) ilk aylık istatistikten yaklaşık bir başlangıç kurulur
  L.startOf = function (s, term) { if (term.start) return term.start; var x = s.stats.filter(function (q) { return q.t >= term.from; })[0] || s.stats[0]; return x ? { t: x.t, gdp: x.gdp, ls: x.ls, sat: x.sat, counters: {}, laws: null, reps: null } : null; };
  L.eraTitle = function (s, term, end) {
    var a = L.startOf(s, term), b = end; if (!a || !b) return 'Kısa bir dönem';
    var yrs = Math.max(0.25, (b.t - a.t) / 12), g = Math.pow(b.gdp / Math.max(1, a.gdp), 1 / yrs) - 1, dls = (b.ls - a.ls) / yrs, dsat = b.sat - a.sat;
    var C0 = a.counters || {}, C1 = b.counters || {}, rep = (C1.repression || 0) - (C0.repression || 0) + ((C1.purges || 0) - (C0.purges || 0)) * 2, war = (C1.interventions || 0) - (C0.interventions || 0);
    var laws = 0; if (a.laws) Object.keys(b.laws || {}).forEach(function (k) { if (a.laws[k] !== b.laws[k]) laws++; });
    if (yrs < 1.5) return 'Kısa bir geçiş dönemi';
    if (war >= 2) return 'Savaş yılları';
    if (rep >= 4) return 'Demir yumruk';
    if (a.reps !== null && (b.reps || 0) - (a.reps || 0) >= 2) return 'Genişleme yılları';
    if (laws >= 3 && dsat > 0) return 'Reform yılları';
    if (laws >= 3) return 'Sancılı reformlar';
    if (g > 0.05 && dls > 0.03) return 'Bolluk yılları';
    if (g > 0.05) return 'Hızlı sanayileşme';
    if (g < 0.015) return 'Durgunluk';
    if (dsat < -8) return 'Huzursuz yıllar';
    return 'İstikrar yılları';
  };

  // ---------- Tarihten ayrılış noktaları ----------
  var histFind = function (s, re) { for (var i = 0; i < s.history.length; i++) if (re.test(s.history[i].text)) return s.history[i]; return null; };
  var choice = function (s, title) { var re = new RegExp('^' + title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' — karar: (.+)$'); var h = histFind(s, re); return h ? { t: h.t, txt: re.exec(h.text)[1] } : null; };
  var race = function (s, k) { var R = s.sci.race && s.sci.race[k]; return R || { su: null, us: null }; };
  var raceTxt = function (s, k, what) { var R = race(s, k); if (R.su === null && R.us === null) return null; var su = R.su !== null && (R.us === null || R.su <= R.us); return (su ? 'Sovyetler Birliği' : 'ABD') + ' ' + what + ' ilk başaran oldu (' + CW.year(su ? R.su : R.us) + ').'; };
  L.TURNS = [
    { y: 1953, real: 'Beriya Haziran 1953\'te tutuklandı, Aralık\'ta kurşuna dizildi.', game: function (s) { var c = s.chars.beria; if (!c) return null; var st = CW.Politics.status(c); return s.leaders.some(function (l) { return l.id === 'beria'; }) ? 'Beriya Sovyet lideri oldu.' : st === 'tutuklu' ? 'Beriya tutuklandı.' : st === 'öldü' ? 'Beriya öldü.' : 'Beriya tasfiye edilmedi (' + st + ').'; } },
    { y: 1956, real: 'Kruşçev 20. Kongre\'de Stalin\'i eleştiren Gizli Konuşma\'yı yaptı.', game: function (s) { var c = choice(s, 'XX. Parti Kongresi: Stalin\'in mirası'); return c ? CW.year(c.t) + ': ' + c.txt + '.' : (s.events.fired.destalin ? 'Destalinizasyon gündeme geldi.' : null); } },
    { y: 1956, real: 'Macaristan ayaklanması Sovyet askerî müdahalesiyle bastırıldı.', game: function (s) { var c = choice(s, 'Macaristan\'da devrim'); return c ? CW.year(c.t) + ': ' + c.txt + '.' : (s.t > 60 ? 'Macaristan\'da devrim yaşanmadı.' : null); } },
    { y: 1957, real: 'İlk yapay uydu Sputnik Sovyetler Birliği tarafından fırlatıldı.', game: function (s) { return raceTxt(s, 'satellite', 'yapay uyduyu'); } },
    { y: 1961, real: 'Gagarin ile ilk insanlı uzay uçuşunu Sovyetler Birliği yaptı.', game: function (s) { return raceTxt(s, 'manned', 'insanlı uzay uçuşunu'); } },
    { y: 1961, real: 'Berlin Duvarı örüldü.', game: function (s) { var c = choice(s, 'Berlin sorunu'); if (c) return CW.year(c.t) + ': ' + c.txt + '.'; var h = histFind(s, /Berlin Duvarı|Berlin.*duvar/); return h ? CW.year(h.t) + ': ' + h.text : null; } },
    { y: 1962, real: 'Küba Füze Krizi; füzeler Türkiye\'deki Jüpiterler karşılığında geri çekildi.', game: function (s) { var c = choice(s, 'Küba\'ya füze konuşlandırma önerisi'); if (c) return CW.year(c.t) + ': ' + c.txt + '.'; var h = histFind(s, /[Kk]üba.*(füze|kriz)/); return h ? CW.year(h.t) + ': ' + h.text : (s.t > 120 ? 'Küba\'da bir füze krizi yaşanmadı.' : null); } },
    { y: 1960, real: 'Çin–Sovyet ayrılığı: Moskova ile Pekin yollarını ayırdı.', game: function (s) { var c = s.countries.CHN; if (!c) return null; return s.flags.chinaPole ? CW.year(s.flags.chinaPole) + ': Çin kendi nüfuz alanını kurmaya başladı (statü: ' + CW.World.statusName(c.suStatus) + ').' : 'Çin ile ilişki: ' + CW.World.statusName(c.suStatus) + '.'; } },
    { y: 1968, real: 'Prag Baharı Varşova Paktı müdahalesiyle sona erdi.', game: function (s) { var c = choice(s, 'Prag Baharı') || choice(s, 'Prag Yazı') || choice(s, 'Prag Sonbaharı') || choice(s, 'Prag Kışı'); return c ? CW.year(c.t) + ': ' + c.txt + '.' : (s.t > 190 ? 'Çekoslovakya\'da bir reform krizi yaşanmadı.' : null); } },
    { y: 1969, real: 'Aya ilk insanlı inişi ABD gerçekleştirdi.', game: function (s) { return raceTxt(s, 'moon', 'Aya insanlı inişi'); } },
    { y: 1972, real: 'Nükleer denge kuruldu; SALT I imzalandı.', game: function (s) { var h = histFind(s, /Nükleer denge kuruldu/); if (h) return CW.year(h.t) + ': nükleer denge kuruldu.'; if (s.t <= 228) return null; return CW.Nuke && s.nuke && CW.Nuke.ratio(s) >= 0.65 ? 'Bugün nükleer denge var (kuruluş tarihi kayıtlı değil).' : 'Nükleer denge kurulamadı.'; } },
    { y: 1979, real: 'Afganistan\'a müdahale; 1989\'a kadar süren savaş (~15 bin Sovyet kaybı).', game: function (s) { var c = choice(s, 'Kabil askerî müdahale istiyor'); if (c) return CW.year(c.t) + ': ' + c.txt + '.'; var w = s.wars.filter(function (x) { return (x.a.concat(x.b)).indexOf('AFG') >= 0 && (x.a.indexOf('SU') >= 0 || x.b.indexOf('SU') >= 0); })[0]; return w ? 'Afganistan\'da Sovyet savaşı: ' + w.name + '.' : (s.t > 320 ? 'Afganistan\'a askerî müdahale yapılmadı.' : null); } },
    { y: 1989, real: 'SSCB/ABD ekonomi oranı yaklaşık %35 idi.', game: function (s) { var st = s.stats.filter(function (x) { return x.t <= 433 && x.ugdp; }); if (s.t < 430 || !st.length) return null; var x = st[st.length - 1]; return 'SSCB/ABD ekonomi oranı %' + Math.round(x.gdp * 3.8 / x.ugdp * 100) + ' idi.'; } },
    { y: 1991, real: 'Sovyetler Birliği Aralık 1991\'de dağıldı; 1953–1991 arasında 7 lider yönetti.', game: function (s) { if (s.t < 465 && !(s.over && s.over.type === 'su_collapse')) return null; var n = s.leaders.filter(function (l) { return l.from <= 465; }).length; return (s.over && s.over.type === 'su_collapse' ? 'Birlik ' + CW.ek(CW.year(s.over.t), 'de') + ' çözüldü.' : 'Birlik 1991\'i aştı ve sürüyor.') + ' 1991\'e kadar ' + n + ' lider yönetti.'; } }
  ];
  L.turns = function (s) { return L.TURNS.concat(CW.Hooks ? CW.Hooks.turns(s).map(function (x) { return { y: x.y, real: x.real, game: function () { return x.game; } }; }) : []).sort(function (a, b) { return a.y - b.y; }).map(function (x) { var g = null; try { g = x.game(s); } catch (e) { g = null; } return g ? { y: x.y, real: x.real, game: g } : null; }).filter(Boolean); };

  // ---------- Gönüllü son: oyuncu kampanyayı bitirir ----------
  L.retire = function (s) {
    if (s.phase !== 'play') return CW.fail('Oyun zaten bitti');
    if (s.decisions.some(function (d) { return d.critical; })) return CW.fail('Önce kritik karar dosyalarını sonuçlandırın');
    CW.Turn.finish(s, 'retire'); return CW.ok('Kampanya bitirildi. Dilerseniz kaldığınız yerden devam edebilirsiniz.');
  };
})();
