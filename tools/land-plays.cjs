// V0.11.4 ölçüm oynayışları: toprak toplayan ve barışçıl oyuncu. Yalnız oyuncunun yapabildiği işlemler kullanılır, aynı bedel ve engellerle.
module.exports = (CW, s) => {
  const W = CW.WarPlan, D = CW.Diplomacy, L = CW.Land, E = CW.Economy, say = {}, has = k => s.countries[k] && s.countries[k].alive && s.rel[k];
  const not = (k, r) => { say[k] = say[k] || { ok: 0, ret: 0, neden: {} }; if (r && r.ok) say[k].ok++; else { say[k].ret++; const m = String(r && r.msg || '').slice(0, 60); say[k].neden[m] = (say[k].neden[m] || 0) + 1; } return r; };
  const war = () => s.wars.some(w => w.active && w.a.concat(w.b).includes('SU'));
  const trade = (k, lvl) => has(k) && D.propose(s, { parties: ['SU', k], clauses: [{ type: 'trade', from: 'SU', to: k, lvl }, { type: 'cultural', from: 'SU', to: k }], months: 60 });
  let hedef = null, ara = 0;
  return {
    pasif: null,
    // Komşularından bölge koparır: ABD'nin korumadığı en zayıf komşuyu seçer, zemin hazırlar, sınırlı toprak savaşı ister
    toprak: i => {
      if (i === 6) { E.setPolicy(s, 'defense', 0.13); E.setPolicy(s, 'social', 0.05); }
      if (L && L.price && i % 12 === 9) (CW.REGIONS || []).forEach(r => { const o = L.owner(s, r.id); if (o === 'SU' || o === 'USA' || !has(o) || !L.grounds(s, r.id, 'SU').length || !L.touch(s, r.id, 'SU') && !L.tie(s, r.id, 'SU')) return; const p = L.price(s, r.id); if (p === null || p > s.econ.reserves * 0.6) return not('masa', { msg: 'bedel yok ya da yüksek' }); not('masa', D.propose(s, L.askDraft(s, r.id, p))); });
      if (CW.Merge && i >= 18 && i % 6 === 0) { const q = Object.values(s.reps).filter(r => !/^R_/.test(r.id) && !r.rus && r.status === 'member').map(r => [r, CW.Merge.quote(s, r, 'dayat')]).filter(x => !x[1].why).sort((a, b) => b[1].p - a[1].p)[0]; if (q) not('dayat', CW.Merge.start(s, q[0].id, 'dayat')); }
      if (i < 12 || war() || s.crisis) return;
      if (hedef && (!has(hedef) || s.t - ara > 24)) hedef = null;
      if (!hedef) {
        const A = CW.neighbors(s, 'SU').filter(k => has(k) && k !== 'USA' && s.countries[k].suStatus !== 'satellite' && s.countries[k].gov !== 'communist' && (!L || !L.front || L.front(s, 'SU', k).length)).map(k => [k, W.staff(s, k, 'border')]).filter(x => x[1].joiners.b.indexOf('USA') < 0 && x[1].chance > 0.4).sort((a, b) => b[1].chance - a[1].chance);
        if (!A.length) return; hedef = A[(i / 24 | 0) % Math.min(3, A.length)][0]; ara = s.t; ['mob', 'pretext'].forEach(p => W.doPrep(s, hedef, p)); return;
      }
      if (s.t - ara < 4) return; if (s.t - ara === 4) W.doPrep(s, hedef, 'lobby');
      const A = W.assess(s, hedef, 'border'); if (A.fail) { hedef = null; return; } if (A.ok) { not('savas', W.propose(s, hedef, 'border')); hedef = null; } else if (A.canForce) { not('dayatma', W.propose(s, hedef, 'border', true)); hedef = null; } else not('bekleme', { msg: (A.req.find(r => !r.ok) || {}).t });
    },
    // Aynı ülkelerle ticaret, ziyaret ve ortaklık
    baris: i => {
      if (i === 6) { E.setPolicy(s, 'defense', 0.09); E.setPolicy(s, 'social', 0.065); }
      if (i % 24 === 11) CW.neighbors(s, 'SU').concat(['IND', 'EGY', 'FRA', 'ITA']).filter(k => has(k) && k !== 'USA').forEach(k => { not('ticaret', trade(k, 1)); D.act(s, 'visit', k); });
      if (i % 24 === 23) ['FIN', 'AFG', 'IRN', 'IND', 'EGY', 'YUG', 'IDN'].filter(has).forEach(k => { const n = { none: 'econ', econ: 'strategic' }[s.countries[k].suStatus || 'none']; if (n) not('ortak', CW.Needs && CW.Needs.propose ? CW.Needs.propose(s, k, n) : D.proposeStatus(s, k, n)); });
    },
    say
  };
};
