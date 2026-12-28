// V0.11.5 hareketli blok ölçümü; yalnız ölçer. Kullanım: node tools/measure-partner.cjs <kök> <tohum> <karma|guclu|zayif|oturmus> [ay=120]
// Oyuncu kaydı herkese açık depoya konmadığı için geç dönem bloğu burada kurulur: oyun 1975'e kadar varsayılan ilerler; sonra büyük ve orta ülkeler ortağımız olur,
// Çin ve Japonya bizden büyük, Hindistan ve Brezilya bize yakın büyüklükte başlar. karma: güvenler farklı; guclu/zayif: aynı ülkelerin güveni ve bağı baştan güçlü ya da zayıf.
// oturmus: 1995'te, yıllardır süren blok; Washington'ın toplu yakınlaşmaya karşı atağı başlamaz (Surge başlangıcı yeniden yazılır), güvenler 10–65 arası.
'use strict';
const path = require('path'), [kok, seed, bag, ay] = process.argv.slice(2), root = path.resolve(kok);
const CW = require(root + '/tests/load.cjs')(), AP = require(root + '/tests/autoplay.cjs'); CW.buildMapIndex();
const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), dec = x => AP.autoDecide(CW, x), go = () => { const r = CW.Turn.advanceMonth(s, dec); if (s.phase === 'over') CW.Turn.continueAfter(s); return r.ok; };
while (CW.year(s.t) < (bag === 'oturmus' ? 1995 : 1975)) if (!go()) break;
const su = s.econ.gdp * 3.8, BIG = { CHN: 1.6, JPN: 1.2, IND: 0.9, BRA: 0.7, FRA: 0.6, IDN: 0.4, EGY: 0.15, ISR: 0.08, PAK: 0.12, IRN: 0.15, IRQ: 0.1, ARG: 0.25, MEX: 0.2, NGA: 0.1, DZA: 0.08, SYR: 0.05 }, izle = [];
Object.keys(BIG).forEach((id, i) => {
  const c = s.countries[id]; if (!c || !c.alive || s.sats[id]) return; c.gdp = Math.max(c.gdp, su * BIG[id]); if (id === 'ISR' || id === 'IRQ' || id === 'PAK') return; // rakip tarafta kalanlar
  c.suStatus = i % 4 === 3 ? 'strategic' : 'ally'; const t = bag === 'guclu' ? 75 : bag === 'zayif' ? 0 : bag === 'oturmus' ? [40, 30, 55, 25, 65, 10][i % 6] : [26, 20, 66, 25, 30, 50][i % 6]; c.relBase = c.relBase || {}; c.relBase.SU = bag === 'guclu' ? 40 : bag === 'zayif' ? -30 : bag === 'oturmus' ? 25 : (c.relBase.SU || 0); s.rel[id].SU.trust = t; c.dep = bag === 'guclu' ? 50 : bag === 'zayif' ? 0 : bag === 'oturmus' ? 30 : 15; izle.push(id);
});
if (bag === 'oturmus') { s.surge = null; CW.Surge.init(s); }
const st0 = {}, f0 = {}, ev = {}, blok = [], q = CW.Events.queue; Object.values(s.countries).forEach(c => { st0[c.id] = c.suStatus; f0[c.id] = c.suStatus; });
let dosya = 0; const seen = new Set(s.decisions.map(d => d.id)), L0 = (s.blocs.log || []).length, riv = [];
CW.Events.queue = function (x, id, c) { const n = x.decisions.length, r = q.apply(this, arguments); if (id === 'riv_choice' && x.decisions.length > n) riv.push(CW.year(x.t) + ' ' + c.a + '-' + c.b + ' ' + c.why); return r; };
const p0 = CW.Victory.worldShare(s), t0 = Date.now(), N = +(ay || 120), dus = []; let yil = {};
for (let i = 0; i < N; i++) {
  const ok = CW.Turn.advanceMonth(s, x => { x.decisions.forEach(d => { if (!seen.has(d.id)) { seen.add(d.id); dosya++; const y = CW.year(x.t); yil[y] = (yil[y] || 0) + 1; const k = d.ev || d.kind; ev[k] = (ev[k] || 0) + 1; } }); dec(x); }).ok; if (s.phase === 'over') CW.Turn.continueAfter(s); if (!ok) break;
  izle.forEach(id => { const c = s.countries[id], R = CW.Diplomacy.RANK; if ((R[c.suStatus] || 0) < (R[f0[id]] || 0)) dus.push(CW.year(s.t) + ' ' + id + ' ' + f0[id] + '>' + c.suStatus + ': ' + ((CW.Needs.lostWhy && CW.Needs.lostWhy(s, c)) || '-')); f0[id] = c.suStatus; });
}
const ms = (Date.now() - t0) / N; (s.blocs.plog || []).forEach(l => blok.push(CW.year(l.end) + ' ' + l.k + ' ' + l.cid + ' ' + l.res)); (s.blocs.log || []).slice(0).forEach((l, i) => { if (i >= L0) blok.push(CW.year(l.t === undefined ? s.t : l.t) + ' ' + l.k + ' ' + l.cid + ' ' + l.res); });
console.log(JSON.stringify({ surum: CW.VERSION, tohum: +seed, bag, ms: +ms.toFixed(1), dosya, enCokYil: Math.max(...Object.values(yil)), blok, rekabet: riv, pay: [+p0.toFixed(3), +CW.Victory.worldShare(s).toFixed(3)], kalan: izle.filter(id => (CW.Diplomacy.RANK[s.countries[id].suStatus] || 0) >= 2).length + '/' + izle.length, esit: izle.filter(id => CW.Partner && CW.Partner.eq(s.countries[id])), dusen: dus, net: CW.Partner ? izle.slice(0, 5).map(id => id + ' ' + CW.Partner.net(s, id)).join(', ') : null, dosyaTuru: Object.entries(ev).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x.join(' ')).join(', ') }));
process.exit();
