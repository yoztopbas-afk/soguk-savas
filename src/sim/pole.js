// V0.12.1: üçüncü güç merkezi (CW.Pole). Doğuş, erken haber ve sönme. Davranışı sim/poleact.js, oyuncunun dört yolu sim/polepath.js.
//  - Ülke listesi yoktur: ekonomisi iki süper güçten küçüğünü geçen, gücü ve egemenliği yeten, çevresinde ona güvenen ülkeler olan her ülke
//    ya da çoğu Washington'dan kopmuş Avrupa Topluluğu ('EEC') güç merkezi olabilir. Aynı anda en çok bir tane.
//  - Haber en az bir yıl önce gelir (watch). Doğuş tek kritik dosyadır. Koşulu uzun süre kaybeden merkez söner.
//  - Bize sadık ülke kopmadan, eşit önder olarak başlar; CW.Partner ona aynı konuyu yeniden açmaz (Po.holds).
//  - Çin'in tarihî ayrılığı (s.flags.chinaPole, actors.js) ayrı ve değişmeden durur; Çin güç merkezi olunca o ağ buraya geçer.
// Rastgelelik kullanmaz (tohuma bağlı sabit çekiliş). Okuma işlevleri durumu değiştirmez. Katsayılar CW.TUNE.pole.
// Durum: s.pole = { w: { id, t, lo } izlenen aday, cur: { id, t0, lo, path, ... } , past: [{ id, t0, t1 }] }
(function () {
  'use strict';
  var Po = CW.Pole = {}, Dp = CW.Diplomacy, H = CW.Conseq.h;
  var T = function () { return CW.TUNE.pole; }, fl = function (c) { return c && c.flags || {}; };
  var EU = Po.EU = 'EEC', real = function (s, id) { return id !== 'SU' && id !== 'USA' && s.countries[id] && s.countries[id].alive && !!s.rel[id] && CW.Polity.real(s.countries[id]); };
  var own = Po.own = function (s) { return s.pole || (s.pole = { past: [] }); };
  Po.cur = function (s) { return s.pole && s.pole.cur || null; };

  // ---------- Kim: tek ülke ya da topluluk ----------
  Po.ids = function (s, id) { var o = s.orgs.EEC; return id === EU ? o && o.active ? o.members.filter(function (m) { return real(s, m); }) : [] : real(s, id) ? [id] : []; };
  Po.name = function (s, id) { return id === EU ? 'Avrupa Topluluğu' : CW.cname(s, id); };
  Po.gdp = function (s, id) { return CW.sum(Po.ids(s, id), function (m) { return s.countries[m].gdp; }); };
  // Topluluğun sözcüsü en büyük üyesidir: güven ve bağlar onunla ölçülür
  Po.lead = function (s, id) { return id === EU ? Po.ids(s, EU).sort(function (a, b) { return s.countries[b].gdp - s.countries[a].gdp || (a < b ? -1 : 1); })[0] || null : id; };
  Po.has = function (s, x) { var C = Po.cur(s); return !!C && (C.id === x || C.id === EU && Po.ids(s, EU).indexOf(x) >= 0); };
  // Güç merkezi ya da olmak üzere olan aday: eşitlik ve önderlik isteği ayrıca sorulmaz
  Po.holds = function (s, x) { var w = s.pole && s.pole.w; return Po.has(s, x) || !!w && w.id === x; };

  // ---------- Koşullar ----------
  Po.least = function (s) { var a = s.econ.gdp * 3.8, b = s.us.gdp; return a <= b ? { id: 'SU', eco: a } : { id: 'USA', eco: b }; };
  Po.circle = function (s, id) {
    var L = Po.lead(s, id), me = Po.ids(s, id); if (!L) return []; if (id === EU) return me.filter(function (m) { return m !== L; });
    var rg = s.countries[L].region, nb = CW.neighbors(s, L), t = T(), need = Math.max(t.folMin0, t.fol - t.folEco * Math.log(Math.max(1, Po.gdp(s, id) / Math.max(1, Po.least(s).eco))) / Math.LN2), al = Po.has(s, id) ? s.pole.cur.al : {}; // ekonomik ağırlığı büyüyen ülkenin çevresi ona daha az güvenle de yönelir; kendi blokundaki ülke zaten çevresidir
    return Object.keys(s.countries).filter(function (b) { return b !== L && real(s, b) && (s.countries[b].region === rg || nb.indexOf(b) >= 0 || al[b]) && (CW.Ties.trust(s, b, L) >= need || al[b] && al[b].on !== undefined); }).sort(function (a, b) { return CW.Ties.trust(s, b, L) - CW.Ties.trust(s, a, L) || (a < b ? -1 : 1); });
  };
  // V0.12.2: ekonomisi iki süper gücü de belirgin geçen ülke daha az çevreyle merkez olur
  Po.folNeed = function (s, id) { var t = T(), k = Po.gdp(s, id) / Math.max(1, s.econ.gdp * 3.8, s.us.gdp); return CW.clamp(Math.ceil(t.folMin - t.folEase * Math.log(Math.max(1, k)) / Math.LN2), 1, t.folMin); };
  // Kendi başına karar verebiliyor mu: Washington'un paktına bağlı ya da bize bağımlı ülke güç merkezi olamaz
  var bound = function (s, m) { return ['satellite', 'soviet', 'dependent', 'annexed'].indexOf(s.countries[m].suStatus) >= 0 || !!(CW.UsNeeds && CW.UsNeeds.side(s, m) && !CW.UsNeeds.loose(s, m)); };
  Po.freeShare = function (s, id) { var g = Po.gdp(s, id); return g ? CW.sum(Po.ids(s, id), function (m) { var r = Dp.RANK[s.countries[m].suStatus] || 0; return bound(s, m) || id === EU && r >= 3 ? 0 : s.countries[m].gdp * (id === EU && r === 2 ? T().euHalf : 1); }) / g : 0; }; // V0.12.3: topluluk ayrı bir merkez olacaksa üyelerinin çoğu iki süper güçten de bağımsız olmalı; Moskova'nın askerî müttefiki olan üye bağlı, stratejik ortağı kısmen bağlı sayılır
  Po.check = function (s, id, keep) {
    var t = T(), L = Po.lead(s, id); if (!L) return { ok: false, miss: ['artık bağımsız bir ülke değil'] };
    var g = Po.gdp(s, id), z = Po.least(s), k = keep ? t.keep : 1, c = s.countries[L], b = CW.Partner.base(s, z.id), sc = s.rpow && s.rpow.sc[L] !== undefined ? s.rpow.sc[L] : CW.Region.score(s, L);
    var o = { gdp: g, least: z.id, eco: g / Math.max(1, z.eco), pow: (sc + 2 * (Math.sqrt(g) - Math.sqrt(c.gdp))) / Math.max(1, b.pow), sov: id === EU ? s.orgs.EEC.cohesion : Dp.sov(c), free: Po.freeShare(s, id), miss: [] };
    if (o.eco < k) o.miss.push('ekonomisi ' + (z.id === 'SU' ? 'bizimkinin' : 'ABD\'ninkinin') + ' gerisinde'); if (o.eco < k) return Object.assign(o, { ok: false }); // pahalı komşu taraması yalnız büyük ekonomide
    if (o.pow < t.pow * k) o.miss.push('gücü yetmiyor'); if (o.sov < t.sov * k) o.miss.push(id === EU ? 'üyeleri dağınık' : 'kararlarında bağımsız değil');
    if (o.free < (id === EU ? t.freeEU : 0.5) * k) o.miss.push(id === EU ? 'üyelerinin çoğu Washington\'a ya da Moskova\'ya bağlı' : 'Washington\'un paktına bağlı'); o.circle = Po.circle(s, id); if (o.circle.length < (keep ? 1 : Po.folNeed(s, id))) o.miss.push('çevresinde ona güvenen ülke az');
    o.ok = !o.miss.length; return o;
  };
  Po.cands = function (s) { var z = Po.least(s).eco; return Object.keys(s.countries).filter(function (id) { return real(s, id) && s.countries[id].gdp >= z; }).concat(s.orgs.EEC && s.orgs.EEC.active ? [EU] : []); };
  Po.best = function (s) { return Po.cands(s).filter(function (id) { return Po.check(s, id).ok; }).sort(function (a, b) { return Po.gdp(s, b) - Po.gdp(s, a) || (a < b ? -1 : 1); })[0] || null; };
  var nm = function (s, L, n) { return L.slice(0, n || 3).map(function (x) { return CW.cname(s, x); }).join(', '); };
  // Tek satırlık sebep
  Po.why = function (s, id) { var k = Po.check(s, id, true), c = k.circle || Po.circle(s, id); return 'ekonomisi ' + CW.fmt(k.gdp) + ' milyar $, ' + (k.least === 'SU' ? 'bizimkinin ' : 'ABD\'ninkinin ') + CW.Partner.rel(k.eco) + (c.length ? '; ona güvenenler: ' + nm(s, c) + (c.length > 3 ? ' ve ' + (c.length - 3) + ' ülke daha' : '') : ''); };

  // ---------- Üç ayda bir: aday, doğuş, sönme ----------
  Po.loyal = function (s, id) { return id !== EU && CW.Partner.is(s, id); };
  var news = function (s, t, v) { CW.news(s, t, { su: 'Dünyada güç dengesi değişiyor; Moskova\'nın cevabı bekleniyor.', west: v || 'İki kutuplu düzen sona mı eriyor?', nam: 'Bağlantısız başkentler yeni bir seçeneği tartışıyor.' }, 3, 'world'); };
  Po.born = function (s, id) {
    var P = own(s), C = P.cur = { id: id, t0: s.t, lo: 0, al: {} }, n = Po.name(s, id), Q = s.blocs, c = s.countries[id]; delete P.w; P.past.push({ id: id, t0: s.t }); if (P.past.length > 12) P.past.shift();
    if (Po.loyal(s, id)) { C.eq = 1; c.flags = c.flags || {}; if (c.flags.eqP === undefined) c.flags.eqP = s.t; if (c.flags.ctrP === undefined) c.flags.ctrP = s.t; }
    if (Q && Q.pc && Q.pc.cid === id) { s.decisions = s.decisions.filter(function (d) { return !(d.ev === 'bl_ask' && d.ctx.cid === id); }); delete Q.pc; } // aynı konu iki kez sorulmaz
    if (id === 'CHN') Object.keys(s.countries).forEach(function (x) { var f = fl(s.countries[x]); if (f.chinaAligned && real(s, x) && (Dp.RANK[s.countries[x].suStatus] || 0) < 1) C.al[x] = { v: T().join, t: s.t, on: s.t }; });
    CW.hist(s, n + ' üçüncü güç merkezi oldu: ' + Po.why(s, id) + '.', 3, 'world'); news(s, n + ' dünyanın üçüncü güç merkezi oldu'); s.mapDirty = true; if (Po.onBorn) Po.onBorn(s, C); CW.Events.queue(s, 'pole_birth', { id: id });
  };
  // V0.12.3: V0.12.2'de Avrupa Topluluğu'nun dosyası cevaplanmadan siliniyordu; yolu seçilmemiş güç merkezinin dosyası yeniden açılır
  Po.reask = function (s) { var C = Po.cur(s); if (!C || C.path || s.phase !== 'play' || s.decisions.some(function (d) { return d.ev === 'pole_birth'; })) return false; CW.Events.queue(s, 'pole_birth', { id: C.id }); return true; };
  Po.gone = function (s, why) {
    var P = own(s), C = P.cur; if (!C) return; var n = Po.name(s, C.id), l = P.past[P.past.length - 1]; if (l) l.t1 = s.t; delete P.cur; s.decisions = s.decisions.filter(function (d) { return d.ev !== 'pole_birth'; }); s.mapDirty = true;
    CW.hist(s, n + ' üçüncü güç merkezi olmaktan çıktı: ' + why + '.', 3, 'world'); CW.note(s, 'world', n + ' artık ayrı bir güç merkezi değil', 'Sebep: ' + why + '. Ona yakın ülkeler yeniden kendi yollarını seçiyor.', C.id === EU ? 'diplomacy' : 'country:' + C.id);
  };
  var watch = function (s) {
    var P = s.pole, w = P && P.w, t = T(), k;
    if (w) {
      k = Po.check(s, w.id); if (k.ok) w.lo = 0; else { w.lo += 3; if (w.lo >= t.warn) { delete P.w; return; } }
      if (k.ok && s.t - w.t >= t.warn && !s.crisis && !s.decisions.some(function (d) { return d.critical; })) Po.born(s, w.id); return;
    }
    var b = Po.best(s); if (!b) return; own(s).w = { id: b, t: s.t, lo: 0 }; var n = Po.name(s, b);
    CW.note(s, 'world', n + ' üçüncü güç merkezi olmaya yaklaşıyor', 'Dışişleri: ' + Po.why(s, b) + '. Gidiş sürerse yaklaşık bir yıl sonra kendi blokunu kurmaya başlar ve sizden bir yol seçmeniz istenir.' + (Po.loyal(s, b) ? ' Ortağımız olduğu için bizden kopmadan, eşit önder olarak başlar.' : ''), b === EU ? 'diplomacy' : 'country:' + b, true);
    CW.news(s, n + ' süper güçlere yetişti', null, 2, 'world');
  };
  Po.month = function (s) {
    var C = Po.cur(s), t = T();
    if (s.t % 3 === 0) {
      if (!C) watch(s);
      else { var k = Po.check(s, C.id, true); C.lo = k.ok ? Math.max(0, C.lo - 3) : C.lo + 3; if (!Po.ids(s, C.id).length) Po.gone(s, 'dağıldı'); else if (C.lo >= t.fade) Po.gone(s, k.miss[0] || 'gücünü yitirdi'); }
    }
    if (Po.cur(s) && Po.act) Po.act(s, Po.cur(s));
  };

  // ---------- Doğuş dosyası ----------
  H.def({ id: 'pole_birth', cat: 'diplomacy', critical: true, defIdx: 0, title: 'Üçüncü güç merkezi', titleFn: function (s, x) { return CW.ek(Po.name(s, x.id), 'in') + ' yükselişi: üçüncü güç merkezi'; },
    text: function (s, x) {
      var id = x.id, n = Po.name(s, id), c = s.countries[id], f = fl(c), was = s.blocs && s.blocs.deal && (s.blocs.deal['equal|' + id] || s.blocs.deal['centre|' + id]);
      return n + ' iki süper gücün yanında ayrı bir güç merkezi oldu: ' + Po.why(s, id) + '. ' + (Po.loyal(s, id) ? 'Ortaklığımız sürüyor: ' + n + ' eşit önder olarak yanımızda başlıyor. ' : 'Kendi kredisi, yatırımı ve kuruluşlarıyla hem bizim hem Washington\'un ortaklarına gidecek. ') +
        (was && was.res === 'give' ? 'Önderliğini daha önce tanımıştınız; şimdi soru onunla nasıl yaşayacağımız. ' : was ? 'Önderlik isteğini daha önce ' + (was.res === 'cond' ? 'somut karşılıkla ertelemiştiniz' : 'geri çevirmiştiniz') + '; artık izin beklemiyor. ' : '') + 'Seçtiğiniz yolu sonra Diplomasi ekranından değiştirebilirsiniz.';
    },
    opts: function (s, x) { return Po.pathOpts ? Po.pathOpts(s, x.id) : [{ t: 'Raporu al', now: 'Bugünkü ilişkiler değişmez.', later: 'Yeni güç kendi yolunu izler.', eff: function () {} }]; } });

  // ---------- Ülke ekranı: tek satır ----------
  Po.line = function (s, id) {
    var P = s.pole, w = P && P.w, eu = Po.ids(s, EU).indexOf(id) >= 0;
    if (Po.has(s, id)) { var C = P.cur; return { k: 'pole', txt: (C.id === EU ? CW.cname(s, id) + ' üçüncü güç merkezi olan Avrupa Topluluğu\'nun üyesi: ' : CW.cname(s, id) + (C.eq && Po.loyal(s, id) ? ' eşit önder: ' : ' üçüncü güç merkezi: ')) + Po.why(s, C.id) + '.' + (C.lo > 0 ? ' Koşulları zayıflıyor.' : '') }; }
    if (w && (w.id === id || w.id === EU && eu)) return { k: 'watch', txt: Po.name(s, w.id) + ' üçüncü güç merkezi olmaya yaklaşıyor (yaklaşık ' + Math.max(1, w.t + T().warn - s.t) + ' ay): ' + Po.why(s, w.id) + '.' };
    return Po.alLine ? Po.alLine(s, id) : null;
  };
})();
