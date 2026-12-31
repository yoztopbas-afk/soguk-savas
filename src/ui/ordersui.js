// V0.11.1 (A): tekrarı azaltan ekranlar — yakınlaşma emirleri, hazır paketler, kuruluşlar, ülke dosyasındaki taslak satırı, "önemli olana kadar" ilerleme.
// Hesap sim/orders.js ve sim/diplomacy.js'te; burada yalnız gösterilir. Seçimler (U.ordF, U.packF, U.orgOpen) kayda yazılmaz.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, btn = U.btn, Dp = CW.Diplomacy, O = CW.Orders, K = CW.Packs, Pc = CW.Pace, D = CW.DATA;
  var $ = function (id) { return document.getElementById(id); };
  var rub = O.rub, low = function (t) { return t.toLocaleLowerCase('tr'); }, st = function (c) { return low(CW.World.statusName(c.suStatus)); };
  var rst = function (c) { return Dp.RANK[c.suStatus] ? st(c) : 'statüsü yok'; };
  var list = function (s) { return Object.keys(s.countries).map(function (id) { return s.countries[id]; }).filter(function (c) { return c.alive && c.id !== 'SU' && c.id !== 'USA' && s.rel[c.id]; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'tr'); }); };
  var picked = function (o) { return Object.keys(o).filter(function (k) { return o[k]; }); };
  var link = function (c) { return '<a href="#" data-a="goLink" data-v="country:' + c.id + '">' + E(c.name) + '</a>'; };
  var sg = function (v) { return CW.fmt(v, 1); };
  var box = function (act, id, on, dis) { return '<input type="checkbox" data-c="' + act + '" data-v="' + id + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + ' aria-label="' + E(CW.cname(U.s, id)) + '">'; };

  // Savaştaki müttefikimizin ya da desteklediğimiz tarafın düşmanıyla anlaşma uyarısı (elle teklif, paket ve ülke dosyası)
  U.foeLine = function (s, ids) { return ids.map(function (id) { var f = id !== 'SU' && O.foe(s, id); return f ? '<div class="warnline small"><b>Savaş uyarısı:</b> ' + E(f.txt) + '</div>' : ''; }).join(''); };

  // V0.11.2: kim kime muhtaç — ülke ekranında tek satır; long: müzakere sekmesinde bizim ihtiyacımız ve süren sözler
  U.needLine = function (s, c, long) {
    var N = CW.Needs, l = N ? N.line(s, c.id) : null, sz = CW.Partner ? CW.Partner.line(s, c.id) : null, rv = CW.Rivalry ? CW.Rivalry.line(s, c.id) : null, po = CW.Pole ? CW.Pole.line(s, c.id) : null, ml = CW.Mach ? CW.Mach.line(s, c.id) : null, ph = (po ? '<div class="small poleline"><b>' + E(po.txt) + '</b></div>' : '') + (ml ? '<div class="small machline">' + E(ml) + '</div>' : '') + (long !== false && CW.Mach && CW.Mach.lossText(s, c.id) ? '<div class="small lossline">' + E(CW.Mach.lossText(s, c.id)) + '</div>' : ''); if (!l && (CW.Needs.out(s, c.id) || !sz && !rv)) return ph; var cls = l && { needy: 'pos', lost: 'neg', easing: 'neg', usloose: 'pos' }[l.k] || '', h = l ? '<div class="small needline"><b class="' + cls + '">' + E(l.txt) + '</b></div>' : ''; if (sz) h += '<div class="small sizeline">' + (sz.k === 'wish' || sz.k === 'ask' ? '<b>' + E(sz.txt) + '</b>' : E(sz.txt)) + '</div>'; if (rv) h += '<div class="small rivline">' + E(rv) + '</div>'; h += ph; if (!long || !l) return h;
    var P = N.ourParts(s, c.id), pr = N.promised(s, c.id); h += '<div class="small muted">Bizim ona ihtiyacımız ' + CW.fmt(N.our(s, c.id)) + '/100: ' + P.map(function (p) { return E(p[0]); }).join(', ') + '. İhtiyacımız arttıkça istediği büyür.</div>';
    if (pr.length) h += '<div class="small">Verdiğimiz söz: ' + pr.map(function (p) { return E(p.name) + ' (' + CW.dateStr(p.t) + ')'; }).join(', ') + '. Yarıda bırakmak güveni ' + CW.TUNE.needs.broken + ' puan düşürür.</div>';
    if (l.k === 'needy' && (Dp.RANK[c.suStatus] || 0) >= 1) h += '<div class="row">' + Object.keys(N.WANT).map(function (k) { return btn(k === 'cheap' ? 'Ucuz mal iste' : 'Üs iste', 'wantAsk', { v: c.id, w: k }, N.wantWhy(s, c.id, k), 'sm sec'); }).join(' ') + '<span class="muted small">Güveni ' + CW.TUNE.needs.wantTrust + ' puan düşer, ihtiyacı bitince kalma ihtimali azalır.</span></div>';
    return h;
  };

  // ================= 1. Yakınlaşma emirleri =================
  U.ordF = { goal: 'strategic', cap: 2, ids: {} };
  var ST = { run: 'sürüyor', done: 'hedefe vardı', stuck: 'tıkandı', budget: 'bütçe yetmedi', stop: 'durduruldu' };
  // V0.11.3: toplu emrin Washington'da doğuracağı karşılık
  var surgeLine = function (s, sel, goal) {
    var v = sel.length && CW.Surge ? CW.Surge.preview(s, sel, goal) : null; if (!v || v.add < 0.001) return '';
    return '<div class="' + (v.f > 0 ? 'warnline' : 'muted') + ' small">Hepsi hedefe varırsa dünya ekonomisinin ' + CW.ek('%' + CW.fmt(v.add * 100, 1), 'i') + ' daha bize yaklaşır. ' + (v.f > 0 ? 'Washington\'ın karşılığı <b>' + CW.Surge.word(v.f) + '</b> olur: üç yıl boyunca bağı en zayıf yeni ortaklara para ve baskı. Zamana yaymak ya da önce ihtiyacını karşılamak bunu azaltır.' : 'Washington bunu olağan karşılar.') + '</div>';
  };
  var orderCard = function (s, o) {
    var c = O.cost(s, o), run = o.st === 'run', ids = Object.keys(o.c);
    return '<div class="card"><div class="row"><b>Hedef: ' + E(O.GOALS[o.goal]) + '</b><span class="muted small">' + CW.dateStr(o.t) + (o.end !== undefined ? ' – ' + CW.dateStr(o.end) : '') + '</span><span class="sp"></span><span class="small">yıllık yük <b>' + (c > 0.0499 ? rub(c) : c > 0 ? '0,1 milyar ₽ altında' : 'yok') + '</b> / bütçe ' + rub(o.cap) + '</span>' + (run ? btn('Emri durdur', 'ordStop', { v: o.id }, null, 'sm danger') : '') + '</div>' +
      '<table class="small">' + ids.map(function (id) { var x = o.c[id], last = x.log[x.log.length - 1]; return '<tr><td>' + link(s.countries[id]) + '</td><td>' + E(rst(s.countries[id])) + '</td><td class="' + (x.st === 'done' ? 'pos' : x.st === 'run' ? '' : 'neg') + '">' + ST[x.st] + '</td><td>' + E(x.st === 'run' ? x.now || 'başlıyor' : x.why) + (last ? '<br><span class="muted">' + CW.dateStr(last.t) + ': ' + E(last.txt) + '</span>' : '') + '</td><td class="r">' + (run && x.st === 'run' && ids.length > 1 ? btn('Çıkar', 'ordStop', { v: o.id, id: id }, null, 'sm sec') : '') + '</td></tr>'; }).join('') + '</table></div>';
  };
  U.ordersTab = function (s) {
    var F = U.ordF, run = O.running(s), old = O.list(s).filter(function (o) { return o.st !== 'run'; }), h = '';
    h += '<h3>Süren emirler (' + run.length + ')</h3>' + (run.length ? run.map(function (o) { return orderCard(s, o); }).join('') : '<p class="muted small">Süren emir yok.</p>');
    var rows = list(s).map(function (c) { var bad = O.check(s, c.id, F.goal), n = bad ? null : O.next(s, c.id, F.goal), g = n ? O.gate(s, c.id, n) : null; return { c: c, bad: bad || (g.kind === 'hard' ? g.why : null), n: n, g: g }; });
    var free = rows.filter(function (r) { return !r.bad; }).sort(function (a, b) { return (a.g.kind === 'ok' ? 0 : 1) - (b.g.kind === 'ok' ? 0 : 1) || s.rel[b.c.id].SU.trust - s.rel[a.c.id].SU.trust; }), no = rows.filter(function (r) { return r.bad; });
    var sel = picked(F.ids).filter(function (id) { return free.some(function (r) { return r.c.id === id; }); });
    h += '<h3>Yeni emir</h3><div class="card"><p class="small">Dışişleri ziyareti, anlaşmayı ve statü teklifini sizin yerinize yapar; bedeller sizin ödediğinizle aynıdır. Müttefikimizin savaştaki düşmanıyla her adım, üs, güvenlik garantisi, savaştaki ülkeye silah ya da ittifak ve yakın bir ülkeyi kızdıracak yardım için size sorar. Muhtaç ülkeler şartsız gelir; ötekilerin isteği bütçeye sığarsa karşılanır, sığmayanlar tek dosyada sorulur.</p>' +
      '<div class="row"><label class="small">Hedef <select data-c="ordGoal">' + Object.keys(O.GOALS).map(function (k) { return '<option value="' + k + '"' + (F.goal === k ? ' selected' : '') + '>' + O.GOALS[k] + '</option>'; }).join('') + '</select></label><label class="small">Yıllık bütçe, bütün ülkeler için (milyar ₽) <input type="number" id="ordCap" data-c="ordCap" min="0" step="0.5" value="' + F.cap + '" style="width:74px"></label></div>' +
      '<div class="row">' + btn('Emri ver (' + sel.length + ' ülke)', 'ordStart', {}, sel.length ? null : 'En az bir ülke seçin') + btn('Teklifi hemen kabul edecekleri seç', 'ordPick', {}, free.some(function (r) { return r.g.kind === 'ok'; }) ? null : 'Şu an hazır ülke yok', 'sm sec') + btn('Seçimi temizle', 'ordClear', {}, null, 'sm sec') + '</div>' +
      surgeLine(s, sel, F.goal) +
      '<table class="small pick"><tr><th></th><th>Ülke</th><th>Bugün</th><th class="r">Güven</th><th>Sıradaki adım</th></tr>' + free.map(function (r) { return '<tr><td>' + box('ordSel', r.c.id, F.ids[r.c.id]) + '</td><td>' + link(r.c) + '</td><td class="nw">' + E(rst(r.c)) + '</td><td class="r">' + CW.fmt(s.rel[r.c.id].SU.trust) + '</td><td class="' + (r.g.kind === 'ok' ? 'pos' : '') + '">' + E(low(CW.World.statusName(r.n))) + ': ' + E(r.g.why) + '</td></tr>'; }).join('') + '</table>' +
      (no.length ? '<details><summary class="small">Emir verilemeyenler (' + no.length + ')</summary><div class="small">' + no.map(function (r) { return E(r.c.name) + ' <span class="muted">(' + E(r.bad) + ')</span>'; }).join('<br>') + '</div></details>' : '') + '</div>';
    if (old.length) h += '<details><summary>Biten emirler (' + old.length + ')</summary>' + old.map(function (o) { return orderCard(s, o); }).join('') + '</details>';
    return h;
  };
  H.ordGoal = function (el) { U.ordF.goal = el.value; U.render(); };
  H.ordCap = function (el) { U.ordF.cap = Math.max(0, +el.value || 0); };
  H.ordSel = function (el) { U.ordF.ids[el.dataset.v] = el.checked; U.render(); };
  H.ordClear = function () { U.ordF.ids = {}; U.render(); };
  H.ordPick = function () { var s = U.s, F = U.ordF; list(s).forEach(function (c) { if (O.check(s, c.id, F.goal)) return; if (O.gate(s, c.id, O.next(s, c.id, F.goal)).kind === 'ok') F.ids[c.id] = true; }); U.render(); };
  H.ordStart = function () { var s = U.s, F = U.ordF, el = $('ordCap'); if (el) F.cap = Math.max(0, +el.value || 0); var r = O.start(s, picked(F.ids).filter(function (id) { return !O.check(s, id, F.goal); }), F.goal, F.cap); if (r.ok) F.ids = {}; U.res(r); };
  H.ordStop = function (el) { U.res(O.stop(U.s, el.dataset.v, el.dataset.id)); };
  H.ordFor = function (el) { U.ordF.ids = {}; U.ordF.ids[el.dataset.v] = true; if (O.check(U.s, el.dataset.v, U.ordF.goal)) U.ordF.goal = 'ally'; var ids = U.ordF.ids; U.tab.dip = 'orders'; U.open('diplomacy'); U.ordF.ids = ids; U.render(); };
  H.ordList = function () { U.tab.dip = 'orders'; U.open('diplomacy'); };
  // Ülke dosyasındaki satır
  U.orderLine = function (s, c) {
    if (c.id === 'USA') return ''; var o = O.of(s, c.id); if (o) return '<div class="card small">Yakınlaşma emri sürüyor: hedef ' + E(O.GOALS[o.goal]) + '. ' + E(o.c[c.id].now || '') + ' ' + btn('Emirler', 'ordList', {}, null, 'sm sec') + '</div>';
    var bad = O.check(s, c.id, 'ally'); return '<div class="row small">' + btn('Yakınlaş emri ver', 'ordFor', { v: c.id }, bad, 'sm') + '<span class="muted">Ziyaret, anlaşma ve statü teklifini Dışişleri yapar.</span></div>';
  };

  // ================= 2. Hazır anlaşma paketleri =================
  U.packF = { id: 'b1', ids: {}, n: '' };
  U.packTab = function (s) {
    var F = U.packF, L = K.list(s), p = K.get(s, F.id) || L[0], mine = (s.packs || []).indexOf(p) >= 0; F.id = p.id;
    var h = '<div class="row">' + L.map(function (x) { return btn(E(x.name), 'packSel', { v: x.id }, null, 'sm ' + (x === p ? '' : 'sec')); }).join('') + '</div><div class="card"><div class="row"><b>' + E(p.name) + '</b><span class="muted small">' + (p.months ? CW.fmt(p.months / 12) + ' yıl' : 'süresiz') + '</span><span class="sp"></span>' + (mine ? btn('Paketi sil', 'packDel', { v: p.id }, null, 'sm danger') : '') + '</div><ul class="small">' + p.clauses.map(function (c) { return '<li>' + E(Dp.TYPES[c.type]) + (c.type === 'trade' ? ', düzey ' + c.lvl : c.amt ? ', ' + CW.fmt(c.amt) + ' mn $' : '') + (c.from === '*' ? ' (karşı taraf verir)' : '') + '</li>'; }).join('') + '</ul></div>';
    var R = list(s).map(function (c) { return { c: c, q: K.quote(s, p, c.id) }; }), can = R.filter(function (r) { return r.q.ok; }), not = R.filter(function (r) { return !r.q.ok && !r.q.have; }).sort(function (a, b) { return (b.q.total === undefined ? -999 : b.q.total) - (a.q.total === undefined ? -999 : a.q.total); }), have = R.filter(function (r) { return r.q.have; });
    var sel = can.filter(function (r) { return F.ids[r.c.id]; }), tot = CW.sum(sel, function (r) { return r.q.cost; }), im = K.impact(s, tot), foes = sel.filter(function (r) { return r.q.foe; });
    h += '<div class="row">' + btn('Seçilenlere teklif et (' + sel.length + ')', 'packOffer', {}, sel.length ? null : 'Kabul edecek en az bir ülke seçin') + btn('Kabul edeceklerin hepsini seç (' + can.length + ')', 'packAll', {}, can.length ? null : 'Kabul edecek ülke yok', 'sm sec') + btn('Seçimi temizle', 'packClear', {}, null, 'sm sec') + '</div><div class="small packsum">' + (sel.length ? 'Yıllık bedel: <b>' + (tot > 0 ? rub(tot) : 'yok') + '</b> · bütçe dengesi <b class="' + (im.over ? 'neg' : '') + '">' + sg(im.from) + ' → ' + sg(im.to) + ' milyar ₽</b>' + (im.over ? '<div class="neg">Bu seçim yıllık açığı ekonominin %' + CW.ek(CW.fmt(im.share * 100, 1), 'e') + ' çıkarır.</div>' : '') : 'Ülke seçilmedi. Seçtikçe yıllık bedel ve bütçe dengesi burada yazar.') + sel.map(function (r) { return U.cutLine(s, r.q.d); }).join('') + foes.map(function (r) { return '<div class="warnline"><b>Savaş uyarısı:</b> ' + E(r.q.foe) + '</div>'; }).join('') + '</div>' +
      '<table class="small pick"><tr><th></th><th>Ülke</th><th>Kabul durumu</th><th class="r nw">Yıllık bedel</th></tr>' + can.concat(not).map(function (r) { return '<tr><td>' + box('packPick', r.c.id, r.q.ok && F.ids[r.c.id], !r.q.ok) + '</td><td>' + link(r.c) + '</td><td class="' + (r.q.ok ? 'pos' : 'neg') + '">' + E(r.q.ok ? 'Kabul eder' : r.q.why) + (r.q.ok && r.q.skip ? ' <span class="muted">(zaten var olan ya da uygun olmayan ' + r.q.skip + ' madde çıkar)</span>' : '') + (r.q.foe ? '<div class="neg">Savaş uyarısı: ' + E(r.q.foe) + '</div>' : '') + '</td><td class="r">' + (r.q.cost > 0 ? rub(r.q.cost) : r.q.d ? 'yok' : '') + '</td></tr>'; }).join('') + '</table>' + (have.length ? '<p class="muted small">Maddeler zaten yürürlükte: ' + have.map(function (r) { return E(r.c.name); }).join(', ') + '</p>' : '') +
      '<p class="muted small">Kendi paketiniz için Anlaşma masasında taslağı hazırlayıp adıyla kaydedin.</p>';
    return h;
  };
  U.packSave = function (d) { return '<div class="row small"><input type="text" id="packName" maxlength="40" placeholder="Paket adı" aria-label="Paket adı" value="' + E(U.packF.n) + '" style="width:150px">' + btn('Paket olarak kaydet', 'packKeep', {}, d.clauses.length ? null : 'Madde yok', 'sm sec') + '<span class="muted">Sonra başka ülkelere tek tuşla önerirsiniz.</span></div>'; };
  H.packSel = function (el) { U.packF.id = el.dataset.v; U.packF.ids = {}; U.render(); };
  H.packPick = function (el) { U.packF.ids[el.dataset.v] = el.checked; U.render(); };
  H.packClear = function () { U.packF.ids = {}; U.render(); };
  H.packAll = function () { var s = U.s, p = K.get(s, U.packF.id); list(s).forEach(function (c) { var q = K.quote(s, p, c.id); if (q.ok && !q.foe) U.packF.ids[c.id] = true; }); U.render(); };
  H.packOffer = function () {
    var s = U.s, p = K.get(s, U.packF.id), tot = 0, ids = picked(U.packF.ids).filter(function (id) { var q = s.countries[id] && s.countries[id].alive && K.quote(s, p, id); if (q && q.ok) tot += q.cost; return q && q.ok; }), im = K.impact(s, tot);
    if (im.over && !U.conf('Bu seçim yılda ' + rub(tot) + ' tutar. Bütçe dengesi ' + sg(im.from) + ' → ' + sg(im.to) + ' milyar ₽ olur; açık ekonominin %' + CW.ek(CW.fmt(im.share * 100, 1), 'e') + ' çıkar. ' + ids.length + ' ülkeye yine de teklif edilsin mi?')) return;
    var r = K.offer(s, p.id, ids); if (r.ok) U.packF.ids = {}; U.res(r);
  };
  H.packKeep = function () { var r = K.save(U.s, $('packName').value, U.draft); if (r.ok) { U.packF.id = r.pack; U.packF.ids = {}; U.packF.n = ''; } else U.packF.n = $('packName').value; U.res(r); };
  H.packDel = function (el) { if (!U.conf('Paket silinsin mi? İmzalanmış anlaşmalar değişmez.')) return; U.res(K.remove(U.s, el.dataset.v)); };

  // ================= 3. Kuruluşlar =================
  U.orgOpen = {}; U.orgSel = {};
  U.orgInvites = function (s, o) {
    var R = list(s).filter(function (c) { return o.members.indexOf(c.id) < 0 && !s.colonies[c.id]; }).map(function (c) { return { c: c, w: Dp.orgWhy(s, c.id, o.id) }; });
    var can = R.filter(function (r) { return !r.w.blocked; }).sort(function (a, b) { return b.w.v - a.w.v; }), yes = can.filter(function (r) { return r.w.accept; }), no = R.filter(function (r) { return r.w.blocked; }), S = U.orgSel[o.id] || {}, sel = can.filter(function (r) { return S[r.c.id]; }), op = U.orgOpen[o.id];
    var h = '<div class="row"><b class="small">Davet edilebilecek ' + can.length + ' ülke, ' + yes.length + ' tanesi kabul eder</b><span class="sp"></span>' + btn('Kabul edeceklerin hepsini davet et (' + yes.length + ')', 'orgAll', { v: o.id }, yes.length ? null : 'Şu an kabul edecek ülke yok', 'sm') + btn(op ? 'Listeyi kapat' : 'Listeyi aç', 'orgToggle', { v: o.id }, null, 'sm sec') + '</div>';
    if (!op) return h;
    return h + (sel.length ? '<div class="row">' + btn('Seçilenleri davet et (' + sel.length + ')', 'orgSome', { v: o.id }, null, 'sm') + '</div>' : '') + '<table class="small pick"><tr><th></th><th>Ülke</th><th>Cevabı</th><th>Sebebi</th><th></th></tr>' + can.map(function (r) { return '<tr><td><input type="checkbox" data-c="orgPick" data-k="' + o.id + '" data-v="' + r.c.id + '"' + (S[r.c.id] ? ' checked' : '') + ' aria-label="' + E(r.c.name) + '"></td><td>' + link(r.c) + '</td><td class="' + (r.w.accept ? 'pos' : 'neg') + ' nw">' + (r.w.accept ? 'kabul eder' : 'reddeder') + ' (' + CW.sgn(r.w.v) + ')</td><td>' + E(r.w.why) + '</td><td class="r">' + btn('Davet et', 'orgInv2', { k: o.id, v: r.c.id }, null, 'sm sec') + '</td></tr>'; }).join('') + '</table>' +
      (no.length ? '<details><summary class="small">Şu an davet edilemeyenler (' + no.length + ')</summary><div class="small">' + no.map(function (r) { return E(r.c.name) + ' <span class="muted">(' + E(r.w.why) + ')</span>'; }).join('<br>') + '</div></details>' : '');
  };
  H.orgToggle = function (el) { U.orgOpen[el.dataset.v] = !U.orgOpen[el.dataset.v]; U.render(); };
  H.orgPick = function (el) { var S = U.orgSel[el.dataset.k] = U.orgSel[el.dataset.k] || {}; S[el.dataset.v] = el.checked; U.render(); };
  H.orgSome = function (el) { var k = el.dataset.v, r = Dp.inviteMany(U.s, k, picked(U.orgSel[k] || {})); U.orgSel[k] = {}; U.res(r); };
  H.orgAll = function (el) { var s = U.s, k = el.dataset.v, ids = list(s).filter(function (c) { return Dp.orgWhy(s, c.id, k).accept; }).map(function (c) { return c.id; }); U.res(Dp.inviteMany(s, k, ids)); };

  // ================= 4. Ülke dosyasındaki taslak =================
  // Başka ülkeye geçince yarım taslak kaybolmaz; ülke başına saklanır
  U.draftBy = {};
  U.draftFor = function (id) {
    var d = U.draft; if (d && d.parties.indexOf(id) >= 0) return d;
    if (d && d.clauses.length) U.draftBy[d.parties.filter(function (p) { return p !== 'SU'; })[0]] = d;
    U.dEval = null; U.cb = null; d = U.draftBy[id]; delete U.draftBy[id]; return (U.draft = d || { parties: ['SU', id], clauses: [], months: 60, name: '' });
  };
  U.draftOf = function (id) { var d = U.draft; return d && d.parties.indexOf(id) >= 0 ? d : U.draftBy[id] || null; };
  var key = function (cl) { var o = {}; Object.keys(cl).sort().forEach(function (k) { if (k !== 'special' && k !== 'phase' && cl[k] !== undefined) o[k] = cl[k]; }); return JSON.stringify(o); };
  U.inDraft = function (id, cl) { var d = U.draftOf(id), k = key(cl), n = -1; if (d) d.clauses.some(function (c, i) { if (key(c) === k) { n = i; return true; } return false; }); return n; };
  H.topic = function (el) {
    var s = U.s, id = el.dataset.id, tp = CW.World.profile(s, id).topics[+el.dataset.v]; if (!tp) return;
    U.draftFor(id); var i = U.inDraft(id, tp.cl); if (i >= 0) U.pruneDraft(function (c, j) { return j === i; }); else { var cl = CW.deep(tp.cl); delete cl.special; cl.phase = 0; U.draft.clauses.push(cl); }
    U.dEval = null; U.renderSide();
  };
  U.draftBar = function (s, id) {
    var d = U.draftOf(id), n = d ? d.clauses.length : 0; if (!n) return '<div class="dtray empty small"><b>Taslak boş.</b> <span class="muted">Yukarıdan madde ekleyin.</span></div>';
    var bad = Dp.validate(s, d), ev = bad ? null : Dp.evaluate(s, d), ks = ev ? Object.keys(ev) : [], ok = ev && ks.every(function (k) { return ev[k].accept; }), t = '';
    if (bad) t = '<span class="neg">Sunulamaz: ' + E(bad) + '</span>';
    else t = ks.map(function (k) { var r = ev[k], w = r.items.concat((r.mods || []).map(function (m) { return { why: m[0], v: m[1] }; })).sort(function (a, b) { return a.v - b.v; })[0]; return '<span class="' + (r.accept ? 'pos' : 'neg') + '">' + (ks.length > 1 || k !== id ? E(CW.cname(s, k)) + ' ' : '') + (r.accept ? 'kabul eder' : 'reddeder') + ' (' + CW.sgn(r.total) + ')</span>' + (!r.accept && w && w.v < 0 ? ' <span class="muted">' + E(w.why) + '</span>' : ''); }).join(', ');
    return '<div class="dtray small"><b>Taslak: ' + n + ' madde</b> · ' + t + (Dp.costOf(s, d).rows.length ? '' : ' · bütçeye yükü yok') + U.costLine(s, d) + U.draftStatus(s, d) + U.foeLine(s, d.parties) + '<div class="row">' + btn('Resmî teklif sun', 'dosPropose', { id: id }, bad || (ok ? null : 'Bu hâliyle reddedilir'), 'sm') + btn('Masayı aç', 'dosDesk', { id: id }, null, 'sm sec') + btn('Temizle', 'dosClear', { id: id }, null, 'sm sec') + '</div></div>';
  };
  H.dosPropose = function (el) { U.draftFor(el.dataset.id); var r = Dp.propose(U.s, U.draft); if (r.ok) { U.draft = null; U.dEval = null; } U.res(r); };
  H.dosDesk = function (el) { U.draftFor(el.dataset.id); U.dEval = Dp.validate(U.s, U.draft) ? null : Dp.evaluate(U.s, U.draft); U.tab.dip = 'editor'; U.open('diplomacy'); };
  H.dosClear = function (el) { U.draftFor(el.dataset.id); U.draft = null; U.dEval = null; U.renderSide(); };
  // Seçimler her açılışta boş başlar
  U.hook('open', function (id) { if (id === 'diplomacy') { U.ordF.ids = {}; U.packF.ids = {}; } });
  U.hook('setState', function () { U.draft = null; U.cb = null; U.dEval = null; U.draftBy = {}; U.ordF.ids = {}; U.packF.ids = {}; U.orgSel = {}; U.orgOpen = {}; });

  // ================= 5. Önemli bir şey olana kadar ilerlet =================
  U.until = null;
  U.runUntil = function () {
    var s = U.s; if (U.auto) return U.stopAuto(); if (!s || s.phase !== 'play') return;
    if (s.decisions.some(function (d) { return d.critical; })) { U.toast('Önce kritik dosyalara karar verin', 'bad'); U.checkDecisions(); return; }
    U.close(); $('review').hidden = true; U.until = { m: Pc.mark(s), n: 0, t: s.t }; U.auto = setInterval(U.untilStep, 300); U.renderTop();
  };
  U.untilStep = function () {
    var u = U.until, s = U.s; if (!u || $('modal').classList.contains('open') || CW.Stall.busy(s)) return;
    U.advance(); if (U.s !== s || s.phase !== 'play') return U.stopAuto();
    var R = Pc.why(s, u.m), n = s.t - u.t; if (!R.length && n < Pc.MAX && U.auto) return;
    if (!U.auto && U.momAuto) { U.momAuto = false; R.push({ k: 'mom', txt: 'Büyük bir an yaşandı' }); } // sahne kapanınca kendiliğinden sürmez
    U.stopAuto(); U.stopCard(R, n);
  };
  U.stopCard = function (R, n) {
    if ($('modal').classList.contains('open')) return; var one = R.length === 1 && /^decision:/.test(R[0].link || '') ? R[0].link.split(':')[1] : null;
    if (one) { U.toast((n ? n + ' ay ilerledi. ' : '') + R[0].txt); return U.decision(one); }
    if (U.cur) U.close(); var el = $('review');
    el.innerHTML = '<header><h2>' + CW.dayStr(U.s.t, U.s.day) + ': ' + (R.length ? 'ilerleme durdu' : 'önemli bir gelişme olmadı') + '</h2><button class="x sm" data-a="reviewClose" title="Kapat">' + CW.ICON('close', 14) + '</button></header><div class="rs"><p class="small">' + (n ? n + ' ay ilerledi.' : 'Ay tamamlanmadan durdu.') + '</p>' + U.invRows(CW.Loop.finished(U.s, U.s.t - 1)) + '<ul>' + R.slice(0, 8).map(function (r) { return '<li>' + (r.link ? '<a href="#" data-a="goLink" data-v="' + E(r.link) + '">' + E(r.txt) + '</a>' : E(r.txt)) + '</li>'; }).join('') + (R.length > 8 ? '<li>ve ' + (R.length - 8) + ' gelişme daha</li>' : '') + '</ul><div class="row">' + btn('İlerlemeyi sürdür', 'until', {}, null, 'sm') + '</div></div>';
    el.hidden = false;
  };
  H.until = function () { U.runUntil(); };
  U.hook('top', function () { var b = $('runBtn'); if (!b) return; var on = !!U.until; b.innerHTML = CW.ICON(on ? 'pause' : 'forward') + '<span class="lbl">' + (on ? 'Durdur' : 'Önemliye<span class="lk"> kadar</span>') + '</span>'; b.disabled = U.s.phase !== 'play' || (!!U.auto && !on); $('autoBtn').disabled = on; if (on) $('autoBtn').innerHTML = CW.ICON('play') + '<span class="lbl">Otomatik</span>'; });
  U.LOG_SKIP.push('goLink', 'until', 'ordGoal', 'ordSel', 'packSel', 'packPick', 'orgToggle', 'orgPick', 'topic', 'dosDesk', 'dosClear');
})();
