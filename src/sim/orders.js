// V0.11.1 (A): tekrarı azaltan araçlar. Yeni kural koymaz; oyuncunun elle yapabildiği işlemleri (Dp.act, Dp.propose, Dp.proposeStatus, Dp.inviteOrg) aynı bedelle çağırır.
// - CW.Orders: "Yakınlaş" emri. Oyuncu ülkeleri, hedef statüyü ve yıllık bütçeyi seçer; Dışişleri ziyareti, anlaşmayı ve statü teklifini kendisi yapar.
//   Durum: s.orders = { n, list: [{ id, goal, cap, t, st: 'run'|'done'|'stop', end, c: { ülke: { st: 'run'|'done'|'stuck'|'budget'|'stop', best, bt, last, ok, log, why } } }] }
// - CW.Pace: "önemli bir şey olana kadar ilerlet" için durma nedenleri (yalnız okur).
// - CW.Packs: adıyla saklanan iki taraflı anlaşma taslakları (s.packs).
// Hiçbiri rastgelelik kullanmaz; emir yoksa aylık adım hiçbir şey yapmaz.
(function () {
  'use strict';
  var O = CW.Orders = {}, Dp = CW.Diplomacy, E = CW.Economy;
  var T = function () { return CW.TUNE.order; };
  var RUNGS = ['econ', 'strategic', 'ally'];
  O.GOALS = { econ: 'ekonomik ortak', strategic: 'stratejik ortak', ally: 'müttefik' };
  O.ASKS = { war: 'savaş', rival: 'rakip', base: 'üs', guarantee: 'güvenlik garantisi' };
  O.list = function (s) { return (s.orders && s.orders.list) || []; };
  O.running = function (s) { return O.list(s).filter(function (o) { return o.st === 'run'; }); };
  O.of = function (s, id) { return O.running(s).filter(function (o) { return o.c[id] && o.c[id].st === 'run'; })[0] || null; };
  O.rub = function (v) { return CW.fmt(v, 1) + ' milyar ₽'; };
  var rank = function (c) { return Dp.RANK[c.suStatus] || 0; };

  // ---------- Emrin yıllık yükü ----------
  O.cost = function (s, o) { return CW.sum(s.treaties, function (t) { return t.status === 'active' && t.order === o.id ? CW.sum(t.clauses, Dp.clauseCost) : 0; }) * s.econ.P + (CW.Loop ? CW.sum(CW.Loop.running(s), function (i) { return i.order === o.id ? i.perR * 12 : 0; }) : 0); }; // V0.11.2: istek olarak kurulan tesis de sayılır
  O.left = function (s, o) { return Math.max(0, o.cap - O.cost(s, o)); };

  // ---------- Sıradaki basamak ve önündeki engel ----------
  O.next = function (s, id, goal) { var r = rank(s.countries[id]); return RUNGS.filter(function (k) { return Dp.RANK[k] > r && Dp.RANK[k] <= Dp.RANK[goal]; })[0] || null; };
  // kind: ok | hard (kural engeli) | wait (yakında reddetti) | trust | depth | total
  O.gate = function (s, id, st) {
    var c = s.countries[id], tr = s.rel[id].SU.trust, f = c.flags || {}, veto = Dp.statusVeto(s, id, st);
    if (veto) return st === 'strategic' && tr < 0 ? { kind: 'trust', v: tr, why: 'Moskova\'ya güven ' + CW.fmt(tr) + ', en az 0 olmalı' } : { kind: 'hard', v: 0, why: veto };
    if (f['stRej_' + st] !== undefined && s.t - f['stRej_' + st] < 6) return { kind: 'wait', v: 0, why: 'teklifi yakın zamanda reddetti' };
    var P = Dp.statusParts(s, id, st), v = CW.sum(P, function (p) { return p[1]; });
    if (v <= -900) { var d = Dp.depth(s, id), n = Dp.DEPTH_NEED[st]; return d.v < n ? { kind: 'depth', v: d.v, why: 'ilişkinin derinliği ' + CW.fmt(d.v, 1) + '/' + n } : { kind: st === 'econ' ? 'depth' : 'hard', v: st === 'econ' ? 0 : v, why: P[0][0] }; } // ekonomik ortaklık önce işleyen bir ticaret bağı ister
    if (v >= 0) { var nd = CW.Needs, a = nd ? nd.ask(s, id, st) : null, y = nd && nd.needy(s, id); return { kind: 'ok', v: v, ask: a, why: a ? 'kabul eder, karşılığında ' + a.txt + ' ister' : y ? 'şartsız kabul eder: ' + nd.why(s, id) : 'teklifi kabul eder' }; }
    var neg = P.filter(function (p) { return p[1] < 0; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2).map(function (p) { return p[0] + ' ' + CW.sgn(p[1]); });
    return { kind: 'total', v: v, why: 'değerlendirme ' + CW.sgn(v) + ' (' + neg.join(', ') + ')' };
  };

  // ---------- Kendi başına atılmayacak adım ----------
  // Dönen: null (serbest) ya da { k: tür, txt: oyuncuya sorulacak cümle }
  // Müttefikimizin (RANK >= 3), desteklediğimiz tarafın ya da bizim savaştaki düşmanımız mı? Dönen: null ya da { w, txt }
  O.foe = function (s, id) {
    var r = null; s.wars.some(function (w) {
      var sd = !w.active ? 0 : w.a.indexOf(id) >= 0 ? 1 : w.b.indexOf(id) >= 0 ? -1 : 0; if (!sd) return false;
      var opp = sd > 0 ? w.b : w.a, al = opp.filter(function (x) { return x !== 'SU' && s.countries[x] && rank(s.countries[x]) >= 3; }), sup = w.suSide === -sd && w.suLevel > 0;
      if (opp.indexOf('SU') < 0 && !al.length && !sup) return false;
      var who = opp.indexOf('SU') >= 0 ? 'bizimle savaşta' : al.length ? 'müttefikimiz ' + al.map(function (x) { return CW.cname(s, x); }).join(', ') + ' ile savaşta' : 'desteklediğimiz ' + CW.Military.sideName(s, w, -sd) + ' ile savaşta';
      r = { w: w.id, txt: CW.cname(s, id) + ', ' + who + ' (' + w.name + ').' }; return true;
    }); return r;
  };
  O.askFor = function (s, id, cl) {
    var n = CW.cname(s, id), war = CW.World.atWar(s, id), fo = O.foe(s, id);
    if (fo) return { k: 'foe:' + fo.w, txt: fo.txt + ' Yakınlaşma emri bu ülkeyle anlaşma ve statü adımı atmak istiyor.' };
    if (cl.type === 'base') return { k: 'base', txt: n + ': Sovyet üssü istenecek. Üs, ülkeyi ve bizi çatışmaya açık hâle getirir.' };
    if (cl.type === 'security_guarantee') return { k: 'guarantee', txt: n + ': güvenlik garantisi verilecek. Ülke saldırıya uğrarsa savunmakla yükümlü oluruz.' };
    if (war && (cl.type === 'mil_aid' || cl.type === 'status')) return { k: 'war', txt: n + ' savaşta: ' + (cl.type === 'status' ? 'ittifak' : 'askerî yardım') + ' bizi bu savaşa yaklaştırır.' };
    if (cl.type === 'status' && cl.status !== 'strategic' && Dp.backyard(s, id)) return { k: 'yard', txt: n + ' ile ittifak kurulacak. ABD\'nin yakınında olduğu için Washington bunu krizle karşılar.' };
    var mag = { mil_aid: 6, aid: 2, credit: 1 }[cl.type] || 0; if (!mag || !CW.Ties) return null;
    var hurt = CW.Ties.rivalCost(s, id, mag).filter(function (x) { var c = s.countries[x.id]; return x.mag <= -T().rival && s.rel[x.id] && (rank(c) >= 1 || s.rel[x.id].SU.trust > 20); });
    return hurt.length ? { k: 'rival', txt: n + ': ' + Dp.TYPES[cl.type].toLocaleLowerCase('tr') + ' ' + hurt.map(function (x) { return CW.ek(x.name, 'in') + ' güvenini ' + CW.fmt(-x.mag, 1); }).join(', ') + ' puan düşürür.' } : null;
  };

  // ---------- Paket seçimi (yalnız okur) ----------
  O.held = function (s, id) {
    var h = {}; s.treaties.forEach(function (t) { if (t.status !== 'active' || t.parties.indexOf('SU') < 0 || t.parties.indexOf(id) < 0 || (t.months && s.t - t.start >= t.months)) return; t.clauses.forEach(function (c) { if (c.broken || c.state === 'failed' || [c.from, c.to].indexOf(id) < 0) return; h[c.type] = Math.max(h[c.type] || 0, c.type === 'trade' ? c.lvl || 1 : 1); }); });
    return h;
  };
  // Dönen: { d: taslak, cost } ; { ask } ; { need: eksik bütçe } ya da {}
  O.plan = function (s, id, gate, left, okd, st) {
    var c = s.countries[id], h = O.held(s, id), out = {}, P = s.econ.P, amt = CW.clamp(Math.round(c.gdp * 4 / 50) * 50, 50, T().aidMax);
    var mk = function (cls) { return { parties: ['SU', id], clauses: cls, months: cls.some(function (x) { return Dp.clauseYear(x) > 0; }) ? 60 : 120, name: '' }; };
    var ev = function (cls) { var d = mk(cls); if (Dp.validate(s, d)) return null; return Dp.evaluate(s, d)[id]; };
    var cost = function (cls) { return CW.sum(cls, Dp.clauseYear) * P; };
    var need = function (cls) { return st && Dp.DEPTH_NEED[st] ? Dp.depth(s, id, cls).v < Dp.DEPTH_NEED[st] : false; };
    var A = [], cur = null, tr = function (x) { var B = A.concat([x]), e = ev(B); if (!e || e.rejected.length) return; if (!cur ? e.total >= -20 : e.total >= cur.total || (e.accept && need(A))) { A = B; cur = e; } };
    // 1) Bedelsiz maddeler
    if ((h.trade || 0) < 3) { tr({ type: 'trade', from: 'SU', to: id, lvl: 3, phase: 0 }); if (!A.length && !h.trade) tr({ type: 'trade', from: 'SU', to: id, lvl: 1, phase: 0 }); }
    ['clearing', 'nonaggression', 'cultural'].forEach(function (k) { if (!h[k]) tr({ type: k, from: 'SU', to: id, phase: 0 }); });
    if (cur && cur.accept && !(gate.kind === 'depth' && need(A))) { out.d = mk(A); out.cost = 0; return out; }
    // 2) Bedelli maddeler: ucuzdan pahalıya; bütçeyi aşan ve izin isteyen adım atlanır
    var paid = [{ type: 'tech', from: 'SU', to: id, field: 'industry', phase: 0 }, { type: 'credit', from: 'SU', to: id, amt: Math.max(100, amt), rate: 0.025, term: 120, phase: 0 }, { type: 'aid', from: 'SU', to: id, amt: amt, phase: 0 }];
    if (!CW.isMember(s, 'NATO', id)) paid.push({ type: 'mil_aid', from: 'SU', to: id, phase: 0 });
    if (st === 'ally') paid.push({ type: 'security_guarantee', from: 'SU', to: id, phase: 0 }, { type: 'base', from: id, to: 'SU', phase: 0 });
    var na = CW.Needs ? CW.Needs.ask(s, id, st) : null; if (na && na.cl) paid.sort(function (x, y) { return (y.type === na.cl.type ? 1 : 0) - (x.type === na.cl.type ? 1 : 0); }); // V0.11.2: ülkenin istediği madde önce
    var n0 = A.length, ask = null;
    for (var i = 0; i < paid.length; i++) {
      var x = paid[i]; if (h[x.type]) continue;
      var B = A.concat([x]), e = ev(B); if (!e || e.rejected.length || (cur && e.total < cur.total && !e.accept)) continue;
      var q = O.askFor(s, id, x); if (q && /^foe/.test(q.k) && okd[q.k]) q = null; if (q && !okd[q.k]) { if (okd[q.k] === undefined && e.accept && !ask) ask = q; continue; }
      if (cost(B) > left + 1e-9) { out.need = Math.min(out.need === undefined ? 1e9 : out.need, cost(B)); continue; }
      A = B; cur = e; if (e.accept && !(gate.kind === 'depth' && need(A))) break;
      if (e.accept && gate.kind !== 'depth') break;
    }
    if (A.length && cur && cur.accept && (A.length > n0 || n0)) { out.d = mk(A); out.cost = cost(A); return out; }
    if (ask) out.ask = ask; return out;
  };

  // ---------- Emir verme ve durdurma ----------
  O.check = function (s, id, goal) {
    var c = s.countries[id]; if (!c || !c.alive || !s.rel[id] || id === 'USA' || id === 'SU') return 'Bu ülkeye emir verilemez';
    if (rank(c) >= Dp.RANK[goal]) return 'Zaten ' + CW.World.statusName(c.suStatus).toLocaleLowerCase('tr');
    if (O.of(s, id)) return 'Bu ülke için süren bir emir var'; return null;
  };
  O.start = function (s, ids, goal, cap) {
    if (!O.GOALS[goal]) return CW.fail('Hedef statü seçin'); cap = +cap; if (!isFinite(cap) || cap < 0) return CW.fail('Yıllık bütçe sıfır ya da daha büyük olmalı');
    ids = (ids || []).filter(function (x, i, a) { return a.indexOf(x) === i; }); if (!ids.length) return CW.fail('En az bir ülke seçin');
    var good = ids.filter(function (id) { return !O.check(s, id, goal); }); if (!good.length) return CW.fail(CW.cname(s, ids[0]) + ': ' + O.check(s, ids[0], goal));
    if (!s.orders) s.orders = { n: 0, list: [] };
    var o = { id: 'o' + (++s.orders.n), goal: goal, cap: cap, t: s.t, st: 'run', c: {} }; good.forEach(function (id) { o.c[id] = { st: 'run', bt: s.t, ok: {}, log: [] }; });
    s.orders.list.unshift(o); if (s.orders.list.length > 24) s.orders.list = s.orders.list.filter(function (x, i) { return x.st === 'run' || i < 24; });
    CW.hist(s, 'Dışişleri\'ne yakınlaşma emri: ' + good.map(function (id) { return CW.cname(s, id); }).slice(0, 5).join(', ') + (good.length > 5 ? ' ve ' + (good.length - 5) + ' ülke' : '') + '.', 1, 'diplomacy');
    O.run(s, o); return CW.ok('Emir verildi: ' + good.length + ' ülke, hedef ' + O.GOALS[goal] + (good.length < ids.length ? '. ' + (ids.length - good.length) + ' ülke uygun değildi' : '') + '.', { order: o.id });
  };
  O.stop = function (s, oid, id) {
    var o = O.running(s).filter(function (x) { return x.id === oid; })[0]; if (!o) return CW.fail('Süren emir bulunamadı');
    var L = id ? [id] : Object.keys(o.c); L.forEach(function (k) { if (o.c[k] && o.c[k].st === 'run') O.end(s, o, k, 'stop', 'siz durdurdunuz'); });
    s.decisions = s.decisions.filter(function (d) { return !(d.ev === 'order_ask' && d.ctx.oid === oid && !d.ctx.items.some(function (i) { return o.c[i.id].st === 'run'; })); });
    if (Object.keys(o.c).every(function (k) { return o.c[k].st !== 'run'; })) { o.st = 'stop'; o.end = s.t; }
    return CW.ok('Emir durduruldu. İmzalanan anlaşmalar süresi dolana kadar sürer.');
  };
  O.end = function (s, o, id, st, why) { var x = o.c[id]; x.st = st; x.why = why; x.end = s.t; delete x.wait; };
  O.log = function (s, x, txt) { x.log.push({ t: s.t, txt: txt }); if (x.log.length > 12) x.log.shift(); };

  // ---------- Bir ülke için bir aylık iş ----------
  O.tick = function (s, o, id, asks) {
    var x = o.c[id], c = s.countries[id], g, st, i; if (!x || x.st !== 'run') return;
    if (!c || !c.alive || !s.rel[id]) return O.end(s, o, id, 'stuck', 'devlet ortadan kalktı');
    var fo = O.foe(s, id), fk = fo && 'foe:' + fo.w; // savaştaki düşmana hiçbir adım sorulmadan atılmaz
    if (fo && !x.ok[fk]) { x.now = 'savaş sürdükçe bekliyor'; x.bt = s.t; if (x.ok[fk] === undefined && asks) asks.push({ id: id, k: fk, txt: O.askFor(s, id, {}).txt }); return; }
    for (i = 0; i < 5; i++) {
      st = O.next(s, id, o.goal); if (!st) return O.end(s, o, id, 'done', 'hedefe vardı: ' + CW.World.statusName(c.suStatus).toLocaleLowerCase('tr'));
      g = O.gate(s, id, st);
      if (g.kind === 'hard') return O.end(s, o, id, 'stuck', g.why);
      if (g.kind === 'ok') {
        var q = st === 'ally' && !fo ? O.askFor(s, id, { type: 'status' }) : null;
        if (q && !x.ok[q.k]) { if (x.ok[q.k] === 0) return O.end(s, o, id, 'stuck', 'ülke savaşta, ittifaka izin vermediniz'); if (asks) asks.push({ id: id, k: q.k, txt: q.txt }); return; }
        // V0.11.2: bütçeye sığan istek karşılanır; sığmayan toplu dosyaya yazılır (O.needMonth)
        var a = g.ask, okA = x.ok['need:' + st];
        if (a && okA === 0) return O.end(s, o, id, 'stuck', 'istediğini karşılamadınız: ' + a.txt);
        if (a && !okA && (a.rub > O.left(s, o) + 1e-9 || !CW.Needs.fxOk(s, a))) { x.nw = { st: st, t: x.nw && x.nw.st === st ? x.nw.t : s.t }; x.now = 'bütçeye sığmayan istek: ' + a.txt; x.bt = s.t; return; }
        delete x.nw; var r = CW.Needs.propose(s, id, st, true, null, o.id); O.log(s, x, r.ok ? 'statü: ' + CW.World.statusName(st).toLocaleLowerCase('tr') + (r.how.k === 'free' ? ' (şartsız, ' + r.how.why + ')' : ' (karşılığında ' + r.how.txt + ')') : r.msg);
        if (r.ok) { x.how = x.how || {}; x.how[st] = r.how; continue; }
        if (a && /döviz/i.test(r.msg)) { x.now = 'taksit için döviz bekliyor: ' + a.txt; x.bt = s.t; return; } break;
      }
      if (Dp.unrecognized(s, id)) { var rc = Dp.act(s, 'recognize', id); if (rc.ok) O.log(s, x, 'diplomatik tanıma'); }
      if (Dp.visitFx(s, c).gain >= T().visitMin) { if (Dp.act(s, 'visit', id).ok) O.log(s, x, 'üst düzey ziyaret'); }
      if (x.last !== undefined && s.t - x.last < T().gap && g.kind !== 'depth') break;
      var p = O.plan(s, id, g, O.left(s, o), x.ok, st); x.need = p.need;
      if (p.d) { var sg = Dp.propose(s, p.d); if (!sg.ok) break; var tr = s.treaties[s.treaties.length - 1]; tr.order = o.id; x.last = s.t; x.need = undefined; O.log(s, x, 'anlaşma: ' + p.d.clauses.map(function (k) { return Dp.TYPES[k.type].toLocaleLowerCase('tr') + (k.type === 'trade' ? ' (düzey ' + k.lvl + ')' : ''); }).join(', ') + (p.cost > 0 ? '; yılda ' + O.rub(p.cost) : '')); continue; }
      if (p.ask && asks) asks.push({ id: id, k: p.ask.k, txt: p.ask.txt }); if (p.ask) return; break;
    }
    // Yerinde sayan emir biter: son bir yılda belirgin ilerleme yoksa
    st = O.next(s, id, o.goal); if (!st) return O.end(s, o, id, 'done', 'hedefe vardı: ' + CW.World.statusName(c.suStatus).toLocaleLowerCase('tr'));
    g = O.gate(s, id, st); x.now = g.why; if (g.kind === 'wait') return;
    var m = Dp.RANK[st] * 1000 + (g.kind === 'depth' ? 200 + g.v * 2 : g.kind === 'trust' ? g.v : 400 + g.v);
    if (x.best === undefined || m >= x.best + T().minGain) { x.best = m; x.bt = s.t; }
    if (s.t - x.bt >= T().patience) O.end(s, o, id, x.need !== undefined ? 'budget' : 'stuck', x.need !== undefined ? 'bütçe yetmiyor: sıradaki adım yılda ' + O.rub(x.need) + ' ister, kalan ' + O.rub(O.left(s, o)) : CW.World.statusName(st).toLocaleLowerCase('tr') + ' için ' + g.why + '; bir yıldır ilerleme yok');
  };
  O.run = function (s, o) {
    var asks = [], open = s.decisions.filter(function (d) { return d.ev === 'order_ask' && d.ctx.oid === o.id; }), wait = {}; open.forEach(function (d) { d.ctx.items.forEach(function (i) { wait[i.id] = 1; }); });
    Object.keys(o.c).forEach(function (id) { if (!wait[id]) O.tick(s, o, id, asks); });
    if (asks.length) CW.Events.queue(s, 'order_ask', { oid: o.id, items: asks });
    O.needMonth(s, o);
    if (Object.keys(o.c).some(function (id) { return o.c[id].st === 'run'; })) return;
    o.st = 'done'; o.end = s.t; var K = Object.keys(o.c), ok = K.filter(function (id) { return o.c[id].st === 'done'; });
    CW.note(s, 'diplomacy', 'Yakınlaşma emri bitti: ' + K.length + ' ülkeden ' + ok.length + ' tanesi hedefe vardı', K.map(function (id) { return CW.cname(s, id) + ': ' + o.c[id].why; }).join('. ') + '. Emrin süren yükü yılda ' + O.rub(O.cost(s, o)) + '.', 'orders');
  };
  // V0.11.2: bütçeye sığmayan istekler tek dosyada. Öteki ülkelerin işi bitene ya da üç ay dolana kadar toplanır; en çok yılda bir.
  O.needs = function (s, o) { return Object.keys(o.c).filter(function (id) { var x = o.c[id]; return x.st === 'run' && x.nw && N().ask(s, id, x.nw.st); }).map(function (id) { return { id: id, st: o.c[id].nw.st, a: N().ask(s, id, o.c[id].nw.st) }; }); };
  var N = function () { return CW.Needs; };
  O.needMonth = function (s, o) {
    if (!N() || s.decisions.some(function (d) { return d.ev === 'order_need' && d.ctx.oid === o.id; }) || o.nq !== undefined && s.t - o.nq < CW.TUNE.needs.askGap) return; var W = O.needs(s, o); if (!W.length) return;
    var move = Object.keys(o.c).some(function (id) { var x = o.c[id]; return x.st === 'run' && !x.nw; }), old = Math.min.apply(null, W.map(function (w) { return o.c[w.id].nw.t; })); if (move && s.t - old < CW.TUNE.needs.askWait) return;
    o.nq = s.t; CW.Events.queue(s, 'order_need', { oid: o.id });
  };
  O.needTop = function (s, W) { return W.slice().sort(function (a, b) { return N().our(s, b.id) - N().our(s, a.id) || (a.id < b.id ? -1 : 1); }).slice(0, CW.TUNE.needs.top); };
  // İstekler türüne göre: "Baraj ve elektrik santrali: Brezilya 1,06, Peru 0,46." (yılda milyar ₽)
  O.needTxt = function (s, W) {
    var G = {}; W.slice().sort(function (a, b) { return b.a.rub - a.a.rub || b.a.usd - a.a.usd || (a.id < b.id ? -1 : 1); }).forEach(function (w) { var k = w.a.k === 'credit' ? 'kredi' : w.a.name; (G[k] = G[k] || []).push(CW.cname(s, w.id) + ' ' + (w.a.rub < 0.005 && w.a.usd > 0 ? CW.fmt(w.a.usd) + ' milyon $' : CW.fmt(w.a.rub, 2))); });
    return Object.keys(G).map(function (k) { return k.charAt(0).toLocaleUpperCase('tr') + k.slice(1) + ': ' + G[k].join('; ') + '.'; }).join(' ') + ' Tutarlar yılda milyar ₽.';
  };
  O.needSum = function (W) { return N().costTxt({ rub: CW.sum(W, function (w) { return w.a.rub; }), usd: CW.sum(W, function (w) { return w.a.usd; }), months: Math.max.apply(null, W.map(function (w) { return w.a.months; }).concat([12])) }); };
  O.needAnswer = function (s, ctx, v) {
    var o = O.running(s).filter(function (z) { return z.id === ctx.oid; })[0]; if (!o) return; var W = O.needs(s, o), take = v === 0 ? W : v === 1 ? O.needTop(s, W) : [], no = [];
    var add = CW.sum(take, function (w) { return w.a.rub; }) - O.left(s, o); if (add > 0) o.cap = CW.round(o.cap + add + 0.005, 2); // oyuncunun onayladığı tutar emrin bütçesine eklenir
    W.forEach(function (w) { var x = o.c[w.id], y = take.indexOf(w) >= 0; x.ok['need:' + w.st] = y ? 1 : 0; delete x.nw; if (!y) no.push(CW.cname(s, w.id) + ' ' + N().refuse(s, w.id)); });
    if (no.length) CW.news(s, 'Karşılanmayan istekler: ' + no.join('; '), null, 1, 'diplomacy'); O.run(s, o);
  };
  CW.Events.DEFS.order_need = { id: 'order_need', cat: 'diplomacy', critical: false, repeat: true, calm: true, defIdx: 2, title: 'Yakınlaşma emri: bütçeye sığmayan istekler', cond: function () { return false; },
    text: function (s, x) { var o = O.list(s).filter(function (z) { return z.id === x.oid; })[0]; if (!o) return 'Emir sona erdi.'; return 'Bu ülkeler size muhtaç değil ve ortaklık için birer şey istiyor. ' + O.needTxt(s, O.needs(s, o)) + ' Emrin bütçesinden kalan yılda ' + O.rub(O.left(s, o)) + '.'; },
    opts: function (s, x) {
      var o = O.list(s).filter(function (z) { return z.id === x.oid; })[0], W = o ? O.needs(s, o) : [], B = O.needTop(s, W), L = [{ t: 'Hepsini karşıla', W: W }, { t: 'Yalnız en gerekli ' + B.length + ' ülke: ' + B.map(function (w) { return CW.cname(s, w.id); }).join(', '), W: B }];
      return L.map(function (l, i) { return { t: l.t + ' (' + O.needSum(l.W) + ')', now: 'Tutar emrin bütçesine eklenir. Yıllık bütçe dengesi ' + (function (m) { return CW.sgn(m.from, 1) + ' yerine ' + CW.sgn(m.to, 1) + ' milyar ₽ olur.' + (m.over ? ' Açık büyür: borç alınır.' : ''); })(CW.Packs.impact(s, CW.sum(l.W, function (w) { return w.a.rub; }))), later: 'Yarıda bırakılan söz güven kaybettirir.', eff: function (s2, y) { O.needAnswer(s2, y, i); } }; }).concat([{ t: 'Hiçbirini karşılama', now: 'Cezası yok, ülkeler bugünkü statüsünde kalır.', later: 'Washington ile arası iyi olan ülke ona biraz yaklaşır.', eff: function (s2, y) { O.needAnswer(s2, y, 2); } }]);
    } };
  O.month = function (s) { O.running(s).forEach(function (o) { O.run(s, o); }); };

  // ---------- Oyuncuya sorulan adımlar ----------
  O.answer = function (s, ctx, v) {
    var o = O.running(s).filter(function (z) { return z.id === ctx.oid; })[0]; if (!o) return;
    ctx.items.forEach(function (i) { var x = o.c[i.id]; if (!x || x.st !== 'run') return; if (v === 2) O.end(s, o, i.id, 'stop', 'siz durdurdunuz'); else x.ok[i.k] = v === 0 ? 1 : 0; });
    O.run(s, o);
  };
  CW.Events.DEFS.order_ask = { id: 'order_ask', cat: 'diplomacy', critical: false, repeat: true, defIdx: 1, title: 'Dışişleri izin istiyor: yakınlaşma emri', cond: function () { return false; },
    text: function (s, x) { return 'Yakınlaşma emrinde sıradaki adım Dışişleri\'nin yetkisini aşıyor. ' + x.items.map(function (i) { return i.txt; }).join(' '); },
    opts: function (s) { return [
      { t: 'İzin ver', now: 'Adım bu ay atılır; bedeli emrin bütçesinden ödenir.', later: 'Aynı ülke için bu türden adım yeniden sorulmaz.', eff: function (s2, x) { O.answer(s2, x, 0); } },
      { t: 'Bu adım olmadan sürdür', now: 'Dışişleri başka yol arar.', later: 'Yol kalmazsa emir sebebiyle birlikte biter.', eff: function (s2, x) { O.answer(s2, x, 1); } },
      { t: 'Bu ülke için emri bitir', now: 'İmzalanan anlaşmalar sürer.', later: 'İsterseniz yeniden emir verebilirsiniz.', eff: function (s2, x) { O.answer(s2, x, 2); } }
    ]; } };

  // ================= Önemli bir şey olana kadar ilerlet =================
  var P = CW.Pace = { MAX: 36 };
  P.mark = function (s) {
    var m = { t: s.t, dec: {}, rank: {}, crisis: s.crisis ? s.crisis.id || 1 : null, war: {} };
    s.decisions.forEach(function (d) { m.dec[d.id] = 1; }); Object.keys(s.countries).forEach(function (id) { var c = s.countries[id]; if (c.alive && rank(c) >= 1) m.rank[id] = rank(c); });
    s.wars.forEach(function (w) { if (w.active) m.war[w.id] = 1; }); return m;
  };
  // Durma nedenleri: [{ k, txt, link }]; boşsa ilerlemeye devam
  P.why = function (s, m) {
    var R = [], add = function (k, txt, link) { R.push({ k: k, txt: txt, link: link || null }); };
    if (s.phase !== 'play') add('end', 'Oyun sona erdi');
    if (s.crisis && (s.crisis.id || 1) !== m.crisis) add('crisis', 'Kriz: ' + s.crisis.name, 'military');
    var wait = !!(CW.Rules && CW.Rules.get(s, 'wait')), late = []; // V0.11.1: kural açıksa acil olmayan dosya son tarihine bir ay kala durdurur
    s.decisions.forEach(function (d) { var last = !d.critical && d.deadline - s.t <= 1; if (last && (m.dec[d.id] ? d.deadline - s.t === 1 : wait)) add('dec', 'Son ay: ' + d.title, 'decision:' + d.id); else if (!m.dec[d.id]) { if (wait && !d.critical) late.push(d); else add('dec', 'Karar istiyor: ' + d.title, 'decision:' + d.id); } });
    s.wars.forEach(function (w) { if (!w.active || m.war[w.id]) return; var A = w.a.concat(w.b), own = A.indexOf('SU') >= 0, al = A.filter(function (id) { return s.countries[id] && rank(s.countries[id]) >= 3 && id !== 'SU'; }); if (own || al.length) add('war', 'Savaş çıktı: ' + w.name, 'war:' + w.id); });
    Object.keys(m.rank).forEach(function (id) { var c = s.countries[id]; if (c && c.alive ? rank(c) < m.rank[id] : c && c.suStatus !== 'soviet') add('loss', c.alive ? c.name + ' uzaklaştı: artık ' + CW.World.statusName(c.suStatus).toLocaleLowerCase('tr') + (c.flags && c.flags.lostWhy && c.flags.lostWhy.t > m.t ? '. Sebep: ' + c.flags.lostWhy.why : '') : c.name + ' ortadan kalktı', c.alive ? 'country:' + id : null); });
    if (CW.Loop) CW.Loop.list(s).forEach(function (i) { if (i.st === 'on' && i.on > m.t) add('inv', 'Yatırım bitti: ' + CW.Loop.name(s, i), i.id ? 'country:' + i.id : 'invest'); else if (i.st === 'gone' && i.end > m.t && i.why !== 'inşaat durduruldu') add('inv', 'Yatırım elden çıktı: ' + CW.Loop.name(s, i) + ' (' + i.why + ')', i.id ? 'country:' + i.id : 'invest'); });
    O.list(s).forEach(function (o) { if (o.st === 'done' && o.end > m.t) add('order', 'Yakınlaşma emri bitti', 'orders'); });
    s.notes.forEach(function (n) { if (n.t > m.t && n.critical && n.kind === 'politics' && !/^decision:/.test(n.link || '')) add('crisis', n.title, n.link); });
    if (R.length) late.forEach(function (d) { add('dec', 'Bekliyor: ' + d.title, 'decision:' + d.id); });
    return R;
  };

  // ================= Hazır anlaşma paketleri =================
  var K = CW.Packs = {}, NO = ['territory', 'payment', 'ceasefire', 'reduce_presence', 'armscontrol', 'neutrality', 'status', 'limit_cooperation', 'support'];
  K.BASE = [
    { id: 'b1', name: 'Ticaret ve kültür', months: 120, clauses: [{ type: 'trade', from: 'SU', to: '*', lvl: 2, phase: 0 }, { type: 'clearing', from: 'SU', to: '*', phase: 0 }, { type: 'cultural', from: 'SU', to: '*', phase: 0 }] },
    { id: 'b2', name: 'Kalkınma', months: 60, clauses: [{ type: 'trade', from: 'SU', to: '*', lvl: 1, phase: 0 }, { type: 'credit', from: 'SU', to: '*', amt: 200, rate: 0.025, term: 120, phase: 0 }, { type: 'tech', from: 'SU', to: '*', field: 'industry', phase: 0 }] }
  ];
  K.list = function (s) { return K.BASE.concat(s.packs || []); };
  K.get = function (s, id) { return K.list(s).filter(function (p) { return p.id === id; })[0] || null; };
  K.save = function (s, name, d) {
    name = String(name || '').trim().slice(0, 40); if (!name) return CW.fail('Pakete ad verin');
    var X = d && d.parties ? d.parties.filter(function (p) { return p !== 'SU'; }) : []; if (X.length !== 1 || !d.clauses.length) return CW.fail('Paket, SSCB ile tek bir ülke arasındaki ve en az bir maddeli taslaktan yapılır');
    var bad = d.clauses.filter(function (c) { return NO.indexOf(c.type) >= 0 || c.condition || c.war; })[0]; if (bad) return CW.fail('Bu madde o ülkeye özgü olduğu için pakete giremez: ' + Dp.TYPES[bad.type]);
    var cls = d.clauses.map(function (c) { c = Dp.freshClause(c); ['from', 'to'].forEach(function (k) { if (c[k] === X[0]) c[k] = '*'; }); return c; });
    s.packs = s.packs || []; var old = s.packs.filter(function (p) { return p.name === name; })[0];
    if (old) { old.clauses = cls; old.months = +d.months || 0; return CW.ok('Paket güncellendi: ' + name, { pack: old.id }); }
    if (s.packs.length >= 20) return CW.fail('En çok 20 paket saklanabilir; önce birini silin');
    s.packN = (s.packN || 0) + 1; s.packs.push({ id: 'p' + s.packN, name: name, months: +d.months || 0, clauses: cls }); return CW.ok('Paket kaydedildi: ' + name, { pack: 'p' + s.packN });
  };
  K.remove = function (s, id) { var n = (s.packs || []).length; s.packs = (s.packs || []).filter(function (p) { return p.id !== id; }); return s.packs.length < n ? CW.ok('Paket silindi.') : CW.fail('Paket bulunamadı'); };
  K.draft = function (p, id) { return { parties: ['SU', id], months: p.months, name: '', clauses: CW.deep(p.clauses).map(function (c) { ['from', 'to'].forEach(function (k) { if (c[k] === '*') c[k] = id; }); return c; }) }; };
  // Seçimin yıllık bütçe dengesine etkisi (milyar ₽); over: açık, ekonominin TUNE.order.gapAsk payını bu seçim yüzünden aşıyor
  K.impact = function (s, cost) { var g = s.econ.gdp * s.econ.P, b = (s.econ.budget || {}).bal || 0, a = b - cost; return { from: b, to: a, share: -a / g, over: cost > 0 && a < -T().gapAsk * g }; };
  // Ülke başına sonuç: imzadan önce kabul durumu, bedel ve ülkede zaten var olduğu için çıkan maddeler
  K.quote = function (s, p, id) {
    var full = K.draft(p, id), d = Dp.fitOffer(s, full); if (!d) return { ok: false, why: Dp.validate(s, full) || 'Uygun madde yok', cost: 0, skip: full.clauses.length };
    var h = O.held(s, id), rest = d.clauses.filter(function (c) { return !(['aid', 'mil_aid', 'clearing', 'cultural'].indexOf(c.type) >= 0 && h[c.type] || c.type === 'trade' && (h.trade || 0) >= (c.lvl || 1)); }), skip = full.clauses.length - rest.length; // yürürlükteki aynı madde ikinci kez imzalanmaz
    if (!rest.length) return { ok: false, have: true, why: 'Bu maddeler zaten yürürlükte', cost: 0, skip: skip };
    if (rest.length < d.clauses.length && rest.some(function (c) { return c.requires !== undefined; })) rest = d.clauses; d.clauses = rest;
    var v = Dp.validate(s, d); if (v) return { ok: false, why: v, cost: 0, skip: skip };
    var ev = Dp.evaluate(s, d)[id], worst = ev.items.concat((ev.mods || []).map(function (m) { return { v: m[1], why: m[0] }; })).sort(function (a, b) { return a.v - b.v; })[0];
    var fo = O.foe(s, id); return { ok: ev.accept, foe: fo && fo.txt, d: d, total: ev.total, cost: Dp.draftCost(s, d), skip: skip, why: ev.accept ? 'Kabul eder' : worst && worst.v < 0 ? worst.why + ' (' + CW.sgn(worst.v) + ')' : 'Kazancı yetersiz' };
  };
  K.offer = function (s, pid, ids) {
    var p = K.get(s, pid); if (!p) return CW.fail('Paket seçin'); if (!ids || !ids.length) return CW.fail('En az bir ülke seçin'); var ok = [], no = [], cost = 0;
    ids.forEach(function (id) { var q = K.quote(s, p, id); if (!q.ok) { no.push(CW.cname(s, id)); return; } var r = Dp.propose(s, q.d); if (r.ok) { ok.push(CW.cname(s, id)); cost += q.cost; } else no.push(CW.cname(s, id)); });
    if (!ok.length) return CW.fail('Hiçbir ülke kabul etmedi: ' + no.slice(0, 6).join(', '));
    return CW.ok('"' + p.name + '" imzalandı: ' + ok.length + ' ülke' + (cost > 0 ? ', yılda ' + O.rub(cost) : '') + (no.length ? '. İmzalamayan: ' + no.slice(0, 6).join(', ') + (no.length > 6 ? ' ve ' + (no.length - 6) + ' ülke' : '') : '') + '.', { signed: ok.length });
  };
})();
