// V0.11.6: dünya pazarı (CW.Market). Tasarım: docs/TASARIM_0.11.md, bölüm 3 ve 16.3.
// Beş malın dünya fiyatı (1953 = 1) arz ve talepten doğar: petrol ve gaz, metal, kömür ve demir, uranyum, tahıl.
// - Talep: dünya ekonomisi olağandan hızlı büyürse fiyat yükselir. Bizim büyük alımlarımız da talebi artırır.
// - Arz: yüksek fiyat yıllar içinde yeni sahalar açtırır ve tasarruf doğurur, düşük fiyat yatırımı kurutur. Bu yüzden fiyat bir gün döner.
// - Savaşan üretici az satar. Bizim açtığımız tesisler arzı büyütür. Petrol krizi, OPEC kararı gibi olaylar CW.World.oilTarget'ta çarpan olarak kalır.
// - Uzun süre yüksek kalan petrol fiyatı fazla arz biriktirir; üreticiler anlaşamazsa fiyat çöker (M.glut). Bunun için ABD'nin kararı gerekmez.
// Durum s.mkt içindedir: ws dünya ekonomisinin eğilimi, r arzın birikmiş karşılığı, p metal, demir ve uranyum fiyatı. Aylık adım (M.month) rastgelelik kullanmaz ve tahminde de çalışır;
// çöküş zarı oyunun akışını kaydırmasın diye Land.roll ile atılır. Katsayılar KALİBRASYON değerleridir (CW.TUNE.market).
(function () {
  'use strict';
  var M = CW.Market = {}, T = function () { return CW.TUNE.market; };
  M.NAME = { oil: 'Petrol ve gaz', metal: 'Metal', iron: 'Kömür ve demir', grain: 'Tahıl', uran: 'Uranyum' };
  var KEYS = ['oil', 'metal', 'iron', 'uran', 'grain'];

  M.price = function (s, k) { var e = s.econ, p = s.mkt && s.mkt.p; return k === 'oil' ? e.oilIdx || 1 : k === 'grain' ? e.grainPrice || 1 : p && p[k] || 1; };
  M.world = function (s) { return CW.sum(Object.values(s.countries), function (c) { return c.alive && c.id !== 'SU' && c.id !== 'USA' ? c.gdp : 0; }) + s.us.gdp + s.econ.gdp * 3.8; };
  M.init = function (s) {
    if (s.mkt) return s.mkt; var t = T(), m = s.mkt = { ws: Math.log(M.world(s)) - t.norm * t.trend / 12, r: {}, p: { metal: 1, iron: 1, uran: 1 } };
    KEYS.forEach(function (k) { m.r[k] = 0; });
    if (s.t > 12) m.r.oil = CW.round(t.old * M.resp(s, 'oil'), 4); // eski kayıt: yıllardır yüksek olan fiyatın açtırdığı sahaların bir kısmı zaten var
    return m;
  };
  // Dünya ekonomisinin olağan hızından sapması: + hızlı büyüme
  M.boom = function (s) { var t = T(), m = s.mkt; return m ? CW.clamp(Math.log(M.world(s)) - m.ws - t.norm * t.trend / 12, -t.boomMax, t.boomMax) : 0; };
  // Savaş yüzünden pazara ulaşamayan üretimin payı
  M.lost = function (s, k) {
    var L = CW.Loop, y = CW.year(s.t), sh = T().share[k] || {}, x = 0;
    Object.keys(sh).forEach(function (id) { var c = s.countries[id]; if (c && c.alive && L.res(s, k, id) <= y && CW.World.atWar(s, id)) x += sh[id] * T().warCut; }); return x;
  };
  // Dünya ticaretinin büyüklüğü (milyon $/yıl, 1953 fiyatı)
  M.size = function (s, k) { return T().size[k] * Math.pow(1 + T().grow, s.t / 12); };
  // Bizim tesislerin pazara kattığı ve bizim pazardan çektiğimiz mal (dünya ticaretine oranla). Petrolde ayrı hesap vardır: Loop.oilMult
  M.ours = function (s, k) { return k === 'oil' ? 0 : CW.sum(CW.Loop.list(s), function (i) { return i.st === 'on' && i.id && i.g === k ? (i.goods || 0) * i.q : 0; }) / M.size(s, k); };
  M.buying = function (s, k) { var e = s.econ, z = e.res && e.res[k]; return (k === 'grain' ? (e.grainImport || 0) / Math.max(0.3, e.grainPrice || 1) : z ? (z.buy || 0) * 1000 * CW.Economy.RUB_USD : 0) / M.size(s, k); };
  // Fiyatı iten ve tutan kalemler (logaritma): [anahtar, değer]. Hesap, sebep yazısı ve test aynı listeyi kullanır.
  M.terms = function (s, k) {
    var t = T(), m = s.mkt || { r: {} }, a = [['boom', M.boom(s) * t.dem[k]], ['war', M.lost(s, k) * t.war], ['resp', -(m.r[k] || 0)]];
    if (k !== 'oil') { a.push(['buy', Math.min(t.buyMax, M.buying(s, k) * t.buy)]); a.push(['ours', -Math.min(t.oursMax, t.ours * Math.log(1 + M.ours(s, k)))]); }
    if (k === 'metal') a.push(['tech', t.tech * Math.max(0, (s.sci.us && s.sci.us.computing || 0) - 1)]);
    if (k === 'uran') a.push(['arms', t.arms * Math.log(1 + ((s.nuke && (s.nuke.su || 0) + (s.nuke.us || 0)) || 0) / 10000)]);
    return a;
  };
  var total = function (s, k) { return CW.sum(M.terms(s, k), function (x) { return x[1]; }); };
  // Petrolde olay çarpanlarının üstüne binen pazar dengesi (CW.World.oilTarget kullanır)
  M.oil = function (s) { return s.mkt ? Math.exp(total(s, 'oil')) : 1; };
  M.target = function (s, k) { return k === 'oil' ? CW.World.oilTarget(s) : CW.clamp(Math.exp(total(s, k)), T().lo, T().hi); };
  // Arzın ve tasarrufun bugünkü fiyata verdiği uzun vadeli karşılık
  M.resp = function (s, k) { return T().resp[k] * CW.clamp(Math.log(M.price(s, k)), -T().dry, 2); };
  M.month = function (s) {
    var m = M.init(s), t = T();
    if (m.r.iron === undefined) { m.r.iron = 0; m.p.iron = 1; }
    KEYS.forEach(function (k) { m.r[k] = CW.round(m.r[k] + (M.resp(s, k) - m.r[k]) / t.lag, 5); });
    ['metal', 'iron', 'uran'].forEach(function (k) { m.p[k] = CW.round(m.p[k] + (M.target(s, k) - m.p[k]) * t.speed, 4); });
    m.ws = CW.round(m.ws + (Math.log(M.world(s)) - m.ws) / t.trend, 5);
  };
  // Biriken fazla arz: çöküş ihtimalinin ölçüsü
  M.glut = function (s) { return s.mkt ? s.mkt.r.oil : 0; };
  // Üreticiler fiyatı tutamazsa çöküş (yalnız oyunda, tahminde değil). Aynı olay CW.Rivals'ta Washington'un isteğiyle de olabilir.
  M.crash = function (s) {
    var t = T(), f = s.flags; if (f.oilWar !== undefined && s.t - f.oilWar < t.crashGap || M.glut(s) < t.glut || s.econ.oilIdx < t.crashFrom || M.lost(s, 'oil') > t.crashWar) return false;
    if (CW.Land.roll(s, 'petrol') >= t.crashP * (M.glut(s) / t.glut)) return false;
    M.collapse(s, 'Yüksek fiyat yıllarca yeni sahalar açtırdı; üreticiler kısıntıda anlaşamadı, petrol fiyatı çöküyor.'); return true;
  };
  M.collapse = function (s, txt) {
    s.flags.oilWar = s.t; CW.hist(s, txt, 3, 'economy');
    CW.news(s, 'Petrol fiyatları çöküyor', { su: 'Enerji ihracatının geliri azalıyor; Gosplan yeni hesap yapıyor.', west: 'Ucuz petrol Batı ekonomilerine nefes aldırıyor; Moskova\'nın döviz gelirleri eriyor.', nam: 'Petrol üreticisi ülkelerin gelirleri düştü.' }, 3, 'economy');
    if ((s.econ.trade.energyExp || 0) > 1500) CW.Events.queue(s, 'oil_price_collapse');
  };

  // ---------- Okuma ----------
  var WHY = {
    boom: ['dünya ekonomisi hızlı büyüyor, talep arzı aşıyor', 'dünya ekonomisi yavaşladı, talep zayıf'], war: ['savaş üretimin bir bölümünü pazardan çekti', ''],
    resp: ['düşük fiyat yıllarında yeni saha açılmadı', 'yüksek fiyat yeni sahalar açtırdı ve tasarrufu artırdı'], buy: ['bizim büyük alımlarımız fiyatı yükseltiyor', ''],
    ours: ['', 'açtığımız tesisler arzı büyüttü'], tech: ['elektronik sanayisi daha çok metal istiyor', ''], arms: ['silahlanma ve santraller uranyum istiyor', '']
  };
  M.dir = function (s, k) { var p = M.price(s, k), g = M.target(s, k); return g > p * 1.02 ? 1 : g < p * 0.98 ? -1 : 0; };
  // Tek cümlelik sebep: fiyatın gittiği yöne en çok iten kalem
  M.why = function (s, k) {
    if (k === 'oil') return CW.Loop.oilWhy(s).why; var d = M.dir(s, k); if (!d) { if (Math.abs(M.price(s, k) - 1) < 0.08) return 'arz ve talep dengeli'; d = M.price(s, k) > 1 ? 1 : -1; }
    var L = M.terms(s, k).filter(function (x) { return x[1] * d > 0.01 && WHY[x[0]][d > 0 ? 0 : 1]; }).sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); })[0];
    return L ? WHY[L[0]][d > 0 ? 0 : 1] : 'arz ve talep yeni dengesini buluyor';
  };
  M.view = function (s) { return ['oil', 'metal', 'iron', 'grain', 'uran'].filter(function (k) { return k !== 'uran' || CW.Supply.seen(s, 'uran'); }).map(function (k) { return { k: k, name: M.NAME[k], p: M.price(s, k), dir: M.dir(s, k), why: M.why(s, k) }; }); };

  // ---------- Döviz gelirine alışan ekonomi ----------
  // Sanayi ve raflar son yılların ihracat gelirine göre kurulur. Gelir hızla düşerse ithal parça ve mal yetmez, üretim geçici olarak azalır; ekonomi yıllar içinde uyum sağlar.
  // Rezervin güvenlik payının üstü açığın bir bölümünü kapatır. usd: bu ayki yıllık ihracat geliri (altın satışı hariç, milyon $). Rezervden harcanan tutarı (milyon $/ay) döndürür.
  M.fxShock = function (s, usd) {
    var e = s.econ, t = T(), h = e.fxHab === undefined ? usd : e.fxHab, gap = Math.max(0, h * (1 - t.habSlack) - usd), room = Math.max(0, e.reserves - (CW.FX ? CW.FX.target(s) : 1500) * t.habKeep), use = Math.min(gap / 12, room / t.habMonths);
    var g = (gap - use * 12) / Math.max(1, e.gdp * 1000 * CW.Economy.RUB_USD); e.fxHab = h + (usd - h) / t.hab; e.fxGap = Math.max(0, (e.fxGap || 0) + (g - (e.fxGap || 0)) / 6); if (e.fxGap < 1e-6) e.fxGap = 0;
    e.fxUse = use * 12; return use;
  };
  // Üretimden giden pay (0–habMax)
  M.fxCut = function (s) { return CW.Economy.cmd(s, 'shock') * Math.min(T().habMax, T().habK * Math.max(0, (s.econ.fxGap || 0) - T().habFree)); };
  // Gelir bir anda usd kadar düşse üretimden gidecek en büyük pay: rezervin karşıladığı kısım düşülür. Yalnız okur
  M.cutFor = function (s, usd) {
    var e = s.econ, t = T(), room = Math.max(0, e.reserves - (CW.FX ? CW.FX.target(s) : 1500) * t.habKeep) / t.habMonths * 12, g = Math.max(0, usd - (e.trade.exp || 0) * t.habSlack - room) / Math.max(1, e.gdp * 1000 * CW.Economy.RUB_USD);
    return CW.Economy.cmd(s, 'shock') * Math.min(t.habMax, t.habK * Math.max(0, g - t.habFree));
  };
  // Ayda bir haber: kayıp belirginleşince, en erken beş yılda bir
  M.note = function (s) {
    var c = M.fxCut(s), e = s.econ; if (c < T().noteAt || e.fxNote !== undefined && s.t - e.fxNote < 60) return; e.fxNote = s.t; var o = e.oilSm && e.oilIdx < e.oilSm * 0.9;
    CW.note(s, 'economy', 'Döviz geliri düştü, üretim aksıyor', (o ? 'Petrol fiyatı geriledi: ' + M.why(s, 'oil') + '. ' : 'İhracat geliri son yılların altında. ') + 'Sanayi eski gelire göre kurulmuştu; ithal parça ve mal yetmiyor. Üretim bugün yaklaşık %' + CW.fmt(c * 100, 1) + ' eksik. Ekonomi birkaç yılda uyum sağlar; yüksek rezerv ve enerji dışı ihracat kaybı azaltır.', 'economy');
  };
}());
