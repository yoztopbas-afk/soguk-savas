// V0.11.4 Parça 2: ülkeler arası toprak. Savaşta elde tutulan bölge (CW.Land.front, held) ve masada devir (grounds, deal).
// Dört kavram ayrıdır: talep (tur 'talep'), eski bağ ('eski'), stratejik ilgi ('ilgi') ve ayrılıkçılık ('ayrilik').
// Talep ve eski bağ masada sebep sayılır; ilgi yalnız savaşta hedef gösterir; ayrılıkçılık sahibinin elini zayıflatır ama kimseye hak vermez.
(function () {
  'use strict';
  var L = CW.Land, T = function () { return CW.TUNE.land; };
  var ok = function (s, id) { var c = s.countries[id]; return !!(c && c.alive); }, sup = function (id) { return id === 'SU' || id === 'USA'; };
  // who ülkesinin bölgeyle bağı: 'talep', 'eski', 'ilgi' ya da null. Vazgeçilen talep ve başlamamış yıl sayılmaz.
  L.tie = function (s, id, who) {
    var r = L.reg(id); if (!r || r.kid !== who || !r.ok || ['talep', 'eski', 'ilgi'].indexOf(r.tur) < 0) return null; if (r.bas && CW.year(s.t) < r.bas) return null;
    if (who === 'SU' && s.flags['claims_' + r.t] === false) return r.tur === 'ilgi' ? 'ilgi' : null; return r.tur;
  };
  L.sep = function (id) { var r = L.reg(id); return !!(r && r.tur === 'ayrilik'); };
  L.touch = function (s, id, who) { var r = L.reg(id), n = r ? (CW.REGN || {})[id] || [] : ((CW.MAPIDX || {})[id] || {}).n || []; return n.some(function (t) { return s.terr[t] === who || L.regs(t).some(function (k) { var e = L.at(s, k); return e && e.o === who; }); }) || !!(r && s.terr[r.t] === who); };

  // ---------- Savaş ----------
  // Saldıranın ülkeden koparabileceği bölgeler ve hangi denetim oranında elinde sayılacağı. Önce kendi yitirdiği, sonra talebi, sonra komşu bölge.
  L.front = function (s, att, def) {
    var W = T().savas, D = s.countries[def], A = [], z = CW.Region && CW.Region.gain(att, def), Z = z && L.ZONE[z] || []; if (!D) return A; var home = CW.Military.homeTerr(def);
    L.pieces(s, def).forEach(function (p) {
      var ids = L.reg(p) ? [p] : L.regs(p).filter(function (r) { return L.owner(s, r) === def; }).concat(p !== home && !s.colonies[p] ? [p] : []); if (s.colonies[p]) return;
      ids.forEach(function (id) {
        var e = L.at(s, id), near = L.touch(s, id, att), tie = L.tie(s, id, att), k = e && !e.kol && e.asil === att ? 'geri' : Z.indexOf(id) >= 0 ? 'talep' : tie === 'talep' || tie === 'eski' ? tie : tie && near ? 'ilgi' : near ? 'komsu' : tie ? 'uzak' : null;
        if (k) A.push({ id: id, k: k, at: W.tut[k] });
      });
    });
    if (A.some(function (x) { return x.k === 'geri'; })) A = A.filter(function (x) { return x.k === 'geri'; }); // önce kendi kaybettiğini geri alır
    return A.sort(function (a, b) { return a.at - b.at || (a.id < b.id ? -1 : 1); }).slice(0, W.enCok);
  };
  L.WHY = { geri: 'eskiden bizimdi', talep: 'talep', eski: 'eski bağ', ilgi: 'stratejik ilgi', komsu: 'sınır komşusu', uzak: 'uzak hedef' };
  // Moral çöküşüyle gelen zafer yalnız yakın hedefleri verir (savas.zafer).
  // Savaşın bugünkü hâliyle tutulan bölgeler. Yapay zekâ yalnız istediği yeri alır; oyuncu komşu bölgeyi de alabilir. Sınır savaşı dışında bölge alınmaz.
  L.held = function (s, w, res) {
    if (w.type !== 'interstate' || w.insurgent || w.goal === 'regime' || w.goal === 'annex') return []; var a = w.a[0], b = w.b[0], by = res === 'B' ? b : a, from = res === 'B' ? a : b, c = res === 'B' ? 1 : Math.max(CW.Military.position(w), res === 'A' ? T().savas.zafer : 0); if (!ok(s, by) || !ok(s, from)) return [];
    var F = L.front(s, by, from).filter(function (x) { return c >= x.at && (res !== 'B' || x.k === 'geri' || x.k === 'talep' || x.k === 'eski') && (by === 'SU' || x.k !== 'komsu' && x.k !== 'uzak'); }); if (res === 'B') F = F.slice(0, 1);
    return F.map(function (x) { return { id: x.id, k: x.k, by: by, from: from }; });
  };
  // Sınır değişikliğine tepki. tam: ülkenin tamamı alındı (en ağır tepki)
  L.shock = function (s, by, from, names, tam) {
    var R = T().tepki, n = CW.cname(s, by), why = tam ? n + ' ' + CW.ek(CW.cname(s, from), 'i') + ' ilhak etti' : n + ' zorla toprak aldı: ' + names.join(', ');
    CW.neighbors(s, from).concat(['USA']).forEach(function (o) { if (o !== by && o !== from && o !== 'SU' && ok(s, o) && s.rel[o]) CW.remember(s, o, by, tam ? 'annex' : 'threat', o === 'USA' ? (tam ? R.abdTam : R.abd) : tam ? R.komsuTam : R.komsu, why); });
    if (ok(s, from)) CW.remember(s, from, by, 'occupation', R.sahip, why); CW.tens(s, tam ? R.gerTam : by === 'SU' || from === 'SU' ? R.ger : 1);
    if (by === 'SU') { s.culture.prestige = Math.max(0, s.culture.prestige - R.itibar); CW.Politics.factionShock(s, { mil: 4, hard: 4, reform: -5 }); }
    if (from === 'SU') { s.power = Math.max(1, s.power - R.guc); s.culture.prestige = Math.max(0, s.culture.prestige - R.itibar); CW.Politics.factionShock(s, { mil: -8, hard: -6 }); var tt = 'Toprak kaybettik: ' + names.join(', '), tx = n + ' savaşta aldığı bölgeyi elinde tutuyor. Geri almanın yolu masa ya da yeni bir savaştır.', N = s.notes.filter(function (x) { return x.t === s.t && x.mv === 'SU|' + by; })[0]; if (N) { N.title = tt; N.text = tx; N.critical = true; } else CW.note(s, 'military', tt, tx, 'military', true); } // V0.12: devir bildirimi varsa ikincisi açılmaz
  };
  // Yapay zekânın savaş hedefi: çok küçük, bölgesiz ve korumasız komşu bütünüyle ilhak edilmek istenebilir; ötekiler sınır savaşıdır
  L.aiGoal = function (s, c, R) {
    var W = T().savas; if (R.pop > c.pop * W.yutPay || c.mil < R.mil * W.yutOrdu || R.suGuarantee || (R.bases || []).length || (R.guar || []).length || s.rel[R.id] && s.rel[R.id].USA.trust > W.yutAbd) return 'border';
    if (L.regs(CW.Military.homeTerr(R.id)).length || Object.values(s.orgs).some(function (o) { return o.active && o.ben && o.ben.defense && o.members.indexOf(R.id) >= 0; })) return 'border';
    return L.roll(s, 'tam' + c.id + R.id) < W.yutP ? 'annex' : 'border';
  };

  // ---------- Masa ----------
  // Sahibin bölgeyi masada verebilmesinin sebepleri. Sebep yoksa hiçbir bedelle vermez.
  L.grounds = function (s, id, to) {
    var o = L.owner(s, id), e = L.at(s, id), c = s.countries[o], G = [], tie = L.tie(s, id, to); if (!c) return G; if (o === to) return e && e.asil !== to && !e.riza ? ['bölge zaten elinde'] : G;
    if (e && !e.kol && e.asil === to) G.push('eski sahibi'); else if (tie === 'talep') G.push('toprak talebi'); else if (tie === 'eski') G.push('eski bağ');
    if (o === 'SU' ? s.satisfaction < 35 && s.econ.reserves < 500 : o === 'USA' ? false : c.stab < T().masa.zayif) G.push('sahibi zayıf düşmüş');
    if (s.wars.some(function (w) { return w.active && w.type === 'interstate' && w.a.indexOf(to) >= 0 && w.b.indexOf(o) >= 0 && CW.Military.position(w) > 0.55 || w.active && w.type === 'interstate' && w.b.indexOf(to) >= 0 && w.a.indexOf(o) >= 0 && CW.Military.position(w) < 0.25; })) G.push('savaşı kaybediyor');
    else if ((c.recon || 0) > 0 && s.wars.some(function (w) { return !w.active && s.t - w.end <= 36 && (w.result === 'A' && w.b[0] === o || w.result === 'B' && w.a[0] === o); })) G.push('savaş kaybetti');
    return G;
  };
  // Masaya konabilir mi: ana toprak, sömürge ve Birlik cumhuriyeti konamaz (sebep metni ya da null)
  L.fixed = function (s, id, o) {
    if (L.reg(id)) return null; if (L.colony(s, id)) return 'Sömürge başka devlete devredilmez; bağımsızlığı ayrı konudur'; if (id === CW.Military.homeTerr(o)) return 'Bir devletin ana toprağı anlaşmayla devredilemez';
    if (o === 'SU' && !L.at(s, id)) return 'Rusya\'nın ana parçaları ve cumhuriyetler anlaşmayla devredilemez; cumhuriyetin ayrılığı Birlik hukukunun konusudur'; return null;
  };
  L.share = function (s, id, k) { var x = L.size(s, id), c = s.countries[k || x.o], g = k === 'SU' || !k && x.o === 'SU' ? s.econ.gdp * 570 / 150 : x.o === 'USA' && !k || k === 'USA' ? s.us.gdp : c ? c.gdp : 1; return { g: (x.g + x.hg) / Math.max(0.1, g), p: (x.p + x.hp) / Math.max(0.1, c ? c.pop : 1), pop: x.p + x.hp, gdp: x.g + x.hg }; };
  // ---------- Anlaşmayla alınan bölgenin geri satışı (V0.12) ----------
  // Defter s.land.bd: bölge → { o: alan, m: karşılığında verdiklerinin değeri (milyon $), k: kendi eski toprağı mı, t }. Kural bütün ülkeler için aynıdır.
  L.bought = function (s, id) { var b = s.land && s.land.bd && s.land.bd[id]; return b && b.o === L.owner(s, id) ? b : null; };
  // Sahibinin bölge için isteyeceği en az karşılık (milyon $)
  L.floor = function (s, id) { var b = L.bought(s, id), G = T().masa.geri; return b ? Math.ceil(b.m * (1 + (b.k ? G.kendi : G.bag)) / 50) * 50 : 0; };
  // from ülkesinin to ülkesine bu maddelerle verdiğinin değeri. siki: yalnız hemen ödenen para ve hemen geçen bölge sayılır
  L.worth = function (s, cls, from, to, siki, months) {
    var G = T().masa.geri, V = G.deger;
    return CW.sum(cls.filter(function (c) { var ortak = c.type === 'trade' || c.type === 'clearing' || c.type === 'cultural'; return c.from === from && c.to === to || !siki && ortak && c.from === to && c.to === from; }), function (c) {
      var a = +c.amt || 0; if (siki && (c.phase || c.requires !== undefined || c.condition)) return 0;
      if (c.type === 'payment') return a; if (c.type === 'territory') { var g = L.size(s, c.terr); return siki ? (g.g + g.hg) * G.bolge * G.pay : Math.max((g.g + g.hg) * G.bolge, L.floor(s, c.terr)); }
      if (siki) return 0; if (c.type === 'aid') return a * Math.min(120, months || 60) / 12; if (c.type === 'credit') return a * V.credit; return (V[c.type] || V.diger) * (c.type === 'trade' ? c.lvl || 1 : 1);
    });
  };
  // Bu taslak, sahibin aldığı bölgelerin en az karşılığını veriyor mu (veriyorsa null, vermiyorsa sebep)
  L.short = function (s, id, xid, to, draft) {
    var land = draft.clauses.filter(function (c) { return c.type === 'territory' && c.from === xid && L.owner(s, c.terr) === xid; }), need = CW.sum(land, function (c) { return L.floor(s, c.terr); }); if (!need) return null;
    var got = L.worth(s, draft.clauses, to, xid, 1) - L.worth(s, draft.clauses.filter(function (c) { return land.indexOf(c) < 0 && ['trade', 'clearing', 'cultural'].indexOf(c.type) < 0; }), xid, to, 0, draft.months); if (got >= need) return null;
    return L.floorTxt(s, id) + ' Bu taslakta net ' + CW.fmt(Math.max(0, got)) + ' milyon $ peşin karşılık var.';
  };
  L.floorTxt = function (s, id) { var b = L.bought(s, id), f = L.floor(s, id); return b && f ? L.name(s, id) + ' için ' + CW.fmt(Math.round(b.m)) + ' milyon $ değerinde karşılık vermişti; ' + (b.k ? 'kendi eski toprağı olduğu için ' : '') + 'en az ' + CW.fmt(f) + ' milyon $ peşin ister.' : ''; };
  // Maddenin xid için değeri: { v, why, paz: sebep var, ağır madde pazarlığa açık }
  L.deal = function (s, cl, xid, draft) {
    var M = T().masa, id = cl.terr, o = L.owner(s, id), e = L.at(s, id), c = s.countries[xid], sh; if (o === undefined) return { v: -99, why: 'Böyle bir bölge yok' };
    if (cl.from === xid) {
      if (id === CW.Military.homeTerr(xid)) return { v: -99, why: 'Ana toprak hiçbir bedelle verilmez' }; var G = L.grounds(s, id, cl.to); if (!G.length) return { v: -60, why: L.name(s, id) + ': vermek için sebep yok (talep, eski bağ, zayıflık ya da savaş yenilgisi gerekir)' };
      if (o === cl.to) { var y = L.share(s, id); return { v: -(M.tani + (c && c.sov || 0.5) * M.egemen), why: CW.ek(L.name(s, id), 'in') + ' kaybını tanımak (' + G.join(', ') + ')', paz: 1 }; }
      var bt = L.bought(s, id), az = bt && draft ? L.short(s, id, xid, cl.to, draft) : null; if (az) return { v: -60, why: az }; // V0.12
      sh = L.share(s, id); var v = (bt && bt.k ? M.geri.zor : 0) + M.taban + sh.g * M.uretim + sh.p * M.nufus + (c && c.sov || 0.5) * M.egemen + (xid === 'USA' ? M.super : 0) + (L.reg(id) && L.reg(id).k ? M.kaynak : 0) - (G.length - 1) * M.sebep - (e && !e.kol && e.asil === cl.to && !bt ? M.asil : 0) - (L.sep(id) ? M.ayri : 0) - (e && e.kol ? M.uzak : 0);
      return { v: -Math.max(6, v), why: CW.ek(L.name(s, id), 'i') + ' vermek: nüfusun %' + CW.fmt(sh.p * 100, 1) + ', üretimin %' + CW.fmt(sh.g * 100, 1) + ' kadarı (' + G.join(', ') + ')' + (bt ? '. ' + L.floorTxt(s, id) : ''), paz: 1 };
    }
    if (o === xid) return { v: M.tani, why: CW.ek(L.name(s, id), 'in') + ' bizim olduğunun tanınması' };
    sh = L.share(s, id, xid); var tie = L.tie(s, id, xid), b = Math.min(M.kazTavan, 4 + sh.g * M.uretim * 0.7) + (e && e.asil === xid ? M.asil : tie === 'talep' ? M.talep : tie === 'eski' ? M.talep * 0.6 : 0); if (!tie && !L.touch(s, id, xid)) b = Math.min(b, 4);
    return { v: b, why: 'Toprak kazancı: ' + L.name(s, id) };
  };
  L.pay = function (s, amt, xid) { var g = xid === 'USA' ? s.us.gdp : (s.countries[xid] || {}).gdp || 1; return Math.min(T().masa.paraTavan, amt / (Math.max(0.5, g) * 1000) * T().masa.para); };
  // Maddenin yürürlüğe girmesi: elindeki bölge tanınır ya da bölge anlaşmayla geçer
  L.cede = function (s, c, t) {
    var id = c.terr, o = L.owner(s, id), nm = L.name(s, id), M = T().masa, e; if (o === c.to) { e = L.at(s, id); if (!e) return false; e.riza = 1; if (e.st === 'isgal') L.stage(s, id, 'ilhak'); CW.hist(s, CW.cname(s, c.from) + ' ' + CW.ek(nm, 'in') + ' ' + CW.ek(CW.cname(s, c.to), 'e') + ' ait olduğunu tanıdı.', 2, 'diplomacy'); return true; }
    if (o !== c.from) return false; var pe = L.at(s, id), back = pe && !pe.kol && pe.asil === c.to, rep = pe && pe.rep || (c.from === 'SU' ? L.host(s, id) : null), eski = s.land.bd && s.land.bd[id], cls = t && t.clauses || [c], buy = function (x) { var z = L.size(s, x.terr); return z.g + z.hg + 1e-6; };
    // Aynı imzayla geçen bölgeler ödenen bedeli büyüklüklerine göre paylaşır; paylar ilk devirde t.bolge'ye yazılır. Aynı bölge elden ele dolaşırken aynı minnet yeniden kazanılmaz (eski)
    if (t && !t.bolge) { t.bolge = {}; [[c.from, c.to], [c.to, c.from]].forEach(function (y) { var B = cls.filter(function (x) { return x.type === 'territory' && x.from === y[0] && x.to === y[1]; }), tum = CW.sum(B, buy), od = L.worth(s, cls, y[1], y[0], 0, t.months); B.forEach(function (x) { t.bolge[x.terr] = CW.round(od * buy(x) / tum, 1); }); }); }
    var kayit = { o: c.to, m: t && t.bolge[id] || 0, t: s.t }; if (back || L.tie(s, id, c.to) === 'talep' || L.tie(s, id, c.to) === 'eski') kayit.k = 1;
    if (!L.move(s, id, c.to, { why: 'anlaşma', st: 'ilhak' })) return false; e = L.at(s, id); if (e) e.riza = 1; (s.land.bd = s.land.bd || {})[id] = kayit;
    if (!eski && (s.rel[c.to] || c.to === 'SU')) CW.remember(s, c.to, c.from, 'renounce', back || L.tie(s, id, c.to) ? 18 : 8, nm + ' anlaşmayla bize geçti');
    if (c.from === 'SU') { CW.Politics.factionShock(s, { mil: -5, hard: -8, reform: 2 }); s.culture.prestige = Math.max(0, s.culture.prestige - M.itibar); var r = s.reps[rep]; if (r && r.status === 'member' && !back) { r.nat = CW.clamp(r.nat + M.cumMil, 0, 100); r.sat = CW.clamp(r.sat - M.cumMem, 0, 100); } } else if (c.to === 'SU') { s.culture.prestige += M.itibar; CW.Politics.factionShock(s, { mil: 2, hard: 3 }); }
    return true;
  };
  // Oyuncunun isteyebileceği bedel önerisi: kabul için gereken en küçük tutar (yoksa null)
  L.price = function (s, id) {
    var D = CW.Diplomacy, o = L.owner(s, id); if (!ok(s, o) || o === 'SU' || o === 'USA') return null; var A = [0, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000].concat([L.floor(s, id)]).sort(function (a, b) { return a - b; }).filter(function (x) { return x <= 5000; }), i, d, r;
    for (i = 0; i < A.length; i++) { d = L.askDraft(s, id, A[i]); r = D.evaluate(s, d)[o]; if (r && r.accept) return A[i]; } return null;
  };
  L.askDraft = function (s, id, amt) { var o = L.owner(s, id), cl = [{ type: 'territory', from: o, to: 'SU', terr: id, phase: 0 }]; if (amt) cl.push({ type: 'payment', from: 'SU', to: o, amt: amt, phase: 0 }); return { parties: ['SU', o], clauses: cl, months: 60, name: L.name(s, id) + ' devir anlaşması' }; };
  // Yabancının bizden istediği bölge: geri isteyen ya da talebi olan ülke, biz zayıfken ya da ilişki iyiyken masaya gelir (Dp.requests)
  L.wants = function (s, c) {
    var A = [], tr = s.rel[c.id] ? s.rel[c.id].SU.trust : -99, K; if (CW.year(s.t) < T().masa.isteYil) return null; K = L.all().filter(function (r) { if (r.kid === c.id && r.tur === 'talep') return true; var e = L.at(s, r.id); return !!e && e.asil === c.id; }); if (!K.length || CW.World.atWar(s, c.id)) return null;
    K.forEach(function (r) { var id = r.id; if (L.owner(s, id) !== 'SU') return; var e = L.at(s, id), G = L.grounds(s, id, c.id); if (e && e.asil === c.id && !e.riza || G.indexOf('toprak talebi') >= 0 && (tr > T().masa.isteGuven || G.length > 1)) A.push(id); });
    return A[0] || null;
  };
  // İki yabancı ülke arasında satış ve takas (yılda bir bakılır; yeni pencere açmaz)
  L.table = function (s) {
    if (s.t % 12 !== 3) return; var M = T().masa, ids = Object.keys(CW.REGN || {}), want = [];
    ids.forEach(function (id) { var r = L.reg(id), o = L.owner(s, id), e = L.at(s, id); if (!ok(s, o) || sup(o) || L.colony(s, id)) return; var k = e && !e.kol && e.asil !== o && !e.riza ? e.asil : L.tie(s, id, r.kid) === 'talep' || L.tie(s, id, r.kid) === 'eski' ? r.kid : null; if (!k || k === o || sup(k) || !ok(s, k) || CW.World.atWar(s, o) || CW.World.atWar(s, k)) return; want.push({ id: id, o: o, k: k }); });
    want.forEach(function (x) {
      if (L.owner(s, x.id) !== x.o || !CW.Ties) return; var tr = CW.Ties.trust(s, x.o, x.k) || 0, y = want.filter(function (q) { return q.o === x.k && q.k === x.o && L.owner(s, q.id) === q.o && !L.bought(s, q.id); })[0], C = s.countries[x.k], F = s.countries[x.o]; if (tr < M.aiGuven) return;
      if (y && !L.bought(s, x.id)) { if (L.roll(s, 'takas' + x.id) < M.aiP) CW.Diplomacy.sign(s, { parties: [x.o, x.k], clauses: [{ type: 'territory', from: x.o, to: x.k, terr: x.id }, { type: 'territory', from: x.k, to: x.o, terr: y.id }], months: 0, name: L.name(s, x.id) + ' ve ' + L.name(s, y.id) + ' takası', proposer: x.k }); return; }
      if (F.stab >= M.zayif && C.gdp < F.gdp || L.roll(s, 'satis' + x.id) >= M.aiP) return; var amt = Math.min(5000, Math.max(50, Math.round(L.size(s, x.id).g * 250 / 50) * 50)); if (L.floor(s, x.id) > 5000) return; amt = Math.max(amt, L.floor(s, x.id)); CW.Diplomacy.sign(s, { parties: [x.o, x.k], clauses: [{ type: 'territory', from: x.o, to: x.k, terr: x.id }, { type: 'payment', from: x.k, to: x.o, amt: amt }], months: 0, name: L.name(s, x.id) + ' satış anlaşması', proposer: x.k });
    });
  };
})();
