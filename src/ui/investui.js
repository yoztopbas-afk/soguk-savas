// V0.11.1: yatırım listesi ve seçenekleri, tedarik payları, ruble–döviz çevirme, ticaretin getirisi. Durumu yalnız CW.Loop değiştirir.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, L = CW.Loop;
  var date = function (t) { return E(CW.dateStr(t)); }, tr = function (x) { return x.toLocaleLowerCase('tr'); };
  var opt = function (s, k, id) {
    var q = L.quote(s, k, id), why = L.check(s, k, id), cls = q.risk === 'güvenli' ? 'pos' : q.risk === 'riskli' ? '' : 'neg';
    return '<div class="card invopt"><div class="row"><b>' + E(id ? L.FOR[k].name : L.HOME[k].name) + '</b><span class="sp"></span><span class="' + cls + '">' + E(q.risk) + '</span></div>' +
      '<div class="small">Bedel: <b>' + E(L.rub(q.rub)) + (q.usd ? ' + ' + E(L.usd(q.usd)) : '') + '</b>, taksitle · bitiş ' + date(s.t + CW.Supply.eta(s, q.months, !!id, k)) + (!id && CW.Supply.eta(s, q.months, false, k) > q.months ? ' <b class="neg">(' + (CW.Supply.eta(s, q.months, false, k) - q.months) + ' ay gecikmeyle: metal yetmiyor)</b>' : '') + '</div>' +
      '<div class="small"><span class="muted">Kazandırır:</span> ' + E(q.gives) + '.</div><div class="small"><span class="muted">Bedeli:</span> ' + E(q.takes) + '</div>' +
      (!id && CW.HomeInv.site(s, k) ? '<div class="small"><span class="muted">Yeri:</span> ' + E(CW.HomeInv.place(s, CW.HomeInv.site(s, k))) + '. ' + E(CW.HomeInv.localTxt(s, k, CW.HomeInv.site(s, k))) + '.</div>' : '') +
      (q.dim < 0.99 ? '<div class="small muted">Aynı ' + (id ? 'ülkede' : 'alanda') + ' yakın zamanda yatırım var: getiri %' + CW.fmt((1 - q.dim) * 100) + ' düşük.</div>' : '') +
      '<div class="row">' + U.btn('Yatırımı başlat', 'invStart', { k: k, id: id || '' }, why, 'sm') + '</div></div>';
  };
  // V0.11.3: bakanların önerileri ve bölgeye yatırım; tek kart biçimi
  var ofr = function (s, o) {
    var v = CW.HomeInv.view(s, o), w = L.check(s, o.k, null, CW.HomeInv.big(o.k), o.r);
    return '<div class="card invopt"><div class="row"><b>' + E(v.title.charAt(0).toLocaleUpperCase('tr') + v.title.slice(1)) + '</b><span class="sp"></span><span class="small muted">' + E(v.q.risk) + '</span></div>' + (v.who ? '<div class="small">' + E(v.who) + '.</div>' : '') +
      '<div class="small">Bedel: <b>' + E(L.rub(v.q.rub)) + '</b> (yılda ' + E(L.rub(v.year)) + ') · bitiş ' + date(v.end) + '</div><div class="small"><span class="muted">Kazandırır:</span> ' + E(v.q.gives) + '. ' + E(v.local) + '.</div><div class="small muted">' + E(v.sides) + '</div><div class="row">' + U.btn('Başlat', 'homeStart', { k: o.k, r: o.r }, w, 'sm') + '</div></div>';
  };
  U.offerBlock = function (s) { var A = CW.HomeInv.offers(s); return A.length ? '<h3>Bakanların önerileri</h3>' + A.map(function (o) { return ofr(s, o); }).join('') : ''; };
  U.repInvest = function (s, r) {
    var HI = CW.HomeInv, at = HI.at(s, r.id), h = '<h3>Tesisler ve yatırım</h3>'; at.slice(-8).reverse().forEach(function (i) { h += '<div class="small"><b>' + E(L.def(i).name) + '</b>: ' + (i.st === 'on' ? date(i.on) + ' tarihinden beri çalışıyor, yılda ' + E(L.rub(L.homeNow(s, i))) + ' ek üretim' : 'inşaat, bitiş ' + date(s.t + CW.Supply.eta(s, i.left, false, i.k))) + '</div>'; }); if (!HI.ok(s, r.id)) return at.length ? h : '';
    var K = L.options(s).map(function (k) { return { k: k, r: r.id, v: HI.fit(s, k, r) * (0.3 + HI.need(s, k)[0]) }; }).filter(function (o) { return o.v > 0 && !at.some(function (i) { return i.k === o.k && i.st === 'build'; }); }).sort(function (a, b) { return b.v - a.v || (a.k < b.k ? -1 : 1); }).slice(0, 3); return h + K.map(function (o) { return ofr(s, o); }).join('');
  };
  H.homeStart = function (el) { U.res(CW.HomeInv.start(U.s, { k: el.dataset.k, r: el.dataset.r })); };
  var note = function (s) { var c = L.crowd(s), ld = L.load(s); return '<div class="small muted">Süren inşaatların yükü: ekonominin ' + CW.ek('%' + CW.fmt(ld * 100, 1), 'si') + '. ' + (c > 1.01 ? 'Aynı anda çok inşaat olduğu için yeni yatırım %' + CW.fmt((c - 1) * 100) + ' pahalı ve daha yavaş.' : 'Yeni yatırımın bedelini artırmıyor.') + (CW.Economy.debtCost(s) > 1.005 ? ' Ağır iç borç yeni yatırımı %' + CW.fmt((CW.Economy.debtCost(s) - 1) * 100) + ' pahalılaştırıyor.' : '') + ' Hazine yetmezse taksit kendiliğinden borçla ödenir.</div>'; };
  // V0.11.6: eskiyen tesisin durumu ve elle yenileme (yurt dışı tesisler ve büyük projeler)
  var old = function (s, o) { var x = o.id || o.cost ? CW.Plant.state(s, o) : null; return x ? ' · ' + (x.bad ? '<b class="neg">' + E(x.txt) + '</b>' : E(x.txt)) : ''; };
  var ren = function (s, o) { var P = CW.Plant; if (o.uid !== undefined && !o.id || !(o.st === 'on' || o.st === undefined) || o.rw || P.wear(s, o) >= 0.995) return ''; var q = P.quote(s, o, 'new'); return U.btn('Yenile (' + L.rub(q.rub) + ' + ' + L.usd(q.usd) + ')', 'plantRen', { v: P.key(o) }, P.why(s, o, 'new'), 'sm sec'); };
  H.plantRen = function (el) { var s = U.s, o = CW.Plant.get(s, el.dataset.v); U.res(o ? CW.Plant.start(s, o, 'new') : CW.fail('Tesis bulunamadı')); };
  U.plantBlock = function (s) {
    var S = CW.Plant.sum(s), B = ((s.fx && s.fx.built) || []).filter(function (b) { return b.k !== 'pipe'; }); if (!S.n) return '';
    return '<div class="card small"><b>Eskime:</b> ' + S.n + ' dış tesis ve büyük projeden ' + S.old + ' tanesi eskidi, ' + S.rw + ' tanesi yenileniyor' + (S.rw ? ' (yılda ' + E(L.rub(S.rub)) + (S.usd >= 1 ? ' + ' + E(L.usd(S.usd)) : '') + ')' : '') + '. ' + (S.poor ? '<b class="neg">Bakanlık yenileme yapamıyor: ' + E(S.poor) + '.</b>' : 'Küçükleri bakanlık yeniler, büyükleri size sorulur.') + ' <span class="muted">Yurt içi tesisler olağan yatırım bütçesiyle yenilenir.</span>' +
      B.map(function (b) { return old(s, b) || ren(s, b) ? '<div class="row"><span style="flex:1"><b>' + E(CW.Plant.name(s, b)) + '</b>' + old(s, b) + '</span>' + ren(s, b) + '</div>' : ''; }).join('') + '</div>';
  };
  var line = function (s, i) {
    var st, d = L.def(i);
    if (i.st === 'build') st = 'inşaat, bitiş ' + date(s.t + CW.Supply.eta(s, i.left, !!i.id, i.k)) + (CW.Supply.lateTxt(i) ? ' <b class="neg">' + E(CW.Supply.lateTxt(i)) + '</b>' : '') + (i.hold ? ' <b class="neg">durdu: ' + E(i.hold) + '</b>' : '');
    else if (i.st === 'gone') st = '<span class="neg">' + E(i.why) + '</span> (' + date(i.end) + ')' + (i.sold ? ', ödenen ' + E(L.usd(i.sold)) : '');
    else st = (i.q >= 1.1 ? 'beklenenden iyi' : i.q >= 0.75 ? 'beklendiği gibi' : i.q >= 0.5 ? 'beklenenin altında' : 'verimsiz') + (i.terms ? ' · <b class="neg">şartlar ağırlaştı</b>' : '') + old(s, i);
    var y = i.id ? L.yieldOf(s, i) : null, F = i.id ? L.usd : L.rub, now = i.st !== 'on' ? null : i.id ? y.goods + y.fx : L.homeNow(s, i), tot = i.id ? i.gotG + i.got : i.got;
    var est = i.est ? E(L.range(F, i.est[0], i.est[1])) : '—', got = (now === null ? '—' : '<b>' + E(F(now)) + '</b>') + (tot > 0 ? '<br><span class="muted">toplam ' + E(F(tot)) + '</span>' : '');
    return '<tr><td><b>' + E(d.name) + '</b>' + (i.id ? '<br><span class="muted">' + E(CW.cname(s, i.id)) + '</span>' : i.r ? '<br><span class="muted">' + E(CW.HomeInv.place(s, i.r)) + '</span>' : '') + '</td><td>' + st + '</td><td class="r" style="white-space:nowrap">' + E(L.rub(i.paidR)) + (i.paidF ? '<br>' + E(L.usd(i.paidF)) : '') + '</td><td>' + est + '</td><td>' + got + '</td><td>' + (i.st === 'build' ? U.btn('Durdur', 'invStop', { v: i.uid }, null, 'sm sec') : ren(s, i)) + '</td></tr>';
  };
  var table = function (s, A) { return '<table class="small"><tr><th>Yatırım</th><th>Durum</th><th class="r">Ödenen</th><th>Beklenen / yıl</th><th>Gerçekleşen / yıl</th><th></th></tr>' + A.map(function (i) { return line(s, i); }).join('') + '</table>'; };
  // Ülke dosyasının Yatırım sekmesi
  U.investCountry = function (s, c) {
    var A = L.list(s).filter(function (i) { return i.id === c.id; }).slice().reverse(), W = L.worthAll(s)[c.id] || 0, us = ((s.loop && s.loop.us) || []).filter(function (u) { return u.id === c.id; }), h = '';
    var kinds = ['oil', 'metal', 'iron', 'grain'].filter(function (k) { return L.res(s, k, c.id) && L.res(s, k, c.id) <= CW.year(s.t); });
    h += '<div class="small"><span class="muted">Öne çıkan kaynağı:</span> ' + (kinds.length ? kinds.map(function (k) { return L.GOODS[k]; }).join(', ') : 'yok') + ' · <span class="muted">bize kattığı değer:</span> yılda ' + E(L.usd(W)) + '</div>';
h += U.tradeCountry(s, c);
    if (A.length) h += '<h3>Tesislerimiz</h3>' + table(s, A);
    if (us.length) h += '<h3>Amerikan yatırımları</h3>' + us.map(function (u) { return '<div class="small">' + date(u.t) + ': ' + E(L.usd(u.v)) + ', ' + (u.ok ? 'tuttu' : 'tutmadı') + '</div>'; }).join('');
    h += '<h3>Seçenekler</h3>' + note(s) + L.options(s, c.id).map(function (k) { return opt(s, k, c.id); }).join('');
    return h + '<div class="muted small">Ülke Moskova\'dan uzaklaşırsa tesis kendiliğinden kaybolmaz: güvene göre ortaklık sürer, şartlar ağırlaşır, ülke tesisi satın alır ya da kamulaştırır.</div>';
  };
  // Bir ülkeyle ticaretin tek özeti: malı hangi anlaşma sağlıyor, ötekiler ne yapıyor
  U.tradeCountry = function (s, c) {
    var D = L.deals(s)[c.id]; if (!D) return '<div class="small"><span class="muted">Ticaret:</span> anlaşma yok. ' + E(L.dealText(s, c.id, 1)) + '</div>';
    var full = L.volume(s, c.id, D.lv), v = L.volume(s, c.id, D.lv, D.ripe), rest = D.all.filter(function (t) { return t !== D.src; });
    return '<div class="card small"><b>Ticaret özeti</b><div>Yılda <b>' + E(L.usd(v)) + '</b> değerinde ' + E(L.GOODS[L.good(s, c.id)]) + ' alıyoruz' + (v < full * 0.99 ? ' (tam hacim ' + E(L.usd(full)) + ')' : '') + '. ' + 'Net döviz: yılda ' + E(L.usd(v * CW.TUNE.loop.tradeFx)) + '.' + '</div><div><span class="muted">Malı sağlayan:</span> ' + E(D.src.name || 'ticaret anlaşması') + ', ' + D.lv + '. düzey' + (D.src.months ? ', bitiş ' + date(D.src.start + D.src.months) : '') + '</div>' + (rest.length ? '<div class="muted">Ek hacim getirmeyen: ' + rest.map(function (t) { return E(t.name || 'anlaşma'); }).join(', ') + '. Hacimler toplanmaz; asıl anlaşma biterse bunlar devreye girer.</div>' : '') + '</div>';
  };
  U.tradeTable = function (s) {
    var D = L.deals(s), A = Object.keys(D).map(function (id) { return { id: id, v: L.volume(s, id, D[id].lv, D[id].ripe), d: D[id] }; }).sort(function (a, b) { return b.v - a.v || (a.id < b.id ? -1 : 1); }); if (!A.length) return '';
    var row = function (x) { return '<tr><td><a href="#" data-a="tradeGo" data-id="' + x.id + '">' + E(CW.cname(s, x.id)) + '</a></td><td>' + E(L.GOODS[L.good(s, x.id)]) + '</td><td class="r">' + E(L.usd(x.v)) + '</td><td>' + x.d.lv + '. düzey' + (x.d.src.months ? ', ' + date(x.d.src.start + x.d.src.months) : ', süresiz') + (x.d.all.length > 1 ? ' <span class="muted">+' + (x.d.all.length - 1) + ' yedek anlaşma</span>' : '') + '</td></tr>'; }, hd = '<tr><th>Ülke</th><th>Aldığımız</th><th class="r">Yılda</th><th>Sağlayan anlaşma</th></tr>';
    return '<h3>Ticaret özeti (' + A.length + ' ülke)</h3><table class="small">' + hd + A.slice(0, 8).map(row).join('') + '</table>' + (A.length > 8 ? '<details><summary>Öteki ' + (A.length - 8) + ' ülke</summary><table class="small">' + hd + A.slice(8).map(row).join('') + '</table></details>' : '');
  };
  H.tradeGo = function (el) { U.tab.dos = 'inv'; U.side('country', { id: el.dataset.id }); };
  // Tedarik payları
  U.supplyBlock = function (s) {
    var S = L.supply(s), P = L.oilWhy(s), h = '<h3>Kaynaklar nereden geliyor?</h3><table class="small">';
    [['oil', 'Petrol ve gaz'], ['metal', 'Metaller'], ['iron', 'Kömür ve demir'], ['grain', 'Tahıl'], ['uran', 'Uranyum']].filter(function (k) { return S[k[0]]; }).forEach(function (k) {
      var x = S[k[0]], top = x.from.slice(0, 3).filter(function (p) { return p.sh >= 0.0005; }), rest = CW.sum(x.from.slice(3), function (p) { return p.sh; }), pc = function (v) { return '%' + CW.fmt(v * 100, v < 0.1 || v > 0.99 && v < 1 ? 1 : 0); };
      h += '<tr><td><b>' + k[1] + '</b></td><td class="' + (x.st === 'eksik' ? 'neg' : x.st === 'fazla' ? 'pos' : '') + '">' + x.st + '</td><td>yerli ' + pc(x.own) + top.map(function (p) { return ', ' + (p.id === 'pazar' ? 'dünya pazarı' : E(CW.cname(s, p.id))) + ' ' + pc(p.sh); }).join('') + (rest > 0.0005 ? ', diğer ' + pc(rest) : '') + (x.dep ? '<br><span class="neg">Bağımlılık: ' + E(CW.cname(s, x.dep)) + ' uzaklaşırsa açık doğar.</span>' : '') + '</td></tr>';
    });
    // V0.11.6: malların dünya fiyatı; ekranı yok, ok ve tek cümlelik sebep
    var V = CW.Market.view(s).map(function (x) { return '<tr><td><b>' + E(x.name) + '</b></td><td class="r"><b>' + CW.fmt(x.p, 2) + '</b></td><td>' + (x.dir > 0 ? '&#8593; yükseliyor' : x.dir < 0 ? '&#8595; düşüyor' : '&#8594; yerinde') + '</td><td class="muted">' + E(x.why) + (x.k === 'oil' && P.ours > 0.02 ? '; bizim sahaların etkisi −%' + CW.fmt(P.ours * 100) : '') + '</td></tr>'; }).join('');
    return h + '</table><h4>Dünya fiyatları <span class="muted">(1953 = 1)</span></h4><table class="small">' + V + '</table>';
  };
  // V0.11.2: kalıcı ve büyük mal eksiği (Durum ve kararlar). Tek kart; eksik yoksa hiç çizilmez
  U.needBlock = function (s) {
    var N = CW.Supply, V = N.view(s); if (!V.length) return ''; var pc = function (v) { return '%' + CW.fmt(v * 100); };
    var cov = function (c) { var a = Math.min(1, c[0]), b = Math.min(1, c[1]), f = function (v) { return v < 0.095 ? CW.fmt(v * 100, 1) : CW.fmt(v * 100); }; return a >= 0.995 ? 'eksiğin tamamını kapatır' : 'eksiğin ' + (f(a) === f(b) ? CW.ek('%' + f(b), 'sini') : '%' + f(a) + '–' + CW.ek(f(b), 'sini')) + ' kapatır'; };
    return '<div class="card needcard"><b>Yetmeyen mal: ' + V.map(function (v) { return E(tr(v.name)); }).join(', ') + '</b>' + V.map(function (v) {
      var P = N.pending(s, v.k), ps = CW.sum(P, function (p) { return p.v; }) / v.miss;
      return '<div class="needrow"><div><b>' + E(v.name) + ':</b> ihtiyacın ' + CW.ek(pc(v.g), 'si') + ' karşılanamıyor. ' + E(v.why) + '</div><div class="small"><span class="muted">Etkisi:</span> ' +
        (v.k === 'grain' ? 'Büyümeyi doğrudan yavaşlatmaz; bakanlık açığı yılda ' + E(L.usd(v.usd)) + ' ödeyerek kapatıyor' + (s.econ.foodBal < 0.98 ? ', kalan açık rafları boşaltıyor' : '') + '.' : N.SECT[v.k] + ' yavaşlıyor, büyüme yılda <b class="neg">−' + CW.fmt(v.hit * 100, 2) + ' puan</b>. Bakanlığın olağan alımı ihtiyacın ' + CW.ek(pc(v.buy / v.need), 'sini') + ' karşılıyor (yılda ' + E(L.usd(v.usd)) + ').') + '</div>' +
        (P.length ? '<div class="small"><span class="muted">Yolda:</span> ' + P.map(function (p) { return E(p.name) + ' (' + date(p.end) + ')'; }).join(', ') + '; ' + cov([ps, ps]) + '.</div>' : '') +
        N.fixes(s, v.k).map(function (f) { return '<div class="row needfix"><div style="flex:1"><b>' + E(f.name) + '</b>' + (f.big >= 1.05 ? ' <span class="small muted">(olağanın ' + CW.fmt(f.big, 1) + ' katı)</span>' : '') + ' <span class="small">' + cov(f.cov) + '<br><span class="muted">Bedel:</span> ' + (f.kind === 'trade' ? 'yılda ' + E(L.usd(f.give)) + ' değerinde makine ve sanayi malı veririz' : E(L.rub(f.rub)) + (f.usd ? ' + ' + E(L.usd(f.usd)) : '') + ', taksitle') + ' · <span class="muted">Süre:</span> ' + (f.kind === 'trade' ? 'hemen başlar, 2 yılda tam hacim' : date(s.t + f.months) + (f.late > 0 ? ' (' + f.late + ' ay gecikmeyle)' : '')) + (f.debt >= 0.05 ? '<br><span class="neg">Kasa yetmiyor: bugünkü bütçeyle bedelin ' + E(L.rub(f.debt)) + ' kadarı borçla ödenir.</span>' : '') + '<br>' + E(f.risk) + '</span></div>' + U.btn(f.kind === 'trade' ? 'İmzala' : 'Başlat', 'needFix', { v: v.k + ':' + f.kind }, f.why, 'sm') + '</div>'; }).join('') + '</div>';
    }).join('') + '</div>';
  };
  H.needFix = function (el) { var a = el.dataset.v.split(':'); U.res(CW.Supply.apply(U.s, a[0], a[1])); };
  // V0.12.1: büyük ulusal işler; aşamaların bedeli, süresi ve sonucu başlamadan yazar
  U.grandBlock = function (s) {
    var G = CW.Grand; return '<h3>Büyük ulusal işler</h3><div class="small muted">Para biterse iş durur, biten aşamalar kalır. Aynı anda süren her iş ötekilerin bedelini %' + CW.fmt(CW.TUNE.grand.crowd * 100) + ' artırır.</div>' + G.KEYS.map(function (k) {
      var v = G.view(s, k), pay = function (r) { return E(L.rub(r.rub)) + (r.usd >= 0.5 ? ' + ' + E(L.usd(r.usd)) : ''); }, rows = v.stages.map(function (x, i) { var r = x.rest; return '<tr><td>' + (i + 1) + '. <b>' + E(x.n) + '</b><br><span class="muted">' + E(x.g.charAt(0).toLocaleUpperCase('tr') + x.g.slice(1)) + '</span></td><td class="r" style="white-space:nowrap">' + (x.st === 'ok' ? '<span class="pos">bitti</span>' + (x.t ? '<br>' + date(x.t) : '') : (x.st === 'on' ? '<b>sürüyor</b>, bitiş ' + date(v.end) + '<br>' : r ? '<b>yarım kaldı</b><br>' : '') + (r ? 'kalan ' + pay(r) + '<br>kalan ' + r.months + ' ay' : pay(x) + '<br>' + x.months + ' ay')) + '</td></tr>'; }).join('');
      var hz = ' (bedel +%' + CW.fmt((CW.TUNE.grand.fastCost - 1) * 100) + ', süre −%' + CW.fmt((1 - CW.TUNE.grand.fastTime) * 100) + ')', o = v.other, sw = v.w && !v.done ? U.btn((v.fast ? 'Normal hıza geç' : 'Hızlı yürüt') + (o ? ': kalan ' + o.months + ' ay, ' + L.rub(o.rub) + (o.usd >= 0.5 ? ' + ' + L.usd(o.usd) : '') : v.fast ? '' : hz), 'grandFast', { v: k, f: v.fast ? 0 : 1 }, null, 'sm sec') : '';
      var act = v.done ? '<span class="pill">tamamlandı</span>' : v.run ? (v.hold ? '<b class="neg">durdu: ' + E(v.hold) + '</b> ' : '') + U.btn('Durdur', 'grandStop', { v: k }, null, 'sm sec') + ' ' + sw : v.w ? U.btn('Sürdür (' + (v.fast ? 'hızlı' : 'normal hız') + ')', 'grandGo', { v: k }, v.block, 'sm') + ' ' + sw : U.btn('Başlat', 'grandGo', { v: k, f: 0 }, v.block, 'sm') + ' ' + U.btn('Hızlı yürüt' + hz, 'grandGo', { v: k, f: 1 }, v.block, 'sm sec');
      return '<details class="card"' + (v.run ? ' open' : '') + '><summary><b>' + E(v.name) + '</b> <span class="muted small">' + v.n + '/' + v.all + ' aşama' + (v.run ? ', sürüyor' : '') + '</span></summary><div class="small">' + E(v.why) + '</div><table class="small">' + rows + '</table>' + (v.block && !v.done && !v.run ? '<div class="small neg">' + E(v.block) + '.</div>' : '') + '<div class="row">' + act + '</div></details>';
    }).join('');
  };
  H.grandGo = function (el) { U.res(CW.Grand.start(U.s, el.dataset.v, el.dataset.f === undefined ? undefined : +el.dataset.f)); };
  H.grandFast = function (el) { U.res(CW.Grand.setFast(U.s, el.dataset.v, +el.dataset.f)); };
  H.grandStop = function (el) { U.res(CW.Grand.pause(U.s, el.dataset.v)); };
  // Ekonomi ekranının Yatırımlar sekmesi
  U.investTab = function (s) {
    var A = L.list(s), run = L.running(s), on = A.filter(function (i) { return i.st === 'on'; }), gone = A.filter(function (i) { return i.st === 'gone'; }).slice(-8).reverse(), h = (s.loop && s.loop.last ? '<div class="card small"><b>Tesislerimiz ' + s.loop.last.y + ' yılında kazandırdı:</b> ' + E(L.yearTxt(s.loop.last)) + '.</div>' : '') + U.supplyBlock(s) + U.tradeTable(s);
    h += U.grandBlock(s) + U.offerBlock(s); if (run.length) h += '<h3>Süren inşaatlar</h3>' + table(s, run);
    h += '<h3>Yurt içi yatırım seçenekleri</h3>' + note(s) + L.options(s).map(function (k) { return opt(s, k); }).join('');
    h += '<p class="small muted">Yurt dışı yatırım için haritada ülkeye tıklayıp Yatırım sekmesini açın. Ekonomik bağlar haritasında bu sekme doğrudan gelir.</p>';
    if (on.length) h += '<h3>Çalışan tesisler (' + on.length + ')</h3>' + U.plantBlock(s) + table(s, on.slice(-40).reverse());
    if (gone.length) h += '<h3>Kaybedilenler</h3>' + table(s, gone);
    return h + U.bigBlock(s);
  };
  // Hazine sekmesinin üstü: tek gösterge ve çevirme
  U.moneyBlock = function (s) {
    var n = L.net(s), e = s.econ, g = e.gdp * e.P, B = e.budget, r = CW.Economy.domRate(s), d = (e.domDebt || 0) / g;
    var h = '<div class="card"><div class="grid3">' + U.kpi(n < 0 ? 'Net borç' : 'Hazine', L.rub(Math.abs(n)), n < 0 ? 'neg' : 'pos', 'borç ' + L.rub(e.domDebt || 0) + ' − kasa ' + L.rub(Math.max(0, e.treasury || 0))) + U.kpi('Aylık değişim', CW.sgn(B.bal / 12, 2) + ' milyar ₽', B.bal < 0 ? 'neg' : 'pos') + U.kpi('Yıllık faiz gideri', L.rub(B.exp.interest || 0), '', 'yeni borcun faizi ' + CW.pct(r)) + '</div>';
    h += '<div class="small">İç borç ekonominin ' + CW.ek('%' + CW.fmt(d * 100), 'si') + '. Hazine bitince harcamalar kendiliğinden borçla sürer; fazla önce borcu azaltır. ' + (d > 0.8 ? '<b class="neg">Borç piyasanın sınırında: karşılanamayan kısım para basılarak kapanıyor ve raflar boşalıyor.</b>' : d > 0.5 ? '<b class="neg">Faiz hızla büyüyor. Ekonominin %80\'inden sonra yeni borç alıcı bulmakta zorlanır ve raflar boşalır.</b>' : d > 0.25 ? 'Borç ekonominin %25\'ini geçti: yeni borç giderek pahalılaşıyor.' : 'Borç %25\'in altında: faizi artırmıyor.') + ((e.debtDrag || 0) >= 0.005 ? ' <b class="neg">Tahviller yatırıma gidecek paranın ' + CW.ek('%' + CW.fmt(e.debtDrag * 100, 1), 'sini') + ' çekiyor: büyüme yavaşlıyor.</b>' : '') + ' Dış borç ayrıdır: ' + L.usd(e.extDebt || 0) + '.</div></div>';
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
