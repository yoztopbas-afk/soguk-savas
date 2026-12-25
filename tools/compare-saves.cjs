// V0.10.5: eski sürümlerin ağacında üretilen kaydı yeni sürümde açar, özetini ve bir yıl ilerlemesini denetler.
//   node tools/compare-saves.cjs <yeni kök> <eski kök> [<eski kök> …]
const path = require('path'); const at = r => [require(path.resolve(r, 'tests/load.cjs'))(), require(path.resolve(r, 'tests/autoplay.cjs'))];
const [CW, AP] = at(process.argv[2]); let bad = 0;
process.argv.slice(3).forEach(r => {
  const [O, OA] = at(r), s = O.newGame({ seed: 101, leader: 'malenkov' }); for (let i = 0; i < 60 && s.phase === 'play'; i++) O.Turn.advanceMonth(s, x => OA.autoDecide(O, x));
  const L = CW.Save.deserialize(O.Save.serialize(s)); let ok = !!(L.ok && L.state), n = L.msg || '';
  if (ok) { const t = L.state.t, p = CW.Forecast.nextRes(L.state); ['bal', 'res', 'gr', 'shelf', 'cap'].forEach(k => CW.Advisor.breakdown(L.state, k)); for (let i = 0; i < 12; i++) CW.Turn.advanceMonth(L.state, x => AP.autoDecide(CW, x)); ok = isFinite(p) && L.state.t === t + 12; n = CW.dateStr(t) + ' → ' + CW.dateStr(L.state.t); }
  if (!ok) bad++; console.log((ok ? 'AÇILDI ' : 'AÇILMADI ') + 'V' + (O.VERSION || require(path.resolve(r, 'package.json')).version) + ' kaydı: ' + n);
});
process.exitCode = bad ? 1 : 0;
