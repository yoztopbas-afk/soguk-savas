// V0.10 strateji ölçümü (1953–2006): sekiz oynayış tarzı, aynı tohumlarda. Yalnızca ölçer; oyunun katsayılarını değiştirmez.
// Kullanım: node tools/measure-strategies.cjs <tohum> <diplomat|stalinist|sertakilli|asker|reformist|cin|uzlasma|teknokrat|pasif> [bakanlik|elle] [ay]
// Her zincir için kaynağı da yazar: eylem (oyuncunun doğrudan işlemi), secim (stratejinin karar dosyasındaki tercihi),
//  varsayilan (bakanlığın varsayılan cevabı), kendiliginden (oyuncu kararı olmadan açılan taahhüt).
const [seed, strat, bak, lim] = process.argv.slice(2);
const CW = require('../tests/load.cjs')(), AP = require('../tests/autoplay.cjs'); CW.buildMapIndex(); CW.Guard.test = true;
const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), E = CW.Economy, D = CW.Diplomacy, Po = CW.Politics;
{ const r = CW.FX.setAuto(s, bak !== 'elle', 1000, 'balanced'); if (r && r.ok === false) throw new Error(r.msg); }
const has = k => s.countries[k] && s.countries[k].alive && s.rel[k];
const WEST = ['FRA', 'BRD', 'GBR', 'ITA'], SOUTH = ['EGY', 'IND', 'IDN', 'IRQ', 'DZA', 'SYR', 'GHA', 'IRN', 'SAU', 'VEN'];
const pact = (k, cl) => has(k) && D.propose(s, { parties: ['SU', k], clauses: cl, months: 60 });
const trade = (k, lvl) => pact(k, [{ type: 'trade', from: 'SU', to: k, lvl: lvl || 1 }, { type: 'cultural', from: 'SU', to: k }]);
const partner = k => { if (!has(k)) return; const st = s.countries[k].suStatus || 'none', n = { none: 'econ', econ: 'strategic', strategic: 'ally' }[st]; if (n) D.proposeStatus(s, k, n); };
const set = o => Object.keys(o).forEach(k => E.setPolicy(s, k, o[k]));
let lawTry = 0, lawNo = 0, lawBlock = 0;
// zorla: destek yetmiyorsa ve güç varsa dayatır (reformist oynayış yıllarca basın yasasında takılıyor, siyasi reformu hiç ölçmüyordu)
const law = (list, zorla) => { for (const [l, to] of list) { const d = to - s.laws[l]; if (!d || s.pendingLaws.some(p => p.law === l)) continue; if (list.dir && Math.sign(d) !== list.dir || d < 0 && list.some(x => x[0] === l && x[1] >= s.laws[l])) continue; /* aynı yasa için iki basamak yazılıysa geri dönülmez */ let r = Po.proposeLaw(s, l, s.laws[l] + Math.sign(d), false); if (!r.ok && zorla && s.power >= 58) r = Po.proposeLaw(s, l, s.laws[l] + Math.sign(d), true); lawTry++; if (r.ok) return; lawNo++; if (/ittifak|engelle/i.test(r.msg)) lawBlock++; } };
const pack = (list, amt) => { const c = list.filter(k => has(k) && !CW.FX.packCheck(s, k, amt))[0]; if (c) CW.FX.pack(s, c, amt); };
// Seçenek tercihleri: karar dosyasında metni ilk tutan seçenek; yoksa varsayılan
const S = {
  diplomat: { want: [/ortak mülkiyet|reforma bağla|Kabul et|kabul et|İmzala|eşit|paketi|kampanyaya katıl|Teklifi karşıla|ortak ödeme|Oy hakkını/i], act: i => {
    if (i === 6) set({ social: 0.07, invest: 0.13 }); if (i > 440 && i % 24 === 0 && (s.econ.inflAvg || 0) > 0.09) set({ invest: Math.max(0.105, s.econ.policy.invest - 0.015), defense: Math.max(0.07, s.econ.policy.defense - 0.01), emission: 0.25 }); // V0.10.3: reform zaferinin enflasyon koşulunu okuyan oyuncu 1990'dan sonra açığı kısar
    if (i % 12 === 5) SOUTH.concat(WEST).forEach((k, n) => { if (n % 4 === (i / 12 | 0) % 4) { trade(k, 1); D.act(s, 'visit', k); } });
    if (i % 36 === 20) pack(SOUTH, 1000);
    if (i % 12 === 8) SOUTH.concat(['YUG', 'AFG', 'FRA', 'ITA']).forEach(k => partner(k));
    if (i === 60) D.createOrg(s, { name: 'Güney Ekonomik Birliği', type: 'economic', ben: Object.keys(CW.DATA.orgBenefits).filter(b => b !== 'defense').slice(0, 3), invite: SOUTH.filter(has), id: 'SEB' });
    if (i > 60 && i % 24 === 11) SOUTH.concat(['YUG', 'FIN', 'AFG']).forEach(k => { if (has(k)) { D.inviteOrg(s, 'SEB', k); D.inviteOrg(s, 'COMECON', k); } });
    if (i % 24 === 7) CW.FX.bankFound(s);
    if (i % 24 === 23) law([['prices', 1], ['planning', 2], ['press', 2], ['foreigntrade', 1], ['participation', 2]]);
  } },
  teknokrat: { want: [/genel ifadelerle|Arabulucu|Fonu büyüt|Sınır çiz|Koşullu özerklik|Yalnızca ekonomik|Kabul et|İmzala|ortak/i], act: i => {
    if (i === 6) { set({ science: 0.018, invest: 0.15, social: 0.065 }); E.setPolicy(s, 'techImports', true); }
    if (i % 12 === 11) law([['planning', 1], ['prices', 1], ['agri', 1], ['foreigntrade', 1], ['security', 1], ['agri', 2], ['ownership', 1], ['foreigntrade', 2], ['planning', 2]]);
    if (i % 40 === 39) WEST.concat(['IND', 'FIN']).forEach(k => trade(k, 1));
  } },
  stalinist: { want: [/mirasını savun|Sıkıyönetim|Askerî|bastır|Tasfiye|karşı koy|Yönetimi değiştir|Reddet|ısrar|kampanya/i], act: i => {
    if (i === 6) set({ defense: 0.12, intel: 0.01, social: 0.05, invest: 0.15 });
    if (i % 24 === 23) law([['leadership', 2], ['press', 0], ['security', 0], ['religion', 0], ['federal', 0]]);
    if (i % 48 === 30) { const c = CW.Ambition.members(s).sort((a, b) => a.loyal - b.loyal)[0]; if (c && c.loyal < 40) Po.demote(s, c.id, s.laws.security < 2 && s.power >= 45); }
    if (i % 60 === 40) SOUTH.forEach(k => trade(k, 1));
  } },
  // V0.11.4: akıllı sertlik yanlısı. Siyasi yasalara hiç dokunmaz (sansür, güvenlik, federal yapı başlangıçtaki sıkı düzeyinde kalır);
  // tarımı, tüketim mallarını, konutu ve rafları yönetir, ekonomi zorlanınca savunmayı kısar. Ekonomik yasalardan yalnız tarımın ilk adımını atar (yüksek alım fiyatı).
  sertakilli: { want: [/mirasını savun|Askerî|karşı koy|Reddet|ısrar/i], act: i => {
    const e = s.econ, y = e.gdp * e.P, hard = e.growth < 0.02 || e.shortage > 0.25 || e.budget.bal < -0.02 * y || e.domDebt > 0.5 * y;
    if (i === 6) set({ social: 0.07, invest: 0.15, defense: 0.1, science: 0.015 });
    if (i % 6 === 3) set({ defense: Math.min(0.12, Math.max(0.055, e.policy.defense + (hard ? -0.01 : 0.005))), wages: (e.overhang || 0) > 0.08 ? -1 : 0, consumerImports: e.reserves > 3000 ? 2 : e.reserves > 1500 ? 1 : 0, invest: e.domDebt > 0.6 * y ? 0.12 : 0.15 });
    if (i % 12 === 9) { const o = e.foodBal < 1.02 ? 'agri' : e.energyCon < 0.99 ? 'energy' : 'consumer'; E.setShares(s, CW.Plan.ORIENT[o].sh); }
    if (i % 12 === 5) ['virgin', 'agrocomplex', 'consumer', 'housing', 'chem'].some(p => E.startProgram(s, p).ok);
    if (i % 12 === 0 && i > 11 && e.budget.bal > -0.02 * y) { const K = e.shortage > 0.15 ? ['factory', 'elec', 'irrig', 'housing'] : ['elec', 'housing', 'factory', 'mining']; K.some(k => CW.Loop.start(s, k).ok); }
    if (i % 24 === 23) law([['agri', 1]]);
    if (i % 60 === 40) SOUTH.forEach(k => trade(k, 1));
  } },
  asker: { want: [/güvenlik sözü|Askerî|modernizasyon|geri ver|Reddet|destek/i], act: i => {
    if (i === 6) set({ defense: 0.14, science: 0.016 }); if (i === 120) set({ defense: 0.17 });
    if (i % 24 === 11) SOUTH.forEach(k => { if (has(k)) { trade(k, 1); D.act(s, 'arms', k); partner(k); } });
    if (i % 12 === 3) s.wars.filter(w => w.active && w.a.concat(w.b).indexOf('SU') < 0).slice(0, 2).forEach(w => { const o = CW.Military.options(s, w).filter(x => !x.dis && !x.why)[1]; if (o) CW.Military.act(s, w.id, o.id || o.k); });
  } },
  reformist: { want: [/suçlarını açıkla|yanında dur|Reddet: çizgimizi|reform|devret|savun|Kabul et|İmzala|özerk/i], act: i => {
    if (i === 6) set({ social: 0.08, invest: 0.12 }); if (i === 30) set({ defense: 0.06 });
    if (i % 12 === 11) law([['press', 2], ['security', 1], ['rights', 1], ['planning', 1], ['prices', 1], ['security', 2], ['participation', 1], ['agri', 2], ['ownership', 1], ['planning', 2], ['participation', 2], ['press', 3], ['federal', 2], ['participation', 3], ['press', 4]], true);
    if (i % 40 === 39) WEST.concat(['IND', 'YUG']).forEach(k => trade(k, 1));
  } },
  cin: { want: [/eşit|Teklifi karşıla|Kabul et|ortak|paketi/i], act: i => {
    if (i % 24 === 5) { trade('CHN', 2); D.act(s, 'visit', 'CHN'); pact('CHN', [{ type: 'tech', from: 'SU', to: 'CHN', field: 'industry' }]); }
    if (i % 48 === 17) { D.act(s, 'aid', 'CHN'); pact('CHN', [{ type: 'credit', from: 'SU', to: 'CHN', amt: 300, rate: 0.02, years: 10 }]); }
    if (i % 24 === 11) ['PRK', 'VDN', 'MNG', 'IND', 'IDN'].forEach(k => { trade(k, 1); partner(k); });
    if (i % 24 === 15 && has('CHN')) D.inviteOrg(s, 'COMECON', 'CHN');
  } },
  uzlasma: { want: [/Kabul et|İmzala|ortak|katıl|Açılımı Merkez|reform/i], act: i => {
    if (i === 12) set({ defense: 0.075 }); if (i === 60) set({ defense: 0.055, social: 0.075 });
    if (i % 6 === 2) D.act(s, 'visit', 'USA');
    if (i % 24 === 9) { WEST.forEach(k => { trade(k, 1); D.act(s, 'visit', k); }); pact('USA', [{ type: 'trade', from: 'SU', to: 'USA', lvl: 1 }, { type: 'cultural', from: 'SU', to: 'USA' }]); }
    if (i % 60 === 33) pact('USA', [{ type: 'nonaggression', from: 'SU', to: 'USA' }]);
    if (i % 36 === 23) law([['press', 1], ['prices', 1], ['planning', 1], ['foreigntrade', 1], ['security', 1], ['press', 2]]);
  } },
  // V0.10.4: uzay programına öncelik veren teknokrat; uzay sahnelerini ölçer (V0.10.3.1 karşılığı yoktur)
  uzay: { want: [/genel ifadelerle|Arabulucu|Kabul et|İmzala|ortak/i], act: i => {
    if (i === 6) { set({ science: 0.02, invest: 0.15, social: 0.06 }); E.setPolicy(s, 'techImports', true); }
    if (i === 2) CW.Science.setPrio(s, 'space', 4);
    if (i % 3 === 0) ['icbm', 'sputnik', 'manned', 'lunar', 'station'].forEach(p => { if (!CW.Science.canStart(s, p)) CW.Science.start(s, p); });
    if (i % 12 === 11) law([['planning', 1], ['prices', 1], ['agri', 1], ['foreigntrade', 1], ['security', 1]]);
  } },
  pasif: { want: [], act: () => {} }
}[strat];
if (!S) throw new Error('Bilinmeyen strateji: ' + strat);
// ---------- Kaynak izleme (yalnız ölçüm) ----------
let ctx = 'kendiliginden'; const anlar = [], born = [], fired = {}, chain = [], lines = {}, wins = [], sat = {}, yr = () => CW.year(s.t);
const add0 = CW.Conseq.add; CW.Conseq.add = function (x, kind, cid, o) { const old = CW.Conseq.find(x, kind, cid), r = add0(x, kind, cid, o); if (r && r !== old) born.push({ k: kind, c: cid, t: x.t, src: ctx, ev: evNow }); return r; };
let evNow = '';
const queue0 = CW.Events.queue; CW.Events.queue = function (x, ev, cx) { if (/^cq_/.test(ev)) { const b = born.filter(y => y.c === cx.cid && y.t === cx.from).pop() || {}; chain.push({ y: CW.year(x.t), ev: ev.slice(3), c: cx.cid, src: b.src || '?', kaynak: b.ev || '' }); } return queue0.apply(this, arguments); };
const MINE = /^(destalin|legacy|cq_|bl_|coop_|heir_race|amb_|al_|sat_crisis|poland_october|hungary_crisis|prague|sino_|china_|us_)/;
const decide = x => { let g = 0; while (x.decisions.length && g++ < 30 && x.phase === 'play') { const d = x.decisions[0], nm = d.ev || d.kind; fired[nm] = (fired[nm] || 0) + 1; evNow = nm;
  if (S.want.length && d.kind === 'event' && MINE.test(nm)) { const o = CW.Events.options(x, d), i = o.findIndex(v => !v.why && S.want.some(w => w.test(v.t))); if (i >= 0) { ctx = 'secim'; const ok = CW.Events.choose(x, d.id, i).ok; ctx = 'kendiliginden'; if (ok) continue; } }
  ctx = 'varsayilan'; const rest = x.decisions.splice(1); AP.autoDecide(CW, x); x.decisions = x.decisions.concat(rest); ctx = 'kendiliginden'; } evNow = ''; };
// ---------- Kampanya ----------
const fx = { lt3: 0, cut: 0, arr: 0, food: 0, minCover: 99, n: 0, serv: 0 }, pw = { min: 100, lt50: 0, throne: 0, n: 0 }; const uydu = [], lineM = {}, winY = {}, av = {}; let avN = 0; let resMax = 0, tens = 0, tr = 0, usAll = 0; const seri = []; let neden = null, frenler = null;
const N = +lim || 634, t0 = Date.now();
for (let i = 0; i < N; i++) {
  if (s.phase !== 'play') { const T = s.over && s.over.type; wins.push(T + '@' + yr()); if (!s.over || !CW.Turn.CONTINUABLE[T]) break; if (CW.Turn.cont) CW.Turn.cont(s); else s.phase = 'play'; if (s.phase !== 'play') break; }
  CW.Turn.advanceMonth(s, decide); { const d = CW.Moments && CW.Moments.due(s); if (d) { anlar.push(yr() + ' ' + d.id + (CW.year(d.t) !== yr() ? ' (başarı ' + CW.year(d.t) + ')' : '')); CW.Moments.seen(s, d.id); } } if (s.phase !== 'play') continue; ctx = 'eylem'; S.act(i); ctx = 'kendiliginden';
  if (s.t % 60 === 22) seri.push([yr(), Math.round(s.econ.gdp), Math.round(s.satisfaction), +s.econ.shortage.toFixed(2), Math.round(s.control), +s.econ.policy.defense.toFixed(3)]);
  { const z = CW.Turn.suStages(s); neden = Object.fromEntries(Object.keys(z).map(k => [k, +z[k].toFixed(2)])); neden.kopan = s.flags.secessions || 0; neden.asinma = Math.round(s.flags.erosion || 0); neden.kontrol = Math.round(s.control); neden.ay = (s.collapse || {}).su || 0; if (E.brakes) frenler = E.brakes(s).filter(b => b[2] < -0.005).sort((a, b) => a[2] - b[2]).slice(0, 5).map(b => b[0] + ' ' + b[2].toFixed(3)); }
  const e = s.econ, t = e.trade || {}, cov = e.reserves / Math.max(1, (t.imp || 0) / 12); fx.n++;
  if (i > 36) { if (cov < 3) fx.lt3++; fx.minCover = Math.min(fx.minCover, cov); if (e.importCut > 0) fx.cut++; if (e.arrears > 0) fx.arr++; if (e.reserves < (t.debtServ || 0)) fx.serv++; if (e.foodBal < 0.985) fx.food++; }
  if (s.t % 48 === 30 && s.sats) { const e = s.econ; uydu.push({ y: yr(), u: Object.fromEntries(CW.Powers.SATS.filter(k => CW.Powers.isSat(s, k)).map(k => [k, [s.sats[k].lt, Math.round(s.sats[k].mood), +(s.countries[k].g * 100).toFixed(1), Math.round(s.countries[k].stab * 100)]])), cift: CW.Bloc.PAIRS.map(p => Math.round((CW.Ties.trust(s, p[0], p[1]) + CW.Ties.trust(s, p[1], p[0])) / 2)), kitlik: +e.shortage.toFixed(2), rez: Math.round(e.reserves) }); }
  if (s.line) lineM[s.line.k] = (lineM[s.line.k] || 0) + 1; { const W = s.flags.winY; if (W) winY[W.y] = W.n; }
  if (i >= 120 && i < 396) { avN++; const S0 = CW.Powers.SATS.filter(k => CW.Powers.isSat(s, k)); av.kontrol = (av.kontrol || 0) + s.control; av.itibar = (av.itibar || 0) + s.culture.prestige; av.cekicilik = (av.cekicilik || 0) + s.culture.soft; av.memnun = (av.memnun || 0) + s.satisfaction; av.guc = (av.guc || 0) + s.power; av.parti = (av.parti || 0) + s.partySupport; av.uyduGuven = (av.uyduGuven || 0) + (S0.length ? S0.reduce((a, k) => a + s.rel[k].SU.trust, 0) / S0.length : 0); av.gsyh = (av.gsyh || 0) + s.econ.gdp; av.ulusal = (av.ulusal || 0) + (Object.values(s.reps).filter(r => r.status === 'member').reduce((a, r) => a + r.nat, 0) / Math.max(1, Object.values(s.reps).filter(r => r.status === 'member').length)); } // 1963–1985 ortalaması: her oynayış bu dönemi tamamlar
  pw.n++; pw.min = Math.min(pw.min, s.power); if (s.power < 50) pw.lt50++; CW.Ambition.members(s).forEach(c => { if (c.goal && c.goal.k === 'throne') pw.throne = Math.max(pw.throne, c.goal.prog); });
  const U = s.uss, L = U ? (U.on ? U.on.map(z => z.k) : U.cur ? [U.cur.k] : []) : []; L.forEach(k => lines[k] = (lines[k] || 0) + 1); if (L.length) usAll++;
  resMax = Math.max(resMax, e.reserves); tens += s.tension; if (s.t % 120 === 0) sat[yr()] = Math.round(s.satisfaction);
}
const f = re => Object.entries(fired).filter(([k]) => re.test(k)).reduce((a, b) => a + b[1], 0), by = {}; chain.forEach(c => by[c.src] = (by[c.src] || 0) + 1);
console.log(JSON.stringify({ seri /* yıl, GSYH, memnuniyet, kıtlık, devlet kontrolü, savunma payı */, neden, frenler, memKalem: Po.satBreakdown(s).parts.slice().sort((a, b) => a[1] - b[1]).slice(0, 5).map(p => p[0] + ' ' + p[1].toFixed(1)), strateji: strat, tohum: +seed, doviz: bak === 'elle' ? 'elle' : 'bakanlik', bitis: CW.dateStr(s.t), son: wins, zafer: (s.vic && s.vic.won || []), anlar, anKatki: CW.Moments ? CW.Moments.total(s) : '', anBekleyen: s.mom ? s.mom.q.map(x => x.id) : [], rejim: Po.regime(s), yasalar: s.laws,
  zincir: { n: chain.length, kaynak: by, liste: chain, acilan: born.length }, ittifak: s.palli ? s.palli.n || 0 : 0, siyasiFatura: f(/^al_/), engellenen: s.palli ? s.palli.blk || 0 : 0, meydanOkuma: f(/^amb_challenge/), ayaklanma: f(/revolt|plot/), veliaht: f(/^heir_race/), lider: s.leaders.length, yasa: { deneme: lawTry, ret: lawNo, ittifakEngeli: lawBlock },
  ort: Object.fromEntries(Object.entries(av).map(([k, v]) => [k, +(v / Math.max(1, avN)).toFixed(1)])), guc: { enAz: Math.round(pw.min), alti50Ay: pw.lt50, enYuksekAday: Math.round(pw.throne) }, abd: { ay: lines, tepkiliAy: usAll, olay: Object.keys(fired).filter(k => /^us_|^coop_/.test(k)) }, blokKrizi: s.blocs ? s.blocs.log.concat(s.blocs.plog || []).map(l => CW.year(l.t) + ' ' + l.cid + (l.b ? '-' + l.b : '') + ' ' + l.k + ' ' + l.res) : [],
  cizgi: s.line ? { son: s.line.k, ay: lineM, degisim: s.history.filter(h => /çizgisi değişti/.test(h.text)).map(h => CW.year(h.t) + ' ' + h.text.split(': ')[1]) } : null, uydu, pencere: { yil: winY, enCok: Math.max(...Object.values(winY)), top: Object.values(winY).reduce((a, b) => a + b, 0) },
  rezerv: { son: Math.round(s.econ.reserves), enYuksek: Math.round(resMax), enAzAyIthalat: +fx.minCover.toFixed(1), ucAyAltiAy: fx.lt3, yillikBorcAltiAy: fx.serv, ithalatKesintiAy: fx.cut, gecikmeAy: fx.arr, gidaAcigiAy: fx.food, ithalatYil: Math.round((s.econ.trade || {}).imp || 0), harcama: Object.fromEntries(Object.entries((s.fx || {}).tot || {}).map(([k, v]) => [k, Math.round(v)])) },
  dunya: { ortak: CW.USStrat.partners(s).length, pay: +(CW.Victory.worldShare ? (x => typeof x === 'number' ? x : x.su || 0)(CW.Victory.worldShare(s)) : 0).toFixed(3), gerilimOrt: Math.round(tens / Math.max(1, fx.n)), cinGuven: has('CHN') ? Math.round(s.rel.CHN.SU.trust) : null, kopus: !!s.flags.sinoSplit, abdGuven: Math.round(s.rel.USA ? s.rel.USA.SU.trust : 0) },
  hedefler: s.leaders.map((L, i) => { const g = i === s.leaders.length - 1 ? s.lgoal : null, h = L.hedef; return CW.year(L.from) + ' ' + L.name + ': ' + (h ? h.n + ' = ' + (h.st === 'ok' ? 'tuttu ' : 'tutmadı ') + CW.year(h.t) : g ? CW.LeadGoal.view(s).line : 'hedef yok'); }),
  toplum: { asama: CW.Society.stage(s), memnuniyet: sat, son: Math.round(s.satisfaction), parti: Math.round(s.partySupport) }, gsyh: Math.round(s.econ.gdp), guard: (CW.Guard.errors || []).length, gecersiz: AP.badNumbers(s).length, uygulanamayan: AP.failures.length, kayitKB: Math.round(JSON.stringify(s).length / 1024), sn: Math.round((Date.now() - t0) / 1000) }));
