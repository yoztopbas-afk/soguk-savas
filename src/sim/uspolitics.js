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
      P.exposed++; u.hawk = Math.min(0.9, u.hawk + 0.06); s.tension += 2; P.hawkC = Math.min(1, P.hawkC + 0.05);
      CW.remember(s, 'USA', 'SU', 'subversion', -6, O.name + ' deşifre oldu');
      if (k === 'peace') P.peaceBoost *= 0.5;
      CW.news(s, 'FBI: Sovyet ' + O.name.toLowerCase() + ' ortaya çıkarıldı', { su: 'Amerikan istihbaratı yine düzmece bir "Kızıl tehlike" kampanyası yürütüyor.', west: 'Moskova\'nın Amerikan iç siyasetine müdahalesi belgelendi.', nam: null }, 2, 'world');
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
