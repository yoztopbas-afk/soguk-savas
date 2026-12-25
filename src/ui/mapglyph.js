// V0.11 harf dokusu: her harf bir kez C×C piksellik hücreye basılır. İki kanal: R harf kenarına uzaklık (yakında keskin yazı ve
// kontur), G düz kaplama (uzakta, küçük yazıda daha temiz). Yalnız çizim içindir; ekran kartına ui/mapgl.js yükler.
(function () {
  'use strict';
  var C = 128, E = 80, PAD = 10, INF = 1e20, cx = null, f = new Float64Array(C), v = new Uint16Array(C), z = new Float64Array(C + 1);
  var M = CW.MapGlyph = { C: C, E: E, PAD: PAD, STYLE: { n: '', b: '700 ', i: 'italic ' } };
  // Tek satır ya da sütun için kare uzaklık (Felzenszwalb–Huttenlocher)
  var line = function (g, o, st) {
    var q, k = 0, s; v[0] = 0; z[0] = -INF; z[1] = INF; for (q = 0; q < C; q++) f[q] = g[o + q * st];
    for (q = 1; q < C; q++) { do { s = (f[q] - f[v[k]] + q * q - v[k] * v[k]) / (q - v[k]) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    for (q = 0, k = 0; q < C; q++) { while (z[k + 1] < q) k++; g[o + q * st] = f[v[k]] + (q - v[k]) * (q - v[k]); }
  };
  var edt = function (g) { for (var i = 0; i < C; i++) line(g, i, C); for (i = 0; i < C; i++) line(g, i * C, 1); };
  // Kaplama (0–255) → iki kanallı hücre
  M.field = function (al) {
    var n = C * C, out = new Float64Array(n), inn = new Float64Array(n), r = new Uint8Array(n * 2), i, a, d;
    for (i = 0; i < n; i++) { a = al[i] / 255; d = 0.5 - a; out[i] = a >= 1 ? 0 : a <= 0 ? INF : Math.max(0, d) * Math.max(0, d); inn[i] = a >= 1 ? INF : a <= 0 ? 0 : Math.max(0, -d) * Math.max(0, -d); }
    edt(out); edt(inn);
    for (i = 0; i < n; i++) { d = Math.sqrt(out[i]) - Math.sqrt(inn[i]); r[i * 2] = Math.max(0, Math.min(255, Math.round((0.5 - d / (2 * PAD)) * 255))); r[i * 2 + 1] = al[i]; }
    return r;
  };
  M.make = function (ch, style, font) {
    if (!cx) { var c = document.createElement('canvas'); c.width = c.height = C; cx = c.getContext('2d', { willReadFrequently: true }); }
    cx.clearRect(0, 0, C, C); cx.font = M.STYLE[style] + E + 'px ' + font; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText(ch, C / 2, C / 2);
    var im = cx.getImageData(0, 0, C, C).data, al = new Uint8Array(C * C); for (var i = 0; i < al.length; i++) al[i] = im[i * 4 + 3];
    return M.field(al);
  };
})();
