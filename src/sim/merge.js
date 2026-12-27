// V0.11.4 Parça 3: Birlik cumhuriyetini Rusya'ya (RSFSC) bağlamak (CW.Merge). Tarihî örnek: Karelya-Fin SSC, 1956.
// Durum: r.rus = { how: 'ikna'|'dayat', st: 'surec'|'kati', t, pr, ad (eski adı), hid (gizli milliyetçilik) }. Cumhuriyet s.reps içinde izlenmeye devam eder.
// Zorluk ülke listesinden değil durumdan çıkar: dil uzaklığı, yerli nüfusun payı, nüfus, ulusal hareket, cumhuriyet kadroları, Rusya'ya komşuluk ve federal yapı.
(function () {
  'use strict';
  var Me = CW.Merge = {}, T = function () { return CW.TUNE.merge; };
  var rus = function (id) { return /^R_/.test(id); }, cl = CW.clamp;
  Me.done = function (r) { return !!(r && r.rus && r.rus.st === 'kati'); };
  Me.list = function (s) { return Object.values(s.reps).filter(function (r) { return r.status === 'member' && Me.done(r); }); };
  Me.near = function (s, r) { return (r.terrs || [r.terr]).some(function (t) { return ((CW.MAPIDX || {})[t] || { n: [] }).n.some(rus); }) || (r.terrs || [r.terr]).some(rus); };
  // Zorluk (0–100) ve kalemleri
  Me.hard = function (s, r) {
    var t = T(), p = CW.Empire.prof(r), y = t.yerli[r.id] === undefined ? t.yerliYok : t.yerli[r.id], P = [], add = function (n, v) { if (Math.abs(v) >= 0.5) P.push([n, CW.round(v, 1)]); };
    add('Dil ve kültür uzaklığı', y * t.dil * (p.lang || 0)); add('Yerli nüfusun büyüklüğü', y * t.nufus * Math.log(1 + r.pop) / Math.LN2); add('Ulusal hareket', r.nat * t.nat);
    add('Cumhuriyet kadrolarının gücü', Math.max(0, s.factions.nat.str - 0.05) * t.kadro * Math.min(1, r.pop / 5 + 0.2)); add('Birlik yönetiminde temsil', r.voice ? t.temsil : 0); add('Federal yapı yasası', [-t.federal, 0, t.federal, 0][s.laws.federal]); if (!Me.near(s, r)) add('Rusya\'ya komşu değil', t.uzak);
    var v = cl(CW.sum(P, function (x) { return x[1]; }), 1, 100); return { v: v, parts: P, ad: v < t.kolay ? 'kolay' : v < t.orta ? 'orta' : v < t.zor ? 'zor' : 'çok zor' };
  };
  // Genel engel: konfederal birlikte kapalı
  Me.block = function (s, r) {
    if (!r || r.status !== 'member') return 'Birlik üyesi değil'; if (rus(r.id)) return 'Zaten Rusya\'nın parçası'; if (s.laws.federal >= 3) return 'Konfederal birlikte cumhuriyetler egemendir; Moskova statülerini kaldıramaz'; if (Me.done(r)) return 'Zaten Rusya\'ya bağlı'; return null;
  };
  var bad = function (r) { return r.trust < T().durGuven ? 'merkeze güven ' + T().durGuven + ' altında' : r.nat > T().durNat ? 'ulusal hareket çok güçlü' : (r.repressed || 0) > 5 ? 'baskının izi sürüyor' : !r.invest ? 'bölgesel yatırım yok' : null; };
  Me.speed = function (r) { return bad(r) ? 0 : cl(0.55 + (r.trust - T().durGuven) / 40 + 0.15 * r.invest, 0.2, 1.7); };
  // İki yolun süresi, olasılığı ve bedeli: düğmeye basmadan yazılır; durumu değiştirmez
  Me.quote = function (s, r, how) {
    var t = T(), H = Me.hard(s, r), z = H.v, q = { how: how, hard: H, why: Me.block(s, r) || (r.rus ? 'Süreç zaten yürüyor' : null) || (r.rusCd && s.t < r.rusCd ? 'Son girişim reddedildi; ' + (r.rusCd - s.t) + ' ay beklenmeli' : null) };
    if (how === 'ikna') {
      var i = Math.max(1, r.invest), v = Me.speed(Object.assign({}, r, { invest: i, trust: Math.max(r.trust, t.durGuven), nat: Math.min(r.nat, t.durNat), repressed: 0 }));
      q.need = Math.round(t.iknaAy + z * t.iknaZor); q.ay = Math.round(q.need / v); q.stop = bad(r); q.rub = CW.round((t.para + r.pop * t.paraKisi) * q.need / 12, 1);
      q.p = cl(0.5 + (r.trust - 55) / 60 + 0.08 * r.invest + (r.lang ? 0.08 : 0) + 0.05 * r.autonomy - (z - t.orta * 0.75) / t.iknaBol, 0.02, 0.97);
      q.txt = 'Program ' + CW.fmt(q.rub, 1) + ' milyar ₽. Güven, bölgesel yatırım ve huzur ister; biri bozulursa süreç durur. Yerel meclis kabul ederse kalıcıdır, ulusal hareket zamanla azalır. Ret güveni ' + t.retGuven + ' düşürür.';
    } else {
      q.need = q.ay = Math.round(t.dayatAy + z / t.dayatZor); q.rub = 0; q.p = cl(0.97 - z / t.dayatBol + (s.control - 70) / 150, 0.1, 0.97); q.hid = Math.round(Me.grow(r) * 120 + z * t.gizli0);
      q.txt = 'Güven −' + t.dayatGuven + ', öteki cumhuriyetlerde ulusal hareket +' + t.digerNat + '; cumhuriyet kadroları ve reformcular kızar, Moskova\'nın çizgisi Stalinist yöne kayar. On yılda yaklaşık ' + q.hid + ' puan gizli milliyetçilik birikir; denetim gevşerse patlar. Direnirse ulusal hareket +' + t.direnNat + '.';
    }
    return q;
  };
  Me.start = function (s, rid, how) {
    var r = s.reps[rid], t = T(), q; if (how !== 'ikna' && how !== 'dayat') return CW.fail('Geçersiz'); var w = Me.block(s, r); if (w) return CW.fail(w); q = Me.quote(s, r, how); if (q.why) return CW.fail(q.why); if (how === 'ikna' && q.stop) return CW.fail('Şimdi başlatılamaz: ' + q.stop);
    r.rus = { how: how, st: 'surec', t: s.t, pr: 0, need: q.need };
    if (how === 'ikna') { CW.Economy.addDomestic(s, q.rub, r.name + ': Rusya ile bütünleşme programı', q.need); CW.Politics.factionShock(s, { nat: -3 }); }
    else { CW.Politics.factionShock(s, { nat: -12, reform: -8, hard: 5, appar: 1 }); s.counters.repression++; }
    CW.hist(s, r.name + (how === 'ikna' ? ' için Rusya ile gönüllü bütünleşme programı başladı.' : ' için Moskova statüyü kaldırma kararı aldı.'), 2, 'politics');
    return CW.ok(r.name + (how === 'ikna' ? ': bütünleşme programı başladı, yaklaşık ' + CW.fmt(q.ay / 12, 0) + ' yıl.' : ': statü ' + q.ay + ' ay içinde kaldırılacak.'));
  };
  Me.stop = function (s, rid) { var r = s.reps[rid]; if (!r || !r.rus || r.rus.st !== 'surec') return CW.fail('Yürüyen süreç yok'); if (r.rus.how === 'dayat') { r.trust = cl(r.trust - 4, 0, 100); CW.Politics.factionShock(s, { hard: -4 }); } delete r.rus; r.rusCd = s.t + T().ara; return CW.ok('Süreç durduruldu; ' + r.name + ' statüsünü koruyor.'); };
  var restore = function (s, r) { var x = r.rus; if (x && x.ad) r.name = x.ad; delete r.rus; r.rusCd = s.t + T().ara; return x; };
  // Statünün geri verilmesi: gizli birikimin yarısı açığa çıkar, gerisi söner
  Me.back = function (s, rid) {
    var r = s.reps[rid]; if (!r || !Me.done(r)) return CW.fail('Rusya\'ya bağlı değil'); var x = restore(s, r); r.nat = cl(r.nat + (x.hid || 0) / 2, 0, 100); r.trust = cl(r.trust + 10, 0, 100); CW.Politics.factionShock(s, { nat: 8, hard: -8, reform: 2 });
    CW.hist(s, r.name + ' cumhuriyet statüsünü geri aldı.', 3, 'politics'); s.mapDirty = true; return CW.ok(r.name + ' yeniden Birlik cumhuriyeti.');
  };
  Me.restore = restore;
  // Dayatmada gizli milliyetçiliğin aylık artışı
  Me.grow = function (r) { var p = CW.Empire.prof(r), y = T().yerli[r.id] === undefined ? T().yerliYok : T().yerli[r.id]; return T().gizli * y * (0.4 + (p.lang || 0)) * (r.lang ? 0.7 : 1) * (r.repressed ? 1.3 : 1); };
  var finish = function (s, r) {
    var t = T(), x = r.rus, q, z = Me.hard(s, r).v; delete r.rus; q = Me.quote(s, r, x.how); var ok = CW.Land.roll(s, 'rus' + r.id) < q.p, ad = r.name;
    if (!ok) {
      r.rusCd = s.t + t.ara; if (x.how === 'ikna') { r.trust = cl(r.trust - t.retGuven, 0, 100); r.nat = cl(r.nat + 4, 0, 100); } else { r.trust = cl(r.trust - t.dayatGuven * 0.7, 0, 100); r.nat = cl(r.nat + t.direnNat, 0, 100); r.shock = (r.shock || 0) - 8; }
      CW.hist(s, ad + (x.how === 'ikna' ? ' Yüksek Sovyeti Rusya\'ya katılmayı reddetti.' : ' statüsünün kaldırılmasına direndi; karar geri çekildi.'), 3, 'politics'); CW.note(s, 'politics', ad + ': statü değişmedi', x.how === 'ikna' ? 'Yerel meclis katılmayı reddetti. Yeni girişim için ' + t.ara + ' ay beklenmeli.' : 'Grevler ve kadroların direnişi kararı durdurdu. Ulusal hareket güçlendi.', 'republic:' + r.id, true); return;
    }
    r.rus = { how: x.how, st: 'kati', t: s.t, ad: ad }; r.name = / SSC$/.test(ad) ? ad.replace(/ SSC$/, ' ÖSSC') : ad + ' ÖSSC'; delete r.voice; r.protest = r.protest || 0;
    if (x.how === 'ikna') { r.trust = cl(r.trust + 4, 0, 100); r.nat = cl(r.nat - 5, 0, 100); }
    else {
      r.rus.hid = CW.round(z * t.gizli0, 1); r.trust = cl(r.trust - t.dayatGuven, 0, 100); r.shock = (r.shock || 0) - 6; s.culture.soft -= 2;
      Object.values(s.reps).forEach(function (o) { if (o !== r && o.status === 'member' && !rus(o.id) && !Me.done(o)) { o.nat = cl(o.nat + t.digerNat, 0, 100); o.trust = cl(o.trust - t.digerNat, 0, 100); } });
      if (r.econ || CW.Empire.prof(r).west) { CW.tens(s, 2); CW.remember(s, 'USA', 'SU', 'threat', -4, ad + ' statüsü zorla kaldırıldı'); }
    }
    s.factions.nat.str = Math.max(0.01, s.factions.nat.str - t.kadroDus); CW.Politics.normFac(s); s.mapDirty = true;
    CW.hist(s, ad + (x.how === 'ikna' ? ' kendi meclisinin kararıyla' : ' Moskova\'nın kararıyla') + ' Rusya\'ya özerk cumhuriyet olarak bağlandı.', 3, 'politics');
    CW.note(s, 'politics', ad + ' Rusya\'ya bağlandı', x.how === 'ikna' ? 'Ayrılma hakkı kalktı, merkez güçlendi. Ulusal hareket zamanla sönecek.' : 'Ayrılma hakkı kalktı, merkez güçlendi. Yüzeyin altında ulusal kırgınlık birikiyor.', 'republic:' + r.id, true);
  };
  Me.month = function (s) {
    Object.values(s.reps).forEach(function (r) {
      var x = r.rus, t = T(); if (!x || r.status !== 'member') return;
      if (x.st === 'surec') { if (s.laws.federal >= 3) { delete r.rus; r.rusCd = s.t + t.ara; CW.note(s, 'politics', r.name + ': süreç bitti', 'Konfederal birlik yasası cumhuriyetin statüsünü güvenceye aldı.', 'republic:' + r.id, false); return; } x.pr += x.how === 'ikna' ? Me.speed(r) : 1; if (x.pr >= x.need) finish(s, r); return; }
      if (x.how === 'ikna') { r.nat = Math.max(2, r.nat - t.sonme); if (r.nat0) r.nat0 = Math.max(4, r.nat0 - t.sonme); return; }
      x.hid = Math.min(t.gizliTavan, (x.hid || 0) + Me.grow(r));
      var gev = s.laws.federal >= 3 ? 'konfederal birlik yasası' : s.control < t.patDenetim ? 'devlet denetiminin zayıflaması' : s.laws.press >= 3 ? 'basının serbestleşmesi' : s.laws.federal >= 2 ? 'federal yapının gevşemesi' : null;
      if (!gev || x.hid < t.patEsik && s.laws.federal < 3 || s.laws.federal < 3 && CW.Land.roll(s, 'pat' + r.id) >= t.patP) return;
      var h = x.hid; restore(s, r); r.nat = cl(r.nat + h, 0, 100); r.trust = cl(r.trust - 10, 0, 100); r.shock = (r.shock || 0) - 8; CW.Politics.factionShock(s, { nat: 8, hard: -6 }); s.mapDirty = true;
      CW.hist(s, r.name + ' yıllar sonra cumhuriyet statüsünü geri aldı: ' + gev + ' birikmiş ulusal hareketi açığa çıkardı.', 4, 'politics'); CW.note(s, 'politics', r.name + ': bastırılan ulusal hareket patladı', 'Zorla kaldırılan statü geri alındı; ulusal hareket ' + CW.fmt(h) + ' puan sıçradı. Tetikleyen: ' + gev + '.', 'republic:' + r.id, true);
    });
  };
  // Etkiler: merkezin gücü, memnuniyet, güven, Stalinist çizgi
  Me.power = function (s) { var t = T(); return Math.min(t.gucTavan, CW.sum(Me.list(s), function (r) { return t.guc + r.pop * t.gucKisi; })); };
  Me.fade = function (s, r) { return Me.done(r) && r.rus.how === 'dayat' ? cl(1 - (s.t - r.rus.t) / T().unutAy, 0, 1) : 0; };
  Me.line = function (s) { var n = Object.values(s.reps).filter(function (r) { return r.rus && r.rus.how === 'dayat' && s.t - r.rus.t < T().cizgiAy; }).length; return Math.min(T().cizgiTavan, n * T().cizgi); };
  Me.word = function (h) { return h < 12 ? 'düşük' : h < 28 ? 'orta' : 'yüksek'; };
})();
