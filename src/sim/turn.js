// Aylık tur düzenleyicisi, raporlar, manşetler, çöküş/zafer koşulları, dönem özetleri, kayıt.
(function () {
  'use strict';
  var T = CW.Turn = {};

  // ---------- Zaman (V0.2) ----------
  // Ay içi model: ay başında s.day=1 (ilk ay 5 Mart). Ay içindeki olaylar s.events.timed listesinde tarihli bekler.
  // "Ayı ilerlet" önce kalan ay içi olayları gün sırasıyla işler. Kritik bir olay karar dosyası açarsa zaman o günde durur
  // (partial). Karar verildikten sonra aynı günden devam edilir. Tüm ay içi olaylar bittiğinde aylık kapanış YALNIZCA BİR KEZ
  // çalışır (ekonomi, borç, yatırım, ülkeler, savaşlar...) ve takvim bir sonraki ayın 1'ine geçer.
  T.DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  T.advance = function (s) {
    if (s.phase !== 'play') return CW.fail('Oyun sona erdi');
    if (CW.Stale) CW.Stale.sweep(s); // V0.12.2: konusu kalmayan dosya zamanı durdurmaz
    var crit = s.decisions.filter(function (d) { return d.critical; });
    if (crit.length) return { ok: false, blocked: true, msg: 'Önce kritik kararları verin (' + crit.length + ')' };
    s.pauseReq = false; CW.Military.crisisRun(s); // V0.12: krizde süren tutum
    // 1) Ay içi tarihli olaylar
    var due = T.dueTimed(s);
    while (due.length) {
      var ev = due[0];
      s.events.timed = s.events.timed.filter(function (x) { return x !== ev; });
      s.day = Math.max(s.day, ev.day);
      CW.Events.queue(s, ev.id, ev.ctx || {});
      if (s.phase !== 'play') return { ok: true, pause: true, msg: CW.dayStr(s.t, s.day) };
      if (s.decisions.some(function (d) { return d.critical; })) return { ok: true, pause: true, partial: true, msg: CW.dayStr(s.t, s.day) };
      due = T.dueTimed(s);
    }
    // 2) Aylık kapanış (bir kez)
    return T.closeMonth(s);
  };
  T.dueTimed = function (s) {
    return (s.events.timed || []).filter(function (x) { return x.t === s.t; }).sort(function (a, b) { return a.day - b.day || (a.id < b.id ? -1 : 1); });
  };
  T.closeMonth = function (s) {
    if (s.closing === s.t) return CW.fail('Bu ayın kapanışı zaten yapıldı');
    s.closing = s.t;
    var prevT = s.t;
    T.beginReview(s);
    s.t++; s.day = 1; s._rep = s._rep || [];
    var steps = [
      ['Dünya ekonomisi', CW.World.world], ['Sovyet ekonomisi', CW.Economy.month], ['Beş yıllık plan', function (x) { if (CW.Plan) CW.Plan.month(x); }], ['İç siyaset', CW.Politics.month], ['Prezidyum hırsları', function (x) { if (CW.Ambition) CW.Ambition.month(x); }], ['Prezidyum ittifakları', function (x) { if (CW.Alliance) CW.Alliance.month(x); }], ['Moskova\'nın çizgisi', function (x) { if (CW.Line) CW.Line.month(x); if (CW.Heritage) CW.Heritage.month(x); if (CW.LeadGoal) CW.LeadGoal.month(x); }], ['Bilim', CW.Science.month],
      ['ABD', CW.US.month], ['Ülkeler', CW.World.countries], ['Üçüncü ülkeler', CW.World.thirdParties], ['Liderler', CW.Leaders.month], ['Lider diplomasisi', function (x) { if (CW.Statesmanship) CW.Statesmanship.month(x); }], ['Nüfuz', CW.Influence.month], ['Dünyada iç siyaset', function (x) { if (CW.Polity) CW.Polity.month(x); }], ['Rejimler ve geçişler', function (x) { if (CW.Regime) CW.Regime.month(x); }], ['Birlik', CW.Empire.month], ['Rakipler', CW.Rivals.month], ['Geç dönem', CW.Late.month], ['Dönemin konuları', function (x) { if (CW.Era) CW.Era.month(x); }], ['Büyük aktörler', CW.Powers.month], ['ABD iç siyaseti', CW.USPol.month], ['Nükleer denge', CW.Nuke.month], ['Ekonomik katmanlar', CW.Real.month], ['Sömürgeler', CW.World.colonies], ['Savaşlar', CW.Military.month],
      ['Anlaşmalar', CW.Diplomacy.monthTreaties], ['Kuruluşlar', CW.Diplomacy.monthOrgs], ['İlişki ağı', function (x) { if (CW.Ties) CW.Ties.month(x); }], ['Tarih kancaları', function (x) { if (CW.Hooks) CW.Hooks.month(x); }], ['Ülke hedefleri', function (x) { if (CW.Goals) CW.Goals.month(x); }], ['Ülke kararları', CW.Diplomacy.countryAI], ['İlişkiler', function (x) { CW.World.updateAllRelations(x, false); }],
      ['Talepler', CW.Diplomacy.requests], ['Bilinen dünya', function (x) { if (CW.Know) CW.Know.month(x); }], ['KGB ve yabancı servisler', function (x) { if (CW.KGB) CW.KGB.month(x); }], ['Bölgesel güçler', function (x) { if (CW.Region) CW.Region.month(x); if (CW.Rivalry) CW.Rivalry.month(x); if (CW.Reclaim) CW.Reclaim.month(x); }], ['Toprak', function (x) { if (CW.Land) CW.Land.month(x); }], ['Kuruluş gündemleri', function (x) { if (CW.Orgs) CW.Orgs.month(x); }], ['Bakanlar ve iç rekabet', function (x) { if (CW.Ministers) CW.Ministers.month(x); }], ['İstihbarat', CW.Intel.month], ['Kültür', CW.Culture.month], ['Kapasite', CW.Cap.month], ['Kararların sonuçları', function (x) { if (CW.Conseq) CW.Conseq.month(x); }], ['Blok içi krizler', function (x) { if (CW.Partner) CW.Partner.month(x); if (CW.Bloc) CW.Bloc.month(x); if (CW.Partner) CW.Partner.open(x); }], ['Olaylar', CW.Events.month]
    ];
    if (CW.Guard) CW.Guard.step(s, 'Oyuncu kararları ve ay içi olaylar'); // V0.9: test modunda adım adım sınır denetimi
    for (var i = 0; i < steps.length; i++) { if (s.phase !== 'play') break; steps[i][1](s); if (CW.Guard) CW.Guard.step(s, steps[i][0]); }
    if (s.phase === 'play') {
      if (CW.Names) CW.Names.month(s); // V0.12: yönetim değişince değişen ülke adları
      if (CW.Routine) CW.Routine.month(s); // V0.10: devredilen rutin dosyalar
      CW.Economy.computeBudget(s);
      if (CW.FX) { CW.FX.month(s); CW.FX.projectsMonth(s); }
      if (CW.HomeInv) CW.HomeInv.month(s); // V0.11.3
      if (CW.Loop) CW.Loop.month(s); // V0.11.1 // V0.9.7: rapor ve istatistik bakanlık harcamasından sonra
      if (CW.Needs) CW.Needs.month(s); // V0.11.2: kim kime muhtaç
      if (CW.Mach) CW.Mach.month(s); // V0.12.1: makine bağımlılığı
      if (CW.Pole) CW.Pole.month(s); // V0.12.1: üçüncü güç merkezi
      if (CW.UsNeeds) CW.UsNeeds.month(s); // V0.11.2: ABD tarafında aynı kural
      if (CW.Orders) CW.Orders.month(s); // V0.11.1: yakınlaşma emirleri
      T.snapshot(s); T.report(s); s._rep = []; T.headline(s); T.endgame(s);
      if (s.phase === 'play') T.review(s, prevT);
      if (s.phase === 'play' && CW.Warn) CW.Warn.month(s); // V0.8.4: erken uyarı (simülasyonu değiştirmez)
      if (CW.Legacy) CW.Legacy.month(s);
      if (CW.Moments) CW.Moments.init(s); // V0.10.4: eski kayıtta geçmiş başarılar sessizce işaretlenir
      if (CW.Victory) CW.Victory.month(s); // V0.9.6
      if (CW.Moments && s.phase === 'play') CW.Moments.month(s);
      if (CW.USGoals) CW.USGoals.month(s);
      if (CW.USStrat) CW.USStrat.month(s); // V0.10
      if (CW.Surge) CW.Surge.month(s); // V0.11.3
      if (CW.Diplomacy.initiativeMonth) CW.Diplomacy.initiativeMonth(s);
      if (CW.PlayLog) CW.PlayLog.month(s); // V0.8.8: oynanış günlüğü (yalnızca kayıt)
      if (CW.Rules) CW.Rules.month(s); // V0.11.1: oyuncunun kalıcı dosya kuralları
      if (CW.Stale) CW.Stale.sweep(s); // V0.12.2
      if (CW.Guard) CW.Guard.month(s); // V0.9: ay sonu kenetleme ve tanılama kaydı
      // V0.8.6: on yıllık değerlendirme (yalnızca kayıt)
    }
    return { ok: true, closed: true, pause: !!s.pauseReq || s.phase !== 'play', msg: CW.dateStr(s.t) };
  };
  // Tam bir ay ilerlet (testler ve otomatik oynatma için): kritik kararlar için karar fonksiyonu verilmelidir.
  T.advanceMonth = function (s, decide) {
    var t0 = s.t, g = 0;
    while (s.t === t0 && s.phase === 'play' && g++ < 40) {
      if (decide) decide(s);
      var r = T.advance(s);
      if (!r.ok && !r.blocked) return r;
      if (r.blocked && !decide) return r;
    }
    return { ok: s.t > t0, msg: CW.dateStr(s.t) };
  };

  // ---------- Aylık değerlendirme ----------
  T.beginReview = function (s) {
    var rp = {}; Object.keys(s.rel).forEach(function (id) { if (s.countries[id] && s.countries[id].alive) rp[id] = Math.round(s.rel[id].SU.trust); });
    s.reviewMark = { h: s.history.length, t: s.t, rel: rp, probs: (CW.Economy.analyze(s).problems || []).map(function (p) { return p.id; }), st: s.stats[s.stats.length - 1], mark: CW.Advisor ? CW.Advisor.markMonth(s) : null };
  };
  T.review = function (s, prevT) {
    var m = s.reviewMark || { h: 0, rel: {}, probs: [] }, H = s.history.slice(m.h), e = s.econ;
    var a = m.st || s.stats[s.stats.length - 2] || {}, b = s.stats[s.stats.length - 1] || {};
    var R = { t: prevT, internal: [], econ: [], diplo: [], done: [], issues: [], chances: [] };
    var byCat = function (cats, imp) { return H.filter(function (h) { return cats.indexOf(h.cat) >= 0 && h.imp >= (imp || 1); }).map(function (h) { return h.text; }); };
    R.internal = byCat(['politics'], 1).slice(0, 5);
    var A = CW.Economy.analyze(s);
    var dg = (b.gr - a.gr) * 100, ds = b.sat - a.sat, df = (b.food - a.food) * 100, dr = b.res - a.res;
    R.econ.push('Yıllık büyüme ' + CW.pct(e.growth) + (Math.abs(dg) >= 0.1 ? ' (' + (dg > 0 ? '+' : '−') + CW.fmt(Math.abs(dg), 1) + ' puan)' : '') + ', halk memnuniyeti ' + CW.fmt(s.satisfaction) + (Math.abs(ds) >= 0.5 ? ' (' + CW.sgn(ds, 1) + ')' : '') + '.');
    var why = [];
    if (Math.abs(df) >= 0.5) why.push('gıda dengesi ' + CW.sgn(df, 1) + ' puan' + (e.harvest < 0.95 ? ' (zayıf hasat)' : e.harvest > 1.05 ? ' (iyi hasat)' : ''));
    if (Math.abs(dr) >= 20) why.push('döviz rezervi ' + CW.sgn(dr) + ' milyon $' + ((e.trade.grainImp || 0) > 400 ? ' (tahıl ithalatı)' : (e.trade.debtServ || 0) > 200 ? ' (borç servisi)' : ''));
    if ((e.shock || 0) > 0.01) why.push('reform geçiş şoku sürüyor');
    if (CW.Cap.speed(s) < 1) why.push('uygulamalar yavaş: ' + CW.Cap.why(s));
    if (why.length) R.econ.push('Değişimin nedenleri: ' + why.join('; ') + '.');
    byCat(['economy'], 1).slice(0, 3).forEach(function (t) { R.econ.push(t); });
    R.diplo = byCat(['diplomacy', 'world', 'military'], 2).slice(0, 6);
    R.done = H.filter(function (h) { return /tamamlandı|yürürlüğe girdi|imzalandı/.test(h.text) && R.diplo.indexOf(h.text) < 0 && R.internal.indexOf(h.text) < 0; }).map(function (h) { return h.text; }).slice(0, 5);
    A.problems.forEach(function (p) { if (m.probs.indexOf(p.id) < 0) R.issues.push(p.text + ' — ' + p.cause); });
    if (!R.issues.length && A.problems.length) R.issues.push('Süren sorun: ' + A.problems[0].text);
    var moves = Object.keys(m.rel).map(function (id) { return { id: id, d: s.rel[id] && s.countries[id] && s.countries[id].alive ? s.rel[id].SU.trust - m.rel[id] : 0 }; }).filter(function (x) { return Math.abs(x.d) >= 3; }).sort(function (x, y) { return Math.abs(y.d) - Math.abs(x.d); }).slice(0, 3);
    moves.forEach(function (x) { (x.d > 0 ? R.chances : R.issues).push(CW.cname(s, x.id) + ' ile güven ' + CW.sgn(x.d) + ' (' + CW.World.relWhy(s, x.id) + ')'); });
    s.decisions.filter(function (d) { return d.prop && !d.critical; }).slice(0, 2).forEach(function (d) { R.chances.push('Yanıt bekleyen teklif: ' + d.title); });
    R.changes = CW.Advisor ? CW.Advisor.changes(s, a, b, m.mark) : [];
    s.review = R;
    s.reviews = s.reviews || []; s.reviews.unshift(R); if (s.reviews.length > 24) s.reviews.length = 24;
  };

  T.snapshot = function (s) {
    var e = s.econ, u = s.us;
    s.stats.push({ t: s.t, gdp: CW.round(e.gdp, 2), gr: CW.round(e.growth, 4), ls: CW.round(e.ls, 3), sat: CW.round(s.satisfaction, 1), unr: CW.round(s.unrest, 1), ctl: CW.round(s.control, 1), ps: CW.round(s.partySupport, 1),
      inf: CW.round(e.inflY || 0, 4), sh: CW.round(e.shortage, 3), res: Math.round(e.reserves), dd: CW.round(e.domDebt, 1), ed: Math.round(e.extDebt || 0), bal: CW.round(e.budget.bal || 0, 2), soft: CW.round(s.culture.soft, 1), ten: CW.round(s.tension, 1),
      ug: CW.round(u.growth, 4), ugdp: Math.round(u.gdp), heg: CW.round(u.hegemony, 3), uap: CW.round(u.approval, 3), pw: CW.round(s.power, 1), food: CW.round(e.foodBal, 3) });
    if (s.t % 12 === 0) s.stats = s.stats.filter(function (x) { return x.t >= s.t - 120 || x.t % 3 === 0; }); // V0.9.7: kayıt boyutu (grafikler son 10 yılı aylık gösterir)
  };
  T.statLine = function (s) {
    return { t: s.t, gdp: s.econ.gdp, sat: s.satisfaction, soft: s.culture.soft, res: s.econ.reserves, dd: s.econ.domDebt, ed: s.econ.extDebt || 0, laws: CW.deep(s.laws), treaties: s.treaties.length, done: s.sci.done.length,
      counters: CW.deep(s.counters), reps: Object.values(s.reps).filter(function (r) { return r.status === 'member'; }).length, allies: Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent', 'strategic'].indexOf(c.suStatus) >= 0; }).length, ls: s.econ.ls };
  };
  CW.reportLine = function (s, txt) { (s._rep = s._rep || []).push(txt); };
  T.report = function (s) {
    var e = s.econ, items = [], A = CW.Economy.analyze(s);
    items.push({ inst: 'economy', text: 'Yıllık büyüme ' + CW.pct(e.growth) + ', bütçe ' + (e.budget.bal >= 0 ? 'fazlası ' : 'açığı ') + CW.fmt(Math.abs(e.budget.bal), 1) + ' milyar ruble, döviz rezervi ' + CW.fmt(e.reserves) + ' milyon $. ' + (A.problems.length ? 'Öncelikli sorun: ' + A.problems[0].text + '.' : 'Ciddi bir sorun yok.') });
    var wars = s.wars.filter(function (w) { return w.active && (w.suSide || w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); });
    items.push({ inst: 'defense', text: (wars.length ? wars.map(function (w) { return w.name + ': ' + CW.Military.summary(s, w); }).join('. ') : 'Sovyet birliklerinin dahil olduğu bir çatışma yok.') + ' Uluslararası gerilim ' + CW.fmt(s.tension) + '/100.' + (s.crisis ? ' KRİZ: ' + s.crisis.name + '.' : '') });
    var props = s.decisions.filter(function (d) { return d.prop; }).length;
    items.push({ inst: 'foreign', text: (props ? props + ' diplomatik teklif yanıt bekliyor. ' : '') + 'Yürürlükte ' + s.treaties.filter(function (t) { return t.status === 'active'; }).length + ' anlaşma var.' });
    var est = s.intel.est.USA;
    items.push({ inst: 'security', text: est ? 'ABD tahmini: büyüme ' + CW.pct(est.vals.growth.v) + ' (±' + CW.pct(est.vals.growth.sd) + '), stratejik duruş: ' + ({ containment: 'çevreleme', rollback: 'geri itme', detente: 'yumuşama' }[est.vals.posture.v]) + ' (güvenilirlik ' + CW.Intel.reliability(est.q) + ', ' + (s.t - est.t) + ' ay önce).' : 'ABD hakkında güncel tahmin yok.' });
    if (s.sci.active.length) items.push({ inst: 'science', text: s.sci.active.map(function (p) { return CW.Science.def(p.id).name + ' %' + CW.fmt(p.prog * 100); }).join(', ') });
    var worst = Object.values(s.reps).filter(function (r) { return r.status === 'member'; }).sort(function (a, b) { return a.sat - b.sat; })[0];
    items.push({ inst: 'party', text: 'Parti desteği ' + CW.fmt(s.partySupport) + ', halk memnuniyeti ' + CW.fmt(s.satisfaction) + ' (açık protesto ' + CW.fmt(s.unrest, 1) + '). En hoşnutsuz bölge: ' + worst.name + ' (' + CW.fmt(worst.sat) + ').' });
    (s._rep || []).forEach(function (x) { items.push({ inst: 'world', text: x }); });
    s.reports.unshift({ t: s.t, items: items }); if (s.reports.length > 36) s.reports.length = 36;
  };
  T.headline = function (s) {
    var e = s.econ;
    if (s.t % 2) return;
    var good = e.growth > 0.04, cr = s.culture.cred;
    var su = good ? 'Sovyet halkı plan hedeflerini aşıyor: sanayi üretimi yükselişte.' : (s.culture.prop >= 2 ? 'Sovyet ekonomisi istikrarlı biçimde büyümeye devam ediyor.' : 'Parti, ekonomideki sorunları açıkça tartışıyor ve çözüm arıyor.');
    var west = good ? 'Sovyet büyümesi Batılı ekonomistleri şaşırtıyor.' : 'Sovyet ekonomisinde durgunluk işaretleri: mağazalarda kuyruklar.';
    if (!good && s.culture.prop >= 2 && cr < 0.4) west += ' Moskova\'nın resmî rakamlarına güven azaldı.';
    CW.news(s, 'Ekonomi: SSCB büyüme ' + CW.pct(e.growth) + ', ABD ' + CW.pct(s.us.growth), { su: su, west: west, nam: 'İki modelin rekabeti kalkınmakta olan ülkelerin tercihlerini etkiliyor.' }, 1, 'economy');
  };

  // ---------- Çöküş ve zafer ----------
  T.suStages = function (s) {
    var e = s.econ;
    return {
      econ: CW.clamp((-e.growth) / 0.04 + e.shortage - 0.2, 0, 1),
      fiscal: CW.clamp((e.arrears ? 0.6 : 0) + (e.defaulted ? 0.4 : 0) + Math.max(0, e.domDebt / (e.gdp * e.P) - 0.8), 0, 1),
      influence: CW.clamp((25 - s.culture.soft) / 20 + (Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent'].indexOf(c.suStatus) >= 0; }).length < 2 ? 0.4 : 0), 0, 1),
      social: CW.clamp((35 - s.satisfaction) / 25 + s.unrest / 80, 0, 1),
      political: CW.clamp((35 - s.partySupport) / 25 + (s.flags.secessions || 0) / 6, 0, 1),
      central: CW.clamp((40 - s.control) / 30, 0, 1)
    };
  };
  T.usStages = function (s) {
    var u = s.us;
    return {
      econ: CW.clamp(-u.growth / 0.04 + Math.max(0, u.unemp - 0.08) * 5, 0, 1),
      fiscal: CW.clamp((u.debt - 1.0) / 0.6 + (u.crisis.debt ? 0.3 : 0), 0, 1),
      influence: CW.clamp((0.5 - u.hegemony) / 0.3, 0, 1),
      social: CW.clamp((u.unrest - 0.25) / 0.4, 0, 1),
      political: CW.clamp((0.35 - u.approval) / 0.2, 0, 1),
      central: CW.clamp((u.weariness - 0.5) / 0.4 + (u.unrest - 0.5), 0, 1)
    };
  };
  T.power = function (s) {
    var tech = function (L) { return CW.sum(Object.values(L)) / Object.keys(L).length; };
    var su = s.econ.gdp * 3.8 * (1 + tech(s.sci.lvl) / 8) * (1 + s.culture.soft / 200) + s.countries.SU.mil * 8;
    var us = s.us.gdp * (1 + tech(s.sci.us) / 8) * (1 + CW.World.usSoft(s) / 200) * (0.6 + 0.6 * s.us.hegemony) + s.us.mil * 8;
    return { su: su, us: us, ratio: su / us };
  };
  T.endgame = function (s) {
    var k = s.collapse = s.collapse || { su: 0, us: 0, lead: 0 };
    var sev = function (st) { return Object.values(st).filter(function (v) { return v >= 0.7; }).length; };
    var su = sev(T.suStages(s)), us = sev(T.usStages(s));
    k.su = su >= 4 ? k.su + 1 : Math.max(0, k.su - 1); k.us = us >= 4 ? k.us + 1 : Math.max(0, k.us - 1);
    var pw = T.power(s); k.lead = (pw.ratio > 1.15 && s.us.hegemony < 0.42) ? k.lead + 1 : Math.max(0, k.lead - 2);
    if (k.su === 6) CW.note(s, 'politics', 'Devlet çözülme belirtileri gösteriyor', 'Birden fazla alanda kriz eşiği aşıldı. Bu durum 18 ay sürerse merkezî yönetim geri dönülmez biçimde çökecek.', 'power', true);
    var suEnd = (k.su >= 18 && s.control < 35) || (s.flags.secessions || 0) >= 8 || ((s.flags.erosion || 0) >= 30 && s.control < 30);
    // V0.9: devam modunda normal bitiş koşulları açık kalır; yalnızca zaten yaşanmış son (ör. ABD'nin çöküşünden sonra devam) yeniden tetiklenmez
    if (s.cont) {
      var done = s.contDone || [];
      if (suEnd) return T.finish(s, 'su_collapse');
      if (k.us >= 18 && done.indexOf('us_collapse') < 0) return T.finish(s, 'us_collapse');
      if (k.lead >= 120 && done.indexOf('us_eclipse') < 0) return T.finish(s, 'us_eclipse');
      return;
    }
    if ((k.su >= 18 && s.control < 35) || (s.flags.secessions || 0) >= 8 || ((s.flags.erosion || 0) >= 30 && s.control < 30)) return T.finish(s, 'su_collapse'); // V0.5.3: on yıllarca süren sefalet devleti içten çözer
    if (k.us >= 18) return T.finish(s, 'us_collapse');
    if (k.lead >= 120) return T.finish(s, 'us_eclipse');
  };
  T.finish = function (s, type) {
    var map = {
      su_collapse: ['Sovyet süper güç düzeninin çözülmesi', 'Ekonomik kriz, mali çöküş, nüfuz kaybı ve merkezî otoritenin dağılması birbirini besledi. Birlik artık bir süper güç olarak işlemiyor. Tarih, bu dönemi hangi kararların hızlandırdığını tartışacak.'],
      retire: ['Kampanya burada kapandı', 'Moskova\'daki yönetim tarihin hükmünü bu noktada vermeyi seçti. Dünya durmuyor; kitabın son sayfası şimdilik burada yazıldı. Dilerseniz kaldığınız yerden devam edebilirsiniz.'],
      us_collapse: ['ABD süper güç düzeninin çözülmesi', 'Washington; ekonomik bunalım, mali kriz, toplumsal çalkantı ve küresel nüfuz kaybını aynı anda yönetemedi. Amerikan düzeni geri dönülmez biçimde dağıldı ve Sovyetler Birliği dünyanın belirleyici gücü olarak kaldı.'],
      v_econ: ['Ekonomik zafer', 'Sovyet halkı beş yıldır Amerikalılardan daha yüksek bir kişi başı gelirle yaşıyor. Sosyalizmin üstünlüğü artık propaganda değil, istatistik. Dilerseniz devam edebilirsiniz.'],
      v_geo: ['Jeopolitik zafer', 'On yıl boyunca dünya ekonomisinin yarısından fazlası Moskova\'nın etki alanında kaldı. Dünyanın ağırlık merkezi kaydı. Dilerseniz devam edebilirsiniz.'],
      v_welf: ['Refah zaferi', 'On yıl boyunca Sovyet yurttaşı, Amerikalıdan daha güvenceli ve daha hoşnut yaşadı: raflar dolu, konut ve hizmetler herkese açık. Soğuk Savaş füzelerle değil mutfakta ve mahallede kazanıldı. Dilerseniz devam edebilirsiniz.'],
      v_coex: ['Barış içinde bir arada yaşama', 'Silahlanma yarışı antlaşmalarla bitti ve on yıl boyunca gerilim düşük kaldı. Soğuk Savaş, kimse kazanmadan ama Birlik ayakta kalarak sona erdi. Dilerseniz devam edebilirsiniz.'],
      v_reform: ['Reform zaferi', 'Sovyetler Birliği köklü bir reformdan geçti ve dağılmadan yeni bin yıla girdi: gerçek tarihin 1991\'i bu dünyada yaşanmadı. Dilerseniz devam edebilirsiniz.'],
      v_retreat: ['ABD\'nin geri çekilmesi', 'Washington dünyadan çekildi; Batı ittifakı eski anlamını yitirdi. Moskova savaşmadan Soğuk Savaş\'ı kazandı. Dilerseniz devam edebilirsiniz.'],
      us_civilwar: ['Amerikan iç savaşı', 'Ekonomik çöküşün ardından gelen toplumsal ve siyasi kriz, Amerika\'yı silahlı bir iç savaşa sürükledi. Dünya düzeni artık Moskova\'nın etrafında kuruluyor. Dilerseniz devam edebilirsiniz.'],
      us_eclipse: ['Barışçıl üstünlük', 'Sovyet ekonomisi, bilimi ve uluslararası ortaklıkları on yıl boyunca ABD\'yi geride bıraktı; dolar sisteminin çekim gücü azaldı. Washington hâlâ güçlü, ancak artık dünyanın tek ekonomik merkezi değil. Soğuk Savaş, nükleer felaket olmadan Moskova lehine sona erdi.']
    }[type];
    s.phase = 'over'; s.over = { type: type, t: s.t, title: map[0], text: map[1] };
    CW.Politics.endTerm(s, 'oyun sonu');
    CW.hist(s, map[0] + '.', 5, 'politics'); s.over.hidx = s.history.length - 1; // V0.9: devam edilirse bu geçici kapanış kaydı kaldırılır
    if (CW.PlayLog) CW.PlayLog.end(s, type);
  };
  T.CONTINUABLE = { us_collapse: true, us_eclipse: true, retire: true, v_econ: true, v_geo: true, v_welf: true, v_coex: true, v_reform: true, v_retreat: true, us_civilwar: true }; // V0.8.1: Sovyet düzeninin çöküşü ve nükleer savaş geri dönülmezdir
  // V0.9: devam, geçici kapanışın bütün izlerini geri alır (tarihçe kaydı, dönem kapanış notu, dönem karnesi);
  // liderin dönemi kesintisiz sürer. Yaşanmış ABD sonları tekrar tetiklenmesin diye kaydedilir.
  T.continueAfter = function (s) {
    if (!s.over || !T.CONTINUABLE[s.over.type]) return CW.fail('Bu sondan sonra devam edilemez: ' + (s.over ? s.over.title : ''));
    var o = s.over, L = s.leaders[s.leaders.length - 1];
    if (typeof o.hidx === 'number' && s.history[o.hidx] && s.history[o.hidx].t === o.t && s.history[o.hidx].text === o.title + '.') s.history.splice(o.hidx, 1);
    if (L && L.how === 'oyun sonu' && L.to === o.t) {
      s.notes = s.notes.filter(function (n) { return !(n.t === o.t && n.title === 'Bir dönem kapandı: ' + L.name); });
      L.to = null; L.summary = null; delete L.how; delete L.end; delete L.score;
    }
    if (o.type !== 'retire') { s.contDone = s.contDone || []; if (s.contDone.indexOf(o.type) < 0) s.contDone.push(o.type); }
    s.contFrom = o.type; s.phase = 'play'; s.cont = true; s.over = null;
    return CW.ok('Serbest oyuna devam.');
  };

  // ---------- Dönem özetleri (gerçek verilere dayalı) ----------
  T.termSummary = function (s, term) {
    var a = s.stats.filter(function (x) { return x.t >= term.from; }), first = a[0], last = a[a.length - 1];
    var L = s.chars[term.id], yrs = Math.max(0.1, (s.t - term.from) / 12);
    if (!first || !last) return L.name + ' kısa bir süre görev yaptı.';
    var gdpCh = last.gdp / first.gdp - 1, ann = Math.pow(1 + gdpCh, 1 / yrs) - 1;
    var hist = s.history.filter(function (h) { return h.t >= term.from && h.imp >= 2; });
    var reforms = hist.filter(function (h) { return / yürürlüğe girdi| kabul edildi/.test(h.text); }).length;
    var wars = hist.filter(function (h) { return / başladı\.$/.test(h.text) && h.cat === 'military'; }).length;
    var treaties = hist.filter(function (h) { return /^Anlaşma imzalandı/.test(h.text); }).length;
    var firsts = hist.filter(function (h) { return /^SSCB: /.test(h.text) && /ilk/.test(h.text) && h.cat === 'science'; }).map(function (h) { return h.text.replace(/^SSCB: /, '').replace(/ — .*$/, ''); });
    var st0 = term.start || {}, c0 = st0.counters || { purges: 0, interventions: 0, repression: 0 };
    var purges = s.counters.purges - (c0.purges || 0), interv = s.counters.interventions - (c0.interventions || 0);
    var y0 = CW.year(term.from), y1 = CW.year(s.t);
    var tone = ann > 0.045 ? 'hızlı bir büyüme dönemine' : ann > 0.02 ? 'ölçülü bir büyümeye' : ann > 0 ? 'durgunluğa yakın bir döneme' : 'ekonomik gerilemeye';
    var t = L.name + ', ' + y0 + '–' + y1 + ' yılları arasında ' + CW.fmt(yrs, 1) + ' yıl ülkeyi yönetti ve ' + tone + ' önderlik etti: ekonomi yıllık ortalama ' + CW.pct(ann) + ' ' + (ann >= 0 ? 'büyüdü' : 'küçüldü') + '. ';
    t += 'Halk memnuniyeti ' + CW.ek(CW.fmt(first.sat), 'den') + ' ' + CW.ek(CW.fmt(last.sat), 'e') + ' ' + (last.sat >= first.sat ? 'yükseldi' : 'geriledi') + '; Sovyet modelinin dünyadaki çekiciliği ' + CW.ek(CW.fmt(first.soft), 'den') + ' ' + CW.ek(CW.fmt(last.soft), 'e') + ' ' + (last.soft >= first.soft ? 'çıktı' : 'indi') + '. ';
    if (reforms) t += 'Dönemde ' + reforms + ' önemli yasa ve reform yürürlüğe girdi. ';
    if (treaties) t += treaties + ' uluslararası anlaşma imzalandı. ';
    if (wars) t += 'Sovyetler Birliği ' + wars + ' yeni çatışmayla yüz yüze geldi. ';
    if (interv > 0) t += interv + ' askerî müdahale, dönemin karanlık sayfaları arasında kaldı. ';
    if (purges > 0) t += purges + ' üst düzey yönetici tasfiye edildi. ';
    if (firsts.length) t += 'Bilim tarihine geçen başarılar: ' + firsts.join(', ') + '. ';
    t += 'Görevi ' + (term.how || 'sona erdi') + '.';
    return t;
  };

  // ---------- Kayıt / yükleme ----------
  var S = CW.Save = {};
  // V0.9: yeni kayıt şeması (v3, şema '0.9'). V0.8.x ve öncesinin kayıtları (v1–v2) taşınmaz (kullanıcı kararı):
  // tanınır, dosyaya dokunulmaz, anlaşılır bir mesajla reddedilir. Taşıma zinciri (MIGRATIONS) bu şemadan yeniden başlar.
  S.VERSION = 3; S.SCHEMA = '0.9';
  S.serialize = function (s) { var c = CW.deep(s); delete c._rep; return JSON.stringify({ app: 'soguk-savas', v: S.VERSION, schema: S.SCHEMA, ver: CW.VERSION, state: c }); };
  S.OLD_MSG = 'Bu kayıt V0.8.x ya da daha eski bir sürüme ait; V0.9 ile uyumlu değil. Dosya değiştirilmedi. Eski kayıtlar için V0.8.8 sürümünü kullanın; V0.9 ile yeni bir oyun başlatabilirsiniz.';
  S.migrate = function (st) {
    if (!st.events.timed) st.events.timed = [];
    if (typeof st.day !== 'number') st.day = 1;
    return st;
  };
  // V0.3.1: V0.3 ve öncesinde Birliğe katılmış ülkeler ortak ekonomiye eklenmişti (sermaye çarpanı + tüm nüfus).
  // Bunları yeni bölgesel hesaba taşır: eklenen sermaye geri alınır, nüfus Birlik ekonomisinden ayrılır.
  S.fixUnion = function (st) {
    var n = 0;
    Object.values(st.reps || {}).forEach(function (r) {
      if (r.joined === undefined || r.econ || r.status !== 'member') return;
      var c = st.countries[r.id]; if (!c) return;
      var add = c.gdp * 150 / 570, f = 1 + add / Math.max(50, st.econ.gdp - add) * 0.9;
      CW.SECTORS.forEach(function (k) { st.econ.sec[k].K /= f; });
      r.econ = { gdp0: c.gdp, gdp: c.gdp, pop0: r.pop, integ: Math.min(0.5, (st.t - r.joined) / 180), transfer: 1, ls: 1, expect: 1, how: r.how || 'voluntary', mil: c.mil, oil: CW.Union.OIL.indexOf(r.id) >= 0 };
      r.sat = Math.max(r.sat, r.how === 'annex' ? 30 : 50); n++;
    });
    if (n) { st.flags = st.flags || {}; st.flags.unionFixed = n; }
    return n;
  };
  // V0.4: eski kayıtlardaki kurala aykırı kuruluş üyeliklerini temizler (ör. İsveç'in Varşova Paktı üyeliği)
  S.fixOrgs = function (st) {
    var n = 0;
    Object.values(st.orgs || {}).forEach(function (o) {
      if (!CW.Diplomacy.ORG_RULE[o.id]) return;
      var keep = o.members.filter(function (m) { return m === o.leader || m === 'SU' && o.leader === 'SU' || !CW.Diplomacy.orgRule(st, o.id, m); });
      n += o.members.length - keep.length; o.members = keep;
    });
    if (st.flags && st.flags.austriaFree && st.countries.AUT) st.countries.AUT.name = 'Avusturya';
    return n;
  };
  // V0.8.2: kayıt yapısının doğrulanması. Geçici listeler eksikse güvenle onarılır; çekirdek yapılar eksik ya da bozuksa kayıt reddedilir.
  S.CORE = { econ: 'object', countries: 'object', rel: 'object', chars: 'object', reps: 'object', factions: 'object', laws: 'object', sci: 'object', us: 'object', culture: 'object', orgs: 'object', intel: 'object', terr: 'object' };
  S.LISTS = ['decisions', 'news', 'notes', 'history', 'stats', 'wars', 'treaties', 'memory', 'tmem', 'reports', 'proposals', 'pendingLaws', 'presidium', 'leaders'];
  S.LAZY = ['reviews', 'chron']; // sonradan oluşan listeler: yoksa sessizce oluşturulur
  S.validate = function (st) {
    var fixed = [], isObj = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };
    Object.keys(S.CORE).forEach(function (k) { if (!isObj(st[k])) throw new Error('çekirdek yapı eksik ya da bozuk: ' + k); });
    if (!(typeof st.t === 'number' && isFinite(st.t) && st.t >= 0 && Math.round(st.t) === st.t)) throw new Error('oyun tarihi (t) geçersiz');
    S.LAZY.forEach(function (k) { if (st[k] === undefined) st[k] = []; else if (!Array.isArray(st[k])) throw new Error(k + ' bir liste değil'); });
    S.LISTS.forEach(function (k) { if (!Array.isArray(st[k])) { if (st[k] !== undefined) throw new Error(k + ' bir liste değil'); st[k] = []; fixed.push(k); } });
    if (!st.leaders.length) throw new Error('lider kaydı yok');
    if (!st.chars[st.leaderId]) throw new Error('lider karakteri bulunamadı');
    var e = st.econ; ['sec', 'policy', 'budget'].forEach(function (k) { if (!isObj(e[k])) throw new Error('ekonomi yapısı eksik: econ.' + k); });
    if (!Array.isArray(e.debt)) { e.debt = []; fixed.push('econ.debt'); } if (!Array.isArray(e.programs)) { e.programs = []; fixed.push('econ.programs'); } if (!Array.isArray(e.history)) { e.history = []; fixed.push('econ.history'); }
    CW.SECTORS.forEach(function (k) { var x = e.sec[k]; if (!isObj(x) || !isFinite(x.K) || !isFinite(x.A0)) throw new Error('ekonomi sektörü bozuk: ' + k); });
    ['gdp', 'reserves', 'P', 'M'].forEach(function (k) { if (typeof e[k] !== 'number' || !isFinite(e[k])) throw new Error('ekonomi değeri geçersiz: econ.' + k); });
    ['satisfaction', 'control', 'partySupport', 'tension', 'power'].forEach(function (k) { if (typeof st[k] !== 'number' || !isFinite(st[k])) throw new Error('değer geçersiz: ' + k); });
    if (!isObj(st.events)) { st.events = { fired: {}, sched: [], timed: [] }; fixed.push('events'); }
    if (!isObj(st.events.fired)) { st.events.fired = {}; fixed.push('events.fired'); } ['sched', 'timed'].forEach(function (k) { if (!Array.isArray(st.events[k])) { st.events[k] = []; fixed.push('events.' + k); } });
    if (!isObj(st.flags)) { st.flags = {}; fixed.push('flags'); } if (!isObj(st.counters)) { st.counters = { repression: 0, casualties: 0, interventions: 0, famine: 0, purges: 0 }; fixed.push('counters'); }
    if (!isObj(st.sci.lvl) || !isObj(st.sci.us) || !Array.isArray(st.sci.active) || !Array.isArray(st.sci.done)) throw new Error('bilim yapısı bozuk');
    if (st.warn !== undefined && (!isObj(st.warn) || !isObj(st.warn.list))) { st.warn = CW.Warn ? CW.Warn.fresh() : undefined; fixed.push('erken uyarı'); } // V0.8.4
    if (!isObj(st.guide)) st.guide = { on: false, done: {} }; // rehber yoksa kapalı başlar (eski kayıt ya da elle silinmiş)
    // V0.9: tanımı bulunmayan karar dosyaları sessizce silinmez: neden ve başlıkla onarım listesine ve bildirimlere yazılır
    var bad = st.decisions.filter(function (d) { return !(d && d.id && (d.kind !== 'event' || CW.Events.DEFS[d.ev])); });
    if (bad.length) {
      st.decisions = st.decisions.filter(function (d) { return bad.indexOf(d) < 0; });
      bad.forEach(function (d) { var nm = (d && d.title) || (d && d.ev) || 'adsız dosya'; fixed.push('kaldırılan karar dosyası: ' + nm + (d && d.critical ? ' (kritik)' : ''));
        if (Array.isArray(st.notes)) st.notes.unshift({ id: 'load' + st.notes.length, t: st.t, kind: 'politics', title: 'Karar dosyası kaldırıldı: ' + nm, text: 'Bu karar dosyasının tanımı bu sürümde bulunmadığı için uygulanamıyor; kayıt yüklenirken kaldırıldı' + (d && d.critical ? '. Dosya kritikti; sonucu oyuna uygulanmadı.' : '.'), link: null, read: false, critical: !!(d && d.critical) }); });
    }
    return fixed;
  };
  // V0.8.3: sürüm sürüm taşıma zinciri. Önceden tek uzun satırdaydı. Her adım bir kez, sırayla çalışır; uygulanan son adım
  // kayıtta s.mig olarak saklanır. Adımlar idempotenttir (zinciri bilmeyen eski kayıtlarda hepsi yeniden çalışır ve zararsızdır).
  // Yeni bir sürüm şema değiştiriyorsa listenin SONUNA yeni bir adım eklenir; mevcut adımların sırası değiştirilmez.
  S.MIGRATIONS_V08 = [
    { id: 1, ver: '0.3.1', why: 'eski usul Birlik ilhakları bölgesel hesaba', fn: function (s) { S.fixUnion(s); } },
    { id: 2, ver: '0.4', why: 'kurala aykırı kuruluş üyelikleri', fn: function (s) { S.fixOrgs(s); } },
    { id: 3, ver: '0.4', why: 'ölmüş Prezidyum üyeleri ve çekicilik sınırı', fn: function (s) { s.presidium = s.presidium.filter(function (id) { return s.chars[id] && s.chars[id].alive !== false; }); s.culture.soft = CW.clamp(s.culture.soft, 0, 100); } },
    { id: 4, ver: '0.5.3', why: 'bilgisayar birikimi mevcut seviyeye eşitlenir', fn: function (s) { if (s.econ.digital === undefined && CW.Economy.digitalTarget) s.econ.digital = CW.Economy.digitalTarget(s); } },
    { id: 5, ver: '0.7', why: 'petrol tükenmesi yükleme anından başlar; yeni modüller', fn: function (s) {
      if (s.econ.oilCurve === undefined && s.t > 0) s.flags.oilFrom = CW.year(s.t);
      CW.Powers.init(s); CW.USPol.init(s); CW.Nuke.init(s); CW.Real.init(s);
      if (s.flags.wsib === undefined) s.history.forEach(function (h) { if (h.text === 'Batı Sibirya petrol sahaları tamamlandı.') { s.flags.wsib = h.t; s.econ.oilCurve = CW.Real.oilTarget(s); } });
    } },
    { id: 6, ver: '0.8', why: 'ilk yıl rehberi', fn: function (s) { if (!s.guide) s.guide = { on: false, done: {} }; } },
    { id: 7, ver: '0.8.2', why: 'silah sınırlamada aşama yerine tarih yazılmıştı', fn: function (s) { if ((s.flags.armsControl || 0) > 3) { s.flags.armsTreatyT = s.flags.armsControl; s.flags.armsControl = 1; } } },
    { id: 8, ver: '0.8.3', why: 'petrol çöküşü olayı teknoloji ithalatını kalıcı kapatmıştı', fn: function (s, fixed) {
      var P = s.econ.policy;
      if (s.events.fired.oil_price_collapse && P.techImports === 0 && !s.flags.importFreezeFixed) {
        P.techImports = 1; s.flags.importFreezeFixed = s.t; fixed.push('teknoloji ithalatı');
        CW.note(s, 'economy', 'Teknoloji ithalatı yeniden açıldı', 'Eski sürümde petrol çöküşündeki "ithalatı kıs" seçeneği teknoloji ithalatını kalıcı olarak kapatıyordu. Bu kayıtta politika açık hâle getirildi; istemiyorsanız Ekonomi ekranından kapatabilirsiniz.', 'economy');
      }
    } },
    { id: 9, ver: '0.8.4', why: 'erken uyarı sistemi: boş başlar, bildirim üretmeden ilk değerlendirme', fn: function (s) { if (CW.Warn && (!s.warn || typeof s.warn !== 'object')) { s.warn = CW.Warn.fresh(); if (s.phase === 'play') CW.Warn.month(s, true); } } },
    { id: 10, ver: '0.8.6', why: 'tarihin hükmü: geçmiş on yıllar istatistiklerden yaklaşık olarak doldurulur', fn: function (s) { if (CW.Legacy && (!s.legacy || typeof s.legacy !== 'object')) { CW.Legacy.init(s); CW.Legacy.backfill(s); } } },
    { id: 11, ver: '0.8.7', why: 'beş yıllık planlar: içinde bulunulan dönemin kalanı için gerçekçi bir plan başlar', fn: function (s) { if (CW.Plan && (!s.plan || typeof s.plan !== 'object')) { s.plan = undefined; CW.Plan.migrate(s); } } },
    { id: 12, ver: '0.8.8', why: 'oynanış günlüğü: bu kayıttan itibaren tutulur', fn: function (s) { if (CW.PlayLog && (!s.plog || typeof s.plog !== 'object')) { s.plog = undefined; CW.PlayLog.init(s); } } }
  ]; // V0.8.x zinciri: yalnızca başvuru için tutulur, V0.9 kayıtlarında çalışmaz
  // V0.9 şemasının taşıma zinciri. Yeni bir onarım gerekirse listenin SONUNA yeni id ile eklenir; adımlar idempotenttir.
  S.MIGRATIONS = [
    { id: 1, ver: '0.9', why: 'V0.9 şemasının başlangıcı', fn: function () {} },
    // V0.9 düzeltmesi (oyun testi, Ekim 1955 kaydı): işgal altındaki Avusturya ve Franco İspanyası NATO'ya girebiliyordu
    { id: 2, ver: '0.9.1', why: 'Geçersiz NATO üyelikleri (işgal altındaki ya da tarafsız devlet, demokratik olmayan aday)', fn: function (s, fixed) {
      var o = s.orgs && s.orgs.NATO, F0 = ['USA', 'CAN', 'GBR', 'FRA', 'BEL', 'NLD', 'LUX', 'NOR', 'DNK', 'ISL', 'PRT', 'ITA', 'GRC', 'TUR', 'BRD'];
      if (!o || !CW.Diplomacy || !CW.Diplomacy.joinVeto) return;
      o.members.slice().forEach(function (m) { if (F0.indexOf(m) >= 0) return; var why = CW.Diplomacy.joinVeto(s, 'NATO', m); if (why) { o.members = o.members.filter(function (x) { return x !== m; }); fixed.push('NATO üyeliği geri alındı: ' + CW.cname(s, m) + ' (' + why + ')'); } });
    } },
    // Yalnız savaş kaydının açıkça kanıtladığı ana bölge devrini onar; geçerli ilhakları ve belirsiz vakaları bırak.
    { id: 3, ver: '0.9.2', why: 'Sınır savaşında devredilmiş ana bölgeler', fn: function (s, fixed) {
      var repairs = [], wars = s.wars || [];
      Object.keys(s.countries).forEach(function (id) {
        var c = s.countries[id], terr = CW.Military.homeTerr(id), owner = s.terr[terr], other = s.countries[owner];
        if (!c.alive || !other || !other.alive || owner === id || owner === 'SU' || id === 'SU' || s.colonies[terr]) return;
        if (!other.terr || other.terr.indexOf(terr) < 0 || c.terr.indexOf(terr) >= 0) return;
        // Aktif cepheye veya daha sonraki bir savaşa müdahale etme. En son tamamlanmış savaş delil olmalı.
        var involved = wars.filter(function (w) { return (w.terr || []).some(function (t) { return t.id === terr; }); });
        if (involved.some(function (w) { return w.active; })) return;
        involved.sort(function (a, b) { return (b.end || 0) - (a.end || 0); });
        var w = involved[0]; if (!w || w.type !== 'interstate' || w.goal !== 'border' || w.insurgent) return;
        var t = w.terr.filter(function (x) { return x.id === terr; })[0];
        if (!t || t.own !== id) return;
        var a = w.result === 'A' || (w.result === 'ceasefire' && t.ctrl > 0.5);
        var to = a ? w.a[0] : (w.result === 'B' || w.result === 'ceasefire') ? w.b[0] : null;
        if (to !== owner) return;
        repairs.push({ terr: terr, from: owner, to: id, war: w.id });
      });
      // Bütün iadeleri tek işlem olarak değerlendir. Birbirinin toprağını tutan devletler geçici olarak yok olmasın.
      var counts = {}; Object.keys(s.countries).forEach(function (id) { counts[id] = (s.countries[id].terr || []).length; });
      repairs.forEach(function (r) { counts[r.from]--; counts[r.to]++; });
      if (repairs.some(function (r) { return counts[r.from] <= 0; })) return;
      repairs.forEach(function (r) {
        s.terr[r.terr] = r.to;
        s.countries[r.from].terr = s.countries[r.from].terr.filter(function (x) { return x !== r.terr; });
        if (s.countries[r.to].terr.indexOf(r.terr) < 0) s.countries[r.to].terr.push(r.terr);
        (s.occ || []).forEach(function (o) { if (!o.done && o.terr === r.terr && o.war === r.war && o.by === r.from && o.from === r.to) { o.done = s.t; o.how = 'kayıt onarımı'; } });
        fixed.push('Ana bölge iade edildi: ' + r.terr + ' (' + CW.cname(s, r.from) + ' → ' + CW.cname(s, r.to) + ')');
      });
      if (repairs.length) s.mapDirty = true;
    } },
    { id: 4, ver: '0.9.2', why: 'Bölgesel askerî yardım maddesi', fn: function (s, fixed) {
      (s.treaties || []).forEach(function (t) { (t.clauses || []).forEach(function (c) { if (c.type === 'arms') { c.type = 'mil_aid'; if (!t.name || /undefined/.test(t.name)) t.name = CW.Diplomacy.autoName(s, t); fixed.push('Askerî yardım maddesi düzeltildi: ' + t.name); } }); });
    } },
    { id: 5, ver: '0.9.2', why: 'Geçersiz kurum başkanları ve lider hedefi', fn: function (s, fixed) {
      Object.keys(s.inst || {}).forEach(function (k) {
        var id = s.inst[k].head, c = s.chars[id];
        if (c && c.alive && !c.retired && !c.arrested && !c.dismissed) return;
        if (c) CW.Politics.vacate(s, c);
        if (s.inst[k].head === id) { s.inst[k].head = null; CW.Politics.vacateOffice(s, k); }
        fixed.push('Geçersiz kurum başkanı değiştirildi: ' + (c ? c.name : k));
      });
      var L = CW.leader(s); if (L && L.goal && L.goal.k === 'throne') { L.goal = { k: 'steady', tgt: null, prog: 0, mood: 0, since: s.t }; fixed.push('Görevdeki liderin eski halefiyet hedefi kapatıldı'); }
    } },
    { id: 6, ver: '0.9.2', why: 'Sona eren anlaşmaların süreli hakları', fn: function (s, fixed) {
      (s.treaties || []).forEach(function (t) {
        if (t.status === 'active' && t.months && s.t - t.start >= t.months) { CW.Diplomacy.endTreaty(s, t, 'expired'); fixed.push('Süresi dolmuş anlaşma kapatıldı: ' + t.name); }
        (t.clauses || []).forEach(function (c) {
          if (t.status === 'active' && !c.broken) return;
          if (c.type !== 'base' && c.type !== 'security_guarantee') return;
          var F = s.countries[c.from], X = s.countries[c.to], before = c.type === 'base' ? F && (F.bases || []).indexOf(c.to) >= 0 : X && (c.from === 'SU' ? X.suGuarantee : (X.guar || []).indexOf(c.from) >= 0);
          CW.Diplomacy.closeRight(s, c); c.live = false;
          var after = c.type === 'base' ? F && (F.bases || []).indexOf(c.to) >= 0 : X && (c.from === 'SU' ? X.suGuarantee : (X.guar || []).indexOf(c.from) >= 0);
          if (before && !after) fixed.push('Sona eren süreli hak kaldırıldı: ' + t.name);
        });
      });
    } },
    { id: 7, ver: '0.9.2', why: 'Tarafsızlıkla çelişen eski askerî bağlar', fn: function (s, fixed) {
      Object.values(s.countries).forEach(function (c) { if (CW.Diplomacy.enforceNeutrality(s, c)) fixed.push('Tarafsızlıkla uyumsuz askerî bağlar düzeltildi: ' + c.name); });
    } },
    { id: 8, ver: '0.9.2', why: 'Seçim ve yeni devlet siyasi profilleri', fn: function (s, fixed) {
      Object.values(s.countries).forEach(function (c) {
        if (!CW.Polity.real(c)) return;
        var changed = CW.Leaders.ensureProfile(s, c);
        if (c.gov === 'democracy' && c.govSince !== undefined && c.demSide && CW.Leaders.demSideOf(c) !== c.demSide) { CW.Leaders.demProfile(s, c, c.demSide); changed = true; }
        if (changed) fixed.push('Siyasi profil ve hükümet başkanı onarıldı: ' + c.name);
      });
    } },
    { id: 9, ver: '0.9.2', why: 'Eski askerî yardım anlaşmasının günlük adı', fn: function (s, fixed) {
      var lists = [s.history || [], s.news || [], s.notes || []];
      (s.leaders || []).forEach(function (l) { lists.push(l.log || []); });
      (s.treaties || []).forEach(function (t) {
        if (!(t.clauses || []).some(function (c) { return c.type === 'mil_aid'; })) return;
        var old = t.parties.map(function (id) { return CW.cname(s, id); }).join('–') + ' undefined';
        var name = t.name && t.name.indexOf('undefined') < 0 ? t.name : CW.Diplomacy.autoName(s, t), count = 0;
        lists.forEach(function (list) { list.forEach(function (row) { ['title', 'text'].forEach(function (key) {
          if (typeof row[key] === 'string' && row[key].indexOf(old) >= 0) { row[key] = row[key].split(old).join(name); count++; }
        }); }); });
        if (count) fixed.push('Eski askerî yardım günlük adı onarıldı: ' + name);
      });
    } },
    { id: 10, ver: '0.9.3', why: 'Lider kanalı ve siyasi hafıza için ek alanlar', fn: function (s) {
      CW.Statesmanship.init(s); Object.values(s.countries).forEach(function (c) { CW.Statesmanship.persona(s, c); });
    } },
    { id: 11, ver: '0.9.4', why: 'Tarihsel siyasi profiller; nötr kişisel çıkar varsayımı', fn: function (s) { Object.values(s.countries).forEach(function (c) { if (!CW.Statesmanship.profile(s,c)) return; var p=CW.Statesmanship.persona(s,c); if(p) { p.interest=0.5; p.opportunism=0.5; } }); } },
    { id: 12, ver: '0.9.4', why: 'Aynı liderin hükümet dönemi değişirken kişisel kimliğini koru', fn: function(s) { CW.Statesmanship.init(s); Object.values(s.countries).forEach(function(c){CW.Statesmanship.persona(s,c);}); } },
    { id: 13, ver: '0.9.4', why: 'Önceden uygulanmış kredinin kanıtlı teslimat kaydı; ikinci kez para verilmez', fn: function(s) {
      s.treaties.forEach(function(t){t.clauses.forEach(function(c){
        if(c.type!=='credit'||!c.executed||c.delivered!==undefined||!(c.amt>0))return;
        if(c.from!=='SU'&&c.to==='SU')c.delivered=c.amt;
        else if(c.from==='SU'&&typeof c.disb==='number'&&c.disb>=0&&c.disb<=12)c.delivered=(12-c.disb)*c.amt/12;
      });});
    } },
    { id: 14, ver: '0.9.4.1', why: 'Eski anlaşmalarda bitişten sonra başlayan uygulanmamış maddeleri açıkça işaretle', fn: function(s,fixed) {
      s.treaties.forEach(function(t){t.clauses.forEach(function(c){
        if(c.state==='failed'&&c.broken){c.broken=false;fixed.push('Başarısız uygulama ihlalden ayrıldı: '+t.name);}
        if (!t.months || (c.phase||0)<t.months || c.executed || c.timingRepair) return;
        c.timingRepair=true; c.state='failed'; c.live=false;
        c.reason='Başlangıç ayı anlaşma bitişinden önce değil; eski kayıttaki madde uygulanamaz.';
        fixed.push('Anlaşma tarih onarımı: '+t.name+' · '+CW.Diplomacy.TYPES[c.type]);
      });});
    } },
    { id: 15, ver: '0.9.4.1', why: 'Fonlanmış hazine işlemlerinin ek muhasebe metadata’sı; geçmişe para/yatırım verilmez', fn:function(s){
      var L=s.econ.treasuryUse;if(!L)return;
      if(!Array.isArray(L.projects))L.projects=[];if(!Array.isArray(L.log))L.log=[];
      ['committed','spent','refunded'].forEach(function(k){if(L[k]===undefined)L[k]=0;});
    } },
    { id: 16, ver: '0.10', why: 'Anlaşmayla gelen tarafsızlığın süresi', fn: function (s, fixed) {
      (s.treaties || []).forEach(function (t) {
        if (!t.months) return;
        (t.clauses || []).forEach(function (c) {
          var F = c.type === 'neutrality' && c.executed && s.countries[c.from]; if (!F || !F.flags || F.flags.neutral === undefined || F.flags.neutral === false || F.flags.neutralTr !== undefined || F.flags.neutral < t.start || (F.id === 'AUT' && s.flags.austriaFree !== undefined)) return;
          F.flags.neutralBy = F.flags.neutral;
          if (t.status === 'active') { F.flags.neutralTr = t.id; F.flags.neutralEnd = t.start + t.months; fixed.push('Tarafsızlığa bitiş tarihi eklendi: ' + F.name + ' (' + CW.dateStr(F.flags.neutralEnd) + ')'); }
          else { CW.Diplomacy.freeNeutral(F, s.t); fixed.push('Anlaşması bitmiş tarafsızlık kaldırıldı: ' + F.name); }
        });
      });
    } },
    { id: 17, ver: '0.10.1', why: 'Blok uzlaşmaları kriz günlüğünden kurulur; uzlaşılmış talebin birikmiş baskısı silinir', fn: function (s, fixed) {
      var P = s.blocs; if (!P || !P.press || P.deal) return;
      P.deal = CW.Bloc.dealsOf(s); P.wide = {}; (P.log || []).forEach(function (L) { if (L.res === 'give' || L.res === 'free') P.wide[L.k] = { cid: L.cid, t: L.end }; });
      Object.keys(P.deal).forEach(function (k) { if (/^(give|cond)$/.test(P.deal[k].res)) delete P.press[k]; });
      if (P.cur && P.deal[P.cur.k + '|' + P.cur.cid]) { var D = P.deal[P.cur.k + '|' + P.cur.cid]; P.cur.prev = { res: D.res, t: D.t, n: D.n || 0, y: null }; }
      if (Object.keys(P.deal).length) fixed.push('Blok içi uzlaşmalar kayda işlendi: ' + Object.keys(P.deal).length);
    } },
    { id: 18, ver: '0.11.1', why: 'Aynı ülkeye iki anlaşmayla ödenen aynı tür yardım', fn: function (s, fixed) { var A = CW.Diplomacy.dedupeAid(s); if (A.length) { CW.Economy.computeBudget(s); fixed.push('Çift ödenen yardım kaldırıldı, en yeni anlaşma geçerli: ' + A.join(', ')); } } },
    { id: 19, ver: '0.11.2', why: 'Toprağı olan ülke yanlışlıkla ortadan kalkmış sayılıyordu (Çinhindi savaşından sonra Kuzey Vietnam)', fn: function (s, fixed) {
      Object.values(s.countries).forEach(function (c) { if (c.alive || c.id === 'SU' || !s.rel[c.id] || !Object.keys(s.terr).some(function (k) { return s.terr[k] === c.id; })) return; c.alive = true; c.terr = Object.keys(s.terr).filter(function (k) { return s.terr[k] === c.id; }); c.suStatus = c.suStatus === 'soviet' ? 'none' : c.suStatus || 'none'; c.flags = c.flags || {}; if (fixed) fixed.push(c.name + ' yeniden var olan bir devlet.'); });
    } },
    { id: 20, ver: '0.11.2', why: 'Güçlü ordunun etkisi artık bir yılda birikiyor; süren yüksek savunma harcaması birikmiş sayılır', fn: function (s) { var g = CW.Influence.shieldPay(s.econ.policy.defense); if (g && s.shd === undefined) s.shd = CW.round(g, 4); } },
    { id: 21, ver: '0.11.2', why: 'Muhtaç sayılma ölçüsü değişti: kendi seçtiği blok üyeliği ve coğrafi yakınlık ülkeyi muhtaç yapmaz. Bu yüzden ortaklar toplu ayrılmaz', fn: function (s, fixed) {
      var N = CW.Needs; Object.keys(s.needs && s.needs.c || {}).forEach(function (id) { var r = s.needs.c[id]; if (N.out(s, id)) return; var g = N.target(s, id); if (g >= CW.TUNE.needs.off) return; if (r.v !== undefined) r.v = Math.min(r.v, CW.round(g, 1)); delete r.n; delete r.w; });
      (s.occ || []).forEach(function (o) { if (!o.done && !o.terr && o.by === 'EGY' && o.from === 'ISR' && o.name === 'Sina') { o.name = 'Necef'; if (fixed) fixed.push('Mısır\'ın İsrail\'den aldığı yer yanlış yazılmıştı: Sina değil Necef.'); } });
    } },
    { id: 22, ver: '0.11.4', why: 'Bölge sahipliği tek yerden okunuyor; işgal kayıtları bölge koduna bağlandı. Haritadaki sahipler değişmez', fn: function (s, fixed) {
      var La = CW.Land, l = La.init(s), base = {}, n = 0; CW.DATA.countries.forEach(function (c) { if (c.id !== 'SU') c.terr.forEach(function (t) { base[t] = c.id; }); });
      // Eskiden devirde yalnız harita değişiyordu: üretim ve nüfus eski sahibinde kaldığı için payı sıfır yazılır, geri verilince hayalî üretim taşınmaz
      Object.keys(base).forEach(function (t) { var o = s.terr[t], b = base[t]; if (!o || o === b || o === t || o === 'SU' || o === CW.Military.homeTerr(b) || l.r[t] || !s.countries[o] || t === CW.Military.homeTerr(b)) return; l.r[t] = { o: o, st: 'butun', from: b, asil: b, pl0: b, t: s.t, sp: 0, sg: 0 }; });
      (s.occ || []).forEach(function (o) { if (o.done || o.terr || o.r || !La.ZONE[o.name]) return; var r = La.ZONE[o.name].filter(function (x) { return La.owner(s, x) === o.from; }); if (r.length) { o.r = r; o.old = 1; n++; } });
      if (n && fixed) fixed.push('Bölge koduna bağlanan işgal: ' + n);
    } },
    { id: 23, ver: '0.11.4', why: 'Küçülme hedefli bitmiş planların sonuç yazısı', fn: function (s) { if (CW.Plan) CW.Plan.markShrunk(s); } },
    { id: 24, ver: '0.11.4', why: 'Yakınlaşma takibi olmayan kayıtta bugünkü durum başlangıç sayılır', fn: function (s) { if (CW.Surge) CW.Surge.init(s); } },
    { id: 25, ver: '0.12', why: 'Bağımsız olmuş ülkeler sömürge adını taşıyordu. Yalnız ad değişir', fn: function (s, fixed) { var A = CW.Names ? CW.Names.sync(s) : []; if (A.length && fixed) fixed.push('Yeni adını alan ülke: ' + A.map(function (x) { return x[1] + ' → ' + x[2]; }).join(', ')); } },
    { id: 26, ver: '0.12.1', why: 'Kriz anlaşmasına rağmen süren ABD savaşı (V0.12.0 öncesi kayıt)', fn: function (s) { if ((s.mig || 0) < 25) CW.Military.oldDeal(s); } },
    { id: 27, ver: '0.12.1', why: 'Süren tek adımlı bilgisayar ağı projesi aşamalı işe geçer', fn: function (s) { if (CW.Grand) CW.Grand.fromOld(s); } },
    { id: 28, ver: '0.12.2', why: 'Konusu kalmamış ya da açılamayan dosya kapanır', fn: function (s, fixed) { if (CW.Stale) CW.Stale.clean(s, fixed); } },
    { id: 29, ver: '0.12.3', why: 'Makine payı tedarikçinin kimliğiyle tutulur; silinmiş güç merkezi dosyası bir kez yeniden gelir', fn: function (s) { if (CW.Mach) CW.Mach.fromOld(s); if (CW.Pole) CW.Pole.reask(s); } }
  ];
  S.runMigrations = function (s, fixed) {
    var from = s.mig || 0;
    S.MIGRATIONS.forEach(function (m) { if (m.id > from) m.fn(s, fixed || []); });
    s.mig = S.MIGRATIONS[S.MIGRATIONS.length - 1].id;
  };
  S.deserialize = function (txt) {
    var o; try { o = JSON.parse(txt); } catch (e) { return CW.fail('Kayıt dosyası okunamadı'); }
    if (!o || o.app !== 'soguk-savas' || !o.state) return CW.fail('Bu dosya geçerli bir Soğuk Savaş kaydı değil');
    if (o.state.v === 1 || o.state.v === 2) return CW.fail(S.OLD_MSG, { old: true });
    if (o.state.v !== S.VERSION || o.schema !== S.SCHEMA) return CW.fail('Bu kayıt farklı bir sürüme ait (şema ' + (o.schema || o.state.v) + '); bu sürümle yüklenemiyor. Dosya değiştirilmedi.');
    var s = o.state;
    if (typeof s.t !== 'number' || !s.econ || !s.countries || !s.rel) return CW.fail('Kayıt eksik veya bozuk');
    var fixed;
    try { if (!s.events || typeof s.events !== 'object' || Array.isArray(s.events)) s.events = { fired: {}, sched: [], timed: [], _fixed: 1 }; S.migrate(s); fixed = S.validate(s); if (s.events._fixed) { delete s.events._fixed; fixed.push('events'); }
      S.runMigrations(s, fixed);
    } catch (e) { return CW.fail('Kayıt yüklenemedi (bozuk ya da eksik): ' + e.message); }
    // V0.8.2: deneme ayı — kaydın bir kopyası bir ay ilerletilir; ilerletilemeyen kayıt kabul edilmez
    if (s.phase === 'play') { try { var c = CW.deep(s); c._trial = true; CW.Turn.advanceMonth(c, function (x) { x.decisions = []; }); } catch (e2) { return CW.fail('Kayıt yüklenemedi: oyun bu kayıtla ilerletilemiyor (' + e2.message + ')'); } }
    return CW.ok('Yüklendi' + (fixed && fixed.length ? ' (onarılan: ' + fixed.join(', ') + ')' : ''), { state: s, fixed: fixed || [] });
  };
  S.hash = function (s) { var c = CW.deep(s); delete c._rep; delete c.notes; return CW.hashStr(JSON.stringify(c)); };
})();
