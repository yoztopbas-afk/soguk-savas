// V0.3: Savaş odası — savaş kararını Prezidyum'a ve Genelkurmay'a getirme ekranı (çekmece: P.warplan).
// Ayrıca: devre dışı düğmelerin gerekçesi görünür yazılır; diplomatik eylemler basılmadan önce denenip engeli gösterilir.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, P = U.P, E = CW.esc, WP = CW.WarPlan;
  var VOTE = { yes: ['Evet', 'pos'], no: ['Hayır', 'neg'], undecided: ['Kararsız', 'warnc'] };

  P.warplan = function (s, a) {
    var id = a.id, c = s.countries[id], goal = U.warGoal || 'regime';
    if (!c) return { title: 'Savaş odası', html: '<p>Ülke yok.</p>' };
    var A = WP.assess(s, id, goal), st = A.staff, h = '';
    h += '<div class="dhead"><div class="dflag">' + CW.FLAG.svg(s, id, 46, 30) + '</div>' + (CW.Portrait.leaderId && CW.Portrait.leaderId(s, id) ? '<div class="lpt">' + CW.Portrait.leader(s, id, 34, 42) + '</div>' : '') + '<div class="dmeta"><b>' + E(c.name) + '</b><br>' + E(U.govName(c.gov)) + (c.leader ? ' · ' + E(c.leader) : '') + '</div></div>';
    h += '<p class="small">Savaş kararını tek başınıza veremezsiniz. Önce Genelkurmay plan ve tahmin hazırlar, sonra konu Prezidyum\'da oylanır. Oylama öncesinde zemin hazırlayabilirsiniz.</p>';
    h += '<div class="tabs">' + Object.keys(WP.GOALS).map(function (g) { return '<button class="tab' + (g === goal ? ' on' : '') + '" data-a="warGoal" data-v="' + g + '">' + WP.GOALS[g] + '</button>'; }).join('') + '</div>';
    // 1. Genelkurmay
    h += '<h3>1 · Genelkurmay raporu</h3><div class="card ' + (st.verdict === 'go' ? 'good' : st.verdict === 'risky' ? 'warn' : 'bad') + '"><b>' + E(st.chief) + ':</b> ' + E(st.advice) + '</div>';
    h += '<table class="fc"><tr><td>Güç dengesi (bizim payımız)</td><td class="r">%' + CW.fmt(st.ratio * 100) + '</td></tr>' +
      '<tr><td>Başarı olasılığı</td><td class="r ' + (st.chance >= 0.6 ? 'pos' : st.chance < 0.35 ? 'neg' : '') + '">%' + CW.fmt(st.chance * 100) + '</td></tr>' +
      '<tr><td>Tahmini süre</td><td class="r">' + (st.months >= 99 ? 'Belirsiz — cephe ilerlemez' : '~' + st.months + ' ay') + '</td></tr>' +
      '<tr><td>Sovyet kayıpları</td><td class="r">ayda ~' + CW.fmt(st.casPerMonth, 1) + ' bin' + (st.months < 99 ? ', toplam ~' + CW.fmt(st.casTotal, 0) + ' bin' : '') + '</td></tr>' +
      '<tr><td>Maliyet</td><td class="r">yılda ~' + CW.fmt(st.cost, 1) + ' mlr ₽</td></tr>' +
      '<tr><td>Karşı tarafa katılacaklar</td><td class="r">' + (st.joiners.b.length ? E(st.joiners.b.map(function (x) { return U.shortName(s, x); }).join(', ')) : 'yok') + (st.joiners.sup.length ? ' · destek: ' + E(st.joiners.sup.map(function (x) { return U.shortName(s, x); }).join(', ')) : '') + '</td></tr>' +
      '<tr><td>ABD tepkisi</td><td class="r">' + ['Sözlü kınama', 'Diplomatik baskı', 'Ekonomik ve diplomatik destek', 'Silah ve ikmal yardımı', 'Danışmanlar', 'Sınırlı müdahale', 'Doğrudan savaş'][st.joiners.usLevel] + '</td></tr>' +
      '<tr><td>Uluslararası gerilim</td><td class="r neg">+' + st.tension + (st.nuclear ? ' · nükleer kriz riski' : '') + '</td></tr>' +
      '<tr><td>Halk memnuniyeti</td><td class="r neg">kayıplar arttıkça düşer</td></tr></table>';
    h += '<h4>Kazanırsak toprak</h4><div class="small" id="warLand">' + (A.land || []).map(E).join('<br>') + '</div>';
    if (st.mobPending) h += '<div class="muted small">Seferberlik hazırlığı sürüyor; tamamlanınca güç dengesi iyileşir.</div>';
    // 2. Prezidyum
    if (A.advice && A.advice.length) h += '<h4>Bakanların görüşü</h4><table class="fc">' + A.advice.map(function (a) { return '<tr><td><b>' + E(a.inst) + '</b> <span class="muted">' + E(a.name) + '</span></td><td class="' + (a.v > 0 ? 'pos' : a.v < 0 ? 'neg' : '') + '">' + E(a.txt) + '</td></tr>'; }).join('') + '</table>';
    h += '<h3>2 · Prezidyum\'un tutumu: ' + A.yes + '/' + A.total + ' evet (' + A.need + ' gerekli)</h3><table class="fc"><tr><td><b>' + E(CW.leader(s).name) + '</b> <span class="muted">(siz)</span></td><td class="r pos">Evet</td></tr>' + A.votes.slice().sort(function (x, y) { return y.score - x.score; }).map(function (v) {
      var V = VOTE[v.vote];
      return '<tr><td><b>' + E(v.name) + '</b> <span class="muted small">' + E(CW.DATA.factions[v.faction].name) + '</span><div class="hint" style="margin:0">' + v.why.slice(0, 3).map(function (w) { return E(w[0]) + ' <span class="' + (w[1] > 0 ? 'pos' : 'neg') + '">' + CW.sgn(w[1], 0) + '</span>'; }).join(' · ') + '</div></td><td class="r ' + V[1] + '" style="white-space:nowrap">' + V[0] + ' <span class="muted small">(' + CW.sgn(v.score, 0) + ')</span></td></tr>';
    }).join('') + '</table><div class="muted small">Puan +5 ve üstü evet, −5 ve altı hayır; arası kararsızdır (oylamada evet sayılmaz).</div>';
    // 3. Zemin hazırlama
    var pr = A.prep || {};
    h += '<h3>3 · Zemin hazırlama</h3>' + Object.keys(WP.PREP).map(function (k) {
      var p = WP.PREP[k], state = '';
      if (k === 'mob' && pr.mob) state = s.t < pr.mob ? 'Sürüyor: ' + (pr.mob - s.t) + ' ay' : 'Tamamlandı';
      if (k === 'lobby' && pr.lobby !== undefined && s.t - pr.lobby <= 6) state = 'Etkisi ' + (6 - (s.t - pr.lobby)) + ' ay daha sürer';
      if (k === 'pretext' && pr.pretext) state = s.t < pr.pretext ? 'Sürüyor: ' + (pr.pretext - s.t) + ' ay' : 'Hazır';
      return '<div class="choice"><div class="ch"><b>' + p.name + '</b>' + (state ? '<span class="pill">' + state + '</span>' : U.btn('Başlat', 'warPrep', { k: k, v: id }, null, 'sm sec')) + '</div><div class="small">' + p.desc + '</div><div class="small muted">Bedeli: ' + p.cost + '</div></div>';
    }).join('');
    // 4. Koşullar ve karar
    h += '<h3>4 · Karar</h3><ul class="need">' + A.req.map(function (r) { return '<li class="' + (r.ok ? 'okk' : '') + '">' + (r.ok ? '✓ ' : '✗ ') + E(r.t) + (r.ok || !r.fix ? '' : ' — <i>' + E(r.fix) + '</i>') + '</li>'; }).join('') + '</ul>';
    var canVote = A.req[0].ok && A.req[1].ok && A.req[2].ok;
    h += '<div class="card ' + (A.ok ? 'warn' : 'bad') + ' small">' + (A.ok ? 'Prezidyum çoğunluğu hazır. Onaylarsanız savaş hemen başlar; bu karar geri alınamaz ve tüm dünyanın hafızasına kaydedilir.' : canVote ? 'Şu an oylama yapılırsa öneri <b>reddedilir</b> ve liderlik gücünüz 5 puan düşer.' : 'Koşullar sağlanmadan konu Prezidyum gündemine alınmaz.') + '</div>';
    h += '<div class="row">' + U.btn('Prezidyum\'a sun ve oyla', 'warPropose', { v: id }, canVote ? null : 'Önce yukarıdaki koşulları sağlayın', 'danger') + (A.canForce ? U.btn('Kişisel otoriteyle dayat (güç −8)', 'warForce', { v: id }, null, 'sec') : '') + '</div>';
    return { title: 'Savaş odası — ' + c.name, html: h };
  };
  H.warGoal = function (el) { U.warGoal = el.dataset.v; U.render(); };
  H.warPrep = function (el) { U.res(WP.doPrep(U.s, el.dataset.v, el.dataset.k)); };
  H.warPropose = function (el) {
    var id = el.dataset.v, A = WP.assess(U.s, id, U.warGoal || 'regime');
    if (A.ok && !U.conf('SAVAŞ: ' + CW.cname(U.s, id) + ' — ' + WP.GOALS[A.goal] + '. Prezidyum çoğunluğu hazır. Bu karar geri alınamaz. Onaylıyor musunuz?')) return;
    if (!A.ok && !U.conf('Prezidyum çoğunluğu yok. Oylama kaybedilirse liderlik gücünüz 5 puan düşer. Yine de oylatılsın mı?')) return;
    var r = WP.propose(U.s, id, U.warGoal || 'regime');
    U.res(r); if (r.ok) { var w = U.s.wars[U.s.wars.length - 1]; if (w) U.open('war', { id: w.id }); }
  };
  H.warForce = function (el) {
    var id = el.dataset.v;
    if (!U.conf('Savaşı Prezidyum\'a rağmen dayatmak liderlik gücünüzü 8 puan düşürür ve hizipleri kızdırır. Onaylıyor musunuz?')) return;
    var r = WP.propose(U.s, id, U.warGoal || 'regime', true); U.res(r); if (r.ok) { var w = U.s.wars[U.s.wars.length - 1]; if (w) U.open('war', { id: w.id }); }
  };
  H.warRoom = function (el) { U.open('warplan', { id: el.dataset.v }); };

  // Eylem öncesi deneme: kopya durum üzerinde çalıştırır, engeli metin olarak döndürür (gerçek durum değişmez).
  U.dryRun = function (s, fn) { try { var c = CW.Forecast.clone(s); var r = fn(c); return r && r.ok === false ? r.msg : null; } catch (e) { return null; } };
})();
