// V0.11.5: bölgesel rekabetler (CW.Rivalry). Rakipler Region.AGENDA'dan gelir (Hindistan-Pakistan, Mısır-İsrail, İran-Irak ve benzerleri).
//  - Gerginlik adlandırılmış kalemlerle birikir. Eşiği aşınca ve en az biriyle bağımız varsa oyuncuya tek dosya gelir: birini tut, arabulucu ol ya da uzak dur.
//  - Aynı ikili ancak bir şey değişince yeniden gelir (yönetim, güç dengesi, araya giren savaş, tarafını tuttuğumuz ülkenin durumu); metin o değişikliği ve son kararımızı anar.
//  - Tuttuğumuz tarafın kazancı, ötekinin tepkisi ve Washington'ın karşılığı seçmeden önce yazar. Uzak durmanın bedeli yoktur.
// Rastgelelik kullanmaz (tohuma bağlı sabit çekiliş). Okuma işlevleri durumu değiştirmez. Katsayılar CW.TUNE.riv.
// Durum: s.riv = { t: son dosya ayı, c: { 'A|B': { v: birikim, n: dosya sayısı, t, ans, side, us, sig } } }
(function () {
  'use strict';
  var V = CW.Rivalry = {}, H = CW.Conseq.h, Dp = CW.Diplomacy;
  var T = function () { return CW.TUNE.riv; }, st = function (s) { return s.riv || (s.riv = { t: -999, c: {} }); };
  var nm = function (s, id) { return CW.cname(s, id); }, tr = function (s, id, sp) { return s.rel[id][sp || 'SU'].trust; }, key = function (a, b) { return Dp.pk(a, b); };
  var alive = function (s, id) { return !!(s.countries[id] && s.countries[id].alive && s.rel[id]); };
  var rank = function (s, id) { return Dp.RANK[s.countries[id].suStatus] || 0; };

  // Rakip çiftler: iki yönden biri gündemde yazıyorsa. Bölünmüş ulusların (Kore, Çin, Vietnam) birleşme sorunu ayrı işler; bloğumuzun içindekiler blok krizlerinde
  var _p = null;
  V.pairs = function (s) {
    if (!_p) { var o = {}; Object.keys(CW.Region.AGENDA).forEach(function (a) { var r = CW.Region.AGENDA[a].r || {}; Object.keys(r).forEach(function (b) { var k = key(a, b); o[k] = Math.max(o[k] || 0, r[b]); }); }); _p = Object.keys(o).filter(function (k) { return o[k] < T().nation; }).sort(); }
    return _p.filter(function (k) { var p = k.split('|'); return alive(s, p[0]) && alive(s, p[1]) && !CW.Needs.out(s, p[0]) && !CW.Needs.out(s, p[1]); });
  };
  V.war = function (s, a, b) { return s.wars.some(function (w) { return w.active && (w.a.indexOf(a) >= 0 && w.b.indexOf(b) >= 0 || w.a.indexOf(b) >= 0 && w.b.indexOf(a) >= 0); }); };
  var lastWar = function (s, a, b, since) { return s.wars.some(function (w) { return w.type !== 'civil' && (w.start === undefined ? 0 : w.start) >= since && (w.a.indexOf(a) >= 0 && w.b.indexOf(b) >= 0 || w.a.indexOf(b) >= 0 && w.b.indexOf(a) >= 0); }); };
  V.pact = function (s, a, b) { return s.treaties.some(function (t) { return t.status === 'active' && t.parties.indexOf(a) >= 0 && t.parties.indexOf(b) >= 0 && t.clauses.some(function (c) { return c.type === 'nonaggression' && c.live !== false && !c.broken; }); }); };
  // Askerî denge: güçlü olanın payı (0,5 eşit)
  var bal = function (s, a, b) { var x = Math.max(1, s.countries[a].mil), y = Math.max(1, s.countries[b].mil); return x / (x + y); };
  var sig = function (s, a, b) { var A = s.countries[a], B = s.countries[b]; return { ga: A.gov, gb: B.gov, sa: A.suStatus, sb: B.suStatus, bal: CW.round(bal(s, a, b), 2) }; };

  // ---------- Gerginliği artıran ve azaltan kalemler (üç aylık) ----------
  V.parts = function (s, a, b) {
    var t = T(), A = s.countries[a], B = s.countries[b], L = [], add = function (x, v) { if (Math.abs(v) >= 0.05) L.push([x, CW.round(v, 2)]); }, h = s.pairs[key(a, b)] || 0, r = bal(s, a, b), z = CW.Region.zone(a, b) || CW.Region.zone(b, a);
    add('eski düşmanlık', (h - t.from) * t.old); if (z) add(z + ' anlaşmazlığı', t.zone);
    [A, B].forEach(function (c) { if (c.gov === 'military') add(CW.ek(c.name, 'de') + ' askerî yönetim', t.mil); });
    if (r > 0.4 && r < 0.6) add('birbirine yakın ordular', t.even);
    var u = tr(s, a, 'USA') - tr(s, a) - tr(s, b, 'USA') + tr(s, b); if (Math.abs(u) > 60) add('biri Moskova\'ya, öteki Washington\'a yakın', t.camps);
    if (V.pact(s, a, b)) add('aralarındaki saldırmazlık anlaşması', -t.pact); var g = CW.Ties ? (CW.Ties.trust(s, a, b) + CW.Ties.trust(s, b, a)) / 2 : 0; if (g > 0) add('aralarındaki güven', -g * 0.05);
    return L;
  };
  V.rate = function (s, a, b) { return (s.pairs[key(a, b)] || 0) < T().from ? -2 : CW.sum(V.parts(s, a, b), function (p) { return p[1]; }); };
  // Bizi ilgilendirir mi: biriyle ortaklığımız ya da ikisiyle de iyi ilişkimiz var
  V.stake = function (s, a, b) { return Math.max(rank(s, a), rank(s, b)) >= 1 || tr(s, a) >= T().know && tr(s, b) >= T().know; };
  // Son dosyadan bu yana ne değişti: { k, x } ya da null
  V.changed = function (s, a, b) {
    var r = s.riv && s.riv.c[key(a, b)]; if (!r || !r.n) return { k: 'ilk' }; var o = r.sig, n = sig(s, a, b); if (!o) return { k: 'ilk' };
    if (lastWar(s, a, b, r.t)) return { k: 'savas' };
    if (o.ga !== n.ga || o.gb !== n.gb) return { k: 'yonetim', x: o.ga !== n.ga ? a : b };
    if (Math.abs(o.bal - n.bal) >= T().shift) return { k: 'denge', x: n.bal > o.bal ? a : b };
    if (o.sa !== n.sa || o.sb !== n.sb) return { k: 'saf', x: o.sa !== n.sa ? a : b };
    return null;
  };

  // ---------- Etkiler (seçmeden önce yazılır) ----------
  // f: tutulan taraf, o: öteki. ABD yalnız arasının kötü olmadığı ve komünist olmayan tarafa yaklaşır
  V.plan = function (s, f, o) {
    var t = T(), F = s.countries[f], O = s.countries[o], bn = CW.round(CW.clamp(F.gdp * t.aidK, t.aidMin, t.aidMax) * s.econ.P, 1), us = O.gov !== 'communist' && tr(s, o, 'USA') > t.usMin, close = rank(s, o) >= 1;
    return { bn: bn, gain: t.gain, loss: t.loss + (close ? t.lossClose : 0), mil: t.arm, us: us ? t.us : 0, usF: tr(s, f, 'USA') > 0 ? t.us : 0, close: close };
  };
  V.odds = function (s, a, b) {
    var t = T(), r = s.riv && s.riv.c[key(a, b)], x = t.med + (tr(s, a) + tr(s, b)) * t.medTr - Math.max(0, (s.pairs[key(a, b)] || 0) - 40) * t.medH + CW.clamp((s.culture.prestige - 50) * 0.002, -0.1, 0.1);
    if (r && r.side) x -= t.medSide; return CW.clamp(x, 0.05, 0.9);
  };
  var roll = function (s, a, b) { return (CW.hashStr('rekabet|' + s.seed + '|' + a + b + '|' + s.t) >>> 0) % 1000 / 1000; };
  var put = function (s, x, ans, side, us, txt) {
    var k = key(x.a, x.b), r = st(s).c[k] || (st(s).c[k] = { v: 0, n: 0 }); r.ans = ans; r.side = side || null; r.us = us || null; r.y = CW.year(s.t); r.sig = sig(s, x.a, x.b); s.riv.t = s.t; s.mapDirty = true;
    CW.hist(s, txt, 2, 'diplomacy'); CW.note(s, 'diplomacy', nm(s, x.a) + ' ile ' + nm(s, x.b) + ': kararımız uygulandı', txt, 'country:' + (side || x.a));
  };
  var bump = function (s, a, b, d) { var k = key(a, b); s.pairs[k] = CW.clamp((s.pairs[k] || 0) + d, 0, 100); };
  var gone = function (s, x) { return !alive(s, x.a) || !alive(s, x.b) ? 'Taraflardan biri artık yok' : V.war(s, x.a, x.b) ? 'İki ülke artık savaşta; savaş dosyasından karar verilir' : null; };
  // Bir tarafa silah ve malzeme vermenin yazısı ve uygulaması (geri alma dosyası da kullanır: reclaim.js)
  V.aidText = function (s, f, o) {
    var p = V.plan(s, f, o), F = nm(s, f), O = nm(s, o);
    return { bn: p.bn, now: 'Tek seferlik gider ' + CW.fmt(p.bn, 1) + ' milyar ₽. ' + F + ': güven zamanla +' + p.gain + ', ordusu %' + CW.fmt(p.mil * 100) + ' güçlenir. ' + O + ': güven zamanla −' + p.loss + (p.close ? ' (ortağımız olduğu için daha ağır)' : '') + '.', us: p.us ? 'Washington ' + CW.ek(O, 'e') + ' yaklaşır (araları +' + p.us + '). ' : 'Washington\'ın ' + CW.ek(O, 'e') + ' yaklaşması beklenmez. ' };
  };
  V.aid = function (s, f, o) {
    var q = V.plan(s, f, o), F = nm(s, f), O = nm(s, o); s.flags.festivalCost = (s.flags.festivalCost || 0) + q.bn / 2; H.rem(s, f, 'aid', q.gain, 'Moskova ' + CW.ek(O, 'e') + ' karşı yanımızda durdu'); H.rem(s, o, 'snub', -q.loss, 'Moskova rakibimiz ' + CW.ek(F, 'i') + ' tuttu');
    s.countries[f].mil *= 1 + q.mil; if (q.us) s.rel[o].USA.trust = CW.clamp(tr(s, o, 'USA') + q.us, -100, 100); return q;
  };
  var back = function (s, x, f, o) {
    var p = V.aidText(s, f, o), F = nm(s, f), O = nm(s, o);
    return { t: CW.ek(F, 'i') + ' tut (' + CW.fmt(p.bn, 1) + ' milyar ₽ silah ve malzeme)', ok: function (s2) { return gone(s2, x) || (tr(s2, f) <= T().refuse ? F + ' desteğimizi istemiyor (güven ' + CW.fmt(tr(s2, f)) + ')' : null); },
      now: p.now,
      later: p.us + 'İki ülke arasındaki gerginlik +' + T().heat + '; sonraki arabuluculuğumuz zorlaşır.', eff: function (s2) {
        var q = V.aid(s2, f, o); bump(s2, f, o, T().heat);
        put(s2, x, 'tut', f, q.us ? o : null, 'Moskova ' + CW.ek(O, 'e') + ' karşı ' + CW.ek(F, 'i') + ' tuttu.' + (q.us ? ' Washington ' + CW.ek(O, 'e') + ' yaklaştı.' : ''));
      } };
  };
  var CAUSE = { savas: function () { return 'Aralarındaki savaş anlaşmazlığı çözmedi.'; }, yonetim: function (s, x) { return CW.ek(nm(s, x), 'deki') + ' yeni yönetim eski düzeni tanımıyor.'; }, denge: function (s, x) { return 'Güç dengesi ' + nm(s, x) + ' lehine kaydı; öteki taraf geç kalmaktan korkuyor.'; }, saf: function (s, x) { return CW.ek(nm(s, x), 'in') + ' Moskova ile ilişkisi değişti; rakibi hesabını yeniden yapıyor.'; } };
  var PAST = { tut: function (s, r) { return r.y + ' yılında ' + CW.ek(nm(s, r.side), 'i') + ' tutmuştuk' + (r.us ? '; o günden beri ' + nm(s, r.us) + ' Washington\'a daha yakın.' : '.'); }, baris: function (s, r) { return r.y + ' yılında kurduğumuz uzlaşma aşındı.'; }, bos: function (s, r) { return r.y + ' yılındaki arabuluculuğumuz sonuç vermemişti.'; }, uzak: function (s, r) { return r.y + ' yılında uzak durmuştuk; iki taraf da bu kez cevap bekliyor.'; } };
  H.def({ id: 'riv_choice', cat: 'diplomacy', critical: false, defIdx: 3, title: 'Bölgesel rekabet tırmanıyor', titleFn: function (s, x) { return nm(s, x.a) + ' ile ' + nm(s, x.b) + (x.n > 1 ? ': gerginlik geri döndü' : ' arasında gerginlik'); },
    text: function (s, x) {
      var P = V.parts(s, x.a, x.b).filter(function (p) { return p[1] > 0; }).sort(function (p, q) { return q[1] - p[1]; }).slice(0, 3).map(function (p) { return p[0]; }), r = s.riv && s.riv.c[key(x.a, x.b)], w = function (id) { return nm(s, id) + ' (' + (rank(s, id) > 0 ? CW.World.statusName(s.countries[id].suStatus).toLocaleLowerCase('tr') : 'ortaklığımız yok') + ', bize güveni ' + CW.fmt(tr(s, id)) + ', ABD\'ye ' + CW.fmt(tr(s, id, 'USA')) + ')'; };
      return (CAUSE[x.why] ? CAUSE[x.why](s, x.who) + ' ' : '') + (r && r.ans && PAST[r.ans] ? PAST[r.ans](s, r) + ' ' : '') + 'Gerginliğin kaynağı: ' + P.join(', ') + '. Taraflar: ' + w(x.a) + ' ve ' + w(x.b) + '. İkisi de Moskova\'nın nerede duracağını soruyor.';
    },
    opts: function (s, x) {
      var p = V.odds(s, x.a, x.b), t = T();
      return [back(s, x, x.a, x.b), back(s, x, x.b, x.a),
        { t: 'Arabulucu ol', ok: function (s2) { return gone(s2, x) || (Math.min(tr(s2, x.a), tr(s2, x.b)) < 0 ? 'İki taraf da bize güvenmeli; ' + nm(s2, tr(s2, x.a) < tr(s2, x.b) ? x.a : x.b) + ' güvenmiyor' : null); }, now: 'Başarı ihtimali %' + CW.fmt(p * 100) + '. Parasal bedeli yok.', later: 'Başarırsa: saldırmazlık anlaşması, gerginlik −' + t.calm + ', ikisiyle de güven zamanla +' + t.medGain + ', itibar +' + t.medPres + '. Başaramazsa: itibar −1, rekabet sürer.', eff: function (s2) {
          var ok = roll(s2, x.a, x.b) < V.odds(s2, x.a, x.b);
          if (!ok) { s2.culture.prestige -= 1; put(s2, x, 'bos', null, null, 'Moskova\'nın ' + nm(s2, x.a) + ' ile ' + nm(s2, x.b) + ' arasındaki arabuluculuğu sonuç vermedi.'); return; }
          bump(s2, x.a, x.b, -t.calm); s2.culture.prestige += t.medPres; [x.a, x.b].forEach(function (id) { H.rem(s2, id, 'treaty', t.medGain, 'Moskova bölgede uzlaşma sağladı'); });
          if (!V.pact(s2, x.a, x.b)) Dp.sign(s2, { parties: [x.a, x.b], clauses: [{ type: 'nonaggression', from: x.a, to: x.b }], months: 120, proposer: x.a });
          put(s2, x, 'baris', null, null, 'Moskova\'nın arabuluculuğuyla ' + nm(s2, x.a) + ' ve ' + nm(s2, x.b) + ' uzlaştı.');
        } },
        { t: 'Uzak dur', now: 'Bedeli yok; ikisiyle de ilişkimiz değişmez.', later: 'Rekabet kendi seyrinde sürer. Bir şey değişirse yeniden sorulur.', eff: function (s2) { put(s2, x, 'uzak', null, null, 'Moskova ' + nm(s2, x.a) + ' ile ' + nm(s2, x.b) + ' arasındaki gerginlikte taraf tutmadı.'); } }];
    } });

  // ---------- Üç ayda bir ----------
  V.month = function (s) {
    if (s.t % 3 !== 1) return; var fresh = !s.riv, R = st(s), t = T(), best = null, open = s.decisions.some(function (d) { return d.ev === 'riv_choice'; });
    V.pairs(s).forEach(function (k) {
      var p = k.split('|'), r = R.c[k], x = V.rate(s, p[0], p[1]); if (V.war(s, p[0], p[1])) { if (r) r.v = 0; return; }
      if (!r) { if (x <= 0) return; r = R.c[k] = { v: s.t > 120 && fresh ? CW.round(CW.clamp(x * 8, 0, t.old0), 2) : 0, n: 0 }; } // eski kayıt: yıllanmış rekabet sıfırdan başlamaz
      r.v = CW.round(CW.clamp(r.v + x, 0, t.go * 1.5), 2); if (r.v >= t.go && V.stake(s, p[0], p[1]) && (!r.n || s.t - r.t >= t.again) && V.changed(s, p[0], p[1]) && !(CW.Reclaim && CW.Reclaim.on(s, p[0], p[1])) && (!best || r.v > best.r.v)) best = { p: p, r: r };
    });
    if (!best || open || s.t - R.t < t.rest || CW.Events.busy(s)) return;
    var c = V.changed(s, best.p[0], best.p[1]); best.r.v = 0; best.r.n++; best.r.t = s.t; R.t = s.t; CW.Events.queue(s, 'riv_choice', { a: best.p[0], b: best.p[1], n: best.r.n, why: c.k, who: c.x }); if (s.flags.winY) s.flags.winY.n += t.weight; // bu yıl acil olmayan öteki dosyalar daha erken bekler
  };
  // Ülke ekranı: en gergin rekabet, tek satır (yoksa null)
  V.line = function (s, id) {
    var L = V.pairs(s).filter(function (k) { return k.split('|').indexOf(id) >= 0 && (s.pairs[k] || 0) >= T().from + 10; }).sort(function (a, b) { return s.pairs[b] - s.pairs[a]; }); if (!L.length) return null;
    var p = L[0].split('|'), o = p[0] === id ? p[1] : p[0], r = s.riv && s.riv.c[L[0]]; return 'Rakibi: ' + nm(s, o) + ', gerginlik ' + CW.fmt(s.pairs[L[0]]) + (r && r.ans && PAST[r.ans] ? '. ' + PAST[r.ans](s, r) : '.');
  };

  // İç savaşta geride kalan taraf: verilen silah ona daha çok yarar, cephe dengelenince fark kalkar
  V.losing = function (w, side) { if (w.type !== 'civil') return false; var p = CW.Military.position(w); return (side > 0 ? p : 1 - p) < T().loseAt; };

  // ---------- İç savaşta silah veren rakipler ve güçlü ortaklar (Region.ext) ----------
  V.arms = function (s, w) {
    var o = {}, A = [], gov = w.b[0]; if (w.type !== 'civil' || !alive(s, gov)) return o; var t = T();
    CW.Ties.rivalsOf(s, gov, t.armFrom).forEach(function (r) { o[r.id] = { side: 1, v: r.h / 30 + t.armAdd }; }); // hükûmetin rakibi isyancıya
    Object.keys(w.ext || {}).forEach(function (id) { if (w.ext[id].side === 1 && w.ext[id].lvl >= 2) A.push(id); });
    A.forEach(function (id) { CW.Ties.rivalsOf(s, id, t.armFrom).forEach(function (r) { if (r.id !== gov && !o[r.id]) o[r.id] = { side: -1, v: r.h / 30 }; }); }); // isyancıyı silahlandıranın rakibi hükûmete
    if (CW.Partner) Object.keys(s.countries).forEach(function (id) { if (id !== gov && !o[id] && CW.Partner.is(s, id) && CW.Partner.size(s, id).z >= CW.TUNE.prt.from) o[id] = { side: 0, v: 0 }; }); // güçlü ortak: tarafını Region.ext ölçüsü seçer
    delete o.SU; delete o.USA; return o;
  };
})();
