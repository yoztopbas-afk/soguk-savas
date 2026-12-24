// V0.10.3.1 raf ölçümü: kıtlık neden kapanmıyor? Yalnızca ölçer; oyunun katsayılarını değiştirmez.
// Kullanım: node tools/measure-shelves.cjs <tohum> <pasif|ucret|ucretbak|ucretrefah|ucretson> [ay]
//  pasif: müdahale yok · ucret: 1960'tan sonra ücret artışı, döviz elle · ucretbak: aynı, döviz bakanlıkta (dengeli)
//  ucretrefah: bakanlıkta (refah öncelikli) ve tüketim malı ithalatı en yüksek · ucretson: ücret artışı 1960–1970 arasında, sonra durur
const [seed, mode, lim] = process.argv.slice(2);
const CW = require('../tests/load.cjs')(), AP = require('../tests/autoplay.cjs'); CW.buildMapIndex(); CW.Guard.test = true;
const MODES = ['pasif', 'ucret', 'ucretbak', 'ucretrefah', 'ucretson']; if (MODES.indexOf(mode) < 0) throw new Error('Bilinmeyen oynayış: ' + mode);
const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), E = CW.Economy, N = +lim || 456, rows = [], r2 = (x, n) => +(+x || 0).toFixed(n === undefined ? 2 : n);
if (mode === 'ucretbak' || mode === 'ucretrefah') { const r = CW.FX.setAuto(s, true, 1000, mode === 'ucretrefah' ? 'welfare' : 'balanced'); if (!r.ok) throw new Error(r.msg); }
let hi = 0, rich = 0, n = 0, sumS = 0, sumInf = 0, sumSat = 0;
for (let i = 0; i < N && s.phase === 'play'; i++) {
  const w = mode === 'pasif' || i < 84 || mode === 'ucretson' && i >= 204 ? 0 : 1;
  if (mode !== 'pasif' && s.econ.policy.wages !== w) E.setPolicy(s, 'wages', w);
  if (mode === 'ucretrefah' && i === 84) E.setPolicy(s, 'consumerImports', 3);
  CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); if (s.phase !== 'play') break;
  const e = s.econ, t = e.trade || {}, F = e.finance || {}, need = e.M / (e.kM * e.P), G = need / (1 + e.overhang);
  if (i >= 120) { n++; sumS += e.shortage; sumInf += e.inflY || 0; sumSat += s.satisfaction; if (e.shortage > 0.95) { hi++; if (e.reserves > CW.FX.floor(s) * 1.5) rich++; } }
  if (i % 24 === 23) rows.push({ yil: CW.year(s.t), kitlik: r2(e.shortage), para: r2(e.shortParts.money), gida: r2(e.shortParts.food), mal: r2(e.shortParts.goods), fazlaPara: r2(e.overhang), eksikMal: r2(Math.max(0, need - G), 0), raf: r2(G, 0), ithalMal: r2(e.consImpR, 1), ithalat$: r2(t.consImp, 0), rezerv: r2(e.reserves, 0), hedef: r2(CW.FX.floor(s), 0), cekilen: r2(e.cashBack, 1), emisyon: r2((F.emission || 0) * 12, 1), M: r2(e.M, 0), P: r2(e.P), ucret: e.policy.wages, enf: r2(e.inflY, 3), mem: r2(s.satisfaction, 0) });
}
console.log(JSON.stringify({ oynayis: mode, tohum: +seed, bitis: CW.dateStr(s.t), ortKitlik: r2(sumS / Math.max(1, n)), ortEnflasyon: r2(sumInf / Math.max(1, n), 3), ortMemnuniyet: r2(sumSat / Math.max(1, n), 1), tamKitlikAy: hi, rezervGucluykenTamKitlikAy: rich, guard: (CW.Guard.errors || []).length, gecersiz: AP.badNumbers(s).length, yillar: rows }));
