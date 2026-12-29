// V0.10.5: üst göstergeler. Değerler yalnız okunur; oyun durumuna hiçbir şey yazılmaz.
// Sıra: Bütçe, Döviz, Büyüme, Raf doluluğu, Memnuniyet, Parti desteği, Kontrol, Devlet aygıtı, Gerilim, Çekicilik.
// Ek bilgi değerin yanında küçük yazıyla durur. Üzerine gelince döküm (Advisor.breakdown), tıklayınca ilgili ekran açılır.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, A = CW.Advisor;
  var $ = function (id) { return document.getElementById(id); };
  var full = function (sh) { return CW.clamp(1 - (sh || 0), 0, 1) * 100; };
  // Değişim yazısı: her zaman işaretli; inv = artış olumsuz (gerilim, aygıt yükü)
  var chg = function (now, before, inv, d) {
    if (before === undefined || before === null) return ''; var x = now - before; if (Math.abs(x) < 0.05) return '';
    return note(CW.sgn(x, d === undefined ? 1 : d), (inv ? x < 0 : x > 0) ? 'up' : 'dn');
  };
  var note = function (txt, cls) { return '<span class="d ' + (cls || '') + '">' + txt + '</span>'; };

  // Devlet aygıtının geçen ayki yükü kayıtta tutulmaz; yalnız bu oturumda hatırlanır (kayıt şeması değişmez)
  var capMem = null;
  U.capPrev = function (s, load) {
    if (!capMem || s.t < capMem.t) capMem = { t: s.t, load: load, prev: null };
    else if (s.t > capMem.t) capMem = { t: s.t, load: load, prev: s.t - capMem.t === 1 ? capMem.load : null };
    else capMem.load = load;
    return capMem.prev;
  };
  U.topCells = function (s) {
    var e = s.econ, p = s.stats.length > 1 ? s.stats[s.stats.length - 2] : {}, cap = CW.Cap.state(s), bal = e.budget.bal / 12, young = e.history.length < 13;
    var nx = s.phase === 'play' ? CW.Forecast.nextRes(s) : null, cur = '<span class="cur"> ₽</span>';
    var net = CW.Loop.net(s); // V0.11.1: büyük sayı hazine ya da borç, küçük sayı aylık değişim
    return [
      { k: 'bal', ic: 'ruble', l: net < 0 ? 'Net borç' : 'Hazine', v: A.rub(Math.abs(net)).replace(' ₽', cur), vc: net >= 0 ? 'up' : 'dn', n: note(A.rub(bal, true).replace(' ₽', '') + '/ay', bal >= 0 ? 'up' : 'dn') },
      { k: 'res', ic: 'dollar', l: 'Döviz', v: CW.fmt(e.reserves) + ' mn $', n: nx === null ? '' : note(Math.abs(nx) < 0.5 ? '≈ 0/ay' : '≈ ' + CW.sgn(nx) + '/ay', Math.abs(nx) < 0.5 ? '' : nx > 0 ? 'up' : 'dn'), w: e.reserves < 400 },
      { k: 'gr', ic: 'gauge', l: 'Büyüme', v: young ? '—' : CW.pct(e.growth), n: young || p.gr === undefined ? '' : chg(e.growth * 100, p.gr * 100), w: !young && e.growth < 0.02 },
      { k: 'shelf', ic: 'economy', l: 'Raf doluluğu', v: '%' + CW.fmt(Math.floor(CW.Moments.shelf(s).full * 100)), n: p.sh === undefined ? '' : chg(full(e.shortage), full(p.sh)), w: e.shortage > 0.35 },
      { k: 'sat', ic: 'people', l: 'Memnuniyet', v: CW.fmt(s.satisfaction), n: chg(s.satisfaction, p.sat), w: s.satisfaction < 35 },
      { k: 'ps', ic: 'party', l: 'Parti desteği', v: CW.fmt(s.partySupport), n: chg(s.partySupport, p.ps), w: s.partySupport < 35 },
      { k: 'ctl', ic: 'shield', l: 'Kontrol', v: CW.fmt(s.control), n: chg(s.control, p.ctl), w: s.control < 40 },
      { k: 'cap', ic: 'institutions', l: 'Devlet aygıtı', v: CW.fmt(cap.load, 0) + '/' + CW.fmt(cap.cap, 0), n: chg(cap.load, U.capPrev(s, cap.load), true), w: cap.over },
      { k: 'ten', ic: 'tension', l: 'Gerilim', v: CW.fmt(s.tension) + (s.crisis ? ' !' : ''), n: chg(s.tension, p.ten, true), w: s.tension > 70 },
      { k: 'soft', ic: 'star', l: 'Çekicilik', v: CW.fmt(s.culture.soft), n: chg(s.culture.soft, p.soft), w: s.culture.soft < 30 }
    ];
  };
  U.topHTML = function (s) {
    return U.topCells(s).map(function (c) {
      return '<button class="rc' + (c.w ? ' warn' : '') + '" data-a="topGo" data-k="' + c.k + '" aria-label="' + E(c.l + ': ' + (c.v + ' ' + c.n).replace(/<[^>]*>/g, '')) + '">' + CW.ICON(c.ic, 16) + '<span><span class="t">' + c.l + '</span><span class="vl"><span class="v ' + (c.vc || '') + '">' + c.v + '</span>' + c.n + '</span></span></button>';
    }).join('');
  };
  // Sığmazsa önce aralıklar daralır, sonra Çekicilik, sonra Devlet aygıtı gizlenir; hâlâ sığmıyorsa ₽ işareti düşer
  U.topFit = function () {
    var r = $('res'); if (!r) return; var cell = function (k) { return r.querySelector('.rc[data-k=' + k + ']'); }, over = function () { return r.scrollWidth > r.clientWidth + 1; };
    r.classList.remove('tight', 'tight2'); ['soft', 'cap'].forEach(function (k) { var c = cell(k); if (c) c.hidden = false; });
    if (over()) r.classList.add('tight');
    ['soft', 'cap'].forEach(function (k) { var c = cell(k); if (c && over()) c.hidden = true; });
    if (over()) r.classList.add('tight2');
  };
  // Genel bakış'ın üstünde: dar ekranda çubuktan düşen iki gösterge her zaman burada
  U.topRow = function (s) {
    return '<div class="grid2 toprow">' + U.topCells(s).filter(function (c) { return c.k === 'cap' || c.k === 'soft'; }).map(function (c) { return '<button class="kpi" data-a="topGo" data-k="' + c.k + '"><span class="l">' + c.l + '</span><span class="v">' + c.v + '</span>' + c.n + '</button>'; }).join('') + '</div>';
  };
  var GO = { bal: 'economy', res: 'economy', gr: 'economy', shelf: 'economy', sat: 'people', ps: 'politics', ctl: 'politics', cap: 'institutions', ten: 'military', soft: 'culture' };
  var mute = null; // tıklanan göstergenin dökümü, fare başka göstergeye geçene kadar açılan ekranı örtmez
  H.topGo = function (el) { U.whyHide(); mute = el.closest('#res') ? el.dataset.k : null; U.stack = []; U.open(GO[el.dataset.k]); };

  // ---------- "Neden bu değer?" dökümü (üzerine gelince) ----------
  U.whyPop = function (key, el) {
    var s = U.s, B = A.breakdown(s, key), pop = $('whypop'), tr = B.trend;
    if (!pop) { pop = document.createElement('div'); pop.id = 'whypop'; pop.hidden = true; document.body.appendChild(pop); }
    var amt = key === 'bal' ? A.rub(Math.abs(tr)) : key === 'res' ? CW.fmt(Math.abs(tr)) + ' mn $' : CW.fmt(Math.abs(tr) * (key === 'gr' ? 100 : 1), 1) + ' puan';
    var still = key === 'bal' ? Math.abs(tr) < 0.0005 : key === 'gr' ? Math.abs(tr) < 0.0005 : Math.abs(tr) < 0.05;
    var trTxt = key === 'cap' ? '' : still ? 'Son 3 ayda değişmedi.' : 'Son 3 ayda ' + amt + (tr > 0 ? ' arttı.' : ' azaldı.');
    pop.innerHTML = '<b>' + E(B.title) + ': neden bu değer?</b>' + (B.lead ? '<div class="small">' + E(B.lead) + '</div>' : '') + (trTxt ? '<div class="small muted">' + trTxt + '</div>' : '') +
      '<table class="small">' + B.rows.map(function (r) { return r[0].indexOf(A.HEAD) === 0 ? '<tr><td colspan="2"><b>' + E(r[0].slice(A.HEAD.length)) + '</b></td></tr>' : '<tr><td>' + E(r[0]) + '</td><td class="r ' + r[2] + '">' + E(r[1]) + '</td></tr>'; }).join('') + '</table>' + (B.note ? '<div class="small muted">' + E(B.note) + '</div>' : '');
    pop.dataset.k = key; pop.hidden = false;
    var r = el.getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, r.left)) + 'px'; pop.style.top = (r.bottom + 4) + 'px';
  };
  var timer = null, fitting = false;
  U.whyHide = function () { clearTimeout(timer); var p = $('whypop'); if (p) p.hidden = true; };
  U.hook('init', function () {
    var box = $('res'), over = function (e) { var c = e.target.closest && e.target.closest('.rc'); if (!c || !U.s || c.dataset.k === mute) return; mute = null; var p = $('whypop'); if (p && !p.hidden && p.dataset.k === c.dataset.k) return; clearTimeout(timer); timer = setTimeout(function () { if (c.isConnected) U.whyPop(c.dataset.k, c); }, 120); };
    box.addEventListener('mouseover', over); box.addEventListener('mouseleave', function () { mute = null; U.whyHide(); });
    box.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) over(e); }); box.addEventListener('focusout', U.whyHide);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') U.whyHide(); });
    window.addEventListener('resize', U.topFit);
  });
  U.hook('setState', function () { capMem = null; U.whyHide(); });
  U.hook('top', function () { // çubuk yeniden çizilince açık döküm güncellenir
    // Ölçüm çizim karesine bırakılır: ay ilerletirken sayfa fazladan yerleştirilmez
    if (!fitting) { fitting = true; requestAnimationFrame(function () { fitting = false; U.topFit(); }); }
    var p = $('whypop'); if (!p || p.hidden) return; var c = document.querySelector('#res .rc[data-k=' + p.dataset.k + ']'); if (c && !c.hidden) U.whyPop(p.dataset.k, c); else U.whyHide();
  });
})();
