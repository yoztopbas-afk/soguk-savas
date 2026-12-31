// Dünya simülasyonu: devlet hafızası, çok boyutlu ilişkiler, hafif ülke modelleri, sömürgeler, ABD ve Çin.
(function () {
  'use strict';
  var D = CW.DATA;
  var M = CW.Memory = {};
  var W = CW.World = {};
  var NEG = { threat: 1, war: 1, intervention: 1, annex: 1, violation: 1, occupation: 1, coup: 1, split: 1, embargo: 1, boycott: 1 };

  // ---------- Devlet hafızası ----------
  var EXPS = {}, LCS = [0, 1, 2, 3, 4, 5, 6].map(function (n) { return Math.pow(0.85, n); }); // V0.10: aynı değerler önceden hesaplanır (yalnızca hız)
  M.weight = function (s, m) {
    var age = s.t - m.t, tau = (m.type === 'war' || m.type === 'occupation' || m.type === 'annex') ? 300 : 180, T = EXPS[tau] || (EXPS[tau] = []); if (!(age > 0)) age = 0;
    var x = T[age]; if (x === undefined) { x = Math.exp(-age / tau); if (age === Math.floor(age)) T[age] = x; }
    return x * LCS[Math.min(6, m.lc || 0)];
  };
  var BIG2 = { SU: 1, USA: 1 }; M.list = function (s, a, b) { return BIG2[a] || BIG2[b] ? s.memory : (s.tmem || []); }; // V0.9: üçüncü ülke hafızası ayrı listede
  M.sum = function (s, a, b) { var L = M.list(s, a, b), t = 0; for (var i = 0; i < L.length; i++) { var m = L[i]; if (m.a === a && m.b === b) t += m.mag * M.weight(s, m); } return t; };
  M.top = function (s, a, b, n) {
    return M.list(s, a, b).filter(function (m) { return m.a === a && m.b === b; }).map(function (m) { return { m: m, w: m.mag * M.weight(s, m) }; })
      .filter(function (x) { return Math.abs(x.w) > 1; }).sort(function (x, y) { return Math.abs(y.w) - Math.abs(x.w); }).slice(0, n || 5);
  };
  M.reputation = function (s, b) { // b'nin dünya genelindeki saldırganlık sicili
    var t = 0; s.memory.forEach(function (m) { if (m.b === b && NEG[m.type] && m.type !== 'split') t += -m.mag * M.weight(s, m); }); return t;
  };
  M.leaderChanged = function (s, id) { s.memory.forEach(function (m) { if (m.a === id || m.b === id) m.lc = (m.lc || 0) + 1; }); };

  // ---------- İlişkiler ----------
  W.explain = function (s, cid, sp) {
    var c = s.countries[cid], r = s.rel[cid][sp], su = sp === 'SU';
    var ix = W._ix && W._ix.s === s && W._ix.t === s.t && W._ix.n === s.memory.length ? W._ix : null;
    var counts = ix && ix.counts, pair = cid < sp ? cid + '|' + sp : sp + '|' + cid;
    var tr = [], ec = [], mi = [], th = [];
    var spIdeo = su ? CW.Politics.suIdeo(s) : -0.8;
    tr.push(['İdeolojik yakınlık', (1 - Math.abs(c.eco - spIdeo)) * 35 - 8]);
    var lz = !!CW.UsNeeds && CW.UsNeeds.loose(s, cid), bloc = CW.inBloc(s, cid); if (bloc) tr.push([bloc > 0 ? 'Doğu Bloku üyeliği' : 'Batı ittifakı üyeliği', (bloc > 0) === su ? (lz ? CW.TUNE.usn.trustLoose : 20) : lz ? -CW.TUNE.usn.trustLoose : -25]);
    var shared = counts ? (counts.shared[pair] || 0) : Object.values(s.orgs).filter(function (o) { return o.active && o.id !== 'UN' && o.members.indexOf(cid) >= 0 && o.members.indexOf(sp) >= 0; }).length;
    if (shared) tr.push(['Ortak kuruluşlar (' + shared + ')', Math.min(18, shared * 6)]);
    var tre = counts ? (counts.treaties[pair] || 0) : s.treaties.filter(function (t) { return t.status === 'active' && t.parties.indexOf(cid) >= 0 && t.parties.indexOf(sp) >= 0; }).length;
    if (tre) tr.push(['Yürürlükteki anlaşmalar (' + tre + ')', Math.min(21, tre * 7)]);
    var mem = ix ? (ix.sum[cid + '|' + sp] || 0) : M.sum(s, cid, sp); if (Math.abs(mem) > 0.5) tr.push(['Devlet hafızası', mem]);
    var soft = su ? (s.culture.soft - 45) * 0.3 * (1 - 0.5 * Math.abs(c.eco)) : (W.usSoft(s) - 50) * 0.3 * (1 - 0.5 * Math.abs(c.eco));
    tr.push([su ? 'Sovyet modelinin çekiciliği' : 'Amerikan modelinin çekiciliği', soft]);
    var aid = su ? c.aidSU : c.aidUS; if (aid > 0.1) tr.push(['Son yardımlar', Math.min(20, aid * 2)]);
    tr.push(['Tehdit algısı', -r.threat * 0.25]);
    if (su) { var fm = s.chars[s.inst.foreign.head]; if (fm) tr.push(['Dışişleri aygıtı', 3]); /* V0.9 karar A (KALİBRASYON) */ }
    else tr.push(['ABD yönetimi', (s.us.skill - 6) * 1.0]);
    var base = c.relBase && c.relBase[sp] ? c.relBase[sp] * Math.exp(-s.t / 240) : 0; if (Math.abs(base) > 0.5) tr.push(['Tarihsel arka plan (1953 öncesi)', base]);
    if (su && c.suStatus === 'satellite') tr.push(['Uydu statüsü (dayatılan yakınlık)', 8]);
    if (su && CW.Line) { var lf = CW.Line.trustTerm(s, cid); if (lf) tr.push(['Moskova ile çizgi uyumu', lf]); } // V0.10.3
    if (su) { var shd = CW.Influence.shield(s); if (shd > 0.05 && CW.Influence.leans(s, cid)) tr.push(['Sovyet korumasına güven', CW.TUNE.prot.strongTrust * shd]); }
    if (su && s.prot > 0.02 && CW.Influence.leans(s, cid)) tr.push(['Sovyet korumasına güvensizlik', -CW.TUNE.prot.trust * s.prot]); // V0.11.2: yalnız korunmak için yanımızda olanlar
    if (su && c.flags.leftLegal) tr.push(['Sol partilere yönelik yasakların gevşemesi', 3]);
    // Ekonomik ilişki
    ec.push(['Temel ticaret', 5]);
    var tc = counts ? (counts.trade[pair] || 0) : s.treaties.filter(function (t) { return t.status === 'active' && t.clauses.some(function (x) { return x.live && (x.type === 'trade' || x.type === 'clearing') && ((x.from === cid && x.to === sp) || (x.from === sp && x.to === cid)); }); }).length;
    if (tc) ec.push(['Ticaret/takas anlaşmaları', tc * 15]);
    if (su && CW.isMember(s, 'COMECON', cid)) ec.push(['Comecon', 35]);
    if (!su && CW.isMember(s, 'BW', cid)) ec.push(['Dolar sistemi (Bretton Woods)', 15 + 20 * s.us.hegemony]);
    if (su && s.us.cocom && CW.isMember(s, 'NATO', cid)) ec.push(['CoCom ihracat kısıtlamaları', -12]);
    if (c.flags['embargo_' + sp]) ec.push(['Ambargo', -25]);
    var loans = (counts ? (counts.loans[cid] || 0) : s.econ.debt.filter(function (d) { return d.lenderId === cid; }).length) + (c.loansFromSU || 0);
    if (su && loans) ec.push(['Kredi ilişkileri', Math.min(15, loans * 6)]);
    // Askerî yakınlık
    if (su) {
      if (CW.isMember(s, 'WARSAW', cid)) mi.push(['Varşova Paktı', 55]);
      var st = { satellite: 70, dependent: 55, ally: 45, strategic: 25, soviet: 90, annexed: 90 }[c.suStatus]; if (st) mi.push(['Statü: ' + W.statusName(c.suStatus), st]);
    } else {
      ['NATO', 'ANZUS', 'SEATO', 'CENTO'].forEach(function (o) { if (CW.isMember(s, o, cid)) mi.push([s.orgs[o].name, 55]); });
    }
    var arms = counts ? (counts.arms[pair] || 0) : s.treaties.filter(function (t) { return t.status === 'active' && t.clauses.some(function (x) { return x.live && (x.type === 'mil_aid' || x.type === 'security_guarantee' || x.type === 'base') && (x.from === sp && x.to === cid || x.from === cid && x.to === sp); }); }).length;
    if (arms) mi.push(['Askerî anlaşmalar', arms * 15]);
    if (c.bases.indexOf(sp) >= 0) mi.push(['Askerî üs', 15]);
    // Tehdit algısı
    var nb = W.nearPart(s, cid, sp); if (nb) th.push(['Coğrafi yakınlık ve askerî güç', nb]);
    if (su && nb && CW.orient(s, cid) < 0) { var fr = CW.Influence.shield(s); if (fr > 0.05) th.push(['Sovyet silahlanması', CW.TUNE.prot.strongFear * fr]); }
    var rep = (ix ? (ix.rep[sp] || 0) : M.reputation(s, sp)) * 0.25; if (rep > 0.5) th.push(['Saldırganlık sicili (dünya geneli)', Math.min(25, rep)]);
    var direct = -(ix ? (ix.neg[cid + '|' + sp] || 0) : CW.sum(s.memory.filter(function (m) { return m.a === cid && m.b === sp && NEG[m.type]; }), function (m) { return m.mag * M.weight(s, m); })) * 0.5;
    if (direct > 0.5) th.push(['Doğrudan tehdit ve müdahaleler', direct]);
    var guar = counts ? (counts.guar[cid + '|' + sp] || 0) : s.treaties.filter(function (t) { return t.status === 'active' && t.clauses.some(function (x) { return x.live && (x.type === 'security_guarantee' || x.type === 'nonaggression') && x.from === sp && x.to === cid; }); }).length;
    if (guar) th.push(['Güvenlik garantileri / saldırmazlık', -18 * guar]);
    if (bloc && (bloc > 0) === su) th.push(['Aynı blokta olmak', -15]);
    var sumv = function (a) { return CW.sum(a, function (x) { return x[1]; }); };
    return { trust: tr, econ: ec, mil: mi, threat: th, T: { trust: CW.clamp(sumv(tr), -100, 100), econ: CW.clamp(sumv(ec), 0, 100), mil: CW.clamp(sumv(mi), 0, 100), threat: CW.clamp(sumv(th), 0, 100) } };
  };
  W.nearPart = function (s, cid, sp) { var a = Math.max(1, s.us.mil), b = Math.max(1, s.countries.SU.mil); return W.proximity(s, cid, sp) * CW.clamp(sp === 'SU' ? s.countries.SU.mil / a : s.us.mil / b, 0.5, 1.5); };
  W.proximity = function (s, cid, sp) {
    var c = s.countries[cid]; if (!c) return 0;
    if (sp === 'SU') {
      var nbs = CW.neighbors(s, cid);
      if (nbs.indexOf('SU') >= 0) return 32;
      if (nbs.some(function (n) { var x = s.countries[n]; return x && (x.suStatus === 'satellite' || x.suStatus === 'ally'); })) return 18;
      return { europe: 10, mideast: 10, asia: 8 }[c.region] || 3;
    }
    if (c.region === 'americas') return 25;
    return c.bases.indexOf('USA') >= 0 ? 10 : 5;
  };
  W.statusName = function (st) { return { none: 'Yok', econ: 'Ekonomik ortak', partner: 'Ekonomik ortak', strategic: 'Stratejik ortak', ally: 'Askerî müttefik', dependent: 'Bağımlı müttefik', satellite: 'Uydu devlet', soviet: 'Sovyet cumhuriyeti', annexed: 'İlhak edilmiş bölge' }[st] || String(st || 'Yok'); };
  // Hafıza dizini: çift başına toplam, olumsuz toplam ve dünya geneli sicil tek geçişte (toplama sırası aynı; sonuçlar birebir aynı)
  // Yalnız eşzamanlı ilişki taramasında kullanılır; oyun durumuna veya RNG'ye yazılmaz.
  // Aynı anlaşmanın birden fazla uygun maddesi eski some() davranışı gibi bir kez sayılır.
  W.relationCounts = function (s) {
    var out = { shared: {}, treaties: {}, trade: {}, arms: {}, guar: {}, loans: {} };
    var key = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };
    var pairs = function (ids, dest) {
      var seen = {};
      ['SU', 'USA'].forEach(function (sp) { if (ids.indexOf(sp) < 0) return; ids.forEach(function (id) {
        var k = key(id, sp); if (id !== sp && !seen[k]) { dest[k] = (dest[k] || 0) + 1; seen[k] = true; }
      }); });
    };
    Object.values(s.orgs).forEach(function (o) { if (o.active && o.id !== 'UN') pairs(o.members, out.shared); });
    s.treaties.forEach(function (t) {
      if (t.status !== 'active') return; pairs(t.parties, out.treaties);
      var trade = {}, arms = {}, guar = {};
      t.clauses.forEach(function (x) {
        if (!x.live) return;
        var k = key(x.from, x.to);
        if (x.type === 'trade' || x.type === 'clearing') trade[k] = true;
        if (x.type === 'mil_aid' || x.type === 'security_guarantee' || x.type === 'base') arms[k] = true;
        if (x.type === 'security_guarantee' || x.type === 'nonaggression') guar[x.to + '|' + x.from] = true;
      });
      [[trade, out.trade], [arms, out.arms], [guar, out.guar]].forEach(function (a) { Object.keys(a[0]).forEach(function (k) { a[1][k] = (a[1][k] || 0) + 1; }); });
    });
    s.econ.debt.forEach(function (d) { if (d.lenderId) out.loans[d.lenderId] = (out.loans[d.lenderId] || 0) + 1; });
    return out;
  };
  W.memIndex = function (s) {
    var ix = { s: s, t: s.t, n: s.memory.length, sum: {}, neg: {}, rep: {}, counts: W.relationCounts(s) };
    for (var i = 0; i < s.memory.length; i++) {
      var m = s.memory[i], k = m.a + '|' + m.b, w = m.mag * M.weight(s, m);
      ix.sum[k] = (ix.sum[k] || 0) + w;
      if (NEG[m.type]) { ix.neg[k] = (ix.neg[k] || 0) + w; if (m.type !== 'split') ix.rep[m.b] = (ix.rep[m.b] || 0) + -w; }
    }
    return ix;
  };
  W.updateAllRelations = function (s, init) {
    W._ix = W.memIndex(s);
    try { W.updateAllRelations0(s, init); } finally { W._ix = null; }
  };
  W.updateAllRelations0 = function (s, init) {
    Object.keys(s.rel).forEach(function (cid) {
      var c = s.countries[cid]; if (!c || !c.alive) return;
      ['SU', 'USA'].forEach(function (sp) {
        if (cid === 'USA' && sp === 'USA') return;
        var x = W.explain(s, cid, sp), r = s.rel[cid][sp];
        if (init) {
          c.relBase = c.relBase || {}; c.relBase[sp] = r.trust - x.T.trust;
          r.econ = Math.max(r.econ, x.T.econ); r.mil = Math.max(r.mil, x.T.mil); r.threat = x.T.threat;
          if (c.relBase[sp]) r.trust = CW.clamp(x.T.trust + c.relBase[sp], -100, 100);
        } else {
          ['trust', 'econ', 'mil', 'threat'].forEach(function (k) { r[k] += (x.T[k] - r[k]) * 0.12; });
        }
      });
      c.aidSU *= 0.96; c.aidUS *= 0.96;
    });
  };
  W.usSoft = function (s) { var u = s.us; return CW.clamp(55 + (u.growth - 0.03) * 300 + (u.approval - 0.55) * 30 - u.unrest * 30 - u.weariness * 15 + (s.culture.usPrestige || 0) + (u.hegemony - 0.7) * 30, 0, 100); };

  // ---------- Dünya ekonomisi ----------
  W.world = function (s) {
    var w = s.world = s.world || { phase: CW.rnd(s, 0, 6.28), shock: 0 };
    w.cycle = 0.012 * Math.sin(2 * Math.PI * s.t / 96 + w.phase) + w.shock; w.shock *= 0.95;
    var e = s.econ;
    e.oilIdx += (W.oilTarget(s) - e.oilIdx) * 0.05;
    e.grainPrice = CW.clamp(e.grainPrice + 0.01 * CW.gauss(s) + ((CW.Market && s.mkt ? CW.Market.target(s, 'grain') : 1) - e.grainPrice) * 0.03, 0.6, 2.2);
    if (CW.Market) { CW.Market.month(s); CW.Market.crash(s); }
  };
  // V0.9: petrol fiyatı hedefi ayrı işlev — tahmin çekirdeği (CW.Forecast.world) aynı hedefi kullanır
  W.oilTarget = function (s) {
    var oilT = (s.flags.oilShock ? 1 + 2.2 * Math.exp(-(s.t - s.flags.oilShock) / 150) : 1) * (CW.isMember(s, 'OPEC', 'SAU') ? 1.15 : 1)
      * (s.flags.oilWar !== undefined ? 1 - 0.5 * Math.exp(-(s.t - s.flags.oilWar) / 90) : 1) * (s.flags.oilShock2 !== undefined ? 1 + 1.2 * Math.exp(-(s.t - s.flags.oilShock2) / 60) : 1) * (s.flags.oilBoom !== undefined ? 1 + 0.12 * Math.min(8, (s.t - s.flags.oilBoom) / 12) : 1); // V0.6: petrol savaşı, ikinci şok, 2000'ler patlaması
    if (s.orgs.OPEC && s.orgs.OPEC.active && s.orgs.OPEC.pricePol) oilT *= 1 + s.orgs.OPEC.pricePol; // V0.9: OPEC'in fiyat politikası (kuruluş gündemi)
    return oilT * (CW.Loop ? CW.Loop.oilMult(s) : 1) * (CW.Market ? CW.Market.oil(s) : 1);
  };

  // ---------- Hafif ülke modelleri ----------
  var BASEG = { europe: 0.045, asia: 0.04, mideast: 0.045, africa: 0.03, americas: 0.04, oceania: 0.035 };
  var POPG = { europe: 0.008, asia: 0.022, mideast: 0.028, africa: 0.025, americas: 0.022, oceania: 0.018 };
  // V0.11.5: Çin'de piyasa reformu Mao hayattayken başlamaz; öteki ülkelerde sınır yok
  W.canReform = function (s, c) { return c.id !== 'CHN' || !!s.flags.maoDead || !/Mao/.test(c.leader || ''); };
  // V0.11.5: hızlı büyüme yıllar geçtikçe ve kişi başı gelir ABD'ye yaklaştıkça olağan hıza iner (her ülke için aynı). c.hot: hızlı büyüyerek geçen ay
  W.cool = function (c, g, rel) { var t = CW.TUNE.hot; if (g <= t.norm) return g; return t.norm + (g - t.norm) * Math.pow(0.5, Math.max(0, (c.hot || 0) - t.free) / t.half) * CW.clamp(1 - Math.max(0, rel - t.relAt) * t.relK, t.relMin, 1); };
  W.countries = function (s) {
    var w = s.world, yr = CW.year(s.t);
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || c.id === 'SU' || c.id === 'USA') return;
      var g = BASEG[c.region] || 0.035;
      if (c.region === 'europe' && yr > 1962) g -= Math.min(0.015, (yr - 1962) * 0.001);
      if (c.id === 'JPN') g = yr < 1973 ? 0.085 : 0.04;
      if (c.gov === 'communist') g = 0.05 - Math.min(0.025, (yr - 1953) * 0.0007) + (c.flags.reformed ? 0.02 : 0);
      if (c.id === 'CHN') g = c.flags.reformed ? 0.078 : (c.flags.leap ? -0.06 : 0.042);
      if (['SAU', 'IRN', 'IRQ', 'KWT', 'LBY', 'VEN', 'ARE', 'QAT'].indexOf(c.id) >= 0) g += (s.econ.oilIdx - 1) * 0.02;
      if (CW.Polity && c.pol) { // V0.9 (§13.3): yatırım ortamı, eğitim, borç ve reformlar güç odaklarından ve yönetimden
        var bz = CW.Polity.get(c, 'biz'), rf = CW.Polity.get(c, 'reform'), mid = CW.Polity.get(c, 'mid');
        g += (bz && c.pol.coal.indexOf('biz') >= 0 ? 0.004 : 0) + (rf && c.pol.coal.indexOf('reform') >= 0 ? (c.gov === 'communist' ? 0.006 : 0.003) : 0) + (mid ? mid.sup * 0.01 : 0) - Math.min(0.01, (c.debt || 0) / Math.max(1, c.gdp) * 0.02) - (c.flags.unSanction && s.t - c.flags.unSanction < 24 ? 0.005 : 0);
        if (c.id === 'CHN' && !c.flags.reformed && rf && c.pol.coal.indexOf('reform') >= 0 && rf.inst > 0.45 && CW.year(s.t) > 1965 && CW.chance(s, 0.01) && W.canReform(s, c)) c.flags.reformed = s.t; // reformcular güçlenirse piyasa reformu
      }
      g += w.cycle * 0.6 + (c.stab - 0.6) * 0.04 + Math.min(0.015, (c.aidSU + c.aidUS) / Math.max(1, c.gdp) * 0.5) - c.warDamage * 0.1 + (c.recon > 0 ? 0.02 : 0);
      g += Math.min(0.006, 0.002 * s.treaties.filter(function (t) { return t.status === 'active' && t.parties.indexOf(c.id) >= 0; }).length);
      if (Object.values(s.orgs).some(function (o) { return o.active && (o.ben.customs || o.ben.clearing) && o.members.indexOf(c.id) >= 0; })) g += 0.004;
      if (c.flags.embargo_USA) g -= 0.01;
      // V0.4: yakınsama — sınıra (ABD'nin kişi başı gelirine) yaklaştıkça büyüme yavaşlar; yoksul ama istikrarsız ülkeler yakalayamaz
      var US = s.countries.USA, pcU = s.us.gdp / Math.max(1, US ? US.pop : 160), rel = (c.gdp / Math.max(0.1, c.pop)) / pcU;
      if (c.hot === undefined && s.t > 120 && c.g > CW.TUNE.hot.at) c.hot = c.flags.reformed ? Math.min(300, s.t - c.flags.reformed) : 60; // eski kayıt: bugünkü büyüklük değişmez, geçmiş hızlı yıllar sayılır
      g = W.cool(c, g, rel);
      g = Math.min(g, 0.018 + 0.07 * Math.max(0, 1 - rel) * CW.clamp(c.stab / 0.6, 0.4, 1.1));
      if (rel > 1.05) g = Math.min(g, 0.015);
      c.g = c.g + (g - c.g) * 0.1; if (c.g > CW.TUNE.hot.at) c.hot = (c.hot || 0) + 1; else if (c.hot) { c.hot--; if (!c.hot) delete c.hot; }
      c.gdp *= 1 + c.g / 12; c.pop *= 1 + (POPG[c.region] || 0.015) / 12;
      c.warDamage *= 0.97; if (c.recon) c.recon--;
      var milT = Math.sqrt(c.gdp) * (0.6 + (s.rel[c.id] ? s.rel[c.id].SU.threat / 60 : 0)) + (c.milAid || 0) + (c.foreignMilAid || 0);
      c.mil += (milT - c.mil) * 0.01; c.milAid = (c.milAid || 0) * 0.98; c.foreignMilAid = (c.foreignMilAid || 0) * CW.TUNE.dip.foreignArmsRetain;
      // İstikrar
      var legit = { democracy: 0.08, monarchy: 0.0, communist: 0.02, military: -0.05, authoritarian: -0.02, colonial: 0 }[c.gov] || 0;
      var polar = c.gov !== 'communist' ? Math.max(0, c.left - 0.3) * 0.5 : Math.max(0, 0.6 - c.left) * 0.3;
      var base = CW.Polity && c.pol ? CW.Polity.stabBase(s, c) : 0.55 + legit - polar; // V0.9: odaklar, koalisyon ve meşruiyet
      var stT = base + (c.g - 0.03) * 4 - (c.subv || 0) - (W.atWar(s, c.id) ? 0.15 : 0) + (c.suStatus === 'satellite' ? -0.05 + s.control / 1000 : 0);
      // V0.4: uydu ülkelerde destalinizasyon sarsıntısı ve ulusal tepki; Küba'da 26 Temmuz hareketi
      if (c.suStatus === 'satellite') stT -= (yr < 1957 ? 0.14 : yr < 1962 ? 0.08 : 0.04) + (s.flags.destalin && s.t - s.flags.destalin < 36 ? 0.18 : 0) + Math.max(0, (CW.Diplomacy.PRIDE[c.id] || 0) - 15) * 0.003;
      if (c.id === 'CUB' && c.gov === 'military' && yr >= 1956 && yr <= 1960) stT -= 0.22;
      // V0.4.1: Avusturya'daki dört güç işgali Moskova antlaşmayı ertelese de sonsuza dek sürmez
      c.stab += (CW.clamp(stT, 0.02, 0.98) - c.stab) * 0.05; c.subv = (c.subv || 0) * 0.95;
      // Sol hareketlerin gücü (yerel koşullar belirleyici)
      var poor = CW.clamp(1 - c.gdp / Math.max(0.1, c.pop) / 6, 0, 1);
      var cpx = c.cp || { org: 0.2 };
      var leftT = 0.06 + poor * 0.18 + cpx.org * 0.12 + (c.dep || 0) * 0.002 + (s.culture.soft - 45) * 0.002 * (c.region === 'europe' ? 0.6 : 1) + (c.flags.leftLegal ? 0.03 : 0) + (c.gov === 'communist' ? 0.5 : 0) - (c.gov === 'military' || c.gov === 'authoritarian' ? 0.04 : 0) + (c.leftFund || 0);
      c.left += (CW.clamp(leftT, 0.01, 0.95) - c.left) * 0.015; c.leftFund = (c.leftFund || 0) * 0.97;
      // Hükümet değişikliği
      if (c.stab < 0.3 && CW.chance(s, 0.015 + (0.3 - c.stab) * 0.08)) W.govChange(s, c);
      // Sosyalist reform (bağımsız karar)
      if (c.gov === 'communist' && !c.flags.reformed && yr > 1960 && c.suStatus !== 'satellite' && CW.chance(s, 0.0015 * (c.id === 'CHN' && W.canReform(s, c) ? 15 : 1)) && W.canReform(s, c)) {
        c.flags.reformed = s.t; CW.news(s, c.name + ' kapsamlı ekonomik reformlara başladı', { su: c.name + ' sosyalist inşada yeni yöntemler deniyor.', west: c.name + ' piyasa mekanizmalarına kapı aralıyor.', nam: c.name + ' kendi kalkınma yolunu arıyor.' }, 2);
      }
    });
    W.china(s);
  };
  W.atWar = function (s, id) { return s.wars.some(function (w) { return w.active && (w.a.indexOf(id) >= 0 || w.b.indexOf(id) >= 0); }); };
  W.govChange = function (s, c, forced) {
    if (!forced && c.suStatus === 'satellite' && c.flags && c.flags.garrison > s.t) { c.stab = Math.max(c.stab, 0.32); return; } // V0.5.1: Sovyet garnizonu kukla yönetimi ayakta tutar
    if (CW.Regime && CW.Polity && CW.Polity.real(c)) return CW.Regime.change(s, c, { forced: forced }); // V0.9: sonucu odaklar belirler
    var oldGov = c.gov, us = s.us;
    var leftP = c.left * (1 + (c.suBacked || 0)) * (c.region === 'europe' && c.suStatus === 'none' ? 0.5 : 1);
    var rightP = (1 - c.left) * 0.5 * (1 + (c.usBacked || 0) + (c.bases.indexOf('USA') >= 0 ? 0.5 : 0));
    var left = forced ? forced === 'left' : CW.rng(s) * (leftP + rightP) < leftP;
    if (c.suStatus === 'satellite' && !forced) left = CW.rng(s) < 0.3; // uydu ülkede reformcu-milliyetçi çıkış
    if (left) {
      c.gov = c.left > 0.45 || c.suBacked > 0.5 ? 'communist' : 'authoritarian'; c.eco = CW.clamp(c.eco + 0.6, -1, 1);
      c.leader = c.gov === 'communist' ? 'Devrimci yönetim' : 'Milliyetçi-solcu yönetim';
      c.relBase = c.relBase || {}; c.relBase.SU = (c.relBase.SU || 0) + 25; c.relBase.USA = (c.relBase.USA || 0) - 25;
      if (c.suStatus === 'satellite') { c.gov = 'communist'; c.leader = 'Reformcu-milliyetçi parti yönetimi'; c.eco = 0.5; c.relBase.SU -= 40; }
    } else {
      c.gov = 'military'; c.eco = CW.clamp(c.eco - 0.5, -1, 1); c.leader = 'Askerî cunta';
      c.relBase = c.relBase || {}; c.relBase.SU = (c.relBase.SU || 0) - 20; c.relBase.USA = (c.relBase.USA || 0) + 15;
      if (c.usBacked > 0.3) { CW.remember(s, c.id, 'USA', 'coup', 10, 'ABD destekli darbe yeni rejimi iktidara getirdi'); CW.tens(s, 2); }
      if (c.suStatus === 'satellite') { if (CW.Needs) CW.Needs.mark(s, c, 'askerî darbe oldu'); c.suStatus = 'none'; }
    }
    c.stab = 0.45; c.govSince = s.t; c.suBacked = 0; c.usBacked = 0;
    M.leaderChanged(s, c.id);
    var how = left ? (c.gov === 'communist' ? 'devrim' : 'yönetim değişikliği') : 'askerî darbe';
    CW.hist(s, CW.ek(c.name, 'de') + ' ' + how + ' (' + oldGov + ' → ' + c.gov + ').', 2, 'world');
    CW.news(s, CW.ek(c.name, 'de') + ' ' + how, {
      su: left ? c.name + ' halkı emperyalist kuklaları devirdi.' : CW.ek(c.name, 'de') + ' CIA destekli cunta halkın iradesini çiğnedi.',
      west: left ? CW.ek(c.name, 'de') + ' kaos: komünist etkisindeki gruplar iktidarı ele geçirdi.' : CW.ek(c.name, 'de') + ' ordu düzeni yeniden sağladı.',
      nam: CW.ek(c.name, 'deki') + ' iktidar değişikliği bölgesel dengeleri sarsıyor.' }, 2, 'world');
    CW.note(s, 'world', c.name + ': ' + how, 'Yeni yönetim: ' + c.leader, 'country:' + c.id);
  };
  W.china = function (s) {
    var c = s.countries.CHN; if (!c || !c.alive) return;
    if (false && !s.flags.maoDead && CW.year(s.t) >= 1960 && CW.chance(s, 0.00005 * Math.exp(0.09 * (CW.year(s.t) - 1893)) / 12)) {
      s.flags.maoDead = s.t; c.leader = 'Kolektif parti yönetimi'; M.leaderChanged(s, 'CHN');
      CW.hist(s, 'Mao Zedong öldü.', 3, 'world'); CW.news(s, 'Mao Zedong öldü; Pekin\'de iktidar geçişi', null, 3);
    }
    if (!s.flags.chinaSuper && c.gdp > s.us.gdp * 0.45 && c.mil > 55) {
      s.flags.chinaSuper = s.t; CW.hist(s, 'Çin bağımsız bir süper güç olarak yükseldi.', 3, 'world');
      CW.news(s, 'Çin süper güç statüsüne yükseldi', { su: 'Çin\'in yükselişi sosyalizmin gücünü gösteriyor; ancak Pekin kendi yolunu izliyor.', west: 'Çin\'in yükselişi iki kutuplu düzeni bitiriyor.', nam: 'Çok kutuplu dünya Üçüncü Dünya\'ya yeni seçenekler sunuyor.' }, 3);
    }
    // Çin–Sovyet ayrılığı (koşullu)
    var tr = s.rel.CHN.SU.trust;
    // Ülke AI'si ay sonunda statüyü düşürmüş olabilir; nüfuz katmanındaki önceki statü
    // gerçek ittifakın geçen ay var olduğunu gösterir. İdeolojik kopuş bu sıra farkında kaybolmaz.
    var justLeft = c.suStatus === 'none' && c.flags.lastSt === 'ally' && c.gov === 'communist' && !s.flags.maoDead && (s.flags.destalin || s.flags.sinoPolemic);
    if ((c.suStatus === 'ally' || justLeft) && tr < -15 && !s.flags.sinoSplit) {
      s.flags.sinoSplit = s.t; c.suStatus = 'none'; CW.remember(s, 'CHN', 'SU', 'split', -30, 'Çin–Sovyet ayrılığı');
      CW.hist(s, 'Çin–Sovyet ittifakı çöktü.', 3, 'world');
      CW.news(s, 'Pekin Moskova ile ideolojik kopuşu ilan etti', { su: 'Çin yönetiminin sekter tutumu sosyalist kampın birliğine zarar veriyor.', west: 'Komünist blokta büyük çatlak: Çin Moskova\'ya meydan okuyor.', nam: 'Sosyalist dünyada iki merkez doğuyor.' }, 3);
      CW.note(s, 'diplomacy', 'Çin–Sovyet ayrılığı', 'Çin ittifaktan çekildi.', 'country:CHN', true);
    }
  };

  // ---------- Sömürgeler ve bağımsızlık ----------
  var COLREG = W.COLREG = { KHM: 'asia', LAO: 'asia', VNN: 'asia', VNS: 'asia', MYS: 'asia', BRN: 'asia', TLS: 'asia', CYP: 'mideast', NCY: 'mideast', KWT: 'mideast', ARE: 'mideast', QAT: 'mideast', BLZ: 'americas', GUY: 'americas', JAM: 'americas', TTO: 'americas', BHS: 'americas', SUR: 'americas', FLK: 'americas', NCL: 'oceania', VUT: 'oceania', FJI: 'oceania', SLB: 'oceania' };
  var GROUP = { NCY: 'CYP', SSD: 'SDN', SML: 'SOM' };
  W.colonies = function (s) {
    var yr = CW.year(s.t);
    Object.keys(s.colonies).forEach(function (t) {
      var col = s.colonies[t]; if (GROUP[t] || t === 'VNN' || t === 'VNS') return;
      if (s.terr[t] !== col.owner) { delete s.colonies[t]; return; }
      var owner = s.countries[col.owner];
      var gr = 0.0015 + (yr >= 1955 ? 0.0025 : 0) + (yr >= 1958 ? 0.002 : 0) + (owner && owner.stab < 0.5 ? 0.002 : 0) + CW.colSup(col) * 0.009 + (W.atWar(s, col.owner) ? 0.001 : 0);
      if (col.owner === 'PRT' || col.owner === 'ESP') gr *= 0.6;
      if (t === 'FLK') gr = 0;
      col.pr += gr;
      if (col.pr >= 1 && !col.war) W.decolonize(s, t);
    });
  };
  W.decolonize = function (s, t) {
    var col = s.colonies[t], owner = s.countries[col.owner];
    var violent = (col.owner === 'FRA' && (t === 'DZA' || t === 'CMR')) || col.owner === 'PRT' || (col.owner === 'GBR' && t === 'KEN' && CW.rng(s) < 0.5);
    if (violent && !col.warDone) { col.war = true; CW.Military.colonialWar(s, t); return; }
    W.independence(s, t);
  };
  // V0.9 (§7.9): yeni devletin karakterini bağımsızlık hareketi belirler. SSCB desteğiyle silahlı mücadele ve güçlü sol →
  // sosyalist; destek ya da silahlı mücadele → milliyetçi-solcu; destek yok → Batı yanlısı ya da tarafsız. Yeni devlet yüksek
  // egemenlikle doğar ve SSCB'ye otomatik bağlanmaz. o: { armed, ins (kurtuluş cephesi), won }
  W.independence = function (s, t, gov, o) {
    o = o || {};
    var col = s.colonies[t]; if (!col) return null;
    var owner = s.countries[col.owner];
    var terrs = [t].concat(Object.keys(GROUP).filter(function (k) { return GROUP[k] === t; }));
    var id = t;
    var sup = CW.colSup(col), left = CW.clamp(0.15 + sup * 0.45 + (s.culture.soft - 45) * 0.004, 0.02, 0.9);
    var armed = !!(o.armed || (s.colonies[t] && s.colonies[t].warDone)), insL = o.ins ? (o.ins.left || 0) : 0;
    if (armed) left = CW.clamp(left + 0.1 + insL * 0.3, 0.02, 0.9);
    var ideo = CW.clamp(-0.2 + left * 0.8 + CW.rnd(s, -0.25, 0.25), -0.8, 0.8);
    var char = gov || (armed && sup > 0.4 && left >= 0.35 ? 'communist' : (sup > 0.25 || armed) && ideo > -0.1 ? 'natleft' : ideo > 0.35 ? 'natleft' : (COLREG[t] === 'mideast' && CW.rng(s) < 0.4 ? 'monarchy' : CW.rng(s) < 0.6 ? 'democracy' : 'authoritarian'));
    var c = { id: id, name: col.name.replace(/ \(.*\)/, ''), terr: [], region: COLREG[t] || 'africa', gov: char, eco: char === 'communist' ? Math.max(ideo, 0.6) : ideo, gdp: 0, pop: 0, mil: 0.5, stab: 0.5, suStatus: 'none', leader: 'Bağımsızlık önderleri',
      g: 0.035, left: left, from: col.owner, sov: armed ? 0.88 : 0.75, debt: 0, bases: [], flags: { newState: s.t }, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 };
    var eski = c.name; if (CW.Names) c.name = CW.Names.due(s, c, armed) || eski; // V0.12: bağımsızlıkta ad değişimi (tarihte tek satır)
    terrs.forEach(function (x) {
      if (s.terr[x] !== col.owner && x !== t) return;
      if (CW.Land) CW.Land.keep(s, x, col.owner); var q = CW.Land.col(s, x); c.gdp += q.gdp; c.pop += q.pop; // V0.11.4: elden çıkmış bölgenin payı yeni devlete yazılmaz
      s.terr[x] = id; c.terr.push(x); if (owner) owner.terr = owner.terr.filter(function (y) { return y !== x; }); delete s.colonies[x];
    });
    if (owner) { owner.gdp *= 0.995; }
    s.countries[id] = c;
    s.rel[id] = { SU: { trust: Math.min(45, 10 + sup * 50 + (char === 'communist' ? 10 : 0)), econ: 5, mil: 0, threat: 10 }, USA: { trust: char === 'communist' ? -15 : char === 'natleft' ? 0 : 10, econ: 15, mil: 0, threat: 5 } };
    if (o.ins && s.rel[o.ins.id]) s.rel[id].SU.trust = Math.max(s.rel[id].SU.trust, Math.min(45, s.rel[o.ins.id].SU.trust));
    if (char === 'communist') { c.leader = 'Ulusal kurtuluş cephesinin parti yönetimi'; } else if (char === 'natleft') c.leader = armed ? 'Kurtuluş cephesi hükümeti' : 'Bağımsızlık hareketinin hükümeti';
    if (CW.Leaders) CW.Leaders.ensureProfile(s, c);
    if (owner) CW.remember(s, id, col.owner, col.war ? 'war' : 'occupation', col.war ? -30 : -12, 'Sömürge yönetimi');
    if (col.suSupport) CW.remember(s, id, 'SU', 'aid', 15, 'Bağımsızlık mücadelesine Sovyet desteği');
    if (s.orgs.UN) CW.Diplomacy.joinOrg(s, 'UN', id, true);
    CW.hist(s, (eski !== c.name ? eski + ', ' + c.name + ' adıyla' : c.name) + ' bağımsızlığını kazandı.', 2, 'world');
    CW.news(s, c.name + ' bağımsız oldu', { su: c.name + ' halkı sömürgecilik zincirini kırdı. Sovyet halkı yeni devleti selamlıyor.', west: c.name + ' bağımsızlığa kavuştu; Batı ile bağların sürmesi bekleniyor.', nam: 'Bağlantısız dünyaya yeni bir üye: ' + c.name + '.' }, 2, 'world');
    CW.note(s, 'world', c.name + ' bağımsız oldu', 'Yeni devletle ilişki kurma fırsatı.', 'country:' + id);
    return c;
  };

  // ---------- ABD ----------
  var U = CW.US = {};
  // V0.11.2: pahalı petrolün ABD'ye etkisi. Ekonomi yıllar içinde tasarruf ve yeni kaynakla kısmen uyum sağlar; önceden tek kriz büyümeyi onlarca yıl kısıyordu.
  U.oilHit = function (s) { var u = s.us, x = Math.max(0, s.econ.oilIdx - 1); return Math.max(0, x - CW.TUNE.usoil.share * Math.max(0, (u.oilSm === undefined ? 1 : u.oilSm) - 1)); };
  U.month = function (s) {
    var u = s.us, w = s.world, yr = CW.year(s.t); u.oilSm = u.oilSm === undefined ? s.econ.oilIdx : u.oilSm + (s.econ.oilIdx - u.oilSm) / CW.TUNE.usoil.months;
    var social = 0.06 + Math.min(0.05, Math.max(0, yr - 1960) * 0.0018);
    var own = CW.USPol ? CW.USPol.econ(s) : { rev: 0, mon: 0, drag: 0, appr: 0, unrest: 0, cut: 0 }; // V0.10.1: ABD'nin kendi programlarının bedeli ve kazanımı
    var gT = 0.033 - own.drag + w.cycle - 0.05 * Math.max(0, u.defense - 0.10) - 0.3 * Math.max(0, u.infl - 0.05) - 0.005 * u.weariness + 0.012 * (u.hegemony - 0.7) - 0.006 * U.oilHit(s) - (u.crisis.recession ? 0.04 : 0) + (u.crisis.stimulus ? 0.01 : 0) - u.unrest * 0.01;
    if (yr > 1970) gT -= 0.002;
    gT += 0.003 * CW.clamp(s.sci.us.computing - 4, 0, 2) + 0.002 * CW.clamp(u.hegemony - 0.5, 0, 0.5) * 2; // V0.9 (§13.3): ABD'nin kendi verimlilik dinamiği (bilgi teknolojisi, dünya pazarı)
    if (yr < 1961 && u.growth > 0.015) gT -= 0.014;
    if (yr >= 1961 && yr <= 1969) gT += 0.008; // V0.7: 1960'ların uzun genişlemesi (tarih çizgisi testi)
    if (yr >= 1983 && yr <= 1989) gT += 0.005; // V0.7: 1980'lerin toparlanması // V0.7: 1954, 1958 ve 1960 durgunlukları (tarih çizgisi testi)
    u.growth += (gT - u.growth) * 0.12;
    u.gdp *= 1 + u.growth / 12;
    var iT = 0.02 + (0.5 * Math.max(0, u.deficit - 0.025) + (u.flags && u.flags.goldShock ? 0.02 : 0)) * (1 - own.mon) + 0.015 * U.oilHit(s) - (u.crisis.recession ? 0.02 : 0);
    u.infl += (iT - u.infl) * 0.06;
    var rT = CW.clamp(0.01 + 1.5 * u.infl + 0.5 * (u.growth - 0.03) - 0.01 * (u.hegemony - 0.5) + (u.crisis.volcker ? 0.06 : 0), 0.005, 0.2);
    u.rate += (rT - u.rate) * 0.1;
    u.unemp += (CW.clamp(0.045 - (u.growth - 0.03) * 0.8, 0.02, 0.15) - u.unemp) * 0.08;
    var rev = 0.185 + Math.min(0.05, Math.max(0, yr - 1960) * 0.0016) + (u.deficit > 0.04 ? 0.01 : 0) + own.rev;
    u.deficit = u.defense + u.aid + social + u.debt * u.rate * 0.7 - rev;
    u.debt = Math.max(0.1, u.debt + u.deficit / 12 - u.debt * (u.growth + u.infl) / 12 + (u.hegemony < 0.4 ? u.debt * 0.001 : 0));
    // Hegemonya: dolar ağı vs alternatif ağlar
    // Aynı kapsam: iki ödeme ağının da kendi ülkesindeki üretimi sayılır.
    // SSCB alt ağında tam sayılırken ABD'yi dolar ağından dışlamak asimetrik olurdu.
    var dollar = u.gdp, alt = 0, tot = 0, integration = CW.Statesmanship ? CW.Statesmanship.integrations(s) : null;
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || c.id === 'USA') return; var g = c.id === 'SU' ? s.econ.gdp * 3.8 : c.gdp; tot += g;
      dollar += g * (CW.Statesmanship ? CW.Statesmanship.dollarIntegration(s, c.id) : 0);
      alt += g * (CW.Statesmanship ? CW.Statesmanship.integration(s, c.id, integration) : (c.id === 'SU' ? 1 : 0));
    });
    var share = u.gdp / (u.gdp + tot);
    var hT = CW.clamp(0.25 + 0.55 * dollar / Math.max(1, dollar + alt) + 0.4 * (share - 0.3) - (u.flags && u.flags.goldShock ? 0.05 : 0) - (u.debt > 1.2 ? 0.1 : 0), 0.1, 0.95);
    u.hegemony += (hT - u.hegemony) * 0.01;
    // Onay ve toplum
    var rally = u.rally || 0; u.rally = rally * 0.9;
    var aT = 0.52 + (u.growth - 0.03) * 4 - (u.infl - 0.02) * 3 - (u.unemp - 0.045) * 3 - u.weariness * 0.3 + rally - (s.culture.buzz || 0) * 0.004 + (s.t - u.since < 8 ? 0.08 : 0) - u.unrest * 0.2 - own.appr;
    u.approval += (CW.clamp(aT, 0.1, 0.9) - u.approval) * 0.1;
    u.weariness = CW.clamp(u.weariness * 0.985 + (u.casualties || 0) * 0.002, 0, 1); u.casualties = (u.casualties || 0) * 0.5;
    var unT = 0.05 + (yr >= 1962 && yr <= 1972 ? 0.1 : 0) + u.weariness * 0.2 + Math.max(0, u.infl - 0.05) * 2 + Math.max(0, u.unemp - 0.06) * 2 - (u.reformCivil ? 0.08 : 0) + own.unrest;
    u.unrest += (CW.clamp(unT, 0, 1) - u.unrest) * 0.05;
    u.mil += (u.gdp * u.defense / (1600 * 0.13) * 100 * (0.7 + 0.15 * s.sci.us.defense) - u.mil) * 0.02;
    // Bilim
    var boost = u.spaceBoost || 0;
    var USB = { computing: 0.095, industry: 0.085, agri: 0.08, medicine: 0.085, transport: 0.08, energy: 0.078, space: 0.07, defense: 0.08 }; // V0.9: ABD biliminin kendi ivmesi (KALİBRASYON)
    Object.keys(s.sci.us).forEach(function (f) { s.sci.us[f] += ((USB[f] || 0.075) + 0.06 * CW.clamp(s.sci.lvl[f] - s.sci.us[f], 0, 2) + (f === 'space' ? 0.03 + boost * CW.TUNE.sci.usFirst : 0) + (f === 'computing' ? 0.025 : 0)) / 12 * (u.gdp / 1600) ** 0.3; });
    Object.keys(D.usRace).forEach(function (k) {
      var R = s.sci.race[k]; if (R.us !== null) return; var d = D.usRace[k];
      var lvl = k === 'network' ? s.sci.us.computing : s.sci.us.space;
      if (lvl >= d.need) s.sci.usProg[k] += d.base * (1 + boost) * (u.posture === 'detente' ? 0.8 : 1);
      if (s.sci.usProg[k] >= 1) U.achieve(s, k);
    });
    u.spaceBoost = boost * 0.995;
    // Seçimler (Kasım, 4 yılda bir)
    if (CW.monthOf(s.t) === 10 && yr % 4 === 0) U.election(s);
    // Stratejik duruş (6 ayda bir)
    if (s.t % 6 === 3) U.posture(s);
    var defT = { containment: 0.095, rollback: 0.115, detente: 0.075 }[u.posture] + (CW.Rivals ? CW.Rivals.mult(s, 'arms') : 0) + (s.wars.some(function (w) { return w.active && w.usLevel >= 5; }) ? 0.03 : 0) + (u.sputnikShock || 0) + (CW.Real ? CW.Real.usArms(s) : 0) - own.cut;
    if (s.flags.usIsolation) defT = 0.045; // V0.9.6.1: dünyadan çekilen ABD savunmayı keser
    u.defense += (defT - u.defense) * 0.02; u.defense = CW.clamp(u.defense, 0.03, 0.25); u.sputnikShock = (u.sputnikShock || 0) * 0.99; // V0.8.2: tarihsel taban/tavan
    // Kriz tepkileri ve reformlar
    U.crisisResponse(s);
    U.ai(s);
  };
  U.achieve = function (s, k) {
    var R = s.sci.race[k]; R.us = s.t; var first = R.su === null;
    var nm = D.raceNames[k];
    s.culture.usPrestige = (s.culture.usPrestige || 0) + (first ? 8 : 3);
    CW.hist(s, 'ABD: ' + nm + (first ? ' (dünyada ilk)' : '') + '.', first ? 3 : 1, 'science');
    CW.news(s, 'ABD ' + nm.toLocaleLowerCase('tr') + ' başarısını duyurdu', { su: first ? 'Amerikan propagandası uzay başarısını abartıyor; Sovyet bilimi yakında cevap verecek.' : 'ABD, Sovyet biliminin yıllar önce açtığı yolu izliyor.', west: first ? 'Amerika uzayda öncülüğü ele geçirdi!' : 'ABD de başardı: yarış kızışıyor.', nam: 'Uzay yarışında yeni aşama.' }, first ? 3 : 1, 'science');
    if (first) { s.culture.buzz = (s.culture.buzz || 0) - 2; CW.note(s, 'science', 'ABD uzay yarışında önde: ' + nm, '', 'science'); }
  };
  U.election = function (s) {
    var u = s.us, yr = CW.year(s.t);
    var incP = u.party, inc = D.usPool.filter(function (p) { return p.id === u.pres; })[0];
    var termLimited = s.t - u.since >= 90;
    var pInc = CW.sig((u.approval - 0.48) * 9 + (termLimited ? -0.3 : 0.4) + (CW.USPol ? CW.USPol.electionTilt(s) : 0));
    if (s.uspol) s.uspol.signal = null;
    var winParty = CW.rng(s) < pInc ? incP : (incP === 'R' ? 'D' : 'R');
    var pick = function (party) {
      if (!termLimited && winParty === incP && party === incP && inc) return inc;
      var pool = D.usPool.filter(function (p) { var a = yr - p.born; return p.party === party && a >= 42 && a <= 72 && !(u.used[p.id] >= 2) && p.id !== u.pres; });
      pool.sort(function (a, b) { return Math.abs(yr - a.born - 55) - Math.abs(yr - b.born - 55); });
      if (pool.length && CW.rng(s) < 0.85) return pool[0];
      var N = ['Thomas Hale', 'Robert Whitman', 'James Corrigan', 'Edward Lansing', 'Walter Brooks', 'Margaret Ellison', 'Henry Calloway', 'Daniel Mercer'];
      return { id: 'fict' + s.t, name: CW.pick(s, N) + ' (kurgusal)', born: yr - 55, party: party, hawk: CW.rnd(s, -0.5, 0.9), skill: Math.round(CW.rnd(s, 4, 8)) };
    };
    var winner = pick(winParty);
    var changed = winner.id !== u.pres;
    if (changed) {
      u.terms[u.terms.length - 1].to = s.t; u.terms.push({ name: winner.name, party: winParty, from: s.t + 2, to: null });
      u.pres = winner.id; u.presName = winner.name; u.party = winParty; u.hawk = winner.hawk; u.skill = winner.skill; u.since = s.t + 2; u.used[winner.id] = 2;
      M.leaderChanged(s, 'USA'); if (CW.USPol && CW.USPol.newAdmin) CW.USPol.newAdmin(s);
    } else u.used[winner.id] = (u.used[winner.id] || 1) + 1;
    // V0.10.2: yeni başkan kazandığı oyla göreve başlar (önceden eskisinin %10'luk onayını devralıyordu); yeniden seçilen küçük bir artış alır.
    // Yalnız onay değişir: sonuç alamazsa U.month birkaç ayda ekonomik gerçeğe indirir. Kongre'deki şansı USPol.voteOdds bu onaydan okur.
    var TP = CW.TUNE.uspres, sh = 0.5 + (pInc - 0.5) * TP.voteK; u.vote = CW.round(CW.clamp(winParty === incP ? sh : 1 - sh, TP.voteMin, TP.voteMax), 3);
    u.approval = changed ? u.vote : Math.min(0.9, Math.max(0.05, u.approval) + TP.again);
    var pn = winParty === 'R' ? 'Cumhuriyetçi' : 'Demokrat';
    CW.hist(s, 'ABD seçimleri: ' + winner.name + ' (' + pn + ') ' + (changed ? 'kazandı.' : 'yeniden seçildi.'), 2, 'world');
    CW.news(s, 'ABD\'de ' + winner.name + ' ' + (changed ? 'başkan seçildi' : 'ikinci döneme başladı'), { su: 'ABD seçimleri tekelci sermayenin iki partisi arasında bir tercihten ibaret.', west: 'Amerikan halkı ' + CW.ek(winner.name, 'i') + ' seçti; yeni yönetim Moskova\'ya karşı tutumunu belirleyecek.', nam: 'Washington\'daki yönetim değişikliği yardım politikalarını etkileyebilir.' }, 2);
    CW.note(s, 'world', 'ABD seçimleri: ' + winner.name, 'Oy payı: %' + CW.fmt(u.vote * 100) + ' — Parti: ' + pn + ' — Şahinlik: ' + CW.fmt(winner.hawk * 100) + '/100 (tahmini)', 'country:USA');
  };
  U.threat = function (s) {
    var u = s.us, su = s.countries.SU;
    var infl = CW.sum(Object.keys(s.rel), function (id) { return CW.orient(s, id) > 0.3 ? 1 : 0; });
    return CW.clamp((su.mil / Math.max(1, u.mil)) * 40 + infl * 0.8 + s.tension * 0.3, 0, 100);
  };
  U.posture = function (s) {
    var u = s.us, th = U.threat(s), old = u.posture;
    var det = (s.tension > 68 ? 0.4 : 0) + (u.weariness > 0.45 ? 0.3 : 0) + (u.approval < 0.4 ? 0.15 : 0) + (u.hawk < 0.1 ? 0.25 : 0) + (s.flags.hotline ? 0.1 : 0) - u.hawk * 0.5 + (s.rel.USA.SU.trust > 10 ? 0.25 : 0);
    var roll = u.hawk * 0.6 + (th > 55 ? 0.2 : 0) - (s.tension > 75 ? 0.4 : 0) - u.weariness * 0.5;
    // KALİBRASYON: yeni Sovyet askerî nüfuzu kalıcı bir tehditse yumuşama daha zor, fakat imkânsız değildir.
    det -= (u.rivalPressure || 0) * 0.14; roll += (u.rivalPressure || 0) * 0.12;
    u.posture = det > 0.45 ? 'detente' : roll > 0.55 && !(CW.USPol && CW.USPol.inward(s)) ? 'rollback' : 'containment';
    if (old !== u.posture) {
      var nm = { detente: 'yumuşama (détente)', rollback: 'geri itme (rollback)', containment: 'çevreleme' }[u.posture];
      CW.hist(s, 'ABD stratejik duruşunu değiştirdi: ' + nm + '.', 2, 'world');
      CW.note(s, 'intel', 'ABD stratejisi değişti', 'İstihbarat değerlendirmesi: Washington ' + nm + ' politikasına geçiyor.', 'intel');
      if (u.posture === 'detente') { CW.tens(s, -(5)); }
    }
  };
  U.crisisResponse = function (s) {
    var u = s.us, cr = u.crisis, own = CW.USPol ? CW.USPol.econ(s) : { mon: 0, drag: 0 };
    if (u.infl > 0.08 && !cr.volcker) { cr.volcker = s.t; CW.hist(s, 'ABD Merkez Bankası enflasyona karşı faizleri sert biçimde artırdı.', 2, 'world'); CW.news(s, 'ABD\'de sert parasal sıkılaştırma', null, 2); }
    if (cr.volcker && s.t - cr.volcker > 24) { cr.volcker = 0; }
    if (u.growth + own.drag < -0.01 && !cr.recession) { cr.recession = s.t; CW.news(s, 'ABD ekonomisi resesyonda', { su: 'Kapitalizmin döngüsel krizi milyonları işsiz bıraktı.', west: 'Amerikan ekonomisi daralıyor; hükümet teşvik paketi hazırlıyor.', nam: 'ABD\'deki durgunluk hammadde fiyatlarını düşürüyor.' }, 2); }
    if (cr.recession && u.growth > 0.02) cr.recession = 0;
    // V0.10.1: enflasyon yüksekken faiz indirilemez ve durgunluk kendini besler; istikrar programı enflasyonu düşürdüyse Merkez Bankası gevşeyebilir
    if (cr.recession && own.mon > 0.2 && u.infl < CW.TUNE.usrec.easeInfl && s.t - cr.recession >= 12) { cr.recession = 0; CW.hist(s, 'ABD Merkez Bankası enflasyon düştüğü için faizleri indirdi; durgunluk sona eriyor.', 2, 'world'); CW.news(s, 'ABD\'de faiz indirimi: durgunluk sona eriyor', null, 2); }
    if (cr.recession && !cr.stimulus && s.t - cr.recession > 4) { cr.stimulus = s.t; }
    if (cr.stimulus && s.t - cr.stimulus > 24) cr.stimulus = 0;
    u.flags = u.flags || {};
    if (!u.flags.goldShock && CW.year(s.t) >= 1965 && u.hegemony < 0.62 && u.deficit > 0.03) {
      u.flags.goldShock = s.t; CW.hist(s, 'ABD doların altına dönüştürülebilirliğini askıya aldı.', 3, 'world');
      CW.news(s, 'Washington dolar-altın bağını kopardı', { su: 'Dolar sistemi çatırdıyor; ruble takas ağı alternatif sunuyor.', west: 'Bretton Woods sistemi sona erdi; dalgalı kur dönemi başlıyor.', nam: 'Dolar şoku Üçüncü Dünya rezervlerini eritiyor.' }, 3);
    }
    if (u.unrest > 0.25 && !u.reformCivil && CW.year(s.t) >= 1963) { u.reformCivil = s.t; CW.hist(s, 'ABD\'de kapsamlı sivil haklar reformu yasalaştı.', 2, 'world'); }
    if (u.debt > 1.3 && !cr.debt) { cr.debt = s.t; CW.news(s, 'ABD\'de borç krizi: hazine tahvili faizleri rekor kırdı', null, 3); }
    if (cr.debt && u.debt < 1.0) cr.debt = 0;
    if (cr.debt) { u.aid = Math.max(0.003, u.aid - 0.0005); u.defense -= 0.0005; }
  };
  U.ai = function (s) {
    var u = s.us;
    // ABD stratejik yardımı mevcut bütçeden ayrılan kaynağı ve ortak anlaşma motorunu kullanır.
    if (CW.Statesmanship) CW.Statesmanship.usStrategy(s);
    // 2) Gizli operasyonlar
    if (u.posture !== 'detente' && CW.chance(s, (0.03 + u.hawk * 0.03) * (CW.Rivals ? CW.Rivals.mult(s, 'covert') : 1))) {
      var tg = Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'SU' && c.suStatus !== 'satellite' && c.suStatus !== 'soviet' && (c.gov === 'communist' || c.eco > 0.15) && c.stab < 0.62 && ['americas', 'mideast', 'asia', 'africa'].indexOf(c.region) >= 0; });
      if (tg.length) { var c = CW.pick(s, tg); if (CW.Loop) { var lw = CW.Loop.usScore(s, CW.Loop.worthAll(s)), lb = tg.slice().sort(function (a, b) { return (lw[b.id] || 0) - (lw[a.id] || 0) || (a.id < b.id ? -1 : 1); })[0]; if ((lw[lb.id] || 0) > 1.5 && s.t % 2) c = lb; } /* V0.11.1: bize en çok değer katan zayıf ülke */ if (CW.KGB) CW.KGB.ciaOpen(s, c); } // V0.9.3: kaynak kontrolü ortak CIA açılış yolunda
    }
    // 3) Bölgesel ittifaklar
    var yr = CW.year(s.t);
    // V0.9: SEATO ve CENTO koşullu tarih kancalarıdır (sim/hooks.js)
    // 4) Silah kontrolü teklifleri
    if (u.posture === 'detente' && s.tension > 45 && CW.chance(s, 0.04) && !s.proposals.some(function (p) { return p.from === 'USA'; }) && !s.decisions.some(function (d) { return d.prop && d.prop.from === 'USA'; })) CW.Diplomacy.usArmsOffer(s);
    // 5) Rollback döneminde baskı
    if (u.posture === 'rollback' && CW.chance(s, 0.02)) { CW.tens(s, 2); CW.news(s, 'Washington Doğu Avrupa yayınlarını ve askerî tatbikatları artırdı', null, 1); }
  };
})();
