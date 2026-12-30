// V0.12.1 ölçümleri; yalnız GitHub'da koşar. Kullanım: node tools/measure-v0121.cjs <ad> [...]; KOK=<klasör> eski sürümü ölçer. Koşulacak satırlar tools/v0121-plan.txt içindedir.
'use strict';
const R = require('path').resolve(process.env.KOK || require('path').join(__dirname, '..')), CW = require(R + '/tests/load.cjs')(); CW.buildMapIndex(); const AP = require(R + '/tests/autoplay.cjs');
// AYAR='{"r":0.5,"f":2,"dist":0.25}': bilgisayar ağının ruble ve döviz bedeli çarpanı, öteki alanlar CW.TUNE.grand (ayar denemesi)
if (process.env.HOLD && CW.TUNE.era) CW.TUNE.era.hold = +process.env.HOLD;
if (process.env.AYAR && CW.Grand) { const a = JSON.parse(process.env.AYAR); CW.Grand.DEFS.net.stages.forEach(x => { x.r *= a.r || 1; x.f *= a.f || 1; }); Object.keys(a).forEach(k => { if (k !== 'r' && k !== 'f') CW.TUNE.grand[k] = a[k]; }); }
const M = {}, yaz = o => console.log(JSON.stringify(Object.assign({ surum: process.env.KOK ? 'once' : 'sonra' }, o)));
// A2: ilk liderin 1953 hedefi ve barış hedefinin savaş sürerken tutup tutmadığı
M.hedef = seed => {
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), iz = []; let k0 = '';
  const dec = x => AP.autoDecide(CW, x), agir = () => s.wars.filter(w => w.active && (w.a.includes('SU') || w.b.includes('SU') || (w.suLevel || 0) >= 3)).map(w => w.name);
  for (let i = 0; i < 120 && s.phase === 'play'; i++) { CW.Turn.advanceMonth(s, dec); const g = s.lgoal; if (!g) continue; const k = g.id + g.k + g.st; if (k !== k0) { k0 = k; iz.push(CW.dateStr(s.t) + ' ' + g.k + ' ' + g.st + (g.k === 'baris' ? ' süren: ' + (agir().join(', ') || 'yok') : '')); } }
  yaz({ tohum: +seed, iz });
};
const ilerle = (s, dec) => { const r = CW.Turn.advanceMonth(s, dec || (x => AP.autoDecide(CW, x))); if (s.phase === 'over') CW.Turn.continueAfter(s); return r.ok; };
const yakin = s => Object.values(s.countries).filter(c => c.alive && s.rel[c.id] && ['econ', 'strategic', 'ally'].includes(c.suStatus)).map(c => c.id);
// Ortak toplayan oyuncu: altı ayda bir en değerli altı ülkeye yakınlaşma emri verir, döviz varken dosyalarda varsayılan cevabı uygular
const topla = s => { const O = CW.Orders; if (s.t % 6 !== 0) return; const L = Object.keys(s.countries).filter(id => { const c = s.countries[id]; return c.alive && s.rel[id] && id !== 'USA' && !['satellite', 'dependent', 'ally'].includes(c.suStatus) && !O.of(s, id) && !O.check(s, id, 'strategic'); }).sort((a, b) => CW.Needs.our(s, b) - CW.Needs.our(s, a)).slice(0, 6); if (L.length) O.start(s, L, 'strategic', 2); };
// B3/B4: güç merkezi kaç oyunda, hangi yıl, hangi ülkede doğuyor
M.kutup = (seed, tip) => {
  CW.Guard.test = true; CW.Guard.reset(); const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), iz = [], onyil = {}, seen = new Set(); let w0 = '', c0 = '', ayrilik = 0; const t0 = Date.now(); let n = 0;
  while (CW.year(s.t) < 2011) { if (tip === 'topla') topla(s); if (!ilerle(s, x => { x.decisions.forEach(d => { if (!seen.has(d.id)) { seen.add(d.id); const y = Math.floor(CW.year(x.t) / 10) * 10; onyil[y] = (onyil[y] || 0) + 1; } }); AP.autoDecide(CW, x); })) break; n++;
    if (!ayrilik && s.flags.sinoSplit) ayrilik = CW.year(s.t); const P = s.pole || {}, w = P.w ? P.w.id : '', c = P.cur ? P.cur.id : ''; if (w !== w0) { w0 = w; if (w) iz.push(CW.year(s.t) + ' haber ' + w); } if (c !== c0) { iz.push(CW.year(s.t) + (c ? ' dogdu ' + c + (P.cur.eq ? ' esit' : '') : ' sondu ' + c0)); c0 = c; } }
  const C = s.pole && s.pole.cur, top = Object.values(s.countries).filter(c => c.alive && c.id !== 'SU').sort((a, b) => b.gdp - a.gdp).slice(0, 5).map(c => c.id + ' ' + Math.round(c.gdp)).join(', ');
  yaz({ tohum: +seed, tip, iz, ayrilik, yol: C && C.path, blok: C ? CW.Pole.list(s).join() : '', sscb: Math.round(s.econ.gdp * 3.8), abd: Math.round(s.us.gdp), top, pay: +CW.Victory.worldShare(s).toFixed(3), ortak: yakin(s).length, onyil, ms: +((Date.now() - t0) / n).toFixed(1), bekci: CW.Guard.errors.length, bozuk: AP.badNumbers(s).length, basarisiz: AP.failures.length });
};
// Tanı: aday neden kutup olamıyor / neden sönüyor (her üç yılda bir)
const P1 = (s, id) => { const k = CW.Pole.check(s, id, CW.Pole.has(s, id)), L = CW.Pole.lead(s, id); if (!L) return id + ' yok'; const tie = Object.keys(s.countries).filter(b => b !== L && s.countries[b].alive && s.rel[b] && (s.countries[b].region === s.countries[L].region || CW.neighbors(s, L).includes(b))).map(b => Math.round(CW.Ties.trust(s, b, L))).sort((a, b) => b - a).slice(0, 5).join('/'); return id + ' eko' + k.eco.toFixed(2) + ' güç' + k.pow.toFixed(2) + ' egem' + (k.sov || 0).toFixed(2) + ' serbest' + k.free.toFixed(2) + ' güven' + tie + ' st:' + s.countries[L].suStatus + ' ayrılık:' + (s.china && s.china.strat) + (k.ok ? ' TAMAM' : ' EKSİK ' + k.miss.join('+')); };
M.tani = (seed, tip) => {
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), iz = []; while (CW.year(s.t) < 2011) { if (tip === 'topla') topla(s); if (!ilerle(s)) break; if (s.t % 36 === 10 && CW.year(s.t) >= 1966) iz.push(CW.year(s.t) + (CW.Pole.cur(s) ? ' [' + CW.Pole.cur(s).id + ' lo' + CW.Pole.cur(s).lo + ']' : '') + ' | ' + ['CHN', 'EEC', 'IND', 'JPN'].map(id => P1(s, id)).join(' | ')); }
  iz.concat(s.history ? s.history.filter(h => /güç merkezi/.test(h.txt || h.text || h.x || '')).map(h => JSON.stringify(h)) : []).forEach(x => console.log(seed + ' ' + tip + ' ' + x));
};
// B5: 2007 gibi bir dünyada dört yol, 15 yıl
M.yol = (seed, yol) => {
  CW.Guard.test = true; const s = CW.newGame({ seed: +seed, leader: 'malenkov' }); while (CW.year(s.t) < 2007) if (!ilerle(s)) break;
  const us = s.us.gdp, B = { CHN: 1.6, IND: 1.1, JPN: 1.05, BRA: 0.5, IDN: 0.35, IRN: 0.15, EGY: 0.12, TUR: 0.2, VNM: 0.1, NGA: 0.1, DZA: 0.06, MEX: 0.25, ARG: 0.15, THA: 0.1, PHL: 0.08 };
  Object.keys(B).forEach((id, i) => { const c = s.countries[id]; if (!c || !c.alive) return; c.gdp = us * B[id]; if (id === 'JPN') return; c.suStatus = id === 'CHN' || i % 3 === 0 ? 'ally' : 'strategic'; c.flags.stSince = s.t; s.rel[id].SU.trust = id === 'CHN' ? 94 : 45; c.relBase = c.relBase || {}; c.relBase.SU = id === 'CHN' ? 50 : 20; });
  // İlişkilerin yerleşik düzeyi de verilen güvene getirilir; yoksa güven birkaç ayda kendiliğinden erir ve ortaklar yoldan bağımsız kopar
  Object.keys(B).forEach(id => { const c = s.countries[id]; if (id !== 'JPN' && c && c.alive) c.relBase.SU += s.rel[id].SU.trust - CW.World.explain(s, id, 'SU').T.trust; });
  s.countries.CHN.sov = 0.85; s.surge = null; CW.Surge.init(s); s.econ.reserves = Math.max(s.econ.reserves, 60000); Object.keys(s.countries).filter(b => s.countries[b].region === 'asia' && b !== 'CHN').slice(0, 6).forEach(b => { const r = CW.Ties.ensure(s, b, 'CHN'); if (r) r.tr = [60, 60]; });
  let b = 0; while (!CW.Pole.cur(s) && b++ < 36) ilerle(s, x => { if (x.decisions.some(d => d.ev === 'pole_birth')) return; AP.autoDecide(CW, x); }); if (!CW.Pole.cur(s)) return yaz({ tohum: +seed, yol, hata: 'doğmadı', neden: CW.Pole.check(s, 'CHN').miss });
  s.decisions = s.decisions.filter(d => d.ev !== 'pole_birth'); const o0 = yakin(s), p0 = CW.Victory.worldShare(s), g0 = s.econ.gdp, r0 = s.econ.reserves; CW.Guard.reset(); if (yol !== 'yok') CW.Pole.setPath(s, yol); let mem = 0, ger = 0, dosya = 0, pay = 0, xp = 0; const seen = new Set(), pr = s.culture.prestige;
  for (let i = 0; i < 180; i++) { if (process.env.TANI && i % 6 === 0) console.log(seed + ' ' + yol + ' ' + CW.dateStr(s.t) + ' lo' + ((CW.Pole.cur(s) || {}).lo) + ' güven' + Math.round(s.rel.CHN.SU.trust) + ' ' + P1(s, 'CHN')); ilerle(s, x => { x.decisions.forEach(d => { if (!seen.has(d.id)) { seen.add(d.id); dosya++; } }); AP.autoDecide(CW, x); }); mem += s.satisfaction / 180; ger += s.tension / 180; pay += CW.Victory.worldShare(s) / 180; xp += ((s.econ.trade || {}).exp || 0) / 180; }
  const o1 = yakin(s); yaz({ tohum: +seed, yol, pay0: +p0.toFixed(3), pay: +CW.Victory.worldShare(s).toFixed(3), payOrt: +pay.toFixed(3), gelir: +(s.econ.gdp / g0).toFixed(3), rezerv: [Math.round(r0), Math.round(s.econ.reserves)], ihracat: Math.round(xp), memnun: +mem.toFixed(1), gerilim: +ger.toFixed(1), itibar: +(s.culture.prestige - pr).toFixed(1), hizip: ['hard', 'mil', 'reform'].map(f => +(s.factions[f].app || 0).toFixed(0)).join('/'), kaybedilen: o0.filter(x => !o1.includes(x)), kazanilan: o1.filter(x => !o0.includes(x)).length, blok: CW.Pole.cur(s) ? CW.Pole.list(s) : 'söndü', dosya, bekci: CW.Guard.errors.length });
};
// C: reformsuz merkezci (ağ kuran ve kurmayan) ile reformcu oyuncu, 1953-2006: gelir, raf, memnuniyet
// Bütçesini yöneten oyuncu (adın sonunda y): para basmaz, açıkta savunmayı kısar, fazla para birikince ücreti tutar, dövizi varsa tüketim malı alır. İki sürümde ve üç oyuncuda aynı kural.
const yonet = s => { const E = CW.Economy, e = s.econ, P = e.policy, b = (e.budget ? e.budget.bal : 0) / (e.gdp * e.P); E.setPolicy(s, 'emission', 0); E.setPolicy(s, 'wages', e.overhang > 0.03 ? -1 : 0); if (b < -0.005 && P.defense > 0.08) E.setPolicy(s, 'defense', P.defense - 0.005); E.setPolicy(s, 'consumerImports', e.shortage > 0.08 && e.reserves > 1.5 * CW.FX.target(s) ? 3 : 2); };
M.sistem = (seed, tam) => {
  const yon = /y$/.test(tam), tip = tam.replace(/y$/, ''), kal = {}; let bitis = null;
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), iz = {}, L = tip === 'reform' ? [[1961, 'prices', 1], [1964, 'planning', 1], [1972, 'prices', 2], [1975, 'planning', 2], [1984, 'planning', 3], [1984, 'foreigntrade', 1]] : []; CW.Economy.setPolicy(s, 'invest', 0.14); let rs = 0, mem = 0, n = 0;
  while (CW.year(s.t) < 2007) {
    L.forEach(x => { if (CW.year(s.t) >= x[0] && s.t % 6 === 0 && s.laws[x[1]] < x[2] && !(s.pendingLaws || []).some(p => p.law === x[1])) { const p = s.power; s.power = 90; CW.Politics.proposeLaw(s, x[1], s.laws[x[1]] + 1, true); s.power = p; } });
    if ((tip === 'merkez' || tip === 'ag') && CW.Grand && s.t % 6 === 0) (tip === 'ag' ? ['net'] : ['net', 'sib']).forEach(k => { if (!CW.Grand.check(s, k)) CW.Grand.start(s, k); });
    if (s.t % 24 === 3 && s.econ.budget && s.econ.budget.bal > 0) { const o = CW.HomeInv.offers(s)[0]; if (o) CW.HomeInv.start(s, o); }
    if (yon && s.t % 6 === 1) yonet(s); const r = CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); if (s.phase === 'over') { bitis = CW.year(s.t) + ' ' + s.over.title; CW.Turn.continueAfter(s); } if (!r.ok) { if (s.phase === 'over') break; bitis = CW.year(s.t) + ' ' + r.msg; break; } const sp = s.econ.shortParts; Object.keys(sp).forEach(k => { kal[k] = (kal[k] || 0) + sp[k]; }); rs += 1 - s.econ.shortage; mem += s.satisfaction; n++; const y = CW.year(s.t); if ([1970, 1980, 1990, 2000, 2006].includes(y) && s.t % 12 === 9) { iz[y] = { gelir: Math.round(s.econ.gdp * 3.8 / CW.Economy.pop(s) * 1000), raf: +((rs / n) * 100).toFixed(1), memnun: +(mem / n).toFixed(1), plan: s.laws.planning, fiyat: s.laws.prices, ag: CW.Grand ? CW.Grand.lv(s, 'net') : +s.sci.done.includes('ogas'), kalem: Object.keys(kal).map(k => k + ' ' + (kal[k] / n * 100).toFixed(1)).join(', ') }; Object.keys(kal).forEach(k => { kal[k] = 0; }); rs = mem = n = 0; } }
  yaz({ tohum: +seed, tip: tam + (process.env.AYAR || ''), bitis, iz, borc: +((s.econ.domDebt || 0) / (s.econ.gdp * s.econ.P)).toFixed(2) });
};
// D: onyıl başına dosya, gerçek seçim (en az üç açık seçenek) ve önemli olay
M.donem = seed => {
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), D = {}, seen = new Set(), konu = {}, tur = {}, bak = x => { const y = Math.floor(CW.year(x.t) / 10) * 10, d = D[y] = D[y] || { dosya: 0, secim: 0, olay: 0 }; x.decisions.forEach(q => { if (seen.has(q.id)) return; seen.add(q.id); d.dosya++; if (y >= 1980) { const o = tur[y] = tur[y] || {}; o[q.ev || q.kind || q.type] = (o[q.ev || q.kind || q.type] || 0) + 1; } if (CW.Events.options(x, q).filter(o => !o.why).length >= 3) d.secim++; if (/^era_/.test(q.ev || '')) { konu[q.ev] = konu[q.ev] || []; konu[q.ev].push(CW.year(x.t) + ' ' + q.ctx.cid); } }); };
  while (CW.year(s.t) < 2010) if (!ilerle(s, x => { bak(x); AP.autoDecide(CW, x); })) break; s.history.forEach(h => { const y = Math.floor(CW.year(h.t) / 10) * 10; if (h.imp >= 3 && D[y]) D[y].olay++; }); yaz({ tohum: +seed, D, konu, tur, hold: process.env.HOLD || '', basarisiz: AP.failures.length });
};
// Ay ilerletme süresi: eski ve yeni sürüm aynı süreçte, on ikişer ay sırayla
M.sure = seed => {
  const E = require('path').resolve(__dirname, '../../once'), CE = require(E + '/tests/load.cjs')(); CE.buildMapIndex(); const X = [['once', CE], ['sonra', CW]].map(([ad, C]) => ({ ad, C, s: C.newGame({ seed: +seed, leader: 'malenkov' }), ms: {} })), hr = () => Number(process.hrtime.bigint()) / 1e6;
  for (let b = 0; b < 57; b++) (b % 2 ? X.slice().reverse() : X).forEach(o => { for (let i = 0; i < 12; i++) { const t0 = hr(); o.C.Turn.advanceMonth(o.s, x => AP.autoDecide(o.C, x)); const y = Math.floor(o.C.year(o.s.t) / 10) * 10; (o.ms[y] = o.ms[y] || []).push(hr() - t0); if (o.s.phase === 'over') o.C.Turn.continueAfter(o.s); } });
  const md = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)], r = {}; Object.keys(X[0].ms).forEach(y => { r[y] = X.map(o => +md(o.ms[y]).toFixed(1)); }); const tum = X.map(o => { const a = Object.values(o.ms).map(md); return a.reduce((p, q) => p + q, 0) / a.length; }); console.log(JSON.stringify({ tohum: +seed, onyil: r, ort: tum.map(x => +x.toFixed(1)), artis: +((tum[1] / tum[0] - 1) * 100).toFixed(1) + '%' }));
};
if (!M[process.argv[2]]) { console.error('Ölçüm adı: ' + Object.keys(M).join(', ')); process.exit(2); }
M[process.argv[2]](...process.argv.slice(3));
