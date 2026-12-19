// V0.9 (§16, karar A): Bakanlar, kurumlar ve iç rekabet (CW.Ministers).
//  - Kurum kapasitesi sayısaldır ve yalnızca kurumsal unsurlardan gelir (capacity.js, science.js, economy.js,
//    diplomacy.js, world.js'deki bakan yeteneği çarpanları kaldırıldı; yerine 1953 kadrosunun ortalaması sabit olarak
//    kondu — KALİBRASYON: pasif oyunun ekonomisi ve bilimi V0.8.8 ile aynı kalsın).
//  - Bakanın etkisi sayısal değildir: tavsiyenin kalitesi ve güven düzeyi (warn.js), raporların güvenilirliği ve hatalı
//    değerlendirme olasılığı (know.js), yetki devredildiğinde kurumun seçimlerinin kalitesi (kgb.js otomasyonu).
//  - Sağlığı çok kötü bakan daha seyrek ve daha az güvenilir rapor verir, emeklilik ister, halefiyet tartışması başlar.
//  - Güçlü liderde bile iç rekabet sürer: kaynakları ölçülür (M.rivalry), güç 90'ın üstünde yavaş aşınır, kurumlar
//    arası anlaşmazlık dosyaları gelir. Rastgelelik yalnızca CW.chance ile (oyunun RNG'si).
(function () {
  'use strict';
  var M = CW.Ministers = {};
  var SK = { economy: 'eco', foreign: 'dip', defense: 'mil', security: 'sec', science: 'sci', party: 'adm' };
  // 1953 kadrosunun ortalama yeteneği (kapasite hesabında bakan yeteneğinin yerini alan sabit)
  M.CAP_HEADS = 7;
  M.head = function (s, inst) { var I = s.inst[inst], h = I && s.chars[I.head]; return h && h.alive !== false ? h : null; };
  M.ill = function (h) { return !!h && h.health !== undefined && h.health < 0.35; };
  // Tavsiye ve seçim kalitesi: 0 (zayıf) … 1 (çok iyi). Sağlığı kötü bakanda düşer.
  M.q = function (s, inst) {
    var h = M.head(s, inst); if (!h || !h.sk) return 0.35;
    var sk = (h.sk[SK[inst] || 'adm'] || 5) * 0.75 + (h.sk.adm || 5) * 0.25;
    return CW.round(CW.clamp((sk - 2) / 7, 0, 1) * (M.ill(h) ? 0.75 : 1), 3);
  };
  // Seçim gürültüsü (−1…+1): aynı ay ve aynı aday için sabit; kalite düştükçe genliği büyür
  M.noise = function (s, inst, key) { var h = CW.hashStr(inst + '|' + key + '|' + Math.floor(s.t / 3)); return ((h % 20001) / 10000 - 1) * (1 - M.q(s, inst)); };
  // Hatalı değerlendirme: rapor anına bağlı sabit karar (yeniden açınca değişmez)
  M.misjudge = function (s, inst, key) { var p = 0.3 * (1 - M.q(s, inst)), h = CW.hashStr('mj|' + inst + '|' + key); return (h % 1000) / 1000 < p; };
  // Sağlığı kötü bakan: raporlar daha seyrek (uyarı bildirimleri iki ayda bir)
  M.quiet = function (s, inst) { var h = M.head(s, inst); return M.ill(h) && s.t % 2 === 1; };

  // ---------- İç rekabet (§16.4) ----------
  M.rivalry = function (s) {
    var L = CW.leader(s), why = [], add = function (v, t) { if (v > 0.01) why.push([t, CW.round(v, 3)]); return v; }, r = 0;
    var age = L && L.born ? CW.age(s, L) : 60, ten = s.leaders && s.leaders.length ? (s.t - s.leaders[s.leaders.length - 1].from) / 12 : 0;
    r += add(CW.clamp((age - 65) / 40, 0, 0.25), 'Liderin yaşı');
    r += add(L && L.health !== undefined ? CW.clamp((0.6 - L.health) * 0.5, 0, 0.25) : 0, 'Liderin sağlığı');
    var heirs = Object.values(s.chars).filter(function (c) { return c.alive && !c.retired && !c.arrested && c.id !== s.leaderId && s.presidium.indexOf(c.id) >= 0 && c.amb > 0.6; }).length;
    r += add(CW.clamp(0.05 * heirs, 0, 0.15) * (age > 68 ? 1.5 : 1), 'Halefiyet belirsizliği (' + heirs + ' hırslı Prezidyum üyesi)');
    var last = s.plan && s.plan.done && s.plan.done.length ? s.plan.done[s.plan.done.length - 1] : null;
    r += add(last && s.t - last.t < 48 && last.F < 0.85 ? (0.85 - last.F) * 0.4 : 0, 'Başarısız plan');
    r += add(s.crisis ? 0.04 * s.crisis.level : s.tension > 70 ? 0.06 : 0, 'Uluslararası kriz');
    r += add(CW.clamp((ten - 8) / 40, 0, 0.15), 'Uzun süre iktidarda kalma (' + Math.round(ten) + ' yıl)');
    var dis = CW.Ministers.disputes(s); r += add(Math.min(0.15, dis.length * 0.05), 'Kurumlar arası çıkar çatışması');
    var young = Object.values(s.chars).filter(function (c) { return c.alive && !c.retired && !c.arrested && CW.age(s, c) < 50 && c.amb > 0.55 && (c.sk.adm || 0) >= 6; }).length;
    r += add(CW.clamp(young * 0.02, 0, 0.1), 'Yeni nesil kadroların yükselişi');
    return { r: CW.round(CW.clamp(r, 0, 1), 3), why: why.sort(function (a, b) { return b[1] - a[1]; }), disputes: dis };
  };
  // Kurumlar arası anlaşmazlıklar: bütçe ve politikadaki somut gerilimlerden
  M.disputes = function (s) {
    var e = s.econ, P = e.policy, out = [];
    if (P.defense > 0.1 && (e.shortage > 0.25 || s.satisfaction < 45)) out.push({ k: 'guns', a: 'defense', b: 'economy', t: 'Savunma payı ile tüketim malları arasında bütçe çatışması', fa: { mil: 2, techno: -2 }, fb: { mil: -3, techno: 2 } });
    if (P.science > 0.016 && e.budget && e.budget.bal < 0) out.push({ k: 'sci', a: 'science', b: 'economy', t: 'Bilim bütçesi ile bütçe açığı arasında anlaşmazlık', fa: { techno: 2, appar: -1 }, fb: { techno: -2, appar: 1 } });
    if (s.tension > 60 && s.flags.hotline) out.push({ k: 'detente', a: 'foreign', b: 'defense', t: 'Dışişleri yumuşama, Genelkurmay caydırıcılık istiyor', fa: { reform: 2, mil: -2 }, fb: { mil: 2, reform: -2 } });
    if (s.kgb && s.kgb.prog && Object.keys(s.kgb.prog).length > 6 && s.tension > 50) out.push({ k: 'covert', a: 'security', b: 'foreign', t: 'KGB operasyonları Dışişleri\'nin görüşmelerini zora sokuyor', fa: { hard: 2, reform: -1 }, fb: { hard: -2, reform: 1 } });
    return out;
  };

  M.month = function (s) {
    if (s._fc || s.phase !== 'play') return;
    var R = M.rivalry(s); s.rival = { r: R.r, t: s.t };
    // Güçlü liderde aşınma: güç 90'ın üstünde yavaş düşer (iyi yönetilen devlet yine de istikrarlı kalabilir)
    if (s.power > 90) s.power = Math.max(90, s.power - (0.05 + 0.15 * R.r));
    // Kurumlar arası anlaşmazlık dosyası: yılda en çok bir, rekabetle olasılık artar
    var fl = s.flags; if (R.disputes.length && (!fl.disputeT || s.t - fl.disputeT >= 12) && !s.decisions.some(function (d) { return d.ev === 'inst_dispute'; }) && CW.chance(s, 0.03 + 0.12 * R.r)) {
      var d = R.disputes[s.t % R.disputes.length]; fl.disputeT = s.t; CW.Events.queue(s, 'inst_dispute', { k: d.k });
    }
    // Sağlığı çok kötü bakan emeklilik ister
    Object.keys(s.inst).forEach(function (k) {
      var h = M.head(s, k); if (!h || h.id === s.leaderId || !(h.health < 0.3)) return;
      fl.minRet = fl.minRet || {}; if (fl.minRet[h.id]) return; fl.minRet[h.id] = s.t;
      CW.Events.queue(s, 'minister_retire', { id: h.id, inst: k });
    });
  };

  var EV = CW.Events.DEFS;
  EV.inst_dispute = { id: 'inst_dispute', cat: 'politics', critical: false, repeat: true, title: 'Kurumlar arası anlaşmazlık', cond: function () { return false; },
    text: function (s, x) { var d = M.disputes(s).filter(function (y) { return y.k === x.k; })[0]; if (!d) return 'Anlaşmazlık kendiliğinden yatıştı.'; var A = M.head(s, d.a), B = M.head(s, d.b); return d.t + '. ' + (A ? A.name : CW.UI ? '' : '') + ' (' + s.inst[d.a].name + ') ile ' + (B ? B.name : '') + ' (' + s.inst[d.b].name + ') Prezidyum\'dan karar bekliyor. Liderlik gücünüz yüksek olsa da kurumların çıkarları ve hizip bağları tartışmayı canlı tutuyor.'; },
    opts: function (s, x) {
      var d = M.disputes(s).filter(function (y) { return y.k === x.k; })[0]; if (!d) return [{ t: 'Kapat', eff: function () { } }];
      var lo = function (s2, inst, m) { var h = M.head(s2, inst); if (h) h.loyal = CW.clamp(h.loyal + m, 0, 100); };
      return [
        { t: s.inst[d.a].name + ' haklı', eff: function (s2) { CW.Politics.factionShock(s2, d.fa); lo(s2, d.a, 6); lo(s2, d.b, -8); } },
        { t: s.inst[d.b].name + ' haklı', eff: function (s2) { CW.Politics.factionShock(s2, d.fb); lo(s2, d.b, 6); lo(s2, d.a, -8); } },
        { t: 'Uzlaşma: iki kurumu da kısmen memnun et', eff: function (s2) { lo(s2, d.a, -2); lo(s2, d.b, -2); s2.power = Math.max(0, s2.power - 1); } }
      ];
    } };
  EV.minister_retire = { id: 'minister_retire', cat: 'politics', critical: false, repeat: true, title: 'Bakan emekliliğini istiyor', cond: function () { return false; },
    text: function (s, x) { var h = s.chars[x.id]; if (!h || !h.alive) return 'Bakan artık görevde değil.'; return h.name + ' (' + s.inst[x.inst].name + ') sağlık sorunları nedeniyle görevden ayrılmak istiyor. Raporları seyrekleşti ve güvenilirliği düştü; kurum içinde halefiyet tartışması başladı.'; },
    opts: function (s, x) { return [
      { t: 'Emekliliğini kabul et, en uygun adayı ata', eff: function (s2) { var h = s2.chars[x.id]; if (!h || !h.alive || s2.inst[x.inst].head !== h.id) return; h.retired = true; h.office = null; var b = CW.Politics.bestFor(s2, x.inst); if (b) { s2.inst[x.inst].head = b.id; b.office = x.inst; CW.hist(s2, h.name + ' emekliye ayrıldı; ' + s2.inst[x.inst].name + ' başına ' + b.name + ' getirildi.', 2, 'politics'); } } },
      { t: 'Görevde kalmasını iste', eff: function (s2) { var h = s2.chars[x.id]; if (h) h.loyal = CW.clamp(h.loyal + 5, 0, 100); } }
    ]; } };
})();
