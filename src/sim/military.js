// Savaşlar, vekâlet savaşları, müdahaleler, sömürge savaşları, toprak değişimi, nükleer kriz merdiveni.
(function () {
  'use strict';
  var Mi = CW.Military = {};
  // V0.9 (§11.1): altı katılım düzeyi; 5 sınırlı askerî müdahale (hava gücü, sınırlı birlik), 6 doğrudan savaşa katılım
  var LEVELS = Mi.LEVELS = ['Destek yok', 'Diplomatik destek', 'Ekonomik destek', 'Silah ve ikmal', 'Askerî danışmanlar ve gönüllüler', 'Sınırlı askerî müdahale', 'Doğrudan savaşa katılım'];
  Mi.LIMITED = 5; Mi.DIRECT = 6;
  var COST = Mi.COST = [0, 0.05, 0.6, 1.5, 3, 5, 8]; // milyar ruble / yıl (KALİBRASYON)
  var POWER = Mi.POWER = [0, 0.3, 1.5, 4, 8, 13, 22];

  Mi.initWars = function (s) {
    CW.Diplomacy.initPairs(s);
    s.wars.push({ id: 'w_korea', name: 'Kore Savaşı', type: 'interstate', a: ['PRK', 'CHN'], b: ['KOR', 'USA', 'GBR'], supA: [], supB: [], terr: [{ id: 'PRK', ctrl: 0.97, own: 'PRK' }, { id: 'KOR', ctrl: 0.04, own: 'KOR' }],
      moraleA: 0.42, moraleB: 0.48, months: 33, active: true, cas: { a: 0, b: 0, su: 0 }, suSide: 1, suLevel: 4, suCap: 6, usSide: -1, usLevel: 6, start: -33, talks: true, stake: { FRA: 0 }, goal: 'unify' });
    s.wars.push({ id: 'w_indochina', name: 'Birinci Çinhindi Savaşı', type: 'colonial', a: ['DRV'], b: ['FRA'], supA: ['CHN'], supB: [], terr: [{ id: 'VNN', ctrl: 0.6, own: 'FRA' }, { id: 'VNS', ctrl: 0.25, own: 'FRA' }, { id: 'LAO', ctrl: 0.15, own: 'FRA' }],
      moraleA: 0.7, moraleB: 0.4, months: 78, active: true, cas: { a: 0, b: 0, su: 0 }, suSide: 1, suLevel: 2, suCap: 6, usSide: -1, usLevel: 3, start: -78, talks: false, stake: { FRA: 25, USA: 10, GBR: 4, CHN: -10 }, goal: 'independence', insurgent: 'DRV' });
  };
  Mi.side = function (w, id) { if (w.a.indexOf(id) >= 0 || w.supA.indexOf(id) >= 0) return 1; if (w.b.indexOf(id) >= 0 || w.supB.indexOf(id) >= 0) return -1; return 0; };
  Mi.position = function (w) { return w.terr.length ? CW.sum(w.terr, function (t) { return t.ctrl; }) / w.terr.length : 0.5; };
  // V0.5.1: ABD'nin ikili savunma anlaşmaları (yıl aralığı) ve ABD üsleri; Sovyet saldırısında ABD doğrudan savaşa girer
  Mi.US_PACT = { KOR: [1953, 9999], JPN: [1951, 9999], PHL: [1951, 9999], TWN: [1954, 1979], AUS: [1951, 9999], NZL: [1951, 9985] };
  Mi.usProtects = function (s, id) { var c = s.countries[id], p = s.flags.usIsolation || c && c.flags && c.flags.neutralTr !== undefined ? null : Mi.US_PACT[id], y = CW.year(s.t); return !!(c && ((p && y >= p[0] && y <= p[1]) || (c.bases && c.bases.indexOf('USA') >= 0) || (c.guar && c.guar.indexOf('USA') >= 0))); };
  // V0.5.1: Batı'nın garanti ettiği tarafsızlar (Avusturya 1955 Devlet Antlaşması) ve Batı Avrupa'nın NATO dışı demokrasileri: saldırı uluslararası kriz doğurur
  Mi.guaranteed = function (s, id) { var c = s.countries[id]; if (!c) return false; if (id === 'AUT') return CW.year(s.t) >= 1955 || !!s.flags.austriaTreaty; return c.region === 'europe' && c.gov === 'democracy' && ['FIN'].indexOf(id) < 0; };
  // V0.5.1: işgale direnç (arazi, ulusal birlik, gerilla geleneği); Sovyet kayıplarını ve savaş süresini belirler
  Mi.RES = { AFG: 2.6, FIN: 2.3, YUG: 2.2, ALB: 1.8, NOR: 1.7, TUR: 1.9, IRN: 1.5, KOR: 1.5, POL: 1.8, VNS: 2, CHN: 2.5, JPN: 1.6, GRC: 1.6, CHE: 2.2, AUT: 1.1, DNK: 0.9 };
  Mi.resist = function (s, id) { var c = s.countries[id]; if (!c) return 1; var r = Mi.RES[id] || (c.region === 'asia' || c.region === 'africa' ? 1.4 : 1.2); return r * (0.8 + 0.4 * (c.stab || 0.5)); };
  Mi.strength = function (s, w, side) {
    var list = side > 0 ? w.a : w.b, sup = side > 0 ? w.supA : w.supB, st = 0;
    list.forEach(function (id) {
      if (id === 'SU') { st += s.countries.SU.mil * 0.35; return; }
      if (id === 'USA') return;
      var c = s.countries[id]; if (!c) return; st += c.mil * (0.5 + 0.5 * c.stab) * (c.id === w.insurgent ? 1.6 : 1) * (w.type === 'colonial' && side < 0 ? (id === w.b[0] ? 0.55 : 0.2) : 1); // V0.4: sömürgeci güç ve müttefikleri gerçekten savaşır
    });
    sup.forEach(function (id) { var c = s.countries[id]; if (c) st += 3 + c.mil * 0.05; });
    if (w.suSide === side) st += POWER[w.suLevel] * s.countries.SU.mil / 90 * (1 + 0.05 * (s.sci.lvl.defense - 1.8));
    if (w.usSide === side) st += POWER[w.usLevel] * s.us.mil / 100;
    if (CW.Region && w.ext) st += CW.Region.extStrength(s, w, side); // V0.9: diğer büyük ve bölgesel güçlerin katılımı
    return Math.max(0.5, st);
  };
  Mi.suCost = function (s, w) { return w.suSide ? COST[w.suLevel] * s.econ.P : 0; };

  Mi.month = function (s) {
    var casSU = 0;
    s.wars.forEach(function (w) {
      if (!w.active) return;
      w.months++;
      var A = Mi.strength(s, w, 1), B = Mi.strength(s, w, -1), ratio = A / (A + B);
      w.ratio = ratio;
      var push = w.push ? (w.push > 0 ? 0.08 : -0.08) : 0; w.push = 0;
      var pace = w.type === 'colonial' ? 0.2 : 1; // bağımsızlık savaşları yıllarca sürer
      var suAtt = w.a[0] === 'SU', res = suAtt ? (w.res || (w.res = Mi.resist(s, w.b[0]))) : 1;
      w.terr.forEach(function (t) { var d = ((ratio - 0.5 + push) * 0.07 + (w.moraleA - w.moraleB) * 0.02 + 0.015 * CW.gauss(s)) * pace; if (suAtt && d > 0) d /= Math.sqrt(res); t.ctrl = CW.clamp(t.ctrl + d, 0, 1); });
      w.moraleA = CW.clamp(w.moraleA + (ratio - 0.5) * 0.02 - 0.004 + (w.suSide === 1 ? w.suLevel * 0.0015 : 0) + (w.insurgent && w.a.indexOf(w.insurgent) >= 0 ? 0.002 : 0), 0.02, 1);
      w.moraleB = CW.clamp(w.moraleB + (0.5 - ratio) * 0.02 - 0.004 - (w.type === 'colonial' ? 0.006 : 0) + (w.usSide === -1 ? w.usLevel * 0.0012 : 0) - (w.b.indexOf('USA') >= 0 ? s.us.weariness * 0.004 : 0), 0.02, 1);
      var inten = (A + B) * 0.02;
      w.cas.a += inten * (1 - ratio); w.cas.b += inten * ratio;
      w.a.concat(w.b).forEach(function (id) { var c = s.countries[id]; if (c) { c.warDamage = Math.min(1, c.warDamage + 0.01); } });
      if (w.suSide && w.suLevel >= 4) { var k = (w.suLevel >= 6 ? 1.2 : w.suLevel === 5 ? 0.5 : 0.06) * (w.suSide > 0 ? (1 - ratio) : ratio) * 2 * (suAtt ? res * CW.clamp(0.6 + (s.countries[w.b[0]] ? s.countries[w.b[0]].pop : 10) / 25, 0.6, 3) : 1); w.cas.su += k; casSU += k; }
      if (w.usSide && w.usLevel >= 5 || w.a.indexOf('USA') >= 0 || w.b.indexOf('USA') >= 0) s.us.casualties = (s.us.casualties || 0) + inten * 0.3;
      Mi.usAI(s, w, ratio);
      if (CW.Region) CW.Region.ext(s, w, ratio);
      // Bitiş koşulları
      var pos = Mi.position(w);
      if (pos >= 0.94 || w.moraleB < 0.1) return Mi.endWar(s, w, 'A');
      if (pos <= 0.06 || w.moraleA < 0.1) return Mi.endWar(s, w, 'B');
      var stale = Math.abs(ratio - 0.5) < 0.1 && w.months > 15;
      var tired = w.moraleA < 0.45 && w.moraleB < 0.45;
      var f = w.noCeasefire ? 0.2 : 1, pB = ((stale ? 0.02 : 0) + (tired ? 0.03 : 0) + (w.talks ? 0.02 : 0)) * f, pU = w.b.indexOf('USA') >= 0 ? s.us.weariness * 0.03 * f : 0, zar = CW.rng(s);
      if (zar < pB + pU) Mi.peaceRoll(s, w, zar >= pB, { stale: stale, tired: tired, ratio: ratio, pos: pos }); // V0.12: tek zar; sonucu savaşın taraflarına göre değişir
      if (w.active && w.usGone !== undefined && s.t - w.usGone >= CW.TUNE.baris.pes) Mi.usFollow(s, w);
      if (w.months % 6 === 0 && w.active && w.suSide) CW.note(s, 'military', 'Savaş raporu: ' + w.name, Mi.summary(s, w), 'war:' + w.id);
    });
    // Kayıpların toplumsal etkisi (12 aylık hareketli toplam, bin kişi)
    var c = s.counters; casSU += c.insCas || 0; c.insCas = 0; c.casHist = c.casHist || []; c.casHist.push(casSU); if (c.casHist.length > 12) c.casHist.shift();
    c.casYear = CW.sum(c.casHist); c.casualtiesRecent = c.casYear / 1000; c.casualties += casSU;
    // Gerilim kendiliğinden azalır
    s.tension = CW.clamp(s.tension + (35 + (s.us.posture === 'rollback' ? 15 : s.us.posture === 'detente' ? -10 : 0) - s.tension) * 0.02 + (s.crisis ? s.crisis.level * 1.5 : 0), 0, 100);
    if (s.crisis) Mi.crisisMonth(s);
  };
  // ---------- V0.12: ateşkes teklifi ----------
  // SSCB doğrudan taraf mı: cephedeki yönü (1 ya da -1), değilse 0
  Mi.suIn = function (w) { return Mi.side(w, 'SU') || (w.suSide && w.suLevel >= Mi.DIRECT ? w.suSide : 0); };
  // Ateşkes zarı tuttu. abd: sebep Amerikan halkının yorgunluğu
  Mi.peaceRoll = function (s, w, abd, q) {
    var me = Mi.suIn(w), asil = w.b[0] === 'USA';
    if (me && s.crisis && Mi.crisisWar(s, s.crisis) === w) return; // sonucu süren kriz belirler
    if (abd && !asil) return Mi.usLeave(s, w);
    if (me) return Mi.offer(s, w, me, abd, q);
    if (Mi.winning(w, q)) return; // açıkça kazanan taraf ateşkesi kabul etmez
    Mi.endWar(s, w, 'ceasefire');
  };
  // Ülkeler arası savaşta bölge kontrolü ve ordusu üstün, morali yüksek taraf var mı
  Mi.winning = function (w, q) {
    var U = CW.TUNE.baris.ustun; if (w.type !== 'interstate' || w.insurgent) return false;
    return [[q.pos, q.ratio, w.moraleA, w.moraleB], [1 - q.pos, 1 - q.ratio, w.moraleB, w.moraleA]].some(function (x) { return x[0] >= U.bolge && x[1] >= U.ordu && x[2] >= U.moral && x[2] - x[3] >= U.once; });
  };
  // ABD halkı yoruldu: ABD savaştan çıkar, asıl rakip kalır; onunla girenler birkaç ay sonra çekilir
  Mi.usLeave = function (s, w) {
    [w.b, w.supB].forEach(function (A) { var i = A.indexOf('USA'); if (i >= 0) A.splice(i, 1); }); if (w.ext) delete w.ext.USA;
    w.usCap = CW.TUNE.kriz.usCap; w.usLevel = Math.min(w.usLevel || 0, w.usCap); w.usGone = s.t; var foe = Mi.sideName(s, w, -1);
    CW.hist(s, 'ABD ' + CW.ek(w.name, 'den') + ' çekildi: Amerikan halkı savaştan yoruldu.', 3, 'military');
    CW.note(s, 'military', 'ABD ' + CW.ek(w.name, 'den') + ' çekildi', 'Amerikan halkı savaştan yoruldu. ' + foe + ' savaşı sürdürüyor; Washington bundan sonra en çok ekonomik destek verir.' + (w.b.length > 1 ? ' ABD ile birlikte girenler de birkaç ay içinde çekilebilir.' : ''), 'war:' + w.id, !!Mi.suIn(w));
  };
  Mi.usFollow = function (s, w) {
    var n = w.b.concat(w.supB); usOut(s, w, 1); delete w.usGone; var kalan = w.b.concat(w.supB), L = n.filter(function (x) { return kalan.indexOf(x) < 0; }); if (!L.length) return;
    var t = L.map(function (x) { return CW.cname(s, x); }).join(', ') + ' ' + CW.ek(w.name, 'den') + ' çekildi'; CW.hist(s, t + '.', 2, 'military'); if (Mi.suIn(w)) CW.note(s, 'military', t, 'ABD çekildikten sonra onunla girenler de savaştan ayrıldı. ' + Mi.sideName(s, w, -1) + ' ile savaş sürüyor.', 'war:' + w.id);
  };
  // Karşı taraftan ateşkes teklifi: dosya açılır, kararı oyuncu verir. Cephe, moral ya da ABD'nin durumu belirgin değişmeden aynı teklif yeniden gelmez
  Mi.offer = function (s, w, me, abd, q) {
    var o = w.offer, d = CW.TUNE.baris.fark, us = w.b.concat(w.a).indexOf('USA') >= 0 ? 1 : 0;
    if (o && o.us === us && Math.abs(o.pos - q.pos) < d && Math.abs(o.a - w.moraleA) < d && Math.abs(o.b - w.moraleB) < d) return;
    if (CW.Events.busy(s) || s.decisions.some(function (x) { return x.ev === 'peace_offer'; })) return; // kalabalık yılda dosya açılmaz, savaş sürer
    w.offer = { pos: CW.round(q.pos, 3), a: CW.round(w.moraleA, 3), b: CW.round(w.moraleB, 3), us: us, t: s.t };
    CW.Events.queue(s, 'peace_offer', { w: w.id, n: s.t, why: [abd ? 'Amerikan halkı savaştan yoruldu' : '', q.tired ? 'iki tarafın da morali tükendi' : '', q.stale ? 'cephe uzun süredir yerinden oynamıyor' : '', w.talks ? 'ateşkes masası açık' : ''].filter(Boolean) });
  };
  // Bugün ateşkes olursa el değiştirecek yerler: [{ id, by, from }]. Yalnız okur
  Mi.peaceMoves = function (s, w) {
    if (w.type !== 'interstate' || w.goal === 'regime' && !w.insurgent) return []; var L = CW.Land.held(s, w, 'ceasefire').map(function (x) { return { id: x.id, by: x.by, from: x.from }; });
    if (w.a[0] !== 'SU' && !w.insurgent) w.terr.forEach(function (t) { var o = CW.Land.owner(s, t.id); if (t.ctrl > 0.5 && o !== w.a[0] && t.id !== Mi.homeTerr(o) && !L.some(function (x) { return x.id === t.id; })) L.push({ id: t.id, by: w.a[0], from: o }); });
    return L;
  };
  Mi.peaceTxt = function (s, w) {
    var me = Mi.suIn(w), M = Mi.peaceMoves(s, w), foe = Mi.sideName(s, w, -me), nm = function (L) { return L.map(function (x) { return CW.Land.name(s, x.id); }).join(', '); }, al = M.filter(function (x) { return x.by === 'SU'; }), ver = M.filter(function (x) { return x.from === 'SU'; }), oth = M.filter(function (x) { return x.by !== 'SU' && x.from !== 'SU'; });
    return (al.length ? 'Alacağımız yer: ' + nm(al) + '.' : 'Toprak almayız.') + (ver.length ? ' Yitireceğimiz yer: ' + nm(ver) + '.' : '') + (oth.length ? ' ' + CW.ek(nm(oth), 'i') + ' ' + CW.cname(s, oth[0].by) + ' alır.' : '') + (w.a[0] === 'SU' && w.goal === 'regime' ? ' ' + foe + ' hükümeti yerinde kalır; rejim değişmez.' : w.a[0] === 'SU' && w.goal === 'annex' ? ' ' + foe + ' bağımsız kalır; Birliğe katılmaz.' : '');
  };
  // Şartlı ateşkes: rakip tarafsız kalır, ABD ile askerî bağını keser. İhtimal cephedeki üstünlüğe ve rakibin moraline bağlıdır
  Mi.termOdds = function (s, w) {
    var K = CW.TUNE.baris.sart, me = Mi.suIn(w), pos = Mi.position(w), r = w.ratio === undefined ? 0.5 : w.ratio, foe = me > 0 ? w.moraleB : w.moraleA; if (me < 0) { pos = 1 - pos; r = 1 - r; }
    return CW.clamp(K.taban + (pos - 0.5) * K.bolge + (r - 0.5) * K.ordu + (K.esik - foe) * K.moral, K.az, K.cok);
  };
  var draftOf = function (s, w, sart) { var foe = (Mi.suIn(w) > 0 ? w.b : w.a)[0], D = { parties: ['SU', foe], clauses: [{ type: 'ceasefire', from: 'SU', war: w.id }], months: 0, name: w.name + ' ateşkes anlaşması' }; if (sart) { D.clauses.push({ type: 'neutrality', from: foe }); D.months = CW.TUNE.baris.ay; } return D; };
  Mi.termWhy = function (s, w) {
    var foe = (Mi.suIn(w) > 0 ? w.b : w.a)[0], F = s.countries[foe]; if (foe === 'USA' || !F || !F.alive || /^(INS|REB|MUJ)_/.test(foe)) return 'Bu şart yalnız bağımsız bir devlete konabilir'; if (CW.Diplomacy.neutral(F)) return F.name + ' zaten tarafsız';
    return CW.Diplomacy.validate(s, draftOf(s, w, true), true) || null;
  };
  // Teklifin kabulü: sart ise tarafsızlık anlaşması da imzalanır ve ABD ile askerî bağ kesilir
  Mi.makePeace = function (s, w, sart) {
    var foe = (Mi.suIn(w) > 0 ? w.b : w.a)[0], F = s.countries[foe], r = CW.Diplomacy.sign(s, draftOf(s, w, sart)); if (w.active) Mi.endWar(s, w, 'ceasefire'); if (!sart) return r;
    F.guar = (F.guar || []).filter(function (x) { return x !== 'USA'; });
    s.treaties.forEach(function (t) { if (t.status !== 'active' || t.parties.indexOf('USA') < 0 || t.parties.indexOf(foe) < 0) return; var n = 0; t.clauses.forEach(function (c) { if (!c.broken && ['mil_aid', 'arms', 'base', 'security_guarantee'].indexOf(c.type) >= 0) { c.broken = true; c.live = false; c.reason = F.name + ' tarafsızlığını ilan etti'; n++; } }); if (n && t.clauses.every(function (c) { return c.broken; })) CW.Diplomacy.endTreaty(s, t, 'cancelled'); });
    return r;
  };
  // V0.10: savaşın tarafı ekranda harfle değil adla yazılır. side: 1 (a) ya da -1 (b); all: bütün taraf ülkeler
  Mi.sideName = function (s, w, side, all) {
    var ids = side > 0 ? w.a : w.b, nm = function (x) { return x === 'USA' ? 'ABD' : x === 'SU' ? 'SSCB' : CW.cname(s, x).replace(/ \([^()]*\)$/, ''); };
    return all ? ids.map(nm).join(', ') : nm(ids[0]);
  };
  Mi.summary = function (s, w) {
    var pos = Mi.position(w), A = Mi.sideName(s, w, 1), B = Mi.sideName(s, w, -1);
    return (pos > 0.55 ? A + ' üstün' : pos < 0.45 ? B + ' üstün' : 'Cephe dengede') + ' — moral: ' + A + ' ' + CW.fmt(w.moraleA * 100) + ', ' + B + ' ' + CW.fmt(w.moraleB * 100) + '; çatışma bölgesinde ' + A + ' kontrolü %' + CW.fmt(pos * 100) + (w.suSide ? '. Desteklediğimiz taraf: ' + Mi.sideName(s, w, w.suSide) : '');
  };
  Mi.usAI = function (s, w, ratio) {
    var u = s.us;
    if (w.b.indexOf('USA') >= 0 || w.a.indexOf('USA') >= 0) return;
    var proUS = function (ids) { return ids.some(function (id) { return id !== 'USA' && s.countries[id] && CW.orient(s, id) < -0.2; }); };
    var side = proUS(w.b) ? -1 : proUS(w.a) ? 1 : 0;
    if (!side) { if (w.usLevel) w.usLevel = Math.max(0, w.usLevel - 1); return; }
    w.usSide = side;
    var losing = side < 0 ? ratio > 0.55 : ratio < 0.45;
    var tgt = (u.posture === 'rollback' ? 3 : u.posture === 'detente' ? 1 : 2) + (CW.Rivals ? CW.Rivals.mult(s, 'intervene') : 0) + (losing ? 1 : 0) + (w.suSide === -side && w.suLevel >= 4 ? 1 : 0) - (u.weariness > 0.5 ? 1 : 0);
    if (CW.Region) tgt += CW.Region.expMod(s, 'USA'); // savaş deneyimi (Vietnam sendromu ya da zafer)
    tgt = tgt >= 5 ? 6 : tgt >= 4 && losing ? 5 : tgt; // eski 0–5 ölçeğinden altı düzeye
    if (tgt >= 6 && (u.posture === 'detente' || u.weariness > 0.4)) tgt = 5;
    if (tgt >= 5 && u.weariness > 0.6) tgt = 4;
    tgt = CW.clamp(Math.round(tgt), 0, 6);
    if (CW.Statesmanship) tgt = CW.Statesmanship.interventionCap(s, w, tgt);
    if (w.usCap !== undefined) tgt = Math.min(tgt, w.usCap); // V0.12: kriz uzlaşmasıyla çekilen ABD geri dönmez
    if (s.t % 4 === 0 && tgt !== w.usLevel) {
      w.usLevel += Math.sign(tgt - w.usLevel);
      if (w.usLevel === 6) { CW.hist(s, 'ABD ' + CW.ek(w.name, 'e') + ' doğrudan askerî müdahalede bulundu.', 3, 'military'); CW.news(s, 'ABD birlikleri ' + CW.ek(w.name, 'e') + ' girdi', null, 3); CW.tens(s, 6); if (w.suLevel >= 5) Mi.crisisCheck(s, 'direct_' + w.id); }
      else if (w.usLevel === 5 && tgt > 4) { CW.hist(s, 'ABD ' + CW.ek(w.name, 'de') + ' hava gücüyle sınırlı müdahaleye geçti.', 2, 'military'); CW.tens(s, 3); }
    }
  };
  Mi.setSupport = function (s, wid, side, lvl) {
    var w = s.wars.filter(function (x) { return x.id === wid && x.active; })[0]; if (!w) return CW.fail('Savaş bulunamadı');
    lvl = +lvl; side = +side; if (!(lvl >= 0 && lvl <= 6) || (side !== 1 && side !== -1)) return CW.fail('Geçersiz destek');
    if (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0) return CW.fail('SSCB bu savaşın doğrudan tarafı');
    if (w.suCap !== undefined && lvl > w.suCap) return CW.fail('Anlaşma taahhüdü nedeniyle en fazla düzey ' + w.suCap);
    if (w.suSide && w.suSide !== side && w.suLevel > 0) return CW.fail('Önce mevcut desteği sona erdirin');
    var old = w.suSide === side ? w.suLevel : 0;
    if (lvl >= 5 && old < 5 && s.power < 45 && s.factions.mil.app < 45 + (CW.Region ? -CW.Region.expMod(s, 'SU') * 8 : 0)) return CW.fail('Prezidyum ve Genelkurmay askerî müdahaleyi desteklemiyor (liderlik gücü 45 veya ordu onayı 45 gerekli)');
    w.suSide = lvl ? side : 0; w.suLevel = lvl;
    var enemies = side > 0 ? w.b : w.a, friends = side > 0 ? w.a : w.b;
    if (lvl > old) {
      CW.tens(s, [0, 0, 1, 2, 4, 8, 12][lvl] - [0, 0, 1, 2, 4, 8, 12][old]);
      enemies.forEach(function (e) { if (s.countries[e] && e !== 'SU') CW.remember(s, e, 'SU', lvl >= 5 ? 'intervention' : 'war', -6 * lvl, 'Moskova ' + CW.ek(w.name, 'de') + ' düşmanımızı destekledi'); });
      friends.forEach(function (f) { if (s.countries[f]) CW.remember(s, f, 'SU', 'aid', 4 * lvl, CW.ek(w.name, 'de') + ' Sovyet desteği'); });
      if (lvl >= 5 && old < 5) { s.counters.interventions++; CW.Politics.factionShock(s, { mil: 6, reform: -6 }); CW.hist(s, 'SSCB ' + CW.ek(w.name, 'e') + ' doğrudan askerî müdahale başlattı.', 3, 'military'); if (enemies.some(function (e) { return CW.isMember(s, 'NATO', e) || e === 'USA'; }) || w.usLevel >= 5) Mi.crisisCheck(s, 'direct_' + w.id); }
    } else if (lvl < old) {
      friends.forEach(function (f) { if (s.countries[f]) CW.remember(s, f, 'SU', 'abandon', -4 * (old - lvl), 'Moskova ' + CW.ek(w.name, 'de') + ' desteğini azalttı'); });
      if (old === 5 && lvl < 5) { s.counters.retreats = (s.counters.retreats || 0) + 1; CW.Politics.factionShock(s, { mil: -6, reform: 3 }); CW.hist(s, 'SSCB ' + CW.ek(w.name, 'den') + ' birliklerini çekti.', 2, 'military'); }
    }
    CW.Economy.computeBudget(s);
    return CW.ok('Destek düzeyi: ' + LEVELS[lvl]);
  };
  Mi.options = function (s, w) {
    var o = [], pos = Mi.position(w), suPos = w.suSide > 0 ? pos : 1 - pos, lv = w.suLevel;
    var direct = w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0;
    if (direct) {
      o.push({ id: 'push', name: 'Genel taarruz emri', desc: 'Bir ay boyunca cephede üstünlük; kayıplar ve maliyet artar.' });
      o.push({ id: 'ceasefire', name: 'Ateşkes öner', desc: 'Mevcut cephe hattı üzerinden ateşkes teklif edilir.' });
      o.push({ id: 'withdraw', name: 'Geri çekil ve barış iste', desc: 'Savaş kaybedilmiş sayılır; prestij ve ordu desteği düşer.' });
      return o;
    }
    if (!w.suSide || lv === 0) [1, -1].forEach(function (sd) { o.push({ id: sd > 0 ? 'supA' : 'supB', name: 'Destekle: ' + Mi.sideName(s, w, sd, true), desc: LEVELS[2] + ' — yıllık maliyet ' + CW.fmt(COST[2], 1) + ' milyar ruble. Karşı taraf: ' + Mi.sideName(s, w, -sd, true) + '.' }); });
    else {
      var fr = Mi.sideName(s, w, w.suSide), foe = Mi.sideName(s, w, -w.suSide);
      o.push({ id: 'keep', name: 'Mevcut desteği sürdür: ' + fr, desc: LEVELS[lv] + ' — yıllık maliyet ' + CW.fmt(COST[lv], 1) + ' milyar ruble' });
      if (lv < (w.suCap === undefined ? 6 : w.suCap)) o.push({ id: 'up', name: lv >= 4 ? LEVELS[lv + 1] + ': ' + fr + ' yanında' : 'Desteği artır: ' + fr + ' (' + LEVELS[lv + 1] + ')', desc: lv >= 4 ? (lv === 4 ? 'Stratejik karar: Sovyet hava gücü ve sınırlı birlikler; ABD ile kriz riski.' : 'Stratejik karar: Sovyet ordusu savaşa girer; ABD ile ağır kriz riski.') : 'Maliyet ve gerilim artar.' });
      if (lv > 0) o.push({ id: 'down', name: lv >= 5 ? 'Birlikleri geri çek' : 'Desteği azalt: ' + fr, desc: CW.ek(fr, 'in') + ' güveni azalır.' });
      if (lv > 1 && lv < 5) o.push({ id: 'stop', name: 'Desteği tamamen kes: ' + fr, desc: CW.ek(fr, 'in') + ' güveni daha çok azalır. Sonra isterseniz ' + foe + ' tarafını destekleyebilirsiniz.' });
      if (suPos < 0.4) o.push({ id: 'ceasefire', name: 'Ateşkes arayışı', desc: 'Desteklenen taraf zor durumda; cepheyi dondurmak için diplomatik girişim.' });
      if (suPos > 0.6) o.push({ id: 'peace', name: 'Güçlü konumdan barış teklif et', desc: 'Kazanımları kalıcılaştıran anlaşma.' });
      o.push({ id: 'negotiate', name: 'Diplomatik uzlaşma (bölünme/tarafsızlık)', desc: 'Toprak kontrolüne göre bölünme, ABD ile karşılıklı geri çekilme.' });
    }
    return o;
  };
  Mi.act = function (s, wid, opt) {
    var w = s.wars.filter(function (x) { return x.id === wid && x.active; })[0]; if (!w) return CW.fail('Savaş bulunamadı');
    var lv = w.suLevel;
    switch (opt) {
      case 'supA': return Mi.setSupport(s, wid, 1, 2);
      case 'supB': return Mi.setSupport(s, wid, -1, 2);
      case 'keep': return CW.ok('Destek sürüyor.');
      case 'up': return Mi.setSupport(s, wid, w.suSide, lv + 1);
      case 'down': return Mi.setSupport(s, wid, w.suSide, lv >= 5 ? 3 : lv - 1);
      case 'stop': return w.suSide && lv > 1 && lv < 5 ? Mi.setSupport(s, wid, w.suSide, 0) : CW.fail('Kesilecek destek yok');
      case 'push': if (w.push) return CW.fail('Taarruz zaten sürüyor'); w.push = Mi.side(w, 'SU'); s.econ.budget.exp.defense += 1; w.pushCost = (w.pushCost || 0) + 1; CW.Politics.factionShock(s, { mil: 2 }); return CW.ok('Taarruz emri verildi: bu ay ek kayıp ve maliyet.');
      case 'withdraw': Mi.endWar(s, w, Mi.side(w, 'SU') > 0 ? 'B' : 'A'); s.counters.retreats = (s.counters.retreats || 0) + 1; CW.Politics.factionShock(s, { mil: -12, hard: -6, reform: 4 }); return CW.ok('Birlikler geri çekildi; savaş sona erdi.');
      case 'ceasefire': case 'peace': case 'negotiate':
        var pr = w.a.concat(w.b).filter(function (x) { return x !== 'SU'; });
        var draft = { parties: ['SU'].concat(pr.filter(function (x) { return x !== 'USA' && s.countries[x] && s.countries[x].alive; })), clauses: [{ type: 'ceasefire', from: 'SU', war: w.id }], months: 0, name: w.name + ' ateşkes anlaşması' };
        if (opt === 'negotiate') { draft.clauses.push({ type: 'reduce_presence', from: 'SU', war: w.id }); if (w.usLevel >= 3) draft.parties.push('USA'); }
        var ev = CW.Diplomacy.evaluate(s, draft);
        var refuse = Object.keys(ev).filter(function (k) { return !ev[k].accept; });
        if (refuse.length) { return CW.fail('Ateşkes reddedildi: ' + refuse.map(function (k) { return CW.cname(s, k); }).join(', ') + ' masaya oturmuyor.'); }
        CW.Diplomacy.sign(s, draft, ev); return CW.ok('Ateşkes imzalandı.');
    }
    return CW.fail('Geçersiz seçenek');
  };
  Mi.pactCovers = function (s, w, att, def) {
    if (w.type !== 'interstate' || /^(INS|REB)_/.test(att) || w.insurgent) return false;
    var D = s.countries[def]; if (!D) return false;
    return w.terr.some(function (t) { return t.own === def && !s.colonies[t.id] && D.terr.indexOf(t.id) >= 0; });
  };
  Mi.startWar = function (s, att, def, opts) {
    opts = opts || {};
    var D2 = s.countries[def], A2 = s.countries[att]; if (!D2 || !A2) return null;
    if (CW.Statesmanship && (!opts.type || opts.type === 'interstate')) CW.Statesmanship.attack(s, att, def);
    var terr = opts.terr || (CW.Land ? CW.Land.pieces(s, def) : D2.terr).slice(0, 3);
    var w = { id: CW.uid(s, 'w'), name: opts.name || (CW.cname(s, att) + '–' + CW.cname(s, def) + ' Savaşı'), type: opts.type || 'interstate', a: [att], b: [def], supA: [], supB: [], terr: terr.map(function (t) { return { id: t, ctrl: opts.ctrl0 === undefined ? 0.1 : opts.ctrl0, own: CW.Land.owner(s, t) }; }),
      moraleA: 0.7, moraleB: 0.7, months: 0, active: true, cas: { a: 0, b: 0, su: 0 }, suSide: 0, suLevel: 0, usSide: 0, usLevel: 0, start: s.t, stake: {}, goal: opts.goal || 'border', insurgent: opts.insurgent || null };
    // Savunma paktları (V0.9): yalnızca kapsamdaki saldırıda otomatik devreye girer — devletlerarası savaş, saldıran bir devlet
    // (isyancı ya da gerilla değil) ve saldırı savunanın ana toprağına (sömürgesine değil). Sömürge, iç savaş ve gerilla
    // savaşlarına üyelerin katılımı kendi siyasi kararlarıdır (Mi.pactCovers; büyük güç müdahalesi ayrı karar).
    if (Mi.pactCovers(s, w, att, def)) Object.values(s.orgs).forEach(function (o) {
      if (!o.active || !o.ben.defense || o.members.indexOf(def) < 0 || o.members.indexOf(att) >= 0) return;
      o.members.forEach(function (m) { if (m !== def && w.b.indexOf(m) < 0 && w.supB.indexOf(m) < 0 && m !== 'SU') (m === 'USA' || (s.countries[m] && s.countries[m].mil > 15) ? w.b : w.supB).push(m); });
    });
    if (att === 'SU') { w.suSide = 1; w.suLevel = 6; w.suCap = 6; if (Mi.usProtects(s, def) && w.b.indexOf('USA') < 0) w.b.push('USA'); }
    s.wars.push(w);
    if (CW.Ties) CW.Ties.onEvent(s, 'war', [att, def]);
    s.pairs[CW.Diplomacy.pk(att, def)] = Math.min(100, (s.pairs[CW.Diplomacy.pk(att, def)] || 0) + 30);
    CW.remember(s, def, att, 'war', -40, att === 'SU' ? 'Sovyet saldırısı' : CW.cname(s, att) + ' saldırısı');
    CW.hist(s, w.name + ' başladı.', 3, 'military');
    CW.news(s, w.name + ' başladı', { su: att === 'SU' ? 'Sovyet birlikleri kardeş halkı korumak için harekete geçti.' : 'Emperyalist kışkırtmalar yeni bir savaşa yol açtı: ' + w.name + '.', west: att === 'SU' ? 'Sovyet saldırısı: Batı başkentleri acil toplantıda.' : w.name + ' bölgesel istikrarı tehdit ediyor.', nam: 'Bağlantısız ülkeler ' + CW.ek(w.name, 'de') + ' derhâl ateşkes çağrısı yaptı.' }, 3, 'military');
    if (att !== 'SU' && def !== 'SU' && !opts.noDec) { // V0.12: geri alma savaşının kendi dosyası var, ikinci dosya açılmaz
      var friend = [att, def].filter(function (x) { return CW.orient(s, x) > 0.2 || (s.countries[x] && ['ally', 'dependent', 'satellite', 'strategic'].indexOf(s.countries[x].suStatus) >= 0); });
      CW.Events.addDecision(s, { kind: 'war', title: 'Yeni savaş: ' + w.name, text: CW.cname(s, att) + ', ' + CW.ek(CW.cname(s, def), 'e') + ' saldırdı.' + (friend.length ? ' Dostumuz ' + friend.map(function (x) { return CW.cname(s, x); }).join(', ') + ' destek bekliyor.' : ' Tutumumuzu belirlemeliyiz.'), war: w.id, deadline: s.t + 2, critical: friend.length > 0, cat: 'military' });
    }
    return w;
  };
  Mi.declareWar = function (s, target, goal, opts) {
    var c = s.countries[target]; if (!c || !c.alive || target === 'USA') return CW.fail('Geçersiz hedef');
    if (s.wars.some(function (w) { return w.active && (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0) && (w.a.indexOf(target) >= 0 || w.b.indexOf(target) >= 0); })) return CW.fail('Zaten savaştasınız');
    if (['annex', 'regime', 'border'].indexOf(goal) < 0) return CW.fail('Savaş hedefi seçin');
    // Gerçek siyasi kısıt: savaş kararı Prezidyum ve Genelkurmay desteği ister.
    var mil = s.factions.mil.app, sup = s.partySupport;
    if (!(opts && opts.approved) && s.power < 50 && (mil < 50 || sup < 45)) return CW.fail('Prezidyum savaş kararını desteklemiyor: liderlik gücü ' + CW.fmt(s.power) + ' (50 gerekli) ya da ordu onayı ' + CW.fmt(mil) + ' ve parti desteği ' + CW.fmt(sup) + ' (50/45 gerekli).');
    var w = Mi.startWar(s, 'SU', target, { goal: goal, name: 'Sovyet–' + c.name + ' Savaşı', ctrl0: 0.15 });
    s.counters.interventions++;
    CW.tens(s, CW.isMember(s, 'NATO', target) ? 30 : 10);
    Object.keys(s.rel).forEach(function (o) { if (o !== target && s.countries[o] && s.countries[o].alive) CW.remember(s, o, 'SU', 'threat', -8, 'SSCB ' + CW.ek(c.name, 'e') + ' savaş açtı'); });
    CW.Politics.factionShock(s, { mil: 8, reform: -10, techno: -4 });
    if (CW.isMember(s, 'NATO', target)) Mi.crisisCheck(s, 'nato_' + target); else if (w.b.indexOf('USA') >= 0) { CW.tens(s, 20); Mi.crisisCheck(s, 'direct_' + target); }
    else if (Mi.guaranteed(s, target)) { CW.tens(s, 12); Mi.crisisCheck(s, 'guarantee_' + target); }
    return CW.ok('Savaş ilan edildi: ' + w.name);
  };
  Mi.intervene = function (s, cid, why) { // kriz bölgesine hızlı askerî müdahale (uydu/müttefik)
    var c = s.countries[cid]; if (!c) return CW.fail('Geçersiz');
    c.stab = Math.min(0.6, c.stab + 0.3); c.left = Math.max(c.left, 0.5); c.gov = 'communist'; c.suStatus = 'satellite'; c.flags = c.flags || {}; c.flags.garrison = s.t + 36;
    var cas = 0.7 + c.mil * 0.05; s.counters.casHist = s.counters.casHist || []; s.counters.casHist.push(cas); s.counters.casualties += cas;
    s.counters.interventions++; CW.tens(s, 8); s.culture.soft -= 8; s.culture.cred -= 0.05;
    CW.remember(s, cid, 'SU', 'intervention', -45, 'Sovyet askerî müdahalesi (' + CW.year(s.t) + ')');
    Object.keys(s.rel).forEach(function (o) { if (o !== cid && s.countries[o] && s.countries[o].alive) CW.remember(s, o, 'SU', 'intervention', o === 'USA' ? -15 : (s.countries[o].region === 'europe' ? -10 : -5), 'SSCB ' + CW.ek(c.name, 'e') + ' müdahale etti'); });
    if (CW.Conseq) CW.Conseq.add(s, 'satCrush', cid, { hard: 1 }); // V0.10: bastırılan hareketin hafızası (yalnız uydular)
    CW.Politics.factionShock(s, { mil: 5, sec: 5, hard: 6, reform: -12 });
    CW.hist(s, 'Sovyet birlikleri ' + CW.ek(c.name, 'e') + ' müdahale etti' + (why ? ' (' + why + ')' : '') + '.', 3, 'military');
    CW.news(s, 'Sovyet tankları ' + CW.ek(c.name, 'de'), { su: CW.ek(c.name, 'de') + ' karşıdevrimci girişim kardeş halkın çağrısıyla bastırıldı.', west: 'Moskova ' + CW.ek(c.name, 'de') + ' halk hareketini zorla ezdi; dünya kamuoyu öfkeli.', nam: 'Egemenlik ilkesi bir kez daha çiğnendi.' }, 3, 'military');
    return CW.ok('Müdahale tamamlandı; kontrol yeniden sağlandı.');
  };
  // Ülke kimliğiyle eşleşen ana bölge; farklı bölge kodu taşıyan merkezler açıkça tanımlanır.
  Mi.homeTerr = function (id) { return { SU: 'R_MOS', CSK: 'CZE', YUG: 'SRB', DRV: 'VNN' }[id] || id; };
  Mi.endWar = function (s, w, res) {
    if (!w.active) return; w.active = false; w.end = s.t; w.result = res;
    var winners = res === 'A' ? w.a : res === 'B' ? w.b : [], losers = res === 'A' ? w.b : res === 'B' ? w.a : [];
    var newOwners = [];
    w.terr.forEach(function (t) {
      var cur = CW.Land.owner(s, t.id);
      var aSide = res === 'A' || (res === 'ceasefire' && t.ctrl > 0.5);
      var owner = aSide ? (w.insurgent && w.a.indexOf(w.insurgent) >= 0 ? w.insurgent : w.a[0]) : (w.b[0] === 'USA' ? cur : (w.type === 'colonial' ? cur : w.b[0]));
      if (w.type === 'colonial' && !aSide) owner = cur;
      if (owner !== cur && !(w.type === 'colonial' && w.colTerr === t.id && s.colonies[t.id])) newOwners.push([t.id, owner]); // V0.9: sömürge bağımsızlığı World.independence ile (eskiden toprak 'kurtuluş cephesi'ne geçiyor, yeni devlet hiç kurulmuyordu)
    });
    if (w.quo) newOwners = []; // V0.12: savaş öncesi sınırlar
    // V0.11.4: iç savaş berabere biterse toprak taraflara kendiliğinden geçmez: bölünme, ortak hükümet ya da donmuş çatışma
    if (w.type === 'civil' && w.insurgent && res === 'ceasefire') { newOwners = []; w.son = CW.Land.civil(s, w); }
    // V0.6: ABD destekli direniş kazanırsa hükümet devrilir (toprak bölünmez)
    if (w.flip && res === 'A' && s.countries[w.b[0]]) {
      var F = s.countries[w.b[0]], ins = s.countries[w.insurgent]; newOwners = [];
      F.gov = 'authoritarian'; F.eco = -0.5; F.suStatus = 'none'; F.leader = ins ? ins.name.replace(/ direniş cephesi$/, '') + ' ulusal hükümeti' : 'Ulusal hükümet'; F.left = Math.min(F.left, 0.2); F.govSince = s.t; F.stab = 0.4;
      F.relBase = F.relBase || {}; F.relBase.SU = (F.relBase.SU || 0) - 30; F.relBase.USA = (F.relBase.USA || 0) + 30; if (F.cp) { F.cp.legal = false; F.cp.front = false; F.cp.str *= 0.4; }
      CW.remember(s, F.id, 'SU', 'occupation', -20, 'Sovyet destekli rejim dönemi'); if (ins) { ins.alive = false; CW.countryGone(s, ins.id); }
      CW.hist(s, CW.ek(F.name, 'de') + ' ABD destekli direniş Sovyet yanlısı hükümeti devirdi.', 3, 'world'); CW.news(s, CW.ek(F.name, 'de') + ' hükümet düştü: direniş başkente girdi', { su: 'Emperyalizmin paralı askerleri meşru hükümeti devirdi.', west: 'Özgürlük savaşçıları zafer kazandı.', nam: 'Bir vekâlet savaşı daha sona erdi.' }, 3, 'world');
    }
    // Sovyet hedefleri
    if (w.a[0] === 'SU' && res === 'A') {
      var tg = w.b[0], T = s.countries[tg];
      if (w.goal === 'annex' && T && T.alive) { CW.Diplomacy.joinUnion(s, tg, 'annex'); newOwners = []; }
      else if (w.goal === 'regime' && T) { T.flags = T.flags || {}; T.flags.garrison = s.t + 60; T.left = Math.max(T.left, 0.4); T.stab = Math.max(T.stab, 0.45); T.gov = 'communist'; T.eco = 0.8; T.suStatus = 'satellite'; T.leader = 'Moskova destekli hükümet'; T.relBase = T.relBase || {}; T.relBase.SU = 20; newOwners = []; }
    }
    // Sınır savaşı ana bölgeyi devredemez; başka bir bölgenin elde kalması ana bölgenin korunmasını kaldırmaz.
    // Son toprak koruması da sürer. İlhak, sömürge ve iç savaşın kendi kuralları değişmez.
    if (w.type === 'interstate' && w.goal !== 'annex' && !w.insurgent) {
      var lose = {}, protect = function (p) {
        var c0 = CW.Land.owner(s, p[0]), C0 = s.countries[c0];
        if (C0) { CW.remember(s, c0, p[1], 'war', -15, 'Yenilgi ve işgal'); C0.stab = Math.max(0.05, C0.stab - 0.1); }
      };
      // Önce ana bölgeleri ayır: son toprak hesabı yalnız gerçekten devredilebilecek bölgeleri saysın.
      newOwners = newOwners.filter(function (p) {
        var c0 = CW.Land.owner(s, p[0]);
        if (!s.colonies[p[0]] && s.countries[c0] && p[0] === Mi.homeTerr(c0)) { protect(p); return false; }
        return true;
      });
      newOwners.forEach(function (p) { var c0 = CW.Land.owner(s, p[0]); lose[c0] = (lose[c0] || 0) + 1; });
      newOwners = newOwners.filter(function (p) { var c0 = CW.Land.owner(s, p[0]), C0 = s.countries[c0]; if (!C0 || s.colonies[p[0]]) return true; if (CW.Land.pieces(s, c0).length - lose[c0] > 0) return true; lose[c0]--; protect(p); return false; });
    }
    // V0.11.4: sınır savaşında ve ateşkeste elde tutulan bölgeler alınır (CW.Land.held); rejim değişikliğinde toprak alınmaz; tam ilhakta ülkenin bütün parçaları geçer
    var tam = w.type === 'interstate' && w.goal === 'annex' && res === 'A' && !w.insurgent && winners[0] !== 'SU';
    if (w.goal === 'regime') newOwners = []; if (tam) CW.Land.pieces(s, losers[0]).forEach(function (p) { if (!newOwners.some(function (q) { return q[0] === p; })) newOwners.push([p, winners[0]]); });
    if (w.a[0] === 'SU' && w.type === 'interstate') newOwners = newOwners.filter(function (p) { return p[1] !== 'SU'; });
    var held = (w.quo ? [] : CW.Land.held(s, w, res)).filter(function (x) { return !newOwners.some(function (q) { return q[0] === CW.Land.terr(x.id) || q[0] === x.id; }) && !(s.occ || []).some(function (o) { return !o.done && o.by === x.from && o.from === x.by && (o.r || []).concat(o.terr ? [o.terr] : []).indexOf(x.id) >= 0; }); });
    held.forEach(function (x) { newOwners.push([x.id, x.by, x.k]); });
    var moved = [];
    newOwners.forEach(function (p) { if ((w.id === 'w_indochina' && p[0] === 'LAO')) return; var kim = CW.Land.owner(s, p[0]), pe = CW.Land.at(s, p[0]); if (!p[2] && pe && !pe.kol && pe.asil === p[1]) p[2] = 'geri'; if (CW.Land.move(s, p[0], p[1], { why: w.name, st: w.type !== 'interstate' ? 'butun' : w.goal === 'annex' ? 'ilhak' : 'isgal', tam: tam, zor: w.type === 'interstate' })) { moved.push(p); p[3] = kim; } });
    if (moved.length && w.type === 'interstate' && !CW.Land.split(s, winners[0], losers[0])) { var by0 = moved[0][1], al = moved.filter(function (p) { return p[2] !== 'geri'; }); if (tam || al.length && (by0 === 'SU' || by0 === 'USA' || moved[0][3] === 'SU')) CW.Land.shock(s, by0, moved[0][3], al.map(function (p) { return CW.Land.name(s, p[0]); }), tam); }
    // Bölünmüş ülkenin iki parçası arasındaki savaşı kazanan ülkeyi birleştirir
    if (res !== 'ceasefire' && winners[0] && losers[0] && CW.Land.split(s, winners[0], losers[0])) CW.Land.unite(s, winners[0], losers[0], 'savaşla');
    if (CW.Region) CW.Region.afterWar(s, w, res, moved); // V0.9: savaş deneyimi, işgal edilen bölgeler
    // Çinhindi: güney Vietnam ayrı devlet olur
    if (w.id === 'w_indochina') {
      if (s.terr.VNS === 'FRA') { var svn = CW.World.independence(s, 'VNS', 'authoritarian'); if (svn) { svn.name = 'Vietnam Devleti (Güney)'; svn.eco = -0.7; svn.gov = 'authoritarian'; svn.relBase = { SU: -40, USA: 30 }; s.rel.VNS.SU.trust = -40; s.rel.VNS.USA.trust = 40; s.pairs[CW.Diplomacy.pk('DRV', 'VNS')] = 70; } }
      ['LAO', 'KHM'].forEach(function (t) { if (s.terr[t] === 'FRA' && s.colonies[t]) CW.World.independence(s, t); });
      if (s.terr.VNN === 'DRV') { var dv = s.countries.DRV; dv.name = 'Kuzey Vietnam (VDC)'; }
      s.flags.dienbienphu = s.t;
    }
    if (w.type === 'colonial' && w.colTerr) { var col = s.colonies[w.colTerr]; if (col) { col.war = false; col.warDone = true; if (res === 'A' || res === 'ceasefire') CW.World.independence(s, w.colTerr, null, { armed: true, ins: s.countries[w.insurgent], won: res === 'A' }); else col.pr = 0.3; } }
    if (w.type === 'colonial' && w.insurgent && s.countries[w.insurgent] && s.countries[w.insurgent].alive && (res === 'A' || res === 'ceasefire') && !Object.keys(s.terr).some(function (k) { return s.terr[k] === w.insurgent; })) { // V0.11.2: toprak kazanan hareket (Viet Minh) devlet olarak yaşar
      s.countries[w.insurgent].alive = false; CW.countryGone(s, w.insurgent); }
    if (w.insurgent && s.countries[w.insurgent] && !s.countries[w.insurgent].terr.length && res !== 'A') { s.countries[w.insurgent].alive = false; CW.countryGone(s, w.insurgent); }
    losers.forEach(function (id) { var c = s.countries[id]; if (c) { c.stab = Math.max(0.02, c.stab - 0.15); c.recon = 36; } });
    winners.forEach(function (id) { var c = s.countries[id]; if (c) c.recon = 24; });
    w.out = Mi.outcome(s, w, res, moved);
    if (w.suSide) {
      var suWon = (res === 'A' && w.suSide > 0) || (res === 'B' && w.suSide < 0);
      var friends = w.suSide > 0 ? w.a : w.b;
      friends.forEach(function (f) { if (s.countries[f] && f !== 'SU') CW.remember(s, f, 'SU', 'aid', 6 + w.suLevel * 3, w.name + ' boyunca Sovyet desteği'); });
      if (suWon) { s.culture.prestige += 3; CW.Politics.factionShock(s, { mil: 5 }); } else if (res !== 'ceasefire') { s.culture.prestige -= 3; CW.Politics.factionShock(s, { mil: -5, hard: -3 }); }
      CW.Events.addDecision(s, { kind: 'postwar', title: w.name + ' sona erdi: yeniden inşa', text: 'Savaş ' + (res === 'ceasefire' ? 'ateşkesle' : suWon ? 'desteklediğimiz tarafın zaferiyle' : 'desteklediğimiz tarafın yenilgisiyle') + ' sona erdi. ' + w.out + ' Dostlarımız yeniden inşa için yardım bekliyor.', war: w.id, friends: friends.filter(function (f) { return f !== 'SU' && s.countries[f] && s.countries[f].alive; }), deadline: s.t + 3, critical: false, cat: 'military' });
    }
    var rt = { A: Mi.sideName(s, w, 1) + ' tarafının zaferiyle', B: Mi.sideName(s, w, -1) + ' tarafının zaferiyle', ceasefire: 'ateşkesle' }[res];
    CW.hist(s, w.name + ' ' + rt + ' sona erdi.' + (w.son ? ' ' + w.son.txt : ''), 3, 'military');
    CW.news(s, w.name + ' sona erdi', { su: w.suSide ? 'Barışsever güçlerin kararlılığı ' + CW.ek(w.name, 'in') + ' sona ermesini sağladı.' : w.name + ' sona erdi.', west: w.name + ' ' + rt + ' bitti; bölgede yeni dengeler.', nam: 'Savaşın bitişi yeniden inşa yardımları tartışmasını başlattı.' }, 3, 'military');
    if (w.id === 'w_korea') s.flags.koreaDone = s.t;
    if (CW.Ties) CW.Ties.onEvent(s, 'peace', w.a.concat(w.b));
  };
  // Savaşın sonucu düz dille: kim, nasıl kazandı, ne aldı, kaybeden ne durumda
  Mi.outcome = function (s, w, res, moved) {
    var A = Mi.sideName(s, w, 1), B = Mi.sideName(s, w, -1), yr = w.months >= 12 ? CW.fmt(Math.floor(w.months / 12)) + ' yıl' + (w.months % 12 ? ' ' + w.months % 12 + ' ay' : '') : w.months + ' ay';
    if (res === 'ceasefire' && w.quo) return 'Savaş ' + yr + ' sürdü, kazanan yok; taraflar savaş öncesi sınırlara döndü.';
    if (res === 'ceasefire') return 'Savaş ' + yr + ' sürdü, kazanan yok; taraflar ateşkes yaptı.' + (w.type === 'interstate' && (moved || []).length ? ' ' + CW.ek(moved.map(function (p) { return CW.Land.name(s, p[0]); }).join(' ve '), 'i') + ' ' + CW.cname(s, moved[0][1]) + ' elinde tutuyor.' : '') + (w.son ? ' ' + w.son.txt : '');
    var win = res === 'A' ? A : B, lose = res === 'A' ? B : A, L = s.countries[(res === 'A' ? w.b : w.a)[0]], pos = Mi.position(w), p = res === 'A' ? pos : 1 - pos, mor = res === 'A' ? w.moraleB : w.moraleA;
    var how = p >= 0.94 ? 'çatışma bölgesinin %' + CW.fmt(p * 100) + ' kadarını ele geçirdi (savaş %94\'te biter)' : mor < 0.1 ? CW.ek(lose, 'in') + ' direnişi çöktü' : lose + ' çekildi';
    var oc = (s.occ || []).filter(function (o) { return o.war === w.id && !o.done; }).map(function (o) { return o.name; });
    return win + ' kazandı: ' + how + '. Savaş ' + yr + ' sürdü.' + (oc.length ? ' Aldığı yer: ' + oc.join(', ') + '.' : (moved || []).length ? ' Aldığı yer: ' + moved.map(function (p) { return CW.Land.name(s, p[0]); }).join(', ') + '.' : w.type === 'interstate' ? ' Sınırlar değişmedi.' : '') + (L && L.alive && !/^(INS|REB|MUJ)_/.test(L.id) && w.type === 'interstate' ? ' ' + lose + ' ayakta ama zayıfladı.' : '');
  };
  // V0.11.4: nüfus, üretim, kaynak ve yatırım da geçer (CW.Land.move). terr: toprak ya da bölge kodu; st: isgal, ilhak, butun
  Mi.transfer = function (s, terr, to, why, st) { return CW.Land.move(s, terr, to, { why: why, st: st, zor: 1 }); };
  Mi.colonialWar = function (s, t) {
    var col = s.colonies[t];
    var id = 'INS_' + t, nm = col.name.replace(/ \(.*\)/, '') + ' Ulusal Kurtuluş Cephesi';
    s.countries[id] = { id: id, name: nm, terr: [], region: 'africa', gov: 'authoritarian', eco: CW.clamp(0.2 + CW.colSup(col) * 0.6, -1, 1), gdp: 1, pop: 1, mil: 4, stab: 0.6, suStatus: 'none', leader: 'Ulusal kurtuluş önderliği', g: 0.03, left: 0.3, debt: 0, bases: [], flags: {}, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 };
    s.rel[id] = { SU: { trust: 20, econ: 0, mil: 0, threat: 0 }, USA: { trust: -10, econ: 0, mil: 0, threat: 0 } };
    var w = Mi.startWar(s, id, col.owner, { type: 'colonial', terr: [t], ctrl0: 0.3, name: col.name.replace(/ \(.*\)/, '') + ' Bağımsızlık Savaşı', insurgent: id });
    w.colTerr = t; w.stake = {}; w.stake[col.owner] = 25;
  };
  Mi.aiWar = function (s, c) {
    if (CW.World.atWar(s, c.id)) return;
    // V0.11.4: çok istikrarsız ülkede devrimci gerilla. Önceden aşağıdaki "istikrar 0,4'ün altındaysa dön" satırından sonra durduğu için hiç çalışmıyordu
    if (c.stab < 0.22 && c.left > 0.3 && c.gov !== 'communist' && CW.chance(s, 0.02)) return CW.Regime.civilWar(s, c);
    if (c.stab < 0.4) return;
    CW.neighbors(s, c.id).forEach(function (n) {
      var R = s.countries[n]; if (!R || !R.alive || n === 'SU' || n === 'USA') return;
      if (CW.Statesmanship && CW.Statesmanship.nonaggression(s, c.id, n)) return;
      var h = s.pairs[CW.Diplomacy.pk(c.id, n)] || 0; if (h < 50) return;
      if (c.mil < R.mil * 1.3 || CW.World.atWar(s, n)) return;
      if (R.suGuarantee || R.suStatus === 'satellite' || (CW.isMember(s, 'NATO', n) && !CW.isMember(s, 'NATO', c.id))) return;
      var tr = CW.Ties ? CW.Ties.trust(s, c.id, n) : 0; // V0.9: güven savaşı frenler, güvensizlik hızlandırır
      if (CW.chance(s, 0.006 * (h / 60) * CW.clamp(1 - tr / 60, 0.25, 2))) Mi.startWar(s, c.id, n, { terr: R.terr.slice(0, 1), ctrl0: 0.15, goal: CW.Land.aiGoal(s, c, R) });
    });
  };

  // ---------- Nükleer kriz merdiveni ----------
  Mi.CRISIS_LVL = ['', 'Diplomatik gerginlik', 'Açık kriz', 'Askerî alarm', 'Savaşın eşiği', 'Nükleer alarm (DEFCON 1)'];
  // V0.12: krizin savaşı. Kriz uzlaşması yalnız gerilimi değil, krize yol açan savaşı da çözer. Sonuç ve seçenekte yazan söz aynı işlevden (Mi.fate) gelir.
  var WARC = /^(direct|nato|guarantee)_/;
  Mi.crisisWar = function (s, k) {
    var c = k && (k.wc || k.cause) || '', id = c.slice(c.indexOf('_') + 1); if (!WARC.test(c)) return null;
    return s.wars.filter(function (w) { return w.active && (w.id === id || w.a.indexOf('SU') >= 0 && w.b.indexOf(id) >= 0 || w.b.indexOf('SU') >= 0 && w.a.indexOf(id) >= 0); })[0] || null;
  };
  // Uzlaşma türü (mutual, guarantee, trade, face) ya da kriz sonu (su_backdown, us_backdown, calm, cave) savaşa ne yapar: { w, act, txt: seçenekte, son: tarihte }
  Mi.fate = function (s, k, kind) {
    var w = Mi.crisisWar(s, k), dir, me, foe, n, act, H, P; if (!w) return null;
    dir = Mi.side(w, 'SU'); me = dir || w.suSide; if (!me) return null; foe = Mi.sideName(s, w, -me); n = w.name;
    act = /^(us_backdown|calm|cave)$/.test(kind) ? 'usout' : kind === 'face' ? 'ates' : kind === 'mutual' ? (w.type === 'interstate' && !w.insurgent ? 'quo' : 'iki') : dir ? (kind === 'su_backdown' ? 'yenil' : 'yenilq') : kind === 'guarantee' ? 'iki' : 'biz';
    if (act === 'usout' && (me > 0 ? w.b : w.a)[0] === 'USA') act = 'quo';
    H = act === 'yenil' ? CW.Land.held(s, w, dir > 0 ? 'B' : 'A').map(function (x) { return CW.Land.name(s, x.id); }) : [];
    P = { quo: [n + ' biter: herkes savaş öncesi sınırlara döner, kazanan yok, toprak el değiştirmez.', n + ' savaş öncesi sınırlarla bitti; kazanan yok, toprak el değiştirmedi.'],
      ates: [n + ' bugünkü hatlarda ateşkesle durur; elde tutulan bölge tutanda kalır.', n + ' bugünkü hatlarda ateşkesle durdu.'],
      yenil: ['Birliklerimiz çekilir, ' + n + ' yenilgimizle biter' + (H.length ? '; ' + foe + ' ' + CW.ek(H.join(', '), 'i') + ' alır.' : '; sınırlar değişmez.'), n + ' geri çekilmemizle bitti.'],
      yenilq: ['Birliklerimiz çekilir, ' + n + ' yenilgimizle biter; sınırlar değişmez.', n + ' geri çekilmemizle bitti; sınırlar değişmedi.'],
      iki: ['Sovyet ve Amerikan birlikleri ' + CW.ek(n, 'den') + ' çekilir; savaşı yerel taraflar sürdürür.', 'Sovyet ve Amerikan birlikleri ' + CW.ek(n, 'den') + ' çekildi; savaş yerel taraflar arasında sürüyor.'],
      biz: ['Birliklerimiz ' + CW.ek(n, 'den') + ' çekilir; ' + CW.ek(Mi.sideName(s, w, me), 'e') + ' yalnız silah ve ikmal veririz.', 'Birliklerimiz ' + CW.ek(n, 'den') + ' çekildi; silah yardımı sürüyor.'],
      usout: ['ABD ve onunla girenler ' + CW.ek(n, 'den') + ' çekilir; ' + foe + ' ile savaş sürer.', 'ABD ve onunla girenler ' + CW.ek(n, 'den') + ' çekildi; ' + foe + ' ile savaş sürüyor.'] }[act];
    return { w: w, act: act, me: me, dir: dir, txt: P[0], son: P[1] };
  };
  // ABD ile birlikte savaşa giren ülkeler: aynı savunma örgütünde olanlar ve ABD'ye yakın olanlar
  var usOut = function (s, w, me) {
    var L = me > 0 ? w.b : w.a, S = me > 0 ? w.supB : w.supA, p = L[0], org = Object.values(s.orgs).filter(function (o) { return o.active && o.ben && o.ben.defense; });
    var go = function (id) { return id === 'USA' || id !== p && (CW.orient(s, id) < 0 || org.some(function (o) { return o.members.indexOf(id) >= 0 && (o.members.indexOf('USA') >= 0 || o.members.indexOf(p) >= 0); })); };
    [L, S].forEach(function (A) { for (var i = A.length - 1; i >= 0; i--) if (A[i] !== p && go(A[i])) A.splice(i, 1); });
    Object.keys(w.ext || {}).forEach(function (id) { if (w.ext[id].side === -me && go(id)) delete w.ext[id]; });
    w.usCap = CW.TUNE.kriz.usCap; w.usLevel = Math.min(w.usLevel || 0, w.usCap);
  };
  var suOut = function (s, w, me, cap) { if (w.suLevel >= Mi.LIMITED) { if (w.suLevel === Mi.DIRECT) s.counters.retreats = (s.counters.retreats || 0) + 1; Mi.setSupport(s, w.id, me, 3); } if (cap) w.suCap = Math.min(w.suCap === undefined ? 6 : w.suCap, CW.TUNE.kriz.suCap); };
  Mi.settle = function (s, k, kind) {
    var F = Mi.fate(s, k, kind); if (!F) return null; var w = F.w, lose = F.me > 0 ? 'B' : 'A';
    if (F.act === 'usout' || F.act === 'iki') usOut(s, w, F.me);
    if (F.act === 'biz' || F.act === 'iki') suOut(s, w, F.me, kind !== 'su_backdown');
    if (F.act === 'quo' || F.act === 'yenilq') w.quo = 1;
    if (F.act === 'quo' || F.act === 'ates') Mi.endWar(s, w, 'ceasefire');
    if (F.act === 'yenil' || F.act === 'yenilq') { s.counters.retreats = (s.counters.retreats || 0) + 1; Mi.endWar(s, w, lose); }
    CW.hist(s, 'Krizin sonucu: ' + F.son, 2, 'military'); return F;
  };
  // V0.12.1: anlaşma hangi savaşın krizini kapattıysa kayda yazılır; savaşla ilgisiz krizde null
  var dealt = function (s, war) { s.flags.crisisDeal = s.t; s.flags.dealWar = war ? war.id : null; };
  // V0.12.0 öncesi kayıt (Save.MIGRATIONS 26, açılışta bir kez): kriz anlaşmayla kapanmış ama ABD hâlâ karşımızda savaşıyor. Anlaşmanın hangi savaşa ait olduğu o kayıtlarda yazmaz: yalnız karşı karşıya olduğumuz tek savaş varsa söz yerine getirilir, birden çoksa dokunulmaz.
  Mi.oldDeal = function (s) {
    if (s.crisis || s.flags.crisisDeal === undefined || s.flags.dealWar !== undefined) return;
    var A = s.wars.filter(function (w) { var me = w.active ? Mi.side(w, 'SU') : 0; return me && (me > 0 ? w.b : w.a).indexOf('USA') >= 0; }); if (A.length !== 1) return;
    A.forEach(function (w) {
      var me = Mi.side(w, 'SU'), L = me > 0 ? w.b : w.a; if (w.usCap !== undefined || s.flags.crisisDeal < w.start) return; s.flags.dealWar = w.id;
      if (L[0] === 'USA') { w.quo = 1; Mi.endWar(s, w, 'ceasefire'); return; }
      usOut(s, w, me); w.talks = true; var foe = Mi.sideName(s, w, -me);
      CW.hist(s, 'ABD ve onunla girenler kriz anlaşması gereği ' + CW.ek(w.name, 'den') + ' çekildi.', 3, 'military');
      CW.note(s, 'military', 'ABD ' + CW.ek(w.name, 'den') + ' çekildi', 'Washington ile varılan kriz anlaşması uygulandı: ABD ve onunla girenler savaştan çıktı. ' + foe + ' ile ateşkes masası açıldı; savaş ateşkese kadar sürer. Savaş ekranından ateşkes önerebilirsiniz.', 'war:' + w.id, true);
    });
  };
  Mi.crisisCheck = function (s, cause) {
    if (s.crisis || s.phase !== 'play') { if (s.crisis) { s.crisis.level = Math.min(5, s.crisis.level + 1); s.crisis.yeni = 'Krize yeni bir olay eklendi'; if (WARC.test(cause)) s.crisis.wc = cause; } return; }
    var names = { guarantee: 'Tarafsızlık garantisi krizi', base: 'Füze ve üs krizi', direct: 'Süper güçlerin doğrudan çatışması', nato: 'NATO üyesine saldırı krizi', berlin: 'Berlin krizi', backyard: 'Batı Yarımküre krizi', union: 'Birliğin genişlemesi krizi' };
    var key = cause.split('_')[0];
    s.crisis = { id: CW.uid(s, 'k'), cause: cause, name: names[key] || 'Uluslararası kriz', level: key === 'nato' ? 4 : key === 'base' || key === 'guarantee' ? 3 : 2, months: 0, log: [] };
    // V0.6: ABD'nin gizli kararlılığı ve KGB tahmini (istihbarat kalitesine göre hata payı)
    var u0 = s.us, k0 = s.crisis; k0.res = CW.clamp(0.4 + u0.hawk * 0.45 + (u0.approval < 0.45 ? 0.08 : 0) - u0.weariness * 0.2 + (key === 'nato' ? 0.2 : key === 'direct' ? 0.12 : 0) + CW.gauss(s) * 0.08, 0.1, 0.95);
    k0.err = CW.round(0.32 - (s.intel.q || 0.3) * 0.25, 2); k0.est = CW.clamp(k0.res + CW.gauss(s) * k0.err, 0.05, 0.98);
    k0.stake = cause.split('_').slice(1).join('_');
    s.tension = Math.max(s.tension, 60 + s.crisis.level * 7);
    CW.hist(s, s.crisis.name + ' başladı.', 3, 'military');
    CW.news(s, 'Dünya nükleer savaşın eşiğinde mi? ' + s.crisis.name, { su: 'SSCB barışı savunuyor; saldırgan çevrelerin provokasyonlarına boyun eğmeyecek.', west: 'Kremlin\'in pervasız adımı dünyayı uçurumun kenarına getirdi.', nam: 'Bağlantısız ülkeler iki süper gücü itidale çağırıyor.' }, 3, 'military');
    CW.Events.queue(s, 'crisis_turn');
  };
  Mi.crisisMonth = function (s) {
    var k = s.crisis; k.months++;
    var u = s.us;
    // ABD'nin bu ayki tavrı
    if (k.res === undefined) { k.res = CW.clamp(0.45 + u.hawk * 0.4 + (CW.Nuke ? CW.Nuke.resolveAdj(s) : 0), 0.05, 0.95); k.err = 0.2; k.est = k.res; }
    var resolve = k.res - (s.flags.hotline ? 0.1 : 0);
    if (CW.rng(s) < (0.25 * (1 - k.res) + 0.05) * (1 - CW.TUNE.prot.stand * (s.prot || 0) + 0.5 * CW.Influence.shield(s)) && k.level > 1) { k.level--; k.log.push(CW.dateStr(s.t) + ': Washington geri adım attı'); }
    else if (CW.rng(s) < resolve * 0.3 && k.level < 4) { k.level++; k.log.push(CW.dateStr(s.t) + ': Washington alarm düzeyini yükseltti'); }
    // V0.6: ABD'nin kendi teklifi (Kennedy mektubu gibi)
    if (!k.usOffer && k.level >= 3 && CW.chance(s, 0.35)) { k.usOffer = Mi.usOfferFor(s, k); k.log.push(CW.dateStr(s.t) + ': Washington bir uzlaşma teklifi iletti'); }
    // V0.6: alarm düzeyi yüksekken kaza riski — seviye 4'te olay, 5'te kazara nükleer savaş ihtimali
    var acc = Mi.accidentRisk(k);
    if (acc && CW.chance(s, acc)) {
      if (k.level >= 5) return Mi.nuclearWar(s, 'accident');
      k.level++; k.yeni = 'Kaza oldu'; k.log.push(CW.dateStr(s.t) + ': kaza — bir denizaltı/uçak olayı alarmı tırmandırdı');
    }
    // Uzayan kriz ABD kamuoyunda kararlılığı aşındırır
    if (k.months > 3) k.res = Math.max(0.1, k.res - 0.02);
    // V0.11.3: gerilim yüksekken savunması zayıf tarafın karşısında Washington krizi bedelsiz kapatmaz; ilk seferinde şartını ağırlaştırıp masaya koyar
    if (k.level <= 1 && k.months > 2) {
      var hold = CW.TUNE.prot.hold * (s.prot || 0);
      if (hold < 0.08 || !CW.chance(s, hold)) { Mi.endCrisis(s, 'calm'); return; }
      if (!k.press) { k.press = true; k.level = 2; k.usOffer = Mi.usOfferFor(s, k); k.usOffer.hard = s.prot >= CW.TUNE.prot.hard; if (k.usOffer.hard) k.usOffer.text = Mi.hardTxt(s, k, k.usOffer.text); k.log.push(CW.dateStr(s.t) + ': Washington savunmamızın zayıflığını görüyor, taviz almadan krizi kapatmıyor'); }
      else if (/^(backyard|base|union)_/.test(k.cause) && s.countries[k.stake] && CW.chance(s, CW.TUNE.prot.cave * s.prot)) { Mi.endCrisis(s, 'cave'); return; } // korumamıza güvenmeyen ortak baskıya dayanamaz
      else k.log.push(CW.dateStr(s.t) + ': Washington şartında direniyor; ' + (k.stake && s.countries[k.stake] ? CW.cname(s, k.stake) + ' baskıya ne kadar dayanacağını tartışıyor' : 'kriz sürüyor'));
    }
    Mi.crisisAsk(s);
  };
  // ---------- Süren tutum (V0.12) ----------
  // k.st: süren tutum ('hold' ya da 'hotline'), k.lv ve k.ofr: son cevaptan sonraki seviye ve ABD teklifi, k.askM: son dosyanın ayı, k.wait: tutum bu ayın cevabı olarak bekliyor.
  // Tutum, oyuncunun cevabıyla aynı anda uygulanır (sonraki ayın başında); böylece aynı tohum ve aynı cevaplar aynı sonucu verir.
  var STANCE = { hold: 'Tutumu koru', hotline: 'Doğrudan hattı kullan' }, offer = function (k) { return k.usOffer ? k.usOffer.deal + '|' + k.usOffer.text : ''; };
  // Dosyayı getiren yeni gelişme; yoksa null
  Mi.crisisNews = function (s, k) {
    if (CW.TUNE.krizDosya.her) return 'Aylık dosya'; if (!STANCE[k.st]) return 'Süren bir tutum yok'; if (k.yeni) return k.yeni;
    if (k.level > k.lv) return 'Kriz ' + k.level + '. seviyeye çıktı'; if (offer(k) !== k.ofr) return k.ofr ? 'ABD teklifini değiştirdi' : 'ABD bir teklif verdi';
    if (k.st === 'hotline' && !s.flags.hotline) return 'Doğrudan hat artık kullanılamıyor';
    return k.level >= 5 && k.months - k.askM >= CW.TUNE.krizDosya.bes ? 'Kriz ' + (k.months - k.askM) + ' aydır en üst seviyede' : null;
  };
  Mi.crisisAsk = function (s) {
    var k = s.crisis, why = Mi.crisisNews(s, k); delete k.wait;
    if (why) { k.neden = k.st || k.yeni ? why : null; delete k.yeni; k.askM = k.months; CW.Events.queue(s, 'crisis_turn'); return; }
    k.wait = 1; CW.Events.silent(s, 'crisis_turn');
  };
  // Verilen cevap: iki tutum sürer, öteki cevapların sonucu gelecek ay dosyayla gelir
  Mi.crisisSet = function (s, k, opt) { if (s.crisis !== k) return; if (STANCE[opt]) { k.st = opt; k.lv = k.level; k.ofr = offer(k); } else delete k.st; if (k.askM === undefined) k.askM = k.months; delete k.wait; };
  // Sonraki ayın başı: süren tutum uygulanır
  Mi.crisisRun = function (s) {
    var k = s.crisis; if (!k || !k.wait) return; delete k.wait; var r = Mi.crisisAct(s, k.st); if (s.crisis === k && k.st === 'hotline') k.log.push(CW.dateStr(s.t) + ': ' + r.msg.replace(/\.$/, ''));
  };
  Mi.stanceName = function (k) { return k && STANCE[k.st] || null; };
  // Oyuncu dosyayı istediği ay açar; o ayın cevabı süren tutumun yerine geçer
  Mi.crisisOpen = function (s) {
    var k = s.crisis, d = s.decisions.filter(function (x) { return x.ev === 'crisis_turn'; })[0]; if (!k) return CW.fail('Kriz yok'); if (d) return CW.ok('', { id: d.id });
    if (!k.wait) return CW.fail('Tutum bu ay uygulandı; dosya ay kapanınca yeniden açılabilir');
    delete k.wait; k.neden = null; k.askM = k.months; CW.Events.silent(s, 'crisis_turn', -1); CW.Events.queue(s, 'crisis_turn'); s.pauseReq = false; return CW.ok('', { id: s.decisions[s.decisions.length - 1].id });
  };
  // V0.6: kriz pazarlığı. Anlaşma paketleri, olasılıklar (KGB tahmininden), ABD teklifi, kaza riski.
  Mi.DEALS = {
    mutual: { name: 'Karşılıklı geri çekilme', desc: 'İki taraf da son hamlesini geri alır; üs krizinde ABD de yakın füzelerini sessizce çeker.', base: 0.25, w: 0.5 },
    guarantee: { name: 'Müttefikimize saldırmazlık güvencesi karşılığında geri çekilme', desc: 'Biz geri adım atarız; ABD dostumuza saldırmayacağını taahhüt eder.', base: 0.35, w: 0.4 },
    trade: { name: 'Ticaret ve teknoloji tavizleri karşılığında uzlaşma', desc: 'Geri adım atarız ama tahıl ve teknoloji ticaretinde kolaylık kazanırız; ABD\'de tartışma yaratır.', base: 0.3, w: 0.3 },
    face: { name: 'BM gözetiminde statüko (yüz kurtarma)', desc: 'Kimse açıkça geri adım atmış görünmez; kriz donar.', base: 0.4, w: 0.2 }
  };
  Mi.accidentRisk = function (k) { return k.level >= 5 ? 0.02 : k.level >= 4 ? 0.04 : 0; };
  // V0.10.1: Türkiye'de pazarlık konusu olacak ABD füzesi gerçekten var mı? Türkiye ABD ile aynı paktta ya da topraklarında ABD üssü olmalı,
  // füzeler konuşlandırılmış ve henüz çekilmemiş olmalı.
  Mi.usMissilesTUR = function (s) {
    var t = s.countries.TUR, y = CW.year(s.t), J = CW.TUNE.jupiter; if (!t || !t.alive || s.flags.usMissilesTurkeyOut !== undefined || CW.Diplomacy.neutral(t) || y < J.from) return false;
    return (t.bases || []).indexOf('USA') >= 0 || y <= J.to && CW.isMember(s, 'NATO', 'TUR') && CW.isMember(s, 'NATO', 'USA');
  };
  Mi.usOfferFor = function (s, k) {
    var key = k.cause.split('_')[0];
    if (key === 'base') return { deal: 'guarantee', text: 'Füzeler çekilirse ABD ' + CW.ek(CW.cname(s, k.stake), 'e') + ' saldırmayacağını taahhüt edecek' + (Mi.usMissilesTUR(s) ? '; Türkiye\'deki füzeler de birkaç ay içinde sessizce sökülecek.' : s.countries.TUR && (s.countries.TUR.bases || []).indexOf('USA') >= 0 ? '; Türkiye\'deki ABD üssü de boşaltılacak.' : '.') };
    if (key === 'union') return { deal: 'mutual', text: CW.cname(s, k.stake) + ' Birlikten ayrılıp yeniden uydu olsun; ABD de yeni bir üs açmasın.' };
    if (key === 'backyard') return { deal: 'mutual', text: CW.cname(s, k.stake) + ' ile askerî ittifak stratejik ortaklığa insin; ABD de bu ülkeye ambargo koymasın.' };
    if (key === 'nato' || key === 'direct') return { deal: 'mutual', text: 'Birlikler savaş öncesi hatlara çekilsin; ABD de alarm düzeyini düşürsün.' }; // savaşın sonucu seçenekte Mi.fate ile yazılır
    return { deal: 'face', text: 'Taraflar mevcut hatlarda kalsın, BM gözlemcileri yerleşsin.' };
  };
  // Ağır şart: ittifak krizinde ilişki ekonomik ortaklığa kadar iner; her krizde itibar kaybı büyür
  Mi.hardTxt = function (s, k, txt) { return k.cause.indexOf('backyard') === 0 ? CW.cname(s, k.stake) + ' ile askerî ittifak ekonomik ortaklığa insin; ABD bu ülkeye ambargo koymaz.' : txt.replace(/\.$/, '') + '; Moskova bunu açıkça duyursun (itibar kaybı).'; };
  // Doğrudan hattın sonuç verme olasılığı: her kullanımda ve savunma zayıfsa azalır
  Mi.hotOdds = function (s) { var k = s.crisis; return k ? CW.clamp(1 - 0.25 * (k.hot || 0) - CW.TUNE.prot.line * (s.prot || 0), 0.15, 1) : 0; };
  // p: gerçek olasılık (gizli kararlılık k.res ile), shown: oyuncuya gösterilen (KGB tahmini k.est ile)
  Mi.crisisOdds = function (s, opt, real) {
    var k = s.crisis; if (!k) return { p: 0 };
    var r = real ? k.res : k.est, u = s.us, hot = s.flags.hotline ? 0.1 : 0, back = k.back ? 0.15 : 0, det = u.posture === 'detente' ? 0.1 : 0, trust = (s.rel.USA.SU.trust + 50) / 500;
    var p = 0;
    if (opt.indexOf('deal_') === 0) { var D = Mi.DEALS[opt.slice(5)]; p = D.base + (1 - r) * D.w + hot + back + det + trust - (k.level >= 4 ? 0.05 : 0); }
    else if (opt === 'negotiate') p = 0.35 + det * 2.5 - u.hawk * 0.25 + hot * 1.5 + trust;
    else if (opt === 'escalate') p = (1 - r) * 0.35 * CW.clamp(CW.Influence.milRatio(s), 0.5, 1.3) * (CW.Nuke ? CW.Nuke.escMult(s) : 1);
    else if (opt === 'un') p = 0.3 + (s.culture.soft || 0) / 250 + (1 - r) * 0.15;
    if (p > 0) p += CW.TUNE.prot.strong * CW.Influence.shield(s) - CW.TUNE.prot.crisis * (s.prot || 0); // V0.11.2: gerilim yüksekken zayıf savunma masadaki eli zayıflatır
    if (CW.Statesmanship && (opt === 'un' || opt === 'negotiate' || opt.indexOf('deal_') === 0)) {
      var votes = CW.Statesmanship.support(s, 'SU', 'crisis') - CW.Statesmanship.support(s, 'USA', 'crisis');
      if (opt === 'un') votes += (CW.Mach ? CW.Mach.votes(s) : 0) + CW.Statesmanship.support(s, 'SU', 'un') - CW.Statesmanship.support(s, 'USA', 'un');
      p += CW.clamp(votes * CW.TUNE.geo.supportStep, -CW.TUNE.geo.supportCap, CW.TUNE.geo.supportCap);
    }
    return { p: CW.clamp(p, 0.02, 0.95) };
  };
  // Doğrudan bizim savaşımızda ABD'nin güvence vereceği bir müttefik yoktur
  Mi.dealWhy = function (s, k, pk) { var F = pk === 'guarantee' && WARC.test(k.cause) ? Mi.fate(s, k, pk) : null; return F && F.dir ? 'Bu savaşta ABD\'nin güvence vereceği bir müttefikimiz yok' : null; };
  Mi.applyDeal = function (s, k, pk, fromUS) {
    var how = 'deal', war = Mi.crisisWar(s, k), tur = k.cause.indexOf('base') === 0 && Mi.usMissilesTUR(s);
    if (CW.Statesmanship && CW.Statesmanship.crisisTerms) CW.Statesmanship.crisisTerms(s, k, pk, fromUS);
    if (pk === 'mutual') { if (tur) s.flags.usMissilesTurkeyOut = s.t; s.culture.prestige += 1; }
    if (pk === 'guarantee') { var gid = Mi.friend(s, k); if (gid && s.countries[gid]) { var C = s.countries[gid]; C.flags = C.flags || {}; C.flags.usGuarantee = s.t; C.usBacked = 0; } s.culture.prestige -= fromUS ? 0 : 1; if (tur && fromUS) s.flags.usMissilesTurkeyOut = s.t; }
    if (pk === 'trade') { s.culture.prestige -= 2; s.us.cocomPlus = false; s.flags.crisisTrade = s.t; s.us.approval -= 0.02; }
    if (pk === 'face') { s.culture.soft += 2; }
    Mi.endCrisis(s, how, pk === 'face', pk); dealt(s, war); CW.remember(s, 'USA', 'SU', 'treaty', 8, 'Krizin müzakereyle çözümü');
    CW.Politics.factionShock(s, pk === 'trade' ? { techno: 3, mil: -4, hard: -3 } : { reform: 2, mil: -2 });
  };
  // Güvence verilen ülke: savaş krizinde yanında olduğumuz taraf, ötekilerde krizin konusu
  Mi.friend = function (s, k) { var w = Mi.crisisWar(s, k); return w && WARC.test(k.cause) ? (Mi.side(w, 'SU') ? null : (w.suSide > 0 ? w.a : w.b)[0]) : k.stake; };
  // Bakanların kriz tavsiyesi (hizip ve kurumdan)
  Mi.crisisAdvice = function (s) {
    var k = s.crisis; if (!k) return [];
    var out = [], pick = function (inst) { var I = s.inst[inst], h = I && s.chars[I.head]; return h; };
    var df = pick('defense'), fo = pick('foreign'), sec = pick('security');
    if (df) out.push({ who: df.name, inst: 'Savunma', txt: (df.faction === 'mil' || df.faction === 'hard') && k.level < 5 ? 'Tutumu koruyalım; geri adım ordunun onurunu zedeler.' : 'Kuvvetler hazır ama tırmanma artık kontrolden çıkabilir.' });
    if (fo) out.push({ who: fo.name, inst: 'Dışişleri', txt: k.back ? 'Gizli kanal açık; şimdi somut bir anlaşma önerelim.' : 'Önce gizli bir kanal açalım, sonra pazarlık edelim.' });
    if (sec) out.push({ who: sec.name, inst: 'KGB', txt: 'Washington\'ın kararlılığı tahminen %' + CW.fmt(k.est * 100) + ' (hata payı ±' + CW.fmt(k.err * 100) + ').' });
    return out;
  };
  Mi.crisisAct = function (s, opt) { var k = s.crisis, r = Mi.crisisDo(s, opt); if (k && r && r.ok) Mi.crisisSet(s, k, opt); return r; };
  Mi.crisisDo = function (s, opt) {
    var k = s.crisis; if (!k) return CW.fail('Kriz yok');
    var u = s.us;
    switch (opt) {
      case 'deescalate':
        Mi.endCrisis(s, 'su_backdown'); s.culture.prestige -= 4; CW.Politics.factionShock(s, { mil: -8, hard: -5, reform: 3 }); return CW.ok('Geri adım atıldı; kriz sona erdi. Ordu ve sertlik yanlıları hoşnutsuz.');
      case 'negotiate':
        if (CW.chance(s, Mi.crisisOdds(s, 'negotiate', true).p)) { var nw = Mi.crisisWar(s, k); Mi.endCrisis(s, 'deal'); dealt(s, nw); CW.remember(s, 'USA', 'SU', 'treaty', 8, 'Krizin müzakereyle çözümü'); if (k.cause.indexOf('base') === 0 && Mi.usMissilesTUR(s)) { s.flags.usMissilesTurkeyOut = s.t; } return CW.ok('Gizli müzakereler sonuç verdi: karşılıklı tavizlerle kriz çözüldü.'); }
        k.level = Math.max(1, k.level - (CW.rng(s) < 0.5 ? 1 : 0)); return CW.ok('Müzakereler sürüyor; henüz sonuç yok.');
      case 'hold': return CW.ok('Tutum korunuyor.');
      case 'escalate':
        if (k.level >= 5) return Mi.nuclearWar(s, 'escalation');
        k.level++; s.tension = Math.min(100, s.tension + 8);
        if (CW.chance(s, Mi.crisisOdds(s, 'escalate', true).p)) { Mi.endCrisis(s, 'us_backdown'); s.culture.prestige += 6; CW.Politics.factionShock(s, { mil: 6, hard: 4 }); u.approval -= 0.06; return CW.ok('Washington geri adım attı! Kriz Moskova lehine sona erdi.'); }
        return CW.ok('Kuvvetler alarm durumunda. Kriz seviyesi: ' + Mi.CRISIS_LVL[k.level]);
      case 'hotline':
        if (!s.flags.hotline) return CW.fail('Kremlin–Beyaz Saray doğrudan hattı yok');
        var ho = Mi.hotOdds(s); k.hot = (k.hot || 0) + 1; if (ho < 1 && !CW.chance(s, ho)) return CW.ok('Doğrudan hatta görüşüldü; Washington geri adım atmadı.');
        k.level = Math.max(1, k.level - 1); return CW.ok('Doğrudan hat üzerinden yatıştırıcı görüşme yapıldı.');
      case 'strike': return Mi.nuclearWar(s, 'first_strike');
      case 'backchannel':
        if (k.back) return CW.fail('Gizli kanal zaten açık');
        k.back = true; k.err = 0.05; k.est = CW.clamp(k.res + CW.gauss(s) * 0.05, 0.05, 0.98);
        return CW.ok('Gizli kanal açıldı (büyükelçilik dışından bir aracı). KGB artık Washington\'ın kararlılığını çok daha iyi biliyor: yaklaşık %' + CW.fmt(k.est * 100) + '. Anlaşma önerilerinin şansı arttı.');
      case 'un':
        if (k.un) return CW.fail('Konu zaten BM\'de');
        k.un = true;
        if (CW.chance(s, Mi.crisisOdds(s, 'un', true).p)) { k.level = Math.max(1, k.level - 1); s.culture.soft += 3; Object.values(s.countries).forEach(function (c) { if (c.alive && CW.isMember(s, 'NAM', c.id)) CW.remember(s, c.id, 'SU', 'treaty', 3, 'Krizin BM\'ye taşınması'); }); return CW.ok('BM Genel Kurulu itidal çağrısı yaptı; Bağlantısızlar bizim önerimizi destekledi. Kriz bir basamak geriledi.'); }
        s.culture.prestige -= 2; return CW.ok('BM\'de Batı çoğunluğu önerimizi reddetti; prestij kaybı.');
      case 'deal_mutual': case 'deal_guarantee': case 'deal_trade': case 'deal_face':
        var pk = opt.slice(5); if (k.tried && k.tried[pk]) return CW.fail('Bu öneri zaten reddedildi'); var dw = Mi.dealWhy(s, k, pk); if (dw) return CW.fail(dw);
        if (CW.chance(s, Mi.crisisOdds(s, opt, true).p)) { Mi.applyDeal(s, k, pk); return CW.ok('Washington öneriyi kabul etti: ' + Mi.DEALS[pk].name + '.'); }
        k.tried = k.tried || {}; k.tried[pk] = true; k.res = Math.min(0.95, k.res + 0.03); return CW.ok('Washington öneriyi reddetti. Bir sonraki adımda daha az esnek olabilirler.');
      case 'accept_us':
        if (!k.usOffer) return CW.fail('ABD teklifi yok');
        if (k.usOffer.hard) { k.hard = true; s.culture.prestige -= 3; }
        Mi.applyDeal(s, k, k.usOffer.deal, true); return CW.ok('ABD\'nin teklifi kabul edildi: ' + k.usOffer.text);
    }
    return CW.fail('Geçersiz');
  };
  // Oyuncunun bildiği Sovyet anlaşmaları üzerinden gerçek tavizi gösterir; RNG ve durum değişmez.
  Mi.crisisConcession = function (s, k) {
    if (k && String(k.cause || '').indexOf('union_') === 0) return CW.cname(s, k.stake) + ' Birlikten ayrılıp yeniden uydu olacak.';
    if (k && String(k.cause || '').indexOf('backyard_') === 0) return CW.cname(s, k.stake) + ' ile askerî ittifak stratejik ortaklığa inecek.';
    if (!k || String(k.cause || '').indexOf('base_') !== 0) return '';
    var host = k.stake || k.cause.slice(5), names = s.treaties.filter(function (t) { return t.status === 'active' && t.clauses.some(function (c) { return c.type === 'base' && c.from === host && c.to === 'SU' && !c.broken; }); }).map(function (t) { return t.name; });
    var c = s.countries[host];
    if (!names.length && (!c || (c.bases || []).indexOf('SU') < 0)) return 'Bu krizde geri çekilecek etkin Sovyet üs hakkı kalmadı.';
    return CW.cname(s, host) + ' ülkesindeki Sovyet üs hakkı sonlandırılacak' + (names.length ? ' (anlaşmalar: ' + names.join('; ') + ')' : '') + '. Diğer anlaşma maddeleri korunacak.';
  };
  Mi.endCrisis = function (s, how, keepStatusQuo, pk) {
    var k = s.crisis; if (!k) return;
    Mi.settle(s, k, how === 'deal' ? pk || (keepStatusQuo ? 'face' : 'mutual') : how); // V0.12: krize yol açan savaş
    // Üs krizinde geri çekilme sözü yalnız gerilimi değil, krize konu olan üs hakkını da değiştirir.
    if (String(k.cause || '').indexOf('base_') === 0 && (how === 'su_backdown' || how === 'cave' || (how === 'deal' && !keepStatusQuo))) {
      var target = k.stake || k.cause.slice(5), host = s.countries[target], had = host && (host.bases || []).indexOf('SU') >= 0, changed = false, Dp = CW.Diplomacy;
      s.treaties.forEach(function (t) { if (t.status !== 'active') return; var affected = false; t.clauses.forEach(function (c) {
        if (c.type === 'base' && c.from === target && c.to === 'SU' && !c.broken) { affected = true; changed = true; c.broken = true; c.live = false; Dp.closeRight(s, c); }
      }); if (affected && t.clauses.every(function (c) { return c.broken; })) Dp.endTreaty(s, t, 'cancelled'); });
      if (host) host.bases = (host.bases || []).filter(function (b) { return b !== 'SU'; });
      if (had || changed) CW.hist(s, CW.cname(s, target) + ' üzerindeki Sovyet üs hakkı kriz uzlaşmasıyla kaldırıldı.', 2, 'military');
    }
    // Uzak ülkenin katılımı: geri çekilme ülkeyi yeniden uydu yapar, statüko ya da Washington'ın geri adımı katılımı korur
    if (String(k.cause || '').indexOf('union_') === 0 && (how === 'su_backdown' || how === 'cave' || how === 'deal' && !keepStatusQuo)) {
      var ur = s.reps[k.stake]; if (ur && ur.status === 'member') { CW.Events.secede(s, k.stake, 'kriz uzlaşması'); var uc = s.countries[k.stake]; if (uc && uc.alive) { uc.gov = 'communist'; uc.eco = 0.8; uc.left = 0.4; uc.leader = 'Halk Cumhuriyeti hükümeti'; uc.suStatus = 'satellite'; uc.flags.stSince = s.t; s.flags.secessions = Math.max(0, (s.flags.secessions || 0) - 1); s.rel[k.stake].SU.trust = Math.max(s.rel[k.stake].SU.trust, 40); s.rel[k.stake].SU.threat = 10; } }
    }
    // Batı Yarımküre krizi: geri çekilme ittifakı stratejik ortaklığa indirir; statüko ya da Washington'ın geri adımı ittifakı korur ama ambargo gelir
    if (String(k.cause || '').indexOf('backyard_') === 0) {
      var Y = s.countries[k.stake], back = how === 'su_backdown' || how === 'cave' || how === 'deal' && !keepStatusQuo;
      if (Y && Y.alive && back && (Y.suStatus === 'ally' || Y.suStatus === 'dependent')) { CW.Needs.drop(s, Y, k.hard ? 'econ' : 'strategic', how === 'cave' ? 'krizde korumamıza güvenmedi, ABD baskısına dayanamadı' : 'Washington ile kriz uzlaşması'); CW.remember(s, k.stake, 'SU', 'abandon', -8, 'Moskova krizde ittifaktan geri adım attı'); }
      else if (Y && !back) CW.Diplomacy.yardEmbargo(s, k.stake);
    }
    s.crisis = null;
    CW.tens(s, -15);
    var txt = { calm: 'kendiliğinden yatıştı', cave: 'ortağımızın Amerikan baskısına dayanamamasıyla sona erdi', su_backdown: 'Moskova\'nın geri adımıyla sona erdi', us_backdown: 'Washington\'ın geri adımıyla sona erdi', deal: 'karşılıklı tavizlerle çözüldü' }[how];
    CW.hist(s, k.name + ' ' + txt + '.', 3, 'military');
    CW.news(s, k.name + ' ' + txt, null, 3);
    if (!s.flags.hotline && (how === 'deal' || how === 'calm' || how === 'su_backdown')) CW.Events.queue(s, 'hotline_offer');
  };
  Mi.nuclearWar = function (s, why) {
    s.phase = 'over'; s.crisis = null;
    s.over = { type: 'nuclear', t: s.t, why: why, title: 'Nükleer felaket',
      text: 'Belki Amerika\'ya yenilmediniz. Belki kapitalizm karşısında diz çökmediniz. Fakat insanlığı ve uğruna mücadele ettiğiniz onuru kaybettiniz. Artık hangi bayrağın dalgalandığının bir önemi yok.' };
    CW.hist(s, 'Nükleer savaş başladı. Kuzey yarımkürenin büyük şehirleri yok oldu.', 5, 'military');
    return { ok: true, msg: 'Nükleer savaş.', over: true };
  };
})();
