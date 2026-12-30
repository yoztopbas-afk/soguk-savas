// V0.3: "Karar vermeden önce gör" — ekonomi taslakları ve canlı etki önizlemesi.
// Kaydırıcılar gerçek politikayı değiştirmez; bir taslak tutar. Önizleme CW.Forecast ile durumun kopyası üzerinde hesaplanır.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc;
  var $ = function (id) { return document.getElementById(id); };
  U.ecoDraft = null;

  var gdpShare = function (s) { var g = s.econ.gdp * s.econ.P; return function (v) { return CW.pct(v, 1) + ' (' + CW.fmt(v * g, 1) + ' mlr ₽)'; }; };
  U.POL = {
    invest: { l: 'Devlet yatırımı (GSYH payı)', min: 0.05, max: 0.32, step: 0.005, f: 'g', hint: 'Sermaye birikimi ve büyüme; bütçe açığı ve kıtlık baskısı' },
    defense: { l: 'Savunma', min: 0.03, max: 0.30, step: 0.005, f: 'g', hint: 'Ordunun desteği ve askerî güç; tüketim ve büyümeden kaynak çeker' },
    social: { l: 'Eğitim, sağlık ve emeklilik', min: 0.03, max: 0.16, step: 0.005, f: 'g', hint: 'Yaşam standardı ve memnuniyet' },
    science: { l: 'Bilim', min: 0.003, max: 0.05, step: 0.001, f: 'g', hint: 'Uzun vadeli verimlilik ve projeler' },
    culture: { l: 'Kültür ve propaganda', min: 0, max: 0.01, step: 0.0005, f: 'g', hint: 'Dünyadaki çekicilik ve iç moral' },
    intel: { l: 'İstihbarat', min: 0.001, max: 0.02, step: 0.0005, f: 'g', hint: 'Devlet kontrolü ve güvenlik aygıtının desteği' },
    emission: { l: 'Açığın para basılarak finanse edilen payı', min: 0, max: 1, step: 0.05, f: 'p0', hint: 'Yüksekse kıtlık ve fiyat baskısı; düşükse borç ve faiz' },
    rate: { l: 'Devlet Bankası faiz oranı', min: 0.005, max: 0.2, step: 0.005, f: 'p1', hint: 'Yüksek faiz parayı emer ama borç maliyetini artırır' }
  };
  U.SEL = {
    foodSub: { l: 'Gıda fiyat desteği', o: [[0, 'Yok (piyasa fiyatı)'], [1, 'Standart'], [2, 'Yüksek']] },
    wages: { l: 'Ücret politikası', o: [[-1, 'Ücretleri dondur'], [0, 'Verimlilikle uyumlu'], [1, 'Ücret artışı']] },
    consumerImports: { l: 'Tüketim malı ithalatı (döviz)', o: [[0, 'Yok'], [1, 'Sınırlı'], [2, 'Orta'], [3, 'Yüksek']] }
  };
  var CHK = { grainAuto: 'Otomatik tahıl ithalatı', techImports: 'Batı teknolojisi ithalatı' };
  var fmtPol = function (s, k, v) {
    var m = U.POL[k]; if (m) return m.f === 'g' ? gdpShare(s)(v) : CW.pct(v, m.f === 'p0' ? 0 : 1);
    if (U.SEL[k]) { var o = U.SEL[k].o.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; }
    return v ? 'açık' : 'kapalı';
  };
  U.draftPolicy = function (s) { var o = CW.deep(s.econ.policy); if (U.ecoDraft) Object.keys(U.ecoDraft.policy).forEach(function (k) { o[k] = U.ecoDraft.policy[k]; }); return o; };
  U.dSlider = function (s, k, v) {
    var m = U.POL[k], cur = s.econ.policy[k], chg = Math.abs(v - cur) > 1e-9;
    return '<label class="f" title="' + E(m.hint) + '">' + m.l + ': <b id="pv_' + k + '">' + fmtPol(s, k, v) + '</b> <span class="chg" id="pc_' + k + '"' + (chg ? '' : ' hidden') + '>şu an ' + fmtPol(s, k, cur) + '</span></label><input type="range" data-c="polD" data-k="' + k + '" min="' + m.min + '" max="' + m.max + '" step="' + m.step + '" value="' + v + '"><div class="hint">' + E(m.hint) + '</div>';
  };
  U.dSelect = function (s, k, v) {
    var m = U.SEL[k];
    return '<label class="f">' + m.l + (v !== s.econ.policy[k] ? ' <span class="chg">şu an ' + fmtPol(s, k, s.econ.policy[k]) + '</span>' : '') + '</label><select data-c="polD" data-k="' + k + '">' + m.o.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
  };

  // ---- Tahmin gösterimi (her yerde aynı) ----
  var SIG = { growth: 0, growth3: 0, sat: 0, sat3: 0.5, bal: 0, short: 0.01, infl: 0.003, food: 0.004, res: 0.2, ls: 0.05 };
  U.fcRows = function (fc) { return CW.Forecast.lines(fc).filter(function (l) { return l.k === 'growth' || l.k === 'sat' || l.k === 'bal' || l.k === 'growth3' || Math.abs(l.d) >= SIG[l.k]; }); };
  var cls = function (d, eps) { return Math.abs(d) < (eps || 0.0005) ? '' : d > 0 ? 'pos' : 'neg'; };
  U.fcBlock = function (fc) {
    if (!fc) return '';
    if (fc.fail) return '<div class="card bad small">Bu karar şu an uygulanamaz: ' + E(fc.fail) + '</div>';
    var rows = U.fcRows(fc).map(function (l) { return '<tr><td>' + l.label + '</td><td class="r ' + cls(l.d, l.k === 'sat' ? 0.3 : l.k === 'bal' ? 0.05 : 0.0005) + '">' + E(l.txt) + '</td></tr>'; });
    if (Math.abs(fc.imm.sat) >= 0.5) rows.unshift('<tr><td>Halk memnuniyeti (hemen)</td><td class="r ' + cls(fc.imm.sat) + '">' + CW.sgn(fc.imm.sat, 1) + '</td></tr>');
    if (Math.abs(fc.imm.res) >= 1) rows.unshift('<tr><td>Döviz rezervi (hemen)</td><td class="r ' + cls(fc.imm.res) + '">' + CW.sgn(fc.imm.res, 0) + ' mn $</td></tr>');
    var fx = CW.Forecast.factions(fc);
    var fh = fx.length ? '<div class="who"><b>Siyasi tepki:</b> ' + fx.slice(0, 4).map(function (x) { return '<span class="' + (x.d > 0 ? 'pos' : 'neg') + '">' + E(x.name) + ' ' + CW.sgn(x.d, 0) + (x.why ? ' <span class="muted">(' + E(x.why.toLocaleLowerCase('tr')) + ')</span>' : '') + '</span>'; }).join(' · ') + (Math.abs(fx.party) >= 0.3 ? ' — Merkez Komitesi desteği ≈ <span class="' + (fx.party > 0 ? 'pos' : 'neg') + '">' + CW.sgn(fx.party, 1) + '</span>' : '') + '</div>' : '';
    return '<table class="fc">' + rows.join('') + '</table>' + fh;
  };
  U.fcShort = function (fc) {
    if (!fc || fc.fail) return '';
    var L = CW.Forecast.lines(fc), by = {}; L.forEach(function (l) { by[l.k] = l; }); var g = by.growth, st = by.sat, b = by.bal, parts = [];
    parts.push('<span class="' + cls(g.d) + '">büyüme ' + (Math.abs(g.d) < 0.0005 ? 'değişmez' : (g.d > 0 ? '+' : '−') + CW.fmt(Math.abs(g.d * 100), 1) + ' puan') + '</span>');
    var ds = st.d;
    parts.push('<span class="' + cls(ds, 0.3) + '">memnuniyet ' + (Math.abs(ds) < 0.3 ? 'değişmez' : CW.sgn(ds, 1)) + '</span>');
    if (Math.abs(fc.imm.sat) >= 0.5) parts.push('<span class="' + cls(fc.imm.sat) + '">hemen ' + CW.sgn(fc.imm.sat, 0) + ' memnuniyet</span>');
    if (Math.abs(b.d) >= 0.05) parts.push('<span class="' + cls(b.d) + '">bütçe ' + CW.sgn(b.d, 1) + ' mlr ₽/yıl</span>');
    if (Math.abs(fc.imm.res) >= 1) parts.push('<span class="' + cls(fc.imm.res) + '">döviz ' + CW.sgn(fc.imm.res, 0) + ' mn $</span>');
    var sh = by.short; if (Math.abs(sh.d) >= 0.02) parts.push('<span class="' + cls(sh.d) + '">kıtlık ' + (sh.d > 0 ? 'azalır' : 'artar') + '</span>');
    var nf = by.infl; if (Math.abs(nf.d) >= 0.005) parts.push('<span class="' + cls(nf.d) + '">enflasyon ' + (nf.d > 0 ? 'düşer' : 'yükselir') + '</span>');
    var fd = by.food; if (Math.abs(fd.d) >= 0.004) parts.push('<span class="' + cls(fd.d) + '">gıda ' + (fd.d > 0 ? 'artar' : 'azalır') + '</span>');
    var g3 = by.growth3, s3 = by.sat3, late = [];
    if (Math.abs(g3.d) >= 0.0005 && Math.abs(g3.d - g.d) >= 0.0005) late.push('<span class="' + cls(g3.d) + '">ortalama büyüme ' + (g3.d > 0 ? '+' : '−') + CW.fmt(Math.abs(g3.d * 100), 1) + ' puan</span>');
    if (Math.abs(s3.d) >= 0.5 && Math.abs(s3.d - st.d) >= 0.5) late.push('<span class="' + cls(s3.d, 0.3) + '">memnuniyet ' + CW.sgn(s3.d, 1) + '</span>');
    var fx = CW.Forecast.factions(fc); if (Math.abs(fx.party) >= 0.3) parts.push('<span class="' + cls(fx.party) + '">parti desteği ' + CW.sgn(fx.party, 1) + '</span>');
    return '<div class="fcs"><b>Tahmini etki (1 yıl):</b> ' + parts.join(' · ') + (late.length ? '<br><b>3 yıl sonra:</b> ' + late.join(' · ') : '') + '</div>';
  };
  U.fcNote = '<div class="muted small">Tahmin: ekonomi ve halk memnuniyeti 36 ay ileri hesaplanır; hasat, savaşlar ve dünya olayları sabit varsayılır.</div>';

  // ---- Taslak önizlemesi ----
  U.draftChanges = function (s) {
    var d = U.ecoDraft, out = []; if (!d) return out;
    Object.keys(d.policy).forEach(function (k) { out.push((U.POL[k] ? U.POL[k].l : U.SEL[k] ? U.SEL[k].l : CHK[k]) + ': ' + fmtPol(s, k, s.econ.policy[k]) + ' → ' + fmtPol(s, k, d.policy[k])); });
    if (d.inv) { var tot = CW.sum(CW.SECTORS, function (k) { return d.inv[k]; }) || 1; CW.SECTORS.forEach(function (k) { var nv = d.inv[k] / tot, ov = s.econ.inv[k]; if (Math.abs(nv - ov) > 0.002) out.push('Yatırım payı — ' + CW.SECTOR_NAMES[k] + ': %' + CW.fmt(ov * 100, 1) + ' → %' + CW.fmt(nv * 100, 1)); }); }
    return out;
  };
  // V0.10: sert savunma kesintisini Prezidyum'da kim karşılar (Conseq.defense ile aynı eşik)
  var defLine = function (s) {
    var v = U.ecoDraft.policy.defense, ref = Math.max(s.flags.defRef === undefined ? s.econ.policy.defense : s.flags.defRef, 0); if (v === undefined || !CW.Alliance || ref - v < CW.TUNE.conseq.milCut - 1e-9) return '';
    var S = CW.Alliance.stance(s, 'milCut'); return S && S.against ? '<div class="small neg">Prezidyum\'da: ' + E(S.against) + ' bu kesintiye karşı çıkacak ve hatırlayacak.</div>' : '';
  };
  U.previewHTML = function (s) { return previewBody(s); }; // savunma riski kaydırıcının altında (U.protLine)
  var previewBody = function (s) {
    var ch = U.draftChanges(s);
    if (!ch.length) {
      var b = CW.Forecast.baseline(s), y1 = b[12], y3 = b[CW.Forecast.MONTHS];
      return '<div class="ph">Önizleme</div><div class="small">Mevcut politikayla 1 yıl sonra: büyüme <b>' + CW.pct(y1.growth) + '</b>, halk memnuniyeti <b>' + CW.fmt(y1.sat) + '</b> (şu an ' + CW.fmt(s.satisfaction) + '), kıtlık endeksi ' + CW.fmt(y1.shortage * 100) + '; 3 yıllık ortalama büyüme ' + CW.pct(y3.avg) + '.</div><div class="muted small">Bir kaydırıcıyı oynatın ya da bir seçimi değiştirin: etkisi burada görünür.</div>';
    }
    var fc = CW.Forecast.policy(s, { policy: U.ecoDraft.policy, inv: U.ecoDraft.inv });
    return '<div class="ph">Taslak — henüz uygulanmadı</div><ul class="small chl">' + ch.map(function (c) { return '<li>' + E(c) + '</li>'; }).join('') + '</ul>' + defLine(s) + U.fcBlock(fc) + U.fcNote +
      '<div class="row" style="margin-top:6px"><button class="btn sm" data-a="draftApply">Uygula</button><button class="btn sm sec" data-a="draftCancel">Vazgeç</button></div>';
  };
  var timer = null;
  U.previewSoon = function () {
    clearTimeout(timer);
    timer = setTimeout(function () { var el = $('ecoPrev'); if (el && U.s) { el.innerHTML = U.previewHTML(U.s); } var pr = $('protNow'); if (pr && U.s) pr.innerHTML = U.protLine(U.s); }, 110);
  };
  H.polD = function (el) {
    var s = U.s, k = el.dataset.k, v = el.type === 'checkbox' ? el.checked : +el.value;
    if (!U.ecoDraft) U.ecoDraft = { policy: {}, inv: null };
    var cur = s.econ.policy[k];
    if (typeof cur === 'number' ? Math.abs(cur - v) < 1e-9 : cur === v) delete U.ecoDraft.policy[k]; else U.ecoDraft.policy[k] = v;
    var lb = $('pv_' + k); if (lb) lb.textContent = fmtPol(s, k, v);
    var pc = $('pc_' + k); if (pc) { pc.hidden = !(k in U.ecoDraft.policy); pc.textContent = 'şu an ' + fmtPol(s, k, cur); }
    if (!Object.keys(U.ecoDraft.policy).length && !U.ecoDraft.inv) U.ecoDraft = null;
    U.previewSoon();
  };
  H.invD = function () {
    var s = U.s, inv = {}, same = true;
    document.querySelectorAll('[data-c=invD]').forEach(function (x) { inv[x.dataset.k] = +x.value; var lb = $('pv_inv_' + x.dataset.k); if (lb) lb.textContent = '%' + CW.fmt(+x.value, 1); });
    var tot = CW.sum(CW.SECTORS, function (k) { return inv[k]; }) || 1;
    CW.SECTORS.forEach(function (k) { if (Math.abs(inv[k] / tot - s.econ.inv[k]) > 0.002) same = false; });
    if (!U.ecoDraft) U.ecoDraft = { policy: {}, inv: null };
    U.ecoDraft.inv = same ? null : inv;
    if (!Object.keys(U.ecoDraft.policy).length && !U.ecoDraft.inv) U.ecoDraft = null;
    U.previewSoon();
  };
  // V0.10: gider satırından ayarına geçiş. sel: hedef sayfadaki denetim; tab: ekonomi sekmesi; open: başka ekran.
  // Listede olmayan kalemin (fazla gelir programı) oyuncu ayarı yoktur; satırı tıklanmaz.
  var pol = function (k) { return { sel: '[data-c=polD][data-k=' + k + ']', tip: 'Bu gideri belirleyen ayara git' }; }, reps = { open: 'republics', tip: 'Cumhuriyetler ekranını aç' };
  U.BUDGO = {
    invest: pol('invest'), defense: pol('defense'), social: pol('social'), science: pol('science'), culture: pol('culture'), intel: pol('intel'), subsidy: pol('foodSub'),
    allies: { open: 'diplomacy', key: 'dip', tab: 'treaties', tip: 'Yardım maddeleri olan anlaşmaları aç' }, interest: { open: 'economy', key: 'eco', tab: 'debt', tip: 'Borç ve döviz sekmesini aç' },
    programs: { open: 'economy', key: 'eco', tab: 'prog', tip: 'Süren programları aç' }, admin: { open: 'republics', tip: 'Bölgesel yatırımlar için Cumhuriyetler ekranını aç' },
    repTransfer: reps, repSec: reps, unionAdmin: reps, insurgency: reps, jamming: { open: 'culture', sel: '[data-c=jam]', tip: 'Radyo karıştırma ayarına git' }
  };
  U.budRow = function (k, name) {
    var g = U.BUDGO[k]; if (!g) return '<tr><td>' + name + '</td>';
    return '<tr class="click" data-a="budGo" data-v="' + k + '" title="' + E(g.tip) + '"><td><button type="button" class="golnk">' + name + '</button></td>';
  };
  // Denetimi görünür yapar, kısa süre işaretler ve klavye odağını ona verir
  U.showControl = function (sel) {
    var el = $('pbody').querySelector(sel); if (!el) return false;
    var lb = el.closest('label') || el.previousElementSibling, m = [el, lb].filter(Boolean);
    el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true });
    m.forEach(function (x) { x.classList.add('ctlhit'); }); setTimeout(function () { m.forEach(function (x) { x.classList.remove('ctlhit'); }); }, 2500);
    return true;
  };
  H.budGo = function (el) {
    var g = U.BUDGO[el.dataset.v]; if (!g) return;
    if (g.tab) U.tab[g.key] = g.tab;
    if (g.open) { U.open(g.open); $('pbody').scrollTop = 0; }
    if (g.sel) U.showControl(g.sel);
  };
  H.draftApply = function () {
    var s = U.s, d = U.ecoDraft; if (!d) return;
    var n = U.draftChanges(s).length, bad = null;
    Object.keys(d.policy).forEach(function (k) { var r = CW.Economy.setPolicy(s, k, d.policy[k]); if (!r.ok) bad = r; });
    if (d.inv) { var r2 = CW.Economy.setShares(s, d.inv); if (!r2.ok) bad = r2; }
    U.ecoDraft = null; CW.Forecast.reset();
    U.res(bad || CW.ok(n + ' ekonomi kararı uygulandı'));
  };
  H.draftCancel = function () { U.ecoDraft = null; U.render(); };
  document.addEventListener('input', function (e) { var el = e.target, a = el.dataset && el.dataset.c; if ((a === 'polD' || a === 'invD') && U.H[a]) U.H[a](el, e); });
  U.hook('setState', function () { U.ecoDraft = null; CW.Forecast.reset(); });
})();
// ================= HALK VE MEMNUNİYET (V0.3) =================
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, P = U.P;
  var HOW = {
    devel: 'Şehirleşen ve eğitimli bir toplumda yaşamanın getirisi; gelişme aşamasıyla büyür.',
    ls: 'Yaşam standardı (tüketim, konut, gıda) halkın beklentisinin üzerine çıkarsa artar; fark büyüdükçe etkisi yavaşlar. Beklenti de zamanla yükselir.',
    qual: 'Refah arttıkça halk konutun, tüketim malının ve hizmetin kalitesine bakar. Konut ve tüketim yatırımı ile eğitim-sağlık payı yükseltir; karşılanan beklentinin ödülü kalıcıdır.',
    short: 'Halkın elindeki para mal arzını aşınca kuyruk oluşur: para basımını kısmak, tahvil, tüketim malı yatırımı ve ithalat azaltır.',
    food: 'Tarım yatırımı, alım fiyatları reformu, tahıl ithalatı.',
    infl: 'Son 12 ayın ortalama enflasyonu %5\'i aşınca başlar: para basımını kısmak, faizi artırmak, bütçe açığını kapatmak ve tüketim malı üretimi düşürür.',
    social: 'Bütçede eğitim, sağlık ve emeklilik payı (başlangıç %6).',
    foodsub: 'Gıda fiyat desteği: Yok −4, Standart 0, Yüksek +3. Bütçeye yük.',
    wages: 'Ücret artışı +2 (para arzını büyütür), dondurma −3.',
    free: 'Basın, hak ve katılım yasaları (İç siyaset → Yasalar). Sertlik yanlıları karşı çıkar.',
    sec: 'Güvenlik yasası: baskı azaldıkça halk rahatlar, devlet kontrolü düşer.',
    rel: 'Din politikası yasası. Müslüman ve Katolik bölgelerde daha etkili.',
    wealth: 'Zengin bölgeler daha memnun, yoksullar daha az. Bölgesel yatırımla dengelenir.',
    inv: 'Cumhuriyet ekranından bölgesel yatırım programı.',
    nat: 'Rusya dışındaki cumhuriyetlerde ulusal hareket; federal yasa ve özerklik azaltır.',
    war: 'Son aylardaki savaş kayıpları. Savaştan çekilmek ya da desteği azaltmak etkisini bitirir.',
    buzz: 'Uzay başarıları, festivaller, spor zaferleri geçici moral verir.',
    shock: 'Son kararların ve olayların geçici etkisi (aylar içinde söner).',
    dissent: 'Eğitim ve refah arttıkça aydınlar ve gençlik daha fazla özgürlük ister. Sansür ve güvenlik aygıtı görünür muhalefeti bastırır ama hoşnutsuzluğu yok etmez; basın ve katılım reformları ile kültürel değişim rahatlatır.',
    join: 'Birliğe katılım biçimi: gönüllü katılım ilk yıllarda heyecan, ilhak uzun süre öfke bırakır.',
    base: 'Değişmeyen başlangıç düzeyi.'
  };
  var LEVERS = function (s) {
    var P0 = s.econ.policy, L = [];
    L.push({ id: 'social', n: 'Eğitim, sağlık ve emekliliğe +1 puan', pol: { social: Math.min(0.16, P0.social + 0.01) } });
    if (P0.foodSub < 2) L.push({ id: 'foodSub', n: 'Gıda fiyat desteğini artır', pol: { foodSub: P0.foodSub + 1 } });
    if (P0.wages < 1) L.push({ id: 'wages', n: 'Ücretleri artır', pol: { wages: P0.wages + 1 } });
    L.push({ id: 'consumer_push', n: 'Yatırımda tüketim mallarına öncelik', opt: 'consumer_push' });
    if (P0.consumerImports < 3) L.push({ id: 'cimp', n: 'Tüketim malı ithalatını artır', pol: { consumerImports: P0.consumerImports + 1 } });
    if (P0.defense > 0.05) L.push({ id: 'def', n: 'Savunmayı 2 puan azalt, açığı küçült', pol: { defense: Math.max(0.03, P0.defense - 0.02) } });
    if (s.econ.shortage > 0.08 || (s.econ.inflAvg || 0) > CW.TUNE.infl.satKnee) L.push({ id: 'tighten', n: 'Para basımını kıs, faizi artır', opt: 'tighten' });
    return L;
  };
  // V0.10: toplumun gelişme aşaması (sim/society.js)
  var KEYS = { food: 'gıda', foodsub: 'gıda fiyat desteği', 'short': 'tüketim malı', wages: 'ücret', social: 'eğitim ve sağlık', free: 'basın, haklar ve katılım', sec: 'güvenlik baskısı', progress: 'gözle görülür ilerleme' };
  // V0.10.2: "Halk şu an ne istiyor" — tek satır
  U.wantLine = function (s) { if (!CW.Society) return ''; var w = CW.Society.want(s); return '<div class="small"><b>Halk şu an ne istiyor?</b> <span class="' + (w.ok ? 'pos' : 'neg') + '">' + E(w.t.charAt(0).toLocaleUpperCase('tr') + w.t.slice(1)) + '.</span> ' + E(w.why) + (w.more.length ? ' <span class="muted">Sonra: ' + E(w.more.join(', ')) + '.</span>' : '') + '</div>'; };
  U.societyBlock = function (s) {
    if (!CW.Society) return ''; var V = CW.Society.view(s), nm = function (a) { return a.map(function (k) { return KEYS[k]; }).join(', '); };
    return U.wantLine(s) + '<h3>Toplumun aşaması: ' + E(V.st.name) + '</h3><div class="small">' + E(V.st.txt) + '</div>' + (V.next ? '<div class="small">Sonraki aşama: <b>' + E(V.next.name) + '</b> ' + U.bar(V.pct, 100) + ' <span class="muted">Yaşam standardı ve eğitim yükseldikçe ilerler; takvime bağlı değildir.</span></div>' : '') +
      '<div class="small">' + V.wants.map(function (w) { return '<span class="' + (w.ok ? 'pos' : 'neg') + '">' + (w.ok ? '✓ ' : '– ') + E(w.t) + '</span>'; }).join(' · ') + '</div><div class="muted small">' + (V.up.length ? 'Ağırlığı artan konular: ' + nm(V.up) + '. ' : '') + (V.dn.length ? 'Ağırlığı azalan: ' + nm(V.dn) + '.' : '') + '</div>';
  };
  // V0.11.3: çalışma isteği — refahın ya da hoşnutsuzluğun ekonomiye yansıması, tek satır
  U.moralLine = function (s) {
    var V = CW.Society.moralView(s), p = function (x) { return (x < 0 ? '−' : '+') + '%' + CW.fmt(Math.abs(x) * 100, 1); };
    return '<li>Çalışma isteği <b>' + V.name + '</b>: üretim ' + p(V.f.prod) + ', bilim ' + p(V.f.sci) + (V.f.ctl < -0.05 ? ', devlet kontrolü ' + CW.sgn(V.f.ctl, 1) : '') + '.' + (V.months > 1 ? ' Memnuniyet böyle kalırsa ' + V.months + ' ayda üretim ' + p(V.to.prod) + ', bilim ' + p(V.to.sci) + ' olur.' : '') + ' <span class="muted">Kontrol protestoyu önler ama çalışma isteği vermez.</span></li>';
  };
  P.people = function (s) {
    var B = CW.Politics.satBreakdown(s), base = CW.Forecast.baseline(s), y1 = base[12], h = '';
    var dir = B.target - B.now;
    h += '<div class="state ' + (s.satisfaction < 35 ? 'bad' : s.satisfaction < 50 ? 'mixed' : 'good') + '"><div style="flex:1"><div class="sh">Halk memnuniyeti ' + CW.fmt(s.satisfaction) + '</div><ul>' +
      '<li>Bugünkü koşullar memnuniyeti <b>' + CW.fmt(B.target) + '</b> düzeyine doğru ' + (Math.abs(dir) < 1 ? 'sabit tutuyor' : dir > 0 ? 'yükseltiyor' : 'düşürüyor') + ' (her ay farkın ~%12\'si kapanır).</li>' +
      '<li>Mevcut politikayla 1 yıl sonra tahmin: <b>' + CW.fmt(y1.sat) + '</b>.</li>' +
      '<li>Protesto düzeyi ' + CW.fmt(s.unrest) + ', devlet kontrolü ' + CW.fmt(s.control) + '. Baskı protestoyu azaltır ama memnuniyeti artırmaz.</li>' + U.moralLine(s) + '</ul></div></div>';
    if (CW.Living) h += '<h3>Yaşam standardı</h3><table class="small">' + CW.Living.view(s).map(function (x) { return '<tr><td style="width:34%"><b>' + E(x.name) + '</b></td><td>' + U.bar(x.v, 100) + '<span class="' + (x.up === null ? 'muted' : x.up ? 'pos' : 'neg') + '">' + E(x.why) + '</span></td><td class="r">' + x.v + '/100</td></tr>'; }).join('') + '</table>'; // V0.12.1: yalnız okunur
    h += U.societyBlock(s);
    h += '<h3>Memnuniyeti ne belirliyor</h3><table class="fc">' + B.parts.filter(function (x) { return x[2] === 'base' || Math.abs(x[1]) >= 0.05; }).sort(function (a, b) { return a[2] === 'base' ? -1 : b[2] === 'base' ? 1 : Math.abs(b[1]) - Math.abs(a[1]); }).map(function (x) {
      return '<tr title="' + E(HOW[x[2]] || '') + '"><td>' + E(x[0]) + '<div class="hint" style="margin:0">' + E(HOW[x[2]] || '') + '</div></td><td class="r ' + (x[2] === 'base' ? '' : x[1] >= 0 ? 'pos' : 'neg') + '" style="white-space:nowrap">' + (x[2] === 'base' ? CW.fmt(x[1]) : CW.sgn(x[1], 1)) + '</td></tr>';
    }).join('') + '<tr><th>Hedef (nüfus ağırlıklı)</th><th class="r">' + CW.fmt(B.target) + '</th></tr></table>';
    h += '<p class="muted small">Değişmeyen kalemler (sıfır olanlar) gizlendi: ' + B.parts.filter(function (x) { return x[2] !== 'base' && Math.abs(x[1]) < 0.05; }).map(function (x) { return x[0].toLocaleLowerCase('tr'); }).join(', ') + '.</p>';
    h += '<h3>Memnuniyeti artırmanın yolları</h3>' + U.fcNote;
    h += LEVERS(s).map(function (l) {
      var fc = l.pol ? CW.Forecast.policy(s, { policy: l.pol }) : CW.Forecast.option(s, l.opt);
      return '<div class="choice"><div class="ch"><b>' + E(l.n) + '</b>' + (l.pol ? U.btn('Bütçede önizle', 'leverDraft', { v: JSON.stringify(l.pol) }, null, 'sm sec') : U.btn('Uygula', 'ecoOpt', { v: l.opt }, fc && fc.fail, 'sm')) + '</div>' + U.fcShort(fc) + '</div>';
    }).join('');
    h += '<div class="muted small">Yasalar (basın, din, haklar, güvenlik) de memnuniyeti etkiler; bunlar Merkez Komitesi onayı ister: İç siyaset → Yasalar.</div>';
    var reps = Object.values(s.reps).filter(function (r) { return r.status === 'member'; }).sort(function (a, b) { return a.sat - b.sat; }).slice(0, 6);
    h += '<h3>En huzursuz bölgeler</h3><table>' + reps.map(function (r) { var t = CW.Politics.repSatTarget(s, r); return '<tr class="click" data-a="side" data-v="republic" data-id="' + r.id + '"><td>' + E(r.name) + '</td><td class="r ' + (r.sat < 35 ? 'neg' : '') + '">' + CW.fmt(r.sat) + '</td><td class="r muted">→ ' + CW.fmt(CW.clamp(t, 0, 100)) + '</td></tr>'; }).join('') + '</table>';
    return { title: 'Halk ve Memnuniyet', html: h };
  };
  H.leverDraft = function (el) {
    var pol = JSON.parse(el.dataset.v); U.ecoDraft = U.ecoDraft || { policy: {}, inv: null };
    Object.keys(pol).forEach(function (k) { U.ecoDraft.policy[k] = pol[k]; });
    U.tab.eco = 'bud'; U.open('economy');
  };
})();
// ================= YASA ÖNİZLEMESİ (V0.3) =================
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc;
  U.lawPreview = function (s, k, to) {
    var d = CW.DATA.laws[k], ls = CW.Politics.lawSupport(s, k, to), need = 0.45;
    var fac = Object.keys(ls.detail).map(function (f) { return { f: f, v: ls.detail[f], w: s.factions[f].str }; }).sort(function (a, b) { return b.w - a.w; });
    var h = '<div class="fcs" style="margin:4px 0 6px"><b>Merkez Komitesi:</b> destek %' + CW.fmt(ls.total * 100) + ' (en az %' + need * 100 + ' gerekli). ' +
      fac.map(function (x) { return '<span class="' + (x.v >= 0.55 ? 'pos' : x.v <= 0.45 ? 'neg' : '') + '">' + E(CW.DATA.factions[x.f].name) + ' %' + CW.fmt(x.v * 100) + '</span> <span class="muted">(ağırlık %' + CW.fmt(x.w * 100) + ')</span>'; }).join(' · ');
    if (ls.bloc && ls.bloc.by.length) h += '<br><b>İttifaklar:</b> ' + ls.bloc.by.map(function (b) { return '<span class="' + (b.v < 0 ? 'neg' : 'pos') + '">' + E(CW.Alliance.blocName(s, b)) + (b.v < 0 ? ' karşı' : ' destekliyor') + ' (' + CW.sgn(b.v * 100, 1) + ' puan)</span>'; }).join(' · ');
    if (ls.total < need) h += '<br><b>Ne yapılabilir:</b> karşı çıkan hiziplerin onayını artırın (atamalar, bütçe tercihleri), liderlik gücünüz 55\'i geçince dayatabilirsiniz ya da daha küçük bir adım deneyin.';
    var fc = CW.Forecast.compare(s, function (c) { c.pendingLaws.push({ law: k, to: to, left: d.months, total: d.months }); return CW.ok(); });
    return h + '</div>' + U.fcShort(fc).replace('(1 yıl)', '(yasa ' + d.months + ' ayda yürürlüğe girer; 1 yıl sonra)') + '<div class="fcs" style="margin-top:0"><b>3 yıl sonra:</b> ' + U.fcRows(fc).filter(function (l) { return l.k === 'growth3' || l.k === 'ls'; }).map(function (l) { return E(l.label) + ' ' + E(l.txt); }).join(' · ') + '</div>';
  };
  H.lawPrev = function (el) { U.lawPrev = U.lawPrev === el.dataset.v ? null : el.dataset.v; U.render(); };
})();
