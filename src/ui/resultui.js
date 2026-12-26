// V0.11.1 (B): sonuç ekranları — biten yatırım kartı, bütçenin kalıcı ve geçici yükü, dış yardım dökümü, imza öncesi bedel, ilişkinin derinliği.
// Yalnız okur: hesap CW.Loop (result, split) ve CW.Diplomacy (costOf, aidRows, depthView) içindedir.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, btn = U.btn, L = CW.Loop, Dp = CW.Diplomacy, IN = CW.Influence, $ = function (id) { return document.getElementById(id); };
  var low = function (t) { return t.toLocaleLowerCase('tr'); }, mlr = function (v, d) { return CW.fmt(v, d === undefined ? 1 : d) + ' milyar ₽'; };

  // ---------- Biten yatırım ----------
  U.invRows = function (R) {
    return R.map(function (r) {
      var d = r.d, w = d === null ? '' : Math.abs(d) < 0.05 ? 'beklendiği kadar' : 'beklenenden %' + CW.fmt(Math.abs(d) * 100) + (d > 0 ? ' fazla' : ' az');
      return '<div class="card invres"><b>' + E(r.name) + '</b><div>Yılda <b>' + E(r.txt) + '</b> getiriyor' + (r.est ? ' <span class="muted">(başlarken tahmin ' + E(r.est) + ')</span>' : '') + (w ? ', <span class="' + (d < -0.05 ? 'neg' : d > 0.05 ? 'pos' : '') + '">' + w + '</span>' : '') + '.</div><div class="small"><span class="muted">Neye yaradı:</span> ' + E(r.use) + '.</div></div>';
    }).join('');
  };
  U.invCard = function (R) {
    var el = $('review'), h = U.invRows(R), rs = !el.hidden && el.querySelector('.rs'); if (rs) return rs.insertAdjacentHTML('afterbegin', '<h4>Biten yatırımlar</h4>' + h);
    el.innerHTML = '<header><h2>' + (R.length > 1 ? R.length + ' yatırım bitti' : 'Yatırım bitti') + '</h2><button class="x sm" data-a="reviewClose" title="Kapat">' + CW.ICON('close', 14) + '</button></header><div class="rs">' + h + '<div class="row">' + btn('Yatırımlar sekmesi', 'goLink', { v: 'invest' }, null, 'sm sec') + '</div></div>'; el.hidden = false;
  };
  U.hook('preAdvance', function (x) { x.inv0 = U.s ? U.s.t : 0; });
  U.hook('postAdvance', function (x) { var s = U.s; if (!s || s.phase !== 'play') return; var R = L.finished(s, x.inv0); if (!R.length) return; if (U.auto && !U.until) U.stopAuto(); U.invCard(R); });

  // ---------- Bütçe: kalıcı denge ve geçici yük ----------
  U.splitBlock = function (s) {
    var S = L.split(s), n = S.rows.length;
    return '<div class="card split"><div class="grid3">' + U.kpi('Kalıcı denge', CW.sgn(S.perm, 1) + ' milyar ₽/yıl', S.perm < 0 ? 'neg' : 'pos', 'projeler bitince kalan') + U.kpi('Projelerin geçici yükü', n ? '−' + mlr(S.temp) + '/yıl' : 'yok', '', n ? n + ' proje sürüyor' : 'süren proje yok') + U.kpi('Bugünkü denge', CW.sgn(S.bal, 1) + ' milyar ₽/yıl', S.bal < 0 ? 'neg' : 'pos') + '</div>' + U.endingLine(s) +
      (S.last ? '<div class="small">Son proje <b>' + E(CW.dateStr(S.last.end)) + '</b> tarihinde bitiyor: ' + E(S.last.name) + '.</div>' + (n > 1 ? '<details><summary class="small">Süren projeler (' + n + ')</summary><table class="small">' + S.rows.map(function (r) { return '<tr><td>' + E(r.name) + '</td><td class="r">' + mlr(r.v, 2) + '</td><td>bitiş ' + E(CW.dateStr(r.end)) + '</td></tr>'; }).join('') + '</table></details>' : '') : '') + '</div>';
  };

  // Bitecek yardımlar: önümüzdeki 12 ay. Uzatılabilecek olan ayrıca yazılır
  U.endingLine = function (s) {
    var A = Dp.aidEnding(s, 12); if (!A.length) return '<div class="small ending"><b>Bitecek yardımlar:</b> önümüzdeki 12 ayda biten yok.</div>';
    var by = {}, sum = function (l) { return CW.sum(l, function (r) { return r.v; }); }, open = A.filter(function (r) { return !r.sure; }); A.forEach(function (r) { (by[r.end] = by[r.end] || []).push(r); });
    return '<div class="small ending"><b>Bitecek yardımlar (12 ay):</b> yıllık gider ' + mlr(sum(A), 2) + ' azalır' + (open.length === A.length ? '; anlaşma yardımla uzatılmazsa' : open.length ? '; bunun ' + CW.ek(CW.fmt(sum(open), 2), 'si') + ' anlaşma yardımla uzatılmazsa' : '') + '.<ul>' + Object.keys(by).sort(function (a, b) { return a - b; }).map(function (e) { return '<li>' + E(CW.dateStr(+e)) + ': ' + by[e].map(function (r) { return E(CW.cname(s, r.id)) + ' ' + (r.type === 'mil_aid' ? 'askerî ' : '') + CW.fmt(r.v, 2) + (r.sure ? '' : '*'); }).join(', ') + '</li>'; }).join('') + '</ul>' + (open.length ? '<span class="muted">* Anlaşma yardımla uzatılırsa bitmez.</span>' : '') + '</div>';
  };

  // ---------- Dış yardım: ülke ve madde türü ----------
  var KIND = [['aid', 'Yardım'], ['mil_aid', 'Askerî yardım'], ['credit', 'Kredi'], ['tech', 'Teknoloji']];
  U.aidTable = function (s) {
    var A = Dp.aidRows(s); if (!A.length) return ''; var tot = {}; A.forEach(function (r) { KIND.forEach(function (k) { tot[k[0]] = (tot[k[0]] || 0) + (r.by[k[0]] || 0); }); });
    var cell = function (v) { return '<td class="r">' + (v ? CW.fmt(v, 2) : '<span class="muted">·</span>') + '</td>'; }, row = function (n, by, v) { return '<tr><td>' + n + '</td>' + KIND.map(function (k) { return cell(by[k[0]]); }).join('') + '<td class="r"><b>' + CW.fmt(v, 2) + '</b></td></tr>'; };
    return '<details class="aidt"' + (U.aidOpen ? ' open' : '') + '><summary data-a="aidOpen">Dış yardım ülke ülke: ' + A.length + ' ülke, yılda ' + mlr(CW.sum(A, function (r) { return r.v; })) + '</summary><table class="small"><tr><th>Ülke</th>' + KIND.map(function (k) { return '<th class="r">' + k[1] + '</th>'; }).join('') + '<th class="r">Toplam</th></tr>' +
      A.map(function (r) { return row('<a href="#" data-a="goLink" data-v="country:' + r.id + '">' + E(CW.cname(s, r.id)) + '</a>', r.by, r.v); }).join('') + row('<b>Toplam</b>', tot, CW.sum(A, function (r) { return r.v; })) + '</table><div class="small muted">Milyar ₽/yıl. Kredinin bütçe yükü yalnız ilk yıldır.</div></details>';
  };
  H.aidOpen = function () { U.aidOpen = !U.aidOpen; };

  // ---------- İmzadan önce bedel ----------
  U.costLine = function (s, d) {
    var C = Dp.costOf(s, d), now = Dp.suAidCost(s); if (!C.rows.length) return '';
    var many = d.parties.length > 2, cr = C.rows.some(function (r) { return r.type === 'credit'; });
    return '<div class="small costline"><b>Bütçe bedeli yılda ' + mlr(C.gross, 2) + ':</b> ' + C.rows.map(function (r) { return E(low(Dp.TYPES[r.type]) + (many ? ' (' + CW.cname(s, r.to) + ')' : '')) + ' ' + CW.fmt(r.v, 2); }).join(', ') + '.' + (C.old > 0 ? ' Eski anlaşmadaki aynı yardımın yerini alır (−' + CW.fmt(C.old, 2) + ').' : '') + ' Toplam yardım yükümüz ' + CW.fmt(now, 1) + ' → <b>' + mlr(now + C.net) + '</b>.' + (cr ? ' <span class="muted">Kredinin yükü yalnız ilk yıldır.</span>' : '') + U.cutLine(s, d) + '</div>';
  };
  U.cutLine = function (s, d) { return Dp.cuts(s, d).map(function (k) { return '<div class="warnline"><b>Yardım kesintisi:</b> ' + E(Dp.cutTxt(s, k)) + '</div>'; }).join(''); };
  U.aidTotal = function (s) { var v = Dp.suAidCost(s); return v > 0.005 ? '<div class="small">Yardım, askerî yardım ve kredi maddelerinin bütçe bedeli yılda <b>' + mlr(v) + '</b>. Dökümü: Ekonomi, Bütçe ve politika.</div>' : ''; };
  U.treatyCost = function (s, t) { var v = t.status === 'active' ? CW.sum(t.clauses, Dp.clauseCost) * s.econ.P : 0; return v > 0.005 ? '<div class="small">Bize bedeli yılda <b>' + mlr(v, 2) + '</b></div>' : ''; };

  // ---------- İlişkinin derinliği ----------
  U.depthBlock = function (s, c) {
    var V = Dp.depthView(s, c.id), goal = V.st === 'strategic' ? 'stratejik ortaklığa' : V.st === 'ally' ? 'ittifaka' : null, f = function (v) { return CW.fmt(v, 1); };
    var why = { 'ekonomik bağ': 'yatırım, yardım ve ticaretle büyür', 'ortak tehdit': 'ülkenin ABD\'den duyduğu tehdit', 'iş birliği hafızası': 'ziyaret, yardım ve tutulan sözler' };
    var h = '<h3>İlişkinin derinliği: ' + f(V.v) + (V.need ? '/' + V.need : '') + '</h3><div class="small">' + (goal ? (V.v >= V.need ? '<span class="pos">Derinlik ' + goal + ' yetiyor.</span>' : 'Derinlik ' + goal + ' yetmiyor: <b>' + f(V.need - V.v) + ' puan</b> eksik.') : 'Ülke zaten en az müttefik.') + '</div><table class="small depth">';
    h += V.rows.map(function (r) { return '<tr><td>' + (r[0] === 'anlaşmalar' ? 'Anlaşmalar' + (V.by.length ? '<br><span class="muted">' + E(V.by.map(function (b) { return b[0] + ' ' + CW.fmt(b[1]); }).join(', ')) + '</span>' : '<br><span class="muted">yürürlükte anlaşma yok</span>') : E(r[0].charAt(0).toLocaleUpperCase('tr') + r[0].slice(1)) + '<br><span class="muted">' + why[r[0]] + '</span>') + '</td><td class="r" style="white-space:nowrap">' + f(r[1]) + ' / ' + r[2] + '</td></tr>'; }).join('') + '</table>';
    return h + (V.miss.length ? '<div class="small"><span class="muted">Eksik olanlar:</span> ' + V.miss.map(function (m) { return E(m[0]) + ' <span class="pos">+' + CW.fmt(m[1]) + '</span>'; }).join(', ') + '.</div>' : '<div class="small muted">Anlaşmalardan gelebilecek puan dolu.</div>');
  };
  // Taslağa stratejik ortaklık ekleme: aynı taslağın hemen başlayan maddeleri derinliğe sayılır
  var stI = function (d) { var n = -1; d.clauses.forEach(function (c, i) { if (c.type === 'status') n = i; }); return n; };
  U.draftStatus = function (s, d) {
    var X = d.parties.filter(function (p) { return p !== 'SU'; }), c = X.length === 1 && s.countries[X[0]]; if (!c || X[0] === 'USA' || (Dp.RANK[c.suStatus] || 0) >= 2) return '';
    var i = stI(d), veto = Dp.statusVeto(s, c.id, 'strategic'), v = Dp.depth(s, c.id).v, w = Dp.depth(s, c.id, d.clauses.filter(function (k) { return k.type !== 'status' && !k.phase && k.requires === undefined && !k.condition; })).v, n = Dp.DEPTH_NEED.strategic;
    return '<div class="small">Stratejik ortaklık derinliği: bugün ' + CW.fmt(v, 1) + ', bu taslakla <b class="' + (w >= n ? 'pos' : 'neg') + '">' + CW.fmt(w, 1) + '/' + n + '</b> ' + btn(i >= 0 ? 'Stratejik ortaklığı çıkar' : 'Stratejik ortaklığı da ekle', 'draftStatus', { id: c.id }, i >= 0 ? null : veto || (d.clauses.length ? null : 'Önce madde ekleyin'), 'sm sec') + '</div>';
  };
  H.draftStatus = function (el) { var d = U.draftFor(el.dataset.id), i = stI(d); if (i >= 0) U.pruneDraft(function (c, j) { return j === i; }); else d.clauses.push({ type: 'status', from: 'SU', to: el.dataset.id, status: 'strategic', phase: 0 }); U.dEval = null; U.render(); if (U.sideCur) U.renderSide(); };

  // ---------- Çok düşük savunmanın bedeli ----------
  U.protLine = function (s) {
    var v = U.ecoDraft ? U.ecoDraft.policy.defense : undefined, tg = IN.protTarget(s, v), p = s.prot || 0, t = CW.TUNE.prot; if (tg <= 0 && p < 0.02) return '';
    var now = p >= 0.02 ? 'Müttefiklerin korumamıza güvensizliği ' + CW.fmt(p * 100) + '/100: güvenleri yılda ' + CW.fmt(t.trust * p * 12, 1) + ' puan düşüyor, krizlerde pazarlık şansımız ' + CW.fmt(t.crisis * p * 100, 1) + ' puan az. ' : '';
    return '<div class="warnline small"><b>Düşük savunma:</b> ' + now + (tg > p + 0.01 ? 'Savunma payı ' + CW.ek('%' + CW.fmt(IN.protNeed(s) * 100, 1), 'in') + ' altında kaldıkça müttefikler korumamıza yıldan yıla daha az güvenir: birkaç yıl sonra güvenleri yılda ' + CW.fmt(t.trust * tg * 12, 1) + ' puan düşer, krizlerde pazarlık şansımız ' + CW.fmt(t.crisis * tg * 100) + ' puan azalır.' : 'Seçili savunma payıyla yaklaşık ' + CW.fmt(Math.max(1, (p - tg) * t.down)) + ' ayda düzelir.') + '</div>';
  };
})();
