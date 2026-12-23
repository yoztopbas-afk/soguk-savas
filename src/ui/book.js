// V0.8.6: Alternatif tarih kitabı ve "Tarihin hükmü". Simülasyon: sim/legacy.js (yalnızca kayıt tutar).
// Kitap oyun sırasında her an açılabilir (sol menü, Güç dengesi, Genel bakış, bildirimler, son ekranı); oyun bitince son ekranından.
// İçerik yalnızca oyunun gerçekten yaşadığı olaylardan ve kayıtlı istatistiklerden üretilir; yaşanmamış olay yazılmaz.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, Lg = CW.Legacy, $ = function (id) { return document.getElementById(id); };
  var f0 = function (v) { return CW.fmt(v); }, f1 = function (v) { return CW.fmt(v, 1); }, f2 = function (v) { return CW.fmt(v, 2); };
  var bar = function (label, v, title) { return '<div class="lgbar" title="' + E(title || '') + '"><span class="lgl">' + E(label) + '</span><span class="lgt"><i style="width:' + v + '%"></i><b style="left:50%"></b></span><span class="lgv">' + v + '</span></div>'; };
  U.legacyBars = function (sc) { return Lg.DIMS.map(function (d) { return sc.sc[d[0]] === undefined ? '' : bar(d[1], sc.sc[d[0]], d[2]); }).join(''); };
  // Genel bakış bölümü
  U.legacyBlock = function (s) {
    var sc = Lg.score(s), G = Lg.init(s), last = G.decades[G.decades.length - 1];
    return '<div class="small muted">Ölçek: tarihe yakın gidişat = 50 (orta çizgi). Bugüne kadarki toplam: <b>' + sc.total + '/100 — ' + E(sc.grade) + '</b>' + (last ? ' · son on yıl (' + Lg.decadeName(last.k) + '): ' + last.total : '') + '</div>' + U.legacyBars(sc) +
      '<div class="row" style="margin-top:6px">' + U.btn('Tarih kitabını aç', 'book', {}, null, 'sm') + (last && U.decadeScene ? U.btn('On yıl raporu', 'decade', { v: last.k }, null, 'sm sec') : '') + '</div>';
  };

  // ---------- Kitabın bölümleri ----------
  var statRows = function (a, b) {
    var row = function (l, x, y, f) { return '<tr><td>' + l + '</td><td class="r">' + (x === undefined || x === null ? '—' : f(x)) + '</td><td class="r">' + (y === undefined || y === null ? '—' : f(y)) + '</td></tr>'; };
    return '<table class="lgtab"><tr><th></th><th class="r">Başında</th><th class="r">Sonunda</th></tr>' +
      row('GSYH (1953 = 150)', a.gdp, b.gdp, f0) + row('Yaşam standardı (1953 = 1)', a.ls, b.ls, f2) + row('Halk memnuniyeti', a.sat, b.sat, f0) +
      row('Döviz rezervi (milyon $)', a.res, b.res, f0) + row('Uydu ve müttefikler', a.allies, b.allies, f0) + row('Birlik cumhuriyetleri', a.reps, b.reps, f0) +
      row('Yürürlükteki anlaşmalar', a.treaties, b.treaties, f0) + row('Tamamlanan bilim projeleri', a.done, b.done, f0) + '</table>';
  };
  var chapters = function (s) {
    var out = [], G = Lg.init(s), now = Lg.score(s), y1 = CW.year(s.t), over = s.over;
    // Kapak
    out.push(['kapak', 'Kapak ve hüküm', function () {
      return '<div class="lgcover"><div class="lgkick">Alternatif tarih</div><h2>Sovyetler Birliği, 1953–' + y1 + '</h2><p class="muted">' + CW.dateStr(0) + ' – ' + CW.dateStr(s.t) + ' · ' + s.leaders.length + ' lider · dünya tohumu ' + s.seed + '</p>' +
        '<p class="lgverdict">Tarihin hükmü: <b>' + E(now.grade) + '</b> (' + now.total + '/100)</p></div>' +
        '<p>Bu kitap, oyunun yaşadığı olaylardan ve kayıtlı istatistiklerden yazılmıştır. Puanlarda <b>50</b>, gerçek tarihe yakın bir gidişatı gösterir: ekonomide gerçek SSCB verisi (1989\'a kadar), halk, güç, nüfuz ve devlette müdahalesiz bir yönetimin oyun içindeki gidişatı, bedelde ise gerçek tarihin bilinen bedeli (1956, 1968, Afganistan) ölçüdür. Bunlar yaklaşık kalibrasyon değerleridir.</p>' +
        U.legacyBars(now) +
        '<table class="lgtab"><tr><th>Alan</th><th class="r">Bu tarih</th><th class="r">Ölçü (50)</th></tr>' + Lg.DIMS.map(function (d) { var k = d[0], r = now.raw[k], rf = now.ref[k], fm = k === 'eco' || k === 'power' ? f2 : f1; return '<tr><td title="' + E(d[2]) + '">' + E(d[1]) + '</td><td class="r">' + fm(r) + '</td><td class="r">' + fm(rf) + '</td></tr>'; }).join('') + '</table>';
    }]);
    // Lider bölümleri
    s.leaders.forEach(function (L, i) {
      var cur = L.to === null, end = cur ? CW.Turn.statLine(s) : (L.end || (s.leaders[i + 1] && s.leaders[i + 1].start) || CW.Turn.statLine(s));
      var era = Lg.eraTitle(s, L, end), t1 = cur ? s.t : L.to;
      out.push(['b' + i, (i + 1) + '. ' + L.name + ': ' + era, function () {
        var ch = s.chars[L.id], st = Lg.startOf(s, L) || {}, sum = L.summary; if (!sum) { try { sum = CW.Turn.termSummary(s, L); } catch (e) { sum = ''; } }
        var ev = s.history.filter(function (h) { return h.t >= L.from && h.t <= t1 && h.imp >= 3; }).slice(0, 16);
        var sc = L.score || (cur ? { total: now.total, grade: now.grade, sc: now.sc } : null);
        return '<div class="lghead">' + (ch && CW.Portrait ? '<span class="pframe">' + CW.Portrait.char(s, ch, 64, 78) + '</span>' : '') + '<div><div class="lgkick">Bölüm ' + (i + 1) + '</div><h3>' + E(L.name) + ': ' + E(era) + '</h3><div class="muted">' + CW.dateStr(L.from) + ' – ' + (cur ? 'bugün' : CW.dateStr(L.to)) + ' · ' + f1((t1 - L.from) / 12) + ' yıl' + (L.how ? ' · ' + E(L.how) : '') + '</div></div></div>' +
          (sum ? '<p>' + E(sum) + '</p>' : '') + (U.leaderCauses ? U.leaderCauses(s, L, st, end, t1) : '') +
          '<h4>Dönemin sayıları</h4>' + statRows({ gdp: st.gdp, ls: st.ls, sat: st.sat, res: st.res, allies: st.allies, reps: st.reps, treaties: st.treaties, done: st.done }, end) +
          '<h4>Dönemin olayları</h4>' + (ev.length ? '<ul>' + ev.map(function (h) { return '<li><b>' + CW.dateStr(h.t) + '</b> — ' + E(h.text) + '</li>'; }).join('') + '</ul>' : '<p class="muted">Bu dönemde kayda geçen büyük bir olay yok.</p>') +
          (sc ? '<h4>Dönem sonundaki karne' + (cur ? ' (şimdilik)' : '') + '</h4><p><b>' + E(sc.grade) + '</b> (' + sc.total + '/100)</p>' + U.legacyBars(sc) : '');
      }]);
    });
    // On yıllar
    out.push(['onyil', 'On yılların karnesi', function () {
      if (!G.decades.length) return '<p class="muted">İlk on yıl ' + CW.dateStr(120) + ' tarihinde kapanacak.</p>';
      return '<p>Her on yılın sonunda kurumlar dönemi değerlendirir. Prezidyum\'daki hiziplerin görüşü, kendi önem verdiği alanlara göredir (bilgi amaçlıdır; parti desteğini değiştirmez).</p>' +
        G.decades.map(function (d) {
          return '<div class="card"><b>' + Lg.decadeName(d.k) + ' — ' + E(d.grade) + ' (' + d.total + '/100)</b>' + (d.leader ? ' <span class="muted">· on yılın sonunda lider: ' + E(d.leader) + '</span>' : '') +
            (d.partial ? '<div class="small muted">Eski bir kayıttan yaklaşık olarak hesaplandı: yalnızca ekonomi, halk ve devlet alanları.</div>' : '') + U.legacyBars(d) +
            (d.views && d.views.length ? '<div class="small">' + d.views.map(function (v) { return '<b>' + E(v.name) + '</b> ' + v.mood + ': ' + E(v.why); }).join(' · ') + '</div>' : '') + '</div>';
        }).join('');
    }]);
    // Ayrılış noktaları
    out.push(['ayrilis', 'Tarihten ayrılış noktaları', function () {
      var T = Lg.turns(s); if (!T.length) return '<p class="muted">Henüz karşılaştırılacak bir dönüm noktasına gelinmedi.</p>';
      return '<p>Gerçek tarihin dönüm noktaları ve bu tarihte olanlar. Yalnızca oyunun kayıtlarında karşılığı olanlar yazılır.</p><table class="lgtab lgturn"><tr><th>Yıl</th><th>Gerçek tarihte</th><th>Bu tarihte</th></tr>' + T.map(function (x) { return '<tr><td>' + x.y + '</td><td>' + E(x.real) + '</td><td>' + E(x.game) + '</td></tr>'; }).join('') + '</table>';
    }]);
    // Sonsöz
    out.push(['sonsoz', over ? 'Sonsöz' : 'Hikâye sürüyor', function () {
      var C = s.counters;
      return (over ? '<h3>' + E(over.title) + '</h3><p>' + E(over.text) + '</p>' : '<p>Bu kitap ' + CW.dateStr(s.t) + ' itibarıyla yazıldı; hikâye sürüyor. İstediğiniz an Kayıt ve ayarlar ekranından kampanyayı bitirip kitabı kapatabilir, sonra yine devam edebilirsiniz.</p>') +
        '<h4>Bedeller</h4><p>' + 'Baskı operasyonları: ' + f0(C.repression) + ' · askerî müdahaleler: ' + f0(C.interventions) + ' · Sovyet asker kaybı (bin, model): ' + f1(C.casualties) + ' · kıtlık ayları: ' + f0(C.famine) + ' · tasfiyeler: ' + f0(C.purges) + ' · ayrılan cumhuriyetler: ' + f0(s.flags.secessions || 0) + '</p>' +
        '<p class="lgverdict">Tarihin hükmü: <b>' + E(now.grade) + '</b> (' + now.total + '/100)</p>';
    }]);
    // Kronoloji
    if (U.worldBook) out.push(['dunya', 'Dünyanın dönüşümü', function () { return U.worldBook(s); }]); // V0.9 (§21)
    if (U.planBook) out.push(['planlar', 'Ek: Beş yıllık planlar', function () { return U.planBook(s); }]); // V0.8.7
    if (U.archBook && over) out.push(['arsiv', 'Ek: Arşivler açıldı', function () { return U.archBook(s); }]); // V0.9 (§21): yalnız kampanya kapanınca
    out.push(['kronoloji', 'Ek: Kronoloji', function () {
      var hs = s.history.filter(function (h) { return h.imp >= 2; }); var cut = hs.length > 400;
      return (cut ? '<p class="muted small">En önemli ' + 400 + ' kayıt (toplam ' + hs.length + ').</p>' : '') + '<div class="timeline">' + (cut ? hs.filter(function (h) { return h.imp >= 3; }).slice(0, 400) : hs).map(function (h) { return '<div class="small"><b>' + CW.dateStr(h.t) + '</b> — ' + E(h.text) + '</div>'; }).join('') + '</div>';
    }]);
    return out;
  };
  U.bookChapters = chapters;

  U.book = function (sec) {
    var s = U.s; if (!s) return;
    var el = $('book'); if (!el) { el = document.createElement('div'); el.id = 'book'; document.body.appendChild(el); }
    var C = chapters(s), cur = sec && C.some(function (c) { return c[0] === sec; }) ? sec : (U._bookSec && C.some(function (c) { return c[0] === U._bookSec; }) ? U._bookSec : 'kapak'); U._bookSec = cur;
    var S = C.filter(function (c) { return c[0] === cur; })[0], i = C.indexOf(S);
    el.innerHTML = '<div class="dlg mdlg bookdlg"><header><h2>Tarih kitabı</h2><span class="sp"></span><button class="btn sm sec" data-a="bookSave" title="Kitabı tek bir HTML dosyası olarak indir">İndir</button><button class="x" data-a="bookClose" title="Kapat (Esc)">' + CW.ICON('close', 16) + '</button></header><div class="mbody"><nav class="mnav">' +
      C.map(function (c) { return '<button class="' + (c[0] === cur ? 'on' : '') + '" data-a="bookSec" data-v="' + c[0] + '">' + E(c[1]) + '</button>'; }).join('') +
      '</nav><article>' + S[2]() +
      '<div class="row" style="margin-top:12px">' + (i > 0 ? '<button class="btn sm sec" data-a="bookSec" data-v="' + C[i - 1][0] + '">Önceki</button>' : '') + '<span class="sp"></span>' + (i < C.length - 1 ? '<button class="btn sm" data-a="bookSec" data-v="' + C[i + 1][0] + '">Sonraki: ' + E(C[i + 1][1]) + '</button>' : '') + '</div></article></div></div>';
    el.classList.add('open'); CW.ICON.hydrate && CW.ICON.hydrate(el);
  };
  H.book = function (el) { U.book(el && el.dataset && el.dataset.v); };
  H.bookSec = function (el) { U.book(el.dataset.v); var a = document.querySelector('#book article'); if (a) a.scrollTop = 0; };
  H.bookClose = function () { var el = $('book'); if (el) el.classList.remove('open'); };
  document.addEventListener('keydown', function (e) { var el = $('book'); if (e.key === 'Escape' && el && el.classList.contains('open')) { e.stopImmediatePropagation(); H.bookClose(); } }, true);
  // Kitabın tek dosya hâli (çevrimdışı; harici bağlantı yok)
  U.bookHTML = function (s) {
    var C = chapters(s), css = 'body{font:15px/1.6 Georgia,serif;max-width:820px;margin:30px auto;padding:0 18px;color:#2b2722;background:#f3ecdf}h1,h2,h3{color:#7a1f1f}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border-bottom:1px solid #d6cfbf;padding:3px 6px;text-align:left;font-size:13px}.r{text-align:right}.muted{color:#6b6359}.small{font-size:13px}.card{border:1px solid #d6cfbf;padding:8px;margin:8px 0;background:#faf6ee}.lgbar{display:flex;gap:8px;align-items:center;font-size:13px}.lgl{width:80px}.lgt{position:relative;flex:1;height:8px;background:#e3dccd}.lgt i{position:absolute;left:0;top:0;bottom:0;background:#7a1f1f}.lgt b{position:absolute;top:-2px;bottom:-2px;width:1px;background:#2b2722}.lgv{width:28px;text-align:right}.lghead{display:flex;gap:12px;align-items:center}.pframe svg,.pframe img{display:block}.lgkick{text-transform:uppercase;letter-spacing:.08em;font-size:11px;color:#7a1f1f}section{page-break-before:always}';
    return '<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Sovyetler Birliği, 1953–' + CW.year(s.t) + ' — Alternatif tarih</title><style>' + css + '</style></head><body><h1>Sovyetler Birliği, 1953–' + CW.year(s.t) + '</h1>' +
      C.map(function (c) { return '<section><h2>' + E(c[1]) + '</h2>' + c[2]().replace(/<button[^>]*>.*?<\/button>/g, '') + '</section>'; }).join('') + '<p class="muted small">Soğuk Savaş oyunundan üretildi. Portreler yapay zekâ ile üretilmiş temsili illüstrasyonlardır.</p></body></html>';
  };
  H.bookSave = function () {
    var s = U.s; U.saveFile('Alternatif-tarih-1953-' + CW.year(s.t) + '.html', U.bookHTML(s), 'text/html');
  };
  // Gönüllü son
  H.retire = function () { if (!U.conf('Kampanyayı burada bitirip tarih kitabını kapatmak istiyor musunuz? Dilerseniz sonra kaldığınız yerden devam edebilirsiniz.')) return; var r = Lg.retire(U.s); U.res(r); if (r.ok) U.endScreen(); };
  // Erişim: sol menü
  U.hook('init', function () {
    var foot = document.querySelector('#nav .navfoot');
    if (foot) foot.insertAdjacentHTML('afterbegin', '<button class="nav" data-a="book" title="Tarih kitabı">' + CW.ICON('document') + '<span class="nt">Tarih kitabı</span></button>');
  });
})();
