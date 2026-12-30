// V0.11.2: ABD tarafında ihtiyaç (CW.UsNeeds). Tasarım: docs/TASARIM_0.11.md, bölüm 13.5.
// Bizim ortaklarımızla aynı kural Washington'un ortaklarında da işler: ülke Sovyet tehdidi, düşman komşu, Amerikan pazarı ve kredisi yüzünden ABD'ye muhtaçtır.
// İhtiyaç azalınca üç adımda uzaklaşır: bağlı → mesafeli → pakttan ayrılır. Washington tutmak için kendi bütçesinden öder ya da kaybı göze alır.
// Sabit ülke listesi yoktur; oyuncuya dosya açmaz. Oyunun rastgele sırasına dokunmaz (tohuma bağlı sabit çekiliş). Okuma işlevleri durumu değiştirmez.
// Durum: s.usn = { c: { ülke: { v: ihtiyaç, low: düşük kaldığı ay, loose: mesafe koyduğu ay, boost: Washington'un ödediği tavizin kalan etkisi, paid } } }
(function () {
  'use strict';
  var W = CW.UsNeeds = {}, Dp = CW.Diplomacy;
  var T = function () { return CW.TUNE.usn; };
  var rec = function (s, id) { return s.usn && s.usn.c && s.usn.c[id] || null; };
  // Washington'un safındaki ülke: ABD önderliğindeki savunma paktının üyesi
  W.pacts = function (s, id) { return Object.values(s.orgs).filter(function (o) { return o.active && o.leader === 'USA' && o.ben && o.ben.defense && o.members.indexOf(id) >= 0; }); };
  W.side = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && id !== 'USA' && id !== 'SU' && s.rel[id] && W.pacts(s, id).length); };
  // Cephe hattı: komşusu SSCB ya da Sovyet uydusu
  W.front = function (s, id) { var n = CW.neighbors(s, id); if (n.indexOf('SU') >= 0) return 'Sovyet sınırında'; return n.some(function (x) { var c = s.countries[x]; return c && c.alive && c.suStatus === 'satellite'; }) ? 'Sovyet blokunun sınırında' : null; };
  // Kalemler: [metin, puan]
  W.parts = function (s, id) {
    if (!W.side(s, id)) return []; var t = T(), c = s.countries[id], R = s.rel[id], P = [], add = function (x, v) { if (Math.abs(v) >= 0.5) P.push([x, CW.round(v, 1)]); }, hot = CW.clamp((s.tension - 10) / 50, 0.1, 1.4);
    add('Sovyet tehdidi', Math.min(t.thMax, R.SU.threat * t.threat) * hot);
    var f = W.front(s, id); if (f) add(f, t.front * hot);
    if (CW.World.atWar(s, id)) add('savaşta', t.war);
    var rv = CW.Needs.rival(s, id); if (rv && rv.v >= 30) { if (W.side(s, rv.id)) add(CW.cname(s, rv.id) + ' ile düşman, o da aynı safta', -t.samePact); else add(CW.cname(s, rv.id) + ' ile düşman', Math.min(t.rivMax, rv.v * t.riv)); }
    var us = s.us.gdp / Math.max(1, s.countries.USA ? s.countries.USA.pop : 160), pc = c.gdp / Math.max(0.1, c.pop) / us; add('Amerikan pazarı ve kredisi', CW.clamp(t.market * (1 - pc / t.marketTo), 0, t.market));
    if ((c.flags || {}).embargo_USA) add('ABD ambargo uyguluyor', -t.embargo);
    add('kendi ekonomisi güçlü', -Math.min(t.sizeMax, c.gdp * t.size));
    var z = CW.Partner ? CW.Partner.size(s, id, 'USA') : null, p = CW.TUNE.prt; if (z && z.z > p.from) add('ekonomisi ABD\'nin ' + CW.Partner.rel(z.eco) + ', eşit söz hakkı istiyor', -Math.min(p.usMax, (z.z - p.from) * p.usK * (0.5 + 0.5 * Math.min(1, CW.Partner.lead(s, id, 'USA'))))); // V0.11.5: güçlenen ortak kuralı ABD için de geçerli
    var au = CW.Goals ? Math.max(CW.Goals.w(s, id, 'autonomy'), CW.Goals.w(s, id, 'nonal'), CW.Goals.w(s, id, 'lead') * 0.3) : 0, se = CW.Goals ? CW.Goals.w(s, id, 'security') : 0; add('önceliği güvenlik', t.sec * se); if (CW.neighbors(s, id).indexOf('USA') >= 0) add('ABD\'nin komşusu', t.near); add('bağımsız dış politika istiyor', -t.auto * au);
    if (CW.Pole && CW.Pole.near(s, id)) add(CW.Pole.name(s, CW.Pole.cur(s).id) + ' ile ortak', -CW.TUNE.pole.usNear);
    if (R.SU.trust > 0) add('Moskova ile arası iyi', -R.SU.trust * t.su);
    if (s.treaties.some(function (x) { return x.status === 'active' && x.parties.indexOf('SU') >= 0 && x.parties.indexOf(id) >= 0 && x.clauses.some(function (k) { return k.live && (k.type === 'nonaggression' || k.type === 'security_guarantee'); }); })) add('Moskova ile saldırmazlık anlaşması', -t.pact);
    if (s.us.weariness > 0.35) add('ABD\'nin yıpratan savaşı', -t.weary * s.us.weariness);
    var r = rec(s, id); if (r && r.boost > 0.5) add('Washington\'un son yardımı', r.boost);
    return P;
  };
  W.target = function (s, id) { return CW.clamp(T().base + CW.sum(W.parts(s, id), function (p) { return p[1]; }), 0, 100); };
  W.val = function (s, id) { if (!W.side(s, id)) return 0; var r = rec(s, id); return r && r.v !== undefined ? r.v : W.target(s, id); };
  W.loose = function (s, id) { var r = rec(s, id); return !!(r && r.loose !== undefined); };
  var list = function (s, id, sg, n) { return W.parts(s, id).filter(function (p) { return p[1] * sg >= 2; }).sort(function (a, b) { return (b[1] - a[1]) * sg; }).slice(0, n || 2).map(function (p) { return p[0]; }).join(', '); };
  W.why = function (s, id) { return list(s, id, 1); };
  // Uzaklaşma sebebi: eksi kalemler; yoksa tehdidin azalması
  W.whyLow = function (s, id) { var x = list(s, id, -1), calm = s.tension < 35 ? 'gerilim düşük' : ''; return [calm, x].filter(Boolean).join(', ') || 'Sovyet tehdidini artık yakın görmüyor'; };
  W.cost = function (c) { return Math.round(CW.clamp(c.gdp * T().pay, 30, T().payMax)); };
  var roll = function (s, id) { return (CW.hashStr('abd|' + s.seed + '|' + id + '|' + s.t) >>> 0) % 1000 / 1000; };
  var seen = function (s) { return CW.USGoals ? CW.USGoals.seen(s) >= 1 : false; };

  // ---------- Aylık adım ----------
  W.month = function (s) {
    var t = T(); if (!s.usn || !s.usn.c) s.usn = { c: {} }; var C = s.usn.c;
    Object.keys(C).forEach(function (id) { if (!W.side(s, id)) delete C[id]; });
    Object.keys(s.countries).sort().forEach(function (id) {
      if (!W.side(s, id)) return; var c = s.countries[id], r = C[id] || (C[id] = {}), g = W.target(s, id); if (r.v === undefined) r.v = CW.round(g, 1);
      r.v = CW.round(r.v + CW.clamp(g - r.v, -t.down, t.up), 1); if (r.boost) { r.boost = CW.round(r.boost - t.payK / t.payLen, 2); if (r.boost <= 0) delete r.boost; }
      if (r.loose === undefined) {
        if (r.v >= t.off) { delete r.low; return; } if (r.low === undefined) r.low = s.t; if (s.t - r.low < t.wait) return;
        // Washington karşılık verir: parası varsa ve bu ülkeye yakında ödemediyse
        var b = CW.Statesmanship && CW.Statesmanship.usBudget ? CW.Statesmanship.usBudget(s) : null, cost = W.cost(c);
        if (b && b.cash >= cost * 1.5 && (r.paid === undefined || s.t - r.paid >= t.payGap)) { b.cash -= cost; b.spent += cost; r.paid = s.t; r.boost = t.payK; delete r.low; s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust + 4, -100, 100); if (seen(s) && c.gdp >= t.noteGdp) CW.note(s, 'intel', 'KGB: Washington ' + CW.ek(CW.cname(s, id), 'i') + ' tutmak için ödedi', 'Bedeli ' + CW.fmt(cost) + ' milyon $ yardım ve ticaret kolaylığı. ' + CW.ek(c.name, 'in') + ' ABD\'ye ihtiyacı azalıyordu: ' + W.whyLow(s, id) + '.', 'country:' + id); return; }
        if (CW.Partner && CW.Partner.size(s, id, 'USA').z > CW.TUNE.prt.from) r.eq = s.t;
        r.loose = s.t; r.low = s.t; s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust - 6, -100, 100); var y = W.whyLow(s, id);
        CW.hist(s, c.name + ' Washington ile arasına mesafe koydu: ' + y + '.', 2, 'world'); CW.note(s, 'diplomacy', c.name + ' Washington ile arasına mesafe koydu', 'Sebep: ' + y + '. Paktta ' + (r.eq !== undefined ? 'eşit ortak olarak ' : '') + 'kalıyor, ama Moskova ile iş yapması kolaylaştı.', 'country:' + id); return;
      }
      if (r.v >= t.on) { delete r.loose; delete r.low; CW.note(s, 'diplomacy', c.name + ' yeniden Washington\'a yaslandı', 'Sebep: ' + (W.why(s, id) || 'Washington\'un yardımı') + '.', 'country:' + id); return; }
      if (r.v >= t.leave - (r.eq !== undefined ? CW.TUNE.prt.usEq : 0)) { r.low = undefined; delete r.low; return; } if (r.low === undefined) r.low = s.t;
      if (s.t - r.loose < t.stay || s.t - r.low < 24 || s.t % 12 !== CW.hashStr(id) % 12 || roll(s, id) >= t.leaveP) return;
      var O = W.pacts(s, id), w = W.whyLow(s, id); c.flags = c.flags || {}; c.flags.usLeft = s.t; delete C[id]; O.forEach(function (o) { Dp.leaveOrg(s, o.id, id, true); });
      s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust - 12, -100, 100); s.us.hegemony = Math.max(0.2, s.us.hegemony - c.gdp / 40000); var nm = O.map(function (o) { return o.name; }).join(', ');
      CW.hist(s, c.name + ' ' + nm + ' üyeliğinden ayrıldı: ' + w + '.', 3, 'world'); CW.note(s, 'diplomacy', c.name + ': ' + nm + ' üyeliğinden ayrıldı', 'Sebep: ' + w + '. Washington bir müttefik kaybetti; ülke artık iki tarafa da gidebilir.', 'country:' + id, true);
    });
  };
  // Pakttan yeni ayrılan ülke hemen geri dönmez
  W.away = function (s, id) { var f = s.countries[id] && s.countries[id].flags; return !!(f && f.usLeft !== undefined && s.t - f.usLeft < T().away); };
  // Ülke ekranı: tek satır
  W.line = function (s, id) {
    if (!W.side(s, id)) return null; var n = CW.cname(s, id), v = W.val(s, id), r = rec(s, id) || {};
    if (r.loose !== undefined) return { k: 'usloose', v: v, txt: n + ' ABD\'ye mesafeli: ' + W.whyLow(s, id) + '. Batı paktında, ama bize yanaşabilir.' };
    if (v < T().off) return { k: 'usloose', v: v, txt: CW.ek(n, 'in') + ' ABD\'ye ihtiyacı azalıyor: ' + W.whyLow(s, id) + '.' };
    return { k: 'west', v: v, txt: n + ' ABD\'ye muhtaç: ' + (W.why(s, id) || 'Batı savunma paktında') + '.' };
  };
})();
