// Kısa, kontrollü oynanış senaryoları (V0.2). Çalıştırma: node tests/scenarios.cjs
// Her senaryo tek tohumla, sınırlı ay sayısıyla, tek iş parçacığında çalışır. Sonuçlar tests/scenario-results.txt dosyasına yazılır.
const CW = require('./load.cjs')(), AP = require('./autoplay.cjs');
const out = [];
const ng = (seed, leader) => CW.newGame({ seed, leader: leader || 'malenkov' });
const month = (s, hook) => CW.Turn.advanceMonth(s, x => { if (hook) hook(x); AP.autoDecide(CW, x); });
const line = (s) => CW.dateStr(s.t) + ' · büyüme ' + CW.pct(s.econ.growth) + ' · yaşam std. ' + s.econ.ls.toFixed(2) + ' · memnuniyet ' + s.satisfaction.toFixed(0) + ' · parti ' + s.partySupport.toFixed(0) + ' · döviz ' + Math.round(s.econ.reserves) + ' · gerilim ' + s.tension.toFixed(0) + ' · çekicilik ' + s.culture.soft.toFixed(0) + ' · rejim: ' + CW.Politics.regime(s);
function run(name, seed, months, setup, hook) {
  out.push('## ' + name); const hdr = out.length - 1;
  const t0 = Date.now(), s = ng(seed); AP.autoDecide(CW, s); if (setup) setup(s);
  for (let i = 0; i < months && s.phase === 'play'; i++) month(s, hook);
  const ms = Date.now() - t0;
  out[hdr] = '## ' + name + ' (' + months + ' ay, ' + ms + ' ms)'; out.push('Sonuç: ' + line(s));
  return s;
}
// 1) Ekonomik reform ve refah
let s1 = run('1. Ekonomik reform ve refah', 101, 120, s => {
  Object.keys(s.factions).forEach(f => s.factions[f].app = Math.max(s.factions[f].app, 62));
  const r1 = CW.Politics.enactPackage(s, 'kosygin'); const r2 = CW.Economy.applyOption(s, 'consumer_push');
  out.push('- Reform paketi: ' + r1.msg + ' | Tüketime öncelik: ' + r2.msg);
});
out.push('- Yürürlükteki planlama: ' + CW.DATA.laws.planning.levels[s1.laws.planning] + ', fiyatlar: ' + CW.DATA.laws.prices.levels[s1.laws.prices] + ', model: ' + CW.Economy.model(s1));
// 2) Bilimsel gelişim
let s2 = run('2. Bilimsel gelişim', 202, 144, s => { CW.Economy.setPolicy(s, 'science', 0.025); s.sci.prio.space = 3; s.sci.prio.computing = 2.5; },
  s => { CW.DATA.projects.forEach(p => { if (!CW.Science.canStart(s, p.id) && s.sci.active.length < 4) CW.Science.start(s, p.id); }); });
out.push('- Tamamlanan projeler: ' + s2.sci.done.map(id => CW.Science.def(id).name).join(', '));
out.push('- Yarış: ' + Object.keys(s2.sci.race).map(k => CW.DATA.raceNames[k] + ' SSCB ' + (s2.sci.race[k].su !== null ? CW.dateStr(s2.sci.race[k].su) : '—') + ' / ABD ' + (s2.sci.race[k].us !== null ? CW.dateStr(s2.sci.race[k].us) : '—')).join('; '));
// 3) Askerî rekabet
let s3 = run('3. Askerî rekabet', 303, 96, s => { CW.Economy.setPolicy(s, 'defense', 0.18); CW.Military.setSupport(s, 'w_indochina', 1, 4); CW.Diplomacy.act(s, 'threaten', 'TUR'); });
out.push('- Savunma payı ' + CW.pct(s3.econ.policy.defense) + ', Sovyet askerî güç ' + s3.countries.SU.mil.toFixed(0) + ', ABD duruşu: ' + s3.us.posture + ', müdahale sayısı ' + s3.counters.interventions + ', kriz: ' + (s3.crisis ? s3.crisis.name : 'yok'));
// 4) Diplomatik uzlaşma
let s4 = run('4. Diplomatik uzlaşma', 404, 96, s => {
  ['IND', 'FIN', 'AUT', 'EGY', 'IDN', 'FRA'].forEach(id => CW.Diplomacy.act(s, 'visit', id));
  const a = CW.Diplomacy.propose(s, { parties: ['SU', 'IND'], clauses: [{ type: 'credit', from: 'SU', to: 'IND', amt: 300, rate: 0.025, term: 144 }, { type: 'trade', from: 'SU', to: 'IND', lvl: 2 }], months: 120 });
  const b = CW.Diplomacy.propose(s, { parties: ['SU', 'FIN'], clauses: [{ type: 'trade', from: 'SU', to: 'FIN', lvl: 2 }, { type: 'nonaggression', from: 'SU', to: 'FIN' }], months: 120 });
  const c = CW.Culture.statement(s, 'peace');
  out.push('- Hindistan teklifi: ' + a.msg + ' | Finlandiya: ' + b.msg + ' | Açıklama: ' + c.msg);
}, s => { if (s.t % 12 === 6) CW.Diplomacy.act(s, 'visit', 'USA'); });
out.push('- Yürürlükteki anlaşma: ' + s4.treaties.filter(t => t.status === 'active').length + ', ABD duruşu: ' + s4.us.posture + ', Washington\'ın güveni ' + s4.rel.USA.SU.trust.toFixed(0));
// 5) Kötü yönetim stres testi (V0.4.1: adı düzeltildi; politikalar bilerek bozuluyor)
let s5 = run('5. Stres testi: yüksek savunma, para basma, ithalat', 505, 180, s => { CW.Economy.setPolicy(s, 'defense', 0.14); CW.Economy.setPolicy(s, 'emission', 1); CW.Economy.setPolicy(s, 'consumerImports', 3); });
out.push('- Kıtlık endeksi ' + (s5.econ.shortage * 100).toFixed(0) + ', kıtlık ayı ' + s5.counters.famine + ', kriz aşamaları ' + JSON.stringify(Object.fromEntries(Object.entries(CW.Turn.suStages(s5)).map(([k, v]) => [k, +v.toFixed(2)]))) + ', faz ' + s5.phase);
// 6) Sömürü kontrolü: her ay yatırım düğmesine basmak sınırsız büyüme sağlamamalı
let s6 = run('6. Denge kontrolü: her ay yatırımı artır', 606, 180, null, s => { CW.Economy.applyOption(s, 'invest_up'); });
const g = s6.stats.slice(-60).map(x => x.gr), avg = g.reduce((a, b) => a + b, 0) / g.length;
out.push('- Son 5 yıl ortalama büyüme ' + CW.pct(avg) + ', yatırım payı ' + CW.pct(s6.econ.policy.invest) + ', kıtlık ' + (s6.econ.shortage * 100).toFixed(0) + ', yaşam std. ' + s6.econ.ls.toFixed(2) + ' (azalan getiri, kıtlık ve memnuniyet maliyeti)');
// 7) Gerçek pasif yönetim: hiçbir politika ve yasa değiştirilmez; kritik dosyalar yalnızca varsayılan seçenekle kapanır
let s7 = run('7. Gerçek pasif yönetim (politika değişikliği yok)', 707, 180);
out.push('- Politika başlangıçtakiyle aynı: ' + (JSON.stringify(s7.econ.policy) === JSON.stringify(ng(707).econ.policy) ? 'evet' : 'hayır (olay seçenekleri değiştirdi)') + '; gıda ' + s7.econ.foodBal.toFixed(2) + ', kıtlık ' + (s7.econ.shortage * 100).toFixed(0));
// V0.8.1: denetimler — uygulanamayan karar ve geçersiz sayı
const badAll = [s7].map(x => AP.badNumbers(x)).flat();
out.push('\n## Denetim\n- Uygulanamayan karar: ' + AP.failures.length + (AP.failures.length ? ' (' + AP.failures.slice(0, 5).map(f => f.ev + ': ' + f.msg).join('; ') + ')' : '') + '\n- Geçersiz sayı (senaryo 7 sonu): ' + (badAll.length ? badAll.slice(0, 5).join('; ') : 'yok'));
if (badAll.length) process.exitCode = 1;
const txt = out.join('\n'); console.log(txt); require('fs').writeFileSync(__dirname + '/scenario-results.txt', txt + '\n');
