// V0.12.3 ölçümü. Kullanım: node tools/measure-v0123.cjs sistem <tohum> merkez|merkezag|reform ; KOK=<klasör> eski sürümü ölçer.
// Bütçesini gerçekten yöneten oyuncu: açıkta önce savunmayı, sonra yatırımı kısar, fazlada yatırımı açar; fazla para birikince ücreti tutar; dövizi bakanlığa bırakır.
// Beceri üç oyuncuda aynıdır, yalnız yasalar ve ulusal işler ayrılır. merkez: fiyat ayarı (1. düzey) dışında ekonomi yasası değişmez.
'use strict';
const R = require('path').resolve(process.env.KOK || require('path').join(__dirname, '..')), CW = require(R + '/tests/load.cjs')(); CW.buildMapIndex(); const AP = require(R + '/tests/autoplay.cjs');
const M = {}, E = CW.Economy;
const yonet = s => {
  const e = s.econ, P = e.policy, Y = e.gdp * e.P, b = (e.budget ? e.budget.bal : 0) / Y, d = (e.domDebt || 0) / Y; E.setPolicy(s, 'emission', 0); E.setPolicy(s, 'wages', e.overhang > 0.03 ? -1 : 0);
  if (b < -0.01 || d > 0.35 && b < 0.005) { if (P.defense > 0.05) E.setPolicy(s, 'defense', P.defense - 0.005); else if (P.invest > 0.08) E.setPolicy(s, 'invest', P.invest - 0.005); else if (P.defense > 0.03) E.setPolicy(s, 'defense', P.defense - 0.005); } else if (b > 0.01 && d < 0.25 && P.invest < 0.14) E.setPolicy(s, 'invest', P.invest + 0.005);
  E.setPolicy(s, 'consumerImports', e.shortage > 0.06 && e.reserves > 1.2 * CW.FX.target(s) ? 3 : 2);
};
M.sistem = (seed, tip) => {
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), iz = {}, L = [[1961, 'prices', 1]].concat(tip === 'reform' ? [[1964, 'planning', 1], [1972, 'prices', 2], [1975, 'planning', 2], [1984, 'planning', 3], [1984, 'foreigntrade', 1]] : []); let rs = 0, mem = 0, n = 0, bitis = null, g = 0; CW.Guard.test = true; CW.Guard.reset();
  while (CW.year(s.t) < 2007) {
    L.forEach(x => { if (CW.year(s.t) >= x[0] && s.t % 6 === 0 && s.laws[x[1]] < x[2] && !(s.pendingLaws || []).some(p => p.law === x[1])) { const p = s.power; s.power = 90; CW.Politics.proposeLaw(s, x[1], s.laws[x[1]] + 1, true); s.power = p; } });
    if (tip === 'merkezag' && CW.Grand && s.t % 6 === 0) ['net', 'sib'].forEach(k => { if (!CW.Grand.check(s, k)) CW.Grand.start(s, k); });
    if (s.t % 24 === 3 && s.econ.budget && s.econ.budget.bal > 0) { const o = CW.HomeInv.offers(s)[0]; if (o) CW.HomeInv.start(s, o); } if (s.t % 6 === 1) yonet(s); if (s.t === 25) CW.FX.setAuto(s, true, 1000, 'balanced');
    const r = CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); if (s.phase === 'over') { bitis = CW.year(s.t) + ' ' + s.over.title; if (!CW.Turn.continueAfter(s).ok) break; } else if (!r.ok) { bitis = CW.year(s.t) + ' ' + r.msg; break; }
    rs += 1 - s.econ.shortage; mem += s.satisfaction; n++; const y = CW.year(s.t), e = s.econ; if ([1970, 1980, 1990, 2000, 2006].includes(y) && !iz[y]) iz[y] = [Math.round(e.gdp), +((1 - e.shortage) * 100).toFixed(1), +s.satisfaction.toFixed(0), Math.round((e.domDebt || 0) / (e.gdp * e.P) * 100), +(e.policy.invest * 100).toFixed(1), Math.round(e.reserves), +(e.drag * 100).toFixed(1)].join('/');
  }
  console.log(JSON.stringify({ tohum: +seed, tip, bitis, iz, yasalar: ['planning', 'ownership', 'prices', 'foreigntrade'].map(k => s.laws[k]).join(''), raf: +(rs / n * 100).toFixed(1), mem: +(mem / n).toFixed(1), bekci: CW.Guard.errors.length, bozuk: AP.badNumbers(s).length }));
};
if (require.main === module) { const a = process.argv.slice(2); M[a[0]](...a.slice(1)); process.exitCode = 0; }
