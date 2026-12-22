// V0.10 Aşama 5: ilişki boyutları ve kurum raporları (CW.Reports). Yalnızca okur: durumu, RNG'yi ve kimlik sayacını değiştirmez.
//  - Boyutlar (dims): ticaret, askerî bağ, bilim, kültür, rekabet. Mevcut anlaşma, bağımlılık ve tehdit verisinden türetilir.
//  - Kurum raporları (view): KGB (istasyon ve sis), Dışişleri (güven ve hafıza), Dış Ticaret (ticaret ve borç). Her kurum yalnızca
//    kendi kaynağına bakar; bakanı zayıfsa değerlendirmesi kayabilir (Ministers.misjudge / noise). Olay ya da sayı uydurmaz.
(function () {
  'use strict';
  var R = CW.Reports = {};
  var LV = ['yok', 'zayıf', 'orta', 'güçlü'];
  var lv = function (v) { return v >= 60 ? 3 : v >= 30 ? 2 : v >= 8 ? 1 : 0; };
  var clauses = function (s, id) { var n = {}; s.treaties.forEach(function (t) { if (t.status !== 'active' || t.parties.indexOf(id) < 0 || t.parties.indexOf('SU') < 0) return; (t.clauses || []).forEach(function (c) { var a = c.from || id, b = c.to || 'SU'; if ((a === id || b === id || a === 'SU') && (a === 'SU' || b === 'SU')) n[c.type] = (n[c.type] || 0) + 1; }); }); return n; };
  R.dims = function (s, id) {
    var c = s.countries[id], r = s.rel[id]; if (!c || !c.alive || !r || id === 'SU') return null;
    var n = clauses(s, id), S = r.SU, sat = c.suStatus === 'satellite', pact = CW.isMember(s, 'WARSAW', id), base = (c.bases || []).indexOf('SU') >= 0, out = [];
    var add = function (k, name, v, why) { v = CW.clamp(v, 0, 100); out.push({ k: k, name: name, v: Math.round(v), lvl: lv(v), txt: LV[lv(v)], why: why.filter(Boolean).join(', ') || 'kayda değer bir bağ yok' }); };
    add('trade', 'Ticaret ortağı', S.econ * 0.7 + (n.trade || 0) * 12 + (n.clearing || 0) * 6 + Math.min(20, (c.dep || 0) * 0.5) + (CW.isMember(s, 'COMECON', id) ? 12 : 0), [n.trade ? 'ticaret anlaşması' : '', n.clearing ? 'takas düzeni' : '', n.credit ? 'kredi' : '', CW.isMember(s, 'COMECON', id) ? 'COMECON üyeliği' : '', (c.dep || 0) >= 10 ? 'Sovyet desteğine bağımlılık' : '', S.econ >= 25 ? 'yerleşik ticaret' : '']);
    add('mil', 'Askerî bağ', S.mil * 0.5 + (pact ? 35 : 0) + (base ? 20 : 0) + (n.security_guarantee ? 20 : 0) + (n.mil_aid ? 15 : 0) + (n.nonaggression ? 6 : 0), [pact ? 'Varşova Paktı' : '', base ? 'Sovyet üssü' : '', n.security_guarantee ? 'güvenlik garantisi' : '', n.mil_aid ? 'silah yardımı' : '', n.nonaggression ? 'saldırmazlık anlaşması' : '']);
    add('sci', 'Bilimsel iş birliği', (n.tech || 0) * 30 + (n.space || 0) * 20 + Math.min(30, Math.max(0, (c.techGift || 1) - 1) * 60) + (sat ? 12 : 0), [n.tech ? 'teknoloji anlaşması' : '', (c.techGift || 1) > 1.02 ? 'aktarılmış Sovyet teknolojisi' : '', sat ? 'blok içi araştırma ağı' : '']);
    add('cult', 'Kültürel bağ', (n.cultural || 0) * 30 + Math.max(0, (s.culture.soft - 40) * 0.5) + (c.gov === 'communist' ? 18 : 0), [n.cultural ? 'kültür anlaşması' : '', c.gov === 'communist' ? 'ortak ideoloji' : '', s.culture.soft > 50 ? 'Sovyet kültürünün çekiciliği' : '']);
    var foes = Object.keys(s.pairs || {}).filter(function (k) { var p = k.split('|'), o = p[0] === id ? p[1] : p[1] === id ? p[0] : null; return o && s.pairs[k] >= 40 && (o === 'SU' || (s.countries[o] && s.countries[o].alive && ['satellite', 'ally', 'dependent'].indexOf(s.countries[o].suStatus) >= 0)); }).map(function (k) { var p = k.split('|'); return CW.cname(s, p[0] === id ? p[1] : p[0]); });
    add('rival', 'Rekabet', S.threat * 0.7 + foes.length * 15 + (CW.isMember(s, 'NATO', id) ? 25 : 0), [S.threat >= 30 ? 'bizi tehdit olarak görüyor' : '', CW.isMember(s, 'NATO', id) ? 'NATO üyesi' : '', foes.length ? 'ortaklarımızla düşmanlık: ' + foes.slice(0, 3).join(', ') : '']);
    return out;
  };
  // Çıkar örtüşmesi: ülkenin bilinen hedefleri ile sunduğumuz ya da sunabileceğimiz şeyler
  var MEET = { industry: ['trade', 'sci', 'ticaret, kredi ve teknoloji'], security: ['mil', 'mil', 'silah yardımı ya da güvence'], regime: ['mil', 'trade', 'iç işlerine karışmadan destek'], nonal: ['trade', 'cult', 'bağlayıcı olmayan ticaret ve kültür anlaşmaları'], autonomy: ['trade', 'trade', 'eşit statü; denetim ve üs istememek'], lead: ['cult', 'sci', 'saygın ortaklık ve teknoloji'], territory: ['mil', 'mil', 'iddiasında siyasi destek'] };
  R.overlap = function (s, id) {
    var D = R.dims(s, id); if (!D || !CW.Goals) return []; var by = {}; D.forEach(function (d) { by[d.k] = d.lvl; });
    return CW.Goals.view(s, id).list.map(function (g) { var m = MEET[g.k], l = Math.max(by[m[0]], by[m[1]]); return { goal: g.name, met: l >= 2, txt: l >= 2 ? 'şimdiki bağlarımız bu hedefe hizmet ediyor' : 'karşılanabilir: ' + m[2] }; });
  };

  // ---------- Kurum raporları ----------
  var CONF = function (q) { return q >= 0.7 ? 'yüksek' : q >= 0.45 ? 'orta' : 'düşük'; };
  // Kurumun kendi puanı (−100…100): bakan yanılırsa üç ay boyunca aynı yönde kayar
  var judge = function (s, inst, id, v) {
    var Mi = CW.Ministers, key = id + '|' + Math.floor(s.t / 3), q = Mi ? Mi.q(s, inst) : 0.6, x = Mi ? v + Mi.noise(s, inst, id) * 14 : v;
    if (Mi && Mi.misjudge(s, inst, key)) x += (CW.hashStr('yön|' + inst + '|' + key) % 2 ? 1 : -1) * 32;
    return { v: x, conf: CONF(q), lean: x >= 25 ? 1 : x <= -15 ? -1 : 0 };
  };
  R.view = function (s, id) {
    var c = s.countries[id], r = s.rel[id]; if (!c || !c.alive || !r || id === 'SU' || id === 'USA') return null;
    var n = clauses(s, id), out = [], put = function (inst, name, src, J, txt) { var h = CW.Ministers && CW.Ministers.head(s, inst); out.push({ inst: inst, name: name, src: src, lean: J.lean, conf: J.conf, txt: txt, head: h ? h.name : '' }); };
    // KGB: yalnızca istasyonun bildiği
    var st = CW.Know.num(s, id, 'stab');
    if (st.hidden) out.push({ inst: 'security', name: 'KGB', src: 'istasyon', lean: null, conf: 'yok', txt: st.why + '.', head: '' });
    else { var cr = CW.Know.coupRisk(s, id), risk = cr.hidden ? 0 : cr.v; put('security', 'KGB', 'istasyon raporu, ' + (st.age ? st.age + ' ay önce' : 'bu ay'), { lean: st.v >= 0.5 && risk < 0.15 ? 1 : st.v < 0.35 || risk > 0.35 ? -1 : 0, conf: CW.Know.CONFTXT(st.conf) }, 'İstikrar tahmini ' + Math.round(st.lo * 100) + '–' + Math.round(st.hi * 100) + '/100. ' + (st.v >= 0.5 ? 'Yönetim yerinde kalır; uzun vadeli anlaşma yapılabilir.' : st.v < 0.35 ? 'Yönetim sallantıda; verdiğimiz söz bir sonraki hükümeti bağlamayabilir.' : 'Yönetim ayakta ama kırılgan.')); }
    // Dışişleri: güven ve hafıza
    var bad = CW.Memory.top(s, id, 'SU', 6).filter(function (m) { return m.w < -1; })[0], good = CW.Memory.top(s, id, 'SU', 6).filter(function (m) { return m.w > 1; })[0], F = judge(s, 'foreign', id, r.SU.trust);
    put('foreign', 'Dışişleri', 'diplomatik temas ve hafıza', F, (F.lean > 0 ? 'Kapıları açık; yeni bir anlaşma için uygun zemin görüyoruz.' : F.lean < 0 ? 'Soğuk; önce güven verecek bir adım gerekir.' : 'Mesafeli; somut karşılık olmadan ilerlemez.') + (bad && F.lean <= 0 ? ' Unutmadıkları: ' + bad.m.text + '.' : good && F.lean > 0 ? ' Hatırladıkları: ' + good.m.text + '.' : ''));
    // Dış Ticaret: ticaret ve borç
    var debt = (n.credit || 0) * 8, size = Math.min(35, Math.sqrt(Math.max(0, c.gdp)) * 2.2), base = r.SU.econ * 0.6 + size - 25 - debt - (c.flags.embargo_SU ? 40 : 0) + (c.g || 0) * 150, E = judge(s, 'economy', id, base);
    put('economy', 'Dış Ticaret', 'ticaret ve borç kayıtları', E, (E.lean > 0 ? 'Pazarı değerli; ticareti genişletmek kazandırır.' : E.lean < 0 ? 'Getirisi düşük; verdiğimiz para geri dönmeyebilir.' : 'Ticaret kendini ancak karşılar.') + (n.credit ? ' Açık ' + n.credit + ' kredimiz var.' : '') + (c.flags.embargo_SU ? ' Ambargomuz sürüyor.' : ''));
    var L = out.filter(function (x) { return x.lean !== null; }).map(function (x) { return x.lean; }), split = L.indexOf(1) >= 0 && L.indexOf(-1) >= 0;
    return { list: out, split: split, note: split ? 'Kurumlar ayrı düşüyor: ' + out.filter(function (x) { return x.lean === 1; }).map(function (x) { return x.name; }).join(', ') + ' yakınlaşmadan yana, ' + out.filter(function (x) { return x.lean === -1; }).map(function (x) { return x.name; }).join(', ') + ' temkinli.' : '' };
  };
})();
