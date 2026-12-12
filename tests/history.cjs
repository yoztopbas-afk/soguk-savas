// V0.7: Tarih çizgisi testi. Pasif oyunu gerçek tarihsel değerlerle karşılaştırır.
// Kullanım: node tests/history.cjs [tohum,tohum,...]   (varsayılan 5,7,11)
// Gerçek değerler yaklaşıktır ve kaynakları farklıdır; bantlar bunu hesaba katar:
//  - SSCB/ABD GSYH oranı: Maddison (1990 uluslararası doları) ~0,33–0,38. CIA o dönem daha yüksek (1960 %49, 1975 %58) tahmin ediyordu.
//  - Nüfus (milyon): 1953 ~188, 1960 212, 1970 242, 1980 265, 1989 287 (sayımlar).
//  - ABD reel GSYH endeksi (1953 = 1): 1960 1,14 · 1970 1,74 · 1980 2,37 · 1989 3,22 (BEA, zincirleme dolar).
//  - Tahıl hasadı endeksi (1953 = 82 milyon t): 1960 1,54 · 1970 2,28 · 1980 2,30 · 1989 2,57.
//  - Sovyet büyümesi (on yıllık ortalama, CIA): 1950'ler ~%5,7 · 1960'lar ~%5 · 1970'ler ~%3 · 1980'ler ~%2.
//  - Enerji: üretim 1980'lerin ortasına kadar hızla artar, sonra yavaşlar (Batı Sibirya petrolünün tepe noktası).
const CW = require('./load.cjs')(), AP = require('./autoplay.cjs');
const seeds = (process.argv[2] || '5,7,11').split(',').map(Number);
const YEARS = [1960, 1970, 1980, 1989];
const REAL = {
  ratio: { 1960: [0.36, 0.08], 1970: [0.38, 0.08], 1980: [0.37, 0.08], 1989: [0.35, 0.09] },
  pop: { 1960: [212, 0.06], 1970: [242, 0.07], 1980: [265, 0.08], 1989: [287, 0.1] },
  us: { 1960: [1.14, 0.12], 1970: [1.74, 0.15], 1980: [2.37, 0.18], 1989: [3.22, 0.2] },
  grain: { 1960: [1.54, 0.3], 1970: [2.28, 0.3], 1980: [2.3, 0.3], 1989: [2.57, 0.3] }
};
const GROWTH = { '1953–60': [0.057, 0.02], '1960–70': [0.05, 0.02], '1970–80': [0.03, 0.015], '1980–89': [0.02, 0.015] };
const res = {};
seeds.forEach(seed => {
  const s = CW.newGame({ seed }); const g0 = s.econ.gdp, a0 = s.econ.sec.agri.out || 1, e0 = s.econ.sec.energy.out || 1; const pts = {}; const agri = {}, en = {};
  let agriAcc = 0, agriN = 0;
  for (let i = 0; i < 12 * 37 && s.phase === 'play'; i++) {
    CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
    const y = CW.year(s.t), m = CW.monthOf(s.t);
    // hasat yıl ortalaması (son 3 yıl), tek yılın oynaklığını azaltır
    if (YEARS.some(Y => y > Y - 3 && y <= Y)) { agriAcc += s.econ.sec.agri.out; agriN++; }
    if (m === 11 && YEARS.includes(y)) { pts[y] = { ratio: s.econ.gdp * 3.8 / s.us.gdp, pop: CW.Economy.pop(s), us: s.us.gdp / 1600, grain: agriAcc / agriN / a0, gdp: s.econ.gdp / g0, energy: s.econ.sec.energy.out / e0, def: s.econ.policy.defense }; agriAcc = 0; agriN = 0; }
    if (m === 11 && (y === 1985 || y === 1975)) en[y] = s.econ.sec.energy.out / e0;
  }
  pts.en75 = en[1975]; pts.en85 = en[1985]; pts.bad = AP.badNumbers(s); res[seed] = pts;
});
let fail = 0, rows = [];
const fmt = (v, d = 2) => (v === undefined ? '—' : (+v).toFixed(d));
['ratio', 'pop', 'us', 'grain'].forEach(k => YEARS.forEach(y => {
  const [ref, tol] = REAL[k][y]; const vals = seeds.map(sd => res[sd][y] ? res[sd][y][k] : NaN); const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const band = k === 'ratio' ? tol : ref * tol; const okAvg = Math.abs(avg - ref) <= band;
  // V0.8.1: ortalama yetmez; her kampanya tek tek 1,5 bant içinde olmalı
  const lone = vals.filter(v => !(Math.abs(v - ref) <= band * 1.5)).length; const ok = okAvg && !lone; if (!ok) fail++;
  rows.push([k, y, fmt(ref, k === 'pop' ? 0 : 2), fmt(avg, k === 'pop' ? 0 : 2), '±' + fmt(band, k === 'pop' ? 0 : 2), !okAvg ? 'SAPMA' : lone ? 'TEKİL SAPMA' : 'BANTTA', vals.map(v => fmt(v, k === 'pop' ? 0 : 2)).join(' / ')]);
}));
const span = { '1953–60': [null, 1960, 7], '1960–70': [1960, 1970, 10], '1970–80': [1970, 1980, 10], '1980–89': [1980, 1989, 9] };
Object.keys(GROWTH).forEach(k => {
  const [a, b, n] = span[k]; const [ref, tol] = GROWTH[k];
  const vals = seeds.map(sd => { const R = res[sd]; const ga = a ? R[a].gdp : 1; return Math.pow(R[b].gdp / ga, 1 / n) - 1; }); const avg = vals.reduce((x, y) => x + y, 0) / vals.length;
  const okAvg = Math.abs(avg - ref) <= tol, lone = vals.filter(v => !(Math.abs(v - ref) <= tol * 1.5)).length, ok = okAvg && !lone; if (!ok) fail++;
  rows.push(['büyüme', k, (ref * 100).toFixed(1) + '%', (avg * 100).toFixed(1) + '%', '±' + (tol * 100).toFixed(1), !okAvg ? 'SAPMA' : lone ? 'TEKİL SAPMA' : 'BANTTA', vals.map(v => (v * 100).toFixed(1)).join(' / ')]);
});
const shape = seeds.map(sd => { const R = res[sd]; const g1 = Math.pow(R.en85 / R[1970].energy, 1 / 15) - 1, g2 = Math.pow(R[1989].energy / R.en85, 1 / 4) - 1; return { g1, g2 }; });
const shapeOk = shape.every(x => x.g1 > 0.015 && x.g2 < x.g1); if (!shapeOk) fail++;
rows.push(['enerji', '1970–85 / 1985–89', 'hızlı / yavaş', shape.map(x => (x.g1 * 100).toFixed(1) + '% → ' + (x.g2 * 100).toFixed(1) + '%').join(', '), '', shapeOk ? 'BANTTA' : 'SAPMA', '']);
const L = ['ölçü', 'yıl', 'gerçek', 'oyun (ort.)', 'bant', 'sonuç', 'tohumlar'];
console.log(L.join(' | ')); rows.forEach(r => console.log(r.join(' | ')));
console.log('\nSavunma payı (GSYH, oyun): ' + seeds.map(sd => YEARS.map(y => fmt(res[sd][y].def * 100, 1)).join('/')).join('  ') + '  (CIA: 1970–80\'lerde ~%12–17)');
const bad = seeds.map(sd => res[sd].bad).flat();
console.log('\nDenetim: uygulanamayan karar ' + AP.failures.length + (AP.failures.length ? ' (' + AP.failures.slice(0, 5).map(f => CW.dateStr(f.t) + ' ' + f.ev + ': ' + f.msg).join('; ') + ')' : '') + ' · geçersiz sayı ' + (bad.length ? bad.slice(0, 5).join('; ') : 'yok'));
console.log('\nToplam: ' + (rows.length - fail) + ' bantta, ' + fail + ' sapma');
// V0.8.1: tek bir sapma, uygulanamayan karar ya da geçersiz sayı bile testi başarısız sayar
process.exitCode = fail > 0 || bad.length || AP.failures.length ? 1 : 0;
