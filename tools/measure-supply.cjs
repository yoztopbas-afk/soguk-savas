// V0.11.2 ölçümü: mal eksiğini kapatan ve kapatmayan oyuncu.
// node tools/measure-supply.cjs <kaynak klasörü> <tohum | kayıt dosyası> <oynayış> [son yıl=1990]
// deney: sanayi oynayışında kart ilk açıldığı an ve 1980'de durum kopyalanır; her çözüm rastgelelik olmadan on yıl ilerletilir, tedarikçi kaybı beşinci yılda denenir, o yıldan sonra yeni hamle yapılmaz
// ayrim: "node tools/measure-supply.cjs . <kaynak> ayrim <yıl> [kura sayısı=4] [ilk kura=0]". O yıla kadar yatırımcı oynanır; sonra aynı an üçe ayrılır (pasif, yatirimci, kapatan) ve gerçek motorla on yıl sürer. Her dal birkaç farklı kurayla koşup ortalaması yazılır
// Oynayış: pasif | sanayi (yatırımcı, eksiğe bakmaz) | yerli | dis | ticaret (yalnız o çözüm) | hepsi | tek (en büyük tedarikçiyi 1975'te kaybeden ticaret) | cesit (aynı kayıp, bütün çözümler)
const path = require('path'), fs = require('fs'), [, , dir, src, mode, last] = process.argv;
const CW = require(path.resolve(dir, 'tests/load.cjs'))(), END = +last || 1990; let s;
if (/^\d+$/.test(src)) s = CW.newGame({ seed: +src }); else { CW.newGame({ seed: 1 }); s = CW.Save.deserialize(fs.readFileSync(src, 'utf8')).state; }
// kayip: "node tools/measure-supply.cjs . <kaynak> kayip <yıl> [kura=4]". O yıla kadar yatırımcı; sonra aynı an ikiye ayrılır (tek: hep aynı ülkeyle ticaret, cesit: üç çözüm), altı yıl oynanır.
// Kayıp anında ikisinin de açığı eşitlenir (üretime sabit bir ek/eksik konur, eksik 0'a çekilir); sonra her biri EN BÜYÜK metal tedarikçisini kaybeder. Beş yılın en büyük eksiği yazılır.
if (mode === 'kayip') {
  const S = CW.Supply, L = CW.Loop, bas = +last, N = +process.argv[6] || 4, inv = s => { if (s.t % 24 === 6) ['factory', 'elec', 'rail'].forEach(k => { if (L.options(s).includes(k) && !L.check(s, k)) L.start(s, k); }); };
  const step = s => { let g = 0; const a = () => { while (s.decisions.length && g++ < 80) { const d = s.decisions[0]; if (!CW.Events.choose(s, d.id, CW.Events.defaultIdx(s, d)).ok) CW.Events.choose(s, d.id, 0); } }; a(); CW.Turn.advance(s); a(); };
  const coz = (c, K) => { if (c.t % 6) return; const z = c.econ.res.metal; if (!z || z.need - z.own - z.im <= 0.01) return; const p = CW.sum(S.pending(c, 'metal'), x => x.v) / (z.need - z.own - z.im); if (p >= 1) return; if (K[0] !== 'tekil') return K.forEach(k => S.apply(c, 'metal', k)); // tek: hep aynı ülkeden, kabul edilen en yüksek düzeyde; o kesilirse bir başkası
    const id = Object.keys(L.RES.metal).filter(i => { const x = c.countries[i]; return x && x.alive && c.rel[i] && !x.flags.embargo_SU && c.rel[i].SU.trust >= 0 && L.good(c, i) === 'metal'; }).sort((a, b) => L.volume(c, b, 3, 1) - L.volume(c, a, 3, 1))[0], D = L.deals(c); c._tek = c._tek && !c.countries[c._tek].flags.embargo_SU ? c._tek : id; if (!c._tek) return;
    for (let lv = 3; lv > (D[c._tek] ? D[c._tek].lv : 0); lv--) if (CW.Diplomacy.propose(c, { parties: ['SU', c._tek], clauses: [{ type: 'trade', from: 'SU', to: c._tek, lvl: lv, phase: 0 }], months: 120 }).ok) break; };
  while (CW.year(s.t) < bas && s.phase === 'play') { inv(s); step(s); }
  const out = { src: /^\d+$/.test(src) ? src : '1961', bas: CW.dateStr(s.t), dal: {} };
  [['tek', ['tekil']], ['cesit', ['trade', 'for', 'home']]].forEach(([ad, K]) => {
    const Q = []; for (let k = 0; k < N; k++) {
      const c = CW.deep(s); for (let i = 0; i < k; i++) CW.rng(c); const run = (x, n, f) => { const t0 = x.t; let gd = 0; while (x.t < t0 + n && x.phase === 'play' && gd++ < n * 3) { const t = x.t; inv(x); coz(x, K); step(x); if (x.t !== t && f) f(x); } };
      run(c, 72); const z = c.econ.res.metal, by = z.by, id = Object.keys(by).sort((a, b) => by[b] - by[a])[0]; if (!id) { Q.push({ yok: 1 }); continue; }
      const kay = L.flows(c).rows.filter(r => r.id === id && r.k === 'metal').map(r => r.src).join('+'), fark = z.need * (1 - S.buyCap(c)) - z.own - z.im; // bakanlık alımıyla birlikte tam yeterlilik
      const e2 = CW.deep(c); // ikinci ölçü: üretim fazlası silinmez, yalnız açık kapatılır
      const kopar = (x, d) => { const zz = x.econ.res.metal; L.list(x).push({ uid: -1, k: 'mining', id: null, t: c.t, on: c.t, left: 0, st: 'on', q: 1, dK: 0, cap: d }); zz.g = 0; zz.m = 0; x.countries[id].flags.embargo_SU = true; let max = 0, top = 0; run(x, 60, y => { const g = y.econ.res.metal.g; max = Math.max(max, g); top += g / 60; }); return { max, top }; };
      const pay = by[id] / z.need, { max, top } = kopar(c, fark), f2 = kopar(e2, Math.max(0, fark)); Q.push({ id, kay, n: Object.keys(by).length, pay: pay * 100, maxF: f2.max * 100, max: max * 100, ort: top * 100, son: c.econ.res.metal.g * 100, fark }); }
    const G = Q.filter(q => !q.yok), av = f => +(G.reduce((a, q) => a + q[f], 0) / Math.max(1, G.length)).toFixed(1); out.dal[ad] = { pay: av('pay'), max: av('max'), maxF: av('maxF'), ort: av('ort'), son: av('son'), n: G.length, kim: G.map(q => q.id + ':' + q.kay + '/' + q.n + ' ' + q.max.toFixed(0) + ' (' + q.fark.toFixed(2) + ')').join(', ') }; });
  console.log(JSON.stringify(out)); process.exit(0);
}
if (mode === 'ayrim') {
  const S = CW.Supply, L = CW.Loop, bas = +last, N = +process.argv[6] || 4, K0 = +process.argv[7] || 0, inv = s => { if (s.t % 24 === 6) ['factory', 'elec', 'rail'].forEach(k => { if (L.options(s).includes(k) && !L.check(s, k)) L.start(s, k); }); };
  const step = s => { let g = 0; const a = () => { while (s.decisions.length && g++ < 80) { const d = s.decisions[0]; if (!CW.Events.choose(s, d.id, CW.Events.defaultIdx(s, d)).ok) CW.Events.choose(s, d.id, 0); } }; a(); CW.Turn.advance(s); a(); };
  while (CW.year(s.t) < bas && s.phase === 'play') { inv(s); step(s); }
  const out = { src: /^\d+$/.test(src) ? src : '1961', bas: CW.dateStr(s.t), gdp0: +s.econ.gdp.toFixed(1), net0: +L.net(s).toFixed(1), dal: {} };
  ['pasif', 'yatirimci', 'kapatan'].forEach(m => {
    const R = []; for (let k = K0; k < K0 + N; k++) {
      const c = CW.deep(s), t0 = c.t; for (let i = 0; i < k; i++) CW.rng(c); let gec = 0, kart = null, raf = 0, n = 0, guard = 0, ham = 0;
      while (c.t < t0 + 120 && c.phase === 'play' && guard++ < 260) {
        if (m !== 'pasif') inv(c); if (m === 'kapatan' && c.t % 6 === 0) S.view(c).forEach(v => { if (CW.sum(S.pending(c, v.k), x => x.v) / v.miss < 1) ['trade', 'for', 'home'].forEach(x => { if (S.apply(c, v.k, x).ok) ham++; }); });
        const t = c.t, p = S.pace(c), w = L.running(c).filter(i => !i.id && !i.hold).length + c.econ.programs.length + c.sci.active.filter(x => S.arms(CW.Science.def(x.id))).length; step(c); if (c.t === t) continue;
        gec += (1 - p) * w - L.running(c).filter(i => !i.id && !i.hold && i.k === 'mining').length * (1 - p) / 2; if (!kart && S.view(c).length) kart = CW.year(c.t); if (c.t > t0 + 96) { raf += 1 - c.econ.shortage; n++; } }
      const e = c.econ, yeni = L.list(c).filter(i => i.t >= t0 && (i.id ? ['metal', 'grain', 'uran'].includes(i.g) : L.HOME[i.k].res)); R.push({ ham, rub: CW.sum(yeni, i => i.paidR), usd: CW.sum(yeni, i => i.paidF), gdp: e.gdp, abd: c.us.gdp, verim: e.tfp * 100, raf: raf / Math.max(1, n) * 100, biten: L.list(c).filter(i => i.st === 'on' && i.on > t0).length, suren: L.running(c).length, gec, net: L.net(c), eksik: e.res.metal.g * 100, kart }); }
    const av = f => +(R.reduce((a, r) => a + r[f], 0) / R.length).toFixed(1); out.dal[m] = { gdp: av('gdp'), raf: av('raf'), biten: av('biten'), suren: av('suren'), gecikme: av('gec'), net: av('net'), abd: av('abd'), verim: av('verim'), herbiri: R.map(r => Math.round(r.gdp) + '/' + Math.round(r.abd)).join(' '), eksik: av('eksik'), hamle: av('ham'), rub: av('rub'), usd: av('usd'), kart: R.map(r => r.kart).join(',') }; });
  console.log(JSON.stringify(out)); process.exit(0);
}
const S = CW.Supply, L = CW.Loop, KIND = { yerli: ['home'], dis: ['for'], ticaret: ['trade'], hepsi: ['trade', 'for', 'home'], tek: ['trade'], cesit: ['trade', 'for', 'home'] }[mode] || [];
const answer = () => { let g = 0; while (s.decisions.length && g++ < 40) { const d = s.decisions[0], r = CW.Events.choose(s, d.id, CW.Events.defaultIdx(s, d)); if (!r.ok && !CW.Events.choose(s, d.id, 0).ok) break; } };
const F = CW.Forecast, out = { src: /^\d+$/.test(src) ? src : '1961', mode, pts: {}, n: { home: 0, for: 0, trade: 0 }, notes: 0, open: 0 }, gd = []; let lost = null, g75 = 0;
const trial = () => {
  const v = S.view(s).filter(x => x.k !== 'grain')[0]; if (!v) return null; const res = { t: CW.dateStr(s.t), mal: v.k, eksik: +(v.g * 100).toFixed(1), etki: +(v.hit * 100).toFixed(3), kart: S.fixes(s, v.k).map(f => [f.kind, f.name, +f.rub.toFixed(2), Math.round(f.usd), f.months, f.cov.map(c => +(c * 100).toFixed(1)), f.why]), sonuc: {} };
  const step = (c, kinds, loss) => {
    let n = 0, max = 0, big = null; kinds.forEach(k => { if (S.apply(c, v.k, k).ok) n++; });
    for (let m = 0; m < 120; m++) { if (m && m < 60 && m % 12 === 0 && kinds.length) { const z = c.econ.res[v.k]; if (z && z.need > z.own + z.im + CW.sum(S.pending(c, v.k), x => x.v)) kinds.forEach(k => { if (S.apply(c, v.k, k).ok) n++; }); }
      if (loss && m === 60) { const z = c.econ.res[v.k]; big = Object.keys(z.by).sort((a, b) => z.by[b] - z.by[a])[0]; if (big) c.countries[big].flags.embargo_SU = true; }
      F.step(c); if (m >= 60) max = Math.max(max, c.econ.res[v.k] ? c.econ.res[v.k].g : 0); }
    const e = c.econ; return { n, gdp: +e.gdp.toFixed(2), raf: +((1 - e.shortage) * 100).toFixed(1), net: +L.net(c).toFixed(1), doviz: Math.round(e.reserves), eksikSon: +((e.res[v.k] || { g: 0 }).g * 100).toFixed(1), enCok: +(max * 100).toFixed(1), kayip: big || undefined };
  };
  const all = { hicbiri: [], yerli: ['home'], dis: ['for'], ticaret: ['trade'], hepsi: ['trade', 'for', 'home'] };
  Object.keys(all).forEach(k => { res.sonuc[k] = step(F.clone(s), all[k]); }); ['ticaret', 'yerli', 'hepsi'].forEach(k => { res.sonuc[k + '+kayip'] = step(F.clone(s), all[k], true); }); return res;
};
if (mode === 'deney') out.deney = [];
answer(); let guard = 0;
while (CW.year(s.t) <= END && s.phase === 'play' && guard++ < 900) {
  if (mode !== 'pasif' && s.t % 24 === 6) ['factory', 'elec', 'rail'].forEach(k => { if (L.options(s).includes(k) && !L.check(s, k)) L.start(s, k); });
  if (mode === 'deney' && s.t % 6 === 0 && out.deney.length < 2 && (!out.deney.length || CW.year(s.t) >= 1980)) { const r = trial(); if (r) out.deney.push(r); }
  if (S && s.t % 6 === 0) S.view(s).forEach(v => { out.open++; if (!KIND.length) return; const p = CW.sum(S.pending(s, v.k), x => x.v) / v.miss; if (p < 1) KIND.forEach(k => { const r = S.apply(s, v.k, k); if (r.ok) out.n[k]++; }); });
  if (S && (mode === 'tek' || mode === 'cesit') && !lost && CW.year(s.t) === 1975) { const z = s.econ.res.metal, id = Object.keys(z.by).sort((a, b) => z.by[b] - z.by[a])[0]; g75 = s.econ.gdp; lost = { id: id || null, sh: id ? +(z.by[id] / z.need).toFixed(3) : 0, max: 0, t: s.t }; if (id) s.countries[id].flags.embargo_SU = true; }
  const n0 = s.t, w0 = S ? CW.sum(S.KEYS, k => ((s.econ.res || {})[k] || {}).nT || 0) : 0; CW.Turn.advance(s); answer(); if (S && CW.sum(S.KEYS, k => ((s.econ.res || {})[k] || {}).nT || 0) > w0) out.notes++; if (s.t === n0 && !s.decisions.length) continue;
  if (lost && s.t - lost.t <= 60) { lost.max = Math.max(lost.max, +s.econ.res.metal.g.toFixed(3)); if (s.t - lost.t === 60) lost.g5 = +((Math.pow(s.econ.gdp / g75, 0.2) - 1) * 100).toFixed(2); }
  const y = CW.year(s.t); if (CW.monthOf(s.t) === 11 && s.t !== gd.t) { gd.t = s.t; gd.push([y, s.econ.gdp]); if ([1970, 1980, 1990].includes(y)) { const e = s.econ, z = (e.res || {}).metal || {}, p = gd.find(x => x[0] === y - 9) || gd[0]; out.pts[y] = { gdp: +e.gdp.toFixed(1), gr: +((Math.pow(e.gdp / p[1], 1 / Math.max(1, y - p[0])) - 1) * 100).toFixed(2), raf: +((1 - e.shortage) * 100).toFixed(1), net: +CW.Loop.net(s).toFixed(1), doviz: Math.round(e.reserves), eksik: z.g === undefined ? null : +(z.g * 100).toFixed(1) }; } }
}
out.lost = lost; out.son = CW.year(s.t); console.log(JSON.stringify(out));
