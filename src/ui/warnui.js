// V0.8.4: Erken Uyarı ve Danışmanlık Sistemi arayüzü (Dosyalar → Erken uyarı). Simülasyon: sim/warn.js.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, btn = U.btn, W = CW.Warn;
  U.warnOpen = {}; U.warnF = 'active'; U.warnImp = {};
  var BC = ['', 'b1', 'b2', 'b3'];
  var FILTERS = [['active', 'Etkin'], ['follow', 'Takip edilen'], ['snooze', 'Ertelenen'], ['arch', 'Arşiv'], ['resolved', 'Çözülen']];
  var list = function (s, f) {
    var all = Object.values(W.ensure(s).list);
    var L = f === 'follow' ? all.filter(function (e) { return e.follow && e.st !== 'resolved'; }) : all.filter(function (e) { return e.st === f; });
    return L.sort(f === 'resolved' ? function (a, b) { return b.resolvedT - a.resolvedT; } : function (a, b) { return (a.kind === 'opp') - (b.kind === 'opp') || (b.band - a.band) || (b.r - a.r); });
  };
  var pct = function (v) { return '%' + CW.fmt(v * 100); };
  var minLine = function (s, e) {
    var h = e.min && s.chars[e.min]; if (!h) return '<div class="small muted">Kurumun başında kimse yok.</div>';
    var sk = h.sk ? h.sk[{ economy: 'eco', foreign: 'dip', defense: 'mil', security: 'sec', science: 'sci', party: 'adm' }[e.inst]] : null;
    return '<div class="wmin">' + (CW.Portrait ? '<span class="pframe">' + CW.Portrait.char(s, h, 30, 36) + '</span>' : '') + '<div class="small"><b>' + E(h.name) + '</b> · ' + E(W.instName(s, e.inst)) + '<br><span class="muted">Uzmanlık ' + (sk || '?') + '/10 (tahmin güvenini etkiler) · sadakat ' + CW.fmt(h.loyal || 0) + (h.loyal < 35 ? ' (düşük: önerileri hizbinin çizgisine kayar)' : '') + ' · ' + E((CW.DATA.factions[h.faction] || {}).name || '') + '</span></div></div>';
  };
  var viewsTxt = function (s, rec) {
    var V = W.views(s, rec); if (!V.length) return '';
    var pro = V.filter(function (v) { return v.v > 0; }), con = V.filter(function (v) { return v.v < 0; });
    var nm = function (v) { return E(v.name + ' (' + v.title + ')'); };
    return '<div class="small">' + (pro.length ? '<span class="pos">Destekliyor: ' + pro.map(nm).join(', ') + '</span>' : '') + (pro.length && con.length ? ' · ' : '') + (con.length ? '<span class="neg">Karşı: ' + con.map(nm).join(', ') + '</span>' : '') + '</div>';
  };
  U.warnCard = function (s, e) {
    var open = !!U.warnOpen[e.k], res = e.st === 'resolved';
    var tag = res ? 'Çözüldü' : e.kind === 'opp' ? 'Fırsat' : W.BANDS[e.band];
    var h = '<div class="card wcard ' + (res ? 'wres' : e.kind === 'opp' ? 'wopp' : BC[e.band]) + '" id="wc_' + E(e.k.replace(/:/g, '_')) + '">';
    h += '<div class="row wh" data-a="warnTog" data-k="' + E(e.k) + '"><span class="pill wtag">' + tag + '</span><b>' + E(e.title) + '</b><span class="sp"></span><span class="small muted">' + (e.dept.toLocaleLowerCase('tr').indexOf((W.DOMS[e.dom] || '').toLocaleLowerCase('tr')) >= 0 ? '' : E(W.DOMS[e.dom] || '') + ' · ') + E(e.dept) + (open ? ' ▴' : ' ▾') + '</span></div>';
    if (!res && e.calming) h += '<div class="small pos">Durum düzeliyor: kurum eşiğin ufukta aşılmayacağını değerlendiriyor; üç ay böyle kalırsa dosya kapanır.</div>';
    else if (!res) h += '<div class="small">Tahmini süre: <b>' + E(W.etaTxt(e.eta)) + '</b> · Risk: <b>' + W.RISK[Math.min(3, Math.floor(e.r * 4))] + '</b> · Tahmin güveni: <b>' + pct(e.conf) + '</b>' + (e.follow ? ' · <b>takipte</b>' : '') + (e.st === 'snooze' ? ' · ' + CW.ek(CW.dateStr(e.until), 'e') + ' kadar ertelendi' : '') + '</div>';
    else h += '<div class="small muted">' + CW.dateStr(e.resolvedT) + ' tarihinde çözüldü; ilk tespit ' + CW.dateStr(e.first) + '.</div>';
    if (!open) return h + '</div>';
    h += minLine(s, e);
    h += '<h4>Tespit ve nedenleri</h4><ul class="small">' + e.causes.map(function (c) { return '<li>' + E(c) + '</li>'; }).join('') + '</ul>';
    h += '<div class="small muted">Dayanak: ' + E(W.SRC[e.src] || e.src) + '. ' + (e.assume ? E(e.assume) + ' ' : '') + 'Bu bir öngörüdür, kesin bilgi değildir; mevcut eğilimler değişirse süre ve risk de değişir.</div>';
    if (!res) {
      var mine = W.pick(s, e, e.inst), others = [];
      ['economy', 'defense', 'foreign', 'security', 'science', 'party'].forEach(function (k) { if (k === e.inst) return; var p = W.pick(s, e, k), v = p !== null ? W.view(s, k, e.recs[p]) : null; if (p !== null && p !== mine && v && v.v > 0) others.push({ k: k, p: p, v: v }); });
      h += '<h4>Öneriler</h4>';
      if (!e.recs.length) h += '<div class="small muted">' + E(e.note || 'Kurum bu sorun için motorda doğrudan uygulanabilir bir işlem önermiyor; ilgili ekranı inceleyin.') + '</div>';
      e.recs.forEach(function (r, i) {
        var key = e.k + '#' + i, imp = U.warnImp[key];
        h += '<div class="wrec' + (r.dis ? ' dis' : '') + '"><div class="row"><b>' + E(r.name) + '</b>' + (i === mine ? '<span class="pill">Sorumlu bakanın önerisi</span>' : '') + '<span class="sp"></span>' +
          (r.a === 'nav' ? btn('Ekrana git', 'warnDo', { k: e.k, v: i }, null, 'sm sec') : btn('Uygula', 'warnDo', { k: e.k, v: i }, r.dis, 'sm')) +
          ((r.a === 'eco' || r.a === 'pol') ? btn('Tahmini etki', 'warnImp', { k: e.k, v: i }, null, 'sm sec') : '') + '</div>' +
          '<div class="small">Maliyet: ' + E(r.cost || '—') + ' · Süre: ' + E(r.time || '—') + '</div>' +
          '<div class="small"><span class="pos">Beklenen yarar:</span> ' + E(r.gain || '—') + '</div>' +
          '<div class="small"><span class="neg">Risk:</span> ' + E(r.risk || '—') + '</div>' + viewsTxt(s, r) +
          (r.dis ? '<div class="small neg">Şu an uygulanamaz: ' + E(r.dis) + '</div>' : '') +
          (imp ? '<div class="small wimp">' + (imp.fail ? '<span class="neg">' + E(imp.fail) + '</span>' : imp.lines.length ? 'Gosplan modeli (mevcut politikalara göre fark): ' + imp.lines.map(function (l) { return E(l.label + ': ' + l.txt); }).join(' · ') : 'Modelde ölçülebilir fark yok.') + '</div>' : '') + '</div>';
      });
      others.slice(0, 2).forEach(function (o) { h += '<div class="small wother">Farklı görüş: <b>' + E(o.v.name) + '</b> (' + E(o.v.title) + ') bunun yerine "' + E(e.recs[o.p].name) + '" seçeneğini öneriyor' + (o.v.loyalLow ? ' (sadakati düşük; hizbinin çıkarını gözetiyor olabilir)' : '') + '.</div>'; });
    }
    h += '<div class="small muted wmeta">İlk tespit ' + CW.dateStr(e.first) + (e.esc ? ' · ağırlaştı ' + CW.dateStr(e.esc) : '') + ' · en yüksek düzey ' + W.BANDS[e.peak || 1] + (e.reopen ? ' · ' + e.reopen + ' kez yeniden ortaya çıktı' : '') + (e.acted && e.acted.length ? ' · uygulanan: ' + e.acted.map(function (a) { return CW.dateStr(a.t) + ' ' + a.name; }).map(E).join('; ') : '') + '</div>';
    if (e.hist && e.hist.length > 2) { var pts = e.hist.map(function (p, i) { return (i / (e.hist.length - 1) * 160).toFixed(0) + ',' + (22 - p[1] * 20).toFixed(1); }).join(' '); h += '<div class="small muted">Risk seyri (son ' + e.hist.length + ' ay): <svg class="wspark" viewBox="0 0 160 24" preserveAspectRatio="none"><polyline points="' + pts + '"/></svg></div>'; }
    h += '<div class="row wact">' + (e.link ? btn('İlgili ekrana git', 'warnGo', { v: e.link }, null, 'sm') : '');
    if (!res) {
      h += btn(e.follow ? 'Takibi bırak' : 'Takip et', 'warnFollow', { k: e.k, v: e.follow ? 0 : 1 }, null, 'sm sec');
      if (e.st === 'active') h += '<span class="small">Ertele:</span>' + [3, 6, 12].map(function (m) { return btn(m + ' ay', 'warnSnooze', { k: e.k, v: m }, null, 'sm sec'); }).join('') + btn('Arşivle', 'warnArch', { k: e.k }, null, 'sm sec');
      else h += btn('Yeniden etkinleştir', 'warnRest', { k: e.k }, null, 'sm sec');
    }
    return h + '</div></div>';
  };
  U.warnPanel = function (s) {
    var counts = {}; FILTERS.forEach(function (f) { counts[f[0]] = list(s, f[0]).length; });
    var h = '<p class="small muted">Kurumlar her ay sonunda göstergeleri, son aylardaki eğilimleri ve (ekonomide) Gosplan tahmin modelini inceleyip uyarı ve fırsat bildirir. Aynı sorun tek dosyadır: güncellenir, yalnızca ilk tespitte, ağırlaşınca ve çözülünce bildirim gelir. Ertelenen dosya Kritik düzeye çıkarsa, arşivlenen dosya bir düzey ağırlaşırsa geri gelir.</p>';
    h += '<div class="row small">' + FILTERS.map(function (f) { return btn(f[1] + ' (' + counts[f[0]] + ')', 'warnF', { v: f[0] }, null, 'sm ' + (U.warnF === f[0] ? '' : 'sec')); }).join('') + '</div>';
    var L = list(s, U.warnF);
    if (!L.length) h += '<p class="muted">' + (U.warnF === 'active' ? 'Kurumların şu an bildirdiği bir sorun ya da fırsat yok.' : 'Bu listede dosya yok.') + '</p>';
    L.forEach(function (e) { h += U.warnCard(s, e); });
    return h;
  };
  var res = function (r) { U.res(r); };
  H.warnTog = function (el) { var k = el.dataset.k; U.warnOpen[k] = !U.warnOpen[k]; U.render(); };
  H.warnF = function (el) { U.warnF = el.dataset.v; U.render(); };
  H.warnFollow = function (el) { res(W.follow(U.s, el.dataset.k, el.dataset.v === '1')); };
  H.warnSnooze = function (el) { res(W.snooze(U.s, el.dataset.k, +el.dataset.v)); };
  H.warnArch = function (el) { res(W.archive(U.s, el.dataset.k)); };
  H.warnRest = function (el) { res(W.restore(U.s, el.dataset.k)); };
  H.warnGo = function (el) { U.goLink(el.dataset.v); };
  H.warnImp = function (el) { var k = el.dataset.k, i = +el.dataset.v, r = W.impact(U.s, k, i); U.warnImp[k + '#' + i] = r || { fail: 'Bu öneri için model hesabı yok' }; U.render(); };
  H.warnDo = function (el) {
    var s = U.s, k = el.dataset.k, i = +el.dataset.v, e = s.warn.list[k], r = e && e.recs[i]; if (!r) return;
    if (r.a === 'nav') return U.goLink(r.link);
    if ((r.a === 'rep' && r.id === 'repress') || r.a === 'war' || r.a === 'appoint') { if (!U.conf(r.name + ' — bu stratejik bir karar. Uygulansın mı?')) return; }
    var out = W.exec(s, k, i); U.warnImp = {}; res(out);
  };
  // Bildirimlerden ve önceliklerden gelen "warn:<anahtar>" bağlantıları
  U.openWarn = function (k) {
    var e = U.s && W.ensure(U.s).list[k]; U.warnOpen = {}; U.warnOpen[k] = true;
    U.warnF = !e ? 'active' : e.st === 'resolved' ? 'resolved' : e.st === 'snooze' ? 'snooze' : e.st === 'arch' ? 'arch' : 'active';
    U.tab.files = 'warn'; U.stack = []; U.open('files');
    setTimeout(function () { var c = document.getElementById('wc_' + k.replace(/:/g, '_')); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'start' }); }, 30);
  };
  U.hook('setState', function () { U.warnOpen = {}; U.warnImp = {}; U.warnF = 'active'; });
})();
