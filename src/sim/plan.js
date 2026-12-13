// V0.8.7: Beş yıllık planlar (CW.Plan).
//  - Oyuncu hedefi koyar: yatırım yönelimi (Gosplan'ın sektör payları) ve hedef düzeyi (temkinli … aşırı iddialı).
//  - Gosplan uygular: plan Ocak'ta başlar; yönelim seçildiyse yatırım payları değişir. Hedefler Gosplan'ın tahmin
//    modelinden (CW.Forecast, 36 ay) türetilir; hedef düzeyi bu tahmine eklenir.
//  - Oyuncu izler: her Ocak gerçekleşme raporu; geride kalan iddialı planda karar dosyası (revize / seferberlik / koru).
//  - Sonuç: planın itibarı (hizip onayı → parti desteği) ve tüketim vaatlerinin tutulup tutulmadığı (halk memnuniyeti).
//  - İddialı hedef ilk yıllarda seferberlik getirir; geride kalınca acele üretim (kalite kaybı) ve rapor şişirme baskısı.
//  - Piyasa sosyalizmi ve sonrasında (planlama yasası ≥ 2) plan yol göstericidir: seferberlik ve fırtına yok, itibar etkisi yarı.
// Oyuncunun ekranında tek rakam vardır (gerçek rakam); "resmî" ayrı rakam yoktur. Şişirme yalnızca dış dünyanın gördüğü
// rakamı büyütür (realism.js padIdx). Rastgelelik kullanılmaz. Katsayılar CW.TUNE.plan (KALİBRASYON).
(function () {
  'use strict';
  var PL = CW.Plan = {};
  var TP = function () { return CW.TUNE.plan; };
  PL.IND = [['gdp', 'Millî gelir (GSYH)'], ['ls', 'Yaşam standardı'], ['consumer', 'Tüketim malları'], ['agri', 'Tarım ve gıda üretimi'], ['energy', 'Enerji ve hammadde'], ['housing', 'Konut yapımı']];
  PL.KEYS = PL.IND.map(function (x) { return x[0]; });
  PL.AMB = ['Temkinli', 'Gerçekçi', 'İddialı', 'Aşırı iddialı'];
  PL.AMB_DESC = [
    'Hedefler Gosplan tahmininin biraz altında. Tutturması kolay; başarı az itibar getirir. Teknokratlar memnun, sertlik yanlıları ve aygıt hevessiz.',
    'Hedefler Gosplan tahminine eşit. Sonuç büyük ölçüde hasada, dünya koşullarına ve sizin kararlarınıza bağlı.',
    'Hedefler tahminin üstünde. İlk üç yıl seferberlik verimliliği artırır; geride kalınırsa acele üretim kaliteyi düşürür ve raporlar şişirilir. Başarısızlık itibarı ve halkın güvenini sarsar.',
    'Hedefler tahminin çok üstünde. İlk iki yıl güçlü seferberlik; çoğu zaman tutmaz. Başarısızlığın siyasi bedeli ağır, tutulmayan tüketim vaatleri halkı küstürür.'
  ];
  PL.ORIENT = {
    keep: { name: 'Mevcut yatırım yapısı', sh: null, desc: 'Yatırım payları değişmez; Gosplan hedefleri bugünkü yapıya göre hesaplar.' },
    balanced: { name: 'Dengeli yapı', sh: { agri: 0.14, energy: 0.13, heavy: 0.26, consumer: 0.09, defense: 0.12, infra: 0.11, housing: 0.09, social: 0.06 }, desc: '1953 dağılımına dönüş: ağır sanayi önde, diğer sektörler orta düzeyde.', fac: {} },
    heavy: { name: 'Ağır sanayi ve savunma', sh: { agri: 0.11, energy: 0.15, heavy: 0.32, consumer: 0.06, defense: 0.14, infra: 0.11, housing: 0.06, social: 0.05 }, desc: 'Çelik, makine ve savunma önceliği. Uzun vadeli büyüme ve güç; tüketim ve konut geride kalır.', fac: { hard: 3, mil: 3, reform: -2 } },
    consumer: { name: 'Tüketim malları ve konut', sh: { agri: 0.15, energy: 0.12, heavy: 0.19, consumer: 0.15, defense: 0.09, infra: 0.10, housing: 0.13, social: 0.07 }, desc: 'Halkın yaşamına öncelik. Kıtlık ve memnuniyet için iyi; ağır sanayi ve savunma yavaşlar.', fac: { reform: 3, techno: 1, hard: -3, mil: -2 } },
    agri: { name: 'Tarım ve gıda', sh: { agri: 0.22, energy: 0.12, heavy: 0.22, consumer: 0.10, defense: 0.10, infra: 0.11, housing: 0.08, social: 0.05 }, desc: 'Kolhoz ve sovhozlara makine, gübre, sulama. Gıda açığını ve tahıl ithalatını azaltır.', fac: { nat: 1, appar: 1 } },
    energy: { name: 'Enerji ve altyapı', sh: { agri: 0.12, energy: 0.19, heavy: 0.23, consumer: 0.08, defense: 0.11, infra: 0.15, housing: 0.07, social: 0.05 }, desc: 'Petrol, gaz, elektrik ve ulaşım. Enerji darboğazını giderir, döviz getirir.', fac: { techno: 2 } }
  };
  PL.ORDER = ['keep', 'balanced', 'heavy', 'consumer', 'agri', 'energy'];
  PL.AMB_FAC = [{ appar: -1, hard: -2, techno: 2 }, {}, { hard: 2, appar: 1, techno: -1 }, { hard: 3, appar: 2, techno: -3, reform: -2 }];

  PL.fresh = function () { return { cur: null, next: null, draft: null, done: [], roll: { t: [] }, cred: 0, satFx: 0, storm: null }; };
  PL.init = function (s) { if (!s.plan || typeof s.plan !== 'object') s.plan = PL.fresh(); return s.plan; };
  PL.val = function (s, k) { var e = s.econ; if (k === 'gdp') return e.gdp; if (k === 'ls') return e.ls; return e.sec[k] ? e.sec[k].out : 0; };
  PL.tJan = function (y) { return 12 * (y - 1953) - 2; };
  PL.cycle = function (y) { return 1956 + Math.floor((y - 1956) / 5) * 5; }; // 1951, 1956, 1961, …
  PL.num = function (y0) { return 6 + Math.round((y0 - 1956) / 5); };
  PL.name = function (y0) { return PL.num(y0) + '. beş yıllık plan (' + y0 + '–' + (y0 + 4) + ')'; };
  PL.indicative = function (s) { return s.laws.planning >= 2; };

  // Son 12 ayın ortalaması (hasat dalgalanmasını yumuşatır) ve bu pencerenin orta zamanı
  PL.rollAvg = function (s) {
    var R = PL.init(s).roll, n = R.t.length, v = {};
    if (!n) { PL.KEYS.forEach(function (k) { v[k] = PL.val(s, k); }); return { tm: s.t, v: v, n: 0 }; }
    PL.KEYS.forEach(function (k) { v[k] = CW.sum(R[k], function (x) { return x; }) / n; });
    return { tm: CW.sum(R.t, function (x) { return x; }) / n, v: v, n: n };
  };
  var push = function (s) {
    var R = s.plan.roll; R.t.push(s.t);
    PL.KEYS.forEach(function (k) { (R[k] = R[k] || []).push(CW.round(PL.val(s, k), 4)); });
    if (R.t.length > 12) { R.t.shift(); PL.KEYS.forEach(function (k) { R[k].shift(); }); }
  };

  // Gosplan tahmini: yönelim uygulanmış kopyada 36 ay; yıllık büyüme oranları. Gerçek duruma dokunmaz.
  PL.rates = function (s, orient) {
    var c = CW.Forecast.clone(s), o = PL.ORIENT[orient] || PL.ORIENT.keep, v0 = {}, r = {};
    if (o.sh) CW.Economy.setShares(c, o.sh);
    PL.KEYS.forEach(function (k) { v0[k] = PL.val(c, k); });
    for (var m = 0; m < 36 && c.phase === 'play'; m++) CW.Forecast.step(c);
    var B = TP().fcBias || {};
    PL.KEYS.forEach(function (k) { r[k] = v0[k] > 0 ? CW.round(CW.clamp(Math.pow(PL.val(c, k) / v0[k], 1 / 3) - 1 + (B[k] || 0), -0.03, 0.12), 4) : 0; });
    return r;
  };
  // Arayüz için önbellekli sürüm (aynı ay ve aynı politikada yeniden hesaplanmaz)
  var cache = {};
  PL.ratesCached = function (s, orient) {
    var e = s.econ, key = s.t + '|' + s.day + '|' + orient + '|' + JSON.stringify(e.inv) + JSON.stringify(e.policy) + '|' + e.programs.length + '|' + CW.round(e.gdp, 3);
    if (cache.key !== key.replace('|' + orient + '|', '|')) cache = { key: key.replace('|' + orient + '|', '|') };
    if (!cache[orient]) cache[orient] = PL.rates(s, orient);
    return cache[orient];
  };
  PL.targets = function (fc, amb) {
    var d = TP().ambDelta[amb] || 0, t = {};
    PL.KEYS.forEach(function (k) { t[k] = CW.round(Math.max(-0.01, (fc[k] || 0) + (k === 'ls' ? d / 2 : d)), 4); });
    return t;
  };
  PL.recommend = function (s) {
    var e = s.econ;
    if (e.foodBal < 0.97) return 'agri';
    if (e.energyBal < 1) return 'energy';
    if (e.shortage > 0.35 || s.satisfaction < 35) return 'consumer';
    return 'keep';
  };
  PL.recWhy = function (s, rec) {
    var e = s.econ;
    return { agri: 'gıda dengesi açık veriyor (%' + Math.round(e.foodBal * 100) + ')', energy: 'enerji üretimi ihtiyacı karşılamıyor', consumer: 'tüketim malı kıtlığı ve halkın hoşnutsuzluğu', keep: 'büyük bir darboğaz yok' }[rec];
  };

  // ---------- Plan başlatma ----------
  PL.start = function (s, y0, orient, amb, fc) {
    var P = PL.init(s), o = PL.ORIENT[orient] || PL.ORIENT.keep;
    if (o.sh) CW.Economy.setShares(s, o.sh);
    var R = PL.rollAvg(s), base = {};
    if (!fc) fc = PL.rates(s, 'keep');
    PL.KEYS.forEach(function (k) { base[k] = CW.round(R.v[k], 4); });
    P.cur = { n: PL.num(y0), y0: y0, y1: y0 + 4, t0: s.t, tb: CW.round(R.tm, 2), base: base, fc: fc, tg: PL.targets(fc, amb), orient: orient, amb: amb, rev: false, behind: false, asked: false, lastF: null, partial: s.t > PL.tJan(y0) };
    P.draft = null; P.next = null;
    var fac = {}; [o.fac || {}, PL.AMB_FAC[amb] || {}].forEach(function (m) { Object.keys(m).forEach(function (f) { fac[f] = (fac[f] || 0) + m[f]; }); });
    if (Object.keys(fac).length) CW.Politics.factionShock(s, fac);
    return P.cur;
  };
  // Yeni oyun: 5. plan (1951–1955) Stalin döneminde kabul edilmiş iddialı bir plandır; kalan dönemi izlenir.
  PL.newGame = function (s) {
    PL.init(s);
    var y = CW.year(s.t), c = PL.start(s, PL.cycle(y), 'keep', 2, null);
    c.inherited = true;
  };
  // Eski kayıt (V0.8.7 öncesi): içinde bulunulan dönemin kalanı için gerçekçi bir plan başlar.
  PL.migrate = function (s) {
    PL.init(s); if (s.plan.cur) return;
    var y = CW.year(s.t), c = PL.start(s, PL.cycle(y), 'keep', 1, null); c.inherited = true;
    if (CW.monthOf(s.t) > 6 && (y + 1 - 1956) % 5 === 0 && s.phase === 'play') PL.openDraft(s, y + 1);
  };
  PL.openDraft = function (s, y0) {
    s.plan.draft = { y0: y0, rec: PL.recommend(s), t: s.t };
    if (CW.Events && CW.Events.DEFS.plan_draft) CW.Events.fire(s, 'plan_draft', {});
  };

  // ---------- Oyuncu eylemleri ----------
  PL.adopt = function (s, orient, amb) {
    var P = PL.init(s); amb = +amb;
    if (!P.draft) return CW.fail('Şu an hazırlanan bir plan taslağı yok (taslak, dönem başlamadan önceki Temmuz ayında gelir)');
    if (!PL.ORIENT[orient]) return CW.fail('Geçersiz yatırım yönelimi');
    if (!(amb >= 0 && amb <= 3) || Math.round(amb) !== amb) return CW.fail('Geçersiz hedef düzeyi');
    P.next = { y0: P.draft.y0, orient: orient, amb: amb, fc: PL.rates(s, orient), t: s.t };
    s.decisions.filter(function (d) { return d.ev === 'plan_draft'; }).forEach(function (d) { s.notes.forEach(function (n) { if (n.link === 'decision:' + d.id) n.read = true; }); });
    s.decisions = s.decisions.filter(function (d) { return d.ev !== 'plan_draft'; });
    return CW.ok(PL.name(P.draft.y0) + ' onaylandı: ' + PL.ORIENT[orient].name.toLowerCase() + ', ' + PL.AMB[amb].toLowerCase() + ' hedefler. Ocak ' + P.draft.y0 + '\'te yürürlüğe girer.');
  };
  PL.revise = function (s) {
    var P = PL.init(s), c = P.cur;
    if (!c) return CW.fail('Yürürlükte bir plan yok');
    if (c.rev) return CW.fail('Bu plan zaten bir kez revize edildi');
    var G = PL.progress(s); if (G.tau < 1) return CW.fail('Planın ilk yılı dolmadan revizyon yapılamaz');
    var tEnd = PL.tauEnd(c);
    PL.KEYS.forEach(function (k) {
      var a = G.ind[k].act / c.base[k], rem = Math.max(0, tEnd - G.tau);
      c.tg[k] = CW.round(Math.max(-0.01, Math.pow(Math.max(0.01, a * Math.pow(1 + c.fc[k], rem)), 1 / Math.max(0.5, tEnd)) - 1), 4);
    });
    c.rev = true; c.behind = false;
    P.cred += TP().reviseCred;
    CW.Politics.factionShock(s, { hard: -3, appar: -2, techno: 1 });
    CW.hist(s, PL.name(c.y0) + ' revize edildi: hedefler gerçekleşen düzeye göre düşürüldü.', 2, 'economy');
    return CW.ok('Plan revize edildi. Hedefler gerçekleşen düzeye ve Gosplan tahminine göre yeniden hesaplandı; seferberlik sona erdi.');
  };

  // ---------- İzleme ----------
  // Değerlendirme penceresinin sonu: planın son yılının (y1) 12 aylık ortalamasının orta zamanı
  PL.tauEnd = function (c) { return (PL.tJan(c.y1 + 1) - 6.5 - c.tb) / 12; };
  PL.progress = function (s, c) {
    c = c || s.plan.cur; var R = PL.rollAvg(s), tau = Math.max(0, (R.tm - c.tb) / 12), out = {}, F = 0, W = 0, w = TP().w;
    PL.KEYS.forEach(function (k) {
      var exp = c.base[k] * Math.pow(1 + c.tg[k], tau), act = R.v[k], gPlan = exp / c.base[k] - 1, gAct = act / c.base[k] - 1, f;
      if (!(c.base[k] > 0)) f = 1;
      else if (gPlan < 0.01 * Math.max(tau, 0.5)) f = CW.clamp(1 + (act / exp - 1) * 10, -1, 2);
      else f = CW.clamp(gAct / gPlan, -1, 2);
      out[k] = { exp: exp, act: act, f: f, tg: c.tg[k], fc: c.fc[k] };
      F += w[k] * f; W += w[k];
    });
    return { tau: tau, F: W ? F / W : 1, ind: out };
  };
  PL.verdict = function (F) { return F >= 1.05 ? 'aşıldı' : F >= 0.95 ? 'yerine getirildi' : F >= 0.8 ? 'büyük ölçüde gerçekleşti' : F >= 0.6 ? 'kısmen gerçekleşti' : 'başarısız oldu'; };
  PL.credOf = function (s, F, amb, rev) {
    var T = TP(), x = (Math.min(F, T.credCapF) - 0.9) * T.credK, m = x >= 0 ? T.credUp[amb] : T.credDown[amb];
    if (rev) m *= 0.8; if (PL.indicative(s)) m *= 0.5;
    return CW.clamp(x * m, T.credMin, T.credMax);
  };
  PL.finish = function (s) {
    var P = s.plan, c = P.cur, T = TP(), G = PL.progress(s, c), f = {};
    PL.KEYS.forEach(function (k) { f[k] = CW.round(G.ind[k].f, 3); });
    var rec = { n: c.n, y0: c.y0, y1: c.y1, orient: c.orient, amb: c.amb, rev: c.rev, partial: !!c.partial, F: CW.round(G.F, 3), f: f, t: s.t, leader: CW.leader(s).name };
    P.done.push(rec);
    // Devralınan plan (Stalin döneminin 5. planı ya da eski kayıt): yeni yönetim sonucu öncekilere bağlayabilir — itibar etkisi yarı, halka vaat verilmedi
    P.cred = PL.credOf(s, G.F, c.amb, c.rev) * (c.inherited ? 0.5 : 1);
    if (CW.Ambition) CW.Ambition.planFailed(s, P.cred); // V0.8.8: başarısız plan liderliğe oynayanlara koz verir
    var fl = G.ind.ls.f, sf = 0;
    if (fl >= 1) sf = T.satKept + (c.orient === 'consumer' ? T.satKeptCons : 0);
    else if (c.amb >= 2 && fl < 0.8) sf = -Math.min(T.satBrokenMax, (0.8 - fl) * T.satBrokenK);
    if (PL.indicative(s)) sf *= 0.5;
    if (c.inherited) sf = 0;
    P.satFx = CW.round((P.satFx || 0) + sf, 2);
    var verdict = PL.verdict(G.F), worst = PL.KEYS.slice().sort(function (a, b) { return G.ind[a].f - G.ind[b].f; })[0];
    CW.hist(s, PL.name(c.y0) + ' ' + verdict + ' (gerçekleşme %' + Math.round(G.F * 100) + ').', 3, 'economy');
    CW.note(s, 'economy', PL.name(c.y0) + ' ' + verdict, 'Genel gerçekleşme %' + Math.round(G.F * 100) + '. En geride kalan: ' + PL.IND.filter(function (x) { return x[0] === worst; })[0][1].toLowerCase() + ' (%' + Math.round(G.ind[worst].f * 100) + '). ' +
      (P.cred >= 1 ? 'Planın başarısı Parti içinde yönetimin itibarını artırdı.' : P.cred <= -1 ? 'Planın sonucu Parti içinde yönetimin itibarını zedeledi.' : 'Sonuç Parti içinde nötr karşılandı.') +
      (sf > 0 ? ' Tüketim vaatlerinin tutulması halkta olumlu karşılandı.' : sf < 0 ? ' Tutulmayan tüketim vaatleri halkı küstürdü.' : ''), 'plan');
    P.cur = null;
    return rec;
  };

  // ---------- Aylık işleyiş (Sovyet ekonomisinden sonra) ----------
  PL.month = function (s) {
    var P = PL.init(s), T = TP(), e = s.econ, jan = CW.monthOf(s.t) === 0, y = CW.year(s.t);
    // 1) Dönem sonu ve yeni dönem (son 12 ayın ortalamasıyla; bu ay henüz eklenmeden)
    if (jan && P.cur && y > P.cur.y1) PL.finish(s);
    if (jan && !P.cur) {
      if ((y - 1956) % 5 === 0) { var nx = P.next && P.next.y0 === y ? P.next : { orient: 'keep', amb: 1, fc: null }; var c0 = PL.start(s, y, nx.orient, nx.amb, nx.fc);
        CW.hist(s, PL.name(y) + ' yürürlüğe girdi: ' + PL.ORIENT[nx.orient].name.toLowerCase() + ', ' + PL.AMB[nx.amb].toLowerCase() + ' hedefler (millî gelir yılda %' + CW.fmt(c0.tg.gdp * 100, 1) + ').', 2, 'economy');
        CW.note(s, 'economy', PL.name(y) + ' başladı', 'Gosplan hedefleri: millî gelir yılda %' + CW.fmt(c0.tg.gdp * 100, 1) + ', yaşam standardı %' + CW.fmt(c0.tg.ls * 100, 1) + ', tüketim malları %' + CW.fmt(c0.tg.consumer * 100, 1) + ', tarım %' + CW.fmt(c0.tg.agri * 100, 1) + '.', 'plan'); }
      else PL.start(s, PL.cycle(y), 'keep', 1, null).inherited = true; // dönem dışı (beklenmeyen durum): kalan süre için gerçekçi plan
    }
    // 2) Bu ayın değerleri
    push(s);
    // 3) Söneler: itibar ve halkın hatırladığı vaatler
    P.cred = Math.abs(P.cred) < 0.05 ? 0 : CW.round(P.cred * T.credDecay, 3);
    P.satFx = Math.abs(P.satFx) < 0.05 ? 0 : CW.round(P.satFx * T.satDecay, 3);
    // 4) Taslak: dönem başlamadan önceki Temmuz
    if (CW.monthOf(s.t) === 6 && (y + 1 - 1956) % 5 === 0 && (!P.draft || P.draft.y0 !== y + 1) && s.phase === 'play') PL.openDraft(s, y + 1);
    // 5) Yürürlükteki planın etkileri
    var c = P.cur;
    if (c) {
      var ind = PL.indicative(s), yrs = (s.t - c.t0) / 12;
      if (!ind && !c.rev && yrs < T.mobYears[c.amb]) e.tfp *= 1 + T.mob[c.amb] / 12;
      if (jan && s.t > c.t0) {
        var G = PL.progress(s); c.lastF = CW.round(G.F, 3); c.behind = G.F < T.behindAt && G.tau >= 1;
        P.cred += (PL.credOf(s, G.F, c.amb, c.rev) * 0.5 - P.cred) * 0.3;
        CW.note(s, 'economy', 'Plan raporu: ' + PL.name(c.y0) + ', ' + (y - c.y0) + '. yıl sonu', 'Genel gerçekleşme %' + Math.round(G.F * 100) + (c.behind ? ' — plan geride.' : G.F >= 1 ? ' — plan hedeflerin önünde.' : ' — plan büyük ölçüde yolunda.'), 'plan');
        if (!ind && !c.rev && !c.asked && c.amb >= 1 && c.behind && G.tau >= 2 && y <= c.y1 - 1) { c.asked = true; CW.Events.fire(s, 'plan_behind', {}); }
      }
      if (!ind && c.behind && !c.rev && c.amb >= 2) { e.tfp *= 1 - T.storm[c.amb] / 12; if (e.policy.pad >= 1 && e.padIdx !== undefined) e.padIdx += T.padPush * c.amb; }
    }
    // 6) Seferberlik kararı: 12 ay ek üretim, ardından 12 ay kalite ve yorgunluk bedeli
    if (P.storm) { var k = s.t - P.storm.t; if (k < 12) e.tfp *= 1 + T.stormUp / 12; else if (k < 24) e.tfp *= 1 - T.stormDown / 12; else P.storm = null; }
  };

  // ---------- Karar dosyaları ----------
  var def = function (d) { CW.Events.DEFS[d.id] = d; };
  def({
    id: 'plan_draft', title: 'Gosplan yeni beş yıllık planın taslağını sundu', cat: 'economy', defIdx: 0,
    text: function (s) {
      var d = s.plan && s.plan.draft; if (!d) return 'Gosplan yeni beş yıllık planın taslağını hazırladı.';
      var c = s.plan.cur, G = c ? PL.progress(s, c) : null;
      return PL.name(d.y0) + ' için Gosplan taslağı hazır. ' + (G ? 'Yürürlükteki planın gerçekleşmesi şu an %' + Math.round(G.F * 100) + '. ' : '') +
        'Gosplan önerisi: ' + (d.rec === 'keep' ? 'mevcut yatırım yapısını korumak' : PL.ORIENT[d.rec].name.toLowerCase() + ' önceliği') + ' (' + PL.recWhy(s, d.rec) + '). ' +
        'Yatırım yönelimini ve hedef düzeyini Ekonomi → Beş yıllık plan sekmesinden ayrıntılı seçebilir, hedefleri önceden görebilirsiniz. Karar verilmezse Gosplan mevcut yapıyla gerçekçi hedefleri uygular. Plan Ocak ' + d.y0 + '\'te yürürlüğe girer.';
    },
    opts: function (s) {
      var d = s.plan && s.plan.draft, rec = d ? d.rec : 'keep';
      var o = [
        { t: 'Mevcut yatırım yapısı, gerçekçi hedefler (Gosplan varsayılanı)', eff: function (x) { PL.adopt(x, 'keep', 1); } },
        { t: 'Mevcut yapı, iddialı hedefler', eff: function (x) { PL.adopt(x, 'keep', 2); } },
        { t: 'Mevcut yapı, temkinli hedefler', eff: function (x) { PL.adopt(x, 'keep', 0); } }
      ];
      if (rec !== 'keep') o.push({ t: 'Gosplan önerisi: ' + PL.ORIENT[rec].name.toLowerCase() + ', gerçekçi hedefler', eff: function (x) { PL.adopt(x, rec, 1); } });
      return o;
    }
  });
  def({
    id: 'plan_behind', title: 'Beş yıllık plan geride kalıyor', cat: 'economy', defIdx: 0,
    text: function (s) {
      var c = s.plan && s.plan.cur; if (!c) return 'Plan hedefleri tutmuyor.';
      var G = PL.progress(s), lag = PL.IND.filter(function (x) { return G.ind[x[0]].f < 0.85; }).map(function (x) { return x[1].toLowerCase() + ' %' + Math.round(G.ind[x[0]].f * 100); });
      return 'Gosplan raporu: ' + PL.name(c.y0) + ' hedeflerinin genel olarak %' + Math.round(G.F * 100) + '\'i gerçekleşiyor' + (lag.length ? ' (geride kalanlar: ' + lag.join(', ') + ')' : '') + '. ' +
        (c.amb >= 2 ? 'İşletmeler yıl sonlarında acele üretime yöneliyor; kalite düşüyor ve raporlar şişiriliyor. ' : '') + 'Revizyon hedefleri gerçekleşen düzeye çeker ama Parti içinde zayıflık sayılır.';
    },
    opts: [
      { t: 'Hedefleri aşağı çek (planı revize et)', eff: function (s) { PL.revise(s); } },
      { t: 'Seferberlik: hedefler korunur, fazla mesai ve acele üretim', eff: function (s) { s.plan.storm = { t: s.t }; s.plan.satFx = CW.round((s.plan.satFx || 0) + TP().stormSat, 2); CW.Politics.factionShock(s, { hard: 2, appar: 1, techno: -3, reform: -2 }); } },
      { t: 'Hedefleri koru, müdahale etme', eff: function () {} }
    ]
  });
})();
