// V0.12: geri alma savaşı (CW.Reclaim). Zorla toprak yitiren ülke, güçlenince bölgesini geri isteyebilir.
//  - Kural bütün ülkeler için aynıdır, ülke listesi yoktur. Kimin neyi yitirdiği toprak kaydından okunur (Land.at(s,id).asil), koşullar R.why içindedir.
//  - Savaştan yaklaşık bir yıl önce uyarı haberi gelir. Taraflardan biri ortağımızsa tek dosya açılır: destekle, vazgeçir, karışma.
//  - Savaş Military.startWar ile açılır; bölgeyi Land.front/held verir. Dünyada aynı anda en çok bir geri alma savaşı ya da uyarısı olur.
//  - SSCB'nin ve oyuncunun toprağı için kendiliğinden savaş açılmaz. Zar Land.roll'dür. Okuma işlevleri durumu değiştirmez. Katsayılar CW.TUNE.recl.
// Durum: s.recl = { cur: { a: isteyen, b: elinde tutan, id: bölge, t: uyarı ayı, at: savaş ayı, ans } | null, w: { 'A|B': bu aydan önce denenmez } }
(function () {
  'use strict';
  var R = CW.Reclaim = {}, H = CW.Conseq.h, Dp = CW.Diplomacy, L = CW.Land;
  var T = function () { return CW.TUNE.recl; }, st = function (s) { return s.recl || (s.recl = { cur: null, w: {} }); }, nm = function (s, id) { return CW.cname(s, id); };
  var alive = function (s, id) { return !!(s.countries[id] && s.countries[id].alive && s.rel[id]); }, rank = function (s, id) { return Dp.RANK[s.countries[id].suStatus] || 0; }, tr = function (s, id) { return s.rel[id].SU.trust; };
  var ally = function (s, id) { return rank(s, id) >= 2; };
  // Nükleer silahı olan ülke: saldırılmaz
  R.nuc = function (s, id) { var y = T().nuk[id]; return id === 'SU' || id === 'USA' || !!(((s.countries[id] || {}).flags || {}).nuke) || id === 'CHN' && !!(s.flags.cnai && s.flags.cnai.bomb) || !!y && CW.year(s.t) >= y; };
  // Elinde tutanın arkasında bir büyük güç var mı
  R.guard = function (s, b) {
    var c = s.countries[b], big = ['SU', 'USA'].concat(CW.Region.POWERS); if (c.suGuarantee || rank(s, b) >= 4 || CW.Military.usProtects(s, b) || (c.guar || []).length || (c.bases || []).indexOf('SU') >= 0) return true;
    return Object.values(s.orgs).some(function (o) { return o.active && o.ben && o.ben.defense && o.members.indexOf(b) >= 0 && big.some(function (p) { return o.members.indexOf(p) >= 0; }); });
  };
  R.force = function (s, id) { var c = s.countries[id]; return Math.max(0.5, c.mil * (0.5 + 0.5 * c.stab)); }; // cephedeki ölçüyle aynı (Military.strength)
  // İki ülkenin son savaşının bittiği ya da bölgenin yitirildiği ay
  var since = function (s, a, b, id) { var e = L.at(s, id), m = e ? e.t : -999; s.wars.forEach(function (w) { if (w.type === 'interstate' && (w.a.indexOf(a) >= 0 && w.b.indexOf(b) >= 0 || w.a.indexOf(b) >= 0 && w.b.indexOf(a) >= 0)) m = Math.max(m, w.active ? s.t : w.end || w.start || 0); }); return m; };
  // Geri alma savaşı neden açılamaz (açılabiliyorsa null)
  R.why = function (s, a, b, id) {
    var t = T(), A = s.countries[a], B = s.countries[b], e = L.at(s, id), w; if (a === 'SU' || b === 'SU') return 'SSCB\'nin toprağı';
    if (!e || e.kol || e.riza || e.asil !== a || L.owner(s, id) !== b) return 'bölge zorla yitirilmiş değil'; if (!alive(s, a) || !alive(s, b) || CW.Needs.out(s, a)) return 'taraflardan biri kendi kararını veremiyor';
    if (R.nuc(s, b)) return 'nükleer güce karşı açılmaz'; if (CW.World.atWar(s, a) || CW.World.atWar(s, b)) return 'taraflardan biri savaşta';
    if (s.t - since(s, a, b, id) < t.bekle) return 'son savaş çok yeni'; w = s.recl && s.recl.w[Dp.pk(a, b)]; if (w && s.t < w) return 'yakında vazgeçti'; if (CW.Rivalry.pact(s, a, b)) return 'saldırmazlık anlaşması var';
    if ((s.pairs[Dp.pk(a, b)] || 0) < t.dus) return 'düşmanlık düşük'; if (R.guard(s, b)) return 'büyük güç güvencesi var'; if ((A.ww || 0) > t.ww) return 'savaş yorgunu'; if (A.stab < t.stab) return 'içeride istikrarsız';
    if (R.force(s, a) < R.force(s, b) * t.oran) return 'ordusu yetersiz'; if (!L.front(s, a, b).some(function (x) { return x.id === id && x.k === 'geri'; })) return 'bölgeye ulaşamaz'; return null;
  };
  // Bugün geri isteyebilecekler, en üstün ordu önce
  R.list = function (s) {
    var A = []; L.list(s).forEach(function (x) { var a = x.e.asil; if (!a || a === x.o || R.why(s, a, x.o, x.id)) return; A.push({ a: a, b: x.o, id: x.id, r: R.force(s, a) / R.force(s, x.o) }); });
    return A.sort(function (p, q) { return q.r - p.r || (p.id < q.id ? -1 : 1); });
  };
  R.war = function (s) { return s.wars.filter(function (w) { return w.active && w.recl; })[0] || null; };
  R.on = function (s, a, b) { var c = s.recl && s.recl.cur; return !!c && (c.a === a && c.b === b || c.a === b && c.b === a); };
  var hold = function (s, a, b, n) { st(s).w[Dp.pk(a, b)] = s.t + n; };
  var drop = function (s, txt, n) { var c = s.recl.cur; hold(s, c.a, c.b, n); s.recl.cur = null; s.decisions = s.decisions.filter(function (d) { return d.ev !== 'recl_choice'; }); if (txt) CW.hist(s, txt, 1, 'world'); };
  var when = function (n) { return n <= 1 ? 'önümüzdeki ay' : 'yaklaşık ' + n + ' ay içinde'; };

  // ---------- Dosya ----------
  var live = function (s, x) { var c = s.recl && s.recl.cur; return c && c.a === x.a && c.b === x.b && c.id === x.id ? null : 'Konu kapandı'; };
  H.def({ id: 'recl_choice', cat: 'diplomacy', critical: false, defIdx: 2, title: 'Yitirilen toprak geri isteniyor', titleFn: function (s, x) { return nm(s, x.a) + ' ' + CW.ek(L.name(s, x.id), 'i') + ' geri istiyor'; },
    text: function (s, x) {
      var e = L.at(s, x.id), w = function (id) { return nm(s, id) + ' (' + (rank(s, id) > 0 ? CW.World.statusName(s.countries[id].suStatus).toLocaleLowerCase('tr') : 'ortaklığımız yok') + ', bize güveni ' + CW.fmt(tr(s, id)) + ')'; }, c = s.recl && s.recl.cur;
      return L.name(s, x.id) + (e ? ' ' + CW.year(e.t) + ' yılından beri' : '') + ' ' + CW.ek(nm(s, x.b), 'in') + ' elinde. ' + nm(s, x.a) + ' ordusunu topladı; kimse araya girmezse ' + when(c ? c.at - s.t : T().uyari) + ' savaş açacak. Ordu gücü oranı ' + CW.fmt(R.force(s, x.a) / R.force(s, x.b), 1) + '. Taraflar: ' + w(x.a) + ' ve ' + w(x.b) + '.';
    },
    opts: function (s, x) {
      var t = T(), f = ally(s, x.a) || !ally(s, x.b) ? x.a : x.b, o = f === x.a ? x.b : x.a, F = nm(s, f), A = nm(s, x.a), B = nm(s, x.b), say = CW.Rivalry.aidText(s, f, o);
      return [
        { t: CW.ek(F, 'i') + ' destekle (' + CW.fmt(say.bn, 1) + ' milyar ₽ silah ve malzeme)', now: say.now, later: (f === x.a ? 'Savaş yine açılır; ' + CW.ek(F, 'in') + ' kazanma ihtimali artar. ' : CW.ek(F, 'in') + ' ordusu yeterince güçlenirse ' + A + ' savaştan vazgeçer. ') + say.us, ok: function (z) { return live(z, x) || (tr(z, f) <= CW.TUNE.riv.refuse ? F + ' desteğimizi istemiyor (güven ' + CW.fmt(tr(z, f)) + ')' : null); },
          eff: function (z) { var q = CW.Rivalry.aid(z, f, o); z.recl.cur.ans = 'destek'; CW.hist(z, 'Moskova ' + L.name(z, x.id) + ' anlaşmazlığında ' + CW.ek(nm(z, f), 'i') + ' destekledi' + (q.us ? '; Washington ' + CW.ek(nm(z, o), 'e') + ' yaklaştı.' : '.'), 2, 'diplomacy'); } },
        { t: CW.ek(A, 'i') + ' vazgeçir', now: 'Parasal bedeli yok. ' + A + ': güven zamanla −' + t.vazA + '. ' + B + ': güven zamanla +' + t.vazB + '.', later: 'Savaş açılmaz; ' + A + ' en az ' + CW.fmt(t.bekle / 12) + ' yıl yeniden denemez.', ok: function (z) { return live(z, x) || (tr(z, x.a) < t.dinle ? A + ' bizi dinlemiyor (güven ' + CW.fmt(tr(z, x.a)) + ', en az ' + t.dinle + ' gerekir)' : null); },
          eff: function (z) { H.rem(z, x.a, 'snub', -t.vazA, 'Moskova toprağımızı geri almamızı engelledi'); H.rem(z, x.b, 'aid', t.vazB, 'Moskova savaşı önledi'); drop(z, null, t.bekle); CW.hist(z, 'Moskova ' + CW.ek(nm(z, x.a), 'i') + ' ' + L.name(z, x.id) + ' için savaş açmaktan vazgeçirdi.', 2, 'diplomacy'); } },
        { t: 'Karışma', now: 'Bedeli yok; ikisiyle de ilişkimiz değişmez.', later: 'Savaş açılırsa taraf tutmak yine mümkündür (Savaşlar ekranı).', eff: function (z) { if (z.recl && z.recl.cur && !live(z, x)) z.recl.cur.ans = 'uzak'; } }];
    } });

  // ---------- Aylık ----------
  var warn = function (s, x) {
    var t = T(), at = s.t + t.uyari + Math.floor(L.roll(s, 'gerisure' + x.id) * t.uyariEk), ask = ally(s, x.a) || ally(s, x.b), riv = s.decisions.some(function (d) { return d.ev === 'riv_choice' && d.ctx && Dp.pk(d.ctx.a, d.ctx.b) === Dp.pk(x.a, x.b); });
    if (ask && !riv && CW.Events.busy(s)) return false; // kalabalık yılda dosya açılmaz; konu bekler
    s.recl.cur = { a: x.a, b: x.b, id: x.id, t: s.t, at: at, ans: null }; var y = nm(s, x.a) + ' ' + CW.ek(L.name(s, x.id), 'i') + ' geri istiyor'; CW.hist(s, y + '; ' + CW.ek(nm(s, x.b), 'e') + ' karşı ordusunu topluyor.', 2, 'world'); CW.news(s, y, null, 2, 'world');
    if (ask && !riv) CW.Events.queue(s, 'recl_choice', { a: x.a, b: x.b, id: x.id }); else if (L.cares(s, x.a) || L.cares(s, x.b)) CW.note(s, 'military', y, 'Bölge ' + CW.ek(nm(s, x.b), 'in') + ' elinde. Kimse araya girmezse ' + when(at - s.t) + ' savaş çıkabilir.', 'map:' + x.id); return true;
  };
  var start = function (s) {
    var c = s.recl.cur, no = R.why(s, c.a, c.b, c.id); if (no) return drop(s, nm(s, c.a) + ' ' + L.name(s, c.id) + ' için savaş açmadı: ' + no + '.', T().ara);
    var w = CW.Military.startWar(s, c.a, c.b, { goal: 'border', name: L.name(s, c.id) + ' Savaşı', terr: [c.id], ctrl0: T().ctrl0, noDec: 1 }); s.recl.cur = null; if (!w) return; w.recl = c.id; hold(s, c.a, c.b, T().bekle);
    if (c.ans || L.cares(s, c.a) || L.cares(s, c.b)) CW.note(s, 'military', w.name + ' başladı', nm(s, c.a) + ' ' + CW.ek(nm(s, c.b), 'in') + ' elindeki bölgeyi geri almak için saldırdı.', 'war:' + w.id);
  };
  R.month = function (s) {
    if (s.phase !== 'play' || !s.land) return; var c = s.recl && s.recl.cur, x;
    if (c) { if (L.owner(s, c.id) !== c.b || !alive(s, c.a) || !alive(s, c.b) || CW.World.atWar(s, c.a) || CW.World.atWar(s, c.b)) return drop(s, null, T().ara); if (s.t >= c.at) start(s); return; }
    if (s.t % 3 !== 2 || R.war(s)) return; x = R.list(s).filter(function (y) { return L.roll(s, 'geri' + y.a + y.id) < T().p; })[0]; if (x) { st(s); warn(s, x); }
  };
})();
