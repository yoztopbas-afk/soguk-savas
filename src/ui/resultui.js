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

  // ---------- Biten savaş: desteklediğimiz ya da ortağımızın savaşı ----------
  var ours = function (s, w) { return !!w.suSide || w.a.concat(w.b).some(function (id) { var c = s.countries[id]; return id === 'SU' || c && (Dp.RANK[c.suStatus] || 0) >= 2; }); };
  U.warCardEnd = function (s, W) {
    var el = $('review'), h = W.map(function (w) { return '<div class="card"><b>' + E(w.name) + '</b><div>' + E(w.out || 'Savaş sona erdi.') + '</div><div class="row">' + btn('Savaşın dökümü', 'openWar', { id: w.id }, null, 'sm sec') + '</div></div>'; }).join(''), rs = !el.hidden && el.querySelector('.rs');
    if (rs) return rs.insertAdjacentHTML('afterbegin', '<h4>Savaş bitti</h4>' + h);
    el.innerHTML = '<header><h2>Savaş bitti</h2><button class="x sm" data-a="reviewClose" title="Kapat">' + CW.ICON('close', 14) + '</button></header><div class="rs">' + h + '</div>'; el.hidden = false;
  };
  U.hook('preAdvance', function (x) { x.war0 = U.s ? U.s.wars.filter(function (w) { return w.active; }).map(function (w) { return w.id; }) : []; });
  U.hook('postAdvance', function (x) { var s = U.s; if (!s || s.phase !== 'play' || !x || !x.war0) return; var W = s.wars.filter(function (w) { return !w.active && x.war0.indexOf(w.id) >= 0 && ours(s, w); }); if (!W.length) return; if (U.auto) U.stopAuto(); U.warCardEnd(s, W); });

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

  // ---------- Savunma riski (V0.11.2): tek satır — düzey, sebep, etkilenen ortaklar ----------
  U.protView = function (s) {
    var v = U.ecoDraft ? U.ecoDraft.policy.defense : s.econ.policy.defense, w = IN.protWeak(s, v), h = IN.heat(s), tg = w * h, p = s.prot || 0, t = CW.TUNE.prot, need = CW.ek('%' + CW.fmt(IN.protNeed(s) * 100, 1), 'in'), ten = 'gerilim ' + CW.fmt(s.tension) + (s.flags.armsControl ? ', ABD ile silah anlaşması yürürlükte' : ', ABD ile silah anlaşması yok');
    var lv = Math.max(tg, p), k = lv < 0.03 ? (w > 0 ? 'low' : 'none') : lv < 0.3 ? 'mid' : 'high', who = k === 'mid' || k === 'high' ? IN.leanTxt(s) : '';
    var txt = k === 'none' ? 'savunma payı yeterli (ABD\'ye göre en az %' + CW.fmt(IN.protNeed(s) * 100, 1) + ' beklenir)' : k === 'low' ? 'savunma payı düşük ama ' + ten : (w > 0 ? 'savunma payı ' + need + ' altında, ' + ten : 'geçmiş kesintinin izi sürüyor, yaklaşık ' + CW.fmt(Math.max(1, (p - tg) * t.down)) + ' ayda silinir');
    var eff = k === 'mid' || k === 'high' ? (p > 0.02 ? ' Bugün krizlerde pazarlık şansımız ' + CW.fmt(t.crisis * p * 100) + ' puan az' : ' Böyle sürerse krizlerde pazarlık şansımız ' + CW.fmt(t.crisis * tg * 100) + ' puan azalır') + '. ' + (who ? 'Korumamıza yaslananlar: ' + who + '.' : 'Korumamıza yaslanan ortak yok; ticaret ortakları etkilenmez.') : '';
    var gp = IN.shieldPay(v), sd = s.shd || 0, mr = CW.clamp((IN.milRatio(s) - 0.7) / 0.4, 0, 1);
    if (gp > 0 || sd > 0) eff += mr <= 0 ? ' Askerî güç ABD\'nin %' + CW.fmt(IN.milRatio(s) * 100) + ' kadarı: harcama henüz masada koz sayılmıyor.' : ' Güçlü ordu krizlerde pazarlık şansına bugün ' + CW.fmt(t.strong * IN.shield(s) * 100, 1) + ' puan ekliyor' + (Math.abs(gp - sd) > 0.01 ? '; bu harcama sürerse ' + Math.max(1, Math.ceil(Math.abs(gp - sd) * t.build - 0.05)) + ' ayda ' + CW.fmt(t.strong * gp * mr * 100, 1) + ' puana ' + (gp > sd ? 'çıkar' : 'iner') : '') + '.';
    var D = CW.TUNE.defTax, ov = Math.max(0, v - D.from), dt = s.econ.defTax || 0; if (ov > 0.0005 || dt > 0.0005) eff += ' Olağanın (%' + CW.fmt(D.from * 100) + ') üstündeki savunma, bütçe açıksa halkın tüketiminden ek vergiyle karşılanır: yaşam standardı bugün %' + CW.fmt(D.ls * dt * 100, 1) + ' düşük' + (ov * D.cover > dt + 0.0005 ? ', bu payda en çok %' + CW.fmt(D.ls * D.cover * ov * 100, 1) + ' düşer' : '') + '.';
    return { k: k, name: { none: 'yok', low: 'düşük', mid: 'orta', high: 'yüksek' }[k], txt: txt, eff: eff };
  };
  U.protLine = function (s) { var V = U.protView(s), bad = V.k === 'mid' || V.k === 'high'; return '<div class="' + (bad ? 'warnline ' : 'muted ') + 'small protline"><b>Savunma riski: ' + V.name + '</b> — ' + E(V.txt) + '.' + E(V.eff) + '</div>'; };
})();
