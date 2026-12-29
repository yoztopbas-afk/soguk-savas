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

  // ---------- Lider değişimi ----------
  var LINE = { stalin: 'Stalinist', kolektif: 'kolektif yönetim', teknokrat: 'teknokrat', reformist: 'reformist' };
  var toward = function (c, from) { return Ln.KEYS.filter(function (k) { return k !== from; }).sort(function (a, b) { return Math.abs(c.reform - Ln.POS[a]) - Math.abs(c.reform - Ln.POS[b]); })[0]; };
  Hr.draw = function (s, c) { return (CW.hashStr('miras|' + (s.seed || 0) + '|' + s.leaders.length + '|' + c.id) % 10000) / 10000; };
  // setLeader çağırır; lider değişmeden önceki kadro ve durumla hesaplanır
  Hr.before = function (s, c) { return s.line && s.t > 0 && c.id !== s.leaderId ? { o: Hr.odds(s, c), al: Hr.align(s, c), prev: s.chars[s.leaderId] ? s.chars[s.leaderId].name : '' } : null; };
  Hr.onLeader = function (s, c, B) {
    if (!B) return; s.devir = { t: s.t, id: c.id, prev: B.prev }; var u = Hr.draw(s, c), from = Ln.cur(s), st = u < B.o.reject ? 'reject' : u < B.o.reject + B.o.fix ? 'fix' : 'keep';
    s.her = { t: s.t, id: c.id, from: from, to: st === 'keep' ? from : toward(c, from), st: st, w: 1, prev: B.prev, why: st === 'keep' ? (B.al >= 0.5 ? 'görüşü çizgiye yakın' : 'kadro çizgiye bağlı') : B.al >= 0.6 ? 'eski bir sadık; iktidarda kendi yolunu seçti' : (B.o.why.filter(function (x) { return !/yakın|bağlı/.test(x); })[0] || 'kendi görüşü') };
    if (st === 'reject' && s.line.cong) s.line.cong = null;
    if (st === 'keep') { shock(s, (function () { var m = {}; Ln.FAC[from].forEach(function (f) { m[f] = 3; }); return m; })()); CW.hist(s, c.name + ' önceki çizgiyi (' + LINE[from] + ') sürdüreceğini açıkladı.', 2, 'politics'); } else s.her.wait = 1;
  };
  // V0.11.6: devir özeti. Yeni lidere ne kalıyor? Yalnız okur; hepsi başka sistemlerin kendi sayılarıdır. Satır: { k, name, txt, bad 0-1, link }
  Hr.handover = function (s) {
    var e = s.econ, E = CW.Economy, L = CW.Loop, B = e.budget || { bal: 0, exp: {} }, g = Math.max(1, e.gdp * e.P), R = [], d = E.debtRatio(s), pc = function (v, k) { return CW.ek('%' + CW.fmt(v * 100), k); }, n = L.net(s), O = E.oilRisk(s);
    R.push({ k: 'debt', name: 'Hazine ve borç', link: 'economy', bad: CW.clamp((d - 0.3) / 0.7 + Math.max(0, -B.bal / g - 0.02) * 8, 0, 1),
      txt: (e.domDebt > 0.5 ? 'İç borç ' + L.rub(e.domDebt) + ' (ekonominin ' + pc(d, 'si') + '), yılda ' + L.rub(B.exp.interest || 0) + ' faiz' : 'İç borç yok, kasada ' + L.rub(Math.max(0, n))) + '. Bütçe yılda ' + L.rub(Math.abs(B.bal)) + (B.bal < 0 ? ' açık' : ' fazla') + ' veriyor. Döviz rezervi ' + L.usd(e.reserves) + (e.extDebt > 0 ? ', dış borç ' + L.usd(e.extDebt) : '') + '.' + ((e.debtDrag || 0) >= 0.005 ? ' Borç, yatırıma gidecek paranın ' + pc(e.debtDrag, 'sini') + ' çekiyor.' : '') });
    var run = L.running(s).slice().sort(function (a, b) { return b.perR * b.left - a.perR * a.left; }), left = CW.sum(run, function (i) { return i.perR * i.left; }), P = CW.Plant.sum(s), S = L.split(s), ren = CW.sum(CW.Plant.rows(s), function (x) { return x.rest; }), big = S.rows.slice(0, 3);
    R.push({ k: 'plant', name: 'Yatırımlar', link: 'invest', bad: CW.clamp((P.n ? P.old / P.n : 0) * (P.poor ? 1.2 : 0.6) + S.temp / g * 4, 0, 1),
      txt: (big.length ? 'Sürenler: ' + big.map(function (x) { return x.name + ', bitiş ' + CW.dateStr(x.end); }).join('; ') + (S.rows.length > 3 ? ' ve ' + (S.rows.length - 3) + ' iş daha' : '') + '; yılda ' + L.rub(S.temp) + '.' : 'Süren büyük iş yok.') + (left > 0.05 ? ' Tesisler için ödenecek ' + L.rub(left) + ' kaldı.' : '') + (P.n ? ' Yurt dışında ' + P.n + ' tesis çalışıyor' + (P.old ? ', ' + P.old + ' tanesi eskidi' : '') + (P.rw ? ', ' + P.rw + ' tanesi yenileniyor (kalan ödeme ' + L.rub(ren) + ')' : '') + (P.poor && P.old ? '; bakanlık yenileyemiyor: ' + P.poor : '') + '.' : '') });
    var V = L.supply(s), dep = Object.keys(V).filter(function (k) { return V[k].dep; }).map(function (k) { return L.GOODS[k] + ' (' + CW.cname(s, V[k].dep) + ' ' + '%' + CW.fmt(V[k].from[0].sh * 100) + ')'; }), aid = B.exp.allies || 0, open = CW.Supply.view(s).map(function (v) { return v.name.toLocaleLowerCase('tr'); });
    R.push({ k: 'dep', say: O && O.share >= 0.6 ? 'oil' : 'dep', name: 'Bağımlılıklar', link: 'invest', bad: CW.clamp((O ? Math.max(0, O.share - 0.4) * 1.4 : 0) + dep.length * 0.1 + open.length * 0.25, 0, 1),
      txt: (O && O.share >= 0.3 ? 'İhracatın ' + pc(O.share, 'si') + ' enerji; petrol fiyatı yarıya inerse yılda ' + L.usd(O.loss) + ' kaybederiz. ' : '') + (dep.length ? 'Tek ülkeye bağlı mallar: ' + dep.join(', ') + '. ' : 'Hiçbir malda tek ülkeye bağlı değiliz. ') + (open.length ? 'Yetmeyen mal: ' + open.join(', ') + '. ' : '') + (aid > 0.05 ? 'Müttefikler yılda ' + L.rub(aid) + ' istiyor.' : '') });
    var W = s.wars.filter(function (w) { return w.active && ((B.warCost || 0) > 0 && CW.Military.suCost(s, w) > 0 || w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); });
    if (W.length) R.push({ k: 'war', name: 'Süren savaşlar', link: 'military', bad: CW.clamp(0.45 + (B.warCost || 0) / g * 10, 0, 1), txt: W.slice(0, 3).map(function (w) { return w.name; }).join(', ') + (W.length > 3 ? ' ve ' + (W.length - 3) + ' savaş daha' : '') + ((B.warCost || 0) > 0.05 ? '; yılda ' + L.rub(B.warCost) : '') + '.' });
    return R;
  };
  // Yeni liderin tepkisi: en ağır kalem, görüşüne göre okunur (0 disiplin ve güç, 1 reform). Yalnız görüştür; yasa, bütçe ya da ilişki değiştirmez.
  var SAYS = {
    debt: ['Önce hesabı kapatacağız: herkes payına düşen fedakârlığı yapacak.', 'Borcu kemer sıkarak değil, daha verimli bir ekonomiyle eriteceğiz.'],
    plant: ['Başlanan her iş bitecek; yarım inşaat bırakmayacağız.', 'Yeni iş açmadan önce eldekilerin ne kazandırdığına bakacağız.'],
    oil: ['Petrol gelirini har vurup harman savurmayacağız; kötü güne rezerv ayıracağız.', 'Petrole yaslanan ülke kendi kararını veremez; sanayimiz dünyaya mal satmalı.'],
    dep: ['Kaderimizi başkasının madenine bağlayamayız; kendi kaynağımızı açacağız.', 'Tek satıcıya bağlı kalmayacağız; daha çok ülkeyle ticaret yapacağız.'],
    war: ['Başladığımız yerde geri çekilen taraf olmayacağız.', 'Bu savaşların bedelini halka açıkça anlatmak zorundayız.'],
    ok: ['Sağlam bir ülke devraldık. Görevimiz onu korumak.', 'Sağlam bir ülke devraldık. Şimdi değişim için elimiz rahat.']
  };
  Hr.says = function (s, c, R) { var t = R.slice().sort(function (a, b) { return b.bad - a.bad; })[0], k = t && t.bad >= T().worry ? t.k : 'ok'; return { k: k, txt: SAYS[t && k === t.k && t.say || k][(c.reform || 0) >= T().open ? 1 : 0], why: CW.DATA.factions[c.faction].name + (k === 'ok' ? '' : '; en çok "' + t.name.toLocaleLowerCase('tr') + '" için kaygılı') }; };
  Hr.seen = function (s) { delete s.devir; };
  var hw = function (s) { var h = s.her; return h ? h.w * Math.pow(0.5, (s.t - h.t) / T().half) : 0; };
  // Çizgi hesabına giren kalemler (Line.parts). XX. Kongre'nin kendi kalemi vardır; burada ikinci kez sayılmaz.
  Hr.push = function (s) {
    var h = s.her, w = hw(s), t = T(); if (!h || w < 0.05 || h.x20) return [];
    if (h.st === 'keep') return [[h.from, 'yeni lider çizgiyi sürdürüyor', t.keep * w]];
    return h.st === 'fix' ? [[h.to, 'yeni liderin düzeltme isteği', t.fix * w], [h.from, 'yeni liderin düzeltme isteği', -t.fix * 0.5 * w]] : [[h.to, 'yeni lider önceki çizgiyi reddetti', t.reject * w], [h.from, 'önceki çizginin reddi', -t.reject * w]];
  };
  // Müttefikler çizgi değişimini kendi çizgilerine göre karşılar
  Hr.reactions = function (s, from, to) { var o = { up: [], down: [] }; Ln.allies(s).forEach(function (id) { var lt = Ln.of(s, id), d = Ln.FIT[to][lt] - Ln.FIT[from][lt]; if (Math.abs(d) >= 1) o[d > 0 ? 'up' : 'down'].push([id, d]); }); return o; };
  Hr.react = function (s, from, to, m, skip) {
    var R = Hr.reactions(s, from, to); R.up.concat(R.down).forEach(function (x) { if (skip && skip.indexOf(x[0]) >= 0) return;
      CW.remember(s, x[0], 'SU', x[1] > 0 ? 'visit' : 'snub', CW.round(x[1] * 2 * m, 1), x[1] > 0 ? 'Moskova\'nın yeni liderinin çizgisi' : 'Moskova\'nın önceki çizgiyi reddetmesi'); if (s.sats && s.sats[x[0]] && CW.Powers.isSat(s, x[0])) s.sats[x[0]].mood = CW.clamp(s.sats[x[0]].mood + x[1] * 1.5 * m, 0, 100); });
    return R;
  };
  // Tutuma uyan, sıradaki en çok desteklenen yasa adımı (yasa kendiliğinden değişmez; yalnız öneri)
  var LAWS = { stalin: [['security', 0], ['press', 0], ['leadership', 2]], kolektif: [['leadership', 0], ['security', 1]], teknokrat: [['planning', 2], ['prices', 1], ['foreigntrade', 2], ['agri', 2]], reformist: [['press', 4], ['participation', 3], ['security', 3], ['rights', 2]] };
  Hr.nextLaw = function (s, to) { return LAWS[to].filter(function (x) { return s.laws[x[0]] !== x[1] && !s.pendingLaws.some(function (p) { return p.law === x[0]; }); }).map(function (x) { var n = s.laws[x[0]] + Math.sign(x[1] - s.laws[x[0]]); return { law: x[0], to: n, sup: CW.Politics.lawSupport(s, x[0], n).total }; }).sort(function (a, b) { return b.sup - a.sup; })[0] || null; };
  // XX. Kongre ile bağ: 1 kapıyı açar (Stalinist çizgiyi reddeden lider), -1 kapatır (sürdüren), 0 etkisiz
  Hr.x20 = function (s) { var h = s.her; return h && h.from === 'stalin' && !h.x20 ? (h.st === 'keep' ? -1 : h.st === 'reject' ? 1 : 0) : 0; };
  Hr.onX20 = function (s, i) { // 0 açıkladı, 1 genel eleştiri, 2 savundu
    var c = CW.leader(s), st = ['reject', 'fix', 'keep'][i], to = i === 2 ? 'stalin' : i === 1 ? 'kolektif' : 'reformist'; s.her = { t: s.t, id: c.id, from: 'stalin', to: to, st: st, w: 1, prev: 'Stalin', why: 'XX. Kongre kararı', x20: 1 };
    if (i < 2) Hr.react(s, 'stalin', to, i ? 0.3 : 0.6, ['CHN', 'ALB']); // Çin ve Arnavutluk'un tepkisi kongre kararının kendi etkisindedir
  };
  var names = function (s, L) { return L.slice(0, 3).map(function (x) { return s.countries[x[0]].name; }).join(', ') + (L.length > 3 ? ' ve ' + (L.length - 3) + ' ülke daha' : ''); };
  CW.Events.DEFS.legacy = {
    id: 'legacy', title: 'Önceki dönemin mirası', cat: 'politics', critical: false, defIdx: 1,
    text: function (s) {
      var h = s.her || {}, c = s.chars[h.id] || CW.leader(s), R = Hr.reactions(s, h.from, h.to);
      return c.name + ' ilk Merkez Komitesi toplantısında ' + (h.st === 'reject' ? h.prev + ' döneminin ' + LINE[h.from] + ' çizgisini açıkça reddetti' : h.prev + ' döneminin ' + LINE[h.from] + ' çizgisinde düzeltme istedi') + ' ve ' + LINE[h.to] + ' bir yön gösterdi. Neden: ' + h.why + '. Yasalar olduğu gibi duruyor; bu tutumun neye dönüşeceği kararınıza bağlı.' + (R.down.length ? ' Kaygılı müttefikler: ' + names(s, R.down) + '.' : '') + (R.up.length ? ' Olumlu bakanlar: ' + names(s, R.up) + '.' : '');
    },
    opts: function (s) {
      var h = s.her || { from: 'kolektif', to: 'teknokrat', st: 'fix' }, L = Hr.nextLaw(s, h.to), P = CW.DATA.laws, big = h.st === 'reject', m = big ? 1 : 0.5;
      var side = function (s2, a, b) { var x = {}; Ln.FAC[h.from].forEach(function (f) { x[f] = a; }); Ln.FAC[h.to].forEach(function (f) { x[f] = (x[f] || 0) + b; }); shock(s2, x); };
      var facs = function (k) { return Ln.FAC[k].map(function (f) { return CW.DATA.factions[f].name; }).join(' ve '); };
      return [
        { t: 'Tutumu yasaya dök' + (L ? ': ' + P[L.law].levels[L.to] : ''), ok: function (s2) { var q = Hr.nextLaw(s2, h.to); return !q ? 'Bu yönde atılacak yasal adım kalmadı' : q.sup < 0.45 ? 'Merkez Komitesi desteği yetersiz (%' + CW.fmt(q.sup * 100) + ')' : null; }, now: (L ? P[L.law].name + ' için öneri Merkez Komitesi\'ne gider. ' : '') + facs(h.to) + ' destekler; ' + facs(h.from) + ' karşı çıkar.', later: 'Çizgi ' + LINE[h.to] + ' yöne daha hızlı kayar; müttefikler kendi çizgilerine göre tepki verir.',
          eff: function (s2) { var q = Hr.nextLaw(s2, h.to), r = q && CW.Politics.proposeLaw(s2, q.law, q.to, false); if (s2.her) s2.her.w = r && r.ok ? 1.3 : 1; side(s2, -8 * m, 6 * m); Hr.react(s2, h.from, h.to, m); CW.hist(s2, CW.leader(s2).name + ' yeni yönü yasaya taşıdı.', 2, 'politics'); } },
        { t: 'Konuşmalarda kalsın: yön değişti, yasalar beklesin', now: 'Yasalar değişmez; ' + facs(h.from) + ' rahatsız olur.', later: 'Çizgi yavaşça ' + LINE[h.to] + ' yöne kayar; müttefikler tutumu ciddiye alır.', eff: function (s2) { side(s2, -5 * m, 3 * m); Hr.react(s2, h.from, h.to, m * 0.7); CW.hist(s2, CW.leader(s2).name + (big ? ' önceki çizgiyi reddetti; yasalar şimdilik aynı.' : ' önceki çizgide düzeltme istedi; yasalar şimdilik aynı.'), 2, 'politics'); } },
        { t: 'Geri adım at: süreklilik vurgula', now: 'Liderlik gücü −' + (big ? 5 : 2) + '; ' + facs(h.from) + ' yatışır, ' + facs(h.to) + ' hayal kırıklığı yaşar.', later: 'Çizgi büyük ölçüde yerinde kalır; müttefikler tepki vermez.', eff: function (s2) { if (s2.her) s2.her.w = 0.25; s2.power = Math.max(0, s2.power - (big ? 5 : 2)); side(s2, 4 * m, -5 * m); CW.hist(s2, CW.leader(s2).name + ' önceki çizginin sürdüğünü açıkladı.', 2, 'politics'); } }
      ];
    }
  };
  Hr.month = function (s) {
    var h = s.her; if (!h || !h.wait || s.t <= h.t) return; if (h.id !== s.leaderId) { delete h.wait; return; }
    if (s.decisions.some(function (d) { return d.critical; }) || s.crisis && s.crisis.wait || CW.Events.busy(s) && s.t - h.t < 9) return; delete h.wait; // yoğun yılda bekler, dokuz ayı geçmez
    if (h.from === 'stalin' && h.st === 'reject' && CW.year(s.t) >= 1955 && s.events.last_destalin === undefined) { CW.Events.fire(s, 'destalin', {}); return; }
    CW.Events.fire(s, 'legacy', {});
  };
})();
