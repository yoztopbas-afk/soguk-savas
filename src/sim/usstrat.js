// V0.10 Aşama 7: ABD'nin karşı stratejisi ve ortak çıkar (CW.USStrat).
// Washington her yıl Moskova'nın son on yılını ölçer (ortak sayısı, petrol ülkeleri, Avrupa ile güven, savunma ve bilim payı);
// en belirgin iki yönelişe karşılık verir. Karşılık, yöneliş sürdükçe basamak yükseltir; yöneliş sönünce kalkar.
// Ekonomik blok büyürse rakip teklif (us_rival) ve ikincil yaptırım (us_sanction) dosyaları gelir.
// Ortak çıkar doğduğunda (silah, uzay, salgın, tahıl) gerçek iş birliği teklifi getirir; koşullar gerilim ve ihtiyaçtır.
// V0.10.2: karşı teklifimizle karşılaşan Washington aynı yardımı yinelemez; o ülkede yöntem değiştirir (X.MET, s.uss.met).
// Rastgelelik kullanmaz. Durum: s.uss = { h: [yıllık ölçüm], cur, alt, done, last, met }. Katsayılar CW.TUNE.uss.
(function () {
  'use strict';
  var X = CW.USStrat = {};
  var T = function () { return CW.TUNE.uss; };
  var NEAR = { ally: 1, dependent: 1, strategic: 1, econ: 1 };
  var EUR = ['GBR', 'FRA', 'BRD', 'ITA', 'NLD', 'BEL', 'DNK', 'NOR', 'GRC', 'TUR'];
  var ok = function (s, id) { return s.countries[id] && s.countries[id].alive && s.rel[id]; };
  var st = function (s) { if (!s.uss || !Array.isArray(s.uss.h)) s.uss = { h: [], cur: null, alt: 0, done: {} }; return s.uss; };
  X.partners = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && NEAR[c.suStatus] && s.rel[c.id]; }); };
  // Moskova'nın ekonomik çevresi: yakın ortaklar ile SSCB önderliğindeki ekonomik kuruluşların bağımsız üyeleri (dünya ekonomisindeki pay; Çin ayrı ölçülür)
  X.circle = function (s) {
    var ids = {}; X.partners(s).forEach(function (c) { ids[c.id] = 1; });
    Object.values(s.orgs).forEach(function (o) { if (o.active && o.leader === 'SU' && o.type === 'economic') o.members.forEach(function (m) { var c = s.countries[m]; if (c && c.alive && m !== 'SU' && ['satellite', 'soviet', 'annexed'].indexOf(c.suStatus) < 0) ids[m] = 1; }); });
    delete ids.CHN; delete ids.SU; delete ids.USA; return Object.keys(ids).filter(function (k) { return ok(s, k); });
  };
  X.ecShare = function (s) {
    var tot = s.econ.gdp * 3.8 + s.us.gdp; Object.values(s.countries).forEach(function (c) { if (c.alive && c.id !== 'USA' && c.id !== 'SU') tot += c.gdp; });
    return tot ? CW.sum(X.circle(s), function (k) { return s.countries[k].gdp; }) / tot + (s.fx && s.fx.bank ? 0.01 : 0) : 0;
  };
  X.chn = function (s) { return ok(s, 'CHN') && !s.flags.sinoSplit && s.countries.CHN.gov === 'communist' ? s.countries.CHN.gdp / Math.max(1, s.us.gdp) : 0; };
  X.measure = function (s) {
    var e = EUR.filter(function (id) { return ok(s, id); });
    return { t: s.t, bloc: X.partners(s).length, oil: CW.USGoals.oilDrift(s).length, ec: CW.round(X.ecShare(s), 4), eur: CW.round(CW.sum(e, function (id) { return s.rel[id].SU.trust; }) / Math.max(1, e.length), 1), def: CW.round(s.econ.policy.defense, 4), sci: CW.round(s.econ.policy.science, 4), chn: ok(s, 'CHN') && s.rel.CHN.SU.trust >= T().chnTrust ? CW.round(X.chn(s), 3) : 0 };
  };
  // Yönelişler: score (1 = belirgin), neden metni, karşılığın adı ve aylık etkisi
  X.LINES = {
    econ: { score: function (a, b) { return b.ec === undefined ? 0 : Math.max((b.ec - (a.ec === undefined ? b.ec : a.ec)) / T().ecGrow, b.ec / T().ecLevel); }, why: function (a, b) { return 'Moskova merkezli ekonomik çevrenin dünya ekonomisindeki payı %' + CW.fmt((b.ec || 0) * 100, 1) + (a.ec !== undefined ? ' (' + Math.round((b.t - a.t) / 12) + ' yıl önce %' + CW.fmt(a.ec * 100, 1) + ')' : ''); }, name: 'Ekonomik kuşatma', txt: 'Washington ekonomik blokunuzu hedef alıyor: ortaklarınıza rakip kredi ve pazar, Sovyet ihracatına engel.',
      month: function (s, L) { X.targets(s).forEach(function (id) { var r = s.rel[id]; r.USA.trust = CW.clamp(r.USA.trust + 0.1 * L.lvl, -100, 100); r.SU.econ = Math.max(0, r.SU.econ - 0.03 * L.lvl); }); } },
    sino: { score: function (a, b) { return (b.chn || 0) / T().chnGdp; }, why: function () { return 'Moskova–Pekin ortaklığı büyüyor ve ABD karşısında tek blok görüntüsü veriyor'; }, name: 'Pekin\'e açılım', txt: 'Washington, Pekin\'i Moskova\'dan ayırmaya çalışıyor: gizli temaslar, ticaret vaatleri ve teknoloji önerileri.',
      month: function (s, L) { if (!ok(s, 'CHN')) return; var r = s.rel.CHN; r.USA.trust = CW.clamp(r.USA.trust + 0.12 * L.lvl, -100, 100); r.SU.trust = CW.clamp(r.SU.trust - 0.05 * L.lvl, -100, 100); } },
    bloc: { score: function (a, b) { return (b.bloc - a.bloc) / 3; }, why: function (a, b) { return 'ortak ülke sayınız arttı (' + a.bloc + ' → ' + b.bloc + ')'; }, name: 'Alternatif kredi ve ticaret', txt: 'Washington, Moskova\'ya yaklaşan ülkelere kendi kredi ve pazar teklifini götürüyor.',
      month: function (s) { X.targets(s).forEach(function (id) { var r = s.rel[id]; r.USA.trust = CW.clamp(r.USA.trust + 0.2, -100, 100); r.SU.econ = Math.max(0, r.SU.econ - 0.05); s.countries[id].g += 0.0001; }); } },
    oil: { score: function (a, b) { return (b.oil - a.oil) / 1.5; }, why: function (a, b) { return 'petrol üreten ortaklarınız arttı (' + a.oil + ' → ' + b.oil + ')'; }, name: 'Alternatif enerji yatırımı', txt: 'Batı; nükleer santrallere, Kuzey Denizi\'ne ve tasarrufa yatırım yapıyor. Sovyet enerjisinin pazarı yavaş yavaş daralıyor.',
      month: function (s) { s.uss.alt = Math.min(1, CW.round(s.uss.alt + 0.012, 4)); } },
    tech: { score: function (a, b) { return (b.sci - a.sci) / 0.005; }, why: function (a, b) { return 'bilim bütçenizin millî gelirdeki payı arttı (%' + CW.fmt(a.sci * 100, 1) + ' → %' + CW.fmt(b.sci * 100, 1) + ')'; }, name: 'Sıkılaştırılmış CoCom ve araştırma hamlesi', txt: 'Bilgisayar ve sanayi teknolojisinde ihracat denetimi sıkılaştı; ABD kendi araştırma bütçesini büyütüyor.',
      month: function (s) { var u = s.sci && s.sci.us; if (u) ['computing', 'industry'].forEach(function (f) { if (typeof u[f] === 'number') u[f] += 0.002; }); } },
    eur: { score: function (a, b) { return (b.eur - a.eur) / 14; }, why: function (a, b) { return 'Batı Avrupa\'nın Moskova\'ya güveni arttı (' + CW.fmt(a.eur) + ' → ' + CW.fmt(b.eur) + ')'; }, name: 'Avrupa\'ya taviz', txt: 'Washington NATO içinde Avrupalılara daha çok söz hakkı ve ticaret kolaylığı veriyor.',
      month: function (s) { var o = s.orgs.NATO; if (o && o.active && o.cohesion !== undefined) o.cohesion = Math.min(1, o.cohesion + 0.0015); EUR.forEach(function (id) { if (ok(s, id)) s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust + 0.12, -100, 100); }); } },
    arm: { score: function (a, b) { return (b.def - a.def) / 0.02; }, why: function (a, b) { return 'savunma payınız arttı (%' + CW.fmt(a.def * 100, 1) + ' → %' + CW.fmt(b.def * 100, 1) + ')'; }, name: 'Silahlanma yarışı', txt: 'Kongre savunma bütçesini artırıyor.',
      month: function (s) { s.us.defense = Math.min(0.13, Math.max(s.us.defense, s.us.defense + 0.0002)); } },
    cut: { score: function (a, b) { return (a.def - b.def) / 0.02; }, why: function (a, b) { return 'savunma payınız azaldı (%' + CW.fmt(a.def * 100, 1) + ' → %' + CW.fmt(b.def * 100, 1) + ')'; }, name: 'Fırsatı tartıyor', txt: 'Washington bölünmüş durumda: güvercinler karşılıklı indirim, şahinler baskı istiyor. Gerilim düşükse indirim teklifi gelir.',
      month: function (s) { if (s.us.hawk > 0.55 && s.t % 12 === 0) CW.tens(s, 1); } }
  };
  X.targets = function (s) { var W = CW.Loop ? CW.Loop.usScore(s, CW.Loop.worthAll(s)) : {}; return X.circle(s).map(function (k) { return s.countries[k]; }).filter(function (c) { return c.gov !== 'communist'; }).sort(function (a, b) { return (W[b.id] || 0) - (W[a.id] || 0) || s.rel[a.id].SU.trust - s.rel[b.id].SU.trust || (a.id < b.id ? -1 : 1); }).slice(0, 3).map(function (c) { return c.id; }); };
  X.read = function (s) {
    return X.rank(s)[0] || null;
  };
  // Yönelişler önem sırasıyla. Savunma kesintisi bir tehdit değil fırsattır: öteki yönelişlerin arkasında kalır.
  X.rank = function (s) {
    var H = (s.uss && s.uss.h) || []; if (H.length < 4) return []; var a = H[0], b = H[H.length - 1];
    return Object.keys(X.LINES).map(function (k) { var v = X.LINES[k].score(a, b); return { k: k, v: CW.round(v, 2), r: v * (k === 'cut' ? T().cutRank : 1), why: X.LINES[k].why(a, b), yrs: Math.round((b.t - a.t) / 12) }; }).sort(function (p, q) { return q.r - p.r || (p.k < q.k ? -1 : 1); });
  };
  // Yürürlükteki karşılıklar (en çok iki): { k, since, why, yrs, lvl }
  X.on = function (s) { return s.uss ? s.uss.on || (s.uss.cur ? [s.uss.cur] : []) : []; };
  X.line = function (s, k) { return X.on(s).filter(function (l) { return l.k === k; })[0] || null; };
  X.active = function (s, k) { return !!X.line(s, k); };
  // Ekonomik kuşatma ve yaptırım: anlaşmalı ihracat gelirinin çarpanı
  X.tradeMult = function (s) { var e = X.line(s, 'econ'), u = s.uss || {}, t = T(); return 1 - ((e ? t.tradeHit * (e.lvl || 1) : 0) + (u.sanc !== undefined && s.t < u.sanc ? t.sancHit : 0)) * (u.shield ? 0.5 : 1); };
  // Başka modüllerin kullandığı çarpanlar
  X.energy = function (s) { return s.uss && s.uss.alt ? 1 - T().altMax * s.uss.alt : 1; };
  X.sciCost = function (s, f) { return X.active(s, 'tech') && (f === 'computing' || f === 'industry') ? T().cocom : 1; };
  X.month = function (s) {
    var U = st(s);
    if (U.t0 === undefined || s.t - U.t0 >= 12) {
      U.t0 = s.t; U.h.push(X.measure(s)); if (U.h.length > 11) U.h.shift();
      X.review(s, U);
    }
    X.on(s).forEach(function (L) { X.LINES[L.k].month(s, L); });
    X.metMonth(s, U);
    X.press(s, U);
    if (!X.active(s, 'oil') && U.alt > 0) U.alt = Math.max(0, CW.round(U.alt - 0.004, 4));
    X.offers(s);
  };
  // Yıllık değerlendirme: sönen karşılık kalkar, yeni yöneliş boş yere ya da belirgin biçimde zayıf olanın yerine geçer; süren karşılık basamak yükseltir
  X.review = function (s, U) {
    var K = X.rank(s), by = {}, t = T(); K.forEach(function (r) { by[r.k] = r; });
    var on = X.on(s).filter(function (l) { return by[l.k] && by[l.k].v >= 0.5; });
    on.forEach(function (l) {
      var n = s.t - l.since, to = n >= t.lvl3 ? 3 : n >= t.lvl2 ? 2 : 1; l.why = by[l.k].why; l.yrs = by[l.k].yrs;
      if (by[l.k].v >= 1 && to > (l.lvl || 1)) { l.lvl = (l.lvl || 1) + 1; if (CW.USGoals.seen(s) >= 1) CW.note(s, 'intel', 'KGB: Washington baskıyı artırıyor', X.LINES[l.k].name + ', ' + l.lvl + '. basamak. Dayanağı: ' + l.why + '.', 'power', true); } else if (!l.lvl) l.lvl = 1;
    });
    K.filter(function (r) { return r.v >= 1 && !on.some(function (l) { return l.k === r.k; }); }).slice(0, 2).forEach(function (r) {
      if (on.length >= 2) { var w = on.slice().sort(function (a, b) { return by[a.k].r - by[b.k].r; })[0]; if (r.r <= by[w.k].r * 1.25) return; on.splice(on.indexOf(w), 1); }
      on.push({ k: r.k, since: s.t, why: r.why, yrs: r.yrs, lvl: 1 }); CW.hist(s, 'Washington karşı stratejisini değiştirdi: ' + X.LINES[r.k].name.toLocaleLowerCase('tr') + '.', 1, 'world');
      if (CW.USGoals.seen(s) >= 1) CW.note(s, 'intel', 'KGB: Washington stratejimize karşılık veriyor', X.LINES[r.k].name + '. Dayanağı: ' + r.why + '. ' + X.LINES[r.k].txt, 'power', true);
    });
    on.sort(function (a, b) { return by[b.k].r - by[a.k].r; }); U.on = on; U.cur = on[0] || null;
  };
  // ---------- V0.10.2: yöntem değişikliği ----------
  X.MET = {
    market: { name: 'Amerikan pazarına ayrıcalıklı giriş', month: function (s, c, r) { r.USA.trust = CW.clamp(r.USA.trust + CW.TUNE.rival.metTrust, -100, 100); r.SU.econ = Math.max(0, r.SU.econ - CW.TUNE.rival.metEcon); } },
    security: { name: 'güvenlik güvencesi ve silah kredisi', month: function (s, c, r) { r.USA.trust = CW.clamp(r.USA.trust + CW.TUNE.rival.metTrust, -100, 100); if (r.USA.threat > 0) r.USA.threat = Math.max(0, r.USA.threat - 0.1); } },
    opposition: { name: 'muhalefet ve basınla doğrudan ilişki', month: function (s, c, r) { r.SU.trust = CW.clamp(r.SU.trust - CW.TUNE.rival.metOpp, -100, 100); } }
  };
  X.metOrder = function (c) { return c.gov === 'democracy' ? ['market', 'opposition', 'security'] : ['security', 'market', 'opposition']; };
  X.answered = function (s, id) {
    var U = st(s), c = s.countries[id]; if (!c || !c.alive || !s.rel[id]) return; U.met = U.met || {};
    var M = U.met[id] = U.met[id] || { m: null, t: s.t, used: [] }; if (M.m && s.t - M.t < CW.TUNE.rival.metLen) return;
    var k = X.metOrder(c).filter(function (x) { return M.used.indexOf(x) < 0; })[0]; M.t = s.t;
    if (!k) { M.m = null; M.used = []; M.quit = s.t + CW.TUNE.rival.quit; } else { M.m = k; M.used.push(k); }
    if (CW.USGoals.seen(s) < 1) return;
    var tl = k ? 'KGB: Washington yöntem değiştirdi' : 'KGB: Washington vazgeçti', tx = k ? c.name + ' için para teklifi sonuç vermedi. Yeni yöntem: ' + X.MET[k].name + '.' : c.name + ' için denenen yöntemler sonuç vermedi; Washington bu ülkeyi uzun süre zorlamayacak.';
    var old = s.notes.slice(0, 20).filter(function (n) { return n.t === s.t && n.title === tl; })[0]; // aynı ayın ülkeleri tek bildirimde
    if (old) old.text += ' ' + tx; else CW.note(s, 'intel', tl, tx, 'power');
  };
  X.avoid = function (s, id) { var M = s.uss && s.uss.met && s.uss.met[id], c = s.countries[id]; return !!(M && (M.quit && s.t < M.quit || M.m && s.t - M.t < CW.TUNE.rival.metLen)) || !!c && CW.Influence.ctrNow(s, c) > CW.TUNE.rival.avoid; };
  X.metMonth = function (s, U) { Object.keys(U.met || {}).forEach(function (id) { var M = U.met[id], c = s.countries[id]; if (!c || !c.alive || !s.rel[id]) { delete U.met[id]; return; } if (!M.m) return; if (s.t - M.t >= CW.TUNE.rival.metLen) { M.m = null; return; } X.MET[M.m].month(s, c, s.rel[id]); }); };
  // Baskı dosyaları: ortağa rakip teklif (ekonomik çizgiler) ve ikincil yaptırım (ekonomik kuşatma, 2. basamak)
  X.press = function (s, U) {
    var e = X.line(s, 'econ'), b = X.line(s, 'bloc'), t = T(); if (!e && !b || s.crisis || s.t % 3 !== 0 || (U.evT !== undefined && s.t - U.evT < t.evGap) || s.decisions.some(function (d) { return /^us_(rival|sanction)$/.test(d.ev || ''); })) return;
    if (e && (e.lvl || 1) >= 2 && !U.shield && (U.sancN || 0) < 2 && (U.sancT === undefined || s.t - U.sancT >= t.evGap * 3)) { U.evT = U.sancT = s.t; U.sancN = (U.sancN || 0) + 1; CW.Events.queue(s, 'us_sanction', { why: e.why }); return; }
    if (CW.Pole && CW.Pole.path(s) === 'us') return; // V0.12.1: yeni güce karşı birlikte dengeliyoruz
    var c = X.targets(s).filter(function (k) { return !U.rv || U.rv[k] === undefined || s.t - U.rv[k] >= 96; })[0]; if (!c) return;
    U.evT = s.t; U.rv = U.rv || {}; U.rv[c] = s.t; CW.Events.queue(s, 'us_rival', { cid: c, why: (e || b).why });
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
  var tr = function (s, id, k, d) { if (ok(s, id)) s.rel[id][k].trust = CW.clamp(s.rel[id][k].trust + d, -100, 100); }, su = function (s, id, m, t) { if (ok(s, id)) CW.remember(s, id, 'SU', m > 0 ? 'aid' : 'snub', m, t); };
  X.rivalCost = function (c) { return Math.round(CW.clamp(c.gdp * 12, 80, 900) / 10) * 10; };
  // V0.11.2: korunmak için yanımızda olan ve savunmamızdan kuşku duyan ortağa Washington daha iyi teklif götürür (0–1)
  var doubt = function (s, id) { return s.prot > 0.1 && CW.Influence.leans(s, id) ? s.prot : 0; };
  def({ id: 'us_rival', defIdx: 2, title: 'Washington ortağınıza rakip teklif götürdü', eff0: function (s, x) { if (s.countries[x.cid]) CW.Influence.needAdd(s, X.rivalCost(s.countries[x.cid])); },
    text: function (s, x) { var c = s.countries[x.cid]; return (c ? CW.Influence.over(s, X.rivalCost(c)) : '') + 'Amerikan heyeti ' + (c ? c.name : 'ortağınıza') + ' için düşük faizli kredi ve Amerikan pazarına giriş önerdi.' + (c && doubt(s, x.cid) ? ' Sovyet korumasından kuşku duyduğunu bildiği için güvenlik güvencesi de ekledi.' : '') + ' Teklifin nedeni: ' + x.why + '. Ülkenin yönetimi iki teklifi yan yana koydu ve Moskova\'nın cevabını bekliyor.'; },
    opts: function (s, x) {
      var c = s.countries[x.cid] || { gdp: 10, name: 'ülke' }, cost = X.rivalCost(c), O;
      O = [
        { t: 'Teklifi karşıla: Sovyet kredisi (' + cost + ' milyon $)', ok: cash(cost), now: 'Ülke yanınızda kalır; güven ve bağımlılık artar.', later: 'Washington çizgisini sürdürürse yıllar sonra daha pahalı bir teklifle dönebilir.', eff: function (s2) { s2.econ.reserves -= cost; var k = c.id ? CW.Influence.ctrMult(s2, c) : 1; su(s2, x.cid, CW.round(7 * k, 1), 'Moskova Amerikan teklifine karşılık verdi'); if (c.dep !== undefined || c.id) c.dep = Math.min(100, (c.dep || 0) + 4 * k); if (c.id) CW.Influence.ctrHit(s2, c); CW.hist(s2, 'Moskova, ' + c.name + ' için Washington\'ın kredi teklifini karşıladı.', 1, 'diplomacy'); } },
        { t: 'Pazarı aç: ortağın mallarına ayrıcalıklı alım', now: 'Döviz çıkmaz; ülkeyle ticaret derinleşir, teknokratlar memnun olur, sertlik yanlıları yakınır.', later: 'Öteki ortaklar da aynı ayrıcalığı bekler: her birinin güveni biraz azalır.', eff: function (s2) { if (ok(s2, x.cid)) s2.rel[x.cid].SU.econ = Math.min(100, s2.rel[x.cid].SU.econ + 5); su(s2, x.cid, 4, 'Moskova pazarını açtı'); X.circle(s2).forEach(function (k) { if (k !== x.cid) tr(s2, k, 'SU', -1); }); CW.Politics.factionShock(s2, { techno: 2, hard: -2 }); } },
        { t: 'Karşılık verme', now: 'Kaynak korunur; ülke Washington\'a yaklaşır, Moskova ile ticareti geriler.', later: 'Güven yeterince düşerse ortaklık statüsü gözden geçirilir.', eff: function (s2) { tr(s2, x.cid, 'USA', 10 * (1 + CW.TUNE.prot.offer * doubt(s2, x.cid))); if (ok(s2, x.cid)) s2.rel[x.cid].SU.econ = Math.max(0, s2.rel[x.cid].SU.econ - 6); su(s2, x.cid, -5, 'Moskova Amerikan teklifine karşılık vermedi'); } }
      ];
      var up = c.id && CW.Influence.raiseOpt(s, cost, O[0].eff); if (up) O.push(up); return O; // V0.12: Washington kuralının sınırı aşılmışsa
    } });
  def({ id: 'us_sanction', defIdx: 2, title: 'Kongre ekonomik blokunuza ikincil yaptırım getirdi',
    text: function (s, x) { return 'Yeni Amerikan yasası, Moskova\'nın ekonomik çevresiyle iş yapan şirketleri dolar piyasasından dışlıyor. Gerekçe: ' + x.why + '. Ortaklarınız ödemelerini nasıl yapacaklarını soruyor.'; },
    opts: [
      { t: 'Ruble temelli ortak ödeme sistemi kur (600 milyon $)', ok: cash(600), now: 'Yaptırım uygulanmaz; ekonomik kuşatmanın ihracat kaybı kalıcı olarak yarıya iner.', later: 'Washington\'da şahinler güçlenir; blok dolara daha az bağımlı olur.', eff: function (s) { s.econ.reserves -= 600; s.uss.shield = 1; s.us.hawk = Math.min(0.9, s.us.hawk + 0.05); X.circle(s).forEach(function (k) { tr(s, k, 'SU', 2); }); CW.hist(s, 'Moskova ortaklarıyla ruble temelli ödeme sistemini kurdu.', 3, 'economy'); } },
      { t: 'Washington ile pazarlık et: blokun genişlemesini dondur', now: 'Yaptırım kalkar, gerilim azalır; ortaklarınız yalnız bırakıldığını düşünür.', later: 'Ekonomik kuşatma bir basamak geriler; çevreniz büyümeyi sürdürürse yeniden sertleşir.', eff: function (s) { var e = X.line(s, 'econ'); if (e) { e.lvl = Math.max(1, (e.lvl || 1) - 1); e.since = s.t; } warm(s, 4, 0.03); X.circle(s).forEach(function (k) { su(s, k, -4, 'Moskova bloku Washington ile pazarlık konusu yaptı'); }); rem(s, 4, 'Ekonomik blok görüşmeleri'); } },
      { t: 'Yaptırımı göğüsle', now: 'Üç yıl boyunca anlaşmalı ihracat gelirinin %12\'si kaybedilir; siyasi taviz verilmez.', later: 'Süre dolunca kayıp biter; kuşatma sürüyorsa ikinci bir yaptırım dalgası gelebilir.', eff: function (s) { s.uss.sanc = s.t + T().sancLen; CW.Politics.factionShock(s, { hard: 2, techno: -2 }); CW.hist(s, 'ABD, Moskova\'nın ekonomik çevresine ikincil yaptırım uyguladı.', 2, 'economy'); } }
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
    var L = CW.USGoals.seen(s), U = s.uss || { cur: null, h: [] }, R = s.uss && U.h.length >= 4 ? X.read(s) : null;
    var on = L >= 1 ? X.on(s).map(function (c) { return { k: c.k, lvl: c.lvl || 1, name: X.LINES[c.k].name, txt: X.LINES[c.k].txt, why: c.why, yrs: c.yrs, since: c.since, targets: L >= 2 && (c.k === 'bloc' || c.k === 'econ') ? X.targets(s).map(function (id) { return s.countries[id].name; }) : null }; }) : [];
    return { known: L >= 1, on: on, cur: on[0] || null, trade: L >= 1 ? X.tradeMult(s) : 1, shield: !!U.shield, met: L >= 2 ? Object.keys(U.met || {}).filter(function (id) { return U.met[id].m && s.countries[id]; }).map(function (id) { return { name: s.countries[id].name, how: X.MET[U.met[id].m].name, until: U.met[id].t + CW.TUNE.rival.metLen }; }) : [], read: R, alt: L >= 1 ? U.alt || 0 : 0 };
  };
})();
