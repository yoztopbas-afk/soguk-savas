// V0.10: oyuncunun kendi çizgisinden doğan zincirler (CW.Conseq.KINDS'e eklenir): siyasi tutuklama, silahlanma,
// ekonomik blok kurma, basının açılması. Hepsi yalnızca oyuncunun eylemiyle açılır: müdahalesiz oyunda oluşmazlar.
// Kurallar consequence.js ile aynıdır; rastgelelik yok, koşullar takvime bağlı değildir.
(function () {
  'use strict';
  var Q = CW.Conseq, h = Q.h, def = h.def, rem = h.rem;
  var TN = function () { return CW.TUNE.conseq; };
  var shock = function (s, m) { CW.Politics.factionShock(s, m); };
  var money = function (cost) { return function (s) { return s.econ.reserves >= cost ? null : 'Yetersiz döviz (' + cost + ' milyon $ gerekli)'; }; };
  var yes = function () { return true; };
  var pw = function (s, d) { s.power = CW.clamp(s.power + d, 0, 100); };

  // ---------- Siyasi tutuklama ----------
  Q.KINDS.purge = {
    ev: 'cq_purge', name: 'Siyasi tutuklama', can: yes,
    init: function (s, x) { x.lead = s.leaderId; },
    dead: function () { return null; },
    due: function (s, x) { return s.leaderId !== x.lead || s.laws.press >= 2 || s.laws.security >= 2 || s.power < TN().purgePower; },
    owe: 'Prezidyum\'daki bir rakip yargılanmadan tutuklandı.',
    remembers: 'Ailesi, hizbi ve eski mesai arkadaşları dosyanın bir gün açılmasını bekliyor.',
    watch: function () { return 'Lider değişir, basın açılır, güvenlik yasaları yumuşar ya da liderliğiniz zayıflarsa dosya yeniden gündeme gelir.'; }
  };
  def({ id: 'cq_purge', cat: 'politics', critical: false, defIdx: 1, title: 'Tutuklananların dosyası yeniden açıldı',
    text: function (s, x) { return CW.year(x.from) + ' yılındaki siyasi tutuklamanın belgeleri Merkez Komitesi üyelerinin elinde dolaşıyor. Eski mahkûmların yakınları iade-i itibar istiyor; güvenlik kadroları ise "herkes emri uyguladı" diyor.'; },
    opts: function () {
      return [
        { t: 'İtibarlarını iade et ve sorumluları açıkla', now: 'Reformcular ve kamuoyu memnun; güvenlik aygıtı ve sertlik yanlıları kırılır.', later: 'Hesap kapanır: kadrolardaki korku ve kin azalır.', eff: function (s) { shock(s, { reform: 7, sec: -8, hard: -5 }); s.culture.prestige += 2; Object.values(s.chars).forEach(function (c) { if (c.alive && (c.grudge || 0) < 0) c.grudge = Math.min(0, c.grudge + 5); }); CW.hist(s, 'Siyasi tutuklamaların kurbanlarına itibarları iade edildi.', 2, 'politics'); } },
        { t: 'Sessizce serbest bırak, tartışmayı açma', now: 'Kimse bütünüyle memnun olmaz; liderlik gücü biraz azalır.', later: 'Dosya kapanır ama kayıtlarda soru işareti kalır.', eff: function (s) { pw(s, -2); shock(s, { reform: 1, sec: -1 }); } },
        { t: 'Dosyayı mühürle, dağıtanları soruştur', now: 'Güvenlik aygıtı arkanızda durur; reformcular ve aydınlar kopar.', later: 'Korku artar, kadroların size kırgınlığı derinleşir.', eff: function (s) { s.control = Math.min(100, s.control + 2); shock(s, { sec: 5, reform: -8, appar: -2 }); Object.values(s.chars).forEach(function (c) { if (c.alive) c.grudge = (c.grudge || 0) - 3; }); s.culture.prestige -= 2; } }
      ];
    } });

  // ---------- Silahlanma: top mu tereyağı mı ----------
  Q.arming = function (s, before, after) {
    var f = s.flags, top = f.defRef === undefined ? before : f.defRef; f.defLow = Math.min(f.defLow === undefined ? before : f.defLow, after);
    if (after > top + 1e-9 && after - f.defLow >= TN().armUp - 1e-9) { // kesintiyi geri almak silahlanma sayılmaz: önceki en yüksek düzey aşılmalı
      var x = Q.add(s, 'armsUp', 'SU'); if (x && x.t === s.t) x.ref = f.defLow; }
  };
  Q.KINDS.armsUp = {
    ev: 'cq_arms', name: 'Silahlanma programı', can: yes,
    init: function (s, x) { x.ref = s.flags.defLow || s.econ.policy.defense; x.ls = CW.round(s.satisfaction, 1); },
    dead: function (s, x) { return s.econ.policy.defense < x.ref + TN().armUp * 0.4 ? 'savunma payı eski düzeyine döndü' : null; },
    due: function (s, x) { return s.satisfaction < Math.min(TN().armSat, x.ls - TN().armDrop) || s.econ.growth < TN().armGrowth; },
    owe: 'Millî gelirin büyük bir payı silah sanayisine aktarıldı.',
    remembers: 'Planlamacılar ertelenen konutları ve tüketim mallarını kalem kalem yazıyor.',
    watch: function (s, x) { return 'Savunma payı %' + CW.fmt(x.ref * 100, 1) + ' → %' + CW.fmt(s.econ.policy.defense * 100, 1) + '. Memnuniyet düşer ya da büyüme durursa sivil bakanlıklar hesabı masaya getirir.'; }
  };
  def({ id: 'cq_arms', cat: 'economy', critical: false, defIdx: 1, title: 'Bakanlar soruyor: top mu, tereyağı mı?',
    text: function (s) { return 'Gosplan ve sivil bakanlıklar ortak bir rapor getirdi: savunmanın payı %' + CW.fmt(s.econ.policy.defense * 100, 1) + ', memnuniyet ' + CW.fmt(s.satisfaction) + ', yıllık büyüme ' + CW.pct(s.econ.growth) + '. "Bu tempo sürerse kaynak ya kışladan ya mutfaktan kesilecek." Genelkurmay ise geri adımın Washington\'ı cesaretlendireceğini söylüyor.'; },
    opts: function (s) {
      var to = CW.round(Math.max(0.03, s.econ.policy.defense - 0.02), 4), cost = Math.round(CW.clamp(s.econ.gdp * 1.5, 300, 1500) / 50) * 50;
      return [
        { t: 'İki puanı sivil ekonomiye aktar (savunma payı %' + CW.fmt(to * 100, 1) + ')', now: 'Yatırım payı bir puan artar; ordu kırılır, teknokratlar rahatlar.', later: 'Generaller kesintiyi hatırlar: gerilim yükselirse hesabını sorarlar.', eff: function (s2) { CW.Economy.setPolicy(s2, 'defense', to); CW.Economy.setPolicy(s2, 'invest', s2.econ.policy.invest + 0.01); s2.flags.defLow = s2.econ.policy.defense; shock(s2, { mil: -6, techno: 5 }); CW.hist(s2, 'Silahlanma programının bir bölümü sivil ekonomiye kaydırıldı.', 2, 'economy'); } },
        { t: 'Savunma sanayisine sivil üretim görevi ver (' + cost + ' milyon $ makine)', ok: money(cost), now: 'Bütçe payı değişmez; tüketim malı üretim kapasitesi artar, ordu biraz yakınır.', later: 'Silah fabrikaları iki işi birden yapar: hesap kapanır.', eff: function (s2) { s2.econ.reserves -= cost; s2.econ.sec.consumer.K += cost / 1000 / CW.Economy.RUB_USD; s2.flags.defLow = s2.econ.policy.defense; shock(s2, { mil: -2, techno: 4 }); } },
        { t: 'Tempoyu koru: güvenlik önce gelir', now: 'Ordu ve sertlik yanlıları memnun; teknokratlar ve reformcular kırılır.', later: 'Rakipleriniz ekonomik sıkıntıyı size karşı kullanır.', eff: function (s2) { s2.flags.defLow = s2.econ.policy.defense; shock(s2, { mil: 5, hard: 3, techno: -7, reform: -5 }); CW.Ambition.members(s2).forEach(function (c) { if (c.goal && c.goal.k === 'throne' && c.faction !== 'mil') c.goal.boost = (c.goal.boost || 0) + 4; }); } }
      ];
    } });

  // ---------- Ekonomik blok: büyüyen ortaklar söz hakkı ister ----------
  Q.circle = function (s) { return CW.USStrat.circle(s); };
  var gdpOf = function (s) { return CW.sum(Q.circle(s), function (k) { return s.countries[k].gdp; }); };
  Q.blocStep = function (s) { if (Q.circle(s).length >= TN().blocMin) Q.add(s, 'ecoBloc', 'SU'); };
  Q.KINDS.ecoBloc = {
    ev: 'cq_bloc', name: 'Moskova merkezli ekonomik blok', can: yes,
    init: function (s, x) { x.ref = CW.round(gdpOf(s), 1); },
    dead: function (s) { return Q.circle(s).length < 2 ? 'ortaklar dağıldı' : null; },
    due: function (s, x) { return Q.circle(s).length >= TN().blocMin && gdpOf(s) >= x.ref * TN().blocGrow; },
    owe: 'Ortaklar pazarını ve ödemelerini Moskova\'ya bağladı.',
    remembers: 'Kuruluşta verilen söz: "eşit ortaklık".',
    watch: function (s, x) { return 'Ortak ekonomilerin toplamı kuruluştaki değerin ' + CW.fmt(gdpOf(s) / Math.max(1, x.ref), 2) + ' katı; ' + CW.fmt(TN().blocGrow, 1) + ' katına ulaşınca ortaklar karar yetkisi ister.'; }
  };
  var each = function (s, m, t) { Q.circle(s).forEach(function (k) { rem(s, k, m > 0 ? 'treaty' : 'snub', m, t); }); };
  def({ id: 'cq_bloc', cat: 'diplomacy', critical: false, defIdx: 1, title: 'Ekonomik blokun ortakları söz hakkı istiyor',
    text: function (s) { var L = Q.circle(s).map(function (k) { return s.countries[k]; }).sort(function (a, b) { return b.gdp - a.gdp || (a.id < b.id ? -1 : 1); }).slice(0, 3).map(function (c) { return c.name; }); return 'Blok işe yaradı: ortak ekonomiler büyüdü. Şimdi ' + L.join(', ') + ' ortak bir metinle fiyatların ve kredilerin Moskova\'da tek taraflı belirlenmesine itiraz ediyor. Washington gelişmeyi dikkatle izliyor.'; },
    opts: function (s) {
      var cost = Math.round(CW.clamp(gdpOf(s) * 2, 150, 1500) / 50) * 50;
      return [
        { t: 'Oy hakkını paylaş: ortak kurul kur', now: 'Bütün ortakların güveni belirgin artar; sertlik yanlıları denetimin elden gittiğini söyler.', later: 'Blok daha sağlam ama daha az itaatkâr olur; hesap kapanır.', eff: function (s2) { each(s2, 9, 'Moskova blokta eşit oy hakkını kabul etti'); Q.circle(s2).forEach(function (k) { var c = s2.countries[k]; c.dep = Math.max(0, (c.dep || 0) - 4); }); shock(s2, { hard: -5, techno: 2, reform: 3 }); s2.culture.soft += 1.5; CW.hist(s2, 'Ekonomik blokta ortak karar kurulu kuruldu.', 2, 'diplomacy'); } },
        { t: 'Yetkiyi değil kazancı paylaş: fiyat indirimi (' + cost + ' milyon $)', ok: money(cost), now: 'Ortaklar yatışır; karar Moskova\'da kalır.', later: 'Ortaklar daha da büyürse aynı talep daha yüksek sesle döner.', eff: function (s2) { s2.econ.reserves -= cost; each(s2, 4, 'Moskova bloktaki ortaklarına fiyat indirimi yaptı'); Q.add(s2, 'ecoBloc', 'SU', { lvl: 2 }); } },
        { t: 'Reddet: kuralları kuran Moskova\'dır', now: 'Sertlik yanlıları memnun; ortakların güveni azalır, Washington\'a kapı aralanır.', later: 'Rakip Amerikan teklifleri daha kolay karşılık bulur.', eff: function (s2) { each(s2, -6, 'Moskova blokta söz hakkı talebini reddetti'); Q.circle(s2).forEach(function (k) { s2.rel[k].USA.trust = CW.clamp(s2.rel[k].USA.trust + 4, -100, 100); }); shock(s2, { hard: 3, techno: -2 }); } }
      ];
    } });

  // ---------- Basının açılması: geçmiş ve cumhuriyetler konuşmaya başlar ----------
  var hot = function (s) { return Object.values(s.reps).filter(function (r) { return r.status === 'member' && r.nat >= TN().pressNat && !/^R_/.test(r.id); }).sort(function (a, b) { return b.nat - a.nat || (a.id < b.id ? -1 : 1); }); };
  Q.KINDS.openPress = {
    ev: 'cq_press', name: 'Basının açılması', can: yes,
    init: function () { },
    dead: function (s) { return s.laws.press < 2 ? 'sansür geri geldi' : null; },
    due: function (s, x) { return s.t > x.t && (s.satisfaction < TN().pressSat || hot(s).length >= 2); },
    owe: 'Gazeteler ilk kez iktidarı eleştirebiliyor.',
    remembers: 'Okurlar bir kez yazılanın bir daha yazılamamasını kabul etmeyecek.',
    watch: function () { return 'Memnuniyet düşer ya da birkaç cumhuriyette ulusal talepler büyürse basın bunu açıkça tartışır.'; }
  };
  def({ id: 'cq_press', cat: 'politics', critical: false, defIdx: 1, title: 'Basın, konuşulmayanları yazmaya başladı',
    text: function (s) { var H = hot(s); return 'Sansürün gevşemesinden sonra gazeteler ' + (H.length ? CW.ek(H.slice(0, 2).map(function (r) { return r.name; }).join(' ve '), 'deki') + ' ulusal talepleri ve ' : '') + 'dükkân kuyruklarını birinci sayfaya taşıdı. Parti aygıtı "sınır aşıldı" diyor, yazarlar geri dönüş olmayacağını.'; },
    opts: function (s) {
      var H = hot(s);
      return [
        { t: 'Tartışmayı sahiplen: yetkililer halka hesap versin', now: 'Memnun reformcular, tedirgin parti aygıtı; ulusal talepler konuşularak biraz yatışır.', later: 'Açıklık kalıcı bir beklenti olur; hesap kapanır.', eff: function (s2) { shock(s2, { reform: 6, appar: -5, sec: -3 }); hot(s2).forEach(function (r) { r.trust = CW.clamp(r.trust + 5, 0, 100); r.nat = Math.max(0, r.nat - 3); }); s2.culture.prestige += 2; CW.hist(s2, 'Yetkililer ilk kez basının sorularını açık oturumda yanıtladı.', 2, 'politics'); } },
        { t: 'Sınırları tanımla: basın yasası hazırlansın', now: 'Aygıt rahatlar; reformcular hayal kırıklığına uğrar.', later: 'Tartışma hukuki zemine taşınır; aynı konu bir kez daha açılabilir.', eff: function (s2) { shock(s2, { appar: 3, reform: -3 }); Q.add(s2, 'openPress', 'SU', { lvl: 2 }); } },
        { t: 'Yayın yönetmenlerini değiştir', now: 'Denetim artar; reformcular kopar' + (H.length ? ', cumhuriyetlerde güven azalır.' : '.'), later: 'Yazılamayanlar elden ele dolaşır; dışarıda itibar kaybı sürer.', eff: function (s2) { s2.control = Math.min(100, s2.control + 2); shock(s2, { reform: -8, hard: 3, sec: 2 }); hot(s2).forEach(function (r) { r.trust = CW.clamp(r.trust - 6, 0, 100); }); s2.culture.prestige -= 3; } }
      ];
    } });
})();
