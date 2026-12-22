// V0.10 Aşama 3: Prezidyum'da karakter hafızası, ittifaklar ve veliaht yarışı (CW.Alliance).
//  Hafıza (c.mem): üyeler liderin büyük kararlarını ve kendilerine yapılanı adıyla hatırlar; etkisi yıllar içinde söner,
//   sadakate "Hafıza" kalemi olarak girer (Politics.charLoyalty).
//  İttifak (s.palli.list): ortak hizip, ortak kırgınlık ya da yakın görüşle kurulur; önder etrafında 1–3 müttefik. Savaş oylamasında
//   önderin yönüne çekilir, meydan okumada ve halefiyette önderi destekler; biri uzaklaştırılırsa ötekiler küser.
//  İhanet: lidere bağlılığı yükselen müttefik saf değiştirir; iki kişi on yıl yeniden ittifak kurmaz.
//  Veliaht yarışı: uzun süren ya da yaşlanan liderlikte, lider güçlüyken de başlar; nedeni dosyada yazılır.
// Rastgelelik kullanmaz. Katsayılar CW.TUNE.alli.
(function () {
  'use strict';
  var L = CW.Alliance = {};
  var T = function () { return CW.TUNE.alli; };
  var pk = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };
  var st = function (s) { if (!s.palli || !Array.isArray(s.palli.list)) s.palli = { list: [], bet: {} }; if (!s.palli.bet) s.palli.bet = {}; return s.palli; };
  var NONE = { list: [], bet: {} }, rd = function (s) { return s.palli && s.palli.list ? s.palli : NONE; }; // okuma: durumu değiştirmez
  var members = function (s) { return CW.Ambition.members(s); };
  var names = function (s, ids) { return ids.map(function (i) { return s.chars[i].name; }).join(ids.length > 2 ? ', ' : ' ve '); };
  L.names = names;

  // ---------- Hafıza ----------
  // Büyük kararların hizip ve kişi eğilimine göre izi (KALİBRASYON)
  L.EVENTS = {
    milCut: { t: 'savunma kesintisi', f: { mil: -6, hard: -3, sec: -2, techno: 2, reform: 2 } },
    westOpen: { t: 'Batı\'ya açılım', f: { hard: -5, sec: -2, reform: 3, techno: 2 } },
    satCrush: { t: 'müttefik ülkede güç kullanılması', f: { reform: -4, hard: 3, mil: 2 } },
    abandon: { t: 'bir müttefikin yalnız bırakılması', f: { mil: -3, hard: -3 } },
    destalin: { t: 'Stalin\'in mirasının eleştirilmesi', f: { hard: -6, sec: -2, reform: 4 } }
  };
  L.recall = function (s, c, k, v, txt) {
    if (!c || c.alive === false || !v) return;
    c.mem = (c.mem || []).filter(function (m) { return m.k !== k; }); c.mem.push({ t: s.t, k: k, v: v, txt: txt }); if (c.mem.length > 5) c.mem.shift();
  };
  var weight = function (s, m) { return m.v * Math.pow(0.5, (s.t - m.t) / T().half); };
  L.mood = function (s, c) { return c.mem ? CW.clamp(CW.sum(c.mem, function (m) { return weight(s, m); }), -T().memMax, T().memMax * 0.6) : 0; };
  L.event = function (s, k) { var E = L.EVENTS[k]; if (E && s.presidium) members(s).forEach(function (c) { L.recall(s, c, k, E.f[c.faction] || 0, E.t); }); };
  // Kararı kim nasıl karşılar: "Jukov ve iki müttefiki karşı çıkacak"
  L.stance = function (s, k) {
    var E = L.EVENTS[k]; if (!E) return null;
    var against = members(s).filter(function (c) { return (E.f[c.faction] || 0) <= -3; }), forr = members(s).filter(function (c) { return (E.f[c.faction] || 0) >= 3; });
    return { against: L.group(s, against), forr: L.group(s, forr), n: against.length };
  };
  L.group = function (s, arr) {
    if (!arr.length) return '';
    var ids = arr.map(function (c) { return c.id; }), P = rd(s).list.filter(function (p) { return ids.indexOf(p.lead) >= 0; })[0];
    if (P) { var al = P.m.filter(function (i) { return ids.indexOf(i) >= 0; }), rest = ids.filter(function (i) { return i !== P.lead && P.m.indexOf(i) < 0; }); if (al.length) return s.chars[P.lead].name + ' ve ' + (al.length === 1 ? 'müttefiki ' + s.chars[al[0]].name : al.length + ' müttefiki') + (rest.length ? ', ayrıca ' + names(s, rest.slice(0, 2)) : ''); }
    return names(s, ids.slice(0, 3)) + (ids.length > 3 ? ' ve ' + (ids.length - 3) + ' üye daha' : '');
  };

  // ---------- İttifaklar ----------
  L.of = function (s, id) { return rd(s).list.filter(function (p) { return p.lead === id || p.m.indexOf(id) >= 0; })[0] || null; };
  L.allies = function (s, id) { var p = L.of(s, id); return p ? [p.lead].concat(p.m).filter(function (x) { return x !== id; }) : []; };
  L.following = function (s, id) { var p = L.of(s, id); return p && p.lead === id ? p.m.length : 0; };
  L.affinity = function (s, a, b) {
    var why = [], v = 0, add = function (t, x) { v += x; if (x > 0) why.push([t, x]); }, bt = st(s).bet[pk(a.id, b.id)];
    if (a.faction === b.faction) add('aynı hizip: ' + CW.DATA.factions[a.faction].name, 3);
    add('yakın görüşler', 2 * (1 - Math.min(1, Math.abs(a.reform - b.reform))));
    (a.mem || []).forEach(function (m) { if (m.v < 0 && (b.mem || []).some(function (n) { return n.k === m.k && n.v < 0; }) && weight(s, m) < -1) add('ortak kırgınlık: ' + m.txt, 2.5); });
    if ((a.grudge || 0) < -5 && (b.grudge || 0) < -5) add('ikisi de lidere kırgın', 1.5);
    var ga = a.goal || {}, gb = b.goal || {};
    if (ga.k === 'rival' && gb.k === 'rival' && ga.tgt === gb.tgt) add('ortak rakip', 3);
    if (ga.k === 'throne' && gb.k === 'throne') v -= 6;
    if (ga.k === 'rival' && ga.tgt === b.id || gb.k === 'rival' && gb.tgt === a.id) v -= 8;
    if (bt !== undefined && s.t - bt < 120) v -= 8;
    why.sort(function (x, y) { return y[1] - x[1]; });
    return { v: v, why: why.length ? why[0][0] : '' };
  };
  L.rebuild = function (s) {
    var P = st(s), M = members(s), by = {}, used = {}, old = P.list, out = []; M.forEach(function (c) { by[c.id] = c; });
    Object.keys(P.bet).forEach(function (k) { if (s.t - P.bet[k] >= 120) delete P.bet[k]; });
    // İhanet: liderlik peşindeki önderin müttefiki lidere bağlanırsa saf değiştirir
    old.forEach(function (p) {
      var a = by[p.lead]; if (!a || !a.goal || a.goal.k !== 'throne') return;
      p.m.slice().forEach(function (id) { var c = by[id]; if (!c || c.loyal < T().turnAt || s.t - p.since < 6) return; P.bet[pk(a.id, id)] = s.t; p.m.splice(p.m.indexOf(id), 1); L.recall(s, a, 'bet', -2, c.name + ' saf değiştirdi'); CW.hist(s, c.name + ', ' + a.name + ' ile ittifakını bozup lidere yaklaştı.', 1, 'politics'); });
    });
    var rank = function (c) { return (c.goal && c.goal.k === 'throne' ? 2 : 0) + c.amb + (c.office ? 0.2 : 0) + (old.some(function (p) { return p.lead === c.id; }) ? 0.5 : 0); };
    M.slice().sort(function (a, b) { return rank(b) - rank(a) || (a.id < b.id ? -1 : 1); }).forEach(function (a) {
      if (used[a.id] || out.length >= 3 || a.amb < T().leadAmb) return;
      var prev = old.filter(function (p) { return p.lead === a.id; })[0];
      var al = M.filter(function (b) { return b.id !== a.id && !used[b.id]; }).map(function (b) { var f = L.affinity(s, a, b); return { id: b.id, v: f.v + (prev && prev.m.indexOf(b.id) >= 0 ? T().stick : 0), why: f.why }; }).filter(function (x) { return x.v >= T().join; }).sort(function (x, y) { return y.v - x.v || (x.id < y.id ? -1 : 1); }).slice(0, 3);
      if (!al.length) return;
      used[a.id] = 1; al.forEach(function (x) { used[x.id] = 1; });
      out.push({ lead: a.id, m: al.map(function (x) { return x.id; }), why: al[0].why, since: prev ? prev.since : s.t });
      if (!prev) { P.n = (P.n || 0) + 1; CW.hist(s, 'Prezidyum\'da ittifak: ' + a.name + ' ile ' + names(s, al.map(function (x) { return x.id; })) + ' (' + al[0].why + ').', 1, 'politics'); }
    });
    P.list = out;
  };
  // Bir üyeye yapılan, müttefiklerine de yapılmış sayılır
  L.onRemoved = function (s, c, how) { if (!c) return; L.allies(s, c.id).forEach(function (id) { L.recall(s, s.chars[id], 'al_' + c.id, how === 'arrest' ? -9 : how === 'office' ? -4 : -6, 'müttefiki ' + c.name + (how === 'arrest' ? ' tutuklandı' : how === 'office' ? ' makamından alındı' : ' uzaklaştırıldı')); }); L.recall(s, c, 'self', -4, 'görevden alınması'); };
  L.onRaised = function (s, c) { if (!c) return; L.recall(s, c, 'self', 4, 'göreve getirilmesi'); L.allies(s, c.id).forEach(function (id) { L.recall(s, s.chars[id], 'al_' + c.id, 2, 'müttefiki ' + c.name + ' yükseltildi'); }); };
  // Yeni lider önceki liderin hesabını yalnızca kısmen devralır; veliahtlık sona erer
  L.newLeader = function (s, c) { Object.values(s.chars).forEach(function (x) { delete x.heir; if (x.mem) x.mem.forEach(function (m) { m.v = CW.round(m.v * 0.4, 2); }); }); delete c.mem; delete s.flags.heirAt; };
  L.removeNote = function (s, id) { var a = L.allies(s, id); return a.length ? names(s, a) + ' bunu unutmaz (sadakat −6)' : ''; };
  // Savaş oylaması: müttefikler önderin yönüne çekilir
  L.votes = function (s, votes) {
    var by = {}; votes.forEach(function (v) { by[v.id] = v.score; });
    votes.forEach(function (v) { var p = L.of(s, v.id); if (!p || p.lead === v.id || by[p.lead] === undefined) return; var d = CW.clamp(by[p.lead] * 0.4, -T().voteMax, T().voteMax); if (Math.abs(d) < 1) return; v.score += d; v.why.push(['İttifak: ' + s.chars[p.lead].name + ' ile birlikte', d]); v.vote = v.score >= 5 ? 'yes' : v.score <= -5 ? 'no' : 'undecided'; });
    return votes;
  };

  // ---------- Aylık adım ----------
  L.month = function (s) {
    if (!CW.Ambition) return;
    if (s.flags.destalin && !s.flags.alDest) { s.flags.alDest = 1; if (s.t > 0) L.event(s, 'destalin'); }
    var P = st(s), gone = P.list.some(function (p) { return s.presidium.indexOf(p.lead) < 0 || p.lead === s.leaderId || p.m.some(function (i) { return s.presidium.indexOf(i) < 0 || i === s.leaderId; }); });
    if (gone || s.t % 3 === 0) L.rebuild(s);
    var R = L.race(s); if (R) { s.flags.heirAt = s.t; CW.Events.fire(s, 'heir_race', R); }
  };
  L.race = function (s) {
    var ld = CW.leader(s); if (!ld || ld.alive === false || s.t % 3 !== 1 || (s.flags.heirAt && s.t - s.flags.heirAt < T().raceGap)) return null;
    var term = s.leaders[s.leaders.length - 1], ten = s.t - term.from, age = CW.age(s, ld); if (term.to !== null || ten < 36 || !(ten >= T().raceTenure || age >= T().raceAge)) return null;
    var C = CW.Politics.successionCandidates(s); if (C.length < 2 || C[0].score - C[1].score > T().raceClose || s.decisions.some(function (d) { return d.ev === 'succession' || d.ev === 'heir_race'; })) return null;
    return { a: C[0].c.id, b: C[1].c.id, age: age, ten: Math.floor(ten / 12), strong: s.power >= 60 ? 1 : 0 };
  };
  var ok2 = function (s, x) { var ok = function (i) { var c = s.chars[i]; return c && c.alive && !c.retired && !c.arrested && s.presidium.indexOf(i) >= 0 && i !== s.leaderId; }; return ok(x.a) && ok(x.b) ? null : 'Adaylardan biri artık Prezidyum\'da değil'; };
  var lift = function (s, c, v) { if (c.goal) c.goal.boost = (c.goal.boost || 0) + v; };
  var pick = function (s, x, w, l) {
    if (ok2(s, x)) return; var a = s.chars[x[w]], b = s.chars[x[l]], m = {}; Object.values(s.chars).forEach(function (c) { if (c.heir) delete c.heir; });
    a.heir = s.t + 1; lift(s, a, T().heirBoost); L.recall(s, a, 'heir', 5, 'veliaht gösterilmesi'); L.recall(s, b, 'heir', -6, 'veliaht yarışında geçilmesi'); L.allies(s, b.id).forEach(function (i) { if (i !== a.id) L.recall(s, s.chars[i], 'heir', -3, b.name + '\'in veliaht yarışında geçilmesi'); });
    if (a.faction !== b.faction) { m[a.faction] = 4; m[b.faction] = -4; CW.Politics.factionShock(s, m); } CW.hist(s, a.name + ' veliaht olarak öne çıkarıldı.', 2, 'politics');
  };
  var nm = function (s, i) { return s.chars[i] ? s.chars[i].name : 'aday'; };
  CW.Events.DEFS.heir_race = {
    id: 'heir_race', title: 'Veliaht yarışı', cat: 'politics', defIdx: 0,
    text: function (s, x) {
      var al = function (i) { var a = L.allies(s, i); return a.length ? ' (yanında ' + names(s, a) + ')' : ''; };
      return (x.strong ? 'Liderliğiniz güçlü; tam da bu yüzden kimse sizinle değil, sizden sonrası için yarışıyor. ' : 'Prezidyum sizden sonrasını konuşuyor. ') + 'Neden şimdi: ' + (x.age >= T().raceAge ? x.age + ' yaşındasınız' : x.ten + ' yıldır görevdesiniz') + ' ve iki adayın desteği birbirine yakın. ' + nm(s, x.a) + al(x.a) + ' ile ' + nm(s, x.b) + al(x.b) + ' şimdiden taraftar topluyor.';
    },
    opts: function (s, x) {
      return [
        { t: 'Kimseyi öne çıkarma, yarış sürsün', now: 'Liderlik gücü −1; ikisi de taraftar toplamayı sürdürür.', later: 'Liderliğiniz zayıflarsa liderliğe oynayan adayın desteği daha hızlı büyür.', eff: function (s2, x2) { s2.power = Math.max(0, s2.power - 1); if (!ok2(s2, x2)) { lift(s2, s2.chars[x2.a], 3); lift(s2, s2.chars[x2.b], 3); } } },
        { t: nm(s, x.a) + ' veliaht olsun', ok: ok2, now: nm(s, x.a) + ' memnun; ' + nm(s, x.b) + ' ve müttefikleri kırgın.', later: 'Halef seçiminde adaylığı güçlenir. Ama siz zayıflarsanız en hazır rakip de o olur.', eff: function (s2, x2) { pick(s2, x2, 'a', 'b'); } },
        { t: nm(s, x.b) + ' veliaht olsun', ok: ok2, now: nm(s, x.b) + ' memnun; ' + nm(s, x.a) + ' ve müttefikleri kırgın.', later: 'Halef seçiminde adaylığı güçlenir. Ama siz zayıflarsanız en hazır rakip de o olur.', eff: function (s2, x2) { pick(s2, x2, 'b', 'a'); } },
        { t: 'İkisini de uyar: halef konusu kapandı', ok: ok2, now: 'Liderlik gücü +3; ikisi de kırılır.', later: 'Ortak kırgınlık, iki rakibi aynı ittifakta buluşturabilir.', eff: function (s2, x2) { s2.power = Math.min(100, s2.power + 3); ['a', 'b'].forEach(function (k) { L.recall(s2, s2.chars[x2[k]], 'heirstop', -4, 'halef tartışmasının kapatılması'); }); } }
      ];
    }
  };
  L.succession = function (s, c) { return T().succ * L.following(s, c.id) + (c.heir ? T().heir : 0); };

  // ---------- Oyuncunun gördüğü ----------
  L.view = function (s) {
    var sec = s.chars[s.inst.security.head], eye = !!(sec && sec.loyal >= 55);
    return { list: rd(s).list.filter(function (p) { return eye || s.t - p.since >= 12; }).map(function (p) { return { lead: s.chars[p.lead], m: p.m.map(function (i) { return s.chars[i]; }), why: p.why, since: p.since }; }), hidden: !eye && rd(s).list.some(function (p) { return s.t - p.since < 12; }) };
  };
  L.memView = function (s, c) { return (c.mem || []).filter(function (m) { return Math.abs(weight(s, m)) >= 1; }).map(function (m) { return { txt: m.txt, v: CW.round(weight(s, m), 0), t: m.t }; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }); };
  // Karar seçeneğinin Prezidyum'daki karşılığı (yalnızca gerçekten uygulanan etkiler)
  L.OPT = { sat_crisis: { 2: 'satCrush', 3: 'satCrush' } };
  L.optLine = function (s, d, i) {
    if (d.ev === 'amb_challenge' && i > 0 || d.ev === 'amb_denounce' && i === 1) { var id = d.ev === 'amb_challenge' ? d.ctx.c : d.ctx.tgt; return s.chars[id] ? L.removeNote(s, id) : ''; }
    var k = L.OPT[d.ev] && L.OPT[d.ev][i], S = k ? L.stance(s, k) : null; if (!S) return '';
    return (S.against ? S.against + ' karşı çıkacak' : '') + (S.against && S.forr ? '; ' : '') + (S.forr ? S.forr + ' destekliyor' : '');
  };
})();
