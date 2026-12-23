// V0.9: Yaşayan uluslararası kuruluşlar (tasarım §12) ve Dışişleri Bakanlığı otomasyonu (§19).
// Her kuruluşun 3–6 ayda bir gündemi olur: madde doğar, üyeler çıkarlarına göre tutum alır, sonuç uyumu, üyeliği ve
// somut etkileri (ticaret, fiyat, yaptırım, üsler, askerî kanat) değiştirir. SSCB üye olduğu kuruluşlarda tutum alır;
// önemli maddeler oyuncuya dosya olarak gelir, rutin maddeleri Dışişleri yetki çerçevesinde oylar.
// Koşullar oluşursa yeni kuruluşlar kurulur (şablonlar veri); uyumu çöken kuruluş dağılır (Diplomacy.monthOrgs).
(function () {
  var O = CW.Orgs = {};
  var P = function () { return CW.Polity; }, T = function () { return CW.Ties; }, D = function () { return CW.Diplomacy; };
  var real = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && !/^(INS|REB|MUJ)_/.test(id)); };
  var mem = function (s, o) { return o.members.filter(function (m) { return real(s, m) || m === 'SU' || m === 'USA'; }); };
  var coh = function (o, d) { o.cohesion = CW.clamp(o.cohesion + d, 0, 1); };
  var log = function (s, o, txt, imp) { o.agenda = o.agenda || []; o.agenda.unshift({ t: s.t, txt: txt }); if (o.agenda.length > 8) o.agenda.length = 8; if (imp) CW.hist(s, o.name + ': ' + txt, imp, 'diplomacy'); };
  // Üyenin bir maddeye tutumu: −1 karşı … +1 destek (çıkar fonksiyonu maddeye göre)
  var vote = function (s, o, f) { var yes = 0, no = 0, list = []; mem(s, o).forEach(function (m) { if (m === 'SU') return; var v = f(m); if (v > 0.1) yes++; else if (v < -0.1) no++; list.push([m, v]); }); return { yes: yes, no: no, list: list }; };
  var sovOf = function (s, id) { var c = s.countries[id]; return c && c.sov !== undefined ? c.sov : 0.5; };

  // KALİBRASYON: aynı muhatabın çözümlenmiş özerklik talebi beş yıl gündeme dönmez.
  O.autonomyCandidate = function (s, o) {
    return mem(s, o).filter(function (m) {
      return m !== 'SU' && sovOf(s, m) >= 0.55 && s.sats && s.sats[m] && s.sats[m].mood < 55 &&
        (!(o.autonomyT && o.autonomyT[m] !== undefined) || s.t - o.autonomyT[m] >= 60) &&
        !s.decisions.some(function (d) { return d.ev === 'org_item' && d.ctx.k === 'autonomy' && d.ctx.x === m; });
    }).sort(function (a, b) { return sovOf(s, b) - sovOf(s, a); })[0];
  };
  O.autonomyResolved = function (s, id) { var o = s.orgs.WARSAW; if (o) { o.autonomyT = o.autonomyT || {}; o.autonomyT[id] = s.t; } };

  // ---------- Gündem maddeleri ----------
  O.ITEMS = {
    NATO: [
      { k: 'burden', n: 'Savunma harcamalarının paylaşımı', run: function (s, o) { var v = vote(s, o, function (m) { return m === 'USA' ? 1 : (s.rel[m] ? (s.rel[m].SU.threat - 30) / 40 : 0); }); coh(o, v.yes > v.no ? 0.02 : -0.03); return v.yes > v.no ? 'Üyeler savunma harcamalarını artırmayı kabul etti' : 'Avrupalı üyeler ABD\'nin harcama baskısına direndi'; } },
      { k: 'uslead', n: 'ABD liderliğine itiraz', cond: function (s, o) { return mem(s, o).some(function (m) { return m !== 'USA' && sovOf(s, m) >= 0.75 && s.rel[m] && s.rel[m].USA.trust < 35; }); },
        run: function (s, o) { var x = mem(s, o).filter(function (m) { return m !== 'USA' && sovOf(s, m) >= 0.75 && s.rel[m] && s.rel[m].USA.trust < 35; }).sort(function (a, b) { return s.rel[a].USA.trust - s.rel[b].USA.trust; })[0]; var c = s.countries[x];
          coh(o, -0.04); if (s.rel[x].USA.trust < 15 && !c.flags.partial_NATO && CW.chance(s, 0.35)) { c.flags.partial_NATO = s.t; c.flags.nato_partial = s.t; c.bases = c.bases.filter(function (b) { return b !== 'USA'; }); CW.hist(s, c.name + ' NATO\'nun askerî kanadından çekildi; ABD üsleri kapatılıyor.', 2, 'diplomacy'); return c.name + ' askerî kanattan çekildi'; } return c.name + ' ortak komutada ABD ağırlığına itiraz etti'; } },
      { k: 'bases', n: 'Üslerin geleceği', cond: function (s, o) { return mem(s, o).some(function (m) { var c = s.countries[m]; return c && c.bases.indexOf('USA') >= 0 && c.pol && P().get(c, 'nat') && P().get(c, 'nat').sat < 0.3; }); },
        run: function (s, o) { var x = mem(s, o).filter(function (m) { var c = s.countries[m]; return c && c.bases.indexOf('USA') >= 0 && c.pol && P().get(c, 'nat') && P().get(c, 'nat').sat < 0.3; })[0]; var c = s.countries[x]; if (CW.chance(s, 0.3)) { c.bases = c.bases.filter(function (b) { return b !== 'USA'; }); CW.remember(s, x, 'USA', 'snub', -4, 'ABD üsleri tartışması'); return c.name + ' ABD üslerinin kapatılmasını istedi'; } coh(o, -0.01); return CW.ek(c.name, 'de') + ' üs tartışması; anlaşma yenilendi'; } },
      { k: 'feud', n: 'Üyeler arası anlaşmazlık', cond: function (s, o) { return O.feud(s, o) !== null; }, run: function (s, o) { var f = O.feud(s, o); coh(o, -0.03); s.pairs[f.k] = Math.min(100, (s.pairs[f.k] || 0) + 4); return CW.cname(s, f.a) + ' ile ' + CW.cname(s, f.b) + ' arasındaki anlaşmazlık ittifakı sarsıyor'; } }
    ],
    WARSAW: [
      { k: 'autonomy', n: 'Özerklik talepleri', cond: function (s, o) { return !!O.autonomyCandidate(s, o); }, su: true,
        run: function (s, o) { var x = O.autonomyCandidate(s, o); CW.Events.queue(s, 'org_item', { org: o.id, k: 'autonomy', x: x }); return CW.cname(s, x) + ' ortak komutada daha fazla söz hakkı istiyor'; } },
      { k: 'command', n: 'Ortak komuta ve tatbikatlar', run: function (s, o) { coh(o, 0.02); return 'Ortak tatbikat ve komuta düzenlemesi kabul edildi'; } }
    ],
    COMECON: [
      { k: 'special', n: 'Üretimde uzmanlaşma', run: function (s, o) { var m = mem(s, o).filter(function (x) { return x !== 'SU'; }); for (var i = 0; i + 1 < m.length; i += 2) { var r = T().ensure(s, m[i], m[i + 1]) || T().get(s, m[i], m[i + 1]); if (r) r.trade = Math.min(100, r.trade + 3); } coh(o, 0.01); return 'Üyeler arası üretim uzmanlaşması genişledi'; } },
      { k: 'energy', n: 'Sovyet enerji fiyatları', cond: function (s, o) { return s.econ.oilIdx > 1.2 && (o.energyT === undefined || s.t - o.energyT >= 12); }, su: true, run: function (s, o) { CW.Events.queue(s, 'org_item', { org: o.id, k: 'energy' }); return 'Üyeler Sovyet petrolünün dünya fiyatının altında kalmasını istiyor'; } },
      { k: 'dominance', n: 'Moskova\'nın hâkimiyetine itiraz', cond: function (s, o) { return mem(s, o).some(function (m) { return m !== 'SU' && sovOf(s, m) >= 0.6; }); }, run: function (s, o) { var x = mem(s, o).filter(function (m) { return m !== 'SU' && sovOf(s, m) >= 0.6; })[0]; coh(o, -0.03); if (s.sats && s.sats[x]) s.sats[x].mood = Math.max(0, s.sats[x].mood - 2); return CW.cname(s, x) + ' ortak planlamada Moskova\'nın ağırlığına itiraz etti'; } }
    ],
    NAM: [
      { k: 'leader', n: 'Liderlik rekabeti', run: function (s, o) { var sc = (s.rpow && s.rpow.sc) || {}, L = mem(s, o).filter(function (m) { return s.countries[m]; }).sort(function (a, b) { return (sc[b] || 0) - (sc[a] || 0); })[0]; if (L) { o.leadBy = L; } coh(o, -0.01); return L ? CW.cname(s, L) + ' hareketin önde gelen sesi oldu' : 'Liderlik tartışması sürüyor'; } },
      { k: 'react', n: 'Büyük güç müdahalelerine ortak tepki', cond: function (s) { return O.bigWar(s) !== null; },
        run: function (s, o) { var w = O.bigWar(s), who = w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0 || w.suLevel >= 5 ? 'SU' : 'USA'; mem(s, o).forEach(function (m) { if (s.countries[m]) CW.remember(s, m, who, 'intervention', -3, 'Bağlantısızlar ' + CW.ek(w.name, 'i') + ' kınadı'); }); coh(o, 0.03); return w.name + ' nedeniyle ' + CW.cname(s, who) + ' kınandı'; } },
      { k: 'econ', n: 'Ortak ekonomik girişim', run: function (s, o) { var m = mem(s, o).filter(function (x) { return s.countries[x]; }); for (var i = 0; i + 1 < m.length && i < 8; i += 2) { var r = T().ensure(s, m[i], m[i + 1]) || T().get(s, m[i], m[i + 1]); if (r) r.trade = Math.min(100, r.trade + 2); } coh(o, 0.01); return 'Üyeler arası ticaret ve kalkınma fonu kararı'; } }
    ],
    UN: [
      { k: 'mediate', n: 'Arabuluculuk ve ateşkes çağrısı', cond: function (s) { return s.wars.some(function (w) { return w.active && w.type === 'interstate' && w.months > 6 && w.a.indexOf('SU') < 0 && w.b.indexOf('SU') < 0; }); },
        run: function (s, o) { var w = s.wars.filter(function (x) { return x.active && x.type === 'interstate' && x.months > 6 && x.a.indexOf('SU') < 0 && x.b.indexOf('SU') < 0; })[0]; if (CW.chance(s, 0.25)) { CW.Military.endWar(s, w, 'ceasefire'); return w.name + ': BM arabuluculuğuyla ateşkes'; } return w.name + ': BM ateşkes çağrısı yaptı'; } },
      { k: 'condemn', n: 'Saldırganın kınanması ve yaptırım', cond: function (s) { return O.aggressor(s) !== null; },
        run: function (s, o) { var w = O.aggressor(s), ag = w.a[0], ally = ag === 'SU' || (s.countries[ag] && (s.countries[ag].suStatus === 'satellite' || CW.orient(s, ag) > 0.4));
          if (ally) { CW.Events.queue(s, 'org_item', { org: 'UN', k: 'condemn', x: ag, w: w.id }); return CW.cname(s, ag) + ' hakkında kınama tasarısı'; }
          if (ag === 'USA' || (s.rel[ag] && s.rel[ag].USA.trust > 40)) { CW.remember(s, ag, 'SU', 'snub', -2, 'Moskova BM\'de aleyhimize oy kullandı'); return CW.cname(s, ag) + ' kınandı; ABD vetosu yaptırımı engelledi'; }
          var c = s.countries[ag]; if (c) { c.flags.unSanction = s.t; c.gdp *= 0.995; } return CW.cname(s, ag) + ' hakkında yaptırım kararı'; } },
      { k: 'keep', n: 'Barışı koruma ve gözlem', cond: function (s) { return (s.occ || []).some(function (x) { return !x.done; }); }, run: function (s) { var x = (s.occ || []).filter(function (y) { return !y.done; })[0]; x.rec = Math.max(0, x.rec - 0.05); return x.name + ' için gözlem misyonu; işgalin tanınması güçleşti'; } }
    ],
    OPEC: [
      { k: 'price', n: 'Ortak petrol fiyat politikası', run: function (s, o) { var v = vote(s, o, function (m) { var c = s.countries[m]; return c && c.pol && c.gov !== 'monarchy' ? 0.5 : c && c.gdp / Math.max(0.1, c.pop) > 3 ? -0.3 : 0.2; }); o.pricePol = CW.clamp((o.pricePol || 0) + (v.yes > v.no ? 0.03 : -0.02), -0.1, 0.15); coh(o, v.yes > v.no ? 0.01 : -0.02); return v.yes > v.no ? 'Üyeler üretimi kısıp fiyatı yükseltme kararı aldı' : 'Fiyat şahinleri azınlıkta kaldı'; } },
      { k: 'quota', n: 'Üretim kotası anlaşmazlığı', run: function (s, o) { coh(o, -0.03); o.pricePol = Math.max(-0.1, (o.pricePol || 0) - 0.02); return 'Kotaları aşan üyeler fiyatı aşağı çekiyor'; } },
      { k: 'embargo', n: 'Koşullu petrol ambargosu', cond: function (s) { return !s.flags.oilShock && s.wars.some(function (w) { return w.active && (w.a.indexOf('ISR') >= 0 || w.b.indexOf('ISR') >= 0); }); }, run: function (s, o) { CW.Events.queue(s, 'oil_shock'); coh(o, 0.05); return 'Arap üyeler İsrail\'i destekleyen ülkelere ambargo kararı aldı'; } }
    ],
    EEC: [
      { k: 'integ', n: 'Ticari bütünleşme', run: function (s, o) { var m = mem(s, o); for (var i = 0; i < m.length; i++) for (var j = i + 1; j < m.length; j++) { var r = T().get(s, m[i], m[j]); if (r) r.trade = Math.min(100, r.trade + 1); } coh(o, 0.02); return 'Ortak gümrük ve tarım politikası derinleşti'; } },
      { k: 'join', n: 'Üyelik müzakeresi', cond: function (s, o) { return O.eecCand(s, o) !== null; }, run: function (s, o) { var x = O.eecCand(s, o), veto = mem(s, o).filter(function (m) { return T().trust(s, m, x) < 0; })[0]; if (veto) { coh(o, -0.02); return CW.cname(s, veto) + ', ' + CW.ek(CW.cname(s, x), 'in') + ' üyeliğini veto etti'; } if (!D().joinOrg(s, o.id, x)) return CW.cname(s, x) + ' üyelik koşullarını karşılamadı'; return CW.cname(s, x) + ' topluluğa katıldı'; } },
      { k: 'indep', n: 'Avrupa\'nın bağımsızlığı', cond: function (s, o) { return mem(s, o).some(function (m) { return sovOf(s, m) >= 0.75; }); }, run: function (s, o) { coh(o, 0.01); o.indep = (o.indep || 0) + 1; return 'Avrupa\'nın ABD\'den bağımsız dış politikası tartışıldı'; } }
    ]
  };
  O.feud = function (s, o) { var m = mem(s, o), best = null; for (var i = 0; i < m.length; i++) for (var j = i + 1; j < m.length; j++) { var k = D().pk(m[i], m[j]), h = s.pairs[k] || 0; if (h >= 45 && (!best || h > best.h)) best = { a: m[i], b: m[j], k: k, h: h }; } return best; };
  O.bigWar = function (s) { return s.wars.filter(function (w) { return w.active && (w.usLevel >= 5 || w.suLevel >= 5 || w.a.indexOf('SU') >= 0 || w.a.indexOf('USA') >= 0); })[0] || null; };
  O.aggressor = function (s) { return s.wars.filter(function (w) { return w.active && w.type === 'interstate' && w.months >= 2 && w.months <= 8 && !w.unVoted; })[0] || null; };
  O.eecCand = function (s, o) { return Object.keys(s.countries).filter(function (id) { var c = s.countries[id]; return real(s, id) && c.region === 'europe' && c.gov === 'democracy' && o.members.indexOf(id) < 0 && !CW.isMember(s, 'WARSAW', id) && CW.orient(s, id) < 0 && D().orgUtility(s, id, o) > 0; })[0] || null; };

  // ---------- Aylık ----------
  O.month = function (s) {
    Object.keys(s.orgs).forEach(function (id) {
      var o = s.orgs[id], L = O.ITEMS[id] || O.ITEMS[o.tpl]; if (!o.active || !L) return;
      var per = 3 + (CW.hashStr(id) % 4); if ((s.t + CW.hashStr(id)) % per !== 0) return;
      var ok = L.filter(function (it) { return !it.cond || it.cond(s, o); }); if (ok.length > 1) ok = ok.filter(function (it) { return it.k !== o.lastK; }); if (!ok.length) return; // aynı madde art arda gelmez
      var it = ok[(CW.hashStr(id + s.t) >>> 3) % ok.length], txt = it.run(s, o); o.lastK = it.k;
      if (it.k === 'condemn') { var w = O.aggressor(s); if (w) w.unVoted = s.t; }
      if (txt) log(s, o, txt, ['uslead', 'join', 'condemn', 'embargo'].indexOf(it.k) >= 0 ? 1 : 0);
    });
    O.newOrgs(s);
    O.faMonth(s);
    // Kayıt boyutu: süresi dolalı 2 yılı geçen üçüncü taraf anlaşmaları arşivden düşer (SSCB'nin anlaşmaları tarih için kalır)
    if (s.t % 12 === 0) s.treaties = s.treaties.filter(function (t) { return t.status === 'active' || CW.Diplomacy.hasSU(t) || s.t - (t.start + (t.months || 0)) < 24; });
  };

  // ---------- Yeni kuruluşlar (§12.3): koşullar oluşursa ----------
  O.TPL = [
    { id: 'EDC', name: 'Avrupa Savunma Topluluğu', type: 'military', ben: { defense: 1 }, tpl: 'NATO', note: 'ABD\'den bağımsız Avrupa savunması',
      cand: function (s) { return Object.keys(s.countries).filter(function (id) { var c = s.countries[id]; return real(s, id) && c.region === 'europe' && sovOf(s, id) >= 0.6 && s.rel[id] && s.rel[id].USA.trust < 30 && !CW.isMember(s, 'WARSAW', id) && c.gov !== 'communist'; }); }, min: 3 },
    { id: 'MEDEC', name: 'Akdeniz Ekonomik İşbirliği', type: 'economic', ben: { customs: 1 }, tpl: 'EEC',
      cand: function (s) { return ['ITA', 'ESP', 'GRC', 'TUR', 'EGY', 'TUN', 'MAR', 'DZA', 'LBY', 'FRA', 'YUG', 'LBN', 'SYR', 'ISR', 'CYP'].filter(function (id) { return real(s, id) && !CW.isMember(s, 'EEC', id); }); }, min: 4, trust: 15 },
    { id: 'SAEC', name: 'Güney Asya Ekonomik Birliği', type: 'economic', ben: { customs: 1 }, tpl: 'NAM',
      cand: function (s) { return ['IND', 'PAK', 'BGD', 'LKA', 'NPL', 'BTN', 'MMR'].filter(function (id) { return real(s, id); }); }, min: 4, trust: 5 },
    { id: 'LAFTA', name: 'Latin Amerika Ortak Pazarı', type: 'economic', ben: { customs: 1 }, tpl: 'EEC',
      cand: function (s) { return Object.keys(s.countries).filter(function (id) { var c = s.countries[id]; return real(s, id) && c.region === 'americas' && id !== 'USA' && id !== 'CAN'; }); }, min: 5, trust: 15, from: 1960 },
    { id: 'AFSEC', name: 'Afrika Bölgesel Güvenlik Örgütü', type: 'military', ben: { defense: 1 }, tpl: 'NAM',
      cand: function (s) { return s.orgs.OAU && s.orgs.OAU.active && s.wars.some(function (w) { return w.active && s.countries[w.a[0]] && s.countries[w.a[0]].region === 'africa'; }) ? s.orgs.OAU.members.filter(function (id) { return real(s, id) && sovOf(s, id) >= 0.7 && !CW.isMember(s, 'WARSAW', id); }) : []; }, min: 4, trust: 10 },
    { id: 'ISEU', name: 'Bağımsız Sosyalist Devletler Ekonomik Birliği', type: 'economic', ben: { clearing: 1 }, tpl: 'COMECON',
      cand: function (s) { return Object.keys(s.countries).filter(function (id) { var c = s.countries[id]; return real(s, id) && (c.gov === 'communist' || c.gov === 'natleft') && !CW.isMember(s, 'COMECON', id) && c.suStatus !== 'satellite' && sovOf(s, id) >= 0.7; }); }, min: 3, trust: 10 }
  ];
  O.newOrgs = function (s) {
    if (s.t % 12 !== 6) return;
    O.TPL.forEach(function (tp) {
      if (s.orgs[tp.id] && s.orgs[tp.id].active) return; if (tp.from && CW.year(s.t) < tp.from) return;
      var c = tp.cand(s); if (c.length < tp.min) return;
      // birbirine güven: adayların ortalama karşılıklı güveni eşiği geçmeli
      var n = 0, t = 0; for (var i = 0; i < c.length; i++) for (var j = i + 1; j < c.length; j++) { t += T().trust(s, c[i], c[j]); n++; } if (n && t / n < (tp.trust || 20)) return;
      if (!CW.chance(s, 0.3)) return;
      var o = D().foundOrg(s, tp.id, null, c, { id: tp.id, name: tp.name, type: tp.type, ben: tp.ben, note: tp.note || '' }); if (o) { o.tpl = tp.tpl; CW.note(s, 'diplomacy', o.name + ' kuruldu', 'Üyeler: ' + o.members.map(function (m) { return CW.cname(s, m); }).join(', '), 'diplomacy'); }
    });
  };

  // ---------- Oyuncuya gelen kuruluş dosyaları ----------
  CW.Events.DEFS.org_item = { id: 'org_item', cat: 'diplomacy', critical: false, repeat: true, title: 'Kuruluş gündemi: Moskova\'nın tutumu', cond: function () { return false; },
    text: function (s, x) {
      if (x.k === 'autonomy') return CW.cname(s, x.x) + ' Varşova Paktı\'nın ortak komutasında daha fazla söz hakkı ve kendi birlikleri üzerinde denetim istiyor. Kabul etmek ittifak uyumunu azaltır ama ' + CW.ek(CW.cname(s, x.x), 'in') + ' halk havasını yatıştırır; reddetmek ulusal tepkiyi büyütür.';
      if (x.k === 'energy') return 'COMECON üyeleri dünya petrol fiyatı yükselirken Sovyet petrolünün eski fiyattan verilmesini istiyor. Sübvansiyon döviz geliri kaybı demek; dünya fiyatına geçmek blok içinde huzursuzluk doğurur.';
      if (x.k === 'condemn') return 'BM\'de ' + CW.cname(s, x.x) + ' hakkında kınama ve yaptırım tasarısı oylanacak. Güvenlik Konseyi\'nde veto hakkımız var; vetonun dünya kamuoyunda bedeli olur.';
      return 'Kuruluş gündemi';
    },
    opts: function (s, x) {
      if (x.k === 'autonomy') return [
        { t: 'Kabul et: ortak komutada söz hakkı', eff: function (s2) { O.autonomyResolved(s2, x.x); var o = s2.orgs.WARSAW; if (o) o.cohesion = Math.max(0, o.cohesion - 0.05); if (s2.sats && s2.sats[x.x]) s2.sats[x.x].mood = Math.min(100, s2.sats[x.x].mood + 8); CW.remember(s2, x.x, 'SU', 'visit', 6, 'Moskova özerklik talebimizi kabul etti'); } },
        { t: 'Reddet: komuta birliği korunmalı', eff: function (s2) { O.autonomyResolved(s2, x.x); var o = s2.orgs.WARSAW; if (o) o.cohesion = Math.min(1, o.cohesion + 0.02); if (s2.sats && s2.sats[x.x]) s2.sats[x.x].mood = Math.max(0, s2.sats[x.x].mood - 6); CW.remember(s2, x.x, 'SU', 'snub', -6, 'Moskova özerklik talebimizi reddetti'); } } ];
      if (x.k === 'energy') return [
        { t: 'Sübvansiyonu sürdür (yılda ~600 milyon $ döviz kaybı)', eff: function (s2) { s2.flags.comeconSubsidy = s2.t; s2.econ.reserves -= 600; Object.keys(s2.sats || {}).forEach(function (id) { s2.sats[id].mood = Math.min(100, s2.sats[id].mood + 4); }); var o = s2.orgs.COMECON; if (o) { o.energyT = s2.t; o.cohesion = Math.min(1, o.cohesion + 0.04); } } },
        { t: 'Kademeli olarak dünya fiyatına geç', eff: function (s2) { Object.keys(s2.sats || {}).forEach(function (id) { s2.sats[id].mood = Math.max(0, s2.sats[id].mood - 5); }); var o = s2.orgs.COMECON; if (o) { o.energyT = s2.t; o.cohesion = Math.max(0, o.cohesion - 0.05); } s2.econ.reserves += 300; } } ];
      if (x.k === 'condemn') return [
        { t: 'Veto et', eff: function (s2) { s2.culture.prestige -= Math.max(1, 2 - (CW.Statesmanship ? CW.Statesmanship.support(s2, 'SU', 'un') : 0) * 0.1); CW.remember(s2, x.x, 'SU', 'aid', 6, 'Moskova BM\'de bizi korudu'); Object.keys(s2.countries).forEach(function (id) { var c = s2.countries[id]; if (c.alive && c.gov === 'democracy' && CW.orient(s2, id) < 0.2 && id !== x.x && (CW.hashStr(id + s2.t) % 4 === 0)) CW.remember(s2, id, 'SU', 'snub', -2, 'Moskova BM\'de saldırganı korudu'); }); } },
        { t: 'Çekimser kal', eff: function (s2) { CW.remember(s2, x.x, 'SU', 'snub', -6, 'Moskova BM\'de bizi yalnız bıraktı'); var c = s2.countries[x.x]; if (c) { c.flags.unSanction = s2.t; c.gdp *= 0.995; } } },
        { t: 'Kınamayı destekle', eff: function (s2) { CW.remember(s2, x.x, 'SU', 'abandon', -15, 'Moskova BM\'de aleyhimize oy verdi'); s2.culture.prestige += 2; var c = s2.countries[x.x]; if (c) { c.flags.unSanction = s2.t; c.gdp *= 0.99; } } } ];
      return [{ t: 'Tamam', eff: function () { } }];
    } };

  // ---------- Dışişleri Bakanlığı otomasyonu (§19) ----------
  // Rutin: süresi dolan ticaret/kültür/bilim anlaşmalarının yenilenmesi (karşı taraf kabul ederse), aylık tek rapor.
  O.fa = function (s) { var f = CW.Influence.fa(s); if (!f.pol) f.pol = { renew: true }; if (!f.month) f.month = []; return f; };
  O.ROUTINE = { trade: 1, clearing: 1, cultural: 1, science: 1, tech: 0 };
  O.faMonth = function (s) {
    var f = O.fa(s), done = [];
    if (f.pol.renew) s.treaties.forEach(function (t) {
      if (t.status !== 'expired' || t.renewed || !CW.Diplomacy.hasSU(t)) return;
      if (t.expT === undefined) t.expT = s.t;
      if (s.t - t.expT > 1 || (t.rn && t.rn.no)) { t.renewed = -1; return; } // V0.10: oyuncu bitmesini seçtiyse yenilenmez
      if (!t.clauses.every(function (c) { return O.ROUTINE[c.type]; })) { t.renewed = -1; return; }
      var draft = { parties: t.parties.slice(), clauses: CW.deep(t.clauses).map(function (c) { delete c.live; return c; }), months: t.months || 60, proposer: 'SU', name: t.name };
      var ev = CW.Diplomacy.evaluate(s, draft), ok = t.parties.every(function (p) { return p === 'SU' || (ev[p] && ev[p].accept); });
      t.renewed = ok ? s.t : -1;
      if (ok) { CW.Diplomacy.sign(s, draft, ev); done.push('yenilendi: ' + t.name); } else done.push('karşı taraf yenilemedi: ' + t.name);
    });
    if (done.length) { var txt = done.join('; ') + '.'; CW.Influence.faLog(s, txt); CW.note(s, 'diplomacy', 'Dışişleri: rutin anlaşma işlemleri', txt, 'treaties'); }
  };
})();
