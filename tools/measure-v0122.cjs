// V0.12.2 ölçümü; yalnız GitHub'da koşar. Kullanım: node tools/measure-v0122.cjs cag <tohum> yok|share|race|race0|raceY|us|split  (KOK=<klasör> eski sürümü ölçer)
// Dünya, oyuncunun 2007 kampanyasına benzetilir: 120'den çok ortak, Çin ABD'nin 1,6 ve bizim 2,1 katımız. Kayıt dosyası kullanılmaz, durum burada kurulur.
'use strict';
const R = require('path').resolve(process.env.KOK || require('path').join(__dirname, '..')), CW = require(R + '/tests/load.cjs')(); CW.buildMapIndex(); const AP = require(R + '/tests/autoplay.cjs');
const M = {}, yaz = o => console.log(JSON.stringify(Object.assign({ surum: process.env.KOK ? 'once' : 'sonra' }, o)));
if (process.env.AYAR) Object.assign(CW.TUNE.pole, JSON.parse(process.env.AYAR));
const OK = { econ: 1, strategic: 1, ally: 1 }, kim = s => Object.values(s.countries).filter(c => c.alive && s.rel[c.id] && OK[c.suStatus] && !CW.Pole.has(s, c.id)).map(c => c.id);
// Bot her dosyanın bütün seçeneklerini okur, sonra varsayılan cevabı verir
const okunan = { dosya: 0, secenek: 0, hata: [] };
const oku = (s, seen) => { s.decisions.forEach(d => { if (seen.has(d.id)) return; seen.add(d.id); okunan.dosya++; try { const f = CW.Events.DEFS[d.ev], t = [d.title, d.text]; if (d.kind === 'event' && f) { if (f.titleFn) t.push(f.titleFn(s, d.ctx)); if (typeof f.text === 'function') t.push(f.text(s, d.ctx)); } const o = CW.Events.options(s, d); okunan.secenek += o.length; o.forEach(x => t.push(x.t, x.now || '', x.later || '', x.why || '')); if (t.some(x => /undefined|NaN/.test(String(x)))) okunan.hata.push((d.ev || d.kind) + ' yazı'); } catch (e) { okunan.hata.push((d.ev || d.kind) + ' ' + e.message); } }); };
const adim = (s, seen, dec) => { const r = CW.Turn.advanceMonth(s, x => { oku(x, seen); if (dec && dec(x)) return; AP.autoDecide(CW, x); }); if (s.phase === 'over') CW.Turn.continueAfter(s); return r.ok; };
const dunya = seed => {
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), seen = new Set(); while (CW.year(s.t) < 2007) if (!adim(s, seen)) break; s.crisis = null; s.decisions = []; delete s.pole; // önceden doğmuş merkez varsa silinir: ölçülen rakip Çin'dir
  ['IND', 'JPN'].forEach(id => { const c = s.countries[id]; c.gdp = Math.min(c.gdp, s.econ.gdp * 3.8 * 0.7); });
  const cn = s.econ.gdp * 3.8 * 2.1, c0 = s.countries.CHN; c0.gdp = cn; s.us.gdp = cn / 1.6; if (s.countries.USA) s.countries.USA.gdp = s.us.gdp; c0.sov = 0.85; c0.mil = Math.max(c0.mil, 90); c0.alive = true;
  // Washington'un en yakın 14 müttefiki dışında herkes ortağımız; güven 15–65 arasında tohuma göre dağılır
  const uzak = Object.keys(s.countries).filter(id => s.rel[id] && s.countries[id].alive && CW.UsNeeds.side(s, id)).sort((a, b) => s.countries[b].gdp - s.countries[a].gdp).slice(0, 14);
  Object.keys(s.countries).sort().forEach(id => { const c = s.countries[id]; if (!c.alive || !s.rel[id] || uzak.includes(id) || ['satellite', 'soviet', 'dependent', 'annexed'].includes(c.suStatus) || !CW.Polity.real(c)) return; const h = CW.hashStr(seed + id) >>> 0, tr = id === 'CHN' ? 60 : 15 + h % 51; c.suStatus = id === 'CHN' ? 'ally' : ['econ', 'econ', 'strategic', 'strategic', 'ally'][h % 5]; c.flags = c.flags || {}; c.flags.stSince = s.t; s.rel[id].SU.trust = tr; s.rel[id].USA.trust = Math.min(s.rel[id].USA.trust, 30); c.relBase = c.relBase || {}; c.relBase.SU = (c.relBase.SU || 0); c.relBase.SU += tr - CW.World.explain(s, id, 'SU').T.trust; });
  s.surge = null; CW.Surge.init(s); s.econ.reserves = Math.max(s.econ.reserves, 60000);
  // Çin aynı ay merkez olur: iki sürümde de aynı rakip, aynı tarih ve 120'den çok ortak ölçülür. Doğuş koşulu ayrıca on iki oyunda ölçülür (measure-v0121.cjs kutup)
  CW.Pole.born(s, 'CHN'); s.decisions = s.decisions.filter(d => d.ev !== 'pole_birth'); return { s, seen, bekleme: 0 };
};
M.cag = (seed, yol, yil) => {
  CW.Guard.test = true; const { s, seen, bekleme } = dunya(seed); if (!CW.Pole.cur(s)) return yaz({ tohum: +seed, yol, hata: 'doğmadı: ' + CW.Pole.check(s, CW.Pole.cur(s) ? CW.Pole.cur(s).id : 'CHN').miss.join(', ') });
  const o0 = kim(s), kut = CW.Pole.cur(s).id, dog = CW.year(s.t), p0 = CW.Victory.worldShare(s), g0 = s.econ.gdp, r0 = s.econ.reserves, C0 = CW.Pole.cur(s), m0 = C0.spent || 0; CW.Guard.reset(); okunan.dosya = okunan.secenek = 0; okunan.hata = [];
  if (yol === 'race0' || yol === 'raceY') CW.Pole.setPath(s, 'race', yol === 'race0' ? 0 : Math.round(CW.Pole.capDef(s) / 2)); else if (yol !== 'yok') CW.Pole.setPath(s, yol);
  const o00 = kim(s), cap = (CW.Pole.cur(s) || {}).cap, blok = [], hamle = []; let mem = 0, ger = 0, pay = 0, kendi = 0, fark = [], sure = 0, hy = null, n = (+yil || 15) * 12, but = CW.Pole.budget(s, C0), dosyaTur = {};
  for (let i = 0; i < n; i++) {
    const t0 = Date.now(); if (!adim(s, seen, x => { x.decisions.forEach(d => { if (!d._s) { dosyaTur[d.ev || d.kind] = dosyaTur[d.ev || d.kind] || new Set(); dosyaTur[d.ev || d.kind].add(d.id); } }); return false; })) break; sure += Date.now() - t0; mem += s.satisfaction / n; ger += s.tension / n; pay += CW.Victory.worldShare(s) / n;
    const C = CW.Pole.cur(s); if (C && C.y && CW.monthOf(s.t) === 11) hamle.push([C.y.m, C.y.ok, C.y.ins.length, C.y.out.length, C.y.def || 0]); if ((i + 1) % 36 === 0) blok.push(C ? CW.Pole.list(s).length : -1);
    if ((i + 1) % 60 === 0) { const a = CW.Save.deserialize(CW.Save.serialize(s)); if (!a.ok) fark.push(CW.year(s.t) + ' ' + a.msg); else { if (CW.Save.hash(a.state) !== CW.Save.hash(s)) fark.push(CW.year(s.t) + ' açılışta farklı'); const y = CW.deep(s); [a.state, y].forEach(z => { for (let k = 0; k < 3; k++) CW.Turn.advanceMonth(z, x => AP.autoDecide(CW, x)); }); if (CW.Save.hash(a.state) !== CW.Save.hash(y)) fark.push(CW.year(s.t) + ' üç ay sonra farklı'); } }
  }
  const o1 = kim(s), C = CW.Pole.cur(s), on = C ? CW.Pole.list(s) : [], ort = k => +(hamle.reduce((a, h) => a + h[k], 0) / Math.max(1, hamle.length)).toFixed(1), P = CW.Pole.blocs(s);
  yaz({ tohum: +seed, yol: yol + (process.env.AYAR ? ' ' + process.env.AYAR.replace(/["{}]/g, '') : ''), kutup: kut, dog, bekleme, ortak0: o0.length, ortak1: o1.length, kopan: o0.filter(x => !o1.includes(x)).length, sonraKopan: o00.filter(x => !o1.includes(x)).length, onaGecen: o0.filter(x => on.includes(x)).length, blok, blokPay: +P.po.toFixed(3), pay0: +p0.toFixed(3), pay: +CW.Victory.worldShare(s).toFixed(3), payOrt: +pay.toFixed(3), gelir: +(s.econ.gdp / g0).toFixed(3), rezerv: [Math.round(r0), Math.round(s.econ.reserves)], memnun: +mem.toFixed(1), gerilim: +ger.toFixed(1), itibar: Math.round(s.culture.prestige), hizip: ['hard', 'mil', 'reform'].map(f => Math.round(s.factions[f].app || 0)).join('/'), butce: Math.round(but), harcadi: Math.round(((C ? C.spent : 0) - m0) / (n / 12)), hamleYil: ort(0), tutanYil: ort(1), gecenYil: ort(2), ayrilanYil: ort(3), savunma: ort(4), sinir: cap, dosyaYil: +(okunan.dosya / (n / 12)).toFixed(1), rakipDosya: dosyaTur.rival_dossier ? dosyaTur.rival_dossier.size : 0, ay: +(sure / n).toFixed(1), okunan: okunan.dosya + '/' + okunan.secenek, okumaHatasi: [...new Set(okunan.hata)].slice(0, 6), fark, bekci: CW.Guard.errors.length, bekciIlk: CW.Guard.errors.slice(0, 3).map(x => x.step + ' ' + x.path), bozuk: AP.badNumbers(s).slice(0, 3), basarisiz: AP.failures.length });
};
if (!M[process.argv[2]]) { console.error('Ölçüm adı: ' + Object.keys(M).join(', ')); process.exit(2); }
M[process.argv[2]](...process.argv.slice(3));
