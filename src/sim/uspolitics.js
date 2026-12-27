// V0.7: ABD iç siyaseti ve bilgi akışı.
//  - Kongre (ara seçimler), sivil haklar ve savaş karşıtı hareket, Vietnam sendromu (müdahale isteksizliği), skandallar.
//  - Sovyet eylemleri (ABD dosyası): barış hareketine destek, dezenformasyon, seçim sinyali, sivil haklar propagandası.
//    Her eylemin döviz maliyeti, bekleme süresi ve deşifre riski vardır; deşifre olursa Washington şahinleşir.
//  - Bilgi akışı: Batı radyolarının yoğunluğu ABD doktrinine bağlıdır; karıştırma (jamming) bütçe ve itibar ister.
//    Akış aydın muhalefetini, Baltık ve batı cumhuriyetlerinde ulusal hareketi ve uydu ülkelerin halk havasını etkiler.
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var A = CW.USPol = {};
  var yr = function (s) { return CW.year(s.t); };
  var near = function (y, c, w) { var d = (y - c) / w; return Math.exp(-d * d); };

  A.init = function (s) {
    if (!s.uspol) s.uspol = { house: 'D', senate: 'D', hawkC: 0.5, civil: 0.15, peace: 0.05, syndrome: 0, scandal: 0, dirt: 0, signal: null, exposed: 0, cd: {} };
    if (!s.info) s.info = { radio: 0.55, jam: true, eff: 0.3 };
  };

  // ---------- Bilgi akışı ----------
  var RADIO = { massive: 0.6, flexible: 0.5, detente: 0.35, reagan: 0.85, hegemony: 0.7 };
  A.flow = function (s) { return s.info ? s.info.eff : 0.3; };
  A.jamCost = function (s) { return s.info && s.info.jam ? 0.25 * s.econ.P : 0; };
  A.setJam = function (s, on) {
    A.init(s); s.info.jam = !!on;
    return CW.ok(on ? 'Batı radyoları karıştırılacak (yılda ~0,25 mlr ₽; Helsinki sonrası itibar kaybı).' : 'Karıştırma durduruldu: Batı yayınları serbestçe dinlenebilir.');
  };
  A.infoDissent = function (s) { return 12 * A.flow(s); };
  var NATW = { EST: 0.07, LVA: 0.07, LTU: 0.07, UKR: 0.03, MDA: 0.03, GEO: 0.025, ARM: 0.02, BLR: 0.015 };
  A.infoNat = function (s, r) { return (NATW[r.id] || 0.005) * A.flow(s); };

  A.monthInfo = function (s) {
    var I = s.info, u = s.us, y = yr(s);
    var t = RADIO[u.doctrine || 'massive'] + (s.flags.helsinki !== undefined ? 0.1 : 0) + (y >= 1975 ? 0.08 : 0) + (s.flags.netOpen !== undefined ? 0.2 : 0) + (s.culture.exchange ? 0.05 : 0);
    I.radio += (CW.clamp(t, 0, 1.2) - I.radio) * 0.05;
    I.eff = CW.clamp(I.radio * (I.jam ? 0.45 : 1) + 0.04 * s.laws.press, 0, 1.2);
    if (I.jam && s.flags.helsinki !== undefined) { s.culture.soft -= 0.03; }
  };

  // ---------- ABD iç siyaseti ----------
  A.month = function (s) {
    A.init(s); A.monthInfo(s);
    var P = s.uspol, u = s.us, y = yr(s), m = CW.monthOf(s.t);
    var usWar = s.wars.some(function (w) { return w.active && w.usLevel >= 5; });
    // Hareketler
    var civT = 0.15 + 0.6 * near(y, 1963, 5) - (u.reformCivil ? 0.15 : 0) + (P.civBoost || 0);
    P.civil += (CW.clamp(civT, 0, 1) - P.civil) * 0.04; P.civBoost = (P.civBoost || 0) * 0.97;
    var peaceT = 0.05 + u.weariness * 0.7 + (usWar ? 0.15 : 0) + (y >= 1980 && y <= 1986 && s.tension > 62 ? 0.2 : 0) + (P.peaceBoost || 0);
    P.peace += (CW.clamp(peaceT, 0, 1) - P.peace) * 0.04; P.peaceBoost = (P.peaceBoost || 0) * 0.97;
    u.unrest = CW.clamp(u.unrest + (P.civil + P.peace - 0.35) * 0.0015, 0, 1);
    if (P.peace > 0.35) u.hawk = Math.max(-0.8, u.hawk - (P.peace - 0.35) * 0.003);
    // Sendrom: ağır yıpranmayla biten savaşın ardından
    if (!usWar && u.weariness > 0.45) P.syndrome = Math.max(P.syndrome, u.weariness);
    P.syndrome *= 0.996;
    // Kongre şahinliği
    var cT = 0.5 + u.hawk * 0.25 + (s.tension - 55) * 0.004 - P.peace * 0.3 - P.syndrome * 0.15 + (P.house === 'R' ? 0.05 : -0.03);
    P.hawkC += (CW.clamp(cT, 0, 1) - P.hawkC) * 0.03;
    u.defense = CW.clamp(u.defense + (P.hawkC - 0.5) * 0.00015, 0.03, 0.2);
    // Ara seçimler (çift yıl, başkanlık seçimi olmayan)
    if (m === 10 && y % 4 === 2) A.midterm(s);
    // Skandallar
    var pS = 0.0015 + (s.t - u.since > 40 ? 0.002 : 0) + P.dirt * 0.004;
    if (P.scandal < 0.1 && CW.chance(s, pS)) A.scandal(s);
    P.scandal *= 0.97; P.dirt *= 0.98;
    if (P.signal && s.t - P.signal.t > 30) P.signal = null;
    A.progMonth(s);
  };

  // ---------- V0.10.1: Washington'ın kendi toparlanma kararları ----------
  // Neden gerekli: yüksek açık enflasyonu besler, Merkez Bankası faizi artırır, faiz borç yükünü ve açığı büyütür, açık yeniden enflasyon
  // doğurur. Tek başına faiz artışı bu döngüyü kıramaz; bütçe reformu ya da dış yükün azaltılması gerekir.
  // İki program vardır (aynı anda biri): ekonomik istikrar programı ve dış politika revizyonu. Önce Kongre oylaması, sonra uygulama; bedeli
  // hemen, faydası sonra gelir. Yeni seçilen başkan bir geçiş döneminden sonra taze yetkiyle dener. Büyümeye ya da onaya doğrudan ekleme yoktur:
  // program yalnız geliri, enflasyonun açığa duyarlılığını ve savunma hedefini değiştirir. Sovyet baskısı sürdükçe programın çökme ihtimali büyür;
  // başarısız denemeler huzursuzluğu besler ve krizi derinleştirebilir (CW.Victory.uscMonth).
  // Durum: s.uspol.prog = { k, st: 'bill' | 'run', t0, at, n }, trouble, fails, fisc, mon, cut, mandate, pcd. Katsayılar CW.TUNE.usrec.
  var TR = function () { return CW.TUNE.usrec; };
  A.PROGS = {
    econ: { name: 'Ekonomik istikrar programı', bill: 'vergi, harcama ve para politikasını birlikte değiştiren istikrar yasası', cost: 'Uygulamanın ilk aylarında üretim yavaşlar, işsizlik artar, başkanın desteği düşer.', gain: 'Tutarsa bütçe geliri artar ve enflasyon düşer; faiz yükü hafifler.' },
    fp: { name: 'Dış politika revizyonu', bill: 'savunma harcamasını ve dış taahhütleri azaltan bütçe', cost: 'Müttefikler Amerikan güvencesinden kuşku duyar, NATO\'nun uyumu ve doların ağırlığı azalır.', gain: 'Tutarsa savunma payı düşer, açık küçülür; Washington geri itme siyasetinden uzak durur.' }
  };
  // Sovyet baskısı (0–1): petrol, maden, pazar ve silahlanma kanallarının toplamı
  A.pressure = function (s) { var p = s.us.press || {}; return CW.clamp(-((p.tot || 0) + Math.min(0, p.markets || 0)) / TR().press, 0, 1); };
  A.fails = function (s) { return s.uspol ? s.uspol.fails || 0 : 0; };
  // ABD'nin aylık hesabına giren etkiler (program yoksa hepsi sıfır)
  A.econ = function (s) {
    var P = s.uspol || {}, G = P.prog, T = TR(), run = G && G.st === 'run', pain = run && G.k === 'econ' && s.t - G.at < T.pain;
    return { rev: P.fisc || 0, mon: P.mon || 0, drag: pain ? T.drag : 0, appr: run && G.k === 'econ' ? T.appr : 0, unrest: (pain ? T.unrest : 0) + T.failUnrest * (P.fails || 0), cut: P.cut || 0 };
  };
  A.inward = function (s) { return !!(s.uspol && (s.uspol.cut || 0) > 0.005); };
  // Kongre oylamasının ve uygulamadaki bir denetimin olasılıkları
  A.voteOdds = function (s, k) {
    var P = s.uspol, u = s.us, T = TR(), own = P.house === u.party, man = P.mandate !== undefined && s.t - P.mandate < T.mandate ? (own ? 0.18 : 0.08) : 0;
    var v = 0.35 + 0.05 * (u.skill - 5) + (own ? 0.1 : -0.1) + man + (u.approval - 0.3) * 0.6 - 0.2 * (P.scandal || 0) - 0.08 * A.pressure(s) + ((s.usc && s.usc.stage) || 0) * 0.03;
    if (k === 'fp') v += -0.05 - u.hawk * 0.3 - (P.hawkC - 0.5) * 0.4 + u.weariness * 0.2 + (u.deficit > 0.1 ? 0.1 : 0) - (s.tension > 70 ? 0.1 : 0);
    return CW.clamp(v, 0.05, 0.85);
  };
  A.failOdds = function (s, k) {
    var u = s.us, T = TR(), hot = s.crisis ? 0.1 : 0, war = s.wars.some(function (w) { return w.active && w.usLevel >= 5; }) ? 0.08 : 0;
    var v = T.fail + hot + war - 0.015 * (u.skill - 5) + (u.approval < 0.15 ? 0.06 : 0) + 0.1 * (s.uspol.scandal || 0);
    v += k === 'fp' ? 0.2 * Math.min(1, (u.rivalPressure || 0) / 5) + (s.tension > 70 ? 0.1 : 0) : T.failPress * A.pressure(s);
    return CW.clamp(v, 0.02, 0.7);
  };
  var tell = function (s, title, txt, w, su, west) {
    CW.hist(s, 'ABD: ' + title + '.', w, 'world'); CW.news(s, 'Washington: ' + title, { su: su, west: west, nam: null }, w, 'world');
    if (CW.USGoals && CW.USGoals.seen(s) >= 1) CW.note(s, 'intel', 'KGB: ' + title, txt, 'country:USA');
  };
  var pct = function (x) { return '%' + CW.fmt(x * 100); };
  A.progFail = function (s, why) {
    var P = s.uspol, G = P.prog, O = A.PROGS[G.k], run = G.st === 'run'; P.prog = null; P.pcd = P.pcd || {}; P.pcd[G.k] = s.t + TR().gap;
    P.fails = Math.min(TR().failMax, (P.fails || 0) + (run ? 1 : TR().failBill)); // siyasi tıkanma da güveni aşındırır
    if (run) { s.us.approval = Math.max(0.05, s.us.approval - 0.03); if (G.k === 'fp') s.us.hawk = Math.min(0.9, s.us.hawk + 0.05); }
    tell(s, O.name + (run ? ' çöktü' : ' Kongre\'den geçmedi'), why + (run ? ' Program yarıda kaldı; kazanımların çoğu geri gidecek, toplumsal gerginlik artacak.' : ' Yönetim en erken ' + CW.dateStr(P.pcd[G.k]) + ' tarihinde ya da seçimden sonra yeniden deneyebilir.'), 2, 'Amerikan yönetimi kendi krizini çözemiyor.', run ? 'Program çöktü; piyasalar ve seçmen yönetime güvenini yitiriyor.' : 'Kongre ile Beyaz Saray uzlaşamadı.');
  };
  A.progStart = function (s, k) {
    var P = s.uspol; P.prog = { k: k, st: 'bill', t0: s.t, at: s.t + TR().bill, n: 0 }; P.tried = P.tried || {}; P.tried[k] = (P.tried[k] || 0) + 1;
    tell(s, A.PROGS[k].name + ' Kongre\'ye sunuldu', 'Yönetim ' + A.PROGS[k].bill + ' için ' + CW.dateStr(P.prog.at) + ' tarihinde oylama istiyor. ' + A.PROGS[k].cost + ' ' + A.PROGS[k].gain + ' Geçme ihtimali tahminimizce ' + pct(A.voteOdds(s, k)) + '.', 1, 'Tekeller krizin faturasını halka çıkarmaya hazırlanıyor.', 'Yönetim kemer sıkma ve reform için Kongre\'den destek istiyor.');
  };
  // Yeni yönetim: taze yetki, eski denemelerin yükü hafifler; geçiş döneminde program başlamaz
  A.newAdmin = function (s) {
    var P = s.uspol; if (!P || (P.trouble || 0) < TR().wait) return;
    P.mandate = s.t; P.pcd = { econ: s.t + TR().transit, fp: s.t + TR().transit }; P.fails = Math.max(0, (P.fails || 0) - 1);
    if (P.prog && CW.chance(s, P.prog.st === 'bill' ? 1 : TR().adminDrop)) A.progFail(s, 'Yeni yönetim önceki yönetimin programını sürdürmeyeceğini açıkladı.'); P.pcd.econ = P.pcd.fp = s.t + TR().transit;
    tell(s, 'Yeni yönetimin önceliği ekonomi', s.us.presName + ' kriz ortamında göreve geliyor. ' + TR().transit + ' aylık geçişten sonra kendi programını sunması bekleniyor; ' + (P.house === s.us.party ? 'Kongre\'de çoğunluğu var.' : 'Kongre karşı partide, işi zor.'), 1, 'Yüzler değişir, tekellerin iktidarı sürer.', 'Seçmen değişim istedi; yeni yönetimden ekonomik toparlanma bekleniyor.');
  };
  A.progMonth = function (s) {
    var P = s.uspol, u = s.us, T = TR(), G = P.prog, y = yr(s), m = CW.monthOf(s.t), bad = !!(s.usc && s.usc.stage >= 1) || u.infl > 0.07 && u.deficit > 0.06 && u.approval < 0.3;
    if (bad || P.trouble) P.trouble = CW.clamp((P.trouble || 0) + (bad ? 1 : -2), 0, 120);
    // Kazanımlar uygulama sürdükçe yerleşir; program yoksa çok yavaş aşınır, çöken programınki hızlı söner
    var ek = G && G.st === 'run' && G.k === 'econ', fk = G && G.st === 'run' && G.k === 'fp', keep = P.keep || {};
    var go = function (f, on, max, months, held) { var x = P[f] || 0; if (!x && !on) return; x = on ? Math.min(max, x + max / months) : Math.max(0, x - max / (held ? T.erode : 18)); P[f] = CW.round(x, 5); };
    go('fisc', ek, T.fisc, T.run, keep.econ); go('mon', ek, T.mon, T.monRamp, keep.econ); go('cut', fk, T.cut, T.run, keep.fp && s.t - keep.fp < T.hold);
    if (G && G.st === 'bill' && s.t >= G.at) {
      var p = A.voteOdds(s, G.k);
      if (CW.chance(s, p)) {
        G.st = 'run'; G.at = s.t; G.p = CW.round(p, 2);
        if (G.k === 'fp') { var o = s.orgs.NATO; if (o && o.active && o.cohesion !== undefined) o.cohesion = CW.clamp(o.cohesion - T.nato, 0, 1); u.hegemony = Math.max(0.1, u.hegemony - T.heg); CW.USGoals.drifting(s).forEach(function (id) { s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust - 4, -100, 100); }); }
        tell(s, A.PROGS[G.k].name + ' yasalaştı', 'Uygulama ' + T.run + ' ay sürecek. ' + A.PROGS[G.k].cost + ' ' + A.PROGS[G.k].gain + ' Üzerlerindeki dış baskı sürerse programın çökme ihtimali artar.', 2, 'Kapitalizm krizini emekçinin sırtından çözmeye çalışıyor.', 'Zor ama gerekli önlemler yasalaştı.');
      } else A.progFail(s, 'Oylama kaybedildi.');
    } else if (G && G.st === 'run' && s.t > G.at && (s.t - G.at) % T.check === 0) {
      if (CW.chance(s, A.failOdds(s, G.k))) A.progFail(s, s.crisis ? 'Uluslararası kriz yönetimin gündemini dağıttı.' : A.pressure(s) > 0.4 && G.k === 'econ' ? 'Petrol ve pazar kayıpları programın hesabını bozdu.' : 'Seçmen desteği ve Kongre çoğunluğu eridi.');
      else if (s.t - G.at >= T.run) {
        P.keep = P.keep || {}; P.keep[G.k] = s.t; P.prog = null; P.fails = 0; P.pcd = P.pcd || {}; P.pcd[G.k] = s.t + T.gap * 3;
        tell(s, A.PROGS[G.k].name + ' tamamlandı', G.k === 'econ' ? 'Bütçe geliri arttı, enflasyonun açığa duyarlılığı azaldı. Toparlanmanın hızı bundan sonra petrol, pazar ve savunma yüküne bağlı.' : 'Savunma payı düşürüldü; Washington birkaç yıl dış taahhütlerini sınırlı tutacak.', 2, 'Washington nefes aldı; çelişkiler sürüyor.', 'Program sonuç verdi: mali tablo düzeliyor.');
      }
    } else if (!G && (P.trouble || 0) >= T.wait && !(y % 4 === 0 && m >= 3 && m <= 10)) { // seçim yılında bedelli program başlatılmaz
      var cd = P.pcd || {}, tried = P.tried || {}, free = function (k) { return cd[k] === undefined || s.t >= cd[k]; };
      if (free('econ') && !(P.keep && P.keep.econ && P.fisc > T.fisc * 0.5)) A.progStart(s, 'econ');
      else if (free('fp') && tried.econ && u.defense > T.defMin && u.deficit > 0.05 && !A.inward(s)) A.progStart(s, 'fp');
    }
  };
  // Oyuncunun gördüğü: yasalar ve sonuçları haberlerden, ihtimaller KGB'nin Washington istasyonundan
  A.progView = function (s) {
    var P = s.uspol; if (!P) return null; var G = P.prog, L = CW.USGoals ? CW.USGoals.seen(s) : 0, T = TR(), out = [];
    if (G) out.push(A.PROGS[G.k].name + ': ' + (G.st === 'bill' ? 'Kongre\'de, oylama ' + CW.dateStr(G.at) : 'uygulamada, bitiş ' + CW.dateStr(G.at + T.run)) + '.' + (L >= 1 ? ' ' + A.PROGS[G.k].cost + ' ' + A.PROGS[G.k].gain : ''));
    if (G && L >= 2) out.push(G.st === 'bill' ? 'KGB tahmini: geçme ihtimali ' + pct(A.voteOdds(s, G.k)) + '.' : 'KGB tahmini: ' + CW.dateStr(G.at + Math.ceil((s.t - G.at + 1) / T.check) * T.check) + ' tarihindeki ara değerlendirmede çökme ihtimali ' + pct(A.failOdds(s, G.k)) + (G.k === 'econ' && T.failPress * A.pressure(s) >= 0.005 ? '; dış baskımızın payı ' + pct(T.failPress * A.pressure(s)) : '') + '.');
    if (P.fails) out.push('Reddedilen ve çöken programlar güveni aşındırdı: toplumsal gerginlik ' + (P.fails >= 2.5 ? 'belirgin biçimde ' : '') + 'artıyor.');
    if (!G && (P.trouble || 0) >= T.wait) out.push('Washington kriz içinde ama şu an yürüyen bir programı yok.' + (P.pcd && P.pcd.econ > s.t && L >= 1 ? ' Yeni deneme en erken ' + CW.dateStr(P.pcd.econ) + '.' : ''));
    if (P.keep && P.keep.econ && (P.fisc || 0) > 0) out.push('İstikrar programı ' + CW.dateStr(P.keep.econ) + ' tarihinde tamamlandı; etkisi sürüyor.');
    if (!G && A.inward(s)) out.push('Dış taahhütler sınırlı tutuluyor.');
    return out.length ? out : null;
  };
  A.midterm = function (s) {
    var P = s.uspol, u = s.us, other = u.party === 'R' ? 'D' : 'R';
    var pLose = CW.clamp(0.35 + (0.5 - u.approval) * 1.2 + P.scandal * 0.4, 0.05, 0.95);
    var before = P.house;
    P.house = CW.rng(s) < pLose ? other : u.party;
    if (CW.rng(s) < pLose * 0.7) P.senate = other; else if (CW.rng(s) < 0.5) P.senate = u.party;
    var pn = function (p) { return p === 'R' ? 'Cumhuriyetçiler' : 'Demokratlar'; };
    CW.news(s, 'ABD ara seçimleri: Temsilciler Meclisi\'nde ' + pn(P.house) + ' çoğunlukta' + (before !== P.house ? ' (el değiştirdi)' : ''), { su: 'Amerikan seçmeni hükümet politikasından memnun değil.', west: 'Kongre\'de güç dengesi ' + (P.house === u.party ? 'başkanı destekliyor.' : 'başkanı zorlayacak.'), nam: null }, 1, 'world');
    if (P.house !== u.party) u.approval = Math.max(0.05, u.approval - 0.01);
  };
  A.scandal = function (s) {
    var u = s.us, P = s.uspol;
    P.scandal = 1; u.approval = Math.max(0.05, u.approval - 0.12); u.conf = Math.max(0, (u.conf || 0.8) - 0.05);
    CW.hist(s, 'ABD\'de siyasi skandal: ' + u.presName + ' yönetimi soruşturma altında.', 2, 'world');
    CW.news(s, 'Washington\'da skandal: Kongre soruşturma başlattı', { su: 'Burjuva demokrasisinin çürümüşlüğü bir kez daha ortaya çıktı.', west: 'Basın ve Kongre yürütmeyi denetliyor; kurumlar işliyor.', nam: 'Süper gücün iç krizi dış politikasını felç edebilir.' }, 2, 'world');
    if (u.approval < 0.25 && s.t - u.since > 12) {
      CW.hist(s, u.presName + ' istifa etti; başkan yardımcısı göreve geldi.', 3, 'world');
      u.presName = 'Başkan yardımcısı (' + (u.party === 'R' ? 'Cumhuriyetçi' : 'Demokrat') + ')'; u.pres = 'vp' + s.t; u.hawk = u.hawk * 0.7; u.approval = 0.45;
      CW.Memory.leaderChanged(s, 'USA');
    }
  };
  // U.election bunu kullanır: + görevdeki partiye
  A.electionTilt = function (s) {
    var P = s.uspol; if (!P || !P.signal) return 0;
    var v = P.signal.backfire ? 0.35 : -0.45; // sinyal şahin görevliye karşı; deşifre olursa tersine işler
    return s.us.hawk > 0.15 ? v : -v * 0.6;
  };

  // ---------- Sovyet eylemleri ----------
  A.OPS = {
    peace: { name: 'Barış hareketine destek', desc: 'Dünya Barış Konseyi kanalıyla nükleer silah karşıtı ve savaş karşıtı gruplara kaynak. Barış hareketi ve yıpranma artar; Kongre yumuşar.', cost: 40, cd: 12, risk: 0.12 },
    disinfo: { name: 'Dezenformasyon kampanyası', desc: 'Yönetim hakkında sahte belge ve söylentiler. Başkanın onayı düşer, skandal riski artar.', cost: 25, cd: 12, risk: 0.18 },
    election: { name: 'Seçim sinyali', desc: 'Başkanlık seçimi öncesi yumuşamaya açık adayı öne çıkaran jestler ve açıklamalar. Yalnızca seçimden önceki 12 ayda. Deşifre olursa şahin adaya yarar.', cost: 30, cd: 24, risk: 0.25 },
    civil: { name: 'Sivil haklar propagandası', desc: 'Amerikan ırk ayrımcılığını Üçüncü Dünya\'ya duyur. Afrika ve Asya\'da ABD\'nin itibarı düşer, sivil haklar hareketi ilgi görür. 1955–1975.', cost: 15, cd: 12, risk: 0.06 }
  };
  A.can = function (s, k) {
    A.init(s); var O = A.OPS[k], P = s.uspol, y = yr(s), m = CW.monthOf(s.t); if (!O) return 'Bilinmeyen eylem';
    if (P.cd[k] !== undefined && s.t < P.cd[k]) return (P.cd[k] - s.t) + ' ay sonra yeniden yapılabilir';
    if (s.econ.reserves < O.cost) return 'Yetersiz döviz (' + O.cost + ' milyon $)';
    if (k === 'election' && !((y % 4 === 0 && m <= 10) || (y % 4 === 3 && m >= 11))) return 'Başkanlık seçimine 12 aydan fazla var';
    if (k === 'civil' && (y < 1955 || y > 1975)) return 'Yalnızca 1955–1975 arası etkili';
    return null;
  };
  A.risk = function (s, k) { return CW.clamp(A.OPS[k].risk * (1.4 - (s.intel.q || 0.3)), 0.02, 0.5); };
  A.act = function (s, k) {
    var why = A.can(s, k); if (why) return CW.fail(why);
    var O = A.OPS[k], P = s.uspol, u = s.us;
    s.econ.reserves -= O.cost; P.cd[k] = s.t + O.cd;
    var exposed = CW.chance(s, A.risk(s, k));
    if (k === 'peace') { P.peaceBoost = (P.peaceBoost || 0) + 0.12; u.weariness = Math.min(1, u.weariness + 0.02); }
    if (k === 'disinfo') { u.approval = Math.max(0.05, u.approval - 0.03); u.unrest = Math.min(1, u.unrest + 0.02); P.dirt += 0.6; }
    if (k === 'election') P.signal = { t: s.t, backfire: exposed };
    if (k === 'civil') { P.civBoost = (P.civBoost || 0) + 0.08; s.culture.soft += 2; Object.values(s.countries).forEach(function (c) { if (c.alive && c.region === 'africa' && s.rel[c.id]) CW.remember(s, c.id, 'USA', 'snub', -2, 'Amerika\'da ırk ayrımcılığı'); }); }
    if (exposed) {
      P.exposed++; u.hawk = Math.min(0.9, u.hawk + 0.06); CW.tens(s, 2); P.hawkC = Math.min(1, P.hawkC + 0.05);
      CW.remember(s, 'USA', 'SU', 'subversion', -6, O.name + ' deşifre oldu');
      if (k === 'peace') P.peaceBoost *= 0.5;
      CW.news(s, 'FBI: Sovyet ' + O.name.toLocaleLowerCase('tr') + ' ortaya çıkarıldı', { su: 'Amerikan istihbaratı yine düzmece bir "Kızıl tehlike" kampanyası yürütüyor.', west: 'Moskova\'nın Amerikan iç siyasetine müdahalesi belgelendi.', nam: null }, 2, 'world');
      CW.note(s, 'intel', 'Operasyon deşifre oldu: ' + O.name, 'Washington şahinleşti; Kongre sertleşiyor. KGB\'nin Amerika ağındaki zayıflık giderilmeli (istihbarat kalitesi deşifre riskini düşürür).', 'country:USA', true);
      return CW.ok(O.name + ' yapıldı ama deşifre oldu.');
    }
    return CW.ok(O.name + ' yürütüldü.');
  };
  A.summary = function (s) {
    A.init(s); var P = s.uspol, pn = function (p) { return p === 'R' ? 'Cumhuriyetçi' : 'Demokrat'; };
    return { house: pn(P.house), senate: pn(P.senate), hawkC: P.hawkC, civil: P.civil, peace: P.peace, syndrome: P.syndrome, scandal: P.scandal, exposed: P.exposed, signal: !!P.signal };
  };
})();
