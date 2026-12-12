// V0.3.2: 1953 dönemine ait ülke bayrakları (sade SVG çizimleri, 30×20 birim).
// Ulusal bayraklar kamu malıdır; karmaşık armalar küçük boyutta tanınacak kadar sadeleştirilmiştir.
// Bağımsızlığa kavuşan sömürgeler tarihteki bağımsızlık bayraklarıyla, oyunda rejimi değişen ülkeler
// tarihsel karşılığı varsa o bayrakla, yoksa ulusal renkleri korunarak sosyalist amblemli bir türevle gösterilir.
(function () {
  'use strict';
  var F = CW.FLAG = {};
  // ---- Çizim yardımcıları ----
  var R = function (x, y, w, h, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; };
  var BG = function (c) { return R(0, 0, 30, 20, c); };
  var H = function (cols, wts) { wts = wts || cols.map(function () { return 1; }); var t = wts.reduce(function (a, b) { return a + b; }, 0), y = 0, o = ''; cols.forEach(function (c, i) { var h = 20 * wts[i] / t; o += R(0, y, 30, h + 0.05, c); y += h; }); return o; };
  var V = function (cols, wts) { wts = wts || cols.map(function () { return 1; }); var t = wts.reduce(function (a, b) { return a + b; }, 0), x = 0, o = ''; cols.forEach(function (c, i) { var w = 30 * wts[i] / t; o += R(x, 0, w + 0.05, 20, c); x += w; }); return o; };
  var C = function (cx, cy, r, c) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + c + '"/>'; };
  var CS = function (cx, cy, r, c, w) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 0.6) + '"/>'; };
  var P = function (d, c) { return '<path d="' + d + '" fill="' + c + '"/>'; };
  var PS = function (d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 0.8) + '" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var ST = function (cx, cy, r, c, rot) {
    var pts = [], a0 = (rot || 0) * Math.PI / 180 - Math.PI / 2;
    for (var i = 0; i < 10; i++) { var rr = i % 2 ? r * 0.382 : r, a = a0 + i * Math.PI / 5; pts.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2)); }
    return '<polygon points="' + pts.join(' ') + '" fill="' + c + '"/>';
  };
  var CRES = function (cx, cy, r, c, bg, dx) { return C(cx, cy, r, c) + C(cx + (dx === undefined ? r * 0.3 : dx), cy, r * 0.8, bg); };
  var TRI = function (d, c) { return P('M0 0L' + d + ' 10L0 20z', c); };
  var NORDIC = function (bg, c1, c2) { return BG(bg) + R(8, 0, 4.5, 20, c1) + R(0, 7.75, 30, 4.5, c1) + (c2 ? R(9.25, 0, 2, 20, c2) + R(0, 9, 30, 2, c2) : ''); };
  // Union Jack (iç içe svg; kimlik/klip kullanılmaz)
  var UJ = function (x, y, w, h) { return '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 60 30" preserveAspectRatio="none">' + R(0, 0, 60, 30, '#012169') + PS('M0 0L60 30M60 0L0 30', '#fff', 6) + PS('M0 0L60 30M60 0L0 30', '#C8102E', 2) + PS('M30 0v30M0 15h60', '#fff', 10) + PS('M30 0v30M0 15h60', '#C8102E', 6) + '</svg>'; };
  var STRIPES = function (n, a, b) { var o = '', h = 20 / n; for (var i = 0; i < n; i++) o += R(0, i * h, 30, h + 0.05, i % 2 ? b : a); return o; };
  var HS = function (x, y, z, c) { // orak-çekiç (küçük)
    return '<g transform="translate(' + x + ',' + y + ') scale(' + z + ')">' + PS('M12.5 3.2A6.3 6.3 0 1 1 4.6 12.8M4.6 12.8L3 16.2M10.1 4.9L8.5 3.3 4.3 7.5 5.9 9.1zM8 7l7.8 7.8', c, 2.2) + '</g>';
  };
  var EMB = function (cx, cy, r) { return C(cx, cy, r, '#E8C547') + C(cx, cy, r * 0.75, '#3F7EBF') + ST(cx, cy - r * 0.15, r * 0.45, '#D01C1F'); }; // sosyalist halk cumhuriyeti arması (sade)

  // ---- 1953 bayrakları ----
  var D = F.DEF = {
    SU: BG('#CC0000') + HS(2.2, 1.6, 0.36, '#F5C518') + ST(5.2, 1.9, 1.1, '#F5C518'),
    USA: STRIPES(13, '#B22234', '#fff') + R(0, 0, 12, 10.77, '#3C3B6E') + (function () { var o = ''; for (var r = 0; r < 6; r++) for (var c = 0; c < 8; c++) o += C(0.8 + c * 1.48, 0.95 + r * 1.78, 0.32, '#fff'); return o; })(),
    GBR: UJ(0, 0, 30, 20),
    FRA: V(['#0055A4', '#fff', '#EF4135']),
    BRD: H(['#000', '#DD0000', '#FFCE00']),
    DDR: H(['#000', '#DD0000', '#FFCE00']), // amblem 1959'da eklendi
    ITA: V(['#009246', '#fff', '#CE2B37']),
    ESP: H(['#AA151B', '#F1BF00', '#AA151B'], [1, 2, 1]) + P('M9 7.2h4.4l-.5 4.6c-.4 1.1-1.4 1.6-1.7 1.6s-1.3-.5-1.7-1.6zM8 6.6l-2.2-1.8 1 3zM14.4 6.6l2.2-1.8-1 3z', '#1a1a1a') + C(11.2, 6.2, 0.9, '#1a1a1a'),
    PRT: V(['#006600', '#FF0000'], [2, 3]) + CS(12, 10, 3.2, '#FFE000', 1) + P('M10.6 8.4h2.8v2.6c0 .9-.6 1.4-1.4 1.4s-1.4-.5-1.4-1.4z', '#fff') + R(11.5, 9, 1, 1.6, '#003399'),
    BEL: V(['#000', '#FAE042', '#ED2939']),
    NLD: H(['#AE1C28', '#fff', '#21468B']),
    LUX: H(['#ED2939', '#fff', '#00A1DE']),
    CHE: BG('#D52B1E') + R(13.2, 5, 3.6, 10, '#fff') + R(10, 8.2, 10, 3.6, '#fff'),
    AUT: H(['#ED2939', '#fff', '#ED2939']),
    DNK: NORDIC('#C60C30', '#fff'),
    NOR: NORDIC('#BA0C2F', '#fff', '#00205B'),
    SWE: NORDIC('#006AA7', '#FECC00'),
    FIN: NORDIC('#fff', '#003580'),
    ISL: NORDIC('#02529C', '#fff', '#DC1E35'),
    IRL: V(['#169B62', '#fff', '#FF883E']),
    POL: H(['#fff', '#DC143C']),
    CSK: H(['#fff', '#D7141A']) + P('M0 0L15 10L0 20z', '#11457E'),
    HUN: H(['#CE2939', '#fff', '#477050']) + EMB(15, 10, 2.6),
    ROU: V(['#002B7F', '#FCD116', '#CE1126']) + C(15, 10, 2.8, '#5B8C3A') + C(15, 9.4, 1.5, '#F5D04A') + ST(15, 7.4, 0.9, '#CE1126'),
    BGR: H(['#fff', '#00966E', '#D62612']) + C(4.5, 4.4, 2.4, '#D62612') + ST(4.5, 3.3, 0.9, '#F5C518') + P('M3.4 4.6h2.2l-.4 1.6h-1.4z', '#F5C518'),
    ALB: BG('#E41E20') + P('M15 6.2l1.1 1.6 3.3-1.6-1 2.8 2-.2-2.4 2.2 1.2 1.2-3 .2-1.2 3.4-1.2-3.4-3-.2 1.2-1.2-2.4-2.2 2 .2-1-2.8 3.3 1.6z', '#000') + ST(15, 3.2, 1.6, '#F5C518') + ST(15, 3.25, 1.05, '#E41E20'),
    YUG: H(['#003893', '#fff', '#DE0000']) + ST(15, 10, 4.2, '#F5C518') + ST(15, 10.05, 3.4, '#DE0000'),
    GRC: BG('#0D5EAF') + R(12.8, 0, 4.4, 20, '#fff') + R(0, 7.8, 30, 4.4, '#fff'),
    TUR: BG('#E30A17') + CRES(10.5, 10, 5, '#fff', '#E30A17', 1.25) + ST(17.2, 10, 1.9, '#fff', -18),
    CAN: BG('#C8102E') + UJ(0, 0, 15, 10) + P('M20.5 6h5v4.6c0 1.8-1.2 3-2.5 3.4-1.3-.4-2.5-1.6-2.5-3.4z', '#E9E4D0') + R(20.5, 6, 5, 1.6, '#C8102E') + R(20.5, 9.4, 5, 1.6, '#2E7D32'),
    MEX: V(['#006847', '#fff', '#CE1126']) + C(15, 10, 2.4, '#8B5A2B') + P('M12.8 11.6h4.4l-.4.8h-3.6z', '#2E7D32'),
    GTM: V(['#4997D0', '#fff', '#4997D0']) + C(15, 10, 2.2, '#5E9E4A'),
    HND: H(['#0073CF', '#fff', '#0073CF']) + [[15, 10], [12, 8.6], [18, 8.6], [12, 11.4], [18, 11.4]].map(function (p) { return ST(p[0], p[1], 1, '#0073CF'); }).join(''),
    SLV: H(['#0047AB', '#fff', '#0047AB']) + P('M15 7.8l2.6 4.4h-5.2z', '#2E7D32'),
    NIC: H(['#0067C6', '#fff', '#0067C6']) + P('M15 7.6l2.8 4.6h-5.6z', '#F2C500'),
    CRI: H(['#002B7F', '#fff', '#CE1126', '#fff', '#002B7F'], [1, 1, 2, 1, 1]),
    PAN: R(0, 0, 15, 10, '#fff') + R(15, 0, 15, 10, '#D21034') + R(0, 10, 15, 10, '#005293') + R(15, 10, 15, 10, '#fff') + ST(7.5, 5, 2.6, '#005293') + ST(22.5, 15, 2.6, '#D21034'),
    CUB: STRIPES(5, '#002A8F', '#fff') + P('M0 0L17.3 10L0 20z', '#CF142B') + ST(5.8, 10, 2.8, '#fff'),
    HTI: H(['#00209F', '#D21034']) + R(11.5, 7.5, 7, 5, '#fff') + P('M15 8.2l1.2 3.4h-2.4z', '#2E7D32'),
    DOM: BG('#fff') + R(0, 0, 13, 8, '#002D62') + R(17, 0, 13, 8, '#CE1126') + R(0, 12, 13, 8, '#CE1126') + R(17, 12, 13, 8, '#002D62'),
    COL: H(['#FCD116', '#003893', '#CE1126'], [2, 1, 1]),
    VEN: H(['#FCE300', '#003DA5', '#EF3340']) + [0, 1, 2, 3, 4, 5, 6].map(function (i) { var a = Math.PI * (0.82 - i * 0.107); return ST(15 + 4 * Math.cos(a), 12 - 3.2 * Math.sin(a), 0.75, '#fff'); }).join(''),
    ECU: H(['#FFD100', '#0072CE', '#EF3340'], [2, 1, 1]) + C(15, 9, 2.2, '#5DA9E9') + P('M13 7l2-1.4 2 1.4z', '#6B4423'),
    PER: V(['#D91023', '#fff', '#D91023']),
    BOL: H(['#D52B1E', '#F9E300', '#007934']),
    CHL: H(['#fff', '#D52B1E']) + R(0, 0, 10, 10, '#0039A6') + ST(5, 5, 2.4, '#fff'),
    ARG: H(['#74ACDF', '#fff', '#74ACDF']) + C(15, 10, 1.9, '#F6B40E'),
    URY: STRIPES(9, '#fff', '#0038A8') + R(0, 0, 11, 11.1, '#fff') + C(5.5, 5.5, 2.4, '#FCD116'),
    PRY: H(['#D52B1E', '#fff', '#0038A8']) + CS(15, 10, 2, '#2E7D32', 0.6) + ST(15, 10, 0.9, '#F5C518'),
    BRA: BG('#009C3B') + P('M15 2.2L27.4 10 15 17.8 2.6 10z', '#FFDF00') + C(15, 10, 4.6, '#002776') + PS('M10.6 9.2c3-1 6.4-.8 8.8.8', '#fff', 0.8),
    EGY: BG('#0B6E3B') + CRES(12, 10, 5.4, '#fff', '#0B6E3B', 1.6) + ST(16.2, 7.6, 1.2, '#fff') + ST(17.3, 10, 1.2, '#fff') + ST(16.2, 12.4, 1.2, '#fff'),
    LBY: H(['#E70013', '#000', '#239E46'], [1, 2, 1]) + CRES(14, 10, 3.2, '#fff', '#000', 1) + ST(17.4, 10, 1.3, '#fff'),
    ETH: H(['#078930', '#FCDD09', '#DA121A']) + P('M12.4 12.2l.4-3c.4-1 1.4-1.2 2.2-.8l1.4.8 1.6-.4-.6 1.6.2 1.8h-1.2l-.4-1.2-2 .2-.4 1z', '#8B3A1A') + PS('M16.8 8.6v-3', '#8B3A1A', 0.5),
    LBR: STRIPES(11, '#BF0A30', '#fff') + R(0, 0, 9.1, 9.1, '#002868') + ST(4.55, 4.55, 2.6, '#fff'),
    ZAF: H(['#FF7900', '#fff', '#001489']) + R(10, 7, 2.4, 6, '#FF7900') + R(13.8, 7, 2.6, 6, '#012169') + R(17.8, 7, 2.6, 6, '#FF7900'),
    ISR: BG('#fff') + R(0, 2, 30, 2.6, '#0038B8') + R(0, 15.4, 30, 2.6, '#0038B8') + PS('M15 6.4l3.1 5.4h-6.2zM15 13.6l3.1-5.4h-6.2z', '#0038B8', 0.8),
    SYR: H(['#007A3D', '#fff', '#000']) + ST(10, 10, 1.6, '#CE1126') + ST(15, 10, 1.6, '#CE1126') + ST(20, 10, 1.6, '#CE1126'),
    LBN: H(['#ED1C24', '#fff', '#ED1C24'], [1, 2, 1]) + P('M15 6l3.4 5H16.2l2 2.4h-6.4l2-2.4h-2.2z', '#00A651') + R(14.6, 13.4, 0.8, 1, '#8B5A2B'),
    JOR: H(['#000', '#fff', '#007A3D']) + P('M0 0L15 10L0 20z', '#CE1126') + ST(5.2, 10, 1.4, '#fff'),
    IRQ: H(['#000', '#fff', '#007A3D']) + P('M0 0L8 5v10L0 20z', '#CE1126') + ST(2.8, 8, 1.2, '#fff') + ST(2.8, 12, 1.2, '#fff'),
    IRQ59: V(['#000', '#fff', '#007A3D']) + ST(15, 10, 3.6, '#CE1126') + C(15, 10, 1.6, '#F5C518'),
    SAU: BG('#006C35') + PS('M8 7.2h14M9 9.2h12', '#fff', 1) + PS('M8.5 13h12.5l1.4-.8', '#fff', 0.9),
    YEM: BG('#CE1126') + PS('M8 12.6h14', '#fff', 0.9) + [10.5, 12.75, 15, 17.25, 19.5].map(function (x, i) { return ST(x, 8.4 - (i === 2 ? 1 : 0), 0.95, '#fff'); }).join(''),
    OMN: BG('#C1272D'),
    IRN: H(['#239F40', '#fff', '#DA0000']) + C(16.2, 8.4, 1.3, '#F5B100') + P('M12.6 11.8l.4-2c.3-.8 1.2-1 1.9-.7l1.3.6 1.3-.3-.4 1.3.1 1.1h-1l-.3-.8-1.8.1-.4.7z', '#C88A00'),
    AFG: V(['#000', '#D32011', '#007A36']) + CS(15, 10, 2.6, '#fff', 0.7) + P('M13.6 11.2h2.8v-1.4c0-.8-.6-1.4-1.4-1.4s-1.4.6-1.4 1.4z', '#fff'),
    AFG73: H(['#000', '#D32011', '#007A36']) + CS(5, 5, 2.4, '#F5C518', 0.6),
    PAK: BG('#01411C') + R(0, 0, 7.5, 20, '#fff') + CRES(19, 10, 5, '#fff', '#01411C', 1.5) + ST(21, 7.6, 1.5, '#fff', 30),
    IND: H(['#FF9933', '#fff', '#138808']) + CS(15, 10, 2.6, '#000080', 0.6) + C(15, 10, 0.5, '#000080'),
    NPL: P('M1 0L20 11H8.5L20 20H1z', '#003893') + P('M2.4 1.8L16.2 10.2H5L16.2 18.6H2.4z', '#DC143C') + C(6.5, 7.6, 1.6, '#fff') + C(6.5, 6.9, 1.4, '#DC143C') + ST(6.6, 14.8, 1.8, '#fff'),
    BTN: P('M0 0H30L0 20z', '#FFD520') + P('M30 0V20H0z', '#FF4E12') + PS('M9 13c2-3 5-1 6-4s4-3 6-2', '#fff', 1.1),
    LKA: BG('#FFB700') + R(1, 1, 3.2, 18, '#00534E') + R(4.2, 1, 3.2, 18, '#FF5B00') + R(8.4, 1, 20.6, 18, '#8D153A') + P('M14 14l.6-4.4c.6-1.4 2.2-1.6 3.4-1l2 1 2.4-.6-1 2.2.4 2.8h-1.8l-.6-1.6-3 .2-.8 1.4z', '#FFB700'),
    MMR: BG('#EF3340') + R(0, 0, 15, 10, '#000080') + ST(7.5, 5, 3.4, '#fff') + [0, 1, 2, 3, 4].map(function (i) { var a = -Math.PI / 2 + i * 2 * Math.PI / 5; return ST(7.5 + 4 * Math.cos(a), 5 + 4 * Math.sin(a), 0.7, '#fff'); }).join(''),
    THA: H(['#A51931', '#F4F5F8', '#2D2A4A', '#F4F5F8', '#A51931'], [1, 1, 2, 1, 1]),
    IDN: H(['#FF0000', '#fff']),
    PHL: H(['#0038A8', '#CE1126']) + P('M0 0L17.3 10L0 20z', '#fff') + C(5.8, 10, 2, '#FCD116') + ST(1.6, 2.6, 0.8, '#FCD116') + ST(1.6, 17.4, 0.8, '#FCD116') + ST(13.6, 10, 0.8, '#FCD116'),
    CHN: BG('#DE2910') + ST(5, 5, 3, '#FFDE00') + ST(10, 2, 1, '#FFDE00', 23) + ST(12, 4, 1, '#FFDE00', 45) + ST(12, 7, 1, '#FFDE00', 0) + ST(10, 9, 1, '#FFDE00', 20),
    TWN: BG('#FE0000') + R(0, 0, 15, 10, '#000095') + C(7.5, 5, 2.4, '#fff') + C(7.5, 5, 1.7, '#000095') + C(7.5, 5, 1.4, '#fff'),
    MNG: V(['#C4272F', '#015197', '#C4272F']) + ST(5, 4, 1.4, '#F9CF02') + R(4, 7, 2, 8, '#F9CF02') + C(5, 8.4, 0.7, '#C4272F'),
    PRK: H(['#024FA2', '#fff', '#ED1C27', '#fff', '#024FA2'], [6, 1, 21, 1, 6]) + C(9.5, 10, 3.6, '#fff') + ST(9.5, 10, 3.4, '#ED1C27'),
    KOR: BG('#fff') + C(15, 10, 4, '#CD2E3A') + P('M11 10a4 4 0 0 0 8 0a2 2 0 0 1-4 0a2 2 0 0 0-4 0z', '#0047A0') + PS('M6.4 5l2.6-1.8M6 7l2.6-1.8M23.6 15l-2.6 1.8M24 13l-2.6 1.8M21 3.2l2.6 1.8M6.4 15l2.6 1.8', '#000', 0.8),
    JPN: BG('#fff') + C(15, 10, 6, '#BC002D'),
    AUS: BG('#012169') + UJ(0, 0, 15, 10) + ST(7.5, 15, 2.2, '#fff') + ST(22.5, 16.5, 1.1, '#fff') + ST(19.5, 9, 1.1, '#fff') + ST(22.5, 3.8, 1.1, '#fff') + ST(25.6, 8, 1.1, '#fff') + ST(24, 11, 0.6, '#fff'),
    NZL: BG('#012169') + UJ(0, 0, 15, 10) + [[22.5, 15.5], [20, 8.6], [22.5, 4], [25.4, 8]].map(function (p) { return ST(p[0], p[1], 1.25, '#fff') + ST(p[0], p[1], 0.85, '#C8102E'); }).join(''),
    DRV: BG('#DA251D') + ST(15, 10, 6, '#FFFF00'),
    // ---- Bağımsızlık bayrakları (sömürgeler; tarihteki ilk bayraklar, sadeleştirilmiş) ----
    DZA: V(['#006233', '#fff']) + CRES(15.6, 10, 4.4, '#D21034', '#fff', 1.4) + ST(18.4, 10, 1.6, '#D21034'),
    MAR: BG('#C1272D') + PS('M15 5.2l2.8 8.6-7.3-5.3h9l-7.3 5.3z', '#006233', 0.9),
    TUN: BG('#E70013') + C(15, 10, 5, '#fff') + CRES(14.6, 10, 3.6, '#E70013', '#fff', 1) + ST(16.2, 10, 1.4, '#E70013'),
    MRT: BG('#006233') + P('M9.6 7a5.4 5.4 0 0 0 10.8 0a5.4 4 0 0 1-10.8 0z', '#FFC400') + ST(15, 7.4, 1.6, '#FFC400'),
    MLI: V(['#14B53A', '#FCD116', '#CE1126']),
    NER: H(['#E05206', '#fff', '#0DB02B']) + C(15, 10, 2.2, '#E05206'),
    TCD: V(['#002664', '#FECB00', '#C60C30']),
    SEN: V(['#00853F', '#FDEF42', '#E31B23']) + ST(15, 10, 2.6, '#00853F'),
    GIN: V(['#CE1126', '#FCD116', '#009460']),
    CIV: V(['#F77F00', '#fff', '#009E60']),
    BFA: H(['#000', '#fff', '#CE1126']),
    BEN: R(0, 0, 12, 20, '#008751') + R(12, 0, 18, 10, '#FCD116') + R(12, 10, 18, 10, '#E8112D'),
    TGO: STRIPES(5, '#006A4E', '#FFCE00') + R(0, 0, 12, 12, '#D21034') + ST(6, 6, 3, '#fff'),
    CMR: V(['#007A5E', '#CE1126', '#FCD116']) + ST(15, 10, 2.6, '#FCD116'),
    GAB: H(['#009E60', '#FCD116', '#3A75C4']),
    COG: P('M0 0H20L0 20z', '#009543') + P('M20 0H30V0L10 20H0V20z', '#FBDE4A') + P('M30 0V20H10z', '#DC241F'),
    CAF: H(['#003082', '#fff', '#289728', '#FFCE00']) + R(13, 0, 4, 20, '#D21034') + ST(4, 2.5, 1.8, '#FFCE00'),
    MDG: R(0, 0, 10, 20, '#fff') + R(10, 0, 20, 10, '#FC3D32') + R(10, 10, 20, 10, '#007E3A'),
    DJI: H(['#6AB2E7', '#12AD2B']) + P('M0 0L15 10L0 20z', '#fff') + ST(5, 10, 2, '#D7141A'),
    KHM: H(['#032EA1', '#E00025', '#032EA1'], [1, 2, 1]) + P('M10 13.6h10v-1h-1v-2h-1l-.6-2.4-.8 1v-2.6l-1.6-2.2-1.6 2.2v2.6l-.8-1-.6 2.4h-1v2h-1z', '#fff'),
    LAO: BG('#CE1126') + P('M10 13l.6-4.4c.6-1.6 2.4-2.4 4.4-2.4s3.8.8 4.4 2.4l.6 4.4h-2l-.6-2.4h-4.8l-.6 2.4z', '#fff') + R(11.5, 4.8, 7, 1.2, '#fff'),
    VNS: BG('#FFDD00') + R(0, 7.2, 30, 1.2, '#DA251D') + R(0, 9.4, 30, 1.2, '#DA251D') + R(0, 11.6, 30, 1.2, '#DA251D'),
    VNN: BG('#DA251D') + ST(15, 10, 6, '#FFFF00'),
    NCL: V(['#0055A4', '#fff', '#EF4135']),
    VUT: H(['#D21034', '#009543']) + P('M0 0L13 10L0 20z', '#000') + PS('M0 0L13 10L0 20', '#FDCE12', 1.2) + PS('M0 10h30', '#000', 1.6) + PS('M0 10h30', '#FDCE12', 0.6),
    NGA: V(['#008751', '#fff', '#008751']),
    GHA: H(['#CE1126', '#FCD116', '#006B3F']) + ST(15, 10, 3, '#000'),
    SLE: H(['#1EB53A', '#fff', '#0072C6']),
    GMB: H(['#CE1126', '#fff', '#0C1C8C', '#fff', '#3A7728'], [6, 1, 4, 1, 6]),
    KEN: H(['#000', '#fff', '#BB0000', '#fff', '#006600'], [6, 1, 6, 1, 6]) + P('M15 4.4c1.8 1.6 2.4 3.6 2.4 5.6s-.6 4-2.4 5.6c-1.8-1.6-2.4-3.6-2.4-5.6s.6-4 2.4-5.6z', '#BB0000') + R(14.5, 6, 1, 8, '#000'),
    UGA: H(['#000', '#FCDC04', '#D90000', '#000', '#FCDC04', '#D90000']) + C(15, 10, 3, '#fff'),
    TZA: BG('#1EB53A') + R(0, 7, 30, 6, '#FCD116') + R(0, 8, 30, 4, '#000'),
    ZMB: BG('#198A00') + R(21, 11, 3, 9, '#DE2010') + R(24, 11, 3, 9, '#000') + R(27, 11, 3, 9, '#EF7D00'),
    ZWE: H(['#319208', '#FFD200', '#DE2010', '#000', '#DE2010', '#FFD200', '#319208']) + P('M0 0L12 10L0 20z', '#fff') + ST(4, 10, 2, '#DE2010'),
    MWI: H(['#000', '#CE1126', '#339E35']) + P('M10 6.6a5 5 0 0 1 10 0z', '#CE1126'),
    BWA: BG('#75AADB') + R(0, 8, 30, 4, '#fff') + R(0, 8.8, 30, 2.4, '#000'),
    LSO: H(['#00209F', '#fff', '#009543'], [3, 4, 3]) + P('M13 13l2-4 2 4z', '#000'),
    SWZ: H(['#3E5EB9', '#FFD900', '#B10C0C', '#FFD900', '#3E5EB9'], [3, 1, 6, 1, 3]) + P('M10.6 10c1.4-2 3-2.6 4.4-2.6s3 .6 4.4 2.6c-1.4 2-3 2.6-4.4 2.6s-3-.6-4.4-2.6z', '#fff') + P('M15 7.4c1.4 0 3 .6 4.4 2.6c-1.4 2-3 2.6-4.4 2.6z', '#000'),
    SDN: H(['#0072C6', '#FCD116', '#007229']),
    SSD: H(['#000', '#fff', '#DA121A', '#fff', '#078930'], [6, 1, 6, 1, 6]) + P('M0 0L13 10L0 20z', '#0F47AF') + ST(4.4, 10, 2.2, '#FCDD09'),
    SML: BG('#4189DD') + ST(15, 10, 4, '#fff'),
    SOM: BG('#4189DD') + ST(15, 10, 4, '#fff'),
    MYS: STRIPES(14, '#CC0001', '#fff') + R(0, 0, 15, 11.43, '#010066') + CRES(5.6, 5.7, 3.6, '#FC0', '#010066', 1) + ST(10.4, 5.7, 2, '#FC0'),
    BRN: BG('#F7E017') + P('M0 6.6L30 13.4v3.2L0 9.8z', '#fff') + P('M0 9.8L30 16.6V20L0 13.2z', '#000') + C(15, 10.4, 2.4, '#CF1126'),
    CYP: BG('#fff') + P('M9 9.2l3.4-1.6 4-.2 3.6-1.6 2 .8-1 1.6-3.6 1.4-3 1.4-3.6.4z', '#D57800') + PS('M11 14.4c2 1.4 6 1.4 8 0', '#4E5B31', 0.8),
    NCY: BG('#fff') + P('M9 9.2l3.4-1.6 4-.2 3.6-1.6 2 .8-1 1.6-3.6 1.4-3 1.4-3.6.4z', '#D57800') + PS('M11 14.4c2 1.4 6 1.4 8 0', '#4E5B31', 0.8),
    KWT: H(['#007A3D', '#fff', '#CE1126']) + P('M0 0L7.5 6.67v6.66L0 20z', '#000'),
    ARE: R(7.5, 0, 22.5, 6.67, '#00732F') + R(7.5, 6.67, 22.5, 6.66, '#fff') + R(7.5, 13.33, 22.5, 6.67, '#000') + R(0, 0, 7.5, 20, '#FF0000'),
    QAT: BG('#8A1538') + P('M0 0H7.5l2 1.1-2 1.1 2 1.1-2 1.1 2 1.1-2 1.1 2 1.1-2 1.1 2 1.1-2 1.1 2 1.1-2 1.1 2 1.1-2 1.1 2 1.1-2 1.1 2 1.1-2 1.1H0z', '#fff'),
    BLZ: BG('#003F87') + R(0, 0, 30, 2, '#CE1126') + R(0, 18, 30, 2, '#CE1126') + C(15, 10, 5, '#fff') + CS(15, 10, 4.4, '#2E7D32', 0.8),
    GUY: BG('#009E49') + P('M0 0L30 10L0 20z', '#fff') + P('M0 .8L27.6 10L0 19.2z', '#FCD116') + P('M0 0L15 10L0 20z', '#000') + P('M0 1.2L13.4 10L0 18.8z', '#CE1126'),
    JAM: P('M0 0L15 10L0 20z', '#000') + P('M30 0L15 10L30 20z', '#000') + P('M0 0H30L15 10z', '#009B3A') + P('M0 20H30L15 10z', '#009B3A') + PS('M0 0L30 20M30 0L0 20', '#FED100', 3),
    TTO: BG('#CE1126') + PS('M2 -1L28 21', '#fff', 7) + PS('M2 -1L28 21', '#000', 5),
    BHS: H(['#00778B', '#FFC72C', '#00778B']) + P('M0 0L13 10L0 20z', '#000'),
    FJI: BG('#68BFE5') + UJ(0, 0, 15, 10) + P('M19 6h6.6v5c0 2-1.6 3.4-3.3 4-1.7-.6-3.3-2-3.3-4z', '#fff') + R(19, 6, 6.6, 1.8, '#CE1126'),
    SLB: P('M0 0H30L0 20z', '#0051BA') + P('M30 0V20H0z', '#215B33') + PS('M30 0L0 20', '#FCD116', 1.6) + [[3, 2.6], [8, 2.6], [5.5, 5], [3, 7.4], [8, 7.4]].map(function (p) { return ST(p[0], p[1], 0.9, '#fff'); }).join(''),
    COD: BG('#0085CA') + ST(15, 10, 4, '#F7D618') + [2.6, 5.4, 8.2, 11, 13.8, 16.6].map(function (y) { return ST(2.6, y, 1, '#F7D618'); }).join(''),
    RWA: V(['#E10600', '#FAD201', '#00A04E']),
    BDI: BG('#fff') + P('M0 0L15 10L0 20z', '#1EB53A') + P('M30 0L15 10L30 20z', '#1EB53A') + P('M0 0H30L15 10z', '#CE1126') + P('M0 20H30L15 10z', '#CE1126') + PS('M0 0L30 20M30 0L0 20', '#fff', 2.4) + C(15, 10, 4.2, '#fff') + ST(15, 8.4, 0.9, '#CE1126') + ST(13.4, 11, 0.9, '#CE1126') + ST(16.6, 11, 0.9, '#CE1126'),
    AGO: H(['#CE1126', '#000']) + PS('M12.4 12.4l5.2-5.2M13 8.6a3.6 3.6 0 1 0 5.2 3.4', '#F9D616', 1) + ST(15.4, 8.8, 0.9, '#F9D616'),
    MOZ: H(['#009A44', '#fff', '#000', '#fff', '#FCE100'], [6, 0.6, 6, 0.6, 6]) + P('M0 0L13 10L0 20z', '#D21034') + ST(4.6, 10, 2.2, '#FCE100'),
    GNB: R(0, 0, 10, 20, '#CE1126') + R(10, 0, 20, 10, '#FCD116') + R(10, 10, 20, 10, '#009E49') + ST(5, 10, 2.4, '#000'),
    TLS: BG('#DC241F') + P('M0 0L15 10L0 20z', '#FFC726') + P('M0 0L10 10L0 20z', '#000') + ST(3.6, 10, 1.8, '#fff'),
    ESH: H(['#000', '#fff', '#007A3D']) + P('M0 0L10 10L0 20z', '#C4111B') + CRES(16, 10, 2.6, '#C4111B', '#fff', 0.8) + ST(17.6, 10, 1, '#C4111B'),
    GNQ: H(['#3E9A00', '#fff', '#E32118']) + P('M0 0L8 10L0 20z', '#0073CE'),
    SUR: H(['#377E3F', '#fff', '#B40A2D', '#fff', '#377E3F'], [2, 1, 4, 1, 2]) + ST(15, 10, 2.6, '#ECC81D'),
    FLK: BG('#012169') + UJ(0, 0, 15, 10) + C(22, 11, 3.6, '#5B8CC8'),
    // ---- Birlikten ayrılan cumhuriyetler (ulusal bayraklar) ----
    UKR: H(['#0057B7', '#FFD700']),
    BLR: H(['#fff', '#C8312F', '#fff']),
    EST: H(['#0072CE', '#000', '#fff']),
    LVA: H(['#9E3039', '#fff', '#9E3039'], [2, 1, 2]),
    LTU: H(['#FDB913', '#006A44', '#C1272D']),
    MDA: V(['#0046AE', '#FFD200', '#CC092F']),
    GEO: BG('#B0262A') + R(0, 0, 10, 6, '#000') + R(0, 6, 10, 1, '#fff'),
    ARM: H(['#D90012', '#0033A0', '#F2A800']),
    AZE: H(['#0092BC', '#E4002B', '#00AF66']) + CRES(14.4, 10, 2.8, '#fff', '#E4002B', 0.9) + ST(17.4, 10, 1.1, '#fff'),
    KAZ: BG('#00AFCA') + C(15, 9, 3, '#FEC50C') + PS('M2.4 3v14', '#FEC50C', 1.2),
    UZB: H(['#0099B5', '#fff', '#1EB53A']) + R(0, 6.4, 30, 0.6, '#CE1126') + R(0, 13, 30, 0.6, '#CE1126') + CRES(4.4, 3.2, 2, '#fff', '#0099B5', 0.8),
    TKM: BG('#00843D') + R(4, 0, 5, 20, '#D22630') + CRES(14, 5, 2.6, '#fff', '#00843D', 0.9),
    KGZ: BG('#E8112D') + C(15, 10, 4, '#FFEF00') + CS(15, 10, 2.2, '#E8112D', 0.8),
    TJK: H(['#CC0000', '#fff', '#006600'], [2, 3, 2]) + P('M13 11.4h4l.4-2-1 .6-1.4-1.4-1.4 1.4-1-.6z', '#F8C300'),
    KFS: NORDIC('#fff', '#003580')
  };
  // Oyunda rejim değişirse: tarihsel karşılığı olanlar
  var ALT = {
    IRQ: function (c) { return c.gov !== 'monarchy' && c.govSince > 0 ? 'IRQ59' : null; },
    LBY: function (c) { return c.gov !== 'monarchy' && c.govSince > 0 ? 'LBY69' : null; },
    AFG: function (c) { return c.gov !== 'monarchy' && c.gov !== 'communist' && c.govSince > 0 ? 'AFG73' : null; },
    ETH: function (c) { return c.gov !== 'monarchy' && c.govSince > 0 ? 'ETH74' : null; }
  };
  D.LBY69 = H(['#CE1126', '#fff', '#000']);
  D.ETH74 = H(['#078930', '#FCDD09', '#DA121A']);
  var SOC = R(0, 0, 9, 7, '#CC0000') + ST(4.5, 3.5, 2.4, '#F5C518'); // sosyalist türev (kantonda kızıl yıldız)
  var COMMUNIST53 = ['SU', 'CHN', 'PRK', 'MNG', 'POL', 'CSK', 'HUN', 'ROU', 'BGR', 'ALB', 'YUG', 'DDR', 'DRV'];

  F.key = function (s, id) {
    var c = s && s.countries && s.countries[id];
    if (c && ALT[id]) { var k = ALT[id](c); if (k) return k; }
    return D[id] ? id : null;
  };
  F.body = function (s, id) {
    var c = s && s.countries && s.countries[id], k = F.key(s, id), b;
    if (k) b = D[k];
    else { // tanımsız (ör. isyancı grup): kimlik rengi ve beyaz şerit
      var col = CW.MapColor ? CW.MapColor.ident(id) : '#888';
      b = BG(col) + R(0, 8.5, 30, 3, 'rgba(255,255,255,.55)');
    }
    if (c && c.gov === 'communist' && c.govSince > 0 && COMMUNIST53.indexOf(id) < 0 && !(ALT[id] && ALT[id](c))) b += SOC;
    return b;
  };
  F.svg = function (s, id, w, h, cls) {
    w = w || 30; h = h || Math.round(w * 2 / 3);
    return '<svg class="flag ' + (cls || '') + '" width="' + w + '" height="' + h + '" viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">' + F.body(s, id) + '</svg>';
  };
  F.has = function (id) { return !!D[id]; };
})();
