// V0.9: KGB istasyonları, programlar, otomasyon ve yetki sınırları; CIA ve bölgesel servisler (tasarım §8.1, §9).
// Oyuncu KGB'ye politika verir (aylık bütçe tavanı, bölgesel öncelik ve odak, izin verilen faaliyet türleri, kabul edilen
// risk); KGB rutin işi (bilgi toplama, izleme, istasyon bakımı, izin verilen düşük riskli programlar) kendisi planlar.
// Darbe, kompromat, gerilla eğitimi, seçim müdahalesi ve NATO ülkesinde yüksek riskli operasyon her zaman oyuncu onayı ister.
// Eski düğmeler ("sol hareketlere gizli finansman", "darbe/devrim desteği", "bağımsızlık hareketini destekle",
// "ajan ağını genişlet") kaldırıldı; yerlerine programlar geldi.
// Maliyetler döviz rezervinden aylık ödenir ve dış ticaret tablosunda "Dış operasyonlar (KGB)" satırında görünür.
(function () {
  var G = CW.KGB = {};
  var K = function () { return CW.Know; }, P = function () { return CW.Polity; };
  G.REG = { WEU: 'Batı Avrupa', EEU: 'Doğu Avrupa', ME: 'Orta Doğu', AS: 'Asya', AF: 'Afrika', LA: 'Latin Amerika', NA: 'Kuzey Amerika' };
  G.FOCUS = { collect: 'Bilgi toplama', indep: 'Bağımsızlık hareketlerini izleme ve destekleme', protect: 'Dost yönetimlerin korunması', watch: 'Siyasi gelişmelerin izlenmesi', influence: 'Etki operasyonları', keep: 'Mevcut ağların korunması' };
  var EEU = { POL: 1, HUN: 1, CSK: 1, DDR: 1, ROU: 1, BGR: 1, ALB: 1, YUG: 1 };
  G.region = function (s, id) {
    var c = s.countries[id], col = s.colonies[id];
    if (col) return { mideast: 'ME', asia: 'AS', americas: 'LA', europe: 'WEU' }[CW.World.COLREG ? CW.World.COLREG[id] : ''] || 'AF';
    if (!c) return 'AF'; if (id === 'USA' || id === 'CAN') return 'NA'; if (EEU[id]) return 'EEU';
    return { europe: 'WEU', mideast: 'ME', asia: 'AS', africa: 'AF', americas: 'LA', oceania: 'AS' }[c.region] || 'AS';
  };
  // Programlar: gereken istasyon, aylık maliyet (düzey 1/2/3, milyon $), aylık ifşa riski tabanı, kategori, onay
  G.PROGS = {
    collect: { n: 'Bilgi toplama', req: 1, cost: [1.5, 3, 6], risk: 0.001, cat: 'collect', auto: 1, d: 'Tahmin aralıklarını daraltır, raporları sıklaştırır.' },
    watch: { n: 'Siyasi gelişmeleri izleme', req: 1, cost: [1, 2, 4], risk: 0.001, cat: 'collect', auto: 1, d: 'Fırsat ve riskleri erken gösterir; yabancı servis faaliyetini görmeyi kolaylaştırır.' },
    fund: { n: 'Parti ve hareket finansmanı', req: 1, cost: [2, 5, 10], risk: 0.005, cat: 'influence', foc: 1, d: 'Seçilen odağın örgütlenmesini ve seçim gücünü artırır.' },
    strike: { n: 'Sendika ve grev desteği', req: 1, cost: [2, 5, 9], risk: 0.007, cat: 'influence', foc: ['left', 'mid'], d: 'İstikrarı düşürür, solu radikalleştirir; savaş yorgunluğunda çok etkili.' },
    press: { n: 'Basın ve propaganda', req: 1, cost: [1.5, 3, 6], risk: 0.003, cat: 'influence', d: 'Kamuoyunda Moskova\'ya güveni artırır, Washington\'a güveni azaltır.' },
    indep: { n: 'Bağımsızlık hareketine destek', req: 0, cost: [2, 4, 8], risk: 0.004, cat: 'indep', colony: 1, d: 'Bağımsızlığı hızlandırır; hareketin karakterini (ve Moskova ile ilişkisini) belirler.' },
    secsvc: { n: 'Güvenlik servisi eğitimi', req: 1, cost: [3, 6, 11], risk: 0.001, cat: 'protect', d: 'Dost yönetimi CIA darbelerine ve karşı darbeye karşı dirençli kılar.' },
    elect: { n: 'Seçim müdahalesi', req: 2, cost: [8, 16, 30], risk: 0.02, cat: 'influence', ok: 1, d: 'Seçimden önceki aylarda sol bloğun şansını artırır; pahalı, ifşa riski yüksek.' },
    officers: { n: 'Subay ağı', req: 2, cost: [3, 6, 11], risk: 0.004, cat: 'influence', d: 'Yavaş (5 yıl üstü); orduda Moskova\'ya yakın subaylar. Darbeyi mümkün kılan asıl araç.' },
    kompromat: { n: 'Kompromat ve dezenformasyon', req: 2, cost: [5, 10, 18], risk: 0.012, cat: 'influence', ok: 1, d: 'Hükümeti skandalla sarsar; demokraside hükümeti düşürebilir.' },
    guerrilla: { n: 'Gerilla eğitimi ve silah', req: 2, cost: [6, 12, 22], risk: 0.01, cat: 'indep', ok: 1, colony: 2, d: 'İç savaş ya da silahlı bağımsızlık mücadelesi yolu; geri tepebilir.' },
    coup: { n: 'Darbe', req: 3, cost: [15, 15, 15], risk: 0, cat: 'coup', ok: 1, one: 1, d: 'Tek seferlik operasyon: subay ağı ve fırsat penceresi gerektirir; hazırlık 6 ay.' }
  };
  G.STLVL = [0, 0.1, 0.5, 1.5];        // istasyon bakımı (milyon $/ay; KALİBRASYON)
  G.STBUILD = [0, [10, 6], [30, 12], [80, 24]]; // kurma/yükseltme: [maliyet, ay]
  G.init = function (s) {
    var g = K().init(s);
    if (!g.prog) g.prog = {}; if (!g.log) g.log = [];
    if (!g.pol) { g.pol = { budget: 15, risk: 1, auto: true, allow: { collect: true, influence: true, indep: true, protect: true }, reg: {} }; Object.keys(G.REG).forEach(function (r) { g.pol.reg[r] = { pri: r === 'NA' || r === 'WEU' ? 2 : 1, foc: 'collect' }; }); }
    if (!s.cia) s.cia = { prog: {} };
    return g;
  };
  var isCol = function (s, id) { return !!s.colonies[id] && !s.countries[id]; };
  var nato = function (s, id) { return CW.isMember(s, 'NATO', id) || id === 'USA'; };
  // Sömürgede istasyon yok: yerel ağ küçük sayılır, destek programı yürüyorsa orta (gerilla eğitimine izin verir)
  G.lvl = function (s, id) { return isCol(s, id) ? 1 + (G.has(s, id, 'indep') ? 1 : 0) : K().lvl(s, id); };
  G.costOf = function (s, id, k, lvl) { var c = s.countries[id], g = c ? Math.sqrt(Math.max(4, c.gdp) / 50) : 0.6; return CW.round(G.PROGS[k].cost[(lvl || 1) - 1] * CW.clamp(g, 0.5, 3), 1); };
  G.log = function (s, txt, id) { var g = G.init(s); g.log.unshift({ t: s.t, txt: txt, id: id || null }); if (g.log.length > 40) g.log.length = 40; };

  // ---------- İstasyon kurma ve yükseltme ----------
  G.buildCheck = function (s, id) {
    var c = s.countries[id]; if (!c || !c.alive || id === 'SU') return 'Geçersiz ülke';
    var st = G.init(s).st[id] || { lvl: 0 }; if (st.build) return 'Yapım sürüyor (' + st.build.left + ' ay)';
    var to = st.lvl + 1; if (to > 3) return 'İstasyon zaten güçlü';
    if (!K().embassy(s, id) && to > 1) return 'Büyükelçilik yok: istasyon küçük kalır';
    var cost = G.STBUILD[to][0]; if (s.econ.reserves < cost) return 'Yetersiz döviz (' + cost + ' milyon $)';
    return null;
  };
  G.build = function (s, id) {
    var why = G.buildCheck(s, id); if (why) return CW.fail(why);
    var g = G.init(s), st = g.st[id] || (g.st[id] = { lvl: 0, since: s.t }), to = st.lvl + 1, B = G.STBUILD[to];
    s.econ.reserves -= B[0]; var spd = CW.Cap ? CW.Cap.speed(s) : 1;
    st.build = { to: to, left: Math.round(B[1] * (K().embassy(s, id) ? 1 : 1.5) / spd) };
    G.log(s, CW.cname(s, id) + ': istasyon ' + K().LVL[to] + ' düzeyine çıkarılıyor (' + st.build.left + ' ay).', id);
    return CW.ok(CW.cname(s, id) + ' istasyonu ' + K().LVL[to] + ' düzeyine çıkarılıyor: ' + st.build.left + ' ay, ' + B[0] + ' milyon $.');
  };

  // ---------- Program açma, düzey değiştirme, durdurma ----------
  G.openCheck = function (s, id, k, o) {
    var D = G.PROGS[k]; if (!D) return 'Geçersiz program';
    var col = isCol(s, id), c = s.countries[id];
    if (D.colony === 1 && !col) return 'Yalnızca sömürgelerde';
    if (!D.colony && col) return 'Sömürgede yürütülemez';
    if (!col && (!c || !c.alive || id === 'SU')) return 'Geçersiz hedef';
    var L = G.lvl(s, id); if (L < D.req) return 'İstasyon yetersiz (' + K().LVL[D.req] + ' gerekli, mevcut ' + K().LVL[Math.min(3, L)] + ')';
    var g = G.init(s); if (g.prog[id] && g.prog[id][k]) return 'Bu ülkede aynı program zaten yürüyor';
    if (k === 'coup') { if ((c.offNet || 0) < 0.6) return 'Subay ağı yetersiz (en az %60; şu an %' + CW.fmt((c.offNet || 0) * 100) + ')'; if (c.gov === 'communist' && c.suStatus === 'satellite') return 'Uydu ülkede darbe yapılmaz'; }
    if (k === 'elect' && c.gov !== 'democracy') return 'Yalnızca seçim yapılan ülkelerde';
    if (k === 'secsvc' && CW.orient(s, id) < 0.15 && c.gov !== 'communist') return 'Yalnızca dost yönetimlerde';
    if (D.foc && o && o.foc && P().get(c, o.foc) === null) return 'Bu odak bu ülkede yok';
    var lvl = (o && o.lvl) || 1, cost = G.costOf(s, id, k, lvl); if (s.econ.reserves < cost) return 'Yetersiz döviz (' + cost + ' milyon $/ay)';
    return null;
  };
  // o: { lvl: 1–3, foc: odak türü, auto: otomasyonla açıldı }
  G.open = function (s, id, k, o) {
    o = o || {}; var why = G.openCheck(s, id, k, o); if (why) return CW.fail(why);
    var g = G.init(s), D = G.PROGS[k], c = s.countries[id];
    var foc = o.foc || (Array.isArray(D.foc) ? D.foc[0] : D.foc ? (c && P().get(c, 'left') ? 'left' : (c && c.pol ? c.pol.f[0].k : null)) : null);
    (g.prog[id] = g.prog[id] || {})[k] = { lvl: CW.clamp(o.lvl || 1, 1, 3), t0: s.t, p: 0, foc: foc, heat: 0, auto: !!o.auto, last: s.t, eff: 0 };
    if (k === 'fund' && foc === 'left' && !o.auto && c && CW.Conseq) CW.Conseq.add(s, 'leftFund', id); // V0.10: yalnız oyuncunun açtığı program
    G.log(s, CW.cname(s, id) + ': ' + D.n.toLocaleLowerCase('tr') + ' başladı' + (o.auto ? ' (KGB planı)' : '') + '.', id);
    return CW.ok(D.n + ' başladı: ' + CW.cname(s, id) + ' (aylık ' + G.costOf(s, id, k, o.lvl || 1) + ' milyon $).');
  };
  G.setLvl = function (s, id, k, lvl) { var g = G.init(s), p = g.prog[id] && g.prog[id][k]; if (!p) return CW.fail('Program yok'); p.lvl = CW.clamp(lvl, 1, 3); p.auto = false; return CW.ok(G.PROGS[k].n + ': düzey ' + p.lvl); };
  G.stop = function (s, id, k, why) { var g = G.init(s); if (!g.prog[id] || !g.prog[id][k]) return CW.fail('Program yok'); delete g.prog[id][k]; if (!Object.keys(g.prog[id]).length) delete g.prog[id]; G.log(s, CW.cname(s, id) + ': ' + G.PROGS[k].n.toLocaleLowerCase('tr') + ' durduruldu' + (why ? ' (' + why + ')' : '') + '.', id); return CW.ok(G.PROGS[k].n + ' durduruldu.'); };
  G.has = function (s, id, k) { var g = G.init(s); return !!(g.prog[id] && g.prog[id][k]); };

  // ---------- Fırsat pencereleri (§9.5) ----------
  G.window = function (s, id) {
    var c = s.countries[id], w = [], col = s.colonies[id];
    if (col && !c) { if (col.war) w.push('silahlı mücadele'); if (s.countries[col.owner] && (s.countries[col.owner].ww || 0) > 0.3) w.push('sömürgecide savaş yorgunluğu'); return w; }
    if (!c) return w;
    if (c.g < 0) w.push('ekonomik kriz'); if ((c.ww || 0) > 0.3) w.push('savaş yorgunluğu');
    var ne = P().nextElection(s, c); if (ne !== null && ne - s.t <= 6) w.push('yaklaşan seçim');
    if (c.ldr && c.ldr.since !== undefined && s.t - c.ldr.since <= 6 && s.t > 6) w.push('liderlik değişimi'); if (c.scandal && s.t - c.scandal <= 6) w.push('skandal');
    return w;
  };
  G.winMult = function (s, id) { return 1 + 0.5 * G.window(s, id).length; };

  // ---------- Etkiler ----------
  var bump = function (x, f, d) { if (x) x[f] = CW.clamp(x[f] + d, 0, 1); };
  G.effect = function (s, id, k, p, eff) {
    var c = s.countries[id], col = s.colonies[id], F = p.foc && c ? P().get(c, p.foc) : null, dim = 1 - Math.min(0.6, (s.t - p.t0) / 120); // getiri azalır
    eff *= dim;
    switch (k) {
      case 'collect': case 'watch': break; // bilgi: Know katmanında
      case 'fund':
        if (F) { bump(F, 'org', 0.004 * eff * (1 - F.org)); F.sup += 0.0006 * eff; }
        if (p.foc === 'left' && c.gov !== 'communist') { var cp = CW.Influence.cp(s, c); cp.org = CW.clamp(cp.org + 0.004 * eff * (1 - cp.org), 0, 1); c.left = CW.clamp(c.left + 0.0006 * eff, 0, 0.95);
          // KALİBRASYON: hedefli parti finansmanı partinin kendi tabanını da yavaşça güçlendirir.
          if (cp.base === undefined) cp.base = cp.str; cp.base = CW.clamp(cp.base + 0.0008 * eff * (1 - cp.base), 0, 0.7);
        }
        if (P().TYPES[p.foc] && P().TYPES[p.foc].pole > 0) c.suBacked = Math.min(1, (c.suBacked || 0) + 0.01 * eff);
        break;
      case 'strike':
        c.stab = Math.max(0.02, c.stab - 0.003 * eff * (1 + 2 * (c.ww || 0)));
        var L = P().get(c, 'left'); if (L && c.cp) c.cp.org = CW.clamp(c.cp.org + 0.003 * eff, 0, 1); if (F) F.sat = Math.max(0.02, F.sat - 0.004 * eff);
        break;
      case 'press':
        if (s.rel[id]) { s.rel[id].SU.trust = CW.clamp(s.rel[id].SU.trust + 0.08 * eff, -100, 100); s.rel[id].USA.trust = CW.clamp(s.rel[id].USA.trust - 0.05 * eff, -100, 100); }
        if (c.gov !== 'communist') c.left = CW.clamp(c.left + 0.0003 * eff, 0, 0.95);
        break;
      case 'indep': if (col) { col.suSupport = (col.suSupport || 0) + 0.06 * eff; col.pr += 0.002 * eff; } break;
      case 'secsvc': var S = P().get(c, 'sec'); if (S) { bump(S, 'org', 0.004 * eff); bump(S, 'inst', 0.002 * eff); } c.shield = Math.min(0.6, (c.shield || 0) + 0.01 * eff); break;
      case 'elect': var ne = P().nextElection(s, c); if (ne !== null && ne - s.t <= 12) c.elecSU = Math.min(0.12, (c.elecSU || 0) + 0.01 * eff); break;
      case 'officers': c.offNet = Math.min(1, (c.offNet || 0) + eff / 60); var A = P().get(c, 'army'); if (A) A.sat = Math.max(0.02, A.sat - 0.001 * eff); break;
      case 'kompromat':
        if (CW.chance(s, 0.04 * eff)) {
          c.scandal = s.t; if (c.pol) { c.pol.leg = Math.max(0.05, c.pol.leg - 0.12); c.pol.f.forEach(function (x) { if (c.pol.coal.indexOf(x.k) >= 0) x.sat = Math.max(0.02, x.sat - 0.1); }); }
          if (c.gov === 'democracy') { CW.Leaders.changeDemSide(s, c, c.demSide === 'L' ? 'R' : 'L'); CW.hist(s, CW.ek(c.name, 'de') + ' skandal: hükümet düştü.', 1, 'world'); } else { c.stab = Math.max(0.02, c.stab - 0.08); CW.hist(s, CW.ek(c.name, 'de') + ' yönetimi sarsan skandal.', 1, 'world'); }
          G.log(s, CW.cname(s, id) + ': kompromat yayımlandı; hükümet sarsıldı.', id); G.stop(s, id, k, 'hedefe ulaştı');
        }
        break;
      case 'guerrilla':
        if (col) { col.suSupport = (col.suSupport || 0) + 0.04 * eff; col.armed = Math.min(1, (col.armed || 0) + eff / 36); if (col.armed >= 1 && !col.war && !col.warDone) { col.war = true; CW.Military.colonialWar(s, id); G.log(s, col.name + ': eğittiğimiz gerillalar silahlı mücadele başlattı.', id); G.stop(s, id, k, 'mücadele başladı'); } }
        else { c.guer = Math.min(1, (c.guer || 0) + eff / 36); if (c.guer >= 1 && c.stab < 0.45 && c.gov !== 'communist') { CW.Regime.civilWar(s, c); var rid = 'REB_' + id; if (s.rel[rid]) s.rel[rid].SU.trust = 60; c.guer = 0.3; G.log(s, CW.cname(s, id) + ': eğittiğimiz gerillalar iç savaş başlattı.', id); G.stop(s, id, k, 'iç savaş başladı'); } }
        break;
      case 'coup':
        p.p = Math.min(1, p.p + 1 / 6); if (p.p < 1) break;
        G.coupResolve(s, id); G.stop(s, id, k, 'operasyon tamamlandı');
        break;
    }
  };
  G.coupChance = function (s, c) {
    var A = P().get(c, 'army');
    return CW.clamp(0.15 + (c.offNet || 0) * 0.5 + (0.45 - c.stab) + (A && A.sat < 0.4 ? 0.1 : 0) - (c.shield || 0) * 0.5 - (c.bases.indexOf('USA') >= 0 ? 0.25 : 0) - (nato(s, c.id) ? 0.15 : 0), 0.05, 0.9);
  };
  G.coupResolve = function (s, c0) {
    var c = s.countries[c0], p = G.coupChance(s, c);
    if (CW.chance(s, p)) {
      var gov = CW.Regime.leftStrong(c) ? 'communist' : 'natleft';
      c.suBacked = 0.8; CW.Regime.change(s, c, { lead: 'army', gov: gov, path: 'coup' }); c.offNet = (c.offNet || 0) * 0.5; s.counters.interventions++;
      CW.Politics.factionShock(s, { hard: 4, mil: 2, reform: -4 });
      if (nato(s, c.id)) { CW.tens(s, 15); CW.Military.crisisCheck(s, 'coup_' + c.id); CW.remember(s, 'USA', 'SU', 'coup', -20, CW.ek(CW.cname(s, c.id), 'de') + ' Sovyet destekli darbe'); }
      G.log(s, CW.cname(s, c.id) + ': darbe başarılı; yeni yönetim ' + (CW.Regime.GOVTXT[gov] || gov) + '.', c.id);
    } else { c.offNet = (c.offNet || 0) * 0.3; G.expose(s, c.id, 'coup', true); G.log(s, CW.cname(s, c.id) + ': darbe girişimi başarısız; subay ağı çöktü.', c.id); }
  };

  // ---------- İfşa ve bedeller (§9.7) ----------
  G.expose = function (s, id, k, big) {
    var g = G.init(s), c = s.countries[id], col = s.colonies[id], tgt = c ? id : col ? col.owner : null; if (!tgt) return;
    g.memT = g.memT || {}; if (g.memT[tgt] === s.t && !big) return; g.memT[tgt] = s.t; // hedefe ayda en çok bir kayıt
    var mag = big ? -25 : -10; CW.remember(s, tgt, 'SU', 'intervention', mag, 'Sovyet gizli operasyonu ifşa edildi: ' + G.PROGS[k].n.toLocaleLowerCase('tr'));
    CW.remember(s, 'USA', 'SU', 'intervention', big ? -8 : -3, CW.ek(CW.cname(s, tgt), 'de') + ' Sovyet operasyonu');
    CW.tens(s, nato(s, tgt) ? (big ? 8 : 3) : (big ? 3 : 1));
    CW.Politics.factionShock(s, { reform: big ? -4 : -2, hard: 1 });
    CW.note(s, 'intel', 'Operasyon ifşa oldu: ' + CW.cname(s, id), G.PROGS[k].n + ' basına sızdı. ' + CW.cname(s, tgt) + ' ve Batı kamuoyu tepki gösteriyor.', 'country:' + tgt, big);
    G.log(s, CW.cname(s, id) + ': ' + G.PROGS[k].n.toLocaleLowerCase('tr') + ' ifşa oldu.', id);
    if (CW.Conseq) CW.Conseq.exposed(s, id, k);
    if (G.has(s, id, k) && k !== 'collect' && k !== 'watch') G.stop(s, id, k, 'ifşa');
    var st = g.st[tgt]; if (st && st.lvl > 0 && c && c.pol) { var S = P().get(c, 'sec'); if (S && S.org * S.inst > 0.25 && CW.chance(s, 0.5)) { st.lvl--; G.log(s, CW.cname(s, tgt) + ': diplomatlarımız sınır dışı edildi; istasyon ' + K().LVL[st.lvl] + ' düzeyine indi.', tgt); } }
  };

  // ---------- Aylık ----------
  G.month = function (s) {
    var g = G.init(s), spend = 0, spd = CW.Cap ? CW.Cap.speed(s) : 1, q = s.intel.q || 0.3;
    // İstasyonlar: yapım, bakım, karşı istihbarat
    Object.keys(g.st).forEach(function (id) {
      var st = g.st[id], c = s.countries[id]; if (!c || !c.alive) { delete g.st[id]; return; }
      if (st.build) { spend += G.STBUILD[st.build.to][0] / 24; if (--st.build.left <= 0) { st.lvl = st.build.to; delete st.build; G.log(s, CW.cname(s, id) + ': istasyon ' + K().LVL[st.lvl] + ' düzeyine ulaştı.', id); } }
      var bloc = c.suStatus === 'satellite' || c.suStatus === 'soviet'; if (!bloc) spend += G.STLVL[st.lvl];
      if (st.lvl > 0 && !bloc && c.pol) {
        var S = P().get(c, 'sec'), ci = S ? S.org * S.inst : 0.1, np = g.prog[id] ? Object.keys(g.prog[id]).length : 0;
        if (CW.chance(s, 0.0012 * st.lvl * ci * (nato(s, id) ? 1.5 : 1) * (1 + np * 0.3) * (1.3 - q * 0.6))) { st.lvl--; CW.remember(s, id, 'SU', 'violation', -6, 'Sovyet diplomatlar casuslukla suçlanıp sınır dışı edildi'); CW.note(s, 'intel', CW.cname(s, id) + ' Sovyet diplomatları sınır dışı etti', 'Karşı istihbarat ağımızın bir kısmını çökertti; istasyon ' + K().LVL[st.lvl] + ' düzeyine indi.', 'country:' + id); G.log(s, CW.cname(s, id) + ': karşı istihbarat istasyonu çökertti (' + K().LVL[st.lvl] + ').', id); }
      }
    });
    // Programlar
    Object.keys(g.prog).forEach(function (id) {
      var c = s.countries[id], col = s.colonies[id];
      if ((!c || !c.alive) && !col) { delete g.prog[id]; return; }
      Object.keys(g.prog[id] || {}).forEach(function (k) {
        var pr = g.prog[id] && g.prog[id][k]; if (!pr) return; var D = G.PROGS[k];
        if (G.lvl(s, id) < D.req && k !== 'coup') { G.stop(s, id, k, 'istasyon yetersiz'); return; }
        var cost = G.costOf(s, id, k, pr.lvl); if (s.econ.reserves < cost + spend) { pr.paused = true; return; } pr.paused = false;
        spend += cost;
        var eff = [0.5, 1, 1.6][pr.lvl - 1] * spd * G.winMult(s, id) * (c && c.shield && (k === 'officers' || k === 'coup' || k === 'kompromat') ? 1 - c.shield : 1);
        pr.eff = CW.round(eff, 2);
        G.effect(s, id, k, pr, eff);
        if (!g.prog[id] || !g.prog[id][k]) return;
        // İfşa: düzey ve süreyle artar; istihbarat kalitesi ve risk politikası (temkinli KGB daha az risk alır, daha az etki)
        var age = s.t - pr.t0, ci = c && c.pol && P().get(c, 'sec') ? 0.6 + P().get(c, 'sec').org * P().get(c, 'sec').inst : 0.8;
        pr.heat = CW.round(D.risk * pr.lvl * (1 + age / 36) * ci * (1.3 - q * 0.6), 5);
        if (D.risk && CW.chance(s, pr.heat)) G.expose(s, id, k, k === 'elect' || k === 'kompromat' || k === 'guerrilla');
      });
    });
    G.auto(s, spend);
    G.proposals(s);
    G.recordSpend(s, spend);
    if (s.t % 3 === 2 && !s._fc) G.quarter(s);
    G.cia(s);
    G.regional(s);
    // Yavaş sönümlenmeler
    Object.keys(s.countries).forEach(function (id) { var c = s.countries[id]; if (!c.alive) return; if (c.shield && !G.has(s, id, 'secsvc')) c.shield = CW.round(c.shield * 0.99, 3); if (c.elecSU) c.elecSU = CW.round(c.elecSU * 0.97, 3); if (c.offNet && !G.has(s, id, 'officers')) c.offNet = CW.round(c.offNet * 0.995, 3); });
    s.econ.reserves -= spend; g.spent = CW.round(spend, 1); if (s.econ.trade) s.econ.trade.covert = CW.round(spend * 12);
  };

  // ---------- Otomasyon (§9.1–9.3): bütçe ve yetki içinde rutin işler ----------
  G.importance = function (s, id) { var c = s.countries[id]; return c ? c.gdp + (s.intel.watch.indexOf(id) >= 0 ? 200 : 0) + (CW.World.atWar(s, id) ? 50 : 0) : 0; };
  G.auto = function (s, spent) {
    var g = G.init(s), pol = g.pol; if (!pol.auto || s.t % 3 !== 0) return;
    var room = pol.budget - spent; if (room <= 0) return;
    var cand = [];
    Object.keys(s.countries).forEach(function (id) {
      var c = s.countries[id]; if (!c.alive || id === 'SU' || /^(INS|REB|MUJ)_/.test(id) || c.suStatus === 'satellite' || c.suStatus === 'soviet') return;
      var R = pol.reg[G.region(s, id)] || { pri: 1, foc: 'collect' }; if (!R.pri) return;
      var L = G.lvl(s, id), imp = G.importance(s, id) * R.pri;
      if (L >= 1 && pol.allow.collect && !G.has(s, id, 'collect')) cand.push({ id: id, k: 'collect', w: imp });
      if (R.foc === 'watch' && L >= 1 && !G.has(s, id, 'watch')) cand.push({ id: id, k: 'watch', w: imp * 1.2 });
      if (R.foc === 'protect' && pol.allow.protect && L >= 1 && CW.orient(s, id) > 0.3 && !G.has(s, id, 'secsvc')) cand.push({ id: id, k: 'secsvc', w: imp * 1.5 });
      if (R.foc === 'influence' && pol.allow.influence && L >= 1 && c.gov !== 'communist' && P().get(c, 'left') && !G.has(s, id, 'fund') && !(nato(s, id) && pol.risk < 2)) cand.push({ id: id, k: 'fund', w: imp * (1 + c.left) });
      if (R.foc === 'influence' && pol.allow.influence && pol.risk >= 1 && L >= 1 && !G.has(s, id, 'press')) cand.push({ id: id, k: 'press', w: imp * 0.8 });
    });
    Object.keys(s.colonies).forEach(function (t) { if (s.countries[t]) return; var R = pol.reg[G.region(s, t)] || {}; if (R.foc === 'indep' && pol.allow.indep && R.pri && !G.has(s, t, 'indep')) cand.push({ id: t, k: 'indep', w: 40 * R.pri }); });
    // V0.9 (§16.3): KGB başkanının yeteneği otomasyonda hedef seçiminin kalitesidir (zayıf başkan önemsiz hedeflere de kaynak ayırır)
    if (CW.Ministers) cand.forEach(function (x) { x.w *= Math.max(0.2, 1 + 0.8 * CW.Ministers.noise(s, 'security', x.id + x.k)); });
    cand.sort(function (a, b) { return b.w - a.w; });
    for (var i = 0; i < cand.length && room > 0; i++) {
      var x = cand[i], cost = G.costOf(s, x.id, x.k, 1); if (cost > room) continue;
      if (G.open(s, x.id, x.k, { lvl: 1, auto: true }).ok) room -= cost;
    }
  };
  // Onay gerektiren öneri: subay ağı hazır ve fırsat penceresi açık → oyuncuya dosya
  G.proposals = function (s) {
    var g = G.init(s); if (s.t % 6 !== 0 || s.decisions.some(function (d) { return d.ev === 'kgb_proposal'; })) return;
    var best = null; Object.keys(s.countries).forEach(function (id) { var c = s.countries[id]; if (!c.alive || (c.offNet || 0) < 0.6 || G.has(s, id, 'coup') || G.lvl(s, id) < 3) return; var cr = K().coupRisk(s, id); if (cr.hidden || cr.v < 0.15) return; if (!best || c.offNet > best.n) best = { id: id, n: c.offNet }; });
    if (best) CW.Events.queue(s, 'kgb_proposal', { id: best.id, k: 'coup' });
  };

  // ---------- CIA ve bölgesel servisler (§9.6) ----------
  // ABD aynı programları kendi çıkar hesabıyla yürütür: Moskova'ya yakın ya da solu güçlü, istikrarı zayıf ülkelerde sağ odakları
  // finanse eder, subay ağı kurar, koşullar olgunlaşınca darbe dener. Oyuncu bunları istasyonu ölçüsünde görür (Know.foreignOps).
  G.ciaOpen = function (s, c) {
    var C = G.init(s) && s.cia; if (!P().real(c) || C.prog[c.id]) return;
    if (CW.Statesmanship) { var budget = CW.Statesmanship.usBudget(s); if (budget.cash < CW.TUNE.geo.covertCost) return; budget.cash -= CW.TUNE.geo.covertCost; budget.spent += CW.TUNE.geo.covertCost; }
    var right = ['army', 'biz', 'rel', 'mon', 'land'].filter(function (k) { return P().get(c, k); })[0] || 'army';
    C.prog[c.id] = { t0: s.t, fund: right, off: 0 };
    C.arch = C.arch || []; C.arch.push({ id: c.id, t0: s.t, fund: right }); if (C.arch.length > 200) C.arch.splice(0, 50); // V0.9: arşivler açıldığında gösterilir
    if (K().lvl(s, c.id) >= 2 || G.has(s, c.id, 'watch')) CW.Intel.leak(s, c.id); // izleyebildiğimiz ülkede tespit şansı
  };
  G.cia = function (s) {
    var C = G.init(s) && s.cia;
    Object.keys(C.prog).forEach(function (id) {
      var c = s.countries[id], pr = C.prog[id]; if (!c || !c.alive || c.suStatus === 'satellite') { delete C.prog[id]; return; }
      if (CW.Statesmanship) { var budget = CW.Statesmanship.usBudget(s); if (pr.paidT !== s.t) { if (budget.cash < CW.TUNE.geo.covertMonthly) return; budget.cash -= CW.TUNE.geo.covertMonthly; budget.spent += CW.TUNE.geo.covertMonthly; pr.paidT = s.t; } else return; }
      var sh = 1 - (c.shield || 0), F = P().get(c, pr.fund);
      if (F) { F.org = CW.clamp(F.org + 0.003 * sh, 0, 1); F.sup += 0.0004 * sh; }
      c.usBacked = Math.min(1, (c.usBacked || 0) * 0.98 + 0.02 * sh); c.subv = Math.min(0.2, (c.subv || 0) + 0.004 * sh);
      pr.off = Math.min(1, pr.off + sh / 48);
      if (pr.off >= 0.7 && c.stab < 0.38 && c.gov !== 'military' && CW.chance(s, 0.025 * sh)) { c.usBacked = 1; CW.Regime.change(s, c, { lead: 'army', path: 'coup' }); delete C.prog[id]; return; }
      if (s.t - pr.t0 > 120 || (c.gov === 'military' || c.gov === 'authoritarian') && CW.orient(s, id) < -0.1) delete C.prog[id]; // amaç gerçekleşti ya da vazgeçildi
    });
  };
  G.ciaSeen = function (s, id) { var pr = s.cia && s.cia.prog[id]; if (!pr) return null; var L = Math.min(3, K().lvl(s, id)), w = G.has(s, id, 'watch'); if (L < 2 && !w) return null; var seen = L >= 3 || (CW.hashStr(id + 'cia' + pr.t0) % 100) < (w ? 80 : 55); return seen ? { since: pr.t0, fund: pr.fund, off: L >= 3 ? pr.off : null } : null; };
  // Karşı hamle: ifşa et (CIA programı biter; Washington'un itibarı ve ülkenin ABD'ye güveni düşer)
  G.exposeCIA = function (s, id) {
    var seen = G.ciaSeen(s, id); if (!seen) return CW.fail('Bu ülkede tespit edilmiş CIA faaliyeti yok');
    delete s.cia.prog[id]; var c = s.countries[id]; c.usBacked = 0; c.subv = 0;
    CW.remember(s, id, 'USA', 'intervention', -15, 'CIA operasyonu ifşa edildi'); CW.remember(s, id, 'SU', 'aid', 4, 'Moskova CIA operasyonunu ortaya çıkardı'); CW.tens(s, 2);
    CW.hist(s, CW.ek(CW.cname(s, id), 'de') + ' CIA operasyonu Sovyet basınında ifşa edildi.', 1, 'world'); G.log(s, CW.cname(s, id) + ': CIA programı ifşa edildi.', id);
    return CW.ok('CIA operasyonu ifşa edildi.');
  };
  // Bölgesel servisler: kendi bölgelerinde rakiplerindeki yakın odakları sınırlı biçimde destekler
  G.RSVC = { ISR: { reg: 'mideast', k: 'reg' }, EGY: { reg: 'mideast', k: 'nat' }, ZAF: { reg: 'africa', k: 'army' }, CUB: { reg: 'americas', k: 'left' } };
  G.regional = function (s) {
    s.rsvc = s.rsvc || {};
    Object.keys(G.RSVC).forEach(function (a) {
      var A = s.countries[a], R = G.RSVC[a]; if (!A || !A.alive) { delete s.rsvc[a]; return; }
      var cur = s.rsvc[a];
      if (!cur || s.t - cur.t0 > 60) { var riv = CW.Ties.rivalsOf(s, a, 40).filter(function (x) { var X = s.countries[x.id]; return X && X.region === R.reg && P().real(X) && P().get(X, R.k); }); s.rsvc[a] = riv.length ? { id: riv[0].id, k: R.k, t0: s.t } : null; cur = s.rsvc[a]; }
      if (!cur) return; var X = s.countries[cur.id], F = X && P().get(X, cur.k); if (F) F.org = CW.clamp(F.org + 0.002, 0, 1);
    });
  };

  // Son üç gerçek aylık ödeme; eski kayıtta eksik geçmiş uydurulmaz.
  G.recordSpend = function (s, amount) {
    if (typeof amount !== 'number' || !isFinite(amount) || amount < 0) return false;
    var g = G.init(s), hist = (g.spendHist || []).filter(function (x) { return x.t < s.t && x.t >= s.t - 2; });
    hist.push({ t: s.t, amount: CW.round(amount, 1) }); g.spendHist = hist.slice(-3); g.spent = CW.round(amount, 1);
    return true;
  };
  G.averageSpend = function (s) {
    var h = G.init(s).spendHist || [];
    if (h.length !== 3 || h[2].t < s.t - 1 || h[2].t > s.t || h[1].t !== h[0].t + 1 || h[2].t !== h[1].t + 1) return null;
    return CW.round((h[0].amount + h[1].amount + h[2].amount) / 3, 1);
  };

  // ---------- Rapor özeti ----------
  // V0.9 (§20): üç aylık KGB raporu — tek bildirim: harcama, programlar, ifşalar, tespit edilen yabancı faaliyet, istasyonlar
  G.quarter = function (s) {
    var g = G.init(s), since = s.t - 3, lg = g.log.filter(function (l) { return l.t > since; }), sm = G.summary(s);
    var cia = Object.keys(s.cia && s.cia.prog || {}).filter(function (id) { return !!G.ciaSeen(s, id); });
    if (!sm.progs && !lg.length && !cia.length) return;
    var txt = (sm.avg3 === null ? 'Son ay dış operasyon harcaması ' + CW.fmt(sm.spent, 1) + ' milyon $. Üç aylık ortalama için yeterli kayıt yok' : 'Son üç ayda dış operasyonlara ayda ortalama ' + CW.fmt(sm.avg3, 1) + ' milyon $ harcandı') + ' (yeni otomatik programlar için aylık tavan ' + g.pol.budget + '). Yürüyen program: ' + sm.progs + '; istasyonlar: güçlü ' + sm.stations[3] + ', orta ' + sm.stations[2] + ', küçük ' + sm.stations[1] + '.' +
      (lg.length ? ' Önemli gelişmeler: ' + lg.slice(0, 4).map(function (l) { return l.txt; }).join(' ') : '') +
      (cia.length ? ' Tespit edilen CIA faaliyeti: ' + cia.slice(0, 5).map(function (id) { return CW.cname(s, id); }).join(', ') + '.' : '');
    CW.note(s, 'intel', 'KGB üç aylık raporu', txt, 'intel');
  };
  G.summary = function (s) {
    var g = G.init(s), n = 0, st = [0, 0, 0, 0]; Object.keys(g.prog).forEach(function (id) { n += Object.keys(g.prog[id]).length; }); Object.keys(g.st).forEach(function (id) { st[g.st[id].lvl]++; });
    return { progs: n, stations: st, spent: g.spent || 0, avg3: G.averageSpend(s), budget: g.pol.budget, log: g.log.slice(0, 12) };
  };

  // Onay dosyası: KGB'nin önerdiği yüksek riskli operasyon
  CW.Events.DEFS.kgb_proposal = { id: 'kgb_proposal', cat: 'intel', critical: false, repeat: true, title: 'KGB onay istiyor: darbe operasyonu', cond: function () { return false; },
    text: function (s, x) { var c = s.countries[x.id]; if (!c) return 'Hedef artık yok.'; var cr = K().coupRisk(s, x.id); return CW.ek(CW.cname(s, x.id), 'de') + ' kurduğumuz subay ağı hazır (%' + CW.fmt((c.offNet || 0) * 100) + '). KGB tahminine göre rejim değişikliği koşulları ' + (cr.hidden ? 'belirsiz' : '%' + CW.fmt(cr.lo * 100) + '–%' + CW.fmt(cr.hi * 100)) + '. Operasyon 6 ay hazırlık ister; başarısızlık ağır itibar kaybı demektir' + (nato(s, x.id) ? '; bir NATO ülkesinde darbe büyük bir Batı krizi başlatır' : '') + '. Yeni yönetimin bize bağlı kalacağının garantisi yoktur.'; },
    opts: function (s, x) { return [
      { t: 'Onayla: darbe hazırlığı başlasın', ok: function (s2) { return G.openCheck(s2, x.id, 'coup', {}); }, eff: function (s2) { G.open(s2, x.id, 'coup', {}); } },
      { t: 'Ağı koru, şimdilik bekle', eff: function () { } },
      { t: 'Subay ağını dağıt', eff: function (s2) { var c = s2.countries[x.id]; if (c) c.offNet = 0; if (G.has(s2, x.id, 'officers')) G.stop(s2, x.id, 'officers', 'Moskova kararı'); } }
    ]; } };
})();
