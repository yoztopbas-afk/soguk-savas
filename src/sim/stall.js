// V0.11.4: durgunluk dosyası (CW.Stall). Ekonomi üç yıl büyümezse bakan tek bir dosya getirir.
// - Nedenler listeden değil hesaptan sıralanır: Economy.brakes kalemleri tek tek kapatılıp ekonomi üç yıl ileri çalıştırılır; üç yılın toplam üretimindeki fark, o nedenin götürdüğüdür.
// - İlgili yasa da denenerek bulunur: her yasanın bir sonraki düzeyi beş yıl çalıştırılır; nedeni en çok azaltan ve üretimi artıran yasa önerilir.
// - En ağır nedeni bir yasa azaltıyorsa sorun ekonomik sistemdedir: yatırım önerilmez.
// Hesap kopyada yapılır; oyunun durumuna ve rastgeleliğine dokunmaz. Katsayılar CW.TUNE.stall.
(function () {
  'use strict';
  var G = CW.Stall = {}, T = function () { return CW.TUNE.stall; };
  var avg = function (s, a, b) { var L = (s.stats || []).filter(function (x) { return x.t > a && x.t <= b && x.gdp > 0; }); return L.length >= 3 ? CW.sum(L, function (x) { return x.gdp; }) / L.length : null; };
  // Son yılın ortalaması ile üç yıl öncesinin yıl ortalaması (tek kötü hasat durgunluk sayılmaz)
  G.look = function (s) {
    var y = T().years * 12, t = s.stats && s.stats.length ? s.stats[s.stats.length - 1].t : 0, a = avg(s, t - y - 12, t - y), b = avg(s, t - 12, t);
    return a && b ? { was: a, now: b, g: b / a - 1 } : null;
  };
  G.on = function (s) { var x = G.look(s); return !!x && x.g <= T().flat; };
  G.recent = function (s) { return s.flags.stallT !== undefined && s.t - s.flags.stallT < T().gap; };

  // ---------- Hesap ----------
  // Uzun hesap küçük birimlere bölünür (G.work): bir birim ya kopyayı açar ya da onu bir ay ilerletir. Birimlerin sırası sabittir; ne kadar hızlı çağrıldığı sonucu değiştirmez.
  // Kopya ay kapanışında alınır (G.snap); oyuncunun sonraki kararları hesaba karışmaz. Bitince J.out dolar.
  var SKIP = { history: 1, news: 1, notes: 1, reports: 1, reviews: 1, review: 1, reviewMark: 1, chron: 1, warn: 1, plog: 1, legacy: 1, tmem: 1, decisions: 1, mom: 1 }; // ekonomi adımının okumadığı arşivler (aynı izi verdiği testle denetlenir)
  G.snap = function (s) {
    var o = {}; Object.keys(s).forEach(function (k) { if (!SKIP[k]) o[k] = s[k]; });
    ['history', 'news', 'notes', 'reports', 'reviews', 'chron', 'decisions'].forEach(function (k) { o[k] = []; });
    o.treaties = s.treaties.filter(function (t) { return t.status === 'active'; }); o.stats = s.stats.slice(-36); o._fc = true; return JSON.stringify(o);
  };
  var at = function (L, k) { return L.filter(function (x) { return x[0] === k; })[0][2]; };
  var show = function (B) { return B.filter(function (x) { return x[2] < -0.001 && x[0] !== 'gap'; }); }; // eski kaydın geçişi oyuncuya neden diye gösterilmez
  // Kopyanın bir ayı: ekonomi, yasalar, reformun yerleşmesi (her biri ayda bir kez)
  G.step = function (c) { CW.Forecast.step(c, true); CW.Politics.tickLaws(c); CW.Reform.month(c); };
  G.begin = function (s) { return { js: G.snap(s), laws: JSON.parse(JSON.stringify(s.laws)), pend: s.pendingLaws.map(function (p) { return p.law; }), B: show(CW.Economy.brakes(s)), rec: CW.Plan ? CW.Plan.recommend(s) : 'keep', q: [{ k: 'base' }], cur: null, res: {}, C: [], L: [], out: null, n: 0 }; };
  // Sıradaki denemenin sonucu işlenir; bir aşama bitince sonraki aşamanın denemeleri kuyruğa girer
  var close = function (J, r, x) {
    var t = T(), D = CW.DATA.laws;
    if (x.k === 'base') { J.base = r; J.q = J.B.map(function (b) { return { k: 'off', b: b }; }); }
    else if (x.k === 'off') J.C.push({ k: x.b[0], n: x.b[1], sys: x.b[3] ? 1 : 0, loss: CW.round(1 - J.base.sum / r.sum, 4) });
    else if (x.k === 'law') { if (!r.cut) J.L.push({ law: x.law, to: J.laws[x.law] + 1, g: CW.round(r.gdp / J.base.gdp - 1, 4), y1: CW.round(r.y1 / J.base.y1 - 1, 4), br: r.br }); }
    else if (x.k === 'inv') { var gi = CW.round(r.gdp / J.base.gdp - 1, 4); if (gi >= t.minGain) J.inv = { o: J.rec, g: gi, y1: CW.round(r.y1 / J.base.y1 - 1, 4) }; }
    if (J.q.length) return;
    if (!J.stage) {
      J.stage = 1; J.C = J.C.filter(function (c) { return c.loss >= t.minLoss; }).sort(function (a, b) { return b.loss - a.loss || (a.k < b.k ? -1 : 1); }).slice(0, t.top);
      if (J.C.length && J.C[0].k !== 'shock') J.q = Object.keys(D).filter(function (k) { return J.laws[k] + 1 < D[k].levels.length && J.pend.indexOf(k) < 0; }).map(function (k) { return { k: 'law', law: k }; });
      if (J.q.length) return;
    }
    if (J.stage === 1) {
      J.stage = 2; var L = J.L.filter(function (z) { return z.g >= t.minGain; });
      J.C.forEach(function (c) {
        var v = at(J.base.br, c.k), best = null, bd = 0;
        L.forEach(function (z) { var d = at(z.br, c.k) - v; if (d > bd + 1e-9 && d >= t.relief * Math.abs(v)) { bd = d; best = z; } });
        if (best) c.law = best.law;
      });
      J.pick = []; J.C.forEach(function (c) { if (c.law && !J.pick.some(function (z) { return z.law === c.law; })) J.pick.push(L.filter(function (z) { return z.law === c.law; })[0]); });
      // Yatırım kayması da denenir; yalnız en ağır neden ekonomik sistem değilse ve üretimi artırıyorsa önerilir
      if (J.C.length && !J.C[0].law && !J.C[0].sys && J.rec !== 'keep') { J.q = [{ k: 'inv' }]; return; }
    }
    J.out = { C: J.C, inv: J.inv || null, L: J.pick.map(function (z) { return { law: z.law, to: z.to, g: z.g, y1: z.y1 }; }) };
  };
  G.work = function (J) {
    if (J.out) return true; J.n++; var t = T(), u = J.cur;
    if (!u) {
      var x = J.q.shift(), c = JSON.parse(J.js); J.cur = { x: x, c: c, i: 0, sum: 0, N: x.k === 'off' ? t.lossMonths : t.lawMonths };
      if (x.k === 'off') { c.econ.off = {}; c.econ.off[x.b[0]] = 1; } else if (x.k === 'law') { var m = CW.DATA.laws[x.law].months; c.pendingLaws.push({ law: x.law, to: c.laws[x.law] + 1, left: m, total: m }); } else if (x.k === 'inv') CW.Economy.setShares(c, CW.Plan.ORIENT[J.rec].sh);
      return false;
    }
    if (u.i === 12) Object.values(u.c.reps).forEach(function (r) { r.harvest = 1; }); // hasat bir yıllıktır; sonraki yıllar olağan sayılır
    G.step(u.c); u.i++; if (u.i <= t.lossMonths) u.sum += u.c.econ.gdp; if (u.i === 12) u.y1 = u.c.econ.gdp;
    if (u.i === t.early && u.x.k !== 'off') { var B = CW.Economy.brakes(u.c); if (u.x.k === 'base') u.mid = B; else if (u.x.k === 'law' && !J.C.some(function (z) { return at(B, z.k) - at(J.base.mid, z.k) > 1e-4; })) u.cut = 1; }
    if (u.i >= u.N || u.cut) { J.cur = null; close(J, { gdp: u.c.econ.gdp, sum: u.sum, y1: u.y1, mid: u.mid, cut: u.cut, br: CW.Economy.brakes(u.c) }, u.x); }
    return !!J.out;
  };
  G.study = function (s) { var J = G.begin(s); while (!G.work(J)); return J.out; };
  // ---------- Sıra ----------
  // Ay kapanışında karar verilir (s.flags.stallQ), dosya bir sonraki kapanışta açılır. Ekranda hesap arada küçük dilimlerle yürür (G.defer, ui/planui.js); ekran yoksa hemen yapılır. Sonuç iki yolda aynıdır.
  G.defer = null; G.job = null;
  G.busy = function (s) { return !!(s && G.job && !G.job.J.out && s.flags.stallQ === s.t && G.job.t === s.t); };
  G.plan = function (s) { G.job = { t: s.t, J: G.begin(s) }; if (G.defer) G.defer(); };
  // Kayıt yüklenince yarım kalan hesap yeniden başlar
  G.resume = function (s) { G.job = null; if (s.phase === 'play' && s.flags.stallQ === s.t && !s.stallR) G.plan(s); };
  G.ripe = function (s) {
    if (G.recent(s) || s.decisions.some(function (d) { return d.ev === 'stall_report'; }) || !G.on(s) || s.t < (s.flags.stallNext || 0)) return false;
    var B = show(CW.Economy.brakes(s)).filter(function (x) { return x[3]; }).sort(function (a, b) { return a[2] - b[2]; }); return !(B.length && B[0][0] === 'shock'); // reform sarsıntısı sürerken bakılmaz
  };
  G.month = function (s) {
    if (s.phase !== 'play' || s._trial || s._fc) return;
    if (s.flags.stallQ !== undefined) {
      var x = s.stallR, J = G.job && G.job.t === s.flags.stallQ ? G.job.J : null, k = G.look(s); if (!x) { if (!J) J = G.begin(s); while (!G.work(J)); x = J.out; }
      delete s.stallR; delete s.flags.stallQ; G.job = null;
      if (!x.C.length || x.C[0].k === 'shock' || !x.L.length && !x.inv || !k) { s.flags.stallNext = s.t + (x.C.length && x.C[0].k === 'shock' ? T().retryShock : T().retry); return; }
      s.flags.stallT = s.t; delete s.flags.stallNext; x.was = CW.round(k.was, 1); x.now = CW.round(k.now, 1); CW.Events.queue(s, 'stall_report', x); return;
    }
    if (!G.ripe(s)) return;
    s.flags.stallQ = s.t; if (G.defer) G.plan(s); else s.stallR = G.study(s);
  };

  var pct = function (v) { return (v < 0 ? '−' : '+') + '%' + CW.fmt(Math.abs(v) * 100, 1); };
  var sup = function (s, x) { return CW.Politics.lawSupport(s, x.law, x.to).total; };
  var force = function (s, x) { return sup(s, x) < 0.45 && s.power >= 55; };
  CW.Events.DEFS.stall_report = {
    id: 'stall_report', cat: 'economy', critical: false, repeat: true, calm: true, title: 'Ekonomi üç yıldır büyümüyor', cond: function () { return false; },
    text: function (s, x) {
      var h = s.inst.economy && s.chars[s.inst.economy.head], D = CW.DATA.laws;
      return (h ? h.name : 'Ekonomi bakanlığı') + ': üç yıl önce yıllık üretim ' + CW.fmt(x.was) + ' milyar ₽ idi, bugün ' + CW.fmt(x.now) + '. Gosplan her engeli tek tek hesapladı; üç yılda en çok üretim götürenler: ' +
        x.C.map(function (c, i) { return (i + 1) + ') ' + c.n + ': %' + CW.fmt(c.loss * 100, 1) + ' (' + (c.law ? 'ilgili yasa: ' + D[c.law].name.toLocaleLowerCase('tr') : 'tek başına bunu azaltan bir yasa yok') + ')'; }).join('. ') + '.' +
        (x.C[0].law || x.C[0].sys ? ' En ağır engel ekonomik sistemin kendisi: yeni yatırım bunu gidermez.' : '');
    },
    opts: function (s, x) {
      var D = CW.DATA.laws, o = x.L.map(function (l) {
        var f = force(s, l), p = '%' + CW.fmt(sup(s, l) * 100);
        return { t: D[l.law].name + ': "' + D[l.law].levels[l.to] + '" ' + (f ? 'düzenlemesini dayat' : 'düzenlemesini öner') + ' (Merkez Komitesi desteği ' + p + ')',
          now: 'Kabul edilirse yaklaşık ' + D[l.law].months + ' ayda yürürlüğe girer.' + (f ? ' Destek yetmediği için liderlik gücünüz harcanır, karşı hizipler kırılır.' : '') + ' İlk yıl üretime etkisi ' + pct(l.y1) + '.', later: 'Beş yıl sonra üretim, değişiklik olmamasına göre ' + pct(l.g) + '.',
          ok: function (z) { if (z.laws[l.law] >= l.to) return 'Bu düzey zaten yürürlükte'; if (z.laws[l.law] !== l.to - 1) return 'Yasa bu arada değişti'; if (z.pendingLaws.some(function (q) { return q.law === l.law; })) return 'Bu alanda bekleyen bir düzenleme var'; return sup(z, l) < 0.45 && z.power < 55 ? 'Merkez Komitesi desteği ' + p + ', en az %45 gerekir; dayatmak için liderlik gücü en az 55 olmalı' : null; },
          eff: function (z) { var r = CW.Politics.proposeLaw(z, l.law, l.to, force(z, l)); if (!r.ok) CW.note(z, 'politics', 'Yasa teklifi geçmedi', r.msg, 'laws'); } };
      });
      var P = CW.Plan, rec = x.inv && x.inv.o;
      if (rec) o.push({ t: 'Yatırımı kaydır: ' + P.ORIENT[rec].name.toLocaleLowerCase('tr'), now: 'Gosplan gerekçesi: ' + P.recWhy(s, rec) + '. Toplam yatırım değişmez, paylar değişir.', later: 'Beş yıl sonra üretim, değişiklik olmamasına göre ' + pct(x.inv.g) + '.', eff: function (z) { CW.Economy.setShares(z, P.ORIENT[rec].sh); } });
      o.push({ t: 'Şimdi bir şey değiştirme', now: 'Bedeli ve cezası yok.', later: 'Durgunluk sürerse dosya en erken beş yıl sonra yeniden gelir.', eff: function () {} });
      return o;
    }
  };
  // defIdx yazılmaz: cevapsız dosyada son satır ("Şimdi bir şey değiştirme") geçerlidir (Ev.defaultIdx)
})();
