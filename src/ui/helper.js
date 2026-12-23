// V0.8 arayüz yardımcıları: ayın öncelikleri, gösterge eğilimi ve "neden?" penceresi, tarihle karşılaştırma,
// eğilim grafikleri, "bu ay ne değişti", karar seçeneklerinin beklenen sonucu ve bakan görüşleri, risk haritası,
// otomatik ilerleme durma kuralları, haber filtresi ve gruplama, ilk yıl rehberi, kavramlar sözlüğü.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, P = U.P, E = CW.esc, A = CW.Advisor, kpi = U.kpi, btn = U.btn;
  var $ = function (id) { return document.getElementById(id); };
  var SEV = ['', 'Dikkat', 'Ciddi', 'Kritik'] /* V0.8.4: erken uyarı düzeyleriyle aynı adlar */, SEVC = ['good', '', 'warn', 'bad'];

  // ---------- 1. Ayın öncelikleri ----------
  U.prioBlock = function (s) {
    var L = A.priorities(s, 5);
    var h = '<h3>Ayın öncelikleri</h3>';
    L.forEach(function (p) {
      h += '<div class="card prio ' + SEVC[p.sev] + '"><div class="row"><b>' + E(p.title) + '</b><span class="sp"></span>' + (p.sev ? '<span class="pill">' + SEV[p.sev] + '</span>' : '') + (p.link ? btn('Git', 'goLink', { v: p.link }, null, 'sm sec') : '') + '</div>' +
        '<div class="small muted">' + E(p.cause) + '</div>' + (p.steps.length ? '<div class="small">Olası adımlar: ' + p.steps.map(E).join(' · ') + '</div>' : '') + '</div>';
    });
    return h;
  };
  H.goLink = function (el) { U.goLink(el.dataset.v); };

  // ---------- 2. "Neden?" penceresi ----------
  U.whyPop = function (key, el) {
    var s = U.s, B = A.breakdown(s, key), pop = $('whypop');
    if (!pop) { pop = document.createElement('div'); pop.id = 'whypop'; document.body.appendChild(pop); }
    var tr = B.trend, trTxt = Math.abs(tr) < 0.05 ? 'son 3 ayda değişmedi' : 'son 3 ayda ' + (tr > 0 ? 'arttı' : 'azaldı') + ' (' + CW.sgn(key === 'gr' ? tr * 100 : tr, 1) + (key === 'gr' ? ' puan' : '') + ')';
    pop.innerHTML = '<div class="row"><b>' + E(B.title) + ': neden bu değer?</b><span class="sp"></span><button class="x sm" data-a="whyClose" title="Kapat">' + CW.ICON('close', 12) + '</button></div>' +
      '<div class="small muted">' + trTxt + '</div><table class="small">' + B.rows.map(function (r) { return '<tr><td>' + E(r[0]) + '</td><td class="r ' + r[2] + '">' + E(r[1]) + '</td></tr>'; }).join('') + '</table>' +
      (B.note ? '<div class="small muted">' + E(B.note) + '</div>' : '') + '<div class="row" style="margin-top:6px"><span class="sp"></span>' + btn('Ekrana git', 'whyGo', { v: B.link }, null, 'sm') + '</div>';
    var r = el.getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(window.innerWidth - 330, r.left)) + 'px'; pop.style.top = (r.bottom + 4) + 'px'; pop.hidden = false;
  };
  H.why = function (el) { var p = $('whypop'); if (p && !p.hidden && p.dataset.k === el.dataset.k) { p.hidden = true; return; } U.whyPop(el.dataset.k, el); $('whypop').dataset.k = el.dataset.k; };
  H.whyClose = function () { var p = $('whypop'); if (p) p.hidden = true; };
  H.whyGo = function (el) { H.whyClose(); U.stack = []; U.open(el.dataset.v); };
  document.addEventListener('click', function (e) { var p = $('whypop'); if (p && !p.hidden && !e.target.closest('#whypop') && !e.target.closest('[data-a=why]')) p.hidden = true; }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') H.whyClose(); });
  // Üst çubuk: 3 aylık eğilim ve tıklayınca döküm
  U.hook('top', function () {
    var s = U.s; if (!s) return;
    var keys = ['bal', 'res', 'gr', 'sat', 'ps', 'ctl', 'cap', 'ten', 'soft'], inv = { ten: true };
    var cells = document.querySelectorAll('#res .rc');
    cells.forEach(function (c, i) {
      var k = keys[i]; if (!k) return;
      c.dataset.a = 'why'; c.dataset.k = k; c.title = (c.title || '') + ' — tıklayın: neden bu değer?';
      var d = c.querySelector('.d'); if (d) d.remove();
      if (k === 'bal' || k === 'cap') return;
      var tr = A.trend(s, k), th = k === 'gr' ? 0.001 : k === 'res' ? 20 : 0.5;
      if (Math.abs(tr) < th) return;
      var good = inv[k] ? tr < 0 : tr > 0, sp = document.createElement('span'); sp.className = 'd ' + (good ? 'up' : 'dn'); sp.textContent = tr > 0 ? '▲' : '▼'; sp.title = 'Son 3 ay: ' + CW.sgn(k === 'gr' ? tr * 100 : tr, 1);
      var v = c.querySelector('.v'); (v || c).appendChild(sp);
    });
  });

  // ---------- 3. Tarihle karşılaştırma ----------
  U.histBlock = function (s) {
    var Hh = A.history(s);
    var fmt = function (v, f) { return f === 'pct' ? CW.pct(v) : CW.fmt(v, f); };
    var h = '<h3>Tarihle karşılaştırma</h3><table class="small"><tr><th></th><th class="r">Sizin SSCB</th><th class="r">Gerçek tarih' + (Hh.after ? ' (1989)' : ' (' + Hh.year + ')') + '</th></tr>';
    Hh.rows.forEach(function (r) { h += '<tr><td>' + E(r.label) + '</td><td class="r ' + (r.better === null ? '' : r.better ? 'pos' : 'neg') + '">' + fmt(r.you, r.fmt) + '</td><td class="r">' + fmt(r.real, r.fmt) + '</td></tr>'; });
    h += '</table>';
    if (Hh.event) h += '<div class="small"><span class="muted">Gerçekte ' + Hh.year + ':</span> ' + E(Hh.event) + '</div>';
    h += '<div class="muted small">Gerçek değerler yaklaşıktır (Maddison, sayımlar, CIA tahminleri). ' + (Hh.after ? 'Gerçek Sovyetler Birliği 1991\'de dağıldı; karşılaştırma 1989 değerleriyle yapılır.' : 'Yeşil: tarihten iyi; kırmızı: tarihten kötü.') + '</div>';
    return h;
  };

  // ---------- 7. Eğilim grafikleri ----------
  var spark = function (s, get, label, fmt) {
    var a = s.stats.slice(-120).map(get).filter(function (v) { return v !== null && !isNaN(v); }); if (a.length < 2) return '';
    var mn = Math.min.apply(null, a), mx = Math.max.apply(null, a), rg = mx - mn || 1;
    var pts = a.map(function (v, i) { return (i / (a.length - 1) * 300).toFixed(1) + ',' + (40 - (v - mn) / rg * 36).toFixed(1); }).join(' ');
    return '<div class="trend"><div class="small"><b>' + label + '</b> <span class="muted">' + fmt(a[a.length - 1]) + ' (aralık ' + fmt(mn) + ' – ' + fmt(mx) + ')</span></div><svg class="spark" viewBox="0 0 300 44" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="#9e1b1b" stroke-width="1.6"/></svg></div>';
  };
  U.trendBlock = function (s) {
    var n = Math.min(120, s.stats.length);
    var f1 = function (v) { return CW.fmt(v, 1); }, f0 = function (v) { return CW.fmt(v); };
    return '<h3>Eğilimler (son ' + (n >= 12 ? CW.fmt(n / 12, 0) + ' yıl' : n + ' ay') + ')</h3><div class="grid2">' +
      spark(s, function (x) { return x.gr * 100; }, 'Büyüme %', f1) + spark(s, function (x) { return x.sat; }, 'Memnuniyet', f0) +
      spark(s, function (x) { return x.ugdp ? x.gdp * 3.8 / x.ugdp : null; }, 'SSCB/ABD ekonomi', function (v) { return CW.fmt(v, 2); }) + spark(s, function (x) { return x.res; }, 'Döviz (mn $)', f0) +
      spark(s, function (x) { return x.ps; }, 'Parti desteği', f0) + spark(s, function (x) { return x.ten; }, 'Gerilim', f0) +
      spark(s, function (x) { return x.soft; }, 'Çekicilik', f0) + spark(s, function (x) { return x.ls; }, 'Yaşam standardı', function (v) { return CW.fmt(v, 2); }) + '</div>';
  };

  // ---------- 10. İlk yıl rehberi ----------
  U.guideBlock = function (s) {
    var G = A.guideInit(s); if (!G.on) return '';
    var L = A.guideState(s), n = L.filter(function (x) { return x.done; }).length;
    if (n === L.length) { G.on = false; return '<div class="card good small">İlk yıl rehberi tamamlandı. Kavramlar sözlüğü Dosyalar ekranında.</div>'; }
    var h = '<h3>İlk yıl rehberi (' + n + '/' + L.length + ')</h3><div class="card">' + (U.manual ? '<div class="small" style="margin-bottom:4px">Oyunun genel işleyişi için: <button class="btn sm sec" data-a="manual">Oyun kılavuzu</button></div>' : '');
    L.forEach(function (g) { h += '<div class="topic"><span class="tt' + (g.done ? ' muted' : '') + '"><b>' + (g.done ? 'Tamam — ' : '') + E(g.t) + '</b><br><span class="muted small">' + E(g.d) + '</span></span>' + (g.done ? '' : btn('Aç', 'goLink', { v: g.link }, null, 'sm sec')) + '</div>'; });
    h += '<div class="row" style="margin-top:4px"><span class="sp"></span>' + btn('Rehberi kapat', 'guideOff', {}, null, 'sm sec') + '</div></div>';
    return h;
  };
  H.guideOff = function () { A.guideInit(U.s).on = false; U.render(); };
  H.guideOn = function () { A.guideInit(U.s).on = true; U.toast('Rehber Genel bakışta', 'good'); U.render(); };
  U.hook('open', function (id) { if (U.s) A.guideSeen(U.s, id); });

  // Genel bakış düzeni (rehber, öncelikler, açılır bölümler) V0.8.3'ten beri doğrudan panels.js P.overview içinde.

  // ---------- 6. Bu ay ne değişti (aylık değerlendirme kartı) ----------
  U.hook('review', function () {
    var s = U.s, R = s.review, el = $('review'); if (!R || !el || el.hidden) return;
    var rs = el.querySelector('.rs'); if (!rs) return;
    var add = '';
    if (R.changes && R.changes.length) add += '<h4>Bu ay ne değişti</h4><ul>' + R.changes.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>';
    var pr = A.priorities(s, 3).filter(function (p) { return p.sev >= 2; });
    if (pr.length) add += '<h4>Öncelikler</h4><ul>' + pr.map(function (p) { return '<li>' + E(p.title) + '</li>'; }).join('') + '</ul>';
    rs.insertAdjacentHTML('afterbegin', add);
  });

  // ---------- 4. Karar dosyası: seçeneklerin beklenen sonucu ----------
  var pvCache = {};
  U.hook('decision', function (id) {
    var s = U.s, d = s.decisions.filter(function (x) { return x.id === id; })[0]; if (!d || d.kind !== 'event') return;
    var key = id + ':' + s.t + ':' + s.day + ':' + JSON.stringify((d.ctx || {}).pick || ''), pv = pvCache[key];
    if (!pv) { try { pv = A.preview(s, id); } catch (err) { pv = null; } pvCache = {}; pvCache[key] = pv; }
    if (!pv) return;
    document.querySelectorAll('#modal .opt[data-id="' + id + '"]').forEach(function (b) {
      var p = pv[+b.dataset.v]; if (!p) return;
      var html = '<div class="pv">' + (p.lines.length ? p.lines.map(function (l) { return '<span class="' + l.c + '">' + E(l.t) + '</span>'; }).join(' · ') : '<span class="muted">Anlık sayısal etkisi yok; sonuçları zamanla ortaya çıkar.</span>');
      if (p.pro.length || p.con.length) html += '<br><span class="muted">Hizipler:</span> ' + (p.pro.length ? '<span class="pos">memnun ' + E(p.pro.join(', ')) + '</span>' : '') + (p.pro.length && p.con.length ? ' · ' : '') + (p.con.length ? '<span class="neg">rahatsız ' + E(p.con.join(', ')) + '</span>' : '');
      var mp = p.mins.filter(function (m) { return m.v > 0; }), mc = p.mins.filter(function (m) { return m.v < 0; });
      if (mp.length || mc.length) html += '<br><span class="muted">Bakanlar:</span> ' + (mp.length ? '<span class="pos">destekliyor ' + mp.map(function (m) { return E(m.name + ' (' + m.title + ')'); }).join(', ') + '</span>' : '') + (mp.length && mc.length ? ' · ' : '') + (mc.length ? '<span class="neg">karşı ' + mc.map(function (m) { return E(m.name + ' (' + m.title + ')'); }).join(', ') + '</span>' : '');
      if (p.random) html += '<br><span class="muted">Sonuç şansa bağlı: üç olası sonucun aralığı gösteriliyor.</span>';
      html += '</div>';
      b.insertAdjacentHTML('afterend', html);
    });
    var body = document.querySelector('#modal .body'); if (body && !body.querySelector('.pvnote')) body.insertAdjacentHTML('beforeend', '<div class="muted small pvnote">Beklenen sonuçlar kararın anlık etkisidir (durumun kopyası üzerinde denenir). Gecikmeli etkiler — hizip tepkisi, güvenin zamanla değişmesi — sonraki aylarda görülür.</div>');
  });

  // ---------- 5. Risk haritası ----------
  var Mp = CW.Map, MC = CW.MapColor;
  Mp.MODES.risk = 'Riskler'; Mp.riskMetric = Mp.riskMetric || 'coup';
  MC.risk = function (s, tid) {
    var owner = s.terr[tid], m = Mp.riskMetric;
    if (owner === 'SU') { if (m !== 'secession') return '#C9B7A6'; var r = MC.repOf(s, tid); if (!r || /^R_/.test(r.id)) return '#D2CBBB'; return MC.scale3 ? MC.scale3('#E7DFCB', '#D9A05B', '#8E1F1F', A.secRisk(r)) : '#ccc'; }
    if (m === 'secession') return '#D8D2C4';
    var v = A.risk(s, owner, m); if (v === null || v === undefined) return '#D8D2C4';
    return MC.scale3('#E7DFCB', '#D9A05B', '#8E1F1F', v);
  };
  U.hook('legend', function () {
    if (Mp.mode !== 'risk') return;
    var el = $('legend');
    el.insertAdjacentHTML('beforeend', '<div class="row">' + Object.keys(A.RISK).map(function (k) { return '<button class="btn sm ' + (Mp.riskMetric === k ? '' : 'sec') + '" data-a="riskMetric" data-v="' + k + '">' + A.RISK[k].replace(/ riski$/, '') + '</button>'; }).join('') + '</div>' +
      '<div class="grad" style="background:linear-gradient(90deg,#E7DFCB,#D9A05B,#8E1F1F)"></div><div class="row small"><span>Düşük</span><span class="sp"></span><span>Yüksek</span></div>' +
      '<div class="muted small">' + { coup: 'İstikrarsızlık, yıkıcı faaliyet ve savaştan gelen darbe ve devrim riski.', sat: 'Uydu ülkelerde halk havasının düşüklüğü (36 altında kriz çıkabilir).', secession: 'Sovyet cumhuriyetlerinde ulusal hareket ve güven düşüklüğü.', us: 'ABD\'nin gizli operasyon ya da müdahale ihtimali: Moskova\'ya yakın ve istikrarsız ülkeler.' }[Mp.riskMetric] + ' Gri: bu ölçü uygulanmaz.</div>');
  });
  H.riskMetric = function (el) { Mp.riskMetric = el.dataset.v; Mp.recolor(); };
  U.hook('mapInfo', function (h, tid) {
    var s = U.s; if (!s || Mp.mode !== 'risk') return h;
    var owner = s.terr[tid], v;
    if (owner === 'SU') { var r = MC.repOf(s, tid); v = r && !/^R_/.test(r.id) ? A.secRisk(r) : null; } else v = Mp.riskMetric === 'secession' ? null : A.risk(s, owner, Mp.riskMetric);
    return h + '<br><span class="tl">' + A.RISK[Mp.riskMetric] + '</span> ' + (v === null || v === undefined ? 'uygulanmaz' : '%' + CW.fmt(v * 100));
  });

  // ---------- 8. Otomatik ilerlemede durma kuralları ----------
  U.stops = (function () { var o = {}; Object.keys(A.STOPS).forEach(function (k) { o[k] = A.STOPS[k].def; }); try { var j = JSON.parse(localStorage.getItem('sogukSavas.stops') || 'null'); if (j) Object.keys(j).forEach(function (k) { if (k in o) o[k] = !!j[k]; }); } catch (e) { } return o; })();
  U.hook('preAdvance', function (ctx) { var s = U.s; ctx.s = s; ctx.mark = U.auto && s ? A.stopMark(s) : null; });
  U.hook('postAdvance', function (ctx) {
    var s = ctx.s, mark = ctx.mark;
    if (mark && U.auto && U.s === s && s.phase === 'play') { var why = A.stopCheck(s, mark, U.stops); if (why) { U.stopAuto(); U.toast('Otomatik ilerleme durdu: ' + why, 'bad'); } }
  });
  H.stopRule = function (el) { U.stops[el.dataset.k] = el.checked; try { localStorage.setItem('sogukSavas.stops', JSON.stringify(U.stops)); } catch (e) { } U.toast('Durma kuralı ' + (el.checked ? 'açıldı' : 'kapatıldı'), 'good'); };
  U.stopsBlock = function () {
    return '<h3>Otomatik ilerleme: durma kuralları</h3><div class="small muted">Kritik dosyalarda otomatik ilerleme her zaman durur. Ek olarak:</div>' + Object.keys(A.STOPS).map(function (k) { return '<div><label class="small"><input type="checkbox" data-c="stopRule" data-k="' + k + '"' + (U.stops[k] ? ' checked' : '') + '> ' + E(A.STOPS[k].name) + '</label></div>'; }).join('');
  };
  // Durma kuralları Kayıt ve ayarlar ekranında (panels.js P.save U.stopsBlock'u çağırır).

  // ---------- 9. Haber filtresi ve gruplama ----------
  U.newsF = 'all';
  U.groupNews = function (list) {
    var out = [], byKey = {};
    list.forEach(function (n) {
      var m = /^Sovyet–(.+?) ((?:Kapsamlı |Ticaret |Kültür )?Anlaşması) imzalandı$/.exec(n.text);
      var key = m ? 'tr|' + CW.monthOf(n.t) + '|' + n.t : 'tx|' + n.t + '|' + n.text;
      if (byKey[key]) { byKey[key].n++; if (m) byKey[key].names.push(m[1]); return; }
      var g = { t: n.t, text: n.text, imp: n.imp, persp: n.persp, n: 1, names: m ? [m[1]] : [], treaty: !!m };
      byKey[key] = g; out.push(g);
    });
    out.forEach(function (g) { if (g.treaty && g.n > 1) { g.text = g.n + ' anlaşma imzalandı: ' + g.names.join(', '); g.persp = null; } else if (!g.treaty && g.n > 1) g.text += ' (' + g.n + ' kez)'; });
    return out;
  };
  // Haber filtresi ve gruplama panels.js P.news içinde; alt şerit de U.groupNews'i doğrudan kullanır.
  H.newsF = function (el) { U.newsF = el.dataset.v; U.render(); };

  // ---------- 11. Kavramlar sözlüğü ----------
  U.glossBlock = function () {
    var h = '<p class="small muted">Oyuna özgü kavramlar. Ekranlarda noktalı altı çizili başlıkların üzerine gelince de bu açıklamalar görünür.</p>';
    A.GLOSS.slice().sort(function (x, y) { return x[0].localeCompare(y[0], 'tr'); }).forEach(function (g) { h += '<div class="card small"><b>' + E(g[0]) + '</b><br>' + E(g[1]) + '</div>'; });
    return h;
  };
  var GL = null;
  U.gloss = function (root) {
    if (!root) return; if (!GL) GL = A.GLOSS.map(function (g) { return [g[0].toLocaleLowerCase('tr'), g[1]]; });
    root.querySelectorAll('.kpi .l, h3, label.f, .rc .t').forEach(function (el) {
      if (el.dataset.gl) return; var tx = el.textContent.toLocaleLowerCase('tr');
      if (el.closest('[title]')) return;
      for (var i = 0; i < GL.length; i++) if (tx.indexOf(GL[i][0]) >= 0) { el.dataset.gl = '1'; el.classList.add('gl'); el.title = GL[i][1]; break; }
    });
  };
  U.hook('render', function () { U.gloss($('pbody')); });
  U.hook('side', function () { U.gloss($('sbody')); });
})();
