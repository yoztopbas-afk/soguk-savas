// V0.11 haritanın panellerdeki parçaları: tıklanan bölgenin satırı (yan panel) ve harita hız testi (Kayıt ve ayarlar).
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, Mp = CW.Map, Lg = CW.MapLogic, $ = function (id) { return document.getElementById(id); };
  // Bölgeyi masada istemek: sebep yoksa düğme nedenini yazar
  U.landAskBtn = function (s, id) {
    var La = CW.Land, o = La.owner(s, id), e = La.at(s, id), nm; if (!o || o === 'SU' && !(e && e.asil !== 'SU' && !e.riza) || !s.countries[o] || !s.countries[o].alive) return '';
    if (o === 'SU') { if (!s.countries[e.asil] || !s.countries[e.asil].alive) return ''; return ' ' + U.btn('Tanınmasını masada iste', 'landAsk', { v: id }, null, 'sm sec'); }
    var tie = La.tie(s, id, 'SU'), G = La.grounds(s, id, 'SU'); if (!tie && !G.length) return ''; nm = CW.cname(s, o); return ' ' + U.btn('Masada iste', 'landAsk', { v: id }, G.length ? null : nm + ' bu bölgeyi vermek için sebep görmüyor: talebimiz ya da eski bağımız yok, ülke zayıf da değil', 'sm sec');
  };
  H.landAsk = function (el) {
    var s = U.s, La = CW.Land, id = el.dataset.v, o = La.owner(s, id), e = La.at(s, id), p; if (o === 'SU') U.draft = { parties: ['SU', e.asil], clauses: [{ type: 'territory', from: e.asil, to: 'SU', terr: id, phase: 0 }], months: 60, name: La.name(s, id) + ' tanıma anlaşması' };
    else { p = La.price(s, id); U.draft = La.askDraft(s, id, p === null ? 1000 : p); } U.cb = null; U.dEval = CW.Diplomacy.evaluate(s, U.draft); U.tab.dip = 'editor'; U.open('diplomacy');
  };
  U.hook('side', function () {
    var s = U.s, r = Mp.rsel && Lg.region(Mp.rsel); if (!s || !r || CW.Land.piece(s, r.t, r.id) !== Mp.sel || !U.sideCur || ['country', 'republic', 'ussr', 'colony'].indexOf(U.sideCur.id) < 0) return;
    var L = Lg.regionLine(s, r.id); if (L) $('sbody').insertAdjacentHTML('afterbegin', '<div class="regl" id="regLine"><b>Bölge: ' + E(L.ad) + '.</b> ' + E(L.txt) + U.landAskBtn(s, r.id) + '</div>');
  });
  var RES = '';
  U.hook('render', function () {
    if (!U.cur || U.cur.id !== 'save') return;
    $('pbody').insertAdjacentHTML('beforeend', '<h3>Harita hız testi</h3>' + (Mp.gl
      ? '<p class="small">Yaklaşık 16 saniye sürer: haritayı 200 ek hatla iki kez aynı yoldan oynatır, önce ülke adları açık, sonra kapalı. Bitince iki satır sonuç burada yazar. Oyununuzu değiştirmez.</p><div class="row">' + U.btn('Hız testini başlat', 'mapBench', {}, null, 'sm sec') + (RES ? U.btn('Sonucu kopyala', 'mapBenchCopy', {}, null, 'sm sec') : '') + '</div><div class="small" id="benchOut" style="white-space:pre-line">' + E(RES) + '</div>'
      : '<p class="small">Bu tarayıcıda WebGL 2 ya da ekran kartı hızlandırması açık değil; yedek düz harita kullanılıyor. Hız testi yalnız yeni haritada çalışır.</p>'));
  });
  H.mapBench = function () { U.close(); U.stopAuto(); CW.MapGL.bench(function (txt) { RES = txt; U.open('save'); var o = $('benchOut'); if (o && o.scrollIntoView) o.scrollIntoView(); }); };
  H.mapBenchCopy = function () { U.copyText(RES, 'Sonuç'); };
})();
