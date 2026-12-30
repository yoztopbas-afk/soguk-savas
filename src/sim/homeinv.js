// V0.11.3: somut iç yatırım (CW.HomeInv). Yurt içi yatırımın yeri, isteyeni ve karşı çıkanı bellidir; tesis raf çeşidini ve bölgenin durumunu değiştirir.
// Hesabın kendisi CW.Loop'tadır (bedel, süre, verim); burada yer seçimi, bölge etkisi ve bakanların önerileri vardır. İki yılda en çok bir dosya, en çok üç öneri.
// Katsayılar CW.TUNE.home. Yer ve öneri seçimi rastgelelik kullanmaz. Durum: s.loop.inv[i].r (bölge), .sz (büyüklük); s.homeT (son dosya).
(function () {
  'use strict';
  var HI = CW.HomeInv = {}, L = CW.Loop, E = CW.Economy, low = function (t) { return t.toLocaleLowerCase('tr'); };
  var T = function () { return CW.TUNE.home; };
  var CAP = { R_MOS: 'Moskova', R_LEN: 'Leningrad', R_NOR: 'Arhangelsk', R_VOL: 'Kuybişev', R_SOU: 'Rostov', R_URA: 'Sverdlovsk', R_WSB: 'Novosibirsk', R_ESB: 'İrkutsk', R_FEA: 'Vladivostok', KFS: 'Petrozavodsk', UKR: 'Kiev', BLR: 'Minsk', EST: 'Tallinn', LVA: 'Riga', LTU: 'Vilnius', MDA: 'Kişinev', GEO: 'Tiflis', ARM: 'Erivan', AZE: 'Bakü', KAZ: 'Alma-Ata', UZB: 'Taşkent', TKM: 'Aşkabat', KGZ: 'Frunze', TJK: 'Stalinabad' };
  // Coğrafyaya bağlı işler yalnız buralarda yapılır; değer: uygunluk
  var ONLY = { oilfield: { AZE: 0.9, R_VOL: 1, R_WSB: 0.7, TKM: 0.6, R_NOR: 0.5 }, mining: { R_ESB: 1, KAZ: 0.9, R_URA: 0.9 }, irrig: { UZB: 1, KAZ: 0.9, R_SOU: 0.9, UKR: 0.8, TKM: 0.7 }, umine: { KAZ: 1, UZB: 0.7 }, coal: { R_SOU: 1, R_WSB: 1, UKR: 0.9, KAZ: 0.7 } };
  var FAR = { R_WSB: 1, R_ESB: 1, R_FEA: 1, R_NOR: 1, KAZ: 1 };
  var NM = { R_MOS: 'Moskova', R_LEN: 'Leningrad', R_NOR: 'Kuzey Rusya', R_SOU: 'Güney Rusya', KFS: 'Karelya' };
  HI.short = function (r) { return NM[r.id] || r.name.replace(/ SSC$/, '').replace(/^RSFSR — /, '').replace(/ \(.*\)$/, ''); };
  HI.place = function (s, rid) { var r = s.reps[rid]; return r ? HI.short(r) : ''; };
  HI.capital = function (rid) { return CAP[rid] || null; };
  var reps = function (s) { return Object.values(s.reps).filter(function (r) { return r.status === 'member' && !r.econ; }); };
  HI.ok = function (s, rid) { var r = s.reps[rid]; return !!r && r.status === 'member' && !r.econ; };
  HI.big = function (k) { return k === 'mining' || k === 'coal' ? 2 : 1; }; // maden büyük kurulur: küçüğü eksiği kapatmaz
  // Tesisin büyüklüğü bölgeye göredir: küçük cumhuriyete küçük fabrika kurulur
  HI.size = function (s, rid) { var r = s.reps[rid]; return r ? CW.round(CW.clamp(T().sizeMin + r.pop / T().sizePop, T().sizeMin, 1), 2) : 1; };
  HI.at = function (s, rid) { return L.list(s).filter(function (i) { return i.r === rid && !i.id && i.st !== 'gone'; }); };
  var avgW = function (s) { var A = reps(s), p = CW.sum(A, function (r) { return r.pop; }) || 1; return CW.sum(A, function (r) { return r.wealth * r.pop; }) / p; };
  // Bölgenin bu işe uygunluğu 0–1,5; son on yılda aynı bölgeye yapılan yatırım azaltır
  HI.fit = function (s, k, r) {
    var v; if (ONLY[k]) { v = ONLY[k][r.id]; if (!v) return 0; if (k === 'oilfield' && r.id === 'R_WSB' && CW.year(s.t) >= 1960) v = 1.3; }
    else if (k === 'tool') v = 0.3 + Math.min(0.5, (r.w.heavy || 0) * 3) + r.wealth * 0.5; else if (k === 'chem') v = 0.35 + Math.min(0.4, ((r.w.heavy || 0) + (r.w.energy || 0)) * 2) + r.wealth * 0.3; else if (k === 'auto') v = 0.3 + r.wealth * 0.6 + Math.min(0.4, r.pop / 50);
    else if (k === 'elec') v = r.wealth * 1.7; else if (k === 'factory') v = 0.5 + r.wealth * 0.5 + Math.min(0.3, r.pop / 60);
    else if (k === 'housing') v = 0.4 + (50 - r.sat) / 40 + Math.min(0.4, r.pop / 50); else if (k === 'rail') v = 0.5 + (0.6 - r.wealth) + (FAR[r.id] ? 0.4 : 0); else v = 0.5;
    var n = HI.at(s, r.id).filter(function (i) { return s.t - i.t < 120; }).length; return CW.clamp(v, 0.05, 1.5) * Math.pow(T().again, n);
  };
  HI.site = function (s, k, not) { var b = null, m = 0; reps(s).forEach(function (r) { if (not && not[r.id]) return; var v = HI.fit(s, k, r); if (v > m + 1e-9) { m = v; b = r.id; } }); return b; };

  // ---------- Kim ister, kim karşı çıkar ----------
  var SIDE = {
    factory: { yes: ['reform', 'nat'], no: ['hard', 'mil'] }, housing: { yes: ['reform', 'appar'], no: ['mil'] }, elec: { yes: ['techno', 'reform'], no: ['hard'] }, rail: { yes: ['mil', 'appar'], no: [] },
    oilfield: { yes: ['techno', 'appar'], no: [] }, mining: { yes: ['hard', 'mil'], no: ['reform'] }, irrig: { yes: ['appar', 'nat'], no: ['mil'] }, umine: { yes: ['mil', 'techno'], no: ['reform'] }, coal: { yes: ['hard', 'appar'], no: ['reform'] },
    tool: { yes: ['hard', 'techno'], no: ['reform'] }, chem: { yes: ['techno', 'appar'], no: ['nat'] }, auto: { yes: ['reform', 'techno'], no: ['hard', 'mil'] }
  };
  var FN = { hard: 'sertlik yanlıları', mil: 'ordu', reform: 'reformcular', nat: 'cumhuriyet kadroları', appar: 'parti aygıtı', techno: 'teknokratlar' };
  HI.sides = function (k) { var x = SIDE[k] || { yes: [], no: [] }, f = function (A) { return A.map(function (y) { return FN[y]; }); }; return { yes: f(x.yes), no: f(x.no) }; };
  // Dışarıdan işçi getiren büyük fabrika, ulusal kimliği güçlü ve özerkliği dar cumhuriyette tepki doğurur
  HI.migr = function (s, k, r) { return ['factory', 'elec', 'mining', 'tool', 'chem', 'auto'].indexOf(k) >= 0 && !/^R_/.test(r.id) && r.nat > T().migNat && !r.autonomy; };
  HI.local = function (s, k, rid) {
    var r = s.reps[rid], t = T(), w = k === 'housing' ? t.wealth * 1.4 : k === 'rail' || k === 'auto' ? t.wealth * 1.2 : t.wealth, m = HI.migr(s, k, r), nat = /^R_/.test(rid) ? 0 : m ? t.natUp : -t.natDown; return { wealth: w, trust: t.trust, nat: nat, migr: m };
  };
  HI.localTxt = function (s, k, rid) { var x = HI.local(s, k, rid), n = HI.place(s, rid); return CW.ek(n, 'de') + ' refah +' + CW.fmt(x.wealth * 100, 1) + ', merkeze güven +' + CW.fmt(x.trust) + (x.nat ? ', ulusal hareket ' + CW.sgn(x.nat, 0) : '') + (x.migr ? ' (dışarıdan işçi gelir; özerklik verilirse tepki doğmaz)' : ''); };
  // Çalışan elektronik, otomobil ve tüketim malı tesisleri raflardaki çeşit eksiğini azaltır (fiyat ve planlama reformunun yerini tutmaz)
  HI.varCut = function (s) { var t = T(); return Math.min(t.varMax, CW.sum(L.list(s), function (i) { return i.st === 'on' && !i.id && (i.k === 'elec' || i.k === 'factory' || i.k === 'auto') ? t.vary * (i.sz || 1) * i.q * Math.exp(-0.04 * (s.t - i.on) / 12) : 0; })); };

  // ---------- Loop'un çağırdığı adımlar ----------
  HI.begun = function (s, i) { var x = SIDE[i.k], o = {}, r = s.reps[i.r]; if (r) r.trust = Math.min(100, r.trust + 1); if (!x || !i.ofr) return; x.yes.forEach(function (f) { o[f] = T().shock; }); x.no.forEach(function (f) { o[f] = -T().shock; }); CW.Politics.factionShock(s, o); };
  HI.stopped = function (s, i) { var r = s.reps[i.r]; if (r && r.status === 'member') r.trust = Math.max(0, r.trust - T().stop); };
  HI.done = function (s, i) { // yalnız gerçek oyunda ve tahminde aynı: bölgenin refahı memnuniyetini etkiler
    var r = s.reps[i.r]; if (!r || r.status !== 'member') return ''; var x = HI.local(s, i.k, i.r), q = CW.clamp(i.q, 0.3, 1.3);
    r.wealth = CW.clamp(r.wealth + x.wealth * q, 0.05, 1.5); r.trust = Math.min(100, r.trust + x.trust * q); if (x.nat) r.nat = CW.clamp(r.nat + x.nat, 0, 100); return HI.localTxt(s, i.k, i.r) + '.';
  };

  // ---------- Bakanların önerileri ----------
  var head = function (s, k) { var h = CW.Ministers && CW.Ministers.head ? CW.Ministers.head(s, k) : s.chars[(s.inst[k] || {}).head]; return h ? h.name : null; };
  // Bugünkü ihtiyaç 0–1: hangi iş neden gerekli
  HI.need = function (s, k) {
    var e = s.econ, P = e.shortParts || {}, V = CW.Supply ? CW.Supply.view(s) : [], g = function (x) { var z = V.filter(function (v) { return v.k === x; })[0]; return z ? z.g : 0; }, c = function (v) { return CW.clamp(v, 0, 1); };
    if (k === 'oilfield') return [c(0.15 + (1.04 - (e.energyBal || 1)) * 6 + (e.reserves < 1500 ? 0.2 : 0)), (e.energyBal || 1) < 1.02 ? 'enerji yetmiyor' : 'ihracat ve döviz için'];
    if (k === 'irrig') return [c((1.03 - e.foodBal) * 8 + g('grain') * 2), 'tahıl üretimi ihtiyacı zor karşılıyor'];
    if (k === 'mining') return [c(g('metal') * 12), 'metal yetmiyor: inşaatlar ve sanayi yavaşlıyor'];
    if (k === 'coal') return [c(g('iron') * 12), 'kömür ve demir yetmiyor: ağır sanayi yavaşlıyor'];
    if (k === 'umine') return [c(g('uran') * 2), 'uranyum yetmiyor'];
    if (k === 'elec') return [c(0.2 + (P.variety || 0) * 5), 'raflarda çeşit ve kaliteli mal eksik'];
    if (k === 'tool') return [c(0.1 + (s.sci.us.industry - s.sci.lvl.industry) * 0.08 + (0.045 - e.growth) * 2), 'makineler eskiyor, sanayi verimi geride'];
    if (k === 'chem') return [c(0.1 + (1.03 - e.foodBal) * 6 + (P.variety || 0) * 1.5), 'tarlalar gübre, dükkânlar plastik ve deterjan bekliyor'];
    if (k === 'auto') return [c((P.variety || 0) * 4.5 + (e.ls - 1.1) * 0.15), 'halk otomobil istiyor, raflarda çeşit az'];
    if (k === 'factory') return [c(0.1 + ((P.money || 0) + (P.goods || 0)) * 5 + (P.variety || 0) * 2), (P.money || 0) > 0.02 ? 'halkın parasına karşılık mal az' : 'raflara daha çok mal gerekiyor'];
    if (k === 'housing') return [c(0.2 + (55 - s.satisfaction) / 40), 'konut yetersiz, memnuniyet düşük'];
    return [c(0.3 + (0.04 - e.growth) * 3), 'taşıma büyümeyi sınırlıyor'];
  };
  var trouble = function (s, r) { return (50 - r.sat) / 25 + r.nat / 70 + (50 - r.trust) / 50 + (avgW(s) - r.wealth) * 3; };
  // En çok üç öneri: Gosplan (en büyük ihtiyaç), Parti Sekreterliği (en sorunlu bölge), Bilimler Akademisi ya da bir cumhuriyet. İş türü ve bölge yinelenmez.
  HI.offers = function (s) {
    var K = L.options(s).filter(function (k) { return !L.running(s).some(function (i) { return !i.id && i.k === k; }) && !(CW.Supply && CW.Supply.pending && ['mining', 'coal', 'irrig', 'umine'].indexOf(k) >= 0 && HI.need(s, k)[0] <= 0.05); }), out = [], used = {}, at = {};
    var add = function (k, rid, who, why) { if (!k || !rid || used[k] || at[rid] || L.check(s, k, null, HI.big(k), rid)) return; used[k] = 1; at[rid] = 1; out.push({ k: k, r: rid, who: who, why: why }); };
    var rank = K.map(function (k) { return { k: k, v: HI.need(s, k)[0] * Math.pow(CW.TUNE.loop.same, L.same(s, k)) }; }).sort(function (a, b) { return b.v - a.v || (a.k < b.k ? -1 : 1); });
    if (rank[0]) add(rank[0].k, HI.site(s, rank[0].k), 'Gosplan' + (head(s, 'economy') ? ' (' + head(s, 'economy') + ')' : ''), HI.need(s, rank[0].k)[1]);
    var R = reps(s).filter(function (r) { return !at[r.id]; }).sort(function (a, b) { return trouble(s, b) * Math.pow(T().again, HI.at(s, b.id).length) - trouble(s, a) * Math.pow(T().again, HI.at(s, a.id).length) || (a.id < b.id ? -1 : 1); })[0];
    if (R) { var w = R.wealth < avgW(s) - 0.05 ? ['rail', 'housing', 'factory'] : R.nat > T().migNat ? ['elec', 'housing', 'factory'] : ['housing', 'factory', 'rail'], kk = w.filter(function (k) { return K.indexOf(k) >= 0 && !used[k]; })[0]; add(kk, R.id, 'Parti Sekreterliği' + (head(s, 'party') ? ' (' + head(s, 'party') + ')' : ''), R.wealth < avgW(s) - 0.05 ? 'bölge ötekilerden yoksul' : R.nat > T().migNat ? 'ulusal hareket güçleniyor' : 'bölgede memnuniyet düşük'); }
    rank.slice(1).forEach(function (x) { if (out.length >= 3 || used[x.k]) return; var rid = HI.site(s, x.k, at); if (rid) add(x.k, rid, x.k === 'elec' ? 'Bilimler Akademisi' : x.k === 'tool' ? 'Ağır sanayi müdürleri' : x.k === 'chem' ? 'Tarım yönetimi' : x.k === 'rail' || x.k === 'mining' ? 'Savunma Bakanlığı' : CAP[rid] && !/^R_/.test(rid) ? CAP[rid] + ' yönetimi' : 'Bölge parti örgütü', HI.need(s, x.k)[1]); });
    return out.slice(0, 3);
  };
  HI.view = function (s, o) {
    var q = L.quote(s, o.k, null, HI.big(o.k), o.r), y = q.rub / q.months * 12 * (CW.Supply ? CW.Supply.pace(s, o.k) : 1), sd = HI.sides(o.k), c = CAP[o.r], loc = c && !/^R_/.test(o.r) ? c : null;
    return { q: q, year: y, title: CW.ek(HI.place(s, o.r), 'de') + ' ' + low(L.HOME[o.k].name), who: o.who ? o.who + (loc && o.who.indexOf(loc) < 0 ? ' ve ' + loc : '') + ' istiyor: ' + o.why : '', yes: sd.yes, no: sd.no, sides: 'Destekleyen: ' + (sd.yes.join(', ') || 'yok') + '. Karşı çıkan: ' + (sd.no.join(', ') || 'yok') + '.', local: HI.localTxt(s, o.k, o.r), end: s.t + (CW.Supply ? CW.Supply.eta(s, q.months, false, o.k) : q.months) };
  };
  HI.start = function (s, o) { return L.start(s, o.k, null, HI.big(o.k), o.r, 1); };
  // Bakanlığın kendi seçimi: bütçe kaldırıyorsa ilk öneri, kaldırmıyorsa hiçbiri
  HI.pick = function (s, A) { var e = s.econ, g = e.gdp * e.P; return A.filter(function (o) { return !L.check(s, o.k, null, HI.big(o.k), o.r); }).filter(function (o) { return (e.budget.bal || 0) - HI.view(s, o).year >= T().minBal * g && (e.domDebt || 0) < T().maxDebt * g; })[0] || null; };
  HI.month = function (s) {
    L.list(s).forEach(function (i) { if (i.r && !i.id && (i.st === 'on' || i.st === 'build') && !HI.ok(s, i.r)) L.gone(s, i, 'bölge Birlikten ayrıldı'); });
    if (s.homeT === undefined) s.homeT = s.t - T().gap + T().first; if (s.t - s.homeT < T().gap || s.crisis || s.decisions.some(function (d) { return d.ev === 'home_offer'; })) return;
    var A = HI.offers(s); if (!A.length) return; s.homeT = s.t; CW.Events.queue(s, 'home_offer', { items: A });
  };
  var items = function (s, x) { return (x.items || []).filter(function (o) { return HI.ok(s, o.r) && L.HOME[o.k]; }); };
  CW.Events.DEFS.home_offer = { id: 'home_offer', cat: 'economy', critical: false, repeat: true, calm: true, defIdx: 0, title: 'Bakanların yatırım önerileri', cond: function () { return false; },
    text: function (s, x) { var A = items(s, x); return A.length ? A.map(function (o) { var v = HI.view(s, o); return v.title.charAt(0).toLocaleUpperCase('tr') + v.title.slice(1) + '. ' + v.who + '.'; }).join(' ') : 'Önerilerin geçerliliği kalmadı.'; },
    opts: function (s, x) {
      var A = items(s, x), p = HI.pick(s, A), run = function (L2) { return function (s2) { var ok = []; L2.forEach(function (o) { var r = HI.start(s2, o); if (r.ok) ok.push(HI.view(s2, o).title); }); return ok; }; };
      var O = [{ t: 'Bakanlığa bırak' + (p ? ': ' + HI.view(s, p).title : ''), now: p ? 'Yılda ' + L.rub(HI.view(s, p).year) + ' harcanır. Kazandırır: ' + HI.view(s, p).q.gives + '.' : 'Bütçe bugün yeni yatırım kaldırmıyor, bakanlık bu dönem başlatmaz.', eff: function (s2) { if (p) run([p])(s2); } }];
      A.forEach(function (o) { var v = HI.view(s, o); O.push({ t: v.title.charAt(0).toLocaleUpperCase('tr') + v.title.slice(1) + ' (yılda ' + L.rub(v.year) + ', bitiş ' + CW.dateStr(v.end) + ')', ok: function (s2) { return L.check(s2, o.k, null, HI.big(o.k), o.r); }, now: 'Kazandırır: ' + v.q.gives + '.', later: v.local + '.', eff: function (s2) { run([o])(s2); } }); });
      if (A.length > 1) O.push({ t: (A.length === 2 ? 'İkisini' : 'Üçünü') + ' de başlat (yılda ' + L.rub(CW.sum(A, function (o) { return HI.view(s, o).year; })) + ')', now: 'Aynı anda çok inşaat yeni yatırımı pahalılaştırır.', eff: function (s2) { run(A)(s2); } });
      O.push({ t: 'Bu dönem yatırım yapma', now: 'Para harcanmaz.', later: 'Öneriler Yatırımlar sekmesinde durur; bakanlar iki yıl sonra yeniden sorar.', eff: function () { } }); return O;
    } };
})();
