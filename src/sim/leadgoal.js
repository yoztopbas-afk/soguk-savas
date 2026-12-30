// V0.12: yeni liderin hedefi (CW.LeadGoal). Her Sovyet lideri tek bir hedefle gelir.
//  - Hedef üç şeyden çıkar: liderin görüşü (reform, hizip), devraldığı en ağır sorun (Heritage.handover) ve yıl. Lider listesi yoktur; puan kalemleri G.score içindedir.
//  - Her türün ilerlemesi oyunun kendi sayısından okunur (val). Bugünkü duruma göre ulaşılabilir bir eşik konur (aim); ulaşılmış ya da imkânsız hedef verilmez.
//  - Tutarsa küçük ve adı yazan bir ödül; tutmazsa ceza yok, yalnız tarihe yazılır. Oyuncu hedefi bir kez değiştirebilir (G.swapWhy, bedeli TUNE.lgoal.bedel).
//  - Oyunun ilk lideri de hedefle başlar ama ödülü yoktur: pasif oyunda hiçbir sayı değişmez.
// Rastgelelik kullanmaz (tohuma bağlı sabit çekiliş). Okuma işlevleri durumu değiştirmez. Katsayılar CW.TUNE.lgoal.
// Durum (s.lgoal): { id: lider, k: tür, a: cumhuriyet ya da proje, v0, v1, t, end, h: hedefte geçen ay, st: 'on' | 'ok' | 'no', why, sw: değiştirildi, first: ödülsüz }. Biten hedef s.leaders[i].hedef içindedir. s.nonoil: petrol dışı ihracatın bir yıllık ortalaması (aylık dalgalanma hedefi tutturmasın diye).
(function () {
  'use strict';
  var G = CW.LeadGoal = {}, T = function () { return CW.TUNE.lgoal; }, pct = function (v) { return '%' + CW.fmt(v * 100); };
  var member = function (r) { return r && r.status === 'member' && !r.econ && !/^R_/.test(r.id); };
  var proj = function (id) { return CW.DATA.projects.filter(function (p) { return p.id === id; })[0]; };
  var lack = function (s, p) { return Object.keys(p.req).reduce(function (m, f) { return Math.min(m, (s.sci.lvl[f] || 0) / p.req[f]); }, 1); };
  // Ağır yük olan savaşlar: kendimiz savaşıyoruz ya da kapsamlı destek veriyoruz. V0.12.1: ateşkes masası savaşı bitirmez; savaş bitince ya da biz çekilince düşer
  var ours = function (s) { return s.wars.filter(function (w) { return w.active && (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0 || (w.suLevel || 0) >= 3); }).length; };
  var nonoil = function (s) { var x = s.econ.trade || {}; return x.exp > 0 ? Math.max(0, x.exp - (x.energyExp || 0)) : null; };
  // Bugünkü büyüme sürerse varılacak yerin biraz ötesi
  var ahead = function (s, v, yrs) { return v * Math.max(T().enAz, Math.pow(1 + CW.clamp(s.econ.growth || 0, 0, T().trend) + T().ek, yrs)); };
  var SPACE = { sputnik: 'İlk uyduyu fırlatmak', manned: 'Uzaya insan göndermek', lunar: 'Ay\'a insan indirmek', station: 'Uzay istasyonu kurmak' };
  // pos: reform ekseninde yeri; fac: sahip çıkan hizipler (ödül ilkine); rows: devir özetindeki karşılığı; yil: öne çıktığı dönem; yrs: süre; an: eşiğe varıldığı ay tutmuş sayılır
  G.KINDS = {
    raf: { pos: 0.3, fac: ['reform', 'appar'], rows: [], yrs: 8, name: function () { return 'Rafları doldurmak'; }, val: function (s) { return 1 - s.econ.shortage; }, need: function (s, v) { return (1 - v) * 3; }, aim: function (s, v) { return v >= 0.88 ? null : Math.min(0.97, v + Math.max(0.06, (1 - v) * 0.5)); }, fmt: function (v) { return 'raflar ' + pct(v) + ' dolu'; } },
    borc: { pos: -0.1, fac: ['techno', 'appar'], rows: ['debt'], yrs: 8, name: function () { return 'İç borcu azaltmak'; }, val: function (s) { return CW.Economy.debtRatio(s); }, need: function (s, v) { return v; }, aim: function (s, v) { return v < 0.25 ? null : v * 0.8; }, fmt: function (v) { return 'iç borç ekonominin ' + CW.ek(pct(v), 'si'); } },
    ihracat: { pos: 0.4, fac: ['techno'], rows: ['dep', 'oil'], yrs: 8, name: function () { return 'Petrol dışı ihracatı artırmak'; }, val: function (s) { return s.nonoil === undefined ? nonoil(s) : s.nonoil; }, need: function (s) { var O = CW.Economy.oilRisk(s); return O ? Math.max(0, O.share - 0.4) * 1.5 : 0; }, aim: function (s, v) { return v > 0 && CW.year(s.t) >= T().ihrYil ? ahead(s, v, 8) : null; }, fmt: function (v) { return 'yılda ' + CW.Loop.usd(v); } },
    cumhuriyet: { pos: -0.1, fac: ['appar'], rows: [], yrs: 8, pick: function (s) { var L = Object.values(s.reps).filter(member).sort(function (a, b) { return a.wealth - b.wealth || (a.id < b.id ? -1 : 1); }); return L.length ? L[0].id : null; }, name: function (s, a) { return CW.ek(s.reps[a] ? s.reps[a].name : a, 'i') + ' kalkındırmak'; }, val: function (s, a) { return member(s.reps[a]) ? s.reps[a].wealth : null; }, need: function (s, v) { return Math.max(0, 0.6 - v) * 2; }, aim: function (s, v) { return v < 0.9 ? v + T().refah : null; }, fmt: function (v) { return 'refah düzeyi ' + CW.fmt(v * 100, 1); } },
    silah: { pos: 0.5, fac: ['reform'], rows: [], yil: [1960, 1990], yrs: 8, an: 1, name: function () { return 'ABD ile silah anlaşması imzalamak'; }, val: function (s) { return s.flags.armsControl || 0; }, need: function (s) { return s.tension / 100; }, aim: function (s, v) { var r = s.rel.USA; return v >= 3 || CW.year(s.t) < 1958 || !r || r.SU.trust < T().abd || ours(s) && s.wars.some(function (w) { return w.active && w.a.concat(w.b).indexOf('SU') >= 0; }) ? null : v + 1; }, fmt: function (v) { return v ? CW.fmt(v) + '. aşama imzalı' : 'anlaşma yok'; } },
    uzay: { pos: 0, fac: ['mil', 'techno'], rows: [], yil: [1955, 1975], yrs: 10, an: 1, pick: function (s) { return Object.keys(SPACE).filter(function (id) { var p = proj(id), R = s.sci.race[p.race]; return s.sci.done.indexOf(id) < 0 && !(R && R.su !== null) && !(p.after && p.after.some(function (q) { return s.sci.done.indexOf(q) < 0; })) && lack(s, p) >= T().bilim; })[0] || null; }, name: function (s, a) { return SPACE[a]; }, val: function (s, a) { if (s.sci.done.indexOf(a) >= 0) return 1; var x = s.sci.active.filter(function (q) { return q.id === a; })[0]; return x ? 0.3 + 0.69 * Math.min(1, x.prog) : 0.3 * lack(s, proj(a)); }, need: function () { return 0.3; }, aim: function () { return 1; }, fmt: function (v) { return v >= 1 ? 'tamamlandı' : 'yolun ' + CW.ek(pct(Math.floor(v * 100) / 100), 'si') + ' geçildi'; } },
    konut: { pos: 0.2, fac: ['appar', 'reform'], rows: [], yil: [1955, 1975], yrs: 8, name: function () { return 'Konut açığını kapatmak'; }, val: function (s) { return CW.Society.quality(s).raw.hous; }, need: function (s) { return CW.clamp(1.2 - CW.Society.quality(s).r.hous, 0, 1); }, aim: function (s, v) { return v > 0 ? ahead(s, v, 8) : null; }, fmt: function (v) { return 'kişi başına konut 1953\'ün ' + CW.fmt(v, 2) + ' katı'; } },
    gelir: { pos: 0, fac: ['techno'], rows: [], yrs: 10, name: function () { return 'Kişi başı geliri yükseltmek'; }, val: function (s) { return CW.Economy.catchNow(s); }, need: function (s) { return CW.clamp(0.04 - (s.econ.growth || 0), 0, 0.04) * 15; }, aim: function (s, v) { var a = Math.ceil((v + 0.04) * 20 - 1e-9) / 20; return a > 1 || a > CW.Economy.ceiling(s) - 0.03 ? null : a; }, fmt: function (v) { return 'ABD düzeyinin ' + CW.ek(pct(v), 'si'); } },
    baris: { pos: 0.4, fac: ['reform'], rows: ['war'], yrs: 6, name: function () { return 'Süren savaşlardan çıkmak'; }, val: ours, need: function (s, v) { return v * 0.3; }, aim: function (s, v) { return v > 0 ? 0 : null; }, fmt: function (v) { return v ? 'taraf olduğumuz ' + CW.fmt(v) + ' savaş' : 'süren savaş yok'; } },
    tesis: { pos: 0, fac: ['techno', 'appar'], rows: ['plant'], yrs: 6, name: function () { return 'Eskiyen tesisleri yenilemek'; }, val: function (s) { return CW.Plant.sum(s).old; }, need: function (s, v) { return v / 20; }, aim: function (s, v) { return v >= 4 ? Math.floor(v / 2) : null; }, fmt: function (v) { return CW.fmt(v) + ' eski tesis'; } },
    // V0.12.1: yürüyen büyük ulusal işin sıradaki aşaması
    is: { pos: 0, fac: ['techno', 'appar'], rows: [], yrs: 6, an: 1, pick: function (s) { return CW.Grand ? CW.Grand.running(s)[0] || null : null; }, name: function (s, a) { return CW.Grand.DEFS[a].name + ' işinde yeni aşama bitirmek'; }, val: function (s, a) { return CW.Grand.lv(s, a); }, need: function () { return 0.4; }, aim: function (s, v) { return v + 1; }, fmt: function (v) { return CW.fmt(v) + ' aşama bitti'; } }
  };
  // Bir türün bugünkü teklifi: { k, a, v0, v1 }; ulaşılmış ya da imkânsızsa null
  G.offer = function (s, k) {
    var K = G.KINDS[k], a = K.pick ? K.pick(s) : null; if (K.pick && !a) return null; var v = K.val(s, a); if (v === null || !isFinite(v)) return null;
    var x = K.aim(s, v, a); return x === null || x === v ? null : { k: k, a: a, v0: CW.round(v, 4), v1: CW.round(x, 4) };
  };
  // Puan kalemleri: görüş, hizip, devralınan en ağır sorun, dönem ve ihtiyaç; küçük pay tohuma bağlıdır
  G.score = function (s, c, o, top) {
    var t = T(), K = G.KINDS[o.k], y = CW.year(s.t), P = [];
    P.push(['görüşüne yakın', t.gorus * CW.clamp(1 - Math.abs((c.reform || 0) - K.pos) / 1.1, 0, 1)]); if (K.fac.indexOf(c.faction) >= 0) P.push([CW.DATA.factions[c.faction].name + ' bunu istiyor', t.hizip]);
    if (top && top.bad >= CW.TUNE.heritage.worry && K.rows.indexOf(top.k) >= 0) P.push(['devraldığı en ağır sorun: ' + top.name.toLocaleLowerCase('tr'), t.agir * (0.5 + top.bad)]);
    if (K.yil && y >= K.yil[0] && y <= K.yil[1]) P.push(['dönemin öne çıkan konusu', t.donem]); P.push(['ülkenin ihtiyacı', t.ihtiyac * CW.clamp(K.need(s, o.v0), 0, 1)]);
    var L = s.leaders[s.leaders.length - 2]; if (L && L.hedef && L.hedef.k === o.k) P.push(['', -t.tekrar]); // yeni lider öncekinin hedefini kolay kolay yinelemez
    P.push(['', t.pay * (CW.hashStr('hedef|' + (s.seed || 0) + '|' + s.leaders.length + '|' + c.id + '|' + o.k) % 1000) / 1000]); return { v: CW.sum(P, function (p) { return p[1]; }), why: P.slice().sort(function (a, b) { return b[1] - a[1]; }).filter(function (p) { return p[0]; })[0][0] };
  };
  G.list = function (s, c) {
    var top = CW.Heritage.handover(s).slice().sort(function (a, b) { return b.bad - a.bad; })[0];
    return Object.keys(G.KINDS).map(function (k) { var o = G.offer(s, k); if (o) { var x = G.score(s, c, o, top); o.p = x.v; o.why = x.why; } return o; }).filter(Boolean).sort(function (a, b) { return b.p - a.p || (a.k < b.k ? -1 : 1); });
  };
  var set = function (s, o, first) { s.lgoal = { id: s.leaderId, k: o.k, a: o.a, v0: o.v0, v1: o.v1, t: s.t, end: s.t + G.KINDS[o.k].yrs * 12, h: 0, st: 'on', why: o.why }; if (first) s.lgoal.first = 1; };
  G.name = function (s, g) { g = g || s.lgoal; return g ? G.KINDS[g.k].name(s, g.a) : ''; };
  // Cümle içinde: özel adla başlamayan hedef küçük harfle yazılır
  var low = function (s, g) { var n = G.name(s, g); return g.k === 'silah' || g.k === 'cumhuriyet' || g.a === 'lunar' ? n : n.charAt(0).toLocaleLowerCase('tr') + n.slice(1); };
  var close = function (s, st) { var g = s.lgoal, L = s.leaders.filter(function (x) { return x.id === g.id; }).pop(); g.st = st; g.done = s.t; if (L) L.hedef = { k: g.k, n: G.name(s, g), st: st, t: s.t }; };
  // Lider değişince (Politics.setLeader): öncekinin yarım kalan hedefi tarihe yazılır, yenisi kendi hedefiyle gelir
  G.start = function (s, first) {
    var c = CW.leader(s), g = s.lgoal, o; if (!c) return; if (g && g.st === 'on' && g.id !== c.id) { close(s, 'no'); CW.hist(s, s.chars[g.id].name + ' hedefini tamamlayamadan ayrıldı: ' + low(s, g) + '.', 1, 'politics'); }
    delete s.lgoal; o = G.list(s, c)[0]; if (!o) return; set(s, o, first); CW.hist(s, CW.ek(c.name, 'in') + ' hedefi: ' + low(s, s.lgoal) + '.', 1, 'politics');
  };
  // Ödül: yazan ve uygulanan aynı yerden
  G.prize = function (s, g) { var t = T(), f = G.KINDS[g.k].fac[0]; return g.first ? null : { power: t.guc, fac: f, app: t.onay, pres: t.itibar, txt: 'liderlik gücü +' + t.guc + ', ' + CW.DATA.factions[f].name + ' onayı +' + t.onay + ', itibar +' + t.itibar }; };
  G.month = function (s) {
    var g = s.lgoal, c = CW.leader(s), K, v, x = nonoil(s); if (x !== null) s.nonoil = CW.round(s.nonoil === undefined ? x : s.nonoil + (x - s.nonoil) / 12, 2); if (s.phase !== 'play' || !c || c.alive === false) return; if (!g || g.id !== s.leaderId) { G.start(s, s.leaders.length === 1); return; }
    if (g.st !== 'on') return; K = G.KINDS[g.k]; v = K.val(s, g.a); var n = G.name(s, g);
    if (v !== null && (g.v1 >= g.v0 ? v >= g.v1 - 1e-9 : v <= g.v1 + 1e-9)) g.h++; else g.h = 0;
    if (g.h >= (K.an ? 1 : T().tut)) {
      var p = G.prize(s, g), m = {}; close(s, 'ok'); if (p) { s.power = Math.min(100, s.power + p.power); m[p.fac] = p.app; CW.Politics.factionShock(s, m); s.culture.prestige += p.pres; }
      CW.hist(s, c.name + ' hedefini tutturdu: ' + low(s, g) + '.', 2, 'politics'); CW.note(s, 'politics', 'Hedef tuttu: ' + n, p ? 'Kazanılan: ' + p.txt + '.' : 'Başlangıç hedefiydi; tarihe yazıldı.', 'politics');
    } else if (v === null || s.t >= g.end) { close(s, 'no'); CW.hist(s, c.name + ' hedefini tutturamadı: ' + low(s, g) + '.', 1, 'politics'); }
  };
  // ---------- Ekran ----------
  G.view = function (s) {
    var g = s.lgoal; if (!g || g.id !== s.leaderId) return null; var K = G.KINDS[g.k], v = K.val(s, g.a), n = G.name(s, g), p = g.st === 'ok' ? 1 : v === null ? 0 : CW.clamp((v - g.v0) / (g.v1 - g.v0), 0, 1) || 0, P = G.prize(s, g); // V0.12: azalması istenen hedefte bölüm eksi sıfır çıkabilir
    return { name: n, st: g.st, p: p, why: g.why, end: g.end, prize: P ? P.txt : null, now: v === null ? '' : K.fmt(v), goal: K.fmt(g.v1),
      line: g.st === 'ok' ? n + ': tuttu (' + CW.dateStr(g.done) + ')' : g.st === 'no' ? n + ': tutmadı (' + CW.dateStr(g.done) + ')' : n + '. Bugün ' + (v === null ? 'ölçülemiyor' : K.fmt(v)) + '; hedef ' + K.fmt(g.v1) + '. Son tarih ' + CW.dateStr(g.end) + '.' };
  };
  G.swapWhy = function (s) { var g = s.lgoal; return !g || g.id !== s.leaderId ? 'Hedef yok' : g.st !== 'on' ? 'Hedef sonuçlandı' : g.sw ? 'Hedef bir kez değiştirilebilir' : s.power < T().bedel + 5 ? 'Liderlik gücü yetersiz (' + CW.fmt(s.power) + ', en az ' + (T().bedel + 5) + ' gerekir)' : null; };
  G.alts = function (s) { var g = s.lgoal, c = CW.leader(s); return !g || !c ? [] : G.list(s, c).filter(function (o) { return o.k !== g.k; }).slice(0, 3); };
  G.swap = function (s, k) {
    var no = G.swapWhy(s), o = no ? null : G.alts(s).filter(function (x) { return x.k === k; })[0], first = s.lgoal && s.lgoal.first; if (no) return CW.fail(no); if (!o) return CW.fail('Bu hedef bugün verilemez');
    o.why = 'sizin seçiminiz'; set(s, o, first); s.lgoal.sw = 1; s.power = Math.max(0, s.power - T().bedel); CW.hist(s, CW.leader(s).name + ' hedefini değiştirdi: ' + low(s, s.lgoal) + '.', 1, 'politics'); return CW.ok('Yeni hedef: ' + G.name(s) + '. Liderlik gücü −' + T().bedel + '.');
  };
})();
