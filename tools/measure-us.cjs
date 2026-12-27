// V0.11.2: pasif oyunda ABD ve SSCB ekonomisinin 1989 değeri (tarih bantlarındaki ölçüyle aynı otomatik oyuncu)
// node tools/measure-us.cjs <kaynak klasörü> <tohum> [kura: başta harcanan rastgele sayı; aynı oyunun başka bir şansla hâli]
const path = require('path'), dir = process.argv[2], seed = +process.argv[3];
const CW = require(path.resolve(dir, 'tests/load.cjs'))(), AP = require(path.resolve(dir, 'tests/autoplay.cjs')), s = CW.newGame({ seed }), kura = +process.argv[4] || 0; for (let i = 0; i < kura; i++) CW.rng(s);
for (let i = 0; i < 12 * 37 && s.phase === 'play' && !(CW.year(s.t) === 1989 && CW.monthOf(s.t) === 11); i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
const kriz = x => x === undefined || x === null ? null : CW.year(x); // petrol krizlerinin yılı
const z = (s.econ.res || {}).metal; console.log(JSON.stringify({ seed, kura, yil: CW.year(s.t), us: +(s.us.gdp / 1600).toFixed(3), ratio: +(s.econ.gdp * 3.8 / s.us.gdp).toFixed(3), kriz1: kriz(s.flags.oilShock), kriz2: kriz(s.flags.oilShock2), petrol: +s.econ.oilIdx.toFixed(2), su: +s.econ.gdp.toFixed(1), eksik: z ? +(z.g * 100).toFixed(1) : null }));
