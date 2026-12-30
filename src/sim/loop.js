// V0.11.1: ana döngü (CW.Loop). İhtiyaç → anlaşma → yatırım → rakip → seçim → değişim.
// - Ticaret gerçek mal getirir: her ortak bir kalem satar (petrol, metal, tahıl, makine, tüketim malı); mal enerjiye, sanayiye, gıdaya ya da raflara gider.
// - Yatırımlar (s.loop.inv): yurt içi beş, yurt dışı altı tür. Ruble payı bütçeden, döviz payı rezervden ay ay ödenir; hazine yetmezse borç kendiliğinden doğar.
// - Müttefik kaybı yatırım kaybı değildir: ortaklık sürer, şartlar değişir, ülke tesisi satın alır ya da kamulaştırır.
// - Washington hedefini ülkenin bize kattığı değere göre seçer (worth) ve kendi yatırımlarını yapar.
// Belirsiz olan tesisin verimidir (q); başlarken çekilir, bitince görünür. Amerikan yatırımının tutması da ülkenin durumuna bağlı bir olasılıktır. Katsayılar KALİBRASYON değerleridir (CW.TUNE.loop).
(function () {
  'use strict';
  var L = CW.Loop = {}, E = CW.Economy;
  var T = function () { return CW.TUNE.loop; };
  var NEAR = { ally: 1, dependent: 1, strategic: 1, econ: 1, satellite: 1, soviet: 1 };
  L.GOODS = { oil: 'petrol ve gaz', metal: 'metal', grain: 'tahıl', mach: 'makine', cons: 'tüketim malı' };
  L.USE = { oil: 'enerji açığını kapatır, artanı ihraç edilir', metal: 'ağır sanayi, savunma ve tüketim malı üretimini artırır', grain: 'gıda dengesini düzeltir', mach: 'sanayiye yeni sermaye katar', cons: 'rafları doldurur' };
  // Ülkenin öne çıkan kaynağı ve üretimin başladığı yıl (haritadaki doğrulanmış üretim merkezleriyle aynı ülkeler ve yıllar)
  L.RES = {
    oil: { IRN: 1908, IRQ: 1934, SAU: 1951, KWT: 1946, LBY: 1961, DZA: 1958, NGA: 1958, AGO: 1968, ROU: 1857, IDN: 1952, VEN: 1922, MEX: 1979 },
    metal: { COD: 1911, ZMB: 1930, CHL: 1915, GIN: 1973, TUR: 1936, CUB: 1944, PNG: 1972, ZAF: 1929 },
    grain: { CAN: 1900, ARG: 1880, AUS: 1870, FRA: 1800 }
  };
  L.init = function (s) { if (!s.loop || !Array.isArray(s.loop.inv)) s.loop = { t0: s.t, inv: [], us: [], n: 0 }; return s.loop; };
  L.list = function (s) { return (s.loop && s.loop.inv) || []; };
  // V0.11.4: kaynak bölgeyle birlikte el değiştirir
  L.res = function (s, k, id) { return CW.Land ? CW.Land.res(s, k, id) : L.RES[k][id]; };
  L.good = function (s, id) {
    var c = s.countries[id], y = CW.year(s.t); if (!c) return null;
    var k = ['oil', 'metal', 'grain'].filter(function (r) { var y0 = L.res(s, r, id); return y0 && y0 <= y; })[0]; if (k) return k;
    return c.gdp / Math.max(0.1, c.pop) > 0.12 * s.us.gdp / Math.max(1, s.countries.USA ? s.countries.USA.pop : 160) * 2 ? 'mach' : 'cons';
  };
  // ---------- Ticaret ----------
  // Ülke başına yürürlükteki en yüksek ticaret düzeyi ve anlaşmanın olgunluğu
  L.deals = function (s) {
    var o = {};
    s.treaties.forEach(function (t) {
      if (t.status !== 'active') return; var ripe = 0.4 + 0.6 * CW.clamp((s.t - t.start) / 24, 0, 1);
      t.clauses.forEach(function (c) {
        if (!c.live || c.broken || (c.type !== 'trade' && c.type !== 'clearing') || (c.from !== 'SU' && c.to !== 'SU')) return;
        var id = c.from === 'SU' ? c.to : c.from, lv = c.lvl || 1; if (!s.countries[id] || !s.countries[id].alive) return;
        var d = o[id] || (o[id] = { lv: 0, ripe: 0, src: null, all: [] }); if (lv > d.lv) { d.lv = lv; d.src = t; } d.ripe = Math.max(d.ripe, ripe); if (d.all.indexOf(t) < 0) d.all.push(t); // malı en yüksek düzeyli (eşitse en eski) anlaşma sağlar
      });
    });
    return o;
  };
  // Bir ülkeyle yıllık değişim (milyon $). Şartlar siyasi ilişkiye bağlıdır: ortaklık bitince ticaret kesilmez, kötüleşir.
  L.volume = function (s, id, lv, ripe) {
    var c = s.countries[id], r = s.rel[id]; if (!c) return 0; var t = T();
    var term = r ? (NEAR[c.suStatus] ? 1 : 0.8) * (r.SU.trust < -20 ? 0.6 : 1) : 1;
    var k = L.good(s, id), size = t.tradeRef * Math.pow(c.gdp / t.tradeRef, t.tradePow) * (k === 'oil' || k === 'metal' || k === 'grain' ? t.tradeRes : 1); // büyük ülke daha çok satar ama orantılı değil; kaynak ülkesi kaynağını daha çok satar
    return size * 1000 * t.trade[CW.clamp(lv, 1, 3) - 1] * (ripe === undefined ? 1 : ripe) * term * (CW.Needs && CW.Needs.cheap(s, id) ? CW.TUNE.needs.cheap : 1) * (CW.Grand && NEAR[c.suStatus] ? 1 + CW.Grand.trade(s) : 1); // V0.11.1: ittifak ya da Comecon üyeliği hacmi de dövizi de azaltmaz
  };
  // Bütün akışlar: ortak başına { id, k, v }, kalem toplamı (milyar ₽/yıl net kazanç) ve döviz (milyon $/yıl)
  L.flows = function (s) {
    var t = T(), D = L.deals(s), rows = [], out = { rows: rows, g: { oil: 0, metal: 0, grain: 0, mach: 0, cons: 0, uran: 0, iron: 0 }, fx: 0, invFx: 0 };
    Object.keys(D).forEach(function (id) { var v = L.volume(s, id, D[id].lv, D[id].ripe); rows.push({ id: id, k: L.good(s, id), v: v, src: 'trade' }); out.fx += v * t.tradeFx; });
    L.list(s).forEach(function (i) { if (!i.id || i.st !== 'on') return; var y = L.yieldOf(s, i); if (y.goods > 0) rows.push({ id: i.id, k: i.g, v: y.goods, src: 'inv' }); out.invFx += y.fx; });
    if (CW.Needs) { var K = CW.Needs.contracts(s); Object.keys(K).forEach(function (id) { out.dealFx = (out.dealFx || 0) + K[id].usd; if (K[id].k === 'order') rows.push({ id: id, k: 'mach', v: K[id].goods === undefined ? K[id].usd : K[id].goods, src: 'inv' }); }); out.fx -= out.dealFx || 0; } // V0.11.2: zengin ortağın istediği mal sözleşmesi
    var tot = CW.sum(rows, function (r) { return r.v; }), cap = s.econ.gdp * 1000 * E.RUB_USD * t.tradeCap, k = cap > 0 ? 1 / (1 + tot / cap) : 0; // her ülkeyle anlaşan oyuncu sınırsız mal alamaz
    out.tot = tot; out.k = k; rows.forEach(function (r) { r.net = r.v * k * (r.src === 'inv' ? 1 : t.gain) / 1000 / E.RUB_USD; out.g[r.k] += r.net; });
    return out;
  };
  // İmzadan önce tek satır: ne veririz, ne alırız, ne işe yarar
  L.dealText = function (s, id, lv) {
    if (!s.countries[id] || id === 'USA') return ''; var k = L.good(s, id), v = L.volume(s, id, lv), cur = L.deals(s)[id], old = cur ? L.volume(s, id, cur.lv) : 0;
    return 'Makine ve sanayi malı veririz, yılda yaklaşık ' + L.usd(v) + ' değerinde ' + L.GOODS[k] + ' alırız: ' + L.USE[k] + '. ' + 'Döviz kazancı yılda ' + L.usd(v * T().tradeFx) + '.' + ' İki yılda tam hacme ulaşır.' + (cur ? ' Bugünkü anlaşmanın hacmi ' + L.usd(old) + '; yalnız düzeyi yüksek olan sayılır.' : '');
  };
  L.usd = function (v) { return Math.abs(v) >= 1000 ? CW.fmt(v / 1000, 1) + ' milyar $' : CW.fmt(v, Math.abs(v) < 10 ? 1 : 0) + ' milyon $'; };
  // Aralık: birim bir kez yazılır (1,7–7,4 milyar ₽)
  L.range = function (f, a, b) { var A = f(a), B = f(b), u = B.replace(/^[^ ]+/, ''); return A.slice(-u.length) === u ? A.slice(0, -u.length) + '–' + B : A + '–' + B; };
  L.rub = function (v) { return CW.fmt(v, Math.abs(v) < 10 ? 2 : 1) + ' milyar ₽'; };

  // ---------- Tedarik ----------
  L.supply = function (s) {
    var e = s.econ, F = L.flows(s), own = { oil: e.sec.energy.out * T().oilOwn, metal: e.sec.heavy.out * T().metalOwn, grain: e.sec.agri.out }, out = {};
    var Z = e.res || {}, bal = { oil: e.energyBal || 1, grain: (e.sec.agri.out * 0.98 + F.g.grain) / Math.max(1, E.foodNeed ? E.foodNeed(s) : e.sec.agri.out), metal: 1 + F.g.metal / Math.max(1, own.metal) };
    ['metal', 'uran', 'iron'].forEach(function (k) { var z = Z[k]; if (z) { own[k] = z.own; bal[k] = z.g >= 0.02 ? 0.9 : (z.own + z.im) / Math.max(1e-6, z.need); } }); // V0.11.2: ihtiyaç hesabı sim/supply.js'te
    ['oil', 'metal', 'grain'].concat(Z.iron ? ['iron'] : [], Z.uran ? ['uran'] : []).forEach(function (k) {
      var by = {}; F.rows.forEach(function (r) { if (r.k === k) by[r.id] = (by[r.id] || 0) + r.v * F.k / 1000 / E.RUB_USD; });
      if (Z[k] && k !== 'grain') { by = Object.assign({}, Z[k].by); if (Z[k].buy > 0) by.pazar = Z[k].buy; }
      if (k === 'grain' && e.grainImport > 0) by.pazar = e.grainImport / 1000 / E.RUB_USD;
      var tot = own[k] + CW.sum(Object.values(by)), P = Object.keys(by).map(function (id) { return { id: id, sh: by[id] / tot }; }).sort(function (a, b) { return b.sh - a.sh || (a.id < b.id ? -1 : 1); });
      out[k] = { st: bal[k] < 0.98 ? 'eksik' : bal[k] > 1.05 ? 'fazla' : 'yeterli', own: own[k] / tot, from: P, dep: P[0] && P[0].id !== 'pazar' && P[0].sh >= T().depWarn ? P[0].id : null };
    });
    return out;
  };

  // ---------- Yatırımlar ----------
  // base: 1953 ekonomisine göre bedel (milyar ₽); q: [en kötü, en iyi] verim; sec: sermayenin gittiği sektör
  // met: süren inşaatın metal isteme payı (demiryolu ve petrol sahası çok, konut az)
  L.HOME = {
    oilfield: { met: 0.6, name: 'Petrol ve gaz sahası', sec: 'energy', base: 2.4, months: 42, q: [0.4, 1.7], risk: 'riskli', gives: 'enerji üretimi ve ihracat', takes: 'Çok saha açılırsa dünya petrol fiyatı düşer.' },
    factory: { met: 0.3, name: 'Tüketim malı fabrikaları', sec: 'consumer', base: 2, months: 30, q: [0.8, 1.25], risk: 'güvenli', gives: 'raflara mal', takes: 'Enerji ve metal ihtiyacı artar.' },
    housing: { met: 0.15, name: 'Konut programı', sec: 'housing', kK: 2.5, base: 2.2, months: 36, q: [0.85, 1.15], risk: 'güvenli', gives: 'yaşam standardı ve memnuniyet', takes: 'Para kazandırmaz.' },
    rail: { met: 0.6, name: 'Demiryolu hattı', sec: 'infra', cons: 0.3, base: 2.4, months: 48, q: [0.6, 1.3], risk: 'riskli', gives: 'taşıma, kalıcı verimlilik, malın dükkâna ve limana ucuz ulaşması', takes: 'Getirisi yavaş gelir.' },
    elec: { met: 0.25, name: 'Elektronik kombinası', sec: 'heavy', cons: 0.4, base: 3, months: 48, q: [0.2, 1.9], yr: 1956, fxOut: 0.12, risk: 'büyük kumar', gives: 'teknolojinin yayılması ve raflara radyo, televizyon', takes: 'Teknoloji geriyse fabrika atıl kalabilir.' }
  };
  // V0.12.1: üç yeni tür
  L.HOME.tool = { met: 0.35, name: 'Takım tezgâhı fabrikası', sec: 'heavy', base: 2.8, months: 42, q: [0.6, 1.35], fxOut: 0.1, risk: 'riskli', gives: 'sanayinin kalıcı verimi ve makine ihracatı; ortakların Sovyet makinesine bağı güçlenir', takes: 'Raflara mal getirmez.' };
  L.HOME.chem = { met: 0.3, name: 'Kimya tesisi', sec: 'heavy', cons: 0.35, base: 2.6, months: 42, q: [0.6, 1.3], yr: 1955, fxOut: 0.08, risk: 'riskli', gives: 'gübreyle daha iyi hasat, raflara plastik ve deterjan', takes: 'Batıdan alınmış kimya tesisi ya da kimya programı varsa kazancı azalır.' };
  L.HOME.auto = { met: 0.45, name: 'Yerli otomobil fabrikası', sec: 'consumer', base: 3, months: 48, q: [0.45, 1.5], yr: 1957, fxOut: 0.06, risk: 'riskli', gives: 'raflarda çeşit, ulaşım ve yaşam standardı', takes: 'Metal ve yakıt ihtiyacı artar; Batı lisanslı otomobil fabrikası varsa kazancı azalır.' };
  L.FOR = {
    refinery: { name: 'Rafineri ve petrol sahası', g: 'oil', need: 'oil', size: 1, months: 36, ret: 0.17, fx: 0.06, risk: 0 },
    mine: { name: 'Maden ve izabe tesisi', g: 'metal', need: 'metal', size: 0.9, months: 36, ret: 0.17, fx: 0.04, risk: 0 },
    agro: { name: 'Tahıl siloları ve liman', g: 'grain', need: 'grain', size: 0.6, months: 24, ret: 0.16, fx: 0.02, risk: -0.05 },
    steel: { name: 'Çelik fabrikası', g: 'metal', size: 1.2, months: 48, ret: 0.14, fx: 0.03, risk: 0.08, minGdp: 8 },
    dam: { name: 'Baraj ve elektrik santrali', g: null, size: 1.1, months: 60, ret: 0, fx: 0.03, risk: -0.05, bond: 1.6 },
    water: { name: 'Sulama ve liman tesisleri', g: null, dry: 1, size: 0.9, months: 48, ret: 0, fx: 0.04, risk: -0.05, bond: 1.4 }, // V0.11.2: kurak ülkede baraj yerine
    light: { name: 'Dokuma ve gıda fabrikaları', g: 'cons', size: 0.6, months: 24, ret: 0.17, fx: 0.02, risk: -0.03 }
  };
  L.DRY = { OMN: 1, JOR: 1, YEM: 1, SAU: 1, KWT: 1, LBY: 1, ARE: 1, QAT: 1, BHR: 1, PDRY: 1, YAR: 1, DJI: 1 }; // büyük akarsuyu olmayan ülkeler
  L.def = function (i) { return i.id ? L.FOR[i.k] : L.HOME[i.k]; };
  L.name = function (s, i) { return L.def(i).name + (i.id ? ' (' + CW.cname(s, i.id) + ')' : i.r && CW.HomeInv ? ' (' + CW.HomeInv.place(s, i.r) + ')' : ''); };
  L.running = function (s) { return L.list(s).filter(function (i) { return i.st === 'build'; }); };
  // Süren inşaatın ekonomiye yükü (yıllık harcama / GSYH). Yük arttıkça yeni proje pahalı ve yavaştır.
  L.load = function (s) { var g = s.econ.gdp * s.econ.P; return CW.sum(L.running(s), function (i) { return i.perR * 12 + i.perF * 12 / 1000 / E.RUB_USD * 0.5; }) / Math.max(1, g); };
  L.crowd = function (s) { return 1 + T().crowd * Math.max(0, L.load(s) - T().crowdKnee); };
  // Aynı alana yığılma: son on yılın aynı türdeki (yurt dışında aynı ülkedeki) yatırımları getiriyi düşürür
  // V0.12.1: aynı işin başka yoldan yapılmış hali (döviz projesi ya da devlet programı) da yığılma sayılır; iki kez tam kazanç vermez
  L.kin = function (s, k) { var f = s.fx || {}, n = k === 'chem' || k === 'auto' ? (f.projects || []).concat(f.built || []).filter(function (p) { return p.k === k; }).length : 0; return n + (k === 'chem' && s.flags.prog_chem !== undefined ? 0.5 : 0); };
  L.kinDim = function (s, k) { return CW.round(Math.pow(T().same, CW.sum(L.list(s), function (i) { return !i.id && i.k === k && i.st !== 'gone' ? i.sz || 1 : 0; })), 3); };
  // Çalışan yurt içi tesislerin yaşlanarak azalan gücü (büyüklük × verim)
  L.force = function (s, k) { return CW.sum(L.list(s), function (i) { return i.st === 'on' && !i.id && i.k === k ? (i.sz || 1) * i.q * Math.exp(-0.04 * (s.t - i.on) / 12) : 0; }); };
  L.fert = function (s) { return Math.min(T().fertMax, L.force(s, 'chem') * T().fert); };
  // Demiryolu ve altyapı programı limana taşımayı ucuzlatır: dış ticaretin net dövizine küçük pay
  L.port = function (s) { return Math.min(T().portMax, (L.force(s, 'rail') + (s.flags.prog_rail !== undefined && !s.econ.programs.some(function (p) { return p.id === 'rail'; }) ? 1 : 0)) * T().port); };
  L.same = function (s, k, id) { return (id ? 0 : L.kin(s, k)) + CW.sum(L.list(s).filter(function (i) { return (id ? i.id === id : !i.id && i.k === k) && s.t - i.t < 120 && i.st !== 'gone'; }), function (i) { return i.id ? 1 : i.sz || 1; }); }; // küçük tesis küçük sayılır
  // Ülke riski 0–1: istikrar, Moskova'ya güven, savaş, Amerikan ilgisi
  L.hostRisk = function (s, id, d) {
    var c = s.countries[id], r = s.rel[id], ks = CW.Know ? CW.Know.num(s, id, 'stab') : null, st = ks && !ks.hidden ? ks.v : CW.Intel.public(s, id).stab;
    return CW.clamp(0.42 + (0.55 - st) * 0.7 - r.SU.trust / 220 + (CW.World.atWar(s, id) ? 0.3 : 0) + (r.USA.trust > 25 ? 0.08 : 0) + (d ? d.risk : 0), 0.03, 0.95);
  };
  L.riskName = function (v) { return v < 0.3 ? 'güvenli' : v < 0.55 ? 'riskli' : 'büyük kumar'; };
  // V0.11.4: yurt içinde bölge verilmezse önce yer seçilir; teklif, denetim ve başlatma aynı yeri kullanır
  L.place = function (s, k, id, rep) { return id ? null : rep || (CW.HomeInv ? CW.HomeInv.site(s, k) : null); };
  L.quote = function (s, k, id, big, rep) { // big: tesisin büyüklük çarpanı (V0.11.2); rep: yurt içinde bölge (V0.11.3), bedel ve getiri bölgenin büyüklüğüne göre
    var d = id ? L.FOR[k] : L.HOME[k], e = s.econ, t = T(); if (!d) return null; rep = L.place(s, k, id, rep); var cr = L.crowd(s), dc = E.debtCost(s), n = L.same(s, k, id), dim = Math.pow(t.same, n), o = { k: k, id: id || null, name: d.name + (id ? ' (' + CW.cname(s, id) + ')' : rep ? ' (' + CW.HomeInv.place(s, rep) + ')' : ''), crowd: cr, debt: dc, dim: dim, months: Math.round(d.months * Math.sqrt(cr)) };
    if (!id) {
      big = d.res && CW.Supply ? CW.clamp(big || 1, 1, CW.TUNE.supply.homeMax) : 1; o.big = big; o.months = Math.round(o.months * (1 + CW.TUNE.supply.homeLate * (big - 1) / (CW.TUNE.supply.homeMax - 1)));
      o.sz = rep ? CW.HomeInv.size(s, rep) : 1; o.r = rep || null; var real = d.base * e.gdp / e.gdp0 * big * o.sz; o.rub = real * e.P * cr * dc * (1 - E.cmd(s, 'cheap')); o.usd = 0; o.dK = real * t.homeK * (d.kK || 1) * dim; o.risk = d.risk; o.q = d.q;
      var per = function (x) { return CW.ALPHA * o.dK * e.sec[x].out / Math.max(1, e.sec[x].K); }, gain = per(d.sec) * (1 - (d.cons || 0)) + per('consumer') * (d.cons || 0), top = real * t.homeMax * dim * 2 / (d.q[0] + d.q[1]); if (gain > top) { o.dK *= top / gain; gain = top; } o.gain = gain; if (d.cap) o.cap = real * d.cap * dim; // V0.11.2: çıkardığı mal
      o.gives = d.gives + (d.cap ? ' (yılda ' + L.range(L.rub, o.cap * d.q[0], o.cap * d.q[1]) + ' değerinde)' : '') + ': yılda yaklaşık ' + L.range(L.rub, gain * d.q[0], gain * d.q[1]) + ' ek üretim' + (d.fxOut ? ' ve ' + L.range(L.usd, gain * d.q[0] * 1000 * E.RUB_USD * d.fxOut, gain * d.q[1] * 1000 * E.RUB_USD * d.fxOut) + ' ihracat' : ''); o.takes = d.takes; return o;
    }
    var c = s.countries[id], v = CW.clamp(c.gdp * 1000 * t.size, t.sizeMin, t.sizeMax) * d.size * (big || 1), rk = L.hostRisk(s, id, d);
    o.v = v; o.usd = v * t.usdShare * cr; o.rub = v * (1 - t.usdShare) * cr / 1000 / E.RUB_USD * e.P * dc; o.riskV = rk; o.risk = L.riskName(rk); o.q = [CW.round(Math.max(0.2, 0.9 - rk * 0.9), 2), 1.3]; o.goods = v * d.ret * dim; o.fx = v * d.fx * dim;
    o.gives = (d.g ? 'yılda ' + L.range(L.usd, o.goods * o.q[0], o.goods * o.q[1]) + ' değerinde ' + L.GOODS[d.g] + ' ve ' : 'yılda ') + L.range(L.usd, o.fx * o.q[0], o.fx * o.q[1]) + ' döviz; ' + c.name + ' büyür, Moskova\'ya bağı artar' + (d.bond ? ' (barajda daha çok)' : '');
    o.takes = 'Zenginleşen ülke daha çok şey ister; Washington\'un ilgisi artar.'; return o;
  };
  // Ülkenin taşıyabileceği en büyük tesis, olağan büyüklüğün katı
  L.maxSize = function (s, k, id) { var t = T(), g = s.countries[id].gdp * 1000, v = CW.clamp(g * t.size, t.sizeMin, t.sizeMax) * L.FOR[k].size; return Math.max(1, Math.min(g * t.carry, t.sizeMax) / v); };
  L.options = function (s, id) {
    if (!id) return Object.keys(L.HOME).filter(function (k) { return (!L.HOME[k].yr || CW.year(s.t) >= L.HOME[k].yr) && (!L.HOME[k].when || L.HOME[k].when(s)); });
    var y = CW.year(s.t); return Object.keys(L.FOR).filter(function (k) { var d = L.FOR[k], c = s.countries[id]; return (!d.when || d.when(s)) && (k === 'dam' ? !L.DRY[id] : !d.dry || L.DRY[id]) && (!d.need || L.res(s, d.need, id) && L.res(s, d.need, id) - 6 <= y) && (!d.minGdp || c.gdp >= d.minGdp) && !(k === 'steel' && L.RES.metal[id]); });
  };
  L.check = function (s, k, id, big, rep) {
    var pl = L.place(s, k, id, rep); if (!id && CW.HomeInv && L.HOME[k] && !pl) return 'Buna uygun bölge yok'; if (!id && rep && (!CW.HomeInv.ok(s, rep) || !(CW.HomeInv.fit(s, k, s.reps[rep]) > 0))) return 'Bu bölgede yapılamaz'; var q = L.quote(s, k, id, big, rep); if (!q) return 'Yatırım yok'; if (L.options(s, id || null).indexOf(k) < 0) return 'Bu yatırım burada yapılamaz';
    if (L.running(s).some(function (i) { return i.k === k && (i.id || null) === (id || null) && (!rep || i.r === rep); })) return 'Aynı yatırım zaten kuruluyor';
    if (!id) return null;
    var c = s.countries[id], r = s.rel[id]; if (!c || !c.alive || !r || id === 'USA') return 'Bu ülkeye yatırım yapılamaz';
    if (CW.World.atWar(s, id)) return 'Ülke savaşta'; if (r.SU.trust < 0) return 'Yönetim Moskova\'ya güvenmiyor (güven en az 0 olmalı)';
    if (CW.isMember(s, 'NATO', id)) return 'NATO üyesi Sovyet yatırımını kabul etmez';
    if (s.econ.reserves < q.usd / q.months * 6 + 300) return 'İlk altı ayın taksiti için döviz yok (' + L.usd(q.usd / q.months * 6 + 300) + ' gerekir)';
    return null;
  };
  // offer: bakanların önerisinden başlatıldıysa hizipler taraf tutar. Bölge verilmezse en uygun bölgeye, olağan büyüklükte kurulur.
  L.start = function (s, k, id, big, rep, offer) {
    var w = L.check(s, k, id, big, rep); if (w) return CW.fail(w); var S = L.init(s), q = L.quote(s, k, id, big, rep), d = id ? L.FOR[k] : L.HOME[k], u = CW.rng(s);
    var i = { uid: ++S.n, k: k, id: id || null, g: id ? d.g : null, t: s.t, left: q.months, months: q.months, perR: q.rub / q.months, perF: q.usd / q.months, q: CW.round(q.q[0] + (q.q[1] - q.q[0]) * u, 3), st: 'build', paidR: 0, paidF: 0, got: 0, gotG: 0 };
    i.est = id ? [(q.goods + q.fx) * q.q[0], (q.goods + q.fx) * q.q[1]] : [q.gain * q.q[0], q.gain * q.q[1]]; // başlarken yazan tahmin (dış: milyon $/yıl, iç: milyar ₽/yıl)
    if (id && CW.Land) { var rg = CW.Land.site(s, id, i.g); if (rg) i.rg = rg; } if (id) { i.v = q.v; i.goods = q.goods; i.fx = q.fx; CW.remember(s, id, 'SU', 'aid', 3, 'Sovyet yatırımı: ' + d.name.toLocaleLowerCase('tr')); } else { i.dK = q.dK; if (q.cap) i.cap = q.cap; if (q.big > 1) i.big = CW.round(q.big, 2); var HI = CW.HomeInv; if (HI && (i.r = q.r)) { if (q.sz !== 1) i.sz = q.sz; if (offer) i.ofr = 1; HI.begun(s, i); } }
    S.inv.push(i); E.computeBudget(s); CW.hist(s, L.name(s, i) + ' yatırımı başladı.', 1, 'economy');
    return CW.ok(L.name(s, i) + ': inşaat başladı. Bitiş: ' + CW.dateStr(s.t + (CW.Supply ? CW.Supply.eta(s, q.months, !!id, k) : q.months)) + '.');
  };
  L.cancel = function (s, uid) {
    var i = L.running(s).filter(function (x) { return x.uid === +uid; })[0]; if (!i) return CW.fail('Süren yatırım bulunamadı'); i.st = 'gone'; i.end = s.t; i.why = 'inşaat durduruldu';
    if (i.id) CW.remember(s, i.id, 'SU', 'snub', -6, 'Moskova yatırımı yarıda bıraktı'); else if (i.r && CW.HomeInv) CW.HomeInv.stopped(s, i); E.computeBudget(s); return CW.ok(L.name(s, i) + ' durduruldu. Ödenen para geri gelmez.');
  };
  // Yıllık bütçe yükü (milyar ₽)
  L.budget = function (s) { return CW.sum(L.running(s), function (i) { return i.hold ? 0 : i.perR * 12 * (i.id || !CW.Supply ? 1 : CW.Supply.pace(s, i.k)); }) + (CW.Plant ? CW.Plant.budget(s) : 0) + (CW.Grand ? CW.Grand.budget(s) : 0); };
  // Yurt içi tesisin bugünkü yıllık ek üretimi (milyar ₽): kattığı sermayenin aşınmadan kalan kısmı × o sektörün bugünkü verimi
  L.homeNow = function (s, i) { var d = L.def(i), e = s.econ, K = i.dK * i.q * Math.exp(-0.045 * (s.t - i.on) / 12), per = function (x) { return CW.ALPHA * K * e.sec[x].out / Math.max(1, e.sec[x].K); }; return i.st !== 'on' ? 0 : per(d.sec) * (1 - (d.cons || 0)) + per('consumer') * (d.cons || 0); };
  // Çalışan dış tesisin yıllık getirisi (milyon $)
  L.yieldOf = function (s, i) { var m = i.q * (i.terms ? T().badTerms : 1) * (CW.Plant && i.id ? CW.Plant.mult(s, i) : 1); var p = CW.Market && i.p0 && i.g ? 1 + CW.TUNE.market.plant * (CW.clamp(CW.Market.price(s, i.g) / i.p0, 0.3, 3) - 1) : 1; return { goods: (i.goods || 0) * m, fx: (i.fx || 0) * m * p }; }; // V0.11.6: p0: tesis açıldığı günkü dünya fiyatı; döviz getirisi fiyatla oynar

  // ---------- Aylık adım ----------
  // fc: tahmin kopyası (rastgelelik ve bildirim yok)
  L.month = function (s, fc) {
    var S = fc ? s.loop : L.init(s); if (!S) return; var re = 0, e = s.econ, sp = CW.Cap ? CW.Cap.speed(s) : 1, Y = fc ? {} : S.yr || (S.yr = { n: 0, r: 0, g: 0, f: 0 });
    S.inv.forEach(function (i) {
      if (i.st === 'build') {
        var c = i.id && s.countries[i.id];
        if (i.id && (!c || !c.alive)) { L.gone(s, i, 'ülke ortadan kalktı', fc); return; }
        // V0.12: bu ayın bütçesi durma bilgisine göre ay başında hesaplandı. Ödenen ay ilerler, ödenmeyen ay ilerlemez; durum gelecek ay için burada yenilenir
        var held = i.hold; i.hold = i.id && CW.World.atWar(s, i.id) ? 'ülke savaşta' : i.perF > 0 && e.reserves < 300 + 2 * i.perF ? 'taksit için döviz yok' : null; if (!!held !== !!i.hold) re = 1; if (held) return;
        var mp = i.id || !CW.Supply ? 1 : CW.Supply.pace(s, i.k); if (mp < 1) i.late = CW.round((i.late || 0) + 1 - mp, 3); // V0.11.2: metal eksiği
        e.reserves -= i.perF; i.paidF += i.perF; i.paidR += i.perR * mp; i.left = CW.round(i.left - sp * mp, 2);
        if (c && !fc) CW.FX.invest(s, c, i.v / i.months, 0.5);
        if (i.left <= 0) { L.done(s, i, fc); re = 1; } return;
      }
      if (i.st === 'on' && !i.id) { var hn = L.homeNow(s, i) / 12; i.got += hn; Y.r += hn; if (L.def(i).fxOut) { var hx = hn * 1000 * E.RUB_USD * L.def(i).fxOut; e.reserves += hx; Y.f += hx; } return; }
      if (i.st === 'on' && i.id) { if (i.p0 === undefined && i.g && CW.Market && s.mkt) i.p0 = CW.round(CW.Market.price(s, i.g), 3); var h = s.countries[i.id]; if (!h || !h.alive) { L.gone(s, i, 'ülke ortadan kalktı', fc); return; } var y = L.yieldOf(s, i); i.got += y.fx / 12; i.gotG += y.goods / 12; Y.f += y.fx / 12; Y.g += y.goods / 12; }
    });
    if (CW.Plant && CW.Plant.month(s, fc)) re = 1; // V0.11.6: eskime ve yenileme
    if (CW.Grand) { if (CW.Grand.month(s, fc)) re = 1; if (!fc) CW.Grand.tell(s); } // V0.12.1: büyük ulusal işler
    if (re) E.computeBudget(s); // V0.12: biten ya da duran iş bütçede bir ay daha gider görünmez
    if (fc) return;
    Y.n++; if (s.t % 12 === 0) L.yearNote(s, Y);
    if (s.t % 3 === 0) { L.debtMonth(s); L.hoardMonth(s); }
    if (s.t % 6 === 0) L.review(s); if (s.t % 12 === 5) L.usInvest(s);
    if (S.inv.length > 160) S.inv = S.inv.filter(function (i) { return i.st !== 'gone' || s.t - i.end < 120; });
  };
  // V0.11.1: her ocakta tek satır; tesisler geçen yıl ne kazandırdı
  L.yearTxt = function (Y) { return [Y.r > 0.005 ? L.rub(Y.r) + ' ek üretim' : '', Y.g > 0.5 ? L.usd(Y.g) + ' değerinde mal' : '', Y.f > 0.5 ? L.usd(Y.f) + ' döviz' : ''].filter(Boolean).join(', '); };
  L.yearNote = function (s, Y) {
    var S = s.loop, tx = L.yearTxt(Y), y = CW.year(s.t) - 1; S.yr = { n: 0, r: 0, g: 0, f: 0 }; if (!tx) return; S.last = { y: y, n: Y.n, r: CW.round(Y.r, 3), g: CW.round(Y.g, 1), f: CW.round(Y.f, 1) };
    CW.note(s, 'economy', 'Tesislerimiz ' + y + ' yılında kazandırdı: ' + tx, (Y.n < 12 ? 'Hesap yılın son ' + Y.n + ' ayını kapsar. ' : '') + (CW.Plant ? CW.Plant.yearTxt(s) : '') + L.list(s).filter(function (i) { return i.st === 'on'; }).length + ' tesis çalışıyor. Ayrıntı Yatırımlar sekmesinde.', 'invest');
  };
  // Biten yatırımın sonucu: { name, uid, real, est, d: beklenenin ortasından farkı (oran), use, txt }
  L.result = function (s, i) {
    var F = i.id ? L.usd : L.rub, d = L.def(i), m = i.est ? (i.est[0] + i.est[1]) / 2 : 0;
    return { uid: i.uid, id: i.id, name: L.name(s, i), real: i.real, txt: F(i.real), est: i.est ? L.range(F, i.est[0], i.est[1]) : null, d: m > 0 ? i.real / m - 1 : null, use: i.id ? (i.g ? 'Bize ' + L.GOODS[i.g] + ' satar: ' + L.USE[i.g] : i.k === 'water' ? 'Ülkeye su ve liman kazandırır' : 'Ülkeye elektrik verir') + '; ' + CW.cname(s, i.id) + ' ile bağ güçlenir' : d.gives };
  };
  L.finished = function (s, after) { return L.list(s).filter(function (i) { return i.st === 'on' && i.on > after && i.real !== undefined; }).map(function (i) { return L.result(s, i); }); };
  // Bütçenin kalıcı dengesi ile süren projelerin geçici yükü (milyar ₽/yıl). end: son projenin tahminî bitişi
  L.split = function (s) {
    var e = s.econ, sp = CW.Cap ? Math.max(0.2, CW.Cap.speed(s)) : 1, mp = CW.Supply ? CW.Supply.pace(s) : 1, A = [], add = function (k, name, v, left) { if (v > 0.0005) A.push({ k: k, name: name, v: v, end: s.t + Math.max(1, Math.ceil(left)) }); };
    L.running(s).forEach(function (i) { add('inv', L.name(s, i), i.hold ? 0 : i.perR * 12 * (i.id || !CW.Supply ? 1 : CW.Supply.pace(s, i.k)), i.left / sp / (i.id || !CW.Supply ? 1 : CW.Supply.pace(s, i.k))); });
    if (CW.Plant) CW.Plant.rows(s).forEach(function (x) { add('ren', x.name, x.v, x.left); }); // V0.12: yenileme de geçici yüktür
    if (CW.Grand) CW.Grand.rows(s).forEach(function (x) { add('grand', x.name, x.v, x.left); });
    e.programs.forEach(function (p) { add('prog', E.PROG[p.id] ? E.PROG[p.id].name : p.id, p.cost, p.left / sp / mp); });
    s.sci.active.forEach(function (p) { var d = CW.DATA.projects.filter(function (x) { return x.id === p.id; })[0]; if (d) add('sci', d.name, d.cost / d.months * 12, (1 - p.prog) * d.months / sp / (CW.Supply && CW.Supply.arms(d) ? mp : 1)); });
    var temp = CW.sum(A, function (x) { return x.v; }), bal = (e.budget || {}).bal || 0, last = A.slice().sort(function (a, b) { return b.end - a.end; })[0];
    return { bal: bal, temp: temp, perm: bal + temp, rows: A.sort(function (a, b) { return b.v - a.v; }), last: last || null };
  };
  L.gone = function (s, i, why, fc) { i.st = 'gone'; i.end = s.t; i.why = why; if (!fc) CW.note(s, 'economy', 'Yatırım kayboldu: ' + L.name(s, i), 'Neden: ' + why + '.', 'economy'); };
  L.done = function (s, i, fc) {
    i.st = 'on'; i.on = s.t; i.left = 0; var e = s.econ, d = L.def(i), good = i.q >= 1.1 ? 'Beklenenden iyi çalışıyor.' : i.q >= 0.75 ? 'Beklendiği gibi çalışıyor.' : i.q >= 0.5 ? 'Beklenenin altında kaldı.' : 'Hayal kırıklığı: tesis kapasitesinin çok altında çalışıyor.', tx;
    if (!i.id) {
      e.sec[d.sec].K += i.dK * i.q * (1 - (d.cons || 0)); if (d.cons) e.sec.consumer.K += i.dK * i.q * d.cons; if (i.k === 'rail') e.tfp *= 1 + 0.002 * i.q; if (i.k === 'tool') e.tfp *= 1 + T().toolTfp * i.q * (i.sz || 1); if (i.k === 'elec' && s.sci.dif) ['industry', 'computing'].forEach(function (f) { if (s.sci.dif[f] !== undefined) s.sci.dif[f] = Math.min(s.sci.lvl[f], s.sci.dif[f] + 0.08 * i.q); });
      i.real = L.homeNow(s, i); tx = 'Yılda ' + L.rub(i.real) + ' ek üretim' + (i.est ? ' (beklenen ' + L.range(L.rub, i.est[0], i.est[1]) + ')' : '') + ': ' + d.gives + '.'; if (i.r && CW.HomeInv) tx += ' ' + CW.HomeInv.done(s, i);
    } else {
      var c = s.countries[i.id], y = L.yieldOf(s, i); if (!fc) { c.dep = CW.clamp((c.dep || 0) + 4 * (d.bond || 1), 0, 100); s.rel[i.id].SU.econ = Math.min(100, s.rel[i.id].SU.econ + 5 * (d.bond || 1)); CW.remember(s, i.id, 'SU', 'aid', CW.round(4 * (d.bond || 1), 1), d.name + ' açıldı'); }
      i.real = y.goods + y.fx; tx = 'Yılda ' + (i.g ? L.usd(y.goods) + ' değerinde ' + L.GOODS[i.g] + ' ve ' : '') + L.usd(y.fx) + ' döviz getirecek.';
    }
    if (fc) return; CW.note(s, 'economy', L.name(s, i) + ' çalışmaya başladı', good + ' ' + tx, 'economy'); CW.hist(s, L.name(s, i) + ' çalışmaya başladı.', 1, 'economy');
  };
  // Müttefik uzaklaşınca dört sonuç. Statü değişimi tek başına kopuş yaratmaz; belirleyici olan güvendir.
  L.fate = function (s, id) { var c = s.countries[id], r = s.rel[id]; if (!c || !r) return 'on'; var v = r.SU.trust + (NEAR[c.suStatus] ? 15 : 0), t = T(); return v < t.seize ? 'seized' : v < t.buy ? 'bought' : v < t.terms ? 'terms' : 'on'; };
  L.review = function (s, only) {
    var by = {}; L.list(s).forEach(function (i) { if (i.id && (i.st === 'on' || i.st === 'build') && (!only || i.id === only)) (by[i.id] = by[i.id] || []).push(i); });
    Object.keys(by).forEach(function (id) {
      var f = L.fate(s, id), A = by[id], c = s.countries[id], nm = A.map(function (i) { return L.def(i).name.toLocaleLowerCase('tr'); }).join(', '); if (!c || !c.alive) return;
      if (f === 'on') { var b = A.filter(function (i) { return i.terms; }); if (b.length && s.rel[id].SU.trust > T().terms + 12) { b.forEach(function (i) { i.terms = 0; }); CW.note(s, 'economy', c.name + ' ortaklık şartlarını düzeltti', 'Tesisler: ' + nm + '. Getiri eski düzeyine döndü.', 'country:' + id); } else if (only) CW.note(s, 'economy', c.name + ' ortaklığı sürdürüyor', 'Siyasi yakınlık azaldı, ama tesislerimiz çalışmaya devam ediyor: ' + nm + '.', 'country:' + id); return; }
      if (f === 'terms') { var n = A.filter(function (i) { return !i.terms; }); if (!n.length) return; n.forEach(function (i) { i.terms = 1; }); CW.note(s, 'economy', c.name + ' ortaklık şartlarını ağırlaştırdı', 'Tesisler: ' + nm + '. Getiri %' + CW.fmt((1 - T().badTerms) * 100) + ' azaldı. Güven toparlanırsa eski şartlar döner.', 'country:' + id, true); return; }
      var paid = 0; A.forEach(function (i) { if (f === 'bought' && i.st === 'on') paid += i.v * i.q * T().buyout; i.st = 'gone'; i.end = s.t; i.why = f === 'bought' ? 'ülke satın aldı' : 'kamulaştırıldı'; });
      if (f === 'bought') { paid = Math.min(paid, c.gdp * 1000 * 0.03); s.econ.reserves += paid; A[0].sold = paid; CW.note(s, 'economy', c.name + ' Sovyet tesislerini satın aldı', 'Tesisler: ' + nm + '. Karşılığında ' + L.usd(paid) + ' ödendi.', 'country:' + id, true); CW.hist(s, c.name + ' Sovyet tesislerini satın aldı.', 2, 'economy'); }
      else { CW.remember(s, 'SU', id, 'violation', -12, c.name + ' Sovyet tesislerini kamulaştırdı'); s.culture.prestige -= 2; CW.tens(s, 1); CW.note(s, 'economy', c.name + ' Sovyet tesislerini kamulaştırdı', 'Tesisler: ' + nm + '. Karşılık ödenmedi. Güven onarılmadan yeni yatırım yapılamaz.', 'country:' + id, true); CW.hist(s, c.name + ' Sovyet tesislerini kamulaştırdı.', 2, 'economy'); }
      E.computeBudget(s);
    });
  };

  // ---------- Bir ülkenin bize kattığı değer ve Washington ----------
  // Yıllık net değer (milyon $): ticaretin kazancı ve tesislerin getirisi
  L.worthAll = function (s) { var F = L.flows(s), o = {}; F.rows.forEach(function (r) { o[r.id] = (o[r.id] || 0) + r.net * 1000 * E.RUB_USD; }); L.list(s).forEach(function (i) { if (i.id && i.st === 'on') o[i.id] = (o[i.id] || 0) + L.yieldOf(s, i).fx; if (i.id && i.st === 'build') o[i.id] = (o[i.id] || 0) + i.v * 0.05; }); return o; };
  // Hedef puanı: değer × koparma ihtimali. Sağlam ortak zor hedeftir, ama çok değerliyse yine denenir.
  L.usScore = function (s, W) {
    var tot = CW.sum(Object.values(W)) || 1, o = {}; Object.keys(W).forEach(function (id) { var c = s.countries[id], r = s.rel[id]; if (!c || !r || c.suStatus === 'satellite') return; var pull = CW.clamp(0.5 - r.SU.trust / 140 + r.USA.trust / 200 + (0.5 - c.stab) * 0.5, 0.12, 0.95); o[id] = T().usWeight * Math.sqrt(W[id] / tot) * pull * CW.clamp(W[id] / T().usFloor, 0, 1) * (s.prot > 0.02 && CW.Influence.leans(s, id) ? 1 + CW.TUNE.prot.offer * s.prot : 1); }); return o;
  };
  // Washington'un kendi yatırımları: yılda en çok bir tane, bütçesi kadar; bazısı tutmaz.
  L.usInvest = function (s) {
    var S = L.init(s), b = CW.Statesmanship && CW.Statesmanship.usBudget ? CW.Statesmanship.usBudget(s) : null; if (!b || b.cash < T().usInv) return;
    var W = L.worthAll(s), sc = L.usScore(s, W), c = Object.values(s.countries).filter(function (x) { return x.alive && x.id !== 'USA' && x.id !== 'SU' && s.rel[x.id] && x.gov !== 'communist' && s.rel[x.id].USA.trust > -20 && !CW.World.atWar(s, x.id) && !(CW.USStrat && CW.USStrat.avoid(s, x.id)) && !S.us.some(function (u) { return u.id === x.id && s.t - u.t < 96; }) && !(x.region === 'europe' && s.rel[x.id].USA.trust > 40); })
      .map(function (x) { return { c: x, p: (sc[x.id] || 0) + (L.good(s, x.id) === 'oil' ? 0.8 : 0) + Math.log(1 + x.gdp) * 0.3 }; }).sort(function (p, q) { return q.p - p.p || (p.c.id < q.c.id ? -1 : 1); })[0]; if (!c) return;
    c = c.c; var v = Math.min(b.cash * 0.5, CW.clamp(c.gdp * 12, 20, 600)), ok = !CW.chance(s, CW.clamp(0.15 + (0.75 - c.stab) * 0.6 + s.rel[c.id].SU.trust / 300, 0.1, 0.7)); // istikrarsız ya da bize yakın ülkede Amerikan yatırımı daha sık tutmaz
    b.cash -= v; b.spent += v;
    S.us.push({ id: c.id, t: s.t, v: CW.round(v, 1), ok: ok ? 1 : 0 }); if (S.us.length > 40) S.us.shift();
    if (ok) { c.gdp *= 1 + v / 1000 / Math.max(1, c.gdp) * 0.6; s.rel[c.id].USA.trust = Math.min(100, s.rel[c.id].USA.trust + 4); } else s.rel[c.id].USA.trust = Math.max(-100, s.rel[c.id].USA.trust - 2);
    // Tutan yatırım bize değer katan bir ülkedeyse ardından rakip teklif gelir: karşıla, pazarı aç ya da bırak
    var U = s.uss; if (ok && U && (W[c.id] || 0) >= T().rivalFloor && (S.rvT === undefined || s.t - S.rvT >= T().rivalGap) && !(U.rv && U.rv[c.id] !== undefined && s.t - U.rv[c.id] < 96) && c.suStatus !== 'satellite' && s.rel[c.id].SU.trust > -20 && s.rel[c.id].USA.trust < 45 && !s.crisis && !CW.Events.busy(s)) { S.rvT = U.evT = s.t; U.rv = U.rv || {}; U.rv[c.id] = s.t; CW.Events.queue(s, 'us_rival', { cid: c.id, why: c.name + ' ile ticaret ve tesisler bize yılda ' + L.usd(W[c.id]) + ' kazandırıyor' }); return; }
    if ((W[c.id] || 0) >= T().usFloor) CW.note(s, 'intel', 'Washington ' + CW.ek(c.name, 'e') + ' yatırım yapıyor', 'Bu ülke bize yılda ' + L.usd(W[c.id]) + ' değer katıyor. ' + (ok ? 'Amerikan sermayesi iyi karşılandı.' : 'Yatırım yerel tepkiyle karşılaştı ve tutmadı.'), 'country:' + c.id);
  };

  // ---------- Petrol fiyatı ----------
  // Bizim açtırdığımız sahalar dünya arzını büyütür ve fiyatı düşürür
  L.oilExtra = function (s) { return CW.sum(L.list(s), function (i) { return i.st !== 'on' ? 0 : i.k === 'refinery' ? i.v * i.q * 0.3 : i.k === 'oilfield' ? i.dK * i.q * 1000 * E.RUB_USD * 0.12 : 0; }); };
  L.oilMult = function (s) { var x = L.oilExtra(s); return x > 0 ? 1 / (1 + T().oilSupply * x / (T().oilWorld * Math.pow(1.045, s.t / 12))) : 1; };
  L.oilWhy = function (s) {
    var e = s.econ, tg = CW.World.oilTarget(s), m = L.oilMult(s), f = s.flags, y = function (k) { return f[k] !== undefined && s.t - f[k] < 60; };
    var dir = tg > e.oilIdx * 1.02 ? 1 : tg < e.oilIdx * 0.98 ? -1 : 0, opec = s.orgs.OPEC && s.orgs.OPEC.active && s.orgs.OPEC.pricePol > 0.02;
    var K = CW.Market ? CW.Market.terms(s, 'oil') : [], big = K.slice().sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); })[0] || ['', 0], glut = big[0] === 'resp' && big[1] < -0.15, slow = big[0] === 'boom' && big[1] < -0.1, fast = big[0] === 'boom' && big[1] > 0.1, dry = big[0] === 'resp' && big[1] > 0.1, war = K.some(function (x) { return x[0] === 'war' && x[1] > 0.05; });
    var why = y('oilWar') ? 'üreticiler kısıntıda anlaşamadı, arz talebi aştı' : dir < 0 ? (glut ? 'yüksek fiyat yeni sahalar açtırdı ve tasarrufu artırdı' : m < 0.97 ? 'açtığımız yeni sahalar arzı büyüttü' : slow ? 'dünya ekonomisi yavaşladı' : f.oilShock !== undefined ? 'petrol krizinin etkisi sönüyor' : 'arz talepten hızlı artıyor') : y('oilShock2') || y('oilShock') ? 'petrol krizi arzı kıstı' : dir > 0 && war ? 'savaş üretimin bir bölümünü durdurdu' : dir > 0 && fast ? 'dünya ekonomisi hızlı büyüyor' : dir > 0 && dry ? 'düşük fiyat yıllarında yeni saha açılmadı' : opec ? 'OPEC üretimi kısıyor' : dir > 0 ? 'talep arzdan hızlı artıyor' : 'arz ve talep dengeli';
    return { p: e.oilIdx, dir: dir, why: why, ours: 1 - m };
  };

  // ---------- Ruble ve döviz ----------
  // Döviz → ruble: mal alınıp içeride satılır (raf dolar, fazla para çekilir). Ruble → döviz: ihracata mal ayrılır (pahalı ve yılda sınırlı).
  L.fxLeft = function (s) { var S = L.init(s), y = CW.year(s.t), g = s.econ.gdp * s.econ.P * T().toFxCap; return Math.max(0, g - (S.cy === y ? S.cv || 0 : 0)); };
  L.convQuote = function (s, dir, amt) {
    var t = T(), e = s.econ; amt = +amt; if (!(amt > 0) || !isFinite(amt)) return { why: 'Pozitif bir tutar gerekli' };
    if (dir === 'rub') { var r = amt / 1000 / E.RUB_USD * e.P * t.toRub; return { give: L.usd(amt), get: L.rub(r), r: r, why: amt > Math.max(0, e.reserves - CW.FX.target(s)) ? 'Rezerv güvenlik hedefinin altına iner' : r > e.gdp * e.P * 0.02 ? 'İç piyasa bir ayda bu kadar malı ememez (en çok ' + L.usd(e.gdp * 0.02 * 1000 * E.RUB_USD / t.toRub) + ')' : null, txt: 'Bu dövizle mal alınıp içeride satılır: raflar dolar, halkın elindeki fazla para azalır.' }; }
    var d = amt / e.P * 1000 * E.RUB_USD * t.toFx; return { give: L.rub(amt), get: L.usd(d), d: d, why: amt > L.fxLeft(s) ? 'Bu yıl en çok ' + L.rub(L.fxLeft(s)) + ' çevrilebilir' : null, txt: 'Bu para kadar mal raflardan ihracata ayrılır: döviz pahalıya gelir, raflar biraz boşalır.' };
  };
  L.convert = function (s, dir, amt) {
    var q = L.convQuote(s, dir, amt), e = s.econ, S = L.init(s); if (q.why) return CW.fail(q.why); amt = +amt;
    if (dir === 'rub') { e.reserves -= amt; e.treasury = (e.treasury || 0) + q.r; e.M = Math.max(10, e.M - q.r); L.sweep(s); S.goods = (S.goods || 0) + amt / 1000 / E.RUB_USD; }
    else { var y = CW.year(s.t); S.cv = (S.cy === y ? S.cv || 0 : 0) + amt; S.cy = y; L.pay(s, amt); e.M += amt; e.reserves += q.d; S.goods = (S.goods || 0) - amt / e.P; }
    E.computeBudget(s); return CW.ok(q.give + ' karşılığında ' + q.get + ' alındı.');
  };
  // Hazineden ödeme: yetmeyen kısım kendiliğinden iç borç olur
  L.pay = function (s, amt) { var e = s.econ, c = Math.min(Math.max(0, e.treasury || 0), amt); e.treasury = (e.treasury || 0) - c; if (amt - c > 1e-9) { E.addDomestic(s, amt - c, 'Hazine borcu', 120); e.domDebt = CW.sum(e.debt, function (d) { return d.kind === 'dom' ? d.principal : 0; }); } };
  // Artı hazine, eksi borç (milyar ₽)
  L.net = function (s) { var e = s.econ; return Math.max(0, e.treasury || 0) - (e.domDebt || 0); };
  // Biriken fazla önce borcu azaltır (küçük bir kasa payı kalır)
  L.sweep = function (s) {
    var e = s.econ, keep = e.gdp * e.P * T().till, x = (e.treasury || 0) - keep; if (x <= 0 || !(e.domDebt > 0)) return 0; var left = x; // yalnız kendiliğinden doğan borç; oyuncunun çıkardığı tahvil vadesinde ödenir
    e.debt.filter(function (d) { return d.kind === 'dom' && d.auto && d.principal > 0; }).sort(function (a, b) { return b.rate - a.rate || (String(a.id) < String(b.id) ? -1 : 1); }).forEach(function (d) { var p = Math.min(left, d.principal); d.principal -= p; left -= p; if (d.principal < 1e-9) { d.principal = 0; d.left = 0; } });
    x -= left; e.treasury -= x; e.M += x * T().sweepM; e.debt = e.debt.filter(function (d) { return d.left > 0 && d.principal > 0; }); e.domDebt = CW.sum(e.debt, function (d) { return d.kind === 'dom' ? d.principal : 0; }); return x;
  };

  // ---------- Maliye Bakanı'nın borç dosyası ----------
  // Borç eşikleri geçilirken ve açık sürerken gelir (0,4 / 0,6 / 0,8; her eşik bir kez, borç eşiğin altına inerse yeniden). Kendiliğinden kesinti yapılmaz.
  L.aidMult = function (s) { return s.flags.aidCut !== undefined && s.t < s.flags.aidCut ? T().cutAid : 1; };
  L.debtRatio = function (s) { return (s.econ.domDebt || 0) / Math.max(1, s.econ.gdp * s.econ.P); };
  L.CUTS = {
    defense: function (s) { var P = s.econ.policy; P.defense = Math.max(0.03, P.defense - T().cutDefense); },
    aid: function (s) { s.flags.aidCut = s.t + T().cutMonths; },
    none: function () { }
  };
  // Seçeneğin beş yıl sonraki sonucu: rastgelelik yok, durum değişmez
  L.debtView = function (s, k) { var F = CW.Forecast, c = F.clone(s); c.decisions = []; L.CUTS[k](c); E.computeBudget(c); for (var m = 0; m < 60; m++) F.step(c); return [CW.round(L.debtRatio(c), 3), CW.round(1 - c.econ.shortage, 3)]; };
  L.debtMonth = function (s) {
    var S = L.init(s), e = s.econ, g = Math.max(1, e.gdp * e.P), r = L.debtRatio(s), st = T().debtSteps, n = st.filter(function (x) { return r >= x; }).length;
    if (S.dStep === undefined) S.dStep = 0; if (n < S.dStep && r < st[S.dStep - 1] - 0.05) S.dStep = n;
    if (n <= S.dStep || !e.budget || e.budget.bal > -T().debtDef * g || s.crisis || (S.dT !== undefined && s.t - S.dT < T().debtGap) || !CW.Forecast || CW.Events.busy(s)) return;
    S.dStep = n; S.dT = s.t; CW.Events.queue(s, 'debt_plan', { r: CW.round(r, 3), gap: CW.round(-e.budget.bal / g, 3), v: { defense: L.debtView(s, 'defense'), aid: L.debtView(s, 'aid'), none: L.debtView(s, 'none') } });
  };
  var after = function (x, k) { var v = x && x.v && x.v[k]; return v ? ' Beş yıl sonra tahmin: borç ekonominin ' + CW.ek('%' + CW.fmt(v[0] * 100), 'si') + ', raflar %' + CW.fmt(Math.floor(v[1] * 100)) + ' dolu.' : ''; };
  CW.Events.DEFS.debt_plan = { id: 'debt_plan', cat: 'economy', critical: false, repeat: true, defIdx: 2, title: 'Maliye Bakanı: borç büyüyor', cond: function () { return false; },
    text: function (s, x) { return 'İç borç ekonominin ' + CW.ek('%' + CW.fmt((x.r || 0) * 100), 'sine') + ' ulaştı ve bütçe her yıl ekonominin ' + CW.ek('%' + CW.fmt((x.gap || 0) * 100, 1), 'si') + ' kadar açık veriyor. Borç ekonominin %80\'ini aşınca yeni tahvile alıcı bulmak zorlaşır, açık para basılarak kapanır ve raflar boşalır. ' + (E.debtTarget(s) >= 0.005 ? 'Şimdiden yatırıma gidecek paranın ' + CW.ek('%' + CW.fmt(E.debtTarget(s) * 100, 1), 'sini') + ' tahviller çekiyor ve yeni projeler %' + CW.fmt((E.debtCost(s) - 1) * 100) + ' pahalı. ' : '') + 'Bakanlık iki tasarruf yolu öneriyor.'; },
    opts: function (s, x) { return [
      { t: 'Savunmayı kıs (ekonominin 2 puanı)', ok: function (s2) { return s2.econ.policy.defense <= 0.035 ? 'Savunma zaten en alt düzeyde' : null; }, now: 'Ordu hoşnutsuz olur, askerî güç zamanla azalır.', later: 'Kesinti siz değiştirene kadar sürer.' + after(x, 'defense'), eff: function (s2) { L.CUTS.defense(s2); CW.Politics.factionShock(s2, { mil: -7, hard: -3, techno: 3 }); E.computeBudget(s2); CW.hist(s2, 'Borç yükü yüzünden savunma harcaması kısıldı.', 2, 'economy'); } },
      { t: 'Müttefik yardımını üçte bir azalt (5 yıl)', ok: function (s2) { return L.aidMult(s2) < 1 ? 'Kesinti zaten yürürlükte' : null; }, now: 'Uydular ve yardım alan ülkeler güven kaybeder.', later: 'Beş yıl sonra yardım eski düzeyine döner.' + after(x, 'aid'), eff: function (s2) { L.CUTS.aid(s2); var ids = {}; E.allyCost(s2).forEach(function (a) { ids[a.id] = 1; }); if (CW.Diplomacy.suAidBy) Object.keys(CW.Diplomacy.suAidBy(s2)).forEach(function (id) { ids[id] = 1; }); Object.keys(ids).forEach(function (id) { if (s2.rel[id]) CW.remember(s2, id, 'SU', 'snub', -6, 'Moskova yardımı kıstı'); }); E.computeBudget(s2); CW.hist(s2, 'Borç yükü yüzünden müttefik yardımı kısıldı.', 2, 'economy'); } },
      { t: 'Böyle devam et', now: 'Hiçbir şey kesilmez.', later: 'Borç büyümeyi sürdürürse bakanlık bir sonraki eşikte yeniden gelir.' + after(x, 'none'), eff: function () { } }
    ]; } };

  // ---------- Maliye Bakanı: kasada biriken para ----------
  L.HOARD = {
    pay: function (s) { var e = s.econ, x = L.hoardFree(s) * 0.6; e.treasury -= x; e.M += x; return x; },
    build: function (s) { ['factory', 'housing'].forEach(function (k) { if (!L.check(s, k)) L.start(s, k); }); var x = L.hoardFree(s) * 0.25; s.econ.treasury -= x; s.econ.M += x; return x; },
    none: function () { return 0; }
  };
  L.hoardFree = function (s) { return Math.max(0, (s.econ.treasury || 0) - s.econ.gdp * s.econ.P * T().hoardKeep); };
  L.hoardMonth = function (s) {
    var S = L.init(s), e = s.econ, g = Math.max(1, e.gdp * e.P); if ((e.treasury || 0) < T().hoard * g || E.slack(e) <= 0 || s.crisis || (S.hT !== undefined && s.t - S.hT < T().hoardGap) || CW.Events.busy(s)) return;
    S.hT = s.t; CW.Events.queue(s, 'hoard_plan', { r: CW.round(e.treasury / g, 3), lack: CW.round(-e.overhang, 3), pay: CW.round(L.hoardFree(s) * 0.6, 1), build: CW.round(L.hoardFree(s) * 0.25, 1) });
  };
  CW.Events.DEFS.hoard_plan = { id: 'hoard_plan', cat: 'economy', critical: false, repeat: true, defIdx: 0, title: 'Maliye Bakanı: kasada para birikti', cond: function () { return false; },
    text: function (s, x) { return 'Hazinede ekonominin ' + CW.ek('%' + CW.fmt((x.r || 0) * 100), 'si') + ' kadar para birikti. Bu para halkın elinden çekildi: insanların elindeki para, satılacak malın gerektirdiğinden %' + CW.fmt((x.lack || 0) * 100) + ' az. Mallar satılmıyor, fabrikalar yavaşlıyor, vergi geliri düşüyor.'; },
    opts: function (s, x) { return [
      { t: 'Ücret ve emekli maaşlarına dağıt (' + CW.fmt(x.pay || 0, 1) + ' milyar ₽)', now: 'Halk memnun olur, satışlar canlanır.', later: 'Bütçe fazlası sürerse para yeniden birikir.', eff: function (s2) { var p = L.HOARD.pay(s2), k = Math.min(3, p / Math.max(1, s2.econ.gdp * s2.econ.P) * 40); Object.values(s2.reps).forEach(function (r) { if (r.status === 'member') r.sat = Math.min(100, r.sat + k); }); E.computeBudget(s2); CW.hist(s2, 'Biriken hazine ücret ve emekli maaşlarına dağıtıldı.', 1, 'economy'); } },
      { t: 'Yatırıma ayır: fabrika ve konut', now: 'İki yurt içi yatırım başlar, hazırlık için ' + CW.fmt(x.build || 0, 1) + ' milyar ₽ hemen harcanır.', later: 'Raflara mal ve konut gelir; etkisi birkaç yıl alır.', eff: function (s2) { L.HOARD.build(s2); E.computeBudget(s2); CW.hist(s2, 'Biriken hazine fabrika ve konuta ayrıldı.', 1, 'economy'); } },
      { t: 'Kasada tut', now: 'Zor günler için birikim kalır.', later: 'Satışlar ve büyüme yavaş kalmayı sürdürür.', eff: function () { } }
    ]; } };
})();
