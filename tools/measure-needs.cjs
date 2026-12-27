// V0.11.2: "kim kime muhtaç" ölçümü (sim/needs.js). Durumları karşılaştırır; hedef sayı yoktur.
// Kullanım: node tools/measure-needs.cjs emir <kayıt.json> | durum <tohum> | kalma <tohum> | sayi <tohum>
//   emir: kayıttaki ekonomik ortaklara "stratejik ortak" emri, 24 ay. durum: Küba ve Mısır. kalma: ihtiyacı biten ülke, tesis varken ve yokken. sayi: 1960, 1970, 1980.
'use strict';
const CW = require('../tests/load.cjs')(), fs = require('fs');
const N = CW.Needs, D = CW.Diplomacy, L = CW.Loop, [mode, arg] = process.argv.slice(2), seed = +arg || 1, f = v => CW.fmt(v);
const dec = s => s.decisions.filter(d => d.critical).forEach(d => CW.Events.choose(s, d.id, CW.Events.defaultIdx(s, d)));
const run = (s, n, h) => { for (let i = 0; i < n && s.phase === 'play'; i++) { if (h) h(s); CW.Turn.advanceMonth(s, dec); } return s; };
const until = (s, y) => { while (s.phase === 'play' && CW.year(s.t) < y) CW.Turn.advanceMonth(s, dec); return s; };
if (mode === 'emir') {
  CW.newGame({ seed: 1 }); const s = CW.Save.deserialize(fs.readFileSync(arg, 'utf8')).state, ids = Object.keys(s.countries).filter(i => s.countries[i].alive && s.countries[i].suStatus === 'econ');
  console.log(CW.Orders.start(s, ids, 'strategic', 2).msg); const o = s.orders.list[0]; let q = 0;
  for (let i = 0; i < 24; i++) { CW.Turn.advanceMonth(s, dec); s.decisions.slice().forEach(d => { if (d.ev === 'order_need' || d.ev === 'order_ask') { q++; CW.Events.choose(s, d.id, 0); } }); }
  console.log('Soru dosyası: ' + q); ids.forEach(i => { const x = o.c[i], h = x.how && x.how.strategic; console.log('EMIR | ' + CW.cname(s, i) + ' | ' + (x.st === 'done' ? 'stratejik ortak' : 'olmadı') + ' | ' + (h ? h.txt + ' | ' + h.why : '— | ' + (x.why || x.now))); });
}
if (mode === 'durum') {
  const s = CW.newGame({ seed }), P = (e, id) => console.log('DURUM | ' + seed + ' | ' + e + ' | ' + f(N.target(s, id)) + ' | ' + (N.target(s, id) >= CW.TUNE.needs.on ? 'muhtaç' : 'değil') + ' | ' + (N.parts(s, id).map(p => p[0] + ' ' + CW.sgn(p[1])).join(', ') || 'kalem yok'));
  P('Küba 1953', 'CUB'); P('Mısır 1953', 'EGY'); until(s, 1961); P('Küba 1961 (' + s.countries.CUB.leader + ')', 'CUB'); P('Mısır 1961', 'EGY');
  const w = D.pk('EGY', 'ISR'); s.wars.filter(x => x.active && (x.a.concat(x.b)).includes('EGY')).forEach(x => { x.active = false; });
  const u0 = s.rel.EGY.USA.trust; s.rel.EGY.USA.trust = 0; s.pairs[w] = 85; s.wars.push({ id: 'olcum', name: 'Ölçüm savaşı', a: ['EGY'], b: ['ISR'], active: true }); P('Mısır savaşta, ABD ile arası açık', 'EGY');
  s.rel.EGY.USA.trust = 30; P('Mısır savaşta, ABD ile arası iyi (30)', 'EGY'); s.wars.pop(); s.pairs[w] = 25; P('Mısır barışta, ABD ile arası iyi (30)', 'EGY'); s.rel.EGY.USA.trust = u0;
}
if (mode === 'kalma') ['EGY', 'CUB', 'SYR'].forEach(id => [0, 1, 3].forEach(n => {
  const s = until(CW.newGame({ seed }), 1961), c = s.countries[id], S = L.init(s); c.suStatus = 'strategic'; c.flags.stSince = s.t; c.flags.lastSt = 'strategic'; s.rel[id].SU.trust = 30; s.needs.c[id] = { v: 45, n: 1 };
  for (let i = 0; i < n; i++) S.inv.push({ uid: ++S.n, k: ['dam', 'light', 'steel'][i], id, g: null, t: s.t - 60, on: s.t - 1, left: 0, months: 60, perR: 0, perF: 0, q: 1, st: 'on', paidR: 0, paidF: 0, got: 0, gotG: 0, v: 50, goods: 5, fx: 1, real: 6 });
  let p = null, w = null; for (let i = 0; i < 40 && s.needs.c[id] && s.needs.c[id].n; i++) { s.rel[id].USA.trust = 30; s.rel[id].SU.trust = Math.max(25, s.rel[id].SU.trust); c.flags.embargo_USA = false; s.wars.forEach(x => { if (x.a.concat(x.b).includes(id)) x.active = false; }); Object.keys(s.pairs).forEach(k => { if (k.includes(id)) s.pairs[k] = Math.min(20, s.pairs[k]); }); if (s.needs.c[id].w !== undefined && w === null) w = s.t; p = N.stay(s, id); CW.Turn.advanceMonth(s, dec); }
  console.log('KALMA | ' + seed + ' | ' + c.name + ' | ' + n + ' tesis | ihtimal %' + f(p * 100) + ' | ' + (c.suStatus === 'strategic' ? 'kaldı' : 'gitti (' + c.suStatus + '): ' + (c.flags.lostWhy || {}).why) + ' | haberden ' + (w === null ? '—' : s.t - w) + ' ay sonra');
}));
if (mode === 'sayi') {
  const s = CW.newGame({ seed }); let bad = 0, app = 0; [1960, 1970, 1980].forEach(y => { while (s.phase === 'play' && CW.year(s.t) < y) { const t = s.needs && s.needs.appT; CW.Turn.advanceMonth(s, dec); if (s.needs.appT !== t) app++; Object.values(s.countries).forEach(c => { const w = c.flags && c.flags.lostWhy; if (w && w.bad && w.t === s.t) bad++; }); } const I = Object.keys(s.countries).filter(i => !N.out(s, i)), A = I.filter(i => N.needy(s, i)); console.log('SAYI | ' + seed + ' | ' + y + ' | ' + A.length + '/' + I.length + ' | ' + A.map(i => CW.cname(s, i) + ' ' + f(N.val(s, i))).join(', ')); });
  console.log('SEBEP | ' + seed + ' | sebepsiz ayrılık ' + bad + ' | başvuru dosyası ' + app);
}
