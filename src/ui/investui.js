// V0.11.1: yatırım listesi ve seçenekleri, tedarik payları, ruble–döviz çevirme, ticaretin getirisi. Durumu yalnız CW.Loop değiştirir.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, L = CW.Loop;
  var date = function (t) { return E(CW.dateStr(t)); }, tr = function (x) { return x.toLocaleLowerCase('tr'); };
  var opt = function (s, k, id) {
    var q = L.quote(s, k, id), why = L.check(s, k, id), cls = q.risk === 'güvenli' ? 'pos' : q.risk === 'riskli' ? '' : 'neg';
    return '<div class="card invopt"><div class="row"><b>' + E(id ? L.FOR[k].name : L.HOME[k].name) + '</b><span class="sp"></span><span class="' + cls + '">' + E(q.risk) + '</span></div>' +
      '<div class="small">Bedel: <b>' + E(L.rub(q.rub)) + (q.usd ? ' + ' + E(L.usd(q.usd)) : '') + '</b>, taksitle · bitiş ' + date(s.t + q.months) + '</div>' +
      '<div class="small"><span class="muted">Kazandırır:</span> ' + E(q.gives) + '.</div><div class="small"><span class="muted">Bedeli:</span> ' + E(q.takes) + '</div>' +
      (q.dim < 0.99 ? '<div class="small muted">Aynı ' + (id ? 'ülkede' : 'alanda') + ' yakın zamanda yatırım var: getiri ' + CW.ek('%' + CW.fmt((1 - q.dim) * 100), 'si') + ' kadar düşük.</div>' : '') +
      '<div class="row">' + U.btn('Yatırımı başlat', 'invStart', { k: k, id: id || '' }, why, 'sm') + '</div></div>';
  };
  var note = function (s) { var c = L.crowd(s), ld = L.load(s); return '<div class="small muted">Süren inşaatların yükü: ekonominin ' + CW.ek(CW.pct(ld, 1), 'i') + '. ' + (c > 1.01 ? 'Aynı anda çok inşaat olduğu için yeni yatırım %' + CW.fmt((c - 1) * 100) + ' pahalı ve daha yavaş.' : 'Yeni yatırımın bedelini artırmıyor.') + ' Hazine yetmezse taksit kendiliğinden borçla ödenir.</div>'; };
  var line = function (s, i) {
    var st, d = L.def(i);
    if (i.st === 'build') st = 'inşaat, bitiş ' + date(s.t + Math.ceil(i.left)) + (i.hold ? ' <b class="neg">durdu: ' + E(i.hold) + '</b>' : '');
    else if (i.st === 'gone') st = '<span class="neg">' + E(i.why) + '</span> (' + date(i.end) + ')' + (i.sold ? ', ödenen ' + E(L.usd(i.sold)) : '');
    else st = (i.q >= 1.1 ? 'beklenenden iyi' : i.q >= 0.75 ? 'beklendiği gibi' : i.q >= 0.5 ? 'beklenenin altında' : 'verimsiz') + (i.terms ? ' · <b class="neg">şartlar ağırlaştı</b>' : '');
    var y = i.id ? L.yieldOf(s, i) : null, got = i.id ? (i.gotG + i.got > 0 ? E(L.usd(i.gotG + i.got)) + (i.st === 'on' ? ' <span class="muted">(yılda ' + E(L.usd(y.goods + y.fx)) + ')</span>' : '') : '—') : i.st === 'on' ? E(d.gives) : '—';
    return '<tr><td><b>' + E(d.name) + '</b>' + (i.id ? '<br><span class="muted">' + E(CW.cname(s, i.id)) + '</span>' : '') + '</td><td>' + st + '</td><td class="r">' + E(L.rub(i.paidR)) + (i.paidF ? '<br>' + E(L.usd(i.paidF)) : '') + '</td><td>' + got + '</td><td>' + (i.st === 'build' ? U.btn('Durdur', 'invStop', { v: i.uid }, null, 'sm sec') : '') + '</td></tr>';
  };
  var table = function (s, A) { return '<table class="small"><tr><th>Yatırım</th><th>Durum</th><th class="r">Ödenen</th><th>Getiri</th><th></th></tr>' + A.map(function (i) { return line(s, i); }).join('') + '</table>'; };
  // Ülke dosyasının Yatırım sekmesi
  U.investCountry = function (s, c) {
    var A = L.list(s).filter(function (i) { return i.id === c.id; }).slice().reverse(), W = L.worthAll(s)[c.id] || 0, us = ((s.loop && s.loop.us) || []).filter(function (u) { return u.id === c.id; }), h = '';
    var kinds = ['oil', 'metal', 'grain'].filter(function (k) { return L.RES[k][c.id] && L.RES[k][c.id] <= CW.year(s.t); });
    h += '<div class="small"><span class="muted">Öne çıkan kaynağı:</span> ' + (kinds.length ? kinds.map(function (k) { return L.GOODS[k]; }).join(', ') : 'yok') + ' · <span class="muted">bize kattığı değer:</span> yılda ' + E(L.usd(W)) + '</div>';
    var D = L.deals(s)[c.id]; h += '<div class="small"><span class="muted">Ticaret:</span> ' + (D ? E(D.lv) + '. düzey, yılda ' + E(L.usd(L.volume(s, c.id, D.lv, D.ripe))) + ' değerinde ' + E(L.GOODS[L.good(s, c.id)]) + ' alıyoruz.' : 'anlaşma yok. ' + E(L.dealText(s, c.id, 1))) + '</div>';
    if (A.length) h += '<h3>Tesislerimiz</h3>' + table(s, A);
    if (us.length) h += '<h3>Amerikan yatırımları</h3>' + us.map(function (u) { return '<div class="small">' + date(u.t) + ': ' + E(L.usd(u.v)) + ', ' + (u.ok ? 'tuttu' : 'tutmadı') + '</div>'; }).join('');
    h += '<h3>Seçenekler</h3>' + note(s) + L.options(s, c.id).map(function (k) { return opt(s, k, c.id); }).join('');
    return h + '<div class="muted small">Ülke Moskova\'dan uzaklaşırsa tesis kendiliğinden kaybolmaz: güvene göre ortaklık sürer, şartlar ağırlaşır, ülke tesisi satın alır ya da kamulaştırır.</div>';
  };
  // Tedarik payları
  U.supplyBlock = function (s) {
    var S = L.supply(s), P = L.oilWhy(s), h = '<h3>Kaynaklar nereden geliyor?</h3><table class="small">';
    [['oil', 'Petrol ve gaz'], ['metal', 'Metaller'], ['grain', 'Tahıl']].forEach(function (k) {
      var x = S[k[0]], top = x.from.slice(0, 3).filter(function (p) { return p.sh >= 0.0005; }), rest = CW.sum(x.from.slice(3), function (p) { return p.sh; }), pc = function (v) { return '%' + CW.fmt(v * 100, v < 0.1 || v > 0.99 && v < 1 ? 1 : 0); };
      h += '<tr><td><b>' + k[1] + '</b></td><td class="' + (x.st === 'eksik' ? 'neg' : x.st === 'fazla' ? 'pos' : '') + '">' + x.st + '</td><td>yerli ' + pc(x.own) + top.map(function (p) { return ', ' + (p.id === 'pazar' ? 'dünya pazarı' : E(CW.cname(s, p.id))) + ' ' + pc(p.sh); }).join('') + (rest > 0.0005 ? ', diğer ' + pc(rest) : '') + (x.dep ? '<br><span class="neg">Bağımlılık: ' + E(CW.cname(s, x.dep)) + ' uzaklaşırsa açık doğar.</span>' : '') + '</td></tr>';
    });
    return h + '</table><div class="small">Dünya petrol fiyatı: <b>' + CW.fmt(P.p, 2) + '</b> (1953 = 1), ' + (P.dir > 0 ? 'yükseliyor' : P.dir < 0 ? 'düşüyor' : 'yerinde') + '. <span class="muted">Sebep: ' + E(P.why) + (P.ours > 0.02 ? '. Bizim sahaların etkisi −%' + CW.fmt(P.ours * 100) : '') + '.</span></div>';
  };
  // Ekonomi ekranının Yatırımlar sekmesi
  U.investTab = function (s) {
    var A = L.list(s), run = L.running(s), on = A.filter(function (i) { return i.st === 'on'; }), gone = A.filter(function (i) { return i.st === 'gone'; }).slice(-8).reverse(), h = U.supplyBlock(s);
    if (run.length) h += '<h3>Süren inşaatlar</h3>' + table(s, run);
    h += '<h3>Yurt içi yatırım seçenekleri</h3>' + note(s) + L.options(s).map(function (k) { return opt(s, k); }).join('');
    h += '<p class="small muted">Yurt dışı yatırım için haritada ülkeye tıklayıp Yatırım sekmesini açın. Ekonomik bağlar haritasında bu sekme doğrudan gelir.</p>';
    if (on.length) h += '<h3>Çalışan tesisler (' + on.length + ')</h3>' + table(s, on.slice(-40).reverse());
    if (gone.length) h += '<h3>Kaybedilenler</h3>' + table(s, gone);
    return h + U.bigBlock(s);
  };
  // Hazine sekmesinin üstü: tek gösterge ve çevirme
  U.moneyBlock = function (s) {
    var n = L.net(s), e = s.econ, g = e.gdp * e.P, B = e.budget, r = CW.Economy.domRate(s), d = n < 0 ? -n / g : 0;
    var h = '<div class="card"><div class="grid3">' + U.kpi(n < 0 ? 'Borç' : 'Hazine', L.rub(Math.abs(n)), n < 0 ? 'neg' : 'pos', n < 0 ? 'ekonominin ' + CW.ek(CW.pct(d, 0), 'i') : '') + U.kpi('Aylık değişim', CW.sgn(B.bal / 12, 2) + ' milyar ₽', B.bal < 0 ? 'neg' : 'pos') + U.kpi('Yıllık faiz gideri', L.rub(B.exp.interest || 0), '', 'yeni borcun faizi ' + CW.pct(r)) + '</div>';
    h += '<div class="small">Hazine bitince harcamalar kendiliğinden borçla sürer; fazla önce borcu azaltır. ' + (d > 0.8 ? '<b class="neg">Borç piyasanın sınırında: karşılanamayan kısım para basılarak kapanıyor ve raflar boşalıyor.</b>' : d > 0.5 ? '<b class="neg">Faiz hızla büyüyor. Ekonominin %80\'inden sonra yeni borç alıcı bulmakta zorlanır ve raflar boşalır.</b>' : d > 0.25 ? 'Borç ekonominin %25\'ini geçti: yeni borç giderek pahalılaşıyor.' : 'Borç %25\'in altında: faizi artırmıyor.') + ' Dış borç ayrıdır: ' + L.usd(e.extDebt || 0) + '.</div></div>';
    var V = U.convAmt || (U.convAmt = { rub: 100, fx: 0.5 }), a = L.convQuote(s, 'rub', V.rub), b = L.convQuote(s, 'fx', V.fx);
    var row = function (k, t, q, unit) { return '<div class="row small"><b style="min-width:110px">' + t + '</b><input type="number" min="0.1" step="0.1" value="' + V[k] + '" data-c="convAmt" data-k="' + k + '" style="width:90px"> ' + unit + '<span class="sp"></span>' + (q.get ? '<span>karşılığı <b>' + E(q.get) + '</b></span>' : '') + U.btn('Çevir', 'conv', { k: k }, q.why, 'sm') + '</div>' + (q.txt ? '<div class="small muted">' + E(q.txt) + '</div>' : ''); };
    return h + '<div class="card"><h3>Ruble ve döviz</h3>' + row('rub', 'Döviz → ruble', a, 'milyon $') + row('fx', 'Ruble → döviz', b, 'milyar ₽') + '<div class="small muted">Gidip gelmek her zaman zarardır.</div></div>';
  };
  U.dealLines = function (s, d) {
    var seen = {}, h = ''; (d.clauses || []).forEach(function (c) { if ((c.type !== 'trade' && c.type !== 'clearing') || (c.from !== 'SU' && c.to !== 'SU')) return; var id = c.from === 'SU' ? c.to : c.from, lv = c.lvl || 1; seen[id] = Math.max(seen[id] || 0, lv); });
    Object.keys(seen).forEach(function (id) { var t = L.dealText(s, id, seen[id]); if (t) h += '<div class="small"><b>' + E(CW.cname(s, id)) + ' ile ticaret:</b> ' + E(t) + '</div>'; }); return h;
  };
  H.invStart = function (el) { U.res(L.start(U.s, el.dataset.k, el.dataset.id || undefined)); };
  H.invStop = function (el) { if (!U.conf('İnşaat durdurulsun mu? Ödenen para geri gelmez.')) return; U.res(L.cancel(U.s, el.dataset.v)); };
  H.convAmt = function (el) { U.convAmt[el.dataset.k] = +el.value; U.render(); };
  H.conv = function (el) { var k = el.dataset.k; U.res(L.convert(U.s, k, U.convAmt[k])); };
})();
