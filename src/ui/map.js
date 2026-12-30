// Harita arayüzü (V0.11): kipler, seçim, ipucu, lejant. Çizimi WebGL (ui/mapgl.js) yapar; WebGL 2 yoksa ya da bağlam
// kaybolursa aşağıdaki SVG harita aynı işlevlerle devralır. Ne gösterileceği ortaktır: ui/maplogic.js.
// SVG dünya haritası (V0.2): tek geometri, değişen veri katmanları.
// Katmanlar: küre ve paralel ağı → bölgeler → kaplamalar (sömürge, savaş kontrolü) → cephe hatları → seçim → etiketler
// → başkentler → işaretler → küçük ülke tıklama alanları. Geometri her ay yeniden üretilmez; yalnızca renk ve kaplamalar güncellenir.
(function () {
  'use strict';
  var Mp = CW.Map = { mode: 'influence', repMetric: 'sat', rsel: '', v: { x: 0, y: 0, k: 1 }, el: {}, sel: null, prevCtrl: {} };
  var NS = 'http://www.w3.org/2000/svg', MC = CW.MapColor, Lg = CW.MapLogic;
  function mk(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  Mp.MODES = { political: 'Siyasi', influence: 'Nüfuz alanları', diplomatic: 'Diplomatik ilişkiler', economic: 'Ekonomik bağlar', military: 'Askerî durum', crisis: 'Krizler', internal: 'SSCB iç yönetimi' };

  Mp.build = function (svg) {
    CW.buildMapIndex(); Mp.root = svg;
    if (CW.MapGL && CW.MapGL.init(document.getElementById('mapwrap'))) Mp.useGl(); else Mp.useSvg();
  };
  Mp.useGl = function () { Mp.gl = true; Mp.root.setAttribute('hidden', ''); CW.MapGL.show(true); Mp.bar(); if (CW.UI && CW.UI.s) Mp.recolor(); };
  Mp.useSvg = function () { Mp.gl = false; if (CW.MapGL && CW.MapGL.show && document.getElementById('mapgl')) CW.MapGL.show(false); Mp.root.removeAttribute('hidden'); if (!Mp.svg) Mp.buildSvg(Mp.root); Mp.bar(); if (CW.UI && CW.UI.s) Mp.recolor(); };
  // Düz / Küre düğmesi yalnız WebGL haritada görünür
  Mp.bar = function () { var p = document.getElementById('proj'); if (p) p.hidden = !Mp.gl; if (Mp.gl) CW.MapGL.bar(); };
  Mp.buildSvg = function (svg) {
    var md = CW.MAPDATA; Mp.svg = svg; svg.setAttribute('viewBox', '0 0 ' + md.w + ' ' + md.h);
    var defs = mk('defs', {}, svg);
    var hatch = function (id, col, w, rot, op) { var p = mk('pattern', { id: id, patternUnits: 'userSpaceOnUse', width: w, height: w, patternTransform: 'rotate(' + rot + ')' }, defs); mk('line', { x1: 0, y1: 0, x2: 0, y2: w, stroke: col, 'stroke-width': w / 3.2, opacity: op }, p); };
    hatch('colh', '#FFFFFF', 6, -45, 0.5); hatch('warh', '#7A1218', 6, 45, 0.7); hatch('occh', '#1E2B3A', 5, 45, 0.45);
    Mp.vp = mk('g', { id: 'vp' }, svg);
    mk('rect', { x: -3000, y: -1500, width: 8000, height: 4000, fill: '#161D27' }, Mp.vp);
    if (md.sphere) mk('path', { d: md.sphere, class: 'sphere' }, Mp.vp);
    if (md.grat) mk('path', { d: md.grat, class: 'grat' }, Mp.vp);
    Mp.gSea = mk('g', { 'pointer-events': 'none' }, Mp.vp);
    Mp.gT = mk('g', {}, Mp.vp); Mp.gO = mk('g', { 'pointer-events': 'none' }, Mp.vp); Mp.gF = mk('g', { 'pointer-events': 'none' }, Mp.vp);
    Mp.gS = mk('g', { 'pointer-events': 'none' }, Mp.vp); Mp.gL = mk('g', { 'pointer-events': 'none' }, Mp.vp); Mp.gC = mk('g', { 'pointer-events': 'none' }, Mp.vp);
    Mp.gM = mk('g', { 'pointer-events': 'none' }, Mp.vp); Mp.gH = mk('g', {}, Mp.vp);
    md.t.forEach(function (t) { Mp.el[t.id] = mk('path', { d: t.d, class: 't', 'data-id': t.id }, Mp.gT); });
    // Küçük ülkeler için görünmez tıklama alanları
    md.t.forEach(function (t) { if (t.a < 140) mk('circle', { cx: t.c[0], cy: t.c[1], r: 7, class: 'hit', 'data-id': t.id }, Mp.gH); });
    Object.keys(md.seas || {}).forEach(function (k) { var p = md.seas[k]; var tx = mk('text', { x: p[0], y: p[1], class: 'lbl sea', 'font-size': 15 }, Mp.gSea); tx.textContent = p[2]; });
    Mp.bindInput(svg);
    Mp.fitWorld();
  };
  // ---------- Görünüm ----------
  Mp.fitWorld = function () { if (Mp.gl) return CW.MapGL.fit(); Mp.v = { x: 0, y: 0, k: 1 }; Mp.apply(); };
  Mp.focus = function (tid, k) {
    if (Mp.gl) return CW.MapGL.focus(tid, k);
    var md = CW.MAPIDX[CW.Land.terr(tid)]; if (!md) return; var vb = Mp.svg.viewBox.baseVal;
    k = k || 2.5; Mp.v = { k: k, x: vb.width / 2 - md.c[0] * k, y: vb.height / 2 - md.c[1] * k }; Mp.apply();
  };
  Mp.apply = function () {
    var v = Mp.v; Mp.vp.setAttribute('transform', 'translate(' + v.x + ',' + v.y + ') scale(' + v.k + ')');
    document.querySelectorAll('#map .hit').forEach(function (c) { c.setAttribute('r', 7 / Math.sqrt(v.k)); });
    Mp.labelsSoon();
  };
  Mp.labelsSoon = function () { if (Mp.gl) return CW.MapGL.redraw(); if (Mp._lt) return; Mp._lt = requestAnimationFrame(function () { Mp._lt = null; if (Mp.gl) return; Mp.labels(); Mp.capitals(); Mp.markers(); }); };
  Mp.toSvg = function (cx, cy) { var pt = Mp.svg.createSVGPoint(); pt.x = cx; pt.y = cy; return pt.matrixTransform(Mp.svg.getScreenCTM().inverse()); };
  Mp.zoom = function (f) { if (Mp.gl) { var w = CW.MapGL.view(); return CW.MapGL.zoomAt(w.w / 2, w.h / 2, f); } var r = Mp.svg.getBoundingClientRect(); Mp.zoomAt(r.left + r.width / 2, r.top + r.height / 2, f); };
  Mp.zoomAt = function (cx, cy, f) {
    var p = Mp.toSvg(cx, cy), v = Mp.v, nk = CW.clamp(v.k * f, 0.85, 16);
    v.x = p.x - (p.x - v.x) * nk / v.k; v.y = p.y - (p.y - v.y) * nk / v.k; v.k = nk; Mp.apply();
  };
  Mp.bindInput = function (svg) {
    var pts = {}, start = null, moved = 0, pinch = null;
    svg.addEventListener('wheel', function (e) { e.preventDefault(); Mp.zoomAt(e.clientX, e.clientY, Math.pow(1.0015, -e.deltaY * (e.deltaMode ? 30 : 1))); }, { passive: false });
    svg.addEventListener('selectstart', function (e) { e.preventDefault(); });
    svg.addEventListener('dblclick', function (e) { e.preventDefault(); Mp.zoomAt(e.clientX, e.clientY, 1.8); });
    svg.addEventListener('pointerdown', function (e) {
      if (e.button === 0) e.preventDefault();
      var sel = window.getSelection && window.getSelection(); if (sel && sel.rangeCount) sel.removeAllRanges();
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; svg.setPointerCapture(e.pointerId);
      var ids = Object.keys(pts);
      if (ids.length === 1) { start = { x: e.clientX, y: e.clientY, vx: Mp.v.x, vy: Mp.v.y, target: e.target }; moved = 0; }
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: Mp.v.k }; }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) { Mp.tip(e, e.target && e.target.dataset && e.target.dataset.id); return; }
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length === 2 && pinch) { var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y); Mp.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (pinch.k * d / pinch.d) / Mp.v.k); moved = 99; return; }
      if (!start) return;
      var r = Mp.svg.getScreenCTM(); var dx = (e.clientX - start.x) / r.a, dy = (e.clientY - start.y) / r.d;
      moved = Math.max(moved, Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y));
      if (moved > 4) { svg.classList.add('drag'); document.getElementById('tip').style.display = 'none'; Mp.v.x = start.vx + dx; Mp.v.y = start.vy + dy; Mp.vp.setAttribute('transform', 'translate(' + Mp.v.x + ',' + Mp.v.y + ') scale(' + Mp.v.k + ')'); }
    });
    var up = function (e) {
      var was = start; delete pts[e.pointerId]; svg.classList.remove('drag');
      if (Object.keys(pts).length < 2) pinch = null;
      if (Object.keys(pts).length === 0) {
        if (was && moved <= 4 && was.target && was.target.dataset && was.target.dataset.id) Mp.click(was.target.dataset.id);
        else if (was && moved > 4) Mp.labelsSoon();
        start = null;
      }
    };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('pointerleave', function () { document.getElementById('tip').style.display = 'none'; });
  };
  // ---------- Etkileşim ----------
  // rid: tıklanan bölge (yalnız yeni haritada); ülke bugünkü gibi açılır, bölge yan panelde tek satırdır
  Mp.click = function (tid, rid) {
    var s = CW.UI.s; if (!s) return;
    Mp.rsel = rid || ''; tid = CW.Land.piece(s, tid, rid); Mp.keepR = true; Mp.select(tid); Mp.keepR = false; // V0.11.4: başkasının elindeki bölge kendi sahibini açar
    var owner = CW.Land.owner(s, tid);
    if (owner === 'SU') { var r = MC.repOf(s, tid); return r ? CW.UI.side('republic', { id: r.id }) : CW.UI.side('ussr'); }
    if (CW.Land.colony(s, tid)) return CW.UI.side('colony', { id: tid });
    if (Mp.mode === 'economic' && owner !== 'USA') CW.UI.tab.dos = 'inv'; else if (CW.UI.tab.dos === 'inv') CW.UI.tab.dos = 'sum'; // V0.11.1: ekonomi haritasında yatırım sekmesi açılır
    CW.UI.side('country', { id: owner });
  };
  Mp.group = function (s, tid) {
    var owner = CW.Land.owner(s, tid), e = CW.Land.at(s, tid), A = CW.Land.list(s).filter(function (x) { return x.o === owner && !x.kol && CW.Land.reg(x.id); }); if (e && e.kol) return [tid];
    if (owner === 'SU') { var r = MC.repOf(s, tid); return r ? (r.terrs || [r.terr]).concat(A.filter(function (x) { return x.e.rep === r.id; }).map(function (x) { return x.id; })) : [tid]; }
    if (CW.Land.colony(s, tid)) return [tid];
    return Object.keys(s.terr).filter(function (t) { return s.terr[t] === owner && !s.colonies[t]; }).concat(A.map(function (x) { return x.id; }));
  };
  Mp.select = function (tid) {
    var s = CW.UI.s; if (Mp.gl && !Mp.keepR) Mp.rsel = ''; Mp.sel = tid;
    if (Mp.gl) { CW.MapGL.update(); if (tid && s && CW.UI.runHooks) CW.UI.runHooks('mapSelect', tid); return; }
    Object.keys(Mp.el).forEach(function (k) { Mp.el[k].classList.remove('sel'); });
    clear(Mp.gS); if (!tid || !s) return;
    var group = Mp.group(s, tid);
    group.forEach(function (t) { var md = CW.MAPIDX[t]; if (!md) return; mk('path', { d: md.d, class: 'selo' }, Mp.gS); });
    group.forEach(function (t) { if (Mp.el[t]) { Mp.el[t].classList.add('sel'); Mp.gT.appendChild(Mp.el[t]); } });
    if (CW.UI && CW.UI.runHooks) CW.UI.runHooks('mapSelect', tid);
  };
  Mp.tip = function (e, id, rid) {
    var tip = document.getElementById('tip'), s = CW.UI.s;
    if (!id || !s) { tip.style.display = 'none'; return; }
    var rg = rid && Lg.regionLine(s, rid), id0 = id, mv = CW.Land.recent(s).filter(function (m) { return m.id === id || m.id === rid; })[0]; id = CW.Land.piece(s, id, rid); tip.innerHTML = Mp.info(s, id) + (mv ? '<br><span class="tl">El değiştirdi</span> ' + CW.esc(Lg.moveText(s, mv)) : '') + (rg ? '<br><span class="tl">Bölge</span> ' + CW.esc(rg.ad) + (id !== id0 ? '<br>' + CW.esc(Lg.ownLine(s, id)) : '') : ''); tip.style.display = 'block';
    var r = document.getElementById('mapwrap').getBoundingClientRect(), w = tip.offsetWidth;
    var x = e.clientX - r.left + 14; if (x + w > r.width - 6) x = e.clientX - r.left - w - 14;
    tip.style.left = x + 'px'; tip.style.top = Math.min(r.height - tip.offsetHeight - 6, e.clientY - r.top + 12) + 'px';
  };
  Mp.info = function (s, tid) { var h = Mp.infoBase(s, tid); return CW.UI && CW.UI.filter ? CW.UI.filter('mapInfo', h, tid) : h; };
  Mp.infoBase = function (s, tid) {
    var owner = CW.Land.owner(s, tid), c = s.countries[owner], col = CW.Land.colony(s, tid), E = CW.esc, L = [];
    if (owner === 'SU') {
      var r = MC.repOf(s, tid);
      L.push('<b>' + E(r ? r.name : 'Sovyetler Birliği') + '</b>');
      if (r) L.push('<span class="tl">Memnuniyet</span> ' + CW.fmt(r.sat) + ' · <span class="tl">Merkeze güven</span> ' + CW.fmt(r.trust) + '<br><span class="tl">Ulusal hareket</span> ' + CW.fmt(r.nat) + ' · <span class="tl">Refah</span> ' + CW.fmt(r.wealth * 100));
      return L.join('<br>');
    }
    if (col) { L.push(CW.FLAG.svg(s, col.owner, 18, 12, 'fi') + '<b>' + E(col.name) + '</b>'); L.push('<span class="tl">' + E(CW.cname(s, col.owner)) + ' yönetiminde</span> · bağımsızlık baskısı ' + CW.fmt(col.pr * 100)); }
    else if (c) {
      L.push(CW.FLAG.svg(s, owner, 18, 12, 'fi') + '<b>' + E(c.name) + '</b>');
      L.push('<span class="tl">' + E(CW.UI.govName(c.gov)) + (c.leader ? ' · ' + E(c.leader) : '') + '</span>');
      var b = MC.bloc(s, owner); L.push(E(MC.blocName(s, b) || '') + (c.suStatus && c.suStatus !== 'none' ? ' · Moskova ile: ' + E(CW.World.statusName(c.suStatus)) : ''));
      if (s.rel[owner]) { var R = s.rel[owner].SU; L.push('<span class="tl">Moskova\'ya güven</span> ' + CW.fmt(R.trust) + ' · <span class="tl">tehdit algısı</span> ' + CW.fmt(R.threat)); }
      if (Mp.mode === 'economic' && s.rel[owner]) L.push('<span class="tl">Ekonomik ilişki</span> SSCB ' + CW.fmt(s.rel[owner].SU.econ) + ' · ABD ' + CW.fmt(s.rel[owner].USA.econ) + ' · GSYH ' + CW.fmt(c.gdp) + ' mlr $'); if (Mp.mode === 'economic' && Mp.gl) { var st = Lg.sitesText(s, tid); if (st) L.push('<span class="tl">Üretim merkezleri</span> ' + E(st)); }
      if (Mp.mode === 'military') L.push('<span class="tl">Askerî güç</span> ' + CW.fmt(c.mil) + (c.bases.indexOf('SU') >= 0 ? ' · Sovyet üssü' : '') + (c.bases.indexOf('USA') >= 0 ? ' · ABD üssü' : ''));
      if (Mp.mode === 'crisis') L.push('<span class="tl">İstikrar (resmî)</span> ' + CW.fmt(CW.Intel.public(s, owner).stab * 100) + ' · <span class="tl">risk</span> ' + CW.fmt(MC.crisisRisk(s, tid) * 100));
    }
    var war = s.wars.filter(function (w) { return w.active && w.terr.some(function (t) { return t.id === tid; }); })[0];
    if (war) { var t = war.terr.filter(function (x) { return x.id === tid; })[0]; L.push('<span class="neg" style="color:#ffb0a4">Savaş:</span> ' + E(war.name) + ' — ' + E(CW.cname(s, war.a[0])) + ' kontrolü %' + CW.fmt(t.ctrl * 100)); }
    var away = CW.Land.regs(tid).filter(function (r) { var e = CW.Land.at(s, r); return e && e.o !== owner; }); if (away.length) L.push('<span class="tl">Başkasının elinde</span> ' + away.map(function (r) { return E(CW.Land.name(s, r)) + ' (' + E(CW.cname(s, CW.Land.owner(s, r))) + ')'; }).join(', '));
    return L.join('<br>');
  };
  // ---------- Boyama ----------
  Mp.fillOf = function (t) { var s = CW.UI.s; return s && s.terr[t] ? MC.color(s, t, Mp.mode, Mp.repMetric) : '#cccccc'; };
  // V0.11.1: aynı renkteki komşu ülkelere hafif ton farkı (kural ui/maplogic.js'te)
  var tones = function (s) {
    var adj = {}, col = {}, h = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16) / 255; }); };
    Object.keys(s.terr).forEach(function (t) { var a = s.terr[t], md = CW.MAPIDX[t]; if (!md || !a) return; if (!col[a]) col[a] = h(Mp.fillOf(t)); md.n.forEach(function (n) { var b = s.terr[n]; if (b && b !== a) { (adj[a] = adj[a] || {})[b] = 1; (adj[b] = adj[b] || {})[a] = 1; } }); });
    return CW.MapLogic.shades(col, adj);
  };
  Mp.recolor = function () {
    var s = CW.UI.s; if (!s) return;
    if (Mp.gl) { s.mapDirty = false; CW.MapGL.update(); Mp.legend(); if (Mp.sel && CW.UI.runHooks) CW.UI.runHooks('mapSelect', Mp.sel); return; }
    if (!Mp.svg) return;
    var tn = Mp.mode === 'internal' ? {} : tones(s); Object.keys(Mp.el).forEach(function (t) { var f = Mp.fillOf(t), d = tn[s.terr[t]], el = Mp.el[t]; if (d) f = MC.mix(f, d > 0 ? '#FFFFFF' : '#000000', Math.abs(d) * 1.6); el.setAttribute('fill', f); el.classList.toggle('dk', MC.dark(f)); }); // V0.10.5: koyu ülke açık sınır alır
    Mp.overlays(); Mp.legend();
    if (s.mapDirty) { s.mapDirty = false; Mp.labelCache = null; }
    Mp.labelCache = null; Mp.labels(); Mp.capitals(); Mp.markers();
    if (Mp.sel) Mp.select(Mp.sel);
  };
  // Savaş kontrolü: simülasyondaki bölge kontrol oranı (ctrl) kadar alan, A tarafının yönünden boyanır.
  // Cephe hattı bu sınırdır; ctrl değiştikçe hareket eder. Uydurulmuş bir çizgi değildir.
  var ctr = function (t) { t = t && CW.Land.terr(t); return t && CW.MAPIDX[t] ? CW.MAPIDX[t].c : null; };
  var clipPoly = function (poly, nx, ny, d) { // nx,ny·p <= d yarı düzlemi (Sutherland–Hodgman, tek kenar)
    var out = [], inside = function (p) { return p[0] * nx + p[1] * ny <= d; };
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length], ia = inside(a), ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) { var da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d, t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  };
  Mp.overlays = function () {
    var s = CW.UI.s; clear(Mp.gO); clear(Mp.gF); clear(Mp.gM); Mp.mkSpecs = []; Mp.arrows = [];
    var defs = Mp.svg.querySelector('defs'); Array.prototype.slice.call(defs.querySelectorAll('clipPath')).forEach(function (n) { n.remove(); });
    if (Mp.mode === 'political' || Mp.mode === 'influence') Object.keys(s.colonies).forEach(function (t) { var md = CW.MAPIDX[t]; if (md) mk('path', { d: md.d, fill: 'url(#colh)' }, Mp.gO); });
    // Savaşlar
    Lg.zones(s).forEach(function (t) {
      var w = t.w, el = Mp.el[t.t], md = CW.MAPIDX[t.t], colA = t.col; if (!el || !md) return;
      var bb; try { bb = el.getBBox(); } catch (e) { return; }
      var ux = 0, uy = 1; // varsayılan: A kuzeyden ilerler
      var from = ctr(t.from) || [md.c[0], md.c[1] - 200], to = ctr(t.to) || md.c;
      var dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy); if (L > 1) { ux = dx / L; uy = dy / L; }
      var box = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x + bb.width, bb.y + bb.height], [bb.x, bb.y + bb.height]];
      var pr = box.map(function (p) { return p[0] * ux + p[1] * uy; }), mn = Math.min.apply(null, pr), mx = Math.max.apply(null, pr);
      var cut = mn + (mx - mn) * t.ctrl;
      var cid = 'clip_' + w.id + '_' + t.t; var cp = mk('clipPath', { id: cid }, defs); mk('path', { d: md.d }, cp);
      mk('path', { d: md.d, fill: 'url(#warh)', opacity: 0.55, 'clip-path': 'url(#' + cid + ')' }, Mp.gO);
      if (t.ctrl > 0.02) { var polyA = clipPoly(box, ux, uy, cut); if (polyA.length > 2) mk('path', { d: 'M' + polyA.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + 'Z', fill: colA, opacity: 0.62, 'clip-path': 'url(#' + cid + ')' }, Mp.gO); }
      if (!(t.ctrl > 0.03 && t.ctrl < 0.97)) return;
      // Cephe hattı: kesim doğrusunun kutu içindeki parçası
      var px = -uy, py = ux, cx = ux * cut, cy = uy * cut, R = Math.hypot(bb.width, bb.height);
      var c0 = [bb.x + bb.width / 2, bb.y + bb.height / 2], off = (c0[0] * px + c0[1] * py);
      var p1 = [cx + px * (off - R), cy + py * (off - R)], p2 = [cx + px * (off + R), cy + py * (off + R)];
      ['frontc', 'front'].forEach(function (cl) { mk('path', { d: 'M' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + 'L' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1), class: cl, 'clip-path': 'url(#' + cid + ')' }, Mp.gF); }); // V0.10.5: açık zemin üstünde kesikli çizgi
      // İlerleme/geri çekilme oku: önceki aya göre kontrol değişimi
      if (Math.abs(t.trend) > 0.004) { var dir = t.trend > 0 ? 1 : -1, proj0 = c0[0] * ux + c0[1] * uy; Mp.arrows.push({ x: c0[0] + (cut - proj0) * ux, y: c0[1] + (cut - proj0) * uy, ux: ux * dir, uy: uy * dir, col: dir > 0 ? colA : '#1E2B3A' }); }
    });
    Lg.marks(s, Mp.mode).forEach(function (m) { var c = m.cap ? CW.MAPDATA.cap[m.cap] : Lg.flatAt(m.t); if (c) Mp.mkSpecs.push([[c[0] + m.ox, c[1] + m.oy], m.kind, m.title]); });
  };
  Mp.ctrlTrend = function (key, v, t) { var h = Mp.prevCtrl[key]; if (!h) { Mp.prevCtrl[key] = { t: t, prev: v, cur: v }; return 0; } if (h.t !== t) { h.prev = h.cur; h.cur = v; h.t = t; } else h.cur = v; return h.cur - h.prev; };
  Mp.markers = function () {
    clear(Mp.gM); var px = 1 / (Mp.v.k * Mp.rootScale()), sz = 7 * px;
    (Mp.arrows || []).forEach(function (a) { mk('path', { d: 'M' + (a.x + a.ux * sz).toFixed(2) + ',' + (a.y + a.uy * sz).toFixed(2) + 'L' + (a.x - a.uy * sz * 0.7).toFixed(2) + ',' + (a.y + a.ux * sz * 0.7).toFixed(2) + 'L' + (a.x + a.uy * sz * 0.7).toFixed(2) + ',' + (a.y - a.ux * sz * 0.7).toFixed(2) + 'Z', fill: a.col, stroke: '#F4F1EE', 'stroke-width': (0.8 * px).toFixed(3), class: 'mk' }, Mp.gM); });
    (Mp.mkSpecs || []).forEach(function (m) { Mp.drawMarker(m[0], m[1], m[2]); });
  };
  Mp.drawMarker = function (pt, kind, title) {
    var k = Mp.v.k, z = 1 / (k * Mp.rootScale()) * Math.pow(k, 0.15), dy = kind === 'war' ? -10 * z : 0, g = mk('g', { class: 'mk', transform: 'translate(' + pt[0] + ',' + (pt[1] + dy) + ') scale(' + z + ')' }, Mp.gM);
    Lg.SHAPE[kind].forEach(function (h) { mk('path', { d: h[0], fill: h[1] || 'none', stroke: h[2], 'stroke-width': h[3], 'stroke-linecap': 'round' }, g); });
    if (title) { var tt = mk('title', {}, g); tt.textContent = title; }
  };
  // ---------- Etiketler (yakınlaştırmaya göre yoğunluk, çakışma kontrolü) ----------
  Mp.labelData = function (s) {
    if (Mp.labelCache) return Mp.labelCache;
    var by = {};
    Object.keys(s.terr).forEach(function (t) {
      var o = s.terr[t], md = CW.MAPIDX[t]; if (!md) return;
      var key = o === 'SU' ? 'SU' : (s.colonies[t] ? 'col:' + t : o);
      var e = by[key] || (by[key] = { key: key, o: o, area: 0, best: null, col: !!s.colonies[t] });
      e.area += md.a; if (!e.best || md.a > e.best.a) e.best = md;
    });
    var arr = Object.values(by).map(function (e) {
      var nm, c = e.best.c;
      if (e.key === 'SU') { nm = ((s.countries.SU || {}).name || 'Sovyetler Birliği').toLocaleUpperCase('tr'); c = [1440, 175]; e.area = 99999; }
      else if (e.col) { var col = s.colonies[e.key.slice(4)]; nm = col.name.replace(/ \(.*\)/, ''); }
      else nm = CW.UI.shortName(s, e.o);
      return { key: e.key, o: e.o, area: e.area, c: c, nm: nm, col: e.col };
    }).sort(function (a, b) { return b.area - a.area; });
    Mp.labelCache = arr; return arr;
  };
  // Ekran ölçeği: viewBox birimi → ekran pikseli (yakınlaştırma hariç)
  Mp.rootScale = function () { var m = Mp.svg.getScreenCTM(); return m ? Math.min(m.a, m.d) : 0.5; };
  Mp.labels = function () {
    var s = CW.UI.s; if (!s || !Mp.gL) return;
    clear(Mp.gL);
    var k = Mp.v.k, rs = Mp.rootScale(), px = 1 / (k * rs), vb = Mp.svg.viewBox.baseVal, boxes = [];
    var view = { x0: -Mp.v.x / k, y0: -Mp.v.y / k, x1: (vb.width - Mp.v.x) / k, y1: (vb.height - Mp.v.y) / k };
    var overlap = function (b) { for (var i = 0; i < boxes.length; i++) { var o = boxes[i]; if (b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0) return true; } return false; };
    Mp.labelData(s).forEach(function (L) {
      if (L.c[0] < view.x0 - 60 || L.c[0] > view.x1 + 60 || L.c[1] < view.y0 - 40 || L.c[1] > view.y1 + 40) return;
      var su = L.key === 'SU', big = L.area > 9000 && !su, sq = Math.sqrt(L.area);
      // Hedef ekran boyutu (piksel): ülke büyüklüğüne göre, yakınlaştırdıkça hafifçe büyür
      var S = su ? 22 * Math.pow(k, 0.15) : CW.clamp(5 + sq * 0.085, 9, 19) * Math.pow(k, 0.22);
      if (L.col) S *= 0.9;
      S *= CW.clamp(window.innerWidth / 1250, 0.62, 1); // dar ekranlarda daha küçük etiket
      var txt = big || su ? L.nm.toLocaleUpperCase('tr-TR') : L.nm;
      var wpx = txt.length * S * (big ? 0.82 : su ? 1.05 : 0.6), hpx = S * 1.15;
      var room = sq * k * rs * 1.9; // ülkenin ekrandaki yaklaşık genişliği
      if (!su && wpx > room && S < 13) return; // sığmıyor: daha fazla yakınlaştırınca görünür
      var w = wpx * px, h = hpx * px;
      var b = { x0: L.c[0] - w / 2, x1: L.c[0] + w / 2, y0: L.c[1] - h / 2, y1: L.c[1] + h / 2 };
      if (overlap(b)) return; boxes.push(b);
      var t = mk('text', { x: L.c[0], y: L.c[1], class: 'lbl' + (big ? ' big' : '') + (su ? (Mp.mode === 'crisis' || Mp.mode === 'internal' || Mp.mode === 'risk' ? ' big' : ' su') : ''), 'font-size': (S * px).toFixed(3) }, Mp.gL);
      t.style.strokeWidth = (2.6 * px).toFixed(3);
      if (L.col) t.setAttribute('font-style', 'italic');
      t.textContent = txt;
    });
    Array.prototype.forEach.call(Mp.gSea.childNodes, function (n) { n.setAttribute('font-size', (12.5 * px * Math.pow(k, 0.25)).toFixed(2)); n.style.display = k > 4 ? 'none' : ''; });
  };
  Mp.capitals = function () {
    var s = CW.UI.s; if (!s || !Mp.gC) return; clear(Mp.gC);
    var k = Mp.v.k, px = 1 / (k * Mp.rootScale()), caps = CW.MAPDATA.cap || {}, r = 2.8 * px, fs = 10.5 * px;
    Lg.caps(s, k).forEach(function (c) {
      var id = c.id, p = caps[id] || Lg.flat(c.lon, c.lat), label = c.name; if (!p) return;
      var dot = id === 'BERLIN' ? mk('rect', { x: p[0] - r, y: p[1] - r, width: r * 2, height: r * 2, class: 'cap' }, Mp.gC) : mk('circle', { cx: p[0], cy: p[1], r: id === 'SU' ? r * 1.3 : r, class: 'cap' }, Mp.gC);
      if (c.flag) { var fw = 13 * px, fh = fw * 2 / 3, fg = mk('svg', { x: p[0] - fw - r * 1.6, y: p[1] - fh / 2, width: fw, height: fh, viewBox: '0 0 30 20', preserveAspectRatio: 'none', class: 'mflag' }, Mp.gC); fg.innerHTML = CW.FLAG.body(s, id) + '<rect x="0" y="0" width="30" height="20" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="1"/>'; }
      if (c.label) { var t = mk('text', { x: p[0] + r * 1.7, y: p[1] + fs * 0.35, class: 'capl', 'font-size': fs.toFixed(3) }, Mp.gC); t.style.strokeWidth = (2.4 * px).toFixed(3); t.textContent = label; }
    });
  };
  // ---------- Lejant ----------
  Mp.legend = function () {
    var s = CW.UI.s, el = document.getElementById('legend'), m = Mp.mode, rows = [];
    var row = function (c, t) { rows.push('<div class="row"><span class="sw" style="background:' + c + '"></span>' + t + '</div>'); };
    var grad = function (a, b, c, l, r) { rows.push('<div class="grad" style="background:linear-gradient(90deg,' + a + ',' + b + ',' + c + ')"></div><div class="row small"><span>' + l + '</span><span class="sp"></span><span>' + r + '</span></div>'); };
    rows.push('<div class="lh" data-a="legendToggle" title="Lejantı küçült/büyüt">' + Mp.MODES[m] + ' ▾</div>');
    if (m === 'influence') { var lr = []; ['su', 'sat', 'ally', 'partner', 'redOther'].concat(s && (s.flags.chinaPole || CW.Pole && CW.Pole.cur(s)) ? ['china', 'chinaLean'] : []).concat(['us', 'west', 'westLean']).forEach(function (k) { lr.push('<div class="row"><span class="sw" style="background:' + MC.C[k] + '"></span>' + CW.esc(MC.blocName(s, k)) + '</div>'); }); lr.push('<div class="row"><span class="sw" style="background:' + MC.mix(MC.C.land0, '#C9B27C', 0.25) + '"></span>' + MC.BLOC_NAMES.none + '</div>'); rows.push('<div class="lrows">' + lr.join('') + '</div><div class="muted small">Açık ton: Moskova\'ya güven düşük · taralı: sömürge</div>'); }
    if (m === 'political') rows.push('<div class="muted small">Her devlet kendi atlas rengiyle. Taralı alanlar sömürge, vesayet ve işgal bölgeleri. Yakınlaştırınca başkentler ve küçük ülkeler görünür.</div>');
    if (m === 'diplomatic') grad('#3E4C5C', '#E6DCC4', '#B23A3F', 'Düşmanca', 'Moskova\'ya yüksek güven');
    if (m === 'economic') { grad('#46627E', '#E4D9BF', '#A8432F', 'Dolar sistemi', 'Sovyet ekonomik ağı'); rows.push('<div class="muted small">Koyu kırmızı ton: SSCB ile yürürlükte ticaret/kredi anlaşması</div>');
      if (Mp.gl) { // V0.11: ekonomi haritası
        rows.push('<div class="row">' + [['res', 'Kaynaklar'], ['trade', 'Ticaret']].map(function (p) { return '<button class="btn sm ' + (CW.MapGL[p[0]] ? '' : 'sec') + '" data-a="ecoShow" data-v="' + p[0] + '" aria-pressed="' + !!CW.MapGL[p[0]] + '">' + p[1] + '</button>'; }).join('') + '</div>');
        if (CW.MapGL.res) rows.push('<div class="lrows">' + Object.keys(Lg.RES).map(function (k) { return '<div class="row"><span class="sw rd" style="background:' + Lg.RES[k][1] + '"></span>' + Lg.RES[k][0] + '</div>'; }).join('') + '</div>');
        if (CW.MapGL.trade) rows.push('<div class="muted small">Akan çizgi: yürürlükteki ticaret, takas ve kredi anlaşması (kırmızı bizim, mavi ABD\'nin, gri diğer). Uzaktan yalnız en önemli ' + Lg.FLOW0 + ' SSCB ve ABD hattı görünür, yakınlaşınca artar. Ülke seçince yalnız onun hatları kalır; paneli kapatınca geri gelir.</div>');
      }
    }
    if (m === 'military') { grad('#ECE4D2', '#8A8678', '#2F3438', 'Zayıf ordu', 'Güçlü ordu'); rows.push('<div class="muted small">Kırmızı ton: savaştaki ülke · yıldız: Sovyet/ABD üssü · kesikli çizgi: cephe (kontrol oranından)</div>'); }
    if (m === 'crisis') { grad('#E7DFCB', '#D9A05B', '#8E1F1F', 'İstikrarlı', 'Yüksek risk'); rows.push('<div class="muted small">İstikrarsızlık, savaş, bağımsızlık baskısı ve cumhuriyetlerdeki protestolar. Üçgen: yüksek risk / uluslararası kriz.</div>'); }
    if (m === 'internal') {
      rows.push('<div class="row">' + [['sat', 'Memnuniyet'], ['trust', 'Güven'], ['nat', 'Ulusal sakinlik'], ['wealth', 'Refah']].map(function (p) { return '<button class="btn sm ' + (Mp.repMetric === p[0] ? '' : 'sec') + '" data-a="repMetric" data-v="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>');
      grad('#6B1C1C', '#D9A95A', '#6F8A4E', 'Kötü', 'İyi');
    }
    if (s && s.wars.some(function (w) { return w.active; }) && m !== 'military') rows.push('<div class="muted small">Daire: aktif savaş · kesikli çizgi: cephe hattı</div>');
    if (s && CW.Land.recent(s).length) rows.push('<div class="muted small">Oklu daire: son iki yılda zorla el değiştiren toprak</div>');
    el.innerHTML = rows.join(''); if (CW.UI && CW.UI.runHooks) CW.UI.runHooks('legend');
    el.classList.toggle('min', !!Mp.legendMin);
  };
  Mp.setMode = function (m) {
    Mp.mode = m; document.querySelectorAll('.mode').forEach(function (b) { b.classList.toggle('on', b.dataset.v === m); });
    if (m === 'internal' && (Mp.gl ? CW.MapGL.k() : Mp.v.k) < 1.6) Mp.focus('R_WSB', 1.9);
    Mp.recolor();
  };
})();
