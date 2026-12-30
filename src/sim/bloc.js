// V0.10 Aşama 4: çok aşamalı blok içi krizler (CW.Bloc).
// Akış: talep (bl_demand) → Moskova'nın cevabı → karşı tarafın tepkisi (geri adım ya da bl_react) → sonuç (kendiliğinden ya da bl_end).
//  - Talep koşuldan doğar: ülkenin hedefi (CW.Goals), halk havası, egemenliği ve öteki başkentlerde olanlar baskıyı biriktirir.
//  - Aynı anda en çok bir büyük blok krizi; sistemik uydu krizi ve süper güç krizi sürerken yenisi başlamaz.
//  - Yayılma: taviz, aynı şeyi isteyenlerde talebi hızlandırır (w); güç kullanımı önce korkutur (f), geriye gizli kırgınlık (r) bırakır.
//  - V0.10.1: uzlaşma saklanır (deal). Kabul ya da koşullu formülle kapanan talep zaman geçti diye dönmez; yalnız Moskova uzlaşmayı
//    bozarsa, yönetim değişirse, güven belirgin düşerse ya da başka bir ülke daha geniş hak alırsa döner. Dönen talep geçmişi metinde anar.
//  - V0.10.3: her tür kendi adaylarını (cands), geçerliliğini (valid), metinlerini ve gerekirse seçeneklerini (opts) verir; uyumsuzluk krizleri
//    blocline.js'dedir. Art arda aynı ülke ya da konu gelmez; daha önce kriz yaşamış ülke ve konu daha yavaş birikir (B.need).
// Rastgelelik kullanmaz. Durum: s.blocs = { cur, press, sp, deal, wide, log, n }. Katsayılar CW.TUNE.bloc.
(function () {
  'use strict';
  var B = CW.Bloc = {}, H = CW.Conseq.h;
  var T = function () { return CW.TUNE.bloc; };
  var st = function (s) { if (!s.blocs || !s.blocs.press) s.blocs = { cur: null, press: {}, sp: {}, deal: {}, wide: {}, log: [], n: 0 }; if (!s.blocs.deal) s.blocs.deal = B.dealsOf(s); if (!s.blocs.wide) s.blocs.wide = {}; return s.blocs; };
  // Eski kayıtta uzlaşmalar yalnız kriz günlüğündedir: her talebin son sonucu oradan okunur (güven ve lider o gün yazılmadığı için bugünkü değer başlangıç sayılır)
  B.dealsOf = function (s) {
    var o = {}, P = s.blocs || {}; (P.log || []).forEach(function (L) { var k = L.k + '|' + L.cid; o[k] = { res: L.res, t: L.end, ld: (s.countries[L.cid] || {}).leader, tr: CW.round(trust(s, L.cid), 1), n: L.res === 'back' ? (o[k] && o[k].n || 0) + 1 : 0 }; });
    Object.keys(P.done || {}).forEach(function (k) { if (!o[k]) o[k] = { res: 'give', t: P.done[k], ld: (s.countries[k.split('|')[1]] || {}).leader, tr: CW.round(trust(s, k.split('|')[1]), 1), n: 0 }; }); return o;
  };
  var gw = function (s, id, k) { return CW.Goals ? CW.Goals.w(s, id, k) : 0.5; };
  var trust = function (s, id) { return s.rel[id] ? s.rel[id].SU.trust : 0; };
  // Uzlaşmadan sonra değişen koşul (yoksa null). Yalnızca okur.
  B.changed = function (s, k, cid) {
    var P = s.blocs, d = P && P.deal && P.deal[k + '|' + cid], c = s.countries[cid]; if (!d || !c) return null;
    var m = s.memory.filter(function (x) { return x.a === cid && x.b === 'SU' && x.t > d.t && x.mag <= -T().breach && /^(intervention|violation|threat|annex|occupation|war)$/.test(x.type); }).pop();
    if (m) return { r: 'moscow', x: m.text || '' };
    if (c.govSince !== undefined && c.govSince > d.t || d.ld && c.leader !== d.ld) return { r: 'gov', x: c.leader || '' };
    var w = P.wide && P.wide[k]; if (d.res === 'cond' && w && w.t > d.t && w.cid !== cid && s.countries[w.cid]) return { r: 'other', x: s.countries[w.cid].name };
    if (trust(s, cid) <= d.tr - T().trustDrop) return { r: 'trust', x: CW.fmt(d.tr) + ' → ' + CW.fmt(trust(s, cid)) };
    var K0 = B.KINDS[k]; return K0 && K0.changed ? K0.changed(s, cid, d) : null; // V0.11.5
  };
  // Uzlaşmayla kapanan talep, koşul değişene kadar kapalıdır
  B.settled = function (s, k, cid) { var P = s.blocs, d = P && P.deal && P.deal[k + '|' + cid]; return !!d && (d.res === 'give' || d.res === 'cond') && !d.open; };
  // Dönen talebin geçmişi: önceki sonuç ve değişen koşul (ilk talepte boş)
  var WHY = {
    moscow: function (x) { return 'Gerekçe olarak uzlaşmadan sonraki adımımızı gösteriyor' + (x ? ': ' + x : '') + '.'; },
    gov: function (x) { return 'O günden bu yana yönetim değişti' + (x ? '; ' + x + ' eski uzlaşmayı kendisi için bağlayıcı görmüyor' : '') + '.'; },
    other: function (x) { return 'Bu arada ' + x + ' daha geniş bir hak aldı; aynısını istiyor.'; },
    trust: function (x) { return 'Moskova\'ya güveni o günden bu yana belirgin düştü (' + x + ').'; },
    size: function (x) { return 'O günden bu yana bize göre daha da büyüdü (' + x + ').'; }
  };
  var RES = { give: 'talep kabul edildi', cond: 'koşullu uzlaşma', back: 'geri adım attılar', swap: 'yönetim değiştirildi', force: 'askerî müdahale', free: 'kendi yoluna bırakıldı', freeze: 'ayrılık donduruldu', left: 'çözülmeden kaldı', drift: 'mesafe koydu', sideA: 'taraf tuttuk', sideB: 'taraf tuttuk', split: 'kopuş' };
  B.ask = function (s, k, cid, prev) {
    var c = s.countries[cid], K = B.KINDS[k]; if (!prev || !K.again) return K.demand(c, s, (s.blocs || {}).cur || {});
    // V0.10.3.1: her dönüşün metni ayrıdır; ikinci ve sonraki dönüşte dosya önceki başvuruların dökümüyle gelir
    var past = (K.own ? (s.blocs || {}).plog || [] : (s.blocs || {}).log || []).filter(function (l) { return l.k === k && l.cid === cid && (K.own || (l.b || null) === (((s.blocs || {}).cur || {}).b || null)); }), core = function (r) { var a = K.again[r]; return Array.isArray(a) ? a[Math.min(a.length, Math.max(1, past.length)) - 1] : a; };
    var tail = past.length > 1 ? ' Aynı konudaki ' + (past.length + 1) + '. dosya: ' + past.map(function (l) { return CW.year(l.end) + ' ' + (RES[l.res] || 'sonuçsuz'); }).join(', ') + '.' : '';
    var at = CW.dateStr(prev.t), y = prev.y ? ' ' + WHY[prev.y.r](prev.y.x) : '';
    if (prev.res === 'cond') return c.name + ', ' + at + ' tarihli koşullu uzlaşmayı yeniden açıyor.' + y + ' ' + core('cond') + tail;
    if (prev.res === 'give') return c.name + ', ' + at + ' tarihinde tanıdığımız hakkın geri alındığını söylüyor.' + y + ' ' + core('give') + tail;
    if (prev.res === 'back') return c.name + ' yönetimine ' + at + ' tarihinde ' + (prev.n > 1 ? prev.n + '. kez ' : '') + 'hayır demiştik; geri adım attılar ama konuyu kapatmadılar. ' + core('back') + tail;
    if (prev.res !== 'swap' && prev.res !== 'force') return K.demand(c, s, (s.blocs || {}).cur || {}) + ' Bu konu ' + at + ' tarihinde de önümüze gelmişti (' + (RES[prev.res] || 'sonuçsuz') + ').' + tail; // taraf tutulan, dondurulan ya da ortada bırakılan dosya
    return CW.ek(c.name, 'deki') + ' hareketi ' + at + ' tarihinde zor kullanarak susturmuştuk. ' + core('force') + tail;
  };
  var spOf = function (s, id) { var P = st(s).sp; return P[id] || (P[id] = { w: 0, f: 0, r: 0 }); };
  B.KINDS = {
    trade: {
      name: 'Bağımsız dış ticaret talebi',
      press: function (s, id) { var c = s.countries[id], S = H.sat(s, id); return !S || S.lt === 'national' || id === 'ALB' ? -99 : 30 * gw(s, id, 'autonomy') + 14 * gw(s, id, 'industry') + (CW.Diplomacy.sov(c) - 0.4) * 50 - Math.max(0, trust(s, id)) * 0.1; },
      want: function (s, id) { return 34 * gw(s, id, 'autonomy') + (CW.Diplomacy.sov(s.countries[id]) - 0.4) * 30; },
      demand: function (c) { return c.name + ' yönetimi, ortak planlamanın kendisini hammadde deposu yaptığını söylüyor ve Batı ile kendi ticaret anlaşmalarını imzalama hakkı istiyor.'; },
      react: function (c, s, C) { return C && C.prev ? c.name + ' bu kez beklemedi: önceki görüşmelerin tutanaklarını kendi parti örgütüne dağıttı ve Batılı bankalarla ödeme koşullarını konuşmaya başladı.' : c.name + ' cevabımızı yeterli bulmadı: ticaret heyetleri Moskova\'ya haber vermeden Batı başkentlerine gitti ve gazeteler "egemen ekonomi" yazıyor.'; },
      end: function (c, s, C) { return C && C.prev ? c.name + ' yönetimi konunun artık üçüncü bir görüşmeyle kapanmayacağını söylüyor: dış ticaret yasası kendi meclislerinde oylanmak üzere. Ya tanıyacağız ya da durduracağız.' : c.name + ' yönetimi geri dönmeyecek bir noktaya geldi. Batı ile anlaşma imza masasında; ya bu çizgiyi tanıyacağız ya da zorla durduracağız.'; },
      again: {
        cond: ['Stratejik malların ortak planda kalması kaydının da kaldırılmasını, Batı ile ticaretin bütünüyle serbest olmasını istiyor.', 'Kayıtların her yıl yeniden yorumlandığını, imzaladıkları sözleşmelerin Moskova\'da bekletildiğini söylüyor; bu kez kısıtların takvime bağlanarak kalkmasını istiyor.'],
        give: ['Bağımsız ticaret hakkının bu kez yazılı güvenceyle iadesini istiyor.', 'Batılı alıcıların kararsız Moskova yüzünden çekildiğini söylüyor; hakkın Comecon belgelerine de yazılmasını istiyor.'],
        back: ['Bu kez ellerinde Batılı firmalarla hazırlanmış sözleşme taslakları ve ortak planın yol açtığı kayıpların dökümü var; ticaret hakkını yeniden istiyorlar.', 'Artık yalnız kayıpları değil, ödenecek borçları konuşuyorlar: Batı\'ya satış hakkı olmadan sanayi yatırımlarını bitiremeyeceklerini söylüyorlar.'],
        force: ['Yeni kadrolar da aynı sonuca vardı: ortak plan ülkeye pahalıya geliyor. Bağımsız ticaret hakkı bu kez parti içinden isteniyor.', 'İşbaşına getirdiğimiz yönetim de fabrikaları hammaddesiz çalıştıramıyor; ticaret hakkını bu kez bizim atadığımız kişiler istiyor.']
      },
      give: 'Bağımsız ticaret hakkını tanı', cond: 'Koşullu özerklik: Batı ile ticaret serbest, stratejik mallar ortak planda'
    },
    reform: {
      name: 'Siyasi reform talebi',
      press: function (s, id) { var S = H.sat(s, id); return !S || S.lt !== 'hard' || S.mood < 36 ? -99 : (54 - S.mood) * 2.2 + (CW.Polity && s.countries[id].pol ? CW.Polity.discontent(s, s.countries[id]).v * 90 : 0) + 23; },
      want: function (s, id) { var S = H.sat(s, id); return S ? (56 - S.mood) * 1.3 + 8 : 0; },
      demand: function (c) { return c.name + ' yönetimi, partinin halkla bağının koptuğunu söylüyor ve işçi konseylerine, basına ve küçük özel işletmeye alan açan bir reform programı için onay istiyor.'; },
      react: function (c) { return c.name + ' içinde cevabımız tartışma başlattı: aydınlar ve fabrika konseyleri programı kendiliğinden uygulamaya koydu, yerel parti örgütleri ikiye bölündü.'; },
      end: function (c) { return c.name + ' yönetimi reform programını Moskova\'nın onayı olmadan ilan etmeye hazırlanıyor. Bir sonraki adım bizim.'; },
      again: {
        cond: 'Ekonomik reformun siyasi tekel sürerken işlemediğini savunuyor; bu kez basına ve işçi konseylerine de alan açılmasını istiyor.',
        give: 'Onayladığımız programın bu kez geri alınmayacağına dair güvence istiyor.',
        back: 'O gün rafa kalkan program parti okullarında elden ele dolaştı; şimdi daha geniş bir destekle ve uygulama takvimiyle yeniden önümüze geldi.',
        force: 'Sessizlik onay değildi: fabrikalarda ve üniversitelerde aynı istekler yeniden toplanıyor, yönetim bunları artık görmezden gelemeyeceğini söylüyor.'
      },
      give: 'Reform programını onayla', cond: 'Yalnızca ekonomik reform: siyasi tekel dokunulmaz kalsın'
    },
    china: {
      name: 'Pekin\'in eşit ortaklık talebi', big: 1,
      press: function () { return -99; }, // yalnızca reddedilen eşitlik talebinden doğar (Conseq.chnRise)
      want: function (s, id) { return 26 * gw(s, id, 'lead') + 14 * gw(s, id, 'autonomy'); },
      react: function () { return 'Pekin ret cevabımızı kampın bütün partilerine açık mektupla duyurdu: "Kardeş partiler arasında baba–oğul ilişkisi olmaz." Öteki başkentler taraf seçmeye zorlanıyor.'; },
      end: function () { return 'Pekin kendi enternasyonalini kurma hazırlığında. Ya eşitliği tanıyacağız ya da sosyalist kamp iki merkezli olacak.'; },
      demand: function () { return ''; }, give: 'Eşit ortaklığı kabul et', cond: ''
    }
  };
  B.active = function (s) { return !!(s.blocs && s.blocs.cur); };
  var valid = function (s, C) { var c = s.countries[C.cid], K = B.KINDS[C.k]; return !!(K && c && c.alive && (K.valid ? K.valid(s, C) : C.k === 'china' ? c.gov === 'communist' && !s.flags.sinoSplit : H.sat(s, C.cid))); };
  var busy = function (s) { return !!s.crisis || s.decisions.some(function (d) { return d.critical || /^(sat_crisis|poland_october|hungary_crisis|prague|cq_sat)/.test(d.ev || ''); }); };

  var keyOf = function (C) { return C.k + '|' + C.cid + (C.b ? '|' + C.b : ''); };
  // Art arda gelmeme ve denge (V0.10.3): son krizin ülkesi ve konusu bekler; geçmiş krizler eşiği yükseltir, ağırlıkları yıllar içinde söner
  B.need = function (s, C) {
    var log = (s.blocs || {}).log || [], L = log[log.length - 1], t = T(), n = t.thrGo, D0 = ((s.blocs || {}).deal || {})[keyOf(C)], op = D0 && D0.open, has = function (l, id) { return !!id && (l.cid === id || l.b === id); };
    if (L) { var gap = s.t - L.end, sc = has(L, C.cid) || has(L, C.b), sk = L.k === C.k; if (sc && sk && gap < t.pairGap || (sc || sk) && gap < t.sameGap) return Infinity; }
    log.forEach(function (l) { var w = Math.pow(0.5, (s.t - l.end) / t.fade); if (has(l, C.cid) || has(l, C.b)) n += t.again * w; if (l.k === C.k) n += (t.againKind + (!has(l, C.cid) ? 0 : !op ? t.againPair : op.r === 'moscow' ? 0 : t.againOpen)) * w; }); // uzlaşmayı Moskova bozduysa talep geçmişe bakılmadan döner
    return n;
  };
  // ---------- Yayılma ----------
  B.spill = function (s, kind, cid, how) {
    if (how === 'give') st(s).wide[kind] = { cid: cid, t: s.t }; // tanınan en geniş hak: koşullu uzlaşma yapmış ülkeler bunu örnek gösterebilir
    var hit = []; (how === 'force' ? CW.Powers.SATS : CW.Powers.SATS.filter(function (id) { return kind === 'trade' || kind === 'china' ? gw(s, id, 'autonomy') >= 0.4 || gw(s, id, 'industry') >= 0.6 : true; })).forEach(function (id) {
      if (id === cid || !H.sat(s, id)) return; var p = spOf(s, id); hit.push(id);
      if (how === 'force') { p.f = Math.min(60, p.f + T().fear); p.r = Math.min(30, p.r + T().resent); H.rem(s, id, 'intervention', -3, CW.ek(s.countries[cid].name, 'e') + ' yapılanlar'); }
      else { p.w = Math.min(40, p.w + (how === 'half' ? T().give * 0.4 : T().give)); p.from = cid; }
    });
    return hit;
  };
  B.pull = function (s, id) { var p = s.blocs && s.blocs.sp ? s.blocs.sp[id] : null; return p ? p.w - p.f + (p.f < 5 ? p.r : 0) : 0; };

  // ---------- Akış ----------
  // V0.10.3.1: geçim sıkıntısından doğan hareket ile Moskova'yı örnek alan ya da sınırı aşan hareket ayrı konulardır; birinin uzlaşması ötekini kapatmaz
  var other = function (D, X, ex) { var d = (ex || X).dir; return !!D.dir && !!d && (D.dir === 'home') !== (d === 'home'); };
  B.start = function (s, k, cid, step, ex) { // ex: türün ek alanları (b: ikinci ülke, dir: yön)
    if (B.KINDS[k].own) return CW.Partner.start(s, k, cid);
    var P = st(s), X0 = Object.assign({ k: k, cid: cid }, ex || {}); if (P.cur || !valid(s, X0)) return null;
    var key = keyOf(X0), D = P.deal[key]; P.cur = { k: k, cid: cid, st: step || 1, t0: s.t, at: s.t, lean: 0, ans: step ? 'no' : null }; if (D) P.cur.prev = { res: D.res, t: D.t, n: D.n || 0, y: D.open ? { r: D.open.r, x: D.open.x } : null }; if (D && other(D, P.cur, ex)) delete P.cur.prev; if (ex) Object.assign(P.cur, ex); P.n++; P.press[key] = 0; [cid, X0.b].forEach(function (i) { if (i && s.sats && s.sats[i]) s.sats[i].last = s.t; });
    if (!step) CW.Events.queue(s, 'bl_demand', { cid: cid, k: k }); return P.cur;
  };
  var finish = function (s, res, how, txt) {
    var P = st(s), C = P.cur; if (!C) return; var hit = how ? B.spill(s, C.k, C.cid, how) : [];
    P.cur = null; P.lastEnd = s.t; var key = keyOf(C), old = P.deal[key];
    P.deal[key] = { res: res, t: s.t, ld: s.countries[C.cid].leader, tr: CW.round(trust(s, C.cid), 1), n: res === 'back' ? (old && old.res === 'back' ? old.n || 1 : 0) + 1 : 0 };
    if (C.dir) P.deal[key].dir = C.dir;
    if (res === 'give' || res === 'cond') delete P.press[key]; else P.press[key] = -40; // uzlaşma saklanır; reddedilen talep zamanla yeniden birikebilir
    var ent = { k: C.k, cid: C.cid, t: C.t0, end: s.t, res: res, hit: hit }; if (C.b) ent.b = C.b; P.log.push(ent); if (P.log.length > 20) P.log.shift();
    CW.hist(s, txt, 2, 'diplomacy'); CW.note(s, 'diplomacy', (B.KINDS[C.k].doneTitle || 'Blok krizi kapandı') + ': ' + s.countries[C.cid].name, txt + (hit.length ? (how === 'force' ? ' Öteki başkentler korktu, ama unutmayacak: ' : ' Aynı talebi dile getirmesi beklenenler: ') + hit.map(function (i) { return s.countries[i].name; }).join(', ') + '.' : ''), 'country:' + C.cid, true);
  };
  B.finish = finish;
  // Direnme gücü: hedefin ağırlığı ve yayılan örnek artırır; güven, bağımlılık, korku ve Moskova'nın adımları azaltır
  B.resist = function (s) { var C = st(s).cur, c = s.countries[C.cid]; return CW.round(B.KINDS[C.k].want(s, C.cid) + B.pull(s, C.cid) * 0.5 - Math.max(0, trust(s, C.cid)) * 0.15 - Math.min(15, (c.dep || 0) * 0.2) + (C.ans === 'no' ? T().noAdd : -T().condCut) - C.lean + CW.TUNE.prot.sat * (s.prot || 0), 1); /* V0.11.2: zayıf ordu uyduyu koparmaz, ama masada elimizi zayıflatır */ };
  B.outlook = function (s) { var d = B.resist(s) - T().yield, w = B.KINDS[s.blocs.cur.k].words || ['geri adım atması bekleniyor', 'kararsız, iki yöne de dönebilir', 'geri adım atacak gibi görünmüyor']; return w[d < -8 ? 0 : d < 6 ? 1 : 2]; };
  B.month = function (s) {
    if (!s.sats) return; var P = st(s), C = P.cur;
    if (s.t % 3 === 0) Object.keys(P.sp).forEach(function (id) { var p = P.sp[id]; p.w = CW.round(p.w * 0.96, 2); p.f = CW.round(p.f * 0.955, 2); if (p.f < 5) p.r = CW.round(p.r * 0.97, 2); if (p.w < 0.5 && p.f < 0.5 && p.r < 0.5) delete P.sp[id]; });
    if (C) {
      if (!valid(s, C)) { P.cur = null; P.lastEnd = s.t; return; }
      if (s.decisions.some(function (d) { return /^bl_(demand|react|end)/.test(d.ev || ''); }) || busy(s) || s.t <= C.at + 1 || C.st === 1 && !C.ans) return;
      var c = s.countries[C.cid], r = B.resist(s);
      if (r < T().yield) {
        var K0 = B.KINDS[C.k], done = K0.settle && K0.settle(s, C, C.ans); // V0.10.3: türün kendi kapanışı: { res, how, txt }
        if (done) finish(s, done.res, done.how, done.txt);
        else if (C.ans === 'no') { H.rem(s, C.cid, 'snub', -4, 'Moskova bizi geri adıma zorladı'); finish(s, 'back', null, c.name + ' talebinden vazgeçti; Moskova\'nın çizgisi korundu, kırgınlık kaldı.'); }
        else finish(s, 'cond', 'half', c.name + ' Moskova\'nın koşullu formülünü kabul etti.');
        return;
      }
      C.at = s.t; C.st = C.st < 3 && !C.reacted ? 2 : 3; C.reacted = 1; CW.Events.queue(s, C.st === 2 ? 'bl_react' : 'bl_end', { cid: C.cid, k: C.k }); return;
    }
    if (s.t % 3 !== 2) return;
    var quiet = busy(s) || (P.lastEnd !== undefined && s.t - P.lastEnd < T().rest), best = null;
    Object.keys(B.KINDS).forEach(function (k) {
      if (k === 'china' || B.KINDS[k].own) return; var K = B.KINDS[k]; // own: ortak istekleri kendi sırasında yürür (CW.Partner)
      (K.cands ? K.cands(s) : CW.Powers.SATS.filter(function (id) { return H.sat(s, id); }).map(function (id) { return { cid: id }; })).forEach(function (X) {
        var id = X.cid, C0 = Object.assign({ k: k }, X), key = keyOf(C0), D = P.deal[key];
        if (B.settled(s, k, id) && !other(D, X)) { var ch = B.changed(s, k, id); if (!ch) return; D.open = { r: ch.r, x: ch.x, t: s.t }; CW.hist(s, CW.ek(s.countries[id].name, 'in') + ' Moskova ile uzlaşması (' + CW.dateStr(D.t) + ') tartışmaya açıldı.', 1, 'diplomacy'); }
        var x = K.press(s, id, X) + B.pull(s, id) + (X.dir === 'home' && P.sp[id] ? P.sp[id].f * T().ln.homeFear : 0) /* V0.10.3.1: korku boş rafı unutturmaz */ - T().thr, v = CW.round(CW.clamp((P.press[key] || 0) + (x > 0 ? x * T().up : Math.max(-1, x * 0.05)), -100, 260), 2);
        if (v) P.press[key] = v; else delete P.press[key];
        if (v < T().thrGo || K.calm && CW.Events.busy(s) || [id, X.b].some(function (i) { return i && s.sats[i] && s.t - s.sats[i].last <= 24; })) return;
        v -= B.need(s, C0); if (v >= 0 && (!best || v > best.v)) best = { k: k, id: id, v: v, x: X };
      });
    });
    if (best && !quiet) B.start(s, best.k, best.id, 0, Object.keys(best.x).length > 1 ? best.x : null);
  };

  // ---------- Dosyalar ----------
  var give = function (s, k, cid, late) {
    var c = s.countries[cid], S = H.sat(s, cid);
    if (B.KINDS[k].grant) { var g = B.KINDS[k].grant(s, s.blocs.cur, late); finish(s, g.res || 'give', g.how, g.txt); return; }
    if (k === 'china') { CW.Events.DEFS.cq_chn_equal.opts(s, { cid: 'CHN', lvl: 1, from: s.t })[0].eff(s); finish(s, 'give', 'give', 'Moskova ve Pekin sosyalist kampta eşit ortak oldu.'); return; }
    if (k === 'trade') { S.lt = 'national'; H.mood(S, 12); if (c.sov !== undefined) c.sov = CW.clamp(c.sov + 0.05, 0.05, 0.97); s.rel[cid].USA.trust = Math.min(100, s.rel[cid].USA.trust + 4); } else { S.lt = 'reform'; H.mood(S, 16); }
    H.rem(s, cid, 'visit', late ? 4 : 8, 'Moskova talebimizi kabul etti'); H.coh(s, -0.03); CW.Politics.factionShock(s, k === 'trade' ? { hard: -4, techno: 2 } : { hard: -5, sec: -2, reform: 4 }); if (late) s.culture.prestige -= 2;
    finish(s, 'give', 'give', k === 'trade' ? c.name + ' kendi dış ticaret politikasını izleme hakkını aldı.' : c.name + ' reform programını Moskova\'nın onayıyla başlattı.');
  };
  var cur = function (s, x) { var C = s.blocs && (B.KINDS[x.k] && B.KINDS[x.k].own && s.blocs.pc || s.blocs.cur); return C && C.cid === x.cid && C.k === x.k ? C : null; };
  B.cur = cur; var gone = B.gone = function (s, x) { return cur(s, x) && valid(s, cur(s, x)) ? null : 'Bu kriz artık sürmüyor'; };
  var lab = function (v, s, x) { return typeof v === 'function' ? v(cur(s, x) || {}) : v; };
  var SPILL = 'Aynı şeyi isteyen öteki başkentler bunu örnek gösterir.';
  H.def({ id: 'bl_demand', cat: 'diplomacy', critical: false, defIdx: function (s, x) { var d = B.KINDS[x.k] && B.KINDS[x.k].def; return d === undefined ? 1 : d; }, title: 'Blok içinde talep', titleFn: function (s, x) { return B.KINDS[x.k] && B.KINDS[x.k].title || 'Blok içinde talep'; },
    text: function (s, x) { var c = s.countries[x.cid], p = st(s).sp[x.cid]; var C = cur(s, x), pv = C && C.prev; return B.ask(s, x.k, x.cid, pv) + (p && p.w > 5 && p.from && s.countries[p.from] && !(pv && pv.y && pv.y.r === 'other') ? ' Örnek olarak ' + s.countries[p.from].name + ' gösteriliyor.' : '') + ' Vereceğimiz cevap yalnızca bu ülkeyi ilgilendirmiyor.'; },
    opts: function (s, x) { var K = B.KINDS[x.k], c = s.countries[x.cid]; if (K.opts) return K.opts(s, x, 'demand'); return [
      { t: lab(K.give, s, x), ok: gone, now: 'Ülkede hava ve güven düzelir; blok uyumu azalır, sertlik yanlıları hoşnutsuz.', later: SPILL, eff: function (s2) { give(s2, x.k, x.cid, false); } },
      { t: lab(K.cond, s, x), ok: gone, now: 'Hava biraz düzelir; karşı taraf formülü tartar.', later: 'Kabul ederse kriz kapanır, örneği sınırlı yayılır. Yetersiz bulursa kriz büyür.', eff: function (s2) { var C = cur(s2, x); C.ans = 'cond'; C.at = s2.t; H.mood(s2.sats[x.cid], 4); CW.Politics.factionShock(s2, { hard: -1 }); CW.hist(s2, 'Moskova ' + CW.ek(c.name, 'e') + ' koşullu bir formül önerdi.', 1, 'diplomacy'); } },
      { t: 'Reddet: blok disiplini esastır', ok: gone, now: 'Sertlik yanlıları memnun; ülkede hava ve güven bozulur.', later: 'Geri adım atarsa çizgimiz korunur ama kırgınlık kalır. Atmazsa açık krize gideriz.', eff: function (s2) { var C = cur(s2, x); C.ans = 'no'; C.at = s2.t; H.mood(s2.sats[x.cid], -5); H.rem(s2, x.cid, 'snub', -6, 'Moskova talebimizi reddetti'); CW.Politics.factionShock(s2, { hard: 2 }); CW.hist(s2, 'Moskova ' + CW.ek(c.name, 'in') + ' talebini reddetti.', 1, 'diplomacy'); } }
    ]; } });
  H.def({ id: 'bl_react', cat: 'diplomacy', critical: false, defIdx: 2, title: 'Blok krizi büyüyor',
    text: function (s, x) { return B.KINDS[x.k].react(s.countries[x.cid], s, cur(s, x) || {}) + (cur(s, x) ? ' Dışişleri\'nin görüşü: ' + B.outlook(s) + '.' : ''); },
    opts: function (s, x) { if (B.KINDS[x.k].opts) return B.KINDS[x.k].opts(s, x, 'react'); var c = s.countries[x.cid], ch = x.k === 'china', S = s.sats[x.cid], step = function (s2, d) { var C = cur(s2, x); C.lean += d; C.at = s2.t; }, eco = Math.round(8 + Math.min(14, (c.dep || 0) * 0.3)); return [
      { t: ch ? 'Eşit ortaklığı şimdi kabul et' : 'Talebi şimdi kabul et', ok: gone, now: 'Kriz kapanır; baskı altında verildiği için Moskova\'nın itibarı biraz azalır.', later: SPILL, eff: function (s2) { give(s2, x.k, x.cid, true); } },
      { t: ch ? 'Teknik yardımı ve kredileri yavaşlat' : 'Enerji ve hammadde sevkiyatını yavaşlat', ok: gone, now: 'Ülkenin büyümesi ve ' + (ch ? 'güveni' : 'havası') + ' bozulur. Bağımlılığı ne kadar yüksekse etkisi o kadar büyük (şu an ' + (eco >= 16 ? 'güçlü' : eco >= 11 ? 'orta' : 'zayıf') + ').', later: 'Geri adım atabilir; atmazsa kopuşa daha hazır olur.', eff: function (s2) { c.g -= 0.006; if (S) H.mood(S, -5); H.rem(s2, x.cid, 'threat', -6, 'Moskova ekonomik baskı uyguladı'); c.dep = Math.max(0, (c.dep || 0) - 4); step(s2, eco); CW.hist(s2, 'Moskova ' + c.name + ' üzerinde ekonomik baskı kurdu.', 2, 'diplomacy'); } },
      { t: 'Öteki partilerin arabuluculuğunu iste', ok: gone, now: 'Gerilim artmaz; direnci biraz kırar.', later: 'Öteki başkentler tartışmanın içine çekilir: talebin sesi biraz yayılır.', eff: function (s2) { step(s2, 8); CW.Powers.SATS.forEach(function (id) { if (id !== x.cid && H.sat(s2, id)) spOf(s2, id).w = Math.min(40, spOf(s2, id).w + 3); }); CW.hist(s2, c.name + ' krizinde kardeş partiler arabulucu oldu.', 1, 'diplomacy'); } },
      { t: ch ? 'Sınır birliklerini takviye et' : 'Sınırda büyük tatbikat yap', danger: true, ok: gone, now: 'Direnci belirgin kırar; uluslararası gerilim artar, itibar azalır. Ordu memnun.', later: 'Öteki başkentler korkar; korku geçince kırgınlık kalır.', eff: function (s2) { step(s2, 18); CW.tens(s2, 3); s2.culture.soft -= 2; CW.Politics.factionShock(s2, { mil: 3, hard: 2, reform: -3 }); H.rem(s2, x.cid, 'threat', -8, 'Sovyet birliklerinin gövde gösterisi'); B.spill(s2, x.k, x.cid, 'force'); CW.hist(s2, 'Sovyet birlikleri ' + c.name + ' sınırında tatbikat yaptı.', 2, 'diplomacy'); } }
    ]; } });
  H.def({ id: 'bl_end', cat: 'diplomacy', critical: true, defIdx: 0, title: 'Blok krizinde son karar',
    text: function (s, x) { return B.KINDS[x.k].end(s.countries[x.cid], s, cur(s, x) || {}); },
    opts: function (s, x) {
      if (B.KINDS[x.k].opts) return B.KINDS[x.k].opts(s, x, 'end');
      var c = s.countries[x.cid], S = s.sats[x.cid];
      var o = [{ t: x.k === 'china' ? 'Eşitliği tanı' : 'Yeni çizgiyi tanı', ok: gone, now: 'Kriz kapanır; hava düzelir, blok uyumu ve Moskova\'nın itibarı azalır.', later: SPILL, eff: function (s2) { give(s2, x.k, x.cid, true); } }];
      if (x.k === 'china') {
        o.push({ t: 'Uzmanları çek, iki merkezli kampı kabullen', danger: true, ok: gone, now: 'Çin sanayisi yara alır; ilişki ağır biçimde bozulur, Uzak Doğu\'da savunma yükü artar.', later: 'Pekin kendi yolunu çizer; Washington bu çatlağı kullanabilir.', eff: function (s2) { CW.Events.DEFS.cq_chn_equal.opts(s2, { cid: 'CHN', lvl: 1, from: s2.t })[3].eff(s2); finish(s2, 'split', null, 'Sosyalist kamp fiilen iki merkezli oldu.'); } });
        return o;
      }
      o.push({ t: 'Yönetimi değiştir', ok: gone, now: 'Moskova\'ya bağlı kadrolar işbaşına gelir; hava ve güven bozulur.', later: 'Hareket susturulmuş olur, çözülmüş değil. Öteki başkentler korkar.', eff: function (s2) { S.crushed = s2.t; if (x.k === 'movement') S.lt = 'hard'; H.mood(S, -6); if (c.sov !== undefined) c.sov = Math.max(0.05, c.sov - 0.05); H.rem(s2, x.cid, 'intervention', -8, 'Moskova yönetimimizi değiştirdi'); CW.Conseq.add(s2, 'satCrush', x.cid); CW.Politics.factionShock(s2, { hard: 3, reform: -4 }); finish(s2, 'swap', 'force', c.name + ' yönetimi Moskova\'nın baskısıyla değişti.'); } });
      o.push({ t: 'Askerî müdahale', danger: true, ok: gone, now: 'Denetim hemen sağlanır. Güven çöker, gerilim artar, dünyada ağır itibar kaybı.', later: 'Korku uzun sürer; halk unutmaz ve hareket daha büyük dönebilir.', eff: function (s2) { CW.Military.intervene(s2, x.cid, 'blok krizi'); S.lt = 'hard'; S.mood = Math.max(S.mood, 42); S.crushed = s2.t; H.coh(s2, -0.03); finish(s2, 'force', 'force', CW.ek(c.name, 'deki') + ' kriz askerî müdahaleyle bitirildi.'); } });
      o.push({ t: 'Kendi yoluna bırak: uydu statüsünü sona erdir', ok: gone, now: 'Ülke egemen bir stratejik ortak olur; ordu ve sertlik yanlıları ağır tepki gösterir.', later: SPILL, eff: function (s2) { CW.Diplomacy.applyStatus(s2, x.cid, 'strategic', 'release'); H.coh(s2, -0.06); CW.Politics.factionShock(s2, { hard: -9, mil: -6, sec: -4, reform: 5 }); finish(s2, 'free', 'give', c.name + ' Moskova\'nın onayıyla bloktan ayrı bir yola girdi.'); } });
      return o;
    } });
  // ---------- Oyuncunun gördüğü ----------
  B.STEP = ['', 'talep', 'tepki', 'son karar'];
  B.view = function (s, id) {
    var P = s.blocs; if (!P) return null; var C = P.cur, p = P.sp[id], out = [];
    if (C && (C.cid === id || C.b === id)) out.push(B.KINDS[C.k].name + ' — ' + (C.st === 1 && C.ans ? 'cevabımız tartışılıyor' : B.STEP[C.st] + ' aşaması') + '. Dışişleri: ' + B.outlook(s) + '.');
    if (p && p.w >= 5 && p.from && s.countries[p.from]) out.push(s.countries[p.from].name + ' örneği burada da konuşuluyor: benzer bir talep gelebilir.');
    if (p && p.f >= 5) out.push('Güç kullanımı korku yarattı; talepler şimdilik sustu, kırgınlık birikiyor.'); else if (p && p.r >= 5) out.push('Korku dağıldı; geriye kalan kırgınlık talepleri besliyor.');
    Object.keys(P.deal || {}).forEach(function (key) {
      var q = key.split('|'), k = q[0], d = P.deal[key]; if (q[1] !== id && q[2] !== id || !B.KINDS[k] || k === 'china' || C && C.cid === id) return;
      if (d.res === 'cond' || d.res === 'give') out.push(B.KINDS[k].name + ': ' + CW.dateStr(d.t) + ' tarihli ' + (d.res === 'cond' ? 'koşullu ' : '') + 'uzlaşma ' + (d.open ? 'tartışmaya açıldı. ' + WHY[d.open.r](d.open.x) : 'yürürlükte.')); else if (q[2] && /^side/.test(d.res)) out.push(B.KINDS[k].name + ': ' + CW.dateStr(d.t) + ' tarihinde Moskova ' + CW.ek(s.countries[d.res === 'sideA' ? q[1] : q[2]].name, 'in') + ' tarafını tuttu.');
    });
    return out.length ? out : null;
  };
})();
