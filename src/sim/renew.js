// V0.10: süresi dolan anlaşmaların uzatılması (CW.Renew).
// Bitişten birkaç ay önce dosya gelir: ülke istiyorsa kendisi teklif eder, istemiyorsa Dışişleri nedeniyle birlikte sorar.
// Anlaşma yeniden imzalanmaz, yerinde uzar: kredi ve teknoloji gibi tek seferlik maddeler yinelenmez, yeni imza ödülü doğmaz.
// "Yardımsız uzat": Sovyet para ve silah yardımı kendi süresinde biter (c.until), öteki maddeler sürer.
// Rastgelelik kullanmaz. İz: t.rn = { t: sorulduğu ay, no: 1 oyuncu bitmesini seçti }, t.term0 = ilk süre, t.ext = uzatma sayısı.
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
  // Uzatmada sürecek maddeler: yürürlükte, bozulmamış ve daha uzun bir anlaşmayla zaten karşılanmayan
  // lean: Sovyet para ve silah yardımı sayılmaz
  var isAid = function (c) { return (c.type === 'aid' || c.type === 'mil_aid') && c.from === 'SU'; };
  N.clauses = function (s, t, lean) {
    return t.clauses.filter(function (c) {
      if (!N.LASTING[c.type] || c.until || (lean && isAid(c)) || !c.live || c.broken || c.suspended || c.state === 'failed') return false;
      return !s.treaties.some(function (x) { return x !== t && x.status === 'active' && D.hasSU(x) && (!x.months || N.end(x) > N.end(t)) && x.clauses.some(function (y) { return y.live && !y.broken && pair(y) === pair(c); }); });
    });
  };
  N.can = function (s, t) { return t.status === 'active' && t.months > 0 && D.hasSU(t) && t.escrow === undefined && N.clauses(s, t).length > 0; };
  // Bakanlığın kendiliğinden yenilediği anlaşma (yetki açıksa): süren maddeleri yalnız ticaret, takas ve kültür
  N.routine = function (s, t) { return (!s.fa || !s.fa.pol || s.fa.pol.renew) && N.clauses(s, t).every(function (c) { return CW.Orgs.ROUTINE[c.type]; }); };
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
    var p = V.no[0]; if (!p) return ''; var e = V.ev[p], l = (e.items || []).map(function (x) { return [x.why, x.v]; }).concat(e.mods || []).filter(function (x) { return x[1] < -0.5; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2);
    return CW.cname(s, p) + ' istemiyor' + (l.length ? ': ' + l.map(function (x) { return x[0] + ' (−' + CW.fmt(Math.abs(x[1])) + ')'; }).join('; ') : '');
  };
  // Reddeden tek ülke için, uzatmayı kabul ettirecek ek madde (yoksa null)
  N.sweet = function (s, list, V) {
    var p = V.no.length === 1 && V.no[0], c = p && V.ev[p] && V.ev[p].counter; if (!c) return null;
    c = CW.deep(c); delete c.note; if (!N.view(s, list, c).ok) return null;
    return D.validate(s, { parties: ['SU', p], clauses: [c], months: N.term(list[0]) }) ? null : { p: p, c: c };
  };
  // Süren yardımın yıllık bütçe yükü (milyar ruble)
  N.aid = function (s, list) { return CW.sum(list, function (t) { return CW.sum(N.clauses(s, t).filter(isAid), D.clauseCost); }) * s.econ.P; };
  // Cevap gelmezse ne olur: 'full' uzar, 'lean' yardımsız uzar, '' biter. Yeni para harcaması oyuncuya sorulmadan sürmez.
  N.byDefault = function (s, list, V) { return !N.aid(s, list) ? ((V || N.view(s, list)).ok ? 'full' : '') : N.view(s, list, null, true).ok ? 'lean' : ''; };
  N.extend = function (s, t, quiet, lean) {
    if (!N.can(s, t)) return false;
    if (t.term0 === undefined) t.term0 = t.months;
    t.clauses.forEach(function (c) { if (c.live && !c.until && (lean && isAid(c) || c.type === 'tech' && c.executed)) c.until = t.months; }); // teknoloji aktarımı bitti; uzatma yeni masraf doğurmaz
    t.months += N.term(t); t.ext = (t.ext || 0) + 1; delete t.rn;
    t.clauses.forEach(function (c) { var F = c.type === 'neutrality' && s.countries[c.from]; if (F && F.flags.neutralTr === t.id) F.flags.neutralEnd = N.end(t); });
    if (!quiet && !t.secret) CW.hist(s, 'Anlaşma uzatıldı: ' + t.name + ' (' + CW.dateStr(N.end(t)) + ' tarihine kadar).', 1, 'diplomacy');
    return true;
  };
  var live = function (s, x) { return (x.tids || []).map(function (id) { return s.treaties.filter(function (t) { return t.id === id; })[0]; }).filter(function (t) { return t && N.can(s, t) && N.left(s, t) > 0; }); };
  var names = function (l) { return l.map(function (t) { return '"' + t.name + '"'; }).join(', '); };
  var parts = function (s, l) { var o = []; l.forEach(function (t) { N.clauses(s, t).forEach(function (c) { var n = D.TYPES[c.type].toLocaleLowerCase('tr'); if (o.indexOf(n) < 0) o.push(n); }); }); return o.join(', '); };

  CW.Events.DEFS.treaty_renew = { id: 'treaty_renew', cat: 'diplomacy', critical: false, repeat: true, title: 'Süresi dolan anlaşmanın uzatılması', cond: function () { return false; }, p: function () { return 0; },
    titleFn: function (s, x) { var n = CW.cname(s, x.c); return x.by ? n + ' anlaşmayı uzatmak istiyor' : 'Dışişleri: ' + n + ' ile anlaşma bitiyor'; },
    text: function (s, x) {
      var l = live(s, x); if (!l.length) return 'Anlaşma artık yürürlükte değil.';
      var V = N.view(s, l), X = s.countries[x.c], end = Math.min.apply(null, l.map(N.end)), one = l.length === 1;
      return (x.by ? 'Gönderen: ' + (X.leader || X.name + ' hükümeti') + '. ' : '') + names(l) + (one ? ' ' : ': ilki ') + CW.dateStr(end) + ' tarihinde bitiyor. Süren maddeler: ' + parts(s, l) + '. ' +
        (x.by ? X.name + ' işbirliğinin sürmesini istiyor ve uzatma öneriyor.' : V.ok ? 'Karşı taraf uzatmaya razı görünüyor. Uzatalım mı?' : N.why(s, V) + '. Bitişe kadar ilişkileri düzeltirseniz tutum değişebilir; dosya o zamana kadar açık kalır.') +
        ' Cevap vermezseniz ' + ({ full: 'bakanlık anlaşmayı uzatır.', lean: 'bakanlık anlaşmayı yardımsız uzatır.' }[N.byDefault(s, l, V)] || 'anlaşma süresi dolunca biter.');
    },
    opts: function (s, x) {
      var l = live(s, x), stop = { t: 'Süresi dolunca bitsin', now: 'Söz ihlali sayılmaz.', later: l.length ? 'Şu maddeler sona erer: ' + parts(s, l) + '. Bunların ilişkiye ve ticarete katkısı da biter.' : null, eff: function (s2) { var z = live(s2, x); if (z.length && N.view(s2, z).ok) z.forEach(function (t) { t.rn = { t: s2.t, no: 1 }; }); } }; // karşı taraf istemiyorsa bakanlığın son denemesi açık kalır
      if (!l.length) return [stop];
      var V = N.view(s, l), sw = V.ok ? null : N.sweet(s, l, V), aid = N.aid(s, l), m = N.term(l[0]), cost = aid ? 'Para ve silah yardımı sürer: yılda ' + CW.fmt(aid, 1) + ' milyar ruble.' : 'Yeni bir ödeme getirmez.';
      var o = [{ t: 'Uzat (' + m + ' ay)', now: 'Süren maddeler aynen devam eder. ' + cost, later: 'Bitişe yakın yeniden sorulur.', ok: function (s2) { var z = live(s2, x); if (!z.length) return 'Anlaşma artık yürürlükte değil'; var W = N.view(s2, z); return W.ok ? null : N.why(s2, W); }, eff: function (s2) { live(s2, x).forEach(function (t) { N.extend(s2, t); }); } }];
      if (aid && l.some(function (t) { return N.clauses(s, t, true).length; })) o.push({ t: 'Yardımsız uzat (' + m + ' ay)', now: 'Yılda ' + CW.fmt(aid, 1) + ' milyar rublelik para ve silah yardımı kendi süresinde biter, öteki maddeler sürer.', later: 'Yardımın ülke üzerindeki etkisi zamanla azalır.', ok: function (s2) { var z = live(s2, x); if (!z.length) return 'Anlaşma artık yürürlükte değil'; var W = N.view(s2, z, null, true); return W.ok ? null : N.why(s2, W); }, eff: function (s2) { live(s2, x).forEach(function (t) { if (N.clauses(s2, t, true).length) N.extend(s2, t, false, true); else t.rn = { t: s2.t, no: 1 }; }); } });
      if (sw) o.push({ t: 'Ek teklifle uzat: ' + D.clauseText(s, sw.c), now: CW.cname(s, sw.p) + ' bu karşılıkla uzatmayı kabul ediyor. ' + cost, later: 'Ek madde ayrı bir anlaşma olarak imzalanır.', ok: function (s2) { var z = live(s2, x); return z.length && N.sweet(s2, z, N.view(s2, z)) ? null : 'Karşı taraf bu karşılığı artık yeterli bulmuyor'; },
        eff: function (s2) { var z = live(s2, x); if (!D.sign(s2, { parties: ['SU', sw.p], clauses: [sw.c], months: m, name: z[0].name + ' — uzatma ek maddesi' }, null).ok) return; z.forEach(function (t) { N.extend(s2, t); }); } });
      return o.concat([stop]);
    },
    defIdx: function (s, x) { var l = live(s, x); var k = l.length ? N.byDefault(s, l) : ''; return k === 'full' ? 0 : k === 'lean' ? 1 : 99; }
  };
  N.month = function (s) {
    var A = T(), kept = [];
    // Konusu kalmayan dosya (anlaşma bozuldu, feshedildi ya da başka yoldan uzadı) sessizce kapanır
    s.decisions = s.decisions.filter(function (d) { return d.ev !== 'treaty_renew' || live(s, d.ctx).some(function (t) { return t.rn && !t.rn.no; }); });
    s.treaties.slice().forEach(function (t) {
      if (t.status !== 'active' || !t.months || t.rn || !D.hasSU(t)) return;
      var left = N.left(s, t); if (left <= 0 || left > Math.min(A.warn, Math.max(1, Math.floor(t.months / 2))) || !N.can(s, t)) return;
      var V = N.view(s, [t]);
      if (N.routine(s, t) && V.ok) { // rutin: tamamı rutin olanı süre bitince Orgs.faMonth yeniler; tek seferlik maddesi olan yerinde uzar
        if (left === 1 && !t.clauses.every(function (c) { return CW.Orgs.ROUTINE[c.type]; })) { N.extend(s, t, true); kept.push(t.name); }
        return;
      }
      var key = t.parties.slice().sort().join(), list = s.treaties.filter(function (x) { return x !== t && !x.rn && x.status === 'active' && x.months && x.parties.slice().sort().join() === key && N.left(s, x) > 0 && N.left(s, x) <= A.group && N.can(s, x) && !N.routine(s, x); });
      list.unshift(t); if (list.length > 1) V = N.view(s, list);
      list.forEach(function (x) { x.rn = { t: s.t }; });
      CW.Events.fire(s, 'treaty_renew', { c: V.by || V.no[0] || others(t)[0], by: V.by ? 1 : 0, tids: list.map(function (x) { return x.id; }) });
      var d = s.decisions[s.decisions.length - 1]; if (d && d.ev === 'treaty_renew') d.deadline = Math.min.apply(null, list.map(N.end)) - 1;
    });
    if (kept.length) { var txt = 'uzatıldı: ' + kept.join('; ') + '.'; CW.Influence.faLog(s, txt); CW.note(s, 'diplomacy', 'Dışişleri: rutin anlaşma işlemleri', txt, 'treaties'); }
  };
  // Sona ermiş anlaşmayı masada yeniden önermek için taslak
  N.again = function (s, t) { var c = t.clauses.filter(function (x) { return N.LASTING[x.type] && !x.broken && x.state !== 'failed'; }).map(function (x) { var f = D.freshClause(x); delete f.requires; f.phase = 0; return f; }); return c.length && t.status === 'expired' && D.hasSU(t) && t.parties.every(function (p) { return s.countries[p] && s.countries[p].alive; }) ? { parties: t.parties.slice(), clauses: c, months: N.term(t), name: '' } : null; };
  N.strategic = function (s, x) { return live(s, x).some(function (t) { return N.clauses(s, t).some(function (c) { return HEAVY[c.type]; }); }); };
})();
