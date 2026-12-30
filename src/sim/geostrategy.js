// Mevcut ABD bütçesi, diplomasi ve kriz motorunun kaynak sınırlı stratejik katmanı.
(function () {
  'use strict';
  var G = CW.Statesmanship, D = CW.Diplomacy;
  G.support = function (s, sp, topic) {
    var ids = {};
    s.treaties.forEach(function (t) { if (t.status !== 'active') return; t.clauses.forEach(function (c) { if (c.type === 'support' && c.live && !c.broken && c.to === sp && c.topic === topic && (topic !== 'crisis' || s.crisis && c.crisis === s.crisis.id)) ids[c.from] = true; }); });
    return Object.keys(ids).length;
  };
  G.nonaggression = function (s, a, b) {
    return s.treaties.some(function (t) { return t.geo && t.status === 'active' && t.clauses.some(function (c) { return c.live && !c.broken && c.type === 'nonaggression' && (c.from === a && c.to === b || c.from === b && c.to === a); }); });
  };
  G.attack = function (s, a, b) {
    s.treaties.forEach(function (t) { if (!t.geo || t.status !== 'active') return; t.clauses.forEach(function (c) {
      if (c.live && !c.broken && c.type === 'nonaggression' && (c.from === a && c.to === b || c.from === b && c.to === a)) { c.broken = true; c.live = false; G.promise(s, a, b, false, 'Saldırmazlık paktına rağmen saldırı: ' + t.name); }
    }); });
  };
  G.dollarIntegration = function (s, id) {
    var N = CW.TUNE.geo.network, c = s.countries[id], institutional = CW.isMember(s, 'BW', id) ? N.bw : 0, econ = s.rel[id] ? Math.max(0, s.rel[id].USA.econ) / 100 : 0;
    return CW.clamp(institutional + econ * N.economic + Math.min(N.aid, Math.max(0, c.aidUS || 0) / Math.max(1, c.gdp)), 0, N.dollarCap);
  };
  G.interventionCap = function (s, w, target) {
    s.treaties.forEach(function (t) { if (t.status !== 'active') return; t.clauses.forEach(function (c) { if (c.type === 'reduce_presence' && c.live && !c.broken && c.from === 'USA' && c.war === w.id && c.geoCap !== undefined) target = Math.min(target, c.geoCap); }); });
    var host = (w.usSide > 0 ? w.a : w.b).filter(function (id) { return id !== 'USA' && s.countries[id]; })[0];
    if (host && target >= 5 && G.deterrence(s, 'SU', host) > G.deterrence(s, 'USA', host) + 0.75) target = 4;
    var other = CW.sum(s.wars.filter(function (x) { return x !== w && x.active; }), function (x) { return CW.Military.COST[x.usLevel || 0] / CW.Economy.RUB_USD; });
    var budget = s.us.gdp * s.us.defense * CW.TUNE.geo.warFraction;
    while (target > 0 && CW.Military.COST[Math.round(target)] / CW.Economy.RUB_USD + other > budget) target--;
    return target;
  };
  G.usBudget = function (s) {
    var g = G.init(s);
    if (!g.us) g.us = { cash: 0, allocated: 0, spent: 0, refunded: 0, last: -1 };
    var b = g.us;
    if (b.last !== s.t) {
      var monthly = Math.max(0, s.us.gdp * 1000 * s.us.aid / 12 * CW.TUNE.geo.aidFraction);
      // Bu pay zaten u.deficit içindeki yardım gideridir; ikinci kez borç yaratılmaz.
      var add = Math.min(monthly, Math.max(0, monthly * CW.TUNE.geo.usCarryMonths - b.cash));
      b.cash += add; b.allocated += add; b.last = s.t;
    }
    return b;
  };
  G.usCost = function (d) { return CW.sum(d.clauses, function (c) { return c && c.type === 'aid' && c.from === 'USA' ? c.amt * (d.months || 12) / 12 : 0; }); };
  G.fundingError = function (s, d) {
    var cost = G.usCost(d), b = s.geo && s.geo.us;
    if (cost && (!d.months || !b || cost > b.cash)) return 'ABD yardım taahhüdü için ayrılmış kaynak yetersiz veya vade belirsiz';
    return null;
  };
  G.fund = function (s, t) {
    var cost = G.usCost(t); if (!cost) return;
    var b = s.geo.us; b.cash -= cost; b.spent += cost; t.escrow = cost;
  };
  G.delivery = function (s, t, c) {
    if (c.type !== 'aid' || !t.geo && c.from !== 'USA') return;
    var x = s.countries[c.to], p = G.persona(s, x, true), waste = p ? p.interest * p.opportunism * CW.TUNE.geo.leaderWaste : 0;
    if (c.from === 'USA') {
      var due = c.amt / 12, paid;
      if (t.escrow !== undefined) { paid = Math.min(Math.max(0, t.escrow), due); t.escrow = Math.max(0, t.escrow - paid); }
      else { var b = G.usBudget(s); paid = Math.min(b.cash, due); b.cash -= paid; b.spent += paid; } // V092 sözleşmesinin gelecekteki taksiti
      if (c.to === 'SU') s.econ.reserves += paid;
      else x.aidUS += paid / 1000 * 12 * 1.2 * (1 - waste);
      c.delivered = (c.delivered || 0) + paid;
      if (due - paid > 1e-8 && c.missedT !== s.t) {
        c.missedT = s.t; c.arrears = (c.arrears || 0) + due - paid;
        if (D.breach) D.breach(s, t, c, 'Yardım taksiti tam ödenmedi: ' + CW.fmt(paid,1) + ' / ' + CW.fmt(due,1) + ' milyon $');
        else G.promise(s, 'USA', c.to, false, 'Yardım taksiti ödenmedi: ' + t.name);
        if (c.to === 'SU' && (c.noticeT === undefined || s.t - c.noticeT >= 6)) { c.noticeT = s.t; CW.note(s, 'diplomacy', 'ABD yardım taksiti ödenmedi', t.name + ': ' + CW.fmt(paid, 1) + ' / ' + CW.fmt(due, 1) + ' milyon $ ödendi. Verilmeyen kısım rezervlere yazılmadı.', 'treaties'); }
      }
    } else if (c.from === 'SU') x.aidSU -= c.amt / 1000 * 1.2 * waste;
    if (p) x.aidLoss = waste; // Gizli gerçek: yalnız Know anlık görüntüsüyle oyuncuya ulaşır.
  };
  // Eski müttefik istikrar yardımı korunur; artık peşin fonlanan tek aylık teslimattır.
  G.allyAid = function (s, c) {
    G.usBudget(s);
    var r = D.sign(s, { geo: true, proposer: 'USA', parties: ['USA', c.id], clauses: [{ type: 'aid', from: 'USA', to: c.id, amt: CW.TUNE.geo.allyGrant * 12 }], months: 1 });
    if (r.ok) c.stab = Math.min(0.95, c.stab + CW.TUNE.geo.allyStability);
    return r;
  };
  G.settlement = function (s, t, status) {
    if ((!t.geo && t.escrow === undefined) || t.settled) return; t.settled = true;
    if (t.escrow > 0 && s.geo.us) { s.geo.us.cash += t.escrow; s.geo.us.refunded += t.escrow; t.escrow = 0; }
    if (!t.geo) return;
    if (status === 'expired') t.parties.forEach(function (sp) {
      var own = t.clauses.filter(function (c) { return c.from === sp; });
      if (!own.length) return;
      var fraction = own.some(function(c){return c.broken;}) ? 0 : CW.sum(own, function (c) { return D.fulfillment(s, t, c); }) / own.length;
      t.parties.forEach(function (id) { if (id !== sp) G.promise(s, sp, id, true, 'Gerçekleşen taahhütlerin kapanışı: ' + t.name, fraction / (t.parties.length - 1)); });
    });
  };
  G.integrations = function (s) {
    var N = CW.TUNE.geo.network, net = {}, out = { SU: 1 };
    s.treaties.forEach(function (t) {
      if (t.status !== 'active' || t.parties.indexOf('SU') < 0) return;
      var maturity = CW.clamp((s.t - t.start) / N.maturity, 0, 1);
      t.clauses.forEach(function (c) {
        if (!c.live || c.broken || c.from !== 'SU' && c.to !== 'SU') return;
        [c.from, c.to].forEach(function (id) {
          if (!id || id === 'SU') return;
          var x = net[id] || (net[id] = { trade: 0, clearing: false, tech: 0 });
          if (c.type === 'trade') x.trade = Math.max(x.trade, (c.lvl || 1) / 3 * maturity);
          if (c.type === 'clearing') x.clearing = true;
          if (c.type === 'tech') x.tech = Math.max(x.tech, N.tech * maturity);
        });
      });
    });
    Object.values(s.countries).forEach(function (c) {
      if (c.id === 'SU') return;
      var x = net[c.id] || { trade: 0, clearing: false, tech: 0 }, aid = Math.min(N.aid, Math.max(0, c.aidSU || 0) / Math.max(1, c.gdp));
      out[c.id] = CW.clamp(x.trade * (x.clearing ? N.clearing : N.trade) + x.tech + aid, 0, N.cap);
    });
    return out;
  };
  // Üyelik tek başına GSYH taşımaz; ay içinde bütün anlaşmalar yalnız bir kez taranır.
  G.integration = function (s, id, index) { return (index || G.integrations(s))[id] || 0; };
  G.priority = function (s, c) {
    if (!CW.Polity.real(c) || c.id === 'USA' || !s.rel[c.id] || c.suStatus === 'satellite') return -1;
    var r = s.rel[c.id].USA, dispute = CW.World.atWar(s, c.id) ? 3 : 0;
    return Math.log(1 + c.gdp) + dispute + (c.region === 'mideast' ? 2 : 0) + ((c.bases || []).indexOf('SU') >= 0 ? 3 : 0) + r.trust / 30 - r.threat / 40;
  };
  G.usStrategy = function (s) {
    var b = G.usBudget(s), g = G.init(s), reported = [];
    if (g.strategyT === s.t) return; g.strategyT = s.t;
    if (G.usPlan) G.usPlan(s);
    g.offers.forEach(function (o) {
      if (o.status !== 'pending') return;
      var c = s.countries[o.country];
      if (!c || !c.alive || s.t >= o.deadline) { o.status = 'expired'; return; }
      if (s.t <= o.start) return;
      // Aynı ay SSCB de teklif sunabilir; en büyük çeki seçmek zorunlu değildir.
      var why = D.validate(s, o.draft, true), ev = why ? null : D.evaluate(s, o.draft)[c.id];
      if (!ev || !ev.accept) { o.status = why ? 'unfunded' : 'declined'; return; }
      var r = D.sign(s, o.draft); o.status = r.ok ? 'signed' : 'declined'; if (r.ok) { o.treaty = r.treaty; G.memory(s, c.id, 'USA', 2, 'Washington ile müzakere tamamlandı'); }
    });
    if (s.t % CW.TUNE.geo.reviewMonths !== 0 || b.cash < 1) return;
    var usS = CW.Loop ? CW.Loop.usScore(s, CW.Loop.worthAll(s)) : {}; // V0.11.1: bize kattığı değer × koparma ihtimali
    var targets = Object.values(s.countries).map(function (c) { return { c: c, p: G.priority(s, c) + (usS[c.id] || 0) + (g.usPlan && g.usPlan.goals.some(function (x) { return x.country === c.id; }) ? CW.TUNE.protocol.planFocus : 0) }; }).filter(function (x) { return x.p > 0 && !(CW.USStrat && CW.USStrat.avoid(s, x.c.id)) && !(CW.Pole && CW.Pole.path(s) === 'us' && x.c.suStatus && x.c.suStatus !== 'none') /* V0.12.1: birlikte dengeleyen Washington ortaklarımıza gitmez */ /* V0.10.2: karşılık gören teklif yinelenmez */ && (!g.reviewed[x.c.id] || s.t - g.reviewed[x.c.id] >= CW.TUNE.geo.reviewCooldown); }).sort(function (a, b) { return b.p - a.p || (a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0); }).slice(0, CW.TUNE.geo.maxOffers);
    targets.forEach(function (x) {
      var c = x.c, amt = Math.floor(Math.min(CW.TUNE.geo.aidMax, b.cash / CW.TUNE.geo.maxOffers, Math.max(20, c.gdp * 2)));
      if (amt < 1) return;
      var clauses = [{ type: 'aid', from: 'USA', to: c.id, amt: amt }, { type: 'support', from: c.id, to: 'USA', topic: 'un' }];
      if (s.us.posture === 'rollback' && c.sov < 0.65) clauses[1] = { type: 'port', from: c.id, to: 'USA' };
      var prior = g.offers.filter(function (o) { return o.country === c.id && o.status === 'declined'; }).slice(-1)[0];
      if (prior && prior.draft.clauses.some(function (x) { return x.type === 'port'; })) clauses[1] = { type: 'support', from: c.id, to: 'USA', topic: 'un' };
      if (s.us.posture === 'detente') clauses[1] = { type: 'nonaggression', from: 'USA', to: c.id };
      if (CW.World.atWar(s, c.id) && s.us.posture !== 'detente' && s.us.mil > 5 && G.deterrence(s, 'USA', c.id) >= G.deterrence(s, 'SU', c.id)) clauses.push({ type: 'mil_aid', from: 'USA', to: c.id });
      var d = { geo: true, proposer: 'USA', parties: ['USA', c.id], clauses: clauses, months: 12 };
      if (D.validate(s, d, true)) return;
      g.offers.push({ id: CW.uid(s, 'usoffer'), country: c.id, public: true, start: s.t, deadline: s.t + CW.TUNE.geo.offerMonths, status: 'pending', draft: d }); g.reviewed[c.id] = s.t;
      if (c.suStatus !== 'none' && c.suStatus) reported.push(c.id);
    });
    if (reported.length) CW.Influence.rivalMonth(s, reported);
    g.offers = g.offers.filter(function (o) { return o.status === 'pending' || s.t - o.start < 24; });
  };
  G.regionalCrisis = function (s) {
    var g = G.init(s); if (s.crisis || s.t % 6 || g.lastCrisis !== undefined && s.t - g.lastCrisis < CW.TUNE.geo.crisisCooldown) return;
    var c = Object.values(s.countries).filter(function (x) { return CW.Polity.real(x) && CW.World.atWar(s, x.id) && ((x.bases || []).indexOf('SU') >= 0 || x.suGuarantee) && ((x.bases || []).indexOf('USA') >= 0 || (x.guar || []).indexOf('USA') >= 0); })[0];
    if (c) { g.lastCrisis = s.t; CW.Military.crisisCheck(s, 'regional_' + c.id); }
  };
  G.crisisTerms = function (s, k, pk, fromUS) {
    var c = s.countries[CW.Military.friend(s, k)];
    if (k.cause.indexOf('regional_') === 0 && (pk === 'mutual' || pk === 'guarantee')) {
      var w = s.wars.filter(function (x) { return x.active && x.a.concat(x.b).indexOf(k.stake) >= 0; })[0];
      if (w) { var clauses = [{ type: 'reduce_presence', from: 'SU', to: 'USA', war: w.id }]; if (pk === 'mutual') clauses.push({ type: 'reduce_presence', from: 'USA', to: 'SU', war: w.id }); D.sign(s, { geo: true, parties: ['SU', 'USA'], clauses: clauses, months: 24, name: c.name + ' bölgesel gerilimi azaltma protokolü' }); }
    }
    if (pk === 'guarantee' && c && c.alive) D.sign(s, { geo: true, proposer: 'USA', parties: ['USA', c.id], clauses: [{ type: 'nonaggression', from: 'USA', to: c.id }], months: 60 });
    if ((pk === 'mutual' || pk === 'guarantee' && fromUS) && k.cause.indexOf('base') === 0) { // Türkiye'de ABD üssü varsa boşaltılır; füze sözü ayrıca Mi.usMissilesTUR'a bağlıdır
      var t = s.countries.TUR;
      if (t) { t.bases = (t.bases || []).filter(function (id) { return id !== 'USA'; }); s.treaties.forEach(function (tr) { tr.clauses.forEach(function (cl) { if (tr.status === 'active' && cl.type === 'base' && cl.from === 'TUR' && cl.to === 'USA') { cl.broken = true; cl.live = false; } }); }); }
    }
    G.log(s, k.name + ': uygulanan uzlaşma — ' + CW.Military.DEALS[pk].name);
  };
})();
