// V0.11.4: toprak. Bölgenin sahibini, aşamasını (işgal, ilhak, bütünleşmiş) ve devrini tek yerden yürütür.
// Kayıt: s.land = { r: { parça: {o, st, from, ...} }, fr: [donmuş çatışma], sp: [bölünmüş ülke], h: 1953 düzeni açık mı }.
// Parça bir bölge (EGY_S) ya da bir ülkenin bütün toprağıdır (PSE). r içinde yalnız olağandan farklı parçalar yazılıdır:
// kaydı olmayan bölge toprağıyla birlikte s.terr'deki sahibindedir ve aylık hesaba girmez.
// Hesap: ülkenin nüfusu ve üretimi yine ülke düzeyindedir. Kayıtlı parça, sahibinin toplamındaki payını taşır (sp nüfus, sg üretim);
// sahibinin hesabına henüz geçmemiş kısım bölgede bekler (hp, hg). Devir iki hesap arasında taşımadır: hiçbir şey kaybolmaz, iki kez sayılmaz.
(function () {
  'use strict';
  var L = CW.Land = {}, T = function () { return CW.TUNE.land; }, REG = null, BYT = null, G = 570 / 150; // 1953'te 150 milyar ₽ = 570 milyar $ (union.js RATE'in tersi)
  L.ST = { isgal: 'işgal altında', ilhak: 'ilhak edildi', butun: 'bütünleşti' };
  // Savaş ve barış metinlerindeki kesim adlarının bölge kodu (region.js R.AGENDA)
  L.ZONE = { 'Sina': ['EGY_S'], 'Golan Tepeleri': ['SYR_G'], 'Huzistan': ['IRN_K'], 'Şattülarap': ['IRQ_B'], 'Aksai Çin': ['CHN_A'], 'Keşmir': ['IND_K', 'PAK_K'], 'Puştunistan': ['PAK_N'], 'Kuzey Borneo': ['MYS_B'], 'Ogaden': ['ETH_O'], 'Kuzey Kenya': ['KEN_N'], 'Tindouf': ['DZA_T'], 'Aozou şeridi': ['TCD_N'], 'Esequibo': ['GUY_E'] };
  var index = function () { REG = {}; BYT = {}; (CW.REGIONS || []).forEach(function (r) { REG[r.id] = r; (BYT[r.t] = BYT[r.t] || []).push(r.id); }); };
  L.reg = function (id) { if (!REG) index(); return REG[id] || null; };
  L.regs = function (t) { if (!REG) index(); return BYT[t] || []; };
  L.init = function (s) { if (!s.land || typeof s.land !== 'object') s.land = { r: {}, fr: [], sp: [] }; var l = s.land; if (!l.r) l.r = {}; if (!Array.isArray(l.fr)) l.fr = []; if (!Array.isArray(l.sp)) l.sp = []; return l; };
  var rec = function (s) { return s.land && s.land.r || {}; };
  L.at = function (s, id) { return id && s.land && s.land.r && s.land.r[id] || null; };
  L.terr = function (id) { var r = L.reg(id); return r ? r.t : id; };
  // Tek kaynak: bölgenin ya da toprağın sahibi
  L.owner = function (s, id) { var e = L.at(s, id), r = L.reg(id); return r ? (e ? e.o : s.terr[r.t]) : s.terr[id]; };
  // Kayıtlı bölge kendi başına, kayıtsız bölge toprağıyla birlikte bir parçadır
  L.piece = function (s, t, r) { return r && L.at(s, r) ? r : t; };
  L.all = function () { return CW.REGIONS || []; };
  L.colony = function (s, id) { var r = L.reg(id), e = L.at(s, id); return r && e ? null : s.colonies[r ? r.t : id] || null; };
  L.list = function (s) { return Object.keys(rec(s)).map(function (id) { var e = rec(s)[id]; return { id: id, o: L.owner(s, id), st: e.st, from: e.from, kol: e.kol, e: e }; }); };
  L.name = function (s, id) { var r = L.reg(id), o = r && CW.Names ? CW.Names.old(s, r.t) : ''; return r ? (o ? r.ad.replace(o, CW.NAMES[r.t][1]) : r.ad) : CW.Region ? CW.Region.terrName(s, id) : id; };
  // Ülkenin elindeki bütün parçalar: toprakları ve başka topraktan aldığı bölgeler
  L.pieces = function (s, id) { var c = s.countries[id], a = c && c.terr ? c.terr.slice() : [], l = rec(s); Object.keys(l).forEach(function (k) { if (l[k].o === id && L.reg(k) && s.terr[L.reg(k).t] !== id) a.push(k); }); return a; };
  // Bölgesi başkasında olan toprağın sahibi ile bölgeyi tutan komşudur; yalnız bölgesi olan devletin komşusu o toprağın sahibi ve çevresidir
  L.near = function (s, id, set) { var l = rec(s); Object.keys(l).forEach(function (k) { var r = L.reg(k), e = l[k]; if (!r || e.kol) return; var o = s.terr[r.t]; if (e.o === id && o !== id) { set[o] = 1; if (!s.countries[id].terr.length) ((CW.MAPIDX[r.t] || {}).n || []).forEach(function (n) { if (s.terr[n] && s.terr[n] !== id) set[s.terr[n]] = 1; }); } else if (o === id && e.o !== id) set[e.o] = 1; }); };
  L.idle = function (s) { var l = rec(s), p = 0, g = 0; Object.keys(l).forEach(function (k) { p += grown(s, l[k], 'hp'); g += grown(s, l[k], 'hg'); }); (s.occ || []).forEach(function (o) { if (!o.done) g += o.hg || 0; }); return { pop: p, gdp: g }; };
  // Yönü önceden belli olsun diye ana rastgelelik dizisine dokunmayan, tohuma bağlı kura (sakin ay öteki kuraları kaydırmaz)
  L.roll = function (s, key) { var h = CW.hashStr(s.seed + '|' + s.t + '|' + key); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // ---------- Hesap ----------
  var K4 = ['agri', 'energy', 'heavy', 'consumer'];
  var repOf = function (s, t) { var A = s.reps, k; for (k in A) if (A[k].status === 'member' && (A[k].terrs || [A[k].terr]).indexOf(t) >= 0) return A[k]; return null; };
  // SSCB'nin yeni bölgesini hangi cumhuriyet yönetir: toprağa komşu, yoksa en yakın üye
  L.host = function (s, id) {
    var t = L.terr(id), md = CW.MAPIDX && CW.MAPIDX[t], own = repOf(s, t), best = null, bd = 1e9; if (own) return own.id;
    Object.values(s.reps).forEach(function (r) { if (r.status !== 'member') return; (r.terrs || [r.terr]).forEach(function (x) { var m = CW.MAPIDX && CW.MAPIDX[x]; if (!m || !md) return; var d = Math.hypot(m.c[0] - md.c[0], m.c[1] - md.c[1]) * (md.n.indexOf(x) >= 0 ? 0.1 : 1); if (d < bd) { bd = d; best = r.id; } }); });
    return best || 'R_MOS';
  };
  // Ortak Sovyet ekonomisine üretim ekler ya da çıkarır: sermaye, üretim ve cumhuriyet payları birlikte değişir
  var center = function (s, r, dg) {
    var e = s.econ, x = Math.max(-0.9, dg / e.gdp), tot = CW.sum(K4, function (k) { return e.sec[k].out; });
    K4.forEach(function (k) { var o0 = e.sec[k].out, add = dg * o0 / tot, o1 = o0 * (1 + x); Object.values(s.reps).forEach(function (q) { if (q.status !== 'member' || q.econ) return; q.w[k] = Math.max(0.0001, (q.w[k] * o0 + (q === r ? add : 0)) / o1); }); });
    CW.SECTORS.forEach(function (k) { e.sec[k].K *= 1 + x; e.sec[k].out *= 1 + x; }); e.gdp *= 1 + x;
  };
  // Sahibin defteri: k anahtarı aynı olan kayıtlar aynı toplamın payıdır
  var book = function (s, o, rep) {
    if (o === 'SU') {
      var r = s.reps[rep]; if (!r || r.status !== 'member') r = s.reps.R_MOS;
      if (r.econ) return { k: 'SU:' + r.id, pop: r.pop, gdp: r.econ.gdp, add: function (p, g) { r.pop = Math.max(0.001, r.pop + p); r.econ.gdp = Math.max(0.001, r.econ.gdp + g); } };
      return { k: 'SU:' + r.id, pop: r.pop, gdp: CW.sum(K4, function (k) { return r.w[k] * s.econ.sec[k].out; }) * G, add: function (p, g) { r.pop = Math.max(0.001, r.pop + p); if (g) center(s, r, g / G); } };
    }
    var c = s.countries[o]; if (!c) return null;
    if (o === 'USA') return { k: o, pop: c.pop, gdp: s.us.gdp, add: function (p, g) { c.pop = Math.max(0.001, c.pop + p); s.us.gdp = Math.max(1, s.us.gdp + g); } };
    return { k: o, pop: c.pop, gdp: c.gdp, add: function (p, g) { c.pop = Math.max(0.001, c.pop + p); c.gdp = Math.max(0.001, c.gdp + g); } };
  };
  var ekey = function (e) { return e.o === 'SU' ? 'SU:' + (e.rep || 'R_MOS') : e.o; };
  var mates = function (s, k) { var l = rec(s); return Object.keys(l).map(function (i) { return l[i]; }).filter(function (e) { return !e.kol && ekey(e) === k; }); };
  // Deftere ekler ya da çıkarır; öteki kayıtlı parçaların payı aynı mutlak büyüklüğe düşsün diye yeniden ölçeklenir
  var change = function (s, b, dp, dg, skip) {
    if (!b || !dp && !dg) return b; var P = b.pop, Q = b.gdp; b.add(dp, dg);
    var P1 = Math.max(0.001, P + dp), Q1 = Math.max(0.001, Q + dg); mates(s, b.k).forEach(function (e) { if (e === skip) return; e.sp = Math.min(1, e.sp * P / P1); e.sg = Math.min(1, e.sg * Q / Q1); });
    b.pop = P1; b.gdp = Q1; return b;
  };
  var gone = function (s, t) { var p = 0, g = 0; L.regs(t).forEach(function (r) { if (!L.at(s, r)) return; var x = T().rg[r]; p += x[0]; g += x[1]; }); return [Math.min(0.99, p), Math.min(0.99, g)]; };
  // Sömürgenin hesabı tutulmaz: bağımsızlık anında yüzölçümünden doğar. Elden çıkmış bölgelerin payı düşülür
  L.col = function (s, t) { var md = CW.MAPIDX && CW.MAPIDX[t], a = md ? md.a : 100, d = gone(s, t); return { pop: (0.003 * a + 0.4) * (1 - d[0]), gdp: (0.0012 * a + 0.3) * (1 - d[1]) }; };
  // Toprağın, sahibinin kayıtsız topraklarının toplamındaki payı
  var tshare = function (s, t, o) {
    var r = o === 'SU' ? repOf(s, t) : null, A = (r ? r.terrs || [r.terr] : (s.countries[o] || { terr: [] }).terr).filter(function (x) { return !s.colonies[x] && !L.at(s, x); }); if (A.length < 2) return [1, 1];
    var tw = T().tw, sum = [0, 0], fa = 0, a = function (x) { var m = CW.MAPIDX && CW.MAPIDX[x]; return m ? m.a + 1 : 100; }; A.forEach(function (x) { if (tw[x]) { sum[0] += tw[x][0]; sum[1] += tw[x][1]; } else fa += a(x); });
    if (tw[t]) return fa ? tw[t] : [tw[t][0] / sum[0], tw[t][1] / sum[1]]; return [(1 - Math.min(0.95, sum[0])) * a(t) / fa, (1 - Math.min(0.95, sum[1])) * a(t) / fa];
  };
  // Parçanın bugünkü büyüklüğü: sahibinin hesabındaki (p, g) ve bölgede bekleyen (hp, hg)
  L.size = function (s, id) {
    var e = L.at(s, id), r = L.reg(id), t = L.terr(id), o = L.owner(s, id), b, f;
    if (e) { if (e.kol) return { o: o, p: 0, g: 0, hp: grown(s, e, 'hp'), hg: grown(s, e, 'hg') }; b = book(s, o, e.rep); return b ? { o: o, b: b, p: b.pop * e.sp, g: b.gdp * e.sg, hp: e.hp || 0, hg: e.hg || 0 } : { o: o, p: 0, g: 0, hp: e.hp || 0, hg: e.hg || 0 }; }
    var d = gone(s, t), x = r ? T().rg[id] : null;
    if (s.colonies[t]) { var c = L.col(s, t); return { o: o, col: true, p: 0, g: 0, hp: x ? c.pop / (1 - d[0]) * x[0] : c.pop, hg: x ? c.gdp / (1 - d[1]) * x[1] : c.gdp }; }
    f = x ? [Math.min(0.97, x[0] / (1 - d[0])), Math.min(0.97, x[1] / (1 - d[1]))] : [1, 1];
    var pe = r && L.at(s, t); if (pe) { b = book(s, o, pe.rep); if (!b) return { o: o, p: 0, g: 0, hp: 0, hg: 0 }; return { o: o, b: b, pe: pe, p: b.pop * pe.sp * f[0], g: b.gdp * pe.sg * f[1], hp: (pe.hp || 0) * f[0], hg: (pe.hg || 0) * f[1] }; }
    var rp = o === 'SU' ? repOf(s, t) : null; b = book(s, o, rp && rp.id); if (!b) return { o: o, p: 0, g: 0, hp: 0, hg: 0 };
    var used = mates(s, b.k), sp = 1 - CW.sum(used, function (q) { return q.sp; }), sg = 1 - CW.sum(used, function (q) { return q.sg; }), w = tshare(s, t, o);
    return { o: o, b: b, p: b.pop * Math.max(0, sp) * w[0] * f[0], g: b.gdp * Math.max(0, sg) * w[1] * f[1], hp: 0, hg: 0 };
  };
  var grown = function (s, e, k) { return (e[k] || 0) * (e.kol ? Math.pow(1 + T().buyume, (s.t - e.t) / 12) : 1); };
  // Parçayı sahibinin defterinden çıkarır; döner: toplam nüfus ve üretim
  var take = function (s, id) {
    var x = L.size(s, id), l = L.init(s).r; delete l[id];
    if (x.pe) { var P = x.b.pop, Q = x.b.gdp, a = P * x.pe.sp - x.p, c = Q * x.pe.sg - x.g; x.pe.hp = (x.pe.hp || 0) - x.hp; x.pe.hg = (x.pe.hg || 0) - x.hg; change(s, x.b, -x.p, -x.g, x.pe); x.pe.sp = CW.clamp(a / x.b.pop, 0, 1); x.pe.sg = CW.clamp(c / x.b.gdp, 0, 1); }
    else if (x.b) change(s, x.b, -x.p, -x.g);
    return { pop: x.p + x.hp, gdp: x.g + x.hg };
  };
  var give = function (s, id, to, x, e) {
    var y = T().pay[e.st]; e.o = to; if (to === 'SU') e.rep = e.rep || L.host(s, id);
    var dp = x.pop * y, dg = x.gdp * y, b = change(s, book(s, to, e.rep), dp, dg); e.sp = dp / b.pop; e.sg = dg / b.gdp; e.hp = x.pop - dp; e.hg = x.gdp - dg; if (y >= 1) { delete e.hp; delete e.hg; }
    L.init(s).r[id] = e;
  };
  // Aşama ilerlerken bölgede bekleyen pay sahibinin hesabına geçer (gerilerken geri çekilir)
  L.stage = function (s, id, st) {
    var e = L.at(s, id); if (!e || e.st === st) return false; var x = L.size(s, id), P = x.p + x.hp, Q = x.g + x.hg, y = T().pay[st], dp = P * y - x.p, dg = Q * y - x.g;
    change(s, x.b, dp, dg, e); e.st = st; e.pr = 0; e.sp = P * y / x.b.pop; e.sg = Q * y / x.b.gdp; e.hp = P - P * y; e.hg = Q - Q * y; if (y >= 1) { delete e.hp; delete e.hg; delete e.pr; } s.mapDirty = true; tidy(s, id); return true;
  };
  // Kendi toprağının sahibine dönmüş ve bütünleşmiş bölge olağan hâle gelir: kaydı silinir
  var tidy = function (s, id) {
    var e = L.at(s, id), r = L.reg(id); if (!e || e.kol || e.st !== 'butun') return; if (!r) { if (e.pl) delete s.land.r[id]; return; }
    if (s.terr[r.t] !== e.o) return; var pe = L.at(s, r.t); if (e.o === 'SU') { var q = repOf(s, r.t); if (!q || q.id !== e.rep) return; }
    if (s.colonies[r.t]) return; if (pe) { if (ekey(pe) !== ekey(e)) return; pe.sp = Math.min(1, pe.sp + e.sp); pe.sg = Math.min(1, pe.sg + e.sg); } delete s.land.r[id];
  };

  // ---------- Zorla devrin izi (V0.12) ----------
  // s.land.mv: son iki yılda savaş, çıkarma ya da geri almayla geçen parçalar [{id, from, to, t}]. Harita işareti ve bildirim buradan; hesaba girmez.
  // Kayıt ayrı tutulur, çünkü eski sahibine dönen bölgenin toprak kaydı silinir.
  L.recent = function (s) {
    var l = s.land, A = [], seen = {}, on = function (t) { return s.t - t < T().isaret; }; if (!l) return A;
    (l.mv || []).forEach(function (m) { if (on(m.t) && L.owner(s, m.id) === m.to) { A.push(m); seen[m.id] = 1; } });
    L.list(s).forEach(function (x) { if (!seen[x.id] && x.st === 'isgal' && !x.e.riza && !x.kol && x.from && on(x.e.t)) A.push({ id: x.id, from: x.from, to: x.o, t: x.e.t }); }); // bu kaydı tutmayan eski oyun
    return A;
  };
  L.big = function (s, id) { if (id === 'SU' || id === 'USA' || CW.Region.POWERS.indexOf(id) >= 0) return true; var c = s.countries[id]; return !!c && Object.keys(s.countries).filter(function (k) { var o = s.countries[k]; return o.alive && o.gdp > c.gdp; }).length < T().buyuk; };
  // Bizi ilgilendiren devir: biz, ortağımız ya da büyük bir ülke
  L.cares = function (s, id) { var c = s.countries[id]; return !!c && (L.big(s, id) || (CW.Diplomacy.RANK[c.suStatus] || 0) >= 2); };
  var mark = function (s, id, from, to, why, st) {
    var l = L.init(s), k = from + '|' + to, A, n, tt; l.mv = (l.mv || []).filter(function (m) { return m.id !== id && s.t - m.t < T().isaret; }); l.mv.push({ id: id, from: from, to: to, t: s.t }); if (!L.cares(s, from) && !L.cares(s, to)) return;
    A = l.mv.filter(function (m) { return m.t === s.t && m.from === from && m.to === to; }); tt = A.map(function (m) { return L.name(s, m.id); }).join(', ') + ': ' + CW.cname(s, from) + ' → ' + CW.cname(s, to);
    n = s.notes.filter(function (x) { return x.t === s.t && x.mv === k; })[0]; if (n) { n.title = tt; return; } // aynı savaşta geçen bölgeler tek bildirimdir
    n = CW.note(s, 'military', tt, (why ? why + '. ' : '') + (st === 'butun' ? 'Bölge eski sahibine döndü.' : 'Bölge zorla el değiştirdi.') + ' Haritada iki yıl işaretli kalır.', 'map:' + id); n.mv = k;
  };

  // ---------- Devir ----------
  // o: { st: aşama, why: sebep, quiet: tarihe yazma, zor: zorla devir (haritada işaret, bizi ilgilendiriyorsa bildirim), rep: SSCB'de yöneten cumhuriyet }. Nüfus, üretim, kaynak ve yatırım birlikte geçer.
  L.move = function (s, id, to, o) {
    o = o || {}; var r = L.reg(id), from = L.owner(s, id); if (from === undefined || from === to || !s.countries[to] || !s.countries[to].alive && to !== 'SU') return false; if (r && !T().rg[id]) return false;
    var pe = L.at(s, id), t = L.terr(id), home = pe && !pe.kol ? pe.asil : from, nm = L.name(s, id), first = !r && (id === CW.Military.homeTerr(to) || !L.pieces(s, to).length), x = take(s, id), F = s.countries[from], X = s.countries[to];
    var st = to === home || r && s.terr[t] === to ? 'butun' : o.st || 'isgal', e = { st: st, from: from, asil: st === 'butun' ? to : home, t: s.t }; if (o.why) e.why = o.why; if (o.rep) e.rep = o.rep; if (o.tam) e.tam = 1;
    if (!r) {
      var plain = first && st === 'butun' || (pe ? pe.pl0 === to : false); // ana toprağı ya da ilk toprağı: olağan sahiplik, kayıt tutulmaz
      s.terr[id] = to; if (F) F.terr = F.terr.filter(function (k) { return k !== id; }); X.terr.push(id); if (s.colonies[id]) delete s.colonies[id];
      if (plain) e.pl = 1; else e.pl0 = pe ? pe.pl0 : from; if (to === 'SU') { var hr = s.reps[e.rep = e.rep || L.host(s, id)]; if (hr) { hr.terrs = (hr.terrs || [hr.terr]).concat([id]); } } if (from === 'SU') Object.values(s.reps).forEach(function (q) { if (q.terrs && q.status === 'member') q.terrs = q.terrs.filter(function (k) { return k !== id; }); });
    }
    if (r && s.colonies[t] && s.terr[t] === to && home === to) { var ck = L.size(s, id); if (Math.abs(x.pop - ck.hp) + Math.abs(x.gdp - ck.hg) > 1e-9) change(s, book(s, to), x.pop - ck.hp, x.gdp - ck.hg); } // sömürgesine dönen bölge: hesabı sömürgeninkine katılır, büyüme farkı sahibinde kalır
    else give(s, id, to, x, e); tidy(s, id); L.regs(id).forEach(function (k) { tidy(s, k); }); moveInv(s, id, from, to);
    if (F && F.alive && from !== 'SU' && !L.pieces(s, from).length) { F.alive = false; CW.countryGone(s, from); if (!o.quiet) CW.hist(s, CW.cname(s, from) + ' devlet olarak varlığını yitirdi.', 3, 'world'); }
    if (!o.quiet) CW.hist(s, nm + ': yönetim ' + CW.ek(CW.cname(s, from), 'den') + ' ' + CW.ek(CW.cname(s, to), 'e') + ' geçti (' + (o.why || L.ST[st]) + ').', 2, 'world');
    if (o.zor) mark(s, id, from, to, o.why, st); s.mapDirty = true; if (CW.Ties && s.ties) CW.Ties.onEvent(s, 'terr', [from, to]); return true;
  };
  // Hesabı bütün hâlde el değiştiren ülkenin (Birliğe katılma, ayrılma) başka topraktaki bölgeleri de onunla gider
  L.follow = function (s, from, to, rep, was) { var l = rec(s); Object.keys(l).forEach(function (k) { var e = l[k]; if (e.o !== from || was && e.rep !== was) return; if (!L.reg(k) && s.terr[k] !== to) return; e.o = to; if (to === 'SU') e.rep = rep; else delete e.rep; tidy(s, k); }); };

  // ---------- Kaynak ve yatırım ----------
  var RK = { petrol: 'oil', demir: 'iron', metal: 'metal', tahil: 'grain', uran: 'uran' };
  // Ülkenin kaynağı ve üretimin başladığı yıl: kaynak bölgesini yitiren ülke, başka üretim merkezi yoksa kaynağını da yitirir; alan kazanır
  L.res = function (s, k, id) {
    var base = CW.Loop.RES[k][id], l = rec(s), ks = Object.keys(l), i, e, r, add; if (!ks.length) return base;
    for (i = 0; i < ks.length; i++) {
      e = l[ks[i]]; if (e.st === 'isgal' || e.kol) continue; r = L.reg(ks[i]); var src = r ? r.t : ks[i]; if (e.o !== id && src !== id) continue; var has = r ? RK[r.k] === k : L.regs(ks[i]).some(function (q) { return RK[L.reg(q).k] === k && !L.at(s, q); }); if (!has) continue;
      var y0 = CW.Loop.RES[k][src]; if (e.o === id && src !== id) add = Math.min(add || 9999, y0 || CW.year(e.t)); else if (src === id && e.o !== id && base && !elsewhere(s, k, id)) base = undefined;
    }
    return base && add ? Math.min(base, add) : base || add;
  };
  var elsewhere = function (s, k, id) { return (CW.PRODUCTION || []).some(function (p) { return p.terr === id && RK[p.k] === k && !(p.bolge && L.at(s, p.bolge)); }); };
  // Kuruluşta tesisin bölgesi yazılır: ürettiği kaynağın bölgesi varsa orası
  L.site = function (s, id, g) { var c = s.countries[id], a = []; if (!c || !g) return null; c.terr.forEach(function (t) { L.regs(t).forEach(function (r) { if (RK[L.reg(r).k] === g && !L.at(s, r)) a.push(r); }); }); if (!a.length) return null; return a.sort(function (x, y) { return T().rg[y][1] - T().rg[x][1]; })[0]; };
  var moveInv = function (s, id, from, to) {
    if (!s.loop) return; var hit = function (i) { return i.id === from && (i.rg ? i.rg === id || L.terr(i.rg) === id && !L.at(s, i.rg) : !L.reg(id) && !L.pieces(s, from).length); };
    (s.loop.inv || []).forEach(function (i) {
      if (i.st === 'gone' || !hit(i)) return;
      if (to !== 'SU') { i.id = to; return; }
      var K = s.econ.sec[i.g === 'oil' ? 'energy' : i.g === 'grain' ? 'agri' : i.g === 'cons' ? 'consumer' : 'heavy'], v = (i.v || 0) * (i.st === 'on' ? 1 : 1 - i.left / Math.max(1, i.months)) * i.q / 1000 / (CW.Economy.RUB_USD || 1); K.K += v; i.st = 'gone'; i.end = s.t; i.why = 'bölge Birliğe geçti; tesis artık Birliğin malı';
    });
    (s.loop.us || []).forEach(function (i) { if (hit(i) && to !== 'USA') i.id = to; });
  };

  // ---------- Bütünleşme ----------
  // Aşamanın hızı ve nedenleri: { v: aylık hız (1 = tuning'deki süre), parts: [[neden, katkı]] }
  L.speed = function (s, id) {
    var e = L.at(s, id), r = L.reg(id), h = T().hiz, P = [], add = function (t, v) { if (Math.abs(v) >= 0.01) P.push([t, v]); }, c = s.countries[e.o], from = e.asil, F = s.countries[from]; add('Zaman', h.taban);
    if (r && r.kid === e.o && (r.tur === 'talep' || r.tur === 'eski')) add('Eski bağ', h.eski);
    var tr = 0; if (e.o === 'SU') tr = s.rel[from] ? s.rel[from].SU.trust : 0; else if (e.o === 'USA') tr = s.rel[from] ? s.rel[from].USA.trust : 0; else if (CW.Ties && F) tr = CW.Ties.trust(s, from, e.o) || 0; add('Halkın yakınlığı', CW.clamp(tr / 100, -1, 1) * h.bag);
    if (e.riza) add('Anlaşmayla geçti', T().hizRiza); if (e.tam) add('Tam ilhakın direnişi', T().hizTam);
    if (F && c && e.o !== 'SU' && (F.gov === 'communist') === (c.gov === 'communist')) add('Benzer yönetim', h.rejim);
    var stab, yat, ref; if (e.o === 'SU') { var q = s.reps[e.rep] || s.reps.R_MOS; stab = CW.clamp(q.sat / 100, 0, 1); yat = CW.clamp((q.invest || 0) * 0.5 + (CW.HomeInv && s.loop ? s.loop.inv.filter(function (i) { return i.r === q.id && i.st !== 'gone' && s.t - i.t < 120; }).length * 0.25 : 0), 0, 1); ref = CW.clamp((q.wealth - 0.5) * 2, -1, 1); }
    else if (e.o === 'USA') { stab = 0.65; yat = 0.6; ref = 0.6; } else { stab = c ? c.stab : 0.3; yat = CW.clamp((c && c.g || 0) / 0.05, 0, 1); ref = c && F && F.pop && F.alive ? CW.clamp((c.gdp / Math.max(0.1, c.pop)) / Math.max(0.05, F.gdp / Math.max(0.1, F.pop)) - 1, -1, 1) : 0; }
    add('Yatırım', yat * h.yat); var n = s.loop ? s.loop.inv.filter(function (i) { return i.rg === id && i.st === 'on'; }).length : 0; if (n) add('Bölgedeki tesisler', Math.min(2, n) * h.tesis);
    add('İstikrar', (stab - h.istOrta) * (stab < h.istOrta ? h.istDus : h.ist)); add('Refah farkı', ref * h.refah);
    return { v: CW.clamp(CW.sum(P, function (x) { return x[1]; }), -1, h.max), parts: P };
  };
  L.eta = function (s, id) { var e = L.at(s, id); if (!e || e.st === 'butun' || e.kol) return null; var v = L.speed(s, id).v; return v <= 0.02 ? Infinity : Math.ceil((1 - (e.pr || 0)) * T().ay[e.st] / v); };
  var react = function (s, id, e) { // tek taraflı ilhak: eski sahip unutmaz, dünya kınar
    var F = e.asil; if (s.countries[F] && s.countries[F].alive && F !== e.o) CW.remember(s, F, e.o, 'annex', -12, L.name(s, id) + ' ilhak edildi'); if (e.o === 'SU') CW.tens(s, 2);
    CW.hist(s, CW.cname(s, e.o) + ' ' + CW.ek(L.name(s, id), 'i') + ' ilhak ettiğini açıkladı; ' + CW.cname(s, F) + ' tanımıyor.', 2, 'world');
  };
  // Rızasız alınmış bölgeyi elde tutmanın SSCB'ye yıllık gideri (milyar ₽, sabit fiyat); işgal ayrıca her ay kayıp verdirir
  L.garrison = function (s) { var g = T().garnizon; return CW.sum(L.list(s), function (x) { if (x.o !== 'SU' || x.st === 'butun' || x.e.riza) return 0; var z = L.size(s, x.id); return (z.p + z.hp) * g[x.st]; }); };
  L.month = function (s) {
    var l = L.init(s), ids = Object.keys(l.r), i, e, id;
    for (i = 0; i < ids.length; i++) {
      id = ids[i]; e = l.r[id]; if (!e || e.st === 'butun' || e.kol) continue; if (!s.countries[e.o] || !s.countries[e.o].alive && e.o !== 'SU') continue;
      if (e.o === 'SU' && e.st === 'isgal' && !e.riza) { var gz = L.size(s, id); s.counters.insCas = (s.counters.insCas || 0) + (gz.p + gz.hp) * T().kayip; }
      var v = L.speed(s, id).v; e.pr = CW.round(CW.clamp((e.pr || 0) + v / T().ay[e.st], 0, 1), 5);
      if (e.pr >= 1) { if (e.st === 'isgal') { L.stage(s, id, 'ilhak'); if (!e.riza) react(s, id, e); } else { var nm = L.name(s, id), ow = e.o; L.stage(s, id, 'butun'); CW.hist(s, nm + ' ' + CW.ek(CW.cname(s, ow), 'e') + ' bütünleşti.', 1, 'world'); if (ow === 'SU') CW.note(s, 'politics', nm + ' bütünleşti', 'Bölge artık tam verim veriyor.', 'politics'); } }
      else if (e.st === 'ilhak' && v < 0 && !e.pr && s.t - e.t > 24 && L.roll(s, 'isyan' + id) < T().isyan) { L.stage(s, id, 'isgal'); var B = s.countries[e.o]; if (B && e.o !== 'SU') B.stab = Math.max(0.05, B.stab - T().isyanStab); CW.hist(s, CW.ek(L.name(s, id), 'de') + ' ayaklanma: ' + CW.ek(CW.cname(s, e.o), 'in') + ' yönetimi yeniden askerî işgale döndü.', 2, 'world'); if (e.o === 'SU') CW.note(s, 'politics', CW.ek(L.name(s, id), 'de') + ' ayaklanma', 'Baskı ve yoksulluk bütünleşmeyi geri aldı; bölge yeniden askerî yönetimde.', 'politics', true); }
    }
    if (l.h) dev(s); if (l.fr.length) frozen(s); if (l.sp.length) reunite(s); if (L.table) L.table(s);
  };

  // ---------- 1953 düzeni ve tarihî devirler (yalnız yeni oyun) ----------
  L.start = function (s) {
    var l = L.init(s); l.h = 1; if (!REG) index();
    Object.keys(REG).forEach(function (id) { var r = REG[id], y = T().y53[id]; if (r.o53 && y && s.terr[r.t] !== r.o53) l.r[id] = { o: r.o53, st: 'butun', kol: 1, from: s.terr[r.t], t: s.t, hp: y[0], hg: y[1] }; });
  };
  // Bağımsız olan sömürgeden, 1953'te ayrı yönetilen bölgeyi eski sahibi elinde tutar (Kuzey Borneo)
  L.keep = function (s, t, owner) { if (!s.land || !s.land.h) return; L.regs(t).forEach(function (id) { var r = L.reg(id); if (r.o53 !== owner || L.at(s, id)) return; var x = L.size(s, id); s.land.r[id] = { o: owner, st: 'butun', kol: 1, from: owner, t: s.t, hp: x.hp, hg: x.hg }; }); };
  var ok = function (s, id) { var c = s.countries[id]; return !!(c && c.alive); };
  var DEV = {
    ITA_R: { to: 'ITA', n: 'Londra anlaşması' }, IND_G: { to: 'IND', n: 'Hint birliklerinin girişi', x: function (s) { CW.remember(s, 'PRT', 'IND', 'war', -25, 'Goa\'nın alınması'); } }, IDN_P: { to: 'IDN', n: 'New York anlaşması' }, MYS_B: { to: 'MYS', n: 'Malezya federasyonu' },
    JPN_O: { to: 'JPN', n: 'Okinava\'nın geri verilmesi', c: function (s) { return CW.orient(s, 'JPN') < 0.25; } }, PAN_K: { to: 'PAN', n: 'Kanal antlaşması', c: function (s) { return s.countries.PAN.gov !== 'communist'; } }, HKG: { to: 'CHN', n: 'kira süresinin bitişi' }
  };
  var dev = function (s) {
    var y = 1953 + (s.t + 2) / 12, D = T().dev, l = s.land;
    Object.keys(D).forEach(function (id) {
      if (y < D[id][0]) return; var e = l.r[id]; if (!e || !e.kol) return; if (L.roll(s, 'dev' + id) >= D[id][1]) return;
      if (id === 'YEM_S') { var c = L.newState(s, { id: 'YMD', name: 'Güney Yemen', region: 'mideast', gov: 'natleft', eco: 0.45, left: 0.45, leader: 'Ulusal Kurtuluş Cephesi', from: 'GBR', mil: 1, su: 25, us: -15 }, ['YEM_S']); if (c) l.sp.push({ a: 'YEM', b: 'YMD', t: s.t }); return; }
      var d = DEV[id]; if (!ok(s, d.to) || s.colonies[L.terr(id)] || s.terr[L.terr(id)] !== d.to || CW.World.atWar(s, d.to) || d.c && !d.c(s)) return; var o = e.o; L.move(s, id, d.to, { why: d.n, st: 'butun' }); if (d.x && ok(s, o)) d.x(s);
      CW.news(s, L.name(s, id) + ' ' + CW.ek(CW.cname(s, d.to), 'e') + ' geçti', null, 1, 'world');
    });
  };

  // ---------- Yeni devlet, bölünme, birleşme ----------
  L.newState = function (s, o, pieces) {
    if (ok(s, o.id)) return null; var P = s.countries[o.parent] || s.countries[o.from] || {}, rel0 = o.rel;
    var c = s.countries[o.id] = { id: o.id, name: o.name, terr: [], region: o.region, gov: o.gov, eco: o.eco, gdp: 0.001, pop: 0.001, mil: o.mil || 1, stab: o.stab || 0.45, suStatus: 'none', leader: o.leader || 'Geçici hükümet', g: 0.03, left: o.left, from: o.from, sov: 0.75, debt: 0, bases: [], flags: { newState: s.t }, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 };
    if (o.parent) { c.flags.splitFrom = o.parent; c.flags.parent = o.parent; }
    s.rel[o.id] = rel0 || { SU: { trust: o.su || 0, econ: 5, mil: 0, threat: 10 }, USA: { trust: o.us || 0, econ: 10, mil: 0, threat: 10 } };
    var p0 = P.pop || 0; pieces.forEach(function (k) { L.move(s, k, o.id, { st: 'butun', quiet: true, why: c.name + ' kuruldu' }); });
    if (o.parent && p0) { var f = CW.clamp(c.pop / p0, 0, 0.8); c.mil = Math.max(o.mil || 1, P.mil * f); P.mil *= 1 - f; }
    if (CW.Leaders) CW.Leaders.ensureProfile(s, c); if (s.orgs.UN) CW.Diplomacy.joinOrg(s, 'UN', o.id, true); if (CW.Region && CW.Region.newState) CW.Region.newState(s, o.id);
    CW.hist(s, c.name + ' ayrı devlet oldu.', 3, 'world'); CW.news(s, c.name + ' ayrı devlet oldu', null, 2, 'world'); s.mapDirty = true; return c;
  };
  // Birinin bütün toprağı ötekine geçer; hesap, ordu ve başka topraktaki bölgeler de
  L.unite = function (s, a, b, why) {
    var A = s.countries[a], B = s.countries[b]; if (!ok(s, a) || !ok(s, b)) return false; var m = B.mil, p = B.pop, q = A.pop; L.pieces(s, b).forEach(function (k) { L.move(s, k, a, { st: 'butun', quiet: true, why: 'birleşme', zor: why === 'savaşla' }); });
    A.mil += m * 0.8; A.stab = CW.clamp((A.stab * q + B.stab * p) / Math.max(0.1, p + q) - 0.05, 0.05, 1); A.left = CW.clamp((A.left * q + B.left * p) / Math.max(0.1, p + q), 0, 1); if (s.land) s.land.sp = s.land.sp.filter(function (x) { return x.b !== b && x.a !== b; });
    CW.hist(s, A.name + ' ile ' + B.name + ' birleşti (' + why + ').', 3, 'world'); CW.news(s, B.name + ' ile ' + A.name + ' birleşti', null, 3, 'world'); return true;
  };
  L.split = function (s, a, b) { return !!(s.land && s.land.sp || []).filter(function (x) { return x.a === a && x.b === b || x.a === b && x.b === a; }).length; };
  // İç savaşta isyancının tutabileceği parça: ülke bölünebilecek kadar büyükse ayrılıkçı bölgesi ya da ana toprak dışındaki toprağı
  L.part = function (s, id) {
    var c = s.countries[id], I = T().ic; if (!c || id === 'USA' || id === 'SU') return null; var A = [];
    c.terr.forEach(function (t) { if (s.colonies[t]) return; if (t !== CW.Military.homeTerr(id) && c.terr.length > 1) A.push([t, 1.2]); L.regs(t).forEach(function (r) { if (!L.at(s, r)) A.push([r, L.reg(r).tur === 'ayrilik' ? 2 : L.reg(r).tur === 'yok' ? 0.5 : 1]); }); });
    A = A.filter(function (x) { var z = L.size(s, x[0]), f = (z.p + z.hp) / Math.max(0.01, c.pop); x[2] = f; return f >= I.bolMin && f <= I.bolMax; }); A.sort(function (x, y) { return y[1] + y[2] - x[1] - x[2]; }); return A.length ? A[0][0] : null;
  };
  // İç savaşın berabere bitişi: bölünme, ortak hükümet ya da donmuş çatışma (rastgele değil, duruma bakar)
  L.civil = function (s, w) {
    var c = s.countries[w.b[0]], r = s.countries[w.insurgent], I = T().ic, pos = CW.Military.position(w); if (!c || !r) return null;
    var back = function (sd) { var v = 0; if (w.suSide === sd) v = Math.max(v, w.suLevel); if (w.usSide === sd) v = Math.max(v, w.usLevel); Object.keys(w.ext || {}).forEach(function (k) { if (w.ext[k].side === sd) v = Math.max(v, w.ext[k].lvl); }); return v; };
    var A = back(1), B = back(-1), part = L.part(s, c.id), nm = c.name;
    if (part && A >= I.dest && B >= I.dest && pos >= I.firm[0] && pos <= I.firm[1] && w.months >= I.ay) {
      var id = c.id + '_2', n = 2; while (s.countries[id]) id = c.id + '_' + (++n); var ad = L.name(s, part) + (r.gov === 'communist' ? ' Halk Cumhuriyeti' : ' Cumhuriyeti');
      var N = L.newState(s, { id: id, name: ad, parent: c.id, from: c.id, region: c.region, gov: r.gov, eco: r.eco, left: r.left, leader: r.leader, mil: r.mil * 0.6, rel: CW.deep(s.rel[r.id]) }, [part]);
      if (N) { L.init(s).sp.push({ a: c.id, b: id, t: s.t }); s.pairs[CW.Diplomacy.pk(c.id, id)] = 70; c.stab = Math.max(c.stab, 0.3); return { k: 'bolunme', b: id, txt: nm + ' bölündü: ' + ad + ' kuruldu. İki tarafın da destekçisi vardı ve kimse ötekini sökemedi.' }; }
    }
    if (A < I.dest && B < I.dest && (w.moraleA + w.moraleB) / 2 <= I.yorgun) {
      c.stab = CW.clamp(c.stab + I.ortakStab, 0.3, 0.9); c.left = CW.clamp((c.left + r.left) / 2, 0, 1); c.eco = CW.clamp((c.eco * 2 + r.eco) / 3, -1, 1); if (c.cp) c.cp.legal = true; c.flags = c.flags || {}; c.flags.ortak = s.t;
      return { k: 'ortak', txt: nm + ' ortak hükümetle barıştı: iki taraf da yorgundu, dışarıdan güçlü destek yoktu.' };
    }
    L.init(s).fr.push({ c: c.id, nm: r.name, gov: r.gov, eco: r.eco, left: r.left, mil: r.mil, leader: r.leader, w: w.name, flip: w.flip ? 1 : 0, goal: w.goal, rel: CW.deep(s.rel[r.id]), t: s.t, ok: 0 });
    return { k: 'donmus', txt: 'Çatışma dondu: ne anlaşma var ne de kazanacak güç. ' + CW.ek(nm, 'de') + ' istikrar bozulursa yeniden alevlenebilir.' };
  };
  // Donmuş çatışma: istikrar uzun süre iyi giderse söner, bozulursa yeniden başlar
  var frozen = function (s) {
    var l = s.land, I = T().ic; if (s.t % 12 !== 5) return;
    l.fr = l.fr.filter(function (f) {
      var c = s.countries[f.c]; if (!c || !c.alive) return false; if (c.stab >= I.donBit) { f.ok++; if (f.ok >= I.donYil) { CW.hist(s, f.w + ': donmuş çatışma kendiliğinden söndü.', 1, 'world'); return false; } return true; }
      if (s.t - f.t < I.donBekle || c.stab > I.donStab || CW.World.atWar(s, f.c) || L.roll(s, 'don' + f.c) >= I.donP) return true;
      var id = (f.flip ? 'MUJ_' : 'REB_') + f.c; if (ok(s, id)) return true;
      s.countries[id] = { id: id, name: f.nm, terr: [], region: c.region, gov: f.gov, eco: f.eco, gdp: 0.5, pop: 0.5, mil: Math.max(2, f.mil), stab: 0.6, suStatus: 'none', leader: f.leader, g: 0, left: f.left, debt: 0, bases: [], flags: {}, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 }; s.rel[id] = f.rel;
      var w = CW.Military.startWar(s, id, f.c, { type: 'civil', terr: c.terr.slice(0, 1), ctrl0: 0.25, name: f.w, insurgent: id }); if (w) { w.goal = f.goal; if (f.flip) w.flip = true; } return false;
    });
  };
  // Bölünmüş iki parça: güven ve benzer yönetim masada, birinin çöküşü ötekine katılmayla biter (savaş yolu Military.endWar'da)
  var reunite = function (s) {
    var l = s.land, I = T().ic; if (s.t % 12 !== 8) return; l.sp = l.sp.filter(function (x) { return ok(s, x.a) && ok(s, x.b); });
    l.sp.slice().forEach(function (x) {
      var A = s.countries[x.a], B = s.countries[x.b]; if (s.t - x.t < I.birBekle || CW.World.atWar(s, x.a) || CW.World.atWar(s, x.b)) return;
      var tr = CW.Ties ? (CW.Ties.trust(s, x.a, x.b) + CW.Ties.trust(s, x.b, x.a)) / 2 : 0, big = A.gdp >= B.gdp ? A : B, sm = big === A ? B : A, same = (A.gov === 'communist') === (B.gov === 'communist'), weak = sm.stab < I.birZayif && big.stab > 0.45;
      if (!(tr >= I.birGuven && same || weak) || L.roll(s, 'bir' + x.b) >= I.birP) return; L.unite(s, big.id, sm.id, weak ? 'küçük parça çöktü' : 'anlaşmayla');
    });
  };
})();
