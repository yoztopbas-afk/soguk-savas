// V0.8.8: Prezidyum'da kişisel hırslar (CW.Ambition). Rastgelelik kullanmaz: hedefler kişinin özelliklerinden türetilir.
// Her Prezidyum üyesinin bir kişisel hedefi vardır (c.goal):
//   throne  — liderliğe oynamak: zayıf liderlik, düşük parti desteği, başarısız plan ve hoşnutsuz hizipler desteğini büyütür;
//             destek yüksek ve liderlik gücü zayıfsa açık meydan okuma (karar dosyası).
//   empire  — kurumunu büyütmek: kurumunun çıkarı (bütçe payı, kontrol, büyüme…) gözetilirse sadık, gözetilmezse küskün.
//   rival   — rakibini düşürmek: zaman zaman rakibini ihbar eder (karar dosyası).
//   retire  — emekliliği beklemek: sadık; yaşı ilerleyince onurlu emeklilik ister.
//   steady  — kariyerini korumak: genel istikrarı izler.
// Etkiler: sadakat (Politics.charLoyalty içinde adlandırılmış bileşen) → kurum başkanlarının sadakati → liderlik gücü;
// halef adaylığında destek; açık meydan okuma. Katsayılar CW.TUNE.amb (KALİBRASYON).
(function () {
  'use strict';
  var A = CW.Ambition = {};
  var TA = function () { return CW.TUNE.amb; };
  A.NAMES = { throne: 'Liderliğe oynuyor', empire: 'Kurumunu büyütmek istiyor', rival: 'Rakibini düşürmek istiyor', retire: 'Onurlu emekliliği bekliyor', steady: 'Kariyerini korumak istiyor' };
  A.INST_WANT = {
    economy: ['güçlü büyüme ve planın tutması', function (s) { var c = s.plan && s.plan.cur; return s.econ.growth >= 0.03 && (!c || c.lastF === null || c.lastF === undefined || c.lastF >= 0.85); }],
    defense: ['savunma payının korunması (en az %9)', function (s) { return s.econ.policy.defense >= 0.089; }],
    security: ['devlet kontrolünün güçlü kalması (en az 55)', function (s) { return s.control >= 55; }],
    foreign: ['savaştan uzak, geniş bir müttefik çevresi', function (s) { return CW.Turn.statLine(s).allies >= 8 || !s.wars.some(function (w) { return w.active && (w.suSide || w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); }); }],
    party: ['parti desteğinin yüksek kalması (en az 50)', function (s) { return s.partySupport >= 50; }],
    science: ['bilim bütçesinin korunması (en az %1,2)', function (s) { return s.econ.policy.science >= 0.0119; }]
  };
  var members = function (s) { return s.presidium.map(function (id) { return s.chars[id]; }).filter(function (c) { return c && c.alive && !c.retired && !c.arrested && c.id !== s.leaderId; }); };
  A.members = members;

  A.assign = function (s, c) {
    var T = TA(), age = CW.age(s, c), g = c.goal || { prog: 0, mood: 0, since: s.t }, k;
    if (age >= T.retireAge) k = 'retire';
    else if (c.amb >= T.throneAmb && c.sk.adm >= 5) k = 'throne';
    else if (c.office) k = 'empire';
    else if (c.amb >= T.rivalAmb) k = 'rival';
    else k = 'steady';
    var tgt = null;
    if (k === 'rival') {
      var r = members(s).filter(function (x) { return x.id !== c.id && x.faction !== c.faction; }).sort(function (a, b) { return b.amb - a.amb || (a.id < b.id ? -1 : 1); })[0];
      if (r) tgt = r.id; else k = 'steady';
    }
    if (g.k !== k) { g.since = s.t; if (k !== 'throne') g.prog = 0; }
    g.k = k; g.tgt = tgt; c.goal = g; return g;
  };
  var valid = function (s, c) {
    var g = c.goal; if (!g || !g.k) return false;
    if (g.k === 'empire' && !c.office) return false;
    if (g.k === 'rival') { var t = s.chars[g.tgt]; if (!t || !t.alive || t.retired || t.arrested || s.presidium.indexOf(t.id) < 0 || t.id === s.leaderId) return false; }
    return true;
  };
  // Liderlik desteğinin gideceği yer (0–100): zayıf liderlik ve kötü sonuçlar büyütür
  A.throneTarget = function (s, c) {
    var T = TA(), cred = s.plan ? s.plan.cred || 0 : 0, f = s.factions[c.faction];
    return CW.clamp(T.tBase + (50 - s.power) * T.tPower + (50 - s.partySupport) * T.tParty + Math.max(0, -cred) * T.tPlan + (f.str * 100 - 14) * T.tFac + (c.sk.adm - 5) * T.tAdm + (c.goal.boost || 0) + (CW.Alliance ? CW.TUNE.alli.ally * CW.Alliance.following(s, c.id) + CW.Alliance.resent(s, c.id) : 0), 0, 100); // V0.10: müttefikler
  };
  A.month = function (s) {
    var T = TA(), M = members(s), jan = CW.monthOf(s.t) === 0;
    M.forEach(function (c) {
      if (!c.goal || jan || !valid(s, c)) A.assign(s, c);
      var g = c.goal;
      if (g.boost) g.boost = Math.abs(g.boost) < 0.3 ? 0 : CW.round(g.boost * 0.97, 2);
      if (g.k === 'throne') {
        var tg = A.throneTarget(s, c), rate = g.cool && s.t < g.cool ? T.rate * 0.4 : T.rate;
        g.prog = CW.round(CW.clamp(g.prog + (tg - g.prog) * rate, 0, 100), 2);
        g.mood = CW.round(-g.prog * T.throneLoyal, 2);
        if (g.prog >= 50 && !g.warned) { g.warned = s.t; CW.note(s, 'politics', 'Güvenlik raporu: ' + c.name + ' liderliğe hazırlanıyor', 'Prezidyum\'da destek topluyor (tahmini ' + Math.round(g.prog) + '/100). Liderlik gücünüz ve parti desteğiniz düştükçe destekçileri artar.', 'institutions'); }
        if (g.prog < 35) g.warned = 0;
      } else if (g.k === 'empire') {
        var W = A.INST_WANT[c.office], ok = W ? W[1](s) : true;
        g.mood = CW.round(g.mood + ((ok ? T.empOk : T.empBad) - g.mood) * 0.05, 2);
      } else if (g.k === 'retire') g.mood = CW.round(g.mood + (T.retireMood - g.mood) * 0.05, 2);
      else if (g.k === 'steady') g.mood = CW.round(g.mood + ((s.partySupport - 50) * 0.15 - g.mood) * 0.05, 2);
      else if (g.k === 'rival') g.mood = CW.round(g.mood * 0.97, 2);
      // Karar dosyaları
      var pend = s.decisions.some(function (d) { return d.ctx && d.ctx.c === c.id; });
      if (pend) return;
      if (g.k === 'throne' && g.prog >= T.challengeAt && s.power < T.challengePower && (!s.flags.ambCd || s.t >= s.flags.ambCd)) { s.flags.ambCd = s.t + T.challengeCd; CW.Events.fire(s, 'amb_challenge', { c: c.id }); }
      else if (g.k === 'rival' && s.t - g.since >= 18 && (s.t - g.since) % T.denounceEvery === 0) CW.Events.fire(s, 'amb_denounce', { c: c.id, tgt: g.tgt });
      else if (g.k === 'retire' && !g.asked && CW.age(s, c) >= T.askRetireAge) { g.asked = s.t; CW.Events.fire(s, 'amb_retire', { c: c.id }); }
    });
    // On yıl kapanışında Prezidyum hiziplerinin hükmü (V0.8.6 karnesi) liderliğe oynayanları besler
    if (s.t > 0 && s.t % 120 === 0 && CW.Legacy) {
      var V = CW.Legacy.verdicts(s, CW.Legacy.score(s)), bad = {};
      V.forEach(function (v) { if (v.mood === 'hoşnutsuz') bad[v.f] = 1; });
      M.forEach(function (c) { if (c.goal && c.goal.k === 'throne' && bad[c.faction]) c.goal.boost = (c.goal.boost || 0) + T.decadeBoost; });
    }
  };
  // Başarısız beş yıllık plan liderliğe oynayanlara koz verir
  A.planFailed = function (s, cred) {
    if (!(cred < 0)) return;
    members(s).forEach(function (c) { if (c.goal && c.goal.k === 'throne') c.goal.boost = (c.goal.boost || 0) + (-cred) * TA().planBoost; });
  };
  A.loyalPart = function (c) { return c.goal ? (c.goal.mood || 0) : 0; };
  A.chance = function (s, c) { // açık meydan okumada karşı koymanın sonucu (belirlenimci)
    var v = s.power * 0.6 + s.partySupport * 0.4 - c.goal.prog * 0.5;
    return { v: v, win: v >= TA().winAt, txt: v >= TA().winAt + 10 ? 'büyük olasılıkla kazanırsınız' : v >= TA().winAt ? 'kıl payı kazanırsınız' : v >= TA().winAt - 8 ? 'kıl payı kaybedersiniz' : 'büyük olasılıkla kaybedersiniz' };
  };

  // ---------- Karar dosyaları ----------
  var def = function (d) { CW.Events.DEFS[d.id] = d; };
  var shock = function (s, m) { CW.Politics.factionShock(s, m); };
  var fname = function (c) { return CW.DATA.factions[c.faction].name; };
  def({
    id: 'amb_challenge', title: 'Prezidyum\'da liderliğe meydan okuma', cat: 'politics', critical: true, defIdx: 0,
    text: function (s, x) {
      var c = s.chars[x.c]; if (!c || !c.goal) return 'Prezidyum\'da bir üye liderliğinize meydan okuyor.';
      var ch = A.chance(s, c), why = [];
      if (s.power < 45) why.push('liderlik gücünüz zayıf (' + Math.round(s.power) + ')');
      if (s.partySupport < 50) why.push('parti desteği düşük (' + Math.round(s.partySupport) + ')');
      if (s.plan && s.plan.cred < -1) why.push('beş yıllık planın başarısızlığı');
      var al = CW.Alliance ? CW.Alliance.allies(s, c.id) : []; if (al.length) why.push('müttefikleri ' + CW.Alliance.names(s, al));
      if (c.goal.boost > 3) why.push('hizbinin sizin yönetiminizden hoşnutsuzluğu');
      return c.name + ' (' + fname(c) + ') Prezidyum\'da liderliğinize karşı açıkça destek topluyor. Tahmini destek: ' + Math.round(c.goal.prog) + '/100. ' + (why.length ? 'Dayanağı: ' + why.join(', ') + '. ' : '') +
        'Merkez Komitesi\'nde karşı koyarsanız ' + ch.txt + ' (liderlik gücü ve parti desteğiniz, onun desteğine karşı).';
    },
    opts: [
      { t: 'Uzlaş: ikinci adamlık ve hizbine söz hakkı ver', eff: function (s, x) { var c = s.chars[x.c]; if (!c || !c.goal) return; c.goal.prog = Math.max(0, c.goal.prog - TA().concede); c.goal.cool = s.t + 24; s.power = Math.max(0, s.power - 4); var m = {}; m[c.faction] = 6; shock(s, m); s.factions[c.faction].str += 0.01; CW.Politics.normFac(s); CW.hist(s, c.name + ' ile uzlaşıldı: ikinci adam oldu.', 2, 'politics'); } },
      { t: 'Merkez Komitesi\'nde karşı koy', eff: function (s, x) {
        var c = s.chars[x.c]; if (!c || !c.goal) return; var ch = A.chance(s, c), r = ch.win ? CW.Politics.demote(s, c.id, false, true) : null;
        if (ch.win && r && r.ok) { s.power = Math.min(100, s.power + 6); c.goal.prog = 0; CW.hist(s, c.name + ' Merkez Komitesi\'nde yenildi ve Prezidyum\'dan uzaklaştırıldı.', 3, 'politics'); }
        else { s.power = Math.max(0, s.power - 10); c.goal.prog = Math.min(100, c.goal.prog + 10); var m = { appar: -3 }; m[c.faction] = 3; shock(s, m); CW.hist(s, 'Merkez Komitesi\'nde ' + CW.ek(c.name, 'e') + ' karşı girişim başarısız oldu.', 3, 'politics'); if (s.partySupport < 40 && !s.flags.revoltCooldown) CW.Events.queue(s, 'presidium_revolt'); }
      } },
      { t: 'Tasfiye et (tutuklat)', ok: function (s, x) { return s.laws.security >= 2 ? 'Yasal sınırlar siyasi tutuklamaya izin vermiyor' : s.power < 45 ? 'Tutuklama için liderlik gücü en az 45 olmalı' : CW.Alliance ? CW.Alliance.veto(s, x.c) : null; }, eff: function (s, x) { CW.Politics.demote(s, x.c, true); } }
    ]
  });
  def({
    id: 'amb_denounce', title: 'Prezidyum\'da ihbar', cat: 'politics', defIdx: 0,
    text: function (s, x) {
      var c = s.chars[x.c], t = s.chars[x.tgt]; if (!c || !t) return 'Bir Prezidyum üyesi bir başkasını ihbar ediyor.';
      return c.name + ' (' + fname(c) + '), ' + t.name + ' (' + fname(t) + ') hakkında bir dosya sundu: "parti çizgisinden sapma ve hizipçilik". Kanıtlar zayıf; asıl amaç rakibini düşürmek. Suçlananı uzaklaştırmak onun hizbini kızdırır; ihbarcıyı uyarmak onu küstürür.';
    },
    opts: [
      { t: 'Dosyayı rafa kaldır, işlem yapma', eff: function (s, x) { var c = s.chars[x.c]; if (c && c.goal) c.goal.mood -= 3; } },
      { t: 'Suçlananı Prezidyum\'dan uzaklaştır', ok: function (s, x) { var t = s.chars[x.tgt]; return t && t.amb > 0.7 && s.power < 35 ? 'Liderlik gücü 35 altında; Prezidyum çoğunluğu buna izin vermez' : CW.Alliance ? CW.Alliance.veto(s, x.tgt) : null; }, eff: function (s, x) { var c = s.chars[x.c], r = CW.Politics.demote(s, x.tgt, false); if (r.ok && c && c.goal) { c.goal.mood += 8; c.goal.k = 'steady'; } } },
      { t: 'İhbarcıyı uyar', eff: function (s, x) { var c = s.chars[x.c], t = s.chars[x.tgt]; if (c && c.goal) { c.goal.mood -= 10; c.goal.k = 'steady'; c.goal.since = s.t; } if (t) t.grudge = (t.grudge || 0) + 5; } }
    ]
  });
  def({
    id: 'amb_retire', title: 'Onurlu emeklilik isteği', cat: 'politics', defIdx: 0,
    text: function (s, x) { var c = s.chars[x.c]; return c ? c.name + ' (' + CW.age(s, c) + ' yaşında) Prezidyum\'dan onurla ayrılmak istiyor. Kalmasını isterseniz sadakati artar; ayrılırsa yeri Ocak\'ta doldurulur.' : 'Bir Prezidyum üyesi emekli olmak istiyor.'; },
    opts: [
      { t: 'Görevde kalmasını rica et', eff: function (s, x) { var c = s.chars[x.c]; if (c && c.goal) c.goal.mood += 4; } },
      { t: 'Onurlu emekliliğini kabul et', eff: function (s, x) { var c = s.chars[x.c]; if (c && c.alive) { CW.Politics.retire(s, c, 'onurla emekliye ayrıldı'); shock(s, { appar: 2 }); } } }
    ]
  });
})();
