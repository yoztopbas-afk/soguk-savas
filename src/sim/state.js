// Yeni oyun durumu ve ortak durum yardımcıları. Durum yalnızca JSON verisidir (kayıt/yükleme güvenli).
(function () {
  'use strict';
  var D = CW.DATA;
  var SECTORS = CW.SECTORS = ['agri', 'energy', 'heavy', 'consumer', 'defense', 'infra', 'housing', 'social'];
  CW.SECTOR_NAMES = { agri: 'Tarım ve gıda', energy: 'Enerji ve hammadde', heavy: 'Ağır sanayi', consumer: 'Tüketim malları', defense: 'Savunma sanayisi', infra: 'Altyapı ve ulaşım', housing: 'Konut', social: 'Eğitim ve sağlık' };
  // 1953 sektör çıktıları (milyar ruble/yıl, 1961 sonrası ölçek) ve iş gücü payları — KALİBRASYON
  var OUT0 = { agri: 40, energy: 12, heavy: 35, consumer: 22, defense: 18, infra: 8, housing: 5, social: 10 };
  var LAB0 = { agri: 0.45, energy: 0.03, heavy: 0.15, consumer: 0.10, defense: 0.07, infra: 0.08, housing: 0.04, social: 0.08 };
  var KOR = { agri: 2.2, energy: 3.5, heavy: 3.0, consumer: 2.0, defense: 2.5, infra: 4.0, housing: 6.0, social: 2.5 };
  CW.ALPHA = 0.35;

  CW.newGame = function (opts) {
    opts = opts || {};
    CW.buildMapIndex();
    var seed = (opts.seed >>> 0) || 1953;
    var s = { v: 3, seed: seed, rng: seed, t: 0, day: 5, uid: 0, phase: 'play', over: null, cont: false };
    s.hooks = {}; // V0.9: koşullu tarih kancaları (sim/hooks.js)
    s.fa = { rival: { mode: 'ask', cap: 0, spent: 0, year: 1953 }, log: [] }; // V0.9: Dışişleri Bakanlığı rutin işler ve yetki çerçevesi
    s.leaderId = opts.leader || 'malenkov';
    // Karakterler
    s.chars = {};
    D.characters.forEach(function (c) {
      var o = CW.deep(c); o.alive = true; o.office = null; o.loyal = 50; o.retired = false; o.fict = false; s.chars[c.id] = o;
    });
    s.presidium = D.presidiumStart.slice();
    s.inst = {};
    Object.keys(D.institutions).forEach(function (k) { s.inst[k] = { head: D.instStartHeads[k], autonomy: 1, auto: k !== 'party', name: D.institutions[k].name }; s.chars[D.instStartHeads[k]].office = k; });
    s.laws = CW.deep(D.lawStart); s.pendingLaws = [];
    s.factions = {}; Object.keys(D.factions).forEach(function (f) { s.factions[f] = { str: D.factionStart[f], app: 50 }; });
    var choice = D.leaderChoices.filter(function (l) { return l.id === s.leaderId; })[0] || D.leaderChoices[0];
    Object.keys(choice.mods).forEach(function (f) { s.factions[f].app += choice.mods[f]; });
    var lf = s.chars[s.leaderId].faction; s.factions[lf].app += 10;
    s.power = choice.power; s.partySupport = 50; s.control = 72; s.satisfaction = 48; s.unrest = 5;
    s.leaders = [{ id: s.leaderId, name: s.chars[s.leaderId].name, from: 0, to: null, how: null, log: [], start: null }];
    s.flags = {}; s.counters = { repression: 0, casualties: 0, interventions: 0, famine: 0, purges: 0 };

    // Ekonomi
    var e = s.econ = { sec: {}, lab: CW.deep(LAB0), lab0: CW.deep(LAB0), inv: { agri: 0.14, energy: 0.13, heavy: 0.26, consumer: 0.09, defense: 0.12, infra: 0.11, housing: 0.09, social: 0.06 } };
    var L0 = 95; // milyon çalışan (kalibrasyon)
    SECTORS.forEach(function (k) {
      var K = OUT0[k] * KOR[k], L = L0 * LAB0[k];
      e.sec[k] = { K: K, K0: K, A0: OUT0[k] / (Math.pow(K, CW.ALPHA) * Math.pow(L, 1 - CW.ALPHA)), out: OUT0[k], tech: 1 };
    });
    e.labor = L0; e.gdp = 150; e.gdp0 = 150; e.gdpPrev = 150; e.growth = 0.05; e.P = 1; e.infl = 0; e.M = 80; e.kM = 80 / (1.05 * (22 + 40 * 0.6 + 5)); e.overhang = 0.05; e.shortage = 0.05;
    e.policy = { invest: 0.12, defense: 0.09, social: 0.06, science: 0.012, culture: 0.003, intel: 0.005, foodSub: 1, emission: 0.5, rate: 0.03, wages: 0, grainAuto: true, consumerImports: 0, techImports: 1, gold: 0 };
    e.reserves = 1500; e.gold = 2000; e.foodBal = 1.0; e.energyBal = 1.1; e.ls = 1; e.expect = 0.97; e.shock = 0; e.drag = 0;
    e.debt = []; e.treasury = 0; e.budget = {}; e.trade = {}; e.programs = []; e.planEff = 1; e.oilIdx = 1; e.grainPrice = 1;
    e.domDebt = 25; // önceki devlet tahvilleri (milyar ruble, kalibrasyon)
    e.debt.push({ id: 'd0', kind: 'dom', lender: 'Halk (1940\'lar zorunlu devlet tahvilleri)', principal: 25, rate: 0.02, term: 240, left: 240, pay: 0 });
    e.budget = { rev: {}, exp: {}, bal: 0 };
    e.history = []; s.reviews = [];

    // Cumhuriyetler
    s.reps = {};
    D.republics.forEach(function (r) {
      var o = CW.deep(r); o.terrs = r.terrs ? r.terrs.slice() : [r.terr]; o.sat = 48 + (o.trust - 0.6) * 20; o.trust = o.trust * 100; o.nat = o.nat * 100; o.autonomy = 0; o.invest = 0; o.protest = 0; o.status = 'member'; o.harvest = 1;
      o.demand = null; s.reps[o.id] = o;
    });
    // Dünya
    s.countries = {}; s.terr = {}; s.colonies = {};
    D.countries.forEach(function (c) {
      var o = CW.deep(c);
      o.g = 0.035; o.left = Math.max(0.02, (o.eco + 1) / 2 * 0.5); o.sov = CW.sovOf(o); o.debt = 0; o.bases = []; o.flags = {}; o.aidSU = 0; o.aidUS = 0; o.warDamage = 0; o.alive = true; o.govSince = 0; o.cul = 0;
      if (o.id !== 'SU') o.terr.forEach(function (t) { s.terr[t] = o.id; });
      s.countries[o.id] = o;
    });
    D.SOVIET_TERR.forEach(function (t) { s.terr[t] = 'SU'; });
    s.countries.SU.terr = D.SOVIET_TERR.slice();
    Object.keys(D.colonies).forEach(function (t) { var c = D.colonies[t]; s.terr[t] = c[0]; s.colonies[t] = { owner: c[0], name: c[1], pr: c[2], since: 0 }; s.countries[c[0]].terr.push(t); });
    // İlişkiler
    s.rel = {};
    Object.keys(s.countries).forEach(function (id) {
      if (id === 'SU') return; var c = s.countries[id];
      var seed = D.relSeed[id] || [CW.round((c.eco - 0.2) * 30), CW.round((-c.eco + 0.3) * 30)];
      s.rel[id] = { SU: { trust: seed[0], econ: c.suStatus === 'satellite' ? 60 : (c.suStatus !== 'none' ? 30 : 5), mil: c.suStatus === 'satellite' ? 70 : (c.suStatus === 'ally' || c.suStatus === 'dependent' ? 55 : 0), threat: 20 },
        USA: { trust: seed[1], econ: 25, mil: 0, threat: 10 } };
    });
    s.memory = D.memorySeed.map(function (m) { return { t: m.t, a: m.a, b: m.b, type: m.type, mag: m.mag, text: m.text, lc: 0 }; });
    s.orgs = {};
    D.orgs.forEach(function (o) { s.orgs[o.id] = { id: o.id, name: o.name, type: o.type, founded: o.founded, members: o.members.split(','), ben: CW.deep(o.ben), leader: o.leader || null, cohesion: 0.7, note: o.note || '', hist: true, active: true }; });
    // NATO askerî yakınlık
    s.orgs.NATO.members.forEach(function (m) { if (s.rel[m]) s.rel[m].USA.mil = 60; });
    s.treaties = []; s.proposals = [];
    s.tension = 55; s.crisis = null;
    s.wars = [];
    // Bilim
    s.sci = { lvl: {}, us: {}, prog: {}, prio: {}, active: [], done: [], race: {}, usProg: {} };
    Object.keys(D.fields).forEach(function (f) { s.sci.lvl[f] = D.fields[f].start; s.sci.us[f] = D.fields[f].us; s.sci.prog[f] = 0; s.sci.prio[f] = 1; });
    s.sci.prio.space = 1.2; s.sci.prio.defense = 1.3; s.sci.prio.agri = 0.7;
    Object.keys(D.usRace).forEach(function (k) { s.sci.race[k] = { su: null, us: null }; s.sci.usProg[k] = 0; });
    // ABD
    s.us = { gdp: 1600, gdp0: 1600, growth: 0.035, infl: 0.01, unemp: 0.03, rate: 0.02, debt: 0.7, deficit: 0.01, defense: 0.13, aid: 0.01, approval: 0.68,
      pres: 'eisenhower', party: 'R', presName: 'Dwight D. Eisenhower', since: -2, hawk: 0.2, skill: 8, posture: 'containment', hegemony: 0.82, weariness: 0.35, unrest: 0.08, conf: 0.8,
      mil: 100, cocom: true, space: 1, terms: [{ name: 'Dwight D. Eisenhower', party: 'R', from: -2, to: null }], crisis: {}, used: {} };
    s.intel = { est: {}, ops: [], watch: ['USA', 'CHN', 'BRD', 'GBR'], net: {} };
    s.culture = { soft: 45, cred: 0.6, prop: 1, film: true, exchange: false, fairs: false, sports: 1, filmEmbargoWest: false, filmEmbargoSU: false, prestige: 0, olympic: [] };
    s.decisions = []; s.news = []; s.notes = []; s.history = []; s.stats = []; s.reports = [];
    s.events = { fired: {}, sched: [], timed: [] };
    s.chron = [];
    // Başlangıç savaşları
    CW.Military.initWars(s); if (CW.Land) CW.Land.start(s); // V0.11.4: 1953'te başkasının yönettiği yerler
    CW.hist(s, 'Stalin 5 Mart 1953\'te öldü. ' + s.chars[s.leaderId].name + ' iktidar mücadelesinde öne çıktı.', 3, 'politics');
    // Başlangıç haberleri (tarihsel bağlam; Mart 1953)
    CW.news(s, 'Kore\'de cephe hattı 38. paralel çevresinde donmuş durumda; Panmunjom\'da ateşkes görüşmeleri sürüyor', { su: 'Kore halkı emperyalist saldırganlığa direniyor.', west: 'BM kuvvetleri cephede tutunuyor; esir takası tartışılıyor.', nam: 'Hindistan ateşkes için arabuluculuk öneriyor.' }, 2, 'military');
    CW.news(s, 'Washington\'da Eisenhower yönetimi savunma stratejisini yeniden gözden geçiriyor', { su: 'ABD saldırgan nükleer stratejisini sürdürüyor.', west: 'Yeni yönetim bütçe dengesiyle caydırıcılığı birleştirmek istiyor.', nam: 'Silahlanma yarışı Üçüncü Dünya\'nın kalkınma kaynaklarını tüketiyor.' }, 1, 'world');
    CW.news(s, 'Çinhindi\'nde Fransız birlikleri Viet Minh karşısında zorlanıyor', null, 1, 'military');
    CW.news(s, 'Stalin\'in ölümü dünya basınında: Moskova\'da yeni liderlik arayışı', { su: 'Bütün Sovyet halkı derin yas içinde; parti ve hükümet birliğini koruyor.', west: 'Kremlin\'de iktidar boşluğu: halef kim olacak?', nam: 'Stalin sonrası Moskova\'nın dış politikası merakla izleniyor.' }, 3, 'politics');
    if (CW.Powers) { CW.Powers.init(s); CW.USPol.init(s); CW.Nuke.init(s); CW.Real.init(s); }
    s.guide = { on: true, done: {} }; s.warn = CW.Warn ? CW.Warn.fresh() : undefined; s.legacy = { decades: [] }; /* V0.8.6: ilk bölümün başlangıç verisi */ if (CW.Turn && !s.leaders[0].start) s.leaders[0].start = CW.Turn.statLine(s); s.mig = CW.Save && CW.Save.MIGRATIONS ? CW.Save.MIGRATIONS[CW.Save.MIGRATIONS.length - 1].id : 0; // V0.8.3: yeni oyunda taşıma zinciri çalışmaz
    CW.World.updateAllRelations(s, true);
    if (CW.Ties) CW.Ties.seed(s); // V0.9: üçüncü ülke ilişki ağı
    if (CW.Region) CW.Region.seedRivals(s); // V0.9: gündem ülkelerinin tarihsel rakiplikleri
    if (CW.Polity) CW.Polity.init(s); // V0.9: dünya ülkelerinde güç odakları
    if (CW.Leaders) Object.values(s.countries).forEach(function (c) { CW.Leaders.ensureProfile(s, c); });
    if (CW.Statesmanship) { CW.Statesmanship.init(s); Object.values(s.countries).forEach(function (c) { CW.Statesmanship.persona(s, c); }); }
    if (CW.Know) { CW.Know.seed(s); CW.Know.month(s); } // V0.9: KGB istasyonları ve ilk raporlar
    if (CW.Surge) CW.Surge.init(s); // V0.11.4: ilk ayın yakınlaşmaları da sayılsın diye başlangıç durumu burada kaydedilir
    if (CW.KGB) CW.KGB.init(s); // V0.9: KGB politikası, programlar, CIA
    CW.Economy.computeBudget(s);
    CW.Politics.recalc(s);
    CW.Events.seedInitial(s);
    CW.Turn.snapshot(s);
    if (CW.Plan) CW.Plan.newGame(s);
    if (CW.PlayLog) s.plog = CW.PlayLog.fresh(s); // V0.8.8 // V0.8.7: 5. beş yıllık plan (1951–1955) yürürlükte
    return s;
  };

  // --- Ortak yardımcılar ---
  CW.hist = function (s, text, imp, cat) { text = CW.neg(text); s.history.push({ t: s.t, text: text, imp: imp || 1, cat: cat || 'world' }); if (s.leaders && s.leaders.length && imp >= 2) s.leaders[s.leaders.length - 1].log.push({ t: s.t, text: text }); };
  // V0.9: ortadan kalkan bir ülke kuruluş üyeliklerinden hemen düşer (ölü üye kalmaz)
  // V0.9: küresel gerilim 0–100 aralığında tutulur (eskiden olaylar 300'e kadar çıkarabiliyordu)
  // V0.9: sömürge desteği azalan getiriyle doyar (0…1); tıklama sayısı sınırsız etki üretmez
  CW.colSup = function (col) { return 1 - Math.exp(-((col && col.suSupport) || 0) / 3); };
  CW.tens = function (s, d) { s.tension = CW.clamp((s.tension || 0) + (+d || 0), 0, 100); };
  CW.countryGone = function (s, id) { Object.keys(s.orgs || {}).forEach(function (k) { var o = s.orgs[k]; if (o.members && o.members.indexOf(id) >= 0) o.members = o.members.filter(function (m) { return m !== id; }); }); if (CW.Diplomacy && CW.Diplomacy.endTreaty) (s.treaties || []).forEach(function (t) { if (t.status === 'active' && t.parties.indexOf(id) >= 0) CW.Diplomacy.endTreaty(s, t, 'broken'); }); };
  CW.note = function (s, kind, title, text, link, critical) {
    var n = { id: CW.uid(s, 'n'), t: s.t, kind: kind, title: CW.neg(title), text: CW.neg(text) || '', link: link || null, read: false, critical: !!critical };
    s.notes.unshift(n); if (s.notes.length > 250) s.notes.length = 250; return n;
  };
  CW.news = function (s, text, persp, imp, cat) {
    var n = { id: CW.uid(s, 'w'), t: s.t, text: text, persp: persp || null, imp: imp || 1, cat: cat || 'world' };
    s.news.unshift(n); if (s.news.length > 250) s.news.length = 250; /* V0.9.7: kayıt boyutu */ return n;
  };
  // V0.9: egemenlik ekseni — yüksek egemenlik yabancı müdahaleye, üslere ve dayatmaya sert tepki verir
  CW.SOV_TYPES = { intervention: 1, threat: 1, coup: 1, occupation: 1, base: 1, embargo: 1, violation: 1, snub: 1 };
  // V0.9: SSCB ve ABD'yi içeren hafıza s.memory'de, üçüncü ülkelerin birbirine dair hafızası s.tmem'de (ayrı sınır)
  CW.remember = function (s, a, b, type, mag, text) {
    var A = s.countries[a]; if (mag < 0 && CW.SOV_TYPES[type] && A && A.sov !== undefined) mag *= 0.6 + 0.8 * A.sov;
    var m = { t: s.t, a: a, b: b, type: type, mag: mag, text: text, lc: 0 };
    if (type === 'abandon' && b === 'SU' && mag <= -5 && CW.Conseq) CW.Conseq.add(s, 'abandon', a); // V0.10: yalnız bırakılan ortak
    if (a === 'SU' || b === 'SU' || a === 'USA' || b === 'USA') { s.memory.push(m); if (s.memory.length > 1500) s.memory.splice(0, 200); }
    else { if (!Array.isArray(s.tmem)) s.tmem = []; s.tmem.push(m); if (s.tmem.length > 1400) s.tmem.splice(0, 200); }
  };
  // Başlangıç egemenlik değerleri (KALİBRASYON: bağımsız dış politika geleneği; tarihsel kesinlik iddiası yok)
  var SOV0 = { FRA: 0.8, YUG: 0.9, CHN: 0.85, IND: 0.8, EGY: 0.75, IDN: 0.75, TUR: 0.65, GBR: 0.55, BRD: 0.35, JPN: 0.4, ESP: 0.6, SWE: 0.75, CHE: 0.85, AUT: 0.6, FIN: 0.7, ALB: 0.8, ROU: 0.6, POL: 0.5, HUN: 0.4, CSK: 0.35, DDR: 0.2, BGR: 0.25, MNG: 0.3, PRK: 0.6, ISR: 0.65, IRN: 0.6, CUB: 0.7, ARG: 0.7, BRA: 0.6, MEX: 0.7, PAK: 0.5, KOR: 0.35, TWN: 0.3, ITA: 0.4, CAN: 0.45, AUS: 0.45, IRL: 0.75, BUR: 0.75, MMR: 0.75, AFG: 0.8, ETH: 0.7, SAU: 0.6, IRQ: 0.55, SYR: 0.65 };
  CW.sovOf = function (c) { if (SOV0[c.id] !== undefined) return SOV0[c.id]; var v = 0.5 + (c.gdp > 100 ? 0.1 : 0) - (c.suStatus === 'satellite' ? 0.25 : 0); return CW.clamp(v, 0.1, 0.95); };
  CW.cname = function (s, id) { return typeof id!=='string'||!id?'Bilinmeyen ülke':id === 'SU' ? 'SSCB' : id === 'USA' ? 'ABD' : (s.countries[id] && s.countries[id].name ? s.countries[id].name : id); };
  CW.leader = function (s) { return s.chars[s.leaderId]; };
  CW.age = function (s, ch) { return CW.year(s.t) - ch.born; };
  CW.isMember = function (s, org, id) { return !!(s.orgs[org] && s.orgs[org].active && s.orgs[org].members.indexOf(id) >= 0); };
  CW.inBloc = function (s, id) { // -1 Batı, +1 Doğu, 0 bağlantısız
    if (id === 'SU') return 1; if (id === 'USA') return -1;
    var c = s.countries[id]; if (!c) return 0;
    if (['satellite', 'soviet', 'annexed'].indexOf(c.suStatus) >= 0) return 1;
    var west = ['NATO', 'ANZUS', 'SEATO', 'CENTO'].some(function (o) { return CW.isMember(s, o, id); });
    var east = ['WARSAW', 'COMECON'].some(function (o) { return CW.isMember(s, o, id); }) || ['ally', 'dependent'].indexOf(c.suStatus) >= 0;
    if (west && !east) return -1; if (east && !west) return 1; return 0;
  };
  CW.orient = function (s, id) { // -1 (ABD) .. +1 (SSCB) yönelim
    var r = s.rel[id]; if (!r) return id === 'SU' ? 1 : -1;
    return CW.clamp((r.SU.trust - r.USA.trust) / 120 + CW.inBloc(s, id) * 0.4, -1, 1);
  };
  CW.neighbors = function (s, id) { // ülke düzeyinde komşular
    var set = {}, c = s.countries[id]; if (!c) return [];
    c.terr.forEach(function (t) { var md = CW.MAPIDX && CW.MAPIDX[t]; if (!md) return; md.n.forEach(function (n2) { var o = s.terr[n2]; if (o && o !== id) set[o] = 1; }); });
    if (s.land) CW.Land.near(s, id, set); // V0.11.4: bölge sahipliğinden doğan komşuluk
    return Object.keys(set);
  };
  CW.buildMapIndex = function () { if (CW.MAPIDX || !CW.MAPDATA) return; CW.MAPIDX = {}; CW.MAPDATA.t.forEach(function (t) { CW.MAPIDX[t.id] = t; }); };
})();
