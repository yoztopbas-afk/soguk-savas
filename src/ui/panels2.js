// Paneller (2): diplomasi ve anlaşma editörü, ülke, sömürge, savaş, askerî, bilim, istihbarat, kültür.
(function () {
  'use strict';
  var U = CW.UI, P = U.P, H = U.H, D = CW.DATA, E = CW.esc, kpi = U.kpi, bar = U.bar, btn = U.btn, whyList = U.whyList;
  var Dp = CW.Diplomacy;
  var alive = function (s) { return Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'SU'; }); };
  var countryOpts = function (s, sel, filter) { return alive(s).filter(filter || function () { return true; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'tr'); }).map(function (c) { return '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join(''); };

  // ================= DİPLOMASİ =================
  P.diplomacy = function (s) {
    var T = U.tabs('dip', [['list', 'Ülkeler'], ['leaders', 'Lider görüşmeleri'], ['editor', 'Anlaşma masası'], ['orders', 'Emirler'], ['packs', 'Paketler'], ['treaties', 'Anlaşmalar'], ['orgs', 'Kuruluşlar'], ['req', 'Gelen talepler']]), h = T.html;
    if (T.cur === 'list') {
      if (U.poleBlock) h += U.poleBlock(s); // V0.12.1
      var sort = U.dipSort || 'trust';
      h += '<div class="row small">Sırala: ' + [['trust', 'Güven'], ['econ', 'Ekonomik'], ['threat', 'Tehdit'], ['gdp', 'GSYH']].map(function (x) { return btn(x[1], 'dipSort', { v: x[0] }, null, 'sm ' + (sort === x[0] ? '' : 'sec')); }).join('') + ' <input type="text" id="dipFind" data-c="dipFind" value="' + E(U.dipQ || '') + '" placeholder="Ülke ara" aria-label="Ülke ara (eski adla da bulur)" style="width:140px">' + (U.dipQ ? btn('Temizle', 'dipClear', {}, null, 'sm sec') : '') + '</div>';
      var list = alive(s).filter(function (c) { return s.rel[c.id] && (!U.dipQ || CW.Names.match(s, c.id, U.dipQ)); }).sort(function (a, b) { return sort === 'gdp' ? b.gdp - a.gdp : s.rel[b.id].SU[sort] - s.rel[a.id].SU[sort]; });
      h += '<table><tr><th>Ülke</th><th>Statü</th><th class="r">Güven</th><th class="r">Ekon.</th><th class="r">Askerî</th><th class="r">Tehdit</th></tr>' + list.map(function (c) { var R = s.rel[c.id].SU; return '<tr class="click" data-a="side" data-v="country" data-id="' + c.id + '"><td>' + CW.FLAG.svg(s, c.id, 18, 12, 'fi') + E(c.name) + (CW.Portrait.leaderId && CW.Portrait.leaderId(s, c.id) ? ' <span class="ptin ptxs" title="' + E(c.leader) + '">' + CW.Portrait.leader(s, c.id, 16, 20) + '</span>' : '') + '</td><td class="small">' + CW.World.statusName(c.suStatus) + '</td><td class="r ' + (R.trust < 0 ? 'neg' : 'pos') + '">' + CW.fmt(R.trust) + '</td><td class="r">' + CW.fmt(R.econ) + '</td><td class="r">' + CW.fmt(R.mil) + '</td><td class="r">' + CW.fmt(R.threat) + '</td></tr>'; }).join('') + '</table>';
    }
    if (T.cur === 'leaders') h += U.leaderDesk(s);
    if (T.cur === 'editor') h += U.editor(s);
    if (T.cur === 'orders') h += U.ordersTab(s); // V0.11.1
    if (T.cur === 'packs') h += U.packTab(s);
    if (T.cur === 'treaties') {
      var act = s.treaties.filter(function (t) { return Dp.visible(s, t) && t.status === 'active'; }), old = s.treaties.filter(function (t) { return Dp.visible(s, t) && t.status !== 'active'; });
      h += '<h3>Yürürlükte (' + act.length + ')</h3>' + U.aidTotal(s) + (act.length ? act.map(function (t) { return U.treatyCard(s, t, true); }).join('') : '<p class="muted">Yok.</p>');
      if (old.length) h += '<h3>Sona eren / bozulan</h3>' + old.slice(-15).reverse().map(function (t) { return U.treatyCard(s, t, false); }).join('');
    }
    if (T.cur === 'orgs') {
      Object.values(s.orgs).sort(function (a, b) { return (b.leader === 'SU' && b.active ? 1 : 0) - (a.leader === 'SU' && a.active ? 1 : 0); }).forEach(function (o) { // V0.11.1: yönettiklerimiz önce
        if (!o.active && !o.dissolved) return;
        var mine = o.leader === 'SU' && o.active;
        h += '<div class="card"><div class="row"><b>' + E(o.name) + '</b><span class="sp"></span>' + (o.active ? (o.members.indexOf('SU') >= 0 ? '<span class="pill red">üye</span>' : '') : '<span class="pill">dağıldı ' + CW.dateStr(o.dissolved) + '</span>') + '</div><div class="small muted">' + ({ political: 'Siyasi', military: 'Askerî', economic: 'Ekonomik', financial: 'Finansal', scientific: 'Bilimsel' }[o.type]) + ' · ' + (o.founded || '') + ' · uyum ' + CW.fmt(o.cohesion * 100) + '/100' + (o.leader ? ' · önder: ' + CW.cname(s, o.leader) : '') + '</div>' +
          '<div class="small">' + Object.keys(o.ben).map(function (b) { return '<span class="pill ben">' + (D.orgBenefits[b] || b) + '</span>'; }).join('') + '</div><details><summary class="small">Üyeler (' + o.members.length + ')</summary><div class="small">' + o.members.map(function (m) { return CW.cname(s, m); }).join(', ') + '</div></details>' + (o.note ? '<div class="muted small">' + E(o.note) + '</div>' : '');
        var pending = Object.values(s.countries).map(function (c) { var m = Dp.membership(s, o.id, c.id); return m.status === 'waiting' || m.status === 'committed' ? CW.cname(s, c.id) + ': ' + m.reason : ''; }).filter(Boolean); if (pending.length) h += '<p class="small">Bekleyen katılımlar: ' + pending.map(E).join('<br>') + '</p>';
        if (o.id === 'BW') h += '<p class="muted small">Bretton Woods: IMF / Dünya Bankası toplam kurumsal temsili. GATT çizgisindeki dış ticaret, ikili ticaret ve dünya piyasası bağlantılarında temsil edilir. Üyelik tek başına üye GSYH’sini dolar ağına aktarmaz.</p>';
        if (o.agenda && o.agenda.length) h += '<div class="small"><span class="muted">Gündem:</span> ' + o.agenda.slice(0, 3).map(function (a) { return E(CW.dateStr(a.t)) + ' — ' + E(a.txt); }).join('<br>') + '</div>'; // V0.9: yaşayan kuruluşlar
        if (mine) {
          h += U.orgInvites(s, o) + '<div class="row small">Amaç: ' + Object.keys(D.orgBenefits).map(function (b) { return '<label><input type="checkbox" data-c="orgBen" data-k="' + o.id + '" data-v="' + b + '"' + (o.ben[b] ? ' checked' : '') + '> ' + D.orgBenefits[b].split(' (')[0] + '</label>'; }).join(' ') + '</div>' + btn('Kuruluşu feshet', 'orgDissolve', { v: o.id }, null, 'sm danger');
        }
        h += '</div>';
      });
      var nc = U.newOrg || (U.newOrg = { name: '', type: 'economic', ben: ['clearing'], invite: [] });
      h += '<h3>Yeni kuruluş kur</h3><div class="card"><label class="f">Ad</label><input type="text" id="noName" value="' + E(nc.name) + '" placeholder="Örn. Asya Kalkınma Topluluğu" style="width:100%"><label class="f">Tür</label><select id="noType">' + [['economic', 'Ekonomik'], ['military', 'Askerî'], ['political', 'Siyasi'], ['scientific', 'Bilimsel'], ['financial', 'Finansal']].map(function (x) { return '<option value="' + x[0] + '"' + (nc.type === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select><label class="f">Ortak kurumlar</label>' + Object.keys(D.orgBenefits).map(function (b) { return '<label class="small" style="display:block"><input type="checkbox" class="noBen" value="' + b + '"' + (nc.ben.indexOf(b) >= 0 ? ' checked' : '') + '> ' + D.orgBenefits[b] + '</label>'; }).join('') + '<label class="f">Davet edilecek ülkeler (Ctrl/Cmd ile çoklu seçim)</label><select id="noInv" multiple size="7" style="width:100%">' + countryOpts(s, null, function (c) { return c.id !== 'USA'; }) + '</select><div class="row" style="margin-top:6px">' + btn('Kuruluşu kur', 'orgCreate') + '<span class="muted small">Kalkınma fonu yıllık bütçe gerektirir; yönettiğiniz her kuruluş devlet aygıtına yük getirir. Ülkeler kendi çıkarlarına göre katılır.</span></div></div>';
    }
    if (T.cur === 'req') h += U.faBlock(s) + P.decisions(s).html;
    return { title: 'Diplomasi', html: h };
  };
  U.treatyCard = function (s, t, act) {
    if(!Dp.visible(s,t))return '';
    if(!Dp.fullKnown(s,t)){
      var known=t.clauses.filter(function(c,i){return Dp.clauseVisible(s,t,i);});
      return '<div class="card small"><b>'+E(Dp.secrecyState(s,t))+'</b><p class="muted">Anlaşmanın adı, tam taraf listesi ve başlangıç tarihi doğrulanmadı.</p>'+ (known.length?'<ul>'+known.map(function(c){return '<li>'+E(Dp.clauseText(s,c))+'</li>';}).join('')+'</ul>':'<p>Hükümlere ilişkin bilgi mevcut değil.</p>')+'</div>';
    }
    var el = s.t - t.start;
    return '<div class="card ' + (t.status === 'broken' ? 'bad' : '') + '"><div class="row"><b>' + E(t.name) + (t.secret ? ' · gizli' + (t.revealed ? ' (ifşa)' : t.intelSeen && !Dp.hasSU(t) ? ' (istihbarat raporu)' : '') : '') + '</b><span class="sp"></span><span class="small muted">' + CW.dateStr(t.start) + (t.months ? ' · ' + Math.max(0, t.months - el) + ' ay kaldı' + (t.ext ? ' · ' + t.ext + ' kez uzatıldı' : '') : ' · süresiz') + '</span></div><ul class="small">' + t.clauses.map(function (c) { return '<li>' + E(Dp.clauseText(s, c)) + ' <span class="muted">(' + E(Dp.clauseState(s, t, c)) + ')</span>' + U.breachControls(s, t, c) + '</li>'; }).join('') + '</ul>' + U.treatyCost(s, t) + (act && Dp.hasSU(t) ? btn('Feshet', 'cancelTreaty', { v: t.id }, null, 'sm danger') : '<span class="pill">' + ({ active: 'yürürlükte', expired: 'süresi doldu', broken: 'bozuldu', cancelled: 'feshedildi' }[t.status]) + '</span>' + (CW.Renew.again(s, t) ? ' ' + btn('Yeniden öner', 'treatyAgain', { v: t.id }, null, 'sm sec') : '')) + U.renewBtn(s, t) + '</div>';
  };
  // V0.10: açık uzatma dosyasına geçiş; sona eren anlaşmayı masaya getirme
  U.renewBtn = function (s, t) { var d = s.decisions.filter(function (x) { return x.ev === 'treaty_renew' && x.ctx.tids.indexOf(t.id) >= 0; })[0]; return d ? ' ' + btn('Uzatma dosyasını aç', 'openDec', { id: d.id }, null, 'sm') : ''; };
  // V0.10.1: raporda anlaşma başına seçim (seçim dosyada tutulur, uygulama "Listedeki seçimi uygula" ile)
  U.hook('decision', function (id) {
    var s = U.s, d = s.decisions.filter(function (x) { return x.id === id && x.ev === 'treaty_renew'; })[0], l = d ? CW.Renew.items(s, d.ctx) : []; if (l.length < 2) return;
    var A = CW.Renew.ACT, h = '<table class="small renew"><tr><th>Anlaşma</th><th>Bitiş</th><th>Karşı taraf</th><th>Karar</th></tr>' + l.map(function (i) {
      return '<tr><td>' + E(i.t.name) + (i.hasAid ? '<br><span class="muted">yardım: yılda ' + CW.fmt(i.aid, 1) + ' mlr ruble</span>' : '') + '</td><td>' + E(CW.dateStr(CW.Renew.end(i.t))) + '</td><td>' + (i.V.by ? 'istiyor' : i.V.ok ? 'razı' : E(i.why)) + '</td><td><select data-c="renewPick" data-id="' + d.id + '" data-v="' + i.t.id + '">' +
        ['full', 'lean', 'sweet', 'end'].filter(function (k) { return i.can[k]; }).map(function (k) { return '<option value="' + k + '"' + (i.sel === k ? ' selected' : '') + '>' + E(k === 'sweet' ? A[k] + ': ' + Dp.clauseText(s, i.sw.c) : A[k]) + '</option>'; }).join('') + '</select></td></tr>';
    }).join('') + '</table>';
    var o = document.querySelector('#modal .opt'); if (o) o.insertAdjacentHTML('beforebegin', h);
  });
  H.renewPick = function (el) { var r = CW.Renew.pick(U.s, el.dataset.id, el.dataset.v, el.value); if (!r.ok) U.toast(r.msg, 'bad'); U.decision(el.dataset.id); };
  H.treatyAgain = function (el) { var s = U.s, t = s.treaties.filter(function (x) { return x.id === el.dataset.v; })[0], d = t && CW.Renew.again(s, t); if (!d) return; U.draft = d; U.cb = null; U.dEval = null; U.tab.dip = 'editor'; U.open('diplomacy'); };
  U.breachControls = function (s, t, c) {
    if (!c.broken || c.from === 'SU' || !Dp.hasSU(t) || t.status !== 'active') return '';
    var i = t.clauses.indexOf(c), key = t.id + '_' + i;
    return '<div class="row small"><select id="breach_' + key + '">' + [['protest','Protesto'],['explain','Açıklama iste'],['suspend','Gelecek yardımı durdur'],['renegotiate','Yeniden müzakere'],['waive','12 ay feragat'],['cancel','Anlaşmayı feshet'],['sanction','Ekonomik yaptırım']].map(function (x) { return '<option value="' + x[0] + '"' + (c.responses && c.responses[x[0]] !== undefined ? ' disabled' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' + btn('Yanıtla', 'treatyRespond', {v:t.id,k:i}, null, 'sm sec') + '</div><p class="muted small">Askıya alma yalnız gelecekteki kendi yardımınızı keser. Fesih ve yaptırım ilişkileri etkiler. Feragat 12 ay boyunca üyeliği sürdürme koşulunu esnetir; yeni teslimat yaratmaz.</p>';
  };
  H.treatyRespond = function (el) { var a = document.getElementById('breach_' + el.dataset.v + '_' + el.dataset.k).value; if (a === 'cancel' && !U.conf('Erken fesih ilişkileri etkiler. Devam edilsin mi?')) return; U.res(Dp.respond(U.s, el.dataset.v, +el.dataset.k, a)); };
  H.dipSort = function (el) { U.dipSort = el.dataset.v; U.render(); };
  H.dipFind = function (el) { U.dipQ = el.value.trim(); U.render(); }; H.dipClear = function () { U.dipQ = ''; U.render(); }; // V0.12: ülke arama
  H.cancelTreaty = function (el) { if (!U.conf('Erken fesih, ortakların hafızasına söz ihlali olarak kaydedilir. Devam edilsin mi?')) return; U.res(Dp.cancel(U.s, el.dataset.v)); };
  H.orgBen = function (el) { U.res(Dp.setBenefit(U.s, el.dataset.k, el.dataset.v, el.checked)); };
  H.orgDissolve = function (el) { if (!U.conf('Kuruluş dağıtılsın mı?')) return; Dp.dissolve(U.s, el.dataset.v); U.res(CW.ok('Kuruluş dağıtıldı.')); };
  H.orgCreate = function () {
    var inv = Array.prototype.slice.call(document.getElementById('noInv').selectedOptions).map(function (o) { return o.value; });
    var ben = Array.prototype.slice.call(document.querySelectorAll('.noBen:checked')).map(function (x) { return x.value; });
    var spec = { name: document.getElementById('noName').value.trim(), type: document.getElementById('noType').value, ben: ben, invite: inv };
    U.newOrg = { name: spec.name, type: spec.type, ben: ben, invite: inv };
    var r = Dp.createOrg(U.s, spec); if (r.ok) U.newOrg = null; U.res(r);
  };

  // ---------- Anlaşma masası ----------
  U.draft = null; U.cb = null; U.dEval = null;
  var newDraft = function (id) { return { parties: id ? ['SU', id] : ['SU'], clauses: [], months: 60, name: '' }; };
  U.editor = function (s) {
    var d = U.draft || (U.draft = newDraft()); var cb = U.cb || (U.cb = { type: 'trade', from: 'SU', to: d.parties[1] || '', lvl: 1, amt: 200, rate: 0.03, term: 120, field: 'industry', kind: 'leftLegal', phase: 0 });
    var h = '<p class="muted small">Birden çok ülkeyle tek bir anlaşma kurabilirsiniz. Her ülke yalnızca kendi taahhütlerini ve kazanımlarını değerlendirir; biri reddederse karşı teklif veya madde değişikliği gerekir. Maddeler aşamalı (ör. 12 ay sonra) yürürlüğe girebilir.</p>';
    h += '<div class="card"><b>Taraflar</b><div>' + d.parties.map(function (p) { return '<span class="pill ' + (p === 'SU' ? 'red' : '') + '">' + E(CW.cname(s, p)) + (p !== 'SU' ? ' <a href="#" data-a="dRemP" data-v="' + p + '">✕</a>' : '') + '</span>'; }).join('') + '</div><div class="row small"><select id="dAddP"><option value="USA">ABD</option>' + countryOpts(s, null, function (c) { return d.parties.indexOf(c.id) < 0 && c.id !== 'USA'; }) + '</select>' + btn('Taraf ekle', 'dAddP', {}, null, 'sm sec') + '</div></div>';
    // Madde oluşturucu
    var pOpts = function (sel, extraAll) { return (extraAll ? alive(s).concat([{ id: 'SU', name: 'SSCB' }]) : d.parties.map(function (p) { return { id: p, name: CW.cname(s, p) }; })).map(function (p) { return '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + E(p.name) + '</option>'; }).join(''); };
    var t = cb.type, f = '';
    f += '<label class="f">Madde türü</label><select data-c="cbType">' + Object.keys(Dp.TYPES).filter(function (k) { return k !== 'status'; }).map(function (k) { return '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + Dp.TYPES[k] + '</option>'; }).join('') + '</select>';
    var needFrom = ['ceasefire', 'armscontrol'].indexOf(t) < 0, needTo = ['concession', 'neutrality', 'org_join', 'org_maintain', 'reduce_presence', 'ceasefire', 'armscontrol'].indexOf(t) < 0 || (t === 'concession' && cb.kind === 'recognize') || t === 'concession';
    if (needFrom) f += '<div class="grid2"><div><label class="f">Veren / yükümlü taraf</label><select id="cbFrom">' + pOpts(cb.from) + '</select></div>' + (needTo ? '<div><label class="f">Alan / hedef taraf</label><select id="cbTo">' + pOpts(cb.to, t === 'embargo') + '</select></div>' : '') + '</div>';
    if (t === 'neutrality') f += '<p class="small muted">Tarafsızlık anlaşmanın süresi kadardır; süresiz anlaşmada kalıcıdır. Batı paktındaki ülke için Moskova\'ya güven en az ' + CW.TUNE.dip.neut.trust + ' olmalı; ayrılırsa Washington sertleşir ve gerilim artar. ' + CW.TUNE.dip.neut.allyAge + ' ay sonra, güven ' + CW.TUNE.dip.neut.allyTrust + ' ise süre dolmadan ittifak önerebilirsiniz.</p>';
    if (t === 'support') f += '<label class="f">Destek konusu</label><select id="cbTopic"><option value="un">BM</option><option value="crisis">Mevcut kriz</option></select>';
    if (t === 'limit_cooperation') f += '<label class="f">Askerî işbirliği sınırlandırılacak devlet</label><select id="cbTarget">' + pOpts(cb.target, true) + '</select>';
    if (t === 'trade') f += '<label class="f">Düzey</label><select id="cbLvl">' + [1, 2, 3].map(function (i) { return '<option' + (cb.lvl === i ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select>';
    if (t === 'payment') f += '<label class="f">Tutar (milyon $, bir defada)</label><input type="number" id="cbAmt" value="' + cb.amt + '" min="10" max="5000">';
    if (t === 'credit' || t === 'aid') f += '<div class="grid3"><div><label class="f">' + (t === 'aid' ? 'Yıllık tutar' : 'Tutar') + ' (mn $)</label><input type="number" id="cbAmt" value="' + cb.amt + '" min="10" max="5000"></div>' + (t === 'credit' ? '<div><label class="f">Faiz</label><input type="number" id="cbRate" value="' + cb.rate + '" step="0.005" min="0" max="0.2"></div><div><label class="f">Vade (ay)</label><input type="number" id="cbTerm" value="' + cb.term + '" min="12" max="360"></div>' : '') + '</div>';
    if (t === 'tech') f += '<label class="f">Alan</label><select id="cbField">' + Object.keys(D.fields).map(function (k) { return '<option value="' + k + '"' + (cb.field === k ? ' selected' : '') + '>' + D.fields[k].name + '</option>'; }).join('') + '</select>';
    if (t === 'reduce_presence' || t === 'ceasefire') { var wars = s.wars.filter(function (w) { return w.active; }); f += '<label class="f">Savaş</label><select id="cbWar">' + (wars.length ? wars.map(function (w) { return '<option value="' + w.id + '">' + E(w.name) + '</option>'; }).join('') : '<option value="">Aktif savaş yok</option>') + '</select>'; }
    if (t === 'concession') f += '<label class="f">Taviz</label><select id="cbKind">' + Object.keys(Dp.CONCESSIONS).map(function (k) { return '<option value="' + k + '"' + (cb.kind === k ? ' selected' : '') + '>' + Dp.CONCESSIONS[k] + '</option>'; }).join('') + '</select>';
    if (t === 'org_join' || t === 'org_maintain') f += '<label class="f">Kuruluş</label><select id="cbOrg">' + Object.values(s.orgs).filter(function (o) { return o.active; }).map(function (o) { return '<option value="' + o.id + '">' + E(o.name) + '</option>'; }).join('') + '</select>';
    if (t === 'territory') f += U.landPick(s, cb);
    if (d.clauses.length) f += '<label class="f">Önkoşul (isteğe bağlı)</label><select id="cbRequires"><option value="">Önkoşul yok</option>' + d.clauses.map(function (x, i) { return '<option value="' + i + '">' + (i + 1) + '. madde gerçekten uygulanmışsa</option>'; }).join('') + '</select>';
    f += '<label class="f">Siyasi koşul</label><select id="cbCondition"><option value="">Yok</option><option value="trust">Muhatabın Moskova güveni en az 50</option><option value="peace">İki taraf arasında savaş olmaması</option></select>';
      f += '<label class="f">Yürürlüğe giriş</label><select id="cbPhase">' + [0, 6, 12, 24].map(function (m) { return '<option value="' + m + '"' + (cb.phase === m ? ' selected' : '') + '>' + (m ? m + ' ay sonra' : 'Hemen') + '</option>'; }).join('') + '</select>';
    h += '<div class="card"><b>Madde ekle</b>' + f + '<div style="margin-top:6px">' + btn('Maddeyi ekle', 'cbAdd', {}, d.parties.length < 2 ? 'Önce taraf ekleyin' : null) + '</div></div>';
    // Taslak
    h += '<div class="card"><b>Taslak</b>' + (d.clauses.length ? '<ol class="small">' + d.clauses.map(function (c, i) { var rej = U.dEval && Object.keys(U.dEval).some(function (k) { return U.dEval[k].rejected.indexOf(i) >= 0; }); return '<li' + (rej ? ' class="neg"' : '') + '>' + E(Dp.clauseText(s, c)) + (c.phase ? ' <span class="muted">(+' + c.phase + ' ay)</span>' : '') + ' <a href="#" data-a="dRemC" data-v="' + i + '">✕</a>' + (rej ? ' <b>reddedildi</b>' : '') + '</li>'; }).join('') + '</ol>' : '<p class="muted small">Henüz madde yok.</p>') + U.dealLines(s, d) + U.costLine(s, d) + U.draftStatus(s, d) + U.foeLine(s, d.parties) +
      '<div class="grid2"><div><label class="f">Süre</label><select data-c="dMonths">' + [[12, '1 yıl'], [36, '3 yıl'], [60, '5 yıl'], [120, '10 yıl'], [0, 'Süresiz']].map(function (m) { return '<option value="' + m[0] + '"' + (d.months === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div><div><label class="f">Ad (isteğe bağlı)</label><input type="text" id="dName" value="' + E(d.name || '') + '"></div></div>' +
      '<label class="small"><input type="checkbox" id="dSecret"' + (d.secret ? ' checked' : '') + '> Gizli anlaşma (gizli kanaldan bağımsız). Üyelik/toprak/statü gibi gözlenebilir sonuçlar ifşaya yol açabilir.</label>' + (U.geoTalk ? btn('Lider kanalına bu taslağı ilet', 'geoDraftSubmit', {v:U.geoTalk}, d.clauses.length ? null : 'Madde yok', 'sec') : '') + U.conferenceBlock(s) + '<div class="row" style="margin-top:8px">' + btn('Tarafların görüşünü al', 'dEval', {}, d.clauses.length ? null : 'Madde yok', 'sec') + btn('Resmî teklif sun', 'dPropose', {}, d.clauses.length ? null : 'Madde yok') + btn('Temizle', 'dClear', {}, null, 'sec') + '</div>' + U.packSave(d) +
      '<div class="muted small">Bakanlık değerlendirmesi (SSCB açısından): ' + CW.fmt(Dp.suValue(s, d)) + '</div></div>';
    if (U.dEval) {
      h += '<h3>Tarafların değerlendirmesi</h3>';
      Object.keys(U.dEval).forEach(function (k) {
        var r = U.dEval[k];
        h += '<div class="card ' + (r.accept ? 'good' : 'bad') + '"><b>' + E(CW.cname(s, k)) + ': ' + (r.accept ? 'KABUL' : 'RET') + '</b> <span class="muted">(toplam ' + CW.fmt(r.total) + ')</span>' + whyList(r.items.map(function (it) { return [(it.i + 1) + '. madde — ' + it.why, it.v]; }).concat(r.mods || []), 0);
        if (r.rejected.length) h += '<div class="small neg">Kesinlikle reddedilen maddeler: ' + r.rejected.map(function (i) { return i + 1; }).join(', ') + '</div>';
        if (r.counter) h += '<div class="small">Karşı teklif: ' + E(Dp.clauseText(s, r.counter)) + ' ' + btn('Karşı teklifi ekle', 'dCounter', { v: k }, null, 'sm gold') + '</div>';
        h += '</div>';
      });
    }
    return h;
  };
  // V0.11.4: devredilebilir parçalar; seçilen bölgenin ne getirdiği ve sahibinin neden verip vermeyeceği
  U.landPieces = function (s, from, to) { var L = CW.Land, A = []; L.pieces(s, from).forEach(function (p) { if (!L.reg(p) && !s.colonies[p]) { L.regs(p).forEach(function (r) { if (L.owner(s, r) === from) A.push(r); }); if (p !== CW.Military.homeTerr(from)) A.push(p); } else if (L.reg(p)) A.push(p); }); L.list(s).forEach(function (x) { if (to && x.o === to && x.e.asil === from && !x.e.riza && !x.kol) A.push(x.id); }); return A.filter(function (x) { return !L.fixed(s, x, from); }); };
  U.landPick = function (s, cb) {
    var L = CW.Land, A = U.landPieces(s, cb.from, cb.to), id = A.indexOf(cb.terr) >= 0 ? cb.terr : A[0], h = '<label class="f">Bölge</label>'; if (!A.length) return h + '<p class="small muted">' + E(CW.cname(s, cb.from)) + ' için devredilebilecek ayrı bölge yok; küçük ülkeler bölünmez.</p>'; cb.terr = id;
    h += '<select id="cbTerr" data-c="cbTerr">' + A.map(function (x) { return '<option value="' + x + '"' + (x === id ? ' selected' : '') + '>' + E(L.name(s, x)) + (L.owner(s, x) === cb.to ? ' (tanıma)' : '') + '</option>'; }).join('') + '</select>';
    var y = L.share(s, id), v = cb.from !== 'SU' && cb.to && cb.to !== cb.from ? L.deal(s, { type: 'territory', from: cb.from, to: cb.to, terr: id }, cb.from) : null; return h + '<p class="small muted" id="landWhy">' + CW.fmt(y.pop, 1) + ' milyon kişi, yılda ' + CW.fmt(y.gdp, 1) + ' milyar $ üretim. ' + (v ? E(v.why) + ' <span class="neg">' + CW.fmt(v.v) + '</span>. ' : '') + 'Devredilen bölge nüfusu, üretimi, kaynağı ve oradaki tesislerle birlikte geçer.</p>';
  };
  H.cbTerr = function (el) { readCb(); U.cb.terr = el.value; U.render(); };
  var readCb = function () {
    var cb = U.cb, g = function (id) { var el = document.getElementById(id); return el ? el.value : undefined; };
    if (g('cbFrom') !== undefined) cb.from = g('cbFrom'); if (g('cbTo') !== undefined) cb.to = g('cbTo');
    if (g('cbLvl')) cb.lvl = +g('cbLvl'); if (g('cbAmt')) cb.amt = +g('cbAmt'); if (g('cbRate')) cb.rate = +g('cbRate'); if (g('cbTerm')) cb.term = +g('cbTerm');
    if (g('cbField')) cb.field = g('cbField'); if (g('cbWar') !== undefined) cb.war = g('cbWar'); if (g('cbKind')) cb.kind = g('cbKind'); if (g('cbOrg')) cb.org = g('cbOrg'); if (g('cbTerr')) cb.terr = g('cbTerr');
    cb.phase = +(g('cbPhase') || 0); cb.topic = g('cbTopic'); cb.target = g('cbTarget'); cb.requires = g('cbRequires');
    if (document.getElementById('dName')) U.draft.name = document.getElementById('dName').value;
    if (document.getElementById('dSecret')) U.draft.secret = document.getElementById('dSecret').checked; cb.condition = g('cbCondition');
  };
  H.cbType = function (el) { readCb(); U.cb.type = el.value; U.render(); };
  H.dAddP = function () { var v = document.getElementById('dAddP').value; if (v && U.draft.parties.indexOf(v) < 0) U.draft.parties.push(v); if (!U.cb.to || U.cb.to === 'SU') U.cb.to = v; U.dEval = null; U.render(); };
  U.pruneDraft = function (remove) { var gone = {}, map = {}, keep = []; U.draft.clauses.forEach(function (c, i) { if (remove(c, i) || c.requires !== undefined && gone[c.requires]) gone[i] = true; if (!gone[i]) { map[i] = keep.length; keep.push(c); } }); keep.forEach(function (c) { if (c.requires !== undefined) c.requires = map[c.requires]; }); U.draft.clauses = keep; };
  H.dRemP = function (el) { var v = el.dataset.v; U.draft.parties = U.draft.parties.filter(function (p) { return p !== v; }); U.pruneDraft(function (c) { return c.from === v || c.to === v; }); U.dEval = null; U.render(); };
  H.cbAdd = function () {
    readCb(); var cb = U.cb, c = { type: cb.type, phase: cb.phase };
    var s = U.s;
    if (['ceasefire', 'armscontrol'].indexOf(cb.type) < 0) c.from = cb.from;
    if (['port', 'support', 'limit_cooperation', 'trade', 'clearing', 'credit', 'aid', 'embargo_lift', 'embargo', 'tech', 'mil_aid', 'security_guarantee', 'nonaggression', 'cultural', 'territory', 'payment', 'base'].indexOf(cb.type) >= 0) c.to = cb.to;
    if (cb.type === 'concession' && cb.kind === 'recognize') c.to = cb.to;
    if (cb.type === 'concession' && cb.kind !== 'recognize') c.to = cb.to;
    if (c.from && c.to && c.from === c.to) return U.toast('Veren ve alan taraf aynı olamaz', 'bad');
    if (cb.type === 'support') { c.topic = cb.topic; if (c.topic === 'crisis' && s.crisis) c.crisis = s.crisis.id; }
    if (cb.type === 'limit_cooperation') c.target = cb.target;
    if (cb.type === 'trade') c.lvl = cb.lvl;
    if (cb.type === 'credit') { c.amt = cb.amt; c.rate = cb.rate; c.term = cb.term; }
    if (cb.type === 'aid' || cb.type === 'payment') c.amt = cb.amt;
    if (cb.type === 'tech') c.field = cb.field;
    if (cb.type === 'reduce_presence' || cb.type === 'ceasefire') { if (!cb.war) return U.toast('Aktif savaş yok', 'bad'); c.war = cb.war; }
    if (cb.type === 'concession') c.kind = cb.kind;
    if (cb.type === 'org_join' || cb.type === 'org_maintain') c.org = cb.org;
    if (cb.type === 'territory') { if (!cb.terr) return U.toast('Bölge seçin', 'bad'); c.terr = cb.terr; }
    if (cb.type === 'armscontrol') { c.from = 'SU'; c.to = 'USA'; if (U.draft.parties.indexOf('USA') < 0) U.draft.parties.push('USA'); }
    if (cb.requires !== undefined && cb.requires !== '') c.requires = +cb.requires;
    if (cb.condition === 'trust') c.condition = {kind:'trust',id:cb.from === 'SU' ? cb.to : cb.from,sp:'SU',min:50};
    if (cb.condition === 'peace') c.condition = {kind:'peace',a:cb.from,b:cb.to || U.draft.parties.filter(function (id) { return id !== cb.from; })[0]};
    U.draft.clauses.push(c); U.dEval = null; U.render();
  };
  H.dRemC = function (el) { U.pruneDraft(function (c, i) { return i === +el.dataset.v; }); U.dEval = null; U.render(); };
  H.dMonths = function (el) { U.draft.months = +el.value; };
  H.dClear = function () { U.draft = newDraft(); U.dEval = null; U.render(); };
  U.conferenceBlock = function (s) {
    var h = '<p class="small muted">Konferans: aynı taslağın bütün davetlileri kendi çıkarlarına göre karar verir. Ret, çekilme ve kısmi uzlaşma mümkündür; sırf toplantı için itibar verilmez.</p>' + btn('Bu gündemle konferans çağır', 'dConference', {}, U.draft.parties.length >= 3 ? null : 'En az üç taraf gerekli', 'sm sec');
    (s.geo && s.geo.conferences || []).slice(-5).reverse().forEach(function (c) { h += '<div class="small"><b>' + E(c.draft.name || 'Çok taraflı konferans') + '</b> · ' + E({invited:'davetler bekliyor',consensus:'tam uzlaşma',partial:'kısmi uzlaşma',communique:'bağlayıcı sonuç yok',failed:'sonuçlanamadı'}[c.status]) + '<p>' + Object.keys(c.invitations).map(function (id) { return E(CW.cname(s,id)) + ': ' + E({host:'ev sahibi',pending:'yanıt bekliyor',attending:'katılıyor',declined:'reddetti',withdrew:'çekildi'}[c.invitations[id]]); }).join(' · ') + '</p>' + (c.status === 'invited' ? btn('Oturumu yürüt', 'dConferenceRound', {v:c.id}, null, 'sm') : E(c.result || '')) + '</div>'; });
    return h;
  };
  H.dConference = function () { readCb(); U.res(Dp.convene(U.s, U.draft)); };
  H.dConferenceRound = function (el) { U.res(Dp.conferenceRound(U.s,el.dataset.v)); };
  H.geoDraftSubmit = function (el) { readCb(); var r = CW.Statesmanship.submit(U.s,el.dataset.v,U.draft); if(r.ok) { U.tab.dip='leaders'; U.geoTalk=null; } U.res(r); };
  H.dEval = function () { readCb(); var err = Dp.validate(U.s, U.draft); if (err) return U.toast(err, 'bad'); U.dEval = Dp.evaluate(U.s, U.draft); U.render(); };
  H.dCounter = function (el) { var r = U.dEval && U.dEval[el.dataset.v]; if (r && r.counter) { var draft=CW.deep(U.draft); draft.clauses.push(CW.deep(r.counter)); var why=Dp.validate(U.s,draft); if(why)return U.toast(why,'bad'); U.draft=draft; U.dEval = Dp.evaluate(U.s, U.draft); U.render(); } };
  H.dPropose = function () {
    readCb(); var r = Dp.propose(U.s, U.draft);
    if (r.ok) { U.draft = newDraft(); U.dEval = null; U.tab.dip = 'treaties'; U.res(r); }
    else { if (r.eval) U.dEval = r.eval; U.toast(r.msg, 'bad'); U.render(); }
  };
  H.treatyWith = function (el) { U.draft = newDraft(el.dataset.id); U.cb = null; U.dEval = null; U.tab.dip = 'editor'; U.open('diplomacy'); };

  // Ülke dosyası V0.2'de sağ panelde (ui/dossier.js). P.country oraya yönlendirilir.
  U.usBlock = function (s) {
    var u = s.us, pub = CW.Intel.public(s, 'USA'), est = s.intel.est.USA, pn = { containment: 'Çevreleme', rollback: 'Geri itme', detente: 'Yumuşama' };
    var h = '<div class="card dhead"><div class="lpt">' + CW.Portrait.us(s, 46, 56) + '</div><div class="dmeta"><b>' + E(u.presName) + '</b> (' + (u.party === 'R' ? 'Cumhuriyetçi' : 'Demokrat') + ')<br><span class="small">ABD başkanı</span></div></div><div class="card">Sonraki seçim: Kasım ' + (CW.year(s.t) + (4 - CW.year(s.t) % 4) % 4 + (CW.year(s.t) % 4 === 0 && CW.monthOf(s.t) > 10 ? 4 : 0)) + '</div>';
    if (CW.Rivals) { var Dd = CW.Rivals.DOCTRINES[u.doctrine || 'massive']; h += '<div class="card"><b>Büyük strateji: ' + E(Dd.name) + '</b><br><span class="small">' + E(Dd.desc) + '</span></div>'; }
    h += '<h3>Kamuya açık veriler</h3><div class="grid3">' + kpi('Büyüme', CW.pct(pub.growth)) + kpi('Enflasyon', CW.pct(pub.infl)) + kpi('İşsizlik', CW.pct(pub.unemp)) + kpi('Başkan onayı', CW.pct(pub.approval, 0)) + kpi('Savunma (resmî)', CW.pct(pub.defense)) + kpi('Kamu borcu/GSYH', CW.pct(pub.debt, 0)) + '</div>';
    h += '<h3>İstihbarat tahmini</h3>' + (est ? '<div class="grid3">' + kpi('Stratejik duruş', pn[est.vals.posture.v]) + kpi('Gerçek savunma', CW.pct(est.vals.defense.v) + ' ±' + CW.pct(est.vals.defense.sd)) + kpi('Askerî güç', CW.fmt(est.vals.mil.v) + ' ±' + CW.fmt(est.vals.mil.sd)) + kpi('Şahinlik', CW.fmt(CW.clamp(est.vals.hawk.v, -1, 1) * 100)) + kpi('Uzay programı', '%' + CW.fmt(CW.clamp(est.vals.space.v, 0, 1) * 100)) + kpi('Dolar hegemonyası', CW.fmt(est.vals.hegemony.v * 100)) + '</div><div class="muted small">Güvenilirlik: ' + CW.Intel.reliability(est.q) + ' · ' + (s.t - est.t) + ' ay önce · Yüksek bütçe bile kusursuz bilgi sağlamaz.</div>' : '<p class="muted">Tahmin yok.</p>');
    return h;
  };
  H.watch = function (el) { U.res(CW.Intel.watch(U.s, el.dataset.v)); };
  H.dipAct = function (el) { var k = el.dataset.k; if ((k === 'coup' || k === 'release') && !U.conf('Bu stratejik bir karar. Emin misiniz?')) return; if (k === 'visit') return U.res(U.visitAll(U.s, el.dataset.v)); U.res(Dp.act(U.s, k, el.dataset.v)); };
  // Ziyaretin azalan etkisi bitene kadar tek tıkta sürer: eskiden aynı düğmeye üç kez basmak gerekiyordu
  U.visitAll = function (s, id) {
    var c = s.countries[id], n = 0, g = 0, r, v; while (n < 6 && (v = Dp.visitFx(s, c)).gain) { r = Dp.act(s, 'visit', id); if (!r.ok) return n ? CW.ok(c.name + ' ile yoğun temas.') : r; g += v.gain; n++; }
    return n ? CW.ok(c.name + ' ile yoğun temas: ' + n + ' görüşme, güven +' + CW.fmt(g, 1) + '. Yeni görüşmeler altı ay sonra yeniden etkili olur.') : Dp.act(s, 'visit', id);
  };
  U.visitSum = function (c) { var f = { flags: { visits: ((c.flags || {}).visits || []).slice() } }, g = 0, n = 0, v; while (n < 6 && (v = Dp.visitFx(U.s, f)).gain) { g += v.gain; f.flags.visits.push(U.s.t); n++; } return { n: n, g: g }; };
  H.status = function (el) { var k = el.dataset.k; if ((k === 'soviet' || k === 'satellite') && !U.conf('Bu egemenlik değişikliği stratejik bir karardır. Teklif edilsin mi?')) return; U.res(CW.Needs && ['econ', 'strategic', 'ally'].indexOf(k) >= 0 ? CW.Needs.propose(U.s, el.dataset.v, k, false, el.dataset.w || null) : Dp.proposeStatus(U.s, el.dataset.v, k)); };
  H.wantAsk = function (el) { U.res(CW.Needs.want(U.s, el.dataset.v, el.dataset.w)); };
  H.orgInv2 = function (el) { U.res(Dp.inviteOrg(U.s, el.dataset.k, el.dataset.v)); };
  H.declare = function (el) { var g = document.getElementById('warGoal').value; if (!U.conf('SAVAŞ İLANI: ' + CW.cname(U.s, el.dataset.v) + '. Bu karar geri alınamaz. Onaylıyor musunuz?')) return; U.res(CW.Military.declareWar(U.s, el.dataset.v, g)); };

  H.colSup = function (el) { U.res(Dp.act(U.s, 'colony', el.dataset.v)); };

  // ================= SAVAŞ VE ASKERÎ =================
  U.warCard = function (s, w) {
    var nm = function (ids) { return ids.map(function (x) { return CW.cname(s, x); }).join(', '); };
    var pos = CW.Military.position(w);
    return '<div class="card"><div class="small"><b>' + E(nm(w.a)) + '</b>' + (w.supA.length ? ' (destek: ' + E(nm(w.supA)) + ')' : '') + '<div class="muted">karşısında</div><b>' + E(nm(w.b)) + '</b>' + (w.supB.length ? ' (destek: ' + E(nm(w.supB)) + ')' : '') + '</div><div class="small">Çatışma bölgesinde ' + E(CW.Military.sideName(s, w, 1)) + ' kontrolü: %' + CW.fmt(pos * 100) + '</div>' + bar(pos * 100, 100) + '</div>';
  };
  U.terrName = function (s, tid) { if (CW.Land.reg(tid)) return CW.Land.name(s, tid); var o = s.terr[tid]; if (o === 'SU') { var r = CW.MapColor.repOf(s, tid); return r ? r.name : 'SSCB'; } if (s.colonies[tid]) return s.colonies[tid].name; return CW.cname(s, o || tid); };
  P.war = function (s, a) {
    var w = s.wars.filter(function (x) { return x.id === a.id; })[0]; if (!w) return { title: 'Savaş', html: 'Bulunamadı' };
    var h = U.warCard(s, w), SN = CW.Military.sideName, A = E(SN(s, w, 1)), B = E(SN(s, w, -1));
    var nm = function (ids) { return ids.map(function (x) { return CW.cname(s, x); }).join(', '); };
    h += '<div class="grid3">' + kpi('Durum', w.active ? (w.months + '. ay') : ('Bitti: ' + ({ A: A + ' kazandı', B: B + ' kazandı', ceasefire: 'ateşkes' }[w.result]))) + kpi('Moral: ' + A + ' / ' + B, CW.fmt(w.moraleA * 100) + ' / ' + CW.fmt(w.moraleB * 100)) + kpi('Güç payı: ' + A, CW.pct(w.ratio || 0.5, 0)) + kpi('Kayıplar: ' + A + ' / ' + B, CW.fmt(w.cas.a, 0) + ' / ' + CW.fmt(w.cas.b, 0)) + kpi('Sovyet kayıpları (bin)', CW.fmt(w.cas.su, 1)) + kpi('Yıllık maliyet', CW.fmt(CW.Military.suCost(s, w), 1) + ' mlr ₽') + kpi('Sovyet desteği', w.suSide ? (w.suSide > 0 ? A : B) + ': ' + CW.Military.LEVELS[w.suLevel] : 'Yok') + kpi('ABD desteği', w.usSide ? (w.usSide > 0 ? A : B) + ': ' + CW.Military.LEVELS[w.usLevel] : 'Yok') + kpi('ABD ile gerilim riski', w.usLevel >= 4 && w.suLevel >= 4 ? 'Çok yüksek' : w.usLevel >= 3 ? 'Yüksek' : 'Orta') + '</div>';
    h += '<h3>Cephe (bölge kontrolü)</h3>' + w.terr.map(function (t) { return '<div class="small">' + E(U.terrName(s, t.id)) + ' — ' + E(CW.cname(s, w.a[0])) + ' tarafının kontrolü %' + CW.fmt(t.ctrl * 100) + '</div>' + bar(t.ctrl * 100, 100); }).join('') + '<div class="muted small">' + (w.out ? '<b>' + E(w.out) + '</b> ' : 'Bir taraf bölgenin %94\'ünü alınca ya da karşı tarafın morali %10\'un altına inince savaş biter. ') + 'Haritada kesikli çizgi bu kontrol oranından çizilir; ok, son ayın ilerleme yönünü gösterir.</div>' + btn('Haritada göster', 'focus', { v: w.terr[0] ? w.terr[0].id : '' }, null, 'sm sec');
    h += '<div class="muted small">İkmal ve moral: ' + A + ' ' + (w.moraleA > 0.5 ? 'iyi' : w.moraleA > 0.3 ? 'zayıflıyor' : 'çöküşte') + ', ' + B + ' ' + (w.moraleB > 0.5 ? 'iyi' : w.moraleB > 0.3 ? 'zayıflıyor' : 'çöküşte') + '. Taraflar ve destekçileri: ' + E(nm(w.a.concat(w.supA))) + ' — ' + E(nm(w.b.concat(w.supB))) + '.</div>';
    if (w.active) h += '<h3>Genelkurmay seçenekleri</h3>' + CW.Military.options(s, w).map(function (o) { return '<button class="opt" data-a="warOpt" data-id="' + w.id + '" data-v="' + o.id + '">' + E(o.name) + (o.desc ? '<small>' + E(o.desc) + '</small>' : '') + '</button>'; }).join('');
    return { title: w.name, html: h };
  };
  H.warOpt = function (el) { var v = el.dataset.v; if ((v === 'up' || v === 'withdraw') && !U.conf('Stratejik karar onaylansın mı?')) return; U.res(CW.Military.act(U.s, el.dataset.id, v)); };
  P.military = function (s) {
    var h = '<div class="grid3">' + kpi('Gerilim', CW.fmt(s.tension) + '/100', s.tension > 70 ? 'neg' : '') + kpi('Sovyet askerî gücü', CW.fmt(s.countries.SU.mil)) + kpi('ABD askerî gücü (gerçek)', '?', '', 'İstihbarat panelinde tahmin') + kpi('Savunma bütçesi', CW.pct(s.econ.policy.defense)) + kpi('Savunma teknolojisi', CW.fmt(s.sci.lvl.defense, 1)) + kpi('Caydırıcılık', s.sci.done.indexOf('icbm') >= 0 ? (s.sci.done.indexOf('nsub') >= 0 ? 'Kara + deniz' : 'Kıtalararası füze') : 'Bombardıman uçakları') + '</div>';
    if (s.milAge !== undefined) h += '<div class="small muted">Teçhizatın ortalama yaşı ' + CW.fmt(s.milAge, 1) + ' yıl (güç çarpanı ' + CW.fmt((s.milAgeM || 1) * 100) + '%) · savunma teknolojisinin orduya yaygınlaşmış düzeyi ' + CW.fmt(CW.Economy.useLvl(s, 'defense'), 1) + ' (ABD ' + CW.fmt(s.sci.us.defense, 1) + '). Alım kısılırsa ordu yaşlanır; zayıflık ordu hizbini ve müttefiklerin güvenini aşındırır.</div>';
    h += U.protLine(s);
    if (s.crisis) h += '<div class="card bad"><b>' + E(s.crisis.name) + '</b> — seviye ' + s.crisis.level + '/5: ' + CW.Military.CRISIS_LVL[s.crisis.level] + '<div class="small">' + s.crisis.log.map(E).join('<br>') + '</div>' + btn('Kriz dosyasını aç', 'crisisOpen') + '</div>';
    h += '<div class="card small">Sıradan anlaşmazlıklar nükleer savaşa dönüşmez. Gerilim kriz merdiveninde aşamalı yükselir; her aşamada görüşme, uzlaşma ve geri çekilme seçenekleri vardır. ' + (s.flags.hotline ? 'Moskova–Washington doğrudan hattı mevcut.' : '') + '</div>';
    var hostile = Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'SU' && c.id !== 'USA' && s.rel[c.id] && (s.rel[c.id].SU.trust < -25 || (s.pairs[CW.Diplomacy.pk('SU', c.id)] || 0) > 30); }).sort(function (a, b) { return s.rel[a.id].SU.trust - s.rel[b.id].SU.trust; }).slice(0, 6);
    h += '<h3>Savaş kararı nasıl alınır</h3><div class="card small">Haritadan bir ülke seçin → <b>Eylemler</b> → <b>Savaş odası</b>. Orada Genelkurmay\'ın planını ve tahminini, Prezidyum üyelerinin tek tek tutumunu ve gerekçelerini görür, zemin hazırlar ve konuyu oylamaya sunarsınız.' + (hostile.length ? '<div style="margin-top:6px">Gerginliğin yüksek olduğu ülkeler: ' + hostile.map(function (c) { return '<button class="btn sm sec" data-a="warRoom" data-v="' + c.id + '">' + E(U.shortName(s, c.id)) + '</button>'; }).join(' ') + '</div>' : '') + '</div>';
    var act = s.wars.filter(function (w) { return w.active; }), old = s.wars.filter(function (w) { return !w.active; });
    h += '<h3>Süren çatışmalar (' + act.length + ')</h3>' + (act.length ? '<table><tr><th>Savaş</th><th>Sovyet desteği</th><th class="r">Bölge kontrolü</th></tr>' + act.map(function (w) { return '<tr class="click" data-a="open" data-v="war" data-id="' + w.id + '"><td>' + E(w.name) + '<div class="muted small">' + w.months + '. ay</div></td><td class="small">' + (w.suSide ? E(CW.Military.sideName(s, w, w.suSide)) + ': ' + CW.Military.LEVELS[w.suLevel] : '—') + '</td><td class="r">' + E(CW.Military.sideName(s, w, 1)) + ' %' + CW.fmt(CW.Military.position(w) * 100) + '</td></tr>'; }).join('') + '</table>' : '<p class="muted">Yok.</p>');
    if (old.length) h += '<h3>Sona eren savaşlar</h3>' + old.slice(-10).reverse().map(function (w) { return '<div class="small click" data-a="open" data-v="war" data-id="' + w.id + '">' + CW.dateStr(w.end) + ' — ' + E(w.name) + ' (' + ({ A: E(CW.Military.sideName(s, w, 1)) + ' kazandı', B: E(CW.Military.sideName(s, w, -1)) + ' kazandı', ceasefire: 'ateşkes' }[w.result]) + ')</div>'; }).join('');
    var bases = Object.values(s.countries).filter(function (c) { return c.alive && c.bases.indexOf('SU') >= 0; });
    h += '<h3>Yurt dışı üsler</h3><div class="small">' + (bases.map(function (c) { return E(c.name); }).join(', ') || 'Yok') + '</div>';
    if (U.nukeBlock) h += U.nukeBlock(s);
    return { title: 'Savunma ve Genelkurmay', html: h };
  };

  // ================= BİLİM =================
  P.science = function (s) {
    var T = U.tabs('sci', [['fields', 'Araştırma alanları'], ['proj', 'Devlet projeleri'], ['race', 'Uzay ve teknoloji yarışı']]), h = T.html;
    if (T.cur === 'fields') {
      h += '<div class="grid3">' + kpi('Bilim bütçesi', CW.pct(s.econ.policy.science)) + kpi('Araştırma puanı/yıl', CW.fmt(s.sci.rpY || CW.Science.rp(s), 1)) + kpi('Akademi başkanı', E((s.chars[s.inst.science.head] || {}).name || '—')) + '</div><p class="muted small">Öncelikler araştırma puanlarını alanlara dağıtır. ABD seviyesinin çok gerisinde kalan alanlar teknolojik eskime nedeniyle verimliliği düşürür; ABD seviyesi istihbarat tahminidir.</p>';
      h += '<div class="card small">Kaydırıcılar <b>göreli ağırlıktır</b>: yıllık araştırma puanı alanlara ağırlıkları oranında bölünür. Hepsini 5 yapmak, hepsini 1 yapmakla aynıdır; bir alanı öne çıkarmak için diğerlerini düşürün. Seviye yükseldikçe sonraki seviye pahalılaşır. Toplam puanı artırmak için Ekonomi → Bütçe\'de bilim payını yükseltin.</div>';
      // V0.9 (§13.4): keşif ile ekonomide kullanım ayrı — yaygınlaşma çubuğu
      var difBar = function (s, f) { var lv = s.sci.lvl[f], u = CW.Economy.useLvl(s, f), st = D.fields[f].start, span = Math.max(0.5, lv - st), w = CW.clamp((u - st) / span, 0, 1) * 100; return '<div class="small row"><span>Ekonomide kullanılan düzey ' + CW.fmt(u, 2) + '</span><span class="plbar" title="araştırma düzeyine göre yaygınlaşma"><i style="width:' + w.toFixed(0) + '%"></i></span><span class="muted">yaygınlaşma hızı yılda %' + CW.fmt((s.econ.difRate || 0) * 100) + ' (yatırım, eğitim, bilgisayar altyapısı, teknoloji ithalatı)</span></div>'; };
      var push = CW.Science.usPush(s); // V0.10: ilklerin ABD'de yarattığı hızlanma
      Object.keys(D.fields).forEach(function (f) {
        var lv = s.sci.lvl[f], us = s.sci.us[f], q = s.intel.q || 0.3;
        var usEst = us * (1 + ((CW.hashStr(f + s.t) % 100) / 100 - 0.5) * (1 - q) * 0.4);
        var rp = s.sci.rpY || CW.Science.rp(s), tot = CW.sum(Object.keys(s.sci.prio), function (k) { return s.sci.prio[k]; }) || 1, sh = s.sci.prio[f] / tot, pts = rp * sh, gain = pts / CW.Science.cost(s, f);
        h += '<div class="card"><div class="row"><b>' + D.fields[f].name + '</b><span class="sp"></span>Seviye <b>' + CW.fmt(lv, 2) + '</b> <span class="muted small">(ABD tahmini ~' + CW.fmt(usEst, 1) + ')</span></div><div class="muted small">' + D.fields[f].desc + '</div>' + difBar(s, f) + '<label class="f">Öncelik: <b>' + s.sci.prio[f] + '</b> → araştırmanın <b>%' + CW.ek(CW.fmt(sh * 100), 'si') + '</b> · yılda ~' + CW.fmt(pts, 1) + ' puan · <b>yılda +' + CW.fmt(gain, 2) + ' seviye</b></label><input type="range" data-c="prio" data-k="' + f + '" min="0" max="5" step="0.1" value="' + s.sci.prio[f] + '"><div class="hint">Etkisi: ' + (SCI_FX[f] || '') + (us - lv > 0.5 ? ' <span class="neg">ABD\'nin gerisinde: teknolojik eskime verimliliği düşürüyor.</span>' : '') + '</div>' + (f === 'space' && push.txt ? '<div class="hint"><b>ABD\'nin karşılığı:</b> ' + (push.firsts.length ? 'Kazandığınız ' + push.firsts.length + ' "ilk" (' + E(push.firsts.map(function (k) { return D.raceNames[k]; }).join(', ')) + ')' : 'Sovyet uzay başarıları') + ' ABD\'nin uzay araştırmasını ' + push.txt + ' hızlandırıyor. Bu etki zamanla azalır, yeni her ilk onu yeniden artırır.</div>' : '') + '</div>';
      });
    }
    if (T.cur === 'proj') {
      h += '<div class="card small"><label><input type="checkbox" data-c="sciAuto"' + (s.flags.sciAuto ? ' checked' : '') + '> <b>Bilimler Akademisi\'ne yetki ver</b>: kurum, en fazla 3 proje olacak şekilde uygun projeleri (önce uzay ve teknoloji yarışı) kendisi başlatır; maliyet bütçeden çıkar.</label></div>';
      D.projects.forEach(function (p) {
        if (p.id === 'ogas' && CW.Grand && s.sci.done.indexOf('ogas') < 0) return; // V0.12.1: Büyük ulusal işler bölümünde
        var act = s.sci.active.filter(function (x) { return x.id === p.id; })[0], done = s.sci.done.indexOf(p.id) >= 0, why = CW.Science.canStart(s, p.id);
        h += '<div class="card ' + (done ? 'good' : '') + '"><div class="row"><b>' + p.name + '</b><span class="sp"></span>' + (done ? '<span class="pill">tamamlandı</span>' : act ? '<span class="pill red">%' + CW.fmt(act.prog * 100) + '</span>' + (CW.Supply.lateTxt(act) ? ' <b class="neg small">' + E(CW.Supply.lateTxt(act)) + '</b>' : '') : '') + '</div><div class="small">' + p.eff + (p.race && !done && s.sci.race[p.race].us === null ? ' <span class="muted">İlk siz olursanız itibar kazanırsınız, ama ABD de uzay araştırmasını hızlandırır (yılda ~+' + CW.fmt(CW.TUNE.sci.usFirst, 2) + ' seviye; yıllar içinde azalır).</span>' : '') + '</div><div class="muted small">Maliyet ' + p.cost + ' mlr ₽ / ' + p.months + ' ay · sanayi hazırlığı ' + p.ind + ' · gereksinim: ' + Object.keys(p.req).map(function (f) { return D.fields[f].name + ' ' + p.req[f]; }).join(', ') + (p.after ? ' · önce: ' + p.after.map(function (x) { return CW.Science.def(x).name; }).join(', ') : '') + '</div>' + (act ? bar(act.prog * 100, 100) + btn('Durdur', 'projCancel', { v: p.id }, null, 'sm sec') : done ? '' : btn('Başlat', 'projStart', { v: p.id }, why, 'sm')) + '</div>';
      });
    }
    if (T.cur === 'race') {
      h += '<table><tr><th>Kilometre taşı</th><th>SSCB</th><th>ABD</th></tr>' + Object.keys(D.raceNames).map(function (k) { var R = s.sci.race[k]; return '<tr><td>' + D.raceNames[k] + '</td><td>' + (R.su !== null ? CW.dateStr(R.su) + (R.us === null || R.su <= R.us ? ' <b class="neg">★ ilk</b>' : '') : '—') + '</td><td>' + (R.us !== null ? CW.dateStr(R.us) + (R.su === null || R.us < R.su ? ' <b>★ ilk</b>' : '') : '—') + '</td></tr>'; }).join('') + '</table><p class="muted small">İlk olmak prestij, bağlantısız ülkelerde güven ve ABD\'de siyasi şok yaratır; ABD karşı hamle olarak uzay bütçesini artırır.' + (CW.Science.usPush(s).txt ? ' Şu anki hızlanma: <b>' + CW.Science.usPush(s).txt + '</b>.' : '') + '</p>';
    }
    return { title: 'Bilim ve Teknoloji', html: h };
  };
  var SCI_FX = {
    space: 'roketler, uydular, insanlı uçuş; kıtalararası füze ve uzay projelerinin ön koşulu; prestij ve çekicilik.',
    computing: 'merkezî planlamanın yükünü azaltır (üretimi yükseltir), otomasyon ve istihbarat; OGAS projesinin ön koşulu.',
    energy: 'enerji sektörü verimliliği seviye başına ~%7; enerji açığını ve sanayi kısıntısını önler, ihracat dövizi; nükleer santral projeleri.',
    medicine: 'sağlık hizmetleri verimliliği (~%7/seviye, yaşam standardına katkı), nüfus artışı, liderlerin sağlığı.',
    agri: 'tarım verimi seviye başına ~%7; gıda açığını ve tahıl ithalatını azaltır, memnuniyete doğrudan yansır.',
    industry: 'ağır sanayi, tüketim malları ve konut verimliliği ~%7/seviye; kıtlığı azaltır.',
    transport: 'ulaşım ve altyapı verimliliği ~%7/seviye; Sibirya kalkınması.',
    defense: 'savunma üretimi ~%7/seviye, savaşlarda güç ~%5/seviye; caydırıcılık projeleri.'
  };
  H.sciAuto = function (el) { U.s.flags.sciAuto = el.checked; U.res(CW.ok(el.checked ? 'Akademi projeleri kendisi başlatacak' : 'Projeleri siz başlatacaksınız')); };
  H.prio = function (el) { U.res(CW.Science.setPrio(U.s, el.dataset.k, +el.value)); };
  H.projStart = function (el) { U.res(CW.Science.start(U.s, el.dataset.v)); };
  H.projCancel = function (el) { U.res(CW.Science.cancel(U.s, el.dataset.v)); };

  // ================= İSTİHBARAT =================
  P.intel = function (s) {
    var q = s.intel.q || 0.3, h = '<div class="grid3">' + kpi('Kapasite', CW.fmt(s.intel.cap || 0, 2)) + kpi('Rapor kalitesi', CW.Intel.reliability(q)) + kpi('Kurum', E(s.inst.security.name)) + '</div><p class="muted small">Kapasite; istihbarat bütçesi, kurum başkanının yeteneği, bilgisayar teknolojisi ve ajan ağlarından oluşur. Kalite asla %85\'i aşamaz: tahminler her zaman belirsizlik içerir.</p>';
    h += U.kgbPolicyBlock(s);
    h += '<h3>ABD</h3>' + U.usBlock(s) + (U.westLine ? U.westLine(s) : '');
    h += '<h3>Öncelikli hedefler (' + s.intel.watch.length + '/7)</h3>' + s.intel.watch.map(function (id) { var e = s.intel.est[id], c = s.countries[id]; if (!c) return ''; return '<div class="card small click" data-a="open" data-v="country" data-id="' + id + '"><b>' + E(c.name) + '</b> ' + (e && e.vals.stab ? '— istikrar ~' + CW.fmt(e.vals.stab.v * 100) + ', darbe riski ~%' + CW.fmt(CW.clamp(e.vals.coup.v, 0, 1) * 100) + (e.vals.usOps.v ? ', <b class="neg">ABD operasyonu tespit edildi</b>' : '') + ' (' + (s.t - e.t) + ' ay önce)' : '— veri bekleniyor') + '</div>'; }).join('');
    var risk = Object.keys(s.intel.est).filter(function (id) { var e = s.intel.est[id]; return id !== 'USA' && e.vals && e.vals.coup && e.vals.coup.v > 0.35; });
    if (risk.length) h += '<h3>İstikrarsızlık uyarıları</h3>' + risk.map(function (id) { return '<div class="small">' + E(CW.cname(s, id)) + ': darbe/devrim riski yüksek (tahmini)</div>'; }).join('');
    return { title: 'İstihbarat', html: h };
  };
  // V0.9: KGB politikası — bütçe tavanı, risk, izinler, bölgesel öncelik ve odak, otomasyon; aylık rapor
  U.kgbPolicyBlock = function (s) {
    var G = CW.KGB; if (!G) return ''; G.init(s); var pol = s.kgb.pol, sm = G.summary(s), sel = function (name, v, opts) { return '<select data-c="kgbPol" data-kgbpol="' + name + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + E(o[1]) + '</option>'; }).join('') + '</select>'; };
    var h = '<h3>KGB politikası</h3><div class="grid3">' + kpi('Son ay toplam harcama', CW.fmt(sm.spent, 1) + ' mn $') + kpi('Üç aylık ortalama', sm.avg3 === null ? 'Yeterli kayıt yok' : CW.fmt(sm.avg3, 1) + ' mn $/ay') + kpi('Programlar', sm.progs) + kpi('İstasyonlar', 'güçlü ' + sm.stations[3] + ' · orta ' + sm.stations[2] + ' · küçük ' + sm.stations[1]) + '</div>';
    h += '<div class="small">Yeni otomatik programlar için aylık tavan: <input type="number" min="0" max="500" step="5" value="' + pol.budget + '" data-c="kgbPol" data-kgbpol="budget" style="width:70px"> mn $ · Kabul edilen risk: ' + sel('risk', pol.risk, [[0, 'düşük'], [1, 'orta'], [2, 'yüksek']]) + ' · Otomasyon: ' + sel('auto', pol.auto ? 1 : 0, [[1, 'açık'], [0, 'kapalı']]) + '</div>';
    h += '<div class="small">İzin verilen faaliyetler: ' + [['collect', 'bilgi toplama'], ['influence', 'etki operasyonları'], ['indep', 'bağımsızlık hareketleri'], ['protect', 'dost yönetimlerin korunması']].map(function (a) { return '<label><input type="checkbox" data-c="kgbAllow" data-kgballow="' + a[0] + '"' + (pol.allow[a[0]] ? ' checked' : '') + '> ' + E(a[1]) + '</label>'; }).join(' ') + '</div>';
    h += '<table class="small"><tr><th>Bölge</th><th>Öncelik</th><th>Odak</th></tr>' + Object.keys(G.REG).map(function (r) { var R = pol.reg[r]; return '<tr><td>' + E(G.REG[r]) + '</td><td>' + sel('pri:' + r, R.pri, [[0, 'yok'], [1, 'düşük'], [2, 'orta'], [3, 'yüksek']]) + '</td><td>' + sel('foc:' + r, R.foc, Object.keys(G.FOCUS).map(function (k) { return [k, G.FOCUS[k]]; })) + '</td></tr>'; }).join('') + '</table>';
    h += '<div class="muted small">KGB rutin işleri (bilgi toplama, izleme, istasyon bakımı ve izin verilen düşük riskli programlar) bu çerçevede kendisi planlar; yeni programları bu tavan ve yetki içinde başlatır. Mevcut ve elle onaylanmış programların ödemeleri ile istasyon bakımı toplam harcamaya dahildir; tavanı düşürmek bunları durdurmaz. Darbe, kompromat, gerilla eğitimi ve seçim müdahalesi her zaman sizin onayınızı ister. İstasyon ve programlar ülke dosyasının İstihbarat bölümündedir.</div>';
    // V0.9 (§20): istasyon ağı ve programlar, bölge bölge
    var byR = {}; Object.keys(s.kgb.st || {}).forEach(function (id) { var st = s.kgb.st[id], c = s.countries[id]; if (!c || !c.alive || !st.lvl) return; var r = G.region(s, id); (byR[r] = byR[r] || []).push(id); });
    var LV = ['', 'küçük', 'orta', 'güçlü'];
    h += '<h3>İstasyon ağı ve programlar</h3><table class="small"><tr><th>Bölge</th><th>İstasyonlar</th><th>Yürüyen programlar</th></tr>' + Object.keys(G.REG).map(function (r) {
      var L = (byR[r] || []).sort(function (a, b) { return s.kgb.st[b].lvl - s.kgb.st[a].lvl; }), pr = [];
      L.forEach(function (id) { var P = s.kgb.prog[id]; if (P) Object.keys(P).forEach(function (k) { pr.push(E(CW.cname(s, id)) + ': ' + E(G.PROGS[k] ? G.PROGS[k].n.toLocaleLowerCase('tr') : k) + ' (' + P[k].lvl + (P[k].auto ? ', otomatik' : '') + ')'); }); });
      var st = [0, 0, 0, 0]; L.forEach(function (id) { st[s.kgb.st[id].lvl]++; });
      return '<tr><td>' + E(G.REG[r]) + '</td><td>' + (L.length ? [3, 2, 1].filter(function (l) { return st[l]; }).map(function (l) { return st[l] + ' ' + LV[l]; }).join(', ') + '<div class="muted">' + L.filter(function (id) { return s.kgb.st[id].lvl >= 2; }).slice(0, 6).map(function (id) { return E(CW.cname(s, id)); }).join(', ') + '</div>' : '<span class="muted">yok</span>') + '</td><td>' + (pr.length ? pr.slice(0, 6).join('<br>') + (pr.length > 6 ? '<br><span class="muted">+' + (pr.length - 6) + ' program</span>' : '') : '<span class="muted">yok</span>') + '</td></tr>';
    }).join('') + '</table><div class="muted small">İstasyon kurmak ve program açmak için ülke dosyasının İstihbarat bölümünü kullanın. KGB her üç ayda bir özet rapor gönderir.</div>';
    if (sm.log.length) h += '<h3>KGB aylık raporu</h3>' + sm.log.map(function (l) { return '<div class="small"><span class="muted">' + E(CW.dateStr(l.t)) + '</span> ' + E(l.txt) + '</div>'; }).join('');
    return h;
  };
  H.kgbPol = function (el) {
    var s = U.s, pol = s.kgb && s.kgb.pol; if (!pol) return; var k = el.dataset.kgbpol, v = el.value;
    if (k === 'budget') pol.budget = CW.clamp(+v || 0, 0, 500); else if (k === 'risk') pol.risk = +v; else if (k === 'auto') pol.auto = v === '1'; else { var p = k.split(':'); if (p[0] === 'pri') pol.reg[p[1]].pri = +v; else pol.reg[p[1]].foc = v; }
    U.toast('KGB politikası güncellendi', 'good');
  };
  // V0.9: Dışişleri Bakanlığı yetki çerçevesi ve aylık raporu
  U.faBlock = function (s) {
    if (!CW.Orgs) return ''; var f = CW.Orgs.fa(s), r = f.rival || {};
    var h = '<h3>Dışişleri Bakanlığı: yetki çerçevesi</h3><div class="small"><label><input type="checkbox" data-c="faRenew"' + (f.pol.renew ? ' checked' : '') + '> Süresi dolan ticaret, kültür ve bilim anlaşmalarını yenile (karşı taraf kabul ederse)</label><div class="muted">Öteki anlaşmalar üç ayda bir tek raporda size gelir: karar gerektiren yoksa rapor açılmaz. Askerî ve siyasi yükümlülük içerenler ayrı dosyadadır. Sovyet para ya da silah yardımı içeren anlaşma sorulmadan yardımıyla uzamaz.</div><br>Washington tekliflerine rutin yanıt: <b>' + ({ ask: 'bana sor', auto: (r.all ? 'kalıcı kuralla karşılanır (' : 'bakanlık karşılar (') + 'yılda en çok ' + CW.fmt(r.cap || 0) + ' mn $; bu yıl ' + CW.fmt(r.spent || 0) + ')', none: 'yanıt verme' }[r.mode] || 'bana sor') + '</b> ' + U.btn('Bana sor', 'faRival', { v: 'ask' }, null, 'sm sec') + '</div>';
    if (f.log && f.log.length) h += '<details><summary class="small">Bakanlığın son rutin işlemleri</summary>' + f.log.slice(0, 8).map(function (l) { return '<div class="small"><span class="muted">' + E(CW.dateStr(l.t)) + '</span> ' + E(l.txt) + '</div>'; }).join('') + '</details>';
    return h;
  };
  H.faRenew = function (el) { CW.Orgs.fa(U.s).pol.renew = !!el.checked; U.toast('Dışişleri yetkisi güncellendi', 'good'); };
  H.faRival = function (el) { var r = CW.Influence.fa(U.s).rival; r.mode = el.dataset.v; delete r.all; U.toast('Washington teklifleri yeniden size soruluyor', 'good'); U.render && U.render(); };
  H.kgbAllow = function (el) { var pol = U.s.kgb && U.s.kgb.pol; if (!pol) return; pol.allow[el.dataset.kgballow] = !!el.checked; U.toast('KGB izinleri güncellendi', 'good'); };

  // ================= KÜLTÜR =================
  P.culture = function (s) {
    var c = s.culture, h = '<div class="grid3">' + kpi('Sovyet modelinin çekiciliği', CW.fmt(c.soft)) + kpi('İnandırıcılık', CW.pct(c.cred, 0)) + kpi('Bilimsel/kültürel prestij', CW.fmt(c.prestige, 1)) + kpi('ABD modelinin çekiciliği', CW.fmt(CW.World.usSoft(s))) + kpi('Yaşam standardı', CW.fmt(s.econ.ls, 2)) + kpi('Halkın beklentisi', CW.fmt(s.econ.expect, 2)) + '</div>';
    h += '<div class="card small">Propaganda gerçek koşulların yerini tutmaz: ekonomik performans ve yaşam standardı iddiaların gerisinde kalırsa inandırıcılık düşer. Çekicilik diğer ülkelerde sol hareketleri ve Moskova\'ya güveni artırır, ancak kimse otomatik olarak komünist olmaz.</div>';
    h += '<label class="f">Propaganda yoğunluğu</label><select data-c="cul" data-k="prop">' + ['Asgari', 'Ölçülü', 'Yoğun', 'Topyekûn'].map(function (t, i) { return '<option value="' + i + '"' + (c.prop === i ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>';
    h += '<label class="f">Spor yatırımı (olimpiyat başarısı)</label><select data-c="cul" data-k="sports">' + ['Yok', 'Standart', 'Yüksek', 'Devlet önceliği'].map(function (t, i) { return '<option value="' + i + '"' + (c.sports === i ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>';
    h += '<div style="margin-top:8px">' + [['film', 'Sovyet filmlerinin yurt dışı dağıtımı'], ['exchange', 'Uluslararası öğrenci değişim programları'], ['fairs', 'Bilim fuarları ve sergiler'], ['filmEmbargoWest', 'Batı filmlerine gösterim yasağı']].map(function (x) { return '<label class="small" style="display:block"><input type="checkbox" data-c="culChk" data-k="' + x[0] + '"' + (c[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</div>';
    h += '<h3>Devlet açıklamaları ve etkinlikler</h3>' + Object.keys(CW.Culture.STATEMENTS).map(function (k) { var S = CW.Culture.STATEMENTS[k]; var last = (s.flags.stmtLast || {})[k], tired = last !== undefined && s.t - last < 6; return btn(S.name + (tired ? ' (yakın zamanda yapıldı: etkisi az)' : ''), 'stmt', { v: k }, null, 'sm sec'); }).join('');
    if (c.olympic.length) h += '<h3>Olimpiyatlar</h3>' + c.olympic.map(function (o) { return '<div class="small">' + o.yr + ' ' + E(o.host) + ': ' + (o.rank ? 'SSCB madalya sıralamasında ' + o.rank + '.' : 'katılım yok') + '</div>'; }).join('');
    if (U.infoBlock) h += U.infoBlock(s);
    return { title: 'Kültür ve Propaganda', html: h };
  };
  H.cul = function (el) { U.res(CW.Culture.set(U.s, el.dataset.k, +el.value)); };
  H.culChk = function (el) { U.res(CW.Culture.set(U.s, el.dataset.k, el.checked)); };
  H.stmt = function (el) { U.res(CW.Culture.statement(U.s, el.dataset.v)); };
})();
