// V0.11 harita geometrisi: çözme, üçgenleme, tıklama ve ülke adının yeri. DOM gerektirmez (testler Node'da çalışır).
// Parça = oyundaki toprak kodu + varsa bölge. Parçanın kime ait olduğu her zaman oyunun durumundan (s.terr, s.colonies) okunur;
// burada sahiplik saklanmaz. Boylam 180'i geçebilir (Çukotka, Fiji); tıklama 360 derece kaydırarak da dener.
(function () {
  'use strict';
  var Gm = CW.MapGeo = {}, RAD = Math.PI / 180, TAU = 2 * Math.PI;
  Gm.RAD = RAD;
  Gm.wrap = function (x) { return x - TAU * Math.round(x / TAU); };

  // ---------- Çözme ----------
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  var b16 = Gm.b16 = function (s) {
    var inv = new Uint8Array(128), i, n = s.length, pad = s.charAt(n - 1) === '=' ? (s.charAt(n - 2) === '=' ? 2 : 1) : 0;
    for (i = 0; i < 64; i++) inv[ABC.charCodeAt(i)] = i;
    var out = new Uint8Array(n / 4 * 3 - pad), p = 0;
    for (i = 0; i < n; i += 4) {
      var v = inv[s.charCodeAt(i)] << 18 | inv[s.charCodeAt(i + 1)] << 12 | inv[s.charCodeAt(i + 2)] << 6 | inv[s.charCodeAt(i + 3)];
      out[p++] = v >> 16; if (p < out.length) out[p++] = v >> 8 & 255; if (p < out.length) out[p++] = v & 255;
    }
    return new Int16Array(out.buffer, 0, out.length >> 1);
  };
  // PC: parçalar, LN: çizgiler (a ve b yanındaki parçalar; b < 0 kıyı), RG: bölgeler, TP: toprak → parça sıraları
  Gm.load = function () {
    if (Gm.PC) return Gm;
    var G = CW.GEO, q = G.q, D = b16(G.p), p = 0, PC = [], RG = Gm.RG = {}, TP = Gm.TP = {}, RP = Gm.RP = {};
    (CW.REGIONS || []).forEach(function (r) { RG[r.id] = r; });
    G.m.forEach(function (m, i) {
      var pc = { i: i, t: m[0], r: m[1], lon: m[2], lat: m[3], a: m[4], polys: [] }, n = D[p++];
      while (n--) {
        var r = D[p++], rings = [];
        while (r--) { var k = D[p++], ring = new Float32Array(k * 2); for (var j = 0; j < k * 2; j++) ring[j] = D[p++] / q; rings.push(ring); }
        var R = rings[0], a = 999, b = 999, c = -999, d = -999;
        for (j = 0; j < R.length; j += 2) { if (R[j] < a) a = R[j]; if (R[j] > c) c = R[j]; if (R[j + 1] < b) b = R[j + 1]; if (R[j + 1] > d) d = R[j + 1]; }
        pc.polys.push({ b: [a, b, c, d], r: rings });
      }
      if (pc.lon === null) { var bb = pc.polys[0].b; pc.lon = (bb[0] + bb[2]) / 2; pc.lat = (bb[1] + bb[3]) / 2; pc.a = 0; } // Cebelitarık: alanı yok, yalnız nokta
      PC.push(pc); (TP[pc.t] = TP[pc.t] || []).push(i); if (pc.r) RP[pc.r] = i;
    });
    var L = b16(G.l), LN = []; p = 0;
    while (p < L.length) {
      var A = L[p++], B = L[p++], cnt = L[p++], seg = [], x0 = 0, y0 = 0;
      for (var i = 0; i < cnt; i++) {
        var x = L[p++] / q * RAD, y = L[p++] / q * RAD;
        if (i && !(Math.abs(Math.abs(x0) - Math.PI) < 0.001 && Math.abs(Math.abs(x) - Math.PI) < 0.001) && Math.abs(x0 - x) < Math.PI) seg.push(x0, y0, x, y);
        x0 = x; y0 = y;
      }
      LN.push({ a: A, b: B, s: new Float32Array(seg) });
    }
    Gm.PC = PC; Gm.LN = LN; Gm.anc = {};
    Object.keys(TP).forEach(function (t) { var best = null, area = 0; TP[t].forEach(function (i) { area += PC[i].a; if (!best || PC[i].a > best.a) best = PC[i]; }); Gm.anc[t] = { lon: best.lon, lat: best.lat, a: area }; });
    return Gm;
  };
  // Toprağın bütün parçalarını saran kutu (derece)
  // Toprağın ya da kayıtlı bölgenin parçaları ve yazı/işaret noktası
  Gm.of = function (t) { return Gm.TP[t] || (Gm.RP[t] !== undefined ? [Gm.RP[t]] : []); };
  Gm.at0 = function (t) { if (Gm.anc[t]) return Gm.anc[t]; var i = Gm.RP[t]; return i === undefined ? null : { lon: Gm.PC[i].lon, lat: Gm.PC[i].lat, a: Gm.PC[i].a }; };
  Gm.box = function (t) {
    var a = 999, b = 999, c = -999, d = -999;
    Gm.of(t).forEach(function (i) { Gm.PC[i].polys.forEach(function (P) { a = Math.min(a, P.b[0]); b = Math.min(b, P.b[1]); c = Math.max(c, P.b[2]); d = Math.max(d, P.b[3]); }); });
    return [a, b, c, d];
  };
  // Üçgenler (radyan) ve her köşenin parçası. Uzun kenar bölünür; yoksa kürede düz kesik görünür.
  Gm.tris = function () {
    var pos = [], id = [];
    var sub = function (ax, ay, bx, by, cx, cy, i) {
      var x = Math.hypot(ax - bx, ay - by), y = Math.hypot(bx - cx, by - cy), z = Math.hypot(cx - ax, cy - ay), m = Math.max(x, y, z), kx, ky;
      if (m < 6) { pos.push(ax * RAD, ay * RAD, bx * RAD, by * RAD, cx * RAD, cy * RAD); id.push(i, i, i); return; }
      if (m === x) { kx = (ax + bx) / 2; ky = (ay + by) / 2; sub(ax, ay, kx, ky, cx, cy, i); sub(kx, ky, bx, by, cx, cy, i); }
      else if (m === y) { kx = (bx + cx) / 2; ky = (by + cy) / 2; sub(ax, ay, bx, by, kx, ky, i); sub(ax, ay, kx, ky, cx, cy, i); }
      else { kx = (cx + ax) / 2; ky = (cy + ay) / 2; sub(ax, ay, bx, by, kx, ky, i); sub(kx, ky, bx, by, cx, cy, i); }
    };
    Gm.PC.forEach(function (pc, i) {
      pc.polys.forEach(function (P) {
        var fl = [], h = [];
        P.r.forEach(function (r, j) { if (j) h.push(fl.length / 2); for (var k = 0; k < r.length; k++) fl.push(r[k]); });
        var T = CW.earcut(fl, h);
        for (var q = 0; q < T.length; q += 3) sub(fl[T[q] * 2], fl[T[q] * 2 + 1], fl[T[q + 1] * 2], fl[T[q + 1] * 2 + 1], fl[T[q + 2] * 2], fl[T[q + 2] * 2 + 1], i);
      });
    });
    return { pos: new Float32Array(pos), id: new Float32Array(id) };
  };

  // ---------- Tıklama ----------
  var inRing = function (r, x, y) { var k = false; for (var i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) k = !k; return k; };
  Gm.inPiece = function (i, x, y) {
    return Gm.PC[i].polys.some(function (P) {
      if (x < P.b[0] || x > P.b[2] || y < P.b[1] || y > P.b[3] || !inRing(P.r[0], x, y)) return false;
      for (var h = 1; h < P.r.length; h++) if (inRing(P.r[h], x, y)) return false;
      return true;
    });
  };
  var at1 = function (x, y) { for (var i = 0; i < Gm.PC.length; i++) if (Gm.inPiece(i, x, y)) return i; return -1; };
  // Derece cinsinden nokta → parça sırası (yoksa −1)
  Gm.at = function (lon, lat) { var i = at1(lon, lat); if (i < 0) i = at1(lon + 360, lat); if (i < 0) i = at1(lon - 360, lat); return i; };
  // Parçanın kesin içinde bir nokta (test ve küçük yerler için): en geniş yatay kesitin ortası
  Gm.inside = function (i) {
    var best = null;
    Gm.PC[i].polys.forEach(function (P) {
      for (var j = 1; j < 24; j++) {
        var y = P.b[1] + (P.b[3] - P.b[1]) * j / 24 + 1e-5, X = [];
        P.r.forEach(function (r) { for (var a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if ((r[a + 1] > y) !== (r[b + 1] > y)) X.push(r[a] + (y - r[a + 1]) * (r[b] - r[a]) / (r[b + 1] - r[a + 1])); });
        X.sort(function (u, v) { return u - v; });
        for (var a = 0; a + 1 < X.length; a += 2) if (!best || X[a + 1] - X[a] > best[2]) best = [(X[a] + X[a + 1]) / 2, y, X[a + 1] - X[a]];
      }
    });
    return best;
  };

  // ---------- Sahiplik ----------
  // Haritada tek ad taşıyan birim: devlet, sömürge (kendi adıyla) ya da ana ülkeden uzak Grönland
  // V0.11.4: başkasının elindeki bölge yeni sahibinindir; işgal altındaki ve deniz aşırı yönetilen yer kendi adıyla yazılır (sahibinin adı oraya kaymaz)
  Gm.key = function (s, t, r) { var o = s.terr[t], e = r && CW.Land.at(s, r), q = CW.Land.at(s, t); if (e) return e.kol || e.st === 'isgal' ? 'reg:' + r : e.o; if (q && q.st === 'isgal') return 'reg:' + t; if (!o) return 'x:' + t; return s.colonies[t] ? 'col:' + t : t === 'GRL' && o !== 'GRL' ? 'far:' + t : o; };
  Gm.owners = function (s) { return Gm.PC.map(function (p) { return p.t === 'x' ? 'x:' + p.i : Gm.key(s, p.t, p.r); }); };

  // ---------- Ülke adı ----------
  // Ülkenin içine sığan en büyük yazı aranır: önce ortada olması, sonra büyüklük, sonra yataylık. Yer elle yazılmaz.
  // SSCB ve ABD (big) en çok 10 derece eğilir ve ortadan az ayrılır. cap ([boylam, enlem]): başkent; ad onun üstüne gelmez.
  // w(harf, kalın): harfin genişliği / yazı boyu. Dönen: s boy (derece), x,y merkez (döndürülmüş eksende), cs,sn eğim, k boylam ölçeği, sp harf arası
  var ringArea = function (r) { var A = 0, x = 0, y = 0; for (var i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { var k = r[j] * r[i + 1] - r[i] * r[j + 1]; A += k; x += (r[i] + r[j]) * k; y += (r[i + 1] + r[j + 1]) * k; } return A ? [Math.abs(A / 2), x / 3 / A, y / 3 / A] : [0, r[0], r[1]]; };
  Gm.place = function (nm, idx, big, w, cap) {
    var a = place(nm, idx, big, w), b = a && cap ? place(nm, idx, big, w, cap) : null; return b && b.s >= a.s * 0.5 ? b : a; // başkente yer açmak yazıyı yarıdan çok küçültüyorsa vazgeçilir
  };
  var place = function (nm, idx, big, w, cap) {
    var ps = idx.map(function (i) { return Gm.PC[i]; }), P = [], ln = nm.split(''), su = big === 'SU', fw = big ? 0.94 : 0.84; // fw: enin yazıya düşen payı
    ps.forEach(function (p) { p.polys.forEach(function (q) { if (q.b[2] - q.b[0] > 0.4 || ps.length === 1) P.push(q); }); });
    if (!P.length || !ln.length) return null;
    var W0 = ln.reduce(function (a, ch) { return a + w(ch, !!big); }, 0);
    var AR = P.map(function (p) { return ringArea(p.r[0]); }), mx = AR.reduce(function (a, b) { return b[0] > a[0] ? b : a; }); if (!mx[0]) return null;
    // Uzaktaki parça (Alaska, denizaşırı ada) ağırlık merkezine katılmaz
    var A = 0, gx = 0, gy = 0; AR.forEach(function (q) { if (su || Math.hypot(q[1] - mx[1], q[2] - mx[2]) < Math.sqrt(mx[0]) * 1.3) { A += q[0]; gx += q[1] * q[0]; gy += q[2] * q[0]; } }); gx /= A; gy /= A;
    var k = Math.cos((su ? 60 : gy) * RAD), len = Math.sqrt(A * k), K = [], top = 0, N = 44;
    for (var th = big ? -10 : -60; th <= (big ? 10 : 60); th += big ? 5 : 10) {
      var cs = Math.cos(th * RAD), sn = Math.sin(th * RAD), y0 = 1e9, y1 = -1e9;
      var RR = P.map(function (p, q) {
        return p.r.map(function (r, h) {
          var o = [], st = Math.max(1, Math.floor(r.length / 600)) * 2;
          for (var i = 0; i < r.length; i += st) { var x = r[i] * k, y = r[i + 1], v = -x * sn + y * cs; o.push(x * cs + y * sn, v); if (!h && AR[q][0] >= mx[0] * 0.2) { if (v < y0) y0 = v; if (v > y1) y1 = v; } }
          return o;
        });
      });
      var dy = (y1 - y0) / N, S = [], X0 = gx * k * cs + gy * sn, Y0 = -gx * k * sn + gy * cs, j;
      // Her kenar yalnız kestiği satırlara yazılır (satır başına bütün kenarları taramaktan çok daha hızlı)
      var rows = []; for (j = 0; j <= N; j++) rows.push([]);
      RR.forEach(function (p) {
        var X = {};
        p.forEach(function (r) {
          for (var i = 0, q = r.length - 2; i < r.length; q = i, i += 2) {
            var ya = r[i + 1], yb = r[q + 1]; if (ya === yb) continue;
            for (var m = Math.max(0, Math.ceil((Math.min(ya, yb) - y0) / dy) - 1), e = Math.min(N, Math.floor((Math.max(ya, yb) - y0) / dy) + 1); m <= e; m++) { var y = y0 + dy * m; if ((ya > y) !== (yb > y)) (X[m] = X[m] || []).push(r[i] + (y - ya) * (r[q] - r[i]) / (yb - ya)); }
          }
        });
        Object.keys(X).forEach(function (m) { var L = X[m].sort(function (u, v) { return u - v; }); for (var i = 0; i + 1 < L.length; i += 2) rows[m].push([L[i], L[i + 1]]); });
      });
      rows.forEach(function (I) {
        var M = []; I.sort(function (u, v) { return u[0] - v[0]; });
        I.forEach(function (v) { var z = M[M.length - 1]; if (z && v[0] - z[1] < 0.05) z[1] = Math.max(z[1], v[1]); else M.push([v[0], v[1]]); });
        S.push(M);
      });
      if (cap) { var gap = Math.min(0.8, 0.08 * len), px = cap[0] * k * cs + cap[1] * sn, py = -cap[0] * k * sn + cap[1] * cs; S = S.map(function (I, m) { if (Math.abs(y0 + dy * m - py) > Math.max(gap, dy * 0.6)) return I; var o = []; I.forEach(function (v) { if (v[1] <= px - gap || v[0] >= px + gap) o.push(v); else { if (v[0] < px - gap) o.push([v[0], px - gap]); if (v[1] > px + gap) o.push([px + gap, v[1]]); } }); return o; }); }
      for (j = 0; j <= N; j++) {
        if ((N - j) * dy * 0.72 < top * 0.5) break;
        var cur = S[j];
        for (var d = 1; j + d <= N && cur.length; d++) {
          var nx = [], T = S[j + d];
          for (var a = 0; a < cur.length; a++) for (var b = 0; b < T.length; b++) { var lo = Math.max(cur[a][0], T[b][0]), hi = Math.min(cur[a][1], T[b][1]); if (hi > lo && (hi - lo) * fw / W0 >= top * 0.5) nx.push([lo, hi]); } // yarı boyun altı aday olamaz
          cur = nx;
          for (a = 0; a < cur.length; a++) { var wd = cur[a][1] - cur[a][0], z = Math.min(d * dy * 0.72, wd * fw / W0); if (z < top * 0.5) continue; if (z > top) top = z; K.push([z, wd, cur[a][0], cur[a][1], y0 + dy * j, y0 + dy * (j + d), cs, sn, th, X0, Y0]); }
        }
      }
    }
    var best = null, cl = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
    K.forEach(function (q) {
      if (q[0] < top * 0.5) return;
      var s = Math.min(q[0], top * (big ? 0.98 : 0.88)), hw = W0 * s / 2 + q[1] * (big ? 0.02 : 0.06), hh = s * 0.62;
      var x = q[2] + hw > q[3] - hw ? (q[2] + q[3]) / 2 : cl(q[9], q[2] + hw, q[3] - hw), y = q[4] + hh > q[5] - hh ? (q[4] + q[5]) / 2 : cl(q[10], q[4] + hh, q[5] - hh);
      var v = s / top - Math.abs(q[8]) / 130 - (big ? 2.5 : 1.5) * Math.hypot(x - q[9], y - q[10]) / len;
      if (!best || v > best.v) best = { v: v, s: s, x: x, y: y, cs: q[6], sn: q[7], w: 2 * Math.min(x - q[2], q[3] - x) };
    });
    if (!best) return null;
    return { nm: nm, big: !!big, s: best.s, x: best.x, y: best.y, cs: best.cs, sn: best.sn, k: k, sp: Math.min(0.55, Math.max(0, (best.w * fw / best.s - W0) / Math.max(1, ln.length - 1) * 0.7)) };
  };
  // Yazı ekseni → derece
  Gm.unrot = function (l, a, b) { return [(a * l.cs - b * l.sn) / l.k, a * l.sn + b * l.cs]; };
  // İşaret yeri (savaş, üs, risk): toprağın içinde; sınırdan, ülke adından ve başkentten en uzak nokta. Sabittir, yakınlaşınca oynamaz.
  Gm.spot = function (t, l, cap) {
    var a = Gm.at0(t), b = Gm.box(t), n = 16, k = Math.cos(a.lat * RAD), P = [], O = [], i, j, best = null, ps = Gm.of(t);
    for (i = -1; i <= n; i++) for (j = -1; j <= n; j++) { var x = b[0] + (b[2] - b[0]) * (i + 0.5) / n, y = b[1] + (b[3] - b[1]) * (j + 0.5) / n; (ps.some(function (q) { return Gm.inPiece(q, x, y); }) ? P : O).push([x * k, y]); }
    P.push([a.lon * k, a.lat]);
    P.forEach(function (p) {
      var d = 99, q; for (q = 0; q < O.length; q++) d = Math.min(d, Math.hypot(O[q][0] - p[0], O[q][1] - p[1]));
      if (cap) d = Math.min(d, Math.hypot(cap[0] * k - p[0], cap[1] - p[1]));
      if (l) { var X = p[0] / k * l.k * l.cs + p[1] * l.sn, Y = -p[0] / k * l.k * l.sn + p[1] * l.cs, dx = Math.max(0, Math.abs(X - l.x) - l.w / 2), dy = Math.max(0, Math.abs(Y - l.y) - l.s * 0.45); d = Math.min(d, Math.hypot(dx, dy)); }
      if (!best || d > best[2] + 1e-6) best = [p[0] / k, p[1], d];
    });
    return { lon: best[0], lat: best[1] };
  };
  // Harflerin köşeleri (derece): taşma ölçümü ve çizim aynı yerleşimi kullanır
  Gm.glyphs = function (l, w) {
    var ln = l.nm.split(''), W = ln.map(function (c) { return w(c, l.big); }), tot = -l.sp, u, out = []; W.forEach(function (a) { tot += a + l.sp; }); u = -tot / 2;
    l.w = tot * l.s; // yazının bütün eni (derece)
    ln.forEach(function (c, i) { out.push({ c: c, x: l.x + (u + W[i] / 2) * l.s, w: W[i] * l.s }); u += W[i] + l.sp; });
    return out;
  };
})();
