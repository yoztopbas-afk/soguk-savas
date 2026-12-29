// V0.9: Rejim değişikliği, geçiş dönemi, yükümlülük geçişleri ve savaş yorgunluğu (tasarım §7.5–7.8, §7.10).
// Rejim değişikliğinin sonucunu eylemi yapan odak ve diğer odakların tepkisi belirler; dış destek olasılığı artırır,
// sonucu belirlemez. Güçlü ve örgütlü sol yoksa sosyalist rejim çıkmaz. Yeni yönetim otomatik olarak kimsenin müttefiki
// olmaz: ittifak üyeliği, yabancı üsler ve savaş katılımları her biri kendi takvimiyle gözden geçirilir.
(function () {
  var R = CW.Regime = {};
  var P = function () { return CW.Polity; };
  var GOVTXT = { communist: 'sosyalist yönetim', natleft: 'milliyetçi-solcu yönetim', military: 'askerî yönetim', authoritarian: 'sağ otoriter yönetim', democracy: 'çok partili yönetim', monarchy: 'monarşi', relnat: 'dinî-milliyetçi yönetim' };
  var LEADER = { communist: 'Devrimci yönetim', natleft: 'Milliyetçi-solcu yönetim', military: 'Askerî cunta', authoritarian: 'Ulusal kurtuluş hükümeti', democracy: 'Geçici sivil hükümet', monarchy: 'Restorasyon hükümeti', relnat: 'Dinî-milliyetçi yönetim' };
  R.GOVTXT = GOVTXT;

  // ---------- Kim harekete geçer ----------
  // Dışarıdaki odaklar: etkili güç × hoşnutsuzluk × örgüt. Ordu kurumsal gücüyle, koalisyonda olsa da darbe yapabilir.
  // Dış destek ilgili kutba yakın odakların ağırlığını artırır.
  R.actors = function (s, c) {
    var pol = c.pol, out = [];
    pol.f.forEach(function (x) {
      var T = P().TYPES[x.k] || { pole: 0 }, inC = pol.coal.indexOf(x.k) >= 0, w;
      if (x.k === 'army' || x.k === 'sec') w = (x.inst * 0.7 + x.org * 0.3) * Math.max(0.05, 1 - x.sat) * (x.k === 'army' ? 1.2 : 0.6) * (c.gov === 'communist' ? 0.3 : 1); // tek parti rejiminde ordu partinin denetiminde
      else w = P().pow(x) * Math.max(0.05, 1 - x.sat) * (0.3 + x.org) * (inC ? 0.25 : 1);
      if (c.suBacked) w *= 1 + c.suBacked * Math.max(0, T.pole + 0.2) * 2;
      if (c.usBacked) w *= 1 + c.usBacked * Math.max(0, 0.2 - T.pole) * 2 * (1 - (c.shield || 0));
      if ((x.k === 'army' || x.k === 'sec') && c.shield) w *= 1 - c.shield * 0.5; // eğitilmiş güvenlik servisi darbeleri zorlaştırır
      out.push({ k: x.k, w: w });
    });
    return out.sort(function (a, b) { return b.w - a.w; });
  };
  // KALİBRASYON: genel sol destek tek başına devrimci parti gücü değildir; dış destek bu koşulların yerine geçmez.
  R.leftStrong = function (c) { var L = P().get(c, 'left'), cp = c.cp || {}; return !!(L && L.sup >= 0.25 && L.org >= 0.35 && cp.org >= 0.35 && cp.str >= Math.max(0.15, L.sup * 0.4)); };
  // Sonuç yönetim türü: önde olan odak + diğerlerinin gücü
  R.outcome = function (s, c, lead) {
    var pw = function (k) { var x = P().get(c, k); return x ? P().pow(x) : 0; }, L = P().get(c, 'left');
    var armyStrong = pw('army') > 0.45;
    if (c.gov === 'communist') { // sosyalist yönetimden çıkış yalnızca tek parti düzeni gerçekten çözülürken; aksi halde parti içi değişim
      var x0 = P().get(c, lead), all = 0; c.pol.f.forEach(function (y) { all += P().pow(y); });
      var collapse = x0 && all && P().pow(x0) / all > 0.3 && (CW.year(s.t) >= 1985 || (s.flags.erosion || 0) > 10 || c.stab < 0.08);
      if (!collapse) return 'communist';
      if (lead === 'rel' || lead === 'mid' || lead === 'biz' || lead === 'stu') return 'democracy';
      if (lead === 'nat' || lead === 'reform' || lead === 'reg') return 'natleft';
      if (lead === 'army' || lead === 'sec') return 'military';
      return 'communist';
    }
    switch (lead) {
      case 'left': case 'cadre': case 'party': return R.leftStrong(c) ? 'communist' : 'natleft';
      case 'stu': return R.leftStrong(c) ? 'natleft' : 'democracy';
      case 'nat': case 'mov': return (L && L.sup >= 0.2) || (c.suBacked || 0) > 0.3 ? 'natleft' : armyStrong ? 'military' : 'authoritarian';
      case 'army': case 'sec':
        // Nasır tipi subaylar: milliyetçiler güçlü ve hoşnutsuz, ekonomi devletçi ise ordu milliyetçi-solcu yönetim kurar
        var N = P().get(c, 'nat'); if (N && N.sup >= 0.2 && N.sat < 0.4 && (c.eco > 0.1 || (c.suBacked || 0) > 0.3)) return 'natleft';
        return 'military';
      case 'rel': return 'relnat';
      case 'mon': return 'monarchy';
      case 'land': return 'authoritarian';
      case 'biz': case 'mid': case 'reform': return armyStrong && c.gov !== 'military' ? 'authoritarian' : 'democracy';
      default: return armyStrong ? 'military' : 'authoritarian';
    }
  };
  var leadOf = function (s, c, forced) {
    if (forced === 'left') return P().get(c, 'left') ? 'left' : 'nat';
    if (forced === 'right') return 'army';
    var A = R.actors(s, c).slice(0, 3), tot = A.reduce(function (a, x) { return a + x.w; }, 0), r = CW.rng(s) * tot;
    for (var i = 0; i < A.length; i++) { r -= A[i].w; if (r <= 0) return A[i].k; }
    return A.length ? A[0].k : 'army';
  };

  // ---------- Rejim değişikliği ----------
  // opts: { forced: 'left'|'right', lead, gov, path: 'coup'|'revolution'|'foreign'|'counter', why }
  R.change = function (s, c, opts) {
    opts = opts || {}; if (opts.gov && !GOVTXT[opts.gov]) return c.gov; if (!c.pol) P().newPol(s, c);
    var old = c.gov, lead = opts.lead || leadOf(s, c, opts.forced), gov = opts.gov || R.outcome(s, c, lead);
    if (c.suStatus === 'satellite' && old === 'communist' && gov === 'natleft') gov = 'communist';
    if (gov === 'communist' && old !== 'communist' && !R.leftStrong(c)) gov = 'natleft'; // uydu: reformcu-milliyetçi parti yönetimi
    var inner = gov === old && old === 'communist' && !opts.gov; // parti içi değişim: rejim aynı, çizgi ve kadro değişir
    if (gov === old && !opts.gov && !inner) gov = lead === 'army' ? (old === 'military' ? 'authoritarian' : 'military') : old;
    var T = P().TYPES[lead] || { eco: 0, pole: 0, sov: 0.5 };
    var path = opts.path || (lead === 'army' || lead === 'sec' ? 'coup' : 'revolution');
    c.gov = gov; c.govSince = s.t; c.stab = 0.45; if (c.ldr && old !== gov) c.ldr.diverged = true;
    c.eco = CW.clamp((c.eco || 0) * 0.5 + T.eco * 0.5 + (gov === 'communist' ? 0.3 : 0), -1, 1);
    c.sov = CW.clamp((c.sov || 0.5) * 0.7 + T.sov * 0.3, 0.05, 0.98);
    c.leader = inner ? (lead === 'reform' ? 'Reformcu parti yönetimi' : lead === 'nat' || lead === 'reg' ? 'Milliyetçi parti yönetimi' : lead === 'cadre' ? 'Radikal parti yönetimi' : 'Yeni parti yönetimi') : c.suStatus === 'satellite' && gov === 'communist' && old === 'communist' ? 'Reformcu-milliyetçi parti yönetimi' : LEADER[gov] || 'Yeni yönetim';
    if (inner && lead === 'reform' && c.flags && !c.flags.reformed && CW.World.canReform(s, c)) c.flags.reformed = s.t;
    c.relBase = c.relBase || {}; c.relBase.SU = (c.relBase.SU || 0) + T.pole * 35; c.relBase.USA = (c.relBase.USA || 0) - T.pole * 35;
    if (c.suStatus === 'satellite' && gov !== 'communist') { if (CW.Needs) CW.Needs.mark(s, c, 'sosyalist yönetim devrildi'); c.suStatus = 'none'; }
    if (c.suStatus === 'satellite' && old === 'communist' && gov === 'communist') c.relBase.SU -= 40;
    if (c.usBacked > 0.3 && T.pole < 0) { CW.remember(s, c.id, 'USA', 'coup', 10, 'ABD destekli değişiklik yeni yönetimi iktidara getirdi'); CW.tens(s, 2); }
    if (c.suBacked > 0.3 && T.pole > 0) CW.remember(s, c.id, 'SU', 'aid', 8, 'Sovyet destekli değişiklik yeni yönetimi iktidara getirdi');
    c.suBacked = 0; c.usBacked = 0;
    CW.Memory.leaderChanged(s, c.id);
    if (gov === 'democracy') { c.demSide = null; c.demSide = P().vote(s, c) > 0.5 ? 'L' : 'R'; c.leftGov = false; } else { delete c.demSide; c.leftGov = false; }
    c.pol.gov = gov; P().regime(s, c);
    if (gov === 'democracy' && CW.Leaders) CW.Leaders.demProfile(s, c, c.demSide, true);
    R.begin(s, c, old, lead, path);
    if (inner) { CW.hist(s, CW.ek(c.name, 'de') + ' parti içi değişim: ' + c.leader.toLocaleLowerCase('tr') + ' (önde: ' + (P().TYPES[lead] ? P().TYPES[lead].n.toLocaleLowerCase('tr') : lead) + ').', 2, 'world'); CW.news(s, CW.ek(c.name, 'de') + ' parti yönetimi değişti', null, 1, 'world'); return gov; }
    var how = { coup: 'askerî darbe', revolution: lead === 'left' || lead === 'cadre' ? 'devrim' : 'ayaklanma', foreign: 'dış müdahale', counter: 'karşı darbe', election: 'seçim', succession: 'halefiyet' }[path] || 'yönetim değişikliği';
    CW.hist(s, CW.ek(c.name, 'de') + ' ' + how + ': ' + (old === gov ? 'hükümet düştü, ' + (GOVTXT[gov] || gov) + ' sürüyor' : (GOVTXT[old] || old) + ' yerine ' + (GOVTXT[gov] || gov)) + ' (önde: ' + (P().TYPES[lead] ? P().TYPES[lead].n.toLocaleLowerCase('tr') : lead) + ').', 2, 'world');
    CW.news(s, CW.ek(c.name, 'de') + ' ' + how, {
      su: T.pole > 0.1 ? c.name + ' halkı emperyalist kuklaları devirdi.' : CW.ek(c.name, 'de') + ' gerici güçler halkın iradesini çiğnedi.',
      west: T.pole > 0.1 ? CW.ek(c.name, 'de') + ' kaos: Moskova\'ya yakın gruplar iktidarı ele geçirdi.' : CW.ek(c.name, 'de') + ' yeni yönetim düzeni sağlamaya çalışıyor.',
      nam: CW.ek(c.name, 'deki') + ' iktidar değişikliği bölgesel dengeleri sarsıyor.' }, 2, 'world');
    CW.note(s, 'world', c.name + ': ' + how, 'Yeni yönetim: ' + (GOVTXT[gov] || gov) + '. Geçiş dönemi başladı; ittifak, üs ve savaş yükümlülükleri yeni hükümetin önceliklerine göre gözden geçirilecek.', 'country:' + c.id);
    return gov;
  };

  // Rejim nasıl değişirse değişsin (darbe, seçim, olay, liderler modülü): geçiş dönemi ve yükümlülük takvimi başlar
  R.begin = function (s, c, old, lead, path) {
    var pol = c.pol; pol.hist = pol.hist || []; pol.hist.push({ t: s.t, from: old, to: c.gov, by: lead || null, how: path || null }); if (pol.hist.length > 12) pol.hist.shift();
    pol.tr = { t0: s.t, v: 0.3, from: old, oldCoal: (P().COAL[old] || []).slice(), by: lead || null, fails: 0 };
    R.obligations(s, c);
  };

  // ---------- Yükümlülük geçişleri (§7.7) ----------
  // Yeni koalisyonun kutup eğilimi: koalisyon odaklarının güçle ağırlıklı tercihi
  R.lean = function (s, c) { var t = 0, w = 0; c.pol.f.forEach(function (x) { if (c.pol.coal.indexOf(x.k) < 0) return; var p = P().pow(x); t += p * (P().TYPES[x.k] ? P().TYPES[x.k].pole : 0); w += p; }); return w ? t / w : 0; };
  var WEST = ['NATO', 'SEATO', 'CENTO', 'ANZUS'], EAST = ['WARSAW'];
  R.obligations = function (s, c) {
    var L = R.lean(s, c), pol = c.pol; pol.obl = [];
    var add = function (o) { pol.obl.push(o); };
    WEST.forEach(function (k) { if (CW.isMember(s, k, c.id) && L > 0.05) add({ k: 'org', id: k, due: s.t + 6 + Math.round(CW.rnd(s, 0, 12)) }); });
    EAST.forEach(function (k) { if (CW.isMember(s, k, c.id) && L < -0.05) add({ k: 'org', id: k, due: s.t + 6 + Math.round(CW.rnd(s, 0, 12)) }); });
    (c.bases || []).forEach(function (b) { if ((b === 'USA' && L > 0.05) || (b === 'SU' && L < -0.05) || ((b === 'USA' || b === 'SU') && c.sov > 0.8)) add({ k: 'base', id: b, due: s.t + 12 + Math.round(CW.rnd(s, 0, 24)) }); });
    s.wars.forEach(function (w) { if (!w.active) return; ['supA', 'supB'].forEach(function (sd) { if (w[sd].indexOf(c.id) >= 0) add({ k: 'war', id: w.id, side: sd, due: s.t + 3 + Math.round(CW.rnd(s, 0, 9)) }); }); });
  };
  // Gözden geçirme kararı: yeni koalisyonun eğilimi, egemenlik, iki kutba güven ve tehdit
  R.review = function (s, c, o) {
    var L = R.lean(s, c), r = s.rel[c.id] || { SU: { trust: 0, threat: 0 }, USA: { trust: 0, threat: 0 } }, sov = c.sov === undefined ? 0.5 : c.sov;
    var east = o.id === 'WARSAW' || o.id === 'SU';
    var ideo = (c.gov === 'communist' ? 0.3 : c.gov === 'natleft' ? 0.1 : c.gov === 'democracy' || c.gov === 'monarchy' ? -0.1 : 0) * (east ? -1 : 1); // sosyalist yönetim Batı ittifakında kalmayı zor bulur
    var score = (east ? -L : L) + ideo + (sov - 0.5) * 0.8 + (east ? r.USA.trust - r.SU.trust : r.SU.trust - r.USA.trust) / 100 - (east ? r.USA.threat : r.SU.threat) / 150;
    return score;
  };
  R.monthObl = function (s, c) {
    var pol = c.pol; if (!pol.obl || !pol.obl.length) return;
    pol.obl = pol.obl.filter(function (o) {
      if (s.t < o.due) return true;
      var sc = R.review(s, c, o), D = CW.Diplomacy;
      if (o.k === 'org' && CW.isMember(s, o.id, c.id)) {
        var org = s.orgs[o.id], nm = org ? org.name.replace(/ \(.*\)/, '') : o.id;
        if (sc > 0.6) { D.leaveOrg(s, o.id, c.id); CW.hist(s, c.name + ' yeni yönetimiyle ' + CW.ek(nm, 'den') + ' ayrıldı.', 2, 'diplomacy'); }
        else if (sc > 0.25) { c.flags['partial_' + o.id] = s.t; if (o.id === 'NATO') c.flags.nato_partial = s.t; CW.hist(s, c.name + ' ' + CW.ek(nm, 'in') + ' askerî kanadından çekildi; siyasi üyeliği sürüyor.', 2, 'diplomacy'); }
        else CW.news(s, c.name + ' ' + nm + ' üyeliğini sürdürme kararı aldı', null, 1, 'diplomacy');
      }
      if (o.k === 'base' && c.bases.indexOf(o.id) >= 0 && sc > 0.2) {
        c.bases = c.bases.filter(function (b) { return b !== o.id; }); CW.remember(s, o.id === 'SU' ? c.id : c.id, o.id, 'snub', -6, CW.ek(CW.cname(s, o.id), 'in') + ' üsleri kapatıldı');
        CW.hist(s, c.name + ' ' + CW.ek(CW.cname(s, o.id), 'in') + ' askerî üslerini kapattı.', 2, 'diplomacy');
      }
      if (o.k === 'war') { var w = s.wars.filter(function (x) { return x.id === o.id && x.active; })[0]; if (w && sc > 0) { w[o.side] = w[o.side].filter(function (m) { return m !== c.id; }); CW.news(s, c.name + ' ' + CW.ek(w.name, 'den') + ' çekildi', null, 1, 'military'); } }
      return false;
    });
  };

  // ---------- Geçiş dönemi (§7.6): açık sonuçlu kurumsallaşma ----------
  R.monthTr = function (s, c) {
    var pol = c.pol, tr = pol.tr; if (!tr) return;
    var coalSat = 0, n = 0, army = P().get(c, 'army'), oldPow = 0, all = 0, ecoSpread = 0, ecos = [];
    pol.f.forEach(function (x) { var p = P().pow(x); all += p; if (pol.coal.indexOf(x.k) >= 0) { coalSat += x.sat; n++; ecos.push(P().TYPES[x.k] ? P().TYPES[x.k].eco : 0); } if (tr.oldCoal.indexOf(x.k) >= 0 && pol.coal.indexOf(x.k) < 0) oldPow += p * (1 - x.sat); });
    coalSat = n ? coalSat / n : 0.4; if (ecos.length > 1) ecoSpread = Math.max.apply(null, ecos) - Math.min.apply(null, ecos);
    var r = s.rel[c.id], recog = r && Math.max(r.SU.trust, r.USA.trust) > 20 ? 0.004 : 0, aid = (c.dep || 0) > 30 || (c.aidUS || 0) > 0.5 ? 0.004 : 0;
    var armyT = army ? (pol.coal.indexOf('army') >= 0 ? 0.004 : (army.sat - 0.45) * 0.03) : 0;
    var d = (coalSat - 0.5) * 0.04 + (pol.leg - 0.35) * 0.03 + armyT + CW.clamp((c.g - 0.02) * 0.4, -0.01, 0.01) + recog + aid
      - (CW.World.atWar(s, c.id) ? 0.008 : 0) - (all ? oldPow / all : 0) * 0.04 - ecoSpread * 0.006 + CW.gauss(s) * 0.006 + 0.006;
    tr.v = CW.round(tr.v + d, 3);
    if (tr.v >= 1) { delete pol.tr; pol.leg = Math.min(0.95, pol.leg + 0.08); CW.hist(s, CW.ek(c.name, 'de') + ' yeni yönetim kurumsallaştı.', 1, 'world'); return; }
    // Ilımlı koalisyon: uzun ve kararsız geçişte yönetim en yakın dış odağı koalisyona alır
    if (s.t - tr.t0 >= 24 && tr.v < 0.6 && !pol.extra) {
      var cand = pol.f.filter(function (x) { return pol.coal.indexOf(x.k) < 0 && x.k !== 'left'; }).sort(function (a, b) { return Math.abs((P().TYPES[a.k] || {}).eco - c.eco) - Math.abs((P().TYPES[b.k] || {}).eco - c.eco); })[0];
      if (cand) { pol.extra = [cand.k]; P().coalition(s, c); cand.inst = Math.max(cand.inst, 0.4); cand.sat = Math.max(cand.sat, 0.55); CW.news(s, CW.ek(c.name, 'de') + ' yönetim tabanını genişletti: ' + P().TYPES[cand.k].n.toLocaleLowerCase('tr') + ' hükümete katıldı', null, 1, 'world'); }
    }
    if (tr.v > 0) return;
    // Başarısız geçiş: eski rejimin dönüşü, yeni askerî yönetim, iç savaş, ideolojik kayma ya da uzun istikrarsızlık
    tr.fails++;
    var oldShare = all ? oldPow / all : 0, armyPow = army ? P().pow(army) : 0;
    if (oldShare > 0.3 && tr.from && tr.from !== c.gov && tr.from !== 'colonial') { R.change(s, c, { gov: tr.from, lead: (P().COAL[tr.from] || ['army'])[0], path: 'counter' }); return; }
    if (armyPow > 0.45 && c.gov !== 'military' && (!army || pol.coal.indexOf('army') < 0 || army.sat < 0.4)) { R.change(s, c, { lead: 'army', gov: 'military', path: 'coup' }); return; }
    if (c.gov === 'communist' && tr.fails >= 2 && !R.leftStrong(c) && c.suStatus !== 'satellite') { R.change(s, c, { lead: 'nat', gov: 'natleft', path: 'revolution' }); return; }
    var L = P().get(c, 'left');
    if (c.gov !== 'communist' && L && L.org > 0.45 && c.left > 0.3 && CW.chance(s, 0.4)) { c.stab = Math.min(c.stab, 0.2); tr.v = 0.2; CW.Military.aiWar && R.civilWar(s, c); return; }
    c.stab = Math.max(0.05, c.stab - 0.1); tr.v = 0.25; CW.news(s, CW.ek(c.name, 'de') + ' yeni yönetim tutunamıyor: istikrarsızlık sürüyor', null, 1, 'world');
  };
  R.civilWar = function (s, c) {
    var id = 'REB_' + c.id; if (s.countries[id] && s.countries[id].alive) return;
    s.countries[id] = { id: id, name: c.name + ' devrimci gerillaları', terr: [], region: c.region, gov: 'communist', eco: 0.8, gdp: 0.5, pop: 0.5, mil: Math.max(2, c.mil * 0.4), stab: 0.6, suStatus: 'none', leader: 'Gerilla önderliği', g: 0, left: 0.8, debt: 0, bases: [], flags: {}, aidSU: 0, aidUS: 0, warDamage: 0, alive: true, govSince: s.t, cul: 0 };
    s.rel[id] = { SU: { trust: 40, econ: 0, mil: 0, threat: 0 }, USA: { trust: -50, econ: 0, mil: 0, threat: 0 } };
    var w = CW.Military.startWar(s, id, c.id, { type: 'civil', terr: c.terr.slice(0, 1), ctrl0: 0.2, name: c.name + ' İç Savaşı', insurgent: id }); if (w) w.goal = 'revolution';
  };

  // ---------- Savaş yorgunluğu (§7.8) ----------
  // Süren her savaş (sömürge savaşları dahil) yorgunluk biriktirir; aynı anda birden çok savaş yükü katlar.
  R.wars = function (s, id) { var n = 0; s.wars.forEach(function (w) { if (w.active && (w.a.indexOf(id) >= 0 || w.b.indexOf(id) >= 0)) n++; }); return n; };
  R.monthWW = function (s, c) {
    var n = R.wars(s, c.id);
    c.ww = CW.round(n ? Math.min(1.5, (c.ww || 0) + 0.004 * n + (c.warDamage || 0) * 0.0002) : (c.ww || 0) * 0.97, 4);
    if (c.ww < 0.05) { if (!n) c.ww = 0; return; }
    // Sol, öğrenciler ve aydınlar radikalleşir ve örgütlenir; ekonomi yavaşlar (KALİBRASYON)
    if (c.gov !== 'communist') { c.left = CW.clamp(c.left + c.ww * 0.004, 0, 0.95); if (c.cp) c.cp.org = CW.clamp(c.cp.org + c.ww * 0.004, 0, 1); }
    var st = P().get(c, 'stu'); if (st) { st.sup += c.ww * 0.0004; st.org = Math.min(1, st.org + c.ww * 0.002); }
    c.gdp *= 1 - c.ww * 0.0004;
  };
  // Memnuniyet etkisi (Polity.satTarget çağırır)
  R.wwSat = function (c, k) { var w = c.ww || 0; if (!w) return 0; return k === 'stu' || k === 'left' ? -0.25 * w : k === 'mid' ? -0.12 * w : k === 'army' ? -0.08 * w : -0.05 * w; };

  // ---------- Aylık ----------
  R.month = function (s) {
    Object.keys(s.countries).forEach(function (id) {
      var c = s.countries[id]; if (!P().real(c) || !c.pol) return;
      R.monthWW(s, c);
      R.monthTr(s, c);
      R.monthObl(s, c);
    });
  };
})();
