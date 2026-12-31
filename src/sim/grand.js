// V0.12.1: büyük ulusal iş (CW.Grand). On yılı aşan, dört beş aşamalı işler; her aşamanın bedeli, süresi ve sonucu başlamadan yazar.
// Biten aşama kalıcıdır. Para biterse iş durur, biten aşamalar kalır, ceza yoktur. Aynı anda birden çok iş yürüyebilir; her biri ötekilerin bedelini artırır.
// Etkiler burada toplanır ve ilgili hesap G.share / G.lv ile okur (planDrag, digitalTarget, Loop.volume, Mach.target, poleact). Rastgelelik yoktur. Katsayılar CW.TUNE.grand.
// Durum: s.works[iş] = { n: biten aşama, run: 1 | 0, left, months, perR (milyar ₽/ay), perF (milyon $/ay), hold, fast, paidR, paidF, t0, d: [bitiş ayları] }. Kayıt yoksa iş başlamamıştır.
(function () {
  'use strict';
  var G = CW.Grand = {}, E = CW.Economy, L = CW.Loop, T = function () { return CW.TUNE.grand; };
  var up = function (s, ids, f) { ids.forEach(function (id) { var r = s.reps[id]; if (r && r.status === 'member') f(r); }); };
  // r: 1953 ekonomisine göre bedel (milyar ₽), f: döviz (milyon $), m: süre (ay), g: sonucu, eff: bitince bir kez
  G.DEFS = {
    net: { name: 'Ulusal bilgisayar ağı', where: 'R_MOS', why: 'Merkezî planın yükünü ve mal kuyruklarını reformsuz azaltan yol. Bedelinin çoğu dövizdir.', stages: [
      { n: 'Bölge hesap merkezleri', r: 1.2, f: 120, m: 30, g: 'merkezî planın yükü ve mal kuyruğu azalır' },
      { n: 'Bakanlıkların ortak ağı', r: 1.4, f: 180, m: 30, g: 'plan yükü ve kuyruk azalır, yatırım israfı düşer' },
      { n: 'Fabrikaların ağa bağlanması', r: 1.7, f: 240, m: 36, g: 'plan yükü ve kuyruk azalır, bilgisayar birikimi hızlanır' },
      { n: 'Tek planlama sistemi', r: 1.7, f: 240, m: 36, g: 'plan yükü ve kuyruk en düşük düzeye iner, sistemin gelir tavanı yükselir; bilgisayar ağı yarışında yerimizi alırız', eff: function (s) { if (s.sci.done.indexOf('ogas') < 0) CW.Science.complete(s, 'ogas'); } }
    ], req: function (s) { return s.sci.lvl.computing < T().comp ? 'Bilgisayar düzeyi yetersiz: ' + CW.fmt(s.sci.lvl.computing, 1) + '/' + CW.fmt(T().comp, 1) : null; } },
    sib: { name: 'Sibirya\'nın kalkındırılması', where: 'R_ESB', why: 'Boş ve zengin toprakları şehir ve sanayiyle doldurur.', stages: [
      { n: 'Yollar ve yeni şehirler', r: 3.6, f: 0, m: 36, g: 'Sibirya\'ya ve Uzak Doğu\'ya nüfus gelir, bölge refahı artar', eff: function (s) { up(s, ['R_WSB', 'R_ESB', 'R_FEA'], function (r) { r.pop += T().pop; r.wealth = Math.min(1.5, r.wealth + 0.04); }); } },
      { n: 'Maden ve enerji havzası', r: 4.4, f: 80, m: 42, g: 'enerji ve ağır sanayi üretimi artar', eff: function (s) { E.addK(s, 'energy', T().kEn); E.addK(s, 'heavy', T().kHv); up(s, ['R_ESB', 'R_WSB'], function (r) { r.w.energy = (r.w.energy || 0) + 0.02; }); } },
      { n: 'Bilim kenti ve üniversite', r: 3, f: 60, m: 36, g: 'sanayi ve enerji bilimi ilerler, genç nüfus kalıcı olur', eff: function (s) { s.sci.lvl.industry += 0.15; s.sci.lvl.energy += 0.15; up(s, ['R_WSB'], function (r) { r.pop += T().pop * 0.5; r.wealth = Math.min(1.5, r.wealth + 0.04); }); } },
      { n: 'Pasifik limanları', r: 3.4, f: 120, m: 36, g: 'altyapı ve Asya ticareti büyür, Uzak Doğu\'nun refahı artar', eff: function (s) { E.addK(s, 'infra', T().kIn); up(s, ['R_FEA', 'R_ESB'], function (r) { r.pop += T().pop * 0.5; r.wealth = Math.min(1.5, r.wealth + 0.06); r.trust = Math.min(100, r.trust + 6); }); } }
    ], req: function () { return null; } },
    pazar: { name: 'Blokun ortak pazarı', where: 'UKR', why: 'Ortakları ticaret ve makineyle bize bağlar, yeni bir güç merkezine karşı tutar.', stages: [
      { n: 'Ortak gümrük kuralları', r: 1.4, f: 200, m: 30, g: 'ortaklarla ticaret hacmi büyür' },
      { n: 'Ortak ödeme bankası', r: 1.6, f: 420, m: 30, g: 'ticaret hacmi büyür, ortaklar rakip teklife daha az kapılır' },
      { n: 'Ortak makine standardı', r: 2.4, f: 300, m: 36, g: 'ortakların fabrikaları Sovyet makinesine daha çok bağlanır' },
      { n: 'Serbest dolaşan mallar', r: 1.8, f: 380, m: 36, g: 'ticaret hacmi ve bağ en yüksek düzeye çıkar, raflarda çeşit artar', eff: function (s) { s.culture.prestige += 3; } }
    ], req: function (s) { var n = G.partners(s).length; return n < T().minP ? 'En az ' + T().minP + ' ortak ülke gerekir (bugün ' + n + ')' : s.laws.foreigntrade < 1 && s.laws.planning < 1 ? 'Dış ticaret ya da planlama yasasında bir adım reform gerekir' : null; } },
    ay: { name: 'Ay üssü', where: 'KAZ', why: 'Bilim, itibar ve uzayda öncelik.', stages: [
      { n: 'Otomatik istasyonlar', r: 3.6, f: 80, m: 36, g: 'uzay bilimi ilerler, itibar artar', eff: function (s) { s.sci.lvl.space += 0.2; s.culture.prestige += 3; } },
      { n: 'Ay yörüngesinde istasyon', r: 5, f: 120, m: 42, g: 'uzay ve bilgisayar bilimi ilerler, itibar artar', eff: function (s) { s.sci.lvl.space += 0.2; s.sci.lvl.computing += 0.1; s.culture.prestige += 4; } },
      { n: 'İlk barınak', r: 6, f: 160, m: 42, g: 'dünya kamuoyunda büyük yankı, malzeme bilimi ilerler', eff: function (s) { s.sci.lvl.industry += 0.15; s.culture.prestige += 6; s.culture.buzz = (s.culture.buzz || 0) + 5; } },
      { n: 'Sürekli mürettebat', r: 6, f: 160, m: 48, g: 'uzayda kalıcı öncelik: en büyük itibar', eff: function (s) { s.sci.lvl.space += 0.3; s.sci.lvl.energy += 0.1; s.culture.prestige += 9; s.culture.buzz = (s.culture.buzz || 0) + 6; s.flags.moonBase = s.t; } }
    ], req: function (s) { return s.sci.done.indexOf('lunar') < 0 ? 'Önce Ay\'a insan indirilmeli' : s.sci.lvl.space < T().space ? 'Uzay düzeyi yetersiz: ' + CW.fmt(s.sci.lvl.space, 1) + '/' + CW.fmt(T().space, 1) : null; } }
  };
  G.KEYS = Object.keys(G.DEFS);
  G.partners = function (s) { return Object.keys(s.countries).filter(function (id) { var c = s.countries[id]; return c.alive && s.rel[id] && ['satellite', 'dependent', 'ally', 'strategic'].indexOf(c.suStatus) >= 0; }); };
  G.of = function (s, k) { return s.works && s.works[k] || null; };
  // Eski kayıtta biten bilgisayar ağı bitmiş sayılır
  G.lv = function (s, k) { var w = G.of(s, k); return k === 'net' && s.sci.done.indexOf('ogas') >= 0 ? G.DEFS.net.stages.length : w ? w.n : 0; };
  G.share = function (s, k) { return G.lv(s, k) / G.DEFS[k].stages.length; };
  G.running = function (s) { return G.KEYS.filter(function (k) { var w = G.of(s, k); return w && w.run; }); };
  G.done = function (s, k) { return G.lv(s, k) >= G.DEFS[k].stages.length; };
  // i. aşamanın bugünkü bedeli ve süresi. Süren başka işler bedeli artırır; hızlı yürütme pahalı ve kısadır.
  G.quote = function (s, k, i, fast) {
    var d = G.DEFS[k].stages[i], e = s.econ, t = T(), oth = G.running(s).filter(function (x) { return x !== k; }).length, m = (1 + t.crowd * oth) * (fast ? t.fastCost : 1), size = e.gdp / e.gdp0;
    return d ? { n: d.n, g: d.g, rub: d.r * size * e.P * m * (1 - E.cmd(s, 'cheap')), usd: d.f * Math.pow(size, t.fxPow) * m, months: Math.round(d.m * (fast ? t.fastTime : 1)), oth: oth } : null;
  };
  G.speed = function (s) { return CW.Cap ? CW.Cap.speed(s) : 1; };
  G.view = function (s, k) {
    var D = G.DEFS[k], w = G.of(s, k), n = G.lv(s, k), fast = w ? w.fast : 0; return { k: k, name: D.name, why: D.why, n: n, all: D.stages.length, w: w, run: !!(w && w.run), done: G.done(s, k), block: G.check(s, k), fast: fast ? 1 : 0, other: w && !G.done(s, k) ? G.rest(s, k, !fast) : null, hold: w && w.run ? w.hold : null, end: w && w.run ? s.t + Math.max(1, Math.ceil(w.left / G.speed(s))) : null,
      stages: D.stages.map(function (x, i) { return i < n ? { n: x.n, g: x.g, st: 'ok', t: w && w.d ? w.d[i] : null } : Object.assign(G.quote(s, k, i, fast), { st: w && w.run && i === n ? 'on' : 'next', rest: i === n && w ? G.rest(s, k, fast) : null }); }) };
  };
  // fast ve q (duran aşamanın kalan taksidi) verilmezse son hız ve sıradaki aşama sayılır
  G.check = function (s, k, fast, q) {
    var D = G.DEFS[k], w = G.of(s, k); if (!D) return 'Böyle bir iş yok'; if (G.done(s, k)) return 'Tamamlandı'; if (w && w.run) return 'Zaten sürüyor'; var r = D.req(s); if (r) return r;
    if (fast === undefined) fast = w && w.fast; if (q === undefined && w && !w.run) q = G.tempo(s, k, fast); return G.stop(s, q ? { usd: q.perF * q.months, months: q.months } : G.quote(s, k, G.lv(s, k), fast));
  };
  // Para yetmiyorsa nedeni: döviz taksidi, ağır iç borç ya da satılamayan tahvil (iş ancak para basarak sürerdi, raflar boşalırdı). Duran iş, tahvil pazarı taksiti yeniden kaldırınca sürer.
  G.stop = function (s, q, perF, wait) { var e = s.econ, F = e.finance, f = q ? q.usd / q.months : perF || 0; return f > 0 && e.reserves < 300 + (q ? 6 : 2) * f ? 'taksit için döviz yok' : (e.domDebt || 0) > T().maxDebt * e.gdp * e.P ? 'iç borç çok ağır, bütçe kaldırmıyor' : F && (F.forcedEmission > 0 || wait && F.capacity - F.bonds < wait) ? 'devlet tahvili satılamıyor, iş ancak para basarak sürer' : null; };
  var open = function (s, w, k) { var q = G.quote(s, k, w.n, w.fast); w.left = w.months = q.months; w.perR = q.rub / q.months; w.perF = q.usd / q.months; w.hold = null; };
  // V0.12.3: hız değişince yapılan işin payı korunur; yalnız kalan pay yeni hızın süresi ve bedeliyle hesaplanır. Aşamanın bedeli yeniden biçilmez: ileri geri değiştirmek ne iş ne para kazandırır.
  var months = function (d, fast) { return Math.round(d.m * (fast ? T().fastTime : 1)); };
  G.tempo = function (s, k, fast) {
    var w = G.of(s, k), d = w && G.DEFS[k].stages[w.n]; if (!d || !w.perR || !(w.left > 0)) return null; fast = fast ? 1 : 0; if (fast === (w.fast ? 1 : 0)) return { left: w.left, months: w.months, perR: w.perR, perF: w.perF };
    var m = months(d, fast), f = fast ? T().fastCost : 1 / T().fastCost, x = w.months / m; return { left: w.left / w.months * m, months: m, perR: w.perR * x * f, perF: w.perF * x * f };
  };
  // Süren ya da duran aşamada kalan iş: ay (kapasiteye göre) ve bedel
  G.rest = function (s, k, fast) { var q = G.tempo(s, k, fast), z = G.speed(s); return q ? { months: Math.max(1, Math.ceil(q.left / z)), rub: q.perR * q.left / z, usd: q.perF * q.left / z, end: s.t + Math.max(1, Math.ceil(q.left / z)) } : null; };
  var retime = function (s, w, k, fast) { var q = G.tempo(s, k, fast); if (q) { w.left = q.left; w.months = q.months; w.perR = q.perR; w.perF = q.perF; } w.fast = fast ? 1 : 0; };
  G.setFast = function (s, k, fast) {
    var w = G.of(s, k); fast = +fast ? 1 : 0; if (!w || G.done(s, k)) return CW.fail('Bu iş sürmüyor'); if ((w.fast ? 1 : 0) === fast) return CW.fail(fast ? 'İş zaten hızlı yürüyor' : 'İş zaten normal hızda');
    var q = fast && w.run && G.tempo(s, k, fast), why = q && G.stop(s, { usd: q.perF * q.months, months: q.months }); if (why) return CW.fail(why); retime(s, w, k, fast); E.computeBudget(s); var r = G.rest(s, k, fast);
    return CW.ok(G.DEFS[k].name + (fast ? ' hızlandırıldı' : ' normal hıza geçti') + (r ? '. Süren aşama: ' + (w.run ? 'bitiş ' + CW.dateStr(r.end) : r.months + ' ay kaldı') : '') + '.');
  };
  // fast verilmezse son kullanılan hızla sürer
  G.start = function (s, k, fast) {
    var w0 = G.of(s, k), f = fast === undefined || fast === null || isNaN(fast) ? (w0 && w0.fast ? 1 : 0) : +fast ? 1 : 0, back = !!(w0 && !w0.run && w0.left > 0 && w0.perR), q = back && G.tempo(s, k, f), why = G.check(s, k, f, q); if (why) return CW.fail(why);
    var W = s.works || (s.works = {}), w = W[k] || (W[k] = { n: G.lv(s, k), t0: s.t, paidR: 0, paidF: 0, d: [] }); if (back) retime(s, w, k, f); else w.fast = f;
    w.run = 1; w.hold = null; if (!back) open(s, w, k); E.computeBudget(s); CW.hist(s, G.DEFS[k].name + (back || w.n ? ' yeniden başladı.' : ' başladı.'), 2, 'economy');
    return CW.ok(G.DEFS[k].name + ': "' + G.DEFS[k].stages[w.n].n + '" aşaması ' + (back ? 'kaldığı yerden sürüyor' : 'başladı') + '. Bitiş: ' + CW.dateStr(s.t + Math.ceil(w.left / G.speed(s))) + '.');
  };
  G.pause = function (s, k) { var w = G.of(s, k); if (!w || !w.run) return CW.fail('Bu iş sürmüyor'); w.run = 0; w.hold = null; E.computeBudget(s); return CW.ok(G.DEFS[k].name + ' durduruldu. Biten aşamalar ve süren aşamada yapılanlar kalır.'); };
  // Yıllık ruble yükü (Loop.budget içinde)
  G.budget = function (s) { return CW.sum(G.running(s), function (k) { var w = s.works[k]; return w.hold ? 0 : w.perR * 12; }); };
  G.rows = function (s) { return G.running(s).filter(function (k) { return !s.works[k].hold; }).map(function (k) { var w = s.works[k]; return { name: G.DEFS[k].name, v: w.perR * 12, left: w.left / G.speed(s) }; }); };
  // Loop.month içinde, ödemelerle birlikte; fc: tahmin kopyası (bildirim yok). Bütçe değiştiyse 1 döner
  G.month = function (s, fc) {
    var re = 0; G.running(s).forEach(function (k) {
      var w = s.works[k], held = w.hold; w.hold = G.stop(s, null, w.perF, held && w.perR); if (!!held !== !!w.hold) { re = 1; if (!fc && w.hold && (w.hT === undefined || s.t - w.hT >= 12)) { w.hT = s.t; CW.note(s, 'economy', G.DEFS[k].name + ' durdu', 'Neden: ' + w.hold + '. Biten aşamalar kalır; para bulununca kaldığı yerden sürer.', 'invest'); } } if (held) return;
      s.econ.reserves -= w.perF; w.paidF = CW.round(w.paidF + w.perF, 2); w.paidR = CW.round(w.paidR + w.perR, 3); w.left = CW.round(w.left - G.speed(s), 2); if (w.left > 0) return;
      var d = G.DEFS[k].stages[w.n]; w.n++; w.d.push(s.t); re = 1; if (!fc || !d.eff || k !== 'net') { if (d.eff) d.eff(s); }
      if (!fc) { CW.note(s, 'economy', G.DEFS[k].name + ': ' + d.n + ' bitti', 'Sonucu: ' + d.g + '. ' + (G.done(s, k) ? 'İş tamamlandı.' : 'Sıradaki aşama: ' + G.DEFS[k].stages[w.n].n + '.'), 'invest', true); CW.hist(s, G.DEFS[k].name + ': ' + d.n + ' tamamlandı.', G.done(s, k) ? 3 : 2, 'economy'); }
      if (w.n >= G.DEFS[k].stages.length) { w.run = 0; w.left = 0; w.perR = 0; w.perF = 0; } else open(s, w, k);
    });
    return re;
  };
  // Koşulu yeni oluşan iş bir kez haber verilir (karar dosyası değildir)
  G.tell = function (s) { if (s.t % 6 !== 2) return; G.KEYS.forEach(function (k) { if (G.of(s, k) || G.done(s, k) || s.flags['gr_' + k] !== undefined || s.t < 24 || G.DEFS[k].req(s)) return; s.flags['gr_' + k] = s.t; CW.note(s, 'economy', 'Gosplan büyük bir iş öneriyor: ' + G.DEFS[k].name, G.DEFS[k].why + ' Aşamaları, bedeli ve sonuçları Yatırımlar sekmesinde.', 'invest'); }); };
  // ---------- Başka hesapların okuduğu etkiler ----------
  G.trade = function (s) { return T().trade * [0, 0.35, 0.65, 0.75, 1][G.lv(s, 'pazar')]; };
  G.mach = function (s) { return G.lv(s, 'pazar') >= 3 ? T().mach : 0; };
  G.hold = function (s) { return T().hold * [0, 0, 0.5, 0.75, 1][G.lv(s, 'pazar')]; };
  // Eski kayıtta süren tek adımlı proje: ilerlemesi kadar aşama bitmiş sayılır, kalanı aşamalı sürer
  G.fromOld = function (s) {
    var p = s.sci.active.filter(function (x) { return x.id === 'ogas'; })[0]; if (!p) return; s.sci.active = s.sci.active.filter(function (x) { return x !== p; });
    var n = Math.min(3, Math.floor((p.prog || 0) * 4)), w, i; s.works = s.works || {}; w = s.works.net = { n: n, run: 1, t0: p.started || 0, paidR: 0, paidF: 0, d: [], fast: 0 }; for (i = 0; i < n; i++) w.d.push(s.t); open(s, w, 'net'); w.left = CW.round(w.left * (1 - ((p.prog || 0) * 4 - n)), 2);
  };
  // Haritada görünen yer: başlamış ya da bitmiş işlerin bölgesi
  G.AT = { net: [44, 56.3], sib: [101.6, 56.1], pazar: [30.5, 50.4], ay: [63.3, 45.9] };
  G.places = function (s) { return G.KEYS.filter(function (k) { return G.of(s, k) || G.lv(s, k) > 0; }).map(function (k) { return { k: k, at: G.DEFS[k].where, name: G.DEFS[k].name, n: G.lv(s, k), all: G.DEFS[k].stages.length }; }); };
})();
