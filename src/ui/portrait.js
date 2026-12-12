// V0.4.1: Karakter portreleri. Gerçek kişilerin yüz benzerliği kullanılmaz; her karaktere kimliğinden (deterministik)
// üretilen, 1950'ler resmî fotoğraf tarzında (sepya tonlu) özgün bir portre çizilir. Yaş saç rengini ve çizgileri,
// görev kıyafeti (ordu üniforması / takım elbise) belirler.
(function () {
  'use strict';
  var P = CW.Portrait = {};
  var h32 = function (str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  var rnd = function (seed) { var x = seed || 1; return function () { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; };
  var SKIN = ['#D8C3A5', '#CFB896', '#C4A985', '#B8996F', '#A58660', '#8C6C4A'];
  var BG = ['#6F6A60', '#78705F', '#5F5D58', '#6A6558', '#7A7466'];
  // opts: { age, uniform, region, female }
  P.svg = function (key, opts, w, h) {
    opts = opts || {}; w = w || 46; h = h || Math.round(w * 1.2);
    var r = rnd(h32(String(key)) || 7), age = opts.age || 55, grey = age > 62 ? 2 : age > 50 ? 1 : 0;
    var skinIx = opts.region === 'africa' ? 4 + Math.floor(r() * 2) : opts.region === 'asia' || opts.region === 'mideast' || opts.region === 'americas' ? 1 + Math.floor(r() * 3) : Math.floor(r() * 3);
    var skin = SKIN[skinIx], bg = BG[Math.floor(r() * BG.length)];
    var hairC = grey === 2 ? (r() < 0.5 ? '#D9D3C7' : '#BDB6A8') : grey === 1 ? (r() < 0.5 ? '#6E675C' : '#4F4A43') : (r() < 0.6 ? '#2B2622' : '#4A3B2C');
    var hx = 30, hy = 29, rx = 11.5 + r() * 2.5, ry = 14.5 + r() * 2.5;
    var o = '<rect width="60" height="72" fill="' + bg + '"/><circle cx="30" cy="26" r="30" fill="#fff" opacity=".07"/>';
    // Gövde
    var uni = !!opts.uniform;
    if (uni) {
      o += '<path d="M2 72 C4 58 14 53 30 52 C46 53 56 58 58 72Z" fill="#3E3D30"/>';
      o += '<path d="M24 52 L30 60 L36 52 L34 51 L30 56 L26 51Z" fill="#2F2E24"/>';
      o += '<rect x="7" y="56" width="11" height="3" rx="1" fill="#B9A36A" transform="rotate(-14 12 57)"/><rect x="42" y="56" width="11" height="3" rx="1" fill="#B9A36A" transform="rotate(14 48 57)"/>';
      var rows = 1 + Math.floor(r() * 3); for (var i = 0; i < rows; i++) for (var j = 0; j < 4; j++) o += '<rect x="' + (12 + j * 3.4) + '" y="' + (61 + i * 2.6) + '" width="3" height="2" fill="' + ['#9B3B33', '#C9B27A', '#5D7A8C', '#7A8F5A'][(i + j + Math.floor(r() * 4)) % 4] + '"/>';
      if (r() < 0.5) o += '<circle cx="45" cy="63" r="2.2" fill="#C9B27A"/>';
    } else {
      var suit = ['#2A2724', '#34312C', '#3B3833', '#26292C'][Math.floor(r() * 4)];
      o += '<path d="M2 72 C4 58 14 53 30 52 C46 53 56 58 58 72Z" fill="' + suit + '"/>';
      o += '<path d="M24 52 L30 66 L36 52 Z" fill="#E9E3D6"/><path d="M28.6 55 L31.4 55 L32.2 66 L30 69 L27.8 66Z" fill="' + ['#4A2A28', '#2E3A4A', '#3B3B3B', '#5A2E2E'][Math.floor(r() * 4)] + '"/>';
      o += '<path d="M22 52 L28 60 L25 72 L18 72Z M38 52 L32 60 L35 72 L42 72Z" fill="#000" opacity=".18"/>';
      if (r() < 0.3) o += '<rect x="40" y="60" width="3" height="3" fill="#A33" opacity=".8"/>';
    }
    // Boyun ve kulaklar
    o += '<rect x="25.5" y="' + (hy + ry - 4) + '" width="9" height="' + (52 - (hy + ry - 4)) + '" fill="' + skin + '"/><rect x="25.5" y="' + (hy + ry - 4) + '" width="9" height="4" fill="#000" opacity=".12"/>';
    o += '<ellipse cx="' + (hx - rx + 0.5) + '" cy="' + (hy + 1) + '" rx="2.4" ry="3.6" fill="' + skin + '"/><ellipse cx="' + (hx + rx - 0.5) + '" cy="' + (hy + 1) + '" rx="2.4" ry="3.6" fill="' + skin + '"/>';
    // Baş
    o += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="' + rx + '" ry="' + ry + '" fill="' + skin + '"/>';
    o += '<path d="M' + (hx + rx * 0.2) + ' ' + (hy - ry) + ' A' + rx + ' ' + ry + ' 0 0 1 ' + (hx + rx) + ' ' + hy + ' A' + rx + ' ' + ry + ' 0 0 1 ' + (hx + rx * 0.2) + ' ' + (hy + ry) + 'Z" fill="#000" opacity=".08"/>';
    // Saç
    var hair = r(), top = hy - ry;
    var cap = uni && r() < 0.45;
    if (cap) {
      o += '<path d="M' + (hx - rx - 3) + ' ' + (top + 7) + ' C' + (hx - rx) + ' ' + (top - 4) + ' ' + (hx + rx) + ' ' + (top - 4) + ' ' + (hx + rx + 3) + ' ' + (top + 7) + ' Z" fill="#3E3D30"/>';
      o += '<rect x="' + (hx - rx - 1) + '" y="' + (top + 5.5) + '" width="' + (2 * rx + 2) + '" height="3.2" fill="#8E2A2B"/><path d="M' + (hx - rx + 1) + ' ' + (top + 8.6) + ' Q' + hx + ' ' + (top + 12.5) + ' ' + (hx + rx - 1) + ' ' + (top + 8.6) + 'Z" fill="#1E1D18"/><circle cx="' + hx + '" cy="' + (top + 3) + '" r="1.6" fill="#C9B27A"/>';
    } else if (hair < 0.22) { // kel, yanlarda saç
      o += '<path d="M' + (hx - rx) + ' ' + (hy - 1) + ' Q' + (hx - rx - 0.5) + ' ' + (hy - 7) + ' ' + (hx - rx + 3) + ' ' + (hy - 9) + ' L' + (hx - rx + 2) + ' ' + (hy + 2) + 'Z M' + (hx + rx) + ' ' + (hy - 1) + ' Q' + (hx + rx + 0.5) + ' ' + (hy - 7) + ' ' + (hx + rx - 3) + ' ' + (hy - 9) + ' L' + (hx + rx - 2) + ' ' + (hy + 2) + 'Z" fill="' + hairC + '"/>';
      o += '<ellipse cx="' + (hx - 3) + '" cy="' + (top + 4) + '" rx="5" ry="2.2" fill="#fff" opacity=".12"/>';
    } else if (hair < 0.5) { // geriye taranmış
      o += '<path d="M' + (hx - rx - 0.5) + ' ' + (hy - 3) + ' C' + (hx - rx) + ' ' + (top - 3) + ' ' + (hx + rx) + ' ' + (top - 3) + ' ' + (hx + rx + 0.5) + ' ' + (hy - 3) + ' C' + (hx + rx - 2) + ' ' + (top + 5) + ' ' + (hx - rx + 2) + ' ' + (top + 5) + ' ' + (hx - rx - 0.5) + ' ' + (hy - 3) + 'Z" fill="' + hairC + '"/>';
      o += '<path d="M' + (hx - 6) + ' ' + (top + 1) + ' Q' + hx + ' ' + (top - 1.5) + ' ' + (hx + 6) + ' ' + (top + 1) + '" stroke="#000" stroke-width=".5" opacity=".3" fill="none"/>';
    } else if (hair < 0.75) { // yandan ayrık
      o += '<path d="M' + (hx - rx - 0.5) + ' ' + (hy - 2) + ' C' + (hx - rx - 1) + ' ' + (top - 3) + ' ' + (hx + rx + 1) + ' ' + (top - 4) + ' ' + (hx + rx + 0.5) + ' ' + (hy - 2) + ' L' + (hx + rx - 2) + ' ' + (top + 6) + ' L' + (hx - 4) + ' ' + (top + 3.5) + ' L' + (hx - rx + 1.5) + ' ' + (top + 7) + 'Z" fill="' + hairC + '"/>';
      o += '<path d="M' + (hx - 4) + ' ' + (top - 1) + ' L' + (hx - 4.5) + ' ' + (top + 3.5) + '" stroke="' + skin + '" stroke-width=".7"/>';
    } else { // seyrelmiş alın
      o += '<path d="M' + (hx - rx - 0.5) + ' ' + (hy - 3) + ' C' + (hx - rx) + ' ' + (top - 2) + ' ' + (hx + rx) + ' ' + (top - 2) + ' ' + (hx + rx + 0.5) + ' ' + (hy - 3) + ' C' + (hx + rx - 3) + ' ' + (top + 3) + ' ' + (hx + 3) + ' ' + (top + 7) + ' ' + hx + ' ' + (top + 4) + ' C' + (hx - 3) + ' ' + (top + 7) + ' ' + (hx - rx + 3) + ' ' + (top + 3) + ' ' + (hx - rx - 0.5) + ' ' + (hy - 3) + 'Z" fill="' + hairC + '"/>';
    }
    // Yüz
    var ey = hy + 0.5, ex = 4.6 + r() * 0.8, brow = grey === 2 ? '#8A8276' : '#2A2420';
    o += '<path d="M' + (hx - ex - 3) + ' ' + (ey - 3.6) + ' L' + (hx - ex + 2.6) + ' ' + (ey - 4 + r()) + ' M' + (hx + ex + 3) + ' ' + (ey - 3.6) + ' L' + (hx + ex - 2.6) + ' ' + (ey - 4 + r()) + '" stroke="' + brow + '" stroke-width="' + (1.2 + r() * 0.9) + '" stroke-linecap="round"/>';
    o += '<ellipse cx="' + (hx - ex) + '" cy="' + ey + '" rx="1.6" ry="1" fill="#1D1A17"/><ellipse cx="' + (hx + ex) + '" cy="' + ey + '" rx="1.6" ry="1" fill="#1D1A17"/>';
    if (age > 50) o += '<path d="M' + (hx - ex - 2) + ' ' + (ey + 2.4) + ' q2 1 4 0 M' + (hx + ex - 2) + ' ' + (ey + 2.4) + ' q2 1 4 0" stroke="#000" stroke-width=".4" opacity=".35" fill="none"/>';
    if (age > 58) o += '<path d="M' + (hx - 6) + ' ' + (hy - ry + 6) + ' q6 -1.5 12 0 M' + (hx - 5) + ' ' + (hy - ry + 8) + ' q5 -1.2 10 0" stroke="#000" stroke-width=".4" opacity=".3" fill="none"/>';
    o += '<path d="M' + hx + ' ' + (ey + 1) + ' L' + (hx - 1.6) + ' ' + (ey + 6.5) + ' L' + (hx + 1.2) + ' ' + (ey + 7) + '" stroke="#000" stroke-width=".7" opacity=".45" fill="none"/>';
    var my = ey + 10;
    if (r() < 0.28) o += '<path d="M' + (hx - 5.5) + ' ' + (my - 1.6) + ' Q' + hx + ' ' + (my - 4) + ' ' + (hx + 5.5) + ' ' + (my - 1.6) + ' Q' + hx + ' ' + (my - 0.5) + ' ' + (hx - 5.5) + ' ' + (my - 1.6) + 'Z" fill="' + hairC + '"/>';
    o += '<path d="M' + (hx - 3.6) + ' ' + my + ' Q' + hx + ' ' + (my + (r() < 0.5 ? 0.8 : -0.3)) + ' ' + (hx + 3.6) + ' ' + my + '" stroke="#5A3F33" stroke-width="1" fill="none" stroke-linecap="round"/>';
    if (r() < 0.2) o += '<circle cx="' + (hx - ex) + '" cy="' + ey + '" r="3.4" fill="none" stroke="#1D1A17" stroke-width=".9"/><circle cx="' + (hx + ex) + '" cy="' + ey + '" r="3.4" fill="none" stroke="#1D1A17" stroke-width=".9"/><path d="M' + (hx - ex + 3.4) + ' ' + ey + ' L' + (hx + ex - 3.4) + ' ' + ey + '" stroke="#1D1A17" stroke-width=".8"/>';
    // Sepya ton ve çerçeve
    o += '<rect width="60" height="72" fill="#7A5C34" opacity=".14"/><rect x=".5" y=".5" width="59" height="71" fill="none" stroke="#000" stroke-opacity=".35"/>';
    return '<svg class="pt" width="' + w + '" height="' + h + '" viewBox="0 0 60 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + o + '</svg>';
  };
  // Oyun karakteri için
  P.char = function (s, c, w, h) {
    if (!c) return P.svg('?', {}, w, h);
    var age0 = s && CW.age ? CW.age(s, c) : (c.born ? 1953 - c.born : 55);
    var uni = c.faction === 'mil' || /mareşal|general|amiral/i.test(c.role || '') || (s && s.inst && s.inst.defense && s.inst.defense.head === c.id && c.faction !== 'appar');
    return P.svg(c.id, { age: age0, uniform: uni, female: !!c.female }, w, h);
  };
  // Yabancı lider (karakter kaydı yok): ad ve yönetim türünden
  P.leader = function (s, cid, w, h) {
    var c = s.countries[cid]; if (!c) return '';
    var age = c.ldr ? CW.year(s.t) - c.ldr.born : 55;
    return P.svg(cid + '|' + c.leader, { age: age, uniform: c.gov === 'military', region: c.region }, w, h);
  };
  // V0.8.5: özgün SVG portreler, portre paketinde karşılığı olmayanlar için yedek olarak saklanır (ui/portrait-pack.js)
  P.charSvg = P.char; P.leaderSvg = P.leader;
})();
