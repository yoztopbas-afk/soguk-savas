// V0.11 haritada ne gösterileceği: işaretler, talep çerçevesi, işgal, ticaret hatları, üretim merkezleri, bölge satırı.
// DOM gerektirmez; iki çizici de (WebGL ve yedek SVG) aynı listeyi kullanır. Yalnız okur, oyunun durumuna yazmaz.
(function () {
  'use strict';
  var L = CW.MapLogic = {};
  L.RES = { petrol: ['Petrol ve gaz', '#20262B'], demir: ['Kömür ve demir', '#6B5A4E'], metal: ['Metaller', '#1F6F8B'], uran: ['Uranyum', '#5D7A3E'], tahil: ['Tahıl', '#6E6A45'], is: ['Büyük ulusal iş', '#7A1218'] };
  var region = function (id) { if (!L._r) { L._r = {}; (CW.REGIONS || []).forEach(function (r) { L._r[r.id] = r; }); } return L._r[id]; };
  L.region = region;
  var live = function (s, id) { var c = s.countries[id]; return !!(c && c.alive !== false && c.terr.length); };
  var firstT = function (s, id) { var c = s.countries[id]; return c && c.terr.length ? c.terr[0] : null; };

  // ---------- Komşuları ayıran ton ----------
  // Rengi hemen hemen aynı olan komşu ülkelere çok hafif açık ya da koyu ton verilir; lejant değişmez.
  // col: { ülke: [r, g, b] (0–1) }, adj: { ülke: { komşu: 1 } }. Sıra yalnız sınırlara bağlıdır: renk değişince ton zıplamaz. SSCB ve ABD kendi renginde kalır.
  L.TONES = [0, 0.04, -0.04, 0.075, -0.07, 0.02];
  L.near = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.09; };
  L.shades = function (col, adj) {
    var cls = { SU: 0, USA: 0 }, out = {}, K = Object.keys(adj).sort();
    K.forEach(function (k) { if (cls[k] !== undefined) return; var used = {}, i = 0; Object.keys(adj[k]).forEach(function (n) { if (cls[n] !== undefined) used[cls[n]] = 1; }); while (used[i] && i < L.TONES.length - 1) i++; cls[k] = i; });
    K.forEach(function (k) { if (cls[k] && col[k] && Object.keys(adj[k]).some(function (n) { return col[n] && L.near(col[k], col[n]); })) out[k] = L.TONES[cls[k]]; }); return out;
  };
  L.tone = function (c, d) { return c.map(function (x) { return Math.max(0, Math.min(1, x + d)); }); };
  // Küçük ülke payı (0 büyük, 1 küçük; alan derece kare): kabartma küçük ülkelerde hafifler
  L.small = function (a) { return Math.max(0, Math.min(1, (160 - a) / 100)); };
  // Küçük adın büyütme katı: ekranda px boyundaki yazı 11 pikselin altındaysa en çok 1,3 kat büyür
  L.nameUp = function (px) { return px < 11 ? Math.min(1.3, 11 / px) : 1; };

  // ---------- İşaretler ----------
  // {t: toprak ya da cap: başkent, kind, title, ox, oy (küçük ekran kaydırması)}
  L.crisisWhere = function (s) {
    if (!s.crisis) return null; var c = s.crisis.cause || '', p = c.split('_');
    if (p[0] === 'berlin') return { cap: 'BERLIN' };
    if (p[0] === 'direct') { var w = s.wars.filter(function (x) { return x.id === p.slice(1).join('_'); })[0]; return w && w.terr[0] ? { t: w.terr[0].id } : null; }
    var t = firstT(s, p[1]); return t ? { t: t } : null;
  };
  L.moveText = function (s, m) { return CW.Land.name(s, m.id) + ': ' + CW.cname(s, m.from) + ' → ' + CW.cname(s, m.to) + ' (' + CW.dateStr(m.t) + ')'; };
  // V0.12: yedek haritada (SVG) bir noktanın yeri. Harita Natural Earth izdüşümüyle üretildi (tools/build-map.cjs); ölçek ve kayma, yeri bilinen iki başkentten çıkarılır.
  var ne = function (lon, lat) {
    var l = lon * Math.PI / 180, p = lat * Math.PI / 180, a = p * p, b = a * a;
    return [l * (0.8707 - 0.131979 * a + b * (-0.013791 + b * (0.003971 * a - 0.001529 * b))), -p * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 0.005916 * b)))];
  };
  L.flat = function (lon, lat) {
    var A = CW.MAPLL.cap.SU, B = CW.MAPLL.cap.USA, a = CW.MAPDATA.cap.SU, b = CW.MAPDATA.cap.USA, p = ne(A[0], A[1]), q = ne(B[0], B[1]), k = (a[0] - b[0]) / (p[0] - q[0]), r = ne(lon, lat);
    return [a[0] + (r[0] - p[0]) * k, a[1] + (r[1] - p[1]) * k];
  };
  // Toprağın ya da bölgenin yedek haritadaki yeri; bölge kendi yerinde durur, ülkenin ortasında değil
  L.flatAt = function (t) {
    var g = t && CW.Land.reg(t) && CW.GEO ? CW.GEO.m.filter(function (m) { return m[1] === t && m[2] !== null; })[0] : null; if (g) return L.flat(g[2], g[3]);
    t = t && CW.Land.terr(t); return t && CW.MAPIDX[t] ? CW.MAPIDX[t].c : null;
  };
  L.marks = function (s, mode) {
    var out = [], add = function (o, kind, title, ox, oy) { out.push({ t: o.t, cap: o.cap, kind: kind, title: title, ox: ox || 0, oy: oy || 0 }); };
    s.wars.forEach(function (w) { if (w.active && w.terr[0]) add({ t: w.terr[0].id }, 'war', w.name); });
    var cw = L.crisisWhere(s); if (cw) add(cw, 'crisis', s.crisis.name);
    CW.Land.recent(s).forEach(function (m) { add({ t: m.id }, 'land', L.moveText(s, m)); }); // V0.12: zorla el değiştiren parça, 24 ay
    // V0.10: blok içi kriz ve sonuçlanmamış kararlar (durum odası)
    if (CW.Stage) CW.Stage.room(s).filter(function (x) { return x.cid && (x.kind === 'bloc' || x.kind === 'chain'); }).slice(0, 8).forEach(function (x) { var t = firstT(s, x.cid); if (t) add({ t: t }, x.kind, x.title, 0, -8); });
    if (mode === 'military') Object.values(s.countries).forEach(function (c) { if (!c.alive || !c.terr.length) return; if (c.bases.indexOf('SU') >= 0) add({ t: c.terr[0] }, 'baseSU', '', 7, -6); if (c.bases.indexOf('USA') >= 0) add({ t: c.terr[0] }, 'baseUS', '', -7, -6); });
    if (mode === 'crisis') Object.keys(s.terr).forEach(function (t) { var md = CW.MAPIDX[t]; if (md && md.a >= 300 && CW.MapColor.crisisRisk(s, t) > 0.55) add({ t: t }, 'risk', '', 0, 9); });
    return out;
  };

  // ---------- Talep çerçevesi ----------
  // Talep normalde görünmez. Yalnız bugünkü sahip ile isteyen arasında oyunda süren bir savaş ya da kriz varsa işaretlenir.
  L.inConflict = function (s, a, b) {
    var side = function (w, x, y) { return w.a.indexOf(x) >= 0 && w.b.indexOf(y) >= 0; };
    if (s.wars.some(function (w) { return w.active && (side(w, a, b) || side(w, b, a)); })) return true;
    var C = s.blocs && s.blocs.cur; if (C && C.b && ((C.cid === a && C.b === b) || (C.cid === b && C.b === a))) return true; // blok içi anlaşmazlık
    if (s.crisis) { var p = (s.crisis.cause || '').split('_'); if (p[0] !== 'direct' && p[0] !== 'berlin' && ((a === 'SU' && b === p[1]) || (b === 'SU' && a === p[1]))) return true; } // uluslararası krizin bir tarafı her zaman SSCB'dir
    return false;
  };
  L.claims = function (s) { return (CW.REGIONS || []).filter(function (r) { var o = CW.Land.owner(s, r.id); return r.tur === 'talep' && r.ok && r.kid && o && o !== r.kid && !CW.Land.colony(s, r.id) && !(CW.Land.at(s, r.id) || {}).kol && live(s, r.kid) && L.inConflict(s, o, r.kid); }).map(function (r) { return r.id; }); };

  // ---------- İşgal ----------
  // İşgal altındaki parçalar: { t: toprak, r: bölge }. Kaynağı toprak kaydıdır (CW.Land); V0.11.4 öncesinden kalan işgalde sahip değişmemiştir, bölge kodu işgal kaydındadır.
  L.occ = function (s) {
    var out = { t: {}, r: {} };
    CW.Land.list(s).forEach(function (e) { if (e.st === 'isgal') out[CW.Land.reg(e.id) ? 'r' : 't'][e.id] = e.e; });
    (s.occ || []).forEach(function (o) { if (o.done) return; if (o.terr) { if (s.terr[o.terr] === o.by && !CW.Land.at(s, o.terr)) out.t[o.terr] = o; return; } if (o.old) (o.r || []).forEach(function (id) { if (CW.Land.owner(s, id) === o.from) out.r[id] = o; }); });
    return out;
  };

  // ---------- Ekonomi haritası ----------
  var FLOW = { trade: 1, clearing: 1, credit: 1 };
  // Hat yalnız yürürlükteki anlaşmanın işleyen (live), bozulmamış maddesinden doğar ve maddenin from/to uçları arasındadır.
  // Aynı ülke çifti, yön ve sıra ne olursa olsun tek hattır. c: 0 bizim, 1 ABD'nin, 2 üçüncü ülkelerin; w: önem (madde düzeyi × karşı ülkenin ekonomisi)
  var gdp = function (s, id) { return Math.max(1, +(id === 'SU' ? s.econ.gdp : id === 'USA' ? s.us.gdp : (s.countries[id] || {}).gdp) || 1); };
  L.flows = function (s) {
    var P = {}, out = [], n = [0, 0, 0];
    (s.treaties || []).forEach(function (t) {
      if (t.status !== 'active') return;
      (t.clauses || []).forEach(function (c) {
        if (!FLOW[c.type] || !c.live || c.broken || !c.from || !c.to || c.from === c.to || !live(s, c.from) || !live(s, c.to)) return;
        var p = [c.from, c.to].sort(), h = p.indexOf('SU') >= 0 ? 'SU' : p.indexOf('USA') >= 0 ? 'USA' : p[0], k = p.join('|'), f = P[k] = P[k] || { a: h, b: p[0] === h ? p[1] : p[0], c: h === 'SU' ? 0 : h === 'USA' ? 1 : 2, k: k, lv: {} };
        f.lv[c.type] = Math.max(f.lv[c.type] || 0, +c.lvl || 1);
      });
    });
    Object.keys(P).forEach(function (k) { var f = P[k], l = 0; Object.keys(f.lv).forEach(function (t) { l += f.lv[t]; }); f.w = l * Math.sqrt(gdp(s, f.b)); out.push(f); });
    out.sort(function (a, b) { return b.w - a.w || (a.k < b.k ? -1 : 1); });
    // SSCB ve ABD hatları sırayla dizilir: zengin Batı ekonomileri Moskova'nın hatlarını listeden itmesin
    out.forEach(function (f) { f.r = n[f.c]++; });
    return out.sort(function (a, b) { return (a.c === 2) - (b.c === 2) || a.r - b.r || a.c - b.c; });
  };
  // Haritada çizilecek hatlar: ülke seçiliyse onun hepsi, değilse yalnız SSCB ve ABD'ninkiler (önem sırasıyla)
  L.flowsFor = function (s, id) { return L.flows(s).filter(function (f) { return id ? f.a === id || f.b === id : f.c < 2; }); };
  // Seçim yokken yakınlığa (k, 1 = bütün dünya) göre en çok kaç hat
  L.FLOW0 = 12;
  L.flowCap = function (k) { return k <= 1.5 ? L.FLOW0 : Math.round(L.FLOW0 * Math.pow(k / 1.5, 1.5)); };
  L.sites = function (s) { var y = CW.year(s.t); return (CW.PRODUCTION || []).filter(function (p) { return p.ok && p.yil <= y; }).concat(CW.Grand ? CW.Grand.places(s).map(function (g) { return { k: 'is', n: g.name + ', ' + g.n + '/' + g.all + ' aşama bitti', terr: g.at, lon: CW.Grand.AT[g.k][0], lat: CW.Grand.AT[g.k][1], ok: true, buyuk: true }; }) : []); };
  L.sitesText = function (s, t) { return L.sites(s).filter(function (p) { return p.terr === t; }).map(function (p) { return p.n + ' (' + L.RES[p.k][0].toLocaleLowerCase('tr') + ')'; }).join(', '); };

  // ---------- Bölge satırı ----------
  // Sahibi olağandan farklı parçanın yönetimi, aşaması ve bütünleşmenin gidişi
  L.ownLine = function (s, id) {
    var La = CW.Land, e = La.at(s, id), r = La.reg(id); if (!e) return ''; var o = La.owner(s, id), nm = CW.cname(s, o), at = r ? CW.cname(s, s.terr[r.t]) : '';
    if (e.kol) return 'Yöneten: ' + (r && r.s53 ? r.s53 : nm) + '.'; if (e.st === 'butun') return 'Yöneten: ' + nm + '.';
    var n = La.eta(s, id), v = La.speed(s, id), low = v.parts.slice().sort(function (a, b) { return a[1] - b[1]; })[0], y = n === Infinity ? 'İlerlemiyor; başlıca engel: ' + low[0].toLocaleLowerCase('tr') + '.' : (e.st === 'isgal' ? 'İlhaka' : 'Bütünleşmeye') + ' yaklaşık ' + (n >= 24 ? CW.fmt(n / 12) + ' yıl' : CW.fmt(n) + ' ay') + '.';
    return nm + ' yönetiminde, ' + La.ST[e.st] + (e.riza ? '; anlaşmayla geçti' : e.asil && e.asil !== o ? '; ' + (at && s.countries[e.asil] && s.countries[e.asil].alive ? CW.cname(s, e.asil) + ' geri istiyor' : 'eski sahibi ' + CW.cname(s, e.asil)) : '') + '. ' + y;
  };
  L.regionLine = function (s, id) {
    var r = region(id); if (!r || !r.ok) return null; var o = CW.Land.owner(s, id), own = L.ownLine(s, id), kim = r.kid && s.countries[r.kid], out = [];
    var when = !r.bas || CW.year(s.t) >= r.bas || (r.kid && L.inConflict(s, o, r.kid)); // talep ya da ilgi o yıl başlamadıysa yazılmaz
    if (r.kad || r.k) out.push('Kaynağı: ' + (r.kad || L.RES[r.k][0]).toLocaleLowerCase('tr') + '.');
    if (r.tur === 'talep' && when && kim && live(s, r.kid) && r.kid !== o) out.push((r.kid === 'SU' ? 'SSCB' : CW.UI && CW.UI.shortName ? CW.UI.shortName(s, r.kid) : CW.cname(s, r.kid)) + ' bu bölgeyi istiyor.');
    else if (r.tur === 'ilgi' && when && r.kid !== o) out.push(r.kim + ' için stratejik önemi var; toprak talebi değil.');
    else if (r.tur === 'eski' && r.kid !== o) out.push(r.kim + ' ile eski bağı var; bugün talep yok.');
    else if (r.tur === 'ayrilik') out.push('İç gerilime ve ayrılıkçılığa açık bir bölge.');
    if (own) out.unshift(own);
    return { ad: r.ad, txt: out.join(' ') || 'Öne çıkan kaynağı ya da talebi yok.' };
  };
})();
// ---------- İki çizicinin ortak tanımları ----------
(function () {
  'use strict';
  var L = CW.MapLogic, circ = function (r) { return 'M' + -r + ',0A' + r + ',' + r + ' 0 1,1 ' + r + ',0A' + r + ',' + r + ' 0 1,1 ' + -r + ',0Z'; };
  var STAR = 'M0,-7L2,-2.2L7,-2.2L3,1L4.5,6L0,3L-4.5,6L-3,1L-7,-2.2L-2,-2.2Z';
  // İşaret biçimleri: [yol, dolgu, çizgi, kalınlık]
  L.SHAPE = {
    war: [[circ(8), '#7A1218', '#F4F1EE', 1.4], ['M-4,-4L4,4M4,-4L-4,4', null, '#FFFFFF', 1.8]],
    crisis: [['M0,-11L10,7L-10,7Z', '#F4F1EE', '#8E1F1F', 1.8], ['M0,-4V2M0,4.2V4.8', null, '#8E1F1F', 2]],
    bloc: [[circ(7), '#A32930', '#F4F1EE', 1.3], ['M0,-3.6V1M0,3.2V3.6', null, '#FFFFFF', 1.9]],
    chain: [[circ(3.6), '#F4F1EE', '#7A1218', 1.6]],
    risk: [['M0,-6L6,4L-6,4Z', '#8E1F1F', '#F4F1EE', 1]],
    land: [[circ(7.5), '#34517A', '#ECE7E1', 1.3], ['M-4,-2H4M1.8,-4.2L4,-2L1.8,.2M4,2.4H-4M-1.8,.2L-4,2.4L-1.8,4.6', null, '#ECE7E1', 1.4]], // V0.12: mavi zemin (blue), kemik rengi (bone) karşılıklı iki ok
    baseSU: [[STAR, '#A32930', '#F4F1EE', 1]],
    baseUS: [[STAR, '#405D85', '#F4F1EE', 1]]
  };
  // Başkentler: yakınlık katsayısına (k, 1 = tüm dünya) göre görünenler
  L.caps = function (s, k) {
    return Object.keys(CW.MAPLL.cap).map(function (id) {
      var p = CW.MAPLL.cap[id], show, name = p[2], c = s.countries[id];
      if (id === 'SU') show = true;
      else if (id === 'BERLIN') { show = k >= 2.2; name = 'Berlin (dört güç)'; }
      else if (id === 'VNN') show = s.countries.DRV && s.countries.DRV.alive && s.terr.VNN === 'DRV' && k >= 1.6;
      else if (id === 'VNS' || id === 'DDR') show = false;
      else show = c && c.alive && k >= 1.6;
      return show ? { id: id, lon: p[0], lat: p[1], name: name, sq: id === 'BERLIN', flag: k >= 2.4 && id !== 'BERLIN' && !!c, label: k >= 2.4 || (id === 'SU' && k >= 1.3) } : null;
    }).concat(k < 2.4 ? [] : Object.keys(CW.NAMES).map(function (id) { // V0.12: adı değişen yeni devletlerin başkentleri
      var q = CW.Names.capital(s, id); return q ? { id: id, lon: q.lon, lat: q.lat, name: q.name, flag: true, label: true } : null;
    })).filter(Boolean);
  };
  // Savaş bölgeleri: kontrol oranı (ctrl) kadar alan A tarafının yönünden boyanır; cephe bu sınırdır, uydurulmuş çizgi değildir.
  // from/to: tarafların en büyük toprağı (yön için); from yoksa A kuzeyden ilerler.
  L.big = function (s, id) { if (id === 'SU') return 'R_MOS'; var c = s.countries[id], best = null; if (!c) return null; c.terr.forEach(function (t) { var md = CW.MAPIDX[t]; if (md && (!best || md.a > CW.MAPIDX[best].a)) best = t; }); return best || CW.Land.pieces(s, id)[0] || null; };
  L.zones = function (s) {
    var out = [], MC = CW.MapColor;
    s.wars.forEach(function (w) {
      if (!w.active) return; var ca = null, cb = null, i, a0 = s.countries[w.a[0]];
      for (i = 0; i < w.a.length && !ca; i++) ca = L.big(s, w.a[i]);
      for (i = 0; i < w.b.length && !cb; i++) cb = L.big(s, w.b[i]);
      var col = a0 && a0.terr.length ? MC.influence(s, a0.terr[0]) : MC.bloc(s, w.a[0]) === 'none' ? '#B4524A' : MC.C[MC.bloc(s, w.a[0])] || '#B4524A';
      w.terr.forEach(function (t) { out.push({ w: w, t: t.id, ctrl: CW.clamp(t.ctrl, 0, 1), from: ca, to: cb && cb !== ca ? cb : t.id, col: col, trend: CW.Map.ctrlTrend(w.id + t.id, t.ctrl, s.t) }); });
    });
    return out;
  };
})();
