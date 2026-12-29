// V0.3: Karar önizlemesi. Bir kararın etkisini, durumun kopyası üzerinde yalnızca ekonomi, yasalar ve halk memnuniyeti
// adımlarını işleterek tahmin eder. Hasat, dünya olayları, savaşlar ve diplomasi sabit varsayılır; rastgelelik kullanılmaz.
// Gerçek oyun durumuna hiçbir şekilde dokunmaz.
(function () {
  'use strict';
  var F = CW.Forecast = {};
  F.MONTHS = 36;
  // V0.8.4: erken uyarı sistemi F.step'i doğrudan kullanır (aylık iz için)
  F.clone = function (s) { var c = JSON.parse(JSON.stringify(s)); c._fc = true; return c; };

  // Bir aylık "sade" ilerleme: ekonomi → yasalar → beklentiler → cumhuriyet memnuniyeti
  // V0.9 (§14.4): ortak tahmin çekirdeğinde dünya akışları. Rastgelelik yok: dünya döngüsü (şok söner), petrol fiyatı
  // gerçek oyunla aynı hedefe (CW.World.oilTarget) yaklaşır, tahıl fiyatı ortalamaya döner; etki alanından döviz bugünkü
  // düzeyde sürer; anlaşmalardan gelen yardım ve kredi geri ödemeleri işler; süresi dolan anlaşmalar (Dışişleri yenileme
  // yetkisi yoksa ve uzatma dosyası cevapsız kalınca uzamıyorsa) sona erer. Ülkelerin kendisi, savaşlar ve olaylar sabit varsayılır.
  F.world = function (c) {
    var w = c.world, e = c.econ;
    if (w) { w.cycle = 0.012 * Math.sin(2 * Math.PI * c.t / 96 + (w.phase || 0)) + (w.shock || 0); w.shock = (w.shock || 0) * 0.95; }
    if (CW.World && CW.World.oilTarget) e.oilIdx += (CW.World.oilTarget(c) - e.oilIdx) * 0.05;
    e.grainPrice = CW.clamp(e.grainPrice + ((CW.Market && c.mkt && c.countries ? CW.Market.target(c, 'grain') : 1) - e.grainPrice) * 0.03, 0.6, 2.2);
    if (CW.Market && c.mkt && c.countries) CW.Market.month(c);
    e.reserves += (e.blocFx || 0) / 12;
    var renew = c.fa && c.fa.pol && c.fa.pol.renew;
    (c.treaties || []).forEach(function (t) {
      if (t.status !== 'active') return;
      if (t.months && c.t - t.start >= t.months && !(renew && t.clauses.every(function (x) { return ['trade', 'clearing', 'cultural', 'science'].indexOf(x.type) >= 0; }))) { var how = CW.Renew && CW.Renew.can(c, t) && !(t.rn && t.rn.no) && CW.Renew.byDefault(c, [t]); if (how) { CW.Renew.extend(c, t, true, how === 'lean'); return; } CW.Diplomacy.endTreaty(c, t, 'expired'); return; }
      var el = c.t - t.start;
      t.clauses.forEach(function (x) {
        if (x.until && el >= x.until) { x.live = false; return; }
        if (!x.live || x.broken) return; var X = c.countries[x.to];
        if (x.type === 'aid' && x.to === 'SU') e.reserves += x.amt / 12;
        if (x.type === 'credit' && x.from === 'SU' && !x.disb && X && el > 24 && el < 24 + (x.term || 120)) e.reserves += x.amt / (x.term || 120) * (X.stab > 0.3 ? 1 : 0.2);
      });
    });
  };
  // fxOnly (V0.10.5): yalnız döviz gerekiyorsa siyaset ve memnuniyet adımları atlanır
  F.step = function (c, fxOnly) {
    c.t++;
    F.world(c);
    CW.Economy.month(c);
    if (CW.FX && c.fx && c.fx.auto && c.countries) CW.FX.month(c, true); // V0.9.7.1: tahmin bakanlığın döviz harcamalarını da içerir
    if (CW.FX && c.fx && (c.fx.projects || []).length && c.countries) CW.FX.projectsMonth(c, true); // V0.10.2: süren büyük projelerin taksiti ve bitişi
    if (CW.Loop && c.loop && c.countries) CW.Loop.month(c, true);
    if (fxOnly) return;
    CW.Politics.tickLaws(c); CW.Reform.month(c); // V0.11.4: oyundaki sırayla; reformun kazancı yerleşir, sancısı söner (fxOnly ile çağıran bunları kendisi yürütür)
    CW.Politics.expectStep(c);
    var ctx = CW.Politics.satCtx(c), ps = 0, ss = 0;
    Object.values(c.reps).forEach(function (r) {
      if (r.status !== 'member') return;
      r.sat += (CW.clamp(CW.Politics.repSatTarget(c, r, ctx), 0, 100) - r.sat) * 0.12; r.shock = (r.shock || 0) * 0.9;
      ps += r.pop; ss += r.sat * r.pop;
    });
    c.satisfaction = ps ? ss / ps : c.satisfaction;
  };
  var snap = function (c, g0) {
    var e = c.econ;
    return { gdp: e.gdp, growth: e.growth, sat: c.satisfaction, bal: e.budget.bal, shortage: e.shortage, food: e.foodBal, res: e.reserves, ls: e.ls, infl: e.inflY || 0, inflAvg: e.inflAvg || 0, avg: g0 ? Math.pow(e.gdp / g0, 12 / Math.max(1, c._m)) - 1 : 0 };
  };
  F.facTargets = function (c) { var o = {}; Object.keys(c.factions).forEach(function (f) { var r = CW.Politics.factionTarget(c, f); o[f] = { t: r.t + (c.factions[f].shock || 0), why: r.why }; }); return o; };
  // Hizip tepkileri: 1 yıl sonraki hedef onay farkı (karar sonrası şok dahil) ve en büyük nedeni
  F.factions = function (fc) {
    var out = [], b = fc.base[12].fac, a = fc.alt[12].fac;
    Object.keys(a).forEach(function (f) {
      var d = a[f].t - b[f].t; if (Math.abs(d) < 1) return;
      var best = null, bd = 0; a[f].why.forEach(function (w, i) { var x = w[1] - (b[f].why[i] ? b[f].why[i][1] : 0); if (Math.abs(x) > Math.abs(bd)) { bd = x; best = w[0]; } });
      out.push({ f: f, name: CW.DATA.factions[f].name, d: d, why: best });
    });
    out.sort(function (x, y) { return Math.abs(y.d) - Math.abs(x.d); });
    out.party = CW.sum(out, function (x) { return (fc.str[x.f] || 0) * x.d; });
    return out;
  };
  F.run = function (c, months) {
    var g0 = c.econ.gdp, marks = {}, M = months || F.MONTHS;
    marks[0] = snap(c);
    marks[0].fac = F.facTargets(c);
    for (var m = 1; m <= M; m++) { F.step(c); c._m = m; if (m === 1 || m === 12 || m === 24 || m === M) marks[m] = snap(c, g0); if (m === 12) marks[12].fac = F.facTargets(c); }
    return marks;
  };
  // V0.11.2: tahmin, oyunun bütün durumuna bağlıdır (süren yatırımlar, sözleşmeler, anlaşmalar da). Tek tek alan saymak yerine arşivler dışındaki durumun tamamı anahtardır: her karardan sonra kendiliğinden yenilenir.
  var ARC = { history: 1, news: 1, notes: 1, reports: 1, reviews: 1, chron: 1, plog: 1 };
  var keyOf = function (s) { return JSON.stringify(s, function (k, v) { return this === s && ARC[k] ? undefined : v; }); };
  var cache = { key: null, val: null };
  F.baseline = function (s) {
    var k = keyOf(s); if (cache.key === k) return cache.val;
    var v = F.run(F.clone(s)); cache.key = k; cache.val = v; return v;
  };
  F.reset = function () { cache.key = null; cache.val = null; next.key = null; };
  // V0.10.5: üst çubuk için gelecek ay beklenen rezerv değişimi (milyon $, yaklaşık). Bir kez hesaplanır ve saklanır; ay, politika,
  // rezerv ya da etkin anlaşma maddeleri değişince yenilenir. Oyun durumuna, RNG'ye ve kimlik sayacına dokunmaz (erken uyarının hafif kopyası üzerinde çalışır).
  var next = { key: null, d: 0 };
  // Süren KGB programlarının ve istasyonlarının aylık dövizi (ortak tahmin adımı bunu içermez; KGB.month ay sonunda düşer)
  F.covert = function (s) {
    var g = s.kgb, sum = 0; if (!g || !g.prog || !CW.KGB) return 0;
    var G = CW.KGB, st = g.st || {};
    Object.keys(st).forEach(function (id) { var x = st[id], c = s.countries[id]; if (!c || !c.alive) return; if (x.build) sum += G.STBUILD[x.build.to][0] / 24; if (c.suStatus !== 'satellite' && c.suStatus !== 'soviet') sum += G.STLVL[x.lvl] || 0; });
    Object.keys(g.prog).forEach(function (id) { Object.keys(g.prog[id] || {}).forEach(function (k) { var c = CW.KGB.costOf(s, id, k, g.prog[id][k].lvl); if (sum + c <= s.econ.reserves) sum += c; }); });
    return sum;
  };
  // Etkin anlaşma maddelerinin tahmine giren alanları: sayı aynı kalsa da tür, düzey, tutar ya da yön değişirse anahtar değişir
  F.clauseKey = function (s) {
    return (s.treaties || []).filter(function (t) { return t.status === 'active'; }).map(function (t) {
      return t.clauses.filter(function (c) { return c.live && !c.broken; }).map(function (c) { return [c.type, c.lvl, c.amt, c.from, c.to].join(':'); }).join(',');
    }).join(';');
  };
  F.nextRes = function (s) {
    var W = CW.Warn, k = JSON.stringify([s.seed, s.t, s.econ, s.laws, s.pendingLaws, s.fx, s.needs, s.flags.importFreeze, CW.Loop ? CW.Loop.list(s) : 0]) + F.clauseKey(s) + F.covert(s); // üst çubuk sık çizilir: bütün durum yerine yalnız dövizi etkileyen bölümler
    if (next.key === k) return next.d;
    var c = W.leanClone(s), r0 = c.econ.reserves;
    c.rng = CW.hashStr('nx|' + s.seed + '|' + s.t) >>> 0; F.step(c, true); F.nextRuns = (F.nextRuns || 0) + 1;
    next.key = k; next.d = c.econ.reserves - r0 - F.covert(s); return next.d;
  };

  // apply(c) kopyaya kararı uygular ve CW.ok/fail döndürür (ya da hiçbir şey).
  F.compare = function (s, apply) {
    var base = F.baseline(s), c = F.clone(s), f0 = {};
    Object.keys(c.factions).forEach(function (f) { f0[f] = c.factions[f].shock || 0; });
    var bal0 = s.econ.budget.bal, res0 = s.econ.reserves, sat0 = s.satisfaction;
    var r = apply(c);
    if (r && r.ok === false) return { fail: r.msg };
    CW.Economy.computeBudget(c);
    var fac = {}; Object.keys(c.factions).forEach(function (f) { var d = (c.factions[f].shock || 0) - f0[f]; if (Math.abs(d) >= 0.5) fac[f] = d; });
    var imm = { bal: c.econ.budget.bal - bal0, res: c.econ.reserves - res0, sat: c.satisfaction - sat0, fac: fac };
    var alt = F.run(c);
    var str = {}; Object.keys(s.factions).forEach(function (f) { str[f] = s.factions[f].str; });
    return { base: base, alt: alt, imm: imm, str: str, msg: r && r.msg };
  };

  // Hazır kalıplar
  F.policy = function (s, changes) {
    return F.compare(s, function (c) {
      var bad = null;
      Object.keys(changes.policy || {}).forEach(function (k) { var r = CW.Economy.setPolicy(c, k, changes.policy[k]); if (!r.ok) bad = r; });
      if (changes.inv) { var r2 = CW.Economy.setShares(c, changes.inv); if (!r2.ok) bad = r2; }
      return bad || CW.ok();
    });
  };
  F.option = function (s, id) { return F.compare(s, function (c) { return CW.Economy.applyOption(c, id); }); };
  F.program = function (s, id) { return F.compare(s, function (c) { return CW.Economy.startProgram(c, id); }); };
  F.treasury = function(s,spec){var q=CW.Economy.treasuryQuote(s,spec);return q.ok?F.compare(s,function(c){return CW.Economy.useTreasury(c,spec);}):{fail:q.msg};};

  // Okunabilir özet satırları (arayüz için)
  F.lines = function (fc) {
    if (!fc || fc.fail) return [];
    var b1 = fc.base[12], a1 = fc.alt[12], b3 = fc.base[F.MONTHS], a3 = fc.alt[F.MONTHS];
    var pp = function (x) { return (x >= 0 ? '+' : '−') + CW.fmt(Math.abs(x * 100), 1) + ' puan'; };
    return [
      { k: 'growth', label: 'Yıllık büyüme (1 yıl sonra)', from: b1.growth, to: a1.growth, d: a1.growth - b1.growth, fmt: 'pct', txt: CW.pct(b1.growth) + ' → ' + CW.pct(a1.growth) + ' (' + pp(a1.growth - b1.growth) + ')' },
      { k: 'growth3', label: '3 yıllık ortalama büyüme', from: b3.avg, to: a3.avg, d: a3.avg - b3.avg, txt: CW.pct(b3.avg) + ' → ' + CW.pct(a3.avg) + ' (' + pp(a3.avg - b3.avg) + ')' },
      { k: 'sat', label: 'Halk memnuniyeti (1 yıl sonra)', d: a1.sat - b1.sat, txt: CW.fmt(b1.sat) + ' → ' + CW.fmt(a1.sat) + ' (' + CW.sgn(a1.sat - b1.sat, 1) + ')' },
      { k: 'sat3', label: 'Halk memnuniyeti (3 yıl sonra)', d: a3.sat - b3.sat, txt: CW.fmt(b3.sat) + ' → ' + CW.fmt(a3.sat) + ' (' + CW.sgn(a3.sat - b3.sat, 1) + ')' },
      { k: 'bal', label: 'Bütçe dengesi (yıllık)', d: fc.alt[1].bal - fc.base[1].bal, txt: CW.sgn(fc.alt[1].bal - fc.base[1].bal, 1) + ' mlr ₽/yıl' },
      { k: 'short', label: 'Kıtlık endeksi (1 yıl sonra)', d: -(a1.shortage - b1.shortage), txt: CW.fmt(b1.shortage * 100) + ' → ' + CW.fmt(a1.shortage * 100) },
      { k: 'infl', label: 'Enflasyon (1 yıl sonra, 12 aylık ortalama)', d: -(a1.inflAvg - b1.inflAvg), txt: CW.pct(b1.inflAvg) + ' → ' + CW.pct(a1.inflAvg) },
      { k: 'food', label: 'Gıda dengesi (1 yıl sonra)', d: a1.food - b1.food, txt: CW.pct(b1.food - 1) + ' → ' + CW.pct(a1.food - 1) },
      { k: 'res', label: 'Döviz rezervi (1 yıl sonra)', d: (a1.res - b1.res) / 100, txt: CW.fmt(b1.res) + ' → ' + CW.fmt(a1.res) + ' mn $' },
      { k: 'ls', label: 'Yaşam standardı (3 yıl sonra)', d: (a3.ls - b3.ls) * 10, txt: CW.fmt(b3.ls, 2) + ' → ' + CW.fmt(a3.ls, 2) }
    ];
  };
})();
