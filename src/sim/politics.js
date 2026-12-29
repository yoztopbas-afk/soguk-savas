// İç siyaset: hizipler, yasalar, rejim, liderler, kurumlar, cumhuriyetler, memnuniyet ve kontrol.
(function () {
  'use strict';
  var D = CW.DATA;
  var Po = CW.Politics = {};

  Po.regime = function (s) {
    var L = s.laws, p = s.power;
    if (L.participation >= 3) return L.planning >= 2 ? 'Çok partili demokrasi (karma ekonomi)' : 'Çok partili sosyalist demokrasi';
    if (L.participation === 2 && L.press >= 3) return 'Demokratik sosyalizm';
    if (L.security === 0 && L.leadership === 2 && L.press === 0) return 'Stalinist yönetim';
    if (L.leadership === 2 && p >= 65) return L.press >= 2 ? 'Popülist tek adam rejimi' : 'Tek adam rejimi';
    if (L.press >= 2 || L.security >= 2 || L.planning >= 1) {
      var tags = []; if (L.planning >= 2) tags.push('piyasa'); if (L.press >= 3) tags.push('açıklık'); if (L.federal >= 2) tags.push('federatif');
      return 'Reformist sosyalizm' + (tags.length ? ' (' + tags.join(', ') + ')' : '');
    }
    if (L.leadership === 0 && p < 50) return (s.t - (s.flags.lastLaw !== undefined ? s.flags.lastLaw : s.flags.lastReform || 0)) > 120 ? 'Bürokratik yönetim' : 'Kolektif parti yönetimi';
    if (L.leadership === 1) return 'Genel sekreter merkezli parti yönetimi';
    if (L.leadership === 0) return 'Kolektif liderlik (güçlü birinci sekreter)';
    return 'Karma sistem';
  };
  Po.suIdeo = function (s) { // dış dünyanın gözünde SSCB'nin ideolojik konumu (+1 ortodoks komünist)
    var L = s.laws; return CW.clamp(1 - 0.08 * L.planning - 0.06 * L.ownership - 0.06 * L.participation - 0.04 * L.press, 0.2, 1);
  };
  Po.lawSupport = function (s, law, to) {
    var cur = s.laws[law], dir = Math.sign(to - cur), tot = 0, detail = {};
    Object.keys(s.factions).forEach(function (f) {
      var pref = (D.factions[f].pref[law] || 0) * dir;
      var sup = CW.sig(pref * 1.4 + (s.factions[f].app - 50) / 22);
      detail[f] = sup; tot += s.factions[f].str * sup;
    });
    var bl = CW.Alliance ? CW.Alliance.lawBloc(s, law, to) : { v: 0, by: [] }; // V0.10: Prezidyum ittifakları blok hâlinde oy verir
    return { total: CW.clamp(tot + bl.v, 0, 1), raw: tot, detail: detail, bloc: bl };
  };
  // V0.2: Yasalar soyut puanla değil, Merkez Komitesi desteği, hizip tepkisi ve uygulama kapasitesiyle sınırlanır.
  // lawCost artık yalnızca "tartışma yükü" göstergesidir (hiziplerin ne kadar sarsılacağı); harcanan bir kaynak değildir.
  Po.lawCost = function (s, law, to) {
    var d = D.laws[law], steps = Math.abs(to - s.laws[law]);
    return Math.round(d.cost * (1 + 0.4 * (steps - 1)));
  };
  // Karşı çıkan hizipler öfkelenir, destekleyenler memnun olur. Çok sayıda tartışmalı reform parti desteğini aşındırır.
  Po.controversy = function (s, detail, weight, forced) {
    var m = {};
    Object.keys(detail).forEach(function (f) { var v = (detail[f] - 0.5) * 10 * weight; if (forced && detail[f] < 0.5) v -= 6; m[f] = CW.round(v, 1); });
    Po.factionShock(s, m);
    s.flags.recentReforms = (s.flags.recentReforms || []).filter(function (t) { return s.t - t < 12; }); s.flags.recentReforms.push(s.t);
    if (s.flags.recentReforms.length > 3) Po.factionShock(s, { appar: -2 * (s.flags.recentReforms.length - 3), hard: -1 });
    return m;
  };
  Po.proposeLaw = function (s, law, to, force) {
    var d = D.laws[law]; to = +to;
    if (!d || isNaN(to) || to < 0 || to >= d.levels.length) return CW.fail('Geçersiz yasa düzeyi');
    if (to === s.laws[law]) return CW.fail('Yasa zaten bu düzeyde');
    if (Math.abs(to - s.laws[law]) > 1) return CW.fail('Yasalar tek adımda bir düzey değişir; büyük dönüşümler için reform paketlerini kullanın');
    if (s.pendingLaws.some(function (p) { return p.law === law; })) return CW.fail('Bu alanda bekleyen bir düzenleme var');
    var sup = Po.lawSupport(s, law, to);
    if (sup.total < 0.45 && !force) return CW.fail('Merkez Komitesi desteği yetersiz (%' + CW.fmt(sup.total * 100) + '). ' + (sup.raw >= 0.45 && sup.bloc.by.length ? CW.Alliance.blocName(s, sup.bloc.by[0]) + ' karşı oy verdiği için çoğunluk sağlanamadı. ' : '') + 'Hizipleri ikna edin ya da liderlik gücünüzle dayatın.');
    if (force && s.power < 55) return CW.fail('Dayatmak için liderlik gücü en az 55 olmalı (şu an ' + CW.fmt(s.power) + ')');
    if (CW.Alliance) CW.Alliance.onLaw(s, law, to);
    s.pendingLaws.push({ law: law, to: to, left: d.months, total: d.months, forced: !!force });
    Po.controversy(s, sup.detail, Po.lawCost(s, law, to) / 10, !!force);
    if (force) { s.power = Math.max(0, s.power - 3); }
    return CW.ok(d.name + ': "' + d.levels[to] + '" düzenlemesi ' + (force ? 'dayatıldı' : 'Merkez Komitesi\'nden geçti') + '; ' + d.months + ' ayda uygulanacak' + (CW.Cap.speed(s) < 1 ? ' (' + CW.Cap.why(s) + ': süre uzayabilir)' : '') + '.');
  };
  // V0.11.3: uygulanmakta olan düzenlemeyi geri çekmek. Paket bir bütündür, birlikte düşer. Bedel: yasayı isteyenler kazanımlarını fazlasıyla geri verir ve kırılır, istemeden destekleyenler yalnız eski hâline döner, karşı çıkanlar yarı yatışır; böylece öner–geri çek döngüsü kazandırmaz.
  Po.withdrawInfo = function (s, law) {
    var p = s.pendingLaws.filter(function (x) { return x.law === law; })[0]; if (!p) return null;
    var L = p.pkg ? s.pendingLaws.filter(function (x) { return x.pkg === p.pkg; }) : [p], m = {}, T = CW.TUNE.lawBack;
    L.forEach(function (x) { var det = Po.lawSupport(s, x.law, x.to).detail, w = Po.lawCost(s, x.law, x.to) / 10; Object.keys(det).forEach(function (f) { var v = (det[f] - 0.5) * 10 * w; m[f] = (m[f] || 0) - v * (v > 0 ? ((D.factions[f].pref[x.law] || 0) * Math.sign(x.to - s.laws[x.law]) > 0 ? T.lose : 1) : T.calm) / L.length; }); });
    Object.keys(m).forEach(function (f) { m[f] = CW.round(m[f], 1); });
    var want = function (f) { return CW.sum(L, function (x) { return (D.factions[f].pref[x.law] || 0) * Math.sign(x.to - s.laws[x.law]); }) > 0; };
    return { laws: L, m: m, power: T.power, angry: Object.keys(m).filter(function (f) { return m[f] <= -1 && want(f); }).sort(function (a, b) { return m[a] - m[b]; }).map(function (f) { return D.factions[f].name; }) };
  };
  Po.withdrawLaw = function (s, law) {
    var w = Po.withdrawInfo(s, law); if (!w) return CW.fail('Bu alanda uygulanan bir düzenleme yok');
    var nm = w.laws.map(function (x) { return D.laws[x.law].name + ' ("' + D.laws[x.law].levels[x.to] + '")'; }).join(', ');
    s.pendingLaws = s.pendingLaws.filter(function (x) { return w.laws.indexOf(x) < 0; });
    if (CW.Alliance) w.laws.forEach(function (x) { CW.Alliance.onLaw(s, x.law, x.to, true); });
    Po.factionShock(s, w.m); s.power = Math.max(0, s.power - w.power);
    CW.hist(s, 'Düzenleme yürürlüğe girmeden geri çekildi: ' + nm + '.', 2, 'politics');
    return CW.ok('Geri çekildi: ' + nm + '. Eski düzen sürüyor.');
  };
  Po.packageInfo = function (s, pid) {
    var p = D.packages.filter(function (x) { return x.id === pid; })[0]; if (!p) return null;
    var changes = [], cost = 0, sup = 0, n = 0, months = 0;
    Object.keys(p.laws).forEach(function (law) {
      var to = p.laws[law], cur = s.laws[law];
      if (to === cur) return;
      changes.push({ law: law, from: cur, to: to });
      cost += Po.lawCost(s, law, to); sup += Po.lawSupport(s, law, to).total; n++; months = Math.max(months, D.laws[law].months + 2 * (Math.abs(to - cur) - 1));
    });
    return { p: p, changes: changes, weight: Math.round(cost * 0.8), support: n ? sup / n : 0, months: months };
  };
  Po.enactPackage = function (s, pid) {
    var info = Po.packageInfo(s, pid); if (!info) return CW.fail('Paket yok');
    if (!info.changes.length) return CW.fail('Paketteki yasalar zaten yürürlükte');
    if (info.changes.some(function (c) { return s.pendingLaws.some(function (p) { return p.law === c.law; }); })) return CW.fail('Paketteki bir alanda bekleyen düzenleme var');
    if (info.support < 0.42) return CW.fail('Paket için Merkez Komitesi desteği yetersiz (%' + CW.fmt(info.support * 100) + ')');
    if (CW.Alliance) info.changes.forEach(function (c) { CW.Alliance.onLaw(s, c.law, c.to); });
    info.changes.forEach(function (c) { s.pendingLaws.push({ law: c.law, to: c.to, left: info.months, total: info.months, pkg: pid }); });
    var det = {}; info.changes.forEach(function (c) { var d2 = Po.lawSupport(s, c.law, c.to).detail; Object.keys(d2).forEach(function (f) { det[f] = (det[f] || 0) + d2[f] / info.changes.length; }); });
    Po.controversy(s, det, info.weight / 12, false);
    if (info.p.extra === 'procure') { s.econ.policy.foodSub = Math.max(s.econ.policy.foodSub, 1); s.flags.procure = s.t; }
    CW.hist(s, info.p.name + ' kabul edildi.', 2, 'politics');
    return CW.ok(info.p.name + ' kabul edildi; ' + info.months + ' ayda tamamlanacak.');
  };
  function lawDone(s, pl) {
    var old = s.laws[pl.law]; s.laws[pl.law] = pl.to; s.flags.lastLaw = s.t; CW.Economy.reformDone(s, pl.law, old, pl.to); CW.Reform.onLaw(s, pl.law, old, pl.to); // lastLaw: yönetim adı herhangi bir yasaya bakar; durgunluk yalnız ekonomi reformuna
    var d = D.laws[pl.law];
    if (pl.law === 'press' && pl.to >= 2 && old < 2 && CW.Conseq) CW.Conseq.add(s, 'openPress', 'SU');
    if (['planning', 'prices', 'ownership'].indexOf(pl.law) >= 0 && pl.to > old) s.econ.shock += 0.025 * (pl.law === 'prices' && pl.to === 2 ? 2 : 1);
    if (pl.law === 'prices' && pl.to === 2) s.econ.costPush = 0.2;
    if (pl.law === 'prices' && pl.to > old) s.flags.priceReformT=s.t;
    if (pl.law === 'security' && pl.to > old && old === 0) { s.flags.amnesty = s.t; s.econ.labor *= 1.01; }
    if (pl.law === 'participation' && pl.to >= 3) s.flags.multiparty = s.t;
    CW.hist(s, d.name + ': ' + d.levels[pl.to] + ' yürürlüğe girdi.', 2, 'politics');
    CW.note(s, 'politics', 'Yasa yürürlükte: ' + d.name, d.levels[old] + ' → ' + d.levels[pl.to], 'politics');
  }
  Po.factionShock = function (s, m) { Object.keys(m).forEach(function (f) { if (s.factions[f]) s.factions[f].shock = (s.factions[f].shock || 0) + m[f]; }); };

  Po.factionTarget = function (s, f) {
    var L = s.laws, e = s.econ, P = e.policy, t = 50, why = [];
    var pref = D.factions[f].pref, lawPart = 0;
    Object.keys(pref).forEach(function (law) { lawPart += pref[law] * (L[law] - D.lawStart[law]) * 5; });
    t += lawPart; why.push(['Yasalar', lawPart]);
    if (CW.leader(s).faction === f) { t += 12; why.push(['Liderin hizbi', 12]); }
    var heads = 0; Object.keys(s.inst).forEach(function (k) { var h = s.chars[s.inst[k].head]; if (h && h.faction === f) heads++; });
    t += heads * 5; why.push(['Kilit makamlar', heads * 5]);
    var gr = (e.growth - 0.04) * (f === 'techno' ? 250 : 120); t += gr; why.push(['Ekonomik büyüme', gr]);
    if (f === 'mil') { var dv = (P.defense - 0.10) * 220 + (s.counters.retreats || 0) * -3; t += dv; why.push(['Savunma bütçesi', dv]); }
    if (f === 'sec') { var sv = (P.intel - 0.005) * 2000; t += sv; why.push(['Güvenlik bütçesi', sv]); }
    if (f === 'nat') { var nv = CW.sum(Object.values(s.reps), function (r) { return r.invest; }) * 2; t += nv; why.push(['Bölgesel yatırım', nv]); }
    if (f === 'reform' || f === 'techno') { var sat = (s.satisfaction - 50) * 0.3; t += sat; why.push(['Halk memnuniyeti', sat]); }
    if (s.satisfaction < 30 && f !== 'reform' && f !== 'techno') { var ds = -(30 - s.satisfaction) * 0.4; t += ds; why.push(['Halk huzursuzluğu ve düzen kaygısı', ds]); }
    if (f === 'hard' && s.flags.destalin) { t -= 12; why.push(['Destalinizasyon', -12]); }
    var lna = CW.Line ? CW.Line.app(s, f) : 0; if (lna) { t += lna; why.push(['Moskova\'nın çizgisi', lna]); } // V0.10.3
    var pres = (s.culture.prestige || 0) * 0.3; t += pres; why.push(['Uluslararası prestij', pres]);
    var pcr = s.plan && s.plan.cred ? s.plan.cred * ({ appar: 1, techno: 0.8, hard: 0.6 }[f] || 0.3) : 0; t += pcr; why.push(['Beş yıllık planın itibarı', pcr]); // V0.8.7
    var sh = s.factions[f].shock || 0; why.push(['Son kararlar', sh]);
    return { t: CW.clamp(t, 0, 100), why: why };
  };

  Po.charLoyalty = function (s, c) {
    var L = CW.leader(s); if (c.id === L.id) return 100;
    var v = 45 + (c.faction === L.faction ? 15 : 0) + (c.appointedBy === L.id ? 15 : 0) + (1 - Math.abs(c.reform - L.reform)) * 15 - c.amb * 20 * (s.power < 45 ? 1.5 : 1) + (s.power - 50) * 0.2 + (c.grudge || 0) + (CW.Ambition ? CW.Ambition.loyalPart(c) : 0) + (CW.Alliance ? CW.Alliance.mood(s, c) : 0); // V0.8.8: kişisel hedef; V0.10: karar hafızası
    return CW.clamp(v, 0, 100);
  };

  // V0.9.5 (F): memnuniyet 45'in altında uzun süre kalırsa parti tabanı hafifçe aşınır (en fazla 6 puan)
  Po.malaisePenalty = function (s) { var m = (s.flags && s.flags.malaise) || 0; return CW.clamp((m - 12) * 0.06, 0, 6); };
  Po.recalc = function (s) {
    var tot = 0; Object.keys(s.factions).forEach(function (f) { tot += s.factions[f].str * s.factions[f].app; });
    s.partySupport = Math.min(100, tot - Po.malaisePenalty(s) + (CW.Moments ? CW.Moments.eff(s, 'party') : 0)); // V0.9.5 (F)
    Object.values(s.chars).forEach(function (c) { if (c.alive) c.loyal = Po.charLoyalty(s, c); });
  };

  // Halk memnuniyetinin bileşenleri (V0.3): aylık hesap, döküm ekranı ve tahmin aynı fonksiyonu kullanır.
  Po.satCtx = function (s) {
    var e = s.econ, reps = Object.values(s.reps).filter(function (r) { return r.status === 'member' && !r.econ; });
    var pw = CW.sum(reps, function (r) { return r.pop; }) || 1;
    return { lsr: e.ls / e.expect, avgW: CW.sum(reps, function (r) { return r.wealth * r.pop; }) / pw, cas: s.counters.casualtiesRecent || 0, buzz: s.culture.buzz || 0, dev: CW.Society ? CW.Society.level(s) : 0, qual: CW.Society ? CW.Society.quality(s).v : 0 };
  };
  Po.repSatParts = function (s, r, c) {
    var e = s.econ, L = s.laws; c = c || Po.satCtx(s);
    var rel = /Müslüman/.test(r.culture) ? 3 : (/Katolik|Lüteriyen|Apostolik|Gürcü/.test(r.culture) ? 2.5 : 1.5);
    var russian = /^R_/.test(r.id);
    var std = [
      ['Temel düzey', 55, 'base'],
      ['Yaşam standardı ile beklenti farkı', CW.Society ? CW.Society.gapTerm(70 * (c.lsr - 1)) : 70 * (c.lsr - 1), 'ls'],
      ['Konut, tüketim malı ve hizmet kalitesi', c.qual || 0, 'qual'], // V0.10.2: refah arttıkça beklenti kaliteye kayar; karşılanınca kalıcı ödül
      ['Son yıllardaki gerçek ilerleme', Po.progressTerm(s), 'progress'], // V0.9.5 (E2)
      ['Tüketim malı kıtlığı ve kuyruklar', e.shortage <= CW.TUNE.short.satKnee ? -CW.TUNE.short.satSlope * e.shortage : -CW.TUNE.short.satSlope * CW.TUNE.short.satKnee - CW.TUNE.short.satAfterKnee * (e.shortage - CW.TUNE.short.satKnee), 'short'], // V0.8.3: 0,3 üstünde azalan ek etki (KALİBRASYON; önceden kıtlık 1,0'da −40)
      ['Gıda açığı', -60 * Math.max(0, 0.98 - e.foodBal), 'food'],
      ['Hayat pahalılığı', Po.inflTerm(s), 'infl'], // V0.10: fiyatlar serbestleşince kıtlık enflasyona döner, bedeli kaybolmaz
      // V0.3: bütçe kararlarının halka doğrudan yansıyan kalemleri (başlangıç politikasında sıfır)
      ['Eğitim, sağlık ve sosyal hizmetler', Po.socialTerm(e.policy.social), 'social'],
      ['Gıda fiyat desteği', [-4, 0, 3][e.policy.foodSub], 'foodsub'],
      ['Ücret politikası', [-3, 0, 2][e.policy.wages + 1], 'wages'],
      ['Basın, haklar ve katılım', CW.Reform.freeTerm(s), 'free'], // V0.11.3: bir bölümü zamanla olağan sayılır
      ['Hızlı reformun sancısı: işsizlik ve belirsizlik', CW.Reform.pain(s), 'reform'],
      ['Güvenlik aygıtının baskısı', -[6, 2, 0, 0][L.security], 'sec'],
      ['Din politikası', rel * (L.religion - 1), 'rel'],
      ['Bölgesel refah farkı', 30 * (r.wealth - c.avgW), 'wealth'],
      ['Bölgesel yatırım', 3 * r.invest, 'inv'],
      ['Ulusal hareket ve özerklik', russian ? 0 : -(r.nat / 100 * (10 - 4 * L.federal - 3 * r.autonomy)), 'nat'],
      ['Savaş kayıpları', -c.cas * 250, 'war'],
      ['Kültür ve propaganda havası', c.buzz, 'buzz'],
      ['Son olayların etkisi', r.shock || 0, 'shock'],
      ['Aydınların ve gençliğin hoşnutsuzluğu', -0.12 * (s.dissent || 0), 'dissent'],
      ['Beş yıllık plan: tutulan ve tutulmayan vaatler', s.plan ? s.plan.satFx || 0 : 0, 'plan'] // V0.8.7
    ];
    if (CW.Society) CW.Society.apply(s, std, c.dev || 0); // V0.10: kalemlerin ağırlığı toplumun gelişme aşamasına bağlı
    var mo = CW.Moments ? CW.Moments.eff(s, 'sat') : 0; if (mo) std.push(['Büyük başarının hatırası: kuyruklar bitti', mo, 'moment']); // V0.10.4
    if (CW.Empire) std = std.concat(CW.Empire.satParts(s, r));
    if(CW.Economy.treasurySocial&&CW.Economy.treasurySocial(s)>0)std.push(['Hazine: gerçekleşen geçici hizmet desteği',CW.Economy.treasurySocial(s),'treasurySocial']);
    return r.econ ? CW.Union.satParts(s, r, std) : std;
  };
  Po.repSatTarget = function (s, r, c) { return CW.sum(Po.repSatParts(s, r, c), function (x) { return x[1]; }); };
  Po.satBreakdown = function (s) {
    var c = Po.satCtx(s), reps = Object.values(s.reps).filter(function (r) { return r.status === 'member'; }), pw = CW.sum(reps, function (r) { return r.pop; }) || 1, acc = {}, order = [];
    reps.forEach(function (r) { Po.repSatParts(s, r, c).forEach(function (x) { if (!acc[x[2]]) { acc[x[2]] = [x[0], 0, x[2]]; order.push(x[2]); } acc[x[2]][1] += x[1] * r.pop / pw; }); });
    var parts = order.map(function (k) { return acc[k]; });
    var target = CW.clamp(CW.sum(parts, function (x) { return x[1]; }), 0, 100);
    return { parts: parts, target: target, now: s.satisfaction };
  };
  // Bekleyen yasaların ilerlemesi (aylık hesap ve tahmin)
  Po.tickLaws = function (s) {
    var spd = CW.Cap.speed(s);
    s.pendingLaws.forEach(function (p) { p.left = CW.round(p.left - spd, 2); if (p.left <= 0) lawDone(s, p); });
    s.pendingLaws = s.pendingLaws.filter(function (p) { return p.left > 0; });
  };
  // V0.9.5 (E): ilk birkaç puanlık sosyal harcama artışı daha görünür; sonrası azalan getiriyle (en yüksek düzey eskisinden düşük)
  Po.socialTerm = function (x) { var d = x - 0.06; return d > 0 ? 250 * Math.min(d, 0.03) + 100 * Math.max(0, d - 0.03) : 150 * d; };
  Po.inflTerm = function (s) { var T = CW.TUNE.infl, x = (s.econ.inflAvg || 0) - T.satKnee; return x > 0 ? -Math.min(T.satMax, T.satSlope * x) : 0; };
  Po.progressTerm = function (s) { var e = s.econ; if (!e.lsSlow) return 0; var gr = (e.ls / e.lsSlow - 1) / 5; return CW.clamp((gr - 0.015) * 200, -5, 5); };
  Po.expectStep = function (s) {
    var e = s.econ, L = s.laws;
    e.expect += (e.ls * (1.012 + (CW.Line ? CW.Line.eff(s, 'exp') : 0) + 0.03 * L.press + 0.02 * (s.culture.exchange ? 1 : 0) + (s.culture.filmEmbargoSU ? -0.01 : 0.01)) - e.expect) * 0.015;
  };

  Po.month = function (s) {
    s.presidium = s.presidium.filter(function (id) { var c = s.chars[id]; return c && c.alive !== false; }); // V0.4.1: ölüler Prezidyum'dan çıkar
    var e = s.econ, L = s.laws;
    // Bekleyen yasalar
    Po.tickLaws(s); CW.Reform.month(s);
    // Beklentiler (artan toplumsal beklentiler)
    Po.expectStep(s);
    if (CW.Society) CW.Society.month(s);
    // Cumhuriyetler
    var reps = Object.values(s.reps).filter(function (r) { return r.status === 'member'; });
    var protestSum = 0, popSum = 0, satSum = 0;
    var sctx = Po.satCtx(s);
    reps.forEach(function (r) {
      var russian = /^R_/.test(r.id);
      var tgt = Po.repSatTarget(s, r, sctx);
      r.sat += (CW.clamp(tgt, 0, 100) - r.sat) * 0.12; r.shock = (r.shock || 0) * 0.9;
      var tTrust = 55 + (r.sat - 50) * 0.6 - r.nat * 0.35 + L.federal * 6 + r.autonomy * 6 - (r.repressed || 0) + (CW.Empire ? CW.Empire.trustOff(r) * 0.5 + (r.voice ? 5 : 0) - CW.Merge.fade(s, r) * CW.TUNE.merge.guvDus : 0);
      r.trust += (CW.clamp(tTrust, 0, 100) - r.trust) * 0.05;
      var natT = r.nat + (L.press >= 3 ? 0.25 : L.press >= 2 ? 0.08 : -0.03) + (r.trust < 40 ? 0.1 : -0.05) - (r.autonomy * 0.03) + (r.repressed ? 0.05 : 0) + (CW.USPol ? CW.USPol.infoNat(s, r) : 0) + (!russian && CW.Line ? CW.Line.eff(s, 'nat') : 0) + (CW.Real ? CW.Real.demoNat(s, r) : 0);
      if (!russian) { if (r.nat0 === undefined) r.nat0 = Math.max(10, r.nat); var floor = r.nat0 * (r.econ ? 0.7 : 0.45) + (s.dissent || 0) * 0.12; if (natT < floor) natT += (floor - natT) * 0.03; r.nat = CW.clamp(natT, 0, 100); } else r.nat = CW.clamp(r.nat + (L.press >= 3 && s.flags.russianSov ? 0.1 : -0.02), 0, 100);
      r.wealth += 0.0004 * r.invest + 0.0001 * (e.growth - 0.02) * 10;
      r.repressed = Math.max(0, (r.repressed || 0) - 0.3);
      var anger = Math.max(0, (50 - r.sat) / 50) + r.nat / 250;
      r.protest = CW.clamp(anger * (1 - s.control / 100 * 0.85) * 1.6, 0, 1);
      protestSum += r.protest * r.pop; popSum += r.pop; satSum += r.sat * r.pop;
      // Hasat yenileme (Haziran)
      if (CW.monthOf(s.t) === 5) r.harvest = CW.clamp(1 + 0.07 * CW.gauss(s) + (s.econ.yearWeather || 0), 0.65, 1.15) * (r.id === 'KAZ' && s.flags.virgin && s.t - s.flags.virgin > 60 ? 0.93 : 1);
    });
    if (CW.monthOf(s.t) === 5) s.econ.yearWeather = 0.04 * CW.gauss(s);
    s.satisfaction = satSum / popSum;
    s.unrest = protestSum / popSum * 100;
    // Devlet kontrolü
    var secHead = s.chars[s.inst.security.head];
    var ctl = [86, 72, 56, 42][L.security] + s.econ.policy.intel * 600 - 3 * L.press - s.unrest * 0.5 + (s.partySupport - 50) * 0.15 + (secHead && secHead.loyal > 50 ? 4 : -8);
    ctl -= 10 * Math.max(0, (s.econ.shortage || 0) - 0.3); // V0.8.1: karaborsa ve yolsuzluk
    ctl += CW.Line ? CW.Line.eff(s, 'ctl') : 0; // V0.10.3: çizginin artısı ya da eksisi
    ctl -= (s.flags.erosion || 0); // V0.5.3: kronik hoşnutsuzlukla aşınan dayanak
    ctl += CW.Merge.power(s); // V0.11.4: Rusya'ya bağlanan cumhuriyet merkezi güçlendirir
    if (CW.Society) ctl += CW.Society.moralFx(s).ctl; // V0.11.3: sessiz hoşnutsuzluk denetimi içten zayıflatır
    s.control += (CW.clamp(ctl, 5, 100) - s.control) * 0.1;
    // Hizipler
    Object.keys(s.factions).forEach(function (f) {
      var F = s.factions[f], tg = Po.factionTarget(s, f).t;
      F.app += (tg + (F.shock || 0) - F.app) * 0.1; F.app = CW.clamp(F.app, 0, 100); F.shock = (F.shock || 0) * 0.93;
    });
    var fs = s.factions;
    fs.reform.str += 0.00025 * L.press + (s.flags.destalin ? 0.0001 : 0);
    fs.hard.str = Math.max(0.03, fs.hard.str - (s.flags.destalin ? 0.0003 : 0.0001) + (L.press === 0 && L.security === 0 ? 0.0001 : 0));
    fs.techno.str += 0.0001 * (s.econ.policy.science / 0.012);
    fs.nat.str += 0.0001 * (L.federal - 1) + 0.00005 * (reps.length > 16 ? 1 : 0);
    var ts = CW.sum(Object.keys(fs), function (f) { return fs[f].str; }); Object.keys(fs).forEach(function (f) { fs[f].str /= ts; });
    Po.recalc(s);
    // Liderlik gücü
    var loyalHeads = Object.keys(s.inst).filter(function (k) { var h = s.chars[s.inst[k].head]; return h && h.loyal > 55; }).length;
    var tenure = (s.t - s.leaders[s.leaders.length - 1].from) / 12;
    var pt = 20 + 0.35 * s.partySupport + 3 * loyalHeads + Math.min(15, tenure * 2) + [0, 10, 20][L.leadership] + (secHead && secHead.loyal > 55 ? 6 : -6) - (L.participation >= 2 ? 8 : 0) + (CW.Line ? CW.Line.eff(s, 'pow') : 0) + (CW.Moments ? CW.Moments.eff(s, 'power') : 0) + CW.Merge.power(s);
    s.power += (CW.clamp(pt, 0, 100) - s.power) * 0.05;
    // Kurumların adları
    Po.instNames(s);
    // Karakterler: yaşlanma, ölüm, emeklilik
    Po.ageChars(s);
    // Yeni kuşak
    if (CW.monthOf(s.t) === 0) Po.renewPresidium(s);
    // Darbe/muhalefet kontrolleri
    if (s.partySupport < 32 && s.power < 45 && !s.flags.revoltCooldown) CW.Events.queue(s, 'presidium_revolt');
    if (s.flags.revoltCooldown && s.t - s.flags.revoltCooldown > 18) s.flags.revoltCooldown = 0;
    if (s.factions.mil.app < 22 && s.control < 45 && (!s.flags.milPlot || s.t - s.flags.milPlot > 36)) { s.flags.milPlot = s.t; CW.Events.queue(s, 'military_plot'); }
    // Cumhuriyet talepleri ve ayrılık
    reps.forEach(function (r) {
      if (r.demandCd && s.t < r.demandCd) return;
      if (!/^R_/.test(r.id) && !CW.Merge.done(r) && r.nat > (r.econ ? 60 : 72) && r.trust < (r.econ ? 36 : 28) && (L.federal >= 2 || s.control < (r.econ ? 55 : 40) || L.press >= 3 || (r.econ && (s.us.contain || 0) > 2.5 && s.control < 70))) { r.demandCd = s.t + 24; CW.Events.queue(s, 'secession', { rep: r.id }); }
      else if (r.sat < 38 || r.nat > 55 || r.wealth < sctx.avgW - 0.12) { if (CW.chance(s, 0.008)) { r.demandCd = s.t + 30; CW.Events.queue(s, 'republic_demand', { rep: r.id }); } }
    });
  };
  Po.instNames = function (s) {
    var L = s.laws, I = s.inst;
    I.security.name = s.flags.kgb ? (L.security >= 3 ? 'Devlet Güvenlik Servisi (meclis denetiminde)' : 'Devlet Güvenlik Komitesi (KGB)') : 'Birleşik İçişleri Bakanlığı (MVD)';
    I.economy.name = L.planning >= 2 ? 'Ekonomi Bakanlığı ve Merkez Bankası' : 'Bakanlar Kurulu ve Gosplan';
    I.party.name = L.participation >= 3 ? 'Parti Genel Merkezi' : (L.leadership === 2 ? 'Genel Sekreterlik' : 'Parti Merkez Komitesi Sekreterliği');
  };
  // V0.12: bir yıl içinde ölme ihtimali (0-1). Yaş, sağlık ve tıp; 75 yaşından sonra ağır hastalık ihtimali birkaç katına çıkarır. Görevi bırakmayan hasta liderin her reddi ayrıca yıpratır.
  Po.deathOdds = function (s, c) {
    var t = CW.TUNE.age, age = CW.age(s, c), med = s.sci.lvl.medicine, h = c.health, q = 0.00005 * Math.exp(0.09 * age) * (1.6 - h) * Math.max(0.6, 1 - 0.05 * (med - 1));
    if (age >= t.from && h < t.ill) q *= 1 + t.sick * (t.ill - h) / t.ill + (c.id === s.leaderId ? t.strain * Math.min(t.strainMax, c.strain || 0) : 0); return Math.min(0.95, q);
  };
  Po.ageChars = function (s) {
    var med = s.sci.lvl.medicine;
    Object.values(s.chars).forEach(function (c) {
      if (!c.alive) return;
      var age = CW.age(s, c);
      if (age > 55) c.health = Math.max(0.05, c.health - (0.0015 + 0.0002 * (age - 55)) * (1 - 0.06 * (med - 1)));
      if (CW.chance(s, Po.deathOdds(s, c) / 12)) { Po.charDies(s, c); return; }
      if (c.id !== s.leaderId && !c.retired && age > 77 && CW.chance(s, 0.01)) { Po.retire(s, c, 'emekliye ayrıldı'); }
    });
    var L = CW.leader(s);
    if (L.alive && CW.age(s, L) >= 75 && L.health < 0.35 && !s.flags.retireAsked) { s.flags.retireAsked = s.t; CW.Events.queue(s, 'leader_retire'); }
    if (s.flags.retireAsked && s.t - s.flags.retireAsked > 24) s.flags.retireAsked = 0;
  };
  Po.charDies = function (s, c) {
    c.alive = false; c.died = s.t;
    var wasLeader = c.id === s.leaderId;
    CW.hist(s, c.name + ' ' + CW.age(s, c) + ' yaşında öldü.', wasLeader ? 3 : 1, 'politics');
    Po.vacate(s, c);
    if (wasLeader) { Po.endTerm(s, 'öldü'); CW.Events.queue(s, 'succession', { why: 'death' }); }
    else CW.note(s, 'politics', c.name + ' öldü', c.office ? 'Boşalan makam: ' + s.inst[c.office].name : '', 'institutions');
  };
  // V0.8.1: karakter durumları ayrı tutulur — ölü (alive=false), emekli (retired), tutuklu (arrested), görevden alınmış (dismissed)
  Po.status = function (c) { if (!c) return '—'; if (c.alive === false) return 'öldü'; if (c.arrested) return 'tutuklu'; if (c.retired) return 'emekli'; if (c.dismissed && !c.office) return 'görevden alındı'; return c.office ? 'görevde' : 'görevsiz'; };
  Po.retire = function (s, c, why) { c.retired = s.t + 1; CW.hist(s, c.name + ' ' + why + '.', 1, 'politics'); Po.vacate(s, c); };
  Po.vacate = function (s, c) {
    s.presidium = s.presidium.filter(function (x) { return x !== c.id; });
    c.office = null;
    Object.keys(s.inst).forEach(function (k) { if (s.inst[k].head === c.id) { s.inst[k].head = null; Po.vacateOffice(s, k); var next = s.chars[s.inst[k].head]; CW.note(s, 'politics', s.inst[k].name + ': ' + next.name + ' geçici olarak atandı', 'İsterseniz Kurumlar panelinden başka bir atama yapabilirsiniz.', 'institutions'); } });
  };
  Po.available = function (s) { var y = CW.year(s.t); return Object.values(s.chars).filter(function (c) { return c.alive && !c.retired && !c.arrested && c.from <= y && CW.age(s, c) >= 30; }); };
  Po.bestFor = function (s, inst) {
    var sk = D.institutions[inst].skill, R = function (x) { var b = x.sk[sk] + x.loyal / 25; return CW.Heritage ? CW.Heritage.rank(s, x, x.sk[sk], b) : b; }; // V0.10.3: kadro politikası
    var c = Po.available(s).filter(function (x) { return !x.office && !x.dismissed && x.id !== s.leaderId; }).sort(function (a, b) { return R(b) - R(a); });
    if (!c.length) { Po.genChar(s); return Po.bestFor(s, inst); }
    return c[0];
  };
  Po.genChar = function (s, faction) {
    var N = D.genNames, id = CW.uid(s, 'g');
    var fs = Object.keys(D.factions); faction = faction || CW.pick(s, fs);
    var c = { id: id, name: CW.pick(s, N.first) + ' ' + CW.pick(s, N.last), born: CW.year(s.t) - Math.floor(CW.rnd(s, 42, 58)), faction: faction, reform: CW.round(CW.rnd(s, -0.6, 0.8), 2),
      sk: { adm: Math.floor(CW.rnd(s, 3, 9)), eco: Math.floor(CW.rnd(s, 2, 9)), dip: Math.floor(CW.rnd(s, 2, 9)), mil: Math.floor(CW.rnd(s, 1, 8)), sec: Math.floor(CW.rnd(s, 1, 8)), sci: Math.floor(CW.rnd(s, 1, 8)) },
      health: CW.round(CW.rnd(s, 0.6, 0.95), 2), amb: CW.round(CW.rnd(s, 0.1, 0.9), 2), from: CW.year(s.t), note: 'Kurgusal yeni kuşak kadrosu', alive: true, office: null, loyal: 50, retired: false, fict: true };
    s.chars[id] = c; return c;
  };
  Po.renewPresidium = function (s) {
    var y = CW.year(s.t), R = function (x) { var b = x.sk.adm + x.amb * 4 + (x.office ? 2 : 0); return CW.Heritage ? CW.Heritage.rank(s, x, x.sk.adm, b) : b; };
    while (s.presidium.length < 9) {
      var SCI = ['keldysh', 'kurchatov', 'korolev', 'nesmeyanov', 'sakharov', 'glushkov'];
      var cand = Po.available(s).filter(function (c) { return s.presidium.indexOf(c.id) < 0 && !c.dismissed && c.id !== s.leaderId && CW.age(s, c) >= 40 && c.from <= y && SCI.indexOf(c.id) < 0 && CW.age(s, c) < 75; })
        .sort(function (a, b) { return R(b) - R(a); });
      var c = cand[0] || Po.genChar(s);
      s.presidium.push(c.id); if (CW.Heritage) CW.Heritage.onFill(s, c); CW.note(s, 'politics', c.name + ' Prezidyum\'a girdi', D.factions[c.faction].name, 'institutions');
    }
    if (s.presidium.indexOf(s.leaderId) < 0 && CW.leader(s).alive !== false && !CW.leader(s).retired && !CW.leader(s).arrested) s.presidium.unshift(s.leaderId); // V0.9: ölü lider halef seçilene kadar geri eklenmez
  };
  Po.endTerm = function (s, how) {
    var term = s.leaders[s.leaders.length - 1]; if (term.to !== null) return;
    term.to = s.t; term.how = how; term.summary = CW.Turn.termSummary(s, term); term.end = CW.Turn.statLine(s); if (CW.Legacy) CW.Legacy.onTermEnd(s, term); // V0.8.6: bölüm sonu (yalnızca kayıt)
    CW.note(s, 'politics', 'Bir dönem kapandı: ' + term.name, term.summary, 'chronicle');
  };
  Po.setLeader = function (s, id, how) {
    var c = s.chars[id]; if (!c || !c.alive || c.retired || c.arrested) return CW.fail('Geçersiz aday');
    var her = CW.Heritage ? CW.Heritage.before(s, c) : null; // V0.10.3: önceki çizgi, kadro ve ülkenin durumu
    if (s.leaders[s.leaders.length - 1].to === null) Po.endTerm(s, how || 'görevden ayrıldı');
    if (CW.Alliance) CW.Alliance.newLeader(s, c);
    delete c.dismissed; c.goal = { k: 'steady', tgt: null, prog: 0, mood: 0, since: s.t };
    s.leaderId = id; if (s.presidium.indexOf(id) < 0) s.presidium.unshift(id);
    s.leaders.push({ id: id, name: c.name, from: s.t, to: null, how: null, log: [], start: CW.Turn.statLine(s) });
    s.power = Math.max(25, s.power * 0.5);
    Object.keys(s.factions).forEach(function (f) { s.factions[f].shock = (s.factions[f].shock || 0) + (f === c.faction ? 10 : 0); });
    CW.Memory.leaderChanged(s, 'SU');
    if (CW.Heritage) CW.Heritage.onLeader(s, c, her);
    if (CW.LeadGoal) CW.LeadGoal.start(s); // V0.12
    Po.recalc(s);
    CW.hist(s, c.name + ' Sovyetler Birliği\'nin yeni lideri oldu.', 3, 'politics');
    CW.news(s, c.name + ' Sovyet yönetiminin başına geçti', { su: 'Merkez Komitesi oybirliğiyle ' + CW.ek(c.name, 'i') + ' seçti; parti ve halk birliği sağlam.', west: 'Kremlin\'de yeni dönem: ' + c.name + ' iktidarda. Batılı analistler politika değişikliği bekliyor.', nam: 'Moskova\'da yönetim değişikliği bağlantısız ülkelerde dikkatle izleniyor.' }, 3, 'politics');
    return CW.ok();
  };
  Po.successionCandidates = function (s) {
    return s.presidium.map(function (id) { return s.chars[id]; }).filter(function (c) { return c && c.alive && !c.retired && !c.arrested && !c.dismissed && c.id !== s.leaderId && CW.age(s, c) < 82; })
      .map(function (c) { var f = s.factions[c.faction]; return { c: c, score: f.str * 100 * (f.app / 50) + c.sk.adm * 2 + c.amb * 10 + (c.goal && c.goal.k === 'throne' ? c.goal.prog * 0.3 : 0) + (CW.Alliance ? CW.Alliance.succession(s, c) : 0) }; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, 4)
      .map(function (x, i, A) { if (i && CW.Heritage) x.score = A[0].score - (A[0].score - x.score) * CW.Heritage.spread(s); return x; }); // V0.10.3: yetenekli kadroda kimse veliaht olarak hazırlanmaz, adaylar yakınlaşır
  };

  // --- Oyuncu eylemleri: atama, Prezidyum, tasfiye ---
  // Atamayı engelleyen neden (V0.10: zayıf liderlikte ittifak kendi üyesini korur)
  Po.appointWhy = function (s, inst) { var I = s.inst[inst]; return I && CW.Alliance ? CW.Alliance.veto(s, I.head) : null; };
  Po.appoint = function (s, inst, cid) {
    var I = s.inst[inst], c = s.chars[cid]; if (!I || !c || !c.alive || c.retired || c.arrested) return CW.fail('Geçersiz atama');
    if (I.head === cid) return CW.fail('Zaten bu görevde');
    if (c.id === s.leaderId && inst !== 'party') return CW.fail('Lider yalnızca parti yönetimini doğrudan üstlenebilir');
    var vt = Po.appointWhy(s, inst); if (vt) return CW.fail(vt);
    var old = s.chars[I.head];
    // Gerçek siyasi bedel: görevden alınan güçlü kişinin hizbi öfkelenir; sık kabine değişikliği bürokrasiyi huzursuz eder.
    s.flags.reshuffles = (s.flags.reshuffles || []).filter(function (t) { return s.t - t < 12; }); s.flags.reshuffles.push(s.t);
    if (s.flags.reshuffles.length > 2) { Po.factionShock(s, { appar: -3 * (s.flags.reshuffles.length - 2) }); }
    if (old && old.amb > 0.6 && s.presidium.indexOf(old.id) >= 0) { var mm = {}; mm[old.faction] = -6; Po.factionShock(s, mm); }
    if (c.office) s.inst[c.office].head = null, Po.vacateOffice(s, c.office);
    if (old) { old.office = null; old.grudge = (old.grudge || 0) - 25; Po.factionShock(s, (function () { var m = {}; m[old.faction] = -6; return m; })()); }
    if (CW.Alliance) { CW.Alliance.onRemoved(s, old, 'office'); CW.Alliance.onRaised(s, c); }
    delete c.dismissed; I.head = cid; c.office = inst; c.appointedBy = s.leaderId; var m2 = {}; m2[c.faction] = 5; Po.factionShock(s, m2);
    Po.recalc(s);
    CW.hist(s, c.name + ' atandı: ' + I.name + (old ? ' (' + old.name + ' görevden alındı)' : ''), 2, 'politics');
    return CW.ok(c.name + ' göreve başladı.');
  };
  Po.vacateOffice = function (s, k) { var b = Po.bestFor(s, k); s.inst[k].head = b.id; b.office = k; if (CW.Heritage) CW.Heritage.onFill(s, b); };
  Po.setAutonomy = function (s, inst, lvl) { lvl = +lvl; if (!s.inst[inst] || [0, 1, 2].indexOf(lvl) < 0) return CW.fail('Geçersiz'); s.inst[inst].autonomy = lvl; return CW.ok(); };
  Po.setAuto = function (s, inst, on) { if (!s.inst[inst]) return CW.fail('Geçersiz'); s.inst[inst].auto = !!on; return CW.ok(); };
  Po.promote = function (s, cid) {
    var c = s.chars[cid]; if (!c || !c.alive || c.retired || c.arrested) return CW.fail('Geçersiz');
    if (s.presidium.indexOf(cid) >= 0) return CW.fail('Zaten Prezidyum üyesi');
    if (s.presidium.length >= 14) return CW.fail('Prezidyum dolu (14)');
    if (CW.Alliance) CW.Alliance.onRaised(s, c);
    delete c.dismissed; // V0.12: kovulan kişi yalnız oyuncunun eliyle döner
    s.presidium.push(cid); Object.keys(s.factions).forEach(function (f) { if (f !== c.faction) s.factions[f].shock = (s.factions[f].shock || 0) - 1; }); c.appointedBy = s.leaderId; var m = {}; m[c.faction] = 4; Po.factionShock(s, m);
    s.factions[c.faction].str += 0.01; Po.normFac(s); Po.recalc(s);
    return CW.ok(c.name + ' Prezidyum\'a alındı.');
  };
  Po.demote = function (s, cid, arrest, voted) { // voted: Merkez Komitesi oylamasıyla kesinleşmiş; ittifak engelleyemez
    var c = s.chars[cid]; if (!c || cid === s.leaderId) return CW.fail('Geçersiz');
    if (arrest && s.laws.security >= 2) return CW.fail('Yasal sınırlar siyasi tutuklamaya izin vermiyor');
    if (arrest && s.power < 45) return CW.fail('Tutuklama için liderlik gücü en az 45 olmalı');
    var vt = !voted && CW.Alliance ? CW.Alliance.veto(s, cid) : null; if (vt) return CW.fail(vt);
    if (!voted && !arrest && c.amb > 0.7 && s.power < 35 && s.presidium.indexOf(cid) >= 0) return CW.fail('Prezidyum çoğunluğu ' + CW.ek(c.name, 'in') + ' uzaklaştırılmasını desteklemiyor (liderlik gücü 35 altında)');
    if (CW.Alliance) CW.Alliance.onRemoved(s, c, arrest ? 'arrest' : 'out'); // V0.10: müttefikleri unutmaz
    if (arrest) c.arrested = s.t + 1; else c.dismissed = s.t + 1;
    Po.vacate(s, c);
    var m = {}; m[c.faction] = arrest ? -15 : -8; Po.factionShock(s, m);
    s.factions[c.faction].str = Math.max(0.02, s.factions[c.faction].str - (arrest ? 0.03 : 0.015)); Po.normFac(s);
    if (!arrest) c.dismissed = s.t + 1;
    if (arrest) { if (CW.Conseq) CW.Conseq.add(s, 'purge', 'SU'); c.arrested = s.t + 1; s.counters.purges++; s.control += 3; Object.values(s.chars).forEach(function (x) { if (x.alive) x.grudge = (x.grudge || 0) - 3; }); }
    c.grudge = (c.grudge || 0) - 30;
    CW.hist(s, c.name + (arrest ? ' tutuklandı.' : ' Prezidyum\'dan uzaklaştırıldı.'), 2, 'politics');
    Po.recalc(s);
    return CW.ok(c.name + (arrest ? ' tutuklandı.' : ' görevden alındı.'));
  };
  Po.normFac = function (s) { var fs = s.factions, ts = CW.sum(Object.keys(fs), function (f) { return fs[f].str; }); Object.keys(fs).forEach(function (f) { fs[f].str /= ts; }); };

  // --- Cumhuriyet eylemleri ---
  Po.repInvest = function (s, rid, lvl) { var r = s.reps[rid]; lvl = +lvl; if (!r || r.status !== 'member' || [0, 1, 2, 3].indexOf(lvl) < 0) return CW.fail('Geçersiz'); r.invest = lvl; CW.Economy.computeBudget(s); return CW.ok(r.name + ': bölgesel yatırım düzeyi ' + lvl); };
  Po.repAutonomy = function (s, rid) {
    var r = s.reps[rid]; if (!r || r.status !== 'member') return CW.fail('Geçersiz'); if (r.autonomy >= 2) return CW.fail('Azami özerklik');
    r.autonomy++; r.trust += 8; r.nat = Math.max(0, r.nat - 5); Po.factionShock(s, { nat: 6, hard: -4, appar: -2 });
    CW.hist(s, r.name + ' daha geniş özerklik elde etti.', 2, 'politics'); return CW.ok('Özerklik genişletildi.');
  };
  Po.repCulture = function (s, rid) {
    var r = s.reps[rid]; if (!r || r.status !== 'member') return CW.fail('Geçersiz'); if (r.lang) return CW.fail('Dil hakları zaten tanındı');
    r.lang = true; r.nat = Math.max(0, r.nat - 8); r.trust += 6; r.shock = (r.shock || 0) + 6; Po.factionShock(s, { nat: 4, hard: -3 });
    return CW.ok('Yerel dil ve kültür hakları genişletildi.');
  };
  Po.repRepress = function (s, rid) {
    var r = s.reps[rid]; if (!r || r.status !== 'member') return CW.fail('Geçersiz'); if (s.laws.security >= 3) return CW.fail('Meclis denetimi baskı operasyonlarını engelliyor');
    r.protest *= 0.3; r.repressed = (r.repressed || 0) + 25; r.shock = (r.shock || 0) - 10; r.nat += 4; s.counters.repression++;
    Po.factionShock(s, { sec: 4, reform: -6 }); s.culture.soft -= 2;
    CW.hist(s, CW.ek(r.name, 'de') + ' güvenlik operasyonu: protestolar bastırıldı.', 2, 'politics');
    return CW.ok('Protestolar bastırıldı; güven azaldı, milliyetçilik derinleşti.');
  };
  // ---------- V0.2: Bakanların görüşleri (kurumsal çıkar + hizip) ----------
  // Seçeneklerin hiziplere etkisi (kim kazanır, kim kaybeder)
  Po.OPT_FAC = {
    consumer_push: { mil: -1, hard: -1, reform: 1, techno: 1 }, agri_invest: { mil: -1, hard: -1, techno: 1, nat: 1 }, agri_prices: { techno: 1, reform: 1, hard: -1 },
    grain_buy: { techno: 1, hard: -1 }, food_dist: { techno: 1, reform: -1 }, cons_import: { reform: 1, hard: -1 }, tighten: { techno: 1 }, price_adjust: { techno: 1, reform: -1, sec: -1 },
    austerity: { mil: -1, techno: -1, appar: 1 }, bonds: { techno: 1 }, export_push: { techno: 1 }, loan: { techno: 1, hard: -1 }, invest_up: { techno: 1, hard: 1 },
    reform: { reform: 1, techno: 1, hard: -1, appar: -1 }, tech_on: { techno: 1, hard: -1, sec: -1 }, sci_up: { techno: 1 }, energy_push: { techno: 1 }, keep: { appar: 1 }
  };
  var INST_BIAS = {
    defense: { consumer_push: -2, agri_invest: -2, austerity: -2, invest_up: 1 },
    economy: { agri_invest: 1, consumer_push: 1, tighten: 1, austerity: 1, grain_buy: 1, agri_prices: 1, export_push: 1, energy_push: 1, keep: -1 },
    security: { price_adjust: -2, food_dist: -2, cons_import: 1, tech_on: -1 },
    foreign: { grain_buy: 1, loan: 1, tech_on: 1, export_push: -1 },
    science: { sci_up: 2, tech_on: 1, reform: 1 },
    party: { keep: 1, reform: -1 }
  };
  Po.stance = function (s, inst, opt) {
    var h = s.chars[s.inst[inst] && s.inst[inst].head]; if (!h) return null;
    var L = /^law:(\w+):(\d)$/.exec(opt); if (L) { var lv = ((D.factions[h.faction] || { pref: {} }).pref[L[1]] || 0) * Math.sign(+L[2] - s.laws[L[1]]); return { inst: inst, name: h.name, v: lv >= 0.5 ? 1 : lv <= -0.5 ? -1 : 0 }; } // V0.12: yasa önerisinde hizbin yasadaki tercihi
    var f = (Po.OPT_FAC[opt] || {})[h.faction] || 0, b = (INST_BIAS[inst] || {})[opt] || 0;
    var v = b * 1.2 + f + (h.reform || 0) * ((Po.OPT_FAC[opt] || {}).reform || 0) * 0.5;
    return { inst: inst, name: h.name, v: v > 0.6 ? 1 : v < -0.6 ? -1 : 0 };
  };
  Po.stances = function (s, opt) {
    return ['economy', 'defense', 'foreign', 'security', 'science', 'party'].map(function (k) { return Po.stance(s, k, opt); }).filter(function (x) { return x && x.v !== 0; });
  };
  // V0.6: diplomatik eylemlerde bakanların görüşü (kurum çıkarı + hizip + durum)
  Po.dipAdvice = function (s, kind, cid) {
    var c = s.countries[cid]; if (!c) return [];
    var head = function (k) { var I = s.inst[k]; return I && s.chars[I.head]; };
    var hard = function (h) { return h && (h.faction === 'hard' || h.faction === 'mil' || h.faction === 'sec'); };
    var nato = CW.isMember(s, 'NATO', cid) || cid === 'USA', out = [], add = function (k, v, txt) { var h = head(k); if (h && v) out.push({ inst: { foreign: 'Dışişleri', defense: 'Savunma', security: 'KGB', economy: 'Gosplan', party: 'Parti' }[k], name: h.name, v: v, txt: txt }); };
    var fo = head('foreign'), df = head('defense'), sc = head('security');
    switch (kind) {
      case 'visit': add('foreign', 1, 'Temas her zaman faydalı.'); break;
      case 'aid': add('foreign', 1, 'Nüfuzumuzu kalıcı kılar.'); add('economy', s.econ.reserves < 1500 ? -1 : 0, 'Döviz kıt; önce kendi ithalatımızı düşünelim.'); break;
      case 'arms': add('defense', 1, 'Döviz ve nüfuz getirir, sanayimizi çalıştırır.'); add('economy', 1, 'Döviz geliri değerli.'); add('foreign', CW.neighbors(s, cid).some(function (n) { return s.pairs[CW.Diplomacy.pk(n, cid)] > 40; }) ? -1 : 0, 'Komşularını ürkütür, bölgede düşman kazanırız.'); break;
      case 'threaten': add('foreign', hard(fo) ? 0 : -1, 'Kısa vadeli kazanç, uzun vadeli güven kaybı.'); add('defense', hard(df) ? 1 : 0, 'Kararlılığımızı göstermeliyiz.'); if (nato) add('party', -1, 'NATO üyesini tehdit etmek gerilimi tırmandırır.'); break;
      case 'fundLeft': var ex = 0.25 - (s.intel.q || 0.3) * 0.15; add('security', ex < 0.18 ? 1 : -1, ex < 0.18 ? 'Kanallarımız güvenli.' : 'İfşa riski %' + CW.fmt(ex * 100) + '; ağımız zayıf.'); add('foreign', -1, 'İfşa olursa ilişkimiz zarar görür.'); break;
      case 'coup': var p = c.stab > 0.45 ? 0 : CW.Diplomacy.coupChance(s, c); add('security', p >= 0.45 ? 1 : -1, p >= 0.45 ? 'Koşullar uygun, ağımız hazır.' : 'Başarı şansı düşük (~%' + CW.fmt(p * 100) + ').'); add('foreign', p >= 0.55 && !nato ? 0 : -1, 'Başarısız bir darbe yıllarca itibarımızı zedeler.'); add('defense', hard(df) && p >= 0.4 ? 1 : 0, 'Devrimci güçlere sahip çıkmalıyız.'); break;
      case 'embargo': add('economy', -1, 'Ticaret kaybı bize de zarar.'); add('foreign', hard(fo) ? 0 : -1, 'Pazarlık gücümüzü azaltır.'); break;
      case 'release': add('defense', -1, 'Stratejik derinlik kaybı.'); add('party', hard(head('party')) ? -1 : 1, hard(head('party')) ? 'Sosyalist kampın birliğini zayıflatır.' : 'Gönüllü ortaklık daha sağlamdır.'); add('foreign', 1, 'Dünyada itibarımızı artırır.'); break;
    }
    return out;
  };
  // Bakanlar kurulu: her bakanın gündemdeki en önemli görüşü (gerçek durumdan)
  Po.cabinet = function (s) {
    var out = [], e = s.econ, B = CW.Economy.brief(s);
    var add = function (k, txt) { var I = s.inst[k], h = s.chars[I.head]; if (h) out.push({ id: h.id, inst: k, title: { party: 'Parti Sekreteri', economy: 'Bakanlar Kurulu / Gosplan', foreign: 'Dışişleri', defense: 'Savunma', security: 'İçişleri / Güvenlik', science: 'Bilimler Akademisi' }[k], name: h.name, faction: h.faction, loyal: Math.round(h.loyal), skill: h.sk[D.institutions[k].skill], txt: txt }); };
    var eopt = B.options.filter(function (o) { var st = Po.stance(s, 'economy', o.id); return st && st.v > 0 && o.id !== 'keep' && !o.busy; })[0];
    add('economy', B.main ? B.main.text + (eopt ? '. Önerisi: ' + (eopt.nav ? eopt.name.charAt(0).toLocaleLowerCase('tr') + eopt.name.slice(1) : eopt.name.toLocaleLowerCase('tr')) + '.' : '.') : 'Plan hedefleri tutuyor; yatırım dengesini korumayı öneriyor.');
    var war = s.wars.filter(function (w) { return w.active && (w.suLevel >= 2 || w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); })[0];
    var dh = s.chars[s.inst.defense.head];
    add('defense', war ? war.name + ': ' + CW.Military.summary(s, war) : (e.policy.defense < 0.08 ? 'Savunma bütçesinin düşürülmesine karşı; ABD karşısında açık oluştuğunu söylüyor.' : (s.tension > 65 ? 'Gerilim yüksek; caydırıcılığa yatırım istiyor.' : (dh && dh.faction === 'mil' ? 'Tüketime kaydırılan kaynakların savunmayı zayıflatmasından endişeli.' : 'Ordu hazır; büyük bir talep yok.'))));
    var best = null; Object.keys(s.rel).forEach(function (id) { var c = s.countries[id]; if (!c || !c.alive || id === 'USA') return; var R = s.rel[id].SU; var sc = R.trust - R.econ / 2 + c.gdp / 20; if (R.trust > 10 && R.econ < 40 && (!best || sc > best.sc)) best = { id: id, sc: sc }; });
    add('foreign', s.decisions.some(function (d) { return d.prop; }) ? s.decisions.filter(function (d) { return d.prop; }).length + ' diplomatik teklif yanıt bekliyor.' : best ? CW.cname(s, best.id) + ' ile ilişkiler ekonomik işbirliğine hazır görünüyor.' : 'Batı ile gerilimin azaltılmasını öneriyor.');
    add('security', s.unrest > 10 ? 'Açık protestolar artıyor (' + CW.fmt(s.unrest, 1) + '); ek önlem istiyor.' : s.control < 50 ? 'Devlet kontrolünün zayıfladığını, raporların güvenilirliğinin düştüğünü bildiriyor.' : 'Sokaklar sakin; ancak bu memnuniyet anlamına gelmiyor.');
    var sa = s.sci.active[0]; add('science', sa ? CW.Science.def(sa.id).name + ' %' + CW.fmt(sa.prog * 100) + ' tamamlandı.' : 'Yeni bir devlet projesi için kaynak bekliyor.');
    var pend = s.pendingLaws[0]; add('party', pend ? D.laws[pend.law].name + ' uygulanıyor (' + Math.ceil(pend.left) + ' ay).' : 'Parti desteği ' + CW.fmt(s.partySupport) + '; Merkez Komitesi yeni bir tartışmalı reformu sindirmeye ' + (s.partySupport > 50 ? 'hazır.' : 'hazır değil.'));
    return out;
  };
  Po.addRepublic = function (s, cid, how) {
    var c = s.countries[cid]; if (!c) return;
    var pc = c.gdp / Math.max(0.2, c.pop);
    s.reps[cid] = { id: cid, name: c.name.replace(/ \(.*\)/, '') + ' SSC', terr: c.terr[0], terrs: c.terr.slice(), pop: c.pop, culture: c.name + ' halkı', w: { agri: c.gdp / 600 * 0.3, energy: c.gdp / 600 * 0.2, heavy: c.gdp / 600 * 0.2, consumer: c.gdp / 600 * 0.2 },
      wealth: CW.clamp(pc / 6, 0.25, 0.9), trust: how === 'voluntary' ? 70 : 25, nat: how === 'voluntary' ? 25 : 70, sat: how === 'voluntary' ? 60 : 30, autonomy: 0, invest: 0, protest: 0, status: 'member', harvest: 1, joined: s.t, how: how };
    // V0.3.1: ülkenin ekonomisi ayrı (bölgesel) hesapta tutulur; Birliğe akışlar CW.Union üzerinden.
    CW.Union.init(s, s.reps[cid], c, how);
    if (CW.Empire) CW.Empire.onJoin(s, c, how);
  };
})();
