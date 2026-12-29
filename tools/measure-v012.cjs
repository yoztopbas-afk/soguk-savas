// V0.12 ölçümleri (GitHub'da koşar). Kullanım: node tools/measure-v012.cjs <kriz | dosya tohum>; KOK=<klasör> eski sürümü ölçer
const R = require('path').resolve(process.env.KOK || require('path').join(__dirname, '..')), CW = require(R + '/tests/load.cjs')(); CW.buildMapIndex(); const AP = require(R + '/tests/autoplay.cjs');
const oyna = (seed, ay) => { const s = CW.newGame({ seed }); AP.autoDecide(CW, s); for (let i = 0; i < ay && s.phase === 'play'; i++) CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); return s; };
const M = {};
// 6 kriz: aynı tohum ve aynı cevap, önce her ay dosya (krizDosya.her = 1), sonra süren tutum
M.kriz = () => {
  const K = CW.TUNE.krizDosya, L = [[3, 'base_CUB', 'hotline'], [5, 'backyard_MEX', 'hotline'], [7, 'berlin', 'hold'], [11, 'base_EGY', 'hold'], [21, 'berlin', 'hotline'], [33, 'backyard_BRA', 'hold']]; let ta = 0, tb = 0, ayni = 0;
  L.forEach(([seed, neden, tutum]) => {
    const s0 = oyna(seed, 130); s0.crisis = null; s0.decisions = []; s0.flags.hotline = s0.t; s0.tension = 85; CW.Military.crisisCheck(s0, neden);
    const kos = her => {
      const s = CW.deep(s0), k = s.crisis, iz = [], neler = []; let n = 0; K.her = her;
      const cevap = x => { const d = x.decisions.filter(q => q.ev === 'crisis_turn')[0]; x.decisions = x.decisions.filter(q => q === d); if (!d) return; n++; neler.push(x.crisis.neden || (n === 1 ? 'kriz başladı' : 'aylık')); CW.Events.choose(x, d.id, CW.Events.options(x, d).findIndex(q => (tutum === 'hotline' ? /^Doğrudan hattı/ : /^Tutumu koru/).test(q.t))); };
      cevap(s); let ay = 0; for (; ay < 36 && s.phase === 'play' && s.crisis === k; ay++) { CW.Turn.advanceMonth(s, cevap); iz.push([s.rng, s.uid, s.crisis && s.crisis.level, s.tension, s.econ.gdp, s.econ.reserves, s.us.gdp]); }
      return { n, ay, iz: JSON.stringify(iz), neler, son: s.phase === 'over' ? 'nükleer savaş' : s.crisis === k ? 'sürüyor' : 'kapandı' };
    };
    const a = kos(1), b = kos(0); K.her = 0; ta += a.n; tb += b.n; if (a.iz === b.iz) ayni++;
    console.log(`tohum ${seed} ${neden} (${tutum}): ${a.ay} ay, dosya ${a.n} -> ${b.n}, sonuç ${a.son} / ${b.son}, ${a.iz === b.iz ? 'AYNI' : 'AYRILDI'}; yeni dosyalar: ${b.neler.join(' · ')}`);
  });
  console.log(`TOPLAM: 6 krizde dosya ${ta} -> ${tb}; kriz başına ${(ta / 6).toFixed(1)} -> ${(tb / 6).toFixed(1)}; aynı sonuç ${ayni}/6`); if (ayni < 6) process.exitCode = 1;
};
// 30 yıl, ticaret ve ortaklık kuran oyuncu: elle cevaplanan dosyalar ve kuralın kapattıkları, ilk ve ikinci 15 yıl ayrı.
// Oyuncu aynı tür dosyaya hep aynı cevabı verir; kutu öne çıkınca kuralı açar; sınır yükseltme seçeneği varsa onu seçer.
M.dosya = seed => {
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), Ru = CW.Rules, P = require('./land-plays.cjs')(CW, s), sayac = () => ({ el: {}, kural: 0, acilan: [] }), D = [sayac(), sayac()]; let k = D[0];
  const sayi = () => { const n = s.rules && s.rules.y && s.rules.y.n || {}; return Object.values(n).reduce((a, b) => a + b, 0); }; let yil = 0, on = 0; const isle = () => { const y = s.rules && s.rules.y ? s.rules.y.year : 0, v = sayi(); k.kural += y === yil ? v - on : v; yil = y; on = v; }; const DO = { crisis_turn: [/^Doğrudan hattı/, /teklifini kabul et/, /^Tutumu koru/], rival_dossier: [/yıllık sınırı/, /^Hepsine/, /riski olanlara/], us_rival: [/yıllık sınırı/, /^Teklifi karşıla/], home_offer: [/de başlat \(/, /^Bakanlığa/], plant_old: [/^Yenile/, /^Yerli/], inst_dispute: [/^Uzlaşma/], treaty_renew: [/^(Uzat|Hepsini uzat)/, /^Yardımsız/], org_item: [], republic_demand: [/yatırım/], need_renew: [/./], need_apply: [/./] };
  const cevap = x => { let g = 0; while (x.decisions.length && g++ < 40 && x.phase === 'play') {
    const d = x.decisions[0], ad = d.ev || d.kind, O = CW.Events.options(x, d); let i = -1; k.el[ad] = (k.el[ad] || 0) + 1; for (const r of DO[ad] || []) { i = O.findIndex(o => !o.why && r.test(o.t)); if (i >= 0) break; } if (d.kind === 'proposal' && CW.Rules.of(d) === 'req' && !O[0].why && x.econ.reserves > 1500) i = 0; if (i < 0) i = CW.Events.defaultIdx(x, d);
    const hot = !Ru.of(d) || Ru.get(x, Ru.of(d)) ? null : Ru.habit(x, d), L = Ru.learn(x, d, i), pk = L ? Ru.pickOf(x, d, i) : -1, m = Ru.mark ? Ru.mark(x, d, i) : Ru.of(d) ? { d, i: pk } : null;
    if (!CW.Events.choose(x, d.id, i).ok) { const j = O.findIndex(o => !o.why); if (j < 0 || !CW.Events.choose(x, d.id, j).ok) x.decisions = x.decisions.filter(q => q !== d); }
    if (m) Ru.answered(x, m.d, m.i); if (hot && L) { Ru.set(x, L, true, pk); k.acilan.push(CW.dateStr(x.t) + ' ' + L); Ru.month(x); }
  } };
  let ay = 0; for (; ay < 360 && s.phase === 'play'; ay++) { k = D[ay < 180 ? 0 : 1]; cevap(s); P.baris(ay + 1); CW.Turn.advanceMonth(s, cevap); isle(); }
  const top = o => Object.values(o).reduce((a, b) => a + b, 0); console.log(JSON.stringify({ surum: CW.VERSION, tohum: +seed, ay, son: CW.dateStr(s.t), rezerv: Math.round(s.econ.reserves), donem: D.map(d => ({ elle: top(d.el), kuralla: d.kural, acilan: d.acilan, turler: Object.fromEntries(Object.entries(d.el).sort((a, b) => b[1] - a[1]).slice(0, 14)) })) }));
};
// 40 yıl: ülkeler arası savaşların sayısı, süresi, sonucu; SSCB'nin savaşları ayrı; dosya sayısı. Oyuncu: pasif ya da toprak (savaş açan)
M.savas = (seed, oyun) => {
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), play = require('./land-plays.cjs')(CW, s)[oyun], AP = require(R + '/tests/autoplay.cjs'); let dosya = 0, teklif = 0, abd = 0, ay = 0; const gor = new Set();
  const say = () => s.decisions.forEach(d => { if (gor.has(d.id)) return; gor.add(d.id); dosya++; if (d.ev === 'peace_offer') teklif++; }), dec = x => { say(); AP.autoDecide(CW, x); };
  for (; ay < 480 && s.phase === 'play'; ay++) { dec(s); if (play) play(ay + 1); CW.Turn.advanceMonth(s, dec); }
  s.history.forEach(h => { if (/^ABD .* çekildi: Amerikan halkı/.test(h.text)) abd++; });
  const W = s.wars.filter(w => w.type === 'interstate' && !w.insurgent), oz = L => { const b = L.filter(w => !w.active), son = {}; b.forEach(w => { son[w.result] = (son[w.result] || 0) + 1; }); return { sayi: L.length, suren: L.length - b.length, sure: b.length ? Math.round(b.reduce((a, w) => a + w.months, 0) / b.length * 10) / 10 : 0, A: son.A || 0, B: son.B || 0, ates: son.ceasefire || 0 }; };
  const biz = w => w.a.includes('SU') || w.b.includes('SU'); console.log(JSON.stringify({ tohum: +seed, oyun, ay, bitis: s.over ? String(s.over.type || s.over.id || JSON.stringify(s.over)).slice(0, 40) : '', dosya, teklif, abdCekildi: abd, oteki: oz(W.filter(w => !biz(w))), biz: oz(W.filter(biz)) }));
};
// Uzun koşu: verilen yıla kadar oynanmış durumdan 10 yıl daha; bekçi açık, bozuk sayı aranır, kaydet-aç aynı sonucu vermeli
M.uzun = (yil, seed, oyun) => {
  const AP = require(R + '/tests/autoplay.cjs'); CW.Guard.test = true; CW.Guard.reset(); const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), dec = x => AP.autoDecide(CW, x), P = require('./land-plays.cjs')(CW, s)[oyun]; let g = 0;
  while (s.phase === 'play' && CW.year(s.t) < +yil) { dec(s); if (P) P(++g); CW.Turn.advanceMonth(s, dec); }
  const r = CW.Save.deserialize(CW.Save.serialize(s)), z = r.state, t0 = CW.dateStr(s.t); let i = 0; const git = x => { for (i = 0; i < 120 && x.phase === 'play'; i++) CW.Turn.advanceMonth(x, dec); }; git(s); const n = i; git(z);
  const duz = x => { const y = JSON.parse(JSON.stringify(x)); delete y._rep; return y; }, a = duz(s), b = duz(z), fark = Object.keys(Object.assign({}, a, b)).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])), bad = AP.badNumbers(s).concat(AP.badNumbers(z)), e = CW.Guard.errors;
  const ok = r.ok && CW.year(CW.Save.deserialize(CW.Save.serialize(s)).state.t) >= +yil && n > 0 && !fark.length && !bad.length && !e.length; console.log((ok ? 'GEÇTİ ' : 'KALDI ') + JSON.stringify({ yil: +yil, tohum: +seed, oyun, baslangic: t0, ay: n, son: CW.dateStr(s.t), evre: s.phase, fark, bozuk: bad.slice(0, 4), bekci: CW.Guard.report(4) })); if (!ok) process.exitCode = 1;
};
if (!M[process.argv[2]]) { console.error('Ölçüm adı: ' + Object.keys(M).join(', ')); process.exit(2); }
M[process.argv[2]](...process.argv.slice(3));
