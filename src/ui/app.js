// Arayüz çekirdeği (V0.2): yerleşim, üst kaynak çubuğu, sol menü, sağ ülke paneli, alt şerit, ayrıntı çekmecesi,
// zaman (ay içi duraklama ve otomatik devam), karar dosyaları, aylık değerlendirme kartı, kayıt.
// Simülasyon durumu yalnızca CW.* sim fonksiyonlarıyla değişir; arayüz durumu (sekme, seçim) kayda yazılmaz.
(function () {
  'use strict';
  var U = CW.UI = { s: null, cur: null, stack: [], sideCur: null, tab: {}, persp: 'su', auto: null, H: {}, P: {}, S: {}, midMonth: false, showReview: true };
  var $ = function (id) { return document.getElementById(id); };
  var I = function (n, z) { return CW.ICON(n, z); };
  var E = CW.esc;
  var KEY = 'sogukSavas.slot';
  // V0.8.3: arayüz kancaları. Yardımcı modüller (helper, manual, preview) çekirdek fonksiyonları sarmalamak yerine
  // buraya kaydolur. Olay adları: init, start, setState, top, render, side, open, decision, review, preAdvance, postAdvance, legend, mapSelect (V0.9).
  // Süzgeçler (değer döndürür): mapInfo. Bir kancadaki hata diğerlerini durdurmaz; konsola yazılır.
  U.hooks = {};
  U.hook = function (name, fn) { (U.hooks[name] = U.hooks[name] || []).push(fn); };
  U.runHooks = function (name, a, b) { (U.hooks[name] || []).forEach(function (f) { try { f(a, b); } catch (err) { if (typeof console !== 'undefined') console.error('Arayüz kancası hatası (' + name + ')', err); } }); };
  U.filter = function (name, v, a) { (U.hooks[name] || []).forEach(function (f) { v = f(v, a); }); return v; };
  U.NAV = [
    ['map', 'map', 'Dünya haritası'], ['overview', 'overview', 'Genel bakış'], ['economy', 'economy', 'Ekonomi'], ['people', 'people', 'Halk ve memnuniyet'], ['politics', 'politics', 'İç siyaset'],
    ['republics', 'republics', 'Cumhuriyetler'], ['institutions', 'institutions', 'Bakanlar ve kurumlar'], ['diplomacy', 'diplomacy', 'Diplomasi'],
    ['military', 'military', 'Savunma'], ['science', 'science', 'Bilim ve teknoloji'], ['intel', 'intel', 'İstihbarat'], ['culture', 'culture', 'Kültür ve propaganda'],
    ['files', 'files', 'Dosyalar ve haberler'], ['power', 'history', 'Güç dengesi ve tarihçe']
  ];
  U.govName = function (g) { return { natleft: 'Milliyetçi-solcu yönetim', relnat: 'Dinî-milliyetçi yönetim', communist: 'Sosyalist (tek parti)', democracy: 'Parlamenter demokrasi', monarchy: 'Monarşi', military: 'Askerî yönetim', authoritarian: 'Otoriter rejim', colonial: 'Sömürge' }[g] || g; };
  U.shortName = function (s, id) { var n = CW.cname(s, id); if (CW.NAMES[id] && n === CW.NAMES[id][1]) return n; return n.replace(/ \(.*\)/, '').replace('Amerika Birleşik Devletleri', 'ABD').replace('Birleşik Krallık', 'İngiltere').replace('Çin Halk Cumhuriyeti', 'Çin').replace('Demokratik Cumhuriyeti', 'DC'); };
  // V0.8.3: dar ekranlar için kısa ad (ilk harf + soyadı): 'Nikolay Bulganin' → 'N. Bulganin'
  U.shortPerson = function (name) { var w = String(name || '').split(/\s+/).filter(Boolean); return w.length < 2 ? w.join('') : w[0][0] + '. ' + w[w.length - 1]; };
  U.initials = function (name) { return String(name || '?').split(/[\s.]+/).filter(Boolean).slice(-2).map(function (w) { return w[0]; }).join('').toUpperCase(); };

  U.init = function () {
    var nav = $('nav');
    nav.innerHTML = U.NAV.map(function (n) { return '<button class="nav" data-a="nav" data-v="' + n[0] + '" title="' + n[2] + '">' + I(n[1]) + '<span class="nt">' + n[2] + '</span><span class="nb" id="nb_' + n[0] + '" hidden></span></button>'; }).join('') +
      '<div class="navfoot"><button class="nav" data-a="nav" data-v="save" title="Kayıt ve ayarlar">' + I('save') + '<span class="nt">Kayıt ve ayarlar</span></button><button class="nav" data-a="navCollapse" title="Menüyü daralt/genişlet">' + I('menu') + '<span class="nt">Menüyü daralt</span></button></div>';
    $('modes').innerHTML = Object.keys(CW.Map.MODES).map(function (k) { return '<button class="mode' + (k === CW.Map.mode ? ' on' : '') + '" data-a="mode" data-v="' + k + '">' + CW.Map.MODES[k] + '</button>'; }).join('');
    $('brandStar').innerHTML = CW.ICON('emblem', 20); $('brandStar').title = 'Soğuk Savaş';
    CW.ICON.hydrate();
    CW.Map.build($('map'));
    try { if (localStorage.getItem('sogukSavas.nav') === 'c') $('app').classList.add('nav-collapsed'); if (localStorage.getItem('sogukSavas.review') === '0') U.showReview = false; } catch (e) { }
    document.addEventListener('click', U.onClick);
    document.addEventListener('change', U.onChange);
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if (e.key === 'Escape') { if ($('modal').classList.contains('open')) { if (!U.s || !U.s.decisions.some(function (d) { return d.critical; })) U.closeModal(); } else if (U.cur) U.close(); else if (!$('review').hidden) $('review').hidden = true; else U.sideClose(); }
      if (e.key === ' ' && U.s && U.s.phase === 'play' && !$('start').classList.contains('open') && !$('modal').classList.contains('open')) { e.preventDefault(); U.advance(); }
    });
    window.addEventListener('resize', function () { CW.Map.labelsSoon(); });
    U.runHooks('init');
    U.startScreen();
  };
  // ---------- Başlangıç ekranı ----------
  U.startScreen = function (msg) {
    var D = CW.DATA, pick = U._pick || 'malenkov';
    var seed = U._seed || (Math.floor(Math.random() * 900000) + 100000); U._seed = seed;
    var slots = [1, 2, 3].map(function (i) { var m = U.slotMeta(i); return m ? '<button class="btn sec" data-a="loadSlot" data-v="' + i + '">Yuva ' + i + ': ' + E(m) + '</button>' : ''; }).join('');
    $('start').innerHTML = '<div class="startbox"><div class="sbanner"><div class="stamp0">ÇOK GİZLİ · 5 MART 1953</div>' +
      '<h1 class="title">SOĞUK SAVAŞ</h1><p class="subtitle">Stalin öldü. Sovyetler Birliği\'nin geleceği sizin ellerinizde.</p>' +
      (msg ? '<div class="card bad">' + E(msg) + '</div>' : '') +
      '<p class="lead">Bir muhasebeci, general ya da fabrika müdürü değil, devlet lideri olacaksınız. Haritadan bir ülkeye tıklayın, bakanlarınızın görüşlerini dinleyin, kararınızı verin ve ayı ilerletin. Dünya sizi beklemeden yaşar.</p>' +
      '<p class="muted">Tarihsel başlangıç sabittir, gelecek açıktır; 1991\'de zorunlu bir son yoktur. Sayısal değerlerin çoğu tarihsel büyüklüklere yaklaşık <b>kalibrasyon değerleridir</b>.</p>' +
      '<h3>İktidar geçişi: kimi destekliyorsunuz?</h3><div class="leaders">' + D.leaderChoices.map(function (l) { var c = D.characters.filter(function (x) { return x.id === l.id; })[0]; return '<div class="lc' + (pick === l.id ? ' on' : '') + '" data-a="pickLeader" data-v="' + l.id + '"><div class="lcpt">' + CW.Portrait.char(null, c, 54, 66) + '</div><h4>' + c.name + '</h4><div class="muted">' + c.note + ' · ' + (1953 - c.born) + ' yaşında</div><p class="small">' + l.pitch + '</p><div class="small">Başlangıç gücü: <b>' + l.power + '</b></div></div>'; }).join('') + '</div>' +
      '<div class="row" style="margin-top:14px"><label class="small">Dünya tohumu <input type="number" id="seedIn" value="' + seed + '" style="width:110px"></label><span class="sp"></span><button class="tbtn primary" data-a="newGame" style="height:36px;padding:0 18px">Yönetimi devral</button></div>' +
      '<h3>Kayıtlı oyunlar</h3><div class="row">' + (slots || '<span class="muted">Kayıt yok.</span>') + '<label class="btn sec">Dosyadan yükle<input type="file" id="importFile" accept=".json,application/json" style="display:none"></label></div>' +
      '<p class="muted small" style="margin-top:18px">Kısayollar: Boşluk = ayı ilerlet · Esc = paneli kapat · fare tekerleği = yakınlaştır · çift tıklama = yakınlaştır. Portreler yapay zekâ ile üretilmiş temsili illüstrasyonlardır, arşiv fotoğrafı değildir (Portre Paketi V2.0). Harita: Natural Earth 1:10m sınırları ve gölgeli kabartması (kamu malı); üçgenleme earcut (ISC). 1953 sınırları şematik olarak uyarlanmıştır.</p></div></div>';
    $('start').classList.add('open');
    U.runHooks('start');
  };
  U.newGame = function (leader, seed) {
    var s = CW.newGame({ leader: leader, seed: seed });
    U.setState(s);
    $('start').classList.remove('open');
    U.toast('Kremlin\'e hoş geldiniz. İlk kararlar masanızda.', 'good');
    U.checkDecisions();
  };
  U.setState = function (s) {
    U.runHooks('setState', s);
    U.s = s; U.stack = []; U.cur = null; U.sideCur = null; U.midMonth = false; $('panel').classList.remove('open'); $('end').classList.remove('open'); $('review').hidden = true;
    CW.Map.labelCache = null; CW.Map.prevCtrl = {}; CW.Map.recolor(); U.renderTop(); U.renderBottom(); U.side('ussr');
    if (s.phase === 'over') U.endScreen();
  };
  // ---------- Üst çubuk ----------
  U.renderTop = function () {
    var s = U.s; if (!s) return;
    $('res').innerHTML = U.topHTML(s); // V0.10.5: göstergeler ui/topbar.js
    $('date').textContent = CW.dayStr(s.t, s.day);
    $('leaderName').textContent = $('leaderName').title = CW.leader(s).name + ' · ' + CW.Politics.regime(s);
    var unread = s.notes.filter(function (n) { return !n.read; }).length, crit = s.decisions.filter(function (x) { return x.critical; }).length, dec = s.decisions.length;
    $('bellBadge').hidden = !unread; $('bellBadge').textContent = unread > 99 ? '99+' : unread;
    var db = $('decBadge'); db.hidden = !dec; db.textContent = dec; db.className = 'badge' + (crit ? ' crit' : '');
    $('autoBtn').innerHTML = I(U.auto ? 'pause' : 'play') + '<span class="lbl">' + (U.auto ? 'Durdur' : 'Otomatik') + '</span>';
    var tm = CW.Turn.dueTimed(s), nextEv = tm.length ? tm[0].day : null;
    $('advBtn').innerHTML = '<span class="lbl">' + (U.midMonth ? 'Devam et' : 'Ayı ilerlet') + '</span>' + I('next');
    $('advBtn').title = U.midMonth ? 'Ayın kalanını tamamla' : 'Ayı ilerlet (Boşluk)' + (nextEv ? ' — bu ay tarihli gelişme bekleniyor' : '');
    $('advBtn').disabled = s.phase !== 'play';
    var nd = $('nb_files'); if (nd) { nd.hidden = !dec; nd.textContent = dec; }
    U.runHooks('top');
  };
  // ---------- Alt şerit ----------
  U.renderBottom = function () {
    var s = U.s; if (!s) return;
    var news = (U.groupNews ? U.groupNews(s.news.slice(0, 30)) : s.news).slice(0, 8).map(function (n) { return '<div class="bn" data-a="navTab" data-v="files" data-k="files" data-t="news"><span class="bd">' + CW.dateStr(n.t).replace(/ (\d{4})$/, ' $1').split(' ').map(function (x, i) { return i === 0 ? x.slice(0, 3) : x; }).join(' ') + '</span><span class="bt">' + (n.imp >= 3 ? '<b>' + E(n.text) + '</b>' : E(n.text)) + '</span></div>'; }).join('');
    $('bNews').innerHTML = '<h3>Güncel gelişmeler<span class="more" data-a="navTab" data-v="files" data-k="files" data-t="news">Tümü</span></h3><div class="blist">' + (news || '<div class="muted">Henüz haber yok.</div>') + '</div>';
    var cab = CW.Politics.cabinet(s);
    $('bCabinet').innerHTML = '<h3>Bakanlar Kurulu<span class="more" data-a="nav" data-v="institutions">Atamalar</span></h3><div class="cab">' + cab.map(function (m) { return '<div class="mn" data-a="nav" data-v="institutions" title="' + E(m.name + ' — yetenek ' + m.skill + '/10, sadakat ' + m.loyal + ', ' + CW.DATA.factions[m.faction].name) + '"><div class="pframe">' + CW.Portrait.char(s, s.chars[m.id], 38, 46) + '</div><div style="min-width:0"><div class="mt">' + m.title + '</div><div class="mname"><span class="nfull">' + E(m.name) + '</span><span class="nshort">' + E(U.shortPerson(m.name)) + '</span></div><div class="mtxt">' + E(m.txt) + '</div></div></div>'; }).join('') + '</div>';
    var ag = [];
    s.decisions.slice().sort(function (a, b) { return (b.critical ? 1 : 0) - (a.critical ? 1 : 0) || a.deadline - b.deadline; }).slice(0, 5).forEach(function (d) { ag.push('<div class="bn' + (d.critical ? ' crit' : '') + '" data-a="openDec" data-id="' + d.id + '"><span class="bd">' + (d.critical ? 'KRİTİK' : 'son ' + CW.MONTHS[CW.monthOf(d.deadline)].slice(0, 3)) + '</span><span class="bt"><b>' + E(d.title) + '</b></span></div>'); });
    // V0.12: süren kriz, dosyası gelmediği ayda da gündemde durur; tıklayınca dosya açılır
    var kz = s.crisis, Mk = CW.Military; if (kz && !s.decisions.some(function (d) { return d.ev === 'crisis_turn'; })) ag.unshift('<div class="bn crit" id="agCrisis" data-a="crisisOpen"><span class="bd">Kriz ' + kz.level + '/5</span><span class="bt"><b>' + E(kz.name) + '</b><br><span class="muted">Tutum: ' + E(Mk.stanceName(kz) || 'seçilmedi') + (Mk.accidentRisk(kz) ? ' · kaza riski ayda %' + CW.fmt(Mk.accidentRisk(kz) * 100) : '') + (kz.log.length ? ' · ' + E(kz.log[kz.log.length - 1]) : '') + '</span></span></div>');
    var B = CW.Economy.brief(s);
    var bo = B.options[0]; // V0.12: ilk öneri bir yasaysa satır yasa ekranını açar
    if (B.main && ag.length < 6) ag.push('<div class="bn" ' + (bo && bo.nav ? 'data-a="goLink" data-v="' + bo.nav + '"' : 'data-a="nav" data-v="economy"') + '><span class="bd">Ekonomi</span><span class="bt"><b>' + E(B.main.text) + '</b><br><span class="muted">' + E(bo ? bo.name : '') + (bo && bo.nav ? '' : '…') + '</span></span></div>');
    var cap = CW.Cap.state(s); if (cap.over && ag.length < 6) ag.push('<div class="bn" data-a="navTab" data-v="politics" data-k="pol" data-t="cap"><span class="bd">Devlet</span><span class="bt"><b>Devlet aygıtı aşırı yüklü</b><br><span class="muted">Uygulamalar %' + CW.fmt((1 - cap.speed) * 100) + ' yavaş</span></span></div>');
    s.wars.filter(function (w) { return w.active && (w.suLevel >= 2 || w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); }).slice(0, 2).forEach(function (w) { if (ag.length < 7) ag.push('<div class="bn" data-a="openWar" data-id="' + w.id + '"><span class="bd">Savaş</span><span class="bt"><b>' + E(w.name) + '</b><br><span class="muted">' + E(CW.Military.summary(s, w)) + '</span></span></div>'); });
    $('bAgenda').innerHTML = '<h3>Gündemdeki konular (' + ag.length + ')<span class="more" data-a="nav" data-v="files">Dosyalar</span></h3><div class="blist">' + (ag.join('') || '<div class="muted">Acil bir konu yok.</div>') + '</div>';
  };
  // ---------- Zaman ----------
  U.advance = function () {
    if (CW.Stall && CW.Stall.busy(U.s)) { if (!U.auto && !U.advWait) { U.advWait = true; U.toast('Gosplan durgunluğun nedenlerini hesaplıyor; ay birazdan ilerleyecek.', 'good'); } return; } // V0.11.4: dilimli hesap bitmeden ay kapanmaz, ekran donmaz
    var ctx = {}; U.runHooks('preAdvance', ctx); U.advanceCore(); U.runHooks('postAdvance', ctx); };
  U.advanceCore = function () {
    var s = U.s; if (!s) return;
    if (s.decisions.some(function (d) { return d.critical; })) { U.toast('Önce kritik dosyalara karar verin', 'bad'); U.checkDecisions(); return; }
    $('review').hidden = true;
    var r = CW.Turn.advance(s);
    if (!r.ok) { U.stopAuto(); U.toast(r.msg, 'bad'); U.renderTop(); return; }
    U.midMonth = !!r.partial;
    CW.Map.recolor(); U.renderTop(); U.renderBottom(); if (U.cur) U.render(); if (U.sideCur) U.renderSide();
    if (s.phase === 'over') { U.stopAuto(); U.endScreen(); return; }
    if (r.partial) { U.toast(r.msg + ': kritik gelişme — zaman durdu', 'bad'); U.checkDecisions(); return; }
    if (r.closed && !U.auto && U.showReview) U.reviewCard();
    if (r.pause) { U.stopAuto(); U.checkDecisions(true); }
  };
  // Durgunluk hesabı küçük dilimlerle yürür: her dilim yaklaşık 30 ms, arada ekran çalışır. Süre yalnız dilimin boyunu belirler, sonucu değiştirmez.
  U.stallTick = function () {
    var G = CW.Stall, j = G.job, s = U.s; U.stallTm = null; if (!j || !s || !G.busy(s)) { U.advWait = false; return; }
    var t0 = Date.now(), done = false; while (!done && Date.now() - t0 < 30) done = G.work(j.J);
    if (!done) { U.stallTm = setTimeout(U.stallTick, 10); return; }
    if (U.advWait) { U.advWait = false; if (!$('modal').classList.contains('open')) U.advance(); }
  };
  if (CW.Stall) { CW.Stall.defer = function () { if (!U.stallTm) U.stallTm = setTimeout(U.stallTick, 50); }; U.hook('setState', function (s) { U.advWait = false; CW.Stall.resume(s); }); }
  U.toggleAuto = function () {
    if (U.auto) return U.stopAuto();
    U.auto = setInterval(function () { if ($('modal').classList.contains('open') || (U.s && U.s.decisions.some(function (d) { return d.critical; }))) return; U.advance(); }, 1400);
    U.renderTop();
  };
  U.stopAuto = function () { U.until = null; if (U.auto) { clearInterval(U.auto); U.auto = null; } U.renderTop(); };
  // Aylık değerlendirme: engellemeyen kart (sıradan ayları pencereyle kesmez)
  U.reviewCard = function () {
    var s = U.s, R = s.review; if (!R) return;
    var sec = function (t, arr) { return arr && arr.length ? '<h4>' + t + '</h4><ul>' + arr.slice(0, 4).map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>' : ''; };
    var el = $('review');
    el.innerHTML = '<header><h2>Aylık değerlendirme — ' + CW.dateStr(R.t) + '</h2><button class="x sm" data-a="reviewClose" title="Kapat">' + I('close', 14) + '</button></header><div class="rs">' +
      sec('Ekonomi', R.econ) + sec('İç gelişmeler', R.internal) + sec('Dünya ve diplomasi', R.diplo) + sec('Tamamlananlar', R.done) + sec('Yeni sorunlar', R.issues) + sec('Fırsatlar', R.chances) +
      '<div class="row" style="margin-top:6px"><button class="btn sm sec" data-a="navTab" data-v="overview" data-k="ov" data-t="review">Ayrıntılar</button><span class="sp"></span><label class="small"><input type="checkbox" data-c="reviewPref"' + (U.showReview ? ' checked' : '') + '> Her ay göster</label></div></div>';
    el.hidden = false;
    U.runHooks('review');
  };
  // ---------- Kararlar ----------
  U.checkDecisions = function (force) {
    var s = U.s, crit = s.decisions.filter(function (d) { return d.critical; });
    if (crit.length) U.decision(crit[0].id); else if (force && s.decisions.length && !U.cur) U.open('files');
  };
  U.decision = function (id) {
    var s = U.s, d = s.decisions.filter(function (x) { return x.id === id; })[0]; if (!d) return U.closeModal();
    var opts = CW.Events.options(s, d), extra = '';
    if (d.prop) { extra = '<div class="card"><b>Teklif edilen maddeler</b><ul class="small">' + d.prop.clauses.map(function (c) { return '<li>' + E(CW.Diplomacy.clauseText(s, c)) + '</li>'; }).join('') + '</ul>' + U.dealLines(s, d.prop) + U.costLine(s, d.prop) + '<div class="muted">Dışişleri değerlendirmesi: ' + (d.advice > 3 ? 'çıkarımıza' : d.advice < -3 ? 'maliyetli' : 'dengeli') + ' (' + CW.fmt(d.advice) + ')</div></div>'; }
    if (d.kind === 'war') { var w = s.wars.filter(function (x) { return x.id === d.war; })[0]; if (w) extra = U.warCard(s, w); }
    $('modal').innerHTML = '<div class="dlg"><header><h2>' + E(d.title) + '</h2>' + (d.critical ? '' : '<button class="x" data-a="closeModal" title="Kapat">' + I('close', 16) + '</button>') + '</header><div class="body">' +
      (d.critical ? '<span class="stamp">KRİTİK DOSYA</span>' : '<span class="stamp calm">KARAR DOSYASI</span>') + '<span class="ddate">' + CW.dayStr(d.t, d.day) + '</span>' +
      U.figStrip(s, d) + '<p class="lead">' + E(d.text) + '</p>' + extra + '<div class="muted small">' + (d.critical ? 'Zaman bu dosya karara bağlanana kadar durdu.' : 'Son tarih: ' + CW.dateStr(d.deadline) + ' — süre dolarsa bakanlığın varsayılan önerisi uygulanır.') + '</div>' +
      (U.meetBtn && CW.Alliance && CW.Alliance.OPT[d.ev] ? '<div class="row">' + U.meetBtn('dec:' + d.id + ':' + Object.keys(CW.Alliance.OPT[d.ev])[0], 'Prezidyum\'u topla') + '</div>' : '') +
      opts.map(function (o, i) { return '<button class="opt' + (o.danger ? ' danger' : '') + '" data-a="choose" data-id="' + d.id + '" data-v="' + i + '"' + (o.why ? ' disabled' : '') + '>' + E(o.t) + (o.now ? '<small>Şimdi: ' + E(o.now) + '</small>' : '') + (o.later ? '<small>Uzun vadede: ' + E(o.later) + '</small>' : '') + (o.who ? '<small>Prezidyum\'da: ' + E(o.who) + '</small>' : '') + (o.why ? '<small>' + E(o.why) + '</small>' : '') + '</button>'; }).join('') + '</div></div>';
    var rb = U.ruleBox ? U.ruleBox(s, d) : ''; if (rb) $('modal').querySelector('.opt').insertAdjacentHTML('beforebegin', rb); // V0.11.1: kalıcı kural
    var rt = !rb && !(CW.Rules && CW.Rules.of(d)) && CW.Routine && CW.Routine.offer(s, d); // V0.10: rutin dosyayı devret
    if (rt) $('modal').querySelector('.body').insertAdjacentHTML('beforeend', '<div class="card small">Bu dosyaya son ' + rt.n + ' kez aynı cevabı verdiniz: <b>' + E(rt.a) + '</b>. ' + U.btn('Bundan sonra ' + rt.who + ' böyle yanıtlasın', 'routOn', { v: d.ev, id: d.id }, null, 'sm sec') + '</div>');
    $('modal').classList.add('open');
    s.notes.forEach(function (n) { if (n.link === 'decision:' + id) n.read = true; });
    U.runHooks('decision', id);
    U.renderTop();
  };
  // V0.8.5: olayın ilgili kişileri (metinde adı geçenler ya da ilgili ülkenin o anki lideri)
  U.figStrip = function (s, d) {
    var F = CW.Portrait.eventFigs ? CW.Portrait.eventFigs(s, d) : []; if (!F.length) return '';
    return '<div class="figs">' + F.map(function (f) { return '<span class="fig"><span class="pframe">' + CW.Portrait.byId(f.id, 44, 54) + '</span><span class="small">' + E(f.name || '') + '</span></span>'; }).join('') + '</div>';
  };
  U.closeModal = function () { $('modal').classList.remove('open'); };
  // ---------- Çekmece (ayrıntılı ekranlar; harita solda görünür kalır) ----------
  U.open = function (id, args, keep) {
    if (id === 'map') return U.close();
    U.runHooks('open', id);
    if (U.cur && !keep && (U.cur.id !== id || JSON.stringify(U.cur.args || {}) !== JSON.stringify(args || {}))) U.stack.push(U.cur);
    if (U.stack.length > 12) U.stack.shift();
    U.cur = { id: id, args: args || {} };
    document.querySelectorAll('.nav').forEach(function (b) { b.classList.toggle('on', b.dataset.v === id); });
    U.render(); $('panel').classList.add('open'); $('review').hidden = true;
  };
  U.close = function () { U.cur = null; U.stack = []; $('panel').classList.remove('open'); document.querySelectorAll('.nav').forEach(function (b) { b.classList.toggle('on', b.dataset.v === 'map'); }); };
  U.back = function () { var p = U.stack.pop(); if (!p) return U.close(); U.cur = p; U.render(); };
  U.render = function () {
    var s = U.s; if (!U.cur || !s) return;
    var f = U.P[U.cur.id]; if (!f) return;
    var scroll = $('pbody').scrollTop, same = U._last === U.cur.id + JSON.stringify(U.cur.args);
    var r = f(s, U.cur.args);
    $('ptitle').textContent = r.title; $('pback').style.visibility = U.stack.length ? 'visible' : 'hidden';
    $('pbody').innerHTML = r.html; CW.ICON.hydrate($('pbody'));
    $('pbody').scrollTop = same ? scroll : 0;
    U._last = U.cur.id + JSON.stringify(U.cur.args);
    U.runHooks('render');
  };
  // ---------- Sağ panel (ülke dosyası) ----------
  U.side = function (id, args) {
    U.sideCur = { id: id, args: args || {} };
    if (U.cur) U.close(); // ülke dosyası görünür olsun; harita da açılır
    $('app').classList.add('side-open'); U.renderSide();
    setTimeout(function () { CW.Map.labelsSoon(); }, 180);
  };
  U.renderSide = function () {
    var s = U.s; if (!U.sideCur || !s) return;
    var f = U.S[U.sideCur.id]; if (!f) return;
    var same = U._lastSide === U.sideCur.id + JSON.stringify(U.sideCur.args), sc = $('sbody').scrollTop;
    var r = f(s, U.sideCur.args);
    var hid = U.sideCur.id === 'country' || U.sideCur.id === 'colony' ? (U.sideCur.id === 'country' ? U.sideCur.args.id : (s.colonies[U.sideCur.args.id] || {}).owner) : U.sideCur.id === 'ussr' ? 'SU' : null;
    if (hid && CW.FLAG) { var cc = s.countries[hid]; $('stitle').innerHTML = '<span class="shflag">' + CW.FLAG.svg(s, hid, 54, 36) + '</span><span class="shtxt"><span class="shname">' + E(r.title) + '</span><span class="shsub">' + E(hid === 'SU' ? 'Doğu Bloku · ' + CW.Politics.regime(s) : CW.MapColor.blocName(s, CW.MapColor.bloc(s, hid)) || '') + '</span></span>'; $('side').classList.add('flaghead'); }
    else { $('stitle').textContent = r.title; $('side').classList.remove('flaghead'); }
    $('sbody').innerHTML = r.html; CW.ICON.hydrate($('sbody'));
    $('sbody').scrollTop = same ? sc : 0; U._lastSide = U.sideCur.id + JSON.stringify(U.sideCur.args);
    U.runHooks('side');
  };
  U.sideClose = function () { U.sideCur = null; $('app').classList.remove('side-open'); CW.Map.select(null); setTimeout(function () { CW.Map.labelsSoon(); }, 180); };
  U.tabs = function (key, list) {
    var cur = U.tab[key] || list[0][0]; if (!list.some(function (t) { return t[0] === cur; })) cur = list[0][0];
    return { cur: cur, html: '<div class="tabs">' + list.map(function (t) { return '<button class="tab' + (t[0] === cur ? ' on' : '') + '" data-a="tab" data-k="' + key + '" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' };
  };
  // ---------- Bildirim ----------
  U.toast = function (msg, kind) {
    if (!msg) return; var t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg; $('toast').appendChild(t);
    while ($('toast').children.length > 3) $('toast').firstChild.remove();
    setTimeout(function () { t.remove(); }, kind === 'bad' ? 7000 : 3200);
  };
  U.res = function (r, keepPanel) {
    if (!r) return;
    if (CW.PlayLog && U.s && U._cur && U.LOG_SKIP.indexOf(U._cur.a) < 0) CW.PlayLog.action(U.s, U._cur.a, r, U._cur.el && U._cur.el.dataset ? (U._cur.el.dataset.v || U._cur.el.dataset.k || '') : ''); // V0.8.8
    U.toast(r.msg || (r.ok ? 'Karar uygulandı' : 'Uygulanamadı'), r.ok ? 'good' : 'bad');
    if (r.openLoan) { U.tab.dip = 'list'; U.open('diplomacy'); }
    CW.Map.recolor(); U.renderTop(); U.renderBottom(); if (U.cur && !keepPanel) U.render(); if (U.sideCur) U.renderSide();
    if (U.s.phase === 'over') return U.endScreen();
    if (U.s.decisions.some(function (d) { return d.critical; }) && !$('modal').classList.contains('open')) U.checkDecisions();
  };
  U.goLink = function (link) {
    if (!link) return; var p = link.split(':');
    if (p[0] === 'decision') { if (U.s.decisions.some(function (d) { return d.id === p[1]; })) U.decision(p[1]); else U.toast('Bu dosya zaten karara bağlandı'); return; }
    if (p[0] === 'country') { var c = U.s.countries[p[1]]; if (c && c.terr[0]) { CW.Map.select(c.terr[0]); } return U.side('country', { id: p[1] }); }
    if (p[0] === 'war') return U.open('war', { id: p[1] });
    if (p[0] === 'warn' && U.openWarn) return U.openWarn(link.slice(5));
    if (p[0] === 'treaties') { U.tab.dip = 'treaties'; return U.open('diplomacy'); }
    if (p[0] === 'orders') { U.tab.dip = 'orders'; return U.open('diplomacy'); } // V0.11.1
    if (p[0] === 'invest') { U.tab.eco = 'proj'; return U.open('economy'); }
    if (p[0] === 'map') { var La = CW.Land; U.close(); CW.Map.focus(p[1], 5); return CW.Map.click(La.terr(p[1]), La.reg(p[1]) ? p[1] : ''); } // V0.12: haritayı bölgeye götürür
    if (p[0] === 'laws') { U.tab.pol = 'laws'; return U.open('politics'); } // V0.12
    if (p[0] === 'orgs') { U.tab.dip = 'orgs'; return U.open('diplomacy'); }
    if (p[0] === 'chronicle') { U.tab.power = 'leaders'; return U.open('power'); }
    if (p[0] === 'book' && U.book) return U.book(p[1]);
    if (p[0] === 'plan') { U.tab.eco = 'plan'; return U.open('economy'); } // V0.8.7
    if (U.P[p[0]]) U.open(p[0]);
  };
  // ---------- Olay yönlendirme ----------
  U.onClick = function (e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    var a = el.dataset.a, h = U.H[a];
    if (h) { e.preventDefault(); U._cur = { a: a, el: el }; try { h(el, e); if (U.s && CW.Stale && CW.Stale.sweep(U.s)) { U.renderTop(); U.render(); } /* V0.12.2: eylem bir dosyanın konusunu kaldırmış olabilir */ } finally { U._cur = null; } }
  };
  U.onChange = function (e) {
    var el = e.target;
    if (el.id === 'importFile') return U.importFile(el.files[0]);
    var a = el.dataset.c; if (a && U.H[a]) U.H[a](el, e);
  };
  // V0.8.8: günlüğe yazılmayan (yalnızca gezinme/önizleme) eylemler
  U.LOG_SKIP = ['nav', 'proj', 'ecoShow', 'mapBench', 'mapBenchCopy', 'tab', 'goLink', 'budGo', 'planO', 'planA', 'warnImp', 'book', 'bookSec', 'bookClose', 'plogCopy', 'plogSave', 'plogSend', 'plogToggle'];
  // V0.8.8: sayfa içi onay penceresi. window.confirm yayınlanan sayfada (sandbox) çalışmaz.
  // Kullanım: if (!U.conf('…')) return;  İlk çağrı pencereyi açar ve false döner; "Evet" denince aynı eylem yeniden çalışır ve bu kez true döner.
  U.conf = function (msg) {
    if (U._pass === msg) { U._pass = null; return true; }
    var cur = U._cur, box = document.getElementById('ask'); if (!box) return false;
    box.innerHTML = '<div class="dlg ask"><div class="body"><p>' + CW.esc(msg) + '</p><div class="row"><button class="btn" id="askYes">Evet</button><button class="btn sec" id="askNo">Vazgeç</button></div></div></div>';
    box.classList.add('open');
    var close = function () { box.classList.remove('open'); box.innerHTML = ''; };
    document.getElementById('askNo').onclick = close;
    document.getElementById('askYes').onclick = function () { close(); if (cur && U.H[cur.a]) { U._pass = msg; U._cur = cur; try { U.H[cur.a](cur.el); } finally { U._pass = null; } } };
    document.getElementById('askYes').focus();
    return false;
  };
  // V0.8.8: dosya verme. Yayınlanan sayfada "downloads" yeteneği, yoksa olağan indirme bağlantısı.
  U.saveFile = function (name, text, mime) {
    var fallback = function () { var b = new Blob([text], { type: mime }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); U.toast('Dosya indirildi: ' + name); };
    var cl = window.claude;
    if (cl && typeof cl.use === 'function') {
      cl.use('downloads').then(function (d) {
        if (!d) { U.toast('Bu görünümde dosya indirilemiyor; "Kopyala" düğmesini kullanın.', 'bad'); return; }
        return d.save({ filename: name, data: text }).then(function () { U.toast('Dosya kaydedildi: ' + name, 'good'); });
      }).catch(function () { U.toast('Dosya kaydedilmedi.', 'bad'); });
      return;
    }
    fallback();
  };
  U.copyText = function (text, what) {
    var done = function () { U.toast((what || 'Metin') + ' panoya kopyalandı', 'good'); };
    try { navigator.clipboard.writeText(text).then(done, function () { U.toast('Kopyalanamadı', 'bad'); }); } catch (e) { U.toast('Kopyalanamadı', 'bad'); }
  };
  var H = U.H;
  H.nav = function (el) { var v = el.dataset.v; if (v === 'map') return U.close(); if (U.cur && U.cur.id === v) return U.close(); U.stack = []; U.open(v); };
  H.navTab = function (el) { U.tab[el.dataset.k] = el.dataset.t; U.stack = []; U.open(el.dataset.v); };
  H.navCollapse = function () { var a = $('app'); a.classList.toggle('nav-collapsed'); try { localStorage.setItem('sogukSavas.nav', a.classList.contains('nav-collapsed') ? 'c' : 'o'); } catch (e) { } setTimeout(function () { CW.Map.labelsSoon(); }, 200); };
  H.bottomToggle = function () { $('app').classList.toggle('bottom-open'); setTimeout(function () { CW.Map.labelsSoon(); }, 200); };
  H.open = function (el) { U.open(el.dataset.v, el.dataset.id ? { id: el.dataset.id } : {}); };
  H.side = function (el) { var id = el.dataset.id; var c = U.s.countries[id]; if (c && c.terr[0]) CW.Map.select(c.terr[0]); U.side(el.dataset.v, id ? { id: id } : {}); };
  H.close = function () { U.close(); };
  H.sideClose = function () { U.sideClose(); };
  H.back = function () { U.back(); };
  H.tab = function (el) { U.tab[el.dataset.k] = el.dataset.v; if (el.closest('#sbody')) U.renderSide(); else U.render(); };
  H.mode = function (el) { CW.Map.setMode(el.dataset.v); };
  H.legendToggle = function () { CW.Map.legendMin = !CW.Map.legendMin; CW.Map.legend(); };
  H.repMetric = function (el) { CW.Map.repMetric = el.dataset.v; CW.Map.recolor(); };
  H.zoomIn = function () { CW.Map.zoom(1.5); };
  H.proj = function (el) { CW.MapGL.setT(+el.dataset.v); };
  H.ecoShow = function (el) { CW.MapGL.toggle(el.dataset.v); CW.Map.legend(); };
  H.zoomOut = function () { CW.Map.zoom(1 / 1.5); };
  H.zoomFit = function () { CW.Map.fitWorld(); };
  H.advance = function () { U.advance(); };
  H.auto = function () { U.toggleAuto(); };
  H.bell = function () { U.tab.files = 'notes'; U.stack = []; U.open('files'); };
  H.decisions = function () { if (U.s.decisions.some(function (d) { return d.critical; })) U.checkDecisions(); else { U.tab.files = 'dec'; U.stack = []; U.open('files'); } };
  H.closeModal = function () { U.closeModal(); };
  H.reviewClose = function () { $('review').hidden = true; };
  H.reviewPref = function (el) { U.showReview = el.checked; try { localStorage.setItem('sogukSavas.review', el.checked ? '1' : '0'); } catch (e) { } };
  H.choose = function (el) {
    var dc = U.s.decisions.filter(function (x) { return x.id === el.dataset.id; })[0], tick = dc && U.ruleTick && U.ruleTick[dc.id], rk = tick ? CW.Rules.learn(U.s, dc, +el.dataset.v) : null, ri = rk ? CW.Rules.pickOf(U.s, dc, +el.dataset.v) : 0;
    var dl = dc && CW.Rules ? CW.Rules.mark(U.s, dc, +el.dataset.v) : null; // V0.11.5: cevap dosya kapanmadan okunur
    var r = CW.Events.choose(U.s, el.dataset.id, +el.dataset.v);
    if (!r.ok) return U.toast(r.msg, 'bad');
    if (dl) CW.Rules.answered(U.s, dl.d, dl.i);
    U.closeModal();
    if (tick) { delete U.ruleTick[dc.id]; var rr = rk ? CW.Rules.set(U.s, rk, true, ri) : CW.fail('Bu cevap kalıcı kural olamaz; yalnız bu dosya kapandı.'); if (rk) CW.Rules.month(U.s); U.toast(rr.msg, rr.ok ? 'good' : 'bad'); }
    if (r.draft) { U.draft = CW.deep(r.draft); U.draft.name = U.draft.name || ''; U.tab.dip = 'editor'; U.open('diplomacy'); }
    U.res(r);
    if (U.s.phase === 'over') return;
    var next = U.s.decisions.filter(function (d) { return d.critical; })[0];
    if (next) { setTimeout(function () { U.decision(next.id); }, 150); return; }
    // Ay içinde durulmuşsa: karar verildi, aynı tarihten ayın kalanı tamamlanır
    if (U.midMonth) { U.toast('Karar verildi; ay ' + CW.dayStr(U.s.t, U.s.day) + ' tarihinden devam ediyor', 'good'); setTimeout(function () { if (U.midMonth && !U.s.decisions.some(function (d) { return d.critical; })) U.advance(); }, 700); }
  };
  H.routOn = function (el) { var r = CW.Routine.delegate(U.s, el.dataset.v); if (r.ok) { U.closeModal(); CW.Routine.month(U.s); } U.res(r); };
  H.routOff = function (el) { U.res(CW.Routine.recall(U.s, el.dataset.v)); };
  U.routBlock = function (s) {
    if (!CW.Routine) return ''; var v = CW.Routine.view(s), h = '<h3>Bakanlığa devredilen dosyalar</h3>'; if (!v.list.length && !v.log.length) return ''; // V0.11.1: yerini kalıcı kurallar aldı
    h += v.list.length ? v.list.map(function (x) { return '<div class="card small"><b>' + E(x.title) + '</b> · ' + E(x.who) + '<br>Cevap: ' + E(x.a) + ' <span class="muted">(' + x.n + ' dosya kapatıldı)</span> ' + U.btn('Yeniden bana sor', 'routOff', { v: x.ev }, null, 'sm sec') + '</div>'; }).join('') : '<p class="muted small">Devredilen dosya yok. Aynı rutin dosyaya iki kez üst üste aynı cevabı verirseniz karar penceresinde devretme düğmesi çıkar.</p>';
    if (v.log.length) h += '<details><summary class="small">Bakanlıkların kapattığı dosyalar</summary>' + v.log.map(function (l) { return '<div class="small"><span class="muted">' + CW.dateStr(l.t) + '</span> ' + E(l.txt) + '</div>'; }).join('') + '</details>';
    return h;
  };
  H.openDec = function (el) { U.decision(el.dataset.id); };
  H.crisisOpen = function () { var r = CW.Military.crisisOpen(U.s); if (!r.ok) return U.res(r); U.renderTop(); U.renderBottom(); U.decision(r.id); }; // V0.12
  H.openWar = function (el) { U.open('war', { id: el.dataset.id }); };
  H.link = function (el) { var n = U.s.notes.filter(function (x) { return x.id === el.dataset.id; })[0]; if (n) { n.read = true; U.goLink(n.link); U.renderTop(); } };
  H.readAll = function () { U.s.notes.forEach(function (n) { n.read = true; }); U.renderTop(); U.render(); };
  H.persp = function (el) { U.persp = el.dataset.v; U.render(); };
  H.pickLeader = function (el) { U._pick = el.dataset.v; document.querySelectorAll('.lc').forEach(function (x) { x.classList.toggle('on', x.dataset.v === U._pick); }); };
  H.newGame = function () { var sd = parseInt($('seedIn').value, 10); if (!(sd > 0)) sd = 1953; U.newGame(U._pick || 'malenkov', sd); };
  H.focus = function (el) { CW.Map.focus(el.dataset.v, 3); CW.Map.select(el.dataset.v); };
  // ---------- Kayıt ----------
  U.slotMeta = function (i) { try { return localStorage.getItem(KEY + i + '.meta'); } catch (e) { return null; } };
  H.saveSlot = function (el) {
    var i = el.dataset.v, txt = CW.Save.serialize(U.s);
    try { localStorage.setItem(KEY + i, txt); localStorage.setItem(KEY + i + '.meta', CW.dayStr(U.s.t, U.s.day) + ' · ' + CW.leader(U.s).name); U.toast('Yuva ' + i + ' kaydedildi (' + Math.round(txt.length / 1024) + ' KB).', 'good'); }
    catch (e) { U.toast('Tarayıcı depolaması kullanılamıyor; "Dosyaya aktar" seçeneğini kullanın.', 'bad'); }
    U.render();
  };
  H.loadSlot = function (el) {
    var txt; try { txt = localStorage.getItem(KEY + el.dataset.v); } catch (e) { txt = null; }
    if (!txt) return U.toast('Bu yuvada kayıt yok', 'bad');
    var r = CW.Save.deserialize(txt); if (!r.ok) return U.toast(r.msg, 'bad');
    U.stopAuto(); U.setState(r.state); $('start').classList.remove('open'); U.toast(r.msg + ': ' + CW.dayStr(r.state.t, r.state.day), 'good'); U.checkDecisions();
  };
  H.delSlot = function (el) { try { localStorage.removeItem(KEY + el.dataset.v); localStorage.removeItem(KEY + el.dataset.v + '.meta'); } catch (e) { } U.render(); };
  H.exportSave = function () {
    U.saveFile('soguk-savas-' + CW.year(U.s.t) + '-' + (CW.monthOf(U.s.t) + 1) + '.json', CW.Save.serialize(U.s), 'application/json');
  };
  U.importFile = function (f) {
    if (!f) return; var rd = new FileReader();
    rd.onload = function () { var r = CW.Save.deserialize(rd.result); if (!r.ok) return U.toast(r.msg, 'bad'); U.stopAuto(); U.setState(r.state); $('start').classList.remove('open'); U.toast(r.msg, 'good'); U.checkDecisions(); };
    rd.readAsText(f);
  };
  H.toStart = function () { if (!U.conf('Mevcut oyun kaydedilmediyse kaybolacak. Yeni oyun ekranına dönülsün mü?')) return; U.stopAuto(); U.close(); U.startScreen(); };
  // ---------- Oyun sonu ----------
  U.endScreen = function () {
    var s = U.s, o = s.over; if (!o) return;
    U.stopAuto(); U.closeModal();
    var st0 = s.stats[0], st1 = s.stats[s.stats.length - 1], yrs = (s.t / 12);
    var gdpAnn = Math.pow(st1.gdp / st0.gdp, 1 / Math.max(1, yrs)) - 1;
    var allies = Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent', 'strategic'].indexOf(c.suStatus) >= 0; }).map(function (c) { return c.name; });
    var orgs = Object.values(s.orgs).filter(function (x) { return x.active && x.members.indexOf('SU') >= 0; }).map(function (x) { return x.name; });
    var C = s.counters, kp = U.kpi;
    $('end').innerHTML = '<div class="startbox"><div class="sbanner"><h1 class="title">' + E(o.title) + '</h1><p class="subtitle">' + CW.dateStr(s.t) + ' · ' + CW.fmt(yrs, 1) + ' yıllık yönetim</p>' +
      '<div class="endtext">' + E(o.text) + '</div>' +
      (CW.Legacy ? (function () { var sc = CW.Legacy.score(s); return '<h3>Tarihin hükmü: ' + E(sc.grade) + ' (' + sc.total + '/100)</h3><p class="small muted">Tarihe yakın gidişat = 50.</p>' + (U.legacyBars ? U.legacyBars(sc) : '') + '<div class="row" style="margin:8px 0"><button class="tbtn primary" data-a="book">Alternatif tarih kitabını oku</button></div>'; })() : '') +
      (o.type === 'nuclear' ? '' : '<h3>Ekonomik sonuçlar</h3><div class="grid3">' + kp('GSYH (1953=150)', CW.fmt(st1.gdp, 0)) + kp('Yıllık ort. büyüme', CW.pct(gdpAnn)) + kp('Yaşam standardı (1953=1)', CW.fmt(st1.ls, 2)) + '</div>') +
      '<h3>Toplumsal bedeller</h3><div class="grid3">' + kp('Baskı operasyonları', C.repression) + kp('Askerî müdahaleler', C.interventions) + kp('Sovyet asker kaybı (bin, model)', CW.fmt(C.casualties, 1)) + kp('Kıtlık ayları', C.famine) + kp('Tasfiyeler', C.purges) + kp('Ayrılan cumhuriyetler', s.flags.secessions || 0) + '</div>' +
      '<h3>Diplomatik miras</h3><p>' + (allies.length ? 'Müttefikler ve ortaklar: ' + E(allies.join(', ')) + '.' : 'Kalıcı müttefik kalmadı.') + ' ' + (orgs.length ? 'Üyesi olunan kuruluşlar: ' + E(orgs.join(', ')) + '.' : '') + '</p>' +
      '<h3>Liderler</h3>' + s.leaders.map(function (L) { return '<div class="card"><b>' + E(L.name) + '</b> <span class="muted">' + CW.dateStr(L.from) + ' – ' + (L.to !== null ? CW.dateStr(L.to) : 'son') + '</span><p class="small">' + E(L.summary || '') + '</p></div>'; }).join('') +
      '<h3>Kronoloji</h3><div class="timeline">' + s.history.filter(function (h) { return h.imp >= 2; }).map(function (h) { return '<div class="small"><b>' + CW.dateStr(h.t) + '</b> — ' + E(h.text) + '</div>'; }).join('') + '</div>' +
      '<div class="row" style="margin-top:16px">' + (CW.Turn.CONTINUABLE[o.type] ? '<button class="tbtn" data-a="continue">Serbest oyuna devam et</button>' : '') + '<button class="tbtn primary" data-a="toStartEnd">Yeni oyun</button><button class="tbtn" data-a="exportSave">Kaydı dışa aktar</button></div></div></div>';
    $('end').classList.add('open');
  };
  H.continue = function () { var r = CW.Turn.continueAfter(U.s); U.res(r); $('end').classList.remove('open'); };
  H.toStartEnd = function () { $('end').classList.remove('open'); U.startScreen(); };
})();
