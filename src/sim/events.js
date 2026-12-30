// Olay motoru ve olay zincirleri. Tarihsel başlangıç koşulları sabittir; olaylar koşullara bağlıdır, sabit tarihe bağlı değildir.
(function () {
  'use strict';
  var Ev = CW.Events = {};
  var P = function () { return CW.Politics; };
  var yr = function (s) { return CW.year(s.t); };
  var C = function (s, id) { return s.countries[id]; };
  var alive = function (s, id) { return s.countries[id] && s.countries[id].alive; };
  var ch = function (s, id) { return s.chars[id]; };
  var shock = function (s, m) { CW.Politics.factionShock(s, m); };
  var repShock = function (s, v, ids) { Object.values(s.reps).forEach(function (r) { if (!ids || ids.indexOf(r.id) >= 0) r.shock = (r.shock || 0) + v; }); };

  Ev.DEFS = {};
  function def(d) { Ev.DEFS[d.id] = d; }

  // ---------------- 1953 iktidar geçişi ----------------
  def({ id: 'gulag_amnesty', cat: 'politics', critical: true, title: 'Stalin sonrası af tartışması',
    text: 'Çalışma kamplarında milyonlarca mahkûm var. İçişleri, kısa cezalıların affedilmesini önerirken parti içinde suç artışından ve siyasi sonuçlarından endişe edenler var.',
    opts: [
      { t: 'Geniş af: kısa cezalılar ve siyasi olmayan suçlular serbest', eff: function (s) { s.econ.labor *= 1.01; s.unrest += 2; shock(s, { reform: 8, sec: 4, hard: -6 }); repShock(s, 3); s.counters.amnesty = 1; CW.hist(s, 'Geniş kapsamlı af ilan edildi; yaklaşık bir milyon kişi serbest bırakıldı (tarihsel ölçek).', 2, 'politics'); } },
      { t: 'Sınırlı af: yalnızca yaşlılar, çocuklu kadınlar ve kısa cezalılar', eff: function (s) { shock(s, { reform: 3, hard: -1 }); repShock(s, 1); } },
      { t: 'Af yok: düzen korunmalı', eff: function (s) { shock(s, { hard: 6, reform: -6 }); } }
    ] });
  // 14 Mart 1953 (tarihsel): Prezidyum, parti sekreterliği ile hükümet başkanlığının aynı elde toplanmasına itiraz etti.
  def({ id: 'mar53_secretariat', cat: 'politics', critical: true, once: true, title: 'Parti Sekreterliği ve hükümet başkanlığı',
    text: function (s) { var L = CW.leader(s); return 'Merkez Komitesi plenumu toplanıyor. Prezidyum üyelerinin çoğu, Stalin döneminin tekrarlanmaması için parti sekreterliği ile hükümet başkanlığının aynı kişide birleşmemesini istiyor. ' + L.name + ' olarak tutumunuz, kolektif liderliğin ilk aylarındaki güç dengesini belirleyecek.'; },
    opts: [
      { t: 'Makamları paylaş: kolektif liderliği güçlendir', eff: function (s) { s.power = Math.max(20, s.power - 5); shock(s, { appar: 6, reform: 3, hard: -2 }); s.partySupport += 0; s.flags.collective53 = s.t; CW.hist(s, 'Plenum, parti sekreterliği ile hükümet başkanlığını ayırdı; kolektif liderlik vurgulandı.', 2, 'politics'); } },
      { t: 'İki makamı birlikte koru', eff: function (s) { s.power += 6; shock(s, { appar: -8, reform: -4, sec: 2 }); s.flags.dualPost53 = s.t; CW.hist(s, 'Lider, plenumun itirazlarına rağmen parti ve hükümet makamlarını elinde tuttu.', 2, 'politics'); } },
      { t: 'Sekreterliği sadık bir kadroya ver, denetimi elde tut', ok: function (s) { return s.power >= 40 ? null : 'Liderlik gücü en az 40 olmalı'; }, eff: function (s) { s.power += 2; shock(s, { appar: -3, hard: 1 }); var cands = CW.Politics.available(s).filter(function (c) { return c.id !== s.leaderId && c.faction === CW.leader(s).faction && !c.office; }); if (cands[0]) { s.chars[cands[0].id].loyal = Math.min(100, s.chars[cands[0].id].loyal + 10); } CW.hist(s, 'Parti sekreterliğine liderin güvendiği bir kadro getirildi.', 1, 'politics'); } }
    ] });
  def({ id: 'beria_question', cat: 'politics', critical: true, once: true, title: 'Beriya sorunu',
    cond: function (s) { var b = ch(s, 'beria'); return s.leaderId !== 'beria' && b.alive && !b.arrested && s.presidium.indexOf('beria') >= 0 && s.t >= 2 && s.t <= 10; }, p: function () { return 0.35; },
    text: 'Beriya, birleşik İçişleri Bakanlığı üzerinden güvenlik aygıtını ve kendi kadrolarını genişletiyor. Prezidyum üyelerinin bir kısmı onun iktidarı tek başına ele geçirmesinden korkuyor. Mareşal Jukov liderliğindeki subaylar harekete geçmeye hazır olduklarını ima ediyor.',
    opts: [
      { t: 'Ordu desteğiyle Beriya\'yı tutuklat', ok: function (s) { return s.power >= 30 ? null : 'Liderlik gücü en az 30 olmalı'; }, eff: function (s) { var b = ch(s, 'beria'); b.arrested = true; P().vacate(s, b); s.inst.security.head = 'kruglov'; ch(s, 'kruglov').office = 'security'; s.factions.sec.str = Math.max(0.04, s.factions.sec.str - 0.05); P().normFac(s); shock(s, { sec: -15, mil: 8, appar: 6 }); s.control -= 5; s.power += 8; Ev.schedule(s, 'kgb_create', 10); CW.hist(s, 'Beriya Prezidyum toplantısında tutuklandı.', 3, 'politics'); } },
      { t: 'Yetkilerini böl: güvenlik bakanlığını elinden al', eff: function (s) { var b = ch(s, 'beria'); b.office = null; b.grudge = -40; b.amb = 1; s.inst.security.head = 'kruglov'; ch(s, 'kruglov').office = 'security'; shock(s, { sec: -6 }); s.flags.beriaAngry = s.t; Ev.schedule(s, 'kgb_create', 12); } },
      { t: 'Kolektif liderliği bozmamak için bekle', eff: function (s) { s.flags.beriaStrong = s.t; s.power -= 8; shock(s, { sec: 10, appar: -6 }); } }
    ] });
  def({ id: 'beria_plot', cat: 'politics', critical: true, once: true, title: 'Prezidyum size karşı birleşiyor',
    cond: function (s) { return s.leaderId === 'beria' && s.t >= 3 && s.t <= 9; }, p: function () { return 0.4; },
    text: 'Güvenlik aygıtındaki kaynaklarınız, Kruşçev ve Malenkov\'un orduyla temas kurduğunu bildiriyor. Prezidyum çoğunluğu sizi devre dışı bırakmayı planlıyor olabilir.',
    opts: [
      { t: 'Önce davran: komploculara karşı tutuklama emri', eff: function (s) { var p = CW.clamp(0.3 + (s.power - 50) / 50 + (s.control - 60) / 100, 0.1, 0.8); if (CW.chance(s, p)) { ['khrushchev'].forEach(function (id) { ch(s, id).arrested = true; P().vacate(s, ch(s, id)); }); s.power += 15; s.counters.purges++; shock(s, { appar: -20, mil: -10, hard: -5, sec: 10 }); CW.hist(s, 'Beriya rakiplerini tutuklattı.', 3, 'politics'); } else { Ev.oust(s, 'khrushchev', 'Prezidyum darbesiyle devrildi'); } } },
      { t: 'Uzlaş: güvenlik bakanlığını bırak, reform programını sürdür', eff: function (s) { s.inst.security.head = 'kruglov'; ch(s, 'kruglov').office = 'security'; ch(s, 'beria').office = null; s.power -= 15; shock(s, { appar: 10, mil: 6, sec: -10 }); } },
      { t: 'Görevden çekil', eff: function (s) { Ev.oust(s, 'malenkov', 'istifa etti'); } }
    ] });
  def({ id: 'kgb_create', cat: 'politics', title: 'Devlet Güvenlik Komitesi kuruldu', text: 'Güvenlik ve istihbarat işlevleri İçişleri Bakanlığı\'ndan ayrılarak Bakanlar Kurulu\'na bağlı Devlet Güvenlik Komitesi (KGB) altında toplandı.',
    eff: function (s) { s.flags.kgb = s.t; if (ch(s, 'serov').alive && !ch(s, 'serov').office) { s.inst.security.head = 'serov'; ch(s, 'serov').office = 'security'; if (ch(s, 'kruglov').office === 'security') ch(s, 'kruglov').office = null; } CW.Politics.instNames(s); CW.hist(s, 'KGB kuruldu.', 2, 'politics'); } });
  def({ id: 'east_german_uprising', defIdx: 1, cat: 'diplomacy', critical: true, once: true, title: 'Doğu Almanya\'da işçi ayaklanması',
    cond: function (s) { return alive(s, 'DDR') && C(s, 'DDR').stab < 0.5 && s.t >= 2 && C(s, 'DDR').suStatus === 'satellite'; }, p: function (s) { return s.t < 8 ? 0.2 : 0.02; },
    text: 'Doğu Berlin\'de çalışma normlarının artırılmasına karşı başlayan grev, Doğu Almanya geneline yayıldı. Yerel yönetim durumu kontrol edemiyor ve Sovyet birliklerinden yardım istiyor.',
    opts: [
      { t: 'Sovyet birlikleriyle düzeni sağla', eff: function (s) { CW.Military.intervene(s, 'DDR', 'işçi ayaklanması'); } },
      { t: '"Yeni Rota": normları geri al, ekonomik yardım ver', eff: function (s) { var d = C(s, 'DDR'); d.stab += 0.2; d.aidSU += 4; s.econ.reserves -= 100; CW.remember(s, 'DDR', 'SU', 'aid', 12, 'Ayaklanma sonrası Sovyet ekonomik desteği'); shock(s, { hard: -4, reform: 4 }); } },
      { t: 'Doğu Alman güçleri halletsin', eff: function (s) { var d = C(s, 'DDR'); if (CW.chance(s, 0.5)) { d.stab += 0.05; } else { d.stab = Math.max(0, d.stab - 0.15); CW.Military.intervene(s, 'DDR', 'kontrolden çıkan ayaklanma'); } } }
    ] });
  def({ id: 'korea_armistice', defIdx: 0, cat: 'military', critical: true, once: true, title: 'Kore\'de ateşkes görüşmeleri',
    cond: function (s) { return s.t >= 2 && s.wars.some(function (w) { return w.id === 'w_korea' && w.active; }); }, p: function () { return 0.5; },
    text: 'Panmunjom\'daki görüşmeler kritik aşamada. Pekin ve Pyongyang savaş yorgunu; Washington ateşkese yakın. Moskova\'nın tavrı belirleyici olacak.',
    opts: [
      { t: 'Ateşkesi destekle: mevcut cephe hattında savaş bitsin', eff: function (s) { var w = s.wars.filter(function (x) { return x.id === 'w_korea'; })[0]; CW.Military.endWar(s, w, 'ceasefire'); CW.remember(s, 'USA', 'SU', 'treaty', 6, 'Kore ateşkesine destek'); CW.tens(s, -(6)); } },
      { t: 'Savaşı sürdür: daha iyi koşullar için baskı yap', eff: function (s) { var w = s.wars.filter(function (x) { return x.id === 'w_korea'; })[0]; w.noCeasefire = true; CW.tens(s, 3); CW.remember(s, 'CHN', 'SU', 'abandon', -5, 'Moskova savaşın uzamasını istedi'); } },
      { t: 'Desteği artır: Sovyet hava birliklerini açıkça devreye sok', eff: function (s) { CW.Military.setSupport(s, 'w_korea', 1, 5); } }
    ] });
  def({ id: 'turkey_claims', cat: 'diplomacy', critical: false, once: true, title: 'Türkiye\'ye yönelik toprak talepleri',
    cond: function (s) { return s.t >= 1 && s.t <= 12; }, p: function () { return 0.3; },
    text: '1945\'teki Kars-Ardahan talepleri ve Boğazlar notası Türkiye\'yi NATO\'ya itti. Dışişleri bu taleplerden resmen vazgeçilmesini öneriyor; bu, Türkiye\'nin ittifaklarını değiştirmez ama ilişkileri yumuşatabilir.',
    opts: [
      { t: 'Taleplerden resmen vazgeç', eff: function (s) { CW.remember(s, 'TUR', 'SU', 'renounce', 18, 'Moskova Kars-Ardahan taleplerinden vazgeçti'); s.rel.TUR.SU.threat -= 8; shock(s, { hard: -3 }); CW.hist(s, 'SSCB Türkiye\'den toprak taleplerinden vazgeçti.', 2, 'diplomacy'); } },
      { t: 'Talepleri koru: pazarlık kozu olarak kalsın', eff: function (s) { s.flags.claims_TUR = true; shock(s, { hard: 3 }); } }
    ] });
  def({ id: 'virgin_lands', cat: 'economy', critical: false, once: true, title: 'Tahıl sorunu ve bakir topraklar',
    cond: function (s) { return s.t >= 6 && s.t <= 30 && s.econ.foodBal < 1.03; }, p: function () { return 0.2; },
    text: 'Tahıl üretimi savaş öncesi düzeyin altında. Parti aygıtı Kazakistan ve Sibirya\'daki bakir toprakların sürülmesini; Gosplan ise mevcut kolhozlara yatırım ve alım fiyatı artışını savunuyor.',
    opts: [
      { t: 'Bakir Topraklar Kampanyası\'nı başlat', eff: function (s) { CW.Economy.startProgram(s, 'virgin'); shock(s, { appar: 5 }); } },
      { t: 'Kolhoz alım fiyatlarını artır', eff: function (s) { s.econ.policy.foodSub = 2; s.econ.inv.agri += 0.03; shock(s, { techno: 3 }); repShock(s, 2); } },
      { t: 'Ertele', eff: function () { } }
    ] });
  def({ id: 'lysenko', cat: 'science', critical: false, once: true, title: 'Biyologlar Lısenkoculuğa karşı',
    cond: function (s) { return s.t >= 8; }, p: function () { return 0.03; },
    text: 'Önde gelen bilim insanları, genetiği reddeden Lısenko doktrininin tarım bilimini on yıllarca geri bıraktığını belirten bir mektup imzaladı.',
    opts: [
      { t: 'Lısenkoculuğa son ver; genetik araştırmalara izin', eff: function (s) { s.flags.lysenkoEnd = s.t; shock(s, { techno: 6, hard: -4 }); s.sci.lvl.agri += 0.1; } },
      { t: 'Resmî doktrini koru', eff: function (s) { shock(s, { hard: 3, techno: -5 }); } }
    ] });
  def({ id: 'austria_treaty', cat: 'diplomacy', critical: false, once: true, title: 'Avusturya Devlet Antlaşması',
    cond: function (s) { return s.t >= 12 && alive(s, 'AUT') && !s.flags.austriaFree; }, p: function () { return 0.05; },
    text: 'Viyana, dört gücün işgaline son verilmesi karşılığında kalıcı tarafsızlık taahhüdü öneriyor. Sovyet birliklerinin çekilmesi Batı\'da iyi niyet göstergesi sayılır.',
    opts: [
      { t: 'Tarafsızlık karşılığında antlaşmayı imzala', eff: function (s) { CW.Diplomacy.sign(s, { parties: ['SU', 'AUT'], clauses: [{ type: 'concession', from: 'SU', to: 'AUT', kind: 'austriaNeutral' }, { type: 'neutrality', from: 'AUT' }, { type: 'trade', from: 'SU', to: 'AUT', lvl: 1 }], months: 0, name: 'Avusturya Devlet Antlaşması' }); s.culture.soft += 3; CW.remember(s, 'USA', 'SU', 'treaty', 4, 'Avusturya\'dan çekilme'); } },
      { t: 'Ek olarak petrol tazminatı iste', eff: function (s) { if (CW.chance(s, 0.6)) { CW.Diplomacy.sign(s, { parties: ['SU', 'AUT'], clauses: [{ type: 'concession', from: 'SU', to: 'AUT', kind: 'austriaNeutral' }, { type: 'neutrality', from: 'AUT' }, { type: 'aid', from: 'AUT', to: 'SU', amt: 40 }], months: 120, name: 'Avusturya Devlet Antlaşması' }); } else CW.remember(s, 'AUT', 'SU', 'snub', -6, 'Moskova ek tazminat dayattı'); } },
      { t: 'Görüşmeleri ertele', eff: function (s) { CW.remember(s, 'AUT', 'SU', 'snub', -4, 'Moskova antlaşmayı erteledi'); } }
    ] });
  def({ id: 'iran_coup', cat: 'diplomacy', critical: false, once: true, title: 'İran\'da darbe hazırlığı',
    cond: function (s) { return s.t >= 3 && s.t <= 9 && alive(s, 'IRN') && C(s, 'IRN').gov === 'democracy'; }, p: function () { return 0.3; },
    text: 'İstihbaratımız, petrolü millileştiren Musaddık hükümetine karşı İngiliz ve Amerikan servislerinin şah yanlısı subaylarla darbe hazırladığını bildiriyor. Tahran\'daki Tudeh Partisi güçlü ama bölünmüş.',
    opts: [
      { t: 'Musaddık\'ı gizlice uyar', eff: function (s) { var q = s.intel.q || 0.3; if (CW.chance(s, 0.3 + q * 0.5)) { C(s, 'IRN').stab += 0.1; CW.remember(s, 'IRN', 'SU', 'aid', 10, 'Moskova darbeye karşı uyardı'); CW.hist(s, 'İran\'da darbe girişimi önlendi.', 2, 'world'); } else CW.World.govChange(s, C(s, 'IRN'), 'right'); } },
      { t: 'Tudeh Partisi\'ni harekete geçir', eff: function (s) { var c = C(s, 'IRN'); c.suBacked = 0.6; c.left += 0.1; if (CW.chance(s, 0.35)) CW.World.govChange(s, c, 'left'); else { CW.World.govChange(s, c, 'right'); CW.remember(s, 'IRN', 'SU', 'intervention', -15, 'Sovyet destekli Tudeh girişimi'); } CW.tens(s, 4); } },
      { t: 'Karışma', eff: function (s) { CW.World.govChange(s, C(s, 'IRN'), 'right'); C(s, 'IRN').usBacked = 1; CW.remember(s, 'IRN', 'USA', 'coup', 8, 'ABD-İngiliz destekli darbe'); } }
    ] });
  def({ id: 'guatemala', cat: 'diplomacy', critical: false, once: true, title: 'Guatemala\'ya baskı',
    cond: function (s) { return s.t >= 10 && alive(s, 'GTM') && C(s, 'GTM').gov === 'democracy' && C(s, 'GTM').eco > 0; }, p: function () { return 0.06; },
    text: 'Toprak reformu yapan Árbenz hükümeti Washington\'ın hedefinde. Guatemala silah satın almak için Doğu Bloku\'na başvurdu.',
    opts: [
      { t: 'Çekoslovakya üzerinden silah gönder', eff: function (s) { var c = C(s, 'GTM'); c.milAid += 3; c.stab += 0.05; CW.tens(s, 3); if (CW.chance(s, 0.55)) CW.World.govChange(s, c, 'right'); CW.remember(s, 'GTM', 'SU', 'aid', 8, 'Doğu Bloku silahları'); } },
      { t: 'Diplomatik destek ve BM\'de kınama', eff: function (s) { if (CW.chance(s, 0.7)) CW.World.govChange(s, C(s, 'GTM'), 'right'); s.culture.soft += 1; } },
      { t: 'Karışma', eff: function (s) { CW.World.govChange(s, C(s, 'GTM'), 'right'); } }
    ] });
  def({ id: 'geneva_indochina', defIdx: 0, cat: 'military', critical: true, once: true, title: 'Cenevre Konferansı: Çinhindi',
    cond: function (s) { var w = s.wars.filter(function (x) { return x.id === 'w_indochina' && x.active; })[0]; return w && s.t >= 12 && w.terr[0].ctrl > 0.6; }, p: function () { return 0.3; },
    text: 'Fransız kuvvetleri ağır kayıplar verdi. Cenevre\'de Vietnam\'ın geçici olarak 17. paralelden bölünmesi ve Laos ile Kamboçya\'nın bağımsızlığı görüşülüyor. Hanoi tam zafer istiyor; Pekin ve Moskova\'nın baskısı belirleyici.',
    opts: [
      { t: '17. paralelde bölünmeyi destekle', eff: function (s) { var w = s.wars.filter(function (x) { return x.id === 'w_indochina'; })[0]; w.terr.forEach(function (t) { t.ctrl = t.id === 'VNN' ? 1 : 0; }); CW.Military.endWar(s, w, 'ceasefire'); CW.tens(s, -(4)); CW.remember(s, 'FRA', 'SU', 'treaty', 8, 'Cenevre uzlaşması'); CW.remember(s, 'DRV', 'SU', 'abandon', -6, 'Moskova bizi bölünmeye razı etti'); } },
      { t: 'Tam zafer için Hanoi\'yi destekle', eff: function (s) { var w = s.wars.filter(function (x) { return x.id === 'w_indochina'; })[0]; w.noCeasefire = true; CW.Military.setSupport(s, w.id, 1, 3); } },
      { t: 'Kararı Hanoi ve Pekin\'e bırak', eff: function (s) { var w = s.wars.filter(function (x) { return x.id === 'w_indochina'; })[0]; if (CW.chance(s, 0.6)) { w.terr.forEach(function (t) { t.ctrl = t.id === 'VNN' ? 1 : 0; }); CW.Military.endWar(s, w, 'ceasefire'); } } }
    ] });
  def({ id: 'destalin', cat: 'politics', critical: true, once: true, title: 'XX. Parti Kongresi: Stalin\'in mirası',
    cond: function (s) { var h = CW.Heritage ? CW.Heritage.x20(s) : 0; return yr(s) >= 1955 && (h > 0 || h === 0 && CW.leader(s).reform >= 0.15) && s.partySupport > 38; }, p: function () { return 0.06; },
    text: 'Kongre hazırlıkları sürerken, rehabilitasyon komisyonu Stalin döneminin kitlesel baskılarına ilişkin belgeleri sundu. Bunları partiye açıklamak sistemi meşrulaştırabilir — ya da temellerini sarsabilir.',
    opts: [
      { t: 'Kapalı oturumda Stalin\'in suçlarını açıkla', eff: function (s) { s.flags.destalin = s.t; shock(s, { hard: -20, reform: 15, appar: -4 }); s.culture.soft += 5; ['POL', 'HUN', 'CSK', 'DDR', 'BGR', 'ROU'].forEach(function (id) { if (alive(s, id)) C(s, id).stab = Math.max(0, C(s, id).stab - 0.12); }); CW.remember(s, 'CHN', 'SU', 'split', -15, 'Moskova\'nın Stalin\'i reddetmesi'); CW.remember(s, 'ALB', 'SU', 'split', -20, 'Destalinizasyon'); CW.remember(s, 'YUG', 'SU', 'treaty', 10, 'Destalinizasyon'); CW.hist(s, 'Stalin\'in suçları parti kongresinde açıklandı: Çözülme dönemi başladı.', 4, 'politics'); if (CW.Heritage) CW.Heritage.onX20(s, 0); } },
      { t: 'Kişi kültünü genel ifadelerle eleştir', eff: function (s) { s.flags.destalinPartial = s.t; shock(s, { hard: -6, reform: 5 }); if (CW.Heritage) CW.Heritage.onX20(s, 1); } },
      { t: 'Stalin\'in mirasını savun', eff: function (s) { shock(s, { hard: 12, reform: -12 }); CW.remember(s, 'CHN', 'SU', 'treaty', 6, 'İdeolojik süreklilik'); if (CW.Heritage) CW.Heritage.onX20(s, 2); } }
    ] });
  // V0.11.1: olay tarihteki ayında çıkmayabilir; ad çıktığı aya ve mevsime uyar
  var polT = function (s) { return 'Polonya\'da ' + CW.MONTHS[CW.monthOf(s.t)] + ' krizi'; }, pragT = function (s) { return 'Prag ' + ['Kışı', 'Baharı', 'Yazı', 'Sonbaharı'][Math.floor((CW.monthOf(s.t) + 1) % 12 / 3)]; };
  def({ id: 'poland_october', defIdx: 0, cat: 'diplomacy', critical: true, once: true, title: 'Polonya\'da Ekim krizi', titleFn: function (s) { return polT(s); },
    cond: function (s) { return alive(s, 'POL') && C(s, 'POL').suStatus === 'satellite' && C(s, 'POL').stab < (yr(s) <= 1958 ? 0.5 : 0.42) && yr(s) >= 1955; }, p: function () { return 0.12; },
    text: 'Poznań\'daki işçi protestolarının ardından Polonya Birleşik İşçi Partisi, hapisten çıkmış ulusal komünist bir lideri yeniden göreve getirmek istiyor. Sovyet birlikleri Varşova\'ya doğru hareket ediyor; Polonya ordusu direnmeye hazır.',
    opts: [
      { t: 'Ulusal komünist liderliği kabul et; ittifak sadakati şartıyla', eff: function (s) { var c = C(s, 'POL'); c.stab += 0.25; c.flags.national = true; CW.Powers.setLine(s, 'POL', 'national'); c.leader = 'Ulusal komünist parti yönetimi'; CW.remember(s, 'POL', 'SU', 'treaty', 15, 'Moskova Polonya yolunu kabul etti'); shock(s, { hard: -6, reform: 4 }); } },
      { t: 'Askerî müdahale', later: 'Halk unutmaz: korku dağılınca hareket daha büyük dönebilir.', eff: function (s) { CW.Military.intervene(s, 'POL', polT(s).replace(/^.*?'da /, '')); s.counters.casHist.push(3); } },
      { t: 'Ekonomik yardım ve tavizlerle krizi yatıştır', later: 'Reform ertelenir: ileride daha büyük bir yardım talebi doğabilir.', eff: function (s) { var c = C(s, 'POL'); c.aidSU += 5; c.stab += 0.12; s.econ.reserves -= 150; CW.Conseq.add(s, 'satAid', 'POL'); } }
    ] });
  def({ id: 'hungary_crisis', cat: 'diplomacy', critical: true, once: true, title: 'Macaristan\'da devrim',
    cond: function (s) { return alive(s, 'HUN') && C(s, 'HUN').suStatus === 'satellite' && C(s, 'HUN').stab < (yr(s) <= 1958 ? 0.48 : 0.4) && yr(s) >= 1955; }, p: function () { return 0.12; },
    text: 'Budapeşte\'de öğrenci gösterileri silahlı ayaklanmaya dönüştü. Reformcu bir başbakan çok partili sisteme dönüşü ve Varşova Paktı\'ndan (ya da Sovyet ittifakından) ayrılarak tarafsızlığı tartışıyor.',
    opts: [
      { t: 'Kapsamlı askerî müdahale', later: 'Halk unutmaz: korku dağılınca hareket daha büyük dönebilir.', eff: function (s) { CW.Military.intervene(s, 'HUN', 'Macar devrimi'); s.counters.casHist.push(2); CW.remember(s, 'YUG', 'SU', 'intervention', -10, 'Macaristan müdahalesi'); } },
      { t: 'Tarafsız ve çok partili Macaristan\'ı kabul et', eff: function (s) { var c = C(s, 'HUN'); CW.Regime.change(s, c, { gov: 'democracy', lead: 'reform', path: 'revolution' }); if (CW.Needs) CW.Needs.mark(s, c, 'tarafsızlığını kabul ettik', 'satellite'); c.suStatus = 'none'; c.flags.neutral = s.t; CW.Diplomacy.enforceNeutrality(s, c); c.eco = -0.1; c.stab = 0.5; c.bases = (c.bases || []).filter(function (b) { return b !== 'SU'; }); s.mapDirty = true; ['WARSAW', 'COMECON'].forEach(function (o) { CW.Diplomacy.leaveOrg(s, o, 'HUN'); }); CW.remember(s, 'HUN', 'SU', 'treaty', 20, 'Moskova Macar tarafsızlığını tanıdı'); s.culture.soft += 6; shock(s, { hard: -15, mil: -10, sec: -8, reform: 8 }); ['POL', 'CSK', 'DDR', 'ROU', 'BGR'].forEach(function (id) { if (alive(s, id)) C(s, id).stab = Math.max(0, C(s, id).stab - 0.08); }); CW.hist(s, 'Macaristan tarafsız ve çok partili bir devlet oldu.', 3, 'diplomacy'); } },
      { t: 'Reformcu komünist hükümeti sınırlı tavizlerle destekle', eff: function (s) { var c = C(s, 'HUN'); if (CW.chance(s, 0.3 + c.stab)) { c.stab += 0.2; c.flags.national = true; CW.Powers.setLine(s, 'HUN', 'reform'); CW.remember(s, 'HUN', 'SU', 'treaty', 10, 'Reformlara Moskova onayı'); } else CW.Military.intervene(s, 'HUN', 'kontrolden çıkan devrim'); } }
    ] });
  def({ id: 'suez', cat: 'diplomacy', critical: true, once: true, title: 'Süveyş Krizi',
    cond: function (s) { return yr(s) >= 1956 && alive(s, 'EGY') && C(s, 'EGY').gov !== 'monarchy' && CW.orient(s, 'EGY') > -0.3 && !CW.World.atWar(s, 'EGY'); }, p: function () { return 0.05; },
    text: 'Mısır Süveyş Kanalı\'nı millileştirdi. İngiltere, Fransa ve İsrail askerî harekât başlattı. Kahire Moskova\'dan destek istiyor; Washington müttefiklerinin bu girişiminden memnun değil.',
    opts: [
      { t: 'Saldırganlara sert uyarı: müdahale tehdidi', eff: function (s) { var w = CW.Military.startWar(s, 'ISR', 'EGY', { name: 'Süveyş Savaşı', ctrl0: 0.1 }); w.a.push('GBR', 'FRA'); CW.tens(s, 8); CW.remember(s, 'EGY', 'SU', 'aid', 25, 'Süveyş krizinde Sovyet desteği'); Object.values(s.countries).forEach(function (c) { if (c.alive && (c.region === 'mideast' || c.region === 'africa') && c.id !== 'ISR') CW.remember(s, c.id, 'SU', 'aid', 6, 'Süveyş\'te Arap dünyasına destek'); }); if (CW.chance(s, 0.75)) CW.Military.endWar(s, w, 'ceasefire'); s.culture.prestige += 4; } },
      { t: 'Silah ve diplomatik destek', eff: function (s) { var w = CW.Military.startWar(s, 'ISR', 'EGY', { name: 'Süveyş Savaşı', ctrl0: 0.1 }); w.a.push('GBR', 'FRA'); CW.Military.setSupport(s, w.id, -1, 3); CW.remember(s, 'EGY', 'SU', 'aid', 12, 'Sovyet silahları'); } },
      { t: 'Uzak dur', eff: function (s) { var w = CW.Military.startWar(s, 'ISR', 'EGY', { name: 'Süveyş Savaşı', ctrl0: 0.1 }); w.a.push('GBR', 'FRA'); CW.remember(s, 'EGY', 'SU', 'abandon', -8, 'Moskova Süveyş\'te sessiz kaldı'); } }
    ] });
  def({ id: 'brd_nato', cat: 'diplomacy', critical: true, once: true, title: 'Batı Almanya NATO\'ya katıldı',
    text: 'Batı Almanya NATO\'ya katıldı ve yeniden silahlanıyor. Doğu Avrupa\'daki müttefikler ortak bir askerî çerçeve bekliyor.',
    opts: [
      { t: 'Varşova Paktı\'nı kur', eff: function (s) { var mem = ['SU'].concat(Object.values(s.countries).filter(function (c) { return c.alive && c.suStatus === 'satellite' && c.region === 'europe'; }).map(function (c) { return c.id; })); CW.Diplomacy.foundOrg(s, 'WARSAW', 'SU', mem); CW.tens(s, 3); } },
      { t: 'Bunun yerine tüm Avrupa\'yı kapsayan güvenlik sistemi öner', eff: function (s) { s.culture.soft += 2; CW.remember(s, 'BRD', 'SU', 'visit', 4, 'Avrupa güvenlik sistemi önerisi'); s.flags.panEuro = s.t; } }
    ] });
  def({ id: 'cominform', cat: 'diplomacy', critical: false, once: true, title: 'Tito ile uzlaşma',
    cond: function (s) { return (s.flags.destalin || s.flags.destalinPartial) && alive(s, 'YUG') && s.orgs.COMINFORM && s.orgs.COMINFORM.active; }, p: function () { return 0.08; },
    text: 'Belgrad, Kominform\'un dağıtılması ve 1948 kararlarının geri alınması hâlinde ilişkileri normalleştirmeye hazır. Yugoslavya bağlantısızlık çizgisini koruyacak.',
    opts: [
      { t: 'Kominform\'u dağıt, Belgrad\'ı ziyaret et', eff: function (s) { CW.Diplomacy.dissolve(s, 'COMINFORM'); CW.remember(s, 'YUG', 'SU', 'renounce', 25, 'Moskova 1948 hatasını kabul etti'); shock(s, { hard: -6 }); CW.remember(s, 'ALB', 'SU', 'split', -10, 'Tito ile uzlaşma'); } },
      { t: 'Kominform\'u koru', eff: function (s) { shock(s, { hard: 2 }); } }
    ] });
  def({ id: 'sino_tension', cat: 'diplomacy', critical: false, once: true, title: 'Pekin\'le ideolojik gerilim',
    cond: function (s) { return (s.flags.destalin || s.flags.armsControl) && C(s, 'CHN').suStatus === 'ally' && yr(s) >= 1957; }, p: function () { return 0.05; },
    text: 'Çin yönetimi destalinizasyonu ve Batı ile yumuşamayı "revizyonizm" olarak eleştiriyor; dünya komünist hareketinin liderliği konusunda Moskova\'ya meydan okuyor.',
    opts: [
      { t: 'Ekonomik ve teknik yardımı artır', later: 'Çin bu destekle büyüdükçe eşit ortaklık isteyebilir.', eff: function (s) { CW.Diplomacy.sign(s, { parties: ['SU', 'CHN'], clauses: [{ type: 'aid', from: 'SU', to: 'CHN', amt: 300 }, { type: 'tech', from: 'SU', to: 'CHN', field: 'industry' }], months: 60, name: 'Çin–Sovyet Teknik Yardım Protokolü' }); } },
      { t: 'İdeolojik tartışmayı açıkça yürüt', eff: function (s) { CW.remember(s, 'CHN', 'SU', 'split', -12, 'Açık ideolojik polemik'); shock(s, { reform: 2 }); } },
      { t: 'Hareketin liderliğinde ortaklık öner', ok: function (s) { return s.factions.hard.app > 70 && s.factions.hard.str > 0.25 ? 'Stalinist kanat Pekin\'e eşitlik tanınmasına karşı (onay 70 üstü)' : null; }, eff: function (s) { CW.remember(s, 'CHN', 'SU', 'treaty', 10, 'Eşit ortaklık önerisi'); shock(s, { hard: -3 }); } }
    ] });
  def({ id: 'great_leap', cat: 'diplomacy', critical: false, once: true, title: 'Çin\'de "Büyük İleri Atılım"',
    cond: function (s) { var c = C(s, 'CHN'); return c.gov === 'communist' && !c.flags.reformed && yr(s) >= 1958 && yr(s) <= 1962; }, p: function () { return 0.06; },
    text: 'Pekin, kolektifleştirmeyi ve köy çelik ocaklarını hızlandıran radikal bir kampanya başlatmak üzere. Sovyet uzmanları ciddi bir kıtlık riski konusunda uyarıyor.',
    opts: [
      { t: 'Açıkça uyar ve ılımlı plan öner', eff: function (s) { CW.remember(s, 'CHN', 'SU', 'snub', -6, 'Moskova\'nın vesayetçi uyarıları'); if (CW.chance(s, 0.35)) return; C(s, 'CHN').flags.leap = s.t; Ev.schedule(s, 'leap_end', 36); } },
      { t: 'Uzman ve ekipmanla destekle', eff: function (s) { CW.remember(s, 'CHN', 'SU', 'aid', 8, 'Sovyet desteği'); C(s, 'CHN').flags.leap = s.t; Ev.schedule(s, 'leap_end', 30); s.econ.reserves -= 80; } },
      { t: 'Sovyet uzmanlarını geri çek', eff: function (s) { CW.remember(s, 'CHN', 'SU', 'split', -25, 'Sovyet uzmanlarının geri çekilmesi'); C(s, 'CHN').flags.leap = s.t; Ev.schedule(s, 'leap_end', 36); } }
    ] });
  def({ id: 'leap_end', cat: 'diplomacy', title: 'Çin\'de kampanya sona erdi', text: 'Büyük İleri Atılım ağır bir kıtlık ve ekonomik çöküşle sona erdi; Pekin pragmatik bir rotaya dönüyor.',
    eff: function (s) { var c = C(s, 'CHN'); c.flags.leap = false; c.pop *= 0.97; c.stab = Math.max(0, c.stab - 0.1); CW.hist(s, 'Çin\'deki radikal kampanya kıtlıkla sonuçlandı.', 3, 'world'); } });
  def({ id: 'cuba_revolution', defIdx: 2, cat: 'diplomacy', critical: true, once: true, title: 'Küba\'da devrim',
    cond: function (s) { var c = C(s, 'CUB'); return c && c.alive && c.gov === 'military' && c.stab < 0.45 && yr(s) >= 1956; }, p: function () { return 0.05; },
    text: 'Havana\'da Batista rejimi devrildi. Yeni yönetim Amerikan şirketlerinin mülklerini millileştiriyor; Washington\'da siyasi fırtına koptu. Devrimciler henüz komünist değil, ama Moskova ile ilişki arıyorlar.',
    eff0: function (s) { var c = C(s, 'CUB'); CW.World.govChange(s, c, 'left'); c.gov = 'authoritarian'; c.leader = 'Devrimci hükümet'; c.flags.embargo_USA = true; s.rel.CUB.USA.trust -= 40; s.us.approval -= 0.03; CW.news(s, 'Küba devrimi Washington\'da siyasi krize yol açtı', null, 2); },
    opts: [
      { t: 'Şeker alım anlaşması ve kredi öner', eff: function (s) { CW.Diplomacy.sign(s, { parties: ['SU', 'CUB'], clauses: [{ type: 'trade', from: 'SU', to: 'CUB', lvl: 3 }, { type: 'credit', from: 'SU', to: 'CUB', amt: 200, rate: 0.02, term: 144 }], months: 60, name: 'Sovyet–Küba Ticaret Anlaşması' }); C(s, 'CUB').left += 0.2; } },
      { t: 'Silah ve askerî danışman gönder', eff: function (s) { C(s, 'CUB').milAid += 4; CW.remember(s, 'CUB', 'SU', 'aid', 15, 'Sovyet askerî desteği'); CW.tens(s, 4); C(s, 'CUB').left += 0.25; } },
      { t: 'Temkinli ol: yalnızca diplomatik tanıma', eff: function (s) { CW.remember(s, 'CUB', 'SU', 'treaty', 5, 'Tanınma'); } }
    ] });
  def({ id: 'cuba_missiles', defIdx: 2, cat: 'military', critical: true, once: true, title: 'Küba\'ya füze konuşlandırma önerisi',
    cond: function (s) { var c = C(s, 'CUB'); return c && c.alive && s.rel.CUB.SU.trust > 35 && CW.orient(s, 'CUB') > 0.2 && yr(s) >= 1960 && !s.crisis && s.sci.done.indexOf('icbm') < 0; }, p: function () { return 0.04; },
    text: function (s) { return 'Savunma Bakanlığı, ' + (CW.Military.usMissilesTUR(s) ? 'ABD\'nin Türkiye ve İtalya\'daki füzelerine' : 'ABD\'nin nükleer üstünlüğüne') + ' karşılık Küba\'ya orta menzilli füzeler yerleştirilmesini öneriyor. Havana, ABD işgaline karşı güvence istiyor. Bu adım ciddi bir nükleer kriz doğurabilir.'; },
    opts: [
      { t: 'Füzeleri gizlice konuşlandır', eff: function (s) { CW.Diplomacy.sign(s, { parties: ['SU', 'CUB'], clauses: [{ type: 'base', from: 'CUB', to: 'SU' }, { type: 'security_guarantee', from: 'SU', to: 'CUB' }], months: 0, name: 'Sovyet–Küba Savunma Protokolü' }); CW.Military.crisisCheck(s, 'base_CUB'); } },
      { t: 'Yalnızca konvansiyonel güvenlik garantisi ver', eff: function (s) { CW.Diplomacy.sign(s, { parties: ['SU', 'CUB'], clauses: [{ type: 'security_guarantee', from: 'SU', to: 'CUB' }], months: 0, name: 'Sovyet–Küba Güvenlik Garantisi' }); CW.tens(s, 3); } },
      { t: 'Öneriyi reddet', eff: function (s) { shock(s, { mil: -3 }); } }
    ] });
  def({ id: 'berlin', cat: 'diplomacy', critical: true, once: true, title: 'Berlin sorunu',
    cond: function (s) { return yr(s) >= 1958 && alive(s, 'DDR') && C(s, 'DDR').stab < 0.6 && !s.flags.berlinOpen; }, p: function () { return 0.03; },
    text: 'Her ay on binlerce Doğu Alman, açık sektör sınırından Batı Berlin\'e geçiyor; mühendisler ve doktorlar kaybediliyor. Doğu Berlin yönetimi sınırın kapatılmasını istiyor.',
    opts: [
      { t: 'Sınırı fiziksel bir duvarla kapat', eff: function (s) { s.flags.berlinWall = s.t; var d = C(s, 'DDR'); d.stab += 0.25; d.g += 0.01; s.culture.soft -= 6; CW.remember(s, 'BRD', 'SU', 'threat', -15, 'Berlin Duvarı'); CW.tens(s, 6); CW.hist(s, 'Berlin\'de sektör sınırı duvarla kapatıldı.', 3, 'diplomacy'); } },
      { t: 'Batı\'ya ültimatom: Berlin "serbest şehir" olsun', eff: function (s) { CW.Military.crisisCheck(s, 'berlin'); } },
      { t: 'Konfederasyon ve tarafsız Almanya müzakereleri öner', eff: function (s) { s.flags.germanNeutral = s.t; CW.remember(s, 'BRD', 'SU', 'visit', 10, 'Alman sorununda müzakere önerisi'); CW.remember(s, 'DDR', 'SU', 'abandon', -12, 'Moskova Doğu Almanya\'yı pazarlık konusu yaptı'); s.culture.soft += 3; } },
      { t: 'Bir şey yapma', eff: function (s) { C(s, 'DDR').stab = Math.max(0, C(s, 'DDR').stab - 0.1); C(s, 'DDR').gdp *= 0.98; } }
    ] });
  def({ id: 'prague', defIdx: 1, cat: 'diplomacy', critical: true, once: true, title: 'Prag Baharı', titleFn: function (s) { return pragT(s); },
    cond: function (s) { var c = C(s, 'CSK'); return c && c.alive && c.suStatus === 'satellite' && yr(s) >= 1963 && s.rel.CSK.SU.trust < 45 && c.stab < 0.55 && s.laws.press <= 2; }, p: function () { return 0.05; },
    text: 'Çekoslovak Komünist Partisi "insan yüzlü sosyalizm" programı ilan etti: sansür kaldırılıyor, ekonomik reformlar hızlanıyor. Varşova Paktı\'ndan ayrılık söz konusu değil, ama Doğu Berlin ve Varşova kaygılı.',
    opts: [
      { t: 'Müdahale et', later: 'Halk unutmaz: korku dağılınca hareket daha büyük dönebilir.', eff: function (s) { CW.Military.intervene(s, 'CSK', pragT(s)); CW.remember(s, 'ROU', 'SU', 'intervention', -10, 'Çekoslovakya müdahalesi'); } },
      { t: 'Reformları kabul et ve izle', eff: function (s) { var c = C(s, 'CSK'); c.flags.reformed = s.t; CW.Powers.setLine(s, 'CSK', 'reform'); c.stab += 0.15; CW.remember(s, 'CSK', 'SU', 'treaty', 20, 'Moskova reformlara saygı gösterdi'); shock(s, { hard: -10, reform: 6, sec: -5 }); s.culture.soft += 4; s.econ.expect += 0.02; } },
      { t: 'Ekonomik yardım karşılığında reformların sınırlandırılması', later: 'Reform ertelenir: ileride daha büyük bir yardım talebi doğabilir.', eff: function (s) { var c = C(s, 'CSK'); c.aidSU += 4; s.econ.reserves -= 120; if (CW.chance(s, 0.6)) { c.stab += 0.15; CW.Conseq.add(s, 'satAid', 'CSK'); } else CW.Military.intervene(s, 'CSK', 'reform süreci kontrolden çıktı'); } }
    ] });
  def({ id: 'afghan_request', defIdx: 2, cat: 'military', critical: true, once: true, title: 'Kabil askerî müdahale istiyor',
    cond: function (s) { var c = C(s, 'AFG'); return c && c.alive && c.gov === 'communist' && c.stab < 0.4; }, p: function () { return 0.1; },
    text: 'Afganistan\'daki sosyalist hükümet kırsal isyanlarla sarsılıyor ve Sovyet birlikleri istiyor. Genelkurmay uzun ve pahalı bir gerilla savaşı konusunda uyarıyor.',
    opts: [
      { t: 'Sınırlı birlik gönder', eff: function (s) { var c = C(s, 'AFG'); var id = 'REB_AFG'; s.countries[id] = { id: id, name: 'Afgan mücahit grupları', terr: [], region: 'asia', gov: 'authoritarian', eco: -0.6, gdp: 0.5, pop: 2, mil: 6, stab: 0.6, suStatus: 'none', leader: 'Mücahit komutanları', g: 0, left: 0.05, debt: 0, bases: [], flags: {}, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 }; s.rel[id] = { SU: { trust: -80, econ: 0, mil: 0, threat: 50 }, USA: { trust: 30, econ: 0, mil: 0, threat: 0 } }; var w = CW.Military.startWar(s, id, 'AFG', { type: 'civil', terr: ['AFG'], ctrl0: 0.35, name: 'Afganistan Savaşı', insurgent: id }); w.suSide = -1; w.suLevel = 5; w.suCap = 5; CW.tens(s, 8); CW.remember(s, 'PAK', 'SU', 'threat', -15, 'Afganistan müdahalesi'); } },
      { t: 'Silah ve danışman gönder', eff: function (s) { C(s, 'AFG').milAid += 3; C(s, 'AFG').stab += 0.05; } },
      { t: 'Reddet ve uzlaşma öner', eff: function (s) { if (CW.chance(s, 0.5)) CW.World.govChange(s, C(s, 'AFG'), 'right'); } }
    ] });

  // ---------------- Ekonomi ve toplum ----------------
  def({ id: 'drought', cat: 'economy', title: 'Kuraklık', repeat: true,
    cond: function (s) { var m = CW.monthOf(s.t); return m >= 5 && m <= 7; }, p: function () { return 0.03; },
    text: function (s, x) { return CW.ek((s.reps[x.rep] ? s.reps[x.rep].name : 'Tarım bölgeleri'), 'de') + ' şiddetli kuraklık hasadı vurdu. Ulusal gıda arzı ve tahıl ithalatı etkilenecek.'; },
    pre: function (s) { return { rep: CW.pick(s, ['UKR', 'KAZ', 'R_VOL', 'R_SOU', 'UKR']) }; },
    eff: function (s, x) { var r = s.reps[x.rep]; if (r) { r.harvest *= 0.72; r.shock = (r.shock || 0) - 5; } CW.hist(s, CW.ek((r ? r.name : ''), 'de') + ' kuraklık.', 2, 'economy'); } });
  def({ id: 'grain_crisis', defIdx: 1, cat: 'economy', critical: true, title: 'Tahıl krizi', repeat: true, cd: 24,
    cond: function (s) { return s.econ.foodBal < 0.93 && s.econ.reserves < 500; }, p: function () { return 0.5; },
    text: 'Gıda arzı ihtiyacın belirgin biçimde altında ve döviz rezervleri ithalat için yetersiz. Şehirlerde ekmek kuyrukları uzuyor.',
    opts: [
      { t: 'Altın rezervlerinden 150 ton sat, tahıl al', ok: function (s) { return s.econ.gold >= 150 ? null : 'Yetersiz altın'; }, eff: function (s) { s.econ.gold -= 150; s.econ.reserves += 170; CW.Economy.buyGrain(s, 170); } },
      { t: 'Karne ve fiyat artışıyla tüketimi kıs', eff: function (s) { s.econ.P *= 1.05; repShock(s, -8); s.econ.foodBal += 0.03; } },
      { t: 'Batılı tahıl satıcılarından kredi iste', eff: function (s) { CW.Diplomacy.makeRequest(s, C(s, 'CAN'), 'grain'); } },
      { t: 'Hayvan sürülerini kes (kısa vadeli rahatlama)', eff: function (s) { s.econ.sec.agri.K *= 0.95; s.econ.foodBal += 0.05; } }
    ] });
  def({ id: 'price_riots', defIdx: 1, cat: 'politics', critical: true, title: 'Fiyat protestoları', repeat: true, cd: 36,
    cond: function (s) { return (s.econ.shortage > 0.35 || s.econ.inflY > 0.1) && s.unrest > 12; }, p: function () { return 0.15; },
    text: 'Bir sanayi kentinde fiyat artışları ve kıtlıklar nedeniyle başlayan işçi grevi meydanlara taştı. Yerel parti binası kuşatıldı.',
    opts: [
      { t: 'Güvenlik güçleriyle bastır', eff: function (s) { s.control += 4; repShock(s, -4); s.counters.repression++; shock(s, { sec: 3, reform: -6 }); s.culture.cred -= 0.03; CW.hist(s, 'Fiyat protestoları zorla bastırıldı.', 2, 'politics'); } },
      { t: 'Ücretleri artır, fiyatları dondur', eff: function (s) { s.econ.M *= 1.03; s.econ.policy.foodSub = Math.min(2, s.econ.policy.foodSub + 1); repShock(s, 4); } },
      { t: 'Yerel yöneticileri görevden al, soruşturma başlat', eff: function (s) { repShock(s, 2); shock(s, { appar: -5, reform: 2 }); } }
    ] });
  def({ id: 'reform_proposal', cat: 'economy', critical: false, once: true, title: 'Ekonomistlerden reform önerisi',
    cond: function (s) { return s.econ.growth < 0.03 && s.laws.planning === 0 && yr(s) >= 1960; }, p: function () { return 0.04; },
    text: 'Önde gelen ekonomistler, işletmelerin performansının brüt üretimle değil kârlılık ve satışlarla ölçülmesini öneren bir makale yayımladı. Teknokratlar bunu sahiplendi; parti aygıtı temkinli.',
    opts: [
      { t: 'Ekonomik yönetim reformunu gündeme al', eff: function (s) { var r = CW.Politics.enactPackage(s, 'kosygin'); if (!r.ok) { CW.note(s, 'politics', 'Reform paketi geçmedi', r.msg, 'politics'); } } },
      { t: 'Pilot uygulama başlat', eff: function (s) { shock(s, { techno: 5 }); s.econ.shock -= 0.005; } },
      { t: 'Reddet', eff: function (s) { shock(s, { techno: -6, appar: 3 }); } }
    ] });
  def({ id: 'nuclear_accident', defIdx: 0, cat: 'science', critical: true, once: true, title: 'Nükleer santralde kaza',
    cond: function (s) { return s.sci.done.indexOf('npp') >= 0 && yr(s) >= 1965; }, p: function () { return 0.0025; },
    text: 'Ukrayna\'daki bir nükleer santralde reaktör patladı; radyoaktif bulut kuzeybatıya ilerliyor. İskandinav istasyonları anormal radyasyon ölçüyor.',
    opts: [
      { t: 'Kamuoyuna ve dünyaya açıkça bildir', eff: function (s) { s.culture.cred += 0.08; s.culture.soft -= 2; repShock(s, -3); s.reps.UKR.shock = (s.reps.UKR.shock || 0) - 6; s.econ.sec.energy.K *= 0.97; shock(s, { reform: 4, hard: -3 }); } },
      { t: 'Gizle ve yalnızca bölgeyi tahliye et', eff: function (s) { s.econ.sec.energy.K *= 0.97; if (s.laws.press >= 2 || CW.chance(s, 0.7)) { s.culture.cred -= 0.15; s.culture.soft -= 6; repShock(s, -8); s.reps.UKR.nat += 10; CW.hist(s, 'Nükleer kazanın gizlenmeye çalışılması ortaya çıktı.', 3, 'politics'); } } }
    ] });
  def({ id: 'earthquake', cat: 'economy', title: 'Deprem', repeat: true, cd: 120,
    cond: function () { return true; }, p: function () { return 0.004; },
    pre: function (s) { return { rep: CW.pick(s, ['UZB', 'ARM', 'TJK', 'GEO', 'AZE', 'KGZ']) }; },
    text: function (s, x) { return s.reps[x.rep] ? CW.ek(s.reps[x.rep].name, 'de') + ' büyük deprem; şehir merkezleri ağır hasar gördü.' : 'Büyük deprem.'; },
    opts: [
      { t: 'Tüm cumhuriyetlerden seferberlikle yeniden inşa', eff: function (s, x) { var r = s.reps[x.rep]; if (r) { r.trust += 10; r.shock = (r.shock || 0) + 4; } s.econ.sec.housing.K *= 0.995; s.econ.M += 1; } },
      { t: 'Standart yardım', eff: function (s, x) { var r = s.reps[x.rep]; if (r) r.shock = (r.shock || 0) - 4; } }
    ] });
  def({ id: 'dissidents', cat: 'politics', critical: false, repeat: true, cd: 48, title: 'Muhalif aydınların açık mektubu',
    cond: function (s) { return (s.dissent || 0) > 26 && yr(s) >= 1960; }, p: function (s) { return 0.01 + (s.dissent || 0) / 3000 + s.laws.press * 0.004; },
    text: 'Önde gelen bilim insanları ve yazarlar insan hakları, sansür ve barış konusunda açık bir mektup yayımladı; metin yabancı radyolardan yayılıyor.',
    opts: [
      { t: 'Hoşgör ve tartışmaya izin ver', eff: function (s) { shock(s, { reform: 5, sec: -4, hard: -3 }); s.culture.soft += 2; s.econ.expect += 0.01; } },
      { t: 'İç sürgüne gönder', eff: function (s) { shock(s, { sec: 4, reform: -6 }); s.culture.soft -= 3; s.counters.repression++; CW.remember(s, 'USA', 'SU', 'threat', -2, 'Muhaliflere baskı'); } },
      { t: 'Kapalı kapılar ardında diyalog', eff: function (s) { shock(s, { reform: 3, sec: -2 }); } }
    ] });
  def({ id: 'satellite_trouble', cat: 'diplomacy', critical: false, repeat: true, cd: 18, title: 'Müttefik ekonomide sıkıntı',
    pre: function (s) { var l = Object.values(s.countries).filter(function (c) { return c.alive && c.suStatus === 'satellite' && c.stab < 0.45; }); return l.length ? { c: CW.pick(s, l).id } : null; },
    cond: function (s) { return Object.values(s.countries).some(function (c) { return c.alive && c.suStatus === 'satellite' && c.stab < 0.45; }); }, p: function () { return 0.06; },
    text: function (s, x) { return C(s, x.c).name + ' yönetimi döviz sıkıntısı ve tüketim malı kıtlığıyla boğuşuyor; Moskova\'dan ucuz enerji ve kredi istiyor.'; },
    opts: [
      { t: 'Ucuz enerji ve kredi sağla', eff: function (s, x) { var c = C(s, x.c); c.stab += 0.12; c.aidSU += 3; s.econ.reserves -= 60; CW.remember(s, x.c, 'SU', 'aid', 8, 'Moskova\'dan acil destek'); } },
      { t: 'Kemer sıkma ve plan disiplini talep et', eff: function (s, x) { var c = C(s, x.c); c.stab = Math.max(0, c.stab - 0.05); CW.remember(s, x.c, 'SU', 'snub', -6, 'Moskova kemer sıkma dayattı'); } },
      { t: 'Batılı kredilere izin ver', eff: function (s, x) { var c = C(s, x.c); c.stab += 0.06; s.rel[x.c].USA.trust += 5; c.debt += 300; } }
    ] });
  // V0.12: savaşta karşı taraftan ateşkes teklifi (Military.offer). Süre dolarsa teklif reddedilmiş sayılır; savaş oyuncunun kararı olmadan bitmez
  var offerWar = function (s, x) { return s.wars.filter(function (w) { return w.id === x.w && w.active && CW.Military.suIn(w); })[0] || null; };
  def({ id: 'peace_offer', cat: 'military', critical: false, repeat: true, defIdx: 2, title: 'Ateşkes teklifi', cond: function () { return false; },
    titleFn: function (s, x) { var w = offerWar(s, x); return w ? w.name + ': ateşkes teklifi' : 'Ateşkes teklifi'; },
    text: function (s, x) {
      var w = offerWar(s, x), M = CW.Military; if (!w) return 'Savaş bitti; karar gerekmiyor.';
      var me = M.suIn(w), biz = M.sideName(s, w, me), foe = M.sideName(s, w, -me), pos = M.position(w), r = w.ratio === undefined ? 0.5 : w.ratio, ma = w.moraleA, mb = w.moraleB, ca = w.cas.a, cb = w.cas.b; if (me < 0) { pos = 1 - pos; r = 1 - r; ma = w.moraleB; mb = w.moraleA; ca = w.cas.b; cb = w.cas.a; }
      return foe + ' ateşkes istiyor. Sebep: ' + ((x.why || []).join('; ') || 'savaş uzadı') + '. Savaşın ' + w.months + '. ayı. Moral: ' + biz + ' ' + CW.fmt(ma * 100) + ', ' + foe + ' ' + CW.fmt(mb * 100) + '. Çatışma bölgesinin %' + CW.fmt(pos * 100) + ' kadarı bizim tarafta. Ordu oranı: ' + (r >= 0.5 ? 'bizim lehimize ' + CW.fmt(r / Math.max(0.01, 1 - r), 1) : foe + ' lehine ' + CW.fmt((1 - r) / Math.max(0.01, r), 1)) + ' kat. Bugüne kadarki kayıp: Sovyet ' + CW.fmt(w.cas.su, 1) + ' bin, ' + (biz === 'SSCB' ? '' : biz + ' tarafı ' + CW.fmt(ca, 1) + ' bin, ') + foe + ' tarafı ' + CW.fmt(cb, 1) + ' bin.';
    },
    opts: function (s, x) {
      var M = CW.Military, w = offerWar(s, x); if (!w) return [{ t: 'Dosyayı kapat', now: 'Bir şey değişmez.', eff: function () { } }]; var foe = M.sideName(s, w, -M.suIn(w)), p = M.termOdds(s, w), son = M.peaceTxt(s, w), yil = CW.TUNE.baris.ay / 12;
      return [
        { t: 'Kabul et: savaş bugünkü hatlarda biter', now: son, later: 'Askerler döner, savaş gideri biter. ' + foe + ' istediği blokta kalır.', eff: function (s2) { var w2 = offerWar(s2, x); if (w2) M.makePeace(s2, w2, false); } },
        { t: 'Şart koş: ' + foe + ' tarafsız kalsın ve ABD ile askerî bağını kessin (kabul ihtimali %' + CW.fmt(p * 100) + ')', ok: function (s2) { var w2 = offerWar(s2, x); return w2 ? M.termWhy(s2, w2) : null; }, now: 'Kabul ederse savaş biter: ' + foe + ' ' + yil + ' yıl tarafsız kalır, Batı paktından çıkar, Amerikan üsleri kapanır. ' + son, later: 'Reddederse savaş sürer ve bu teklif düşer.',
          eff: function (s2) { var w2 = offerWar(s2, x); if (!w2) return; if (CW.chance(s2, M.termOdds(s2, w2))) { CW.hist(s2, foe + ' tarafsızlık şartını kabul etti.', 3, 'military'); M.makePeace(s2, w2, true); CW.note(s2, 'military', foe + ' şartı kabul etti', w2.name + ' bitti; ' + foe + ' ' + yil + ' yıl tarafsız kalacak ve ABD ile askerî bağını kesti.', 'war:' + w2.id, true); } else CW.note(s2, 'military', foe + ' şartı reddetti', w2.name + ' sürüyor. Cephe ya da moral belirgin değişince yeni teklif gelebilir.', 'war:' + w2.id); } },
        { t: 'Reddet: savaş sürer', now: 'Bir şey değişmez.', later: 'Cephe ya da moral belirgin değişmeden yeni teklif gelmez.', eff: function () { } }];
    } });
  def({ id: 'republic_demand', cat: 'politics', critical: false, title: 'Cumhuriyetten talep',
    text: function (s, x) { var r = s.reps[x.rep]; if (!r) return ''; var w = r.sat < 38 ? 'halk memnuniyeti çok düşük' : r.nat > 55 ? 'yerel kimlik talepleri güçleniyor' : 'bölge diğerlerinden yoksul kalıyor'; return r.name + ' parti yönetimi Moskova\'ya başvurdu: ' + w + '. Daha fazla yatırım, yetki ve kültürel haklar isteniyor.'; },
    opts: [
      { t: 'Bölgesel yatırım programı başlat', eff: function (s, x) { var r = s.reps[x.rep]; if (r) { r.invest = Math.min(3, r.invest + 1); r.trust += 5; } CW.Economy.computeBudget(s); } },
      { t: 'Özerkliği genişlet', eff: function (s, x) { CW.Politics.repAutonomy(s, x.rep); } },
      { t: 'Dil ve kültür hakları', eff: function (s, x) { CW.Politics.repCulture(s, x.rep); } },
      { t: 'Talebi reddet', eff: function (s, x) { var r = s.reps[x.rep]; if (r) { r.trust -= 6; r.nat += 3; } } }
    ] });
  def({ id: 'secession', defIdx: 0, cat: 'politics', critical: true, title: 'Ayrılık talebi',
    text: function (s, x) { var r = s.reps[x.rep]; if (!r) return ''; var yes = CW.clamp(0.3 + r.nat / 140 - r.trust / 200 - r.wealth * 0.2, 0.05, 0.95); return r.name + ' Yüksek Sovyeti egemenlik bildirgesi kabul etti ve bağımsızlık referandumu istiyor. Güven: ' + CW.fmt(r.trust) + ', ulusal hareket: ' + CW.fmt(r.nat) + '. KGB tahmini: bağımsızlığa %' + CW.fmt(yes * 100) + ' evet (ayrılık ihtimali %' + CW.fmt(CW.Diplomacy.refPass(yes) * 100) + ').'; },
    opts: [
      { t: 'Referanduma izin ver', eff: function (s, x) { var r = s.reps[x.rep]; if (!r) return; var yes = CW.clamp(0.3 + r.nat / 140 - r.trust / 200 - r.wealth * 0.2, 0.05, 0.95), vote = CW.Diplomacy.refVote(s, yes); if (vote > 0.5) Ev.secede(s, x.rep, 'referandum (%' + CW.fmt(vote * 100) + ' evet)'); else { r.nat -= 15; r.trust += 10; CW.hist(s, r.name + ' referandumda Birlik\'te kalmayı seçti (%' + CW.fmt(vote * 100) + ' evet).', 3, 'politics'); } s.culture.soft += 2; } },
      { t: 'Yeni birlik antlaşması müzakere et', ok: function (s) { return CW.Politics.lawSupport(s, 'federal', Math.min(3, s.laws.federal + 1)).total < 0.35 ? 'Merkez Komitesi federal yeniden yapılanmaya karşı (destek %35 altında)' : null; }, eff: function (s, x) { var r = s.reps[x.rep]; shock(s, { hard: -4, appar: -3, nat: 5 }); r.nat -= 18; r.trust += 12; r.autonomy = 2; if (s.laws.federal < 3 && !s.pendingLaws.some(function (p) { return p.law === 'federal'; })) s.pendingLaws.push({ law: 'federal', to: s.laws.federal + 1, left: 6, total: 6 }); } },
      { t: 'Olağanüstü hâl ilan et', ok: function (s) { return s.laws.security <= 2 ? null : 'Meclis denetimi buna izin vermiyor'; }, eff: function (s, x) { var r = s.reps[x.rep]; r.protest = 0.1; r.repressed = 40; r.nat += 8; s.counters.repression++; s.counters.casHist.push(0.2); s.culture.soft -= 5; CW.Politics.factionShock(s, { sec: 5, reform: -8 }); Object.keys(s.rel).forEach(function (o) { if (s.countries[o].alive && s.countries[o].region === 'europe') CW.remember(s, o, 'SU', 'threat', -4, CW.ek(r.name, 'de') + ' olağanüstü hâl'); }); CW.hist(s, CW.ek(r.name, 'de') + ' olağanüstü hâl ilan edildi.', 3, 'politics'); } }
    ] });
  def({ id: 'presidium_revolt', defIdx: 1, cat: 'politics', critical: true, title: 'Prezidyum\'da isyan',
    pre: function (s) { var c = s.presidium.map(function (i) { return s.chars[i]; }).filter(function (c) { return c && c.alive && !c.arrested && c.id !== s.leaderId; }).sort(function (a, b) { return (b.amb * 10 - b.loyal / 10 + s.factions[b.faction].str * 30) - (a.amb * 10 - a.loyal / 10 + s.factions[a.faction].str * 30); })[0]; s.flags.revoltCooldown = s.t; return c ? { c: c.id } : null; },
    text: function (s, x) { var c = s.chars[x.c]; return 'Prezidyum çoğunluğu, ' + c.name + ' önderliğinde liderliğinizin sona ermesini talep ediyor. Gerekçe: parti desteğinin çöküşü (' + CW.fmt(s.partySupport) + '/100) ve "keyfî yönetim". Merkez Komitesi olağanüstü toplantıya çağrılabilir.'; },
    opts: [
      { t: 'Merkez Komitesi plenumunda mücadele et', eff: function (s, x) { var p = CW.sig((s.partySupport - 38) / 8 + (s.power - 45) / 15 + (s.factions.mil.app - 50) / 40); if (CW.rng(s) < p) { var c = s.chars[x.c]; s.presidium = s.presidium.filter(function (i) { return i !== x.c; }); if (c.office) { var k = c.office; c.office = null; CW.Politics.vacateOffice(s, k); } c.grudge = -50; s.power += 10; s.factions[c.faction].str *= 0.85; CW.Politics.normFac(s); CW.hist(s, 'Plenumda muhalefet yenildi; ' + c.name + ' tasfiye edildi.', 3, 'politics'); } else Ev.oust(s, x.c, 'Merkez Komitesi plenumunda görevden alındı'); } },
      { t: 'Uzlaş: kilit bakanlık ve politika tavizleri ver', eff: function (s, x) { var c = s.chars[x.c]; s.power -= 12; var m = {}; m[c.faction] = 20; shock(s, m); s.factions[c.faction].str += 0.03; CW.Politics.normFac(s); } },
      { t: 'Onurla emekliye ayrıl', eff: function (s, x) { Ev.oust(s, x.c, 'emekliye ayrıldı'); } }
    ] });
  def({ id: 'military_plot', defIdx: 1, cat: 'politics', critical: true, title: 'Ordu içinde hoşnutsuzluk',
    text: 'Askerî istihbarat, bazı mareşallerin savunma bütçesindeki kesintiler ve "ülkenin zayıflatılması" gerekçesiyle siyasi yönetime karşı temaslar kurduğunu bildiriyor.',
    opts: [
      { t: 'Savunma bakanını değiştir', ok: function (s) { return CW.Politics.appointWhy(s, 'defense'); }, eff: function (s) { var best = CW.Politics.available(s).filter(function (c) { return !c.office && c.faction !== 'mil' && c.sk.mil >= 4; }).sort(function (a, b) { return b.loyal - a.loyal; })[0]; if (best) { CW.Politics.appoint(s, 'defense', best.id); } shock(s, { mil: -5 }); } },
      { t: 'Savunma bütçesini artır', eff: function (s) { s.econ.policy.defense = Math.min(0.3, s.econ.policy.defense + 0.015); shock(s, { mil: 12 }); } },
      { t: 'Görmezden gel', eff: function (s) { if (CW.chance(s, 0.35)) { var c = CW.Politics.successionCandidates(s)[0]; if (c) Ev.oust(s, c.c.id, 'askerî destekli bir saray darbesiyle devrildi'); } } }
    ] });
  def({ id: 'succession', cat: 'politics', critical: true, title: 'Liderlik boşluğu: halef seçimi',
    text: function (s, x) { return (x.why === 'death' ? 'Lider öldü. ' : 'Lider görevden ayrıldı. ') + 'Prezidyum halefi belirlemek için toplandı. Hiziplerin desteği belirleyici olacak; parti desteği ' + CW.fmt(s.partySupport) + '/100.'; },
    opts: function (s) {
      var c = CW.Politics.successionCandidates(s);
      var o = c.map(function (x) { return { t: x.c.name + ' (' + CW.DATA.factions[x.c.faction].name + ', ' + CW.age(s, x.c) + ' yaş)', eff: function (s2) { if (s2.partySupport < 35 && x !== c[0] && CW.chance(s2, 0.4)) { CW.Politics.setLeader(s2, c[0].c.id, 'iktidar mücadelesi'); s2.unrest += 4; CW.note(s2, 'politics', 'Adayınız kaybetti', c[0].c.name + ' Merkez Komitesi\'nde çoğunluğu sağladı.', 'politics', true); } else CW.Politics.setLeader(s2, x.c.id); } }; });
      var LN = CW.DATA.laws.leadership, lv = s.laws.leadership; // V0.10.3.1: seçenek yasayı da değiştirir; oyuncu bunu seçmeden önce görür
      o.push({ t: 'Kolektif liderlik: en güçlü aday' + (c[0] ? ' (' + c[0].c.name + ')' : '') + ', yetkileri sınırlı', now: lv === 0 ? '"' + LN.name + '" yasası zaten "' + LN.levels[0] + '"; değişmez. Yeni lider 10 puan daha az liderlik gücüyle başlar.' : '"' + LN.name + '" yasası değişir: ' + LN.levels[lv] + ' → ' + LN.levels[0] + '. Yeni lider 10 puan daha az liderlik gücüyle başlar.', later: lv === 0 ? 'Kararları kurul paylaşmayı sürdürür.' : 'Moskova\'nın çizgisi kolektif yönetime yaklaşır. Yasayı geri almak için Merkez Komitesi desteği gerekir.', eff: function (s2) { if (c[0]) { CW.Politics.setLeader(s2, c[0].c.id); if (s2.laws.leadership !== 0) { s2.laws.leadership = 0; s2.flags.lastLaw = s2.t; } s2.power = Math.max(20, s2.power - 10); } } });
      return o;
    } });
  def({ id: 'leader_retire', cat: 'politics', critical: true, title: 'Liderin sağlığı',
    text: function (s) { var L = CW.leader(s); return L.name + ' (' + CW.age(s, L) + ' yaşında) ağır sağlık sorunları yaşıyor. Doktorlar yükün azaltılmasını öneriyor; Prezidyum\'da halef konuşuluyor. Doktorların tahmini: bir yıl içinde ölüm ihtimali yaklaşık %' + CW.fmt(CW.Politics.deathOdds(s, L) * 100) + '.' + (L.strain ? ' Lider bu uyarıyı ' + L.strain + ' kez geri çevirdi; her seferinde daha çok yıprandı.' : ''); },
    opts: [
      { t: 'Görevi bırak ve halefi Prezidyum belirlesin', eff: function (s) { CW.Politics.endTerm(s, 'sağlık nedeniyle emekliye ayrıldı'); CW.leader(s).retired = true; CW.Politics.vacate(s, CW.leader(s)); Ev.fire(s, 'succession', { why: 'retire' }); } },
      { t: 'Göreve devam et', now: 'Liderlik gücü −5.', later: 'Ağır iş yükü yıpratır: ölüm ihtimali artar. Lider görevde ölürse halefi Prezidyum seçer.', eff: function (s) { s.power -= 5; var L = CW.leader(s); L.strain = (L.strain || 0) + 1; } }
    ] });
  def({ id: 'debt_arrears', defIdx: 0, cat: 'economy', critical: true, title: 'Dış borç ödemeleri durma noktasında',
    text: 'Döviz rezervleri tükendi; dış borç taksitleri ödenemiyor. Alacaklılar yapılandırma görüşmesi istiyor.',
    opts: [
      { t: 'Bütün dış borçları yapılandır (vade +60 ay, faiz +1)', eff: function (s) { s.econ.debt.forEach(function (d) { if (d.kind === 'ext' && !d.restructured) CW.Economy.restructure(s, d.id); }); s.econ.arrears = 0; } },
      { t: 'Acil altın satışı (200 ton)', ok: function (s) { return s.econ.gold >= 200 ? null : 'Yetersiz altın'; }, eff: function (s) { s.econ.gold -= 200; s.econ.reserves += 230; s.econ.arrears = 0; } },
      { t: 'Ödemeleri durdur (temerrüt)', eff: function (s) { s.econ.arrears = 3; CW.Economy.arrearsCrisis(s); s.econ.debt = s.econ.debt.filter(function (d) { return d.kind !== 'ext'; }); } }
    ] });

  // ---------------- Kriz, bilim, kültür ----------------
  def({ id: 'crisis_turn', defIdx: 0, cat: 'military', critical: true, repeat: true, title: 'Nükleer kriz: karar anı',
    text: function (s) { var k = s.crisis; if (!k) return 'Kriz sona erdi.'; return (k.neden ? 'Yeni gelişme: ' + k.neden + '. ' + (CW.Military.stanceName(k) ? 'Süren tutum: ' + CW.Military.stanceName(k) + '. ' : '') : '') + k.name + ' — seviye ' + k.level + '/5: ' + CW.Military.CRISIS_LVL[k.level] + '. ' + (k.log.length ? 'Son gelişme: ' + k.log[k.log.length - 1] + '. ' : '') + 'KGB tahmini: Washington\'ın kararlılığı %' + CW.fmt((k.est !== undefined ? k.est : 0.5) * 100) + ' (±' + CW.fmt((k.err || 0.2) * 100) + ').' + ((s.prot || 0) > 0.05 ? ' Savunmamız zayıf olduğu için Washington daha zor geri adım atıyor; pazarlık şansımız ' + CW.fmt(CW.TUNE.prot.crisis * s.prot * 100) + ' puan daha az ve krizi taviz almadan kapatmak istemeyebilir.' : '') + (CW.Military.accidentRisk(k) ? ' Bu alarm düzeyinde her ay kaza riski %' + CW.fmt(CW.Military.accidentRisk(k) * 100) + (k.level >= 5 ? ' — kaza nükleer savaşa dönüşebilir.' : '.') : '') + ' ' + CW.Military.crisisAdvice(s).map(function (a) { return a.inst + ' (' + a.who + '): ' + a.txt; }).join(' '); },
    opts: function (s) {
      var k = s.crisis; if (!k) return [{ t: 'Tamam', eff: function () { } }];
      var war = function (kind) { var F = CW.Military.fate(s, k, kind); return F ? ' — ' + F.txt : ''; }; // V0.12: savaşa ne olacağı seçenekte yazar
      var o = [
        { t: 'Gerilimi düşür ve geri adım at (kesin çözüm; prestij ve ordu desteği kaybı)' + (CW.Military.crisisConcession(s, k) ? ' — ' + CW.Military.crisisConcession(s, k) : '') + war('su_backdown'), eff: function (s2) { CW.Military.crisisAct(s2, 'deescalate'); } }];
      var Mi = CW.Military, pc = function (op) { return ' (KGB tahminiyle ~%' + CW.fmt(Mi.crisisOdds(s, op).p * 100) + ')'; };
      if (k.usOffer) o.push({ t: 'ABD\'nin teklifini kabul et: ' + k.usOffer.text + (!k.usOffer.hard && k.usOffer.deal !== 'face' && Mi.crisisConcession(s, k) ? ' — ' + Mi.crisisConcession(s, k) : '') + war(k.usOffer.deal), eff: function (s2) { Mi.crisisAct(s2, 'accept_us'); } });
      if (!k.back) o.push({ t: 'Gizli kanal aç (ABD\'nin gerçek kararlılığını öğren, anlaşma şansı artar)', eff: function (s2) { Mi.crisisAct(s2, 'backchannel'); } });
      Object.keys(Mi.DEALS).forEach(function (pk) { if (k.tried && k.tried[pk]) return; o.push({ t: 'Öneri: ' + Mi.DEALS[pk].name + pc('deal_' + pk) + (Mi.crisisConcession(s, k) ? ' — ' + (pk === 'face' ? (k.cause.indexOf('union') === 0 ? 'Katılım korunur.' : k.cause.indexOf('backyard') === 0 ? 'İttifak korunur, ABD ülkeye ambargo koyar.' : 'Mevcut üs hakları korunur.') : Mi.crisisConcession(s, k)) : '') + war(pk), ok: function (s2) { return s2.crisis ? Mi.dealWhy(s2, s2.crisis, pk) : null; }, eff: function (s2) { Mi.crisisAct(s2, 'deal_' + pk); } }); });
      if (!k.un) o.push({ t: 'Krizi BM\'ye taşı' + pc('un'), eff: function (s2) { Mi.crisisAct(s2, 'un'); } });
      o.push({ t: 'Tutumu koru' + (Mi.accidentRisk(k) ? ' (kaza riski ayda %' + CW.fmt(Mi.accidentRisk(k) * 100) + ')' : ''), now: 'Yeni bir gelişme olana kadar her ay kendiliğinden sürer.', eff: function (s2) { Mi.crisisAct(s2, 'hold'); } });
      if (s.flags.hotline) o.push({ t: 'Doğrudan hattı kullan' + (Mi.hotOdds(s) < 1 ? ' (~%' + CW.fmt(Mi.hotOdds(s) * 100) + ')' : ''), now: 'Yeni bir gelişme olana kadar her ay kendiliğinden yinelenir; her görüşmede ihtimal azalır.', eff: function (s2) { CW.Military.crisisAct(s2, 'hotline'); } });
      o.push(k.level >= 5 ? { t: 'Nükleer saldırı emri ver', danger: true, eff: function (s2) { CW.Military.crisisAct(s2, 'strike'); } } : { t: 'Tırmandır: kuvvetleri alarma geçir — ABD geri adım atarsa zafer' + pc('escalate') + war('us_backdown'), danger: k.level >= 4, eff: function (s2) { CW.Military.crisisAct(s2, 'escalate'); } });
      return o;
    } });
  def({ id: 'hotline_offer', cat: 'diplomacy', critical: false, once: true, title: 'Doğrudan iletişim hattı önerisi',
    text: 'Son krizde mesajların saatlerce gecikmesi iki tarafı da korkuttu. Washington, Kremlin ile Beyaz Saray arasında doğrudan bir iletişim hattı kurulmasını öneriyor.',
    opts: [
      { t: 'Kabul et', eff: function (s) { s.flags.hotline = s.t; CW.tens(s, -(5)); CW.remember(s, 'USA', 'SU', 'treaty', 6, 'Doğrudan hat anlaşması'); CW.hist(s, 'Moskova–Washington doğrudan hattı kuruldu.', 2, 'diplomacy'); } },
      { t: 'Reddet', eff: function (s) { shock(s, { hard: 2 }); } }
    ] });
  def({ id: 'moon_first', cat: 'science', critical: false, once: true, title: 'Ay\'da Sovyet bayrağı',
    text: 'Sovyet kozmonotları Ay yüzeyine ilk adımı attı. Dünya basını haftalardır başka bir şey konuşmuyor; Washington\'da "teknolojik üstünlük" iddiası sarsıldı.',
    opts: [
      { t: 'Ay örneklerini tüm dünya bilim insanlarıyla paylaş', now: 'Sovyet kültürünün çekiciliği artar; ABD ve Avrupa ülkeleri bunu olumlu hatırlar.', eff: function (s) { s.culture.soft += 6; CW.remember(s, 'USA', 'SU', 'science', 6, 'Ay örneklerinin paylaşılması'); Object.values(s.countries).forEach(function (c) { if (c.alive && c.region === 'europe') CW.remember(s, c.id, 'SU', 'science', 4, 'Ay örnekleri'); }); } },
      { t: 'Sosyalizmin zaferi olarak propaganda seferberliği', now: 'İtibar artar, ABD yönetiminin desteği düşer.', later: 'ABD uzay araştırmasını hızlandırır; etkisi yeni bir uzay "ilk"i kadardır.', eff: function (s) { s.culture.buzz += 8; s.culture.prestige += 5; s.us.approval -= 0.03; s.us.spaceBoost += 1; } },
      { t: 'ABD\'ye ortak uzay görevi öner', now: 'Gerilim azalır, ABD bunu olumlu hatırlar; ABD yönetiminin desteği biraz artar.', eff: function (s) { CW.tens(s, -(6)); CW.remember(s, 'USA', 'SU', 'science', 10, 'Ortak uzay görevi önerisi'); s.us.approval += 0.02; } }
    ] });
  def({ id: 'olympics_pre', cat: 'culture', critical: false, repeat: true, title: 'Olimpiyat Oyunları yaklaşıyor',
    text: function (s, x) { var bad = s.rel.USA.SU.trust < -60 || s.crisis; return x.yr + ' Yaz Olimpiyatları yaklaşıyor. ' + (bad ? 'Batı\'da Sovyet sporcularının katılımının engellenmesi tartışılıyor; Uluslararası Olimpiyat Komitesi baskı altında.' : 'Sovyet sporcular hazırlıklarını tamamladı.'); },
    opts: function (s, x) {
      var bad = s.rel.USA.SU.trust < -60 || s.crisis;
      if (bad) return [
        { t: 'Diplomatik kampanya ve bağlantısız ülkelerin desteği', eff: function (s2) { s2.econ.reserves -= 5; if (CW.chance(s2, CW.clamp(0.45 + s2.culture.soft / 200 + (s2.culture.cred - 0.5) * 0.4, 0.2, 0.9))) CW.news(s2, 'Sovyet sporcular Olimpiyatlara katılacak', null, 1); else { s2.flags['olyBan' + x.yr] = 1; Ev.olyReact(s2, x.yr, 'ban'); } } },
        { t: 'Kendi "Dostluk Oyunları"mızı düzenle ve boykot et', eff: function (s2) { s2.flags['olyBoycott' + x.yr] = 'su'; s2.culture.buzz += 2; Ev.olyReact(s2, x.yr, 'su'); } },
        { t: 'Kararı kabul et', eff: function (s2) { s2.flags['olyBan' + x.yr] = 1; Ev.olyReact(s2, x.yr, 'ban'); } }];
      return [
        { t: 'Tam kadroyla katıl', eff: function () { } },
        { t: 'Siyasi protesto olarak boykot et', eff: function (s2) { s2.flags['olyBoycott' + x.yr] = 'su'; Ev.olyReact(s2, x.yr, 'su'); } }];
    } });
  def({ id: 'cia_op', cat: 'intel', critical: false, title: 'ABD gizli operasyonu tespit edildi',
    text: function (s, x) { return 'İstihbaratımız ' + CW.ek(C(s, x.c).name, 'de') + ' Washington destekli muhalefet faaliyetlerini belgeledi.'; },
    opts: [
      { t: 'Belgeleri dünya basınına sızdır', eff: function (s, x) { CW.remember(s, x.c, 'USA', 'intervention', -18, 'İfşa edilen ABD gizli operasyonu'); C(s, x.c).usBacked = 0; s.culture.soft += 2; s.us.approval -= 0.01; CW.tens(s, 1); } },
      { t: 'Hükümeti gizlice uyar', eff: function (s, x) { C(s, x.c).usBacked = 0; C(s, x.c).subv = 0; CW.remember(s, x.c, 'SU', 'aid', 10, 'Moskova bizi uyardı'); } },
      { t: 'Bilgiyi sakla', eff: function () { } }
    ] });
  def({ id: 'china_un', cat: 'diplomacy', critical: false, once: true, title: 'BM\'de Çin koltuğu',
    cond: function (s) { return yr(s) >= 1960 && alive(s, 'CHN') && CW.isMember(s, 'UN', 'TWN') && !CW.isMember(s, 'UN', 'CHN'); }, p: function () { return 0.03; },
    text: 'Bağlantısız ülkeler, BM\'deki Çin koltuğunun Pekin\'e devredilmesi için Genel Kurul\'da önerge hazırlıyor. Moskova\'nın kulisi belirleyici olabilir.',
    opts: [
      { t: 'Önergeye tam destek ve kulis', eff: function (s) { CW.remember(s, 'CHN', 'SU', 'treaty', 10, 'BM koltuğu için Sovyet desteği'); var nam = Object.values(s.countries).filter(function (c) { return c.alive && Math.abs(CW.orient(s, c.id)) < 0.3; }).length; if (CW.chance(s, CW.clamp(0.2 + nam / 60, 0, 0.9))) { var un = s.orgs.UN; un.members = un.members.filter(function (m) { return m !== 'TWN'; }); un.members.push('CHN'); CW.hist(s, 'BM\'de Çin koltuğu Pekin\'e geçti.', 3, 'diplomacy'); CW.remember(s, 'USA', 'SU', 'threat', -4, 'BM Çin koltuğu'); } } },
      { t: 'Destek verme', eff: function (s) { CW.remember(s, 'CHN', 'SU', 'abandon', -6, 'BM koltuğunda Moskova\'nın pasifliği'); } }
    ] });
  def({ id: 'us_unrest', cat: 'culture', critical: false, repeat: true, cd: 36, title: 'ABD\'de toplumsal çalkantı',
    cond: function (s) { return s.us.unrest > 0.2; }, p: function () { return 0.06; },
    text: 'ABD\'de ırk ayrımcılığına ve savaşa karşı kitlesel gösteriler sürüyor. Sovyet basını bunu kullanmak istiyor; dışişleri ise yumuşama sürecini tehlikeye atmamayı öneriyor.',
    opts: [
      { t: 'Afrika ve Asya\'ya yönelik propaganda kampanyası', eff: function (s) { Object.values(s.countries).forEach(function (c) { if (c.alive && (c.region === 'africa' || c.flags.newState)) CW.remember(s, c.id, 'USA', 'threat', -3, 'ABD\'deki ırk ayrımcılığı'); }); CW.remember(s, 'USA', 'SU', 'threat', -3, 'Sovyet propagandası'); } },
      { t: 'Sessiz kal', eff: function () { } }
    ] });
  def({ id: 'oil_shock', cat: 'economy', critical: false, once: true, title: 'Petrol ambargosu ve fiyat şoku',
    cond: function (s) { return yr(s) >= 1967 && s.orgs.OPEC && s.orgs.OPEC.active && (s.wars.some(function (w) { return w.active && (w.a.indexOf('ISR') >= 0 || w.b.indexOf('ISR') >= 0); }) || CW.chance(s, 0.02)); }, p: function () { return 0.15; },
    text: 'Arap petrol üreticileri İsrail\'i destekleyen ülkelere ambargo uyguluyor; petrol fiyatları birkaç ay içinde katlandı. Batı ekonomileri sarsılırken Sovyet ihracat gelirleri artabilir.',
    eff0: function (s) { s.flags.oilShock = s.t; s.world.shock = -0.015; CW.hist(s, 'Petrol fiyatları birkaç ay içinde üç katını aştı.', 3, 'economy'); },
    opts: [
      { t: 'Batı Avrupa\'ya petrol ihracatını artır', eff: function (s) { s.econ.inv.energy += 0.04; ['BRD', 'FRA', 'ITA'].forEach(function (x) { CW.remember(s, x, 'SU', 'aid', 6, 'Kriz sırasında Sovyet petrolü'); }); CW.remember(s, 'SAU', 'SU', 'snub', -4, 'Moskova ambargoyu deldi'); } },
      { t: 'Arap ambargosunu destekle', eff: function (s) { ['SAU', 'EGY', 'SYR', 'IRQ', 'LBY', 'DZA'].forEach(function (x) { if (s.rel[x]) CW.remember(s, x, 'SU', 'aid', 8, 'Ambargoya Sovyet desteği'); }); CW.remember(s, 'USA', 'SU', 'threat', -4, 'Ambargoya destek'); } },
      { t: 'Gelirleri sessizce topla', eff: function () { } }
    ] });

  // ---------------- Motor ----------------
  Ev.olyReact = function (s, y, kind) {
    if (y === 1980 && kind === 'ban') return; // Moskova ev sahibi: dışlanamaz
    var host = { 1980: 'SU' }[y];
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || c.id === 'USA') return;
      if (c.suStatus === 'satellite' && kind === 'su') return;
      if (kind === 'su' && Math.abs(CW.orient(s, c.id)) < 0.3) CW.remember(s, c.id, 'SU', 'boycott', -2, y + ' Olimpiyat boykotu');
      if (kind === 'ban' && Math.abs(CW.orient(s, c.id)) < 0.3) CW.remember(s, c.id, 'USA', 'boycott', -3, y + ' Olimpiyatlarında Sovyet yasağı');
    });
    CW.hist(s, y + ' Olimpiyatları: ' + (kind === 'su' ? 'SSCB boykot etti' : 'Sovyet sporcular katılamadı') + '.', 2, 'culture');
  };
  Ev.oust = function (s, successor, how) {
    CW.Politics.endTerm(s, how);
    var L = CW.leader(s); L.retired = true; CW.Politics.vacate(s, L);
    CW.Politics.setLeader(s, successor, how);
    CW.note(s, 'politics', 'Liderlik değişti', L.name + ' ' + how + '. Yeni lider: ' + s.chars[successor].name + '. Devleti yönetmeye devam ediyorsunuz.', 'politics', true);
  };
  var EM_ANNEX = function (r) { return r.how === 'annex' || (r.econ && r.econ.how === 'annex'); };
  Ev.secede = function (s, rid, how) {
    var r = s.reps[rid]; if (r.rus) CW.Merge.restore(s, r); r.status = 'left';
    var terrs = r.terrs || [r.terr];
    // V0.5.1: sonradan katılan ülke ayrılırsa eski devlet (bölgesi, adı, liderleri) yeniden kurulur; ekonomisi zaten ayrı hesapta olduğu için Birlik sermayesi düşülmez
    if (r.econ && s.countries[rid]) {
      var o = s.countries[rid]; o.alive = true; o.terr = []; o.gov = 'authoritarian'; o.eco = -0.2; o.gdp = Math.max(1, r.econ.gdp || o.gdp); o.pop = r.pop; o.mil = Math.max(2, r.pop / 8); o.stab = 0.45; o.suStatus = 'none'; o.leader = 'Ulusal kurtuluş hükümeti'; o.left = 0.15; o.bases = [];
      o.flags = o.flags || {}; o.flags.newState = s.t; o.flags.stSince = s.t; o.govSince = s.t; if (o.ldr) o.ldr.idx = 99; if (o.cp) { o.cp.str *= 0.5; o.cp.org *= 0.5; }
      s.rel[rid] = s.rel[rid] || {}; s.rel[rid].SU = { trust: -40 + r.trust / 3, econ: 10, mil: 0, threat: 60 }; s.rel[rid].USA = s.rel[rid].USA || { trust: 30, econ: 10, mil: 0, threat: 5 };
      terrs.forEach(function (t) { s.terr[t] = rid; o.terr.push(t); s.countries.SU.terr = s.countries.SU.terr.filter(function (x) { return x !== t; }); });
      CW.Land.follow(s, 'SU', rid, null, rid); if (s.orgs.UN && s.orgs.UN.members.indexOf(rid) < 0) s.orgs.UN.members.push(rid);
      s.flags.secessions = (s.flags.secessions || 0) + 1;
      CW.remember(s, rid, 'SU', 'occupation', EM_ANNEX(r) ? -40 : -15, 'Sovyet egemenliği dönemi');
      Object.values(s.reps).forEach(function (x) { if (x.status === 'member' && !/^R_/.test(x.id)) x.nat += 6; });
      CW.hist(s, r.name + ' Sovyetler Birliği\'nden ayrıldı (' + how + ').', 4, 'politics');
      CW.news(s, o.name + ' bağımsızlığını yeniden kazandı', { su: 'Birlik halklarının özgür iradesine saygı duyuldu.', west: 'Sovyet imparatorluğu çatırdıyor: ' + o.name + ' yeniden bağımsız.', nam: 'Bir halk daha egemenliğine kavuştu.' }, 4, 'politics');
      s.mapDirty = true; return;
    }
    var id = r.id.replace(/^R_/, 'RX_');
    var c = { id: id, name: r.name.replace(/ SSC$/, '').replace('RSFSR — ', ''), terr: [], region: /KAZ|UZB|TKM|KGZ|TJK|R_/.test(rid) ? 'asia' : (/GEO|ARM|AZE/.test(rid) ? 'mideast' : 'europe'), gov: 'democracy', eco: -0.1, gdp: CW.sum(['agri', 'energy', 'heavy', 'consumer'], function (k) { return r.w[k] * s.econ.sec[k].out; }) * 3.8, pop: r.pop, mil: r.pop / 10, stab: 0.5, suStatus: 'none', leader: 'Ulusal hükümet', g: 0.02, left: 0.2, debt: 0, bases: [], flags: { newState: s.t }, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 };
    s.countries[id] = c; s.rel[id] = { SU: { trust: -10 + r.trust / 3, econ: 40, mil: 0, threat: 30 }, USA: { trust: 20, econ: 10, mil: 0, threat: 5 } };
    terrs.forEach(function (t) { s.terr[t] = id; c.terr.push(t); s.countries.SU.terr = s.countries.SU.terr.filter(function (x) { return x !== t; }); });
    CW.Land.follow(s, 'SU', id, null, rid); var shareGDP = c.gdp / 3.8 / s.econ.gdp;
    CW.SECTORS.forEach(function (k) { s.econ.sec[k].K *= 1 - shareGDP * 0.9; });
    s.orgs.UN.members.push(id);
    s.flags.secessions = (s.flags.secessions || 0) + 1;
    Object.values(s.reps).forEach(function (o) { if (o.status === 'member' && !/^R_/.test(o.id)) o.nat += 6; });
    CW.hist(s, r.name + ' Sovyetler Birliği\'nden ayrıldı (' + how + ').', 4, 'politics');
    CW.news(s, r.name.replace(/ SSC$/, '') + ' bağımsızlığını ilan etti', { su: 'Birlik halklarının özgür iradesine saygı duyuldu.', west: 'Sovyet imparatorluğu çatırdıyor: ' + c.name + ' bağımsız.', nam: 'Yeni bağımsız devlet dünya sahnesinde.' }, 4, 'politics');
    s.mapDirty = true;
  };
  Ev.schedule = function (s, id, delay, ctx) { s.events.sched.push({ id: id, at: s.t + delay, ctx: ctx || {} }); };
  Ev.queue = function (s, id, ctx) {
    if (s.phase !== 'play') return;
    if (s.decisions.some(function (d) { return d.ev === id && JSON.stringify(d.ctx || {}) === JSON.stringify(ctx || {}); })) return;
    if (id === 'crisis_turn' && s.decisions.some(function (d) { return d.ev === 'crisis_turn'; })) return;
    Ev.fire(s, id, ctx);
  };
  // V0.12: dosyası oyuncuya gelmeyen ay da sayaçlarda dosya gibi yer tutar; yoksa aynı tohum başka sonuç verirdi. n -1 olursa sayım geri alınır (kimlik sayacı geri alınmaz)
  Ev.silent = function (s, id, n) {
    var W = s.flags.winY, y = CW.year(s.t); n = n || 1; s.events.fired[id] = (s.events.fired[id] || 0) + n; if (n > 0) { s.events['last_' + id] = s.t; CW.uid(s); CW.uid(s); }
    if (!W || W.y !== y) W = s.flags.winY = { y: y, n: 0 }; W.n = Math.max(0, W.n + n);
  };
  Ev.fire = function (s, id, ctx) {
    var d = Ev.DEFS[id]; if (!d) return;
    ctx = ctx || {};
    if (d.pre) { var x = d.pre(s); if (x === null) return; for (var k in x) ctx[k] = x[k]; }
    s.events.fired[id] = (s.events.fired[id] || 0) + 1; s.events['last_' + id] = s.t;
    if (d.eff0) d.eff0(s, ctx);
    var text = CW.neg(typeof d.text === 'function' ? d.text(s, ctx) : d.text);
    if (!d.opts) { if (d.eff) d.eff(s, ctx); CW.note(s, d.cat || 'world', d.title, text, d.cat || null, false); CW.reportLine(s, d.title + ': ' + text); return; }
    var opts = typeof d.opts === 'function' ? d.opts(s, ctx) : d.opts;
    Ev.addDecision(s, { kind: 'event', ev: id, ctx: ctx, title: d.titleFn ? d.titleFn(s, ctx) : d.title, text: text, critical: !!d.critical, deadline: s.t + (d.critical ? 1 : 3), cat: d.cat, optLabels: opts.map(function (o) { return { t: o.t, danger: !!o.danger }; }) });
  };
  Ev.addDecision = function (s, dec) {
    dec.id = CW.uid(s, 'd'); dec.t = s.t; dec.day = s.day || 1; s.decisions.push(dec);
    var W = s.flags.winY, y = CW.year(s.t); if (!W || W.y !== y) W = s.flags.winY = { y: y, n: 0 }; if (!(dec.ev && Ev.DEFS[dec.ev] && Ev.DEFS[dec.ev].calm)) W.n++; // V0.10.2: bu yıl oyuncunun önüne gelen dosya sayısı
    CW.note(s, dec.cat || 'world', (dec.critical ? 'KRİTİK KARAR: ' : 'Karar bekleyen dosya: ') + dec.title, dec.text, 'decision:' + dec.id, dec.critical);
    if (dec.critical) s.pauseReq = true;
    return dec;
  };
  // V0.10.2: yıl zaten kalabalıksa aciliyeti olmayan ülke talepleri ertesi yıla kalır
  Ev.busy = function (s) { var W = s.flags.winY; return !!W && W.y === CW.year(s.t) && W.n >= CW.TUNE.pace.quiet || !!CW.Era && CW.Era.holds(s); }; // V0.12.1: geç dönem konusu açıkken de bekler
  Ev.options = function (s, dec) {
    var gone = CW.Stale && CW.Stale.why(s, dec); if (gone) return [{ t: 'Dosyayı kapat', now: gone + '. Bedeli yok.', later: null, why: null }]; // V0.12.2
    if (dec.kind === 'event') { var d = Ev.DEFS[dec.ev]; var o = typeof d.opts === 'function' ? d.opts(s, dec.ctx) : d.opts; return o.map(function (x, i) { return { t: x.t, who: CW.Alliance ? CW.Alliance.optLine(s, dec, i) : '', danger: x.danger, now: x.now || null, later: x.later || null, why: x.ok ? x.ok(s, dec.ctx) : null }; }); }
    if (dec.kind === 'proposal') { var bad = CW.Diplomacy.validate(s, dec.prop); return [{ t: 'Kabul et ve imzala', why: bad }, { t: 'Reddet', now: bad ? 'Teklif artık imzalanamadığı için güven kaybı olmaz.' : null }, { t: 'Müzakere masasına taşı (düzenle)' }]; }
    if (dec.kind === 'war') { // V0.10: taraflar adla yazılır; sıra (0: savunan, 1: saldıran) değişmez
      var ww = s.wars.filter(function (x) { return x.id === dec.war; })[0], Mil = CW.Military; if (!ww) return [{ t: 'Dosyayı kapat' }];
      return [-1, 1].map(function (sd) { var me = Mil.sideName(s, ww, sd), foe = Mil.sideName(s, ww, -sd); return { t: CW.ek(me, 'e') + ' silah desteği ver', now: 'yılda ' + CW.fmt(Mil.COST[3], 1) + ' milyar ruble; gerilim artar. ' + me + ' bunu yardım, ' + foe + ' düşmanlık sayar.' }; }).concat([{ t: 'Tarafsız kal, ateşkes çağrısı yap' }]);
    }
    if (dec.kind === 'postwar') return [{ t: 'Kapsamlı yeniden inşa yardımı (3 yıl)' }, { t: 'Sınırlı yardım' }, { t: 'Yardım yapma' }];
    return [];
  };
  Ev.choose = function (s, decId, idx) {
    var dec = s.decisions.filter(function (d) { return d.id === decId; })[0]; if (!dec) return CW.fail('Karar bulunamadı');
    var gone = CW.Stale && CW.Stale.why(s, dec); if (gone) { CW.Stale.drop(s, dec); return CW.ok('Dosya kapandı: ' + gone + '.'); } // V0.12.2: konusu kalmadı
    idx = +idx;
    var res = CW.ok();
    if (dec.kind === 'event') {
      var d = Ev.DEFS[dec.ev], opts = typeof d.opts === 'function' ? d.opts(s, dec.ctx) : d.opts, o = opts[idx];
      if (!o) return CW.fail('Geçersiz seçenek');
      if (o.ok) { var why = o.ok(s, dec.ctx); if (why) return CW.fail(why); }
      s.decisions = s.decisions.filter(function (x) { return x !== dec; });
      o.eff(s, dec.ctx);
      CW.hist(s, dec.title + ' — karar: ' + o.t, d.critical ? 2 : 1, d.cat || 'politics');
      if (CW.Routine) CW.Routine.seen(s, dec, o.t); // V0.10
      res.msg = 'Karar uygulandı: ' + o.t + (o.done ? '. ' + o.done : '');
    } else if (dec.kind === 'proposal') {
      if (idx === 2) { s.decisions = s.decisions.filter(function (x) { return x !== dec; }); return CW.ok('Teklif müzakere masasına alındı.', { draft: dec.prop }); }
      return CW.Diplomacy.answer(s, decId, idx === 0);
    } else if (dec.kind === 'war') {
      var w = s.wars.filter(function (x) { return x.id === dec.war; })[0];
      if (!w || !w.active) { s.decisions = s.decisions.filter(function (x) { return x !== dec; }); return CW.ok('Savaş artık sürmüyor.'); }
      if (idx === 0) { res = CW.Military.setSupport(s, w.id, -1, 3); }
      else if (idx === 1) { res = CW.Military.setSupport(s, w.id, 1, 3); }
      else { s.culture.soft += 1; res = CW.ok('Tarafsız kalındı.'); }
      if (!res.ok) return res; // V0.8.1: uygulanamayan seçenek dosyayı tüketmez
      s.decisions = s.decisions.filter(function (x) { return x !== dec; });
    } else if (dec.kind === 'postwar') {
      s.decisions = s.decisions.filter(function (x) { return x !== dec; });
      (dec.friends || []).forEach(function (f) {
        if (!s.countries[f] || !s.countries[f].alive) return;
        if (idx === 0) CW.Diplomacy.sign(s, { parties: ['SU', f], clauses: [{ type: 'aid', from: 'SU', to: f, amt: 150 }], months: 36, name: 'Savaş sonrası yeniden inşa yardımı (' + CW.cname(s, f) + ')' });
        else if (idx === 1) CW.Diplomacy.sign(s, { parties: ['SU', f], clauses: [{ type: 'aid', from: 'SU', to: f, amt: 40 }], months: 24, name: 'Sınırlı yeniden inşa yardımı (' + CW.cname(s, f) + ')' });
        else CW.remember(s, f, 'SU', 'abandon', -8, 'Savaş sonrası yardım yapılmadı');
      });
    }
    s.notes.forEach(function (n) { if (n.link === 'decision:' + decId) n.read = true; });
    if (CW.Stale) CW.Stale.sweep(s); // bu karar başka bir dosyanın konusunu kaldırmış olabilir
    if (res.ok && !res.msg) res.msg = dec.kind === 'postwar' ? ['Savaş sonrası yeniden inşa yardımı verildi.', 'Sınırlı yeniden inşa yardımı verildi.', 'Savaş sonrası yardım yapılmadı.'][idx] || 'Karar uygulandı.' : 'Karar uygulandı.'; // V0.9 düzeltme: günlükte boş kayıt kalmasın
    return res;
  };
  // V0.2: koşullu ve zamanlanmış olaylar ay kapanışında hemen tetiklenmez; ayın belirli bir gününe planlanır.
  // Gün geldiğinde koşullar (pre) yeniden kontrol edilir. Böylece kritik olaylar ay içinde tarihli olarak yaşanır.
  Ev.plan = function (s, id, ctx, day) {
    var tm = s.events.timed = s.events.timed || [];
    var key = JSON.stringify(ctx || {});
    if (tm.some(function (x) { return x.id === id && JSON.stringify(x.ctx || {}) === key; })) return;
    var dmax = CW.Turn.DAYS[CW.monthOf(s.t)];
    day = day || (2 + Math.floor(CW.rng(s) * (dmax - 2)));
    tm.push({ t: s.t, day: Math.max(s.day + (s.day > 1 ? 1 : 0), Math.min(dmax, day)), id: id, ctx: ctx || {} });
  };
  Ev.month = function (s) {
    // Zamanlanmış olaylar: bu ayın bir gününe planlanır
    var due = s.events.sched.filter(function (x) { return x.at <= s.t; });
    s.events.sched = s.events.sched.filter(function (x) { return x.at > s.t; });
    due.forEach(function (x) { Ev.plan(s, x.id, x.ctx, x.day); });
    // Koşullu olaylar
    Object.keys(Ev.DEFS).forEach(function (id) {
      var d = Ev.DEFS[id]; if (!d.cond) return;
      if (d.once && s.events.fired[id]) return;
      if (!d.once && !d.repeat) return;
      if (d.cd && s.events['last_' + id] !== undefined && s.t - s.events['last_' + id] < d.cd) return;
      if (s.decisions.some(function (x) { return x.ev === id; })) return;
      if ((s.events.timed || []).some(function (x) { return x.id === id; })) return;
      if (d.cond(s) && CW.chance(s, d.p(s))) Ev.plan(s, id, {});
    });
    // Süresi dolan kararlar: varsayılan seçenek
    s.decisions.slice().forEach(function (dec) {
      if (dec.deadline > s.t || dec.critical) return;
      var idx = Ev.defaultIdx(s, dec);
      var r = Ev.choose(s, dec.id, idx);
      CW.note(s, 'world', 'Süre doldu: ' + dec.title, 'Varsayılan karar uygulandı. ' + (r.msg || ''), null);
    });
  };
  Ev.defaultIdx = function (s, dec) {
    if (dec.kind === 'proposal') return 1; if (dec.kind === 'war' || dec.kind === 'postwar') return 2;
    var opts = Ev.options(s, dec), d = Ev.DEFS[dec.ev], idx = d && d.defIdx !== undefined ? Math.min(typeof d.defIdx === 'function' ? d.defIdx(s, dec.ctx || {}) : d.defIdx, opts.length - 1) : opts.length - 1;
    while (idx > 0 && opts[idx].why) idx--; return idx;
  };
  Ev.seedInitial = function (s) { Ev.fire(s, 'gulag_amnesty'); Ev.plan(s, 'mar53_secretariat', {}, 14); };
})();
