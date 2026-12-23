// V0.9.7: döviz yönetimi. Oyuncu asgari rezervi ve stratejiyi belirler; Dış Ticaret Bakanlığı fazlayı mevcut kanallardan kullanır.
// Dinamik rezerv hedefi, müttefik kalkınma fonu, büyük kalkınma paketleri (oyuncu onayı) ve Sosyalist Kalkınma Bankası.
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
    var e = s.econ, imp = (e.trade && e.trade.imp) || 0;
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

  FX.month = function (s, fc) { // fc: tahmin kopyası (banka, öneri ve bildirim yok; rastgelelik yok)
    var f = FX.init(s);
    // V0.9.7.1: net döviz girişi (bakanlık harcaması hariç), 6 aylık ortalama — fazlayı yalnız oranla harcamak gelir büyüdükçe rezervi 70–80 milyar $'a yığıyordu
    var spentPrev = CW.sum(Object.keys(f.last || {}).filter(function (k) { return k !== 'cons' && k !== 'bank'; }), function (k) { return f.last[k]; });
    if (f.prevRes !== undefined) { var inflow = s.econ.reserves - f.prevRes + spentPrev; f.inflow = f.inflow === undefined ? inflow : f.inflow + (inflow - f.inflow) / 6; }
    f.last = {};
    if (f.bank && !fc) FX.bankMonth(s);
    if (!f.auto) { f.prevRes = s.econ.reserves; return; }
    var sur = FX.surplus(s); if (sur < 50) { f.prevRes = s.econ.reserves; return; }
    // Aylık harcama yetkisi: fazlanın %4'ü, GSYH ile sınırlı; fırsat yoksa para rezervde kalır
    var budget = Math.min(sur, sur * 0.12 + Math.max(0, f.inflow || 0)), W = FX.STRATS[f.strat].w, spent = 0; // girişin tamamı + birikmiş fazlanın %12'si
    var use = function (k, a) { if (a <= 0 || (k === 'debt' && FX.extDebt(s) <= 0)) return 0; var u = FX.apply[k](s, a); if (u <= 0) return 0; if (k !== 'cons') s.econ.reserves -= u; /* tüketim alımı ithalat olarak ekonomide ödenir */ f.last[k] = (f.last[k] || 0) + u; f.tot[k] = (f.tot[k] || 0) + u; return u; };
    Object.keys(W).forEach(function (k) { spent += use(k, budget * W[k]); });
    // Emilim sınırına takılan pay (borç bitti, müttefikler doydu) rezervde yığılmaz: biriktirme stratejisi dışında teknoloji ve tüketime gider
    var left = budget * (1 - (W.debt || 0) * (f.strat === 'save' ? 1 : 0)) - spent;
    if (left > 1 && f.strat !== 'save') { use('tech', left / 2); use('cons', left / 2); }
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
  FX.projectsMonth = function (s) {
    var f = FX.init(s); if (!f.projects || !f.projects.length) return;
    f.projects.forEach(function (p) {
      var c = s.countries[p.id]; p.left--;
      if (!c || !c.alive) { p.left = 0; return; }
      // Kamulaştırma riski: Moskova'ya güven düşük ve bağımlılık yüksekse yatırım el konur
      if (s.rel[c.id] && s.rel[c.id].SU.trust < -20 && (c.dep || 0) > 50 && CW.chance(s, 0.03)) { p.left = 0; CW.note(s, 'world', c.name + ' Sovyet yatırımlarını kamulaştırdı', 'Ülkedeki güven çöktü; kalan yatırım kayboldu.', 'diplomacy'); return; }
      FX.invest(s, c, p.per, 0.9);
    });
    f.projects = f.projects.filter(function (p) { return p.left > 0; });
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
