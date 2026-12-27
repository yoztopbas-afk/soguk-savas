// V0.10.3: uyumsuzluktan doğan blok krizleri. CW.Bloc'un akışını ve dosyalarını kullanır (bl_demand → bl_react → bl_end); yeni pencere türü yoktur.
//  revision — revizyonizm suçlaması (Çin, Arnavutluk): 20. Kongre, yumuşama ve reformcu çizgi biriktirir. Kopuş Çin'in var olan
//   kopuş hesabına (sinoPolemic, relBase), Arnavutluk'ta bloktan ayrılığa bağlanır; eşitlik krizi (china) ayrı konu olarak kalır.
//  movement — müttefikte reform hareketi: ya Moskova değişmiş, oradaki sert yönetim değişmemiştir (up), ya da oradaki yol
//   Moskova'nın sınırını aşmıştır (far). V0.10.3.1: herkes sert çizgideyken de düşük halk havası ve yavaş büyüme geçim protestosu
//   doğurur (home). Polonya, Macaristan ve Prag olayları beklerken ya da yeni yaşanmışken açılmaz.
//  dispute — iki komşu müttefikin anlaşmazlığı: çizgileri ayrı düşmüştür ya da (V0.10.3.1) sıkıntı ve gerginlik eski konuyu büyütmüştür; Moskova arabulucudur.
// Rastgelelik kullanmaz. Katsayılar CW.TUNE.bloc.ln — KALİBRASYON.
(function () {
  'use strict';
  var B = CW.Bloc, H = CW.Conseq.h, K = B.KINDS, Ln = CW.Line;
  var T = function () { return CW.TUNE.bloc.ln; };
  var trust = function (s, id) { return s.rel[id] ? s.rel[id].SU.trust : 0; };
  var gw = function (s, id, k) { return CW.Goals ? CW.Goals.w(s, id, k) : 0.5; };
  var nm = function (s, id) { return s.countries[id].name; };
  var pay = function (s, bn) { s.flags.festivalCost = (s.flags.festivalCost || 0) + bn / 2; }; // toplam gider bn milyar ₽ (line.js ile aynı yol)
  var shock = function (s, m) { CW.Politics.factionShock(s, m); };
  // Senaryolu olay (Polonya Ekimi, Macaristan, Prag) kapıdaysa ya da üç yıl içinde yaşandıysa o ülkede yeni hareket açılmaz
  B.scripted = function (s, id) {
    var ev = CW.Powers.SCRIPT[id]; if (!ev) return false; var last = s.events['last_' + ev];
    if (last !== undefined) return s.t - last < T().scriptGap; var D = CW.Events.DEFS[ev]; return !!(D && D.cond && D.cond(s)) || (s.events.timed || []).some(function (x) { return x.id === ev; });
  };
  var step = function (s, x, d) { var C = B.cur(s, x); C.lean += d; C.at = s.t; };
  var answer = function (s, x, a) { var C = B.cur(s, x); C.ans = a; C.at = s.t; };

  // ---------- Revizyonizm suçlaması ----------
  var heresy = function (s) { var F = s.flags; return F.destalin !== undefined ? T().destalin * Math.pow(0.5, (s.t - F.destalin) / 150) : F.destalinPartial !== undefined ? T().partial * Math.pow(0.5, (s.t - F.destalinPartial) / 150) : 0; };
  var base = function (s, id, d) { var c = s.countries[id]; c.relBase = c.relBase || {}; c.relBase.SU = CW.clamp((c.relBase.SU || 0) + d, -80, 60); };
  var charge = function (s) { var F = s.flags; return F.destalin !== undefined ? 'Stalin\'in reddedilmesini' : s.laws.press >= 2 ? 'basının açılmasını' : s.laws.planning >= 1 ? 'piyasaya dönük reformları' : 'Batı ile yumuşamayı'; };
  K.revision = {
    name: 'Revizyonizm suçlaması', calm: 1,
    cands: function (s) { return ['CHN', 'ALB'].filter(function (id) { return K.revision.valid(s, { cid: id }); }).map(function (id) { return { cid: id }; }); },
    valid: function (s, C) { return Ln.bound(s, C.cid) && Ln.of(s, C.cid) === 'hard' && !(C.cid === 'CHN' && (s.flags.sinoSplit || s.flags.sinoPolemic)); },
    press: function (s, id) { var f = Ln.fit(s, id), h = heresy(s); if (CW.year(s.t) < 1956 || !f || f.v >= 0 && h < 8) return -99; return h - f.v * 13 + (s.flags.armsControl || s.us.posture === 'detente' ? 6 : 0) + 18 * gw(s, id, 'lead') + (id === 'ALB' ? 22 : 0) - Math.max(0, trust(s, id)) * 0.12; },
    want: function (s, id) { return 26 + 16 * gw(s, id, 'lead') + heresy(s) * 0.2; },
    demand: function (c, s) { return CW.ek(c.name, 'in') + ' parti gazetesi ' + (s ? charge(s) : 'Moskova\'nın yeni çizgisini') + ' "revizyonizm" diye niteledi ve bunun kardeş partiler önünde düzeltilmesini istiyor. Mektup henüz yayımlanmadı.'; },
    react: function (c) { return c.name + ' mektubu bütün kardeş partilere açık olarak gönderdi: "Lenin\'in yolundan sapanlar kampa önderlik edemez." Öteki başkentler Moskova\'nın cevabını bekliyor.'; },
    end: function (c) { return c.name + ' yönetimi iki çizginin aynı kampta duramayacağını söylüyor. Ortak bir metin için son görüşme yapılacak.'; },
    again: { cond: 'Tartışmanın kapalı tutulmasını artık yeterli görmüyor; açık bir düzeltme istiyor.', give: 'Ortak bildirinin kâğıt üzerinde kaldığını söylüyor.', back: 'Bu kez öteki partilerden topladığı imzalarla geliyor.', force: 'Bu kez susmayacaklarını söylüyorlar.' },
    give: 'Uzlaş: Stalin\'in hizmetlerini de anan ortak bildiri', cond: 'Görüş ayrılığını kabul et, tartışmayı parti kanallarında tut',
    settle: function (s, C, a) {
      var n = nm(s, C.cid);
      if (a === 'no') { base(s, C.cid, -4); H.rem(s, C.cid, 'snub', -4, 'Moskova eleştirimizi susturdu'); return { res: 'back', how: null, txt: n + ' suçlamayı geri çekti; çizgi ayrılığı kapanmadı.' }; }
      return { res: 'cond', how: null, txt: n + ' ile görüş ayrılığı kapalı kapılar ardında kalacak.' };
    },
    grant: function (s, C, late) {
      base(s, C.cid, late ? 6 : 10); H.rem(s, C.cid, 'treaty', late ? 5 : 9, 'Ortak bildiri: çizgi birliği'); if (s.sats[C.cid]) H.mood(s.sats[C.cid], 5);
      if (s.line) { s.line.p.stalin = Math.min(100, s.line.p.stalin + 6); s.line.p.reformist = Math.max(0, s.line.p.reformist - 6); }
      shock(s, { reform: -6, techno: -2, hard: 5 }); s.culture.soft -= 3; if (late) s.culture.prestige -= 2;
      return { res: 'give', how: null, txt: 'Moskova ve ' + nm(s, C.cid) + ' ortak bildiri imzaladı; reform söylemi yumuşatıldı.' };
    },
    opts: function (s, x, at) {
      var c = s.countries[x.cid], ok = B.gone, alb = x.cid === 'ALB', grant = function (late) { return function (s2) { var g = K.revision.grant(s2, B.cur(s2, x), late); B.finish(s2, g.res, g.how, g.txt); }; };
      if (at === 'demand') return [
        { t: K.revision.give, ok: ok, now: 'Güven düzelir; reformcular kırılır, dış itibar azalır.', later: 'Moskova\'nın çizgisi biraz sertliğe kayar.', eff: grant(false) },
        { t: K.revision.cond, ok: ok, now: 'Kimse geri adım atmış sayılmaz; karşı taraf teklifi tartar.', later: 'Kabul ederse suçlama kapanır. Yetersiz bulursa açık polemik başlar.', eff: function (s2) { answer(s2, x, 'cond'); CW.hist(s2, 'Moskova ' + CW.ek(c.name, 'e') + ' tartışmayı kapalı tutmayı önerdi.', 1, 'diplomacy'); } },
        { t: 'Reddet: çizgimizi kimseye onaylatmayız', ok: ok, now: 'Reformcular memnun, sertlik yanlıları hoşnutsuz; güven azalır.', later: 'Geri çekilebilirler ya da mektubu açıklarlar.', eff: function (s2) { answer(s2, x, 'no'); base(s2, x.cid, -3); H.rem(s2, x.cid, 'snub', -6, 'Moskova eleştirimizi reddetti'); shock(s2, { reform: 3, hard: -3 }); CW.hist(s2, 'Moskova revizyonizm suçlamasını reddetti (' + c.name + ').', 1, 'diplomacy'); } }];
      if (at === 'react') return [
        { t: 'Ortak bildiriyi şimdi imzala', ok: ok, now: 'Kriz kapanır; baskı altında verildiği için itibar da azalır.', later: 'Moskova\'nın çizgisi biraz sertliğe kayar.', eff: grant(true) },
        { t: 'Uzmanları ve kredileri geri çek', danger: true, ok: ok, now: 'Büyümesi ve güveni bozulur.', later: 'Geri adım atabilir; atmazsa kopuşa daha hazır olur.', eff: function (s2) { c.g -= 0.006; base(s2, x.cid, -6); H.rem(s2, x.cid, 'threat', -6, 'Sovyet uzmanları geri çekildi'); step(s2, x, 8 + Math.min(12, (c.dep || 0) * 0.25)); CW.hist(s2, 'Moskova ' + CW.ek(c.name, 'den') + ' uzmanlarını çekti.', 2, 'diplomacy'); } },
        { t: 'Kardeş partiler konferansı topla', ok: ok, now: 'Gideri 0,4 milyar ₽. Çizgimize uyan müttefikler bizi, uymayanlar karşı tarafı destekler (şu an ' + rally(s, x.cid).join(' – ') + ').', later: 'Destek çoksa suçlama yalnız kalır.', eff: function (s2) { var r = rally(s2, x.cid); pay(s2, 0.4); step(s2, x, CW.clamp(6 + (r[0] - r[1]) * 3, -4, 20)); CW.hist(s2, 'Kardeş partiler konferansı ' + CW.ek(c.name, 'in') + ' suçlamasını tartıştı (' + r.join(' – ') + ').', 2, 'diplomacy'); } }];
      return [
        { t: 'Ayrılığı dondur: ittifak sürsün, tartışma da', ok: ok, now: 'Güven azalır, kampın birliği ve Moskova\'nın itibarı zedelenir; ittifak bozulmaz.', later: 'Suçlama yıllar sonra yeniden açılabilir.', eff: function (s2) { base(s2, x.cid, -5); H.coh(s2, -0.02); s2.culture.prestige -= 3; B.finish(s2, 'freeze', null, CW.ek(c.name, 'in') + ' suçlaması cevapsız kaldı; iki çizgi aynı kampta sürüyor.'); } },
        { t: 'Ortak bildiriyi imzala', ok: ok, now: 'Kriz kapanır; reformcular kırılır, itibar azalır.', later: 'Moskova\'nın çizgisi biraz sertliğe kayar.', eff: grant(true) },
        { t: alb ? 'Bloktan ayrılmalarına engel olma' : 'Polemiği açıkça üstlen: iki ayrı çizgi', danger: true, ok: ok, now: alb ? 'Arnavutluk Varşova Paktı ve Comecon\'dan ayrılır.' : 'Pekin ile ilişki ağır biçimde bozulur; Sovyet uzmanları döner.', later: alb ? 'Tiran Pekin\'e yaslanır.' : 'Güven yeterince düşerse Çin kamptan resmen ayrılır.', eff: function (s2) {
          if (alb) { if (CW.Needs) CW.Needs.mark(s2, c, 'ideolojik kopuş'); c.suStatus = 'none'; ['WARSAW', 'COMECON'].forEach(function (o) { if (CW.isMember(s2, o, 'ALB')) CW.Diplomacy.leaveOrg(s2, o, 'ALB'); }); s2.mapDirty = true; } else { s2.flags.sinoPolemic = s2.t; base(s2, x.cid, -20); }
          H.rem(s2, x.cid, 'split', -16, 'Sovyet revizyonizmi'); shock(s2, { reform: 3, hard: -5 }); B.finish(s2, 'split', null, 'Moskova ile ' + c.name + ' arasındaki çizgi ayrılığı açık kopuşa dönüştü.'); } }];
    }
  };
  var rally = function (s, id) { var y = 0, n = 0; Ln.allies(s).forEach(function (i) { if (i === id) return; var v = Ln.fit(s, i).v; if (v > 0) y++; else if (v < 0) n++; }); return [y, n]; };

  // ---------- Müttefikte reform hareketi ----------
  var slow = function (s, id) { return Math.max(0, T().slowG - (s.countries[id].g || 0)) * T().slowK; }; // yavaş büyümenin baskısı
  // Çizgisi aynı iki komşu yalnız gerçek bir sıkıntı ya da gerginlik varken kavga eder
  var strained = function (s, a, b) { return (s.sats[a].mood + s.sats[b].mood) / 2 < 50 || slow(s, a) + slow(s, b) > 0 || !!CW.Ties && CW.Ties.trust(s, a, b) + CW.Ties.trust(s, b, a) < 2 * T().badTrust; };
  var lineDir = function (s, id) { var f = Ln.fit(s, id); return !f || f.v >= -0.05 ? null : f.lt === 'hard' ? 'up' : f.lt === 'reform' || f.raw <= -1.5 ? 'far' : null; };
  var dirOf = function (s, id) { var S = H.sat(s, id); return lineDir(s, id) || (s.line && S && S.lt === 'hard' && S.mood < T().homeAt ? 'home' : null); };
  // Moskova'nın kendisi değiştiyse istek "reform talebi" değil, bizi örnek gösteren bir harekettir: aynı ülkede iki ayrı konu açılmaz
  var reformPress = K.reform.press; K.reform.press = function (s, id) { return s.line && dirOf(s, id) === 'up' ? -99 : reformPress(s, id); };
  K.movement = {
    name: 'Müttefikte reform hareketi', calm: 1,
    cands: function (s) { return CW.Powers.SATS.filter(function (id) { return H.sat(s, id) && dirOf(s, id) && !B.scripted(s, id); }).map(function (id) { return { cid: id, dir: dirOf(s, id) }; }); },
    press: function (s, id, X) { var S = H.sat(s, id), f = Ln.fit(s, id); if (S.crushed && s.t - S.crushed < 60) return -99; if (X.dir === 'home') return T().homeBase + Math.max(0, T().homeMood - S.mood) * T().homeK + slow(s, id); return -f.v * 20 + (X.dir === 'up' ? (56 - S.mood) * 1.3 + (s.laws.press >= 2 ? 8 : 0) + 14 : 16 + (S.mood - 45) * 0.4 + CW.Diplomacy.sov(s.countries[id]) * 12); },
    want: function (s, id) { var S = H.sat(s, id), C = s.blocs.cur; return !S ? 0 : C && C.dir === 'far' ? 24 + CW.Diplomacy.sov(s.countries[id]) * 18 : (C && C.dir === 'home' ? 26 : 30) + (56 - S.mood) * 0.8; },
    demand: function (c, s, C) { return C && C.dir === 'home' ? CW.ek(c.name, 'de') + ' fabrikalarda iş yavaşlatma ve geçim protestoları başladı' + ((c.g || 0) < T().slowG ? '; büyüme %' + CW.fmt((c.g || 0) * 100, 1) + ' düzeyine indi' : '') + '. İşçiler ücret, konut ve dolu raf istiyor; sert çizgideki yönetim çözüm bulamıyor ve ne yapacağını Moskova\'ya soruyor.' : C && C.dir === 'far' ? c.name + ' yönetiminin başlattığı değişim Moskova\'nın çizdiği sınırı aşıyor: yeni programda partinin rolü ve blokla ilişkiler de tartışmaya açılmış. Yönetim bunun kendi yolları olduğunu söylüyor ve anlayış bekliyor.' : CW.ek(c.name, 'de') + ' fabrikalar ve üniversiteler Moskova\'daki değişimi örnek gösteriyor: "Moskova\'da olan burada neden olmasın?" Sert çizgideki yönetim ise hareketi durdurmak için arkasında durmamızı istiyor.'; },
    react: function (c, s, C) { return C && C.dir === 'home' ? CW.ek(c.name, 'de') + ' cevabımız fabrikaları yatıştırmadı: grev komiteleri birbirine bağlandı, yerel parti örgütleri taleplere sahip çıkmaya başladı.' : C && C.dir === 'far' ? c.name + ' yönetimi geri adım atmadı; program halk toplantılarında oylanıyor, komşu başkentler kaygılı.' : CW.ek(c.name, 'de') + ' cevabımız iki tarafı da yatıştırmadı: gösteriler büyüdü, yönetim ikiye bölündü.'; },
    end: function (c, s, C) { return C && C.dir === 'home' ? CW.ek(c.name, 'de') + ' genel grev çağrısı yapıldı. Yönetim ya geçim programını kabul edip değişecek ya da Moskova\'nın gücüyle ayakta kalacak.' : C && C.dir === 'far' ? c.name + ' yönetimi programı ilan etmek üzere. Ya bu yolu tanıyacağız ya da durduracağız.' : CW.ek(c.name, 'de') + ' yönetim sokağın denetimini yitiriyor; hareket kendi hükümetini kurmaya hazır.'; },
    again: { cond: 'Çizdiğimiz sınırın artık dar geldiğini söylüyorlar.', give: 'Verdiğimiz onayın geri alınmayacağına dair güvence istiyorlar.', back: 'Hareket yeraltında örgütlendi ve daha kararlı döndü.', force: 'Aynı talepler bu kez partinin içinden geliyor.' },
    give: function (C) { return C.dir === 'home' ? 'Taleplerin yanında dur: yönetim ve ekonomi politikası değişsin' : 'Değişimin yanında dur'; },
    cond: function (C) { return C.dir === 'home' ? 'Yalnız geçim: ücretler ve raflar düzelsin, siyasi düzen değişmesin' : 'Sınır çiz: ekonomide değişim olur, partinin önderliği ve ittifak tartışılmaz'; },
    settle: function (s, C, a) {
      var S = s.sats[C.cid], n = nm(s, C.cid), far = C.dir === 'far';
      if (C.dir === 'home' && a !== 'no') { H.mood(S, 5); return { res: 'cond', how: null, txt: CW.ek(n, 'de') + ' geçim programı kabul edildi; siyasi düzen değişmedi.' }; }
      if (a === 'no') { if (far) S.lt = 'hard'; H.mood(S, -5); H.rem(s, C.cid, 'snub', -4, 'Moskova değişimi durdurdu'); return { res: 'back', how: null, txt: far ? n + ' programı geri çekti; yönetim sert çizgiye döndü.' : CW.ek(n, 'deki') + ' hareket söndü; yönetim yerinde kaldı.' }; }
      H.mood(S, 5); if (s.line) s.line.sch[C.cid] = { v: CW.round(Ln.school(s, C.cid) + 14, 2), t: s.t };
      return { res: 'cond', how: 'half', txt: CW.ek(n, 'de') + ' değişim Moskova\'nın çizdiği sınırlar içinde kaldı.' };
    },
    grant: function (s, C, late) {
      var S = s.sats[C.cid], c = s.countries[C.cid], far = C.dir === 'far'; if (!far) S.lt = 'reform'; H.mood(S, far ? 10 : 14); c.stab = CW.clamp(c.stab + 0.05, 0.05, 0.95); if (C.cid === 'CSK') c.flags.reformed = s.t;
      H.rem(s, C.cid, 'visit', late ? 4 : 8, 'Moskova değişimin yanında durdu'); H.coh(s, -0.02); shock(s, { hard: -5, sec: -2, reform: 4 }); if (late) s.culture.prestige -= 2;
      return { res: 'give', how: 'give', txt: far ? 'Moskova ' + CW.ek(c.name, 'in') + ' kendi yolunu tanıdı.' : CW.ek(c.name, 'de') + ' reformcu bir yönetim Moskova\'nın desteğiyle işbaşına geldi.' };
    }
  };

  // ---------- İki müttefikin anlaşmazlığı ----------
  B.PAIRS = [ // [a, b, konu, ağırlık] — konular bilinen gerçek anlaşmazlıklardır; ağırlık KALİBRASYON
    ['HUN', 'ROU', 'Transilvanya\'daki Macar azınlığının hakları', 6], ['POL', 'DDR', 'Oder ağzındaki sınır suları ve kömür fiyatları', 10], ['CSK', 'HUN', 'Tuna üzerindeki ortak baraj ve Slovakya\'daki Macarlar', 9],
    ['ROU', 'BGR', 'Tuna kıyısındaki sanayi kirliliği ve Dobruca', 4], ['CSK', 'POL', 'Teşen bölgesi ve transit yolları', 8], ['DDR', 'CSK', 'makine sanayisinde hangi ülkenin neyi üreteceği', 9]
  ];
  var pairOf = function (a, b) { return B.PAIRS.filter(function (p) { return p[0] === a && p[1] === b; })[0] || ['', '', 'ortak projeler', 6]; };
  var both = function (s, C, f) { [C.cid, C.b].forEach(function (i) { if (s.sats[i]) f(i, s.sats[i]); }); };
  K.dispute = {
    name: 'İki müttefikin anlaşmazlığı', calm: 1, words: ['uzlaşma yakın', 'taraflar pazarlık ediyor', 'taraflar uzlaşmaya yanaşmıyor'],
    cands: function (s) { return B.PAIRS.filter(function (p) { return H.sat(s, p[0]) && H.sat(s, p[1]) && (s.sats[p[0]].lt !== s.sats[p[1]].lt || s.line && strained(s, p[0], p[1])) && !B.scripted(s, p[0]) && !B.scripted(s, p[1]); }).map(function (p) { return { cid: p[0], b: p[1] }; }); },
    valid: function (s, C) { return !!(H.sat(s, C.cid) && C.b && H.sat(s, C.b)); },
    press: function (s, id, X) { var tr = CW.Ties ? (CW.Ties.trust(s, id, X.b) + CW.Ties.trust(s, X.b, id)) / 2 : 0;
      if (s.sats[id].lt === s.sats[X.b].lt) return T().sameBase + pairOf(id, X.b)[3] + 8 * (gw(s, id, 'autonomy') + gw(s, X.b, 'autonomy')) + Math.max(0, 50 - (s.sats[id].mood + s.sats[X.b].mood) / 2) + (slow(s, id) + slow(s, X.b)) / 2 + (T().tense - tr) * T().tenseK; // V0.10.3.1
      return 23 + pairOf(id, X.b)[3] + 8 * (gw(s, id, 'autonomy') + gw(s, X.b, 'autonomy')) + Math.max(0, 50 - (s.sats[id].mood + s.sats[X.b].mood) / 2) * 0.5 - tr * 0.1; },
    want: function (s, id) { var C = s.blocs.cur; return 38 + pairOf(id, C.b)[3] * 0.7 - Math.max(0, trust(s, C.b)) * 0.12; },
    demand: function (c, s, C) { var d = s.countries[C.b]; return c.name + ' ile ' + d.name + ' arasındaki anlaşmazlık parti gazetelerine taşındı. Konu: ' + pairOf(C.cid, C.b)[2] + '. ' + (s.sats[C.cid].lt !== s.sats[C.b].lt ? 'Çizgileri de ayrı: ' + c.name + ' ' + Ln.ALLY[s.sats[C.cid].lt] + ', ' + d.name + ' ' + Ln.ALLY[s.sats[C.b].lt] + '.' : (s.sats[C.cid].mood + s.sats[C.b].mood) / 2 < 50 || slow(s, C.cid) + slow(s, C.b) > 0 ? 'Çizgileri aynı; kavgayı büyüten geçim sıkıntısı: iki yönetim de kendi halkına komşuyu suçlu gösteriyor.' : 'Çizgileri aynı, ama aralarındaki güven zayıf.') + ' İkisi de Moskova\'nın kendisini haklı bulmasını istiyor.'; },
    react: function (c, s, C) { return 'Komisyon tıkandı: ' + c.name + ' ile ' + s.countries[C.b].name + ' sınır geçişlerini yavaşlattı ve ortak projeleri askıya aldı.'; },
    end: function (c, s, C) { return c.name + ' ile ' + s.countries[C.b].name + ' büyükelçilerini geri çağırmaya hazırlanıyor. Moskova\'nın son sözü bekleniyor.'; },
    again: { cond: 'Komisyonun kararlarına uyulmadığını söylüyorlar.', give: '', back: 'Aynı anlaşmazlık yeniden gazetelerde.', force: '' }, give: '', cond: '',
    settle: function (s, C) { both(s, C, function (i, S) { H.mood(S, 3); H.rem(s, i, 'visit', 4, 'Moskova anlaşmazlığımızda hakemlik yaptı'); }); CW.remember(s, C.cid, C.b, 'treaty', 6, 'Moskova\'nın arabuluculuğu'); CW.remember(s, C.b, C.cid, 'treaty', 6, 'Moskova\'nın arabuluculuğu'); H.coh(s, 0.02); s.culture.prestige += 1; return { res: 'cond', how: null, txt: nm(s, C.cid) + ' ile ' + nm(s, C.b) + ' Moskova\'nın arabuluculuğunda uzlaştı.' }; },
    opts: function (s, x, at) {
      var C0 = B.cur(s, x) || { cid: x.cid, b: x.cid }, a = s.countries[C0.cid], b = s.countries[C0.b], ok = B.gone;
      var side = function (w, l, res) { return { t: CW.ek(w.name, 'in') + ' yanında dur', ok: ok, now: w.name + ' memnun; ' + CW.ek(l.name, 'de') + ' güven ve halk havası bozulur, blok uyumu azalır.', later: 'Kaybeden taraf bunu unutmaz' + (s.sats[l.id].lt === 'hard' && CW.Diplomacy.sov(l) > 0.5 ? ' ve ulusal çizgiye kayabilir.' : '.'), eff: function (s2) {
        H.rem(s2, w.id, 'visit', 7, 'Moskova anlaşmazlıkta bizi haklı buldu'); H.mood(s2.sats[w.id], 4); H.rem(s2, l.id, 'snub', -9, 'Moskova ' + CW.ek(w.name, 'in') + ' tarafını tuttu'); H.mood(s2.sats[l.id], -6); CW.remember(s2, l.id, w.id, 'snub', -8, pairOf(C0.cid, C0.b)[2]); H.coh(s2, -0.02);
        if (at === 'end' && s2.sats[l.id].lt === 'hard' && CW.Diplomacy.sov(l) > 0.5) s2.sats[l.id].lt = 'national'; B.finish(s2, res, null, 'Moskova, ' + a.name + '–' + b.name + ' anlaşmazlığında ' + CW.ek(w.name, 'i') + ' haklı buldu.'); } }; };
      var leave = function (s2) { both(s2, C0, function (i) { H.rem(s2, i, 'snub', -3, 'Moskova anlaşmazlığımıza sırt çevirdi'); }); CW.remember(s2, a.id, b.id, 'snub', -6, pairOf(C0.cid, C0.b)[2]); CW.remember(s2, b.id, a.id, 'snub', -6, pairOf(C0.cid, C0.b)[2]); H.coh(s2, -0.04); s2.culture.prestige -= 1; B.finish(s2, 'left', null, a.name + '–' + b.name + ' anlaşmazlığı çözülmeden kaldı.'); };
      if (at === 'demand') return [
        side(a, b, 'sideA'),
        { t: 'Arabulucu ol: ortak komisyon ve Comecon fonu', ok: ok, now: 'Gideri 0,4 milyar ₽; iki taraf da masaya oturur.', later: 'Uzlaşırlarsa blok güçlenir. Komisyon tıkanırsa daha pahalı bir karar gerekir.', eff: function (s2) { pay(s2, 0.4); answer(s2, x, 'cond'); CW.hist(s2, 'Moskova ' + a.name + ' ile ' + b.name + ' arasında arabulucu oldu.', 1, 'diplomacy'); } },
        side(b, a, 'sideB')];
      if (at === 'react') return [
        { t: 'Fonu büyüt: iki tarafa da pay ver', ok: ok, now: 'Gideri 1,2 milyar ₽; ikisinin de havası biraz düzelir.', later: 'Büyük ihtimalle uzlaşırlar.', eff: function (s2) { pay(s2, 1.2); both(s2, C0, function (i, S) { H.mood(S, 2); }); step(s2, x, 20); } },
        { t: 'İki tarafa da sevkiyatı kıs', ok: ok, now: 'İkisinde de güven ve hava bozulur.', later: 'Anlaşmazlığın bedeli yükselir; uzlaşma ihtimali artar.', eff: function (s2) { both(s2, C0, function (i, S) { H.mood(S, -4); H.rem(s2, i, 'threat', -4, 'Moskova sevkiyatı kıstı'); }); step(s2, x, 14); } },
        { t: 'Öteki partileri de masaya çağır', ok: ok, now: 'Bedeli yok; tartışma bütün bloka yayılır, uyum biraz azalır.', later: 'Uzlaşmaya biraz yaklaştırır.', eff: function (s2) { H.coh(s2, -0.01); step(s2, x, 9); } }];
      return [{ t: 'Dosyayı kapat: kendi aralarında çözsünler', ok: ok, now: 'İkisi de kırılır; blok uyumu ve itibar azalır.', later: 'Anlaşmazlık yıllar sonra yeniden açılabilir.', eff: leave }, side(a, b, 'sideA'), side(b, a, 'sideB')];
    }
  };
})();
