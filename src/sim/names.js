// Ülke adları (V0.12): bağımsızlıkta ve yönetim değişince ad değişimi. Tablo src/data/names.js'te durur. Yalnız ad değişir; sayılara,
// ilişkilere ve rastgeleliğe dokunmaz. Yazılmış tarih satırları olduğu gibi kalır.
(function () {
  'use strict';
  var N = CW.Names = {}, SOL = { communist: 1, natleft: 1, relnat: 1, military: 1 };
  // Güney Rodezya: silahlı mücadele olmadan, solcu ya da milliyetçi olmayan bir yönetimle bağımsız olduysa azınlık yönetimidir.
  // Solcu ya da milliyetçi yönetim gelince ya da bağımsızlıktan sonraki bir değişimle demokrasiye geçince biter
  N.minority = function (s, c, armed) {
    if (c.gov === 'communist' || c.gov === 'natleft' || c.gov === 'relnat' || armed) return false;
    if ((s.wars || []).some(function (w) { return w.type === 'colonial' && (w.terr || []).some(function (x) { return x.id === c.id; }); })) return false;
    var f = c.flags && c.flags.newState; return !(c.gov === 'democracy' && f !== undefined && (c.govSince || 0) > f);
  };
  // Ülkenin bugün taşıması gereken ad; ülke tabloda yoksa ya da şart doğmadıysa null (yalnız okur)
  N.due = function (s, c, armed) {
    var x = CW.NAMES[c.id]; if (!x || x[2] === 'ad') return null;
    return x[2] === 'bag' || x[2] === 'sol' && SOL[c.gov] || x[2] === 'azin' && !N.minority(s, c, armed) ? x[1] : null;
  };
  N.old = function (s, id) { var x = CW.NAMES[id], c = s.countries[id]; return x && c && c.name === x[1] && x[0] !== x[1] ? x[0] : ''; };
  // Haritadaki başkent: { lon, lat, name } ya da null
  N.capital = function (s, id) {
    var x = CW.NAMES[id], c = s.countries[id]; if (!x || !x[3] || !c || !c.alive) return null;
    return { lon: x[3][0], lat: x[3][1], name: x[3][x[2] !== 'ad' && c.name === x[0] ? 2 : 3] };
  };
  // Süren anlaşma ve savaşların adındaki eski ad yenilenir; bitmiş kayıtlar yazıldığı gibi kalır
  var follow = function (s, a, b) {
    var f = function (o) { if (!o || !o.name) return; var i = o.name.indexOf(a), e = o.name.charAt(i + a.length); if (i >= 0 && e !== '\'' && o.name.indexOf(b) < 0) o.name = o.name.slice(0, i) + b + o.name.slice(i + a.length); };
    (s.treaties || []).forEach(function (t) { if (t.status === 'active') f(t); }); (s.wars || []).forEach(function (w) { if (w.active) f(w); });
  };
  N.set = function (s, c, name) { var a = c.name; c.name = name; follow(s, a, name); return a; };
  // Şartı doğmuş adları uygular; değişenleri [kod, eski, yeni] listesiyle döndürür. Oyuncunun ya da bir olayın verdiği başka ada dokunmaz
  N.sync = function (s) {
    var out = []; Object.keys(CW.NAMES).forEach(function (id) { var c = s.countries[id], x = CW.NAMES[id], n; if (!c || !c.alive || c.name !== x[0]) return; n = N.due(s, c); if (n && n !== c.name) out.push([id, N.set(s, c, n), n]); });
    return out;
  };
  N.month = function (s) { N.sync(s).forEach(function (x) { CW.hist(s, CW.ek(x[1], 'in') + ' yeni adı: ' + x[2] + '.', 1, 'world'); }); };
  // Arama: bugünkü ad, eski ad ve başkent adı; büyük küçük harf ve şapka ayırmaz
  var low = function (t) { return String(t).toLocaleLowerCase('tr').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u').replace(/ı/g, 'i'); };
  N.match = function (s, id, q) {
    q = low(q).trim(); if (!q) return true; var x = CW.NAMES[id], A = [CW.cname(s, id)]; if (x) A = A.concat([x[0], x[1], x[3][2], x[3][3]]); else if (CW.MAPLL && CW.MAPLL.cap[id]) A.push(CW.MAPLL.cap[id][2]);
    return A.some(function (a) { return low(a).indexOf(q) >= 0; });
  };
})();
