// Sade ve tutarlı çizgi ikonları (20×20, 1.6 kalınlık, currentColor). Emoji kullanılmaz.
(function () {
  'use strict';
  var P = {
    map: 'M2 5l5-2 6 2 5-2v12l-5 2-6-2-5 2zM7 3v12M13 5v12',
    overview: 'M3 3h6v6H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 11h6v6H3z',
    economy: 'M3 17h14M5 14V9M9 14V6M13 14v-4M17 14V4',
    politics: 'M10 2l7 4H3zM4 7v7M8 7v7M12 7v7M16 7v7M2 16h16',
    republics: 'M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z',
    institutions: 'M10 3a3 3 0 110 6 3 3 0 010-6zM4 17c0-3 3-5 6-5s6 2 6 5',
    diplomacy: 'M2 10l4-4 4 3 4-3 4 4-4 4-4-3-4 3zM6 6l4 3 4-3',
    military: 'M10 2l6 3v5c0 4-3 6-6 8-3-2-6-4-6-8V5z',
    science: 'M10 9a1 1 0 110 2 1 1 0 010-2zM3 10c0-2 3-4 7-4s7 2 7 4-3 4-7 4-7-2-7-4zM6 4c2-1 5 2 7 6s2 8 1 8',
    intel: 'M2 10s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6zM10 7a3 3 0 110 6 3 3 0 010-6z',
    culture: 'M7 15V4l10-2v11M7 15a2 2 0 11-4 0 2 2 0 014 0zM17 13a2 2 0 11-4 0 2 2 0 014 0z',
    files: 'M3 4h5l2 2h7v10H3z',
    folder: 'M3 4h5l2 2h7v10H3z',
    history: 'M10 3a7 7 0 107 7M10 6v4l3 2M17 3v4h-4',
    save: 'M4 3h10l3 3v11H4zM7 3v5h6V3M7 17v-5h6v5',
    bell: 'M10 3c3 0 5 2 5 5v4l2 2H3l2-2V8c0-3 2-5 5-5zM8 16a2 2 0 004 0',
    play: 'M6 4l10 6-10 6z',
    pause: 'M6 4h3v12H6zM11 4h3v12h-3z',
    forward: 'M4 4l6 6-6 6M10 4l6 6-6 6',
    next: 'M5 4l7 6-7 6M13 4v12',
    close: 'M5 5l10 10M15 5L5 15',
    back: 'M12 4l-6 6 6 6',
    chev: 'M5 8l5 5 5-5',
    menu: 'M3 5h14M3 10h14M3 15h14',
    plus: 'M10 4v12M4 10h12',
    minus: 'M4 10h12',
    fit: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4',
    star: 'M10 2l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z',
    warn: 'M10 3l8 14H2zM10 8v4M10 14v1',
    people: 'M7 9a2.5 2.5 0 110-5 2.5 2.5 0 010 5zM14 9a2 2 0 110-4 2 2 0 010 4zM2 16c0-3 2-5 5-5s5 2 5 5M12 12c3 0 6 1 6 4',
    ruble: 'M7 17V3h5a3 3 0 010 6H5M5 12h7',
    dollar: 'M10 2v16M14 6c0-2-2-2.5-4-2.5S6 4 6 6s2 3 4 3.5 4 1.5 4 3.5-2 3-4 3-4-1-4-3',
    party: 'M4 17V4h9l-2 3 2 3H4',
    shield: 'M10 2l6 3v5c0 4-3 6-6 8-3-2-6-4-6-8V5z',
    gauge: 'M3 14a7 7 0 1114 0M10 14l4-5',
    tension: 'M2 14l4-6 3 4 3-7 3 5 3-3',
    globe: 'M10 2a8 8 0 110 16 8 8 0 010-16zM2 10h16M10 2c3 3 3 13 0 16M10 2c-3 3-3 13 0 16',
    check: 'M4 10l4 4 8-8',
    capital: 'M10 6a4 4 0 110 8 4 4 0 010-8z',
    // Orak ve çekiç (projeye özgü sade çizim)
    handshake: 'M2 10l4-4 3 1 3-2 3 1 3 4-3 3-4-3-2 1M6 6l-4 4 5 5 2-1 2 2 2-1 2 2 3-3',
    document: 'M5 2h7l4 4v12H5zM12 2v4h4M8 9h6M8 12h6M8 15h4',
    trade: 'M3 7h12l-3-3M17 13H5l3 3',
    more: 'M5 10h.01M10 10h.01M15 10h.01',
    emblem: 'M12.5 3.2A6.3 6.3 0 1 1 4.6 12.8M4.6 12.8L3 16.2M3 16.2l2.4-.6M10.1 4.9L8.5 3.3 4.3 7.5 5.9 9.1zM8 7l7.8 7.8'
  };
  CW.ICON = function (name, size, extra) {
    var d = P[name] || P.overview, z = size || 18;
    return '<svg class="ic" width="' + z + '" height="' + z + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '><path d="' + d + '"/></svg>';
  };
  CW.ICON.paths = P;
  CW.ICON.hydrate = function (root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = CW.ICON(el.dataset.icon, +el.dataset.size || 18); el.removeAttribute('data-icon'); });
  };
})();
