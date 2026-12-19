// V0.9.6.1: zafer yolları ve ABD iç krizi doğal oyunda ulaşılabilir mi? Dört basit strateji botu, 1953–2006.
// Kullanım: node tools/measure-v0961.cjs <strateji> <seed>   (strateji: pasif | reform | baski | yumusama)
const CW = require('../tests/load.cjs')(); CW.buildMapIndex(); const AP = require('../tests/autoplay.cjs');
const [strat, seedS] = process.argv.slice(2), seed = +seedS || 7;
const s = CW.newGame({ seed }); AP.autoDecide(CW, s);
const E = CW.Economy, P = CW.Politics, V = CW.Victory, I = CW.Influence;
const set = (k, v) => E.setPolicy(s, k, v);
if (strat === 'reform') { set('defense', 0.06); set('social', 0.08); set('invest', 0.12); }
if (strat === 'baski') { set('defense', 0.12); set('invest', 0.12); }
if (strat === 'yumusama') { set('defense', 0.07); set('social', 0.07); }
const best = {}, stages = {}, acts = { oil: 0, kgb: 0, arms: 0, laws: 0 }; let maxW = 0;
const out = []; let won = null;
for (let i = 0; i < 634; i++) {
  if (s.phase !== 'play') { if (s.over && !won) won = s.over.type + '@' + CW.year(s.t); if (s.over && CW.Turn.CONTINUABLE[s.over.type]) { CW.Turn.cont ? CW.Turn.cont(s) : (s.phase = 'play'); } if (s.phase !== 'play') break; }
  if (s.t % 12 === 0) {
    if (strat === 'reform') {
      for (const [law, to] of [['prices', 1], ['planning', 1], ['planning', 2], ['press', 1], ['participation', 1], ['participation', 2], ['participation', 3]])
        if (s.laws[law] === to - 1 && !s.pendingLaws.some(p => p.law === law)) { const r = P.proposeLaw(s, law, to, false); if (r.ok) { acts.laws++; break; } }
    }
    if (strat === 'baski' || strat === 'reform') { if (!I.oilWeaponCheck(s)) { I.oilWeapon(s); acts.oil++; } if (!V.kgbCheck(s)) { V.kgbDeepen(s); acts.kgb++; } }
    if (strat === 'yumusama') { I.hotline(s, 'summit'); let r = I.hotline(s, 'arms'); if (!r.ok) r = CW.Diplomacy.propose(s, { parties: ['SU', 'USA'], clauses: [{ type: 'armscontrol', from: 'SU', to: 'USA' }, { type: 'cultural', from: 'SU', to: 'USA' }], months: 120 }); if (r && r.ok) acts.arms++; }
  }
  CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
  V.paths(s).forEach(p => { best[p.id] = Math.max(best[p.id] || 0, p.prog); });
  stages[(s.usc && s.usc.stage) || 0] = 1; if (strat === 'reform' && CW.year(s.t) >= 1995 && s.t % 12 === 0) acts['r' + CW.year(s.t)] = (s.vic.st.v_reform || 0) + '/' + s.satisfaction.toFixed(0) + '/' + (s.econ.growth * 100).toFixed(1); maxW = Math.max(maxW, V.worldShare(s));
  if (s.t % 120 === 0) out.push(CW.year(s.t) + ': mem ' + s.satisfaction.toFixed(0) + ', ABD/kişi ' + (E.catchNow(s) * 100).toFixed(0) + '%, dünya payı ' + (V.worldShare(s) * 100).toFixed(0) + '%, ABD büyüme ' + (s.us.growth * 100).toFixed(1) + ', gerilim ' + s.tension.toFixed(0));
}
console.log(JSON.stringify({ strat, seed, son: CW.dateStr(s.t), zafer: won || (s.vic.won.join(',') || 'yok'), enIyi: Object.fromEntries(Object.entries(best).map(([k, v]) => [k, Math.round(v * 100)])), abdAsama: Object.keys(stages).join(','), abdSonuc: s.usc && s.usc.outcome, dunyaMaks: Math.round(maxW * 100), donum: Object.keys(s.vic.ms).length, eylem: acts, yasalar: s.laws, seyir: out }));
