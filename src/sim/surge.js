// V0.11.3: Washington'ın toplu yakınlaşmaya karşılığı (CW.Surge).
// Kısa sürede dünya ekonomisinin belirgin bir bölümü bize geçerse Washington, büyüklüğüyle orantılı bir karşı atak başlatır:
// yeni ortaklara yılda bir teklif götürür (rival_dossier dosyası). Teklifi bağımızdan ağır basan ve karşılık vermediğimiz ülke altı ay sonra bir basamak uzaklaşır. Washington bunun bedelini kendi büyümesinden öder.
// Ülke sayısına sınır yoktur; yavaş büyüyen ortaklık ya da küçük ülkeler tepki doğurmaz.
// Rastgelelik kullanmaz. Durum: s.surge = { w: {ülke: son etki ağırlığı}, in: [{ id, t, d }], on: { t, f, n, sh, ask: { t, ids } } | null }. Katsayılar CW.TUNE.surge.
(function () {
  'use strict';
  var S = CW.Surge = {}, T = function () { return CW.TUNE.surge; };
  var W = function (c) { return CW.Victory.SPHERE[c.suStatus] || 0; };
  var skip = function (s, c) { return !c || !c.alive || c.id === 'SU' || c.id === 'USA' || !s.rel[c.id] || /^INS_|^REB_/.test(c.id); };
  S.world = function (s) { return s.econ.gdp * 3.8 + s.us.gdp + CW.sum(Object.values(s.countries), function (c) { return c.alive && c.id !== 'USA' && c.id !== 'SU' ? c.gdp : 0; }); };
  S.init = function (s) { if (!s.surge || !s.surge.w) { s.surge = { w: {}, in: [], on: null }; Object.values(s.countries).forEach(function (c) { if (!skip(s, c)) s.surge.w[c.id] = W(c); }); } return s.surge; };
  // Listedeki d, etki ağırlığındaki aylık değişimdir ve eksi olabilir.
  // V0.11.4: pencere içindeki net değişim (bugünkü ağırlık eksi pencere başındaki ağırlık). Gidip dönen eski ortak yeni kazanılmış sayılmaz.
  S.net = function (s, win) { var D = {}, U = s.surge; if (U) U.in.forEach(function (x) { if (s.t - x.t < win) D[x.id] = (D[x.id] || 0) + x.d; }); return D; };
  S.won = function (s, win) { var D = S.net(s, win); return Object.keys(D).filter(function (id) { var c = s.countries[id]; return D[id] > 1e-9 && !skip(s, c) && W(c) > 0; }); };
  // Son iki yılda bize geçen payın dünya ekonomisine oranı
  S.share = function (s) {
    var U = s.surge; if (!U) return 0; var D = S.net(s, T().window);
    return CW.sum(S.won(s, T().window), function (id) { var c = s.countries[id]; return c.gdp * Math.min(D[id], W(c)); }) / S.world(s);
  };
  // Karşı atağın gücü (0: tepki yok, en çok T().max)
  S.force = function (sh) { return sh < T().from ? 0 : Math.min(T().max, sh / T().from); };
  S.on = function (s) { return s.surge && s.surge.on || null; };
  // Atağın hedefleri: yeni geçen ve hâlâ bizde olan ülkeler, bağı en zayıf olan önce
  S.targets = function (s) {
    var U = s.surge; if (!U) return [];
    return S.won(s, T().last).filter(function (id) { return s.countries[id].suStatus !== 'satellite'; }).sort(function (a, b) { return S.tie(s, a) - S.bid(s, a) - S.tie(s, b) + S.bid(s, b) || (a < b ? -1 : 1); });
  };
  // Teklifin ağırlığı ile bağımızın ağırlığı: ABD'ye güven, atağın gücü ve korumamıza duyulan kuşku; karşısında bize güven, bizde karşılanan ihtiyaç ve son karşı teklifimiz
  S.bid = function (s, id) { var o = S.on(s); return o ? s.rel[id].USA.trust * T().bidTrust + T().bid * o.f * (s.prot > 0.1 && CW.Influence.leans(s, id) ? 1 + CW.TUNE.prot.offer * s.prot : 1) : 0; };
  S.tie = function (s, id) { return s.rel[id].SU.trust * T().bidTrust + (CW.Needs ? CW.Needs.val(s, id) : 0) + T().ctr * CW.Influence.ctrNow(s, s.countries[id]); };
  S.isTarget = function (s, id) { return !!S.on(s) && S.targets(s).indexOf(id) >= 0; };
  S.atRisk = function (s, id) { return S.isTarget(s, id) && S.bid(s, id) > S.tie(s, id); };
  // Bir ülkede aylık baskı: ihtiyacı bizde olan, karşı teklif verdiğimiz ülkede yarıya iner; korumamızdan kuşku duyanda artar
  S.press = function (s, id) {
    var o = S.on(s), c = s.countries[id]; if (!o) return 0; var k = T().push * o.f;
    if (CW.Needs && CW.Needs.needy(s, id)) k *= 0.5; if (CW.Influence.ctrNow(s, c) > 0.5) k *= 0.5; if (s.prot > 0.1 && CW.Influence.leans(s, id)) k *= 1 + CW.TUNE.prot.offer * s.prot; return k;
  };
  // Emir ekranı için: seçilen ülkeler hedefe varırsa beklenen tepki
  S.preview = function (s, ids, goal) {
    var w = CW.Victory.SPHERE[goal] || 0, D = S.net(s, T().window), add = CW.sum(ids, function (id) { var c = s.countries[id]; var n = D[id] || 0; return skip(s, c) || w <= W(c) ? 0 : c.gdp * (Math.max(0, n + w - W(c)) - Math.max(0, n)); }) / S.world(s), sh = S.share(s) + add;
    return { add: add, share: sh, f: S.force(sh) };
  };
  S.word = function (f) { return f >= 3 ? 'çok sert' : f >= 2 ? 'sert' : f > 0 ? 'ölçülü' : 'yok'; };
  S.month = function (s) {
    if (!s.surge) { S.init(s); return; } var U = s.surge, t = T();
    Object.values(s.countries).forEach(function (c) { if (skip(s, c)) return; var v = W(c), o = U.w[c.id]; U.w[c.id] = v; if (o !== undefined && v !== o) U.in.push({ id: c.id, t: s.t, d: CW.round(v - o, 2) }); });
    U.in = U.in.filter(function (x) { return s.t - x.t < t.last; });
    var sh = S.share(s), f = S.force(sh), o = U.on;
    if (o && s.t - o.t >= t.last) { U.on = o = null; CW.note(s, 'diplomacy', 'Washington karşı atağı bitirdi', 'Kongre ek yardım bütçesini uzatmadı. Yanımızda kalan ortaklar için baskı olağan düzeye indi.', 'power'); }
    if (f > 0 && (!o || f > o.f + 0.5)) {
      var n = S.won(s, t.window).length, grow = !!o;
      if (!grow) { CW.tens(s, t.tens * f); s.us.hawk = Math.min(0.8, s.us.hawk + t.hawk * f); }
      U.on = { t: s.t, f: CW.round(f, 2), n: n, sh: CW.round(sh, 4) };
      var tx = 'Son iki yılda ' + n + ' ülke, dünya ekonomisinin ' + CW.ek('%' + CW.fmt(sh * 100, 1), 'i') + ' ile bize yaklaştı. Washington bu büyüklükle orantılı (' + S.word(f) + ') ek yardım ve baskı bütçesi ayırdı; üç yıl sürer. Her yıl bağı zayıf ortaklara teklif götürecek; karşılık vermediğimiz ülke altı ay sonra bir basamak uzaklaşır. En zayıf bağlar: ' + S.targets(s).slice(0, 5).map(function (id) { return CW.cname(s, id); }).join(', ') + '. Bize muhtaç ve güvenen ülkeler etkilenmez.';
      CW.note(s, 'diplomacy', grow ? 'Washington karşı atağı büyüttü' : 'Washington karşı atağa geçti', tx, 'power');
      if (!grow) { CW.hist(s, 'Washington, Moskova\'ya hızla yaklaşan ülkelere karşı atak başlattı.', 2, 'diplomacy'); CW.news(s, 'Washington dünya çapında yeni yardım programını açıkladı', { su: 'Emperyalizm, halkların özgür seçimini dolarla satın almaya çalışıyor.', west: 'Özgür dünya, Moskova\'nın hızlı yayılmasına cevap veriyor.', nam: 'İki süper gücün teklif yarışı küçük ülkelere pazarlık gücü veriyor.' }, 2, 'diplomacy'); }
      o = U.on;
    }
    if (!o) return;
    var L = S.targets(s); if (!L.length) return;
    L.forEach(function (id) { var k = S.press(s, id), r = s.rel[id]; r.USA.trust = CW.clamp(r.USA.trust + k, -100, 100); r.SU.trust = CW.clamp(r.SU.trust - k * t.pull, -100, 100); });
    s.us.gdp *= 1 - t.cost * o.f / 12;
    // Yıllık teklif turu ve altı ay sonra sonucu
    // V0.11.6: sırası gelen tur kriz yüzünden bir yıl atlanmaz, kriz bitince gelir; sonraki tur ondan en az bir yıl sonradır
    if ((s.t - o.t) % 12 === t.first) o.due = 1;
    if (o.due && !s.crisis && !(o.ask && s.t - o.ask.t < 12)) {
      delete o.due;
      var ask = L.filter(function (id) { return S.atRisk(s, id); }).slice(0, t.top); if (!ask.length) return;
      o.ask = { t: s.t, ids: ask }; CW.Influence.rivalMonth(s, ask);
    } else if (o.ask && !o.ask.done && s.t - o.ask.t >= t.wait) {
      o.ask.done = 1; var gone = [];
      o.ask.ids.forEach(function (id) {
        var c = s.countries[id], x = c && c.flags && c.flags.ctr; if (x && x.t >= o.ask.t || !S.atRisk(s, id)) return;
        var to = { dependent: 'ally', ally: 'strategic', strategic: 'econ', econ: 'none' }[c.suStatus]; if (!to) return;
        CW.Needs.drop(s, c, to, 'Washington\'ın karşı atağında daha iyi teklif aldı'); if (to !== 'none') c.flags.stDropOk = true; gone.push(CW.cname(s, id) + ' (' + (to === 'none' ? 'ortaklık bitti' : CW.World.statusName(to).toLocaleLowerCase('tr')) + ')');
      });
      if (gone.length) { CW.hist(s, 'Washington\'ın karşı atağında uzaklaşanlar: ' + gone.join(', ') + '.', 2, 'diplomacy'); CW.note(s, 'diplomacy', 'Karşı atak: ' + gone.length + ' ortak uzaklaştı', gone.join(', ') + '. Bağları zayıftı ve teklife karşılık vermedik. İlişki düzelince yeniden yakınlaşabilirler.', 'power', true); }
    }
  };
})();
