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

  var run = function (js, months, prep) {
    var c = JSON.parse(js); if (prep) prep(c);
    var sum = 0;
    for (var i = 0; i < months; i++) {
      if (i === 12) Object.values(c.reps).forEach(function (r) { r.harvest = 1; }); // hasat bir yıllıktır; sonraki yıllar olağan sayılır
      CW.Forecast.step(c, true); CW.Politics.tickLaws(c); sum += c.econ.gdp; if (i === 11) c._y1 = c.econ.gdp;
    }
    return { gdp: c.econ.gdp, sum: sum, y1: c._y1, br: CW.Economy.brakes(c) };
  };
  G.study = function (s) {
    var t = T(), js = JSON.stringify(CW.Warn.leanClone(s)), b3 = run(js, t.lossMonths), b5 = run(js, t.lawMonths), at = function (L, k) { return L.filter(function (x) { return x[0] === k; })[0][2]; };
    var C = CW.Economy.brakes(s).filter(function (x) { return x[2] < -0.001; }).map(function (x) {
      var r = run(js, t.lossMonths, function (c) { c.econ.off = {}; c.econ.off[x[0]] = 1; }); return { k: x[0], n: x[1], sys: x[3] ? 1 : 0, loss: CW.round(1 - b3.sum / r.sum, 4) };
    }).filter(function (x) { return x.loss >= t.minLoss; }).sort(function (a, b) { return b.loss - a.loss || (a.k < b.k ? -1 : 1); }).slice(0, t.top);
    var D = CW.DATA.laws, L = Object.keys(D).filter(function (k) { return s.laws[k] + 1 < D[k].levels.length && !s.pendingLaws.some(function (p) { return p.law === k; }); }).map(function (k) {
      var r = run(js, t.lawMonths, function (c) { c.pendingLaws.push({ law: k, to: c.laws[k] + 1, left: D[k].months, total: D[k].months }); });
      return { law: k, to: s.laws[k] + 1, g: CW.round(r.gdp / b5.gdp - 1, 4), y1: CW.round(r.y1 / b5.y1 - 1, 4), br: r.br };
    }).filter(function (x) { return x.g >= t.minGain; });
    C.forEach(function (c) {
      var v = at(b5.br, c.k), best = null, bd = 0;
      L.forEach(function (x) { var d = at(x.br, c.k) - v; if (d > bd + 1e-9 && d >= t.relief * Math.abs(v)) { bd = d; best = x; } });
      if (best) c.law = best.law;
    });
    var pick = []; C.forEach(function (c) { if (c.law && !pick.some(function (x) { return x.law === c.law; })) pick.push(L.filter(function (x) { return x.law === c.law; })[0]); });
    // Yatırım kayması da denenir ve yalnız en ağır neden ekonomik sistem değilse ve üretimi artırıyorsa önerilir
    var P = CW.Plan, inv = null, o = P && C.length && !C[0].law && !C[0].sys ? P.recommend(s) : 'keep';
    if (o !== 'keep') { var ri = run(js, t.lawMonths, function (c) { CW.Economy.setShares(c, P.ORIENT[o].sh); }), gi = CW.round(ri.gdp / b5.gdp - 1, 4); if (gi >= t.minGain) inv = { o: o, g: gi, y1: CW.round(ri.y1 / b5.y1 - 1, 4) }; }
    return { C: C, inv: inv, L: pick.map(function (x) { return { law: x.law, to: x.to, g: x.g, y1: x.y1 }; }) };
  };
  G.month = function (s) {
    if (G.recent(s) || s.phase !== 'play' || s.decisions.some(function (d) { return d.ev === 'stall_report'; }) || !G.on(s)) return;
    if (s.flags.stallTry !== undefined && s.t - s.flags.stallTry < 12) return; s.flags.stallTry = s.t; // neden bulunamazsa hesap yılda bir yinelenir
    var x = G.study(s), k = G.look(s); if (!x.C.length) return;
    s.flags.stallT = s.t; x.was = CW.round(k.was, 1); x.now = CW.round(k.now, 1); CW.Events.queue(s, 'stall_report', x);
  };

  var pct = function (v) { return (v < 0 ? '−' : '+') + '%' + CW.fmt(Math.abs(v) * 100, 1); };
  var sup = function (s, x) { return CW.Politics.lawSupport(s, x.law, x.to).total; };
  var force = function (s, x) { return sup(s, x) < 0.45 && s.power >= 55; };
  CW.Events.DEFS.stall_report = {
    id: 'stall_report', cat: 'economy', critical: false, repeat: true, calm: true, title: 'Ekonomi üç yıldır büyümüyor', cond: function () { return false; },
    text: function (s, x) {
      var h = s.inst.economy && s.chars[s.inst.economy.head], D = CW.DATA.laws;
      return (h ? h.name : 'Ekonomi bakanlığı') + ': üç yıl önce yıllık üretim ' + CW.fmt(x.was) + ' milyar ₽ idi, bugün ' + CW.fmt(x.now) + '. Gosplan her engeli tek tek hesapladı; üç yılda en çok üretim götürenler: ' +
        x.C.map(function (c, i) { return (i + 1) + ') ' + c.n + ': %' + CW.fmt(c.loss * 100, 1) + ' (' + (c.law ? 'ilgili yasa: ' + D[c.law].name.toLocaleLowerCase('tr') : 'bunu azaltan bir yasa yok') + ')'; }).join('. ') + '.' +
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
