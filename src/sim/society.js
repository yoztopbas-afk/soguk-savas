// V0.10 Aşama 6: toplumun gelişme aşamaları (CW.Society).
// Toplum tarihe göre değil gelişmişliğine göre değişir: temel ihtiyaçlar (0) → tüketim toplumu (1) → eğitimli toplum (2) → gelişmiş toplum (3).
// Düzey sürekli bir sayıdır (0–3): yaşam standardı (econ.ls) ve birikmiş eğitim (s.soc.edu: sosyal harcamayla dolar).
// Aşama, memnuniyet kalemlerinin ağırlığını değiştirir (Politics.repSatParts). Başarı cezalandırılmaz: gelişmişliğin kendisi
// adlandırılmış bir artı kalemdir ve yeni beklentiler karşılandığında ağırlık artıyı da büyütür. Rastgelelik kullanmaz.
(function () {
  'use strict';
  var S = CW.Society = {};
  var T = function () { return CW.TUNE.soc; };
  S.STAGES = [
    { name: 'Temel ihtiyaçlar', txt: 'Halk önce ekmek, kömür ve bir oda istiyor.', want: 'gıda, fiyat desteği, barınma' },
    { name: 'Tüketim toplumu', txt: 'Karnı doyan aileler buzdolabı, televizyon ve kendilerine ait bir daire bekliyor.', want: 'raflarda mal, ücret, konut kalitesi' },
    { name: 'Eğitimli toplum', txt: 'Üniversiteyi bitiren kuşak kariyer, teknoloji ve daha az gözetim istiyor.', want: 'iyi hizmet, kişisel özgürlük, daha az baskı' },
    { name: 'Gelişmiş toplum', txt: 'Yurttaşlar yönetimde söz ve Batı düzeyinde hizmet istiyor.', want: 'siyasi katılım, hukuk, hizmet kalitesi' }
  ];
  // Kalem ağırlıkları, aşamalar arasında doğrusal geçişle (KALİBRASYON). Yazılmayan kalem değişmez.
  S.W = { food: [1.2, 1, 0.9, 0.8], foodsub: [1.3, 1, 0.6, 0.3], 'short': [1, 1.08, 1, 0.9], wages: [1, 1.2, 1, 0.8], social: [1, 1, 1.2, 1.4], free: [0.6, 1, 1.5, 2], sec: [0.9, 1, 1.25, 1.5], progress: [1, 1.1, 1, 0.9] };
  S.level = function (s) { var e = s.econ, edu = s.soc ? s.soc.edu : 0; return CW.clamp((e.ls - 1) * T().ls + Math.min(T().eduMax, edu * T().edu), 0, 3); };
  S.stage = function (s) { return Math.min(3, Math.floor(S.level(s) + 1e-9)); };
  S.weight = function (lv, k) { var w = S.W[k]; if (!w) return 1; var i = Math.min(2, Math.floor(lv)), f = lv - i; return w[i] + (w[i + 1] - w[i]) * f; };
  // V0.10.2: refah arttıkça halk miktardan çok kaliteye bakar: ev, raftaki mal ve hizmet. Her biri kişi başına, 1953 = 1.
  // Aşama yükseldikçe beklenen düzey de yükselir; karşılanınca kalıcı bir ödül, geride kalınca eksi kalemdir. Yalnız okur.
  S.QW = { hous: [0.5, 0.4, 0.3, 0.25], goods: [0.4, 0.45, 0.35, 0.3], serv: [0.1, 0.15, 0.35, 0.45] };
  S.QN = { hous: 'konut', goods: 'tüketim malı', serv: 'sağlık, eğitim ve hizmet' };
  S.quality = function (s, lv) {
    var e = s.econ, o = function (k) { return (e.sec[k] && e.sec[k].out) || 0; }, pop = 0, t = T(), i, f, sum = 0; lv = lv === undefined ? S.level(s) : lv;
    for (var id in s.reps) if (s.reps[id].status === 'member') pop += s.reps[id].pop;
    var now = { hous: o('housing') / 5, goods: (o('consumer') * (1 - CW.clamp(e.shortage || 0, 0, 0.6)) + (e.consImpR || 0)) / 22, serv: o('social') / 10 }, k = 189 / Math.max(1, pop), r = {};
    i = Math.min(2, Math.floor(lv)); f = lv - i;
    ['hous', 'goods', 'serv'].forEach(function (x) { r[x] = now[x] * k / (1 + t[x] * lv); sum += (S.QW[x][i] + (S.QW[x][i + 1] - S.QW[x][i]) * f) * CW.clamp((r[x] - 1) * t.qualK, -1, 1); });
    // Eksi taraf gelişmişlik kazancının (gain) altında kalır: gelişmek tek başına memnuniyeti düşürmez; karşılanan beklentinin ödülü çok daha büyüktür
    return { r: r, raw: { hous: now.hous * k }, v: Math.max(sum * t.qualMax / 3, -t.qualMin) * lv };
  };
  // Beklenti farkının memnuniyete etkisi: kopma noktasından sonra azalan getiri
  S.gapTerm = function (x) { var t = T(); return x <= t.lsKnee ? x : t.lsKnee + (x - t.lsKnee) * t.lsSoft; };
  // ---------- V0.11.3: çalışma isteği. Uzun süren refah ya da hoşnutsuzluk üretime, bilime ve devletin tabanına yansır; devlet kontrolü bunun yerini tutmaz ----------
  // s.moral −1..1: memnuniyet 45–55 arasında 0 (küçük dalgalanma etkilemez); yaklaşık üç yılda birikir ya da söner. Rastgelelik yok.
  var M = function () { return CW.TUNE.moral; };
  S.moralTarget = function (sat) { var x = sat - M().mid; x = Math.abs(x) <= M().calm ? 0 : x - (x > 0 ? 1 : -1) * M().calm; return CW.clamp(x / (x > 0 ? M().up : M().down), -1, 1); };
  S.moralMonth = function (s) { var v = s.moral || 0, d = S.moralTarget(s.satisfaction) - v; s.moral = CW.round(v + CW.clamp(d, -1 / M().months, 1 / M().months), 4); };
  S.moralFx = function (s, v) { var m = v === undefined ? s.moral || 0 : v; return { prod: m * (m > 0 ? M().prodUp : M().prodDown), tfp: m * M().tfp, sci: m * M().sci, ctl: Math.min(0, m) * M().ctl }; };
  S.moralView = function (s) {
    var f = S.moralFx(s), t = S.moralTarget(s.satisfaction), v = s.moral || 0, g = S.moralFx(s, t), n = Math.ceil(Math.abs(t - v) * M().months - 0.05);
    return { v: v, f: f, to: g, months: n, name: v > 0.5 ? 'yüksek' : v > 0.1 ? 'iyi' : v >= -0.1 ? 'olağan' : v > -0.5 ? 'düşük' : 'çok düşük' };
  };
  // Raf eksiğinin en büyük sebebi: para fazlası, gıda, enerji, çeşit ya da metal
  S.SHORT = {
    money: ['short', 'dolu raflar', 'Halkın elinde para var ama alacak mal yok'],
    food: ['food', 'daha çok gıda', 'Rafların asıl eksiği gıda'],
    goods: ['short', 'dolu raflar', 'Enerji yetmediği için fabrikalar az mal üretiyor'],
    variety: ['variety', 'daha çeşitli ve kaliteli mal', 'Çeşit ve kalite eksik: sabit fiyat ve merkezî plan rafları tam doldurmuyor'],
    metal: ['short', 'elektronik ve ev aleti', 'Metal eksiği elektronik ve ev aletlerini azaltıyor']
  };
  S.shortWhy = function (e) {
    var P = e.shortParts || { money: 1 }, k = Object.keys(S.SHORT).sort(function (a, b) { return (P[b] || 0) - (P[a] || 0); })[0], w = S.SHORT[k], q = (e.shortage - (P.variety || 0) - (P.metal || 0)) >= 0.03;
    return [w[0], w[1], w[2] + ' (raflar %' + CW.fmt(Math.floor(CW.clamp(1 - e.shortage, 0, 1) * 100)) + ' dolu' + (q ? '' : ', kuyruk yok') + ').'];
  };
  // "Halk şu an ne istiyor" — tek satır. k: konu, t: metin, ok: her şey karşılanıyorsa true
  S.want = function (s) {
    var e = s.econ, lv = S.level(s), Q = S.quality(s, lv).r, L = s.laws, c = [];
    if (e.foodBal < 0.98) c.push([e.foodBal - 0.35, 'food', 'daha çok gıda', 'Tarım üretimi ihtiyacın ' + CW.ek('%' + CW.fmt(e.foodBal * 100), 'si') + ' kadar.']);
    var sw = e.shortage > 0.1 ? S.shortWhy(e) : null; if (sw && !(sw[0] === 'food' && c.length)) c.push([0.95 - e.shortage].concat(sw));
    if ((e.inflAvg || 0) > CW.TUNE.infl.satKnee) c.push([0.95 - e.inflAvg * 2, 'infl', 'fiyatların durmasını', 'Hayat pahalılığı yılda %' + CW.fmt(e.inflAvg * 100) + '.']);
    if (lv >= 0.5) ['hous', 'goods', 'serv'].forEach(function (k) { if (Q[k] < 1) c.push([Q[k], k, { hous: 'daha iyi konut', goods: 'daha çok ve iyi tüketim malı', serv: 'daha iyi sağlık ve eğitim hizmeti' }[k], 'Şu an beklentinin ' + CW.ek('%' + CW.fmt(Q[k] * 100), 'si') + ' karşılanıyor.']); });
    if (lv >= 2 && L.rights + L.participation === 0) c.push([0.93, 'free', 'daha çok kişisel hak ve katılım', 'Eğitimli kuşak söz istiyor.']);
    if (e.ls < e.expect) c.push([0.9 - (1 - e.ls / e.expect), 'ls', 'geçimin düzelmesini', 'Yaşam standardı beklentinin altında.']);
    c.sort(function (a, b) { return a[0] - b[0]; });
    return c.length ? { ok: false, k: c[0][1], t: c[0][2], why: c[0][3], more: c.slice(1, 3).map(function (x) { return x[2]; }) } : { ok: true, k: null, t: 'bugünkü düzenin sürmesini', why: 'Konut, mal ve hizmet beklentileri karşılanıyor.', more: [] };
  };
  // Memnuniyet kalemlerine uygula (Politics.repSatParts içinden)
  var memo = { lv: -1, w: null }; // aynı ayda bütün cumhuriyetler aynı ağırlıkları kullanır (yalnızca hız)
  S.apply = function (s, parts, lv) { if (memo.lv !== lv) { memo.w = {}; Object.keys(S.W).forEach(function (k) { memo.w[k] = S.weight(lv, k); }); memo.lv = lv; } var mw = memo.w; for (var i = 0; i < parts.length; i++) { var p = parts[i], w = mw[p[2]]; if (w !== undefined && w !== 1 && p[1]) p[1] *= w; } parts.push(['Gelişmişliğin kazanımları', T().gain * lv, 'devel']); return parts; };
  S.month = function (s) {
    if (!s.soc) s.soc = { edu: 0, top: S.stage(s) };
    s.soc.edu = CW.round(Math.min(3, s.soc.edu + s.econ.policy.social / 0.06 / 120), 5); // başlangıç politikasıyla on yılda 1
    var g = S.stage(s); if (g <= s.soc.top) return; s.soc.top = g; s.soc.since = s.t;
    CW.hist(s, 'Sovyet toplumu yeni bir aşamaya girdi: ' + S.STAGES[g].name.toLocaleLowerCase('tr') + '.', 2, 'politics');
    CW.note(s, 'politics', 'Toplum değişiyor: ' + S.STAGES[g].name, S.STAGES[g].txt + ' Bundan sonra memnuniyette ağırlığı artanlar: ' + S.STAGES[g].want + '. Bu beklentiler karşılandığında kazandırdıkları da büyür.', 'politics', true);
  };
  // Oyuncunun gördüğü: aşama, sonraki aşamaya yol ve şu anki beklentilerin karşılanma durumu
  S.view = function (s) {
    var lv = S.level(s), g = S.stage(s), L = s.laws, e = s.econ, P = e.policy, c = [];
    var add = function (t, ok) { c.push({ t: t, ok: ok }); };
    if (g === 0) { add('Gıda yeterli', e.foodBal >= 0.98); add('Gıda fiyat desteği', P.foodSub >= 1); }
    if (g <= 1) { add('Raflar dolu (kıtlık 15 altında)', e.shortage < 0.15); if (g === 1) add('Ücretler dondurulmamış', P.wages >= 0); }
    if (g >= 2) { add('Eğitim ve sağlık payı en az %7', P.social >= 0.07); add('Güvenlik aygıtı sınırlandırılmış', L.security >= 2); }
    if (g === 2) add('Kişisel haklar genişletilmiş', L.rights >= 1);
    if (g === 3) add('Siyasi katılım genişletilmiş', L.participation >= 1);
    var up = Object.keys(S.W).filter(function (k) { return S.weight(lv, k) >= 1.08; }), dn = Object.keys(S.W).filter(function (k) { return S.weight(lv, k) <= 0.92; });
    return { lv: lv, g: g, st: S.STAGES[g], next: g < 3 ? S.STAGES[g + 1] : null, pct: g < 3 ? Math.round((lv - g) * 100) : 100, wants: c, up: up, dn: dn };
  };
})();
