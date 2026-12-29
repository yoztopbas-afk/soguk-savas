// V0.8.7: Beş yıllık plan ekranı (Ekonomi → Beş yıllık plan), Genel bakış özeti ve tarih kitabı eki. Simülasyon: sim/plan.js.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, PL = CW.Plan;
  var pc = function (v, d) { return (v >= 0 ? '' : '−') + '%' + CW.fmt(Math.abs(v) * 100, d === undefined ? 1 : d); };
  var fpc = function (f) { var v = Math.round(f * 100); return (v < 0 ? '−%' : '%') + Math.abs(v); };
  var tone = function (f) { return f >= 0.95 ? 'pos' : f >= 0.8 ? '' : 'neg'; };
  var fbar = function (f) { var w = CW.clamp(f, 0, 1.5) / 1.5 * 100; return '<span class="plbar" title="100% = hedef"><i style="width:' + w + '%"></i><b style="left:' + (100 / 1.5) + '%"></b></span>'; };
  var tn = function (f, d) { return d && (d.shrink || PL.shrink(d)) && f >= 0.8 ? '' : tone(f); }, SHR = 'Millî gelir hedefi küçülmedir: plan tutsa da başarı sayılmaz, itibar ve memnuniyet kazandırmaz.';
  U.planPick = null; // arayüz seçimi (kayda yazılmaz)

  var curBlock = function (s) {
    var P = s.plan, c = P.cur; if (!c) return '<div class="card">Yürürlükte bir plan yok.</div>';
    var G = PL.progress(s, c), ind = PL.indicative(s);
    var h = '<div class="card"><div class="row"><b>' + E(PL.name(c.y0)) + '</b><span class="sp"></span><span class="pill">' + E(PL.ORIENT[c.orient].name) + '</span> <span class="pill' + (c.amb >= 2 ? ' red' : '') + '">' + E(PL.AMB[c.amb]) + ' hedefler</span>' + (c.rev ? ' <span class="pill">revize edildi</span>' : '') + '</div>';
    h += '<div class="small muted">' + (c.inherited ? (c.n === 5 ? 'Stalin döneminde kabul edildi; kalan dönemi izleniyor. ' : 'Kayıt yüklendiğinde dönemin kalanı için başlatıldı. ') : '') +
      (G.tau < 1 ? 'Planın ilk yılı: gerçekleşme ilk yıl dolunca (Ocak raporu) anlamlı hâle gelir; hasat ve mevsim etkisi henüz baskın.' : 'Genel gerçekleşme: <b class="' + tn(G.F, c) + '">' + fpc(G.F) + '</b> (100% = bugüne kadar hedeflenen yol)' + (c.behind ? ' — <b class="neg">plan geride</b>' : '')) +
      (ind ? ' · Piyasa sosyalizminde plan yol göstericidir: seferberlik ve acele üretim yok, itibar etkisi yarı.' : '') + '</div>' + (PL.shrink(c) ? '<div class="small neg">' + SHR + '</div>' : '');
    h += '<table class="small"><tr><th>Gösterge</th><th class="r">Hedef (yıllık)</th><th class="r">Gosplan tahmini</th><th class="r">Hedeflenen (bugün)</th><th class="r">Gerçekleşen</th><th>Gerçekleşme</th></tr>' +
      PL.IND.map(function (x) { var k = x[0], g = G.ind[k]; return '<tr><td>' + E(x[1]) + '</td><td class="r">' + pc(g.tg) + '</td><td class="r muted">' + pc(g.fc) + '</td><td class="r">' + CW.fmt(g.exp / c.base[k] * 100, 1) + '</td><td class="r">' + CW.fmt(g.act / c.base[k] * 100, 1) + '</td><td>' + (G.tau < 1 ? '<span class="muted">ilk yıl</span>' : '<span class="' + tone(g.f) + '">' + fpc(g.f) + '</span> ' + fbar(g.f)) + '</td></tr>'; }).join('') + '</table>';
    h += '<div class="small muted">Endeks: planın başlangıcı = 100 (son 12 ayın ortalaması; hasat dalgalanması yumuşatılır). Genel gerçekleşmede ağırlıklar: millî gelir %30, yaşam standardı %20, tüketim malları ve tarım %15, enerji ve konut %10.</div>';
    var OL = PL.outlook(s, c);
    if (OL) h += '<div class="small">Plan süresi %' + Math.round(OL.done * 100) + ' tamamlandı' + (G.tau >= 1 ? '; bugüne kadarki performans <b class="' + tn(G.F, c) + '">' + fpc(G.F) + '</b>; plan sonu tahmini gerçekleşme <b class="' + tn(OL.Fend, c) + '">' + fpc(OL.Fend) + '</b> (Gosplan tahmin oranlarıyla).' : '; ilk yıl dolunca performans ve plan sonu tahmini gösterilir.') + (OL.F0 !== null ? ' İlk hedeflere göre: <b class="' + tone(OL.F0) + '">' + fpc(OL.F0) + '</b> (itibar hesabına girer).' : '') + '</div>';
    if (c.revs && c.revs.length) h += '<div class="small muted">Revizyon: ' + c.revs.map(function (r) { return CW.dateStr(r.t) + ' — ' + E(r.why) + ' (o an gerçekleşme ' + fpc(r.F) + ')'; }).join('; ') + '. İlk hedefler: ' + PL.IND.map(function (x) { return E(x[1].toLocaleLowerCase('tr')) + ' ' + pc(c.tg0[x[0]]); }).join(', ') + '.</div>';
    var fx = [];
    var yrs = (s.t - c.t0) / 12, T = CW.TUNE.plan;
    if (!ind && !c.rev && yrs < T.mobYears[c.amb]) fx.push('Seferberlik sürüyor: verimlilik yılda +%' + CW.fmt(T.mob[c.amb] * 100, 2) + ' (' + Math.ceil((T.mobYears[c.amb] - yrs) * 12) + ' ay daha).');
    if (!ind && c.behind && !c.rev && c.amb >= 2) fx.push('Acele üretim: kalite kaybı (verimlilik yılda −%' + CW.fmt(T.storm[c.amb] * 100, 2) + ')' + (s.econ.policy.pad >= 1 ? ' ve rapor şişirme baskısı (dış dünyanın gördüğü rakam büyür).' : '.'));
    if (P.storm) fx.push(s.t - P.storm.t < 12 ? 'Seferberlik kararı: 12 ay ek üretim, ardından kalite ve yorgunluk bedeli.' : 'Seferberliğin bedeli: verimlilik kaybı (' + (24 - (s.t - P.storm.t)) + ' ay).');
    if (fx.length) h += '<ul class="small">' + fx.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>';
    var why = c.rev ? 'Bu plan zaten bir kez revize edildi' : G.tau < 1 ? 'Planın ilk yılı dolmadan revizyon yapılamaz' : null;
    h += '<div class="row">' + U.btn('Planı revize et (hedefleri düşür)', 'planRevise', null, why, 'sm sec') + '<span class="muted small">Hedefler gerçekleşen düzeye çekilir; itibar ' + CW.TUNE.plan.reviseCred + ', sertlik yanlıları ve aygıt hoşnutsuz, seferberlik biter.</span></div>';
    return h + '</div>';
  };
  var effBlock = function (s) {
    var P = s.plan, out = [];
    if (Math.abs(P.cred) >= 0.1) out.push('Planın itibarı (Parti içinde): <b class="' + (P.cred > 0 ? 'pos' : 'neg') + '">' + CW.sgn(P.cred, 1) + '</b> — Parti aygıtı tam, teknokratlar 0,8, sertlik yanlıları 0,6, diğer hizipler 0,3 katsayıyla onaylarına yansır; ayda %2 söner.');
    if (Math.abs(P.satFx) >= 0.1) out.push('Halkın hatırladığı plan vaatleri: memnuniyete <b class="' + (P.satFx > 0 ? 'pos' : 'neg') + '">' + CW.sgn(P.satFx, 1) + '</b> puan (ayda %3 söner).');
    return out.length ? '<div class="card small">' + out.join('<br>') + '</div>' : '';
  };
  var draftBlock = function (s) {
    var P = s.plan, d = P.draft; if (!d) return '';
    var pk = U.planPick && U.planPick.y0 === d.y0 ? U.planPick : (U.planPick = { y0: d.y0, o: P.next ? P.next.orient : d.rec, a: P.next ? P.next.amb : 1 });
    var fc = PL.ratesCached(s, pk.o), tg = PL.targets(fc, pk.a), T = CW.TUNE.plan;
    var h = '<h3>Taslak: ' + E(PL.name(d.y0)) + '</h3>';
    h += P.next ? '<div class="card good small">Onaylandı: <b>' + E(PL.ORIENT[P.next.orient].name) + '</b>, <b>' + E(PL.AMB[P.next.amb].toLocaleLowerCase('tr')) + '</b> hedefler. Ocak ' + CW.ek(d.y0, 'e') + ' kadar değiştirebilirsiniz.</div>'
      : '<div class="card warn small">Taslak onay bekliyor. Karar verilmezse Gosplan mevcut yapıyla gerçekçi hedefleri uygular. Gosplan önerisi: <b>' + E(PL.ORIENT[d.rec].name) + '</b> (' + E(PL.recWhy(s, d.rec)) + ').</div>';
    h += '<h4>Yatırım yönelimi</h4><div class="row">' + PL.ORDER.map(function (o) { return '<button class="btn sm' + (pk.o === o ? '' : ' sec') + '" data-a="planO" data-v="' + o + '">' + E(PL.ORIENT[o].name) + (o === d.rec ? ' (öneri)' : '') + '</button>'; }).join(' ') + '</div>';
    h += '<div class="small muted">' + E(PL.ORIENT[pk.o].desc) + '</div>';
    var sh = PL.ORIENT[pk.o].sh;
    if (sh) h += '<div class="small">Yatırım payları (şu an → plan): ' + CW.SECTORS.map(function (k) { var a = s.econ.inv[k], b = sh[k]; return E(CW.SECTOR_NAMES[k]) + ' %' + CW.fmt(a * 100, 0) + (Math.abs(a - b) >= 0.005 ? '→<b>%' + CW.fmt(b * 100, 0) + '</b>' : ''); }).join(' · ') + '</div>';
    h += '<h4>Hedef düzeyi</h4><div class="row">' + PL.AMB.map(function (n, i) { return '<button class="btn sm' + (pk.a === i ? '' : ' sec') + '" data-a="planA" data-v="' + i + '">' + E(n) + '</button>'; }).join(' ') + '</div>';
    h += '<div class="small muted">' + E(PL.AMB_DESC[pk.a]) + (pk.a >= 2 ? ' Seferberlik: verimlilik yılda +%' + CW.fmt(T.mob[pk.a] * 100, 2) + ', ' + T.mobYears[pk.a] + ' yıl.' : '') + '</div>';
    h += '<table class="small"><tr><th>Gösterge</th><th class="r">Gosplan tahmini (yıllık)</th><th class="r">Hedef</th><th class="r">5 yılda</th></tr>' +
      PL.IND.map(function (x) { var k = x[0]; return '<tr><td>' + E(x[1]) + '</td><td class="r muted">' + pc(fc[k]) + '</td><td class="r"><b>' + pc(tg[k]) + '</b></td><td class="r">' + pc(Math.pow(1 + tg[k], 5) - 1, 0) + '</td></tr>'; }).join('') + '</table>';
    if (tg.gdp < 0) h += '<div class="small neg">' + SHR + '</div>';
    h += '<div class="small muted">Tahmin, seçilen yatırım yapısıyla Gosplan modelinin 36 aylık hesabıdır (hasat ve dünya koşulları bugünkü gibi varsayılır; bilimsel ilerleme için düzeltme içerir). Gerçekleşme hasada, krizlere ve sizin kararlarınıza bağlıdır.</div>';
    h += '<div class="row">' + U.btn('Planı onayla', 'planAdopt') + '</div>';
    return h;
  };
  var doneBlock = function (s) {
    var D = s.plan.done; if (!D.length) return '';
    return '<h3>Geçmiş planlar</h3><table class="small"><tr><th>Plan</th><th>Yönelim</th><th>Hedefler</th><th class="r">Gerçekleşme</th><th>Sonuç</th><th>Lider</th></tr>' +
      D.slice().reverse().map(function (d) { return '<tr><td>' + d.n + '. (' + d.y0 + '–' + d.y1 + ')' + (d.partial ? ' <span class="muted">kısmi</span>' : '') + '</td><td>' + E(PL.ORIENT[d.orient].name) + '</td><td>' + E(PL.AMB[d.amb]) + (d.rev ? ', revize' + (d.F0 !== undefined ? ' (ilk hedeflere göre ' + fpc(d.F0) + ')' : '') : '') + '</td><td class="r ' + tn(d.F, d) + '">' + fpc(d.F) + '</td><td>' + E(PL.verdict(d.F, d)) + '</td><td>' + E(d.leader || '') + '</td></tr>'; }).join('') + '</table>';
  };
  // V0.9 (§14.1): stratejik hedefler
  U.goalPick = { k: 'ls', x: 15 };
  var goalBlock = function (s) {
    var P = PL.init(s), h = '<h3>Stratejik hedefler</h3><div class="small muted">En çok üç hedef. Süre: yürürlükteki planın sonu. İtibar, hedefin Gosplan\'ın mevcut politikalarla beklediğinin ne kadar üstünde olduğuna göre ölçeklenir; vazgeçmek küçük bir itibar kaybıdır.</div>';
    h += P.goals.map(function (g) { var G = PL.GOALS[g.k], r = PL.goalProg(s, g); return '<div class="card small"><div class="row"><b>' + E(G.name) + '</b> <span class="pill">' + (G.dir > 0 ? '+' : '−') + Math.round(g.x * 100) + '%</span> <span class="pill' + (g.amb > 0.05 ? ' red' : '') + '">' + (g.amb > 0.05 ? 'iddialı' : g.amb > -0.02 ? 'gerçekçi' : 'temkinli') + '</span><span class="sp"></span>' + U.btn('Vazgeç', 'goalDrop', { v: g.k }, null, 'sm sec') + '</div>Son tarih ' + CW.dateStr(g.tEnd) + ' · gerçekleşme <b class="' + tone(r) + '">' + fpc(r) + '</b> ' + fbar(r) + ' · Gosplan beklentisi (değişiklik olmazsa) ' + fpc(PL.GOALS[g.k].dir * (g.base - g.v0) / Math.max(1e-6, Math.abs(g.tgt - g.v0))) + '</div>'; }).join('');
    if (P.goals.length < 3) {
      var gp = U.goalPick, free = Object.keys(PL.GOALS).filter(function (k) { return !P.goals.some(function (g) { return g.k === k; }); }); if (free.indexOf(gp.k) < 0) gp.k = free[0];
      h += '<div class="row small">' + free.map(function (k) { return '<button class="btn sm' + (gp.k === k ? '' : ' sec') + '" data-a="goalK" data-v="' + k + '">' + E(PL.GOALS[k].name) + '</button>'; }).join(' ') + '</div>';
      h += '<div class="row small">Oran: ' + [5, 10, 15, 25, 40, 60].filter(function (x) { return PL.GOALS[gp.k].dir > 0 || x < 100; }).map(function (x) { return '<button class="btn sm' + (gp.x === x ? '' : ' sec') + '" data-a="goalX" data-v="' + x + '">' + (PL.GOALS[gp.k].dir > 0 ? '+' : '−') + x + '%</button>'; }).join(' ') + ' ' + U.btn('Hedefi koy', 'goalSet') + '</div>';
    }
    var sh = PL.goalShares(s);
    if (sh) h += '<div class="card small">Gosplan önerisi (hedeflere göre yatırım payları): ' + CW.SECTORS.map(function (k) { var a = s.econ.inv[k], b = sh[k]; return E(CW.SECTOR_NAMES[k]) + ' %' + CW.fmt(a * 100, 0) + (Math.abs(a - b) >= 0.005 ? '→<b>%' + CW.fmt(b * 100, 0) + '</b>' : ''); }).join(' · ') + ' ' + U.btn('Öneriyi uygula', 'goalApply', null, null, 'sm sec') + (P.goals.some(function (g) { return g.k === 'debt'; }) ? '<div class="muted">Borç hedefi yatırım payıyla değil bütçe dengesiyle tutturulur: faiz dışı fazla gerekir.</div>' : '') + '</div>';
    var D = P.gdone.slice(-4).reverse(); if (D.length) h += '<div class="small muted">Geçmiş hedefler: ' + D.map(function (g) { return E(PL.GOALS[g.k].name) + (g.dropped ? ' (vazgeçildi)' : ' ' + fpc(g.r)); }).join(' · ') + '</div>';
    return h;
  };
  U.planTab = function (s) {
    PL.init(s);
    return '<p class="muted small">Beş yıllık planı siz belirlersiniz (yatırım yönelimi ve hedef düzeyi), Gosplan uygular, siz izlersiniz. Taslak, dönem başlamadan önceki Temmuz ayında gelir; plan Ocak\'ta yürürlüğe girer. Sonuç Parti içindeki itibarınızı ve tüketim hedefleri halkın güvenini etkiler.</p>' +
      curBlock(s) + goalBlock(s) + effBlock(s) + draftBlock(s) + doneBlock(s);
  };
  // Genel bakış özeti
  U.planBlock = function (s) {
    var P = s.plan; if (!P) return '';
    var c = P.cur, h = '';
    if (c) { var G = PL.progress(s, c); h += '<div class="small"><b>' + E(PL.name(c.y0)) + '</b> · ' + E(PL.ORIENT[c.orient].name.toLocaleLowerCase('tr')) + ', ' + E(PL.AMB[c.amb].toLocaleLowerCase('tr')) + ' hedefler' + (G.tau >= 1 ? ' · gerçekleşme <b class="' + tn(G.F, c) + '">' + fpc(G.F) + '</b>' + (c.behind ? ' (geride)' : '') : ' · yeni başladı') + '</div>'; }
    if (P.draft && !P.next) h += '<div class="small neg">Yeni planın taslağı onay bekliyor.</div>';
    var last = P.done[P.done.length - 1]; if (last) h += '<div class="small muted">Son plan: ' + last.n + '. plan ' + E(PL.verdict(last.F, last)) + ' (' + fpc(last.F) + ').</div>';
    return h + '<div class="row">' + U.btn('Plan ekranı', 'goLink', { v: 'plan' }, null, 'sm sec') + '</div>';
  };
  // Kitap eki
  U.planBook = function (s) {
    var D = s.plan ? s.plan.done : []; if (!D.length) return '<p class="muted">Henüz tamamlanmış bir beş yıllık plan yok.</p>';
    return '<table class="lgtab"><tr><th>Plan</th><th>Yönelim ve hedefler</th><th>Gerçekleşme</th><th>Sonuç</th><th>Dönemin lideri</th></tr>' + D.map(function (d) { return '<tr><td>' + d.n + '. plan (' + d.y0 + '–' + d.y1 + ')</td><td>' + E(PL.ORIENT[d.orient].name) + ', ' + E(PL.AMB[d.amb].toLocaleLowerCase('tr')) + (d.rev ? ' (revize)' : '') + '</td><td>' + fpc(d.F) + '</td><td>' + E(PL.verdict(d.F, d)) + '</td><td>' + E(d.leader || '') + '</td></tr>'; }).join('') + '</table>';
  };

  // V0.8.8: Prezidyum tablosunda kişisel hedef hücresi (sim/ambition.js)
  U.goalCell = function (s, c) {
    if (c.id === s.leaderId || !c.goal || !CW.Ambition) return '';
    var g = c.goal, sec = s.chars[s.inst.security.head], known = s.t - (g.since || 0) >= 12 || (sec && sec.loyal >= 60 && sec.id !== c.id);
    if (!known) return '<span class="muted">Niyeti belirsiz</span>';
    var h = E(CW.Ambition.NAMES[g.k]);
    if (g.k === 'throne') h += '<div>destek <b class="' + (g.prog >= 50 ? 'neg' : '') + '">' + Math.round(g.prog) + '</b>/100 ' + U.bar(g.prog, 100) + '</div>';
    if (g.k === 'empire' && c.office && CW.Ambition.INST_WANT[c.office]) { var W = CW.Ambition.INST_WANT[c.office]; h += '<div class="muted">' + E(W[0]) + ': ' + (W[1](s) ? '<span class="pos">karşılanıyor</span>' : '<span class="neg">karşılanmıyor</span>') + '</div>'; }
    if (g.k === 'rival' && s.chars[g.tgt]) h += '<div class="muted">hedefi: ' + E(s.chars[g.tgt].name) + '</div>';
    if (Math.abs(g.mood || 0) >= 1) h += '<div class="muted">sadakate etkisi ' + CW.sgn(g.mood, 0) + '</div>';
    if (c.heir) h += '<div><span class="pill">veliaht</span></div>';
    if (CW.Alliance) h += CW.Alliance.memView(s, c).slice(0, 3).map(function (m) { return '<div class="' + (m.v < 0 ? 'neg' : 'pos') + '">' + E(m.txt) + ' (' + CW.sgn(m.v, 0) + ')</div>'; }).join('');
    return h;
  };
  // V0.10.3: Moskova'nın çizgisi — Prezidyum'da ve ülke dosyasında birer satır (sim/line.js)
  var pct = function (x) { return '%' + CW.fmt(x * 100); };
  U.lineBlock = function (s) {
    if (!CW.Line) return ''; var V = CW.Line.view(s), I = CW.Line.congressInfo(s);
    return '<div class="card small" id="lineCard"><div class="row"><span><b>Moskova\'nın çizgisi: ' + E(V.name) + '</b> <span class="muted">— neden: ' + E(V.why.join(', ') || 'belirgin bir kalem yok') + (V.to ? '; ' + E(CW.Line.NAME[V.to.k].toLocaleLowerCase('tr')) + ' çizgiye kayıyor (' + E(V.to.why.join(', ')) + ')' : '') + '</span></span><span class="sp"></span>' + U.btn('Parti kongresini topla', 'lineCong', {}, s.decisions.some(function (d) { return d.critical; }) ? 'Önce kritik kararı verin' : null, 'sm') + '</div>' +
      '<details><summary>Artısı, eksisi ve kongrenin bedeli</summary><div><span class="pos">' + E(V.pro) + '</span> <span class="neg">' + E(V.con) + '</span></div><div class="muted">Kongre çizgiyi ve kadroyu bağlar, uyumlu müttefikleri yaklaştırır, uyumsuzları uzaklaştırır. Gideri ' + CW.fmt(I.cost, 1) + ' milyar ₽; açık tartışma çıkma ihtimali ' + pct(I.risk) + (I.echo >= 1 ? '. Son kongrenin etkisi sürüyor: yenisinin katkısı ' + pct(I.gain / (CW.TUNE.line.congMax * 0.7)) : '') + '. Çizgi menüden seçilmez; yasalarınız ve kararlarınız değiştirir.</div></details></div>';
  };
  // V0.12: liderin hedefi (sim/leadgoal.js). full: devir özetinde neden ve ödül de yazar; kartta tek satır ve değiştirme
  U.goalLine = function (s, full) {
    var G = CW.LeadGoal, v = G && G.view(s); if (!v) return ''; var on = v.st === 'on', B = CW.TUNE.lgoal.bedel, no = G.swapWhy(s), A = full || !on || s.lgoal.sw ? [] : G.alts(s);
    return '<div class="small" id="' + (full ? 'goalScene' : 'goalLine') + '" style="margin-top:4px"><b class="' + (v.st === 'ok' ? 'pos' : '') + '">Liderin hedefi:</b> ' + E(v.line) + (on && !full ? ' <span class="muted">Yolun ' + CW.ek(pct(v.p), 'si') + ' geçildi.</span>' : '') +
      (full ? '<br><span class="muted">Neden: ' + E(v.why) + '. ' + (v.prize ? 'Tutarsa ' + E(v.prize) + '; tutmazsa cezası yok.' : 'Başlangıç hedefi: ödülü ve cezası yok.') + ' Kadro politikası kartından bir kez değiştirilebilir.</span>' : '') +
      (A.length ? '<details><summary>Ödülü ve değiştirme</summary><div class="muted">' + (v.prize ? 'Tutarsa ' + E(v.prize) + '; tutmazsa cezası yok.' : 'Başlangıç hedefi: ödülü ve cezası yok.') + ' Bir kez değiştirilebilir; bedeli liderlik gücü −' + B + '.</div><div class="row">' + A.map(function (o) { return U.btn(G.name(s, o) + ' (' + G.KINDS[o.k].fmt(o.v1) + ')', 'goalSwap', { v: o.k }, no, 'sm sec'); }).join(' ') + '</div></details>' : '') + '</div>';
  };
  U.H.goalSwap = function (el) { U.res(CW.LeadGoal.swap(U.s, el.dataset.v)); };
  // Kadro politikası ve tek gösterge (sim/heritage.js)
  U.cadreBlock = function (s) {
    var Hr = CW.Heritage; if (!Hr) return ''; var k = Hr.cadre(s), O = Hr.outlook(s);
    return '<div class="card small" id="cadreCard"><div class="row"><b>Kadro politikası</b> ' + ['loyal', 'skill', 'even'].map(function (x) { return U.btn(Hr.CADRE[x].n, 'cadre', { v: x }, k === x ? 'Geçerli ayar' : null, 'sm' + (k === x ? '' : ' sec')); }).join(' ') + '</div><div class="muted">' + E(Hr.CADRE[k].d) + ' Elle yaptığınız atamalara karışmaz. ' + U.btn('Bugün devredilse ne kalır?', 'handover', {}, null, 'sm sec') + '</div>' +
      (O ? '<div style="margin-top:4px"><b class="' + (O.pct >= 0.6 ? 'pos' : O.pct < 0.4 ? 'neg' : '') + '">Çizginin devamı: ' + pct(O.pct) + '.</b> En güçlü halef: ' + E(O.heir.name) + (O.why.length ? ' <span class="muted">(' + E(O.why.join('; ')) + ')</span>' : '') + '</div>' : '') + U.goalLine(s) + '</div>';
  };
  U.H.cadre = function (el) { U.res(CW.Heritage.setCadre(U.s, el.dataset.v)); };
  U.H.lineCong = function () { U.res(CW.Line.holdCongress(U.s)); };
  U.fitLine = function (s, id) {
    var L = CW.Line && CW.Line.countryLine(s, id); if (!L) return '';
    var tr = CW.Line.trainInfo(s, id), w = CW.Line.wingInfo(s, id), sat = CW.Powers.isSat(s, id);
    return '<div class="small" id="fitLine" style="margin-top:6px"><span class="muted">Çizgi uyumu:</span> <span class="' + (L.v > 0 ? 'pos' : L.v < 0 ? 'neg' : '') + '">' + E(L.t) + '</span> <span class="muted">(' + E(L.d) + ')</span><div class="row">' +
      U.btn('Kadro eğitimi ve propaganda', 'lineTrain', { v: id }, CW.Line.trainWhy(s, id), 'sm sec') + '<span class="muted">' + CW.fmt(tr.cost, 2) + ' milyar ₽ · ters tepme ' + pct(tr.risk) + '</span></div>' + (sat ? '<div class="row">' + U.btn('Yakın kanadı destekle', 'lineWing', { v: id }, CW.Line.wingWhy(s, id), 'sm sec') + '<span class="muted">' + CW.fmt(w.cost, 1) + ' milyar ₽ · başarı ' + pct(w.p) + '; olmazsa güven ve hava bozulur</span></div>' : '') + '</div>';
  };
  U.H.lineTrain = function (el) { U.res(CW.Line.train(U.s, el.dataset.v)); };
  U.H.lineWing = function (el) { U.res(CW.Line.wing(U.s, el.dataset.v)); };
  // V0.10: Prezidyum'daki ittifaklar (sim/alliance.js)
  U.pactBlock = function (s) {
    if (!CW.Alliance) return ''; var V = CW.Alliance.view(s);
    return '<div class="card small"><b>İttifaklar</b> ' + (V.list.length ? V.list.map(function (p) { return '<div>' + E(p.lead.name) + ' ↔ ' + p.m.map(function (c) { return E(c.name); }).join(', ') + ' <span class="muted">(' + E(p.why) + '; ' + CW.dateStr(p.since) + ' tarihinden beri)</span></div>'; }).join('') : '<div class="muted">Bilinen bir ittifak yok.</div>') + (V.hidden ? '<div class="muted">Güvenlik başkanı size yeterince bağlı değil (55 altı): yeni kurulan ittifaklar rapor edilmeyebilir.</div>' : '') + '<div class="muted">Müttefikler savaş oylamasında önderlerinin yönüne çekilir, yasa oylamasında blok hâlinde davranır, meydan okumada ve halef seçiminde önderi destekler. Kırgın bir ittifak zayıf liderin üyesini görevden almasını engelleyebilir ve karşılık isteyebilir. Birini uzaklaştırırsanız ötekiler bunu hatırlar.</div></div>';
  };
  // V0.8.8: ekonomi seçeneklerini yan yana karşılaştırma (2 yıl sonra; CW.Forecast). İstenince hesaplanır.
  U.ecoCmp = null;
  U.ecoCompare = function (s, opts, key) {
    var k = s.t + '|' + s.day + '|' + key + '|' + JSON.stringify(s.econ.policy) + JSON.stringify(s.econ.inv);
    var C = U.ecoCmp && U.ecoCmp.k === k ? U.ecoCmp : null;
    if (!C) return '<div class="row">' + U.btn('Seçenekleri yan yana karşılaştır (2 yıl sonra)', 'ecoCmp', { v: key }, null, 'sm sec') + '<span class="muted small">Her seçenek için Gosplan modeliyle 24 aylık hesap; birkaç saniye sürebilir.</span></div>';
    var cols = [['Büyüme (yıllık ort.)', function (m) { return CW.pct(m.avg); }, 'avg', 1], ['Memnuniyet', function (m) { return CW.fmt(m.sat); }, 'sat', 1], ['Bütçe dengesi (mlr ₽)', function (m) { return CW.fmt(m.bal, 1); }, 'bal', 1], ['Kıtlık', function (m) { return CW.fmt(m.shortage * 100); }, 'shortage', -1], ['Gıda dengesi', function (m) { return CW.pct(m.food - 1); }, 'food', 1], ['Döviz (mn $)', function (m) { return CW.fmt(m.res); }, 'res', 1]];
    var base = C.base, h = '<h3>Seçenekler yan yana: 2 yıl sonra</h3><table class="small"><tr><th>Seçenek</th>' + cols.map(function (c) { return '<th class="r">' + E(c[0]) + '</th>'; }).join('') + '</tr>';
    h += '<tr><td><i>Hiçbir şey yapmazsak</i></td>' + cols.map(function (c) { return '<td class="r">' + c[1](base) + '</td>'; }).join('') + '</tr>';
    C.rows.forEach(function (r) {
      h += '<tr><td>' + E(r.name) + '</td>' + (r.fail ? '<td colspan="' + cols.length + '" class="muted">' + E(r.fail) + '</td>' : cols.map(function (c) { var d = (r.m[c[2]] - base[c[2]]) * c[3], cl = Math.abs(d) < 1e-3 * (Math.abs(base[c[2]]) + 1) ? '' : d > 0 ? 'pos' : 'neg'; return '<td class="r ' + cl + '">' + c[1](r.m) + '</td>'; }).join('')) + '</tr>';
    });
    return h + '</table><p class="muted small">Renk, "hiçbir şey yapmazsak" satırına göre iyi (yeşil) ya da kötü (kırmızı) farkı gösterir. Hasat, savaşlar ve dünya olayları bugünkü gibi varsayılır.</p>';
  };
  H.ecoCmp = function (el) {
    var s = U.s, B = CW.Economy.brief(s), key = el.dataset.v, opts = key !== 'gen' ? CW.Economy.options(s, key) : B.options, base = null, rows = [];
    opts.forEach(function (o) { if (o.id === 'keep' || o.nav) return; var fc = CW.Forecast.option(s, o.id); if (fc.fail) { rows.push({ name: o.name, fail: fc.fail }); return; } base = base || fc.base[24]; rows.push({ name: o.name, m: fc.alt[24] }); });
    if (!base) { var b = CW.Forecast.baseline(s); base = b[24]; }
    U.ecoCmp = { k: s.t + '|' + s.day + '|' + key + '|' + JSON.stringify(s.econ.policy) + JSON.stringify(s.econ.inv), base: base, rows: rows }; U.render();
  };
  H.planO = function (el) { if (U.planPick) U.planPick.o = el.dataset.v; U.render(); };
  H.planA = function (el) { if (U.planPick) U.planPick.a = +el.dataset.v; U.render(); };
  H.planAdopt = function () { var p = U.planPick; if (!p) return; U.res(PL.adopt(U.s, p.o, p.a)); };
  H.goalK = function (el) { U.goalPick.k = el.dataset.v; U.render(); };
  H.goalX = function (el) { U.goalPick.x = +el.dataset.v; U.render(); };
  H.goalSet = function () { U.res(PL.setGoal(U.s, U.goalPick.k, U.goalPick.x / 100)); };
  H.goalDrop = function (el) { U.res(PL.dropGoal(U.s, el.dataset.v)); };
  H.goalApply = function () { U.res(PL.applyGoals(U.s)); };
  H.planRevise = function () { if (!U.conf('Plan revize edilsin mi? Hedefler gerçekleşen düzeye düşer; Parti içinde zayıflık sayılır ve bu plan bir daha revize edilemez.')) return; U.res(PL.revise(U.s)); };
})();
