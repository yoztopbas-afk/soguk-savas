// V0.8.4: Erken Uyarı ve Danışmanlık Sistemi.
// Kurumlar her ay kapanışında gerçek simülasyon verisine, son aylardaki eğilimlere ve (ekonomide) mevcut tahmin motoruna bakarak
// geleceğe dönük uyarı, fırsat ve öneri üretir. Öngörüler kesin değildir: "mevcut eğilim sürerse" varsayımına dayanır.
// Kurallar:
//  - Sistem simülasyonu DEĞİŞTİRMEZ: oyunun RNG'sine dokunmaz, yalnızca s.warn ve s.notes'a yazar (not kimlikleri CW.uid kullanmaz).
//  - Öneriler yalnızca motorda var olan işlemlere bağlanır (W.exec içindeki beyaz liste).
//  - Tahmin motoru (CW.Forecast) yalnızca ekonomi göstergeleri izleme bölgesindeyken, en sık 6 ayda bir ya da politika değişince çalışır.
//  - Aynı sorun tek dosyadır: güncellenir; yalnızca ilk tespitte, önem bandı yükselince ve çözülünce bildirim gelir.
(function () {
  'use strict';
  var W = CW.Warn = {};
  var f0 = function (v) { return CW.fmt(Math.round(v) + 0); }, f1 = function (v) { return CW.fmt(v, 1); };
  W.HZ = 18; // tahmin ufku (ay)
  W.MAXNOTES = 4; // bir ayda en fazla bu kadar uyarı bildirimi
  W.BANDS = ['', 'Dikkat', 'Ciddi', 'Kritik'];
  W.DOMS = { eco: 'Ekonomi', agri: 'Tarım', energy: 'Enerji', fin: 'Maliye', dip: 'Dış politika', def: 'Savunma', sci: 'Bilim', pol: 'İç siyaset', rep: 'Cumhuriyetler' };
  // Alan → sorumlu kurum (s.inst anahtarı) ve daire adı. Bakan, kurumun başındaki kişidir.
  W.DEPT = {
    eco: ['economy', 'Gosplan'], agri: ['economy', 'Gosplan · Tarım dairesi'], energy: ['economy', 'Gosplan · Enerji ve yakıt dairesi'],
    fin: ['economy', 'Bakanlar Kurulu · Maliye'], dip: ['foreign', 'Dışişleri Bakanlığı'], def: ['defense', 'Savunma Bakanlığı · Genelkurmay'],
    sci: ['science', 'Bilimler Akademisi'], pol: ['party', 'Parti Sekreterliği'], rep: ['party', 'Parti · Milliyetler dairesi']
  };
  var SKILL = { economy: 'eco', foreign: 'dip', defense: 'mil', security: 'sec', science: 'sci', party: 'adm' };
  W.head = function (s, inst) { var I = s.inst[inst]; return I && s.chars[I.head] && s.chars[I.head].alive !== false ? s.chars[I.head] : null; };
  W.instName = function (s, inst) { return inst === 'security' ? s.inst.security.name : { economy: 'Gosplan', foreign: 'Dışişleri', defense: 'Savunma', science: 'Bilimler Akademisi', party: 'Parti Sekreterliği' }[inst] || inst; };
  W.skill = function (s, inst) { var h = W.head(s, inst); return h && h.sk ? (h.sk[SKILL[inst]] || 5) : 5; };

  W.fresh = function () { return { v: 1, list: {}, h: {}, fc: null, last: -1, nm: 0 }; };
  W.init = function (s) { if (!s.warn || typeof s.warn !== 'object' || Array.isArray(s.warn)) s.warn = W.fresh(); var w = s.warn; w.list = w.list || {}; w.h = w.h || {}; return w; };

  // ---------- Eğilim yardımcıları ----------
  // En küçük kareler eğimi (ay başına) ve artık sapması
  W.fit = function (a) {
    var n = a.length; if (n < 4) return null;
    var mx = (n - 1) / 2, my = 0, i; for (i = 0; i < n; i++) my += a[i]; my /= n;
    var sxy = 0, sxx = 0; for (i = 0; i < n; i++) { sxy += (i - mx) * (a[i] - my); sxx += (i - mx) * (i - mx); }
    var b = sxy / sxx, r = 0; for (i = 0; i < n; i++) { var d = a[i] - (my + b * (i - mx)); r += d * d; }
    return { b: b, sd: Math.sqrt(r / Math.max(1, n - 2)), last: a[n - 1], n: n };
  };
  W.series = function (s, key, n) { // aylık istatistik serisi (s.stats) ya da uyarı sisteminin kendi kaydı (s.warn.h)
    n = n || 12; var h = s.warn && s.warn.h[key];
    if (h) return h.slice(-n);
    return s.stats.slice(-n).map(function (x) { return x[key]; }).filter(function (v) { return typeof v === 'number' && isFinite(v); });
  };
  // Eşiğe kalan süre: dir = -1 değer düşerken eşik altına inmek kötü; +1 yükselirken eşiği aşmak kötü.
  W.eta = function (cur, fit, thr, dir) {
    if (dir < 0 ? cur <= thr : cur >= thr) return { m: 0 };
    if (!fit) return null;
    var b = fit.b; if (dir < 0 ? b >= -1e-9 : b <= 1e-9) return null;
    var m = (thr - cur) / b, noise = CW.clamp(1 - fit.sd / (Math.abs(b) * 6 + fit.sd + 1e-9), 0.3, 1);
    return { m: m, lo: Math.max(1, Math.round(m * 0.75)), hi: Math.max(2, Math.round(m * 1.35 / noise)), noise: noise };
  };
  var prox = function (m, H) { return m <= 0 ? 1 : CW.clamp(1 - m / H, 0, 1); };

  // ---------- Tahmin motorunun yeniden kullanımı ----------
  W.fcKey = function (s) { var e = s.econ; return JSON.stringify([e.policy, e.inv, e.programs.map(function (p) { return p.id; }), s.pendingLaws.length, s.laws]); };
  W.watchEco = function (s) { var e = s.econ; return e.shortage > 0.1 || e.foodBal < 1.04 || e.reserves < 2500 || e.budget.bal < -0.015 * e.gdp * e.P || (e.inflY || 0) > 0.04 || e.growth < 0.03 || s.satisfaction < 45 || (e.domDebt || 0) / (e.gdp * e.P) > 0.35; };
  // Tahmin için hafif kopya: ekonomi adımının okumadığı büyük arşivler (tarihçe, haberler, bildirimler, raporlar) kopyalanmaz.
  // Testte tam kopyayla birebir aynı izi verdiği doğrulanır.
  W.LEAN_SKIP = ['history', 'news', 'notes', 'reports', 'reviews', 'chron', 'warn'];
  // V0.10: tahmin adımının yalnızca okuduğu büyük alanlar kopyalanmaz, kopya aynı nesneyi gösterir (yazılmadığı testte doğrulanır)
  W.LEAN_SHARE = ['tmem', 'ties', 'kgb', 'plog', 'leaders', 'legacy'];
  W.leanClone = function (s) {
    var share = {}; W.LEAN_SHARE.forEach(function (k) { if (s[k] !== undefined) { share[k] = s[k]; s[k] = null; } });
    var keep = {}, i; for (i = 0; i < W.LEAN_SKIP.length; i++) { keep[W.LEAN_SKIP[i]] = s[W.LEAN_SKIP[i]]; s[W.LEAN_SKIP[i]] = []; }
    var st = s.stats; s.stats = st.slice(-36);
    try { var c = JSON.parse(JSON.stringify(s)); } finally { for (i = 0; i < W.LEAN_SKIP.length; i++) s[W.LEAN_SKIP[i]] = keep[W.LEAN_SKIP[i]]; s.stats = st; Object.keys(share).forEach(function (k) { s[k] = share[k]; }); }
    Object.keys(share).forEach(function (k) { c[k] = share[k]; });
    c._fc = true; return c;
  };
  W.forecast = function (s, force) {
    var w = W.init(s), key = W.fcKey(s), fc = w.fc;
    // Yeniden hesap: yılda bir (Gosplan'ın yıllık tahmini) ya da politika, yatırım payları, programlar veya yasalar değiştiyse
    var stale = !fc || s.t < fc.t || s.t - fc.t >= 12 || fc.key !== key;
    if (!stale && !force) return fc;
    if (!W.watchEco(s) && !force) { if (fc && fc.key !== key) w.fc = null; return w.fc; }
    var c = W.leanClone(s); c.rng = CW.hashStr('fc|' + s.seed + '|' + s.t) >>> 0; // gerçek gelecekteki rastgele sayılarla ilişkisiz
    var tr = [], snap = function (x) { var e = x.econ; return { sh: CW.round(e.shortage, 3), food: CW.round(e.foodBal, 3), res: Math.round(e.reserves), bal: CW.round(e.budget.bal, 2), gp: CW.round(e.gdp * e.P, 2), sat: CW.round(x.satisfaction, 1), gr: CW.round(e.growth, 4), inf: CW.round(e.inflY || 0, 4), dd: CW.round(e.domDebt || 0, 1), en: CW.round(e.energyBal || 1, 3) }; };
    tr.push(snap(c));
    for (var m = 1; m <= W.HZ; m++) { CW.Forecast.step(c); tr.push(snap(c)); }
    w.fc = { t: s.t, key: key, tr: tr }; W.fcRuns = (W.fcRuns || 0) + 1;
    return w.fc;
  };
  // Tahmin yolunu bugünkü gerçek değere göre kaydırarak eşiğe kalan ilk ayı bulur
  W.fcEta = function (s, k, cur, thr, dir) {
    var fc = s.warn.fc; if (!fc) return null;
    var o = s.t - fc.t, tr = fc.tr; if (o < 0 || o >= tr.length - 1) return null;
    if (dir < 0 ? cur <= thr : cur >= thr) return { m: 0, src: 'fc' };
    for (var m = 1; o + m < tr.length; m++) {
      var v = cur + (tr[o + m][k] - tr[o][k]);
      if (dir < 0 ? v <= thr : v >= thr) return { m: m, lo: Math.max(1, Math.round(m * 0.7)), hi: Math.round(m * 1.6) + 1, noise: 1, src: 'fc' }; // aralık: kampanyalarda ölçülen sapmaya göre (testte raporlanır)
    }
    return false; // model ufuk içinde eşiğe ulaşılmayacağını söylüyor: eğilime geri dönülmez
  };
  W.fcAt = function (s, k, cur, m) { var fc = s.warn.fc; if (!fc) return null; var o = s.t - fc.t, tr = fc.tr; var i = Math.min(tr.length - 1, o + m); if (o < 0 || o >= tr.length) return null; return cur + (tr[i][k] - tr[o][k]); };

  // ---------- Kayıtlı ölçüler (s.stats'ta olmayanlar) ----------
  W.KEYP = function (s) { // izlenen ortaklar: Moskova ile statüsü olan ya da büyük ekonomiler
    return Object.keys(s.countries).filter(function (id) { var c = s.countries[id]; return c.alive && id !== 'SU' && id !== 'USA' && s.rel[id] && (['satellite', 'ally', 'dependent', 'strategic', 'econ'].indexOf(c.suStatus) >= 0); });
  };
  W.record = function (s) {
    var w = s.warn, H = w.h, e = s.econ, push = function (k, v) { if (typeof v !== 'number' || !isFinite(v)) return; var a = H[k] || (H[k] = []); a.push(Math.round(v * 1000) / 1000); if (a.length > 12) a.shift(); };
    var cap = CW.Cap.state(s);
    push('en', e.energyBal); push('cap', cap.ratio); push('dis', s.dissent || 0); push('chr', s.flags.chronic || 0);
    if (CW.Nuke) push('nuke', CW.Nuke.ratio(s)); push('mil', s.countries.SU.mil / Math.max(1, s.us.mil));
    if (e.oilCurve !== undefined) push('oil', e.oilCurve);
    Object.values(s.reps).forEach(function (r) { if (r.status !== 'member' || /^R_/.test(r.id)) return; push('rn:' + r.id, r.nat); push('rt:' + r.id, r.trust); push('rs:' + r.id, r.sat); });
    if (s.sats) Object.keys(s.sats).forEach(function (id) { if (CW.Powers.isSat(s, id)) push('sm:' + id, s.sats[id].mood); });
    W.KEYP(s).forEach(function (id) { push('pt:' + id, s.rel[id].SU.trust); });
    Object.keys(s.sci.lvl).forEach(function (f) { if (s.sci.us[f] !== undefined) push('sg:' + f, s.sci.lvl[f] - s.sci.us[f]); });
    // ölü anahtarları temizle (ülke yok olduysa)
    Object.keys(H).forEach(function (k) { var p = k.split(':'); if (p.length === 2 && ((p[0] === 'pt' || p[0] === 'sm') && (!s.countries[p[1]] || !s.countries[p[1]].alive) || (p[0][0] === 'r' && p[0].length === 2 && (!s.reps[p[1]] || s.reps[p[1]].status !== 'member')))) delete H[k]; });
  };

  // ---------- Öneri kurucular (yalnızca gerçek işlemler) ----------
  var ecoRecs = function (s, pid) {
    return CW.Economy.options(s, pid).filter(function (o) { return o.id !== 'keep'; }).map(function (o) {
      if (o.id === 'loan') return { a: 'nav', link: 'treaties', name: o.name + ' (anlaşma masası)', cost: o.cost, gain: o.expect, risk: o.risk, time: o.time };
      if (o.nav) return { a: 'nav', link: o.nav, id: o.id, law: 1, name: o.name, cost: o.cost, gain: o.expect, risk: o.risk, time: o.time, dis: o.busy ? 'Bu alanda bekleyen bir düzenleme var' : null }; // V0.12: yasa önerisi; karar yasa ekranında verilir
      return { a: 'eco', id: o.id, name: o.name, cost: o.cost, gain: o.expect, risk: o.risk, time: o.time, dis: o.dis || null };
    });
  };
  var polRec = function (s, key, val, name, cost, gain, risk, time) { var P = s.econ.policy, dis = null; if (P[key] === val) dis = 'Politika zaten bu düzeyde'; return { a: 'pol', id: key, v: val, name: name, cost: cost, gain: gain, risk: risk, time: time, dis: dis }; };
  var dipRec = function (s, kind, cid, gain) {
    var c = s.countries[cid], A = CW.Diplomacy.ACTIONS[kind], cd = c && c.flags && c.flags['cd_' + kind], dis = null;
    if (cd && s.t < cd) dis = 'Bekleme süresi: ' + (cd - s.t) + ' ay';
    if (kind === 'aid' && s.econ.reserves < 100) dis = 'Döviz rezervi yetersiz';
    // Önizleme yalnızca ucuz eylemlerde; yardımın kabulü (anlaşma değerlendirmesi pahalı) uygulama anında denetlenir
    var pv = kind === 'visit' && CW.Diplomacy.preview ? CW.Diplomacy.preview(s, kind, cid) : kind === 'aid' ? ['Güven ve Moskova\'ya bağımlılık artar; ülke kabul etmezse hiçbir şey harcanmaz'] : [];
    return { a: 'dip', id: kind, x: cid, name: A.name + ': ' + CW.cname(s, cid), cost: kind === 'aid' ? '3 yıl boyunca yılda 100 milyon $' : kind === 'visit' ? 'Yok' : A.desc, gain: gain || pv.join('; '), risk: kind === 'aid' ? 'Döviz rezervi azalır; alıcı kabul etmeyebilir.' : 'Sık tekrarlanırsa etkisi azalır.', time: kind === 'visit' ? 'Hemen' : '1–12 ay', dis: dis };
  };

  // ---------- Dedektörler ----------
  // Her biri bir bulgu listesi döndürür: { k, dom, kind ('risk'|'opp'), inst?, title, r (0–1), eta ({m,lo,hi}|null), conf, src, causes[], recs[], link, assume? }
  var D = W.DET = [];
  var det = function (fn) { D.push(fn); };
  var mkConf = function (s, inst, base, eta, extra) { var sk = W.skill(s, inst), c = (CW.Ministers && CW.Ministers.ill(W.head(s, inst)) ? 0.75 : 1) * base * (eta && eta.m > 0 ? Math.exp(-eta.m / 36) * (eta.noise || 1) : 1) * CW.clamp(0.8 + 0.04 * (sk - 5), 0.6, 1) * (extra || 1); return CW.clamp(c, 0.1, 0.95); };
  var horizon = function (s, inst) { return Math.max(18, 30 + 3 * (W.skill(s, inst) - 5)); };
  var analyzeCause = function (s, id) { var p = CW.Economy.analyze(s).problems.filter(function (x) { return x.id === id; })[0]; return p ? [p.cause] : []; };
  // Ekonomi göstergesi: önce tahmin motoru, yoksa son 12 ayın eğilimi
  var ecoEta = function (s, fcKey, stKey, cur, thr, dir) { var r = W.fcEta(s, fcKey, cur, thr, dir); if (r || r === false) return r || null; var e2 = W.eta(cur, W.fit(W.series(s, stKey)), thr, dir); if (e2) e2.src = 'trend'; return e2; };
  var mkEco = function (s, o) { // ortak ekonomi bulgusu
    var H = horizon(s, 'economy'), eta = o.eta; if (!eta || eta.m > H) return null;
    var r = o.sev * (eta.m <= 0 ? 0.78 + 0.22 * CW.clamp(o.over || 0, 0, 1) : 0.3 + 0.55 * prox(eta.m, H));
    return { k: o.k, dom: o.dom, kind: 'risk', title: o.title, r: r, eta: eta, src: eta.src || 'fc', conf: mkConf(s, 'economy', eta.src === 'trend' ? 0.6 : 0.75, eta, o.cf), causes: o.causes, recs: o.recs, link: o.link || 'economy', assume: o.assume };
  };
  det(function (s) { var e = s.econ, eta = ecoEta(s, 'sh', 'sh', e.shortage, 0.35, 1); return mkEco(s, { k: 'eco:short', dom: 'eco', sev: 0.85, eta: eta, over: (e.shortage - 0.35) / 0.4, title: eta && eta.m === 0 ? 'Tüketim mallarında ağır kıtlık (endeks ' + f0(e.shortage * 100) + ')' : 'Kıtlık ağırlaşıyor (endeks ' + f0(e.shortage * 100) + ' → 35 eşiği)', causes: analyzeCause(s, 'short').concat(e.policy.emission > 0.4 ? ['Bütçe açığının %' + CW.ek(f0(e.policy.emission * 100), 'si') + ' para basılarak kapanıyor.'] : []), recs: ecoRecs(s, 'short') }); });
  det(function (s) { var e = s.econ, eta = ecoEta(s, 'inf', 'inf', e.inflY || 0, 0.07, 1); return mkEco(s, { k: 'eco:infl', dom: 'eco', sev: 0.55, eta: eta, title: 'Enflasyon yükseliyor (' + CW.pct(e.inflY || 0) + ' → ' + CW.pct(0.07) + ')', causes: analyzeCause(s, 'infl').concat(['Esnek fiyatlı sektörlerde para arzı mal arzından hızlı büyüyor.']).slice(0, 2), recs: ecoRecs(s, 'infl') }); });
  det(function (s) { var e = s.econ, eta = ecoEta(s, 'gr', 'gr', e.growth, 0.015, -1); return mkEco(s, { k: 'eco:growth', dom: 'eco', sev: 0.5, eta: eta, title: 'Büyüme yavaşlıyor (' + CW.pct(e.growth) + ' → ' + CW.pct(0.015) + ')', causes: analyzeCause(s, 'growth').length ? analyzeCause(s, 'growth') : [CW.Growth.text(s)], recs: ecoRecs(s, 'growth') }); });
  det(function (s) { // bütçe açığı / GSYH
    var e = s.econ, gp = e.gdp * e.P, cur = e.budget.bal / gp, fc = s.warn.fc, eta = null;
    var fcOk = false; if (fc) { var o = s.t - fc.t; if (o >= 0 && o < fc.tr.length - 1) { fcOk = true; if (cur <= -0.03) eta = { m: 0, src: 'fc' }; else for (var m = 1; o + m < fc.tr.length; m++) { var v = cur + (fc.tr[o + m].bal / fc.tr[o + m].gp - fc.tr[o].bal / fc.tr[o].gp); if (v <= -0.03) { eta = { m: m, lo: Math.max(1, Math.round(m * 0.7)), hi: Math.round(m * 1.6) + 1, noise: 1, src: 'fc' }; break; } } } }
    if (!eta && !fcOk) { var st = s.stats.slice(-12).map(function (x) { return x.bal / Math.max(1, x.gdp * e.P); }); eta = W.eta(cur, W.fit(st), -0.03, -1); if (eta) eta.src = 'trend'; }
    return mkEco(s, { k: 'fin:deficit', dom: 'fin', sev: 0.6, eta: eta, over: (-0.03 - cur) / 0.05, title: 'Bütçe açığı büyüyor (GSYH\'nin %' + CW.ek(f1(-cur * 100), 'si') + ' → %3)', causes: ['Harcamalar: yatırım ' + f1(e.budget.exp.invest) + ', savunma ' + f1(e.budget.exp.defense) + ', sosyal ' + f1(e.budget.exp.social || 0) + ' milyar ₽/yıl.', 'Açığın %' + CW.ek(f0(e.policy.emission * 100), 'si') + ' para basılarak finanse ediliyor.'], recs: ecoRecs(s, 'deficit') });
  });
  det(function (s) { var e = s.econ, gp = e.gdp * e.P, cur = (e.domDebt || 0) / gp, eta = W.fcEta(s, 'dd', e.domDebt || 0, 0.5 * gp, 1); if (eta === null) { eta = W.eta(cur, W.fit(s.stats.slice(-12).map(function (x) { return x.dd / Math.max(1, x.gdp * e.P); })), 0.5, 1); if (eta) eta.src = 'trend'; } return mkEco(s, { k: 'fin:debt', dom: 'fin', sev: 0.5, eta: eta, title: 'İç borç yükü artıyor (GSYH\'nin %' + CW.ek(f0(cur * 100), 'si') + ' → %50)', causes: ['Faiz gideri ' + f1(e.budget.exp.interest || 0) + ' milyar ₽/yıl.', 'Açıklar tahvil ihracıyla kapanıyor.'].concat((function () { var dp = CW.Economy.debtPath ? CW.Economy.debtPath(s) : null; return dp ? ['Mevcut politikalarla 10 yıl sonra GSYH\'nin %' + CW.ek(f0(dp.y10 * 100), 'si') + (dp.snow ? '; faiz (%' + f1(dp.r * 100) + ') büyümeyi (%' + f1(dp.g * 100) + ') aşıyor: kartopu etkisi.' : '.')] : []; })()), recs: ecoRecs(s, 'debt') }); });
  det(function (s) { var e = s.econ, eta = ecoEta(s, 'res', 'res', e.reserves, 400, -1); return mkEco(s, { k: 'fin:fx', dom: 'fin', sev: 0.9, eta: eta, over: (400 - e.reserves) / 400, title: eta && eta.m === 0 ? 'Döviz rezervi kritik (' + f0(e.reserves) + ' milyon $)' : 'Döviz rezervi eriyor (' + f0(e.reserves) + ' milyon $ → 400)', causes: ['Yıllık ihracat ' + f0(e.trade ? e.trade.exp : 0) + ', ithalat ' + f0(e.trade ? e.trade.imp : 0) + ' milyon $.', 'Tahıl, makine ve dış borç servisi yalnızca dövizle ödenir.'], recs: ecoRecs(s, 'fx') }); });
  det(function (s) { // dış borç yükü
    var e = s.econ, ext = CW.sum(e.debt.filter(function (d) { return d.kind === 'ext'; }), function (d) { return d.principal; }), ex = e.trade ? e.trade.exp : 0; if (!ext || !ex) return null;
    var q = ext / ex; if (q < 1.0) return null;
    var r = CW.clamp(0.25 + (q - 1) * 0.35 + (e.arrears ? 0.3 : 0), 0, 1);
    return { k: 'fin:extdebt', dom: 'fin', kind: 'risk', title: 'Dış borç yükü yüksek (borç yıllık ihracatın ' + f1(q) + ' katı)', r: r, eta: e.arrears ? { m: 0 } : null, src: 'now', conf: mkConf(s, 'economy', 0.7, null), causes: ['Dış borç ' + f0(ext) + ' milyon $, yıllık ihracat ' + f0(ex) + ' milyon $.', 'İhracatın 1,5 katını aşan borç yükü yeni kredi şartlarını ağırlaştırır.' + (e.arrears ? ' Ödemeler gecikmede.' : '')], recs: ecoRecs(s, 'fx').filter(function (x) { return x.a !== 'nav'; }), link: 'economy' };
  });
  det(function (s) { // fırsat: atıl döviz
    var e = s.econ, P = e.policy; if (e.reserves < 9000) return null;
    var recs = []; if (!P.techImports) recs.push(polRec(s, 'techImports', true, 'Batı makine ve teknoloji ithalatını aç', 'Yılda döviz harcaması', 'Teknolojik eskime yavaşlar; rezerv işe yarar', 'CoCom kısıtlamaları etkiyi sınırlar.', '6–24 ay'));
    if (P.consumerImports < 3) recs.push(polRec(s, 'consumerImports', Math.min(3, P.consumerImports + 1), 'Tüketim malı ithalatını artır', 'Yılda ~' + f0((P.consumerImports + 1) * 120) + ' milyon $', 'Raflar dolar, kıtlık azalır', 'Kalıcı çözüm değildir.', '1–3 ay'));
    if (!recs.length) return null;
    return { k: 'fin:fxidle', dom: 'fin', kind: 'opp', title: 'Atıl döviz rezervi (' + f0(e.reserves) + ' milyon $)', r: CW.clamp(0.35 + (e.reserves - 9000) / 40000, 0, 0.6), eta: null, src: 'now', conf: 0.8, causes: ['Rezerv ihtiyacın çok üzerinde ve getiri sağlamıyor.'], recs: recs, link: 'economy' };
  });
  // Tarım
  det(function (s) { var e = s.econ, eta = ecoEta(s, 'food', 'food', e.foodBal, 0.97, -1); return mkEco(s, { k: 'agri:food', dom: 'agri', sev: 0.85, eta: eta, cf: 0.8, over: (0.97 - e.foodBal) / 0.1, title: eta && eta.m === 0 ? 'Gıda açığı (' + CW.pct(e.foodBal - 1) + ')' : 'Gıda dengesi bozuluyor (' + CW.pct(e.foodBal - 1) + ' → ' + CW.pct(-0.03) + ')', causes: analyzeCause(s, 'food').length ? analyzeCause(s, 'food') : ['Talep (nüfus ve gelir) tarım çıktısından hızlı büyüyor.'], recs: ecoRecs(s, 'food'), assume: 'Hasat ortalama kabul edildi; hasat oynaklığı önceden bilinemez.' }); });
  det(function (s) { // koşullu: kötü hasat tamponu
    var e = s.econ, P = e.policy; if (e.foodBal < 0.97 || e.foodBal > 1.03) return null;
    if (P.grainAuto && e.reserves > 1500) return null;
    return { k: 'agri:buffer', dom: 'agri', kind: 'risk', title: 'Kötü bir hasatta gıda açığı (tampon ' + CW.pct(e.foodBal - 1) + ')', r: 0.32 + (1.03 - e.foodBal) * 3, eta: null, src: 'cond', conf: mkConf(s, 'economy', 0.35, null), causes: ['Gıda dengesi ancak ' + CW.pct(e.foodBal - 1) + ' fazlada; zayıf bir yıl (hasat çarpanı ~0,9) açığa çevirir.', P.grainAuto ? 'Otomatik tahıl ithalatı açık ama döviz rezervi ' + f0(e.reserves) + ' milyon $.' : 'Otomatik tahıl ithalatı kapalı.'], recs: ecoRecs(s, 'food').filter(function (x) { return x.id !== 'grain_buy' && x.id !== 'food_dist'; }).concat(!P.grainAuto ? [polRec(s, 'grainAuto', true, 'Otomatik tahıl ithalatını aç', 'Açık olursa döviz harcanır', 'Kötü hasatta açık kendiliğinden kapanır', 'Döviz rezervi erir.', 'Hemen')] : []), link: 'economy', assume: 'Koşullu uyarı: hasatın kötü gitmesine bağlıdır, tarih verilemez.' };
  });
  // V0.8.8: beş yıllık plan geride (yıllık rapordan sonra; Gosplan)
  det(function (s) {
    var c = s.plan && s.plan.cur, PL = CW.Plan; if (!c || !PL || c.lastF === null || c.lastF === undefined) return null;
    var G = PL.progress(s, c); if (G.tau < 1 || G.F >= 0.9) return null;
    var left = Math.max(0, PL.tJan(c.y1 + 1) - s.t), lag = PL.IND.filter(function (x) { return G.ind[x[0]].f < 0.85; }).map(function (x) { return x[1] + ' %' + f0(G.ind[x[0]].f * 100); });
    var recs = [{ a: 'nav', link: 'plan', name: 'Plan ekranında göstergeleri incele', cost: 'Yok', gain: 'Hangi hedefin geride kaldığını görürsünüz', risk: '—', time: 'Hemen' }];
    if (!c.rev) recs.push({ a: 'planRev', name: 'Planı revize et (hedefleri gerçekleşen düzeye çek)', cost: 'Planın itibarı ' + CW.TUNE.plan.reviseCred + '; sertlik yanlıları ve aygıt hoşnutsuz', gain: 'Başarısızlığın siyasi bedeli küçülür; acele üretim biter', risk: 'Liderliğe oynayanlar bunu zayıflık sayabilir', time: 'Hemen' });
    return { k: 'eco:plan', dom: 'eco', kind: 'risk', inst: 'economy', title: PL.name(c.y0) + ' geride (gerçekleşme %' + f0(G.F * 100) + ')', r: CW.clamp(0.3 + (0.9 - G.F) * 1.5, 0.3, 0.9), eta: { m: left }, src: 'now', conf: mkConf(s, 'economy', 0.8, null),
      causes: (lag.length ? ['Geride kalan göstergeler: ' + lag.join(', ') + '.'] : []).concat([c.amb >= 2 ? 'Hedefler Gosplan tahmininin üstünde kondu (' + PL.AMB[c.amb].toLocaleLowerCase('tr') + ').' : 'Gerçekleşme Gosplan tahmininin altında kalıyor.', 'Plan dönem sonunda (' + c.y1 + ') değerlendirilecek; başarısızlık Parti içinde itibarınızı düşürür.']),
      recs: recs, link: 'plan' };
  });
  // Enerji
  det(function (s) { var e = s.econ, eta = W.fcEta(s, 'en', e.energyBal || 1, 1.0, -1); if (eta === null) { eta = W.eta(e.energyBal || 1, W.fit(W.series(s, 'en')), 1.0, -1); if (eta) eta.src = 'trend'; } return mkEco(s, { k: 'energy:bal', dom: 'energy', sev: 0.65, eta: eta, title: (eta && eta.m === 0 ? 'Enerji açığı (denge ' : 'Enerji dengesi daralıyor (denge ') + f1((e.energyBal || 1) * 100) + ')', causes: ['Sanayi talebi enerji üretiminden hızlı büyüyor; açık sanayi çıktısını kısar.'], recs: ecoRecs(s, 'energy') }); });
  det(function (s) { // petrol sahalarında tükenme
    var e = s.econ; if (e.oilCurve === undefined) return null; var ft = W.fit(W.series(s, 'oil')); if (!ft || ft.b > -0.002) return null;
    var exS = e.trade && e.trade.exp ? e.trade.energyExp / e.trade.exp : 0; if (exS < 0.25) return null;
    var drop12 = -ft.b * 12;
    return { k: 'energy:oil', dom: 'energy', kind: 'risk', title: 'Petrol sahalarında üretim geriliyor (yılda ~%' + f1(drop12 / Math.max(0.1, e.oilCurve) * 100) + ')', r: CW.clamp(0.3 + exS * 0.5 + drop12, 0, 0.8), eta: null, src: 'trend', conf: mkConf(s, 'economy', 0.6, null), causes: ['Saha verimi düşüyor; enerji ihracatın %' + CW.ek(f0(exS * 100), 'sini') + ' oluşturuyor.', 'Döviz geliri enerjiye bağımlı.'], recs: ecoRecs(s, 'energy').concat(!e.policy.techImports ? [polRec(s, 'techImports', true, 'Batı sondaj ve makine teknolojisini ithal et', 'Yılda döviz harcaması', 'Teknolojik eskime yavaşlar', 'CoCom kısıtlamaları.', '6–24 ay')] : []), link: 'economy' };
  });
  // İç siyaset
  det(function (s) {
    var eta = W.fcEta(s, 'sat', s.satisfaction, 30, -1); if (eta === null) { eta = W.eta(s.satisfaction, W.fit(W.series(s, 'sat')), 30, -1); if (eta) eta.src = 'trend'; }
    var H = horizon(s, 'party'); if (!eta || eta.m > H) return null;
    var B = CW.Politics.satBreakdown(s), worst = B.parts.slice().sort(function (a, b) { return a[1] - b[1]; }).slice(0, 3).filter(function (p) { return p[1] < -1; });
    var P = s.econ.policy, recs = [];
    recs.push(polRec(s, 'social', CW.round(Math.min(0.16, P.social + 0.01), 3), 'Sosyal harcamayı artır (+1 puan)', 'GSYH\'nin ~%1\'i bütçe yükü', 'Memnuniyet artar (sosyal harcama kalemi)', 'Bütçe açığı büyür.', '1–6 ay'));
    if (P.foodSub < 2) recs.push(polRec(s, 'foodSub', P.foodSub + 1, 'Gıda desteğini artır', 'Bütçe yükü', 'Memnuniyet artar, kuyruklar uzayabilir', 'Kıtlık baskısı artabilir.', 'Hemen'));
    recs = recs.concat(ecoRecs(s, s.econ.shortage > 0.15 ? 'short' : 'none').filter(function (x) { return x.id === 'consumer_push' || x.id === 'cons_import' || x.id === 'tighten'; }));
    return { k: 'pol:sat', dom: 'pol', kind: 'risk', title: eta.m === 0 ? 'Halk memnuniyeti çok düşük (' + f0(s.satisfaction) + ')' : 'Halk memnuniyeti düşüyor (' + f0(s.satisfaction) + ' → 30)', r: 0.8 * (eta.m === 0 ? 0.8 + (30 - s.satisfaction) / 60 : 0.3 + 0.55 * prox(eta.m, H)), eta: eta, src: eta.src, conf: mkConf(s, 'party', eta.src === 'trend' ? 0.55 : 0.65, eta), causes: worst.length ? ['En büyük olumsuz kalemler: ' + worst.map(function (p) { return p[0] + ' (' + CW.sgn(p[1], 0) + ')'; }).join(', ') + '.'] : ['Yaşam standardı beklentinin gerisinde.'], recs: recs, link: 'people', assume: eta.src === 'fc' ? 'Tahmin yalnızca ekonominin ve yasaların etkisini içerir; olaylar ve kararlar hesaba katılmaz.' : null };
  });
  det(function (s) { // kronik hoşnutsuzluk sayacı (empire.js): memnuniyet <20 iken ayda +1; 24'te Prezidyum lideri değiştirme dosyasını açar (36 ay aralıkla)
    var ch = s.flags.chronic || 0; if (ch < 6) return null;
    var grow = s.satisfaction < 20, cd = s.flags.ousterCd, m = ch >= 24 ? (cd && s.t < cd ? cd - s.t : 0) : grow ? Math.ceil(24 - ch) : null;
    var eta = m === null ? null : { m: m, lo: Math.max(0, m - 1), hi: m + (ch >= 24 ? 1 : 3), noise: 1 };
    if (m === null && ch < 12) return null;
    return { k: 'pol:chronic', dom: 'pol', kind: 'risk', title: 'Kronik hoşnutsuzluk birikiyor (sayaç ' + Math.round(ch) + '/24 ay)', r: CW.clamp((m === null ? 0.3 : 0.45) + ch / 40, 0, 1), eta: eta, src: 'rule', conf: mkConf(s, 'party', 0.75, eta), causes: ['Memnuniyet 20\'nin altındayken sayaç her ay artar, 25\'in üstünde yavaşça azalır (şu an ' + f0(s.satisfaction) + ').', ch >= 24 ? 'Sayaç doldu: Prezidyum lideri değiştirme dosyasını açabilir.' : 'Sayaç 24\'e ulaşırsa Prezidyum lideri değiştirmeyi gündeme getirir.'].concat(ch > 48 ? ['48 ayı aşan sefalet Washington\'a zayıflık olarak görünür; 60 aydan sonra devletin dayanağı aşınır.'] : []), recs: [polRec(s, 'social', CW.round(Math.min(0.16, s.econ.policy.social + 0.01), 3), 'Sosyal harcamayı artır (+1 puan)', 'GSYH\'nin ~%1\'i', 'Memnuniyet artar', 'Bütçe açığı.', '1–6 ay')].concat(ecoRecs(s, 'short').filter(function (x) { return x.id === 'consumer_push'; })), link: 'people', assume: m === null ? 'Memnuniyet 20–25 arasında: sayaç şu an artmıyor, azalmıyor.' : null };
  });
  det(function (s) {
    var eta = W.eta(s.partySupport, W.fit(W.series(s, 'ps')), 30, -1), H = horizon(s, 'party'); if (!eta || eta.m > H) return null;
    var pend = s.pendingLaws.length;
    return { k: 'pol:party', dom: 'pol', kind: 'risk', title: 'Merkez Komitesi desteği eriyor (' + f0(s.partySupport) + ' → 30)', r: 0.75 * (eta.m === 0 ? 0.85 : 0.3 + 0.55 * prox(eta.m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'party', 0.55, eta), causes: ['Son aylarda destek ' + (eta.m === 0 ? 'eşiğin altında' : 'düzenli düşüyor') + '.', pend ? pend + ' yasa tasarısı Merkez Komitesi\'nde tartışılıyor.' : 'Hizip tepkileri birikiyor.'], recs: [], link: 'politics', note: 'Bu sorun için motorda doğrudan bir "destek artır" işlemi yok; hizip talepleri İç siyaset ekranında.' };
  });
  det(function (s) {
    var st = CW.Cap.state(s), eta = W.eta(st.ratio, W.fit(W.series(s, 'cap')), 1.0, 1), H = horizon(s, 'party'); if (!eta || eta.m > H) return null;
    var recs = [];
    var worst = null; Object.keys(s.inst).forEach(function (k) { var h = W.head(s, k); if (!h || k === 'party') return; var sk = h.sk[SKILL[k]] || 5; if (!worst || sk < worst.sk) worst = { k: k, sk: sk, h: h }; });
    if (worst && worst.sk <= 5) { var best = Object.values(s.chars).filter(function (c) { return c.alive !== false && !c.retired && !c.arrested && !c.office && c.id !== s.leaderId && c.sk && (c.sk[SKILL[worst.k]] || 0) >= worst.sk + 2; }).sort(function (a, b) { return b.sk[SKILL[worst.k]] - a.sk[SKILL[worst.k]]; })[0];
      if (best) recs.push({ a: 'appoint', id: worst.k, x: best.id, name: W.instName(s, worst.k) + ' başkanlığına ' + best.name + ' (yetenek ' + best.sk[SKILL[worst.k]] + ', şimdiki ' + worst.sk + ')', cost: 'Görevden alınanın hizbi öfkelenir; sık değişiklik bürokrasiyi huzursuz eder', gain: 'Kurum yeteneği devlet aygıtı kapasitesini artırır', risk: 'Parti desteği ve hizip dengesi.', time: 'Hemen' }); }
    s.sci.active.slice().sort(function (a, b) { return (a.prog || 0) - (b.prog || 0); }).slice(0, 1).forEach(function (p) { var d = (CW.DATA.projects || []).filter(function (q) { return q.id === p.id; })[0]; recs.push({ a: 'proj', id: p.id, name: 'Devlet projesini durdur: ' + (d ? d.name : p.id), cost: 'Harcanan emek ve prestij', gain: 'Aygıt yükü 1 azalır', risk: 'Bilim ve teknoloji hedefleri gecikir.', time: 'Hemen' }); });
    return { k: 'pol:cap', dom: 'pol', kind: 'risk', title: (eta.m === 0 ? 'Devlet aygıtı aşırı yüklü (' : 'Devlet aygıtı yükü kapasiteye yaklaşıyor (') + f0(st.load) + '/' + f0(st.cap) + ')', r: 0.55 * (eta.m === 0 ? 0.9 : 0.35 + 0.6 * prox(eta.m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'party', 0.6, eta), causes: ['Yürürlükteki reformlar, programlar ve projeler aygıtı yüklüyor.', 'Aşırı yükte işler engellenmez ama yavaşlar (hız %' + f0(st.speed * 100) + ').'], recs: recs, link: 'institutions' };
  });
  det(function (s) {
    var dis = s.dissent || 0, eta = W.eta(dis, W.fit(W.series(s, 'dis')), 40, 1), H = horizon(s, 'security'); if (!eta || eta.m > H || dis < 15) return null;
    var recs = []; if (s.info && !s.info.jam) recs.push({ a: 'jam', id: 'on', name: 'Batı radyolarını karıştır', cost: 'Bütçe kalemi (Kültür paneli)', gain: 'Bilgi akışı ve muhalefet büyümesi yavaşlar', risk: 'Dış dünyada çekicilik kaybı.', time: '1–6 ay' });
    return { k: 'pol:dissent', dom: 'pol', inst: 'security', kind: 'risk', title: 'Aydın muhalefeti büyüyor (' + f0(dis) + ' → 40)', r: 0.5 * (eta.m === 0 ? 0.9 : 0.35 + 0.6 * prox(eta.m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'security', 0.55, eta), causes: ['Eğitim ve refah arttıkça muhalefet büyür' + (s.info ? '; Batı yayınlarının etkisi ' + f0((s.info.eff || 0) * 100) + '/100.' : '.')], recs: recs, link: 'culture' };
  });
  // Cumhuriyetler
  det(function (s) {
    var out = [], H = horizon(s, 'party');
    Object.values(s.reps).forEach(function (r) {
      if (r.status !== 'member' || /^R_/.test(r.id)) return;
      var tN = r.econ ? 60 : 72, tT = r.econ ? 36 : 28;
      var eN = W.eta(r.nat, W.fit(W.series(s, 'rn:' + r.id)), tN, 1), eT = W.eta(r.trust, W.fit(W.series(s, 'rt:' + r.id)), tT, -1);
      if (!eN || !eT) return;
      var m = Math.max(eN.m, eT.m); if (m > H) return;
      var eta = { m: m, lo: Math.max(eN.lo || 0, eT.lo || 0), hi: Math.max(eN.hi || 0, eT.hi || 0), noise: Math.min(eN.noise || 1, eT.noise || 1) };
      var parts = CW.Politics.repSatParts(s, r).filter(function (p) { return p[1] < -2; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2);
      var recs = [];
      if (!r.lang) recs.push({ a: 'rep', id: 'culture', x: r.id, name: r.name + ': dil ve kültür haklarını tanı', cost: 'Sertlik yanlıları hoşnutsuz', gain: 'Ulusal hareket −8, güven +6', risk: 'Milliyetçi hizip güçlenir.', time: 'Hemen' });
      if ((r.autonomy || 0) < 2) recs.push({ a: 'rep', id: 'autonomy', x: r.id, name: r.name + ': özerkliği genişlet', cost: 'Sertlik yanlıları ve aygıt hoşnutsuz', gain: 'Güven +8, ulusal hareket −5', risk: 'Merkezin denetimi azalır.', time: 'Hemen' });
      if ((r.invest || 0) < 3) recs.push({ a: 'repInv', id: 'up', x: r.id, v: (r.invest || 0) + 1, name: r.name + ': bölgesel yatırımı artır', cost: 'Bütçeye ek yük', gain: 'Refah ve memnuniyet zamanla artar', risk: 'Bütçe açığı.', time: '12–36 ay' });
      if (r.econ && (r.econ.transfer || 0) < 2) recs.push({ a: 'repTr', id: 'up', x: r.id, v: (r.econ.transfer || 0) + 1, name: r.name + ': kalkınma aktarımını artır', cost: 'Birlik bütçesinden aktarım', gain: 'Bölgesel yaşam standardı yükselir', risk: 'Birlik ekonomisine yük.', time: '12–36 ay' });
      if (s.laws.security < 3) recs.push({ a: 'rep', id: 'repress', x: r.id, name: r.name + ': güvenlik operasyonu', cost: 'Çekicilik −2; reformcular öfkelenir', gain: 'Protestolar bastırılır', risk: 'Güven düşer, milliyetçilik derinleşir (ulusal +4).', time: 'Hemen' });
      out.push({ k: 'rep:sec:' + r.id, dom: 'rep', kind: 'risk', title: r.name + ': ayrılık eşiğine ' + (m === 0 ? 'ulaşıldı' : 'yaklaşıyor'), r: (m === 0 ? 0.85 : 0.35 + 0.6 * prox(m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'party', 0.55, eta), causes: ['Ulusal hareket ' + f0(r.nat) + ' (eşik ' + tN + '), Moskova\'ya güven ' + f0(r.trust) + ' (eşik ' + tT + ').'].concat(parts.length ? ['Memnuniyeti en çok düşüren: ' + parts.map(function (p) { return p[0] + ' (' + CW.sgn(p[1], 0) + ')'; }).join(', ') + '.'] : []), recs: recs, link: 'republics', assume: 'Eşik aşılınca ayrılık için ek koşul gerekir (basın serbestliği, federalizm ya da düşük devlet kontrolü).' });
    });
    return out;
  });
  // Dış politika: uydular ve ortaklar
  det(function (s) {
    if (!s.sats) return null; var out = [], H = horizon(s, 'foreign'), q = s.intel.q || 0.3;
    Object.keys(s.sats).forEach(function (id) {
      if (!CW.Powers.isSat(s, id)) return; var S = s.sats[id], T = CW.Powers.satTarget(s, id);
      var ft = W.fit(W.series(s, 'sm:' + id)), eta = W.eta(S.mood, ft, 36, -1);
      if (!eta && T.t < 36 && S.mood > 36) { var k = 0.08, m = Math.log((36 - T.t) / (S.mood - T.t)) / Math.log(1 - k); if (isFinite(m) && m > 0) eta = { m: m, lo: Math.round(m * 0.75), hi: Math.round(m * 1.4), noise: 0.8 }; }
      if (!eta || eta.m > H) return;
      var neg = T.parts.filter(function (p) { return p[1] < 0; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2);
      var recs = [dipRec(s, 'visit', id, 'Moskova\'ya güven artar (halk havasının bir kalemi)'), dipRec(s, 'aid', id, 'Bağımlılık ve "Sovyet yardımı" kalemi artar')];
      if (s.info && !s.info.jam) recs.push({ a: 'jam', id: 'on', name: 'Batı radyolarını karıştır', cost: 'Bütçe kalemi', gain: '"Batı yayınları" kalemi zayıflar', risk: 'Çekicilik kaybı.', time: '1–6 ay' });
      out.push({ k: 'dip:sat:' + id, dom: 'dip', kind: 'risk', title: CW.cname(s, id) + ': halk havası kriz eşiğine ' + (eta.m === 0 ? 'indi' : 'yaklaşıyor') + ' (' + f0(S.mood) + ' → 36)', r: 0.75 * (eta.m === 0 ? 0.9 : 0.35 + 0.6 * prox(eta.m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'foreign', 0.55, eta, 0.6 + 0.4 * q), causes: ['Halk havasının hedefi ' + f0(T.t) + '.'].concat(neg.length ? ['Olumsuz kalemler: ' + neg.map(function (p) { return p[0] + ' (' + CW.sgn(p[1], 0) + ')'; }).join(', ') + '.'] : []), recs: recs, link: 'country:' + id, assume: 'Yabancı ülke verisi istihbarata dayanır (istihbarat kalitesi ' + f0(q * 100) + '/100).' });
    });
    return out;
  });
  det(function (s) {
    var out = [], H = horizon(s, 'foreign'), q = s.intel.q || 0.3;
    W.KEYP(s).forEach(function (id) {
      var c = s.countries[id]; if (c.suStatus === 'satellite') return;
      var R = s.rel[id].SU, ft = W.fit(W.series(s, 'pt:' + id)), eta = null;
      if (R.trust < 0 && R.trust > -40) eta = { m: 0 }; // güven zaten eksi: eğilimden bağımsız sürer
      else if (ft && ft.b <= -0.15) eta = W.eta(R.trust, ft, 0, -1);
      if (!eta || eta.m > H) return;
      out.push({ id: id, c: c, R: R, ft: ft, eta: eta, r: 0.6 * (eta.m === 0 ? 0.85 : 0.35 + 0.6 * prox(eta.m, H)) * (c.gdp > 30 ? 1.15 : 1) });
    });
    return out.sort(function (a, b) { return b.r - a.r; }).slice(0, 3).map(function (o) { // ayrıntılar yalnızca en önemli üç ülke için
      var id = o.id, c = o.c, R = o.R, ft = o.ft, eta = o.eta;
      var top = CW.Memory.top(s, id, 'SU', 2).filter(function (x) { return x.w < 0; });
      return { k: 'dip:drift:' + id, dom: 'dip', kind: 'risk', title: CW.cname(s, id) + (eta.m === 0 ? ': Moskova\'ya güven eksiye döndü (' : ' Moskova\'dan uzaklaşıyor (güven ') + f0(R.trust) + ')', r: o.r, eta: eta, src: 'trend', conf: mkConf(s, 'foreign', 0.55, eta, 0.6 + 0.4 * q), causes: ['Statü: ' + CW.World.statusName(c.suStatus) + '; ' + (ft && ft.b < -0.05 ? 'güven ayda ~' + f1(-ft.b) + ' puan düşüyor.' : 'güven eksi bölgede.')].concat(top.length ? ['Devlet hafızası: ' + top.map(function (x) { return x.m.txt; }).join('; ') + '.'] : []), recs: [dipRec(s, 'visit', id), dipRec(s, 'aid', id)], link: 'country:' + id, assume: 'Güven sıfırın altına inerse statü ve anlaşmalar sorgulanır.' };
    });
  });
  det(function (s) {
    var eta = W.eta(s.tension, W.fit(W.series(s, 'ten')), 72, 1), H = horizon(s, 'foreign'); if (s.crisis || !eta || eta.m > H) return null;
    var recs = [dipRec(s, 'visit', 'USA', 'Gerilim −2, ABD\'nin güveni artar')];
    return { k: 'dip:tension', dom: 'dip', kind: 'risk', title: 'Uluslararası gerilim tırmanıyor (' + f0(s.tension) + ' → 72)', r: 0.65 * (eta.m === 0 ? 0.9 : 0.35 + 0.6 * prox(eta.m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'foreign', 0.5, eta), causes: ['Yüksek gerilim süper güç krizi ve silahlanma yarışı olasılığını artırır.'], recs: recs, link: 'military' };
  });
  // V0.9: ortak ve büyük ülkelerde rejim değişikliği riski — yalnızca KGB'nin bildiği değerlerden (bilinen dünya)
  det(function (s) {
    if (!CW.Know) return null; var out = [];
    W.KEYP(s).forEach(function (id) {
      var c = s.countries[id]; if (!c || !c.alive || id === 'USA') return; var cr = CW.Know.coupRisk(s, id); if (cr.hidden || cr.v < 0.3) return;
      var st = CW.Know.num(s, id, 'stab'), dk = CW.Know.focs(s, id), top = null;
      if (!dk.hidden) dk.f.forEach(function (x) { if (dk.coal.indexOf(x.k) >= 0 || !x.sat) return; var v = x.sup.v * (1 - x.sat.v) * (x.org ? x.org.v : 0.5); if (!top || v > top.v) top = { k: x.k, v: v }; });
      out.push({ k: 'dip:regime:' + id, dom: 'dip', kind: 'risk', title: CW.cname(s, id) + ': rejim değişikliği riski (tahmin %' + f0(cr.lo * 100) + '–%' + f0(cr.hi * 100) + ')', r: 0.45 + 0.4 * cr.v * (c.gdp > 30 ? 1.1 : 1), eta: null, src: 'now', conf: mkConf(s, 'foreign', cr.conf, null),
        causes: ['KGB tahmini: istikrar %' + f0(st.lo * 100) + '–%' + f0(st.hi * 100) + ' (' + CW.Know.ageTxt(st.age) + ').' + (top ? ' En hoşnutsuz güçlü kesim: ' + CW.Polity.TYPES[top.k].n.toLocaleLowerCase('tr') + '.' : '')],
        recs: [dipRec(s, 'aid', id, 'Ekonomik destek yönetimin tabanını güçlendirir'), { a: 'nav', link: 'country:' + id, name: 'Ülke dosyasında güç odaklarını incele', cost: '—', gain: 'Kimin harekete geçebileceğini görürsünüz', risk: 'Tahmin aralığı istasyon düzeyine bağlı.', time: '—' }], link: 'country:' + id });
    });
    return out.sort(function (a, b) { return b.r - a.r; }).slice(0, 2);
  });
  det(function (s) { // fırsat: güveni yüksek, ekonomik bağı zayıf ülke
    var best = null; Object.keys(s.rel).forEach(function (id) { var c = s.countries[id]; if (!c || !c.alive || id === 'USA' || id === 'SU') return; var R = s.rel[id].SU; if (R.trust > 35 && R.econ < 30 && c.gdp > 8) { var sc = R.trust + c.gdp / 5 - R.econ; if (!best || sc > best.sc) best = { id: id, sc: sc }; } });
    if (!best) return null; var c = s.countries[best.id];
    return { k: 'dip:opp:' + best.id, dom: 'dip', kind: 'opp', title: CW.cname(s, best.id) + ' ile ticaret fırsatı', r: 0.35, eta: null, src: 'now', conf: mkConf(s, 'foreign', 0.7, null, 0.6 + 0.4 * (s.intel.q || 0.3)), causes: ['Moskova\'ya güven ' + f0(s.rel[best.id].SU.trust) + ', ekonomik ilişki ' + f0(s.rel[best.id].SU.econ) + '/100; GSYH ' + f0(c.gdp) + ' milyar $.'], recs: [dipRec(s, 'visit', best.id, 'Güven artar; anlaşma kabulü kolaylaşır'), { a: 'nav', link: 'country:' + best.id, name: 'Ülke dosyasında ticaret anlaşması teklif et', cost: 'Anlaşmanın maddelerine bağlı', gain: 'Döviz ve ekonomik ilişki', risk: 'Batı bloğundaysa Washington tepki verebilir.', time: 'Görüşmeye bağlı' }], link: 'country:' + best.id };
  });
  // Savunma
  det(function (s) {
    if (!CW.Nuke || !s.nuke) return null; var r0 = CW.Nuke.ratio(s), ftn = W.fit(W.series(s, 'nuke')), eta = W.eta(r0, ftn, 0.5, -1), H = horizon(s, 'defense'); if (!eta || eta.m > H || CW.year(s.t) < 1958 || !ftn || ftn.b >= 0) return null; // bilinen ve kötüleşmeyen durum erken uyarı değildir
    var recs = []; if (s.nuke.prio < 2) recs.push({ a: 'nuke', id: 'up', v: s.nuke.prio + 1, name: 'Stratejik kuvvetlere öncelik ver (' + CW.Nuke.PRIO[s.nuke.prio + 1] + ')', cost: s.nuke.prio + 1 === 2 ? 'Konvansiyonel güç %8 azalır' : 'Konvansiyonel güç avantajı kalkar', gain: 'Başlık üretimi hızlanır', risk: 'Silahlanma yarışı ve teknokrat tepkisi.', time: '12–48 ay' });
    return { k: 'def:nuke', dom: 'def', kind: 'risk', title: 'Stratejik denge aleyhimize bozuluyor (oran ' + CW.fmt(r0, 2) + ' → 0,50)', r: 0.6 * (eta.m === 0 ? 0.9 : 0.35 + 0.6 * prox(eta.m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'defense', 0.55, eta, 0.6 + 0.4 * (s.intel.q || 0.3)), causes: ['ABD başlık sayısı Sovyet üretiminden hızlı artıyor.', 'Oran düştükçe kriz pazarlığında elimiz zayıflar.'], recs: recs, link: 'military' };
  });
  det(function (s) {
    var m0 = s.countries.SU.mil / Math.max(1, s.us.mil), ftm = W.fit(W.series(s, 'mil')), eta = W.eta(m0, ftm, 0.75, -1), H = horizon(s, 'defense'); if (!eta || eta.m > H || !ftm || ftm.b >= 0) return null;
    var P = s.econ.policy;
    return { k: 'def:conv', dom: 'def', kind: 'risk', title: 'Askerî güç oranı geriliyor (ABD\'ye göre ' + CW.fmt(m0, 2) + ' → 0,75)', r: 0.5 * (eta.m === 0 ? 0.85 : 0.35 + 0.6 * prox(eta.m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'defense', 0.55, eta, 0.6 + 0.4 * (s.intel.q || 0.3)), causes: ['Savunma payı GSYH\'nin %' + CW.ek(f1(P.defense * 100), 'si') + '; ABD savunma harcaması ve teknolojisi daha hızlı büyüyor.', 'Zayıflık ABD\'yi şahinleştirir.'], recs: [polRec(s, 'defense', CW.round(Math.min(0.3, P.defense + 0.01), 3), 'Savunma payını artır (+1 puan)', 'GSYH\'nin ~%1\'i; tüketim ve yatırımdan kayar', 'Askerî güç birkaç yılda artar', 'Kıtlık ve memnuniyet baskısı.', '12–36 ay')], link: 'military' };
  });
  det(function (s) {
    var out = [];
    s.wars.filter(function (w) { return w.active && (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0 || w.suLevel >= 3); }).forEach(function (w) {
      var side = w.a.indexOf('SU') >= 0 ? 1 : w.b.indexOf('SU') >= 0 ? -1 : w.suSide || 1, pos = side > 0 ? CW.Military.position(w) : 1 - CW.Military.position(w), losing = pos < 0.45, // V0.10: bizim tarafın payı
        dur = s.t - (w.start || s.t);
      if (!losing && dur < 24) return;
      out.push({ k: 'def:war:' + w.id, dom: 'def', kind: 'risk', title: w.name + ': ' + (losing ? CW.Military.sideName(s, w, side) + ' geriliyor' : CW.fmt(dur / 12, 1) + ' yıldır süren savaş'), r: CW.clamp(0.4 + (losing ? 0.25 : 0) + dur / 200, 0, 0.9), eta: null, src: 'now', conf: mkConf(s, 'defense', 0.65, null), causes: [CW.Military.summary(s, w)], recs: [{ a: 'war', id: 'ceasefire', x: w.id, name: 'Ateşkes öner', cost: 'Ordu ve sertlik yanlıları hoşnutsuz olabilir', gain: 'Savaş biter; bütçe ve gerilim rahatlar', risk: 'Taraflar reddedebilir.', time: 'Hemen' }].concat(w.suLevel > 1 ? [{ a: 'war', id: 'down', x: w.id, name: 'Sovyet katılımını azalt', cost: 'Ordu hoşnutsuz', gain: 'Savaş maliyeti düşer', risk: 'Desteklenen taraf daha hızlı gerileyebilir.', time: '1–3 ay' }] : []), link: 'war:' + w.id });
    });
    return out;
  });
  // V0.12.1: üçüncü güç merkezi doğmadan önce ve ortaklarımızı çekerken
  det(function (s) {
    var P = s.pole, w = P && P.w, X = CW.Pole; if (!X || !w || !X.ids(s, w.id).length) return null; var m = Math.max(1, w.t + CW.TUNE.pole.warn - s.t), id = w.id === X.EU ? null : w.id;
    return { k: 'dip:pole', dom: 'dip', kind: 'risk', title: X.name(s, w.id) + ' üçüncü güç merkezi olmaya yaklaşıyor', r: 0.6, eta: { m: m, lo: m, hi: m + 6 }, src: 'now', conf: mkConf(s, 'diplomacy', 0.7, null), causes: ['Sebep: ' + X.why(s, w.id) + '.', 'Doğunca kendi kredisi ve yatırımıyla ortaklarımıza da gider.'], recs: id ? [dipRec(s, 'visit', id, 'Güven artar; güvenen güç bizimle daha kolay uzlaşır')] : [], link: id ? 'country:' + id : 'diplomacy' };
  });
  // Bilim
  det(function (s) {
    var out = [], H = horizon(s, 'science');
    ['computing', 'industry', 'energy', 'agri', 'defense'].forEach(function (f) {
      if (s.sci.us[f] === undefined) return; var gap = s.sci.lvl[f] - s.sci.us[f], ft = W.fit(W.series(s, 'sg:' + f)), eta = W.eta(gap, ft, -1.5, -1);
      if (!eta || eta.m > H || (eta.m === 0 && gap < -3) || !ft || ft.b >= 0) return;
      var pr = s.sci.prio[f] || 0, name = CW.DATA.fields[f].name;
      var recs = []; if (pr < 5) recs.push({ a: 'sci', id: f, v: Math.min(5, Math.round(pr + 1)), name: name + ' alanının önceliğini artır (' + CW.fmt(pr, 1) + ' → ' + Math.min(5, Math.round(pr + 1)) + ')', cost: 'Diğer alanlar yavaşlar', gain: 'Bu alanda yıllık ilerleme artar', risk: 'Dünya sınırının ötesi katlanarak pahalı.', time: 'Yıllar' });
      recs = recs.concat(ecoRecs(s, 'growth').filter(function (x) { return x.id === 'sci_up' || x.id === 'tech_on'; }));
      out.push({ k: 'sci:gap:' + f, dom: 'sci', kind: 'risk', title: name + ': ABD ile açık büyüyor (' + CW.sgn(gap, 1) + ' seviye → −1,5)', r: (f === 'computing' ? 0.6 : 0.45) * (eta.m === 0 ? 0.85 : 0.35 + 0.6 * prox(eta.m, H)), eta: eta, src: 'trend', conf: mkConf(s, 'science', 0.55, eta, 0.6 + 0.4 * (s.intel.q || 0.3)), causes: ['ABD bu alanda yılda ~' + CW.fmt(-ft.b * 12, 2) + ' seviye daha hızlı ilerliyor.', f === 'computing' ? 'Bilişim açığı geç dönemde verimlilik tavanını düşürür.' : 'Açık üretim verimliliğine yansır.'], recs: recs, link: 'science' });
    });
    return out.sort(function (a, b) { return b.r - a.r; }).slice(0, 2);
  });

  // ---------- Bakan görüşleri ----------
  // Ekonomi önerilerinde mevcut Politics.stance (kurum çıkarı + hizip) kullanılır; diğerlerinde aynı formül bu tabloyla.
  W.STANCE = {
    'pol:social': { inst: { party: 1, economy: -1, defense: -1 }, fac: { reform: 1, nat: 1, mil: -1 } },
    'pol:foodSub': { inst: { party: 1, economy: -1, security: 1 }, fac: { reform: 1, techno: -1 } },
    'pol:defense': { inst: { defense: 2, economy: -2, foreign: -1 }, fac: { mil: 1, hard: 1, reform: -1, techno: -1 } },
    'pol:techImports': { inst: { science: 1, foreign: 1, security: -1 }, fac: { techno: 1, reform: 1, hard: -1, sec: -1 } },
    'pol:consumerImports': { inst: { foreign: 1, economy: 0 }, fac: { reform: 1, hard: -1 } },
    'pol:grainAuto': { inst: { economy: 1 }, fac: { techno: 1 } },
    'rep:culture': { inst: { security: -1, foreign: 1 }, fac: { nat: 1, reform: 1, hard: -1 } },
    'rep:autonomy': { inst: { party: -1, security: -1 }, fac: { nat: 1, reform: 1, hard: -1, appar: -1 } },
    'rep:repress': { inst: { security: 2, foreign: -1 }, fac: { sec: 1, hard: 1, reform: -1, nat: -1 } },
    'repInv:up': { inst: { party: 1, economy: -1 }, fac: { nat: 1, appar: 1 } },
    'repTr:up': { inst: { party: 1, economy: -1 }, fac: { nat: 1, techno: -1 } },
    'dip:visit': { inst: { foreign: 2 }, fac: { reform: 1 } },
    'dip:aid': { inst: { foreign: 1, economy: -1 }, fac: { hard: 1, techno: -1 } },
    'jam:on': { inst: { security: 2, foreign: -1, science: -1 }, fac: { sec: 1, hard: 1, reform: -1 } },
    'sci:*': { inst: { science: 2 }, fac: { techno: 1 } },
    'nuke:up': { inst: { defense: 2, economy: -1, foreign: -1 }, fac: { mil: 1, hard: 1, techno: -1 } },
    'appoint:*': { inst: { party: 1 }, fac: { appar: -1, techno: 1 } },
    'proj:*': { inst: { science: -2, economy: 1 }, fac: { techno: -1, appar: 1 } },
    'war:ceasefire': { inst: { foreign: 2, defense: -1 }, fac: { mil: -1, hard: -1, reform: 1 } },
    'war:down': { inst: { economy: 1, defense: -1 }, fac: { mil: -1, reform: 1 } }
  };
  var INSTS = ['economy', 'defense', 'foreign', 'security', 'science', 'party'];
  W.view = function (s, inst, rec) {
    var h = W.head(s, inst); if (!h || rec.a === 'nav' && !rec.law) return null;
    var v, loyal = h.loyal === undefined ? 60 : h.loyal, sk = h.sk ? (h.sk[SKILL[inst]] || 5) : 5;
    if (rec.a === 'eco' || rec.law) { var st = CW.Politics.stance(s, inst, rec.id); v = st ? st.v : 0; }
    else {
      var T = W.STANCE[rec.a + ':' + rec.id] || W.STANCE[rec.a + ':*']; if (!T) return null;
      var fw = loyal < 35 ? 1.5 : 1; // sadakati düşük bakan kendi hizbinin çizgisine daha çok bakar
      v = (T.inst[inst] || 0) * 1.2 * (loyal < 35 ? 0.8 : 1) + (T.fac[h.faction] || 0) * fw + (h.reform || 0) * (T.fac.reform || 0) * 0.5;
      v = v > 0.6 ? 1 : v < -0.6 ? -1 : 0;
    }
    if (!v && rec.merit && sk >= 7 && (inst === W.DEPT[rec.dom || 'eco'][0])) v = 1; // yetenekli sorumlu bakan en etkili seçeneği destekler
    return v ? { inst: inst, title: W.instName(s, inst), name: h.name, v: v, loyalLow: loyal < 35, sk: sk } : null;
  };
  W.views = function (s, rec) { return INSTS.map(function (k) { return W.view(s, k, rec); }).filter(Boolean); };
  // Sorumlu bakanın önerisi: kendi görüşüne göre en uygun uygulanabilir seçenek
  W.pick = function (s, e, inst) {
    var best = null; (e.recs || []).forEach(function (r, i) { if (r.a === 'nav' && !r.law || r.dis) return; var v = W.view(s, inst, r), sc = (v ? v.v : 0) + (r.merit ? 0.5 : 0) - i * 0.01; if (!best || sc > best.sc) best = { i: i, sc: sc, v: v }; });
    return best && best.sc > -0.5 ? best.i : null;
  };

  // ---------- Yaşam döngüsü ----------
  W.band = function (r) { return r >= 0.75 ? 3 : r >= 0.5 ? 2 : r >= 0.3 ? 1 : 0; };
  W.OPEN = 0.3; W.CLOSE = 0.2;
  var note = function (s, e, title, text, crit) {
    var w = s.warn; if (w.nm >= W.MAXNOTES && !crit) return;
    if (!crit && CW.Ministers && e.inst && CW.Ministers.quiet(s, e.inst)) return; // V0.9 (§16.2): sağlığı kötü bakanın raporları seyrek
    w.nm++; e.nt = (e.nt || 0) + 1; s.notes.unshift({ id: 'w' + s.t + '_' + w.nm + '_' + CW.hashStr(e.k), t: s.t, kind: 'warn', title: title, text: text || '', link: 'warn:' + e.k, read: false, critical: !!crit });
    if (s.notes.length > 250) s.notes.length = 250;
  };
  // ---------- V0.9 (§14.4): uzun vadeli erken uyarı (3–5 yıl) ----------
  // Ortak tahmin çekirdeği (CW.Forecast.step, dünya akışları dahil) 60 ay yürütülür: yılda bir ya da politika değişince
  // (en sık 6 ayda bir). Yalnızca kısa ufkun (W.HZ) ötesindeki eşik aşımları uzun vadeli dosya olur.
  // Geçmiş uzun vadeli tahminlerin isabeti ölçülür (w.lt.acc); bildirilen güven bu isabet oranıyla kalibre edilir.
  W.LTH = 60;
  W.LTK = {
    food: { dom: 'agri', name: 'Gıda dengesi açığa dönecek', thr: 1.0, dir: -1, now: function (s) { return s.econ.foodBal; }, cause: 'Nüfus ve tüketim artışı tarım üretiminin önüne geçiyor.', pid: 'food' },
    energy: { dom: 'energy', name: 'Enerji üretimi talebin gerisine düşecek', thr: 1.0, dir: -1, now: function (s) { return s.econ.energyBal; }, cause: 'Sanayi büyümesi ve müttefik talebi enerji yatırımlarını aşıyor.', pid: 'energy' },
    fx: { dom: 'fin', name: 'Döviz rezervi kritik düzeye inecek', thr: 400, dir: -1, now: function (s) { return s.econ.reserves; }, cause: 'İthalat ve borç servisi ihracat gelirini aşıyor.', pid: 'fx' },
    debt: { dom: 'fin', name: 'İç borç GSYH\'nin yarısını aşacak', thr: 0.5, dir: 1, now: function (s) { return (s.econ.domDebt || 0) / Math.max(1, s.econ.gdp * s.econ.P); }, cause: 'Bütçe açıkları tahvil ihracıyla kapanıyor; faiz yükü büyüyor.', pid: 'debt' },
    sat: { dom: 'pol', name: 'Halk memnuniyeti kriz eşiğine inecek', thr: 30, dir: -1, now: function (s) { return s.satisfaction; }, cause: 'Yaşam standardı beklentilerin gerisinde kalıyor.', pid: 'consumer' }
  };
  W.ltInit = function (s) { var w = W.init(s); if (!w.lt) w.lt = { t: -99, key: null, at: {}, pred: [], acc: {}, seen: {}, gone: {} }; return w.lt; };
  W.longRun = function (s, force) {
    var lt = W.ltInit(s), key = W.fcKey(s);
    var due = force || s.t - lt.t >= 12 || (lt.key !== key && s.t - lt.t >= 6);
    if (!due) return lt;
    var prev = lt.at; lt.t = s.t; lt.key = key; lt.at = {};
    var c = W.leanClone(s); c.rng = CW.hashStr('lt|' + s.seed + '|' + s.t) >>> 0;
    var v0 = {}; Object.keys(W.LTK).forEach(function (k) { v0[k] = W.LTK[k].now(c); });
    for (var m = 1; m <= W.LTH && c.phase === 'play'; m++) {
      CW.Forecast.step(c);
      Object.keys(W.LTK).forEach(function (k) { if (lt.at[k] !== undefined) return; var K = W.LTK[k], v = K.now(c); if (K.dir < 0 ? v <= K.thr : v >= K.thr) lt.at[k] = m; });
    }
    W.ltRuns = (W.ltRuns || 0) + 1;
    // Önlem alındıysa: önceki hesapta görülen risk artık görülmüyorsa nedeni kaydedilir (dosyanın kapanış notunda gösterilir)
    Object.keys(prev || {}).forEach(function (k) { if (lt.at[k] === undefined) lt.gone[k] = { t: s.t, why: lt.key !== key ? 'politika değişikliğinden sonra' : 'yeni yıllık hesapta' }; else if (lt.at[k] > (prev[k] - 12) + 12) lt.gone[k] = { t: s.t, later: true }; });
    // Yeni tahminleri isabet ölçümüne kaydet (aynı risk için açık tahmin varsa yenisi eklenmez)
    Object.keys(lt.at).forEach(function (k) { if (lt.at[k] <= W.HZ) return; if (lt.pred.some(function (p) { return p.k === k && p.res === undefined; })) return; lt.pred.push({ k: k, t: s.t, m: lt.at[k] }); });
    return lt;
  };
  W.ltAcc = function (s, k) { var lt = W.ltInit(s), a = lt.acc[k] || [0, 0], all = Object.keys(lt.acc).reduce(function (x, kk) { return [x[0] + lt.acc[kk][0], x[1] + lt.acc[kk][1]]; }, [0, 0]); return { k: a, all: all, rate: (all[0] + 1) / (all[1] + 2) }; };
  W.ltMonth = function (s) {
    var lt = W.ltInit(s);
    Object.keys(W.LTK).forEach(function (k) { var K = W.LTK[k], v = K.now(s); if (K.dir < 0 ? v <= K.thr : v >= K.thr) lt.seen[k] = s.t; });
    lt.pred.forEach(function (p) {
      if (p.res !== undefined) return;
      var lo = p.t + Math.round(p.m * 0.6), hi = p.t + Math.round(p.m * 1.4) + 6;
      if ((lt.seen[p.k] || -1) >= lo && (lt.seen[p.k] || -1) <= hi) p.res = 1; else if (s.t > hi) p.res = 0;
      if (p.res !== undefined) { var a = lt.acc[p.k] || (lt.acc[p.k] = [0, 0]); a[0] += p.res; a[1] += 1; }
    });
    lt.pred = lt.pred.filter(function (p) { return p.res === undefined || s.t - p.t < 120; }).slice(-40);
  };
  det(function (s) {
    var lt = W.ltInit(s); if (!lt.at) return null; var out = [], el = s.t - lt.t, cal = W.ltAcc(s).rate;
    Object.keys(lt.at).forEach(function (k) {
      var K = W.LTK[k], m = lt.at[k] - el; if (m <= W.HZ || m > W.LTH) return;
      var eta = { m: m, lo: Math.max(W.HZ, Math.round(m * 0.6)), hi: Math.round(m * 1.4) + 6, src: 'lt' }, A = W.ltAcc(s, k);
      var conf = CW.clamp(mkConf(s, DEPTI[K.dom] || 'economy', 0.7, eta) * (0.5 + cal), 0.1, 0.8);
      var recs = K.pid === 'consumer' ? [] : ecoRecs(s, K.pid);
      out.push({ k: 'lt:' + k, dom: K.dom, kind: 'risk', title: 'Uzun vadeli öngörü: ' + K.name + ' (~' + CW.fmt(m / 12, 1) + ' yıl)', r: 0.3 + 0.2 * prox(m, W.LTH), eta: eta, src: 'lt', conf: conf,
        causes: [K.cause, 'Mevcut politikalar sürerse model eşiğe yaklaşık ' + Math.round(m) + ' ay içinde ulaşıyor (aralık ' + eta.lo + '–' + eta.hi + ' ay).', 'Geçmiş uzun vadeli tahminlerin isabeti: ' + (A.all[1] ? A.all[0] + '/' + A.all[1] + ' (güven buna göre ayarlandı)' : 'henüz ölçülmedi (güven temkinli)') + '.'],
        recs: recs, link: K.dom === 'pol' ? 'overview' : 'economy', assume: 'Hasat, dünya ekonomisi ve petrol fiyatı bugünkü eğilimle; savaşlar ve büyük olaylar hesaba katılmadı.' });
    });
    return out;
  });
  var DEPTI = { agri: 'economy', energy: 'economy', fin: 'economy', pol: 'party' };
  W.scan = function (s) { // dedektörleri çalıştırır (yan etkisiz)
    var found = {};
    D.forEach(function (fn) {
      var r = fn(s); if (!r) return; (Array.isArray(r) ? r : [r]).forEach(function (x) {
        if (!x || !(x.r > 0)) return; x.r = CW.clamp(x.r, 0, 1);
        var d = W.DEPT[x.dom]; x.inst = x.inst || d[0]; x.dept = x.inst === 'security' ? W.instName(s, 'security') : d[1];
        if (x.recs && x.recs.length) { var bi = 0; x.recs.forEach(function (rc, i) { rc.dom = x.dom; if (!rc.dis && (rc.a !== 'nav' || rc.law) && bi === 0) { rc.merit = true; bi = 1; } }); }
        found[x.k] = x;
      });
    });
    return found;
  };
  var copyIn = function (e, x, s) {
    e.dom = x.dom; e.inst = x.inst; e.dept = x.dept; e.kind = x.kind; e.title = x.title; e.r = CW.round(x.r, 3); e.band = Math.max(1, W.band(x.r));
    e.eta = x.eta ? { m: Math.round(x.eta.m), lo: x.eta.lo === undefined ? Math.round(x.eta.m) : x.eta.lo, hi: x.eta.hi === undefined ? Math.round(x.eta.m) : x.eta.hi } : null;
    e.calming = false; e.conf = CW.round(x.conf, 2); e.src = x.src; e.causes = x.causes || []; e.recs = x.recs || []; e.link = x.link; e.assume = x.assume || null; e.note = x.note || null; e.upd = s.t;
    var h = W.head(s, x.inst); e.min = h ? h.id : null;
    e.hist = (e.hist || []).concat([[s.t, e.r]]).slice(-12);
  };
  W.month = function (s, quiet) {
    if (W.off) return;
    var w = W.init(s); w.nm = 0;
    W.record(s);
    W.forecast(s);
    if (!s._fc) { W.ltMonth(s); if (CW.monthOf(s.t) === 0 || W.ltInit(s).key !== W.fcKey(s)) W.longRun(s); }
    var found = W.scan(s), L = w.list, ord = Object.keys(found).sort(function (a, b) { return found[b].r - found[a].r; });
    ord.forEach(function (k) {
      var x = found[k], e = L[k], b = W.band(x.r);
      if (!e || e.st === 'resolved') {
        if (b === 0 || x.r < W.OPEN) return; // açılış eşiği
        var reopen = e && e.st === 'resolved', prevPeak = reopen ? (e.lastPeak || 0) : 0, quick = reopen && s.t - e.resolvedT < 12;
        e = L[k] = { k: k, first: reopen ? e.first : s.t, st: 'active', peak: 0, seen: 0, calm: 0, follow: reopen ? e.follow : false, reopen: reopen ? (e.reopen || 0) + 1 : 0, hist: reopen ? e.hist : [] };
        copyIn(e, x, s); e.peak = e.band; e.seen = e.band;
        /* kısa süre önce çözülmüş sorun aynı düzeyde dönerse sessizce açılır */ if (!quiet && (e.band >= 2 || e.follow) && (!quick || e.band > prevPeak || e.follow)) note(s, e, (reopen ? 'Yeniden: ' : e.kind === 'opp' ? 'Fırsat: ' : 'Erken uyarı: ') + e.title, e.dept + ' · ' + W.BANDS[e.band] + (e.eta ? ' · ' + W.etaTxt(e.eta) : ''), e.band === 3);
        return;
      }
      var prevBand = e.band; copyIn(e, x, s); e.calm = x.r < W.CLOSE ? e.calm + 1 : 0;
      if (e.band > e.peak) e.peak = e.band;
      if (e.st === 'snooze' && s.t >= e.until) { e.st = 'active'; if (!quiet && e.band >= 1) note(s, e, 'Erteleme bitti: ' + e.title, e.dept + ' · ' + W.BANDS[e.band]); e.seen = e.band; }
      if (e.band > e.seen) { // ciddi değişiklik: yeni uyarı
        var wake = e.st === 'arch' ? e.band > (e.archBand || 0) : e.st === 'snooze' ? e.band === 3 : true;
        if (wake) { if (e.st !== 'active') e.st = 'active'; e.esc = s.t; if (!quiet) note(s, e, 'Ağırlaştı: ' + e.title, e.dept + ' · ' + W.BANDS[prevBand] + ' → ' + W.BANDS[e.band] + (e.eta ? ' · ' + W.etaTxt(e.eta) : ''), e.band === 3); e.seen = e.band; }
        e.lowT = undefined;
      } else if (e.band < e.seen) { // düşüş 6 ay sürerse kalıcı sayılır; kısa dalgalanma yeniden 'ağırlaştı' bildirimi üretmez
        if (e.lowT === undefined) e.lowT = s.t;
        if (s.t - e.lowT >= 6 && e.st === 'active') { if (e.follow && !quiet) note(s, e, 'Hafifledi: ' + e.title, e.dept + ' · ' + W.BANDS[e.seen] + ' → ' + W.BANDS[e.band]); e.seen = Math.max(1, e.band); e.lowT = undefined; }
      } else e.lowT = undefined;
      if (e.calm >= 3) resolve(s, e, quiet);
    });
    Object.keys(L).forEach(function (k) {
      var e = L[k]; if (found[k]) return;
      if (e.st === 'resolved') { if (s.t - e.resolvedT > 24) delete L[k]; return; }
      e.calm = (e.calm || 0) + 1; e.hist = (e.hist || []).concat([[s.t, 0]]).slice(-12); e.calming = true; e.eta = null; e.upd = s.t;
      if (e.calm >= 3) resolve(s, e, quiet);
    });
    var res = Object.keys(L).filter(function (k) { return L[k].st === 'resolved'; }).sort(function (a, b) { return L[a].resolvedT - L[b].resolvedT; });
    while (res.length > 30) delete L[res.shift()];
    W.revalidate(s);
    w.last = s.t;
  };
  // V0.9: önerinin hâlâ uygulanabilir olup olmadığı (bitmiş savaş, ölmüş aday, yok olmuş ülke, bitmiş proje). Neden döner; geçerliyse null.
  W.recCheck = function (s, r) {
    if (!r) return 'öneri yok';
    switch (r.a) {
      case 'war': return s.wars.some(function (w) { return w.id === r.x && w.active; }) ? null : 'savaş sona erdi';
      case 'dip': return r.x && (!s.countries[r.x] || !s.countries[r.x].alive) ? 'ülke artık yok' : null;
      case 'appoint': var c = s.chars[r.x]; return !c || !c.alive || c.arrested || c.retired ? 'aday artık görevlendirilemez' : null;
      case 'proj': return s.sci.active.some(function (p) { return p.id === r.id; }) ? null : 'proje artık yürümüyor';
      case 'rep': case 'repInv': case 'repTr': return r.x && !s.reps[r.x] ? 'cumhuriyet bulunamadı' : null;
    }
    return null;
  };
  W.revalidate = function (s) {
    var L = W.init(s).list;
    Object.keys(L).forEach(function (k) { var e = L[k]; if (e.st === 'resolved') return; (e.recs || []).forEach(function (r) { var why = W.recCheck(s, r); if (why) r.dis = 'Artık geçerli değil: ' + why; }); });
  };
  // V0.9 (§14.4): uzun vadeli risk neden azaldı / sürüyor — kapanışta açıklanır
  var ltWhy = function (s, e) {
    if (e.k.indexOf('lt:') !== 0) return ''; var k = e.k.slice(3), lt = W.ltInit(s), g = lt.gone[k]; if (!g) return '';
    if (g.later) return ' Model eşiğin ufkun ötesine kaydığını gösteriyor; risk tamamen kalkmadı.';
    var e2 = s.econ, bits = [];
    if (k === 'food') bits.push('gıda dengesi %' + Math.round(e2.foodBal * 100)); if (k === 'energy') bits.push('enerji dengesi %' + Math.round(e2.energyBal * 100));
    if (k === 'fx') bits.push('rezerv ' + f0(e2.reserves) + ' milyon $, yıllık ihracat ' + f0(e2.trade ? e2.trade.exp : 0)); if (k === 'debt') bits.push('bütçe dengesi ' + f1(e2.budget.bal) + ' milyar ₽');
    return ' Uzun vadeli hesap ' + g.why + ' yenilendi: mevcut politikalarla eşiğe 5 yıl içinde ulaşılmıyor' + (bits.length ? ' (' + bits.join(', ') + ')' : '') + '.';
  };
  var resolve = function (s, e, quiet) {
    var was = e.st; e.lastPeak = e.peak; e.st = 'resolved'; e.resolvedT = s.t; e.calm = 0; e.r = 0; e.band = 0;
    // Yalnızca oyuncuya daha önce bildirilmiş (ya da takip edilen) dosyaların çözümü bildirilir; hiç zil çalmamış 'Dikkat' dosyaları sessizce kapanır
    if (!quiet && ((e.nt || 0) > 0 || e.follow)) { var h = W.head(s, e.inst); note(s, e, (e.kind === 'opp' ? 'Fırsat sona erdi: ' : 'Çözüldü: ') + e.title, e.dept + (h ? ' (' + h.name + ')' : '') + (e.kind === 'opp' ? ' bildiriyor: koşullar değişti, fırsat artık geçerli değil.' : ' bildiriyor: koşullar düzeldi; gösterge üç aydır uyarı eşiğinin altında.') + ltWhy(s, e) + (was === 'arch' ? ' (arşivdeydi)' : '')); }
  };
  // Oyuncu bir işlem yaptıktan sonra: bildirim üretmeden yeniden değerlendir (tahmin politika değiştiyse yenilenir)
  W.refresh = function (s) {
    if (W.off) return; var w = W.init(s); W.forecast(s); var found = W.scan(s);
    Object.keys(w.list).forEach(function (k) { var e = w.list[k]; if (e.st === 'resolved') return; if (found[k]) { var seen = e.seen, peak = e.peak; copyIn(e, found[k], s); e.hist.pop(); e.seen = seen; e.peak = Math.max(peak, e.band); } else { e.calming = true; e.eta = null; } });
    W.revalidate(s);
  };
  W.ensure = function (s) { var w = W.init(s); if (w.last < 0 && !W.off) W.month(s, true); return w; };

  // ---------- Oyuncu işlemleri ----------
  W.follow = function (s, k, on) { var e = W.init(s).list[k]; if (!e) return CW.fail('Uyarı bulunamadı'); e.follow = !!on; return CW.ok(on ? 'Uyarı takip ediliyor: her değişiklik bildirilecek' : 'Takip bırakıldı'); };
  W.snooze = function (s, k, months) { var e = W.init(s).list[k]; months = +months; if (!e || e.st === 'resolved') return CW.fail('Uyarı bulunamadı'); if ([3, 6, 12].indexOf(months) < 0) return CW.fail('Erteleme 3, 6 ya da 12 ay olabilir'); e.st = 'snooze'; e.until = s.t + months; return CW.ok('Uyarı ' + CW.dateStr(e.until) + ' tarihine kadar ertelendi (Kritik düzeye çıkarsa yine bildirilir)'); };
  W.archive = function (s, k) { var e = W.init(s).list[k]; if (!e || e.st === 'resolved') return CW.fail('Uyarı bulunamadı'); e.st = 'arch'; e.archBand = e.band; return CW.ok('Uyarı arşivlendi; ancak bir düzey ağırlaşırsa geri gelir'); };
  W.restore = function (s, k) { var e = W.init(s).list[k]; if (!e || e.st === 'resolved') return CW.fail('Uyarı bulunamadı'); e.st = 'active'; e.seen = e.band; return CW.ok('Uyarı yeniden etkin'); };
  // Önerinin uygulanması: yalnızca bu beyaz listedeki gerçek motor işlemleri
  W.exec = function (s, k, i) {
    var e = W.init(s).list[k]; if (!e || e.st === 'resolved') return CW.fail('Uyarı bulunamadı'); var r = e.recs[+i]; if (!r) return CW.fail('Öneri bulunamadı');
    var why = W.recCheck(s, r); if (why) { r.dis = 'Artık geçerli değil: ' + why; return CW.fail('Bu öneri artık uygulanamaz: ' + why + '.'); } // V0.9
    var out;
    switch (r.a) {
      case 'eco': out = CW.Economy.applyOption(s, r.id); break;
      case 'pol': out = CW.Economy.setPolicy(s, r.id, r.v); break;
      case 'rep': out = r.id === 'culture' ? CW.Politics.repCulture(s, r.x) : r.id === 'autonomy' ? CW.Politics.repAutonomy(s, r.x) : r.id === 'repress' ? CW.Politics.repRepress(s, r.x) : CW.fail('Geçersiz'); break;
      case 'repInv': out = CW.Politics.repInvest(s, r.x, r.v); break;
      case 'repTr': out = CW.Union.setTransfer(s, r.x, r.v); break;
      case 'dip': out = CW.Diplomacy.act(s, r.id, r.x); break;
      case 'jam': out = CW.USPol.setJam(s, true); break;
      case 'sci': out = CW.Science.setPrio(s, r.id, r.v); break;
      case 'nuke': out = CW.Nuke.setPrio(s, r.v); break;
      case 'appoint': out = CW.Politics.appoint(s, r.id, r.x); break;
      case 'proj': out = CW.Science.cancel(s, r.id); break;
      case 'war': out = CW.Military.act(s, r.x, r.id); break;
      case 'planRev': out = CW.Plan ? CW.Plan.revise(s) : CW.fail('Plan yok'); break; // V0.8.8
      case 'nav': return CW.ok('', { nav: r.link });
      default: return CW.fail('Bu öneri uygulanamaz');
    }
    if (out && out.ok) { e.acted = (e.acted || []).concat([{ t: s.t, name: r.name }]).slice(-5); W.refresh(s); }
    return out;
  };
  // Ekonomi önerisinin tahmini etkisi: mevcut tahmin motoru (Forecast.option/policy) yalnızca istenince çalışır
  W.impact = function (s, k, i) {
    var e = W.init(s).list[k], r = e && e.recs[+i]; if (!r) return null;
    var fc = r.a === 'eco' ? CW.Forecast.option(s, r.id) : r.a === 'pol' ? CW.Forecast.policy(s, { policy: (function () { var o = {}; o[r.id] = r.v; return o; })() }) : null;
    if (!fc) return null; if (fc.fail) return { fail: fc.fail };
    return { lines: CW.Forecast.lines(fc).filter(function (l) { return Math.abs(l.d) > 0.002; }) };
  };

  // ---------- Sorgular ----------
  W.etaTxt = function (eta) { if (!eta) return 'süre belirsiz'; if (eta.m <= 0) return 'şu anda yaşanıyor'; return eta.lo === eta.hi ? '~' + eta.m + ' ay' : eta.lo + '–' + eta.hi + ' ay içinde'; };
  W.RISK = ['Düşük', 'Orta', 'Yüksek', 'Çok yüksek'];
  W.SRC = { lt: 'ortak tahmin çekirdeğinin 5 yıllık hesabı (mevcut politikalar ve dünya eğilimleri sürerse)', fc: 'Gosplan tahmin modeli (mevcut politikalar sürerse)', trend: 'son aylardaki eğilimin sürmesi varsayımı', cond: 'koşullu değerlendirme', rule: 'yerleşik kural (süre sayacı)', now: 'mevcut durum' };
  W.active = function (s, st) { var w = W.ensure(s); return Object.values(w.list).filter(function (e) { return st ? e.st === st : e.st === 'active'; }).sort(function (a, b) { return (b.band - a.band) || (b.r - a.r); }); };
  W.count = function (s) { return W.active(s).filter(function (e) { return e.kind !== 'opp'; }).length; };
})();
