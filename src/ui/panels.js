// Paneller (1): ekonomi, siyaset, cumhuriyetler, kurumlar, bildirimler, kararlar, haberler, güç dengesi, kayıt.
(function () {
  'use strict';
  var U = CW.UI, P = U.P, H = U.H, D = CW.DATA, E = CW.esc;
  var kpi = U.kpi = function (l, v, cls, title) { return '<div class="kpi"' + (title ? ' title="' + E(title) + '"' : '') + '><div class="l">' + l + '</div><div class="v ' + (cls || '') + '">' + v + '</div></div>'; };
  var bar = U.bar = function (v, max, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + CW.clamp(v / (max || 100) * 100, 0, 100) + '%"></i></div>'; };
  var whyList = U.whyList = function (arr, d) { return '<ul class="why">' + arr.filter(function (x) { return Math.abs(x[1]) >= 0.05; }).map(function (x) { return '<li><span>' + E(x[0]) + '</span><b class="' + (x[1] >= 0 ? 'pos' : 'neg') + '">' + CW.sgn(x[1], d === undefined ? 1 : d) + '</b></li>'; }).join('') + '</ul>'; };
  var btn = U.btn = function (label, a, data, dis, cls) { var at = ''; for (var k in (data || {})) at += ' data-' + k + '="' + E(data[k]) + '"'; return '<button class="btn ' + (cls || '') + '" data-a="' + a + '"' + at + (dis ? ' disabled title="' + E(dis) + '"' : '') + '>' + label + '</button>' + (dis && dis !== true ? '<span class="diswhy">' + E(dis) + '</span>' : ''); };
  // V0.12: planlama yasasının artısı ve bedeli, bugünkü ekonomiye göre
  U.planLaw = function (s, lv) { var v = CW.Economy.planView(s, lv); return '<div class="small">' + (v.up.length ? '<span class="pos">Artısı:</span> ' + E(v.up.join('; ')) + '. ' : '') + (v.down.length ? '<span class="neg">Bedeli:</span> ' + E(v.down.join('; ')) + '.' : '') + '</div>'; };
  // V0.12: son yılın büyümesi kalem kalem
  U.growthBlock = function (s) { var e = s.econ; if (e.history.length < 13) return ''; var w = CW.Growth.why(s); return '<h3>Son 12 ayda büyümeyi değiştirenler</h3>' + whyList(w.rows.map(function (x) { return [x[0], x[1] * 100]; }), 1) + '<div class="small">Toplam büyüme: <b class="' + (e.growth < 0 ? 'neg' : 'pos') + '">' + CW.pct(e.growth) + '</b>' + (w.law ? '. <span class="muted">Yasa değişikliğinin etkisi bir kez olur; bir yıl sonra bu listeden çıkar.</span>' : '') + '</div>'; };
  var spark = U.spark = function (s, key, mul, label) {
    var a = s.stats.slice(-120).map(function (x) { return (x[key] || 0) * (mul || 1); }); if (a.length < 2) return '';
    var mn = Math.min.apply(null, a), mx = Math.max.apply(null, a), rg = mx - mn || 1;
    var pts = a.map(function (v, i) { return (i / (a.length - 1) * 300).toFixed(1) + ',' + (42 - (v - mn) / rg * 38).toFixed(1); }).join(' ');
    return '<div class="small muted">' + label + ' (son ' + a.length + ' ay: ' + CW.fmt(mn, 1) + ' – ' + CW.fmt(mx, 1) + ')</div><svg class="spark" viewBox="0 0 300 46" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="#8E2A2F" stroke-width="1.6"/></svg>';
  };
  var slider = function (k, label, min, max, step, val, fmt) { return '<label class="f">' + label + ': <b>' + fmt(val) + '</b></label><input type="range" data-c="pol" data-k="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '">'; };

  // ================= EKONOMİ =================
  // İlk katman: ekonomi nasıl gidiyor, ana sorun ne, neden, seçenekler (maliyet/süre/beklenen sonuç/risk), bakanların görüşü.
  U.ecoBrief = function (s) {
    var B = CW.Economy.brief(s), h = '', prob = U.ecoProb && B.problems.some(function (p) { return p.id === U.ecoProb; }) ? B.problems.filter(function (p) { return p.id === U.ecoProb; })[0] : B.main;
    var opts = prob ? CW.Economy.options(s, prob.id) : B.options;
    h += '<div class="state ' + B.tone + '"><div style="flex:1"><div class="sh">' + E(B.head) + '</div><ul>' + B.lines.map(function (l) { return '<li>' + E(l) + '</li>'; }).join('') + '</ul></div></div>';
    if (prob) h += '<div class="problem"><div class="pt">' + (prob === B.main ? 'En önemli sorun: ' : '') + E(prob.text) + '</div><div class="small"><b>Neden:</b> ' + E(prob.cause) + '</div></div>';
    else h += '<div class="card good">Bakanlık acil bir sorun görmüyor. Uzun vadeli tercihleriniz aşağıda.</div>';
    h += '<h3>' + (prob ? 'Seçenekleriniz' : 'Olası yönelimler') + '</h3>';
    h += opts.map(function (o) {
      var st = CW.Politics.stances(s, o.id), who = st.map(function (x) { return '<span class="' + (x.v > 0 ? 'pos' : 'neg') + '">' + E(x.name) + ': ' + (x.v > 0 ? 'destekliyor' : 'karşı') + '</span>'; }).join(' · ');
      return '<div class="choice"><div class="ch"><b>' + E(o.name) + '</b>' + (o.nav ? btn('Yasa ekranını aç', 'goLink', { v: o.nav }, null, 'sm') : btn(o.id === 'keep' ? 'Sürdür' : 'Uygula', 'ecoOpt', { v: o.id }, o.dis || null, 'sm' + (o.id === 'keep' ? ' sec' : ''))) + '</div><dl><dt>Maliyet</dt><dd>' + E(o.cost) + '</dd><dt>Uygulama süresi</dt><dd>' + E(o.time) + '</dd><dt>Beklenen sonuç</dt><dd>' + E(o.expect) + '</dd><dt>Risk</dt><dd>' + E(o.risk) + '</dd></dl>' + (o.dis || o.nav || /^(keep|loan|reform_hint)$/.test(o.id) ? '' : U.fcShort(CW.Forecast.option(s, o.id))) + (o.dis ? '<div class="why-no"><b>Neden yapılamıyor:</b> ' + E(o.dis) + '</div>' : '') + (who ? '<div class="who">Bakanlar: ' + who + '</div>' : '') + '</div>';
    }).join('');
    if (U.ecoCompare) h += U.ecoCompare(s, opts, prob ? prob.id : 'gen'); // V0.8.8: seçenekleri yan yana karşılaştır
    var others = B.problems.filter(function (p) { return p !== prob; });
    if (others.length) h += '<h3>Diğer sorunlar</h3>' + others.map(function (p) { return '<div class="row small" style="border-bottom:1px dotted var(--line);padding:3px 0"><span class="' + (p.sev >= 3 ? 'neg' : '') + '">' + E(p.text) + '</span><span class="sp"></span>' + btn('Seçenekleri gör', 'ecoProb', { v: p.id }, null, 'sm sec') + '</div>'; }).join('');
    h += U.fcNote + '<p class="muted small">Seçenekler yalnızca simülasyonun gerçekten uyguladığı politikalardır; tahminler kalibrasyon değerlerine dayanır. Ayrıntılı bütçe, yatırım, borç ve stok tabloları diğer sekmelerde.</p>';
    return h;
  };
  // V0.5.3: ABD'ye yakınlaşma ve sistemin tavanı
  U.ceilBlock = function (s) {
    var e = s.econ, Ec = CW.Economy, c = e.ceil || Ec.ceiling(s), r = Ec.catchNow(s), q = Ec.peakNow(s), dg = e.digital || 0, dT = Ec.digitalTarget(s);
    var h = '<h3>Merkezî model: ABD ile kişi başı gelir yarışı</h3><div class="grid3">' + kpi('Kişi başı gelir (ABD = 100)', CW.fmt(r * 100), '', 'ABD\'nin bugünkü gelirine göre, satın alma gücüyle; 1953\'te yaklaşık 30') +
      kpi('Sistemin tavanı', CW.fmt(c * 100), '', 'Ekonomik sistem bu düzeyin üstünde kalıcı büyüme üretemez; reformlar ve bilgisayar birikimi tavanı yükseltir') +
      kpi('Bilgisayar ve otomasyon birikimi', '%' + CW.fmt(dg * 100), '', 'Hedef %' + CW.fmt(dT * 100) + '. Bilgisayar seviyesi, Endüstriyel otomasyon ve OGAS ile yükselir; yerleşmesi yıllar sürer. Verimlilik büyümesine de yılda %' + CW.fmt(dg * 0.5, 2) + ' ekler.') + '</div>';
    h += '<table class="small">' + Ec.ceilParts(s).map(function (p) { return '<tr><td>' + E(p[0]) + '</td><td class="r">' + (p[1] > 0 ? '+' : '') + CW.fmt(p[1] * 100) + '</td></tr>'; }).join('') + '<tr><td><b>Tavan</b></td><td class="r"><b>' + CW.fmt(c * 100) + '</b></td></tr><tr><td>Bizim düzeyimiz (ABD\'nin ulaştığı en yüksek düzeye göre)</td><td class="r"><b' + (q > c ? ' class="neg"' : '') + '>' + CW.fmt(q * 100) + '</b></td></tr></table>';
    h += '<div class="hint">' + (q > c ? 'Kişi başı gelir, ABD\'nin ulaştığı en yüksek düzeye göre sistemin tavanını aştı: verimlilik geriliyor. Tavanı yükseltmek için reform ya da bilgisayarlaşma gerekir.' : q > c * 0.85 ? 'Tavana yaklaşıyorsunuz: büyüme yavaşlayacak. Daha yükseğe çıkmak reform ya da bilgisayarlaşma ister.' : 'Tavanın altındasınız: yakalama büyümesi sürüyor.') + (r - q > 0.02 ? ' ABD küçüldüğü için bugünkü orana göre daha yakınsınız; ama teknoloji geri gitmediğinden tavan ABD\'nin ulaştığı en yüksek düzeye göre ölçülür.' : '') + '</div>';
    return h;
  };
  // V0.9.5 (E): üretim, erişilebilen refah ve memnuniyet; aralarındaki farkın nedeni tek cümleyle
  // V0.9.5 (B): ABD ekonomisine baskı dökümü
  U.usPressBlock = function (s) {
    var P = CW.Influence.usPressure(s), why = CW.Influence.oilWeaponCheck(s), f = function (v) { return (v <= 0 ? '−' : '+') + CW.fmt(Math.abs(v) * 100, 2) + ' puan'; };
    var h = '<h3>ABD ekonomisine baskı</h3><table>' +
      '<tr><td>Petrol (Moskova\'ya bağlı üreticilerin ağırlıklı payı %' + CW.fmt(P.oilSh * 100) + (P.weapon ? ', ambargo sürüyor' : '') + ')</td><td class="r">' + f(P.ch.oil) + '</td></tr>' +
      '<tr><td>Stratejik madenler (kobalt, krom, bakır; pay %' + CW.fmt(P.minSh * 100) + ')</td><td class="r">' + f(P.ch.minerals) + '</td></tr>' +
      '<tr><td>Pazar ve yatırım kaybı (blok payı)</td><td class="r">' + f(P.ch.markets) + '</td></tr>' +
      '<tr><td>Silahlanma yükü</td><td class="r">' + f(P.ch.arms) + '</td></tr>' +
      '<tr><th>ABD yıllık büyümesine toplam etki</th><th class="r">' + f(P.tot + P.ch.markets) + '</th></tr></table>';
    h += '<div class="small muted">Ekonomik ortaklık tek başına ABD\'yi etkilemez. Petrol üreticileri, Zaire, Zambiya ve Güney Afrika gibi maden ülkeleri ve silahlanma yarışı etkiler. ABD baskıya uyum sağlar' + (P.adapt > 0.05 ? ' (petrol bağımlılığını şimdiden %' + CW.fmt(P.adapt * 100) + ' azalttı)' : '') + ' ve sertleşir.</div>';
    h += '<div>' + btn('Petrol silahı: Batı\'ya ambargo', 'oilWeapon', {}, why || '') + '</div>';
    return h;
  };
  // V0.11.4: ekonomik zaferin iki şartı, ayrı çubuklarla
  U.econVic = function (s) {
    return CW.Victory.econConds(s).map(function (c) { return '<div class="small"><span class="' + (c[0] ? 'pos' : '') + '">' + E(c[3]) + (c[0] ? ' (tamam)' : '') + '</span> <span class="plbar"><i style="width:' + CW.clamp(c[2], 0, 1) * 100 + '%"></i></span></div>'; }).join('');
  };
  // V0.9.6: zafer yolları, dönüm noktaları ve ABD iç krizi
  U.victoryBlock = function (s) {
    var V = CW.Victory; if (!V) return '';
    var h = '<h3>Zafer yolları</h3><table>' + V.paths(s).map(function (p) {
      return '<tr><td><b>' + E(p.name) + '</b><div class="small muted">' + E(p.goal) + '</div>' + (p.id === 'v_econ' ? U.econVic(s) : '') + (!p.won && p.miss.length ? '<div class="small neg">Eksik: ' + E(p.miss.join('; ')) + '</div>' : '') + (p.id === 'v_welf' ? U.welfTable(s) : '') + '</td><td class="r">' + (p.won ? 'Kazanıldı' : '%' + CW.fmt(p.prog * 100) + (p.need > 1 && p.months ? '<div class="small">' + p.months + '/' + p.need + ' ay</div>' : '')) + '</td></tr>';
    }).join('') + '</table><div class="small muted">Bir zafer gerçekleşince kampanya tarihin hükmüyle kapanır; dilersen devam edersin. Yenilgiler: Birliğin dağılması, nükleer savaş, iktidarın devrilmesi.</div>';
    var C = s.usc || {}, why = V.kgbCheck(s);
    h += '<h3>ABD iç durumu</h3><div>Aşama: <b>' + E(V.STAGES[C.stage || 0]) + '</b>' + (C.outcome ? ' · son kriz: ' + E(V.OUT[C.outcome][0]) : '') + '</div><div class="small muted">Zincir: ekonomik kriz (iki yıl daralma) → toplumsal huzursuzluk → siyasi kriz → bir yıl içinde sonuç (en olası reform; sağcı yönetim, ayrılık, dünyadan çekilme; iç savaş ancak güçlü örgütlü bir solla ve çok nadir).</div>';
    h += '<div>' + btn('KGB: ABD krizini derinleştir', 'kgbUsCrisis', {}, why || '') + '</div><div class="small muted">Bedeli ' + V.KGB_COST + ' milyon $, ABD\'de KGB istasyonu gerekir. İfşa riski %15–40 (istasyon güçlendikçe azalır); ifşa olursa Amerikan halkı Moskova\'ya karşı birleşir.</div>';
    var ms = V.milestones(s), got = ms.filter(function (m) { return m.t !== undefined; });
    h += '<h3>Dönüm noktaları (' + got.length + '/' + ms.length + ')</h3>' + U.soonBlock(s) + U.giftBlock(s) + '<h4>Ulaşılanlar</h4>' + (got.length ? '<ul>' + got.map(function (m) { return '<li><b>' + E(m.name) + '</b> <span class="small muted">' + (m.t === -1 ? 'kayıttan önce' : E(CW.dateStr(m.t))) + ' — ' + E(m.text) + '</span></li>'; }).join('') + '</ul>' : '<div class="small muted">Henüz yok.</div>');
    return h;
  };
  // V0.10.2: petrol riski — enerjinin ihracattaki payı ve fiyat yarıya inerse yıllık kayıp
  U.oilRiskLine = function (s) {
    var R = CW.Economy.oilRisk(s), m = function (v) { return CW.fmt(v / 1000, 1) + ' milyar $'; }; if (!R) return '';
    return '<div class="small"><b>Petrol riski:</b> ihracatın <b class="' + (R.lvl === 3 ? 'neg' : '') + '">' + CW.ek('%' + CW.fmt(R.share * 100), 'si') + '</b> enerji. Petrol fiyatı yarıya inerse yılda <b class="neg">' + m(R.loss) + '</b> kaybederiz: ithalatın ' + CW.ek('%' + CW.fmt(Math.min(1, R.imp) * 100), 'si') + ' ve bütçeden ' + CW.fmt(R.bud, 1) + ' milyar ₽.' + (R.cut >= 0.005 ? ' Fiyat hızla düşerse üretim de geçici olarak %' + CW.fmt(R.cut * 100, 1) + ' kadar azalır.' : '') + (R.loss > 50 ? ' Hedefin üstündeki rezerv bu kaybı ' + (R.cover >= 10 ? '10 yıldan uzun süre' : CW.fmt(R.cover, 1) + ' yıl') + ' karşılar.' : '') + ' <span class="muted">Makine ve silah satışı, dış ticaret yasası ve büyük projeler petrole bağlı olmayan geliri artırır' + (R.contract > 0 ? '; boru hattı sözleşmesi kaybı yavaşlatıyor' : '') + '.</span></div>';
  };
  // V0.10.2: büyük ve kalıcı döviz projeleri (sim/fx.js FX.BIG)
  U.bigBlock = function (s) {
    var X = CW.FX, f = s.fx || {}, run = (f.projects || []).filter(function (p) { return p.k; }), done = f.built || [], L = X.bigList(s), h = '<h4>Büyük ve kalıcı projeler</h4>', y = X.yields(s);
    if (run.length) h += run.map(function (p) { return '<div class="small"><b>' + E(X.bigName(s, p.k, p.id)) + '</b>: ' + p.left + ' ay kaldı, ayda ' + CW.fmt(p.per) + ' milyon $' + (p.wait ? ' <span class="pill red">durdu: ' + E(X.bigHalt(s, p) || '') + '</span>' : '') + (p.over ? ' <span class="pill">maliyet aştı</span>' : '') + '</div>'; }).join('');
    if (done.length) h += '<div class="small">Bitenler: ' + done.map(function (b) { return E(X.bigName(s, b.k, b.id)) + (b.k === 'zone' && !X.zoneOk(s, b.id) ? ' (getirisi kesik)' : ''); }).join(', ') + (y.exp > 0 ? '. Yılda ' + CW.fmt(y.exp) + ' milyon $ ve ' + CW.fmt(y.goods, 1) + ' milyar ₽ mal.' : '.') + '</div>';
    h += L.map(function (b) { return '<div class="row small"><span style="flex:1"><b>' + E(b.name) + '</b> — ' + CW.fmt(b.cost) + ' milyon $ (' + CW.fmt(b.adv) + ' peşin), ' + b.months + ' ay' + (b.sup ? ', satıcı ' + E(CW.cname(s, b.sup)) : '') + '<br><span class="muted">' + E(b.gain + ' Risk: ' + b.risk) + '</span></span>' + (b.why ? '</div><div class="row small">' : '') + btn('Başlat', 'fxBig', { k: b.k, id: b.id || '' }, b.why || '', 'sm sec') + '</div>'; }).join('');
    return h;
  };
  // V0.9.7: döviz yönetimi
  U.fxBlock = function (s) {
    var X = CW.FX; if (!X) return ''; var f = s.fx || { auto: false, min: 0, strat: 'balanced', last: {}, props: [] }, tg = X.target(s), fl = Math.max(tg, f.min || 0), m = function (v) { return CW.fmt(v / 1000, 1) + ' milyar $'; };
    var h = '<div class="card"><h3>Döviz rezervi yönetimi</h3><div class="grid3">' + kpi('Mevcut rezerv', m(s.econ.reserves)) + kpi('Güvenlik hedefi', m(tg), '', '3 aylık ithalat ve 12 aylık dış borç servisi; savaş ve krizde büyür') + kpi('Kullanılabilir fazla', m(Math.max(0, s.econ.reserves - fl))) + '</div>';
    h += '<div class="row">' + btn(f.auto ? 'Yönetimi geri al' : 'Döviz fazlasının yönetimini bakanlığa devret', 'fxAuto', { v: f.auto ? 0 : 1 }) + '</div>';
    h += '<div class="small">Asgari rezerv: ' + [0, 5000, 10000, 20000, 40000].map(function (v) { return btn(v ? m(v) : 'Yalnız güvenlik hedefi', 'fxMin', { v: v }, '', (f.min || 0) === v ? '' : 'sec'); }).join(' ') + '</div>';
    h += '<div class="small">Strateji: ' + Object.keys(X.STRATS).map(function (k) { return btn(X.STRATS[k].name, 'fxStrat', { v: k }, '', f.strat === k ? '' : 'sec'); }).join(' ') + '</div>';
    var last = Object.keys(f.last || {});
    h += f.auto ? (last.length ? '<table>' + last.map(function (k) { return '<tr><td>' + E(X.CH[k] || k) + '</td><td class="r">' + CW.fmt(f.last[k]) + ' milyon $</td></tr>'; }).join('') + '</table><div class="small muted">Geçen ay. Bakanlık uygun fırsat yoksa parayı rezervde bırakır; her ay o ayın net döviz girişini ve birikmiş fazlanın %12\'sini harcar; emilemeyen pay teknoloji ve tüketime gider. Raflar boşaldıkça bütün kanallardan tüketim malına pay kayar.</div>' : '<div class="small muted">Geçen ay harcanacak fazla yoktu.</div>') : '<div class="small muted">Yönetim sizde: fazla, hedefin iki katını aşınca kendiliğinden ithalata döner.</div>';
    if ((f.props || []).length) h += '<h4>Bakanlığın önerdiği büyük kalkınma paketleri</h4>' + f.props.map(function (p) { var c = s.countries[p.id]; return c ? '<div class="row">' + E(c.name) + ': ' + CW.fmt(p.amt) + ' milyon $, üç yıla yayılır ' + btn('Onayla', 'fxPack', { id: p.id, amt: p.amt }, X.packCheck(s, p.id, p.amt) || '') + '</div>' : ''; }).join('') + '<div class="small muted">Paket ülkenin ekonomisini büyütür, Moskova\'ya güveni ve bağımlılığı artırır. Güven çökerse yatırım kamulaştırılabilir.</div>';
    if (X.bigList) h += U.bigBlock(s);
    var b = f.bank;
    h += '<h4>Sosyalist Kalkınma Bankası</h4>' + (b ? '<div>Kuruluş ' + E(CW.dateStr(b.t)) + ' · sermaye ' + m(b.cap) + ' · verilen kredi ' + m(b.lent) + ' · geri ödenen ' + m(b.repaid || 0) + ' · faiz ' + m(b.interest || 0) + ' · üye katkısı ' + m(b.contrib || 0) + (b.lost ? ' · batan ' + m(b.lost) : '') + ' · ' + b.members.length + ' üye</div><div class="small muted">Krediler 10 yıl vadeli, %3 faizli; geri ödemeler ve faiz yeni kredilere döner. Moskova\'ya güveni çöken borçlu temerrüde düşebilir.</div>' : '<div>' + btn('Bankayı kur (' + X.BANK_COST + ' milyon $)', 'fxBank', {}, X.bankCheck(s) || '') + '</div><div class="small muted">Üyeler sermaye koyar; banka gelişmekte olan ülkelere kredi verir, altyapı projelerini finanse eder ve Batı finans sistemine alternatif olur. Borç alan ülkeler zamanla üye olabilir.</div>');
    return h + '</div>';
  };
  // V0.9.7: ABD'nin stratejik hedefleri (KGB istasyonu ölçüsünde)
  // V0.9.7: "Müttefikler ve dış yardım" kaleminin ayrıntısı
  U.alliesDetail = function (s, B) {
    var Ec = CW.Economy, Dp = CW.Diplomacy, sat = CW.sum(Ec.allyCost(s), function (a) { return a.v; }), by = Dp.suAidBy ? Dp.suAidBy(s) : {}, aid = CW.sum(Object.keys(by), function (k) { return by[k]; });
    var ext = CW.Powers ? CW.Powers.extCost(s) : 0, org = Math.max(0, (B.exp.allies || 0) - sat - aid - ext), P = s.econ.P;
    var top = Object.keys(by).map(function (k) { return [k, by[k] * P]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
    var row = function (t, v) { return '<tr><td>' + t + '</td><td class="r">' + CW.fmt(v, 1) + '</td><td class="r muted">' + CW.fmt(v / 12, 2) + '</td></tr>'; };
    var h = '<h4>Müttefikler ve dış yardım: ayrıntı</h4><table>' + row('Uydu ve bağımlı müttefiklerin giderleri (enerji, istikrar, savaş hasarı)', sat) + row('Anlaşmalardaki yardım, kredi ve askerî yardım maddeleri', aid * P) + row('Kuruluşlar (kalkınma fonları)', org) + (ext > 0.05 ? row('Dış müdahaleler', ext) : '') + (CW.Loop.aidMult(s) < 1 ? row('Tasarruf kararı (' + CW.ek(CW.dateStr(s.flags.aidCut), 'e') + ' kadar)', -(sat + aid * P) * (1 - CW.Loop.aidMult(s))) : '') + '</table>';
    if (top.length) h += U.aidTable(s) + '<div class="small muted">Süresi biten yardım anlaşmalarını yenilemeyip ticaret ya da takas maddeleri koymak bu yükü azaltır.</div>';
    return h;
  };
  // V0.10: Washington'ın son on yılımızı okuması ve karşılığı (sim/usstrat.js)
  U.usStratBlock = function (s) {
    if (!CW.USStrat) return ''; var v = CW.USStrat.view(s), h = '<h3>Washington stratejinizi nasıl okuyor?</h3>';
    h += v.read ? '<div class="small">' + (v.read.v < 0.4 ? 'Son ' + v.read.yrs + ' yılda çizginizde belirgin bir yöneliş yok.' : 'Son ' + v.read.yrs + ' yılda en belirgin değişim: ' + E(v.read.why) + (v.read.v >= 1 ? '.' : '; şimdilik dikkat çekecek ölçüde değil.')) + '</div>' : '<div class="small muted">Henüz bir yöneliş okunacak kadar geçmiş yok.</div>';
    if (!v.known) return h + '<div class="small muted">Verilen karşılığı görmek için Washington\'da KGB istasyonu gerekir.</div>';
    return h + (v.on.length ? v.on.map(function (c) { return '<div class="card small"><b>Karşılık: ' + E(c.name) + '</b> <span class="muted">(' + c.lvl + '/3. basamak, ' + CW.dateStr(c.since) + ' tarihinden beri)</span><br>' + E(c.txt) + '<br><span class="muted">Dayanağı:</span> ' + E(c.why) + (c.targets && c.targets.length ? '<br><span class="muted">Teklif götürülenler:</span> ' + E(c.targets.join(', ')) : '') + '<br><span class="muted">Yöneliş sönerse karşılık da kalkar; sürerse sertleşir.</span></div>'; }).join('') + (v.trade < 1 ? '<div class="small neg">Anlaşmalı ihracat geliriniz bu yüzden %' + CW.fmt((1 - v.trade) * 100, 1) + ' daha az' + (v.shield ? ' (ruble ödeme sistemi kaybı yarıya indiriyor)' : '') + '.</div>' : '') : '<div class="small">KGB raporu: özel bir karşı strateji yürütmüyor.</div>') + ((v.met || []).length ? '<div class="small">Karşı teklifimizden sonra yöntem değiştirdiği ülkeler: ' + v.met.map(function (m) { return E(m.name) + ' (' + E(m.how) + ', ' + CW.ek(CW.dateStr(m.until), 'e') + ' kadar)'; }).join(', ') + '.</div>' : '') + (v.alt > 0.05 ? '<div class="small neg">Batı\'nın alternatif enerji yatırımı Sovyet enerji pazarını %' + CW.fmt(CW.TUNE.uss.altMax * v.alt * 100) + ' daraltıyor.</div>' : '');
  };
  U.usGoalsBlock = function (s) {
    var G = CW.USGoals; if (!G) return ''; var v = G.view(s);
    var h = '<h3>Washington\'ın stratejik hedefleri</h3>';
    if (U.usStratBlock) h = U.usStratBlock(s) + h;
    var pv = CW.USPol && CW.USPol.progView ? CW.USPol.progView(s) : null; if (pv) h = '<h3>Washington krizle nasıl uğraşıyor?</h3><div class="card small">' + pv.map(E).join('<br>') + '</div>' + h; // V0.10.1
    if (!v.known) return h + '<div class="small muted">' + E(v.why) + '</div>';
    if (!v.list.length) return h + '<div class="small muted">KGB raporu: şu an öne çıkan uzun vadeli bir hedef yok.</div>';
    return h + '<ul>' + v.list.map(function (o) { return '<li><b>' + E(o.name) + '</b> <span class="small muted">' + CW.ek(E(CW.dateStr(o.since)), 'den') + ' beri' + (o.targets ? (o.targets.length ? ' · hedef: ' + E(o.targets.join(', ')) : '') : ' · hedef ülkeler için daha güçlü istasyon gerekir') + '</span></li>'; }).join('') + '</ul>';
  };
  // V0.10.4: rafların sade dili (metin CW.Moments.shelf; Genel bakış'taki Yaklaşanlar ile aynı cümle)
  var sbar = function (p) { return '<div class="sbar"><span style="width:' + Math.round(CW.clamp(p, 0, 1) * 100) + '%"></span></div>'; };
  var cap1 = function (t) { return t.charAt(0).toLocaleUpperCase('tr') + t.slice(1); };
  U.shelfLine = function (s) { var S = CW.Moments.shelf(s); return '<div class="shelf"><b>' + E(cap1(S.now)) + '.</b>' + sbar(S.full) + '<div class="small">' + E(S.how) + '</div></div>'; };
  U.soonBlock = function (s) {
    var L = CW.Moments.soon(s, 3); if (!L.length) return '';
    return '<h4>Yaklaşanlar</h4>' + L.map(function (x) { return '<div class="soon" data-id="' + x.id + '"><b>' + E(x.name) + ':</b> ' + E(x.now) + '.' + sbar(x.p) + '<div class="small muted">' + E(x.how) + (x.gift ? ' Kalıcı katkı: ' + E(x.gift) + '.' : '') + '</div></div>'; }).join('') + '<div class="small muted">Yalnızca bilgi: kaçırmanın cezası yok.</div>';
  };
  U.giftBlock = function (s) {
    var L = CW.Moments.got(s); if (!L.length) return '';
    return '<h4>Büyük anların kalıcı katkısı</h4><div>Toplam: <b>' + E(CW.Moments.total(s)) + '</b></div><ul class="small">' + L.map(function (m) { return '<li>' + E(m.name) + ' <span class="muted">(' + E(CW.dateStr(m.t)) + '): ' + E(m.gift) + '</span></li>'; }).join('') + '</ul>';
  };
  U.welfareBlock = function (s) {
    var e = s.econ, sp = e.shortParts || { money: 0, food: 0, goods: 0 }, prog = CW.Politics.progressTerm ? CW.Politics.progressTerm(s) : 0;
    var lsg = e.lsSlow ? (e.ls / e.lsSlow - 1) / 5 : 0.015, lsr = e.ls / e.expect, why;
    var top = sp.money >= sp.food && sp.money >= sp.goods ? 'money' : (sp.food >= sp.goods ? 'food' : 'goods');
    if (e.shortage > 0.25 && top === 'money') why = 'Üretim var ama raflar boş: halkın elindeki para satın alınabilecek maldan fazla.';
    else if (e.shortage > 0.25 && top === 'food') why = 'Gıda yetersiz: kuyruklar ekmek ve et için.';
    else if (e.shortage > 0.25) why = 'Enerji ve hammadde yetmiyor: fabrikalar tam kapasite çalışamıyor.';
    else if (lsr < 1) why = 'Refah artıyor ama halkın beklentisinin gerisinde kalıyor.';
    else if (lsg < 0.01) why = 'Son yıllarda refah neredeyse durdu; halk ilerleme görmüyor.';
    else why = 'Üretim ve refah birlikte artıyor; halk bunu hissediyor.';
    var h = '<div class="card"><div class="grid3">' + kpi('Üretim (yıllık büyüme)', CW.pct(e.growth), e.growth < 0.02 ? 'neg' : 'pos') +
      kpi('Erişilebilen refah', CW.fmt(e.ls, 2), lsg < 0.01 ? 'neg' : 'pos', 'son 5 yıl yılda ' + CW.pct(lsg)) +
      kpi('Memnuniyet', CW.fmt(s.satisfaction), s.satisfaction < 35 ? 'neg' : (s.satisfaction >= 50 ? 'pos' : '')) + '</div>' + U.shelfLine(s) + '<div><b>' + E(why) + '</b></div>';
    var rows = [['Halkın parası maldan fazla', sp.money, 'Fiyat reformu, ücret artışını durdurma, faiz artışı ya da tüketim malı ithalatı (Bütçe ve politika).'],
      ['Gıda', sp.food, 'Tahıl ithalatı, tarım yatırımı ya da tarım reformu (Bütçe ve politika, Yatırımlar).'],
      ['Enerji ve hammadde', sp.goods, 'Enerji yatırımı (Yatırımlar).']];
    if (e.shortage > 0.05) h += '<h4>Raflar neden boşalıyor? (100 = en ağır)</h4><table>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td class="r">' + CW.fmt(Math.min(1, r[1]) * 100) + '</td><td class="small">' + (r[1] > 0.03 ? E(r[2]) : '') + '</td></tr>'; }).join('') + '</table>';
    if ((e.shortAcc || 0) >= 2) h += '<div class="warn small">Raflar ' + CW.fmt(e.shortAcc, 0) + ' yıldır boş. Ana neden: ' + { money: 'halkın parası maldan fazla', food: 'gıda eksik', goods: 'enerji ve hammadde eksik' }[top] + '. Raflar %75\'ten fazla dolunca bu sayaç hızla düşer.</div>';
    if ((e.autoProg || 0) > 0.001 || (e.taxRelief || 0) > 0.001) h += '<div class="small muted">Maliye, kalıcı bütçe fazlasını kullanıyor: GSYH\'nin %' + CW.ek(CW.fmt((e.autoProg || 0) * 100, 1), 'si') + ' konut ve tüketim yatırımına' + ((e.taxRelief || 0) > 0.001 ? ', devir vergisinde %' + CW.fmt(e.taxRelief * 100) + ' indirim' : '') + '.</div>';
    h += '<div class="small muted">Memnuniyete katkı: son yıllardaki ilerleme ' + (prog >= 0 ? '+' : '') + CW.fmt(prog, 1) + '.</div>';
    return h + '</div>';
  };
  P.economy = function (s) {
    var e = s.econ, B = e.budget, T = U.tabs('eco', [['brief', 'Durum ve kararlar'], ['bud', 'Bütçe ve politika'], ['treasury','Hazine'], ['proj', 'Yatırımlar'], ['inv', 'Sektör payları'], ['plan', 'Beş yıllık plan'], ['debt', 'Borç ve döviz'], ['prog', 'Programlar'], ['sum', 'Göstergeler'], ['det', 'Ayrıntılı veri']]);
    var h = T.html;
    if (T.cur === 'brief') h += (U.needBlock ? U.needBlock(s) : '') + U.welfareBlock(s) + U.fxBlock(s) + U.ecoBrief(s);
    if (T.cur === 'treasury' && U.treasuryPanel) h += U.moneyBlock(s) + U.splitBlock(s) + U.treasuryPanel(s);
    if (T.cur === 'proj') h += U.investTab(s);
    if (T.cur === 'plan' && U.planTab) h += U.planTab(s); // V0.8.7
    if (T.cur === 'sum') {
      h += '<div class="card"><b>' + CW.Economy.model(s) + '</b><div class="muted">Planlama: ' + D.laws.planning.levels[s.laws.planning] + ' · Fiyatlar: ' + D.laws.prices.levels[s.laws.prices] + ' · Mülkiyet: ' + D.laws.ownership.levels[s.laws.ownership] + '</div></div>';
      h += '<div class="grid3">' + kpi('Merkezî hesap GSYH (mlr ₽, sabit)', CW.fmt(e.gdp, 1)) + kpi('Yıllık büyüme', CW.pct(e.growth), e.growth < 0.02 ? 'neg' : 'pos') + kpi('Yaşam standardı', CW.fmt(e.ls, 2), '', '1953 = 1,00') + kpi('Raflar', '%' + CW.fmt(Math.floor(100 - e.shortage * 100)) + ' dolu', e.shortage > 0.25 ? 'neg' : '') + kpi('Enflasyon', CW.pct(e.inflY || 0), (e.inflAvg || 0) > CW.TUNE.infl.satKnee ? 'neg' : '', '12 aylık ortalama ' + CW.pct(e.inflAvg || 0)) + kpi('Gıda dengesi', CW.pct(e.foodBal - 1), e.foodBal < 0.98 ? 'neg' : 'pos') + kpi('Enerji dengesi', CW.pct(e.energyBal - 1), e.energyBal < 1 ? 'neg' : 'pos') + kpi('Döviz rezervi', CW.fmt(e.reserves) + ' mn $') + kpi('Bütçe dengesi', CW.fmt(B.bal, 1) + ' mlr ₽', B.bal < 0 ? 'neg' : 'pos') + '</div>';
      var UT = CW.Economy.unionTotals(s);
      h += '<h3>Birlik toplamı (üye cumhuriyetler)</h3><div class="grid3">' + kpi('Toplam nüfus', CW.fmt(UT.pop, 1) + ' mn') + kpi('Reel GSYH', CW.fmt(UT.real, 1) + ' mlr ₽') + kpi('Nominal GSYH', CW.fmt(UT.nominal, 1) + ' mlr ₽') + kpi('Kişi başı reel gelir', CW.fmt(UT.perCap, 0) + ' ₽') + '</div><div class="muted small">Merkezî üretim ' + CW.fmt(UT.center, 1) + ' + ayrı bölgesel üretim ' + CW.fmt(UT.regions, 1) + ' mlr sabit ₽. Merkeze aktarılan mal payı ikinci kez sayılmaz. Bölgesel $ hesabı mevcut Birlik dönüşüm oranıyla çevrilir. Merkezî hesapta yaşam standardı ve ABD karşılaştırması merkezî model nüfusunu kullanır.</div>';
      h += U.ceilBlock(s); if (U.realBlock) h += U.realBlock(s);
      var L = s.laws, sl = s.sci.lvl;
      h += U.growthBlock(s) + '<h3>Ekonomik verimliliği belirleyenler</h3><div class="small muted">Üretimin bugünkü düzeyine etkisi; yıllık büyüme değildir.</div>' + whyList([['Ekonomik model (planlama, mülkiyet, dış ticaret)', ([1, 1.06, 1.12, 1.15][L.planning] + [0, 0.02, 0.035, 0.05][L.ownership] + L.foreigntrade * 0.01 - 1) * 100], ['Merkezî planlamanın yükü', -e.drag * 100], ['Bürokratik durgunluk', -(e.stag || 0) * 100], ['Reform geçiş şoku', -e.shock * 100], ['Zorla çalışma sisteminin verimsizliği', L.security === 0 ? -2 : 0]], 1) + '<div class="muted small">Değerler yüzde puan. Bilgisayar bilimleri (' + CW.fmt(sl.computing, 1) + ') ve OGAS projesi planlama yükünü azaltır; reformlar ise kısa vadede şok yaratır.</div>';
      h += '<div class="card">' + spark(s, 'gr', 100, 'Yıllık büyüme %') + spark(s, 'sh', 100, 'Kıtlık endeksi') + spark(s, 'res', 1, 'Döviz rezervi (mn $)') + '</div>';
    }
    if (T.cur === 'rep_old') {
      var A = CW.Economy.analyze(s), head = s.chars[s.inst.economy.head];
      h += '<div class="muted">' + E(s.inst.economy.name) + ' · ' + (head ? E(head.name) + ' (ekonomi yeteneği ' + head.sk.eco + ')' : '') + '</div>';
      if (!A.problems.length) h += '<div class="card good">Bakanlık ciddi bir sorun görmüyor.</div>';
      A.problems.forEach(function (p) { h += '<div class="card ' + (p.sev >= 3 ? 'bad' : 'warn') + '"><b>' + E(p.text) + '</b><div class="small">Neden: ' + E(p.cause) + '</div></div>'; });
      if (A.packages.length) h += '<h3>Önerilen çözüm paketleri</h3>' + A.packages.map(function (p) { return '<div class="card"><b>' + E(p.name) + '</b><div class="small">' + E(p.desc) + '</div>' + btn('Uygula', 'ecoPkg', { v: p.id }) + '</div>'; }).join('');
    }
    if (T.cur === 'bud') {
      var P2 = U.draftPolicy(s), g = e.gdp * e.P;
      h += '<div id="ecoPrev" class="preview">' + U.previewHTML(s) + '</div>' + U.splitBlock(s);
      h += '<div class="small muted">Tutarlar milyar ruble; ilk sütun yıllık, ikinci sütun aylık. Seçtiğiniz politika değiştirilene kadar her ay yıllık tutarın 1/12\'si olarak uygulanır. Altı noktalı bir gidere tıklayınca onu belirleyen ayara gidersiniz.</div><div class="grid2"><div><h4>Gelirler</h4><table><tr><th></th><th class="r">Yıllık</th><th class="r">Aylık</th></tr>' + Object.keys(B.rev).map(function (k) { return '<tr><td>' + ({ turnover: 'Devir vergisi', profit: 'İşletme kârları', income: 'Gelir vergisi', socialIns: 'Sosyal sigorta', private: 'Kooperatif/özel sektör', trade: 'Dış ticaret', republics: 'Yeni cumhuriyetlerden gelir' }[k]) + '</td><td class="r">' + CW.fmt(B.rev[k], 1) + '</td><td class="r muted">' + CW.fmt(B.rev[k] / 12, 2) + '</td></tr>'; }).join('') + '<tr><th>Toplam</th><th class="r">' + CW.fmt(B.R, 1) + '</th><th class="r">' + CW.fmt(B.R / 12, 2) + '</th></tr></table></div>' +
        '<div><h4>Giderler</h4><table><tr><th></th><th class="r">Yıllık</th><th class="r">Aylık</th></tr>' + Object.keys(B.exp).map(function (k) { return U.budRow(k, { invest: 'Devlet yatırımı', defense: 'Savunma (savaşlar dahil)', social: 'Eğitim, sağlık, emeklilik', science: 'Bilim ve projeler', subsidy: 'Gıda/tarım sübvansiyonu', admin: 'Yönetim ve bölgesel', allies: 'Müttefikler ve dış yardım', culture: 'Kültür ve propaganda', intel: 'İstihbarat', interest: 'İç borç faizi', programs: 'Devlet programları', projects: 'Yatırım projeleri', repTransfer: 'Yeni cumhuriyetlere kalkınma aktarımı', repSec: 'Yeni cumhuriyetlerde güvenlik ve yönetim', unionAdmin: 'Genişlemiş Birliğin yönetim ve koordinasyonu', insurgency: 'İsyanla mücadele', jamming: 'Batı radyolarını karıştırma', autoProg: 'Fazla gelirden konut ve tüketim programı' }[k]) + '<td class="r">' + CW.fmt(B.exp[k], 1) + '</td><td class="r muted">' + CW.fmt(B.exp[k] / 12, 2) + '</td></tr>'; }).join('') + '<tr><th>Toplam</th><th class="r">' + CW.fmt(B.X, 1) + '</th><th class="r">' + CW.fmt(B.X / 12, 2) + '</th></tr></table></div></div>';
      h += U.alliesDetail(s, B);
      h += '<div class="card ' + (B.bal < 0 ? 'warn' : 'good') + '">Şu anki denge: <b>' + CW.fmt(B.bal, 1) + ' milyar ruble/yıl</b> (ayda ' + CW.fmt(B.bal / 12, 2) + '). Kaydırıcıyla değiştirdiğiniz açık ya da fazla tek bir aya değil, politika değişene kadar her aya uygulanır. Hazine ruble bakiyesi: <b>' + CW.fmt(e.treasury || 0, 1) + ' mlr ₽</b>. Fazla önce vadesi gelen anaparayı karşılar, kalanı hazinede birikir. Açıkta önce hazine kullanılır; kalan açık emisyon ve iç piyasada satılabilen tahvillerle finanse edilir. Tasarruf ve kredi güveni yetersizse satılamayan bölüm zorunlu emisyona dönüşür; para/kıtlık ve siyasi baskı yaratır.</div>';
      if (e.finance) h += '<div class="small">Son aylık finansman (mlr ₽): anapara ' + CW.fmt(e.finance.due, 2) + ' · hazine kullanımı ' + CW.fmt(e.finance.draw, 2) + ' · tahvil ' + CW.fmt(e.finance.bonds, 2) + ' / piyasa kapasitesi ' + CW.fmt(e.finance.capacity, 2) + ' · politika emisyonu ' + CW.fmt(e.finance.policyEmission, 2) + ' · zorunlu emisyon ' + CW.fmt(e.finance.forcedEmission, 2) + '.</div>';
      h += '<h3>Bütçe ve para politikası</h3><p class="muted small">Kaydırıcıları oynatın: etkisi yukarıdaki önizlemede hemen görünür. Değişiklik siz <b>Uygula</b>\'ya basana kadar geçerli olmaz.</p>';
      ['invest', 'defense', 'social', 'science', 'culture', 'intel', 'emission', 'rate'].forEach(function (k) { h += U.dSlider(s, k, P2[k]); if (k === 'defense') h += '<div id="protNow">' + U.protLine(s) + '</div>'; }); // V0.11.1: para basma ve faiz yine açıkta
      h += U.dSelect(s, 'foodSub', P2.foodSub) + U.dSelect(s, 'wages', P2.wages) + U.dSelect(s, 'consumerImports', P2.consumerImports);
      h += '<div class="row" style="margin-top:8px"><label><input type="checkbox" data-c="polD" data-k="grainAuto"' + (P2.grainAuto ? ' checked' : '') + '> Gıda açığında otomatik tahıl ithalatı</label><label><input type="checkbox" data-c="polD" data-k="techImports"' + (P2.techImports ? ' checked' : '') + '> Batı teknolojisi ve makine ithalatı</label></div>';
    }
    if (T.cur === 'inv') {
      var dinv = U.ecoDraft && U.ecoDraft.inv;
      h += '<div id="ecoPrev" class="preview">' + U.previewHTML(s) + '</div>';
      h += '<p class="muted">Toplam yatırım ' + CW.fmt(e.totInv || 0, 1) + ' milyar ruble/yıl (devlet + işletme). Paylar otomatik olarak %100\'e ölçeklenir. Sermaye azalan getiriyle birikir ve yılda %4,5 aşınır. Değişiklikler <b>Uygula</b>\'ya basana kadar geçerli olmaz.</p>';
      CW.SECTORS.forEach(function (k) { var cur = Math.round(e.inv[k] * 1000) / 10, v = dinv ? dinv[k] : cur; h += '<label class="f">' + CW.SECTOR_NAMES[k] + ': <b id="pv_inv_' + k + '">%' + CW.fmt(v, 1) + '</b>' + (Math.abs(v - cur) > 0.01 ? ' <span class="chg">şu an %' + CW.fmt(cur, 1) + '</span>' : '') + ' <span class="muted">(çıktı ' + CW.fmt(e.sec[k].out, 1) + ')</span></label><input type="range" data-c="invD" data-k="' + k + '" min="0" max="50" step="0.5" value="' + v + '">'; });
    }
    if (T.cur === 'debt') {
      var dr = CW.Economy.domRate(s), xr = CW.Economy.extRate(s);
      h += '<div class="grid3">' + kpi('İç borç', CW.fmt(e.domDebt, 1) + ' mlr ₽', '', 'GSYH\'nin ' + CW.pct(e.domDebt / (e.gdp * e.P))) + kpi('Dış borç', CW.fmt(e.extDebt || 0) + ' mn $') + kpi('Altın rezervi', CW.fmt(e.gold) + ' ton') + kpi('İç tahvil faizi', CW.pct(dr)) + kpi('Dış kredi maliyeti', CW.pct(xr)) + kpi('Dış borç servisi', CW.fmt(e.trade.debtServ || 0) + ' mn $/yıl') + '</div>';
      h += '<h3>Borç kalemleri</h3><table><tr><th>Alacaklı</th><th class="r">Anapara</th><th class="r">Faiz</th><th class="r">Kalan ay</th><th></th></tr>' + e.debt.map(function (d) { return '<tr><td>' + E(d.lender) + (d.kind === 'ext' ? ' <span class="pill">döviz</span>' : '') + '</td><td class="r">' + CW.fmt(d.principal, d.kind === 'ext' ? 0 : 1) + (d.kind === 'ext' ? ' $' : ' ₽') + '</td><td class="r">' + CW.pct(d.rate) + '</td><td class="r">' + d.left + '</td><td>' + btn('Öde', 'repay', { v: d.id }, d.kind === 'dom' && (e.treasury || 0) < d.principal ? 'Hazinede yeterli ruble yok' : d.kind === 'ext' && e.reserves < d.principal + 100 ? 'Yetersiz döviz rezervi' : null, 'sm sec') + (d.restructured ? '' : btn('Yapılandır', 'restructure', { v: d.id }, null, 'sm sec')) + '</td></tr>'; }).join('') + '</table>';
      h += '<h3>Devlet tahvili ihraç et</h3><div class="row"><input type="number" id="bondAmt" value="5" min="1" step="1" style="width:90px"> milyar ₽ <select id="bondTerm"><option value="60">60 ay</option><option value="120" selected>120 ay</option><option value="240">240 ay</option></select>' + btn('İhraç et', 'bonds') + '</div><div class="muted small">Tahvil bedeli halkın para arzından hazineye geçer; harcanana kadar kıtlık baskısını azaltır, faiz yükü getirir. İç borcu erken kapama hazineden tam anapara ister; otomatik para basılmaz.</div>';
      var credit = CW.Economy.creditTerms(e, B);
      h += '<div class="small">Mevcut piyasa tasarruf kapasitesi: ' + CW.fmt(credit.available, 1) + ' mlr ₽; kredi güveni %' + CW.fmt(credit.confidence * 100) + '. Tek ihraç nominal GSYH’nin %20’sini aşamaz. Hazine: ' + CW.fmt(e.treasury || 0, 1) + ' mlr ₽.</div>';
      h += '<h3>Döviz ve altın</h3><div class="row"><input type="number" id="goldT" value="50" min="1" style="width:80px"> ton ' + btn('Altın sat', 'gold') + '<span class="sp"></span><input type="number" id="grainUsd" value="200" min="10" style="width:90px"> mn $ ' + btn('Tahıl satın al', 'grain') + '</div>';
      h += '<h3>Dış kredi kaynakları</h3><div class="muted small">Krediler diplomatik anlaşma maddesi olarak müzakere edilir. Faiz; rezervler, borç yükü ve güvene bağlıdır.</div>';
      var lenders = Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'SU' && c.gdp > 40 && s.rel[c.id] && s.rel[c.id].SU.trust > -40; }).sort(function (a, b) { return b.gdp - a.gdp; }).slice(0, 8);
      h += lenders.map(function (c) { return '<div class="row small"><span>' + E(c.name) + ' — güven ' + CW.fmt(s.rel[c.id].SU.trust) + ', tahmini faiz ' + CW.pct(CW.Economy.extRate(s, c.id)) + '</span><span class="sp"></span>' + btn('Kredi iste', 'askLoan', { id: c.id }, null, 'sm sec') + '</div>'; }).join('');
      h += '<h3>Dış ticaret (yıllık, mn $)</h3><table>' + [['Enerji ihracatı', e.trade.energyExp], ['Hammadde ihracatı', e.trade.rawExp], ['Makine ve işlenmiş mal ihracatı', e.trade.mfgExp], ['Silah ihracatı', e.trade.armsExp], ['Büyük projelerin döviz getirisi', e.trade.projExp], ['Yurt dışı tesislerin getirisi', e.trade.invExp], ['Anlaşmalı ticaret (net)', e.trade.treatyExp], ['Altın, tahıl ve diğer döviz gelirleri', Math.max(0, (e.trade.exp || 0) - ['energyExp', 'rawExp', 'mfgExp', 'armsExp', 'projExp', 'invExp', 'treatyExp'].reduce(function (a, k) { return a + (e.trade[k] || 0); }, 0))], ['Tahıl ithalatı', -(e.trade.grainImp || 0)], ['Metal ve uranyum ithalatı', -(e.trade.resImp || 0)], ['Makine/teknoloji ithalatı', -(e.trade.machImp || 0)], ['Tüketim malı ithalatı', -(e.trade.consImp || 0)], ['Dış borç servisi', -(e.trade.debtServ || 0)], ['Dış operasyonlar (KGB)', -(e.trade.covert || 0)]].map(function (r) { return '<tr><td>' + r[0] + '</td><td class="r ' + ((r[1] || 0) < 0 ? 'neg' : 'pos') + '">' + CW.fmt(r[1] || 0) + '</td></tr>'; }).join('') + '</table>' + (s.us.cocom ? '<div class="muted small">CoCom ihracat kontrolleri Batı teknoloji ithalatını kısıtlıyor.</div>' : '');
      h += U.oilRiskLine(s);
      var DT = CW.Economy.depTable(s); if (DT.length) { h += '<h3>Ticaret bağımlılığı (kalem ve ortak)</h3><table><tr><th>Kalem</th><th class="r">mn $/yıl</th><th>Başlıca ortaklar (pay · güven)</th><th>Yoğunlaşma</th></tr>' + DT.map(function (r) { return '<tr><td>' + E(r.label) + (r.risk ? ' <span class="pill red">tek ortağa bağımlı</span>' : '') + '</td><td class="r">' + CW.fmt(r.val) + '</td><td class="small">' + r.partners.map(function (p) { return E(CW.cname(s, p.id)) + ' ' + CW.pct(p.sh, 0) + ' · ' + p.trust; }).join(', ') + '</td><td>' + (r.hhi >= 0.35 ? 'yüksek' : r.hhi >= 0.2 ? 'orta' : 'dağınık') + '</td></tr>'; }).join('') + '</table>'; }
      var DPth = CW.Economy.debtPath(s); h += '<h3>İç borç yolu (10 yıl, mevcut politikalarla)</h3><div class="small">Bugün GSYH\'nin ' + CW.ek(CW.pct(DPth.now, 0), 'si') + ' · ortalama faiz ' + CW.pct(DPth.r, 1) + ' · nominal büyüme ' + CW.pct(DPth.g, 1) + ' · faiz dışı denge ' + CW.pct(DPth.pb, 1) + ' → 10 yıl sonra ' + CW.pct(DPth.y10, 0) + (DPth.snow ? ' — faiz büyümeyi aşıyor ve faiz dışı açık var: borç kendi kendini büyütür.' : '.') + (DPth.bad ? ' <span class="pill red">sürdürülemez yol</span>' : '') + '</div>';
    }
    if (T.cur === 'prog') {
      h += U.fcNote;
      h += Object.keys(CW.Economy.PROG).map(function (id) {
        var p = CW.Economy.PROG[id], act = e.programs.filter(function (x) { return x.id === id; })[0];
        var st = act ? '<span class="pill red">Sürüyor: ' + CW.Supply.eta(s, act.left) + ' ay</span>' + (CW.Supply.lateTxt(act) ? ' <b class="neg small">' + E(CW.Supply.lateTxt(act)) + '</b>' : '') : s.flags['prog_' + id] && id !== 'consumer' && id !== 'housing' ? '<span class="pill">Tamamlandı</span>' : btn('Başlat', 'prog', { v: id }, p.req && !p.req(s) ? 'Koşullar henüz oluşmadı' : null);
        var can = !act && !(s.flags['prog_' + id] && id !== 'consumer' && id !== 'housing') && !(p.req && !p.req(s));
        return '<div class="card"><b>' + p.name + '</b> <span class="muted small">' + CW.Supply.eta(s, p.months) + ' ay' + (!act && CW.Supply.eta(s, p.months) > p.months ? ' (metal yetmediği için ' + (CW.Supply.eta(s, p.months) - p.months) + ' ay gecikmeyle)' : '') + ' · ' + p.cost + ' mlr ₽/yıl + ' + p.inv + ' mlr ₽ yatırım · devlet aygıtına yük 2</span><div class="small">' + p.desc + '</div>' + (can ? U.fcShort(CW.Forecast.program(s, id)) : '') + st + '</div>';
      }).join('');
    }
    if (T.cur === 'det') {
      h += '<table><tr><th>Sektör</th><th class="r">Çıktı</th><th class="r">Sermaye</th><th class="r">İş gücü</th><th class="r">Teknoloji</th></tr>' + CW.SECTORS.map(function (k) { var c = e.sec[k]; return '<tr><td>' + CW.SECTOR_NAMES[k] + '</td><td class="r">' + CW.fmt(c.out, 1) + '</td><td class="r">' + CW.fmt(c.K, 0) + '</td><td class="r">%' + CW.fmt(e.lab[k] * 100, 1) + '</td><td class="r">' + CW.fmt(CW.Economy.techMult(s, k), 2) + '</td></tr>'; }).join('') + '</table>';
      h += '<div class="grid3" style="margin-top:8px">' + kpi('İş gücü', CW.fmt(e.labor, 1) + ' mn') + kpi('Merkezî model nüfusu', CW.fmt(CW.Economy.pop(s), 1) + ' mn') + kpi('Para arzı', CW.fmt(e.M, 1) + ' mlr ₽') + kpi('Para fazlası', CW.pct(e.overhang)) + kpi('Fiyat düzeyi', CW.fmt(e.P, 2)) + kpi('Beklentiler', CW.fmt(e.expect, 2), '', 'Halkın beklediği yaşam standardı') + kpi('Hasat çarpanı', CW.fmt(e.harvest || 1, 2)) + kpi('Petrol fiyat endeksi', CW.fmt(e.oilIdx, 2)) + kpi('Tahıl fiyatı', CW.fmt(e.grainPrice, 2)) + '</div>';
      h += '<p class="muted small">Tüm ekonomik katsayılar kalibrasyon değerleridir.</p>';
    }
    return { title: 'Ekonomi ve Planlama', html: h };
  };
  H.kgbUsCrisis = function () { U.res(CW.Victory.kgbDeepen(U.s)); };
  H.fxAuto = function (el) { U.res(CW.FX.setAuto(U.s, el.dataset.v === '1')); };
  H.fxMin = function (el) { var f = CW.FX.init(U.s); U.res(CW.FX.setAuto(U.s, f.auto, +el.dataset.v)); };
  H.fxStrat = function (el) { var f = CW.FX.init(U.s); U.res(CW.FX.setAuto(U.s, f.auto, undefined, el.dataset.v)); };
  H.fxPack = function (el) { U.res(CW.FX.pack(U.s, el.dataset.id, +el.dataset.amt)); };
  H.fxBig = function (el) { U.res(CW.FX.bigStart(U.s, el.dataset.k, el.dataset.id || undefined)); };
  H.fxBank = function () { U.res(CW.FX.bankFound(U.s)); };
  H.oilWeapon = function () { U.res(CW.Influence.oilWeapon(U.s)); };
  H.ecoPkg = function (el) { U.res(CW.Economy.applyPackage(U.s, el.dataset.v)); };
  H.ecoOpt = function (el) { var r = CW.Economy.applyOption(U.s, el.dataset.v); if (r.ok && !r.msg) r.msg = 'Karar uygulandı'; U.res(r); };
  H.ecoProb = function (el) { U.ecoProb = el.dataset.v; U.render(); };
  H.pol = function (el) { U.res(CW.Economy.setPolicy(U.s, el.dataset.k, +el.value)); };
  H.polSel = function (el) { U.res(CW.Economy.setPolicy(U.s, el.dataset.k, +el.value)); };
  H.polChk = function (el) { U.res(CW.Economy.setPolicy(U.s, el.dataset.k, el.checked)); };
  H.share = function () { var sh = {}; document.querySelectorAll('[data-c=share]').forEach(function (x) { sh[x.dataset.k] = +x.value; }); U.res(CW.Economy.setShares(U.s, sh)); };
  H.repay = function (el) { var d=U.s.econ.debt.filter(function(x){return x.id===el.dataset.v;})[0];if(d&&d.kind==='dom'){U.treasuryDraft={kind:'repay',target:'consumer',debt:d.id,amount:d.principal};U.treasuryForecast=null;U.treasuryReviewed=null;U.tab.eco='treasury';U.open('economy');return;}U.res(CW.Economy.repay(U.s, el.dataset.v)); };
  H.restructure = function (el) { U.res(CW.Economy.restructure(U.s, el.dataset.v)); };
  H.bonds = function () { U.res(CW.Economy.issueBonds(U.s, document.getElementById('bondAmt').value, document.getElementById('bondTerm').value)); };
  H.gold = function () { U.res(CW.Economy.sellGold(U.s, document.getElementById('goldT').value)); };
  H.grain = function () { U.res(CW.Economy.buyGrain(U.s, document.getElementById('grainUsd').value)); };
  H.prog = function (el) { U.res(CW.Economy.startProgram(U.s, el.dataset.v)); };
  H.askLoan = function (el) { var id = el.dataset.id; U.draft = { parties: ['SU', id], clauses: [{ type: 'credit', from: id, to: 'SU', amt: 300, rate: Math.round(CW.Economy.extRate(U.s, id) * 1000) / 1000, term: 120, phase: 0 }, { type: 'trade', from: 'SU', to: id, lvl: 1, phase: 0 }], months: 120, name: '' }; U.dEval = null; U.tab.dip = 'editor'; U.open('diplomacy'); };

  // ================= SİYASET =================
  P.politics = function (s) {
    var T = U.tabs('pol', [['reg', 'Rejim'], ['laws', 'Yasalar'], ['pkg', 'Reform paketleri'], ['fac', 'Hizipler'], ['pres', 'Prezidyum'], ['cap', 'Devlet aygıtı']]), h = T.html;
    var heat = function (w) { return w >= 35 ? 'yüksek' : w >= 20 ? 'orta' : 'düşük'; };
    var L = CW.leader(s);
    if (T.cur === 'reg') {
      h += '<div class="card"><div class="muted">Siyasi düzen</div><h2>' + E(CW.Politics.regime(s)) + '</h2><div class="small">Lider: <b>' + E(L.name) + '</b> (' + CW.age(s, L) + ' yaş, sağlık ' + CW.fmt(L.health * 100) + '/100, ' + E(D.factions[L.faction].name) + ')</div></div>';
      h += '<div class="grid3">' + kpi('Halk memnuniyeti', CW.fmt(s.satisfaction), s.satisfaction < 35 ? 'neg' : '') + kpi('Açık protesto', CW.fmt(s.unrest, 1), s.unrest > 15 ? 'neg' : '') + kpi('Devlet kontrolü', CW.fmt(s.control)) + kpi('Parti desteği', CW.fmt(s.partySupport), s.partySupport < 35 ? 'neg' : '') + kpi('Liderlik gücü', CW.fmt(s.power), '', 'Dayatma, tasfiye ve savaş kararları için gerekir; işlem yapınca harcanmaz') + '</div>';
      h += '<div class="card small"><b>Okuma notu:</b> Halkın protesto etmemesi memnun olduğu anlamına gelmez. Devlet kontrolü yüksekken hoşnutsuzluk görünmez kalır; kontrol gevşediğinde birikmiş öfke açığa çıkar. Memnuniyet yaşam standardı/beklenti oranı, kıtlık, gıda, özgürlükler, din politikası ve bölgesel koşullardan hesaplanır.</div>';
      h += spark(s, 'sat', 1, 'Memnuniyet') + spark(s, 'ps', 1, 'Parti desteği') + spark(s, 'ctl', 1, 'Devlet kontrolü');
      if (s.pendingLaws.length) h += '<h3>Uygulamadaki düzenlemeler</h3>' + s.pendingLaws.map(function (p) { return '<div class="small">' + D.laws[p.law].name + ' → ' + D.laws[p.law].levels[p.to] + ' (' + Math.ceil(p.left) + ' ay)</div>' + bar(p.total - p.left, p.total, 'gold'); }).join('');
    }
    if (T.cur === 'laws') {
      h += '<p class="muted small">Aynı ay içinde istediğiniz kadar yasa önerebilirsiniz; soyut bir puan harcanmaz. Gerçek sınırlar: Merkez Komitesi desteği (%45), karşı çıkan hiziplerin tepkisi, kısa sürede çok sayıda tartışmalı reformun parti aygıtını yorması ve devlet aygıtının uygulama kapasitesi. Destek yetersizse 55+ liderlik gücüyle dayatabilirsiniz (karşı çıkanlar sert tepki verir).</p>';
      Object.keys(D.laws).forEach(function (k) {
        var d = D.laws[k], cur = s.laws[k], pend = s.pendingLaws.filter(function (p) { return p.law === k; })[0];
        h += '<div class="card"><div class="row"><b>' + d.name + '</b><span class="sp"></span><span class="pill red">' + d.levels[cur] + '</span></div><div class="muted small">' + d.desc + '</div>' + (k === 'planning' ? U.planLaw(s, cur) : '');
        if (pend) h += '<div class="small">Uygulanıyor → ' + d.levels[pend.to] + ' (' + Math.ceil(pend.left) + ' ay)</div>' + U.lawBack(s, k);
        else [cur - 1, cur + 1].forEach(function (to) {
          if (to < 0 || to >= d.levels.length) return;
          var lsp = CW.Politics.lawSupport(s, k, to), sup = lsp.total, blk = sup < 0.45 && lsp.raw >= 0.45 && lsp.bloc.by.length ? CW.Alliance.blocName(s, lsp.bloc.by[0]) + ' karşı oy veriyor' : null, cost = CW.Politics.lawCost(s, k, to);
          h += '<div class="row small" style="margin-top:4px">' + (to > cur ? '▲ ' : '▼ ') + d.levels[to] + ' — destek %' + CW.fmt(sup * 100) + ', tartışma ' + heat(cost) + ', ' + d.months + ' ay<span class="sp"></span>' + btn('Öner', 'law', { k: k, v: to }, sup < 0.45 ? blk || 'Merkez Komitesi desteği yetersiz' : null, 'sm') + (sup < 0.45 ? btn('Dayat', 'lawForce', { k: k, v: to }, s.power < 55 ? 'Liderlik gücü 55 gerekli' : null, 'sm danger') : '') + btn(U.lawPrev === k + ':' + to ? 'Gizle' : 'Etkisini gör', 'lawPrev', { v: k + ':' + to }, null, 'sm sec') + '</div>';
          if (k === 'planning') h += U.planLaw(s, to);
          h += U.reformLine(s, [{ law: k, to: to }]);
          if (U.lawPrev === k + ':' + to) h += U.lawPreview(s, k, to) + (U.meetBtn ? U.meetBtn('law:' + k + ':' + to, 'Prezidyum bu konuda ne düşünüyor?') : '');
        });
        h += '</div>';
      });
    }
    if (T.cur === 'pkg') {
      D.packages.forEach(function (p) {
        var info = CW.Politics.packageInfo(s, p.id);
        h += '<div class="card"><b>' + p.name + '</b><div class="small">' + p.note + '</div><div class="small">' + Object.keys(p.laws).map(function (k) { return D.laws[k].name + ': ' + D.laws[k].levels[p.laws[k]]; }).join(' · ') + '</div>';
        if (!info.changes.length) h += '<span class="pill">Yürürlükte</span>';
        else h += '<div class="row small">Destek %' + CW.fmt(info.support * 100) + ' · tartışma ' + heat(info.weight) + ' · ' + info.months + ' ay<span class="sp"></span>' + btn('Merkez Komitesi\'ne sun', 'pkg', { v: p.id }, info.support < 0.42 ? 'Destek yetersiz' : null, 'sm') + '</div>' + U.reformLine(s, info.changes);
        h += '</div>';
      });
    }
    if (T.cur === 'fac') {
      var mp = CW.Moments ? CW.Moments.eff(s, 'party') : 0; if (mp) h += '<div class="small">Büyük anların kalıcı katkısı: parti desteği <b class="pos">+' + CW.fmt(mp) + '</b></div>'; // V0.10.4
      Object.keys(D.factions).forEach(function (f) {
        var F = s.factions[f], tg = CW.Politics.factionTarget(s, f);
        h += '<div class="card"><div class="row"><b style="color:' + D.factions[f].color + '">' + D.factions[f].name + '</b><span class="sp"></span><span class="small">MK ağırlığı %' + CW.fmt(F.str * 100) + '</span></div><div class="small muted">' + D.factions[f].likes + '</div><div class="small">Lidere onay: <b>' + CW.fmt(F.app) + '</b> (eğilim ' + CW.fmt(tg.t) + ')</div>' + bar(F.app, 100) + '<details><summary class="small">Neden?</summary>' + whyList(tg.why) + '</details></div>';
      });
    }
    if (T.cur === 'pres') {
      if (CW.Ministers) { var RV = CW.Ministers.rivalry(s); h += '<div class="card small"><b>İç rekabet</b> — düzey ' + (RV.r >= 0.4 ? 'yüksek' : RV.r >= 0.2 ? 'orta' : 'düşük') + ' (' + CW.fmt(RV.r * 100) + '/100). ' + (RV.why.length ? 'Kaynaklar: ' + RV.why.slice(0, 5).map(function (w) { return E(w[0]); }).join(', ') + '.' : 'Belirgin bir rekabet kaynağı yok.') + (s.power > 90 ? ' Liderlik gücü 90\'ın üstünde: güç yavaş aşınır.' : '') + (RV.disputes.length ? '<div>Kurumlar arası gerilimler: ' + RV.disputes.map(function (x) { return E(x.t); }).join('; ') + '.</div>' : '') + '<div class="muted">Bakanların yeteneği kurumun kapasitesini değil, tavsiyelerinin kalitesini, raporlarının güvenilirliğini ve yetki devredildiğinde yapılan seçimleri belirler. Sağlığı kötü bakan seyrek ve daha az güvenilir rapor verir.</div></div>'; }
      if (U.meetBtn) h += '<div class="row">' + U.meetBtn('leader') + '</div>'; // V0.10
      if (U.lineBlock) h += U.lineBlock(s) + U.cadreBlock(s); // V0.10.3
      if (U.pactBlock) h += U.pactBlock(s);
      h += '<p class="muted small">Prezidyum üyeleri halef adaylarıdır. Her üyenin kişisel bir hedefi var: liderliğe oynamak, kurumunu büyütmek, rakibini düşürmek, emekliliği beklemek ya da kariyerini korumak. Hedef, üye en az bir yıl Prezidyum\'da kaldıysa ya da güvenlik başkanı size sadıksa (60+) görünür. Liderliğe oynayanların desteği, liderlik gücünüz ve parti desteğiniz düştükçe, beş yıllık plan başarısız oldukça büyür.</p><table><tr><th>Üye</th><th>Hizip</th><th class="r">Yaş</th><th class="r">Sadakat</th><th>Kişisel hedef</th><th></th></tr>';
      s.presidium.forEach(function (id) { var c = s.chars[id]; if (!c) return; h += '<tr><td><span class="ptin">' + CW.Portrait.char(s, c, 26, 32) + '</span>' + E(c.name) + (c.id === s.leaderId ? ' <span class="pill red">lider</span>' : '') + (c.fict ? ' <span class="pill">kurgusal</span>' : '') + '<div class="muted small">' + (c.office ? E(s.inst[c.office].name) : E(c.note)) + '</div></td><td class="small">' + D.factions[c.faction].name + '</td><td class="r">' + CW.age(s, c) + '</td><td class="r">' + CW.fmt(c.loyal) + '</td><td class="small">' + (U.goalCell ? U.goalCell(s, c) : '') + '</td><td>' + (c.id !== s.leaderId ? btn('Uzaklaştır', 'demote', { v: id }, CW.Alliance ? CW.Alliance.veto(s, id) : null, 'sm sec') + (CW.Alliance && CW.Alliance.removeNote(s, id) ? '<div class="muted small">' + E(CW.Alliance.removeNote(s, id)) + '</div>' : '') + btn('Tutuklat', 'arrest', { v: id }, s.laws.security >= 2 ? 'Yasal sınırlar' : CW.Alliance ? CW.Alliance.veto(s, id) : null, 'sm danger') : '') + '</td></tr>'; });
      h += '</table><h3>Prezidyum\'a alınabilecekler</h3><table>';
      CW.Politics.available(s).filter(function (c) { return s.presidium.indexOf(c.id) < 0 && CW.age(s, c) >= 35; }).sort(function (a, b) { return b.sk.adm - a.sk.adm; }).slice(0, 12).forEach(function (c) { h += '<tr><td>' + E(c.name) + '<div class="muted small">' + D.factions[c.faction].name + ' · yön. ' + c.sk.adm + ' · ' + CW.age(s, c) + ' yaş</div></td><td>' + btn('Prezidyum\'a al', 'promote', { v: c.id }, null, 'sm') + '</td></tr>'; });
      h += '</table>';
    }
    if (T.cur === 'cap') h += U.capBlock(s);
    return { title: 'İç Siyaset', html: h };
  };
  U.capBlock = function (s) {
    var st = CW.Cap.state(s), it = CW.Cap.items(s), h = '';
    h += '<div class="grid3">' + kpi('Uygulama kapasitesi', CW.fmt(st.cap, 1)) + kpi('Mevcut yük', CW.fmt(st.load, 1), st.over ? 'neg' : '') + kpi('Uygulama hızı', '%' + CW.fmt(st.speed * 100), st.speed < 1 ? 'neg' : 'pos') + '</div>';
    h += bar(st.load, st.cap * 1.5, st.over ? '' : 'slate');
    if (st.aged > 0) h += '<p class="small neg" id="capAged">Lider yaşlı ve hasta: kararlar onayda bekliyor, uygulamalar %' + CW.fmt(st.aged * 100) + ' yavaş. Lider değişince kalkar.</p>';
    h += '<p class="small">Devlet aygıtı aynı anda yürüttüğü işlerle yüklenir. Yük kapasiteyi aşarsa hiçbir karar engellenmez; reformlar, programlar ve projeler orantılı olarak <b>yavaşlar</b>. Diplomasi, dış yardım ve kuruluş yönetimi yük oluşturmaz. Kapasite kurumsaldır: kurumlara verilen yetki, devlet kontrolü ve bilgisayar teknolojisiyle artar (bakanın yeteneği kapasiteyi değil, tavsiye ve seçimlerin kalitesini belirler).</p>';
    h += '<h3>Devam eden işler</h3>' + (it.length ? '<table><tr><th>İş</th><th class="r">Yük</th></tr>' + it.map(function (x) { return '<tr><td>' + E(x.label) + '</td><td class="r">' + CW.fmt(x.load, 1) + '</td></tr>'; }).join('') + '</table>' : '<p class="muted">Yok.</p>');
    return h;
  };
  // V0.11.3: ekonomik reformun sancısı ve kazancın yerleşme süresi
  U.reformLine = function (s, L) {
    var v = CW.Reform.preview(s, L); if (!v.add) return ''; var d = v.pain - v.was, busy = v.now >= 1;
    return '<div class="' + (v.pain <= -10 ? 'warnline ' : 'muted ') + 'small">Geçiş sancısı: memnuniyet ' + CW.fmt(d, 1) + ' puan' + (busy ? ' (süren reformlarla toplam ' + CW.fmt(v.pain, 1) + ')' : '') + '; birkaç yılda söner. Verim kazancı yaklaşık ' + CW.fmt(Math.max(1, CW.Reform.months({ econ: { trans: v.now + v.add } }) / 12)) + ' yılda yerleşir.' + (v.pain <= -10 ? ' Araya zaman koymak ya da sosyal harcamayı artırmak sancıyı azaltır.' : '') + '</div>';
  };
  // V0.11.3: refah karşılaştırması, kalem kalem
  U.welfTable = function (s) {
    var v = CW.Welfare.view(s), f = function (x) { return CW.fmt(x, 1); };
    return '<details><summary class="small">Refah puanı: biz ' + f(v.su) + ', ABD ' + f(v.us) + '</summary><table class="small"><tr><th></th><th class="r">Biz</th><th class="r">ABD</th><th class="r">En çok</th></tr>' + v.rows.map(function (r) { return '<tr><td>' + E(r.name) + '</td><td class="r ' + (r.su >= r.us ? 'pos' : '') + '">' + f(r.su) + '</td><td class="r">' + f(r.us) + '</td><td class="r muted">' + r.max + '</td></tr>'; }).join('') + '</table><div class="small muted">Gelirde ABD\'yi geçersek bu kalem ' + CW.fmt(v.live) + ' puana kadar çıkabilir; ABD\'nin geliri her zaman ' + v.rows[0].max + ' puandır.</div>' + (v.bloc ? '<div class="small muted">Kişi başı gelirimiz uydularımızın ortalamasının %' + CW.fmt(v.bloc * 100) + ' kadarı.</div>' : '') + '</details>';
  };
  U.lawBack = function (s, k) {
    var w = CW.Politics.withdrawInfo(s, k); if (!w) return '';
    return '<div class="row small" style="margin-top:4px"><span class="muted">' + (w.laws.length > 1 ? 'Reform paketinin parçası: ' + w.laws.length + ' düzenleme birlikte düşer. ' : '') + 'Geri çekerseniz liderlik gücü −' + CW.fmt(w.power) + (w.angry.length ? '; kırılan hizipler: ' + E(w.angry.join(', ')) : '') + '.</span><span class="sp"></span>' + btn('Geri çek', 'lawBack', { k: k }, null, 'sm sec') + '</div>';
  };
  H.lawBack = function (el) { U.res(CW.Politics.withdrawLaw(U.s, el.dataset.k)); };
  H.law = function (el) { U.res(CW.Politics.proposeLaw(U.s, el.dataset.k, +el.dataset.v)); };
  H.lawForce = function (el) { if (!U.conf('Bu yasa Merkez Komitesi çoğunluğuna rağmen dayatılacak. Karşı çıkan hizipler öfkelenecek. Emin misiniz?')) return; U.res(CW.Politics.proposeLaw(U.s, el.dataset.k, +el.dataset.v, true)); };
  H.pkg = function (el) { U.res(CW.Politics.enactPackage(U.s, el.dataset.v)); };
  H.demote = function (el) { U.res(CW.Politics.demote(U.s, el.dataset.v, false)); };
  H.arrest = function (el) { if (!U.conf('Siyasi tutuklama tüm kadrolarda korku ve kin yaratır. Devam edilsin mi?')) return; U.res(CW.Politics.demote(U.s, el.dataset.v, true)); };
  H.promote = function (el) { U.res(CW.Politics.promote(U.s, el.dataset.v)); };

  // ================= CUMHURİYETLER =================
  // V0.6: rakiplerin stratejisi
  U.rivalBlock = function (s) {
    if (!CW.Rivals) return ''; var u = s.us, D = CW.Rivals.DOCTRINES[u.doctrine || 'massive'], ch = s.china;
    var h = '<h3>Rakiplerin stratejisi</h3><div class="grid2">' + kpi('ABD doktrini', D.name, u.doctrine === 'reagan' ? 'neg' : u.doctrine === 'detente' ? 'pos' : '', D.desc) +
      kpi('Çin\'in çizgisi', ch ? CW.Rivals.CHSTRAT[ch.strat] : '—', ch && (ch.strat === 'rival' || ch.strat === 'split' || ch.strat === 'opening') ? 'neg' : '', 'Mao hayattayken destalinizasyon, basın serbestliği ve ABD ile yumuşama ilişkiyi bozar; Mao sonrası pragmatizm normalleşmeye kapı açar.') + '</div>';
    var notes = [];
    if (s.flags.sdi) notes.push('ABD Stratejik Savunma Girişimi yürütüyor' + (s.flags.sdiAnswer && s.flags.sdiAnswer !== 'none' ? '' : ' — yanıt verilmedi: caydırıcılığımız %15 zayıf sayılıyor'));
    if (s.flags.oilWar && s.t - s.flags.oilWar < 120) notes.push('Petrol fiyatı savaşı: enerji ihracatı gelirleri düşük');
    if (s.flags.usChina) notes.push('Washington–Pekin yakınlaşması sürüyor');
    var reb = Object.values(s.countries).filter(function (c) { return c.alive && /^MUJ_/.test(c.id); });
    if (reb.length) notes.push('ABD destekli direniş: ' + reb.map(function (c) { return E(c.name.replace(/ direniş cephesi$/, '')); }).join(', '));
    if (notes.length) h += '<div class="card small">' + notes.join('<br>') + '</div>';
    return h;
  };
  U.empireBlock = function (s, full) {
    if (!CW.Empire) return ''; var m = CW.Empire.summary(s);
    if (!full && !m.n && m.contain < 0.3 && !m.hot) return '';
    var h = '<h3>Birlik yönetimi</h3><div class="grid3">' + kpi('Yeni cumhuriyetler', m.n + (m.recent ? ' (10 yılda ' + m.recent + ')' : ''), m.recent >= 3 ? 'neg' : '', 'Son 10 yıldaki her katılım sıradaki katılımı zorlaştırır (genişleme yorgunluğu)') +
      kpi('Koordinasyon yükü', CW.fmt(m.coord, 1), m.coord > 3 ? 'neg' : '', 'Devlet aygıtı kapasitesinden düşer: yeni cumhuriyet başına 0,5; gergin anlaşmazlık başına 0,4') +
      kpi('Yönetim gideri', CW.fmt(m.admin, 2) + ' mlr ₽', '', 'Yeni cumhuriyet sayısıyla artan oranda büyür') +
      kpi('Gergin anlaşmazlıklar', m.hot + (m.worst ? ' · en yüksek ' + CW.fmt(m.worst.lv) : ''), m.hot ? 'neg' : '', m.worst ? s.reps[m.worst.a].name + ' – ' + s.reps[m.worst.b].name + ': ' + m.worst.what : '') +
      kpi('ABD çevreleme baskısı', CW.fmt(m.contain, 1) + (m.cocom ? ' · CoCom' : ''), m.contain > 2 ? 'neg' : '', 'Genişlemeyle artar: komşulara yardım ve üs, ayrılıkçılara gizli destek; 2\'yi aşınca teknoloji ambargosu') +
      kpi('Temsil edilen cumhuriyet', m.voice + '/6', '', 'Temsil güveni artırır, ret küskünlük doğurur') + '</div>';
    if (m.ins.length) h += '<div class="card small neg"><b>Silahlı direniş:</b> ' + m.ins.map(E).join(', ') + '. Kayıplar, güvenlik gideri ve devlet aygıtı yükü doğuruyor.</div>';
    return h;
  };
  P.republics = function (s) {
    var reps = Object.values(s.reps), h = '<p class="muted small">16 Sovyet cumhuriyeti (1953) ve RSFSR\'nin 9 şematik bölgesi (Kırım 1953\'te RSFSR Güney bölgesine bağlı). Rusya dışındaki cumhuriyetler tek yönetim birimidir. Haritada "SSCB iç yönetimi" modu bu verileri gösterir.</p>' + U.empireBlock(s, true) + (U.demoLine ? U.demoLine(s) : '');
    h += '<table><tr><th>Bölge</th><th class="r">Nüfus</th><th class="r">Memn.</th><th class="r">Güven</th><th class="r">Ulusal</th><th class="r">Refah</th><th class="r">Protesto</th></tr>';
    reps.sort(function (a, b) { return (a.status === 'member' ? 0 : 1) - (b.status === 'member' ? 0 : 1) || a.sat - b.sat; }).forEach(function (r) {
      h += '<tr class="click" data-a="side" data-v="republic" data-id="' + r.id + '"><td>' + E(r.name) + (r.status !== 'member' ? ' <span class="pill">ayrıldı</span>' : CW.Merge.done(r) ? ' <span class="pill">Rusya\'ya bağlı</span>' : '') + '</td><td class="r">' + CW.fmt(r.pop, 1) + '</td><td class="r ' + (r.sat < 35 ? 'neg' : '') + '">' + CW.fmt(r.sat) + '</td><td class="r">' + CW.fmt(r.trust) + '</td><td class="r ' + (r.nat > 55 ? 'neg' : '') + '">' + CW.fmt(r.nat) + '</td><td class="r">' + CW.fmt(r.wealth * 100) + '</td><td class="r">' + CW.fmt(r.protest * 100) + '</td></tr>';
    });
    return { title: 'Cumhuriyetler ve Bölgeler', html: h + '</table>' };
  };
  P.republic = function (s, a) {
    var r = s.reps[a.id]; if (!r) return { title: 'Bölge', html: 'Bulunamadı' };
    var e = s.econ, share = function (k) { return CW.pct(r.w[k] / CW.sum(Object.values(s.reps).filter(function (x) { return x.status === 'member'; }), function (x) { return x.w[k]; }), 0); };
    var h = '<div class="muted">' + E(r.culture) + (r.how ? ' · Katılım: ' + (r.how === 'voluntary' ? 'gönüllü' : 'ilhak') : '') + '</div>';
    h += '<div class="grid3">' + kpi('Nüfus', CW.fmt(r.pop, 1) + ' mn') + kpi('Memnuniyet', CW.fmt(r.sat)) + kpi('Merkeze güven', CW.fmt(r.trust)) + kpi('Ulusal hareket', CW.fmt(r.nat)) + kpi('Refah', CW.fmt(r.wealth * 100)) + kpi('Protesto', CW.fmt(r.protest * 100)) + ((r.resist || 0) > 0.15 ? kpi('Silahlı direniş', '%' + CW.fmt(r.resist * 100), 'neg') : '') + kpi('Özerklik', ['Standart', 'Genişletilmiş', 'Geniş'][r.autonomy]) + kpi('Bölgesel yatırım', r.invest + '/3') + kpi('Hasat', CW.fmt(r.harvest, 2)) + '</div>';
    if (r.econ) {
      var UN = CW.Union, g = UN.gdpR(r), Pp = s.econ.P, ux = r.econ;
      h += '<h3>Bölgesel ekonomi (ayrı hesap)</h3><div class="grid3">' + kpi('Yerel yaşam standardı', CW.fmt(ux.ls, 2), ux.ls < ux.expect ? 'neg' : 'pos', 'Katılım anı = 1,00; beklenti ' + CW.fmt(ux.expect, 2)) + kpi('Entegrasyon', '%' + CW.fmt(ux.integ * 100), '', 'Arttıkça hem Moskova\'ya akış hem Birlik koşullarının etkisi büyür') + kpi('Yerel GSYH', CW.fmt(ux.gdp, 1) + ' mlr $') + '</div>';
      h += '<table class="fc"><tr><td>Birlik ekonomisine mal ve hammadde akışı</td><td class="r pos">+' + CW.fmt(g * UN.share(r), 2) + ' birim/yıl</td></tr><tr><td>Bütçe geliri</td><td class="r pos">+' + CW.fmt(g * UN.revShare(r) * Pp, 2) + ' mlr ₽</td></tr>' + (UN.fx(r) >= 1 ? '<tr><td>Döviz (' + (ux.oil ? 'petrol' : 'ihracat') + ')</td><td class="r pos">+' + CW.fmt(UN.fx(r)) + ' mn $</td></tr>' : '') + '<tr><td>Kalkınma aktarımı</td><td class="r neg">−' + CW.fmt(g * UN.TRANSFER[ux.transfer] * Pp, 2) + ' mlr ₽</td></tr><tr><td>Güvenlik ve yönetim</td><td class="r neg">−' + CW.fmt(g * UN.secShare(r) * Pp, 2) + ' mlr ₽</td></tr></table>';
      h += '<label class="f">Moskova\'dan kalkınma aktarımı</label><select data-c="repTransfer" data-id="' + r.id + '">' + UN.TRANSFER_NAMES.map(function (n, i) { return '<option value="' + i + '"' + (ux.transfer === i ? ' selected' : '') + '>' + n + ' (yerel GSYH\'nin %' + CW.ek(CW.fmt(UN.TRANSFER[i] * 100), 'si') + ')</option>'; }).join('') + '</select><div class="hint">Aktarım yerel yaşam standardını ve memnuniyeti yükseltir; bütçeye yük olur. Bölgesel yatırım entegrasyonu ve yerel büyümeyi hızlandırır.</div>';
    } else h += '<h3>Ekonomik katkı (ulusal pay)</h3><div class="small">Tarım ' + share('agri') + ' · Enerji ' + share('energy') + ' · Ağır sanayi ' + share('heavy') + ' · Tüketim ' + share('consumer') + '</div>';
    if (U.repInvest) h += U.repInvest(s, r);
    h += '<div class="card small"><b>Yerel ihtiyaçlar:</b> ' + [r.wealth < 0.45 ? 'altyapı ve konut yatırımı' : null, r.nat > 40 ? 'dil ve kültür hakları, özerklik' : null, r.sat < 40 ? 'tüketim malı ve gıda arzı' : null, /Müslüman|Katolik|Lüteriyen|Apostolik|Gürcü/.test(r.culture) && s.laws.religion < 2 ? 'din özgürlüğü' : null].filter(Boolean).join(', ') + '</div>';
    if (CW.Empire && !/^R_/.test(r.id)) {
      var EM = CW.Empire, pf = EM.prof(r), ds = EM.repDispute(s, r.id);
      h += '<h3>Kimlik ve Birlik içindeki yeri</h3><table class="facts"><tr><td>Din</td><td>' + EM.RELN[pf.rel] + '</td></tr><tr><td>Köylü nüfus</td><td>%' + CW.fmt(pf.agr * 100) + '</td></tr><tr><td>Rusçadan dil/kültür uzaklığı</td><td>' + ['düşük', 'orta', 'yüksek'][pf.lang > 0.7 ? 2 : pf.lang > 0.4 ? 1 : 0] + '</td></tr>' + (pf.west ? '<tr><td>Kendini kıyasladığı yer</td><td>Batı Avrupa</td></tr>' : '') + '<tr><td>Birlik yönetiminde temsil</td><td>' + (r.voice ? 'var (' + CW.dateStr(r.voice.t) + ')' : r.refused !== undefined && s.t - r.refused < 60 ? 'talebi reddedildi' : 'yok') + '</td></tr>' + (r.joined !== undefined ? '<tr><td>Katılım</td><td>' + CW.dateStr(r.joined) + '</td></tr>' : '') + '</table>';
      if (ds.length) h += '<h4>Komşu cumhuriyetlerle anlaşmazlıklar</h4><table>' + ds.map(function (d) { var o = s.reps[d.a === r.id ? d.b : d.a]; return '<tr><td>' + E(o.name) + ' — ' + E(d.what) + '</td><td class="r ' + (d.lv > 25 ? 'neg' : '') + '">' + CW.fmt(d.lv) + '</td><td>' + btn('Ortak komisyon', 'empCom', { k: d.k }, d.lv < 8 ? 'Gerginlik düşük' : null, 'sec') + '</td></tr>'; }).join('') + '</table><div class="hint">Gerginlik 25\'i geçince Moskova\'dan hakemlik istenir. Milliyetçilik, hoşnutsuzluk ve basın serbestliği gerginliği artırır.</div>';
    }
    if (r.status === 'member') {
      h += '<h3>Eylemler</h3><label class="f">Bölgesel yatırım programı (yılda ~' + CW.fmt(0.25 * Math.max(0.5, r.pop / 10), 2) + ' mlr ₽ / düzey)</label><select data-c="repInv" data-id="' + r.id + '">' + [0, 1, 2, 3].map(function (i) { return '<option value="' + i + '"' + (r.invest === i ? ' selected' : '') + '>Düzey ' + i + '</option>'; }).join('') + '</select><div class="row" style="margin-top:6px">' +
        btn('Özerkliği genişlet', 'repAut', { id: r.id }, r.autonomy >= 2 ? 'Azami' : null) + btn('Dil ve kültür hakları', 'repCul', { id: r.id }, r.lang ? 'Tanındı' : null) + (CW.Empire && !/^R_/.test(r.id) ? btn('Birlik yönetiminde temsil', 'empVoice', { id: r.id }, r.voice ? 'Temsil ediliyor' : CW.Merge.done(r) ? 'Rusya\'ya bağlı; ayrı temsil edilmiyor' : null) : '') + btn('Protestoları bastır', 'repRep', { id: r.id }, s.laws.security >= 3 ? 'Meclis denetimi' : null, 'danger') + btn('Haritada göster', 'focus', { v: r.terr }, null, 'sec') + '</div>';
    }
    if (U.mergeBlock) h += U.mergeBlock(s, r);
    return { title: r.name, html: h };
  };
  H.repTransfer = function (el) { U.res(CW.Union.setTransfer(U.s, el.dataset.id, +el.value)); };
  H.repInv = function (el) { U.res(CW.Politics.repInvest(U.s, el.dataset.id, +el.value)); };
  H.empVoice = function (el) { U.res(CW.Empire.grantVoice(U.s, el.dataset.id)); };
  H.empCom = function (el) { U.res(CW.Empire.commission(U.s, el.dataset.k)); };
  H.repAut = function (el) { U.res(CW.Politics.repAutonomy(U.s, el.dataset.id)); };
  H.repCul = function (el) { U.res(CW.Politics.repCulture(U.s, el.dataset.id)); };
  H.repRep = function (el) { U.res(CW.Politics.repRepress(U.s, el.dataset.id)); };

  // ================= KURUMLAR =================
  P.institutions = function (s) {
    var h = '<p class="muted small">Bakanlıklar rutin kararları otomatik verebilir. Geniş yetki verimliliği ve uygulama kapasitesini artırır ama denetimi azaltır; sıkı kontrol sadakati artırır ama kapasiteyi düşürür. Savaş, büyük borçlanma, rejim değişikliği ve ilhak her zaman sizin onayınızı gerektirir. Kısa sürede çok sayıda görevden alma, parti aygıtını huzursuz eder.</p>';
    h += '<h3>Bakanların gündemi</h3>' + CW.Politics.cabinet(s).map(function (m) { return '<div class="row small" style="padding:3px 0;border-bottom:1px dotted var(--line)"><b style="min-width:150px">' + m.title + '</b><span style="flex:1">' + E(m.name) + ': ' + E(m.txt) + '</span></div>'; }).join('') + '<h3>Atamalar ve yetki</h3>';
    Object.keys(s.inst).forEach(function (k) {
      var I = s.inst[k], c = s.chars[I.head], sk = D.institutions[k].skill;
      h += '<div class="card"><div class="row"><b>' + E(I.name) + '</b><span class="sp"></span>' + (k !== 'party' ? '<label class="small"><input type="checkbox" data-c="instAuto" data-k="' + k + '"' + (I.auto ? ' checked' : '') + '> Rutin otomasyon</label>' : '') + '</div>';
      h += c ? '<div class="small" style="display:flex;gap:8px;align-items:center">' + CW.Portrait.char(s, c, 34, 42) + '<span>Başkan: <b>' + E(c.name) + '</b> · yetenek ' + c.sk[sk] + '/10 · sadakat ' + CW.fmt(c.loyal) + ' · ' + CW.age(s, c) + ' yaş · ' + D.factions[c.faction].name + '</span></div>' : '<div class="small neg">Makam boş</div>';
      h += '<div class="row small" style="margin-top:4px">Yetki: ' + ['Sıkı kontrol', 'Dengeli', 'Geniş yetki'].map(function (t, i) { return btn(t, 'instAut', { k: k, v: i }, null, 'sm ' + (I.autonomy === i ? '' : 'sec')); }).join('') + '</div>';
      var cands = CW.Politics.available(s).filter(function (x) { return x.id !== I.head && (x.id !== s.leaderId || k === 'party'); }).sort(function (a, b) { return b.sk[sk] - a.sk[sk]; }).slice(0, 10);
      h += '<div class="row small" style="margin-top:4px"><select id="ap_' + k + '">' + cands.map(function (x) { return '<option value="' + x.id + '">' + E(x.name) + ' — ' + x.sk[sk] + '/10, sadakat ' + CW.fmt(x.loyal) + (x.office ? ' (' + E(s.inst[x.office].name) + ')' : '') + '</option>'; }).join('') + '</select>' + btn('Ata', 'appoint', { k: k }, CW.Politics.appointWhy(s, k), 'sm') + '</div></div>';
    });
    return { title: 'Devlet Kurumları', html: h };
  };
  H.instAuto = function (el) { U.res(CW.Politics.setAuto(U.s, el.dataset.k, el.checked)); };
  H.instAut = function (el) { U.res(CW.Politics.setAutonomy(U.s, el.dataset.k, +el.dataset.v)); };
  H.appoint = function (el) { var k = el.dataset.k; U.res(CW.Politics.appoint(U.s, k, document.getElementById('ap_' + k).value)); };

  // ================= BİLDİRİMLER VE KARARLAR =================
  P.notes = function (s) {
    var h = '<div class="row"><span class="muted">' + s.notes.filter(function (n) { return !n.read; }).length + ' okunmamış</span><span class="sp"></span>' + btn('Tümünü okundu say', 'readAll', {}, null, 'sm sec') + '</div>';
    var notePt = function (n) {
      if (n.kind === 'warn' && s.warn && n.link) { var e = s.warn.list[n.link.slice(5)], ch = e && e.min && s.chars[e.min]; return ch ? CW.Portrait.char(s, ch, 26, 32) : ''; }
      var m = /^ABD seçimleri: (.+)$/.exec(n.title || ''); if (m && CW.Portrait.usId) { var pid = (CW.DATA.usPool.filter(function (p) { return p.name === m[1]; })[0] || {}).id; return CW.Portrait.byId(CW.Portrait.usId(null, pid || '', m[1]), 26, 32); }
      return '';
    };
    h += s.notes.slice(0, 120).map(function (n) { var np = notePt(n); return '<div class="news' + (np ? ' npt' : '') + '" style="' + (n.read ? 'color:var(--ink3)' : '') + '">' + (np ? '<span class="ptin">' + np + '</span>' : '') + '<div class="d">' + CW.dateStr(n.t) + (n.critical ? ' · <b class="neg">KRİTİK</b>' : '') + '</div><div class="h">' + (n.read ? '' : '● ') + E(n.title) + '</div>' + (n.text ? '<div class="small">' + E(n.text) + '</div>' : '') + (n.link ? btn(/^map:/.test(n.link) ? 'Haritada göster' : 'Aç', 'link', { id: n.id }, null, 'sm sec') : '') + '</div>'; }).join('');
    return { title: 'Bildirim Merkezi', html: h };
  };
  // V0.4: seçenekler doğrudan dosyanın altında (teklif ve savaş dosyaları ayrıntı ister)
  U.inlineOpts = function (s, d) {
    if (d.prop || d.kind === 'war') return btn('Ayrıntıları aç', 'openDec', { id: d.id }, null, 'sm');
    var opts = CW.Events.options(s, d);
    return '<div class="iopts">' + opts.map(function (o, i) { return '<button class="btn sm ' + (o.danger ? 'danger' : 'sec') + '" data-a="choose" data-id="' + d.id + '" data-v="' + i + '"' + (o.why ? ' disabled title="' + E(o.why) + '"' : o.now || o.later ? ' title="' + E([o.now, o.later].filter(Boolean).join(' ')) + '"' : '') + '>' + E(o.t) + '</button>' + (o.why ? '<span class="diswhy">' + E(o.why) + '</span>' : ''); }).join('') + '</div>';
  };
  P.decisions = function (s) {
    if (!s.decisions.length) return { title: 'Karar Dosyaları', html: '<p class="muted">Bekleyen dosya yok.</p>' };
    var h = s.decisions.slice().sort(function (a, b) { return (b.critical ? 1 : 0) - (a.critical ? 1 : 0) || a.deadline - b.deadline; }).map(function (d) { return '<div class="card ' + (d.critical ? 'bad' : 'warn') + '"><div class="row"><b>' + E(d.title) + '</b><span class="sp"></span><span class="muted small">' + CW.dayStr(d.t, d.day) + '</span>' + (d.critical ? '<span class="pill red">kritik</span>' : '<span class="pill">son: ' + CW.dateStr(d.deadline) + '</span>') + '</div><div class="small">' + E(d.text) + '</div>' + (U.ruleBox && !d.prop ? U.ruleBox(s, d) : '') + U.inlineOpts(s, d) + '</div>'; }).join('');
    return { title: 'Karar Dosyaları', html: h };
  };
  // ================= DOSYALAR =================
  P.files = function (s) {
    var T = U.tabs('files', [['dec', 'Karar dosyaları (' + s.decisions.length + ')'], ['warn', 'Erken uyarı (' + (CW.Warn ? CW.Warn.count(s) : 0) + ')'], ['notes', 'Bildirimler'], ['news', 'Dünya haberleri'], ['press', 'Dünya basını'], ['rep', 'Bakanlık raporları'], ['gloss', 'Kavramlar']]), h = T.html;
    if (T.cur === 'dec') h += P.decisions(s).html + (U.ruleBlock ? U.ruleBlock(s) : '') + (U.routBlock ? U.routBlock(s) : '');
    if (T.cur === 'warn' && U.warnPanel) h += U.warnPanel(s);
    if (T.cur === 'notes') h += P.notes(s).html;
    if (T.cur === 'news') { U.tab.news = 'world'; h += P.news(s).html.replace(/^<div class="tabs">.*?<\/div>/, ''); }
    if (T.cur === 'rep') { U.tab.news = 'rep'; h += P.news(s).html.replace(/^<div class="tabs">.*?<\/div>/, ''); }
    if (T.cur === 'press' && U.pressBlock) h += U.pressBlock(s); // V0.10
    if (T.cur === 'gloss' && U.glossBlock) h += U.glossBlock();
    return { title: 'Dosyalar ve Haberler', html: h };
  };
  // ================= GENEL BAKIŞ =================
  U.ovOpen = {};
  U.ovSec = function (k, title, body, def) {
    if (!body) return '';
    var open = U.ovOpen[k] === undefined ? def : U.ovOpen[k];
    return '<details class="ovsec" data-k="' + k + '"' + (open ? ' open' : '') + '><summary>' + E(title) + '</summary>' + body + '</details>';
  };
  document.addEventListener('toggle', function (e) { var d = e.target; if (d && d.classList && d.classList.contains('ovsec')) U.ovOpen[d.dataset.k] = d.open; }, true);
  P.overview = function (s) {
    var T = U.tabs('ov', [['state', 'Devletin durumu'], ['room', 'Durum odası'], ['review', 'Aylık değerlendirme']]), h = T.html, e = s.econ, L = CW.leader(s);
    if (T.cur === 'state') {
      // V0.8.3: üstte rehber, öncelikler ve temel göstergeler; geri kalan bölümler açılır-kapanır (açık/kapalı durumu oturum boyunca hatırlanır)
      if (U.topRow) h += U.topRow(s); // V0.10.5
      if (U.guideBlock) h += U.guideBlock(s);
      if (U.prioBlock) h += U.prioBlock(s);
      if (U.wantLine) h += U.wantLine(s); // V0.10.2
      h += '<div class="lead">' + E(CW.Politics.regime(s)) + ' — ' + E(L.name) + ' (' + CW.age(s, L) + ' yaş)</div>';
      h += '<div class="grid3">' + kpi('Yıllık büyüme', CW.pct(e.growth), e.growth < 0.02 ? 'neg' : 'pos') + kpi('Yaşam standardı', CW.fmt(e.ls, 2)) + kpi('Halk memnuniyeti', CW.fmt(s.satisfaction)) + kpi('Parti desteği', CW.fmt(s.partySupport)) + kpi('Devlet kontrolü', CW.fmt(s.control)) + kpi('Liderlik gücü', CW.fmt(s.power)) + kpi('Döviz rezervi', CW.fmt(e.reserves) + ' mn $') + kpi('Uluslararası gerilim', CW.fmt(s.tension)) + kpi('Çekicilik', CW.fmt(s.culture.soft)) + '</div>';
      var sec0 = h; h = '';
      if (s.bloc && s.bloc.su !== undefined) h += '<h3>Blok gücü</h3><div class="grid3">' + kpi('Moskova\'nın etki alanı', '%' + CW.fmt(s.bloc.su * 100), '', 'Statülere göre ağırlıklı, dünya GSYH\'si payı (başlangıç %' + CW.fmt(s.bloc.su0 * 100) + ')') + kpi('ABD\'nin etki alanı', '%' + CW.fmt(s.bloc.us * 100), '', 'Batı\'ya yönelmiş bağlantısız ülkeler (başlangıç %' + CW.fmt(s.bloc.us0 * 100) + ')') + kpi('Bloktan gelen döviz', CW.fmt(s.bloc.fx) + ' mn $/yıl', 'pos', 'Ticaret, hammadde ve ödemeler') + '</div><div class="muted small">Etki alanı büyüdükçe ABD\'nin pazarları ve büyümesi daralır (şu an ABD büyümesine etkisi ' + CW.sgn((s.us.blocAdj || 0) * 100, 1) + ' puan). Askerî denge: SSCB/ABD %' + CW.fmt(CW.Influence.milRatio(s) * 100) + '. İç muhalefet: ' + CW.fmt(s.dissent || 0) + '/100.</div>';
      h += U.usPressBlock(s) + U.usGoalsBlock(s) + U.victoryBlock(s);
      var blocB = h; h = '';
      h += U.empireBlock(s);
      h += U.rivalBlock(s);
      if (U.powersBlock) h += U.powersBlock(s);
      var worldB = h; h = '';
      var B = CW.Economy.brief(s); h += '<h3>Ekonomi</h3><div class="state ' + B.tone + '"><div><div class="sh">' + E(B.head) + '</div><div class="small">' + E(B.lines[0]) + '</div>' + (B.main ? '<div class="small neg">' + E(B.main.text) + '</div>' : '') + '</div></div>' + btn('Ekonomi kararları', 'navTab', { v: 'economy', k: 'eco', t: 'brief' }, null, 'sm');
      var ecoB = h; h = '';
      h += '<h3>Devlet aygıtı</h3>' + U.capBlock(s).split('<h3>')[0];
      var allies = Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent', 'strategic', 'econ'].indexOf(c.suStatus) >= 0; });
      h += '<h3>Nüfuz alanı</h3><div class="small">' + allies.map(function (c) { return '<span class="pill" data-a="side" data-v="country" data-id="' + c.id + '" style="cursor:pointer">' + E(U.shortName(s, c.id)) + ' · ' + CW.World.statusName(c.suStatus) + '</span>'; }).join('') + '</div>';
      var stateB = h;
      h = sec0 + U.ovSec('bloc', 'Blok gücü ve dünya', blocB + worldB, true) + U.ovSec('eco', 'Ekonomi', ecoB.replace('<h3>Ekonomi</h3>', ''), true) + U.ovSec('state', 'Devlet aygıtı ve nüfuz alanı', stateB.replace('<h3>Devlet aygıtı</h3>', ''), false);
      if (U.histBlock) h += U.ovSec('hist', 'Tarihle karşılaştırma', U.histBlock(s).replace('<h3>Tarihle karşılaştırma</h3>', ''), false);
      if (U.planBlock && s.plan) h += U.ovSec('plan', 'Beş yıllık plan', U.planBlock(s), false); // V0.8.7
      if (U.legacyBlock) h += U.ovSec('legacy', 'Tarihin hükmü (şimdiye kadar)', U.legacyBlock(s), false); // V0.8.6
      if (U.trendBlock) h += U.ovSec('trend', 'Eğilimler (son 10 yıl)', U.trendBlock(s).replace(/^<h3>[^<]*<\/h3>/, ''), false);
    }
    if (T.cur === 'room' && U.roomBlock) h += U.roomBlock(s); // V0.10
    if (T.cur === 'review') {
      var list = s.reviews || []; if (!list.length) h += '<p class="muted">İlk ay kapanışından sonra burada aylık değerlendirmeler görünecek.</p>';
      list.slice(0, 12).forEach(function (R) {
        var sec = function (t, arr) { return arr && arr.length ? '<h4>' + t + '</h4><ul class="small">' + arr.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>' : ''; };
        h += '<div class="card"><b class="serif">' + CW.dateStr(R.t) + '</b>' + sec('Bu ay ne değişti', R.changes) + sec('Ekonomi', R.econ) + sec('İç gelişmeler', R.internal) + sec('Dünya ve diplomasi', R.diplo) + sec('Tamamlananlar', R.done) + sec('Yeni sorunlar', R.issues) + sec('Fırsatlar', R.chances) + '</div>';
      });
    }
    var race=CW.Late.competition(s);
    h += '<details><summary>Dönemin ekonomik ve diplomatik karnesi</summary><p class="small muted">Hayatta kalmakla sınırlı olmayan mevcut durum ölçümleri; kesin bir kazanma puanı değildir. Kaynak ve birlik değişimleri karşılaştırmayı etkiler.</p><table><tr><td>Kişi başına üretim</td><td>'+CW.fmt(race.perCap,1)+'</td></tr><tr><td>Yaşam standardı / teknoloji ortalaması</td><td>'+CW.fmt(race.living,2)+' / '+CW.fmt(race.technology,2)+'</td></tr><tr><td>İç borç / millî gelir</td><td>'+CW.pct(race.domesticDebtRatio)+'</td></tr><tr><td>Dış borç / döviz (milyon $)</td><td>'+CW.fmt(race.externalDebtMN)+' / '+CW.fmt(race.reserves)+'</td></tr><tr><td>Gıda dengesi</td><td>'+CW.fmt(race.foodBalance,2)+'</td></tr><tr><td>Ortak / kuruluş uyumu</td><td>'+race.partners+' / '+CW.pct(race.orgCohesion)+'</td></tr><tr><td>Taahhüt: uygulanmış / ihlal / toplam</td><td>'+race.kept+' / '+race.breaches+' / '+race.obligations+'</td></tr><tr><td>Siyasi güvenilirlik</td><td>'+CW.pct(race.credibility)+'</td></tr></table></details>';
    return { title: 'Genel Bakış', html: h };
  };
  // ================= HABERLER =================
  P.news = function (s) {
    var T = U.tabs('news', [['world', 'Dünya haberleri'], ['rep', 'Bakanlık ve istihbarat raporları'], ['dec', 'Kritik karar dosyaları']]), h = T.html;
    if (T.cur === 'world') {
      var nf = U.newsF || 'all', lim = nf === 'crit' ? 3 : nf === 'imp' ? 2 : 1, nl = s.news.filter(function (n) { return (n.imp || 1) >= lim; }).slice(0, 160);
      if (U.groupNews) nl = U.groupNews(nl);
      h += '<div class="row small">Göster: ' + [['all', 'Tümü'], ['imp', 'Önemli'], ['crit', 'Yalnızca kritik']].map(function (p) { return btn(p[1], 'newsF', { v: p[0] }, null, 'sm ' + (nf === p[0] ? '' : 'sec')); }).join('') + '<span class="sp"></span><span class="muted">Aynı ay imzalanan anlaşmalar tek satırda toplanır.</span></div>';
      h += '<div class="row small">Bakış açısı: ' + [['su', 'Pravda'], ['west', 'Batı basını'], ['nam', 'Bağlantısız basın'], ['all', 'Hepsi']].map(function (p) { return btn(p[1], 'persp', { v: p[0] }, null, 'sm ' + (U.persp === p[0] ? '' : 'sec')); }).join('') + '</div>';
      h += nl.slice(0, 80).map(function (n) {
        var p = n.persp, body = '';
        if (p) { if ((U.persp === 'su' || U.persp === 'all') && p.su) body += '<div class="paper-su small"><b>Pravda:</b> ' + E(p.su) + '</div>'; if ((U.persp === 'west' || U.persp === 'all') && p.west) body += '<div class="paper-w small"><b>Batı basını:</b> ' + E(p.west) + '</div>'; if ((U.persp === 'nam' || U.persp === 'all') && p.nam) body += '<div class="paper-n small"><b>Bağlantısız basın:</b> ' + E(p.nam) + '</div>'; }
        return '<div class="news"><div class="d">' + CW.dateStr(n.t) + (n.imp >= 3 ? ' · <b>ÖNEMLİ</b>' : '') + '</div><div class="h">' + E(n.text) + '</div>' + body + '</div>';
      }).join('');
    }
    if (T.cur === 'rep') {
      var nm = { economy: 'Ekonomi Bakanlığı', defense: 'Genelkurmay', foreign: 'Dışişleri', security: s.inst.security.name, science: 'Bilimler Akademisi', party: 'Parti Sekreterliği', world: 'Diğer gelişmeler' };
      h += s.reports.slice(0, 12).map(function (r) { return '<div class="card"><b>' + CW.dateStr(r.t) + ' raporu</b>' + r.items.map(function (i) { return '<div class="small" style="margin-top:4px"><b>' + nm[i.inst] + ':</b> ' + E(i.text) + '</div>'; }).join('') + '</div>'; }).join('');
    }
    if (T.cur === 'dec') h += P.decisions(s).html;
    return { title: 'Haberler ve Raporlar', html: h };
  };
  // ================= GÜÇ DENGESİ VE TARİHÇE =================
  P.power = function (s) {
    var T = U.tabs('power', [['bal', 'Güç dengesi'], ['hist', 'Kronoloji'], ['leaders', 'Liderler'], ['us', 'ABD yönetimleri']]), h = T.html;
    if (T.cur === 'bal') {
      var pw = CW.Turn.power(s), su = CW.Turn.suStages(s), us = CW.Turn.usStages(s), k = s.collapse || { su: 0, us: 0, lead: 0 };
      var nm = { econ: 'Ekonomik bunalım', fiscal: 'Mali kriz', influence: 'Nüfuz kaybı', social: 'Toplumsal huzursuzluk', political: 'Siyasi çözülme', central: 'Merkezî kapasite kaybı' };
      if (U.blocBar) h += U.blocBar(s); // V0.12.1
      h += '<div class="card"><b>Kapsamlı güç endeksi</b><div class="small">SSCB / ABD oranı: <b>' + CW.fmt(pw.ratio, 2) + '</b> · ABD finansal hegemonyası: ' + CW.fmt(s.us.hegemony * 100) + '/100</div>' + bar(pw.ratio, 2) + '<div class="muted small">Barışçıl üstünlük: oran 1,15\'in üzerinde ve ABD hegemonyası 42\'nin altında 10 yıl sürerse (' + Math.min(120, k.lead) + '/120 ay).</div></div>';
      h += '<div class="grid2"><div><h4>SSCB kriz aşamaları</h4>' + Object.keys(su).map(function (x) { return '<div class="small">' + nm[x] + '</div>' + bar(su[x], 1); }).join('') + '<div class="muted small">4+ aşama kritik: ' + k.su + '/18 ay</div></div><div><h4>ABD kriz aşamaları</h4>' + Object.keys(us).map(function (x) { return '<div class="small">' + nm[x] + '</div>' + bar(us[x], 1, 'slate'); }).join('') + '<div class="muted small">4+ aşama kritik: ' + k.us + '/18 ay</div></div></div>';
      h += '<div class="card small">Aşamaların sabit bir sırası yoktur; her iki ülke de krizden kurtulabilir. Rejim değişikliği tek başına yenilgi değildir. Nükleer savaş ayrı bir ortak felaket sonudur.</div>';
      h += spark(s, 'heg', 100, 'ABD hegemonyası') + spark(s, 'ug', 100, 'ABD büyümesi %');
    }
    if (T.cur === 'hist') h += '<div class="timeline" style="max-height:none">' + s.history.slice().reverse().filter(function (x) { return x.imp >= 2; }).map(function (x) { return '<div class="small"><b>' + CW.dateStr(x.t) + '</b> — ' + E(x.text) + '</div>'; }).join('') + '</div>';
    if (T.cur === 'leaders' && U.book) h += '<div class="row" style="margin-bottom:6px">' + btn('Tarih kitabını aç', 'book', {}, null, 'sm') + '<span class="small muted">Her lider dönemi kitapta ayrı bir bölüm.</span></div>';
    if (T.cur === 'leaders') h += s.leaders.slice().reverse().map(function (L) { return '<div class="card"><b>' + E(L.name) + '</b> <span class="muted">' + CW.dateStr(L.from) + ' – ' + (L.to !== null ? CW.dateStr(L.to) : 'görevde') + '</span><p class="small">' + E(L.summary || 'Dönem sürüyor. ' + (L.log.slice(-3).map(function (x) { return x.text; }).join(' '))) + '</p></div>'; }).join('');
    if (T.cur === 'us') h += s.us.terms.slice().reverse().map(function (t) { var pid = (CW.DATA.usPool.filter(function (p) { return p.name === t.name; })[0] || {}).id; return '<div class="small"><span class="ptin">' + (CW.Portrait.usId ? CW.Portrait.byId(CW.Portrait.usId(null, pid || '', t.name), 22, 27) : '') + '</span>' + E(t.name) + ' (' + (t.party === 'R' ? 'Cumhuriyetçi' : 'Demokrat') + ') — ' + CW.dateStr(Math.max(0, t.from)) + ' – ' + (t.to !== null ? CW.dateStr(t.to) : 'görevde') + '</div>'; }).join('') + '<p class="muted small">Gerçek kişiler tarihsel adaylardır; seçim sonuçları simülasyona bağlıdır. "Kurgusal" işaretli adaylar oyun içinde üretilmiştir.</p>';
    return { title: 'Güç Dengesi ve Tarihçe', html: h };
  };
  // ================= KAYIT =================
  P.save = function (s) {
    var h = '<p class="muted">Kayıtlar tarayıcı depolamasında tutulur; tarayıcı verileri silinirse kaybolabilir. Kalıcı yedek için dosyaya aktarın. Eski sürüm (V0.1) kayıtları otomatik dönüştürülür.</p>' + (U.autoBlock ? U.autoBlock() : '');
    [1, 2, 3].forEach(function (i) { var m = U.slotMeta(i); h += '<div class="card row"><b>Yuva ' + i + '</b><span class="small">' + (m ? E(m) : '<span class="muted">boş</span>') + '</span><span class="sp"></span>' + btn('Kaydet', 'saveSlot', { v: i }, null, 'sm') + (m ? btn('Yükle', 'loadSlot', { v: i }, null, 'sm sec') + btn('Sil', 'delSlot', { v: i }, null, 'sm sec') : '') + '</div>'; });
    h += '<div class="row">' + btn('Dosyaya aktar (.json)', 'exportSave') + '<label class="btn sec">Dosyadan içe aktar<input type="file" id="importFile" accept=".json,application/json" style="display:none"></label>' + btn('Yeni oyun', 'toStart', {}, null, 'danger') + '</div>';
    if (U.stopsBlock) h += U.stopsBlock();
    h += '<h3>Ayarlar</h3><label class="small"><input type="checkbox" data-c="reviewPref"' + (U.showReview ? ' checked' : '') + '> Ay sonunda aylık değerlendirme kartını göster</label><br><label class="small"><input type="checkbox" data-c="momPref"' + (U.showMoments ? ' checked' : '') + '> Büyük anlarda tam ekran kutlama sahnesi göster (kapalıyken haber ve kalıcı katkı yine gelir)</label>';
    h += '<div class="card small">Dünya tohumu: <b>' + s.seed + '</b>. Aynı tohum ve aynı kararlar aynı tarihi üretir (deterministik RNG; durum kayıtta saklanır).</div>';
    if (U.plogBlock) h += U.plogBlock(s); // V0.8.8
    if (U.book && s.phase === 'play') h += '<h3>Kampanyayı bitir</h3><p class="small">Oyunun zorunlu bir sonu yok. İstediğiniz an burada bitirip tarihin hükmünü ve alternatif tarih kitabını görebilir, sonra dilerseniz kaldığınız yerden devam edebilirsiniz.</p><div class="row">' + btn('Kampanyayı burada bitir', 'retire', {}, s.decisions.some(function (d) { return d.critical; }) ? 'Önce kritik karar dosyalarını sonuçlandırın' : null, 'sm sec') + btn('Tarih kitabını aç', 'book', {}, null, 'sm sec') + '</div>';
    h += '<div class="row" style="margin-top:6px">' + (U.guideBlock ? btn('İlk yıl rehberini göster', 'guideOn', {}, null, 'sm sec') : '') + (U.manual ? btn('Oyun kılavuzunu aç', 'manual', {}, null, 'sm sec') : '') + '</div>';
    return { title: 'Kayıt ve Yükleme', html: h };
  };
})();
