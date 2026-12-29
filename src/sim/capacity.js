// Devletin uygulama kapasitesi (V0.2).
// Eski "siyasi yetki puanı" (her ay yenilenen, işlem yapmak için harcanan mana) kaldırıldı.
// Oyuncu aynı ay içinde istediği kadar geçerli karar alabilir. Gerçek sınırlar şunlardır:
//   - bütçe, döviz ve fiziksel kaynaklar (ilgili modüllerde),
//   - Merkez Komitesi desteği ve hiziplerin tepkileri (politics.js),
//   - karşı tarafın kabulü ve diplomatik güven (diplomacy.js),
//   - devlet aygıtının uygulama kapasitesi (bu modül): aynı anda yürütülen reform, program,
//     proje, müdahale ve entegrasyon bürokrasiyi yükler. Yük kapasiteyi aşarsa işlemler
//     ENGELLENMEZ; uygulama süreleri uzar ve nedeni raporlarda açıklanır.
(function () {
  'use strict';
  var C = CW.Cap = {};

  // Kapasite: devlet kontrolü, yetki devri ayarları, bilgisayar teknolojisi. V0.9 (§16.1, karar A): bakan yeteneği
  // kapasiteyi sayısal olarak değiştirmez (CW.Ministers.CAP_HEADS: 1953 kadrosunun ortalaması, KALİBRASYON).
  C.capacity = function (s) {
    var D = CW.DATA, heads = 0, n = 0, deleg = 0;
    Object.keys(s.inst).forEach(function (k) {
      var I = s.inst[k], h = s.chars[I.head], sk = D.institutions[k] ? D.institutions[k].skill : 'adm';
      deleg += I.autonomy === 2 ? 0.8 : I.autonomy === 0 ? -0.4 : 0;
    });
    var avg = CW.Ministers ? CW.Ministers.CAP_HEADS : 7;
    var cap = 8 + avg * 0.9 + (s.control - 50) / 12 + deleg + (s.sci.lvl.computing || 0) * 0.6 - (s.unrest || 0) / 25 + (s.laws.planning >= 2 ? 1 : 0);
    return CW.round(CW.clamp(cap, 6, 30), 1);
  };

  // Devam eden işlerin listesi (gerekçeli). V0.10: diplomasi (yardım, kredi, teknoloji, kuruluş yönetimi) aygıtı yüklemez;
  // onu döviz, karşı tarafın çıkarı, rakiplerin tepkisi ve kararların sonuçları (consequence.js) sınırlar.
  C.items = function (s) {
    var it = [], D = CW.DATA;
    s.pendingLaws.forEach(function (p) { it.push({ k: 'law', label: 'Yasa uygulaması: ' + D.laws[p.law].name, load: p.forced ? 2.5 : 1.5 }); });
    (s.econ.programs || []).forEach(function (p) { var d = CW.Economy.PROG[p.id]; it.push({ k: 'prog', label: 'Devlet programı: ' + (d ? d.name : p.id), load: 2 }); });
    ((s.econ.treasuryUse||{}).projects||[]).forEach(function(p){it.push({k:'treasury',label:'Fonlanmış hazine programı: '+CW.Economy.TREASURY_NAMES[p.kind],load:CW.TUNE.treasury.projectLoad});});
    s.sci.active.forEach(function (p) { var d = CW.Science.def(p.id); it.push({ k: 'sci', label: 'Bilimsel proje: ' + (d ? d.name : p.id), load: 1 }); });
    s.wars.forEach(function (w) { if (!w.active) return; var direct = w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0; var lv = direct ? 6 : (w.suLevel || 0); if (lv >= 3) it.push({ k: 'war', label: 'Askerî taahhüt: ' + w.name, load: lv - 2 }); });
    var repInv = CW.sum(Object.values(s.reps), function (r) { return r.status === 'member' ? r.invest : 0; });
    if (repInv) it.push({ k: 'rep', label: 'Bölgesel yatırım programları', load: CW.round(repInv * 0.2, 1) });
    Object.values(s.reps).forEach(function (r) { if (r.status === 'member' && r.joined !== undefined && s.t - r.joined < 24) it.push({ k: 'int', label: 'Yeni cumhuriyetin entegrasyonu: ' + r.name, load: r.how === 'voluntary' ? 1.5 : 3 }); });
    if (CW.Late) { var gl = CW.Late.geroLoad(s); if (gl > 0) it.push({ k: 'gero', label: 'Yaşlanan liderlik (Prezidyum yaş ortalaması ' + CW.fmt(CW.Late.avgAge(s)) + ')', load: gl }); }
    if (CW.Empire) { var cl = CW.Empire.coordLoad(s); if (cl > 0) it.push({ k: 'union', label: 'Birlik koordinasyonu ve isyanla mücadele (' + CW.Empire.newReps(s).length + ' yeni cumhuriyet)', load: cl }); }
    if (s.crisis) it.push({ k: 'crisis', label: 'Uluslararası kriz yönetimi: ' + s.crisis.name, load: 2 });
    return it;
  };
  C.load = function (s) { return CW.round(CW.sum(C.items(s), function (x) { return x.load; }), 1); };
  // Uygulama hızı: yük kapasiteyi aşarsa orantılı yavaşlama (en az %40).
  C.loadSpeed = function (s) { var cap = C.capacity(s), ld = C.load(s); return ld <= cap ? 1 : CW.clamp(cap / ld, 0.4, 1); };
  // V0.12: 75 yaşını geçmiş ve sağlığı bozuk lider: işler onayda bekler. Etki bir yılda yerleşir (s.aged), eski kayıt açılınca hız sıçramaz.
  C.agedTo = function (s) { var t = CW.TUNE.age, c = CW.leader(s); return c && c.alive !== false && CW.age(s, c) >= t.from && c.health < t.ill ? t.slow * CW.clamp((t.ill - c.health) / (t.ill - t.floor), 0, 1) : 0; };
  C.aged = function (s) { var a = s.aged; return a && a.id === s.leaderId ? CW.round(C.agedTo(s) * Math.min(1, a.n / CW.TUNE.age.slowIn), 4) : 0; };
  C.speed = function (s) { return C.loadSpeed(s) * (1 - C.aged(s)); };
  C.why = function (s) { var L = [], a = C.aged(s); if (C.loadSpeed(s) < 1) L.push('devlet aygıtı aşırı yüklü'); if (a > 0) L.push('lider yaşlı ve hasta (%' + CW.fmt(a * 100) + ' yavaş)'); return L.join(', '); };
  C.state = function (s) {
    var cap = C.capacity(s), ld = C.load(s), sp = C.speed(s);
    return { cap: cap, load: ld, speed: sp, over: ld > cap, ratio: ld / cap, aged: C.aged(s) };
  };
  // Aylık: aşırı yük uyarısı (yarım yılda bir) ve ölçülebilir kayıt.
  C.month = function (s) {
    if (C.agedTo(s) > 0) { if (!s.aged || s.aged.id !== s.leaderId) s.aged = { id: s.leaderId, n: 0 }; s.aged.n = Math.min(CW.TUNE.age.slowIn, s.aged.n + 1); } else if (s.aged) delete s.aged;
    var st = C.state(s), ls = C.loadSpeed(s); s.capLast = { cap: st.cap, load: st.load, speed: CW.round(st.speed, 2) };
    if (st.over && (!s.flags.capWarn || s.t - s.flags.capWarn >= 6)) {
      s.flags.capWarn = s.t;
      CW.note(s, 'politics', 'Devlet aygıtı aşırı yüklü', 'Aynı anda yürütülen işler (' + CW.fmt(st.load, 1) + ') uygulama kapasitesini (' + CW.fmt(st.cap, 1) + ') aşıyor. Reformlar, programlar ve projeler yaklaşık %' + CW.fmt((1 - ls) * 100) + ' daha yavaş ilerliyor. Kapasite; yetenekli kurum başkanları, yetki devri, bilgisayar teknolojisi ve devlet kontrolüyle artar.', 'institutions');
      CW.reportLine(s, 'Devlet aygıtı aşırı yüklü: uygulamalar %' + CW.fmt((1 - ls) * 100) + ' yavaş.');
    }
  };
})();
