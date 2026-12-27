// V0.7: Gerçek aktörler.
//  - Uydu ülkeler (Polonya, Macaristan, Çekoslovakya, Doğu Almanya, Romanya, Bulgaristan, Arnavutluk): her birinin
//    çizgisi (sert / reformcu / ulusal komünist), halk havası ve Batı'ya döviz borcu vardır. Hava düşerse sistemik
//    bir kriz doğar: reform hareketi, grevler ya da ulusal çizgi. Senaryolu krizlerle (Polonya Ekimi, Macaristan,
//    Prag Baharı) aynı ülkede 5 yıl içinde çakışmaz.
//  - Büyük aktörlerin gündemi (Fransa, Batı Almanya, İngiltere, İtalya, Japonya, Kanada, Meksika, Küba, Romanya):
//    tarihsel eğilime ve duruma bağlı teklifler. Tarih zorlanmaz: koşul yoksa teklif gelmez.
//  - Ülkeler arası anlaşmalar ve ittifak içi anlaşmazlıklar (Élysée, Kıbrıs, Japonya–Çin, Varşova Antlaşması,
//    Camp David). NATO ve Varşova Paktı uyumu kalıcı kaymalarla (o.cohOff) izlenir.
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var P = CW.Powers = {};
  var def = function (d) { CW.Events.DEFS[d.id] = d; };
  var no = function () { return false; };
  var yr = function (s) { return CW.year(s.t); };
  var alive = function (s, id) { return !!(s.countries[id] && s.countries[id].alive); };
  var rem = function (s, id, kind, mag, txt) { if (alive(s, id)) CW.remember(s, id, 'SU', kind, mag, txt); };
  var coh = function (s, org, d) { var o = s.orgs[org]; if (o && o.active) { o.cohOff = CW.clamp((o.cohOff || 0) + d, -0.4, 0.2); o.cohesion = CW.clamp(o.cohesion + d, 0, 1); } };

  var cohEast = function (s, d) { coh(s, s.orgs.WARSAW && s.orgs.WARSAW.active ? 'WARSAW' : 'COMECON', d); };
  P.SATS = ['POL', 'HUN', 'CSK', 'DDR', 'ROU', 'BGR', 'ALB'];
  P.LINE = { hard: 'Sert çizgi', reform: 'Reformcu', national: 'Ulusal komünist' };
  // Batı yayınlarına ve Batı'ya açıklık (bilgi akışı çarpanı)
  var EXPO = { DDR: 1.2, CSK: 1, HUN: 1, POL: 1, ROU: 0.6, BGR: 0.5, ALB: 0.3 };
  // Senaryolu krizler (aynı ülkede 5 yıl çakışmaz)
  var NATID = { POL: -7, HUN: -3, CSK: -2, DDR: -3, ROU: 0, BGR: 4, ALB: 2 }; // ulusal kimlik, kilise, Batı ile bağ
  var SCRIPT = P.SCRIPT = { POL: 'poland_october', HUN: 'hungary_crisis', CSK: 'prague' };

  P.ACTORS = ['GBR', 'FRA', 'BRD', 'ITA', 'JPN', 'CAN', 'MEX', 'CUB', 'CHN', 'YUG', 'POL', 'HUN', 'CSK', 'DDR', 'ROU', 'BGR'];

  P.init = function (s) {
    if (!s.sats) s.sats = {};
    P.SATS.forEach(function (id) {
      var c = s.countries[id]; if (!c || s.sats[id]) return;
      s.sats[id] = { lt: 'hard', mood: 52 + (c.stab - 0.55) * 30, wdebt: 0, last: -999 };
    });
    if (!s.powers) s.powers = { done: {}, deals: [], cub: 0 };
  };
  // V0.10.3: senaryolu olayların (Polonya, Macaristan, Prag) sonucu ülkenin çizgisine işlenir
  P.setLine = function (s, id, lt) { if (P.isSat(s, id) && P.LINE[lt]) s.sats[id].lt = lt; };
  P.isSat = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && c.suStatus === 'satellite' && s.sats && s.sats[id]); };

  // ---------- Uydu ülkeler ----------
  P.satTarget = function (s, id) {
    var c = s.countries[id], S = s.sats[id], y = yr(s), parts = [];
    var add = function (lbl, v) { if (Math.abs(v) >= 0.5) parts.push([lbl, v]); return v; };
    var t = 50 + (NATID[id] || 0);
    t += add('Moskova\'ya güven', CW.clamp(s.rel[id].SU.trust * 0.12, -8, 8));
    t += add('Sovyet yardımı ve ucuz enerji', Math.min(8, (c.dep || 0) * 0.06) - (s.flags.alliedEnergyCut ? 6 : 0));
    var info = CW.USPol ? CW.USPol.flow(s) : 0.3;
    t += add('Batı yayınları', -14 * info * (EXPO[id] || 0.7));
    t += add('Çizgi', S.lt === 'reform' ? 6 : S.lt === 'national' ? 8 : 0);
    if (CW.Line) t += add('Moskova ile çizgi uyumu', CW.Line.moodTerm(s, id)); // V0.10.3
    if (y >= 1975) t += add('Batı ile tüketim farkı', -Math.min(8, (y - 1975) * 0.5));
    t += add('Batı kredileri', S.wdebt > 0 ? (S.wdebt < 0.2 && y < 1981 ? 5 : -40 * Math.max(0, S.wdebt - 0.1)) : 0);
    t += add('Moskova\'nın zayıflığı', -0.35 * (s.flags.erosion || 0) - ((s.flags.secessions || 0) * 2));
    t += add('Sovyet modelinin çekiciliği', (s.culture.soft - 45) * 0.15);
    if (s.laws.press >= 3) t += add('Moskova\'da açıklık (glasnost)', S.lt === 'hard' ? -6 : 3);
    if (S.crushed && s.t - S.crushed < 120) t += add('Ezilmiş ayaklanmanın sessizliği', 8);
    if (CW.Polity && c.pol) t += add('Toplumsal güç odaklarının hoşnutsuzluğu', -Math.min(12, CW.Polity.discontent(s, c).v * 60)); // V0.9 (§7.10)
    return { t: CW.clamp(t, 0, 100), parts: parts };
  };
  P.monthSats = function (s) {
    var y = yr(s);
    P.SATS.forEach(function (id) {
      var S = s.sats[id]; if (!S) return;
      if (!P.isSat(s, id)) return;
      var c = s.countries[id];
      // Batı kredileri (1970 sonrası yumuşama; Polonya, Macaristan, Romanya, Doğu Almanya)
      if (y >= 1970 && y < 1981 && ['POL', 'HUN', 'ROU', 'DDR'].indexOf(id) >= 0 && S.mood < 60 && (s.us.doctrine === 'detente' || s.flags.ostpolitik !== undefined)) S.wdebt = Math.min(0.45, S.wdebt + 0.0025);
      if (y >= 1981) S.wdebt = Math.max(0, S.wdebt - (id === 'ROU' ? 0.004 : 0.0008)); // Romanya borcunu kemer sıkarak öder
      var T = P.satTarget(s, id);
      S.mood += (T.t - S.mood) * 0.04 + CW.gauss(s) * 0.4;
      S.mood = CW.clamp(S.mood, 0, 100);
      c.stab = CW.clamp(c.stab + (0.3 + S.mood / 200 - c.stab) * 0.01, 0.05, 0.95);
      if (S.lt === 'national') { c.flags.indepLine = 1; if (s.t % 6 === 0) cohEast(s, -0.002); }
      // Kriz
      var scr = SCRIPT[id], lastScr = scr ? s.events['last_' + scr] : undefined;
      if (S.mood < 36 && s.t - S.last > 60 && !(CW.Bloc && CW.Bloc.active(s)) && (lastScr === undefined || s.t - lastScr > 60) && !s.decisions.some(function (d) { return d.ev === 'sat_crisis'; }) && CW.chance(s, 0.08)) {
        var dk = CW.Polity && c.pol ? CW.Polity.discontent(s, c).k : null; // V0.9: krizin türünü en hoşnutsuz güçlü odak belirler
        var kind = S.wdebt > 0.18 ? 'strikes' : dk === 'rel' || dk === 'nat' ? 'national' : dk === 'reform' || dk === 'stu' ? 'reform' : S.lt === 'reform' ? 'reform' : y >= 1975 ? 'strikes' : 'national'; // borç krizi önce gelir
        S.last = s.t; CW.Events.queue(s, 'sat_crisis', { cid: id, kind: kind });
      }
    });
  };
  var KIND = {
    reform: { name: 'reform hareketi', text: 'Parti içindeki reformcular sansürün kaldırılmasını, çok adaylı seçimleri ve ekonomik özerkliği istiyor; hareket parti denetiminin dışına taşıyor.' },
    strikes: { name: 'grev dalgası', text: 'Fiyat artışlarına ve kıtlığa karşı tersanelerde ve madenlerde grevler başladı; işçiler bağımsız sendika kuruyor.' },
    national: { name: 'ulusal çizgi', text: 'Yönetim Moskova\'nın ekonomik uzmanlaşma planını reddediyor ve dış politikada kendi yolunu çizmek istiyor; halk bunu destekliyor.' }
  };
  def({ id: 'sat_crisis', cat: 'diplomacy', critical: true, repeat: true, defIdx: 2, title: 'Uydu ülkede kriz', cond: no,
    text: function (s, x) {
      var c = s.countries[x.cid], S = s.sats[x.cid], K = KIND[x.kind] || KIND.strikes;
      return CW.ek(c.name, 'de') + ' ' + K.name + '. ' + K.text + ' Halk havası ' + CW.fmt(S.mood) + '/100' + (S.wdebt > 0.05 ? '; Batı\'ya döviz borcu GSYH\'nin %' + CW.ek(CW.fmt(S.wdebt * 100), 'si') : '') + '. Yönetim Moskova\'nın tavrını bekliyor.';
    },
    opts: function (s, x) {
      var c = s.countries[x.cid], S = s.sats[x.cid], cost = Math.round(250 + c.gdp * 6);
      return [
        { t: 'Tavizler: ucuz enerji, kredi ve fiyat sübvansiyonu (' + cost + ' milyon $)', later: 'Reform ertelenir: etkisi sönünce daha büyük bir yardım talebi doğabilir.', ok: function (s2) { return s2.econ.reserves >= cost ? null : 'Yetersiz döviz'; },
          eff: function (s2) { s2.econ.reserves -= cost; S.mood = Math.min(100, S.mood + 20); c.dep = (c.dep || 0) + 6; rem(s2, c.id, 'aid', 6, 'Moskova krizde yardım etti'); CW.Conseq.add(s2, 'satAid', c.id); CW.hist(s2, CW.ek(c.name, 'deki') + ' kriz Sovyet yardımıyla yatıştırıldı.', 2, 'diplomacy'); } },
        { t: x.kind === 'national' ? 'Ulusal çizgiyi kabul et (Varşova Paktı uyumu azalır)' : 'Yerel reformlara izin ver (sınırlı)', eff: function (s2) {
          S.lt = x.kind === 'national' ? 'national' : 'reform'; S.mood = Math.min(100, S.mood + 22); cohEast(s2, -0.05);
          if (CW.Bloc) CW.Bloc.spill(s2, x.kind === 'national' ? 'trade' : 'reform', c.id, 'give'); // V0.10: örnek yayılır
          CW.Politics.factionShock(s2, { hard: -4, reform: 3 }); rem(s2, c.id, 'visit', 5, 'Moskova kendi yolumuza saygı gösterdi');
          CW.hist(s2, c.name + ' ' + (S.lt === 'national' ? 'ulusal komünist bir çizgiye geçti' : 'sınırlı reformlara başladı') + '; Moskova müdahale etmedi.', 2, 'diplomacy'); } },
        { t: 'Yerel güçlerle sıkıyönetim (Sovyet askeri girmez)', later: 'Talepler karşılanmadan susturulur: korku dağılınca hareket daha büyük dönebilir.', eff: function (s2) {
          if (CW.chance(s2, S.lt === 'reform' ? 0.55 : 0.75)) { S.mood = Math.min(100, S.mood + 10); S.lt = 'hard'; S.crushed = s2.t; CW.Conseq.add(s2, 'satCrush', c.id); s2.culture.soft -= 3; rem(s2, 'USA', 'repression', -3, CW.ek(c.name, 'de') + ' sıkıyönetim'); CW.hist(s2, CW.ek(c.name, 'de') + ' sıkıyönetim ilan edildi; hareket bastırıldı.', 2, 'diplomacy'); }
          else { S.mood = Math.max(0, S.mood - 8); S.last = s2.t - 48; s2.culture.soft -= 2; CW.hist(s2, CW.ek(c.name, 'de') + ' sıkıyönetim tutmadı; huzursuzluk sürüyor.', 2, 'diplomacy'); CW.note(s2, 'diplomacy', c.name + ': sıkıyönetim başarısız', 'Kriz bir yıl içinde yeniden alevlenebilir.', 'country:' + c.id, true); } } },
        { t: 'Askerî müdahale (Sovyet ve müttefik birlikleri)', danger: true, later: 'Korku uzun sürer, ama halk unutmaz: ileride daha büyük bir kriz doğabilir.', eff: function (s2) {
          var wp = s2.orgs.WARSAW && s2.orgs.WARSAW.active ? 'Varşova Paktı birlikleri' : 'Sovyet birlikleri';
          S.mood = 45; S.lt = 'hard'; S.crushed = s2.t; CW.Conseq.add(s2, 'satCrush', c.id, { hard: 1 }); if (CW.Bloc) CW.Bloc.spill(s2, 'reform', c.id, 'force'); CW.tens(s2, 6); s2.culture.soft -= 10; s2.culture.cred = Math.max(0, s2.culture.cred - 0.05); s2.us.hawk = Math.min(0.9, s2.us.hawk + 0.05);
          s2.counters.interventions = (s2.counters.interventions || 0) + 1; cohEast(s2, -0.03);
          ['FRA', 'ITA', 'GBR', 'BRD', 'YUG', 'CHN', 'IND'].forEach(function (id) { rem(s2, id, 'intervention', -6, CW.ek(c.name, 'e') + ' Sovyet müdahalesi'); });
          CW.Politics.factionShock(s2, { hard: 4, mil: 2, reform: -6 });
          CW.hist(s2, wp + ' ' + CW.ek(c.name, 'e') + ' girdi.', 3, 'diplomacy');
          CW.news(s2, 'Sovyet tankları ' + CW.ek(c.name, 'de'), { su: 'Kardeş ülkenin talebi üzerine sosyalizmin kazanımları korundu.', west: CW.ek(c.name, 'deki') + ' halk hareketi tanklarla ezildi.', nam: 'Bloklar kendi bölgelerinde zor kullanıyor.' }, 3, 'diplomacy'); } }
      ];
    } });

  // ---------- Büyük aktörlerin gündemi ----------
  P.AGENDA = [
    { id: 'gbr_trade', who: 'GBR', p: 0.03, cond: function (s) { return yr(s) >= 1957 && yr(s) <= 1964 && s.tension < 72 && !s.crisis; } },
    { id: 'jpn_kuril', who: 'JPN', p: 0.05, cond: function (s) { return yr(s) >= 1955 && yr(s) <= 1962 && s.tension < 75; } },
    { id: 'fra_gaulle', who: 'FRA', p: 0.15, cond: function (s) { var f = s.us.flags && s.us.flags.franceStrain; return f !== undefined && s.t - f < 36 && s.countries.FRA.gov === 'democracy' && s.tension < 75; } },
    { id: 'rou_line', who: 'ROU', p: 0.04, cond: function (s) { return yr(s) >= 1962 && yr(s) <= 1970 && P.isSat(s, 'ROU') && s.sats.ROU.lt === 'hard' && s.china && ['split', 'rival', 'opening'].indexOf(s.china.strat) >= 0; } },
    { id: 'cub_export', who: 'CUB', p: 0.05, cond: function (s) { return yr(s) >= 1963 && yr(s) <= 1972 && s.countries.CUB.gov === 'communist' && CW.orient(s, 'CUB') > 0.2; } },
    { id: 'mex_line', who: 'MEX', p: 0.03, cond: function (s) { return yr(s) >= 1960 && yr(s) <= 1976 && s.countries.CUB.gov === 'communist' && s.countries.MEX.gov !== 'communist'; } },
    { id: 'brd_ostpolitik', who: 'BRD', p: 0.05, cond: function (s) { return yr(s) >= 1968 && yr(s) <= 1980 && s.tension < 66 && !s.crisis && s.countries.BRD.gov === 'democracy'; } },
    { id: 'jpn_siberia', who: 'JPN', p: 0.04, cond: function (s) { return yr(s) >= 1972 && yr(s) <= 1985 && s.rel.JPN.SU.trust > -25; } },
    { id: 'ita_pci', who: 'ITA', p: 0.05, cond: function (s) { return yr(s) >= 1974 && yr(s) <= 1982 && s.countries.ITA.gov === 'democracy'; } }
  ];
  P.monthAgenda = function (s) {
    var D = s.powers.done;
    P.AGENDA.forEach(function (a) {
      if (D[a.id] !== undefined || !alive(s, a.who)) return;
      if (a.cond(s) && CW.chance(s, a.p)) { D[a.id] = s.t; CW.Events.queue(s, a.id); }
    });
    // Tekrarlayan teklifler
    var e = s.econ;
    if (alive(s, 'CAN') && e.foodBal < 0.96 && yr(s) >= 1955 && (s.powers.canT === undefined || s.t - s.powers.canT > 60) && CW.chance(s, 0.1)) { s.powers.canT = s.t; CW.Events.queue(s, 'can_grain'); }
    if (alive(s, 'CUB') && s.countries.CUB.gov === 'communist' && CW.orient(s, 'CUB') > 0.25 && (s.powers.cubT === undefined || s.t - s.powers.cubT > 60) && CW.chance(s, 0.06)) { s.powers.cubT = s.t; CW.Events.queue(s, 'cub_subsidy'); }
    if (s.powers.cub && (!alive(s, 'CUB') || s.countries.CUB.gov !== 'communist')) s.powers.cub = 0;
  };
  // Dış maliyet (bütçede "Müttefikler ve dış yardım" kalemine eklenir)
  P.extCost = function (s) { return s.powers ? (s.powers.cub || 0) * s.econ.P : 0; };
  P.grainMult = function (s) { return s.powers && s.powers.canDeal !== undefined && s.t - s.powers.canDeal < 36 ? 0.85 : 1; };

  def({ id: 'gbr_trade', cat: 'diplomacy', critical: false, once: true, defIdx: 0, title: 'Londra\'dan ziyaret: ticaret ve Berlin', cond: no,
    text: 'İngiliz başbakanı Moskova\'yı ziyaret etmek istiyor. Londra imparatorluğun tasfiyesiyle uğraşırken ticareti canlandırmak ve Berlin konusunda gerilimi azaltmak istiyor; Washington\'dan bağımsız görünmek de iç siyasette işine yarıyor.',
    opts: [
      { t: 'Kabul et: ticaret anlaşması ve kültür değişimi', eff: function (s) { rem(s, 'GBR', 'visit', 8, 'Moskova ziyareti'); s.rel.GBR.SU.econ = Math.min(100, s.rel.GBR.SU.econ + 10); s.econ.reserves += 200; CW.tens(s, -(2)); coh(s, 'NATO', -0.02); CW.hist(s, 'İngiltere ile ticaret anlaşması imzalandı.', 1, 'diplomacy'); } },
      { t: 'Ziyareti Berlin\'de taviz koparmak için kullan', eff: function (s) { if (CW.chance(s, 0.3)) { CW.tens(s, -(3)); rem(s, 'GBR', 'visit', 3, 'Berlin görüşmesi'); CW.hist(s, 'Londra Berlin konusunda esneklik gösterdi.', 1, 'diplomacy'); } else { rem(s, 'GBR', 'snub', -4, 'Moskova Berlin\'de dayattı'); CW.tens(s, 2); } } },
      { t: 'Reddet', eff: function (s) { rem(s, 'GBR', 'snub', -3, 'Ziyaret reddedildi'); } }
    ] });
  def({ id: 'jpn_kuril', cat: 'diplomacy', critical: false, once: true, defIdx: 1, title: 'Japonya ile barış: Kuril Adaları', cond: no,
    text: 'Tokyo savaşı resmen bitirecek bir barış antlaşması ve diplomatik ilişki istiyor. Japonlar dört güney Kuril adasını talep ediyor; Dışişleri en küçük iki adanın (Şikotan ve Habomai) iadesiyle uzlaşma olabileceğini düşünüyor. Ordu her tavize karşı.',
    opts: [
      { t: 'Barış antlaşması: iki küçük adayı iade et', eff: function (s) { s.flags.kuril = 'two'; rem(s, 'JPN', 'treaty', 15, 'Barış antlaşması ve iki adanın iadesi'); s.rel.JPN.SU.econ = Math.min(100, s.rel.JPN.SU.econ + 15); CW.remember(s, 'JPN', 'USA', 'snub', -4, 'Moskova ile ayrı barış'); CW.Politics.factionShock(s, { mil: -5, techno: 2 }); coh(s, 'ANZUS', -0.01); CW.hist(s, 'SSCB ve Japonya barış antlaşması imzaladı; Şikotan ve Habomai iade edildi.', 2, 'diplomacy'); } },
      { t: 'Ortak bildiri: diplomatik ilişki kur, toprak meselesini ertele', eff: function (s) { s.flags.kuril = 'defer'; rem(s, 'JPN', 'treaty', 6, 'Diplomatik ilişki kuruldu'); s.rel.JPN.SU.econ = Math.min(100, s.rel.JPN.SU.econ + 6); CW.hist(s, 'SSCB ile Japonya diplomatik ilişki kurdu; Kuril meselesi açık kaldı.', 1, 'diplomacy'); } },
      { t: 'Hiçbir toprak konuşulmaz', eff: function (s) { rem(s, 'JPN', 'snub', -6, 'Moskova Kuril meselesini reddetti'); CW.Politics.factionShock(s, { mil: 2 }); } }
    ] });
  def({ id: 'fra_gaulle', cat: 'diplomacy', critical: false, once: true, defIdx: 0, title: 'Paris NATO komutasından çekiliyor', cond: no,
    eff0: function (s) { coh(s, 'NATO', -0.1); s.flags.fraOut = s.t; var F = s.countries.FRA; F.bases = F.bases.filter(function (b) { return b !== 'USA'; }); s.rel.FRA.USA.mil = Math.max(0, s.rel.FRA.USA.mil - 20); },
    text: 'NATO\'nun entegre askerî komutasından çekilen Fransa, topraklarındaki yabancı askerî varlığı sona erdiriyor; ittifak üyeliği sürüyor. Paris "Atlantik\'ten Urallara Avrupa" söylemiyle Moskova\'ya resmî ziyaret de öneriyor. Paris uzay, renkli televizyon ve sanayi işbirliği istiyor; ama Batı\'dan kopmayacak.',
    opts: [
      { t: 'Ziyareti kabul et: bilim, uzay ve sanayi işbirliği', eff: function (s) { rem(s, 'FRA', 'visit', 12, 'Moskova ile özel ilişki'); s.rel.FRA.SU.econ = Math.min(100, s.rel.FRA.SU.econ + 12); s.econ.tfp *= 1.002; CW.tens(s, -(3)); CW.hist(s, 'Fransa ile bilim ve sanayi işbirliği anlaşması imzalandı.', 2, 'diplomacy'); } },
      { t: 'Daha ileri git: Avrupa güvenlik konferansı öner', eff: function (s) { if (CW.chance(s, 0.45)) { coh(s, 'NATO', -0.05); rem(s, 'FRA', 'visit', 8, 'Avrupa güvenlik konferansı önerisi'); CW.tens(s, -(4)); CW.hist(s, 'Paris Avrupa güvenlik konferansı fikrini sıcak karşıladı.', 2, 'diplomacy'); } else { rem(s, 'FRA', 'snub', -3, 'Moskova Fransa\'yı Batı\'dan koparmaya çalıştı'); s.us.hawk = Math.min(0.9, s.us.hawk + 0.02); } } },
      { t: 'Mesafeli kal', eff: function () { } }
    ] });
  def({ id: 'rou_line', cat: 'diplomacy', critical: false, once: true, defIdx: 0, title: 'Bükreş kendi yolunu çiziyor', cond: no,
    text: 'Romanya yönetimi COMECON\'un kendisine tarım ve hammadde rolü biçen uzmanlaşma planını reddetti ve Çin–Sovyet anlaşmazlığında tarafsız kalacağını açıkladı. Batı ile ticaretini artırıyor ama tek parti yönetiminden taviz vermiyor.',
    opts: [
      { t: 'Kabul et: Bükreş Pakt\'ta kalsın, yeter', eff: function (s) { s.sats.ROU.lt = 'national'; s.sats.ROU.mood = Math.min(100, s.sats.ROU.mood + 12); cohEast(s, -0.04); coh(s, 'COMECON', -0.04); CW.hist(s, 'Romanya ulusal komünist çizgiye geçti; Moskova ses çıkarmadı.', 2, 'diplomacy'); } },
      { t: 'Ekonomik baskı: petrol ve kredi akışını kıs', eff: function (s) { if (CW.chance(s, 0.4)) { s.sats.ROU.mood -= 10; CW.hist(s, 'Romanya Moskova\'nın baskısıyla geri adım attı.', 1, 'diplomacy'); } else { s.sats.ROU.lt = 'national'; s.sats.ROU.mood -= 5; cohEast(s, -0.07); rem(s, 'ROU', 'threat', -10, 'Moskova\'nın ekonomik baskısı'); CW.hist(s, 'Romanya baskıya direndi ve Batı\'ya yöneldi.', 2, 'diplomacy'); } } }
    ] });
  def({ id: 'cub_export', cat: 'diplomacy', critical: false, once: true, defIdx: 1, title: 'Havana devrimi ihraç etmek istiyor', cond: no,
    text: 'Küba yönetimi Latin Amerika\'da gerilla hareketlerini desteklemek için silah, para ve eğitim istiyor ("iki, üç, birçok Vietnam"). Latin Amerika komünist partileri buna karşı: silahlı mücadele yasal çalışmalarını yok edecek. Washington çok sert tepki verir.',
    opts: [
      { t: 'Destekle: silah ve eğitim gönder', eff: function (s) { ['BOL', 'COL', 'VEN', 'GTM', 'NIC', 'PER'].forEach(function (id) { var c = s.countries[id]; if (c && c.alive) { c.subv = (c.subv || 0) + 0.1; c.stab = Math.max(0.1, c.stab - 0.04); } }); s.us.hawk = Math.min(0.9, s.us.hawk + 0.05); CW.tens(s, 4); rem(s, 'CUB', 'aid', 8, 'Moskova devrimci mücadeleyi destekledi'); if (alive(s, 'MEX')) rem(s, 'MEX', 'threat', -4, 'Sovyet destekli gerilla'); CW.hist(s, 'Moskova, Küba\'nın Latin Amerika\'daki gerilla stratejisine destek verdi.', 2, 'diplomacy'); } },
      { t: 'Frenle: barış içinde bir arada yaşama ve yasal partiler', eff: function (s) { rem(s, 'CUB', 'snub', -6, 'Moskova devrimi frenledi'); CW.hist(s, 'Moskova, Havana\'yı silahlı mücadeleden caydırmaya çalıştı.', 1, 'diplomacy'); } },
      { t: 'Sessiz kal', eff: function (s) { rem(s, 'CUB', 'snub', -2, 'Moskova sessiz kaldı'); } }
    ] });
  def({ id: 'mex_line', cat: 'diplomacy', critical: false, once: true, defIdx: 0, title: 'Meksika ambargoya katılmıyor', cond: no,
    text: 'Meksika, Amerikan Devletleri Örgütü\'nün Küba\'yı dışlama kararına uymadı ve Havana ile ilişkisini sürdürüyor. Meksika hükümeti iç işlerine karışmama ilkesine bağlı; bağımsız bir dış politika izliyor ama solcu muhalefeti de sıkı denetliyor.',
    opts: [
      { t: 'Kültür ve ticaret anlaşması öner', eff: function (s) { rem(s, 'MEX', 'visit', 6, 'Sovyet kültür ve ticaret anlaşması'); s.rel.MEX.SU.econ = Math.min(100, s.rel.MEX.SU.econ + 8); if (alive(s, 'CUB')) s.countries.CUB.stab = Math.min(0.95, s.countries.CUB.stab + 0.02); } },
      { t: 'Meksika\'daki solcu hareketi gizlice finanse et', eff: function (s) { var c = s.countries.MEX; c.left = Math.min(0.9, c.left + 0.03); if (CW.chance(s, 0.4)) { rem(s, 'MEX', 'subversion', -10, 'Sovyet gizli finansmanı ortaya çıktı'); CW.hist(s, 'Meksika Sovyet diplomatlarını casusluk suçlamasıyla sınır dışı etti.', 1, 'diplomacy'); } } },
      { t: 'Bir şey yapma', eff: function () { } }
    ] });
  def({ id: 'brd_ostpolitik', cat: 'diplomacy', critical: false, once: true, defIdx: 0, title: 'Bonn\'un Doğu politikası: Moskova Antlaşması', cond: no,
    text: 'Batı Alman hükümeti "yakınlaşma yoluyla değişim" politikasıyla Moskova\'ya bir antlaşma öneriyor: savaş sonrası sınırların fiilen tanınması ve güç kullanmama karşılığında Batı Berlin\'e geçiş güvencesi. Alman bankaları doğalgaz boru hattı için uzun vadeli kredi ve boru vermeye hazır. Doğu Berlin, Bonn ile Moskova\'nın kendi başına anlaşmasından rahatsız.',
    opts: [
      { t: 'İmzala: sınırlar tanınır, gaz–boru hattı anlaşması (kredi 1.500 milyon $)', eff: function (s) { s.flags.ostpolitik = s.t; CW.Conseq.west(s); rem(s, 'BRD', 'treaty', 14, 'Moskova Antlaşması'); s.rel.BRD.SU.econ = Math.min(100, s.rel.BRD.SU.econ + 15); s.econ.reserves += 1500; s.econ.debt.push({ id: CW.uid(s, 'd'), kind: 'ext', lender: 'Batı Alman bankaları (boru karşılığı gaz)', principal: 1500, rate: 0.06, term: 144, left: 144 }); CW.tens(s, -(6)); coh(s, 'NATO', -0.03); if (s.sats.DDR) s.sats.DDR.mood -= 6; P.deal(s, 'BRD', 'POL', 12); CW.hist(s, 'SSCB ile Batı Almanya Moskova Antlaşması\'nı imzaladı; gaz–boru hattı anlaşması yapıldı.', 3, 'diplomacy'); } },
      { t: 'Koşul koy: önce Batı Berlin\'de Federal kurumların çekilmesi', eff: function (s) { if (CW.chance(s, 0.35)) { s.flags.ostpolitik = s.t; rem(s, 'BRD', 'treaty', 10, 'Moskova Antlaşması (koşullu)'); CW.tens(s, -(6)); s.rel.BRD.SU.econ = Math.min(100, s.rel.BRD.SU.econ + 10); CW.hist(s, 'Bonn, Berlin\'de taviz vererek Moskova Antlaşması\'nı imzaladı.', 2, 'diplomacy'); } else { rem(s, 'BRD', 'snub', -5, 'Moskova Berlin\'de dayattı'); s.powers.done.brd_ostpolitik = s.t - 999; CW.hist(s, 'Bonn ile görüşmeler Berlin konusunda tıkandı.', 1, 'diplomacy'); } } },
      { t: 'Reddet: Bonn revizyonisttir', eff: function (s) { rem(s, 'BRD', 'snub', -6, 'Moskova Doğu politikasını reddetti'); coh(s, 'NATO', 0.04); } }
    ] });
  def({ id: 'jpn_siberia', cat: 'economy', critical: false, once: true, defIdx: 0, title: 'Japon şirketleri Sibirya\'ya ortak olmak istiyor', cond: no,
    text: function (s) { return 'Japon ticaret şirketleri Sibirya\'da orman, kömür ve doğalgaz projelerine kredi ve makine karşılığı ortak olmak istiyor; ödeme üretimle yapılacak. Tokyo\'nun tek koşulu: ' + (s.flags.kuril === 'two' ? 'barış antlaşmasının ruhuna uygun ilişki.' : 'Kuril meselesinin masada kalması.'); },
    opts: [
      { t: 'Kabul et: ortak Sibirya projeleri (kredi 1.000 milyon $)', eff: function (s) { s.flags.jpnSib = s.t; rem(s, 'JPN', 'treaty', 8, 'Sibirya ortaklığı'); s.rel.JPN.SU.econ = Math.min(100, s.rel.JPN.SU.econ + 12); s.econ.reserves += 1000; s.econ.debt.push({ id: CW.uid(s, 'd'), kind: 'ext', lender: 'Japon ticaret şirketleri (ürün karşılığı)', principal: 1000, rate: 0.055, term: 120, left: 120 }); if (s.reps.R_ESB) s.reps.R_ESB.wealth += 0.03; if (s.reps.R_FEA) s.reps.R_FEA.wealth += 0.04; CW.hist(s, 'Japon şirketleriyle Sibirya kalkınma anlaşmaları imzalandı.', 2, 'economy'); } },
      { t: 'Reddet: Sibirya yabancıya açılmaz', eff: function (s) { rem(s, 'JPN', 'snub', -3, 'Moskova Sibirya ortaklığını reddetti'); CW.Politics.factionShock(s, { hard: 1, techno: -2 }); } }
    ] });
  def({ id: 'ita_pci', cat: 'diplomacy', critical: false, once: true, defIdx: 2, title: 'İtalyan komünistleri: Avrupa komünizmi', cond: no,
    text: 'İtalyan Komünist Partisi oylarının üçte birine ulaştı ve Hristiyan Demokratlarla "tarihî uzlaşma" peşinde. Parti NATO\'yu kabul ettiğini, çoğulculuğa bağlı olduğunu ve Moskova\'nın modelini evrensel görmediğini açıkladı. Fransız ve İspanyol komünistleri de aynı yolda.',
    opts: [
      { t: 'Bağımsız çizgiyi destekle: Batı\'da sol güçlenir, ideolojik birlik zayıflar', eff: function (s) { s.flags.eurocom = 'support'; ['ITA', 'FRA', 'ESP', 'PRT'].forEach(function (id) { if (alive(s, id)) s.countries[id].left = Math.min(0.9, s.countries[id].left + 0.03); }); s.culture.soft += 3; coh(s, 'NATO', -0.03); s.us.hawk = Math.min(0.9, s.us.hawk + 0.02); CW.Politics.factionShock(s, { hard: -5, reform: 4 }); if (s.sats.HUN) s.sats.HUN.mood += 2; if (s.sats.CSK) s.sats.CSK.mood += 2; CW.hist(s, 'Moskova Avrupa komünizmine hoşgörü gösterdi.', 2, 'diplomacy'); } },
      { t: 'Kınayıp parti finansmanını kes', eff: function (s) { s.flags.eurocom = 'condemn'; ['ITA', 'FRA', 'ESP'].forEach(function (id) { if (alive(s, id)) s.countries[id].left = Math.max(0.02, s.countries[id].left - 0.02); }); CW.Politics.factionShock(s, { hard: 3, reform: -3 }); s.culture.soft -= 2; } },
      { t: 'Sessiz kal', eff: function () { } }
    ] });
  def({ id: 'can_grain', cat: 'economy', critical: false, repeat: true, defIdx: 0, title: 'Kanada uzun vadeli tahıl satışı öneriyor', cond: no,
    text: 'Kanada Buğday Kurulu, gıda açığımızı görerek üç yıllık sabit fiyatlı tahıl anlaşması öneriyor. Ottawa ihracat pazarı arıyor; Washington bundan hoşnut değil ama engellemiyor.',
    opts: [
      { t: 'İmzala: 3 yıl boyunca tahıl ithalatı %15 ucuz', eff: function (s) { s.powers.canDeal = s.t; rem(s, 'CAN', 'trade', 5, 'Uzun vadeli tahıl anlaşması'); s.rel.CAN.SU.econ = Math.min(100, s.rel.CAN.SU.econ + 8); } },
      { t: 'Gerek yok', eff: function () { } }
    ] });
  def({ id: 'cub_subsidy', cat: 'diplomacy', critical: false, repeat: true, defIdx: 1, title: 'Havana şeker alımı ve petrol istiyor', cond: no,
    text: function (s) { return 'Küba, şekerini dünya fiyatının üstünde almamızı ve petrolü ucuz vermemizi istiyor; aksi halde ekonomisi çöker ve ABD ambargosu karşısında ayakta kalamaz. Bugünkü yükümüz ' + CW.fmt(s.powers.cub || 0, 2) + ' mlr ₽/yıl.'; },
    opts: [
      { t: 'Tam destek: yılda 0,8 mlr ₽ (bütçede dış yardım)', eff: function (s) { s.powers.cub = 0.8; rem(s, 'CUB', 'aid', 8, 'Sovyet şeker ve petrol desteği'); s.countries.CUB.dep = (s.countries.CUB.dep || 0) + 8; s.countries.CUB.stab = Math.min(0.95, s.countries.CUB.stab + 0.05); } },
      { t: 'Kısmi destek: yılda 0,4 mlr ₽', eff: function (s) { s.powers.cub = 0.4; rem(s, 'CUB', 'aid', 3, 'Sınırlı Sovyet desteği'); } },
      { t: 'Reddet: Küba kendi ayakları üzerinde dursun', eff: function (s) { s.powers.cub = 0; rem(s, 'CUB', 'snub', -10, 'Moskova desteği kesti'); s.countries.CUB.stab = Math.max(0.1, s.countries.CUB.stab - 0.08); } }
    ] });

  // ---------- Ülkeler arası anlaşmalar ve ittifak anlaşmazlıkları ----------
  var pk = function (a, b) { return CW.Diplomacy.pk(a, b); };
  P.deal = function (s, a, b, delay) { s.powers.deals.push({ a: a, b: b, at: s.t + (delay || 0) }); };
  P.monthDeals = function (s) {
    var y = yr(s), D = s.powers.done;
    var once = function (id, cond, fn) { if (D[id] === undefined && cond()) { D[id] = s.t; fn(); } };
    once('elysee', function () { return y >= 1963 && alive(s, 'FRA') && alive(s, 'BRD') && s.countries.FRA.gov === 'democracy' && s.countries.BRD.gov === 'democracy' && (s.pairs[pk('FRA', 'BRD')] || 0) < 50 && CW.orient(s, 'FRA') < 0.2 && CW.chance(s, 0.08); }, function () {
      s.pairs[pk('FRA', 'BRD')] = 0; CW.remember(s, 'FRA', 'BRD', 'treaty', 15, 'Fransız-Alman uzlaşması'); CW.remember(s, 'BRD', 'FRA', 'treaty', 15, 'Fransız-Alman uzlaşması'); coh(s, 'ECSC', 0.05);
      CW.hist(s, 'Fransa ile Batı Almanya Élysée Antlaşması\'nı imzaladı: Avrupa\'nın çekirdeği oluşuyor.', 2, 'world');
      CW.news(s, 'Paris ve Bonn dostluk antlaşması imzaladı', { su: 'Bonn revanşistleri Paris\'te destek arıyor.', west: 'Asırlık düşmanlık sona erdi; Avrupa birliği hızlanıyor.', nam: 'Avrupa kendi ayakları üzerinde durmaya hazırlanıyor.' }, 2, 'world');
    });
    // V0.8.1: haberde anlatılan her şey dünyaya gerçekten uygulanır (çıkarma ve kuzeyin kontrolü, Yunanistan'ın askerî kanattan çekilmesi, ABD silah ambargosu)
    once('cyprus', function () { return y >= 1974 && alive(s, 'GRC') && alive(s, 'TUR') && alive(s, 'CYP') && s.terr.NCY === 'CYP' && CW.isMember(s, 'NATO', 'GRC') && CW.isMember(s, 'NATO', 'TUR') && CW.chance(s, 0.04); }, function () {
      s.pairs[pk('GRC', 'TUR')] = Math.max(s.pairs[pk('GRC', 'TUR')] || 0, 55); s.pairs[pk('CYP', 'TUR')] = Math.max(s.pairs[pk('CYP', 'TUR')] || 0, 60); coh(s, 'NATO', -0.06);
      CW.Military.transfer(s, 'NCY', 'TUR', 'Kıbrıs\'a Türk askerî çıkarması', 'isgal');
      var G = s.countries.GRC, Tk = s.countries.TUR; G.flags.nato_partial = s.t; Tk.flags.usArmsEmbargo = s.t; s.rel.TUR.USA.mil = Math.max(0, s.rel.TUR.USA.mil - 25); s.rel.GRC.USA.mil = Math.max(0, s.rel.GRC.USA.mil - 15);
      CW.remember(s, 'GRC', 'USA', 'snub', -10, 'Washington Kıbrıs\'ta Türkiye\'yi durdurmadı'); CW.remember(s, 'TUR', 'USA', 'embargo', -8, 'ABD silah ambargosu'); CW.remember(s, 'CYP', 'TUR', 'war', -20, 'Türk askerî çıkarması');
      CW.hist(s, 'Kıbrıs krizi: Türkiye adaya asker çıkardı ve kuzeyi denetimine aldı; Yunanistan NATO\'nun askerî kanadından çekildi; ABD Türkiye\'ye silah satışını askıya aldı.', 2, 'world');
      CW.news(s, 'Kıbrıs\'ta savaş: NATO\'nun güney kanadı çatırdıyor', { su: 'Emperyalist ittifak kendi içinde bölünüyor.', west: 'İki müttefik arasında çatışma ittifakı sarsıyor.', nam: 'Kıbrıs halkı büyük güçlerin oyununun kurbanı.' }, 2, 'world');
      CW.note(s, 'diplomacy', 'NATO\'da çatlak: Kıbrıs', 'Yunanistan ve Türkiye\'nin Washington\'a güveni azaldı. İki ülkeyle ilişki için uygun bir an.', 'country:TUR');
    });
    once('jpn_chn', function () { return y >= 1972 && s.flags.usChina !== undefined && alive(s, 'JPN') && alive(s, 'CHN') && s.countries.CHN.gov === 'communist' && CW.chance(s, 0.06); }, function () {
      s.pairs[pk('JPN', 'CHN')] = 0; s.countries.CHN.g += 0.003;
      CW.hist(s, 'Japonya ile Çin diplomatik ilişki kurdu; Japon sermayesi Çin\'e akmaya başladı.', 2, 'world');
      CW.news(s, 'Tokyo ve Pekin ilişkileri normalleştirdi', { su: 'Pekin, Washington\'un Asya\'daki müttefikleriyle uzlaşıyor.', west: 'Asya\'da yeni bir dönem: Japon teknolojisi Çin\'e.', nam: 'Asya\'nın iki devi yakınlaşıyor.' }, 2, 'world');
    });
    once('campdavid', function () { return y >= 1977 && alive(s, 'EGY') && alive(s, 'ISR') && CW.orient(s, 'EGY') < 0.05 && s.countries.EGY.gov !== 'communist' && ((s.pairs[pk('EGY', 'ISR')] || 0) >= 20 || s.wars.some(function (w) { return !w.active && [w.a, w.b].some(function (x) { return x.indexOf('EGY') >= 0; }) && [w.a, w.b].some(function (x) { return x.indexOf('ISR') >= 0; }); })) && s.rel.EGY.USA.trust > 0 && CW.chance(s, 0.03); }, function () {
      s.pairs[pk('EGY', 'ISR')] = 0; CW.remember(s, 'EGY', 'USA', 'aid', 10, 'Camp David ve Amerikan yardımı'); s.us.hegemony = Math.min(1, s.us.hegemony + 0.01);
      if (alive(s, 'SYR')) CW.remember(s, 'SYR', 'EGY', 'snub', -10, 'Mısır\'ın ayrı barışı');
      CW.hist(s, 'Mısır ile İsrail ABD arabuluculuğunda barış yaptı (Camp David).', 2, 'world');
      CW.news(s, 'Camp David: Mısır ve İsrail barış imzaladı', { su: 'Kahire Arap davasını Washington\'a sattı.', west: 'Orta Doğu\'da tarihî barış.', nam: 'Arap dünyası bölündü.' }, 2, 'world');
    });
    // Planlanmış anlaşmalar (ör. Bonn–Varşova)
    s.powers.deals = s.powers.deals.filter(function (d) {
      if (s.t < d.at) return true;
      if (alive(s, d.a) && alive(s, d.b)) {
        s.pairs[pk(d.a, d.b)] = 0;
        if (d.a === 'BRD' && d.b === 'POL') { if (s.sats.POL) s.sats.POL.mood += 5; CW.hist(s, 'Batı Almanya ile Polonya Varşova Antlaşması\'nı imzaladı: Oder–Neisse sınırı tanındı.', 2, 'world'); }
        else CW.hist(s, CW.cname(s, d.a) + ' ile ' + CW.cname(s, d.b) + ' arasında antlaşma imzalandı.', 1, 'world');
      }
      return false;
    });
    // Arnavutluk Çin safında (Çin–Sovyet ayrılığı sonrası)
    once('alb_exit', function () { return P.isSat(s, 'ALB') && s.china && ['split', 'rival'].indexOf(s.china.strat) >= 0 && CW.chance(s, 0.05); }, function () {
      var c = s.countries.ALB; if (CW.Needs) CW.Needs.mark(s, c, 'Moskova\'yı revizyonist bulup Pekin\'in yanında yer aldı'); c.suStatus = 'none'; if (CW.isMember(s, 'WARSAW', 'ALB')) CW.Diplomacy.leaveOrg(s, 'WARSAW', 'ALB'); if (CW.isMember(s, 'COMECON', 'ALB')) CW.Diplomacy.leaveOrg(s, 'COMECON', 'ALB');
      CW.remember(s, 'ALB', 'SU', 'snub', -20, 'Revizyonist Moskova ile kopuş'); s.mapDirty = true;
      CW.hist(s, 'Arnavutluk Çin\'in safına geçti ve Moskova ile bağlarını kopardı.', 2, 'diplomacy');
    });
  };

  // ---------- Gündem metinleri (genel bakış ve ülke dosyası) ----------
  P.agenda = function (s, id) {
    var y = yr(s), c = s.countries[id]; if (!c || !c.alive) return '';
    if (P.isSat(s, id)) { var S = s.sats[id]; return P.LINE[S.lt] + ' yönetim · halk havası ' + CW.fmt(S.mood) + (S.wdebt > 0.05 ? ' · Batı borcu %' + CW.fmt(S.wdebt * 100) : '') + (S.mood < 30 ? ' · kriz riski' : ''); }
    switch (id) {
      case 'GBR': return y < 1963 ? 'İmparatorluğun tasfiyesi; ABD ile özel ilişki' : y < 1973 ? 'Avrupa Ekonomik Topluluğu\'na giriş çabası; sterlin bunalımı' : y < 1979 ? 'Sanayi grevleri ve IMF kredisi' : 'Piyasa reformu; Moskova\'ya sert çizgi';
      case 'FRA': return s.flags.fraOut !== undefined ? 'NATO komutası dışında bağımsız nükleer güç; Moskova ile özel ilişki' : y < 1958 ? 'Sömürge savaşları (Çinhindi, Cezayir); hükümet istikrarsızlığı' : 'Bağımsız nükleer güç ve Avrupa\'nın liderliği';
      case 'BRD': return s.flags.ostpolitik !== undefined ? 'Doğu politikası: yakınlaşma yoluyla değişim' : y < 1963 ? 'Batı\'ya entegrasyon; yeniden silahlanma; DDR\'yi tanımama' : 'Ekonomik mucize; Doğu ile ilişki tartışması';
      case 'ITA': return s.flags.eurocom === 'support' ? 'Komünistler hükümete yakın: tarihî uzlaşma' : y >= 1969 && y < 1985 ? 'Kurşun yılları: siyasi şiddet ve güçlü komünist parti' : 'Ekonomik mucize; Hristiyan Demokrat hükümetler';
      case 'JPN': return s.flags.jpnSib !== undefined ? 'Sibirya ortaklığı; teknoloji ihracatı' : s.flags.kuril ? 'Kuril meselesi ' + (s.flags.kuril === 'two' ? 'kısmen çözüldü' : 'açık') + '; ekonomik büyüme' : 'Barış antlaşması ve Kuril Adaları; ABD güvenlik şemsiyesi';
      case 'CAN': return 'Tahıl ihracatı ve NATO içinde ılımlı çizgi' + (s.powers && s.powers.canDeal !== undefined && s.t - s.powers.canDeal < 36 ? ' · tahıl anlaşmamız sürüyor' : '');
      case 'MEX': return 'İç işlerine karışmama; Küba ile ilişkiyi sürdürme; tek parti hâkimiyeti';
      case 'CUB': return c.gov === 'communist' ? 'Devrimi koruma; ABD ambargosu' + (s.powers && s.powers.cub ? ' · Sovyet desteği ' + CW.fmt(s.powers.cub, 1) + ' mlr ₽/yıl' : '') : 'Şeker ihracatı ve ABD\'ye bağımlılık; isyan riski';
      case 'CHN': return s.china ? CW.Rivals.CHSTRAT[s.china.strat] : '';
      case 'YUG': return 'Bağlantısızlık; işçi öz yönetimi; Moskova\'dan bağımsızlık';
    }
    return '';
  };

  P.month = function (s) {
    P.init(s);
    P.monthSats(s);
    if (s.t % 2 === 0) P.monthAgenda(s);
    P.monthDeals(s);
  };
})();
