// V0.12.1: üçüncü güç merkezinin davranışı (CW.Pole.act). Washington ile aynı kurallar: bütçesi ekonomisinden gelir ve sınırlıdır,
// bedel aynı formülle hesaplanır (Influence.counterCost), hamlesi ülkenin ihtiyacına ve bağlarına göre tutar ya da tutmaz.
//  - V0.12.2: hamle sayısını takvim değil bütçe belirler; parası varsa aynı ay birden çok ülkeye gider: kredi, yatırım, ucuz makine, üs, kendi kuruluşu.
//    Hedef hem bizim hem Washington'un ortakları olabilir. Tutan hamlenin kazancı ülkenin ihtiyacına ve bugünkü hamisine bağına göre değişir (Po.gain).
//  - Yakınlık (al[ülke].v) 100'e varınca ülke onun blokuna geçer ve komşularını da etkiler. Ortağımız gidiyorsa etki alanımızdaki payı düşer (Victory.wt).
//  - Haber olarak akar, yılda tek özet çıkar. Dosya yalnız önemli ortağımız gidiyorsa açılır ve Washington dosyasıyla birleşir (Influence.rivalMonth).
//  - Kendi iç sorunları vardır: birkaç yılda bir büyümesi yavaşlar, hamleleri azalır.
// Durum: s.pole.cur = { cash, spent, al: { ülke: { v, t, on: geçtiği ay, base } }, slump, sl0, ax, y: { m, ok, in, out, usd }, org }
(function () {
  'use strict';
  var Po = CW.Pole, Dp = CW.Diplomacy;
  var T = function () { return CW.TUNE.pole; }, fl = function (c) { return c && c.flags || {}; };
  var roll = function (s, k) { return (CW.hashStr('kutup|' + s.seed + '|' + k + '|' + s.t) >>> 0) % 1000 / 1000; };
  var NEAR = { ally: 1, strategic: 1, econ: 1 }, low = function (t) { return t.toLocaleLowerCase('tr'); };
  Po.KIND = { credit: 'kredi', invest: 'yatırım', mach: 'ucuz makine', base: 'üs anlaşması', org: 'kuruluş üyeliği' };
  Po.al = function (s, id) { var C = Po.cur(s); return C && C.al[id] || null; };
  Po.near = function (s, id) { var a = Po.al(s, id); return !!(a && a.on !== undefined); };
  Po.list = function (s) { var C = Po.cur(s); return C ? Object.keys(C.al).filter(function (id) { return C.al[id].on !== undefined; }) : []; };
  // Ortağımız güç merkezine kaymak üzere: rakip dosyasında "kaybedilebilir" sayılır
  Po.risk = function (s, id) { var a = Po.al(s, id); return !!(a && a.on === undefined && a.v >= T().risk && s.countries[id] && NEAR[s.countries[id].suStatus]); };
  Po.region = function (s, C) { var L = Po.lead(s, C.id); return L ? s.countries[L].region : null; };
  var foe = function (s, id, L) { return (s.pairs[Dp.pk(id, L)] || 0) >= 45; };
  Po.can = function (s, C, id) {
    var c = s.countries[id], L = Po.lead(s, C.id); if (!L || !c || !c.alive || !s.rel[id] || id === 'USA' || id === 'SU' || Po.has(s, id) || !CW.Polity.real(c) || foe(s, id, L)) return false;
    if (['satellite', 'soviet', 'dependent', 'annexed'].indexOf(c.suStatus) >= 0) return false; if (CW.UsNeeds.side(s, id) && !CW.UsNeeds.loose(s, id) && C.ax === 'us') return false;
    return !(C.path === 'split' && NEAR[c.suStatus] && c.region !== Po.region(s, C)); // bölge anlaşması: çevresinin dışındaki ortaklarımıza dokunmaz; Washington'un ortaklarına ve bağlantısızlara gider
  };
  // V0.12.2: ülkenin bugünkü hamisine bağı, 0–1. Bizim ortaklarımızda ve Washington'un ortaklarında aynı hesap
  Po.grip = function (s, id) {
    var t = T(), c = s.countries[id], R = s.rel[id], own = NEAR[c.suStatus], m = CW.Mach ? CW.Mach.of(s, id) : { su: 0, us: 0 }; if (!own && !CW.UsNeeds.side(s, id)) return CW.clamp(Math.max(0, R.USA.trust, R.SU.trust) / 100 * t.kTrust, 0, 1); // bağlantısız ülke
    return CW.clamp(Math.max(0, own ? R.SU.trust : R.USA.trust) / 100 * t.kTrust + (own ? CW.Needs.val(s, id) : CW.UsNeeds.val(s, id)) / 100 * t.kNeed + (own ? m.su : m.us || 0) * t.kMach + (own ? Math.min(3, CW.Needs.plants(s, id)) * t.kPlant : 0), 0, 1);
  };
  // Tutan hamlenin kazandırdığı yakınlık: hamlenin türü ve büyüklüğü × ülkenin ihtiyacı × bağının zayıflığı
  var SIZE = { credit: 1, invest: 1.2, mach: 0.85, base: 1.3, org: 0.6 };
  Po.gain = function (s, id, k, big) { var C = Po.cur(s), t = T(); return CW.round(CW.clamp(t.hit * (SIZE[k] || 1) * (big ? t.big : 1) * (t.gNeed0 + t.gNeed * Dp.need(s.countries[id])) * (t.gTop - t.gGrip * Po.grip(s, id)) * (C && C.path === 'us' ? t.usGain : 1), t.gMin, t.gMax), 1); };
  // Dosya açtıran ortak: ekonomimize göre büyük ya da üssümüz olan ülke. Ötekilerin kaybı yıllık özette yazılır
  Po.weighty = function (s, id) { var c = s.countries[id]; return CW.Influence.strategic(s, c) && ((c.bases || []).indexOf('SU') >= 0 || c.gdp >= s.econ.gdp * 3.8 * T().askGdp); };
  // Bloktaki ülkelerin komşuluğu: { ülke: bloktaki komşu sayısı }
  var nears = function (s) { var o = {}; Po.list(s).forEach(function (x) { CW.neighbors(s, x).forEach(function (b) { o[b] = (o[b] || 0) + 1; }); }); return o; };
  // Hamlenin tutma ihtimali: [metin, puan]. nb: önceden hesaplanmış komşuluk (isteğe bağlı)
  Po.parts = function (s, id, nb) {
    var C = Po.cur(s), t = T(), c = s.countries[id], L = Po.lead(s, C.id), P = [], add = function (x, v) { if (Math.abs(v) >= 0.01) P.push([x, CW.round(v, 3)]); }, own = NEAR[c.suStatus], R = s.rel[id];
    add('ihtiyacı', (Dp.need(c) - 0.4) * t.need); add(CW.ek(Po.name(s, C.id), 'e') + ' güveni', CW.clamp(CW.Ties.trust(s, id, L) / 100, -0.5, 0.8) * t.trust); if (c.region === Po.region(s, C)) add('aynı bölgede', t.region);
    var k = nb ? nb[id] || 0 : CW.neighbors(s, id).filter(function (b) { return Po.near(s, b); }).length; add('komşuları onun blokunda', Math.min(3, k) * t.near); add('blokunun ağırlığından çekiniyor', -Math.max(0, (C.sh || 0) - t.waryAt) * t.wary);
    if (own) { add('bize güveni', -Math.max(0, R.SU.trust) / 100 * t.hold); add('çalışan tesislerimiz', -Math.min(3, CW.Needs.plants(s, id)) * t.plant); add('bize ihtiyacı', -CW.Needs.val(s, id) / 100 * t.dep); if (CW.Mach) add('Sovyet makineleri', -CW.Mach.of(s, id).su * t.mach); if (CW.Grand) add('ortak pazarımız', -CW.Grand.hold(s)); }
    else if (CW.UsNeeds.side(s, id)) add('Washington\'a ihtiyacı', -CW.UsNeeds.val(s, id) / 100 * t.usHold); else if (R.USA.trust > 20) add('Washington\'a güveni', -R.USA.trust / 100 * t.hold);
    if (C.slump > s.t) add('kendi iç sorunları', -t.slumpP); if (own && C.path === 'share') add('onunla önderliği paylaştık', t.shareP);  if (own && C.ax === 'us') add('Washington onu destekliyor', t.axP);
    if (C.path === 'us') add('Washington ile birlikte dengeliyoruz', -Math.max(0, t.base + CW.sum(P, function (x) { return x[1]; })) * t.usP); // V0.12.3: oranla; sabit puan bütün hedefleri eliyordu
    return P;
  };
  Po.p = function (s, id, nb) { return CW.clamp(T().base + CW.sum(Po.parts(s, id, nb), function (x) { return x[1]; }), 0.05, 0.9); };
  Po.cost = function (s, c) { return CW.Influence.counterCost(c, s, true); };
  Po.budget = function (s, C) { return Po.gdp(s, C.id) * 1000 * T().aid * (C.slump > s.t ? 0.5 : 1); }; // yılda milyon $
  // V0.12.2: bloktaki bir ülkeyi tutmanın aylık gideri; blok kalabalıklaştıkça her üye daha çok ister
  Po.keepUp = function (s, id, n) { return Po.cost(s, s.countries[id]) * T().upkeep / 12 * (1 + (n === undefined ? Po.list(s).length : n) / T().crowd); };
  // Ülkenin ihtiyacına uygun hamle
  var kind = function (s, C, id) {
    var c = s.countries[id], a = C.al[id], pc = c.gdp / Math.max(0.1, c.pop), rv = CW.Needs.rival(s, id); if (a && a.v >= 50 && !a.base && rv && rv.v >= 50) return 'base'; if (C.org && a && a.v >= 60 && !CW.isMember(s, C.org, id)) return 'org';
    return pc < 0.5 ? 'credit' : ['oil', 'metal'].indexOf(CW.Loop.good(s, id)) >= 0 ? 'invest' : (CW.hashStr(id) + CW.year(s.t)) % 2 ? 'mach' : 'invest';
  };
  var cy = function (s, C) { var y = CW.year(s.t); if (!C.y || C.y.y !== y) C.y = { y: y, m: 0, ok: 0, usd: 0, ins: [], out: [] }; return C.y; };

  // ---------- Geçiş ----------
  var join = function (s, C, id) {
    var c = s.countries[id], n = Po.name(s, C.id), a = C.al[id], was = c.suStatus; a.v = T().join; a.on = s.t; cy(s, C).ins.push(id); if (NEAR[was]) cy(s, C).su = (cy(s, C).su || []).concat([id]); s.mapDirty = true; var big = Po.weighty(s, id);
    CW.neighbors(s, id).forEach(function (b) { if (!s.countries[b] || !Po.can(s, C, b) || Po.near(s, b)) return; var x = C.al[b] || (C.al[b] = { v: 0, t: s.t }); x.v = CW.round(Math.min(T().join - 1, x.v + T().spread * (1 - Po.grip(s, b))), 2); }); // geçiş komşuları da yaklaştırır, ama hiçbirini kendiliğinden geçirmez
    if (NEAR[was]) {
      if (C.path === 'share') { if (was !== 'econ') CW.Needs.drop(s, c, 'econ', n + ' ile ortak önderlikte ' + CW.ek(n, 'e') + ' kaydı'); }
      else CW.Needs.drop(s, c, 'none', n + ' daha iyi koşul verdi ve onu kendi blokuna aldı');
      if (s.rel[id]) s.rel[id].SU.trust = CW.clamp(s.rel[id].SU.trust - T().leave, -100, 100);
    } else if (s.rel[id]) s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust - T().leave, -100, 100);
    CW.hist(s, c.name + ' ' + n + ' blokuna geçti.', c.gdp >= 80 || NEAR[was] && big ? 2 : 1, 'world'); CW.news(s, c.name + ' yönünü değiştirdi: ' + n + ' ile ortaklık', null, NEAR[was] && big ? 2 : 1, 'world');
  };
  Po.leave = function (s, C, id, quiet) { delete C.al[id]; s.mapDirty = true; if (!quiet) { cy(s, C).out.push(id); CW.hist(s, CW.cname(s, id) + ' ' + Po.name(s, C.id) + ' blokundan uzaklaştı.', 1, 'world'); } };
  // Karşı teklif yakınlığı geri alır (Influence.ctrHit çağırır)
  Po.answered = function (s, id) { var C = Po.cur(s), a = C && C.al[id]; if (!a || a.on !== undefined) return; a.v = Math.max(0, a.v - T().answer); if (!a.v) delete C.al[id]; };
  // Yarış yolu: yıllık sınıra kadar kendiliğinden karşılık
  Po.capLeft = function (s) { var C = Po.cur(s); if (!C || C.path !== 'race') return 0; return Math.max(0, (C.cap || 0) - (C.capY === CW.year(s.t) ? C.used || 0 : 0)); };
  var defend = function (s, C, c) { var v = CW.Influence.counterCost(c, s); if (v > Po.capLeft(s) || s.econ.reserves < v || !CW.Influence.counter(s, c, false)) return false; if (C.capY !== CW.year(s.t)) { C.capY = CW.year(s.t); C.used = 0; } C.used += v; cy(s, C).def = (cy(s, C).def || 0) + 1; return true; };

  // ---------- Hamle ----------
  Po.move = function (s, C, id) {
    var c = s.countries[id], t = T(), k = kind(s, C, id), v0 = Po.cost(s, c), big = c.gdp >= t.bigAt && C.cash >= v0 * t.bigCash, v = big ? v0 * 2 : v0, y = cy(s, C), n = Po.name(s, C.id), L = Po.lead(s, C.id), own = NEAR[c.suStatus]; if (v > C.cash) return null;
    C.cash -= v; C.spent = (C.spent || 0) + v; y.m++; y.usd += v; var hit = roll(s, id) < Po.p(s, id); if (!hit) { CW.remember(s, id, L, 'visit', 1, n + ' teklifi'); return { id: id, k: k, ok: false }; }
    var a = C.al[id] || (C.al[id] = { v: 0, t: s.t }), v1 = a.v; a.v = CW.round(Math.min(t.join, a.v + Po.gain(s, id, k, big)), 2); if (own && v1 < t.risk && a.v >= t.join && Po.weighty(s, id)) a.v = t.join - 1; // önemli ortak dosya açılmadan gitmez
    a.t = s.t; a.k = k; y.ok++; if (k === 'base') a.base = 1; c.aidPole = CW.round((c.aidPole || 0) + v / 1000, 3);
    CW.remember(s, id, L, k === 'base' ? 'military_aid' : 'aid', 6, n + ': ' + Po.KIND[k]); if (CW.Mach && k === 'mach') CW.Mach.push(s, id, 'po', t.machPush); if (k === 'org') Dp.joinOrg(s, C.org, id, true);
    if (own) s.rel[id].SU.trust = CW.clamp(s.rel[id].SU.trust - t.pull, -100, 100); else s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust - t.pull, -100, 100);
    if (own && Po.weighty(s, id) || c.gdp >= 80) CW.news(s, n + ' ' + CW.ek(c.name, 'e') + ' ' + Po.KIND[k] + ' verdi', null, 1, 'world');
    if (own && defend(s, C, c)) return { id: id, k: k, ok: true, def: true };
    if (a.v >= t.join) join(s, C, id); else if (own && v1 < t.risk && a.v >= t.risk && Po.weighty(s, id)) CW.Influence.rivalMonth(s, [id]);
    return { id: id, k: k, ok: true };
  };
  // V0.12.3: aynı ülkeye ne sıklıkta gider (ay): bağı zayıf halkaya sık, hamisine sıkı bağlı ülkeye seyrek
  Po.wait = function (s, id) { var t = T(); return Math.round(t.wait0 + (t.wait1 - t.wait0) * CW.clamp((Po.grip(s, id) - t.waitG0) / (t.waitG1 - t.waitG0), 0, 1)); };
  // Gidilecek ülkeler, en değerliden: tutma ihtimali × kazanç × ülkenin ağırlığı; yarım kalan işi bitirmek önce gelir
  Po.rank = function (s, C) {
    var L = [], nb = nears(s), t = T();
    Object.keys(s.countries).sort().forEach(function (id) {
      if (!Po.can(s, C, id)) return; var a = C.al[id], c = s.countries[id]; if (a && a.on !== undefined || c.poleT !== undefined && s.t - c.poleT < t.wait0 || Po.cost(s, c) > C.cash) return; if (c.poleT !== undefined && s.t - c.poleT < Po.wait(s, id)) return;
      var p = Po.p(s, id, nb); if (p < t.minP) return; var v = p * Math.sqrt(Po.gain(s, id, 'credit') / t.hit) * (1 + Math.log(1 + c.gdp / 10) * 0.35 + (a ? a.v / t.focus : 0)) * (0.7 + 0.6 * roll(s, 'sec' + id)); L.push([id, v]);
    }); return L.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }).map(function (x) { return x[0]; });
  };
  Po.pick = function (s, C) { return Po.rank(s, C)[0] || null; };
  var orgUp = function (s, C) {
    if (C.org || C.id === Po.EU) return; var L = Po.lead(s, C.id), M = Po.list(s); if (M.length < T().orgMin) return; var id = 'POLE_' + L, nm = Po.name(s, C.id) + ' Ortaklık Örgütü';
    var o = Dp.foundOrg(s, id, L, [L].concat(M), { name: nm, type: 'economic', ben: { customs: 1, bank: 1, devfund: 1 }, note: 'Üçüncü güç merkezinin kuruluşu' }); if (o) C.org = id;
  };
  // Eksen: zayıflayan süper güç ile yeni güç, aralarındaki güvene ve bizim yolumuza göre yakınlaşır
  var axis = function (s, C) {
    var L = Po.lead(s, C.id), r = s.rel[L], z = Po.least(s).id, was = C.ax || null, lean = r.USA.trust - r.SU.trust + (C.path === 'race' ? 20 : C.path === 'share' ? -20 : C.path === 'us' ? -30 : 0);
    var now = z === 'USA' && lean > T().axAt ? 'us' : z === 'SU' && lean < -T().axAt ? 'su' : null; if (now === was) return; if (now) C.ax = now; else delete C.ax; var n = Po.name(s, C.id);
    CW.note(s, 'world', now ? n + (now === 'us' ? ' ile zayıflayan Washington yakınlaşıyor' : ' Moskova\'ya yakın duruyor') : n + ' yeniden iki tarafa da eşit uzaklıkta', now === 'us' ? 'Ortaklarımıza birlikte teklif götürüyorlar; Washington\'un kendi ortaklarına dokunmuyor.' : now === 'su' ? 'Ortaklarımıza daha az, Washington\'un ortaklarına daha çok gidiyor.' : 'Hamlelerini yeniden iki tarafa da yapıyor.', C.id === Po.EU ? 'diplomacy' : 'country:' + C.id);
  };
  // İç sorun: hızlı büyüyen ya da istikrarı zayıf güçte daha sık
  var trouble = function (s, C) {
    var t = T(), L = Po.lead(s, C.id), c = s.countries[L]; if (C.slump > s.t) { Po.ids(s, C.id).forEach(function (m) { s.countries[m].g -= t.slumpG; }); return; } if (C.slump !== undefined && s.t - C.slump < t.slumpGap || s.t - C.t0 < 24 || s.t % 12 !== 6) return;
    if (roll(s, 'ic') >= t.slumpAt + Math.min(0.2, (c.hot || 0) / 1200) + (c.stab < 0.5 ? 0.1 : 0)) return; C.slump = s.t + t.slumpLen; var y = c.stab < 0.5 ? 'yönetimi zayıf' : c.hot > 60 ? 'yıllarca süren hızlı büyüme yoruldu' : 'borç ve verim sorunları birikti';
    CW.hist(s, CW.ek(Po.name(s, C.id), 'in') + ' büyümesi yavaşladı: ' + y + '.', 2, 'world'); CW.news(s, CW.ek(Po.name(s, C.id), 'de') + ' büyüme yavaşladı', null, 2, 'world'); cy(s, C).sl = 1;
  };
  Po.act = function (s, C) {
    var t = T(), B = Po.budget(s, C) / 12; C.cash = CW.round(Math.min((C.cash || 0) + B, B * t.carry), 2);
    // Bloktaki ülkeleri tutmanın gideri: para yetmezse bağ gevşer
    var many = Po.list(s).length;
    Object.keys(C.al).sort().forEach(function (id) {
      var a = C.al[id], c = s.countries[id]; if (!c || !c.alive || !Po.can(s, C, id) && a.on === undefined || ['satellite', 'soviet', 'dependent'].indexOf((c || {}).suStatus) >= 0) { Po.leave(s, C, id, true); return; }
      if (a.on === undefined) { a.v = CW.round(a.v - t.cool - t.coolGrip * Po.grip(s, id), 2); if (a.v <= 0) delete C.al[id]; return; }
      var u = Po.keepUp(s, id, many); if (C.cash >= u) { C.cash -= u; a.v = Math.min(t.join, a.v + 1); } else a.v = CW.round(a.v - t.fadeAl, 2);
      var su = Dp.RANK[c.suStatus] || 0; if (C.path !== 'share' && su >= 1 && s.t - a.on > 3) { Po.leave(s, C, id); return; } if (a.v < t.off) Po.leave(s, C, id); // yeniden bizimle ortaklık kuran ülke o bloktan çıkar
    });
    trouble(s, C); if (s.t % 12 === 9) axis(s, C);
    // V0.12.2: parası yettikçe hamle yapar; blokunu tutmanın birkaç aylık giderini kenarda bırakır
    if (s.t % 3 === 0 || C.sh === undefined) { var W = Po.blocs(s, true); C.sh = CW.round(W.gain, 3); } // blokuna kattığı ülkelerin dünya ekonomisindeki payı
    var B0 = Po.list(s), keep = CW.sum(B0, function (x) { return Po.keepUp(s, x, B0.length); }) * t.keepM, least = 60;
    if (C.cash - keep >= least) Po.rank(s, C).some(function (id) { if (C.cash - keep < least) return true; if (C.cash - keep < Po.cost(s, s.countries[id]) || Po.near(s, id)) return false; s.countries[id].poleT = s.t; Po.move(s, C, id); return false; });
    orgUp(s, C);
    if (Po.pathMonth) Po.pathMonth(s, C); if (CW.monthOf(s.t) === 11 && s.t - C.t0 >= 3) Po.year(s, C);
  };
  // Yıllık tek özet
  Po.year = function (s, C) {
    var y = cy(s, C), n = Po.name(s, C.id), nm = function (L) { return L.map(function (id) { return CW.cname(s, id); }).join(', '); }, B = Po.blocs(s);
    CW.note(s, 'world', n + ', yılın özeti: ' + (y.ins.length ? y.ins.length + ' ülke ona geçti' : y.m ? y.m + ' hamle, geçen ülke yok' : 'yeni hamle yok'), [y.m ? 'Hamleleri: ' + y.m + ', tutan ' + y.ok + ', harcadığı ' + CW.Loop.usd(y.usd) + '.' : '', y.ins.length ? 'Blokuna geçenler: ' + nm(y.ins) + '.' : '', (y.su || []).length ? 'Bizden kopanlar: ' + y.su.length + ' ülke.' : '', y.lost >= 0.05 ? 'Bu yıl kaybettiğimiz makine satışı: ' + CW.Loop.usd(y.lost * 1000) + '.' : '', y.out.length ? 'Ayrılanlar: ' + nm(y.out) + '.' : '', y.def ? 'Yarış bütçemizle karşıladığımız: ' + y.def + ' teklif, ' + CW.fmt(C.used || 0) + ' milyon $.' : '', y.sl ? 'Büyümesi yavaşladı.' : '', 'Dünya ekonomisinde blokunun payı %' + CW.fmt(B.po * 100) + ', bizimkinin %' + CW.fmt(B.su * 100) + ', Washington\'unkinin %' + CW.fmt(B.us * 100) + '.'].filter(Boolean).join(' '), C.id === Po.EU ? 'diplomacy' : 'country:' + C.id);
  };
  // Üç blokun dünya ekonomisindeki payı: her ülke tek blokta sayılır
  Po.blocs = function (s, more) {
    var o = { su: s.econ.gdp * 3.8, us: s.us.gdp, po: 0, free: 0 }, tot = 0, k;
    Object.keys(s.countries).forEach(function (id) { var c = s.countries[id]; if (!c.alive || id === 'SU' || id === 'USA') return; o[Po.has(s, id) || Po.near(s, id) ? 'po' : (Dp.RANK[c.suStatus] || 0) >= 1 ? 'su' : CW.UsNeeds.side(s, id) ? 'us' : 'free'] += c.gdp; });
    for (k in o) tot += o[k]; for (k in o) o[k] = tot ? o[k] / tot : 0; if (more) o.gain = Math.max(0, o.po - (tot ? Po.gdp(s, Po.cur(s).id) / tot : 0)); return o;
  };
  Po.alLine = function (s, id) {
    var a = Po.al(s, id), C = Po.cur(s); if (!a) return null; var n = Po.name(s, C.id); if (a.on !== undefined) return { k: 'in', txt: CW.cname(s, id) + ' ' + CW.dateStr(a.on) + ' tarihinden beri ' + n + ' blokunda.' };
    return a.v < 20 ? null : { k: 'pull', txt: CW.cname(s, id) + ' ' + CW.ek(n, 'e') + ' yaklaşıyor (%' + CW.fmt(a.v) + '), son teklif ' + (Po.KIND[a.k] || 'yardım') + '. Yeni bir teklifin tutma ihtimali %' + CW.fmt(Po.p(s, id) * 100) + '.' };
  };
})();
