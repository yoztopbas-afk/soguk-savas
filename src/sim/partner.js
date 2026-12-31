// V0.11.5: güçlenen ortak (CW.Partner). Ortağın ekonomisi ve gücü bize göre büyüdükçe hedefleri, egemenliği, güveni, bize ihtiyacı ve bağlarımız
// birlikte sonucu belirler: sadık kalır, eşit söz hakkı ister (equal), çevresinde nüfuz kurar (centre) ya da ticaretini ayırır (market).
//  - Bütün yönetim türlerinde çalışır; ülke listesi yoktur. İstekler kendi sırasında birikir ve gelir (V0.11.5): süren blok krizi onları durdurmaz, aynı anda tek ortak isteği olur,
//    blok kriziyle aynı ay gelmez. Metin ve uzlaşma kaydı CW.Bloc ile ortaktır (KINDS, deal).
//  - Tek dosyada biter: tanı, somut karşılık ver ya da önderliği savun. Reddetmenin cezası yoktur; ülke kalma ihtimaline göre kendi karar verir, sebebi yazar.
//  - Çin'in teknoloji yardımından doğan eşitlik zinciri (cq_chn_equal) ayrı durur; o sürerken ya da kapanmışken aynı istek buradan açılmaz.
//  - Aynı ölçü ABD'nin ortaklarında da işler (CW.UsNeeds, 'USA' tarafı); oyuncuya dosya açmaz.
// Rastgelelik kullanmaz (tohuma bağlı sabit çekiliş). Okuma işlevleri durumu değiştirmez. Katsayılar CW.TUNE.prt.
// Durum: s.blocs.prt = { ülke: { lo: ortaklıktaki en küçük oran, v: birikim, sig: haber verilen ay } }, s.blocs.pc = açık istek { k, cid, t0, prev }, s.blocs.plog = biten istekler, c.flags.eqP / ctrP / ownT (tanınan haklar)
(function () {
  'use strict';
  var P = CW.Partner = {}, B = CW.Bloc, H = CW.Conseq.h, Dp = CW.Diplomacy, N = CW.Needs;
  var T = function () { return CW.TUNE.prt; }, low = function (t) { return t.toLocaleLowerCase('tr'); };
  var gw = function (s, id, k) { return CW.Goals ? CW.Goals.w(s, id, k) : 0; }, fl = function (c) { return c.flags || {}; };
  var CLOSE = { strategic: 1, ally: 1, dependent: 1 }, DOWN = { ally: 'strategic', dependent: 'strategic', strategic: 'econ' };
  P.is = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && !N.out(s, id) && CLOSE[c.suStatus]); };
  // Eşit ortak ve tanınan merkez: yanımızda kalır, etki alanında stratejik ortak kadar sayılır
  P.eq = function (c) { return !!(fl(c).eqP !== undefined || fl(c).ctrP !== undefined); };

  // ---------- Büyüklük: ekonomi ve güç, süper güce oranla ----------
  var _b = {};
  P.base = function (s, sp) {
    var eco = sp === 'USA' ? s.us.gdp : s.econ.gdp * 3.8, o = _b[sp]; if (o && o.s === s && o.t === s.t && o.eco === eco) return o;
    var c = s.countries[sp]; return _b[sp] = { s: s, t: s.t, eco: eco, pow: CW.Region.score(s, sp) + 2 * (Math.sqrt(eco) - Math.sqrt(c.gdp)) };
  };
  P.size = function (s, id, sp) {
    var c = s.countries[id], b = P.base(s, sp || 'SU'), sc = s.rpow && s.rpow.sc[id] !== undefined ? s.rpow.sc[id] : CW.Region.score(s, id);
    var e = c.gdp / Math.max(1, b.eco), w = sc / Math.max(1, b.pow); return { eco: e, pow: w, z: e * T().eco + w * (1 - T().eco) };
  };
  // "%28'i" ya da "2,8 katı"
  P.rel = function (v) { return v >= 1.05 ? CW.fmt(v, 1) + ' katı' : CW.ek('%' + CW.fmt(v * 100), 'si'); };
  P.sizeTxt = function (z, who) { return 'ekonomisi ' + who + ' ' + P.rel(z.eco) + ', gücü ' + P.rel(z.pow); };
  var rec = function (s, id) { return s.blocs && s.blocs.prt && s.blocs.prt[id] || {}; };

  // Önderlik isteği yazılı gündemden gelir, büyüklükle artar: bize yaklaşan ya da bizi geçen ülke küçük ortak kalmak istemez
  P.amb = function (s, id, sp) { return CW.clamp((P.size(s, id, sp).z - T().from) * T().ambK, 0, T().ambMax); };
  P.lead = function (s, id, sp) { return Math.min(T().leadMax, gw(s, id, 'lead') + P.amb(s, id, sp)); };
  // Bizi geçen ülkeyi ihtiyaç ve anlaşma daha az tutar (1: tam); güven bundan etkilenmez
  P.grip = function (s, id) { return CW.clamp(1 - (P.size(s, id).z - T().gripAt) * T().gripK, T().gripMin, 1); };

  // ---------- İten ve tutan kalemler: [metin, puan] ----------
  P.parts = function (s, id) {
    var t = T(), c = s.countries[id], z = P.size(s, id), tr = s.rel[id].SU.trust, gr = P.grip(s, id), L = [], add = function (x, v) { if (Math.abs(v) >= 0.5) L.push([x, CW.round(v, 1)]); };
    add('bize göre büyüklüğü', CW.clamp((z.z - t.from) * t.sizeK, 0, t.sizeMax));
    var lo = rec(s, id).lo; if (lo > 0 && z.z > lo) add('ortaklıktan bu yana bize göre büyümesi', Math.min(t.growMax, t.growK * Math.log(z.z / lo) / Math.LN2));
    add('önderlik hedefi', gw(s, id, 'lead') * t.lead); add('büyüklüğünün doğurduğu önderlik isteği', (P.lead(s, id) - gw(s, id, 'lead')) * t.lead); add('bağımsızlık hedefi', gw(s, id, 'autonomy') * t.auto); add('kendi sanayisi ve pazarı', gw(s, id, 'industry') * t.ind);
    add(Dp.sov(c) >= 0.5 ? 'kendi kararlarını alabilmesi' : 'karar alanının darlığı', (Dp.sov(c) - 0.5) * t.sov);
    add(tr >= 0 ? 'Moskova\'ya güveni' : 'Moskova\'ya güvensizliği', -CW.clamp(tr * t.trust, -t.trustLow, t.trustMax)); add('köklü dostluk', -Math.max(0, tr - t.deepAt) * t.deepK);
    add('bize ihtiyacı', -N.val(s, id) * t.need * gr); add('anlaşmalarımız', -gr * Math.min(t.tieMax, (Dp.depth(s, id).v || 0) * t.tie)); add('Sovyet desteğine bağlılığı', -(c.dep || 0) * t.dep);
    add('çalışan tesislerimiz', -Math.min(3, N.plants(s, id)) * t.plant); var r = s.needs && s.needs.c && s.needs.c[id] || {}; if (r.kept) add('tuttuğumuz sözler', -t.kept); if (r.brk) add('tutmadığımız söz', t.kept);
    return L;
  };
  P.net = function (s, id) { return CW.round(CW.sum(P.parts(s, id), function (p) { return p[1]; }), 1); };
  var top = function (s, id, sg, n) { return P.parts(s, id).filter(function (p) { return p[1] * sg > 0; }).sort(function (a, b) { return (b[1] - a[1]) * sg; }).slice(0, n || 2).map(function (p) { return p[0]; }).join(', '); };
  P.pushes = function (s, id) { return top(s, id, 1); }; P.holds = function (s, id) { return top(s, id, -1) || 'güçlü bir bağ yok'; };

  // ---------- Çevresi ----------
  // Aynı bölgede, aynı tarafta, ondan belirgin küçük ve ona düşman olmayan ülkeler; ona en çok güvenen önce
  P.near = function (s, id, sp) {
    var A = s.countries[id], us = sp === 'USA';
    return Object.keys(s.countries).filter(function (b) { var c = s.countries[b]; return b !== id && c.alive && c.region === A.region && c.gdp < A.gdp * T().small && s.rel[b] && (us ? CW.UsNeeds.side(s, b) : !N.out(s, b) && (Dp.RANK[c.suStatus] || 0) >= 1) && (s.pairs[Dp.pk(id, b)] || 0) < 30; })
      .map(function (b) { return [b, CW.Ties.trust(s, b, id)]; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }).map(function (x) { return x[0]; });
  };
  P.followers = function (s, id) { return P.near(s, id).filter(function (b) { return CW.Ties.trust(s, b, id) >= T().fol; }); };
  var names = function (s, L, n) { return L.slice(0, n || 3).map(function (id) { return CW.cname(s, id); }).join(', '); };

  // ---------- Ne ister? ----------
  // Çin'in eski zinciri: teknoloji desteğinin hesabı açıksa, eşitlik tanındıysa ya da o kriz yaşandıysa eşitlik isteği yalnız oradan gelir
  P.oldChain = function (s, id) { return id === 'CHN' && (s.flags.chnEqualPact !== undefined || !!CW.Conseq.find(s, 'chnRise', 'CHN') || !!(s.blocs && s.blocs.deal && s.blocs.deal['china|CHN']) || s.decisions.some(function (d) { return d.ev === 'cq_chn_equal'; })); };
  P.route = function (s, id) {
    if (!P.is(s, id) || CW.Pole && CW.Pole.holds(s, id)) return null; /* V0.12.1: güç merkeziyle ilişki tek dosyada konuşulur */ var c = s.countries[id]; if (c.gdp < P.base(s, 'SU').eco * T().ecoMin) return null; var z = P.size(s, id).z; if (z < T().from) return null;
    var l = P.lead(s, id), a = gw(s, id, 'autonomy'), i = gw(s, id, 'industry'), f = fl(c), o = [], shut = function (k) { return B.settled(s, k, id) && !B.changed(s, k, id); };
    if (f.eqP === undefined && !P.oldChain(s, id) && !shut('equal') && (l >= 0.35 || a >= 0.8)) o.push(['equal', l + a * 0.3 + (z >= 0.9 ? 0.4 : 0)]);
    if (f.ctrP === undefined && !shut('centre') && l >= 0.35) { var n = P.near(s, id).length; if (n >= T().folMin) o.push(['centre', l * 0.8 + 0.15 * Math.min(3, P.followers(s, id).length) + (CW.Region.isRegional(s, id) ? 0.2 : 0)]); }
    if (f.ownT === undefined && !shut('market') && !P.eq(c) && !(id === 'CHN' && s.flags.chnEqualPact !== undefined) /* eşit ortak zaten kendi kararını alır, yanımızda kalır */ && (a >= 0.35 || i >= 0.6)) o.push(['market', a * 0.7 + i * 0.6]);
    return o.length ? o.sort(function (x, y) { return y[1] - x[1]; })[0][0] : null;
  };
  P.WISH = { equal: 'eşit söz hakkı', centre: 'kendi çevresinde önderlik', market: 'ticaretini kendisi yürütmek' };
  // Üç aylık birikim: iten kalemler tutanları eşik kadar aşarsa artar, aşmazsa söner
  var rate = function (s, id) { var x = P.net(s, id) - T().on; return x >= 0 ? Math.min(T().upMax, T().up0 + x * T().upK) : -2; };
  // İsteğin açıkça gelmesine kalan ay (birikmiyorsa null)
  P.eta = function (s, id) { var k = P.route(s, id); if (!k) return null; var x = rate(s, id); return x > 0 ? Math.max(3, Math.ceil((100 - (rec(s, id).v || 0)) / x) * 3) : null; };

  // ---------- Kalma ihtimali ----------
  P.stay = function (s, id) { return CW.clamp(T().stay - (P.net(s, id) - T().on) * T().stayK, 0.1, 0.95); };
  var roll = function (s, id) { return (CW.hashStr('ort|' + s.seed + '|' + id + '|' + s.t) >>> 0) % 1000 / 1000; };

  // ---------- Bedeller (imzadan önce yazılır) ----------
  P.shareTxt = function (s, id) { var V = CW.Victory, c = s.countries[id], a = V.worldShare(s), b = a - c.gdp * Math.max(0, V.wt(c) - V.SPHERE.strategic) / V.worldTot(s); return Math.abs(a - b) < 0.0005 ? '' : ' Etki alanımızda stratejik ortak kadar sayılır: dünya payımız %' + CW.fmt(a * 100, 1) + ' yerine %' + CW.fmt(b * 100, 1) + '.'; };
  P.fxTxt = function (s, id, w) { var I = CW.Influence, c = s.countries[id], a = I.statFx(s, c), b = I.statFx(s, c, w); return a - b < 1 ? '' : ' Statüsünden gelen döviz yılda ' + CW.fmt(a) + ' yerine ' + CW.fmt(b) + ' milyon $.'; };
  // Ekonomisi bizi kaç kat geçiyor (0: geçmiyor)
  P.over = function (s, id) { return Math.max(0, P.size(s, id).eco - 1); };
  // Bizi geçen ülke küçük bir siparişle susmaz: karşılığa yıllık ek ödeme biner. Ölçü ihracat gelirimiz ve rezervimizdir; rezervin kaldırabileceğini aşmaz
  P.toll = function (s, id, a) {
    var t = T(), v = P.over(s, id); if (v <= 0) return 0; var e = s.econ, D = N.contracts(s), run = CW.sum(CW.Loop.running(s), function (i) { return i.perF * 12; }) + CW.sum(Object.keys(D), function (k) { return D[k].usd; });
    return Math.max(0, Math.round(Math.min((((e.trade || {}).exp || 0) + Math.max(0, e.reserves) * t.tollRes) * Math.min(t.tollMax, t.tollA + v * t.tollK), Math.max(0, e.reserves - 300 - run - (a.usd || 0)) * t.tollRoom) / 10) * 10);
  };
  // Ortak isteğindeki somut karşılık. Olağan isteklerin ve yenilemelerin bedeli (N.ask, N.offer) değişmez
  P.offer = function (s, id, st) {
    var a = N.offer(s, id, st), v = a ? P.toll(s, id, a) : 0; if (!v) return a;
    return Object.assign({}, a, { toll: v, usd: a.usd + v, txt: a.txt + ', ayrıca ' + CW.fmt(T().tollM / 12) + ' yıl boyunca yılda ' + CW.fmt(v) + ' milyon $ ek ödeme' });
  };
  P.later = function (s, id) { return P.over(s, id) > 0 ? 'Konu kapanmaz, ertelenir: ekonomisi bizi geçtiği için bize göre %' + CW.fmt((T().regrowBig - 1) * 100) + ' daha büyürse yıllar sonra yeniden isteyebilir.' : 'Konu kapanır. Ülke bize göre belirgin biçimde daha da büyürse ya da güveni düşerse yeniden açılabilir.'; };
  var balCost = function (s, L, id) { var b = CW.clamp(CW.sum(L, function (b) { return s.countries[b].gdp; }) * T().balK, T().balMin, T().balMax); return CW.round(Math.max(b, Math.min(b * (1 + P.over(s, id) * T().balBig), s.econ.gdp * T().balGdp)) * s.econ.P, 1); };

  // ---------- Dosyalar (Bloc türleri) ----------
  var end = function (s, x, res, txt) {
    var Q = s.blocs, C = B.cur(s, x), id = C.cid, key = C.k + '|' + id, old = Q.deal[key], c = s.countries[id], r = Q.prt && Q.prt[id];
    Q.deal[key] = { res: res, t: s.t, ld: c.leader, tr: CW.round(s.rel[id].SU.trust, 1), n: res === 'back' ? (old && old.res === 'back' ? old.n || 1 : 0) + 1 : 0, z: CW.round(P.size(s, id).z, 3) };
    if (r) { r.v = 0; delete r.sig; } if (Q.pc === C) delete Q.pc; else Q.cur = null; Q.pEnd = s.t; Q.plog = (Q.plog || []).concat([{ k: C.k, cid: id, t: C.t0, end: s.t, res: res }]).slice(-20);
    CW.hist(s, txt, 2, 'diplomacy'); CW.note(s, 'diplomacy', B.KINDS[C.k].doneTitle + ': ' + c.name, txt, 'country:' + id, true);
  };
  var cause = { equal: 'eşit söz hakkı isteği karşılanmadı', centre: '', market: 'kendi ticaretini yürütme isteği karşılanmadı' };
  var hold = function (s, x, t) {
    var id = x.cid, c = s.countries[id], to = DOWN[c.suStatus] || 'none', p = P.stay(s, id); // V0.12.2: bekleyen dosyada statü değişmiş olabilir
    return { t: t, ok: B.gone, now: 'Bedeli ve cezası yok.', later: 'Kararı ' + c.name + ' verir: kalma ihtimali %' + CW.fmt(p * 100) + '. Tutan: ' + P.holds(s, id) + '. İten: ' + P.pushes(s, id) + '. Uzaklaşırsa ' + low(CW.World.statusName(to)) + ' olur; anlaşmalar sürer.', eff: function (s2) {
      if (roll(s2, id) < P.stay(s2, id)) { end(s2, x, 'back', c.name + ' isteğinden şimdilik vazgeçti ve ortaklığı sürdürüyor. Ağır basan: ' + P.holds(s2, id) + '.'); return; }
      var y = cause[x.k] + ' (' + P.pushes(s2, id) + ')'; N.drop(s2, c, to, y); s2.mapDirty = true; end(s2, x, 'drift', c.name + ' Moskova ile arasına mesafe koydu: ' + y + '.');
    } };
  };
  var sweet = function (s, x) {
    var id = x.cid, c = s.countries[id], st = c.suStatus === 'strategic' ? 'strategic' : 'ally', a = P.offer(s, id, st);
    return { t: 'Somut karşılık ver' + (a ? ': ' + a.txt : ''), ok: function (s2) { var g = B.gone(s2, x); if (g) return g; var o = P.offer(s2, id, st); return o ? N.giveWhy(s2, id, o) : 'Şu an isteyeceği somut bir şey yok'; }, now: 'Moskova\'nın önderliği tartışılmaz, güven zamanla +' + T().sweet + '.' + (a && a.toll ? ' Ek ödeme sürdükçe mağaza malı ve makine ithalatına daha az döviz kalır.' : ''), later: P.later(s, id), eff: function (s2) {
      var o = P.offer(s2, id, st), r = o ? N.give(s2, id, st, o) : CW.fail(''); if (r.ok) H.rem(s2, id, 'aid', T().sweet, 'Moskova isteğimize somut karşılık verdi'); end(s2, x, r.ok ? 'cond' : 'left', r.ok ? c.name + ' somut karşılığı kabul etti: ' + o.name + '.' : c.name + ' ile konuşulan karşılık verilemedi; konu açık kaldı.');
    } };
  };
  var give = function (s, x, f, mag, txt, mem) { var c = s.countries[x.cid]; c.flags = c.flags || {}; c.flags[f] = s.t; H.rem(s, x.cid, 'treaty', mag, mem); s.blocs.wide[x.k] = { cid: x.cid, t: s.t }; s.mapDirty = true; end(s, x, 'give', txt); };
  var changed = function (s, id, d) { if (d.res !== 'cond' || !d.z) return null; var z = P.size(s, id); return z.z >= d.z * (P.over(s, id) > 0 ? T().regrowBig : T().regrow) ? { r: 'size', x: P.sizeTxt(z, 'bizimkinin') } : null; };
  var sizeLead = function (c, s) { return CW.ek(c.name, 'in') + ' ' + P.sizeTxt(P.size(s, c.id), 'bizimkinin') + '. '; };
  var kind = function (k, o) {
    o.own = 1; o.def = 2; o.doneTitle = 'Ortaklık isteği kapandı'; o.press = function () { return -99; }; o.want = function () { return 0; }; o.changed = changed; o.react = o.end = o.demand; o.give = o.cond = '';
    o.valid = function (s, C) { return P.is(s, C.cid); };
    o.cands = function () { return []; };
    B.KINDS[k] = o;
  };
  kind('equal', {
    name: 'Eşit ortaklık isteği', title: 'Güçlenen ortak eşit söz istiyor',
    demand: function (c, s) { return sizeLead(c, s) + (c.gov === 'communist' ? 'Yönetim, kampın kararlarının yalnız Moskova\'da alınmasını artık kabul etmiyor ve eşit söz hakkı istiyor.' : 'Hükûmet küçük ortak sayılmak istemiyor: ortak kararlarda eşit söz hakkı istiyor.'); },
    again: { cond: 'Verdiğimiz karşılığın bugünkü ağırlığını yansıtmadığını söylüyor; eşit söz hakkını yeniden istiyor.', give: '', back: 'Aynı isteği şimdi daha büyük bir ekonomiyle getiriyor.', force: '' },
    opts: function (s, x) {
      var c = s.countries[x.cid], oil = CW.Influence.OIL[x.cid] && CW.Influence.oilMembers(s).indexOf(x.cid) >= 0;
      return [{ t: 'Eşit ortaklığı tanı', ok: B.gone, now: 'Güven zamanla +' + T().grant + ', itibar −' + T().pres + '. Statüsü ve anlaşmaları sürer.' + P.shareTxt(s, x.cid) + P.fxTxt(s, x.cid, CW.Influence.STW.strategic) + (oil ? ' Petrol ambargosuna kendiliğinden katılmaz.' : ''), later: 'Yanımızda kalır, kararlarını kendi alır; on yılda bir yeni karşılık ve ayrıca ticaret serbestliği istemez. Benzer güçteki ortaklar örnek gösterebilir. Kazanılmış zafer geri alınmaz.',
        eff: function (s2) { s2.culture.prestige -= T().pres; give(s2, x, 'eqP', T().grant, 'Moskova ' + CW.ek(c.name, 'i') + ' eşit ortak olarak tanıdı.', 'Moskova eşit ortaklığımızı tanıdı'); } }, sweet(s, x), hold(s, x, 'Önderliğimizi savun')];
    }
  });
  kind('market', {
    name: 'Bağımsız ticaret isteği', title: 'Güçlenen ortak ticaretini ayırmak istiyor',
    demand: function (c, s) { return sizeLead(c, s) + 'Yönetim, dış ticaretini Moskova\'ya danışmadan yürütmek ve malını en iyi fiyatı verene satmak istiyor.'; },
    again: { cond: 'Verdiğimiz karşılığın büyüyen sanayisine yetmediğini söylüyor; ticaretini kendisi yürütmek istiyor.', give: '', back: 'Bu kez hazır sözleşmelerle geliyor.', force: '' },
    opts: function (s, x) {
      var c = s.countries[x.cid];
      return [{ t: 'Ticaretini kendisi yürütsün', ok: B.gone, now: 'Güven zamanla +' + T().market + ', Washington ile arası +' + T().marketUS + '. Statüsü ve anlaşmaları sürer.' + P.fxTxt(s, x.cid, CW.Influence.STW.econ), later: 'Siyasi ortaklık değişmez; bu isteği yinelemez.',
        eff: function (s2) { var u = s2.rel[x.cid].USA; u.trust = CW.clamp(u.trust + T().marketUS, -100, 100); give(s2, x, 'ownT', T().market, c.name + ' dış ticaretini Moskova\'ya danışmadan yürütecek.', 'Moskova ticaretimizi serbest bıraktı'); } }, sweet(s, x), hold(s, x, 'Ortak pazarı savun')];
    }
  });
  kind('centre', {
    name: 'İkinci merkez', title: 'Blok içinde ikinci bir merkez doğuyor',
    demand: function (c, s) { var F = P.followers(s, c.id), L = F.length ? F : P.near(s, c.id); return sizeLead(c, s) + 'Bölgesinde kendi çevresini kuruyor' + (L.length ? ': ' + names(s, L) + (L.length > 1 ? ' başkentleri' : '') + ' önce ona danışıyor' : '') + '. Bu çevreyi tanımamızı bekliyor.'; },
    again: { cond: 'Komşularına verdiğimiz destek azaldıkça yeniden öne çıktı.', give: '', back: 'Çevresi o günden bu yana büyüdü.', force: '' },
    opts: function (s, x) {
      var c = s.countries[x.cid], F = P.near(s, x.cid).slice(0, 3), nm = names(s, F), bn = balCost(s, F, x.cid);
      return [
        { t: 'Merkezi tanı: bölgeyi birlikte yönetelim', ok: B.gone, now: 'Güven zamanla +' + T().grant + '. Komşularını bizden uzaklaştırmaz.' + P.shareTxt(s, x.cid), later: 'Komşuları ona bağlanır (' + nm + '). O bizden koparsa onların güveni de düşer.', eff: function (s2) { give(s2, x, 'ctrP', T().grant, 'Moskova ' + CW.ek(c.name, 'i') + ' bölgesinin önderi olarak tanıdı.', 'Moskova bölgedeki önderliğimizi tanıdı'); } },
        { t: 'Dengele: komşularını destekle (' + CW.fmt(bn, 1) + ' milyar ₽)', ok: function (s2) { return B.gone(s2, x) || (F.length ? null : 'Destekleyecek komşu ortağımız yok'); }, now: 'Tek seferlik gider ' + CW.fmt(bn, 1) + ' milyar ₽. ' + nm + ': güven zamanla +' + T().bal + '. ' + c.name + ': −' + T().balOwn + '.', later: 'Çekimi zayıflar. ' + (P.over(s, x.cid) > 0 ? P.later(s, x.cid) : 'Bize göre daha da büyürse yeniden dener.'), eff: function (s2) {
          s2.flags.festivalCost = (s2.flags.festivalCost || 0) + bn / 2; F.forEach(function (b) { if (!s2.rel[b]) return; H.rem(s2, b, 'aid', T().bal, 'Moskova bizi güçlü komşumuza karşı destekledi'); CW.remember(s2, b, x.cid, 'snub', -T().pullTie * 2, 'Moskova\'nın desteğiyle dengelenme'); }); H.rem(s2, x.cid, 'snub', -T().balOwn, 'Moskova çevremizde bize karşı denge kurdu'); end(s2, x, 'cond', 'Moskova ' + CW.ek(c.name, 'in') + ' komşularını destekledi: ' + nm + '.'); } },
        { t: 'Kendi haline bırak', ok: B.gone, now: 'Bedeli ve cezası yok; statüsü değişmez.', later: 'Çekimi sürer: her yıl ' + nm + ' Moskova\'ya biraz daha az güvenir.', eff: function (s2) { end(s2, x, 'left', CW.ek(c.name, 'in') + ' bölgesindeki ağırlığı Moskova\'nın cevabı olmadan büyüyor.'); } }];
    }
  });

  H.def({ id: 'bl_ask', cat: 'diplomacy', critical: false, defIdx: 2, title: 'Ortaklık isteği', titleFn: function (s, x) { return B.KINDS[x.k].title; },
    text: function (s, x) { var C = B.cur(s, x); return B.ask(s, x.k, x.cid, C && C.prev); }, opts: function (s, x) { return B.KINDS[x.k].opts(s, x, 'demand'); } });
  // İsteği aç: aynı anda tek ortak isteği. Yıllık tempoda fazladan yer tutar, rutin dosyalar bekler
  P.start = function (s, k, id) {
    var Q = s.blocs; if (Q.pc || !P.is(s, id)) return null; var D = Q.deal[k + '|' + id], y = D && B.changed(s, k, id); Q.pc = { k: k, cid: id, t0: s.t };
    if (D) Q.pc.prev = { res: D.res, t: D.t, n: D.n || 0, y: y ? { r: y.r, x: y.x } : null }; CW.Events.queue(s, 'bl_ask', { cid: id, k: k }); if (s.flags.winY) s.flags.winY.n += T().load; return Q.pc;
  };
  // Blok krizinden sonra bakılır: süren kriz durdurmaz, ama aynı ay ikisi birden gelmez
  P.open = function (s) {
    var Q = s.blocs, t = T(), best = null; if (!Q || !Q.prt) return;
    if (Q.pc && (!P.is(s, Q.pc.cid) || !s.decisions.some(function (d) { return /^bl_/.test(d.ev || '') && d.ctx.cid === Q.pc.cid && d.ctx.k === Q.pc.k; }))) { s.decisions = s.decisions.filter(function (d) { return d.ev !== 'bl_ask'; }); delete Q.pc; }
    if (Q.pc || s.crisis || Q.pEnd !== undefined && s.t - Q.pEnd < t.gap || CW.Events.busy(s) || s.decisions.some(function (d) { return d.critical || d.t === s.t && /^(bl_|cq_chn|riv_)/.test(d.ev || ''); })) return;
    Object.keys(Q.prt).sort().forEach(function (id) {
      var r = Q.prt[id], k = (r.v || 0) >= 100 && P.is(s, id) ? P.route(s, id) : null; if (!k || r.sig === undefined || s.t - r.sig < t.warn) return;
      var last = (Q.plog || []).filter(function (l) { return l.cid === id; }).pop(); if (last && s.t - last.end < t.again) return; if (!best || r.v > best.v) best = { v: r.v, id: id, k: k };
    });
    if (best) P.start(s, best.k, best.id);
  };

  // ---------- Üç ayda bir: oranlar, işaret, çekim ----------
  var pull = function (s, id, sp) {
    var c = s.countries[id], t = T(); P.near(s, id, sp).slice(0, 3).forEach(function (b) {
      CW.remember(s, b, id, 'visit', t.pullTie, c.name + ' ile bölgesel yakınlaşma'); if (fl(c).ctrP === undefined || sp === 'USA') CW.remember(s, b, sp, 'snub', -t.pull, c.name + ' bölgede öne çıktı');
    });
  };
  P.month = function (s) {
    if (s.t % 3 !== 2 || !s.blocs || !s.blocs.press) return; var Q = s.blocs, first = !Q.prt, t = T(), R = Q.prt || (Q.prt = {}), sig = [], cut = P.base(s, 'SU').eco * t.ecoMin, yr = function (id) { return (CW.hashStr('cek' + id) + s.t) % 12 < 3; };
    if (Q.cur && B.KINDS[Q.cur.k] && B.KINDS[Q.cur.k].own) { Q.pc = Q.cur; Q.cur = null; } // önceki deneme sürümünün kaydı: istek blok krizinin yerindeydi
    ['equal', 'centre', 'market'].forEach(function (k) { Object.keys(Q.press).forEach(function (key) { var p = key.split('|'); if (p[0] !== k) return; if (Q.press[key] > 0) { var r = R[p[1]] || (R[p[1]] = { lo: 1 }); r.v = Math.max(r.v || 0, Math.min(100, Q.press[key])); } delete Q.press[key]; }); });
    Object.keys(R).forEach(function (id) {
      if (P.is(s, id)) return; var c = s.countries[id], left = c && c.alive && (Dp.RANK[c.suStatus] || 0) < 1; // tanınan merkez bizden koparsa çevresi de sarsılır
      if (left && fl(c).ctrP !== undefined) { P.near(s, id).filter(function (b) { return CW.Ties.trust(s, b, id) >= t.fol; }).slice(0, 4).forEach(function (b) { H.rem(s, b, 'snub', -t.bal, c.name + ' Moskova\'dan ayrıldı'); }); delete c.flags.ctrP; }
      delete R[id];
    });
    Object.keys(s.countries).sort().forEach(function (id) {
      if (!P.is(s, id) || s.countries[id].gdp < cut * 0.6) return; var z = P.size(s, id).z, r = R[id] || (R[id] = { lo: CW.round(z, 3) }); if (z < r.lo) r.lo = CW.round(z, 3);
      var k = P.route(s, id), v = k ? CW.clamp((r.v || 0) + rate(s, id), 0, 130) : (r.v || 0) * 0.8;
      if (first && s.t > 120 && k && rate(s, id) > 0) v = Math.max(v, CW.clamp(20 + (P.net(s, id) - t.on) * 1.5, 0, t.old)); // eski kayıt: yıllardır süren büyüme sıfırdan başlamaz
      if (v >= 0.5) r.v = CW.round(v, 2); else delete r.v;
      if (r.sig === undefined && k && v >= t.sig && P.eta(s, id) !== null) { r.sig = s.t; sig.push([id, k]); } else if (r.sig !== undefined && (!k || v < t.sig - 25)) delete r.sig;
      if (yr(id) && (k === 'centre' && r.sig !== undefined || fl(s.countries[id]).ctrP !== undefined)) pull(s, id, 'SU');
    });
    if (CW.UsNeeds) { var u = P.base(s, 'USA').eco * t.ecoMin; Object.keys(s.countries).sort().forEach(function (id) { if (s.countries[id].gdp < u || !yr(id) || !CW.UsNeeds.side(s, id) || P.lead(s, id, 'USA') < 0.35 || P.size(s, id, 'USA').z < t.from) return; pull(s, id, 'USA'); }); }
    if (sig.length) CW.note(s, 'diplomacy', sig.length > 1 ? 'Güçlenen ortaklar daha çok söz istiyor' : CW.cname(s, sig[0][0]) + ' ' + P.WISH[sig[0][1]] + ' arıyor', sig.map(function (x) { var id = x[0]; return CW.cname(s, id) + ' (' + P.WISH[x[1]] + '): ' + P.sizeTxt(P.size(s, id), 'bizimkinin') + '. İten: ' + P.pushes(s, id) + '. Tutan: ' + P.holds(s, id); }).join('. ') + '. Bugünkü gidişle istek yaklaşık ' + CW.fmt(Math.max(1, Math.min.apply(null, sig.map(function (x) { return P.eta(s, x[0]); })) / 12), 1) + ' yıl sonra önünüze gelebilir. Güven, tesis ve anlaşmalar onu geciktirir ya da önler.', sig.length === 1 ? 'country:' + sig[0][0] : 'diplomacy');
  };

  // ---------- Ülke ekranı: tek satır ----------
  P.line = function (s, id) {
    var c = s.countries[id]; if (!c || !c.alive || N.out(s, id) || !s.rel[id]) return null; var own = P.is(s, id), z = P.size(s, id); if (!own && z.z < T().from) return null;
    var h = CW.ek(c.name, 'in') + ' ' + P.sizeTxt(z, 'bizimkinin') + '. ', k = own ? P.route(s, id) : null, e = k ? P.eta(s, id) : null, f = fl(c), had = [f.eqP !== undefined || id === 'CHN' && s.flags.chnEqualPact !== undefined ? 'eşit ortağımız' : '', f.ctrP !== undefined ? 'bölgesinde tanıdığımız önder' : '', f.ownT !== undefined ? 'ticaretini kendi yürütüyor' : ''].filter(Boolean).join(', ');
    if (!own) return { k: 'far', txt: h + (c.suStatus === 'econ' ? 'Yalnız ekonomik ortağımız.' : 'Aramızda ortaklık yok.') };
    var cur = s.blocs && s.blocs.pc; if (cur && cur.cid === id) return { k: 'ask', txt: h + 'Cevabımızı bekliyor: ' + P.WISH[cur.k] + ' istiyor.' };
    if (had) h += had.charAt(0).toLocaleUpperCase('tr') + had.slice(1) + '. ';
    if (k && e !== null) return { k: 'wish', txt: h + 'İstediği: ' + P.WISH[k] + (e <= 48 ? '; bugünkü gidişle yaklaşık ' + (e < 12 ? e + ' ay' : CW.fmt(e / 12, 0) + ' yıl') + ' sonra açıkça isteyebilir' : '; henüz uzak') + '. İten: ' + P.pushes(s, id) + '. Tutan: ' + P.holds(s, id) + '.' };
    return { k: 'loyal', txt: h + (z.z >= T().from ? 'Büyüklüğüne rağmen yeni bir isteği yok. Tutan: ' + P.holds(s, id) + '.' : 'Bizden küçük; ayrı bir isteği yok.') };
  };
})();
