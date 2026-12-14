// V0.9: Dünya ülkelerinde iç siyaset (tasarım §7.1–7.4).
// Her ülkede 4–6 güç odağı: { k: tür, sup: toplumsal destek (ülke toplamı 1), org: örgütlenme, inst: devlet içindeki güç,
// sat: yönetimden memnuniyet }. Hükümet bir koalisyona dayanır (c.pol.coal: odak türleri); meşruiyet (c.pol.leg) ayrı bir değerdir.
// İstikrarın yapısal tabanı koalisyonun gücü ve memnuniyeti + meşruiyet − dışarıdaki örgütlü hoşnutsuzluktan çıkar
// (World.countries bunu ekonomi, savaş ve yıkıcı faaliyet etkileriyle birleştirir).
// Geriye dönük bağ: sosyalist olmayan ülkelerde sol odağın desteği c.left'e, örgütlenmesi komünist partinin örgütüne (c.cp.org)
// eşitlenir; c.left ve c.cp'yi değiştiren eski kod (finansman, seçim, yasaklama) böylece odaklara yansır.
// Ülke profilleri veridir (46 gündem ülkesi); diğerleri yönetim türü, bölge ve gelir düzeyinden şablon profil alır.
(function () {
  var P = CW.Polity = {};
  // Odak türleri: ad, eksen tercihleri (eco −1…+1, kutup −1 ABD … +1 SSCB, sov 0…1)
  P.TYPES = {
    army: { n: 'Ordu', eco: 0, pole: -0.2, sov: 0.7 },
    sec: { n: 'Güvenlik kurumları', eco: 0, pole: 0, sov: 0.6 },
    party: { n: 'Parti bürokrasisi', eco: 0.7, pole: 0.4, sov: 0.5 },
    cadre: { n: 'Devrimci kadrolar', eco: 0.9, pole: 0.3, sov: 0.8 },
    reform: { n: 'Ekonomik reformcular', eco: -0.2, pole: -0.2, sov: 0.5 },
    left: { n: 'Sol hareketler ve sendikalar', eco: 0.7, pole: 0.5, sov: 0.5 },
    nat: { n: 'Milliyetçiler', eco: 0.2, pole: -0.1, sov: 0.9 },
    rel: { n: 'Dinî çevreler', eco: -0.1, pole: -0.3, sov: 0.8 },
    mon: { n: 'Monarşi yanlıları', eco: -0.4, pole: -0.5, sov: 0.5 },
    biz: { n: 'İş dünyası', eco: -0.8, pole: -0.6, sov: 0.3 },
    land: { n: 'Toprak sahipleri ve kırsal güçler', eco: -0.5, pole: -0.4, sov: 0.5 },
    mid: { n: 'Kent orta sınıfı', eco: -0.4, pole: -0.4, sov: 0.5 },
    stu: { n: 'Öğrenciler ve aydınlar', eco: 0.4, pole: 0.1, sov: 0.7 },
    reg: { n: 'Bölgesel ve etnik hareketler', eco: 0, pole: 0, sov: 0.9 },
    mov: { n: 'Ulusal siyasi hareket', eco: 0.3, pole: 0, sov: 0.8 }
  };
  // Yönetim türüne göre koalisyon (profilde bulunan türler)
  P.COAL = {
    communist: ['party', 'cadre', 'sec', 'army'], military: ['army', 'sec', 'land', 'biz'], monarchy: ['mon', 'land', 'rel', 'army'],
    authoritarian: ['army', 'sec', 'biz', 'land', 'rel'], natleft: ['nat', 'army', 'mov', 'left', 'stu'], relnat: ['rel', 'nat', 'land'], colonial: []
  };
  P.LEFTB = { left: 1, stu: 1, mov: 0.5, nat: 0.5, reg: 0.5, mid: 0.45, rel: 0.15, land: 0.1 }; // c.left radikal sol + sendikalar; ılımlı sol orta sınıfın bir kısmıdır // seçimde sol blok ağırlığı (geri kalanı sağ blok)
  P.LEG0 = { democracy: 0.65, monarchy: 0.5, communist: 0.45, military: 0.25, authoritarian: 0.3, natleft: 0.45, relnat: 0.45, colonial: 0.3 };
  P.GOVNAME = { natleft: 'Milliyetçi-solcu yönetim', relnat: 'Dinî-milliyetçi yönetim' };

  // ---------- Profiller (KALİBRASYON: tarihsel yapıya dayalı yaklaşık başlangıç değerleri) ----------
  // 'tür:destek/örgüt/kurumsal' — destekler sonradan normalize edilir; sol odağın desteği c.left'ten gelir
  var PROF = {
    FRA: 'army:.08/.7/.6 sec:.04/.6/.5 left:.25/.7/.15 nat:.25/.6/.5 biz:.2/.6/.6 mid:.12/.4/.4 stu:.06/.5/.1',
    GBR: 'army:.05/.7/.5 left:.3/.8/.4 biz:.25/.7/.6 mid:.3/.5/.5 reg:.05/.3/.05',
    BRD: 'army:.04/.5/.3 left:.25/.6/.3 biz:.25/.7/.6 rel:.25/.6/.5 mid:.21/.5/.4',
    ITA: 'army:.05/.5/.4 left:.3/.8/.2 rel:.3/.7/.6 biz:.2/.6/.5 mid:.1/.4/.3 stu:.05/.4/.05',
    ESP: 'army:.2/.8/.8 rel:.25/.6/.6 mon:.05/.3/.2 biz:.15/.5/.4 land:.15/.5/.5 left:.1/.2/.02 reg:.1/.4/.05',
    PRT: 'army:.2/.7/.7 sec:.05/.7/.6 rel:.25/.5/.5 biz:.15/.5/.5 land:.2/.4/.4 left:.1/.3/.02 stu:.05/.3/.02',
    GRC: 'army:.15/.8/.7 mon:.1/.5/.5 rel:.2/.5/.4 left:.2/.5/.05 mid:.2/.4/.3 biz:.15/.5/.4',
    YUG: 'party:.35/.8/.8 army:.15/.8/.6 sec:.08/.8/.6 reform:.12/.5/.3 reg:.3/.5/.1',
    POL: 'party:.3/.7/.8 army:.1/.7/.5 sec:.07/.7/.6 rel:.3/.7/.05 reform:.12/.4/.2 nat:.06/.4/.05 stu:.05/.4/.02',
    CAN: 'army:.04/.5/.3 biz:.3/.7/.6 mid:.35/.5/.5 left:.15/.5/.2 reg:.16/.5/.2',
    EGY: 'army:.2/.8/.8 nat:.25/.6/.5 rel:.25/.6/.2 land:.15/.5/.4 mon:.05/.3/.2 left:.1/.4/.05',
    ISR: 'army:.15/.9/.7 left:.35/.8/.6 rel:.15/.6/.3 nat:.2/.7/.3 biz:.15/.6/.4',
    SAU: 'mon:.35/.8/.9 rel:.35/.8/.6 army:.1/.5/.4 nat:.1/.3/.05 biz:.1/.4/.2',
    IRN: 'mon:.15/.6/.6 rel:.25/.7/.3 army:.15/.7/.6 nat:.2/.6/.5 left:.15/.6/.1 biz:.1/.5/.3',
    IRQ: 'mon:.1/.5/.7 army:.2/.7/.5 nat:.25/.6/.2 rel:.2/.5/.2 land:.15/.5/.5 left:.1/.5/.02 reg:.15/.6/.05',
    SYR: 'army:.25/.8/.8 nat:.3/.7/.4 rel:.2/.5/.2 land:.1/.4/.3 left:.15/.5/.05',
    TUR: 'army:.18/.8/.8 nat:.2/.5/.3 rel:.25/.4/.2 left:.08/.3/.02 biz:.14/.5/.5 mid:.15/.4/.4',
    CHN: 'party:.35/.9/.8 cadre:.25/.8/.6 army:.15/.9/.6 reform:.1/.4/.3 reg:.15/.3/.1',
    IND: 'mov:.4/.8/.8 reg:.2/.5/.2 land:.15/.5/.3 biz:.1/.5/.3 left:.1/.5/.05 rel:.05/.4/.05',
    PAK: 'army:.2/.8/.7 mov:.2/.5/.5 rel:.25/.5/.3 land:.2/.5/.5 reg:.15/.5/.05',
    AFG: 'mon:.2/.5/.7 rel:.3/.6/.4 land:.25/.5/.5 army:.1/.5/.4 left:.05/.3/.02 reg:.1/.4/.1',
    IDN: 'mov:.3/.6/.6 army:.2/.8/.6 rel:.25/.6/.2 left:.15/.6/.1 reg:.1/.4/.05',
    MYS: 'mov:.35/.6/.6 biz:.2/.5/.4 rel:.2/.5/.3 left:.1/.5/.02 reg:.15/.4/.1',
    JPN: 'biz:.3/.8/.7 mid:.25/.6/.5 left:.25/.7/.2 land:.15/.6/.4 army:.03/.3/.2 stu:.02/.5/.02',
    KOR: 'army:.2/.8/.7 sec:.08/.8/.6 biz:.15/.5/.4 land:.2/.4/.3 stu:.12/.5/.02 left:.05/.2/.01',
    TWN: 'army:.2/.8/.7 sec:.1/.8/.7 party:.15/.8/.6 biz:.25/.5/.3 land:.15/.4/.3',
    DRV: 'party:.35/.9/.8 cadre:.3/.9/.6 army:.25/.9/.6 reform:.05/.2/.1',
    PRK: 'party:.4/.9/.8 cadre:.25/.9/.6 army:.25/.9/.7 sec:.1/.9/.7',
    AUS: 'biz:.3/.7/.6 mid:.3/.6/.5 left:.3/.8/.4 army:.05/.5/.3',
    ZAF: 'nat:.15/.8/.8 biz:.15/.7/.6 army:.1/.8/.6 sec:.05/.8/.6 left:.15/.4/.01 reg:.4/.4/.01',
    NGA: 'reg:.4/.6/.3 army:.15/.6/.4 mov:.2/.5/.5 rel:.15/.5/.2 biz:.1/.4/.2',
    ETH: 'mon:.25/.6/.8 rel:.2/.6/.4 land:.25/.5/.5 army:.15/.6/.5 reg:.1/.4/.02 stu:.05/.3/.01',
    SOM: 'nat:.4/.6/.5 reg:.3/.5/.2 army:.15/.6/.4 rel:.15/.4/.2',
    DZA: 'nat:.35/.8/.6 army:.25/.8/.6 left:.15/.5/.1 rel:.15/.5/.1 land:.1/.3/.1',
    MAR: 'mon:.3/.7/.8 rel:.2/.5/.4 nat:.2/.6/.3 army:.1/.6/.4 land:.15/.4/.4 left:.05/.3/.01',
    LBY: 'mon:.25/.4/.7 rel:.3/.5/.3 army:.15/.5/.4 nat:.2/.4/.1 reg:.1/.3/.1',
    GHA: 'mov:.4/.7/.6 army:.15/.6/.4 reg:.2/.5/.1 biz:.1/.4/.2 left:.15/.4/.1',
    COD: 'reg:.45/.5/.2 army:.2/.5/.4 mov:.2/.4/.3 biz:.15/.4/.3',
    AGO: 'reg:.35/.6/.2 left:.3/.6/.1 nat:.2/.5/.1 army:.15/.5/.4',
    CUB: 'army:.2/.7/.8 biz:.15/.6/.5 land:.15/.5/.4 mid:.2/.4/.2 left:.15/.5/.02 stu:.15/.6/.02',
    BRA: 'army:.15/.8/.6 biz:.2/.6/.5 land:.2/.6/.5 mid:.2/.4/.3 left:.15/.5/.05 rel:.1/.5/.2',
    ARG: 'army:.18/.8/.7 mov:.3/.8/.6 biz:.15/.6/.4 land:.15/.6/.4 mid:.12/.5/.3 left:.1/.4/.02',
    MEX: 'mov:.4/.8/.9 army:.1/.6/.4 biz:.15/.6/.4 land:.15/.4/.3 left:.1/.4/.05 rel:.1/.4/.1',
    CHL: 'army:.1/.7/.5 biz:.2/.6/.5 land:.15/.5/.4 mid:.2/.5/.4 left:.25/.6/.2 rel:.1/.5/.2',
    VEN: 'army:.25/.8/.8 biz:.2/.6/.5 mid:.15/.4/.2 left:.15/.5/.02 mov:.25/.5/.05',
    COL: 'army:.15/.7/.6 land:.25/.6/.5 biz:.2/.6/.5 rel:.15/.5/.3 left:.15/.5/.02 mid:.1/.4/.2'
  };
  P.PROF = PROF;
  var parse = function (str) { return str.split(' ').map(function (x) { var a = x.split(':'), v = a[1].split('/'); return { k: a[0], sup: +v[0], org: +v[1], inst: +v[2], sat: 0.5 }; }); };
  // Şablon: yönetim türü + gelir düzeyi
  P.template = function (c) {
    var rich = CW.clamp((c.gdp / Math.max(0.1, c.pop)) / 6, 0, 1), L = c.left || 0.1, f;
    switch (c.gov) {
      case 'communist': f = 'party:.35/.8/.8 cadre:.2/.8/.6 army:.15/.8/.6 sec:.08/.8/.6 reform:.12/.4/.2' + (c.suStatus === 'satellite' ? ' nat:.1/.3/.05 stu:.05/.3/.02' : ''); break;
      case 'monarchy': f = 'mon:.25/.6/.8 land:.25/.5/.5 rel:.2/.6/.4 army:.15/.6/.5 mid:.1/.3/.1'; break;
      case 'military': f = 'army:.2/.8/.8 sec:.05/.7/.6 land:.2/.5/.4 biz:.15/.5/.4 rel:.15/.5/.2 stu:.1/.4/.02'; break;
      case 'authoritarian': f = 'army:.15/.7/.7 sec:.05/.7/.6 biz:.2/.5/.5 land:.25/.5/.5 nat:.15/.5/.3 stu:.1/.4/.02'; break;
      case 'natleft': f = 'nat:.3/.7/.7 army:.2/.7/.6 mov:.15/.6/.5 rel:.15/.5/.1 stu:.1/.5/.2'; break;
      case 'relnat': f = 'rel:.35/.8/.8 nat:.2/.6/.5 army:.15/.6/.4 land:.15/.5/.3 mid:.1/.4/.1'; break;
      default: f = 'army:.08/.6/.4 biz:' + (0.15 + rich * 0.15).toFixed(2) + '/.6/.5 mid:' + (0.1 + rich * 0.2).toFixed(2) + '/.5/.4 land:' + (0.3 - rich * 0.2).toFixed(2) + '/.5/.4 rel:.15/.5/.3 stu:.07/.4/.05';
    }
    var F = parse(f);
    if (c.gov !== 'communist' && !F.some(function (x) { return x.k === 'left'; })) F.push({ k: 'left', sup: L, org: 0.3, inst: 0.03, sat: 0.4 });
    return F;
  };
  P.newPol = function (s, c) {
    var F = PROF[c.id] && c.gov !== 'communist' === !/party/.test(PROF[c.id]) ? parse(PROF[c.id]) : P.template(c);
    c.pol = { f: F, coal: [], leg: P.LEG0[c.gov] || 0.4, since: s.t, gov: c.gov };
    if (c.gov !== 'communist') P.syncLeft(s, c);
    P.norm(c.pol.f); P.coalition(s, c);
    P.resat(s, c);
    return c.pol;
  };
  P.resat = function (s, c) { var war = CW.World.atWar(s, c.id); c.pol.f.forEach(function (x) { x.sat = CW.round(P.satTarget(s, c, x, c.pol.coal.indexOf(x.k) >= 0, war), 3); }); };
  P.norm = function (F, keep) { var t = 0, kk = 0; F.forEach(function (x) { if (x.k === keep) kk = x.sup; else t += x.sup; }); var room = Math.max(0.01, 1 - kk); F.forEach(function (x) { if (x.k !== keep) x.sup = CW.round(t > 0 ? x.sup / t * room : room / Math.max(1, F.length - 1), 3); }); };
  P.get = function (c, k) { var F = c.pol ? c.pol.f : []; for (var i = 0; i < F.length; i++) if (F[i].k === k) return F[i]; return null; };
  P.pow = function (x) { return x.sup * 0.4 + x.org * 0.3 + x.inst * 0.3; }; // etkili siyasi güç

  // Sol odak ↔ c.left ve komünist parti örgütü
  P.syncLeft = function (s, c) {
    var L = P.get(c, 'left'); if (!L) { L = { k: 'left', sup: c.left || 0.05, org: 0.3, inst: 0.03, sat: 0.4 }; c.pol.f.push(L); }
    L.sup = CW.clamp(c.left || 0, 0.01, 0.95); var cp = CW.Influence ? CW.Influence.cp(s, c) : null;
    if (cp) { L.org = CW.round(CW.clamp(cp.org, 0.02, 1), 3); L.inst = CW.round(CW.clamp(L.inst, cp.legal ? 0.02 : 0.005, cp.legal ? 0.6 : 0.05), 3); }
    P.norm(c.pol.f, 'left');
  };

  // Koalisyon: yönetim türünden; demokraside seçimi kazanan blok
  P.coalition = function (s, c) {
    var F = c.pol.f, has = function (k) { return F.some(function (x) { return x.k === k; }); }, out;
    if (c.gov === 'democracy') {
      var leftSide = c.demSide === 'L';
      out = F.filter(function (x) { var w = P.LEFTB[x.k] || 0; return leftSide ? w >= 0.45 : w < 0.9 && x.k !== 'army'; }).map(function (x) { return x.k; });
      if (leftSide && !(c.leftGov) && out.indexOf('left') >= 0 && out.length > 1) out = out.filter(function (k) { return k !== 'left'; }).concat(['mid']).filter(has); // komünistsiz merkez-sol
      if (leftSide && c.leftGov && out.indexOf('left') < 0 && has('left')) out.push('left');
    } else out = (P.COAL[c.gov] || []).filter(has);
    if (c.pol.extra) out = out.concat(c.pol.extra.filter(has)); // geçişte genişletilmiş koalisyon
    out = out.filter(function (k, i) { return out.indexOf(k) === i; });
    if (!out.length) out = F.slice().sort(function (a, b) { return P.pow(b) - P.pow(a); }).slice(0, 2).map(function (x) { return x.k; });
    c.pol.coal = out;
    return out;
  };

  // ---------- Türetilen değerler ----------
  // Odağın yönetimden beklediği ile yönetimin konumu arasındaki fark
  P.lean = function (s, c) { return CW.orient(s, c.id); };
  P.cx = function (s, c) { var nb = 0, B = c.bases || []; for (var i = 0; i < B.length; i++) if (B[i] === 'USA' || B[i] === 'SU') nb++; return { lean: CW.orient(s, c.id), foreign: nb * 0.06 + Math.max(0, (c.dep || 0) - 40) * 0.002 }; };
  // ctx (isteğe bağlı): aynı ülke için ay içinde bir kez hesaplanan yönelim ve yabancı varlık
  P.satTarget = function (s, c, x, inC, war, cx) {
    var T = P.TYPES[x.k] || { eco: 0, pole: 0, sov: 0.5 };
    if (!cx) cx = P.cx(s, c);
    var v = 0.55 + (inC ? 0.15 : -0.05) - Math.abs(T.eco - (c.eco || 0)) * 0.18 - Math.abs(T.pole - cx.lean) * 0.08 + CW.clamp((c.g - 0.03) * 1.5, -0.08, 0.08); // ekonominin istikrara doğrudan etkisi World.countries'te
    if (x.k === 'nat' || x.k === 'mov' || x.k === 'stu') v -= cx.foreign; // yabancı varlık
    if (war) v -= x.k === 'stu' || x.k === 'left' ? 0.06 : x.k === 'army' ? -0.03 : 0.03;
    if (CW.Regime) v += CW.Regime.wwSat(c, x.k); // savaş yorgunluğu
    if (x.k === 'left' && c.cp && !c.cp.legal && c.gov !== 'communist') v -= 0.1;
    return CW.clamp(v, 0.02, 0.98);
  };
  // İstikrarın yapısal tabanı (World.countries içindeki eski "0,55 + meşruiyet − kutuplaşma" yerine)
  P.stabBase = function (s, c) {
    if (!c.pol) return 0.55;
    var F = c.pol.f, all = 0, coal = 0, disc = 0;
    F.forEach(function (x) { var p = P.pow(x); all += p; if (c.pol.coal.indexOf(x.k) >= 0) coal += p * x.sat; else disc += p * Math.max(0, 0.5 - x.sat) * 2 * x.org; });
    if (all <= 0) return 0.55;
    if (c.gov === 'democracy') disc *= 0.4; // demokraside muhalefet sandığa yönelir
    return 0.245 + 0.5 * coal / all + 0.3 * c.pol.leg - 0.45 * disc / all; // KALİBRASYON: V0.8.8 ortalama istikrarına denk
  };
  // Dışarıdaki örgütlü hoşnutsuzluk (0…~0,4) ve en hoşnutsuz güçlü odak
  P.discontent = function (s, c) { if (!c.pol) return { v: 0, k: null }; var all = 0, d = 0, top = null, tv = 0; c.pol.f.forEach(function (x) { var p = P.pow(x); all += p; if (c.pol.coal.indexOf(x.k) >= 0) return; var v = p * Math.max(0, 0.5 - x.sat) * 2 * x.org; d += v; if (v > tv) { tv = v; top = x.k; } }); return { v: all ? d / all : 0, k: top }; };
  P.legTarget = function (s, c) {
    var v = (P.LEG0[c.gov] || 0.4) + (c.g - 0.03) * 3 - (c.warDamage || 0) * 0.002 + (s.t - (c.govSince || 0) > 120 && c.gov !== 'democracy' ? 0.05 : 0);
    var r = s.rel[c.id]; if (r && c.gov !== 'democracy') v += (Math.max(r.SU.trust, r.USA.trust) > 30 ? 0.03 : 0); // büyük güç tanıması
    return CW.clamp(v, 0.05, 0.95);
  };
  var real = function (c) { return c && c.alive && c.id !== 'SU' && c.id !== 'USA' && !/^(INS|REB|MUJ)_/.test(c.id); };
  P.real = real;

  P.init = function (s) {
    Object.keys(s.countries).forEach(function (id) { var c = s.countries[id]; if (!real(c) || c.pol) return; P.newPol(s, c); if (c.gov === 'democracy' && !c.demSide) { c.demSide = (CW.Leaders && CW.Leaders.demSideOf(c)) || (P.vote(s, c) > 0.5 ? 'L' : 'R'); P.coalition(s, c); P.resat(s, c); } });
  };
  // ---------- Aylık ----------
  P.month = function (s) {
    var y = CW.year(s.t);
    Object.keys(s.countries).forEach(function (id) {
      var c = s.countries[id]; if (!real(c)) return;
      if (!c.pol) P.newPol(s, c);
      var pol = c.pol;
      if (pol.gov !== c.gov) { var oldG = pol.gov; pol.gov = c.gov; pol.since = s.t; P.regime(s, c); if (CW.Regime && oldG) CW.Regime.begin(s, c, oldG, null, c.gov === 'democracy' || c.leftGov ? 'election' : null); } // başka modülün yaptığı değişiklik (seçim, liderler, olaylar)
      if (c.gov !== 'communist') P.syncLeft(s, c);
      // Sovyet bloku (§7.10): Moskova'nın tavrı odak dengesine yansır — reform ya da ulusal çizgi o odağı yönetime taşır,
      // bastırılmış ayaklanma dışarıdaki odakların örgütünü kırar ama meşruiyeti de aşındırır
      var SS = s.sats && s.sats[id], crushed = SS && SS.crushed && s.t - SS.crushed < 120;
      if (SS && c.suStatus === 'satellite') { var want = SS.lt === 'reform' ? 'reform' : SS.lt === 'national' ? 'nat' : null; var ex = want ? [want] : null; if (JSON.stringify(pol.extra || null) !== JSON.stringify(ex)) { if (ex) pol.extra = ex; else delete pol.extra; P.coalition(s, c); } }
      var war = CW.World.atWar(s, id), rich = CW.clamp((c.gdp / Math.max(0.1, c.pop)) / 6, 0, 1), cx = P.cx(s, c), presence = cx.foreign > 0.05;
      var sig = c.gov + (c.demSide || '') + (c.leftGov ? 1 : 0); if (pol.sig !== sig || s.t % 12 === 0) { pol.sig = sig; P.coalition(s, c); } // seçim ya da hükümet değişince
      pol.f.forEach(function (x) {
        var inC = pol.coal.indexOf(x.k) >= 0;
        // Toplumsal değişim: kalkınma iş dünyasını, orta sınıfı ve üniversiteyi büyütür; kırsal güçleri küçültür
        var dS = 0;
        if (x.k === 'biz' || x.k === 'mid') dS = 0.00012 * (0.5 + rich) * (c.g > 0 ? 1 : 0);
        else if (x.k === 'land') dS = -0.00015 * (0.4 + rich);
        else if (x.k === 'stu') dS = 0.00006 * (0.5 + rich) + (war ? 0.0002 : 0);
        else if (x.k === 'nat' || x.k === 'mov') dS = presence ? 0.00015 : 0;
        if (x.k !== 'left' || c.gov === 'communist') x.sup = Math.max(0.005, x.sup + dS);
        // Kurumsal güç: koalisyondakiler devlete yerleşir, dışarıdakiler aşınır (ordu ve güvenlik her rejimde bir tabanı korur)
        var instT = inC ? 0.75 : x.k === 'army' ? 0.45 : x.k === 'sec' ? 0.35 : x.k === 'left' && c.cp && !c.cp.legal ? 0.01 : 0.12;
        if (x.k !== 'left' || c.gov === 'communist') x.inst = CW.round(x.inst + (instT - x.inst) * 0.01, 3);
        // Örgütlenme: baskıcı rejimlerde dışarıdaki odaklar zayıflar (sol odağın örgütü komünist partiden gelir)
        if (x.k !== 'left' || c.gov === 'communist') { var orgT = inC ? 0.7 : (c.gov === 'democracy' ? 0.55 : crushed ? 0.15 : 0.35); x.org = CW.round(x.org + (orgT - x.org) * 0.005, 3); }
        x.sat = CW.round(x.sat + (P.satTarget(s, c, x, inC, war, cx) - x.sat) * 0.05, 3);
      });
      if (c.gov !== 'communist') P.norm(pol.f, 'left'); else P.norm(pol.f);
      pol.leg = CW.round(pol.leg + (P.legTarget(s, c) - (crushed ? 0.1 : 0) - pol.leg) * 0.03, 3);
    });
  };
  // Rejim değişti: koalisyon yeniden kurulur, yeni yönetimin meşruiyeti düşük başlar, eski koalisyon kurumsal güç kaybeder
  P.regime = function (s, c) {
    var pol = c.pol, old = pol.coal.slice(); delete pol.extra;
    if (c.gov === 'communist' && !pol.f.some(function (x) { return x.k === 'party'; })) {
      var L = P.get(c, 'left'); pol.f = pol.f.filter(function (x) { return x.k !== 'left' && x.k !== 'biz' && x.k !== 'mon'; });
      pol.f.push({ k: 'party', sup: Math.max(0.2, L ? L.sup : 0.2), org: L ? L.org : 0.5, inst: 0.5, sat: 0.7 }, { k: 'cadre', sup: 0.1, org: 0.7, inst: 0.4, sat: 0.7 });
      if (!pol.f.some(function (x) { return x.k === 'sec'; })) pol.f.push({ k: 'sec', sup: 0.04, org: 0.6, inst: 0.4, sat: 0.6 });
      P.norm(pol.f);
    }
    if (c.gov !== 'communist' && pol.f.some(function (x) { return x.k === 'party'; })) { // parti yönetiminden çıkış: parti sol harekete döner
      pol.f.forEach(function (x) { if (x.k === 'party') { x.k = 'left'; x.inst = 0.05; } }); pol.f = pol.f.filter(function (x) { return x.k !== 'cadre'; });
    }
    if (c.gov === 'natleft' && !P.get(c, 'nat')) pol.f.push({ k: 'nat', sup: 0.2, org: 0.6, inst: 0.5, sat: 0.7 });
    if (c.gov === 'relnat' && !P.get(c, 'rel')) pol.f.push({ k: 'rel', sup: 0.25, org: 0.7, inst: 0.5, sat: 0.7 });
    P.norm(pol.f, c.gov !== 'communist' ? 'left' : null);
    P.coalition(s, c);
    pol.f.forEach(function (x) { var was = old.indexOf(x.k) >= 0, is = pol.coal.indexOf(x.k) >= 0; if (was && !is) { x.inst *= 0.6; x.sat = Math.min(x.sat, 0.3); } if (is && !was) { x.inst = Math.max(x.inst, 0.45); x.sat = Math.max(x.sat, 0.65); } });
    pol.leg = Math.min(pol.leg, (P.LEG0[c.gov] || 0.4) * 0.7);
  };

  // ---------- Seçim (demokrasilerde): odakların etkili gücüyle; ekonomi iktidarı ödüllendirir ya da cezalandırır ----------
  P.vote = function (s, c) {
    if (!c.pol) P.newPol(s, c);
    var L = 0, R = 0;
    c.pol.f.forEach(function (x) { var w = P.LEFTB[x.k] || 0, p = x.sup * 0.7 + x.org * x.sup * 0.6; if (x.k === 'left' && c.cp && !c.cp.legal) p *= 0.35; if (x.k === 'army') return; L += p * w; R += p * (1 - w); });
    var share = L / Math.max(0.01, L + R), inc = c.demSide === 'L' ? 1 : c.demSide === 'R' ? -1 : 0;
    var p = 0.3 + 0.5 * share + inc * (c.g - 0.03) * 2.5; // iyi ekonomi iktidarı tutar (KALİBRASYON)
    return CW.clamp(p, 0.1, 0.9);
  };
  P.nextElection = function (s, c) { if (c.gov !== 'democracy') return null; var k = 54 - ((CW.hashStr(c.id) + s.t) % 54); return s.t + (k === 54 ? 0 : k); };

  // ---------- Ülke dosyası özeti ----------
  P.summary = function (s, c) {
    if (!c || !c.pol) return null;
    var F = c.pol.f.slice().sort(function (a, b) { return P.pow(b) - P.pow(a); });
    return {
      gov: c.gov, leg: c.pol.leg, coal: c.pol.coal.map(function (k) { return P.TYPES[k] ? P.TYPES[k].n : k; }),
      focs: F.map(function (x) { return { k: x.k, n: P.TYPES[x.k] ? P.TYPES[x.k].n : x.k, sup: x.sup, org: x.org, inst: x.inst, sat: x.sat, pow: P.pow(x), inC: c.pol.coal.indexOf(x.k) >= 0 }; }),
      next: P.nextElection(s, c), stabBase: P.stabBase(s, c)
    };
  };
})();
