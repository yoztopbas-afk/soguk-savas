// V0.10.4: büyük anların katkısı müdahalesiz oyunda tarih bantlarını kaydırıyor mu? Aynı tohumlar katkı açık ve kapalıyken koşar. Yalnız ölçer.
// Kullanım: node tools/measure-gifts.cjs <tohum,tohum,...> <acik|kapali|yalniz-kuyruk|yalniz-cin>
const [list, mod] = process.argv.slice(2), CW = require('../tests/load.cjs')(), AP = require('../tests/autoplay.cjs'); CW.buildMapIndex();
const G = CW.TUNE.mom.gift; if (mod !== 'acik') Object.keys(G).forEach(k => { if (mod !== 'yalniz-' + k) G[k] = {}; });
for (const seed of list.split(',').map(Number)) {
  const s = CW.newGame({ seed }), out = { mod, seed };
  for (let i = 0; i < 12 * 37 && s.phase === 'play'; i++) { CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); const y = CW.year(s.t); if (CW.monthOf(s.t) === 11 && [1960, 1970, 1980, 1989].includes(y)) out[y] = { us: +(s.us.gdp / 1600).toFixed(3), oran: +(s.econ.gdp * 3.8 / s.us.gdp).toFixed(3) }; }
  out.anlar = Object.entries((s.mom || { d: {} }).d).map(([k, v]) => k + ' ' + CW.year(v.t)); console.log(JSON.stringify(out));
}
