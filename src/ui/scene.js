// V0.10 Aşama 8: sahne ekranları — Prezidyum toplantısı, on yıl raporu (tam ekran), durum odası, dünya basını. Veri: sim/stage.js.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, G = CW.Stage, $ = function (id) { return document.getElementById(id); };
  var show = function (title, html) {
    var el = $('scene'); if (!el) { el = document.createElement('div'); el.id = 'scene'; document.body.appendChild(el); }
    el.innerHTML = '<div class="dlg scdlg"><header><h2>' + E(title) + '</h2><button class="x" data-a="sceneClose" title="Kapat (Esc)">' + CW.ICON('close', 16) + '</button></header><article>' + html + '</article></div>';
    el.classList.remove('mom'); el.classList.add('open'); if (CW.ICON.hydrate) CW.ICON.hydrate(el);
  };
  U.sceneClose = H.sceneClose = function () { var el = $('scene'); if (el) el.classList.remove('open', 'mom'); var again = U.momAuto; U.momAuto = false; if (again && U.s && U.s.phase === 'play' && !U.auto) U.toggleAuto(); };
  document.addEventListener('keydown', function (e) { var el = $('scene'); if (el && el.classList.contains('open') && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter' && el.classList.contains('mom'))) { e.preventDefault(); e.stopImmediatePropagation(); U.sceneClose(); } }, true);
  U.hook('setState', function () { U.momAuto = false; U.sceneClose(); });

  // ---------- Prezidyum toplantısı ----------
  U.meeting = function (topic) {
    var s = U.s, m = G.meeting(s, topic); if (!m) return U.toast('Bu konu artık gündemde değil', 'bad');
    var col = function (st, t) { var R = m.rows.filter(function (r) { return r.st === st; }); return '<div class="sccol ' + st + '"><h4>' + t + ' (' + R.length + ')</h4>' + (R.map(function (r) { return '<div class="scm"><span class="pframe">' + CW.Portrait.char(s, s.chars[r.id], 38, 46) + '</span><div><b>' + E(r.name) + '</b>' + (r.office ? '<div class="muted small">' + E(r.office) + '</div>' : '') + '<div class="small">' + E(r.why) + '</div></div></div>'; }).join('') || '<div class="muted small">Kimse yok.</div>') + '</div>'; };
    show('Prezidyum toplantısı', '<h3>' + E(m.title) + '</h3><p class="small muted">' + E(m.rule) + '</p><div class="sccols">' + col('yes', 'Destekleyenler') + col('undecided', 'Kararsızlar') + col('no', 'Karşı çıkanlar') + '</div>' +
      (m.pacts.length ? '<h4>İttifakların tutumu</h4>' + m.pacts.map(function (p) { return '<div class="small"><b>' + E(p.txt) + '</b>: ' + (p.st === 'split' ? 'bölünmüş' : 'birlikte ' + G.STAND[p.st]) + ' <span class="muted">(' + E(p.why) + ')</span></div>'; }).join('') : '<p class="small muted">Bilinen bir ittifak yok.</p>'));
  };
  H.meeting = function (el) { U.meeting(el.dataset.v || 'leader'); };
  U.meetBtn = function (topic, label) { return U.btn(label || 'Prezidyum toplantısını aç', 'meeting', { v: topic }, null, 'sm sec'); };

  // ---------- On yıl raporu ----------
  U.decadeScene = function (k) {
    var s = U.s, R = G.decade(s, k); if (!R) return U.toast('İlk on yıl henüz tamamlanmadı', 'bad');
    var d = R.d, row = function (l, key, f, inv) { if (!R.a || !R.b || R.a[key] === undefined || R.b[key] === undefined) return ''; var x = R.b[key] - R.a[key]; return '<tr><td>' + l + '</td><td class="r">' + CW.fmt(R.a[key], f) + '</td><td class="r">' + CW.fmt(R.b[key], f) + '</td><td class="r ' + (Math.abs(x) < 0.005 ? '' : (inv ? x < 0 : x > 0) ? 'pos' : 'neg') + '">' + CW.sgn(x, f) + '</td></tr>'; };
    show('On yılın raporu: ' + CW.Legacy.decadeName(d.k), '<p class="scgrade">' + E(d.grade) + ' <span>' + d.total + '/100</span></p><p class="small muted">Tarihe yakın gidişat 50 puandır.' + (R.prev ? ' Önceki on yıl: ' + R.prev.total + '.' : '') + (d.leader ? ' On yılın sonundaki lider: ' + E(d.leader) + '.' : '') + '</p>' + U.legacyBars(d) + (R.hist ? '<p class="small">' + E(R.hist) + '</p>' : '') +
      '<div class="grid2"><div><h4>Sayılarla</h4><table class="lgtab"><tr><th></th><th class="r">Başında</th><th class="r">Sonunda</th><th class="r">Fark</th></tr>' + row('Millî gelir (1953 = 150)', 'gdp', 0) + row('Yaşam standardı', 'ls', 2) + row('Halk memnuniyeti', 'sat', 0) + row('Parti desteği', 'ps', 0) + row('Döviz (milyon $)', 'res', 0) + row('Gerilim', 'ten', 0, true) + '</table></div>' +
      '<div><h4>Prezidyum\'un görüşü</h4>' + (d.views && d.views.length ? d.views.map(function (v) { return '<div class="small"><b>' + E(v.name) + '</b> ' + E(v.mood) + ': ' + E(v.why) + '.</div>'; }).join('') : '<div class="muted small">Kayıt yok.</div>') + '</div></div>' +
      '<h4>On yıla damga vuranlar</h4>' + (R.ev.length ? '<ul>' + R.ev.map(function (h) { return '<li><b>' + CW.dateStr(h.t) + '</b> — ' + E(h.text) + '</li>'; }).join('') + '</ul>' : '<p class="muted small">Büyük bir olay kayda geçmedi.</p>') +
      '<div class="row">' + R.all.filter(function (x) { return x !== d.k; }).map(function (x) { return U.btn(CW.Legacy.decadeName(x), 'decade', { v: x }, null, 'sm sec'); }).join('') + '<span class="sp"></span>' + U.btn('Oyuna dön', 'sceneClose', {}, null, 'sm') + '</div>');
  };
  H.decade = function (el) { U.decadeScene(el.dataset.v); };
  U.hook('preAdvance', function (x) { if (U.s) x.dec = CW.Legacy.init(U.s).decades.length; });
  U.hook('postAdvance', function (x) { var s = U.s; if (!s || s.phase !== 'play' || x.dec === undefined) return; var L = CW.Legacy.init(s).decades; if (L.length > x.dec) { U.stopAuto(); U.decadeScene(L[L.length - 1].k); } });

  // ---------- V0.11.6: devir özeti: lider değişince bir kez kendiliğinden açılır; sonradan Prezidyum sekmesinden bakılır ----------
  U.handoverScene = function (x) {
    var s = U.s, Hr = CW.Heritage, c = s.chars[x ? x.id : s.leaderId], R = Hr.handover(s), v = Hr.says(s, c, R); if (!c) return false;
    show(x ? 'Devir özeti: ' + c.name + ' göreve başladı' : 'Bugün devredilse ne kalır?', '<p class="small muted">' + (x ? E(x.prev) + ' döneminden kalanlar. Borçlar, anlaşmalar ve yatırımlar olduğu gibi sürer.' : 'Lider değişirse halefe kalacaklar.') + '</p><table class="small devir">' +
      R.map(function (r) { return '<tr><td><b>' + E(r.name) + '</b></td><td class="' + (r.bad >= 0.6 ? 'neg' : '') + '">' + E(r.txt) + '</td><td>' + U.btn('Bak', 'handGo', { v: r.link }, null, 'sm sec') + '</td></tr>'; }).join('') + '</table>' +
      (x ? '<div class="scm"><span class="pframe">' + CW.Portrait.char(s, c, 38, 46) + '</span><div><b>' + E(c.name) + '</b>: ' + E(v.txt) + '<br><span class="small muted">' + E(v.why) + '</span></div></div>' + (x.id === s.leaderId ? U.goalLine(s, true) : '') : '') + '<div class="row"><span class="sp"></span>' + U.btn('Oyuna dön', 'sceneClose', {}, null, 'sm') + '</div>'); return true;
  };
  H.handover = function () { U.handoverScene(null); };
  H.handGo = function (el) { U.sceneClose(); U.goLink(el.dataset.v); };
  U.handCheck = function () { var s = U.s, x = s && s.devir; if (!x || U.momentBusy(s)) return; if (x.id !== s.leaderId || s.t - x.t > 6) { CW.Heritage.seen(s); return; } U.stopAuto(); CW.Heritage.seen(s); U.handoverScene(x); };
  U.hook('render', function () { U.handCheck(); }); U.hook('postAdvance', function () { U.handCheck(); });

  // ---------- Durum odası (Genel bakış sekmesi) ----------
  var KN = { crisis: 'Kriz', war: 'Savaş', bloc: 'Blok krizi', chain: 'Bekleyen sonuç' };
  U.roomBlock = function (s) {
    var R = G.room(s), h = '<p class="muted small">Süren krizler ve kararlarınızın henüz sonuçlanmamış hesapları. Aynı işaretler haritada da görünür; satıra tıklayınca ülke dosyası açılır.</p>';
    if (!R.length) return h + '<p class="muted">Şu an izlenen bir kriz ya da açık hesap yok.</p>';
    return h + R.map(function (x) { return '<div class="topic' + (x.cid ? ' click' : '') + '"' + (x.cid ? ' data-a="side" data-v="country" data-id="' + x.cid + '"' : '') + '><span class="tt"><span class="pill ' + (x.kind === 'chain' ? '' : 'red') + '">' + KN[x.kind] + '</span> <b>' + E(x.title) + '</b><br><span class="small">' + E(x.txt) + '</span>' + (x.t !== undefined ? ' <span class="muted small">' + CW.dateStr(x.t) + ' tarihinden beri</span>' : '') + '</span></div>'; }).join('');
  };
  // ---------- Dünya basını (Dosyalar sekmesi) ----------
  U.pressBlock = function (s) {
    var P = G.press(s, 12); if (!P.length) return '<p class="muted">Son on iki ayda dünya basınının farklı yorumladığı bir gelişme yok.</p>';
    return '<p class="muted small">Son on iki ayın öne çıkan gelişmeleri, dört başkentin gözünden. Pekin satırı Çin\'in bugünkü çizgisine göre yazılır.</p>' + P.map(function (n) { return '<div class="card"><div class="muted small">' + CW.dateStr(n.t) + '</div><b class="serif">' + E(n.text) + '</b><table class="press">' + n.rows.map(function (r) { return '<tr><td><b>' + r[0] + '</b><div class="muted small">' + r[1] + '</div></td><td class="small">' + E(r[2]) + '</td></tr>'; }).join('') + '</table></div>'; }).join('');
  };

  // ---------- Büyük anlar (V0.10.4): tam ekran kutlama sahnesi. Veri ve kurallar sim/moments.js; burada yalnız çizim. ----------
  U.showMoments = true; U.momAuto = false;
  try { if (localStorage.getItem('sogukSavas.moments') === '0') U.showMoments = false; } catch (e) { }
  H.momPref = function (el) { U.showMoments = el.checked; try { localStorage.setItem('sogukSavas.moments', el.checked ? '1' : '0'); } catch (e) { } };
  // Derlenen tek dosyada resimler gömülüdür (tools/build.cjs); geliştirme sayfasında src/img altından okunur
  var imgSrc = function (k) { return (CW.MOMENT_IMG && CW.MOMENT_IMG[k]) || 'img/' + k + '.webp'; };
  // Başlık ve metin, sütuna sığana kadar küçülür
  var fit = function () {
    var el = $('scene'), h = el && el.querySelector('.mhead'), b = el && el.querySelector('.mpaper'); if (!h || !b) return;
    var n = Math.min(108, Math.round(window.innerHeight * 0.098)), max = window.innerHeight * 0.27; h.style.fontSize = n + 'px'; b.style.fontSize = '';
    while (n > 20 && (h.scrollWidth > h.clientWidth + 1 || h.offsetHeight > max)) h.style.fontSize = --n + 'px';
    var f = parseFloat(getComputedStyle(b).fontSize); while (f > 12 && b.scrollHeight > b.clientHeight + 1) { f -= 0.5; b.style.fontSize = f + 'px'; if (n > 24) h.style.fontSize = --n + 'px'; }
  };
  U.momentScene = function (x) {
    var S = CW.Moments.scene(U.s, x); if (!S) return false;
    var el = $('scene'); if (!el) { el = document.createElement('div'); el.id = 'scene'; document.body.appendChild(el); }
    el.innerHTML = '<div class="mscene" role="dialog" aria-label="' + E(S.head) + '" lang="tr"><header class="mtop"><i></i><span class="mstar"></span><b>Soğuk Savaş — Kremlin 1953</b><i></i></header>' +
      '<div class="mbody"><div class="mphoto"><img alt=""></div><article class="mpaper"><div class="mplace">' + E(S.place.toLocaleUpperCase('tr')) + '</div><h1 class="mhead">' + E(S.head) + '</h1><div class="mband">DÜNYA BASINI</div>' +
      '<h2>Halkın tepkisi</h2><p>' + E(S.people) + '</p><h2>Washington\'ın tepkisi</h2><p>' + E(S.wash) + '</p>' +
      '<h2>Tarihsel karşılaştırma</h2><p><b>Gerçekte:</b> ' + E(S.real) + (/[.!?]$/.test(S.real) ? '' : '.') + '<br><b>Sizin kampanyanız:</b> ' + E(S.mine) + (/[.!?]$/.test(S.mine) ? '' : '.') + (S.diff ? ' <span class="mdiff">' + E(S.diff) + '</span>' : '') + '</p></article></div>' +
      '<footer class="mbot"><div><b>Kalıcı katkı:</b> ' + E(S.gift) + (S.had ? '<span class="mhad">Bu başarı ayrıca verdi: ' + E(S.had) + '</span>' : '') + '</div><button class="mgo" data-a="sceneClose">Devam et</button></footer></div>';
    var star = $('brandStar'), ms = el.querySelector('.mstar'); if (star) ms.innerHTML = star.innerHTML;
    var im = el.querySelector('.mphoto img'); im.onerror = function () { el.firstChild.classList.add('noimg'); fit(); }; im.src = imgSrc(S.img);
    el.classList.add('open', 'mom'); fit(); el.querySelector('.mgo').focus();
    return true;
  };
  window.addEventListener('resize', function () { var el = $('scene'); if (el && el.classList.contains('mom') && el.classList.contains('open')) fit(); });
  // Karar dosyası, başka bir sahne ya da pencere açıkken bekler; sıradan düşmez
  U.momentBusy = function (s) {
    var open = function (id) { var x = $(id); return !!(x && x.classList.contains('open')); };
    return s.phase !== 'play' || ['scene', 'modal', 'ask', 'end', 'book', 'manual', 'start'].some(open) || s.decisions.some(function (d) { return d.critical; }) || !!(U.cur && U.cur.id === 'files' && s.decisions.length);
  };
  U.momentCheck = function () {
    var s = U.s; if (!s || !CW.Moments || s.phase !== 'play') return false;
    if (!U.showMoments) { CW.Moments.dropAll(s); return false; }
    var x = CW.Moments.due(s); if (!x || U.momentBusy(s)) return false;
    var auto = !!U.auto; if (auto) U.stopAuto();
    if (U.momentScene(x)) U.momAuto = auto;
    CW.Moments.seen(s, x.id); return true;
  };
  U.hook('postAdvance', function () { U.momentCheck(); });
})();
