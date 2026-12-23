// V0.9: Ülkeler arası ilişki motoru (tasarım §6).
// SSCB ve ABD ile ilişkiler s.rel içinde kalır; üçüncü ülke çiftleri burada tutulur: s.ties['A|B'].
// Kayıt: { tr:[A→B, B→A] güven, dep:[A'nın B'ye, B'nin A'ya] ekonomik bağımlılık, arm:[A'nın B'ye, B'nin A'ya] silah
// bağımlılığı, trade: ticaret yoğunluğu (simetrik), nb: komşu mu, h: güncelleme dilimi, z: uyku }
// Düşmanlık (simetrik) s.pairs'te kalır; tehdit algısı ve siyasi nüfuz türetilir. Üçüncü ülkelerin birbirine dair
// hafızası s.tmem'de tutulur (SSCB/ABD hafızasını taşırmasın diye ayrı liste).
// Güncelleme: aylık dilimler (çift başına 6 ayda bir, uykudaki 12 ayda bir); savaş, anlaşma, rejim değişikliği,
// kuruluş üyeliği ve toprak değişikliğinde ilgili çiftler aynı ay güncellenir (T.onEvent).
(function () {
  var T = CW.Ties = {};
  var BIG = { SU: 1, USA: 1 };
  var pk = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };
  T.key = pk;
  var real = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && !BIG[id] && !/^(INS|REB|MUJ)_/.test(id)); };
  T.real = real;
  T.init = function (s) { if (!s.ties || typeof s.ties !== 'object') s.ties = {}; if (!Array.isArray(s.tmem)) s.tmem = []; if (!s.tieGov) s.tieGov = {}; return s.ties; };
  T.get = function (s, a, b) { return T.init(s)[pk(a, b)] || null; };
  var side = function (a, b) { return a < b ? 0 : 1; }; // a'nın kayıttaki dizini
  // a'nın b'ye güveni (SSCB/ABD ile ilişkiler s.rel'den)
  T.trust = function (s, a, b) {
    if (BIG[b]) return s.rel[a] && s.rel[a][b] ? s.rel[a][b].trust : 0;
    if (BIG[a]) return s.rel[b] && s.rel[b][a] ? s.rel[b][a].trust : 0;
    var r = T.get(s, a, b); return r ? r.tr[side(a, b)] : 0;
  };
  T.dep = function (s, a, b) { var r = T.get(s, a, b); return r ? r.dep[side(a, b)] : 0; };
  T.armDep = function (s, a, b) { var r = T.get(s, a, b); return r ? r.arm[side(a, b)] : 0; };
  T.host = function (s, a, b) { return s.pairs[pk(a, b)] || 0; };

  // ---------- Bağlam (ay başına bir kez) ----------
  var SMALL_ORG = 25;
  var ctx = function (s) {
    var C = { mem: null, tr: {}, def: {}, org: {}, econ: {} }, snap = s.tmem.slice(), calls = 0;
    // V0.10: tek bir anlaşma birkaç çifti günceller; hafıza tablosu ancak çok çift sorulunca tümüyle kurulur
    C.memOf = function (x, y) {
      var i, m, k, t = 0;
      if (!C.mem && ++calls > 8) { C.mem = {}; for (i = 0; i < snap.length; i++) { m = snap[i]; k = m.a + '|' + m.b; C.mem[k] = (C.mem[k] || 0) + m.mag * CW.Memory.weight(s, m); } }
      if (C.mem) return C.mem[x + '|' + y] || 0;
      for (i = 0; i < snap.length; i++) { m = snap[i]; if (m.a === x && m.b === y) t += m.mag * CW.Memory.weight(s, m); } return t;
    };
    s.treaties.forEach(function (t) {
      if (t.status !== 'active' || t.parties.length < 2) return;
      for (var x = 0; x < t.parties.length; x++) for (var y = x + 1; y < t.parties.length; y++) {
        var k = pk(t.parties[x], t.parties[y]), o = C.tr[k] || (C.tr[k] = { trade: 0, aid: {}, arms: {}, sec: 0, n: 0 }); o.n++;
        t.clauses.forEach(function (c) {
          if (c.type === 'trade' || c.type === 'clearing') o.trade = Math.max(o.trade, c.lvl || 1);
          if ((c.type === 'aid' || c.type === 'credit') && c.to) o.aid[c.to] = (o.aid[c.to] || 0) + 1;
          if ((c.type === 'mil_aid' || (c.type === 'tech' && c.field === 'defense')) && c.to) o.arms[c.to] = (o.arms[c.to] || 0) + 1;
          if (c.type === 'security_guarantee' || c.type === 'alliance' || c.type === 'nonaggression') o.sec = 1;
        });
      }
    });
    Object.keys(s.orgs).forEach(function (k) {
      var o = s.orgs[k]; if (!o.active || o.members.length > SMALL_ORG) return;
      var econ = !!(o.ben.customs || o.ben.clearing || o.type === 'economic');
      o.members.forEach(function (m) { (C.org[m] = C.org[m] || []).push(k); if (o.ben.defense) (C.def[m] = C.def[m] || []).push(k); if (econ) (C.econ[m] = C.econ[m] || []).push(k); });
    });
    return C;
  };
  var shared = function (A, B) { if (!A || !B) return 0; var n = 0; for (var i = 0; i < A.length; i++) if (B.indexOf(A[i]) >= 0) n++; return n; };

  // ---------- Bir çiftin güncellenmesi ----------
  // full: başlangıçta hedefe doğrudan otur; aksi halde hedefe doğru kısmi yaklaşım
  T.update = function (s, r, k, C, full) {
    var ids = k.split('|'), a = ids[0], b = ids[1], A = s.countries[a], B = s.countries[b];
    if (!A || !B || !A.alive || !B.alive) return;
    var host = s.pairs[k] || 0, tr = C.tr[k] || { trade: 0, aid: {}, arms: {}, sec: 0 };
    var def = shared(C.def[a], C.def[b]), org = shared(C.org[a], C.org[b]), econ = shared(C.econ[a], C.econ[b]);
    var emb = (A.flags && A.flags['embargo_' + b]) || (B.flags && B.flags['embargo_' + a]);
    var tradeT = emb ? 0 : CW.clamp((r.nb ? 10 : 2) + econ * 20 + tr.trade * 12 + Math.min(15, Math.sqrt(Math.max(0, A.gdp) * Math.max(0, B.gdp)) / 10) * (r.nb ? 1 : 0.3) - host * 0.3, 0, 100);
    var w = full ? 1 : 0.3;
    r.trade = CW.round(r.trade + (tradeT - r.trade) * w, 1);
    var gA = Math.max(0.5, A.gdp), gB = Math.max(0.5, B.gdp);
    var depT = [CW.clamp(r.trade * gB / (gA + gB) * 0.8 + (tr.aid[a] || 0) * 10, 0, 100), CW.clamp(r.trade * gA / (gA + gB) * 0.8 + (tr.aid[b] || 0) * 10, 0, 100)];
    var armT = [(tr.arms[a] || 0) * 25, (tr.arms[b] || 0) * 25];
    for (var i = 0; i < 2; i++) {
      var X = i ? B : A, Y = i ? A : B, x = i ? b : a, y = i ? a : b;
      r.dep[i] = CW.round(r.dep[i] + (depT[i] - r.dep[i]) * w, 1);
      r.arm[i] = CW.round(Math.max(armT[i], r.arm[i] * (full ? 0 : 0.97)), 1);
      var threat = T.threatOf(s, X, Y, r.nb, host, def); r.th[i] = CW.round(threat);
      var sov = X.sov === undefined ? 0.5 : X.sov;
      var presence = Y.bases && Y.bases.indexOf(x) >= 0 ? 0 : (X.bases && X.bases.indexOf(y) >= 0 ? 1 : 0); // y'nin x'te üssü varsa
      var tT = C.memOf(x, y) * 0.5 + (1 - Math.abs((X.eco || 0) - (Y.eco || 0))) * 20 - 8 + Math.min(1, def) * 15 + Math.min(9, org * 3) + (tr.sec ? 8 : 0)
        + r.trade * 0.12 + r.dep[i] * 0.08 + r.arm[i] * 0.1 - host * 0.7 - threat * 0.25 - presence * Math.max(0, sov - 0.5) * 30;
      r.tr[i] = CW.round(CW.clamp(r.tr[i] + (CW.clamp(tT, -100, 100) - r.tr[i]) * (full ? 1 : 0.35), -100, 100), 1);
    }
    // Karşılıklı güven düşmanlığı yatıştırır
    if (!full && r.tr[0] > 35 && r.tr[1] > 35 && host > 0) s.pairs[k] = Math.max(0, host - 2);
    r.z = !r.nb && Math.abs(r.tr[0]) < 10 && Math.abs(r.tr[1]) < 10 && host < 10 && r.trade < 8 ? 1 : 0;
    if (r.t !== undefined) delete r.t;
  };
  // X'in Y'den algıladığı tehdit (0–100): düşmanlık, komşu ise askerî fark, ortak savunma ittifakı tehdidi azaltır
  T.threatOf = function (s, X, Y, nb, host, def) {
    var gap = nb ? Math.max(0, (Y.mil || 0) - (X.mil || 0)) / ((X.mil || 0) + 3) * 15 : 0;
    return CW.clamp(host * 0.6 + Math.min(40, gap) - (def ? 20 : 0), 0, 100);
  };
  T.threat = function (s, x, y) { var r = T.get(s, x, y), X = s.countries[x], Y = s.countries[y]; if (!X || !Y) return 0; var C = ctx0(s); return T.threatOf(s, X, Y, r ? r.nb : 0, T.host(s, x, y), shared(C.def[x], C.def[y])); };
  var _c = null; var ctx0 = function (s) { if (!_c || _c.s !== s || _c.t !== s.t) { _c = ctx(s); _c.s = s; _c.t = s.t; } return _c; };

  // ---------- Çift açma ----------
  T.ensure = function (s, a, b) {
    if (a === b || !real(s, a) || !real(s, b)) return null;
    var S = T.init(s), k = pk(a, b); if (S[k]) return S[k];
    var r = S[k] = { tr: [0, 0], dep: [0, 0], arm: [0, 0], th: [0, 0], trade: 0, nb: CW.neighbors(s, a).indexOf(b) >= 0 ? 1 : 0, h: CW.hashStr(k) % 12, z: 0 };
    T.update(s, r, k, ctx0(s), true);
    return r;
  };
  // Başlangıç çift kümesi: komşular, tarihsel rakipler, küçük kuruluşların ortak üyeleri, bölgesel büyük güçler ve bölgeleri
  T.seed = function (s) {
    T.init(s); _c = null;
    var ids = Object.keys(s.countries).filter(function (id) { return real(s, id); });
    ids.forEach(function (a) { CW.neighbors(s, a).forEach(function (b) { T.ensure(s, a, b); }); });
    Object.keys(s.pairs).forEach(function (k) { var p = k.split('|'); T.ensure(s, p[0], p[1]); });
    Object.keys(s.orgs).forEach(function (k) { var o = s.orgs[k]; if (!o.active || o.members.length > SMALL_ORG) return; for (var i = 0; i < o.members.length; i++) for (var j = i + 1; j < o.members.length; j++) T.ensure(s, o.members[i], o.members[j]); });
    ids.forEach(function (a) { var A = s.countries[a]; if (A.gdp < 60) return; ids.forEach(function (b) { if (b !== a && s.countries[b].region === A.region) T.ensure(s, a, b); }); });
    Object.keys(s.colonies).forEach(function (t) { var o = s.colonies[t].owner; s.countries[t] && T.ensure(s, t, o); });
  };

  T.newState = function (s, id) {
    var c = s.countries[id]; if (!real(s, id)) return;
    CW.neighbors(s, id).forEach(function (n) { T.ensure(s, id, n); });
    if (c.from) T.ensure(s, id, c.from);
    if (CW.Region) CW.Region.newState(s, id);
    Object.keys(s.countries).forEach(function (o) { var O = s.countries[o]; if (o !== id && real(s, o) && O.gdp >= 60 && O.region === c.region) T.ensure(s, id, o); });
  };
  // ---------- Aylık ----------
  T.month = function (s) {
    var S = T.init(s); _c = null; var C = ctx0(s); s.tmemLast = {};
    // Yeni devletler (bağımsızlık, ayrılma): komşular, eski sömürgeci ve bölgesel büyük güçlerle çift açılır
    Object.keys(s.countries).forEach(function (id) { if (real(s, id) && s.tieGov[id] === undefined && s.t > 0) T.newState(s, id); });
    // Rejim değişikliği: o ülkenin bütün çiftleri bu ay güncellenir
    var hot = {};
    Object.keys(s.countries).forEach(function (id) { var c = s.countries[id]; if (!real(s, id)) return; var g = c.gov + '/' + (c.suStatus || 'none'); if (s.tieGov[id] !== undefined && s.tieGov[id] !== g) hot[id] = 1; s.tieGov[id] = g; });
    var keys = Object.keys(S), mx = {};
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], r = S[k], p = k.split('|');
      if (!real(s, p[0]) || !real(s, p[1])) { delete S[k]; continue; }
      if (hot[p[0]] || hot[p[1]] || (s.t + r.h) % (r.z ? 12 : 6) === 0) T.update(s, r, k, C, false);
      // en yüksek tehdit (güvenlik ikilemi için; son güncellemedeki değer)
      if (r.th[0] > (mx[p[0]] || 0)) mx[p[0]] = r.th[0]; if (r.th[1] > (mx[p[1]] || 0)) mx[p[1]] = r.th[1];
    }
    // Güvenlik ikilemi (§6.6): ciddi tehdit altındaki ülke silahlanır; tedarikçisine bağımlılığı artar
    Object.keys(mx).forEach(function (id) { var c = s.countries[id]; if (mx[id] > 45 && c.gdp > 0) c.mil = Math.min(Math.max(c.mil, c.gdp * 0.6), c.mil * (1 + (mx[id] - 45) / 25000)); });
    T.deals(s, C);
  };

  // ---------- Anında güncelleme ----------
  // type: 'treaty' | 'war' | 'peace' | 'org' | 'terr' | 'regime' ; ids: ilgili ülkeler
  T.onEvent = function (s, type, ids) {
    if (!ids || !ids.length) return; T.init(s); _c = null; var C = ctx0(s);
    var list = ids.filter(function (x) { return real(s, x); });
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) { var r = T.ensure(s, list[i], list[j]); if (r) T.update(s, r, pk(list[i], list[j]), C, false); }
    if (type === 'regime' || type === 'war' || type === 'terr') list.forEach(function (x) { Object.keys(s.ties).forEach(function (k) { if (k.indexOf(x) >= 0 && k.split('|').indexOf(x) >= 0) T.update(s, s.ties[k], k, C, false); }); });
  };

  // ---------- "Düşmanımın dostu" (§6.5) ----------
  // actor, target'a destek verdi (yardım, silah, anlaşma, statü, garanti): target'ın rakipleri actor'a karşı hafıza yazar.
  T.rivalsOf = function (s, id, min) { var out = []; Object.keys(s.pairs).forEach(function (k) { var p = k.split('|'), h = s.pairs[k]; if (h < (min || 40)) return; var o = p[0] === id ? p[1] : p[1] === id ? p[0] : null; if (o && s.countries[o] && s.countries[o].alive) out.push({ id: o, h: h }); }); return out; };
  T.backing = function (s, actor, target, mag, why) {
    var hit = [];
    T.rivalsOf(s, target, 40).forEach(function (x) {
      if (x.id === actor || BIG[x.id]) return; // SSCB/ABD'nin tepkisi kendi modüllerinde
      if (s.tmemLast && s.tmemLast[x.id + '>' + actor + '>' + target] === s.t) return; // aynı ay aynı destek için bir kez
      (s.tmemLast = s.tmemLast || {})[x.id + '>' + actor + '>' + target] = s.t;
      var m = -mag * x.h / 100; CW.remember(s, x.id, actor, 'backing', m, why || (CW.cname(s, actor) + ' düşmanımız ' + CW.ek(CW.cname(s, target), 'e') + ' destek verdi'));
      hit.push({ id: x.id, mag: m });
    });
    return hit;
  };
  // Önizleme: bu ülkeye verilecek destek kimleri kızdırır (sise tabi: aşama 6'da bilinen dünyaya bağlanır)
  T.rivalCost = function (s, target, mag) { return T.rivalsOf(s, target, 40).filter(function (x) { return x.id !== 'SU'; }).map(function (x) { return { id: x.id, name: CW.cname(s, x.id), mag: CW.round(-mag * x.h / 100, 1) }; }); };

  // ---------- Üçüncü taraf diplomasisi (§6.4) ----------
  // Birbirine güvenen ve ticareti zayıf ülkeler ticaret anlaşması yapar; ortak tehdit altındaki küçük ülke bölgesel bir
  // güçten güvenlik garantisi alabilir. Ayda en çok iki anlaşma.
  T.deals = function (s, C) {
    var S = s.ties, n = 0, keys = Object.keys(S);
    for (var i = 0; i < keys.length && n < 2; i++) {
      var k = keys[(i + s.t * 7) % keys.length], r = S[k];
      if (r.z || (C.tr[k] && C.tr[k].trade) || r.trade > 55 || r.tr[0] < 30 || r.tr[1] < 30) continue;
      if (!CW.chance(s, 0.03)) continue;
      var p = k.split('|');
      CW.Diplomacy.sign(s, { parties: [p[0], p[1]], clauses: [{ type: 'trade', from: p[0], to: p[1], lvl: 1 }], months: 60, proposer: p[0] });
      n++;
    }
    if (s.t % 12 !== 3) return;
    // Güvenlik garantisi: B, C'den ciddi tehdit algılıyor; A, C'nin rakibi ve B'ye güveniliyor
    for (var j = 0; j < keys.length; j++) {
      var kk = keys[j], rr = S[kk], q = kk.split('|');
      for (var x = 0; x < 2; x++) {
        var a = q[x], b = q[1 - x], A = s.countries[a], B = s.countries[b];
        if (!A || !B || A.gdp < 60 || A.gdp < B.gdp * 3 || rr.tr[1 - x] < 25 || rr.tr[x] < 10 || (C.tr[kk] && C.tr[kk].sec)) continue;
        var foe = T.rivalsOf(s, b, 60).filter(function (f) { return f.id !== a && !BIG[f.id] && (s.pairs[pk(a, f.id)] || 0) >= 40; })[0];
        if (!foe || !CW.chance(s, 0.25)) continue;
        CW.Diplomacy.sign(s, { parties: [a, b], clauses: [{ type: 'security_guarantee', from: a, to: b }], months: 120, proposer: a });
        return;
      }
    }
  };

  // ---------- Özet (ülke dosyası "Bölgesel ilişkiler") ----------
  T.summary = function (s, id) {
    var out = { friends: [], rivals: [], trade: [], threats: [] }; if (!real(s, id)) return out;
    Object.keys(T.init(s)).forEach(function (k) {
      var p = k.split('|'); if (p.indexOf(id) < 0) return; var o = p[0] === id ? p[1] : p[0], r = s.ties[k], i = side(id, o);
      if (r.tr[i] >= 25) out.friends.push({ id: o, v: r.tr[i] });
      if ((s.pairs[k] || 0) >= 40 || r.tr[i] <= -30) out.rivals.push({ id: o, v: Math.max(s.pairs[k] || 0, -r.tr[i]) });
      if (r.trade >= 20) out.trade.push({ id: o, v: r.trade });
      var th = T.threat(s, id, o); if (th >= 30) out.threats.push({ id: o, v: CW.round(th) });
    });
    ['friends', 'rivals', 'trade', 'threats'].forEach(function (f) { out[f].sort(function (x, y) { return y.v - x.v; }); out[f] = out[f].slice(0, 6); });
    return out;
  };
})();
