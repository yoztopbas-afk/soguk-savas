// V0.11.1: rutin dosyalar için oyuncunun koyduğu kalıcı kurallar (CW.Rules).
// Kurallar kapalı başlar; yalnız oyuncu açar, her an kapatır. Kritik dosya hiçbir zaman kurala girmez.
// Kural, dosyadaki seçeneği aynı bedelle uygular (Ev.choose, Dp.answer, Renew.extend); yıllık sınırı aşan ya da uygulanamayan dosya oyuncuya kalır.
// Rastgelelik kullanmaz; hiçbir kural açık değilse aylık adım durumu değiştirmez.
// Durum: s.rules = { on: { kural: { i: seçenek, cap: yıllık sınır } }, y: { year, n: {kural: dosya}, v: {kural: harcanan} }, log: [{t, txt}] }
// Washington kuralı "Bakanlığa yetki ver" ile aynı yerde durur: s.fa.rival (mode 'auto', all 1, cap, spent).
(function () {
  'use strict';
  var R = CW.Rules = {}, Dp = CW.Diplomacy, Ev = CW.Events, N = CW.Renew, I = CW.Influence;
  var T = function () { return CW.TUNE.rules; }, rub = function (v) { return CW.fmt(v, 1) + ' milyar ₽'; };
  // unit: yıllık sınırın birimi; not: ekranda kuralın altına yazılan açıklama
  R.K = {
    renew: { name: 'Biten anlaşmaları uzat', done: 'anlaşma dosyası', note: 'Biten anlaşma ve üç aylık anlaşma raporu. Yıllık bedel hiçbir zaman artmaz. Yardımsız uzatmada para ve silah yardımı kendi süresinde biter, öteki maddeler sürer; yardım olmadan uzatmayan ya da ek karşılık isteyen ülke size sorulur.' },
    rival: { name: 'Washington\'un ortaklara teklifini karşıla', unit: 'milyon $', done: 'Washington teklifi', note: 'Sınıra kadar karşı teklif verilir, sınırı aşan ülke size sorulur. Önerilen sınır son iki yılda gereken paraya göre hesaplanır ve döviz rezervinin dörtte birini aşmaz. Dosyadaki "Bakanlığa yetki ver" seçeneği bu kuralı açar.' },
    rep: { name: 'Cumhuriyet taleplerini karşıla', unit: 'milyar ₽', done: 'cumhuriyet talebi', note: 'Bölgesel yatırım istekleri kabul edilir. Prezidyum\'da temsil isteği siyasi olduğu için yine size gelir.' },
    state: { name: 'Yeni bağımsız devletin başvurusunu kabul et', unit: 'milyar ₽', done: 'yeni devlet başvurusu', note: 'Beş yıllık kalkınma yardımı verilir.' },
    home: { name: 'İç yatırım önerilerini bakanlık seçsin', unit: 'milyar ₽', done: 'yatırım önerisi', note: 'Bakanların önerilerinden yıllık sınıra sığanlar sırayla başlatılır; hiçbiri sığmazsa dosya size gelir.' },
    plant: { name: 'Eskiyen büyük tesisleri cevapla', unit: 'milyar ₽', done: 'eskiyen tesis', note: 'Yenilemenin ruble bedeli yıllık sınıra sığmazsa ya da döviz yetmezse dosya size gelir. Küçük tesisleri bakanlık zaten yeniler. Ülkeye satmak kurala bağlanmaz.' }, // V0.11.6
    ask: { name: 'Yakınlaşma emrinin izin sorularını cevapla', done: 'izin sorusu', note: 'Dışişleri emri yürütürken üs, güvenlik garantisi, savaştaki ülke ve komşusunu kızdıran yardım için izin ister. "İzin ver" seçilse bile müttefikimizin savaştaki düşmanı ve ABD ile kriz doğuracak ittifak yine size sorulur.' },
    org: { name: 'Comecon\'un petrol fiyatı gündemini cevapla', done: 'kuruluş gündemi', note: 'Yalnız her yıl dönen petrol fiyatı maddesi. Sübvansiyon bir seferde 600 milyon $ döviz götürür; rezerv ' + CW.fmt(CW.TUNE.rules.orgRes) + ' milyon $ altındaysa dosya size gelir. Özerklik ve kınama gibi siyasi maddeler her zaman size sorulur.' }, // V0.11.5
    inst: { name: 'Kurumlar arası bütçe anlaşmazlığını çöz', done: 'kurum anlaşmazlığı', note: 'Savunma ile tüketim ve bilim ile bütçe açığı anlaşmazlıkları. Yumuşama ve KGB operasyonları siyasi olduğu için yine size gelir.' },
    wait: { name: 'Acil olmayan dosyalar birlikte gelsin', done: 'dosya', pace: 1, note: '"Önemliye kadar" ilerlerken acil olmayan dosya son tarihine bir ay kala durdurur; o ana kadar gelenler birlikte sunulur. Hiçbir dosya sizin yerinize cevaplanmaz. Kritik dosya, kriz ve müttefikinizin savaşı yine hemen durdurur.' },
    req: { name: 'Kredi, silah ve yardım isteklerini kabul et', unit: 'milyar ₽', done: 'ülke isteği', note: 'Para istemeyen ticaret teklifleri de imzalanır; bize muhtaç ülkelerin şartsız yakınlaşma başvuruları kabul edilir; on yıllık yenileme isteği sınıra ve dövize sığdıkça karşılanır, sığmayan ülke kendi karar verir. Savaşta müttefikimizin düşmanı olan ülke yine size sorulur.' }
  };
  var ROUT = { guns: 1, sci: 1 }; // bütçe anlaşmazlığı rutindir; öteki konular siyasi
  var REQ = { aid: 1, credit: 1, arms: 1, tradeW: 1 }, OPT = { org: { 0: 'sübvansiyon sürsün', 1: 'dünya fiyatına geçilsin' }, inst: { 0: 'isteyen kurum haklı', 1: 'ekonomi yönetimi haklı', 2: 'uzlaşma' }, plant: { 0: 'yenile', 1: 'yerli makineyle yenile', 2: 'olduğu gibi bırak' }, ask: { 0: 'izin ver', 1: 'bu adım olmadan sürdür' }, home: { 0: 'bakanlık seçer', 1: 'sınıra sığanların hepsi başlar', 2: 'yatırım yapma' }, renew: { 0: 'yardım da sürsün', 1: 'yardımsız uzat' }, rep: { 0: 'yatırım programı', 1: 'özerklik', 2: 'dil ve kültür hakları', 3: 'reddet' }, state: { 0: 'kalkınma yardımı', 1: 'burs ve kültür', 2: 'silah ve danışman', 3: 'ilişki kurma' } };
  // Bu dosya hangi kurala girer?
  R.of = function (d) {
    if (!d || d.critical) return null;
    if (d.kind === 'proposal') return d.prop && REQ[d.prop.kind] ? 'req' : null;
    if (d.ev === 'org_item') return d.ctx && d.ctx.k === 'energy' ? 'org' : null; if (d.ev === 'inst_dispute') return d.ctx && ROUT[d.ctx.k] ? 'inst' : null; // V0.11.5
    return { treaty_renew: 'renew', rival_dossier: 'rival', rival_offer: 'rival', us_rival: 'rival', republic_demand: 'rep', africa_new_state: 'state', need_apply: 'req', need_renew: 'req', home_offer: 'home', plant_old: 'plant', order_ask: 'ask' }[d.ev] || null;
  };
  var on = function (s) { return (s.rules && s.rules.on) || {}; };
  R.get = function (s, k) { if (k === 'rival') { var f = s.fa && s.fa.rival; return f && f.mode === 'auto' && f.all ? { i: 0, cap: f.cap } : null; } return on(s)[k] || null; };
  R.any = function (s) { return Object.keys(R.K).some(function (k) { return !!R.get(s, k); }); };
  R.def = function (s, k) { return k === 'rival' ? I.faDef(s) : T()[k] || 0; };
  var st = function (s) { if (!s.rules) s.rules = { on: {}, y: null, log: [] }; if (!s.rules.y) s.rules.y = { year: CW.year(s.t), n: {}, v: {} }; return s.rules; };
  // Bu yıl kuralla kapanan dosya sayısı ve harcanan (okur, değiştirmez)
  R.used = function (s, k) { var y = s.rules && s.rules.y, now = y && y.year === CW.year(s.t); return { n: now && y.n[k] || 0, v: k === 'rival' ? (s.fa && s.fa.rival && s.fa.rival.year === CW.year(s.t) ? s.fa.rival.spent : 0) || 0 : now && y.v[k] || 0 }; };
  R.set = function (s, k, v, i) {
    var K = R.K[k]; if (!K) return CW.fail('Bilinmeyen kural'); var z = st(s), old = R.get(s, k), f;
    if (v === false || v === null) { if (k === 'rival') { f = I.fa(s).rival; f.mode = 'ask'; delete f.all; } delete z.on[k]; return CW.ok('Kural kapandı: ' + K.name + '. Bu dosyalar yeniden size gelecek.'); }
    var cap = v === true || v === undefined ? (old ? old.cap : R.def(s, k)) : +v; if (!isFinite(cap) || cap < 0) return CW.fail('Yıllık sınır sıfır ya da daha büyük olmalı');
    if (k === 'rival') { f = I.fa(s).rival; f.mode = 'auto'; f.all = 1; f.cap = cap; } else z.on[k] = { i: i === undefined ? (old ? old.i : k === 'renew' || k === 'ask' ? 1 : k === 'inst' ? 2 : 0) : i, cap: cap }; // uzatmada hazır seçim yardımsızdır
    return CW.ok('Kural açık: ' + K.name + (k === 'renew' || k === 'ask' || k === 'org' || k === 'inst' || k === 'plant' || k === 'home' ? ' (' + R.optName(s, k) + ')' : '') + (K.unit ? ', yılda en çok ' + CW.fmt(cap, k === 'rival' ? 0 : 1) + ' ' + K.unit : '') + '.');
  };
  R.optName = function (s, k) { var o = R.get(s, k); return o && OPT[k] ? OPT[k][o.i] : k === 'req' && o && o.i === 1 ? 'reddet' : ''; };
  // V0.12: "Bakanların yatırım önerileri" cevabı: 0 bakanlığa bırak, 1 hepsini başlat, 2 yatırım yapma; tek bir önerinin seçimi kural olmaz (null)
  var homePick = function (s, d, idx) { var O = Ev.options(s, d); return idx === 0 ? 0 : idx === O.length - 1 ? 2 : O[idx] && /de başlat \(yılda/.test(O[idx].t) ? 1 : null; };
  // Kararı gerektirmeyen dosya (yatışmış anlaşmazlık, elden çıkmış tesis, geçersiz öneri): cevabı alışkanlık sayacını bozmaz
  var stale = function (s, d) { return d.ev === 'inst_dispute' ? Ev.options(s, d).length < 3 : d.ev === 'plant_old' ? !CW.Plant.get(s, d.ctx.p) : d.ev === 'home_offer' ? Ev.options(s, d).length < 3 : false; };
  // Dosya kapanmadan önce okunur: { d, i } — i -1 ise bu cevap kural olamaz; dosya kurala girmiyorsa ya da karar gerektirmiyorsa null
  R.mark = function (s, d, idx) { if (!d || !R.of(d) || stale(s, d)) return null; return { d: d, i: R.learn(s, d, idx) ? R.pickOf(s, d, idx) : -1 }; };
  // Kural açıkken yine de oyuncuya gelen dosyanın sebebi (Washington dosyası sebebi kendi metninde yazar)
  R.openWhy = function (s, d) { var k = R.of(d), o = k && R.get(s, k); return !o || k === 'rival' ? '' : 'Bu dosya için kalıcı kural açık' + (R.K[k].unit ? ' (yılda en çok ' + CW.fmt(o.cap, 1) + ' ' + R.K[k].unit + ', bu yıl kullanılan ' + CW.fmt(R.used(s, k).v, 1) + ')' : '') + ', ama dosya kurala sığmadığı için size geldi.'; };
  // Dosya kartındaki "Bundan sonra hep böyle yap": verilen cevabı kurala çevirir. Uygun değilse null.
  R.learn = function (s, d, idx) {
    var k = R.of(d); if (!k) return null; idx = +idx;
    if (k === 'renew') { var o = Ev.options(s, d)[idx]; return o && /^(Uzat|Hepsini uzat|Yardımsız uzat)/.test(o.t) ? k : null; }
    if (k === 'rival') { var p = Ev.options(s, d)[idx]; return p && /karşı teklif|karşıla|yetki ver/i.test(p.t) ? k : null; }
    if (k === 'req') return idx === 0 || idx === 1 && d.kind === 'proposal' ? k : null; // kısmi cevap "hep reddet" kuralına dönüşmez
    if (stale(s, d)) return null; if (k === 'home') return homePick(s, d, idx) === null ? null : k;
    return OPT[k][idx] ? k : null;
  };
  // V0.11.5: oyuncunun aynı tür dosyaya üst üste verdiği aynı cevap. Üçüncüden sonra kutu öne çıkar; kural kendiliğinden açılmaz.
  var kind = function (d) { return R.of(d) + '|' + (d.ev || d.prop && d.prop.kind || ''); };
  R.answered = function (s, d, i) { if (!R.of(d)) return; var key = kind(d); var z = st(s), m = z.same || (z.same = {}), o = m[key]; if (o && o.i === i) o.n++; else m[key] = { i: i, n: 1 }; };
  R.habit = function (s, d) { var k = R.of(d), o = k && s.rules && s.rules.same && s.rules.same[kind(d)]; return o && o.i >= 0 && o.n >= T().habit ? { n: o.n, opt: OPT[k] ? OPT[k][o.i] : k === 'rival' ? 'karşı teklif ver' : o.i === 1 ? 'reddet' : 'kabul et' } : null; };
  // Verilen cevabın kuraldaki karşılığı (dosya kapanmadan önce okunur)
  R.pickOf = function (s, d, idx) { var k = R.of(d), o; if (k === 'renew') { o = Ev.options(s, d)[+idx]; return o && /^Yardımsız/.test(o.t) ? 1 : 0; } if (k === 'home') return homePick(s, d, +idx) || 0; return k === 'rival' ? 0 : +idx; };
  R.teach = function (s, d, idx) { var k = R.learn(s, d, idx); if (!k) return CW.fail('Bu cevap kural olamaz: yalnız bu dosya kapandı.'); return R.set(s, k, true, R.pickOf(s, d, idx)); };

  // ---------- Dosyayı kuralla kapatma ----------
  var count = R.count = function (s, k, n, v) { var y = st(s).y; if (y.year !== CW.year(s.t)) R.close(s); y = s.rules.y; y.n[k] = (y.n[k] || 0) + n; if (v) y.v[k] = CW.round((y.v[k] || 0) + v, 3); };
  var log = function (s, t) { var L = st(s).log; L.unshift({ t: s.t, txt: t }); if (L.length > 24) L.length = 24; };
  var gone = function (s, d) { s.decisions = s.decisions.filter(function (x) { return x !== d; }); s.notes = s.notes.filter(function (n) { return n.link !== 'decision:' + d.id; }); };
  // Bir bölümü kapanan dosya: kalan konularla yeniden yazılır
  var rewrite = function (s, d) { var f = Ev.DEFS[d.ev]; d.title = f.titleFn ? f.titleFn(s, d.ctx) : f.title; d.text = f.text(s, d.ctx); d.optLabels = f.opts(s, d.ctx).map(function (o) { return { t: o.t, danger: !!o.danger }; }); s.notes.forEach(function (n) { if (n.link === 'decision:' + d.id) { n.title = 'Karar bekleyen dosya: ' + d.title; n.text = d.text; } }); };
  var foe = function (s, id) { return CW.Orders && CW.Orders.foe(s, id); };
  var FREE = { trade: 1, clearing: 1, cultural: 1, nonaggression: 1 };
  var DO = {
    org: function (s, d, o) { if (o.i === 0 && s.econ.reserves < T().orgRes || !Ev.choose(s, d.id, o.i).ok) return; gone(s, d); count(s, 'org', 1); log(s, d.title + ': ' + OPT.org[o.i]); }, // V0.11.5
    inst: function (s, d, o) { var L = Ev.options(s, d), one = L.length < 3; if (!Ev.choose(s, d.id, one ? 0 : o.i).ok) return; gone(s, d); count(s, 'inst', 1); log(s, d.title + ': ' + (one ? 'kendiliğinden yatıştı' : L[o.i].t)); },
    ask: function (s, d, o) { // V0.11.3
      var hard = function (i) { return o.i === 0 && /^(foe|yard)/.test(i.k); }, go = d.ctx.items.filter(function (i) { return !hard(i); }), stay = d.ctx.items.filter(hard); if (!go.length) return;
      if (stay.length) { d.ctx.items = stay; rewrite(s, d); } else gone(s, d);
      count(s, 'ask', stay.length ? 0 : 1); log(s, d.title + ' (' + go.map(function (i) { return CW.cname(s, i.id); }).join(', ') + '): ' + OPT.ask[o.i]); CW.Orders.answer(s, { oid: d.ctx.oid, items: go }, o.i);
    },
    plant: function (s, d, o, u) { var P = CW.Plant, x = P.get(s, d.ctx.p), c = x && o.i < 2 ? P.quote(s, x, o.i ? 'dom' : 'new').rub : 0; if (x && (u + c > o.cap + 1e-9 || Ev.options(s, d)[o.i].why)) return; var tx = d.title; if (!Ev.choose(s, d.id, x ? o.i : 0).ok) return; gone(s, d); count(s, 'plant', 1, c); log(s, tx + ': ' + OPT.plant[o.i]); },
    home: function (s, d, o, u) { var HI = CW.HomeInv, sum = 0, nm = []; if (o.i === 2) { gone(s, d); count(s, 'home', 1); log(s, d.title + ': ' + OPT.home[2]); return; } HI.offers(s).forEach(function (x) { var v = HI.view(s, x); if (u + sum + v.year > o.cap + 1e-9 || !HI.start(s, x).ok) return; sum += v.year; nm.push(v.title); }); if (!nm.length && HI.offers(s).length) return; gone(s, d); count(s, 'home', 1, sum); log(s, d.title + ': ' + (nm.length ? nm.join(', ') + ' (yılda ' + rub(sum) + ')' : 'sınıra sığan öneri yok')); },
    renew: function (s, d, o) {
      var left = [], n = 0, names = [], cut = [], ends = [];
      N.items(s, d.ctx).forEach(function (i) {
        var p = i.t.parties.filter(function (x) { return x !== 'SU'; });
        if (p.some(function (id) { return foe(s, id); })) { left.push(i.t.id); return; }
        var v = i.can.full ? 'full' : i.can.sweet && FREE[i.sw.c.type] ? 'sweet' : i.can.lean ? 'lean' : i.can.sweet ? null : 'end';
        if (o.i === 1 && i.hasAid) v = i.can.lean ? 'lean' : !i.L ? 'end' : i.can.full || i.can.sweet ? null : 'end'; // yalnız yardımdan oluşan anlaşma süresinde biter
        if (v === null) { left.push(i.t.id); return; }
        if (v === 'end' && o.i === 1 && i.hasAid && !i.L) { N.act(s, i, v); cut.push(i); ends.push(i.who); }
        if (v === 'lean') cut.push(i);
        if (v !== 'end' && N.act(s, i, v)) { n++; names.push(i.who); }
      });
      var lt = cut.length ? '. ' + N.leanTxt(s, cut) : '';
      if (left.length) { if (left.length < d.ctx.tids.length) { d.ctx.tids = left; d.ctx.c = s.treaties.filter(function (t) { return t.id === left[0]; })[0].parties.filter(function (x) { return x !== 'SU'; })[0]; delete d.ctx.by; rewrite(s, d); } if (n) { count(s, 'renew', 0); log(s, n + ' anlaşma uzadı: ' + names.join(', ') + lt); s.rules.y.ext = (s.rules.y.ext || 0) + n; } return; }
      gone(s, d); count(s, 'renew', 1); s.rules.y.ext = (s.rules.y.ext || 0) + n; log(s, d.title + ': ' + (n ? n + ' anlaşma uzadı (' + names.join(', ') + ')' : ends.length ? 'yalnız yardımdan oluşan anlaşma süresinde biter (' + ends.join(', ') + ')' : 'uzatmak isteyen yok, süresinde biter') + lt);
    },
    rival: function (s, d) {
      var r = I.fa(s).rival;
      if (d.ev === 'rival_dossier') { var ids = (d.ctx.ids || []).filter(function (id) { return s.countries[id] && s.countries[id].alive; }), left = I.cover(s, ids); if (!left.length) gone(s, d); else if (left.length < ids.length) { d.ctx.ids = left; rewrite(s, d); } return; }
      var c = s.countries[d.ctx.cid], cost = c ? (d.ev === 'us_rival' ? CW.USStrat.rivalCost(c) : I.counterCost(c, s)) : 0; if (r.spent + cost > r.cap || !Ev.choose(s, d.id, 0).ok) return;
      gone(s, d); r.spent += cost; s.rules.y.usd = (s.rules.y.usd || 0) + cost; count(s, 'rival', 1); log(s, d.title + ': ' + (c ? c.name + ' için ' : '') + CW.fmt(cost) + ' milyon $');
    },
    rep: function (s, d, o, u) {
      var r = s.reps[d.ctx.rep], P = s.econ.P, v = o.i === 0 && r && r.invest < 3 ? 0.25 * Math.max(0.5, r.pop / 10) * P : 0; if (u + v > o.cap + 1e-9 || !Ev.choose(s, d.id, o.i).ok) return;
      gone(s, d); count(s, 'rep', 1, v); log(s, d.title + ' (' + (r ? r.name : '') + '): ' + OPT.rep[o.i] + (v ? ', yılda ' + rub(v) : ''));
    },
    state: function (s, d, o, u) {
      var P = s.econ.P, id = d.ctx.c, v = o.i === 0 ? 40 * 0.002 * P : o.i === 2 ? 0.4 * P : 0; if (u + v > o.cap + 1e-9 || o.i !== 3 && foe(s, id) || !Ev.choose(s, d.id, o.i).ok) return;
      gone(s, d); count(s, 'state', 1, v); log(s, CW.cname(s, id) + ' başvurusu: ' + OPT.state[o.i] + (v ? ', yılda ' + rub(v) : ''));
    },
    req: function (s, d, o, u) {
      if (d.ev === 'need_apply') { if (o.i === 0) { var an = CW.Needs.takeAll(s, d.ctx, null); gone(s, d); count(s, 'req', 1); log(s, d.title + ': ' + an + ' ülke şartsız kabul edildi'); } else if (Ev.choose(s, d.id, 3).ok) { gone(s, d); count(s, 'req', 1); log(s, d.title + ': reddedildi'); } return; } // V0.11.2
      if (d.ev === 'need_renew') { // önce en gerekli ülke; sınıra ve dövize sığan karşılanır, ötekiler kendi karar verir
        var ND = CW.Needs, W = ND.renewList(s, d.ctx).sort(function (a, b) { return ND.our(s, b.id) - ND.our(s, a.id) || (a.id < b.id ? -1 : 1); }), take = [], sum = 0, usd = 0, war = o.i === 0 ? W.filter(function (w) { return foe(s, w.id); }) : []; // müttefikimizin düşmanı olan ülkenin isteği dosyada kalır, oyuncuya sorulur
        if (war.length) { W = W.filter(function (w) { return war.indexOf(w) < 0; }); if (!W.length) return; }
        if (o.i === 0) W.forEach(function (w) { if (u + sum + w.a.rub <= o.cap + 1e-9 && ND.fxOk(s, { usd: usd + w.a.usd })) { take.push(w.id); sum += w.a.rub; usd += w.a.usd; } });
        var z = ND.renewDo(s, W, take); if (war.length) d.ctx.ids = war.map(function (w) { return w.id; }); else gone(s, d); count(s, 'req', 1, sum); log(s, d.title + ': ' + z.ok.length + ' istek karşılandı' + (sum ? ', yılda ' + rub(sum) : '') + (z.down.length ? '; ekonomik ortaklığa inen: ' + z.down.map(function (id) { return CW.cname(s, id); }).join(', ') : '')); return;
      }
      var v = o.i === 0 ? Dp.draftCost(s, d.prop) : 0, dead = Dp.validate(s, d.prop); if (!dead && o.i === 0 && (u + v > o.cap + 1e-9 || foe(s, d.prop.from) || Dp.cuts(s, d.prop).length)) return; // yardımı küçülten istek oyuncuya sorulur
      if (!Dp.answer(s, d.id, !dead && o.i === 0).ok) return; gone(s, d); count(s, 'req', 1, v); log(s, d.title + ': ' + (dead ? 'teklif düştü' : o.i === 0 ? 'kabul edildi' + (v ? ', yılda ' + rub(v) : '') : 'reddedildi'));
    }
  };
  // Yıl sonu: tek satırlık özet
  R.close = function (s) {
    var y = s.rules.y, L = Object.keys(R.K).filter(function (k) { return y.n[k]; }).map(function (k) { return y.n[k] + ' ' + R.K[k].done + (k === 'renew' && y.ext ? ' (' + y.ext + ' anlaşma uzadı)' : y.v[k] ? ' (yılda ' + rub(y.v[k]) + ')' : k === 'rival' && y.usd ? ' (' + CW.fmt(y.usd) + ' milyon $)' : ''); }), n = CW.sum(Object.keys(y.n), function (k) { return y.n[k]; });
    if (n) CW.note(s, 'politics', 'Kurallar ' + y.year + ' yılında ' + n + ' dosyayı kapattı', L.join(', ') + '.', 'files');
    s.rules.y = { year: CW.year(s.t), n: {}, v: {} };
  };
  R.month = function (s) {
    if (s.rules && s.rules.y && s.rules.y.year !== CW.year(s.t)) R.close(s);
    if (!R.any(s)) return;
    s.decisions.slice().forEach(function (d) { var k = R.of(d), o = k && DO[k] && R.get(s, k); if (o) DO[k](s, d, o, R.used(s, k).v); });
  };
  R.view = function (s) { return Object.keys(R.K).map(function (k) { var o = R.get(s, k), u = R.used(s, k); return { k: k, i: o ? o.i : null, name: R.K[k].name, note: R.K[k].note, unit: R.K[k].unit || null, on: !!o, cap: o ? o.cap : R.def(s, k), opt: R.optName(s, k), n: u.n, v: u.v }; }); };
})();
