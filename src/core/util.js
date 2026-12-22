// Ortak çekirdek: ad alanı, deterministik RNG, yardımcılar
var CW = (typeof CW !== 'undefined') ? CW : {};
(function () {
  'use strict';
  CW.VERSION = '0.10';
  // mulberry32 — durum oyun kaydında tutulur, böylece kayıt/yükleme deterministiktir
  CW.rng = function (s) {
    var t = (s.rng = (s.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  CW.rnd = function (s, a, b) { return a + (b - a) * CW.rng(s); };
  CW.chance = function (s, p) { return CW.rng(s) < p; };
  CW.pick = function (s, arr) { return arr[Math.floor(CW.rng(s) * arr.length)]; };
  CW.gauss = function (s) { var u = CW.rng(s) || 1e-9, v = CW.rng(s); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  CW.hashStr = function (str) { var h = 2166136261 >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  CW.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  CW.lerp = function (a, b, t) { return a + (b - a) * t; };
  CW.sum = function (arr, f) { var t = 0; for (var i = 0; i < arr.length; i++) t += f ? f(arr[i]) : arr[i]; return t; };
  var P10 = [1, 10, 100, 1000, 10000, 100000, 1000000];
  CW.round = function (v, d) { var m = P10[d || 0] || Math.pow(10, d || 0); return Math.round(v * m) / m; };
  CW.sig = function (x) { return 1 / (1 + Math.exp(-x)); };

  CW.MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  CW.dateStr = function (t) { var y = 1953 + Math.floor((t + 2) / 12), m = (t + 2) % 12; return CW.MONTHS[m] + ' ' + y; };
  CW.dayStr = function (t, d) { return (d ? d + ' ' : '') + CW.dateStr(t); };
  CW.year = function (t) { return 1953 + Math.floor((t + 2) / 12); };
  CW.monthOf = function (t) { return (t + 2) % 12; }; // 0=Ocak
  // V0.9: biçimlendirici önbellekte (toLocaleString her çağrıda yeni biçimlendirici kurar; aylık hesabın ~%20'si buydu). Çıktı aynı.
  var NF = {};
  CW.fmt = function (v, d) { if (v === undefined || v === null || isNaN(v)) return '—'; d = d || 0; var f = NF[d] || (NF[d] = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })); return f.format(Number(v)); };
  CW.pct = function (v, d) { return (v >= 0 ? '' : '−') + CW.fmt(Math.abs(v * 100), d === undefined ? 1 : d) + '%'; };
  CW.sgn = function (v, d) { return (v >= 0 ? '+' : '−') + CW.fmt(Math.abs(v), d || 0); };
  CW.uid = function (s, p) { s.uid = (s.uid || 0) + 1; return (p || 'x') + s.uid; };
  CW.esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  CW.deep = function (o) { return JSON.parse(JSON.stringify(o)); };
  CW.ok = function (msg, extra) { var r = { ok: true, msg: msg || '' }; if (extra) for (var k in extra) r[k] = extra[k]; return r; };
  CW.fail = function (msg, extra) { var r = { ok: false, msg: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; };
})();
if (typeof module !== 'undefined') module.exports = CW;
