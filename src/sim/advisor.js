// V0.8: Oyuncuya yardımcı katman (simülasyonu değiştirmez; yalnızca okur ve özetler).
//  - priorities: ayın en acil 3–5 sorunu, nedeni, olası adımlar ve ilgili ekran bağlantısı
//  - trend / breakdown: üst çubuk göstergelerinin 3 aylık eğilimi ve "neden bu değer?" dökümü
//  - history: oyunun gidişatını gerçek tarihle karşılaştırma (tarih çizgisi testindeki verilerle aynı)
//  - changes: aylık değerlendirmede "bu ay ne değişti" (en çok değişen değerler ve nedenleri)
//  - preview: karar dosyası seçeneklerinin beklenen anlık etkisi (durumun kopyası üzerinde deneme) ve bakan görüşleri
//  - risk: risk haritası ölçüleri (darbe, uydu krizi, ayrılık, ABD müdahalesi)
//  - STOPS: otomatik ilerlemede durma kuralları
//  - guide: ilk yıl rehberi; GLOSS: kavramlar sözlüğü
(function () {
  'use strict';
  var A = CW.Advisor = {};
  var f0 = function (v) { return CW.fmt(v); };

  // ---------- Ayın öncelikleri ----------
  A.priorities = function (s, max) {
    var out = [], e = s.econ, yr = CW.year(s.t);
    var add = function (sev, title, cause, steps, link) { out.push({ sev: sev, title: title, cause: cause, steps: steps || [], link: link || null }); };
    var crit = s.decisions.filter(function (d) { return d.critical; });
    crit.slice(0, 2).forEach(function (d) { add(3, 'Kritik dosya: ' + d.title, 'Zaman bu dosya karara bağlanana kadar durur.', ['Dosyayı açıp seçenekleri ve beklenen sonuçlarını inceleyin'], 'decision:' + d.id); });
    var due = s.decisions.filter(function (d) { return !d.critical && d.deadline - s.t <= 1; });
    if (due.length) add(2, due.length + ' karar dosyasının süresi doluyor', 'Süre dolarsa bakanlık varsayılan seçeneği uygular: ' + due.slice(0, 2).map(function (d) { return d.title; }).join('; ') + '.', ['Dosyaları gözden geçirin'], due.length === 1 ? 'decision:' + due[0].id : 'files');
    // V0.8.4: geri kalan öncelikler Erken Uyarı Sistemi'nin etkin dosyalarıdır (ertelenen ve arşivlenen gösterilmez)
    if (CW.Warn) CW.Warn.active(s).slice(0, 6).forEach(function (w) {
      var steps = (w.recs || []).filter(function (r) { return !r.dis; }).slice(0, 2).map(function (r) { return r.name; });
      add(w.kind === 'opp' || w.calming ? 0 : w.band, (w.kind === 'opp' ? 'Fırsat: ' : w.calming ? 'Düzeliyor: ' : '') + w.title, (w.causes[0] || '') + (w.eta ? ' Tahmini süre: ' + CW.Warn.etaTxt(w.eta) + '.' : ''), steps.length ? steps : ['Erken uyarı dosyasına bakın'], 'warn:' + w.k);
    });
    // Dış dünya
    if (s.crisis) add(3, 'Süper güç krizi: ' + s.crisis.name + ' (seviye ' + s.crisis.level + '/5)', 'Alarm yüksekken kaza riski artar.', ['Kriz dosyasında KGB tahminine ve olasılıklara bakın', 'Gizli kanal ya da uzlaşma paketi'], 'military');
    else if (s.tension > 72 && !(CW.Warn && CW.Warn.active(s).some(function (w) { return w.k === 'dip:tension'; }))) add(2, 'Uluslararası gerilim yüksek (' + f0(s.tension) + ')', 'Yüksek gerilim kriz ve silahlanma yarışı ihtimalini artırır.', ['Zirve ya da silah sınırlama', 'Tehditkâr eylemlerden kaçının'], 'military');
    if (CW.Real && s.westEst && s.westEst.burden > 0.045) add(1, 'Batı dış yükümüzü ağır görüyor (GSYH\'nin %' + CW.ek(CW.fmt(s.westEst.burden * 100, 1), 'si') + ')', 'Washington bizi silahlanma yarışıyla yormaya yönelebilir.', ['Müttefik yükünü gözden geçirin', 'Silah sınırlama'], 'intel');
    if (e.ceil && CW.Economy.peakNow(s) > e.ceil) add(1, 'Kişi başı gelir sistemin tavanını aştı', 'ABD\'nin ulaştığı en yüksek düzeye göre ' + f0(CW.Economy.peakNow(s) * 100) + ', tavan ' + f0(e.ceil * 100) + '. Verimlilik geriliyor; tavan reformla ya da bilgisayarlaşmayla yükselir.', ['Ekonomik reform', 'Bilgisayar ve otomasyon projeleri'], 'economy');
    if (!out.length) add(0, 'Acil bir sorun yok', 'Durum dengeli; uzun vadeli hedeflere zaman ayırabilirsiniz.', ['Bilim projeleri', 'Diplomatik açılım'], null);
    out.sort(function (a, b) { return b.sev - a.sev; });
    return out.slice(0, max || 5);
  };
  A.secRisk = function (r) { return CW.clamp(CW.clamp((r.nat - 50) / 22, 0, 1) * CW.clamp((50 - r.trust) / 22, 0, 1) + (r.protest || 0) * 0.3, 0, 1); };

  // ---------- Eğilim ve dökümler ----------
  A.trend = function (s, key, n) { var st = s.stats; n = n || 3; if (st.length < 2) return 0; var a = st[Math.max(0, st.length - 1 - n)], b = st[st.length - 1]; return (b[key] || 0) - (a[key] || 0); };
  // Ruble yazımı: 1 milyarın altı milyonla
  A.rub = function (v, sg) { var a = Math.abs(v), z = a < 0.0005; return (z ? '' : v < 0 ? '−' : sg ? '+' : '') + (a < 0.9995 ? CW.fmt(a * 1000) + ' mn ₽' : CW.fmt(a, 1) + ' mlr ₽'); };
  A.KEYS = { res: 'Döviz', gr: 'Büyüme', sat: 'Memnuniyet', ps: 'Parti desteği', ctl: 'Devlet kontrolü', ten: 'Gerilim', soft: 'Çekicilik', bal: 'Hazine ve bütçe (aylık)', shelf: 'Raf doluluğu', cap: 'Devlet aygıtı' };
  A.breakdown = function (s, key) {
    var e = s.econ, B = e.budget, rows = [], note = '', lead = '', link = 'economy';
    var row = function (l, v, cls) { rows.push([l, v, cls || '']); };
    switch (key) {
      case 'bal': // V0.10.5: aylık, bütün kalemler
        var RN = { turnover: 'Dolaylı vergiler (devir vergisi)', profit: 'İşletme kârları', income: 'Gelir vergisi', socialIns: 'Sosyal sigorta', private: 'Özel sektör', trade: 'Dış ticaret', defTax: 'Savunma ek vergisi (tüketimden)', republics: 'Yeni cumhuriyetler' };
        var XN = { invest: 'Devlet yatırımı', defense: 'Savunma', social: 'Eğitim, sağlık, emeklilik', science: 'Bilim', subsidy: 'Gıda/tarım sübvansiyonu', admin: 'Yönetim', allies: 'Müttefikler ve dış yardım', culture: 'Kültür', intel: 'İstihbarat', interest: 'İç borç faizi', programs: 'Devlet programları', projects: 'Yatırım projeleri', jamming: 'Radyo karıştırma', unionAdmin: 'Birlik yönetimi', insurgency: 'İsyanla mücadele', autoProg: 'Fazla gelirden konut ve tüketim', repTransfer: 'Yeni cumhuriyetlere aktarım', repSec: 'Yeni cumhuriyetlerde güvenlik' };
        var list = function (o, N, pre, sg) { Object.keys(o).filter(function (k) { return Math.abs(o[k]) / 12 >= 0.0005; }).sort(function (a, b) { return o[b] - o[a]; }).forEach(function (k) { var v = o[k] * sg; row(pre + (N[k] || k), A.rub(v / 12, true), v >= 0 ? 'pos' : 'neg'); }); };
        list(B.rev, RN, 'Gelir: ', 1); list(B.exp, XN, 'Gider: ', -1);
        lead = 'Aylık net denge ' + A.rub(B.bal / 12, true) + ': gelir ' + A.rub(B.R / 12) + ', gider ' + A.rub(B.X / 12) + '. ' + (e.treasury > 0.0005 ? 'Hazinede ' + A.rub(e.treasury) + ' var.' : 'Biriken iç borç ' + A.rub(e.domDebt || 0) + '.');
        note = 'Kalemler aylıktır. Açık para basarak ya da borçla kapanır; ikisi de enflasyon veya faiz yükü getirir.' + ((e.blackMkt || 0) > 0.01 ? ' Karaborsa devir vergisinin %' + CW.ek(CW.fmt(e.blackMkt * 100), 'sini') + ' yutuyor.' : ''); break;
      case 'res': // V0.10.5: aylık
        var T = e.trade || {}, usd = function (v) { return CW.sgn(v, Math.abs(v) < 10 ? 1 : 0) + ' mn $'; };
        [['Enerji ihracatı', T.energyExp, 1], ['Hammadde ihracatı', T.rawExp, 1], ['Makine ve işlenmiş mal ihracatı', T.mfgExp, 1], ['Silah ihracatı', T.armsExp, 1], ['Büyük projelerin getirisi', T.projExp, 1], ['Yurt dışı tesislerin getirisi', T.invExp, 1], ['Anlaşmalardan ihracat', T.treatyExp, 1], ['Etki alanından döviz', e.blocFx || 0, 1], ['Anlaşmalardan ithalat', T.treatyImp, -1], ['Tahıl ithalatı', T.grainImp, -1], ['Metal ve uranyum ithalatı', T.resImp, -1], ['Makine ithalatı', T.machImp, -1], ['Tüketim malı ithalatı', T.consImp, -1], ['Gizli programlar (KGB)', T.covert, -1], ['Dış borç servisi', T.debtServ, -1]].forEach(function (x) { if (x[1] && Math.abs(x[1]) >= 1) { var v = x[1] / 12 * x[2]; row(x[0], usd(v), v > 0 ? 'pos' : 'neg'); } });
        if ((e.energyMkt || 1) < 0.95) row('Dünya enerji pazarının doygunluğu', 'satışın %' + CW.ek(CW.fmt((1 - e.energyMkt) * 100), 'si') + ' alıcı bulamıyor', 'neg');
        if (e.autoImp > 0) row('İthalatın içinde bakanlığın fazladan alımı', CW.fmt(e.autoImp / 12) + ' mn $');
        if (s.flags.importFreeze !== undefined && s.t < s.flags.importFreeze) row('İthalat kısıntısı', CW.ek(CW.dateStr(s.flags.importFreeze), 'e') + ' kadar', 'neg');
        if (s.phase === 'play') lead = 'Gelecek ay beklenen değişim yaklaşık ' + usd(CW.Forecast.nextRes(s)) + '. Bugünkü politikalar sürerse; olaylar ve yeni kararlar bunu değiştirir.';
        note = 'Kalemler geçen ayın akışıdır. Döviz biterse ithalat kısılır ve dış borç gecikmeye düşer.'; break;
      case 'shelf': // V0.10.5: rafları dolduran ve boşaltan etkenler (sayılar economy.month'un kendi kalemleridir)
        var SP = e.shortParts || { money: 0, food: 0, goods: 0 }, L = s.laws, sh = CW.Moments.shelf(s), pt = function (v) { return '−' + CW.fmt(v * 100, 1) + ' puan'; };
        if (SP.money > 0.0005) row('Azaltan: halkın elinde mala göre fazla para', pt(SP.money), 'neg');
        if (SP.food > 0.0005) row('Azaltan: gıda eksiği', pt(SP.food), 'neg');
        if (SP.goods > 0.0005) row('Azaltan: enerji kısıntısı', pt(SP.goods), 'neg');
        if (SP.variety > 0.0005) row('Azaltan: çeşit ve kalite eksiği (sabit fiyat, merkezî plan)', pt(SP.variety), 'neg');
        if (SP.metal > 0.0005) row('Azaltan: metal eksiği (elektronik ve ev aletleri az üretiliyor)', pt(SP.metal), 'neg');
        if (e.policy.wages > 0) row('Azaltan: ücret artışı', 'fazla parayı her ay büyütüyor', 'neg');
        if (e.consImpR > 0.0005) row('Artıran: ithal tüketim malı', '+' + A.rub(e.consImpR / 12) + '/ay', 'pos'); if (e.consStk > 0.005) row('Depodaki ithal tüketim malı', A.rub(e.consStk) + '; alım kesilirse birkaç ay yeter');
        if (e.cashBack > 0.0005) row('Artıran: ithal malın satışıyla geri çekilen para', '+' + A.rub(e.cashBack / 12) + '/ay', 'pos');
        if (e.policy.wages < 0) row('Artıran: ücretlerin tutulması', 'fazla parayı azaltıyor', 'pos');
        if (L.prices > 0) row('Artıran: esnek fiyatlar', CW.DATA.laws.prices.levels[L.prices], 'pos');
        row('Yatırımda tüketim mallarının payı', '%' + CW.fmt(e.inv.consumer / CW.sum(Object.values(e.inv), function (x) { return x; }) * 100));
        lead = sh.now.charAt(0).toLocaleUpperCase('tr') + sh.now.slice(1) + '. ' + sh.how; note = 'Doluluk yüzden bu kayıplar düşülerek bulunur.'; break;
      case 'gr':
        if (e.history.length < 13) lead = 'Son 12 ayın büyümesi henüz ölçülemiyor: ilk yıl dolmadı. ' + CW.fmt(13 - e.history.length) + ' ay sonra görünür.'; else lead = 'Son 12 ayın reel büyümesi ' + CW.pct(e.growth) + '.';
        row('Planlama karmaşıklığı', CW.pct(-(e.drag || 0)), 'neg'); row('Bürokratik durgunluk', CW.pct(-(e.stag || 0)), 'neg');
        row('Sistem verimliliği', CW.fmt(e.sysEff || 1, 2)); row('Yatırım payı', CW.pct(e.policy.invest + 0.2, 0)); var mo = CW.Society.moralFx(s).prod; if (Math.abs(mo) >= 0.002) row('Halkın çalışma isteği (memnuniyetten)', CW.pct(mo), mo > 0 ? 'pos' : 'neg'); if (Math.abs((e.harvest || 1) - 1) >= 0.03) row(e.harvest < 1 ? 'Zayıf hasat' : 'İyi hasat', 'tarım ' + CW.pct(e.harvest - 1), e.harvest < 1 ? 'neg' : 'pos');
        if ((e.shock || 0) > 0.005) row('Reform geçiş şoku', CW.pct(-e.shock), 'neg');
        if (CW.Economy.gapLeft(s) > 0.001) row('Eski kayıttan yeni verim hesabına geçiş (kademeli kalkar)', CW.pct(-CW.Economy.gapLeft(s)), 'neg');
        if (e.energyCon < 1) row('Enerji kısıntısı', CW.pct(e.energyCon - 1), 'neg');
        if ((e.slackDrag || 0) > 0.002) row('Para darlığı: mal satılamıyor', CW.pct(-e.slackDrag), 'neg');
        if ((e.shortDrag || 0) > 0.002) row('Kıtlık: düşen çalışma isteği' + ((e.shortAcc || 0) > 1 ? ' (' + CW.fmt(e.shortAcc, 1) + ' yıldır kronik)' : ''), CW.pct(-e.shortDrag), 'neg');
        if (e.ceil && CW.Economy.peakNow(s) > e.ceil) row('Sistem tavanı aşıldı', 'ABD\'nin ulaştığı en yüksek düzeye göre ' + CW.fmt(CW.Economy.peakNow(s) * 100) + ', tavan ' + CW.fmt(e.ceil * 100), 'neg');
        if (CW.Cap.speed(s) < 1) row('Devlet aygıtı yavaşlığı', CW.pct(CW.Cap.speed(s) - 1), 'neg');
        note = 'Büyüme sermaye birikimi, iş gücü ve verimlilikten gelir; yukarıdakiler verimliliği aşağı çeken etkenlerdir.'; break;
      case 'sat':
        var SB = CW.Politics.satBreakdown(s); SB.parts.slice().sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); }).slice(0, 8).forEach(function (p) { row(p[0], CW.sgn(p[1], 0), p[1] >= 0 ? 'pos' : 'neg'); });
        note = 'Hedef ' + f0(SB.target) + '; memnuniyet her ay hedefe doğru kayar.'; link = 'people'; break;
      case 'ps':
        Object.keys(s.factions).sort(function (a, b) { return s.factions[b].str - s.factions[a].str; }).forEach(function (k) { var F = s.factions[k]; row(CW.DATA.factions[k].name + ' (%' + CW.fmt(F.str * 100) + ' ağırlık)', 'onay ' + f0(F.app), F.app < 40 ? 'neg' : F.app > 60 ? 'pos' : ''); });
        note = 'Parti desteği hiziplerin onayının ağırlıklı ortalamasıdır.'; link = 'politics'; break;
      case 'ctl':
        row('Güvenlik yasası', CW.DATA.laws.security.levels[s.laws.security]); row('Açık protesto', CW.fmt(s.unrest, 1), s.unrest > 10 ? 'neg' : ''); row('Aydın muhalefeti', f0(s.dissent || 0), (s.dissent || 0) > 25 ? 'neg' : '');
        if (s.flags.erosion) row('Devletin aşınması', CW.fmt(s.flags.erosion, 1), 'neg');
        if ((e.shortage || 0) > 0.3) row('Karaborsa ve yolsuzluk (kıtlık)', '−' + CW.fmt(10 * (e.shortage - 0.3), 1), 'neg');
        if (s.info) row('Batı yayınları (halka ulaşan)', f0(s.info.eff * 100) + '/100', s.info.eff > 0.4 ? 'neg' : '');
        note = 'Kontrol, kararların uygulanmasını ve açık muhalefetin sınırlanmasını belirler.'; link = 'politics'; break;
      case 'ten':
        if (s.crisis) row('Süper güç krizi', s.crisis.name + ' · seviye ' + s.crisis.level, 'neg');
        row('Süren savaşlar', String(s.wars.filter(function (w) { return w.active; }).length));
        row('ABD doktrini', CW.Rivals ? CW.Rivals.doc(s).name : s.us.posture); row('ABD şahinliği', f0(s.us.hawk * 100) + '/100', s.us.hawk > 0.4 ? 'neg' : '');
        if (s.flags.hotline) row('Doğrudan hat', 'kurulu', 'pos'); if (s.flags.armsControl) row('Silah sınırlama aşaması', s.flags.armsControl + '/3', 'pos');
        if (s.nuke) row('Nükleer oran', CW.fmt(s.nuke.su / Math.max(1, s.nuke.us), 2));
        note = 'Gerilim, krizlerin ve silahlanma yarışının ihtimalini artırır.'; link = 'military'; break;
      case 'soft':
        row('Propaganda yoğunluğu', ['Asgari', 'Ölçülü', 'Yoğun', 'Topyekûn'][s.culture.prop] || '—'); row('İnandırıcılık', CW.pct(s.culture.cred, 0), s.culture.cred < 0.4 ? 'neg' : '');
        row('Bilimsel ve kültürel prestij', CW.fmt(s.culture.prestige, 1)); row('Yaşam standardı', CW.fmt(e.ls, 2));
        row('Askerî müdahaleler', String(s.counters.interventions || 0), s.counters.interventions ? 'neg' : '');
        note = 'Çekicilik diğer ülkelerde sol hareketleri ve Moskova\'ya güveni besler.'; link = 'culture'; break;
      case 'cap':
        var st = CW.Cap.state(s); row('Kapasite', CW.fmt(st.cap, 1)); row('Yük', CW.fmt(st.load, 1), st.over ? 'neg' : ''); row('Uygulama hızı', '%' + CW.fmt(st.speed * 100), st.speed < 1 ? 'neg' : 'pos');
        note = 'Yük: bekleyen yasalar, programlar, projeler, savaş taahhütleri, yönetilen kuruluşlar. Kapasite kurum başkanlarının yeteneğine ve kontrole bağlıdır.'; link = 'politics'; break;
    }
    var tr = key === 'shelf' ? -100 * A.trend(s, 'sh') : key === 'bal' ? A.trend(s, key) / 12 : A.trend(s, key);
    return { title: A.KEYS[key] || key, rows: rows, note: note, lead: lead, link: link, trend: tr };
  };

  // ---------- Tarihle karşılaştırma ----------
  // Yaklaşık gerçek değerler (tests/history.cjs ile aynı kaynaklar). 1991'de gerçek SSCB dağıldı.
  A.REAL = {
    ratio: [[1953, 0.36], [1960, 0.36], [1970, 0.38], [1980, 0.37], [1989, 0.35]],
    pop: [[1953, 188], [1960, 212], [1970, 242], [1980, 265], [1989, 287]],
    us: [[1953, 1], [1960, 1.14], [1970, 1.74], [1980, 2.37], [1989, 3.22]],
    grain: [[1953, 1], [1960, 1.54], [1970, 2.28], [1980, 2.3], [1989, 2.57]],
    growth: [[1953, 0.057], [1960, 0.057], [1965, 0.05], [1975, 0.03], [1985, 0.02], [1989, 0.02]],
    nuke: [[1953, 50], [1962, 300], [1970, 2400], [1980, 8500], [1986, 10500], [1989, 10000]]
  };
  A.EVENTS = { 1953: 'Beriya tutuklandı; Kore\'de ateşkes', 1954: 'Bakir Topraklar kampanyası başladı', 1955: 'Varşova Paktı kuruldu; Avusturya Devlet Antlaşması', 1956: '20. Kongre ve Gizli Konuşma; Macaristan ayaklanması bastırıldı', 1957: 'Sputnik fırlatıldı; Parti karşıtı grup tasfiye edildi', 1958: 'Kruşçev başbakanlığı da üstlendi', 1959: 'Kruşçev ABD\'yi ziyaret etti; Küba devrimi', 1960: 'U-2 olayı; Çin–Sovyet ayrılığı açığa çıktı', 1961: 'Gagarin uzaya çıktı; Berlin Duvarı', 1962: 'Küba Füze Krizi; Novoçerkassk olayları', 1963: 'Moskova–Washington doğrudan hattı; kısmi test yasağı', 1964: 'Kruşçev görevden alındı; Brejnev dönemi', 1965: 'Kosıgin reformu', 1966: 'Sinyavski–Daniel davası', 1967: 'Altı Gün Savaşı', 1968: 'Prag Baharı ve Varşova Paktı müdahalesi', 1969: 'Ussuri sınır çatışması', 1970: 'Moskova Antlaşması (Batı Almanya)', 1971: 'Sovyet–Hindistan dostluk antlaşması', 1972: 'SALT I ve ABM Antlaşması; büyük tahıl alımı', 1973: 'Petrol şoku; Sovyet petrol gelirleri arttı', 1974: 'Soljenitsin sınır dışı edildi', 1975: 'Helsinki Nihai Senedi; Soyuz–Apollo', 1976: 'Moskova Helsinki izleme grubu', 1977: 'Yeni anayasa', 1978: 'Afganistan\'da Nisan devrimi', 1979: 'Afganistan\'a müdahale; SALT II imzalandı', 1980: 'Moskova Olimpiyatları boykotu; Polonya\'da Dayanışma', 1981: 'Polonya\'da sıkıyönetim', 1982: 'Brejnev öldü; Andropov', 1983: 'KAL 007 düşürüldü; Able Archer tatbikatı', 1984: 'Çernenko', 1985: 'Gorbaçov genel sekreter; hızlandırma', 1986: 'Çernobil; Reykjavik zirvesi', 1987: 'INF Antlaşması', 1988: 'Afganistan\'dan çekilme başladı; Karabağ', 1989: 'Doğu Avrupa\'da devrimler; Berlin Duvarı yıkıldı', 1990: 'Baltık cumhuriyetleri bağımsızlık ilan etti', 1991: 'Ağustos darbesi; Sovyetler Birliği dağıldı' };
  var interp = function (T, y) { if (y <= T[0][0]) return T[0][1]; for (var i = 1; i < T.length; i++) if (y <= T[i][0]) { var a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return T[T.length - 1][1]; };
  A.history = function (s) {
    var y = CW.year(s.t) + CW.monthOf(s.t) / 12, yc = Math.min(y, 1989), e = s.econ, st = s.stats;
    var g5 = st.length > 60 ? Math.pow(st[st.length - 1].gdp / st[st.length - 61].gdp, 1 / 5) - 1 : e.growth;
    var agri = e.sec.agri.out / 40;
    var rows = [
      ['SSCB/ABD ekonomi büyüklüğü', e.gdp * 3.8 / s.us.gdp, interp(A.REAL.ratio, yc), 2, false],
      ['Nüfus (milyon)', CW.Economy.pop(s), interp(A.REAL.pop, yc), 0, true],
      ['Büyüme (5 yıllık ortalama)', g5, interp(A.REAL.growth, yc), 'pct', false],
      ['Tarım üretimi (1953 = 1)', agri, interp(A.REAL.grain, yc), 2, false],
      ['ABD ekonomisi (1953 = 1)', s.us.gdp / 1600, interp(A.REAL.us, yc), 2, true]
    ];
    if (s.nuke) rows.push(['Stratejik savaş başlığı', s.nuke.su, interp(A.REAL.nuke, yc), 0, false]);
    var yi = Math.floor(y);
    return { year: yi, after: y > 1990, rows: rows.map(function (r) { return { label: r[0], you: r[1], real: r[2], fmt: r[3], neutral: r[4], better: r[4] ? null : r[1] >= r[2] }; }), event: A.EVENTS[yi] || null };
  };

  // ---------- Bu ay ne değişti ----------
  A.markMonth = function (s) { var B = CW.Politics.satBreakdown(s); return { sat: B.parts.map(function (p) { return [p[2], p[0], p[1]]; }), trade: CW.deep(s.econ.trade || {}) }; };
  A.changes = function (s, a, b, mark) {
    if (!a || !b) return [];
    var out = [], e = s.econ;
    var push = function (w, txt) { out.push({ w: w, txt: txt }); };
    var ds = (b.sat || 0) - (a.sat || 0);
    if (Math.abs(ds) >= 0.5) {
      var why = '';
      if (mark && mark.sat) { var now = {}; CW.Politics.satBreakdown(s).parts.forEach(function (p) { now[p[2]] = [p[0], p[1]]; }); var mv = mark.sat.map(function (p) { return { l: p[1], d: (now[p[0]] ? now[p[0]][1] : 0) - p[2] }; }).filter(function (x) { return Math.abs(x.d) >= 0.3; }).sort(function (x, y) { return Math.abs(y.d) - Math.abs(x.d); }).slice(0, 2); if (mv.length) why = ' — ' + mv.map(function (x) { return x.l + ' ' + CW.sgn(x.d, 1); }).join(', '); }
      push(Math.abs(ds) / 2, 'Memnuniyet ' + CW.sgn(ds, 1) + ' (' + f0(b.sat) + ')' + why);
    }
    var dg = ((b.gr || 0) - (a.gr || 0)) * 100; if (Math.abs(dg) >= 0.15) push(Math.abs(dg), 'Büyüme ' + CW.sgn(dg, 1) + ' puan (' + CW.pct(b.gr) + ')' + (dg < 0 && e.harvest < 0.95 ? ' — zayıf hasat' : dg > 0 && e.harvest > 1.05 ? ' — iyi hasat' : ''));
    var dr = (b.res || 0) - (a.res || 0);
    if (Math.abs(dr) >= 50) {
      var w2 = ''; if (mark && mark.trade) { var T0 = mark.trade, T1 = e.trade || {}, best = null; ['energyExp', 'rawExp', 'grainImp', 'machImp', 'consImp', 'debtServ'].forEach(function (k) { var d = (T1[k] || 0) - (T0[k] || 0); if (!best || Math.abs(d) > Math.abs(best.d)) best = { k: k, d: d }; }); if (best && Math.abs(best.d) > 20) w2 = ' — en büyük değişim: ' + { energyExp: 'enerji ihracatı', rawExp: 'hammadde ihracatı', grainImp: 'tahıl ithalatı', machImp: 'makine ithalatı', consImp: 'tüketim malı ithalatı', debtServ: 'borç servisi' }[best.k]; }
      push(Math.abs(dr) / 150, 'Döviz ' + CW.sgn(dr) + ' milyon $ (' + f0(b.res) + ')' + w2);
    }
    [['ten', 'Gerilim', 1.5, true], ['soft', 'Çekicilik', 1, false], ['ps', 'Parti desteği', 1, false], ['ctl', 'Devlet kontrolü', 1, false]].forEach(function (k) { var d = (b[k[0]] || 0) - (a[k[0]] || 0); if (Math.abs(d) >= k[2]) push(Math.abs(d) / (k[2] * 2), k[1] + ' ' + CW.sgn(d, 1) + ' (' + f0(b[k[0]]) + ')'); });
    var df = ((b.food || 0) - (a.food || 0)) * 100; if (Math.abs(df) >= 1) push(Math.abs(df) / 2, 'Gıda dengesi ' + CW.sgn(df, 1) + ' puan');
    return out.sort(function (x, y) { return y.w - x.w; }).slice(0, 5).map(function (x) { return x.txt; });
  };

  // ---------- Karar dosyası önizlemesi ----------
  var FAC = function (k) { return (CW.DATA.factions[k] || {}).name || k; };
  var measure = function (s) {
    var e = s.econ; CW.Economy.computeBudget(s);
    var tr = {}; s.memory.forEach(function (m) { if (m.b === 'SU' && m.a !== 'SU') tr[m.a] = (tr[m.a] || 0) + m.mag; });
    var sats = {}; Object.keys(s.sats || {}).forEach(function (k) { sats[k] = s.sats[k].mood; });
    var sh = {}; Object.keys(s.factions).forEach(function (f) { sh[f] = s.factions[f].shock || 0; });
    return { res: e.reserves, ten: s.tension, soft: s.culture.soft, cred: s.culture.cred, sat: s.satisfaction, ps: s.partySupport, ctl: s.control, unrest: s.unrest, hawk: s.us.hawk, bal: e.budget.bal + 12 * (s.flags.festivalCost || 0), once: 2 * (s.flags.festivalCost || 0), debt: CW.sum(e.debt.filter(function (d) { return d.kind === 'ext'; }), function (d) { return d.principal; }), tr: tr, sh: sh, sats: sats, rng: s.rng };
  };
  var diff = function (a, b) {
    var d = { res: b.res - a.res, ten: b.ten - a.ten, soft: b.soft - a.soft, cred: b.cred - a.cred, sat: b.sat - a.sat, ps: b.ps - a.ps, ctl: b.ctl - a.ctl, unrest: b.unrest - a.unrest, hawk: b.hawk - a.hawk, bal: b.bal - a.bal, once: b.once - a.once, debt: b.debt - a.debt, tr: {}, sh: {}, sats: {} };
    Object.keys(b.tr).forEach(function (k) { var x = b.tr[k] - (a.tr[k] || 0); if (Math.abs(x) >= 1) d.tr[k] = x; });
    Object.keys(b.sats).forEach(function (k) { var x = b.sats[k] - (a.sats[k] || 0); if (Math.abs(x) >= 1) d.sats[k] = x; });
    Object.keys(b.sh).forEach(function (k) { var x = b.sh[k] - (a.sh[k] || 0); if (Math.abs(x) >= 0.5) d.sh[k] = x; });
    return d;
  };
  A.preview = function (s, decId) {
    var dec = s.decisions.filter(function (d) { return d.id === decId; })[0]; if (!dec || dec.kind !== 'event') return null;
    var opts = CW.Events.options(s, dec), base = CW.deep(s); base.decisions = []; base.memory = []; var m0 = measure(base);
    return opts.map(function (o, i) {
      if (o.why) return null;
      var samples = [], random = false;
      for (var k = 0; k < 3; k++) {
        var c = CW.deep(s); c.memory = []; if (k > 0) c.rng = (s.rng + k * 7919) >>> 0; // hafıza boşaltılır: yalnızca bu kararın bıraktığı izler sayılır
        var r = CW.Events.choose(c, decId, i); if (!r.ok) return null;
        c.decisions = [];
        var m1 = measure(c); samples.push(diff(m0, m1));
        if (k === 0 && c.rng === s.rng) break; if (k === 0) random = true;
      }
      return A.summarize(s, samples, random);
    });
  };
  A.summarize = function (s, sm, random) {
    var lines = [], rng = function (key) { var v = sm.map(function (x) { return x[key]; }); return [Math.min.apply(null, v), Math.max.apply(null, v)]; };
    var show = function (key, lbl, min, fmt, goodUp) {
      var r = rng(key); if (Math.abs(r[0]) < min && Math.abs(r[1]) < min) return;
      var txt = Math.abs(r[1] - r[0]) < min ? fmt(r[0]) : fmt(r[0]) + ' ile ' + fmt(r[1]) + ' arası';
      var good = goodUp ? (r[0] + r[1]) > 0 : (r[0] + r[1]) < 0; lines.push({ t: lbl + ' ' + txt, c: good ? 'pos' : 'neg' });
    };
    var sg = function (d) { return function (v) { return CW.sgn(v, d); }; };
    show('res', 'Döviz', 5, function (v) { return CW.sgn(v, 0) + ' mn $'; }, true);
    show('debt', 'Dış borç', 5, function (v) { return CW.sgn(v, 0) + ' mn $'; }, false);
    show('bal', 'Bütçe', 0.05, function (v) { return CW.sgn(v, 2) + ' mlr ₽/yıl'; }, true);
    show('once', 'Tek seferlik gider', 0.05, function (v) { return CW.fmt(v, 2) + ' mlr ₽'; }, false); // festivalCost her ay yarılanır: yıllık bütçe etkisi değildir
    show('ten', 'Gerilim', 0.5, sg(0), false);
    show('soft', 'Çekicilik', 0.5, sg(0), true);
    show('sat', 'Memnuniyet', 0.5, sg(0), true);
    show('ps', 'Parti desteği', 0.5, sg(0), true);
    show('ctl', 'Devlet kontrolü', 0.5, sg(0), true);
    show('hawk', 'ABD şahinliği', 0.009, function (v) { return CW.sgn(v * 100, 0); }, false);
    // güven: örneklerin ilkinden
    var tr = sm[0].tr, trk = Object.keys(tr).sort(function (a, b) { return Math.abs(tr[b]) - Math.abs(tr[a]); });
    if (trk.length) lines.push({ t: 'Güven: ' + trk.slice(0, 4).map(function (k) { return CW.cname(s, k) + ' ' + CW.sgn(tr[k], 0); }).join(', ') + (trk.length > 4 ? ' ve ' + (trk.length - 4) + ' ülke daha' : ''), c: CW.sum(trk.map(function (k) { return tr[k]; })) >= 0 ? 'pos' : 'neg' });
    var sa = sm[0].sats; Object.keys(sa).forEach(function (k) { lines.push({ t: CW.cname(s, k) + ' halk havası ' + CW.sgn(sa[k], 0), c: sa[k] > 0 ? 'pos' : 'neg' }); });
    var sh = sm[0].sh, pro = Object.keys(sh).filter(function (k) { return sh[k] > 0; }), con = Object.keys(sh).filter(function (k) { return sh[k] < 0; });
    // bakanlar: hizip tepkisine ve kurum çıkarına göre
    var mins = [];
    ['economy', 'defense', 'foreign', 'security', 'party'].forEach(function (k) {
      var I = s.inst[k], h = I && s.chars[I.head]; if (!h) return;
      var v = (sh[h.faction] || 0) / 2, d = sm[0];
      if (k === 'economy') v += (d.res < -300 ? -1 : d.res > 300 ? 0.6 : 0) + (d.bal - 6 * d.once < -0.3 ? -1 : 0);
      if (k === 'defense') v += (d.ten > 3 ? 0.4 : 0) + ((sh.mil || 0) > 0 ? 0.6 : (sh.mil || 0) < 0 ? -0.6 : 0);
      if (k === 'foreign') v += (d.ten < -2 ? 0.8 : d.ten > 3 ? -0.8 : 0) + (CW.sum(Object.keys(d.tr).map(function (x) { return d.tr[x]; })) > 4 ? 0.6 : CW.sum(Object.keys(d.tr).map(function (x) { return d.tr[x]; })) < -4 ? -0.6 : 0);
      if (k === 'security') v += (d.ctl > 1 ? 0.8 : d.ctl < -1 ? -0.8 : 0) + ((sh.sec || 0) > 0 ? 0.5 : 0);
      if (k === 'party') v += (d.ps > 1 ? 0.8 : d.ps < -1 ? -0.8 : 0) + ((sh.appar || 0) > 0 ? 0.4 : (sh.appar || 0) < 0 ? -0.4 : 0);
      if (v >= 0.6) mins.push({ name: h.name, title: { economy: 'Gosplan', defense: 'Savunma', foreign: 'Dışişleri', security: 'Güvenlik', party: 'Parti Sekreterliği' }[k], v: 1 }); else if (v <= -0.6) mins.push({ name: h.name, title: { economy: 'Gosplan', defense: 'Savunma', foreign: 'Dışişleri', security: 'Güvenlik', party: 'Parti Sekreterliği' }[k], v: -1 });
    });
    return { lines: lines, random: random, pro: pro.map(FAC), con: con.map(FAC), mins: mins };
  };

  // ---------- Risk haritası ----------
  A.RISK = { coup: 'Darbe ve devrim riski', sat: 'Uydu ülke krizi', secession: 'Cumhuriyet ayrılığı', us: 'ABD müdahalesi' };
  A.risk = function (s, owner, metric) {
    if (metric === 'secession') { return null; }
    var c = s.countries[owner]; if (!c || !c.alive || owner === 'SU') return null;
    // V0.9: risk haritası bilinen dünyadan (istasyon yoksa resmî istikrar; gizli yabancı faaliyet yalnızca görülürse)
    if (metric === 'coup') { var ks = CW.Know ? CW.Know.num(s, owner, 'stab') : null, st = ks && !ks.hidden ? ks.v : CW.Intel.public(s, owner).stab, ops = CW.KGB && CW.KGB.ciaSeen(s, owner) ? 0.15 : 0; return CW.clamp((1 - st) * 0.9 + ops + (CW.World.atWar(s, owner) ? 0.15 : 0) - 0.2, 0, 1); }
    if (metric === 'sat') { if (!(CW.Powers && CW.Powers.isSat(s, owner))) return null; return CW.clamp((60 - s.sats[owner].mood) / 30, 0, 1); }
    if (metric === 'us') {
      if (owner === 'USA' || CW.inBloc(s, owner) < 0) return null;
      var o = CW.orient(s, owner); if (o < 0.1 && c.gov !== 'communist') return 0;
      var covert = CW.Rivals ? CW.Rivals.mult(s, 'covert') : 1;
      var kst = CW.Know ? CW.Know.num(s, owner, 'stab') : null, stb = kst && !kst.hidden ? kst.v : CW.Intel.public(s, owner).stab;
      return CW.clamp((o + 0.2) * (1.1 - stb) * 0.9 * covert * (c.region === 'europe' ? 0.4 : 1) * (s.us.posture === 'detente' ? 0.6 : 1), 0, 1);
    }
    return null;
  };
  A.repRisk = function (s, r) { return A.secRisk(r); };

  // ---------- Otomatik ilerlemede durma kuralları ----------
  A.STOPS = {
    sat30: { name: 'Memnuniyet 30\'un altına inerse', def: true, test: function (s, b) { return s.satisfaction < 30 && (b.sat === undefined || b.sat >= 30) ? 'Memnuniyet 30\'un altına indi' : null; } },
    satCrisis: { name: 'Uydu ülkede kriz çıkarsa', def: true, test: function (s, b) { return s.decisions.some(function (d) { return d.ev === 'sat_crisis' && b.dec.indexOf(d.id) < 0; }) ? 'Uydu ülkede kriz' : null; } },
    war: { name: 'Savaş ya da süper güç krizi başlarsa', def: true, test: function (s, b) { if (s.crisis && !b.crisis) return 'Süper güç krizi başladı'; var n = s.wars.filter(function (w) { return w.active && (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0 || w.suLevel >= 2); }).length; return n > b.wars ? 'Sovyetlerin taraf olduğu yeni bir savaş' : null; } },
    usElect: { name: 'ABD başkanlık seçiminden önce (Ekim)', def: false, test: function (s) { return CW.year(s.t) % 4 === 0 && CW.monthOf(s.t) === 9 ? 'ABD seçimi bir ay sonra' : null; } },
    fx: { name: 'Döviz 500 milyon $\'ın altına inerse', def: false, test: function (s, b) { return s.econ.reserves < 500 && b.res >= 500 ? 'Döviz rezervi 500 milyon $\'ın altında' : null; } },
    anyDec: { name: 'Herhangi bir yeni karar dosyası gelirse', def: false, test: function (s, b) { return s.decisions.some(function (d) { return b.dec.indexOf(d.id) < 0; }) ? 'Yeni karar dosyası' : null; } },
    warn3: { name: 'Yeni kritik erken uyarı gelirse', def: true, test: function (s, b) { if (!CW.Warn || !s.warn) return null; var n = CW.Warn.active(s).filter(function (w) { return w.band === 3 && (b.w3 || []).indexOf(w.k) < 0; })[0]; return n ? 'Kritik uyarı: ' + n.title : null; } },
    yearly: { name: 'Her yılın başında', def: false, test: function (s) { return CW.monthOf(s.t) === 0 ? 'Yeni yıl: ' + CW.year(s.t) : null; } }
  };
  A.stopMark = function (s) { return { w3: CW.Warn && s.warn ? CW.Warn.active(s).filter(function (w) { return w.band === 3; }).map(function (w) { return w.k; }) : [], sat: s.satisfaction, res: s.econ.reserves, crisis: !!s.crisis, wars: s.wars.filter(function (w) { return w.active && (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0 || w.suLevel >= 2); }).length, dec: s.decisions.map(function (d) { return d.id; }) }; };
  A.stopCheck = function (s, mark, on) { var why = null; Object.keys(A.STOPS).forEach(function (k) { if (!why && on[k]) why = A.STOPS[k].test(s, mark); }); return why; };

  // ---------- İlk yıl rehberi ----------
  A.GUIDE = [
    { id: 'ov', t: 'Genel bakışta ayın önceliklerini okuyun', d: 'Her ay en acil sorunlar, nedenleri ve olası adımlar burada.', link: 'overview' },
    { id: 'korea', t: 'Kore Savaşı\'nı sonuçlandırın', d: 'Ateşkes masası açık; savaş bütçeyi ve gerilimi zorluyor.', link: 'military', done: function (s) { return !s.wars.some(function (w) { return w.active && /Kore/.test(w.name); }); } },
    { id: 'eco', t: 'Bütçeyi ve yatırımları gözden geçirin', d: 'Ekonomi → Bütçe ve politika: kaydırıcı önce önizler, Uygula ile uygular.', link: 'economy' },
    { id: 'people', t: 'Memnuniyetin kalemlerine bakın', d: 'Halk ve memnuniyet ekranı neyin memnuniyeti düşürdüğünü gösterir.', link: 'people' },
    { id: 'cab', t: 'Bakanlar Kurulu\'nu ve kurumları tanıyın', d: 'Kurum başkanlarının yeteneği devlet aygıtının kapasitesini belirler.', link: 'institutions' },
    { id: 'dip', t: 'Bir ülkeyle ilk diplomatik adımı atın', d: 'Haritadan bir ülke seçin: ziyaret, ticaret anlaşması ya da müzakere.', link: 'diplomacy', done: function (s) { return s.treaties.length > 0 || Object.values(s.countries).some(function (c) { return c.flags && c.flags.lastVisit !== undefined; }); } },
    { id: 'sci', t: 'Bilim önceliklerini belirleyin', d: 'Bilim ekranında alan ağırlıkları ve devlet projeleri.', link: 'science' }
  ];
  A.guideInit = function (s) { if (!s.guide) s.guide = { on: s.t < 12, done: {} }; return s.guide; };
  A.guideState = function (s) {
    var G = A.guideInit(s);
    return A.GUIDE.map(function (g) { var d = !!G.done[g.id] || (g.done ? g.done(s) : false); if (d && !G.done[g.id]) G.done[g.id] = s.t + 1; return { id: g.id, t: g.t, d: g.d, link: g.link, done: d }; });
  };
  A.guideSeen = function (s, screen) { var G = A.guideInit(s); var m = { overview: 'ov', economy: 'eco', people: 'people', institutions: 'cab', science: 'sci' }[screen]; if (m && !G.done[m]) G.done[m] = s.t + 1; };

  // ---------- Kavramlar sözlüğü ----------
  A.GLOSS = [
    ['Sistemin tavanı', 'Ekonomik sistemin, ABD\'nin ulaştığı en yüksek düzeye göre kalıcı olarak ulaşabileceği kişi başı gelir düzeyi. Merkezî plan 45; piyasa reformları ve bilgisayar birikimi yükseltir. Aşılırsa verimlilik geriler.'],
    ['Devlet aygıtı', 'Kararları uygulama kapasitesi. Yasalar, programlar, projeler ve savaşlar yük getirir; yük kapasiteyi aşarsa işler engellenmez, yavaşlar.'],
    ['Erken uyarı', 'Kurumların mevcut eğilimler sürerse ne olacağına dair uyarıları. Kesin bilgi değildir: süre ve güven düzeyi tahmindir. Dosyalar → Erken uyarı.'],
    ['Devlet kontrolü', 'Devletin kararlarını uygulatma ve açık muhalefeti sınırlama gücü. Düşükse raporlar güvenilmezleşir, ayaklanma riski artar.'],
    ['Parti desteği', 'Merkez Komitesi\'nin lidere desteği; hiziplerin onayının ağırlıklı ortalaması. Düşükse tartışmalı reformlar zorlaşır, liderlik sorgulanır.'],
    ['Memnuniyet', 'Halkın yaşam koşullarından memnuniyeti. Protestonun azlığı memnuniyet demek değildir. Uzun süre çok düşük kalırsa kronik hoşnutsuzluk başlar.'],
    ['Kronik hoşnutsuzluk', 'Memnuniyetin uzun süre çok düşük kalması. 2 yılı aşarsa Prezidyum lideri değiştirebilir; 5 yılı aşarsa devletin dayanağı aşınır.'],
    ['Çekicilik', 'Sovyet modelinin dünyadaki çekiciliği (yumuşak güç). Diğer ülkelerde sol hareketleri ve Moskova\'ya güveni besler.'],
    ['Gerilim', 'Uluslararası gerilim. Yüksekse krizler, silahlanma ve kazalar daha olasıdır.'],
    ['Yaşam standardı', 'Kişi başı tüketim düzeyi (1953 = 1,00). Halkın beklentisiyle karşılaştırılır.'],
    ['Kıtlık', 'Halkın elindeki paranın satın alınabilir mallardan fazla olması: kuyruklar ve karaborsa.'],
    ['Gıda dengesi', 'Tarım üretiminin ihtiyaca oranı. 1\'in altındaysa tahıl ithalatı ya da kıtlık gerekir.'],
    ['Bilgisayar ve otomasyon birikimi', 'Ekonomiye yerleşmiş bilgisayar ve otomasyon düzeyi. Yavaş yerleşir (5 yılda yaklaşık yarısı); sistemin tavanını ve verimliliği yükseltir.'],
    ['Bağımlılık', 'Bir ülkenin Sovyet yardımına, kredisine, silahına ve ticaretine bağımlılığı. Statü yolunu açar.'],
    ['Halk havası', 'Uydu ülkelerde halkın ve yönetimin ruh hali. 36\'nın altında reform hareketi, grev ya da ulusal çizgi krizi çıkabilir.'],
    ['Nükleer denge', 'Sovyet stratejik başlıklarının ABD\'ninkine oranı 0,65\'i geçince kurulur. ABD krizlerde daha temkinli olur.'],
    ['Nükleer öncelik', 'Başlık üretimine verilen ağırlık. Yüksek öncelik konvansiyonel gücü azaltır.'],
    ['Rapor disiplini', 'Rakam şişirmeye karşı tutum. Ekranlarınızda hep gerçek rakam görünür; şişirme yalnızca dış dünyanın gördüğünü büyütür ve verimliliği düşürür.'],
    ['Petrol üretim eğrisi', 'Enerji sektörünün petrol çarpanı. Batı Sibirya sahaları yükseltir; eski sahalar zamanla tükenir.'],
    ['Bilgi akışı', 'Halka ulaşan Batı yayınları. Aydın muhalefetini, Baltık ve batı cumhuriyetlerinde ulusal hareketi ve uydu ülkelerin halk havasını etkiler.'],
    ['Batı\'nın tahmini', 'Batı istihbaratının ekonomimiz ve dış yükümüz hakkındaki tahmini. Washington kararlarını bu tahmine göre verir.'],
    ['ABD doktrini', 'Washington\'ın büyük stratejisi: kitlesel misilleme, esnek karşılık, yumuşama, Reagan doktrini, tek kutupluluk. Duruma göre değişir.'],
    ['Kongre\'nin şahinliği', 'ABD Kongresi\'nin sertliği. Savunma bütçesini ve silah sınırlama anlaşmalarının Senato onayını etkiler.'],
    ['Müdahale isteksizliği', 'Ağır yıpranmayla biten bir savaştan sonra ABD kamuoyunun yeni askerî müdahalelere karşı direnci (Vietnam sendromu).'],
    ['ABD çevreleme baskısı', 'Birliğin genişlemesine Washington\'ın tepkisi: komşulara yardım ve üs, ayrılıkçılara gizli destek, teknoloji ambargosu.'],
    ['Koordinasyon yükü', 'Genişleyen Birliğin yönetim yükü; devlet aygıtı kapasitesinden düşer.'],
    ['Ulusal hareket', 'Bir cumhuriyette ulusal bilincin ve bağımsızlık isteğinin gücü. Güvenle birlikte ayrılık riskini belirler.'],
    ['Aydın muhalefeti', 'Eğitimle, refahla ve açıklıkla büyüyen iç muhalefet. Memnuniyete ve kontrole yansır.'],
    ['KGB tahmini', 'Krizde ABD\'nin kararlılığına ilişkin istihbarat tahmini. Hata payı istihbarat kalitesine bağlıdır.'],
    ['Silah sınırlama', 'Kremlin–Beyaz Saray hattıyla yapılan anlaşmalar (SALT I, SALT II, INF). İki tarafın silahlanma yükünü azaltır.'],
    ['Komünist parti', 'Bir ülkedeki komünist partinin oy gücü ve örgütü. Seçimle iktidara gelme ya da darbe desteği için gereklidir.']
  ];
})();
