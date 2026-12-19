// Lider masası: gizli değerlendirme puanları yerine iletilen yanıt ve Know raporları.
(function () {
  'use strict';
  var U = CW.UI, G = CW.Statesmanship, E = CW.esc, H = U.H, btn = U.btn;
  U.leaderDesk = function (s) {
    var id = U.geoCountry || 'EGY', c = s.countries[id], g = s.geo, opts = Object.values(s.countries).filter(function (x) { return x.alive && x.id !== 'SU' && (x.id === 'USA' || CW.Polity.real(x)); });
    if (!opts.length) return '<p class="muted">Görüşülebilecek etkin devlet lideri yok.</p>';
    if (!c || !c.alive || !opts.some(function (x) { return x.id === id; })) { id = opts[0].id; c = s.countries[id]; U.geoCountry = id; }
    var profile = G.profile(s, c);
    var h = (profile ? '<div class="small"><b>Bilinen siyasi öncelik:</b> ' + E(profile.priority) + '<br><b>Hassasiyet:</b> ' + E(profile.redLine) + '<br><span class="muted">Tarihsel kamu politikası özeti; güncel devlet çıkarları ve koşullar belirleyicidir.</span></div>' : '') + '<p class="muted small">Kişilik değerleri tarihsel hüküm değil, oyun kalibrasyonudur. KGB değerlendirmeleri tahmindir; imza anında kaynaklar ve muhatabın kararı yeniden doğrulanır.</p>';
    h += '<div class="card"><label>Görüşülecek lider</label><select data-c="geoCountry">' + opts.map(function (x) { return '<option value="' + x.id + '"' + (x.id === id ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select><p>' + E(id === 'USA' ? s.us.presName : c.leader) + '</p>';
    h += '<select id="geoMode"><option value="bilateral">İkili görüşme</option><option value="summit">Zirve oturumu</option><option value="secret">Gizli diplomatik kanal</option><option value="crisis">Kriz diplomasisi</option></select>' + btn('Görüşmeyi aç', 'geoOpen', { v: id }) + '</div>';
    h += '<details><summary>KGB lider değerlendirmesi</summary><div class="card small">';
    Object.keys(G.TRAITS).forEach(function (k) { var r = CW.Know.num(s, id, 'gp_' + k); h += '<p>' + E(G.TRAITS[k]) + ': ' + (r.hidden ? E(r.why) : CW.fmt(r.lo * 100) + '–' + CW.fmt(r.hi * 100) + '/100 · güven ' + CW.Know.CONFTXT(r.conf) + ' · ' + r.age + ' ay önce') + '</p>'; });
    var loss = CW.Know.num(s, id, 'aidLoss'); h += '<p>Yardımın hedefe ulaşmama tahmini: ' + (loss.hidden ? E(loss.why) : '%' + CW.fmt(loss.lo * 100) + '–' + CW.fmt(loss.hi * 100) + ' · güven ' + CW.Know.CONFTXT(loss.conf) + ' · ' + loss.age + ' ay önce') + '</p></div></details>';
    (g ? g.talks : []).filter(function (t) { return t.country === id && t.status === 'open'; }).forEach(function (t) {
      h += '<div class="card" data-talk="' + t.id + '"><b>Açık lider kanalı</b> · ' + Math.max(0, t.deadline - s.t) + ' ay kaldı · tur ' + t.round;
      if (t.mode === 'crisis' && s.crisis && t.crisis === s.crisis.id) h += '<label class="f">Mevcut kriz için somut uzlaşma</label><select id="geoDeal">' + Object.keys(CW.Military.DEALS).map(function (k) { return '<option value="' + k + '">' + E(CW.Military.DEALS[k].name) + '</option>'; }).join('') + '</select>' + btn('Kriz paketini müzakere et', 'geoResolve', { v: t.id }) + '<p class="small muted">Sonuç mevcut kriz pazarlığına bağlıdır; kabul edilen tavizler hemen uygulanır.</p>';
      h += '<label class="f">Teklif paketi</label><select id="geoPackage"><option value="trade">Karşılıklı ticaret</option><option value="support">Yardım karşılığında BM desteği</option><option value="base">Yardım karşılığında üs</option><option value="port">Yardım karşılığında sınırlı liman</option><option value="neutrality">Yardım karşılığında tarafsızlık</option><option value="guarantee">Güvenlik garantisi ve saldırmazlık</option><option value="armscontrol">ABD ile silah kontrolü</option></select><label class="f">Yıllık yardım (milyon $)</label><input id="geoAmount" type="number" min="1" max="5000" value="200"><label class="f">Süre (ay)</label><select id="geoMonths"><option>12</option><option selected>36</option><option>60</option></select>' + btn('Teklifi ilet', 'geoSubmit', { v: t.id });
      if (t.answer) h += '<p class="pill">İletilen yanıt: ' + ({ accepted: 'Kabul — imza bekliyor', counter: 'Karşı teklif', rejected: 'Ret' }[t.answer.status]) + '</p><ol>' + t.answer.draft.clauses.map(function (x) { return '<li>' + E(CW.Diplomacy.clauseText(s, x)) + '</li>'; }).join('') + '</ol>' + (t.answer.status !== 'rejected' ? btn('Koşulları imzala', 'geoAccept', { v: t.id }) : '');
      h += btn('Özel taslak / karşı teklifi düzenle', 'geoEdit', {v:t.id}, null, 'sec');
      h += btn('Görüşmeyi kapat', 'geoReject', { v: t.id }, null, 'sec') + '</div>';
    });
    var offers = (g ? g.offers : []).filter(function (o) { return o.public; });
    var disputes = Object.keys(s.pairs || {}).filter(function (key) { var ids=key.split('|'); return s.pairs[key]>0 && ids.length===2 && ids.every(function (id) { return CW.Polity.real(s.countries[id]); }); });
    if(disputes.length) h += '<h3>Devletler arası anlaşmazlıklar</h3><select id="geoDispute">' + disputes.map(function(key) { return '<option value="' + E(key) + '">' + key.split('|').map(function(id){return E(CW.cname(s,id));}).join(' / ') + '</option>'; }).join('') + '</select><select id="geoMediation"><option value="mediate">Saldırmazlık için arabuluculuk</option><option value="neutral">Tarafsız kal</option><option value="support_a">İlk tarafı siyasi destekle</option></select>' + btn('Girişimde bulun','geoMediate',{},null,'sec') + '<p class="small muted">Arabuluculuk iki ülkenin ortak anlaşma değerlendirmesine bağlıdır. Taraf tutmak diğer tarafla ilişki maliyeti doğurur. Savaş varsa ateşkes gündemiyle konferans masası kullanılır.</p>';
    h += '<h3>Washington’un açıklanan teklifleri</h3>' + (offers.length ? offers.slice(-8).reverse().map(function (o) { return '<div class="card small">' + E(CW.cname(s, o.country)) + ' · ' + CW.dateStr(o.start) + ' · ' + E({ pending: 'yanıt bekliyor', signed: 'imzalandı', declined: 'reddedildi', expired: 'süresi doldu', unfunded: 'kaynak ayrılamadı' }[o.status]) + '<ul>' + o.draft.clauses.map(function (x) { return '<li>' + E(CW.Diplomacy.clauseText(s, x)) + '</li>'; }).join('') + '</ul></div>'; }).join('') : '<p class="muted">Açıklanmış yeni teklif yok.</p>');
    h += '<h3>Görüşme ve taahhüt arşivi</h3>' + (g ? g.log : []).slice(0, 12).map(function (x) { return '<p class="small">' + CW.dateStr(x.t) + ' · ' + E(x.text) + '</p>'; }).join('');
    return h;
  };
  H.geoEdit = function (el) { var t=U.s.geo.talks.filter(function(x){return x.id===el.dataset.v;})[0]; if(!t)return; U.draft=CW.deep(t.answer ? t.answer.draft : {parties:['SU',t.country],clauses:[],months:36}); U.geoTalk=t.id; U.cb=null; U.dEval=null; U.tab.dip='editor'; U.render(); };
  H.geoMediate = function () { var ids=document.getElementById('geoDispute').value.split('|'); U.res(CW.Diplomacy.mediate(U.s,ids[0],ids[1],document.getElementById('geoMediation').value)); };
  H.geoCountry = function (el) { U.geoCountry = el.value; U.render(); };
  H.geoOpen = function (el) { U.res(G.open(U.s, el.dataset.v, document.getElementById('geoMode').value)); };
  H.geoSubmit = function (el) {
    var t = U.s.geo.talks.filter(function (x) { return x.id === el.dataset.v; })[0], id = t.country, k = document.getElementById('geoPackage').value, clauses;
    if (k === 'trade') clauses = [{ type: 'trade', from: 'SU', to: id, lvl: 2 }];
    else if (k === 'guarantee') clauses = [{ type: 'security_guarantee', from: 'SU', to: id }, { type: 'nonaggression', from: id, to: 'SU' }];
    else if (k === 'armscontrol') clauses = [{ type: 'armscontrol', from: 'SU', to: id }];
    else { clauses = [{ type: 'aid', from: 'SU', to: id, amt: +document.getElementById('geoAmount').value }, { type: k, from: id, to: 'SU', requires: 0 }]; if (k === 'support') clauses[1].topic = 'un'; }
    U.res(G.submit(U.s, t.id, { parties: ['SU', id], clauses: clauses, months: +document.getElementById('geoMonths').value }));
  };
  H.geoAccept = function (el) { U.res(G.accept(U.s, el.dataset.v)); };
  H.geoResolve = function (el) { U.res(G.resolveTalk(U.s, el.dataset.v, document.getElementById('geoDeal').value)); };
  H.geoReject = function (el) { U.res(G.reject(U.s, el.dataset.v)); };
})();
