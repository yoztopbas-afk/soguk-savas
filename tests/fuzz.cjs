// Rastgele kararlarla dayanıklılık testi: node tests/fuzz.cjs [tohum sayısı] [ay]
const CW = require('./load.cjs')(), AP = require('./autoplay.cjs');
const N = +process.argv[2] || 4, M = +process.argv[3] || 600;
const leaders = ['malenkov', 'khrushchev', 'beria', 'molotov'];
let errors = 0, unapplied = 0; // V0.8.2: uygulanamayan her karar test hatasıdır
for (let k = 0; k < N; k++) {
  const s = CW.newGame({ seed: 1000 + k * 77, leader: leaders[k % 4] });
  const rnd = (n) => Math.floor(CW.rng({ rng: s.t * 7919 + k * 31 + n }) * n);
  try {
    for (let i = 0; i < M && s.phase === 'play'; i++) {
      let g = 0;
      while (s.decisions.length && g++ < 30) {
        const d = s.decisions[0], o = CW.Events.options(s, d);
        let idx = rnd(o.length); if (d.ev === 'crisis_turn') idx = Math.min(idx, 2);
        const r = CW.Events.choose(s, d.id, idx); if (!r.ok) { const di = CW.Events.defaultIdx(s, d); const r2 = CW.Events.choose(s, d.id, di); if (!r2.ok) { const j = o.findIndex(x => !x.why); const r3 = j >= 0 ? CW.Events.choose(s, d.id, j) : r2; if (!r3.ok) { unapplied++; console.log('  UYGULANAMAYAN KARAR:', CW.dateStr(s.t), d.ev || d.kind, '—', r2.msg); s.decisions.shift(); } } }
      }
      if (i % 7 === 0) { // rastgele oyuncu eylemleri
        const ids = Object.keys(s.countries).filter(c => s.countries[c].alive && c !== 'SU');
        const c = ids[rnd(ids.length)];
        const acts = ['visit', 'aid', 'arms', 'embargo', 'recognize', 'kgb'];
        const ak = acts[rnd(acts.length)]; if (ak === 'kgb') { const ks = Object.keys(CW.KGB.PROGS); CW.KGB.open(s, c, ks[rnd(ks.length)], { lvl: 1 + rnd(3) }); if (rnd(4) === 0) CW.KGB.build(s, c); } else CW.Diplomacy.act(s, ak, c);
        CW.Economy.setPolicy(s, 'invest', 0.08 + rnd(15) / 100);
        if (rnd(10) === 0) CW.Politics.proposeLaw(s, Object.keys(CW.DATA.laws)[rnd(12)], rnd(3));
        if (rnd(12) === 0) { const p = CW.DATA.projects[rnd(CW.DATA.projects.length)]; CW.Science.start(s, p.id); }
        if (rnd(20) === 0) CW.Diplomacy.propose(s, { parties: ['SU', c], clauses: [{ type: 'trade', from: 'SU', to: c, lvl: 1 }, { type: 'cultural', from: 'SU', to: c }], months: 60 });
      }
      const r = CW.Turn.advance(s);
      if (i % 60 === 0) { const b = AP.badNumbers(s); if (b.length) throw new Error('Geçersiz sayı (' + CW.dateStr(s.t) + '): ' + b.slice(0, 5).join('; ')); }
      if (!r.ok && !r.blocked) break;
      if (r.partial) i--;
    }
    const badL = AP.badNumbers(s), bad = badL.length ? badL : null; // V0.8.1: gerçek sayı taraması
    console.log('tohum', 1000 + k * 77, leaders[k % 4], '→', CW.dateStr(s.t), s.phase, s.over ? s.over.type : '', 'GSYH', s.econ.gdp.toFixed(0), 'lider', CW.leader(s).name, 'rejim', CW.Politics.regime(s), bad ? 'GEÇERSİZ SAYI: ' + bad.slice(0, 5).join('; ') : 'sayılar geçerli');
    if (bad) errors++;
  } catch (e) { errors++; console.log('HATA tohum', k, CW.dateStr(s.t), e.stack.split('\n').slice(0, 3).join(' | ')); }
}
console.log('Uygulanamayan karar: ' + unapplied + ' · hatalı tohum: ' + errors);
process.exit(errors || unapplied ? 1 : 0);
