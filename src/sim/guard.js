// V0.9 veri bütünlüğü (TASARIM_0.9 §22.1).
// - Test modunda (CW.Guard.test = true) aylık kapanışın her adımından sonra sınırlar denetlenir; sınır dışı değer,
//   oluştuğu adımın adıyla, düzeltilmeden ÖNCE CW.Guard.errors listesine yazılır. Testler bu listeyi boş bekler.
// - Normal oyunda aynı denetim ay sonunda bir kez çalışır, değer kenetlenir ve düzeltme s.diag'a yazılır (gizlenmez).
// Bu modül RNG'ye ve CW.uid sayacına dokunmaz.
(function () {
  'use strict';
  var G = CW.Guard = { test: false, errors: [], MAXERR: 200 };
  var fin = function (v) { return typeof v === 'number' && isFinite(v); };
  // [yol, değer, alt, üst] dörtlüleri üreten denetim listesi
  G.scan = function (s, out) {
    var add = function (path, v, lo, hi) { if (!fin(v)) out.push({ path: path, v: v, lo: lo, hi: hi, nan: true }); else if (v < lo - 1e-9 || v > hi + 1e-9) out.push({ path: path, v: v, lo: lo, hi: hi }); };
    ['satisfaction', 'control', 'partySupport', 'power'].forEach(function (k) { if (s[k] !== undefined) add(k, s[k], 0, 100); });
    if (s.tension !== undefined) add('tension', s.tension, 0, 100);
    var e = s.econ; if (e) { add('econ.gdp', e.gdp, 0, 1e7); add('econ.P', e.P, 0, 1e6); add('econ.shortage', e.shortage, 0, 1); add('econ.reserves', e.reserves, -1e7, 1e9); }
    // V0.10: yol metni yalnızca ihlalde kurulur (binlerce çiftte her ay metin birleştirmek pahalı)
    var good = function (v, lo, hi) { return v >= lo - 1e-9 && v <= hi + 1e-9; };
    Object.keys(s.ties || {}).forEach(function (k) { var r = s.ties[k]; if (good(r.tr[0], -100, 100) && good(r.tr[1], -100, 100) && good(r.dep[0], 0, 100) && good(r.dep[1], 0, 100) && good(r.trade, 0, 100) && typeof r.trade === 'number' && typeof r.tr[0] === 'number' && typeof r.tr[1] === 'number' && typeof r.dep[0] === 'number' && typeof r.dep[1] === 'number') return; [0, 1].forEach(function (i) { add('ties.' + k + '.tr.' + i, r.tr[i], -100, 100); add('ties.' + k + '.dep.' + i, r.dep[i], 0, 100); }); add('ties.' + k + '.trade', r.trade, 0, 100); }); // V0.9
    Object.keys(s.countries).forEach(function (id) {
      var c = s.countries[id]; if (!c || !c.alive || id === 'SU') return;
      add('countries.' + id + '.left', c.left, 0, 1);
      add('countries.' + id + '.eco', c.eco, -1, 1);
      add('countries.' + id + '.stab', c.stab, 0, 1);
      if (c.sov !== undefined) add('countries.' + id + '.sov', c.sov, 0, 1);
      if (c.dep !== undefined) add('countries.' + id + '.dep', c.dep, 0, 100);
      add('countries.' + id + '.gdp', c.gdp, 0, 1e6);
      add('countries.' + id + '.mil', c.mil, 0, 1e6);
      var r = s.rel[id]; if (!r) return;
      ['SU', 'USA'].forEach(function (sp) { var x = r[sp]; if (!x) return; add('rel.' + id + '.' + sp + '.trust', x.trust, -100, 100); add('rel.' + id + '.' + sp + '.threat', x.threat, 0, 100); add('rel.' + id + '.' + sp + '.econ', x.econ, 0, 100); add('rel.' + id + '.' + sp + '.mil', x.mil, 0, 100); });
    });
    Object.keys(s.pairs || {}).forEach(function (k) { add('pairs.' + k, s.pairs[k], 0, 100); });
    Object.keys(s.reps || {}).forEach(function (k) { var r = s.reps[k]; if (r && r.sat !== undefined) add('reps.' + k + '.sat', r.sat, 0, 100); });
    return out;
  };
  // Yapısal tutarlılık (sayısal olmayan): ölü ülkeler kuruluşlarda, ölü karakterler görevde, sahipsiz toprak
  G.structure = function (s, out) {
    Object.keys(s.orgs || {}).forEach(function (o) { (s.orgs[o].members || []).forEach(function (m) { var c = s.countries[m]; if (!c || !c.alive) out.push({ path: 'orgs.' + o + '.members', v: m, kind: 'üye yok' }); }); });
    Object.keys(s.inst || {}).forEach(function (k) { var h = s.chars[s.inst[k].head]; if (h && h.alive === false) out.push({ path: 'inst.' + k + '.head', v: h.id, kind: 'ölmüş bakan görevde' }); });
    (s.presidium || []).forEach(function (id) { var c = s.chars[id]; if (!c || c.alive === false) out.push({ path: 'presidium', v: id, kind: 'ölmüş Prezidyum üyesi' }); });
    var lr = s.land && s.land.r || {}; Object.keys(lr).forEach(function (k) { var e = lr[k]; if (!s.countries[e.o]) out.push({ path: 'land.' + k, v: e.o, kind: 'sahibi yok' }); ['sp', 'sg', 'hp', 'hg'].forEach(function (q) { if (e[q] !== undefined && !(e[q] >= -1e-6 && isFinite(e[q]))) out.push({ path: 'land.' + k + '.' + q, v: e[q], kind: 'sınır dışı' }); }); });
    Object.keys(s.terr || {}).forEach(function (t) { var o = s.terr[t]; if (o && !s.countries[o]) out.push({ path: 'terr.' + t, v: o, kind: 'sahibi yok' }); });
    return out;
  };
  G.check = function (s) { return G.structure(s, G.scan(s, [])); };
  // Test modu: adımdan sonra çağrılır. Hata kaydı oluşturur, sonra kenetler (bir sonraki adım yanlış değerle çalışmasın).
  G.step = function (s, step) {
    if (!G.test) return;
    var v = G.check(s); if (!v.length) return;
    v.forEach(function (x) { if (G.errors.length < G.MAXERR) G.errors.push({ t: s.t, seed: s.seed, step: step, path: x.path, v: x.v, kind: x.kind || (x.nan ? 'geçersiz sayı' : 'sınır dışı (' + x.lo + '…' + x.hi + ')') }); });
    G.fix(s, v, null);
  };
  // Kenetleme: sayısal sınır dışı değerleri sınıra çeker; yapısal hataları onarır. diag verilirse kaydeder.
  G.fix = function (s, list, diag) {
    list.forEach(function (x) {
      if (x.kind) {
        if (x.path.indexOf('orgs.') === 0) { var o = s.orgs[x.path.split('.')[1]]; o.members = o.members.filter(function (m) { return m !== x.v; }); }
        else if (x.path === 'presidium') s.presidium = s.presidium.filter(function (id) { return id !== x.v; });
      } else {
        var parts = x.path.split('.'), obj = s; for (var i = 0; i < parts.length - 1; i++) { obj = obj[parts[i]]; if (!obj) return; }
        var k = parts[parts.length - 1], nv = fin(obj[k]) ? Math.min(x.hi, Math.max(x.lo, obj[k])) : Math.min(x.hi, Math.max(x.lo, 0));
        obj[k] = nv;
      }
      if (diag) { diag.n = (diag.n || 0) + 1; diag.last = diag.last || []; diag.last.unshift({ t: s.t, path: x.path, v: fin(x.v) ? Math.round(x.v * 1000) / 1000 : String(x.v), kind: x.kind || 'kenetlendi' }); if (diag.last.length > 30) diag.last.length = 30; }
    });
  };
  // Normal oyun: ay sonunda bir kez
  G.month = function (s) {
    var v = G.check(s); if (!v.length) return;
    s.diag = s.diag || { n: 0, last: [] };
    if (G.test) v.forEach(function (x) { if (G.errors.length < G.MAXERR) G.errors.push({ t: s.t, seed: s.seed, step: 'ay sonu', path: x.path, v: x.v, kind: x.kind || 'sınır dışı' }); });
    G.fix(s, v, s.diag);
  };
  G.reset = function () { G.errors = []; };
  G.report = function (max) { return G.errors.slice(0, max || 20).map(function (e) { return CW.dateStr(e.t) + ' · ' + e.step + ' · ' + e.path + ' = ' + e.v + ' (' + e.kind + ')'; }); };
})();
