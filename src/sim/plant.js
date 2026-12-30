// V0.11.6: tesislerin eskimesi (CW.Plant). Tasarım: docs/TASARIM_0.11.md, bölüm 5 ve 16.3.
// - Yurt dışındaki tesisler ile büyük döviz projeleri (FX.BIG) yaklaşık 15 yıl tam çalışır, sonra getirisi her yıl azalır. Baraj ve liman iki kat uzun dayanır.
// - Yurt içi tesis burada yoktur: sermayesi zaten her yıl aşınır (Loop.homeNow) ve olağan yatırım bütçesiyle yenilenir.
// - Küçük tesisi bakanlık yeniler; para yetmezse bekletir. Büyük tesiste oyuncuya tek dosya gelir (plant_old). Büyüklük sabit sayı değildir: bütün tesislerin getirisindeki paya bakılır.
// Durum s.plant alanındadır. Tesiste: ren son yenileme ayı, life ömür çarpanı, up yenilenince verim, rw süren yenileme, lv olduğu gibi bırakıldı.
// Rastgelelik oyunun akışını kaydırmaz (Land.roll). Katsayılar KALİBRASYON değerleridir (CW.TUNE.plant).
(function () {
  'use strict';
  var P = CW.Plant = {}, L = CW.Loop, E = CW.Economy, FX = CW.FX, T = function () { return CW.TUNE.plant; };
  var isB = function (o) { return o.uid === undefined; }; // FX.BIG projesi
  P.key = function (o) { return isB(o) ? 'b:' + o.k + ':' + (o.k === 'zone' ? o.id : '') : '' + o.uid; };
  P.list = function (s) { return L.list(s).filter(function (i) { return i.id && i.st === 'on'; }).concat(((s.fx && s.fx.built) || []).filter(function (b) { return b.k !== 'pipe'; })); };
  P.get = function (s, key) { return P.list(s).filter(function (o) { return P.key(o) === '' + key; })[0] || null; };
  P.name = function (s, o) { return isB(o) ? FX.bigName(s, o.k, o.id) : L.name(s, o); };
  P.host = function (o) { return isB(o) ? o.k === 'zone' ? o.id : null : o.id; };
  P.value = function (o) { return isB(o) ? o.cost : o.v; };
  var life = function (o) { return (o.life || 1) * (!isB(o) && !o.g ? T().longLife : 1); };
  // Yaş, olağan ömre göre düzeltilmiş (yıl)
  P.age = function (s, o) { return (s.t - (o.ren !== undefined ? o.ren : isB(o) ? o.t : o.on)) / 12 / life(o); };
  // Yaşın getiriden bıraktığı pay (1 = yeni). Eski kayıtta ilk aya kadar 1'dir: açılışta hiçbir getiri sıçramaz.
  P.wearAt = function (a) { var t = T(); return CW.clamp(1 - t.rate * (a - t.from), t.min, 1); };
  P.wear = function (s, o) { return s.plant ? P.wearAt(P.age(s, o)) : 1; };
  P.mult = function (s, o) { return P.wear(s, o) * (o.up || 1) * (o.rw ? T().half : 1); };
  // Yıllık getiri (milyon $, mal ve döviz); w: istenen verim çarpanı
  var base = function (s, o) { if (isB(o)) { var y = FX.bigYield(o.k, o.cost); return o.k === 'zone' && !FX.zoneOk(s, o.id) ? 0 : (y.exp + y.goods * 1000 * E.RUB_USD) * (o.dim || 1); } var z = L.yieldOf(s, o), m = P.mult(s, o); return (z.goods + z.fx) / Math.max(1e-6, m); };
  P.yield = function (s, o) { return base(s, o) * P.mult(s, o); };
  P.total = function (s) { return CW.sum(P.list(s), function (o) { return base(s, o); }); };
  P.big = function (s, o, tot) { var b = base(s, o); return b >= T().bigMin && b >= T().bigShare * (tot || P.total(s)); };

  P.init = function (s) {
    if (s.plant) return s.plant; s.plant = { t0: s.t }; if (s.t < 24) return s.plant; var n = 0;
    // Eski kayıt: yıllardır çalışan tesisler bugün yeni eskimeye başlar ve hepsi aynı yıl yenileme istemez
    P.list(s).forEach(function (o) { n++; var top = (T().from - (n * 5) % T().spread) * 12 * life(o), a = s.t - (isB(o) ? o.t : o.on); if (a > top) o.ren = Math.round(s.t - top); }); return s.plant;
  };

  // ---------- Yenileme ----------
  // kind: 'new' (yeni makine, dövizle) ya da 'dom' (yerli makine)
  P.quote = function (s, o, kind) {
    var t = T(), v = P.value(o) * t.cost, u = CW.TUNE.loop.usdShare, dom = kind === 'dom', rub = v / 1000 / E.RUB_USD * s.econ.P * (dom ? t.domCost : 1 - u);
    var up = dom ? t.domUp : t.up; return { kind: kind, rub: rub, usd: dom ? 0 : v * u, months: dom ? t.domMonths : t.months, up: up, life: dom ? t.domLife : 1, y: base(s, o) * up, years: Math.round(t.last * (dom ? t.domLife : 1) * (life(o) / (o.life || 1))), half: P.yield(s, o) * (1 - t.half) };
  };
  P.why = function (s, o, kind) {
    var q, h = P.host(o); if (o.rw) return 'Yenileme sürüyor'; if (h && CW.World.atWar(s, h)) return 'Ülke savaşta'; q = P.quote(s, o, kind);
    if (q.usd && s.econ.reserves < 300 + q.usd) return 'Döviz yetmiyor (' + L.usd(300 + q.usd) + ' gerekir)'; return null;
  };
  P.start = function (s, o, kind) {
    var w = P.why(s, o, kind); if (w) return CW.fail(w); var q = P.quote(s, o, kind); o.rw = { k: kind, left: q.months, r: q.rub / q.months, f: q.usd / q.months }; delete o.lv; E.computeBudget(s); return CW.ok(P.name(s, o) + ': yenileme başladı, bitiş ' + CW.dateStr(s.t + q.months) + '.');
  };
  // Süren yenilemelerin yıllık bütçe yükü (milyar ₽)
  P.budget = function (s) { return CW.sum(P.list(s), function (o) { return o.rw && !o.rw.hold ? o.rw.r * 12 : 0; }); };
  P.price = function (s, o) { var h = P.host(o), c = h && s.countries[h]; return c ? Math.min(P.value(o) * (isB(o) ? 1 : o.q) * P.wear(s, o) * T().sell, c.gdp * 1000 * 0.03) : 0; };
  P.sell = function (s, o) {
    var h = P.host(o), v = P.price(s, o), nm = P.name(s, o); if (!h || !(v > 0)) return CW.fail('Bu tesis satılamaz'); s.econ.reserves += v;
    if (isB(o)) s.fx.built = s.fx.built.filter(function (b) { return b !== o; }); else { o.st = 'gone'; o.end = s.t; o.why = 'ülkeye satıldı'; o.sold = v; delete o.rw; }
    CW.remember(s, h, 'SU', 'aid', T().sellBond, 'Moskova tesisi ülkeye devretti'); CW.hist(s, nm + ' ' + L.usd(v) + ' karşılığında ülkeye satıldı.', 1, 'economy'); return CW.ok(nm + ' satıldı: ' + L.usd(v) + '.');
  };
  // Bakanlığın yenileme yapmasına engel (yoksa null)
  P.poor = function (s) {
    var e = s.econ, t = T(); if (e.reserves < FX.target(s) * t.keep) return 'döviz rezervi düşük'; if ((e.domDebt || 0) > t.debt * e.gdp * e.P) return 'devlet çok borçlu'; return null;
  };

  // ---------- Aylık adım (tahminde de çalışır; bildirim, dosya ve kaza yalnız oyunda) ----------
  P.month = function (s, fc) {
    var Z = P.init(s), t = T(), e = s.econ, A = P.list(s), Y = Z.y || (Z.y = { n: 0, r: 0, f: 0 });
    if (!A.length) return 0; var re = 0;
    A.forEach(function (o) {
      var w = o.rw; if (!w) return; var h = P.host(o); var held = w.hold; w.hold = h && CW.World.atWar(s, h) || w.f > 0 && e.reserves < 300 + 2 * w.f ? 1 : 0; if (!!held !== !!w.hold) re = 1; if (held) return; // V0.12: ödeme ile ilerleme aynı aydadır (bkz. Loop.month)
      e.reserves -= w.f; Y.r += w.r; Y.f += w.f; if (!isB(o)) { o.paidR += w.r; o.paidF += w.f; } w.left--; if (w.left > 0) return;
      var d = w.k === 'dom'; o.ren = s.t; o.up = d ? t.domUp : t.up; if (d) o.life = t.domLife; else delete o.life; delete o.rw; Y.n++; re = 1;
      if (!fc && w.ask) CW.note(s, 'economy', P.name(s, o) + ' yenilendi', 'Tesis yılda yaklaşık ' + L.usd(P.yield(s, o)) + ' değerinde getiri sağlıyor.', 'economy');
    });
    var tot = P.total(s), old = A.filter(function (o) { return !o.rw && !o.lv && P.age(s, o) >= t.auto; }).sort(function (a, b) { return P.age(s, b) - P.age(s, a) || (P.key(a) < P.key(b) ? -1 : 1); }); // boş olsa da aşağıda kaza denetimi yapılır: olduğu gibi bırakılan tesis bu listede yoktur
    var small = old.filter(function (o) { return !P.big(s, o, tot); }), why = small.length ? P.poor(s) : null, room = t.share * e.gdp * e.P - P.budget(s);
    if (!why) small.forEach(function (o) { if (!(room > 0) || !isB(o) && o.terms || P.why(s, o, 'new')) return; if (P.start(s, o, 'new').ok) room -= o.rw.r * 12; });
    if (fc) return re;
    if (why && small.length >= 3 && (Z.poorT === undefined || s.t - Z.poorT >= 48)) { Z.poorT = s.t; CW.note(s, 'economy', 'Eskiyen tesisler yenilenemiyor', 'Neden: ' + why + '. ' + small.length + ' tesis yenilenmeyi bekliyor; bekledikçe getirileri her yıl azalır, kaza riski artar.', 'economy'); }
    var big = old.filter(function (o) { return P.big(s, o, tot); }).sort(function (a, b) { return base(s, b) - base(s, a) || (P.key(a) < P.key(b) ? -1 : 1); })[0];
    if (big && !s.crisis && !CW.Events.busy(s) && (Z.askT === undefined || s.t - Z.askT >= t.gap) && !s.decisions.some(function (d) { return d.ev === 'plant_old'; }) && !(P.host(big) && CW.World.atWar(s, P.host(big)))) { Z.askT = s.t; CW.Events.queue(s, 'plant_old', { p: P.key(big) }); }
    P.accident(s, A); return re;
  };
  // Süren yenilemeler, geçici yük listesi için: büyükler adıyla, küçükler tek satırda. left: kalan ay, rest: kalan ruble bedeli
  P.rows = function (s) {
    var R = P.list(s).filter(function (o) { return o.rw; }), tot = R.length ? P.total(s) : 0, big = [], sm = { n: 0, v: 0, left: 0, rest: 0 };
    R.forEach(function (o) { var v = o.rw.hold ? 0 : o.rw.r * 12; if (P.big(s, o, tot)) big.push({ name: P.name(s, o) + ' yenilemesi', v: v, left: o.rw.left, rest: o.rw.r * o.rw.left }); else { sm.n++; sm.v += v; sm.left = Math.max(sm.left, o.rw.left); sm.rest += o.rw.r * o.rw.left; } });
    if (sm.n) big.push({ name: 'Eskiyen ' + sm.n + ' küçük tesisin yenilenmesi', v: sm.v, left: sm.left, rest: sm.rest }); return big;
  };
  P.accident = function (s, A) {
    var Z = s.plant, t = T(); if (Z.accT !== undefined && s.t - Z.accT < t.accGap) return; var B = A.filter(function (o) { return !o.rw && P.wear(s, o) <= t.accWear; }).sort(function (a, b) { return P.wear(s, a) - P.wear(s, b) || (P.key(a) < P.key(b) ? -1 : 1); });
    if (!B.length || CW.Land.roll(s, 'kaza') >= Math.min(t.accMax, t.acc * B.length)) return; var o = B[0], h = P.host(o); Z.accT = s.t; o.up = CW.round((o.up || 1) * t.accCut, 3);
    if (h) CW.remember(s, h, 'SU', 'snub', -3, 'Eskiyen Sovyet tesisinde kaza'); CW.note(s, 'economy', 'Tesiste kaza: ' + P.name(s, o), 'Makineler eskimişti. Getirisi yılda ' + L.usd(P.yield(s, o)) + ' düzeyine indi; tesis yenilenirse toparlanır.', 'economy', true); CW.hist(s, P.name(s, o) + ': eskiyen makineler kazaya yol açtı.', 1, 'economy');
  };
  // Bir yıl içinde yenilenenlerin tek satırlık özeti (Loop.yearNote yazar ve sıfırlar)
  P.yearTxt = function (s) { var Y = s.plant && s.plant.y; if (!Y) return ''; s.plant.y = { n: 0, r: 0, f: 0 }; return Y.r > 0.005 ? 'Eskiyen tesislerin yenilenmesine ' + L.rub(Y.r) + (Y.f > 0.5 ? ' ve ' + L.usd(Y.f) : '') + ' gitti' + (Y.n ? ', ' + Y.n + ' tesis yenilendi' : '') + '. ' : ''; };
  // Listede yazan durum: { txt, bad }
  P.state = function (s, o) {
    if (o.rw) return { txt: (o.rw.k === 'dom' ? 'yerli makineyle ' : '') + 'yenileniyor' + (o.rw.hold ? ' (durdu)' : ', bitiş ' + CW.dateStr(s.t + o.rw.left)), bad: !!o.rw.hold }; var w = P.wear(s, o); return w < 0.995 ? { txt: 'eskidi, getirisi %' + CW.fmt((1 - w) * 100) + ' azaldı', bad: w < 0.75 } : null;
  };
  // Özet: yenilenen ve eskiyen tesis sayısı, yıllık yük
  P.sum = function (s) { var A = P.list(s); return { n: A.length, old: A.filter(function (o) { return P.wear(s, o) < 0.995 && !o.rw; }).length, rw: A.filter(function (o) { return o.rw; }).length, rub: P.budget(s), usd: CW.sum(A, function (o) { return o.rw && !o.rw.hold ? o.rw.f * 12 : 0; }), poor: P.poor(s) }; };

  // ---------- Büyük tesisin dosyası ----------
  var y$ = function (v) { return 'yılda ' + L.usd(v); };
  var later = function (s, o) { var a = P.age(s, o); return base(s, o) * (o.up || 1) * P.wearAt(a + 5 / life(o)); };
  CW.Events.DEFS.plant_old = {
    id: 'plant_old', cat: 'economy', critical: false, repeat: true, calm: true, title: 'Eskiyen büyük tesis', cond: function () { return false; },
    titleFn: function (s, x) { var o = P.get(s, x.p); return o ? 'Eskiyen tesis: ' + P.name(s, o) : 'Eskiyen büyük tesis'; },
    defIdx: function (s, x) { var o = P.get(s, x.p); return !o ? 0 : !P.poor(s) && !P.why(s, o, 'new') ? 0 : 2; },
    text: function (s, x) {
      var o = P.get(s, x.p); if (!o) return 'Tesis artık bizim değil; karar gerekmiyor.';
      return P.name(s, o) + ' ' + Math.round((s.t - (isB(o) ? o.t : o.on)) / 12) + ' yıldır çalışıyor ve makineleri eskidi. Bugün ' + y$(P.yield(s, o)) + ' değerinde ' + (o.g ? L.GOODS[o.g] + ' ve döviz' : 'getiri') + ' sağlıyor; yenilenmezse 5 yıl sonra yaklaşık ' + L.usd(later(s, o)) + ' kalır.';
    },
    opts: function (s, x) {
      var o = P.get(s, x.p); if (!o) return [{ t: 'Dosyayı kapat', now: 'Bir şey değişmez.', eff: function () { } }];
      var go = function (k) { return function (s2) { var z = P.get(s2, x.p); if (z && P.start(s2, z, k).ok) z.rw.ask = 1; }; }, chk = function (k) { return function (s2) { var z = P.get(s2, x.p); return z ? P.why(s2, z, k) : null; }; }, a = P.quote(s, o, 'new'), b = P.quote(s, o, 'dom'), h = P.host(o), c = h && s.countries[h];
      var O = [
        { t: 'Yenile: ' + L.rub(a.rub) + ' + ' + L.usd(a.usd), ok: chk('new'), now: a.months + ' ay düşük üretim.', later: 'Yaklaşık ' + a.years + ' yıl daha ' + y$(a.y) + '.', eff: go('new') },
        { t: 'Yerli makineyle yenile: ' + L.rub(b.rub), ok: chk('dom'), now: b.months + ' ay düşük üretim; döviz harcanmaz.', later: 'Yaklaşık ' + b.years + ' yıl ' + y$(b.y) + '.', eff: go('dom') },
        { t: 'Olduğu gibi bırak', now: 'Para harcanmaz.', later: 'Getirisi her yıl düşer (5 yıl sonra ' + L.usd(later(s, o)) + '), kaza riski artar. Sonradan Yatırımlar sekmesinden yenilenebilir.', eff: function (s2) { var z = P.get(s2, x.p); if (z) z.lv = s2.t; } }];
      if (c && P.price(s, o) >= 1) O.push({ t: 'Ülkeye sat: bir kez ' + L.usd(P.price(s, o)), now: CW.ek(CW.cname(s, h), 'in') + ' Moskova\'ya bağı artar.', later: 'Tesisin getirisi biter' + (o.g ? '; ' + L.GOODS[o.g] + ' payımız azalır' : '') + '.', eff: function (s2) { var z = P.get(s2, x.p); if (z) P.sell(s2, z); } });
      return O;
    }
  };
}());
