// V0.11.4 toprak ölçümü. Kullanım: node tools/measure-land.cjs <klasör> <tohum> <pasif|toprak|baris> [ay]
// Aynı araç eski sürümü de ölçer (klasör: ../once). Yazar: bölünen ve toprak değiştiren ülke sayısı, dünya nüfusu ve GSYH'si,
// bir ayda kaybolan ya da yoktan doğan pay (atlama), kayıt boyu ve ay ilerletme süresi. Yalnızca ölçer; katsayı değiştirmez.
const path = require('path'), fs = require('fs');
// --ozet <klasör>: ölçüm dosyalarını tek satırlık tabloya döker
if (process.argv[2] === '--ozet') {
  const K = process.argv[3]; console.log(['tohum', 'sürüm', 'oyun', 'ms/ay', 'nüfus', 'GSYH', 'atlama', 'bölünen', 'değişen', 'devir', 'savaş', 'iç', 'berabere', 'donmuş', 'pencere/yıl', 'geri', 'geri dönen', 'zorla dönen', 'devlet sav.', 'kayıt KB', 'biz GSYH', 'memn.', 'ortak', 'refah', 'bitiş'].join('\t'));
  fs.readdirSync(K).filter(f => /^toprak_.*json$/.test(f)).sort().forEach(f => { let x; try { x = JSON.parse(fs.readFileSync(path.join(K, f), 'utf8')); } catch (e) { console.log(f + '\tBOZUK'); return; }
    console.log([x.tohum, x.surum, x.oyun, x.msAy, x.dunyaNufus, x.dunyaGSYH, x.atlama, x.bolunen.length, x.degisen, x.devir, x.savas, x.icSavas, x.icBeraber, x.donmus, x.pencereYil, x.geriSavas, x.geriDonen, x.zorlaDonen, x.devletSavas, x.kayitKB, CW_r(x.biz.gsyh + x.biz.birlik * 150 / 570), x.biz.mem, x.biz.ortak, x.biz.refah, x.bitis ? JSON.stringify(x.bitis).slice(0, 40) : x.son].join('\t')); });
  process.exit(0);
}
function CW_r(x) { return Math.round(x * 10) / 10; }
const [dir, seed, oyun, lim] = process.argv.slice(2), root = path.resolve(dir || '.'), N = +(lim || 464); // 464 ay: Kasım 1991
const CW = require(path.join(root, 'tests/load.cjs'))(), AP = require(path.join(root, 'tests/autoplay.cjs')); CW.buildMapIndex();
const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), Dp = CW.Diplomacy, L = CW.Land, P = require('./land-plays.cjs')(CW, s), play = P[oyun || 'pasif'];
if (play === undefined) throw new Error('Bilinmeyen oynayış: ' + oyun);
const G = 570 / 150, col = t => { const m = CW.MAPIDX[t], a = m ? m.a : 100; return [0.003 * a + 0.4, 0.0012 * a + 0.3]; };
// Dünya toplamı: devletler, Birlik (ortak ekonomi + ayrı hesaplı cumhuriyetler), hesabı tutulmayan sömürgeler (bağımsızlıktaki formül) ve bölgelerde bekleyen pay
const world = () => {
  let p = 0, g = s.econ.gdp * G + s.us.gdp;
  Object.values(s.countries).forEach(c => { if (!c.alive || c.id === 'SU') return; p += c.pop; if (c.id !== 'USA') g += c.gdp; });
  Object.values(s.reps).forEach(r => { if (r.status !== 'member') return; p += r.pop; if (r.econ) g += r.econ.gdp; });
  Object.keys(s.colonies).forEach(t => { const x = col(t); p += x[0]; g += x[1]; });
  if (L) { const x = L.idle(s); p += x.pop; g += x.gdp; }
  return [p, g];
};
const owns = () => { const o = {}; Object.keys(s.terr).forEach(t => { o[t] = s.colonies[t] ? 'col' : s.terr[t]; }); if (L) L.list(s).forEach(e => { o[e.id] = e.o; }); return o; };
let W = world(), O = owns(), ms = 0, worst = 0, ay = 0; const jump = [], moves = [], split = new Set(), chg = new Set(), win = {};
const ad0 = CW.Events.addDecision; CW.Events.addDecision = function (x, d) { const y = CW.year(s.t); if (x === s) win[y] = (win[y] || 0) + 1; return ad0.apply(this, arguments); };
const alive0 = new Set(Object.keys(s.countries));
// V0.12: geri alma savaşları ve zorla dönen bölgeler
const uyari = []; let sonU = -1; const engel = {}, geri = [], donen = [], mv0 = L ? L.move : null;
if (L) L.move = function (x, id, to, o) { const e = L.at(x, id), g = x === s && o && o.zor && e && !e.kol && e.asil === to, f = g ? L.owner(x, id) : null, r = mv0.apply(this, arguments); if (g && r) donen.push(CW.dateStr(x.t) + ' ' + id + ': ' + f + '>' + to); return r; };
for (let i = 1; i <= N && s.phase === 'play'; i++) {
  const h0 = s.history.length;
  AP.autoDecide(CW, s); if (play) play(i);
  const t0 = process.hrtime.bigint(), r = CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
  const dt = Number(process.hrtime.bigint() - t0) / 1e6; ms += dt; worst = Math.max(worst, dt); ay++;
  if (!r.ok) break;
  if (CW.Reclaim && s.t % 3 === 2) L.list(s).forEach(r => { const a = r.e.asil; if (!a || a === r.o || r.e.kol) return; const n = CW.Reclaim.why(s, a, r.o, r.id) || 'AÇIK', k = a + '<' + r.o + ' ' + r.id, m = engel[k] = engel[k] || {}, h = s.pairs[Dp.pk(a, r.o)] || 0, A = s.countries[a], B = s.countries[r.o];
    m[n] = (m[n] || 0) + 3; if (n !== 'son savaş çok yeni' && A && B) (m.durum = m.durum || []).push([CW.year(s.t), Math.round(h), +(CW.Reclaim.force(s, a) / CW.Reclaim.force(s, r.o)).toFixed(2), +(A.ww || 0).toFixed(2), +A.stab.toFixed(2)].join('/')); });
  if (s.recl && s.recl.cur && s.recl.cur.t !== sonU) { sonU = s.recl.cur.t; uyari.push(CW.dateStr(sonU) + ' ' + s.recl.cur.a + '<' + s.recl.cur.b + ' ' + s.recl.cur.id); }
  s.wars.forEach(q => { if (q.recl && !q.olc) { if (!q.active) { geri.push(CW.dateStr(q.start) + ' ' + q.name + ' (' + q.a[0] + '>' + q.b[0] + ') ' + q.result + (L.owner(s, q.recl) === q.a[0] ? ' döndü' : ' dönmedi') + ', ' + (q.end - q.start) + ' ay'); q.olc = 1; } } });
  const w = world(), x = [w[0] / W[0] - 1, w[1] / W[1] - 1], o = owns(), neden = s.history.slice(h0).filter(h => /bağımsız|birleş|bölün|ilhak|katıl|varlığını|yönetim|işgal|iade|geçti|ayrıl|kıtlık/i.test(h.text)).map(h => h.text);
  if (x[0] < -0.0005 || x[0] > 0.005 || x[1] < -0.012 || x[1] > 0.02) jump.push({ t: CW.dateStr(s.t), pop: CW.round(x[0] * 100, 3), gdp: CW.round(x[1] * 100, 3), neden: neden.slice(0, 3) });
  const K = new Set(Object.keys(o).concat(Object.keys(O))); K.forEach(k => {
    const a = O[k] || (L && L.reg(k) ? O[L.reg(k).t] : null), b = o[k] || (L && L.reg(k) ? o[L.reg(k).t] : null); if (a === b || a === 'col' || b === 'col') return;
    if (L && L.reg(k) && O[L.reg(k).t] !== o[L.reg(k).t]) return; // toprağıyla birlikte geçti
    moves.push(CW.dateStr(s.t) + ' ' + k + ': ' + a + '>' + b); [a, b].forEach(c => { if (c) chg.add(c); });
  });
  Object.keys(s.countries).forEach(c => { if (!alive0.has(c)) { alive0.add(c); if (s.countries[c].flags && s.countries[c].flags.splitFrom) split.add(c + '<' + s.countries[c].flags.splitFrom); } });
  W = w; O = o;
}
const e = s.econ, savasSay = s.wars.length, ic = s.wars.filter(w => w.type === 'civil'), out = {
  surum: CW.VERSION, tohum: +seed, oyun: oyun || 'pasif', son: CW.dateStr(s.t), bitis: s.over || null, ay, msAy: CW.round(ms / ay, 1), enYavas: CW.round(worst, 0), kayitKB: Math.round(CW.Save.serialize(s).length / 1024),
  dunyaNufus: CW.round(W[0], 0), dunyaGSYH: CW.round(W[1], 0), atlama: jump.length, bolunen: [...split], degisen: chg.size, devir: moves.length, savas: savasSay, icSavas: ic.length, icBeraber: ic.filter(w => w.result === 'ceasefire').length,
  geriSavas: s.wars.filter(q => q.recl).length, geriDonen: geri.filter(q => / döndü/.test(q)).length, zorlaDonen: donen.length, devletSavas: s.wars.filter(q => q.type === 'interstate').length, uyari, geriler: geri, donenler: donen, engel: Object.fromEntries(Object.entries(engel).map(([k, m]) => [k, Object.assign({}, m, { durum: (m.durum || []).filter((x, i, D) => i % 4 === 0 || i === D.length - 1).slice(0, 12) })])), niyet: s.recl ? s.recl.w : null,
  donmus: L ? (s.land && s.land.fr || []).length : null, bolge: L ? L.list(s).map(x => x.id + ':' + x.o + ':' + x.st) : null,
  pencereYil: CW.round(Object.values(win).reduce((a, b) => a + b, 0) / Math.max(1, ay / 12), 1),
  biz: { gsyh: CW.round(e.gdp, 1), birlik: CW.round(CW.sum(Object.values(s.reps), r => r.status === 'member' && r.econ ? r.econ.gdp : 0), 1), mem: CW.round(s.satisfaction, 1), kontrol: CW.round(s.control, 1), guc: CW.round(s.power, 1), rezerv: Math.round(e.reserves), borc: CW.round((e.domDebt || 0) / Math.max(1, e.gdp * e.P), 2), gerilim: CW.round(s.tension, 1), raf: CW.round(1 - e.shortage, 3), itibar: CW.round(s.culture.prestige, 1), cazibe: CW.round(s.culture.soft, 1), abd: Math.round(s.us.gdp), ortak: Object.values(s.countries).filter(c => c.alive && ['ally', 'dependent', 'strategic', 'econ', 'satellite'].includes(c.suStatus)).length, refah: CW.Welfare ? CW.round(CW.Welfare.now(s).su, 1) : null },
  hamle: P.say, atlamalar: jump, devirler: moves
};
console.log(JSON.stringify(out, null, 1));
