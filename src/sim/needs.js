// V0.11.2: kim kime muhtaç (CW.Needs). Tasarım: docs/TASARIM_0.11.md, bölüm 13.1.
// - Sabit ülke listesi yoktur: onların bize ve bizim onlara ihtiyacımız yalnız o anki durumdan, adlandırılmış kalemlerle hesaplanır.
// - Muhtaç ülke şartsız gelir; iki tarafa da gidebilen ülke hedefinden (CW.Goals) çıkan tek bir şey ister. Yeni anlaşma türü yoktur (CW.Loop, CW.Diplomacy).
// - Oyunun rastgele sırasına dokunmaz: kalma kararı tohuma bağlı sabit bir çekiliştir. Okuma işlevleri durumu değiştirmez.
// Durum: s.needs = { c: { ülke: { v: ihtiyaç, n: muhtaç oldu mu, w: haber ayı, gv: { statü: { k, txt, t } }, pr: [söz], cheap, ask, kept, brk, app } }, appT }
//   ülkede c.flags.lostWhy = { t, why, from }: son ayrılığın sebebi
(function () {
  'use strict';
  var N = CW.Needs = {}, Dp = CW.Diplomacy, L = CW.Loop, E = CW.Economy;
  var T = function () { return CW.TUNE.needs; }, low = function (t) { return t.toLocaleLowerCase('tr'); }, up1 = function (t) { return t.charAt(0).toLocaleUpperCase('tr') + t.slice(1); };
  var rank = function (c) { return Dp.RANK[c.suStatus] || 0; }, sum = function (P) { return CW.sum(P, function (p) { return p[1]; }); };
  var RUNGS = { econ: 1, strategic: 1, ally: 1 };
  N.real = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && s.rel[id] && id !== 'SU' && id !== 'USA' && !/^(INS|REB|MUJ)_/.test(id)); };
  N.out = function (s, id) { return !N.real(s, id) || s.countries[id].suStatus === 'satellite' || s.countries[id].suStatus === 'soviet'; }; // uydular hesaba girmez
  var rec = function (s, id) { return s.needs && s.needs.c && s.needs.c[id] || null; };
  var own = function (s, id) { if (!s.needs) s.needs = { c: {} }; return s.needs.c[id] || (s.needs.c[id] = {}); };

  // ---------- Onun bize ihtiyacı ----------
  var WEST = ['GBR', 'FRA', 'BRD', 'ITA', 'JPN'];
  var tie = function (s, a, b) { return CW.Ties && s.countries[b] && s.countries[b].alive && a !== b ? CW.Ties.trust(s, a, b) : -100; };
  // Doğu Bloku kuruluşuna girmenin ABD güvenine etkisi kendi seçimidir: Washington kapıyı gerçekten kapatmadıkça (ambargo) ülkeyi muhtaç göstermez
  N.usTrust = function (s, id) { return s.rel[id].USA.trust + (CW.inBloc(s, id) > 0 ? T().ownBloc : 0); };
  var usOpen = function (s, id, min) { return N.usTrust(s, id) >= min && !(s.countries[id].flags || {}).embargo_USA; };
  // Başka kapılar: silah satıcısı, alıcı, kredi kaynağı (ülke adı ya da null)
  N.alt = function (s, id) {
    var t = T(), chn = s.countries.CHN && id !== 'CHN' && s.flags.sinoSplit && tie(s, id, 'CHN') >= t.altChn, near = function (min) { return WEST.filter(function (w) { return tie(s, id, w) >= min; })[0] || null; };
    return { arms: usOpen(s, id, t.armsUS) ? 'USA' : near(t.armsW) || (chn ? 'CHN' : null), buy: usOpen(s, id, t.buyUS) ? 'USA' : near(t.buyW), loan: usOpen(s, id, t.buyUS) ? 'USA' : near(t.loanW) || (chn ? 'CHN' : null) };
  };
  var foes = function (s, id) {
    var o = []; s.wars.forEach(function (w) { if (!w.active) return; var sd = w.a.indexOf(id) >= 0 ? w.b : w.b.indexOf(id) >= 0 ? w.a : null; if (sd) sd.forEach(function (x) { if (x !== 'SU' && o.indexOf(x) < 0) o.push(x); }); }); return o;
  };
  N.rival = function (s, id) {
    var b = null, m = 0; CW.neighbors(s, id).concat(Object.keys(CW.Region && (CW.Region.AGENDA[id] || {}).r || {})).forEach(function (x) { var v = x !== 'SU' && s.countries[x] && s.countries[x].alive ? s.pairs[Dp.pk(id, x)] || 0 : 0; if (v > m) { m = v; b = x; } }); return b ? { id: b, v: m } : null;
  };
  // O ülkeye yönelik ABD baskısı: herkese aynı işleyen dünya geneli sicil payı (World: en çok 25) sayılmaz; yoksa bir Olimpiyat yasağı bütün dünyayı muhtaç gösterir
  var _r = null, press = function (s, id) {
    if (!_r || _r.s !== s || _r.t !== s.t || _r.n !== s.memory.length) _r = { s: s, t: s.t, n: s.memory.length, v: Math.min(25, Math.max(0, CW.Memory.reputation(s, 'USA') * 0.25)) };
    // yalnız yakın olmak baskı değildir: arası gerçekten bozuk değilse coğrafi yakınlık payı da sayılmaz
    var geo = (s.countries[id].flags || {}).embargo_USA || N.usTrust(s, id) < T().hostile ? 0 : CW.World.nearPart(s, id, 'USA');
    return s.rel[id].USA.threat - (_r.v > 0.5 ? _r.v : 0) - geo;
  };
  // Kalemler: [metin, puan, tür]
  N.parts = function (s, id) {
    if (N.out(s, id)) return []; var t = T(), c = s.countries[id], u = s.rel[id].USA, P = [], add = function (x, v, k) { if (Math.abs(v) >= 0.5) P.push([x, CW.round(v, 1), k]); };
    var emb = !!(c.flags || {}).embargo_USA, W = foes(s, id), R = N.rival(s, id), a = N.alt(s, id);
    if (emb) add('ABD ambargo uyguluyor', t.embargo, 'us');
    var pr = press(s, id); if (pr > t.pressMin) add('ABD baskısı altında', Math.min(t.pressMax, (pr - t.pressMin) * t.press), 'us');
    if (W.length) add((W.some(function (x) { return !/^(INS|REB|MUJ)_/.test(x); }) ? CW.cname(s, W.filter(function (x) { return !/^(INS|REB|MUJ)_/.test(x); })[0]) + ' ile' : 'ayaklanmayla') + ' savaşta', t.war, 'sec');
    if (R && R.v >= t.rivMin && W.indexOf(R.id) < 0) add(CW.cname(s, R.id) + ' ile düşman', Math.min(t.rivMax, (R.v - t.rivMin) * t.riv), 'sec');
    var hot = P.length > 0;
    if (hot && !a.arms) add('Batı silah satmıyor', t.noArms, 'alt');
    if (!a.buy) add('malına başka alıcı yok', t.noBuy, 'alt');
    if (!a.loan && c.gdp / Math.max(0.1, c.pop) < t.poor) add('başka yerden kredi bulamıyor', t.noLoan, 'alt');
    if (CW.Mach) { var mk = CW.Mach.need(s, id); if (mk >= 0.5) add('fabrikaları Sovyet makinesiyle çalışıyor', mk, 'mach'); } // V0.12.1
    if (u.trust > 0) add(u.trust >= t.armsUS ? 'ABD ile arası iyi' : 'ABD ile konuşabiliyor', -u.trust * t.usGood, 'open');
    if (Dp.westPacts(s, id).length) add('Batı savunma paktında', CW.UsNeeds && CW.UsNeeds.loose(s, id) ? -t.pact * 0.4 : -t.pact, 'open');
    return P;
  };
  N.target = function (s, id) { return CW.clamp(sum(N.parts(s, id)), 0, 100); };
  // Yavaşlatılmış değer; kayıt yoksa bugünkü durum
  N.val = function (s, id) { if (N.out(s, id)) return 0; var r = rec(s, id); return r && r.v !== undefined ? r.v : N.target(s, id); };
  N.needy = function (s, id) { return !N.out(s, id) && N.val(s, id) >= T().on; };
  var why = function (s, id, n) { var P = N.parts(s, id).filter(function (p) { return p[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n || 2); return P.map(function (p) { return p[0]; }).join(', '); };
  N.why = why;
  // Muhtaç değilse nedeni: en güçlü açık kapı
  N.whyNot = function (s, id) {
    var o = N.parts(s, id).filter(function (p) { return p[1] < 0; }).sort(function (a, b) { return a[1] - b[1]; })[0]; if (o) return low(o[0]).replace(/^abd/, 'ABD').replace(/^batı/, 'Batı');
    var a = N.alt(s, id), nm = function (x) { return x === 'USA' ? 'ABD' : CW.cname(s, x); }; return a.arms ? nm(a.arms) + ' ona silah satabilir' : a.buy ? nm(a.buy) + ' malını alabilir' : 'onu sıkıştıran bir tehdit yok';
  };

  // ---------- Bizim ona ihtiyacımız ----------
  N.ourParts = function (s, id) {
    if (N.out(s, id)) return []; var t = T(), c = s.countries[id], P = [], add = function (x, v) { if (v >= 0.5) P.push([x, CW.round(v, 1)]); };
    var g = L.good(s, id), z = CW.Supply ? CW.Supply.view(s) : [], hit = z.filter(function (q) { return q.g > 0.02 && (q.k === g || L.RES[q.k] && L.res(s, q.k, id) && L.res(s, q.k, id) <= CW.year(s.t)); })[0];
    if (hit) add('eksik malımızı satıyor: ' + low(hit.name), Math.min(t.goodMax, t.good + hit.g * t.goodK));
    var res = s.econ.res && s.econ.res[g]; if (res && res.by && res.by[id] > 0) { var tot = (res.own || 0) + CW.sum(Object.values(res.by)) + (res.buy || 0), sh = res.by[id] / Math.max(1e-6, tot); if (sh >= 0.05) add(up1(L.GOODS[g]) + ' ihtiyacımızın %' + CW.fmt(sh * 100) + ' kadarı ondan geliyor', Math.min(t.goodMax, sh * 100)); }
    var nb = CW.neighbors(s, id); if (nb.indexOf('SU') >= 0) add('sınır komşumuz', t.border); else if (c.region === 'americas') add('ABD\'nin yakınında', t.usNear); else if (nb.some(function (x) { return s.countries[x] && s.countries[x].alive && Dp.westPacts(s, x).length; }) && !Dp.westPacts(s, id).length) add('Batı paktının komşusu', t.pactNear);
    add('ekonomisinin büyüklüğü', CW.clamp(t.size * Math.log(1 + c.gdp / 10), 0, t.sizeMax));
    return P;
  };
  N.our = function (s, id) { return CW.clamp(sum(N.ourParts(s, id)), 0, 100); };

  // ---------- İstek: tek ve somut ----------
  var KIND = { industry: 'inv', security: 'arms', territory: 'arms' };
  // Zengin ülke Moskova'dan kredi, silah ya da baraj istemez: indirimli petrol-gaz, makine siparişi ya da geniş ticaret ister. Eşik ABD'nin kişi başı gelirine göredir.
  N.rich = function (s, id) { var c = s.countries[id], us = s.us.gdp / Math.max(1, s.countries.USA ? s.countries.USA.pop : 160), pc = c.gdp / Math.max(0.1, c.pop); return pc >= us * T().rich || c.gdp >= T().richGdp && pc >= us * T().richBig; };
  var RKIND = { industry: 'fuel', autonomy: 'fuel', security: 'fuel', lead: 'order', territory: 'order' };
  N.DEAL = { fuel: 'indirimli petrol ve gaz', order: 'büyük makine siparişi' };
  // Süren mal sözleşmeleri: { ülke: { k, usd: yıllık döviz bedeli, end } }
  N.contracts = function (s) { var o = {}, C = s.needs && s.needs.c || {}; Object.keys(C).forEach(function (id) { var d = C[id].deal; var e = C[id].toll; if (!s.countries[id] || !s.countries[id].alive) return; d = d && d.end > s.t ? d : null; e = e && e.end > s.t ? e : null; if (e) o[id] = { k: d ? d.k : 'toll', goods: d ? d.usd : 0, usd: e.usd + (d ? d.usd : 0), end: Math.max(e.end, d ? d.end : 0) }; else if (d) o[id] = d; }); return o; }; // toll: bizi geçen ortağa karşılığın ek ödemesi (V0.11.5, CW.Partner.offer)
  var INV = { econ: ['light', 'dam', 'water', 'steel'], strategic: ['dam', 'water', 'steel', 'light'], ally: ['steel', 'dam', 'water', 'light'] };
  var has = function (s, id, k) { return L.list(s).some(function (i) { return i.id === id && i.k === k && (i.st === 'on' || i.st === 'build'); }); };
  // İsteği karşılamış sayılan süren maddeler: Moskova'nın verdiği kredi ve silah, iki yönlü ticaret. Kısa süreli ya da pahalı faizli olan sayılmaz.
  var given = function (s, id) {
    var o = []; s.treaties.forEach(function (t) {
      if (t.status !== 'active' || t.parties.indexOf('SU') < 0 || t.parties.indexOf(id) < 0 || t.months && s.t - t.start >= t.months) return;
      t.clauses.forEach(function (k) {
        if (k.broken || k.state === 'failed' || !(k.type === 'trade' && (k.from === id || k.to === id) || (k.type === 'credit' || k.type === 'mil_aid') && k.from === 'SU' && k.to === id)) return;
        if (t.months && t.months < (k.type === 'mil_aid' ? T().heldArms : T().heldMin) || k.type === 'credit' && +k.rate > T().heldRate) return; o.push({ t: t, k: k });
      });
    }); return o;
  };
  var gave = function (s, id, type) { var v = 0; given(s, id).forEach(function (g) { if (g.k.type === type) v = type === 'credit' ? v + (+g.k.amt || 0) : Math.max(v, type === 'trade' ? +g.k.lvl || 1 : 1); }); return v; }; // küçük bir kredi büyük isteği kapatmaz
  N.price = function (s, id, st) { return T().tier[st] * (1 + N.our(s, id) / 100 * T().ourK); };
  var mk = function (s, id, st, kind) {
    var c = s.countries[id], m = N.price(s, id, st), P = s.econ.P, h = { credit: gave(s, id, 'credit'), trade: gave(s, id, 'trade'), mil_aid: gave(s, id, 'mil_aid') }, o = null;
    if (kind === 'inv') {
      var opt = L.options(s, id), k = INV[st].filter(function (x) { if (opt.indexOf(x) < 0 || has(s, id, x)) return false; var w = L.check(s, x, id); return !w || /döviz/.test(w); })[0]; if (!k) return null;
      var big = CW.round(CW.clamp(m, T().bigMin, L.maxSize(s, k, id)), 2), q = L.quote(s, k, id, big);
      return { k: k, kind: 'inv', big: big, name: low(L.FOR[k].name), rub: q.rub / q.months * 12, usd: q.usd / q.months * 12, months: q.months };
    }
    if (kind === 'arms') { if (h.mil_aid || CW.isMember(s, 'NATO', id)) return null; o = { type: 'mil_aid', from: 'SU', to: id, phase: 0 }; return { k: 'mil_aid', kind: 'cl', cl: o, name: 'silah yardımı', rub: Dp.clauseYear(o) * P, usd: 0, months: Math.max(24, Math.round(60 * m / 12) * 12) }; }
    if (kind === 'fuel' || kind === 'order') {
      if (rec(s, id) && rec(s, id).deal && rec(s, id).deal.end > s.t) return null; if (L.good(s, id) === 'oil') kind = 'order'; // petrol satan ülke petrol istemez
      var y = CW.round(CW.clamp(c.gdp * T().deal[kind] * m, 1, T().dealMax), c.gdp < 40 ? 1 : 0); return { k: kind, kind: 'deal', name: N.DEAL[kind], rub: 0, usd: y, months: 60 };
    }
    if (kind === 'wide') return (h.trade || 0) >= 3 ? null : { k: 'trade', kind: 'cl', cl: { type: 'trade', from: 'SU', to: id, lvl: 3, phase: 0 }, name: 'geniş ticaret anlaşması', rub: 0, usd: 0, months: 120 };
    var poor = c.gdp / Math.max(0.1, c.pop) < T().poor || N.our(s, id) >= T().credOur;
    if (st === 'econ' && (h.trade || 0) < 3 && (!poor || h.credit)) return { k: 'trade', kind: 'cl', cl: { type: 'trade', from: 'SU', to: id, lvl: 3, phase: 0 }, name: 'geniş ticaret anlaşması', rub: 0, usd: 0, months: 120 };
    var amt = CW.clamp(Math.round(c.gdp * T().cred * m / 50) * 50, 50, T().credMax); if (h.credit >= amt * T().credEnough) return null; o = { type: 'credit', from: 'SU', to: id, amt: amt, rate: 0.025, term: 120, phase: 0 };
    return { k: 'credit', kind: 'cl', cl: o, name: CW.fmt(amt) + ' milyon $ kredi', rub: Dp.clauseYear(o) * P, usd: 0, months: 60 };
  };
  N.costTxt = function (a) { return a.rub < 0.0005 && a.usd < 0.05 ? 'bedelsiz' : 'yılda ' + [a.rub >= 0.0005 ? (a.rub < 0.01 ? '0,01 milyar ₽ altında' : L.rub(a.rub)) : '', a.usd >= 0.05 ? L.usd(a.usd) : ''].filter(Boolean).join(' ve ') + ', ' + CW.fmt(a.months / 12, a.months % 12 ? 1 : 0) + ' yıl'; };
  // Dönen: null (şartsız) ya da { k, kind, name, rub, usd, months, goal, txt }
  // renew: on yıllık yenilemede ülkenin bugünkü statüsü için yeni isteği (verilmiş karşılık sayılmaz)
  N.ask = function (s, id, st, renew) {
    if (!RUNGS[st] || N.out(s, id)) return null; var c = s.countries[id], r = rec(s, id); if (N.needy(s, id) || !renew && (Dp.RANK[st] <= rank(c) || r && r.gv && r.gv[st])) return null; return N.offer(s, id, st);
  };
  // V0.11.5: ülkenin bugün kabul edeceği somut karşılık; muhtaçlığa ve önceki isteklere bakmaz (güçlenen ortak, CW.Partner)
  N.offer = function (s, id, st) {
    var G = CW.Goals ? CW.Goals.of(s, id) : [], seen = {}, o = null, goal = null, tryK = function (kind, g) { if (o || seen[kind]) return; seen[kind] = 1; o = mk(s, id, st, kind); if (o) goal = g; };
    var R = N.rich(s, id); G.forEach(function (g) { tryK(R ? RKIND[g[0]] || 'wide' : KIND[g[0]] || 'other', g[0]); }); (R ? ['wide', 'fuel', 'order'] : ['other', 'inv', 'arms']).forEach(function (k) { tryK(k, null); }); if (!o) return null; // istediklerinin hepsini zaten aldı
    o.goal = goal; o.why = (goal ? 'hedefi: ' + low(CW.Goals.NAMES[goal]) : 'öteki istekleri zaten karşılandı'); o.txt = o.name + ' (' + N.costTxt(o) + ')'; return o;
  };
  // Döviz taksiti: süren taksitler ve bu istek rezervin güvenli payını aşmamalı
  N.fxOk = function (s, a) { if (!(a.usd > 0)) return true; var D = N.contracts(s), run = CW.sum(L.running(s), function (i) { return i.perF * 12; }) + CW.sum(Object.keys(D), function (k) { return D[k].usd; }); return s.econ.reserves - 300 >= (run + a.usd) * T().fxYears; };
  var promise = function (s, id, st, a, ref) { var r = own(s, id); r.gv = r.gv || {}; r.gv[st] = { k: a.k, txt: a.txt, t: s.t }; r.pr = (r.pr || []).concat([Object.assign({ k: a.k, name: a.name, st: st, t: s.t }, ref)]).slice(-6); };
  // Statüden önceki iki yılda ayrı anlaşmayla verilen kredi, silah ve geniş ticaret de sözdür: ortaklık alındıktan sonra erken feshedilirse söz tutulmamış olur
  N.bind = function (s, id, st) {
    if (N.out(s, id) || N.needy(s, id) || !RUNGS[st]) return; var r = own(s, id), G = given(s, id).filter(function (g) { return s.t - g.t.start <= T().bind && !(g.k.type === 'trade' && (+g.k.lvl || 1) < 3) && !(r.pr || []).some(function (p) { return p.tid === g.t.id; }); }), seen = {};
    G.forEach(function (g) { if (seen[g.t.id]) return; seen[g.t.id] = 1; r.pr = (r.pr || []).concat([{ k: g.k.type, name: g.k.type === 'credit' ? CW.fmt(g.k.amt) + ' milyon $ kredi' : g.k.type === 'mil_aid' ? 'silah yardımı' : 'geniş ticaret anlaşması', st: st, t: s.t, tid: g.t.id, m: g.k.type === 'trade' ? 120 : 60 }]).slice(-6); });
  };
  // İsteği karşıla: yatırımı başlatır ya da anlaşmayı imzalar; söz kaydedilir
  N.fulfil = function (s, id, st, order, renew) {
    var a = N.ask(s, id, st, renew); return a ? N.give(s, id, st, a, order) : CW.ok('');
  };
  // Karşılık bugün verilebilir mi: neden ya da null
  N.giveWhy = function (s, id, a) {
    if (!N.fxOk(s, a)) return 'Döviz yetmiyor'; if (a.kind === 'inv') return L.check(s, a.k, id) || null; if (a.kind !== 'cl') return null;
    var d = { parties: ['SU', id], clauses: [a.cl], months: a.months, name: '' }, w = Dp.validate(s, d); if (w) return w; return Dp.evaluate(s, d)[id].accept ? null : 'Bu anlaşmayı bugün imzalamaz';
  };
  N.give = function (s, id, st, a, order) { var r = give(s, id, st, a, order); if (r.ok && a.toll) own(s, id).toll = { usd: a.toll, end: s.t + CW.TUNE.prt.tollM }; return r; };
  var give = function (s, id, st, a, order) {
    var r;
    if (a.kind === 'inv') { r = L.start(s, a.k, id, a.big); if (!r.ok) return r; var i = L.list(s)[L.list(s).length - 1]; if (order) i.order = order; promise(s, id, st, a, { uid: i.uid }); return CW.ok(a.txt, { ask: a }); }
    if (a.kind === 'deal') { own(s, id).deal = { k: a.k, usd: a.usd - (a.toll || 0), end: s.t + a.months }; promise(s, id, st, a, { deal: s.t + a.months }); return CW.ok(a.txt, { ask: a }); }
    var d = { parties: ['SU', id], clauses: [a.cl], months: a.months, name: '' }, w = Dp.validate(s, d); if (w) return CW.fail(w); r = Dp.propose(s, d); if (!r.ok) return r;
    var t = s.treaties[s.treaties.length - 1]; if (order) t.order = order; promise(s, id, st, a, { tid: t.id }); return CW.ok(a.txt, { ask: a });
  };

  // ---------- Statü teklifi ----------
  // Taslak maddesi isteği tam karşılıyor mu: hemen başlamalı, şarta bağlı olmamalı; tutarı, düzeyi, faizi, vadesi ve süresi istenenden kötü olmamalı. Dönen: eksikler (boşsa tam) ya da null (madde yok)
  var yr = function (m) { return CW.fmt(m / 12, m % 12 ? 1 : 0) + ' yıl'; };
  N.clauseLack = function (a, id, clauses, months) {
    var w = a.cl, k = w && (clauses || []).filter(function (x) { return x.type === w.type && (x.to === id && x.from === 'SU' || w.type === 'trade' && x.from === id && x.to === 'SU'); })[0]; if (!k) return null; var L = [];
    if (k.phase) L.push('hemen başlamalı'); if (k.requires !== undefined || k.condition) L.push('şarta bağlı olmamalı');
    if (w.amt && !(+k.amt >= w.amt)) L.push('tutar ' + CW.fmt(+k.amt || 0) + ' milyon $, en az ' + CW.fmt(w.amt) + ' olmalı'); if (w.lvl && !((+k.lvl || 1) >= w.lvl)) L.push('ticaret düzeyi ' + (+k.lvl || 1) + ', en az ' + w.lvl + ' olmalı');
    if (w.type === 'credit') { if ((k.rate === undefined ? w.rate : +k.rate) > w.rate + 1e-9) L.push('faiz %' + CW.fmt(+k.rate * 100, 1) + ', en çok %' + CW.fmt(w.rate * 100, 1) + ' olmalı'); if ((k.term === undefined ? w.term : +k.term) < w.term) L.push('vade ' + CW.fmt(+k.term) + ' ay, en az ' + w.term + ' olmalı'); }
    if (+months > 0 && +months < a.months) L.push('anlaşma süresi ' + yr(+months) + ', en az ' + yr(a.months) + ' olmalı'); return L;
  };
  // Taslaktaki statü maddesi: istenen şey aynı taslakta yoksa ya da eksikse engel
  N.draftWhy = function (s, id, st, extra, months) { var a = N.ask(s, id, st); if (!a) return null; var L = N.clauseLack(a, id, extra, months); if (L && !L.length) return null; return 'Karşılığında ' + a.txt + ' istiyor' + (L ? '; taslaktaki yetmiyor: ' + L.join(', ') : ''); };
  // Statü ile karşılığı aynı taslakta imzalanırsa söz de kaydedilir (tek tık yolundaki gibi). İmzadan önce, statü yükselmeden çağrılır; dönen iş anlaşma kurulunca çalışır
  N.signed = function (s, draft) {
    var W = draft.clauses.filter(function (k) { return k.type === 'status' && s.countries[k.to]; }).map(function (k) { var a = N.ask(s, k.to, k.status), L = a && N.clauseLack(a, k.to, draft.clauses, draft.months); return L && !L.length ? { id: k.to, st: k.status, a: a } : null; }).filter(Boolean);
    var B = draft.clauses.filter(function (k) { return k.type === 'status' && s.countries[k.to] && Dp.RANK[k.status] > rank(s.countries[k.to]); });
    return function (t) { W.forEach(function (w) { promise(s, w.id, w.st, w.a, { tid: t.id, m: w.a.months }); }); B.forEach(function (k) { N.bind(s, k.to, k.status); }); };
  };
  // Tek tık: varsa isteği karşılar, sonra statüyü teklif eder. want: 'cheap' ya da 'base' (yalnız muhtaç ülkeden)
  N.propose = function (s, id, st, quiet, want, order) {
    var c = s.countries[id]; if (!N.real(s, id)) return CW.fail('Geçersiz'); if (want) { var w = N.wantWhy(s, id, want); if (w) return CW.fail(w); }
    var a = N.ask(s, id, st), n = N.needy(s, id), y = why(s, id); if (a) { var v = Dp.statusVeto(s, id, st) || (Dp.statusTotal(s, id, st) < 0 ? c.name + ' bu statüye henüz hazır değil: önce güven ve ilişkinin derinliği artmalı' : null); if (v) return CW.fail(v); }
    var f = a ? N.fulfil(s, id, st, order) : null; if (f && !f.ok) return f;
    var up = Dp.RANK[st] > rank(c), r = Dp.proposeStatus(s, id, st, quiet); if (!r.ok) return r; if (up) N.bind(s, id, st); if (want) N.want(s, id, want);
    r.msg += a ? '. Karşılığında: ' + a.txt : n ? '. Şartsız geldi: ' + y : ''; r.how = a ? { k: a.k, txt: a.txt, why: a.why } : { k: 'free', txt: 'şartsız', why: n ? 'size muhtaç: ' + y : 'istediklerini zaten aldı' }; return r;
  };
  // ---------- Bizim isteğimiz (yalnız muhtaç ülkeden) ----------
  N.WANT = { cheap: 'ucuz mal', base: 'üs hakkı' };
  N.cheap = function (s, id) { var r = rec(s, id); return !!(r && r.cheap); };
  var baseCl = function (id) { return { type: 'base', from: id, to: 'SU', phase: 0 }; };
  N.baseBonus = function (s, id) { return N.needy(s, id) ? N.val(s, id) * T().baseK : 0; };
  N.wantWhy = function (s, id, k) {
    var c = s.countries[id]; if (!N.needy(s, id)) return CW.cname(s, id) + ' size muhtaç değil: karşılıksız bir şey vermez';
    if (k === 'cheap') return N.cheap(s, id) ? 'Zaten ucuza satıyor' : null; if (k !== 'base') return 'Geçersiz istek'; if ((c.bases || []).indexOf('SU') >= 0) return 'Zaten üssümüz var';
    var d = { parties: ['SU', id], clauses: [baseCl(id)], months: 120, name: '' }, w = Dp.validate(s, d); if (w) return w; var e = Dp.evaluate(s, d)[id]; return e.accept ? null : 'Üs vermez: ' + (e.items.slice().sort(function (a, b) { return a.v - b.v; })[0] || { why: 'kazancı yetersiz' }).why.toLocaleLowerCase('tr');
  };
  N.want = function (s, id, k) {
    var w = N.wantWhy(s, id, k); if (w) return CW.fail(w); var r = own(s, id), c = s.countries[id], tr = s.rel[id].SU;
    if (k === 'base') { var p = Dp.propose(s, { parties: ['SU', id], clauses: [baseCl(id)], months: 120, name: '' }); if (!p.ok) return p; } else r.cheap = s.t;
    r.ask = (r.ask || 0) + 1; tr.trust = CW.clamp(tr.trust - T().wantTrust, -100, 100); CW.remember(s, id, 'SU', 'threat', -3, 'Moskova zor durumumuzdan yararlandı');
    return CW.ok(c.name + (k === 'base' ? ' Sovyet üssünü kabul etti' : ' mallarını %' + CW.fmt((T().cheap - 1) * 100) + ' daha ucuza satacak') + '; güveni ' + T().wantTrust + ' puan azaldı.');
  };

  // ---------- Kalma ihtimali ve ayrılma ----------
  N.plants = function (s, id) { return L.list(s).filter(function (i) { return i.id === id && i.st === 'on'; }).length; };
  N.stay = function (s, id) { var t = T(), r = rec(s, id) || {}, n = N.plants(s, id); return CW.clamp(t.stay + s.rel[id].SU.trust * t.stayTrust + Math.min(3, n) * t.stayPlant + (r.kept ? t.stayKept : 0) + (CW.Mach ? CW.Mach.bond(s, id) * CW.TUNE.mach.stay : 0) - (r.brk ? t.stayBroken : 0) - Math.min(2, r.ask || 0) * t.stayAsk, 0.05, 0.95); };
  N.stayTxt = function (s, id) { var n = N.plants(s, id); return 'kalma ihtimali %' + CW.fmt(N.stay(s, id) * 100) + ' (' + (n ? n + ' tesisimiz çalışıyor' : 'çalışan tesisimiz yok') + ')'; };
  N.left = function (s, id) { var v = N.val(s, id), t = N.target(s, id); return t < T().off && v > T().off ? Math.ceil((v - T().off) / T().down) : null; };
  var roll = function (s, id) { return (CW.hashStr('kal|' + s.seed + '|' + id + '|' + s.t) >>> 0) % 1000 / 1000; };
  // Bir ülkenin statüsünü sebebiyle düşürür
  N.drop = function (s, c, st, y) { var o = c.suStatus; c.suStatus = st; c.flags = c.flags || {}; c.flags.stSince = s.t; c.flags.stLost = s.t; N.mark(s, c, y, o); };
  N.mark = function (s, c, y, from) { c.flags = c.flags || {}; c.flags.lostWhy = { t: s.t, why: y, from: from || c.suStatus }; };
  // Kaydedilmiş sebep yoksa durumdan okunur; hiçbiri yoksa null (hata sayılır)
  N.lostWhy = function (s, c) {
    var f = c.flags || {}, w = f.lostWhy; if (w && s.t - w.t <= 1) return w.why;
    if (c.govSince > 0 && s.t - c.govSince <= 1) return 'yönetim değişti (' + (c.leader || 'yeni hükümet') + ')'; if (f.neutral !== undefined && f.neutral !== false && f.neutralBy !== undefined && s.t - f.neutralBy <= 1) return 'tarafsızlığını ilan etti';
    return s.rel[c.id] && s.rel[c.id].SU.trust < 15 ? N.trustWhy(s, c.id) : null;
  };
  // "Devlet hafızası" yerine hafızadaki en ağır olay yazılır
  var memTop = function (s, id) { var b = null, v = 0; s.memory.forEach(function (m) { if (m.a !== id || m.b !== 'SU' || !(m.mag < 0)) return; var w = m.mag * CW.Memory.weight(s, m); if (w < v) { v = w; b = m; } }); return b && b.text; };
  // Güveni düşüren kalemin adı: "yakınlık" değil "uzaklık"
  var NEGN = [[/^ideolojik yakınlık/, 'ideolojik uzaklık'], [/^sovyet modelinin çekiciliği/, 'Sovyet modelinin çekici gelmemesi'], [/^moskova ile çizgi uyumu/, 'Moskova çizgisiyle uyumsuzluk'], [/^dışişleri/, 'zayıf diplomasi']];
  N.negName = function (t) { t = low(t); NEGN.some(function (x) { if (x[0].test(t)) { t = x[1]; return true; } return false; }); return t.replace(/^(batı|doğu|sovyet|moskova|amerikan)(?=[ '])/, function (x) { return up1(x); }).replace(/^Doğu bloku/, 'Doğu Bloku').replace(/^abd/, 'ABD'); };
  N.trustWhy = function (s, id) { var P = CW.World.explain(s, id, 'SU').trust.filter(function (p) { return p[1] < 0; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2); return 'Moskova\'ya güveni ' + CW.fmt(s.rel[id].SU.trust) + (P.length ? ' (' + P.map(function (p) { return /^Devlet haf/.test(p[0]) ? memTop(s, id) || 'eski anlaşmazlıklar' : N.negName(p[0]); }).join('; ') + ')' : ''); };
  // İhtiyacın azalma nedeni: kaybolan ya da eksiye çalışan kalemler
  var easeWhy = function (s, id) { var P = N.parts(s, id).filter(function (p) { return p[1] < 0; }).map(function (p) { return p[0]; }), u = s.rel[id].USA; if (P.length) return P.join(', '); var a = N.alt(s, id); return a.arms || a.buy ? 'başka satıcı ve alıcı buldu' : u.threat <= T().pressMin ? 'ABD baskısı azaldı' : 'tehdit azaldı'; };
  N.easeWhy = easeWhy;

  // ---------- Sözler ----------
  var broken = function (s, id, p, y) {
    var r = own(s, id), c = s.countries[id]; r.brk = 1; s.rel[id].SU.trust = CW.clamp(s.rel[id].SU.trust - T().broken, -100, 100); CW.remember(s, id, 'SU', 'violation', -T().broken, 'Moskova sözünü tutmadı: ' + p.name);
    CW.note(s, 'diplomacy', c.name + ': sözümüzü tutmadık', up1(p.name) + ' sözü ' + y + '. Güven ' + T().broken + ' puan düştü.', 'country:' + id, true); CW.hist(s, c.name + ' ülkesine verilen söz tutulmadı: ' + p.name + '.', 1, 'diplomacy');
  };
  // Oyuncunun feshettiği anlaşma (Dp.cancel çağırır)
  N.cancelled = function (s, t) { Object.keys(s.needs && s.needs.c || {}).forEach(function (id) { var r = s.needs.c[id]; if (!r.pr) return; r.pr = r.pr.filter(function (p) { if (p.tid !== t.id) return true; if ((p.m || t.months) && s.t - t.start >= (p.m || t.months)) { r.kept = 1; return false; } broken(s, id, p, 'anlaşma erken feshedildi'); return false; }); if (!r.pr.length) delete r.pr; }); };
  N.promised = function (s, id) { var r = rec(s, id); return r && r.pr || []; };
  var promMonth = function (s, id, r) {
    r.pr = r.pr.filter(function (p) {
      if (p.deal !== undefined) { if (s.t < p.deal) return true; r.kept = 1; return false; }
      if (p.uid !== undefined) {
        var i = L.list(s).filter(function (x) { return x.uid === p.uid; })[0]; if (!i) return false; if (i.st === 'on') { r.kept = 1; return false; } if (i.st === 'gone') { if (i.why === 'inşaat durduruldu') broken(s, id, p, 'inşaat yarıda bırakıldı'); return false; }
        if (/döviz/.test(i.hold || '')) { p.h = (p.h || 0) + 1; if (p.h >= T().holdMax) { broken(s, id, p, 'taksitler bir yıldır ödenmiyor'); return false; } } return true;
      }
      var t = s.treaties.filter(function (x) { return x.id === p.tid; })[0]; if (!t || t.status !== 'active') { if (t && t.months && s.t - t.start >= t.months - 1) r.kept = 1; return false; } if ((p.m || t.months) && s.t - t.start >= (p.m || t.months)) { r.kept = 1; return false; } return true;
    }); if (!r.pr.length) delete r.pr;
  };

  // ---------- Aylık adım ----------
  N.month = function (s) {
    var t = T(), warn = [], gone = [], stay = []; if (!s.needs) s.needs = { c: {} };
    Object.keys(s.needs.c).forEach(function (id) { if (N.out(s, id)) delete s.needs.c[id]; });
    Object.keys(s.countries).sort().forEach(function (id) {
      if (N.out(s, id)) return; var c = s.countries[id], g = N.target(s, id), r = rec(s, id); if (!r) { if (g < 1) return; r = own(s, id); r.v = CW.round(g, 1); }
      if (r.v === undefined) r.v = CW.round(g, 1); r.v = CW.round(r.v + CW.clamp(g - r.v, -t.down, t.up), 1); if (r.deal && r.deal.end <= s.t) delete r.deal; if (r.toll && r.toll.end <= s.t) delete r.toll; if (r.pr) promMonth(s, id, r);
      if (r.cheap && (r.v < t.on || !L.deals(s)[id] && s.t - r.cheap > 12)) delete r.cheap;
      if (r.gv && rank(c) >= 1) Object.keys(r.gv).forEach(function (k) { if (Dp.RANK[k] <= rank(c) || s.t - r.gv[k].t > 24) delete r.gv[k]; }); if (r.gv && !Object.keys(r.gv).length) delete r.gv;
      if (r.v >= t.on) { if (rank(c) >= 1) r.n = 1; if (g >= t.on) delete r.w; } if (rank(c) < 1) { delete r.n; delete r.w; } if (rank(c) < 2) delete r.rn;
      if (r.n && g < t.off && r.w === undefined) { r.w = s.t; warn.push(id); }
      else if (r.n && r.v < t.off && r.w !== undefined && s.t - r.w >= t.gap) {
        var p = N.stay(s, id); delete r.n; delete r.w; if (roll(s, id) < p) { stay.push(id); return; }
        var y = 'size ihtiyacı kalmadı: ' + low(easeWhy(s, id)).replace(/\babd\b/g, 'ABD').replace(/\bbatı\b/g, 'Batı'), to = rank(c) >= 2 && s.rel[id].SU.trust >= t.toEcon ? 'econ' : 'none'; N.drop(s, c, to, y); s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust + t.toUS, -100, 100); gone.push(id);
      }
      if (!r.n && !r.pr && !r.deal && !r.toll && r.rn === undefined && !r.gv && !r.kept && !r.brk && !r.app && !r.ask && r.v < 0.5) delete s.needs.c[id];
    });
    var nm = function (A) { return A.map(function (id) { return s.countries[id].name; }).join(', '); };
    if (warn.length) CW.note(s, 'diplomacy', (warn.length > 1 ? warn.length + ' ortağın' : CW.ek(nm(warn), 'in')) + ' size ihtiyacı azalıyor', warn.map(function (id) { var l = N.left(s, id); return s.countries[id].name + ': ' + easeWhy(s, id) + '. Yaklaşık ' + Math.max(t.gap, l || 0) + ' ay sonra karar verir; ' + N.stayTxt(s, id); }).join('. ') + '. Çalışan tesisler ve güven kalma ihtimalini artırır.', warn.length === 1 ? 'country:' + warn[0] : 'diplomacy');
    if (stay.length) CW.note(s, 'diplomacy', nm(stay) + ': artık size muhtaç değil, yine de ortak kalıyor', 'Tesislerimiz, güven ve tutulan sözler ağır bastı.', stay.length === 1 ? 'country:' + stay[0] : 'diplomacy');
    N.apply(s); N.renew(s);
  };

  // ---------- On yılda bir yenileme: stratejik ortak ve müttefik (muhtaç değilse) yeni bir şey ister; yılda en çok bir toplu dosya ----------
  // Son yenileme: kayıt yoksa statünün başladığı tarih; eski kayıtlarda bütün ortaklar aynı yıla yığılmasın diye tohumla dağıtılır
  var since = function (s, id) { var r = rec(s, id), f = s.countries[id].flags || {}; if (r && r.rn !== undefined) return r.rn; var b = f.stSince; return b !== undefined && s.t - b < T().renew ? b : s.t - CW.hashStr('yen|' + s.seed + '|' + id) % T().renew; };
  N.renewIn = function (s, id) { var c = s.countries[id]; return c && !N.out(s, id) && !(CW.Partner && CW.Partner.eq(c)) /* V0.11.5: eşit ortak yeni karşılık istemez */ && (c.suStatus === 'strategic' || c.suStatus === 'ally') ? Math.max(0, since(s, id) + T().renew - s.t) : null; };
  N.renewList = function (s, x) { return (x.ids || []).filter(function (id) { var c = s.countries[id]; return c && c.alive && !N.out(s, id) && (c.suStatus === 'strategic' || c.suStatus === 'ally'); }).map(function (id) { return { id: id, st: s.countries[id].suStatus, a: N.ask(s, id, s.countries[id].suStatus, true) }; }).filter(function (w) { return w.a; }); };
  N.renew = function (s) {
    var due = []; Object.keys(s.countries).sort().forEach(function (id) { if (N.renewIn(s, id) === null) return; var r = rec(s, id); if (!r || r.rn === undefined) { var b = since(s, id); r = own(s, id); r.rn = b; if (r.v === undefined) r.v = 0; } if (s.t - r.rn >= T().renew) due.push(id); });
    if (CW.monthOf(s.t) !== 1 || s.crisis || !due.length || s.decisions.some(function (d) { return d.ev === 'need_renew'; })) return;
    var ask = []; due.forEach(function (id) { if (N.needy(s, id) || !N.ask(s, id, s.countries[id].suStatus, true)) own(s, id).rn = s.t; else ask.push(id); }); // muhtaç ya da istediği her şeyi almış ülke sormadan sürdürür
    if (ask.length) CW.Events.queue(s, 'need_renew', { ids: ask });
  };
  // take: karşılanacaklar; ötekiler kalma ihtimaline göre karar verir (ayrılan stratejik ortak ve müttefik ekonomik ortaklığa iner)
  N.renewDo = function (s, W, take) {
    var ok = [], stay = [], down = []; W.forEach(function (w) {
      var id = w.id, c = s.countries[id], r = own(s, id); if (take.indexOf(id) >= 0) { var f = N.fulfil(s, id, w.st, undefined, true); if (f.ok) { r.rn = s.t; ok.push(id); return; } }
      var p = N.stay(s, id); r.rn = s.t; if ((CW.hashStr('yen|' + s.seed + '|' + id + '|' + s.t) >>> 0) % 1000 / 1000 < p) { stay.push(id); return; }
      N.drop(s, c, 'econ', 'ortaklığı yenilemek için istediğini vermedik (' + w.a.name + ')'); down.push(id);
    });
    var nm = function (A) { return A.map(function (id) { return CW.cname(s, id); }).join(', '); };
    CW.note(s, 'diplomacy', 'Ortaklıkların yenilenmesi: ' + (ok.length + stay.length) + ' ülke sürdürdü' + (down.length ? ', ' + down.length + ' ülke ekonomik ortaklığa indi' : ''), [ok.length ? 'İsteği karşılananlar: ' + nm(ok) + '.' : '', stay.length ? 'Karşılıksız kalanlar: ' + nm(stay) + '.' : '', down.length ? 'Ekonomik ortaklığa inenler: ' + nm(down) + '.' : ''].filter(Boolean).join(' '), 'diplomacy'); return { ok: ok, stay: stay, down: down };
  };
  var nTop = function (W) { return Math.max(1, Math.min(T().top, W.length - 1)); };
  var rSum = function (W) { return CW.Orders.needSum(W); };
  var rTop = function (s, W) { return W.slice().sort(function (a, b) { return N.our(s, b.id) - N.our(s, a.id) || (a.id < b.id ? -1 : 1); }); };
  CW.Events.DEFS.need_renew = { id: 'need_renew', cat: 'diplomacy', critical: false, repeat: true, calm: true, defIdx: 2, title: 'Ortaklıkların on yıllık yenilenmesi', cond: function () { return false; },
    text: function (s, x) { var W = N.renewList(s, x); return W.length ? 'Bu ortaklar size muhtaç değil ve ilişkiyi sürdürmek için yeni bir şey istiyor. ' + CW.Orders.needTxt(s, W) + ' Karşılanmayan ülke kendi karar verir: ' + rTop(s, W).slice(0, 6).map(function (w) { return CW.cname(s, w.id) + ' ' + N.stayTxt(s, w.id); }).join('; ') + '.' : 'Yenilenecek ortaklık kalmadı.'; },
    opts: function (s, x) {
      var W = rTop(s, N.renewList(s, x)), top = W.slice(0, nTop(W)), ids = function (L) { return L.map(function (w) { return w.id; }); }, fx = function (L) { return function (s2) { return N.fxOk(s2, { usd: CW.sum(L, function (w) { return w.a.usd; }) }) ? null : 'Döviz yetmiyor'; }; }, bal = function (L) { var m = CW.Packs.impact(s, CW.sum(L, function (w) { return w.a.rub; })); return 'Yıllık bütçe dengesi ' + CW.sgn(m.from, 1) + ' yerine ' + CW.sgn(m.to, 1) + ' milyar ₽ olur.'; };
      return [
        { t: 'Hepsini karşıla (' + rSum(W) + ')', ok: fx(W), now: bal(W), later: 'Ortaklıklar on yıl daha sürer.', eff: function (s2, y) { var L = N.renewList(s2, y); N.renewDo(s2, L, ids(L)); } },
        { t: 'Yalnız en gerekli ' + (top.length > 1 ? top.length + ' ülke: ' : 'ülke: ') + top.map(function (w) { return CW.cname(s, w.id); }).join(', ') + ' (' + rSum(top) + ')', ok: W.length > 1 ? fx(top) : function () { return 'Tek ülke var'; }, now: bal(top), later: 'Ötekiler kalma ihtimaline göre karar verir.', eff: function (s2, y) { var L = rTop(s2, N.renewList(s2, y)); N.renewDo(s2, L, ids(L.slice(0, nTop(L)))); } },
        { t: 'Hiçbirini karşılama', now: 'Para harcanmaz.', later: 'Her ülke kalma ihtimaline göre karar verir; uzaklaşan ülke ekonomik ortak olarak kalır.', eff: function (s2, y) { N.renewDo(s2, N.renewList(s2, y), []); } }
      ];
    } };

  // ---------- Muhtaç ülkelerin başvurusu (toplu, iki yılda en çok bir dosya) ----------
  N.NEXT = { none: 'econ', econ: 'strategic', strategic: 'ally' };
  // Bağ kuran bedelsiz maddeler: ticaret, takas, saldırmazlık, kültür. Dönen: imzalanacak taslak ya da null
  N.pack = function (s, id, st) { var p = CW.Orders.plan(s, id, { kind: 'depth' }, 0, {}, st); return p.d && !p.cost ? p.d : null; };
  // Güveni düşük ülke önce yalnız ekonomik ortaklığa başvurur
  N.ready = function (s, id, st) {
    if (Dp.statusVeto(s, id, st) || CW.Orders.foe(s, id) || st !== 'econ' && s.rel[id].SU.trust < T().appTrust) return null; var f = s.countries[id].flags || {}; if (f['stRej_' + st] !== undefined && s.t - f['stRej_' + st] < 6) return null;
    if (st === 'ally' && CW.World.atWar(s, id)) return null; if (Dp.statusTotal(s, id, st) >= 0) return { d: null }; if (st === 'ally') return null; var d = N.pack(s, id, st); if (!d) return null;
    var add = st === 'econ' ? d.clauses.some(function (k) { return k.type === 'trade' || k.type === 'clearing'; }) ? 6 : 0 : 0, P = Dp.statusParts(s, id, st, false, d.clauses); return sum(P) + add >= 0 ? { d: d } : null;
  };
  N.cands = function (s) {
    return Object.keys(s.countries).filter(function (id) { var c = s.countries[id], st = c && N.NEXT[c.suStatus || 'none'], r = rec(s, id); return st && N.needy(s, id) && !(st === 'ally' && Dp.backyard(s, id)) && !(r && r.app !== undefined && s.t - r.app < T().appAgain) && !(CW.Orders.of(s, id)) && N.ready(s, id, st); }).sort(function (a, b) { return N.our(s, b) - N.our(s, a) || (a < b ? -1 : 1); }).slice(0, T().appMax).map(function (id) { return { id: id, st: N.NEXT[s.countries[id].suStatus || 'none'] }; });
  };
  N.apply = function (s) {
    if (s.t % 3 !== 1 || s.needs.appT !== undefined && s.t - s.needs.appT < T().appGap || s.crisis || s.decisions.some(function (d) { return d.ev === 'need_apply'; })) return;
    var A = N.cands(s); if (!A.length) return; s.needs.appT = s.t; A.forEach(function (x) { own(s, x.id).app = s.t; }); CW.Events.queue(s, 'need_apply', { items: A });
  };
  N.accept = function (s, id, st, want) {
    var q = N.ready(s, id, st); if (!q || !N.needy(s, id)) return CW.fail(CW.cname(s, id) + ' başvurusunu geri çekti'); if (q.d) { var r = Dp.propose(s, q.d); if (!r.ok) return r; }
    return N.propose(s, id, st, true, want && !N.wantWhy(s, id, want) ? want : null);
  };
  var items = function (s, x) { return (x.items || []).filter(function (i) { return !N.out(s, i.id) && Dp.RANK[i.st] > rank(s.countries[i.id]); }); };
  var takeAll = function (s, x, want) { var ok = [], no = []; items(s, x).forEach(function (i) { var r = N.accept(s, i.id, i.st, want); (r.ok ? ok : no).push(CW.cname(s, i.id) + (r.ok ? ' (' + low(CW.World.statusName(i.st)) + ')' : '')); }); CW.note(s, 'diplomacy', ok.length ? 'Yakınlaşma başvuruları kabul edildi: ' + ok.length + ' ülke' : 'Başvurular geri çekildi', ok.concat(no.map(function (n) { return n + ': koşullar değişti'; })).join(', ') + '.', 'diplomacy'); return ok.length; };
  N.takeAll = takeAll;
  CW.Events.DEFS.need_apply = { id: 'need_apply', cat: 'diplomacy', critical: false, repeat: true, calm: true, defIdx: 3, title: 'Bize muhtaç ülkeler yakınlaşmak istiyor', cond: function () { return false; },
    text: function (s, x) { return items(s, x).map(function (i) { return CW.cname(s, i.id) + ' ' + low(CW.World.statusName(i.st)) + ' olmak istiyor: ' + why(s, i.id) + '.'; }).join(' ') + ' Şart koşmuyorlar.'; },
    opts: function (s, x) {
      var A = items(s, x), nb = A.filter(function (i) { return !N.wantWhy(s, i.id, 'base'); });
      return [
        { t: 'Hepsini kabul et', now: 'Bedelsiz ticaret ve iş birliği anlaşmaları imzalanır, statüleri yükselir.', later: 'İhtiyaçları biterse gidebilirler; önceden haber verilir.', eff: function (s2, y) { takeAll(s2, y, null); } },
        { t: 'Kabul et, ucuz mal iste', now: 'Ticaretlerinden %' + CW.fmt((T().cheap - 1) * 100) + ' fazla mal alırız; güvenleri ' + T().wantTrust + ' puan düşer.', later: 'İhtiyaçları bitince kalma ihtimalleri %' + CW.fmt(T().stayAsk * 100) + ' daha az olur.', eff: function (s2, y) { takeAll(s2, y, 'cheap'); } },
        { t: 'Kabul et, üs iste' + (nb.length ? ' (' + nb.map(function (i) { return CW.cname(s, i.id); }).join(', ') + ')' : ''), ok: function () { return nb.length ? null : 'Hiçbiri üs vermez'; }, now: 'Üs verebilen ülkelerde üs açılır, ötekiler şartsız kabul edilir. Washington bunu tehdit sayar.', later: 'İhtiyaçları bitince kalma ihtimalleri azalır.', eff: function (s2, y) { takeAll(s2, y, 'base'); } },
        { t: 'Şimdi değil', now: 'Cezası yok, ülkeler bugünkü statüsünde kalır.', later: 'İhtiyaçları sürerse beş yıl sonra yeniden başvururlar.', eff: function () { } }
      ];
    } };

  // Karşılanmayan istek: ceza yok; Washington ile arası iyi olan ülke ona biraz yaklaşır. Dönen: oyuncuya yazılacak metin
  N.refuse = function (s, id) { var u = s.rel[id].USA; if (u.trust <= 0) return 'bugünkü statüsünde kalıyor'; u.trust = CW.clamp(u.trust + T().refuseUS, -100, 100); return 'bugünkü statüsünde kalıyor, Washington\'a biraz yaklaştı'; };

  // ---------- Ülke ekranı: tek satır ----------
  var wish = function (s, id) { var st = N.NEXT[s.countries[id].suStatus || 'none'], a = st ? N.ask(s, id, st) : null; return a ? ' ' + up1(CW.World.statusName(st).toLocaleLowerCase('tr')) + ' olmak için ' + a.name + ' ister.' : ''; };
  N.line = function (s, id) {
    if (N.out(s, id)) return null; var c = s.countries[id], v = N.val(s, id), lw = (c.flags || {}).lostWhy;
    if (N.needy(s, id)) { var l = rank(c) >= 1 ? N.left(s, id) : null, y = why(s, id); return { k: 'needy', v: v, txt: c.name + ' size muhtaç' + (y && l === null ? ': ' + y + '.' : ', ama ihtiyacı azalıyor: ' + easeWhy(s, id) + '.') + (l !== null ? ' Yaklaşık ' + l + ' ay sonra karar verir; ' + N.stayTxt(s, id) + '.' : '') }; }
    if (lw && s.t - lw.t < T().lostShow && rank(c) < (Dp.RANK[lw.from] || 0)) return { k: 'lost', v: v, txt: c.name + ' ' + CW.dateStr(lw.t) + ' tarihinde uzaklaştı: ' + lw.why + '.' };
    if (rec(s, id) && rec(s, id).n && rec(s, id).w !== undefined) return { k: 'easing', v: v, txt: CW.ek(c.name, 'in') + ' size ihtiyacı bitmek üzere: ' + easeWhy(s, id) + '; ' + N.stayTxt(s, id) + '.' };
    var ul = CW.UsNeeds ? CW.UsNeeds.line(s, id) : null; if (ul) return ul;
    return Dp.westPacts(s, id).length ? { k: 'west', v: v, txt: c.name + ' size muhtaç değil: Batı savunma paktında.' } : { k: 'free', v: v, txt: c.name + ' iki tarafa da gidebilir: ' + N.whyNot(s, id) + '.' + wish(s, id) };
  };
})();
