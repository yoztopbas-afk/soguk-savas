// Bilim ve devlet projeleri, istihbarat (belirsizlikli tahminler), kültür ve propaganda.
(function () {
  'use strict';
  var D = CW.DATA;
  var Sc = CW.Science = {}, In = CW.Intel = {}, Cu = CW.Culture = {};

  // ---------- Bilim ----------
  Sc.rp = function (s) {
    var e = s.econ, head = s.chars[s.inst.science.head];
    var spend = e.policy.science * e.gdp;
    return spend * 6 * 1.32 /* V0.9 karar A: bakan yeteneği çarpanı yok; 1953 değeri sabit (KALİBRASYON) */ * (0.7 + 5 * e.policy.social) * (1 + 0.04 * s.sci.lvl.computing) * (s.laws.press >= 2 ? 1.05 : 1) * (s.inst.science.autonomy === 2 ? 1.06 : s.inst.science.autonomy === 0 ? 0.95 : 1) * (s.flags.lysenko ? 1 : 1) * (CW.Moments ? 1 + CW.Moments.eff(s, 'sci') : 1) * (CW.Society ? 1 + CW.Society.moralFx(s).sci : 1); // V0.10.4: uzaydaki ilklerin kalıcı katkısı
  };
  // V0.4: dünya sınırının (ABD) ötesindeki öncü araştırma katlanarak pahalılaşır
  Sc.cost = function (s, f) { var l = s.sci.lvl[f]; return 10 * Math.pow(1.3, l) * Math.pow(3, Math.max(0, l - s.sci.us[f] - 0.5)) * (s.us.cocomPlus && (f === 'computing' || f === 'industry') ? 1.15 : 1) * (CW.USStrat ? CW.USStrat.sciCost(s, f) : 1) * (f === 'agri' && s.flags.lysenkoism !== false && !s.flags.lysenkoEnd ? 1.4 : 1); };
  // V0.10: Sovyet "ilk"lerinin ABD uzay araştırmasına kattığı yıllık hız. Yalnız okur; ekranda yaklaşık değer (0,1 adım) gösterilir.
  Sc.usPush = function (s) {
    var firsts = Object.keys(D.raceNames).filter(function (k) { var R = s.sci.race[k]; return R && R.su !== null && (R.us === null || R.su <= R.us); });
    var v = (s.us.spaceBoost || 0) * CW.TUNE.sci.usFirst * Math.pow(s.us.gdp / 1600, 0.3), a = CW.round(v, 1);
    return { v: v, firsts: firsts, txt: v < 0.005 ? '' : a >= 0.1 ? 'yılda yaklaşık +' + CW.fmt(a, 1) + ' seviye' : 'yılda 0,1 seviyeden az' };
  };
  Sc.month = function (s) {
    var rp = Sc.rp(s) / 12; s.sci.rpY = rp * 12;
    var pr = s.sci.prio, tot = CW.sum(Object.keys(pr), function (f) { return pr[f]; }) || 1;
    Object.keys(pr).forEach(function (f) { var pts = rp * pr[f] / tot; s.sci.lvl[f] += pts / Sc.cost(s, f); });
    // Projeler
    var act = s.sci.active, n = act.length, heavyIdx = s.econ.sec.heavy.out / 35;
    act.forEach(function (p) {
      var d = Sc.def(p.id); var f = Math.min(1, heavyIdx / d.ind) * Math.min(1, 3 / Math.max(1, n)) * 1.16 /* V0.9 karar A */;
      if (p.id === 'icbm' || p.id === 'sputnik' || p.id === 'manned' || p.id === 'lunar') { var kor = s.chars.korolev; if (kor && kor.alive) f *= 1.12; }
      if (CW.Supply && CW.Supply.arms(d)) { var mp = CW.Supply.pace(s); if (mp < 1) p.late = CW.round((p.late || 0) + 1 - mp, 3); f *= mp; } // V0.11.2: silah projeleri metal ister
      else if (d.req.space) f *= 1 + CW.Economy.cmd(s, 'fast'); // V0.12
      p.prog += f / d.months * CW.Cap.speed(s);
    });
    act.filter(function (p) { return p.prog >= 1; }).forEach(function (p) { Sc.complete(s, p.id); });
    s.sci.active = act.filter(function (p) { return p.prog < 1; });
  };
  Sc.def = function (id) { return D.projects.filter(function (p) { return p.id === id; })[0]; };
  Sc.canStart = function (s, id) {
    var d = Sc.def(id); if (!d) return 'Proje yok';
    if (s.sci.done.indexOf(id) >= 0) return 'Tamamlandı';
    if (s.sci.active.some(function (p) { return p.id === id; })) return 'Yürütülüyor'; if (id === 'ogas' && CW.Grand) return 'Aşama aşama yapılır: Ekonomi → Yatırımlar → Büyük ulusal işler'; // V0.12.1
    var miss = Object.keys(d.req).filter(function (f) { return s.sci.lvl[f] < d.req[f]; });
    if (miss.length) return 'Bilimsel seviye yetersiz: ' + miss.map(function (f) { return D.fields[f].name + ' ' + CW.fmt(s.sci.lvl[f], 1) + '/' + d.req[f]; }).join(', ');
    if (d.after && d.after.some(function (a) { return s.sci.done.indexOf(a) < 0; })) return 'Önce: ' + d.after.map(function (a) { return Sc.def(a).name; }).join(', ');
    return null;
  };
  Sc.start = function (s, id) {
    var why = Sc.canStart(s, id); if (why) return CW.fail(why);
    s.sci.active.push({ id: id, prog: 0, started: s.t });
    CW.Economy.computeBudget(s);
    return CW.ok(Sc.def(id).name + ' başlatıldı. Aylık maliyet ' + CW.fmt(Sc.def(id).cost / Sc.def(id).months * 1000) + ' milyon ruble.');
  };
  Sc.cancel = function (s, id) { var n = s.sci.active.length; s.sci.active = s.sci.active.filter(function (p) { return p.id !== id; }); if (n === s.sci.active.length) return CW.fail('Proje yok'); CW.Economy.computeBudget(s); return CW.ok('Proje durduruldu; harcanan kaynak geri gelmez.'); };
  Sc.setPrio = function (s, f, v) { if (!(f in s.sci.prio)) return CW.fail('Alan yok'); v = +v; if (!(v >= 0 && v <= 5)) return CW.fail('0–5 arası'); s.sci.prio[f] = v; return CW.ok(); };
  Sc.complete = function (s, id) {
    var d = Sc.def(id); s.sci.done.push(id); if (id === 'npp') s.flags.nppT = s.t; // V0.11.2: uranyum ihtiyacı santralle başlar
   
    var c = s.culture, su = s.countries.SU;
    switch (id) {
      case 'icbm': su.mil += 8; CW.tens(s, 4); break;
      case 'nsub': su.mil += 8; break;
      case 'polio': s.sci.lvl.medicine += 0.2; Object.values(s.reps).forEach(function (r) { r.shock = (r.shock || 0) + 3; }); c.soft += 2; break;
      case 'tu104': s.sci.lvl.transport += 0.2; c.prestige += 2; break;
      case 'npp': s.sci.lvl.energy += 0.2; break;
      case 'medres': s.sci.lvl.medicine += 0.3; Object.values(s.chars).forEach(function (x) { if (x.alive) x.health = Math.min(1, x.health + 0.05); }); break;
      case 'micro': s.sci.lvl.computing += 0.4; break;
      case 'fusion': s.sci.lvl.energy += 0.5; break;
      case 'station': c.prestige += 5; break;
    }
    var fname = d.name;
    if (d.race) {
      var R = s.sci.race[d.race]; R.su = s.t; var first = R.us === null; if (first) R.first = 1; // V0.10.4: büyük an yalnız dünyada ilk olunca
      c.prestige += first ? 10 : 3; c.buzz = (c.buzz || 0) + (first ? 8 : 2);
      if (first) {
        s.us.approval -= 0.05; s.us.spaceBoost = (s.us.spaceBoost || 0) + 1; s.us.sputnikShock = (s.us.sputnikShock || 0) + 0.008; s.us.rally = -0.02;
        Object.values(s.countries).forEach(function (x) { if (x.alive && s.rel[x.id] && Math.abs(CW.orient(s, x.id)) < 0.4) CW.remember(s, x.id, 'SU', 'science', 6, 'Sovyet bilimsel başarısı: ' + D.raceNames[d.race]); });
        if (d.race === 'moon') { CW.Events.queue(s, 'moon_first'); s.sci.lvl.industry += 0.1; s.sci.lvl.computing += 0.1; }
      }
      CW.hist(s, 'SSCB: ' + D.raceNames[d.race] + (first ? ' — insanlık tarihinde ilk.' : '.'), first ? 4 : 2, 'science');
      CW.news(s, (first ? 'Dünyada bir ilk: ' : '') + 'Sovyetler Birliği — ' + D.raceNames[d.race], {
        su: first ? 'Sovyet bilimi insanlık için yeni bir çağ açtı! Sosyalizmin üstünlüğü bir kez daha kanıtlandı.' : 'Sovyet bilim insanları ' + D.raceNames[d.race].toLocaleLowerCase('tr') + ' hedefine ulaştı.',
        west: first ? 'Moskova uzay yarışında Amerika\'yı geride bıraktı; Washington\'da soru işaretleri.' : 'Sovyetler de ' + D.raceNames[d.race].toLocaleLowerCase('tr') + ' başarısına ulaştı.',
        nam: first ? 'Sovyet başarısı kalkınmakta olan ülkelerde sosyalist modele ilgiyi artırıyor.' : 'Uzay yarışı sürüyor.' }, first ? 4 : 2, 'science');
    } else { CW.hist(s, fname + ' tamamlandı.', 2, 'science'); CW.news(s, fname + ' tamamlandı', { su: 'Sovyet bilimi ve sanayisi yeni bir zafer kazandı: ' + fname + '.', west: 'Sovyetler ' + fname.toLocaleLowerCase('tr') + ' projesini tamamladı.', nam: null }, 2, 'science'); }
    CW.note(s, 'science', 'Proje tamamlandı: ' + fname, d.eff, 'science');
  };

  // ---------- İstihbarat ----------
  In.capacity = function (s) {
    var e = s.econ, h = s.chars[s.inst.security.head];
    return e.policy.intel * e.gdp * 1.2 /* V0.9 karar A: güvenlik başkanı kapasiteyi değil rapor güvenilirliğini etkiler (Know) */ * (1 + 0.08 * s.sci.lvl.computing) + (s.intel.netBonus || 0);
  };
  // V0.9: tahminler "bilinen dünya" katmanından (CW.Know) okunur; oyunun RNG akışını kullanmaz
  In.month = function (s) {
    var cap = In.capacity(s), q = CW.clamp(1 - Math.exp(-cap / 1.2), 0.1, 0.85); s.intel.q = q; s.intel.cap = cap;
    var targets = ['USA'].concat(s.intel.watch.filter(function (x) { return x !== 'USA'; }).slice(0, 7));
    s.wars.forEach(function (w) { if (w.active && w.suSide) w.a.concat(w.b).forEach(function (x) { if (targets.indexOf(x) < 0 && s.countries[x]) targets.push(x); }); });
    targets.forEach(function (id) { if (id !== 'SU') In.estimate(s, id, q); });
  };
  In.estimate = function (s, id, q) {
    var K = CW.Know, vals = {};
    if (id === 'USA') {
      var u = s.us, tt = Math.floor(s.t / 3) * 3, sd = (1 - q) * 0.35 + 0.08;
      var n = function (f, v, scale) { var e = sd * (scale || Math.abs(v) || 1); return { v: v + K.noise('USA', f, tt) * e, sd: e }; };
      vals.growth = n('g', u.growth, 0.03); vals.defense = n('d', u.defense, 0.04); vals.approval = n('a', u.approval, 0.2); vals.mil = n('m', u.mil, 30);
      vals.space = n('sp', Math.max.apply(null, Object.values(s.sci.usProg)), 0.4); vals.hawk = n('h', u.hawk, 0.5); vals.debt = n('db', u.debt, 0.3); vals.hegemony = n('hg', u.hegemony, 0.2);
      var right = (CW.hashStr('USApost' + tt) % 1000) / 1000 < 0.45 + q * 0.55; var ps = ['containment', 'rollback', 'detente'].filter(function (p) { return p !== u.posture; });
      vals.posture = { v: right ? u.posture : ps[CW.hashStr('USApw' + tt) % ps.length], sd: right ? 0 : 1 };
    } else {
      var c = s.countries[id]; if (!c) return;
      var st = K.num(s, id, 'stab'), lf = K.num(s, id, 'left'), ml = K.num(s, id, 'mil', 0, 1e6, 'rel'), gr = K.num(s, id, 'g', -1, 1, 0.15), cr = K.coupRisk(s, id), fo = K.foreignOps(s, id);
      if (st.hidden) { delete s.intel.est[id]; return; }
      var half = function (x) { return x.hidden ? null : { v: x.v, sd: (x.hi - x.lo) / 2 }; };
      vals.stab = half(st); vals.left = half(lf); vals.mil = ml.hidden ? null : { v: ml.v, sd: (ml.hi - ml.lo) / 2 }; vals.growth = half(gr);
      vals.coup = half(cr); vals.usOps = { v: fo && fo.seen ? 1 : 0, sd: 0 };
      q = st.conf;
    }
    s.intel.est[id] = { t: id === 'USA' ? s.t : st.t, q: q, vals: vals };
  };
  In.public = function (s, id) { // kamuya açık resmi veriler
    if (id === 'USA') { var u = s.us; return { growth: u.growth, approval: u.approval, defense: u.defense * 0.9, debt: u.debt, infl: u.infl, unemp: u.unemp }; }
    var c = s.countries[id]; if (!c) return {};
    var closed = c.gov !== 'democracy';
    return { growth: c.g + (closed ? 0.02 : 0), stab: closed ? Math.max(c.stab, 0.7) : c.stab, gdp: c.gdp, pop: c.pop, closed: closed };
  };
  In.reliability = function (q) { return q > 0.7 ? 'yüksek' : q > 0.45 ? 'orta' : q > 0.25 ? 'düşük' : 'çok düşük'; };
  In.watch = function (s, id) {
    var w = s.intel.watch; if (w.indexOf(id) >= 0) { s.intel.watch = w.filter(function (x) { return x !== id; }); return CW.ok('Öncelikli hedeflerden çıkarıldı'); }
    if (w.length >= 7) return CW.fail('En fazla 7 öncelikli hedef'); w.push(id); return CW.ok('Öncelikli istihbarat hedefi eklendi');
  };
  In.network = function () { return CW.fail('Ajan ağı artık ülke ülke KGB istasyonlarıyla kurulur (ülke dosyası → İstihbarat).'); }; // V0.9
  In.leak = function (s, cid) {
    if (CW.rng(s) > (s.intel.q || 0.3)) return;
    var c = s.countries[cid];
    CW.note(s, 'intel', 'İstihbarat: ' + CW.ek(c.name, 'de') + ' ABD gizli operasyonu', 'Ajanlarımız ' + CW.ek(c.name, 'de') + ' Washington destekli muhalefet faaliyetini tespit etti. Bu bilgiyi kamuoyuna açıklayabilir ya da hükümeti gizlice uyarabiliriz.', 'country:' + cid);
    CW.Events.queue(s, 'cia_op', { c: cid });
  };

  // ---------- Kültür ve propaganda ----------
  var HOSTS = { 1956: 'Melbourne', 1960: 'Roma', 1964: 'Tokyo', 1968: 'Mexico City', 1972: 'Münih', 1976: 'Montreal', 1980: 'Moskova', 1984: 'Los Angeles', 1988: 'Seul', 1992: 'Barselona', 1996: 'Atlanta', 2000: 'Sidney', 2004: 'Atina', 2008: 'Pekin', 2012: 'Londra', 2016: 'Rio de Janeiro', 2020: 'Tokyo', 2024: 'Paris', 2028: 'Los Angeles' };
  Cu.month = function (s) {
    var c = s.culture, e = s.econ, u = s.us, yr = CW.year(s.t);
    var usLS = 2.8 * (u.gdp / u.gdp0) / Math.pow(1.015, s.t / 12);
    var ratio = e.ls / usLS;
    var gap = c.prop * 0.1 - (e.growth - 0.03) * 2 - (e.ls - e.expect) - (e.shortage > 0.3 ? 0.1 : 0);
    var credT = CW.clamp(0.75 - Math.max(0, gap) * 1.2 + 0.03 * s.laws.press, 0.1, 0.95);
    c.cred += (credT - c.cred) * 0.05;
    var softT = 22 + 45 * ratio + (e.growth - u.growth) * 250 + c.prestige * 0.8 + (c.buzz || 0) + c.cred * 15 - [8, 3, 0, 0][s.laws.security]
      - 45 * (1 - Math.exp(-Math.max(0, CW.Memory.reputation(s, 'SU')) / 1200)) + (c.exchange ? 3 : 0) + (c.fairs ? 2 : 0) + (c.film ? 2 : 0) + c.sports + c.prop * 2 * c.cred + e.policy.culture * 1000 - (c.filmEmbargoWest ? 2 : 0) + (CW.Line ? CW.Line.eff(s, 'soft') : 0) + (CW.Moments ? CW.Moments.eff(s, 'soft') : 0);
    c.soft += (CW.clamp(softT, 0, 100) - c.soft) * 0.06; c.soft = CW.clamp(c.soft, 0, 100);
    c.buzz = (c.buzz || 0) * 0.9; var pf = CW.Moments ? CW.Moments.eff(s, 'pres') : 0; c.prestige = pf + (c.prestige - pf) * 0.996; /* V0.10.4: büyük anların itibarı erimez */ c.usPrestige = (c.usPrestige || 0) * 0.996;
    // Olimpiyatlar
    if (yr >= 1956 && yr % 4 === 0) {
      if (CW.monthOf(s.t) === 4 && !s.flags['oly' + yr]) { s.flags['oly' + yr] = 1; CW.Events.queue(s, 'olympics_pre', { yr: yr }); }
      if (CW.monthOf(s.t) === 7 && s.flags['oly' + yr] && !s.flags['olyDone' + yr]) { s.flags['olyDone' + yr] = 1; Cu.games(s, yr); }
    }
  };
  Cu.games = function (s, yr) {
    var c = s.culture, host = HOSTS[yr] || 'Olimpiyat kenti';
    if (host === 'Moskova') delete s.flags['olyBan' + yr]; // ev sahibi dışlanamaz
    if (s.flags['olyBoycott' + yr] === 'su' || s.flags['olyBan' + yr]) { CW.news(s, host + ' Olimpiyatları Sovyet sporcular olmadan yapıldı', null, 2); c.olympic.push({ yr: yr, host: host, rank: null }); return; }
    var su = c.sports * 9 + Math.sqrt(s.econ.popTotal || 190) * 2 + s.econ.ls * 10 + CW.gauss(s) * 6;
    var us = 30 + Math.sqrt(170) * 2 + 10 * 1.4 + CW.gauss(s) * 6 - (s.flags['olyBoycott' + yr] === 'us' ? 100 : 0);
    var first = su > us;
    c.prestige += first ? 4 : 1; c.buzz += first ? 4 : 1; c.olympic.push({ yr: yr, host: host, rank: first ? 1 : 2 });
    CW.hist(s, host + ' ' + yr + ' Olimpiyatları: SSCB madalya sıralamasında ' + (first ? 'birinci' : 'ikinci') + '.', 1, 'culture');
    CW.news(s, host + ' Olimpiyatları sona erdi: SSCB ' + (first ? 'zirvede' : 'ikinci'), { su: first ? 'Sovyet sporcular sosyalist sporun üstünlüğünü gösterdi.' : 'Sovyet sporcular onurlu bir mücadele verdi.', west: first ? 'Sovyet spor makinesi yine madalyaları topladı.' : 'Amerikan sporcular madalya sıralamasında zirvede.', nam: 'Olimpiyatlar Soğuk Savaş rekabetinin sahnesi oldu.' }, 1, 'culture');
  };
  Cu.set = function (s, key, val) {
    var c = s.culture;
    if (key === 'prop') { val = CW.clamp(Math.round(+val), 0, 3); c.prop = val; return CW.ok(); }
    if (key === 'sports') { val = CW.clamp(Math.round(+val), 0, 3); c.sports = val; CW.Economy.computeBudget(s); return CW.ok(); }
    if (['film', 'exchange', 'fairs'].indexOf(key) >= 0) { c[key] = !!val; CW.Economy.computeBudget(s); return CW.ok(); }
    if (key === 'filmEmbargoWest') { c.filmEmbargoWest = !!val; if (val) { CW.remember(s, 'USA', 'SU', 'embargo', -3, 'Moskova Batı filmlerine ambargo koydu'); Object.values(s.reps).forEach(function (r) { r.shock = (r.shock || 0) - 1.5; }); CW.Politics.factionShock(s, { hard: 3, reform: -4 }); } return CW.ok(val ? 'Batı filmlerinin gösterimi yasaklandı.' : 'Batı filmlerine yeniden izin verildi.'); }
    return CW.fail('Geçersiz');
  };
  Cu.STATEMENTS = {
    peace: { name: 'Barış içinde bir arada yaşama açıklaması' },
    antiimp: { name: 'Sömürgecilik ve emperyalizm karşıtı bildiri' },
    science: { name: 'Uluslararası bilimsel işbirliği çağrısı' },
    hard: { name: 'Sert uyarı: Batı\'nın askerî üslerine karşı' },
    festival: { name: 'Uluslararası Gençlik ve Öğrenci Festivali düzenle', cost: 0.3 }
  };
  Cu.statement = function (s, k) {
    var S = Cu.STATEMENTS[k]; if (!S) return CW.fail('Geçersiz');
    // V0.2: bekleme süresi yok. Aynı türden açıklamaların sık tekrarı etkisini azaltır ve inandırıcılığı aşındırır.
    var last = (s.flags.stmtLast || {})[k], c = s.culture;
    var fatigue = last !== undefined && s.t - last < 6 ? 0.35 : 1;
    s.flags.stmtLast = s.flags.stmtLast || {}; s.flags.stmtLast[k] = s.t;
    if (fatigue < 1) c.cred = Math.max(0.05, c.cred - 0.015);
    if (S.cost) { s.econ.M += 0; s.flags.festivalCost = (s.flags.festivalCost || 0) + S.cost; }
    var cred0 = c.cred; c.cred *= fatigue;
    switch (k) {
      case 'peace': s.tension = Math.max(0, s.tension - 3); CW.remember(s, 'USA', 'SU', 'visit', 3 * c.cred, 'Barış içinde bir arada yaşama mesajı'); CW.Politics.factionShock(s, { hard: -2, reform: 2 }); break;
      case 'antiimp': Object.values(s.countries).forEach(function (x) { if (x.alive && (x.flags.newState || ['africa', 'asia', 'mideast'].indexOf(x.region) >= 0) && x.id !== 'USA') CW.remember(s, x.id, 'SU', 'visit', 2 * c.cred, 'Sovyet sömürgecilik karşıtı tutumu'); }); ['GBR', 'FRA', 'PRT', 'BEL'].forEach(function (x) { CW.remember(s, x, 'SU', 'threat', -3, 'Moskova\'nın sömürge karşıtı propagandası'); }); break;
      case 'science': c.soft += 1; Object.values(s.countries).forEach(function (x) { if (x.alive && x.region === 'europe') CW.remember(s, x.id, 'SU', 'science', 1.5, 'Bilimsel işbirliği çağrısı'); }); break;
      case 'hard': CW.tens(s, 4); CW.Politics.factionShock(s, { mil: 3, hard: 3 }); CW.remember(s, 'USA', 'SU', 'threat', -5, 'Moskova\'nın sert uyarısı'); break;
      case 'festival': c.buzz += 5; c.soft += 2; s.econ.expect += 0.01; CW.hist(s, 'Moskova Uluslararası Gençlik ve Öğrenci Festivali\'ne ev sahipliği yaptı.', 2, 'culture'); break;
    }
    c.cred = fatigue < 1 ? cred0 : c.cred;
    CW.news(s, 'Moskova: ' + S.name, null, 1, 'culture');
    return CW.ok(S.name + ' yapıldı. ' + (fatigue < 1 ? 'Aynı mesaj kısa süre önce verildiği için etkisi sınırlı kaldı ve inandırıcılık biraz azaldı.' : 'İnandırıcılık %' + CW.fmt(c.cred * 100) + ' oranında etkili oldu.'));
  };
})();
