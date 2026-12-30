// Harita renkleri (saf fonksiyonlar, DOM gerektirmez; testlerde de kullanılır).
// Her mod farklı bir simülasyon verisini gösterir; renkler gerçek dünya durumundan hesaplanır.
(function () {
  'use strict';
  var MC = CW.MapColor = {};
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  var mix = MC.mix = function (a, b, t) { var A = hex(a), B = hex(b); t = CW.clamp(t, 0, 1); return '#' + A.map(function (x, i) { return Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0'); }).join(''); };
  MC.dark = function (c) { var h = hex(c); return h[0] * 0.299 + h[1] * 0.587 + h[2] * 0.114 < 112; };
  var scale3 = MC.scale3 = function (a, m, b, t) { return t < 0.5 ? mix(a, m, t * 2) : mix(m, b, (t - 0.5) * 2); };
  MC.C = {
    su: '#A32930', sat: '#C85B5F', ally: '#D78080', partner: '#E3AAA3', redOther: '#C99A86',
    us: '#405D85', west: '#7894B2', westLean: '#A7B6C6', china: '#A8794F', chinaLean: '#D3BBA0',
    sea: '#1F2937', land0: '#D9CBA6', none: '#CFC6B4', colonyMix: '#F2EBDD'
  };
  // Siyasi haritada ülkelerin kendi kimlik renkleri (dönem atlası tonları)
  var ATLAS = ['#C9B27C', '#A9B48A', '#C7A08A', '#B4A3B8', '#9FB0A2', '#D1B990', '#B9A27A', '#A6AFC0', '#C4AE9C', '#B8BE94', '#CDB0A2', '#AEB7A0'];
  var IDENT = { SU: '#A32930', USA: '#405D85', GBR: '#B07A66', FRA: '#6F86A6', BRD: '#8E937C', DDR: '#B98C8C', CHN: '#C0A07E', JPN: '#D6BF97', IND: '#BFA463', ITA: '#9DAF83', ESP: '#D0B36D', TUR: '#B0907A', POL: '#C49AA6', YUG: '#9A8FB0', CAN: '#B26E6E', BRA: '#9CB07C', AUS: '#C7A46E', EGY: '#D5BE87', IRN: '#A6B48C', SWE: '#88A0B8', PRT: '#94A37A', BEL: '#B9A55F', NLD: '#C99A5E', ARG: '#8FB0C2', MEX: '#B39C78', IDN: '#C49F80', PAK: '#8EA88A', SAU: '#C5B079', CSK: '#A79BC0', HUN: '#B39A80', ROU: '#C2A275', BGR: '#9EB08E' };
  MC.ident = function (id) { if (IDENT[id]) return IDENT[id]; return ATLAS[CW.hashStr(id) % ATLAS.length]; };

  // V0.11.4: tid toprak ya da kaydı olan bölge kodudur; sahibi tek kaynaktan okunur
  var own = function (s, tid) { return CW.Land.owner(s, tid); }, colo = function (s, tid) { var e = CW.Land.at(s, tid); return CW.Land.colony(s, tid) || e && e.kol; };
  MC.repOf = function (s, tid) { var e = CW.Land.at(s, tid); if (e && e.o === 'SU' && s.reps[e.rep]) return s.reps[e.rep]; return Object.values(s.reps).filter(function (r) { return (r.terrs || [r.terr]).indexOf(tid) >= 0; })[0] || null; };
  var WEST_MIL = ['NATO', 'ANZUS', 'SEATO', 'CENTO'];
  // Nüfuz kategorisi (simülasyon durumundan)
  MC.bloc = function (s, id) {
    if (id === 'SU') return 'su'; if (id === 'USA') return 'us';
    var c = s.countries[id], Po = CW.Pole, third = Po && Po.cur(s); if (!c) return 'none';
    if (third) { if (Po.has(s, id)) return 'china'; if (Po.near(s, id)) return 'chinaLean'; } // V0.12.1: üçüncü güç merkezi hangi ülkeyse o renkte
    if (c.suStatus === 'satellite') return 'sat';
    if (c.suStatus === 'ally' || c.suStatus === 'dependent') return 'ally';
    if (c.suStatus === 'strategic' || c.suStatus === 'econ' || c.suStatus === 'partner') return 'partner';
    if (id === 'CHN' && s.flags.chinaPole && !third) return 'china';
    if (c.flags && c.flags.chinaAligned && s.flags.chinaPole && !third) return 'chinaLean';
    if (WEST_MIL.some(function (o) { return CW.isMember(s, o, id); })) return 'west';
    if (c.gov === 'communist') return 'redOther';
    if (CW.orient(s, id) < -0.3) return 'westLean';
    return 'none';
  };
  MC.BLOC_NAMES = { su: 'Sovyetler Birliği', sat: 'Sovyet uydu devletleri', ally: 'Sovyet müttefikleri', partner: 'Stratejik / ekonomik ortaklar', redOther: 'Bağımsız sosyalist yönetimler', china: 'Çin (bağımsız kutup)', chinaLean: 'Çin\'e yakın ülkeler', us: 'ABD', west: 'Batı askerî ittifakları', westLean: 'Batı\'ya yakın', none: 'Bağlantısız / tarafsız' };
  MC.blocName = function (s, k) { var P = CW.Pole, C = s && P && P.cur(s); return C && k === 'china' ? P.name(s, C.id) + ' (üçüncü güç merkezi)' : C && k === 'chinaLean' ? CW.ek(P.name(s, C.id), 'e') + ' yakın ülkeler' : MC.BLOC_NAMES[k]; };
  MC.influence = function (s, tid) {
    var owner = own(s, tid) || tid; if (owner === 'SU') return MC.C.su;
    var c = s.countries[owner]; if (!c) return MC.C.none;
    var b = MC.bloc(s, owner), col;
    if (b === 'none') col = mix(MC.C.land0, ATLAS[CW.hashStr(owner) % ATLAS.length], 0.25);
    else col = MC.C[b];
    // Nüfuz derecesi: Moskova'ya güven azaldıkça kırmızı tonlar açılır
    if ((b === 'sat' || b === 'ally' || b === 'partner') && s.rel[owner]) col = mix(col, '#F1E7D8', CW.clamp((50 - s.rel[owner].SU.trust) / 200, 0, 0.3));
    if (colo(s, tid)) col = mix(col, MC.C.colonyMix, 0.35);
    return col;
  };
  MC.political = function (s, tid) {
    var owner = own(s, tid); if (owner === 'SU') return MC.C.su;
    var col = MC.ident(owner || tid);
    if (colo(s, tid)) col = mix(col, MC.C.colonyMix, 0.45);
    return col;
  };
  MC.diplomatic = function (s, tid) {
    var owner = own(s, tid); if (owner === 'SU') return '#7A1E24';
    if (!s.rel[owner]) return MC.C.none;
    return scale3('#3E4C5C', '#E6DCC4', '#B23A3F', (s.rel[owner].SU.trust + 100) / 200);
  };
  // Ekonomik bağlantılar: Moskova ile ekonomik ilişki (ticaret, takas, Comecon) vs dolar sistemi
  MC.economic = function (s, tid) {
    var owner = own(s, tid); if (owner === 'SU') return '#7A1E24';
    if (!s.rel[owner]) return MC.C.none;
    var R = s.rel[owner], v = (R.SU.econ - R.USA.econ * 0.7) / 100;
    var tre = s.treaties.some(function (t) { return t.status === 'active' && t.parties.indexOf(owner) >= 0 && t.parties.indexOf('SU') >= 0 && t.clauses.some(function (x) { return x.type === 'trade' || x.type === 'clearing' || x.type === 'credit' || x.type === 'aid'; }); });
    var col = scale3('#46627E', '#E4D9BF', '#A8432F', CW.clamp(0.5 + v * 0.8, 0, 1));
    return tre ? mix(col, '#8E2A1E', 0.25) : col;
  };
  MC.military = function (s, tid) {
    var owner = own(s, tid); if (owner === 'SU') return '#5B1A1E';
    var c = s.countries[owner]; if (!c) return MC.C.none;
    var b = mix('#ECE4D2', '#2F3438', Math.log(1 + c.mil) / Math.log(101));
    if (CW.World.atWar(s, owner)) b = mix(b, '#A32930', 0.35);
    return b;
  };
  // Krizler: istikrarsızlık, darbe riski, bağımsızlık baskısı, savaş
  MC.crisisRisk = function (s, tid) {
    var owner = own(s, tid), col = CW.Land.colony(s, tid);
    if (owner === 'SU') { var r = MC.repOf(s, tid); return r ? CW.clamp((r.protest || 0) * 1.2 + Math.max(0, r.nat - 50) / 100, 0, 1) : 0; }
    var c = s.countries[owner]; if (!c) return 0;
    var ks = CW.Know ? CW.Know.num(s, owner, 'stab') : null, st = ks && !ks.hidden ? ks.v : CW.Intel.public(s, owner).stab; // V0.9: bilinen değer, yoksa resmî
    var v = (1 - st) * 0.8 + (CW.World.atWar(s, owner) ? 0.35 : 0);
    if (col) v = Math.max(v, col.pr);
    if (s.crisis && s.crisis.where && s.crisis.where === owner) v = 1;
    return CW.clamp(v - 0.25, 0, 1);
  };
  MC.crisis = function (s, tid) { return scale3('#E7DFCB', '#D9A05B', '#8E1F1F', MC.crisisRisk(s, tid)); };
  MC.internal = function (s, tid, metric) {
    if (own(s, tid) !== 'SU') return '#D2CBBB';
    var r = MC.repOf(s, tid); if (!r) return MC.C.su;
    var v = metric === 'trust' ? r.trust / 100 : metric === 'nat' ? 1 - r.nat / 100 : metric === 'wealth' ? CW.clamp((r.wealth - 0.25) / 0.6, 0, 1) : r.sat / 100;
    return scale3('#6B1C1C', '#D9A95A', '#6F8A4E', v);
  };
  MC.color = function (s, tid, mode, metric) {
    var f = MC[mode] || MC.influence;
    return mode === 'internal' ? MC.internal(s, tid, metric) : f(s, tid);
  };
})();
