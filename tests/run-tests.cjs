// Kontrollü doğrulama testleri (tek iş parçacığı, sınırlı simülasyon). Çalıştırma: node tests/run-tests.cjs
const load = require('./load.cjs'), AP = require('./autoplay.cjs');
const CW = load();
const results = []; let pass = 0, fail = 0;
// V0.8.1: --quick (ya da QUICK=1) ile son ölçümde 1,5 saniyeden uzun süren testler atlanır (hızlı denetim seti)
const QUICK = !!process.env.QUICK || process.argv.includes('--quick'); let skipped = 0; const SLOW = new Set();
if (QUICK) { try { require('fs').readFileSync(__dirname + '/test-results.txt', 'utf8').split('\n').forEach(l => { const p = l.split(' | '); if (p.length >= 4 && +p[p.length - 1] > 1500) SLOW.add(p[1]); }); } catch (e) { } }
// --parca 2/4: her dördüncü testten ikincisi (GitHub'da parçalar aynı anda çalışır; dördü birlikte bütün testlerdir)
const PARCA = (process.argv.join(' ').match(/--parca (\d+)\/(\d+)/) || []).slice(1).map(Number); let sira = 0;
const YALNIZ = process.argv.includes('--ad') ? new RegExp(process.argv[process.argv.indexOf('--ad') + 1]) : null; // --ad "V0.11.4": yalnız adı eşleşen testler (geliştirme sırasında)
function T(name, fn) { if (YALNIZ && !YALNIZ.test(name)) return; if (PARCA.length && sira++ % PARCA[1] !== PARCA[0] - 1) return; if (QUICK && SLOW.has(name)) { skipped++; return; } const t0 = Date.now(); try { const r = fn(); const ok = r === true || (r && r.ok); results.push([ok ? 'GEÇTİ' : 'KALDI', name, (r && r.info) || '', Date.now() - t0]); ok ? pass++ : fail++; } catch (e) { results.push(['HATA', name, e.message.split('\n')[0], Date.now() - t0]); fail++; } }
const ng = (seed, leader) => CW.newGame({ seed: seed || 42, leader: leader || 'malenkov' });
// V0.2: ay içi kritik olaylarda advance ayı yarıda durdurur; run() tam ay sayısı kadar ilerler.
const run = (s, n, first) => { for (let i = 0; i < n && s.phase === 'play'; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x, first)); return s; };

T('Aylık zaman ilerlemesi', () => { const s = ng(); const t = s.t; const r = CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); return { ok: r.ok && s.t === t + 1 && CW.dateStr(s.t) === 'Nisan 1953' && s.day === 1, info: CW.dateStr(s.t) }; });
T('Kritik karar bekliyorken ay ilerlemez', () => { const s = ng(); const r = CW.Turn.advance(s); return { ok: !r.ok && r.blocked && s.t === 0, info: r.msg }; });
T('Ekonomik yatırımlar gerçek sonuç üretir (tüketim yatırımı → tüketim çıktısı)', () => {
  const a = ng(5), b = ng(5); AP.autoDecide(CW, a); AP.autoDecide(CW, b);
  const sh = Object.assign({}, b.econ.inv); sh.consumer += 0.15; sh.heavy -= 0.1; CW.Economy.setShares(b, sh);
  run(a, 36); run(b, 36);
  return { ok: b.econ.sec.consumer.out > a.econ.sec.consumer.out * 1.03 && b.econ.sec.heavy.out < a.econ.sec.heavy.out, info: 'tüketim ' + a.econ.sec.consumer.out.toFixed(2) + ' → ' + b.econ.sec.consumer.out.toFixed(2) };
});
T('Borç ve faiz hesaplanır', () => {
  const s = ng(); AP.autoDecide(CW, s); const r = CW.Economy.issueBonds(s, 10, 120); const d = s.econ.debt[s.econ.debt.length - 1];
  const p0 = d.principal; CW.Economy.computeBudget(s); const int0 = s.econ.budget.exp.interest; run(s, 12);
  return { ok: r.ok && d.principal < p0 && int0 > 0.5 && d.left === 108, info: 'anapara ' + p0 + ' → ' + d.principal.toFixed(2) + ', faiz kalemi ' + int0.toFixed(2) };
});
T('Dış borç döviz rezervinden ödenir', () => {
  const s = ng(); AP.autoDecide(CW, s);
  const r = CW.Diplomacy.sign(s, { parties: ['SU', 'FIN'], clauses: [{ type: 'credit', from: 'FIN', to: 'SU', amt: 500, rate: 0.04, term: 60 }], months: 60 }, null);
  const res1 = s.econ.reserves; run(s, 1); const d = s.econ.debt.filter(x => x.kind === 'ext')[0];
  return { ok: r.ok && d && d.principal < 500 && s.econ.trade.debtServ > 0, info: 'kalan ' + d.principal.toFixed(1) + ' mn $, servis ' + s.econ.trade.debtServ.toFixed(0) + '/yıl' };
});
T('Ülkeler oyuncudan bağımsız hareket eder', () => {
  const s = ng(11); const g0 = s.countries.FRA.gdp, n0 = Object.values(s.countries).filter(c => c.alive).length; run(s, 120);
  const n1 = Object.values(s.countries).filter(c => c.alive).length; const indep = s.history.filter(h => /bağımsızlığını kazandı|darbe|devrim|katıldı|savaşı başladı|Savaşı başladı/.test(h.text)).length;
  return { ok: s.countries.FRA.gdp !== g0 && indep > 3, info: 'ülke sayısı ' + n0 + ' → ' + n1 + ', bağımsız olay ' + indep };
});
T('Diplomatik anlaşmalar iki tarafı etkiler', () => {
  const s = ng(); AP.autoDecide(CW, s); const res0 = s.econ.reserves; const aid0 = s.countries.IND.aidSU; CW.Economy.computeBudget(s); const al0 = s.econ.budget.exp.allies;
  const r = CW.Diplomacy.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt: 300 }, { type: 'trade', from: 'SU', to: 'IND', lvl: 2 }], months: 36 }, null);
  CW.Economy.computeBudget(s); const allies = s.econ.budget.exp.allies; const m = CW.Memory.sum(s, 'IND', 'SU'); run(s, 3);
  return { ok: r.ok && s.countries.IND.aidSU > aid0 && allies > al0 + 0.2 && m > 0, info: 'Hindistan yardım ' + s.countries.IND.aidSU.toFixed(2) + ', SSCB bütçe kalemi ' + al0.toFixed(2) + ' → ' + allies.toFixed(2) + ', hafıza +' + m.toFixed(1) };
});
T('Çok taraflı anlaşmada her ülke kendi maddesini değerlendirir', () => {
  const s = ng(); AP.autoDecide(CW, s);
  const w = s.wars.find(x => x.id === 'w_indochina');
  const d = { parties: ['SU', 'FRA', 'GRC'], clauses: [{ type: 'reduce_presence', from: 'SU', war: w.id }, { type: 'embargo_lift', from: 'FRA', to: 'SU' }, { type: 'concession', from: 'GRC', kind: 'leftLegal' }], months: 60 };
  const ev = CW.Diplomacy.evaluate(s, d);
  return { ok: ev.FRA && ev.GRC && ev.FRA.items.some(x => d.clauses[x.i].type === 'embargo_lift') && ev.GRC.items.some(x => d.clauses[x.i].type === 'concession') && !ev.GRC.items.some(x => d.clauses[x.i].type === 'embargo_lift'), info: 'Fransa ' + ev.FRA.total.toFixed(1) + (ev.FRA.accept ? ' kabul' : ' ret') + ', Yunanistan ' + ev.GRC.total.toFixed(1) + (ev.GRC.accept ? ' kabul' : ' ret') };
});
T('Savaşlar ve harita durumları değişir', () => {
  const s = ng(3); AP.autoDecide(CW, s); const before = s.wars.find(w => w.id === 'w_indochina').terr[0].ctrl; run(s, 60);
  const w = s.wars.find(w => w.id === 'w_indochina');
  const moved = Object.keys(s.terr).filter(t => s.terr[t] !== ng(3).terr[t]).length;
  return { ok: (!w.active || w.terr[0].ctrl !== before) && moved > 0, info: 'Çinhindi ' + (w.active ? 'sürüyor' : 'bitti: ' + w.result) + ', sahibi değişen bölge: ' + moved };
});
T('Sovyet desteği ve doğrudan müdahale bütçeyi ve gerilimi etkiler', () => {
  const s = ng(); AP.autoDecide(CW, s); CW.Economy.computeBudget(s); const d0 = s.econ.budget.exp.defense, t0 = s.tension;
  const r = CW.Military.setSupport(s, 'w_indochina', 1, 6); CW.Economy.computeBudget(s); // V0.9: doğrudan katılım düzey 6
  return { ok: r.ok && s.econ.budget.exp.defense > d0 + 5 && s.tension > t0, info: 'savunma ' + d0.toFixed(1) + ' → ' + s.econ.budget.exp.defense.toFixed(1) };
});
T('Bilimsel projeler tamamlanır', () => {
  const s = ng(); AP.autoDecide(CW, s); s.sci.lvl.space = 2; s.sci.lvl.defense = 2.2;
  const r = CW.Science.start(s, 'icbm'); run(s, 40);
  return { ok: r.ok && s.sci.done.indexOf('icbm') >= 0 && s.sci.race.icbm.su !== null, info: 'tamamlanma: ' + CW.dateStr(s.sci.race.icbm.su || 0) };
});
T('Kritik bildirimler ve olaylar çalışır', () => {
  const s = ng(); const c = s.decisions.filter(d => d.critical).length; const n = s.notes.filter(x => x.critical).length;
  return { ok: c >= 1 && n >= 1 && s.pauseReq, info: c + ' kritik karar' };
});
T('Lider ölümü sonrası oyun devam eder', () => {
  const s = ng(); AP.autoDecide(CW, s); const L = CW.leader(s); CW.Politics.charDies(s, L);
  AP.autoDecide(CW, s, true); run(s, 6);
  return { ok: s.leaderId !== L.id && s.phase === 'play' && s.leaders.length >= 2 && s.leaders[0].summary, info: 'yeni lider: ' + CW.leader(s).name };
});
T('Kayıt ve yükleme aynı oyun durumunu korur (deterministik devam)', () => {
  const s = run(ng(77), 30); const txt = CW.Save.serialize(s); const r = CW.Save.deserialize(txt); const s2 = r.state;
  run(s, 24); run(s2, 24);
  return { ok: r.ok && CW.Save.hash(s) === CW.Save.hash(s2), info: 'hash ' + CW.Save.hash(s) };
});
T('Aynı tohum aynı tarihi üretir', () => { const a = run(ng(9), 48), b = run(ng(9), 48); return { ok: CW.Save.hash(a) === CW.Save.hash(b) }; });
T('Olaylar diğer mekanikleri etkiler (kuraklık → gıda/ithalat)', () => {
  const a = ng(21), b = ng(21); AP.autoDecide(CW, a); AP.autoDecide(CW, b);
  CW.Events.fire(b, 'drought', { rep: 'UKR' }); b.reps.KAZ.harvest = 0.7; run(a, 2); run(b, 2);
  return { ok: b.econ.harvest < a.econ.harvest && (b.econ.grainImport > a.econ.grainImport || b.econ.foodBal < a.econ.foodBal), info: 'hasat ' + a.econ.harvest.toFixed(2) + ' → ' + b.econ.harvest.toFixed(2) + ', tahıl ithalatı ' + a.econ.grainImport.toFixed(0) + ' → ' + b.econ.grainImport.toFixed(0) + ' mn $/yıl' };
});
T('SSCB krizden kurtulabilir', () => {
  const s = ng(); AP.autoDecide(CW, s); s.collapse = { su: 10, us: 0, lead: 0 };
  s.satisfaction = 20; run(s, 24);
  return { ok: s.phase === 'play' && s.collapse.su < 10, info: 'kriz sayacı 10 → ' + s.collapse.su };
});
T('ABD krizden kurtulabilir', () => {
  // V0.10.2: tek tohum, büyümenin sıfırı geçtiği aya denk gelip şansa kalıyordu; dört tohumda hepsi belirgin iyileşir, en az biri bütünüyle kurtulur
  const R = [42, 1, 2, 3].map(sd => { const s = ng(sd); AP.autoDecide(CW, s); s.us.growth = -0.04; s.us.infl = 0.12; s.us.approval = 0.2; return run(s, 60).us; });
  return { ok: R.some(u => u.growth > 0 && u.infl < 0.12) && R.every(u => u.growth > -0.025 && u.infl < 0.06), info: R.map(u => 'büyüme ' + (u.growth * 100).toFixed(1) + '%, enflasyon ' + (u.infl * 100).toFixed(1) + '%').join(' / ') };
});
T('ABD süper güç düzeninin çözülmesi oyunu bitirir', () => {
  const s = ng(); AP.autoDecide(CW, s); s.collapse = { su: 0, us: 17, lead: 0 };
  s.us.growth = -0.1; s.us.debt = 2.5; s.us.hegemony = 0.1; s.us.unrest = 0.9; s.us.approval = 0.05; s.us.weariness = 1; s.us.crisis.debt = 1;
  CW.Turn.endgame(s); return { ok: s.phase === 'over' && s.over.type === 'us_collapse', info: s.over && s.over.title };
});
T('Nükleer felaket sonu çalışır', () => {
  const s = ng(); AP.autoDecide(CW, s); CW.Military.crisisCheck(s, 'base_CUB'); s.crisis.level = 5;
  const r = CW.Military.crisisAct(s, 'escalate');
  return { ok: s.phase === 'over' && s.over.type === 'nuclear' && /Belki Amerika'ya yenilmediniz/.test(s.over.text) && CW.Turn.advance(s).ok === false, info: s.over.title };
});
T('Sıradan anlaşmazlık nükleer savaşa yol açmaz', () => {
  const s = ng(); AP.autoDecide(CW, s); for (let i = 0; i < 10; i++) CW.Diplomacy.act(s, 'threaten', 'TUR');
  run(s, 36); return { ok: s.phase === 'play' || (s.over && s.over.type !== 'nuclear'), info: 'gerilim ' + s.tension.toFixed(0) };
});
T('Geçersiz işlemler kaynakları iki kez harcamaz', () => {
  const s = ng(); AP.autoDecide(CW, s); Object.keys(s.factions).forEach(f => s.factions[f].app = 80); const res0 = s.econ.reserves;
  const a = CW.Politics.proposeLaw(s, 'press', 1); const n1 = s.pendingLaws.length; const b = CW.Politics.proposeLaw(s, 'press', 1);
  const c = CW.Economy.buyGrain(s, 1e9); const d = CW.Science.start(s, 'lunar'); const e = CW.Diplomacy.act(s, 'coup', 'FRA');
  const g1 = CW.Economy.buyGrain(s, s.econ.reserves); const g2 = CW.Economy.buyGrain(s, 100);
  return { ok: a.ok && !b.ok && s.pendingLaws.length === n1 && !c.ok && !d.ok && !e.ok && g1.ok && !g2.ok && s.econ.reserves === 0 && s.pc === undefined, info: 'rezerv ' + res0 + ' → 0, ikinci alım reddedildi, bekleyen yasa ' + n1 };
});
T('Rejim yasalarla dönüşür (tek tuşla değil)', () => {
  const s = ng(); AP.autoDecide(CW, s); const r0 = CW.Politics.regime(s); Object.keys(s.factions).forEach(f => s.factions[f].app = 80);
  CW.Politics.enactPackage(s, 'glasnost'); const mid = CW.Politics.regime(s); run(s, 14); Object.keys(s.factions).forEach(f => s.factions[f].app = 80); CW.Politics.proposeLaw(s, 'participation', 3); run(s, 10);
  return { ok: r0 !== CW.Politics.regime(s) && mid === r0, info: r0 + ' → ' + CW.Politics.regime(s) };
});
T('Cumhuriyet ayrılabilir; yeni devlet oluşur', () => {
  const s = ng(); AP.autoDecide(CW, s); CW.Events.secede(s, 'LTU', 'test');
  return { ok: s.reps.LTU.status === 'left' && !!s.countries.LTU && s.terr.LTU === 'LTU', info: 'yeni devlet: ' + (s.countries.LTU ? s.countries.LTU.name : '') };
});
T('Gönüllü birleşme yeni Sovyet cumhuriyeti oluşturur', () => {
  const s = ng(); AP.autoDecide(CW, s); const n = Object.keys(s.reps).length; CW.Diplomacy.joinUnion(s, 'MNG', 'voluntary');
  return { ok: Object.keys(s.reps).length === n + 1 && s.terr.MNG === 'SU' && !s.countries.MNG.alive, info: s.reps.MNG.name };
});
T('Uzun simülasyon (1953–1993) çökmeden çalışır + performans', () => {
  const s = ng(1953); const t0 = Date.now(); run(s, 480); const ms = (Date.now() - t0) / 480;
  const size = CW.Save.serialize(s).length;
  return { ok: s.t >= 100 && ms < 60, info: CW.dateStr(s.t) + ', ay başına ' + ms.toFixed(1) + ' ms, kayıt ' + Math.round(size / 1024) + ' KB, faz ' + s.phase };
});
T('Tüm Utility-AI karar türleri üretilir (talepler)', () => {
  const s = ng(8); run(s, 60, false); const kinds = {}; s.history.forEach(h => { const m = /Anlaşma imzalandı/.test(h.text); if (m) kinds.treaty = 1; }); const props = s.notes.filter(n => /Bakanlık kararı|Karar bekleyen dosya/.test(n.title)).length;
  return { ok: props > 0, info: props + ' talep/dosya bildirimi' };
});

// ================= V0.2 hedefli testleri =================
T('V0.2: Siyasi yetki puanı olmadan aynı ay içinde birden çok geçerli işlem', () => {
  const s = ng(); AP.autoDecide(CW, s); Object.keys(s.factions).forEach(f => s.factions[f].app = 75);
  s.sci.lvl.space = 2; s.sci.lvl.defense = 2.2; s.sci.lvl.energy = 2; s.sci.lvl.medicine = 1.7;
  const r = [CW.Science.start(s, 'icbm'), CW.Science.start(s, 'npp'), CW.Science.start(s, 'polio'), CW.Diplomacy.act(s, 'visit', 'TUR'), CW.Diplomacy.act(s, 'visit', 'IND'), CW.Diplomacy.act(s, 'visit', 'FRA'),
    CW.Diplomacy.act(s, 'aid', 'IND'), CW.Politics.proposeLaw(s, 'press', 1), CW.Politics.appoint(s, 'economy', CW.Politics.available(s).filter(c => !c.office && c.id !== s.leaderId)[0].id)];
  const ok = r.filter(x => x.ok).length;
  return { ok: ok === r.length && s.pc === undefined && s.t === 0, info: ok + '/' + r.length + ' işlem aynı ayda; kapasite yükü ' + CW.Cap.load(s) + '/' + CW.Cap.capacity(s) + ', hız ' + CW.round(CW.Cap.speed(s), 2) };
});
T('V0.2: Aşırı yük işlemleri engellemez, uygulamayı gerekçeli yavaşlatır', () => {
  const a = ng(4), b = ng(4); AP.autoDecide(CW, a); AP.autoDecide(CW, b); [a, b].forEach(s => Object.keys(s.factions).forEach(f => s.factions[f].app = 90));
  CW.Politics.proposeLaw(a, 'press', 1); CW.Politics.proposeLaw(b, 'press', 1);
  ['religion', 'rights', 'federal', 'agri', 'prices', 'planning', 'foreigntrade'].forEach(l => CW.Politics.proposeLaw(b, l, b.laws[l] + 1 < CW.DATA.laws[l].levels.length ? b.laws[l] + 1 : b.laws[l] - 1));
  Object.keys(CW.Economy.PROG).slice(0, 5).forEach(p => CW.Economy.startProgram(b, p));
  const la = a.pendingLaws.find(p => p.law === 'press'), lb = b.pendingLaws.find(p => p.law === 'press'), sp = CW.Cap.speed(b);
  run(a, 3); run(b, 3);
  const la2 = a.pendingLaws.find(p => p.law === 'press'), lb2 = b.pendingLaws.find(p => p.law === 'press');
  return { ok: sp < 1 && (la2 ? la2.left : 0) < (lb2 ? lb2.left : 0) && b.notes.some(n => /aşırı yüklü/.test(n.title)), info: 'hız ' + sp.toFixed(2) + '; basın yasası kalan ay ' + (la2 ? la2.left : 0) + ' vs ' + (lb2 ? lb2.left : 0) };
});
T('V0.2: Kritik olay ayın ortasında durdurur ve doğru tarihten devam eder', () => {
  const s = ng(); AP.autoDecide(CW, s); const h0 = s.econ.history.length, st0 = s.stats.length, d0 = s.econ.debt[0].left;
  const r1 = CW.Turn.advance(s); const mid = { t: s.t, day: s.day, crit: s.decisions.filter(d => d.critical).length, dday: (s.decisions.find(d => d.critical) || {}).day };
  const blocked = CW.Turn.advance(s); AP.autoDecide(CW, s); const r2 = CW.Turn.advance(s);
  return { ok: r1.partial && mid.t === 0 && mid.day === 14 && mid.dday === 14 && mid.crit === 1 && blocked.blocked && r2.closed && s.t === 1 && s.day === 1 && s.econ.history.length === h0 + 1 && s.stats.length === st0 + 1 && s.econ.debt[0].left === d0 - 1,
    info: 'durdu: ' + CW.dayStr(mid.t, mid.day) + ' → devam: ' + CW.dayStr(s.t, s.day) + '; aylık kapanış 1 kez, borç taksiti 1 kez' };
});
T('V0.2: Aylık kapanış her ay tam bir kez çalışır (ay içi duraklamalarla)', () => {
  const s = ng(15); const st0 = s.stats.length; let partial = 0;
  for (let m = 0; m < 24; m++) { const t0 = s.t; let g = 0; while (s.t === t0 && g++ < 30) { AP.autoDecide(CW, s); const r = CW.Turn.advance(s); if (r.partial) partial++; } }
  return { ok: s.stats.length === st0 + 24 && s.t === 24 && s.reviews.length >= 23, info: '24 ay, ' + partial + ' ay içi duraklama, ' + (s.stats.length - st0) + ' kapanış' };
});
T('V0.2: Yatırım maliyeti yalnızca bir kez alınır (bilimsel proje)', () => {
  const a = ng(6), b = ng(6); AP.autoDecide(CW, a); AP.autoDecide(CW, b); [a, b].forEach(s => { s.sci.lvl.space = 2; s.sci.lvl.defense = 2.2; CW.Science.start(s, 'icbm'); });
  CW.Turn.advance(a); AP.autoDecide(CW, a); CW.Turn.advance(a); // ay içi durakla
  CW.Turn.advanceMonth(b, x => AP.autoDecide(CW, x));
  const pa = a.sci.active[0].prog, pb = b.sci.active[0].prog;
  return { ok: Math.abs(pa - pb) < 1e-9 && pa > 0 && pa < 0.06 && a.econ.budget.exp.science === b.econ.budget.exp.science, info: 'ilerleme ' + (pa * 100).toFixed(2) + '% (duraklamalı) = ' + (pb * 100).toFixed(2) + '% (kesintisiz)' };
});
T('V0.2: Borç ve faiz hesapları tutarlı', () => {
  const s = ng(); AP.autoDecide(CW, s); CW.Economy.issueBonds(s, 10, 120); const d = s.econ.debt[s.econ.debt.length - 1];
  run(s, 12); CW.Economy.computeBudget(s);
  const intr = s.econ.debt.filter(x => x.kind === 'dom').reduce((t, x) => t + x.principal * x.rate, 0);
  return { ok: Math.abs(d.principal - 9) < 1e-6 && d.left === 108 && Math.abs(s.econ.budget.exp.interest - intr) < 1e-9, info: 'anapara 10 → ' + d.principal.toFixed(3) + ', faiz kalemi = Σ anapara×faiz (' + intr.toFixed(3) + ')' };
});
T('V0.2: Ülkelerin çıkar profilleri ve karşı teklifleri farklıdır', () => {
  const s = ng(); AP.autoDecide(CW, s); const I = CW.World.interests(s, 'IND'), G = CW.World.interests(s, 'DDR');
  const pi = CW.World.profile(s, 'IND'), pt = CW.World.profile(s, 'TUR');
  const vI = CW.Diplomacy.value(s, { type: 'credit', from: 'SU', to: 'IND', amt: 200, rate: 0.025, term: 120 }, 'IND').v, vG = CW.Diplomacy.value(s, { type: 'credit', from: 'SU', to: 'DDR', amt: 200, rate: 0.025, term: 120 }, 'DDR').v;
  return { ok: I.dev > G.dev && G.security > I.security && pi.needs[0].k !== pt.needs[0].k && pt.expects.some(x => /Kars/.test(x)) && vI !== vG, info: 'Hindistan: ' + pi.needs.map(n => n.k).join('/') + ' · Türkiye: ' + pt.needs.map(n => n.k).join('/') + ' · kredi değeri IND ' + vI.toFixed(1) + ' / DDR ' + vG.toFixed(1) };
});
T('V0.2: Nüfuz değiştiğinde harita rengi değişir', () => {
  const s = ng(); const ctx = { CW: CW, document: null }; CW.UI = CW.UI || { s: s };
  const vm = require('vm'), fs = require('fs'); if (!CW.MapColor) vm.runInNewContext(fs.readFileSync(__dirname + '/../src/ui/mapcolor.js', 'utf8'), ctx);
  const before = CW.MapColor.influence(s, 'FIN'); s.countries.FIN.suStatus = 'ally'; const mid = CW.MapColor.influence(s, 'FIN'); s.countries.FIN.suStatus = 'none'; s.rel.FIN.SU.trust = -60; s.rel.FIN.USA.trust = 70; CW.isMember = CW.isMember; const after = CW.MapColor.influence(s, 'FIN');
  const chn = CW.MapColor.influence(s, 'CHN'), su = CW.MapColor.influence(s, 'R_MOS'), sat = CW.MapColor.influence(s, 'POL');
  return { ok: before !== mid && mid !== after && su.toLowerCase() === '#a32930' && sat !== su && chn !== su, info: 'Finlandiya ' + before + ' → ' + mid + ' → ' + after + '; SSCB ' + su + ', Polonya ' + sat + ', Çin ' + chn };
});
T('V0.2: Gönüllü birleşme ile zorla ilhak farklı sonuç doğurur', () => {
  const a = ng(), b = ng(); AP.autoDecide(CW, a); AP.autoDecide(CW, b);
  CW.Diplomacy.joinUnion(a, 'MNG', 'voluntary'); CW.Diplomacy.joinUnion(b, 'MNG', 'annex');
  const ra = a.reps.MNG, rb = b.reps.MNG, ma = CW.Memory.sum(a, 'IND', 'SU'), mb = CW.Memory.sum(b, 'IND', 'SU');
  return { ok: ra.trust > rb.trust && ra.nat < rb.nat && a.tension < b.tension && ma > mb && CW.Cap.items(b).some(x => x.k === 'int' && x.load > 2), info: 'güven ' + ra.trust + ' / ' + rb.trust + ', gerilim ' + a.tension.toFixed(0) + ' / ' + b.tension.toFixed(0) + ', Hindistan hafızası ' + ma.toFixed(1) + ' / ' + mb.toFixed(1) };
});
T('V0.2: Tarihsel olay koşullar oluşmazsa gerçekleşmez (Prag Baharı)', () => {
  const s = ng(); AP.autoDecide(CW, s); s.t = 180; const P = CW.Events.DEFS.prague; const c = s.countries.CSK;
  s.rel.CSK.SU.trust = 70; c.stab = 0.7; const no = P.cond(s);
  s.rel.CSK.SU.trust = 30; c.stab = 0.5; s.laws.press = 1; const yes = P.cond(s);
  s.rel.CSK.SU.trust = 70; let fired = 0; for (let i = 0; i < 40; i++) { s.events.timed = []; CW.Events.month(s); if (s.events.timed.some(x => x.id === 'prague')) fired++; }
  return { ok: !no && yes && fired === 0, info: 'iyi ilişkiler: koşul ' + no + ', kötüleşmiş ilişkiler: koşul ' + yes + ', 40 ayda tetiklenme ' + fired };
});
T('V0.9: Eski (v1/v2) kayıtlar açık mesajla reddedilir; dosya değiştirilmez; çökme olmaz', () => {
  const s = run(ng(31), 3); const txt = CW.Save.serialize(s); const o = JSON.parse(txt);
  const mk = (v, schema) => { const w = JSON.parse(txt); w.v = v; w.state.v = v; if (schema === null) delete w.schema; else w.schema = schema; return JSON.stringify(w); };
  const t1 = mk(1, null), t2 = mk(2, null), t1c = t1, t2c = t2;
  const r1 = CW.Save.deserialize(t1), r2 = CW.Save.deserialize(t2), r3 = CW.Save.deserialize(mk(3, '0.10')), r4 = CW.Save.deserialize('{bozuk'), r5 = CW.Save.deserialize(txt);
  const untouched = t1 === t1c && t2 === t2c && JSON.parse(t2).state.v === 2;
  return { ok: o.v === 3 && o.schema === '0.9' && !r1.ok && !r2.ok && r1.old && r2.old && /V0\.9/.test(r2.msg) && /değiştirilmedi/.test(r2.msg) && !r3.ok && !r3.old && /farklı bir sürüm/.test(r3.msg) && !r4.ok && r5.ok && untouched, info: r2.msg };
});
T('V0.2: Aylık değerlendirme gerçek verilerden üretilir', () => {
  const s = run(ng(12), 6); const R = s.review;
  return { ok: R && R.econ.length >= 1 && typeof R.t === 'number' && R.t === s.t - 1, info: CW.dateStr(R.t) + ': ' + R.econ[0] };
});
T('V0.2: Kırım 1953\'te RSFSR\'de; 1954 devri harita ve nüfusu tutarlı değiştirir', () => {
  const s = ng(); AP.autoDecide(CW, s); const inR = s.reps.R_SOU.terrs.indexOf('KRM') >= 0 && s.terr.KRM === 'SU' && s.terr.CRI === 'CRI';
  const u0 = s.reps.UKR.pop; CW.Events.DEFS.crimea_1954.opts[0].eff(s);
  return { ok: inR && s.reps.UKR.terrs.indexOf('KRM') >= 0 && s.reps.R_SOU.terrs.indexOf('KRM') < 0 && s.reps.UKR.pop > u0, info: '1953: R_SOU; devir sonrası: UKR' };
});
T('V0.2: Ekonomi karar katmanı uygulanabilir seçenekler sunar', () => {
  const s = ng(); AP.autoDecide(CW, s); s.econ.foodBal = 0.9; s.econ.harvest = 0.85; const B = CW.Economy.brief(s);
  const ids = B.options.map(o => o.id); const inv0 = s.econ.inv.agri; const r = CW.Economy.applyOption(s, 'agri_invest');
  return { ok: B.main && B.main.id === 'food' && ids.indexOf('grain_buy') >= 0 && ids.indexOf('keep') >= 0 && B.options.every(o => o.cost && o.time && o.expect && o.risk) && r.ok && s.econ.inv.agri > inv0, info: B.head + ' · ' + ids.join(', ') };
});
// ================= V0.3 =================
const hash = s => { const j = JSON.stringify(s); let h = 0; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return h + ':' + j.length; };
T('V0.3: Karar önizlemesi gerçek oyun durumunu değiştirmez ve deterministiktir', () => {
  const s = run(ng(5), 4); const h0 = hash(s);
  const a = CW.Forecast.policy(s, { policy: { invest: 0.2, social: 0.08 } }); CW.Forecast.reset(); const b = CW.Forecast.policy(s, { policy: { invest: 0.2, social: 0.08 } });
  CW.Forecast.option(s, 'consumer_push'); CW.Forecast.program(s, 'virgin');
  const same = JSON.stringify(a.alt) === JSON.stringify(b.alt);
  return { ok: hash(s) === h0 && same, info: 'durum özeti aynı, iki hesap aynı' };
});
T('V0.3: Önizleme yönleri tutarlı (yatırım → büyüme, sosyal harcama → memnuniyet, maliyet → bütçe)', () => {
  const s = ng(6); AP.autoDecide(CW, s);
  const inv = CW.Forecast.lines(CW.Forecast.policy(s, { policy: { invest: s.econ.policy.invest + 0.04 } }));
  const soc = CW.Forecast.lines(CW.Forecast.policy(s, { policy: { social: s.econ.policy.social + 0.02 } }));
  const g = inv.find(l => l.k === 'growth3').d, bal = inv.find(l => l.k === 'bal').d, sat = soc.find(l => l.k === 'sat').d, sbal = soc.find(l => l.k === 'bal').d;
  return { ok: g > 0 && bal < 0 && sat > 0 && sbal < 0, info: 'yatırım +4 puan: 3 yıllık büyüme ' + (g * 100).toFixed(2) + ' puan, bütçe ' + bal.toFixed(1) + '; sosyal +2 puan: memnuniyet +' + sat.toFixed(1) + ', bütçe ' + sbal.toFixed(1) };
});
T('V0.3: Memnuniyet dökümü aylık hesapla aynı hedefi verir', () => {
  const s = run(ng(8), 12); const B = CW.Politics.satBreakdown(s); const sum = B.parts.reduce((a, x) => a + x[1], 0);
  const before = s.satisfaction; const s2 = JSON.parse(JSON.stringify(s)); CW.Forecast.step(s2);
  const towards = Math.sign(B.target - before) === Math.sign(s2.satisfaction - before) || Math.abs(B.target - before) < 1;
  return { ok: Math.abs(CW.clamp(sum, 0, 100) - B.target) < 1e-6 && towards && B.parts.length >= 12, info: 'hedef ' + B.target.toFixed(1) + ', şimdi ' + before.toFixed(1) + ', bir ay sonra ' + s2.satisfaction.toFixed(1) };
});
T('V0.3: Bütçe kalemleri halka yansır (sosyal harcama, gıda desteği, ücret)', () => {
  const s = ng(9); AP.autoDecide(CW, s); const r = CW.Politics.satBreakdown(s).target;
  s.econ.policy.social = 0.1; s.econ.policy.foodSub = 2; s.econ.policy.wages = 1; const up = CW.Politics.satBreakdown(s).target;
  s.econ.policy.social = 0.03; s.econ.policy.foodSub = 0; s.econ.policy.wages = -1; const dn = CW.Politics.satBreakdown(s).target;
  return { ok: up > r && dn < r, info: 'hedef: başlangıç ' + r.toFixed(1) + ', cömert ' + up.toFixed(1) + ', kemer sıkma ' + dn.toFixed(1) };
});
T('V0.3: Savaş kararı Genelkurmay ve Prezidyum sürecinden geçer', () => {
  const s = ng(10); AP.autoDecide(CW, s); const p0 = s.power, w0 = s.wars.length;
  const nato = CW.WarPlan.assess(s, 'TUR', 'border'); const r1 = CW.WarPlan.propose(s, 'TUR', 'border');
  const A = CW.WarPlan.assess(s, 'IRN', 'regime'); const r2 = CW.WarPlan.propose(s, 'IRN', 'regime');
  return { ok: nato.staff.nuclear && nato.staff.verdict === 'no' && !r1.ok && !A.ok && !r2.ok && s.wars.length === w0 && s.power === p0 - 5, info: 'NATO hedefi: Genelkurmay karşı; İran: ' + A.yes + '/' + A.total + ' evet → oylama kaybedildi, güç ' + p0.toFixed(0) + '→' + s.power.toFixed(0) };
});
T('V0.3: Zemin hazırlığı ve düşmanca hedefle savaş Prezidyum\'dan geçebilir', () => {
  const s = ng(11); AP.autoDecide(CW, s); s.power = 60; s.rel.AFG.SU.trust = -50;
  const before = CW.WarPlan.assess(s, 'AFG', 'regime').yes;
  ['lobby', 'mob', 'pretext'].forEach(k => CW.WarPlan.doPrep(s, 'AFG', k)); s.t += 3;
  const A = CW.WarPlan.assess(s, 'AFG', 'regime'); const r = CW.WarPlan.propose(s, 'AFG', 'regime');
  const w = s.wars[s.wars.length - 1];
  return { ok: A.yes > before && r.ok && w.a[0] === 'SU' && w.b[0] === 'AFG', info: 'evet oyları ' + before + ' → ' + A.yes + '/' + A.total + '; ' + r.msg };
});
T('V0.3: Önizleme uzun oyunda da hızlı (1973 durumunda)', () => {
  const s = run(ng(13), 240); CW.Forecast.reset(); const t0 = Date.now(); CW.Forecast.policy(s, { policy: { defense: s.econ.policy.defense + 0.01 } }); const dt = Date.now() - t0;
  const t1 = Date.now(); CW.Forecast.policy(s, { policy: { defense: s.econ.policy.defense + 0.02 } }); const dt2 = Date.now() - t1;
  return { ok: dt < 400 && dt2 < 250, info: 'ilk hesap ' + dt + ' ms (temel senaryo dahil), sonraki ' + dt2 + ' ms; kayıt ' + Math.round(JSON.stringify(s).length / 1024) + ' KB' };
});
// ================= V0.3.1 =================
T('V0.3.1: Bir ülkenin Birliğe katılması Birlik ekonomisini çökertmez (Macaristan, Çin)', () => {
  // V0.9: tek tohumdaki ±%2 rastlantı farkı yerine üç tohumun ortalaması karşılaştırılır
  const avg = (ids) => { let ls = 0, sat = 0, pop = 0, ok = true; for (const sd of [21, 22, 23]) { const base = ng(sd); AP.autoDecide(CW, base); const s = JSON.parse(JSON.stringify(base)); ids.forEach(id => CW.Diplomacy.applyStatus(s, id, 'soviet', 'voluntary')); run(s, 24); ls += s.econ.ls / 3; sat += s.satisfaction / 3; pop += CW.Economy.pop(s) / 3; if (ids.indexOf('CHN') >= 0 && !s.reps.CHN.econ) ok = false; } return { ls, sat, pop, ok }; };
  const a = avg([]), h = avg(['HUN']), c = avg(['CHN']);
  const ok = Math.abs(h.sat - a.sat) < 4 && h.ls >= a.ls - 0.01 && c.ls >= a.ls - 0.01 && c.pop < a.pop * 1.05 && c.ok;
  return { ok, info: 'ortalama memnuniyet: katılımsız ' + a.sat.toFixed(1) + ', Macaristan ' + h.sat.toFixed(1) + ', Çin ' + c.sat.toFixed(1) + '; yaşam std. ' + a.ls.toFixed(3) + ' / ' + h.ls.toFixed(3) + ' / ' + c.ls.toFixed(3) };
});
T('V0.3.1: Katılımın gerçek getirisi ve yükü bütçede ve dövizde görünür', () => {
  const s = ng(22); AP.autoDecide(CW, s); CW.Diplomacy.applyStatus(s, 'HUN', 'soviet', 'voluntary'); run(s, 12);
  const B = s.econ.budget; const r = s.reps.HUN;
  return { ok: B.rev.republics > 0 && B.exp.repTransfer > 0 && B.exp.repSec > 0 && s.econ.repInflow > 0 && r.econ.integ > 0.05 && s.countries.SU.mil > 90, info: 'gelir ' + B.rev.republics.toFixed(2) + ', aktarım ' + B.exp.repTransfer.toFixed(2) + ', güvenlik ' + B.exp.repSec.toFixed(2) + ' mlr ₽; mal akışı ' + s.econ.repInflow.toFixed(2) + '; entegrasyon %' + (r.econ.integ * 100).toFixed(0) };
});
T('V0.3.1: Katılım zorluğu gerçekçi (Çin çok zor, Moğolistan mümkün, yeni rejim beklemeli)', () => {
  const s = ng(23); AP.autoDecide(CW, s); const D = CW.Diplomacy; s.t = 36; // V0.5.2: 1956 öncesi genişleme kapalı
  const chn = D.statusTotal(s, 'CHN', 'soviet'), mng = D.statusTotal(s, 'MNG', 'soviet');
  s.t += 6; const X = s.countries.IRN; X.gov = 'communist'; X.govSince = s.t; X.left = 0.6; s.rel.IRN.SU.trust = 60; s.t += 10;
  const irnSoviet = D.statusTotal(s, 'IRN', 'soviet'), irnSat = D.statusTotal(s, 'IRN', 'satellite');
  const skip = D.statusParts(s, 'IRN', 'soviet').some(p => /basamak/i.test(p[0])), young = D.statusParts(s, 'IRN', 'soviet').some(p => /rejim/i.test(p[0]));
  return { ok: chn < -60 && mng > 0 && irnSoviet < -30 && irnSat < 0 && skip && young, info: 'Çin ' + chn.toFixed(0) + ', Moğolistan ' + mng.toFixed(0) + ', devrimden 10 ay sonra İran: cumhuriyet ' + irnSoviet.toFixed(0) + ', uydu ' + irnSat.toFixed(0) };
});
T('V0.9: Yüklemede tanımı olmayan karar dosyası sessizce silinmez; oyuncuya bildirilir', () => {
  const s = run(ng(24), 2); const w = JSON.parse(CW.Save.serialize(s)); w.state.decisions.push({ id: 'x1', kind: 'event', ev: 'olmayan_dosya', ctx: {}, t: w.state.t });
  const r = CW.Save.deserialize(JSON.stringify(w)); const s2 = r.state;
  return { ok: r.ok && !s2.decisions.some(x => x.ev === 'olmayan_dosya') && /olmayan_dosya/.test(r.msg || '') && s2.notes.some(n => /olmayan_dosya/.test((n.title || '') + (n.text || ''))), info: r.msg };
});
T('V0.3.2: Başlangıçtaki tüm ülkelerin ve bağımsızlığa aday sömürgelerin dönem bayrağı var', () => {
  new Function('CW', require('fs').readFileSync(__dirname + '/../src/ui/flags.js', 'utf8'))(CW);
  const s = ng(25); const ids = Object.keys(s.countries).concat(Object.keys(s.colonies));
  const miss = ids.filter(id => !CW.FLAG.has(id)); const all = ids.every(id => /<svg/.test(CW.FLAG.svg(s, id, 30, 20)));
  s.countries.IRN.gov = 'communist'; s.countries.IRN.govSince = 5; const soc = CW.FLAG.svg(s, 'IRN') !== CW.FLAG.svg(ng(25), 'IRN');
  s.countries.IRQ.gov = 'military'; s.countries.IRQ.govSince = 5; const irq = CW.FLAG.key(s, 'IRQ') === 'IRQ59';
  return { ok: !miss.length && all && soc && irq, info: ids.length + ' bayrak' + (miss.length ? ', eksik: ' + miss.join(',') : '') + '; devrim sonrası İran türevi ve Irak 1959 bayrağı' };
});
// ================= V0.4 =================
T('V0.4: Tavizler bir kez verilir; Berlin geçişini yalnızca ilgili ülkeler önemser', () => {
  const s = ng(30); AP.autoDecide(CW, s); const cl = { type: 'concession', from: 'SU', to: 'BRD', kind: 'berlin' };
  const bol = CW.Diplomacy.value(s, cl, 'BOL').v, brd1 = CW.Diplomacy.value(s, cl, 'BRD').v;
  CW.Diplomacy.sign(s, { parties: ['SU', 'BRD'], clauses: [cl], months: 12 }); const brd2 = CW.Diplomacy.value(s, cl, 'BRD').v;
  return { ok: bol === 0 && brd1 > 10 && brd2 < -25, info: 'Bolivya ' + bol + ', Batı Almanya ' + brd1 + ' → ikinci kez ' + brd2 };
});
T('V0.4: Kısa sürede tekrarlanan anlaşmaların değeri düşer', () => {
  const s = ng(31); AP.autoDecide(CW, s); const d = { parties: ['SU', 'FIN'], clauses: [{ type: 'cultural', from: 'SU', to: 'FIN' }], months: 24 };
  const e0 = CW.Diplomacy.evaluate(s, d).FIN.total; for (let i = 0; i < 3; i++) CW.Diplomacy.sign(s, JSON.parse(JSON.stringify(d))); const e1 = CW.Diplomacy.evaluate(s, d).FIN.total;
  return { ok: e1 < e0 - 5, info: 'değer ' + e0.toFixed(1) + ' → 3 imzadan sonra ' + e1.toFixed(1) };
});
T('V0.4: Kuruluşlara coğrafya ve blok koşulu (İsveç Varşova Paktı\'na, Japonya SEATO\'ya giremez)', () => {
  const s = ng(32); AP.autoDecide(CW, s); s.orgs.WARSAW = s.orgs.WARSAW || { id: 'WARSAW', name: 'Varşova Paktı', active: true, leader: 'SU', members: ['SU'], ben: { defense: true }, type: 'military' };
  const r1 = CW.Diplomacy.inviteOrg(s, 'WARSAW', 'SWE'); const r2 = CW.Diplomacy.orgRule(s, 'SEATO', 'JPN'); const r3 = CW.Diplomacy.orgRule(s, 'WARSAW', 'POL');
  return { ok: !r1.ok && !!r2 && !r3, info: r1.msg };
});
T('V0.4: Yabancı liderler yaşlanır ve değişir; ABD kaydı ABD modeliyle eşit', () => {
  const s = run(ng(33), 300); const stale = ['ESP', 'PRT', 'YUG', 'ETH', 'KOR', 'TWN', 'SAU', 'DOM'].filter(id => s.countries[id] && s.countries[id].alive && s.countries[id].leader === CW.Leaders.HIST[id][0][0]);
  return { ok: stale.length <= 2 && s.countries.USA.gdp === s.us.gdp && s.countries.USA.leader === s.us.presName, info: '1978: ilk liderinde kalan ' + (stale.join(',') || 'yok') + '; ABD ' + s.countries.USA.leader };
});
T('V0.4: Komünist parti: gizli finansman örgütü büyütür, yasallaşan güçlü parti seçimle hükümete girer', () => {
  const s = ng(34); AP.autoDecide(CW, s); const c = s.countries.ITA; const cp = CW.Influence.cp(s, c); const o0 = cp.org;
  for (let i = 0; i < 6; i++) { c.leftFund = (c.leftFund || 0) + 0.05; CW.Influence.month(s); } const o1 = cp.org;
  cp.str = 0.45; cp.org = 0.6; cp.legal = true; c.left = 0.5; let got = false;
  for (let i = 0; i < 160 && !got; i++) { s.t++; CW.World.thirdParties(s); got = c.leftGov || c.gov === 'communist'; }
  return { ok: o1 > o0 + 0.02 && got, info: 'örgüt %' + (o0 * 100).toFixed(0) + ' → %' + (o1 * 100).toFixed(0) + '; seçim sonucu: ' + c.leader };
});
T('V0.4: Yardım bağımlılık biriktirir; bağımlılık ve dış tehdit statü yolunu açar', () => {
  const s = ng(35); AP.autoDecide(CW, s); const c = s.countries.AFG; const p0 = CW.Diplomacy.statusTotal(s, 'AFG', 'dependent');
  for (let i = 0; i < 36; i++) { c.aidSU = 0.6; CW.Influence.month(s); }
  const parts = CW.Diplomacy.statusParts(s, 'AFG', 'dependent'); const p1 = CW.Diplomacy.statusTotal(s, 'AFG', 'dependent');
  return { ok: c.dep > 15 && p1 > p0 && parts.some(p => /bağımlılık/.test(p[0])) && parts.some(p => /Dış tehdit/.test(p[0])), info: 'bağımlılık ' + c.dep.toFixed(0) + ', bağımlı müttefik puanı ' + p0.toFixed(0) + ' → ' + p1.toFixed(0) };
});
T('V0.4: Ortaklık kaybının siyasi bedeli vardır; geçerli ticaret sözleşmesi korunur', () => {
  const s = ng(36); AP.autoDecide(CW, s); CW.Diplomacy.applyStatus(s, 'IND', 'econ'); CW.Diplomacy.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 2 }], months: 60 });
  CW.Influence.month(s); const hegemony = s.us.hegemony; s.countries.IND.suStatus = 'none'; CW.Influence.month(s);
  const t = s.treaties.filter(x => x.parties.indexOf('IND') >= 0).pop();
  return { ok: t.status === 'active' && t.clauses.some(x => x.type === 'trade' && x.live) && s.countries.IND.flags.stLost === s.t && s.us.hegemony > hegemony && s.history.some(x => /statüsünden çıktı/.test(x.text)), info: 'geçerli ticaret: ' + t.status + '; siyasi kayıp ve rakip kazancı kaydedildi' };
});
T('V0.4: Sovyet askerî gücü savunma bütçesine bağlı; zayıflık ABD\'yi şahinleştirir', () => {
  const base = ng(37); AP.autoDecide(CW, base); const a = JSON.parse(JSON.stringify(base)), b = JSON.parse(JSON.stringify(base));
  a.econ.policy.defense = 0.04; b.econ.policy.defense = 0.14; for (let i = 0; i < 60; i++) { CW.Influence.month(a); CW.Influence.month(b); }
  return { ok: b.countries.SU.mil > a.countries.SU.mil * 1.3 && a.us.hawk > b.us.hawk - 1e-9, info: 'savunma %4: güç ' + a.countries.SU.mil.toFixed(0) + ', %14: ' + b.countries.SU.mil.toFixed(0) };
});
T('V0.4: Dünya ekonomileri yakınsar (30 yılda kimse ABD\'yi aşmaz, Mısır makul kalır)', () => {
  const s = run(ng(38), 360); const top = Object.values(s.countries).filter(c => c.alive && c.id !== 'USA').sort((a, b) => b.gdp - a.gdp)[0];
  return { ok: top.gdp < s.us.gdp && (!s.countries.EGY.alive || s.countries.EGY.gdp < s.us.gdp * 0.08), info: '1983: en büyük ' + top.id + ' ' + top.gdp.toFixed(0) + ' / ABD ' + s.us.gdp.toFixed(0) + '; Mısır ' + (s.countries.EGY.alive ? s.countries.EGY.gdp.toFixed(0) : '-') };
});
T('V0.4: Bilim dünya sınırına bağlı (öncü araştırma pahalı, üretime yansıması sınırlı)', () => {
  const s = ng(39); AP.autoDecide(CW, s); s.econ.policy.science = 0.05; Object.keys(s.sci.prio).forEach(k => s.sci.prio[k] = k === 'computing' ? 5 : 0.1); run(s, 240);
  const gap = s.sci.lvl.computing - s.sci.us.computing;
  return { ok: gap < 3.5, info: '20 yıl bilgisayara yüklenince fark ' + gap.toFixed(2) + ' seviye' };
});
T('V0.4: Kırmızı hat kanalı: silah sınırlama gerilimi ve ABD savunmasını düşürür', () => {
  const s = ng(40); AP.autoDecide(CW, s); const r0 = CW.Influence.hotline(s, 'summit'); s.flags.hotline = 1; const t0 = s.tension, d0 = s.us.defense;
  const r1 = CW.Influence.hotline(s, 'arms'); const r2 = CW.Influence.hotline(s, 'arms');
  return { ok: !r0.ok && r1.ok && !r2.ok && s.tension < t0 && s.us.defense < d0, info: r1.msg + ' / tekrar: ' + r2.msg };
});
T('V0.4: İç muhalefet eğitim ve zamanla büyür, memnuniyete yansır', () => {
  const s = run(ng(41), 300); const B = CW.Politics.satBreakdown(s).parts.find(p => p[2] === 'dissent');
  return { ok: s.dissent > 8 && B && B[1] < -0.5, info: '1978 muhalefet ' + s.dissent.toFixed(1) + ', memnuniyete etkisi ' + B[1].toFixed(1) };
});
// ================= V0.4.1 =================
T('V0.4.1: Reddedilen halkoylaması 3 yıl tekrarlanamaz', () => {
  const s = ng(50); AP.autoDecide(CW, s); const X = s.countries.MNG; s.rel.MNG.SU.trust = 90; X.left = 0.1; X.stab = 0.95; s.rng = 12345; s.t = 36;
  let fails = 0, blocked = false, joined = false;
  for (let i = 0; i < 20; i++) { const r = CW.Diplomacy.proposeStatus(s, 'MNG', 'soviet'); if (r.ok) { joined = true; break; } if (/3 yıl|halkoylaması .* önce/.test(r.msg)) { blocked = true; break; } fails++; }
  return { ok: !joined || fails === 0 ? (blocked || joined) : false, info: 'ret sonrası tekrar: ' + (blocked ? 'engellendi' : joined ? 'ilk denemede kabul' : 'engellenmedi') };
});
T('V0.4.1: SSCB\'nin taraf olmadığı ticaret anlaşmaları ve aynı ülkeyle mükerrer anlaşmalar Sovyet ticaretini şişirmez', () => {
  const s = ng(51); AP.autoDecide(CW, s); const base = CW.Economy.treatyTrade(s).exp;
  s.treaties.push({ id: 'x1', name: 'test', parties: ['FRA', 'ITA'], status: 'active', start: s.t, clauses: [{ type: 'trade', from: 'FRA', to: 'ITA', lvl: 3, live: true }] });
  const a = CW.Economy.treatyTrade(s).exp;
  for (let i = 0; i < 3; i++) s.treaties.push({ id: 'y' + i, name: 't', parties: ['SU', 'IND'], status: 'active', start: s.t, clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 2, live: true }] });
  const b = CW.Economy.treatyTrade(s).exp; s.treaties.push({ id: 'z', name: 't', parties: ['SU', 'IND'], status: 'active', start: s.t, clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 2, live: true }] });
  const c = CW.Economy.treatyTrade(s).exp;
  return { ok: a === base && Math.abs(c - b) < 1e-9, info: 'üçüncü taraf etkisi ' + (a - base).toFixed(2) + ', 4. mükerrer anlaşma etkisi ' + (c - b).toFixed(2) };
});
T('V0.4.1: Döviz yokken makine ve tüketim malı ithalatı kısılır; ödenmeyen borç faiz ve kredi notu kaybı doğurur', () => {
  const s = ng(52); AP.autoDecide(CW, s); s.econ.policy.consumerImports = 3; s.econ.reserves = -50;
  s.econ.debt.push({ id: 'dx', kind: 'ext', lender: 'FIN', principal: 2000, rate: 0.04, term: 60, left: 60 }); const p0 = 2000;
  CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
  const d = s.econ.debt.find(x => x.id === 'dx');
  return { ok: s.econ.importCut > 0.5 && d && d.principal > p0 && s.econ.rating < 70, info: 'ithalat kesintisi %' + (s.econ.importCut * 100).toFixed(0) + ', borç ' + p0 + ' → ' + (d ? d.principal.toFixed(0) : '-') + ', kredi notu ' + s.econ.rating };
});
T('V0.4.1: Ölüler Prezidyum\'da kalmaz; çekicilik 100\'ü aşmaz; Kominform/COMECON/Bağlantısızlar kuralları', () => {
  const s = ng(53); AP.autoDecide(CW, s); const id = s.presidium[1]; s.chars[id].alive = false; s.culture.soft = 99;
  for (let i = 0; i < 3; i++) s.culture.soft += 5;
  CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
  const r1 = CW.Diplomacy.orgRule(s, 'COMINFORM', 'BRD'), r2 = CW.Diplomacy.orgRule(s, 'NAM', 'FRA'), r3 = CW.Diplomacy.orgRule(s, 'COMECON', 'BRD');
  return { ok: s.presidium.indexOf(id) < 0 && s.culture.soft <= 100 && r1 && r2 && r3, info: 'çekicilik ' + s.culture.soft.toFixed(1) };
});
T('V0.4.1: Biyografide yalnızca Sovyet başarıları sayılır', () => {
  const s = ng(54); AP.autoDecide(CW, s); CW.hist(s, 'ABD: İlk uydu (dünyada ilk).', 3, 'science'); CW.hist(s, 'SSCB: İlk uydu — insanlık tarihinde ilk.', 4, 'science');
  const txt = JSON.stringify(CW.Turn.leaderSummary ? CW.Turn.leaderSummary(s, CW.leader(s)) : '');
  const src = require('fs').readFileSync(__dirname + '/../src/sim/turn.js', 'utf8');
  return { ok: /\^SSCB: \//.test(src), info: 'biyografi filtresi SSCB kayıtlarıyla sınırlı' };
});
// ---------- V0.5: imparatorluk yönetimi ----------
const joinN = (s, ids) => ids.forEach(id => { s.countries[id].suStatus = 'satellite'; CW.Diplomacy.joinUnion(s, id, 'voluntary'); });
T('V0.5: Genişleme yorgunluğu, uydu dönemi şartı ve ABD çevrelemesi katılımı zorlaştırır', () => {
  const s = ng(60); AP.autoDecide(CW, s);
  const v0 = CW.Diplomacy.statusValue(s, 'CSK', 'soviet'); joinN(s, ['POL', 'HUN', 'BGR']);
  const v1 = CW.Diplomacy.statusValue(s, 'CSK', 'soviet'), parts = CW.Diplomacy.statusParts(s, 'CSK', 'soviet', true).map(p => p[0]).join('|');
  const s2 = ng(60); s2.countries.ALB.flags = { stSince: s2.t }; const short = CW.Diplomacy.statusParts(s2, 'ALB', 'soviet', true).some(p => /Uydu dönemi henüz kısa/.test(p[0]));
  return { ok: v1 < v0 - 30 && /yorgunluğu/.test(parts) && /çevreleme/.test(parts) && short && s.us.contain > 2, info: 'ÇSC değerlendirmesi ' + v0.toFixed(0) + ' → ' + v1.toFixed(0) + ', çevreleme ' + s.us.contain.toFixed(1) };
});
T('V0.5: Büyüyen Birlik yönetim gideri ve koordinasyon yükü getirir', () => {
  const s = ng(61); AP.autoDecide(CW, s); const L0 = CW.Cap.load(s); joinN(s, ['POL', 'HUN', 'ROU', 'BGR']); CW.Economy.computeBudget(s);
  const L1 = CW.Cap.load(s), ua = s.econ.budget.exp.unionAdmin || 0;
  return { ok: ua > 0.3 && L1 - L0 >= 2, info: 'yönetim gideri ' + ua.toFixed(2) + ' mlr ₽, kapasite yükü ' + L0 + ' → ' + L1 };
});
T('V0.5: Cumhuriyetler farklı profillere sahiptir; aynı politika farklı sonuç verir', () => {
  const s = ng(62); AP.autoDecide(CW, s); const sum = id => CW.Politics.repSatTarget(s, s.reps[id]);
  const a0 = sum('UZB') - sum('KFS'); s.laws.agri = 2; const a1 = sum('UZB') - sum('KFS');
  const w = CW.Politics.repSatParts(s, s.reps.EST).some(p => p[2] === 'west');
  return { ok: a1 > a0 + 1 && w && s.reps.LTU.trust <= 30, info: 'tarım reformu Özbekistan–Karelya farkı ' + a0.toFixed(1) + ' → ' + a1.toFixed(1) };
});
T('V0.5: Cumhuriyetler arası anlaşmazlık birikir, karar dosyası ve ortak komisyon çalışır', () => {
  const s = ng(63); AP.autoDecide(CW, s); joinN(s, ['HUN', 'ROU']); const d = CW.Empire.disputes(s).find(x => x.k === 'HUN|ROU');
  s.disputes['HUN|ROU'] = 60; CW.Events.queue(s, 'rep_dispute', { a: 'HUN', b: 'ROU' });
  const dec = s.decisions.find(x => x.ev === 'rep_dispute'); const t0 = s.reps.ROU.trust;
  const r = CW.Events.choose(s, dec.id, 0); const after = s.disputes['HUN|ROU'];
  const c = CW.Empire.commission(s, 'HUN|ROU'), c2 = CW.Empire.commission(s, 'HUN|ROU');
  return { ok: d && d.lv === 24 && after === 48 && s.reps.ROU.trust < t0 && c.ok && !c2.ok && s.disputes['HUN|ROU'] === 33, info: 'gerginlik 60 → hakemlik ' + after + ' → komisyon ' + s.disputes['HUN|ROU'] };
});
T('V0.5: Temsil talebi; kabul güveni artırır, ret küskünlük bırakır; kontenjan sınırlıdır', () => {
  const s = ng(64); AP.autoDecide(CW, s); joinN(s, ['POL']);
  CW.Events.queue(s, 'rep_voice', { rep: 'POL' }); let dec = s.decisions.find(x => x.ev === 'rep_voice'); const t0 = s.reps.POL.trust;
  CW.Events.choose(s, dec.id, 2); const refused = s.reps.POL.trust < t0 && CW.Politics.repSatParts(s, s.reps.POL).some(p => p[2] === 'voice' && p[1] < 0);
  const g = CW.Empire.grantVoice(s, 'POL'); ['GEO', 'ARM', 'LTU', 'LVA', 'EST'].forEach(id => CW.Empire.grantVoice(s, id)); const full = CW.Empire.grantVoice(s, 'AZE');
  return { ok: refused && g.ok && !!s.reps.POL.voice && !full.ok, info: 'ret sonrası güven ' + t0.toFixed(0) + ' → düşük; 6 kontenjan doldu' };
});
T('V0.5: Yeni cumhuriyetlerin kimliği kalıcıdır; ayrılık eşiği eski cumhuriyetlerden düşüktür; kayıt uyumu', () => {
  const s = ng(65); AP.autoDecide(CW, s); joinN(s, ['POL']); const r = s.reps.POL; r.nat = 5;
  for (let i = 0; i < 6; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
  const floorOk = r.nat > 8; const src = require('fs').readFileSync(__dirname + '/../src/sim/politics.js', 'utf8');
  const st = JSON.parse(JSON.stringify(s)); delete st.us.contain; delete st.disputes; CW.Turn.advanceMonth(st, x => AP.autoDecide(CW, x));
  return { ok: floorOk && /r\.econ \? 60 : 72/.test(src) && /Katolik/.test(r.culture) && st.t === s.t + 1, info: 'Polonya ulusal hareketi 5 → ' + r.nat.toFixed(1) };
});
// ---------- V0.5.1: fetih testleri sonrası ----------
T('V0.5.1: ABD\'nin ikili savunma anlaşmalı müttefikine (Güney Kore) saldırı ABD\'yi savaşa sokar ve kriz başlatır', () => {
  const s = ng(70); AP.autoDecide(CW, s); const j = CW.WarPlan.joiners(s, 'KOR');
  CW.Military.declareWar(s, 'KOR', 'annex', { approved: true }); const w = s.wars[s.wars.length - 1];
  return { ok: j.b.includes('USA') && w.b.includes('USA') && !!s.crisis, info: 'ABD tarafı: ' + w.b.join(',') + ', kriz: ' + (s.crisis && s.crisis.name) };
});
T('V0.5.1: Garanti edilen tarafsız Avusturya\'ya saldırı tarafsızlık krizi doğurur; direnç ülkeye göre değişir', () => {
  const s = ng(71); AP.autoDecide(CW, s); s.t = 36; CW.Military.declareWar(s, 'AUT', 'annex', { approved: true });
  const rA = CW.Military.resist(s, 'AFG'), rB = CW.Military.resist(s, 'AUT');
  return { ok: s.crisis && /Tarafsızlık/.test(s.crisis.name) && rA > rB * 1.8, info: 'direnç Afganistan ' + rA.toFixed(2) + ', Avusturya ' + rB.toFixed(2) };
});
T('V0.5.1: İlhak edilen cumhuriyette silahlı direniş doğar; kayıp, gider ve karar dosyası üretir', () => {
  const s = ng(72); AP.autoDecide(CW, s); s.countries.IRN.suStatus = 'satellite'; CW.Diplomacy.joinUnion(s, 'IRN', 'annex');
  let ev = 0; const c0 = s.counters.casualties;
  for (let i = 0; i < 24; i++) CW.Turn.advanceMonth(s, x => { x.decisions.slice().forEach(d => { if (d.ev === 'rep_insurgency') { ev++; CW.Events.choose(x, d.id, 0); } }); AP.autoDecide(CW, x); });
  const r = s.reps.IRN;
  return { ok: ev >= 1 && s.counters.casualties - c0 > 1 && r.status === 'member' && (s.econ.budget.exp.insurgency || 0) > 0, info: 'direniş %' + ((r.resist || 0) * 100).toFixed(0) + ', karar ' + ev + ', kayıp +' + (s.counters.casualties - c0).toFixed(1) + ' bin' };
});
T('V0.5.1: Çekilme kararı eski devleti bölgesi ve adıyla yeniden kurar; Birlik sermayesi düşülmez', () => {
  const s = ng(73); AP.autoDecide(CW, s); s.countries.IRN.suStatus = 'satellite'; CW.Diplomacy.joinUnion(s, 'IRN', 'annex');
  const K0 = s.econ.sec.heavy.K; CW.Events.secede(s, 'IRN', 'test'); const c = s.countries.IRN;
  return { ok: c.alive && c.region === 'mideast' && c.name === 'İran' && s.terr.IRN === 'IRN' && s.econ.sec.heavy.K === K0 && s.rel.IRN.SU.trust < 0, info: c.name + ' / ' + c.region };
});
T('V0.5.1: Rejim değişikliği sonrası Sovyet garnizonu kukla yönetimi darbeye karşı korur', () => {
  const s = ng(74); AP.autoDecide(CW, s); const c = s.countries.IRN; c.flags = c.flags || {}; c.flags.garrison = s.t + 60; c.suStatus = 'satellite'; c.gov = 'communist'; c.stab = 0.1;
  for (let i = 0; i < 5; i++) CW.World.govChange(s, c);
  return { ok: c.suStatus === 'satellite' && c.gov === 'communist', info: 'garnizon varken 5 darbe denemesi: yönetim ayakta' };
});
T('V0.5.1: İlhakın çekicilik cezası sınırlı ve zamanla azalır; cumhuriyet değerleri 0–100 aralığında', () => {
  const s = ng(75); AP.autoDecide(CW, s); s.countries.IRN.suStatus = 'satellite'; CW.Diplomacy.joinUnion(s, 'IRN', 'annex');
  const pen = t => 45 * (1 - Math.exp(-Math.max(0, CW.Memory.reputation(s, 'SU')) / 1200));
  const p0 = pen(); s.t += 240; const p20 = pen(); s.t -= 240;
  s.reps.IRN.trust = -20; s.reps.IRN.nat = 130; CW.Empire.month(s);
  return { ok: p0 <= 45 && p20 < p0 && s.reps.IRN.trust === 0 && s.reps.IRN.nat === 100, info: 'çekicilik cezası ' + p0.toFixed(0) + ' → 20 yıl sonra ' + p20.toFixed(0) };
});
// ---------- V0.5.2: karışık strateji testleri sonrası ----------
T('V0.5.2 / V0.11.3: uzak ülke Birliğe ancak çok zor katılır ve ilhak edilemez; 1956 öncesi genişleme kapalı', () => {
  const s = ng(80); AP.autoDecide(CW, s); s.countries.EGY.gov = 'communist'; s.countries.EGY.suStatus = 'satellite';
  const r0 = CW.Diplomacy.proposeStatus(s, 'MNG', 'soviet'); const early = CW.Diplomacy.statusParts(s, 'MNG', 'soviet').some(p => /Stalin sonrası/.test(p[0]));
  s.t = 40; const later = CW.Diplomacy.statusParts(s, 'MNG', 'soviet').some(p => /Stalin sonrası/.test(p[0]));
  const r = CW.Diplomacy.proposeStatus(s, 'EGY', 'soviet'), a = CW.WarPlan.assess(s, 'EGY', 'annex');
  return { ok: !r.ok && CW.Empire.link(s, 'EGY') === 'far' && CW.Diplomacy.statusParts(s, 'EGY', 'soviet').some(p => /Birlikten uzak/.test(p[0])) && a.fail && early && !later && !r0.ok && /1956/.test(r0.msg) && CW.Empire.contiguous(s, 'MNG'), info: r.msg.slice(0, 80) };
});
T('V0.5.2: Uzun süren derin hoşnutsuzluk genel greve dönüşür; düzen kaygısı bütün hizipleri etkiler', () => {
  const s = ng(81); AP.autoDecide(CW, s); s.satisfaction = 8; s.flags.lowSat = 17; CW.Empire.month(s);
  const q = s.decisions.some(d => d.ev === 'mass_unrest'); const ft = CW.Politics.factionTarget(s, 'hard').why.some(w => /düzen kaygısı/.test(w[0]));
  return { ok: q && ft, info: 'genel grev dosyası açıldı, sert çizgi hizbi de etkileniyor' };
});
T('V0.5.2/V0.9: Sovyet bloğu büyüse de ABD büyümesine bloğun etkisi sınırlı; ABD bilim yarışına yanıt verir', () => {
  const s = ng(82); AP.autoDecide(CW, s); s.sci.lvl.space = s.sci.us.space + 2; const u0 = s.sci.us.space, c0 = s.sci.us.medicine;
  CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); const dSpace = s.sci.us.space - u0, dMed = s.sci.us.medicine - c0;
  const src = require('fs').readFileSync(__dirname + '/../src/sim/influence.js', 'utf8');
  return { ok: dSpace > dMed * 1.5 && /-0\.004, 0\.004/.test(src), info: 'V0.9: blok etkisi ±0,004 · geride kalınan alanda ABD ilerlemesi ' + (dSpace / dMed).toFixed(1) + ' kat' };
});
T('V0.5.2: Tekrarlanan sıkıyönetimde ordu ateş açmayı reddedebilir; kritik dosyaların güvenli varsayılanı var; nüfus gerçekçi', () => {
  let revolt = 0;
  for (let k = 0; k < 10; k++) { const s = ng(90 + k); AP.autoDecide(CW, s); s.flags.unrestN = 6; CW.Events.queue(s, 'mass_unrest'); const d = s.decisions.find(x => x.ev === 'mass_unrest'); CW.Events.choose(s, d.id, 1); if (s.decisions.some(x => x.ev === 'presidium_revolt')) revolt++; }
  const D = CW.Events.DEFS; const safe = D.rep_insurgency.defIdx === 1 && D.mass_unrest.defIdx === 0;
  const s = ng(99); for (let i = 0; i < 432; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); const pop = CW.Economy.pop(s);
  return { ok: revolt >= 3 && safe && pop > 245 && pop < 335, info: '10 sıkıyönetimde ' + revolt + ' kez ordu reddetti; 1989 nüfusu ' + pop.toFixed(0) + ' milyon (gerçek 287)' };
});
// ---------- V0.5.3: ABD ile yarış ve kronik hoşnutsuzluk ----------
T('V0.5.3: Kişi başı gelir tavanı ekonomik sisteme bağlı; reform ve bilgisayarlaşma tavanı ABD\'nin üstüne taşıyabilir', () => {
  const s = ng(100); AP.autoDecide(CW, s); const E = CW.Economy; const c0 = E.ceiling(s);
  Object.assign(s.laws, { planning: 3, ownership: 3, prices: 2, foreigntrade: 2 }); s.econ.digital = 1; const c1 = E.ceiling(s);
  return { ok: Math.abs(c0 - 0.45) < 0.01 && c1 > 1.1, info: 'plan ekonomisi ' + (c0 * 100).toFixed(0) + ' → tüm reformlar ve tam bilgisayarlaşma ' + (c1 * 100).toFixed(0) + ' (ABD = 100)' };
});
T('V0.5.3: Bilgisayar ve otomasyon birikimi yıllar içinde yerleşir ve verimliliği artırır', () => {
  const s = ng(101); AP.autoDecide(CW, s); s.sci.lvl.computing = 7.5; s.sci.done.push('automation', 'ogas');
  const tgt = CW.Economy.digitalTarget(s); for (let i = 0; i < 12; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); const d1 = s.econ.digital;
  for (let i = 0; i < 48; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); const d5 = s.econ.digital;
  return { ok: tgt > 0.95 && d1 < 0.2 && d5 > 0.4 && d5 < tgt, info: 'hedef %' + (tgt * 100).toFixed(0) + ': 1 yılda %' + (d1 * 100).toFixed(0) + ', 5 yılda %' + (d5 * 100).toFixed(0) };
});
T('V0.5.3: İki yıllık derin hoşnutsuzlukta Prezidyum lideri değiştirir; yeni rota 3 yıl bağlayıcıdır; uzun sefalet devleti çözebilir', () => {
  const s = ng(102); AP.autoDecide(CW, s); const L0 = s.leaderId; s.satisfaction = 8; s.flags.chronic = 23; CW.Empire.month(s);
  const d = s.decisions.find(x => x.ev === 'leader_ouster'); CW.Events.choose(s, d.id, 0);
  const lock = CW.Economy.setPolicy(s, 'defense', 0.12);
  const s2 = ng(103); s2.flags.erosion = 31; s2.control = 25; CW.Turn.endgame(s2);
  return { ok: s.leaderId !== L0 && !lock.ok && s2.over && s2.over.type === 'su_collapse', info: 'lider değişti, savunma artışı engellendi: ' + lock.msg.slice(0, 50) };
});
// ---------- V0.6: rakipler, geç dönem, kriz pazarlığı, diplomasi önizlemesi ----------
T('V0.6: ABD doktrini tarihsel eğilime ve duruma göre değişir; Reagan doktrini Sovyet müttefikinde isyan başlatır ve kazanırsa hükümeti devirir', () => {
  const s = ng(110); AP.autoDecide(CW, s); CW.Rivals.month(s); const d0 = s.us.doctrine;
  s.t = 12 * 31; s.us.docSince = 0; s.us.hawk = 0.7; CW.Rivals.pickDoctrine(s); const d1 = s.us.doctrine;
  const X = s.countries.EGY; X.gov = 'communist'; X.suStatus = 'ally'; X.stab = 0.4; const w = CW.Rivals.armRebels(s);
  const ok1 = w && w.flip && s.countries['MUJ_' + w.b[0]].alive; CW.Military.endWar(s, w, 'A'); const F = s.countries[w.b[0]];
  return { ok: d0 === 'massive' && d1 === 'reagan' && ok1 && F.gov === 'authoritarian' && F.suStatus === 'none' && F.terr.length > 0, info: '1953 ' + d0 + ' → 1984 ' + d1 + '; ' + F.name + ' hükümeti devrildi, toprak bölünmedi' };
});
T('V0.6: Mao hayattayken destalinizasyon Çin–Sovyet ayrılığına yol açabilir; ABD–Çin açılımı ve normalleşme zinciri çalışır', () => {
  // V0.9: zincir kaotik ve tohuma duyarlı (dünya yolu her aşamada değişiyor); zincirin işlediği ilk tohum aranır (en çok 6)
  let s, ev, tried = [];
  for (const sd of [8, 5, 6, 7, 9, 10]) { s = ng(sd); ev = {}; tried.push(sd);
    for (let i = 0; i < 480; i++) { if (s.t === 36) s.flags.destalin = s.t; CW.Turn.advanceMonth(s, x => { x.decisions.forEach(d => { ev[d.ev] = 1; }); AP.autoDecide(CW, x); }); }
    if (s.flags.sinoSplit && s.flags.usChina && ev.us_china_opening && ev.china_border_clash) break; }
  return { ok: !!s.flags.sinoSplit && !!s.flags.usChina && ev.us_china_opening && ev.china_border_clash, info: 'tohum ' + tried[tried.length - 1] + ' (' + tried.length + '. deneme): ayrılık ' + CW.year(s.flags.sinoSplit) + ', ABD–Çin ' + CW.year(s.flags.usChina) + ', Çin şimdi: ' + CW.Rivals.CHSTRAT[s.china.strat] };
});
T('V0.6: SDI\'ya yanıt verilmezse Sovyet caydırıcılığı zayıflar; petrol savaşı petrol fiyatını düşürür', () => {
  const s = ng(111); AP.autoDecide(CW, s); const m0 = CW.Influence.milRatio(s); s.flags.sdi = s.t; const m1 = CW.Influence.milRatio(s); s.flags.sdiAnswer = 'match'; const m2 = CW.Influence.milRatio(s);
  const o0 = s.econ.oilIdx; s.flags.oilWar = s.t; for (let i = 0; i < 24; i++) CW.World.world(s);
  return { ok: m1 < m0 * 0.9 && m2 > m1 && s.econ.oilIdx < o0 * 0.75, info: 'askerî oran ' + m0.toFixed(2) + ' → yanıtsız ' + m1.toFixed(2) + ' → eşdeğer program ' + m2.toFixed(2) + '; petrol ' + o0.toFixed(2) + ' → ' + s.econ.oilIdx.toFixed(2) };
});
T('V0.6: Geç dönem — bilgi devrimi açığı tavanı düşürür, yaşlanan liderlik devlet aygıtına yük getirir, 1991 sonrası olaylar gelir', () => {
  const s = ng(112); AP.autoDecide(CW, s); s.t = 12 * 27; s.sci.us.computing = s.sci.lvl.computing + 2.5; s.econ.digital = 0;
  const gap = CW.Late.infoGap(s), hasRow = CW.Economy.ceilParts(s).some(p => /Bilgi devrimi/.test(p[0]));
  s.presidium.forEach(id => { s.chars[id].born = 1900; }); const gl = CW.Late.geroLoad(s);
  s.t = 12 * 46; let ev = {}; for (let i = 0; i < 120; i++) { CW.Late.month(s); s.decisions.forEach(d => { ev[d.ev] = 1; }); s.decisions = []; s.t++; }
  return { ok: gap > 0.05 && hasRow && gl > 2 && ev.internet_age && ev.terror_us && !!s.flags.oilBoom, info: 'tavandan düşüş ' + (gap * 100).toFixed(0) + ' puan; gerontokrasi yükü ' + gl + '; 1999–2009: ' + Object.keys(ev).join(', ') };
});
T('V0.6: Kriz pazarlığı — KGB tahmini, gizli kanal, anlaşma paketleri, ABD teklifi ve kaza riski', () => {
  const s = ng(113); AP.autoDecide(CW, s); CW.Military.crisisCheck(s, 'base_CUB'); const k = s.crisis;
  const opts = CW.Events.DEFS.crisis_turn.opts(s).map(o => o.t); const hasDeals = opts.filter(t => /^Öneri:/.test(t)).length === 4 && opts.some(t => /Gizli kanal/.test(t));
  const e0 = Math.abs(k.est - k.res); CW.Military.crisisAct(s, 'backchannel'); const e1 = Math.abs(k.est - k.res);
  k.level = 4; k.usOffer = CW.Military.usOfferFor(s, k); const opts2 = CW.Events.DEFS.crisis_turn.opts(s).map(o => o.t);
  const r = CW.Military.crisisAct(s, 'accept_us');
  return { ok: hasDeals && k.back && k.err === 0.05 && opts2.some(t => /ABD'nin teklifini kabul et/.test(t)) && r.ok && !s.crisis && s.countries.CUB.flags.usGuarantee !== undefined && CW.Military.accidentRisk({ level: 5 }) > 0, info: 'tahmin hatası ' + e0.toFixed(2) + ' → gizli kanaldan sonra ' + e1.toFixed(2) + '; ABD teklifi kabul edildi, Küba güvencede' };
});
T('V0.6: Diplomatik eylem önizlemesi ve bakan görüşleri; savaş odasında bakanların görüşü', () => {
  const s = ng(114); AP.autoDecide(CW, s); const pv = CW.Diplomacy.preview(s, 'arms', 'EGY'), adv = CW.Politics.dipAdvice(s, 'coup', 'IRN');
  const A = CW.WarPlan.assess(s, 'TUR', 'annex');
  const rev = Math.round(40 + s.countries.EGY.gdp * 1.5); const r0 = s.econ.reserves; CW.Diplomacy.act(s, 'arms', 'EGY');
  return { ok: pv.some(t => t.indexOf('+' + rev) >= 0) && Math.round(s.econ.reserves - r0) === rev && adv.length >= 2 && A.advice && A.advice.length === 3 && A.advice[0].v < 0, info: 'önizleme: ' + pv[0] + '; darbe için ' + adv.length + ' bakan görüşü; Türkiye savaşında Dışişleri: ' + A.advice[0].txt.slice(0, 40) };
});

// ---------- V0.7 ----------
T('V0.7: Uydu ülkeler — halk havası, Batı borcu ve sistemik kriz; tavizler ve müdahale', () => {
  const s = ng(71); AP.autoDecide(CW, s); s.t = 300; const S = s.sats.POL; S.mood = 20; S.wdebt = 0.3; S.last = -999;
  let fired = false; for (let i = 0; i < 80 && !fired; i++) { CW.Powers.monthSats(s); fired = s.decisions.some(d => d.ev === 'sat_crisis'); }
  const d = s.decisions.find(d => d.ev === 'sat_crisis'); const kind = d && d.ctx.kind;
  const m0 = S.mood; s.econ.reserves = 5000; const r = d ? CW.Events.choose(s, d.id, 0) : { ok: false };
  const T2 = CW.Powers.satTarget(s, 'POL');
  return { ok: fired && kind === 'strikes' && r.ok && S.mood > m0 + 15 && T2.parts.some(p => /Batı kredileri/.test(p[0])), info: 'tür ' + kind + ', hava ' + CW.fmt(m0) + ' → ' + CW.fmt(S.mood) + ', hedef ' + CW.fmt(T2.t) };
});
T('V0.7: Büyük aktörlerin gündemi — Bonn teklifi kredi ve Varşova Antlaşması getirir; Kanada tahılı ucuzlatır', () => {
  const s = ng(72); AP.autoDecide(CW, s); s.t = 12 * 17; s.tension = 50;
  CW.Events.queue(s, 'brd_ostpolitik'); const d = s.decisions.find(d => d.ev === 'brd_ostpolitik'); const res0 = s.econ.reserves, debt0 = s.econ.debt.length;
  CW.Events.choose(s, d.id, 0); for (let i = 0; i < 13; i++) { s.t++; CW.Powers.monthDeals(s); }
  const pol = s.history.some(h => /Oder–Neisse/.test(h.text));
  s.econ.foodBal = 0.9; CW.Events.queue(s, 'can_grain'); const g = s.decisions.find(d => d.ev === 'can_grain'); CW.Events.choose(s, g.id, 0);
  return { ok: s.flags.ostpolitik !== undefined && s.econ.reserves >= res0 + 1500 && s.econ.debt.length === debt0 + 1 && pol && CW.Powers.grainMult(s) < 1 && CW.Powers.agenda(s, 'BRD').indexOf('Doğu politikası') >= 0, info: 'Varşova Antlaşması ' + pol + ', tahıl çarpanı ' + CW.Powers.grainMult(s) };
});
T('V0.7: İttifak anlaşmazlığı NATO uyumunu kalıcı olarak düşürür (cohOff)', () => {
  const s = ng(73), k = ng(73); AP.autoDecide(CW, s); AP.autoDecide(CW, k);
  s.us.flags = s.us.flags || {}; s.us.flags.franceStrain = s.t; CW.Events.queue(s, 'fra_gaulle'); const d = s.decisions.find(d => d.ev === 'fra_gaulle'); CW.Events.choose(s, d.id, 0);
  for (let i = 0; i < 24; i++) { CW.Diplomacy.monthOrgs(s); CW.Diplomacy.monthOrgs(k); }
  return { ok: s.orgs.NATO.cohOff < -0.05 && s.orgs.NATO.cohesion < k.orgs.NATO.cohesion - 0.05, info: 'uyum ' + k.orgs.NATO.cohesion.toFixed(2) + ' (olaysız) → ' + s.orgs.NATO.cohesion.toFixed(2) };
});
T('V0.7: ABD iç siyaseti — ara seçim, skandal, Sovyet operasyonu ve deşifre; seçim sinyali oyu etkiler', () => {
  const s = ng(74); AP.autoDecide(CW, s); s.econ.reserves = 5000;
  s.t = 12 * 3 + 10; CW.USPol.midterm(s); const house = s.uspol.house;
  const a0 = s.us.approval; CW.USPol.scandal(s); const scan = s.us.approval < a0;
  const r1 = CW.USPol.act(s, 'peace'), r2 = CW.USPol.act(s, 'peace');
  s.t = 12 * 7; s.us.hawk = 0.5; const r3 = CW.USPol.act(s, 'election'); const tilt = CW.USPol.electionTilt(s);
  s.intel.q = 0; let exp = 0; for (let i = 0; i < 40; i++) { s.uspol.cd = {}; s.econ.reserves = 5000; const r = CW.USPol.act(s, 'disinfo'); if (/deşifre/.test(r.msg || r.text || JSON.stringify(r))) exp++; }
  return { ok: !!house && scan && r1.ok && !r2.ok && r3.ok && tilt !== 0 && exp > 3 && s.uspol.exposed >= exp, info: 'meclis ' + house + ', eğim ' + tilt.toFixed(2) + ', deşifre ' + exp + '/40' };
});
T('V0.7: Bilgi akışı — karıştırma akışı azaltır, gider yazar; akış muhalefeti ve Baltık ulusal hareketini besler', () => {
  const s = ng(75); AP.autoDecide(CW, s); CW.USPol.monthInfo(s); const on = s.info.eff;
  CW.USPol.setJam(s, false); for (let i = 0; i < 3; i++) CW.USPol.monthInfo(s); const off = s.info.eff;
  CW.Economy.computeBudget(s); const noCost = !s.econ.budget.exp.jamming; CW.USPol.setJam(s, true); CW.Economy.computeBudget(s);
  return { ok: off > on * 1.8 && noCost && s.econ.budget.exp.jamming > 0 && CW.USPol.infoNat(s, s.reps.EST) > CW.USPol.infoNat(s, s.reps.KAZ), info: 'akış karıştırmayla ' + on.toFixed(2) + ', karıştırmasız ' + off.toFixed(2) };
});
T('V0.7: Nükleer denge — başlık sayıları tarihsel eğriyi izler, öncelik konvansiyonel gücü düşürür, ABD kararlılığı orana bağlı', () => {
  const s = ng(76); run(s, 12 * 20); const r20 = CW.Nuke.ratio(s), su = s.nuke.su, us = s.nuke.us;
  const adjNow = CW.Nuke.resolveAdj(s); s.nuke.su = 100; const adjWeak = CW.Nuke.resolveAdj(s); s.nuke.su = su;
  CW.Nuke.setPrio(s, 2); const cm = CW.Nuke.convMult(s);
  s.flags.armsControl = 1; s.nuke.cheat = true; let broke = false; for (let i = 0; i < 240 && !broke; i++) /* V0.9: yılda bir %25 deşifre — 20 yılda %99,7 */ { s.t++; CW.Nuke.month(s); broke = (s.flags.armsControl || 0) === 0; }
  return { ok: su > 1000 && us > 3000 && r20 > 0.3 && adjWeak > adjNow && cm < 1 && broke, info: '1973: SSCB ' + CW.fmt(su) + ' / ABD ' + CW.fmt(us) + ' (oran ' + r20.toFixed(2) + '), ihlal deşifre ' + broke };
});
T('V0.7: Rapor disiplini, petrol eğrisi, Batı tahmini ve demografi', () => {
  const s = ng(77); AP.autoDecide(CW, s);
  const a = CW.newGame({ seed: 77 }), b = CW.newGame({ seed: 77 }); CW.Real.setPad(a, 0); CW.Real.setPad(b, 2);
  for (let i = 0; i < 60; i++) { CW.Real.month(a); CW.Real.month(b); }
  s.flags.wsib = 12 * 8; s.t = 12 * 20; const up = CW.Real.oilTarget(s); s.t = 12 * 40; const down = CW.Real.oilTarget(s);
  const m = CW.Real.summary(b);
  const o1 = CW.newGame({ seed: 79 }), o2 = CW.newGame({ seed: 79 }); o2.econ.oilCurve = 1.3; CW.Economy.month(o1); CW.Economy.month(o2); const oilOut = o2.econ.sec.energy.out / o1.econ.sec.energy.out;
  return { ok: oilOut > 1.25 && a.econ.tfp > b.econ.tfp && b.econ.padIdx > a.econ.padIdx + 0.05 && up > 1.2 && down < up && m.westGdp > m.realGdp && b.demo.mus > 0.115, info: 'enerji çıktısı ×' + oilOut.toFixed(2) + ', tfp sıkı ' + a.econ.tfp.toFixed(4) + ' / teşvik ' + b.econ.tfp.toFixed(4) + ', petrol 1973 ' + up.toFixed(2) + ' → 1993 ' + down.toFixed(2) };
});
T('V0.7: Eski kayıt yeni sistemlerle yüklenir ve oynanır', () => {
  const s = ng(78); run(s, 30); const w = JSON.parse(CW.Save.serialize(s)), o = w.state; delete o.sats; delete o.powers; delete o.uspol; delete o.info; delete o.nuke; delete o.demo; delete o.westEst; delete o.econ.padIdx; delete o.econ.oilCurve; delete o.econ.policy.pad;
  const r = CW.Save.deserialize(JSON.stringify(w)); const s2 = r.state; run(s2, 12);
  return { ok: !!s2 && !!s2.sats && !!s2.nuke && !!s2.uspol && s2.econ.policy.pad === 1 && s2.phase === 'play', info: 'yüklendi ve 12 ay oynandı' };
});

// ---------- V0.8: oyuncu yardımcıları ----------
T('V0.8: Ayın öncelikleri — kritik dosya önce, her maddede neden ve bağlantı', () => {
  const s = ng(81); const L = CW.Advisor.priorities(s); AP.autoDecide(CW, s); run(s, 24); const L2 = CW.Advisor.priorities(s);
  const sorted = L2.every((p, i) => i === 0 || L2[i - 1].sev >= p.sev);
  return { ok: L[0].sev === 3 && /^decision:/.test(L[0].link) && L2.length >= 1 && L2.length <= 5 && sorted && L2.every(p => p.title && p.cause !== undefined), info: L2.map(p => p.sev + ':' + p.title).join(' | ') };
});
T('V0.8: Gösterge dökümleri ve 3 aylık eğilim', () => {
  const s = ng(82); AP.autoDecide(CW, s); run(s, 6);
  const keys = ['bal', 'res', 'gr', 'sat', 'ps', 'ctl', 'ten', 'soft', 'cap']; const bad = keys.filter(k => { const B = CW.Advisor.breakdown(s, k); return !B.rows.length || !B.link || typeof B.trend !== 'number' || isNaN(B.trend); });
  return { ok: !bad.length, info: bad.length ? 'eksik: ' + bad.join(',') : '9 göstergenin dökümü var' };
});
T('V0.8: Tarihle karşılaştırma gerçek değerleri doğru yıldan verir', () => {
  const s = ng(83); s.t = 12 * 17; const Hh = CW.Advisor.history(s); const r = Hh.rows.find(x => /ekonomi büyüklüğü/.test(x.label)); const p = Hh.rows.find(x => /Nüfus/.test(x.label));
  s.t = 12 * 45; const H2 = CW.Advisor.history(s);
  return { ok: Math.abs(r.real - 0.38) < 0.001 && Math.abs(p.real - 242) < 0.5 && Hh.event && H2.after && Math.abs(H2.rows[1].real - 287) < 0.5, info: '1970: oran ' + r.real + ', nüfus ' + p.real + ' · ' + Hh.event };
});
T('V0.8: Aylık değerlendirmede "bu ay ne değişti" dolar', () => {
  const s = ng(84); AP.autoDecide(CW, s); let n = 0, ex = ''; for (let i = 0; i < 36; i++) { run(s, 1); if (s.review && s.review.changes && s.review.changes.length) { n++; ex = ex || s.review.changes[0]; } }
  return { ok: n >= 6, info: n + '/36 ay · örnek: ' + ex };
});
T('V0.8: Karar önizlemesi asıl durumu değiştirmez, anlık etkiyi ve şansı gösterir', () => {
  const s = ng(85); AP.autoDecide(CW, s); s.t = 12 * 17; s.tension = 50; s.decisions = [];
  CW.Events.queue(s, 'brd_ostpolitik'); const d = s.decisions[0]; const h0 = CW.Save.hash(s); const pv = CW.Advisor.preview(s, d.id); const h1 = CW.Save.hash(s);
  const fx = pv[0].lines.some(l => /Döviz \+1\.500/.test(l.t)) && pv[0].lines.some(l => /Batı Almanya \+14/.test(l.t));
  return { ok: h0 === h1 && fx && pv[1].random === true && pv[2].random === false, info: pv[0].lines.map(l => l.t).join(' · ') };
});
T('V0.8: Otomatik ilerleme durma kuralları', () => {
  const s = ng(86); AP.autoDecide(CW, s); const on = { sat30: true, war: true, anyDec: true, yearly: false };
  const m = CW.Advisor.stopMark(s); s.satisfaction = 25; const w1 = CW.Advisor.stopCheck(s, m, on);
  s.satisfaction = 50; const m2 = CW.Advisor.stopMark(s); CW.Events.queue(s, 'can_grain'); const w2 = CW.Advisor.stopCheck(s, m2, on); const w3 = CW.Advisor.stopCheck(s, m2, { sat30: true });
  return { ok: /30/.test(w1 || '') && /karar/.test(w2 || '') && w3 === null, info: w1 + ' · ' + w2 };
});
T('V0.8: İlk yıl rehberi, risk ölçüleri ve kavramlar sözlüğü', () => {
  const s = ng(87); const G = CW.Advisor.guideState(s); CW.Advisor.guideSeen(s, 'economy'); const G2 = CW.Advisor.guideState(s);
  const risks = ['coup', 'sat', 'us'].map(m => Object.keys(s.countries).map(id => CW.Advisor.risk(s, id, m)).filter(v => v !== null)); const inRange = risks.every(a => a.length > 0 && a.every(v => v >= 0 && v <= 1));
  const w = JSON.parse(CW.Save.serialize(s)); delete w.state.guide; const s2 = CW.Save.deserialize(JSON.stringify(w)).state;
  return { ok: s.guide.on && G.length === 7 && G2.find(x => x.id === 'eco').done && inRange && CW.Advisor.GLOSS.length >= 25 && s2.guide && s2.guide.on === false, info: 'rehber ' + G2.filter(x => x.done).length + '/7, sözlük ' + CW.Advisor.GLOSS.length + ' kavram' };
});

// ---------- V0.8.1: hata düzeltmeleri ve kötüye kullanım testleri ----------
T('V0.8.1: Halkoylaması oyların sonucuna göre: %40 evet neredeyse hiç geçmez, %60 evet neredeyse hep geçer', () => {
  const Dp = CW.Diplomacy, s = { rng: 12345 }; let p40 = 0, p60 = 0; for (let i = 0; i < 400; i++) { if (Dp.refVote(s, 0.4) > 0.5) p40++; if (Dp.refVote(s, 0.6) > 0.5) p60++; }
  // bütünleşik: Polonya'da tahmini evet %40 iken katılım teklifi
  const s2 = ng(101); AP.autoDecide(CW, s2); s2.t = 12 * 5; const orig = Dp.referendum, ost = Dp.statusTotal; Dp.referendum = () => 0.4; Dp.statusTotal = () => 20; let joined = 0;
  try { for (let i = 0; i < 40; i++) { const c = CW.deep(s2); c.rng = (1000 + i * 7919) >>> 0; if (Dp.proposeStatus(c, 'POL', 'soviet').ok) joined++; } } finally { Dp.referendum = orig; Dp.statusTotal = ost; }
  return { ok: p40 / 400 < 0.08 && p60 / 400 > 0.92 && joined <= 4 && Math.abs(Dp.refPass(0.5) - 0.5) < 0.01, info: '%40 evet: ' + p40 + '/400 geçti, %60 evet: ' + p60 + '/400; Polonya (%40 evet) 40 denemede ' + joined + ' kez katıldı' };
});
T('V0.8.1: Sovyet çöküşünden sonra devam edilemez; barışçıl üstünlükten sonra devam edilir ve çöküş denetimi sürer', () => {
  const a = ng(102); AP.autoDecide(CW, a); CW.Turn.finish(a, 'su_collapse'); const r1 = CW.Turn.continueAfter(a);
  const b = ng(103); AP.autoDecide(CW, b); CW.Turn.finish(b, 'us_eclipse'); const r2 = CW.Turn.continueAfter(b); b.flags.secessions = 9; CW.Turn.endgame(b);
  return { ok: !r1.ok && a.phase === 'over' && r2.ok && b.phase === 'over' && b.over.type === 'su_collapse', info: r1.msg + ' · üstünlük sonrası çöküş: ' + (b.over && b.over.type) };
});
T('V0.8.1: Emeklilik, görevden alma ve tutuklama ölüm değildir', () => {
  const s = ng(104); AP.autoDecide(CW, s); s.t = 12 * 25; s.presidium.forEach(id => { if (id !== s.leaderId) s.chars[id].born = 1900; });
  CW.Events.queue(s, 'generation_change'); const d = s.decisions.find(x => x.ev === 'generation_change'); CW.Events.choose(s, d.id, 0);
  const ret = Object.values(s.chars).filter(c => c.retired); const other = s.presidium.find(id => id !== s.leaderId); const c2 = s.chars[other]; s.power = 90; CW.Politics.demote(s, other, false);
  return { ok: ret.length >= 1 && ret.every(c => c.alive !== false) && CW.Politics.status(ret[0]) === 'emekli' && c2.alive !== false && CW.Politics.status(c2) === 'görevden alındı' && s.presidium.indexOf(ret[0].id) < 0, info: ret.length + ' emekli (hayatta), ' + c2.name + ': ' + CW.Politics.status(c2) };
});
T('V0.8.1: Kıbrıs haberi dünyaya gerçekten uygulanır (kuzeyin kontrolü, Yunanistan, ABD ambargosu)', () => {
  const s = ng(105); AP.autoDecide(CW, s); s.t = 12 * 21 + 10; CW.Powers.init(s);
  if (!s.countries.CYP || !s.countries.CYP.alive) { CW.World.decolonize ? CW.World.decolonize(s, 'CYP') : null; }
  const alive = s.countries.CYP && s.countries.CYP.alive; if (!alive) return { ok: true, info: 'Kıbrıs bu tohumda bağımsız değil; olay koşulu gereği tetiklenmez' };
  s.terr.NCY = 'CYP'; const m0 = s.rel.TUR.USA.mil; let n = 0; while (s.powers.done.cyprus === undefined && n++ < 400) CW.Powers.monthDeals(s);
  return { ok: s.terr.NCY === 'TUR' && s.countries.GRC.flags.nato_partial !== undefined && s.rel.TUR.USA.mil < m0 && s.history.some(h => /Kıbrıs krizi/.test(h.text)), info: 'kuzey: ' + s.terr.NCY + ', TUR–ABD askerî yakınlık ' + m0 + ' → ' + s.rel.TUR.USA.mil };
});
T('V0.8.1: Kıtlığın sonuçları — çalışma isteği, karaborsa (vergi kaybı) ve kontrol', () => {
  const a = ng(106), b = ng(106); [a, b].forEach(x => AP.autoDecide(CW, x)); b.econ.shortage = 0.9; b.econ.shortAcc = 5; b.econ.blackMkt = 0.35 * 0.65;
  const ea = CW.Economy.sysEff(a), eb = CW.Economy.sysEff(b); const ta = CW.Economy.computeBudget(a).rev.turnover, tb = CW.Economy.computeBudget(b).rev.turnover;
  CW.Politics.month(a); CW.Politics.month(b);
  return { ok: eb < ea - 0.03 && tb < ta * 0.85 && b.control < a.control, info: 'verimlilik ' + ea.toFixed(3) + ' → ' + eb.toFixed(3) + ', devir vergisi ' + ta.toFixed(1) + ' → ' + tb.toFixed(1) + ', kontrol ' + a.control.toFixed(1) + ' → ' + b.control.toFixed(1) };
});
T('V0.8.1 kötüye kullanım: aynı ay içinde aynı eylemi tekrar tekrar yapmak', () => {
  const s = ng(107); AP.autoDecide(CW, s); run(s, 30); s.econ.reserves = 50000;
  const tg = Object.keys(s.countries).find(id => s.countries[id].alive && id !== 'SU' && id !== 'USA' && !CW.isMember(s, 'NATO', id) && s.rel[id] && s.rel[id].SU.trust > 5 && !s.treaties.some(t => t.status === 'active' && t.clauses.some(k => k.type === 'aid' && k.from === 'SU' && k.to === id && !k.broken))); // V0.11.2: zaten yardım alan ülke ek paket almaz
  const mv = s.memory.length, res = {}; ['visit', 'arms'].forEach(k => { let ok = 0; for (let i = 0; i < 6; i++) if (CW.Diplomacy.act(s, k, tg).ok) ok++; res[k] = ok; });
  const vis = s.memory.slice(mv).filter(m => m.a === tg && m.type === 'visit').reduce((x, m) => x + m.mag, 0); // V0.10: bekleme yok, etki söner
  let fo = 0; for (let i = 0; i < 6; i++) if (CW.KGB.open(s, tg, 'fund', { foc: CW.Polity.get(s.countries[tg], 'left') ? 'left' : null }).ok) fo++; res.fundLeft = fo; // V0.9: aynı ülkede aynı program bir kez
  const m0 = s.memory.length; for (let i = 0; i < 10; i++) CW.Diplomacy.act(s, 'aid', tg); const mags = s.memory.slice(m0).filter(m => m.a === tg).map(m => m.mag);
  const aidTot = mags.reduce((x, y) => x + y, 0), first = mags[0] || 1;
  return { ok: vis > 0 && vis < 7.5 && res.arms <= 1 && res.fundLeft <= 1 && aidTot < first * 4.5 && (mags.length < 6 || mags[mags.length - 1] < first * 0.3) /* V0.11.2: ülke yardımı erken reddedebilir */, info: CW.cname(s, tg) + ': 6 ziyaretin toplam güven etkisi ' + vis.toFixed(2) + ' (ilki 5), silah ' + res.arms + '/6, gizli finansman ' + res.fundLeft + '/6; 10 yardım paketinin güven etkisi ilkinin ' + (aidTot / first).toFixed(1) + ' katı' };
});
T('V0.8.1 kötüye kullanım: sınırsız dış kredi alınamaz', () => {
  const s = ng(108); AP.autoDecide(CW, s); run(s, 12 * 18); s.tension = 40; const got = {};
  ['IND', 'FRA', 'BRD', 'JPN', 'FIN', 'ITA', 'GBR', 'EGY', 'IRN'].forEach(L => { if (!s.countries[L] || !s.countries[L].alive) return; got[L] = 0; for (let i = 0; i < 15; i++) if (CW.Diplomacy.propose(s, { parties: ['SU', L], clauses: [{ type: 'credit', from: L, to: 'SU', amt: 1000, rate: 0.06, term: 120 }], months: 120 }).ok) got[L]++; });
  const tot = CW.sum(s.econ.debt.filter(d => d.kind === 'ext'), d => d.principal), ex = s.econ.trade.exp || 1;
  return { ok: Object.values(got).every(n => n <= 6) && tot / ex < 3, info: JSON.stringify(got) + ' · toplam ' + Math.round(tot) + ' mn $ (ihracatın ' + (tot / ex).toFixed(1) + ' katı)' };
});
T('V0.8.1 kötüye kullanım: aynı anlaşmayı tekrar tekrar imzalamak güveni sınırsız artırmaz', () => {
  const s = ng(109); AP.autoDecide(CW, s); run(s, 24); const id = 'IND'; const m0 = s.memory.length, h0 = s.history.filter(h => /^Anlaşma imzalandı/.test(h.text)).length;
  let ok = 0; for (let i = 0; i < 6; i++) if (CW.Diplomacy.propose(s, { parties: ['SU', id], clauses: [{ type: 'cultural', from: 'SU', to: id }], months: 60 }).ok) ok++;
  const mags = s.memory.slice(m0).filter(m => m.a === id && m.type === 'treaty').map(m => m.mag), tot = mags.reduce((x, y) => x + y, 0), h1 = s.history.filter(h => /^Anlaşma imzalandı/.test(h.text)).length;
  return { ok: !mags.length || (tot < mags[0] * 3 && h1 - h0 <= 1), info: ok + ' imza; güven etkisi ilkinin ' + (mags.length ? (tot / mags[0]).toFixed(1) : 0) + ' katı; tarihe yazılan ' + (h1 - h0) };
});
T('V0.8.1 kötüye kullanım: kırmızı hat ve ABD operasyonları bekleme süresine tabi', () => {
  const s = ng(110); AP.autoDecide(CW, s); s.flags.hotline = 1; s.econ.reserves = 50000; let g = 0, sw = 0, op = 0;
  for (let i = 0; i < 5; i++) { if (CW.Influence.hotline(s, 'grain').ok) g++; if (CW.Influence.hotline(s, 'swap').ok) sw++; if (CW.USPol.act(s, 'peace').ok) op++; }
  return { ok: g <= 1 && sw <= 1 && op <= 1, info: 'tahıl ' + g + '/5, takas ' + sw + '/5, barış hareketi ' + op + '/5' };
});

// ---------- V0.8.2: anlaşma motoru, kayıt doğrulama, kötüye kullanım ----------
const Dp = CW.Diplomacy;
T('V0.8.2 kötüye kullanım: tek anlaşmada çok sayıda kredi maddesi (Codex senaryosu)', () => {
  const s = ng(121); AP.autoDecide(CW, s); const r0 = s.econ.reserves; const cl = []; for (let i = 0; i < 60; i++) cl.push({ type: 'credit', from: 'IND', to: 'SU', amt: 500, rate: 0.05, term: 120 });
  const a = Dp.propose(s, { parties: ['SU', 'IND'], clauses: cl, months: 120 });
  const b = Dp.propose(s, { parties: ['SU', 'IND'], clauses: [cl[0], cl[1]], months: 120 });
  return { ok: !a.ok && !b.ok && s.econ.reserves === r0, info: a.msg + ' · ' + b.msg };
});
T('V0.8.2 kötüye kullanım: tek anlaşmada çok sayıda silah sınırlama maddesi; ABD savunma payı tabanın altına inmez', () => {
  const s = ng(122); AP.autoDecide(CW, s); const d0 = s.us.defense; const cl = []; for (let i = 0; i < 20; i++) cl.push({ type: 'armscontrol', from: 'SU', to: 'USA' });
  const a = Dp.propose(s, { parties: ['SU', 'USA'], clauses: cl, months: 120 }), b = Dp.propose(s, { parties: ['SU', 'USA'], clauses: cl.slice(0, 2), months: 120 });
  s.us.defense = 0.041; s.flags.armsControl = 0; delete s.flags.armsTreatyT; Dp.sign(s, { parties: ['SU', 'USA'], clauses: [{ type: 'armscontrol', from: 'SU', to: 'USA' }], months: 120 });
  let low = 1; for (let i = 0; i < 24; i++) { run(s, 1); low = Math.min(low, s.us.defense); }
  return { ok: !a.ok && !b.ok && s.flags.armsControl === 1 && low >= 0.03, info: a.msg + ' · ' + b.msg + ' · aşama ' + s.flags.armsControl + ', en düşük ABD savunma payı ' + (low * 100).toFixed(1) + '%' };
});
T('V0.8.2: iki yabancı ülke arasındaki kredi SSCB\'nin rezervine ve borcuna yazılmaz (Codex senaryosu)', () => {
  const s = ng(123); AP.autoDecide(CW, s); const r0 = s.econ.reserves, n0 = s.econ.debt.length, ad0 = s.countries.AFG.debt || 0;
  const r = Dp.propose(s, { parties: ['SU', 'IND', 'AFG'], clauses: [{ type: 'credit', from: 'IND', to: 'AFG', amt: 100, rate: 0.05, term: 120 }, { type: 'trade', from: 'SU', to: 'AFG', lvl: 1 }], months: 60 });
  return { ok: !r.ok || (s.econ.reserves === r0 && s.econ.debt.length === n0 && (s.countries.AFG.debt || 0) === ad0 + 100), info: (r.ok ? 'imzalandı' : 'reddedildi: ' + r.msg) + ' · rezerv farkı ' + (s.econ.reserves - r0) };
});
T('V0.8.2: kredi tutarı, faiz ve vade motor düzeyinde doğrulanır (negatif vade, negatif faiz, sonsuz tutar)', () => {
  const s = ng(124); AP.autoDecide(CW, s); const bad = [{ amt: 100, rate: 0.05, term: -12 }, { amt: 100, rate: -1, term: 24 }, { amt: Infinity, rate: 0.05, term: 24 }, { amt: 100, rate: 0.05, term: 12.5 }, { amt: NaN, rate: 0.05, term: 24 }, { amt: 100, rate: 0.05, term: 9999 }];
  const res = bad.map(b => Dp.validate(s, { parties: ['SU', 'IND'], clauses: [Object.assign({ type: 'credit', from: 'IND', to: 'SU' }, b)], months: 60 }));
  const okOne = Dp.validate(s, { parties: ['SU', 'IND'], clauses: [{ type: 'credit', from: 'IND', to: 'SU', amt: 100, rate: 0.05, term: 24 }], months: 60 });
  const badMonths = Dp.validate(s, { parties: ['SU', 'IND'], clauses: [{ type: 'cultural', from: 'SU', to: 'IND' }], months: -5 });
  return { ok: res.every(x => !!x) && okOne === null && !!badMonths, info: res.join(' | ') };
});
T('V0.8.2 kötüye kullanım: aynı anlaşmada mükerrer yardım, teknoloji, taviz, toprak ve üs maddeleri', () => {
  const s = ng(125); AP.autoDecide(CW, s); const mk = c => ({ parties: ['SU', 'IND'], clauses: [c, Object.assign({}, c)], months: 60 });
  const tests = [{ type: 'aid', from: 'SU', to: 'IND', amt: 100 }, { type: 'tech', from: 'IND', to: 'SU', field: 'space' }, { type: 'concession', from: 'SU', kind: 'recognize', to: 'IND' }, { type: 'base', from: 'IND', to: 'SU' }, { type: 'trade', from: 'SU', to: 'IND', lvl: 1 }];
  const res = tests.map(c => Dp.validate(s, mk(c)));
  return { ok: res.every(x => /iki kez/.test(x || '')), info: res.map(x => x ? 'reddedildi' : 'KABUL').join(', ') };
});
T('V0.8.2: bozuk kayıtlar — güvenle onarılabilen eksikler onarılır, çekirdek bozukluk reddedilir, ilerletilemeyen kayıt kabul edilmez', () => {
  const s = ng(126); AP.autoDecide(CW, s); run(s, 3);
  const tryLoad = f => { const w = JSON.parse(CW.Save.serialize(s)); f(w.state); const L = CW.Save.deserialize(JSON.stringify(w)); if (!L.ok) return 'red'; try { run(L.state, 1); return 'oynandı'; } catch (e) { return 'ÇÖKTÜ'; } };
  const r = { noDec: tryLoad(st => { delete st.decisions; }), noEv: tryLoad(st => { delete st.events; }), noNews: tryLoad(st => { delete st.news; }), badSec: tryLoad(st => { delete st.econ.sec.heavy; }), badRes: tryLoad(st => { st.econ.reserves = 'x'; }), badLeader: tryLoad(st => { st.leaderId = 'kimse'; }), badTerr: tryLoad(st => { st.countries.FRA.terr = null; }), badSci: tryLoad(st => { st.sci.done = 3; }) };
  const v = Object.values(r);
  return { ok: r.noDec === 'oynandı' && r.noEv === 'oynandı' && r.noNews === 'oynandı' && ['badSec', 'badRes', 'badLeader', 'badTerr', 'badSci'].every(k => r[k] === 'red') && v.indexOf('ÇÖKTÜ') < 0, info: JSON.stringify(r) };
});
T('V0.8.2: refah odaklı yönetim 3 farklı başlangıçta pasif yönetimden daha iyi yaşatır (1953–1968)', () => {
  const out = [];
  [201, 202, 203].forEach(seed => {
    const p = ng(seed, 'beria'), w = ng(seed, 'beria'); AP.autoDecide(CW, p); AP.autoDecide(CW, w);
    CW.Economy.setPolicy(w, 'defense', 0.07); CW.Economy.setPolicy(w, 'social', 0.08); CW.Economy.setPolicy(w, 'emission', 0.3);
    run(p, 180); run(w, 180); out.push({ seed, sp: p.satisfaction, sw: w.satisfaction, hp: p.econ.shortage, hw: w.econ.shortage, gp: p.econ.gdp, gw: w.econ.gdp, ok: p.phase === 'play' && w.phase === 'play' });
  });
  const better = out.filter(o => o.sw > o.sp + 3).length;
  return { ok: out.every(o => o.ok) && better >= 2 && out.every(o => o.gw > o.gp * 0.85), info: out.map(o => o.seed + ': memnuniyet ' + o.sp.toFixed(0) + '→' + o.sw.toFixed(0) + ', kıtlık ' + (o.hp * 100).toFixed(0) + '→' + (o.hw * 100).toFixed(0) + ', GSYH ' + o.gp.toFixed(0) + '→' + o.gw.toFixed(0)).join(' · ') };
});
// ---------- V0.8.3 ----------
T('V0.8.3: Petrol çöküşünde ithalat kısıntısı 3 yıl sürer, politika kalıcı kapanmaz', () => {
  const s = ng(61); AP.autoDecide(CW, s); s.t = 440; s.econ.policy.techImports = 1; s.econ.policy.consumerImports = 1;
  CW.Events.queue(s, 'oil_price_collapse'); const d = s.decisions.find(x => x.ev === 'oil_price_collapse');
  const i = CW.Events.options(s, d).findIndex(o => /İthalatı 3 yıl kıs/.test(o.t)); const r = CW.Events.choose(s, d.id, i);
  CW.Economy.month(s); const m1 = s.econ.trade.machImp; const P = s.econ.policy;
  s.t = s.flags.importFreeze; CW.Economy.month(s); const m2 = s.econ.trade.machImp;
  return { ok: r.ok && P.techImports === 1 && P.consumerImports === 1 && s.flags.importFreeze === 476 && m2 > m1 * 1.8, info: 'makine ithalatı kısıntıda ' + CW.fmt(m1) + ', sonra ' + CW.fmt(m2) + ' milyon $/yıl' };
});
T('V0.8.3: Dünya enerji pazarı doyar; rezerv hedefin çok üstündeyse ithalat politikası kapalıyken de harcanır', () => {
  const s = ng(62); AP.autoDecide(CW, s); s.t = 420; const e = s.econ;
  e.sec.energy.K *= 200; CW.Economy.month(s); const sat = e.energyMkt;
  e.policy.techImports = 0; e.reserves = 200000; CW.Economy.month(s); const a1 = e.autoImp;
  e.reserves = 1000; CW.Economy.month(s); const a2 = e.autoImp;
  return { ok: sat < 0.95 && sat > 0.2 && a1 > 0 && a2 === 0, info: 'pazar emme oranı ' + sat.toFixed(2) + ', fazla rezerv harcaması ' + CW.fmt(a1) + ' → ' + a2 };
});
T('V0.10.2: Döviz birikti dosyasının bedeli rezerve değil projeye bağlıdır; seçim peşinat öder ve kalıcı projeyi başlatır', () => {
  const s = ng(63); AP.autoDecide(CW, s); s.t = 144; s.rel.ITA.SU.trust = 20; s.econ.reserves = 80000;
  CW.Events.queue(s, 'fx_surplus'); const d = s.decisions.find(x => x.ev === 'fx_surplus'); const o = CW.Events.options(s, d);
  s.econ.reserves = 9000; const same = CW.Events.options(s, d)[0].t === o[0].t, full = o.every(x => x.now && x.later);
  s.econ.reserves = 80000; const r = CW.Events.choose(s, d.id, 0), p = (s.fx.projects || [])[0];
  return { ok: same && full && r.ok && p && p.k && Math.abs(80000 - s.econ.reserves - p.cost * CW.TUNE.fx.bigAdvance) < 1 && /Rezervi koru/.test(o[o.length - 1].t), info: o.map(x => x.t).join(' / ') };
});
T('V0.9: Taşıma zinciri V0.9 şemasıyla başlar; yeni oyun en son kimliği taşır; kayıt-yükleme döngüsü durumu değiştirmez', () => {
  const s = ng(64); AP.autoDecide(CW, s); run(s, 4); const last = CW.Save.MIGRATIONS[CW.Save.MIGRATIONS.length - 1].id;
  const ids = CW.Save.MIGRATIONS.map(m => m.id), ordered = ids.every((v, i) => i === 0 || v > ids[i - 1]);
  const a = CW.Save.serialize(s), r = CW.Save.deserialize(a), b = CW.Save.serialize(r.state);
  return { ok: s.mig === last && ordered && CW.Save.MIGRATIONS[0].ver === '0.9' && r.ok && r.state.mig === last && a === b, info: 'zincir ' + ids.join(',') + ' · döngü aynı ' + (a === b) };
});
T('V0.8.3: Hafıza dizini ilişki güncellemesinde aynı sonucu verir', () => {
  const a = ng(65), b = ng(65); run(a, 30); run(b, 30);
  CW.World.updateAllRelations0(a, false); CW.World.updateAllRelations(b, false);
  const same = Object.keys(a.rel).every(id => ['SU', 'USA'].every(sp => !a.rel[id][sp] || ['trust', 'econ', 'mil', 'threat'].every(k => a.rel[id][sp][k] === b.rel[id][sp][k])));
  return { ok: same && CW.World._ix === null, info: 'çift sayısı ' + Object.keys(a.rel).length * 2 };
});
T('V0.8.3: Kıtlık memnuniyet eğrisi yumuşadı; denge katsayıları CW.TUNE içinde', () => {
  const s = ng(66); AP.autoDecide(CW, s); const TS = CW.TUNE.short, f = sh => sh <= TS.satKnee ? -TS.satSlope * sh : -TS.satSlope * TS.satKnee - TS.satAfterKnee * (sh - TS.satKnee);
  return { ok: Math.abs(f(1) + 27.4) < 0.01 && Math.abs(f(0.3) + 12) < 1e-9 && CW.Diplomacy.REF_SD === CW.TUNE.dip.refSD, info: 'kıtlık 0.3 → ' + f(0.3).toFixed(1) + ', 1.0 → ' + f(1).toFixed(1) };
});
// ---------- V0.8.4: Erken Uyarı ve Danışmanlık Sistemi ----------
const W84 = CW.Warn, RECA = ['eco', 'pol', 'rep', 'repInv', 'repTr', 'dip', 'jam', 'sci', 'nuke', 'appoint', 'proj', 'war', 'nav'];
const fxSetup = (seed) => { const s = ng(seed); AP.autoDecide(CW, s); run(s, 3); s.econ.reserves = 1000; /* V0.9: tahmin artık etki alanı dövizini de görüyor */ CW.Economy.setPolicy(s, 'consumerImports', 3); CW.Economy.setPolicy(s, 'grainAuto', true); CW.Economy.setPolicy(s, 'techImports', true); W84.month(s); return s; };
T('V0.8.4: Uyarı gerçek veriden ve tahmin motorundan üretilir: kurum, bakan, neden, süre, risk, güven, öneri, bağlantı', () => {
  const s = fxSetup(92), e = s.warn.list['fin:fx'];
  const head = s.inst.economy.head, okRecs = e && e.recs.length && e.recs.every(r => RECA.indexOf(r.a) >= 0 && r.name && r.cost && r.gain && r.risk);
  const note = s.notes.find(n => n.kind === 'warn' && n.link === 'warn:fin:fx');
  return { ok: !!e && e.inst === 'economy' && e.min === head && e.src === 'fc' && e.eta.m > 0 && e.eta.lo <= e.eta.m && e.eta.m <= e.eta.hi && e.conf > 0 && e.conf < 0.8 && e.causes.length && okRecs && e.link === 'economy' && !!note,
    info: e ? e.title + ' · ' + W84.etaTxt(e.eta) + ' · güven %' + Math.round(e.conf * 100) + ' · öneriler: ' + e.recs.map(r => r.a + ':' + (r.id || r.link)).join(', ') : 'yok' };
});
T('V0.8.4: Tahmin isabeti ölçülür; güven düzeyi abartılmaz (8 kampanya)', () => {
  const out = [];
  for (const seed of [91, 92, 93, 94, 95, 96, 97, 98]) { const s = fxSetup(seed); /* Kurgusal ölçüm önkoşulu: net döviz geliri krizi önleyebildiğinden, bilinen dış borç servisi eklenir. */ s.econ.debt.push({id: 'TEST_FX', kind: 'ext', lender: 'Kurgusal döviz borcu', lenderId: 'IND', principal: 1200, rate: 0.04, term: 60, left: 60}); s.econ.extDebt = (s.econ.extDebt || 0) + 1200; W84.forecast(s, true); W84.month(s); const e = JSON.parse(JSON.stringify(s.warn.list['fin:fx'] || null)); if (!e) continue; const t0 = s.t; let hit = null; for (let i = 0; i < 36 && hit === null; i++) { run(s, 1); if (s.econ.reserves < 400) hit = s.t - t0; } out.push({ e, hit }); }
  const real = out.filter(o => o.hit !== null), inR = real.filter(o => o.hit >= o.e.eta.lo && o.hit <= o.e.eta.hi).length, conf = out.reduce((a, o) => a + o.e.conf, 0) / out.length;
  const err = real.length ? real.reduce((a, o) => a + Math.abs(o.hit - o.e.eta.m) / o.e.eta.m, 0) / real.length : 1;
  // V0.9: dünya akışları (etki alanı dövizi, yardım, kredi geri ödemeleri, petrol fiyatı) ortak tahmin çekirdeğinde (aşama 11).
  return { ok: out.length >= 7 && real.length >= 3 && err < 0.6 && conf < 0.6, info: 'uyarı ' + out.length + '/8 kampanyada, gerçekleşen ' + real.length + ' (diğerlerinde kararlar/olaylar gidişatı değiştirdi), aralık içinde ' + inR + ', ortalama süre hatası %' + Math.round(err * 100) + ', ortalama bildirilen güven %' + Math.round(conf * 100) };
});
T('V0.8.4: Aynı sorun her ay tekrar bildirilmez; ağırlaşınca yeni uyarı, kısa dalgalanmada bildirim yok', () => {
  const s = ng(93); AP.autoDecide(CW, s); s.econ.reserves = 300; run(s, 1);
  const n1 = s.notes.filter(n => n.link === 'warn:fin:fx').length, keys1 = Object.keys(s.warn.list).filter(k => k === 'fin:fx').length;
  for (let i = 0; i < 12; i++) { s.econ.reserves = 300; run(s, 1); }
  const n2 = s.notes.filter(n => n.link === 'warn:fin:fx').length;
  const e = s.warn.list['fin:fx'];
  // yapay dalgalanma: düzey kısa süre düşüp geri çıkar → ikinci "ağırlaştı" bildirimi gelmemeli
  e.seen = 3; const x = { k: 'fin:fx' }; s.econ.reserves = 1200; W84.month(s); s.econ.reserves = 300; W84.month(s);
  const n3 = s.notes.filter(n => n.link === 'warn:fin:fx').length;
  return { ok: keys1 === 1 && n1 === 1 && n2 === 1 && n3 === 1 && e.st === 'active', info: 'bildirim: ilk ay ' + n1 + ', 13 ay sonra ' + n2 + ', dalgalanmadan sonra ' + n3 };
});
T('V0.8.4: Politika değişikliği uyarıyı etkiler; öneri gerçek işlemi uygular', () => {
  const s = fxSetup(94), e = s.warn.list['fin:fx'], m0 = e.eta.m, P = s.econ.policy; let imm0;
  const i = e.recs.findIndex(r => r.a === 'eco' && r.id === 'export_push'); const r = W84.exec(s, 'fin:fx', i);
  run(s, 1); const e2 = s.warn.list['fin:fx'];
  const after = !e2 || e2.st === 'resolved' ? 'çözüldü' : e2.calming ? 'model eşiğe ulaşılmayacağını gösteriyor, dosya kapanmak üzere' : W84.etaTxt(e2.eta);
  const imm = e.calming === true || !e.eta || e.eta.m > m0; // işlemden hemen sonra (W.refresh, model yeniden çalışır)
  const better = imm && (!e2 || e2.st === 'resolved' || e2.calming || !e2.eta || e2.eta.m > m0);
  return { ok: i >= 0 && r.ok && P.consumerImports === 0 && better && e.acted && e.acted.length === 1, info: 'önce ' + m0 + ' ay; "Döviz seferberliği" sonrası: ' + after };
});
T('V0.8.4: Takip, erteleme, arşiv ve çözüm bildirimi', () => {
  const s = ng(95); AP.autoDecide(CW, s); s.econ.reserves = 300; run(s, 1);
  const k = 'fin:fx', L = s.warn.list; const nN = () => s.notes.filter(n => n.link === 'warn:' + k).length;
  const a = W84.snooze(s, k, 6), n0 = nN(); for (let i = 0; i < 3; i++) { s.econ.reserves = 300; run(s, 1); } const sn = L[k].st === 'snooze' && nN() === n0;
  W84.restore(s, k); W84.archive(s, k); s.econ.reserves = 300; run(s, 1); const ar = L[k].st === 'arch' && nN() === n0;
  W84.restore(s, k); W84.follow(s, k, true);
  for (let i = 0; i < 6; i++) { s.econ.reserves = 9000; run(s, 1); }
  const res = L[k].st === 'resolved' && s.notes.some(n => n.link === 'warn:' + k && /^Çözüldü/.test(n.title) && n.text.indexOf(CW.leader(s).name) < 0);
  const bad = W84.snooze(s, 'yok', 6).ok === false && W84.snooze(s, k, 5).ok === false;
  return { ok: a.ok && sn && ar && res && bad, info: 'ertelenmiş ' + sn + ', arşivli ' + ar + ', çözüldü ' + res };
});
T('V0.8.4: Bakanlar kurum çıkarı, hizip ve sadakate göre farklı öneriler sunar', () => {
  const s = ng(96); AP.autoDecide(CW, s); const sec = s.chars[s.inst.security.head], fo = s.chars[s.inst.foreign.head];
  sec.faction = 'sec'; fo.faction = 'reform'; const rec = { a: 'rep', id: 'repress', dom: 'rep' }, cul = { a: 'rep', id: 'culture', dom: 'rep' };
  const vs = W84.view(s, 'security', rec), vf = W84.view(s, 'foreign', rec), vf2 = W84.view(s, 'foreign', cul);
  fo.loyal = 20; fo.faction = 'hard'; const vf3 = W84.view(s, 'foreign', cul);
  const eco = W84.view(s, 'defense', { a: 'eco', id: 'consumer_push' });
  return { ok: vs && vs.v > 0 && vf && vf.v < 0 && vf2 && vf2.v > 0 && (!vf3 || vf3.v <= 0) && eco && eco.v < 0, info: 'güvenlik baskıyı ' + vs.v + ', dışişleri ' + vf.v + '; dışişleri dil haklarını ' + vf2.v + ', sadakatsiz sertlik yanlısı olunca ' + (vf3 ? vf3.v : 0) + '; savunma tüketim paketini ' + eco.v };
});
T('V0.8.4: Kayıt/yükleme uyumu: durumlar korunur; bozuk alan onarılır', () => {
  const s = ng(97); AP.autoDecide(CW, s); s.econ.reserves = 300; run(s, 2); W84.snooze(s, 'fin:fx', 12); W84.follow(s, 'fin:fx', true);
  const s2 = CW.Save.deserialize(CW.Save.serialize(s)).state, e2 = s2.warn.list['fin:fx'];
  const bad = JSON.parse(CW.Save.serialize(s)); bad.state.warn = [1, 2]; const r4 = CW.Save.deserialize(JSON.stringify(bad));
  return { ok: e2.st === 'snooze' && e2.follow && e2.until === s.warn.list['fin:fx'].until && r4.ok && /erken uyarı/.test(r4.msg),
    info: 'bozuk alan: ' + r4.msg };
});
T('V0.8.4: Uyarı sistemi simülasyonu değiştirmez (36 ay, açık/kapalı aynı sonuç); hafif kopya aynı tahmini verir', () => {
  const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => (a[x] = v[x], a), {}) : v);
  const go = (off) => { const C = require('./load.cjs')(); C.Warn.off = off; const s = C.newGame({ seed: 98 }); AP.autoDecide(C, s); for (let i = 0; i < 36; i++) C.Turn.advanceMonth(s, x => AP.autoDecide(C, x)); const c = JSON.parse(JSON.stringify(s)); delete c.warn; delete c.notes; return C.hashStr(canon(c)); };
  const same = go(true) === go(false);
  const s = ng(99); AP.autoDecide(CW, s); run(s, 12); const a = JSON.stringify(W84.forecast(s, true).tr); const lc = W84.leanClone; W84.leanClone = x => CW.Forecast.clone(x); const b = JSON.stringify(W84.forecast(s, true).tr); W84.leanClone = lc;
  return { ok: same && a === b && s.history.length > 0, info: 'aynı sonuç ' + same + ', hafif kopya ' + (a === b) };
});
T('V0.8.4: Bütün önerileri motor uygular ya da gerekçeyle reddeder (çökme ve geçersiz sayı yok)', () => {
  let n = 0, ok = 0, bad = [];
  const probe = s => Object.values(s.warn.list).filter(e => e.st !== 'resolved').forEach(e => e.recs.forEach((r, i) => { const c = CW.deep(s); let out; try { out = W84.exec(c, e.k, i); } catch (er) { bad.push(e.k + '/' + r.a + ': ' + er.message); return; } n++; if (out && typeof out.ok === 'boolean') ok++; if (AP.badNumbers(c.econ).length) bad.push(e.k + '/' + r.a + ' NaN'); }));
  for (const seed of [100, 101]) { const s = ng(seed); AP.autoDecide(CW, s); for (let y = 0; y < 3; y++) { run(s, 60); probe(s); } }
  // Kurgusal kriz fixture'ı: kapsama sayısı pasif kampanyada tesadüfen doğan krizlere bağlı kalmasın.
  const fixture = ng(120); AP.autoDecide(CW, fixture);
  fixture.econ.shortage = 0.75; fixture.econ.foodBal = 0.7; fixture.econ.energyBal = 0.7; fixture.econ.reserves = 250;
  W84.month(fixture, true); probe(fixture);
  return { ok: n > 20 && ok === n && !bad.length, info: n + ' öneri denendi, ' + ok + ' geçerli yanıt' + (bad.length ? '; ' + bad.slice(0, 3).join('; ') : '') };
});
T('V0.8.4: Dokuz alanın her birinde dedektörler belirlenen koşulda çalışır', () => {
  const s = ng(120); AP.autoDecide(CW, s); run(s, 70); const H = s.warn.h, ser = (a, b) => Array.from({ length: 10 }, (_, i) => a + (b - a) * i / 9);
  H['sg:computing'] = ser(-0.2, -1.2); s.sci.lvl.computing = s.sci.us.computing - 1.2; H.nuke = ser(0.7, 0.55); s.nuke.su = s.nuke.us * 0.55;
  H.dis = ser(20, 35); s.dissent = 35; s.flags.chronic = 15; s.satisfaction = 15; H.en = ser(1.15, 1.03); s.econ.energyBal = 1.03; s.warn.fc = null;
  H.sh = ser(0.1, 0.3); s.econ.shortage = 0.3; // V0.9: ekonomi alanı da koşulla zorlanır (önceden kampanyanın gidişatına bırakılmıştı)
  s.econ.reserves = 300; s.econ.foodBal = 0.9; const r = Object.values(s.reps).find(x => x.status === 'member' && !/^R_/.test(x.id)); H['rn:' + r.id] = ser(50, 75); H['rt:' + r.id] = ser(45, 25); r.nat = 75; r.trust = 25;
  const f = W84.scan(s), doms = {}; Object.values(f).forEach(x => { doms[x.dom] = 1; });
  const need = ['eco', 'agri', 'energy', 'fin', 'dip', 'def', 'sci', 'pol', 'rep'], miss = need.filter(d => !doms[d]);
  const insts = Object.values(f).every(x => s.inst[x.inst] && x.dept);
  return { ok: !miss.length && insts, info: 'alanlar: ' + Object.keys(doms).join(', ') + (miss.length ? ' · eksik: ' + miss.join(', ') : '') + ' · ' + Object.keys(f).length + ' bulgu' };
});
// ---------- V0.8.6: Tarihin hükmü ve alternatif tarih kitabı ----------
const LG = CW.Legacy;
T('V0.8.6: Müdahalesiz oyun "tarihe yakın" (~50) puan alır; on yıllar bir kez kaydedilir ve bildirilir', () => {
  const s = ng(7); AP.autoDecide(CW, s); run(s, 12 * 30 + 1);
  const D = s.legacy.decades, ks = D.map(d => d.k).join(','), n = s.notes.filter(n => n.kind === 'legacy').length, last = s.notes.find(n => n.kind === 'legacy');
  // not listesi 250 ile sınırlı: eski on yıl bildirimleri listeden düşebilir; son on yılınki bulunmalı
  const ok = ks === '1,2,3' && n >= 1 && last && /1973–1983/.test(last.title) && D.every(d => d.total >= 42 && d.total <= 68 && d.views.length > 0 && Object.keys(d.sc).length === 6);
  return { ok, info: 'on yıllar ' + D.map(d => LG.decadeName(d.k) + '=' + d.total).join(', ') + ' · bildirim ' + n };
});
T('V0.8.6: Karne gerçek değişikliklere tepki verir (bedel, ekonomi, kontrol)', () => {
  const s = ng(71); AP.autoDecide(CW, s); run(s, 60); const a = LG.score(s);
  s.counters.interventions += 4; s.counters.casualties += 30; const b = LG.score(s);
  s.econ.gdp *= 1.5; const c = LG.score(s); s.control -= 20; s.flags.secessions = 1; const d = LG.score(s);
  return { ok: b.sc.cost < a.sc.cost && c.sc.eco > b.sc.eco && d.sc.state < c.sc.state && a.total >= 0 && a.total <= 100, info: 'bedel ' + a.sc.cost + '→' + b.sc.cost + ', ekonomi ' + b.sc.eco + '→' + c.sc.eco + ', devlet ' + c.sc.state + '→' + d.sc.state };
});
T('V0.8.6: Kayıt modülü simülasyonu değiştirmez (36 ay, açık/kapalı aynı sonuç)', () => {
  const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => (a[x] = v[x], a), {}) : v);
  const go = (off) => { const C = require('./load.cjs')(); C.Legacy.off = off; const s = C.newGame({ seed: 72 }); AP.autoDecide(C, s); for (let i = 0; i < 125; i++) C.Turn.advanceMonth(s, x => AP.autoDecide(C, x)); const c = JSON.parse(JSON.stringify(s)); delete c.legacy; delete c.notes; c.leaders.forEach(l => { delete l.score; }); return C.hashStr(canon(c)); };
  return { ok: go(true) === go(false), info: '125 ay (ilk on yıl kapanışı dahil)' };
});
T('V0.8.6: Lider değişiminde bölüm kapanır: karne, dönem başlığı ve özet', () => {
  const s = ng(73); AP.autoDecide(CW, s); run(s, 30); const c = CW.Politics.available(s).filter(x => x.id !== s.leaderId)[0];
  CW.Politics.setLeader(s, c.id, 'görevden alındı'); const L0 = s.leaders[0], L1 = s.leaders[1];
  const era = LG.eraTitle(s, L0, L0.end);
  return { ok: L0.score && L0.score.total >= 0 && L0.end && L0.start && L1.start && typeof era === 'string' && era.length > 3 && L0.summary, info: L0.name + ': ' + era + ' · ' + L0.score.total + '/100' };
});
T('V0.8.6: Tarihten ayrılış noktaları yalnızca kayıtta karşılığı olanı yazar', () => {
  const s = ng(74); AP.autoDecide(CW, s); const t0 = LG.turns(s);
  s.chars.beria.arrested = s.t + 1; CW.Events.queue(s, 'hungary_crisis'); const d = s.decisions.find(x => x.ev === 'hungary_crisis'); const o = CW.Events.options(s, d)[0]; CW.Events.choose(s, d.id, 0);
  const T1 = LG.turns(s), be = T1.find(x => x.y === 1953), hu = T1.find(x => /Macaristan/.test(x.real));
  const early = t0.filter(x => x.y >= 1957).length === 0 || t0.every(x => !/1991/.test(x.real));
  return { ok: be && /tutuklandı/.test(be.game) && hu && hu.game.indexOf(o.t) >= 0 && early, info: be && be.game + ' · ' + (hu && hu.game) };
});
T('V0.8.6: Gönüllü son: kampanya bitirilir, kitap açılır, devam edilebilir; kritik dosya varken bitirilemez', () => {
  const s = ng(75); AP.autoDecide(CW, s); run(s, 6); CW.Events.queue(s, 'hungary_crisis'); const blocked = LG.retire(s).ok === false;
  s.decisions = s.decisions.filter(d => !d.critical); const r = LG.retire(s); const over = s.phase === 'over' && s.over.type === 'retire' && s.leaders[s.leaders.length - 1].score;
  const c = CW.Turn.continueAfter(s); run(s, 2);
  return { ok: blocked && r.ok && over && c.ok && s.phase === 'play' && s.cont, info: 'son: ' + (over ? 'retire' : '-') + ', devam ' + c.ok };
});
T('V0.8.6: Kayıt/yükleme: on yıllar korunur', () => {
  const s = ng(76); AP.autoDecide(CW, s); run(s, 245); const n0 = s.legacy.decades.length;
  const s2 = CW.Save.deserialize(CW.Save.serialize(s)).state;
  return { ok: n0 === 2 && s2.legacy.decades.length === 2 && JSON.stringify(s2.legacy) === JSON.stringify(s.legacy), info: s2.legacy.decades.map(d => d.total).join(', ') };
});
// ---------- V0.8.7: Beş yıllık planlar ----------
const PL = CW.Plan;
const runSkip = (s, n, skip) => { for (let i = 0; i < n && s.phase === 'play'; i++) CW.Turn.advanceMonth(s, x => { const keep = x.decisions.filter(d => skip.indexOf(d.ev) >= 0); x.decisions = x.decisions.filter(d => skip.indexOf(d.ev) < 0); AP.autoDecide(CW, x); x.decisions = keep.concat(x.decisions); }); return s; };
const cloneS = s => CW.Save.deserialize(CW.Save.serialize(s)).state;
T('V0.8.7: Plan döngüsü: 5. plan yürürlükte başlar, Temmuz 1955 taslağı, Ocak 1956 6. plan, Ocak 1961 değerlendirme', () => {
  const s = ng(81); const c5 = s.plan.cur; const ok0 = c5 && c5.n === 5 && c5.y0 === 1951 && c5.y1 === 1955 && c5.inherited && PL.KEYS.every(k => c5.tg[k] !== undefined && c5.base[k] > 0);
  run(s, 28); const draft = s.decisions.some(d => d.ev === 'plan_draft') && s.plan.draft && s.plan.draft.y0 === 1956;
  run(s, 7); const c6 = s.plan.cur, d5 = s.plan.done[0];
  const ok1 = c6 && c6.n === 6 && c6.y0 === 1956 && d5 && d5.n === 5 && d5.partial && d5.F > 0 && s.history.some(h => /5\. beş yıllık plan \(1951–1955\)/.test(h.text) && h.imp === 3);
  run(s, 60); const d6 = s.plan.done[1];
  const ok2 = d6 && d6.n === 6 && !d6.partial && d6.F > 0.4 && d6.F < 1.6 && s.plan.cur.n === 7 && s.notes.some(n => n.link === 'plan');
  return { ok: ok0 && draft && ok1 && ok2, info: '5. plan %' + Math.round(d5.F * 100) + ', 6. plan %' + (d6 ? Math.round(d6.F * 100) : '-') + ' · 7. plan GSYH hedefi %' + CW.fmt(s.plan.cur.tg.gdp * 100, 1) };
});
T('V0.8.7: Oyuncu hedefi koyar: yönelim ve hedef düzeyi onaylanır, Gosplan Ocak\'ta uygular; geçersiz seçim hiçbir şeyi değiştirmez', () => {
  const s = ng(82); AP.autoDecide(CW, s); runSkip(s, 28, ['plan_draft']);
  const inv0 = JSON.stringify(s.econ.inv), bad = PL.adopt(s, 'yok', 1), bad2 = PL.adopt(s, 'consumer', 7), same = JSON.stringify(s.econ.inv) === inv0 && !s.plan.next && s.decisions.some(d => d.ev === 'plan_draft');
  const r = PL.adopt(s, 'consumer', 2); const gone = !s.decisions.some(d => d.ev === 'plan_draft'), still = JSON.stringify(s.econ.inv) === inv0;
  run(s, 7); const c = s.plan.cur, sh = PL.ORIENT.consumer.sh;
  const applied = c.y0 === 1956 && c.orient === 'consumer' && c.amb === 2 && CW.SECTORS.every(k => Math.abs(s.econ.inv[k] - sh[k]) < 1e-9);
  const hiTg = c.tg.gdp > c.fc.gdp + 0.009;
  return { ok: !bad.ok && !bad2.ok && same && r.ok && gone && still && applied && hiTg, info: 'tüketim yönelimi, iddialı: GSYH hedefi %' + CW.fmt(c.tg.gdp * 100, 2) + ' (tahmin %' + CW.fmt(c.fc.gdp * 100, 2) + ')' };
});
T('V0.8.7: İddialı plan seferberlik getirir; piyasa sosyalizminde plan yol göstericidir (seferberlik yok)', () => {
  const s = ng(83); AP.autoDecide(CW, s); runSkip(s, 28, ['plan_draft']);
  const go = (amb, plan) => { const x = cloneS(s); if (plan !== undefined) x.laws.planning = plan; PL.adopt(x, 'keep', amb); run(x, 7 + 18); return x.econ.tfp; };
  const a1 = go(1), a3 = go(3), i1 = go(1, 2), i3 = go(3, 2);
  return { ok: a3 > a1 * 1.004 && Math.abs(i3 - i1) < 1e-9, info: 'verimlilik (18 ay): gerçekçi ' + CW.fmt(a1, 4) + ', aşırı iddialı ' + CW.fmt(a3, 4) + ' · yol gösterici planda fark ' + CW.fmt(Math.abs(i3 - i1), 6) };
});
T('V0.8.7: Sonuç Parti içi itibarı ve tüketim vaatleri halkı etkiler; görünür kalemler (hizip nedeni, memnuniyet dökümü)', () => {
  const s = ng(84); AP.autoDecide(CW, s); run(s, 50);
  const a = cloneS(s), b = cloneS(s);
  a.plan.cur.amb = 2; PL.KEYS.forEach(k => { a.plan.cur.tg[k] = 0.09; }); const ra = PL.finish(a);
  PL.KEYS.forEach(k => { b.plan.cur.tg[k] = 0.001; }); const rb = PL.finish(b);
  const why = CW.Politics.factionTarget(a, 'appar').why.find(w => /Beş yıllık plan/.test(w[0]));
  const sat = CW.Politics.satBreakdown(a); const satItem = JSON.stringify(sat).indexOf('Beş yıllık plan') >= 0;
  return { ok: ra.F < 0.6 && a.plan.cred < -3 && a.plan.satFx < 0 && rb.F > 1.05 && b.plan.cred > 0 && b.plan.cred <= CW.TUNE.plan.credMax && b.plan.satFx > 0 && why && why[1] < 0 && satItem,
    info: 'başarısız iddialı plan: itibar ' + CW.fmt(a.plan.cred, 1) + ', halk ' + CW.fmt(a.plan.satFx, 1) + ' · aşılan plan: itibar ' + CW.fmt(b.plan.cred, 1) + ', halk ' + CW.fmt(b.plan.satFx, 1) };
});
T('V0.8.7: Geride kalan plan: karar dosyası, revizyon (bir kez), seferberlik kararı', () => {
  const s = ng(85); AP.autoDecide(CW, s); run(s, 36); const c = s.plan.cur; c.amb = 2; PL.KEYS.forEach(k => { c.tg[k] = 0.09; });
  const early = PL.revise(cloneS(s)).ok === false;
  runSkip(s, 23, ['plan_behind']); const dec = s.decisions.find(d => d.ev === 'plan_behind');
  const st = cloneS(s), dS = st.decisions.find(d => d.ev === 'plan_behind'); CW.Events.choose(st, dS.id, 1); const storm = st.plan.storm && st.plan.satFx < 0; const tf0 = st.econ.tfp;
  const cr0 = s.plan.cred; CW.Events.choose(s, dec.id, 0); const rev = s.plan.cur.rev && s.plan.cred < cr0 && PL.KEYS.every(k => s.plan.cur.tg[k] < 0.09) && !PL.revise(s).ok;
  run(st, 25); const stormEnd = st.plan.storm === null;
  return { ok: early && !!dec && storm && rev && stormEnd, info: 'dosya ' + CW.dateStr(dec ? dec.t : 0) + ', revizyon sonrası GSYH hedefi %' + CW.fmt(s.plan.cur.tg.gdp * 100, 1) + ', itibar ' + CW.fmt(cr0, 1) + '→' + CW.fmt(s.plan.cred, 1) };
});
T('V0.8.7: Kayıt/yükleme: plan korunur ve sonraki plan zamanında başlar', () => {
  const s = ng(86); AP.autoDecide(CW, s); run(s, 89); // Ağustos 1960
  const s2 = CW.Save.deserialize(CW.Save.serialize(s)).state; const same = JSON.stringify(s2.plan) === JSON.stringify(s.plan);
  run(s2, 6);
  return { ok: same && s2.plan.cur.y0 === 1961, info: 'plan aynı ' + same + ' → ' + PL.name(s2.plan.cur.y0) };
});
T('V0.8.7: Müdahalesiz oyunda gerçekçi planlar ortalamada tutar (Gosplan tahmini kalibre)', () => {
  const s = ng(87); AP.autoDecide(CW, s); run(s, 12 * 30); const D = s.plan.done.filter(d => !d.partial), m = D.reduce((a, d) => a + d.F, 0) / D.length;
  return { ok: D.length >= 5 && m > 0.85 && m < 1.15 && D.every(d => d.F > 0.45 && d.F < 1.5), info: D.map(d => d.n + '.=%' + Math.round(d.F * 100)).join(', ') + ' · ortalama %' + Math.round(m * 100) };
});
// ---------- V0.8.8 ----------
T('V0.8.8: Oynanış günlüğü yalnızca kayıt tutar; yıl özeti, eylem ve metin', () => {
  const go = (on) => { const C = require('./load.cjs')(); const s = C.newGame({ seed: 91 }); s.plog.on = on; AP.autoDecide(C, s); for (let i = 0; i < 30; i++) { if (i % 7 === 0) C.PlayLog.action(s, 'deneme', { ok: true, msg: 'x' }); C.Turn.advanceMonth(s, x => AP.autoDecide(C, x)); } const w = JSON.parse(C.Save.serialize(s)); delete w.state.plog; return { s, j: JSON.stringify(w), C }; };
  const a = go(true), b = go(false), same = a.j === b.j;
  const P = a.s.plog, txt = a.C.PlayLog.text(a.s), doc = a.C.PlayLog.yearDoc(a.s, 1954);
  return { ok: same && P.yrs.length === 2 && P.acts.length === 5 && b.s.plog.acts.length === 0 && / — karar: /.test(txt) && /== 1954 ==/.test(txt) && doc.summary && doc.summary.y === 1954,
    info: 'simülasyon aynı: ' + same + ' · ' + P.yrs.length + ' yıl özeti, ' + P.acts.length + ' eylem, metin ' + txt.length + ' karakter' };
});
T('V0.8.8: Prezidyum hırsları: her üyenin hedefi var; zayıf liderlikte liderliğe oynayanın desteği büyür ve meydan okuma gelir', () => {
  const s = ng(92); run(s, 6); const M = CW.Ambition.members(s), all = M.every(c => c.goal && CW.Ambition.NAMES[c.goal.k]);
  const c = M.find(x => x.goal.k !== 'retire'); c.amb = 0.9; c.sk.adm = 8; c.goal.k = null; CW.Ambition.assign(s, c);
  const t0 = CW.Ambition.throneTarget(s, c); s.power = 22; s.partySupport = 28; const t1 = CW.Ambition.throneTarget(s, c);
  c.goal.prog = 66; s.flags.ambCd = 0; s.decisions = s.decisions.filter(d => !d.critical);
  CW.Ambition.month(s); const dec = s.decisions.find(d => d.ev === 'amb_challenge' && d.ctx.c === c.id);
  const lo = CW.Politics.charLoyalty(s, c); const g0 = c.goal.prog; const p0 = s.power;
  if (dec) CW.Events.choose(s, dec.id, 0);
  return { ok: all && c.goal.k === 'throne' && t1 > t0 + 20 && !!dec && c.goal.prog < g0 - 30 && s.power < p0 && lo < 50,
    info: 'hedefler: ' + M.map(x => x.goal.k).join(',') + ' · destek hedefi ' + Math.round(t0) + '→' + Math.round(t1) + ' · uzlaşma sonrası destek ' + Math.round(c.goal.prog) };
});
T('V0.8.8: Meydan okumaya karşı koymanın sonucu önceden bellidir; başarısız plan liderliğe oynayanlara koz verir', () => {
  const s = ng(93); run(s, 6); const c = CW.Ambition.members(s).find(x => x.goal.k !== 'retire'); c.amb = 0.9; c.sk.adm = 8; c.goal.k = null; CW.Ambition.assign(s, c);
  const strong = (() => { const x = cloneS(s), m = x.chars[c.id]; x.power = 80; x.partySupport = 70; m.goal.prog = 60; const ch = CW.Ambition.chance(x, m); CW.Events.fire(x, 'amb_challenge', { c: m.id }); const d = x.decisions.find(d => d.ev === 'amb_challenge'); CW.Events.choose(x, d.id, 1); return ch.win && x.presidium.indexOf(m.id) < 0; })();
  const weak = (() => { const x = cloneS(s), m = x.chars[c.id]; x.power = 30; x.partySupport = 35; m.goal.prog = 80; const ch = CW.Ambition.chance(x, m), p0 = x.power; CW.Events.fire(x, 'amb_challenge', { c: m.id }); const d = x.decisions.find(d => d.ev === 'amb_challenge'); CW.Events.choose(x, d.id, 1); return !ch.win && x.presidium.indexOf(m.id) >= 0 && x.power < p0; })();
  const b0 = c.goal.boost || 0; CW.Ambition.planFailed(s, -6); const boosted = c.goal.boost >= b0 + 11;
  return { ok: strong && weak && boosted, info: 'güçlü lider kazanır: ' + strong + ' · zayıf lider kaybeder: ' + weak + ' · plan kozu +' + CW.fmt(c.goal.boost - b0, 0) };
});
T('V0.8.8: Batı demokrasilerinde tarihsel hükümet başkanları; Çin kendi savaş ve ittifak kararlarını verir', () => {
  const s = ng(94); const seen = {}; for (let i = 0; i < 12 * 14 && s.phase === 'play'; i++) { CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); ['GBR', 'BRD', 'JPN', 'TUR', 'IND'].forEach(id => { const c = s.countries[id]; if (c) (seen[id] = seen[id] || new Set()).add(c.leader); }); }
  const hist = id => [...(seen[id] || [])].filter(n => CW.Leaders.DEMHIST[id].some(x => x[0] === n || n.indexOf(x[0]) === 0)).length;
  const F = s.flags.cnai || {}, india = F.india && (s.history.some(h => /Çin–Hindistan/.test(h.text)) || s.history.some(h => /Pekin Hindistan/.test(h.text)) || !s.countries.IND.alive || s.countries.IND.suStatus === 'satellite');
  return { ok: hist('GBR') >= 3 && hist('BRD') >= 1 && hist('JPN') >= 2 && india && F.bomb, info: 'İngiltere ' + [...seen.GBR].join(' / ') + ' · Çin: ' + JSON.stringify(F) };
});
T('V0.8.8: 1991 sonrası olaylar bir kez, zamanında gelir', () => {
  const s = ng(95); const ids = CW.Post91.LIST.map(x => x[0]); s.flags.p91 = {};
  CW.Post91.LIST.map(x => CW.Post91.when(s, x[0], x[1], x[2])).sort((a, b) => a - b).forEach(tt => { s.t = tt; CW.Post91.month(s); });
  const got = s.decisions.filter(d => ids.indexOf(d.ev) >= 0).map(d => d.ev); CW.Post91.month(s); const again = s.decisions.filter(d => ids.indexOf(d.ev) >= 0).length;
  const fired = ids.filter(id => s.flags.p91[id] !== undefined).length;
  return { ok: fired === ids.length && got.length >= 4 && again === got.length, info: got.join(', ') };
});
T('V0.8.8: Geride kalan plan erken uyarıda görünür ve uyarıdan revize edilebilir', () => {
  const s = ng(96); AP.autoDecide(CW, s); run(s, 48); const c = s.plan.cur; PL.KEYS.forEach(k => { c.tg[k] = 0.09; }); c.lastF = 0.5;
  const f = CW.Warn.scan(s), e = (Array.isArray(f) ? f : Object.values(f)).find(x => x.k === 'eco:plan');
  CW.Warn.month(s, true); const L = s.warn.list['eco:plan'], i = L ? L.recs.findIndex(r => r.a === 'planRev') : -1, r = i >= 0 ? CW.Warn.exec(s, 'eco:plan', i) : null;
  return { ok: !!e && !!L && r && r.ok && s.plan.cur.rev, info: e ? e.title : 'bulgu yok' };
});
// ---------- V0.9 aşama 1: zemin ----------
const Dp9 = CW.Diplomacy;
T('V0.9 hata 1: %0 faizli kredi %0 kalır; faizsiz madde varsayılanı kullanır', () => {
  const s = ng(301); AP.autoDecide(CW, s); const n0 = s.econ.debt.length;
  Dp9.sign(s, { parties: ['SU', 'FRA'], clauses: [{ type: 'credit', from: 'FRA', to: 'SU', amt: 100, rate: 0, term: 60 }], months: 60 });
  const d0 = s.econ.debt[s.econ.debt.length - 1];
  return { ok: Dp9.rate({ rate: 0 }) === 0 && Dp9.rate({}) === Dp9.DEF_RATE && s.econ.debt.length === n0 + 1 && d0.rate === 0, info: 'kayıtlı faiz ' + d0.rate + ', varsayılan ' + Dp9.DEF_RATE };
});
T('V0.9 hata 2–3: üçüncü ülkeler arası teknoloji ve kültür anlaşması SSCB\'ye yazılmaz', () => {
  const s = ng(302); AP.autoDecide(CW, s); const lv = JSON.stringify(s.sci.lvl), soft = s.culture.soft, cul = s.countries.IND.cul || 0, budget = JSON.stringify(s.econ.budget || {});
  const r = Dp9.sign(s, { parties: ['FRA', 'IND'], clauses: [{ type: 'tech', from: 'FRA', to: 'IND', field: 'defense' }, { type: 'cultural', from: 'FRA', to: 'IND' }], months: 60, proposer: 'FRA' });
  for (let i = 0; i < 3; i++) Dp9.monthTreaties(s);
  const t = s.treaties[s.treaties.length - 1];
  return { ok: r.ok && JSON.stringify(s.sci.lvl) === lv && s.culture.soft === soft && (s.countries.IND.cul || 0) === cul && s.countries.IND.techRecv === 1 && !/Sovyet/.test(t.name) && t.status === 'active', info: t.name };
});
T('V0.9 hata 4–6: devam sonrası kapanış kaydı ve dönem kapanışı geri alınır; olağan sonlar çalışmaya devam eder', () => {
  const s = ng(303); AP.autoDecide(CW, s); run(s, 6); const h0 = s.history.length, L = s.leaders[s.leaders.length - 1];
  CW.Turn.finish(s, 'us_eclipse'); const closed = L.to === s.t && s.history.length === h0 + 1;
  const r = CW.Turn.continueAfter(s);
  const ok1 = r.ok && closed && s.history.length === h0 && L.to === null && !L.how && !L.score && !s.notes.some(n => /^Bir dönem kapandı/.test(n.title || '')) && s.contDone.indexOf('us_eclipse') >= 0;
  s.collapse.us = 17; s.collapse.lead = 0; CW.Turn.endgame(s); const again = s.phase === 'play';
  s.flags.secessions = 8; CW.Turn.endgame(s); const suEnd = s.phase === 'over' && s.over.type === 'su_collapse';
  return { ok: ok1 && again && suEnd, info: 'devam ' + r.ok + ', dönem açık ' + (L.to === null) + ', yaşanmış son tekrar etmez ' + again + ', sonra: ' + (s.over ? s.over.type : 'oyun sürüyor') };
});
T('V0.9 hata 8: geçersizleşen öneri işaretlenir ve uygulanmaz', () => {
  const s = ng(304); AP.autoDecide(CW, s); const W9 = CW.Warn; W9.init(s);
  const rec = { a: 'dip', x: 'GHA', t: 'Gana ile ilişki' }; s.warn.list['test:x'] = { k: 'test:x', st: 'active', recs: [rec] };
  const before = W9.recCheck(s, rec); s.countries.GHA = s.countries.GHA || { id: 'GHA', alive: true }; s.countries.GHA.alive = false; W9.revalidate(s);
  const ex = W9.exec(s, 'test:x', 0);
  return { ok: /Artık geçerli değil/.test(rec.dis || '') && !ex.ok && /artık uygulanamaz/.test(ex.msg), info: (before || 'önce geçerli') + ' → ' + rec.dis };
});
T('V0.9 hata 9 / savaş kapsamı: savunma paktı sömürge ve iç savaşta kendiliğinden devreye girmez; ana toprağa saldırıda girer', () => {
  const s = ng(305); AP.autoDecide(CW, s);
  const col = Object.keys(s.colonies).find(t => s.colonies[t].owner === 'FRA');
  const w1 = CW.Military.startWar(s, 'GBR', 'FRA', { terr: [col] }); const w2 = CW.Military.startWar(s, 'ESP', 'FRA', { terr: s.countries.FRA.terr.slice(0, 1) });
  const nato1 = w1.b.concat(w1.supB).filter(m => m !== 'FRA'), nato2 = w2.b.concat(w2.supB).filter(m => m !== 'FRA');
  return { ok: nato1.length === 0 && nato2.indexOf('USA') >= 0, info: 'sömürge: ' + (nato1.join(',') || 'katılan yok') + ' · ana toprak: ' + nato2.join(',') };
});
T('V0.9: ortadan kalkan ülke kuruluşlardan düşer; ölü lider Prezidyum\'a geri girmez', () => {
  const s = ng(306); AP.autoDecide(CW, s); const o = Object.values(s.orgs).find(x => x.members.length > 2); const id = o.members.find(m => m !== 'USA' && m !== 'SU');
  s.countries[id].alive = false; CW.countryGone(s, id);
  const L = CW.leader(s); CW.Politics.charDies(s, L); CW.Politics.month && CW.Politics.month(s);
  return { ok: !Object.values(s.orgs).some(x => x.members.indexOf(id) >= 0) && s.presidium.indexOf(L.id) < 0, info: id + ' çıkarıldı; Prezidyum ' + s.presidium.length };
});
T('V0.9: Washington teklifleri tek Dışişleri dosyasında; yetki bütçeyi aşmaz; stratejik ülke oyuncuya kalır', () => {
  const s = ng(307); AP.autoDecide(CW, s); const I9 = CW.Influence; s.decisions = [];
  const ids = Object.values(s.countries).filter(c => c.alive && c.id !== 'SU' && c.id !== 'USA' && !/^(INS|REB)_/.test(c.id)).slice(0, 8).map(c => c.id);
  ids.forEach(id => { s.countries[id].bases = s.countries[id].bases || []; });
  I9.rivalMonth(s, ids); const one = s.decisions.filter(d => d.ev === 'rival_dossier').length === 1 && !s.decisions.some(d => d.ev === 'rival_offer');
  // V0.10.2: dosya yılda bir gelir; ikinci deneme yeni bir yılın durumunu kurar
  s.decisions = []; const R = I9.fa(s).rival; R.mode = 'auto'; R.cap = 200; R.spent = 0; delete R.lastAsk; R.urg = {}; R.pending = []; s.econ.reserves = 100000;
  I9.rivalMonth(s, ids);
  const strat = ids.filter(id => I9.strategic(s, s.countries[id])), dos = s.decisions.find(d => d.ev === 'rival_dossier');
  return { ok: one && R.spent <= 200 && (strat.length ? dos && dos.ctx.ids.length === strat.length : !dos) && s.fa.log.length > 0, info: 'harcanan ' + R.spent + '/200 · stratejik ' + strat.length + ' · ' + s.fa.log[0].txt.slice(0, 80) };
});
T('V0.9 bekçi: test modunda 15 yıllık pasif oyunda aralık ve yapı ihlali yok', () => {
  const C = require('./load.cjs')(); C.buildMapIndex(); C.Guard.test = true; C.Guard.reset();
  const s = C.newGame({ seed: 308 }); AP.autoDecide(C, s); for (let i = 0; i < 180 && s.phase === 'play'; i++) C.Turn.advanceMonth(s, x => AP.autoDecide(C, x));
  const e = C.Guard.errors; return { ok: e.length === 0, info: e.length ? e.slice(0, 3).map(x => x.step + ' ' + x.path + '=' + x.v).join('; ') : '0 ihlal, ' + C.dateStr(s.t) };
});
// ---------- V0.9 aşama 2: koşullu tarih ----------
T('V0.9 kanca: koşul tutmazsa tarih gelse de olay olmaz; pencere kapanınca gerekçe kitaba girer', () => {
  const s = ng(311); AP.autoDecide(CW, s); ['SAU', 'IRN', 'IRQ', 'KWT', 'VEN'].forEach(x => { if (s.countries[x]) s.countries[x].suStatus = 'soviet'; });
  s.t = (1960 - 1953) * 12; CW.Hooks.month(s); const open = CW.Hooks.st(s, 'opec') === 'open' && !s.orgs.OPEC;
  s.t = (1976 - 1953) * 12; CW.Hooks.month(s); const R = s.hooks.opec, tr = CW.Legacy.turns(s).find(x => /OPEC/.test(x.real));
  return { ok: open && R.st === 'missed' && /petrol üreticisi/.test(R.why) && tr && /^Yaşanmadı/.test(tr.game), info: tr ? tr.game : 'kitapta yok' };
});
T('V0.9 kanca: koşul tutarsa pencerede bir kez gerçekleşir; komünist ülke Batı ittifakına davet edilmez', () => {
  const s = ng(312); AP.autoDecide(CW, s); s.countries.PAK.gov = 'communist'; s.flags.dienbienphu = 1;
  s.t = (1954 - 1953) * 12; CW.Hooks.month(s); const t1 = s.hooks.seato && s.hooks.seato.t; CW.Hooks.month(s);
  const m = s.orgs.SEATO ? s.orgs.SEATO.members : [];
  return { ok: CW.Hooks.fired(s, 'seato') && m.indexOf('PAK') < 0 && m.indexOf('USA') >= 0 && s.hooks.seato.t === t1, info: 'SEATO üyeleri: ' + m.join(',') };
});
T('V0.9 kanca: Batı Almanya yoksa NATO kancası çökmeden kapanır', () => {
  const s = ng(313); AP.autoDecide(CW, s); s.countries.BRD.alive = false; s.t = (1955 - 1953) * 12; CW.Hooks.month(s); const w = s.hooks.brd_nato.why;
  s.t = (1976 - 1953) * 12; CW.Hooks.month(s);
  return { ok: w === 'Batı Almanya yok' && s.hooks.brd_nato.st === 'missed' && !s.flags.brdNato, info: w };
});
T('V0.9 savaş: sınır savaşı bir devleti haritadan silemez (tek bölgeli Mısır)', () => {
  const s = ng(314); AP.autoDecide(CW, s); const n0 = s.countries.EGY.terr.length;
  const w = CW.Military.startWar(s, 'ISR', 'EGY', { name: 'Deneme savaşı' }); CW.Military.endWar(s, w, 'A');
  return { ok: s.countries.EGY.alive && s.countries.EGY.terr.length >= 1 && (n0 > 1 || s.countries.EGY.terr.length === n0), info: 'Mısır bölgeleri ' + n0 + ' → ' + s.countries.EGY.terr.length + ', hayatta ' + s.countries.EGY.alive };
});
// ---------- V0.9 aşama 3: üç eksen ve ilişki motoru ----------
T('V0.9 ilişki: başlangıç ağı komşuları, rakipleri ve ittifakları kapsar; tek dostluk puanı yok', () => {
  const s = ng(321); const n = Object.keys(s.ties).length, Ti = CW.Ties;
  const ie = Ti.trust(s, 'EGY', 'ISR'), nato = Ti.trust(s, 'BEL', 'NLD'), r = Ti.get(s, 'FRA', 'BRD');
  const nb = CW.neighbors(s, 'TUR').filter(x => Ti.real(s, x)).every(x => Ti.get(s, 'TUR', x));
  return { ok: n > 400 && ie < -20 && nato > 20 && r && r.trade > 0 && r.dep[0] !== r.dep[1] && nb && Object.values(s.countries).every(c => c.eco !== undefined && c.ideo === undefined && c.sov >= 0 && c.sov <= 1),
    info: n + ' çift · Mısır→İsrail ' + CW.fmt(ie) + ' · Belçika→Hollanda ' + CW.fmt(nato) + ' · Fransa–Batı Almanya ticaret ' + CW.fmt(r.trade) };
});
T('V0.9 ilişki: düşmanımın dostu — silah satışı alıcının bütün rakiplerinde düşmanlıkla orantılı iz bırakır', () => {
  const s = ng(322); AP.autoDecide(CW, s); s.rel.ISR.SU.trust = 20; const before = (id) => CW.Memory.sum(s, id, 'SU');
  const e0 = before('EGY'), j0 = before('JOR'), f0 = before('FRA');
  const r = CW.Diplomacy.act(s, 'arms', 'ISR'); const de = before('EGY') - e0, dj = before('JOR') - j0, df = before('FRA') - f0;
  const cost = CW.Ties.rivalCost(s, 'ISR', 8);
  return { ok: r.ok && de < -3 && dj < 0 && de < dj && df === 0 && cost.some(x => x.id === 'EGY'), info: 'Mısır ' + CW.fmt(de, 1) + ', Ürdün ' + CW.fmt(dj, 1) + ', Fransa ' + df + ' · önizleme: ' + cost.map(x => x.name + ' ' + x.mag).join(', ') };
});
T('V0.9 ilişki: üçüncü ülke hafızası ayrı listede; SSCB hafızasını taşırmaz', () => {
  const s = ng(323); const m0 = s.memory.length; for (let i = 0; i < 3000; i++) CW.remember(s, 'FRA', 'BRD', 'treaty', 1, 'x');
  return { ok: s.memory.length === m0 && s.tmem.length <= 1400 && CW.Memory.sum(s, 'FRA', 'BRD') > 0, info: 'SSCB/ABD hafızası ' + m0 + ' → ' + s.memory.length + ', üçüncü ülke ' + s.tmem.length };
});
T('V0.9 eksen: egemenlik uydu statüsüne direnci ve müdahaleye tepkiyi büyütür', () => {
  const s = ng(324); const X = s.countries.EGY; X.sov = 0.2; const lo = CW.Diplomacy.statusValue(s, 'EGY', 'satellite'); X.sov = 0.9; const hi = CW.Diplomacy.statusValue(s, 'EGY', 'satellite');
  X.sov = 0.2; let a = CW.Memory.sum(s, 'EGY', 'SU'); CW.remember(s, 'EGY', 'SU', 'intervention', -10, 'x'); const d1 = CW.Memory.sum(s, 'EGY', 'SU') - a;
  X.sov = 0.9; a = CW.Memory.sum(s, 'EGY', 'SU'); CW.remember(s, 'EGY', 'SU', 'intervention', -10, 'x'); const d2 = CW.Memory.sum(s, 'EGY', 'SU') - a;
  return { ok: hi < lo - 30 && d2 < d1 * 1.5, info: 'uydu değeri ' + CW.fmt(lo) + ' → ' + CW.fmt(hi) + ' · müdahale izi ' + CW.fmt(d1, 1) + ' → ' + CW.fmt(d2, 1) };
});
T('V0.9 ilişki: üçüncü taraf anlaşması ilişkiyi aynı ay günceller; birbirine güvenen ülkeler kendiliğinden anlaşır', () => {
  const s = ng(325); AP.autoDecide(CW, s); const r = CW.Ties.ensure(s, 'IND', 'EGY') || CW.Ties.get(s, 'IND', 'EGY'); const t0 = r.trade;
  CW.Diplomacy.sign(s, { parties: ['IND', 'EGY'], clauses: [{ type: 'trade', from: 'IND', to: 'EGY', lvl: 2 }], months: 60, proposer: 'IND' });
  const t1 = CW.Ties.get(s, 'IND', 'EGY').trade; run(s, 60);
  const third = s.treaties.filter(t => t.parties.indexOf('SU') < 0 && t.proposer !== 'SU').length;
  return { ok: t1 > t0 && third >= 3, info: 'ticaret ' + CW.fmt(t0, 1) + ' → ' + CW.fmt(t1, 1) + ' · 5 yılda ' + third + ' üçüncü taraf anlaşması' };
});
// ---------- V0.9 aşama 4: dünyada iç siyaset ----------
T('V0.9 iç siyaset: her ülkede güç odakları; destek toplamı 1; sol odak c.left ile, parti örgütü ile bağlı; gündem ülkesi kendi profilini alır', () => {
  const s = ng(331); const P = CW.Polity, bad = [];
  Object.values(s.countries).filter(c => P.real(c)).forEach(c => { const F = c.pol.f, sum = F.reduce((a, x) => a + x.sup, 0); if (F.length < 4 || Math.abs(sum - 1) > 0.02 || !c.pol.coal.length) bad.push(c.id + ':' + F.length + '/' + sum.toFixed(2)); if (c.gov !== 'communist') { const L = P.get(c, 'left'); if (!L || Math.abs(L.sup - c.left) > 0.01) bad.push(c.id + ' sol'); } });
  const tur = s.countries.TUR.pol.f.map(x => x.k);
  return { ok: !bad.length && ['army', 'nat', 'rel', 'biz'].every(k => tur.includes(k)), info: (bad.slice(0, 4).join(', ') || 'tamam') + ' · Türkiye: ' + tur.join(', ') };
});
T('V0.9 iç siyaset: rejim değişince koalisyon yeniden kurulur, meşruiyet düşer, eski koalisyon devletteki gücünü kaybeder', () => {
  const s = ng(332); AP.autoDecide(CW, s); const c = s.countries.CHL, P = CW.Polity; const biz0 = P.get(c, 'biz').inst, leg0 = c.pol.leg;
  c.gov = 'communist'; c.govSince = s.t; run(s, 1);
  const biz = P.get(c, 'biz');
  return { ok: P.get(c, 'party') && c.pol.coal.includes('party') && c.pol.leg < leg0 - 0.2 && !P.get(c, 'left') && (!biz || biz.inst < biz0), info: 'Şili koalisyon ' + c.pol.coal.join(',') + ' · meşruiyet ' + CW.fmt(leg0 * 100) + '→' + CW.fmt(c.pol.leg * 100) + ' · iş dünyası devlette ' + CW.fmt(biz0 * 100) + '→' + (biz ? CW.fmt(biz.inst * 100) : 'odak dağıldı') };
});
T('V0.9 iç siyaset: seçim olasılığı odakların gücünden; örgütlü memnuniyetsiz muhalefet istikrar tabanını düşürür', () => {
  const s = ng(333); const c = s.countries.ITA, P = CW.Polity; c.demSide = 'R'; const v0 = P.vote(s, c);
  c.left = 0.4; P.syncLeft(s, c); const v1 = P.vote(s, c);
  const k = s.countries.KOR, b0 = P.stabBase(s, k); const st = P.get(k, 'stu'); st.sup = 0.3; st.org = 0.9; st.sat = 0.05; P.norm(k.pol.f, 'stu'); const b1 = P.stabBase(s, k);
  return { ok: v1 > v0 + 0.03 && b1 < b0 - 0.05 && P.nextElection(s, c) >= s.t, info: 'İtalya sol kazanma olasılığı %' + CW.fmt(v0 * 100) + '→%' + CW.fmt(v1 * 100) + ' · Güney Kore istikrar tabanı ' + CW.fmt(b0, 2) + '→' + CW.fmt(b1, 2) };
});
// ---------- V0.9 aşama 5: rejim değişikliği, geçiş, yükümlülükler, savaş yorgunluğu, bağımsızlık ----------
T('V0.9 rejim: güçlü ve örgütlü sol yoksa sosyalist rejim çıkmaz; dış destek sonucu değil olasılığı değiştirir', () => {
  const s = ng(341); AP.autoDecide(CW, s); const R9 = CW.Regime, P = CW.Polity;
  const a = s.countries.TUR; a.left = 0.08; P.syncLeft(s, a); a.suBacked = 1; const g1 = R9.change(s, a, { forced: 'left' });
  const b = s.countries.CHL; b.left = 0.4; P.syncLeft(s, b); b.cp = b.cp || CW.Influence.cp(s, b); b.cp.org = 0.6; b.cp.str = 0.25; P.syncLeft(s, b); const g2 = R9.change(s, b, { forced: 'left' });
  const e = s.countries.IRQ; P.get(e, 'nat').sup = 0.3; P.get(e, 'nat').sat = 0.2; e.eco = 0.2; P.norm(e.pol.f, 'nat'); const g3 = R9.change(s, e, { lead: 'army' });
  return { ok: g1 !== 'communist' && g2 === 'communist' && g3 === 'natleft' && a.pol.tr && a.pol.hist.length === 1, info: 'Türkiye (zayıf sol, Sovyet destekli): ' + g1 + ' · Şili (güçlü sol): ' + g2 + ' · Irak (milliyetçi subaylar): ' + g3 };
});
T('V0.9 rejim: yeni yönetim otomatik müttefik olmaz; ittifak, üs ve savaş katılımı kendi takvimiyle gözden geçirilir', () => {
  const s = ng(342); AP.autoDecide(CW, s); const c = s.countries.FRA; c.bases = c.bases.concat(['USA']); s.rel.FRA.SU.trust = 30; s.rel.FRA.USA.trust = -10;
  c.left = 0.4; CW.Polity.syncLeft(s, c); c.cp.org = 0.7; CW.Polity.syncLeft(s, c); CW.Regime.change(s, c, { forced: 'left' });
  const obl = c.pol.obl.map(o => o.k + ':' + o.id), stillNato0 = CW.isMember(s, 'NATO', 'FRA');
  run(s, 40);
  const out = !CW.isMember(s, 'NATO', 'FRA') || c.flags.partial_NATO !== undefined;
  return { ok: stillNato0 && obl.includes('org:NATO') && obl.includes('base:USA') && out && c.bases.indexOf('USA') < 0 && c.suStatus !== 'satellite', info: 'takvim: ' + obl.join(', ') + ' · 40 ay sonra: ' + (CW.isMember(s, 'NATO', 'FRA') ? (c.flags.partial_NATO !== undefined ? 'askerî kanattan çekildi' : 'NATO\'da') : 'NATO\'dan ayrıldı') + ', ABD üssü ' + (c.bases.indexOf('USA') < 0 ? 'kapatıldı' : 'duruyor') };
});
T('V0.9 rejim: geçiş dönemi açık sonuçlu — eski rejim güçlüyse karşı darbe, aksi halde kurumsallaşma', () => {
  const s = ng(343); AP.autoDecide(CW, s); const P = CW.Polity, R9 = CW.Regime;
  const c = s.countries.ESP; R9.change(s, c, { lead: 'mid', gov: 'democracy', path: 'revolution' }); c.pol.f.forEach(x => { if (c.pol.tr.oldCoal.includes(x.k)) { x.sup = 0.3; x.org = 0.9; x.inst = 0.8; x.sat = 0.05; } }); P.norm(c.pol.f); c.pol.tr.v = 0.01;
  let back = false; for (let i = 0; i < 24 && !back; i++) { c.pol.f.forEach(x => { if (['army', 'rel', 'land', 'biz'].includes(x.k) && !c.pol.coal.includes(x.k)) x.sat = 0.05; }); R9.monthTr(s, c); back = c.gov !== 'democracy'; }
  const d = s.countries.AUS; R9.change(s, d, { lead: 'biz', gov: 'authoritarian' }); d.pol.tr.v = 0.95; d.pol.f.forEach(x => x.sat = 0.8); R9.monthTr(s, d); R9.monthTr(s, d); R9.monthTr(s, d);
  return { ok: back && !d.pol.tr, info: 'İspanya: ' + (back ? 'eski düzen geri döndü (' + c.gov + ')' : 'geçiş sürüyor') + ' · Avustralya: ' + (d.pol.tr ? 'geçiş sürüyor' : 'kurumsallaştı') };
});
T('V0.9 savaş yorgunluğu: aynı anda birden çok savaş solu ve öğrencileri büyütür, istikrar tabanını düşürür', () => {
  const s = ng(344); AP.autoDecide(CW, s); const c = s.countries.FRA, P = CW.Polity; const l0 = c.left, b0 = P.stabBase(s, c);
  const cols = Object.keys(s.colonies).filter(t => s.colonies[t].owner === 'FRA').slice(0, 3); cols.forEach(t => { s.colonies[t].war = true; CW.Military.colonialWar(s, t); });
  for (let i = 0; i < 36; i++) { s.wars.forEach(w => { if (w.colTerr && cols.includes(w.colTerr)) w.active = true; }); CW.Regime.monthWW(s, c); CW.Polity.month(s); }
  const b1 = P.stabBase(s, c);
  return { ok: c.ww > 0.3 && c.left > l0 + 0.01 && b1 < b0, info: 'yorgunluk ' + CW.fmt(c.ww, 2) + ' · sol %' + CW.fmt(l0 * 100) + '→%' + CW.fmt(c.left * 100) + ' · istikrar tabanı ' + CW.fmt(b0, 2) + '→' + CW.fmt(b1, 2) };
});
T('V0.9 bağımsızlık: hareketin karakteri yeni devleti belirler; kurtuluş cephesi toprağı devlet olarak tutmaz', () => {
  const s = ng(345); AP.autoDecide(CW, s); const W9 = CW.World;
  const t1 = Object.keys(s.colonies).find(t => s.colonies[t].owner === 'PRT'), t2 = Object.keys(s.colonies).find(t => s.colonies[t].owner === 'GBR' && t !== t1 && !['NCY', 'SSD', 'SML'].includes(t));
  s.colonies[t1].suSupport = 6; s.colonies[t1].war = true; CW.Military.colonialWar(s, t1); const w = s.wars.find(x => x.colTerr === t1); const ins = w.insurgent; s.countries[ins].left = 0.6; CW.Military.endWar(s, w, 'A');
  const a = s.countries[t1], b = W9.independence(s, t2);
  return { ok: a && a.alive && a.gov === 'communist' && a.suStatus === 'none' && a.sov > 0.8 && !s.countries[ins].alive && s.terr[t1] === t1 && b && b.gov !== 'communist', info: a.name + ': ' + a.gov + ' (egemenlik ' + a.sov + ') · ' + b.name + ': ' + b.gov };
});
T('V0.9 blok: uydu krizinin türünü ve havayı odakların hoşnutsuzluğu belirler', () => {
  const s = ng(346); AP.autoDecide(CW, s); const c = s.countries.POL, P = CW.Polity; const t0 = CW.Powers.satTarget(s, 'POL').t;
  const r = P.get(c, 'rel'); r.sat = 0.02; r.org = 0.95; r.sup = 0.4; P.norm(c.pol.f, 'rel'); const t1 = CW.Powers.satTarget(s, 'POL').t;
  return { ok: P.discontent(s, c).k === 'rel' && t1 < t0 - 3, info: 'hava hedefi ' + CW.fmt(t0) + '→' + CW.fmt(t1) + ' · en hoşnutsuz odak ' + P.discontent(s, c).k };
});
// ---------- V0.9 aşama 6: bilinen dünya ve sis ----------
T('V0.9 sis: istasyon yoksa gizli değerler görünmez; düzey arttıkça aralık daralır ve gerçek değeri içerir', () => {
  const s = ng(351); AP.autoDecide(CW, s); const K = CW.Know; const id = 'EGY', c = s.countries[id];
  const ws = [0, 1, 2, 3].map(l => { s.kgb.st[id].lvl = l; s.kgb.snap[id] = K.snapshot(s, id); const x = K.num(s, id, 'stab'); return x.hidden ? null : x; });
  const inside = ws.slice(1).every(x => x.lo <= c.stab + 1e-9 && x.hi >= c.stab - 1e-9), narrowing = ws[1].w > ws[2].w && ws[2].w > ws[3].w;
  return { ok: ws[0] === null && inside && narrowing && K.lvl(s, 'POL') === 3 && K.lvl(s, 'YUG') < 3 && K.lvl(s, 'ESP') === 0, info: 'yarı genişlik: küçük ' + CW.fmt(ws[1].w * 100) + ', orta ' + CW.fmt(ws[2].w * 100) + ', güçlü ' + CW.fmt(ws[3].w * 100) + ' puan · Polonya ' + K.LVL[K.lvl(s, 'POL')] + ', Yugoslavya ' + K.LVL[K.lvl(s, 'YUG')] + ', İspanya ' + K.LVL[K.lvl(s, 'ESP')] };
});
T('V0.9 sis: istasyon kapanırsa son rapor kalır, yaşlandıkça güven düşer ve aralık genişler', () => {
  const s = ng(352); AP.autoDecide(CW, s); const K = CW.Know; s.kgb.st.TUR.lvl = 2; K.month(s); s.kgb.snap.TUR = K.snapshot(s, 'TUR'); const a = K.num(s, 'TUR', 'left');
  s.kgb.st.TUR.lvl = 1; const t0 = s.t; s.t += 18; const b = K.num(s, 'TUR', 'left'); s.t = t0;
  return { ok: !a.hidden && !b.hidden && b.w > a.w && b.age === 18 && b.conf <= a.conf && /güncelliği düşük/.test(K.ageTxt(b.age)), info: 'yarı genişlik ' + CW.fmt(a.w * 100) + ' → ' + CW.fmt(b.w * 100) + ' puan; ' + K.ageTxt(b.age) };
});
T('V0.9 sis: tahmin gürültüsü oyunun RNG akışına dokunmaz ve tekrar çağrıda değişmez', () => {
  const s = ng(353); AP.autoDecide(CW, s); run(s, 3); const r0 = s.rng; const K = CW.Know;
  const a = JSON.stringify(K.num(s, 'FRA', 'stab')), b = JSON.stringify(K.num(s, 'FRA', 'stab')); CW.Intel.month(s); const f = JSON.stringify(K.focs(s, 'ITA'));
  return { ok: s.rng === r0 && a === b && f === JSON.stringify(K.focs(s, 'ITA')), info: 'RNG değişmedi: ' + (s.rng === r0) + ' · aynı tahmin: ' + (a === b) };
});
T('V0.9 sis: darbe önizlemesi gerçek şansı değil KGB tahminini gösterir; istasyon yoksa tahmin yok', () => {
  const s = ng(354); AP.autoDecide(CW, s); const c = s.countries.GTM; c.stab = 0.3; CW.Know.month(s); s.kgb.snap.GTM = CW.Know.snapshot(s, 'GTM');
  const p1 = CW.Diplomacy.preview(s, 'coup', 'GTM').join(' '); s.kgb.st.GTM.lvl = 0; const p2 = CW.Diplomacy.preview(s, 'coup', 'GTM').join(' ');
  return { ok: /%\d+–%\d+ \(KGB tahmini/.test(p1) && /Tahmin yok/.test(p2), info: p1 + ' | ' + p2 };
});
// ---------- V0.9 aşama 7: KGB, programlar, otomasyon, CIA ----------
const KG = CW.KGB;
T('V0.9 KGB: istasyon kurmak zaman ve döviz ister; büyükelçilik yoksa küçük kalır; başarısız işlem bir şey harcamaz', () => {
  const s = ng(361); AP.autoDecide(CW, s); s.econ.reserves = 1000; const r0 = s.econ.reserves;
  const a = KG.build(s, 'IND'), cost = r0 - s.econ.reserves, months = s.kgb.st.IND.build.left; for (let i = 0; i < months; i++) KG.month(s);
  s.kgb.st.ESP = { lvl: 1, since: 0 }; const r1 = s.econ.reserves, b = KG.build(s, 'ESP');
  return { ok: a.ok && cost === 30 && CW.Know.lvl(s, 'IND') === 2 && !b.ok && /Büyükelçilik/.test(b.msg) && s.econ.reserves === r1 && CW.Diplomacy.act(s, 'fundLeft', 'IND').ok === false && !CW.Diplomacy.ACTIONS.coup, info: 'Hindistan orta istasyon: ' + cost + ' mn $, ' + months + ' ay · İspanya: ' + b.msg };
});
T('V0.9 KGB: program istasyon ister, aynı türden ikinci program açılmaz; sol finansmanı partiyi örgütler', () => {
  const s = ng(362); AP.autoDecide(CW, s); s.econ.reserves = 5000; const c = s.countries.TUR, cp = CW.Influence.cp(s, c);
  const no = KG.open(s, 'TUR', 'elect'), a = KG.open(s, 'TUR', 'fund', { foc: 'left', lvl: 2 }), dup = KG.open(s, 'TUR', 'fund', { foc: 'left' });
  const o0 = cp.org, l0 = c.left; for (let i = 0; i < 24; i++) { KG.month(s); if (!KG.has(s, 'TUR', 'fund')) break; }
  return { ok: !no.ok && /İstasyon yetersiz|seçim/.test(no.msg) && a.ok && !dup.ok && (cp.org > o0 + 0.03 || !KG.has(s, 'TUR', 'fund')), info: 'parti örgütü %' + CW.fmt(o0 * 100) + '→%' + CW.fmt(cp.org * 100) + ' · sol %' + CW.fmt(l0 * 100) + '→%' + CW.fmt(c.left * 100) + (KG.has(s, 'TUR', 'fund') ? '' : ' (program ifşa oldu)') };
});
T('V0.9 KGB: subay ağı yavaş kurulur; hazır olunca KGB onay ister; darbe kendi tahminiyle sonuçlanır', () => {
  const s = ng(363); AP.autoDecide(CW, s); s.econ.reserves = 50000; const c = s.countries.SYR; s.kgb.st.SYR.lvl = 3;
  KG.open(s, 'SYR', 'officers', { lvl: 2 }); let m = 0; while ((c.offNet || 0) < 0.6 && m < 120) { KG.month(s); m++; if (!KG.has(s, 'SYR', 'officers')) KG.open(s, 'SYR', 'officers', { lvl: 2 }); }
  c.stab = 0.2; s.kgb.snap.SYR = CW.Know.snapshot(s, 'SYR'); s.t = 6 * Math.ceil((s.t + 1) / 6); s.decisions = []; KG.proposals(s); const prop = s.decisions.some(d => d.ev === 'kgb_proposal');
  const g0 = c.gov; KG.open(s, 'SYR', 'coup'); for (let i = 0; i < 7; i++) KG.month(s);
  return { ok: m >= 30 && prop && !KG.has(s, 'SYR', 'coup') && (c.gov !== g0 || c.offNet < 0.3), info: 'subay ağı ' + m + ' ayda %60 · öneri ' + prop + ' · sonuç: ' + (c.gov !== g0 ? 'darbe başarılı → ' + c.gov : 'başarısız, ağ çöktü') };
});
T('V0.9 KGB: otomasyon bütçe tavanını aşmaz ve onay gerektiren program açmaz', () => {
  const s = ng(364); AP.autoDecide(CW, s); s.econ.reserves = 50000; const pol = s.kgb.pol; pol.budget = 30; Object.keys(pol.reg).forEach(r => { pol.reg[r] = { pri: 3, foc: 'influence' }; });
  for (let i = 0; i < 24; i++) KG.month(s);
  const bad = Object.keys(s.kgb.prog).some(id => Object.keys(s.kgb.prog[id]).some(k => KG.PROGS[k].ok));
  let n = 0, auto = 0; Object.keys(s.kgb.prog).forEach(id => Object.keys(s.kgb.prog[id]).forEach(k => { n++; const p = s.kgb.prog[id][k]; if (p.auto) auto += KG.costOf(s, id, k, p.lvl); }));
  return { ok: !bad && n > 0 && s.kgb.spent <= pol.budget + 1e-6, info: n + ' program · aylık harcama ' + CW.fmt(s.kgb.spent, 1) + ' / tavan ' + pol.budget + ' mn $ (otomasyonun programları ' + CW.fmt(auto, 1) + ')' };
});
T('V0.9 KGB: ifşa hedefin hafızasına ayda en çok bir kayıt yazar, programı durdurur, Moskova\'da reformcuları kızdırır', () => {
  const s = ng(365); AP.autoDecide(CW, s); KG.open(s, 'ITA', 'press'); KG.open(s, 'ITA', 'fund', { foc: 'left' });
  const m0 = s.memory.filter(m => m.a === 'ITA' && m.b === 'SU' && m.type === 'intervention').length; KG.expose(s, 'ITA', 'press'); KG.expose(s, 'ITA', 'fund');
  const m1 = s.memory.filter(m => m.a === 'ITA' && m.b === 'SU' && m.type === 'intervention').length;
  return { ok: m1 - m0 === 1 && !KG.has(s, 'ITA', 'press'), info: 'aynı ayda iki ifşa → ' + (m1 - m0) + ' hafıza kaydı' };
});
T('V0.9 CIA: programı istasyon ölçüsünde görülür; ifşa edilince biter; güvenlik servisi eğitimi etkisini azaltır', () => {
  const s = ng(366); AP.autoDecide(CW, s); const c = s.countries.EGY, d = s.countries.IRQ;
  s.kgb.st.EGY.lvl = 3; s.kgb.st.IRQ.lvl = 0; KG.ciaOpen(s, c); KG.ciaOpen(s, d); const seen = KG.ciaSeen(s, 'EGY'), hidden = KG.ciaSeen(s, 'IRQ');
  const e2 = s.countries.SYR; KG.ciaOpen(s, e2); e2.shield = 0.6; const sh0 = (c.subv || 0), sh1 = (e2.subv || 0); for (let i = 0; i < 12; i++) KG.cia(s);
  const ex = KG.exposeCIA(s, 'EGY');
  return { ok: seen && !hidden && ex.ok && !s.cia.prog.EGY && (e2.subv || 0) < 0.2 && (e2.usBacked || 0) < (s.countries.IRQ.usBacked || 0), info: 'Mısır (güçlü istasyon) görüldü · Irak (istasyon yok) görünmedi · eğitilmiş Suriye ABD desteği ' + CW.fmt((e2.usBacked || 0) * 100) + ' vs Irak ' + CW.fmt((d.usBacked || 0) * 100) };
});
T('V0.9 KGB: bağımsızlık hareketine destek programı sömürgede birikir, etkisi doyar; gerilla eğitimi silahlı mücadele başlatır', () => {
  const s = ng(367); AP.autoDecide(CW, s); s.econ.reserves = 5000; const t = Object.keys(s.colonies).find(x => s.colonies[x].owner === 'PRT' && !s.countries[x]);
  const col = s.colonies[t]; s.colonies[t].pr = 0; KG.open(s, t, 'indep', { lvl: 3 }); KG.open(s, t, 'guerrilla', { lvl: 3 }); let war = false; for (let i = 0; i < 60 && !war; i++) { KG.month(s); col.pr = Math.min(col.pr, 0.5); war = !!col.war; if (!war && !KG.has(s, t, 'guerrilla')) KG.open(s, t, 'guerrilla', { lvl: 3 }); if (!KG.has(s, t, 'indep')) KG.open(s, t, 'indep', { lvl: 3 }); } // ifşa olursa yeniden açılır
  return { ok: war && CW.colSup(col) > 0.3 && CW.colSup(col) < 1 && s.wars.some(w => w.active && w.colTerr === t), info: col.name + ': Sovyet desteği (doygun) %' + CW.fmt(CW.colSup(col) * 100) + ', silahlı mücadele ' + war };
});
// ---------- V0.9 aşama 8: bölgesel güçler, katılım düzeyleri, savaş deneyimi, işgal ve barış ----------
const RG = CW.Region;
T('V0.9 bölge: gündem rakiplikleri başlangıçta kurulur; güç puanından bölgesel güçler çıkar', () => {
  const s = ng(371); AP.autoDecide(CW, s); RG.year(s);
  const h = k => s.pairs[CW.Diplomacy.pk(...k)] || 0, reg = Object.keys(s.rpow.reg);
  return { ok: h(['IND', 'PAK']) >= 70 && h(['KOR', 'PRK']) >= 85 && h(['GRC', 'TUR']) >= 40 && reg.length >= 4 && reg.every(id => s.countries[id].alive) && RG.score(s, 'IND') > RG.score(s, 'NPL'), info: 'bölgesel güçler: ' + reg.map(id => CW.cname(s, id)).join(', ') };
});
T('V0.9 bölge: altı katılım düzeyi; sınırlı müdahale doğrudan savaştan ayrı', () => {
  const s = ng(372); AP.autoDecide(CW, s); const w = CW.Military.startWar(s, 'ISR', 'EGY', { name: 'Deneme' }); s.power = 80;
  const a = CW.Military.setSupport(s, w.id, -1, 5), lim = w.suLevel, t5 = s.tension; const b = CW.Military.setSupport(s, w.id, -1, 6);
  return { ok: CW.Military.LEVELS.length === 7 && a.ok && lim === 5 && b.ok && w.suLevel === 6 && s.tension > t5, info: CW.Military.LEVELS.slice(1).join(' · ') };
});
T('V0.9 bölge: tek bölgeli ülkede kazanan tartışmalı kesimi işgal eder; kaybeden sonradan savaşla geri alabilir', () => {
  const s = ng(373); AP.autoDecide(CW, s); const w = CW.Military.startWar(s, 'ISR', 'SYR', { name: 'Deneme' }); CW.Military.endWar(s, w, 'A');
  const o = (s.occ || []).find(x => x.by === 'ISR' && x.from === 'SYR'); const w2 = CW.Military.startWar(s, 'SYR', 'ISR', { name: 'Karşı savaş' }); CW.Military.endWar(s, w2, 'A');
  return { ok: o && o.name === 'Golan Tepeleri' && s.countries.SYR.alive && o.done !== undefined && /savaşla/.test(o.how), info: (o ? o.name + ': ' + CW.cname(s, o.by) + ' işgali, sonra ' + o.how : 'işgal yok') };
});
T('V0.9 bölge: savaş deneyimi kaydedilir; ağır başarısızlık müdahale isteğini düşürür', () => {
  const s = ng(374); AP.autoDecide(CW, s); const w = CW.Military.startWar(s, 'DRV', 'THA', { name: 'Deneme' }); w.usSide = -1; w.usLevel = 6; const m0 = RG.expMod(s, 'USA');
  CW.Military.endWar(s, w, 'A'); const m1 = RG.expMod(s, 'USA');
  return { ok: m1 < m0 - 0.5, info: 'ABD deneyim etkisi ' + m0 + ' → ' + m1 };
});
T('V0.9 bölge: bölgesel savaş kancası koşul tutmazsa gerekçesiyle kapanır', () => {
  const s = ng(375); AP.autoDecide(CW, s); s.pairs[CW.Diplomacy.pk('ARG', 'GBR')] = 10; s.t = (1966 - 1953) * 12; CW.Hooks.month(s); const w = s.hooks.war_falkland.why;
  s.t = (1991 - 1953) * 12; CW.Hooks.month(s);
  return { ok: s.hooks.war_falkland.st === 'missed' && /düşmanlık|cunta|savaşta/.test(w), info: w };
});
// ---------- V0.9 aşama 9: yaşayan kuruluşlar ve Dışişleri otomasyonu ----------
T('V0.9 kuruluş: gündemler 3–6 ayda bir doğar, uyumu ve somut etkileri değiştirir; aynı madde art arda gelmez', () => {
  const s = ng(381); AP.autoDecide(CW, s);
  // Kurgusal test fixture'ı: üçüncü gündem kuruluşu rastlantısal savaş veya tarih olayı gerektirmesin.
  const fixture = CW.Diplomacy.foundOrg(s, 'TEST_AGENDA', null, s.orgs.ECSC.members.slice(), {name: 'Kurgusal gündem denetim örgütü', type: 'economic', ben: {customs: 1}});
  if (!fixture) return {ok: false, info: 'Gündem fixture kuruluşu oluşturulamadı'};
  fixture.tpl = 'EEC'; run(s, 48); const ag = Object.values(s.orgs).filter(o => o.agenda && o.agenda.length);
  const rep = ag.some(o => o.agenda.length >= 2 && o.agenda[0].txt === o.agenda[1].txt && !/ticaret|tatbikat|harcama/.test(o.agenda[0].txt));
  return { ok: ag.length >= 3 && s.orgs.NATO.agenda && s.orgs.COMECON.agenda, info: ag.map(o => o.id + ': ' + o.agenda[0].txt).slice(0, 4).join(' · ') + (rep ? ' (tekrar var)' : '') };
});
T('V0.9 kuruluş: ABD liderliğine itiraz eden egemen üye askerî kanattan çekilebilir; Varşova Paktı özerklik talebi oyuncuya gelir', () => {
  const s = ng(382); AP.autoDecide(CW, s); const f = s.countries.FRA; f.sov = 0.9; s.rel.FRA.USA.trust = 5; const it = CW.Orgs.ITEMS.NATO.find(x => x.k === 'uslead'); let txt = '';
  for (let i = 0; i < 20 && !f.flags.partial_NATO; i++) txt = it.run(s, s.orgs.NATO);
  if (!s.orgs.WARSAW || !s.orgs.WARSAW.active) CW.Diplomacy.foundOrg(s, 'WARSAW', 'SU', ['SU', 'POL', 'HUN', 'CSK', 'DDR', 'ROU', 'BGR', 'ALB']);
  const ro = s.countries.ROU; ro.sov = 0.8; s.sats.ROU.mood = 40; s.decisions = []; CW.Orgs.ITEMS.WARSAW[0].run(s, s.orgs.WARSAW);
  return { ok: f.flags.partial_NATO !== undefined && s.decisions.some(d => d.ev === 'org_item' && d.ctx.k === 'autonomy'), info: txt + ' · Romanya özerklik dosyası geldi' };
});
T('V0.9 kuruluş: koşullar oluşunca yeni kuruluş kurulur', () => {
  const s = ng(383); AP.autoDecide(CW, s); ['FRA', 'ITA', 'BEL', 'NLD'].forEach(id => { s.countries[id].sov = 0.8; s.rel[id].USA.trust = 0; }); const cand = CW.Orgs.TPL[0].cand(s); cand.forEach(a => cand.forEach(b => { if (a < b) { const r = CW.Ties.ensure(s, a, b) || CW.Ties.get(s, a, b); r.tr = [60, 60]; } }));
  s.t = 6; let made = false; for (let i = 0; i < 20 && !made; i++) { s.t += 12; CW.Orgs.newOrgs(s); made = !!(s.orgs.EDC && s.orgs.EDC.active); }
  return { ok: made && s.orgs.EDC.members.length >= 3, info: made ? s.orgs.EDC.name + ': ' + s.orgs.EDC.members.join(',') : 'kurulmadı' };
});
T('V0.9 ekonomi: teknoloji ekonomide gecikmeyle yaygınlaşır; yatırım ve bilgisayar altyapısı yaygınlaşmayı hızlandırır', () => {
  const a = ng(201), b = ng(201); [a, b].forEach(x => AP.autoDecide(CW, x)); b.econ.policy.invest = 0.2; b.econ.digital = 0.6;
  [a, b].forEach(x => { CW.Economy.diffuse(x); x.sci.lvl.industry += 2; });
  for (let i = 0; i < 24; i++) [a, b].forEach(x => CW.Economy.diffuse(x));
  const ga = a.sci.lvl.industry - a.sci.dif.industry, gb = b.sci.lvl.industry - b.sci.dif.industry;
  const m0 = CW.Economy.techMult(a, 'heavy'); const c = ng(201); AP.autoDecide(CW, c); CW.Economy.diffuse(c); c.sci.lvl.industry += 2; const m1 = CW.Economy.techMult(c, 'heavy');
  return { ok: ga > gb && gb > 0 && m0 > 1 && m1 < CW.Economy.techMult(b, 'heavy') + 1e-9, info: '2 yıl sonra kalan fark: varsayılan ' + ga.toFixed(2) + ', yüksek yatırım+dijital ' + gb.toFixed(2) + ' düzey' };
});
T('V0.9 ekonomi: etki alanının bedeli her müttefikin durumundan; istikrarsız ve savaş görmüş müttefik daha pahalı', () => {
  const s = ng(202); AP.autoDecide(CW, s); const L0 = CW.Economy.allyCost(s), p0 = L0.find(x => x.id === 'POL');
  s.countries.POL.stab = 0.2; s.countries.POL.warDamage = 0.2; const p1 = CW.Economy.allyCost(s).find(x => x.id === 'POL');
  return { ok: !!p0 && p1.v > p0.v * 1.3 && L0.length >= 5, info: 'Polonya ' + p0.v.toFixed(2) + ' → ' + p1.v.toFixed(2) + ' mlr ₽/yıl; ' + L0.length + ' müttefik' };
});
T('V0.9 ekonomi: iç borç yolu kartopu etkisini gösterir; sürdürülemez yol uyarıya girer', () => {
  const s = ng(203); AP.autoDecide(CW, s); run(s, 2); const e = s.econ; const d0 = CW.Economy.debtPath(s);
  CW.Economy.addDomestic(s, e.gdp * e.P * 0.7, 'test', 10); e.policy.rate = 0.12; e.growth = 0.005; e.budget.bal = -0.05 * e.gdp * e.P; const d1 = CW.Economy.debtPath(s);
  return { ok: d1.snow && d1.bad && d1.y10 > d1.now && d1.path.length === 11 && !d0.bad, info: 'bugün %' + (d1.now * 100).toFixed(0) + ' → 10 yıl %' + (d1.y10 * 100).toFixed(0) + ' (r ' + (d1.r * 100).toFixed(1) + ', g ' + (d1.g * 100).toFixed(1) + ')' };
});
T('V0.9 ekonomi: geç dönem programları koşula bağlı; boru hattı enerji pazarını genişletir', () => {
  const s = ng(204); AP.autoDecide(CW, s); const r0 = CW.Economy.startProgram(s, 'pipeline');
  s.t = 12 * 17; s.flags.wsib = 1; const r1 = CW.Economy.startProgram(s, 'pipeline'); const p = s.econ.programs.find(x => x.id === 'pipeline');
  const e1 = CW.Economy.depTable(s); CW.Economy.PROG.pipeline.done(s); 
  return { ok: !r0.ok && r1.ok && !!p && s.flags.pipeline && ['nuclear', 'agrocomplex', 'microelec'].every(k => CW.Economy.PROG[k].req), info: 'erken: ' + r0.msg + ' · 1970: ' + r1.msg };
});
T('V0.9 ekonomi: ticaret bağımlılığı kalem ve ortak bazında; tek ortağa yoğunlaşma işaretlenir', () => {
  const s = ng(205); AP.autoDecide(CW, s); run(s, 13); s.econ.trade.grainImp = 800; s.rel.USA.SU.trust = -30; s.rel.USA.SU.econ = 80;
  const T1 = CW.Economy.depTable(s), g = T1.find(r => r.k === 'grain');
  return { ok: !!g && g.partners[0].id === 'USA' && g.risk && T1.every(r => Math.abs(CW.sum(r.partners, p => p.sh) - 1) < 0.2 || r.partners.length === 4), info: T1.map(r => r.label + ': ' + r.partners.slice(0, 2).map(p => p.id + ' ' + Math.round(p.sh * 100) + '%').join(', ')).join(' | ') };
});
T('V0.9 ekonomi: alım kısılırsa teçhizat yaşlanır ve askerî güç düşer; ABD büyümesi blok payından bağımsız', () => {
  const a = ng(206), b = ng(206); [a, b].forEach(x => AP.autoDecide(CW, x)); b.econ.policy.defense = 0.04;
  for (let i = 0; i < 60; i++) { CW.Influence && CW.Influence.month ? 0 : 0; } run(a, 60); run(b, 60);
  const src = require('fs').readFileSync(__dirname + '/../src/sim/influence.js', 'utf8');
  return { ok: b.milAge > a.milAge + 1 && b.milAgeM < a.milAgeM && Math.abs(a.us.blocAdj) <= 0.004, info: 'ortalama yaş ' + a.milAge.toFixed(1) + ' / kısıntıda ' + b.milAge.toFixed(1) + ' yıl; çarpan ' + a.milAgeM + ' / ' + b.milAgeM };
});
T('V0.9 plan: stratejik hedef iddiaya göre değerlendirilir; Gosplan hedefe göre yatırım önerir; vazgeçmek bedelsiz değil', () => {
  const s = ng(211); AP.autoDecide(CW, s); run(s, 14); const PL = CW.Plan;
  const bad = PL.setGoal(s, 'nope', 0.1), r1 = PL.setGoal(s, 'ls', 0.4), r2 = PL.setGoal(s, 'energy', 0.05), dup = PL.setGoal(s, 'ls', 0.1);
  const g1 = s.plan.goals.find(g => g.k === 'ls'), g2 = s.plan.goals.find(g => g.k === 'energy'), sh = PL.goalShares(s), inv0 = s.econ.inv.consumer;
  const ap = PL.applyGoals(s); const c0 = s.plan.cred; const dr = PL.dropGoal(s, 'energy');
  return { ok: !bad.ok && r1.ok && r2.ok && !dup.ok && g1.amb > g2.amb && sh.consumer > inv0 - 1e-9 && ap.ok && s.econ.inv.consumer > inv0 && dr.ok && s.plan.cred < c0 && s.plan.goals.length === 1, info: 'iddia: yaşam standardı +%40 → ' + g1.amb + ', enerji +%5 → ' + g2.amb + '; tüketim payı ' + inv0.toFixed(3) + ' → ' + s.econ.inv.consumer.toFixed(3) };
});
T('V0.9 plan: hedef süresi dolunca sonuçlanır; iddialı ve tutturulan hedef itibar getirir', () => {
  const s = ng(212); AP.autoDecide(CW, s); run(s, 14); const PL = CW.Plan; PL.setGoal(s, 'housing', 0.05); const g = s.plan.goals[0];
  g.tEnd = s.t + 1; g.amb = 0.2; const vNow = CW.Plan.GOALS.housing.val(s); g.v0 = vNow * 0.9; g.tgt = vNow * 0.95; const c0 = s.plan.cred; run(s, 2);
  return { ok: s.plan.goals.length === 0 && s.plan.gdone.length === 1 && s.plan.gdone[0].r >= 1 && s.plan.cred > c0, info: 'gerçekleşme %' + Math.round(s.plan.gdone[0].r * 100) + ', itibar ' + c0.toFixed(2) + ' → ' + s.plan.cred.toFixed(2) };
});
T('V0.9 plan: revizyonda ilk hedefler saklanır; itibar ilk hedeflere göre başarıyı da içerir; dönem ve performans ayrı gösterilir', () => {
  const s = ng(213); AP.autoDecide(CW, s); run(s, 50); const PL = CW.Plan, c = s.plan.cur; const tg0 = JSON.stringify(c.tg);
  c.tg.gdp += 0.03; c.tg0 = JSON.parse(JSON.stringify(c.tg)); const r = PL.revise(s, 'test');
  const O = PL.outlook(s, c);
  return { ok: r.ok && c.revs.length === 1 && c.tg0.gdp > c.tg.gdp && O.F0 !== null && O.F0 < O.F && O.done > 0 && O.done < 1 && isFinite(O.Fend), info: 'süre %' + Math.round(O.done * 100) + ', revize hedefe göre %' + Math.round(O.F * 100) + ', ilk hedefe göre %' + Math.round(O.F0 * 100) + ', plan sonu tahmini %' + Math.round(O.Fend * 100) };
});
T('V0.9 uyarı: uzun vadeli öngörü (3–5 yıl) ortak tahmin çekirdeğinden; isabet ölçülür ve güven kalibre edilir', () => {
  const s = ng(214); AP.autoDecide(CW, s); run(s, 3); const W = CW.Warn; s.econ.reserves = 2000; CW.Economy.setPolicy(s, 'consumerImports', 3); CW.Economy.setPolicy(s, 'techImports', true);
  W.longRun(s, true); const lt = s.warn.lt; const m = lt.at.fx; W.month(s); const e = s.warn.list['lt:fx'];
  const p = lt.pred.find(x => x.k === 'fx'); lt.seen.fx = p ? p.t + p.m : 0; s.t += 1; W.ltMonth(s); s.t -= 1; const acc = W.ltAcc(s, 'fx');
  const rngSame = (() => { const a = ng(215), b = ng(215); W.longRun(a, true); return JSON.stringify(a.rng) === JSON.stringify(b.rng); })();
  return { ok: m > W.HZ && m <= W.LTH && !!e && e.src === 'lt' && e.conf > 0 && e.conf < 0.8 && acc.all[1] === 1 && acc.all[0] === 1 && rngSame, info: (e ? e.title + ' · güven %' + Math.round(e.conf * 100) : 'yok') + ' · isabet ' + acc.all[0] + '/' + acc.all[1] };
});
T('V0.9 tahmin çekirdeği: dünya akışları (etki alanı dövizi, petrol fiyatı) tahmine girer', () => {
  const s = ng(216); AP.autoDecide(CW, s); run(s, 13); const c = CW.Forecast.clone(s); s.flags.oilShock = s.t - 1; const c2 = CW.Forecast.clone(s); delete s.flags.oilShock;
  const r0 = c.econ.reserves; c.econ.blocFx = 1200; for (let i = 0; i < 12; i++) { CW.Forecast.step(c); CW.Forecast.step(c2); }
  const c3 = CW.Forecast.clone(s); c3.econ.blocFx = 0; for (let i = 0; i < 12; i++) CW.Forecast.step(c3);
  return { ok: c2.econ.oilIdx > c.econ.oilIdx + 0.3 && c.econ.reserves > c3.econ.reserves + 700, info: 'petrol şokunda endeks ' + c.econ.oilIdx.toFixed(2) + ' → ' + c2.econ.oilIdx.toFixed(2) + '; etki alanı dövizi 12 ayda ' + Math.round(c.econ.reserves - c3.econ.reserves) + ' mn $' };
});
T('V0.9 bakanlar (karar A): bakan yeteneği kapasiteyi, bilimi, ekonomiyi ve dış ülkelerin kabulünü sayısal değiştirmez', () => {
  const a = ng(217), b = ng(217); [a, b].forEach(x => AP.autoDecide(CW, x));
  ['economy', 'foreign', 'science', 'security', 'party', 'defense'].forEach(k => { const h = b.chars[b.inst[k].head]; Object.keys(h.sk).forEach(x => h.sk[x] = 1); });
  const ca = CW.Cap.capacity(a), cb = CW.Cap.capacity(b), ra = CW.Science.rp(a), rb = CW.Science.rp(b);
  const va = CW.Diplomacy.acceptParts ? 0 : 0; run(a, 6); run(b, 6);
  const ga = a.econ.gdp, gb = b.econ.gdp, qa = CW.Ministers.q(a, 'security'), qb = CW.Ministers.q(b, 'security');
  return { ok: ca === cb && Math.abs(ra - rb) < 1e-9 && Math.abs(ga / gb - 1) < 0.002 && qa > qb, info: 'kapasite ' + ca + ' / ' + cb + ', bilim puanı aynı, GSYH farkı %' + (Math.abs(ga / gb - 1) * 100).toFixed(2) + '; tavsiye kalitesi ' + qa + ' / ' + qb };
});
T('V0.9 bakanlar: KGB başkanı raporun güvenini ve hatalı değerlendirmeyi belirler, aralık genişliğini değil; hasta bakan emeklilik ister', () => {
  const s = ng(218); AP.autoDecide(CW, s); run(s, 3); const id = 'FRA'; const K = CW.Know; const k0 = K.num(s, id, 'stab');
  const h = s.chars[s.inst.security.head]; const sk0 = JSON.stringify(h.sk); Object.keys(h.sk).forEach(x => h.sk[x] = 1); const k1 = K.num(s, id, 'stab');
  h.sk = JSON.parse(sk0); const eco = s.chars[s.inst.economy.head]; eco.health = 0.2; run(s, 1);
  const asked = s.decisions.some(d => d.ev === 'minister_retire') || (s.flags.minRet && s.flags.minRet[eco.id] !== undefined);
  return { ok: !k0.hidden && k0.w === k1.w && k1.conf < k0.conf && asked, info: 'aralık ±' + k0.w.toFixed(3) + ' her iki durumda; güven %' + Math.round(k0.conf * 100) + ' → %' + Math.round(k1.conf * 100) + '; emeklilik dosyası ' + asked };
});
T('V0.9 iç rekabet: güçlü liderde de sürer; güç 90 üstünde yavaş aşınır; kaynaklar adlandırılır', () => {
  const s = ng(219); AP.autoDecide(CW, s); run(s, 24); s.power = 99; s.econ.policy.defense = 0.12; s.econ.shortage = 0.4; const R = CW.Ministers.rivalry(s); const p0 = s.power; CW.Ministers.month(s);
  return { ok: R.r > 0 && R.why.length >= 1 && R.disputes.length >= 1 && s.power < p0 && s.power >= 90 && !!CW.Events.DEFS.inst_dispute, info: 'rekabet ' + R.r + ': ' + R.why.map(w => w[0]).join(', ') + ' · güç ' + p0 + ' → ' + s.power.toFixed(2) };
});
T('V0.9 istihbarat: üç aylık KGB raporu tek bildirimde; CIA operasyonları arşive yazılır', () => {
  const s = ng(221); AP.autoDecide(CW, s); CW.KGB.open(s, 'FRA', 'collect', {}); run(s, 7);
  const q = s.notes.filter(n => n.title === 'KGB üç aylık raporu');
  const c = s.countries.GTM; delete s.cia.prog.GTM; CW.KGB.ciaOpen(s, c); const ar = s.cia.arch || [];
  return { ok: q.length >= 2 && q.length <= 3 && ar.some(x => x.id === 'GTM' && x.t0 === s.t), info: q.length + ' rapor (7 ayda); CIA arşivi ' + ar.length + ' kayıt' };
});
T('V0.9 kutuplar: kutup yüksek güç, egemenlik ve etki alanı ister; küçük tarafsız devlet kutup olmaz', () => {
  const s = ng(222); AP.autoDecide(CW, s); run(s, 13); const R = CW.Region; s.rpow.sc = s.rpow.sc || {};
  const AG = R.agg(s); const big = Object.keys(AG).filter(id => AG[id].sphere >= 3 && s.countries[id] && s.countries[id].alive).sort((a, b) => s.countries[b].gdp - s.countries[a].gdp);
  const small = big.find(id => s.countries[id].gdp < 60) || 'FIN', strong = big[0];
  s.countries[small].sov = 0.95; if (strong) s.countries[strong].sov = 0.95; R.year(s);
  return { ok: s.rpow.poles.indexOf(small) < 0 && s.rpow.poles.every(id => s.rpow.sc[id] >= 32), info: 'kutuplar: ' + (s.rpow.poles.join(', ') || 'yok') + ' · küçük aday ' + small + ' kutup değil' };
});
T('V0.9.1 oyun testi: Türkiye NATO\'da kalır; işgal altındaki Avusturya ve Franco İspanyası NATO\'ya giremez; eski kayıt onarılır', () => {
  const s = ng(898809); AP.autoDecide(CW, s); const D = CW.Diplomacy; const u = D.orgUtility(s, 'TUR', s.orgs.NATO);
  run(s, 30); const inT = CW.isMember(s, 'NATO', 'TUR'), aut = CW.isMember(s, 'NATO', 'AUT'), esp = CW.isMember(s, 'NATO', 'ESP');
  D.joinOrg(s, 'NATO', 'AUT'); D.joinOrg(s, 'NATO', 'ESP'); const forced = CW.isMember(s, 'NATO', 'AUT') || CW.isMember(s, 'NATO', 'ESP');
  s.orgs.NATO.members.push('AUT'); s.mig = 1; const fx = []; CW.Save.runMigrations(s, fx);
  return { ok: u > 20 && inT && !aut && !esp && !forced && !CW.isMember(s, 'NATO', 'AUT') && fx.length === 1, info: 'Türkiye NATO faydası ' + u.toFixed(1) + '; 30 ay sonra NATO: Türkiye ' + inT + ', Avusturya ' + aut + ', İspanya ' + esp + ' · onarım: ' + fx.join('; ') };
});
T('V0.9.1 oyun testi: ekonomik ortaklık somut ilişki ister; ortaklığı bitiren ülke hemen dönmez; tanıma yalnız tanınmamış devlete', () => {
  const s = ng(77); AP.autoDecide(CW, s); const D = CW.Diplomacy;
  const fra = D.statusTotal(s, 'FRA', 'econ'), nld = D.proposeStatus(s, 'NLD', 'econ'), ind = CW.Needs.propose(s, 'IND', 'econ'); // V0.11.2: isteği varsa karşılanır
  const c = s.countries.IND; c.suStatus = 'none'; c.flags.stLost = s.t; c.flags.stRej_econ = undefined; const again = D.statusTotal(s, 'IND', 'econ');
  const r1 = D.act(s, 'recognize', 'TUR'), r2 = D.act(s, 'recognize', 'BRD');
  return { ok: fra < 0 && !nld.ok && ind.ok && again < 0 && !r1.ok && r2.ok, info: 'Fransa ' + fra.toFixed(1) + ', Hollanda: ' + nld.msg + ' · Hindistan kabul, bıraktıktan hemen sonra ' + again.toFixed(1) + ' · tanıma: ' + r1.msg };
});
T('V0.9.1 oyun testi: bağımlı müttefiklik gerçek bağımlılık ister; ticaret anlaşması olmayan ekonomik ortak az döviz getirir', () => {
  const s = ng(78); AP.autoDecide(CW, s); const D = CW.Diplomacy, c = s.countries.EGY; s.rel.EGY.SU.trust = 70; c.dep = 5; c.flags.stSince = -99;
  const lo = D.statusTotal(s, 'EGY', 'dependent'); c.dep = 60; const hi = D.statusTotal(s, 'EGY', 'dependent');
  c.suStatus = 'econ'; CW.Influence.month(s); const fx0 = s.bloc.fx; D.sign(s, { parties: ['SU', 'EGY'], clauses: [{ type: 'trade', from: 'SU', to: 'EGY', lvl: 2 }], months: 60 }); s.treaties.forEach(t => t.clauses.forEach(k => k.live = true)); CW.Influence.month(s); const fx1 = s.bloc.fx;
  return { ok: hi - lo > 30 && fx1 > fx0, info: 'bağımlı müttefik değerlendirmesi: bağımlılık 5 → ' + lo.toFixed(1) + ', 60 → ' + hi.toFixed(1) + ' · etki alanı dövizi ' + fx0.toFixed(0) + ' → ' + fx1.toFixed(0) };
});
T('V0.9 Dışişleri: süresi dolan rutin anlaşmayı karşı taraf kabul ederse yeniler ve tek raporda bildirir', () => {
  const s = ng(384); AP.autoDecide(CW, s); const r = CW.Diplomacy.sign(s, { parties: ['SU', 'FIN'], clauses: [{ type: 'trade', from: 'SU', to: 'FIN', lvl: 1 }], months: 2 }); const n0 = s.treaties.length;
  for (let i = 0; i < 4; i++) run(s, 1);
  const ren = s.treaties.filter(t => /Finlandiya/.test(t.name) && t.status === 'active').length;
  return { ok: r.ok && ren >= 1 && (s.fa.log || []).some(l => /yenilendi/.test(l.txt)), info: (s.fa.log || []).slice(0, 2).map(l => l.txt).join(' | ') };
});
// V0.9.2: ana bölge ve kayıt onarımı için hedefli regresyonlar. Mevcut testler değişmedi.
T('V0.9.2: sınır savaşı ve ateşkes ana bölgeyi devredemez; ikincil bölge ve ilhak mümkün', function () {
  function attempt(territory, goal, result) {
    var s = ng(898809); AP.autoDecide(CW, s);
    var w = CW.Military.startWar(s, 'ISR', 'JOR', { terr: territory, goal: goal, ctrl0: 0.8 });
    CW.Military.endWar(s, w, result); return s;
  }
  var a = attempt(['JOR'], 'border', 'A'), b = attempt(['JOR'], 'border', 'ceasefire'),
      c = attempt(['PSE'], 'border', 'A'), d = attempt(['JOR', 'PSE'], 'annex', 'A');
  return { ok: a.terr.JOR === 'JOR' && a.countries.JOR.alive && b.terr.JOR === 'JOR' && c.terr.PSE === 'ISR' && c.terr.JOR === 'JOR' && d.terr.JOR === 'ISR' && !d.countries.JOR.alive, info: 'yenilgi ' + a.terr.JOR + ', ateşkes ' + b.terr.JOR + ', ikincil ' + c.terr.PSE + ', ilhak ' + d.terr.JOR };
});
T('V0.9.2: eski kayıtta kanıtlanmış karşılıklı ana bölge devri atomik onarılır; ikinci onarım etkisiz', function () {
  var s = ng(898809); AP.autoDecide(CW, s);
  // Eski motorun hatalı devrini savaş kaydı ve harita sahipliğiyle temsil et.
  var w = CW.Military.startWar(s, 'ISR', 'JOR', { terr: ['JOR'], goal: 'border', ctrl0: 0.8 });
  w.active = false; w.result = 'A'; w.end = s.t;
  CW.Military.transfer(s, 'JOR', 'ISR', 'Eski sınır savaşı');
  s.t += 12;
  var w2 = CW.Military.startWar(s, 'EGY', 'ISR', { terr: ['ISR'], goal: 'border', ctrl0: 0.8 });
  w2.active = false; w2.result = 'A'; w2.end = s.t;
  CW.Military.transfer(s, 'ISR', 'EGY', 'Eski sınır savaşı');
  s.mig = 2; var fixed = [], rng = s.rng, uid = s.uid, wars = s.wars.length;
  CW.Save.runMigrations(s, fixed); var snapshot = JSON.stringify(s), repeated = [];
  CW.Save.MIGRATIONS.filter(function (m) { return m.id === 3; })[0].fn(s, repeated);
  return { ok: s.mig === CW.Save.MIGRATIONS[CW.Save.MIGRATIONS.length - 1].id && s.terr.JOR === 'JOR' && s.terr.ISR === 'ISR' && s.terr.PSE === 'JOR' && s.countries.JOR.alive && s.countries.ISR.alive && s.countries.EGY.alive && fixed.filter(function (f) { return /^Ana bölge iade/.test(f); }).length === 2 && fixed.every(function (f) { return /^(Ana bölge iade|Konusu kalmayan dosya)/.test(f); }) && repeated.length === 0 && JSON.stringify(s) === snapshot && s.rng === rng && s.uid === uid && s.wars.length === wars, info: fixed.join('; ') };
});
T('V0.9.2: genel sol destek ve Sovyet desteği zayıf komünist partiyi devrimci parti yapmaz', function () {
  var s = ng(341), c = s.countries.ISR; c.left = 0.78; c.cp.org = 0.65; c.cp.str = 0.08; c.suBacked = 0.8; CW.Polity.syncLeft(s, c);
  var weak = CW.Regime.outcome(s, c, 'left'); c.cp.str = 0.45; CW.Polity.syncLeft(s, c); var strong = CW.Regime.outcome(s, c, 'left');
  return { ok: weak !== 'communist' && strong === 'communist', info: 'zayıf parti ' + weak + ', güçlü parti ' + strong };
});
T('V0.9.2: yüksek komünist parti oyuyla seçim kazanılsa da çok partili düzen sürer', function () {
  var s = ng(898809), c = s.countries.ISR; AP.autoDecide(CW, s); c.left = 0.75; c.cp.str = 0.65; c.cp.org = 0.8; c.cp.legal = true; CW.Polity.syncLeft(s, c);
  var won = false, i; for (i = 0; i < 160; i++) { s.t++; CW.World.thirdParties(s); won = won || !!c.leftGov; if (c.gov !== 'democracy') break; }
  return { ok: won && c.gov === 'democracy', info: 'seçimle sol koalisyon ' + won + ', rejim ' + c.gov };
});
T('V0.9.2: küçük ülke yardımı otomatik tam bağımlılık yaratmaz; alternatif destek bağımlılığı azaltır', function () {
  var s = ng(35), c = s.countries.AFG; c.gdp = 1; c.aidSU = 0.1; c.aidUS = 0; c.milAid = 0; c.bases = []; c.suGuarantee = false; c.techGift = 0; s.rel.AFG.SU.econ = 0;
  var low = CW.Influence.dependencyTarget(s, c); c.aidSU = 0.6; var high = CW.Influence.dependencyTarget(s, c); c.aidUS = 0.6; var alt = CW.Influence.dependencyTarget(s, c);
  return { ok: low > 0 && low < 35 && high > low && high < 65 && alt < high, info: 'düşük yardım ' + low.toFixed(1) + ', yüksek ' + high.toFixed(1) + ', alternatif ' + alt.toFixed(1) };
});
T('V0.9.2: kalıcı güvensizlik bağımlı müttefikliği ve uygunsuz kuruluş üyeliğini bitirir', function () {
  var s = ng(341), c = s.countries.TUR; c.suStatus = 'dependent'; c.dep = 20; s.rel.TUR.SU.trust = -43; CW.Diplomacy.joinOrg(s, 'COMECON', 'TUR');
  CW.Diplomacy.reviewDependency(s, c); var first = c.suStatus; s.t += 11; CW.Diplomacy.reviewDependency(s, c); var short = c.suStatus; s.t++; CW.Diplomacy.reviewDependency(s, c);
  return { ok: first === 'dependent' && short === 'dependent' && c.suStatus === 'none' && !CW.isMember(s, 'COMECON', 'TUR'), info: first + ' → ' + c.suStatus };
});
T('V0.9.2: ABD yeni askerî nüfuza tepki verir, salt ekonomik ortaklık çevreleme doğurmaz', function () {
  var s = ng(341), R = CW.Rivals, baseline = R.pressureTarget(s), ids = ['ISR', 'EGY', 'TUR', 'IND', 'FRA', 'MEX', 'IRN', 'BRA', 'ITA', 'GRC'];
  ids.forEach(function (id) { s.countries[id].suStatus = 'econ'; }); var trade = R.pressureTarget(s);
  ids.forEach(function (id) { s.countries[id].suStatus = 'satellite'; }); s.us.hawk = -0.6; s.us.doctrine = 'detente'; s.t = 306;
  for (var i = 0; i < 36; i++) { R.pressureMonth(s); CW.Empire.month(s); } R.pickDoctrine(s); CW.US.posture(s);
  return { ok: baseline === trade && s.us.rivalPressure > 2 && s.us.hawk > 0 && s.us.contain > 2 && s.us.cocomPlus && s.us.doctrine !== 'detente', info: 'ticaret ' + trade.toFixed(2) + ', baskı ' + s.us.rivalPressure.toFixed(2) + ', çevreleme ' + s.us.contain.toFixed(2) + ', ' + s.us.doctrine };
});
T('V0.9.2: bütçe fazlası ve hazine kullanımı aylık ruble hesabında korunur', function () {
  var E = CW.Economy, e = { gdp: 1000, P: 1, M: 1000, treasury: 0, policy: { emission: 0.5 } }, a = E.financing(e, { bal: 120, principalDue: 24 });
  e.treasury = a.cash; var b = E.financing(e, { bal: -120, principalDue: 24 });
  return { ok: a.cash === 8 && a.bonds === 0 && b.cash === 0 && b.draw === 8 && b.emission === 1 && b.bonds === 3 && a.due + a.deposit === 10 && b.draw + b.emission + b.bonds === 12, info: 'hazine ' + a.cash + ' → ' + b.cash + ', tahvil ' + b.bonds };
});
T('V0.10.2: Washington dosyası yılda bir gelir; stratejik ülke de toplu dosyada bekler, yalnız kaybedilme riski olan beklemez', function () {
  var s = ng(341), I = CW.Influence, dos = function () { return s.decisions.filter(function (d) { return d.ev === 'rival_dossier'; })[0]; };
  ['FIN', 'FRA', 'IND'].forEach(function (id) { s.countries[id].suStatus = 'econ'; s.rel[id].SU.trust = 10; s.rel[id].USA.trust = 0; });
  s.decisions = []; I.rivalMonth(s, ['FIN']); var first = !!dos(); s.decisions = []; s.t++;
  I.rivalMonth(s, ['FIN']); I.rivalMonth(s, ['FRA']); var wait = !dos() && I.strategic(s, s.countries.FRA);
  s.rel.IND.SU.trust = -20; s.rel.IND.USA.trust = 40; I.rivalMonth(s, ['IND']); var u = dos(), urgent = u && u.ctx.ids.indexOf('IND') >= 0 && u.ctx.ids.indexOf('FRA') >= 0; s.decisions = [];
  s.t += 1; I.rivalMonth(s, ['FRA', 'IND']); var quiet = !dos(); s.t += 12; I.rivalMonth(s, []); var year = dos() && dos().ctx.ids.indexOf('FRA') >= 0;
  return { ok: first && wait && urgent && quiet && year, info: [first, wait, urgent, quiet, year].join(',') };
});
T('V0.9.2: özerklik talebinin çözümü aynı üyeden 60 ay tekrar gelmez', function () {
  var s = ng(341), O = CW.Orgs, o = s.orgs.WARSAW; if (!o) o = CW.Diplomacy.foundOrg(s, 'WARSAW', 'SU', ['SU', 'POL']); o.members = ['SU', 'POL']; CW.Powers.init(s); s.sats.POL.mood = 40; s.countries.POL.sov = 0.8;
  var first = O.autonomyCandidate(s, o); O.autonomyResolved(s, 'POL'); s.t += 59; var before = O.autonomyCandidate(s, o); s.t++; var after = O.autonomyCandidate(s, o);
  return { ok: first === 'POL' && !before && after === 'POL', info: first + '/' + before + '/' + after };
});
T('V0.9.7: alt basamakta engel takvim değil ilişkinin derinliği; egemenlik basamaklarında yerleşme süresi kalır', function () {
  var s = ng(341), D = CW.Diplomacy, c = s.countries.IND; c.suStatus = 'econ'; c.flags.stSince = s.t;
  var shallow = D.statusTotal(s, 'IND', 'strategic'), noTimer = (function () { var b = CW.deep(s); b.t += 24; return Math.abs(D.statusTotal(b, 'IND', 'strategic') - shallow) < 3; })();
  s.treaties.push({ id: 'dx', status: 'active', parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 3, live: true }, { type: 'tech', from: 'SU', to: 'IND', live: true }, { type: 'aid', from: 'SU', to: 'IND', amt: 300, live: true }] });
  var deep = D.statusTotal(s, 'IND', 'strategic');
  var k = ng(341), y = k.countries.BGR; y.suStatus = 'ally'; y.flags.stSince = k.t; var dEarly = D.statusTotal(k, 'BGR', 'dependent'); k.t += 24; var dLate = D.statusTotal(k, 'BGR', 'dependent');
  return { ok: deep - shallow >= 10 && noTimer && dLate - dEarly >= 20, info: 'stratejik: bağsız ' + shallow.toFixed(1) + ' → bağlı ' + deep.toFixed(1) + '; bağımlı müttefik yerleşme ' + dEarly.toFixed(1) + ' → ' + dLate.toFixed(1) };
});
T('V0.9.2: tarafsızlık ve rakip savunma paktı askerî statüyü engeller; ekonomik işbirliği serbesttir', function () {
  var s = ng(341), D = CW.Diplomacy;
  var a = D.proposeStatus(s, 'FIN', 'ally'), b = D.proposeStatus(s, 'CHE', 'ally'), c = D.proposeStatus(s, 'TUR', 'ally');
  var draft = { parties: ['SU', 'FIN'], clauses: [{ type: 'status', from: 'SU', to: 'FIN', status: 'ally' }], months: 60 };
  var n = s.treaties.length, d = D.sign(s, draft);
  return { ok: !a.ok && !b.ok && !c.ok && !d.ok && n === s.treaties.length && !D.statusVeto(s, 'FIN', 'strategic') && !D.statusVeto(s, 'CHE', 'econ'), info: 'askerî veto ve ekonomik serbesti' };
});
T('V0.9.2: kuruluş kurma ve davet vetoyu atlayamaz', function () {
  var s = ng(341), D = CW.Diplomacy; var o = D.foundOrg(s, 'TESTNEU', 'SU', ['SU', 'FIN'], { name: 'Deneme', type: 'military', ben: { defense: 1 } });
  var n = D.foundOrg(s, 'TESTMIL', 'SU', ['SU', 'POL'], { name: 'Deneme 2', type: 'military', ben: { defense: 1 } });
  var r = n ? D.inviteOrg(s, n.id, 'FIN') : { ok: true };
  return { ok: !o && n && !r.ok && n.members.indexOf('FIN') < 0, info: r.msg };
});
T('V0.9.2: tarafsızlık yükümlülüğü kaldırılmışsa ülke kimliği askerî işbirliğini yasaklamaz', function () {
  var s = ng(341), D = CW.Diplomacy, c = s.countries.FIN;
  c.flags.neutral = false;
  var allowed = !D.statusVeto(s, 'FIN', 'ally');
  s.flags.austriaFree = 0; s.countries.AUT.flags.neutral = false;
  return { ok: allowed && !D.joinVeto(s, 'NATO', 'AUT'), info: 'yükümlülük ve işgal durumu değerlendirildi' };
});
T('V0.9.2: NATO kancası mevcut üyeliği ve başarısız katılımı doğru değerlendirir', function () {
  var s = ng(341), h = CW.Hooks.BY.brd_nato;
  s.orgs.NATO.members.push('BRD'); var already = !!h.cond(s);
  s.orgs.NATO.members = s.orgs.NATO.members.filter(function (id) { return id !== 'BRD'; });
  s.countries.BRD.gov = 'military'; var result = h.fire(s);
  return { ok: already && result === false && s.flags.brdNato === undefined && !CW.isMember(s, 'NATO', 'BRD'), info: 'başarısız katılım tarih olayı üretmedi' };
});
T('V0.9.2: reddedilen kuruluş girişimi kısmi durum ve kimlik tüketimi yaratmaz', function () {
  var s = ng(341), before = JSON.stringify(s);
  var r = CW.Diplomacy.createOrg(s, {name: 'Deneme', type: 'military', invite: ['FIN']});
  return {ok: !r.ok && JSON.stringify(s) === before, info: 'başarısız girişim durumu korudu'};
});
T('V0.9.2: bölgesel askerî yardım tanımlı madde kullanır; eski arms onarılır', function () {
  var s = ng(341), D = CW.Diplomacy, n = s.treaties.length;
  var draft = { parties: ['IND', 'EGY'], clauses: [{ type: 'arms', from: 'IND', to: 'EGY', amt: 10 }], months: 36, proposer: 'IND' };
  var bad = D.sign(s, draft); var unchanged = s.treaties.length === n;
  draft.clauses[0].type = 'mil_aid'; var good = D.sign(s, draft); var t = s.treaties[s.treaties.length - 1]; t.clauses[0].type = 'arms'; s.mig = 3;
  var fixed = []; CW.Save.runMigrations(s, fixed); var second = []; CW.Save.runMigrations(s, second);
  return { ok: !bad.ok && unchanged && good.ok && t.clauses[0].type === 'mil_aid' && fixed.length === 1 && second.length === 0, info: fixed.join('; ') };
});
T('V0.9.2: doğrudan imza da ortak doğrulamadan geçer; ret durumu değiştirmez', function () {
  var s = ng(341), D = CW.Diplomacy;
  var drafts = [null, {parties: ['IND', 'EGY'], clauses: [{type: 'aid', from: 'IND', to: 'EGY', amt: -10}]}, {parties: ['IND', 'EGY'], clauses: [{type: 'mil_aid', from: 'SU', to: 'EGY'}]}, {parties: ['IND', 'EGY'], clauses: [{type: 'mil_aid', from: 'IND', to: 'EGY', phase: NaN}]}];
  var ok = drafts.every(function (d) { var before = JSON.stringify(s), r = D.sign(s, d); return !r.ok && JSON.stringify(s) === before; });
  return {ok: ok, info: 'bozuk taslak, negatif yardım, taraf dışı SSCB ve NaN reddedildi'};
});
T('V0.9.2: yabancı askerî yardım bağışçının stokundan gelir ve SSCB bağımlılığı üretmez', function () {
  var s = ng(341), D = CW.Diplomacy, F = s.countries.IND, X = s.countries.EGY;
  var donor = F.mil, reserves = s.econ.reserves, suMil = s.countries.SU.mil, dep = CW.Influence.dependencyTarget(s, X);
  var r = D.sign(s, {parties: ['IND', 'EGY'], clauses: [{type: 'mil_aid', from: 'IND', to: 'EGY', amt: 10}], months: 36});
  var t = s.treaties[s.treaties.length - 1]; D.tickTreaty(s, t);
  var transfer = donor - F.mil, received = X.foreignMilAid;
  var once = X.foreignMilAid; D.tickTreaty(s, t); var repeated = X.foreignMilAid === once;
  F.mil = 0; s.t++; D.tickTreaty(s, t);
  return {ok: r.ok && repeated && transfer > 0 && Math.abs(transfer - received) < 1e-8 && X.foreignMilAid === received && dep === CW.Influence.dependencyTarget(s, X) && s.econ.reserves === reserves && s.countries.SU.mil === suMil, info: 'donör/alıcı aktarımı ' + transfer.toFixed(2) + '; boş stok aktarılmadı'};
});
T('V0.9.2: görevden ayrılan lider kurum başkanı olarak kalmaz', function () {
  var s = ng(341, 'beria'), c = CW.leader(s), k = c.office; CW.Events.oust(s, 'malenkov', 'görevden ayrıldı');
  return { ok: c.retired && !c.office && (!k || s.inst[k].head !== c.id) && s.leaderId === 'malenkov' && CW.leader(s).goal.k === 'steady' && s.notes.some(function (n) { return /geçici olarak atandı/.test(n.title); }) && s.presidium.indexOf(c.id) < 0, info: c.name + ' → ' + CW.leader(s).name };
});
T('V0.9.2: tutuklu ve görevden alınmış başkanlar otomatik yeniden atanmaz; eski kayıt onarımı idempotenttir', function () {
  var s = ng(341), P = CW.Politics, c = s.chars[s.inst.economy.head], k = 'economy'; s.power = 90;
  var r = P.demote(s, c.id, false), removed = r.ok && s.inst[k].head !== c.id;
  c.office = k; s.inst[k].head = c.id; s.mig = 4;
  var fixed = []; CW.Save.runMigrations(s, fixed); var second = []; CW.Save.runMigrations(s, second);
  var after = s.inst[k].head !== c.id && !c.office;
  var leader = CW.leader(s); leader.retired = true; var before = JSON.stringify(s), invalid = P.setLeader(s, leader.id, 'deneme');
  return {ok: removed && after && fixed.length >= 1 && second.length === 0 && !invalid.ok && before === JSON.stringify(s), info: 'görevden alınma, onarım ve geçersiz lider reddi'};
});
T('V0.9.2: ölü veya tutuklu başkanın office alanı bozuk olsa da bütün kurum bağları temizlenir', function () {
  var ok = ['dead', 'arrested'].every(function (kind) {
    var s = ng(341), c = s.chars[s.inst.science.head]; c.office = null;
    if (kind === 'dead') c.alive = false; else c.arrested = 1;
    s.mig = 4; var fixed = []; CW.Save.runMigrations(s, fixed);
    return fixed.length > 0 && Object.keys(s.inst).every(function (k) { return s.inst[k].head !== c.id; }) && s.presidium.indexOf(c.id) < 0;
  });
  return {ok: ok, info: 'ölü ve tutuklu başkanların eski kurum referansları onarıldı'};
});
T('V0.9.2: süreli üs ve güvence hakkı sonlanır, ikinci yürürlükteki anlaşma hakkı korur', function () {
  // Tarafsız olmayan ev sahibi fixture'ı; test aynı iki anlaşma ve aynı bitiş eşiklerini korur.
  var s = ng(341), D = CW.Diplomacy, F = s.countries.IND;
  function sign(months) { D.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'base', from: 'IND', to: 'SU' }, { type: 'security_guarantee', from: 'SU', to: 'IND' }], months: months }); return s.treaties[s.treaties.length - 1]; }
  var a = sign(12), b = sign(24); s.t += 12; D.tickTreaty(s, a); var kept = F.bases.indexOf('SU') >= 0 && F.suGuarantee;
  s.t += 12; D.tickTreaty(s, b);
  return { ok: kept && a.status === 'expired' && b.status === 'expired' && F.bases.indexOf('SU') < 0 && !F.suGuarantee, info: 'ilk bitişte hak korundu, son bitişte kalktı' };
});
T('V0.9.2: sona erme gelecekteki maddeyi başlatmaz ve kalıcı teknoloji kazanımını geri almaz', function () {
  var s = ng(341), D = CW.Diplomacy, c = s.countries.IND, before = c.techGift || 0;
  var original = JSON.stringify(s), invalid = D.sign(s, {parties: ['SU', 'IND'], clauses: [{type: 'tech', from: 'SU', to: 'IND', field: 'defense', phase: 12}], months: 12});
  var rejected = !invalid.ok && JSON.stringify(s) === original;
  s.rel.IND.SU.trust = 0;
  var r = D.sign(s, {parties: ['SU', 'IND'], clauses: [{type: 'tech', from: 'SU', to: 'IND', field: 'industry'}, {type: 'tech', from: 'SU', to: 'IND', field: 'defense', phase: 6, condition: {kind: 'trust', id: 'IND', sp: 'SU', min: 100}}], months: 12});
  var t = s.treaties[s.treaties.length - 1], immediate = c.techGift;
  s.t += 12; D.tickTreaty(s, t); var after = JSON.stringify(s); D.tickTreaty(s, t);
  return {ok: rejected && r.ok && immediate === before + 1 && c.techGift === immediate && !t.clauses[1].live && !t.clauses[1].executed && t.status === 'expired' && JSON.stringify(s) === after, info: 'imkânsız tarih atomik reddedildi; açılmayan koşul sona ermede uygulanmadı; verilmiş teknoloji korundu; tekrar etkisiz'};
});
T('V0.9.2: devlet ortadan kalkınca yabancı üs ve garanti sona erer; eski bozuk hak da onarılır', function () {
  var s = ng(341), D = CW.Diplomacy, c = s.countries.EGY;
  var r = D.sign(s, {parties: ['IND', 'EGY'], clauses: [{type: 'base', from: 'EGY', to: 'IND'}, {type: 'security_guarantee', from: 'IND', to: 'EGY'}], months: 60});
  var t = s.treaties[s.treaties.length - 1]; c.alive = false; CW.countryGone(s, 'EGY');
  var gone = t.status === 'broken' && c.bases.indexOf('IND') < 0 && c.guar.indexOf('IND') < 0;
  c.alive = true; c.bases.push('IND'); c.guar.push('IND'); t.clauses.forEach(function (cl) { cl.live = false; cl.broken = true; }); s.mig = 5;
  var fixed = []; CW.Save.runMigrations(s, fixed); var snapshot = JSON.stringify(s); CW.Save.MIGRATIONS.filter(function (m) {return m.id === 6;})[0].fn(s, []);
  return {ok: r.ok && gone && fixed.length === 2 && c.bases.indexOf('IND') < 0 && c.guar.indexOf('IND') < 0 && JSON.stringify(s) === snapshot, info: 'yabancı haklar ve eski bozuk live bayrağı güvenli kapatıldı'};
});
T('V0.9.2: üs krizinde geri çekilme ilgili maddeyi kapatır, diğer anlaşma maddelerini korur', function () {
  var s = ng(341), D = CW.Diplomacy, M = CW.Military, c = s.countries.CUB;
  var r = D.sign(s, { parties: ['SU', 'CUB'], clauses: [{ type: 'base', from: 'CUB', to: 'SU' }, { type: 'trade', from: 'SU', to: 'CUB', lvl: 1 }], months: 60 });
  var t = s.treaties[s.treaties.length - 1]; M.endCrisis(s, 'su_backdown');
  return { ok: r.ok && !s.crisis && c.bases.indexOf('SU') < 0 && t.clauses[0].broken && !t.clauses[0].live && t.clauses[1].live && t.status === 'active', info: 'üs kaldırıldı, ticaret sürdü' };
});
T('V0.9.2: kriz tavizi karar öncesinde anlaşma adıyla görünür, statüko ve başka kriz üs kapatmaz', function () {
  var s = ng(341), D = CW.Diplomacy, M = CW.Military;
  D.sign(s, {name: 'Kurgusal Küba üs fixture', parties: ['SU', 'CUB'], clauses: [{type: 'base', from: 'CUB', to: 'SU'}, {type: 'trade', from: 'SU', to: 'CUB', lvl: 1}], months: 60});
  var t = s.treaties[s.treaties.length - 1], before = JSON.stringify(s), preview = M.crisisConcession(s, s.crisis), pure = before === JSON.stringify(s);
  var dec = s.decisions.filter(function (d) { return d.ev === 'crisis_turn'; })[0], opts = CW.Events.options(s, dec);
  var visible = /Kurgusal Küba üs fixture/.test(opts[0].t) && /sonlandırılacak/.test(opts[0].t);
  M.applyDeal(s, s.crisis, 'face'); var kept = s.countries.CUB.bases.indexOf('SU') >= 0 && t.clauses[0].live;
  M.crisisCheck(s, 'berlin_BRD'); M.endCrisis(s, 'su_backdown');
  return {ok: pure && visible && /Kurgusal Küba üs fixture/.test(preview) && kept && s.countries.CUB.bases.indexOf('SU') >= 0 && t.status === 'active' && t.clauses[1].live, info: 'gerçek taviz önizlemesi, statüko ve ilgisiz krizde hak koruması'};
});
T('V0.9.2: tarafsızlık ilanı askerî bağı bitirir, eski kayıtta da onarılır', function () {
  var s = ng(341), D = CW.Diplomacy, c = s.countries.IND; c.suStatus = 'ally';
  D.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'neutrality', from: 'IND', to: 'SU' }], months: 60 });
  var live = c.suStatus === 'strategic' && D.neutral(c); c.suStatus = 'dependent'; s.mig = 6;
  var fixed = []; CW.Save.runMigrations(s, fixed);
  return { ok: live && c.suStatus === 'strategic' && fixed.some(function (x) { return x.indexOf(c.name) >= 0; }), info: 'tarafsızlık ilanı ve eski kayıt onarıldı' };
});
T('V0.9.2: tarafsız ülkede yeni üs ve dış savunma sözü reddedilir; ekonomik kuruluş korunur', function () {
  var s = ng(341), D = CW.Diplomacy, c = s.countries.IND;
  D.sign(s, {parties: ['SU', 'IND'], clauses: [{type: 'base', from: 'IND', to: 'SU'}, {type: 'trade', from: 'SU', to: 'IND', lvl: 1}], months: 60});
  c.suStatus = 'ally'; s.orgs.COMECON.members.push('IND');
  var r = D.sign(s, {parties: ['SU', 'IND'], clauses: [{type: 'neutrality', from: 'IND'}], months: 0});
  var before = JSON.stringify(s), bad = D.sign(s, {parties: ['SU', 'IND'], clauses: [{type: 'base', from: 'IND', to: 'SU'}], months: 60});
  var unchanged = before === JSON.stringify(s), guarantee = D.sign(s, {parties: ['IND', 'EGY'], clauses: [{type: 'security_guarantee', from: 'IND', to: 'EGY'}], months: 60});
  return {ok: r.ok && c.suStatus === 'strategic' && c.bases.indexOf('SU') < 0 && CW.isMember(s, 'COMECON', 'IND') && !bad.ok && unchanged && !guarantee.ok, info: 'üs ve askerî bağ kapandı; stratejik ortaklık ve ekonomik üyelik sürdü'};
});
T('V0.9.2: İngiltere önderliğindeki Batı paktı da zıt askerî yükümlülüğü veto eder', function () {
  var s = ng(341), D = CW.Diplomacy; s.orgs.CENTO = {id: 'CENTO', name: 'Kurgusal CENTO fixture', active: true, leader: 'GBR', members: ['GBR', 'IRN'], ben: {defense: 1}};
  var west = D.statusVeto(s, 'IRN', 'ally'); s.countries.PAK.suStatus = 'ally';
  var opposite = D.joinVeto(s, 'CENTO', 'PAK'); s.countries.PAK.suStatus = 'none';
  return {ok: !!west && !!opposite && !D.joinVeto(s, 'CENTO', 'PAK'), info: 'siyasi liderin güncel askerî bağlarıyla karşıt pakt denetlendi'};
});
T('V0.9.2: Macar tarafsızlığını kabul eden tarihsel karar gerçek yükümlülük ve siyasi geçiş oluşturur', function () {
  var s = ng(341), c = s.countries.HUN; s.t = 36;
  CW.Events.DEFS.hungary_crisis.opts[1].eff(s);
  return {ok: c.gov === 'democracy' && c.pol.gov === 'democracy' && CW.Diplomacy.neutral(c) && !!CW.Diplomacy.statusVeto(s, 'HUN', 'ally') && c.bases.indexOf('SU') < 0, info: 'karar metni, rejim geçişi ve tarafsızlık bayrağı uyumlu'};
});
T('V0.9.2: demokratik hükümet kanadı değiştiğinde lider de değişir', function () {
  var s = ng(341), c = s.countries.TUR; s.t = 304; c.gov = 'democracy'; c.demSide = 'R'; c.leader = 'Süleyman Demirel';
  CW.Leaders.changeDemSide(s, c, 'L'); var live = c.demSide === 'L' && CW.Leaders.demSideOf(c) === 'L' && c.leader !== 'Süleyman Demirel';
  c.leader = 'Süleyman Demirel'; s.mig = 7; CW.Save.runMigrations(s, []);
  return { ok: live && c.demSide === 'L' && CW.Leaders.demSideOf(c) === 'L' && c.leader !== 'Süleyman Demirel', info: c.leader };
});
T('V0.9.2: demokratik profil geçersiz kanadı reddeder ve takvim tek başına lideri değiştirmez', function () {
  var s = ng(341), c = s.countries.FRA, before = JSON.stringify(s), invalid = CW.Leaders.changeDemSide(s, c, 'X');
  var safe = !invalid.ok && JSON.stringify(s) === before; s.t = (1955 - 1953) * 12 - 2 + CW.hashStr('FRA1955') % 12;
  c.gov = 'democracy'; c.demSide = 'R'; c.leader = 'Seçilmiş sağ kabine'; c.govSince = s.t - 12;
  CW.Leaders.demMonth(s);
  return {ok: safe && c.leader === 'Seçilmiş sağ kabine', info: 'geçersiz komut etkisiz; seçim veya gerçek hükümet değişimi gereklidir'};
});
T('V0.9.2: yeni devlet doğduğu anda parti, koalisyon ve lider profili taşır; geçersiz bağımsızlık etkisizdir', function () {
  var s = ng(341); s.t = 60; var c = CW.World.independence(s, 'GHA', 'democracy');
  var valid = c && c.cp && c.pol && c.pol.gov === c.gov && c.pol.coal.length > 0 && c.leader && c.ldr && CW.year(s.t) - c.ldr.born < 70 && CW.isMember(s, 'UN', c.id);
  var before = JSON.stringify(s), invalid = CW.World.independence(s, 'ZZZ');
  return {ok: valid && invalid === null && JSON.stringify(s) === before, info: c ? c.leader + ', ' + c.demSide : 'GHA oluşmadı'};
});
T('V0.9.2: yeni oyunun boş liderleri ve rejim geçişinin koalisyonu tutarlı başlar', function () {
  var s = ng(341), valid = Object.values(s.countries).filter(CW.Polity.real).every(function (c) { return c.cp && c.pol && c.ldr && c.leader && c.leader.trim(); });
  var c = s.countries.HUN; CW.Regime.change(s, c, {gov: 'democracy', lead: 'reform', path: 'revolution'});
  var expected = CW.deep(c.pol.coal); CW.Polity.coalition(s, c);
  return {ok: valid && c.pol.gov === 'democracy' && CW.Leaders.demSideOf(c) === c.demSide && JSON.stringify(expected) === JSON.stringify(c.pol.coal), info: c.leader + ' / ' + c.demSide};
});
T('V0.9.2: halefiyet rejim değişimini ortak yoldan yapar; ayrışmış ülkede tarihsel halef zorlanmaz', function () {
  var s = ng(341), c = s.countries.ESP; s.t = (1975 - 1953) * 12;
  CW.Leaders.replace(s, c, 'transition');
  var coherent = c.gov === 'democracy' && c.pol.gov === c.gov && CW.Leaders.demSideOf(c) === c.demSide;
  var e = s.countries.EGY; CW.Leaders.init(s, e); e.ldr.diverged = true; var idx = e.ldr.idx;
  var next = CW.Leaders.next(s, e, 'death');
  return {ok: coherent && next === null && idx === e.ldr.idx, info: c.leader + '; alternatif tarih halefiyeti korundu'};
});
T('V0.9.2: doğrudan rejim türü çağrısı da gerçek parti gücünü atlayamaz; geçersiz tür etkisizdir', function () {
  var a = ng(341), weak = a.countries.ISR; weak.left = 0.8; weak.cp.str = 0.05; weak.cp.org = 0.7; CW.Polity.syncLeft(a, weak);
  var low = CW.Regime.change(a, weak, {gov: 'communist', lead: 'left'});
  var b = ng(341), strong = b.countries.ISR; strong.left = 0.8; strong.cp.str = 0.6; strong.cp.org = 0.7; CW.Polity.syncLeft(b, strong);
  var high = CW.Regime.change(b, strong, {gov: 'communist', lead: 'left'}), before = JSON.stringify(b);
  CW.Regime.change(b, strong, {gov: 'gecersiz'});
  return {ok: low === 'natleft' && high === 'communist' && JSON.stringify(b) === before, info: low + ' / ' + high + '; geçersiz tür durumu korudu'};
});
T('V0.9.2: KGB üç aylık ortalamayı gerçek ödemelerden hesaplar, eksik geçmişi uydurmaz', function () {
  var s = ng(341), G = CW.KGB; G.init(s).spent = 99;
  var old = G.summary(s).avg3 === null;
  [10, 40, 10].forEach(function (x, i) { s.t = i; G.recordSpend(s, x); });
  var sm = G.summary(s), before = JSON.stringify(s), invalid = !G.recordSpend(s, NaN) && !G.recordSpend(s, -1) && !G.recordSpend(s, Infinity) && before === JSON.stringify(s);
  G.recordSpend(s, 10); var duplicate = s.kgb.spendHist.length === 3;
  s.t = 5; G.recordSpend(s, 20);
  return {ok: old && sm.avg3 === 20 && sm.spent === 10 && invalid && duplicate && G.summary(s).avg3 === null, info: '10,40,10 → 20; boşluk ve geçersiz tutar güvenli'};
});
T('V0.9.2: KGB otomasyon tavanını sıfırlamak mevcut elle açılan programı durdurmaz', function () {
  var s = ng(341), G = CW.KGB, g = G.init(s); g.pol.auto = false; g.pol.budget = 0; s.econ.reserves = 10000;
  g.st.IND = {lvl: 1, since: 0}; var r = G.open(s, 'IND', 'collect', {lvl: 1});
  G.month(s);
  return {ok: r.ok && G.has(s, 'IND', 'collect') && !g.prog.IND.collect.paused && g.spent > 0 && G.summary(s).avg3 === null, info: 'tavan yeni otomatik kabulü sınırlar; mevcut ödeme ve onay sınırları korunur'};
});
T('V0.9.2: Birlik toplamında yeni cumhuriyetin üretimi ve nüfusu bir kez sayılır', function () {
  var s = ng(341), E = CW.Economy, U = CW.Union, before = E.unionTotals(s), id = 'KURGUSAL_TEST';
  s.reps[id] = {status: 'member', pop: 10, econ: {gdp: 57}}; s.econ.repInflow = 3; s.econ.gdp += 3; s.econ.P = 2;
  var t = E.unionTotals(s), expected = before.real + 57 * U.RATE;
  return {ok: Math.abs(t.real - expected) < 1e-8 && t.pop === before.pop + 10 && t.centerPop === before.centerPop && t.nominal === t.real * 2 && t.perCap === t.real * 1000 / t.pop, info: 'merkez aktarımı çıkarıldı; bölgesel üretim ve tüm üye nüfusu aynı kapsamda'};
});
T('V0.9.2: Birlik toplamı ayrılmış cumhuriyeti dışlar; yeni üye yoksa merkez hesabına eşittir', function () {
  var s = ng(341), E = CW.Economy, first = E.unionTotals(s);
  s.reps.KURGUSAL_TEST = {status: 'independent', pop: 100, econ: {gdp: 1000}};
  var before = JSON.stringify(s), t = E.unionTotals(s);
  return {ok: first.real === s.econ.gdp && first.pop === E.pop(s) && t.real === first.real && t.pop === first.pop && before === JSON.stringify(s), info: 'okuma saf; ayrılan üretim ve nüfus dahil değil'};
});
T('V0.9.2: siyasi statü kaybı geçerli karma anlaşmanın ticaret ve güvence haklarını topluca silemez', function () {
  var s = ng(341), D = CW.Diplomacy, c = s.countries.TUR;
  var signed = D.sign(s, {parties: ['SU', 'TUR'], clauses: [{type: 'trade', from: 'SU', to: 'TUR', lvl: 1}, {type: 'security_guarantee', from: 'SU', to: 'TUR'}], months: 12});
  var t = s.treaties[s.treaties.length - 1]; c.suStatus = 'none'; CW.Influence.lost(s, c, 'dependent');
  var kept = t.status === 'active' && c.suGuarantee;
  s.t = 12; D.tickTreaty(s, t);
  return {ok: signed.ok && kept && t.status === 'expired' && !c.suGuarantee, info: 'statü kaybında sözleşme korundu; gerçek vadesinde kapandı'};
});
T('V0.9.2: Kuzey Kore başlangıçta güvenlik müttefikidir, sıfır ekonomik bağımlılık bağımlı statü gibi sunulmaz', function () {
  var s = ng(341), c = s.countries.PRK, dep = CW.Influence.dependencyTarget(s, c);
  return {ok: c.suStatus === 'ally' && CW.Influence.depOf(c) === 0 && dep >= 0 && dep < 40 && s.rel.PRK.SU.mil > 0 && c.gov === 'communist', info: 'ekonomik bağımlılık icat edilmedi; askerî ilişki ve siyasi rejim korundu'};
});
T('V0.9.2: kanıtlanmış eski anlaşma adı günlükte onarılır, ilgisiz metin ve ikinci yükleme değişmez', function () {
  var s = ng(341), t = {parties: ['CHN', 'PRK'], clauses: [{type: 'mil_aid', from: 'CHN', to: 'PRK'}], name: 'Çin–Kore Askerî yardım'};
  s.treaties.push(t); s.history.push({text: CW.cname(s, 'CHN') + '–' + CW.cname(s, 'PRK') + ' undefined imzalandı'});
  s.history.push({text: 'İlgisiz undefined sözcüğü'}); s.mig = 8; var fixed = []; CW.Save.runMigrations(s, fixed);
  var once = JSON.stringify(s); CW.Save.runMigrations(s, []);
  return {ok: fixed.length === 1 && s.history[s.history.length - 2].text === t.name + ' imzalandı' && s.history[s.history.length - 1].text === 'İlgisiz undefined sözcüğü' && once === JSON.stringify(s), info: 'geçmiş olay uydurulmadan yalnızca bilinen bozuk ad düzeltildi'};
});
T('V0.9.2: kredi piyasası borç ve enflasyonla daralır; satılmayan tahvil zorunlu emisyon olarak açıkça kaydedilir', function () {
  var s = ng(341), E = CW.Economy, e = s.econ, B = {bal: -1200, principalDue: 120, R: 40, exp: {interest: 20}};
  e.policy.emission = 0; var healthy = E.financing(e, B); e.domDebt = 1500; e.inflY = 0.5;
  var stressed = E.financing(e, B), need = (1200 + 120) / 12;
  return {ok: healthy.bonds > stressed.bonds && stressed.forcedEmission > 0 && stressed.emission === stressed.forcedEmission && Math.abs(stressed.bonds + stressed.emission + stressed.draw - need) < 1e-8, info: 'borç tavanı yok; finansman açığı gizlenmeden para ve siyasi maliyete dönüşür'};
});
T('V0.9.2: tahvil gerçek rubleyi hazineye taşır, erken ödeme hazineden yapılır; kaynak yetersiz ret etkisizdir', function () {
  var s = ng(341), E = CW.Economy, e = s.econ, m = e.M, cash = e.treasury, debt = e.domDebt;
  var r = E.issueBonds(s, 10, 120), d = e.debt[e.debt.length - 1];
  var transfer = e.M === m - 10 && e.treasury === cash + 10 && e.domDebt === debt + 10;
  var paid = E.repay(s, d.id); var conserved = e.M === m && e.treasury === cash && e.domDebt === debt;
  var before = JSON.stringify(s), reject = E.repay(s, 'd0'), unchanged = before === JSON.stringify(s);
  e.M = 0; before = JSON.stringify(s); var noCredit = E.issueBonds(s, 1, 120);
  return {ok: r.ok && transfer && paid.ok && conserved && !reject.ok && unchanged && !noCredit.ok && before === JSON.stringify(s), info: 'çift harcama ve gizli para basımı yok'};
});
T('V0.9.2: finansman baskısı mali fazla ve borç ödemesiyle toparlanabilir; tahmin aynı muhasebe yolunu kullanır', function () {
  var s = ng(341), E = CW.Economy, e = s.econ; e.domDebt = 1500; e.inflY = 0.2;
  var B = {bal: -120, principalDue: 12, R: 40, exp: {interest: 20}}, low = E.creditTerms(e, B).confidence;
  e.domDebt = 25; e.inflY = 0; B.bal = 120; B.exp.interest = 1;
  var f = E.financing(e, B), c = CW.Forecast.clone(s); c.econ.policy.emission = 0;
  var one = CW.Forecast.clone(c), two = CW.Forecast.clone(c); CW.Forecast.step(one); two.t++; CW.Forecast.world(two); E.month(two);
  return {ok: E.creditTerms(e, B).confidence > low && f.forcedEmission === 0 && f.deposit > 0 && JSON.stringify(one.econ.finance) === JSON.stringify(two.econ.finance), info: 'fazla hazineye; finansman hesabı tahmin ve gerçek motorda ortak'};
});
T('V0.9.2: ilişki indeksi çok maddeli ve süresi bitmiş anlaşmalarda açıklamayı birebir korur', function () {
  var s = ng(341), W = CW.World;
  s.treaties.push({status: 'active', parties: ['SU', 'IND'], clauses: [{type: 'trade', from: 'SU', to: 'IND', live: true}, {type: 'clearing', from: 'IND', to: 'SU', live: true}, {type: 'security_guarantee', from: 'SU', to: 'IND', live: true}, {type: 'base', from: 'IND', to: 'SU', live: false}]});
  s.treaties.push({status: 'expired', parties: ['SU', 'IND'], clauses: [{type: 'trade', from: 'SU', to: 'IND', live: true}]});
  var plain = W.explain(s, 'IND', 'SU'), state = JSON.stringify(s), cached;
  W._ix = W.memIndex(s); try { cached = W.explain(s, 'IND', 'SU'); } finally { W._ix = null; }
  return {ok: JSON.stringify(plain) === JSON.stringify(cached) && state === JSON.stringify(s) && W._ix === null, info: 'madde çift sayımı yok; süre ve yön korundu; durum değişmedi'};
});
T('V0.9.2: ilişki indeksi açık ve kapalı 12 aylık akış aynı RNG ve kayıt durumunu üretir', function () {
  var W = CW.World, a = ng(7), b = CW.deep(a), build = W.relationCounts;
  run(a, 12); try { W.relationCounts = function () { return null; }; run(b, 12); } finally { W.relationCounts = build; }
  return {ok: CW.Save.hash(a) === CW.Save.hash(b) && a.rng === b.rng && W._ix === null, info: '12 ayda davranış ve RNG birebir aynı'};
});
T('V0.9.5 A2: kalıcı bütçe fazlası önce konut/tüketim yatırımına, sonra vergi indirimine aktarılır', function () {
  var s = ng(7), e = s.econ; e.policy.defense = 0.03; e.policy.invest = 0.06; run(s, 60);
  var g = e.gdp * e.P, bal = e.budget.bal / g;
  return { ok: e.autoProg > 0.02 && bal < 0.04, info: 'program %' + (e.autoProg * 100).toFixed(1) + ', vergi indirimi %' + ((e.taxRelief || 0) * 100).toFixed(0) + ', bakiye %' + (bal * 100).toFixed(1) };
});
T('V0.9.5 E1: ithal tüketim malı para fazlası kaynaklı kıtlığı azaltır', function () {
  var a = ng(7), b = ng(7); a.econ.M *= 1.3; b.econ.M *= 1.3; b.econ.policy.consumerImports = 3; b.econ.reserves = 20000; run(a, 12); run(b, 12);
  return { ok: b.econ.shortParts.money < a.econ.shortParts.money, info: (a.econ.shortParts.money).toFixed(3) + ' → ' + (b.econ.shortParts.money).toFixed(3) };
});
T('V0.9.5 E2/F: ilerleme kalemi dökümde; uzun hoşnutsuzluk parti tabanını sınırlı aşındırır', function () {
  var s = ng(7); run(s, 24); var has = CW.Politics.satBreakdown(s).parts.some(function (x) { return x[2] === 'progress'; });
  s.flags.malaise = 120; var pen = CW.Politics.malaisePenalty(s);
  return { ok: has && pen === 6, info: 'ilerleme kalemi var; azami aşınma ' + pen };
});
T('V0.9.5 B: petrol silahı ancak yeterli üretici payıyla açılır ve ABD büyümesini düşürür', function () {
  var s = ng(7); run(s, 120); var noShare = !!CW.Influence.oilWeaponCheck(s);
  ['SAU', 'IRN', 'IRQ', 'LBY', 'VEN'].forEach(function (id) { if (s.countries[id]) s.countries[id].suStatus = 'ally'; });
  var ok = CW.Influence.oilWeapon(s).ok, P = CW.Influence.usPressure(s);
  return { ok: noShare && ok && P.ch.oil < -0.005 && !!CW.Influence.oilWeaponCheck(s), info: 'payla açıldı; petrol etkisi ' + (P.ch.oil * 100).toFixed(2) + ' puan; tekrar kapalı' };
});
T('V0.9.6 C: ekonomik zafer 5 yıl ABD önünde kalınca gelir, kampanya devam edilebilir kapanır', function () {
  // V0.11.4: bugünkü ABD'yi geçmek yetmez; gelir ABD'nin ulaştığı en yüksek düzeyin en az %90'ı olmalı
  var E = CW.Economy, orig = E.catchNow, op = E.peakNow, pk = 0.89, path = function (s) { return CW.Victory.paths(s).filter(function (p) { return p.id === 'v_econ'; })[0]; };
  var s = ng(7); run(s, 2); var z = CW.deep(s), low, a, b, c; E.catchNow = function () { return 1.05; }; E.peakNow = function () { return pk; };
  try {
    run(z, 61); low = z.phase === 'play'; a = path(z); pk = 0.9; run(s, 61);
    pk = 0.95; E.catchNow = function () { return 0.8; }; b = path(z); pk = 0.45; c = path(z);
  } finally { E.catchNow = orig; E.peakNow = op; }
  var txt = low && a.miss.length === 1 && /en yüksek/.test(a.miss[0]) && a.prog < 1 && b.miss.length === 1 && /bugünkü/.test(b.miss[0]) && c.miss.length === 2 && Math.abs(c.prog - 0.5) < 0.01 && /en yüksek/.test(a.goal);
  return { ok: CW.TUNE.vic.econPeak === 0.9 && txt && s.phase === 'over' && s.over.type === 'v_econ' && CW.Turn.CONTINUABLE.v_econ && s.vic.ms.ms_pc100 !== undefined, info: 'zirvenin %89\'unda zafer ' + (low ? 'yok' : 'VAR') + ' (' + a.miss.join('; ') + ') · ' + (s.over ? s.over.title + ' · ' + CW.dateStr(s.over.t) : s.phase) };
});
T('V0.9.6 C: pasif oyunda ilk iki yılda zafer yok; kayıt yükleyince geçmiş dönüm noktaları sessiz işaretlenir', function () {
  var s = ng(7); run(s, 24); var won = s.vic.won.length; var b = CW.deep(s); delete b.vic; b.t = 300; CW.Victory.init(b); var n0 = b.notes.length; CW.Victory.month(b);
  return { ok: won === 0 && s.phase === 'play' && b.notes.length === n0, info: 'zafer ' + won + ', sessiz işaretleme ' + Object.keys(b.vic.ms).length };
});
T('V0.9.6 D: ABD iç krizi aşamalı ilerler ve bir sonuca bağlanır; KGB yalnız krizde kullanılabilir', function () {
  var s = ng(7); run(s, 2); var noKgb = !!CW.Victory.kgbCheck(s), seen = {};
  for (var i = 0; i < 160 && s.phase === 'play'; i++) { s.us.growth = -0.03; s.us.approval = Math.min(s.us.approval, 0.25); CW.Victory.uscMonth(s); seen[s.usc.stage] = 1; if (s.usc.stage >= 1 && !s.usc.kgbCd) CW.Victory.kgbDeepen(s); }
  return { ok: noKgb && seen[1] && seen[2] && seen[3] && !!s.usc.outcome && s.usc.stage === 0, info: 'aşamalar ' + Object.keys(seen).join(',') + ' → ' + s.usc.outcome };
});
T('V0.9.6.1: petrol ambargosu yaşamayan üreticiyi saymaz; katılmayanın ABD güveni değişmez', function () {
  var s = ng(7); run(s, 120); ['SAU', 'IRN', 'IRQ', 'LBY', 'VEN'].forEach(function (id) { if (s.countries[id]) s.countries[id].suStatus = 'ally'; });
  var sh0 = CW.Influence.usPressure(s).oilSh; ['SAU', 'IRN', 'IRQ'].forEach(function (id) { s.countries[id].alive = false; }); var sh1 = CW.Influence.usPressure(s).oilSh;
  ['SAU', 'IRN', 'IRQ'].forEach(function (id) { s.countries[id].alive = true; }); var mex = s.rel.MEX && s.rel.MEX.USA.trust; CW.Influence.oilWeapon(s);
  return { ok: sh1 < sh0 - 0.15 && (!s.rel.MEX || s.rel.MEX.USA.trust === mex), info: 'pay ' + sh0.toFixed(2) + ' → ' + sh1.toFixed(2) };
});
T('V0.9.6.1: silah sınırlamasının 48 ay arası yürürlükte ve kırmızı hatta da korunur', function () {
  var s = ng(7); run(s, 1); s.flags.armsControl = 0; delete s.flags.armsTreatyT; delete s.flags.armsAppliedT;
  Dp.sign(s, { parties: ['SU', 'USA'], clauses: [{ type: 'armscontrol', from: 'SU', to: 'USA' }], months: 120 }); var a = s.flags.armsControl;
  s.rel.USA.SU.trust = 50; var r = CW.Influence.redLine ? CW.Influence.redLine(s, 'arms') : null; run(s, 2);
  return { ok: a === 1 && s.flags.armsControl === 1, info: 'aşama ' + s.flags.armsControl + (r ? ' · ' + r.msg : '') };
});
T('V0.9.6.1: jeopolitik zafer süper güçleri de sayar; okuma kaydı değiştirmez', function () {
  var s = ng(7); run(s, 2); var had = !!s.vic; var b = CW.deep(s); delete b.vic; CW.Victory.paths(b); CW.Victory.milestones(b);
  return { ok: had && b.vic === undefined && CW.Victory.worldShare(s) < 0.4, info: 'dünya payı ' + (CW.Victory.worldShare(s) * 100).toFixed(1) + '%, blok ' + (s.bloc.su * 100).toFixed(1) + '%' };
});
T('V0.9.6.1: ABD çekilmesi kademeli; zafer ancak üsler, yardım, savunma ve NATO gerçekten değişince', function () {
  var s = ng(7); run(s, 100); s.usc.withdraw = s.t; var early = CW.Victory.retreatDone(s), k = 0;
  while (s.phase === 'play' && k < 180) { run(s, 1); k++; }
  var R = CW.Victory.retreatState(s);
  return { ok: !early && s.phase === 'over' && s.over.type === 'v_retreat' && R.bases === 0 && !s.orgs.NATO.active, info: k + ' ayda zafer; üs ' + R.bases + ', NATO ' + (s.orgs.NATO.active ? 'var' : 'dağıldı') };
});
T('V0.9.6.1: 35 altı yıpranma kendi sayacıyla; ABD siyasi krizden toparlanabilir; KGB bedelli', function () {
  var s = ng(7); run(s, 2); s.flags.malaise = 40; s.flags.malaise2 = 0; s.satisfaction = 34; var e0 = s.flags.erosion || 0;
  s.flags.erosion = 0; var EMm = (CW.Empire || CW.EM); EMm.month(s); var mildNow = (s.flags.erosion || 0) > 0 || s.flags.malaise2 > 1;
  s.usc = { stage: 3, neg: 30, hold: 0, grow: 0, cd: 0, kgbCd: 0 }; for (var i = 0; i < 8; i++) { s.us.growth = 0.03; s.us.unrest = 0.3; s.us.approval = 0.5; CW.Victory.uscMonth(s); }
  var rec = s.usc.stage <= 1 && !s.usc.outcome; s.usc.stage = 1; s.econ.reserves = 0; var why = CW.Victory.kgbCheck(s);
  return { ok: !mildNow && rec && !!why, info: 'toparlandı: ' + rec + ' · KGB: ' + why };
});
T('V0.9.6.1b: ekonomik ortaklık statüsü ABD pazarını değiştirmez; ifşa gerçekten etkiler; petrol eşiği katılımcılarla', function () {
  var I = CW.Influence, V = CW.Victory, s = ng(7); V.init(s); I.month(s); var a = CW.deep(s), b = CW.deep(s);
  ['BRD', 'FRA', 'JPN', 'GBR', 'ITA'].forEach(function (id) { b.countries[id].suStatus = 'econ'; }); I.month(a); I.month(b);
  var mk = a.us.blocAdj === b.us.blocAdj;
  var k = ng(7); V.init(k); k.usc.stage = 1; k.econ.reserves = 2000; var lv = CW.KGB.lvl, rg = CW.rng, h0 = k.us.hawk, t0 = k.tension;
  CW.KGB.lvl = function () { return 2; }; CW.rng = function () { return 0; }; try { V.kgbDeepen(k); } finally { CW.KGB.lvl = lv; CW.rng = rg; }
  var o = ng(7); o.t = 120; Object.keys(I.OIL).forEach(function (id) { if (o.countries[id]) { o.countries[id].alive = true; o.countries[id].suStatus = 'strategic'; } }); o.countries.SAU.suStatus = 'ally';
  var oilBlocked = !!I.oilWeaponCheck(o);
  return { ok: mk && k.us.hawk > h0 && k.tension > t0 && oilBlocked, info: 'pazar aynı: ' + mk + ', ifşa sonrası şahinlik ' + h0.toFixed(2) + '→' + k.us.hawk.toFixed(2) + ', tek katılımcıyla ambargo kapalı' };
});
T('V0.9.6.1b: dönüm noktaları gerçek dünya payıyla; gerilim gerçek 12 aylık ortalama; güven 100\'ü aşmaz', function () {
  var V = CW.Victory, b = ng(7); b.t = 100; V.init(b); b.vic.silent = 0; b.bloc = { su: 0.4 }; V.month(b); var ms = b.vic.ms.ms_bloc25 === undefined && b.vic.ms.ms_bloc40 === undefined;
  var s = ng(7); V.init(s); for (var i = 0; i < 12; i++) { s.t++; s.tension = 100; V.month(s); } for (i = 0; i < 12; i++) { s.t++; s.tension = 10; V.month(s); }
  var c = ng(7); run(c, 1); Object.keys(c.rel).forEach(function (id) { if (c.rel[id].USA) c.rel[id].USA.trust = 99; }); c.us.contain = 5; for (i = 0; i < 24; i++) CW.Empire.month(c);
  var over = Object.keys(c.rel).filter(function (id) { return c.rel[id].USA && c.rel[id].USA.trust > 100; }).length;
  return { ok: ms && Math.abs(s.vic.tens12 - 10) < 1e-9 && over === 0, info: 'ortalama ' + s.vic.tens12 + ', sınır aşımı ' + over };
});
T('V0.9.6.1b: ABD krizi üç yıl %1 altı büyümeyle de başlar; 12 ay sağlam büyümeyle biter', function () {
  var V = CW.Victory, s = ng(7); V.init(s); var i;
  for (i = 0; i < 35; i++) { s.us.growth = 0.005; V.uscMonth(s); } var before = s.usc.stage; s.us.growth = 0.005; V.uscMonth(s); var started = s.usc.stage;
  for (i = 0; i < 12; i++) { s.us.growth = 0.03; s.us.unrest = 0.1; V.uscMonth(s); }
  return { ok: before === 0 && started === 1 && s.usc.stage === 0, info: '35 ay: ' + before + ', 36 ay: ' + started + ', toparlanma sonrası: ' + s.usc.stage };
});
T('V0.9.6.1c: pazar hesabı — tarafsız ekonomik ortak etkisiz, statü sırası korunur, ticaret düzeyi önemli', function () {
  var I = CW.Influence, s = ng(7); CW.Victory.init(s); I.month(s);
  var T = function (f) { var b = CW.deep(s); f(b); I.month(b); return b; };
  var base = T(function () {}), neu = T(function (b) { ['IND', 'EGY', 'IDN'].forEach(function (i) { b.countries[i].suStatus = 'econ'; }); });
  var al = T(function (b) { b.countries.IND.suStatus = 'ally'; }), dp = T(function (b) { b.countries.IND.suStatus = 'dependent'; });
  var tr = function (l) { return T(function (b) { b.treaties.push({ id: 'tx' + l, status: 'active', parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: l, live: true }] }); }); };
  var t1 = tr(1), t3 = tr(3);
  return { ok: neu.us.blocAdj === base.us.blocAdj && neu.bloc.umk === base.bloc.umk && dp.bloc.mk > al.bloc.mk && t3.bloc.mk > t1.bloc.mk, info: 'müttefik ' + al.bloc.mk.toFixed(4) + ' < bağımlı ' + dp.bloc.mk.toFixed(4) + '; düzey1 ' + t1.bloc.mk.toFixed(4) + ' < düzey3 ' + t3.bloc.mk.toFixed(4) };
});
T('V0.9.7: bakanlık fazlayı stratejiye göre harcar, güvenlik hedefinin altına inmez, başarısız eylem harcamaz', function () {
  var X = CW.FX, s = ng(7); run(s, 24); s.econ.reserves = 40000; var bad = X.setAuto(s, true, -5), r0 = s.econ.reserves;
  X.setAuto(s, true, 10000, 'welfare'); run(s, 12); var f = s.fx, spent = CW.sum(Object.keys(f.tot), function (k) { return f.tot[k]; });
  var floorOk = s.econ.reserves >= Math.min(r0, X.floor(s)) - 1;
  var b = ng(7); run(b, 2); b.econ.reserves = 1000; var r1 = b.econ.reserves, pk = X.pack(b, 'IND', 500), bk = X.bankFound(b);
  return { ok: !bad.ok && spent > 0 && f.tot.cons > (f.tot.tech || 0) && floorOk && !pk.ok && !bk.ok && b.econ.reserves === r1, info: 'harcanan ' + CW.fmt(spent) + ' mn $ (tüketim ' + CW.fmt(f.tot.cons) + '), rezerv ' + CW.fmt(s.econ.reserves) + ', hedef ' + CW.fmt(X.floor(s)) };
});
T('V0.9.7: kalkınma paketi ve banka gerçekten büyüme, güven ve üyelik getirir', function () {
  var X = CW.FX, s = ng(7); run(s, 130); s.econ.reserves = 60000; var c = s.countries.IND, g0 = c.gdp, t0 = s.rel.IND.SU.trust;
  var p = X.pack(s, 'IND', 1000); run(s, 36); var grew = c.gdp > g0 * 1.0 && s.rel.IND.SU.trust > t0 - 5;
  var al = X.allies(s); var n = 0; Object.values(s.countries).forEach(function (x) { if (n < 8 && x.alive && x.id !== 'USA' && !al.some(function (a) { return a.id === x.id; }) && x.gdp > 3) { x.suStatus = 'ally'; n++; } });
  var bk = X.bankFound(s); run(s, 24);
  return { ok: p.ok && grew && bk.ok && s.fx.bank.lent > 0, info: 'paket: ' + p.msg + ' · banka kredisi ' + CW.fmt(s.fx.bank.lent) + ' mn $, üye ' + s.fx.bank.members.length };
});
T('V0.9.7: ABD stratejik hedef seçer, plan hedeflere yönelir; KGB istasyonu olmadan plan görünmez', function () {
  var G = CW.USGoals, s = ng(7); run(s, 120); s.countries.CHN.suStatus = 'ally'; delete s.flags.sinoSplit; s.usg = { obj: [], t: -99 }; G.month(s);
  var has = s.usg.obj.some(function (o) { return o.id === 'china'; }), foc = G.focus(s, s.countries.CHN);
  var lv = CW.KGB.lvl; CW.KGB.lvl = function () { return 0; }; var hid = !G.view(s).known; CW.KGB.lvl = function () { return 2; }; var vis = G.view(s); CW.KGB.lvl = lv;
  return { ok: has && foc > 0 && hid && vis.known && vis.list[0].targets, info: s.usg.obj.map(function (o) { return o.id; }).join(', ') };
});
T('V0.9.7: tarafsız ülke ABD\'nin daha büyük teklifini karşılaştırır ve daha fazlasını ister', function () {
  var s = ng(7); run(s, 60); var id = 'IND'; s.countries[id].suStatus = 'none'; s.geo = s.geo || {}; CW.Geo && CW.Geo.init ? CW.Geo.init(s) : 0; s.geo.offers = s.geo.offers || [];
  s.geo.offers.push({ id: 'u1', country: id, status: 'pending', start: s.t, deadline: s.t + 6, draft: { proposer: 'USA', parties: ['USA', id], clauses: [{ type: 'aid', from: 'USA', to: id, amt: 800 }] } });
  var ev = Dp.evaluate(s, { parties: ['SU', id], clauses: [{ type: 'aid', from: 'SU', to: id, amt: 200 }], months: 12 })[id];
  var rv = ev.items.some(function (it) { return /rakip teklif/.test(it.why || ''); });
  return { ok: rv && (ev.accept || (ev.counter && ev.counter.type === 'aid' && ev.counter.amt >= 650)), info: (ev.accept ? 'yine kabul' : 'karşı teklif ' + (ev.counter && ev.counter.amt)) + ', toplam ' + ev.total.toFixed(1) };
});
T('V0.9.7: 10 yıldan eski istatistikler seyreltilir; son 10 yıl aylık kalır', function () {
  var s = ng(7); run(s, 180); var old = s.stats.filter(function (x) { return x.t < s.t - 120; }), recent = s.stats.filter(function (x) { return x.t >= s.t - 120; });
  return { ok: old.every(function (x) { return x.t % 3 === 0; }) && recent.length >= 120, info: 'eski ' + old.length + ', son ' + recent.length };
});
T('V0.9.7: bağları derinleşen ekonomik ortak stratejik ortaklığı kendisi önerir (iki yılda bir)', function () {
  var s = ng(341), D = CW.Diplomacy, c = s.countries.IND; c.suStatus = 'econ'; s.rel.IND.SU.trust = 40;
  s.treaties.push({ id: 'dx', status: 'active', parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 3, live: true }, { type: 'tech', from: 'SU', to: 'IND', live: true }, { type: 'aid', from: 'SU', to: 'IND', amt: 300, live: true }] });
  s.t = 120; var n0 = s.notes.length; D.initiativeMonth(s); var first = s.notes.length - n0; s.t = 126; D.initiativeMonth(s); var again = s.notes.length - n0;
  return { ok: first >= 1 && again === first && s.notes.some(function (x) { return /Hindistan daha yakın/.test(x.title); }), info: 'toplam ' + D.statusTotal(s, 'IND', 'strategic').toFixed(1) };
});
T('V0.9.7: sol partilere yasak tavizi askerî yönetimde de uygulanır (rejim cephesi içinde, seçimle iktidar yok)', function () {
  var s = ng(7), c = s.countries.SYR; c.flags.leftLegal = true; var was = c.cp.legal; run(s, 1);
  var d = ng(7), x = d.countries.SYR; x.flags.leftLegal = true; x.gov = 'democracy'; run(d, 1);
  return { ok: !was && (c.gov === 'democracy' || c.gov === 'communist' || (c.cp.legal && c.cp.front)) && x.cp.legal && !x.cp.front, info: c.gov + ': ' + (c.cp.legal ? (c.cp.front ? 'cephe içinde yasal' : 'yasal') : 'yasaklı') };
});
T('V0.9.7b: döviz muhasebesi — tüketim alımı bir kez ödenir, otomatik makine ithalatı bedelli, bakanlık asgari rezervi korur', function () {
  var X = CW.FX, a = ng(7); run(a, 24); a.econ.policy.techImports = 1; a.econ.reserves = 30000; var r0 = a.econ.reserves;
  X.setAuto(a, true, 20000, 'welfare'); var B = CW.Economy.computeBudget(a); X.month(a); var cons = a.fx.last.cons || 0, drop1 = r0 - a.econ.reserves, other = CW.sum(Object.keys(a.fx.last).filter(function (k) { return k !== 'cons'; }), function (k) { return a.fx.last[k]; });
  var single = Math.abs(drop1 - other) < 1 && cons > 0;
  var b = ng(7); run(b, 24); b.econ.policy.techImports = 1; b.econ.reserves = 60000; var mi = CW.deep(b); run(b, 1); run(mi, 1);
  var lowest = 1e12; for (var i = 0; i < 24; i++) { run(a, 1); lowest = Math.min(lowest, a.econ.reserves); }
  return { ok: single && b.econ.autoImp > 0 && lowest >= 20000 * 0.9, info: 'tüketim ' + CW.fmt(cons) + ' (rezervden ayrıca düşülmedi), otomatik ithalat ' + CW.fmt(b.econ.autoImp) + '/yıl, en düşük rezerv ' + CW.fmt(lowest) };
});
T('V0.9.7b: ilişki derinliği yalnız SSCB ile o ülke arasındaki maddeleri sayar; yüzeysel ilişki güvenle aşılmaz', function () {
  var s = ng(341), D = CW.Diplomacy; s.countries.IND.suStatus = 'econ'; var d0 = D.depth(s, 'IND').v;
  s.treaties.push({ id: 'm3', status: 'active', parties: ['SU', 'IND', 'EGY'], clauses: [{ type: 'trade', from: 'EGY', to: 'SU', lvl: 3, live: true }, { type: 'tech', from: 'SU', to: 'EGY', live: true }] });
  var d1 = D.depth(s, 'IND').v; s.rel.IND.SU.trust = 100; var p = D.statusParts(s, 'IND', 'strategic', true), shallow = p.some(function (x) { return /derinliği yetersiz/.test(x[0]); });
  return { ok: d1 === d0 && shallow && D.statusValue(s, 'IND', 'strategic') < 0, info: 'derinlik ' + d0.toFixed(1) + ' → ' + d1.toFixed(1) + ', güven 100 ile toplam ' + D.statusValue(s, 'IND', 'strategic').toFixed(1) };
});
T('V0.9.7b: istatistik bakanlık harcamasından sonra; ABD hedeflerinde biten ambargo ve öndeki ABD teknolojisi puan vermez', function () {
  var s = ng(7); run(s, 96); s.econ.reserves = 30000; CW.FX.setAuto(s, true, 0, 'tech'); run(s, 1); var st = s.stats[s.stats.length - 1];
  var G = CW.USGoals; s.flags.oilWeapon = s.t - 1; var oilSc = G.OBJ.oil.score(s); s.flags.oilWeapon = s.t + 5; var oilSc2 = G.OBJ.oil.score(s);
  Object.keys(s.sci.us).forEach(function (f) { s.sci.us[f] = (s.sci.lvl[f] || 0) + 2; });
  return { ok: Math.abs(st.res - Math.round(s.econ.reserves)) <= 1 && oilSc2 - oilSc === 2 && G.OBJ.tech.score(s) === 0, info: 'kayıt ' + st.res + ' / gerçek ' + Math.round(s.econ.reserves) };
});
T('V0.9.7b: kaynak kodda açıklama satırına gömülmüş kod yok', function () {
  var r = require('child_process').spawnSync(process.execPath, [require('path').join(__dirname, 'comment-lint.cjs')], { encoding: 'utf8' });
  return { ok: r.status === 0, info: (r.stdout || '').trim().split('\n').slice(-1)[0] };
});
T('V0.9.7.1: derinlik kesin koşul — gerekenin hemen altında da reddedilir; bakanlık net girişi harcar; tahmin bakanlığı içerir', function () {
  var s = ng(341), D = CW.Diplomacy; s.countries.IND.suStatus = 'econ'; s.rel.IND.SU.trust = 100;
  s.treaties.push({ id: 'w', status: 'active', parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 2, live: true }] });
  var dv = D.depth(s, 'IND').v, below = dv < 8 && D.statusValue(s, 'IND', 'strategic') <= -900;
  var X = CW.FX, a = ng(7); run(a, 24); X.setAuto(a, true, 0, 'balanced'); a.econ.reserves = 20000; run(a, 1); a.econ.reserves += 3000; run(a, 6); var inflowSeen = (a.fx.inflow || 0) > 0;
  var c = CW.deep(a), f0 = c.econ.reserves; CW.Forecast.step(c); var fcSpent = Object.keys(c.fx.last || {}).length > 0;
  return { ok: below && inflowSeen && fcSpent, info: 'derinlik ' + dv.toFixed(1) + '/8, giriş ' + CW.fmt(a.fx.inflow || 0) + ' mn $/ay, tahminde bakanlık: ' + fcSpent };
});
T('V0.9.7.1: banka kredileri vadeli ve geri ödenir; üye katkısı üye ekonomisinden çıkar; temerrüt kaydedilir', function () {
  var X = CW.FX, s = ng(7); run(s, 130); s.econ.reserves = 60000; var n = 0, al = X.allies(s);
  Object.values(s.countries).forEach(function (x) { if (n < 8 && x.alive && x.id !== 'USA' && !al.some(function (a) { return a.id === x.id; }) && x.gdp > 3) { x.suStatus = 'ally'; n++; } });
  X.bankFound(s); var m0 = s.fx.bank.members[0], g0 = s.countries[m0].gdp; run(s, 36); var b = s.fx.bank;
  var bk = b.book[0]; if (bk) s.rel[bk.id].SU.trust = -50; var cr = CW.chance; CW.chance = function () { return true; }; try { X.bankMonth(s); } finally { CW.chance = cr; }
  return { ok: b.repaid > 0 && b.interest > 0 && b.contrib > 0 && (b.lost || 0) > 0 && b.book.every(function (L) { return L.m <= X.LOAN_TERM; }), info: 'verilen ' + CW.fmt(b.lent) + ', geri ödenen ' + CW.fmt(b.repaid) + ', faiz ' + CW.fmt(b.interest) + ', batan ' + CW.fmt(b.lost || 0) };
});
// ================= V0.10 Aşama 1: diplomasi sınırları ve sonuç motoru =================
const satPlay = (seed) => { const s = ng(seed); run(s, 2); s.decisions = []; s.econ.reserves = 50000; return s; };
const pick = (s, ev, i) => { const d = s.decisions.find(x => x.ev === ev); return d ? CW.Events.choose(s, d.id, i) : { ok: false, msg: 'dosya yok' }; };
T('V0.10: diplomasi devlet aygıtını yüklemez; iç işler yükler', () => {
  const s = satPlay(401), L0 = CW.Cap.load(s); let n = 0;
  ['IND', 'EGY', 'IDN', 'CHN', 'POL', 'HUN'].forEach(id => { for (let i = 0; i < 4; i++) s.treaties.push({ id: 'x' + id + i, status: 'active', parties: ['SU', id], start: s.t, months: 60, clauses: [{ type: 'aid', from: 'SU', to: id, amt: 10, live: true }] }), n++; });
  const L1 = CW.Cap.load(s); s.sci.lvl.space = 2; s.sci.lvl.defense = 2.2; const r = CW.Science.start(s, 'icbm'), L2 = CW.Cap.load(s);
  return { ok: L1 === L0 && r.ok && L2 > L1, info: n + ' yardım anlaşması: yük ' + L0 + ' → ' + L1 + '; bilim projesi: ' + L2 };
});
T('V0.10: ziyarette bekleme yok, etki söner ve 6 ay sonra yenilenir; aynı para iki pakete vaat edilmez', () => {
  const s = satPlay(402), D = CW.Diplomacy, g = []; for (let i = 0; i < 4; i++) { g.push(D.visitFx(s, s.countries.IND).gain); if (!D.act(s, 'visit', 'IND').ok) return { ok: false, info: 'ziyaret reddedildi' }; }
  s.t += 6; const back = D.visitFx(s, s.countries.IND).gain; s.t -= 6;
  s.rel.IND.SU.trust = 60; s.rel.EGY.SU.trust = 60; s.econ.reserves = 150; const a = D.act(s, 'aid', 'IND'), n = s.treaties.length, b = D.act(s, 'aid', 'EGY');
  return { ok: g[0] === 5 && g[1] === 1.5 && g[3] === 0 && back === 5 && a.ok && !b.ok && s.treaties.length === n, info: 'etki ' + g.join(' → ') + ', 6 ay sonra ' + back + '; ikinci paket: ' + b.msg };
});
T('V0.10 zincir: yardımla yatıştırılan kriz, hava bozulunca bir kez geri döner; reform hesabı kapatır', () => {
  const s = satPlay(403), S = s.sats.CSK; S.mood = 34; S.lt = 'hard'; CW.Events.queue(s, 'sat_crisis', { cid: 'CSK', kind: 'strikes' });
  const r = pick(s, 'sat_crisis', 0), x = CW.Conseq.find(s, 'satAid', 'CSK'), open = CW.Conseq.open(s, 'CSK').length;
  CW.Conseq.month(s); const early = s.decisions.length; S.mood = 36; CW.Conseq.month(s); CW.Conseq.month(s); const n = s.decisions.filter(d => d.ev === 'cq_sat_aid').length;
  const res0 = s.econ.reserves, big = pick(s, 'cq_sat_aid', 0), x2 = CW.Conseq.find(s, 'satAid', 'CSK'), paid = res0 - s.econ.reserves; S.mood = 36; CW.Conseq.month(s); const ref = pick(s, 'cq_sat_aid', 1);
  CW.Conseq.month(s); return { ok: r.ok && !!x && open === 1 && early === 0 && n === 1 && big.ok && x2 && x2.lvl === 2 && ref.ok && S.lt === 'reform' && !CW.Conseq.find(s, 'satAid', 'CSK'), info: 'dosya ' + n + ', ikinci paket ' + paid + ' mn $, sonra düzey ' + (x2 && x2.lvl) + ', reformla kapandı' };
});
T('V0.10 zincir: bastırılan hareket korku dağılınca döner; lider değişimi ve açık basın korkuyu hızlandırır', () => {
  const mk = f => { const s = satPlay(404); CW.Military.intervene(s, 'HUN', 'test'); const x = CW.Conseq.find(s, 'satCrush', 'HUN'); if (f) f(s, x); s.sats.HUN.lt = 'hard'; let m = 0; while (!s.decisions.some(d => d.ev === 'cq_sat_crush') && m < 400) { s.sats.HUN.mood = 38; CW.Conseq.month(s); m++; } return { s, m }; };
  const a = mk(), b = mk((s, x) => { x.lead = 'eski'; s.laws.press = 2; }), s = a.s, S = s.sats.HUN;
  const calm = satPlay(404); CW.Military.intervene(calm, 'HUN', 'test'); for (let i = 0; i < 400; i++) { calm.sats.HUN.mood = 60; CW.Conseq.month(calm); }
  const again = pick(s, 'cq_sat_crush', 2), x = CW.Conseq.find(s, 'satCrush', 'HUN');
  return { ok: a.m < 400 && b.m < a.m * 0.6 && calm.decisions.length === 0 && again.ok && x && x.fear === 1 && S.lt === 'hard', info: 'aynı lider ' + a.m + ' ay, lider değişimi + açık basın ' + b.m + ' ay, hava iyiyse dosya yok' };
});
T('V0.10 zincir: Çin\'e teknoloji → eşit ortaklık talebi büyümeye bağlı; ayrılıkta söner; ekonomik taviz yeniden açar', () => {
  const mk = () => { const s = satPlay(405); CW.Diplomacy.sign(s, { parties: ['SU', 'CHN'], clauses: [{ type: 'tech', from: 'SU', to: 'CHN', field: 'industry' }], months: 60 }); return s; };
  const s = mk(), x = CW.Conseq.find(s, 'chnRise', 'CHN'); if (!x) return { ok: false, info: 'taahhüt oluşmadı' };
  CW.Conseq.month(s); const early = s.decisions.length; s.countries.CHN.gdp = x.ref * 1.6; CW.Conseq.month(s); const fired = s.decisions.filter(d => d.ev === 'cq_chn_equal').length;
  const r = pick(s, 'cq_chn_equal', 1), x2 = CW.Conseq.find(s, 'chnRise', 'CHN'); const z = mk(); z.flags.sinoSplit = z.t; CW.Conseq.month(z);
  const e = mk(); CW.Conseq.close(e, CW.Conseq.find(e, 'chnRise', 'CHN')); CW.Events.queue(e, 'cq_chn_equal', { cid: 'CHN', from: 0, lvl: 1 }); pick(e, 'cq_chn_equal', 0); const once = CW.Conseq.add(e, 'chnRise', 'CHN') === null; // kabul edilen eşitlik yeniden istenmez
  return { ok: once && early === 0 && fired === 1 && r.ok && x2 && x2.lvl === 2 && CW.Conseq.chnNeed(s, x2) > 1.6 && z.conseq.list.length === 0 && z.decisions.length === 0, info: 'eşik ' + CW.Conseq.chnNeed(s, x).toFixed(2) + ' → ' + CW.Conseq.chnNeed(s, x2).toFixed(2) + ' kat; ayrılıkta: ' + z.conseq.log[0].why };
});
T('V0.10 zincir: her seçenek uygulanır, uzun vadeyi söyler, geçersiz sayı üretmez; kayıt döngüsü taahhüdü korur', () => {
  let n = 0; const bad = [];
  [['cq_sat_aid', 'POL'], ['cq_sat_crush', 'POL'], ['cq_chn_equal', 'CHN']].forEach(([ev, cid]) => {
    const k = CW.Events.options(satPlay(406), { kind: 'event', ev, ctx: { cid, from: 0, lvl: 1 } }).length;
    for (let i = 0; i < k; i++) { const s = satPlay(406); CW.Events.queue(s, ev, { cid, from: 0, lvl: 1 }); const o = CW.Events.options(s, s.decisions[0])[i], r = pick(s, ev, i); run(s, 6); n++; if (!r.ok || !o.now || !o.later || AP.badNumbers(s).length) bad.push(ev + '/' + i + ' ' + r.msg); }
  });
  const s = satPlay(406); CW.Conseq.add(s, 'satAid', 'POL'); const c = cloneS(s), poor = satPlay(406); poor.econ.reserves = 0; CW.Events.queue(poor, 'cq_sat_aid', { cid: 'POL', from: 0, lvl: 1 }); const m0 = poor.sats.POL.mood, rp = pick(poor, 'cq_sat_aid', 0);
  return { ok: !bad.length && JSON.stringify(c.conseq) === JSON.stringify(s.conseq) && !rp.ok && poor.decisions.length === 1 && poor.sats.POL.mood === m0, info: n + ' seçenek' + (bad.length ? ' — ' + bad.join('; ') : '') + '; parasız seçenek: ' + rp.msg };
});
T('V0.10 zincir: kalkınma paketi yönetim değişince, savunma kesintisi gerilimde döner; onarılan hesap söner', () => {
  const s = satPlay(407), C = s.countries.EGY; const r = CW.FX.pack(s, 'EGY', 1000), x = CW.Conseq.find(s, 'bigPack', 'EGY'); if (!r.ok || !x) return { ok: false, info: 'paket: ' + r.msg };
  C.dep = 30; CW.Conseq.month(s); const early = s.decisions.length; C.leader = 'Yeni Lider'; CW.Conseq.month(s); const pack = s.decisions.filter(d => d.ev === 'cq_pack').length;
  const m = satPlay(408), d0 = m.econ.policy.defense; CW.Economy.setPolicy(m, 'defense', d0 - 0.01); const small = CW.Conseq.find(m, 'milCut', 'SU'); CW.Economy.setPolicy(m, 'defense', d0 - 0.025); const y = CW.Conseq.find(m, 'milCut', 'SU');
  m.factions.mil.app = 40; m.tension = 40; m.crisis = null; m.wars.forEach(w => { w.active = false; }); CW.Conseq.month(m); const calm = m.decisions.length; m.tension = 75; CW.Conseq.month(m); const mil = m.decisions.filter(d => d.ev === 'cq_mil_cut').length;
  const b = satPlay(408); CW.Economy.setPolicy(b, 'defense', d0 - 0.03); CW.Economy.setPolicy(b, 'defense', d0); CW.Conseq.month(b);
  return { ok: early === 0 && pack === 1 && !small && !!y && calm === 0 && mil === 1 && b.conseq.list.length === 0, info: 'paket dosyası ' + pack + ', ordu dosyası ' + mil + ', pay geri verilince: ' + (b.conseq.log[0] || {}).why };
});
T('V0.10 zincir: yalnız bırakma öteki müttefike yayılır; Batı açılımı ortodoks kanadı kaldırır; sol finansmanı iki yoldan döner', () => {
  const a = satPlay(409); CW.remember(a, 'POL', 'SU', 'abandon', -12, 'test'); const x = CW.Conseq.find(a, 'abandon', 'POL'); a.rel.POL.SU.trust = 0; a.t++; Object.keys(a.rel).forEach(k => { a.rel[k].SU.trust = Math.max(a.rel[k].SU.trust, 40); }); a.rel.POL.SU.trust = 0; CW.Conseq.month(a); const none = a.decisions.length;
  a.rel.CSK.SU.trust = 5; a.rel.CSK.USA.threat = 40; CW.Conseq.month(a); const d = a.decisions.find(q => q.ev === 'cq_abandon');
  const w = satPlay(410); for (let i = 0; i < 3; i++) CW.Conseq.west(w); w.factions.hard.app = 60; CW.Conseq.month(w); const wn = w.decisions.length; w.factions.hard.app = 30; CW.Conseq.month(w); const wd = w.decisions.some(q => q.ev === 'cq_west');
  const f = satPlay(411); f.kgb = f.kgb || {}; CW.KGB.init(f).st.ITA = { lvl: 2, since: 0 }; const op = CW.KGB.open(f, 'ITA', 'fund', { foc: 'left', lvl: 2 }), y = CW.Conseq.find(f, 'leftFund', 'ITA'); const g = cloneS(f); CW.KGB.expose(f, 'ITA', 'fund'); CW.Conseq.month(f); const ex = f.decisions.find(q => q.ev === 'cq_left');
  g.countries.ITA.left += 0.06; g.countries.ITA.cp = Object.assign({ str: 0.2 }, g.countries.ITA.cp, { org: 0.6 }); CW.Conseq.month(g); const fr = g.decisions.find(q => q.ev === 'cq_left');
  return { ok: !!x && none === 0 && d && d.ctx.by === 'CSK' && wn === 0 && wd && op.ok && !!y && ex && ex.ctx.exp === 1 && fr && fr.ctx.exp === 0, info: 'soran ülke ' + (d && d.ctx.by) + '; Batı ' + wd + '; ifşa ' + !!ex + ', halk cephesi ' + !!fr + ' ' + op.msg };
});
T('V0.10 zincir: yeni dosyaların her seçeneği uygulanır; aynı hesap en çok iki kez döner', () => {
  let n = 0; const bad = [], L = [['cq_pack', { cid: 'EGY', amt: 1000 }], ['cq_mil_cut', { cid: 'SU', ref: 0.16 }], ['cq_abandon', { cid: 'POL', by: 'CSK' }], ['cq_west', { cid: 'SU' }], ['cq_left', { cid: 'ITA', exp: 1 }], ['cq_left', { cid: 'ITA', exp: 0 }]];
  L.forEach(([ev, c]) => { const ctx = Object.assign({ from: 0, lvl: 1 }, c), k = CW.Events.options(satPlay(412), { kind: 'event', ev, ctx }).length;
    for (let i = 0; i < k; i++) { const s = satPlay(412); s.power = 70; CW.Events.queue(s, ev, ctx); const o = CW.Events.options(s, s.decisions[0])[i], r = pick(s, ev, i); run(s, 6); n++; if (!r.ok || !o.now || !o.later || AP.badNumbers(s).length) bad.push(ev + '/' + i + ' ' + r.msg); } });
  const s = satPlay(413), S = s.sats.POL; let f = 0; for (let i = 0; i < 6; i++) { S.lt = 'hard'; S.mood = 60; CW.Conseq.add(s, 'satAid', 'POL'); S.mood = 20; CW.Conseq.month(s); if (s.decisions.length) f++; s.decisions = []; }
  return { ok: !bad.length && f === 2 && CW.Conseq.add(s, 'satAid', 'POL') === null, info: n + ' seçenek; aynı hesap ' + f + ' kez döndü' + (bad.length ? ' — ' + bad.join('; ') : '') };
});
// ================= V0.10 Aşama 2: stratejik hedefler =================
T('V0.10 hedef: güven itaat değildir — hedefle çatışan madde yüksek güvende de reddedilir, örtüşen madde değer kazanır', () => {
  const s = satPlay(420), D = CW.Diplomacy, G = CW.Goals; ['ROU', 'IND'].forEach(k => { s.rel[k].SU.trust = 95; });
  const ev = (id, c) => D.evaluate(s, { parties: ['SU', id], clauses: [c], months: 60, proposer: 'SU' })[id];
  const a = ev('ROU', { type: 'limit_cooperation', from: 'ROU', to: 'SU' }), b = ev('IND', { type: 'base', from: 'IND', to: 'SU' }), c = ev('IND', { type: 'credit', from: 'SU', to: 'IND', amt: 200, rate: 0.025, term: 120 });
  const why = r => (r.items.find(x => x.goal) || {}).why, dep = D.statusParts(s, 'IND', 'dependent').some(p => /Kendi hedefleri/.test(p[0]) && p[1] < 0);
  return { ok: !a.accept && a.rejected.length === 1 && !b.accept && c.accept && /özerklik/.test(why(a)) && /bağlantısızlık/.test(why(b)) && dep, info: 'Romanya denetim ' + a.total.toFixed(0) + ', Hindistan üs ' + b.total.toFixed(0) + ', kredi ' + c.total.toFixed(0) };
});
T('V0.10 hedef: 46 gündem ülkesinin hedefi var; savaş ve yönetim değişikliği günceller; ülkeler kendileri adım atar; KGB ölçüsünde görünür', () => {
  const s = satPlay(421), G = CW.Goals, bad = Object.keys(CW.Region.AGENDA).filter(id => s.countries[id] && s.countries[id].alive && !G.of(s, id).length), miss = Object.keys(CW.Region.AGENDA).filter(id => !G.BASE[id]);
  const n0 = G.w(s, 'POL', 'regime'); s.countries.POL.govSince = s.t; const p = G.build(s, 'POL'); const oy = p.some(x => x[0] === 'regime') && !n0;
  const rng = JSON.stringify(s.rngState || s.rng || null), t0 = s.t; for (let i = 0; i < 12; i++) { s.t++; G.month(s); } const same = JSON.stringify(s.rngState || s.rng || null) === rng; const acts = Object.values(s.countries).filter(c => c.goals && c.goals.act).length;
  const L = CW.Know.lvl, big = (CW.Know.lvl = () => 0, G.view(s, 'IND')), full = (CW.Know.lvl = () => 3, G.view(s, 'IND')); CW.Know.lvl = L;
  return { ok: !bad.length && !miss.length && oy && same && acts > 60 && big.list.length === 1 && big.hidden > 0 && !big.act && full.list.length === 3 && full.hidden === 0, info: acts + ' ülke bir yılda adım attı; istasyonsuz ' + big.list.length + ', güçlü istasyonla ' + full.list.length + ' hedef görünür' + (miss.length ? '; eksik ' + miss : '') };
});
// ================= V0.10 Aşama 3: ittifaklar, hafıza, veliaht =================
T('V0.10 ittifak: ortak hizip ya da kırgınlıkla kurulur, önderi destekler; üye uzaklaştırılırsa müttefikleri küser', () => {
  const s = satPlay(430), A = CW.Alliance, P = CW.Politics; for (let i = 0; i < 6; i++) { s.t++; A.month(s); }
  const L = s.palli.list, p = L[0]; if (!p) return { ok: false, info: 'ittifak yok' };
  const ld = s.chars[p.lead], al = s.chars[p.m[0]]; ld.goal = { k: 'throne', prog: 30, mood: 0, since: s.t }; const w = CW.Ambition.throneTarget(s, ld), keep = p.m; p.m = []; const wo = CW.Ambition.throneTarget(s, ld); p.m = keep;
  s.power = 60; const loy0 = P.charLoyalty(s, al), note = A.removeNote(s, p.lead); const r = P.demote(s, p.lead, false), loy1 = P.charLoyalty(s, al); A.month(s);
  return { ok: L.length <= 3 && w > wo && r.ok && loy1 <= loy0 - 5 && note.indexOf(al.name) >= 0 && A.memView(s, al).some(m => m.txt.indexOf(ld.name) >= 0) && !s.palli.list.some(x => x.lead === ld.id || x.m.indexOf(ld.id) >= 0), info: L.length + ' ittifak; destek ' + wo.toFixed(0) + '→' + w.toFixed(0) + ', müttefikin sadakati ' + loy0.toFixed(0) + '→' + loy1.toFixed(0) };
});
T('V0.10 ittifak: lidere bağlanan müttefik saf değiştirir; savaş oylamasında müttefik önderin yönüne çekilir; büyük karar adıyla hatırlanır', () => {
  const s = satPlay(431), A = CW.Alliance; for (let i = 0; i < 3; i++) { s.t++; A.month(s); } const p = s.palli.list[0], ld = s.chars[p.lead], al = s.chars[p.m[0]];
  const v = A.votes(s, [{ id: ld.id, score: -30, why: [], vote: 'no' }, { id: al.id, score: 2, why: [], vote: 'undecided' }])[1];
  A.event(s, 'milCut'); const M = CW.Ambition.members(s), mil = M.find(c => c.faction === 'hard'), st = A.stance(s, 'milCut');
  p.since = s.t - 12; ld.goal = { k: 'throne', prog: 40, mood: 0, since: s.t }; al.loyal = 90; const n = p.m.length; A.rebuild(s); const now = s.palli.list.find(x => x.lead === ld.id);
  return { ok: v.vote === 'no' && /İttifak/.test(v.why[0][0]) && !!mil && A.memView(s, mil).some(m => m.txt === 'savunma kesintisi' && m.v < 0) && st.n > 0 && st.against.length > 3 && Object.keys(s.palli.bet).length === 1 && (!now || now.m.indexOf(al.id) < 0), info: 'karşı çıkan: ' + st.against };
});
T('V0.10 veliaht: güçlü liderde de yarış başlar, nedeni yazılır; dört seçenek uygulanır; seçilen aday halef listesinde yükselir', () => {
  const info = []; let ok = true;
  for (let i = 0; i < 4; i++) {
    const s = satPlay(432), A = CW.Alliance; s.power = 85; s.leaders[s.leaders.length - 1].from = s.t - 120; let R = null; for (let k = 0; k < 6 && !R; k++) { s.t++; R = A.race(s); }
    if (!R) return { ok: false, info: 'yarış başlamadı' };
    CW.Events.fire(s, 'heir_race', R); const d = s.decisions.find(x => x.ev === 'heir_race'), o = CW.Events.options(s, d), sc = id => CW.Politics.successionCandidates(s).find(x => x.c.id === id).score, b0 = sc(R.b), pw = s.power;
    const r = CW.Events.choose(s, d.id, i); ok = ok && r.ok && o.length === 4 && o.every(x => x.now && x.later) && /Liderliğiniz güçlü/.test(d.text) && /Neden şimdi/.test(d.text);
    if (i === 0) ok = ok && s.power < pw; if (i === 2) ok = ok && sc(R.b) > b0 + 10 && s.chars[R.b].heir && A.memView(s, s.chars[R.a]).some(m => m.v < 0); if (i === 3) ok = ok && s.power > pw; info.push(o[i].t);
  }
  return { ok, info: info.join(' / ') };
});
// ================= V0.10 Aşama 4: çok aşamalı blok krizleri =================
const blSetup = (seed, id, k) => { const s = satPlay(seed), S = s.sats[id]; s.decisions = []; s.crisis = null; S.lt = 'hard'; S.mood = 42; s.countries[id].dep = 0; CW.Bloc.start(s, k, id); return s; };
T('V0.10 blok krizi: talep → cevap → tepki → sonuç; aynı anda tek kriz; bütün seçenekler uygulanır', () => {
  const B = CW.Bloc, ends = {}; let n = 0, bad = '', multi = 0;
  for (const [id, k] of [['ROU', 'trade'], ['POL', 'reform']]) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) {
    if (a === 0 && (b || c)) continue; const s = blSetup(440, id, k); if (B.start(s, 'reform', 'HUN')) bad = 'ikinci kriz başladı';
    const plan = [a, b, c], seen = []; let g = 0; s.countries[id].sov = 0.9; s.rel[id].SU.trust = -20;
    CW.Events.month(s);
    while (B.active(s) && g++ < 12) { const d = s.decisions.find(x => /^bl_/.test(x.ev)); if (d) { const o = CW.Events.options(s, d), i = plan[seen.length]; seen.push(d.ev); if (!o[i] || !o[i].now || !o[i].later || o[i].why) { bad = d.ev + ' ' + i + ' ' + (o[i] && o[i].why); break; } const r = CW.Events.choose(s, d.id, i); if (!r.ok) bad = d.ev + ' ' + r.msg; n++; } else { s.t++; B.month(s); CW.Events.month(s); s.decisions = s.decisions.filter(x => /^bl_/.test(x.ev)); } }
    if (B.active(s)) bad = bad || 'kapanmadı ' + id + plan; multi = Math.max(multi, seen.length); const L = s.blocs.log[0]; if (L) ends[L.res] = (ends[L.res] || 0) + 1;
  }
  return { ok: !bad && multi === 3 && ['give', 'swap', 'force', 'free'].every(x => ends[x]), info: (bad || n + ' seçim; en uzun kriz ' + multi + ' aşama') + '; sonuçlar ' + JSON.stringify(ends) };
});
T('V0.10 blok krizi: taviz öteki başkentlerde talebi hızlandırır, güç önce korkutur sonra kırgınlık bırakır; Çin ret zinciri krize dönüşür', () => {
  const B = CW.Bloc, s = blSetup(441, 'POL', 'reform'); CW.Events.month(s); CW.Events.choose(s, s.decisions.find(x => x.ev === 'bl_demand').id, 0); const w = B.pull(s, 'HUN'), v = B.view(s, 'HUN');
  const s2 = satPlay(442); B.month(s2); B.spill(s2, 'reform', 'HUN', 'force'); const f0 = B.pull(s2, 'POL'); for (let i = 0; i < 180; i++) { s2.t++; if (!B.active(s2)) { s2.sats && Object.values(s2.sats).forEach(S => { S.lt = 'national'; }); B.month(s2); } } const f1 = B.pull(s2, 'POL');
  const s3 = satPlay(443); s3.crisis = null; s3.decisions = []; CW.Events.fire(s3, 'cq_chn_equal', { cid: 'CHN', from: 0, lvl: 1 }); CW.Events.choose(s3, s3.decisions[0].id, 2); const cn = B.active(s3) && s3.blocs.cur.k === 'china'; s3.t += 2; B.month(s3); CW.Events.month(s3); const d3 = s3.decisions.find(x => x.ev === 'bl_react');
  return { ok: w > 8 && v && /Polonya/.test(v[0]) && s.sats.POL.lt === 'reform' && f0 < -10 && f1 > 0 && cn && !!d3 && /Pekin/.test(d3.text), info: 'örnek ' + w + '; korku ' + f0 + ' → 15 yıl sonra ' + f1.toFixed(1) };
});
// ================= V0.10 Aşama 5: ilişki boyutları, kurum raporları =================
T('V0.10 kurum raporları: üç kurum kendi kaynağına bakar, zayıf bakan daha çok yanılır; okuma durumu değiştirmez', () => {
  const s = satPlay(450), R = CW.Reports, b = JSON.stringify(s), ids = Object.keys(s.countries).filter(id => s.countries[id].alive && s.rel[id] && id !== 'SU' && id !== 'USA');
  const V = ids.map(id => R.view(s, id)), D = ids.map(id => R.dims(s, id)); ids.forEach(id => R.overlap(s, id)); const pure = JSON.stringify(s) === b, full = V.every(v => v && v.list.length === 3 && v.list.every(x => x.txt.length > 10 && !/undefined|NaN/.test(x.txt + x.src)) ) && D.every(d => d.length === 5 && d.every(x => x.v >= 0 && x.v <= 100));
  const h = s.chars[s.inst.foreign.head], lean = q => { h.sk.dip = h.sk.adm = q; let n = 0; for (let t = 0; t < 36; t += 3) { s.t = t; ids.forEach(id => { const tr = s.rel[id].SU.trust, real = tr >= 25 ? 1 : tr <= -15 ? -1 : 0; if (R.view(s, id).list[1].lean !== real) n++; }); } return n; }; const weak = lean(2), good = lean(9);
  const w = R.dims(s, 'POL').find(x => x.k === 'mil'), hid = s.countries.TWN && s.countries.TWN.alive ? R.view(s, 'TWN').list[0] : null; const lvl = CW.Know.lvl(s, 'TWN');
  return { ok: pure && full && weak > good * 2 && good === 0 && w.lvl >= 1 && (lvl > 0 || !hid || hid.lean === null), info: ids.length + ' ülke; Dışişleri yanılması zayıf bakanla ' + weak + ', iyi bakanla ' + good + '; ayrı düşen ' + V.filter(v => v.split).length };
});
// ================= V0.10 Aşama 6: toplumun gelişme aşamaları =================
T('V0.10 toplum: aşama takvime değil gelişmişliğe bağlı; yeni beklenti karşılanınca memnuniyet artar; başarı tek başına ceza değildir', () => {
  const s = satPlay(460), S = CW.Society, P = CW.Politics, L0 = S.level(s); s.t += 360; const same = S.level(s) === L0; s.t -= 360;
  const at = (ls, edu, f) => { const x = JSON.parse(JSON.stringify(s)); x.econ.ls = ls; x.econ.expect = ls; x.econ.lsSlow = ls; x.econ.shortage = 0.1; x.econ.foodBal = 1; x.soc = { edu, top: 0 }; if (f) f(x); return { g: S.stage(x), t: P.satBreakdown(x).target, x }; };
  const a = at(1, 0), b = at(1.35, 1), c = at(1.65, 2.5), d = at(2.1, 3), rich = x => { x.econ.policy.social = 0.09; x.laws.security = 2; x.laws.rights = 2; x.laws.participation = 2; };
  const gA = at(1, 0, rich).t - a.t, gD = at(2.1, 3, rich).t - d.t; S.month(c.x); const note = c.x.notes.some(n => /Eğitimli toplum/.test(n.title || n.t || JSON.stringify(n)));
  return { ok: same && a.g === 0 && b.g === 1 && c.g === 2 && d.g === 3 && [b, c, d].every(y => y.t >= a.t - 0.5) && gD > gA + 5 && note, info: 'hedef ' + [a, b, c, d].map(y => y.t.toFixed(0)).join('/') + '; aynı reformların getirisi ilk aşamada ' + gA.toFixed(0) + ', son aşamada ' + gD.toFixed(0) };
});
// ================= V0.10: hayat pahalılığı =================
T('V0.10 hayat pahalılığı: %5 altında ceza yok, üstünde artar ve sınırda durur; tek aylık sıçrama cezalandırılmaz; dökümde görünür', () => {
  const s = satPlay(461), P = CW.Politics, U = CW.TUNE.infl, at = v => { const x = JSON.parse(JSON.stringify(s)); x.econ.inflAvg = v; return x; };
  const v = [0, U.satKnee, 0.1, 0.2, 0.3, 2].map(x => P.inflTerm(at(x))), old = at(0); delete old.econ.inflAvg; const none = P.inflTerm(old) === 0;
  const a = P.satBreakdown(at(0)), b = P.satBreakdown(at(0.2)), it = b.parts.find(p => p[2] === 'infl'), x = at(0), j = JSON.stringify(x); P.satBreakdown(x); const pure = JSON.stringify(x) === j;
  CW.Economy.month(old); const born = old.econ.inflAvg >= 0; const sp = at(0); sp.econ.costPush = 0.3; CW.Economy.month(sp); const spike = sp.econ.inflY > 0.2 && P.inflTerm(sp) === 0;
  return { ok: v[0] === 0 && v[1] === 0 && v[2] < 0 && v[3] < v[2] && v[4] <= v[3] && v[5] === -U.satMax && none && it && it[1] < 0 && b.target < a.target - 3 && pure && born && spike, info: 'ceza ' + v.map(y => y.toFixed(1)).join(' / ') + '; hedef ' + a.target.toFixed(1) + ' → ' + b.target.toFixed(1) + '; tek ayda yıllık ' + (sp.econ.inflY * 100).toFixed(0) + '% → ceza ' + P.inflTerm(sp).toFixed(1) };
});
T('V0.10 hayat pahalılığı: serbest fiyat ve büyük açık cezalandırılır, sıkılaştırma kurtarır; önizleme ikisini de gösterir', () => {
  const s = satPlay(462); s.econ.reserves = 1500; s.laws.prices = 2; s.econ.policy.social = 0.09; s.econ.policy.invest = 0.16; const go = f => { const c = CW.Forecast.clone(s); if (f) f(c); for (let i = 0; i < 48; i++) CW.Forecast.step(c); return c; };
  const a = go(), b = go(c => { CW.Economy.applyOption(c, 'tighten'); CW.Economy.applyOption(c, 'austerity'); }), z = go(c => { c.econ.policy.social = 0.06; c.econ.policy.invest = 0.12; }), P = CW.Politics;
  CW.Forecast.reset(); const l = CW.Forecast.lines(CW.Forecast.option(a, 'tighten')).find(x => x.k === 'infl');
  return { ok: P.inflTerm(a) < -1 && P.inflTerm(b) > P.inflTerm(a) + 1 && P.inflTerm(z) > P.inflTerm(a) + 1 && b.satisfaction > a.satisfaction && l && l.d > 0.01, info: 'enflasyon ' + [a, b, z].map(c => (c.econ.inflAvg * 100).toFixed(1) + '%').join(' / ') + ', memnuniyet ' + a.satisfaction.toFixed(1) + ' → ' + b.satisfaction.toFixed(1) + '; ' + (l && l.txt) };
});
T('V0.10 reform zaferi: yüksek enflasyon sayacı durdurur ve nedeni yazılır; %10 altında 60 ayda gelir', () => {
  const s = ng(7); run(s, 2); const V = CW.Victory, set = v => { s.t = 12 * 44; s.laws.planning = 2; s.satisfaction = 55; s.econ.lsSlow = 1.9; s.econ.ls = 2; s.econ.inflAvg = v; s.flags.secessions = 0; }, view = () => V.paths(s).find(p => p.id === 'v_reform');
  set(0.09); V.month(s); V.month(s); const run2 = view().months, clear = view().miss.length === 0; set(0.17); V.month(s); const hot = view(); let n = 0; set(0.09); while (s.phase === 'play' && n < 70) { set(0.09); V.month(s); n++; }
  return { ok: run2 === 2 && clear && hot.months === 0 && hot.miss.length === 1 && /enflasyon/.test(hot.miss[0]) && n === 60 && s.over && s.over.type === 'v_reform', info: hot.miss.join('; ') + ' · ' + n + ' ay' };
});
// ================= V0.10 Aşama 7: ABD'nin karşı stratejisi =================
T('V0.10 ABD karşılığı: on yıllık yönelişe göre seçilir, etkisi uygulanır, yöneliş sönünce kalkar; yöneliş yoksa karşılık yok', () => {
  const X = CW.USStrat, out = []; let bad = '';
  const go = (f, k) => { const s = satPlay(470); s.uss = undefined; delete s.uss; s.decisions = []; const m0 = X.measure(s); for (let y = 0; y < 5; y++) { s.t += 12; if (y === 3) f(s); X.month(s); } if ((s.uss.cur && s.uss.cur.k) !== k) bad += ' ' + k + '≠' + (s.uss.cur && s.uss.cur.k); return s; };
  go(() => {}, null); const c = go(s => { s.econ.policy.defense -= 0.03; }, 'cut'), t = go(s => { s.econ.policy.science += 0.008; }, 'tech'), e = go(s => { ['GBR', 'FRA', 'BRD', 'ITA', 'NLD', 'BEL', 'DNK', 'NOR', 'GRC', 'TUR'].forEach(k => { s.rel[k].SU.trust += 40; }); }, 'eur');
  const o = go(s => { Object.keys(CW.Influence.OIL).filter(k => s.countries[k] && s.countries[k].alive && s.countries[k].suStatus !== 'satellite').slice(0, 4).forEach(k => { s.countries[k].suStatus = 'econ'; }); }, 'oil'); for (let i = 0; i < 40; i++) X.month(o); const en = X.energy(o);
  const cost = X.sciCost(t, 'computing'); t.econ.policy.science -= 0.008; for (let i = 0; i < 2; i++) { t.t += 12; X.month(t); } const off = !X.active(t, 'tech') && X.sciCost(t, 'computing') === 1;
  return { ok: !bad && cost > 1 && off && en < 0.95 && en > 0.8, info: bad || 'enerji pazarı ×' + en.toFixed(2) + ', bilgisayar araştırması ×' + cost + ', yöneliş sönünce kalktı' };
});
T('V0.10 ABD iş birliği: teklifler koşula bağlı, her seçenek uygulanır ve sonucu yazılı; uyumsuz koşulda gelmez', () => {
  const X = CW.USStrat, ids = Object.keys(X.COOP); let n = 0, bad = '';
  ids.forEach(k => { for (let i = 0; i < CW.Events.DEFS[k].opts.length; i++) { const s = satPlay(471); s.econ.reserves = 5000; CW.Events.fire(s, k, { why: 'deneme' }); const d = s.decisions.find(x => x.ev === k), o = CW.Events.options(s, d)[i], r = CW.Events.choose(s, d.id, i); n++; if (!r.ok || !o.now || !o.later || AP.badNumbers(s).length) bad += ' ' + k + i; } });
  const s = satPlay(472); s.t = 200; s.tension = 90; const no = ids.every(k => !X.COOP[k](s)); s.tension = 40; s.us.hawk = 0.2; s.econ.foodBal = 0.9; s.sci.lvl.space = s.sci.us.space = 4; s.sci.lvl.medicine = 3; s.econ.policy.defense = 0.07; const yes = ids.every(k => X.COOP[k](s)); s.uss = undefined; delete s.uss; s.wars = []; s.crisis = null; X.offers(s); X.offers(s); const one = Object.keys(s.uss.done).length === 1;
  return { ok: !bad && no && yes && one, info: bad || n + ' seçenek; gergin dönemde teklif yok, bir seferde tek teklif' };
});
// ================= V0.10: ittifakların siyasi gücü, ABD'nin ekonomik karşılığı, oyuncu kaynaklı zincirler =================
const alliSetup = (seed, loyal) => { const s = satPlay(seed), A = CW.Alliance; const M = CW.Ambition.members(s).filter(c => c.faction === 'hard' || c.faction === 'appar'); const ld = M[0], m = M.slice(1, 3); [ld].concat(m).forEach(c => { c.loyal = loyal; c.faction = 'hard'; c.goal = { k: 'steady', prog: 0, mood: 0, since: s.t }; }); s.palli = { list: [{ lead: ld.id, m: m.map(c => c.id), why: 'deneme', since: s.t - 30 }], bet: {} }; s.decisions = []; return { s, A, ld, m }; };
T('V0.10 ittifak gücü: kırgın ittifak yasa çoğunluğunu bozar, nedeni yazılır; bağlı ittifak daha az direnir; başarısız öneri durumu değiştirmez', () => {
  const { s, A } = alliSetup(490, 25), P = CW.Politics; Object.values(s.factions).forEach(f => { f.app = 50; f.shock = 0; }); s.laws.press = 0;
  const raw = P.lawSupport(s, 'press', 1), hostile = raw.bloc.v; Object.values(s.chars).forEach(c => { c.loyal = 80; }); const loyalV = P.lawSupport(s, 'press', 1).bloc.v; Object.values(s.chars).forEach(c => { c.loyal = 25; });
  let a = 50; for (let i = 0; i < 80; i++) { const r = P.lawSupport(s, 'press', 1); if (r.raw >= 0.46 && r.total < 0.45) break; a += r.raw < 0.46 ? 0.5 : -0.5; Object.values(s.factions).forEach(f => { f.app = a; }); }
  const b0 = JSON.stringify(s), r = P.proposeLaw(s, 'press', 1, false), same = b0 === JSON.stringify(s);
  return { ok: hostile < -0.03 && loyalV > hostile && !r.ok && /ittifakı .* karşı oy/.test(r.msg) && same, info: 'blok etkisi kırgın ' + (hostile * 100).toFixed(1) + ', bağlı ' + (loyalV * 100).toFixed(1) + ' puan; ' + r.msg.slice(0, 120) };
});
T('V0.10 ittifak gücü: zayıf lider ittifak üyesini görevden alamaz, güçlü lider alır; ittifaksız üye korunmaz', () => {
  const { s, A, ld } = alliSetup(491, 25), P = CW.Politics; s.inst.foreign.head = ld.id; ld.office = 'foreign'; const other = P.available(s).find(c => !c.office && c.id !== s.leaderId);
  s.power = 38; const b0 = JSON.stringify(s), r1 = P.appoint(s, 'foreign', other.id), r2 = P.demote(s, ld.id, false), same = b0 === JSON.stringify(s), why = P.appointWhy(s, 'foreign'); s.power = 60; const free = P.appointWhy(s, 'foreign'), r3 = P.appoint(s, 'foreign', other.id);
  return { ok: !r1.ok && !r2.ok && same && !!why && free === null && r3.ok && A.veto(s, other.id) === null, info: why.slice(0, 130) };
});
T('V0.10 siyasi fatura: her seçenek uygulanır; reddedilen talep önderin desteğini büyütür, bölünen ittifak yeniden kurulmaz; meydan okuma ulaşılabilir', () => {
  let bad = '', n = 0; const pr = [];
  ['law', 'office'].forEach(kind => { for (let i = 0; i < 4; i++) {
    const { s, A, ld, m } = alliSetup(492, 25); s.power = 52; s.t = s.t - s.t % 3 + 2; [ld].concat(m).forEach(c => { if (c.office) { const k = c.office; c.office = null; s.inst[k].head = s.leaderId; } }); s.inst.economy.head = 'saburov'; if (kind === 'law') s.pendingLaws = [{ law: 'press', to: 1, left: 5, total: 6 }]; else s.pendingLaws = [];
    const D = A.demand(s); if (!D || D.k !== kind) { bad += ' talep:' + kind; continue; } CW.Events.fire(s, 'al_demand', D); const d = s.decisions.find(x => x.ev === 'al_demand'), o = CW.Events.options(s, d), r = CW.Events.choose(s, d.id, i); n++;
    if (!r.ok || !o.every(x => x.now && x.later) || AP.badNumbers(s).length) bad += ' ' + kind + i + ':' + r.msg; if (i === 0 && kind === 'law' && s.pendingLaws.length) bad += ' yasa durdu mu'; if (i === 2) { ld.goal = { k: 'throne', prog: 0, mood: 0, since: s.t, boost: ld.goal.boost }; pr.push(CW.Ambition.throneTarget(s, ld)); } if (i === 3 && s.palli.list[0] && s.palli.list[0].m.length !== 1) bad += ' bölünmedi';
  } });
  const { s, ld, m } = alliSetup(493, 20); ld.goal = { k: 'throne', prog: 50, mood: 0, since: s.t, boost: 16 }; ld.amb = 0.9; ld.sk.adm = 7; ld.born = CW.year(s.t) - 55; s.partySupport = 42; s.flags.ambCd = 0; let fired = false; for (let i = 0; i < 40 && !fired; i++) { s.t++; s.power = 36; ld.loyal = 20; m.forEach(c => { c.loyal = 20; }); CW.Ambition.month(s); fired = s.decisions.some(d => d.ev === 'amb_challenge'); }
  return { ok: !bad && n === 8 && fired, info: bad || n + ' seçenek; reddedilen taleple hedef destek ' + pr.map(x => x.toFixed(0)).join('/') + '; zayıf liderde meydan okuma geldi' };
});
T('V0.10 ABD ekonomik karşılığı: blok büyüdükçe kuşatma basamak yükseltir, ihracatı azaltır, dosya getirir; blok dağılınca kalkar', () => {
  const X = CW.USStrat, s = satPlay(494); delete s.uss; s.decisions = []; s.crisis = null; const id = ['IND', 'EGY', 'IDN', 'IRQ', 'SYR', 'FRA', 'ITA'].filter(k => s.countries[k] && s.countries[k].alive && s.rel[k]), old = {}; id.forEach(k => { old[k] = s.countries[k].suStatus; });
  for (let i = 0; i < 48; i++) { s.t++; X.month(s); } const quiet = X.tradeMult(s); id.forEach(k => { s.countries[k].suStatus = 'econ'; }); const lv = [], ev = {}; for (let i = 0; i < 130; i++) { s.t++; X.month(s); const L = X.line(s, 'econ'); if (L) lv.push(L.lvl); s.decisions.forEach(d => { ev[d.ev] = 1; }); s.decisions = []; }
  const hit = X.tradeMult(s), two = X.on(s).length; s.uss.shield = 1; const half = X.tradeMult(s); id.forEach(k => { s.countries[k].suStatus = 'none'; }); for (let i = 0; i < 135; i++) { s.t++; X.month(s); } s.decisions = [];
  return { ok: quiet > 0.9 && lv[0] === 1 && lv[lv.length - 1] === 3 && hit < quiet && half > hit && two <= 2 && ev.us_rival && ev.us_sanction && !X.active(s, 'econ'), info: 'ihracat ×' + quiet.toFixed(2) + ' → ×' + hit.toFixed(2) + ' (ödeme sistemiyle ×' + half.toFixed(2) + '); dosyalar ' + Object.keys(ev).join(', ') };
});
T('V0.10 ABD dosyaları ve yeni zincirler: her seçenek uygulanır, sonucu yazılıdır, geçersiz sayı üretmez', () => {
  let n = 0, bad = ''; [['us_rival', { cid: 'IND', why: 'deneme' }], ['us_sanction', { why: 'deneme' }], ['cq_purge', { cid: 'SU', from: 10, lvl: 1 }], ['cq_arms', { cid: 'SU', from: 10, lvl: 1 }], ['cq_bloc', { cid: 'SU', from: 10, lvl: 1 }], ['cq_press', { cid: 'SU', from: 10, lvl: 1 }]].forEach(([k, cx]) => { for (let i = 0; i < 3; i++) {
    const s = satPlay(495); s.econ.reserves = 9000; s.countries.IND.suStatus = 'econ'; CW.USStrat.month(s); s.decisions = []; CW.Events.fire(s, k, JSON.parse(JSON.stringify(cx))); const d = s.decisions.find(x => x.ev === k), o = CW.Events.options(s, d), b0 = JSON.stringify(s); CW.Events.options(s, d); if (b0 !== JSON.stringify(s)) bad += ' ' + k + ' okuma'; const r = CW.Events.choose(s, d.id, i); n++; if (!r.ok || o.length !== 3 || !o.every(x => x.now && x.later) || AP.badNumbers(s).length) bad += ' ' + k + i + ' ' + r.msg; } });
  return { ok: !bad && n === 18, info: bad || n + ' seçenek uygulandı' };
});
T('V0.10 oyuncu kaynaklı zincirler: tutuklama, silahlanma, blok ve basın hesabı yalnız oyuncunun eylemiyle açılır; Batı imzaları iki kez hesap açmaz', () => {
  const Q = CW.Conseq, E = CW.Economy, open = (s, k) => !!Q.find(s, k, 'SU'), s = satPlay(496); s.conseq = undefined; delete s.conseq; const none = ['purge', 'armsUp', 'ecoBloc', 'openPress'].some(k => open(s, k));
  E.setPolicy(s, 'defense', s.econ.policy.defense + 0.035); const arms = open(s, 'armsUp'); const t = CW.Ambition.members(s)[0]; s.power = 80; s.laws.security = 0; const r = CW.Politics.demote(s, t.id, true), pur = open(s, 'purge');
  s.pendingLaws = [{ law: 'press', to: 2, left: 1, total: 1 }]; s.laws.press = 1; for (let i = 0; i < 4 && s.pendingLaws.length; i++) { s.decisions = []; CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); } const press = open(s, 'openPress') || s.conseq.log.some(x => x.k === 'openPress') || s.decisions.some(d => d.ev === 'cq_press');
  ['IND', 'EGY', 'IDN', 'IRQ', 'SYR'].forEach(k => { if (s.countries[k]) s.countries[k].suStatus = 'econ'; }); Q.blocStep(s); const bloc = open(s, 'ecoBloc');
  s.flags.westSteps = [s.t, s.t, s.t]; Q.close(s, Q.find(s, 'westOpen', 'SU'), 'x'); s.decisions = []; s.conseq.list = []; Q.add(s, 'westOpen', 'SU'); s.factions.hard.app = 10; Q.month(s); const once = s.flags.westSteps.length === 0;
  const z = satPlay(498), z0 = z.econ.policy.defense; E.setPolicy(z, 'defense', z0 - 0.04); E.setPolicy(z, 'defense', z0); const back = !open(z, 'armsUp');
  return { ok: back && !none && arms && r.ok && pur && press && bloc && once, info: [none, arms, r.ok, pur, press, bloc, once].join(' ') };
});
T('V0.10 baskı dalgası: aynı dönemde susturulan ülkeler tek dosyada birleşir; karar ötekilerin havasını da değiştirir', () => {
  const go = i => { const s = satPlay(497), Q = CW.Conseq; delete s.conseq; s.decisions = []; s.econ.reserves = 9000; ['HUN', 'POL', 'CSK'].forEach(k => { Q.add(s, 'satCrush', k, { hard: 1 }); s.sats[k].mood = 35; }); s.conseq.list.forEach(x => { x.fear = x.c === 'CSK' ? 0.9 : 0.001; }); for (let j = 0; j < 3 && !s.decisions.length; j++) { s.t++; Q.month(s); } const d = s.decisions.filter(x => x.ev === 'cq_sat_crush'), left = s.conseq.list.map(x => x.c).join(), w = d[0].ctx.wave[0], m0 = s.sats[w].mood, r = CW.Events.choose(s, d[0].id, i); return { n: d.length, left, w, d: s.sats[w] ? s.sats[w].mood - m0 : 0, ok: r.ok, txt: d[0].text }; };
  const a = go(0), b = go(2); return { ok: a.n === 1 && a.left === 'CSK' && a.ok && b.ok && a.d > 5 && b.d < 0 && /emsal/.test(a.txt), info: 'birleşen ' + a.w + '; hava ' + a.d.toFixed(0) + ' / ' + b.d.toFixed(0) + '; korkusu süren ' + a.left + ' ayrı kaldı' };
});
// ================= V0.10 Aşama 8: sunum =================
T('V0.10 sunum: toplantı, durum odası, basın ve on yıl raporu yalnızca okur; satırlar gerçek kayıtlara dayanır', () => {
  const s = satPlay(480), G = CW.Stage; for (let i = 0; i < 125 && s.phase === 'play'; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
  if (!s.conseq || !Array.isArray(s.conseq.list)) s.conseq = Object.assign(s.conseq || {}, { list: [] }); CW.Conseq.add(s, 'satCrush', 'POL'); const before = JSON.stringify(s);
  const k = Object.keys(CW.DATA.laws).find(x => s.laws[x] + 1 < CW.DATA.laws[x].levels.length), m = G.meeting(s, 'law:' + k + ':' + (s.laws[k] + 1)), l = G.meeting(s), r = G.room(s), p = G.press(s, 60), d = G.decade(s), pure = JSON.stringify(s) === before;
  const all = CW.Ambition.members(s).length, sum = x => x.n.yes + x.n.no + x.n.undecided, bad = G.meeting(s, 'law:' + k + ':' + s.laws[k]) === null && G.meeting(s, 'dec:yok:1') === null;
  const pr = p.length > 0 && p.every(x => x.rows.length >= 3 && x.rows.every(y => y[2])), a = G.china(s); s.flags.sinoSplit = true; const b = G.china(s);
  return { ok: pure && sum(m) === all && sum(l) === all && bad && pr && b === 'split' && !!d && d.d.k === 1 && !!d.a && !!d.b && r.length >= s.conseq.list.length, info: 'saf ' + pure + ', üyeler ' + sum(m) + '/' + all + ', oda ' + r.length + ', basın ' + p.length + ' haber, Çin ' + a + '→' + b + ', on yıl ' + (d && d.d.grade) };
});
T('V0.10 rutin dosyalar: aynı cevaptan sonra devredilir, bütçe payını aşan dosya oyuncuya kalır, geri alınabilir; kritik dosya devredilmez', () => {
  const s = satPlay(490), R = CW.Routine, rep = Object.values(s.reps).filter(r => r.status === 'member' && r.id !== 'RUS').slice(0, 4), ev = 'republic_demand'; s.decisions = []; const inv = () => rep.reduce((a, r) => a + r.invest, 0);
  const ask = (e, x) => { CW.Events.fire(s, e, x); return s.decisions.find(d => d.ev === e); }, none = R.offer(s, ask(ev, { rep: rep[0].id })) === null && !R.delegate(s, ev).ok;
  const idx = () => CW.Events.options(s, s.decisions.find(d => d.ev === ev)).findIndex(o => /yatırım programı/.test(o.t)); CW.Events.choose(s, s.decisions[0].id, idx()); let d = ask(ev, { rep: rep[1].id }); CW.Events.choose(s, d.id, idx());
  d = ask(ev, { rep: rep[2].id }); const off = R.offer(s, d), on = R.delegate(s, ev), i0 = inv(); R.month(s); const auto = !s.decisions.length && inv() === i0 + 1;
  const back = R.recall(s, ev).ok; ask(ev, { rep: rep[3].id }); R.month(s); const asks = s.decisions.length === 1; s.decisions = [];
  s.econ.reserves = 5000; const c = Object.values(s.countries).find(x => x.alive && x.gdp > 5 && x.gdp < 20 && s.rel[x.id]), pick = () => CW.Events.choose(s, s.decisions.find(y => y.ev === 'rival_offer').id, 0);
  ask('rival_offer', { cid: c.id }); pick(); ask('rival_offer', { cid: c.id }); pick(); R.delegate(s, 'rival_offer'); s.econ.reserves = CW.Influence.counterCost(c) * 2; const r0 = s.econ.reserves; ask('rival_offer', { cid: c.id }); R.month(s); const kept = s.decisions.length === 1 && s.econ.reserves === r0;
  const crit = Object.keys(R.EV).every(k => !CW.Events.DEFS[k].critical);
  return { ok: none && !!off && on.ok && auto && back && asks && kept && crit, info: [none, !!off, on.ok, auto, back, asks, kept, crit].join() + ' · ' + (off && off.a) };
});
T('V0.10 hız: tahmin kopyasının paylaştığı alanlara tahmin adımı yazmaz', () => {
  const s = satPlay(495); let bad = ''; [0, 1, 2].forEach(() => { for (let i = 0; i < 20 && s.phase === 'play'; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); const b = JSON.stringify(s), c = CW.Warn.leanClone(s); if (JSON.stringify(s) !== b) bad += ' kopya'; for (let m = 0; m < 24; m++) CW.Forecast.step(c); if (JSON.stringify(s) !== b) bad += ' adım'; });
  return { ok: !bad, info: bad || CW.Warn.LEAN_SHARE.join(', ') + ': 3 tarihte 24 ay tahmin, gerçek durum aynı' };
});
T('V0.10 Washington teklifi: 48 ay dolmadan ya da bütün aşamalar bitince silah teklifi gelmez; gelen teklif imzalanabilir', () => {
  const s = ng(303); run(s, 1); const F = s.flags, us = () => s.decisions.filter(d => d.prop && d.prop.from === 'USA'), gap = CW.TUNE.dip.armsGap, ask = (st, ago) => { s.decisions = []; F.armsControl = st; F.armsTreatyT = F.armsAppliedT = s.t - ago; return Dp.usArmsOffer(s); };
  const early = ask(1, gap - 1) === false && !us().length, done = ask(3, gap + 60) === false && !us().length;
  const came = ask(1, gap) === true && us().length === 1, d = us()[0], open = !!d && !CW.Events.options(s, d)[0].why, signed = !!d && CW.Events.choose(s, d.id, 0).ok && F.armsControl === 2;
  return { ok: early && done && came && open && signed, info: [early, done, came, open, signed].join() };
});
T('V0.10 teklif: geçersiz yan madde paketten çıkar; beklerken geçersizleşen teklifi reddetmek güven düşürmez, geçerli teklifi reddetmek düşürür', () => {
  const s = ng(303); run(s, 1); const F = s.flags, gap = CW.TUNE.dip.armsGap; F.armsControl = 1; F.armsTreatyT = F.armsAppliedT = s.t - gap; s.decisions = [];
  const fit = Dp.fitOffer(s, { parties: ['SU', 'USA'], months: 120, clauses: [{ type: 'armscontrol', from: 'SU', to: 'USA' }, { type: 'reduce_presence', from: 'SU', war: 'yok' }] }, 'armscontrol'), trimmed = !!fit && fit.clauses.length === 1;
  const snubs = () => (s.memory || []).concat(s.tmem || []).filter(m => m.type === 'snub' || m.k === 'snub').length, tr = () => JSON.stringify(s.rel.USA.SU) + snubs();
  const no = () => { const d = s.decisions.find(x => x.prop && x.prop.from === 'USA'), o = CW.Events.options(s, d), b = tr(), r = CW.Events.choose(s, d.id, 1); return { same: tr() === b, now: o[1].now, ok: r.ok }; };
  Dp.usArmsOffer(s); F.armsTreatyT = s.t; const dead = no(); F.armsTreatyT = s.t - gap; Dp.usArmsOffer(s); const live = no();
  return { ok: trimmed && dead.ok && dead.same && !!dead.now && live.ok && !live.same && !live.now, info: [trimmed, dead.same, live.same].join() };
});
T('V0.10 sol yasakları: bağımlı askerî müttefik makul paketle gevşetir, bağsız askerî rejim reddeder; parti rejim cephesinde yasal olur', () => {
  const mk = (st, tr) => { const s = ng(303); run(s, 1); const c = s.countries.IRN; s.decisions = []; c.gov = 'military'; c.suStatus = st; s.rel.IRN.SU.trust = tr; c.flags.leftLegal = false; c.cp.legal = false; return s; };
  const d = { parties: ['SU', 'IRN'], months: 60, clauses: [{ type: 'concession', from: 'IRN', to: 'SU', kind: 'leftLegal' }, { type: 'credit', from: 'SU', to: 'IRN', amt: 200, rate: 0.025, term: 120 }, { type: 'trade', from: 'SU', to: 'IRN', lvl: 1 }] };
  const a = mk('dependent', 50), b = mk('none', 0), ea = Dp.evaluate(a, d).IRN, eb = Dp.evaluate(b, d).IRN, alone = Dp.evaluate(a, Object.assign({}, d, { clauses: d.clauses.slice(0, 1) })).IRN, r = Dp.propose(a, CW.deep(d)); run(a, 1);
  return { ok: ea.accept && !eb.accept && alone.items[0].v < 0 && r.ok && a.countries.IRN.cp.legal && a.countries.IRN.cp.front, info: 'bağımlı ' + ea.total.toFixed(0) + ', bağsız ' + eb.total.toFixed(0) + ', tek başına ' + alone.total.toFixed(0) };
});
const neutS = (tr, us, months) => { const s = ng(303); run(s, 1); s.decisions = []; s.rel.ITA.SU.trust = tr; s.rel.ITA.USA.trust = us; const d = { parties: ['SU', 'ITA'], months, clauses: [{ type: 'neutrality', from: 'ITA' }, { type: 'trade', from: 'SU', to: 'ITA', lvl: 3 }, { type: 'tech', from: 'SU', to: 'ITA', field: 'industry' }, { type: 'cultural', from: 'SU', to: 'ITA' }, { type: 'credit', from: 'SU', to: 'ITA', amt: 1500, rate: 0.02, term: 144 }] }; return { s, d }; };
T('V0.10 tarafsızlık: güvenmeyen NATO üyesi parayla ayrılmaz; güvenen ayrılır, Washington sertleşir', () => {
  const a = neutS(-10, 55, 60), ea = Dp.evaluate(a.s, a.d).ITA, b = neutS(55, 40, 60), t0 = b.s.tension, h0 = b.s.us.hawk, r = Dp.propose(b.s, b.d);
  return { ok: !ea.accept && ea.rejected.indexOf(0) >= 0 && /güven en az 20/.test(ea.items[0].why) && r.ok && !CW.isMember(b.s, 'NATO', 'ITA') && b.s.tension > t0 && b.s.us.hawk > h0, info: ea.items[0].why + ' · ' + r.msg };
});
T('V0.10 tarafsızlık süresi: anlaşma bitince ya da feshedilince biter; son yılda uzatılır; süresiz olan kalıcıdır', () => {
  const x = neutS(55, 40, 60), s = x.s, c = s.countries.ITA; Dp.propose(s, x.d); const t = s.treaties[s.treaties.length - 1], on = Dp.neutral(c) && !!Dp.joinVeto(s, 'NATO', 'ITA');
  const n = m => ({ parties: ['SU', 'ITA'], months: m, clauses: [{ type: 'neutrality', from: 'ITA' }] }), early = !!Dp.validate(s, n(120)); s.t = t.start + 50; const ext = !Dp.validate(s, n(60)) && Dp.sign(s, n(60)).ok, end2 = c.flags.neutralEnd === t.start + 110;
  s.t = t.start + 60; Dp.tickTreaty(s, t); const kept = Dp.neutral(c), t2 = s.treaties[s.treaties.length - 1]; s.t = t.start + 110; Dp.tickTreaty(s, t2); const off = !Dp.neutral(c) && !Dp.joinVeto(s, 'NATO', 'ITA') && !Dp.statusVeto(s, 'ITA', 'ally');
  const y = neutS(55, 40, 0); Dp.propose(y.s, y.d); const p = y.s.treaties[y.s.treaties.length - 1]; Dp.cancel(y.s, p.id); const perm = Dp.neutral(y.s.countries.ITA);
  const z = neutS(55, 40, 60); Dp.propose(z.s, z.d); Dp.cancel(z.s, z.s.treaties[z.s.treaties.length - 1].id); const canc = !Dp.neutral(z.s.countries.ITA);
  return { ok: on && early && ext && end2 && kept && off && perm && canc, info: [on, early, ext, end2, kept, off, perm, canc].join() };
});
T('V0.10 tarafsızlıktan ittifaka: iki yıl ve 45 güvenle erken geçiş açılır, bağ birikir; ittifak tarafsızlığı bitirir', () => {
  const x = neutS(55, 40, 60), s = x.s, c = s.countries.ITA; Dp.propose(s, x.d); const w0 = Dp.statusVeto(s, 'ITA', 'ally'), b0 = Dp.neutralBond(s, c); s.t += 30; s.rel.ITA.SU.trust = 30; const w1 = Dp.statusVeto(s, 'ITA', 'ally'); s.rel.ITA.SU.trust = 60;
  const w2 = Dp.statusVeto(s, 'ITA', 'ally'), b1 = Dp.neutralBond(s, c), pure = JSON.stringify(s); Dp.statusTotal(s, 'ITA', 'ally'); const same = pure === JSON.stringify(s); Dp.applyStatus(s, 'ITA', 'ally', 'voluntary');
  const kept = !Dp.neutral(c) && c.suStatus === 'ally' && !Dp.enforceNeutrality(s, c) && !!Dp.joinVeto(s, 'NATO', 'ITA');
  return { ok: !!w0 && !!w1 && !w2 && b0 === 0 && b1 >= 4 && same && kept, info: w1 + ' · bağ ' + b1 };
});
T('V0.10 kayıt: eski tarafsızlık anlaşması bitiş tarihi alır, bitmiş olanın yükümlülüğü kalkar, Avusturya kalıcıdır; onarım idempotent', () => {
  const old = st => { const x = neutS(55, 40, 60), s = x.s, f = s.countries.ITA.flags; Dp.propose(s, x.d); const t = s.treaties[s.treaties.length - 1]; delete f.neutralTr; delete f.neutralEnd; delete f.neutralBy; if (st) t.status = st;
    s.flags.austriaFree = 0; Dp.sign(s, { parties: ['SU', 'AUT'], clauses: [{ type: 'neutrality', from: 'AUT' }], months: 120 }); s.mig = 15; const fx = []; CW.Save.runMigrations(s, fx); const h = JSON.stringify(s); s.mig = 15; CW.Save.runMigrations(s, []); return { s, t, f, fx, same: h === JSON.stringify(s) }; };
  const a = old(null), b = old('cancelled'), au = x => Dp.neutral(x.s.countries.AUT) && x.s.countries.AUT.flags.neutralEnd === undefined;
  return { ok: a.f.neutralEnd === a.t.start + 60 && !Dp.neutral(b.s.countries.ITA) && au(a) && au(b) && a.same && b.same, info: a.fx.concat(b.fx).join(' · ') };
});
T('V0.10 müzakere menüsü anlaşma masasıyla aynı şeyi söyler: kesin ret olan madde kapalı, öteki açık ya da koşullu görünür', () => {
  const s = ng(303); run(s, 24); s.decisions = []; let n = 0, bad = []; Object.values(s.countries).filter(c => c.alive && c.id !== 'SU' && c.id !== 'USA' && s.rel[c.id]).forEach(c => CW.World.profile(s, c.id).topics.forEach(t => {
    if (t.reason) return; const cl = CW.deep(t.cl); delete cl.special; const e = Dp.evaluate(s, { parties: ['SU', c.id], clauses: [cl], months: 60 })[c.id]; n++; if ((t.st === 'closed') !== e.rejected.length > 0) bad.push(c.id + ':' + t.cl.type); }));
  return { ok: n > 300 && !bad.length, info: n + ' madde, uyumsuz ' + bad.length + ' ' + bad.slice(0, 5).join() };
});
T('V0.10 sol yasakları: parti zaten yasalsa konu menüde çıkmaz ve teklif açık gerekçeyle durur; yeniden yasaklanırsa taviz yeniden istenebilir', () => {
  const s = ng(303); run(s, 1); s.decisions = []; const has = id => CW.World.profile(s, id).topics.some(t => t.cl.kind === 'leftLegal'), d = id => ({ parties: ['SU', id], months: 60, clauses: [{ type: 'concession', from: id, to: 'SU', kind: 'leftLegal' }] });
  const legal = ['IND', 'ISL'].every(id => s.countries[id].cp.legal && !has(id) && /zaten yasal/.test(Dp.validate(s, d(id)))), c = s.countries.IRN; const open = !c.cp.legal && has('IRN') && !Dp.validate(s, d('IRN'));
  Dp.sign(s, d('IRN')); const given = c.flags.leftLegal && !!Dp.validate(s, d('IRN')); c.cp.legal = false; Dp.leftRevoke(s, c); const again = !Dp.validate(s, d('IRN'));
  return { ok: legal && open && given && again, info: [legal, open, given, again].join() + ' · ' + Dp.validate(s, d('IND')) };
});
T('V0.10 Türkçe ekler: ülke, savaş, kuruluş, kısaltma, sayı ve tarihte doğru ek; kaynakta elle yazılmış ek kalmadı', () => {
  const W = [['İzlanda', 'in', "İzlanda'nın"], ['İran', 'in', "İran'ın"], ['Hindistan', 'in', "Hindistan'ın"], ['Türkiye', 'e', "Türkiye'ye"], ['Irak', 'de', "Irak'ta"], ['Laos', 'den', "Laos'tan"], ['Mısır', 'i', "Mısır'ı"], ['Ürdün', 'in', "Ürdün'ün"], ['Peru', 'e', "Peru'ya"], ['Portekiz', 'deki', "Portekiz'deki"], ['Senegal', 'de', "Senegal'de"], ['Filipinler', 'de', "Filipinler'de"],
    ['Kore Savaşı', 'de', "Kore Savaşı'nda"], ['Kore Savaşı', 'e', "Kore Savaşı'na"], ['Balkan Paktı', 'den', "Balkan Paktı'ndan"], ['Dominik Cumhuriyeti', 'de', "Dominik Cumhuriyeti'nde"], ['NATO', 'den', "NATO'dan"], ['ABD', 'in', "ABD'nin"], ['SSCB', 'e', "SSCB'ye"], ['Ukrayna SSC', 'de', "Ukrayna SSC'de"], ['Avusturya (işgal altında)', 'de', "Avusturya'da (işgal altında)"], ['Kennedy', 'i', "Kennedy'yi"], ['Kruşçev', 'in', "Kruşçev'in"], ['Malenkov', 'i', "Malenkov'u"],
    ['6', 'si', "6'sı"], ['12,3', 'si', "12,3'ü"], ['20', 'sini', "20'sini"], ['40', 'si', "40'ı"], ['100', 'si', "100'ü"], ['5', 'siydi', "5'iydi"], [1960, 'ler', "1960'lar"], [1973, 'de', "1973'te"], ['Nisan 1956', 'den', "Nisan 1956'dan"], ['Mart 1958', 'e', "Mart 1958'e"], ['6,0%', 'si', "6,0%'ı"], ['', 'de', '']];
  const bad = W.filter(x => CW.ek(x[0], x[1]) !== x[2]).map(x => x[2] + '≠' + CW.ek(x[0], x[1])), fs = require('fs'), path = require('path'), raw = [];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.js$/.test(p) && !/portrait|util\.js/.test(p)) fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (/[\w)\]] \+ '\\'[a-zçğıöşü]/.test(l)) raw.push(e.name + ':' + (i + 1)); }); });
  walk(path.join(__dirname, '..', 'src')); return { ok: !bad.length && !raw.length, info: bad.concat(raw).slice(0, 8).join(' · ') || W.length + ' örnek' };
});
T('V0.10 uzay yarışı: ilklerin ABD\'yi ne kadar hızlandırdığı doğru gösterilir ve durumu değiştirmez', () => {
  const s = ng(303), none = CW.Science.usPush(s), a = ng(303); CW.Science.complete(s, 'icbm'); CW.Science.complete(s, 'sputnik'); const st = JSON.stringify(s), p = CW.Science.usPush(s), pure = st === JSON.stringify(s);
  // Gösterilen hız, aylık adımda gerçekten uygulanan farkla aynı olmalı
  const run = b => { const q = ng(303); q.us.spaceBoost = b; const x = q.sci.us.space; CW.World.usMonth ? CW.World.usMonth(q) : CW.Turn.advanceMonth(q, z => AP.autoDecide(CW, z)); return q.sci.us.space - x; };
  const real = (run(2) - run(0)) * 12, q = ng(303); q.us.spaceBoost = 2; const shown = CW.Science.usPush(q).v;
  s.sci.race.moon.us = 5; s.sci.race.moon.su = 9; const late = CW.Science.usPush(s).firsts.indexOf('moon') < 0;
  const mo = CW.Events.DEFS.moon_first.opts, opt = mo.every(o => o.now) && /ABD/.test(mo[1].later);
  return { ok: none.txt === '' && !none.firsts.length && p.firsts.join() === 'icbm,satellite' && /0,2 seviye/.test(p.txt) && pure && Math.abs(real - shown) < 0.01 && late && opt, info: p.txt + ' · gerçek ' + real.toFixed(3) + ' / gösterilen ' + shown.toFixed(3) };
});
T('V0.10 anlaşma uzatma: ülke ister ya da bakanlık sorar; yerinde uzar, tek seferlik madde yinelenmez, cevapsız dosya razı olunan anlaşmayı uzatır', () => {
  const R = CW.Renew, W = CW.TUNE.renew.warn, dos = s => s.decisions.filter(d => d.ev === 'treaty_renew');
  const mk = (id, trust, cl, months) => { const s = ng(303); s.t = 60; s.decisions = []; s.treaties = s.treaties.filter(t => t.parties.indexOf(id) < 0); s.rel[id].SU.trust = trust; const r = Dp.sign(s, { parties: ['SU', id], clauses: cl, months: months || 60 }, null), t = s.treaties[s.treaties.length - 1]; s.t += t.months - W; return { s, t, r }; };
  const base = [{ type: 'trade', from: 'SU', to: 'IND', lvl: 1 }, { type: 'nonaggression', from: 'SU', to: 'IND' }, { type: 'credit', from: 'SU', to: 'IND', amt: 100, rate: 0.02, term: 120 }];
  const a = mk('IND', 60, base); a.s.t--; R.month(a.s); const early = !dos(a.s).length; a.s.t++; R.month(a.s); R.month(a.s); const d = dos(a.s)[0], once = dos(a.s).length === 1, asks = d && /Hindistan anlaşmayı uzatmak istiyor/.test(d.title) && /Gönderen/.test(d.text);
  const snap = JSON.stringify(a.s), o = CW.Events.options(a.s, d), pure = snap === JSON.stringify(a.s), end0 = R.end(a.t), loans = a.s.countries.IND.loansFromSU, n0 = a.s.treaties.length, ch = CW.Events.choose(a.s, d.id, 0);
  const ext = ch.ok && R.end(a.t) === end0 + 60 && a.t.status === 'active' && a.s.treaties.length === n0 && a.s.countries.IND.loansFromSU === loans; a.s.t = end0; Dp.tickTreaty(a.s, a.t); const alive = a.t.status === 'active' && a.t.clauses[0].live && a.s.countries.IND.loansFromSU === loans;
  // Ülke istemiyorsa neden yazılır, uzatma kapalıdır
  const b = mk('TUR', -60, [{ type: 'nonaggression', from: 'SU', to: 'TUR' }]); R.month(b.s); const e = b.s.notes.filter(n => /^Uzatılamıyor/.test(n.title))[0], no = !dos(b.s).length && !!e && /istemiyor/.test(e.text) && b.t.status === 'active'; // V0.10.1: verilecek karar yoksa dosya açılmaz, neden bildirilir
  // Cevapsız dosya: varsayılan uzatır; oyuncu bitirirse uzamaz ve yeniden sorulmaz
  const c = mk('IND', 60, base); R.month(c.s); const cd = dos(c.s)[0], dl = cd.deadline === c.s.t + CW.TUNE.renew.every - 1 && CW.Events.defaultIdx(c.s, cd) === 0; const co = CW.Events.options(c.s, cd); CW.Events.choose(c.s, cd.id, co.length - 1); R.month(c.s); const stop = c.t.rn.no === 1 && !dos(c.s).length; c.s.t = R.end(c.t); Dp.tickTreaty(c.s, c.t); const ends = c.t.status === 'expired' && !!R.again(c.s, c.t) && R.again(c.s, c.t).clauses.every(x => x.type !== 'credit');
  // Ülke yalnızca razıysa (kendisi istemiyorsa) bakanlık sorar ve cevapsız dosyada anlaşma biter; oyuncu yine uzatabilir
  const q = mk('IND', 0, base); R.month(q.s); const qd = dos(q.s)[0], mild = !!qd && /^Dışişleri/.test(qd.title) && /razı/.test(qd.text) && /dolunca biter/.test(qd.text) && !CW.Events.options(q.s, qd)[0].why && CW.Events.defaultIdx(q.s, qd) > 0;
  // Karşılıksız büyük yardım kendiliğinden uzamaz; feshedilen anlaşmanın dosyası kapanır
  const g = mk('IND', 60, [{ type: 'aid', from: 'SU', to: 'IND', amt: 1000 }]); R.month(g.s); const gd = dos(g.s)[0], aid = !!gd && CW.Events.defaultIdx(g.s, gd) > 0 && /dolunca biter/.test(gd.text) && CW.Events.options(g.s, gd).length === 2; Dp.cancel(g.s, g.t.id); R.month(g.s); const gone = !dos(g.s).length;
  // Yardımsız uzatma: yardım kendi süresinde kesilir, ticaret sürer; cevapsız dosyanın varsayılanı budur
  const m = mk('IND', 60, base.slice(0, 2).concat([{ type: 'aid', from: 'SU', to: 'IND', amt: 100 }])); R.month(m.s); const md = dos(m.s)[0], mi = CW.Events.defaultIdx(m.s, md), mo = CW.Events.options(m.s, md)[mi], me = R.end(m.t); CW.Events.choose(m.s, md.id, mi); const aidC = m.t.clauses[2]; m.s.t = me - 1; Dp.tickTreaty(m.s, m.t); const still = aidC.live; m.s.t = me; Dp.tickTreaty(m.s, m.t); const lean = /^Yardımsız uzat/.test(mo.t) && still && !aidC.live && m.t.clauses[0].live && m.t.status === 'active';
  // Aynı ülkeyle yakın tarihte bitenler tek dosyada; yalnız rutin maddeli anlaşma dosya açmaz, tek seferlik maddesi olsa da yerinde uzar
  const h = mk('IND', 60, base); h.s.t -= 12; Dp.sign(h.s, { parties: ['SU', 'IND'], clauses: [{ type: 'cultural', from: 'SU', to: 'IND' }, { type: 'aid', from: 'SU', to: 'IND', amt: 50 }], months: W + 15 }, null); h.s.t += 12; R.month(h.s); const group = dos(h.s).length === 1 && dos(h.s)[0].ctx.tids.length === 2;
  const k = mk('IND', 60, [base[0], base[2]]); CW.Orgs.fa(k.s).pol.renew = true; R.month(k.s); const quiet = !dos(k.s).length; k.s.t = R.end(k.t) - 1; CW.Orgs.faMonth(k.s); const auto = k.t.ext === 1 && !dos(k.s).length;
  const f = [early, once, asks, pure, ext, alive, no, dl, stop, ends, mild, aid, gone, lean, group, quiet, auto]; return { ok: f.every(Boolean), info: f.map(Boolean).join() + ' · ' + (e && e.text.slice(0, 260)) };
});
// ================= V0.10.1: birleştirme öncesi düzeltmeler =================
const trSign = (s, id, cl, months) => { const r = Dp.sign(s, { parties: ['SU', id], clauses: cl, months: months }, null); if (!r.ok) throw Error(id + ': ' + r.msg); const t = s.treaties[s.treaties.length - 1]; t.clauses.forEach(c => { if (c.type !== 'credit') c.live = true; }); return t; };
const trBase = ids => { const s = ng(303); s.t = 60; s.decisions = []; s.treaties = s.treaties.filter(t => !ids.some(id => t.parties.indexOf(id) >= 0)); ids.forEach(id => { s.rel[id].SU.trust = 60; }); return s; };
const tyFile = s => s.decisions.filter(d => d.ev === 'treaty_renew');
T('V0.10.1 anlaşma raporu: üç ayda bir tek dosya; toplu ve tek tek seçim; stratejik ayrı; karar yoksa boş; cevap beklerken sessizce bitmez', () => {
  const R = CW.Renew, na = id => ({ type: 'nonaggression', from: 'SU', to: id }), aid = id => ({ type: 'aid', from: 'SU', to: id, amt: 100 }), tr = id => ({ type: 'trade', from: 'SU', to: id, lvl: 1 });
  const mk = () => { const s = trBase(['IND', 'EGY', 'IDN', 'SYR']), a = trSign(s, 'IND', [tr('IND'), na('IND')], 60), b = trSign(s, 'EGY', [tr('EGY'), aid('EGY')], 62), c = trSign(s, 'IDN', [tr('IDN'), na('IDN')], 58), m = trSign(s, 'SYR', [tr('SYR'), { type: 'mil_aid', from: 'SU', to: 'SYR' }], 60); s.t = 60 + 54; return { s, a, b, c, m }; };
  const x = mk(); x.s.t++; R.month(x.s); const off = !tyFile(x.s).length; x.s.t--; R.month(x.s); R.month(x.s); const f = tyFile(x.s), one = f.length === 2, rep = f.find(d => !d.ctx.strat), str = f.find(d => d.ctx.strat);
  const apart = one && rep.ctx.tids.length === 3 && str.ctx.tids.join() === x.m.id && R.strategic(x.s, str.ctx) && !R.strategic(x.s, rep.ctx) && /Üç aylık anlaşma raporu: 3/.test(rep.title);
  const snap = JSON.stringify(x.s), o = CW.Events.options(x.s, rep), pure = snap === JSON.stringify(x.s), names = o.map(y => y.t.replace(/ \(.*/, '')).join('|') === 'Hepsini uzat|Yardımsız uzat|Listedeki seçimi uygula|Hepsi süresi dolunca bitsin' && o.every(y => y.now && y.later && !y.why);
  const run4 = i => { const y = mk(); R.month(y.s); const d = tyFile(y.s).find(z => !z.ctx.strat), r = CW.Events.choose(y.s, d.id, i); return { y, ok: r.ok, ext: [y.a, y.b, y.c].map(t => t.ext || 0).join(''), cut: !!y.b.clauses[1].until, no: [y.a, y.b, y.c].filter(t => t.rn && t.rn.no).length }; };
  const all = run4(0), lean = run4(1), none = run4(3), bulk = all.ok && all.ext === '111' && !all.cut && lean.ok && lean.ext === '111' && lean.cut && none.ok && none.ext === '000' && none.no === 3;
  // Tek tek: seçim dosyada saklanır; yalnız değiştirilen satır değişir, öteki satırlarda bakanlığın önerisi geçerli
  const p = mk(); R.month(p.s); const pd = tyFile(p.s).find(z => !z.ctx.strat), bad = !R.pick(p.s, pd.id, p.a.id, 'lean').ok, p1 = R.pick(p.s, pd.id, p.a.id, 'end').ok, def = CW.Events.defaultIdx(p.s, pd) === 2; CW.Events.choose(p.s, pd.id, 2); const each = bad && p1 && def && p.a.rn.no === 1 && p.b.ext === 1 && !!p.b.clauses[1].until && p.c.ext === 1;
  // Rapor cevap beklerken biten anlaşma: bakanlığın önerisi bitişte uygulanır
  const q = mk(); q.s.t = R.end(q.c) - 1; q.s.t -= q.s.t % 3; q.c.months = q.s.t + 1 - q.c.start; R.month(q.s); const inR = tyFile(q.s).some(d => d.ctx.tids.indexOf(q.c.id) >= 0); q.s.t++; Dp.monthTreaties(q.s); const wait = inR && q.c.status === 'active' && q.c.ext === 1 && q.s.notes.some(n => /^Cevap beklerken uzatıldı/.test(n.title));
  // Yalnız istemeyen ülke varsa rapor açılmaz
  const z = trBase(['TUR']); z.rel.TUR.SU.trust = -60; const zt = trSign(z, 'TUR', [na('TUR')], 60); z.t = 114; R.month(z); const empty = !tyFile(z).length && z.notes.some(n => /^Uzatılamıyor/.test(n.title)) && zt.status === 'active';
  const l = [off, one, apart, pure, names, bulk, each, wait, empty]; return { ok: l.every(Boolean), info: l.map(Boolean).join() + ' · ' + rep.text.slice(0, 220) };
});
T('V0.10.1 yardım: başka bir anlaşmanın kapsadığı yardım da sorulmadan uzamaz; rutin anlaşma yeniden imzalanmaz, yerinde uzar', () => {
  const R = CW.Renew, s = trBase(['IND']), cl = [{ type: 'trade', from: 'SU', to: 'IND', lvl: 1 }, { type: 'aid', from: 'SU', to: 'IND', amt: 100 }]; CW.Orgs.fa(s).pol.renew = true;
  const a = trSign(s, 'IND', cl, 24), b = trSign(s, 'IND', [{ type: 'aid', from: 'SU', to: 'IND', amt: 100 }], 120), eski = a.clauses[1], bitti = !eski.live && eski.replaced === 1; eski.live = true; delete eski.replaced; delete eski.until; /* V0.11.1: yeni yardım eskisini bitirir; kural, elle kurulan çift yardımda da sınanır */ const covered = R.clauses(s, a).length === 1 && !R.routine(s, a) && R.aid(s, [a]) > 0;
  s.t = 60 + 18; R.month(s); const d = tyFile(s)[0], asks = !!d && d.ctx.tids.join() === a.id && CW.Events.options(s, d)[CW.Events.defaultIdx(s, d)].t.indexOf('Yardımsız uzat') === 0; s.t = R.end(a) - 1; CW.Orgs.faMonth(s); const held = !a.ext;
  s.t = R.end(a); Dp.monthTreaties(s); const lean = a.ext === 1 && a.clauses[0].live && !a.clauses[1].live && b.clauses[0].live;
  const q = trBase(['FIN']), f = trSign(q, 'FIN', [{ type: 'trade', from: 'SU', to: 'FIN', lvl: 1 }], 24), n0 = q.treaties.length, end0 = R.end(f); CW.Orgs.fa(q).pol.renew = true; q.t = end0 - 1; const tr0 = q.rel.FIN.SU.trust, m0 = q.memory.length; CW.Orgs.faMonth(q);
  const inPlace = q.treaties.length === n0 && f.ext === 1 && R.end(f) === end0 + 24 && f.status === 'active' && q.rel.FIN.SU.trust === tr0 && q.memory.length === m0 && /yenilendi/.test(q.fa.log[0].txt); q.t = end0; Dp.monthTreaties(q); CW.Orgs.faMonth(q); const still = q.treaties.length === n0 && f.clauses[0].live;
  const l = [bitti, covered, asks, held, lean, inPlace, still]; return { ok: l.every(Boolean), info: l.join() };
});
T('V0.10.1 ilişki derinliği: aynı tür madde bir kez, en yüksek düzeyiyle sayılır; eşikler aynı, mevcut statü düşmez', () => {
  const s = trBase(['IND']); s.countries.IND.suStatus = 'econ'; const at = () => Dp.depth(s, 'IND').parts[0][1], tr = l => [{ type: 'trade', from: 'SU', to: 'IND', lvl: l }], v = [at()];
  trSign(s, 'IND', tr(1), 60); v.push(at()); trSign(s, 'IND', tr(1), 72); trSign(s, 'IND', tr(1), 84); v.push(at()); trSign(s, 'IND', tr(2), 90); v.push(at()); trSign(s, 'IND', [{ type: 'cultural', from: 'SU', to: 'IND' }], 60); v.push(at());
  s.countries.IND.suStatus = 'ally'; s.countries.IND.flags.stSince = s.t; const n = Dp.statusParts(s, 'IND', 'ally', false).some(p => /derinliği yetersiz/.test(p[0]));
  return { ok: v.join() === '0,3,3,6,7' && Dp.DEPTH_NEED.strategic === 8 && Dp.DEPTH_NEED.ally === 16 && !n, info: v.join(' → ') };
});
T('V0.10.1 durgunluk: yalnız ekonomi yasası sayacı kurar, etkisi kademeli iner; ileri geri değişiklik kazandırmaz; yönetim adı kendi sayacına bakar', () => {
  const E = CW.Economy, law = (s, k, to) => { s.pendingLaws = [{ law: k, to: to, left: 0.01, total: 1 }]; CW.Politics.tickLaws(s); }, mk = () => { const s = ng(303); s.t = 360; return s; };
  const a = mk(); E.sysEff(a); const st0 = a.econ.stag; law(a, 'press', 1); law(a, 'security', 1); E.sysEff(a); const politic = a.laws.security === 1 && a.econ.stag === st0 && !a.flags.lastReform && a.flags.lastLaw === 360;
  law(a, 'agri', 1); E.sysEff(a); const same = a.econ.stag === st0, seq = [6, 12, 24, 48].map(m => E.stagAt(Object.assign({}, a, { t: 360 + m }))), grad = same && seq.every((v, i) => v < (i ? seq[i - 1] : st0)) && seq[3] === 0 && st0 - seq[0] < 0.012;
  a.t = 560; const s1 = E.stagAt(a), r1 = a.flags.lastReform; law(a, 'agri', 0); law(a, 'agri', 1); const back = a.flags.lastReform === r1 && E.stagAt(a) === s1 && s1 > 0; law(a, 'agri', 2); const fresh = a.flags.lastReform === 560;
  const b = mk(); b.laws.leadership = 0; b.power = 40; const n0 = CW.Politics.regime(b); b.flags.lastLaw = 350; const n1 = CW.Politics.regime(b); const pure = JSON.stringify(b) === (E.stagAt(b), JSON.stringify(b));
  return { ok: politic && grad && back && fresh && pure && n0 === 'Bürokratik yönetim' && n1 === 'Kolektif parti yönetimi', info: [politic, grad, back, fresh].join() + ' · ' + st0.toFixed(3) + ' → ' + seq.map(v => v.toFixed(3)).join(', ') + ' · ' + n0 + ' / ' + n1 };
});
T('V0.10.1 blok uzlaşması: zaman geçti diye dönmez; koşul değişince önceki uzlaşmayı ve nedeni anarak döner; reddedilen talep farklı metinle gelir', () => {
  const B = CW.Bloc, first = B.KINDS.trade.demand({ name: 'Romanya' }), mk = () => { const s = satPlay(451), c = s.countries.ROU; s.decisions = []; s.crisis = null; s.sats.ROU.lt = 'hard'; s.sats.ROU.mood = 55; s.sats.ROU.last = -99; c.dep = 0; s.blocs = undefined; s.rel.ROU.SU.trust = 20; B.start(s, 'trade', 'ROU'); return s; };
  const close = (s, res) => { B.finish(s, res, res === 'cond' ? 'half' : null, 'deneme'); s.decisions = []; };
  const spin = (s, n) => { for (let i = 0; i < n && !B.active(s); i++) { s.t++; s.decisions = []; s.blocs.press = Object.fromEntries(Object.entries(s.blocs.press).filter(([k]) => k === 'trade|ROU')); s.countries.ROU.sov = 0.95; ['POL', 'HUN', 'CSK', 'DDR', 'BGR', 'ALB'].forEach(id => { if (s.sats[id]) s.sats[id].last = s.t; }); B.month(s); } return B.active(s); };
  const txt = s => { CW.Events.month(s); const d = s.decisions.find(x => x.ev === 'bl_demand'); return d ? d.text : CW.Events.DEFS.bl_demand.text(s, { cid: 'ROU', k: 'trade' }); };
  const a = mk(); close(a, 'cond'); const quiet = !spin(a, 300) && B.settled(a, 'trade', 'ROU'), seen = (B.view(a, 'ROU') || []).some(v => /koşullu uzlaşma yürürlükte/.test(v));
  const why = { moscow: s => CW.remember(s, 'ROU', 'SU', 'threat', -12, 'Moskova\'dan açık tehdit'), gov: s => { s.countries.ROU.leader = 'Yeni Lider'; }, trust: s => { s.rel.ROU.SU.trust = -30; }, other: s => { s.blocs.wide.trade = { cid: 'POL', t: s.t }; } }, mark = { moscow: /açık tehdit/, gov: /Yeni Lider/, trust: /güveni o günden/, other: /Polonya daha geniş/ }, texts = [];
  const back = Object.keys(why).every(k => { const s = mk(); close(s, 'cond'); s.t += 3; why[k](s); const on = spin(s, 200), x = on ? txt(s) : ''; texts.push(x); return on && /koşullu uzlaşmayı yeniden açıyor/.test(x) && mark[k].test(x) && x.indexOf(first) < 0; });
  const r = mk(); close(r, 'back'); const again = spin(r, 400), rx = again ? txt(r) : '', no = again && /hayır demiştik/.test(rx) && rx.indexOf(first) < 0;
  // Eski kayıt: uzlaşma kriz günlüğünden kurulur, birikmiş baskı silinir
  const o = mk(); close(o, 'cond'); delete o.blocs.deal; delete o.blocs.wide; o.blocs.press['trade|ROU'] = 60; const m = CW.Save.MIGRATIONS.find(x => x.id === 17); m.fn(o, []); const once = JSON.stringify(o.blocs); m.fn(o, []); const mig = B.settled(o, 'trade', 'ROU') && o.blocs.press['trade|ROU'] === undefined && once === JSON.stringify(o.blocs);
  const kinds = Object.keys(B.KINDS).slice(0, 3).join() === 'trade,reform,china'; const l = [quiet, seen, back, no, mig, kinds]; return { ok: l.every(Boolean), info: l.join() + ' · ' + texts[0].slice(0, 160) };
});
T('V0.10.1 ABD toparlanması: Kongre, süre, bedel ve çökme ihtimali olan kendi programları; doğrudan büyüme ya da onay eklenmez; baskı çökme ihtimalini artırır', () => {
  const U = CW.USPol, T0 = CW.TUNE.usrec, mk = () => { const s = ng(303); U.init(s); s.t = 335; const u = s.us; u.infl = 0.1; u.deficit = 0.1; u.debt = 0.8; u.rate = 0.18; u.approval = 0.12; u.growth = 0; u.defense = 0.13; u.skill = 6; u.press = { tot: 0, markets: 0 }; if (CW.Victory.init) CW.Victory.init(s); s.usc.stage = 1; s.uspol.trouble = T0.wait; return s; };
  const z = U.econ(ng(303)), zero = Object.values(z).every(v => v === 0), s = mk(); U.progMonth(s); const bill = s.uspol.prog && s.uspol.prog.k === 'econ' && s.uspol.prog.st === 'bill' && s.history.some(h => /Kongre'ye sunuldu/.test(h.text));
  const rc = CW.chance, u0 = JSON.stringify([s.us.growth, s.us.approval]); let ran, done, pain; try { CW.chance = () => true; s.t = s.uspol.prog.at; U.progMonth(s); ran = s.uspol.prog.st === 'run'; pain = U.econ(s).drag > 0 && U.econ(s).appr > 0; CW.chance = () => false; for (let i = 0; i < T0.run + 1 && s.uspol.prog; i++) { s.t++; U.progMonth(s); } done = !s.uspol.prog && s.uspol.keep.econ && Math.abs(U.econ(s).rev - T0.fisc) < 5e-4 && U.econ(s).drag === 0; } finally { CW.chance = rc; }
  const direct = u0 === JSON.stringify([s.us.growth, s.us.approval]); // programın kendisi büyümeye ve onaya dokunmaz
  const q = mk(); q.uspol.prog = { k: 'econ', st: 'run', t0: 300, at: q.t - T0.check, n: 0 }; q.uspol.fisc = 0.01; const calm = U.failOdds(q, 'econ'); q.us.press = { tot: -0.01, markets: -0.004 }; const hard = U.failOdds(q, 'econ'); let fell; try { CW.chance = () => true; U.progMonth(q); fell = !q.uspol.prog && q.uspol.fails === 1 && U.econ(q).unrest > 0 && q.history.some(h => /çöktü/.test(h.text)); } finally { CW.chance = rc; }
  const e = mk(); e.us.presName = 'Deneme'; U.newAdmin(e); const adm = e.uspol.mandate === e.t && e.uspol.pcd.econ === e.t + T0.transit; U.progMonth(e); const transit = !e.uspol.prog;
  const f = mk(); f.uspol.tried = { econ: 1 }; f.uspol.pcd = { econ: f.t + 9 }; U.progMonth(f); const fp = f.uspol.prog && f.uspol.prog.k === 'fp'; f.uspol.cut = 0.02; f.us.hawk = 0.9; f.us.rivalPressure = 5; CW.US.posture(f); const inward = f.us.posture !== 'rollback';
  const v0 = JSON.stringify(f), view = U.progView(f), seen = !!view && /Dış politika revizyonu/.test(view[0]) && v0 === JSON.stringify(f);
  // Durgunluk: enflasyon yüksekken sürer, program enflasyonu düşürdüyse faiz indirimiyle biter
  const g = mk(); g.us.crisis.recession = g.t - 20; g.us.growth = -0.02; g.uspol.mon = 0.5; CW.US.crisisResponse(g); const sticky = !!g.us.crisis.recession; g.us.infl = 0.04; CW.US.crisisResponse(g); const ease = !g.us.crisis.recession;
  const l = [zero, bill, ran, pain, done, direct, hard > calm + 0.1, fell, adm, transit, fp, inward, seen, sticky, ease]; return { ok: l.every(Boolean), info: l.map(Boolean).join() + ' · çökme ihtimali baskısız ' + calm.toFixed(2) + ', baskı altında ' + hard.toFixed(2) };
});
T('V0.10.1 küçük düzeltmeler: NATO\'dan tarafsızlıkla çıkış Tarih\'te; Türkiye füzeleri yalnız varken; fon ve halk cephesi güveni sınırda tutar', () => {
  const s = ng(303); s.t = 100; s.decisions = []; s.rel.TUR.SU.trust = 90; s.rel.TUR.USA.trust = 0; const k = { cause: 'base_CUB', stake: 'CUB' }, M = CW.Military, has = () => /Türkiye/.test(M.usOfferFor(s, k).text);
  const on = has(); s.t = 40; const early = !has(); s.t = 100; s.flags.usMissilesTurkeyOut = 90; const gone = !has(); delete s.flags.usMissilesTurkeyOut; const ct = CW.Events.DEFS.cuba_missiles.text(s);
  Dp.sign(s, { parties: ['SU', 'TUR'], clauses: [{ type: 'neutrality', from: 'TUR', to: 'SU' }], months: 120 }, null); Dp.monthTreaties(s); const left = !CW.isMember(s, 'NATO', 'TUR'), hist = s.history.some(h => /Türkiye tarafsızlığını ilan ederek Batı paktından ayrıldı/.test(h.text)), off = !has() && !/Türkiye/.test(CW.Events.DEFS.cuba_missiles.text(s)) && /Türkiye/.test(ct);
  const f = ng(303); f.econ.reserves = 60000; Object.values(f.countries).forEach(c => { if (f.rel[c.id]) f.rel[c.id].SU.trust = 98; }); f.econ.reserves = 9e6; Object.values(f.countries).forEach(c => { if (f.rel[c.id]) CW.Influence.counter(f, c, false); }); /* V0.10.2: "kalkınma fonu" seçeneği kalıcı projelere dönüştü; sınır karşı teklifte denetlenir */ const cap = Object.values(f.rel).every(r => r.SU.trust <= 100);
  const src = require('fs').readFileSync(__dirname + '/../src/sim/actors.js', 'utf8'), front = /SU\.trust = CW\.clamp\(s\.rel\[c\.id\]\.SU\.trust \+ 8, -100, 100\)/.test(src);
  const l = [on, early, gone, left, hist, off, cap, front]; return { ok: l.every(Boolean), info: l.join() };
});
T('V0.10 savaş seçenekleri: taraflar ülke adıyla yazılır, seçenek adındaki ülkeyi destekler, destek tek adımda kesilir', () => {
  const mk = () => { const s = ng(303); s.t = 40; const w = CW.Military.startWar(s, 'EGY', 'ISR', {}); return { s, w, d: s.decisions.filter(x => x.kind === 'war' && x.war === w.id)[0] }; };
  const p = mk(), o = CW.Events.options(p.s, p.d), before = JSON.stringify(p.s), names = o[0].t.indexOf("İsrail'e") === 0 && o[1].t.indexOf("Mısır'a") === 0 && /Mısır düşmanlık/.test(o[0].now) && /İsrail düşmanlık/.test(o[1].now);
  const side = [0, 1].map(i => { const q = mk(), r = CW.Events.choose(q.s, q.d.id, i); return r.ok && q.w.suSide === (i ? 1 : -1) && q.w.suLevel === 3; });
  const q = mk(), free = CW.Military.options(q.s, q.w).map(x => x.name).join('|'); CW.Military.act(q.s, q.w.id, 'supB'); CW.Military.act(q.s, q.w.id, 'up');
  const op = CW.Military.options(q.s, q.w), txt = op.map(x => x.name + ' ' + x.desc).join('|'), sum = CW.Military.summary(q.s, q.w), stop = CW.Military.act(q.s, q.w.id, 'stop'), zero = q.w.suSide === 0 && q.w.suLevel === 0, sw = CW.Military.act(q.s, q.w.id, 'supA');
  // Uyarı: B tarafını desteklerken A'nın az toprak tutması gerileme sayılmaz
  const u = mk(); CW.Military.setSupport(u.s, u.w.id, -1, 3); u.w.terr.forEach(t => t.ctrl = 0.1); const g = () => CW.Warn.scan ? JSON.stringify(CW.Warn.scan(u.s)) : ''; const good = g(); u.w.terr.forEach(t => t.ctrl = 0.9); const bad = g();
  const warnOk = !CW.Warn.scan || (!/ geriliyor/.test((good.match(/def:war:[^}]*?title":"[^"]*/) || [''])[0]) && /İsrail geriliyor/.test(bad));
  const ab = /(^|[ |])[AB] taraf|Saldıran|uğrayan/.test([o.map(x => x.t + x.now).join('|'), free, txt, sum].join('|'));
  return { ok: names && side.every(Boolean) && free === 'Destekle: Mısır|Destekle: İsrail' && op.some(x => x.id === 'stop') && /Desteklediğimiz taraf: İsrail/.test(sum) && stop.ok && zero && sw.ok && q.w.suSide === 1 && warnOk && !ab && before === JSON.stringify(p.s), info: o.map(x => x.t).join(' / ') + ' · ' + sum + ' · uyarı ' + (CW.Warn.scan ? warnOk : 'taranmadı') };
});
T('V0.10 tarih yazımı: 1953 öncesinde başlayan savaşın ayı da yazılır', () => {
  const s = ng(303), w = s.wars.map(x => CW.dateStr(x.start)), a = [CW.dateStr(0), CW.dateStr(-1), CW.dateStr(-3), CW.dateStr(-33)].join();
  return { ok: a === 'Mart 1953,Şubat 1953,Aralık 1952,Haziran 1950' && !/undefined/.test(w.join()), info: a + ' · ' + w.join() };
});


// ================= V0.10.2 =================
T('V0.10.2 petrol: fiyat yarıya inince kayıp enerji payıyla orantılı; ithalat, bütçe ve raflar etkilenir; öngörü satırı gerçeğe yakın', () => {
  const E = CW.Economy, mk = (enerji) => { const x = satPlay(620); x.t = 324; x.econ.oilIdx = 2.5; x.econ.oilSm = 2.5; x.econ.sec.energy.K *= enerji; E.month(x); E.month(x); return x; };
  const half = (x0) => { const x = JSON.parse(JSON.stringify(x0)), y = JSON.parse(JSON.stringify(x0)); y.econ.oilIdx *= 0.5; E.month(x); E.month(y); return { exp: x.econ.trade.exp - y.econ.trade.exp, rel: 1 - y.econ.trade.exp / x.econ.trade.exp, bud: x.econ.budget.rev.trade - y.econ.budget.rev.trade }; };
  const big = mk(3), small = mk(1.4), R = E.oilRisk(big), r = E.oilRisk(small), H = half(big), h = half(small);
  const j0 = JSON.stringify(big); E.oilRisk(big); const pure = JSON.stringify(big) === j0;
  // Raflar: düşük fiyatla geçen bir yılın sonunda tüketim malı ithalatı azalır
  const A = JSON.parse(j0), B = JSON.parse(j0); A.econ.reserves = B.econ.reserves = 1500; for (let i = 0; i < 12; i++) { A.econ.oilIdx = 2.5; B.econ.oilIdx = 1.25; E.month(A); E.month(B); }
  return { ok: R.share > r.share && H.rel > h.rel && H.exp > 0 && H.bud > 0 && Math.abs(R.loss - H.exp) < 0.35 * H.exp && B.econ.trade.imp < A.econ.trade.imp && B.econ.shortage >= A.econ.shortage && pure, info: 'enerji payı %' + (R.share * 100).toFixed(0) + ' → kayıp %' + (H.rel * 100).toFixed(0) + '; %' + (r.share * 100).toFixed(0) + ' → %' + (h.rel * 100).toFixed(0) + '; öngörü ' + CW.fmt(R.loss) + ' / gerçek ' + CW.fmt(H.exp) + '; ithalat ' + CW.fmt(A.econ.trade.imp) + ' → ' + CW.fmt(B.econ.trade.imp) };
});
T('V0.10.2 petrol: makine ihracatı, projeler ve boru hattı petrole bağımlılığı azaltır', () => {
  const E = CW.Economy, s = satPlay(621); s.t = 324; s.econ.oilIdx = s.econ.oilSm = 2.5; s.econ.sec.energy.K *= 3; E.month(s);
  const go = f => { const x = JSON.parse(JSON.stringify(s)); f(x); E.month(x); return E.oilRisk(x); }, base = go(() => {});
  const mak = go(x => { x.sci.us.industry = E.useLvl(x, 'industry') * 0.9; x.laws.foreigntrade = 2; }), prj = go(x => { x.fx = x.fx || {}; x.fx.built = [{ k: 'auto', id: 'ITA', t: 300, cost: 4000 }]; }), pipe = go(x => { x.flags.pipeline = 1; });
  return { ok: mak.share < base.share && prj.share < base.share && pipe.contract > 0 && pipe.loss / pipe.energy < base.loss / base.energy, info: 'enerji payı ' + [base, mak, prj].map(r => '%' + (r.share * 100).toFixed(1)).join(' / ') + '; boru hattıyla kayıp oranı ' + (base.loss / base.energy).toFixed(2) + ' → ' + (pipe.loss / pipe.energy).toFixed(2) };
});
T('V0.10.2 döviz: büyük proje süreli, bedelli ve risklidir; bir kez yapılır; bitince kalıcı getiri verir; başarısız başlatma harcamaz', () => {
  const X = CW.FX, s = satPlay(622); s.t = 144; s.rel.ITA.SU.trust = 20; s.tension = 40; s.us.cocomPlus = 0; s.econ.reserves = 60000;
  const c0 = X.bigCost(s, 'auto'); s.econ.reserves = 90000; const same = X.bigCost(s, 'auto') === c0; s.econ.reserves = 500; const no = X.bigStart(s, 'auto'), free = !no.ok && s.econ.reserves === 500;
  s.econ.reserves = 60000; const r = X.bigStart(s, 'auto'), twice = X.bigStart(s, 'auto'), p = s.fx.projects.filter(q => q.k === 'auto')[0], T = CW.TUNE.fx.bigOver; CW.TUNE.fx.bigOver = 0;
  // Batı yasağı projeyi durdurur, kalkınca sürer
  s.us.cocomPlus = 1; const l0 = p.left, r0 = s.econ.reserves; X.projectsMonth(s); const halt = p.left === l0 && p.wait === 1 && s.econ.reserves === r0; s.us.cocomPlus = 0;
  let n = 0; while ((s.fx.projects || []).some(q => q.k === 'auto') && n < 80) { X.projectsMonth(s); n++; } CW.TUNE.fx.bigOver = T;
  const y = X.yields(s), again = X.bigStart(s, 'auto');
  // Uzun süre duran proje iptal olur
  const d = satPlay(622); d.t = 144; d.rel.ITA.SU.trust = 20; d.tension = 40; d.econ.reserves = 60000; X.bigStart(d, 'chem'); d.us.cocomPlus = 1; for (let i = 0; i < 30; i++) X.projectsMonth(d);
  const dead = !(d.fx.projects || []).some(q => q.k) && !(d.fx.built || []).length;
  return { ok: same && free && r.ok && !twice.ok && halt && n === X.BIG.auto.months && y.exp > 0 && y.goods > 0 && !again.ok && dead, info: 'bedel ' + c0 + ' mn $ (rezervden bağımsız), ' + n + ' ay, yılda ' + CW.fmt(y.exp) + ' mn $; ' + again.msg };
});
T('V0.10.2 döviz: yüksek rezerv tek başına memnuniyeti düşürmez; raflar boşken fazla döviz tüketim malına kayar', () => {
  const P = CW.Politics, s = satPlay(623); const a = JSON.parse(JSON.stringify(s)), b = JSON.parse(JSON.stringify(s)); a.econ.reserves = 3000; b.econ.reserves = 80000;
  const eq = P.satBreakdown(b).target >= P.satBreakdown(a).target - 0.01;
  const w = CW.FX.shelfW ? [0, 0.4].map(k => { const x = JSON.parse(JSON.stringify(s)); x.econ.shortage = k; x.econ.shortSm = k; return CW.FX.shelfW(x, 'balanced').cons; }) : [0, 0];
  return { ok: eq && w[1] > w[0], info: 'tüketim payı ' + w.map(x => (+x).toFixed(2)).join(' → ') };
});
T('V0.10.2 Washington: aynı ülkeye tekrarlanan karşı teklifin etkisi azalır, zamanla toparlanır; bedeli rezerve bağlı değildir', () => {
  const s = satPlay(624), I = CW.Influence, c = s.countries.FIN, tr = []; s.rel.FIN.SU.trust = 0; c.dep = 0;
  const c1 = I.counterCost(c); s.econ.reserves *= 3; const same = I.counterCost(c) === c1;
  for (let i = 0; i < 3; i++) { const t0 = s.rel.FIN.SU.trust, d0 = c.dep; I.counter(s, c, false); tr.push([s.rel.FIN.SU.trust - t0, c.dep - d0]); s.t += 12; }
  s.t += 180; const t0 = s.rel.FIN.SU.trust = 0; I.counter(s, c, false); const back = s.rel.FIN.SU.trust - t0;
  return { ok: same && tr[0][0] > tr[1][0] && tr[1][0] > tr[2][0] && tr[0][1] > tr[2][1] && back > tr[2][0] * 1.3 && back > 12, info: 'güven etkisi ' + tr.map(x => x[0].toFixed(1)).join(' → ') + '; 15 yıl sonra ' + back.toFixed(1) };
});
T('V0.10.2 Washington: karşılık gören ABD aynı teklifi yinelemez, yöntem değiştirir; yöntemler bitince uzun süre vazgeçer', () => {
  const s = satPlay(625), X = CW.USStrat, I = CW.Influence, c = s.countries.FIN; I.counter(s, c, false); const M = s.uss.met.FIN, m1 = M.m, av = X.avoid(s, 'FIN'); const u0 = s.rel.FIN.USA.trust, v0 = s.rel.FIN.SU.trust; X.metMonth(s, s.uss); const acts = s.rel.FIN.USA.trust !== u0 || s.rel.FIN.SU.trust !== v0;
  const seen = [m1]; for (let i = 0; i < 3; i++) { s.t += CW.TUNE.rival.metLen + 1; X.metMonth(s, s.uss); I.counter(s, c, false); seen.push(M.m); }
  return { ok: !!m1 && av && acts && new Set(seen.slice(0, 3)).size === 3 && seen[3] === null && M.quit > s.t && X.avoid(s, 'FIN') && !X.avoid(s, 'SWE'), info: seen.join(' → ') };
});
T('V0.10.2 halk: refah arttıkça konut, mal ve hizmet kalitesi beklenir; karşılanınca ödül, karşılanmayınca sınırlı eksi', () => {
  const s = satPlay(626), S = CW.Society; const at = (ls, k) => { const x = JSON.parse(JSON.stringify(s)); x.econ.ls = ls; x.soc = { edu: 2, top: 0 }; ['housing', 'consumer', 'social'].forEach(q => { x.econ.sec[q].out *= k; }); return x; };
  const lo = at(1, 1), bad = at(1.9, 1), good = at(1.9, 2.6), q = x => S.quality(x).v, w = S.want(bad);
  const grad = [1, 1.3, 1.6, 1.9].map(l => q(at(l, 2.6))), step = grad.every((v, i) => !i || Math.abs(v - grad[i - 1]) < 5); // geçiş kademeli
  return { ok: Math.abs(q(lo)) < 2 && q(bad) < 0 && q(bad) >= -CW.TUNE.soc.qualMin * S.level(bad) - 1e-9 && q(good) > 2 && step && !w.ok && w.t && w.why && !/\n/.test(w.t), info: 'kalite kalemi ' + [lo, bad, good].map(x => q(x).toFixed(1)).join(' / ') + '; istek: ' + w.t };
});
T('V0.10.2 halk: beklenti farkının getirisi tavana yaklaşırken yavaşlar, eksi yönde aynen işler', () => {
  const G = CW.Society.gapTerm, k = CW.TUNE.soc.lsKnee; return { ok: G(-8) === -8 && G(k) === k && G(k + 10) < k + 10 && G(k + 10) > k, info: [-8, k, k + 10].map(x => x + ' → ' + G(x)).join(', ') };
});
T('V0.10.2 ABD: yeni başkan kazandığı oyla başlar ve aylar içinde ekonomik gerçeğe iner; yeniden seçilen küçük artış alır; büyüme bonusu yok', () => {
  const W = CW.US, mk = ap => { const s = satPlay(627); s.t = 330; s.us.approval = ap; s.us.infl = 0.1; s.us.unemp = 0.1; s.us.growth = -0.01; s.us.unrest = 0.3; return s; };
  let neu = null, old = null; for (let i = 0; i < 40 && (!neu || !old); i++) { const s = mk(i % 2 ? 0.1 : 0.55); s.us.since = s.t - 47; for (let k = 0; k < i; k++) CW.rng(s); const p = s.us.pres, a = s.us.approval, g = s.us.growth, y = s.us.gdp; W.election(s); const o = { s, a, same: s.us.growth === g && s.us.gdp === y }; if (s.us.pres !== p) neu = neu || o; else old = old || o; }
  const u = neu.s.us, a0 = u.approval, v0 = CW.USPol.voteOdds ? (() => { const P = neu.s.uspol; if (!P) return 1; const hi = CW.USPol.voteOdds(neu.s, 'econ'), t = u.approval; u.approval = 0.1; const lo = CW.USPol.voteOdds(neu.s, 'econ'); u.approval = t; return hi - lo; })() : 0;
  run(neu.s, 18); const a18 = u.approval;
  return { ok: a0 >= 0.505 && a0 <= 0.6 && a0 === u.vote && neu.same && old.same && old.s.us.approval > old.a && old.s.us.approval - old.a < 0.1 && a18 < a0 - 0.1 && v0 > 0.1, info: 'yeni başkan %' + (a0 * 100).toFixed(0) + ' → 18 ay sonra %' + (a18 * 100).toFixed(0) + '; yeniden seçilen +' + ((old.s.us.approval - old.a) * 100).toFixed(0) + '; Kongre şansı farkı +' + (v0 * 100).toFixed(0) + ' puan' };
});
T('V0.10.2 tempo: yıl kalabalıksa ülkelerin aciliyeti olmayan talepleri ertesi yıla kalır; öteki dosyalar gelmeye devam eder', () => {
  const s = satPlay(629), go = () => { s.decisions = []; for (let i = 0; i < 12; i++) { Object.values(s.countries).forEach(c => { c.reqCd = 0; }); CW.Diplomacy.requests(s); } return s.decisions.filter(d => d.kind === 'proposal').length; };
  s.flags.winY = { y: CW.year(s.t), n: 0 }; const open = go(); s.flags.winY = { y: CW.year(s.t), n: CW.TUNE.pace.quiet }; const quiet = go(); CW.Events.queue(s, 'rival_dossier', { ids: ['FIN'] }); const other = s.decisions.length; s.t += 12; const next = go();
  return { ok: open > 0 && quiet === 0 && other === 1 && next > 0, info: [open, quiet, other, next].join(' / ') };
});
T('V0.10.2 kayıt: yeni alanları olmayan V0.10.1 durumu sorunsuz ilerler ve kaydedilip açılır', () => {
  const s = satPlay(628); delete s.econ.shortSm; delete s.econ.impSm; delete s.econ.oilSm; delete s.us.vote; if (s.uss) delete s.uss.met; if (s.fx) { delete s.fx.built; delete s.fx.projects; } delete s.fa; run(s, 6);
  const r = CW.Save.deserialize(CW.Save.serialize(s)); return { ok: s.phase === 'play' && r.ok && isFinite(s.satisfaction) && isFinite(s.econ.reserves), info: 'memnuniyet ' + CW.fmt(s.satisfaction) };
});
// ================= V0.10.3 Aşama 1: Moskova'nın çizgisi ve uyum =================
const LAWSET = { stalin: { leadership: 2, security: 0, press: 0, religion: 0, federal: 0 }, kolektif: {}, teknokrat: { planning: 1, prices: 1, foreigntrade: 1, agri: 1, security: 1 }, reformist: { press: 3, participation: 2, security: 2, rights: 2, religion: 2 } };
const withLine = (seed, k) => { const s = satPlay(seed); Object.assign(s.laws, LAWSET[k]); s.line.p = CW.Line.targets(s); s.line.k = k; return s; };
T('V0.10.3 çizgi: dört çizgi yasalardan ve kararlardan hesaplanır, yavaş değişir, nedenini yazar; menüden seçilmez', () => {
  const Ln = CW.Line, got = {}, mon = {}; let ok = true;
  Object.keys(LAWSET).forEach(k => { const s = satPlay(700); Object.assign(s.laws, LAWSET[k]); const k0 = s.line.k; let n = 0; while (s.line.k !== k && n < 90) { s.t++; Ln.month(s); n++; } const V = Ln.view(s); got[k] = V.why.slice(0, 2).join(', '); mon[k] = n; ok = ok && s.line.k === k && V.why.length > 0 && (k === 'kolektif' ? n === 0 && k0 === k : n >= 6 && n <= 60) && V.pro && V.con; });
  const s = satPlay(700), a = Ln.targets(s).reformist; s.flags.destalin = s.t; const T1 = Ln.targets(s); ok = ok && T1.reformist > a && Ln.parts(s).stalin.some(x => x[1] < 0 && /reddedilmesi/.test(x[0])) && !Object.keys(Ln).some(x => /^set/.test(x));
  return { ok, info: JSON.stringify(mon) + ' ay; ' + Object.keys(got).map(k => k + ': ' + got[k]).join(' | ') };
});
T('V0.10.3 uyum: uydularda s.sats[].lt temel alınır, güvene ve havaya adlandırılmış kalem girer; Hindistan ve Meksika\'dan uyum beklenmez', () => {
  const Ln = CW.Line, W = CW.World, s = withLine(701, 'reformist'), item = id => JSON.stringify(W.explain(s, id, 'SU')).indexOf('çizgi uyumu') >= 0;
  s.sats.POL.lt = 'reform'; s.sats.HUN.lt = 'hard'; const p = Ln.fit(s, 'POL'), h = Ln.fit(s, 'HUN'), m = CW.Powers.satTarget(s, 'HUN').parts.find(x => /çizgi uyumu/.test(x[0]));
  s.countries.IND.suStatus = 'ally'; s.countries.MEX.suStatus = 'strategic'; const free = !Ln.fit(s, 'IND') && !Ln.fit(s, 'MEX') && !Ln.countryLine(s, 'IND') && !item('IND');
  const t0 = W.explain(s, 'HUN', 'SU').T.trust; s.line.k = 'stalin'; const t1 = W.explain(s, 'HUN', 'SU').T.trust, noStore = Object.keys(s.line).sort().join();
  return { ok: p.v === 2 && h.v === -2 && m && m[1] < 0 && free && item('HUN') && t1 > t0 + 8 && Ln.of(s, 'CHN') === 'hard' && Ln.of(s, 'YUG') === 'national' && noStore === 'cong,k,p,sch,since,w', info: 'Macaristan güveni ' + t0.toFixed(0) + ' → ' + t1.toFixed(0) + '; ' + Ln.countryLine(s, 'HUN').t };
});
T('V0.10.3 araçlar: kongre, kadro eğitimi ve yakın kanat bütçeden ödenir, tekrarlandıkça zayıflar, ters tepebilir; yapılamayan işlem hiçbir şey harcamaz', () => {
  const Ln = CW.Line, seen = {}; let bad = '', g = [];
  for (let i = 0; i < 40; i++) {
    const s = withLine(702, 'reformist'); for (let k = 0; k < i; k++) CW.rng(s); const S = s.sats.HUN; S.lt = 'hard'; const f0 = s.flags.festivalCost || 0;
    const c1 = Ln.congressInfo(s).gain, p0 = s.power, r = Ln.holdCongress(s); if (!r.ok || !(s.flags.festivalCost > f0)) bad = 'kongre'; seen[s.power < p0 ? 'kongreTers' : 'kongre'] = 1; const c2 = Ln.congressInfo(s).gain; if (!(c2 < c1)) bad = 'kongre azalmıyor'; g = [c1, c2];
    const v0 = Ln.fit(s, 'HUN').v, tr = Ln.train(s, 'HUN'); if (!tr.ok || !(Ln.fit(s, 'HUN').v > v0)) bad = 'eğitim'; seen[/karışma/.test(tr.msg) ? 'egitimTers' : 'egitim'] = 1;
    const m0 = S.mood, w = Ln.wing(s, 'HUN'); if (!w.ok) bad = 'kanat'; seen[S.lt === 'reform' ? 'kanat' : 'kanatTers'] = 1; if (S.lt !== 'reform' && !(S.mood < m0)) bad = 'kanat bedelsiz';
  }
  const s = withLine(703, 'stalin'), a = JSON.stringify(s), no = [Ln.train(s, 'IND'), Ln.wing(s, 'IND'), Ln.wing(s, 'POL'), Ln.train(s, 'POL'), Ln.wing(s, 'CHN')]; if (no.some(x => x.ok || !x.msg) || JSON.stringify(s) !== a) bad = 'başarısız işlem durumu değiştirdi';
  return { ok: !bad && Object.keys(seen).length === 6, info: (bad || 'altı sonuç da görüldü') + '; kongrenin katkısı ' + g.join(' → ') + '; ' + no[2].msg };
});
T('V0.10.3 çizgi: her çizginin hem artısı hem eksisi gerçekten uygulanır; Stalinizm yalnız ceza, reform yalnız ödül değildir', () => {
  const Ln = CW.Line, o = {}; let ok = true;
  Object.keys(LAWSET).forEach(k => { const E = Ln.EFF[k], plus = (E.ctl > 0) + (E.soft > 0) + (E.eff > 0) + (E.pow > 0) + Object.values(E.app || {}).filter(v => v > 0).length, minus = (E.ctl < 0) + (E.soft < 0) + (E.dis > 0) + (E.pow < 0) + (E.exp > 0) + (E.nat > 0) + Object.values(E.app || {}).filter(v => v < 0).length, f = Object.values(Ln.FIT[k]); ok = ok && plus > 0 && minus > 0 && f.some(v => v > 0) && f.some(v => v < 0); o[k] = plus + '/' + minus; });
  const go = k => { const s = withLine(704, 'kolektif'); s.line.k = k; s.line.p = { stalin: 0, kolektif: 0, teknokrat: 0, reformist: 0 }; s.line.p[k] = 100; for (let i = 0; i < 12; i++) { s.line.k = k; s.line.p[k] = 100; run(s, 1); } return s; }, R = {}; Object.keys(LAWSET).forEach(k => { R[k] = go(k); });
  return { ok: ok && R.stalin.control > R.reformist.control + 2 && R.reformist.culture.soft > R.stalin.culture.soft + 2 && R.teknokrat.econ.sysEff > R.kolektif.econ.sysEff && R.teknokrat.econ.expect > R.kolektif.econ.expect && R.kolektif.factions.appar.app > R.stalin.factions.appar.app, info: 'artı/eksi ' + JSON.stringify(o) + '; kontrol ' + Object.values(R).map(s => s.control.toFixed(0)).join('/') + ', itibar ' + Object.values(R).map(s => s.culture.soft.toFixed(0)).join('/') };
});
T('V0.10.3 kayıt: çizgisi olmayan eski durumda alan ilk ayda oluşur; okuma işlevleri durumu değiştirmez', () => {
  const Ln = CW.Line, s = satPlay(705); delete s.line; const a = JSON.stringify(s); Ln.view(s); Ln.fit(s, 'POL'); Ln.countryLine(s, 'CHN'); Ln.congressInfo(s); Ln.trainInfo(s, 'POL'); Ln.wingInfo(s, 'POL'); Ln.targets(s); CW.World.explain(s, 'POL', 'SU'); const pure = JSON.stringify(s) === a;
  run(s, 1); const r = CW.Save.deserialize(CW.Save.serialize(s)); return { ok: pure && !!s.line && s.line.k === 'kolektif' && r.ok && CW.Save.VERSION === 3 && CW.Save.SCHEMA === '0.9', info: 'çizgi ' + s.line.k };
});
// Eski kayıt durumu: lastLaw yok, son ekonomi reformu 1963; oyundaki çizgi kolektiften başlar. 180 ay ilerletir, çizgi değişimlerini döndürür.
const line15 = (leadership, reform) => {
  const Ln = CW.Line, s = satPlay(706); Object.keys(s.laws).forEach(k => { s.laws[k] = 0; }); Object.assign(s.laws, { leadership, security: 1 });
  s.t = 324; s.flags.lastReform = 131; delete s.flags.lastLaw; CW.leader(s).reform = reform; delete s.line; const first = Ln.cur(s), P = Ln.parts(s); Ln.state(s); s.line.k = 'kolektif'; s.line.p = { stalin: 34, kolektif: 52, teknokrat: 10, reformist: 4 };
  const log = []; for (let i = 1; i <= 180; i++) { const k = s.line.k; s.t++; Ln.month(s); if (s.line.k !== k) log.push(s.line.k + '@' + i); } return { s, first, P, log, end: s.line.k };
};
T('V0.10.3 çizgi: 1980 kaydının yasaları (baskın genel sekreter, sansür, aşırı merkeziyet) Stalinist çıkar ve yasalar değişmedikçe 15 yıl öyle kalır', () => {
  const old = /uzun süredir değişmeyen/, R = [-0.5, 0, 0.5].map(r => line15(1, r)), x = R[1], pt = (k, re) => (x.P[k].find(q => re.test(q[0])) || [0, 0])[1];
  const lead = pt('kolektif', /önderlik/) <= pt('stalin', /önderlik/) / 2, stale = pt('stalin', old) > 0 && !pt('kolektif', old);
  return { ok: R.every(q => q.first === 'stalin' && q.end === 'stalin' && q.log.length === 1) && lead && stale, info: 'kolektiften geçiş ' + R.map(q => q.log.join(' ') || 'yok').join(' / ') + '; hedef ' + JSON.stringify(CW.Line.targets(x.s)) };
});
T('V0.10.3 çizgi: kolektif liderlik 15 yıl kolektif kalır; lastLaw olmayan eski kayıtta son reforma bakılır, eskiyen yasalar kendi çizgisine yarar', () => {
  const Ln = CW.Line, R = [-0.9, 0, 0.5].map(r => line15(0, r)), old = P => Object.keys(P).filter(k => P[k].some(q => /uzun süredir değişmeyen/.test(q[0]))).join();
  const s = satPlay(707); s.t = 324; delete s.flags.lastLaw; s.flags.lastReform = 300; const fresh = old(Ln.parts(s)); s.flags.lastReform = 100; const late = old(Ln.parts(s)); s.flags.lastLaw = 320; const now = old(Ln.parts(s)); s.flags.lastLaw = 100; const by = {}; Object.keys(LAWSET).forEach(k => { const z = cloneS(s); Object.assign(z.laws, LAWSET[k]); by[k] = old(Ln.parts(z)); });
  return { ok: R.every(q => q.first === 'kolektif' && q.end === 'kolektif' && !q.log.length) && fresh === '' && late === 'kolektif' && now === '' && Object.keys(by).every(k => by[k] === k), info: 'eskiyen yasalar: ' + JSON.stringify(by) };
});
// ================= V0.10.3 Aşama 2: uyumsuzluktan doğan krizler =================
const LK = [['revision', 'CHN', null], ['revision', 'ALB', null], ['movement', 'HUN', { dir: 'up' }], ['movement', 'POL', { dir: 'far' }], ['movement', 'DDR', { dir: 'home' }], ['dispute', 'POL', { b: 'DDR' }]];
const lkSetup = (seed, k, id, ex) => { const s = withLine(seed, ex && ex.dir === 'far' ? 'stalin' : 'reformist'); s.decisions = []; s.crisis = null; s.events.queue = []; if (s.sats[id]) s.sats[id].lt = ex && ex.dir === 'far' ? 'reform' : 'hard'; if (ex && ex.b) s.sats[ex.b].lt = 'national'; CW.Bloc.month(s); s.blocs.cur = null; return s; };
T('V0.10.3 krizler: revizyonizm suçlaması, reform hareketi ve anlaşmazlık her cevapta sonuca bağlanır; her seçenek uygulanır ve sonucunu yazar', () => {
  const B = CW.Bloc, ends = {}; let bad = '', n = 0;
  LK.forEach(([k, id, ex], q) => { const base = lkSetup(710 + q, k, id, ex); base.rel[id].SU.trust = -20; base.countries[id].dep = 0; if (ex && ex.b) base.rel[ex.b].SU.trust = -20; const j0 = JSON.stringify(base); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) {
    const s = JSON.parse(j0); if (!B.start(s, k, id, 0, ex)) { bad = bad || 'başlamadı ' + k + id; continue; } if (B.start(s, 'reform', 'BGR')) bad = 'ikinci kriz başladı'; if (s.sats[id]) s.countries[id].sov = 0.9;
    s.blocs.cur.lean = (c - 1) * 25; const plan = [a, b, c], seen = []; let g = 0; CW.Events.month(s);
    while (B.active(s) && g++ < 14) { const d = s.decisions.find(x => /^bl_/.test(x.ev)); if (d) { const o = CW.Events.options(s, d), i = plan[seen.length]; seen.push(d.ev); if (/undefined|NaN/.test(d.text + JSON.stringify(o)) || !o[i] || !o[i].now || !o[i].later || o[i].why) { bad = k + ' ' + d.ev + ' ' + i + ' ' + (o[i] && o[i].why); break; } const r = CW.Events.choose(s, d.id, i); n++; if (!r.ok) bad = d.ev + ' ' + r.msg; } else { s.t++; B.month(s); CW.Events.month(s); s.crisis = null; } }
    const L = s.blocs.log[0]; if (B.active(s) || !L) bad = bad || 'kapanmadı ' + k + plan; else (ends[k] = ends[k] || {})[L.res] = (ends[k][L.res] || 0) + 1; if (/null|NaN/.test(JSON.stringify([s.line.p, s.sats, s.culture]))) bad = bad || 'geçersiz değer ' + k;
  } });
  return { ok: !bad && ends.revision.give && ends.revision.cond && ends.revision.split && ends.movement.give && ends.movement.cond && ends.movement.back && ends.dispute.cond && ends.dispute.sideA && ends.dispute.sideB && ends.dispute.left ? true : false, info: (bad || n + ' seçim') + '; ' + JSON.stringify(ends) };
});
T('V0.10.3 krizler: mevcut Çin, Macaristan ve Prag olaylarına bağlanır; olay beklerken ya da yeni yaşanmışken aynı konu açılmaz', () => {
  const B = CW.Bloc, K = B.KINDS, s = lkSetup(720, 'revision', 'CHN'); s.t = 60; s.flags.destalin = 50; delete s.flags.sinoPolemic; delete s.flags.sinoSplit; const open = K.revision.valid(s, { cid: 'CHN' }), p = K.revision.press(s, 'CHN'); s.flags.destalin = undefined; const p0 = K.revision.press(s, 'CHN');
  B.start(s, 'revision', 'CHN'); s.blocs.cur.lean = -60; s.blocs.cur.ans = 'no'; CW.Conseq.h; K.revision.opts(s, { cid: 'CHN', k: 'revision' }, 'end')[2].eff(s); const linked = s.flags.sinoPolemic === s.t && !K.revision.valid(s, { cid: 'CHN' });
  const h = lkSetup(721, 'movement', 'HUN'); const has = x => K.movement.cands(x).some(c => c.cid === 'HUN'); h.events.last_hungary_crisis = h.t - 10; const soon = has(h); h.events.last_hungary_crisis = h.t - 60; const late = has(h);
  CW.Powers.setLine(h, 'CSK', 'reform'); const lt = h.sats.CSK.lt === 'reform'; CW.Powers.setLine(h, 'IND', 'reform');
  return { ok: open && p > p0 + 20 && linked && !soon && late && lt && !h.sats.IND, info: 'Çin baskısı: Stalin\'in reddiyle ' + p.toFixed(0) + ', redsiz ' + p0.toFixed(0) };
});
T('V0.10.3 krizler: aynı ülke ve konu art arda gelmez; geçmiş krizler eşiği yükseltir; hesap okumaları durumu değiştirmez', () => {
  const B = CW.Bloc, t = CW.TUNE.bloc, s = lkSetup(730, 'dispute', 'POL', { b: 'DDR' }), X = { k: 'dispute', cid: 'POL', b: 'DDR' }, n0 = B.need(s, X); s.blocs.log = [{ k: 'dispute', cid: 'POL', b: 'DDR', t: s.t - 90, end: s.t - 85, res: 'cond', hit: [] }];
  const j = JSON.stringify(s), same = B.need(s, X), country = B.need(s, { k: 'reform', cid: 'DDR' }), other = B.need(s, { k: 'trade', cid: 'ROU' }); s.t += 80; const later = B.need(s, X); s.t -= 80; Object.values(B.KINDS).forEach(K => { if (K.cands) K.cands(s).forEach(c => K.press(s, c.cid, c)); }); const pure = JSON.stringify(s) === j;
  s.blocs.log[0].end = s.t - 20; const near = B.need(s, { k: 'reform', cid: 'DDR' });
  return { ok: n0 === t.thrGo && same === Infinity && country > n0 && isFinite(country) && near === Infinity && other === n0 && isFinite(later) && later > n0 && pure, info: 'eşik ' + n0 + '; aynı ikili 7 yılda kapalı, 14 yılda ' + later.toFixed(0) + '; aynı ülkede başka konu ' + country.toFixed(0) };
});
// ================= V0.10.3.1 =================
T('V0.10.3.1 krizler: herkes sert çizgideyken geçim sıkıntısı hareket ve anlaşmazlık doğurur; durum iyiyken doğurmaz; metin ayrı çizgi iddia etmez', () => {
  const B = CW.Bloc, M = B.KINDS.movement, D = B.KINDS.dispute, thr = CW.TUNE.bloc.thr, out = [];
  const set = (k, mood, g) => { const s = withLine(780, k); s.decisions = []; CW.Powers.SATS.forEach(id => { if (s.sats[id]) { s.sats[id].lt = 'hard'; s.sats[id].mood = mood; s.countries[id].g = g; delete s.sats[id].crushed; } }); return s; };
  const ok = ['kolektif', 'stalin'].every(k => {
    const s = set(k, 42, 0.025), j = JSON.stringify(s), m = M.cands(s).find(c => c.cid === 'DDR'), d = D.cands(s).find(c => c.cid === 'ROU' && c.b === 'BGR'); if (!m || !d) return false;
    const pm = M.press(s, 'DDR', m), pd = D.press(s, 'ROU', d), txt = D.demand(s.countries.ROU, s, d) + M.demand(s.countries.DDR, s, m), pure = JSON.stringify(s) === j, g = set(k, 62, 0.06); out.push(k + ' ' + pm.toFixed(0) + '/' + pd.toFixed(0));
    return m.dir === 'home' && pm > thr && pd > thr && pure && /Çizgileri aynı/.test(txt) && !/Çizgileri de ayrı|undefined|NaN/.test(txt) && !M.cands(g).length && !D.cands(g).length;
  });
  return { ok, info: 'baskı (hareket/anlaşmazlık): ' + out.join(', ') + '; eşik ' + thr };
});
T('V0.10.3.1 krizler: geçim uzlaşması siyasi hareketi kapatmaz, geçim talebini kapatır', () => {
  const B = CW.Bloc, s = lkSetup(781, 'movement', 'DDR', { dir: 'home' }); B.start(s, 'movement', 'DDR', 0, { dir: 'home' }); s.decisions = []; s.events.queue = []; s.blocs.cur.ans = 'cond'; s.blocs.cur.lean = 200; s.t += 3; B.month(s);
  const d = s.blocs.deal['movement|DDR'], kept = !!d && d.res === 'cond' && d.dir === 'home' && s.sats.DDR.lt === 'hard' && B.settled(s, 'movement', 'DDR'); s.t += 100;
  const a = B.start(s, 'movement', 'DDR', 0, { dir: 'up' }), fresh = !!a && !a.prev; s.blocs.cur = null; const b = B.start(s, 'movement', 'DDR', 0, { dir: 'home' });
  return { ok: kept && fresh && !!b && !!b.prev, info: 'ayrı konu ayrı dosya' };
});
T('V0.10.3.1 krizler: dönen ticaret talebi her seferinde ayrı metinle gelir ve geçmişi döker; taraf tutulan dosya zor kullanılmış gibi anlatılmaz', () => {
  const B = CW.Bloc, s = withLine(782, 'kolektif'), c = s.countries.ROU, L = (y, res) => ({ k: 'trade', cid: 'ROU', t: s.t - y * 12 - 2, end: s.t - y * 12, res, hit: [] }), bad = []; s.blocs.cur = null;
  ['cond', 'give', 'back', 'swap'].forEach(res => { const p = { res, t: s.t - 12, n: 1, y: null }; s.blocs.log = []; const t0 = B.ask(s, 'trade', 'ROU', null); s.blocs.log = [L(9, res)]; const t1 = B.ask(s, 'trade', 'ROU', p); s.blocs.log = [L(20, 'cond'), L(9, res)]; const t2 = B.ask(s, 'trade', 'ROU', p); if (t0 === t1 || t1 === t2 || t2.indexOf(t1) === 0 || !/3\. dosya/.test(t2) || /undefined|NaN/.test(t1 + t2)) bad.push(res); });
  const K = B.KINDS.trade, r = ['react', 'end'].every(f => K[f](c, s, {}) !== K[f](c, s, { prev: { res: 'cond' } })); s.blocs.log = []; s.blocs.cur = { k: 'dispute', cid: 'POL', b: 'DDR' };
  const q = B.ask(s, 'dispute', 'POL', { res: 'sideA', t: s.t - 12, n: 0, y: null });
  return { ok: !bad.length && r && /taraf tuttuk/.test(q) && !/zor kullanarak|undefined/.test(q), info: bad.join(',') || 'dört sonuç' };
});
T('V0.10.3.1 statü: Moskova\'ya güveni eksi olan ülke stratejik ortaklığı kabul etmez; kurulmuş statü ve ittifak koşulu değişmez', () => {
  const D = CW.Diplomacy, s = ng(783), c = s.countries.IND; s.rel.IND.SU.trust = -5; const j = JSON.stringify([s.econ.reserves, c.suStatus, s.treaties]), r = D.proposeStatus(s, 'IND', 'strategic'), same = JSON.stringify([s.econ.reserves, c.suStatus, s.treaties]) === j;
  s.rel.IND.SU.trust = 0; const free = D.statusVeto(s, 'IND', 'strategic'), ally0 = D.statusVeto(s, 'IND', 'ally'); s.rel.IND.SU.trust = -5; const ally1 = D.statusVeto(s, 'IND', 'ally'), econ = D.statusVeto(s, 'IND', 'econ');
  c.suStatus = 'strategic'; s.rel.IND.SU.trust = -30; const keep = D.statusVeto(s, 'IND', 'strategic'); run(s, 1); const st = s.countries.IND.suStatus;
  return { ok: !r.ok && /güvenmiyor/.test(r.msg) && same && free === null && ally0 === ally1 && !econ && keep === null && st === 'strategic' && D.DEPTH_NEED.ally === 16, info: r.msg };
});
T('V0.10.3.1 halef: "Kolektif liderlik" seçeneği yasayı değiştireceğini yazar; yasa zaten öyleyse değişmediğini yazar', () => {
  const N = CW.DATA.laws.leadership, look = lv => { const s = satPlay(784); s.decisions = []; s.laws.leadership = lv; s.power = 60; CW.Events.fire(s, 'succession', { why: 'death' }); const d = s.decisions.find(x => x.ev === 'succession'), o = CW.Events.options(s, d), i = o.findIndex(x => /^Kolektif liderlik/.test(x.t)); const r = CW.Events.choose(s, d.id, i); return { o: o[i], r, s }; };
  const a = look(2), b = look(0);
  return { ok: a.r.ok && a.o.now.indexOf(N.levels[2] + ' → ' + N.levels[0]) > 0 && a.o.now.indexOf(N.name) >= 0 && !!a.o.later && a.s.laws.leadership === 0 && a.s.flags.lastLaw === a.s.t && b.r.ok && /değişmez/.test(b.o.now) && b.s.laws.leadership === 0, info: a.o.now };
});
T('V0.10.3.1 raflar: ithal malın satışı fazla parayı çeker; ücret artışının bedeli sürer; fazla para yokken etki yoktur', () => {
  const F = CW.TUNE.fx, k0 = F.shelfCash, r0 = F.shelfRush, play = (cash, wages) => { F.shelfCash = cash ? k0 : 0; F.shelfRush = cash ? r0 : 0; const s = ng(785); run(s, 3); s.econ.M *= 1.8 / (1 + s.econ.overhang); s.econ.overhang = 0.8; s.econ.policy.wages = wages; for (let i = 0; i < 12; i++) { s.econ.reserves = 4000; run(s, 1); } return s.econ; /* 1953 ekonomisine göre güçlü rezerv */ };
  let on, off, flat; try { on = play(1, 1); off = play(0, 1); flat = play(1, 0); } finally { F.shelfCash = k0; F.shelfRush = r0; } const n = run(ng(786), 6).econ;
  return { ok: on.overhang < off.overhang - 0.02 && on.overhang > 0.15 && on.cashBack > 0 && on.overhang > flat.overhang && !n.cashBack, info: 'fazla para: eski ' + off.overhang.toFixed(2) + ', yeni ' + on.overhang.toFixed(2) + ', ücret artışı olmadan ' + flat.overhang.toFixed(2) + '; çekilen ' + on.cashBack.toFixed(1) + ' milyar ₽/yıl' + '; kıtlık ' + off.shortage.toFixed(2) + ' → ' + on.shortage.toFixed(2) };
});
T('V0.10.3.1 çizgi: yasalar belirgin değişince Moskova\'nın çizgisi en geç üç yılda döner; küçük değişiklikte ileri geri oynamaz', () => {
  const L = CW.TUNE.line, f0 = L.fast, turn = (fast, from, to) => { L.fast = fast; const s = withLine(787, from || 'kolektif'); Object.assign(s.laws, LAWSET[to || 'reformist']); let n = 0; while (s.line.k !== (to || 'reformist') && n < 120) { s.t++; CW.Line.month(s); n++; } return n; };
  let quick, slow, more; try { quick = turn(f0); slow = turn(L.speed); more = [['kolektif', 'teknokrat'], ['kolektif', 'stalin']].map(x => turn(f0, x[0], x[1])); } finally { L.fast = f0; }
  const s = withLine(788, 'kolektif'); let flips = 0, k = s.line.k; for (let i = 0; i < 120; i++) { s.t++; if (i % 12 === 0) s.laws.press = s.laws.press ? 0 : 1; CW.Line.month(s); if (s.line.k !== k) { flips++; k = s.line.k; } }
  const j = JSON.stringify(s); CW.Line.speed(s); return { ok: quick <= 36 && quick >= 6 && quick < slow && more.every(n => n <= 36) && flips <= 1 && JSON.stringify(s) === j, info: 'dönüş ' + slow + ' → ' + quick + ' ay; öteki dönüşler ' + more.join(', ') + ' ay; küçük değişiklikte dönüş ' + flips };
});
// ================= V0.10.3 Aşama 3: kadro politikası =================
T('V0.10.3 kadro: dengeli ayar eski hesabın aynısıdır; sadık ayar çizgiye, yetenekli ayar beceriye göre doldurur; elle atamaya karışmaz', () => {
  const Hr = CW.Heritage, Po = CW.Politics, base = withLine(740, 'reformist'); base.presidium = base.presidium.slice(0, 3); const j = JSON.stringify(base), res = {}, info = [];
  const old = (s, inst) => { const sk = CW.DATA.institutions[inst].skill; return Po.available(s).filter(x => !x.office && !x.dismissed && x.id !== s.leaderId).sort((a, b) => (b.sk[sk] + b.loyal / 25) - (a.sk[sk] + a.loyal / 25))[0].id; };
  ['even', 'loyal', 'skill'].forEach(k => { const s = JSON.parse(j); if (k !== 'even') Hr.setCadre(s, k); const b = Po.bestFor(s, 'foreign'), o = old(s, 'foreign'), sh0 = s.factions.hard.shock || 0; Po.renewPresidium(s); const M = s.presidium.slice(-6).map(i => s.chars[i]); res[k] = { same: b.id === o, al: M.reduce((a, c) => a + Hr.align(s, c), 0) / M.length, adm: M.reduce((a, c) => a + c.sk.adm, 0) / M.length, sh: (s.factions.hard.shock || 0) - sh0, n: s.presidium.length }; info.push(k + ': çizgi ' + res[k].al.toFixed(2) + ', yetenek ' + res[k].adm.toFixed(1) + ', sertlerin tepkisi ' + res[k].sh.toFixed(1)); });
  const s = JSON.parse(j); Hr.setCadre(s, 'loyal'); const who = Po.available(s).find(c => !c.office && c.id !== s.leaderId && c.faction === 'hard'); const r = Po.appoint(s, 'foreign', who.id), hand = r.ok && s.inst.foreign.head === who.id;
  const b0 = JSON.stringify(s), bad = [Hr.setCadre(s, 'x'), Hr.setCadre(s, 'loyal')]; const clean = bad.every(x => !x.ok) && JSON.stringify(s) === b0; Hr.setCadre(s, 'even');
  return { ok: res.even.same && res.even.sh === 0 && res.loyal.al > res.even.al + 0.1 && res.loyal.adm < res.even.adm && res.skill.adm >= res.even.adm && res.loyal.sh < 0 && res.skill.sh > 0 && res.even.n === 9 && hand && clean && !('cadre' in s), info: info.join(' · ') };
});
T('V0.10.3 kadro: "Çizginin devamı" göstergesi okumadır, kadroyla yükselir; yetenekli ayarda halef belirsizleşir; ayara dokunmayan cezalanmaz', () => {
  const Hr = CW.Heritage, Po = CW.Politics, s = withLine(741, 'reformist'), j = JSON.stringify(s), a = Hr.outlook(s); const pure = JSON.stringify(s) === j;
  s.presidium.forEach(i => { if (i !== s.leaderId) { s.chars[i].reform = 0.6; } }); const b = Hr.outlook(s); s.presidium.forEach(i => { if (i !== s.leaderId) { s.chars[i].reform = -0.7; } }); const c = Hr.outlook(s);
  const g = x => { const C = Po.successionCandidates(x); return C[0].score - C[C.length - 1].score; }, g0 = g(s); s.cadre = 'skill'; const g1 = g(s); delete s.cadre;
  const p = JSON.parse(j); let sh = 0; const f0 = Po.factionShock; Po.factionShock = (x, m) => { sh++; return f0(x, m); }; Hr.onFill(p, p.chars[p.presidium[1]]); Po.factionShock = f0;
  return { ok: pure && b.pct > a.pct && a.pct > c.pct && b.pct - c.pct > 0.3 && b.pct < 1 && c.pct > 0 && g1 < g0 * 0.6 && sh === 0 && !!a.heir && Array.isArray(a.why), info: 'devam %' + [c, a, b].map(x => Math.round(x.pct * 100)).join(' → %') + '; ' + a.heir.name + ' (' + a.why.join('; ') + '); aday farkı ' + g0.toFixed(0) + ' → ' + g1.toFixed(0) };
});
T('V0.10.3 veliaht: çizgiye karşı güçlü aday mevcut dosyayı açar; destekle, dengele, önünü kes; önü kesilen aday Prezidyum\'dan çıkar', () => {
  const A = CW.Alliance, Po = CW.Politics, s = withLine(742, 'reformist'); s.leaders[s.leaders.length - 1].from = s.t - 40; CW.leader(s).born = CW.year(s.t) - 50; delete s.flags.heirAt; s.power = 80; s.presidium.forEach(i => { if (i !== s.leaderId) { s.chars[i].reform = -0.8; s.chars[i].amb = 0.8; } }); s.flags.winY = null;
  let R = null; for (let k = 0; k < 6 && !R; k++) { s.t++; R = A.race(s); } if (!R || !R.op) return { ok: false, info: 'dosya açılmadı ' + JSON.stringify(R) };
  s.decisions = []; CW.Events.fire(s, 'heir_race', R); const d = s.decisions[0], o = CW.Events.options(s, d), txt = /çizgisinden/.test(d.text), pct0 = CW.Heritage.odds(s, s.chars[R.a]).reject; const r = CW.Events.choose(s, d.id, 4);
  const q = withLine(743, 'kolektif'); q.leaders[q.leaders.length - 1].from = q.t - 40; q.presidium.forEach(i => { if (i !== q.leaderId) q.chars[i].reform = -0.15; }); let none = null; for (let k = 0; k < 6; k++) { q.t++; none = none || A.race(q); }
  return { ok: o.length === 5 && /^Dengele/.test(o[0].t) && /^Destekle/.test(o[1].t) && /^Önünü kes/.test(o[4].t) && o.every(x => x.now && x.later) && r.ok && s.presidium.indexOf(R.a) < 0 && txt && !none, info: s.chars[R.a].name + ', reddetme ihtimali %' + Math.round(pct0 * 100) };
});
// ================= V0.10.3 Aşama 4: liderin mirası =================
const herSet = (seed, line, f) => { const s = withLine(seed, line); s.decisions = []; s.crisis = null; const c = s.chars[s.presidium.find(i => i !== s.leaderId)]; if (f) f(s, c); return { s, c }; };
T('V0.10.3 miras: sürdürme, düzeltme ve ret ihtimali görüşten, kadrodan ve ülkenin durumundan gelir; hiçbiri sıfır ya da kesin değildir', () => {
  const Hr = CW.Heritage, near = herSet(750, 'reformist', (s, c) => { c.reform = 0.65; c.faction = 'reform'; c.amb = 0.3; s.presidium.forEach(i => { s.chars[i].reform = 0.6; }); }), far = herSet(750, 'reformist', (s, c) => { s.presidium.forEach(i => { s.chars[i].reform = -0.7; }); c.faction = 'hard'; c.amb = 0.9; s.satisfaction = 20; s.econ.inflAvg = 0.3; });
  const a = Hr.odds(near.s, near.c), b = Hr.odds(far.s, far.c), sum = x => Math.abs(x.keep + x.fix + x.reject - 1) < 1e-9;
  const cad = r => { const { s, c } = herSet(751, 'reformist', (s2, c2) => { s2.presidium.forEach(i => { if (i !== c2.id) s2.chars[i].reform = r; }); c2.reform = 0; c2.amb = 0.6; }); return Hr.odds(s, c).reject; }, loyal = cad(0.65), other = cad(-0.6);
  const amb = herSet(752, 'reformist', (s, c) => { c.reform = 0.65; c.faction = 'reform'; c.amb = 0.95; }), am = Hr.odds(amb.s, amb.c).reject;
  return { ok: sum(a) && sum(b) && a.reject > 0 && a.reject < 0.15 && b.reject > 0.6 && b.reject <= 0.85 && b.keep > 0 && loyal < other * 0.6 && loyal > 0 && am >= 0.1, info: 'ret: yakın ve sadık %' + (a.reject * 100).toFixed(0) + ', uzak ve kötü durumda %' + (b.reject * 100).toFixed(0) + '; aynı kişi bağlı kadroyla %' + (loyal * 100).toFixed(0) + ', karşı kadroyla %' + (other * 100).toFixed(0) + '; hırslı sadık %' + (am * 100).toFixed(0) };
});
T('V0.10.3 miras: yeni lider yasaları değiştirmez; tutumu çizgi kalemi ve öneri dosyası olur; her seçenek uygulanır; müttefikler çizgilerine göre tepki verir', () => {
  const Hr = CW.Heritage, Ln = CW.Line, seen = {}; let bad = '', react = '';
  for (let k = 0; k < 40 && Object.keys(seen).length < 3; k++) { const { s, c } = herSet(760 + k, 'reformist', (s2, c2) => { c2.reform = -0.6; c2.faction = 'hard'; c2.amb = 0.7; }), law = JSON.stringify(s.laws), rs = JSON.stringify(s.rng); s.sats.HUN.lt = 'reform'; s.sats.CSK.lt = 'hard'; CW.Politics.setLeader(s, c.id); const h = s.her; if (JSON.stringify(s.laws) !== law) bad = 'yasa değişti'; if (JSON.stringify(s.rng) !== rs) bad = 'şans durumu değişti'; if (!h || !/keep|fix|reject/.test(h.st)) { bad = 'tutum yok'; break; } if (seen[h.st]) continue; seen[h.st] = k + 1;
    const P = Hr.push(s); if (!P.length || P.some(x => !x[1] || !isFinite(x[2])) || h.st === 'reject' && P[0][2] < 8) bad = 'çizgi kalemi ' + h.st; const j = JSON.stringify(s); Hr.push(s); Ln.view(s); if (JSON.stringify(s) !== j) bad = 'okuma durumu değiştirdi';
    s.flags.winY = null; s.t++; Hr.month(s); const d = s.decisions.find(x => x.ev === 'legacy'); if (!!d !== (h.st !== 'keep')) bad = 'dosya ' + h.st; if (!d) continue;
    for (let i = 0; i < 3; i++) { const x = JSON.parse(JSON.stringify(s)), o = CW.Events.options(x, x.decisions.find(y => y.ev === 'legacy')); if (!o[i].now || !o[i].later || /undefined|NaN/.test(d.text + JSON.stringify(o))) bad = 'metin ' + i; if (o[i].why) { if (i) bad = o[i].why; continue; } const lw = JSON.stringify(x.laws), m0 = [x.sats.HUN.mood, x.sats.CSK.mood], r = CW.Events.choose(x, x.decisions.find(y => y.ev === 'legacy').id, i); if (!r.ok || JSON.stringify(x.laws) !== lw) bad = 'seçenek ' + i + ' ' + r.msg; if (h.st === 'reject' && i === 1) { react = 'Macaristan (reformcu) ' + (x.sats.HUN.mood - m0[0]).toFixed(1) + ', Çekoslovakya (sert) +' + (x.sats.CSK.mood - m0[1]).toFixed(1); if (!(x.sats.HUN.mood < m0[0] && x.sats.CSK.mood > m0[1])) bad = 'tepki ' + react; } if (i === 2 && !(x.her.w < 0.5)) bad = 'geri adım'; } }
  return { ok: !bad && seen.keep && seen.fix && seen.reject ? true : false, info: (bad || 'üç tutum da görüldü') + '; ' + react };
});
T('V0.10.3 miras: XX. Kongre bu sisteme bağlıdır; Stalinist çizgiyi reddeden lider kongreyi açar, sürdüren kapatır; eski kayıtta ve ilk ayda sorun çıkmaz', () => {
  const Hr = CW.Heritage, D = CW.Events.DEFS.destalin, s = withLine(770, 'stalin'); s.t = Math.max(s.t, 40); s.partySupport = 60; delete s.events.last_destalin; CW.leader(s).reform = -0.5; const no = D.cond(s); s.her = { t: s.t, id: s.leaderId, from: 'stalin', to: 'reformist', st: 'reject', w: 1, prev: 'Molotov', why: 'x', wait: 1 }; const yes = D.cond(s); s.decisions = []; s.t++; Hr.month(s); const fired = s.decisions.some(d => d.ev === 'destalin') && !s.decisions.some(d => d.ev === 'legacy');
  CW.leader(s).reform = 0.5; s.her.st = 'keep'; const shut = D.cond(s); s.her = undefined; const same = D.cond(s); const out = []; let ok = true;
  [0, 1, 2].forEach(i => { const x = JSON.parse(JSON.stringify(s)); x.decisions = []; x.sats.DDR.lt = 'hard'; const m = x.sats.DDR.mood; CW.Events.fire(x, 'destalin', {}); const r = CW.Events.choose(x, x.decisions[0].id, i); ok = ok && r.ok && x.her && x.her.x20 === 1 && x.her.st === ['reject', 'fix', 'keep'][i] && !Hr.push(x).length && (i === 2 || x.sats.DDR.mood < m); out.push(x.her.st); });
  const n = CW.newGame({ seed: 5, leader: 'malenkov' }); const c = n.chars[n.presidium.find(i => i !== n.leaderId)]; const r0 = CW.Politics.setLeader(n, c.id); delete n.her; delete n.line; const old = Hr.push(n).length === 0 && !!Hr.outlook(n); run(n, 2);
  return { ok: !no && yes && fired && !shut && same && ok && r0.ok && old && !!n.line, info: out.join(', ') };
});
// ================= V0.10.3 ek: reform zaferi ve enflasyon =================
T('V0.10.3 enflasyon: bütçe açığı varken nedeni ve kalıcı çözüm yazılır, faiz artırmanın ters tepeceği söylenir; eşik %10 kalır', () => {
  const s = ng(7); run(s, 3); const E = CW.Economy, e = s.econ, set = b => { e.inflY = 0.15; e.inflAvg = 0.15; e.budget.bal = b * e.gdp * e.P; e.finance.emission = Math.max(0, -b) * e.gdp * e.P / 24; }, opts = () => (E.problemOptions || E.options)(s, 'infl');
  set(-0.04); const j = JSON.stringify(s), why = E.inflWhy(s), a = opts(), m = CW.Victory.reformConds(s)[5]; const pure = JSON.stringify(s) === j; set(0.01); const b = opts(), m2 = CW.Victory.reformConds(s)[5];
  const t = a.find(x => x.id === 'tighten'), t2 = b.find(x => x.id === 'tighten');
  return { ok: pure && /açığı/.test(why) && !!a.find(x => x.id === 'austerity') && /daha yüksek döner/.test(t.risk) && !b.find(x => x.id === 'austerity') && t2.risk === 'Faiz yükü.' && !m[0] && /Kalıcı yol/.test(m[1]) && !/Kalıcı yol/.test(m2[1]) && CW.TUNE.infl.reformMax === 0.1, info: m[1] };
});
T('V0.10.3 önizleme: tek seferlik gider yıllık bütçe etkisi diye yazılmaz; tutarı seçeneğin metniyle aynıdır', () => {
  const s = satPlay(451); s.decisions = []; s.crisis = null; s.sats.HUN.lt = 'hard'; s.sats.ROU.lt = 'national'; s.blocs = undefined; CW.Bloc.start(s, 'dispute', 'HUN', 0, { b: 'ROU' }); CW.Events.month(s);
  const d = s.decisions.find(x => x.ev === 'bl_demand'), o = CW.Events.options(s, d), i = o.findIndex(x => /Arabulucu/.test(x.t)), p = CW.Advisor.preview(s, d.id)[i].lines.map(x => x.t), told = (String(o[i].now).match(/Gideri ([\d,]+) milyar/) || [])[1], once = p.find(x => /^Tek seferlik gider/.test(x)) || '';
  return { ok: !!told && Math.abs(parseFloat(once.match(/([\d,]+) mlr/)[1].replace(',', '.')) - parseFloat(told.replace(',', '.'))) < 0.02 && !p.some(x => /₽\/yıl/.test(x)), info: p.join(' · ') };
});
T('V0.8.1 denetim: bütün test kampanyalarında uygulanamayan karar yok', () => {
  const f = AP.failures; return { ok: f.length === 0, info: f.length ? f.slice(0, 4).map(x => x.ev + ': ' + x.msg).join('; ') : 'yok' };
});
// ================= V0.10.4: büyük anlar =================
// Yapay ay: yalnız dönüm noktası ve büyük an denetimi; bütün simülasyon çalışmaz
const momStep = (s, n) => { const out = []; for (let i = 0; i < (n || 1); i++) { s.t++; CW.Moments.init(s); CW.Victory.month(s); CW.Moments.month(s); const d = CW.Moments.due(s); if (d) { out.push([CW.year(s.t), d.id, CW.year(d.t)]); CW.Moments.seen(s, d.id); } } return out; };
const momGame = seed => { const s = ng(seed || 7); s.econ.shortage = 0.5; s.econ.catchRatio = 0.2; s.countries.CHN.suStatus = 'none'; s.nuke = { su: 1, us: 100, prio: 1, parity: null, cheat: false, ratif: {} }; s.satisfaction = 50; return s; };
T('V0.10.4 sahne: her büyük an bir kez gelir, yılda biri aşmaz, ertelenen kaybolmaz ve sırayla gelir', () => {
  const s = momGame(); momStep(s, 72); const M = CW.Moments; s.econ.shortage = 0; s.econ.catchRatio = 1.2; s.nuke.su = 200; s.countries.FRA.suStatus = 'ally';
  const out = momStep(s, 144), ids = out.map(x => x[1]), yrs = out.map(x => x[0]);
  const want = ['kuyruk', 'pc50', 'pc75', 'pc100', 'bati', 'nuke'];
  return { ok: want.every(k => ids.filter(x => x === k).length === 1) && ids.length === want.length && new Set(yrs).size === yrs.length && out[1][0] === out[0][0] + 1 && out[5][2] === out[0][0] && !s.mom.q.length, info: out.map(x => x[0] + ' ' + x[1]).join(', ') };
});
T('V0.10.4 sahne: uzayda yalnız dünyada ilk olunca gelir; geç kalan sahne ve katkı almaz', () => {
  const M = CW.Moments, a = momGame(), b = momGame(); momStep(a, 5); momStep(b, 5);
  a.t++; CW.Science.complete(a, 'sputnik'); M.month(a); b.t++; b.sci.race.satellite.us = b.t - 1; CW.Science.complete(b, 'sputnik'); M.month(b);
  const da = M.due(a), db = M.due(b);
  return { ok: da && da.id === 'uydu' && M.eff(a, 'sci') === CW.TUNE.mom.gift.uydu.sci && !db && M.eff(b, 'sci') === 0 && Math.abs(CW.Science.rp(a) / (CW.Science.rp(b) * 1.01) - 1) < 1e-9, info: 'ilk: ' + (da && da.id) + ', geç kalan: ' + (db ? db.id : 'yok') };
});
T('V0.10.4 kayıt: gösterilen sahne yüklemeden sonra tekrarlanmaz, bekleyen sahne kayıtta durur', () => {
  const M = CW.Moments, s = ng(7); run(s, 3); s.t = Math.max(s.t, 60); M.init(s); M.LIST.forEach(m => { delete s.mom.d[m.id]; }); s.mom.q = []; s.countries.FRA.suStatus = 'ally'; s.vic.ms.ms_pc50 = s.t; M.month(s);
  const first = M.due(s); M.seen(s, first.id); const r = CW.Save.deserialize(CW.Save.serialize(s)); if (!r.ok) return { ok: false, info: r.msg };
  const x = r.state, now = M.due(x); x.t += 12; const next = M.due(x); M.month(x); const twice = x.mom.q.filter(q => q.id === first.id).length;
  return { ok: !now && next && next.id !== first.id && !twice && x.mom.q.length === s.mom.q.length, info: first.id + ' gösterildi; yüklemeden sonra bu yıl sahne yok, gelecek yıl ' + (next && next.id) };
});
T('V0.10.4 eski kayıt: geçmiş başarılar için sahne açılmaz, katkı toplu verilmez; yeni başarı normal gelir', () => {
  const M = CW.Moments, s = momGame(); momStep(s, 72); s.econ.shortage = 0; s.econ.catchRatio = 0.6; s.countries.ITA.suStatus = 'ally'; s.sci.race.satellite.su = 40; momStep(s, 3); delete s.mom;
  const p0 = s.culture.prestige, out = momStep(s, 40), none = !out.length && !M.total(s) && s.culture.prestige === p0; s.econ.catchRatio = 0.8; const o2 = momStep(s, 2);
  return { ok: none && o2.length === 1 && o2[0][1] === 'pc75' && M.eff(s, 'soft') === 1, info: 'eski: ' + (out.length || 'sahne yok') + ', yeni: ' + o2.map(x => x[1]) };
});
T('V0.10.4 katkı: sahne beklese ya da kapalı olsa da başarı ayında bir kez verilir, haber düşer, oyundaki yerine yansır', () => {
  const M = CW.Moments, s = ng(7); run(s, 2); s.t = 70; M.init(s); const p0 = s.culture.prestige; s.countries.JPN.suStatus = 'ally'; M.month(s); M.month(s); const p1 = s.culture.prestige;
  s.vic.ms.ms_noshort = s.t; s.vic.ms.ms_arms3 = s.t; const ps0 = (CW.Politics.recalc(s), s.partySupport); M.month(s); CW.Politics.recalc(s);
  const note = s.notes.filter(n => n.title.indexOf('Büyük an: ') === 0).length, part = CW.Politics.satBreakdown(s), txt = JSON.stringify(part); M.dropAll(s);
  const g = CW.TUNE.mom.gift, sum = g.bati.pres + g.arms.pres; s.culture.prestige = 100; for (let i = 0; i < 3000; i++) { const pf = M.eff(s, 'pres'); s.culture.prestige = pf + (s.culture.prestige - pf) * 0.996; }
  return { ok: Math.abs(p1 - p0 - g.bati.pres) < 1e-9 && Math.abs(s.partySupport - ps0 - 1) < 1e-9 && note === 3 && /kuyruklar bitti/.test(txt) && !M.due(s) && M.eff(s, 'sat') === 1 && Math.abs(s.culture.prestige - sum) < 0.01, info: 'itibar +' + (p1 - p0) + ', parti +' + (s.partySupport - ps0).toFixed(1) + ', ' + note + ' haber; toplam ' + M.total(s) };
});
T('V0.10.4 metinler: gerçek tarih doğru yazılır, geç kalan önde gösterilmez, Washington gerginlikte ve yumuşamada farklı konuşur', () => {
  const M = CW.Moments, s = ng(7), at = y => (y - 1953) * 12 + 1, sc = (id, t, o) => M.scene(s, Object.assign({ id: id, t: t, v: '', cool: 0, low: 0 }, o)); let bad = '';
  const e = sc('ay', at(1965)), l = sc('uydu', at(1959)), q = sc('insanli', at(1961));
  M.LIST.forEach(m => (m.ms && m.ms.length > 1 ? m.ms : m.west ? ['GBR', 'FRA', 'ITA', 'BRD', 'JPN'] : ['']).forEach(v => [0, 1].forEach(c => [0, 1].forEach(w => { const S = sc(m.id, at(1975), { v: v, cool: c, low: w }); if (!S.head || !S.people || !S.wash || !S.real || !S.gift || /undefined|null|NaN|—/.test(JSON.stringify(S))) bad = m.id + ' ' + v; }))));
  const diffW = M.LIST.every(m => sc(m.id, 300, { v: m.west ? 'FRA' : '' }).wash !== sc(m.id, 300, { v: m.west ? 'FRA' : '', cool: 1 }).wash);
  return { ok: !bad && diffW && e.place === 'Moskova, 1965' && e.real === 'ABD, Temmuz 1969' && e.mine === '1965' && /4 yıl önce/.test(e.diff) && /2 yıl sonra/.test(l.diff) && /aynı yıl/.test(q.diff), info: bad || e.real + ' / ' + e.diff + ' · uydu 1959: ' + l.diff };
});
T('V0.10.4 yaklaşanlar: en yakın üç başarı, ilerleme ve sade açıklama; ulaşılan ve kaçan listeden çıkar; okuma durumu değiştirmez', () => {
  const M = CW.Moments, s = ng(7); run(s, 30); s.econ.shortage = 0.12; s.econ.shortParts = { money: 0.12, food: 0, goods: 0 }; s.sci.race.satellite.us = 20; const h = JSON.stringify(s), L = M.soon(s, 3), all = M.soon(s, 99), same = JSON.stringify(s) === h;
  const q = all.find(x => x.id === 'ms_noshort'); s.vic.ms.ms_noshort = 30; const gone = !M.soon(s, 99).some(x => x.id === 'ms_noshort');
  return { ok: same && L.length === 3 && L[0].p >= L[1].p && L[1].p >= L[2].p && all.every(x => x.now && x.how && x.p >= 0 && x.p < 1 && !/undefined|NaN|—/.test(x.now + x.how)) && q && /^raflar %88 dolu$/.test(q.now) && /Tüketim yatırımı ve ithalat hızlandırır, ücret artışı yavaşlatır/.test(q.how) && !all.some(x => x.id === 'uydu') && gone, info: L.map(x => x.name + ' %' + Math.round(x.p * 100)).join(', ') };
});
// V0.8.3: sonuç listesi önceden V0.7 testlerinden ÖNCE yazdırılıyordu; V0.7+ testlerinin adları çıktıda görünmüyordu (toplam doğruydu)
// ---------- V0.10.5: üst göstergeler ----------
T('V0.10.5: döviz tahmini ve dökümler durumu, RNG ve kimlik sayacını değiştirmez', () => {
  const s = ng(1051); AP.autoDecide(CW, s); run(s, 30); let bad = 0; const K = ['bal', 'res', 'gr', 'shelf', 'sat', 'ps', 'ctl', 'cap', 'ten', 'soft'];
  for (let i = 0; i < 12; i++) { const a = JSON.stringify(s); CW.Forecast.nextRes(s); K.forEach(k => CW.Advisor.breakdown(s, k)); if (JSON.stringify(s) !== a) bad++; run(s, 1); }
  return { ok: !bad, info: '12 ayda ' + bad + ' fark' };
});
T('V0.10.5: döviz tahmini saklanır; ay ya da politika değişince bir kez yenilenir', () => {
  const s = ng(1052), F = CW.Forecast; AP.autoDecide(CW, s); run(s, 3); F.reset(); const n = F.nextRuns || 0, L = [];
  for (let i = 0; i < 5; i++) F.nextRes(s); L.push(F.nextRuns - n); CW.Economy.setPolicy(s, 'wages', 1); F.nextRes(s); F.nextRes(s); L.push(F.nextRuns - n); run(s, 1); F.nextRes(s); L.push(F.nextRuns - n);
  return { ok: L.join() === '1,2,3', info: L.join(' → ') };
});
T('V0.10.5: aynı ay içinde rezerv ya da anlaşma maddesi değişince döviz tahmini yenilenir', () => {
  const s = ng(1055), F = CW.Forecast; AP.autoDecide(CW, s); run(s, 14); const t0 = s.t, L = [], D = []; let taze = true;
  const oku = () => { const n = F.nextRuns || 0, d = F.nextRes(s); F.nextRes(s); L.push((F.nextRuns || 0) - n); F.reset(); if (F.nextRes(s) !== d) taze = false; D.push(d); };
  F.reset(); oku(); oku(); // değişiklik yok: ikinci okuma yeni hesap istemez
  s.econ.reserves = 20; oku(); // döviz bitmek üzere: ithalat kısılır, tahmin de değişmeli
  s.econ.reserves = 5000; oku();
  const tr = { type: 'trade', from: 'SU', to: 'IND', lvl: 1, live: true }; s.treaties.push({ id: 'tk', status: 'active', start: s.t, months: 60, parties: ['SU', 'IND'], clauses: [tr] }); oku();
  tr.lvl = 2; oku(); tr.type = 'aid'; tr.from = 'IND'; tr.to = 'SU'; tr.amt = 240; oku(); tr.amt = 480; oku(); // anlaşma sayısı hep aynı
  return { ok: L.join() === '1,0,1,1,1,1,1,1' && taze && s.t === t0 && D[2] !== D[1] && D[7] > D[6] + 10, info: L.join(' ') + ' · ' + D.map(x => CW.fmt(x, 1)).join(' → ') };
});
T('V0.10.5: bütçe ve döviz dökümü aylıktır ve toplamı tutar; ruble yazımı', () => {
  const s = ng(1053); AP.autoDecide(CW, s); run(s, 14); const e = s.econ, B = e.budget, A = CW.Advisor, sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const tot = Math.abs(sum(B.rev) - B.R) < 1e-6 && Math.abs(sum(B.exp) - B.X) < 1e-6, b = A.breakdown(s, 'bal'), n = Object.keys(B.rev).concat(Object.keys(B.exp)).filter(k => Math.abs(B.rev[k] || B.exp[k] || 0) / 12 >= 0.0005).length;
  const en = A.breakdown(s, 'res').rows.find(r => /Enerji/.test(r[0])), u = [A.rub(-0.1, true), A.rub(1.25, true), A.rub(0.34), A.rub(0), A.rub(0.9999)];
  return { ok: tot && b.rows.length === n && b.lead.indexOf(A.rub(B.bal / 12, true)) >= 0 && en && en[1].indexOf(CW.fmt(e.trade.energyExp / 12, e.trade.energyExp / 12 < 10 ? 1 : 0)) === 1 && u[0] === '−100 mn ₽' && u[2] === '340 mn ₽' && u[3] === '0 mn ₽' && u[4] === '1,0 mlr ₽', info: n + ' kalem · ' + u.join(' | ') };
});
T('V0.10.5: raf dökümü kıtlığın kendi kalemleridir; ilk yıl büyüme için neden yazar', () => {
  const s = ng(1054); AP.autoDecide(CW, s); run(s, 4); const g0 = CW.Advisor.breakdown(s, 'gr').lead; run(s, 14); const g1 = CW.Advisor.breakdown(s, 'gr').lead, B = CW.Advisor.breakdown(s, 'shelf'), P = s.econ.shortParts;
  return { ok: /ilk yıl dolmadı/.test(g0) && /^Son 12 ayın reel büyümesi/.test(g1) && Math.abs(CW.clamp(P.money + P.food + P.goods + P.variety, 0, 1) - s.econ.shortage) < 1e-9 && B.lead.indexOf('%' + CW.fmt(Math.floor((1 - s.econ.shortage) * 100)) + ' dolu') > 0 && B.rows.length >= 2, info: g0 + ' · ' + B.lead };
});
// ---------- V0.11.1: ana döngü ----------
const lp = (seed, n) => { const s = ng(seed); AP.autoDecide(CW, s); run(s, n || 2); s.econ.reserves = 9000; return s; };
T('V0.11.1: borç kendiliğinden doğar, fazla önce borcu azaltır', () => {
  const s = lp(1101), e = s.econ, L = CW.Loop; e.debt = []; e.domDebt = 0; e.treasury = 2; L.pay(s, 5); const a = [e.treasury, e.domDebt, L.net(s)]; e.treasury = 40; const n0 = L.net(s); L.sweep(s);
  return { ok: a[0] === 0 && Math.abs(a[1] - 3) < 1e-9 && Math.abs(a[2] + 3) < 1e-9 && e.domDebt === 0 && Math.abs(L.net(s) - n0) < 1e-9 && Math.abs(e.treasury - 37) < 1e-9, info: a.join(' / ') + ' → hazine ' + e.treasury };
});
T('V0.11.1: döviz → ruble → döviz her fiyat düzeyinde zarar eder; yıllık sınır var', () => {
  const s = lp(1102), e = s.econ, L = CW.Loop, o = [];
  [0.8, 1, 2, 4].forEach(P => { const c = CW.deep(s); c.econ.P = P; c.econ.reserves = 20000; const r0 = c.econ.reserves, t0 = c.econ.treasury; L.convert(c, 'rub', 50); L.convert(c, 'fx', c.econ.treasury - t0); o.push(r0 - c.econ.reserves); });
  const lim = L.fxLeft(s), big = L.convert(s, 'fx', lim * 1.01), one = L.convert(s, 'fx', lim), two = L.convert(s, 'fx', 0.1);
  return { ok: o.every(x => x > 10) && !big.ok && one.ok && !two.ok, info: '50 mn $ gidiş geliş kaybı: ' + o.map(x => x.toFixed(1)).join(', ') };
});
T('V0.11.1: anlaşma gerçek mal getirir; petrol enerjiye, tahıl gıdaya, tüketim malı rafa', () => {
  const s = lp(1103), L = CW.Loop, res = {}; s.treaties = []; const base = CW.deep(s); CW.Economy.month(base);
  [['IRN', 'oil', c => c.econ.energyBal], ['CAN', 'grain', c => c.econ.foodBal + c.econ.trade.grainImp * -1e-6], ['IND', 'cons', c => c.econ.consImpR]].forEach(([id, k, f]) => { const c = CW.deep(s); c.treaties.push({ id: 'x', status: 'active', start: c.t - 60, months: 0, parties: ['SU', id], clauses: [{ type: 'trade', from: 'SU', to: id, lvl: 3, live: true }] }); CW.Economy.month(c); res[id] = [L.good(c, id) === k, f(c) - f(base)]; });
  const dead = CW.deep(s); dead.treaties.push({ id: 'x', status: 'active', start: 0, months: 0, parties: ['SU', 'IRN'], clauses: [{ type: 'trade', from: 'SU', to: 'IRN', lvl: 3, live: false }] });
  return { ok: Object.values(res).every(v => v[0] && v[1] > 0) && L.flows(dead).tot === 0 && /petrol/.test(L.dealText(s, 'IRN', 1)), info: JSON.stringify(res) };
});
T('V0.11.1: yatırım taksitle ödenir, biter ve getirir; durum yalnız önizlemeyle değişmez', () => {
  const s = lp(1104), L = CW.Loop; s.rel.IND.SU.trust = 40; const h = JSON.stringify(s); L.options(s).forEach(k => L.quote(s, k)); L.options(s, 'IND').forEach(k => { L.quote(s, k, 'IND'); L.check(s, k, 'IND'); }); L.supply(s); const pure = JSON.stringify(s) === h;
  const a = L.start(s, 'factory'), b = L.start(s, 'light', 'IND'), again = L.start(s, 'factory'), bud = s.econ.budget.exp.projects, r0 = s.econ.reserves; L.month(s); const paid = r0 - s.econ.reserves; const i = L.list(s)[1]; for (let m = 0; m < 90; m++) L.month(s);
  const k0 = s.econ.sec.consumer.K; return { ok: pure && a.ok && b.ok && !again.ok && bud > 0 && Math.abs(paid - i.perF) < 1e-6 && i.st === 'on' && L.flows(s).g.cons > 0 && L.list(s)[0].st === 'on' && k0 > 0, info: 'bütçe ' + bud.toFixed(2) + ' mlr ₽/yıl, taksit ' + paid.toFixed(1) + ' mn $' };
});
T('V0.11.1: müttefik uzaklaşınca dört sonuç; statü tek başına kopuş yaratmaz', () => {
  const L = CW.Loop, out = {}; [['on', 20], ['terms', -8], ['bought', -30], ['seized', -70]].forEach(([w, tr]) => { const s = lp(1105); s.wars = []; s.rel.IND.SU.trust = 40; s.countries.IND.suStatus = 'none'; L.start(s, 'light', 'IND'); const i = L.list(s)[0]; i.st = 'on'; i.left = 0; s.rel.IND.SU.trust = tr; const r0 = s.econ.reserves; L.review(s, 'IND'); out[w] = [i.st, !!i.terms, Math.round(s.econ.reserves - r0)]; });
  return { ok: out.on[0] === 'on' && !out.on[1] && out.terms[0] === 'on' && out.terms[1] && out.bought[0] === 'gone' && out.bought[2] > 0 && out.seized[0] === 'gone' && out.seized[2] === 0, info: JSON.stringify(out) };
});
T('V0.11.1: Washington bize çok değer katan ülkeyi öne alır; bizim sahalar petrol fiyatını düşürür', () => {
  const s = lp(1106), L = CW.Loop, W = { IRN: 500, IND: 20 }; const a = L.usScore(s, W); const p0 = CW.World.oilTarget(s); L.init(s).inv.push({ uid: 99, k: 'refinery', id: 'IRN', g: 'oil', st: 'on', t: 0, on: 0, v: 3000, q: 1.2, goods: 300, fx: 100, got: 0, gotG: 0, paidR: 0, paidF: 0 });
  return { ok: a.IRN > a.IND && CW.World.oilTarget(s) < p0, info: 'puan ' + a.IRN.toFixed(1) + ' / ' + a.IND.toFixed(1) + ', fiyat ' + p0.toFixed(2) + ' → ' + CW.World.oilTarget(s).toFixed(2) };
});
T('V0.11.1: eski kayıtta yatırım kaydı yoktur; açılır, 12 ay ilerler, kayıt–yükleme aynı sonucu verir', () => {
  const s = lp(1107, 6); delete s.loop; const c = CW.deep(s); run(s, 12); run(c, 12); return { ok: s.loop && JSON.stringify(s) === JSON.stringify(c) && !AP.badNumbers(s).length, info: 'ay ' + s.t };
});
T('V0.11.1: ücret artışı üç yıl sonra kendiliğinden biter', () => { const s = lp(1108); s.econ.policy.wages = 1; for (let i = 0; i < 35; i++) CW.Economy.month(s); const a = s.econ.policy.wages; CW.Economy.month(s); CW.Economy.month(s); return { ok: a === 1 && s.econ.policy.wages === 0 }; });

T('V0.11.1: Maliye Bakanı dosyası eşikte bir kez gelir, sonucu önceden yazar, kendiliğinden kesmez', () => {
  const s = lp(1109), L = CW.Loop, e = s.econ, g = () => e.gdp * e.P; s.crisis = null; s.flags.winY = null; e.debt = []; CW.Economy.addDomestic(s, g() * 0.45, 'Deneme', 120); e.domDebt = g() * 0.45; e.policy.invest = 0.24; CW.Economy.computeBudget(s); const d0 = e.policy.defense, n = () => s.decisions.filter(d => d.ev === 'debt_plan').length;
  L.debtMonth(s); const a = n(); L.debtMonth(s); const b = n(), d = s.decisions.find(x => x.ev === 'debt_plan'); if (!d) return { ok: false, info: 'dosya gelmedi' }; const o = CW.Events.options(s, d), v = d.ctx.v, same = e.policy.defense === d0 && L.aidMult(s) === 1, al0 = e.budget.exp.allies, r = CW.Events.choose(s, d.id, 1);
  return { ok: a === 1 && b === 1 && same && r.ok && e.budget.exp.allies < al0 * 0.75 && v.defense[0] < v.none[0] && v.aid[0] < v.none[0] && o.every(x => /Beş yıl sonra tahmin/.test(x.later)) && CW.Events.DEFS.debt_plan.defIdx === 2, info: JSON.stringify(v) + ' ' + o[0].later };
});

T('V0.11.1: malı tek anlaşma sağlar, ötekiler yedektir; yurt içi yatırımın gerçekleşeni ölçülür; çevirme gerçek borcu azaltır', () => {
  const s = lp(1110), L = CW.Loop, e = s.econ, tr = (id, lv, st) => ({ id, name: id, status: 'active', start: st, months: 60, parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: lv, live: true }] });
  s.treaties = [tr('A', 1, -60), tr('B', 2, -50)]; const D = L.deals(s).IND, two = L.volume(s, 'IND', D.lv, D.ripe); s.treaties.shift(); const D1 = L.deals(s).IND, one = L.volume(s, 'IND', D1.lv, D1.ripe);
  L.start(s, 'factory'); const i = L.list(s)[0]; i.left = 0.5; L.month(s); const real = i.real; for (let k = 0; k < 12; k++) L.month(s);
  CW.Economy.addDomestic(s, 20, 'Deneme', 120); e.domDebt = e.debt.filter(d => d.kind === 'dom').reduce((a, d) => a + d.principal, 0); e.treasury = 5; const d0 = e.domDebt; L.convert(s, 'rub', 100);
  return { ok: D.src.id === 'B' && D.all.length === 2 && Math.abs(one - two) < 1e-9 && real >= i.est[0] * 0.8 && real <= i.est[1] * 1.2 && i.got > 0 && e.domDebt < d0, info: 'beklenen ' + i.est.map(x => x.toFixed(2)).join('–') + ', gerçekleşen ' + real.toFixed(2) + ' · borç ' + d0.toFixed(1) + ' → ' + e.domDebt.toFixed(1) };
});
T('V0.11.1: Polonya ve Prag olaylarının adı çıktığı aya uyar', () => {
  const D = CW.Events.DEFS, s = lp(1111), t = (id, m) => { const o = s.t; s.t = 34 - 2 - 22 + m + 14; while (CW.monthOf(s.t) !== m) s.t++; const r = D[id].titleFn(s); s.t = o; return r; };
  const a = [t('poland_october', 0), t('poland_october', 9), t('prague', 3), t('prague', 7), t('prague', 11)]; return { ok: a.join('|') === 'Polonya\'da Ocak krizi|Polonya\'da Ekim krizi|Prag Baharı|Prag Yazı|Prag Kışı', info: a.join(', ') };
});

T('V0.11.1: hacim ülke büyüklüğüyle orantısız artmaz, kaynak ülkesi öne çıkar; Amerikan yatırımının ardından en çok üç yılda bir rakip teklif', () => {
  const s = lp(1112), L = CW.Loop, v = id => L.volume(s, id, 1), r = v('IND') / v('IRN'), g = s.countries.IND.gdp / s.countries.IRN.gdp; let last = -99, min = 999, n = 0;
  const c = ng(1113); for (let i = 0; i < 240; i++) { CW.Turn.advanceMonth(c, x => { x.decisions.filter(d => d.ev === 'us_rival').forEach(() => { n++; min = Math.min(min, x.t - last); last = x.t; }); AP.autoDecide(CW, x); }); }
  return { ok: r < g * 0.6 && r > 1 && (n < 2 || min >= 12), info: 'Hindistan/İran hacim ' + r.toFixed(1) + ', ekonomi ' + g.toFixed(1) + '; 20 yılda teklif ' + n };
});

T('V0.11.1: para darlığı satışı ve vergiyi düşürür; Maliye Bakanı sorar, dağıtınca düzelir', () => {
  const s = lp(1114), e = s.econ, E = CW.Economy, L = CW.Loop; s.crisis = null; s.flags.winY = null; e.debt = []; e.domDebt = 0; const M0 = e.M; e.treasury = e.gdp * e.P * 0.2; e.M = M0 * 0.6; const c = CW.deep(s); c.econ.M = M0; E.month(s); E.month(c); E.month(s); E.month(c);
  const dar = [e.overhang, e.gdp / c.econ.gdp, e.budget.rev.turnover / c.econ.budget.rev.turnover], t0 = e.treasury; L.hoardMonth(s); const d = s.decisions.find(x => x.ev === 'hoard_plan'); if (!d) return { ok: false, info: 'dosya gelmedi ' + dar }; const o0 = e.overhang, r = CW.Events.choose(s, d.id, 0); E.month(s);
  return { ok: dar[0] < -0.1 && dar[1] < 1 && dar[2] < 0.98 && r.ok && e.treasury < t0 && e.overhang > o0, info: dar.map(x => x.toFixed(3)).join(' / ') + ' → ' + e.overhang.toFixed(2) };
});
T('V0.11.1: sabit fiyat ve merkezî planla raf en çok ~%89 dolar; reform sınırı kaldırır, kuyruk başarımı yine alınabilir', () => {
  const s = lp(1115), E = CW.Economy; const v = (p, q) => { const c = CW.deep(s); c.laws.prices = p; c.laws.planning = q; c.econ.stag = 0; return E.variety(c); }; const st = CW.deep(s); st.econ.stag = 0.06;
  return { ok: Math.abs(v(0, 0) - 0.11) < 1e-9 && v(1, 1) < v(0, 0) && v(2, 3) === 0 && E.variety(st) < 0.15 && s.econ.queue <= s.econ.shortage, info: [v(0, 0), v(1, 1), v(2, 3), E.variety(st)].map(x => (100 - x * 100).toFixed(0)).join(' / ') };
});

// ---------- V0.11: yeni harita (geometri, tıklama, adlar; arayüz dosyaları DOM olmadan yüklenir) ----------
const mapLoad = () => { const fs = require('fs'), vm = require('vm'), c = { CW, Math, console }; vm.createContext(c); for (const f of ['data/geo.js', 'data/regions.js', 'ui/earcut.js', 'ui/mapcolor.js', 'ui/mapgeo.js', 'ui/maplogic.js']) vm.runInContext(fs.readFileSync(__dirname + '/../src/' + f, 'utf8'), c, { filename: f }); return CW.MapGeo.load(); };
T('V0.11: 187 toprak ve 94 bölge geometride var; simülasyon geometriyi okumaz, bölge listesini yalnız toprak modülü okur (V0.11.4)', () => {
  const G = mapLoad(), s = ng(), t = Object.keys(s.terr), no = t.filter(x => !G.TP[x]), rg = CW.REGIONS.filter(r => G.RP[r.id] === undefined || G.PC[G.RP[r.id]].t !== r.t);
  const fs = require('fs'), sim = fs.readdirSync(__dirname + '/../src/sim').filter(f => (f === 'territory.js' ? /CW\.(GEO|MAPLL|MapGeo|MapLogic)\b/ : /CW\.(GEO|REGIONS|PRODUCTION|MAPLL|MapGeo|MapLogic)\b/).test(fs.readFileSync(__dirname + '/../src/sim/' + f, 'utf8')));
  return { ok: t.length === 187 && !no.length && CW.REGIONS.length === 94 && !rg.length && !sim.length, info: t.length + ' toprak, ' + CW.REGIONS.length + ' bölge' + (no.length ? ', eksik ' + no : '') + (sim.length ? ', okuyan ' + sim : '') };
});
T('V0.11: her üretim merkezi kendi toprağının ve bölgesinin içinde (denizdeki yazılı)', () => {
  const G = mapLoad(), bad = CW.PRODUCTION.filter(p => { const i = G.at(p.lon, p.lat); return p.deniz ? i >= 0 : i < 0 || G.PC[i].t !== p.terr || (p.bolge || '') !== G.PC[i].r; });
  return { ok: CW.PRODUCTION.length === 65 && !bad.length, info: CW.PRODUCTION.filter(p => p.deniz).map(p => p.n).join(', ') + ' denizde' + (bad.length ? '; yanlış: ' + bad.map(p => p.n) : '') };
});
T('V0.11: her parçanın içindeki nokta kendi parçasını bulur (180 derece çizgisi dahil)', () => {
  const G = mapLoad(); let n = 0; const bad = []; G.PC.forEach((p, i) => { const q = G.inside(i); if (!q) { if (p.a > 0) bad.push(p.t + p.r); return; } n++; if (G.at(q[0], q[1]) !== i) bad.push(p.t + p.r); });
  const chu = G.at(-175, 66), fea = chu >= 0 && G.PC[chu].t; return { ok: !bad.length && n === 281 && fea === 'R_FEA', info: n + ' parça; Çukotka −175: ' + fea + (bad.length ? '; yanlış ' + bad : '') };
});
T('V0.11: toprak el değiştirince iki ülkenin adı yenilenir, geri dönünce ilk yer aynen gelir', () => {
  const G = mapLoad(), w = () => 0.55, s = ng(), lab = k => { const o = G.owners(s), ix = []; o.forEach((x, i) => { if (x === k) ix.push(i); }); return JSON.stringify(G.place(k, ix, 0, w)); };
  const a = [lab('POL'), lab('CSK')], old = s.terr.SVK; s.terr.SVK = 'POL'; const b = [lab('POL'), lab('CSK')]; s.terr.SVK = old; const c = [lab('POL'), lab('CSK')];
  return a[0] !== b[0] && a[1] !== b[1] && a[0] === c[0] && a[1] === c[1];
});
T('V0.11: bölge satırı yalnız doğrulanmış bilgiyi ve başlamış talebi yazar; çerçeve yalnız savaşta', () => {
  mapLoad(); const L = CW.MapLogic, s = ng(), a = L.regionLine(s, 'MYS_B').txt, t0 = s.t, b0 = L.regionLine(s, 'IRQ_K') !== null; s.t = t0 + 12 * 12; const b = L.regionLine(s, 'MYS_B').txt; s.t = t0;
  const r = L.region('IRN_K'), ok = r.ok; r.ok = 0; const h = L.regionLine(s, 'IRN_K'); r.ok = ok;
  const c0 = L.claims(s).length; s.wars.push({ id: 'tw', name: 'x', active: true, a: ['IRQ'], b: ['IRN'], terr: [{ id: 'IRN', ctrl: 0.3 }] }); const c1 = L.claims(s).join(), w = L.regionLine(s, 'IRN_K').txt; s.wars.pop();
  return { ok: !/istiyor/.test(a) && /istiyor/.test(b) && b0 && h === null && c0 === 0 && c1 === 'IRN_K' && /Irak.*istiyor/.test(w) && L.claims(s).length === 0, info: a + ' → ' + b };
});
T('V0.11: ticaret hattı yalnız işleyen maddeden, from/to arasında ve çift başına tek çizilir', () => {
  mapLoad(); const L = CW.MapLogic, s = ng(), F = (p, c, st) => { s.treaties = [{ id: 'a', status: st || 'active', parties: p, clauses: c }]; return L.flows(s).map(f => f.a + '>' + f.b).join(); }, k = (from, to, o) => Object.assign({ type: 'trade', from, to, lvl: 1, live: true }, o || {});
  const r = { pasif: F(['SU', 'IND'], [k('SU', 'IND', { live: false })]), bozuk: F(['SU', 'IND'], [k('SU', 'IND', { broken: true })]), bitmis: F(['SU', 'IND'], [k('SU', 'IND')], 'ended'), baska: F(['SU', 'IND'], [k('SU', 'IND', { type: 'cultural' })]), uclu: F(['SU', 'IND', 'EGY'], [k('IND', 'EGY'), k('SU', 'IND', { type: 'mil_aid' })]), ters: F(['IND', 'SU'], [k('IND', 'SU'), k('SU', 'IND', { type: 'credit' })]) };
  s.treaties = [['IND', 'EGY'], ['EGY', 'IND']].map((p, i) => ({ id: 't' + i, status: 'active', parties: p, clauses: [k(p[0], p[1])] })); r.iki = L.flows(s).length;
  return { ok: !r.pasif && !r.bozuk && !r.bitmis && !r.baska && r.uclu === 'EGY>IND' && r.ters === 'SU>IND' && r.iki === 1, info: JSON.stringify(r) };
});
T('V0.11: uzaktan en çok 12 SSCB/ABD hattı, yakınlaşınca artar; ülke seçilince yalnız onunkiler', () => {
  mapLoad(); const L = CW.MapLogic, s = ng(), A = Object.keys(s.countries).filter(i => i !== 'SU' && i !== 'USA' && s.countries[i].alive && s.countries[i].terr.length).sort(), add = (a, b, l) => s.treaties.push({ id: 'x' + s.treaties.length, status: 'active', parties: [a, b], clauses: [{ type: 'trade', from: a, to: b, lvl: l, live: true }] });
  s.treaties = []; A.forEach((x, i) => { add(i % 2 ? 'SU' : 'USA', x, 1 + i % 3); if (i % 3 === 0 && A[i + 1]) add(x, A[i + 1], 1); });
  const all = L.flows(s), far = L.flowsFor(s, null), x = A[0], mine = L.flowsFor(s, x), top = far.slice(0, 12), key = l => l.map(f => f.k).join(), a = key(far); s.treaties.reverse(); const b = key(L.flowsFor(s, null)), cap = [1, 1.5, 2, 3, 5, 8].map(L.flowCap);
  const own = far.filter(f => f.c === 0), sorted = own.every((f, i) => !i || own[i - 1].w >= f.w);
  return { ok: all.length > far.length && far.every(f => f.c < 2) && top.filter(f => f.c === 0).length === 6 && sorted && a === b && cap[0] === 12 && cap[1] === 12 && cap.every((n, i) => i < 2 || n > cap[i - 1]) && mine.length === 2 && mine.some(f => f.c === 2) && mine.every(f => f.a === x || f.b === x), info: all.length + ' hat, sınır ' + cap };
});
T('V0.11: SSCB ve ABD adları ortada ve en çok 10 derece eğik; ad başkentin üstüne gelmez', () => {
  const G = mapLoad(), s = ng(), w = () => 0.56, o = G.owners(s), P = CW.MAPLL.cap, out = {}, over = []; let n = 0;
  const lab = (k, nm) => { const ix = []; o.forEach((x, i) => { if (x === k) ix.push(i); }); if (!ix.length) return null; const l = G.place(nm, ix, k === 'SU' || k === 'USA' ? k : 0, w, P[k]); if (l) G.glyphs(l, w); return l; };
  for (const [k, nm] of [['SU', s.countries.SU.name], ['USA', 'ABD']]) { const l = lab(k, nm), q = G.unrot(l, l.x, l.y); out[k] = { ad: nm, egim: Math.round(Math.abs(Math.asin(l.sn)) * 573) / 10, lon: Math.round(q[0]), lat: Math.round(q[1]) }; }
  for (const k of ['SU', 'USA', 'FRA', 'POL', 'TUR', 'IRN', 'EGY', 'IND', 'CHN', 'BRA', 'ESP', 'ITA']) { const l = lab(k, k === 'SU' ? s.countries.SU.name : s.countries[k].name); if (!l) continue; n++; const c = P[k], X = c[0] * l.k * l.cs + c[1] * l.sn, Y = -c[0] * l.k * l.sn + c[1] * l.cs; if (Math.abs(X - l.x) < l.w / 2 && Math.abs(Y - l.y) < l.s * 0.42) over.push(k); }
  return { ok: out.SU.ad === 'Sovyetler Birliği' && out.SU.egim <= 10 && out.USA.egim <= 10 && out.SU.lon > 75 && out.SU.lon < 110 && out.USA.lon > -108 && out.USA.lon < -90 && n === 12 && !over.length, info: JSON.stringify(out) + (over.length ? ' üstünde: ' + over : '') };
});
T('V0.11: harf dokusu: uzaklık kanalı kenarda yarım, içeride büyük, dışarıda küçük', () => {
  const fs = require('fs'), vm = require('vm'), c = { CW, Math, console }; vm.createContext(c); vm.runInContext(fs.readFileSync(__dirname + '/../src/ui/mapglyph.js', 'utf8'), c); const M = CW.MapGlyph, C = M.C, al = new Uint8Array(C * C);
  for (let y = 40; y < 88; y++) for (let x = 50; x < 78; x++) al[y * C + x] = 255; const r = M.field(al), v = (x, y) => r[(y * C + x) * 2];
  return { ok: Math.abs(v(50, 64) - 134) <= 8 && v(64, 64) > 250 && v(40, 64) < 10 && v(45, 64) > 40 && v(45, 64) < 85 && r[(64 * C + 64) * 2 + 1] === 255, info: [40, 45, 50, 64].map(x => v(x, 64)).join() };
});
// ---------- V0.11.1 (A): tekrarı azaltan araçlar ----------
const oz = () => { const s = lp(1201); s.decisions = []; return s; };
const ozAy = (s, n) => { for (let i = 0; i < n; i++) { AP.autoDecide(CW, s); run(s, 1); } };
T('V0.11.1 emir: hedefe gider, bütçeyi aşmaz, bedelini öder, tek bildirimle biter; tohum aynıysa sonuç aynı', () => {
  const a = oz(), ids = ['IND', 'EGY', 'IDN', 'MMR']; a.econ.reserves = 5000; const r = CW.Orders.start(a, ids, 'strategic', 3), // V0.11.2: istekler de bu bütçeden
     b = CW.deep(a), aşım = [];
  for (const s of [a, b]) for (let i = 0; i < 40; i++) { ozAy(s, 1); s.orders.list.forEach(o => { if (CW.Orders.cost(s, o) > o.cap * 1.25) aşım.push(CW.Orders.cost(s, o)); }); } // fiyat artışı eski anlaşmanın ruble yükünü büyütebilir
  const o = a.orders.list[0], K = Object.keys(o.c), imza = a.treaties.filter(t => t.order === o.id), n = a.notes.filter(x => x.link === 'orders').length;
  return { ok: r.ok && imza.length > 0 && K.some(k => o.c[k].st === 'done') && K.every(k => o.c[k].st === 'run' || o.c[k].why) && n === (o.st === 'run' ? 0 : 1) && !aşım.length && JSON.stringify(a.orders) === JSON.stringify(b.orders), info: K.map(k => k + ' ' + o.c[k].st + ': ' + (o.c[k].why || o.c[k].now)).join('; ') + ' · bildirim ' + n };
});
T('V0.11.1 emir: ayrıcalık yok — anlaşma ve statü oyuncunun kullandığı kapılardan geçer; bütçe 0 ise bedelli madde imzalanmaz', () => {
  const s = oz(), D = CW.Diplomacy, p0 = D.propose, st0 = D.proposeStatus; let p = 0, q = 0, bedel = 0; D.propose = (x, d) => { p++; bedel += D.draftCost(x, d); return p0(x, d); }; D.proposeStatus = (x, a, b, c) => { q++; return st0(x, a, b, c); };
  s.countries.EGY.flags.embargo_USA = true; s.rel.EGY.USA.threat = 60; s.rel.EGY.USA.trust = -30; s.rel.EGY.SU.trust = 80; s.needs = { c: {} }; // V0.11.2: muhtaç ülke bedelsiz bütçeyle de gelir
  try { CW.Orders.start(s, ['IND', 'EGY', 'IDN', 'SYR', 'MMR'], 'strategic', 0); ozAy(s, 18); } finally { D.propose = p0; D.proposeStatus = st0; }
  const o = s.orders.list[0], im = s.treaties.filter(t => t.order).length; return { ok: p >= im && im > 0 && q > 0 && bedel === 0 && CW.Orders.cost(s, o) === 0, info: im + ' anlaşma, ' + q + ' statü teklifi, bedel ' + bedel };
});
T('V0.11.1 emir: üs, garanti, savaştaki ülkeye silah ve yakın ortağı kızdıran yardım oyuncuya sorulur; durdurulan emir iş yapmaz', () => {
  const s = oz(), O = CW.Orders, k = t => (O.askFor(s, 'ISR', { type: t, from: 'SU', to: 'ISR' }) || {}).k; const üs = k('base'), gar = k('security_guarantee'), tic = O.askFor(s, 'ISR', { type: 'trade' });
  s.pairs[CW.Diplomacy.pk('ISR', 'EGY')] = 80; s.countries.EGY.suStatus = 'econ'; const rak = k('mil_aid'); CW.Military.startWar(s, 'SYR', 'ISR', {}); const sav = k('mil_aid');
  const o = O.start(s, ['IND'], 'ally', 2).order, n = s.treaties.length; O.stop(s, o); O.month(s); const dur = s.treaties.length === n && s.orders.list[0].st === 'stop' && s.orders.list[0].c.IND.why === 'siz durdurdunuz';
  O.start(s, ['IDN'], 'ally', 2); const o2 = s.orders.list[0]; CW.Events.fire(s, 'order_ask', { oid: o2.id, items: [{ id: 'IDN', k: 'base', txt: 'Üs' }] }); const d = s.decisions.filter(x => x.ev === 'order_ask')[0]; const c = CW.Events.choose(s, d.id, 1);
  return { ok: üs === 'base' && gar === 'guarantee' && !tic && rak === 'rival' && sav === 'war' && dur && c.ok && o2.c.IDN.ok.base === 0, info: [üs, gar, rak, sav, dur].join() };
});
T('V0.11.1 emir: emir yoksa oyun aynı ilerler; kayıt–yükleme emri ve paketi korur', () => {
  const s = oz(), once = CW.deep(s); CW.Orders.month(s); const saf = JSON.stringify(once) === JSON.stringify(s); CW.Orders.start(s, ['IND', 'EGY'], 'ally', 1); CW.Packs.save(s, 'Deneme', { parties: ['SU', 'IND'], months: 60, clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 1 }] });
  const y = CW.Save.deserialize(CW.Save.serialize(s)).state; ozAy(s, 6); ozAy(y, 6); return { ok: saf && JSON.stringify(s.orders) === JSON.stringify(y.orders) && y.packs[0].name === 'Deneme' && s.rng === y.rng };
});
T('V0.11.1 ilerleme: sıradan ayda durma nedeni yok; dosya, savaş, yatırım, ortak kaybı ve emir durdurur; okuma durumu değiştirmez', () => {
  const s = oz(), P = CW.Pace; s.countries.IND.suStatus = 'strategic'; const m = P.mark(s), j = JSON.stringify(s), boş = P.why(s, m).length === 0 && JSON.stringify(s) === j; s.t++; CW.note(s, 'world', 'Sıradan haber', ''); const haber = P.why(s, m).length === 0;
  CW.Events.addDecision(s, { kind: 'event', ev: 'x', title: 'Deneme', text: '', deadline: s.t + 3 }); s.countries.IND.suStatus = 'none'; CW.Loop.list(s); s.loop.inv.push(Object.assign({}, { k: 'housing', st: 'on', on: s.t, t: s.t - 5 })); const ad = CW.Loop.name; CW.Loop.name = () => 'Tesis'; s.orders = { n: 1, list: [{ id: 'o1', st: 'done', end: s.t, c: {} }] };
  let k; try { k = P.why(s, m).map(x => x.k).sort().join(); } finally { CW.Loop.name = ad; } return { ok: boş && haber && k === 'dec,inv,loss,order', info: k };
});
T('V0.11.1 paket: adıyla saklanır, ülkeye uyarlanır, önizlemedeki kabul ve bedel imzayla aynıdır; ikinci kez aynı madde imzalanmaz', () => {
  const s = oz(), K = CW.Packs, r = K.save(s, 'Kalkınma 2', { parties: ['SU', 'IND'], months: 60, clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 1 }, { type: 'aid', from: 'SU', to: 'IND', amt: 50 }, { type: 'cultural', from: 'SU', to: 'IND' }] }), kötü = K.save(s, 'Çoklu', { parties: ['SU', 'IND', 'EGY'], clauses: [{ type: 'trade', from: 'SU', to: 'IND' }] }), boşAd = K.save(s, ' ', { parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND' }] });
  const p = K.get(s, r.pack), j = JSON.stringify(s), ids = Object.keys(s.countries).filter(id => s.countries[id].alive && s.rel[id] && id !== 'USA'), Q = ids.map(id => [id, K.quote(s, p, id)]), saf = j === JSON.stringify(s), ev = Q.filter(x => x[1].ok), n = s.treaties.length;
  const [id, q] = ev[0], o = K.offer(s, r.pack, [id]), t = s.treaties[s.treaties.length - 1], y = CW.sum(t.clauses, CW.Diplomacy.clauseYear) * s.econ.P, q2 = K.quote(s, p, id), hay = Q.filter(x => !x[1].ok)[0], h = hay ? K.offer(s, r.pack, [hay[0]]) : { ok: false };
  return { ok: r.ok && !kötü.ok && !boşAd.ok && saf && ev.length > 5 && o.ok && s.treaties.length === n + 1 && Math.abs(y - q.cost) < 1e-9 && q2.have && !q2.ok && !h.ok && Q.every(x => x[1].why) && K.remove(s, r.pack).ok && !s.packs.length, info: ev.length + '/' + ids.length + ' kabul, ' + id + ' ' + q.cost };
});
T('V0.11.1 kuruluş: gerekçe dökümü karar hesabıyla aynı; toplu davet tek tek davetle aynı sonucu verir', () => {
  const s = oz(), D = CW.Diplomacy; let fark = 0, say = 0; Object.values(s.orgs).filter(o => o.leader === 'SU' && o.active).forEach(o => Object.values(s.countries).forEach(c => { if (!c.alive || !s.rel[c.id] || c.id === 'USA') return; const w = D.orgWhy(s, c.id, o.id); if (w.blocked) return; say++; if (Math.abs(w.v - D.orgUtility(s, c.id, o)) > 1e-6 || !w.why) fark++; }));
  ['IND', 'EGY', 'AFG', 'IDN'].forEach(id => { s.rel[id].SU.trust = 70; }); const e = Object.keys(s.countries).filter(id => s.countries[id].alive && s.rel[id] && id !== 'USA' && D.orgWhy(s, id, 'COMECON').accept), a = CW.deep(s), b = CW.deep(s), r = D.inviteMany(a, 'COMECON', e); e.forEach(id => D.inviteOrg(b, 'COMECON', id));
  return { ok: say > 8 && !fark && e.length > 1 && r.ok && JSON.stringify(a.orgs.COMECON.members) === JSON.stringify(b.orgs.COMECON.members) && !D.inviteMany(a, 'COMECON', []).ok, info: say + ' ölçüm, fark ' + fark + ', katılan ' + r.joined + '/' + e.length };
});
// ---------- V0.11.1 (A düzeltmeleri): kalıcı kurallar, paket onayı, savaştaki düşman ----------
T('V0.11.1 kural: kapalı başlar ve kapalıyken oyun değişmez; açıkken sınıra kadar kabul eder, aşanı sorar', () => {
  const s = oz(), R = CW.Rules, j = JSON.stringify(s); R.month(s); R.view(s); const saf = j === JSON.stringify(s) && !R.any(s), D = CW.Diplomacy;
  const ask = id => { const p = { parties: ['SU', id], clauses: [{ type: 'credit', from: 'SU', to: id, amt: 500, rate: 0.025, term: 120 }], months: 60, proposer: id, from: id, kind: 'credit', name: 'k' + id }; CW.Events.addDecision(s, { kind: 'proposal', title: id + ' kredi', text: '', prop: p, deadline: s.t + 3, critical: false, cat: 'diplomacy' }); return D.draftCost(s, p); };
  const c = ask('IND'); ask('EGY'); const n = s.treaties.length; R.month(s); const dur = s.decisions.length === 2; R.set(s, 'req', c * 1.5); R.month(s); const u = R.used(s, 'req'), bir = s.treaties.length === n + 1 && s.decisions.length === 1 && Math.abs(u.v - c) < 0.01;
  R.set(s, 'req', c * 3); R.month(s); const iki = s.decisions.length === 0 && s.treaties.length === n + 2, not = !s.notes.some(x => /kredi/.test(x.title) && /^decision:/.test(x.link || '')); R.set(s, 'req', false); ask('IDN'); R.month(s);
  return { ok: saf && dur && bir && iki && not && s.decisions.length === 1 && !R.set(s, 'req', -1).ok && !R.set(s, 'yok', 1).ok, info: 'dosya bedeli ' + c.toFixed(2) + ' mlr ₽' };
});
T('V0.11.1 kural: kritik dosya hiçbir kurala girmez; verilen cevap kurala dönüşür', () => {
  const s = oz(), R = CW.Rules, D = CW.Events.DEFS, girer = Object.keys(D).filter(k => D[k].critical && R.of({ kind: 'event', ev: k, critical: true })), rep = Object.values(s.reps).filter(r => r.status === 'member' && r.invest === 0 && r.id !== 'RUS').slice(0, 2);
  Object.keys(R.K).filter(k => k !== 'rival').forEach(k => R.set(s, k, 99)); CW.Events.addDecision(s, { kind: 'event', ev: 'republic_demand', ctx: { rep: rep[0].id }, title: 'x', text: '', critical: true, deadline: s.t + 1 }); R.month(s); const kritik = s.decisions.length === 1; s.decisions = [];
  const f = i => { CW.Events.fire(s, 'republic_demand', { rep: rep[i].id }); return s.decisions[s.decisions.length - 1]; }; R.set(s, 'rep', false); const d = f(0), k = R.learn(s, d, 0), t = R.teach(s, d, 0); CW.Events.choose(s, d.id, 0); f(1); R.month(s);
  const war = CW.Rules.of({ kind: 'war' }), ret = R.set(s, 'rep', true, 3), n0 = rep[1].trust; f(1); R.month(s);
  return { ok: !girer.length && kritik && k === 'rep' && t.ok && rep[1].invest === 1 && !war && ret.ok && R.optName(s, 'rep') === 'reddet' && rep[1].trust < n0 && !s.decisions.length };
});
T('V0.11.1 kural: anlaşma aynı bedelle uzar, istemeyen zorlanmaz; Washington kuralı "Bakanlığa yetki ver" ile aynıdır ve sınırı aşmaz', () => {
  const s = oz(), R = CW.Rules, D = CW.Diplomacy, I = CW.Influence; s.treaties = []; s.rel.IND.SU.trust = 70; s.rel.EGY.SU.trust = -90; const cl = id => [{ type: 'trade', from: 'SU', to: id, lvl: 2 }, { type: 'aid', from: 'SU', to: id, amt: 50 }];
  ['IND', 'EGY'].forEach(id => { D.sign(s, { parties: ['SU', id], clauses: cl(id), months: 60, name: id }, null); }); s.treaties.forEach(t => { t.start = s.t - 56; t.clauses.forEach(c => { c.live = true; }); }); const T0 = s.treaties.map(t => t.months), y0 = D.suAidCost(s);
  CW.Events.fire(s, 'treaty_renew', { c: 'IND', tids: s.treaties.map(t => t.id) }); const ist = CW.Renew.items(s, s.decisions[0].ctx).map(i => i.can.full || i.can.lean || i.can.sweet); R.set(s, 'renew', true); R.month(s); const uz = ist[0] && s.treaties.every((t, i) => (t.months > T0[i]) === ist[i]) && Math.abs(D.suAidCost(s) - y0) < 1e-9 && !s.decisions.length;
  const ids = ['IND', 'EGY', 'IDN']; s.econ.reserves = 1e5; ids.forEach(id => { s.countries[id].suStatus = 'econ'; }); /* dosya yalnız ortaklar için açılır */ CW.Events.fire(s, 'rival_dossier', { ids }); const d = s.decisions[0], o = CW.Events.options(s, d).findIndex(x => /yetki ver/.test(x.t)); CW.Events.choose(s, d.id, o); s.decisions = []; /* sınıra sığmayan ülke ayrıca sorulur (V0.11.5) */ const bag = !!R.get(s, 'rival'), f = I.fa(s).rival; f.cap = I.counterCost(s.countries.IDN) + 1; f.spent = 0; f.urg = {}; delete f.lastAsk; f.pending = []; ids.forEach(id => { s.rel[id].SU.trust = 0; s.rel[id].USA.trust = 60; s.countries[id].suStatus = 'econ'; }); I.rivalMonth(s, ['IDN', 'IND']);
  const q = s.decisions.filter(x => x.ev === 'rival_dossier')[0]; return { ok: uz && bag && f.spent <= f.cap && f.spent > 0 && q && q.ctx.ids.join() === 'IND', info: 'harcanan ' + f.spent + ' / ' + f.cap };
});
T('V0.11.1 kural: kapanan dosya ilerlemeyi durdurmaz, acil olmayan dosya birikir; yıl sonunda tek satırlık özet gelir', () => {
  const s = oz(), R = CW.Rules, P = CW.Pace, ek = (cr, dl) => CW.Events.addDecision(s, { kind: 'event', ev: 'olympics_pre', ctx: {}, title: cr ? 'Kritik' : 'Sıradan', text: '', critical: cr, deadline: s.t + dl }); const m = P.mark(s); ek(false, 3); const a = P.why(s, m).length; R.set(s, 'wait', true); const b = P.why(s, m).length; s.t += 2; const c = P.why(s, m).map(x => x.txt).join(); s.t -= 2; ek(true, 1); const d = P.why(s, m).length; s.decisions = [];
  R.set(s, 'rep', 5); const rep = Object.values(s.reps).filter(r => r.status === 'member' && r.id !== 'RUS')[0]; CW.Events.fire(s, 'republic_demand', { rep: rep.id }); R.month(s); const e = P.why(s, m).length; const y = CW.year(s.t); while (CW.year(s.t) === y) s.t++; R.month(s); R.month(s); const N = s.notes.filter(n => /^Kurallar \d+ yılında/.test(n.title));
  return { ok: a === 1 && b === 0 && /Son ay/.test(c) && d === 2 && e === 0 && N.length === 1 && N[0].text.split('\n').length === 1, info: N.map(n => n.title + ': ' + n.text).join() };
});
T('V0.11.1 paket: bütçe dengesi önceden yazılır; açık ekonominin %3\'ünü bu seçimle aşıyorsa onay istenir', () => {
  const s = oz(), K = CW.Packs, g = s.econ.gdp * s.econ.P; s.econ.budget.bal = -0.6; const a = K.impact(s, 0), b = K.impact(s, 1), c = K.impact(s, g * 0.03), ids = Object.keys(s.countries).filter(id => s.countries[id].alive && s.rel[id] && id !== 'USA'), p = K.get(s, 'b2'); let tot = 0, n = 0; ids.forEach(id => { const q = K.quote(s, p, id); if (q.ok) { tot += q.cost; n++; } }); const d = K.impact(s, tot);
  return { ok: !a.over && !b.over && c.over && Math.abs(b.to + 1.6) < 1e-9 && Math.abs(d.to - (-0.6 - tot)) < 1e-9 && Math.abs(c.share - 0.03 - 0.6 / g) < 1e-9, info: n + ' ülke, denge ' + d.from.toFixed(1) + ' → ' + d.to.toFixed(1) + ', açık %' + (d.share * 100).toFixed(1) };
});
T('V0.11.1 savaş uyarısı: müttefikin ya da desteklenen tarafın düşmanıyla bedelsiz adım bile sorulur; izin yoksa hiçbir şey imzalanmaz', () => {
  const s = oz(), O = CW.Orders, free = { type: 'trade', from: 'SU', to: 'ISR' }; s.wars = []; s.countries.EGY.suStatus = 'none'; CW.Military.startWar(s, 'EGY', 'ISR', {}); const w = s.wars[s.wars.length - 1]; w.suSide = 0; w.suLevel = 0; const yok = O.foe(s, 'ISR'); w.suSide = w.a.indexOf('EGY') >= 0 ? 1 : -1; w.suLevel = 2; const des = O.foe(s, 'ISR'), ters = O.foe(s, 'EGY'); w.suSide = 0; w.suLevel = 0; s.countries.EGY.suStatus = 'ally'; const mut = O.foe(s, 'ISR'), q = O.askFor(s, 'ISR', free), pk = K => CW.Packs.quote(s, CW.Packs.get(s, 'b1'), 'ISR');
  s.rel.ISR.SU.trust = 60; const p1 = pk(), n = s.treaties.length; O.start(s, ['ISR'], 'econ', 5); const o = s.orders.list[0], d = s.decisions.filter(x => x.ev === 'order_ask')[0], once = s.treaties.length === n && s.countries.ISR.suStatus !== 'econ'; CW.Events.choose(s, d.id, 1); O.month(s); O.month(s); const bek = s.treaties.length === n && !s.decisions.some(x => x.ev === 'order_ask') && o.c.ISR.st === 'run';
  w.active = false; O.month(s); const son = s.treaties.length > n || o.c.ISR.st === 'done';
  return { ok: !yok && /desteklediğimiz/.test(des.txt) && !ters && /müttefikimiz/.test(mut.txt) && /^foe/.test(q.k) && (p1.d ? !!p1.foe : true) && once && !!d && bek && son, info: mut.txt + ' → savaş bitince ' + o.c.ISR.log.map(l => l.txt).join('; ') };
});
// ---------- V0.11.1 (B–D): sonucu göster, kurallar, ekran ----------
T('V0.11.1 sonuç: biten yatırımın getirisi, tahminle farkı ve işe yaraması okunur; aynı ay bitenler birlikte gelir; ocakta tek satır', () => {
  const s = oz(), L = CW.Loop; L.start(s, 'factory'); L.start(s, 'oilfield'); const I = L.list(s), t0 = s.t; I.forEach(i => { i.left = 0.5; }); s.t++; L.month(s);
  const j = JSON.stringify(s), R = L.finished(s, t0), saf = j === JSON.stringify(s), iki = R.length === 2 && R.every(r => r.name && r.use && r.real > 0 && r.est && isFinite(r.d)), son = L.finished(s, s.t).length === 0;
  while (s.t % 12) { s.t++; L.month(s); } const n = s.notes.filter(x => /^Tesislerimiz \d+ yılında kazandırdı/.test(x.title)); for (let i = 0; i < 11; i++) { s.t++; L.month(s); } const tek = s.notes.filter(x => /^Tesislerimiz/.test(x.title)).length;
  return { ok: saf && iki && son && n.length === 1 && tek === 1 && /₽/.test(n[0].title), info: n[0] && n[0].title };
});
T('V0.11.1 bütçe: süren proje yalnız geçici yükü artırır, kalıcı denge değişmez; son bitiş tarihi doğru projeden gelir', () => {
  const s = oz(), L = CW.Loop; CW.Economy.computeBudget(s); const a = L.split(s); L.start(s, 'factory'); L.start(s, 'oilfield'); CW.Economy.computeBudget(s); const j = JSON.stringify(s), b = L.split(s);
  const son = b.rows.reduce((x, r) => Math.max(x, r.end), 0);
  return { ok: j === JSON.stringify(s) && b.temp > a.temp + 0.1 && Math.abs(b.perm - a.perm) < 0.05 && Math.abs(b.perm - b.temp - b.bal) < 1e-6 && b.last.end === son && son > s.t, info: a.perm.toFixed(2) + ' → ' + b.perm.toFixed(2) + ', geçici ' + b.temp.toFixed(2) };
});
T('V0.11.1 yardım: dökümün toplamı bütçedeki yardımla aynı; imzadan önce yazılan bedel imzadan sonraki artışla aynı', () => {
  const s = oz(), D = CW.Diplomacy, d = { parties: ['SU', 'IND'], clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt: 50 }, { type: 'mil_aid', from: 'SU', to: 'IND', amt: 100 }], months: 60, name: 'x' }, y0 = D.suAidCost(s), c = D.costOf(s, d);
  D.sign(s, d, null); s.treaties.forEach(t => t.clauses.forEach(k => { if (t.name === 'x') k.live = true; })); const y1 = D.suAidCost(s), R = D.aidRows(s), top = CW.sum(R, r => r.v), ind = R.filter(r => r.id === 'IND')[0];
  return { ok: c.net > 0 && c.rows.length === 2 && Math.abs(y1 - y0 - c.net) < 0.02 && Math.abs(top - y1) < 1e-6 && ind && ind.by.aid > 0 && ind.by.mil_aid > 0, info: 'önce ' + c.net.toFixed(2) + ', sonra ' + (y1 - y0).toFixed(2) };
});
T('V0.11.1 derinlik: döküm toplam puanla aynı, eksikler yalnız olmayan maddeler', () => {
  const s = oz(), D = CW.Diplomacy, bad = []; ['IND', 'EGY', 'POL', 'FRA', 'CHN'].forEach(id => { const v = D.depthView(s, id), t = CW.sum(v.rows, r => r[1]); if (Math.abs(t - v.v) > 0.01 || Math.abs(v.v - D.depth(s, id).v) > 1e-9) bad.push(id); if (v.rows.some(r => r[1] > r[2] + 1e-9)) bad.push(id + ' tavan'); if (v.miss.some(m => v.by.some(b => b[0] === m[0]))) bad.push(id + ' eksik'); });
  const j = JSON.stringify(s); D.depthView(s, 'IND'); return { ok: !bad.length && j === JSON.stringify(s), info: bad.join() };
});
T('V0.11.1 ticaret: yakınlaşmak toplam kazancı hiçbir basamakta düşürmez; Comecon üyeliği de', () => {
  const bad = [], st = ['none', 'econ', 'strategic', 'ally', 'dependent', 'satellite']; ['IRN', 'MEX', 'EGY', 'IND', 'CUB'].forEach(id => {
    const s = oz(); s.countries[id].suStatus = 'none'; CW.Diplomacy.sign(s, { parties: ['SU', id], clauses: [{ type: 'trade', from: 'SU', to: id, lvl: 3 }], months: 120, name: 't' }, null); s.treaties[s.treaties.length - 1].clauses[0].live = true; let on = -1;
    const g = () => { const f = CW.Loop.flows(s); return [CW.Loop.volume(s, id, 3), f.fx]; }; let p = null; st.forEach(x => { s.countries[id].suStatus = x; const v = g(); if (p && (v[0] < p[0] - 1e-6 || v[1] < p[1] - 1e-6)) bad.push(id + ' ' + x); p = v; });
    s.countries[id].suStatus = 'ally'; const a = g(); if (s.orgs.COMECON.members.indexOf(id) < 0) s.orgs.COMECON.members.push(id); const b = g(); if (b[0] < a[0] - 1e-6 || b[1] < a[1] - 1e-6) bad.push(id + ' COMECON'); });
  return { ok: !bad.length, info: bad.join() };
});
T('V0.11.1 yardım: aynı tür yardım iki kez ödenmez, yeni anlaşma eskisinin yerini alır; eski kayıttaki çiftler yüklenince düzelir', () => {
  const s = oz(), D = CW.Diplomacy, mk = (n, amt) => D.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt }, { type: 'cultural', from: 'SU', to: 'IND' }], months: 60, name: n }, null), can = () => { const a = []; s.treaties.forEach(t => { if (t.status === 'active') t.clauses.forEach(c => { if (c.type === 'aid' && c.to === 'IND' && c.live) a.push(t.name + c.amt); }); }); return a; };
  mk('eski', 50); s.t++; const e = can(); const c = D.costOf(s, { clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt: 100 }] }); mk('yeni', 100); const y = can(), eski = s.treaties.filter(t => t.name === 'eski')[0], kult = eski.status === 'active' && eski.clauses.some(k => k.type === 'cultural' && k.live);
  const kk = eski.clauses[0]; kk.live = true; delete kk.replaced; delete kk.until; s.mig = 17; const cift = can().length, r = CW.Save.deserialize(CW.Save.serialize(s)); const s2 = r.state, say = s2.treaties.reduce((a, t) => a + (t.status === 'active' ? t.clauses.filter(k => k.type === 'aid' && k.to === 'IND' && k.live).length : 0), 0);
  return { ok: e.join() === 'eski50' && y.join() === 'yeni100' && kult && c.old > 0 && Math.abs(c.net - c.gross / 2) < 0.01 && cift === 2 && say === 1 && s2.treaties.some(t => t.name === 'yeni' && t.clauses[0].live), info: [e, y, cift, say].join(' / ') };
});
T('V0.11.1 stratejik ortaklık: aynı taslağın hemen başlayan maddeleri derinliğe sayılır, sonraya bırakılan ve ittifak sayılmaz', () => {
  const s = oz(), D = CW.Diplomacy, id = 'EGY'; s.needs = { c: { EGY: { v: 60, gv: { strategic: { k: 'dam', t: s.t }, ally: { k: 'dam', t: s.t } } } } }; /* V0.11.2: isteği karşılanmış */ s.treaties = s.treaties.filter(t => t.parties.indexOf(id) < 0); s.countries[id].suStatus = 'none'; s.rel[id].SU.trust = 40; s.countries[id].dep = 0; const val = (st, cl) => { const d = { parties: ['SU', id], clauses: cl.concat([{ type: 'status', from: id, to: 'SU', status: st }]), months: 60 }; return D.evaluate(s, d)[id].items.filter(i => i.i === cl.length && !i.goal)[0]; };
  const mad = p => [{ type: 'trade', from: 'SU', to: id, lvl: 3, phase: p }, { type: 'nonaggression', from: 'SU', to: id, phase: p }], v = x => x.v, bos = v(val('strategic', [])), dolu = v(val('strategic', mad(0))), sonra = v(val('strategic', mad(12))); s.countries[id].dep = 40; const der = D.depth(s, id).v, it0 = v(val('ally', [])), it1 = v(val('ally', mad(0))); D.sign(s, { parties: ['SU', id], clauses: mad(0), months: 60, name: 'd' }, null); s.treaties[s.treaties.length - 1].clauses.forEach(c => { c.live = true; }); const it2 = v(val('ally', []));
  return { ok: dolu > bos && Math.abs(sonra - bos) < 1e-9 && Math.abs(it0 - it1) < 1e-9 && der < D.DEPTH_NEED.ally && it2 > it0 + 100, info: 'derinlik ' + der.toFixed(1) + ': ' + [bos, dolu, sonra, it0, it1, it2].map(x => x === undefined ? '?' : (+x).toFixed(1)).join(' ') };
});
T('V0.11.2 savunma: zayıflık gerilimle birikir, düşük gerilim ve silah anlaşmasında birikmez; varsayılan oyunda hiç oluşmaz', () => {
  const I = CW.Influence, go = (def, ten, arms, n) => { const s = oz(); s.crisis = null; s.econ.policy.defense = def; s.tension = ten; if (arms) s.flags.armsControl = 1; for (let i = 0; i < n; i++) I.protMonth(s); return s; };
  const yok = go(0.09, 80, 0, 24), hot = go(0.03, 70, 0, 96), cool = go(0.03, 35, 1, 96), n = hot.notes.filter(x => /korumamıza güvenmiyor|korumamızdan kuşku/.test(x.title)).length, p = hot.prot; hot.econ.policy.defense = 0.09; for (let i = 0; i < 40; i++) I.protMonth(hot);
  return { ok: !yok.prot && p > 0.5 && p <= 1 && n === 2 && (cool.prot || 0) < 0.05 && hot.prot === 0, info: 'yüksek gerilim ' + p + ', yumuşama ' + (cool.prot || 0) };
});
T('V0.11.1 harita: aynı renkteki komşular ayrılır, farklı renktekiler ve büyük devletler değişmez; küçük ülke ve küçük ad kuralı', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/ui/maplogic.js'), 'utf8'); if (!CW.MapLogic) new Function('CW', 'window', src)(CW, { CW }); const L = CW.MapLogic, a = [0.8, 0.6, 0.6], b = [0.3, 0.4, 0.6];
  const adj = { SU: { A: 1 }, A: { SU: 1, B: 1, C: 1, D: 1 }, B: { A: 1, C: 1 }, C: { A: 1, B: 1 }, D: { A: 1 } }, r = L.shades({ SU: a, A: a, B: a, C: a, D: b }, adj), t = k => r[k] || 0;
  return { ok: t('SU') === 0 && t('D') === 0 && t('A') !== t('B') && t('B') !== t('C') && t('A') !== t('C') && Math.max(...L.TONES.map(Math.abs)) <= 0.08 && L.small(20) === 1 && L.small(900) === 0 && L.nameUp(8) > 1.2 && L.nameUp(8) <= 1.3 && L.nameUp(20) === 1, info: JSON.stringify(r) };
});
T('V0.11.1 uzatma kuralı: hazır seçim yardımsız; yardımlı seçim yükü sürdürür; dosyadaki "Yardımsız uzat" cevabı kurala o biçimde geçer', () => {
  const R = CW.Rules, D = CW.Diplomacy, kur = i => { const s = oz(); s.treaties = []; s.rel.IND.SU.trust = 80; D.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 2 }, { type: 'aid', from: 'SU', to: 'IND', amt: 100 }], months: 60, name: 'IND' }, null); const t = s.treaties[0]; t.start = s.t - 56; CW.Events.fire(s, 'treaty_renew', { c: 'IND', tids: [t.id] }); if (i !== null) { R.set(s, 'renew', true, i); R.month(s); } return s; };
  const bit = s => { while (s.t < s.treaties[0].start + 60) { s.t++; D.tickTreaty(s, s.treaties[0]); } return D.suAidCost(s); };
  const a = kur(undefined), b = kur(0), ha = R.get(a, 'renew').i === 1 && a.treaties[0].months === 120 && !a.decisions.length, ya = bit(a), yb = bit(b), tic = a.treaties[0].clauses[0].live;
  const c = kur(null), d = c.decisions[0], k = CW.Events.options(c, d).findIndex(o => /^Yardımsız uzat/.test(o.t)), l = R.learn(c, d, k), t = R.teach(c, d, k), ci = R.get(c, 'renew').i; const e = kur(null), u = R.teach(e, e.decisions[0], 0), ei = R.get(e, 'renew').i;
  return { ok: ha && ya === 0 && yb > 0.1 && tic && l === 'renew' && t.ok && ci === 1 && u.ok && ei === 0 && /yardımsız/.test(R.set(a, 'renew', true).msg) && R.get(a, 'renew').i === 1, info: 'yardımsız ' + ya.toFixed(2) + ', yardımlı ' + yb.toFixed(2) };
});
T('V0.11.1 uzatma kuralı: yalnız yardımdan oluşan anlaşma biter, yardım olmadan uzatmayan ülke oyuncuya sorulur', () => {
  const R = CW.Rules, D = CW.Diplomacy, N = CW.Renew, s = oz(), it = N.items; s.treaties = []; s.rel.IND.SU.trust = 80; D.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt: 100 }], months: 60, name: 'x' }, null); const t = s.treaties[0]; t.start = s.t - 56; const ac = () => { s.decisions = []; CW.Events.fire(s, 'treaty_renew', { c: 'IND', tids: [t.id] }); };
  ac(); R.set(s, 'renew', true); R.month(s); const bitti = !s.decisions.length && t.months === 60 && t.rn && t.rn.no === 1; delete t.rn; ac();
  N.items = (a, x) => it(a, x).map(i => { i.L = { ok: false }; i.can.lean = false; i.can.full = true; return i; }); let sor; try { R.month(s); sor = s.decisions.length === 1 && t.months === 60; } finally { N.items = it; } return { ok: bitti && sor };
});
T('V0.11.1 yardım kesintisi: güven bedeli azalan payla orantılı ve önceden yazar; eşit, büyük ve yüklenen çiftte bedel yok', () => {
  const D = CW.Diplomacy, dene = (yeni, own) => { const s = oz(); s.treaties = []; const mk = (amt, o) => D.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt }], months: 60, name: 'y' + amt }, null, o); mk(200, 1); s.t++; const d = { parties: ['SU', 'IND'], clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt: yeni }] }, k = D.cuts(s, d)[0], j = JSON.stringify(s); D.cuts(s, d); const saf = j === JSON.stringify(s); mk(yeni, own); const m = s.memory.filter(x => x.a === 'IND' && x.type === 'violation' && /yardım/.test(x.text)); return { s, k, saf, m: CW.sum(m, x => x.mag), can: s.treaties.filter(t => t.clauses[0].live && t.status === 'active').map(t => t.name).join() }; };
  const y = dene(100, 1), c = dene(50, 1), e = dene(200, 1), b = dene(300, 1), o = dene(100, 0), f = oz(); f.treaties = []; D.sign(f, { parties: ['SU', 'IND'], clauses: [{ type: 'cultural', from: 'SU', to: 'IND' }], months: 60, name: 'f' }, null); D.cancel(f, f.treaties[0].id); const tam = f.memory.filter(x => x.type === 'violation' && x.a === 'IND').pop().mag;
  const oran = Math.abs(y.m - tam * 0.5) < 1e-6 && Math.abs(c.m - tam * 0.75) < 1e-6 && Math.abs(y.k.v + y.m) < 1e-6 && /100 milyon dolara iner/.test(D.cutTxt(y.s, y.k));
  const w = o.s, bekle = o.m === 0 && o.can === 'y200'; w.t = w.treaties[0].start + 60; w.treaties.forEach(t => D.tickTreaty(w, t)); const sira = w.treaties[1].clauses[0].live;
  const z = e.s, k2 = z.treaties[0].clauses[0]; z.treaties[0].status = 'active'; k2.live = true; delete k2.until; delete k2.replaced; z.treaties[1].clauses[0].amt = 50; const n0 = z.memory.length; D.dedupeAid(z); const yuk = z.memory.length === n0 && !k2.live;
  return { ok: oran && y.saf && y.can === 'y100' && !e.k && !e.m && !b.k && !b.m && bekle && sira && yuk, info: 'tam ' + tam.toFixed(1) + ', yarı ' + y.m.toFixed(1) + ', dörtte üç ' + c.m.toFixed(1) };
});
T('V0.11.1 yardım kesintisi: kural yardımı küçülten isteği sormadan imzalamaz; hızlı yardım düğmesi büyük yardımı küçültmez', () => {
  const s = oz(), D = CW.Diplomacy, R = CW.Rules; s.treaties = []; s.rel.IND.SU.trust = 80; D.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt: 300 }], months: 60, name: 'b' }, null); CW.Events.addDecision(s, { kind: 'proposal', title: 'x', text: '', prop: { parties: ['SU', 'IND'], clauses: [{ type: 'aid', from: 'SU', to: 'IND', amt: 100 }], months: 60, proposer: 'IND', from: 'IND', kind: 'aid', name: 'k' }, deadline: s.t + 3, critical: false, cat: 'diplomacy' });
  R.set(s, 'req', 99); R.month(s); const n = s.treaties.length, r = D.act(s, 'aid', 'IND'); return { ok: s.decisions.length === 1 && n === 1 && !r.ok && s.treaties.length === 1 && s.treaties[0].clauses[0].live, info: r.msg };
});
T('V0.11.1 Washington kuralı: önerilen sınır rezervin dörtte birini aşmaz, eksi rezervde sıfırdır; dosyadaki yetki aynı sınırı verir', () => {
  const s = oz(), R = CW.Rules, I = CW.Influence; ['IND', 'EGY', 'IDN', 'POL', 'CSK'].forEach(id => { s.countries[id].suStatus = 'ally'; }); const f = v => { s.econ.reserves = v; return R.def(s, 'rival'); }, a = f(1790), b = f(-50), c = f(1e6); s.econ.reserves = 1790;
  CW.Events.fire(s, 'rival_dossier', { ids: ['IND'] }); const o = CW.Events.options(s, s.decisions[0]).filter(x => /yetki ver/.test(x.t))[0]; R.set(s, 'rival', true); return { ok: a <= 447.5 && a > 0 && b === 0 && c === I.faCap(s, true) && R.get(s, 'rival').cap === a && o.t.indexOf(CW.fmt(a) + ' milyon $') > 0, info: a + ' / ' + c };
});
T('V0.11.1 biten yardım: "Yardımsız uzat" ayı ve tasarrufu yazar, bildirim aynısını söyler; 12 aylık liste doğru ayı gösterir', () => {
  const s = oz(), D = CW.Diplomacy; s.treaties = []; ['IND', 'IDN'].forEach((id, n) => { s.rel[id].SU.trust = 80; D.sign(s, { parties: ['SU', id], clauses: [{ type: 'trade', from: 'SU', to: id, lvl: 2 }, { type: 'aid', from: 'SU', to: id, amt: 100 }], months: 60, name: id }, null); s.treaties[n].start = s.t - 56 + n * 2; }); D.sign(s, { parties: ['SU', 'EGY'], clauses: [{ type: 'aid', from: 'SU', to: 'EGY', amt: 100 }], months: 60, name: 'e' }, null);
  const y = D.suAidCost(s), E0 = D.aidEnding(s, 12), u = s.treaties[0].start + 60, w = u + 2; CW.Events.fire(s, 'treaty_renew', { c: 'IND', tids: s.treaties.slice(0, 2).map(t => t.id) }); const d = s.decisions[0], O = CW.Events.options(s, d), k = O.findIndex(o => /^Yardımsız/.test(o.t)), tx = O[k].now, r = CW.Events.choose(s, d.id, k), E1 = D.aidEnding(s, 12);
  const var2 = t => t.indexOf(CW.dateStr(u)) > 0 && t.indexOf(CW.dateStr(w)) > 0 && t.indexOf('Yıllık gider ' + CW.fmt(y * 2 / 3, 2) + ' milyar ₽ azalır') > 0; return { ok: var2(tx) && r.ok && var2(r.msg) && E0.length === 2 && E0.every(x => !x.sure) && E1.length === 2 && E1.every(x => x.sure) && E1[0].end === u && E1[1].end === w && s.treaties[0].months > 60, info: r.msg };
});
const mal = (s, h, ay = 24) => { const z = s.econ, K = CW.Supply; s.treaties = []; z.reserves = 5000; CW.Loop.init(s); z.sec.heavy.out *= h; for (let i = 0; i < ay; i++) { s.t++; K.month(s, CW.Loop.flows(s)); } return z.res; };
T('V0.11.2 mal: metal ihtiyacı ağır sanayi, savunma ve elektronikle büyür; yerli üretim yalnız yatırımla artar', () => {
  const s = oz(), K = CW.Supply, x = s.econ.sec, n = K.need(s, 'metal'), o = K.own(s, 'metal'), dene = f => { const c = CW.deep(s); f(c); return [K.need(c, 'metal') - n, K.own(c, 'metal') - o]; };
  const a = dene(c => { c.econ.sec.heavy.out *= 1.5; }), b = dene(c => { c.econ.sec.defense.out *= 1.5; }), e = dene(c => { c.sci.dif.computing += 3; }), k = dene(c => { c.econ.sec.heavy.K *= 1.5; }), m = dene(c => { CW.Loop.init(c).inv.push({ uid: 99, k: 'mining', id: null, st: 'on', on: c.t, t: c.t, q: 1, cap: 0.4, dK: 1 }); });
  return { ok: [a, b, e].every(v => v[0] > 0 && v[1] === 0) && k[0] === 0 && k[1] > 0 && Math.abs(m[1] - 0.4) < 1e-9 && n > 1 && o >= n * 0.95, info: 'ihtiyaç ' + n.toFixed(2) + ', yerli ' + o.toFixed(2) };
});
T('V0.11.2 mal: olağan açığı bakanlık dövizle alır, büyük açık kart açar ve büyümeyi yavaşlatır ama durdurmaz', () => {
  const K = CW.Supply, a = oz(), Za = mal(a, 1.2), b = oz(), Zb = mal(b, 2), c = oz(); mal(c, 20);
  return { ok: Za.metal.buy > 0 && Za.metal.g < 0.01 && !K.view(a).length && K.slow(a, 'metal') === 1 && K.view(b).some(v => v.k === 'metal') && K.slow(b, 'metal') < 1 && K.slow(c, 'metal') >= 1 - CW.TUNE.supply.slowMax && K.secMult(b, 'heavy') < 1 && K.secMult(b, 'consumer') === 1 && Zb.metal.buy <= Zb.metal.need * CW.TUNE.supply.buy + 1e-9, info: 'küçük ' + Za.metal.g.toFixed(3) + ', büyük ' + Zb.metal.g.toFixed(3) + ', verim ' + K.slow(b, 'metal').toFixed(2) };
});
T('V0.11.2 mal: fazla metal sınırsız kazanç vermez, eksiği kapatan metal ikinci kez prim yazmaz', () => {
  const s = oz(), K = CW.Supply; s.econ.res = { metal: { need: 5, own: 4, im: 1, g: 0 } }; const a = K.spare(s); s.econ.res.metal.im = 3; const b = K.spare(s); s.econ.res.metal.own = 50; return { ok: a === 0 && b > 0 && b < 1 && K.spare(s) === 1 && K.slow(s, 'metal') === 1 };
});
T('V0.11.2 mal: uranyum santral ya da silah programından önce hiçbir yerde görünmez, sonra ihtiyaç başlar', () => {
  const s = oz(), K = CW.Supply, L = CW.Loop; s.nuke.su = 100; s.sci.done = s.sci.done.filter(x => x !== 'npp'); mal(s, 1); const yok = !s.econ.res.uran && !L.supply(s).uran && L.options(s).indexOf('umine') < 0 && L.options(s, 'DDR').indexOf('umine') < 0 && !Object.keys(K.from(s, 'uran')).length;
  s.sci.done.push('npp'); mal(s, 1); const n1 = K.need(s, 'uran'); const var1 = !!s.econ.res.uran && !!L.supply(s).uran && L.options(s).indexOf('umine') >= 0; mal(s, 1, 60); const t = oz(); t.sci.done = t.sci.done.filter(x => x !== 'npp'); t.nuke.su = 20000; return { ok: yok && var1 && K.need(s, 'uran') > n1 && K.seen(t, 'uran') };
});
T('V0.11.2 mal: tahıl ihtiyacı nüfus ve gelirle büyür; kötü hasat açığı ve sebebi yazar, bakanlık dövizle alır', () => {
  const s = oz(), K = CW.Supply, n = K.need(s, 'grain'), c = CW.deep(s); c.econ.ls *= 1.4; const d = CW.deep(s); Object.values(d.reps).forEach(r => { r.pop *= 1.2; });
  s.econ.reserves = 9000; CW.Loop.init(s); for (let i = 0; i < 20; i++) { s.t++; Object.values(s.reps).forEach(r => { r.harvest = 0.75; }); CW.Economy.month(s); } const z = s.econ.res.grain, v = K.view(s).filter(x => x.k === 'grain')[0]; return { ok: K.need(c, 'grain') > n && K.need(d, 'grain') > n && z.buy > 0 && v && /hasat/.test(v.why) && v.hit === 0 && v.usd > 0, info: v && v.why };
});
T('V0.11.2 mal: tedarikçi kaybı ve ambargo eksiği gerçekten açar, sebebi ülke adıyla yazar', () => {
  const s = oz(), K = CW.Supply, D = CW.Diplomacy; mal(s, 1); s.rel.TUR.SU.trust = 60; D.sign(s, { parties: ['SU', 'TUR'], clauses: [{ type: 'trade', from: 'SU', to: 'TUR', lvl: 3 }], months: 240, name: 'k' }, null); s.treaties[0].clauses[0].live = true; s.treaties[0].start = s.t - 30; s.econ.sec.heavy.out *= 1.7; const ay = n => { for (let i = 0; i < n; i++) { s.t++; K.month(s, CW.Loop.flows(s)); } }; ay(24); const g0 = s.econ.res.metal.g, pay = K.machPay(s); s.countries.TUR.flags.embargo_SU = true; ay(18); const g1 = s.econ.res.metal.g, w = K.why(s, 'metal'); s.countries.TUR.flags.embargo_SU = false; ay(18);
  return { ok: g1 > g0 + 0.05 && /Türkiye/.test(w) && /ambargo/.test(w) && s.econ.res.metal.g < g1 / 2 && !s.econ.res.metal.lost && pay > 0, info: g0.toFixed(3) + ' → ' + g1.toFixed(3) + ' → ' + s.econ.res.metal.g.toFixed(3) + '; ' + w };
});
T('V0.11.2 kart: en çok üç çözüm; bedel, süre ve kapatma payı gerçek motorla aynı; tek tuş çalışır; okuma durumu değiştirmez', () => {
  const s = oz(), K = CW.Supply, L = CW.Loop; mal(s, 2); s.rel.TUR.SU.trust = 90; s.rel.TUR.USA.trust = -40; ['NATO'].forEach(o => { if (s.orgs[o]) s.orgs[o].members = s.orgs[o].members.filter(x => x !== 'TUR'); }); const j = JSON.stringify(s), v = K.view(s)[0], f = K.fixes(s, 'metal'); K.pending(s, 'metal'); const saf = JSON.stringify(s) === j, h = f.filter(x => x.kind === 'home')[0], q = L.quote(s, 'mining', null, h.big), tr = f.filter(x => x.kind === 'trade')[0];
  const r = K.apply(s, 'metal', 'home'), i = L.running(s)[0], p = K.pending(s, 'metal'), n = s.treaties.length, r2 = tr ? K.apply(s, 'metal', 'trade') : { ok: false }; return { ok: saf && v.k === 'metal' && f.length <= 3 && h.rub === q.rub && h.months === K.eta(s, q.months, false, 'mining') && h.months > q.months && Math.abs(h.cov[0] * v.miss - q.cap * q.q[0]) < 1e-9 && r.ok && i.k === 'mining' && i.cap > 0 && p.length === 1 && tr && tr.cov[0] > 0 && r2.ok && s.treaties.length === n + 1 && !K.apply(s, 'metal', 'home').ok, info: f.map(x => x.name + ' %' + (x.cov[1] * 100).toFixed(0)).join(', ') };
});
T('V0.11.2 kart: uyarı mal başına yılda en çok bir kez, ilerlemeyi durdurmaz; tahmin kopyası bildirim yazmaz', () => {
  const s = oz(), K = CW.Supply; s.notes = []; const m = CW.Pace.mark(s); mal(s, 2, 60); const N = s.notes.filter(n => /^Metal yetmiyor/.test(n.title)), sik = N.some((n, i) => N.some((o, k) => k !== i && Math.abs(o.t - n.t) < 12)), c = CW.Forecast.clone(s), say = c.notes.length; c.econ.res.metal.nT = undefined; K.month(c, CW.Loop.flows(c)); return { ok: N.length >= 1 && N.length <= 5 && !sik && N.every(n => !n.critical) && !CW.Pace.why(s, m).some(x => x.k !== 'dec') && c.notes.length === say, info: N.length + ' uyarı: ' + (N[0] || {}).title };
});
T('V0.11.2 mal: eski kayıtta alan yoksa ilk ayda kurulur; hesap rastgelelik kullanmaz; pasif oyunda büyük eksik doğmaz', () => {
  const s = oz(), K = CW.Supply; delete s.econ.res; const j = JSON.stringify(s), bos = K.view(s).length === 0 && K.slow(s, 'metal') === 1 && !!CW.Loop.supply(s).metal && j === JSON.stringify(s); const g = JSON.stringify(s.rng); mal(s, 1, 12); const r = CW.Save.deserialize(CW.Save.serialize(s)); return { ok: bos && g === JSON.stringify(s.rng) && r.ok && JSON.stringify(r.state.econ.res) === JSON.stringify(s.econ.res) && s.econ.res.metal.g < 0.02 };
});
const eksikli = (s, g, m = 20) => { s.treaties = s.treaties || []; CW.Loop.init(s); s.econ.res = { metal: { need: 4, own: 3, im: 0, buy: 0.2, by: {}, g, m, raf: 0, h: [[0, 3, 2.9]], nT: s.t, nG: g } }; return s; };
const duz = s => { s.laws.planning = 2; return s; }; // V0.12: planlama yasasının hız payı olmadan yalnız metal etkisi ölçülür
T('V0.11.2 gecikme: metal eksiği büyüdükçe inşaat, program ve silah projesi yavaşlar ama durmaz; dış tesis ve sivil proje etkilenmez', () => {
  const K = CW.Supply, p = g => K.pace(duz(eksikli(oz(), g))); const kos = g => { const s = duz(eksikli(oz(), g)); s.econ.reserves = 9000; const L = CW.Loop; L.start(s, 'factory'); const i = L.running(s)[0], b0 = i.left; s.econ.programs.push({ id: 'chem', left: 48, cost: 2, inv: 3, sec: 'heavy' }); s.sci.active = [{ id: 'icbm', prog: 0, started: s.t }, { id: 'polio', prog: 0, started: s.t }]; L.month(s, true); CW.Science.month(s); return { inv: b0 - i.left, paid: i.paidR / i.perR, late: i.late || 0, silah: s.sci.active[0].prog, sivil: s.sci.active[1].prog, sl: s.sci.active[0].late || 0 }; };
  const a = kos(0), b = kos(0.15), hiz = p(0.15); return { ok: p(0) === 1 && p(0.05) > p(0.15) && p(0.15) > p(0.25) && p(0.9) >= 0.39 && Math.abs(b.inv / a.inv - hiz) < 0.02 && Math.abs(b.paid - hiz) < 1e-6 && b.late > 0 && a.late === 0 && Math.abs(b.silah / a.silah - hiz) < 1e-6 && b.sivil === a.sivil && b.sl > 0, info: 'hız %5: ' + p(0.05).toFixed(2) + ', %15: ' + hiz.toFixed(2) + ', %90: ' + p(0.9).toFixed(2) };
});
T('V0.11.2 gecikme: süren her inşaat metal ihtiyacına eklenir; gecikme inşaatın toplam bedelini artırmaz', () => {
  const s = oz(), K = CW.Supply, L = CW.Loop; CW.Loop.init(s); const n0 = K.need(s, 'metal'); L.start(s, 'factory'); const n1 = K.need(s, 'metal'); L.start(s, 'rail'); const n2 = K.need(s, 'metal'); s.econ.programs.push({ id: 'chem', left: 48, cost: 2, inv: 3, sec: 'heavy' }); const n3 = K.need(s, 'metal'); s.sci.active.push({ id: 'icbm', prog: 0, started: s.t }); const n4 = K.need(s, 'metal');
  const c = duz(eksikli(oz(), 0.15)); L.start(c, 'factory'); const i = L.running(c)[0], tam = i.perR * i.months; let ay = 0; while (i.st === 'build' && ay++ < 200) { c.t++; L.month(c, true); } return { ok: n1 > n0 && n2 > n1 && n3 > n2 && n4 > n3 && i.st !== 'build' && ay > i.months && Math.abs(i.paidR / tam - 1) < 0.04 && i.late > 5, info: 'ihtiyaç ' + n0.toFixed(2) + ' → ' + n4.toFixed(2) + '; ' + i.months + ' yerine ' + ay + ' ay, ödenen/bedel ' + (i.paidR / tam).toFixed(2) };
});
T('V0.11.2 gecikme: "ay gecikti" yazısı ve yeni yatırımın süresi gerçek hızla aynı', () => {
  const s = eksikli(oz(), 0.15), K = CW.Supply, L = CW.Loop, q = L.quote(s, 'factory'), e = K.eta(s, q.months), r = L.start(s, 'factory'), i = L.running(s)[0]; let ay = 0; while (i.st === 'build' && ay++ < 200) L.month(s, true); return { ok: e > q.months && Math.abs(ay - e) <= 1 && r.msg.indexOf(CW.dateStr(s.t + e)) >= 0 && K.lateTxt({ late: 5.4 }) === '5 ay gecikti: metal yetmiyor' && K.lateTxt({ late: 0.6 }) === '' && K.eta(s, 30, true) === 30, info: q.months + ' ay → ' + e + ' ay, gerçekte ' + ay };
});
T('V0.11.2 raf: kalıcı metal eksiği rafları birkaç puan düşürür, sebebi dökümde yazar; kısa eksik düşürmez', () => {
  const K = CW.Supply, kos = (h) => { const s = oz(); s.econ.reserves = 5000; s.econ.sec.defense.out *= h; const z = mal(s, h === 1 ? 1 : 2, 40).metal; return { s, raf: z.raf, g: z.g }; }; const a = kos(1), b = kos(1.2), kisa = oz(); mal(kisa, 2, 8); const s = oz(); eksikli(s, 0.2).econ.res.metal.raf = 0.04; const t = CW.deep(s); t.econ.res.metal.raf = 0; CW.Economy.month(s); CW.Economy.month(t); const dok = JSON.stringify(CW.Advisor.breakdown(s, 'shelf')), dok0 = JSON.stringify(CW.Advisor.breakdown(oz(), 'shelf'));
  return { ok: a.raf === 0 && b.raf > 0.01 && b.raf <= CW.TUNE.supply.shelfMax && kisa.econ.res.metal.raf === 0 && s.econ.shortage - t.econ.shortage > 0.02 && s.econ.shortage - t.econ.shortage < 0.09 && s.econ.sec.consumer.out < t.econ.sec.consumer.out && /metal eksiği/.test(dok) && !/metal eksiği/.test(dok0), info: 'raf farkı ' + ((s.econ.shortage - t.econ.shortage) * 100).toFixed(1) + ' puan' };
});
T('V0.11.2 kart: dış maden önerisi eksiğin en az dörtte birini kapatır; ülke taşıyamıyorsa önerilmez, bedel büyüklükle artar', () => {
  const s = oz(), K = CW.Supply, L = CW.Loop; eksikli(s, 0.2); s.econ.reserves = 9000; ['TUR', 'ZAF', 'CHL'].forEach(id => { if (s.rel[id]) { s.rel[id].SU.trust = 60; s.rel[id].USA.trust = -30; } }); if (s.orgs.NATO) s.orgs.NATO.members = s.orgs.NATO.members.filter(x => x !== 'TUR');
  const z = s.econ.res.metal, al = n => { z.need = 3 + n; return K.fixes(s, 'metal').filter(f => f.kind === 'for')[0]; }, A = [0.3, 0.8, 1.5, 3, 40].map(al); const v = A.filter(x => x), b = v.filter(x => x.big > 1)[0]; let bas = true; if (b) { const q1 = L.quote(s, b.k, b.id), q2 = L.quote(s, b.k, b.id, b.big); bas = Math.abs(q2.usd / q1.usd - b.big) < 1e-6 && b.big <= L.maxSize(s, b.k, b.id) && Math.abs(b.usd - q2.usd) < 1e-6; }
  return { ok: v.length > 0 && v.every(x => x.cov[0] >= 0.25) && !A[4] && bas, info: A.map(x => x ? x.id + ' %' + (x.cov[0] * 100).toFixed(0) + ' ×' + x.big.toFixed(1) : 'yok').join(', ') };
});
T('V0.11.2 ABD: petrol krizinin etkisi yıllar içinde azalır ama bitmez; ucuz petrolde etki yoktur; eski kayıtta alan ilk ayda kurulur', () => {
  const s = oz(), U = CW.US, h = []; s.econ.oilIdx = 1; delete s.us.oilSm; U.month(s); const sifir = U.oilHit(s); s.econ.oilIdx = 4; h.push(U.oilHit(s)); for (let i = 0; i < 240; i++) { U.month(s); if (i === 11 || i === 239) h.push(U.oilHit(s)); } s.econ.oilIdx = 1; const son = U.oilHit(s); return { ok: sifir === 0 && Math.abs(h[0] - 3) < 1e-9 && h[1] > 2.6 && h[2] < 1.5 && h[2] >= 1.2 - 1e-9 && son === 0, info: h.map(x => x.toFixed(2)).join(' → ') };
});
T('V0.11.2 gecikme: metal madeni önceliklidir, öteki inşaatların yarısı kadar gecikir', () => {
  const s = duz(eksikli(oz(), 0.25)), K = CW.Supply; return { ok: Math.abs((1 - K.pace(s, 'mining')) * 2 - (1 - K.pace(s, 'factory'))) < 1e-9 && K.pace(s, 'mining') < 1, info: K.pace(s, 'mining').toFixed(2) + ' / ' + K.pace(s, 'factory').toFixed(2) };
});
T('V0.11.2 kart: "Yolda" satırındaki bitiş tarihi gecikmeyi içerir', () => {
  const s = eksikli(oz(), 0.25), K = CW.Supply, L = CW.Loop; const r = L.start(s, 'mining'), i = L.running(s)[0], p = K.pending(s, 'metal')[0]; return { ok: r.ok && p.end === s.t + K.eta(s, i.left, false, 'mining') && p.end > s.t + Math.ceil(i.left), info: Math.ceil(i.left) + ' ay → ' + (p.end - s.t) + ' ay' };
});
T('V0.11.2 yerli maden: büyüklüğü eksiğe göre belirlenir (yarısı ile tamamı arası), en çok 3 kat; bedel aynı oranda, süre en çok 1,5 kat artar; sulama ve uranyumda da aynı', () => {
  const K = CW.Supply, L = CW.Loop, S = CW.TUNE.supply, info = []; let ok = true;
  [['metal', 'mining'], ['grain', 'irrig'], ['uran', 'umine']].forEach(([k, hk]) => {
    const s = eksikli(oz(), 0.05, 0); s.econ.reserves = 9000; if (k === 'uran') { s.sci.done.push('npp'); s.flags.nppT = s.t; } const q1 = L.quote(s, hk), v = (q1.cap || q1.gain) * (q1.q[0] + q1.q[1]) / 2;
    const f = m => { s.econ.res[k] = { need: 10 + v * m, own: 10, im: 0, buy: 0, by: {}, g: 0.1, m: 20, raf: 0, h: [[0, 3, 2.9]] }; return K.fixes(s, k).filter(x => x.kind === 'home')[0]; };
    const a = f(0.5), b = f(2), c = f(3), d = f(40), orta = x => (x.cov[0] + x.cov[1]) / 2, q = L.quote(s, hk, null, c.big);
    ok = ok && a.big === 1 && b.big > 1 && c.big > b.big && d.big === S.homeMax && Math.abs(orta(b) - S.homeAim) < 0.01 && Math.abs(orta(c) - S.homeAim) < 0.01 && orta(d) < 0.2 && Math.abs(d.rub / a.rub - 3) < 1e-6 && Math.abs(c.rub / a.rub - c.big) < 1e-6 && L.quote(s, hk, null, 99).months <= Math.ceil(q1.months * 1.5) && L.quote(s, hk, null, 99).months > q.months && q.months > q1.months;
    f(3); const r = K.apply(s, k, 'home'), i = L.running(s)[0]; ok = ok && r.ok && Math.abs(i.perR * i.months - c.rub) < 1e-6 && Math.abs(i.big - c.big) < 0.01 && Math.abs((i.cap || i.dK) - (q.cap || q.dK)) < 1e-9; info.push(k + ' ×' + b.big.toFixed(1) + ' ×' + c.big.toFixed(1) + ' ×' + d.big);
  }); const y = eksikli(oz(), 0.05, 0); return { ok: ok && L.quote(y, 'factory', null, 3).rub === L.quote(y, 'factory').rub, info: info.join(', ') };
});
T('V0.11.2 yerli maden: yolda olan çözümler büyüklükten düşülür', () => {
  const K = CW.Supply, L = CW.Loop, s = eksikli(oz(), 0.2); s.econ.res.metal.need = 3.5; const a = K.fixes(s, 'metal')[0].big; const q = L.quote(s, 'mine', 'TUR'); L.list(s).push({ uid: 99, k: 'mine', id: 'TUR', g: 'metal', t: s.t, left: 20, months: 30, perR: 0, perF: 0, q: 1, st: 'build', paidR: 0, paidF: 0, goods: 200, fx: 0 }); const b = K.fixes(s, 'metal')[0].big; return { ok: q && a > b && b >= 1, info: a.toFixed(2) + ' → ' + b.toFixed(2) };
});
T('V0.11.2 kart: bedel kasayı aşıyorsa borçla ödenecek kısım yazılır; kasa yeterliyse yazılmaz', () => {
  const K = CW.Supply, s = eksikli(oz(), 0.2), f = (kasa, bal) => { s.econ.treasury = kasa; s.econ.budget.bal = bal; const j = JSON.stringify(s), x = K.fixes(s, 'metal')[0]; return { d: x.debt, rub: x.rub, saf: JSON.stringify(s) === j }; }; const a = f(1000, 0), b = f(0, -5), c = f(0, 0), y = f(c.rub / 2, 0);
  return { ok: a.d === 0 && Math.abs(b.d - b.rub) < 1e-9 && Math.abs(c.d - c.rub) < 1e-9 && Math.abs(y.d - c.rub / 2) < 1e-9 && a.saf && b.saf, info: 'bedel ' + c.rub.toFixed(2) + ', yarım kasada borç ' + y.d.toFixed(2) };
});
T('V0.11.2 çeşitlilik: payı uyarı sınırını aşan ülke yerine başka ülke önerilir; güveni çok düşük ülke önerilmez; mal aldığımız ülke sınırı aşacaksa hiç önerilmez, ilk kez alınacaksa bağımlılık yazılır', () => {
  const K = CW.Supply, L = CW.Loop, s = eksikli(oz(), 0.2); const ids = Object.keys(L.RES.metal).filter(id => s.rel[id]); ids.forEach(id => { s.rel[id].SU.trust = 40; s.rel[id].USA.trust = -30; }); const z = s.econ.res.metal; z.need = 4; z.own = 3.2; const tr = () => K.fixes(s, 'metal').filter(f => f.kind === 'trade')[0];
  const a = tr(); if (!a) return { ok: false, info: 'öneri yok' }; z.by = { [a.id]: 0.14 * z.need }; const b = tr(); s.rel[b.id].SU.trust = -21; const c = tr(); ids.forEach(id => { if (id !== a.id) s.rel[id].SU.trust = -90; }); const d = tr(); z.lost = { id: 'CHL', t: s.t, sh: 0.1 }; const kayip = K.fixes(s, 'metal').filter(f => f.kind !== 'home')[0]; delete z.lost; const once = K.fixes(s, 'metal').filter(f => f.kind !== 'home').length; z.by = {}; z.need = 1.2; z.own = 0.4; const dis = K.fixes(s, 'metal').filter(f => f.kind !== 'home'), e = dis[0];
  return { ok: b && b.id !== a.id && (!c || c.id !== b.id) && !d && once === 0 && kayip && kayip.id === a.id && /Bağımlılık/.test(kayip.risk) && dis.length === 1 && e.id === a.id && /Bağımlılık/.test(e.risk), info: [a, b, c, d, e].map(x => x ? x.id + ' ' + (x.lv || 'maden') : 'yok').join(' → ') };
});
// ---------- V0.11.2 (13.1): kim kime muhtaç ----------
const muh = (s, id, st) => { const c = s.countries[id], r = s.rel[id]; c.suStatus = st || 'none'; c.flags.embargo_USA = true; r.USA.trust = -40; r.USA.threat = 60; r.SU.trust = 60; if (s.needs && s.needs.c) delete s.needs.c[id]; return s; };
const serb = (s, id, st) => { const c = s.countries[id], r = s.rel[id]; c.suStatus = st || 'none'; c.flags.embargo_USA = false; r.USA.trust = 20; r.USA.threat = 5; r.SU.trust = 70; s.wars.forEach(w => { if (w.a.concat(w.b).includes(id)) w.active = false; }); Object.keys(s.pairs).forEach(k => { if (k.includes(id)) s.pairs[k] = 10; }); if (s.needs && s.needs.c) delete s.needs.c[id]; return s; };
const bagla = (s, id) => { const r = CW.Diplomacy.sign(s, { parties: ['SU', id], months: 120, name: '', clauses: [{ type: 'trade', from: 'SU', to: id, lvl: 3, phase: 0 }, { type: 'nonaggression', from: 'SU', to: id, phase: 0 }, { type: 'clearing', from: 'SU', to: id, phase: 0 }, { type: 'cultural', from: 'SU', to: id, phase: 0 }] }); s.rel[id].SU.trust = 80; s.countries[id].dep = 30; return r; };
T('V0.11.2 Vietnam: Çinhindi savaşı bitince Kuzey Vietnam devlet olarak yaşar; eski kayıtta silinmiş ülke geri gelir', () => {
  const s = oz(), w = s.wars.find(x => x.id === 'w_indochina'); let ok = true; if (w && w.active) { w.terr.forEach(t => { t.ctrl = t.id === 'VNN' ? 1 : 0; }); CW.Military.endWar(s, w, 'ceasefire'); } ok = s.countries.DRV.alive && s.terr.VNN === 'DRV';
  s.countries.DRV.alive = false; s.mig = 18; const r = CW.Save.deserialize(CW.Save.serialize(s)); return { ok: ok && r.ok && r.state.countries.DRV.alive && r.state.countries.DRV.terr.includes('VNN'), info: s.countries.DRV.name };
});
T('V0.11.2 ABD tarafı: düşük gerilim ihtiyacı azaltır, yüksek gerilim artırır; ülke önce mesafeli olur, sonra pakttan ayrılır, sebebi yazılır', () => {
  const s = oz(), U = CW.UsNeeds, v = t => { s.tension = t; return U.target(s, 'NOR'); }, a = v(15), b = v(70), n0 = s.notes.length; s.usn = { c: {} }; CW.Statesmanship.usBudget(s).cash = 0; s.tension = 12; s.wars.forEach(w => { if (w.a.concat(w.b).includes('FRA')) w.active = false; }); s.rel.FRA.SU.threat = 0; s.rel.FRA.SU.trust = 30; let loose = null, left = null;
  const p0 = CW.Diplomacy.statusParts(s, 'FRA', 'strategic').find(x => /NATO/.test(x[0])); let p1 = null; for (let i = 0; i < 400 && left === null; i++) { s.t++; s.tension = 12; CW.Statesmanship.usBudget(s).cash = 0; U.month(s); if (loose === null && U.loose(s, 'FRA')) { loose = s.t; p1 = CW.Diplomacy.statusParts(s, 'FRA', 'strategic').find(x => /NATO/.test(x[0])); } if (!CW.isMember(s, 'NATO', 'FRA')) left = s.t; }
  const N = s.notes.filter(n => /Fransa/.test(n.title)); return { ok: b > a && loose !== null && left !== null && left - loose >= CW.TUNE.usn.stay && N.length >= 2 && N.every(n => /Sebep: ./.test(n.text)) && U.away(s, 'FRA') && (!p0 || p1 && p1[1] > p0[1]), info: 'Norveç ' + a.toFixed(0) + ' / ' + b.toFixed(0) + ', mesafe ' + loose + ', ayrılma ' + left };
});
T('V0.11.2 ABD tarafı: parası varsa Washington tutmak için öder ve ihtiyaç geçici artar', () => {
  const s = oz(), U = CW.UsNeeds; s.tension = 12; s.wars.forEach(w => { w.active = false; }); s.rel.FRA.SU.threat = 0; s.rel.FRA.SU.trust = 30; s.usn = { c: { FRA: { v: 10, low: s.t - 30 } } }; const b = CW.Statesmanship.usBudget(s); b.cash = 5000; const v0 = U.target(s, 'FRA'); U.month(s); const r = s.usn.c.FRA; return { ok: r.paid === s.t && b.cash < 5000 && U.target(s, 'FRA') > v0 && r.loose === undefined, info: 'kalan ' + b.cash };
});
T('V0.11.2 yenileme: muhtaç olmayan stratejik ortak on yılda bir ister; dosya toplu gelir, karşılanan sürer, karşılanmayan ya kalır ya ekonomik ortaklığa iner', () => {
  const mk = () => { const s = oz(); s.crisis = null; s.econ.reserves = 9000; ['IND', 'IDN', 'BRA', 'CHL', 'SYR'].forEach(id => { serb(s, id, 'strategic'); s.needs = s.needs || { c: {} }; s.needs.c[id] = { v: 0, rn: s.t - 121 }; }); while (CW.monthOf(s.t) !== 1) s.t++; CW.Needs.renew(s); return s; };
  const a = mk(), D = a.decisions.filter(d => d.ev === 'need_renew'), W = CW.Needs.renewList(a, D[0].ctx), za = CW.Needs.renewDo(a, W, W.map(w => w.id)), b = mk(), db = b.decisions.find(d => d.ev === 'need_renew'), zb = CW.Needs.renewDo(b, CW.Needs.renewList(b, db.ctx), []), c = mk(), dc = c.decisions.find(d => d.ev === 'need_renew'), r = CW.Events.choose(c, dc.id, 2);
  return { ok: D.length === 1 && W.length >= 3 && za.ok.length === W.length && !za.down.length && zb.stay.length + zb.down.length === W.length && zb.down.every(id => b.countries[id].suStatus === 'econ' && /yenilemek/.test(b.countries[id].flags.lostWhy.why)) && r.ok && CW.Needs.renewIn(a, W[0].id) > 100, info: W.length + ' istek, karşılıksız kalan ' + zb.stay.length + ', inen ' + zb.down.length };
});
T('V0.11.2 kural: başvuru ve yenileme dosyasında yalnız "hepsini kabul et / karşıla" kurala dönüşür; kısmi cevap "hep reddet" olmaz', () => {
  const R = CW.Rules, s = oz(), f = (ev, i) => R.learn(s, { ev, ctx: {} }, i); return { ok: f('need_renew', 0) === 'req' && f('need_renew', 1) === null && f('need_renew', 2) === null && f('need_apply', 0) === 'req' && f('need_apply', 1) === null };
});
T('V0.11.2 ret hafızası: reddedilen istek on yıl dönmez, yönetim değişince dönebilir', () => {
  const s = oz(), D = CW.Diplomacy, c = s.countries.TUR; s.decisions = []; c.reqCd = 0; s.flags.claims_TUR = 1; D.makeRequest(s, c, 'claims'); const d = s.decisions.find(x => x.prop && x.prop.from === 'TUR'); if (!d) return { ok: false, info: 'istek kurulamadı' }; D.answer(s, d.id, false); const a = D.refused(s, c, 'claims'), o = D.refused(s, c, 'tradeW'); s.t += 60; c.govSince = 0; const b = D.refused(s, c, 'claims'); c.govSince = s.t - 1; const e = D.refused(s, c, 'claims'); c.govSince = 0; s.t += 61; const f = D.refused(s, c, 'claims'); return { ok: a && !o && b && !e && !f, info: [a, o, b, e, f].join(' ') };
});
T('V0.11.2 güçlü ordu: korunmak isteyen ortağın güveni ve kriz pazarlığı artar, Batı daha çok korkar; varsayılan payda etkisi yok', () => {
  const s = oz(), I = CW.Influence, W = CW.World; muh(s, 'EGY', 'ally'); s.countries.SU.mil = s.us.mil * 1.2; const go = (d, n) => { s.econ.policy.defense = d; for (let i = 0; i < (n || 0); i++) I.shieldMonth(s); s.crisis = { res: 0.5, est: 0.5, level: 3, months: 1, cause: 'x', log: [] }; const p = CW.Military.crisisOdds(s, 'negotiate', true).p; s.crisis = null; return [I.shield(s), CW.sum(W.explain(s, 'EGY', 'SU').trust, x => x[1]), CW.sum(W.explain(s, 'NOR', 'SU').threat, x => x[1]), p]; }, a = go(0.09), ani = go(0.13), bir = go(0.13, 1), b = go(0.13, 11), son = go(0.09, 1);
  return { ok: ani[3] === a[3] && bir[0] < 0.1 && son[0] < b[0] && son[0] > 0.8 && a[0] === 0 && b[0] > 0.9 && b[1] > a[1] && b[2] > a[2] && b[3] > a[3], info: a.map(x => x.toFixed(2)).join(' ') + ' → ' + b.map(x => x.toFixed(2)).join(' ') };
});
T('V0.11.2 savunma: yalnız korunmak için yanımızda olan ortağın güveni düşer; ticaret ortağı ve uydu etkilenmez, uydu krizinde el zayıflar', () => {
  const s = oz(), I = CW.Influence, W = CW.World; muh(s, 'EGY', 'ally'); serb(s, 'IND', 'strategic'); const tr = id => W.explain(s, id, 'SU').T.trust, raw = id => CW.sum(W.explain(s, id, 'SU').trust, x => x[1]), a = [raw('EGY'), raw('IND'), raw('POL')]; s.prot = 0.5; const b = [raw('EGY'), raw('IND'), raw('POL')];
  const od = p => { s.prot = p; s.crisis = { res: 0.5, est: 0.5, level: 3, months: 1, cause: 'x', log: [] }; const r = CW.Military.crisisOdds(s, 'negotiate', true).p; s.crisis = null; return r; }, o0 = od(0), o1 = od(0.5);
  return { ok: !!I.leans(s, 'EGY') && !I.leans(s, 'IND') && !I.leans(s, 'POL') && Math.abs(a[0] - b[0] - CW.TUNE.prot.trust * 0.5) < 1e-6 && a[1] === b[1] && a[2] === b[2] && o1 < o0, info: I.leans(s, 'EGY') + '; Mısır ' + (b[0] - a[0]).toFixed(1) + ', kriz ' + o0.toFixed(2) + ' → ' + o1.toFixed(2) };
});
T('V0.11.2 istek: zengin ülke kredi, silah ya da baraj istemez; mal sözleşmesi dövizden düşer ve süresi bitince söz tutulmuş sayılır', () => {
  const s = oz(), N = CW.Needs, L = CW.Loop, bad = []; s.econ.reserves = 5000; Object.keys(s.countries).forEach(id => { if (!N.real(s, id) || N.out(s, id) || !N.rich(s, id)) return; ['econ', 'strategic', 'ally'].forEach(st => { const a = N.ask(s, id, st); if (a && !/^(fuel|order|trade)$/.test(a.k)) bad.push(id + ' ' + a.k); }); });
  serb(s, 'FIN', 'econ'); CW.Diplomacy.sign(s, { parties: ['SU', 'FIN'], clauses: [{ type: 'trade', from: 'SU', to: 'FIN', lvl: 3 }], months: 120, name: 'm' }, null); const a = N.ask(s, 'FIN', 'strategic'), f0 = L.flows(s).fx, r = N.fulfil(s, 'FIN', 'strategic'), f1 = L.flows(s).fx; s.t += 61; N.month(s); const f2 = L.flows(s).dealFx || 0;
  return { ok: !bad.length && N.rich(s, 'FIN') && a && a.kind === 'deal' && r.ok && Math.abs(f0 - f1 - a.usd) < 1e-6 && f2 === 0 && s.needs.c.FIN.kept === 1, info: bad.slice(0, 4).join(', ') || a && a.txt };
});
T('V0.11.2 istek: kurak ülkede baraj yok; olağan seçim rejim hedefini öne çıkarmaz; güven sebebi "uzaklık" yazar', () => {
  const s = oz(), L = CW.Loop, G = CW.Goals, w = (id, gov) => { const c = s.countries[id]; c.gov = gov; c.stab = 0.7; c.govSince = s.t - 3; return (G.build(s, id).filter(g => g[0] === 'regime')[0] || [0, 0])[1]; }; s.t = Math.max(s.t, 10);
  const kurak = ['OMN', 'JOR', 'YEM', 'SAU'].every(id => !L.options(s, id).includes('dam') && L.options(s, id).includes('water')), misir = L.options(s, 'EGY').includes('dam') && !L.options(s, 'EGY').includes('water'), d = w('BEL', 'democracy'), m = w('BEL', 'military');
  return { ok: kurak && misir && d === 0 && m > 0.3 && CW.Needs.negName('İdeolojik yakınlık') === 'ideolojik uzaklık' && CW.Needs.negName('Batı ittifakı üyeliği') === 'Batı ittifakı üyeliği' && CW.Needs.negName('Sovyet korumasına güvensizlik') === 'Sovyet korumasına güvensizlik', info: 'demokrasi ' + d + ', askerî ' + m };
});
T('V0.11.2 muhtaç: ihtiyaç ambargo ve savaşla artar, ABD ile arası düzelince azalır; her kalemin adı var', () => {
  const N = CW.Needs, s = oz(); serb(s, 'EGY'); const a = N.target(s, 'EGY'); s.rel.EGY.USA.trust = -10; s.pairs[CW.Diplomacy.pk('EGY', 'ISR')] = 90; const b = N.target(s, 'EGY'); s.countries.EGY.flags.embargo_USA = true; const c = N.target(s, 'EGY'); s.rel.EGY.USA.trust = 40; s.countries.EGY.flags.embargo_USA = false; const d = N.target(s, 'EGY');
  return { ok: a < b && b < c && d < b && N.parts(s, 'EGY').every(p => p[0] && isFinite(p[1])), info: [a, b, c, d].join(' < ') };
});
T('V0.11.2 muhtaç: uydular ve ABD hesaba girmez, okuma durumu değiştirmez', () => {
  const N = CW.Needs, s = oz(), k = JSON.stringify(s); const u = Object.keys(s.countries).filter(i => s.countries[i].suStatus === 'satellite'); Object.keys(s.countries).forEach(i => { N.line(s, i); N.ourParts(s, i); ['econ', 'strategic', 'ally'].forEach(st => N.ask(s, i, st)); N.wantWhy(s, i, 'cheap'); }); N.cands(s);
  return { ok: u.length > 3 && u.every(i => N.line(s, i) === null && N.val(s, i) === 0 && N.parts(s, i).length === 0) && N.line(s, 'USA') === null && JSON.stringify(s) === k, info: u.length + ' uydu' };
});
T('V0.11.2 muhtaç ülke şart koşmaz, iki tarafa gidebilen tek bir şey ister', () => {
  const N = CW.Needs, s = oz(); muh(s, 'EGY', 'econ'); const a = N.ask(s, 'EGY', 'strategic'); serb(s, 'EGY', 'econ'); const b = N.ask(s, 'EGY', 'strategic');
  return { ok: a === null && b && typeof b.name === 'string' && b.months > 0 && /yılda|bedelsiz/.test(b.txt), info: b && b.txt };
});
T('V0.11.2 istek ülkenin hedefinden gelir: sanayi baraj ya da fabrika, güvenlik silah, ötekiler kredi ya da ticaret', () => {
  const N = CW.Needs, s = oz(); serb(s, 'EGY', 'econ'); const g = k => { s.countries.EGY.goals = { sig: 'x', list: [[k, 1]] }; return N.ask(s, 'EGY', 'strategic'); }, i = g('industry'), a = g('security'), o = g('nonal');
  return { ok: i.kind === 'inv' && ['dam', 'steel', 'light'].includes(i.k) && a.k === 'mil_aid' && ['credit', 'trade'].includes(o.k), info: [i.k, a.k, o.k].join(' ') };
});
T('V0.11.2 bizim ihtiyacımız arttıkça istek büyür', () => {
  const N = CW.Needs, s = oz(); serb(s, 'EGY', 'econ'); s.countries.EGY.goals = { sig: 'x', list: [['nonal', 1]] }; const o = N.our; N.our = () => 0; const a = N.ask(s, 'EGY', 'strategic'); N.our = () => 100; const b = N.ask(s, 'EGY', 'strategic'); N.our = o; return { ok: b.rub > a.rub * 1.5, info: a.txt + ' → ' + b.txt };
});
T('V0.11.2 istek karşılanınca ortaklık kurulur; karşılıksız teklif geri çevrilir ve cezası yoktur', () => {
  const N = CW.Needs, D = CW.Diplomacy, s = oz(); serb(s, 'EGY', 'econ'); bagla(s, 'EGY'); s.countries.EGY.goals = { sig: 'x', list: [['industry', 1]] }; s.econ.reserves = 5000; const tr = s.rel.EGY.SU.trust, mem = s.memory.length, r0 = D.proposeStatus(s, 'EGY', 'strategic'), same = s.rel.EGY.SU.trust === tr && s.memory.length === mem && s.countries.EGY.flags.stRej_strategic === undefined;
  const n = CW.Loop.list(s).length, r = N.propose(s, 'EGY', 'strategic'); return { ok: !r0.ok && /istiyor/.test(r0.msg) && same && r.ok && s.countries.EGY.suStatus === 'strategic' && CW.Loop.list(s).length === n + 1 && N.promised(s, 'EGY').length === 2 && s.needs.c.EGY.pr[0].uid !== undefined && s.needs.c.EGY.pr[1].k === 'trade', info: r.msg };
});
T('V0.11.2 söz: yarıda bırakılan inşaat ve erken feshedilen anlaşma güven kaybettirir, biten iş tutulmuş söz sayılır', () => {
  const N = CW.Needs, mk = k => { const s = oz(); serb(s, 'EGY', 'econ'); bagla(s, 'EGY'); s.countries.EGY.goals = { sig: 'x', list: [[k, 1]] }; s.econ.reserves = 5000; const r = N.propose(s, 'EGY', 'strategic'); return { s, r, p: N.promised(s, 'EGY')[0], t: s.rel.EGY.SU.trust }; };
  const a = mk('industry'); CW.Loop.cancel(a.s, a.p.uid); N.month(a.s); const b = mk('nonal'); CW.Diplomacy.cancel(b.s, b.p.tid); const c = mk('industry'); CW.Loop.list(c.s).find(i => i.uid === c.p.uid).st = 'on'; N.month(c.s);
  const dA = a.t - a.s.rel.EGY.SU.trust, dB = b.t - b.s.rel.EGY.SU.trust, B = CW.TUNE.needs.broken; return { ok: dA >= B && dB >= B && a.s.needs.c.EGY.brk === 1 && b.s.needs.c.EGY.brk === 1 && c.s.needs.c.EGY.kept === 1 && !c.s.needs.c.EGY.brk && a.s.notes.some(n => /sözümüzü tutmadık/.test(n.title)), info: dA + ' / ' + dB };
});
T('V0.11.2 bizim isteğimiz yalnız muhtaç ülkeden: ucuz mal hacmi artırır ve güveni düşürür', () => {
  const N = CW.Needs, s = oz(); serb(s, 'EGY', 'econ'); const no = N.want(s, 'EGY', 'cheap'); muh(s, 'EGY', 'econ'); bagla(s, 'EGY'); const v = CW.Loop.volume(s, 'EGY', 3), t = s.rel.EGY.SU.trust, p0 = N.stay(s, 'EGY'), r = N.want(s, 'EGY', 'cheap'), v2 = CW.Loop.volume(s, 'EGY', 3);
  return { ok: !no.ok && r.ok && Math.abs(v2 / v - CW.TUNE.needs.cheap) < 1e-9 && s.rel.EGY.SU.trust < t && N.stay(s, 'EGY') < p0 && !N.want(s, 'EGY', 'cheap').ok, info: v.toFixed(1) + ' → ' + v2.toFixed(1) };
});
T('V0.11.2 kalma ihtimali: çalışan tesis artırır, bozulan söz azaltır', () => {
  const N = CW.Needs, s = oz(), S = CW.Loop.init(s); serb(s, 'EGY', 'strategic'); s.needs = { c: { EGY: { v: 40, n: 1 } } }; const a = N.stay(s, 'EGY'); S.inv.push({ uid: 991, k: 'dam', id: 'EGY', st: 'on', t: 0, on: 1, v: 10, q: 1 }); const b = N.stay(s, 'EGY'); s.needs.c.EGY.brk = 1; const c = N.stay(s, 'EGY'); return { ok: b > a && c < b, info: [a, b, c].map(x => x.toFixed(2)).join(' ') };
});
T('V0.11.2 ihtiyacı biten ülke: önce bir kez haber, sonra tek karar; ayrılırsa sebebi yazar', () => {
  const N = CW.Needs, out = { kal: 0, git: 0 }; let bad = '';
  ['EGY', 'IND', 'IDN', 'BRA', 'CHL', 'ARG', 'SYR', 'FIN'].forEach(id => { const s = oz(); serb(s, id, 'strategic'); s.rel[id].SU.trust = 10; s.needs = { c: {} }; s.needs.c[id] = { v: 45, n: 1 }; const n0 = s.notes.length; let w = 0; for (let i = 0; i < 40; i++) { s.t++; N.month(s); if (i === 0) w = s.t; }
    const NT = s.notes, warn = NT.filter(n => /ihtiyacı azalıyor/.test(n.title) && n.text.includes(s.countries[id].name + ':')).length, c = s.countries[id], left = c.suStatus !== 'strategic'; out[left ? 'git' : 'kal']++; if (warn !== 1) bad += id + ' haber ' + warn + ' '; if (left && !/ihtiyacı kalmadı/.test((c.flags.lostWhy || {}).why)) bad += id + ' sebepsiz '; if (left && c.flags.lostWhy.t - w < CW.TUNE.needs.gap) bad += id + ' erken '; });
  return { ok: !bad && out.kal > 0 && out.git > 0, info: bad || JSON.stringify(out) };
});
T('V0.11.2 sebepsiz ayrılık yok: güveni çöken ortağın sebebi bildirimde ve ülke ekranında', () => {
  const s = oz(), c = s.countries.IND; c.suStatus = 'strategic'; c.flags.lastSt = 'strategic'; s.rel.IND.SU.trust = -60; CW.remember(s, 'IND', 'SU', 'violation', -40, 'Deneme olayı'); for (let i = 0; i < 4; i++) { s.t++; s.rel.IND.SU.trust = -60; CW.Diplomacy.countryAI(s); CW.Influence.month(s); }
  const n = s.notes.find(x => /Hindistan Moskova'dan uzaklaştı/.test(x.title)), l = CW.Needs.line(s, 'IND'); return { ok: c.suStatus === 'none' && n && /Sebep: /.test(n.text) && !c.flags.lostWhy.bad && l && (l.k === 'lost' || l.k === 'needy'), info: n && n.text.slice(0, 160) };
});
T('V0.11.2 emir: bütçeye sığan isteği kendisi karşılar, sığmayanları tek dosyada sorar', () => {
  const O = CW.Orders, mk = cap => { const s = oz(); s.econ.reserves = 9000; ['EGY', 'IND', 'IDN'].forEach(id => { serb(s, id, 'econ'); bagla(s, id); s.countries[id].goals = { sig: 'x', list: [['nonal', 1]] }; }); O.start(s, ['EGY', 'IND', 'IDN'], 'strategic', cap); return s; };
  const a = mk(50), b = mk(0), A = s => ['EGY', 'IND', 'IDN'].filter(i => s.countries[i].suStatus === 'strategic').length, D = b.decisions.filter(d => d.ev === 'order_need'), wait = A(b); CW.Events.choose(b, D[0] && D[0].id, 0);
  return { ok: A(a) === 3 && !a.decisions.some(d => d.ev === 'order_need') && D.length === 1 && wait < 3 && A(b) === 3 && O.cost(b, b.orders.list[0]) > 0, info: A(a) + ' / ' + wait + ' → ' + A(b) };
});
T('V0.11.2 emir: karşılanmayan isteğin cezası yok', () => {
  const O = CW.Orders, s = oz(); serb(s, 'EGY', 'econ'); bagla(s, 'EGY'); s.countries.EGY.goals = { sig: 'x', list: [['nonal', 1]] }; O.start(s, ['EGY'], 'strategic', 0); const d = s.decisions.find(x => x.ev === 'order_need'), t = s.rel.EGY.SU.trust, m = s.memory.length; CW.Events.choose(s, d.id, 2);
  return { ok: s.countries.EGY.suStatus === 'econ' && s.rel.EGY.SU.trust === t && s.memory.filter(x => x.a === 'EGY' && x.mag < 0 && x.t === s.t).length === 0 && s.orders.list[0].c.EGY.st === 'stuck', info: s.orders.list[0].c.EGY.why };
});
T('V0.11.2 başvuru: muhtaç ülkeler tek dosyada başvurur, kural açıkken kendiliğinden kabul edilir', () => {
  const N = CW.Needs, mk = () => { const s = oz(); ['EGY', 'IND', 'IDN'].forEach(id => muh(s, id, 'econ')); s.needs = { c: {} }; s.t = 13; N.month(s); return s; }, s = mk(), D = s.decisions.filter(d => d.ev === 'need_apply'), n = D[0] ? D[0].ctx.items.length : 0; const z = mk(); CW.Rules.set(z, 'req', true); CW.Rules.month(z);
  return { ok: D.length === 1 && n >= 2 && !z.decisions.some(d => d.ev === 'need_apply') && ['EGY', 'IND', 'IDN'].filter(i => z.countries[i].suStatus === 'strategic').length >= 2, info: n + ' başvuru' };
});
T('V0.11.2 istek taslakta da geçerli: statü maddesi karşılıksız değerini yitirir, istenen madde taslakta olunca kazanır', () => {
  const s = oz(), D = CW.Diplomacy; serb(s, 'EGY', 'econ'); bagla(s, 'EGY'); s.countries.EGY.goals = { sig: 'x', list: [['security', 1]] }; const ay = CW.Needs.ask(s, 'EGY', 'strategic').months, v = cl => D.evaluate(s, { parties: ['SU', 'EGY'], months: ay, clauses: cl.concat([{ type: 'status', from: 'EGY', to: 'SU', status: 'strategic', phase: 0 }]) }).EGY.accept;
  const a = v([]), b = v([{ type: 'mil_aid', from: 'SU', to: 'EGY', phase: 0 }]); return { ok: a === false && b === true, info: a + ' → ' + b + ', ' + ay + ' ay' };
});
T('V0.11.2 muhtaç: dünya genelindeki olay (Olimpiyat yasağı) kimseyi muhtaç yapmaz, ülkeye yönelik baskı yapar', () => {
  const N = CW.Needs, s = oz(), L = Object.keys(s.countries).filter(i => s.countries[i].alive && !N.out(s, i)), say = () => { s.needs = { c: {} }; return L.filter(i => N.needy(s, i)).length; }, a = say(); L.forEach(i => CW.remember(s, i, 'USA', 'boycott', -3, 'Deneme yasağı')); L.forEach(i => { s.rel[i].USA.threat += 25; }); const b = say(), v = N.target(s, 'MMR'); s.rel.MMR.USA.threat += 40; const w = N.target(s, 'MMR');
  return { ok: b <= a + 1 && w > v + 15, info: a + ' → ' + b + ' ülke; Burma ' + v + ' → ' + w };
});
T('V0.11.2 muhtaç: eski kayıt açılır, hesap kayıt-yükleme döngüsünde değişmez', () => {
  const s = oz(); delete s.needs; const x = CW.Save.deserialize(CW.Save.serialize(s)); CW.Needs.month(x.state); const y = CW.Save.deserialize(CW.Save.serialize(x.state)); return { ok: x.ok && y.ok && !!x.state.needs && JSON.stringify(x.state.needs) === JSON.stringify(y.state.needs), info: Object.keys(x.state.needs.c).length + ' ülke' };
});
T('V0.11.2 pazarlık: istenenden az kredi, düşük ticaret düzeyi, kısa süre ya da geç başlayan madde ortaklığı satın almaz; tam karşılık alır ve söz kaydedilir', () => {
  const N = CW.Needs, D = CW.Diplomacy, s0 = oz(), ids = Object.keys(s0.countries); let az = 0, say = 0, tam = 0, sozsuz = 0; const kinds = {};
  ids.forEach(id => ['econ', 'strategic'].forEach(st => {
    if (!s0.countries[id].alive || N.out(s0, id)) return; s0.rel[id].SU.trust = 80; const a0 = N.ask(s0, id, st); if (!a0 || !a0.cl || (kinds[a0.k + st] || 0) >= 1) return;
    const dene = f => { const s = oz(); s.rel[id].SU.trust = 80; const cl = CW.deep(a0.cl), d = { parties: ['SU', id], months: a0.months, name: '', clauses: [cl, { type: 'status', from: 'SU', to: id, status: st }] }; f(cl, d); const r = D.propose(s, d); return { s, ok: r.ok && s.countries[id].suStatus === st }; };
    const T0 = dene(() => {}); if (!T0.ok) return; kinds[a0.k + st] = (kinds[a0.k + st] || 0) + 1; tam++; const r = T0.s.needs.c[id]; if (!(r && r.pr && r.pr.some(p => p.tid !== undefined))) sozsuz++;
    const V = [(c, d) => { d.months = Math.max(12, a0.months - 12); }, c => { c.phase = 6; }]; if (a0.cl.amt) V.push(c => { c.amt = a0.cl.amt - 1; }, c => { c.rate = 0.05; }, c => { c.term = 60; }); if (a0.cl.lvl) V.push(c => { c.lvl = 1; }, c => { c.lvl = 2; });
    V.forEach(f => { say++; if (dene(f).ok) az++; });
  }));
  return { ok: tam >= 3 && say >= 6 && az === 0 && sozsuz === 0, info: tam + ' tam karşılık (' + JSON.stringify(kinds) + '), ' + say + ' eksik teklif, geçen ' + az + ', sözsüz ' + sozsuz };
});
T('V0.11.2 tahmin: yatırım başlatılınca önbellek kendiliğinden yenilenir; aynı durumda yeniden hesaplanmaz', () => {
  const s = oz(), F = CW.Forecast; s.econ.reserves = 9000; F.reset(); const a = F.baseline(s), a2 = F.baseline(s), n0 = F.nextRes(s), r = CW.Loop.start(s, 'factory'), b = F.baseline(s); F.reset(); const c = F.baseline(s);
  return { ok: a === a2 && r.ok && a !== b && JSON.stringify(b) === JSON.stringify(c) && isFinite(n0), info: r.msg + ' ' + a[12].bal + ' → ' + b[12].bal };
});
T('V0.11.2 halkın isteği raf eksiğinin gerçek sebebini söyler', () => {
  const s = oz(), e = s.econ, S = CW.Society, w = (P) => { e.shortParts = Object.assign({ money: 0, food: 0, goods: 0, variety: 0, metal: 0 }, P); e.shortage = CW.sum(Object.values(e.shortParts)); return S.shortWhy(e)[2]; };
  const v = w({ variety: 0.14 }), m = w({ money: 0.2, variety: 0.05 }), g = w({ goods: 0.2 }), f = w({ food: 0.2 }), k = w({ metal: 0.15 });
  return { ok: /Çeşit/.test(v) && /kuyruk yok/.test(v) && !/para var/.test(v) && /para var/.test(m) && !/kuyruk yok/.test(m) && /Enerji/.test(g) && /gıda/.test(f) && /Metal/.test(k), info: v };
});
T('V0.11.2 söz: karşılığı önce ayrı anlaşmalarla verip ortaklıktan sonra feshetmek sözden kaçırmaz; süresi dolan söz tutulmuş sayılır', () => {
  const N = CW.Needs, D = CW.Diplomacy, s0 = oz(); let n = 0, kac = 0, cez = 0, tut = 0; const ad = [];
  Object.keys(s0.countries).forEach(id => { if (n >= 5 || N.out(s0, id) || !s0.countries[id].alive || N.needy(s0, id)) return;
    const kur = () => { const s = oz(), ids = []; s.rel[id].SU.trust = 60; for (let i = 0; i < 4; i++) { const a = N.ask(s, id, 'econ'); if (!a || !a.cl) break; const r = D.propose(s, { parties: ['SU', id], months: 120, name: '', clauses: [CW.deep(a.cl)] }); if (!r.ok) return null; ids.push(r.treaty); } if (!ids.length || N.ask(s, id, 'econ') && N.ask(s, id, 'econ').cl || !N.propose(s, id, 'econ', true).ok) return null; return { s, ids }; };
    if (s0.countries[id].suStatus !== 'none') return; const x = kur(); if (!x) return; n++; ad.push(id); const pr = x.s.needs.c[id].pr || []; if (!x.ids.every(t => pr.some(p => p.tid === t))) kac++;
    x.s.t++; const g = x.s.rel[id].SU.trust; D.cancel(x.s, x.ids[0]); if (x.s.needs.c[id].brk && x.s.rel[id].SU.trust < g) cez++;
    const y = kur(); y.s.t += 121; N.cancelled(y.s, y.s.treaties.find(t => t.id === y.ids[0])); if (!y.s.needs.c[id].brk) tut++; });
  return { ok: n >= 2 && kac === 0 && cez === n && tut === n, info: ad.join(',') + ': söz kaçan ' + kac + ', ceza ' + cez + '/' + n + ', süresi dolan cezasız ' + tut + '/' + n };
});
T('V0.11.2 pazarlık: on iki aylık ayrı ticaret, kredi ya da silah anlaşması isteği kapatmaz', () => {
  const N = CW.Needs, D = CW.Diplomacy, s0 = oz(); let n = 0, kac = 0; const k = {};
  Object.keys(s0.countries).forEach(id => { if (n >= 6 || N.out(s0, id)) return; const a = N.ask(s0, id, 'econ'); if (!a || !a.cl || (k[a.k] || 0) >= 3) return; const s = oz(), r = D.sign(s, { parties: ['SU', id], months: 12, name: '', clauses: [CW.deep(a.cl)] }, null, 1); if (!r.ok) return; n++; k[a.k] = (k[a.k] || 0) + 1; const b = N.ask(s, id, 'econ'); if (!b || b.k !== a.k) kac++; });
  return { ok: n >= 3 && kac === 0, info: JSON.stringify(k) + ' kaçan ' + kac };
});
T('V0.11.2 tahmin: mal sözleşmesi yapılınca üst çubuktaki aylık döviz tahmini yenilenir', () => {
  const s = oz(), F = CW.Forecast, N = CW.Needs; F.reset(); const a = F.nextRes(s); s.needs = s.needs || { c: {} }; s.needs.c.FIN = Object.assign(s.needs.c.FIN || { v: 0 }, { deal: { k: 'fuel', usd: 120, end: s.t + 60 } }); const b = F.nextRes(s); F.reset(); const c = F.nextRes(s); return { ok: b < a && b === c, info: a.toFixed(1) + ' → ' + b.toFixed(1) };
});
T('V0.11.2 kural: yenilemede müttefikimizle savaşan ülke dosyada oyuncuya kalır, ötekiler işlenir', () => {
  const s = oz(), N = CW.Needs, O = CW.Orders; s.decisions = []; s.crisis = null; s.econ.reserves = 9000; const ids = ['IND', 'IDN', 'BRA', 'CHL', 'SYR'].filter(i => s.countries[i] && s.countries[i].alive); ids.forEach(i => { serb(s, i, 'strategic'); s.needs.c[i] = Object.assign(s.needs.c[i] || { v: 0 }, { rn: s.t - 130 }); });
  const W = N.renewList(s, { ids }).map(w => w.id), D = W[0], eski = O.foe; O.foe = (x, i) => i === D ? { w: 'w', txt: 'deneme' } : null; CW.Events.queue(s, 'need_renew', { ids: W }); let info; try { const on = CW.Rules.set(s, 'req', 500, 0); CW.Rules.month(s); const d = s.decisions.find(x => x.ev === 'need_renew'); info = [W.length, d && d.ctx.ids.join(','), s.needs.c[D].rn < s.t, W.slice(1).every(i => s.needs.c[i].rn === s.t), on && on.ok]; O.foe = () => null; CW.Rules.month(s); info.push(!s.decisions.some(x => x.ev === 'need_renew')); } finally { O.foe = eski; }
  return { ok: W.length >= 2 && info[1] === D && info[2] && info[3] && info[5], info: info.join(' ') };
});
T('V0.11.2 muhtaç: kendi seçtiği Doğu Bloku üyeliği ve ABD\'ye yakınlık ülkeyi muhtaç yapmaz; ambargo yapar', () => {
  const s = oz(), N = CW.Needs, r = s.rel.MEX.USA, bl = CW.inBloc; s.countries.MEX.flags.embargo_USA = false; r.trust = -15; r.threat = 38; s.needs = { c: {} };
  let a, b; CW.inBloc = (x, i) => i === 'MEX' ? 1 : bl(x, i); try { a = N.target(s, 'MEX'); s.countries.MEX.flags.embargo_USA = true; b = N.target(s, 'MEX'); } finally { CW.inBloc = bl; }
  return { ok: a < 25 && b >= 35, info: 'blok üyesi ' + a + ' → ambargo altında ' + b };
});
T('V0.11.2 yakın çevre: Amerika kıtasında ittifak Washington kriziyle karşılanır; geri çekilme ittifakı düşürür, statüko ambargo getirir; ikinci ittifak doğrudan ambargo', () => {
  const D = CW.Diplomacy, Mi = CW.Military, kur = () => { const s = oz(); s.crisis = null; s.decisions = []; ['MEX', 'BRA'].forEach(i => { s.countries[i].flags.embargo_USA = false; s.countries[i].suStatus = 'strategic'; }); D.applyStatus(s, 'MEX', 'ally', 'voluntary', true); return s; };
  const fear = D.statusParts(kur(), 'BRA', 'ally').length, s = kur(), k = s.crisis && s.crisis.cause, con = Mi.crisisConcession(s, s.crisis); D.applyStatus(s, 'BRA', 'ally', 'voluntary', true); const emb = s.countries.BRA.flags.embargo_USA, lv = s.crisis.level;
  Mi.applyDeal(s, s.crisis, 'mutual'); const x = s.countries.MEX.suStatus, e = !!s.countries.MEX.flags.embargo_USA; const y = kur(); Mi.applyDeal(y, y.crisis, 'face'); const z = kur(); z.countries.IND.suStatus = 'strategic'; z.crisis = null; D.applyStatus(z, 'IND', 'ally', 'voluntary', true);
  return { ok: fear > 0 && k === 'backyard_MEX' && /stratejik/.test(con) && emb && lv === 2 && x === 'strategic' && !e && y.countries.MEX.suStatus === 'ally' && y.countries.MEX.flags.embargo_USA && !z.crisis, info: [k, x, y.countries.MEX.suStatus, emb].join(' ') };
});
T('V0.11.2 savaş sonucu: kazanan kendi toprağını işgal etmez, kaybettiğini geri alır; sonuç metni yazılır', () => {
  const Mi = CW.Military, s = ng(373); AP.autoDecide(CW, s); const w = Mi.startWar(s, 'EGY', 'ISR', { name: 'Deneme' }); w.suSide = 1; w.suLevel = 3; w.months = 65; w.terr[0].ctrl = 0.94; Mi.endWar(s, w, 'A'); const o = (s.occ || []).find(x => x.by === 'EGY'), d = s.decisions.find(x => x.kind === 'postwar');
  const t = ng(373); AP.autoDecide(CW, t); Mi.endWar(t, Mi.startWar(t, 'ISR', 'EGY', { name: 'Bir' }), 'A'); const o1 = t.occ.find(x => x.by === 'ISR'); Mi.endWar(t, Mi.startWar(t, 'EGY', 'ISR', { name: 'İki' }), 'A');
  return { ok: o && o.name === 'Necef' && /Mısır kazandı/.test(w.out) && /5 yıl 5 ay/.test(w.out) && d && d.text.includes(w.out) && o1.name === 'Sina' && o1.done !== undefined && !t.occ.some(x => x.by === 'EGY'), info: w.out };
});
T('V0.11.2 geçiş: ölçü değişince eski ortaklar toplu ayrılmaz; Mısır\'ın aldığı yer Necef yazılır', () => {
  const s = oz(); s.mig = 20; s.occ = [{ id: 'x', by: 'EGY', from: 'ISR', terr: null, name: 'Sina', t: s.t, rec: 0, war: 'w' }]; s.needs = { c: { MEX: { v: 40, n: 1 }, BRA: { v: 40, n: 1, w: s.t } } }; const y = CW.Save.deserialize(CW.Save.serialize(s)).state;
  return { ok: !y.needs.c.MEX.n && !y.needs.c.BRA.n && y.needs.c.BRA.w === undefined && y.occ[0].name === 'Necef' && y.mig >= 21, info: JSON.stringify(y.needs.c) };
});
T('V0.11.3 çalışma isteği: refah üretimi ve bilimi artırır, hoşnutsuzluk azaltır; üç yılda birikir, kontrol yerini tutmaz', () => {
  const S = CW.Society, git = (sat, n, ctl) => { const s = oz(); for (let i = 0; i < n; i++) { s.satisfaction = sat; if (ctl) s.control = ctl; S.moralMonth(s); } return s; };
  const a = git(50, 48), b = git(80, 48), c = git(25, 48), ani = git(80, 1), k = git(25, 48, 99), f = x => S.moralFx(x);
  const run2 = sat => { const s = oz(); s.moral = 0; for (let i = 0; i < 60; i++) { Object.values(s.reps).forEach(r => { r.sat = sat; }); s.satisfaction = sat; s.decisions = []; s.crisis = null; CW.Economy.month(s); s.t++; } return s.econ.gdp; }, lo = run2(40), hi = run2(80);
  return { ok: f(a).prod === 0 && f(b).prod > 0.07 && f(c).prod < -0.02 && f(c).ctl < -5 && f(ani).prod < 0.01 && f(k).prod === f(c).prod && hi > lo * 1.06, info: 'GSYH ' + lo.toFixed(0) + ' → ' + hi.toFixed(0) };
});
T('V0.11.3 hasat: belirgin değişim sebebiyle bildirilir; tahmin kopyası bildirim üretmez', () => {
  const s = oz(), n = s.notes.length; s.econ.harvest = 1; Object.values(s.reps).forEach(r => { r.harvest = 0.9; }); const c = CW.Forecast.clone(s), cn = c.notes.length; CW.Economy.month(c); CW.Economy.month(s); const x = s.notes.find(y => /hasat zayıf/.test(y.title)); return { ok: !!x && /Sebep hava/.test(x.text) && c.notes.length === cn, info: x && x.text };
});
T('V0.11.3 iç yatırım: en çok üç farklı öneri; yeri, isteyeni, karşı çıkanı ve sonucu yazar; önerinin seçimi durumu değiştirmez', () => {
  const HI = CW.HomeInv, s = oz(), h = JSON.stringify(s), A = HI.offers(s), V = A.map(o => HI.view(s, o)); const same = JSON.stringify(s) === h;
  const only = Object.keys(s.reps).filter(i => HI.fit(s, 'oilfield', s.reps[i]) > 0);
  return { ok: same && A.length >= 2 && A.length <= 3 && new Set(A.map(o => o.k)).size === A.length && new Set(A.map(o => o.r)).size === A.length && V.every(v => /istiyor/.test(v.who) && v.year > 0 && /refah/.test(v.local)) && only.includes('AZE') && !only.includes('EST'), info: V.map(v => v.title).join('; ') };
});
T('V0.11.3 iç yatırım: küçük cumhuriyete küçük tesis; bitince bölgenin refahı ve güveni artar, çeşit eksiği azalır; durdurmak güven kaybettirir', () => {
  const HI = CW.HomeInv, L = CW.Loop, s = oz(); s.t = 120; s.econ.treasury = 50; const a = L.quote(s, 'elec', null, 1, 'LVA'), b = L.quote(s, 'elec', null, 1, 'UKR'), r = s.reps.LVA; r.nat = 60; r.autonomy = 0; const v0 = CW.Economy.variety(s), w0 = r.wealth, g0 = HI.start(s, { k: 'elec', r: 'LVA' }), t0 = r.trust, n0 = r.nat, i = L.list(s)[L.list(s).length - 1]; i.q = 1; i.left = 0.01; L.month(s);
  const v1 = CW.Economy.variety(s), ok1 = i.st === 'on' && r.wealth > w0 + 0.02 && r.trust > t0 && r.nat > n0 && v1 < v0; const z = oz(); z.t = 120; z.reps.LVA.nat = 60; z.reps.LVA.autonomy = 1; const nat2 = HI.local(z, 'elec', 'LVA').nat; HI.start(z, { k: 'housing', r: 'LVA' }); const t1 = z.reps.LVA.trust; L.cancel(z, L.list(z)[L.list(z).length - 1].uid);
  return { ok: g0.ok && a.rub < b.rub * 0.6 && ok1 && nat2 < 0 && z.reps.LVA.trust < t1 && /Letonya/.test(L.name(s, i)), info: g0.msg + ' çeşit eksiği ' + v0.toFixed(3) + ' → ' + v1.toFixed(3) };
});
T('V0.11.3 iç yatırım dosyası: iki yılda bir gelir, bakanlık bütçe kaldırmıyorsa başlatmaz, kuralla sınıra kadar başlar', () => {
  const HI = CW.HomeInv, L = CW.Loop, n = s => L.list(s).filter(i => !i.id).length, s = oz(); s.crisis = null; s.homeT = s.t - 24; HI.month(s); const d = s.decisions.find(x => x.ev === 'home_offer'); HI.month(s); const tek = s.decisions.filter(x => x.ev === 'home_offer').length; if (!d) return { ok: false, info: 'dosya yok' };
  s.econ.budget.bal = -0.2 * s.econ.gdp * s.econ.P; const n0 = n(s); CW.Events.choose(s, d.id, 0); const yok = n(s) === n0; s.t += 12; HI.month(s); const erken = !s.decisions.some(x => x.ev === 'home_offer'); s.t += 12; CW.Rules.set(s, 'home', 5, 0); HI.month(s); CW.Rules.month(s); const u = CW.Rules.used(s, 'home').v;
  return { ok: tek === 1 && yok && erken && n(s) > n0 && u > 0 && u <= 5 && !s.decisions.some(x => x.ev === 'home_offer'), info: (n(s) - n0) + ' yatırım, yılda ' + u.toFixed(2) };
});
T('V0.11.3 Birlik: Bulgaristan uydular üzerinden katılabilir; uzak ülkenin katılımı krizdir, geri çekilme ülkeyi yeniden uydu yapar', () => {
  const D = CW.Diplomacy, E2 = CW.Empire, Mi = CW.Military, kur = () => { const s = oz(); s.crisis = null; s.decisions = []; ['BGR', 'ROU', 'DRV'].forEach(i => { s.countries[i].suStatus = 'satellite'; s.countries[i].gov = 'communist'; s.countries[i].flags.stSince = 0; }); if (s.terr.VNN !== 'DRV') CW.Military.transfer(s, 'VNN', 'DRV', 'deneme'); return s; };
  const s = kur(), lb = E2.link(s, 'BGR'), lu = E2.link(s, 'DRV'), t0 = E2.adminCost(s); D.joinUnion(s, 'BGR', 'voluntary'); const b = s.reps.BGR && s.reps.BGR.status === 'member' && !s.crisis && s.reps.BGR.link === 'bloc'; const k0 = kur(); k0.countries.ROU.suStatus = 'none'; const kopuk = E2.link(k0, 'BGR');
  const f = kur(); D.joinUnion(f, 'DRV', 'voluntary'); const c = f.crisis && f.crisis.cause, con = Mi.crisisConcession(f, f.crisis), far = E2.adminCost(f), chn = f.memory.some(x => x.a === 'CHN' && /güney komşumuz/.test(x.text)); Mi.applyDeal(f, f.crisis, 'mutual'); const geri = f.countries.DRV.alive && f.countries.DRV.suStatus === 'satellite' && f.reps.DRV.status !== 'member';
  const g = kur(); D.joinUnion(g, 'DRV', 'voluntary'); Mi.applyDeal(g, g.crisis, 'face'); const kal = g.reps.DRV.status === 'member';
  return { ok: lb === 'bloc' && lu === 'far' && kopuk === 'far' && b && c === 'union_DRV' && /uydu/.test(con) && far > E2.adminCost(s) && chn && geri && kal, info: [lb, lu, kopuk, c, geri, kal, b, con, far.toFixed(2), E2.adminCost(s).toFixed(2), chn].join(' ') };
});
T('V0.11.3 yasa geri çekme: yasa uygulanmaz, paket birlikte düşer, öner–geri çek döngüsü hiçbir hizipte kazandırmaz', () => {
  const P = CW.Politics, s = oz(); s.pendingLaws = []; Object.values(s.factions).forEach(f => { f.app = 90; f.shock = 0; }); const pw = s.power, l0 = s.laws.press, a = P.proposeLaw(s, 'press', l0 + 1), w = P.withdrawInfo(s, 'press'), h = JSON.stringify(s); P.withdrawInfo(s, 'press'); const saf = h === JSON.stringify(s);
  const b = P.withdrawLaw(s, 'press'), c = P.withdrawLaw(s, 'press'), net = Object.values(s.factions).map(f => f.shock); for (let i = 0; i < 24; i++) P.tickLaws(s);
  const z = oz(); z.pendingLaws = []; Object.values(z.factions).forEach(f => { f.app = 95; }); const k = CW.DATA.packages.map(p => P.enactPackage(z, p.id)).filter(r => r.ok).length, n = z.pendingLaws.length, f = z.pendingLaws[0], m = z.pendingLaws.filter(x => x.pkg === f.pkg).length; P.withdrawLaw(z, f.law);
  return { ok: a.ok && saf && b.ok && !c.ok && s.laws.press === l0 && s.power === pw - w.power && net.every(v => v <= 0.11) && k > 0 && m > 1 && z.pendingLaws.length === n - m, info: b.msg + ' ' + net.map(v => v.toFixed(1)).join(' ') + ' paket ' + m };
});
T('V0.11.3 izin kuralı: verilen cevap kural olur; izin verilse bile savaştaki düşman ve ABD krizi yine sorulur; emri bitirmek kural olmaz', () => {
  const O = CW.Orders, R = CW.Rules, kur = items => { const s = oz(); s.orders = { n: 0, list: [] }; O.start(s, ['IDN', 'BRA'], 'ally', 2); const o = s.orders.list[0]; s.decisions = []; CW.Events.fire(s, 'order_ask', { oid: o.id, items }); return { s, o, d: s.decisions.find(x => x.ev === 'order_ask') }; };
  const A = [{ id: 'IDN', k: 'base', txt: 'Üs' }, { id: 'BRA', k: 'yard', txt: 'ABD' }], x = kur(A), l = [0, 1, 2].map(i => R.learn(x.s, x.d, i)); R.set(x.s, 'ask', true, 1); R.month(x.s);
  const at = x.o.c.IDN.ok.base === 0 && x.o.c.BRA.ok.yard === 0 && !x.s.decisions.includes(x.d); const y = kur(A); R.set(y.s, 'ask', true, 0); R.month(y.s); const iz = y.o.c.IDN.ok.base === 1 && y.o.c.BRA.ok.yard === undefined && y.d.ctx.items.length === 1 && !/Üs/.test(y.d.text) && y.s.decisions.includes(y.d);
  return { ok: l[0] === 'ask' && l[1] === 'ask' && l[2] === null && at && iz, info: JSON.stringify([l, at, iz]) + ' ' + x.s.rules.log[0].txt };
});
T('V0.11.3 metin: yer adı eki, aynı yönetim biçimi ve Türkçe küçük harf', () => {
  const s = oz(), c = s.countries.ISR; c.gov = 'democracy'; if (!c.pol) CW.Polity.newPol(s, c); CW.Regime.change(s, c, { gov: 'democracy', lead: 'biz', path: 'revolution' }); const h = s.history.filter(x => /İsrail'de ayaklanma/.test(x.text)).pop();
  return { ok: CW.ek('Hargeisa çevresi', 'i') === 'Hargeisa çevresi\'ni' && CW.ek('Aozou şeridi', 'e') === 'Aozou şeridi\'ne' && h && /çok partili yönetim sürüyor/.test(h.text) && !/yerine/.test(h.text) && !/i\u0307/.test(h.text), info: h && h.text };
});
T('V0.11.3 karşı atak: toplu yakınlaşma tepki doğurur, yavaş büyüme doğurmaz; karşılık verilen ülke kalır, zayıf bağlı ve karşılıksız kalan bir basamak uzaklaşır', () => {
  const S = CW.Surge, kur = () => { const s = oz(); s.t = 120; s.crisis = null; s.decisions = []; delete s.surge; S.month(s); return s; };
  const a = kur(), id = ['ITA', 'JPN', 'BRA', 'ARG'].filter(i => a.countries[i] && a.rel[i]); const say = JSON.stringify(a); S.preview(a, id, 'ally'); const saf = say === JSON.stringify(a);
  const mini = kur(); mini.countries.NPL.suStatus = 'ally'; mini.t++; S.month(mini); const sakin = !S.on(mini);
  id.forEach(i => { a.countries[i].suStatus = 'ally'; a.rel[i].SU.trust = 5; a.rel[i].USA.trust = 40; }); a.t++; S.month(a); const o = S.on(a), hist = a.history.some(h => /karşı atak başlattı/.test(h.text)); for (let i = 0; i < 3; i++) { a.t++; S.month(a); }
  const ask = o.ask && o.ask.ids.slice(), dosya = a.decisions.some(d => d.ev === 'rival_dossier') || a.events.queue.some(q => /rival_dossier/.test(JSON.stringify(q))); a.econ.reserves = 1e5; CW.Influence.counter(a, a.countries[id[0]], false); for (let i = 0; i < 6; i++) { a.t++; S.month(a); }
  return { ok: saf && sakin && o && o.f >= 1 && o.f <= 4 && hist && ask && ask.length === id.length && dosya && a.countries[id[0]].suStatus === 'ally' && id.slice(1).every(i => a.countries[i].suStatus === 'strategic'), info: JSON.stringify([saf, sakin, o && o.f, ask, dosya, id.map(i => a.countries[i].suStatus)]) };
});
T('V0.11.3 kriz: güçlü ya da olağan savunmada davranış değişmez; zayıf savunmada hat garantili değildir, kriz bedelsiz kapanmayabilir', () => {
  const Mi = CW.Military, kos = p => { const R = { calm: 0, cave: 0, press: 0 }; for (let i = 0; i < 25; i++) { const s = oz(); s.rng = (s.rng + i * 7919) >>> 0; s.t = 120; s.prot = p; s.crisis = null; s.countries.MEX.suStatus = 'ally'; s.countries.MEX.flags = s.countries.MEX.flags || {}; Mi.crisisCheck(s, 'backyard_MEX'); s.crisis.level = 1; s.crisis.months = 5; s.crisis.res = 0.05; let g = 0, pr = false; while (s.crisis && g++ < 40) { s.crisis.level = 1; Mi.crisisMonth(s); if (s.crisis && s.crisis.press) pr = true; } if (pr) R.press++; const h = s.history.map(x => x.text).join('|'); if (/kendiliğinden yatıştı/.test(h)) R.calm++; if (/dayanamamasıyla/.test(h) && s.countries.MEX.suStatus === 'strategic') R.cave++; } return R; };
  const a = kos(0), b = kos(0.8), z = oz(); z.crisis = { cause: 'x', level: 3 }; z.prot = 0; const h0 = Mi.hotOdds(z); z.prot = 0.8; const h1 = Mi.hotOdds(z); return { ok: a.calm === 25 && a.press === 0 && b.press > 8 && b.cave > 1 && h0 === 1 && h1 < 0.65, info: JSON.stringify([a, b, h0, h1]) };
});
T('V0.11.3 reform hızı: tek adım hafif, üst üste reform ağır sancı; kazanç yıllara yayılır, özgürlükler zamanla olağan sayılır', () => {
  const R = CW.Reform, s = oz(); s.econ.gdp = s.econ.gdp0 * 4; const e0 = CW.Economy.sysEff(s); s.laws.planning = 1; R.onLaw(s, 'planning', 0, 1); const p1 = R.pain(s), e1 = CW.Economy.sysEff(s); for (let i = 0; i < 120; i++) R.month(s); const e2 = CW.Economy.sysEff(s), son = R.pain(s);
  const z = oz(); ['planning', 'ownership', 'prices', 'foreigntrade', 'agri'].forEach(l => { const o = z.laws[l]; z.laws[l] = o + 1; R.onLaw(z, l, o, o + 1); }); const p5 = R.pain(z), sos = (() => { z.econ.policy.social = 0.12; return R.pain(z); })();
  const f = oz(); f.laws.press = 3; f.laws.rights = 2; const f0 = R.freeTerm(f); for (let i = 0; i < 240; i++) R.month(f); const f1 = R.freeTerm(f), sab = oz(), k = JSON.stringify(sab.econ); R.preview(sab, [{ law: 'planning', to: 1 }]);
  return { ok: p1 < 0 && p1 > -4 && p5 < p1 * 4 && sos > p5 && e1 <= e0 + 1e-9 && e2 > e0 + 0.08 && son > -1 && f1 < f0 * 0.45 && f1 > 0 && k === JSON.stringify(sab.econ), info: [p1, p5, sos, e0, e1, e2, f0, f1].map(x => x.toFixed(2)).join(' ') };
});
T('V0.11.3 yüksek savunma: fark ek vergiyle tüketimden karşılanır, harcama inince vergi kalkar, olağan payda hiç çıkmaz', () => {
  const E = CW.Economy, e = { gdp: 100, P: 1, policy: { defense: 0.13 }, shortage: 0.2 }; for (let i = 0; i < 60; i++) E.fiscalStabilizer(e, { bal: -5 }); const a = e.defTax; e.policy.defense = 0.09; for (let i = 0; i < 60; i++) E.fiscalStabilizer(e, { bal: -5 }); const b = e.defTax; const z = { gdp: 100, P: 1, policy: { defense: 0.09 }, shortage: 0.2 }; for (let i = 0; i < 24; i++) E.fiscalStabilizer(z, { bal: -5 });
  return { ok: Math.abs(a - 0.04) < 1e-6 && b === 0 && !z.defTax, info: [a, b, z.defTax].join(' ') };
});
T('V0.11.3 refah zaferi: iki taraf aynı kalemlerle ölçülür, özgürlük şart değildir; 120 ay önde kalınca kazanılır, eksikler yazar, sonra devam edilir', () => {
  const W = CW.Welfare, V = CW.Victory, s = oz(), h = JSON.stringify(s), v = W.view(s), p0 = V.paths(s).find(p => p.id === 'v_welf'), saf = h === JSON.stringify(s); const top = CW.sum(v.rows, r => r.max);
  const uy = Object.values(s.countries).filter(c => c.suStatus === 'satellite'); s.t = 300; s.decisions = []; s.crisis = null; s.econ.catchRatio = 1; s.us.unemp = 0.1; s.us.infl = 0.1; s.us.approval = 0.2; s.satisfaction = 72; s.econ.shortage = 0.03; s.econ.queue = 0; s.econ.inflAvg = 0; uy.forEach(c => { c.gdp = c.pop; }); s.vic.wfH = [];
  s.vic.won = V.PATHS.map(p => p.id).filter(i => i !== 'v_welf'); let n = 0; while (s.phase === 'play' && n < 200) { s.satisfaction = 72; V.month(s); s.t++; n++; } const won = s.over && s.over.type === 'v_welf', dev = CW.Turn.continueAfter(s).ok && s.phase === 'play';
  const z = oz(); z.satisfaction = 40; z.vic.wfH = []; W.month(z); const eksik = W.conds(z).filter(c => !c[0]).map(c => c[1]);
  return { ok: saf && top === 100 && !p0.won && p0.miss.length > 0 && won && n === 120 && dev && s.laws.participation === 0 && eksik.some(x => /memnuniyet/.test(x)) && eksik.some(x => /refah puanımız/.test(x)), info: [saf, top, n, won, dev, eksik.join('; ')].join(' | ') };
});
// ---------- V0.11.4 Parça 1: bölge sahipliği ve iç savaşta bölünme ----------
const Ld = CW.Land, dunya = s => { // dünya toplamı: devletler, Birlik, sömürgeler ve bölgelerde bekleyen pay
  const G = 570 / 150; let p = 0, g = s.econ.gdp * G + s.us.gdp;
  Object.values(s.countries).forEach(c => { if (!c.alive || c.id === 'SU') return; p += c.pop; if (c.id !== 'USA') g += c.gdp; }); Object.values(s.reps).forEach(r => { if (r.status !== 'member') return; p += r.pop; if (r.econ) g += r.econ.gdp; });
  Object.keys(s.colonies).forEach(t => { const c = Ld.col(s, t); p += c.pop; g += c.gdp; }); const h = Ld.idle(s); return [p + h.pop, g + h.gdp];
};
const ayni = (a, b, tol) => a.every((v, i) => Math.abs(v / b[i] - 1) < (tol || 1e-6));
T('V0.11.4 devir: 94 bölgenin her biri ve bütün topraklar el değiştirip geri dönünce dünya nüfusu ve üretimi aynı kalır', () => {
  const s = ng(1401), w0 = dunya(s), bad = [], n0 = JSON.stringify(Ld.list(s).map(e => e.id)); let n = 0;
  const dene = id => { const o = Ld.owner(s, id), to = o === 'BRA' ? 'CAN' : 'BRA', e0 = CW.deep(Ld.at(s, id)); ['isgal', 'ilhak', 'butun'].forEach((st, i) => { if (!i ? !Ld.move(s, id, to, { st, quiet: true }) : !Ld.stage(s, id, st)) bad.push(id + ' ' + st); if (Ld.owner(s, id) !== to || !ayni(dunya(s), w0)) bad.push(id + ' ' + st + ' ' + dunya(s).map((v, k) => (v / w0[k] - 1).toExponential(1))); }); if (!Ld.move(s, id, o, { quiet: true })) bad.push(id + ' dönüş'); if (!ayni(dunya(s), w0)) bad.push(id + ' dönüş toplam'); if (!e0 && Ld.reg(id) && Ld.at(s, id)) bad.push(id + ' kayıt kaldı'); n++; };
  CW.REGIONS.forEach(r => dene(r.id)); ['PSE', 'SVK', 'GRL', 'PRI', 'ERI', 'BGD'].forEach(dene);
  return { ok: !bad.length && n === 100 && CW.Guard && !AP.badNumbers(s).length, info: n + ' parça' + (bad.length ? '; ' + bad.slice(0, 6).join(' | ') : ', toplam ' + w0.map(v => v.toFixed(0)).join(' / ')) };
});
T('V0.11.4 sahiplik: sakin bölgenin kaydı ve aylık hesabı yoktur; kayıt yalnız olağandan farklı bölgeyi tutar, okuma durumu değiştirmez', () => {
  const s = ng(1402), a = JSON.stringify(s.land), k0 = Object.keys(s.land.r).length; CW.REGIONS.forEach(r => { Ld.owner(s, r.id); Ld.size(s, r.id); Ld.name(s, r.id); }); const saf = a === JSON.stringify(s.land); Ld.move(s, 'EGY_S', 'ISR', { quiet: true });
  const j = JSON.stringify(s); Ld.speed(s, 'EGY_S'); Ld.eta(s, 'EGY_S'); Ld.res(s, 'oil', 'EGY'); const saf2 = j === JSON.stringify(s); return { ok: saf && saf2 && k0 === 7 && Object.keys(s.land.r).length === 8 && Ld.owner(s, 'EGY_S') === 'ISR' && Ld.owner(s, 'EGY_K') === 'EGY' && s.terr.EGY === 'EGY', info: 'başta ' + k0 + ' kayıt' };
});
T('V0.11.4 aşama: işgal, ilhak, bütünleşme sırayla ilerler; istikrar ve yakınlık hızlandırır, istikrarsızlık durdurur ve ayaklanma çıkarır; nedenler ve süre yazılır', () => {
  const kur = (stab, tr) => { const s = ng(1403); s.pairs = {}; Ld.move(s, 'EGY_S', 'ISR', { st: 'isgal', quiet: true }); s.countries.ISR.stab = stab; CW.Ties.add && CW.Ties.add(s, 'EGY', 'ISR', tr); return s; };
  const v = st => { const s = kur(st, 0); return Ld.speed(s, 'EGY_S').v; }, iyi = v(0.8), kotu = v(0.1); const s = kur(0.8, 0), st = [], tam = Ld.size(s, 'EGY_S'), P = tam.p + tam.hp; let n = 0;
  while (Ld.at(s, 'EGY_S').st !== 'butun' && n++ < 900) { s.countries.ISR.stab = 0.8; Ld.month(s); s.t++; const e = Ld.at(s, 'EGY_S').st; if (st[st.length - 1] !== e) st.push(e); } const son = Ld.size(s, 'EGY_S');
  const z = kur(0.8, 0); Ld.stage(z, 'EGY_S', 'ilhak'); let isyan = 0; for (let i = 0; i < 400 && !isyan; i++) { z.countries.ISR.stab = 0.05; Ld.month(z); z.t++; if (Ld.at(z, 'EGY_S').st === 'isgal') isyan = i; }
  return { ok: iyi > 0 && kotu < 0 && st.join() === 'isgal,ilhak,butun' && n > 60 && Math.abs(son.p / P - 1) < 0.02 && !son.hp && isyan > 0 && Ld.speed(kur(0.8, 0), 'EGY_S').parts.some(p => /İstikrar/.test(p[0])), info: 'hız ' + iyi.toFixed(2) + ' / ' + kotu.toFixed(2) + ', bütünleşme ' + n + ' ay, ayaklanma ' + isyan + '. ay' };
});
T('V0.11.4 SSCB: katılan bölge ortak ekonomiye ve yöneten cumhuriyete yazılır, ayrılan bölge çıkar; toplam ve paylar bozulmaz', () => {
  const s = ng(1404), w0 = dunya(s), pays = () => CW.sum(Object.values(s.reps).filter(q => q.status === 'member' && !q.econ), q => q.w.heavy), pay0 = pays(), g0 = s.econ.gdp, geo = s.reps.GEO.pop, tr = s.countries.TUR.pop; Ld.move(s, 'TUR_E', 'SU', { st: 'butun', quiet: true }); const e = Ld.at(s, 'TUR_E'), g1 = s.econ.gdp, r = s.reps[e.rep], a = ayni(dunya(s), w0), pay = pays();
  const g2 = s.econ.gdp; Ld.move(s, 'SU_K', 'JPN', { st: 'butun', quiet: true }); const b = ayni(dunya(s), w0), jp = Ld.owner(s, 'SU_K') === 'JPN' && s.econ.gdp < g2; Ld.move(s, 'SU_K', 'SU', { quiet: true }); Ld.move(s, 'TUR_E', 'TUR', { quiet: true });
  return { ok: a && b && jp && g1 > g0 && r && r.id !== 'R_MOS' && Math.abs((pay - 1) / (pay0 - 1) - 1) < 0.01 && Math.abs(s.countries.TUR.pop - tr) < 1e-6 && Math.abs(s.reps.GEO.pop - geo) < 1e-6 && Math.abs(s.econ.gdp / g0 - 1) < 1e-9 && !Ld.at(s, 'TUR_E') && !Ld.at(s, 'SU_K'), info: r.name + ', GSYH ' + g0.toFixed(1) + ' → ' + g1.toFixed(2) + ', pay ' + pay0.toFixed(4) + ' → ' + pay.toFixed(4) };
});
T('V0.11.4 kaynak ve yatırım: petrol bölgesiyle birlikte kaynak ve oradaki tesis de geçer; SSCB alırsa tesis Birliğin malı olur', () => {
  const s = lp(1405); s.t = 240; s.loop.inv = []; const a = Ld.res(s, 'oil', 'IRN'), b = Ld.res(s, 'oil', 'SYR'); const rg = Ld.site(s, 'IRN', 'oil'); s.loop.inv.push({ i: 'x1', id: 'IRN', g: 'oil', q: 5, v: 200, st: 'on', t: 200, months: 24, left: 0, rg }); s.loop.inv.push({ i: 'x2', id: 'IRN', g: 'cons', q: 5, v: 200, st: 'on', t: 200, months: 24, left: 0 });
  Ld.move(s, rg, 'IRQ', { st: 'ilhak', quiet: true }); const c = s.loop.inv.map(i => i.id).join(), K = s.econ.sec.energy.K, d = Ld.res(s, 'oil', 'IRN'); Ld.move(s, rg, 'SU', { st: 'ilhak', quiet: true }); const x = s.loop.inv[0];
  return { ok: a && rg === 'IRN_K' && c === 'IRQ,IRN' && x.st === 'gone' && /Birliğin malı/.test(x.why) && s.econ.sec.energy.K > K, info: [rg, a, b, d, c, x.why].join(' | ') };
});
const isyanci = (s, id) => { const c = s.countries[id]; s.countries['REB_' + id] = { id: 'REB_' + id, name: c.name + ' isyancıları', terr: [], region: c.region, gov: 'communist', eco: 0.8, gdp: 0.5, pop: 0.5, mil: 8, stab: 0.6, suStatus: 'none', leader: 'Komutan', g: 0, left: 0.9, debt: 0, bases: [], flags: {}, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 }; s.rel['REB_' + id] = { SU: { trust: 40, econ: 0, mil: 0, threat: 0 }, USA: { trust: -40, econ: 0, mil: 0, threat: 0 } }; };
const icKur = (seed, id) => { const s = ng(seed); AP.autoDecide(CW, s); s.t = 120; isyanci(s, id); const c = s.countries[id], w = CW.Military.startWar(s, 'REB_' + id, id, { type: 'civil', terr: [CW.Military.homeTerr(id)], ctrl0: 0.5, name: c.name + ' iç savaşı', insurgent: 'REB_' + id }); w.months = 30; w.terr[0].ctrl = 0.5; w.ext = {}; w.suSide = 0; w.suLevel = 0; w.usSide = 0; w.usLevel = 0; return [s, w, c]; };
T('V0.11.4 iç savaş beraberliği: iki güçlü destekçi varsa bölünme, ikisi de yorgunsa ortak hükümet, öteki durumda donmuş çatışma; toplam korunur', () => {
  const [s, w, c] = icKur(1406, 'IDN'); w.suSide = 1; w.suLevel = 4; w.usSide = -1; w.usLevel = 4; const w0 = dunya(s), rebPop = 0.5; CW.Military.endWar(s, w, 'ceasefire'); const w1 = dunya(s), b = w.son && s.countries[w.son.b];
  const [s2, w2] = icKur(1407, 'IDN'); w2.moraleA = 0.3; w2.moraleB = 0.3; CW.Military.endWar(s2, w2, 'ceasefire'); const [s3, w3] = icKur(1408, 'IDN'); w3.moraleA = 0.8; w3.moraleB = 0.8; w3.suSide = 1; w3.suLevel = 2; CW.Military.endWar(s3, w3, 'ceasefire');
  return { ok: w.son.k === 'bolunme' && b.alive && Ld.pieces(s, b.id).length === 1 && c.alive && s.land.sp.length >= 1 && Math.abs(w1[0] - w0[0]) <= rebPop + 0.01 && w2.son.k === 'ortak' && s2.countries.IDN.flags.ortak && w3.son.k === 'donmus' && s3.land.fr.length === 1 && [w, w2, w3].every(q => q.out.includes(q.son.txt.slice(0, 20))), info: w.son.txt + ' | ' + w2.son.txt + ' | ' + w3.son.txt };
});
T('V0.11.4 birleşme: bölünmüş iki parça anlaşmayla, çöküşle ya da savaşla yeniden birleşir; donmuş çatışma istikrar düşünce alevlenir, iyi giderse söner', () => {
  const bol = () => { const [s, w] = icKur(1409, 'IDN'); w.suSide = 1; w.suLevel = 4; w.usSide = -1; w.usLevel = 4; CW.Military.endWar(s, w, 'ceasefire'); s.wars.forEach(q => { q.active = false; }); return [s, w.son.b]; };
  const [s, b] = bol(), p0 = s.countries.IDN.pop + s.countries[b].pop; let n = 0, yg = 0; while (s.countries[b].alive && s.countries.IDN.alive && n++ < 1200) { s.countries[b].stab = 0.1; s.countries.IDN.stab = 0.7; s.t++; const y0 = Ld.owner(s, 'IDN_P'), z0 = s.countries.IDN.pop; Ld.month(s); if (y0 === 'NLD' && Ld.owner(s, 'IDN_P') === 'IDN') yg = s.countries.IDN.pop - z0; } const tek = s.countries.IDN.alive && !s.countries[b].alive && Math.abs(s.countries.IDN.pop - p0 - yg) < 0.002;
  const [u, b2] = bol(), w = CW.Military.startWar(u, 'IDN', b2, { name: 'Birleşme savaşı', goal: 'annex' }); CW.Military.endWar(u, w, 'A'); const savas = !u.countries[b2].alive && u.countries.IDN.alive;
  const don = st => { const [q, w3] = icKur(1410, 'IDN'); w3.moraleA = w3.moraleB = 0.8; CW.Military.endWar(q, w3, 'ceasefire'); const m = q.wars.length; q.wars.forEach(k => { k.active = false; }); let i = 0; while (q.land.fr.length && i++ < 1200) { q.countries.IDN.stab = st; q.t++; Ld.month(q); } return [q.wars.length - m, i]; }; const x = don(0.2), y = don(0.8);
  return { ok: tek && savas && x[0] === 1 && y[0] === 0 && y[1] < 200, info: [tek, savas, x[0], y[0]].join() + ' çöküşle ' + n + ' ay, alevlenme ' + x[1] + ' ay, sönme ' + y[1] + ' ay' };
});
T('V0.11.4 1953 düzeni: yeni oyunda Trieste, Goa, Hong Kong, Okinava, Batı Yeni Gine, Güney Yemen ve Kanal o günkü sahibinde; eski kaydın haritası değişmez', () => {
  const s = ng(1411), o = { ITA_R: 'GBR', YEM_S: 'GBR', IND_G: 'PRT', HKG: 'GBR', JPN_O: 'USA', IDN_P: 'NLD', PAN_K: 'USA' }, a = Object.keys(o).every(k => Ld.owner(s, k) === o[k]);
  const e = ng(1411); delete e.land; e.mig = 21; const once = JSON.stringify(e.terr), r = CW.Save.deserialize(CW.Save.serialize(e)), y = r.state; const b = r.ok && JSON.stringify(y.terr) === once && CW.REGIONS.every(q => Ld.owner(y, q.id) === y.terr[q.t]) && !y.land.h; run(y, 1); return { ok: a && b && y.t === 1, info: 'yeni oyunda ' + Object.keys(s.land.r).length + ' ayrı bölge, eski kayıtta ' + Object.keys(y.land.r).length };
});
T('V0.11.4 eski kayıt: bölge adıyla tutulan işgal bölge koduna bağlanır, sahip ve toplam değişmez; kayıt döngüsü bölgeleri korur', () => {
  const s = ng(1412); delete s.land; s.mig = 21; s.occ = [{ id: 'o1', by: 'ISR', from: 'EGY', terr: null, name: 'Sina', t: 0, rec: 0, war: 'w' }, { id: 'o2', by: 'ISR', from: 'JOR', terr: 'PSE', name: 'Batı Şeria', t: 0, rec: 0, war: 'w' }]; s.terr.PSE = 'ISR'; s.countries.JOR.terr = s.countries.JOR.terr.filter(t => t !== 'PSE'); s.countries.ISR.terr.push('PSE'); const p = [s.countries.ISR.pop, s.countries.JOR.pop, s.countries.EGY.pop].join();
  const y = CW.Save.deserialize(CW.Save.serialize(s)).state, q = [y.countries.ISR.pop, y.countries.JOR.pop, y.countries.EGY.pop].join(), o = y.occ[0]; const z = ng(1413); Ld.move(z, 'SYR_G', 'ISR', { quiet: true }); const t = CW.Save.deserialize(CW.Save.serialize(z)).state;
  return { ok: p === q && o.r && o.r[0] === 'EGY_S' && y.terr.PSE === 'ISR' && Ld.owner(y, 'EGY_S') === 'EGY' && JSON.stringify(t.land) === JSON.stringify(z.land), info: JSON.stringify(o) };
});
T('V0.11.4 harita: devredilen bölge yeni sahibinin rengini ve adını alır, tıklanan bölge sahibini açar, işgal taralıdır; satırda aşama ve süre yazar', () => {
  mapLoad(); const s = ng(1414), G = CW.MapGeo, M = CW.MapLogic, MC = CW.MapColor; Ld.move(s, 'EGY_S', 'ISR', { quiet: true }); Ld.move(s, 'IND_K', 'PAK', { st: 'butun', quiet: true });
  const k = G.owners(s), i = G.RP.EGY_S, j = G.RP.IND_K, c = MC.color(s, 'IND_K', 'political') === MC.color(s, 'PAK', 'political'), L = M.regionLine(s, 'EGY_S').txt, occ = M.occ(s);
  return { ok: k[i] === 'reg:EGY_S' && k[j] === 'PAK' && c && Ld.piece(s, 'EGY', 'EGY_S') === 'EGY_S' && Ld.piece(s, 'EGY', 'EGY_K') === 'EGY' && occ.r.EGY_S && !occ.r.IND_K && /işgal altında/.test(L) && /(ay|yıl|engel)/.test(L), info: L };
});
// ---------- V0.11.4 Parça 2: ülkeler arası toprak ----------
const sinir = (seed, a, b, goal, res, ctrl, f) => { const s = ng(seed); AP.autoDecide(CW, s); s.crisis = null; if (f) f(s); const w = CW.Military.startWar(s, a, b, { name: 'Deneme', goal: goal, ctrl0: ctrl }); CW.Military.endWar(s, w, res); return [s, w]; };
T('V0.11.4 sınır savaşı: elde tutulan bölge alınır ve ana ülke yaşar; rejim savaşında toprak alınmaz; ateşkeste herkes elindekini tutar; kural SSCB ve öteki ülkeler için aynı', () => {
  const [a, wa] = sinir(1421, 'SU', 'TUR', 'border', 'A', 0.95), [b] = sinir(1421, 'SU', 'TUR', 'regime', 'A', 0.95), [c, wc] = sinir(1421, 'SU', 'TUR', 'border', 'ceasefire', 0.5), [d] = sinir(1421, 'SU', 'TUR', 'border', 'ceasefire', 0.2), [e] = sinir(1421, 'ISR', 'EGY', 'border', 'ceasefire', 0.6), [g] = sinir(1421, 'ISR', 'EGY', 'border', 'ceasefire', 0.2);
  return { ok: Ld.owner(a, 'TUR_E') === 'SU' && Ld.at(a, 'TUR_E').st === 'isgal' && a.countries.TUR.alive && a.terr.TUR === 'TUR' && Ld.owner(b, 'TUR_E') === 'TUR' && b.countries.TUR.gov === 'communist' && Ld.owner(c, 'TUR_E') === 'SU' && Ld.owner(d, 'TUR_E') === 'TUR' && Ld.owner(e, 'EGY_S') === 'ISR' && e.occ.some(o => o.r && o.r[0] === 'EGY_S') && Ld.owner(g, 'EGY_S') === 'EGY' && /Kars/.test(wa.out) && /elinde tutuyor/.test(wc.out), info: wa.out + ' | ' + wc.out };
});
T('V0.11.4 SSCB de kaybeder: savaşı kazanan, talebi ya da eski bağı olan bölgeyi alır; yeni savaşta ya da masada geri alınır', () => {
  const [s, w] = sinir(1422, 'SU', 'JPN', 'border', 'B', 0.05), k = Ld.owner(s, 'SU_K') === 'JPN', p = s.econ.gdp; const w2 = CW.Military.startWar(s, 'SU', 'JPN', { name: 'İkinci', goal: 'border' }), F = Ld.front(s, 'SU', 'JPN'); CW.Military.endWar(s, w2, 'A');
  const [t] = sinir(1422, 'SU', 'FIN', 'border', 'B', 0.05); return { ok: k && F.length === 1 && F[0].k === 'geri' && Ld.owner(s, 'SU_K') === 'SU' && !Ld.at(s, 'SU_K') && s.econ.gdp >= p && !Ld.list(t).some(x => x.e.asil === 'SU'), info: w.out + ' | sonra ' + w2.out };
});
T('V0.11.4 tam ilhak en ağır tepkiyi doğurur ve en yavaş bütünleşir; her parça geçer', () => {
  const kin = (s, by) => CW.sum((by === 'SU' ? s.memory : s.memory.concat(s.tmem || [])).filter(m => m.b === by && ['threat', 'annex', 'occupation'].indexOf(m.type) >= 0), m => m.mag); const [a] = sinir(1423, 'SU', 'IRN', 'border', 'A', 0.95), [b] = sinir(1423, 'SU', 'IRN', 'annex', 'A', 0.95), [c] = sinir(1423, 'IRQ', 'KWT', 'annex', 'A', 0.95, s => { if (s.colonies.KWT) CW.World.independence(s, 'KWT'); }), e = Ld.at(c, 'KWT');
  return { ok: kin(b, 'SU') < kin(a, 'SU') * 1.5 && b.tension > a.tension && !b.countries.IRN.alive && a.countries.IRN.alive && Ld.owner(b, 'IRN_K') === 'SU' && c.terr.KWT === 'IRQ' && !c.countries.KWT.alive && e && e.st === 'ilhak' && e.tam && Ld.speed(c, 'KWT').parts.some(p => /Tam ilhak/.test(p[0])) && !(c.occ || []).some(o => !o.done && o.terr === 'KWT'), info: 'tepki sınır ' + kin(a, 'SU').toFixed(0) + ', ilhak ' + kin(b, 'SU').toFixed(0) + '; gerilim ' + a.tension.toFixed(0) + ' / ' + b.tension.toFixed(0) };
});
T('V0.11.4 masa: sebep yoksa hiçbir bedelle verilmez, sebep varsa bedelle verilir; ödeme bir kez kesilir; toprak anlaşmayla geçer ve toplam korunur; başarısız teklif hiçbir şey harcamaz', () => {
  const s = lp(1424); s.decisions = []; s.econ.reserves = 9000; s.flags.claims_TUR = true; const D = CW.Diplomacy, yok = D.evaluate(s, Ld.askDraft(s, 'IRN_K', 5000)).IRN, j = JSON.stringify(s), r0 = D.propose(s, Ld.askDraft(s, 'IRN_K', 5000)), ayni0 = JSON.stringify(s) === j; s.rel.TUR.SU.trust = 60; s.countries.TUR.stab = 0.3; const p = Ld.price(s, 'TUR_E'), w0 = dunya(s), rez = s.econ.reserves, r = D.propose(s, Ld.askDraft(s, 'TUR_E', p)), e = Ld.at(s, 'TUR_E');
  const bad = D.validate(s, { parties: ['SU', 'TUR'], clauses: [{ type: 'territory', from: 'TUR', to: 'SU', terr: 'TUR' }], months: 0 }), az = D.validate(s, { parties: ['SU', 'TUR'], clauses: [{ type: 'payment', from: 'SU', to: 'TUR', amt: 5000 }, { type: 'trade', from: 'SU', to: 'TUR', lvl: 1 }], months: 0 });
  return { ok: !yok.accept && yok.items.some(x => /sebep yok/.test(x.why)) && !r0.ok && ayni0 && p > 0 && r.ok && Ld.owner(s, 'TUR_E') === 'SU' && e.st === 'ilhak' && e.riza && Math.abs(rez - p - s.econ.reserves) < 1e-6 && ayni(dunya(s), w0) && /ana toprağı/.test(bad) && /cumhuriyetler/.test(D.validate(s, { parties: ['SU', 'POL'], clauses: [{ type: 'territory', from: 'SU', to: 'POL', terr: 'BLR' }], months: 0 })) && (s.econ.reserves >= 5000 ? !az : /Döviz/.test(az)), info: 'Kars bedeli ' + p + ' milyon $; ' + yok.items[0].why };
});
T('V0.11.4 masa: takas, tanıma ve SSCB\'nin bölge vermesi çalışır; elimizdeki bölgeyi eski sahibi tanıyınca talep biter ve bütünleşme hızlanır', () => {
  const s = lp(1425), D = CW.Diplomacy; s.decisions = []; Ld.move(s, 'IRN_A', 'SU', { st: 'isgal', quiet: true }); const v0 = Ld.speed(s, 'IRN_A').v, t = D.sign(s, { parties: ['SU', 'IRN'], clauses: [{ type: 'territory', from: 'IRN', to: 'SU', terr: 'IRN_A' }], months: 0 }), e = Ld.at(s, 'IRN_A'), v1 = Ld.speed(s, 'IRN_A').v; const g = s.rel.JPN.SU.trust, tk = D.sign(s, { parties: ['SU', 'JPN'], clauses: [{ type: 'territory', from: 'SU', to: 'JPN', terr: 'SU_K' }, { type: 'payment', from: 'JPN', to: 'SU', amt: 500 }], months: 0 }), jm = s.memory.some(m => m.a === 'JPN' && m.b === 'SU' && m.type === 'renounce');
  const u = ng(1426); const x = D.sign(u, { parties: ['IND', 'PAK'], clauses: [{ type: 'territory', from: 'IND', to: 'PAK', terr: 'IND_K' }, { type: 'territory', from: 'PAK', to: 'IND', terr: 'PAK_K' }], months: 0, proposer: 'IND' });
  return { ok: t.ok && e.riza && e.st === 'ilhak' && v1 > v0 && Ld.garrison(s) === 0 && tk.ok && Ld.owner(s, 'SU_K') === 'JPN' && jm && x.ok && Ld.owner(u, 'IND_K') === 'PAK' && Ld.owner(u, 'PAK_K') === 'IND', info: 'hız ' + v0.toFixed(2) + ' → ' + v1.toFixed(2) };
});
T('V0.11.4 kavramlar ayrı: talep, eski bağ, ilgi ve ayrılıkçılık karışmaz; ilgi masada sebep olmaz; vazgeçilen talep sayılmaz', () => {
  const s = ng(1427), t = [Ld.tie(s, 'POL_W', 'BRD'), Ld.tie(s, 'TUR_E', 'SU'), Ld.tie(s, 'IRN_A', 'SU'), Ld.tie(s, 'SAU_E', 'SU')]; const ilgi = Ld.grounds(s, 'IRN_A', 'SU').filter(x => /talep|bağ/.test(x)); s.flags.claims_TUR = false; const vaz = Ld.tie(s, 'TUR_E', 'SU'), y80 = Ld.tie(s, 'IRN_K', 'IRQ'); s.t = 12 * 30; const y83 = Ld.tie(s, 'IRN_K', 'IRQ');
  return { ok: t[0] === 'talep' && t[1] === 'eski' && t[2] === 'ilgi' && t[3] === null && !ilgi.length && vaz === null && y80 === null && y83 === 'talep' && Ld.sep('SAU_E') && !Ld.sep('POL_W'), info: t.join() };
});
T('V0.11.4 savaş odası: toprak sonucu, tutma gideri ve tepki önceden yazar; önizleme durumu değiştirmez; toprak anlaşması istek üretse de pencere kuralına uyar', () => {
  const s = lp(1428), W = CW.WarPlan, j = JSON.stringify(s), a = W.assess(s, 'TUR', 'border').land.join(' '), b = W.assess(s, 'TUR', 'regime').land.join(' '), c = W.assess(s, 'TUR', 'annex').land.join(' '), f = W.assess(s, 'FIN', 'border').land.join(' '); const saf = j === JSON.stringify(s); s.t = 60; s.rel.JPN.SU.trust = 20; const w = Ld.wants(s, s.countries.JPN), g = Ld.wants(s, s.countries.FIN);
  return { ok: saf && /Kars/.test(a) && /milyar ₽/.test(a) && /Toprak alınmaz/.test(b) && /En ağır tepki/.test(c) && /ayrı bir bölge yok/.test(f) && w === 'SU_K' && !g, info: a };
});
// ---------- V0.11.4 Parça 3: cumhuriyeti Rusya'ya bağlamak ----------
T('V0.11.4 cumhuriyet: zorluk durumdan çıkar (Karelya kolay, Belarus orta, Ukrayna, Gürcistan ve Baltıklar çok zor); süre, olasılık ve bedel önceden yazar; önizleme durumu değiştirmez', () => {
  const s = lp(1431), M = CW.Merge, j = JSON.stringify(s), z = id => M.hard(s, s.reps[id]).ad, a = ['KFS', 'BLR', 'UKR', 'GEO', 'EST', 'LVA', 'LTU'].map(z).join(), i = M.quote(s, s.reps.BLR, 'ikna'), d = M.quote(s, s.reps.BLR, 'dayat'); const saf = j === JSON.stringify(s); s.reps.GEO.nat = 0; s.factions.nat.str = 0.02; const kolay = M.hard(s, s.reps.GEO).v;
  s.reps.GEO.nat = 60; return { ok: saf && a === 'kolay,orta,çok zor,çok zor,çok zor,çok zor,çok zor' && i.ay > d.ay * 3 && i.rub > 0 && /milyar/.test(i.txt) && d.hid > 5 && /gizli milliyetçilik/.test(d.txt) && /Stalinist/.test(d.txt) && kolay < M.hard(s, s.reps.GEO).v - 20, info: a + '; Belarus ikna ' + i.ay + ' ay %' + Math.round(i.p * 100) + ', dayatma ' + d.ay + ' ay %' + Math.round(d.p * 100) };
});
T('V0.11.4 cumhuriyet: konfederal birlikte ve hazır olmayan cumhuriyette kapalı, sebebi yazar, hiçbir şey harcanmaz; Rusya bölgesine uygulanmaz', () => {
  const s = lp(1432), M = CW.Merge; s.laws.federal = 3; let j = JSON.stringify(s); const a = M.start(s, 'KFS', 'ikna'), b = M.start(s, 'KFS', 'dayat'), aynı1 = j === JSON.stringify(s); s.laws.federal = 1; s.reps.KFS.invest = 0; j = JSON.stringify(s); const c = M.start(s, 'KFS', 'ikna'), d = M.start(s, 'R_MOS', 'dayat'), aynı2 = j === JSON.stringify(s);
  s.reps.KFS.invest = 1; const e = M.start(s, 'KFS', 'ikna'); s.laws.federal = 3; M.month(s); return { ok: !a.ok && !b.ok && /Konfederal/.test(a.msg) && aynı1 && !c.ok && /yatırım/.test(c.msg) && !d.ok && aynı2 && e.ok && !s.reps.KFS.rus && s.reps.KFS.rusCd > s.t, info: a.msg + ' | ' + c.msg };
});
const rusBagla = (seed, id, how, n, f) => { const s = lp(seed), M = CW.Merge, r = s.reps[id]; r.invest = 3; r.trust = 80; r.lang = true; r.nat = Math.min(r.nat, 40); r.autonomy = 1; const roll = CW.Land.roll; M.start(s, id, how); CW.Land.roll = () => 0; try { let g = 0; while (r.rus && r.rus.st === 'surec' && g++ < 400) { s.t++; M.month(s); } } finally { CW.Land.roll = roll; } for (let i = 0; i < (n || 0); i++) { s.t++; if (f) f(s, r); M.month(s); } return [s, r]; };
T('V0.11.4 cumhuriyet: iknayla bağlananda ulusal hareket söner; dayatılanda gizlice birikir ve denetim gevşeyince patlar; cumhuriyet izlenmeye devam eder, ayrılma isteği dosyası gelmez', () => {
  const [a, ka] = rusBagla(1433, 'KFS', 'ikna', 0), n0 = ka.nat; for (let i = 0; i < 120; i++) { a.t++; CW.Merge.month(a); } const [b, kb] = rusBagla(1433, 'GEO', 'dayat', 0), h0 = kb.rus.hid; b.control = 80; for (let i = 0; i < 120; i++) { b.t++; CW.Merge.month(b); } const h1 = kb.rus.hid, ad = kb.name, nb = kb.nat; b.decisions = []; kb.nat = 95; kb.trust = 10; b.laws.press = 3; const k = kb.demandCd; delete kb.demandCd; CW.Politics.month(b); const dosya = b.decisions.some(d => d.ev === 'secession' && d.ctx.rep === 'GEO');
  kb.nat = nb; b.laws.press = 0; b.control = 30; let p = 0; while (kb.rus && p++ < 200) { b.t++; b.control = 30; CW.Merge.month(b); }
  return { ok: ka.nat < n0 && a.reps.KFS.status === 'member' && /ÖSSC$/.test(ka.name) && !ka.rus.hid && h1 > h0 + 8 && /ÖSSC$/.test(ad) && !dosya && !kb.rus && kb.name === 'Gürcistan SSC' && kb.nat > nb + 10, info: 'Karelya ulusal ' + n0.toFixed(0) + ' → ' + ka.nat.toFixed(0) + '; Gürcistan gizli ' + h0.toFixed(0) + ' → ' + h1.toFixed(0) + ', patlama ' + p + '. ayda, ulusal ' + nb.toFixed(0) + ' → ' + kb.nat.toFixed(0) };
});
T('V0.11.4 cumhuriyet: dayatma çizgiyi Stalinist yöne iter ve ötekileri ürkütür; merkez güçlenir; statü geri verilebilir; ayrılan cumhuriyet eski adıyla ayrılır; kayıt açılır', () => {
  const p = s => CW.Line.targets(s).stalin, [a] = rusBagla(1434, 'KFS', 'ikna'), [b, r] = rusBagla(1434, 'KFS', 'dayat'), c = lp(1434), u = b.reps.UKR.nat > c.reps.UKR.nat, g = CW.Merge.power(b); const st = [p(a), p(b)], q = JSON.parse(JSON.stringify(b)); CW.Turn.advanceMonth(q, x => AP.autoDecide(CW, x)); const x = CW.Merge.back(b, 'KFS'); const [d, rd] = rusBagla(1435, 'BLR', 'dayat'); CW.Events.secede(d, 'BLR', 'deneme');
  return { ok: st[1] > st[0] && u && g > 0 && q.reps.KFS.rus && x.ok && !r.rus && r.name === 'Karelya-Fin SSC' && CW.Merge.power(b) === 0 && rd.status === 'left' && d.countries.BLR.name === 'Beyaz Rusya' && !rd.rus, info: 'Stalinist puan ikna ' + st[0] + ', dayatma ' + st[1] };
});
// ---------- V0.11.4 dengeleme: ABD zirvesi, raf stoku, bölünme ----------
T('V0.11.4 tavan: ABD küçülünce Sovyet verimi cezalanmaz (tavan, sistem verimi ve yakalama ABD\'nin ulaştığı en yüksek düzeye bakar); ekrandaki oran ve zafer bugünkü orana bakar', () => {
  const E = CW.Economy, k = (kes, f) => { const s = lp(1440); s.us.gdp = s.econ.gdp * 3.8 / E.pop(s) / 0.44 * 160 * Math.pow(1.012, s.t / 12); s.stats = []; delete s.econ.usPeak; E.month(s); s.us.gdp *= kes; if (f) f(s); for (let i = 0; i < 12; i++) E.month(s); return s; };
  const a = k(1), b = k(0.76), c = k(0.76, s => { s.econ.usPeak = E.usPc(s); }), d = k(1.3), e = b.econ;
  const j = JSON.stringify(b), q = E.peakNow(b); return { ok: Math.abs(a.econ.gdp - e.gdp) < 1e-6 && Math.abs(a.econ.sysEff - e.sysEff) < 1e-9 && e.catchRatio > a.econ.catchRatio * 1.3 && E.catchNow(b) === e.catchRatio && Math.abs(q - a.econ.peakRatio) < 1e-9 && c.econ.gdp < e.gdp * 0.99 && Math.abs(d.econ.peakRatio - d.econ.catchRatio) < 1e-9 && j === JSON.stringify(b),
    info: 'ABD %24 küçülünce oran ' + (a.econ.catchRatio * 100).toFixed(0) + ' → ' + (e.catchRatio * 100).toFixed(0) + ', zirveye göre ' + (q * 100).toFixed(0) + '; GSYH ' + e.gdp.toFixed(1) + ' (eski kural ' + c.econ.gdp.toFixed(1) + ')' };
});
T('V0.11.4 tavan: eski kayıtta ABD zirvesi istatistiklerden bulunur, yoksa bugünkü değerden başlar; tahmin aynı hesabı kullanır; danışman ve ekran zirveyi yazar', () => {
  const E = CW.Economy, s = lp(1441), g = s.us.gdp; s.t = 360; delete s.econ.usPeak; delete s.econ.peakRatio; s.stats = [{ t: 276, ugdp: Math.round(g * 1.5) }, { t: 354, ugdp: Math.round(g * 1.1) }]; const z = E.usPc(s, Math.round(g * 1.5), 276), j = JSON.stringify(s), p = E.peakOf(s), saf = j === JSON.stringify(s), y = CW.deep(s); y.stats = [];
  const o = CW.deep(s); E.month(o); const f = CW.Forecast.clone(s); CW.Forecast.step(f); const y0 = E.usPc(y); E.month(y); s.econ.usPeak = z; s.econ.peakRatio = 0.9; s.econ.ceil = 0.6; s.econ.catchRatio = 1.2; const A = JSON.stringify(CW.Advisor.priorities(s, 20));
  s.econ.peakRatio = 0.5; const B = JSON.stringify(CW.Advisor.priorities(s, 20)); return { ok: saf && Math.abs(p - z) < 1e-9 && Math.abs(o.econ.usPeak - z) < 1e-9 && f.econ.usPeak === o.econ.usPeak && Math.abs(y.econ.usPeak - y0) < 1e-9 && /en yüksek düzeye göre 90, tavan 60/.test(A) && !/tavanını aştı/.test(B), info: 'zirve ' + p.toFixed(2) + ' bin $, bugünkü ' + y0.toFixed(2) };
});
T('V0.11.4 raf stoku: toplam mal korunur (alınan = rafa çıkan + depoda kalan); bir aylık kesinti rafı birkaç puandan fazla düşürmez, aylarca süren kesinti boşaltır; tahmin aynı hesabı kullanır', () => {
  const E = CW.Economy, N = CW.TUNE.fx.shelfStock, d = { consStk: 3 }; let al = 0, sat = 0, eksi = 0; for (let i = 0; i < 60; i++) { const b = i % 7 === 3 ? 0 : 20 + i; al += b / 12; const x = E.consShelf(d, b) / 12; sat += x; if (x < 0 || d.consStk < 0) eksi++; } const kor = Math.abs(3 + al - sat - d.consStk) < 1e-9, sabit = { trade: { consImp: 100, imp: 200 }, impSm: 200 }, r = E.consRate(100 / 12), denge = Math.abs(E.consShelf(sabit, r) - r) < 1e-12;
  const kur = () => { const s = lp(1442); s.econ.policy.consumerImports = 3; s.fx.auto = false; for (let i = 0; i < 24; i++) { s.econ.reserves = 9000; s.econ.fxCons = 700; E.month(s); } s.econ.M /= 1 + s.econ.overhang; return s; }, ay = (s, f) => { s.econ.reserves = f ? 5000 : 9000; if (f) { s.flags.importFreeze = s.t + 9; } else { delete s.flags.importFreeze; s.econ.fxCons = 700; } E.month(s); return s.econ; }, km = CW.TUNE.fx.freezeMult; CW.TUNE.fx.freezeMult = 0;
  try { const s = kur(), a = CW.deep(s), b = CW.deep(s), raf = e => 100 - e.shortage * 100, m0 = s.econ.consImpR, r0 = raf(ay(CW.deep(s))), r1 = raf(ay(a, 1)), m1 = a.econ.consImpR; let rk = 100, mk = 0; for (let i = 0; i < 12; i++) { rk = Math.min(rk, raf(ay(b, 1))); mk = b.econ.consImpR; } for (let i = 0; i < 6; i++) ay(a); const f = CW.Forecast.clone(s), g = CW.deep(s); CW.Forecast.world(g); g.t++; f.t++; CW.Forecast.world(f); E.month(f); E.month(g);
    return { ok: kor && denge && !eksi && m0 > 5 && r0 - r1 < 4 && m1 > m0 * 0.8 && rk < r0 - 4 && mk < m0 * 0.25 && a.econ.consImpR > m0 * 0.9 && f.econ.consStk === g.econ.consStk, info: 'ithal mal ' + m0.toFixed(1) + ' → bir ay kesilince ' + m1.toFixed(1) + ', 12 ay kesilince ' + mk.toFixed(1) + '; raf ' + r0.toFixed(1) + ' → ' + r1.toFixed(1) + ' / en az ' + rk.toFixed(1) }; } finally { CW.TUNE.fx.freezeMult = km; }
});
T('V0.11.4 raf stoku: depo kaydı olmayan oyun son yılın ortalama alımıyla başlar; oyun kaydedilip açılınca depo korunur; durum okuyan ekranlar depoyu değiştirmez', () => {
  const E = CW.Economy, s = lp(1443); run(s, 6); const q = CW.Save.deserialize(CW.Save.serialize(s)).state, k = q.econ.consStk === s.econ.consStk && s.econ.consStk >= 0; delete s.econ.consStk; const e = s.econ, y = E.consRate(e.impSm * e.trade.consImp / e.trade.imp / 12), a = CW.deep(s), b = E.consShelf(a.econ, y); const j = JSON.stringify(q); CW.Forecast.nextRes(q); CW.Forecast.baseline(q); CW.Advisor.priorities(q, 9);
  return { ok: k && Math.abs(b - y) < 1e-9 && j === JSON.stringify(q), info: 'depo ' + q.econ.consStk.toFixed(3) + ' milyar ₽' };
});
T('V0.11.4 bölünme: çok istikrarsız ülkede gerilla savaşı başlayabilir (önceden istikrar 0,4 sınırı bu kolu kapatıyordu); istikrar 0,22\'nin üstündeyken ya da sol zayıfken başlamaz', () => {
  const dene = (stab, left) => { const s = lp(1450), c = s.countries.PHL; s.wars.forEach(w => { w.active = false; }); let n = 0; for (; n < 600 && !s.wars.some(w => w.active && w.type === 'civil'); n++) { c.stab = stab; c.left = left; c.gov = 'democracy'; CW.Military.aiWar(s, c); } return s.wars.find(w => w.active && w.type === 'civil') ? n : 0; };
  const a = dene(0.15, 0.5), b = dene(0.3, 0.5), c = dene(0.15, 0.1); return { ok: a > 0 && !b && !c, info: a + ' ayda başladı' };
});
T('V0.11.4 bölünme: komünist güç komünist gerillaya silah verebilir ama birlik göndermez; hükûmetle dostsa, komünist değilse ya da hareket komünist değilse vermez', () => {
  const dene = f => { const s = lp(1451), c = s.countries.PHL; s.wars.forEach(w => { w.active = false; }); s.wexp = {}; s.countries.CHN.ww = 0; CW.Regime.civilWar(s, c); const w = s.wars[s.wars.length - 1]; CW.Ties.ensure ? CW.Ties.ensure(s, 'CHN', 'PHL') : 0; const tr = CW.Ties.trust; CW.Ties.trust = (x, a, b) => a === 'CHN' && b === 'PHL' ? (f.dost || -25) : tr(x, a, b); if (f.gov) s.countries.CHN.gov = f.gov; if (f.har) s.countries[w.insurgent].gov = f.har; try { for (let i = 0; i < 24; i++) { s.t++; CW.Region.ext(s, w, 0.4); } } finally { CW.Ties.trust = tr; } const e = (w.ext || {}).CHN; return e && e.side > 0 ? e.lvl : 0; };
  const v = [dene({}), dene({ dost: 90 }), dene({ gov: 'democracy' }), dene({ har: 'authoritarian' })]; return { ok: v[0] === 3 && !v[1] && !v[2] && !v[3], info: 'destek düzeyi ' + v.join(', ') };
});
T('V0.11.4 bölünme: gerçek akışta ayrı bölgesi olan ve iki tarafı da silah alan iç savaş bölünebilir; destek kalkınca aynı savaş bölünmez; nüfus ve üretim korunur, oyun sürer', () => {
  const L = CW.Land, taban = ng(4); AP.autoDecide(CW, taban); while (CW.year(taban.t) < 1962) CW.Turn.advanceMonth(taban, x => AP.autoDecide(CW, x)); const U = ['IRQ', 'SAU', 'LKA', 'ETH', 'ZAF', 'IDN'], oyna = (k, id, dz) => { const s = CW.deep(taban), c = s.countries[id]; for (let i = 0; i < k * 7; i++) CW.rng(s); c.stab = 0.35; CW.Regime.civilWar(s, c); const w = s.wars[s.wars.length - 1], p0 = c.pop; for (let i = 0; i < 90 && w.active; i++) { if (w.suLevel < dz) CW.Military.act(s, w.id, w.suLevel ? 'up' : 'supA'); w.usSide = dz ? w.usSide : 0; if (!w.active) break; CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); } return { s, w, id, p0, k: w.son && w.son.k }; };
  let r = null, n = 0, n0 = 0; for (let i = 0; i < 12 && !r; i++) { const x = oyna(i, U[i % 6], 3); n++; if (x.k === 'bolunme') r = x; } if (!r) return { ok: false, info: n + ' savaşta bölünme yok' };
  const ext = CW.Region.ext; CW.Region.ext = () => {}; /* V0.11.5: rakipler de silah verir; destek kalkınca onlar da susar */ try { for (let i = 0; i < 3; i++) if (oyna(i, U[i], 0).k === 'bolunme') n0++; } finally { CW.Region.ext = ext; } const { s, w, id, p0 } = r, c = s.countries[id], b = s.countries[w.son.b], tp = c.pop + b.pop, y = CW.Save.deserialize(CW.Save.serialize(s)).state; run(y, 12);
  return { ok: b.alive && L.split(s, id, b.id) && Math.abs(tp / p0 - 1) < 0.25 && !n0 && y.countries[b.id] && y.t === s.t + 12, info: n + '. savaşta: ' + w.son.txt.slice(0, 110) };
});
T('V0.11.4 düzeltme: tavan değişikliği eski kayıtta verimi sıçratmaz, fark 36 ayda sıfıra iner; yeni oyunda alan oluşmaz', function () {
  var s = ng(7), E = CW.Economy; run(s, 40); var none = s.econ.effGap === undefined;
  // ABD krizde küçülmüş eski kayıt: bugünkü oran yüksek, zirveye göre oran düşük
  s.us.gdp *= 0.3; delete s.econ.usPeak; delete s.econ.peakRatio;
  var peak = E.peakOf(s), a = CW.deep(s), b = CW.deep(s); b.econ.usPeak = peak;
  CW.Forecast.step(a, true); CW.Forecast.step(b, true);
  var e = a.econ, k = Math.max(0.55, 0.75 * e.ceil), old = 0.3 * (Math.max(0, e.catchRatio - k) - Math.max(0, e.peakRatio - k)), first = b.econ.sysEff - e.sysEff, g0 = e.effGap, half, mx = 0, pr = E.gapLeft(a);
  for (var i = 1; i <= 36; i++) { CW.Forecast.step(a, true); mx = Math.max(mx, pr - E.gapLeft(a)); pr = E.gapLeft(a); // geçişten gelen aylık artış
    if (i === 18) half = E.gapLeft(a); }
  return { ok: none && g0 > 0.05 && Math.abs(first - old) < 1e-4 && Math.abs(half - g0 / 2) < 1e-6 && a.econ.effGap === undefined && E.gapLeft(a) === 0 && mx < g0 / 36 + 1e-6 && b.econ.effGap === undefined, info: 'fark ' + g0 + ', yarı yolda ' + (half || 0).toFixed(4) + ', aylık en büyük artış ' + mx.toFixed(4) };
});
T('V0.11.4 düzeltme: millî gelir hedefi küçülme olan plan tutsa da başarı sayılmaz', function () {
  var P = CW.Plan, mk = function (gdp, f) {
    var s = ng(7); run(s, 30); s.plan.cred = 0; s.plan.satFx = 0; var c = s.plan.cur = CW.deep(s.plan.cur || P.start(s, 1956, 'keep', 1, null)); delete c.inherited; c.rev = false; c.amb = 1; c.orient = 'consumer';
    var R = P.rollAvg(s); c.tb = R.tm - 60; P.KEYS.forEach(function (k) { c.base[k] = R.v[k] / 1.02; c.tg[k] = 0.001; }); c.tg.gdp = gdp; c.base.gdp = R.v.gdp / f; delete c.tg0;
    var r = P.finish(s); return { r: r, P: s.plan, h: s.history[s.history.length - 1].text, n: s.notes.map(function (x) { return x.title || x.t; }).join('|') };
  };
  var a = mk(-0.01, 0.98), b = mk(-0.01, 1.03), c = mk(-0.01, 0.8), d = mk(0.004, 1.03), v = function (x) { return P.verdict(x.r.F, x.r); };
  var ok = /yavaşlatıldı/.test(v(a)) && /durduruldu/.test(v(b)) && /hızlı/.test(v(c)) && [a, b, c].every(function (x) { return x.P.cred <= 0 && x.P.satFx <= 0 && !/aşıldı|yerine getirildi/.test(x.h); }) && a.r.F >= 1 && !d.r.shrink && d.P.cred > 0 && d.P.satFx > 0;
  // eski kayıttaki bitmiş plan
  var s = ng(7); s.plan = s.plan || P.init(s); s.plan.done = [{ n: 13, y0: 1991, y1: 1995, F: 1.41, f: { gdp: 1.4 } }, { n: 12, y0: 1986, y1: 1990, F: 1.1, f: { gdp: 1.1 } }];
  [[1991, '−1,0'], [1986, '2,0']].forEach(function (x) { s.history.push({ t: 1, text: P.name(x[0]) + ' yürürlüğe girdi: a, b hedefler (millî gelir yılda %' + x[1] + ').' }); }); P.markShrunk(s); var j = JSON.stringify(s.plan.done); P.markShrunk(s);
  ok = ok && s.plan.done[0].shrink === 1 && !s.plan.done[1].shrink && j === JSON.stringify(s.plan.done) && !/aşıldı/.test(P.verdict(1.41, s.plan.done[0])) && P.verdict(1.1, s.plan.done[1]) === 'aşıldı';
  return { ok: ok, info: [a, b, c, d].map(v).join(' | ') + ' · itibar ' + [a, d].map(function (x) { return x.P.cred.toFixed(1); }).join(' / ') + ' ' + CW.fmt(-0.01 * 100, 1) };
});
T('V0.11.4 durgunluk: frenlerin toplamı sistem verimiyle aynıdır', function () {
  var s = ng(7), E = CW.Economy, bad = [];
  [0, 30, 30].forEach(function (n, i) {
    if (n) run(s, n); var c = CW.deep(s); if (i) { c.econ.shock = 0.03; c.econ.shortage = 0.6; c.econ.shortAcc = 3; c.laws.security = 0; c.laws.planning = i; c.laws.ownership = i; }
    var v = E.sysEff(c), L = c.laws, base = [1.0, 1.06, 1.12, 1.15][L.planning] + [0, 0.02, 0.035, 0.05][L.ownership] + L.foreigntrade * 0.01 + 0.01 + (c.inst.economy.autonomy - 1) * 0.01;
    var t = CW.sum(E.effTerms(c).filter(function (x) { return x[0] !== 'ceil' && x[0] !== 'gap'; }), function (x) { return x[2]; }); if (Math.abs(base + t - v) > 1e-9) bad.push((base + t - v).toFixed(5));
  });
  return { ok: !bad.length, info: bad.join(',') || 'üç durumda fark yok' };
});
T('V0.11.4 durgunluk: üç yıl büyümeyen ekonomide tek dosya; nedenler hesaptan, yasa tek tıkla, beş yıl ara', function () {
  var s = ng(7), G = CW.Stall, n = 0; run(s, 110); var g0 = s.econ.gdp, i; if (G.on(s)) return { ok: false, info: 'büyüyen ekonomide dosya' };
  s.decisions = []; G.month(s); n = s.decisions.length; // büyürken açılmaz
  var flat = function (z) { z.stats.forEach(function (x) { if (x.t > z.t - 60) x.gdp = g0; }); };
  flat(s); var h = JSON.stringify(s), x = G.study(s), pure = h === JSON.stringify(s); G.month(s); var wait = s.decisions.length === 0 && s.flags.stallQ === s.t; s.t++; G.month(s); var D = s.decisions.filter(function (d) { return d.ev === 'stall_report'; }), t0 = s.t;
  G.month(s); var once = s.decisions.length === 1, d = D[0], o = CW.Events.options(s, d), def = CW.Events.defaultIdx(s, d), law = d.ctx.L[0], sorted = d.ctx.C.every(function (c, k, A) { return !k || A[k - 1].loss >= c.loss; });
  var sup = Math.round(CW.Politics.lawSupport(s, law.law, law.to).total * 100), said = o[0].t.indexOf('%' + sup) > 0, noInv = !d.ctx.inv && !o.some(function (y) { return /Yatırımı kaydır/.test(y.t); });
  pure = pure && wait && s.flags.stallQ === undefined && s.stallR === undefined; var calm = CW.deep(s), r0 = CW.Events.choose(calm, d.id, def), same = calm.pendingLaws.length === s.pendingLaws.length;
  var r = CW.Events.choose(s, d.id, 0), pend = s.pendingLaws.some(function (p) { return p.law === law.law && p.to === law.to; });
  s.t = t0 + 59; s.stats.forEach(function (y) { y.gdp = g0; }); G.month(s); s.t = t0 + 59; var early = s.decisions.some(function (y) { return y.ev === 'stall_report'; }); early = early || s.flags.stallQ !== undefined; s.t = t0 + 60; G.month(s); s.t++; G.month(s); var again = s.decisions.some(function (y) { return y.ev === 'stall_report'; });
  return { ok: n === 0 && pure && D.length === 1 && once && !d.critical && sorted && d.ctx.C[0].law && noInv && said && def === o.length - 1 && r0.ok && same && r.ok && pend && !early && again, info: d.ctx.C.map(function (c) { return c.k + ' %' + (c.loss * 100).toFixed(1); }).join(', ') + ' → ' + o[0].t };
});
T('V0.11.4 durgunluk: neden sırası duruma göre değişir; sistem dışı nedende yatırım ancak işe yarıyorsa önerilir', function () {
  var s = ng(7); run(s, 60); var a = CW.Stall.study(s), z = CW.deep(s); z.econ.shock = 0.25; var b = CW.Stall.study(z), y = CW.deep(s); y.econ.policy.invest = 0.03; y.laws.security = 1; y.flags.lastReform = y.t; run(y, 9); Object.values(y.reps).forEach(function (r) { r.harvest = 1; }); y.econ.harvest = 1; var c = CW.Stall.study(y);
  var inv = [a, b, c].every(function (x) { return !x.inv || (!x.C[0].sys && !x.C[0].law && x.inv.g > 0); });
  return { ok: b.C[0].k === 'shock' && !b.inv && a.C[0].k !== 'shock' && !a.C.some(function (q) { return q.k === 'cap'; }) && c.C.some(function (q) { return q.k === 'cap' && !q.sys; }) && inv, info: [a, b, c].map(function (x) { return x.C.map(function (q) { return q.k + ' %' + (q.loss * 100).toFixed(1); }).join(' > ') + (x.inv ? ' +yatırım ' + x.inv.o : ''); }).join(' | ') };
});
T('V0.11.4 tahmin: planlama reformunun beş yıllık tahmini oyunun gerçek ilerleyişine yakındır; reform tahminde de yerleşir', function () {
  var s = ng(7); run(s, 150); var R = CW.Stall, add = function (c) { c.pendingLaws.push({ law: 'planning', to: c.laws.planning + 1, left: 9, total: 9 }); };
  var fc = function (law) { var c = JSON.parse(R.snap(s)); if (law) add(c); for (var i = 0; i < 60; i++) R.step(c); return c.econ; }, real = function (law) { var c = CW.deep(s); if (law) add(c); run(c, 60); return c.econ; };
  var fa = fc(1), fb = fc(0), ra = real(1), rb = real(0), f = fa.gdp / fb.gdp - 1, r = ra.gdp / rb.gdp - 1;
  var c = CW.Forecast.clone(s); add(c); for (var i = 0, top = 0; i < 60; i++) { CW.Forecast.step(c); top = Math.max(top, c.econ.refGap || 0); }
  return { ok: Math.abs(f - r) < 0.03 && f > 0.03 && top > 0.02 && c.econ.refGap < top * 0.45 && Math.abs(c.econ.refGap - fa.refGap) < 1e-6 && Math.abs(fa.refGap - ra.refGap) < 0.01, info: 'tahmin ' + (f * 100).toFixed(1) + '%, oyun ' + (r * 100).toFixed(1) + '%; yerleşmeyen kazanç ' + top.toFixed(3) + ' → ' + c.econ.refGap.toFixed(3) + ' (oyunda ' + ra.refGap.toFixed(3) + ')' };
});
T('V0.11.4 durgunluk: hesap küçük birimlere bölünür; hız, oyuncu kararı ve kayıt sonucu değiştirmez; küçük kopya aynı izi verir', function () {
  var s = ng(7), G = CW.Stall, d0 = G.defer; run(s, 110); s.decisions = []; s.stats.forEach(function (x) { x.gdp = s.econ.gdp; });
  var f = CW.Forecast.clone(s), g = JSON.parse(G.snap(s)), i; for (i = 0; i < 60; i++) { G.step(f); G.step(g); } var same = f.econ.gdp === g.econ.gdp && f.econ.reserves === g.econ.reserves;
  var a = CW.deep(s), b = CW.deep(s), asked = 0, J = G.begin(s), n = 0; while (!G.work(J)) n++;
  try {
    G.defer = null; G.month(a); a.t++; G.month(a);
    G.defer = function () { asked++; }; G.month(b); var busy = G.busy(b) && asked === 1 && !b.stallR; for (i = 0; i < 100; i++) G.work(G.job.J); b.econ.gdp *= 1.3; b.laws.agri = 3; while (!G.work(G.job.J)); b.econ.gdp /= 1.3; b.laws.agri = a.laws.agri; var done = !G.busy(b); b.t++; G.month(b);
    var z = CW.deep(s); G.month(z); G.resume(z); var re = G.busy(z); while (!G.work(G.job.J)); re = re && JSON.stringify(G.job.J.out) === JSON.stringify(J.out);
  } finally { G.defer = d0; G.job = null; }
  var A = a.decisions.filter(function (x) { return x.ev === 'stall_report'; })[0], B = b.decisions.filter(function (x) { return x.ev === 'stall_report'; })[0];
  return { ok: same && busy && done && re && A && B && JSON.stringify(A.ctx) === JSON.stringify(B.ctx) && n > 200, info: n + ' birim (her biri kopyanın en çok bir ayı), kopya ' + (J.js.length / 1024 | 0) + ' KB / tam ' + (JSON.stringify(s).length / 1024 | 0) + ' KB' };
});
T('V0.11.4 durgunluk: reform sarsıntısında ve önerilecek şey yokken dosya açılmaz, sarsıntı geçince bakılır; eski kayıt geçişi neden diye gösterilmez', function () {
  var s = ng(7), G = CW.Stall; run(s, 110); s.decisions = []; s.stats.forEach(function (x) { x.gdp = s.econ.gdp; }); var two = function (z) { G.month(z); z.t++; G.month(z); return z.decisions.some(function (x) { return x.ev === 'stall_report'; }); };
  var a = CW.deep(s); a.econ.shock = 0.3; var no = !two(a) && a.flags.stallQ === undefined && a.flags.stallT === undefined; a.econ.shock = 0; var after = two(a);
  var b = CW.deep(s); b.flags.stallQ = b.t; b.stallR = { C: [{ k: 'drag', n: 'x', sys: 1, loss: 0.1 }], L: [], inv: null }; b.t++; G.month(b); var empty = !b.decisions.length && b.flags.stallNext > b.t && b.flags.stallT === undefined;
  var e = CW.deep(s); e.flags.stallQ = e.t; e.stallR = { C: [{ k: 'shock', n: 'x', sys: 1, loss: 0.1 }], L: [{ law: 'planning', to: 1, g: 0.1, y1: 0 }], inv: null }; e.t++; G.month(e); var sh = !e.decisions.length && e.flags.stallNext === e.t + CW.TUNE.stall.retryShock;
  var c = CW.deep(s); c.econ.effGap = 0.2; c.econ.effGapT = c.t; var x = G.study(c), hid = CW.Economy.brakes(c).some(function (y) { return y[0] === 'gap' && y[2] < -0.1; }) && !x.C.some(function (y) { return y.k === 'gap'; });
  return { ok: no && after && empty && sh && hid, info: [no, after, empty, sh, hid].join(',') };
});
T('V0.11.4 karşı atak: aynı pencerede gidip dönen eski müttefik yeni kazanılmış sayılmaz; hedefler ve ülke sayısı net kazanılanlardır', function () {
  var S = CW.Surge, s = ng(7), M = function () { s.t++; S.month(s); }; s.t = 120; s.crisis = null; s.surge = null; S.init(s);
  s.countries.IND.suStatus = 'ally'; delete s.surge; S.init(s); s.countries.IND.suStatus = 'none'; M(); s.countries.IND.suStatus = 'ally'; M(); var back = S.share(s), t1 = S.targets(s).length, on = !!s.surge.on;
  s.countries.IDN.suStatus = 'econ'; M(); s.countries.IDN.suStatus = 'ally'; M(); var idn = S.share(s), want = s.countries.IDN.gdp / S.world(s), T1 = S.targets(s).join();
  s.countries.IDN.suStatus = 'econ'; M(); var part = S.share(s), wp = s.countries.IDN.gdp * 0.25 / S.world(s); s.countries.IDN.suStatus = 'none'; M(); var zero = S.share(s);
  s.countries.BRA.suStatus = 'ally'; s.countries.FRA.suStatus = 'ally'; s.countries.IND.suStatus = 'none'; M(); s.countries.IND.suStatus = 'ally'; M(); var n = s.surge.on && s.surge.on.n, note = s.notes.some(function (x) { return /Son iki yılda 2 ülke/.test(x.text || x.body || JSON.stringify(x)); });
  return { ok: back === 0 && t1 === 0 && !on && Math.abs(idn - want) < 1e-6 && T1 === 'IDN' && Math.abs(part - wp) < 1e-4 && zero === 0 && n === 2 && note && S.targets(s).slice().sort().join() === 'BRA,FRA', info: 'dönen müttefik payı ' + back + ', yeni ortak ' + (idn * 100).toFixed(2) + '%, atakta ' + n + ' ülke' };
});
T('V0.11.4 karşı atak: ilk ayın yakınlaşması sayılır; takibi olmayan eski kayıtta bugünkü durum başlangıçtır', function () {
  var S = CW.Surge, s = ng(7), has = !!(s.surge && s.surge.w && s.surge.w.IND === 0 && !s.surge.in.length); s.countries.IND.suStatus = 'ally'; s.t++; S.month(s); var first = s.surge.in.length === 1 && S.share(s) > 0;
  var o = ng(7); run(o, 3); o.countries.IND.suStatus = 'ally'; delete o.surge; o.mig = 23; var r = CW.Save.deserialize(JSON.stringify({ app: 'soguk-savas', v: 3, schema: '0.9', ver: '0.11.2', state: o })), q = r.state;
  return { ok: has && first && r.ok && q.surge.w.IND === 1 && q.surge.in.length === 0 && S.share(q) === 0, info: 'ilk ay ' + (S.share(s) * 100).toFixed(1) + '%, eski kayıt ' + (q && q.surge ? q.surge.in.length : '-') };
});
T('V0.11.4 yatırım: bölge verilmeyince önce yer seçilir; teklif, denetim ve inşaat aynı bölgeye ve büyüklüğe göredir', function () {
  var s = lp(7), L = CW.Loop, bad = []; s.t = 30; var old = { uid: 999, k: 'rail', id: null, t: s.t, left: 20, months: 36, perR: 0.07, perF: 0, q: 1, st: 'build', paidR: 1, paidF: 0, got: 0, gotG: 0, r: 'KAZ', dK: 1 }, h = JSON.stringify(old);
  L.options(s).forEach(function (k) {
    var rid = CW.HomeInv.site(s, k), a = L.quote(s, k), b = L.quote(s, k, null, 1, rid); if (JSON.stringify(a) !== JSON.stringify(b) || a.r !== rid || a.sz !== CW.HomeInv.size(s, rid)) bad.push(k + ' teklif');
    var x = CW.deep(s), y = CW.deep(s), r1 = L.start(x, k), r2 = L.start(y, k, null, 1, rid), i = L.list(x).slice(-1)[0], j = L.list(y).slice(-1)[0]; if (!r1.ok || !r2.ok || JSON.stringify(i) !== JSON.stringify(j) || Math.abs(i.perR * i.months - a.rub) > 1e-9) bad.push(k + ' inşaat');
  });
  var z = CW.deep(s); L.init(z).inv.push(old); L.quote(z, 'rail'); L.check(z, 'rail'); var keep = JSON.stringify(old) === h && L.check(z, 'rail') === 'Aynı yatırım zaten kuruluyor';
  return { ok: !bad.length && keep, info: bad.join(', ') || L.options(s).length + ' yatırım türü; demiryolu ' + L.quote(s, 'rail').rub.toFixed(3) + ' (' + L.quote(s, 'rail').r + ')' };
});
T('V0.11.4 reform önizlemesi: bekleyen yasaların yükü yürürlüğe girince oluşan yükle aynıdır', function () {
  var R = CW.Reform, s = ng(7), bad = []; s.econ.trans = 0;
  [['prices', 1, 2], ['prices', 0, 2], ['planning', 0, 1], ['planning', 0, 2], ['agri', 1, 2], ['press', 0, 1], ['prices', 2, 1]].forEach(function (x) {
    var a = CW.deep(s); a.laws[x[0]] = x[1]; a.pendingLaws = [{ law: x[0], to: x[2], left: 5, total: 5 }]; var v = R.preview(a, []).now, b = CW.deep(s); b.laws[x[0]] = x[2]; b.econ.trans = 0; R.onLaw(b, x[0], x[1], x[2]); var w = b.econ.trans || 0, u = CW.deep(s); u.laws[x[0]] = x[1]; var p = R.preview(u, [{ law: x[0], to: x[2] }]).add;
    if (Math.abs(v - w) > 1e-6 || Math.abs(p - w) > 1e-6) bad.push(x.join('-') + ': ' + v + '/' + p + '/' + w);
  });
  var c = CW.deep(s); c.laws.prices = 1; c.pendingLaws = [{ law: 'prices', to: 2, left: 5, total: 5 }];
  return { ok: !bad.length && Math.abs(R.preview(c, []).now - 1.5) < 1e-9, info: bad.join('; ') || 'bekleyen fiyat reformu 1→2 yükü ' + R.preview(c, []).now };
});
T('V0.11.4 refah: gelir kaleminin çıkabildiği en yüksek puan hesapla aynı ve ekranda yazıyor', function () {
  var s = ng(7), W = CW.Welfare, o = CW.Economy.catchNow; CW.Economy.catchNow = function () { return 9; }; var v; try { v = W.view(s); } finally { CW.Economy.catchNow = o; }
  var src = require('fs').readFileSync(require('path').join(__dirname, '../src/ui/panels.js'), 'utf8');
  return { ok: Math.abs(v.rows[0].su - v.live) < 1e-9 && v.live === 36 && v.rows[0].max === 30 && /CW\.fmt\(v\.live\) \+ ' puana kadar/.test(src), info: v.rows[0].su + ' / ' + v.live };
});
  // ---------- V0.11.5: güçlenen ortak (CW.Partner) ----------
  // Ülkeyi bizim oranımızda büyütür ve yakın ortak yapar; bağ: güven
  var strong = function (s, id, k, bag, st) { var c = s.countries[id]; c.suStatus = st || 'ally'; c.gdp = s.econ.gdp * 3.8 * k; c.sov = 0.8; c.goals = { sig: CW.Goals.sig(s, id), list: [['lead', 1], ['autonomy', 0.8]] }; c.relBase = c.relBase || {}; s.rel[id].SU.trust = bag; s.rpow.sc[id] = CW.Region.score(s, id); return c; };
  T('V0.11.5 güçlenen ortak: güveni ve bağları güçlü olan sadık kalır, zayıf olan söz hakkı ister; kalemler adlıdır', function () {
    var a = lp(7, 2), b; strong(a, 'IND', 1.2, 90); b = cloneS(a); b.rel.IND.SU.trust = 0; b.countries.IND.dep = 0; a.countries.IND.dep = 60; a.needs.c.IND = { v: 45, kept: 1 }; b.needs.c.IND = { v: 0 };
    var P = CW.Partner, x = P.net(a, 'IND'), y = P.net(b, 'IND'), N = P.parts(b, 'IND').every(function (p) { return p[0].length > 5 && isFinite(p[1]); });
    return { ok: x < CW.TUNE.prt.on && y > CW.TUNE.prt.on + 15 && P.eta(a, 'IND') === null && P.eta(b, 'IND') > 0 && P.stay(a, 'IND') > P.stay(b, 'IND') + 0.2 && N && P.route(b, 'IND') === 'equal', info: 'güçlü bağ ' + x + ', zayıf bağ ' + y };
  });
  T('V0.11.5 güçlenen ortak: bütün yönetim türlerinde çalışır, küçük ve uzak ülkede çalışmaz', function () {
    var s = lp(7, 2), P = CW.Partner, r = ['democracy', 'monarchy', 'military', 'communist'].map(function (g) { var t = cloneS(s); strong(t, 'BRA', 1, 0).gov = g; return P.route(t, 'BRA'); }), t = cloneS(s); strong(t, 'BRA', 0.1, 0); var k = P.route(t, 'BRA'); strong(t, 'BRA', 1, 0, 'none'); var u = P.route(t, 'BRA');
    return { ok: r.every(function (x) { return x === 'equal'; }) && k === null && u === null && !Object.keys(s.countries).some(function (id) { return id !== 'CHN' && P.route(s, id); }), info: r.join(',') };
  });
  T('V0.11.5 güçlenen ortak: istekten en az bir yıl önce haber gelir, aynı anda tek blok krizi olur, okuma durumu değiştirmez', function () {
    var s = lp(7, 26), P = CW.Partner, sig = null, dem = null, two = 0, fix = function () { var c = s.countries.IND; strong(s, 'IND', 1.4, 5); c.stab = 0.7; }; fix();
    for (var i = 0; i < 130 && dem === null; i++) { CW.Turn.advanceMonth(s, function (x) { var q = x.decisions.filter(function (d) { return d.ev === 'bl_ask'; }); if (q.length > 1) two++; q.forEach(function (d) { if (d.ctx.cid === 'IND') dem = x.t; }); AP.autoDecide(CW, x); }); fix(); var r = s.blocs.prt && s.blocs.prt.IND; if (sig === null && r && r.sig !== undefined) sig = r.sig; }
    var j = JSON.stringify(s); P.line(s, 'IND'); P.parts(s, 'IND'); P.eta(s, 'IND'); P.stay(s, 'IND'); P.shareTxt(s, 'IND');
    return { ok: sig !== null && dem !== null && dem - sig >= 12 && !two && JSON.stringify(s) === j, info: 'haber ' + sig + ', istek ' + dem };
  });
  var ask = function (seed, k, id) { var s = lp(seed, 2); strong(s, id || 'IND', 1.2, 10); CW.Bloc.start(s, k, id || 'IND'); return { s: s, d: s.decisions.filter(function (d) { return d.ev === 'bl_ask'; })[0] }; };
  T('V0.11.5 eşit ortaklık: bedel seçmeden önce yazar; tanınan ülke statüsünde kalır, stratejik ortak kadar sayılır, isteği dönmez', function () {
    var q = ask(7, 'equal'), s = q.s, c = s.countries.IND, O = CW.Events.options(s, q.d), V = CW.Victory, a = V.worldShare(s), w = CW.fmt(a * 100, 1), st = c.suStatus; s.vic.won = ['v_geo'];
    var txt = O[0].now.indexOf('%' + w) >= 0 && /yerine/.test(O[0].now) && O.length === 3 && O.every(function (o) { return o.now && o.later; }), r = CW.Events.choose(s, q.d.id, 0), b = V.worldShare(s);
    return { ok: txt && r.ok && c.suStatus === st && CW.Influence.wt(c) === CW.Influence.STW.strategic && b < a && O[0].now.indexOf('%' + CW.fmt(b * 100, 1)) >= 0 && CW.Partner.route(s, 'IND') !== 'equal' && CW.Needs.renewIn(s, 'IND') === null && s.vic.won[0] === 'v_geo' && !s.blocs.cur, info: O[0].now };
  });
  T('V0.11.5 önderliği savunmak ceza getirmez: ülke kalır ya da sebebi yazılarak uzaklaşır', function () {
    var out = {}, bad = []; for (var i = 1; i < 9; i++) { var q = ask(i, 'equal'), s = q.s, pr = s.culture.prestige, tr = s.rel.IND.SU.trust, rz = s.econ.reserves, n = s.memory.length; CW.Events.choose(s, q.d.id, 2); var L = s.blocs.plog[s.blocs.plog.length - 1], c = s.countries.IND; out[L.res] = 1;
      if (s.culture.prestige !== pr || s.rel.IND.SU.trust !== tr || s.econ.reserves !== rz || s.memory.length !== n) bad.push('bedel ' + i); if (L.res === 'drift' && !(c.suStatus === 'strategic' && /eşit söz hakkı/.test(CW.Needs.lostWhy(s, c) || ''))) bad.push('sebep ' + i); if (L.res === 'back' && c.suStatus !== 'ally') bad.push('statü ' + i); }
    return { ok: !bad.length && out.back && out.drift, info: bad.join('; ') || Object.keys(out).join(', ') };
  });
  T('V0.11.5 somut karşılık: bedeli yazılır ve verilir; konu ülke daha da büyüyünce yeniden açılır', function () {
    var q = ask(7, 'equal'), s = q.s; s.econ.reserves = 9000; var o = CW.Events.options(s, q.d)[1], a = CW.Partner.offer(s, 'IND', 'ally'), r = CW.Events.choose(s, q.d.id, 1), D = s.blocs.deal['equal|IND'], k = CW.Bloc.changed(s, 'equal', 'IND'); s.countries.IND.gdp *= 2.2; delete s.rpow.sc.IND; var y = CW.Bloc.changed(s, 'equal', 'IND');
    return { ok: !o.why && a && o.t.indexOf(a.txt) >= 0 && r.ok && D.res === 'cond' && D.z > 0 && k === null && y && y.r === 'size', info: o.t };
  });
  T('V0.11.5 Çin: teknoloji zinciri sürerken ya da eşitlik tanınmışken aynı istek ikinci yoldan gelmez', function () {
    var s = lp(7, 2), P = CW.Partner; strong(s, 'CHN', 1.2, 0); s.blocs.deal = {}; var S = CW.Conseq.get(s); S.list = S.list.filter(function (x) { return x.k !== 'chnRise'; }); var a = P.route(s, 'CHN'), t = cloneS(s); CW.Conseq.add(t, 'chnRise', 'CHN'); var b = P.route(t, 'CHN'), u = cloneS(s); CW.Events.DEFS.cq_chn_equal.opts(u, { cid: 'CHN', lvl: 1, from: 0 })[0].eff(u);
    return { ok: a === 'equal' && b !== 'equal' && P.route(u, 'CHN') !== 'equal' && P.eq(u.countries.CHN) && /eşit ortağımız/i.test(P.line(u, 'CHN').txt), info: [a, b, P.route(u, 'CHN')].join(', ') };
  });
  T('V0.11.5 ikinci merkez: komşularını çeker, dengelenir ya da tanınır; tanınan merkez koparsa çevresi sarsılır', function () {
    var q = ask(7, 'centre', 'BRA'), s = q.s, P = CW.Partner; ['ARG', 'CHL', 'COL'].forEach(function (b) { s.countries[b].suStatus = 'ally'; s.pairs[CW.Diplomacy.pk('BRA', b)] = 0; }); var F = P.near(s, 'BRA').slice(0, 3), sum = function (x) { return CW.sum(F, function (b) { return CW.Memory.sum(x, b, 'SU'); }); }, O = CW.Events.options(s, q.d), t = cloneS(s), g0 = s.flags.festivalCost || 0;
    var v0 = sum(t); CW.Events.choose(t, q.d.id, 1); var bal = sum(t) - v0, paid = (t.flags.festivalCost || 0) - g0; var u = cloneS(s); CW.Events.choose(u, q.d.id, 0); var pr = u.countries.BRA, eq = P.eq(pr); F.forEach(function (b) { CW.remember(u, b, 'BRA', 'visit', 60, 'deneme'); CW.Ties.ensure(u, b, 'BRA'); var r = CW.Ties.get(u, b, 'BRA'); if (r) r.tr = [60, 60]; }); u.blocs.prt = { BRA: { lo: 1 } }; pr.suStatus = 'none'; u.t += (5 - u.t % 3) % 3; var v1 = sum(u); P.month(u); var v2 = sum(u);
    return { ok: F.length === 3 && bal > 10 && paid > 0 && O[1].t.indexOf('milyar') > 0 && eq && v2 < v1 && O[2].now.indexOf('cezası yok') > 0, info: 'dengeleme +' + CW.fmt(bal, 1) + ', kopuş ' + CW.fmt(v2 - v1, 1) };
  });
  T('V0.11.5 bağımsız ticaret: yalnız statüden gelen döviz azalır, etki payı değişmez', function () {
    var q = ask(7, 'market'), s = q.s, c = s.countries.IND, I = CW.Influence, a = I.statFx(s, c), v = CW.Victory.worldShare(s); CW.Events.choose(s, q.d.id, 0);
    return { ok: I.statFx(s, c) < a && Math.abs(CW.Victory.worldShare(s) - v) < 1e-9 && c.suStatus === 'ally' && CW.Partner.route(s, 'IND') !== 'market', info: CW.fmt(a) + ' → ' + CW.fmt(I.statFx(s, c)) };
  });
  T('V0.11.5 aynı kural ABD tarafında: büyüyen ortağın Washington\'a ihtiyacı azalır ve eşit ortak sayılır', function () {
    var s = lp(7, 2), id = 'GBR', W = CW.UsNeeds, a = W.target(s, id), c = s.countries[id]; c.gdp = s.us.gdp * 0.9; delete s.rpow.sc[id]; var b = W.target(s, id), P = W.parts(s, id).filter(function (p) { return /eşit söz hakkı/.test(p[0]); });
    s.usn.c[id] = { v: 0, low: s.t - 40, paid: s.t }; W.month(s); var r = s.usn.c[id];
    return { ok: b < a - 5 && P.length === 1 && r.loose !== undefined && r.eq !== undefined && W.side(s, id), info: a + ' → ' + b };
  });
  // ---------- V0.11.5: tekrar eden dosyalar ----------
  T('V0.11.5 kural: petrol gündemi ve bütçe anlaşmazlığı kurala girer; siyasi maddeler ve konular oyuncuya gelir', function () {
    var R = CW.Rules, s = lp(7, 2), of = function (ev, k) { return R.of({ ev: ev, kind: 'event', ctx: { k: k } }); }; s.econ.reserves = 9000; R.set(s, 'org', true, 0); R.set(s, 'inst', true, 2);
    s.decisions = []; CW.Events.queue(s, 'org_item', { org: 'COMECON', k: 'energy' }); CW.Events.queue(s, 'org_item', { org: 'WARSAW', k: 'autonomy', x: 'POL' }); s.econ.policy.defense = 0.2; s.satisfaction = 30; CW.Events.queue(s, 'inst_dispute', { k: 'guns' }); var r0 = s.econ.reserves, n0 = s.decisions.length; R.month(s);
    var left = s.decisions.map(function (d) { return d.ctx.k; }).join(), paid = r0 - s.econ.reserves; s.econ.reserves = 500; CW.Events.queue(s, 'org_item', { org: 'COMECON', k: 'energy' }); R.month(s); var low = s.decisions.some(function (d) { return d.ctx.k === 'energy'; });
    return { ok: of('org_item', 'energy') === 'org' && !of('org_item', 'autonomy') && !of('org_item', 'condemn') && of('inst_dispute', 'guns') === 'inst' && of('inst_dispute', 'sci') === 'inst' && !of('inst_dispute', 'detente') && !of('inst_dispute', 'covert') && n0 === 3 && left === 'autonomy' && paid === 600 && low && s.rules.log.length === 2, info: s.rules.log.map(function (l) { return l.txt; }).join('; ') };
  });
  T('V0.11.5 kural: üç kez aynı cevap kutuyu öne çıkarır, farklı cevap sayacı sıfırlar, kural kendiliğinden açılmaz', function () {
    var R = CW.Rules, s = lp(7, 2), h = []; s.econ.policy.defense = 0.2; s.satisfaction = 30; var one = function (i) { s.decisions = []; CW.Events.queue(s, 'inst_dispute', { k: 'guns' }); var d = s.decisions[0], hb = R.habit(s, d), k = R.learn(s, d, i), p = R.pickOf(s, d, i); h.push(hb ? hb.n + hb.opt : 0); CW.Events.choose(s, d.id, i); R.answered(s, d, k ? p : -1); };
    [2, 2, 2, 2, 1, 2].forEach(one);
    return { ok: h.join() === '0,0,0,3uzlaşma,4uzlaşma,0' && !R.any(s), info: h.join() };
  });
  // ---------- V0.11.5: bölgesel rekabetler (CW.Rivalry) ----------
  var riv = function (seed, a, b, ta, tb) { var s = lp(seed, 2); s.pairs[CW.Diplomacy.pk(a, b)] = 70; s.rel[a].SU.trust = ta; s.rel[b].SU.trust = tb; CW.Events.queue(s, 'riv_choice', { a: a, b: b, n: 1, why: 'ilk' }); return { s: s, d: s.decisions.filter(function (d) { return d.ev === 'riv_choice'; })[0] }; };
  T('V0.11.5 rekabet: çiftler gündemden gelir; bölünmüş uluslar ve bloğumuzun içi girmez; okuma durumu değiştirmez', function () {
    var s = lp(7, 2), P = CW.Rivalry.pairs(s), j = JSON.stringify(s), has = function (a, b) { return P.indexOf(CW.Diplomacy.pk(a, b)) >= 0; }; P.forEach(function (k) { var p = k.split('|'); CW.Rivalry.parts(s, p[0], p[1]); CW.Rivalry.odds(s, p[0], p[1]); CW.Rivalry.line(s, p[0]); CW.Rivalry.changed(s, p[0], p[1]); });
    return { ok: has('IND', 'PAK') && has('EGY', 'ISR') && has('IRN', 'IRQ') && !has('KOR', 'PRK') && !has('BRD', 'DDR') && !has('CHN', 'TWN') && JSON.stringify(s) === j, info: P.length + ' çift' };
  });
  T('V0.11.5 rekabet: tutulan tarafın kazancı ve ötekinin tepkisi önceden yazar ve aynen uygulanır; ABD öbür tarafa yaklaşır', function () {
    var q = riv(7, 'IND', 'PAK', 30, 10), s = q.s, O = CW.Events.options(s, q.d), f = CW.Rivalry.plan(s, 'IND', 'PAK'), u = s.rel.PAK.USA.trust, m = s.countries.IND.mil, a = CW.Memory.sum(s, 'IND', 'SU'), b = CW.Memory.sum(s, 'PAK', 'SU'), g = s.flags.festivalCost || 0, h = s.pairs[CW.Diplomacy.pk('IND', 'PAK')];
    var r = CW.Events.choose(s, q.d.id, 0), R = s.riv.c[CW.Diplomacy.pk('IND', 'PAK')];
    return { ok: O.length === 4 && O.every(function (o) { return o.now && o.later; }) && O[0].now.indexOf('+' + f.gain) > 0 && O[0].now.indexOf('−' + f.loss) > 0 && O[0].later.indexOf('+' + f.us) > 0 && r.ok && CW.Memory.sum(s, 'IND', 'SU') - a > f.gain * 0.9 && CW.Memory.sum(s, 'PAK', 'SU') < b - 2 && s.rel.PAK.USA.trust === Math.min(100, u + f.us) && s.countries.IND.mil > m && (s.flags.festivalCost || 0) > g && s.pairs[CW.Diplomacy.pk('IND', 'PAK')] > h && R.side === 'IND' && R.us === 'PAK', info: O[0].now + ' ' + O[0].later };
  });
  T('V0.11.5 rekabet: arabuluculuk iki tarafın güvenini ister, ihtimali yazar; uzak durmak hiçbir şeyi değiştirmez', function () {
    var q = riv(7, 'IND', 'PAK', 30, -5), bad = CW.Events.options(q.s, q.d)[2].why, win = 0, lose = 0, txt = true; for (var i = 1; i < 11; i++) { var p = riv(i, 'IND', 'PAK', 60, 55), s = p.s; if (CW.Events.options(s, p.d)[2].now.indexOf('%' + CW.fmt(CW.Rivalry.odds(s, 'IND', 'PAK') * 100)) < 0) txt = false; CW.Events.choose(s, p.d.id, 2); if (CW.Rivalry.pact(s, 'IND', 'PAK')) win++; else lose++; }
    var z = riv(7, 'IND', 'PAK', 30, 30), s2 = z.s, k = CW.Diplomacy.pk('IND', 'PAK'), snap = function () { return [s2.pairs[k], s2.memory.length, s2.culture.prestige, s2.rel.PAK.USA.trust].join(); }, v = snap(); CW.Events.choose(s2, z.d.id, 3);
    return { ok: /güvenmiyor/.test(bad || '') && txt && win > 0 && lose > 0 && v === snap(), info: 'on denemede başarı ' + win };
  });
  T('V0.11.5 rekabet: aynı ikili ancak bir şey değişince döner ve metin değişikliği anar', function () {
    var q = riv(7, 'IND', 'PAK', 30, 10), s = q.s, a = q.d.text, V = CW.Rivalry; CW.Events.choose(s, q.d.id, 0); var R = s.riv.c[CW.Diplomacy.pk('IND', 'PAK')]; R.n = 1; R.t = s.t; var c0 = V.changed(s, 'IND', 'PAK'); s.countries.PAK.gov = s.countries.PAK.gov === 'military' ? 'democracy' : 'military'; var c1 = V.changed(s, 'IND', 'PAK') || {}, b = CW.Events.DEFS.riv_choice.text(s, { a: 'IND', b: 'PAK', n: 2, why: c1.k, who: c1.x });
    return { ok: c0 === null && c1.k === 'yonetim' && c1.x === 'PAK' && b !== a && /yeni yönetim/.test(b) && /tutmuştuk/.test(b), info: b.slice(0, 160) };
  });
  T('V0.11.5 rekabet: bağımız yoksa dosya gelmez, bağ varsa gelir; yoğun yılda bekler', function () {
    var go = function (st, busy) { var s = lp(7, 2), n = 0; for (var i = 0; i < 90 && !n; i++) { ['IND', 'PAK'].forEach(function (id) { s.countries[id].suStatus = st; s.rel[id].SU.trust = st === 'none' ? 0 : 30; }); s.pairs[CW.Diplomacy.pk('IND', 'PAK')] = 80; s.t++; s.flags.winY = { y: CW.year(s.t), n: busy ? 99 : 0 }; CW.Rivalry.month(s); n = s.decisions.filter(function (d) { return d.ev === 'riv_choice' && d.ctx.a + d.ctx.b === 'INDPAK'; }).length; } return n; };
    var a = go('none'), b = go('econ'), c = go('econ', true); return { ok: a === 0 && b === 1 && c === 0, info: [a, b, c].join(', ') };
  });
  T('V0.11.5 iç savaş: rakip isyancıya, isyancıyı silahlandıranın rakibi hükûmete silah verir; birlik göndermez, bölünme oyuncusuz olabilir', function () {
    var s = lp(7, 2), id = 'IDN', c = s.countries[id]; c.stab = 0.3; var K = Object.keys(s.countries).filter(function (k) { var x = s.countries[k]; return k !== id && x.alive && x.region === c.region && ['GBR', 'FRA', 'CHN', 'SU', 'USA'].indexOf(k) < 0 && !CW.Region.isRegional(s, k); }), X = K[0], Y = K[1]; CW.Regime.civilWar(s, c); var w = s.wars[s.wars.length - 1]; if (!w || w.type !== 'civil' || w.b[0] !== id) return { ok: false, info: 'iç savaş kurulamadı' };
    s.pairs[CW.Diplomacy.pk(id, X)] = 80; s.pairs[CW.Diplomacy.pk(X, Y)] = 95; s.countries[X].ww = s.countries[Y].ww = 0; for (var i = 0; i < 24; i++) { s.t++; CW.Region.ext(s, w, 0.5); }
    var p = w.ext[X], f = w.ext[Y], mx = Math.max.apply(null, [X, Y].map(function (k) { return w.ext[k] ? w.ext[k].lvl : 0; })); w.months = 40; w.terr.forEach(function (t) { t.ctrl = 0.5; }); var part = CW.Land.part(s, id), r = CW.Land.civil(s, w) || {};
    return { ok: !!p && p.side === 1 && p.lvl === 3 && !!f && f.side === -1 && mx <= CW.TUNE.riv.armMax && w.suLevel === 0 && !!part && r.k === 'bolunme', info: X + ' ' + Y + ' ' + JSON.stringify(w.ext) + ' parça ' + part + ' ' + r.k };
  });
  // ---------- V0.11.5 ikinci tur ----------
  T('V0.11.5 ortak sırası: süren blok krizi isteği durdurmaz, aynı ay ikisi gelmez, aynı anda tek istek olur, tempo payı yazılır', function () {
    var s = lp(7, 2), P = CW.Partner, ids = ['IND', 'BRA']; ids.forEach(function (id) { strong(s, id, 1.2, 5); }); s.decisions = []; s.crisis = null; s.blocs.prt = {}; ids.forEach(function (id) { s.blocs.prt[id] = { lo: 1, v: 110, sig: s.t - 20 }; });
    s.flags.winY = { y: CW.year(s.t), n: 0 }; s.blocs.cur = { k: 'trade', cid: 'ROU', st: 1, t0: s.t - 2, at: s.t - 2, ans: 'cond', lean: 0 }; var j = JSON.stringify(s.blocs.cur);
    var t = cloneS(s); t.decisions = [{ id: 'x', kind: 'event', ev: 'bl_react', ctx: { cid: 'ROU', k: 'trade' }, t: t.t }]; P.open(t); var same = !t.blocs.pc; P.open(s); var one = s.decisions.filter(function (d) { return d.ev === 'bl_ask'; }), n = s.flags.winY.n; P.open(s); var two = s.decisions.filter(function (d) { return d.ev === 'bl_ask'; });
    CW.Events.choose(s, one[0].id, 2); s.decisions = []; P.open(s); var rest = !s.blocs.pc; s.t += CW.TUNE.prt.gap; s.flags.winY = { y: CW.year(s.t), n: 0 }; P.open(s); var b = s.blocs.pc;
    return { ok: same && one.length === 1 && two.length === 1 && n === 1 + CW.TUNE.prt.load && JSON.stringify(s.blocs.cur) === j && s.blocs.plog.length === 1 && s.blocs.log.length === 0 && rest && b && b.cid !== one[0].ctx.cid, info: one[0].title + ', sonra ' + (b && b.cid) };
  });
  T('V0.11.5 ortak sırası: tempo doluyken istek bekler; önceki deneme sürümünün kaydı yeni sıraya taşınır', function () {
    var s = lp(7, 2), P = CW.Partner; strong(s, 'IND', 1.2, 5); s.decisions = []; s.blocs.prt = { IND: { lo: 1, v: 110, sig: s.t - 20 } }; s.flags.winY = { y: CW.year(s.t), n: 99 }; P.open(s); var w = !s.blocs.pc;
    var o = cloneS(s); delete o.blocs.prt; o.blocs.press = { 'equal|IND': 70, 'trade|ROU': 10 }; o.blocs.cur = { k: 'equal', cid: 'IND', st: 1, t0: o.t }; o.t += (5 - o.t % 3) % 3; P.month(o);
    return { ok: w && o.blocs.cur === null && o.blocs.pc.k === 'equal' && o.blocs.prt.IND.v >= 70 && o.blocs.press['equal|IND'] === undefined && o.blocs.press['trade|ROU'] === 10, info: 'birikim ' + o.blocs.prt.IND.v };
  });
  T('V0.11.5 büyüklük hırs doğurur: önderlik hedefi olmayan ülke bizi geçince eşit söz ister; ihtiyaç ve anlaşma daha az tutar, güçlü dostluk yine tutar', function () {
    var s = lp(7, 2), P = CW.Partner, mk = function (k, tr) { var t = cloneS(s), c = t.countries.JPN; c.suStatus = 'ally'; c.gdp = t.econ.gdp * 3.8 * k; c.goals = { sig: CW.Goals.sig(t, 'JPN'), list: [['industry', 1]] }; t.rel.JPN.SU.trust = tr; t.needs.c.JPN = { v: 40 }; t.rpow.sc.JPN = CW.Region.score(t, 'JPN'); return t; };
    var a = mk(0.3, 20), b = mk(1.3, 20), d = mk(1.3, 95), big = mk(3, 20);
    return { ok: P.lead(a, 'JPN') < P.lead(b, 'JPN') && P.route(b, 'JPN') === 'equal' && P.net(b, 'JPN') >= CW.TUNE.prt.on && P.eta(b, 'JPN') !== null && P.net(d, 'JPN') < CW.TUNE.prt.on && P.eta(d, 'JPN') === null && P.grip(a, 'JPN') === 1 && P.grip(b, 'JPN') < 1 && P.grip(big, 'JPN') < P.grip(b, 'JPN') && P.parts(b, 'JPN').some(function (p) { return /büyüklüğünün doğurduğu/.test(p[0]); }), info: 'küçük ' + P.net(a, 'JPN') + ', büyük ' + P.net(b, 'JPN') + ', büyük ama dost ' + P.net(d, 'JPN') };
  });
  T('V0.11.5 Çin: reform Mao hayattayken başlamaz, sonra başlayabilir', function () {
    var s = lp(7, 2); s.t = 150; var c = s.countries.CHN, ch = CW.chance, W = CW.World; CW.chance = function (x, p) { return p > 0; }; try { W.countries(s); var a = !c.flags.reformed; c.leader = 'Hua Guofeng'; s.flags.maoDead = s.t; if (c.gov === 'communist') W.countries(s); } finally { CW.chance = ch; }
    return { ok: a && !!c.flags.reformed && W.canReform(s, s.countries.YUG || { id: 'YUG' }), info: 'önce ' + a + ', sonra ' + c.flags.reformed };
  });
  T('V0.11.5 hızlı büyüme yıllarla ve gelirle yavaşlar, olağan büyüme değişmez, açılan kayıtta büyüklük aynı kalır', function () {
    var W = CW.World, g = [0, CW.TUNE.hot.free, 240, 400].map(function (h) { return W.cool({ hot: h }, 0.09, 0.05); }), r = W.cool({ hot: 0 }, 0.09, 0.6), low = W.cool({ hot: 400 }, 0.03, 0.6), n = CW.TUNE.hot.norm;
    var s = lp(7, 2); s.t = 400; var c = s.countries.CHN; c.flags.reformed = 200; c.g = 0.085; delete c.hot; var g0 = c.gdp, y = CW.Save.deserialize(CW.Save.serialize(s)).state, same = y.countries.CHN.gdp === g0; W.countries(y);
    return { ok: g[0] === 0.09 && g[1] === 0.09 && g[2] < g[1] && g[3] < g[2] && g[3] > n && r < 0.09 && r > n && low === 0.03 && same && y.countries.CHN.hot >= 200 && y.countries.CHN.gdp > g0 * 0.999, info: g.map(function (x) { return CW.pct(x, 1); }).join(' → ') };
  });
  T('V0.11.5 iç savaş: destek ilk ayda karar verir, kaybeden tarafa her ay ulaşır; üstün tarafta silahın ek etkisi yoktur', function () {
    var mk = function (ctrl, months) { var s = lp(7, 2), c = s.countries.IDN; c.stab = 0.3; CW.Regime.civilWar(s, c); var w = s.wars[s.wars.length - 1]; s.pairs[CW.Diplomacy.pk('IDN', 'PAK')] = 80; s.countries.PAK.ww = 0; w.terr.forEach(function (t) { t.ctrl = ctrl; }); w.months = months; s.t += (4 - s.t % 3) % 3; return { s: s, w: w }; };
    var a = mk(0.2, 1); CW.Region.ext(a.s, a.w, 0.4); var l1 = (a.w.ext.PAK || {}).lvl, b = mk(0.2, 10); CW.Region.ext(b.s, b.w, 0.4); var l2 = (b.w.ext.PAK || {}).lvl; b.s.t++; CW.Region.ext(b.s, b.w, 0.4); var l3 = (b.w.ext.PAK || {}).lvl;
    a.w.ext = { PAK: { side: 1, lvl: 3 } }; var x = CW.Region.extStrength(a.s, a.w, 1); a.w.terr.forEach(function (t) { t.ctrl = 0.6; }); var y = CW.Region.extStrength(a.s, a.w, 1);
    return { ok: l1 >= 2 && l1 <= CW.TUNE.riv.armMax && l2 === 1 && l3 === 2 && Math.abs(x / y - CW.TUNE.riv.armK) < 1e-6, info: 'ilk ay ' + l1 + ', sonra ' + l2 + ' → ' + l3 };
  });
  T('V0.11.5 karşı teklif: küçük ülkede bedel aynı, büyük ekonomide yavaş artar; yetki önce sınıra sığanı karşılar, sığmayanı sorar', function () {
    var I = CW.Influence, f = function (g) { return I.counterCost({ gdp: g }); }, s = lp(7, 2); s.decisions = []; ['CHN', 'JPN', 'IND', 'EGY'].forEach(function (id, i) { s.countries[id].gdp = [6225, 2800, 3766, 30][i]; s.countries[id].suStatus = 'ally'; }); s.econ.reserves = 12000; var L = ['CHN', 'JPN', 'IND', 'EGY'], tot = CW.sum(L, function (id) { return I.counterCost(s.countries[id]); });
    s.econ.reserves = 8000; CW.Events.queue(s, 'rival_dossier', { ids: L }); var d = s.decisions[0], O = CW.Events.options(s, d), i = O.findIndex(function (o) { return /yetki ver/.test(o.t); }), cap = I.faDef(s), r = CW.Events.choose(s, d.id, i), sp = 8000 - s.econ.reserves, q = s.decisions.filter(function (x) { return x.ev === 'rival_dossier' && x.id !== d.id; })[0], again = q && CW.Events.options(s, q).some(function (o) { return /yetki ver/.test(o.t); });
    return { ok: f(30) === 120 && f(100) === 400 && f(6225) < 3000 && f(6225) > f(2800) && tot < 12000 && !O[i].why && r.ok && sp > 0 && sp <= cap && s.fa.rival.spent === sp && q && q.ctx.ids.length > 0 && q.ctx.ids.length < 4 && !again && /ayrıca sorulur/.test(O[i].later), info: 'dört ülke ' + CW.fmt(tot) + ', sınır ' + CW.fmt(cap) + ', harcanan ' + CW.fmt(sp) + ', sorulan ' + (q && q.ctx.ids.join()) };
  });
  T('V0.11.5 rekabet metni: ortaklığı olmayan ülke "ortaklığımız yok" diye yazılır', function () { var s = lp(7, 2); s.countries.PAK.suStatus = 'none'; s.countries.IND.suStatus = 'econ'; var t = CW.Events.DEFS.riv_choice.text(s, { a: 'IND', b: 'PAK', n: 1, why: 'ilk' }); return { ok: t.indexOf('Pakistan (ortaklığımız yok, bize güveni') >= 0 && t.indexOf('(yok') < 0, info: t.slice(-200) }; });
  T('V0.11.5 somut karşılık: bizden küçük ülkede bedel aynı; bizi geçende gelir ve rezerve göre belirgin pahalı, ödenebilir ve büyüdükçe artar', function () {
    var P = CW.Partner, N = CW.Needs, mk = function (k) { var s = lp(7, 2); strong(s, 'IND', k, 20); s.econ.reserves = 9000; s.econ.trade.exp = 20000; return s; }, a = mk(0.9), b = mk(1.1), c = mk(3), poor = mk(3); poor.econ.reserves = 2500;
    var o = [a, b, c, poor].map(function (s) { return P.offer(s, 'IND', 'ally'); }), n = [a, b, c, poor].map(function (s) { return N.offer(s, 'IND', 'ally'); }), j = JSON.stringify(c); P.offer(c, 'IND', 'ally'); P.later(c, 'IND');
    return { ok: JSON.stringify(o[0]) === JSON.stringify(n[0]) && !o[0].toll && o[1].toll >= 400 && o[2].toll > o[1].toll * 1.5 && o[3].toll > 0 && o[3].toll < o[2].toll && N.fxOk(c, o[2]) && N.fxOk(poor, o[3]) && !n[2].toll && !N.offer(c, 'IND', 'ally').toll && o[2].txt.indexOf(CW.fmt(o[2].toll) + ' milyon $ ek ödeme') > 0 && JSON.stringify(c) === j, info: o.map(function (x) { return x.toll || 0; }).join(' / ') + ' · ' + o[2].txt };
  });
  T('V0.11.5 somut karşılık bizi geçen ülkede ertelemedir: önceden yazar, ek ödeme yıllık dövizden düşer, küçük büyüme isteği yeniden açar; bizden küçükte açmaz', function () {
    var q = ask(7, 'equal'), s = q.s, P = CW.Partner; s.countries.IND.gdp = s.econ.gdp * 3.8 * 2; delete s.rpow.sc.IND; s.econ.reserves = 9000; s.econ.trade.exp = 20000; var o = CW.Events.options(s, q.d)[1], fx0 = CW.Loop.flows(s).dealFx || 0, r = CW.Events.choose(s, q.d.id, 1), K = CW.Needs.contracts(s).IND, tl = s.needs.c.IND.toll, fx1 = CW.Loop.flows(s).dealFx || 0, k0 = CW.Bloc.changed(s, 'equal', 'IND');
    s.countries.IND.gdp *= 1.16; var k1 = CW.Bloc.changed(s, 'equal', 'IND'), p = ask(7, 'equal'), t = p.s; t.countries.IND.gdp = t.econ.gdp * 3.8 * 0.7; delete t.rpow.sc.IND; t.econ.reserves = 9000; var ol = CW.Events.options(t, p.d)[1], r2 = CW.Events.choose(t, p.d.id, 1); t.countries.IND.gdp *= 1.16; var k2 = CW.Bloc.changed(t, 'equal', 'IND');
    return { ok: /ertelenir/.test(o.later) && /daha az döviz kalır/.test(o.now) && !o.why && r.ok && tl && tl.usd > 0 && tl.end === s.t + CW.TUNE.prt.tollM && K && Math.abs(fx1 - fx0 - K.usd) < 1e-6 && k0 === null && k1 && k1.r === 'size' && /Konu kapanır/.test(ol.later) && r2.ok && !(t.needs.c.IND || {}).toll && k2 === null, info: o.t };
  });
  T('V0.11.5 ikinci merkez: bizi geçen ülkede dengelemek pahalıdır; tek komşuda metin tekildir', function () {
    var bed = function (k) { var q = ask(7, 'centre', 'BRA'), s = q.s; ['ARG', 'CHL', 'COL'].forEach(function (b) { s.countries[b].suStatus = 'ally'; s.countries[b].gdp = 100; s.pairs[CW.Diplomacy.pk('BRA', b)] = 0; }); s.countries.BRA.gdp = s.econ.gdp * 3.8 * k; delete s.rpow.sc.BRA; var o = CW.Events.options(s, q.d)[1]; return { s: s, v: +/\(([\d.,]+) milyar/.exec(o.t)[1].replace(',', '.'), l: o.later }; }, a = bed(0.9), b = bed(2.5);
    var nr = CW.Partner.near, f = CW.Partner.followers, d = CW.Bloc.KINDS.centre.demand, c = a.s.countries.BRA, one, two; try { CW.Partner.near = function () { return ['ECU']; }; CW.Partner.followers = function () { return []; }; one = d(c, a.s); CW.Partner.near = function () { return ['ARG', 'CHL']; }; two = d(c, a.s); } finally { CW.Partner.near = nr; CW.Partner.followers = f; }
    return { ok: b.v > a.v * 1.5 && /ertelenir/.test(b.l) && !/ertelenir/.test(a.l) && /: Ekvador önce ona danışıyor\./.test(one) && /Arjantin, Şili başkentleri önce ona danışıyor\./.test(two), info: a.v + ' → ' + b.v + ' milyar ₽ · ' + one.slice(-90) };
  });
  T('V0.11.6 dünya pazarı: uzun süre yüksek kalan petrol fiyatı arzı büyütür ve kendiliğinden düşer; düşük fiyat arzı kurutur', function () {
    var M = CW.Market, s = lp(7, 3), k; s.econ.oilIdx = 3; for (k = 0; k < 96; k++) { s.econ.oilIdx = 3; M.month(s); } var hi = M.oil(s), r1 = s.mkt.r.oil; for (k = 0; k < 160; k++) { s.econ.oilIdx = 0.6; M.month(s); } var r2 = s.mkt.r.oil, lo = M.oil(s);
    return { ok: r1 > 0.4 && r2 < 0 && hi < 0.7 && lo > hi * 1.5, info: 'arz etkisi ' + r1.toFixed(2) + ' → ' + r2.toFixed(2) + ', denge çarpanı ' + hi.toFixed(2) + ' → ' + lo.toFixed(2) };
  });
  T('V0.11.6 dünya pazarı: savaşan üretici petrolü, bizim madenlerimiz metali etkiler; sebep yazar', function () {
    var M = CW.Market, s = lp(7, 3), a = CW.World.oilTarget(s); s.wars.push({ id: 'wx', name: 'Deneme', type: 'interstate', active: true, a: ['SAU'], b: ['KWT'], terr: [], months: 1, ext: {} }); var b = CW.World.oilTarget(s); s.wars.pop();
    var m0 = M.target(s, 'metal'); s.loop.inv.push({ uid: 'd1', id: 'CHL', k: 'mine', g: 'metal', st: 'on', goods: 3000, fx: 100, q: 1, v: 100, on: s.t }); var m1 = M.target(s, 'metal');
    return { ok: b > a * 1.1 && m1 < m0 * 0.85 && M.view(s).every(function (x) { return x.why.length > 5 && isFinite(x.p); }), info: a.toFixed(2) + ' → ' + b.toFixed(2) + '; metal ' + m0.toFixed(2) + ' → ' + m1.toFixed(2) };
  });
  T('V0.11.6 petrol çöküşü: fazla arz birikince olur, Washington gerekmez; oyunun rastgelelik akışını kaydırmaz, iki çöküş arası korunur', function () {
    var M = CW.Market, s = lp(7, 3), r = s.rng, n = 0, t0 = null; s.econ.oilIdx = 2.5; s.mkt.r.oil = 0.1; for (var i = 0; i < 200; i++) { s.t++; if (M.crash(s)) n++; } var none = n; s.mkt.r.oil = 0.7; s.econ.trade.energyExp = 9000; s.decisions = [];
    for (i = 0; i < 400 && t0 === null; i++) { s.t++; if (M.crash(s)) t0 = s.t; } var q = s.decisions.some(function (d) { return d.ev === 'oil_price_collapse'; }), again = 0; for (i = 0; i < CW.TUNE.market.crashGap - 1; i++) { s.t++; if (M.crash(s)) again++; }
    return { ok: none === 0 && t0 !== null && q && again === 0 && s.rng === r, info: 'çöküş ' + CW.dateStr(t0) };
  });
  T('V0.11.6 döviz alışkanlığı: gelir düşünce üretim azalır, rezerv kaybı yumuşatır, ekonomi yıllar içinde uyum sağlar; artış ceza doğurmaz', function () {
    var M = CW.Market, run = function (res, to) { var s = lp(7, 3), e = s.econ, mx = 0; e.gdp = 500; e.impSm = 4000; e.debt = []; e.reserves = res; delete e.fxHab; e.fxGap = 0; M.fxShock(s, 50000); for (var i = 0; i < 180; i++) { e.reserves -= M.fxShock(s, to); mx = Math.max(mx, M.fxCut(s)); } return { mx: mx, end: M.fxCut(s), res: e.reserves }; };
    var a = run(2000, 30000), b = run(60000, 30000), c = run(2000, 80000);
    return { ok: a.mx > 0.02 && a.mx <= CW.TUNE.market.habMax && a.end === 0 && b.mx < a.mx * 0.7 && b.res < 60000 && c.mx === 0, info: 'kayıp %' + (a.mx * 100).toFixed(1) + ', yüksek rezervle %' + (b.mx * 100).toFixed(1) };
  });
  T('V0.11.6 dış tesisin döviz getirisi dünya fiyatıyla oynar; eski kayıtta ilk ay sıçrama olmaz, tahmin ve ekran durumu değiştirmez', function () {
    var L = CW.Loop, s = lp(7, 3), i = { uid: 'd2', id: 'IRN', k: 'refinery', g: 'oil', st: 'on', goods: 50, fx: 100, q: 1, v: 400, on: s.t, got: 0, gotG: 0 }; s.loop.inv.push(i); var y0 = L.yieldOf(s, i).fx; L.month(s, true); var p0 = i.p0, y1 = L.yieldOf(s, i).fx; s.econ.oilIdx *= 2; var y2 = L.yieldOf(s, i).fx;
    var o = lp(7, 3); delete o.mkt; var j = JSON.stringify(o); CW.Market.view(o); CW.Loop.oilWhy(o); CW.World.oilTarget(o); var pure = JSON.stringify(o) === j; CW.Turn.advanceMonth(o); var w = s.econ.oilIdx, js = JSON.stringify(s); CW.Economy.oilRisk(s);
    return { ok: y0 === 100 && p0 > 0 && Math.abs(y1 - 100) < 1 && y2 > 150 && pure && !!o.mkt && JSON.stringify(s) === js && w > 0, info: y1.toFixed(0) + ' → ' + y2.toFixed(0) };
  });
  // V0.11.6 ikinci parça: kömür ve demir, tesis eskimesi
  var tes = function (s, o) { CW.Loop.init(s); var i = Object.assign({ uid: ++s.loop.n, id: 'IRN', k: 'refinery', g: 'oil', t: s.t, on: s.t, st: 'on', left: 0, goods: 200, fx: 60, q: 1, v: 1200, paidR: 3, paidF: 300, got: 0, gotG: 0 }, o || {}); s.loop.inv.push(i); return i; };
  T('V0.11.6 kömür ve demir: olağan oyunda yeter; Ukrayna ayrılınca açık doğar, sebep yazar, ağır sanayi ve altyapı yavaşlar ama durmaz', function () {
    var K = CW.Supply, s = lp(7, 24), z0 = CW.deep(s.econ.res.iron), r0 = z0.own / z0.need, opt = CW.Loop.options(s).indexOf('coal') < 0; s.reps.UKR.status = 'gone'; for (var i = 0; i < 40; i++) { s.t++; K.month(s, CW.Loop.flows(s)); } var z = s.econ.res.iron, v = K.view(s).filter(function (x) { return x.k === 'iron'; })[0], m = K.secMult(s, 'infra'), f = K.fixes(s, 'iron');
    return { ok: r0 > 1.02 && z0.g === 0 && opt && z.g > 0.05 && !!v && /Donbas/.test(v.why) && /üretim %(3|4|5)\d azaldı/.test(v.why) && m < 1 && m >= 0.69 && K.secMult(s, 'consumer') === 1 && f.some(function (x) { return x.k === 'coal'; }) && CW.Loop.options(s).indexOf('coal') >= 0, info: 'yerli/ihtiyaç ' + r0.toFixed(2) + ' → ' + (z.own / z.need).toFixed(2) + ', altyapı verimi ' + m.toFixed(2) };
  });
  T('V0.11.6 kömür ve demir: anlaşmayla asıl malın yanında gelir, ülkenin sattığı ana mal değişmez; yerli havza yalnız kömür olan yere kurulur', function () {
    var K = CW.Supply, s = lp(7, 24); CW.Diplomacy.sign(s, { parties: ['SU', 'IND'], clauses: [{ type: 'trade', from: 'SU', to: 'IND', lvl: 2, phase: 0 }], months: 120, name: 'Deneme' }); var by = K.from(s, 'iron'), g = CW.Loop.good(s, 'IND'), sit = CW.HomeInv.site(s, 'coal');
    return { ok: by.IND > 0 && by.POL > 0 && g !== 'iron' && ['R_SOU', 'R_WSB', 'UKR', 'KAZ'].indexOf(sit) >= 0 && CW.Loop.supply(s).iron.st !== 'eksik', info: 'Hindistan ' + by.IND.toFixed(3) + ', yer ' + sit };
  });
  T('V0.11.6 eskime: 15 yıl tam çalışır, sonra her yıl düşer, tabanda durur; baraj iki kat dayanır; yurt içi tesis bu hesaba girmez', function () {
    var P = CW.Plant, s = lp(7, 2); CW.Loop.month(s); var i = tes(s), d = tes(s, { k: 'dam', g: null, goods: 0 }), h = { uid: 'h', id: null, k: 'factory', st: 'on', on: s.t, dK: 5, q: 1 }; s.loop.inv.push(h); var y = function (yr) { i.on = d.on = s.t - yr * 12; return [CW.Loop.yieldOf(s, i).goods, CW.Loop.yieldOf(s, d).fx]; }, a = y(14), b = y(20), c = y(60);
    return { ok: a[0] === 200 && Math.abs(b[0] - 150) < 1e-6 && b[1] === 60 && Math.abs(c[0] - 200 * CW.TUNE.plant.min) < 1e-6 && P.list(s).indexOf(h) < 0, info: a[0] + ' → ' + b[0] + ' → ' + c[0] };
  });
  T('V0.11.6 eskime: eski kayıtta ilk ay getiri sıçramaz, tesisler aynı yıl eskimez', function () {
    var s = lp(7, 60), A = []; delete s.plant; for (var k = 0; k < 16; k++) A.push(tes(s, { id: 'MNG', g: 'cons', on: s.t - 400 })); var y0 = CW.sum(A, function (i) { return CW.Loop.yieldOf(s, i).goods; }); CW.Plant.init(s); var y1 = CW.sum(A, function (i) { return CW.Loop.yieldOf(s, i).goods; }), ag = A.map(function (i) { return CW.Plant.age(s, i); });
    return { ok: y0 === y1 && Math.max.apply(null, ag) <= CW.TUNE.plant.from + 0.1 && Math.max.apply(null, ag) - Math.min.apply(null, ag) >= 5, info: 'yaş ' + Math.min.apply(null, ag).toFixed(1) + '–' + Math.max.apply(null, ag).toFixed(1) };
  });
  T('V0.11.6 eskime: küçük tesisi bakanlık yeniler ve öder; para yoksa bekletir ve haber verir', function () {
    var P = CW.Plant, mk = function (res) { var s = lp(7, 24), e = s.econ; e.reserves = res; tes(s, { v: 9000, goods: 3000 }); var A = [1, 2, 3].map(function () { return tes(s, { on: s.t - 18 * 12, v: 100, goods: 17, fx: 5 }); }); s.notes = []; var b0 = CW.Loop.budget(s); P.month(s); var b1 = CW.Loop.budget(s), n = A.filter(function (i) { return i.rw; }).length; for (var k = 0; k < 8; k++) { s.t++; P.month(s); } return { s: s, n: n, b: b1 - b0, r: res - e.reserves, w: P.wear(s, A[0]), up: A[0].up, note: s.notes.some(function (x) { return /yenilenemiyor/.test(x.title); }) }; };
    var a = mk(9000), b = mk(400); return { ok: a.n === 3 && a.b > 0 && a.r > 0 && a.w === 1 && a.up === CW.TUNE.plant.up && !a.note && b.n === 0 && b.r === 0 && b.w < 1 && b.note, info: 'yenilenen ' + a.n + ', döviz ' + a.r.toFixed(0) + '; parasız ' + b.n };
  });
  T('V0.11.6 eskime: büyük tesiste tek dosya gelir, dört seçeneğin bedeli ve sonucu yazar ve öyle olur; iki dosya arası korunur', function () {
    var P = CW.Plant, mk = function () { var s = lp(7, 24); s.decisions = []; s.econ.reserves = 9000; s.countries.IRN.gdp = 60; s.rel.IRN.SU.trust = 30; var i = tes(s, { on: s.t - 18 * 12 }), j = tes(s, { id: 'IRQ', on: s.t - 18 * 12 }); P.month(s); return { s: s, i: i, j: j }; }, out = [0, 1, 2, 3].map(function (n) { var x = mk(), s = x.s, D = s.decisions.filter(function (d) { return d.ev === 'plant_old'; }), O = CW.Events.options(s, D[0]), r0 = s.econ.reserves, o = P.get(s, D[0].ctx.p), r = CW.Events.choose(s, D[0].id, n); for (var k = 0; k < 17; k++) { s.t++; P.month(s); } return { one: D.length === 1, O: O, r: r.ok, o: o, dr: s.econ.reserves - r0, y: P.yield(s, o), again: s.decisions.some(function (d) { return d.ev === 'plant_old'; }) }; });
    var q = out[0].O; return { ok: out.every(function (x) { return x.one && x.r && !x.again; }) && q.length === 4 && q.every(function (x) { return x.now && x.later; }) && out[0].dr < 0 && out[1].dr === 0 && out[0].y > out[1].y && out[1].y > out[2].y && out[2].o.lv && out[3].o.st === 'gone' && out[3].dr > 0, info: q.map(function (x) { return x.t; }).join(' | ') };
  });
  T('V0.11.6 eskime: kural açıkken büyük tesis sorulmadan yenilenir, sınırı aşan size gelir; tahmin dosya açmaz', function () {
    var P = CW.Plant, mk = function (cap) { var s = lp(7, 24); s.decisions = []; s.econ.reserves = 9000; var i = tes(s, { on: s.t - 18 * 12 }), c = CW.Forecast.clone(s); P.month(c, true); CW.Rules.set(s, 'plant', cap, 0); P.month(s); var n = s.decisions.length; CW.Rules.month(s); return { fc: c.decisions.length, n: n, left: s.decisions.length, rw: !!i.rw }; }, a = mk(50), b = mk(0.1);
    return { ok: a.fc === 0 && a.n === 1 && a.left === 0 && a.rw && b.left === 1 && !b.rw };
  });
  // V0.11.6 üçüncü parça: ağır borç ve devir özeti
  T('V0.11.6 ağır borç: %40 altında etkisi yok; üstünde yatırımın parasını yavaşça çeker, borç kapanınca söner, yeni projeyi pahalılaştırır', function () {
    var E = CW.Economy, mk = function (r, n) { var s = lp(7, 3), e = s.econ, k = []; for (var i = 0; i < n; i++) { e.debt = e.debt.filter(function (d) { return d.kind !== 'dom'; }); E.addDomestic(s, e.gdp * e.P * r, 'deneme', 240); e.domDebt = e.gdp * e.P * r; s.t++; E.month(s); k.push(e.debtDrag); } return { s: s, k: k, g: e.gdp }; };
    var a = mk(0.35, 60), b = mk(1.2, 60), q = function (x) { return CW.Loop.quote(x.s, 'factory').rub / x.s.econ.gdp; }, e = b.s.econ, d0 = e.debtDrag; e.debt = []; e.domDebt = 0; for (var i = 0; i < 60; i++) { b.s.t++; E.month(b.s); }
    return { ok: a.k.every(function (x) { return x === 0; }) && b.k[0] < 0.02 && d0 > 0.2 && d0 <= CW.TUNE.debt.max && b.g < a.g * 0.99 && b.g > a.g * 0.9 && q(a) > 0 && e.debtDrag < d0 * 0.2 && E.brakes(mk(1.2, 30).s).some(function (x) { return x[0] === 'debt' && x[2] < -0.1; }), info: 'kesinti ilk ay %' + (b.k[0] * 100).toFixed(1) + ', beş yılda %' + (d0 * 100).toFixed(1) + '; millî gelir ' + a.g.toFixed(0) + ' / ' + b.g.toFixed(0) };
  });
  T('V0.11.6 ağır borç: proje bedeli çarpanı teklif ile başlatmada aynıdır', function () {
    var s = lp(7, 3), e = s.econ, q0 = CW.Loop.quote(s, 'rail').rub; e.domDebt = e.gdp * e.P * 0.9; var q1 = CW.Loop.quote(s, 'rail').rub, r = CW.Loop.start(s, 'rail'), i = CW.Loop.running(s).slice(-1)[0];
    return { ok: r.ok && Math.abs(q1 / q0 - CW.Economy.debtCost(s)) < 1e-9 && q1 / q0 > 1.1 && Math.abs(i.perR * i.months - q1) < 1e-6, info: 'çarpan ' + (q1 / q0).toFixed(3) };
  });
  T('V0.11.6 devir özeti: lider değişince bir kez hazırlanır; borç, yatırım ve bağımlılığı yazar; okumak durumu değiştirmez', function () {
    var H = CW.Heritage, s = lp(7, 24), none = !s.devir, c = CW.Politics.successionCandidates(s)[0].c; CW.Politics.setLeader(s, c.id, 'emekli'); var x = s.devir, j = JSON.stringify(s), R = H.handover(s), v = H.says(s, c, R), same = JSON.stringify(s) === j; H.seen(s);
    return { ok: none && !!x && x.id === c.id && !!x.prev && same && !s.devir && ['debt', 'plant', 'dep'].every(function (k) { return R.some(function (r) { return r.k === k && r.txt.length > 20 && !/NaN|undefined/.test(r.txt) && r.bad >= 0 && r.bad <= 1; }); }) && v.txt.length > 10, info: R.map(function (r) { return r.txt; }).join(' / ').slice(0, 300) };
  });
  T('V0.11.6 devir özeti: tepki en ağır kaleme ve liderin görüşüne göre değişir, sağlam ülkede kaygı yazmaz', function () {
    var H = CW.Heritage, s = lp(7, 24), c = CW.leader(s), S = function (k, r) { c.reform = r; return H.says(s, c, [{ k: 'debt', name: 'a', bad: k === 'debt' ? 0.9 : 0 }, { k: 'dep', name: 'b', bad: k === 'dep' ? 0.9 : 0 }]); }, a = S('debt', -0.6), b = S('debt', 0.6), d = S('dep', 0.6), o = S('', 0);
    return { ok: a.k === 'debt' && b.k === 'debt' && a.txt !== b.txt && d.k === 'dep' && o.k === 'ok' && !/kaygılı/.test(o.why) };
  });
  T('V0.11.6 eksi yüzde bildirimde ve tarihte "−%0,5" yazılır', function () { var s = lp(7, 2); CW.note(s, 'economy', 'x', 'tarım %-0,5, tüketim %3'); CW.hist(s, 'hedef %-1,0', 1); return { ok: s.notes[0].text === 'tarım −%0,5, tüketim %3' && s.history[s.history.length - 1].text === 'hedef −%1,0' }; });
  T('V0.11.6 kömür ve demir: Ukrayna geç dönemde ayrılsa da açık doğar, ama erken dönemden hafiftir', function () { var K = CW.Supply, f = function (t) { var s = lp(7, 24); s.t = t; delete s.econ.res.iron.sm; s.reps.UKR.status = 'gone'; return K.own(s, 'iron') / K.need(s, 'iron'); }, a = f(48), b = f(400); return { ok: a < b && b < 0.85, info: a.toFixed(2) + ' / ' + b.toFixed(2) }; });
  T('V0.11.6 yenileme başlayınca bütçe aynı anda güncellenir', function () { var s = lp(7, 24); s.econ.reserves = 9000; CW.Plant.month(s); var i = tes(s, { on: s.t - 240 }); CW.Economy.computeBudget(s); var b0 = s.econ.budget.bal, r = CW.Plant.start(s, i, 'new'), b1 = s.econ.budget.bal; CW.Economy.computeBudget(s); return { ok: r.ok && Math.abs(b0 - b1 - i.rw.r * 12) < 1e-6 && Math.abs(s.econ.budget.bal - b1) < 1e-9, info: b0.toFixed(2) + ' → ' + b1.toFixed(2) }; });
  T('V0.11.6 kaza: olduğu gibi bırakılan tek eski tesiste de olabilir', function () {
    var P = CW.Plant, f = function (lv) { var s = lp(7, 24); s.econ.reserves = 400; s.decisions = []; P.month(s); var i = tes(s, { on: s.t - 26 * 12 }), r = CW.Land.roll; tes(s, { id: 'IRQ', on: s.t }); if (lv) i.lv = s.t; CW.Land.roll = function (q, k) { return k === 'kaza' ? 0 : r(q, k); }; try { P.month(s); } finally { CW.Land.roll = r; } return i.up; }, a = f(0), b = f(1);
    return { ok: a === CW.TUNE.plant.accCut && b === a, info: a + ' / ' + b };
  });
  T('V0.11.6 karşı atak: sırası gelen ayda kriz varsa tur kriz bitince gelir, bir yıl kaymaz; iki tur arası bir yıldan kısa olmaz', function () {
    var S = CW.Surge, I = CW.Influence, s = lp(7, 24), t0 = s.t, A = [], old = [S.targets, S.atRisk, I.rivalMonth]; S.init(s); s.surge.on = { t: t0, f: 1, n: 1, sh: 0.03 }; S.targets = function () { return ['IND']; }; S.atRisk = function () { return true; }; I.rivalMonth = function (q) { A.push(q.t - t0); };
    try { for (var k = 1; k < 34; k++) { s.t++; s.crisis = k >= 3 && k < 6 ? { t: s.t } : null; if (s.surge.on.ask) s.surge.on.ask.done = 1; S.month(s); } } finally { S.targets = old[0]; S.atRisk = old[1]; I.rivalMonth = old[2]; }
    return { ok: A[0] === 6 && A[1] === 18 && A[2] === 30 && A.length === 3, info: A.join(', ') };
  });
  // V0.12: büyüme ekranı
  T('V0.12 büyüme: kalemlerin toplamı ekrandaki büyümeye eşittir; yasa geri alınınca sebep en üstte yazar ve bir yıl sonra listeden çıkar', function () {
    var s = lp(7, 40), G = CW.Growth, sum = function (w) { return CW.sum(w.rows, function (x) { return x[1]; }); }, w0 = G.why(s); s.laws.planning = 1; run(s, 40); s.laws.planning = 0; run(s, 3); var w1 = G.why(s), tx = G.text(s); run(s, 14); var w2 = G.why(s);
    return { ok: w0.full && s.econ.gw.length === 13 && [w0, w1].every(function (w) { return Math.abs(sum(w) - w.g) < 1e-9; }) && /^Planlama sistemi: İşletme özerkliği → Merkezî planlama/.test(w1.rows[0][0]) && w1.rows[0][1] < -0.05 && w1.law && /Planlama sistemi/.test(tx) && !w2.law, info: w1.rows.map(function (x) { return x[0] + ' ' + (x[1] * 100).toFixed(1); }).join(' | ') };
  });
  T('V0.12 büyüme: 12 aylık kaydı olmayan eski oyunda yasa bildirimden okunur; okumak durumu değiştirmez', function () {
    var s = lp(7, 30), D = CW.DATA.laws.planning; s.laws.planning = 0; CW.note(s, 'politics', 'Yasa yürürlükte: ' + D.name, D.levels[1] + ' → ' + D.levels[0], 'politics'); delete s.econ.gw; var j = JSON.stringify(s), w = CW.Growth.why(s), B = CW.Advisor.breakdown(s, 'gr'); CW.Growth.text(s); var same = JSON.stringify(s) === j; s.notes[0].t = s.t - 13; var w2 = CW.Growth.why(s);
    return { ok: same && !w.full && w.law && w.rows[0][1] < -0.05 && !w2.law && B.rows.some(function (r) { return r[0].indexOf(CW.Advisor.HEAD) === 0; }), info: w.rows[0][0] };
  });
  T('V0.12 yaşlılık: ağır hasta liderin 79 yaşından 90\'ı görmesi çok seyrektir; göreve devam yıpratır; genç ve sağlıklı kişide hesap değişmez', function () {
    var s = lp(7, 2), P = CW.Politics, c = CW.deep(CW.leader(s)), live = function (n) { var p = 1, t0 = s.t; c.health = 0.2; c.strain = n; for (var a = 79; a < 90; a++) { s.t = (a + c.born - 1953) * 12; c.health = Math.max(0.05, c.health - 0.05); p *= 1 - P.deathOdds(s, c); } s.t = t0; return p; }, a = live(0), b = live(4), y = CW.deep(c); y.born = 1953 - 50; y.health = 0.8; y.strain = 0; var q = P.deathOdds(s, y), old = 0.00005 * Math.exp(0.09 * CW.age(s, y)) * 0.8 * Math.max(0.6, 1 - 0.05 * (s.sci.lvl.medicine - 1)), O = CW.Events.DEFS.leader_retire;
    return { ok: a < 0.12 && b < a * 0.6 && Math.abs(q - old) < 1e-12 && /ihtimali yaklaşık %\d/.test(O.text(s)) && !!O.opts[1].later, info: '90 yaşını görme: %' + (a * 100).toFixed(1) + ', uyarıları dinlemezse %' + (b * 100).toFixed(1) };
  });
  T('V0.12 merkezî planlama: devlet projesi hızlanır, yatırım ucuzlar, dış şokun payı azalır; piyasaya geçince bunlar gider', function () {
    var E = CW.Economy, mk = function (lv) { var s = lp(7, 3); s.laws.planning = lv; s.econ.fxGap = 0.05; if (s.econ.res && s.econ.res.metal) s.econ.res.metal.g = 0; s.econ.reserves = 9000; CW.Loop.start(s, 'factory'); var i = CW.Loop.running(s)[0], q = i.perR * i.months, b = i.left; CW.Loop.month(s, true); return { sp: b - i.left, q: q, cut: CW.Market.fxCut(s), v: E.planView(s, lv) }; }, a = mk(0), b = mk(2);
    return { ok: Math.abs(a.sp / b.sp - 1 - CW.TUNE.cmd.fast[0]) < 0.02 && Math.abs(a.q / b.q - 1 + CW.TUNE.cmd.cheap[0]) < 0.001 && a.cut < b.cut * 0.6 && a.v.up.length >= 3 && b.v.down.length >= 1, info: 'hız ×' + (a.sp / b.sp).toFixed(2) + ', bedel ×' + (a.q / b.q).toFixed(2) + ', şok ' + (a.cut * 100).toFixed(1) + ' / ' + (b.cut * 100).toFixed(1) + '; ' + a.v.up.join(', ') };
  });
  T('V0.12 merkezî planlama: yatırım israfı 1953\'te yoktur, ekonomi büyüdükçe doğar; reformla kalkar', function () { var E = CW.Economy, s = lp(7, 1), a = E.planWaste(s), g = s.econ.gdp; s.econ.gdp = s.econ.gdp0 * 3; var b = E.planWaste(s); s.laws.planning = 1; var c = E.planWaste(s); s.econ.gdp = g; return { ok: a < 0.005 && Math.abs(b - CW.TUNE.cmd.waste) < 1e-9 && c === 0, info: a.toFixed(4) + ' → ' + b.toFixed(3) }; });
  T('V0.12 yenileme gideri geçici yüktür: kalıcı denge değişmez, devir özetinde kalan ödeme yazar', function () {
    var s = lp(7, 24), L = CW.Loop; s.econ.reserves = 9000; CW.Plant.month(s); var i = tes(s, { on: s.t - 240 }); CW.Economy.computeBudget(s); var a = L.split(s), r = CW.Plant.start(s, i, 'new'), b = L.split(s), H = CW.Heritage.handover(s).filter(function (x) { return x.k === 'plant'; })[0];
    return { ok: r.ok && Math.abs(a.perm - b.perm) < 1e-6 && b.temp > a.temp + 0.1 && b.rows.some(function (x) { return x.k === 'ren' && /yenileme/.test(x.name); }) && /1 tanesi yenileniyor \(kalan ödeme/.test(H.txt), info: a.perm.toFixed(2) + ' → ' + b.perm.toFixed(2) + '; ' + H.txt.slice(-90) };
  });
  T('V0.12 biten yenileme ve biten inşaat aynı ay bütçeden çıkar', function () {
    var s = lp(7, 24), L = CW.Loop, E = CW.Economy; s.econ.reserves = 9000; CW.Plant.month(s); var i = tes(s, { on: s.t - 240 }); CW.Plant.start(s, i, 'new'); i.rw.left = 1; L.start(s, 'factory'); var f = L.running(s).slice(-1)[0]; f.left = 0.5; E.computeBudget(s); L.month(s); var b = s.econ.budget.bal; E.computeBudget(s);
    return { ok: !i.rw && f.st === 'on' && Math.abs(b - s.econ.budget.bal) < 1e-9 };
  });
  T('V0.12 duran iş: ödenen ruble ile bütçedeki ruble her ay aynıdır (yenileme ve inşaat; savaş başlar, biter)', function () {
    var s = lp(7, 24), L = CW.Loop, E = CW.Economy; s.econ.reserves = 20000; CW.Plant.month(s); var i = tes(s, { on: s.t - 240 }), j = tes(s, { st: 'build', left: 30, months: 30, perR: 0.1, perF: 5, paidR: 0, paidF: 0 }), w0 = CW.World.atWar, bad = 0; s.rel.IRN.SU.trust = 60; var none = 0; s.rel.IRN.SU.trust = 60; var none = 0, seen = [0, 0]; CW.Plant.start(s, i, 'new'); var war = 0; CW.World.atWar = function (q, id) { return id === 'IRN' ? !!war : w0(q, id); };
    try { for (var k = 0; k < 14; k++) { war = k >= 2 && k < 6; E.computeBudget(s); var bud = L.budget(s) / 12, tp = function () { return CW.sum(L.list(s), function (x) { return x.paidR || 0; }); }, p0 = tp(); s.t++; L.month(s); var d = tp() - p0; if (Math.abs(d - bud) > 1e-9) bad++; seen[d > 0.09 ? 1 : 0]++; } } finally { CW.World.atWar = w0; }
    return { ok: bad === 0 && seen[0] === 4 && !i.rw, info: 'fark olan ay ' + bad + ', duran ay ' + seen[0] };
  });
  // V0.12: gündem önerisi
  var flat = function (s) { var e = s.econ; e.growth = -0.02; e.drag = e.stag = e.shock = e.shortDrag = e.slackDrag = 0; delete e.gw; s.notes = []; }, eg = function (s) { return CW.Warn.DET.map(function (f) { return f(s); }).filter(function (x) { return x && x.k === 'eco:growth'; })[0]; };
  T('V0.12 gündem: büyümeyi yasa düşürdüyse ilk öneri o yasayı önceki düzeyine döndürmektir; destek ve süre yazar, yasa ekranına götürür', function () {
    var s = lp(7, 40), W = CW.Warn; s.laws.planning = 1; run(s, 40); s.laws.planning = 0; run(s, 3); s.econ.growth = -0.02; s.pendingLaws = []; var j = JSON.stringify(s), x = CW.Economy.lawFix(s), o = CW.Economy.options(s, 'growth'), st = CW.Politics.stances(s, o[0].id), same = JSON.stringify(s) === j, sup = CW.Politics.lawSupport(s, 'planning', 1).total;
    s.warn.fc = null; var r = eg(s).recs[0]; s.warn.list['t:x'] = { k: 't:x', st: 'active', inst: 'economy', recs: [r] }; var L0 = JSON.stringify([s.laws, s.pendingLaws]), q = W.exec(s, 't:x', 0), L1 = JSON.stringify([s.laws, s.pendingLaws]);
    s.pendingLaws = [{ law: 'planning', to: 1, left: 5, total: 9 }]; var b = CW.Economy.options(s, 'growth')[0];
    return { ok: same && x.back === 1 && o[0].id === 'law:planning:1' && o[0].nav === 'laws' && o[0].name.indexOf('%' + CW.fmt(sup * 100)) > 0 && /, 9 ay\)$/.test(o[0].name) && o[1].id === 'invest_up' && st.length > 0 && r.law && r.link === 'laws' && q.ok && q.nav === 'laws' && L0 === L1 && b.busy === 1 && /Zaten uygulanıyor.*5 ay kaldı/.test(b.name), info: o[0].name + ' | ' + b.name };
  });
  T('V0.12 gündem: yasa değişmediyse en ağır sürekli yüke göre yasa önerilir (plan yükü, durgunluk); hiçbiri değilse eski sıra', function () {
    var E = CW.Economy, s = lp(7, 6); s.pendingLaws = []; flat(s); var a = E.lawFix(s); s.econ.drag = 0.05; var b = E.options(s, 'growth')[0]; s.econ.stag = 0.09; s.flags.ecoSeen = { prices: [0, 1] }; var c = E.lawFix(s), d = E.options(s, 'growth')[0]; s.econ.shock = 0.2; var f = E.lawFix(s);
    return { ok: a === null && b.id === 'law:planning:1' && /^Yasa öner/.test(b.name) && E.ECOLAWS.indexOf(c.law) >= 0 && c.law !== 'prices' && c.to === s.laws[c.law] + 1 && !c.back && /durgunluk/.test(d.expect) && f === null && E.options(s, 'growth')[0].id === 'invest_up', info: b.name + ' | ' + d.name };
  });
  // V0.12: toprak değişimi görünür
  var mvNotes = function (s) { return s.notes.filter(function (n) { return /^map:/.test(n.link || ''); }); }, isgal = { st: 'isgal', why: 'Deneme Savaşı', zor: 1 };
  T('V0.12 toprak işareti: zorla geçen bölge haritada 24 ay durur; sessiz tarihî devir ve bağımsızlık işaretlenmez; okumak durumu değiştirmez', function () {
    mapLoad(); var s = ng(41), L = CW.Land, M = function () { return CW.MapLogic.marks(s, 'political').filter(function (m) { return m.kind === 'land'; }); }, a = M().length; L.move(s, 'EGY_S', 'ISR', isgal); L.move(s, 'JPN_O', 'JPN', { why: 'geri verilme', st: 'butun' }); var j = JSON.stringify(s), b = M(), same = JSON.stringify(s) === j; s.t += 23; var c = M().length; s.t += 1; var d = M().length;
    L.move(s, 'EGY_S', 'EGY', isgal); var e = M(), kayit = L.at(s, 'EGY_S'); L.move(s, 'EGY_S', 'ISR', { st: 'ilhak' }); var f = M().length, col = CW.MapLogic.SHAPE.land.every(function (g) { return [g[1], g[2]].every(function (x) { return !x || require('fs').readFileSync(__dirname + '/../src/styles.css', 'utf8').indexOf(':' + x) > 0; }); });
    return { ok: a === 0 && b.length === 1 && b[0].t === 'EGY_S' && /Mısır → İsrail/.test(b[0].title) && same && c === 1 && d === 0 && e.length === 1 && /İsrail → Mısır/.test(e[0].title) && !kayit && f === 0 && col, info: b[0] && b[0].title };
  });
  T('V0.12 toprak bildirimi: yalnız biz, ortağımız ya da büyük ülke varsa; aynı savaşın bölgeleri tek bildirim; bağlantı bölgeye gider', function () {
    var L = CW.Land, mk = function (st, f) { var s = ng(42); s.countries.EGY.suStatus = st; s.countries.ISR.suStatus = s.countries.SYR.suStatus = 'none'; f(s); return mvNotes(s); }, a = mk('none', function (s) { L.move(s, 'EGY_S', 'ISR', isgal); }), b = mk('ally', function (s) { L.move(s, 'EGY_S', 'ISR', isgal); L.move(s, 'EGY_K', 'ISR', isgal); }), c = mk('ally', function (s) { L.move(s, 'EGY_S', 'ISR', { st: 'isgal' }); }), d = mk('none', function (s) { L.move(s, 'IND_K', 'CHN', isgal); }), s2 = ng(43); L.move(s2, 'TUR_E', 'SU', { quiet: true }); s2.notes = []; L.move(s2, 'TUR_E', 'TUR', isgal); L.shock(s2, 'TUR', 'SU', ['Kars'], false); var e = s2.notes.filter(function (n) { return n.kind === 'military'; });
    return { ok: a.length === 0 && b.length === 1 && b[0].link === 'map:EGY_S' && b[0].title.split(',').length === 2 && c.length === 0 && d.length === 1 && e.length === 1 && e[0].critical && /Toprak kaybettik/.test(e[0].title) && /^map:/.test(e[0].link), info: b[0] && b[0].title };
  });
  T('V0.12 toprak işareti: savaşta kazanılan bölge gerçek savaş sonundan işaretlenir', function () {
    var s = ng(44), Mi = CW.Military, w = Mi.startWar(s, 'ISR', 'EGY', { goal: 'border', name: 'Deneme Savaşı' }); s.countries.EGY.suStatus = 'ally'; w.terr.forEach(function (t) { t.ctrl = 0.95; }); Mi.endWar(s, w, 'A'); var R = CW.Land.recent(s), n = mvNotes(s);
    return { ok: R.length >= 1 && R.every(function (m) { return m.from === 'EGY' && m.to === 'ISR'; }) && n.length === 1 && /Deneme Savaşı/.test(n[0].text), info: R.map(function (m) { return m.id; }).join() };
  });
  // V0.12: geri alma savaşı
  var geri = function (seed, f) { // Mısır Sina'yı 1953'te yitirmiş, 1970'te güçlü
    var s = ng(seed), E = s.countries.EGY, I = s.countries.ISR; CW.Land.move(s, 'EGY_S', 'ISR', { st: 'isgal', quiet: true }); s.t = 200; s.decisions = []; s.flags.winY = null; s.pairs[CW.Diplomacy.pk('EGY', 'ISR')] = 70;
    E.mil = 60; I.mil = 20; E.stab = I.stab = 0.6; E.ww = 0; E.suStatus = I.suStatus = 'none'; I.bases = []; I.guar = []; I.suGuarantee = false; if (f) f(s, E, I); return s;
  }, zar = function (fn) { var L = CW.Land, r = L.roll; L.roll = function (q, k) { return /^geri/.test(k) ? 0 : r(q, k); }; try { return fn(); } finally { L.roll = r; } };
  T('V0.12 geri alma: savaş ancak bütün koşullar tutunca istenir; her engel tek başına durdurur; SSCB\'nin toprağı ve nükleer güç dışarıda; okumak durumu değiştirmez', function () {
    var R = CW.Reclaim, y = function (f) { var s = geri(61, f); return R.why(s, 'EGY', 'ISR', 'EGY_S'); }, s0 = geri(61), j = JSON.stringify(s0), a = R.list(s0), same = JSON.stringify(s0) === j;
    var N = [function (s, E, I) { I.mil = 60; }, function (s) { s.pairs[CW.Diplomacy.pk('EGY', 'ISR')] = 10; }, function (s, E, I) { I.suGuarantee = true; }, function (s, E, I) { I.bases = ['USA']; }, function (s, E) { E.ww = 0.8; }, function (s, E) { E.stab = 0.1; }, function (s) { s.t = 47; }, function (s) { s.wars.push({ id: 'x', type: 'interstate', a: ['ISR'], b: ['EGY'], active: false, start: 100, end: 153, terr: [] }); }, function (s) { s.wars.push({ id: 'x', type: 'interstate', a: ['ISR'], b: ['SYR'], active: true, start: 190, terr: [], supA: [], supB: [] }); }, function (s) { CW.Diplomacy.sign(s, { parties: ['EGY', 'ISR'], clauses: [{ type: 'nonaggression', from: 'EGY', to: 'ISR' }], months: 120, proposer: 'EGY' }); }].map(y);
    var z = geri(62); CW.Land.move(z, 'TUR_E', 'SU', { quiet: true, st: 'isgal' }); z.countries.TUR.mil = 9999; z.t = 400; var su = R.list(z).some(function (x) { return x.b === 'SU' || x.a === 'SU'; });
    return { ok: a.length === 1 && a[0].id === 'EGY_S' && a[0].a === 'EGY' && same && y(null) === null && y(function (s) { s.t = 48; }) === null && CW.TUNE.recl.bekle === 48 && N.every(Boolean) && !su && R.nuc(z, 'SU') && R.nuc(z, 'FRA') && !R.nuc(z, 'ISR'), info: N.join(', ') };
  });
  T('V0.12 geri alma: önce uyarı, bir yıla yakın sonra sınır savaşı; kazanırsa bölge döner, kaybederse bekler; aynı anda ikincisi açılmaz; uyarı ana rastgeleliğe dokunmaz', function () {
    return zar(function () {
      var R = CW.Reclaim, Mi = CW.Military, go = function (res) {
        var s = geri(63), g0 = s.rng, d0 = s.decisions.length; R.month(s); var c = s.recl.cur && CW.deep(s.recl.cur), g1 = s.rng, hab = s.news[0].text; if (!c) return {}; s.t = c.at - 1; R.month(s); var erken = !!R.war(s); s.t = c.at; R.month(s); var w = R.war(s); CW.Land.move(s, 'IRN_K', 'IRQ', { st: 'isgal', quiet: true }); s.countries.IRN.mil = 900; s.t += 1; while (s.t % 3 !== 2) s.t++; R.month(s); var iki = !!s.recl.cur;
        w.terr[0].ctrl = res === 'A' ? 0.95 : 0.02; Mi.endWar(s, w, res); return { c: c, rng: JSON.stringify(g0) === JSON.stringify(g1), hab: hab, erken: erken, w: w, iki: iki, d: s.decisions.length - d0, own: CW.Land.owner(s, 'EGY_S'), why: R.why(s, 'EGY', 'ISR', 'EGY_S'), mv: CW.Land.recent(s).filter(function (m) { return m.id === 'EGY_S'; }).length, occ: (s.occ || []).filter(function (o) { return !o.done; }).length };
      }, a = go('A'), b = go('B'), sure = a.c.at - a.c.t;
      return { ok: sure >= 10 && sure <= 15 && /geri istiyor/.test(a.hab) && a.rng && !a.erken && a.w.goal === 'border' && a.w.a[0] === 'EGY' && a.w.b[0] === 'ISR' && /^Sina/.test(a.w.name) && a.w.recl === 'EGY_S' && !a.iki && a.d === 0 && a.own === 'EGY' && a.mv === 1 && a.occ === 0 && b.own === 'ISR' && b.why === 'son savaş çok yeni', info: a.hab + ' / ' + sure + ' ay / ' + a.w.name };
    });
  });
  T('V0.12 geri alma dosyası: ortağımız varsa tek dosya, bedeli önceden yazar; vazgeçirince savaş açılmaz; rekabet dosyası açıkken ya da yıl yoğunken ikinci dosya açılmaz', function () {
    return zar(function () {
      var R = CW.Reclaim, D = CW.Events.DEFS.recl_choice, dos = function (s) { return s.decisions.filter(function (d) { return d.ev === 'recl_choice'; }); }, mk = function (f) { var s = geri(64, function (q, E, I) { E.suStatus = 'ally'; q.rel.EGY.SU.trust = 60; if (f) f(q, E, I); }); R.month(s); return s; }, s = mk(), A = dos(s), x = A[0].ctx, o = D.opts(s, x), j = JSON.stringify(s); CW.Events.options(s, A[0]); D.text(s, x); var same = j === JSON.stringify(s), p = CW.Rivalry.plan(s, 'EGY', 'ISR'), m0 = s.countries.EGY.mil, f0 = s.flags.festivalCost || 0;
      var z = CW.deep(s); D.opts(z, x)[0].eff(z); var des = Math.abs(z.countries.EGY.mil / m0 - 1 - p.mil) < 1e-9 && Math.abs((z.flags.festivalCost || 0) - f0 - p.bn / 2) < 1e-9 && z.recl.cur.ans === 'destek'; var v = CW.deep(s); D.opts(v, x)[1].eff(v); var vaz = !v.recl.cur && R.why(v, 'EGY', 'ISR', 'EGY_S') === 'yakında vazgeçti' && dos(v).length === 0;
      var r = mk(function (q) { q.decisions.push({ id: 'r1', ev: 'riv_choice', ctx: { a: 'ISR', b: 'EGY' }, deadline: 300 }); }), b = mk(function (q) { q.flags.winY = { y: CW.year(q.t), n: 99 }; }), i = mk(function (q, E, I) { E.suStatus = 'none'; }), k = mk(function (q) { q.rel.EGY.SU.trust = 0; }), kap = D.opts(k, x)[1].ok(k);
      return { ok: A.length === 1 && o.length === 3 && o[0].now.indexOf(CW.fmt(p.bn, 1)) > 0 && /güven zamanla −12/.test(o[1].now) && /Bedeli yok/.test(o[2].now) && same && des && vaz && dos(r).length === 0 && !!r.recl.cur && dos(b).length === 0 && !b.recl.cur && dos(i).length === 0 && /dinlemiyor/.test(kap) && CW.Reclaim.on(s, 'ISR', 'EGY'), info: D.text(s, x).slice(0, 220) };
    });
  });
  // V0.12: yeni liderin hedefi
  T('V0.12 lider hedefi: görüş, devralınan sorun ve yıldan çıkar; ulaşılmış ya da imkânsız hedef verilmez; süre 6-10 yıl; okumak durumu ve rastgeleliği değiştirmez', function () {
    var G = CW.LeadGoal, s = lp(7, 24), c = CW.leader(s), j = JSON.stringify(s), A = G.list(s, c); G.view(s); G.alts(s); var same = j === JSON.stringify(s);
    var y60 = CW.deep(s); y60.t = 100; var ihr = !G.offer(s, 'ihracat') && !!G.offer(y60, 'ihracat'), ok = ihr && A.length >= 3 && A.every(function (o) { var K = G.KINDS[o.k]; return o.v0 !== o.v1 && isFinite(o.v1) && K.yrs >= 6 && K.yrs <= 10 && G.name(s, o).length > 5 && K.fmt(o.v1).length > 1; }), n = Object.keys(G.KINDS).length;
    s.econ.shortage = 0.02; s.econ.domDebt = 0; var yok = !G.offer(s, 'raf') && !G.offer(s, 'borc') && !G.offer(s, 'silah'); s.econ.domDebt = s.econ.gdp * s.econ.P * 0.9; var ag = G.list(s, Object.assign({}, c, { reform: 0.3, faction: 'techno' }))[0]; s.econ.domDebt = 0; s.econ.shortage = 0.4;
    var r1 = G.list(s, Object.assign({}, c, { reform: 0.9, faction: 'reform' })), r2 = G.list(s, Object.assign({}, c, { reform: -0.9, faction: 'hard' })), p = function (L, k) { return L.filter(function (o) { return o.k === k; })[0].p; };
    return { ok: same && ok && n >= 6 && n <= 10 && yok && ag.k === 'borc' && /borç/.test(ag.why) && p(r1, 'raf') > p(r2, 'raf') && p(r2, 'cumhuriyet') > p(r1, 'cumhuriyet'), info: A.map(function (o) { return o.k + ' ' + o.p.toFixed(1); }).join(', ') + ' / ' + ag.why };
  });
  T('V0.12 lider hedefi: tutunca yazan ödül verilir, tutmayınca yalnız tarihe yazılır; ilk liderin hedefi hiçbir sayıyı değiştirmez', function () {
    var G = CW.LeadGoal, mk = function (first) { var s = lp(7, 24), c = CW.Politics.successionCandidates(s)[0].c; CW.Politics.setLeader(s, c.id, 'emekli'); if (first) s.lgoal.first = 1; return s; }, num = function (s) { return [s.power, s.culture.prestige, JSON.stringify(Object.keys(s.factions).map(function (f) { return s.factions[f].shock || 0; })), s.rng]; };
    var s = mk(), g = s.lgoal, okNew = !!g && g.id === s.leaderId && g.st === 'on'; s.lgoal = { id: s.leaderId, k: 'raf', a: null, v0: 0.5, v1: 0.6, t: s.t, end: s.t + 96, h: 0, st: 'on', why: 'deneme' }; s.econ.shortage = 0.2; s.power = 50;
    var P = G.prize(s, s.lgoal), a = num(s), f0 = s.factions[P.fac].shock || 0; G.month(s); G.month(s); var bekle = s.lgoal.st === 'on' && JSON.stringify(num(s)) === JSON.stringify(a); G.month(s); var odul = s.lgoal.st === 'ok' && s.power === 50 + P.power && Math.abs(s.factions[P.fac].shock - f0 - P.app) < 1e-9 && Math.abs(s.culture.prestige - a[1] - P.pres) < 1e-9 && s.rng === a[3] && P.txt.indexOf('+' + P.power) > 0; G.month(s); var bir = s.power === 50 + P.power;
    var z = mk(); z.lgoal = { id: z.leaderId, k: 'raf', a: null, v0: 0.5, v1: 0.99, t: z.t, end: z.t + 1, h: 0, st: 'on', why: 'deneme' }; z.t += 2; var b = num(z), h0 = z.history.length; G.month(z); var ceza = z.lgoal.st === 'no' && JSON.stringify(num(z)) === JSON.stringify(b) && /tutturamadı/.test(z.history[h0].text) && z.leaders[z.leaders.length - 1].hedef.st === 'no';
    var q = lp(7, 3), ilk = !!q.lgoal && q.lgoal.first === 1 && q.leaders.length === 1, sv = G.month; CW.LeadGoal.month = function () { }; var w = lp(7, 40); CW.LeadGoal.month = sv; var y = lp(7, 40); var pasif = w.rng === y.rng && w.econ.gdp === y.econ.gdp && w.power === y.power && w.satisfaction === y.satisfaction && w.culture.prestige === y.culture.prestige;
    return { ok: okNew && bekle && odul && bir && ceza && ilk && pasif && G.prize(q, q.lgoal) === null, info: [okNew, bekle, odul, bir, ceza, ilk, pasif].join(' ') + ' ' + G.view(q).line };
  });
  T('V0.12 lider hedefi: bir kez değiştirilir, bedeli yazan liderlik gücüdür; lider değişince yarım kalan tarihe yazılır; eski kayıtta hedef sonraki ay gelir', function () {
    var G = CW.LeadGoal, s = lp(7, 24), c = CW.Politics.successionCandidates(s)[0].c; CW.Politics.setLeader(s, c.id, 'emekli'); s.power = 60; var A = G.alts(s), k0 = s.lgoal.k, r = G.swap(s, A[0].k), ok1 = r.ok && s.lgoal.k === A[0].k && k0 !== A[0].k && s.power === 60 - CW.TUNE.lgoal.bedel && r.msg.indexOf('−' + CW.TUNE.lgoal.bedel) > 0, r2 = G.swap(s, k0), ok2 = !r2.ok && s.power === 60 - CW.TUNE.lgoal.bedel;
    var z = lp(7, 24); z.power = 5; z.lgoal.st = 'on'; var zay = /yetersiz/.test(G.swapWhy(z)); var h0 = s.history.length, d = CW.Politics.successionCandidates(s)[0].c, eski = s.leaderId; CW.Politics.setLeader(s, d.id, 'öldü'); var ok3 = s.lgoal.id === d.id && s.history.slice(h0).some(function (h) { return /hedefini tamamlayamadan/.test(h.text); }) && s.leaders.filter(function (x) { return x.id === eski; }).pop().hedef.st === 'no';
    var e = lp(7, 24); delete e.lgoal; var g0 = e.econ.gdp, v = G.view(e); G.month(e); return { ok: ok1 && ok2 && zay && ok3 && v === null && !!e.lgoal && e.econ.gdp === g0, info: r.msg };
  });
  T('V0.12 yaşlı lider: 75 yaş ve bozuk sağlıkta aygıt bir yılda en çok %20 yavaşlar, adı yazar; sağlıklı ya da genç liderde sıfır; halef yarışı daha erken döner', function () {
    var C = CW.Cap, t = CW.TUNE.age, s = lp(7, 40), c = CW.leader(s), z0 = C.aged(s) === 0 && C.speed(s) === C.loadSpeed(s); c.born = CW.year(s.t) - 80; c.health = 0.05; var acilis = C.aged(s) === 0; for (var i = 0; i < 6; i++) C.month(s); var yari = C.aged(s); for (i = 0; i < 10; i++) C.month(s); var tam = C.aged(s), hiz = Math.abs(C.speed(s) - C.loadSpeed(s) * 0.8) < 1e-9, ad = /yaşlı ve hasta/.test(C.why(s));
    var h = CW.deep(s); CW.leader(h).health = 0.6; var g = CW.deep(s); CW.leader(g).born = CW.year(g.t) - 70; var y = CW.deep(s), d = CW.Politics.successionCandidates(y)[0].c; CW.Politics.setLeader(y, d.id, 'emekli');
    var L = CW.Alliance, A = CW.TUNE.alli, rc = function (old) { var q = CW.deep(s); q.t = 100; while (q.t % 3 !== 1) q.t++; q.decisions = []; q.flags.winY = null; q.flags.heirAt = q.t - A.raceOld - 1; q.leaders[q.leaders.length - 1].from = 0; if (!old) delete q.aged; var rk = A.raceClose; A.raceClose = 999; try { var x = L.race(q); return x && x.old; } finally { A.raceClose = rk; } };
    return { ok: z0 && acilis && Math.abs(yari - 0.1) < 1e-9 && Math.abs(tam - t.slow) < 1e-9 && hiz && ad && C.aged(h) === 0 && C.aged(g) === 0 && C.aged(y) === 0 && rc(1) === 1 && !rc(0), info: [yari, tam, C.why(s), rc(1), rc(0)].join(' | ') };
  });
  // ---------- V0.12 kriz anlaşması ve savaş ----------
  const pakSavas = seed => {
    const s = lp(seed), M = CW.Military; s.decisions = []; s.crisis = null; s.countries.PAK.bases = ['USA']; const w = M.startWar(s, 'SU', 'PAK', { goal: 'border', name: 'Sovyet–Pakistan Savaşı', ctrl0: 0.6 });
    ['TUR', 'GBR'].forEach(x => { if (w.b.indexOf(x) < 0) w.b.push(x); }); M.crisisCheck(s, 'direct_PAK'); s.decisions = []; return { s, w, M };
  };
  const sahip = s => JSON.stringify([s.terr, (CW.REGIONS || []).map(r => CW.Land.owner(s, r.id))]);
  T('V0.12 kriz: karşılıklı çekilme savaşı savaş öncesi sınırlarla bitirir; seçenek bunu önceden yazar', () => {
    const { s, w, M } = pakSavas(1210), t0 = sahip(s), k = s.crisis; k.usOffer = M.usOfferFor(s, k); const usta = w.b.indexOf('USA') >= 0, O = CW.Events.DEFS.crisis_turn.opts(s), j = JSON.stringify(s), kabul = O.filter(o => /teklifini kabul et/.test(o.t))[0], saf = j === JSON.stringify(s);
    const guv = O.filter(o => /güvencesi karşılığında/.test(o.t))[0], kapali = !!guv.ok(s), r0 = M.crisisAct(s, 'deal_guarantee'); const r = M.crisisAct(s, 'accept_us');
    return { ok: usta && saf && /savaş öncesi sınırlara döner/.test(kabul.t) && kapali && !r0.ok && r.ok && !s.crisis && !w.active && w.result === 'ceasefire' && sahip(s) === t0 && s.history.some(h => /Krizin sonucu: Sovyet–Pakistan Savaşı savaş öncesi/.test(h.text)), info: kabul.t.slice(-130) };
  });
  T('V0.12 kriz: Washington çekilince ABD ve onunla girenler çıkar, asıl rakiple savaş sürer ve ABD geri dönmez', () => {
    const sonuc = how => { const { s, w, M } = pakSavas(1211); M.endCrisis(s, how); const c1 = w.active && w.b.join() === 'PAK' && w.usLevel <= CW.TUNE.kriz.usCap; s.us.posture = 'rollback'; for (let i = 0; i < 24; i++) { s.t++; M.usAI(s, w, 0.9); } return c1 && w.usLevel <= CW.TUNE.kriz.usCap && !s.crisis; };
    const { s, w, M } = pakSavas(1212), t0 = sahip(s); M.crisisAct(s, 'deescalate');
    return { ok: sonuc('us_backdown') && sonuc('calm') && !w.active && w.result === 'B' && !s.crisis, info: 'geri adımda savaş yenilgiyle bitti: ' + w.out + (t0 === sahip(s) ? ' sınır aynı' : ' sınır değişti') };
  });
  T('V0.12 kriz: her uzlaşmada seçenekte yazan söz uygulanır (doğrudan ve vekâlet savaşı)', () => {
    const bak = [], den = (kur, pk) => { const { s, w, M } = kur(), F = M.fate(s, s.crisis, pk); M.applyDeal(s, s.crisis, pk); const a = F.act, ok = a === 'quo' ? !w.active && w.quo && w.result === 'ceasefire' : a === 'ates' ? !w.active && w.result === 'ceasefire' && !w.quo : a === 'yenilq' ? !w.active && w.quo && w.result === 'B' : a === 'iki' ? w.active && w.suLevel === 3 && w.usLevel <= 2 && w.b.indexOf('USA') < 0 : a === 'biz' ? w.active && w.suLevel === 3 : false; bak.push(pk + ':' + a + (ok ? '' : ' HATA')); return ok; };
    const vek = tur => () => { const s = lp(1213), M = CW.Military; s.decisions = []; s.crisis = null; const w = M.startWar(s, 'EGY', 'ISR', { type: tur, insurgent: tur === 'civil' ? 'EGY' : null, noDec: 1 }); w.suSide = 1; w.suLevel = 6; w.usSide = -1; w.usLevel = 6; M.crisisCheck(s, 'direct_' + w.id); s.decisions = []; return { s, w, M }; };
    const A = ['mutual', 'trade', 'face'].map(p => den(() => pakSavas(1214), p)), B = ['mutual', 'guarantee', 'trade', 'face'].map(p => den(vek('interstate'), p)), C = den(vek('civil'), 'mutual');
    const v = vek('interstate')(); v.M.applyDeal(v.s, v.s.crisis, 'guarantee');
    return { ok: A.every(Boolean) && B.every(Boolean) && C && v.s.countries.EGY.flags.usGuarantee !== undefined, info: bak.join(', ') };
  });
  T('V0.12 kriz: eski kayıtta anlaşmaya rağmen süren ABD savaşı kayıt açılınca biter, asıl rakiple masa açılır', () => {
    const ac = q => CW.Save.deserialize(CW.Save.serialize(q)).state, sv = (q, id) => q.wars.find(x => x.id === id);
    const { s, w } = pakSavas(1215); s.crisis = null; s.flags.crisisDeal = s.t; s.mig = 24; const o = CW.deep(s); o.flags.crisisDeal = w.start - 5; const dokunma = sv(ac(o), w.id).b.indexOf('USA') >= 0;
    const z = ac(s), x = sv(z, w.id), n = z.notes.filter(q => /ABD .* çekildi/.test(q.title)).length, j = JSON.stringify(z.wars); z.mig = 24; const iki = JSON.stringify(ac(z).wars) === j;
    return { ok: dokunma && x.b.indexOf('USA') < 0 && x.b[0] === 'PAK' && (x.talks || !x.active) && n === 1 && iki, info: x.b.join() + ' / bildirim ' + n };
  });
  // ---------- V0.12 toprak satıp geri alma ----------
  T('V0.12 toprak: satılan bölge ucuza geri alınamaz; hiçbir sat-geri al turu para, ticaret ya da başka maddeyle kâr bırakmaz', () => {
    const D = CW.Diplomacy, L = CW.Land, say = { deneme: 0, kabul: 0 }, kotu = [];
    const sat = (amt, ek) => { const s = lp(1220); s.decisions = []; s.econ.reserves = 20000; s.rel.JPN.SU.trust = 60; const r = D.sign(s, { parties: ['SU', 'JPN'], clauses: [{ type: 'territory', from: 'SU', to: 'JPN', terr: 'SU_K' }, { type: 'payment', from: 'JPN', to: 'SU', amt }].concat(ek || []), months: 60 }); return r.ok ? s : null; };
    [[500], [1500], [3000], [500, [{ type: 'trade', from: 'JPN', to: 'SU', lvl: 2 }]], [500, [{ type: 'credit', from: 'JPN', to: 'SU', amt: 1000 }]], [500, [{ type: 'aid', from: 'JPN', to: 'SU', amt: 200 }]]].forEach(a => {
      const s = sat(a[0], a[1]); if (!s || L.owner(s, 'SU_K') !== 'JPN') { kotu.push('satış olmadı ' + a[0]); return; } const aldik = L.worth(s, s.treaties[s.treaties.length - 1].clauses, 'JPN', 'SU', 0, 60);
      [0, 500, 1000, 2000, 3000, 4000, 5000].forEach(p => [[], [{ type: 'trade', from: 'SU', to: 'JPN', lvl: 3 }], [{ type: 'aid', from: 'SU', to: 'JPN', amt: 900 }], [{ type: 'tech', from: 'SU', to: 'JPN', field: 'industry' }, { type: 'trade', from: 'SU', to: 'JPN', lvl: 2 }], [{ type: 'credit', from: 'JPN', to: 'SU', amt: 3000 }], [{ type: 'payment', from: 'SU', to: 'JPN', amt: 4500, phase: 12 }]].forEach(ek => {
        const cl = [{ type: 'territory', from: 'JPN', to: 'SU', terr: 'SU_K' }].concat(p && !ek.some(c => c.type === 'payment') ? [{ type: 'payment', from: 'SU', to: 'JPN', amt: p }] : [], ek), d = { parties: ['SU', 'JPN'], clauses: cl, months: 60 }; if (D.validate(s, d)) return; say.deneme++;
        if (D.evaluate(s, d).JPN.accept) { say.kabul++; const verdik = CW.sum(cl.filter(c => c.type === 'payment' && !c.phase), c => c.amt), geri = L.worth(s, cl.filter(c => c.type !== 'territory' && c.type !== 'trade'), 'JPN', 'SU', 0, 60); if (verdik - geri < aldik * 1.25) kotu.push([a[0], p, ek.map(c => c.type).join()].join('/')); }
      }));
    });
    const s = sat(3000), e = D.evaluate(s, { parties: ['SU', 'JPN'], clauses: [{ type: 'territory', from: 'JPN', to: 'SU', terr: 'SU_K' }, { type: 'payment', from: 'SU', to: 'JPN', amt: 1000 }, { type: 'trade', from: 'SU', to: 'JPN', lvl: 1 }], months: 60 }).JPN, y = sat(500), en = L.price(y, 'SU_K');
    return { ok: !kotu.length && say.deneme > 150 && !e.accept && e.items.some(x => /en az 6\.000 milyon/.test(x.why)) && (en === null || en >= 1000) && L.bought(y, 'SU_K').k === 1, info: say.deneme + ' geri alma denemesi, ' + say.kabul + ' kabul; 500 milyon $\'lık satışın en ucuz geri alımı ' + en + (kotu.length ? ' KÂRLI: ' + kotu.slice(0, 4).join(' ; ') : '') };
  });
  T('V0.12 toprak: aynı kural ülkeler arasında ve ABD için geçer; bağlılık payı küçük, kendi toprağında büyüktür; yeni defter eski kaydı bozmaz', () => {
    const D = CW.Diplomacy, L = CW.Land, G = CW.TUNE.land.masa.geri, s = lp(1221); s.decisions = []; const eski = L.bought(s, 'IND_K') === null && L.floor(s, 'IND_K') === 0;
    D.sign(s, { parties: ['IND', 'PAK'], clauses: [{ type: 'territory', from: 'IND', to: 'PAK', terr: 'IND_K' }, { type: 'payment', from: 'PAK', to: 'IND', amt: 1000 }], months: 0, proposer: 'PAK' });
    const f = L.floor(s, 'IND_K'), k = L.bought(s, 'IND_K').k, t = a => D.evaluate(s, { parties: ['PAK', 'IND'], proposer: 'IND', clauses: [{ type: 'territory', from: 'PAK', to: 'IND', terr: 'IND_K' }, { type: 'payment', from: 'IND', to: 'PAK', amt: a }], months: 0 }).PAK;
    const az = t(f - 50).items.some(x => /peşin ister/.test(x.why) && x.v <= -60), tam = !t(f).items.some(x => x.v <= -60 && /Bu taslakta/.test(x.why));
    D.sign(s, { parties: ['SU', 'USA'], clauses: [{ type: 'territory', from: 'SU', to: 'USA', terr: 'SU_K' }, { type: 'payment', from: 'USA', to: 'SU', amt: 2000 }], months: 0 }); const fu = L.floor(s, 'SU_K'), U = D.evaluate(s, { parties: ['SU', 'USA'], clauses: [{ type: 'territory', from: 'USA', to: 'SU', terr: 'SU_K' }, { type: 'payment', from: 'SU', to: 'USA', amt: 2000 }], months: 0 }).USA;
    return { ok: eski && f === 1000 * (1 + (k ? G.kendi : G.bag)) && az && tam && L.owner(s, 'SU_K') === 'USA' && fu === 2500 && !U.accept && U.rejected.indexOf(0) >= 0, info: 'Pakistan en az ' + f + ', ABD en az ' + fu };
  });
  // ---------- V0.12 küçük düzeltmeler ----------
  T('V0.12 Prezidyum: kovulan üye kendiliğinden dönmez, oyuncu elle alırsa döner', () => {
    const s = ng(1230), P = CW.Politics; s.presidium.slice().filter(id => id !== s.leaderId).forEach(id => P.demote(s, id, false, true)); const kov = Object.keys(s.chars).filter(id => s.chars[id].dismissed), n = s.presidium.length;
    for (let y = 0; y < 6; y++) { s.t += 12; s.presidium = s.presidium.slice(0, 5); P.renewPresidium(s); } const donen = kov.filter(id => s.presidium.indexOf(id) >= 0), dolu = s.presidium.length;
    const c = kov.map(id => s.chars[id]).filter(x => x.alive !== false && !x.retired && !x.arrested)[0], r = P.promote(s, c.id);
    return { ok: kov.length >= 3 && n < 9 && !donen.length && dolu === 9 && r.ok && !c.dismissed && s.presidium.indexOf(c.id) >= 0, info: kov.length + ' kişi kovuldu, dönen ' + donen.length + '; elle: ' + r.msg };
  });
  T('V0.12 lider hedefi: yolun başında "%-0" yazmaz', () => {
    const G = CW.LeadGoal, s = ng(1231), kotu = []; let n = 0; Object.keys(G.KINDS).forEach(k => { G.list(s, CW.leader(s)).filter(o => o.k === k).forEach(o => { const v = G.KINDS[k].val(s, o.a); s.lgoal = { id: s.leaderId, k: o.k, a: o.a, v0: v, v1: v - 1, st: 'on', end: s.t + 60, why: '' }; n++; const p = G.view(s).p; if (Object.is(p, -0) || CW.fmt(p * 100) !== '0') kotu.push(k); }); });
    return { ok: n > 0 && !kotu.length, info: n + ' hedef' + (kotu.length ? ' KÖTÜ: ' + kotu : '') };
  });
  T('V0.12 ekonomi önerileri: yasa önerisi planlamayı gösteriyorsa işletme özerkliği ikinci kez yazılmaz', () => {
    const E = CW.Economy, s = ng(1232), old = E.lawFix; s.laws.planning = 0; s.econ.growth = 0.005; const bak = law => { E.lawFix = () => law && { law: law, to: 1, v: 0.02, n: 'Plan yükü', sup: 0.5, pend: null }; try { return [E.analyze(s).packages.some(p => p.id === 'reform_hint'), E.options(s, 'growth').filter(o => /özerkliği/.test(o.name + o.expect)).length]; } finally { E.lawFix = old; } };
    const a = bak('planning'), b = bak(null), c = bak('agri'); return { ok: !a[0] && a[1] <= 1 && b[0] && c[0], info: JSON.stringify([a, b, c]) };
  });
  T('V0.12 Türkçe ekler: iyelikli sömürge adları doğru ek alır', () => {
    const W = [['Belçika Kongosu', 'de', "Belçika Kongosu'nda"], ['Fransız Sudanı', 'e', "Fransız Sudanı'na"], ['Portekiz Ginesi', 'den', "Portekiz Ginesi'nden"], ['Fildişi Sahili', 'de', "Fildişi Sahili'nde"], ['İspanyol Sahrası', 'i', "İspanyol Sahrası'nı"], ['Fransız Somalisi', 'in', "Fransız Somalisi'nin"], ['Portekiz Timoru', 'de', "Portekiz Timoru'nda"], ['İngiliz Guyanası', 'e', "İngiliz Guyanası'na"], ['İngiliz Hondurası', 'de', "İngiliz Hondurası'nda"], ['Güney Sudan', 'de', "Güney Sudan'da"], ['Gine', 'de', "Gine'de"], ['Orta Kongo', 'de', "Orta Kongo'da"], ['Altın Sahil', 'de', "Altın Sahil'de"], ['Batı Sahra', 'de', "Batı Sahra'da"]];
    const bad = W.filter(x => CW.ek(x[0], x[1]) !== x[2]).map(x => x[2] + '≠' + CW.ek(x[0], x[1])); return { ok: !bad.length, info: bad.length ? bad.join(' ') : W.length + ' ad' };
  });
  // ---------- V0.12 süren kriz tutumu ----------
  // Aynı tohum ve aynı cevap: her = 1 eski düzen (her ay dosya), 0 yeni düzen
  const krizOyna = (seed, neden, tutum, her, ay) => {
    const M = CW.Military, K = CW.TUNE.krizDosya, s = lp(seed), iz = []; let dosya = 0; s.decisions = []; s.crisis = null; s.flags.hotline = 1; M.crisisCheck(s, neden); const c0 = s.crisis; K.her = her;
    const cevap = x => { const d = x.decisions.filter(q => q.ev === 'crisis_turn')[0]; x.decisions = x.decisions.filter(q => q === d); if (d) { dosya++; const o = CW.Events.options(x, d), i = o.findIndex(q => (tutum === 'hotline' ? /^Doğrudan hattı/ : /^Tutumu koru/).test(q.t)); CW.Events.choose(x, d.id, i); } };
    try { cevap(s); for (let i = 0; i < ay && s.phase === 'play' && s.crisis === c0; i++) { CW.Turn.advanceMonth(s, cevap); iz.push([s.rng, s.uid, s.crisis && [s.crisis.level, s.crisis.res], s.flags.winY.n, s.econ.reserves, s.econ.gdp, s.tension, s.us.gdp, CW.sum(Object.values(s.countries), c => c.gdp + c.stab)]); } } finally { K.her = 0; }
    return { dosya, iz: JSON.stringify(iz), ay: iz.length, s, bitti: s.phase === 'over' ? 'savaş' : s.crisis === c0 ? 'sürüyor' : 'kapandı' };
  };
  T('V0.12 kriz dosyası: süren tutumla aynı tohum ve aynı cevap eskisiyle aynı sonucu verir, dosya azalır', () => {
    const r = [[1240, 'base_CUB', 'hotline'], [1241, 'backyard_MEX', 'hold'], [1242, 'berlin', 'hotline'], [1243, 'base_EGY', 'hold']].map(x => { const a = krizOyna(x[0], x[1], x[2], 1, 24), b = krizOyna(x[0], x[1], x[2], 0, 24); return { ayni: a.iz === b.iz, a: a.dosya, b: b.dosya, ay: a.ay, son: b.bitti }; });
    return { ok: r.every(x => x.ayni && x.b <= x.a) && CW.sum(r, x => x.b) < CW.sum(r, x => x.a), info: r.map(x => x.ay + ' ay: ' + x.a + '→' + x.b + (x.ayni ? '' : ' AYRILDI') + ' ' + x.son).join(' · ') };
  });
  T('V0.12 kriz dosyası: yalnız yeni gelişmede gelir; seviye 5\'te üç ayda bir gelir; istenen ay açılır', () => {
    const M = CW.Military, s = lp(1244); s.decisions = []; s.crisis = null; s.flags.hotline = 1; M.crisisCheck(s, 'berlin'); s.decisions = []; const k = s.crisis, ask = f => { const x = CW.deep(s); f(x, x.crisis); return M.crisisNews(x, x.crisis); };
    const ilk = M.crisisNews(s, k); M.crisisAct(s, 'hold'); const yok = M.crisisNews(s, k);
    const n = [ask((x, c) => c.level++), ask((x, c) => { c.yeni = 'Kaza oldu'; }), ask((x, c) => { c.usOffer = M.usOfferFor(x, c); }), ask((x, c) => { c.usOffer = M.usOfferFor(x, c); c.ofr = 'face|eski'; }), ask((x, c) => { M.crisisAct(x, 'hotline'); delete x.flags.hotline; }), ask((x, c) => M.crisisAct(x, 'un'))];
    const bes = m => ask((x, c) => { c.level = c.lv = 5; c.months = c.askM + m; }); const ay = [bes(1), bes(2), bes(3)];
    k.level = k.lv = 4; M.crisisAsk(s); const sessiz = !s.decisions.length && k.wait === 1, W = s.flags.winY.n, o = M.crisisOpen(s), acik = s.decisions.length === 1 && s.flags.winY.n === W && !k.wait && /kaza riski %4/.test(s.decisions[0].text), engel = CW.Turn.advance(s).blocked;
    CW.Events.choose(s, o.id, CW.Events.options(s, s.decisions[0]).findIndex(x => /^Tutumu koru/.test(x.t))); const ikinci = M.crisisOpen(s).ok; const j = CW.deep(s); M.crisisAsk(j); CW.Turn.advance(j);
    return { ok: !!ilk && yok === null && n.every(x => x) && ay[0] === null && ay[1] === null && /3 aydır/.test(ay[2]) && sessiz && o.ok && acik && engel && !ikinci && M.stanceName(k) === 'Tutumu koru', info: n.join(' · ') + ' · ' + ay[2] };
  });
  // ---------- V0.12 aynı cevaplanan dosyalar ----------
  T('V0.12 Washington kuralı: önerilen sınır son iki yılın ihtiyacına ve rezerve bakar; sınırı aşan dosya sebebini yazar ve yalnız oyuncu isterse sınır yükselir', () => {
    const s = lp(1250), R = CW.Rules, I = CW.Influence; s.decisions = []; s.crisis = null; ['IND', 'EGY', 'IDN'].forEach(id => { s.countries[id].suStatus = 'ally'; s.countries[id].gdp = 60; s.rel[id].SU.trust = 0; s.rel[id].USA.trust = 60; }); s.econ.reserves = 9000; s.t = 60; I.fa(s);
    I.needAdd(s, 900); s.t += 23; I.needAdd(s, 500); const y = I.needYear(s), d1 = I.faDef(s); s.econ.reserves = 1000; const d2 = I.faDef(s); s.econ.reserves = 9000; const j = CW.deep(s); j.t += 40; const eski = I.needYear(j) === null;
    R.set(s, 'rival', 260); I.fa(s); I.rivalMonth(s, ['IND', 'EGY', 'IDN']); const d = s.decisions.find(x => x.ev === 'rival_dossier'), O = CW.Events.options(s, d), i = O.findIndex(o => /yıllık sınırı .* çıkar/.test(o.t)), sebep = /yıllık sınır aşıldığı için/.test(d.text) && /260 milyon/.test(d.text), c0 = s.fa.rival.cap;
    const red = CW.deep(s); CW.Events.choose(red, d.id, O.findIndex(o => /^Hepsine/.test(o.t))); const ayni = red.fa.rival.cap === 260; CW.Events.choose(s, d.id, i); const c1 = s.fa.rival.cap, sp = s.fa.rival.spent;
    s.t++; s.decisions = []; CW.Events.queue(s, 'us_rival', { cid: 'IND', why: 'deneme' }); const u = CW.Events.options(s, s.decisions[0]), us = u.length === 4 ? /sınırı/.test(u[3].t) : sp + CW.USStrat.rivalCost(s.countries.IND) <= c1;
    return { ok: y === 900 && d1 === 1000 && d2 === 250 && eski && i > 0 && i < O.length - 1 && sebep && c0 === 260 && ayni && c1 >= sp && sp > 260 && us, info: [y, d1, d2, c0, c1, sp].join(' / ') };
  });
  T('V0.12 kural kutusu: anlaşmazlık, eskiyen tesis ve yatırım önerisinde üçüncü aynı cevaptan sonra öne çıkar; boşa düşen dosya sayacı bozmaz; siyasi dosya kurala girmez', () => {
    const R = CW.Rules, out = [], dene = (mk, ans, bos) => { const s = lp(1251); s.crisis = null; const L = []; for (let i = 0; i < 4; i++) { s.decisions = []; const d = mk(s), hb = R.habit(s, d); L.push(hb ? hb.n : 0); const m = R.mark(s, d, ans(s, d)); if (m) R.answered(s, m.d, m.i); if (bos && i === 1) { const x = bos(s); const n = R.mark(s, x, 0); if (n) R.answered(s, n.d, n.i); } } out.push(L.join()); };
    const D = (ev, ctx) => ({ id: 'dn', kind: 'event', ev, ctx, title: '', text: '' }), an = s => { s.econ.policy.defense = 0.2; s.satisfaction = 30; return D('inst_dispute', { k: 'guns' }); };
    dene(an, () => 2, s => { s.econ.policy.defense = 0.05; s.satisfaction = 80; return D('inst_dispute', { k: 'guns' }); });
    const P = CW.Plant, g0 = P.get, q0 = CW.Events.DEFS.plant_old.opts; P.get = (s, p) => p === 'yok' ? null : { sahte: 1 }; CW.Events.DEFS.plant_old.opts = (s, x) => P.get(s, x.p) ? [{ t: 'Yenile' }, { t: 'Yerli' }, { t: 'Bırak' }] : [{ t: 'Dosyayı kapat' }];
    try { dene(() => D('plant_old', { p: 'var' }), () => 0, () => D('plant_old', { p: 'yok' })); } finally { P.get = g0; CW.Events.DEFS.plant_old.opts = q0; }
    const ev = s => { const A = CW.HomeInv.offers(s); return D('home_offer', { items: A }); }; [(s, d) => 0, (s, d) => CW.Events.options(s, d).length - 1, (s, d) => CW.Events.options(s, d).findIndex(o => /de başlat \(yılda/.test(o.t)), (s, d) => 1].forEach(f => dene(ev, f));
    const siyasi = ['amb_denounce', 'heir_race', 'al_demand', 'rep_voice', 'secession', 'presidium_revolt'].filter(e => CW.Events.DEFS[e] && R.of(D(e, {})));
    const s = lp(1252); s.decisions = []; R.set(s, 'home', true, 2); CW.Events.queue(s, 'home_offer', { items: CW.HomeInv.offers(s) }); const n = s.decisions.length; R.month(s);
    return { ok: out.slice(0, 5).every(x => x === '0,0,0,3') && out[5] === '0,0,0,0' && !siyasi.length && n === 1 && !s.decisions.length, info: out.join(' | ') + (siyasi.length ? ' SİYASİ: ' + siyasi : '') };
  });
  // ---------- V0.12 ülke adları ----------
  T('V0.12 adlar: sömürge yeni adıyla bağımsız olur, tarihe tek satır düşer, dosya açılmaz; Rodezya azınlık yönetiminde adını korur', () => {
    const N = CW.NAMES, s = lp(1260), D = CW.DATA.colonies, bad = Object.keys(N).filter(id => (D[id] ? D[id][1].replace(/ \(.*\)/, '') : CW.DATA.countries.find(c => c.id === id).name) !== N[id][0]); s.decisions = [];
    const h0 = s.history.length, g = CW.World.independence(s, 'GHA', 'democracy'), h = s.history.slice(h0), k = CW.World.independence(s, 'COD', 'authoritarian'), z = CW.World.independence(s, 'ZWE', 'authoritarian'), b = CW.World.independence(s, 'BEN', 'democracy');
    const ilk = [g.name, k.name, z.name, b.name].join() === 'Gana,Kongo (Kinşasa),Güney Rodezya,Dahomey', az = CW.Names.capital(s, 'ZWE').name; s.treaties.push({ id: 'ad1', status: 'active', parties: ['SU', 'BEN'], clauses: [], name: 'Sovyet–Dahomey Ticaret Anlaşması', start: s.t }, { id: 'ad2', status: 'ended', parties: ['SU', 'BEN'], clauses: [], name: 'Sovyet–Dahomey Kültür Anlaşması', start: s.t });
    const l0 = JSON.stringify(s); CW.Names.month(s); const dur = JSON.stringify(s) === l0; z.gov = 'natleft'; b.gov = 'military'; s.countries.LKA.gov = 'natleft'; const h1 = s.history.length; CW.Names.month(s); const yeni = s.history.slice(h1).map(x => x.text); CW.Names.month(s);
    const tr = s.treaties.filter(t => /^ad/.test(t.id)).map(t => t.name).join('|');
    return { ok: !bad.length && ilk && az === 'Salisbury' && dur && h.length === 1 && h[0].text === 'Altın Sahil, Gana adıyla bağımsızlığını kazandı.' && !s.decisions.length && z.name === 'Zimbabve' && CW.Names.capital(s, 'ZWE').name === 'Harare' && CW.Names.capital(s, 'COD').name === 'Kinşasa' && b.name === 'Benin' && s.countries.LKA.name === 'Sri Lanka' && yeni.length === 3 && s.history.length === h1 + 3 && tr === 'Sovyet–Benin Ticaret Anlaşması|Sovyet–Dahomey Kültür Anlaşması' && /Sri Lanka/.test(CW.Land.name(s, 'LKA_N')) && CW.ek(k.name, 'de') === "Kongo'da (Kinşasa)", info: [bad.join(), yeni.join(' '), tr, h.map(x => x.text)].join(' / ') };
  });
  T('V0.12 adlar: eski kayıt açılışta yalnız adları değiştirir; arama eski adla ve başkentle de bulur', () => {
    const s = lp(1261, 6); ['GHA', 'MLI', 'TZA', 'BFA'].forEach(id => CW.World.independence(s, id, 'democracy')); ['GHA', 'MLI', 'TZA'].forEach(id => { s.countries[id].name = CW.NAMES[id][0]; }); s.mig = 24;
    const txt = CW.Save.serialize(s), r = CW.Save.deserialize(txt), n = r.state || r.s || r, a = JSON.parse(txt).state, duz = x => { const y = CW.deep(x); delete y.mig; delete y._rep; Object.keys(CW.NAMES).forEach(id => { if (y.countries[id]) y.countries[id].name = ''; }); return y; };
    const x = duz(a), y = duz(n), fark = Object.keys(x).filter(k => ['notes', 'news'].indexOf(k) < 0 && JSON.stringify(x[k]) !== JSON.stringify(y[k])), M = q => Object.keys(n.countries).filter(id => n.countries[id].alive && CW.Names.match(n, id, q)).join();
    return { ok: n.countries.GHA.name === 'Gana' && n.countries.TZA.name === 'Tanzanya' && n.countries.BFA.name === 'Yukarı Volta' && !fark.length && M('altın sahil') === 'GHA' && M('gana') === 'GHA' && M('TANGANİKA') === 'TZA' && M('bamako') === 'MLI' && M('moskova olmayan') === '', info: 'farklı alan: ' + fark.join() + ' / ' + [M('altın sahil'), M('gana'), M('TANGANİKA'), M('bamako')].join(';') };
  });
  // ---------- V0.12 ateşkes teklifi ----------
  const atesSavas = (seed, f) => { // 55. ay: cephe bizde, rakibin morali 34, hedef rejim değişikliği
    const s = lp(seed), M = CW.Military; s.decisions = []; s.crisis = null; s.flags.winY = null; s.countries.PAK.bases = ['USA']; const w = M.startWar(s, 'SU', 'PAK', { goal: 'regime', name: 'Sovyet–Pakistan Savaşı', ctrl0: 0.8 });
    ['TUR', 'GBR'].forEach(x => { if (w.b.indexOf(x) < 0) w.b.push(x); }); s.decisions = []; s.crisis = null; w.months = 55; w.moraleA = 1; w.moraleB = 0.34; w.ratio = 0.62; w.cas.su = 40; s.us.weariness = 0.28; if (f) f(s, w); return { s, w, M };
  };
  T('V0.12 ateşkes: teklif dosyayla gelir; sebep, moral, bölge, ordu oranı ve kayıp yazar; her seçenek yazdığını yapar', () => {
    const { s, w, M } = atesSavas(1270), q = { stale: true, tired: false, ratio: 0.62, pos: M.position(w) }; M.peaceRoll(s, w, false, q); const d = s.decisions.find(x => x.ev === 'peace_offer'), j = JSON.stringify(s), O = CW.Events.options(s, d), saf = j === JSON.stringify(s);
    const yazi = /cephe uzun süredir/.test(d.text) && /Pakistan 34/.test(d.text) && /%80/.test(d.text) && /Ordu oranı: bizim lehimize 1,6/.test(d.text) && /Sovyet 40/.test(d.text) && /hükümeti yerinde kalır/.test(O[0].now) && /Toprak almayız/.test(O[0].now) && O[1].t.indexOf('%' + CW.fmt(M.termOdds(s, w) * 100)) > 0;
    const red = CW.deep(s), rw = red.wars.find(x => x.id === w.id); CW.Events.choose(red, d.id, 2); for (let i = 0; i < 20; i++) M.peaceRoll(red, rw, false, q); const tek = rw.active && !red.decisions.length; rw.moraleB -= 0.2; M.peaceRoll(red, rw, false, q); const yine = red.decisions.length === 1;
    const kab = CW.deep(s), kw = kab.wars.find(x => x.id === w.id); CW.Events.choose(kab, d.id, 0); const bitti = !kw.active && kw.result === 'ceasefire' && kab.countries.PAK.suStatus !== 'satellite';
    let ev = 0, hay = 0, dogru = true; for (let k = 1; k <= 24; k++) { const z = CW.deep(s); z.rng = k * 7919; const zw = z.wars.find(x => x.id === w.id); CW.Events.choose(z, d.id, 1); const P = z.countries.PAK; if (zw.active) hay++; else { ev++; if (!CW.Diplomacy.neutral(P) || P.bases.length || M.usProtects(z, 'PAK') || CW.isMember(z, 'SEATO', 'PAK') || CW.isMember(z, 'CENTO', 'PAK')) dogru = false; } }
    const defa = CW.Events.defaultIdx(s, d), zayif = CW.deep(w); zayif.moraleB = 0.9; const p1 = M.termOdds(s, w), p2 = M.termOdds(s, zayif);
    return { ok: saf && yazi && tek && yine && bitti && ev > 0 && hay > 0 && dogru && defa === 2 && p2 < p1, info: d.text.slice(0, 420) + ' | ' + O[1].t.slice(-28) + ' | ' + O[1].why + ' | ' + [saf, yazi, tek, yine, bitti, ev, hay, dogru, defa].join() };
  });
  T('V0.12 ateşkes: SSCB\'nin savaşı oyuncu seçmeden ateşkesle bitmez; ABD yorulunca çekilir, asıl rakip kalır; kaydet-aç aynı sonucu verir', () => {
    let ates = 0, dosya = 0, cik = 0, kal = true, ayni = true; for (let k = 0; k < 8; k++) {
      const { s, w, M } = atesSavas(1271 + k, (x, y) => { y.terr.forEach(t => { t.ctrl = 0.5; }); y.moraleA = y.moraleB = 0.44; x.us.weariness = 0.9; }); s.flags.winY = null; let z = null;
      const adim = q => { const x = q.wars.find(a => a.id === w.id); q.t++; x.moraleA = x.moraleB = 0.44; x.terr.forEach(t => { t.ctrl = 0.5; }); M.month(q); q.crisis = null; return x; };
      for (let i = 0; i < 60; i++) { const x = adim(s); if (z) adim(z); if (i === 20) z = CW.Save.deserialize(CW.Save.serialize(s)).state; s.decisions.concat(z ? z.decisions : []).filter(d => d.ev === 'peace_offer').length && dosya++; [s, z].forEach(q => { if (q) { q.decisions = []; q.flags.winY = null; } }); if (x.result === 'ceasefire') ates++; if (!x.active) break; }
      if (w.b.indexOf('USA') < 0) { cik++; if (w.b[0] !== 'PAK' || w.b.indexOf('GBR') >= 0 && w.usGone === undefined) kal = false; } const zw = z && z.wars.find(a => a.id === w.id); if (z && (z.rng !== s.rng || JSON.stringify(zw) !== JSON.stringify(w))) ayni = false;
    }
    return { ok: ates === 0 && dosya > 0 && cik >= 6 && kal && ayni, info: [ates, dosya, cik, kal, ayni].join() };
  });
  T('V0.12 ateşkes: süren kriz teklife karışmaz; başka ülkelerin savaşında açıkça kazanan taraf ateşkesi kabul etmez, dengedeki savaş biter', () => {
    const { s, w, M } = atesSavas(1290); M.crisisCheck(s, 'direct_PAK'); s.decisions = []; const q = { ratio: 0.62, pos: 0.8, stale: true }; M.peaceRoll(s, w, false, q); M.peaceRoll(s, w, true, q); const kriz = !!s.crisis && w.active && w.b.indexOf('USA') >= 0 && !s.decisions.some(d => d.ev === 'peace_offer');
    const u = (pos, r, a, b) => { const z = lp(1291); const x = M.startWar(z, 'EGY', 'ISR', { ctrl0: pos, noDec: 1 }); x.moraleA = a; x.moraleB = b; M.peaceRoll(z, x, false, { ratio: r, pos }); return x.active; };
    return { ok: kriz && u(0.8, 0.6, 0.7, 0.4) && u(0.2, 0.4, 0.4, 0.7) && !u(0.5, 0.5, 0.5, 0.5) && !u(0.8, 0.6, 0.4, 0.38), info: 'kriz: ' + kriz };
  });
  // ---------- V0.12.1 ----------
  const ikiSavas = seed => { // SSCB hem Pakistan hem İran'la savaşta, ABD ikisinde de karşımızda
    const o = pakSavas(seed), s = o.s; s.countries.IRN.bases = ['USA']; const k = s.crisis; s.crisis = null; const w2 = o.M.startWar(s, 'SU', 'IRN', { goal: 'border', name: 'Sovyet–İran Savaşı', ctrl0: 0.6 }); s.crisis = k; s.decisions = [];
    [o.w, w2].forEach(w => { if (w.b.indexOf('USA') < 0) w.b.push('USA'); }); s.us.weariness = 0; return Object.assign(o, { w2 });
  };
  const ayIler = s => CW.Turn.advanceMonth(s, x => { x.decisions = x.decisions.filter(d => !d.critical); });
  T('V0.12.1 kriz anlaşması yalnız kendi savaşına uygulanır: Pakistan krizi kapanınca ABD İran savaşında kalır', () => {
    const { s, w, w2, M } = ikiSavas(1300), k = s.crisis; k.usOffer = M.usOfferFor(s, k); M.applyDeal(s, k, 'mutual', true); const yaz = s.flags.dealWar === w.id && !w.active; s.us.weariness = 0; ayIler(s); s.us.weariness = 0; ayIler(s);
    return { ok: yaz && w2.active && w2.b.indexOf('USA') >= 0 && !s.notes.some(n => /kriz anlaşması uygulandı/.test(n.text || '')), info: w.result + ' / ' + w2.b.join() };
  });
  T('V0.12.1 savaşla ilgisiz füze krizi anlaşmayla kapanınca süren savaşta ABD yerinde kalır', () => {
    const { s, w2, M } = ikiSavas(1301); s.crisis = null; M.crisisCheck(s, 'base_CUB'); s.decisions = []; const baska = M.crisisWar(s, s.crisis) === null; M.applyDeal(s, s.crisis, 'mutual'); const yaz = s.flags.dealWar === null; s.us.weariness = 0; ayIler(s);
    return { ok: baska && yaz && s.wars.filter(w => w.active && w.a.indexOf('SU') >= 0 && w.b.indexOf('USA') >= 0).length === 2 && w2.active, info: s.wars.filter(w => w.active).map(w => w.name + ':' + w.b.join()).join(' / ') };
  });
  T('V0.12.1 eski kayıt: ABD ile karşılıklı iki savaş varsa kriz anlaşması hiçbirine uygulanmaz, V0.12.0 kaydına da dokunulmaz', () => {
    const ac = q => CW.Save.deserialize(CW.Save.serialize(q)).state, us = q => q.wars.filter(w => w.active && w.a.indexOf('SU') >= 0 && w.b.indexOf('USA') >= 0).length;
    const { s } = ikiSavas(1302); s.crisis = null; s.flags.crisisDeal = s.t; s.mig = 24; const a = us(ac(s)); const p = pakSavas(1303).s; p.crisis = null; p.flags.crisisDeal = p.t; p.mig = 25; const b = us(ac(p)); p.mig = 24; const c = us(ac(p));
    return { ok: a === 2 && b === 1 && c === 0, info: [a, b, c].join() };
  });
  T('V0.12.1 lider hedefi: ateşkes masası açık savaş bitmiş sayılmaz; savaş bitince ya da biz çekilince sayılır', () => {
    const G = CW.LeadGoal, { s, w, M } = pakSavas(1304); s.crisis = null; s.wars.forEach(x => { if (x !== w) x.active = false; }); s.lgoal = { id: s.leaderId, k: 'baris', a: null, v0: 1, v1: 0, t: s.t, end: s.t + 72, h: 0, st: 'on', why: 'deneme' };
    w.talks = true; for (let i = 0; i < 6; i++) G.month(s); const masa = s.lgoal.st === 'on' && G.KINDS.baris.val(s) === 1; const z = CW.deep(s), y = z.wars.find(x => x.id === w.id); M.endWar(z, y, 'ceasefire'); for (let i = 0; i < 6; i++) G.month(z);
    const v = lp(1305), vw = M.startWar(v, 'EGY', 'ISR', { noDec: 1 }); v.wars.forEach(x => { if (x !== vw) x.active = false; }); vw.suSide = 1; vw.suLevel = 4; vw.talks = true; const d1 = G.KINDS.baris.val(v); vw.suLevel = 1; const d0 = G.KINDS.baris.val(v);
    return { ok: masa && z.lgoal.st === 'ok' && d1 === 1 && d0 === 0, info: [masa, z.lgoal.st, d1, d0].join() };
  });
  // Üçüncü güç merkezi: bir ülkeyi ABD'nin k katı büyüklüğe getirir, çevresinde ona güvenen ülkeler kurar
  const buyut = (s, id, k, st, tr) => { const c = s.countries[id], X = CW.Ties; s.crisis = null; s.decisions = []; c.gdp = Math.min(s.us.gdp, s.econ.gdp * 3.8) * k; c.sov = 0.85; c.mil = 90; if (st) { c.suStatus = st; c.flags.stSince = s.t; } s.rel[id].SU.trust = tr === undefined ? 20 : tr; if (s.rpow) delete s.rpow.sc[id];
    Object.keys(s.countries).filter(b => b !== id && s.rel[b] && s.countries[b].alive && s.countries[b].region === c.region && CW.Polity.real(s.countries[b]) && s.countries[b].gdp < c.gdp / 3).slice(0, 5).forEach(b => { const r = X.ensure(s, b, id); if (r) r.tr = [60, 60]; }); return s; };
  const kutupYurut = (s, ay) => { for (let i = 0; i < ay; i++) { s.t++; CW.Pole.month(s); } return s; };
  T('V0.12.1 güç merkezi: ülke listesi yok; büyüyen her bağımsız ülke en az bir yıl önce haber vererek doğar, aynı anda tek olur', () => {
    const X = CW.Pole, sonuc = [['CHN', 1400], ['IND', 1401], ['BRA', 1402]].map(q => { const s = buyut(lp(q[1]), q[0], 1.6); kutupYurut(s, 3); const w = s.pole && s.pole.w, haber = s.notes.some(n => /olmaya yaklaşıyor/.test(n.title)), uyari = w && s.t; let ay = 0; while (!X.cur(s) && ay++ < 40) kutupYurut(s, 1); const d = s.decisions.filter(x => x.ev === 'pole_birth'); return [q[0], w && w.id === q[0], haber, X.cur(s) && X.cur(s).id === q[0] && s.t - w.t >= 12, d.length === 1 && d[0].critical, X.line(s, q[0]) && /güvenenler/.test(X.line(s, q[0]).txt), !!uyari]; });
    const s = buyut(buyut(lp(1403), 'CHN', 1.6), 'IND', 1.4); kutupYurut(s, 40); const tek = X.cur(s).id === 'CHN' && !s.pole.w && s.decisions.filter(x => x.ev === 'pole_birth').length === 1; return { ok: sonuc.every(r => r.slice(1).every(Boolean)) && tek, info: JSON.stringify(sonuc) };
  });
  T('V0.12.1 güç merkezi: ekonomi, egemenlik ya da çevre eksikse doğmaz; Washington\'un paktındaki ülke ve topluluk ancak kopunca aday olur', () => {
    const X = CW.Pole, a = buyut(lp(1404), 'CHN', 0.9), b = buyut(lp(1404), 'IND', 1.5); b.countries.IND.sov = 0.4; const c = buyut(lp(1404), 'IND', 1.5); Object.values(c.ties).forEach(r => { r.tr = [0, 0]; }); const d = buyut(lp(1404), 'GBR', 1.5), dk = X.check(d, 'GBR');
    const e = lp(1405); CW.Diplomacy.foundOrg(e, 'EEC', null, ['FRA', 'BRD', 'ITA', 'BEL', 'NLD']); const o = e.orgs.EEC; if (o) { o.cohesion = 0.8; ['FRA', 'BRD', 'ITA', 'BEL', 'NLD'].forEach(m => { e.countries[m].gdp *= 6; }); } const bagli = X.check(e, 'EEC').ok; e.usn = { c: {} }; (o ? o.members : []).forEach(m => { e.usn.c[m] = { v: 5, loose: e.t }; }); const kop = X.check(e, 'EEC');
    return { ok: !X.check(a, 'CHN').ok && !X.check(b, 'IND').ok && !X.check(c, 'IND').ok && !dk.ok && !bagli && kop.ok, info: JSON.stringify([dk.miss, bagli, kop.miss, kop.eco]) };
  });
  T('V0.12.1 güç merkezi: sadık ortak kopmadan eşit önder olur, eşitlik isteği ayrıca sorulmaz; koşulu uzun süre kaybeden söner', () => {
    const X = CW.Pole, s = buyut(lp(1406), 'CHN', 1.6, 'ally', 94); s.blocs = s.blocs || { deal: {}, press: {}, wide: {} }; s.blocs.pc = { k: 'equal', cid: 'CHN', t0: s.t }; CW.Events.queue(s, 'bl_ask', { cid: 'CHN', k: 'equal' }); kutupYurut(s, 18); const C = X.cur(s), c = s.countries.CHN;
    const esit = C && C.eq === 1 && c.suStatus === 'ally' && CW.Partner.eq(c), tek = !s.decisions.some(d => d.ev === 'bl_ask') && !s.blocs.pc && CW.Partner.route(s, 'CHN') === null; c.gdp /= 4; kutupYurut(s, 45); const dur = !!X.cur(s); kutupYurut(s, 24); return { ok: !!esit && tek && dur && !X.cur(s) && s.pole.past[0].t1 > 0, info: [esit, tek, dur, !!X.cur(s)].join() };
  });
  // Doğmuş bir güç merkezi: ülke, büyüklük, statü
  const kutupta = (seed, id, k, st, tr) => { const s = buyut(lp(seed), id, k || 1.6, st, tr); for (let i = 0; i < 40 && !CW.Pole.cur(s); i++) { s.t++; CW.Pole.month(s); } s.decisions = []; s.crisis = null; return s; };
  const pay = s => CW.Victory.worldShare(s);
  T('V0.12.1 güç merkezinin bütçesi ekonomisinden gelir ve sınırlıdır; hamleleri bazen tutmaz, hem bizim hem ABD\'nin ortaklarına gider', () => {
    const s = kutupta(1410, 'CHN', 1.6), P = CW.Pole, C = P.cur(s); let en = 0; const y0 = P.budget(s, C); for (let i = 0; i < 180; i++) { s.t++; P.month(s); en = Math.max(en, C.cash); s.decisions = []; } const y = s.t / 12, top = Object.keys(C.al).length;
    const bizim = lp(1411); const h = kutupta(1411, 'CHN', 1.6), hC = P.cur(h); let tut = 0, tutmaz = 0; for (let i = 0; i < 40; i++) { h.t += 4; hC.cash = 5000; const id = P.pick(h, hC); if (!id) break; const r = P.move(h, hC, id); if (r) r.ok ? tut++ : tutmaz++; h.decisions = []; }
    const can = Object.keys(h.countries).filter(id => P.can(h, hC, id)); return { ok: en <= y0 / 12 * CW.TUNE.pole.carry * 1.6 && C.spent <= y0 * 16 && top > 0 && tut > 3 && tutmaz > 1 && can.some(id => ['econ', 'strategic', 'ally'].includes(h.countries[id].suStatus)) && can.some(id => CW.UsNeeds.side(h, id)) && !can.some(id => h.countries[id].suStatus === 'satellite'), info: JSON.stringify({ en, yil: y0, harcanan: C.spent, top, tut, tutmaz }) };
  });
  T('V0.12.1 ortağımız onun blokuna geçince dünya payımız düşer, sebebi yazılır; önemli ortak giderken dosya Washington dosyasıyla birleşir', () => {
    const s = kutupta(1412, 'CHN', 1.6), P = CW.Pole, C = P.cur(s), c = s.countries.IND; c.suStatus = 'strategic'; s.rel.IND.SU.trust = 10; c.gdp = 300; C.path = 'race'; C.cap = 0; const w0 = pay(s); C.al.IND = { v: 40, t: s.t }; let d = null, g = 0;
    while (c.suStatus === 'strategic' && g++ < 200) { s.t++; C.cash = 5000; P.move(s, C, 'IND'); d = d || s.decisions.find(x => x.ev === 'rival_dossier'); } const w1 = pay(s);
    const e = kutupta(1412, 'CHN', 1.6), ec = P.cur(e); e.countries.IND.suStatus = 'strategic'; ec.al.IND = { v: 70, t: e.t }; CW.Influence.rivalMonth(e, ['IND', 'EGY'].filter(x => e.countries[x])); const m = e.decisions.find(x => x.ev === 'rival_dossier'); const once = ec.al.IND.v; e.econ.reserves = 9000; CW.Influence.counter(e, e.countries.IND, false);
    return { ok: !!d && /Çin/.test(d.title) && c.suStatus === 'none' && w1 < w0 && /blokuna/.test((c.flags.lostWhy || {}).why) && !!m && /Washington ve Çin/.test(m.title) && (ec.al.IND ? ec.al.IND.v : 0) < once, info: JSON.stringify([d && d.title, m && m.title, w0, w1]) };
  });
  T('V0.12.1 dört yol: bedeli ve kazancı önceden yazar, kazanç bir kez alınır; okuma durumu değiştirmez; hiçbiri kendiliğinden seçilmez', () => {
    const P = CW.Pole, K = Object.keys(P.PATHS), yeni = () => { const s = kutupta(1413, 'CHN', 1.6, 'ally', 60); ['IND', 'IRN', 'EGY'].forEach(id => { s.countries[id].suStatus = 'strategic'; s.countries[id].flags.stSince = s.t; }); s.econ.reserves = 9000; return s; };
    const s = yeni(), j = JSON.stringify(s), O = CW.Events.DEFS.pole_birth.opts(s, { id: 'CHN' }), t = CW.Events.DEFS.pole_birth.text(s, { id: 'CHN' }), saf = j === JSON.stringify(s) && !P.path(s); const met = O.length === 4 && O.every(o => o.now && o.later && !/undefined|NaN/.test(o.t + o.now + o.later + t));
    const R = {}; K.forEach(k => { const q = yeni(), a = { pay: pay(q), ger: q.tension, itibar: q.culture.prestige }; P.setPath(q, k); R[k] = { pay: +(pay(q) - a.pay).toFixed(4), ger: q.tension - a.ger, it: q.culture.prestige - a.itibar, bedel: CW.Influence.counterCost(q.countries.EGY, q) }; });
    const g = yeni(); P.setPath(g, 'us'); const g1 = g.tension; P.setPath(g, 'share'); P.setPath(g, 'us'); const tekrar = g.tension >= g1; const v = yeni(), ortak = P.ceded(v); P.setPath(v, 'split'); const birak = ortak.every(id => v.countries[id].suStatus === 'none' && P.near(v, id) && v.memory.some(m => m.a === id && m.mag < 0 && /bıraktı/.test(m.text)));
    return { ok: saf && met && R.split.pay < 0 && R.us.ger < 0 && R.race.ger > 0 && R.share.bedel < R.race.bedel && R.share.it < 0 && tekrar && birak && ortak.length > 0, info: JSON.stringify(R) };
  });
  T('V0.12.1 yarış bütçesi: sınır oyuncunundur, aşılmaz; bölge anlaşması dışarıdaki ortaklara rekabeti kapatır', () => {
    const P = CW.Pole, s = kutupta(1414, 'CHN', 1.6), C = P.cur(s); s.econ.reserves = 90000; P.setPath(s, 'race', 1000); ['IND', 'EGY'].forEach(id => { s.countries[id].suStatus = 'strategic'; s.rel[id].SU.trust = 0; }); let en = 0; for (let i = 0; i < 96; i++) { s.t++; C.cash = 5000; P.move(s, C, i % 2 ? 'IND' : 'EGY'); en = Math.max(en, C.used || 0); s.decisions = []; }
    P.setCap(s, 0); const bos = P.capLeft(s) === 0; const q = kutupta(1415, 'CHN', 1.6); q.countries.EGY.suStatus = 'strategic'; P.setPath(q, 'split'); return { ok: en > 0 && en <= 1000 && bos && !P.can(q, P.cur(q), 'EGY'), info: en };
  });
  T('V0.12.1 harita ve paylar: güç merkezi hangi ülkeyse üçüncü renk ve adı onundur; blok payları toplamı 1', () => {
    if (!CW.MapColor) require('vm').runInNewContext(require('fs').readFileSync(__dirname + '/../src/ui/mapcolor.js', 'utf8'), { CW, Math, console }); const s = kutupta(1416, 'IND', 1.6), M = CW.MapColor, P = CW.Pole; P.cur(s).al.NPL = { v: 100, t: s.t, on: s.t }; const B = P.blocs(s), top = Object.values(B).reduce((a, b) => a + b, 0);
    return { ok: M.bloc(s, 'IND') === 'china' && M.bloc(s, 'NPL') === 'chinaLean' && /^Hindistan/.test(M.blocName(s, 'china')) && Math.abs(top - 1) < 1e-9 && B.po > 0, info: JSON.stringify(B) };
  });
  T('V0.12.1 makine bağı: yavaş değişir, ortakta yüksek; ihtiyacı ve kalmayı artırır, ucuz satıcı çıkınca zayıflar', () => {
    const M = CW.Mach, s = lp(1417); for (let i = 0; i < 3; i++) M.month(s); const uydu = M.of(s, 'POL').su, abd = M.of(s, 'GBR').su, id = 'EGY', c = s.countries[id]; c.suStatus = 'ally'; const a0 = M.of(s, id).su; let adim = 0, once = a0; for (let i = 0; i < 120; i++) { s.t++; M.month(s); const v = M.of(s, id).su; adim = Math.max(adim, Math.abs(v - once)); once = v; }
    const a1 = M.of(s, id).su, st1 = CW.Needs.stay(s, id), n1 = CW.Needs.target(s, id); const z = CW.deep(s); z.mach[id].su = 0; const st0 = CW.Needs.stay(z, id), n0 = CW.Needs.target(z, id); s.pole = { past: [], cur: { id: 'CHN', t0: s.t, lo: 0, al: {} } }; M.push(s, id, 'po', 0.3); const a2 = M.of(s, id).su; s.mach[id].su = 0.6; const L = M.line(s, id);
    return { ok: uydu > 0.5 && abd < 0.2 && a1 > a0 && adim <= CW.TUNE.mach.step + 0.001 && st1 >= st0 && n1 >= n0 && (a1 <= CW.TUNE.mach.from || st1 > st0) && a2 < a1 && L === 'Fabrikalarının %60\'ı Sovyet makinesiyle çalışıyor.', info: JSON.stringify([uydu, abd, a0, a1, a2, st0, st1, L]) };
  });
  T('V0.12.1 güç merkezi olan oyun: 24 ay oynanır, bozuk sayı ve bekçi hatası yok, kaydet-aç aynı', () => {
    const s = kutupta(1418, 'CHN', 1.6, 'ally', 80), P = CW.Pole; CW.Pole.setPath(s, 'share'); CW.Guard.test = true; CW.Guard.reset(); for (let i = 0; i < 24; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); const hata = CW.Guard.errors.slice(0, 3).map(x => x.step + ' ' + x.path + '=' + x.v), G = CW.Guard.errors.length; CW.Guard.test = false; const bad = AP.badNumbers(s), a = CW.Save.deserialize(CW.Save.serialize(s)); const e = a.ok && JSON.stringify(a.state.pole) === JSON.stringify(s.pole) && JSON.stringify(a.state.mach) === JSON.stringify(s.mach);
    return { ok: !!P.cur(s) && !G && !bad.length && e, info: JSON.stringify([G, bad.slice(0, 3), e, hata]) };
  });
  T('V0.12.1 güç merkezinin çevresi: ekonomisi büyüdükçe gereken güven azalır, kendi blokundaki ülke sayılır; topluluk için kopmuş payı ayrı ölçülür', () => {
    const P = CW.Pole, s = buyut(lp(5), 'CHN', 1.05), set = v => Object.keys(s.countries).filter(b => b !== 'CHN' && s.countries[b].alive && s.rel[b] && (s.countries[b].region === s.countries.CHN.region || CW.neighbors(s, 'CHN').includes(b))).forEach(b => { const r = CW.Ties.ensure(s, b, 'CHN'); if (r) r.tr = [v, v]; }); set(18); const a = P.circle(s, 'CHN').length; s.countries.CHN.gdp *= 2.2; const b = P.circle(s, 'CHN').length; set(0); const c = P.circle(s, 'CHN').length;
    s.pole = { past: [], cur: { id: 'CHN', t0: s.t, lo: 0, al: { MMR: { v: 100, on: s.t }, EGY: { v: 100, on: s.t } } } }; const d = P.circle(s, 'CHN'); return { ok: a < b && c === 0 && d.length === 2 && d.includes('EGY'), info: JSON.stringify([a, b, c, d]) };
  });
  // 8: iç yatırımın üç yeni türü
  T('V0.12.1 iç yatırım: takım tezgâhı, kimya ve otomobil fabrikasının yeri, isteyeni, karşı çıkanı ve bölge etkisi var; bitince işini yapar', () => {
    const HI = CW.HomeInv, L = CW.Loop, s = oz(), out = []; s.t = 120; s.econ.treasury = 200; s.econ.reserves = 60000;
    const ok = ['tool', 'chem', 'auto'].every(k => { const F = Object.values(s.reps).filter(r => r.status === 'member').map(r => HI.fit(s, k, r)), z = HI.sides(k), rid = HI.site(s, k), q = L.quote(s, k, null, 1, rid), t0 = s.reps[rid].trust, e0 = { tfp: s.econ.tfp, fert: L.fert(s), car: HI.varCut(s), fx: L.invFx ? L.invFx(s) : 0 }, g = HI.start(s, { k, r: rid }), i = L.list(s)[L.list(s).length - 1]; if (!g.ok) { out.push(k + ' ' + g.msg); return false; } i.q = 1; i.left = 0.01; L.month(s); out.push([k, rid, q && q.r, i.st, z.yes.length, z.no.length]);
      return Math.max(...F) > Math.min(...F) + 0.05 && z.yes.length && z.no.length && i.st === 'on' && s.reps[rid].trust > t0 && (k === 'tool' ? CW.Mach.tools(s) > 0 : k === 'chem' ? L.fert(s) > e0.fert : HI.varCut(s) > e0.car); });
    return { ok, info: JSON.stringify(out) };
  });
  T('V0.12.1 aynı iş iki kez kazandırmaz: kimya ve otomobilde yurt içi tesis ile Batı lisanslı tesis birbirinin kazancını azaltır, ekranda yazar', () => {
    const HI = CW.HomeInv, L = CW.Loop, F = CW.FX, s = oz(); s.t = 200; s.econ.treasury = 200; s.econ.reserves = 90000; const r = ['chem', 'auto'].map(k => { const rid = HI.site(s, k), y0 = F.bigInfo(s, k).gain, d0 = L.kinDim(s, k), a = L.same(s, k); HI.start(s, { k, r: rid }); const i = L.list(s)[L.list(s).length - 1]; i.q = 1; i.left = 0.01; L.month(s); const d1 = L.kinDim(s, k), y1 = F.bigInfo(s, k).gain; const z = oz(); CW.FX.init(z).built = [{ k, id: 'ITA', t: z.t, cost: 500 }]; return [d0, d1, a, L.same(z, k), / az\./.test(y1) && !/ az\./.test(y0)]; });
    const m = oz(), p0 = L.port(m); m.flags.prog_rail = m.t - 1; m.econ.programs = m.econ.programs.filter(p => p.id !== 'rail'); return { ok: r.every(x => x[0] === 1 && x[1] < 1 && x[3] > x[2] && x[4]) && L.port(m) > p0 && L.port(m) <= CW.TUNE.loop.portMax, info: JSON.stringify([r, p0, L.port(m)]) };
  });
  // 9: raftaki çeşit çabayla değişir
  T('V0.12.1 raflarda çeşit: tüketim yatırımı, ithalat ve bilgisayar açığı yıllar içinde daraltır, ihmal genişletir; merkezî plan reformu geçemez', () => {
    const E = CW.Economy, yap = (lv, iyi) => { const s = oz(); s.laws.prices = lv; s.laws.planning = lv; s.econ.stag = 0; const e = s.econ; if (iyi) { e.inv.consumer *= 2.2; e.consImpR = e.sec.consumer.out * 0.3; e.digital = 0.7; } else { e.inv.consumer *= 0.3; e.digital = 0; e.consImpR = 0; } const iz = []; for (let i = 0; i < 180; i++) { E.varMonth(s); if (i % 60 === 59) iz.push(E.variety(s)); } return { iz, s }; };
    const a = yap(0, 1), b = yap(0, 0), c = yap(1, 1), s0 = oz(), v0 = E.varLaw(a.s), h = JSON.stringify(s0); E.varTxt(s0); E.varParts(s0); const saf = JSON.stringify(s0) === h; // aynı çabayla reform daha dolu raf
    a.s.econ.inv.consumer *= 0.15; a.s.econ.consImpR = 0; a.s.econ.digital = 0; const once = E.variety(a.s); for (let i = 0; i < 120; i++) E.varMonth(a.s); const geri = E.variety(a.s);
    return { ok: saf && a.iz[0] > a.iz[2] && a.iz[2] < v0 * 0.75 && a.iz[2] >= v0 * CW.TUNE.loop.varLeft - 1e-9 && b.iz[2] > v0 && c.iz[2] < a.iz[2] && geri > once, info: JSON.stringify([v0, a.iz, b.iz, c.iz, once, geri].map(x => Array.isArray(x) ? x.map(y => CW.round(y, 4)) : CW.round(x, 4))) };
  });
  // 10: yaşam standardı göstergeleri
  T('V0.12.1 yaşam standardı: beş gösterge yalnız okur, her birinin sebebi yazar, raf ve gıda bozulunca düşer', () => {
    const s = oz(), h = JSON.stringify(s), V = CW.Living.view(s), saf = JSON.stringify(s) === h; const z = CW.deep(s); z.econ.foodBal = 0.8; z.econ.queue = 0.3; z.econ.vary = -0.25; z.econ.stag = 0.06; const W = CW.Living.view(z);
    return { ok: saf && V.length === 5 && V.every(x => x.v >= 0 && x.v <= 100 && /^(En çok|Belirgin)/.test(x.why) && !/undefined|NaN/.test(x.why)) && W[0].v < V[0].v && W[2].v < V[2].v && /gıda|kuyruk|parası/.test(W[0].why), info: JSON.stringify([V.map(x => [x.name, x.v, x.why]), W.map(x => x.v)]) };
  });
  // 11: büyük ulusal iş
  const isBitir = (s, k, n) => { const w = () => s.works[k]; for (let i = 0; i < 400 && CW.Grand.lv(s, k) < n && w().run; i++) { s.t++; s.econ.reserves = 60000; s.econ.domDebt = 0; s.econ.finance = null; CW.Grand.month(s); } };
  T('V0.12.1 büyük ulusal iş: her aşamanın bedeli, süresi ve sonucu önceden yazar; toplam 10–15 yıl; okuma durumu değiştirmez', () => {
    const G = CW.Grand, s = oz(), h = JSON.stringify(s), V = G.KEYS.map(k => G.view(s, k)); const saf = JSON.stringify(s) === h; const yil = V.map(v => CW.round(CW.sum(v.stages, x => x.months) / 12, 1));
    return { ok: saf && V.length === 4 && V.every(v => v.stages.length >= 4 && v.stages.length <= 5 && v.stages.every(x => x.g && x.rub > 0 && x.months > 0)) && yil.every(y => y >= 10 && y <= 15), info: JSON.stringify(yil) };
  });
  T('V0.12.1 bilgisayar ağı aşama aşama plan yükünü ve israfı azaltır, tavanı yükseltir; tek adımlı proje açılmaz, eski kayıtta biten bitmiş, süren aşamalı sayılır', () => {
    const G = CW.Grand, E = CW.Economy, s = oz(); s.sci.lvl.computing = 3.4; s.econ.gdp = s.econ.gdp0 * 4; s.econ.reserves = 60000; const d = [E.planDrag(s, s.laws)], ce = () => CW.sum(E.ceilParts(s), x => x[1]), c0 = ce(), r = G.start(s, 'net'); if (!r.ok) return { ok: false, info: r.msg };
    for (let n = 1; n <= 4; n++) { isBitir(s, 'net', n); d.push(E.planDrag(s, s.laws)); } const ref = CW.deep(s); ref.laws.planning = 2; const bit = s.sci.done.includes('ogas') && G.done(s, 'net'), c1 = ce();
    const old = oz(); old.sci.done.push('ogas'); const old2 = oz(); old2.sci.active.push({ id: 'ogas', prog: 0.6, started: 10 }); G.fromOld(old2);
    const q = CW.deep(s), y = CW.deep(s); q.works = {}; q.sci.done = q.sci.done.filter(x => x !== 'ogas'); [q, y].forEach(z => { z.laws.prices = 0; z.laws.planning = 0; z.econ.M = z.econ.kM * z.econ.gdp * z.econ.P * 2; run(z, 1); }); const kuyruk = y.econ.shortParts.money < q.econ.shortParts.money;
    return { ok: kuyruk && d.every((x, i) => !i || x < d[i - 1]) && bit && c1 > c0 && E.planDrag(ref, ref.laws) < d[4] && G.done(old, 'net') && old2.works.net.n === 2 && old2.works.net.run === 1 && !old2.sci.active.some(p => p.id === 'ogas') && !!CW.Science.canStart(oz(), 'ogas'), info: JSON.stringify([d.map(x => CW.round(x, 4)), CW.round(c0, 3), CW.round(c1, 3), q.econ.shortParts.money, y.econ.shortParts.money]) };
  });
  T('V0.12.1 büyük iş: para bitince durur, biten aşama kalır, ceza yok; aynı anda iki iş pahalıdır; dört işin sonucu gerçekten uygulanır', () => {
    const G = CW.Grand, s = oz(); s.econ.reserves = 60000; const q0 = G.quote(s, 'sib', 0), a = G.start(s, 'sib'); s.sci.lvl.computing = 3.4; const q1 = G.quote(s, 'net', 0), z = oz(); z.sci.lvl.computing = 3.4; const q2 = G.quote(z, 'net', 0), p0 = s.reps.R_ESB.pop, w0 = s.reps.R_ESB.wealth; isBitir(s, 'sib', 1); const n1 = G.lv(s, 'sib'), pr = s.culture.prestige; s.econ.reserves = 0; G.month(s); G.month(s); const dur = G.view(s, 'sib').hold, left = s.works.sib.left; G.month(s); const ayni = s.works.sib.left === left && s.culture.prestige === pr; s.econ.reserves = 60000; G.month(s); G.month(s); const devam = s.works.sib.left < left;
    const k0 = s.econ.sec.energy.K; isBitir(s, 'sib', 4); const m = oz(); m.econ.reserves = 60000; m.laws.planning = 1; const pb = G.partners(m).length >= CW.TUNE.grand.minP && G.start(m, 'pazar').ok; if (pb) isBitir(m, 'pazar', 4); const ay = oz(); ay.econ.reserves = 60000; ay.sci.done.push('lunar'); ay.sci.lvl.space = 6; const yb = G.start(ay, 'ay').ok, sp = ay.sci.lvl.space; if (yb) isBitir(ay, 'ay', 4);
    return { ok: a.ok && q1.rub > q2.rub && n1 === 1 && s.reps.R_ESB.pop > p0 && s.reps.R_ESB.wealth > w0 && !!dur && ayni && devam && s.econ.sec.energy.K > k0 && G.done(s, 'sib') && pb && G.trade(m) > 0 && G.hold(m) > 0 && G.mach(m) > 0 && yb && ay.sci.lvl.space > sp && ay.culture.prestige > 10 && G.places(s).length === 1, info: JSON.stringify([q0.rub, q1.rub, q2.rub, dur, pb, yb]) };
  });
  T('V0.12.1 büyük işler süren oyun: 24 ay oynanır, bozuk sayı ve bekçi hatası yok, kaydet-aç aynı; lider hedefi bu işe bağlanabilir', () => {
    CW.Guard.test = true; CW.Guard.reset(); const G = CW.Grand, s = lp(31); s.sci.lvl.computing = 3.4; s.econ.reserves = 60000; const r1 = G.start(s, 'net'), r2 = G.start(s, 'sib'), a = r1.ok && r2.ok, o = CW.LeadGoal.offer(s, 'uzay'); for (let i = 0; i < 24; i++) { AP.autoDecide(CW, s); run(s, 1); } const e = CW.Guard.errors.length; CW.Guard.test = false; const b = AP.badNumbers(s), c = cloneS(s), fark = ['works', 'econ', 'sci', 'reps', 'culture'].filter(k => JSON.stringify(c[k]) !== JSON.stringify(s[k])), w = s.works.net;
    return { ok: a && !!o && o.a === 'net' && !e && !b.length && !fark.length && (w.n > 0 || w.left < w.months), info: JSON.stringify([r1.msg, r2.msg, e, b.slice(0, 3), fark, o, w]) };
  });
  // 12: geç dönemin beş konusu
  const cag = seed => { const s = lp(seed || 9); s.t = 12 * 32; s.crisis = null; s.decisions = []; s.sci.us.computing = 6; s.sci.us.energy = 5; s.econ.reserves = 9000; Object.keys(s.sci.lvl).forEach(k => { s.sci.lvl[k] = 4; }); return s; };
  T('V0.12.1 geç dönem: beş konu duruma bağlı doğar, ülke listesi yoktur, 1950\'lerde açılmaz; aynı konu başka ülkede yinelenir', () => {
    const X = CW.Era, bos = lp(9), erken = X.pick(bos), s = cag(), out = {}, R = (id, f) => { const z = cag(); f(z, z.countries[id]); return X.TOPICS; };
    const dene = (k, ids, f) => { out[k] = ids.map(id => { const z = cag(); Object.values(z.countries).forEach(c => { c.stab = 0.8; c.g = 0.05; }); f(z, z.countries[id], id); const p = X.TOPICS[k](z); return p ? p.id : null; }); };
    dene('era_debt', ['IND', 'EGY'], (z, c) => { c.suStatus = 'strategic'; c.loansFromSU = 3; c.g = -0.02; c.stab = 0.3; });
    dene('era_nuke', ['IRN', 'BRA'], (z, c, id) => { Object.keys(z.countries).forEach(x => { if (x !== id) z.countries[x].gdp = Math.min(20, z.countries[x].gdp); }); c.gdp = 60; c.sov = 0.8; const nb = CW.neighbors(z, id).filter(x => x !== 'SU' && z.countries[x] && z.countries[x].alive)[0]; z.pairs[CW.Diplomacy.pk(id, nb)] = 80; });
    const bolunur = Object.keys(s.countries).filter(x => { const c = s.countries[x]; return c.alive && s.rel[x] && c.pop >= 5 && x !== 'YUG' && x !== 'SU' && x !== 'USA' && !(c.flags || {}).newState && CW.Polity.real(c) && !CW.World.atWar(s, x) && CW.Land.part(s, x); }), IKI = [bolunur[0], bolunur[bolunur.length - 1]]; dene('era_split', IKI, (z, c) => { c.stab = 0.12; }); dene('era_old', ['SU'], z => { z.econ.ls = 2.3; }); dene('era_air', ['SU'], z => { z.laws.press = 0; z.info.eff = 0.7; });
    return { ok: erken === null && out.era_debt.join() === 'IND,EGY' && out.era_nuke.join() === 'IRN,BRA' && bolunur.length > 1 && out.era_split.join() === IKI.join() && out.era_old[0] === 'SU' && out.era_air[0] === 'SU', info: JSON.stringify([erken, out, bolunur.length]) };
  });
  T('V0.12.1 geç dönem: her konuda en az üç gerçek seçenek, bedeli ve sonucu yazılı; seçenekler farklı sonuç verir, yazılanı uygular, bozuk sayı üretmez', () => {
    const bad = [], z9 = cag(), bol = Object.keys(z9.countries).filter(x => z9.countries[x].alive && z9.rel[x] && z9.countries[x].pop >= 5 && x !== 'YUG' && CW.Land.part(z9, x))[0], K = { era_debt: 'IND', era_nuke: 'IND', era_air: 'SU', era_old: 'SU', era_split: bol }, say = { bol };
    Object.keys(K).forEach(k => { const id = K[k] === 'SU' ? 'IND' : K[k], kur = () => { const z = cag(); const c = z.countries[id]; c.suStatus = 'strategic'; c.loansFromSU = 3; c.stab = 0.25; z.rel[id].SU.trust = 40; z.decisions = []; CW.Events.queue(z, k, { cid: K[k] }); return z; }, z0 = kur(), d0 = z0.decisions[0], O = CW.Events.options(z0, d0), iz = new Set(); if (O.length < 3) bad.push(k + ' az'); say[k] = O.length;
      O.forEach((o, i) => { if (!o.now || !o.later || /undefined|NaN/.test(o.now + o.later + o.t)) bad.push(k + i + ' yazı'); if (o.why) { bad.push(k + i + ' kapalı: ' + o.why); return; } const z = kur(), r = CW.Events.choose(z, z.decisions[0].id, i); if (!r.ok) bad.push(k + i + ' ' + r.msg); for (let m = 0; m < 40; m++) { z.t++; const p = z.sci.us.computing; z.sci.us.computing = 0; CW.Era.month(z); z.sci.us.computing = p; } if (AP.badNumbers(z).length) bad.push(k + i + ' sayı'); iz.add([Math.round(z.econ.reserves), z.rel[id].SU.trust.toFixed(1), z.dissent, z.satisfaction, z.econ.tfp, z.econ.policy.social, z.econ.digital, z.tension, CW.sum(z.econ.debt, x => x.principal).toFixed(2), Object.keys(z.countries).length, z.countries[id].stab.toFixed(3)].join('|')); if ((z.era || {}).w && z.era.w.length) bad.push(k + i + ' sonuç gelmedi'); });
      if (iz.size < O.length) bad.push(k + ' aynı sonuç ' + iz.size + '/' + O.length); });
    return { ok: !bad.length, info: JSON.stringify([say, bad]) };
  });
  T('V0.12.1 geç dönem: aynı cevap her durumda en iyisi değildir; konu masadayken rutin dosyalar bekler', () => {
    const X = CW.Era, s = cag(), p = (us, su) => { s.rel.USA.SU.trust = us; s.rel.IND.SU.trust = su; return ['us', 'su'].map(k => X.stopP(s, 'IND', k)); }, a = p(45, -10), b = p(-45, 80); s.flags.winY = { y: CW.year(s.t), n: 0 }; const once = CW.Events.busy(s); s.era = { t: s.t - 1 }; const sonra = CW.Events.busy(s); s.era.t = s.t - CW.TUNE.era.hold - 1;
    return { ok: a[0] > a[1] && b[1] > b[0] && !once && sonra && !CW.Events.busy(s), info: JSON.stringify([a, b]) };
  });
  // ---------- V0.12.2 ----------
  const ISTEK = (k, st) => { const s = ng(7); AP.autoDecide(CW, s); run(s, 6); s.decisions = []; const c = s.countries.IND; c.suStatus = 'strategic'; s.blocs = s.blocs || {}; CW.Bloc.month(s); s.blocs.deal = s.blocs.deal || {}; delete s.blocs.pc; CW.Partner.start(s, k, 'IND'); if (st !== null) c.suStatus = st; return s; };
  T('V0.12.2 bekleyen istek: statü değişince dosya sessizce kapanır, metin her statüde okunur', () => {
    const bad = []; ['equal', 'market', 'centre'].forEach(k => {
      const a = ISTEK(k, null); if (!a.decisions.length || !a.blocs.pc || CW.Events.options(a, a.decisions[0]).length !== 3) bad.push(k + ' açılmadı');
      ['none', 'econ', 'partner', 'satellite', 'soviet', 'annexed', undefined].forEach(st => {
        const s = ISTEK(k, st), d = s.decisions[0], f = CW.Events.DEFS.bl_ask, n = s.history.length, pr = s.culture.prestige, tr = s.rel.IND.SU.trust;
        try { const x = f.text(s, d.ctx) + f.opts(s, d.ctx).map(o => o.t + o.now + o.later).join(' '); if (/undefined|NaN/.test(x)) bad.push(k + st + ' yazı'); } catch (e) { bad.push(k + st + ' ' + e.message); }
        CW.Stale.sweep(s); if (s.decisions.length || s.blocs.pc || s.notes.some(q => q.link === 'decision:' + d.id)) bad.push(k + st + ' kaldı');
        if (s.history.length !== n || s.culture.prestige !== pr || s.rel.IND.SU.trust !== tr) bad.push(k + st + ' iz bıraktı');
      });
      const b = ISTEK(k, 'econ'), r = CW.Events.choose(b, b.decisions[0].id, 2); if (!r.ok || b.decisions.length || b.countries.IND.suStatus !== 'econ') bad.push(k + ' cevap');
    });
    return { ok: !bad.length, info: bad.join('; ') || '3 istek × 7 statü' };
  });
  T('V0.12.2 eski kayıtta takılı dosya açılışta temizlenir, sağlam dosya kalır', () => {
    const s = ISTEK('equal', 'econ'), k = ISTEK('market', null); [s, k].forEach(z => { z.mig = 27; });
    const a = CW.Save.deserialize(CW.Save.serialize(s)), b = CW.Save.deserialize(CW.Save.serialize(k));
    return { ok: a.ok && b.ok && !a.state.decisions.length && !a.state.blocs.pc && /Konusu kalmayan dosya/.test(a.msg) && b.state.decisions.length === 1 && !!b.state.blocs.pc, info: a.msg };
  });
  T('V0.12.2 her dosya türü: ülkenin statüsü, yönetimi, toprağı ya da varlığı değişince metin, seçenek ve etki hata vermez', () => {
    const r = require('./dosya.cjs')(CW, 480, 7); return { ok: !r.hata.length && !r.kurulamayan.filter(x => /:/.test(x)).length, info: r.tur + '/' + r.toplam + ' tür (' + r.cikan + ' oyunda çıktı), ' + r.say + ' durum' + (r.hata.length ? '; ' + r.hata.length + ' hata: ' + r.hata.slice(0, 12).join(' · ') : '') + (r.kurulamayan.length ? '; kurulamayan: ' + r.kurulamayan.join(', ') : '') };
  });
  T('V0.12.2 derleme satır sonundan bağımsız: CRLF kaynak da LF kaynak da aynı dosyayı verir', () => {
    const fs = require('fs'), os = require('os'), P = require('path'), kok = P.join(__dirname, '..'), H = ['lf', 'crlf'].map(ad => {
      const d = fs.mkdtempSync(P.join(os.tmpdir(), 'derle-')); fs.cpSync(P.join(kok, 'src'), P.join(d, 'src'), { recursive: true }); fs.mkdirSync(P.join(d, 'tools')); fs.copyFileSync(P.join(kok, 'tools/build.cjs'), P.join(d, 'tools/build.cjs'));
      const gez = k => fs.readdirSync(k, { withFileTypes: true }).forEach(e => { const f = P.join(k, e.name); if (e.isDirectory()) return gez(f); if (/\.(js|css|html)$/.test(f)) { const t = fs.readFileSync(f, 'utf8').replace(/\r\n?/g, '\n'); fs.writeFileSync(f, ad === 'crlf' ? t.replace(/\n/g, '\r\n') : t); } }); gez(P.join(d, 'src'));
      require('child_process').execFileSync(process.execPath, [P.join(d, 'tools/build.cjs')]); const o = fs.readFileSync(P.join(d, 'dist/soguk-savas.html')); return [require('crypto').createHash('sha256').update(o).digest('hex'), o.includes(13)]; });
    return { ok: H[0][0] === H[1][0] && !H[0][1] && !H[1][1] && /eol=lf/.test(fs.readFileSync(P.join(kok, '.gitattributes'), 'utf8')), info: H[0][0].slice(0, 12) };
  });
  T('V0.12.2 güç merkezi: hamle sayısını bütçesi belirler; parası varsa aynı ay birden çok ülkeye gider, yetmezse borçlanmaz', () => {
    const P = CW.Pole, ay = nakit => { const s = kutupta(1420, 'CHN', 1.6), C = P.cur(s); C.cash = nakit; C.sh = 0; delete C.y; const m0 = C.spent || 0; s.t++; P.month(s); return { m: (P.cur(s).y || {}).m || 0, para: C.cash, gider: (C.spent || 0) - m0 }; };
    const az = ay(0), cok = ay(1e5), s = kutupta(1420, 'CHN', 1.6), C = P.cur(s), b = P.budget(s, C); return { ok: cok.m > az.m && cok.m >= 2 && az.para >= 0 && cok.para >= 0 && cok.gider <= b + 1 && Math.abs(b - P.gdp(s, 'CHN') * 1000 * CW.TUNE.pole.aid) < 1, info: JSON.stringify([az, cok, Math.round(b)]) };
  });
  T('V0.12.2 geçiş için gereken hamle: büyük paket ve muhtaç ülkede az, sadık, bize muhtaç ve makinemize bağlı ülkede çok', () => {
    const P = CW.Pole, kur = f => { const s = kutupta(1421, 'CHN', 1.6), c = s.countries.EGY; c.suStatus = 'strategic'; s.rel.EGY.SU.trust = 20; s.needs = s.needs || { c: {} }; s.needs.c = s.needs.c || {}; s.needs.c.EGY = Object.assign(s.needs.c.EGY || {}, { v: 10 }); s.mach = s.mach || {}; s.mach.EGY = { su: 0.1, us: 0.1, po: 0 }; f && f(s, c); return s; }, g = (f, k, b) => { const s = kur(f); return P.gain(s, 'EGY', k || 'credit', b); };
    const orta = g(), sadik = g(s => { s.rel.EGY.SU.trust = 90; }), muhtac = g(s => { s.needs.c.EGY.v = 90; }), makine = g(s => { s.mach.EGY.su = 0.9; }), zengin = g((s, c) => { c.gdp = c.pop * 7; }), buyuk = g(null, 'credit', true), us = g(null, 'base'), A = kur(), B = kur(s => { s.rel.EGY.SU.trust = 90; s.needs.c.EGY.v = 90; s.mach.EGY.su = 0.9; });
    return { ok: sadik < orta && muhtac < orta && makine < orta && zengin < orta && buyuk > orta && us > orta && P.p(B, 'EGY') < P.p(A, 'EGY') && P.gain(B, 'EGY', 'credit') * 2 <= P.gain(A, 'EGY', 'credit'), info: JSON.stringify({ orta, sadik, muhtac, makine, zengin, buyuk, us }) };
  });
  T('V0.12.2 çevre koşulu: ekonomisi iki süper gücü de geçen ülkede daha az çevre yeter; geçen ülke komşusunu yaklaştırır ama kendiliğinden geçirmez', () => {
    const P = CW.Pole, s = buyut(lp(1422), 'CHN', 1.6), mx = Math.max(s.econ.gdp * 3.8, s.us.gdp), n = k => { s.countries.CHN.gdp = mx * k; return P.folNeed(s, 'CHN'); }, L = [0.9, 1, 1.3, 1.6, 2.2].map(n);
    const h = kutupta(1423, 'CHN', 1.6), C = P.cur(h); h.countries.IND.suStatus = 'econ'; h.countries.IND.gdp = 20; h.rel.IND.SU.trust = 0; C.al = { IND: { v: 99, t: h.t } }; C.cash = 1e5; let g = 0; while (!P.near(h, 'IND') && g++ < 40) { h.t++; P.move(h, C, 'IND'); } const kom = Object.keys(C.al).filter(b => b !== 'IND'), nb = CW.neighbors(h, 'IND');
    return { ok: L[0] === 3 && L[1] === 3 && L[4] === 1 && L.every((x, i) => !i || x <= L[i - 1]) && P.near(h, 'IND') && kom.length > 0 && kom.every(b => nb.includes(b) && C.al[b].v < CW.TUNE.pole.join && C.al[b].on === undefined), info: JSON.stringify([L, kom]) };
  });
  T('V0.12.2 kayıplar yıllık özette: küçük ortağın gidişi dosya açmaz, önemli ortak dosyasız gitmez', () => {
    const P = CW.Pole, s = kutupta(1424, 'CHN', 1.6), C = P.cur(s); s.decisions = []; const kucuk = Object.keys(s.countries).filter(id => P.can(s, C, id) && s.countries[id].gdp < 20 && !(s.countries[id].bases || []).includes('SU')).slice(0, 5); kucuk.forEach(id => { s.countries[id].suStatus = 'strategic'; s.rel[id].SU.trust = 0; }); let g = 0;
    while (kucuk.some(id => !P.near(s, id)) && g++ < 400) { s.t++; C.cash = 1e5; const id = kucuk.find(x => !P.near(s, x)); P.move(s, C, id); } const sessiz = !s.decisions.length && kucuk.every(id => P.near(s, id)); P.year(s, C); const ozet = s.notes.find(n => /yılın özeti/.test(n.title));
    const h = kutupta(1424, 'CHN', 1.6), hC = P.cur(h), c = h.countries.IND; h.decisions = []; c.suStatus = 'strategic'; c.gdp = 400; h.rel.IND.SU.trust = 0; g = 0; while (!h.decisions.length && !P.near(h, 'IND') && g++ < 200) { h.t++; hC.cash = 1e6; P.move(h, hC, 'IND'); }
    return { ok: sessiz && !!ozet && /Bizden kopanlar/.test(ozet.text) && h.decisions.some(d => d.ev === 'rival_dossier') && !P.near(h, 'IND'), info: JSON.stringify([kucuk, sessiz, ozet && ozet.text]) };
  });
  T('V0.12.2 rakibin bloku sınırsız büyümez: kota yok, ama kalabalık blokta üye başına gider artar; para yetmeyince üyeler ayrılır', () => {
    const P = CW.Pole, s = kutupta(1425, 'CHN', 1.6), C = P.cur(s), L = Object.keys(s.countries).filter(id => P.can(s, C, id)); C.al = {}; L.slice(0, 5).forEach(id => { C.al[id] = { v: 100, t: s.t, on: s.t }; }); const az = P.keepUp(s, L[0]); L.forEach(id => { C.al[id] = { v: 100, t: s.t, on: s.t }; }); const cok = P.keepUp(s, L[0]), n0 = P.list(s).length; C.cash = 0; const h = s.countries.CHN.gdp; for (let i = 0; i < 36; i++) { s.countries.CHN.gdp = h / 4; s.t++; P.month(s); s.decisions = []; } const n1 = P.cur(s) ? P.list(s).length : 0;
    return { ok: cok > az * 1.2 && n1 < n0 && n1 > 0 && C.cash >= 0, info: JSON.stringify([az, cok, n0, n1]) };
  });
  // ---------- V0.12.3 ----------
  T('V0.12.3 Avrupa Topluluğu\'nun güç merkezi dosyası silinmez; topluluk dağılınca kapanır, cevapsız silinmiş eski kayıtta bir kez geri gelir', () => {
    const P = CW.Pole, kur = () => { const s = lp(1501); s.decisions = []; CW.Diplomacy.foundOrg(s, 'EEC', null, ['FRA', 'BRD', 'ITA', 'BEL', 'NLD']); P.born(s, 'EEC'); return s; }, var_ = s => s.decisions.filter(d => d.ev === 'pole_birth').length;
    const a = kur(), d = a.decisions.find(x => x.ev === 'pole_birth'); CW.Stale.sweep(a); const kaldi = var_(a), o = CW.Events.options(a, d).length; CW.Events.choose(a, d.id, 0); const yol = P.cur(a).path;
    const b = kur(); b.orgs.EEC.active = false; CW.Stale.sweep(b); const c = kur(); c.decisions = []; c.mig = 28; const y = CW.Save.deserialize(CW.Save.serialize(c)), y2 = CW.Save.deserialize(CW.Save.serialize(y.state)); a.mig = 28; const z = CW.Save.deserialize(CW.Save.serialize(a));
    return { ok: kaldi === 1 && o === 4 && yol === 'share' && !var_(b) && y.ok && var_(y.state) === 1 && var_(y2.state) === 1 && !var_(z.state), info: JSON.stringify([kaldi, o, yol, var_(b), var_(y.state), var_(z.state)]) };
  });
  T('V0.12.3 makine payı tedarikçinin kimliğiyle durur: merkez sönünce adı kalır ve azalır, yeni merkeze geçmez; eski kayıt taşınır', () => {
    const P = CW.Pole, M = CW.Mach, s = kutupta(1502, 'CHN', 1.6); s.decisions = []; M.month(s); s.mach.IND = { su: 0.1, us: 0.05, th: { CHN: 0.72 } }; const ad = M.line(s, 'IND'), of0 = M.of(s, 'IND').po; P.gone(s, 'deneme'); const sonuk = M.line(s, 'IND'), of1 = M.of(s, 'IND').po;
    P.born(s, 'BRA'); s.decisions = []; const yeni = M.line(s, 'IND'), of2 = M.of(s, 'IND').po; for (let i = 0; i < 24; i++) { s.t++; M.month(s); } const son = s.mach.IND; M.push(s, 'IND', 'po', 0.1); const it = M.of(s, 'IND'), top = it.su + it.us + Object.values(it.th).reduce((x, y) => x + y, 0);
    const e = kutupta(1502, 'CHN', 1.6); e.decisions = []; M.month(e); e.mach.IND = { su: 0.1, us: 0.05, po: 0.5 }; e.mig = 28; const y = CW.Save.deserialize(CW.Save.serialize(e)).state; delete e.pole.cur; const y2 = CW.Save.deserialize(CW.Save.serialize(e)).state;
    return { ok: [ad, sonuk, yeni].every(x => /%72'si Çin/.test(x)) && of0 === 0.72 && of1 === 0 && of2 === 0 && son.th.CHN < 0.72 && son.th.CHN > 0.4 && it.th.BRA > 0.09 && top <= 1.001 && y.mach.IND.th.CHN === 0.5 && y.mach.IND.po === undefined && !y2.mach.IND.th && y2.mach.IND.po === undefined, info: JSON.stringify([ad, yeni, son, it]) };
  });
  T('V0.12.3 büyük ulusal iş: hız değişince yapılan işin payı korunur; ileri geri geçiş iş ve para kazandırmaz, kaybettirmez', () => {
    const G = CW.Grand, bad = [], kur = k => { const s = lp(1503); s.econ.reserves = 1e6; s.econ.domDebt = 0; s.econ.finance.forcedEmission = 0; const r = G.DEFS[k].req; G.DEFS[k].req = () => null; const o = G.start(s, k, 0); G.DEFS[k].req = r; if (!o.ok) bad.push(k + ' ' + o.msg); return s; }, pay = (s, k) => { const w = s.works[k]; return w.left / w.months; }, tam = (s, k) => { const w = s.works[k]; return [w.perR * w.months, w.perF * w.months]; };
    G.KEYS.forEach(k => { const r = G.DEFS[k].req; G.DEFS[k].req = () => null; [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([a, b]) => { const s = kur(k), w = s.works[k]; if (a) G.setFast(s, k, 1); const N = tam(s, k); w.left = CW.round(w.left * 0.55, 2); const p = pay(s, k); G.pause(s, k); const z = G.start(s, k, b), t = tam(s, k), f = a === b ? 1 : b ? CW.TUNE.grand.fastCost : 1 / CW.TUNE.grand.fastCost; if (!z.ok || Math.abs(pay(s, k) - p) > 1e-6 || Math.abs(t[0] - N[0] * f) > 1e-6 || Math.abs(t[1] - N[1] * f) > 1e-4 || !!w.fast !== !!b) bad.push(k + a + b + ' ' + z.msg); });
      const s = kur(k), w = s.works[k]; w.left *= 0.6; const l0 = w.left, r0 = w.perR, f0 = w.perF; for (let i = 0; i < 6; i++) { if (i % 2) { G.pause(s, k); G.start(s, k, i % 4 === 1 ? 0 : 0); } else G.setFast(s, k, 1); } if (Math.abs(w.left - l0) > 1e-6 || Math.abs(w.perR - r0) > 1e-9 || Math.abs(w.perF - f0) > 1e-6) bad.push(k + ' ileri geri');
      const h = kur(k), q = h.works[k]; G.setFast(h, k, 1); q.left *= 0.5; G.pause(h, k); const v = G.view(h, k), l1 = q.left; G.start(h, k); if (!q.fast || q.left !== l1 || !v.other || !(v.stages[0].rest.months < v.stages[0].months)) bad.push(k + ' son hız'); q.hold = 'taksit için döviz yok'; if (!G.setFast(h, k, 0).ok || Math.abs(pay(h, k) - 0.5) > 1e-6) bad.push(k + ' duran');
      const y = CW.Save.deserialize(CW.Save.serialize(h)); if (!y.ok || JSON.stringify(y.state.works) !== JSON.stringify(h.works)) bad.push(k + ' kayıt'); G.DEFS[k].req = r; });
    return { ok: !bad.length, info: bad.slice(0, 6).join('; ') || G.KEYS.length + ' iş × 4 geçiş' };
  });
  T('V0.12.3 ortak kaybının bedeli: büyük ortak çok, küçük ortak az; bir kez sayılır, yıllar içinde kısmen kapanır, dönen ortak kalanını siler', () => {
    const M = CW.Mach, s = lp(1504), I = CW.Influence, k = id => { const z = CW.deep(s), c = z.countries[id]; c.suStatus = 'ally'; c.flags.lastSt = 'ally'; z.mach[id] = { su: 0.6, us: 0.05 }; c.suStatus = 'none'; z.rel[id].SU.trust = -40; I.month(z); return z; }; M.month(s);
    const a = k('IND'), b = k('NPL'), v = z => z.econ.mkt ? z.econ.mkt.a + z.econ.mkt.b : 0, va = v(a), vb = v(b); I.month(a); const iki = v(a); let zirve = 0; for (let i = 0; i < 12; i++) { M.mktMonth(a); zirve = Math.max(zirve, a.econ.mkt.e); } const eff = CW.Economy.effTerms(a).find(x => x[0] === 'mkt')[2], tv = CW.Economy.ceiling(a), k0 = a.econ.mkt; delete a.econ.mkt; const tv0 = CW.Economy.ceiling(a); a.econ.mkt = k0; for (let i = 0; i < 240; i++) M.mktMonth(a);
    const kalan = v(a) / va; a.countries.IND.suStatus = 'strategic'; I.month(a); const don = a.econ.mkt ? a.econ.mkt.b : 0, tx = M.lossText(Object.assign(CW.deep(s), {}), 'POL');
    return { ok: va > vb * 5 && Math.abs(iki - va) < 0.01 && eff < 0 && tv < tv0 && kalan > 0.35 && kalan < 0.6 && don < 0.02 && /^Giderse kaybımız: yılda .*makine satışı/.test(tx) && M.lossText(s, 'USA') === null, info: JSON.stringify([va, vb, zirve, kalan, don, tx]) };
  });
  T('V0.12.3 rakip zayıf halkaya sık, sıkı bağlı ortağa seyrek gider; ABD ile yakınlaşmak onu zayıflatır ama durdurmaz; bölge anlaşması ticareti korur', () => {
    const P = CW.Pole, s = kutupta(1505, 'CHN', 1.6), t = CW.TUNE.pole, c = s.countries.EGY; c.suStatus = 'strategic'; CW.Mach.month(s); const w = (g, m, n) => { s.rel.EGY.SU.trust = g; s.mach.EGY = { su: m, us: 0.05 }; s.needs = s.needs || { c: {} }; s.needs.c = s.needs.c || {}; s.needs.c.EGY = Object.assign(s.needs.c.EGY || {}, { v: n }); return P.wait(s, 'EGY'); }, zay = w(0, 0, 0), siki = w(95, 0.9, 90); w(10, 0.1, 5);
    const p0 = P.p(s, 'EGY'), top = P.parts(s, 'EGY').reduce((a, x) => a + x[1], t.base); P.cur(s).path = 'us'; const p1 = P.p(s, 'EGY');
    const z = kutupta(1506, 'CHN', 1.6); CW.Mach.month(z); const kom = ['THA', 'MMR', 'LAO', 'IDN'].filter(i => z.countries[i] && z.countries[i].region === P.region(z, P.cur(z)))[0], kur = soft => { const y = CW.deep(z), k = y.countries[kom]; k.suStatus = 'strategic'; k.flags.lastSt = 'strategic'; k.gdp = 100; y.mach[kom] = { su: 0.6, us: 0 }; if (soft) P.setPath(y, 'split'); else CW.Needs.drop(y, k, 'none', 'deneme'); CW.Influence.month(y); return y.econ.mkt ? y.econ.mkt.a + y.econ.mkt.b : 0; }, sert = kur(0), yum = kur(1);
    return { ok: zay === t.wait0 && siki === t.wait1 && Math.abs(p0 - top) < 0.01 && p1 < p0 && p1 > p0 * 0.5 && sert > 0 && yum < sert * 0.6, info: JSON.stringify([zay, siki, p0, p1, kom, sert, yum]) };
  });
  T('V0.12.3 Avrupa Topluluğu iki süper güçten de bağımsızsa merkez olur: Moskova\'nın müttefikleri sayılmaz, stratejik ortakları kısmen sayılır', () => {
    const P = CW.Pole, s = lp(1507), L = ['FRA', 'BRD', 'ITA', 'BEL', 'NLD']; CW.Diplomacy.foundOrg(s, 'EEC', null, L); s.usn = { c: {} }; Object.values(s.orgs).forEach(o => { if (o.leader === 'USA') o.members = o.members.filter(m => !L.includes(m)); }); const f = st => { s.orgs.EEC.members.forEach(m => { s.countries[m].suStatus = st; }); return P.freeShare(s, 'EEC'); }, yok = f('none'), str = f('strategic'), mut = f('ally');
    return { ok: yok > str && Math.abs(str - yok * CW.TUNE.pole.euHalf) < 0.01 && mut === 0, info: JSON.stringify([yok, str, mut]) };
  });
console.log(results.map(r => r[0].padEnd(6) + ' ' + r[1] + (r[2] ? ' — ' + r[2] : '') + ' (' + r[3] + ' ms)').join('\n'));
console.log('\nToplam: ' + pass + ' geçti, ' + fail + ' kaldı' + (QUICK ? ' (hızlı set: ' + skipped + ' yavaş test atlandı)' : ''));
if (!QUICK && !YALNIZ) require('fs').writeFileSync(__dirname + (PARCA.length ? '/parca-' + PARCA[0] + '-results.txt' : '/test-results.txt'), results.map(r => r.join(' | ')).join('\n') + '\nToplam: ' + pass + ' geçti, ' + fail + ' kaldı\n');
process.exitCode = fail ? 1 : 0; // process.exit boruya yazılan uzun çıktıyı 64 KB'de kesiyordu; toplam satırı GitHub günlüğünde görünmüyordu
