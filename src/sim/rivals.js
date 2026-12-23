// V0.6: Rakiplerin kendi stratejisi.
//  - ABD büyük stratejisi (doktrin): kitlesel misilleme, esnek karşılık, yumuşama ve üçgen diplomasi, Reagan doktrini, tek kutupluluk.
//    Doktrin tarihsel eğilime ve duruma göre seçilir (tarih zorlanmaz); her doktrin kendi girişimlerini yapar:
//    darbeler ve gizli operasyonlar, vekâlet savaşına doğrudan müdahale, Sovyet müttefiklerinde isyancılara silah,
//    Stratejik Savunma Girişimi, petrol fiyatı savaşı, Çin'e açılım, Helsinki süreci, NATO genişlemesi.
//  - Çin stratejisi: ideolojik sürtünme (Mao hayattayken), nükleer yardım talebi, sınır çatışması, ABD'ye açılım, normalleşme.
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var R = CW.Rivals = {};
  R.DOCTRINES = {
    massive: { name: 'Kitlesel misilleme', desc: 'Nükleer caydırıcılığa dayanır; gizli operasyonlar ve darbeler sık, konvansiyonel müdahale nadir.', covert: 1.6, intervene: -1, aid: 1, arms: 0 },
    flexible: { name: 'Esnek karşılık', desc: 'Vekâlet savaşlarına doğrudan müdahale, geniş kalkınma yardımı, güçlü konvansiyonel ordu.', covert: 1, intervene: 1, aid: 1.4, arms: 0.005 },
    detente: { name: 'Yumuşama ve üçgen diplomasi', desc: 'Silah kontrolü, ticaret, Çin ile yakınlaşma; askerî müdahaleye isteksiz.', covert: 0.6, intervene: -1, aid: 1, arms: -0.008 },
    reagan: { name: 'Geri itme (Reagan doktrini)', desc: 'Silahlanma yarışı, Sovyet müttefiklerine karşı isyancılara silah, ekonomik baskı.', covert: 1.4, intervene: 0, aid: 1.1, arms: 0.012 },
    hegemony: { name: 'Tek kutupluluk', desc: 'Sovyet zayıflığından yararlanma: NATO genişlemesi, demokrasi teşviki, ekonomik açılım şartları.', covert: 1.1, intervene: 0, aid: 1.2, arms: -0.004 }
  };
  R.doc = function (s) { return R.DOCTRINES[s.us.doctrine || 'massive']; };
  R.mult = function (s, k) { var v = R.doc(s)[k]; if (k === 'intervene') v -= (s.uspol ? s.uspol.syndrome * 1.5 : 0) + (s.nuke && s.nuke.parity ? 0.3 : 0); return v; };
  R.suWeak = function (s) { return (s.flags.secessions || 0) >= 3 || CW.Influence.milRatio(s) < 0.5 || (s.flags.erosion || 0) > 15 || (s.flags.chronic || 0) > 48; };
  // KALİBRASYON: 1953'teki blok Washington için yeni bir şok değildir. Yeni askerî/siyasi
  // bağlar ve gözlemlenmiş müdahaleler tepki doğurur; salt ticaret ortaklığı tehdit sayılmaz.
  R.pressureTarget = function (s) {
    var weight = { ally: 0.4, dependent: 0.7, satellite: 1, soviet: 1.2 };
    var initial = {}; CW.DATA.countries.forEach(function (c) { initial[c.id] = weight[c.suStatus] || 0; });
    var expansion = 0, bases = 0, exposed = 0;
    Object.values(s.countries).forEach(function (c) {
      if (c.id === 'SU' || c.id === 'USA' || /^(INS|REB|MUJ)_/.test(c.id)) return;
      if (c.alive || c.suStatus === 'soviet') expansion += Math.max(0, (weight[c.suStatus] || 0) - (initial[c.id] || 0));
      if (c.alive && (c.bases || []).indexOf('SU') >= 0) bases++;
    });
    (s.memory || []).forEach(function (m) { if (m.a === 'USA' && m.b === 'SU' && m.type === 'intervention' && m.mag < 0 && s.t - m.t < 60) exposed += -m.mag * Math.max(0, 1 - (s.t - m.t) / 60); });
    return CW.clamp(Math.max(0, expansion - 2) * 0.45 + bases * 0.2 + exposed * 0.035, 0, 5);
  };
  R.pressureMonth = function (s) {
    var u = s.us, target = R.pressureTarget(s), old = u.rivalPressure || 0;
    u.rivalPressure = old + (target - old) * 0.08;
    if (u.rivalPressure > 0.8) u.hawk = CW.clamp(u.hawk + (Math.min(0.8, -0.2 + u.rivalPressure * 0.2) - u.hawk) * 0.04, -0.8, 1);
    if (old <= 2 && u.rivalPressure > 2) CW.note(s, 'intel', 'Washington Sovyet genişlemesini tehdit olarak görüyor', 'Yeni askerî ve siyasi bağlar ile ifşa olmuş müdahaleler Amerikan çevreleme baskısını artırıyor. Ticari işbirliği tek başına bu tepkiyi doğurmaz.', 'intel');
  };
  R.scores = function (s) {
    var u = s.us, yr = CW.year(s.t), mr = CW.Influence.milRatio(s);
    var near = function (c, w) { var d = (yr - c) / w; return Math.exp(-d * d); };
    var ins = s.wars.filter(function (w) { return w.active && w.insurgent && s.countries[w.insurgent] && s.countries[w.insurgent].gov === 'communist'; }).length;
    var sc = {
      massive: near(1956, 5) + (yr < 1962 ? 0.2 : 0) + u.hawk * 0.2,
      flexible: near(1965, 5) + ins * 0.15 + (yr >= 1960 && yr < 1972 ? 0.1 : 0),
      detente: near(1974, 6) + (u.posture === 'detente' ? 0.4 : 0) + u.weariness * 0.5 + (s.tension > 65 ? 0.2 : 0) + (s.flags.hotline ? 0.1 : 0) + (s.rel.USA.SU.trust > 10 ? 0.2 : 0),
      reagan: near(1984, 5) + (mr > 0.9 ? 0.3 : 0) + u.hawk * 0.4 + ((s.counters.interventions || 0) > 3 ? 0.15 : 0) - u.weariness * 0.4 + (CW.Real ? CW.Real.burdenScore(s) : 0),
      hegemony: (R.suWeak(s) ? 1.2 : 0) + (yr >= 1990 ? near(1997, 8) * 0.5 : 0)
    };
    var pressure = u.rivalPressure || 0;
    sc.detente -= pressure * 0.27; sc.flexible += pressure * 0.12; sc.reagan += pressure * 0.35;
    if (u.doctrine) sc[u.doctrine] += 0.25;
    return sc;
  };
  R.pickDoctrine = function (s) {
    var u = s.us, sc = R.scores(s), best = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; })[0];
    if (best === u.doctrine) return;
    var old = u.doctrine; u.doctrine = best; u.docSince = s.t;
    if (old) {
      var D = R.DOCTRINES[best];
      CW.hist(s, 'ABD yeni bir büyük strateji benimsedi: ' + D.name + '.', 2, 'world');
      CW.news(s, 'Washington\'da yeni doktrin: ' + D.name, { su: 'Emperyalizm yöntem değiştiriyor ama amacı aynı.', west: 'Beyaz Saray Sovyetlere karşı yeni bir strateji açıkladı.', nam: 'Süper güçlerin rekabeti yeni bir evreye giriyor.' }, 2, 'world');
      CW.note(s, 'intel', 'ABD doktrini değişti: ' + D.name, 'KGB değerlendirmesi: ' + D.desc, 'intel');
    }
  };

  R.month = function (s) {
    var u = s.us, yr = CW.year(s.t);
    R.pressureMonth(s);
    if (!u.doctrine) R.pickDoctrine(s);
    else if (s.t % 12 === 6 && s.t - (u.docSince || 0) >= 36) R.pickDoctrine(s);
    var d = u.doctrine;
    // Reagan doktrini: Sovyet müttefiklerinde ABD destekli isyan
    if ((d === 'reagan' || d === 'hegemony') && CW.chance(s, 0.012 * R.mult(s, 'covert'))) R.armRebels(s);
    // Petrol fiyatı savaşı (Suudi üretim artışı)
    if (d === 'reagan' && yr >= 1982 && !s.flags.oilWar && (s.econ.trade.energyExp || 0) > 1500 && CW.chance(s, 0.012)) {
      s.flags.oilWar = s.t; CW.hist(s, 'Suudi Arabistan ABD\'nin teşvikiyle petrol üretimini artırdı; fiyatlar çöküyor.', 3, 'economy');
      CW.news(s, 'Petrol fiyatları çöküyor', { su: 'Emperyalistler petrol piyasasını Sovyet halkına karşı silah olarak kullanıyor.', west: 'Ucuz petrol Batı ekonomilerine nefes aldırıyor; Moskova\'nın döviz gelirleri eriyor.', nam: 'Petrol üreticisi ülkelerin gelirleri düştü.' }, 3, 'economy');
      CW.Events.queue(s, 'oil_price_collapse');
    }
    // Stratejik Savunma Girişimi
    if (d === 'reagan' && yr >= 1981 && !s.flags.sdi && CW.chance(s, 0.02)) { s.flags.sdi = s.t; CW.Events.queue(s, 'us_sdi'); }
    // Çin'e açılım
    if ((d === 'detente' || d === 'flexible') && s.flags.sinoSplit && !s.flags.usChina && yr >= 1969 && CW.chance(s, 0.025)) {
      s.flags.usChina = s.t; var C = s.countries.CHN; C.relBase = C.relBase || {}; C.relBase.USA = (C.relBase.USA || 0) + 35; C.relBase.SU = (C.relBase.SU || 0) - 10;
      CW.remember(s, 'CHN', 'USA', 'treaty', 20, 'ABD başkanının Pekin ziyareti');
      CW.hist(s, 'ABD ile Çin arasında tarihî yakınlaşma: Amerikan başkanı Pekin\'de.', 3, 'world');
      CW.Events.queue(s, 'us_china_opening');
    }
    // Helsinki süreci
    if (d === 'detente' && yr >= 1973 && !s.flags.helsinki && !s.flags.helsinkiNo && CW.chance(s, 0.03)) CW.Events.queue(s, 'helsinki');
    // Tek kutupluluk: NATO genişlemesi, demokrasi teşviki
    if (d === 'hegemony' && s.orgs.NATO && s.orgs.NATO.active && CW.chance(s, 0.015)) {
      var cand = Object.values(s.countries).filter(function (c) { return c.alive && c.region === 'europe' && c.gov === 'democracy' && !CW.isMember(s, 'NATO', c.id) && ['satellite', 'dependent', 'soviet', 'ally'].indexOf(c.suStatus || 'none') < 0 && CW.orient(s, c.id) < 0.1; });
      if (cand.length) { var X = CW.pick(s, cand); CW.Diplomacy.joinOrg(s, 'NATO', X.id); if (CW.isMember(s, 'NATO', X.id)) { CW.tens(s, 3); CW.news(s, X.name + ' NATO\'ya katıldı', { su: 'NATO\'nun doğuya genişlemesi güvenliğimize meydan okumadır.', west: 'İttifak genişliyor.', nam: 'Avrupa\'da bloklar yeniden şekilleniyor.' }, 2, 'world'); } }
    }
    if (d === 'hegemony' && CW.chance(s, 0.01)) {
      var sat = Object.values(s.countries).filter(function (c) { return c.alive && c.suStatus === 'satellite' && c.region === 'europe' && c.stab < 0.55; });
      if (sat.length) { var Y = CW.pick(s, sat); Y.stab = Math.max(0, Y.stab - 0.06); Y.subv = (Y.subv || 0) + 0.15; CW.news(s, CW.ek(Y.name, 'de') + ' Batı destekli muhalefet gösterileri', null, 1, 'world'); }
    }
    R.china(s);
  };

  // Sovyet müttefikine karşı ABD destekli isyan
  R.armRebels = function (s) {
    var tg = Object.values(s.countries).filter(function (c) {
      return c.alive && ['SU', 'CHN', 'MNG', 'PRK'].indexOf(c.id) < 0 && c.region !== 'europe' && c.terr.length && (c.gov === 'communist' || ['satellite', 'dependent', 'ally'].indexOf(c.suStatus) >= 0) && c.suStatus !== 'soviet' && c.stab < 0.65 && !CW.World.atWar(s, c.id) && !(s.countries['MUJ_' + c.id] && s.countries['MUJ_' + c.id].alive) && !(c.flags && c.flags.garrison > s.t);
    });
    if (!tg.length) return null;
    if (CW.Statesmanship) { var b = CW.Statesmanship.usBudget(s); if (b.cash < CW.TUNE.geo.rebelCost || s.us.mil < 1) return null; b.cash -= CW.TUNE.geo.rebelCost; b.spent += CW.TUNE.geo.rebelCost; s.us.mil -= 1; }
    var c = CW.pick(s, tg), id = 'MUJ_' + c.id;
    s.countries[id] = { id: id, name: c.name + ' direniş cephesi', terr: [], region: c.region, gov: 'authoritarian', eco: -0.6, gdp: 0.4, pop: 0.5, mil: Math.max(2, c.mil * 0.35), stab: 0.6, suStatus: 'none', leader: 'Direniş komutanlığı', g: 0, left: 0.05, debt: 0, bases: [], flags: {}, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 };
    s.rel[id] = { SU: { trust: -60, econ: 0, mil: 0, threat: 0 }, USA: { trust: 50, econ: 0, mil: 0, threat: 0 } };
    var w = CW.Military.startWar(s, id, c.id, { type: 'civil', terr: c.terr.slice(0, 1), ctrl0: 0.15, name: c.name + ' iç savaşı (ABD destekli direniş)', insurgent: id });
    if (!w) return null;
    w.goal = 'flip'; w.flip = true; w.usSide = 1; w.usLevel = 3;
    CW.note(s, 'intel', 'ABD, ' + CW.ek(c.name, 'deki') + ' muhalif gerillaları silahlandırıyor', 'Washington\'ın yeni doktrini Sovyet müttefiklerine karşı isyancılara silah, para ve eğitim veriyor. Hükümete destek vermezsek rejim düşebilir.', 'country:' + c.id, true);
    return w;
  };
  // SDI'nın Sovyet caydırıcılığına etkisi: yanıt verilmezse ABD'nin etkin gücü %15 artar
  R.sdiFactor = function (s) { return s.flags.sdi !== undefined ? (s.flags.sdiAnswer === 'match' ? 1.02 : s.flags.sdiAnswer === 'asym' ? 1.05 : s.flags.sdiAnswer === 'talks' ? 1.07 : 1.15) : 1; };

  // ---------- Çin ----------
  R.CHSTRAT = { ally: 'Sovyet müttefiki', friction: 'İdeolojik sürtünme', split: 'Açık ayrılık', rival: 'Düşmanca rekabet', opening: 'ABD\'ye açılım', pragmatic: 'Pragmatik denge', partner: 'Yeniden ortaklık' };
  R.china = function (s) {
    var c = s.countries.CHN; if (!c || !c.alive) return;
    var ch = s.china = s.china || { strat: c.suStatus === 'ally' ? 'ally' : 'pragmatic', since: s.t };
    if (CW.ChinaAI) CW.ChinaAI.month(s); // V0.8.8: Çin'in kendi savaş ve ittifak kararları
    var yr = CW.year(s.t), mao = !s.flags.maoDead, tr = s.rel.CHN.SU.trust;
    c.relBase = c.relBase || {};
    // İdeolojik sürtünme: Mao hayattayken destalinizasyon, liberalleşme ve ABD ile yumuşama "revizyonizm" sayılır
    var drift = 0;
    if (mao && yr >= 1957) drift -= 0.03; // Mao'nun dünya komünizminin önderliği iddiası
    if (mao && yr >= 1956) { if (s.flags.destalin) drift -= 0.2; if (s.laws.press >= 2) drift -= 0.06; if (s.flags.armsControl || s.us.posture === 'detente') drift -= 0.05; if (s.laws.ownership >= 1 || s.laws.planning >= 2) drift -= 0.04; if (s.flags.chinaNukeHelp) drift += 0.06; }
    if (!mao) drift += 0.03;
    if (s.flags.chinaNormal) drift += 0.03;
    c.relBase.SU = CW.clamp((c.relBase.SU || 0) + drift, -80, 60);
    var old = ch.strat, ns = old;
    if (s.flags.chinaNormal) ns = tr > 5 ? 'partner' : 'pragmatic';
    else if (s.flags.usChina && tr < 0) ns = 'opening';
    else if (s.flags.sinoSplit && (tr < -30 || (old === 'rival' && tr < -22))) ns = 'rival';
    else if (s.flags.sinoSplit) ns = 'split';
    else if (c.suStatus === 'ally' && (tr < 10 || (old === 'friction' && tr < 22))) ns = 'friction'; // eşikte gidip gelmesin
    else if (c.suStatus === 'ally') ns = 'ally';
    else ns = 'pragmatic';
    if (ns !== old) { ch.strat = ns; ch.since = s.t; CW.note(s, 'diplomacy', 'Çin stratejisi: ' + R.CHSTRAT[ns], 'Dışişleri değerlendirmesi: Pekin\'in Moskova\'ya karşı çizgisi değişti.', 'country:CHN'); }
    // Açık polemik: Mao hayattayken destalinizasyon ve soğuyan ilişki kopuşa dönüşebilir (resmî ayrılık World.china'da)
    if (c.suStatus === 'ally' && mao && s.flags.destalin && tr < 12 && yr >= 1958 && !s.flags.sinoSplit && !s.flags.sinoPolemic && CW.chance(s, 0.02)) {
      s.flags.sinoPolemic = s.t; c.relBase.SU -= 25; CW.remember(s, 'CHN', 'SU', 'split', -20, 'Sovyet revizyonizmi');
      CW.news(s, 'Pekin Moskova\'yı "revizyonizmle" suçladı; Sovyet uzmanları geri çağrılıyor', { su: 'Çinli yoldaşların sekter tutumu kampın birliğine zarar veriyor.', west: 'Komünist dünyada büyük kavga: Pekin Kremlin\'e meydan okuyor.', nam: 'Sosyalist kampta derin bir çatlak.' }, 3, 'world');
    }
    // Nükleer yardım talebi (1956–59)
    if (c.suStatus === 'ally' && yr >= 1956 && yr <= 1959 && !s.flags.chinaNukeAsk && CW.chance(s, 0.03)) { s.flags.chinaNukeAsk = s.t; CW.Events.queue(s, 'china_nuke_request'); }
    // Sınır çatışması
    if ((ns === 'rival' || ns === 'split' || ns === 'opening') && tr < -35 && yr >= 1965 && !s.flags.chinaClash && CW.chance(s, 0.015)) { s.flags.chinaClash = s.t; CW.Events.queue(s, 'china_border_clash'); }
    // Normalleşme (Mao sonrası)
    if (!mao && s.flags.sinoSplit && !s.flags.chinaNormal && !s.flags.chinaNormalNo && yr >= 1980 && CW.chance(s, 0.01)) CW.Events.queue(s, 'china_normalization');
    // Üçüncü Dünya'da rekabet: ayrılıktan sonra Pekin sol hareketleri kendine çeker
    if ((ns === 'split' || ns === 'rival' || ns === 'opening') && CW.chance(s, 0.01)) {
      var cand = Object.values(s.countries).filter(function (x) { return x.alive && x.gov === 'communist' && ['satellite', 'soviet'].indexOf(x.suStatus) < 0 && ['asia', 'africa'].indexOf(x.region) >= 0 && x.id !== 'CHN' && !x.chinaAligned; });
      if (cand.length) { var X = CW.pick(s, cand); X.chinaAligned = true; X.relBase = X.relBase || {}; X.relBase.SU = (X.relBase.SU || 0) - 10; CW.news(s, X.name + ' Pekin çizgisine yaklaştı', { su: 'Maocu bölücülük sosyalist kampa zarar veriyor.', west: 'Komünist dünyada Pekin–Moskova rekabeti kızışıyor.', nam: 'Üçüncü Dünya\'da yeni bir sosyalist merkez.' }, 1, 'world'); }
    }
  };

  // ---------- Karar dosyaları ----------
  var def = function (d) { CW.Events.DEFS[d.id] = d; };
  var no = function () { return false; };
  var shockAll = function (s, v) { Object.values(s.reps).forEach(function (r) { if (r.status === 'member') r.shock = (r.shock || 0) + v; }); };
  def({ id: 'oil_price_collapse', defIdx: 0, cat: 'economy', critical: false, once: true, title: 'Petrol fiyatları çöktü', cond: no,
    text: function (s) { return 'Suudi Arabistan üretimi artırdı; petrol fiyatı endeksi ' + CW.fmt(s.econ.oilIdx, 2) + ' ve düşüyor. Enerji ihracatından gelen döviz (yılda ~' + CW.fmt(s.econ.trade.energyExp || 0) + ' milyon $) birkaç yıl içinde yarıya inebilir. Dış Ticaret Bakanlığı acil plan istiyor.'; },
    opts: [
      { t: 'İthalatı 3 yıl kıs, döviz harcamalarını ertele', eff: function (s) { s.flags.importFreeze = s.t + CW.TUNE.fx.freezeMonths; shockAll(s, -4); CW.Economy.computeBudget(s); CW.note(s, 'economy', 'İthalat 3 yıl kısıldı', 'Makine ve tüketim malı ithalatı ' + CW.ek(CW.dateStr(s.flags.importFreeze), 'e') + ' kadar %' + Math.round((1 - CW.TUNE.fx.freezeMult) * 100) + ' azaltıldı; sonra politika eski hâline döner.', 'economy'); } }, // V0.8.3: önceden ithalat politikası kalıcı olarak kapanıyordu
      { t: 'Batı bankalarından borçlan (3.000 milyon $, %8,5)', eff: function (s) { s.econ.reserves += 3000; s.econ.debt.push({ id: CW.uid(s, 'd'), kind: 'ext', lender: 'Batı bankaları konsorsiyumu', principal: 3000, rate: 0.085, term: 96, left: 96 }); } },
      { t: 'OPEC\'teki dostlarla üretim kısıntısı pazarlığı (%35 şans)', eff: function (s) { if (CW.chance(s, 0.35)) { s.flags.oilWar = s.t - 200; CW.hist(s, 'Sovyet diplomasisi OPEC\'te üretim kısıntısı sağladı.', 2, 'economy'); } else { s.culture.prestige -= 2; CW.news(s, 'OPEC\'te Sovyet girişimi sonuçsuz kaldı', null, 1, 'economy'); } } }
    ] });
  def({ id: 'us_sdi', defIdx: 1, cat: 'military', critical: false, once: true, title: 'ABD Stratejik Savunma Girişimi', cond: no,
    text: function (s) { return 'Washington, Sovyet füzelerini uzayda imha edecek bir savunma kalkanı programı açıkladı. Genelkurmay, kalkan çalışırsa caydırıcılığımızın değersizleşeceğini söylüyor; Bilimler Akademisi teknolojinin on yıllar sürebileceğini düşünüyor. Yanıt verilmezse ABD\'nin etkin askerî gücü %15 artmış sayılır.'; },
    opts: [
      { t: 'Eşdeğer program: kendi uzay savunmamız (savunma +1,5 puan)', eff: function (s) { s.flags.sdiAnswer = 'match'; s.econ.policy.defense = Math.min(0.2, s.econ.policy.defense + 0.015); CW.Politics.factionShock(s, { mil: 6, techno: -3, reform: -3 }); CW.Economy.computeBudget(s); } },
      { t: 'Asimetrik yanıt: ucuz karşı önlemler ve daha fazla savaş başlığı', eff: function (s) { s.flags.sdiAnswer = 'asym'; s.milExtra = (s.milExtra || 0) + 3; s.econ.reserves -= 300; CW.Politics.factionShock(s, { mil: 2 }); } },
      { t: 'SDI\'yı silah kontrolü masasında pazarlık kozu yap', eff: function (s) { s.flags.sdiAnswer = 'talks'; CW.tens(s, -(4)); s.us.hawk = Math.max(0, s.us.hawk - (s.flags.hotline ? 0.06 : 0.03)); CW.Politics.factionShock(s, { reform: 3, mil: -3 }); } },
      { t: 'Görmezden gel: blöf olduğunu düşünüyoruz', eff: function (s) { s.flags.sdiAnswer = 'none'; CW.Politics.factionShock(s, { mil: -4 }); } }
    ] });
  def({ id: 'us_china_opening', defIdx: 1, cat: 'diplomacy', critical: false, once: true, title: 'Washington–Pekin yakınlaşması', cond: no,
    text: function (s) { var c = s.countries.CHN; return 'Amerikan başkanı Pekin\'de ' + (c && c.alive ? c.leader : 'Çin temsilcileri') + ' ile görüştü. İki ülke Sovyet "hegemonyacılığına" karşı ortak bildiri yayımladı. Üçgen diplomasi başladı: artık Moskova iki cephede rakiple karşı karşıya.'; },
    opts: [
      { t: 'Pekin\'e yaklaş: sınır görüşmeleri ve ticaret teklifi', eff: function (s) { var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) + 12; CW.remember(s, 'CHN', 'SU', 'treaty', 8, 'Sovyet sınır görüşmesi teklifi'); CW.Politics.factionShock(s, { hard: -3, reform: 2 }); } },
      { t: 'Washington ile yumuşamayı derinleştir, ABD\'yi Pekin\'den uzak tut', eff: function (s) { CW.tens(s, -(6)); CW.remember(s, 'USA', 'SU', 'treaty', 8, 'Sovyet yumuşama girişimi'); s.us.hawk = Math.max(0, s.us.hawk - 0.03); } },
      { t: 'Uzak Doğu\'da askerî yığınak', eff: function (s) { s.milExtra = (s.milExtra || 0) + 2; s.econ.reserves -= 200; var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) - 8; CW.tens(s, 3); CW.Politics.factionShock(s, { mil: 5, reform: -2 }); } }
    ] });
  def({ id: 'helsinki', defIdx: 0, cat: 'diplomacy', critical: false, once: true, title: 'Helsinki Konferansı: Avrupa\'da güvenlik ve işbirliği', cond: no,
    text: 'Batı, 1945 sonrası Avrupa sınırlarının tanınmasını kabul ediyor; karşılığında insan hakları, serbest dolaşım ve bilgi akışı taahhüdü istiyor. Dışişleri bunu büyük bir zafer sayıyor; KGB, "üçüncü sepetin" muhaliflere kalkan olacağından endişeli.',
    opts: [
      { t: 'İmzala ve insan hakları taahhütlerine uy', eff: function (s) { s.flags.helsinki = s.t; CW.tens(s, -(8)); s.culture.soft += 4; s.dissent = (s.dissent || 0) + 5; Object.values(s.countries).forEach(function (c) { if (c.alive && c.region === 'europe' && s.rel[c.id]) CW.remember(s, c.id, 'SU', 'treaty', 6, 'Helsinki Nihai Senedi'); }); CW.Politics.factionShock(s, { reform: 4, sec: -4 }); CW.hist(s, 'Helsinki Nihai Senedi imzalandı; Avrupa sınırları tanındı.', 3, 'diplomacy'); } },
      { t: 'İmzala ama insan hakları maddelerini kâğıt üzerinde bırak', eff: function (s) { s.flags.helsinki = s.t; CW.tens(s, -(5)); s.dissent = (s.dissent || 0) + 3; s.culture.soft -= 2; CW.remember(s, 'USA', 'SU', 'treaty', 3, 'Helsinki Nihai Senedi'); CW.hist(s, 'Helsinki Nihai Senedi imzalandı.', 2, 'diplomacy'); } },
      { t: 'Reddet: iç işlerimize karışılmasını kabul etmeyiz', eff: function (s) { s.flags.helsinkiNo = s.t; CW.tens(s, 3); CW.Politics.factionShock(s, { hard: 3, reform: -3 }); } }
    ] });
  def({ id: 'china_nuke_request', defIdx: 1, cat: 'diplomacy', critical: false, once: true, title: 'Pekin atom bombası için yardım istiyor', cond: no,
    text: 'Mao, Çin\'in kendi nükleer silahını geliştirmesi için Sovyet teknik yardımı, bir örnek bomba ve uzman istiyor. Yardım ittifakı güçlendirir; ama ileride bağımsız bir nükleer güçle karşı karşıya kalabiliriz.',
    opts: [
      { t: 'Tam yardım: örnek bomba, uzmanlar ve reaktör', eff: function (s) { s.flags.chinaNukeHelp = s.t; var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) + 15; C.mil += 6; s.us.hawk += 0.03; CW.Politics.factionShock(s, { mil: -2, hard: 2 }); } },
      { t: 'Sınırlı yardım: sivil reaktör ve eğitim, silah bilgisi yok', eff: function (s) { var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) + 2; } },
      { t: 'Reddet', eff: function (s) { var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) - 12; CW.remember(s, 'CHN', 'SU', 'split', -10, 'Nükleer yardım reddi'); } }
    ] });
  def({ id: 'china_border_clash', defIdx: 0, cat: 'military', critical: true, once: true, title: 'Çin sınırında silahlı çatışma', cond: no,
    text: 'Ussuri nehrindeki tartışmalı bir adada Çin birlikleri sınır muhafızlarımıza pusu kurdu; onlarca ölü var. Pekin yayınları "Sovyet sosyal-emperyalizmine" karşı halk savaşı çağrısı yapıyor. Genelkurmay seçenekleri sunuyor.',
    opts: [
      { t: 'Sınırlı karşılık ve ardından müzakere', eff: function (s) { s.counters.insCas = (s.counters.insCas || 0) + 0.1; var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) - 5; s.milExtra = (s.milExtra || 0) + 1; shockAll(s, 2); CW.hist(s, 'Çin–Sovyet sınır çatışması sınırlı bir karşılıkla durduruldu.', 3, 'military'); } },
      { t: 'Pekin\'e nükleer uyarı', eff: function (s) { var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) - 15; CW.tens(s, 8); s.us.hawk += 0.03; s.culture.soft -= 4; if (s.flags.sinoSplit && !s.flags.usChina) s.flags.usChinaPush = s.t; CW.Politics.factionShock(s, { mil: 4, reform: -4 }); CW.hist(s, 'Moskova Pekin\'i nükleer saldırıyla tehdit etti; Çin geri çekildi.', 3, 'military'); } },
      { t: 'Adayı Çin\'e bırak, sınır anlaşması öner', eff: function (s) { var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) + 10; s.culture.prestige -= 3; CW.Politics.factionShock(s, { mil: -6, hard: -4, reform: 2 }); } }
    ] });
  def({ id: 'china_normalization', defIdx: 0, cat: 'diplomacy', critical: false, once: true, title: 'Pekin normalleşme şartlarını iletti', cond: no,
    text: 'Mao sonrası Çin yönetimi ilişkileri normalleştirmeye hazır olduğunu bildirdi. Üç şart koyuyor: sınırdaki birliklerin azaltılması, Moğolistan\'daki kuvvetlerin çekilmesi ve Çin\'in güney komşularındaki Sovyet desteğinin sınırlanması.',
    opts: [
      { t: 'Kabul et: birlikleri azalt, ilişkileri normalleştir', eff: function (s) { s.flags.chinaNormal = s.t; var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) + 25; s.milExtra = Math.max(0, (s.milExtra || 0) - 2); s.econ.policy.defense = Math.max(0.04, s.econ.policy.defense - 0.005); CW.Politics.factionShock(s, { mil: -4, reform: 3, techno: 2 }); CW.hist(s, 'Sovyet–Çin ilişkileri normalleşti.', 3, 'diplomacy'); CW.Economy.computeBudget(s); } },
      { t: 'Kısmen kabul: yalnızca ticaret ve kültür', eff: function (s) { var C = s.countries.CHN; C.relBase.SU = (C.relBase.SU || 0) + 8; } },
      { t: 'Reddet', eff: function (s) { s.flags.chinaNormalNo = s.t; } }
    ] });
})();
