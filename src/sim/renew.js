// V0.10: süresi dolan anlaşmaların uzatılması (CW.Renew).
// V0.10.1: süresi yaklaşan anlaşmalar tek tek değil, üç ayda bir tek raporda sorulur; askerî ve siyasi yükümlülük içerenler ayrı dosyadadır.
// Rapor yalnız karar gerektiren anlaşma varsa gelir. Rapor açıkken süresi dolan anlaşma için seçili karar ya da bakanlığın önerisi işler (N.settle); sessizce bitmez.
// Anlaşma yeniden imzalanmaz, yerinde uzar: kredi ve teknoloji gibi tek seferlik maddeler yinelenmez, yeni imza ödülü doğmaz.
// "Yardımsız uzat": Sovyet para ve silah yardımı kendi süresinde biter (c.until), öteki maddeler sürer.
// Rastgelelik kullanmaz. İz: t.rn = { t: sorulduğu ay, no: 1 oyuncu bitmesini seçti, last: 1 son kez soruldu }, t.term0 = ilk süre, t.ext = uzatma sayısı.
(function () {
  'use strict';
  var N = CW.Renew = {}, D = CW.Diplomacy, T = function () { return CW.TUNE.renew; };
  // Süreyle yaşayan maddeler; ötekiler (kredi, teknoloji, taviz, statü, üyelik…) bir kez uygulanır
  N.LASTING = { trade: 1, clearing: 1, cultural: 1, aid: 1, mil_aid: 1, nonaggression: 1, security_guarantee: 1, base: 1, port: 1, support: 1, limit_cooperation: 1, neutrality: 1, org_maintain: 1 };
  var HEAVY = { mil_aid: 1, security_guarantee: 1, base: 1, port: 1, support: 1, limit_cooperation: 1, neutrality: 1, org_maintain: 1 };
  N.end = function (t) { return t.start + t.months; };
  N.left = function (s, t) { return N.end(t) - s.t; };
  N.term = function (t) { return CW.clamp(t.term0 || t.months, T().min, T().max); };
  var others = function (t) { return t.parties.filter(function (p) { return p !== 'SU'; }); };
  var pair = function (c) { return c.type + '|' + [c.from, c.to].sort().join('|') + '|' + (c.target || '') + (c.org || ''); };
  var isAid = function (c) { return (c.type === 'aid' || c.type === 'mil_aid') && c.from === 'SU'; };
  // Anlaşmanın kendi süren maddeleri. Uzatılırsa bunların hepsi sürer: bütçe yükü ve "rutin mi" sorusu buna bakar.
  N.own = function (t) { return t.clauses.filter(function (c) { return N.LASTING[c.type] && !c.until && c.live && !c.broken && !c.suspended && c.state !== 'failed'; }); };
  var hasAid = function (t) { return N.own(t).some(isAid); };
  // Bunlardan daha uzun bir anlaşmayla zaten karşılanmayanlar: uzatmanın karşı tarafa kattığı şey
  // lean: Sovyet para ve silah yardımı sayılmaz
  N.clauses = function (s, t, lean) {
    return N.own(t).filter(function (c) {
      if (lean && isAid(c)) return false;
      return !s.treaties.some(function (x) { return x !== t && x.status === 'active' && D.hasSU(x) && (!x.months || N.end(x) > N.end(t)) && x.clauses.some(function (y) { return y.live && !y.broken && !y.until && pair(y) === pair(c) && (y.lvl || 1) >= (c.lvl || 1); }); });
    });
  };
  N.can = function (s, t) { return t.status === 'active' && t.months > 0 && D.hasSU(t) && t.escrow === undefined && N.clauses(s, t).length > 0; };
  // Bakanlığın sormadan uzattığı anlaşma (yetki açıksa): kendi süren maddelerinin tamamı ticaret, takas ve kültür.
  // Yardım başka bir anlaşmayla karşılansa bile buradaki yardım maddesi sürerdi; o yüzden rutin sayılmaz.
  N.routine = function (s, t) { return (!s.fa || !s.fa.pol || s.fa.pol.renew) && N.own(t).every(function (c) { return CW.Orgs.ROUTINE[c.type]; }); };
  // Askerî ya da siyasi yükümlülük
  N.heavy = function (t) { return N.own(t).some(function (c) { return HEAVY[c.type]; }); };
  // Karşı tarafların uzatmaya bakışı. Anlaşma yokmuş gibi değerlendirilir; durum değişmez.
  N.view = function (s, list, extra, lean) {
    var v = Object.assign({}, s), first = list[0], cl = [];
    v.treaties = s.treaties.filter(function (x) { return list.indexOf(x) < 0; });
    list.forEach(function (t) { N.clauses(s, t, lean).forEach(function (c) { var f = D.freshClause(c); delete f.requires; delete f.condition; f.phase = 0; cl.push(f); }); });
    var draft = { parties: first.parties.slice(), clauses: cl.concat(extra ? [extra] : []), months: N.term(first), proposer: 'SU', geo: !!first.geo }, ev = D.evaluate(v, draft), ids = others(first);
    var no = ids.filter(function (p) { return !ev[p] || !ev[p].accept; }), wish = ids.filter(function (p) { var e = ev[p]; return e && e.accept && s.rel[p] && s.rel[p].SU.trust >= T().trust && CW.sum(e.items, function (x) { return x.v; }) > 0; });
    return { ok: !no.length, no: no, by: !no.length && wish[0] || null, ev: ev, draft: draft };
  };
  // Reddeden ülkenin en ağır iki nedeni
  N.why = function (s, V) {
    var p = V.no[0]; if (!p) return ''; var e = V.ev[p] || {}, l = (e.items || []).map(function (x) { return [x.why, x.v]; }).concat(e.mods || []).filter(function (x) { return x[1] < -0.5; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2);
    return CW.cname(s, p) + ' istemiyor' + (l.length ? ': ' + l.map(function (x) { return x[0] + ' (−' + CW.fmt(Math.abs(x[1])) + ')'; }).join('; ') : '');
  };
  // Reddeden tek ülke için, uzatmayı kabul ettirecek ek madde (yoksa null)
  N.sweet = function (s, list, V) {
    var p = V.no.length === 1 && V.no[0], c = p && V.ev[p] && V.ev[p].counter; if (!c) return null;
    c = CW.deep(c); delete c.note; if (!N.view(s, list, c).ok) return null;
    return D.validate(s, { parties: ['SU', p], clauses: [c], months: N.term(list[0]) }) ? null : { p: p, c: c };
  };
  // Süren yardımın yıllık bütçe yükü (milyar ruble)
  N.aid = function (s, list) { return CW.sum(list, function (t) { return CW.sum(N.own(t).filter(isAid), D.clauseCost); }) * s.econ.P; };
  // Cevap gelmezse ne olur: 'full' uzar, 'lean' yardımsız uzar, '' biter. Yardım oyuncuya sorulmadan sürmez.
  // Yalnız karşı tarafın kendisi istiyorsa (V.by) uzar: razı olan herkesle uzayınca müdahalesiz oyunda ticaret anlaşmaları
  // birikiyor (1989'da 20 yerine 67), ABD pazar kaybedip tarih bandının altına iniyordu.
  N.byDefault = function (s, list, V) {
    if (!list.some(hasAid)) return (V || N.view(s, list)).by ? 'full' : '';
    return list.some(function (t) { return N.clauses(s, t, true).length; }) && N.view(s, list, null, true).by ? 'lean' : '';
  };
  N.extend = function (s, t, quiet, lean) {
    if (!N.can(s, t)) return false;
    if (t.term0 === undefined) t.term0 = t.months;
    t.clauses.forEach(function (c) { if (c.live && !c.until && (lean && isAid(c) || c.type === 'tech' && c.executed)) c.until = t.months; }); // teknoloji aktarımı bitti; uzatma yeni masraf doğurmaz
    t.months += N.term(t); t.ext = (t.ext || 0) + 1; delete t.rn;
    t.clauses.forEach(function (c) { var F = c.type === 'neutrality' && s.countries[c.from]; if (F && F.flags.neutralTr === t.id) F.flags.neutralEnd = N.end(t); });
    if (!quiet && !t.secret) CW.hist(s, 'Anlaşma uzatıldı: ' + t.name + ' (' + CW.dateStr(N.end(t)) + ' tarihine kadar).', 1, 'diplomacy');
    return true;
  };

  // ---------- Rapor ----------
  var byId = function (s, id) { return s.treaties.filter(function (t) { return t.id === id; })[0]; };
  var live = function (s, x) { return (x.tids || []).map(function (id) { return byId(s, id); }).filter(function (t) { return t && N.can(s, t) && N.left(s, t) > 0 && !(t.rn && t.rn.no); }); };
  var parts = function (l) { var o = []; l.forEach(function (t) { N.own(t).forEach(function (c) { var n = D.TYPES[c.type].toLocaleLowerCase('tr'); if (o.indexOf(n) < 0) o.push(n); }); }); return o.join(', '); };
  var who = function (s, t) { return others(t).map(function (p) { return CW.cname(s, p); }).join(', '); };
  var uniq = function (l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); };
  var names = function (l) { return uniq(l.map(function (i) { return i.who; })).join(', '); };
  var bn = function (v) { return 'yılda ' + CW.fmt(v, 1) + ' milyar ruble'; };
  // Dosyadaki her anlaşma için: karşı tarafın tutumu, yapılabilecekler ve seçili olan (oyuncu seçmediyse bakanlığın önerisi)
  N.items = function (s, x) {
    return live(s, x).map(function (t) {
      var V = N.view(s, [t]), ha = hasAid(t), L = ha && N.clauses(s, t, true).length ? N.view(s, [t], null, true) : null, sw = V.ok ? null : N.sweet(s, [t], V), def = N.byDefault(s, [t], V) || 'end';
      var can = { full: V.ok, lean: !!(L && L.ok), sweet: !!sw, end: true }, p = (x.pick || {})[t.id];
      return { t: t, end: N.end(t), who: who(s, t), V: V, L: L, sw: sw, hasAid: ha, aid: N.aid(s, [t]), can: can, def: def, sel: p && can[p] ? p : def, why: N.why(s, V) };
    });
  };
  N.ACT = { full: 'uzat', lean: 'yardımsız uzat', sweet: 'ek teklifle uzat', end: 'bitsin' };
  var act = N.act = function (s, i, v) {
    var t = i.t;
    if (v === 'end') { if (i.can.full || i.can.lean || i.can.sweet) t.rn = { t: s.t, no: 1 }; return false; } // karşı taraf istemiyorsa, tutumu değişirse son raporda yeniden sorulur
    if (!i.can[v]) return false;
    if (v === 'sweet' && !D.sign(s, { parties: ['SU', i.sw.p], clauses: [i.sw.c], months: N.term(t), name: t.name + ' — uzatma ek maddesi' }, null, 1).ok) return false;
    return N.extend(s, t, false, v === 'lean');
  };
  // Oyuncunun listede tek bir anlaşma için yaptığı seçim
  N.pick = function (s, decId, tid, v) {
    var d = s.decisions.filter(function (y) { return y.id === decId && y.ev === 'treaty_renew'; })[0], i = d && N.items(s, d.ctx).filter(function (y) { return y.t.id === tid; })[0];
    if (!i) return CW.fail('Bu anlaşma artık dosyada değil');
    if (!N.ACT[v] || !i.can[v]) return CW.fail(i.why || 'Bu seçenek uygulanamaz');
    if (!d.ctx.pick) d.ctx.pick = {}; d.ctx.pick[tid] = v; return CW.ok(i.t.name + ': ' + N.ACT[v]);
  };
  var tally = function (l) { return ['full', 'lean', 'sweet', 'end'].map(function (k) { var n = l.filter(function (i) { return i.sel === k; }).length; return n ? n + ' ' + N.ACT[k] : ''; }).filter(Boolean).join(', '); };
  // Yardımsız uzayan anlaşmalar: yardım hangi ayda biter, yıllık gider ne kadar azalır
  N.leanTxt = function (s, l) {
    var by = {}, tot = 0; l = l.filter(function (i) { return i.hasAid; }); if (!l.length) return '';
    l.forEach(function (i) { (by[i.end] = by[i.end] || []).push(i.who); tot += i.aid; });
    return 'Yardım şu aylarda biter: ' + Object.keys(by).sort(function (a, b) { return a - b; }).map(function (e) { var n = uniq(by[e]); return CW.dateStr(+e) + ' (' + n.slice(0, 5).join(', ') + (n.length > 5 ? ' ve ' + (n.length - 5) + ' ülke' : '') + ')'; }).join(', ') + '. Yıllık gider ' + CW.fmt(tot, tot < 1 ? 2 : 1) + ' milyar ₽ azalır.';
  };
  var defTxt = function (l) { return [['full', 'uzar: '], ['lean', 'yardımsız uzar: '], ['end', 'süresi dolunca biter: ']].map(function (k) { var m = l.filter(function (i) { return i.def === k[0]; }); return m.length ? k[1] + names(m) : ''; }).filter(Boolean).join('; '); };

  CW.Events.DEFS.treaty_renew = { id: 'treaty_renew', cat: 'diplomacy', critical: false, repeat: true, title: 'Süresi dolan anlaşmaların uzatılması', cond: function () { return false; }, p: function () { return 0; },
    titleFn: function (s, x) {
      if (x.tids && x.tids.length > 1) return (x.strat ? 'Stratejik anlaşmalar bitiyor: ' : 'Üç aylık anlaşma raporu: ') + x.tids.length + ' anlaşma';
      var n = CW.cname(s, x.c); return x.by ? n + ' anlaşmayı uzatmak istiyor' : 'Dışişleri: ' + n + ' ile anlaşma bitiyor';
    },
    text: function (s, x) {
      var l = N.items(s, x); if (!l.length) return 'Anlaşma artık yürürlükte değil.';
      if (l.length === 1) {
        var i = l[0], X = s.countries[x.c];
        return (x.by ? 'Gönderen: ' + (X.leader || X.name + ' hükümeti') + '. ' : '') + '"' + i.t.name + '" ' + CW.dateStr(N.end(i.t)) + ' tarihinde bitiyor. Süren maddeler: ' + parts([i.t]) + '. ' +
          (x.by ? X.name + ' işbirliğinin sürmesini istiyor ve uzatma öneriyor.' : i.V.ok ? 'Karşı taraf uzatmaya razı görünüyor. Uzatalım mı?' : i.why + '. Tutumu bitişe kadar düzelirse son kez yeniden sorulur.') +
          ' Cevap vermezseniz ' + { full: 'bakanlık anlaşmayı uzatır.', lean: 'bakanlık anlaşmayı yardımsız uzatır.', end: 'anlaşma süresi dolunca biter.' }[i.def];
      }
      var by = l.filter(function (i) { return i.V.by; }), mild = l.filter(function (i) { return i.V.ok && !i.V.by; }), no = l.filter(function (i) { return !i.V.ok; }), aid = CW.sum(l, function (i) { return i.aid; }), first = l.slice().sort(function (a, b) { return N.end(a.t) - N.end(b.t); })[0];
      return (x.strat ? 'Askerî ya da siyasi yükümlülük içeren ' : 'Süresi yaklaşan ') + l.length + ' anlaşma karar bekliyor; ilki (' + first.who + ') ' + CW.dateStr(N.end(first.t)) + ' tarihinde bitiyor.' +
        (by.length ? ' Uzatmak isteyenler: ' + names(by) + '.' : '') + (mild.length ? ' Razı olanlar: ' + names(mild) + '.' : '') + (no.length ? ' ' + no.slice(0, 3).map(function (i) { return i.why; }).join('. ') + (no.length > 3 ? '. İstemeyen ' + (no.length - 3) + ' anlaşma daha var' : '') + '.' : '') +
        (aid ? ' Bu anlaşmalardaki yardımın yükü ' + bn(aid) + '.' : '') + ' Cevap vermezseniz bakanlığın önerisi uygulanır — ' + defTxt(l) + '.';
    },
    opts: function (s, x) {
      var l = N.items(s, x), each = function (f) { return function (s2) { N.items(s2, x).forEach(function (i) { act(s2, i, typeof f === 'string' ? f : f(i)); }); }; };
      var stop = { t: l.length > 1 ? 'Hepsi süresi dolunca bitsin' : 'Süresi dolunca bitsin', now: 'Söz ihlali sayılmaz.', later: l.length ? 'Şu maddeler sona erer: ' + parts(l.map(function (i) { return i.t; })) + '. Bunların ilişkiye ve ticarete katkısı da biter.' : null, eff: each('end') };
      if (!l.length) return [stop];
      if (l.length === 1) {
        var i = l[0], m = N.term(i.t), cost = i.hasAid ? 'Para ve silah yardımı sürer: ' + bn(i.aid) + '.' : 'Yeni bir ödeme getirmez.';
        var o = [{ t: 'Uzat (' + m + ' ay)', now: 'Süren maddeler aynen devam eder. ' + cost, later: 'Bitişe yakın yeniden sorulur.', ok: function () { return i.can.full ? null : i.why; }, eff: each('full') }];
        if (i.L) o.push({ t: 'Yardımsız uzat (' + m + ' ay)', now: 'Öteki maddeler sürer. ' + N.leanTxt(s, [i]), done: N.leanTxt(s, [i]), later: 'Yardımın ülke üzerindeki etkisi zamanla azalır.', ok: function () { return i.can.lean ? null : N.why(s, i.L); }, eff: each('lean') });
        if (i.sw) o.push({ t: 'Ek teklifle uzat: ' + D.clauseText(s, i.sw.c), now: CW.cname(s, i.sw.p) + ' bu karşılıkla uzatmayı kabul ediyor. ' + cost + D.cuts(s, { clauses: [i.sw.c] }).map(function (k) { return ' ' + D.cutTxt(s, k); }).join(''), later: 'Ek madde ayrı bir anlaşma olarak imzalanır.', eff: each('sweet') });
        return o.concat([stop]);
      }
      var yes = l.filter(function (i) { return i.can.full; }), lv = function (i) { return i.L ? 'lean' : i.hasAid ? 'end' : 'full'; }, lean = l.filter(function (i) { return lv(i) !== 'end' && i.can[lv(i)]; }), aidOnly = l.filter(function (i) { return lv(i) === 'end'; }), picked = l.filter(function (i) { return i.sel === 'lean'; });
      var skip = function (k) { var r = l.filter(function (i) { return k.indexOf(i) < 0; }); return r.length ? ' Uzamayanlar: ' + names(r) + '.' : ''; }, aid = CW.sum(yes, function (i) { return i.aid; }), none = 'Karşı tarafların hiçbiri istemiyor';
      var all = [{ t: 'Hepsini uzat (' + yes.length + ' anlaşma)', now: (aid ? 'Para ve silah yardımı da sürer: ' + bn(aid) + '.' : 'Yeni bir ödeme getirmez.') + skip(yes), later: 'Bitişe yakın yeniden sorulur.', ok: function () { return yes.length ? null : none; }, eff: each('full') }];
      if (l.some(function (i) { return i.hasAid; })) all.push({ t: 'Yardımsız uzat (' + lean.length + ' anlaşma)', now: 'Öteki maddeler sürer. ' + N.leanTxt(s, lean.concat(aidOnly)) + skip(lean), done: N.leanTxt(s, lean.concat(aidOnly)), later: 'Yardımın ülkeler üzerindeki etkisi zamanla azalır.', ok: function () { return lean.length ? null : none; }, eff: each(lv) });
      all.push({ t: 'Listedeki seçimi uygula (' + tally(l) + ')', now: 'Her anlaşma için listedeki seçim uygulanır. Değiştirmediğiniz satırda bakanlığın önerisi geçerlidir: isteyen ülkeyle uzat, yardımı kendiliğinden sürdürme.' + (picked.length ? ' ' + N.leanTxt(s, picked) : ''), done: N.leanTxt(s, picked), later: 'Uzayan anlaşmalar bitişe yakın yeniden sorulur.', eff: each(function (i) { return i.sel; }) });
      return all.concat([stop]);
    },
    defIdx: function (s, x) {
      var l = N.items(s, x); if (!l.length) return 0;
      if (l.length > 1) return l.some(function (i) { return i.hasAid; }) ? 2 : 1;
      return l[0].def === 'full' ? 0 : l[0].def === 'lean' ? 1 : 99;
    }
  };
  var inFile = function (s, t) { return s.decisions.some(function (d) { return d.ev === 'treaty_renew' && (d.ctx.tids || []).indexOf(t.id) >= 0; }); };
  // Rapor cevap beklerken süresi dolan anlaşma: seçili karar (yoksa bakanlığın önerisi) bitişten hemen önce uygulanır
  N.settle = function (s) {
    s.decisions.forEach(function (d) {
      if (d.ev !== 'treaty_renew') return;
      (d.ctx.tids || []).forEach(function (id) {
        var t = byId(s, id); if (!t || t.status !== 'active' || N.left(s, t) !== 0) return;
        var i = N.items(Object.assign({}, s, { t: s.t - 1 }), { tids: [id], pick: d.ctx.pick })[0]; if (!i || i.sel === 'end') return;
        var lt = i.sel === 'lean' ? ' ' + N.leanTxt(s, [i]) : ''; if (act(s, i, i.sel)) CW.note(s, 'diplomacy', 'Cevap beklerken uzatıldı: ' + t.name, 'Süresi dolduğu için bakanlık anlaşma üzerinde önerdiği kararı uyguladı: ' + N.ACT[i.sel] + '.' + lt, 'treaties');
      });
    });
  };
  N.month = function (s) {
    var A = T();
    // Konusu kalmayan dosya (anlaşma bozuldu, feshedildi ya da başka yoldan uzadı) sessizce kapanır
    s.decisions = s.decisions.filter(function (d) { return d.ev !== 'treaty_renew' || live(s, d.ctx).some(function (t) { return t.rn; }); });
    if (s.t % A.every !== 0) return;
    var pool = [[], []], due = [0, 0];
    s.treaties.forEach(function (t) {
      if (t.status !== 'active' || !t.months || !D.hasSU(t) || t.rn && (t.rn.no || t.rn.last)) return;
      var left = N.left(s, t), last = left <= A.every; if (left <= 0 || left > A.group || !N.can(s, t) || N.routine(s, t) || inFile(s, t)) return;
      if (!last && (t.rn || left > Math.floor(t.months / 2))) return; // bir kez soruldu: yalnız son raporda yeniden bakılır · yeni imzalanan kısa anlaşma hemen sorulmaz
      var V = N.view(s, [t]), k = N.heavy(t) ? 1 : 0, ask = V.ok || !!N.sweet(s, [t], V) || hasAid(t) && N.clauses(s, t, true).length > 0 && N.view(s, [t], null, true).ok;
      if (t.rn && !ask) return;
      pool[k].push({ t: t, V: V, ask: ask }); if (ask && left <= A.warn) due[k] = 1; // raporu açan: karar gerektiren ve yakında biten anlaşma
    });
    pool.forEach(function (l, k) {
      if (!due[k]) { // verilecek karar yok: rapor açılmaz; istemeyen ülke bir kez bildirilir
        l.forEach(function (e) { if (e.ask || N.left(s, e.t) > A.warn) return; e.t.rn = { t: s.t }; CW.note(s, 'diplomacy', 'Uzatılamıyor: ' + e.t.name, N.why(s, e.V) + '. Anlaşma ' + CW.dateStr(N.end(e.t)) + ' tarihinde biter; tutum değişirse son raporda sorulur.', 'treaties', k === 1); });
        return;
      }
      l.sort(function (a, b) { return N.end(a.t) - N.end(b.t); });
      l.forEach(function (e) { e.t.rn = { t: s.t }; if (N.left(s, e.t) <= A.every) e.t.rn.last = 1; });
      var f = l[0], x = { c: f.V.by || f.V.no[0] || others(f.t)[0], by: f.V.by ? 1 : 0, tids: l.map(function (e) { return e.t.id; }) }; if (k) x.strat = 1;
      CW.Events.fire(s, 'treaty_renew', x);
      var d = s.decisions[s.decisions.length - 1]; if (d && d.ev === 'treaty_renew') d.deadline = s.t + A.every - 1; // sonraki rapordan önce kapanır
    });
  };
  // Rutin anlaşmalar (Orgs.faMonth çağırır): son ayda, karşı taraf razıysa yerinde uzar. Yeni imza yok.
  N.routineMonth = function (s) {
    var done = [];
    s.treaties.forEach(function (t) {
      if (t.status !== 'active' || !t.months || t.rn && t.rn.no || !D.hasSU(t) || N.left(s, t) !== 1 || !N.can(s, t) || !N.routine(s, t) || inFile(s, t)) return;
      if (N.view(s, [t]).ok) { N.extend(s, t, true); done.push('yenilendi: ' + t.name); } else done.push('karşı taraf yenilemedi: ' + t.name);
    });
    return done;
  };
  // Sona ermiş anlaşmayı masada yeniden önermek için taslak
  N.again = function (s, t) { var c = t.clauses.filter(function (x) { return N.LASTING[x.type] && !x.broken && x.state !== 'failed'; }).map(function (x) { var f = D.freshClause(x); delete f.requires; f.phase = 0; return f; }); return c.length && t.status === 'expired' && D.hasSU(t) && t.parties.every(function (p) { return s.countries[p] && s.countries[p].alive; }) ? { parties: t.parties.slice(), clauses: c, months: N.term(t), name: '' } : null; };
  N.strategic = function (s, x) { return live(s, x).some(N.heavy); };
})();
