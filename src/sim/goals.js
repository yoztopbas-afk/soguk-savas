// V0.10 Aşama 2: ülkelerin stratejik hedefleri (CW.Goals). "Güven, itaat değildir."
// Her ülkenin ağırlıklı 1–3 hedefi vardır. Başlangıç yazılı gündemden (Region.AGENDA) gelir; yönetim değişikliği, savaş,
// tehdit ve ekonomik dönüşüm hedefleri günceller. Hedefler:
//  1) teklif değerlendirmesine "hedefleriyle uyum" kalemi ekler (hedefle çatışan madde güvenden bağımsız ağır eksi alır),
//  2) ülkenin kendi başına attığı adımları belirler (oyuncu bir şey yapmasa da).
// Rastgelelik kullanmaz. Durum: c.goals = { sig, list: [[hedef, ağırlık]], act: {t, txt} }. Katsayılar CW.TUNE.goals.
(function () {
  'use strict';
  var G = CW.Goals = {};
  var T = function () { return CW.TUNE.goals; };
  G.NAMES = { autonomy: 'Özerklik', lead: 'Bölgesel liderlik', industry: 'Sanayileşme', security: 'Güvenlik', nonal: 'Bağlantısızlık', regime: 'Rejimin sürekliliği', territory: 'Toprak' };
  G.TEXT = {
    autonomy: 'Dış politikasını kendisi belirlemek istiyor; güvense de denetim, üs ve bağımlı statü kabul etmez.',
    lead: 'Bölgesinde söz sahibi olmak istiyor; küçük ortak sayılmaktan hoşlanmaz.',
    industry: 'Teknoloji, kredi ve pazar arıyor; ideolojiden çok kalkınmaya bakar.',
    security: 'Komşu tehdidine karşı somut güvence ve silah arıyor.',
    nonal: 'İki bloktan da yardım alır, hiçbirine askerî olarak bağlanmaz.',
    regime: 'Önceliği iktidarda kalmak; iç siyasetine dokunan her talebe kapalıdır.',
    territory: 'Tartışmalı bölgedeki iddiasından vazgeçmez.'
  };
  // Yazılı gündemin karşılığı (KALİBRASYON; tarihsel eğilim, kesinlik iddiası yok)
  var A = 'autonomy', L = 'lead', I = 'industry', S = 'security', N = 'nonal', R = 'regime', X = 'territory';
  G.BASE = {
    FRA: [A, 1, L, 0.8], GBR: [L, 0.7, S, 0.6], BRD: [S, 0.9, X, 0.7, I, 0.4], ITA: [I, 0.7, S, 0.5], ESP: [R, 0.9, I, 0.6], PRT: [R, 0.8, X, 0.7], GRC: [S, 0.8, X, 0.5], YUG: [A, 1, N, 0.9], CAN: [S, 0.5, A, 0.4],
    POL: [A, 0.6, I, 0.6], ROU: [A, 1, I, 0.7], HUN: [I, 0.6, A, 0.4], CSK: [I, 0.7], DDR: [S, 1, R, 0.8], BGR: [I, 0.6, S, 0.4], ALB: [A, 0.8, R, 0.8],
    EGY: [L, 0.9, I, 0.7, N, 0.6], ISR: [S, 1, X, 0.7], SAU: [R, 1, S, 0.6], IRN: [L, 0.7, R, 0.7, I, 0.5], IRQ: [L, 0.7, X, 0.6], SYR: [S, 0.8, X, 0.7], TUR: [S, 0.9, X, 0.5],
    CHN: [L, 1, I, 0.9, A, 0.8], IND: [N, 1, I, 0.9, L, 0.6], PAK: [S, 0.9, X, 0.8], AFG: [N, 0.8, I, 0.7], IDN: [N, 0.8, L, 0.6, X, 0.5], MYS: [S, 0.6, I, 0.6], JPN: [I, 1, X, 0.6], KOR: [S, 1, I, 0.8], TWN: [S, 1, I, 0.7],
    DRV: [X, 1, S, 0.7], PRK: [R, 1, S, 0.8, X, 0.6], AUS: [S, 0.6], ZAF: [R, 1, S, 0.6], NGA: [L, 0.7, I, 0.6], ETH: [X, 0.7, R, 0.6], SOM: [X, 1, S, 0.5], DZA: [L, 0.7, N, 0.6, A, 0.5], MAR: [X, 0.8, R, 0.7], LBY: [L, 0.7, A, 0.6],
    GHA: [N, 0.7, I, 0.7, L, 0.4], COD: [I, 0.6, R, 0.6], AGO: [S, 0.7, I, 0.5], CUB: [R, 0.8, S, 0.8, L, 0.4], BRA: [L, 0.6, I, 0.9], ARG: [I, 0.7, X, 0.5, A, 0.4], MEX: [A, 0.8, I, 0.6], CHL: [I, 0.7], VEN: [I, 0.6, L, 0.4], COL: [S, 0.5, I, 0.5],
    AUT: [N, 0.9, I, 0.5], FIN: [N, 0.8, I, 0.6], SWE: [N, 0.8, A, 0.6], CHE: [N, 1], IRL: [N, 0.6, I, 0.5], MMR: [N, 0.9, R, 0.5], MNG: [S, 0.8, I, 0.6]
  };
  var real = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && id !== 'SU' && id !== 'USA' && !/^(INS|REB|MUJ)_/.test(id)); };
  var rivalMax = function (s, id) { var m = 0; (CW.Region ? Object.keys(((CW.Region.AGENDA[id] || {}).r) || {}) : []).forEach(function (b) { m = Math.max(m, s.pairs[CW.Diplomacy.pk(id, b)] || 0); }); return m; };
  // Hedefleri değiştiren koşulların özeti; değişmedikçe liste yeniden kurulmaz
  // Olağan seçim rejimi sarsmaz: yalnız darbe, devrim ve kırılgan demokrasi (V0.11.2)
  var shaky = function (s, c) { return c.govSince > 0 && s.t - c.govSince < 60 && (c.gov !== 'democracy' || c.stab < 0.4); };
  G.sig = function (s, id) {
    var c = s.countries[id], pc = c.gdp / Math.max(0.1, c.pop);
    return [c.gov, CW.World.atWar(s, id) ? 1 : 0, CW.Region && CW.Region.isRegional(s, id) ? 1 : 0, pc > 6 ? 2 : pc > 2.5 ? 1 : 0, shaky(s, c) ? 1 : 0, CW.inBloc(s, id), rivalMax(s, id) >= 60 ? 1 : 0].join('|');
  };
  G.build = function (s, id) {
    var c = s.countries[id], B = G.BASE[id] || [], w = {}, pc = c.gdp / Math.max(0.1, c.pop), sov = CW.Diplomacy.sov(c), bloc = CW.inBloc(s, id);
    var add = function (k, v) { w[k] = (w[k] || 0) + v; };
    for (var i = 0; i < B.length; i += 2) add(B[i], B[i + 1]);
    if (pc < 2.5) add(I, 0.45); else if (pc > 6) add(I, -0.2);
    if (sov >= 0.65) add(A, 0.35);
    if (c.flags && c.flags.newState) add(A, 0.3);
    if (CW.World.atWar(s, id)) add(S, 0.6); else if (rivalMax(s, id) >= 60) add(S, 0.25);
    if (CW.Region && CW.Region.isRegional(s, id)) add(L, 0.4);
    if (shaky(s, c)) add(R, 0.5);
    if (c.gov === 'monarchy' || c.gov === 'military' || c.gov === 'authoritarian') add(R, 0.35);
    if (bloc !== 0) { w[N] = 0; if (c.suStatus === 'satellite' && sov < 0.5) add(A, -0.2); }
    var out = Object.keys(w).filter(function (k) { return w[k] >= T().min; }).sort(function (a, b) { return w[b] - w[a] || (a < b ? -1 : 1); }).slice(0, 3).map(function (k) { return [k, CW.round(Math.min(1.2, w[k]), 2)]; });
    return out.length ? out : [[I, 0.4]];
  };
  G.of = function (s, id) {
    if (!real(s, id)) return [];
    var c = s.countries[id]; return c.goals && c.goals.list ? c.goals.list : G.build(s, id); // okuma durumu değiştirmez; kayıt aylık adımda oluşur
  };
  G.w = function (s, id, k) { var g = G.of(s, id); for (var i = 0; i < g.length; i++) if (g[i][0] === k) return g[i][1]; return 0; };

  // ---------- Teklif değerlendirmesi: hedeflerle uyum ----------
  // give: madde bu ülkenin verdiği yükümlülük; take: bu ülkenin kazandığı
  var FIT = {
    give: {
      limit_cooperation: { autonomy: -26, nonal: -26, lead: -12 }, base: { autonomy: -16, nonal: -24, lead: -5 }, port: { autonomy: -8, nonal: -10 }, support: { autonomy: -4, nonal: -5, lead: -3 },
      neutrality: { nonal: 8, autonomy: 4, security: -4 }, territory: { territory: -20, lead: -6 }, embargo: { industry: -6, nonal: -6 }, tech: { industry: -3 }
    },
    take: {
      tech: { industry: 6, lead: 4 }, credit: { industry: 5 }, aid: { industry: 3 }, trade: { industry: 3 }, clearing: { industry: 2 }, mil_aid: { security: 6, territory: 4, regime: 3, nonal: -4 }, security_guarantee: { security: 7, nonal: -14, autonomy: -5, lead: -4 },
      nonaggression: { security: 4, nonal: 3 }, support: { regime: 3, lead: 3 }, territory: { territory: 12 }
    }
  };
  G.fit = function (s, xid, cl) {
    var g = G.of(s, xid); if (!g.length) return null;
    var tab = cl.to === xid ? FIT.take[cl.type] : FIT.give[cl.type];
    if (cl.type === 'trade' || cl.type === 'clearing' || cl.type === 'nonaggression') tab = FIT.take[cl.type]; // karşılıklı maddeler
    if (cl.type === 'concession' && cl.from === xid && cl.kind === 'leftLegal') tab = { regime: -14 };
    if (cl.type === 'org_join') { var o = s.orgs[cl.org]; tab = !o || cl.from !== xid ? null : o.type === 'military' ? { nonal: -26, autonomy: o.leader ? -10 : -3, security: 5 } : o.leader === 'SU' || o.leader === 'USA' ? { nonal: -6, autonomy: -5, industry: 4 } : { nonal: 3, lead: 2 }; }
    if (!tab) return null;
    var v = 0, top = null, tv = 0; g.forEach(function (x) { var d = (tab[x[0]] || 0) * x[1]; v += d; if (Math.abs(d) > Math.abs(tv)) { tv = d; top = x[0]; } });
    return Math.abs(v) < 0.5 ? null : { v: CW.round(v, 1), k: top, why: 'Hedefleriyle uyum: ' + G.NAMES[top].toLocaleLowerCase('tr') };
  };
  // Statü teklifinde hedeflerin payı
  var STAT = { ally: { nonal: -20, autonomy: -6, lead: -4, security: 6 }, dependent: { nonal: -26, autonomy: -18, lead: -14 }, satellite: { nonal: -40, autonomy: -28, lead: -24 }, soviet: { nonal: -40, autonomy: -40, lead: -34, regime: -20 } };
  G.status = function (s, xid, st) { var tab = STAT[st]; if (!tab) return null; var v = 0, top = null, tv = 0; G.of(s, xid).forEach(function (x) { var d = (tab[x[0]] || 0) * x[1]; v += d; if (Math.abs(d) > Math.abs(tv)) { tv = d; top = x[0]; } }); return Math.abs(v) < 0.5 ? null : { v: CW.round(v, 1), k: top }; };

  // ---------- Kendi adımları (her ülke yılda bir; ay ülkeye bağlı) ----------
  var act = function (s, c, txt, news) { c.goals.act = { t: s.t, txt: txt }; if (news) CW.news(s, c.name + ': ' + txt, null, 1, 'world'); };
  var bump = function (s, id, sp, d) { var r = s.rel[id]; if (r && r[sp]) r[sp].trust = CW.clamp(r[sp].trust + d, -100, 100); };
  var tie = function (s, a, b, txt) { CW.remember(s, b, a, 'visit', 3, txt); CW.Ties.onEvent(s, 'treaty', [a, b]); };
  G.ACT = {
    nonal: function (s, c, w) {
      var r = s.rel[c.id], d = r.SU.trust - r.USA.trust;
      if (Math.abs(d) > T().balance) { var o = d > 0 ? 'USA' : 'SU'; bump(s, c.id, o, 3 * w); act(s, c, (o === 'USA' ? 'Washington' : 'Moskova') + ' ile dengeyi yeniden kurmak için temas aradı.', true); return true; }
      var p = Object.keys(s.countries).filter(function (id) { return id !== c.id && real(s, id) && G.w(s, id, 'nonal') >= 0.5 && CW.Ties.trust(s, c.id, id) < 45 && (s.pairs[CW.Diplomacy.pk(c.id, id)] || 0) < 30; }).sort(function (a, b) { return CW.Ties.trust(s, c.id, b) - CW.Ties.trust(s, c.id, a) || (a < b ? -1 : 1); })[0];
      if (p) { tie(s, c.id, p, 'Bağlantısızlık danışması'); act(s, c, CW.cname(s, p) + ' ile bağlantısızlık danışması yaptı.'); return true; }
      return false;
    },
    autonomy: function (s, c, w) {
      if (c.sov !== undefined) c.sov = CW.clamp(c.sov + 0.006 * w, 0.05, 0.97);
      if (CW.isMember(s, 'NATO', c.id) && w >= 0.8) { s.orgs.NATO.cohesion = Math.max(0, s.orgs.NATO.cohesion - 0.004); act(s, c, 'Avrupa\'da Washington\'dan bağımsız bir hat savundu.', true); return true; }
      if (c.suStatus === 'satellite') { act(s, c, 'Moskova\'ya danışmadan Batı ile ticaret görüşmesi yaptı.'); bump(s, c.id, 'USA', 1); return true; }
      act(s, c, 'dış politikada kendi yolunu izlediğini açıkladı.'); return true;
    },
    lead: function (s, c, w) {
      var n = Object.keys(s.countries).filter(function (id) { var o = s.countries[id]; return id !== c.id && real(s, id) && o.region === c.region && o.gdp < c.gdp * 0.7 && (s.pairs[CW.Diplomacy.pk(c.id, id)] || 0) < 30; }).sort(function (a, b) { return CW.Ties.trust(s, b, c.id) - CW.Ties.trust(s, a, c.id) || (a < b ? -1 : 1); })[0];
      if (['ally', 'strategic', 'dependent'].indexOf(c.suStatus) >= 0) { c.relBase = c.relBase || {}; c.relBase.SU = Math.max(-40, (c.relBase.SU || 0) - T().leadDrift * w); }
      if (!n) return false; tie(s, c.id, n, 'Bölgesel destek'); act(s, c, CW.cname(s, n) + ' üzerinde etkisini artırdı; bölgesinde önderlik istiyor.', CW.Region.isRegional(s, c.id)); return true;
    },
    industry: function (s, c, w) { c.g += 0.0015 * w; act(s, c, 'sanayileşme için iki blokla da teknoloji ve kredi görüştü.'); return true; },
    security: function (s, c, w) { if (!(rivalMax(s, c.id) >= 45 || CW.World.atWar(s, c.id))) return false; c.mil *= 1 + 0.015 * w; c.g -= 0.0005 * w; act(s, c, 'komşu tehdidine karşı savunmasını güçlendirdi.'); return true; },
    regime: function (s, c, w) { c.stab = CW.clamp(c.stab + 0.006 * w, 0.05, 0.95); if (c.eco < -0.4 && c.left !== undefined) c.left = CW.clamp(c.left - 0.004 * w, 0.01, 0.95); act(s, c, 'iktidarını sağlamlaştırmak için muhalefet üzerindeki denetimi artırdı.'); return true; },
    territory: function (s, c, w) {
      var z = (CW.Region.AGENDA[c.id] || {}).z || {}, b = Object.keys(z).filter(function (id) { return real(s, id); })[0]; if (!b) return false;
      var k = CW.Diplomacy.pk(c.id, b); s.pairs[k] = Math.min(75, Math.max(s.pairs[k] || 0, (s.pairs[k] || 0) + 1.2 * w)); act(s, c, z[b] + ' üzerindeki iddiasını yineledi.', (s.pairs[k] || 0) >= 50); return true;
    }
  };
  G.month = function (s) {
    Object.keys(s.countries).forEach(function (id) {
      if (!real(s, id) || !s.rel[id]) return; if (!s.countries[id].goals) s.countries[id].goals = { sig: G.sig(s, id), list: G.build(s, id) };
      if ((CW.hashStr('goal' + id) + s.t) % 12 !== 0) return;
      var c = s.countries[id], sg = G.sig(s, id), old = G.of(s, id);
      if (c.goals.sig !== sg) {
        var nw = G.build(s, id), a = old[0] && old[0][0], b = nw[0][0]; c.goals.sig = sg; c.goals.list = nw;
        if (a && a !== b && G.BASE[id]) CW.hist(s, c.name + ' için öncelik değişti: ' + G.NAMES[b].toLocaleLowerCase('tr') + '.', 1, 'world');
      }
      var g = c.goals.list, y = CW.year(s.t); for (var i = 0; i < g.length; i++) { var x = g[(y + i) % g.length]; if (G.ACT[x[0]](s, c, x[1])) break; }
    });
  };
  // ---------- Oyuncunun gördüğü (KGB ölçüsünde): en belirgin hedef herkesçe bilinir ----------
  G.view = function (s, id) {
    var g = G.of(s, id), lv = CW.Know ? CW.Know.lvl(s, id) : 3, n = lv >= 2 ? 3 : lv === 1 ? 2 : 1, c = s.countries[id];
    return { list: g.slice(0, n).map(function (x) { return { k: x[0], name: G.NAMES[x[0]], text: G.TEXT[x[0]], str: lv >= 2 ? (x[1] >= 0.9 ? 'çok güçlü' : x[1] >= 0.6 ? 'güçlü' : 'orta') : null }; }), hidden: Math.max(0, g.length - n), act: lv >= 1 && c.goals && c.goals.act ? c.goals.act : null };
  };
})();
