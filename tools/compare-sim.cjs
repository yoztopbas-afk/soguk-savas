// V0.10.5: iki kaynak ağacını aynı tohum ve aynı kararlarla oynatır; aylık durum özetleri birebir aynı mı bakar.
//   node tools/compare-sim.cjs <eski kök> <yeni kök> [ay=120] [tohumlar=7,101,303]
// Yeni ağaçta her ay üst çubuğun tahmini ve bütün dökümler de çağrılır: durumu ya da rastgeleliği bozsalar özet ayrılır.
// Ayrıca döviz tahminini gerçekleşenle ve ay ilerletme süresini karşılaştırır. Fark varsa çıkış kodu 1.
const path = require('path'), { execFileSync } = require('child_process');
// Alan sırası değil içerik karşılaştırılır: bazı alanlar (ör. cumhuriyet anlaşmazlıkları) ilk okunduklarında aynı değerle oluşur
const sirali = v => JSON.stringify(v, (k, x) => k === '_rep' ? undefined : x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, q) => (o[q] = x[q], o), {}) : x);
if (process.argv[2] === '--iz') {
  const [root, seed, months, top] = [process.argv[3], +process.argv[4], +process.argv[5], process.argv[6] === '1'];
  const CW = require(path.resolve(root, 'tests/load.cjs'))(), AP = require(path.resolve(root, 'tests/autoplay.cjs'));
  const s = CW.newGame({ seed, leader: 'malenkov' }), out = { h: [], ms: 0, nx: 0, fx: [] }; AP.autoDecide(CW, s);
  const set = o => Object.keys(o).forEach(k => CW.Economy.setPolicy(s, k, o[k])), KEYS = ['bal', 'res', 'gr', 'shelf', 'sat', 'ps', 'ctl', 'cap', 'ten', 'soft'];
  for (let i = 0; i < months && s.phase === 'play'; i++) {
    if (seed !== 7) { // aynı kararlar: bütçe, ithalat, ücret, yasa, döviz yönetimi
      if (i === 6) set({ social: 0.07, invest: 0.14 }); if (i === 18) set({ consumerImports: 2, wages: 1 }); if (i === 40) CW.Politics.proposeLaw && CW.Politics.proposeLaw(s, 'agri', 1);
      if (i === 60) { set({ wages: 0, techImports: true }); CW.FX.setAuto(s, true, 0, 'balanced'); } if (i === 90) CW.FX.setAuto(s, false);
    }
    let p = null; if (top) { const t = process.hrtime.bigint(); p = CW.Forecast.nextRes(s); out.nx += Number(process.hrtime.bigint() - t) / 1e6; KEYS.forEach(k => CW.Advisor.breakdown(s, k)); CW.Forecast.nextRes(s); }
    const r0 = s.econ.reserves, t0 = process.hrtime.bigint(); CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); out.ms += Number(process.hrtime.bigint() - t0) / 1e6;
    if (p !== null) out.fx.push([p, s.econ.reserves - r0, r0]);
    out.h.push(CW.hashStr(sirali(s)) + ':' + s.rng);
  }
  out.runs = CW.Forecast.nextRuns; console.log(JSON.stringify(out)); return;
}
const [eski, yeni] = [process.argv[2], process.argv[3]], M = +(process.argv[4] || 120), seeds = (process.argv[5] || '7,101,303').split(',');
const iz = (r, s, t) => JSON.parse(execFileSync(process.execPath, [__filename, '--iz', r, s, String(M), t], { maxBuffer: 1 << 26 }).toString());
let bad = 0; const f = (v, d = 1) => v.toFixed(d);
seeds.forEach(sd => {
  const a = iz(eski, sd, '0'), b = iz(yeni, sd, '1'), i = a.h.findIndex((x, k) => x !== b.h[k]), same = i < 0 && a.h.length === b.h.length; if (!same) bad++;
  console.log(`tohum ${sd}: ${same ? 'BİREBİR AYNI' : 'AYRILDI, ay ' + (i + 1)} (${a.h.length} ay) · ay ilerletme ${f(a.ms / a.h.length, 2)} → ${f(b.ms / b.h.length, 2)} ms · tahmin ${f(b.nx / b.h.length, 2)} ms/ay, ${b.runs} hesap`);
  [[0, 60], [60, 120]].forEach(([x, y]) => { const L = b.fx.slice(x, y); if (!L.length) return; const e = L.map(v => v[0] - v[1]), ab = e.map(Math.abs).sort((p, q) => p - q), av = v => v.reduce((p, q) => p + q, 0) / v.length;
    console.log(`  döviz tahmini, ay ${x + 1}-${x + L.length}: ortalama sapma ${f(av(ab))} mn $/ay (ortanca ${f(ab[ab.length >> 1])}, en çok ${f(ab[ab.length - 1])}), yanlılık ${f(av(e))}, gerçek ort. değişim ${f(av(L.map(v => v[1])))}, ort. rezerv ${f(av(L.map(v => v[2])), 0)}, yön doğru %${f(100 * L.filter(v => v[0] * v[1] >= 0).length / L.length, 0)}`);
    if (process.env.AYRINTI) console.log('   ' + L.map((v, k) => [x + k + 1, f(v[0], 0), f(v[1], 0)].join('/')).join(' ')); });
});
process.exitCode = bad ? 1 : 0;
