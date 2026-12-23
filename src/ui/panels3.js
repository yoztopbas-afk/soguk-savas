// V0.7 arayüz blokları: büyük aktörler, uydu ülke durumu, ABD iç siyaseti, bilgi akışı, nükleer denge,
// rapor disiplini ve petrol eğrisi, Batı'nın tahmini, demografi.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, kpi = U.kpi, btn = U.btn;
  var trustCls = function (v) { return v > 20 ? 'pos' : v < -20 ? 'neg' : ''; };

  // ---------- Genel bakış: büyük aktörler ----------
  U.powersBlock = function (s) {
    if (!CW.Powers) return ''; CW.Powers.init(s);
    var rows = CW.Powers.ACTORS.filter(function (id) { return s.countries[id] && s.countries[id].alive; }).map(function (id) {
      var c = s.countries[id], tr = s.rel[id] ? s.rel[id].SU.trust : 0, ag = CW.Powers.agenda(s, id);
      return '<tr class="click" data-a="open" data-v="country" data-id="' + id + '"><td>' + E(c.name) + '</td><td class="small">' + E(ag || '—') + '</td><td class="r ' + trustCls(tr) + '">' + CW.fmt(tr) + '</td></tr>';
    }).join('');
    var nato = s.orgs.NATO, wp = s.orgs.WARSAW && s.orgs.WARSAW.active ? s.orgs.WARSAW : s.orgs.COMECON;
    var h = '<details><summary><b>Büyük aktörler ve gündemleri</b> <span class="muted small">NATO uyumu ' + (nato && nato.active ? CW.pct(nato.cohesion, 0) : '—') + ' · ' + (wp && wp.active ? E(wp.name.replace(/ \(.*\)/, '')) + ' uyumu ' + CW.pct(wp.cohesion, 0) : '') + '</span></summary>';
    h += '<table><tr><th>Ülke</th><th>Gündem</th><th class="r">Güven</th></tr>' + rows + '</table>';
    h += '<div class="muted small">Gündemler teklif olarak gelir; koşullar oluşmazsa gelmez. Satırı tıklayarak ülke dosyasını açın.</div></details>';
    return h;
  };
  // ---------- Ülke dosyası: gündem ve uydu durumu ----------
  U.agendaBlock = function (s, c) {
    if (!CW.Powers) return ''; CW.Powers.init(s);
    var ag = CW.Powers.agenda(s, c.id), h = '';
    if (CW.Powers.isSat(s, c.id)) {
      var S = s.sats[c.id], T = CW.Powers.satTarget(s, c.id);
      h += '<h3>Uydu ülke durumu</h3><div class="grid3">' + kpi('Yönetim çizgisi', CW.Powers.LINE[S.lt]) + kpi('Halk havası', CW.fmt(S.mood) + '/100', S.mood < 36 ? 'neg' : S.mood > 60 ? 'pos' : '', 'Hedef ' + CW.fmt(T.t) + '. 36\'nın altında reform hareketi, grev ya da ulusal çizgi krizi çıkabilir.') + kpi('Batı\'ya döviz borcu', '%' + CW.fmt(S.wdebt * 100) + ' GSYH', S.wdebt > 0.15 ? 'neg' : '') + '</div>';
      h += '<table class="small">' + T.parts.map(function (p) { return '<tr><td>' + E(p[0]) + '</td><td class="r ' + (p[1] > 0 ? 'pos' : 'neg') + '">' + CW.sgn(p[1], 0) + '</td></tr>'; }).join('') + '</table>';
    } else if (ag) h += '<div class="small" style="margin-top:6px"><span class="muted">Gündemi:</span> ' + E(ag) + '</div>';
    if (U.fitLine) h += U.fitLine(s, c.id); // V0.10.3
    return h;
  };

  // ---------- ABD dosyası: iç siyaset ve Sovyet eylemleri ----------
  U.usPolBlock = function (s) {
    if (!CW.USPol) return ''; var A = CW.USPol, m = A.summary(s);
    var h = '<h3>ABD iç siyaseti</h3><div class="grid3">' + kpi('Temsilciler Meclisi', m.house) + kpi('Senato', m.senate) + kpi('Kongre\'nin şahinliği', CW.fmt(m.hawkC * 100) + '/100', m.hawkC > 0.6 ? 'neg' : m.hawkC < 0.4 ? 'pos' : '', 'Savunma bütçesini ve silah sınırlama anlaşmalarının Senato onayını etkiler') +
      kpi('Sivil haklar hareketi', CW.fmt(m.civil * 100) + '/100') + kpi('Barış hareketi', CW.fmt(m.peace * 100) + '/100', m.peace > 0.35 ? 'pos' : '', 'Yüksekse yönetim yumuşar, savunma bütçesi baskı altında') + kpi('Müdahale isteksizliği (sendrom)', CW.fmt(m.syndrome * 100) + '/100', m.syndrome > 0.3 ? 'pos' : '', 'Ağır yıpranmayla biten bir savaştan sonra ABD doğrudan askerî müdahaleden kaçınır') + '</div>';
    if (m.scandal > 0.3) h += '<div class="card small">Washington\'da süren skandal başkanın elini zayıflatıyor.</div>';
    h += '<h3>Amerikan iç siyasetine müdahale</h3><p class="muted small">Döviz maliyeti, bekleme süresi ve deşifre riski vardır. Deşifre olursa Washington ve Kongre şahinleşir. İstihbarat kalitesi riski düşürür.' + (m.exposed ? ' Şimdiye kadar ' + m.exposed + ' operasyon deşifre oldu.' : '') + '</p>';
    Object.keys(A.OPS).forEach(function (k) {
      var O = A.OPS[k], why = A.can(s, k);
      h += '<div class="topic"><span class="tt"><b>' + O.name + '</b> <span class="muted small">(' + O.cost + ' milyon $ · deşifre riski ~%' + CW.fmt(A.risk(s, k) * 100) + ')</span><br><span class="muted">' + E(O.desc) + '</span></span>' + btn('Uygula', 'usOp', { v: k }, why, 'sm') + '</div>';
    });
    if (m.signal) h += '<div class="small">Seçim sinyali verildi; etkisi seçim günü görülecek.</div>';
    return h;
  };
  H.usOp = function (el) { U.res(CW.USPol.act(U.s, el.dataset.v)); };

  // ---------- Kültür: bilgi akışı ----------
  U.infoBlock = function (s) {
    if (!CW.USPol) return ''; CW.USPol.init(s); var I = s.info;
    var h = '<h3>Bilgi akışı</h3><div class="grid3">' + kpi('Batı radyolarının yoğunluğu', CW.fmt(I.radio * 100) + '/100', '', 'ABD doktrinine, Helsinki sürecine ve döneme bağlı') + kpi('Halka ulaşan akış', CW.fmt(I.eff * 100) + '/100', I.eff > 0.4 ? 'neg' : '', 'Aydın muhalefetini, Baltık ve batı cumhuriyetlerinde ulusal hareketi, uydu ülkelerin halk havasını etkiler') + kpi('Karıştırma gideri', I.jam ? CW.fmt(CW.USPol.jamCost(s), 2) + ' mlr ₽/yıl' : 'yok') + '</div>';
    h += '<label><input type="checkbox" data-c="jam"' + (I.jam ? ' checked' : '') + '> <b>Batı radyolarını karıştır</b></label> <span class="muted small">Akışı yarıdan fazla azaltır; bütçeye yük olur' + (s.flags.helsinki !== undefined ? ' ve Helsinki taahhütlerine aykırı olduğu için çekiciliği aşındırır' : '') + '.</span>';
    return h;
  };
  H.jam = function (el) { U.res(CW.USPol.setJam(U.s, el.checked)); };

  // ---------- Savunma: nükleer denge ----------
  U.nukeBlock = function (s) {
    if (!CW.Nuke) return ''; var N = CW.Nuke, m = N.summary(s);
    var h = '<h3>Nükleer denge</h3><div class="grid3">' + kpi('Sovyet stratejik başlıkları', CW.fmt(m.su)) + kpi('ABD (istihbarat tahmini)', '~' + CW.fmt(m.usEst)) + kpi('Oran', CW.fmt(m.ratio, 2) + (m.parity ? ' · denge' : ''), m.ratio >= 0.65 ? 'pos' : m.ratio < 0.4 ? 'neg' : '', '0,65 üstü nükleer denge sayılır: ABD krizlerde daha temkinli, doğrudan müdahaleye daha isteksizdir') + '</div>';
    h += '<label class="f">Nükleer öncelik</label><select data-c="nukePrio">' + N.PRIO.map(function (t, i) { return '<option value="' + i + '"' + (m.prio === i ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select> <span class="muted small">Nükleer öncelik başlık üretimini hızlandırır ama konvansiyonel gücü %8 azaltır; asgari caydırıcılık konvansiyonel gücü %5 artırır.</span>';
    if (m.stage) {
      h += '<div class="small" style="margin-top:6px">Silah sınırlama: <b>' + E(N.STAGE[m.stage]) + '</b>' + (m.ratif[m.stage] === -1 ? ' (ABD Senatosu onaylamadı)' : '') + '</div>';
      h += '<label><input type="checkbox" data-c="nukeCheat"' + (m.cheat ? ' checked' : '') + '> Tavanları gizlice aş</label> <span class="muted small">Başlık sayısı anlaşmaya rağmen büyür; her yıl deşifre olma ihtimali ~%25 — olursa anlaşma bir aşama geriler, gerilim artar.</span>';
    } else h += '<div class="muted small" style="margin-top:6px">Silah sınırlama anlaşmaları Kremlin–Beyaz Saray hattı üzerinden yapılır (SALT I, SALT II, INF).</div>';
    return h;
  };
  H.nukePrio = function (el) { U.res(CW.Nuke.setPrio(U.s, +el.value)); };
  H.nukeCheat = function (el) { U.res(CW.Nuke.setCheat(U.s, el.checked)); };

  // ---------- Ekonomi: rapor disiplini ve petrol ----------
  U.realBlock = function (s) {
    if (!CW.Real) return ''; var R = CW.Real, m = R.summary(s);
    var h = '<h3>Rapor disiplini ve enerji</h3>';
    h += '<label class="f">Rakam şişirmeye karşı tutum</label><select data-c="pad">' + R.PAD.map(function (t, i) { return '<option value="' + i + '"' + (m.pad === i ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select><div class="muted small">' + E(R.PAD_DESC[m.pad]) + ' Ekranlarınızdaki rakamlar her zaman gerçektir.</div>';
    h += '<div class="grid2" style="margin-top:6px">' + kpi('Petrol üretim eğrisi', CW.fmt(m.oil * 100), m.oil < 0.95 ? 'neg' : m.oil > 1.1 ? 'pos' : '', s.flags.wsib !== undefined ? 'Batı Sibirya sahaları devrede; eski sahalar zamanla tükenir. Enerji teknolojisi ve Batı teknolojisi ithalatı düşüşü yavaşlatır.' : 'Batı Sibirya petrol sahaları programı (1960 sonrası) enerji üretimini büyütür; eski Volga–Ural sahaları 1975 sonrası tükenmeye başlar.') + kpi('Dış dünyanın gördüğü büyüklük', CW.fmt(m.padIdx * 100) + ' (gerçek = 100)', '', 'Yabancı hükümetler rakamlarımızı yalnızca kendi istihbaratlarıyla düzeltebilir') + '</div>';
    return h;
  };
  H.pad = function (el) { U.res(CW.Real.setPad(U.s, +el.value)); };

  // ---------- İstihbarat: Batı'nın tahmini ----------
  U.westLine = function (s) {
    if (!CW.Real) return ''; var m = CW.Real.summary(s);
    return '<div class="card small"><b>Batı\'nın tahmini:</b> CIA ekonomimizi ' + CW.fmt(m.westGdp) + ' mlr ₽ (ABD\'nin %' + CW.ek(CW.fmt(m.westRatio * 100), 'si') + ') ve müttefiklere aktardığımız yükü GSYH\'nin %' + CW.ek(CW.fmt(m.burden * 100, 1), 'si') + ' olarak hesaplıyor' + (m.burden > 0.025 ? '; Washington bizi silahlanma yarışıyla yormayı düşünebilir' : '') + '.</div>';
  };

  // ---------- Cumhuriyetler: demografi ----------
  U.demoLine = function (s) {
    if (!s.demo) return ''; var d = s.demo;
    return '<div class="card small"><b>Demografi:</b> Müslüman cumhuriyetlerin nüfus payı %' + CW.fmt(d.mus * 100, 1) + ' (1953: %11,5), Slav payı %' + CW.fmt(d.slav * 100) + '. Orta Asya\'da hızlı nüfus artışı ulusal bilinci güçlendiriyor; iş gücü sanayi bölgelerine göç etmiyor' + (d.mus > 0.15 ? ' (hafif verimlilik kaybı)' : '') + '.</div>';
  };
})();
