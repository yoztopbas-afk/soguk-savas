// Sağ panel dosyaları (V0.2): SSCB özeti, ülke dosyası (diplomasi odaklı), sömürge, Sovyet cumhuriyeti.
// Haritadan bir ülkeye tıklayınca açılır; harita görünür kalır. Tüm bilgiler simülasyon durumundan türetilir.
(function () {
  'use strict';
  var U = CW.UI, S = U.S, P = U.P, H = U.H, E = CW.esc, D = CW.DATA, btn = U.btn, kpi = U.kpi, whyList = U.whyList, MC = CW.MapColor, Dp = CW.Diplomacy;
  var rel = function (label, v, min, max, cls, title) {
    var mid = min < 0, w = mid ? Math.abs(v) / max * 50 : v / max * 100, left = mid ? (v >= 0 ? 50 : 50 - w) : 0;
    return '<div class="relrow"' + (title ? ' title="' + E(title) + '"' : '') + '><span>' + label + '</span><div class="dbar ' + (mid ? 'mid ' : '') + (cls || '') + '"><i style="left:' + left + '%;width:' + CW.clamp(w, 0, 100) + '%;' + (mid && v < 0 ? 'background:#3E4C5C' : '') + '"></i></div><span class="v ' + (mid ? (v >= 0 ? 'pos' : 'neg') : '') + '">' + CW.fmt(v) + '</span></div>';
  };
  var flag = function (s, id) { return '<div class="dflag">' + CW.FLAG.svg(s, id, 46, 30) + '</div>'; };;
  var NEED_LBL = { dev: 'Kalkınma', security: 'Güvenlik', independence: 'Bağımsızlık', trade: 'Ticaret', tech: 'Teknoloji', ideology: 'İdeoloji', prestige: 'İtibar', territory: 'Toprak' };

  U.accounts = function (s, id, title, who) {
    var cq = CW.Conseq ? CW.Conseq.open(s, id) : [], bl = CW.Bloc && id !== 'SU' ? CW.Bloc.view(s, id) : null, bh = bl ? '<h3>Blok içindeki tartışma</h3><div class="card small">' + bl.map(E).join('<br>') + '</div>' : ''; if (!cq.length) return bh;
    return bh + '<h3>' + title + '</h3>' + cq.map(function (q) { return '<div class="card small"><b>' + E(q.title) + '</b> <span class="muted">(' + CW.dateStr(q.t) + ')</span><br>' + E(q.owe) + '<br><span class="muted">' + who + '</span> ' + E(q.remembers) + '<br><span class="muted">Ne olabilir:</span> ' + E(q.watch) + '</div>'; }).join('');
  };
  // V0.10: ilişki boyutları, çıkar örtüşmesi ve kurumların ayrı değerlendirmeleri (sim/reports.js)
  U.dimBlock = function (s, id) {
    var D = CW.Reports ? CW.Reports.dims(s, id) : null; if (!D) return '';
    var V = CW.Reports.view(s, id), O = CW.Reports.overlap(s, id), tone = { '1': 'pos', '0': '', '-1': 'neg' }, word = { '1': 'yakınlaşmadan yana', '0': 'kararsız', '-1': 'temkinli' };
    return '<h3>İlişkinin boyutları</h3><table class="small">' + D.map(function (d) { return '<tr><td style="width:130px">' + d.name + '</td><td style="width:60px"><b class="' + (d.k === 'rival' ? (d.lvl >= 2 ? 'neg' : '') : d.lvl >= 2 ? 'pos' : '') + '">' + d.txt + '</b></td><td class="muted">' + E(d.why) + '</td></tr>'; }).join('') + '</table>' +
      (O.length ? '<div class="small" style="margin-top:4px"><span class="muted">Çıkarlarımız:</span> ' + O.map(function (o) { return E(o.goal) + ' — <span class="' + (o.met ? 'pos' : '') + '">' + E(o.txt) + '</span>'; }).join('; ') + '</div>' : '') +
      '<h3>Kurumlar ne diyor?</h3>' + V.list.map(function (r) { return '<div class="small"><b>' + r.name + '</b>' + (r.lean === null ? '' : ' <span class="' + tone[r.lean] + '">' + word[r.lean] + '</span>') + ': ' + E(r.txt) + ' <span class="muted">(' + E(r.src) + '; güvenilirlik ' + r.conf + ')</span></div>'; }).join('') + (V.note ? '<div class="card small">' + E(V.note) + '</div>' : '');
  };
  // ---------- SSCB ----------
  S.ussr = function (s) {
    var e = s.econ, L = CW.leader(s), pop = CW.Economy.popAll(s), cap = CW.Cap.state(s);
    var allies = Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent'].indexOf(c.suStatus) >= 0; });
    var h = '<div class="dhead"><div class="lpt">' + CW.Portrait.char(s, CW.leader(s), 46, 56) + '</div><div class="dmeta"><b>' + E(CW.leader(s).name) + '</b> (' + CW.age(s, CW.leader(s)) + ')<br>' + E(CW.Politics.regime(s)) + '</div></div>';
    h += '<table><tr><td class="muted">Lider</td><td>' + E(L.name) + ' (' + CW.age(s, L) + ')</td></tr><tr><td class="muted">Nüfus</td><td>' + CW.fmt(pop, 1) + ' milyon</td></tr><tr><td class="muted">Ekonomi</td><td>' + E(CW.Economy.model(s)) + '</td></tr><tr><td class="muted">Blok</td><td>Doğu Bloku · ' + allies.length + ' müttefik/uydu</td></tr></table>';
    h += '<div class="small" style="margin:6px 0">' + allies.map(function (c) { return '<span class="pill" data-a="side" data-v="country" data-id="' + c.id + '" style="cursor:pointer">' + E(U.shortName(s, c.id)) + '</span>'; }).join('') + '</div>';
    var usMil = s.intel.est.USA && s.intel.est.USA.vals.mil ? s.intel.est.USA.vals.mil.v : s.us.mil;
    h += '<h3>Ülke durumu</h3>' +
      rel('Ekonomi', CW.clamp(50 + e.growth * 600, 0, 100), 0, 100, '', 'Büyüme ' + CW.pct(e.growth)) +
      rel('Ordu', CW.clamp(s.countries.SU.mil / Math.max(1, usMil) * 50, 0, 100), 0, 100, 'c', 'ABD tahminine göre askerî güç dengesi') +
      rel('Toplum', s.satisfaction, 0, 100, '', 'Halk memnuniyeti') +
      rel('Siyasi istikrar', (s.partySupport + s.control) / 2, 0, 100, 'c', 'Parti desteği ve devlet kontrolü') +
      rel('Devlet aygıtı', CW.clamp(100 - cap.ratio * 60, 0, 100), 0, 100, 'c', 'Yük ' + CW.fmt(cap.load, 1) + ' / kapasite ' + CW.fmt(cap.cap, 1));
    var UT = CW.Economy.unionTotals(s);
    h += '<div class="small">Birlik reel GSYH: ' + CW.fmt(UT.real, 1) + ' mlr ₽ · nominal: ' + CW.fmt(UT.nominal, 1) + ' mlr ₽ · kişi başı reel: ' + CW.fmt(UT.perCap, 0) + ' ₽ (tüm üye nüfusu).</div>';
    var B = CW.Economy.brief(s);
    h += '<h3>Öncelikli konular</h3>';
    var items = [];
    s.decisions.filter(function (d) { return d.critical; }).forEach(function (d) { items.push('<div class="bn crit" data-a="openDec" data-id="' + d.id + '"><span class="bt"><b>' + E(d.title) + '</b></span></div>'); });
    if (B.main) items.push('<div class="bn" data-a="navTab" data-v="economy" data-k="eco" data-t="brief"><span class="bt"><b>' + E(B.main.text) + '</b><br><span class="muted">' + E(B.main.cause).slice(0, 120) + '</span></span></div>');
    s.decisions.filter(function (d) { return !d.critical; }).slice(0, 3).forEach(function (d) { items.push('<div class="bn" data-a="openDec" data-id="' + d.id + '"><span class="bt">' + E(d.title) + '</span></div>'); });
    h += items.join('') || '<p class="muted">Acil bir konu yok.</p>';
    h += U.accounts(s, 'SU', 'İçeride açık hesaplar', 'Kim ne hatırlıyor:');
    h += '<p class="muted small" style="margin-top:8px">Haritada bir ülkeye tıklayarak diplomatik dosyasını açın.</p>';
    return { title: 'Sovyetler Birliği', html: h };
  };

  // ---------- Ülke dosyası ----------
  S.country = function (s, a) {
    var c = s.countries[a.id]; if (!c) return { title: 'Ülke', html: 'Bulunamadı' };
    if (!c.alive) return { title: c.name, html: '<p class="muted">Bu devlet artık mevcut değil.</p>' };
    if (c.id === 'SU') return S.ussr(s);
    var T = U.tabs('dos', [['sum', 'Özet'], ['neg', 'Müzakere'], ['act', 'Eylemler']].concat(c.id === 'USA' ? [] : [['inv', 'Yatırım']]).concat([['int', 'İstihbarat']])), h = T.html, pf = CW.World.profile(s, c.id), R = s.rel[c.id];
    var lname = c.id === 'USA' && s.us && s.us.presName ? s.us.presName : c.leader; // V0.8.5: ABD için ad ve portre aynı kaynaktan (s.us)
    var head = '<div class="dhead">' + ((c.gov !== 'democracy' || (CW.Portrait.leaderId && CW.Portrait.leaderId(s, c.id))) && c.leader ? '<div class="lpt">' + CW.Portrait.leader(s, c.id, 40, 48) + '</div>' : '') + '<div class="dmeta"><b>' + E(U.govName(c.gov)) + '</b>' + (c.leader ? ' · ' + E(lname) : '') + '<br>Moskova ile: <b>' + CW.World.statusName(c.suStatus) + '</b> · ' + E(MC.blocName(s, MC.bloc(s, c.id))) + '</div></div>';
    if (T.cur === 'sum') {
      h += ((c.gov !== 'democracy' || (CW.Portrait.leaderId && CW.Portrait.leaderId(s, c.id))) && c.leader ? '<div class="dhead"><div class="lpt">' + CW.Portrait.leader(s, c.id, 40, 48) + '</div><div class="dmeta"><b>' + E(lname) + '</b><br><span class="muted small">' + E(U.govName(c.gov)) + (c.ldr ? ' · ' + (CW.year(s.t) - c.ldr.born) + ' yaş' : '') + '</span></div></div>' : '') + U.factTable(s, c) + (R && U.needLine ? U.needLine(s, c) : '') + U.actionBtns(s, c);
      if (pf.security.length || pf.orgs.length) h += '<div class="small"><span class="muted">Güvenlik bağları:</span> ' + (pf.security.map(E).join(', ') || 'yok') + '</div>';
      if (CW.World.atWar(s, c.id)) h += '<div class="small neg">Savaşta: ' + s.wars.filter(function (w) { return w.active && (w.a.indexOf(c.id) >= 0 || w.b.indexOf(c.id) >= 0); }).map(function (w) { return '<a href="#" data-a="openWar" data-id="' + w.id + '">' + E(w.name) + '</a>'; }).join(', ') + '</div>';
      if (R) {
        h += '<h3>Moskova ile ilişkiler</h3>' + rel('Siyasi güven', R.SU.trust, -100, 100) + rel('Ekonomik ilişki', R.SU.econ, 0, 100) + rel('Askerî yakınlık', R.SU.mil, 0, 100, 'c') + rel('Tehdit algısı', R.SU.threat, 0, 100, 'c');
        if (c.id !== 'USA') h += '<div class="muted small">Washington ile güven: <b>' + CW.fmt(R.USA.trust) + '</b> · ABD\'den tehdit algısı ' + CW.fmt(R.USA.threat) + '</div>';
      }
      if (c.id !== 'USA') h += U.dimBlock(s, c.id);
      if (c.id === 'USA') { h += U.usBlock(s) + U.hotBlock(s) + (U.usPolBlock ? U.usPolBlock(s) : ''); return { title: c.name, html: h }; }
      h += U.innerBlock(s, c); if (U.agendaBlock) h += U.agendaBlock(s, c);
      var gv = CW.Goals ? CW.Goals.view(s, c.id) : null;
      if (gv) h += '<h3>Stratejik hedefleri</h3>' + gv.list.map(function (g) { return '<div class="small"><b>' + g.name + '</b>' + (g.str ? ' <span class="muted">(' + g.str + ')</span>' : '') + ': ' + E(g.text) + '</div>'; }).join('') + (gv.hidden ? '<div class="muted small">Başka hedefleri de olabilir: KGB istasyonu güçlendikçe netleşir.</div>' : '') + (gv.act ? '<div class="small"><span class="muted">Son adımı (' + CW.dateStr(gv.act.t) + '):</span> ' + E(gv.act.txt) + '</div>' : '');
      h += '<h3>Ne istiyor?</h3><table>' + pf.needs.map(function (n) { return '<tr><td style="width:90px"><b>' + NEED_LBL[n.k] + '</b></td><td class="small">' + E(n.text) + '</td></tr>'; }).join('') + '</table>';
      if (pf.expects.length) h += '<div class="small" style="margin-top:4px"><span class="muted">Moskova\'dan beklentisi:</span> ' + pf.expects.map(E).join('; ') + '</div>';
      h += '<h3>Tehdit algısı</h3><div class="small">' + (pf.threat ? 'Sovyetler Birliği\'nden: <b>' + pf.threat.su + '</b>/100' + (pf.threat.top && pf.threat.top[1] > 1 ? ' (başlıca neden: ' + E(pf.threat.top[0]) + ')' : '') + '. ABD\'den: ' + pf.threat.us + '/100.' : '') + (pf.foes.length ? '<br>Bölgesel düşmanlıklar: ' + pf.foes.map(function (f) { return E(CW.cname(s, f.id)) + ' (' + Math.round(f.v) + ')'; }).join(', ') : '') + '</div>';
      h += U.accounts(s, c.id, 'Bu ilişkide açık hesaplar', 'Karşı taraf ne hatırlıyor:');
      if (pf.disputes.length || pf.goodwill.length) {
        h += '<h3>Geçmiş</h3>';
        pf.disputes.forEach(function (m) { h += '<div class="small"><span class="muted">' + (m.t < 0 ? '1953 öncesi' : CW.dateStr(m.t)) + '</span> ' + E(m.text) + ' <b class="neg">' + CW.sgn(m.w, 1) + '</b></div>'; });
        pf.goodwill.forEach(function (m) { h += '<div class="small"><span class="muted">' + (m.t < 0 ? '1953 öncesi' : CW.dateStr(m.t)) + '</span> ' + E(m.text) + ' <b class="pos">' + CW.sgn(m.w, 1) + '</b></div>'; });
        h += '<div class="muted small">Hafıza zamanla ve yönetim değişimleriyle zayıflar, ama silinmez.</div>';
      }
      h += '<h3>Ticaret ve anlaşmalar</h3>' + (pf.treaties.length ? pf.treaties.map(function (t) { return '<div class="small">' + E(t.name) + ' <span class="muted">(' + CW.dateStr(t.start) + ')</span></div>'; }).join('') : '<div class="small muted">SSCB ile yürürlükte anlaşma yok.</div>') + (pf.orgs.length ? '<div class="small"><span class="muted">Kuruluşlar:</span> ' + pf.orgs.map(E).join(', ') + '</div>' : '');
      h += '<div class="row" style="margin-top:8px">' + btn('Müzakereye aç', 'tab', { k: 'dos', v: 'neg' }, null, 'sm') + btn('Anlaşma masası', 'treatyWith', { id: c.id }, null, 'sm sec') + btn('Haritada göster', 'focus', { v: c.terr[0] || '' }, c.terr.length ? null : 'Toprağı yok', 'sm sec') + '</div>';
    }
    if (T.cur === 'inv') h += U.investCountry(s, c);
    if (T.cur === 'neg') {
      h += '<p class="small">Her madde bu ülkenin gözünden değerlendirilir (çıkar profili, güven, geçmiş). Seçtiğiniz maddeler alttaki taslakta birikir; başka ülke eklemek için masayı açın.</p>' + U.orderLine(s, c);
      h += pf.topics.map(function (tp, i) { return '<div class="topic"><span class="st ' + tp.st + '">' + { open: 'açık', cond: 'koşullu', closed: 'kapalı' }[tp.st] + '</span><span class="tt">' + E(tp.text) + (tp.st === 'closed' && !tp.reason && tp.why ? '<small class="muted"><br>' + E(tp.why) + '</small>' : '') + '</span><span class="muted small">' + CW.sgn(tp.v) + '</span>' + (U.inDraft(c.id, tp.cl) >= 0 ? btn('Eklendi', 'topic', { id: c.id, v: i }, null, 'sm') : btn('Ekle', 'topic', { id: c.id, v: i }, tp.reason || null, 'sm sec')) + '</div>'; }).join('');
      h += '<div class="muted small" style="margin-top:4px">Açık: kendi başına kabul edilebilir. Koşullu: karşılığında bir şey ister. Kapalı: karşılığında ne verirseniz verin şu an reddeder; önce koşul değişmeli.</div>';
      if (c.id !== 'USA') {
        h += U.depthBlock(s, c) + U.statusBlock(s, c);
        var my = Object.values(s.orgs).filter(function (o) { return o.active && o.leader === 'SU'; });
        if (my.length) h += '<h3>Kuruluşa davet</h3>' + my.map(function (o) { var m = Dp.membership(s, o.id, c.id); return '<div class="small">' + btn(E(o.name) + ' (fayda ' + CW.fmt(Dp.orgUtility(s, c.id, o)) + ')', 'orgInv2', { k: o.id, v: c.id }, m.canJoin ? null : m.reason, 'sm sec') + ' ' + E(m.reason) + '</div>'; }).join('');
      }
      h += U.draftBar(s, c.id);
    }
    if (T.cur === 'act') {
      h += '<p class="small">Aynı ay içinde istediğiniz kadar eylem yapabilirsiniz. Maliyetler gerçektir: döviz, güven, komşuların ve Washington\'ın tepkisi.</p>';
      Object.keys(Dp.ACTIONS).filter(function (k) { return k !== 'colony'; }).forEach(function (k) {
        var A = Dp.ACTIONS[k];
        if (k === 'release' && ['satellite', 'dependent'].indexOf(c.suStatus) < 0) return;
        if (c.id === 'USA' && ['aid', 'arms', 'fundLeft', 'coup', 'recognize'].indexOf(k) >= 0) return;
        if (k === 'recognize' && (c.flags.recognized || !CW.Diplomacy.unrecognized(U.s || s, c.id))) return;
        var cd = c.flags['cd_' + k] && s.t < c.flags['cd_' + k] ? 'Süreç sürüyor: ' + (c.flags['cd_' + k] - s.t) + ' ay' : (k === 'embargo' && c.flags.embargo_SU ? null : U.dryRun(s, function (x) { return Dp.act(x, k, c.id); }));
        var pv = Dp.preview ? Dp.preview(s, k, c.id) : [], vs = k === 'visit' && U.visitSum(c); if (vs && vs.n) pv = ['Güven +' + CW.fmt(vs.g, 1) + ' (tek tıkta ' + vs.n + ' görüşme)'].concat(pv.slice(1)); var adv = CW.Politics.dipAdvice ? CW.Politics.dipAdvice(s, k, c.id) : [];
        h += '<div class="topic"><span class="tt"><b>' + A.name + '</b><br><span class="muted">' + E(A.desc || '') + '</span>' + (pv.length ? '<br><span class="small">Beklenen: ' + pv.map(E).join(' · ') + '</span>' : '') + (adv.length ? '<br><span class="small">' + adv.map(function (a) { return '<span class="' + (a.v > 0 ? 'pos' : 'neg') + '">' + E(a.inst) + ': ' + E(a.txt) + '</span>'; }).join(' ') + '</span>' : '') + '</span>' + btn(k === 'embargo' && c.flags.embargo_SU ? 'Kaldır' : 'Uygula', 'dipAct', { k: k, v: c.id }, cd, 'sm ' + (k === 'coup' || k === 'threaten' ? 'danger' : '')) + '</div>';
      });
      if (c.id !== 'USA') h += '<h3>Stratejik karar</h3><div class="topic"><span class="tt"><b>Savaş seçeneğini değerlendir</b><br><span class="muted">Genelkurmay planı ve tahmini, Prezidyum üyelerinin tutumu, zemin hazırlama ve oylama.</span></span>' + btn('Savaş odası', 'warRoom', { v: c.id }, null, 'sm danger') + '</div>';
    }
    if (T.cur === 'int') {
      if (c.id === 'USA') h += U.usBlock(s);
      else {
        var pub = CW.Intel.public(s, c.id), est = s.intel.est[c.id];
        h += '<h3>Kamuya açık bilgiler</h3><div class="grid2">' + kpi('GSYH', CW.fmt(c.gdp, 0) + ' mlr $') + kpi('Nüfus', CW.fmt(c.pop, 1) + ' mn') + kpi('Resmî büyüme', CW.pct(pub.growth)) + kpi('İstikrar (resmî)', CW.fmt(pub.stab * 100)) + '</div>' + (pub.closed ? '<div class="muted small">Kapalı rejim: resmî veriler güvenilir olmayabilir.</div>' : '');
        h += U.knowBlock(s, c) + U.kgbStationBlock(s, c.id) + U.kgbProgBlock(s, c.id) + btn(s.intel.watch.indexOf(c.id) >= 0 ? 'Öncelikli hedeften çıkar' : 'Öncelikli istihbarat hedefi yap', 'watch', { v: c.id }, null, 'sm sec');
        if (R) { var x = CW.World.explain(s, c.id, 'SU'); h += '<details><summary>Güven neden bu düzeyde?</summary>' + whyList(x.trust) + '</details><details><summary>Tehdit algısının nedenleri</summary>' + whyList(x.threat) + '</details>'; }
      }
    }
    return { title: c.name, html: h };
  };
  // V0.11.1: maddeyi ekleme/çıkarma ve taslak satırı ui/ordersui.js'te; ekran değişmez

  // ---------- Sömürge ----------
  S.colony = function (s, a) {
    var col = s.colonies[a.id]; if (!col) { var o = CW.Land.owner(s, a.id); return S.country(s, { id: o }); }
    var h = '<div class="dhead">' + flag(s, col.owner) + '<div class="dmeta"><b>' + E(CW.cname(s, col.owner)) + ' yönetiminde</b><br>Sömürge / vesayet bölgesi</div></div>';
    h += '<h3>Bağımsızlık baskısı</h3>' + rel('Baskı', col.pr * 100, 0, 100) + rel('Sovyet desteği (doygun ölçek)', CW.colSup(col) * 100, 0, 100, 'c');
    h += '<p class="small">Baskı 100\'e ulaştığında bölge barışçıl yoldan ya da savaşla bağımsız olur. Yeni devletin karakterini hareket belirler: Sovyet desteğiyle silahlı mücadele ve güçlü sol sosyalist, destek ya da silahlı mücadele milliyetçi-solcu, destek yoksa Batı yanlısı ya da tarafsız bir yönetim doğurur. Yeni devlet yüksek egemenlikle doğar ve Moskova\'ya otomatik bağlanmaz.</p>';
    h += U.kgbProgBlock(s, a.id);
    h += btn(E(CW.cname(s, col.owner)) + ' dosyasını aç', 'side', { v: 'country', id: col.owner }, null, 'sm sec');
    return { title: col.name, html: h };
  };
  // ---------- Sovyet cumhuriyeti ----------
  S.republic = function (s, a) { var r = P.republic(s, a); return r; };
  // Çekmece uyumluluğu (eski bağlantılar)
  P.country = function (s, a) { return S.country(s, a); };
  P.colony = function (s, a) { return S.colony(s, a); };
  P.decisionsTab = P.files;
})();

// V0.3.1: statü teklifleri gerekçeleriyle ve Birliğe katılımın artı/eksileri
(function () {
  'use strict';
  var U = CW.UI, E = CW.esc, Dp = CW.Diplomacy, btn = U.btn;
  U.statusBlock = function (s, c) {
    var cur = c.suStatus || 'none';
    var h = '<h3>İlişki statüsü teklif et</h3><div class="small muted">Puan, karşı tarafın gerçek değerlendirmesidir (0 ve üstü kabul). Basamak atlamak mümkün ama pahalıdır; büyük ve ulusal gururu güçlü devletler zor razı olur, yeni kurulmuş rejimler birkaç yıl bekler.</div><table class="fc">';
    var ND = CW.Needs, need = ND && ND.needy(s, c.id); if (U.needLine) h = '<h3>İlişki statüsü teklif et</h3>' + U.needLine(s, c, true) + h.slice(h.indexOf('</h3>') + 5);
    Dp.STATUS.filter(function (x) { return x !== cur; }).forEach(function (x) {
      var parts = Dp.statusParts(s, c.id, x), v = CW.sum(parts, function (p) { return p[1]; }), ask = ND ? ND.ask(s, c.id, x) : null, free = need && ['econ', 'strategic', 'ally'].indexOf(x) >= 0 && Dp.RANK[x] > (Dp.RANK[cur] || 0);
      var want = free && v >= 0 ? Object.keys(ND.WANT).map(function (k) { return btn(ND.WANT[k] === 'ucuz mal' ? 'Teklif et, ucuz mal iste' : 'Teklif et, üs iste', 'status', { k: x, v: c.id, w: k }, ND.wantWhy(s, c.id, k), 'sm sec'); }).join(' ') : '';
      var gate = (x === 'satellite' || x === 'soviet') && c.gov !== 'communist' ? 'Sosyalist yönetim gerekir' : x === 'soviet' && CW.year(s.t) < 1956 ? '1956\'dan önce mümkün değil' : null, lt = x === 'soviet' && !gate ? CW.Empire.linkTxt(s, c.id) : '';
      var rk = c.flags && c.flags['stRej_' + x] && s.t - c.flags['stRej_' + x] < 6 ? 'Yakın zamanda reddetti' : null;
      var neg = parts.filter(function (p) { return p[1] < 0; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 2), pos = parts.filter(function (p) { return p[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 2);
      h += '<tr><td><b>' + CW.World.statusName(x) + '</b><div class="hint" style="margin:0">' + pos.map(function (p) { return E(p[0]) + ' <span class="pos">' + CW.sgn(p[1], 0) + '</span>'; }).concat(neg.map(function (p) { return E(p[0]) + ' <span class="neg">' + CW.sgn(p[1], 0) + '</span>'; })).join(' · ') + '</div>' + (ask ? '<div class="small">Karşılığında istediği: <b>' + E(ask.txt) + '</b> <span class="muted">' + E(ask.why) + '</span></div>' : free ? '<div class="small">Şart koşmuyor. ' + want + '</div>' : '') + (lt ? '<div class="small ' + (CW.Empire.link(s, c.id) === 'far' ? 'warnline' : 'muted') + '">' + E(lt) + '</div>' : '') + ((x === 'ally' || x === 'dependent') && (Dp.RANK[cur] || 0) < 3 && Dp.backyard(s, c.id) ? '<div class="warnline small">ABD\'nin yakınında: Washington bu ittifakı krizle karşılar.</div>' : '') + '</td><td class="r ' + (v >= 0 ? 'pos' : 'neg') + '" style="white-space:nowrap">' + CW.sgn(v, 0) + '</td><td class="r">' + btn(ask && v >= 0 ? 'Karşıla ve teklif et' : 'Teklif', 'status', { k: x, v: c.id }, gate || rk || (ask && v < 0 ? 'Önce güven ve ilişkinin derinliği artmalı' : null), 'sm ' + (v >= 0 ? '' : 'sec')) + '</td></tr>';
    });
    h += '</table>';
    if (cur !== 'soviet') h += '<details><summary>Birliğe katılırsa: artılar ve eksiler</summary>' + U.unionPreview(s, c) + '</details>';
    return h;
  };
  U.unionPreview = function (s, c) {
    var V = CW.Union.preview(s, c.id, 'voluntary'), A = CW.Union.preview(s, c.id, 'annex'), f = function (x, d) { return CW.fmt(x, d === undefined ? 1 : d); };
    var yes = c.gov === 'communist' ? Dp.referendum(s, c.id) : null;
    return '<table class="fc"><tr><th></th><th class="r">İlk yıl</th><th class="r">Tam entegrasyon</th></tr>' +
      '<tr><td class="pos">Birlik ekonomisine mal/hammadde (GSYH\'ye katkı)</td><td class="r">+%' + f(V.now.inflowPct * 100) + '</td><td class="r">+%' + f(V.full.inflowPct * 100) + '</td></tr>' +
      '<tr><td class="pos">Bütçe geliri</td><td class="r">+' + f(V.now.rev, 2) + ' mlr ₽</td><td class="r">+' + f(V.full.rev, 2) + '</td></tr>' +
      (V.now.fx >= 1 || V.full.fx >= 1 ? '<tr><td class="pos">Döviz' + (V.oil ? ' (petrol)' : '') + '</td><td class="r">+' + f(V.now.fx, 0) + ' mn $</td><td class="r">+' + f(V.full.fx, 0) + '</td></tr>' : '') +
      '<tr><td class="neg">Kalkınma aktarımı (temel düzey)</td><td class="r">−' + f(V.now.transfer, 2) + ' mlr ₽</td><td class="r">−' + f(V.full.transfer, 2) + '</td></tr>' +
      '<tr><td class="neg">Güvenlik ve yönetim (gönüllü / ilhak)</td><td class="r">−' + f(V.now.sec, 2) + ' / −' + f(A.now.sec, 2) + '</td><td class="r"></td></tr></table>' +
      '<ul class="small chl"><li class="pos">Askerî güç +' + f(V.mil) + ' (ilhakta +' + f(A.mil) + '); ' + f(V.pop) + ' milyon nüfus ayrı bölgesel hesapta — Rusya\'daki halkın yaşam standardı bölünmez.</li>' +
      '<li class="neg">Devlet aygıtına 24 ay yük (gönüllü 1,5 / ilhak 3); uluslararası gerilim +' + V.tension + ' (ilhakta +' + A.tension + '); bütün ülkelerin hafızasına yazılır.</li>' +
      '<li class="neg">Ayrı devlet olarak BM\'deki oyu, kuruluş üyelikleri ve kendi ordusu sona erer.</li>' +
      '<li>Yerel memnuniyet başlangıçta ' + V.sat + ' (ilhakta ' + A.sat + '), ulusal hareket ' + V.nat + ' (ilhakta ' + A.nat + '). Entegrasyon ~15 yıl sürer; bölgesel yatırım hızlandırır.</li>' +
      (yes !== null ? '<li>Halkoylamasında tahmini evet oranı: %' + f(yes * 100, 0) + ' — kabul ihtimali %' + f(Dp.refPass(yes) * 100, 0) + ' (oyların yarısından fazlası gerekir; tahminin hata payı ±6 puan)</li>' : '') + '</ul>';
  };
})();

// V0.4: ülkenin iç siyaseti (komünist parti, bağımlılık, dış tehdit) ve kırmızı hat
(function () {
  'use strict';
  var U = CW.UI, E = CW.esc, IN = CW.Influence, H = U.H;
  var bar = function (lbl, v, max, cls, note) { var p = CW.clamp(v / max, 0, 1) * 100; return '<div class="relrow wide"><span>' + lbl + '</span><div class="dbar ' + (cls || '') + '"><i style="left:0;width:' + p.toFixed(0) + '%"></i></div><span class="v">' + note + '</span></div>'; };
  U.innerBlock = function (s, c) {
    if (!IN) return '';
    var cp = IN.cp(s, c), dep = c.dep || 0, th = IN.threat(s, c.id);
    var h = '<h3>İç siyaset ve Moskova\'ya bağlılık</h3>';
    var KN = CW.Know, ks = KN.num(s, c.id, 'cps', 0, 1), ko = KN.num(s, c.id, 'cpo', 0, 1), legal = c.gov === 'communist' ? ' · iktidarda' : cp.legal ? (cp.front ? ' · rejim cephesi içinde yasal' : ' · yasal') : ' · yasaklı';
    if (ks.hidden) h += '<div class="small"><span class="muted">Komünist parti:</span> ' + E(legal.replace(' · ', '')) + ' · gücü ve örgütü bilinmiyor (' + E(ks.why) + ')</div>';
    else { h += bar('Komünist parti (oy gücü)', ks.v, 0.6, 'r', KN.rangeTxt(ks, true) + legal); h += bar('Parti örgütlenmesi', ko.v, 1, 'r', KN.rangeTxt(ko, true)); }
    h += bar('Sovyet yardımına bağımlılık', dep, 100, 'r', CW.fmt(dep));
    h += bar('Dış tehdit', th, 100, '', CW.fmt(th));
    var tips = [];
    if (c.gov === 'democracy') tips.push(cp.legal ? (cp.str >= 0.3 ? 'Parti seçimlerde halk cephesi hükümetine girebilir; %42 ve güçlü örgütle iktidara gelebilir.' : 'Parti %30 oy gücüne ulaşırsa seçimlerde koalisyona girebilir.') : 'Parti yasaklı: "sol partilere yasakların gevşetilmesi" maddesiyle yasallaştırılabilir.');
    if (!ko.hidden && ko.hi < 0.25 && c.gov !== 'communist') tips.push('Örgüt zayıf: gizli finansman örgütü büyütür; darbe/devrim desteği için en az %20 örgüt gerekir.');
    if (dep < 30) tips.push('Bağımlılık yardım, kredi, silah, danışman, üs ve ticaretle birikir; statü yolunu açar.');
    if (c.leftGov) tips.push('Komünistlerin katıldığı halk cephesi hükümeti iktidarda.');
    h += '<div class="muted small">' + tips.map(E).join(' ') + '</div>';
    h += U.polityBlock(s, c) + U.tiesBlock(s, c);
    return h;
  };
  // V0.9: güç odakları, koalisyon, meşruiyet ve sıradaki seçim
  U.polityBlock = function (s, c) {
    var PS = CW.Polity && CW.Polity.summary(s, c); if (!PS) return '';
    var KN = CW.Know, KF = KN.focs(s, c.id), TY = CW.Polity.TYPES, nm = function (k) { return TY[k] ? TY[k].n : k; };
    var h = '<h3>Güç odakları</h3>';
    if (KF.hidden) {
      h += '<div class="small"><span class="muted">Yönetimin dayandığı kesimler (resmî görünüm):</span> ' + E(KF.coal.map(nm).join(', ') || 'belirsiz') + (PS.next !== null ? ' · <span class="muted">sıradaki seçim</span> ' + E(CW.dateStr(PS.next)) : '') + '</div><div class="muted small">' + E(KF.why) + '. Bir KGB istasyonu kurulursa odakların gücü ve tutumu tahmin edilebilir.</div>';
      return h;
    }
    var rg = function (x) { return x ? KN.rangeTxt(x, true) : '—'; };
    h += '<table class="small"><tr><th></th><th>Destek</th><th>Örgüt</th><th>Devlette</th><th>Memnuniyet</th></tr>';
    KF.f.slice().sort(function (a, b) { return b.sup.v - a.sup.v; }).forEach(function (f) { var inC = KF.coal.indexOf(f.k) >= 0; h += '<tr><td>' + (inC ? '<b>' + E(nm(f.k)) + '</b>' : E(nm(f.k))) + '</td><td>' + rg(f.sup) + '</td><td>' + rg(f.org) + '</td><td>' + rg(f.inst) + '</td><td class="' + (f.sat && f.sat.hi < 0.3 ? 'neg' : f.sat && f.sat.lo > 0.6 ? 'pos' : '') + '">' + rg(f.sat) + '</td></tr>'; });
    h += '</table><div class="small"><span class="muted">Yönetimin dayandığı odaklar:</span> ' + E(KF.coal.map(nm).join(', ') || 'belirsiz') + (KF.leg ? ' · <span class="muted">meşruiyet</span> ' + rg(KF.leg) : '') + (KF.tr !== null && KF.tr !== undefined ? ' · <span class="muted">geçiş dönemi sürüyor</span>' : '') + (PS.next !== null ? ' · <span class="muted">sıradaki seçim</span> ' + E(CW.dateStr(PS.next)) : '') + '</div>';
    h += '<div class="muted small">KGB tahmini · istasyon ' + E(KN.LVL[KF.lvl]) + ' · güven ' + E(KN.CONFTXT(KF.conf)) + ' · ' + E(KN.ageTxt(KF.age)) + '. Kalın yazılı odaklar hükümeti taşır; dışarıdaki örgütlü ve memnuniyetsiz odaklar istikrarı aşındırır.</div>';
    return h;
  };
  // V0.9: KGB istasyonu ve programlar (ülke ve sömürge dosyası)
  U.kgbStationBlock = function (s, id) {
    var G = CW.KGB, KN = CW.Know; if (!G) return ''; G.init(s); var st = s.kgb.st[id] || { lvl: 0 }, L = Math.min(3, KN.lvl(s, id)), why = G.buildCheck(s, id), to = Math.min(3, st.lvl + 1), B = G.STBUILD[to];
    var h = '<h3>KGB istasyonu</h3><div class="small">Düzey: <b>' + E(KN.LVL[L]) + '</b>' + (st.build ? ' · ' + E(KN.LVL[st.build.to]) + ' düzeyine çıkarılıyor (' + st.build.left + ' ay)' : '') + ' · bakım ' + CW.fmt(G.STLVL[st.lvl] || 0, 1) + ' mn $/ay</div>';
    if (st.lvl < 3 && !st.build) h += U.btn('İstasyonu ' + KN.LVL[to] + ' düzeyine çıkar (' + B[0] + ' mn $, ~' + B[1] + ' ay)', 'kgbBuild', { v: id }, why, 'sm');
    var ci = G.ciaSeen(s, id); if (ci) h += '<div class="small neg" style="margin-top:4px">Tespit edilen CIA faaliyeti: ' + E(CW.Polity.TYPES[ci.fund] ? CW.Polity.TYPES[ci.fund].n.toLocaleLowerCase('tr') : ci.fund) + ' finanse ediliyor (' + CW.ek(E(CW.dateStr(ci.since)), 'den') + ' beri)' + (ci.off !== null ? ', subay ağı %' + CW.fmt(ci.off * 100) : '') + '.</div>' + U.btn('CIA operasyonunu ifşa et', 'kgbExposeCIA', { v: id }, null, 'sm sec');
    return h;
  };
  U.kgbProgBlock = function (s, id) {
    var G = CW.KGB; if (!G) return ''; G.init(s); var cur = s.kgb.prog[id] || {}, c = s.countries[id], E2 = E;
    var h = '<h3>KGB programları</h3>';
    var win = G.window(s, id); if (win.length) h += '<div class="small pos">Fırsat penceresi: ' + E(win.join(', ')) + ' (etki ×' + CW.fmt(G.winMult(s, id), 1) + ')</div>';
    var ks = Object.keys(cur);
    if (ks.length) h += ks.map(function (k) { var p = cur[k], D = G.PROGS[k]; return '<div class="topic"><span class="tt"><b>' + E2(D.n) + '</b> · düzey ' + p.lvl + (p.foc && CW.Polity.TYPES[p.foc] ? ' · hedef: ' + E2(CW.Polity.TYPES[p.foc].n.toLocaleLowerCase('tr')) : '') + (p.auto ? ' · KGB planı' : '') + '<br><span class="muted">' + CW.ek(E2(CW.dateStr(p.t0)), 'den') + ' beri · ' + CW.fmt(G.costOf(s, id, k, p.lvl), 1) + ' mn $/ay · ifşa riski ~%' + CW.fmt((p.heat || 0) * 100, 1) + '/ay' + (k === 'coup' ? ' · hazırlık %' + CW.fmt(p.p * 100) : '') + (p.paused ? ' · <b class="neg">döviz yetersiz, duraklatıldı</b>' : '') + '</span></span>' + (p.lvl > 1 ? U.btn('Azalt', 'kgbLvl', { v: id, k: k, n: p.lvl - 1 }, null, 'sm sec') : '') + (p.lvl < 3 && k !== 'coup' ? U.btn('Artır', 'kgbLvl', { v: id, k: k, n: p.lvl + 1 }, null, 'sm sec') : '') + U.btn('Durdur', 'kgbStop', { v: id, k: k }, null, 'sm sec') + '</div>'; }).join('');
    else h += '<div class="small muted">Bu hedefte yürüyen program yok.</div>';
    var avail = Object.keys(G.PROGS).filter(function (k) { return !cur[k] && k !== 'coup' || (k === 'coup' && !cur[k] && c && (c.offNet || 0) >= 0.6); });
    h += '<details><summary>Yeni program aç</summary>' + avail.map(function (k) {
      var D = G.PROGS[k], why = G.openCheck(s, id, k, {}), foc = '';
      if (D.foc && c && c.pol && !why) { var opts = (Array.isArray(D.foc) ? D.foc : c.pol.f.map(function (x) { return x.k; })).filter(function (f) { return CW.Polity.get(c, f); }); foc = '<select data-kgbfoc="' + k + '">' + opts.map(function (f) { return '<option value="' + f + '">' + E2(CW.Polity.TYPES[f].n) + '</option>'; }).join('') + '</select> '; }
      return '<div class="topic"><span class="tt"><b>' + E2(D.n) + '</b>' + (D.ok ? ' <span class="pill red">onay ve yüksek risk</span>' : '') + '<br><span class="muted">' + E2(D.d) + ' Gerekli istasyon: ' + E2(CW.Know.LVL[D.req] || 'yok') + '. Düzey 1: ' + CW.fmt(G.costOf(s, id, k, 1), 1) + ' mn $/ay.</span></span>' + foc + U.btn('Aç', 'kgbOpen', { v: id, k: k }, why, 'sm') + '</div>';
    }).join('') + '</details>';
    return h;
  };
  H.kgbBuild = function (el) { U.res(CW.KGB.build(U.s, el.dataset.v)); };
  H.kgbOpen = function (el) { var k = el.dataset.k, sel = document.querySelector('[data-kgbfoc="' + k + '"]'); if (CW.KGB.PROGS[k].ok && !U.conf(CW.KGB.PROGS[k].n + ': yüksek riskli operasyon. İfşa olursa ağır siyasi bedeli olur. Onaylıyor musunuz?')) return; U.res(CW.KGB.open(U.s, el.dataset.v, k, { lvl: 1, foc: sel ? sel.value : null })); };
  H.kgbLvl = function (el) { U.res(CW.KGB.setLvl(U.s, el.dataset.v, el.dataset.k, +el.dataset.n)); };
  H.kgbStop = function (el) { U.res(CW.KGB.stop(U.s, el.dataset.v, el.dataset.k)); };
  H.kgbExposeCIA = function (el) { U.res(CW.KGB.exposeCIA(U.s, el.dataset.v)); };
  // V0.9: istihbarat sekmesi — bilinen dünya katmanından
  U.knowBlock = function (s, c) {
    var kpi = U.kpi, KN = CW.Know, L = Math.min(3, KN.lvl(s, c.id)), st = KN.num(s, c.id, 'stab'), lf = KN.num(s, c.id, 'left'), ml = KN.num(s, c.id, 'mil', 0, 1e6, 'rel'), gr = KN.num(s, c.id, 'g', -1, 1, 0.15), cr = KN.coupRisk(s, c.id), fo = KN.foreignOps(s, c.id);
    var h = '<h3>İstihbarat tahmini</h3><div class="small"><span class="muted">KGB istasyonu:</span> <b>' + E(KN.LVL[L]) + '</b>' + (!KN.embassy(s, c.id) ? ' · büyükelçilik yok' : '') + '</div>';
    if (st.hidden) return h + '<p class="muted small">' + E(st.why) + '. Gizli güç dengeleri, gerçek istikrar ve yabancı istihbarat faaliyeti görünmez.</p>';
    h += '<div class="grid2">' + kpi('İstikrar', KN.rangeTxt(st, true)) + kpi('Sol hareket', KN.rangeTxt(lf, true)) + kpi('Askerî güç', ml.hidden ? '—' : CW.fmt(ml.lo) + '–' + CW.fmt(ml.hi)) + kpi('Darbe/rejim değişikliği riski', KN.rangeTxt(cr, true)) + kpi('Gerçek büyüme', gr.hidden ? '—' : CW.pct(gr.lo) + ' … ' + CW.pct(gr.hi)) + kpi('ABD gizli faaliyeti', fo ? (fo.seen ? 'Tespit edildi' : 'Tespit yok') : 'İzlenemiyor (orta istasyon gerekir)') + '</div>';
    h += '<div class="muted small">Güven ' + E(KN.CONFTXT(st.conf)) + ' · ' + E(KN.ageTxt(st.age)) + '. Aralık; istasyon düzeyi, ülkenin kapalılığı, karşı istihbarat ve raporun yaşıyla genişler.</div>';
    return h;
  };
  // V0.9: bölgesel ilişkiler (dostlar, rakipler, ticaret ortakları, tehditler)
  U.tiesBlock = function (s, c) {
    var T = CW.Ties && CW.Ties.summary(s, c.id); if (!T) return '';
    var L = function (a) { return a.length ? a.map(function (x) { return E(CW.cname(s, x.id)); }).join(', ') : 'yok'; };
    if (!T.friends.length && !T.rivals.length && !T.trade.length && !T.threats.length) return '';
    return '<h3>Bölgesel ilişkiler</h3><div class="small"><span class="muted">Dostlar:</span> ' + L(T.friends) + '<br><span class="muted">Rakipler:</span> ' + L(T.rivals) + '<br><span class="muted">Ticaret ortakları:</span> ' + L(T.trade) + '<br><span class="muted">Tehdit algıladığı:</span> ' + L(T.threats) + '</div>';
  };
  U.hotBlock = function (s) {
    var h = '<h3>Kremlin–Beyaz Saray hattı</h3>';
    if (!s.flags.hotline) return h + '<div class="muted small">Doğrudan hat henüz kurulmadı. İlk nükleer krizden sonra Washington önerir; kabul ederseniz zirve, silah sınırlama, tahıl alımı ve esir takası için sürekli bir kanal açılır.</div>';
    Object.keys(IN.HOT).forEach(function (k) {
      var H = IN.HOT[k], cd = s.flags['hot_' + k], dis = cd && s.t < cd ? (cd - s.t) + ' ay sonra yeniden kullanılabilir' : null;
      h += '<div class="topic"><span class="tt"><b>' + H.name + '</b><br><span class="muted">' + H.desc + '</span></span>' + U.btn('Uygula', 'hotline', { v: k }, dis, 'sm') + '</div>';
    });
    if (s.flags.armsControl) h += '<div class="small">Silah sınırlama aşaması: <b>' + s.flags.armsControl + '/3</b></div>';
    return h;
  };
  U.H.hotline = function (el) { U.res(IN.hotline(U.s, el.dataset.v)); };
})();

// V0.4.1: ülke kartı — bilgi tablosu ve ana eylem düğmeleri (arayüz konsepti 1)
(function () {
  'use strict';
  var U = CW.UI, E = CW.esc, H = U.H;
  var ECO = function (c, s) { var pc = c.gdp / Math.max(0.1, c.pop), us = s.us.gdp / Math.max(1, s.countries.USA ? s.countries.USA.pop : 160); var r = pc / us; return r > 0.6 ? 'Gelişmiş sanayi ekonomisi' : r > 0.3 ? 'Sanayileşen ekonomi' : r > 0.12 ? 'Gelişmekte olan ekonomi' : 'Tarıma dayalı ekonomi'; };
  U.factTable = function (s, c) {
    var orgs = Object.values(s.orgs).filter(function (o) { return o.active && o.ben && o.ben.defense && o.members.indexOf(c.id) >= 0; }).map(function (o) { return o.name.replace(/ \(.*\)/, ''); });
    var o = CW.orient(s, c.id), line = o > 0.35 ? 'Moskova yanlısı' : o > 0.1 ? 'Moskova\'ya yakın' : o < -0.35 ? 'Batı yanlısı' : o < -0.1 ? 'Batı\'ya yakın' : 'Tarafsız';
    var rows = [['Yönetim', U.govName(c.gov) + (c.leader ? ' — ' + c.leader : '')], ['Nüfus', CW.fmt(c.pop, 1) + ' milyon'], ['Ekonomi', ECO(c, s) + ' (' + CW.fmt(c.gdp) + ' mlr $)'], ['İttifak', orgs.length ? orgs.join(', ') : 'yok'], ['Siyasi çizgi', line], ['Moskova ile', CW.World.statusName(c.suStatus)]], eski = CW.Names.old(s, c.id), bas = CW.Names.capital(s, c.id);
    if (bas) rows.splice(1, 0, ['Başkent', bas.name]); if (eski) rows.unshift(['Eski adı', eski]);
    return '<table class="facts">' + rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + E(r[1]) + '</td></tr>'; }).join('') + '</table>';
  };
  U.actionBtns = function (s, c) {
    if (c.id === 'USA') return '';
    var b = function (icon, label, a, data) { var d = ''; Object.keys(data || {}).forEach(function (k) { d += ' data-' + k + '="' + E(data[k]) + '"'; }); return '<button class="abtn" data-a="' + a + '"' + d + '><span data-icon="' + icon + '"></span><span>' + label + '</span></button>'; };
    return '<div class="abtns">' + b('handshake', 'Müzakereye aç', 'tab', { k: 'dos', v: 'neg' }) + b('document', 'Anlaşma masası', 'treatyWith', { id: c.id }) + b('trade', 'Ticaret anlaşması teklif et', 'quickTrade', { id: c.id }) + b('more', 'Diğer eylemler', 'tab', { k: 'dos', v: 'act' }) + '</div>';
  };
  H.quickTrade = function (el) {
    var id = el.dataset.id; U.draft = { parties: ['SU', id], clauses: [{ type: 'trade', from: 'SU', to: id, lvl: 1, phase: 0 }], months: 60, name: '' };
    U.dEval = CW.Diplomacy.evaluate(U.s, U.draft); U.tab.dip = 'editor'; U.open('diplomacy'); U.toast('Ticaret anlaşması taslağı hazır: değerlendirmeyi görüp sunabilirsiniz', 'good');
  };
})();
