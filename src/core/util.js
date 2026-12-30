// Ortak çekirdek: ad alanı, deterministik RNG, yardımcılar
var CW = (typeof CW !== 'undefined') ? CW : {};
(function () {
  'use strict';
  CW.VERSION = '0.12.2';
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
  CW.dateStr = function (t) { var y = 1953 + Math.floor((t + 2) / 12), m = ((t + 2) % 12 + 12) % 12; return CW.MONTHS[m] + ' ' + y; };
  CW.dayStr = function (t, d) { return (d ? d + ' ' : '') + CW.dateStr(t); };
  CW.year = function (t) { return 1953 + Math.floor((t + 2) / 12); };
  CW.monthOf = function (t) { return (t + 2) % 12; }; // 0=Ocak
  // V0.9: biçimlendirici önbellekte (toLocaleString her çağrıda yeni biçimlendirici kurar; aylık hesabın ~%20'si buydu). Çıktı aynı.
  var NF = {};
  CW.fmt = function (v, d) { if (v === undefined || v === null || isNaN(v)) return '—'; d = d || 0; var f = NF[d] || (NF[d] = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })); return f.format(Number(v)); };
  CW.pct = function (v, d) { return (v >= 0 ? '' : '−') + CW.fmt(Math.abs(v * 100), d === undefined ? 1 : d) + '%'; };
  CW.neg = function (t) { return typeof t === 'string' ? t.replace(/%-(?=\d)/g, '−%') : t; }; // V0.11.6: eksi yüzde "%-0,5" değil "−%0,5" yazılır
  CW.sgn = function (v, d) { return (v >= 0 ? '+' : '−') + CW.fmt(Math.abs(v), d || 0); };
  CW.uid = function (s, p) { s.uid = (s.uid || 0) + 1; return (p || 'x') + s.uid; };
  CW.esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  CW.deep = function (o) { return JSON.parse(JSON.stringify(o)); };
  CW.ok = function (msg, extra) { var r = { ok: true, msg: msg || '' }; if (extra) for (var k in extra) r[k] = extra[k]; return r; };
  CW.fail = function (msg, extra) { var r = { ok: false, msg: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; };
  // ---------- Türkçe ekler (V0.10) ----------
  // CW.ek(ad, tür): özel ada ya da sayıya kesme işaretiyle doğru eki getirir. Yeni metinde ek elle yazılmaz.
  // Türler: 'in' (Irak'ın), 'e' (Irak'a), 'de' (Irak'ta), 'deki', 'den', 'i' (Irak'ı); sayılarda 'si' (%6'sı), 'sini', 'siydi', 'ler' (1960'lar).
  var EK_ABBR = { ABD: 'de', SSCB: 'be', BM: 'me', AET: 'te', AT: 'te', AB: 'be', SSC: 'ce', VDC: 'ce', KGB: 'be', CIA: 'a', IMF: 'fe', RSFSR: 're', DAC: 'ce', DDC: 'ce' };
  var EK_SOFT = { senegal: 1, nepal: 1 }; // son ünlüsü kalın yazılıp ince ek alan adlar
  var EK_POSS = /(savaşı|paktı|cumhuriyeti|örgütü|birliği|topluluğu|konseyi|hareketi|ittifakı|bankası|krizi|sahili|kongosu|sudanı|ginesi|sahrası|somalisi|timoru|guyanası|hondurası|adaları|adası|emirlikleri|krallığı|devletleri|devleti|bölgeleri|sistemi|anlaşması|antlaşması|bloku|kanalı|meclisi|federasyonu|komitesi|vadisi|yarımadası|cephesi|çevresi|şeridi|körfezi|boğazı|[a-zçğıöşü]{3,}(?:ları|leri))$/;
  var EK_ONE = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], EK_TEN = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  // Sayının okunuşundaki son sözcük
  var ekNum = function (t) {
    var p = t.split(','), n = p.length > 1 && p[1] ? +p[1] : +p[0].replace(/\./g, '');
    if (!n) return EK_ONE[0]; if (n % 10) return EK_ONE[n % 10]; if (n % 100) return EK_TEN[n % 100 / 10]; if (n % 1000) return 'yüz'; return n % 1e6 ? 'bin' : n % 1e9 ? 'milyon' : 'milyar';
  };
  CW.ek = function (word, kind) {
    var w = String(word === undefined || word === null ? '' : word), tail = '', m = /^(.*\S)(\s*\([^()]*\))$/.exec(w); if (m) { w = m[1]; tail = m[2]; } // ayraçlı açıklama ekten sonraya kalır
    if (!w) return w + tail;
    var num = /(\d[\d.]*(?:,\d+)?)\s*%?$/.exec(w), last = w.split(/[\s–—-]+/).pop(), said = num ? ekNum(num[1]) : EK_ABBR[last] || last.toLocaleLowerCase('tr');
    said = said.replace(/[âáà]/g, 'a').replace(/[îíì]/g, 'i').replace(/[ûúù]/g, 'u').replace(/[éèê]/g, 'e').replace(/[óôò]/g, 'o').replace(/[^a-zçğıöşü]/g, '');
    if (/[^aeıioöuü]y$/.test(said)) said = said.slice(0, -1) + 'i'; // Kennedy
    var vs = said.match(/[aeıioöuü]/g), v = vs ? vs[vs.length - 1] : 'e'; if (EK_SOFT[said]) v = 'e';
    var A = 'aıou'.indexOf(v) >= 0 ? 'a' : 'e', I = { a: 'ı', 'ı': 'ı', e: 'i', i: 'i', o: 'u', u: 'u', 'ö': 'ü', 'ü': 'ü' }[v];
    var open = /[aeıioöuü]$/.test(said), poss = !num && /\s/.test(w) && EK_POSS.test(said), D = !open && /[fstkçşhpx]$/.test(said) ? 't' : 'd', n = poss ? 'n' : '', P = (open ? 's' : '') + I;
    if (poss) D = 'd';
    var s = kind === 'in' ? (open ? 'n' : '') + I + 'n' : kind === 'e' ? (poss ? 'n' : open ? 'y' : '') + A : kind === 'i' ? (poss ? 'n' : open ? 'y' : '') + I
      : kind === 'de' ? n + D + A : kind === 'deki' ? n + D + A + 'ki' : kind === 'den' ? n + D + A + 'n'
      : kind === 'si' ? P : kind === 'sini' ? P + 'n' + I : kind === 'siydi' ? P + 'yd' + I : kind === 'ler' ? 'l' + A + 'r' : kind;
    return w + '\'' + s + tail;
  };
})();
if (typeof module !== 'undefined') module.exports = CW;
