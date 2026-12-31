// V0.12.2: her dosya türü, konusu olan ülke değişince de okunabilmeli ve cevaplanabilmeli.
// Oyun oynanır, çıkan her tür ilk çıktığı andaki durumla saklanır; hiç çıkmayan türler hazır bağlamla kurulur. Sonra ülkenin statüsü,
// yönetimi, toprağı ve varlığı değiştirilir: başlık, metin, seçenekler ve etkiler hata vermemeli.
const AP = require('./autoplay.cjs');
const ST = ['none', 'econ', 'partner', 'strategic', 'ally', 'dependent', 'satellite', 'soviet', undefined];
const kotu = t => typeof t !== 'string' || /undefined|NaN|\[object/.test(t);
// Örnek durum: haberler ve bildirimler bırakılır, denemeler hızlanır
const ince = z => JSON.stringify(Object.assign({}, z, { news: [], notes: z.notes.slice(0, 5), history: z.history.slice(-40) }));
// Hiç çıkmayan tür için bağlam: ülke alanları türün kaynağından okunur
function baglam(CW, s, ev) {
  const su = 'POL', o = { cid: su, c: su, id: su, a: 'IND', b: 'PAK', by: 'CSK', tgt: null, from: s.t - 60, t: s.t - 60, lvl: 1, ids: ['IND', 'POL'], items: [], tids: [], kind: 'strikes', k: 'equal', why: 'Deneme', who: 'IND', yr: 1980, ref: 0.12, amt: 200, exp: 0, wave: [], usd: 0, rub: 0 };
  const P = s.presidium.filter(i => i !== s.leaderId), rep = Object.keys(s.reps).filter(i => s.reps[i].status === 'member')[1];
  if (/^amb_|^al_|^heir/.test(ev)) Object.assign(o, { c: P[0], tgt: P[1], lead: P[0], who: P[1], a: P[0], b: P[1], k: 'office', inst: 'defense', age: 70, ten: 9 });
  if (/^rep_dispute/.test(ev)) Object.assign(o, { a: 'ARM', b: 'AZE' }); if (/^(rep_|republic_|secession)/.test(ev)) o.rep = rep;
  if (ev === 'succession') o.why = 'death'; if (ev === 'minister_retire') Object.assign(o, { id: s.inst.defense.head, inst: 'defense' });
  if (ev === 'org_item') Object.assign(o, { k: 'autonomy', x: 'POL' }); if (ev === 'recl_choice') o.id = 'KAS';
  if (/^bl_(demand|react|end)/.test(ev)) { o.k = 'trade'; s.blocs = s.blocs || {}; s.blocs.cur = { k: 'trade', cid: su, st: 1, t0: s.t, at: s.t, lean: 0, ans: null }; }
  if (ev === 'bl_ask') { o.cid = 'IND'; s.countries.IND.suStatus = 'strategic'; s.blocs = s.blocs || {}; s.blocs.pc = { k: 'equal', cid: 'IND', t0: s.t }; }
  if (ev === 'pole_birth') { o.id = 'CHN'; s.pole = Object.assign(s.pole || {}, { cur: { id: 'CHN', t0: s.t, lo: 0, al: {} } }); }
  if (ev === 'stall_report') Object.assign(o, { was: 100, now: 99, C: [{ n: 'Deneme', loss: 0.05 }], L: [], inv: 0 });
  if (ev === 'riv_choice') o.why = 'border'; if (/^era_/.test(ev)) o.cid = 'IND'; if (ev === 'fx_surplus') o.p = []; if (/^(debt|hoard)_plan/.test(ev)) return null;
  return o;
}
module.exports = function (CW, ay, tohum) {
  const Ev = CW.Events, DEF = Ev.DEFS, ornek = {}, hata = [], err = (ev, ne, m) => { const k = ev + ' [' + ne + '] ' + m; if (hata.length < 400 && hata.indexOf(k) < 0) hata.push(k); };
  const s = CW.newGame({ seed: tohum || 7, leader: 'malenkov' }); let orta = null;
  // 1) Oyunda çıkan dosyalar, çıktıkları andaki durumla
  const al = z => z.decisions.forEach(d => { const k = d.ev || d.kind; if (!ornek[k]) ornek[k] = { t: ince(z), id: d.id }; });
  for (let i = 0; i < ay && s.phase === 'play'; i++) { CW.Turn.advanceMonth(s, z => { al(z); AP.autoDecide(CW, z); }); al(s); if (i === Math.min(ay - 1, 330)) orta = JSON.stringify(s); }
  const cikan = Object.keys(ornek).length;
  // 2) Çıkmayan türler hazır bağlamla
  const kurulamayan = [];
  Object.keys(DEF).forEach(ev => {
    if (ornek[ev] || !DEF[ev].opts) return; const z = JSON.parse(orta || JSON.stringify(s)); z.decisions = [];
    try { const x = baglam(CW, z, ev); if (!x) { kurulamayan.push(ev); return; } if (DEF[ev].pre) { const p = DEF[ev].pre(z); if (p) Object.assign(x, p); } const d = { id: 'zz1', kind: 'event', ev, ctx: x, t: z.t, day: 1, deadline: z.t + 3, title: DEF[ev].title, text: '', cat: DEF[ev].cat };
      z.decisions.push(d); if (typeof DEF[ev].text === 'function') DEF[ev].text(z, x); if (typeof DEF[ev].opts === 'function') DEF[ev].opts(z, x); ornek[ev] = { t: ince(z), id: 'zz1', hazir: 1 }; } catch (e) { kurulamayan.push(ev + ': ' + e.message); }
  });
  // 3) Ülke değişince
  let say = 0, tur = 0;
  Object.keys(ornek).forEach(ev => {
    const O = ornek[ev], z0 = JSON.parse(O.t), d0 = z0.decisions.find(d => d.id === O.id); tur++;
    const src = DEF[ev] ? String(DEF[ev].text) + String(DEF[ev].opts) : '', kim = CW.Stale.who(d0).concat((src.match(/'[A-Z]{3}'/g) || []).map(q => q.slice(1, 4)).filter(i => z0.countries[i] && i !== 'USA').slice(0, 1), (d0.ctx && Array.isArray(d0.ctx.ids) ? d0.ctx.ids.slice(0, 1) : [])).filter((i, n, L) => i !== 'SU' && z0.countries[i] && L.indexOf(i) === n);
    const D = [['olduğu gibi', () => { }, 1]];
    kim.forEach(id => {
      ST.forEach(st => D.push([id + ' statü ' + st, z => { z.countries[id].suStatus = st; }, st === 'none' || st === 'econ']));
      D.push([id + ' yok oldu', z => { z.countries[id].alive = false; z.countries[id].suStatus = 'none'; CW.countryGone(z, id); }, 1]);
      D.push([id + ' yönetimi değişti', z => { z.countries[id].gov = z.countries[id].gov === 'communist' ? 'democracy' : 'communist'; }, 0]);
      D.push([id + ' toprağı el değiştirdi', z => { Object.keys(z.terr).forEach(t => { if (z.terr[t] === id) z.terr[t] = 'USA'; }); }, 0]);
      D.push([id + ' ABD müttefiki', z => { z.countries[id].suStatus = 'none'; if (z.orgs.NATO && z.orgs.NATO.members.indexOf(id) < 0) z.orgs.NATO.members.push(id); if (z.rel[id]) { z.rel[id].SU.trust = -80; z.rel[id].USA.trust = 90; } }, 0]);
      D.push([id + ' isteği düştü', z => { if (z.blocs) { delete z.blocs.pc; z.blocs.cur = null; } }, /^bl_/.test(ev)]);
    });
    (d0.ctx ? ['rep', 'a', 'b'] : []).map(k => d0.ctx[k]).filter((i, n, L) => i && z0.reps[i] && L.indexOf(i) === n).forEach(i => D.push([i + ' Birlik\'ten ayrıldı', z => { z.reps[i].status = 'left'; }, 1]));
    D.forEach(([ne, deg, etki]) => {
      const kur = () => { const z = JSON.parse(O.t); deg(z); return [z, z.decisions.find(d => d.id === O.id)]; }; let z, d, L; say++;
      try { [z, d] = kur(); } catch (e) { err(ev, ne, 'kurulamadı ' + e.message); return; }
      if (d.kind === 'event') { const f = DEF[ev]; // ham metin: dosya henüz kapanmadan okunursa da hata vermemeli
        ['titleFn', 'text', 'opts', 'defIdx'].forEach(a => { if (typeof f[a] !== 'function') return; try { const r = f[a](z, d.ctx); if (a === 'opts') { if (!r.length) err(ev, ne, 'seçenek yok'); r.forEach(o => { [o.t, o.now, o.later].forEach(t => { if (t != null && kotu(t)) err(ev, ne, 'yazı: ' + t); }); if (o.ok) o.ok(z, d.ctx); }); } else if (a !== 'defIdx' && kotu(r)) err(ev, ne, a + ': ' + r); } catch (e) { err(ev, ne, a + ' ' + e.message); } }); }
      try { L = Ev.options(z, d); L.forEach(o => { if (kotu(o.t)) err(ev, ne, 'yazı: ' + o.t); }); } catch (e) { err(ev, ne, 'options ' + e.message); return; }
      if (ne === 'olduğu gibi' && !O.hazir && CW.Stale.why(z, d)) err(ev, ne, 'geçerli dosya kapandı: ' + CW.Stale.why(z, d)); // V0.12.3
      if (CW.Stale.why(z, d)) { CW.Stale.sweep(z); if (z.decisions.some(q => q.id === O.id)) err(ev, ne, 'kapanmadı'); }
      else if (etki) L.forEach((o, i) => { if (o.why) return; try { const [y, q] = kur(); const r = Ev.choose(y, q.id, i); if (!r.ok && !r.msg) err(ev, ne, 'cevap ' + i + ' sonuçsuz'); const b = AP.badNumbers(y); if (b.length) err(ev, ne, 'cevap ' + i + ' ' + b[0]); } catch (e) { err(ev, ne, 'cevap ' + i + ' ' + e.message); } });
    });
  });
  return { hata, say, tur, cikan, toplam: Object.keys(DEF).filter(k => DEF[k].opts).length, kurulamayan };
};
if (require.main === module) { const r = module.exports(require('./load.cjs')(), +process.argv[2] || 480, +process.argv[3] || 7); console.log(JSON.stringify(Object.assign({}, r, { hata: undefined }), null, 1)); r.hata.forEach(h => console.log('HATA ' + h)); process.exitCode = r.hata.length ? 1 : 0; }
