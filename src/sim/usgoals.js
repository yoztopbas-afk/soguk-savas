// V0.9.7: ABD'nin kendi stratejik hedefleri. Washington yalnız tepki vermez; durumuna göre en çok iki uzun vadeli hedef seçer,
// teklif planını (Geo.usPlan) bu hedeflere yöneltir ve hedefin kendi etkisini uygular. Oyuncu planları KGB'nin Washington istasyonu ölçüsünde görür.
(function () {
  'use strict';
  var UG = CW.USGoals = {};
  var NEAR = { soviet: 1, satellite: 1, dependent: 1, ally: 1, strategic: 1 };
  var yr = function (s) { return CW.year(s.t); };
  var alive = function (s, id) { var c = s.countries[id]; return c && c.alive ? c : null; };

  UG.OBJ = {
    china: { name: 'Çin\'i Sovyet bloğundan koparmak',
      score: function (s) { var c = alive(s, 'CHN'); return c && NEAR[c.suStatus] && yr(s) >= 1960 ? 3 + (s.flags.sinoSplit ? -3 : 0) : 0; },
      targets: function (s) { return ['CHN']; },
      month: function (s) { var r = s.rel.CHN; if (!r) return; r.USA.trust = CW.clamp(r.USA.trust + 0.25, -100, 100); r.SU.trust = CW.clamp(r.SU.trust - 0.05, -100, 100); } },
    europe: { name: 'Batı Avrupa\'yı ittifakta tutmak',
      score: function (s) { return UG.drifting(s).length * 0.8; },
      targets: function (s) { return UG.drifting(s); },
      month: function (s) { UG.drifting(s).forEach(function (id) { s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust + 0.2, -100, 100); }); var o = s.orgs.NATO; if (o && o.active && o.cohesion !== undefined) o.cohesion = Math.min(1, o.cohesion + 0.002); } },
    oil: { name: 'Petrol üreticilerini Batı\'da tutmak',
      score: function (s) { return yr(s) < 1960 ? 0 : UG.oilDrift(s).length * 0.9 + (s.flags.oilWeapon && s.t < s.flags.oilWeapon ? 2 : 0); },
      targets: function (s) { return UG.oilDrift(s); },
      month: function (s) { UG.oilDrift(s).forEach(function (id) { s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust + 0.2, -100, 100); }); } },
    tech: { name: 'Bilgisayar ve uzay yarışında üstünlük',
      score: function (s) { return UG.techGap(s) > -0.5 ? 2 + UG.techGap(s) : 0; },
      targets: function () { return []; },
      month: function (s) { var us = s.sci && s.sci.us; if (!us) return; ['computing', 'space', 'industry'].forEach(function (f) { if (typeof us[f] === 'number') us[f] += 0.003; }); } },
    allies: { name: 'Zor durumdaki Sovyet müttefiklerine alternatif teklif',
      score: function (s) { return UG.weakAllies(s).length * 0.7; },
      targets: function (s) { return UG.weakAllies(s); },
      month: function () {} } // etkisi teklif planı üzerinden: hedef ülkelere gerçek ABD yardım teklifi gider
  };
  UG.drifting = function (s) { return ((s.orgs.NATO && s.orgs.NATO.members) || []).filter(function (id) { var c = alive(s, id), r = s.rel[id]; return c && id !== 'USA' && r && (r.SU.trust > 15 || (c.suStatus && c.suStatus !== 'none')); }).slice(0, 4); };
  UG.oilDrift = function (s) { return Object.keys(CW.Influence.OIL || {}).filter(function (id) { var c = alive(s, id); return c && s.rel[id] && c.suStatus && c.suStatus !== 'none' && c.suStatus !== 'satellite'; }).slice(0, 4); };
  UG.weakAllies = function (s) { return Object.values(s.countries).filter(function (c) { var r = s.rel[c.id]; return c.alive && c.id !== 'USA' && r && ['ally', 'strategic', 'econ', 'dependent'].indexOf(c.suStatus) >= 0 && (r.SU.trust < 15 || (c.g !== undefined && c.g < 0.01)); }).map(function (c) { return c.id; }).slice(0, 3); };
  UG.techGap = function (s) { var su = s.sci && s.sci.lvl, us = s.sci && s.sci.us; if (!su || !us) return -1; var d = -Infinity; ['computing', 'space'].forEach(function (f) { if (typeof su[f] === 'number' && typeof us[f] === 'number') d = Math.max(d, su[f] - us[f]); }); return d === -Infinity ? -1 : d; };

  UG.init = function (s) { if (!s.usg || typeof s.usg !== 'object') s.usg = { obj: [], t: -99 }; return s.usg; };
  UG.month = function (s) {
    var G = UG.init(s);
    if (s.t - G.t >= 12) {
      G.t = s.t;
      var ranked = Object.keys(UG.OBJ).map(function (k) { return { k: k, sc: UG.OBJ[k].score(s) }; }).filter(function (x) { return x.sc > 1; }).sort(function (a, b) { return b.sc - a.sc || a.k.localeCompare(b.k); }).slice(0, 2);
      var prev = G.obj.map(function (o) { return o.id; });
      G.obj = ranked.map(function (x) { var o = G.obj.filter(function (y) { return y.id === x.k; })[0]; return o || { id: x.k, start: s.t }; });
      G.obj.forEach(function (o) { if (prev.indexOf(o.id) < 0 && UG.seen(s) >= 1) CW.note(s, 'intel', 'KGB: Washington\'ın yeni stratejik hedefi', UG.OBJ[o.id].name + '.', 'power'); });
    }
    G.obj.forEach(function (o) { UG.OBJ[o.id].month(s); });
  };
  // Teklif planı odağı (Geo.usPlan aday puanına eklenir)
  UG.focus = function (s, c) {
    var G = s.usg; if (!G || !G.obj) return 0;
    return G.obj.some(function (o) { return UG.OBJ[o.id].targets(s).indexOf(c.id) >= 0; }) ? 3 : 0;
  };
  // Görünürlük: Washington'daki KGB istasyon düzeyi (0: bilinmiyor, 1: hedef adı, 2+: hedef ülkeler)
  UG.seen = function (s) { return CW.KGB && CW.KGB.lvl ? CW.KGB.lvl(s, 'USA') : 0; };
  UG.view = function (s) {
    var G = s.usg || { obj: [] }, L = UG.seen(s);
    if (L < 1) return { known: false, why: 'KGB\'nin Washington\'da istasyonu yok: ABD\'nin stratejik planları bilinmiyor.' };
    return { known: true, lvl: L, list: G.obj.map(function (o) { return { name: UG.OBJ[o.id].name, since: o.start, targets: L >= 2 ? UG.OBJ[o.id].targets(s).map(function (id) { return s.countries[id] ? s.countries[id].name : id; }) : null }; }) };
  };
})();
