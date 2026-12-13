// Kullanım: node tools/longrun.cjs <kök> [tohumlar=3,7] [bitiş yılı=2006]; GUARD=1 ile bekçi açık
// V0.9 aşama 13: uzun kampanya ve performans raporu (tek işlem, sıralı)
const R = process.argv[2], seeds = (process.argv[3] || '3,7').split(',').map(Number), endY = +(process.argv[4] || 2006);
const CW = require(R + '/tests/load.cjs')(); CW.buildMapIndex(); const AP = require(R + '/tests/autoplay.cjs');
CW.Guard.test = process.env.GUARD === '1';
const pct = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
const out = [];
for (const seed of seeds) {
  CW.Guard.errors = [];
  const s = CW.newGame({ seed }); AP.autoDecide(CW, s); const ms = [], dec = {}; let peak = 0, slow = [];
  while (s.phase === 'play' && CW.year(s.t) < endY) {
    const t0 = process.hrtime.bigint(); CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); const d = Number(process.hrtime.bigint() - t0) / 1e6;
    ms.push(d); const y = CW.year(s.t), k = Math.floor(y / 10) * 10; (dec[k] = dec[k] || []).push(d); slow.push([d, CW.dateStr(s.t)]);
    if (s.t % 12 === 0) { const m = process.memoryUsage().heapUsed / 1048576; if (m > peak) peak = m; }
  }
  slow.sort((a, b) => b[0] - a[0]);
  const js = JSON.stringify(s), parts = Object.keys(s).map(k => [k, JSON.stringify(s[k] || null).length]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  let bad = 0; (function walk(o) { if (typeof o === 'number' && !isFinite(o)) bad++; else if (o && typeof o === 'object') for (const k in o) walk(o[k]); })(s);
  out.push({ seed, end: CW.dateStr(s.t), phase: s.phase, months: ms.length, avg: (ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1), p50: pct(ms, 0.5).toFixed(1), p90: pct(ms, 0.9).toFixed(1), p99: pct(ms, 0.99).toFixed(1),
    dec: Object.keys(dec).map(k => k + ':' + (dec[k].reduce((a, b) => a + b, 0) / dec[k].length).toFixed(1)).join(' '), slow: slow.slice(0, 3).map(x => x[1] + ' ' + x[0].toFixed(0)).join(', '),
    peakMB: peak.toFixed(0), saveKB: (js.length / 1024).toFixed(0), parts: parts.map(p => p[0] + ' ' + (p[1] / 1024).toFixed(0)).join(', '),
    alive: Object.values(s.countries).filter(c => c.alive).length, ties: Object.keys(s.ties || {}).length, progs: Object.values(s.kgb.prog || {}).reduce((a, p) => a + Object.keys(p).length, 0), wars: s.wars.length, activeWars: s.wars.filter(w => w.active).length, hist: s.history.length,
    guard: CW.Guard.errors.length, guardEx: CW.Guard.errors.slice(0, 3).map(e => JSON.stringify(e).slice(0, 120)).join(' | '), nan: bad, poles: (s.rpow && s.rpow.poles || []).join(','), leader: CW.leader(s).name, gdp: s.econ.gdp.toFixed(0) });
}
console.log('Node', process.version, require('os').cpus()[0].model, require('os').cpus().length + ' çekirdek');
