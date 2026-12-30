// V0.9.7: döviz yönetimi. Oyuncu asgari rezervi ve stratejiyi belirler; Dış Ticaret Bakanlığı fazlayı mevcut kanallardan kullanır.
// Dinamik rezerv hedefi, müttefik kalkınma fonu, büyük kalkınma paketleri (oyuncu onayı) ve Sosyalist Kalkınma Bankası.
// V0.10.2: büyük ve kalıcı projeler (FX.BIG): Batı'dan komple fabrika, müttefikte sanayi bölgesi, Avrupa boru hattı. Aynı proje listesini
// (s.fx.projects) kullanır: { k, id, cost, left, per, sup, wait, over }; bitenler s.fx.built'te durur ve her yıl döviz ile mal getirir.
(function () {
  'use strict';
  var FX = CW.FX = {};
  var ALLY = { soviet: 1, satellite: 1, dependent: 1, ally: 1 };

  FX.STRATS = {
    balanced: { name: 'Dengeli kalkınma', w: { tech: 0.3, cons: 0.2, dev: 0.25, debt: 0.1, raw: 0.15 } },
    tech: { name: 'Bilim ve teknoloji öncelikli', w: { tech: 0.6, cons: 0.1, dev: 0.1, debt: 0.1, raw: 0.1 } },
    welfare: { name: 'Halkın refahı öncelikli', w: { tech: 0.15, cons: 0.6, dev: 0.1, debt: 0.05, raw: 0.1 } },
    abroad: { name: 'Dış yatırımlar ve diplomatik nüfuz', w: { tech: 0.1, cons: 0.1, dev: 0.6, debt: 0.05, raw: 0.15 } },
    save: { name: 'Rezerv biriktirme ve borç ödeme', w: { tech: 0.1, cons: 0, dev: 0, debt: 0.9, raw: 0 } }
  };
  FX.CH = { tech: 'Teknoloji ve makine alımı', cons: 'Tüketim malı ithalatı', dev: 'Müttefik kalkınma fonu', debt: 'Dış borcun erken ödenmesi', raw: 'Stratejik hammadde ve enerji yatırımı', bank: 'Sosyalist Kalkınma Bankası' };

  FX.init = function (s) {
    if (!s.fx || typeof s.fx !== 'object') s.fx = { auto: false, min: 0, strat: 'balanced', last: {}, tot: {}, props: [] };
    if (!s.fx.last) s.fx.last = {}; if (!s.fx.tot) s.fx.tot = {}; if (!s.fx.props) s.fx.props = [];
    return s.fx;
  };
  FX.allies = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'USA' && c.id !== 'SU' && ALLY[c.suStatus]; }); };
  FX.extDebt = function (s) { return CW.sum(s.econ.debt || [], function (d) { return d.kind === 'ext' && d.left > 0 ? d.principal : 0; }); };

  // Dinamik rezerv hedefi (milyon $): 3 aylık ithalat + 12 aylık dış borç servisi; savaş ve kriz riski hedefi büyütür
  FX.target = function (s) {
    var e = s.econ, imp = e.impSm !== undefined ? e.impSm : (e.trade && e.trade.imp) || 0; // V0.10.2: bir yıllık ortalama (aylık değer bakanlığın alımını bir ay açıp bir ay kapatıyordu)
    var serv = CW.sum(e.debt || [], function (d) { return d.kind === 'ext' && d.left > 0 ? (d.principal * d.rate + d.principal / Math.max(1, d.left) * 12) : 0; });
    var risk = 1 + (s.crisis ? 0.25 : 0) + (s.wars.some(function (w) { return w.active && (w.a.concat(w.b).indexOf('SU') >= 0); }) ? 0.25 : 0);
    return Math.max(1500, (imp * 0.25 + serv) * risk);
  };
  // Oyuncunun asgari rezervi hedefin altına inemez
  FX.floor = function (s) { var f = FX.init(s); return Math.max(FX.target(s), f.min || 0); };
  // Bakanlığın harcayabileceği fazla: tabanın %5'i ve bir aylık dış ticaret açığı kadar pay bırakılır (ay içi ithalat rezervi tabanın altına itmesin)
  FX.margin = function (s) { var t = s.econ.trade || {}; return FX.floor(s) * 0.05 + Math.max(0, ((t.imp || 0) - (t.exp || 0)) / 12) + Math.max(0, -((s.econ.blocFx || 0) / 12)); };
  FX.surplus = function (s) { return Math.max(0, s.econ.reserves - FX.floor(s) - FX.margin(s)); };

  FX.setAuto = function (s, on, min, strat) {
    var f = FX.init(s);
    if (strat && !FX.STRATS[strat]) return CW.fail('Bilinmeyen strateji');
    if (min !== undefined && (!(min >= 0) || min > 200000)) return CW.fail('Asgari rezerv 0 ile 200 milyar $ arasında olmalı');
    if (on && !f.auto && s.econ.autoImp > 0 && !s.econ.fxCons) s.econ.fxCons = s.econ.autoImp / 12 * 0.6; // V0.10.2: devir ayında tüketim malı ithalatı kesilmez
    f.auto = !!on; if (min !== undefined) f.min = Math.round(min); if (strat) f.strat = strat;
    return CW.ok(on ? 'Döviz fazlasının yönetimi Dış Ticaret Bakanlığına devredildi: ' + FX.STRATS[f.strat].name + '.' : 'Döviz yönetimi yeniden sizde.');
  };

  // ---------- Kanallar (miktarlar milyon $) ----------
  FX.apply = {
    tech: function (s, a) { var e = s.econ, k = (s.us.cocomPlus ? 0.5 : 1) * a * 0.2 / 1e6; e.tfp = (e.tfp || 1) * (1 + k / (1 + k / 0.0003)); return a; }, // KALİBRASYON (ölçüm): ayda en çok ~%0,03 verimlilik; daha yükseği ekonomik zaferi 1989'a çekiyordu
    cons: function (s, a) { s.econ.fxCons = (s.econ.fxCons || 0) + a; return a; },
    raw: function (s, a) { var sec = s.econ.sec.energy; if (sec) sec.K += a / 1000 / CW.Economy.RUB_USD; return a; },
    debt: function (s, a) {
      var left = a; (s.econ.debt || []).forEach(function (d) { if (left <= 0 || d.kind !== 'ext' || d.left <= 0) return; var p = Math.min(left, d.principal); d.principal -= p; left -= p; });
      return a - left;
    },
    dev: function (s, a) {
      var al = FX.allies(s); if (!al.length) return 0;
      var W = CW.sum(al, function (c) { return Math.sqrt(Math.max(1, c.gdp)); }), used = 0;
      al.forEach(function (c) {
        var cap = c.gdp * 1000 * 0.01 / 12; // yılda GSYH'nin en çok %1'i: azalan getiri ve emilim sınırı
        var x = Math.min(cap, a * Math.sqrt(Math.max(1, c.gdp)) / W); if (x <= 0) return;
        FX.invest(s, c, x, 0.6); used += x;
      });
      return used;
    }
  };
  // Bir ülkeye kalkınma yatırımı: ekonomisi büyür, bağımlılık ve güven artar; bağımlılık çok yükselirse tepki doğar
  FX.invest = function (s, c, x, eff) {
    c.gdp *= 1 + x / 1000 / Math.max(1, c.gdp) * eff;
    c.dep = CW.clamp((c.dep || 0) + x / Math.max(1, c.gdp) * 0.02, 0, 100);
    var r = s.rel[c.id]; if (r && r.SU) r.SU.trust = CW.clamp(r.SU.trust + Math.min(0.6, x / 400) - ((c.dep || 0) > 70 ? 0.3 : 0), -100, 100);
    c.flags = c.flags || {}; c.flags.suDev = (c.flags.suDev || 0) + x;
  };

  // V0.10.2: raflar boşken bakanlık önce tüketim malı alır (biriktirme stratejisi dışında); boşluk kapandıkça stratejinin payına döner
  FX.shelfK = function (s) { var t = T(), e = s.econ, sh = (e.shortSm === undefined ? e.shortage || 0 : e.shortSm) - t.shelfKnee; return CW.clamp(sh * 3, 0, t.shelfTake); };
  FX.shelfW = function (s, strat) {
    var W = FX.STRATS[strat].w, k = strat === 'save' ? 0 : FX.shelfK(s), o = {}; if (!k) return W; Object.keys(W).forEach(function (x) { o[x] = x === 'cons' ? W[x] : W[x] * (1 - k); }); o.cons = W.cons + k * (1 - W.cons); return o;
  };
  FX.month = function (s, fc) { // fc: tahmin kopyası (banka, öneri ve bildirim yok; rastgelelik yok)
    var f = FX.init(s);
    // V0.9.7.1: net döviz girişi (bakanlık harcaması hariç), 6 aylık ortalama — fazlayı yalnız oranla harcamak gelir büyüdükçe rezervi 70–80 milyar $'a yığıyordu
    // V0.10.2: prevRes geçen ayın harcamasından SONRA alınır; bu dönemde ödenen tek bakanlık harcaması tüketim malıdır (ekonomi adımı). Önceden
    // öteki kanallar iki kez ekleniyor, tüketim malı hiç eklenmiyordu: raflar boşken rezerv birikiyordu.
    var spentPrev = (f.last && f.last.cons) || 0;
    if (f.prevRes !== undefined) { var inflow = s.econ.reserves - f.prevRes + spentPrev; f.inflow = f.inflow === undefined ? inflow : f.inflow + (inflow - f.inflow) / 6; }
    f.last = {};
    if (f.bank && !fc) FX.bankMonth(s);
    if (!f.auto) { f.prevRes = s.econ.reserves; return; }
    var sur = FX.surplus(s); if (sur < 50) { f.prevRes = s.econ.reserves; return; }
    // Aylık harcama yetkisi: fazlanın %4'ü, GSYH ile sınırlı; fırsat yoksa para rezervde kalır
    var budget = Math.min(sur, sur * 0.12 + Math.max(0, f.inflow || 0)), W = FX.shelfW(s, f.strat), spent = 0; // girişin tamamı + birikmiş fazlanın %12'si
    var use = function (k, a) { if (a <= 0 || (k === 'debt' && FX.extDebt(s) <= 0)) return 0; var u = FX.apply[k](s, a); if (u <= 0) return 0; if (k !== 'cons') s.econ.reserves -= u; /* tüketim alımı ithalat olarak ekonomide ödenir */ f.last[k] = (f.last[k] || 0) + u; f.tot[k] = (f.tot[k] || 0) + u; return u; };
    Object.keys(W).forEach(function (k) { spent += use(k, budget * W[k]); });
    // Emilim sınırına takılan pay (borç bitti, müttefikler doydu) rezervde yığılmaz: biriktirme stratejisi dışında teknoloji ve tüketime gider
    var left = budget * (1 - (W.debt || 0) * (f.strat === 'save' ? 1 : 0)) - spent;
    if (left > 1 && f.strat !== 'save') { var tc = left / 2 * (1 - FX.shelfK(s) / T().shelfTake); use('tech', tc); use('cons', left - tc); }
    // Büyük paketler oyuncuya sorulur: kalkınma fonu stratejisinde en fazla iki aday
    if (!fc && s.t % 12 === 0 && (W.dev || 0) >= 0.25) FX.propose(s);
    f.prevRes = s.econ.reserves;
  };
  FX.propose = function (s) {
    var f = FX.init(s); f.props = f.props.filter(function (p) { return s.t - p.t < 12; });
    var cand = Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'USA' && s.rel[c.id] && s.rel[c.id].SU.trust > 0 && ['none', 'econ', 'strategic', 'ally'].indexOf(c.suStatus || 'none') >= 0 && c.gdp > 5 && c.gdp < 400; })
      .sort(function (a, b) { return (s.rel[b.id].SU.trust - (b.dep || 0)) - (s.rel[a.id].SU.trust - (a.dep || 0)) || a.id.localeCompare(b.id); }).slice(0, 2);
    cand.forEach(function (c) { if (f.props.some(function (p) { return p.id === c.id; })) return; f.props.push({ id: c.id, t: s.t, amt: Math.round(Math.min(1500, Math.max(200, c.gdp * 1000 * 0.02)) / 50) * 50 }); });
  };
  FX.packCheck = function (s, id, amt) {
    var c = s.countries[id]; if (!c || !c.alive || id === 'USA') return 'Ülke yok';
    if (!(amt >= 100)) return 'Paket en az 100 milyon $ olmalı';
    if (s.econ.reserves - amt < FX.target(s)) return 'Rezerv güvenlik hedefinin (' + CW.fmt(FX.target(s) / 1000, 1) + ' milyar $) altına iner';
    if (c.flags && c.flags.suPackT !== undefined && s.t - c.flags.suPackT < 24) return 'Bu ülkeye iki yıl içinde zaten paket verildi';
    return null;
  };
  // Büyük kalkınma paketi (oyuncu kararı): fabrika, liman, demiryolu, santral. Üç yıla yayılır; bağımlılık hızlı artarsa ülke kamulaştırabilir.
  FX.pack = function (s, id, amt) {
    var why = FX.packCheck(s, id, amt); if (why) return CW.fail(why);
    var c = s.countries[id], f = FX.init(s); s.econ.reserves -= amt; c.flags = c.flags || {}; c.flags.suPackT = s.t;
    f.projects = (f.projects || []).concat([{ id: id, left: 36, per: amt / 36 }]);
    f.props = f.props.filter(function (p) { return p.id !== id; }); f.tot.pack = (f.tot.pack || 0) + amt;
    CW.remember(s, id, 'SU', 'aid', 6, 'Sovyet kalkınma paketi'); if (CW.Conseq) CW.Conseq.add(s, 'bigPack', id, { amt: amt });
    CW.hist(s, CW.ek(c.name, 'e') + ' ' + CW.fmt(amt) + ' milyon $\'lık Sovyet kalkınma paketi.', 1, 'diplomacy');
    return CW.ok(c.name + ': kalkınma paketi onaylandı; üç yıl boyunca fabrika, liman ve santral yatırımı.');
  };
  FX.projectsMonth = function (s, fc) { // fc: tahmin kopyası — yalnız büyük projeler ilerler; rastgelelik ve bildirim yok
    var f = FX.init(s); if (!fc) FX.builtMonth(s);
    if (!f.projects || !f.projects.length) return;
    f.projects.forEach(function (p) {
      if (p.k) { FX.bigMonth(s, p, fc); return; }
      if (fc) return;
      var c = s.countries[p.id]; p.left--;
      if (!c || !c.alive) { p.left = 0; return; }
      // Kamulaştırma riski: Moskova'ya güven düşük ve bağımlılık yüksekse yatırım el konur
      if (s.rel[c.id] && s.rel[c.id].SU.trust < -20 && (c.dep || 0) > 50 && CW.chance(s, 0.03)) { p.left = 0; CW.note(s, 'world', c.name + ' Sovyet yatırımlarını kamulaştırdı', 'Ülkedeki güven çöktü; kalan yatırım kayboldu.', 'diplomacy'); return; }
      FX.invest(s, c, p.per, 0.9);
    });
    f.projects = f.projects.filter(function (p) { return p.left > 0; });
  };

  // ---------- V0.10.2: Büyük ve kalıcı projeler ----------
  var T = function () { return CW.TUNE.fx; }, WEST = ['ITA', 'FRA', 'BRD', 'GBR', 'JPN'], HOST = { satellite: 1, dependent: 1, ally: 1, strategic: 1, econ: 1 };
  FX.BIG = {
    chem: { kind: 'plant', name: 'Gübre ve plastik tesisleri', yr: 1958, base: 2400, months: 36 },
    auto: { kind: 'plant', name: 'Otomobil fabrikası', yr: 1964, base: 3000, months: 42 },
    home: { kind: 'plant', name: 'Ev eşyası ve elektronik fabrikaları', yr: 1970, base: 2800, months: 36 },
    zone: { kind: 'zone', name: 'Sanayi bölgesi', yr: 1956, base: 2200, months: 48 },
    pipe: { kind: 'pipe', name: 'Avrupa\'ya doğal gaz boru hattı', yr: 1968, base: 2600, months: 36 }
  };
  FX.bigCost = function (s, k, id) {
    var t = T(), x = FX.BIG[k].base * CW.clamp(s.econ.gdp / t.bigRef, t.bigMin, t.bigMax), c = s.countries[id];
    if (k === 'zone' && c) x = Math.min(x, c.gdp * 150); // ev sahibi ekonominin emebileceği büyüklük
    return Math.round(x / 50) * 50;
  };
  // Batılı satıcı: ambargoya en az uyan, Moskova'ya en çok güvenen sanayi ülkesi
  FX.supplier = function (s) { return WEST.filter(function (id) { var c = s.countries[id]; return c && c.alive && s.rel[id] && s.rel[id].SU.trust > -25; }).sort(function (a, b) { return s.rel[b].SU.trust - s.rel[a].SU.trust || (a < b ? -1 : 1); })[0] || null; };
  FX.committed = function (s) { return CW.sum((s.fx && s.fx.projects) || [], function (p) { return p.k ? p.per * p.left : 0; }); };
  var has = function (s, k, id) { var f = s.fx || {}, same = function (p) { return p.k === k && (k !== 'zone' || p.id === id); }; return (f.projects || []).some(same) || (f.built || []).some(same); };
  // Ev sahibi adayı: ortak ülkelerden güveni ve ekonomisi en elverişli olan
  FX.zoneHost = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'USA' && HOST[c.suStatus] && s.rel[c.id] && s.rel[c.id].SU.trust > 10 && c.gdp >= 6 && c.gdp < 400 && !has(s, 'zone', c.id) && !CW.World.atWar(s, c.id); }).sort(function (a, b) { var v = function (c) { return s.rel[c.id].SU.trust + 8 * Math.log(c.gdp); }; return v(b) - v(a) || (a.id < b.id ? -1 : 1); })[0] || null; };
  FX.bigCheck = function (s, k, id) {
    var B = FX.BIG[k], f = s.fx || {}; if (!B) return 'Proje yok';
    if (CW.year(s.t) < B.yr) return B.yr + ' yılından önce kurulamaz';
    if (B.kind !== 'zone' && has(s, k)) return 'Bu proje bir kez yapılır';
    if (B.kind === 'zone') {
      var c = s.countries[id]; if (!c || !c.alive || !HOST[c.suStatus]) return 'Ortak bir ülke gerekir';
      if (has(s, 'zone', id)) return 'Bu ülkede zaten sanayi bölgemiz var';
      if ((f.projects || []).concat(f.built || []).filter(function (p) { return p.k === 'zone'; }).length >= T().zoneMax) return 'En çok ' + T().zoneMax + ' sanayi bölgesi işletilebilir';
      if (s.rel[id].SU.trust <= 10) return CW.ek(c.name, 'in') + ' Moskova\'ya güveni yetersiz';
    } else {
      if (s.us.cocomPlus) return 'Batı ihracat yasağı sürüyor';
      if (!FX.supplier(s)) return 'Moskova\'ya mal satacak Batılı ülke yok (güven çok düşük)';
      if (k === 'pipe') {
        var g = CW.Economy.PROG.pipeline; if (s.flags.pipeline || s.flags.prog_pipeline) return 'Boru hattı zaten yapıldı ya da yapılıyor';
        if (g.req && !g.req(s)) return 'Önce Batı Sibirya sahaları açılmalı';
      }
    }
    var cost = FX.bigCost(s, k, id);
    if (s.econ.reserves - FX.committed(s) - cost < FX.target(s)) return 'Süren projelerin taksitleriyle birlikte rezerv güvenlik hedefinin (' + CW.fmt(FX.target(s) / 1000, 1) + ' milyar $) altına iner';
    return null;
  };
  // Bir projenin beklenen yıllık getirisi (döviz milyon $, mal milyar ₽)
  FX.bigYield = function (k, cost) { var t = T(), z = k === 'zone'; return k === 'pipe' ? { exp: 0, goods: 0 } : { exp: cost * (z ? t.zoneExp : t.bigExp), goods: cost / 1000 / CW.Economy.RUB_USD * (z ? t.zoneGoods : t.bigGoods) }; };
  FX.zoneOk = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && HOST[c.suStatus] && s.rel[id] && s.rel[id].SU.trust > 0); };
  // Biten projelerin yıllık katkısı (economy.js okur; durumu değiştirmez)
  FX.yields = function (s) {
    var o = { exp: 0, goods: 0 }; ((s.fx && s.fx.built) || []).forEach(function (b) { if (b.k === 'zone' && !FX.zoneOk(s, b.id)) return; var y = FX.bigYield(b.k, b.cost), m = (CW.Plant ? CW.Plant.mult(s, b) : 1) * (b.dim || 1); o.exp += y.exp * m; o.goods += y.goods * m; }); return o;
  };
  FX.bigName = function (s, k, id) { return k === 'zone' && s.countries[id] ? s.countries[id].name + ': sanayi bölgesi' : FX.BIG[k].name; };
  // Oyuncuya gösterilen satır: bedel, süre, getiri, risk
  FX.bigInfo = function (s, k, id) {
    var B = FX.BIG[k], cost = FX.bigCost(s, k, id), y = FX.bigYield(k, cost), t = T(), kd = CW.Loop && (k === 'chem' || k === 'auto') ? CW.Loop.kinDim(s, k) : 1, sp = B.kind !== 'zone' ? FX.supplier(s) : null;
    y.exp *= kd; y.goods *= kd; var gain = k === 'pipe' ? 'Avrupa enerji pazarımız %30 büyür; satışın ' + CW.ek('%' + CW.fmt(t.contract * 100), 'si') + ' uzun vadeli sözleşmeye bağlanır ve petrol fiyatı düşünce gelir daha yavaş azalır.' : 'Bitince her yıl ' + CW.fmt(y.exp) + ' milyon $ petrole bağlı olmayan döviz ve raflara ' + CW.fmt(y.goods, 1) + ' milyar ₽ mal getirir' + (k === 'zone' ? '; ev sahibi ülkenin ekonomisi büyür.' : k === 'chem' ? '. Batıdan hazır tesis: döviz ister, hasadı artırmaz.' : k === 'auto' ? '. Batı lisanslı tesis: döviz ister, bölge seçilmez.' : '.') + (kd < 1 ? ' Yurt içinde aynı işi yapan fabrikamız olduğu için kazancı %' + CW.fmt((1 - kd) * 100) + ' az.' : '');
    var risk = k === 'zone' ? 'Ülke Moskova\'dan uzaklaşırsa gelir kesilir, güven çökerse bölgeye el konur.' : 'Batı ihracat yasağı koyar ya da gerilim 80\'i aşarsa inşaat durur; ' + t.bigWait + ' ay duran proje iptal olur ve ödenen para yanar.';
    return { k: k, id: id || null, name: FX.bigName(s, k, id), cost: cost, adv: Math.round(cost * t.bigAdvance), months: B.months, gain: gain, risk: risk + ' Maliyet aşımı olabilir.', sup: sp, why: FX.bigCheck(s, k, id) };
  };
  FX.bigList = function (s) { var h = FX.zoneHost(s); return ['chem', 'auto', 'home', 'pipe'].filter(function (k) { return !has(s, k) && !(k === 'pipe' && (s.flags.pipeline || s.flags.prog_pipeline)); }).map(function (k) { return FX.bigInfo(s, k); }).concat(h ? [FX.bigInfo(s, 'zone', h.id)] : []); };
  FX.bigStart = function (s, k, id) {
    var why = FX.bigCheck(s, k, id); if (why) return CW.fail(why);
    var i = FX.bigInfo(s, k, id), f = FX.init(s);
    if (k === 'pipe') { var r = CW.Economy.startProgram(s, 'pipeline'); if (!r.ok) return r; s.econ.programs.forEach(function (p) { if (p.id === 'pipeline') p.left = Math.min(p.left, i.months); }); }
    s.econ.reserves -= i.adv;
    f.projects = (f.projects || []).concat([{ k: k, id: id || i.sup, cost: i.cost, left: i.months, per: (i.cost - i.adv) / i.months, t: s.t }]); if (CW.Loop && (k === 'chem' || k === 'auto')) { var kd = CW.Loop.kinDim(s, k); if (kd < 1) f.projects[f.projects.length - 1].dim = kd; } f.tot.big = (f.tot.big || 0) + i.adv;
    if (k === 'zone') CW.remember(s, id, 'SU', 'aid', 5, 'Sovyet sanayi bölgesi'); else if (s.rel[i.sup]) { s.rel[i.sup].SU.econ = Math.min(100, s.rel[i.sup].SU.econ + 4); CW.remember(s, i.sup, 'SU', 'treaty', 2, 'Büyük sanayi siparişi'); }
    CW.hist(s, i.name + (k === 'zone' ? ' kuruluyor.' : ' için ' + CW.ek(CW.cname(s, i.sup), 'e') + ' sipariş verildi.'), 2, 'economy');
    return CW.ok(i.name + ' başladı: ' + CW.fmt(i.adv) + ' milyon $ peşin, kalanı ' + i.months + ' ayda taksitle.');
  };
  // Projeyi durduran neden (yoksa null)
  FX.bigHalt = function (s, p) {
    if (s.econ.reserves < 300 + p.per) return 'taksit için döviz yok';
    if (p.k === 'zone') { var c = s.countries[p.id]; return !c || !c.alive || !HOST[c.suStatus] || s.rel[p.id].SU.trust < -20 ? 'ülke artık ortağımız değil' : CW.World.atWar(s, p.id) ? 'ülke savaşta' : null; }
    if (s.us.cocomPlus) return 'Batı ihracat yasağı koydu';
    if (s.tension >= 80) return 'gerilim çok yüksek, Batılı satıcı sevkiyatı durdurdu';
    return s.rel[p.id] && s.rel[p.id].SU.trust < -40 ? CW.cname(s, p.id) + ' sözleşmeyi askıya aldı' : null;
  };
  FX.bigMonth = function (s, p, fc) {
    var f = s.fx, t = T(), nm = FX.bigName(s, p.k, p.id), prog = p.k === 'pipe' ? s.econ.programs.filter(function (x) { return x.id === 'pipeline'; })[0] : null, halt = FX.bigHalt(s, p);
    if (halt) {
      p.wait = (p.wait || 0) + 1; if (prog) prog.left += CW.Cap ? CW.Cap.speed(s) : 1;
      if (p.wait === 1 && !fc) CW.note(s, 'economy', 'Proje durdu: ' + nm, 'Neden: ' + halt + '. ' + t.bigWait + ' ay içinde yeniden başlamazsa iptal olur.', 'economy');
      if (p.wait >= t.bigWait) { p.left = 0; p.dead = 1; if (prog) { s.econ.programs = s.econ.programs.filter(function (x) { return x !== prog; }); delete s.flags.prog_pipeline; } if (!fc) { CW.note(s, 'economy', 'Proje iptal oldu: ' + nm, 'Ödenen para geri alınamıyor. Neden: ' + halt + '.', 'economy', true); CW.hist(s, nm + ' projesi yarım kaldı.', 2, 'economy'); } }
      return;
    }
    p.wait = 0;
    if (!fc && !p.over && CW.chance(s, t.bigOver)) { p.over = 1; p.per *= 1.2; p.left += 4; if (prog) prog.left += 4; CW.note(s, 'economy', 'Maliyet aşımı: ' + nm, 'Kalan taksitler %20 arttı, bitiş 4 ay gecikti.', 'economy'); }
    s.econ.reserves -= p.per; f.tot.big = (f.tot.big || 0) + p.per; p.left--;
    if (p.k === 'zone' && !fc) FX.invest(s, s.countries[p.id], p.per, 0.9);
    if (p.left > 0) return;
    p.left = 0; f.built = (f.built || []).concat([{ k: p.k, id: p.id, t: s.t, cost: p.cost }]); if (p.dim) f.built[f.built.length - 1].dim = p.dim;
    if (FX.BIG[p.k].kind === 'plant') s.econ.tfp = (s.econ.tfp || 1) * 1.004;
    if (fc || p.k === 'pipe') return; // boru hattının bitişini program kendisi duyurur
    var y = FX.bigYield(p.k, p.cost); if (p.dim) { y.exp *= p.dim; y.goods *= p.dim; } CW.note(s, 'economy', nm + ' üretime geçti', 'Her yıl ' + CW.fmt(y.exp) + ' milyon $ döviz ve ' + CW.fmt(y.goods, 1) + ' milyar ₽ mal getirecek.', 'economy', true); CW.hist(s, nm + ' üretime geçti.', 2, 'economy');
  };
  // Biten sanayi bölgelerinde kamulaştırma riski (Moskova'ya güven çökmüşse)
  FX.builtMonth = function (s) {
    var f = s.fx; if (!f || !f.built || !f.built.length) return;
    f.built = f.built.filter(function (b) {
      if (b.k !== 'zone') return true; var c = s.countries[b.id]; if (!c || !c.alive) return false;
      if (s.rel[b.id] && s.rel[b.id].SU.trust < -20 && CW.chance(s, 0.03)) { CW.note(s, 'world', c.name + ' Sovyet sanayi bölgesine el koydu', 'Moskova\'ya güven çöktü; bölgenin yıllık getirisi kesildi.', 'diplomacy', true); CW.hist(s, c.name + ' Sovyet sanayi bölgesini kamulaştırdı.', 2, 'economy'); return false; }
      return true;
    });
  };

  // ---------- Sosyalist Kalkınma Bankası ----------
  FX.BANK_COST = 2000;
  FX.bankCheck = function (s) {
    var f = FX.init(s); if (f.bank) return 'Banka zaten kuruldu';
    if (CW.year(s.t) < 1963) return '1963\'ten önce kurulamaz (COMECON\'un ortak finans kurumları henüz yok)';
    var n = FX.allies(s).length; if (n < 8) return 'En az 8 müttefik gerekir (şu an ' + n + ')';
    if (s.econ.reserves - FX.BANK_COST < FX.target(s)) return 'Kuruluş sermayesi (' + FX.BANK_COST + ' milyon $) rezervi güvenlik hedefinin altına indirir';
    return null;
  };
  FX.bankFound = function (s) {
    var why = FX.bankCheck(s); if (why) return CW.fail(why);
    var f = FX.init(s); s.econ.reserves -= FX.BANK_COST;
    f.bank = { t: s.t, cap: FX.BANK_COST, lent: 0, members: FX.allies(s).map(function (c) { return c.id; }), loans: {} };
    CW.hist(s, 'Moskova\'da Uluslararası Sosyalist Kalkınma Bankası kuruldu.', 3, 'diplomacy');
    CW.note(s, 'diplomacy', 'Sosyalist Kalkınma Bankası kuruldu', 'Üyeler sermaye koyuyor; banka gelişmekte olan ülkelere kredi verip altyapı projelerini finanse edecek. Batı finans sistemine bir alternatif.', 'economy');
    if (CW.Conseq) CW.Conseq.blocStep(s);
    return CW.ok('Banka kuruldu: ' + f.bank.members.length + ' kurucu üye.');
  };
  // V0.9.7.1: banka muhasebesi — üyelerin katkısı kendi ekonomilerinden çıkar; krediler 10 yıl vadeli, %3 faizli; güveni çöken borçlu temerrüde düşebilir
  FX.LOAN_TERM = 120; FX.LOAN_RATE = 0.03;
  FX.bankMonth = function (s) {
    var b = s.fx.bank; b.members = b.members.filter(function (id) { return s.countries[id] && s.countries[id].alive; });
    if (!b.book) b.book = Object.keys(b.loans || {}).map(function (id) { return { id: id, left: b.loans[id], m: FX.LOAN_TERM }; }); // eski kayıtlar: verilen krediler deftere vadeli olarak girer
    var contrib = 0;
    b.members.forEach(function (id) { var c = s.countries[id], x = c.gdp * 0.01; c.gdp -= x / 1000 * 0.3; contrib += x; }); // katkı üyenin ekonomisinden çıkar (yatırım fırsat maliyeti)
    var repaid = 0, interest = 0, lost = 0;
    b.book.forEach(function (L) {
      var c = s.countries[L.id], r = s.rel[L.id];
      if (!c || !c.alive || (r && r.SU.trust < -20 && CW.chance(s, 0.01))) { lost += L.left; L.left = 0; return; }
      var p = L.left / Math.max(1, L.m); interest += L.left * FX.LOAN_RATE / 12; repaid += p; L.left -= p; L.m--;
    });
    b.book = b.book.filter(function (L) { return L.left > 1 && L.m > 0; });
    if (lost > 0) { b.lost = (b.lost || 0) + lost; CW.note(s, 'economy', 'Kalkınma bankası kredisi batakta', CW.fmt(lost) + ' milyon $\'lık kredi geri ödenmeyecek.', 'economy'); }
    b.cap += contrib + repaid + interest; b.repaid = (b.repaid || 0) + repaid; b.interest = (b.interest || 0) + interest; b.contrib = (b.contrib || 0) + contrib;
    var lend = Math.min(b.cap * 0.02, 400); if (lend < 20) { s.fx.last.bank = 0; return; }
    var cand = Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'USA' && s.rel[c.id] && s.rel[c.id].SU.trust > -10 && c.gdp < 300 && (b.members.indexOf(c.id) >= 0 || ['none', 'econ', 'strategic'].indexOf(c.suStatus || 'none') >= 0); })
      .sort(function (a, b2) { return ((b.loans[a.id] || 0) / Math.max(1, a.gdp)) - ((b.loans[b2.id] || 0) / Math.max(1, b2.gdp)) || a.id.localeCompare(b2.id); }).slice(0, 2);
    cand.forEach(function (c) {
      var x = lend / cand.length; b.cap -= x; b.lent += x; b.loans[c.id] = (b.loans[c.id] || 0) + x; b.book.push({ id: c.id, left: x, m: FX.LOAN_TERM });
      FX.invest(s, c, x, 0.7);
      var r = s.rel[c.id]; if (r && r.USA) r.USA.trust = CW.clamp(r.USA.trust - 0.1, -100, 100);
      if (b.members.indexOf(c.id) < 0 && r && r.SU.trust > 30 && b.loans[c.id] > 300) { b.members.push(c.id); CW.news(s, c.name + ' Sosyalist Kalkınma Bankası\'na üye oldu', null, 1, 'world'); }
    });
    s.fx.last.bank = lend;
  };
})();
