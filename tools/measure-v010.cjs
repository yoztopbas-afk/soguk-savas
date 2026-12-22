// V0.10 kampanya ölçümü (1953–2006): zincirler, ittifaklar, blok krizleri, ABD karşılığı, zaferler ve bütünlük.
// Kullanım: node tools/measure-v010.cjs <tohum> <aktif|pasif> [bakanlik|elle]   (son parametre: döviz yönetimi bakanlıkta mı)
const [seed, mode, bak] = process.argv.slice(2);
const CW = require('../tests/load.cjs')(), AP = require('../tests/autoplay.cjs'); CW.buildMapIndex(); CW.Guard.test = true;
const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), fired = {}, us = {}, wins = [], coop = {}; let n = 0, soc = 0, resMax = 0, satAt = {}, routed = 0;
if (bak) { const r = CW.FX.setAuto(s, bak === 'bakanlik', 1000, 'balanced'); if (r && r.ok === false) throw new Error(r.msg); }
const MINE = /^(cq_|bl_|coop_|heir_race|amb_|sat_crisis|poland_october|hungary_crisis|prague|sino_tension|china_reform)/;
const decide = x => { let g = 0; while (x.decisions.length && g++ < 30 && x.phase === 'play') { const d = x.decisions[0];
  if (MINE.test(d.ev || '')) { fired[d.ev] = (fired[d.ev] || 0) + 1; if (mode === 'aktif') { const o = CW.Events.options(x, d), ok = o.map((v, i) => i).filter(i => !o[i].why), i = ok[CW.hashStr(seed + '|' + (n++)) % ok.length]; if (CW.Events.choose(x, d.id, i).ok) continue; } }
  x.decisions.sort((a, b) => a === d ? -1 : b === d ? 1 : 0); const rest = x.decisions.splice(1); AP.autoDecide(CW, x); x.decisions = x.decisions.concat(rest); } };
const D = CW.Diplomacy, act = i => {
  if (i === 6) { CW.Economy.setPolicy(s, 'social', 0.08); CW.Economy.setPolicy(s, 'invest', 0.12); }
  if (i === 30 || i === 330) CW.Economy.setPolicy(s, 'defense', s.econ.policy.defense - 0.03);
  if (i % 72 === 20) { const c = ['EGY', 'IND', 'IDN', 'IRQ', 'DZA', 'SYR', 'GHA'].filter(k => s.countries[k] && s.countries[k].alive && !CW.FX.packCheck(s, k, 1000))[0]; if (c) CW.FX.pack(s, c, 1000); }
  if (i === 24) CW.KGB.build(s, 'ITA'); if (i === 40) CW.KGB.build(s, 'FRA'); if (i % 60 === 59) ['ITA', 'FRA'].forEach(k => CW.KGB.open(s, k, 'fund', { foc: 'left', lvl: 2 }));
  if (i % 40 === 39) ['FRA', 'BRD', 'GBR', 'ITA', 'IND', 'IDN', 'IRN'].forEach(k => D.propose(s, { parties: ['SU', k], clauses: [{ type: 'trade', from: 'SU', to: k, lvl: 1 }, { type: 'cultural', from: 'SU', to: k }], months: 60 }));
  if (i % 24 === 23) for (const [law, to] of [['prices', 1], ['planning', 1], ['planning', 2], ['press', 1], ['participation', 1], ['participation', 2]]) if (s.laws[law] === to - 1 && !s.pendingLaws.some(p => p.law === law) && CW.Politics.proposeLaw(s, law, to, false).ok) break;
};
for (let i = 0; i < 634; i++) {
  if (s.phase !== 'play') { const T = s.over && s.over.type; wins.push(T + '@' + CW.year(s.t)); if (!s.over || !CW.Turn.CONTINUABLE[T]) break; if (CW.Turn.cont) CW.Turn.cont(s); else s.phase = 'play'; if (s.phase !== 'play') break; }
  CW.Turn.advanceMonth(s, decide); if (s.phase === 'play' && mode === 'aktif') act(i);
  const c = s.uss && s.uss.cur; if (c) us[c.k] = (us[c.k] || 0) + 1; soc = Math.max(soc, CW.Society.stage(s)); resMax = Math.max(resMax, s.econ.reserves); if (s.t % 120 === 0) satAt[CW.year(s.t)] = Math.round(s.satisfaction);
}
const g = re => Object.entries(fired).filter(([k]) => re.test(k)).reduce((a, b) => a + b[1], 0);
console.log(JSON.stringify({ tohum: +seed, oyun: mode, doviz: bak || 'varsayilan', bitis: CW.dateStr(s.t), son: wins.join(',') || 'yok', zafer: (s.vic && s.vic.won || []).join(',') || 'yok', zincirSonucu: g(/^cq_/), ittifak: s.palli ? s.palli.n || 0 : 0, meydanOkuma: g(/^amb_challenge/), veliaht: g(/^heir_race/), blok: s.blocs ? s.blocs.log.map(l => CW.year(l.t) + ' ' + l.cid + ' ' + l.k + ' ' + l.res) : [], isBirligi: Object.keys(fired).filter(k => /^coop_/.test(k)).join(','), abdKarsiligiAy: us, toplumAsamasi: soc, memnuniyet: satAt, sonMemnuniyet: Math.round(s.satisfaction), rezerv: Math.round(s.econ.reserves), enYuksekRezerv: Math.round(resMax), guard: (CW.Guard.errors || []).length, gecersizSayi: AP.badNumbers(s).length, uygulanamayan: AP.failures.length, kayitKB: Math.round(JSON.stringify(s).length / 1024) }));
