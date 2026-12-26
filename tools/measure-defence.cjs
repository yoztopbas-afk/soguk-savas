// V0.11.2: savunma ve gerilim ölçümü. Durumları karşılaştırır; hedef sayı yoktur.
// Kullanım: node tools/measure-defence.cjs kiyas <tohum|kayıt.json> [kura=4] | tarz <tohum|kayıt.json> [kura=3]
//   kiyas: savunma %3/%9 × gerilim yüksek (65) / düşük (35) ve silah anlaşması; aynı andan 8 yıl.
//   tarz: dengeli, barışçıl (düşük savunma, her fırsatta yumuşama), sert (yüksek savunma); 1990'a kadar.
'use strict';
const CW = require('../tests/load.cjs')(), fs = require('fs'); CW.newGame({ seed: 1 });
const I = CW.Influence, D = CW.Diplomacy, [mode, src, kn] = process.argv.slice(2), K = +kn || (mode === 'kiyas' ? 4 : 3), f = (v, d) => CW.fmt(v, d === undefined ? 1 : d), avg = a => a.length ? CW.sum(a) / a.length : 0;
const dec = s => { let g = 0; while (s.decisions.length && g++ < 80) { const d = s.decisions[0]; if (!CW.Events.choose(s, d.id, CW.Events.defaultIdx(s, d)).ok) s.decisions.shift(); } };
const step = s => { dec(s); const t = s.t; let g = 0; while (s.t === t && g++ < 20 && s.phase === 'play') CW.Turn.advance(s); };
const open = () => { if (/\.json$/.test(src)) return CW.Save.deserialize(fs.readFileSync(src, 'utf8')).state; const s = CW.newGame({ seed: +src }); while (CW.year(s.t) < 1961 && s.phase === 'play') step(s); return s; };
const base = open(), near = s => Object.values(s.countries).filter(c => c.alive && s.rel[c.id] && ['econ', 'strategic', 'ally', 'dependent'].includes(c.suStatus)).map(c => c.id), rank = (s, id) => s.countries[id] && s.countries[id].alive ? D.RANK[s.countries[id].suStatus] || 0 : 0;
const lost = (s, L, prev) => near(s).length, name = /\.json$/.test(src) ? '1961 kaydı' : 'tohum ' + src;
const odds = s => { const k0 = s.crisis; s.crisis = { res: 0.5, est: 0.5, level: 3, months: 1, cause: 'x', log: [] }; const p = CW.Military.crisisOdds(s, 'negotiate', true).p; s.crisis = k0; return p; };
if (mode === 'kiyas') {
  const A = near(base), lean = A.filter(id => I.leans(base, id)), trade = A.filter(id => !lean.includes(id) && rank(base, id) < 3);
  [[0.09, 65, 0], [0.03, 65, 0], [0.09, 35, 1], [0.03, 35, 1]].forEach(([def, ten, arms]) => {
    const R = []; for (let k = 0; k < K; k++) {
      const s = CW.deep(base); for (let i = 0; i < k * 7; i++) CW.rng(s); if (arms) s.flags.armsControl = Math.max(1, s.flags.armsControl || 0); else delete s.flags.armsControl;
      const g0 = s.econ.gdp, end = s.t + 96; let gone = {}, why = []; while (s.t < end && s.phase === 'play') { s.econ.policy.defense = def; s.tension = ten; const P = A.map(id => rank(s, id)); step(s); A.forEach((id, i) => { if (rank(s, id) < P[i]) { gone[id] = 1; why.push(CW.cname(s, id) + ': ' + ((s.countries[id].flags.lostWhy || {}).why || CW.Needs.lostWhy(s, s.countries[id]) || 'SEBEPSİZ')); } }); }
      const tr = L => avg(L.filter(id => s.countries[id].alive).map(id => s.rel[id].SU.trust)); R.push({ lean: tr(lean), trade: tr(trade), gl: lean.filter(id => gone[id]).length, gt: trade.filter(id => gone[id]).length, kr: odds(s), g: (Math.pow(s.econ.gdp / g0, 1 / 8) - 1) * 100, sat: s.satisfaction, raf: (1 - s.econ.shortage) * 100, p: s.prot || 0, ph: s.phase, why });
    }
    const m = k => avg(R.map(r => r[k])); console.log(['KIYAS', name, 'savunma %' + def * 100, ten > 50 ? 'gerilim yüksek' : 'gerilim düşük + anlaşma', 'yaslanan (' + lean.length + ') güven ' + f(m('lean')) + ' giden ' + f(m('gl')), 'ticaret (' + trade.length + ') güven ' + f(m('trade')) + ' giden ' + f(m('gt')), 'pazarlık %' + f(m('kr') * 100, 0), 'büyüme %' + f(m('g'), 2), 'memnuniyet ' + f(m('sat')), 'raf %' + f(m('raf')), 'risk ' + f(m('p'), 2)].join(' | ')); if (process.env.NEDEN) console.log(R.map(r => r.why.join('; ')).join('\n'));
  });
}
if (mode === 'tarz') ['dengeli', 'barışçıl', 'sert'].forEach(m => {
  const R = []; for (let k = 0; k < K; k++) {
    const s = CW.deep(base); for (let i = 0; i < k * 7; i++) CW.rng(s); if (/\.json$/.test(src) && m === 'dengeli') s.econ.policy.defense = 0.09;
    let ten = 0, n = 0; const had = {}; while (CW.year(s.t) < 1990 && s.phase === 'play') {
      if (m === 'barışçıl') { s.econ.policy.defense = 0.035; if (s.t % 6 === 0) ['arms', 'summit', 'swap'].forEach(a => I.hotline(s, a)); }
      if (m === 'sert') s.econ.policy.defense = 0.13;
      near(s).forEach(id => { had[id] = 1; }); step(s); ten += s.tension; n++; }
    const now = near(s); R.push({ gdp: s.econ.gdp, abd: s.us.gdp, sat: s.satisfaction, raf: (1 - s.econ.shortage) * 100, net: (s.econ.treasury || 0) - (s.econ.domDebt || 0), ten: ten / n, ort: now.length, git: Object.keys(had).filter(id => !now.includes(id)).length, mil: I.milRatio(s) * 100, p: s.prot || 0, ac: s.flags.armsControl || 0, y: CW.year(s.t) });
  }
  const a = k => avg(R.map(r => r[k])); console.log(['TARZ', name, m, 'yıl ' + f(a('y'), 0), 'ekonomi ' + f(a('gdp'), 0), 'memnuniyet ' + f(a('sat')), 'raf %' + f(a('raf')), 'net para ' + f(a('net'), 0), 'gerilim ' + f(a('ten'), 0), 'ortak ' + f(a('ort'), 0) + ' giden ' + f(a('git')), 'askerî güç ABD\'nin %' + f(a('mil'), 0), 'risk ' + f(a('p'), 2), 'silah anlaşması ' + f(a('ac'))].join(' | '));
});
process.exit();
