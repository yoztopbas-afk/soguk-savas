// V0.12 ölçümleri (GitHub'da koşar). Kullanım: node tools/measure-v012.cjs kriz
const R = require('path').join(__dirname, '..'), CW = require(R + '/tests/load.cjs')(); CW.buildMapIndex(); const AP = require(R + '/tests/autoplay.cjs');
const oyna = (seed, ay) => { const s = CW.newGame({ seed }); AP.autoDecide(CW, s); for (let i = 0; i < ay && s.phase === 'play'; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); return s; };
const M = {};
// 6 kriz: aynı tohum ve aynı cevap, önce her ay dosya (krizDosya.her = 1), sonra süren tutum
M.kriz = () => {
  const K = CW.TUNE.krizDosya, L = [[3, 'base_CUB', 'hotline'], [5, 'backyard_MEX', 'hotline'], [7, 'berlin', 'hold'], [11, 'base_EGY', 'hold'], [21, 'berlin', 'hotline'], [33, 'backyard_BRA', 'hold']]; let ta = 0, tb = 0, ayni = 0;
  L.forEach(([seed, neden, tutum]) => {
    const s0 = oyna(seed, 130); s0.crisis = null; s0.decisions = []; s0.flags.hotline = s0.t; s0.tension = 85; CW.Military.crisisCheck(s0, neden);
    const kos = her => {
      const s = CW.deep(s0), k = s.crisis, iz = [], neler = []; let n = 0; K.her = her;
      const cevap = x => { const d = x.decisions.filter(q => q.ev === 'crisis_turn')[0]; x.decisions = x.decisions.filter(q => q === d); if (!d) return; n++; neler.push(x.crisis.neden || (n === 1 ? 'kriz başladı' : 'aylık')); CW.Events.choose(x, d.id, CW.Events.options(x, d).findIndex(q => (tutum === 'hotline' ? /^Doğrudan hattı/ : /^Tutumu koru/).test(q.t))); };
      cevap(s); let ay = 0; for (; ay < 36 && s.phase === 'play' && s.crisis === k; ay++) { CW.Turn.advanceMonth(s, cevap); iz.push([s.rng, s.uid, s.crisis && s.crisis.level, s.tension, s.econ.gdp, s.econ.reserves, s.us.gdp]); }
      return { n, ay, iz: JSON.stringify(iz), neler, son: s.phase === 'over' ? 'nükleer savaş' : s.crisis === k ? 'sürüyor' : 'kapandı' };
    };
    const a = kos(1), b = kos(0); K.her = 0; ta += a.n; tb += b.n; if (a.iz === b.iz) ayni++;
    console.log(`tohum ${seed} ${neden} (${tutum}): ${a.ay} ay, dosya ${a.n} -> ${b.n}, sonuç ${a.son} / ${b.son}, ${a.iz === b.iz ? 'AYNI' : 'AYRILDI'}; yeni dosyalar: ${b.neler.join(' · ')}`);
  });
  console.log(`TOPLAM: 6 krizde dosya ${ta} -> ${tb}; kriz başına ${(ta / 6).toFixed(1)} -> ${(tb / 6).toFixed(1)}; aynı sonuç ${ayni}/6`); if (ayni < 6) process.exitCode = 1;
};
if (!M[process.argv[2]]) { console.error('Ölçüm adı: ' + Object.keys(M).join(', ')); process.exit(2); }
M[process.argv[2]](...process.argv.slice(3));
