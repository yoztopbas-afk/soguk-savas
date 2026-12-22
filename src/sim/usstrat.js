// V0.10 Aşama 7: ABD'nin karşı stratejisi ve ortak çıkar (CW.USStrat).
// Washington her yıl Moskova'nın son on yılını ölçer (ortak sayısı, petrol ülkeleri, Avrupa ile güven, savunma ve bilim payı);
// en belirgin yönelişe karşılık verir. Karşılık, yöneliş sürdükçe etkisini uygular; yöneliş sönünce kalkar.
// Ortak çıkar doğduğunda (silah, uzay, salgın, tahıl) gerçek iş birliği teklifi getirir; koşullar gerilim ve ihtiyaçtır.
// Rastgelelik kullanmaz. Durum: s.uss = { h: [yıllık ölçüm], cur, alt, done, last }. Katsayılar CW.TUNE.uss.
(function () {
  'use strict';
  var X = CW.USStrat = {};
  var T = function () { return CW.TUNE.uss; };
  var NEAR = { ally: 1, dependent: 1, strategic: 1, econ: 1 };
  var EUR = ['GBR', 'FRA', 'BRD', 'ITA', 'NLD', 'BEL', 'DNK', 'NOR', 'GRC', 'TUR'];
  var ok = function (s, id) { return s.countries[id] && s.countries[id].alive && s.rel[id]; };
  var st = function (s) { if (!s.uss || !Array.isArray(s.uss.h)) s.uss = { h: [], cur: null, alt: 0, done: {} }; return s.uss; };
  X.partners = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && NEAR[c.suStatus] && s.rel[c.id]; }); };
  X.measure = function (s) {
    var e = EUR.filter(function (id) { return ok(s, id); });
    return { t: s.t, bloc: X.partners(s).length, oil: CW.USGoals.oilDrift(s).length, eur: CW.round(CW.sum(e, function (id) { return s.rel[id].SU.trust; }) / Math.max(1, e.length), 1), def: CW.round(s.econ.policy.defense, 4), sci: CW.round(s.econ.policy.science, 4) };
  };
  // Yönelişler: score (1 = belirgin), neden metni, karşılığın adı ve aylık etkisi
  X.LINES = {
    bloc: { score: function (a, b) { return (b.bloc - a.bloc) / 3; }, why: function (a, b) { return 'ortak ülke sayınız ' + a.bloc + '\'den ' + b.bloc + '\'e çıktı'; }, name: 'Alternatif kredi ve ticaret', txt: 'Washington, Moskova\'ya yaklaşan ülkelere kendi kredi ve pazar teklifini götürüyor.',
      month: function (s) { X.targets(s).forEach(function (id) { var r = s.rel[id]; r.USA.trust = CW.clamp(r.USA.trust + 0.2, -100, 100); r.SU.econ = Math.max(0, r.SU.econ - 0.05); s.countries[id].g += 0.0001; }); } },
    oil: { score: function (a, b) { return (b.oil - a.oil) / 1.5; }, why: function (a, b) { return 'petrol üreten ortaklarınız ' + a.oil + '\'den ' + b.oil + '\'e çıktı'; }, name: 'Alternatif enerji yatırımı', txt: 'Batı; nükleer santrallere, Kuzey Denizi\'ne ve tasarrufa yatırım yapıyor. Sovyet enerjisinin pazarı yavaş yavaş daralıyor.',
      month: function (s) { s.uss.alt = Math.min(1, CW.round(s.uss.alt + 0.012, 4)); } },
    tech: { score: function (a, b) { return (b.sci - a.sci) / 0.005; }, why: function (a, b) { return 'bilim bütçeniz millî gelirin %' + CW.fmt(a.sci * 100, 1) + '\'inden %' + CW.fmt(b.sci * 100, 1) + '\'ine çıktı'; }, name: 'Sıkılaştırılmış CoCom ve araştırma hamlesi', txt: 'Bilgisayar ve sanayi teknolojisinde ihracat denetimi sıkılaştı; ABD kendi araştırma bütçesini büyütüyor.',
      month: function (s) { var u = s.sci && s.sci.us; if (u) ['computing', 'industry'].forEach(function (f) { if (typeof u[f] === 'number') u[f] += 0.002; }); } },
    eur: { score: function (a, b) { return (b.eur - a.eur) / 14; }, why: function (a, b) { return 'Batı Avrupa\'nın Moskova\'ya güveni ' + CW.fmt(a.eur) + '\'den ' + CW.fmt(b.eur) + '\'e çıktı'; }, name: 'Avrupa\'ya taviz', txt: 'Washington NATO içinde Avrupalılara daha çok söz hakkı ve ticaret kolaylığı veriyor.',
      month: function (s) { var o = s.orgs.NATO; if (o && o.active && o.cohesion !== undefined) o.cohesion = Math.min(1, o.cohesion + 0.0015); EUR.forEach(function (id) { if (ok(s, id)) s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust + 0.12, -100, 100); }); } },
    arm: { score: function (a, b) { return (b.def - a.def) / 0.02; }, why: function (a, b) { return 'savunma payınız %' + CW.fmt(a.def * 100, 1) + '\'ten %' + CW.fmt(b.def * 100, 1) + '\'e çıktı'; }, name: 'Silahlanma yarışı', txt: 'Kongre savunma bütçesini artırıyor.',
      month: function (s) { s.us.defense = Math.min(0.13, Math.max(s.us.defense, s.us.defense + 0.0002)); } },
    cut: { score: function (a, b) { return (a.def - b.def) / 0.02; }, why: function (a, b) { return 'savunma payınız %' + CW.fmt(a.def * 100, 1) + '\'ten %' + CW.fmt(b.def * 100, 1) + '\'e indi'; }, name: 'Fırsatı tartıyor', txt: 'Washington bölünmüş durumda: güvercinler karşılıklı indirim, şahinler baskı istiyor. Gerilim düşükse indirim teklifi gelir.',
      month: function (s) { if (s.us.hawk > 0.55 && s.t % 12 === 0) CW.tens(s, 1); } }
  };
  X.targets = function (s) { return X.partners(s).filter(function (c) { return c.gov !== 'communist'; }).sort(function (a, b) { return s.rel[a.id].SU.trust - s.rel[b.id].SU.trust || (a.id < b.id ? -1 : 1); }).slice(0, 3).map(function (c) { return c.id; }); };
  X.read = function (s) {
    var H = st(s).h; if (H.length < 4) return null; var a = H[0], b = H[H.length - 1], best = null;
    Object.keys(X.LINES).forEach(function (k) { var v = X.LINES[k].score(a, b); if (!best || v > best.v) best = { k: k, v: v }; });
    return { k: best.k, v: CW.round(best.v, 2), why: X.LINES[best.k].why(a, b), yrs: Math.round((b.t - a.t) / 12) };
  };
  X.active = function (s, k) { return !!(s.uss && s.uss.cur && s.uss.cur.k === k); };
  // Başka modüllerin kullandığı çarpanlar
  X.energy = function (s) { return s.uss && s.uss.alt ? 1 - T().altMax * s.uss.alt : 1; };
  X.sciCost = function (s, f) { return X.active(s, 'tech') && (f === 'computing' || f === 'industry') ? T().cocom : 1; };
  X.month = function (s) {
    var U = st(s);
    if (U.t0 === undefined || s.t - U.t0 >= 12) {
      U.t0 = s.t; U.h.push(X.measure(s)); if (U.h.length > 11) U.h.shift();
      var R = X.read(s), old = U.cur;
      if (R && R.v >= 1) { if (!old || (old.k !== R.k && R.v > 1.25)) { U.cur = { k: R.k, since: s.t, why: R.why, yrs: R.yrs }; CW.hist(s, 'Washington karşı stratejisini değiştirdi: ' + X.LINES[R.k].name.toLocaleLowerCase('tr') + '.', 1, 'world'); if (CW.USGoals.seen(s) >= 1) CW.note(s, 'intel', 'KGB: Washington stratejimize karşılık veriyor', X.LINES[R.k].name + '. Dayanağı: son ' + R.yrs + ' yılda ' + R.why + '. ' + X.LINES[R.k].txt, 'power', true); } else if (old.k === R.k) { old.why = R.why; old.yrs = R.yrs; } }
      else if (old && (!R || X.LINES[old.k].score(U.h[0], U.h[U.h.length - 1]) < 0.5)) { U.cur = null; }
    }
    if (U.cur) X.LINES[U.cur.k].month(s);
    if (!X.active(s, 'oil') && U.alt > 0) U.alt = Math.max(0, CW.round(U.alt - 0.004, 4));
    X.offers(s);
  };
  // ---------- Ortak çıkar: iş birliği teklifleri ----------
  X.COOP = {
    coop_arms: function (s) { return s.tension < 55 && (X.active(s, 'cut') || s.econ.policy.defense < 0.08) && s.us.hawk < 0.6 ? 'savunma payımızın düşmesi' : null; },
    coop_space: function (s) { return s.tension < 55 && s.sci.lvl.space >= T().space && (s.sci.us.space || 0) >= T().space ? 'iki tarafın da uzayda olgunlaşması' : null; },
    coop_epi: function (s) { return s.tension < 65 && s.sci.lvl.medicine >= T().med ? 'Sovyet tıbbının düzeyi' : null; },
    coop_grain: function (s) { return s.tension < 60 && s.econ.foodBal < 0.985 && !(s.powers && s.powers.canDeal !== undefined && s.t - s.powers.canDeal < 36) ? 'tahıl açığımız ve Amerikan çiftçisinin fazlası' : null; }
  };
  X.offers = function (s) {
    var U = st(s); if (s.crisis || (U.last !== undefined && s.t - U.last < T().gap) || s.wars.some(function (w) { return w.active && (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); }) || s.t < 24) return;
    Object.keys(X.COOP).some(function (k) { if (U.done[k] !== undefined && s.t - U.done[k] < (k === 'coop_grain' ? 96 : 9999)) return false; var w = X.COOP[k](s); if (!w) return false; U.done[k] = s.t; U.last = s.t; CW.Events.queue(s, k, { why: w }); return true; });
  };
  var def = function (d) { d.repeat = true; d.cat = 'diplomacy'; d.critical = false; d.cond = function () { return false; }; CW.Events.DEFS[d.id] = d; };
  var rem = function (s, m, t) { CW.remember(s, 'USA', 'SU', m > 0 ? 'treaty' : 'snub', m, t); };
  var cash = function (n) { return function (s) { return s.econ.reserves >= n ? null : 'Yetersiz döviz (' + n + ' milyon $ gerekli)'; }; };
  var warm = function (s, t, h) { CW.tens(s, -t); s.us.hawk = Math.max(-0.8, s.us.hawk - h); };
  def({ id: 'coop_arms', defIdx: 1, title: 'Washington karşılıklı indirim öneriyor',
    text: function (s, x) { return 'Amerikan elçisi, iki tarafın da savunma harcamasını aynı anda azaltmasını öneriyor. Teklifin zemini: ' + x.why + '. Generaller tek taraflı zayıflık görüntüsünden çekiniyor.'; },
    opts: [
      { t: 'Kabul et: iki taraf da indirsin', now: 'Gerilim azalır, ABD savunma payını düşürür; ordu hoşnutsuz.', later: 'Savunma payınızı yeniden yükseltirseniz Washington bunu yıllık değerlendirmesinde görür.', eff: function (s) { warm(s, 6, 0.06); s.us.defense = Math.max(0.03, s.us.defense - 0.006); rem(s, 7, 'Karşılıklı indirim'); CW.Politics.factionShock(s, { mil: -4, reform: 3, techno: 2 }); CW.hist(s, 'SSCB ve ABD savunma harcamalarında karşılıklı indirime gitti.', 2, 'diplomacy'); } },
      { t: 'Önce denetim usulünü görüşelim', now: 'Gerilim biraz azalır; kimse bir şey vermez.', later: 'Teklif yinelenmez.', eff: function (s) { warm(s, 2, 0.01); rem(s, 2, 'Denetim görüşmeleri'); } },
      { t: 'Reddet', now: 'Ordu memnun; Washington\'da şahinler güçlenir.', later: 'Amerikan savunma bütçesi yüksek kalır.', eff: function (s) { s.us.hawk = Math.min(0.9, s.us.hawk + 0.04); rem(s, -3, 'İndirim teklifi reddedildi'); CW.Politics.factionShock(s, { mil: 3 }); } }
    ] });
  def({ id: 'coop_space', defIdx: 1, title: 'Ortak uzay uçuşu teklifi',
    text: function (s, x) { return 'NASA, iki ülkenin gemilerinin yörüngede kenetleneceği ortak bir uçuş öneriyor. Teklifin zemini: ' + x.why + '. Bilim insanları istekli, güvenlik servisi teknoloji sızmasından endişeli.'; },
    opts: [
      { t: 'Kabul et ve teknik ekipleri birleştir (150 milyon $)', ok: cash(150), now: 'Gerilim azalır, itibar ve uzay bilgisi artar; güvenlik kadroları hoşnutsuz.', later: 'ABD de bizim kenetlenme deneyimimizden öğrenir.', eff: function (s) { s.econ.reserves -= 150; warm(s, 5, 0.04); s.culture.prestige += 4; s.sci.lvl.space += 0.06; s.sci.us.space += 0.04; rem(s, 6, 'Ortak uzay uçuşu'); CW.Politics.factionShock(s, { techno: 4, sec: -3, hard: -2 }); CW.hist(s, 'Sovyet ve Amerikan gemileri yörüngede kenetlendi.', 3, 'science'); } },
      { t: 'Yalnızca ortak kurtarma protokolü', now: 'Küçük bir yumuşama; bilgi paylaşılmaz.', later: 'Teklif yinelenmez.', eff: function (s) { warm(s, 2, 0.01); s.culture.prestige += 1; rem(s, 2, 'Uzay kurtarma protokolü'); } },
      { t: 'Reddet: uzay yarışı sürüyor', now: 'Sertlik yanlıları memnun; bilim çevreleri hayal kırıklığı yaşar.', later: 'Yarış her iki tarafın bütçesinde sürer.', eff: function (s) { rem(s, -2, 'Ortak uçuş reddedildi'); CW.Politics.factionShock(s, { hard: 2, techno: -3 }); } }
    ] });
  var poor = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && s.rel[c.id] && ['africa', 'asia', 'mideast', 'americas'].indexOf(c.region) >= 0 && c.gdp / Math.max(0.1, c.pop) < 1; }); };
  def({ id: 'coop_epi', defIdx: 0, title: 'Salgına karşı ortak aşı kampanyası',
    text: function (s, x) { return 'Dünya Sağlık Örgütü, Sovyet aşısı ve Amerikan lojistiğiyle çiçek hastalığını yeryüzünden silmeyi öneriyor. Teklifin zemini: ' + x.why + '.'; },
    opts: [
      { t: 'Aşıyı bağışla ve kampanyaya katıl (60 milyon $)', ok: cash(60), now: 'Yoksul ülkelerde güven, dünyada itibar artar; gerilim azalır.', later: 'Sovyet tıbbı kampanyadan deneyim kazanır.', eff: function (s) { s.econ.reserves -= 60; warm(s, 3, 0.02); s.culture.soft += 2; s.sci.lvl.medicine += 0.04; poor(s).forEach(function (c) { s.rel[c.id].SU.trust = CW.clamp(s.rel[c.id].SU.trust + 3, -100, 100); }); rem(s, 4, 'Ortak aşı kampanyası'); CW.hist(s, 'SSCB ve ABD çiçek hastalığına karşı ortak kampanya başlattı.', 2, 'science'); } },
      { t: 'Kendi kampanyamızı yürütelim (120 milyon $)', ok: cash(120), now: 'İtibarın tamamı bizim; Washington ile yumuşama olmaz.', later: 'Yoksul ülkeler yardımı Moskova\'nın adıyla hatırlar.', eff: function (s) { s.econ.reserves -= 120; s.culture.soft += 2; s.culture.prestige += 1; poor(s).forEach(function (c) { s.rel[c.id].SU.trust = CW.clamp(s.rel[c.id].SU.trust + 4, -100, 100); }); CW.hist(s, 'Sovyet aşı kampanyası onlarca ülkeye ulaştı.', 2, 'science'); } },
      { t: 'Katılma', now: 'Para harcanmaz; dünya kamuoyunda soğuk karşılanır.', later: 'Kampanyayı Washington tek başına yürütür.', eff: function (s) { s.culture.soft -= 1; poor(s).forEach(function (c) { s.rel[c.id].USA.trust = CW.clamp(s.rel[c.id].USA.trust + 2, -100, 100); }); } }
    ] });
  def({ id: 'coop_grain', defIdx: 1, title: 'Uzun vadeli tahıl anlaşması',
    text: function (s, x) { return 'Amerikan Tarım Bakanlığı üç yıllık, indirimli bir tahıl anlaşması öneriyor. Teklifin zemini: ' + x.why + '. Raflar için iyi, bağımlılık için tartışmalı.'; },
    opts: [
      { t: 'İmzala', now: 'Üç yıl boyunca ithal tahıl %15 ucuzlar, gerilim azalır; sertlik yanlıları hoşnutsuz.', later: 'Süre bitince fiyat normale döner; tarım yatırımı yapılmadıysa açık sürer.', eff: function (s) { if (!s.powers) s.powers = { done: {}, deals: [], cub: 0 }; s.powers.canDeal = s.t; warm(s, 3, 0.03); rem(s, 4, 'Tahıl anlaşması'); CW.Politics.factionShock(s, { hard: -3, techno: 1 }); CW.hist(s, 'ABD ile uzun vadeli tahıl anlaşması imzalandı.', 2, 'diplomacy'); } },
      { t: 'Yalnızca ihtiyaç oldukça alalım', now: 'Bağımlılık doğmaz, indirim de olmaz.', later: 'Tahıl açığı sürerse teklif yıllar sonra yeniden gelebilir.', eff: function (s) { rem(s, 1, 'Tahıl görüşmeleri'); } }
    ] });
  // Oyuncunun gördüğü (KGB'nin Washington istasyonu ölçüsünde; kendi on yılımızın okuması her zaman açık)
  X.view = function (s) {
    var L = CW.USGoals.seen(s), U = s.uss || { cur: null, h: [] }, R = s.uss && U.h.length >= 4 ? X.read(s) : null, c = U.cur;
    return { known: L >= 1, cur: L >= 1 && c ? { name: X.LINES[c.k].name, txt: X.LINES[c.k].txt, why: c.why, yrs: c.yrs, since: c.since, targets: L >= 2 && c.k === 'bloc' ? X.targets(s).map(function (id) { return s.countries[id].name; }) : null } : null, read: R, alt: L >= 1 ? U.alt || 0 : 0 };
  };
})();
