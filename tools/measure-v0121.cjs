// V0.12.1 ölçümleri; yalnız GitHub'da koşar. Kullanım: node tools/measure-v0121.cjs <ad> [...]; KOK=<klasör> eski sürümü ölçer. Koşulacak satırlar tools/v0121-plan.txt içindedir.
'use strict';
const R = require('path').resolve(process.env.KOK || require('path').join(__dirname, '..')), CW = require(R + '/tests/load.cjs')(); CW.buildMapIndex(); const AP = require(R + '/tests/autoplay.cjs');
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
  { const z = CW.deep(s); CW.World.updateAllRelations(z, true); Object.keys(B).forEach(id => { const c = s.countries[id]; if (id !== 'JPN' && c && c.alive) c.relBase.SU += s.rel[id].SU.trust - z.rel[id].SU.trust; }); }
  s.countries.CHN.sov = 0.85; s.surge = null; CW.Surge.init(s); s.econ.reserves = Math.max(s.econ.reserves, 60000); Object.keys(s.countries).filter(b => s.countries[b].region === 'asia' && b !== 'CHN').slice(0, 6).forEach(b => { const r = CW.Ties.ensure(s, b, 'CHN'); if (r) r.tr = [60, 60]; });
  let b = 0; while (!CW.Pole.cur(s) && b++ < 36) ilerle(s, x => { if (x.decisions.some(d => d.ev === 'pole_birth')) return; AP.autoDecide(CW, x); }); if (!CW.Pole.cur(s)) return yaz({ tohum: +seed, yol, hata: 'doğmadı', neden: CW.Pole.check(s, 'CHN').miss });
  s.decisions = s.decisions.filter(d => d.ev !== 'pole_birth'); const o0 = yakin(s), p0 = CW.Victory.worldShare(s), g0 = s.econ.gdp, r0 = s.econ.reserves; CW.Guard.reset(); if (yol !== 'yok') CW.Pole.setPath(s, yol); let mem = 0, ger = 0, dosya = 0, pay = 0, xp = 0; const seen = new Set(), pr = s.culture.prestige;
  for (let i = 0; i < 180; i++) { if (process.env.TANI && i % 6 === 0) console.log(seed + ' ' + yol + ' ' + CW.dateStr(s.t) + ' lo' + ((CW.Pole.cur(s) || {}).lo) + ' güven' + Math.round(s.rel.CHN.SU.trust) + ' ' + P1(s, 'CHN')); ilerle(s, x => { x.decisions.forEach(d => { if (!seen.has(d.id)) { seen.add(d.id); dosya++; } }); AP.autoDecide(CW, x); }); mem += s.satisfaction / 180; ger += s.tension / 180; pay += CW.Victory.worldShare(s) / 180; xp += ((s.econ.trade || {}).exp || 0) / 180; }
  const o1 = yakin(s); yaz({ tohum: +seed, yol, pay0: +p0.toFixed(3), pay: +CW.Victory.worldShare(s).toFixed(3), payOrt: +pay.toFixed(3), gelir: +(s.econ.gdp / g0).toFixed(3), rezerv: [Math.round(r0), Math.round(s.econ.reserves)], ihracat: Math.round(xp), memnun: +mem.toFixed(1), gerilim: +ger.toFixed(1), itibar: +(s.culture.prestige - pr).toFixed(1), hizip: ['hard', 'mil', 'reform'].map(f => +(s.factions[f].app || 0).toFixed(0)).join('/'), kaybedilen: o0.filter(x => !o1.includes(x)), kazanilan: o1.filter(x => !o0.includes(x)).length, blok: CW.Pole.cur(s) ? CW.Pole.list(s) : 'söndü', dosya, bekci: CW.Guard.errors.length });
};
if (!M[process.argv[2]]) { console.error('Ölçüm adı: ' + Object.keys(M).join(', ')); process.exit(2); }
M[process.argv[2]](...process.argv.slice(3));
