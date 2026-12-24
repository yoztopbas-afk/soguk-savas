// V0.10.3: üç kadro ayarının halef sonuçları. node tools/measure-cadre.cjs <çizgi: kolektif|teknokrat|reformist|stalin> <tohumlar: 1,2,3> [ay=360]
// Her tohumda aynı başlangıç; yalnız s.cadre değişir. Kararlar varsayılan seçenekle verilir. Çıktı: satır başına bir JSON.
const CW = require('../tests/load.cjs')();
const AP = require('../tests/autoplay.cjs'); CW.buildMapIndex();
const LAW = { kolektif: {}, teknokrat: { planning: 1, prices: 1, foreigntrade: 1, agri: 1, security: 1 }, reformist: { press: 2, participation: 2, security: 2, rights: 2, planning: 1 }, stalin: { leadership: 2, security: 0, press: 0, religion: 0, federal: 0 } };
const line = process.argv[2] || 'kolektif', seeds = (process.argv[3] || '7').split(',').map(Number), N = +(process.argv[4] || 360), Hr = CW.Heritage;
for (const seed of seeds) for (const cadre of ['loyal', 'even', 'skill']) {
  const s = CW.newGame({ seed, leader: line === 'stalin' ? 'molotov' : line === 'kolektif' ? 'malenkov' : 'khrushchev' }); Object.assign(s.laws, LAW[line]); if (cadre !== 'even') s.cadre = cadre;
  const her = []; let last = null, sum = { pct: 0, gap: 0, al: 0, adm: 0, n: 0, app: 0, sat: 0, windows: 0, kur: 0, loy: 0, kes: 0 };
  for (let i = 0; i < N && s.phase === 'play'; i++) {
    CW.Turn.advanceMonth(s, x => { sum.windows += x.decisions.length; AP.autoDecide(CW, x); }); if (s.phase !== 'play' && s.over && CW.Turn.CONTINUABLE[s.over.type]) { if (CW.Turn.cont) CW.Turn.cont(s); else s.phase = 'play'; }
    if (s.her && s.her !== last && !s.her.x20 && s.her.t === s.t || s.her && !s.her.x20 && (!last || last.t !== s.her.t)) { her.push({ y: CW.year(s.her.t), st: s.her.st, from: s.her.from, to: s.her.to, faction: s.chars[s.her.id].faction, adm: s.chars[s.her.id].sk.adm }); } last = s.her ? { t: s.her.t } : null;
    if (i >= 120 && i % 6 === 0) { const O = Hr.outlook(s), C = CW.Politics.successionCandidates(s), M = s.presidium.map(x => s.chars[x]).filter(c => c.id !== s.leaderId); if (O) { sum.n++; sum.pct += O.pct; sum.gap += C[1] ? C[0].score - C[1].score : 30; sum.al += Hr.share(s); sum.adm += M.reduce((a, c) => a + c.sk.adm, 0) / M.length; const f = CW.Line.FAC[CW.Line.cur(s)], o = Object.keys(s.factions).filter(x => f.indexOf(x) < 0); sum.app += o.reduce((a, x) => a + s.factions[x].app, 0) / o.length; sum.sat += s.partySupport; const I = Object.keys(s.inst).filter(k => s.inst[k].head && s.inst[k].head !== s.leaderId); sum.kur += I.reduce((a, k) => a + s.chars[s.inst[k].head].sk[CW.DATA.institutions[k].skill], 0) / I.length; sum.loy += M.reduce((a, c) => a + c.loyal, 0) / M.length; { const w = C.map(c => Math.exp((c.score - C[0].score) / 8)); sum.kes += 1 / w.reduce((a, b) => a + b, 0); } } }
  }
  const T1 = CW.Politics.successionCandidates(s)[0], hal = T1 ? { ad: T1.c.name, uyum: +Hr.align(s, T1.c).toFixed(2), adm: T1.c.sk.adm, ret: +Hr.odds(s, T1.c).reject.toFixed(2), surdur: +Hr.odds(s, T1.c).keep.toFixed(2) } : null; if (T1) { CW.Politics.setLeader(s, T1.c.id); hal.sonuc = s.her && s.her.t === s.t ? s.her.st : '-'; }
  const q = k => +(sum[k] / Math.max(1, sum.n)).toFixed(3);
  console.log(JSON.stringify({ line, seed, cadre, devam: q('pct'), fark: q('gap'), uyum: q('al'), yetenek: q('adm'), kurum: q('kur'), sadakat: q('loy'), halefSansi: q('kes'), otekiHizip: q('app'), parti: q('sat'), pencere: sum.windows, ay: s.t, son: CW.Line.cur(s), her, halef: hal }));
}
