// V0.11.2: büyüyen sanayi mal ister (CW.Supply). Tasarım: docs/TASARIM_0.11.md, bölüm 13.2.
// - Metal ihtiyacı ağır sanayi, savunma ve elektronikle; tahıl nüfus ve gelirle; uranyum santral ve başlık sayısıyla büyür.
// - Yerli üretim yalnız yatırımla artar. Olağan açığı bakanlık dövizle alır; kalan açık ilgili sektörün yatırımını verimsizleştirir (büyüme yavaşlar, üretim düşmez).
// - Rastgelelik kullanmaz. Durum s.econ.res'tedir ve yalnız aylık adımda yazılır; view ve fixes yalnız okur.
// Birim: milyar ₽/yıl (1953 fiyatı). Katsayılar KALİBRASYON değerleridir (CW.TUNE.supply).
(function () {
  'use strict';
  var R = CW.Supply = {}, L = CW.Loop, E = CW.Economy, T = function () { return CW.TUNE.supply; };
  var KEYS = R.KEYS = ['metal', 'iron', 'grain', 'uran'], SIDE = { uran: 1, iron: 1 }, mem = function (s, id) { return !!(s.reps[id] && s.reps[id].status === 'member'); };
  R.NAME = { iron: 'Kömür ve demir', metal: 'Metal', grain: 'Tahıl', uran: 'Uranyum' };
  R.SECT = { iron: 'ağır sanayi ve altyapı', metal: 'ağır sanayi, savunma ve elektronik', grain: 'gıda ve raflar', uran: 'nükleer enerji' };
  L.GOODS.uran = 'uranyum'; L.USE.uran = 'santralleri ve silah programını besler';
  // Doğrulanmış uranyum merkezlerinin ülkeleri ve yılları (docs/BOLGE_DOGRULAMA_0.11.md)
  L.RES.uran = { DDR: 1947, CSK: 1945, CAN: 1955, NER: 1971, NAM: 1976 };
  // V0.11.6: kömür ve demir. Ülkelerle ticarette asıl malın yanında gelir (uranyum gibi); ülkenin sattığı ana mal değişmez
  L.GOODS.iron = 'kömür ve demir'; L.USE.iron = 'ağır sanayiyi ve altyapıyı besler';
  L.RES.iron = { POL: 1850, BRD: 1850, IND: 1900, CHN: 1918, BRA: 1942, CAN: 1954, AUS: 1966 };
  // cap: bedelin her milyar ₽'sine yılda kaç milyar ₽ değerinde mal. Sermaye payı düşüktür (kK): asıl getirisi maldır.
  L.HOME.mining = { met: 0.2, name: 'Maden ve metalurji kombinası', sec: 'heavy', kK: 0.5, base: 2.6, months: 48, q: [0.6, 1.3], res: 'metal', cap: 0.085, risk: 'riskli', gives: 'Norilsk ve Cezkazgan\'da metal üretimi', takes: 'Pahalı ve yavaş; yataklar yıllar içinde fakirleşir.' };
  L.HOME.irrig = { met: 0.2, name: 'Sulama ve tahıl siloları', sec: 'agri', kK: 1, base: 2.2, months: 36, q: [0.7, 1.2], res: 'grain', risk: 'riskli', gives: 'tahıl üretimi', takes: 'Kötü hasadı önlemez, yalnız tabanı yükseltir.' };
  L.HOME.umine = { name: 'Uranyum madeni', sec: 'energy', kK: 0.4, base: 0.9, months: 42, q: [0.6, 1.3], res: 'uran', cap: 0.045, risk: 'riskli', gives: 'Kazakistan\'da uranyum üretimi', takes: 'Yalnız santral ve silah programı sürerse işe yarar.', when: function (s) { return R.seen(s, 'uran'); } };
  L.FOR.umine = { name: 'Uranyum madeni', g: 'uran', need: 'uran', size: 0.25, months: 36, ret: 0.17, fx: 0.02, risk: 0.05, when: function (s) { return R.seen(s, 'uran'); } };

  var tight = function (s) { return R.need(s, 'iron') > T().ironTight * R.own(s, 'iron'); }; // seçenek yalnız kaynak daralınca görünür
  L.HOME.coal = { met: 0.2, name: 'Kömür ve demir havzası', sec: 'heavy', kK: 0.5, base: 2.6, months: 42, q: [0.7, 1.2], res: 'iron', cap: 0.11, risk: 'riskli', gives: 'Kursk ve Kuznetsk\'ta kömür ve demir üretimi', takes: 'Pahalı ve yavaş; eski ocaklar yıllar içinde fakirleşir.', when: tight };
  L.FOR.ironmine = { name: 'Kömür ve demir madeni', g: 'iron', need: 'iron', size: 0.9, months: 36, ret: 0.17, fx: 0.03, risk: 0, when: tight };

  // ---------- İhtiyaç ve yerli üretim ----------
  var plants = function (s) { var y = 0, f = function (t) { return Math.min(T().plantMax, 1 + T().plantGrow * Math.max(0, s.t - t) / 12); }; if (s.sci.done.indexOf('npp') >= 0) y += f(s.flags.nppT === undefined ? s.t : s.flags.nppT); if (s.flags.prog_nuclear !== undefined) y += f(s.flags.prog_nuclear); return y; };
  R.need = function (s, k) {
    var t = T(), x = s.econ.sec, th = Math.exp(-t.thrift * s.t / 12); // teknoloji ilerledikçe aynı üretim daha az metal ister
    if (k === 'metal') { var el = s.sci.dif && s.sci.dif.computing !== undefined ? s.sci.dif.computing : s.sci.lvl.computing; return (t.heavy * x.heavy.out + t.defense * x.defense.out + t.elec * x.consumer.out * el) * th + t.build * R.works(s); }
    if (k === 'iron') return (t.ironHeavy * x.heavy.out + t.ironInfra * x.infra.out) * Math.exp(-t.ironThrift * s.t / 12) + t.ironBuild * R.works(s);
    if (k === 'uran') return t.plant * plants(s) + t.arms * ((s.nuke && s.nuke.su) || 0) / 10000;
    return E.foodNeed(s);
  };
  // Süren inşaatların yıllık gerçek harcaması (milyar ₽, 1953 fiyatı): yatırımlar, devlet programları, silah projeleri. Hepsi metal ister.
  R.arms = function (d) { return !!(d && d.req && d.req.defense); };
  R.works = function (s) {
    var e = s.econ; return CW.sum(L.running(s), function (i) { return i.hold ? 0 : i.perR * 12 / e.P * (i.id ? 1 : L.HOME[i.k].met || 1); }) + CW.sum(e.programs, function (p) { return p.cost || 0; }) +
      CW.sum(s.sci.active, function (p) { var d = CW.Science.def(p.id); return R.arms(d) ? d.cost / d.months * 12 : 0; });
  };
  var home = function (s, k) { return CW.sum(L.list(s), function (i) { var d = L.HOME[i.k]; return !i.id && i.st === 'on' && i.cap && d && d.res === k ? i.cap * i.q * Math.exp(-T().deplete * (s.t - i.on) / 12) : 0; }); };
  R.own = function (s, k) {
    var t = T(), x = s.econ.sec, kaz = mem(s, 'KAZ');
    if (k === 'metal') return t.metalOwn * x.heavy.K / Math.max(1, x.heavy.K0) * (kaz ? 1 : 1 - t.kaz) + home(s, k);
    // Kömür ve demirde kendimize yeteriz: ocaklar olağan plana göre ihtiyacı birkaç yıl geriden izler. Donbas ve Krivoy Rog'un payı Kursk açıldıkça küçülür
    if (k === 'iron') { var z = s.econ.res && s.econ.res.iron, ukr = t.ironUkr - t.ironKursk * CW.clamp((CW.year(s.t) - 1959) / 30, 0, 1); return (z && z.sm || R.need(s, k)) * t.ironOwn * (1 - (mem(s, 'UKR') ? 0 : ukr) - (kaz ? 0 : t.ironKaz)) + home(s, k); }
    if (k === 'uran') return (kaz && CW.year(s.t) >= 1956 ? t.uranOwn : 0) + (kaz ? home(s, k) : 0);
    return x.agri.out * 0.98;
  };
  R.seen = function (s, k) { return k !== 'uran' || R.need(s, k) >= T().uranSeen; }; // uranyum ihtiyacı başlamadan hiçbir yerde görünmez
  var embargo = function (s, id) { var c = s.countries[id]; return !!(c && c.flags && c.flags.embargo_SU); };
  // Yurt dışından gelen mal: { ülke: milyar ₽/yıl }
  R.from = function (s, k, F) {
    var by = {}, u = 1 / 1000 / E.RUB_USD; F = F || L.flows(s); if (!R.seen(s, k)) return by;
    F.rows.forEach(function (r) { if (r.k === k && !embargo(s, r.id)) by[r.id] = (by[r.id] || 0) + (k === 'grain' ? r.net : r.v * F.k * u * (r.src === 'trade' ? R.tradeK(k) : 1)); });
    if (SIDE[k]) {
      F.rows.forEach(function (r) { if (r.src === 'trade' && L.res(s, k, r.id) <= CW.year(s.t) && !embargo(s, r.id)) by[r.id] = (by[r.id] || 0) + r.v * F.k * u * R.tradeK(k); });
      if (k === 'iron') { var pl = s.countries.POL; if (pl && pl.alive && pl.suStatus === 'satellite') by.POL = (by.POL || 0) + T().ironBloc; } // Silezya kömürü
      else Object.keys(T().uranBloc).forEach(function (id) { var c = s.countries[id]; if (c && c.alive && c.suStatus === 'satellite') by[id] = (by[id] || 0) + T().uranBloc[id]; }); // savaş sonrası ortak madenler
    }
    return by;
  };
  // Bakanlığın olağan alımı ihtiyacın küçük bir payıdır; Amerikan baskısı bunu daraltır
  R.buyCap = function (s) { var m = CW.USStrat ? CW.USStrat.tradeMult(s) : 1; return T().buy * m * m; };
  // Bir ay: ithalat bedelini (milyon $/ay) döndürür. slow: yatırım verimi çarpanları (economy.js sermaye adımı)
  R.month = function (s, F) {
    var e = s.econ, Z = e.res || (e.res = {}), pay = 0, t = T(); if (s.flags.nppT === undefined && s.sci.done.indexOf('npp') >= 0) s.flags.nppT = s.t; // eski kayıt
    KEYS.forEach(function (k) {
      if (!R.seen(s, k)) { delete Z[k]; return; }
      var z = Z[k] || (Z[k] = { g: 0, m: 0, t0: s.t }), by = R.from(s, k, F), need = R.need(s, k), own = R.own(s, k), im = CW.sum(Object.values(by)), miss = Math.max(0, need - own - im), buy = 0;
      if (k === 'grain') buy = Math.min(miss, (e.grainImport || 0) / 1000 / E.RUB_USD / Math.max(0.1, e.grainPrice)); // alımı economy.js yapar
      else if (miss > 0) { buy = Math.min(miss, need * R.buyCap(s)); var c$ = buy * 1000 * E.RUB_USD * t.price * (CW.Market ? CW.Market.price(s, k) : 1) / 12, can = Math.max(0, e.reserves - 300) * 0.1; if (c$ > can) { buy *= can / c$; c$ = can; } pay += c$; }
      if (k !== 'grain') { var tr = CW.sum(F.rows, function (r) { return r.src === 'trade' && by[r.id] && (SIDE[k] ? L.res(s, k, r.id) <= CW.year(s.t) : r.k === k) ? r.v * F.k / 1000 / E.RUB_USD * R.tradeK(k) : 0; }); z.used = Math.min(tr, Math.max(0, need - own - (im - tr))); }
      if (k === 'iron') z.sm = z.sm === undefined ? need : z.sm + (need - z.sm) / t.ironLag;
      z.need = need; z.own = own; z.im = im; z.buy = buy; z.by = by; // son ayın akışı
      var g = (k === 'grain' ? miss : miss - buy) / Math.max(1e-6, need); z.g += (g - z.g) / t.months; z.m = z.g >= t.big[k] ? z.m + 1 : z.g >= t.big[k] * 0.6 ? z.m : 0;
      if (k === 'metal') { var tg = z.m >= 12 ? Math.min(t.shelfMax, t.shelfK * Math.max(0, z.g - t.slack)) : 0; z.raf = (z.raf || 0) + (tg - (z.raf || 0)) / 12; if (z.raf < 1e-4) z.raf = 0; }
      // tedarikçi kaybı: üç ay önce ihtiyacın belirgin bir payını veren ülkenin malı kesildiyse
      Object.keys(z.ref || {}).forEach(function (id) { if (z.ref[id] >= t.lost * need && (by[id] || 0) < z.ref[id] * 0.5) z.lost = { id: id, t: s.t, sh: CW.round(z.ref[id] / need, 3) }; });
      if (z.lost && (s.t - z.lost.t > 60 || (by[z.lost.id] || 0) >= z.lost.sh * need * 0.8)) delete z.lost;
      if (s.t % 3 === 0 || !z.ref) { z.ref = {}; Object.keys(by).forEach(function (id) { if (by[id] >= t.lost * need) z.ref[id] = CW.round(by[id], 4); }); }
      if (s.t % 12 === 0 || z.y0 === undefined) { z.h = (z.h || []).concat([[s.t, CW.round(need, 4), CW.round(own, 4)]]).slice(-6); z.y0 = 1; }
      if (!s._fc && R.open(z) && (z.nT === undefined || s.t - z.nT >= 12 && z.g >= z.nG * 1.5)) { z.nT = s.t; z.nG = CW.round(z.g, 3); CW.note(s, 'economy', R.NAME[k] + ' yetmiyor: ihtiyacın ' + CW.ek('%' + CW.fmt(z.g * 100), 'si') + ' karşılanamıyor', R.why(s, k) + ' Çözümler Ekonomi ekranında, Durum ve kararlar sekmesinde.', 'economy'); }
    });
    return pay;
  };
  R.slow = function (s, k) { var z = s.econ.res && s.econ.res[k]; return z && k !== 'grain' ? 1 - Math.min(T().slowMax, T().slowK * Math.max(0, z.g - T().slack)) : 1; };
  // Sektörün yatırım verimi: metal ağır sanayi ve savunmayı, uranyum enerjiyi yavaşlatır
  R.secMult = function (s, sec) { return sec === 'heavy' ? R.slow(s, 'metal') * R.slow(s, 'iron') : sec === 'infra' ? R.slow(s, 'iron') : sec === 'defense' ? R.slow(s, 'metal') : sec === 'digital' ? 1 - (1 - R.slow(s, 'metal')) * T().elecSlow : sec === 'energy' ? 1 - (1 - R.slow(s, 'uran')) * T().uranEnergy : 1; };
  // Üretime prim yalnız ihtiyaçtan artan metalden gelir: eksiği kapatan mal ikinci kez kazanç yazmaz
  R.spare = function (s) { var z = s.econ.res && s.econ.res.metal; return !z || !(z.im > 0) ? 1 : CW.clamp((z.own + z.im - z.need) / z.im, 0, 1); };
  // Eksiği ticaretle kapatmanın bedeli: karşılığında verilen makine ağır sanayinin yatırımından eksilir (milyar ₽/yıl)
  R.machPay = function (s) { var Z = s.econ.res || {}; return T().machPay * ((Z.metal && Z.metal.used || 0) + (Z.uran && Z.uran.used || 0) + (Z.iron && Z.iron.used || 0)); };
  // İnşaat hızı (0,4–1): metal eksiği büyüdükçe yurt içi inşaat, program ve silah projesi yavaşlar, hiç durmaz. Metal madeni önceliklidir, yarı gecikir (yoksa eksik kendi çözümünü boğar). Taksit de aynı oranda yavaşlar; toplam bedel artmaz.
  R.pace = function (s, k) { var z = s.econ.res && s.econ.res.metal; return (1 + E.cmd(s, 'fast')) * (z ? 1 - Math.min(T().paceMax, T().paceK * Math.max(0, z.g - T().slack)) * (k && L.HOME[k] && L.HOME[k].res === 'metal' ? 0.5 : 1) : 1); }; // V0.12: merkezî plan devlet projesini hızlandırır
  // Kalan ayın takvimdeki karşılığı; yeni inşaat için de aynı hesap (dış tesis metal eksiğimizden etkilenmez)
  R.eta = function (s, left, abroad, k) { return Math.ceil(left / (abroad ? 1 : R.pace(s, k))); };
  R.lateTxt = function (x) { var n = Math.floor(x && x.late || 0); return n >= 1 ? n + ' ay gecikti: metal yetmiyor' : ''; };
  // Metal eksiğinin elektronik ve ev aletleri üretiminden götürdüğü pay (aynı puan raflardan düşer)
  R.goodsCut = function (s) { var z = s.econ.res && s.econ.res.metal; return z && z.raf || 0; };
  R.open = function (z) { return !!z && z.m >= 12; }; // kalıcı ve büyük

  // ---------- Okuma: neden, etki, çözüm ----------
  R.why = function (s, k) {
    var z = s.econ.res[k], a = [], h = z.h || [], o = h[0], p = function (x, y) { return '%' + CW.fmt((x / Math.max(1e-6, y) - 1) * 100); };
    if (z.lost && s.countries[z.lost.id]) a.push(CW.ek(CW.cname(s, z.lost.id), 'den') + ' gelen mal kesildi' + (embargo(s, z.lost.id) ? ' (ambargo)' : '') + '; ihtiyacın ' + CW.ek('%' + CW.fmt(z.lost.sh * 100), 'sini') + ' karşılıyordu.');
    if (k !== 'grain' && CW.USStrat && CW.USStrat.tradeMult(s) < 0.97) a.push('Washington\'un baskısı dünya pazarından alımı daraltıyor.');
    if (k === 'iron' && !mem(s, 'UKR')) a.push('Ukrayna\'daki Donbas ve Krivoy Rog artık bizim değil.');
    if (k !== 'grain' && !mem(s, 'KAZ')) a.push('Kazakistan\'daki madenler artık bizim değil.');
    if (k === 'grain' && s.econ.harvest < 0.95) a.push('Bu yıl hasat zayıf.');
    var n = o && s.t - o[0] >= 12 ? Math.round((s.t - o[0]) / 12) : 0;
    if (n && z.need > o[1] * 1.02 && z.need / o[1] > z.own / Math.max(1e-6, o[2])) a.push('Son ' + n + ' yılda ihtiyaç ' + p(z.need, o[1]) + ' büyüdü (' + { iron: 'ağır sanayi ve altyapı', metal: 'ağır sanayi, savunma ve elektronik', grain: 'nüfus ve gelir', uran: 'santraller ve silah programı' }[k] + '), yerli üretim ' + (Math.abs(z.own / Math.max(1e-6, o[2]) - 1) < 0.01 ? 'yerinde saydı.' : z.own >= o[2] ? p(z.own, o[2]) + ' arttı.' : '%' + CW.fmt((1 - z.own / Math.max(1e-6, o[2])) * 100) + ' azaldı.'));
    if (!a.length) a.push('Yerli üretim ihtiyacın ' + CW.ek('%' + CW.fmt(Math.min(1, z.own / z.need) * 100), 'sini') + ' karşılıyor; kalanı için yeterli tedarikçi yok.');
    return a.join(' ');
  };
  // Yıllık büyümeye etkisi (oran): bu yıl eksik kalan sermayenin üretim karşılığı
  R.hit = function (s, k) { var e = s.econ; if (k === 'grain') return 0; return CW.sum(k === 'iron' ? ['heavy', 'infra'] : k === 'metal' ? ['heavy', 'defense'] : ['energy'], function (x) { var m = x === 'energy' ? R.secMult(s, x) : R.slow(s, k), inv = (e.invK && e.invK[x]) || 0; return CW.ALPHA * e.sec[x].out * inv * (1 - m) / Math.max(1, e.sec[x].K); }) / Math.max(1, e.gdp); };
  var missOf = function (z) { return Math.max(1e-6, z.need - z.own - z.im); };
  // Yolda olan çözümler: süren maden inşaatları ve olgunlaşan ticaret (milyar ₽/yıl)
  R.pending = function (s, k) {
    var F = L.flows(s), u = F.k / 1000 / E.RUB_USD, A = [];
    L.running(s).forEach(function (i) { var d = L.def(i), v = i.id ? (d.g === k ? (i.est ? (i.est[0] + i.est[1]) / 2 * i.goods / Math.max(1e-6, i.goods + i.fx) : i.goods) * u : 0) : d.res === k ? (i.cap || i.dK * E_per(s, 'agri')) * (d.q[0] + d.q[1]) / 2 : 0; if (v > 0) A.push({ id: i.id || null, name: L.name(s, i), v: v, end: s.t + R.eta(s, i.left, !!i.id, i.k) }); });
    var D = L.deals(s); Object.keys(D).forEach(function (id) { var x = D[id], on = SIDE[k] ? L.res(s, k, id) <= CW.year(s.t) : L.good(s, id) === k; if (!on || x.ripe >= 0.99) return; var v = (L.volume(s, id, x.lv, 1) - L.volume(s, id, x.lv, x.ripe)) * u * R.tradeK(k); if (v > 0) A.push({ id: id, name: CW.cname(s, id) + ' ile ticaret', v: v, end: s.t + Math.ceil((1 - x.ripe) / 0.6 * 24) }); });
    return A;
  };
  var E_per = function (s, x) { var e = s.econ; return CW.ALPHA * e.sec[x].out / Math.max(1, e.sec[x].K); };
  R.tradeK = function (k) { return k === 'grain' ? CW.TUNE.loop.gain : k === 'uran' ? T().uranTrade : k === 'iron' ? T().ironTrade : T().metalTrade; }; // anlaşmayla gelen malın ne kadarı bu ihtiyaca yarar
  // Bedelin, kasadaki para ve bugünkü bütçeyle karşılanamayan kısmı (milyar ₽): borçla ödenir
  R.debtFor = function (s, rub, months) { var e = s.econ, left = Math.max(0, e.treasury || 0) + (e.budget ? e.budget.bal : 0) * months / 12 - rub; return left < 0 ? Math.min(rub, -left) : 0; };
  // En çok üç çözüm: yerli yatırım, dış yatırım, ticaret. cov: [en az, en çok] eksiğin kapanan payı
  R.fixes = function (s, k) {
    var z = s.econ.res && s.econ.res[k], out = [], t = CW.TUNE.loop; if (!z) return out; var miss = missOf(z), u = L.flows(s).k / 1000 / E.RUB_USD, Dp = CW.Diplomacy, y = CW.year(s.t);
    var hk = { iron: 'coal', metal: 'mining', grain: 'irrig', uran: 'umine' }[k], fk = { iron: 'ironmine', metal: 'mine', grain: 'agro', uran: 'umine' }[k], q = L.quote(s, hk), v = q.cap || q.gain, way = R.pending(s, k), rest = Math.max(0, miss - CW.sum(way, function (p) { return p.v; })), hb = CW.clamp(T().homeAim * rest / Math.max(1e-6, v * (q.q[0] + q.q[1]) / 2), 1, T().homeMax); // yerli tesis, yolda olanlardan artan eksiğe göre büyür
    if (hb > 1) { q = L.quote(s, hk, null, hb); v = q.cap || q.gain; }
    out.push({ kind: 'home', k: hk, big: q.big, name: q.name, rub: q.rub, usd: 0, months: R.eta(s, q.months, false, hk), late: R.eta(s, q.months, false, hk) - q.months, cov: [v * q.q[0] / miss, v * q.q[1] / miss], risk: 'Dışarıya bağımlılık yaratmaz.', why: L.check(s, hk) });
    // Ülkenin, bu çözümle birlikte ihtiyaçtaki payı. Uyarı sınırını aşan ülke yerine önce başkası önerilir: tek ambargo bütün kaynakları kesmesin
    var share = function (id, v) { return ((z.by && z.by[id] || 0) + CW.sum(way, function (p) { return p.id === id ? p.v : 0; }) + v) / z.need; }, wide = function (id, v) { return share(id, v) <= t.depWarn && v >= t.minCov * miss; };
    var dep = function (id) { return !z.lost && share(id, 0) > 0.02; }; // zaten mal aldığımız ülke sınırı aşacaksa önerilmez (tedarikçi yeni kaybedildiyse uyarıyla önerilir: önce açık kapansın); ilk kez alınacak ülke uyarıyla önerilebilir
    var A = Object.keys(L.RES[k]).filter(function (id) { var c = s.countries[id]; return c && c.alive && s.rel[id] && L.res(s, k, id) <= y && !embargo(s, id); });
    var B = A.filter(function (id) { return L.options(s, id).indexOf(fk) >= 0 && !L.check(s, fk, id); }).map(function (id) { var x = L.quote(s, fk, id), c0 = x.goods * x.q[0] * u / miss, big = c0 >= t.minCov ? 1 : t.minCov / Math.max(1e-6, c0) * 1.001; if (big > 1) { if (big > L.maxSize(s, fk, id)) return null; x = L.quote(s, fk, id, big); if (L.check(s, fk, id, big)) return null; } var m = x.goods * (x.q[0] + x.q[1]) / 2; return { id: id, big: big, q: x, m: m * u, w: share(id, m * u) <= t.depWarn || !dep(id) ? 1 : 0, p: m * (1 - x.riskV * 0.5) }; }).filter(function (x) { return x && x.w; }).sort(function (a, b) { return b.p - a.p || (a.id < b.id ? -1 : 1); })[0];
    if (B) out.push({ kind: 'for', k: fk, id: B.id, big: B.big, name: B.q.name, rub: B.q.rub, usd: B.q.usd, months: B.q.months, cov: [B.q.goods * B.q.q[0] * u / miss, B.q.goods * B.q.q[1] * u / miss], risk: 'Ülke riski: ' + B.q.risk + '. ' + (share(B.id, B.m) <= t.depWarn ? 'Ülke uzaklaşırsa mal kesilebilir.' : 'Bağımlılık: ihtiyacın ' + CW.ek('%' + CW.fmt(share(B.id, B.m) * 100), 'si') + ' bu ülkeden gelir; uzaklaşırsa eksik geri döner.'), why: null });
    var D = L.deals(s), C = [];
    A.forEach(function (id) {
      if (s.rel[id].SU.trust < T().tradeTrust || CW.World.atWar(s, id) || !SIDE[k] && L.good(s, id) !== k) return; var cur = D[id] ? L.volume(s, id, D[id].lv, 1) : 0, mine = B && B.id === id ? B.m : 0, top = null;
      for (var lv = 3; lv > (D[id] ? D[id].lv : 0); lv--) { var d = { parties: ['SU', id], clauses: [{ type: 'trade', from: 'SU', to: id, lvl: lv, phase: 0 }], months: 120 }; if (Dp.validate(s, d)) continue; if (!Dp.evaluate(s, d)[id].accept) continue; var full = L.volume(s, id, lv, 1); var v = (full - cur) * u * R.tradeK(k), x = { id: id, lv: lv, d: d, v: v, full: full, w: wide(id, v + mine) && v >= t.minCov * miss ? 1 : 0 }; if (x.w) { top = x; break; } top = top || x; } // sınırı aşmayan en yüksek düzey, yoksa en yüksek düzey
      if (top && top.v > 0 && (top.w || !mine && !dep(id))) C.push(top);
    });
    var c = C.sort(function (a, b) { return b.w - a.w || b.v - a.v || (a.id < b.id ? -1 : 1); })[0];
    if (c) { var sh = share(c.id, c.v) * z.need; out.push({ kind: 'trade', id: c.id, lv: c.lv, d: c.d, name: 'Ticaret anlaşması (' + CW.cname(s, c.id) + ', ' + c.lv + '. düzey)', rub: 0, usd: 0, give: c.full, months: 24, cov: [c.v / miss, c.v / miss], risk: sh / z.need >= t.depWarn ? 'Bağımlılık: ihtiyacın ' + CW.ek('%' + CW.fmt(sh / z.need * 100), 'si') + ' bu ülkeden gelir; uzaklaşırsa eksik geri döner.' : 'Ülke uzaklaşırsa ya da savaşa girerse kesilebilir.', why: null }); }
    out.forEach(function (f) { f.debt = f.rub > 0 ? R.debtFor(s, f.rub, f.months) : 0; });
    return out;
  };
  R.apply = function (s, k, kind) {
    var f = R.fixes(s, k).filter(function (x) { return x.kind === kind; })[0]; if (!f) return CW.fail('Bu çözüm artık yok'); if (f.why) return CW.fail(f.why);
    if (kind !== 'trade') return L.start(s, f.k, f.id, f.big); var r = CW.Diplomacy.propose(s, f.d); return r.ok ? CW.ok(CW.cname(s, f.id) + ' ile ticaret anlaşması imzalandı. İki yılda tam hacme ulaşır.') : r;
  };
  // Karttaki mallar: kalıcı ve büyük eksikler, etkisi büyük olan önce
  R.view = function (s) {
    var Z = s.econ.res || {}; return KEYS.filter(function (k) { return R.open(Z[k]); }).map(function (k) { var z = Z[k]; return { k: k, name: R.NAME[k], g: z.g, need: z.need, own: z.own, im: z.im, buy: z.buy, usd: z.buy * 1000 * E.RUB_USD * (k === 'grain' ? s.econ.grainPrice : T().price * (CW.Market ? CW.Market.price(s, k) : 1)), hit: R.hit(s, k), why: R.why(s, k), miss: missOf(z) }; }).sort(function (a, b) { return b.hit - a.hit || b.g - a.g; });
  };
})();
