// V0.12.1: üçüncü güç merkezi ekranları. Yeni menü yok: Diplomasi → Ülkeler sekmesinin başında yol seçimi, Dünya güçleri ekranında üç blokun payı.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, Po = CW.Pole;
  U.blocBar = function (s) {
    var B = Po.blocs(s), C = Po.cur(s), n = C ? Po.name(s, C.id) : '', R = [['su', 'Sovyet bloku', 'su'], ['us', 'ABD bloku', 'us']].concat(C ? [['po', n + ' bloku', 'china']] : []).concat([['free', 'Bağlantısız', 'none']]);
    return '<div class="card" id="blocShare"><b>Dünya ekonomisinde blokların payı</b><div class="blocbar" role="img" aria-label="' + E(R.map(function (r) { return r[1] + ' yüzde ' + CW.fmt(B[r[0]] * 100); }).join(', ')) + '">' + R.map(function (r) { return '<i style="width:' + CW.round(B[r[0]] * 100, 2) + '%;background:' + CW.MapColor.C[r[2]] + '"></i>'; }).join('') + '</div><div class="blockey small">' + R.map(function (r) { return '<span><i style="background:' + CW.MapColor.C[r[2]] + '"></i>' + E(r[1]) + ' <b>%' + CW.fmt(B[r[0]] * 100, 1) + '</b></span>'; }).join('') + '</div><div class="muted small">Her ülke tek blokta sayılır.' + (C ? '' : ' Üçüncü bir güç merkezi yok.') + '</div></div>';
  };
  U.poleBlock = function (s) {
    var C = Po.cur(s); if (!C) return ''; var n = Po.name(s, C.id), L = Po.list(s), risk = Object.keys(C.al).filter(function (id) { return Po.risk(s, id); }), nm = function (A) { return A.slice(0, 6).map(function (id) { return CW.cname(s, id); }).join(', ') + (A.length > 6 ? ' ve ' + (A.length - 6) + ' ülke daha' : ''); }, cap = Po.capDef(s), wait = s.decisions.some(function (d) { return d.ev === 'pole_birth'; });
    var h = '<div class="card" id="poleBlock"><b>' + E(n) + ': üçüncü güç merkezi</b><div class="small">' + E(Po.why(s, C.id).replace(/^./, function (x) { return x.toLocaleUpperCase('tr'); })) + '.</div><div class="small">' + (L.length ? 'Blokundaki ülkeler: ' + E(nm(L)) + '. ' : 'Henüz kendi blokuna geçen ülke yok. ') + (risk.length ? '<b class="neg">Gitmek üzere olan ortaklarımız: ' + E(nm(risk)) + '.</b>' : '') + '</div>' + (C.ax ? '<div class="small">' + (C.ax === 'us' ? 'Washington ile birlikte hareket ediyor.' : 'Moskova\'ya yakın duruyor.') + '</div>' : '');
    h += '<div class="small">Yolumuz: <b>' + E(C.path ? Po.PATHS[C.path] : 'seçilmedi') + '</b>' + (C.path === 'race' ? ' <label>yılda en çok <input type="number" min="0" step="100" value="' + (C.cap || 0) + '" data-c="poleCap" aria-label="Yarış bütçesi" style="width:90px"> milyon $</label> <span class="muted">bu yıl harcanan ' + CW.fmt(C.capY === CW.year(s.t) ? C.used || 0 : 0) + ' milyon $</span>' : '') + '</div><details' + (U.poleOpen ? ' open' : '') + '><summary class="small">Yolu değiştir</summary>' +
      Object.keys(Po.PATHS).filter(function (k) { return k !== C.path; }).map(function (k) { var i = Po.pathInfo(s, k, cap); return '<div class="polepath"><div class="row"><b>' + E(Po.PATHS[k]) + '</b><span class="sp"></span>' + U.btn('Bu yola geç', 'polePath', { v: k }, wait ? 'Önce açık dosyayı yanıtlayın' : null, 'sm') + '</div><div class="small">' + E(i.now) + '</div><div class="small muted">' + E(i.later) + '</div></div>'; }).join('') + '</details></div>';
    return h;
  };
  H.polePath = function (el) { U.res(Po.setPath(U.s, el.dataset.v)); };
  H.poleCap = function (el) { U.res(Po.setCap(U.s, el.value)); };
})();
