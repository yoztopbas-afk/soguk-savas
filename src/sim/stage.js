// V0.10 Aşama 8: sunum verisi (CW.Stage). Yalnızca okur: durumu, RNG'yi ve sayaçları değiştirmez.
//  meeting: Prezidyum toplantısı (üye üye tutum, ittifaklar, eğilim) — yasa, karar dosyası ya da genel gündem
//  room: durum odası (aktif krizler ve zincirler), press: aynı olay dört başkentte, decade: on yıl raporu
(function () {
  'use strict';
  var G = CW.Stage = {};
  var near = function (v) { return v >= 0.56 ? 'yes' : v <= 0.44 ? 'no' : 'undecided'; };
  G.STAND = { yes: 'destekliyor', no: 'karşı', undecided: 'kararsız' };
  // Konu: 'leader' | 'law:<yasa>:<düzey>' | 'dec:<dosya>:<seçenek>'
  G.meeting = function (s, topic) {
    var p = String(topic || 'leader').split(':'), M = CW.Ambition.members(s), F = CW.DATA.factions, out = { topic: topic, rows: [] }, f;
    if (p[0] === 'law') {
      var d = CW.DATA.laws[p[1]], to = +p[2]; if (!d || !d.levels[to] || to === s.laws[p[1]]) return null;
      var S = CW.Politics.lawSupport(s, p[1], to); out.title = d.name + ': ' + d.levels[to];
      out.rule = 'Son sözü Merkez Komitesi söyler: destek %' + CW.fmt(S.total * 100) + ' (gereken %45). Masadaki tutumlar üyelerin hiziplerinden okunur.';
      f = function (c) { var v = S.detail[c.faction], w = (F[c.faction].pref[p[1]] || 0) * Math.sign(to - s.laws[p[1]]); return { st: near(v), why: F[c.faction].name + (w > 0.2 ? ' bu yönü istiyor' : w < -0.2 ? ' bu yöne karşı' : ' için öncelikli değil') + (Math.abs(s.factions[c.faction].app - 50) > 12 ? '; lidere onayı ' + CW.fmt(s.factions[c.faction].app) : '') }; };
    } else if (p[0] === 'dec') {
      var D = s.decisions.filter(function (x) { return x.id === p[1]; })[0], k = D && CW.Alliance.OPT[D.ev] && CW.Alliance.OPT[D.ev][+p[2]], E = k && CW.Alliance.EVENTS[k]; if (!E) return null;
      out.title = D.title + ': ' + CW.Events.options(s, D)[+p[2]].t; out.rule = 'Karar sizindir; oylama yapılmaz. Ama her üye bugünkü tutumunu hatırlar ve sadakatine yansır.';
      f = function (c) { var v = E.f[c.faction] || 0; return { st: v >= 3 ? 'yes' : v <= -3 ? 'no' : 'undecided', why: F[c.faction].name + (v ? '; hafızasında kalır (' + CW.sgn(v) + ')' : ' için belirleyici değil') }; };
    } else {
      out.title = 'Liderin durumu'; out.rule = 'Resmî bir oylama değil: bugün liderlik masaya gelse kimin nerede duracağı (sadakate göre).';
      f = function (c) { var m = CW.Alliance.memView(s, c)[0]; return { st: near(c.loyal / 100), why: 'sadakat ' + CW.fmt(c.loyal) + (m ? '; aklında: ' + m.txt : '') }; };
    }
    M.forEach(function (c) { var r = f(c); out.rows.push({ id: c.id, name: c.name, faction: F[c.faction].name, office: c.office && s.inst[c.office] ? s.inst[c.office].name : '', st: r.st, why: r.why }); });
    out.n = { yes: 0, no: 0, undecided: 0 }; out.rows.forEach(function (r) { out.n[r.st]++; });
    out.pacts = CW.Alliance.view(s).list.filter(function (P) { return P.lead; }).map(function (P) {
      var ids = [P.lead.id].concat(P.m.map(function (c) { return c.id; })), st = out.rows.filter(function (r) { return ids.indexOf(r.id) >= 0; }).map(function (r) { return r.st; }), same = st.every(function (x) { return x === st[0]; });
      return { txt: P.lead.name + ' ve ' + P.m.map(function (c) { return c.name; }).join(', '), st: same ? st[0] : 'split', why: P.why };
    });
    return out;
  };
  // Durum odası: her satır gerçek bir kayda dayanır; cid haritada açılacak ülke
  G.room = function (s) {
    var out = [], add = function (kind, cid, title, txt, t, link) { out.push({ kind: kind, cid: cid && s.countries[cid] ? cid : null, title: title, txt: txt || '', t: t, link: link || null }); };
    if (s.crisis) { var cc = String(s.crisis.cause || '').split('_')[1]; add('crisis', cc, s.crisis.name, 'Süper güçler arasında açık kriz. Gerilim ' + CW.fmt(s.tension) + '.', s.crisis.t); }
    s.wars.filter(function (w) { return w.active && (w.suLevel >= 1 || w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); }).forEach(function (w) { add('war', w.b.filter(function (x) { return x !== 'SU'; })[0], w.name, CW.Military.summary(s, w), w.start, 'war:' + w.id); });
    var B = s.blocs && s.blocs.cur; if (B && s.countries[B.cid]) add('bloc', B.cid, s.countries[B.cid].name + ': ' + CW.Bloc.KINDS[B.k].name, (CW.Bloc.view(s, B.cid) || [])[0], B.t);
    ((s.conseq && s.conseq.list) || []).slice().sort(function (a, b) { return b.t - a.t; }).forEach(function (x) { var K = CW.Conseq.KINDS[x.k]; if (K) add('chain', x.c, K.name + (s.countries[x.c] ? ' — ' + s.countries[x.c].name : ''), 'İzlenen: ' + K.watch(s, x), x.t); });
    return out;
  };
  // Dünya basını: Moskova, Washington ve Delhi metinleri haberin kendisinden; Pekin'in tutumu Çin'in bugünkü çizgisinden
  G.china = function (s) { var c = s.countries.CHN; if (!c || !c.alive) return null; return s.flags.sinoSplit ? 'split' : ['satellite', 'ally', 'strategic', 'dependent'].indexOf(c.suStatus) >= 0 ? 'ally' : 'apart'; };
  G.press = function (s, months) {
    var C = G.china(s);
    return s.news.filter(function (n) { return s.t - n.t <= (months || 12) && n.persp && n.persp.su && n.persp.west; }).sort(function (a, b) { return (b.imp || 1) - (a.imp || 1) || b.t - a.t; }).slice(0, 6).map(function (n) {
      var p = n.persp, r = [['Moskova', 'Pravda', p.su], ['Washington', 'Amerikan basını', p.west]];
      if (C) r.push(['Pekin', 'Halkın Günlüğü', C === 'ally' ? 'Moskova\'nın yorumunu aktarıyor: ' + p.su : C === 'split' ? 'Ne Moskova\'nın ne Washington\'ın yorumunu benimsiyor' + (p.nam ? '; bağlantısızların sözünü öne çıkarıyor: ' + p.nam : '.') : 'Haberi yorum eklemeden, kısa geçiyor.']);
      if (p.nam) r.push(['Delhi', 'Hint basını', p.nam]);
      return { t: n.t, text: n.text, imp: n.imp, rows: r };
    });
  };
  G.decade = function (s, k) {
    var L = CW.Legacy.init(s).decades, d = L.filter(function (x) { return x.k === +k; })[0] || L[L.length - 1]; if (!d) return null;
    var at = function (t) { var b = null; s.stats.forEach(function (x) { if (!b || Math.abs(x.t - t) < Math.abs(b.t - t)) b = x; }); return b && Math.abs(b.t - t) <= 14 ? b : null; };
    // Önce en önemli kayıtlar; sekizden fazlaysa on yıla yayılarak seçilir (yalnız ilk yıllar görünmesin)
    var H = s.history.filter(function (h) { return h.t >= d.from && h.t < d.to && h.imp >= 3; }); if (H.length < 4) H = s.history.filter(function (h) { return h.t >= d.from && h.t < d.to && h.imp >= 2; });
    var ev = H.length <= 8 ? H : [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return H[Math.floor(i * (H.length - 1) / 7)]; });
    return { d: d, prev: L.filter(function (x) { return x.k === d.k - 1; })[0] || null, a: at(d.from), b: at(d.to), ev: ev, hist: s.t - d.to < 12 ? CW.Legacy.histCompare(s, d.k) : '', all: L.map(function (x) { return x.k; }) };
  };
})();
