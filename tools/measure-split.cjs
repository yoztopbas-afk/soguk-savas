// V0.11.4 bölünme ölçümü; yalnız ölçer. Kullanım:
//   node tools/measure-split.cjs say <tohum> <pasif|toprak|baris>   : oyundaki iç savaşlar nasıl bitti, bölünmeyi hangi koşul engelledi
//   node tools/measure-split.cjs akis <tohum> [destek=3]            : ayrı bölgesi olan Avrupa dışı ülkelerde iç savaşı oyunun kendi yolundan başlatır;
//     gerilla: komünist hareket, oyuncu ona verir · abd: ABD destekli isyan, oyuncu hükûmete verir · destek 0: oyuncu karışmaz
'use strict';
const CW = require('../tests/load.cjs')(), AP = require('../tests/autoplay.cjs'); CW.buildMapIndex();
const [mode, seed, x3] = process.argv.slice(2), k = +seed, L = CW.Land, Mi = CW.Military, I = CW.TUNE.land.ic, dec = x => AP.autoDecide(CW, x);
const back = (w, sd) => { let v = 0; if (w.suSide === sd) v = Math.max(v, w.suLevel); if (w.usSide === sd) v = Math.max(v, w.usLevel); Object.values(w.ext || {}).forEach(e => { if (e.side === sd) v = Math.max(v, e.lvl); }); return v; };
const engel = (s, w) => { const e = [], A = back(w, 1), B = back(w, -1), p = Mi.position(w); if (!L.part(s, w.b[0])) e.push('ayrı bölge yok'); if (A < I.dest) e.push('isyancı desteği ' + A); if (B < I.dest) e.push('hükûmet desteği ' + B); if (p < I.firm[0] || p > I.firm[1]) e.push('cephe ' + p.toFixed(2)); if (w.months < I.ay) e.push('süre ' + w.months); return e.join(', ') || '-'; };
const s = CW.newGame({ seed: k, leader: 'malenkov' }); dec(s);
if (mode === 'say') {
  const play = require('./land-plays.cjs')(CW, s)[x3 || 'pasif'], e0 = Mi.endWar;
  Mi.endWar = function (x, w, res) { const yaz = x === s && w.active && w.type === 'civil', e = yaz && engel(s, w); const r = e0.apply(this, arguments); if (yaz) console.log(['SAY', k, x3, CW.dateStr(s.t), w.name, res === 'ceasefire' ? 'berabere: ' + (w.son && w.son.k) : res === 'A' ? 'isyancı kazandı' : 'hükûmet kazandı', w.months + ' ay', e].join('|')); return r; };
  for (let i = 1; i <= 560 && s.phase === 'play'; i++) { dec(s); if (play) play(i); if (!CW.Turn.advanceMonth(s, dec).ok || s.phase === 'over' && !CW.Turn.continueAfter(s).ok) break; }
} else {
  const Y = [1962, 1968, 1975, 1981][k % 4], dz = x3 === undefined ? 3 : +x3; while (CW.year(s.t) < Y) CW.Turn.advanceMonth(s, dec);
  const run = (id, yol) => {
    const g = CW.deep(s), c = g.countries[id], n = g.wars.length; if (yol === 'gerilla') { if (c.gov === 'communist') return; c.stab = Math.min(c.stab, 0.35); CW.Regime.civilWar(g, c); }
    else { c.stab = Math.min(c.stab, 0.45); c.suStatus = 'ally'; g.us.mil = Math.max(2, g.us.mil); CW.Statesmanship.usBudget(g).cash = 500; const p = CW.pick; CW.pick = (x, a) => a.find(z => z && z.id === id) || p(x, a); try { CW.Rivals.armRebels(g); } finally { CW.pick = p; } }
    const w = g.wars[n]; if (!w || w.b.indexOf(id) < 0) return; let e = '', mA = 0, mB = 0; const c0 = L.civil; L.civil = function (x, y) { if (y === w) e = engel(x, y); return c0.apply(this, arguments); };
    for (let i = 0; i < 144 && w.active; i++) { mA = Math.max(mA, back(w, 1)); mB = Math.max(mB, back(w, -1)); if (w.suLevel < dz) Mi.act(g, w.id, w.suLevel ? 'up' : yol === 'gerilla' ? 'supA' : 'supB'); if (!w.active) break; CW.Turn.advanceMonth(g, dec); if (g.phase === 'over' && !CW.Turn.continueAfter(g).ok) break; }
    L.civil = c0; console.log(['AKIS', k, Y, 'destek ' + dz, yol, id, w.active ? 'sürüyor' : w.result === 'ceasefire' ? 'berabere: ' + w.son.k : w.result === 'A' ? 'isyancı kazandı' : 'hükûmet kazandı', w.months + ' ay', 'en çok ' + mA + '/' + mB, e || '-'].join('|'));
  };
  Object.values(s.countries).filter(c => c.alive && c.terr.length && ['SU', 'USA', 'AUS', 'CAN'].indexOf(c.id) < 0 && c.region !== 'europe' && L.part(s, c.id) && !CW.World.atWar(s, c.id)).map(c => c.id).forEach(id => { run(id, 'gerilla'); run(id, 'abd'); });
}
process.exit();
