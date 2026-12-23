// Ek olay zincirleri (V0.2). Hepsi koşula bağlıdır: tarih tek başına tetiklemez (Kırım 1954 kararı hariç; o da seçimlidir).
// Her seçenek gerçek simülasyon değişkenlerini değiştirir (bütçe, döviz, güven, istikrar, hizipler, harita, anlaşmalar).
(function () {
  'use strict';
  var Ev = CW.Events, DEF = Ev.DEFS;
  var def = function (d) { DEF[d.id] = d; };
  var C = function (s, id) { return s.countries[id]; };
  var alive = function (s, id) { return s.countries[id] && s.countries[id].alive; };
  var yr = function (s) { return CW.year(s.t); };
  var shock = function (s, m) { CW.Politics.factionShock(s, m); };
  var sign = function (s, parties, clauses, months, name) { return CW.Diplomacy.sign(s, { parties: parties, clauses: clauses, months: months, name: name }, null); };
  var names = function (s, ids) { return ids.map(function (x) { return CW.cname(s, x); }).join(', '); };

  // ---------------- Kırım (Şubat 1954) ----------------
  def({ id: 'crimea_1954', cat: 'politics', critical: false, once: true, title: 'Kırım\'ın idari bağlılığı',
    text: 'Pereyaslav Antlaşması\'nın 300. yıl dönümü yaklaşırken Ukrayna parti örgütü, ekonomik ve coğrafi bağlar gerekçesiyle Kırım Oblastı\'nın RSFSR\'den Ukrayna SSC\'ye devredilmesini öneriyor. Tarihte bu devir 19 Şubat 1954\'te gerçekleşti; sizin yönetiminizde zorunlu değildir.',
    opts: [
      { t: 'Devri onayla: Kırım Ukrayna SSC\'ye bağlansın', eff: function (s) { var a = s.reps.R_SOU, u = s.reps.UKR; if (!a || !u || u.status !== 'member') return; a.terrs = (a.terrs || [a.terr]).filter(function (x) { return x !== 'KRM'; }); u.terrs = (u.terrs || [u.terr]).concat(['KRM']); u.trust += 6; u.shock = (u.shock || 0) + 4; u.pop += 1.1; a.pop -= 1.1; u.w.agri += 0.004; a.w.agri -= 0.004; s.flags.crimeaUkr = s.t; s.mapDirty = true; shock(s, { nat: 2, appar: 1 }); CW.hist(s, 'Kırım Oblastı RSFSR\'den Ukrayna SSC\'ye devredildi.', 2, 'politics'); } },
      { t: 'Mevcut idari düzeni koru', eff: function (s) { var u = s.reps.UKR; if (u) { u.trust -= 2; u.nat += 1; } s.flags.crimeaRsfsr = s.t; } }
    ] });

  // ---------------- Vietnam: bölünme sonrası ----------------
  def({ id: 'vietnam_elections', cat: 'diplomacy', critical: true, once: true, defIdx: 1, title: 'Vietnam\'da birleşme seçimleri yapılmıyor',
    cond: function (s) { return yr(s) >= 1956 && alive(s, 'DRV') && s.terr.VNN === 'DRV' && s.terr.VNS && s.terr.VNS !== 'DRV' && !s.wars.some(function (w) { return w.active && (w.a.indexOf('DRV') >= 0 || w.b.indexOf('DRV') >= 0); }); }, p: function () { return 0.08; },
    pre: function (s) { return { south: s.terr.VNS }; },
    text: function (s, x) { return 'Bölünme sonrası öngörülen ortak seçimler yapılmadı. Güneyde ' + CW.cname(s, x.south) + ' yönetimi ABD desteğiyle konumunu sağlamlaştırıyor. Hanoi silahlı mücadeleye dönmek için Moskova\'nın onayını ve desteğini istiyor; Pekin daha temkinli.'; },
    opts: [
      { t: 'Silahlı birleşme mücadelesini destekle', danger: true, eff: function (s, x) { var w = CW.Military.startWar(s, 'DRV', x.south, { name: 'Vietnam Savaşı', type: 'civil', terr: ['VNS'], ctrl0: 0.2, goal: 'unify', insurgent: 'DRV' }); if (w) { w.suSide = 1; w.suLevel = 2; CW.tens(s, 4); CW.remember(s, 'DRV', 'SU', 'aid', 10, 'Moskova birleşme mücadelemizi destekledi'); } } },
      { t: 'BM ve uluslararası konferans yoluyla baskı yap', eff: function (s) { s.culture.soft += 1; CW.remember(s, 'DRV', 'SU', 'snub', -4, 'Moskova silahlı mücadeleyi desteklemedi'); Object.values(s.countries).forEach(function (c) { if (c.alive && Math.abs(CW.orient(s, c.id)) < 0.3 && c.region === 'asia') CW.remember(s, c.id, 'SU', 'visit', 2, 'Vietnam\'da barışçıl çözüm çağrısı'); }); } },
      { t: 'Bölünmeyi kabul et; Kuzey\'in kalkınmasına yardım et', eff: function (s) { sign(s, ['SU', 'DRV'], [{ type: 'aid', from: 'SU', to: 'DRV', amt: 60 }], 60, 'Vietnam Demokratik Cumhuriyeti kalkınma yardımı'); CW.remember(s, 'DRV', 'SU', 'snub', -6, 'Moskova bölünmeyi kabullendi'); CW.tens(s, -(2)); } }
    ] });

  // ---------------- Kültür ve diplomasi: ABD'de uluslararası etkinlikten dışlanma ----------------
  var EVENTS_US = ['Uluslararası Bilim Kongresi (New York)', 'Dünya Fuarı Sovyet pavyonu', 'Uluslararası Tıp Kongresi (Boston)', 'Dünya Satranç Olimpiyatı (ABD)', 'Uluslararası Uzay Bilimleri Sempozyumu (Washington)'];
  def({ id: 'us_event_ban', cat: 'culture', critical: false, repeat: true, cd: 60, title: 'Washington Sovyet heyetini dışlamak istiyor',
    cond: function (s) { return yr(s) >= 1955 && s.rel.USA.SU.trust < -30 && s.tension > 50 && s.us.posture !== 'detente'; }, p: function (s) { return 0.04 + s.us.hawk * 0.04; },
    pre: function (s) {
      var name = EVENTS_US[(CW.hashStr('ev' + s.t) % EVENTS_US.length)];
      var sup = [], con = [], neu = [];
      Object.values(s.countries).forEach(function (c) {
        if (!c.alive || c.id === 'SU' || c.id === 'USA' || !s.rel[c.id] || c.gdp < 8) return;
        var o = CW.orient(s, c.id), I = CW.World.interests(s, c.id);
        var score = -o + (s.rel[c.id].USA.trust - s.rel[c.id].SU.trust) / 150 - (I.independence - 1) * 0.6;
        if (score > 0.55) sup.push(c.id); else if (score < -0.15) con.push(c.id); else neu.push(c.id);
      });
      return { name: name, sup: sup, con: con, neu: neu };
    },
    eff0: function (s, x) {
      x.sup.forEach(function (id) { CW.remember(s, id, 'USA', 'visit', 1, 'Sovyet heyetine yönelik kısıtlamayı destekledik'); });
      x.con.forEach(function (id) { CW.remember(s, id, 'USA', 'snub', -2, 'Washington\'ın ayrımcı kısıtlaması'); });
      CW.news(s, 'ABD, ' + x.name + ' için Sovyet heyetine vize vermeyecek', { su: 'Washington bilim ve kültürü Soğuk Savaş\'ın aracı yapıyor.', west: 'ABD yönetimi güvenlik gerekçesiyle Sovyet katılımını kısıtladı.', nam: 'Uluslararası etkinliklerin siyasetten ayrı tutulması çağrısı.' }, 2, 'culture');
    },
    text: function (s, x) { return 'ABD yönetimi, ülkesinde yapılacak ' + x.name + ' için Sovyet heyetinin katılımını engellemeye çalışıyor. Destekleyenler: ' + (names(s, x.sup.slice(0, 6)) || 'yok') + '. Kararı ayrımcı ve siyasi bulanlar: ' + (names(s, x.con.slice(0, 6)) || 'yok') + '. Kararsız kalanlar: ' + x.neu.length + ' ülke. Her ülke kendi çıkarına ve geçmiş ilişkilerine göre tavır aldı.'; },
    opts: [
      { t: 'Resmî açıklama ve protesto', eff: function (s, x) { s.culture.soft += 1 * s.culture.cred; x.con.forEach(function (id) { CW.remember(s, id, 'SU', 'visit', 1.5 * s.culture.cred, 'Moskova\'nın ölçülü protestosu'); }); CW.remember(s, 'USA', 'SU', 'threat', -1, 'Sovyet protestosu'); } },
      { t: 'Bağlantısız ülkelerden diplomatik destek ara', eff: function (s, x) { s.econ.reserves -= 5; var p = CW.clamp(0.15 + x.con.length / 40 - x.sup.length / 80, 0.05, 0.8); x.con.concat(x.neu).forEach(function (id) { if (Math.abs(CW.orient(s, id)) < 0.35) CW.remember(s, id, 'SU', 'visit', 2, 'Moskova\'nın dışlamaya karşı diplomatik kampanyası'); }); if (CW.chance(s, p)) { s.culture.soft += 3; s.culture.buzz = (s.culture.buzz || 0) + 3; s.us.approval -= 0.01; CW.news(s, 'Uluslararası baskı sonuç verdi: Sovyet heyeti ' + CW.ek(x.name, 'e') + ' katılabilecek', null, 2, 'culture'); CW.hist(s, 'Diplomatik kampanya sonucu ABD, Sovyet heyetine yönelik kısıtlamayı kaldırdı.', 2, 'culture'); } else { s.culture.soft += 1; CW.news(s, 'Washington kısıtlamadan geri adım atmadı', null, 1, 'culture'); } } },
      { t: 'Karşılıklı kısıtlama: Amerikan heyetlerini ve değişimleri askıya al', eff: function (s) { s.culture.exchange = false; CW.remember(s, 'USA', 'SU', 'embargo', -5, 'Moskova karşılıklı kültürel kısıtlama uyguladı'); CW.tens(s, 2); shock(s, { hard: 3, reform: -3 }); CW.Economy.computeBudget(s); } },
      { t: 'Moskova\'da alternatif uluslararası etkinlik düzenle', eff: function (s, x) { s.econ.reserves -= 20; s.flags.festivalCost = (s.flags.festivalCost || 0) + 0.2; s.culture.soft += 2; s.culture.buzz = (s.culture.buzz || 0) + 4; var came = Object.values(s.countries).filter(function (c) { return c.alive && s.rel[c.id] && CW.orient(s, c.id) > -0.2; }); came.forEach(function (c) { CW.remember(s, c.id, 'SU', 'science', 1.5, 'Moskova\'daki uluslararası etkinliğe katıldık'); }); CW.hist(s, 'Moskova alternatif uluslararası etkinliğe ev sahipliği yaptı (' + came.length + ' ülke katıldı).', 2, 'culture'); } },
      { t: 'ABD ile doğrudan müzakere et', eff: function (s) { var p = (s.us.posture === 'detente' ? 0.6 : 0.3) + s.rel.USA.SU.trust / 300; if (CW.chance(s, CW.clamp(p, 0.05, 0.8))) { CW.tens(s, -(2)); shock(s, { hard: -2, reform: 2 }); CW.remember(s, 'USA', 'SU', 'treaty', 3, 'Heyet sorunu müzakereyle çözüldü'); CW.news(s, 'Sovyet–Amerikan görüşmesi: heyet kısıtlaması kaldırıldı', null, 2, 'culture'); } else { s.culture.soft -= 1; CW.news(s, 'Washington Sovyet önerisini reddetti', null, 1, 'culture'); } } },
      { t: 'Tepki verme', eff: function (s) { s.culture.soft -= 1; shock(s, { hard: -2 }); } }
    ] });

  // ---------------- Orta Doğu: silah talebi ----------------
  def({ id: 'mideast_arms', cat: 'diplomacy', critical: false, once: true, defIdx: 2, title: 'Orta Doğu\'dan silah talebi',
    cond: function (s) { return yr(s) >= 1955 && ['EGY', 'SYR'].some(function (id) { return alive(s, id) && CW.orient(s, id) > -0.35 && (s.pairs[CW.Diplomacy.pk(id, 'ISR')] || 0) >= 55; }); }, p: function () { return 0.06; },
    pre: function (s) { var r = ['EGY', 'SYR'].filter(function (id) { return alive(s, id) && CW.orient(s, id) > -0.35; })[0]; return r ? { r: r } : null; },
    text: function (s, x) { return CW.cname(s, x.r) + ' Batı\'dan istediği silahları alamadı ve Moskova\'ya başvurdu. Talep İsrail ile süren düşmanlık nedeniyle bölgede silahlanma yarışını hızlandırabilir. Batı bunu Sovyetlerin Orta Doğu\'ya girişi olarak görecek.'; },
    opts: [
      { t: 'Çekoslovakya üzerinden silah satışı (pamuk ve döviz karşılığı)', eff: function (s, x) { var c = C(s, x.r); s.econ.reserves += 60; c.milAid = (c.milAid || 0) + 5; CW.remember(s, x.r, 'SU', 'aid', 12, 'Sovyet bloku silah anlaşması'); CW.remember(s, 'ISR', 'SU', 'threat', -12, 'Moskova düşmanlarımızı silahlandırıyor'); CW.remember(s, 'USA', 'SU', 'threat', -4, 'Orta Doğu\'ya Sovyet silahı'); s.pairs[CW.Diplomacy.pk(x.r, 'ISR')] = Math.min(100, (s.pairs[CW.Diplomacy.pk(x.r, 'ISR')] || 0) + 5); CW.tens(s, 3); } },
      { t: 'Silah ve kalkınma kredisini birlikte öner', eff: function (s, x) { sign(s, ['SU', x.r], [{ type: 'mil_aid', from: 'SU', to: x.r }, { type: 'credit', from: 'SU', to: x.r, amt: 250, rate: 0.025, term: 144 }], 60, CW.cname(s, x.r) + ' ile askerî ve ekonomik işbirliği'); CW.remember(s, 'ISR', 'SU', 'threat', -8, 'Moskova düşmanlarımızı silahlandırıyor'); CW.tens(s, 2); } },
      { t: 'Talebi geri çevir', eff: function (s, x) { CW.remember(s, x.r, 'SU', 'snub', -6, 'Moskova silah talebimizi geri çevirdi'); CW.remember(s, 'ISR', 'SU', 'visit', 3, 'Moskova bölgede silahlanmaya katılmadı'); } }
    ] });

  // ---------------- Irak'ta monarşinin devrilmesi ----------------
  def({ id: 'iraq_revolution', cat: 'diplomacy', critical: false, once: true, defIdx: 2, title: 'Bağdat\'ta monarşi devrildi',
    cond: function (s) { var c = C(s, 'IRQ'); return c && c.alive && c.gov === 'monarchy' && c.stab < 0.47 && yr(s) >= 1957; }, p: function () { return 0.05; },
    eff0: function (s) { var c = C(s, 'IRQ'); c.gov = 'military'; c.eco = CW.clamp(c.eco + 0.6, -1, 1); c.leader = 'Askerî-milliyetçi yönetim'; c.stab = 0.4; c.govSince = s.t; CW.Memory.leaderChanged(s, 'IRQ'); ['CENTO'].forEach(function (o) { if (CW.isMember(s, o, 'IRQ')) CW.Diplomacy.leaveOrg(s, o, 'IRQ'); }); CW.hist(s, 'Irak\'ta monarşi askerî bir darbeyle devrildi.', 3, 'world'); CW.news(s, 'Bağdat\'ta monarşi devrildi', { su: 'Irak halkı emperyalizmin uşaklarını devirdi.', west: 'Bağdat Paktı\'nın kilit taşı yıkıldı; Batı endişeli.', nam: 'Arap milliyetçiliği yükselişte.' }, 3, 'world'); },
    text: 'Irak\'ta subaylar monarşiyi devirdi ve Bağdat Paktı\'ndan çekileceklerini duyurdu. Yeni yönetim milliyetçi; içinde güçlü bir komünist parti de var ama iktidar subaylarda. Moskova\'dan tanınma ve destek bekleniyor.',
    opts: [
      { t: 'Hızlı tanıma ve ekonomik yardım paketi', eff: function (s) { sign(s, ['SU', 'IRQ'], [{ type: 'aid', from: 'SU', to: 'IRQ', amt: 80 }, { type: 'trade', from: 'SU', to: 'IRQ', lvl: 1 }], 36, 'Sovyet–Irak ekonomik işbirliği'); CW.remember(s, 'USA', 'SU', 'threat', -3, 'Moskova Irak\'taki yeni yönetimi destekledi'); } },
      { t: 'Silah ve askerî danışman gönder', eff: function (s) { sign(s, ['SU', 'IRQ'], [{ type: 'mil_aid', from: 'SU', to: 'IRQ' }], 36, 'Sovyet–Irak askerî işbirliği'); CW.tens(s, 2); } },
      { t: 'Temkinli bekle; yerel komünistleri kollamaya odaklan', eff: function (s) { var c = C(s, 'IRQ'); c.leftFund = (c.leftFund || 0) + 0.04; CW.remember(s, 'IRQ', 'SU', 'snub', -2, 'Moskova\'nın soğuk tutumu'); } }
    ] });

  // ---------------- Küba: devrim öncesi ----------------
  def({ id: 'cuba_unrest', cat: 'diplomacy', critical: false, once: true, defIdx: 2, title: 'Küba\'da Batista karşıtı hareket güçleniyor',
    cond: function (s) { var c = C(s, 'CUB'); return c && c.alive && c.gov !== 'communist' && yr(s) >= 1955 && (c.stab < 0.45 || c.left > 0.3); }, p: function () { return 0.05; },
    eff0: function (s) { s.us.hawk = CW.clamp(s.us.hawk + 0.03, -1, 1); s.us.approval -= 0.01; CW.news(s, 'Küba\'daki gerilla savaşı Washington\'da tartışma yarattı', { su: 'Küba halkı Amerikan tekellerine karşı ayaklanıyor.', west: 'Kongre, Batista rejimine verilen desteği sorguluyor.', nam: 'Latin Amerika\'da yeni bir devrim dalgası mı?' }, 2, 'world'); },
    text: 'Sierra Maestra\'daki gerilla hareketi Batista rejimini zorluyor. ABD\'de rejime verilen desteğin bedeli tartışılıyor. Hareket komünist değil, ancak içinde Moskova\'ya yakın isimler var. Doğrudan temas fark edilirse Washington sert tepki verebilir.',
    opts: [
      { t: 'Gizli kanallardan temas ve sınırlı finansman', eff: function (s) { var c = C(s, 'CUB'); c.leftFund = (c.leftFund || 0) + 0.06; c.suBacked = (c.suBacked || 0) + 0.4; c.stab = Math.max(0.05, c.stab - 0.04); s.econ.reserves -= 5; if (CW.chance(s, 0.3 - (s.intel.q || 0.3) * 0.2)) { CW.remember(s, 'USA', 'SU', 'intervention', -8, 'Küba\'da Sovyet gizli faaliyeti'); CW.tens(s, 2); } } },
      { t: 'Kamuoyu önünde sempati; doğrudan müdahale yok', eff: function (s) { s.culture.soft += 1; CW.remember(s, 'USA', 'SU', 'threat', -2, 'Moskova\'nın Küba açıklamaları'); } },
      { t: 'Uzak dur', eff: function (s) { } }
    ] });
  def({ id: 'cuba_sugar_oil', cat: 'economy', critical: false, once: true, title: 'Havana şeker karşılığı petrol öneriyor',
    cond: function (s) { var c = C(s, 'CUB'); return c && c.alive && (c.gov === 'communist' || CW.orient(s, 'CUB') > 0.2) && c.flags.embargo_USA; }, p: function () { return 0.2; },
    text: 'ABD ambargosu altındaki Küba, şeker ihracatını Sovyetler Birliği\'ne yönlendirmek ve karşılığında petrol almak istiyor. Anlaşma rubleyle takas şeklinde olacak: döviz harcamadan ticaret, ama ekonomik yük ve Washington\'ın öfkesi.',
    opts: [
      { t: 'Takas anlaşması imzala', eff: function (s) { sign(s, ['SU', 'CUB'], [{ type: 'clearing', from: 'SU', to: 'CUB' }, { type: 'trade', from: 'SU', to: 'CUB', lvl: 2 }], 120, 'Sovyet–Küba şeker-petrol takas anlaşması'); CW.remember(s, 'USA', 'SU', 'threat', -4, 'Moskova Küba ambargosunu deliyor'); } },
      { t: 'Sınırlı ticaret: yalnızca piyasa fiyatından', eff: function (s) { sign(s, ['SU', 'CUB'], [{ type: 'trade', from: 'SU', to: 'CUB', lvl: 1 }], 60, 'Sovyet–Küba ticaret anlaşması'); } },
      { t: 'Reddet', eff: function (s) { CW.remember(s, 'CUB', 'SU', 'snub', -8, 'Moskova ekonomik yardımı reddetti'); } }
    ] });

  // ---------------- Polonya'da toplumsal hareketler ----------------
  def({ id: 'poland_strikes', cat: 'diplomacy', critical: true, repeat: true, cd: 48, defIdx: 0, title: 'Polonya\'da grevler ve bağımsız sendika talebi',
    cond: function (s) { var c = C(s, 'POL'); return c && c.alive && ['satellite', 'ally', 'dependent'].indexOf(c.suStatus) >= 0 && yr(s) >= 1968 && c.stab < 0.5; }, p: function () { return 0.07; },
    text: function (s) { var c = C(s, 'POL'); return 'Fiyat artışlarının ardından Baltık tersanelerinde başlayan grevler ülkeye yayıldı. İşçiler bağımsız sendika, sansürün gevşetilmesi ve gıda fiyatlarının geri alınmasını istiyor. Varşova yönetimi (istikrar ' + CW.fmt(c.stab * 100) + '/100) Moskova\'nın tutumunu bekliyor; Katolik Kilisesi arabuluculuk teklif ediyor.'; },
    opts: [
      { t: 'Kredi ve tüketim malı yardımıyla yatıştır', eff: function (s) { var c = C(s, 'POL'); if (s.econ.reserves < 150) { c.stab += 0.04; return; } s.econ.reserves -= 150; c.aidSU += 4; c.stab = Math.min(0.9, c.stab + 0.12); CW.remember(s, 'POL', 'SU', 'aid', 6, 'Kriz anında Sovyet ekonomik desteği'); } },
      { t: 'Bağımsız sendikaları tolere et', eff: function (s) { var c = C(s, 'POL'); c.flags.unions = s.t; c.stab = Math.min(0.9, c.stab + 0.08); CW.remember(s, 'POL', 'SU', 'treaty', 10, 'Moskova Polonya\'nın kendi yolunu kabul etti'); shock(s, { hard: -5, sec: -3, reform: 4 }); Object.values(s.countries).forEach(function (x) { if (x.alive && x.suStatus === 'satellite' && x.id !== 'POL') x.stab = Math.max(0, x.stab - 0.02); }); CW.hist(s, 'Polonya\'da bağımsız sendika hareketi yasal statü kazandı.', 2, 'diplomacy'); } },
      { t: 'Varşova\'nın sıkıyönetim ilanını destekle', eff: function (s) { var c = C(s, 'POL'); c.stab = Math.min(0.8, c.stab + 0.1); CW.remember(s, 'POL', 'SU', 'occupation', -14, 'Moskova destekli sıkıyönetim'); s.culture.soft -= 3; CW.remember(s, 'USA', 'SU', 'threat', -6, 'Polonya\'da sıkıyönetim'); shock(s, { hard: 3, reform: -4 }); CW.hist(s, 'Polonya\'da Moskova\'nın desteğiyle sıkıyönetim ilan edildi.', 2, 'diplomacy'); } },
      { t: 'Askerî müdahale', danger: true, eff: function (s) { CW.Military.intervene(s, 'POL', 'grev hareketi'); } }
    ] });

  // ---------------- Çin'in ekonomik reformları ----------------
  def({ id: 'china_reform_partner', cat: 'diplomacy', critical: false, once: true, defIdx: 1, title: 'Pekin ekonomik ortaklık öneriyor',
    cond: function (s) { var c = C(s, 'CHN'); return c && c.alive && c.flags.reformed && s.t - c.flags.reformed > 6; }, p: function () { return 0.08; },
    text: function (s) { var tr = s.rel.CHN.SU.trust; return 'Çin, piyasa mekanizmalarına kapı açan reformlarla hızla büyüyor. Pekin, Sovyet makine ve enerji teknolojisi karşılığında pazarını açmayı ve ortak ekonomik komisyon kurmayı öneriyor. ' + (tr < 0 ? 'Aradaki güvensizlik sürüyor; bu, ilişkileri onarma fırsatı olabilir.' : 'İlişkiler görece iyi; ortaklık Çin\'in bağımsız kutup olmasını engellemez ama bağları güçlendirir.'); },
    opts: [
      { t: 'Teknoloji ve ticaret anlaşması', later: 'Çin bu destekle büyüdükçe eşit ortaklık isteyebilir.', eff: function (s) { sign(s, ['SU', 'CHN'], [{ type: 'tech', from: 'SU', to: 'CHN', field: 'energy' }, { type: 'trade', from: 'SU', to: 'CHN', lvl: 2 }], 120, 'Sovyet–Çin ekonomik ortaklık anlaşması'); s.flags.chinaEqual = s.t; C(s, 'CHN').g += 0.004; } },
      { t: 'Yalnızca ticaret', eff: function (s) { sign(s, ['SU', 'CHN'], [{ type: 'trade', from: 'SU', to: 'CHN', lvl: 1 }], 60, 'Sovyet–Çin ticaret anlaşması'); } },
      { t: 'Reformları "revizyonizm" diye eleştir', eff: function (s) { CW.remember(s, 'CHN', 'SU', 'snub', -10, 'Moskova reformlarımızı aşağıladı'); shock(s, { hard: 4, reform: -3 }); } }
    ] });

  // ---------------- Afrika: bağımsızlığını yeni kazanan devletler ----------------
  def({ id: 'africa_new_state', cat: 'diplomacy', critical: false, repeat: true, cd: 10, defIdx: 3, title: 'Yeni bağımsız devlet Moskova\'ya başvurdu',
    cond: function (s) { return Object.values(s.countries).some(function (c) { return c.alive && c.region === 'africa' && c.flags.newState && s.t - c.flags.newState < 18 && !c.flags.askedSU && c.left > 0.18; }); }, p: function () { return 0.3; },
    pre: function (s) { var c = Object.values(s.countries).filter(function (c) { return c.alive && c.region === 'africa' && c.flags.newState && s.t - c.flags.newState < 18 && !c.flags.askedSU && c.left > 0.18; })[0]; if (!c) return null; c.flags.askedSU = s.t; return { c: c.id }; },
    text: function (s, x) { var c = C(s, x.c); return c.name + ' bağımsızlığının ilk aylarında altyapı, eğitimli kadro ve güvenlik eksikleriyle boğuşuyor. Eski sömürgeci güç etkisini sürdürmek istiyor; ABD kalkınma yardımı teklif etti. Yeni yönetim (sol hareketin gücü %' + CW.fmt(c.left * 100) + ') Moskova ile ilişki kurmak istiyor ama bağımsızlığına da çok önem veriyor.'; },
    opts: [
      { t: 'Kalkınma yardımı (5 yıl)', eff: function (s, x) { sign(s, ['SU', x.c], [{ type: 'aid', from: 'SU', to: x.c, amt: 40 }], 60, CW.cname(s, x.c) + ' kalkınma yardımı'); } },
      { t: 'Burs, uzman ve kültürel işbirliği', eff: function (s, x) { sign(s, ['SU', x.c], [{ type: 'cultural', from: 'SU', to: x.c }], 60, CW.cname(s, x.c) + ' eğitim ve kültür işbirliği'); s.flags.festivalCost = (s.flags.festivalCost || 0) + 0.02; } },
      { t: 'Silah ve askerî danışman', eff: function (s, x) { sign(s, ['SU', x.c], [{ type: 'mil_aid', from: 'SU', to: x.c }], 36, CW.cname(s, x.c) + ' askerî işbirliği'); CW.tens(s, 1); } },
      { t: 'Şimdilik ilişki kurma', eff: function (s, x) { CW.remember(s, x.c, 'SU', 'snub', -3, 'Moskova başvurumuza ilgisiz kaldı'); } }
    ] });

  // ---------------- Petrol fiyatları: enerji ihracatı gelirleri ----------------
  def({ id: 'oil_windfall', cat: 'economy', critical: false, repeat: true, cd: 60, defIdx: 0, title: 'Petrol fiyatları yükseldi: döviz gelirleri ne olacak?',
    cond: function (s) { return s.econ.oilIdx > 1.4 && (s.econ.trade.energyExp || 0) > 500; }, p: function () { return 0.2; },
    text: function (s) { return 'Dünya petrol fiyatları yükseldi (endeks ' + CW.fmt(s.econ.oilIdx, 2) + '). Enerji ihracatı yılda yaklaşık ' + CW.fmt(s.econ.trade.energyExp) + ' milyon $ getiriyor. Gosplan bu beklenmedik gelirin nasıl kullanılacağını soruyor. Fiyatların ne kadar yüksek kalacağı belirsiz.'; },
    opts: [
      { t: 'Rezerv biriktir ve dış borcu öde', eff: function (s) { s.econ.policy.consumerImports = Math.min(s.econ.policy.consumerImports, 1); s.flags.windfallSave = s.t; } },
      { t: 'Tüketim malı ithalatını artır', eff: function (s) { s.econ.policy.consumerImports = 3; Object.values(s.reps).forEach(function (r) { r.shock = (r.shock || 0) + 2; }); } },
      { t: 'Batı makine ve teknolojisi ithal et', eff: function (s) { s.econ.policy.techImports = 1; s.econ.policy.consumerImports = Math.max(s.econ.policy.consumerImports, 1); s.sci.lvl.industry += 0.05; } },
      { t: 'Müttefiklere ucuz kredi ve petrol', eff: function (s) { Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent'].indexOf(c.suStatus) >= 0; }).slice(0, 4).forEach(function (c) { c.aidSU += 2; c.stab = Math.min(0.9, c.stab + 0.03); CW.remember(s, c.id, 'SU', 'aid', 4, 'Ucuz Sovyet petrolü'); }); s.econ.reserves -= 200; } }
    ] });

  // ---------------- Sovyet cumhuriyetleri: Orta Asya'da pamuk ve su ----------------
  def({ id: 'central_asia_water', cat: 'politics', critical: false, once: true, defIdx: 0, title: 'Orta Asya\'da pamuk ve su sorunu',
    cond: function (s) { var r = s.reps.UZB; return yr(s) >= 1960 && r && r.status === 'member' && r.wealth < 0.42; }, p: function () { return 0.03; },
    text: 'Özbekistan ve komşu cumhuriyetlerde pamuk kotaları sulama suyunu tüketiyor; köylerde gelir düşük, yerel yöneticiler rakamları şişiriyor. Cumhuriyet yönetimi yatırım ve özerklik istiyor; Gosplan kotaların artırılmasını öneriyor.',
    opts: [
      { t: 'Sulama ve çeşitlendirme yatırımı', eff: function (s) { CW.Politics.repInvest(s, 'UZB', 3); var t = s.reps.TJK; if (t && t.status === 'member') CW.Politics.repInvest(s, 'TJK', Math.max(t.invest, 1)); s.reps.UZB.trust += 5; } },
      { t: 'Pamuk kotalarını artır', eff: function (s) { var r = s.reps.UZB; r.w.agri += 0.006; r.shock = (r.shock || 0) - 8; r.nat += 4; s.econ.reserves += 40; } },
      { t: 'Su yönetimini cumhuriyete devret', eff: function (s) { CW.Politics.repAutonomy(s, 'UZB'); } }
    ] });

  // ---------------- Enerji: kış krizi ----------------
  def({ id: 'energy_winter', cat: 'economy', critical: true, repeat: true, cd: 24, defIdx: 1, title: 'Kışın enerji açığı',
    cond: function (s) { var m = CW.monthOf(s.t); return (m === 11 || m <= 1) && s.econ.energyBal < 0.99; }, p: function () { return 0.35; },
    text: function (s) { return 'Sert kış ve yetersiz yakıt üretimi şehirlerde ısınma sorununa yol açıyor (enerji dengesi ' + CW.pct(s.econ.energyBal - 1) + '). Bakanlık sanayiye ayrılan yakıtı kısmayı, dışarıdan yakıt almayı ya da konut ısınmasını sınırlamayı öneriyor.'; },
    opts: [
      { t: 'Sanayiye ayrılan enerjiyi kıs', eff: function (s) { s.econ.sec.heavy.K *= 0.995; s.econ.sec.defense.K *= 0.997; shock(s, { techno: -2, mil: -1 }); } },
      { t: 'Dışarıdan yakıt satın al (150 milyon $)', ok: function (s) { return s.econ.reserves >= 150 ? null : 'Döviz rezervi yetersiz'; }, eff: function (s) { s.econ.reserves -= 150; s.econ.energyBal = Math.min(1.05, s.econ.energyBal + 0.04); } },
      { t: 'Konut ısınmasını sınırla', eff: function (s) { Object.values(s.reps).forEach(function (r) { if (r.status === 'member') r.shock = (r.shock || 0) - 5; }); } }
    ] });

  // ---------------- Bilimsel rekabet: bilgisayar açığı ----------------
  def({ id: 'computing_gap', cat: 'science', critical: false, once: true, defIdx: 0, title: 'Bilgisayar teknolojisinde açık büyüyor',
    cond: function (s) { return yr(s) >= 1961 && s.sci.us.computing - s.sci.lvl.computing > 1.0; }, p: function () { return 0.06; },
    text: function (s) { return 'Bilimler Akademisi uyarıyor: ABD\'nin bilgisayar ve elektronik alanındaki üstünlüğü (tahmini fark ' + CW.fmt(s.sci.us.computing - s.sci.lvl.computing, 1) + ' seviye) planlama, savunma ve sanayide eskimeye yol açacak. Sibernetiğe yönelik eski ideolojik şüpheler hâlâ bazı kadrolarda güçlü.'; },
    opts: [
      { t: 'Ulusal bilgisayar programı: bilim önceliği', eff: function (s) { s.sci.prio.computing = Math.max(s.sci.prio.computing, 3.5); s.econ.policy.science = Math.min(0.05, s.econ.policy.science + 0.002); shock(s, { techno: 5, hard: -2 }); CW.Economy.computeBudget(s); } },
      { t: 'Batı\'dan teknoloji edinmek için istihbarat operasyonu', eff: function (s) { var q = s.intel.q || 0.3; if (CW.chance(s, 0.3 + q * 0.5)) { s.sci.lvl.computing += 0.3; CW.note(s, 'intel', 'Operasyon başarılı', 'Bilgisayar tasarımlarına ilişkin belgeler elde edildi.', 'science'); } else { CW.remember(s, 'USA', 'SU', 'threat', -6, 'Sovyet teknoloji casusluğu ifşa oldu'); CW.tens(s, 2); CW.hist(s, 'ABD\'de bir Sovyet teknoloji casusluğu ağı çökertildi.', 2, 'science'); } } },
      { t: 'Batılı bilgisayarları satın al', ok: function (s) { return s.us.cocom ? 'CoCom kısıtlamaları buna izin vermiyor' : (s.econ.reserves >= 120 ? null : 'Döviz rezervi yetersiz'); }, eff: function (s) { s.econ.reserves -= 120; s.sci.lvl.computing += 0.2; } },
      { t: 'Öncelik verme', eff: function (s) { shock(s, { techno: -4 }); } }
    ] });

  // 14 Mart 1953 (tarihsel): Klement Gottwald, Stalin'in cenazesinden döndükten sonra öldü. Bilgi amaçlı ay içi gelişme.
  def({ id: 'gottwald_death', cat: 'diplomacy', title: 'Prag\'da liderlik değişimi',
    text: 'Çekoslovakya Komünist Partisi lideri Klement Gottwald öldü. Antonín Zápotocký cumhurbaşkanlığına, Antonín Novotný parti liderliğine yükseliyor. Prag\'ın Moskova\'ya bağlılığı sürüyor; yeni yönetim ekonomik sıkıntılarla karşı karşıya.',
    eff: function (s) { var c = C(s, 'CSK'); if (!c || !c.alive || c.leader !== 'Klement Gottwald') return; c.leader = 'Antonín Novotný'; CW.Memory.leaderChanged(s, 'CSK'); c.stab = Math.max(0.05, c.stab - 0.03); CW.news(s, 'Klement Gottwald öldü; Prag\'da yeni liderlik', null, 2, 'world'); } });
  // Kırım kararı Şubat 1954'te (19 Şubat) masaya gelir
  var seed0 = Ev.seedInitial;
  Ev.seedInitial = function (s) { seed0(s); Ev.plan(s, 'gottwald_death', {}, 14); s.events.sched.push({ id: 'crimea_1954', at: 11, day: 19, ctx: {} }); };
})();
