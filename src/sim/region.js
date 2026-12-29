// V0.9: Güç puanı, kutuplar, bölgesel güçler ve gündemleri; büyük ve bölgesel güçlerin savaşlara katılımı;
// savaş deneyimi; işgal edilen bölgeler ve barış konferansları (tasarım §5.1, §10, §11, §18).
(function () {
  var R = CW.Region = {};
  var P = function () { return CW.Polity; };
  var real = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && !/^(INS|REB|MUJ)_/.test(id)); };

  // ---------- Gündem verisi (46 ülke; tarihî kancalar hooks.js ve bu modüldeki savaş kancalarında) ----------
  // g: gündem, r: başlıca rakipler (başlangıç düşmanlığı en az bu düzeyde), z: rakiple tartışmalı bölge adı (tek bölgeli ülkede işgal edilen kesim)
  R.AGENDA = {
    FRA: { g: 'Bağımsız güç, Afrika\'daki eski sömürgeler, kendi nükleer gücü', r: { GBR: 15 } }, GBR: { g: 'Commonwealth, Süveyş doğusu, ABD ile özel ilişki', r: { FRA: 15 } },
    BRD: { g: 'Yeniden birleşme, güvenlik, ticaret', r: { DDR: 60 } }, ITA: { g: 'Avrupa siyaseti, Akdeniz, sanayi' }, ESP: { g: 'Akdeniz, rejimin geleceği, Avrupa\'ya bütünleşme', r: { MAR: 30, GBR: 20 } },
    PRT: { g: 'Afrika sömürgeleri, rejimin sürekliliği' }, GRC: { g: 'Kıbrıs, Balkanlar', r: { TUR: 40 } }, YUG: { g: 'Bağlantısızlar önderliği, bağımsızlık', r: { ALB: 40 } }, POL: { g: 'Doğu Bloku içinde özerklik, ekonomi', r: { BRD: 35 } },
    CAN: { g: 'NATO, ABD ile ilişki, tahıl ve enerji, bağımsız dış politika' },
    EGY: { g: 'Arap birliği, Süveyş, kalkınma', r: { ISR: 70, SAU: 30 }, z: { ISR: 'Sina' } }, ISR: { g: 'Güvenlik, toprak, nükleer belirsizlik', r: { EGY: 70, SYR: 65, JOR: 50 }, z: { SYR: 'Golan Tepeleri', EGY: 'Sina', LBN: 'Güney Lübnan' } },
    SAU: { g: 'Monarşilerin korunması, petrol', r: { EGY: 30, IRN: 25 } }, IRN: { g: 'Bölgesel jandarma, Körfez', r: { IRQ: 45 }, z: { IRQ: 'Şattülarap' } }, IRQ: { g: 'Arap birliğinde liderlik, Körfez', r: { IRN: 45, KWT: 40 }, z: { IRN: 'Huzistan', KWT: 'Kuveyt sınırı' } },
    SYR: { g: 'Golan, Lübnan üzerinde etki', r: { ISR: 65, IRQ: 30 }, z: { ISR: 'Golan Tepeleri', LBN: 'Bekaa' } }, TUR: { g: 'Güvenlik, Kıbrıs, Boğazlar', r: { GRC: 40, SYR: 30 } },
    CHN: { g: 'Kendi kutbu, Asya\'da önderlik', r: { IND: 30, TWN: 80 }, z: { IND: 'Aksai Çin', VNS: 'Kuzey Vietnam sınırı', DRV: 'Lang Son' } }, IND: { g: 'Bağlantısızlar, Güney Asya\'da üstünlük', r: { PAK: 70, CHN: 30 }, z: { PAK: 'Keşmir', CHN: 'Aksai Çin' } },
    PAK: { g: 'Keşmir, ABD ve Çin ile ittifak', r: { IND: 70, AFG: 35 }, z: { IND: 'Keşmir' } }, AFG: { g: 'Tarafsızlık, Puştunistan', r: { PAK: 35 }, z: { PAK: 'Puştunistan' } },
    IDN: { g: 'Bölgesel önderlik, Bağlantısızlar', r: { MYS: 40 }, z: { MYS: 'Kuzey Borneo' } }, MYS: { g: 'Güneydoğu Asya güvenliği, ticaret', r: { IDN: 40 } }, JPN: { g: 'Ticaret, Kuril adaları', r: { CHN: 20 } },
    KOR: { g: 'ABD güvencesi, sanayileşme', r: { PRK: 85 } }, TWN: { g: 'Çin ile rekabet, ABD ilişkisi, teknoloji', r: { CHN: 80 } }, DRV: { g: 'Birleşme, Laos ve Kamboçya', r: { VNS: 80 } }, PRK: { g: 'Birleşme, rejimin sürekliliği', r: { KOR: 85 } },
    AUS: { g: 'Pasifik güvenliği, Asya siyaseti, Commonwealth', r: { IDN: 10 } }, ZAF: { g: 'Beyaz azınlık yönetimi, Namibya', r: { AGO: 40, MOZ: 30 } }, NGA: { g: 'Batı Afrika önderliği, birlik' },
    ETH: { g: 'Toprak bütünlüğü, Eritre', r: { SOM: 60 }, z: { SOM: 'Ogaden' } }, SOM: { g: 'Büyük Somali, Afrika Boynuzu', r: { ETH: 60, KEN: 35 }, z: { ETH: 'Ogaden', KEN: 'Kuzey Kenya' } },
    DZA: { g: 'Devrimci önderlik, Batı Sahra', r: { MAR: 45 }, z: { MAR: 'Tindouf' } }, MAR: { g: 'Batı Sahra, monarşinin sürekliliği', r: { DZA: 45 }, z: { DZA: 'Tindouf' } },
    LBY: { g: 'Pan-Arabizm, Sahel\'de etki', r: { TCD: 35, EGY: 20 }, z: { TCD: 'Aozou şeridi' } }, GHA: { g: 'Pan-Afrikanizm', r: { CIV: 20 } }, COD: { g: 'Orta Afrika, doğal kaynaklar, birlik' },
    AGO: { g: 'Bağımsızlık, iç rekabet, Güney Afrika', r: { ZAF: 40, COD: 25 } }, CUB: { g: 'Devrim ihracı, ABD\'ye karşı varlık', r: {} }, BRA: { g: 'Bölgesel güç, kalkınma', r: { ARG: 25 } },
    ARG: { g: 'Falkland, bölgesel prestij', r: { GBR: 35, CHL: 30, BRA: 25 }, z: { CHL: 'Beagle Kanalı' } }, MEX: { g: 'Bağımsız dış politika' }, CHL: { g: 'Bakır, siyasi dönüşüm', r: { ARG: 30, PER: 20 } },
    VEN: { g: 'Petrol, OPEC, bölgesel önderlik', r: { COL: 20, GUY: 30 }, z: { GUY: 'Esequibo' } }, COL: { g: 'Bölgesel güvenlik, iç çatışma', r: { VEN: 20 } }
  };
  var pk = function (a, b) { return CW.Diplomacy.pk(a, b); };
  R.seedRivals = function (s, only) {
    Object.keys(R.AGENDA).forEach(function (a) { var r = R.AGENDA[a].r || {}; Object.keys(r).forEach(function (b) { if (only && a !== only && b !== only) return; if (!real(s, a) || !real(s, b)) return; var k = pk(a, b); s.pairs[k] = Math.max(s.pairs[k] || 0, r[b]); if (CW.Ties) CW.Ties.ensure(s, a, b); }); });
  };
  var TN = { PSE: 'Batı Şeria', BGD: 'Doğu Pakistan', ERI: 'Eritre', NAM: 'Namibya', NCY: 'Kuzey Kıbrıs', FLK: 'Falkland Adaları', ESH: 'Batı Sahra', SVK: 'Slovakya', CZE: 'Çekya', SVN: 'Slovenya', HRV: 'Hırvatistan', BIH: 'Bosna-Hersek', SRB: 'Sırbistan', MNE: 'Karadağ', MKD: 'Makedonya', XKX: 'Kosova', PNG: 'Papua Yeni Gine', PRI: 'Porto Riko', GRL: 'Grönland', SSD: 'Güney Sudan', SML: 'Somaliland', KRM: 'Kırım', VNN: 'Kuzey Vietnam' };
  R.terrName = function (s, t) { return TN[t] || (s.colonies[t] ? s.colonies[t].name : CW.cname(s, t)); };
  // Kazanan kendi toprağını "işgal" edemez: tartışmalı kesim zaten onunsa rakibin sınır kesimini alır
  var WON = { 'EGY|ISR': 'Necef', 'SYR|ISR': 'Yukarı Celile', 'ETH|SOM': 'Hargeisa çevresi', 'DZA|MAR': 'Figuig' };
  R.gain = function (a, b) { return WON[a + '|' + b] || R.zone(a, b); };
  R.zone = function (a, b) { var A = R.AGENDA[a]; return A && A.z && A.z[b] ? A.z[b] : null; };

  // ---------- Güç puanı, bölgesel güçler, kutuplar (§10.1, §5.1) ----------
  // ekonomik büyüklük, nüfus, teknoloji (gelir düzeyi), askerî güç, istikrar, diplomatik ilişkiler, bölgesel ticaret, itibar
  // agg (isteğe bağlı): R.agg ile bir geçişte toplanmış diplomatik ilişki ve ticaret
  R.agg = function (s) { var A = {}; Object.keys(s.ties || {}).forEach(function (k) { var p = k.split('|'), r = s.ties[k]; for (var i = 0; i < 2; i++) { var id = p[i], o = A[id] || (A[id] = { dipl: 0, trade: 0, sphere: 0 }); o.trade += r.trade; if (r.tr[1 - i] > 30) o.dipl++; if (r.tr[1 - i] > 35 && r.trade > 12) o.sphere++; } }); return A; };
  R.score = function (s, id, agg) {
    var c = s.countries[id]; if (!c) return 0; var a = (agg || R.agg(s))[id] || { dipl: 0, trade: 0 };
    var pc = c.gdp / Math.max(0.1, c.pop);
    return CW.round(Math.sqrt(c.gdp) * 2 + Math.sqrt(c.pop) * 0.6 + Math.min(10, pc) * 0.8 + Math.sqrt(Math.max(0, c.mil)) * 1.5 + c.stab * 5 + Math.min(15, a.dipl) * 0.6 + Math.min(300, a.trade) / 40 + (c.sov || 0.5) * 3, 1);
  };
  R.year = function (s) {
    var G = s.rpow = s.rpow || { sc: {}, reg: {}, poles: [] }, byReg = {}, AG = R.agg(s);
    Object.keys(s.countries).forEach(function (id) { if (!real(s, id) || id === 'SU' || id === 'USA') return; var v = R.score(s, id, AG); G.sc[id] = v; var rg = s.countries[id].region; (byReg[rg] = byReg[rg] || []).push([id, v]); });
    Object.keys(G.sc).forEach(function (id) { if (!real(s, id)) delete G.sc[id]; });
    Object.keys(byReg).forEach(function (rg) {
      var L = byReg[rg].sort(function (a, b) { return b[1] - a[1]; }), med = L[Math.floor(L.length / 2)] ? L[Math.floor(L.length / 2)][1] : 0;
      L.forEach(function (x, i) { var was = G.reg[x[0]], thr = med * (was ? 1.45 : 1.6); var is = i < 2 && x[1] >= thr && x[1] >= (was ? 20 : 22); if (is && !was) { G.reg[x[0]] = s.t; CW.hist(s, CW.cname(s, x[0]) + ' bölgesel güç konumuna yükseldi.', 1, 'world'); } else if (!is && was) { delete G.reg[x[0]]; CW.hist(s, CW.cname(s, x[0]) + ' bölgesel güç konumunu yitirdi.', 1, 'world'); } });
    });
    // Kutup: yüksek güç, yüksek egemenlik ve kendi etki alanı (kendisine güvenen ve ticaretle bağlı en az 3 ülke)
    var su = 0; Object.keys(G.sc).forEach(function (id) { su = Math.max(su, G.sc[id]); });
    var poles = [];
    Object.keys(G.sc).forEach(function (id) {
      var c = s.countries[id]; if ((c.sov || 0.5) < 0.7 || G.sc[id] < Math.max(32, su * 0.6)) return; // V0.9 aşama 13: kutup, en güçlü devletin gücünün yarısından fazlasını ister (küçük tarafsız devletler kutup olmaz)
      var sphere = AG[id] ? AG[id].sphere : 0;
      if (sphere >= 3) poles.push(id);
    });
    poles.forEach(function (id) { if (G.poles.indexOf(id) < 0) { CW.hist(s, CW.cname(s, id) + ' kendi nüfuz alanıyla bağımsız bir güç merkezi (kutup) hâline geldi.', 2, 'world'); if (id === 'CHN' && !s.flags.chinaPole) s.flags.chinaPole = s.t; } });
    G.poles.forEach(function (id) { if (poles.indexOf(id) < 0) CW.hist(s, CW.cname(s, id) + ' kutup konumunu yitirdi.', 1, 'world'); });
    G.poles = poles;
  };
  R.isRegional = function (s, id) { return !!(s.rpow && s.rpow.reg[id] !== undefined); };
  R.isPole = function (s, id) { return !!(s.rpow && s.rpow.poles.indexOf(id) >= 0); };

  // ---------- Bölgesel güçlerin eylemleri (§10.2): etki alanı kurma ----------
  R.act = function (s) {
    if (!s.rpow) return;
    Object.keys(s.rpow.reg).forEach(function (a) {
      var A = s.countries[a]; if (!real(s, a) || (CW.hashStr(a) + s.t) % 6 !== 0) return;
      var cand = Object.keys(s.countries).filter(function (b) { var B = s.countries[b]; return b !== a && real(s, b) && b !== 'SU' && b !== 'USA' && B.region === A.region && B.gdp < A.gdp * 0.6 && (s.pairs[pk(a, b)] || 0) < 30 && CW.Ties.trust(s, b, a) > 5; });
      if (!cand.length) return;
      var b = cand.sort(function (x, y) { return CW.Ties.trust(s, y, a) - CW.Ties.trust(s, x, a); })[CW.hashStr(a + s.t) % Math.min(3, cand.length)];
      var hasAid = s.treaties.some(function (t) { return t.status === 'active' && t.parties.indexOf(a) >= 0 && t.parties.indexOf(b) >= 0 && t.clauses.some(function (c) { return c.type === 'aid' || c.type === 'mil_aid'; }); }); if (hasAid) return;
      var threatened = CW.Ties.rivalsOf(s, b, 50).length > 0;
      CW.Diplomacy.sign(s, { parties: [a, b], clauses: [{ type: threatened && A.mil > 15 ? 'mil_aid' : 'aid', from: a, to: b, amt: Math.round(A.gdp * 0.3) }], months: 36, proposer: a });
    });
  };

  // ---------- Savaşlara katılım (§11): büyük ve bölgesel güçler (ABD Military.usAI'de) ----------
  // Etkenler: stratejik önem (ilişki, ittifak, güvenlik garantisi), ekonomik çıkar (ticaret), rakip gücün faaliyeti, başarı ihtimali,
  // lojistik (aynı bölge), iç kamuoyu (savaş yorgunluğu), süren savaşlar, savaş deneyimi, nükleer tırmanma riski.
  R.POWERS = ['GBR', 'FRA', 'CHN'];
  // V0.11.4: silahlı hareketin devletler arası ilişkisi yoktur; komünist gerillaya yalnız oyuncu destek verebiliyordu. Komünist yönetimli güç aynı ideolojideki harekete yakındır;
  // hükûmete güvensizliği bunu artırır; dostluğu, uzaklık, savaş yorgunluğu, kötü savaş deneyimi ve süren savaşları keser (değer Ties.trust / 25 ile aynı ölçekte).
  R.kin = function (s, X, mov, gov) { return X.gov === 'communist' && mov.gov === 'communist' ? CW.TUNE.land.ic.yakin + Math.max(0, -CW.Ties.trust(s, X.id, gov)) / 25 : 0; };
  R.ext = function (s, w, ratio) {
    w.ext = w.ext || {};
    var arms = CW.Rivalry ? CW.Rivalry.arms(s, w) : {}, core = R.POWERS.concat(Object.keys((s.rpow || {}).reg || {})); // V0.11.5: iç savaşta rakipler ve güçlü ortaklar da silah verebilir
    var cands = core.concat(Object.keys(arms), w.type === 'civil' ? Object.keys(w.ext) : []).filter(function (id, i, a) { return a.indexOf(id) === i && real(s, id) && w.a.indexOf(id) < 0 && w.b.indexOf(id) < 0; });
    cands.forEach(function (id) {
      var X = s.countries[id], best = 0, side = 0, kin = 0;
      [1, -1].forEach(function (sd) {
        var mine = sd > 0 ? w.a : w.b, them = sd > 0 ? w.b : w.a;
        var v = 0;
        mine.forEach(function (m) { if (!s.countries[m] || m === 'SU' || m === 'USA') return; if (sd > 0 && m === w.insurgent && !real(s, m)) v += kin = R.kin(s, X, s.countries[m], w.b[0]); v += CW.Ties.trust(s, id, m) / 25 + (CW.Diplomacy.hasGuarantee && CW.Diplomacy.hasGuarantee(s, id, m) ? 2 : 0) + (CW.Ties.get(s, id, m) ? CW.Ties.get(s, id, m).trade / 40 : 0) + (s.colonies[m] && s.colonies[m].owner === id ? 3 : 0); });
        them.forEach(function (m) { v += (s.pairs[pk(id, m)] || 0) / 30; });
        if (arms[id] && arms[id].side === sd) v = Math.max(v, arms[id].v);
        if (w.colTerr && s.colonies[w.colTerr] && s.colonies[w.colTerr].owner === id) v -= 10; // kendi sömürge savaşı ayrı
        if (v > best) { best = v; side = sd; }
      });
      var near = s.countries[w.b[0]] && s.countries[w.b[0]].region === X.region ? 1 : 0.4;
      var busy = R.warsOf(s, id), wwv = X.ww || 0, exp = R.expMod(s, id);
      if (!side) best = 0;
      var tgt = Math.round(CW.clamp(best * near - busy * 1.5 - wwv * 2 + exp + (w.suSide && w.suLevel >= 5 && id !== 'CHN' ? -1 : 0), 0, 5)); // nükleer tırmanma riski: SSCB doğrudan varsa çekinir
      if (tgt >= 5 && X.mil < 20) tgt = 4;
      if (kin && side > 0) tgt = Math.min(tgt, CW.TUNE.land.ic.yakinMax);
      var civ = w.type === 'civil' && !!CW.Rivalry, los = civ && side && CW.Rivalry.losing(w, side); // V0.11.5: iç savaşta karar baştan verilir, kaybeden tarafa her ay ulaşır
      if (los && tgt > 0) tgt = Math.max(tgt, Math.min(CW.TUNE.riv.armMax, tgt + 1));
      if (civ && core.indexOf(id) < 0) tgt = Math.min(tgt, CW.TUNE.riv.armMax);
      var cur = w.ext[id] || { side: 0, lvl: 0 };
      if (!tgt && !cur.lvl) return;
      if (!side && cur.lvl) { cur.lvl = Math.max(0, cur.lvl - 1); if (!cur.lvl) delete w.ext[id]; else w.ext[id] = cur; return; }
      if (cur.side && cur.side !== side && cur.lvl) { cur.lvl = Math.max(0, cur.lvl - 1); if (!cur.lvl) delete w.ext[id]; else w.ext[id] = cur; return; }
      if (civ && w.months <= 1 && tgt > cur.lvl) { cur.lvl = Math.min(tgt, CW.TUNE.riv.armMax); cur.side = side; w.ext[id] = cur; return; }
      if ((s.t % 3 === 0 || los && tgt > cur.lvl) && tgt !== cur.lvl) { cur.lvl += Math.sign(tgt - cur.lvl); cur.side = side; w.ext[id] = cur; if (cur.lvl === 5) CW.hist(s, CW.cname(s, id) + ' ' + CW.ek(w.name, 'e') + ' sınırlı askerî müdahalede bulundu.', 2, 'military'); }
      if (cur.lvl === 0) delete w.ext[id];
    });
  };
  R.warsOf = function (s, id) { var n = 0; s.wars.forEach(function (w) { if (w.active && (w.a.indexOf(id) >= 0 || w.b.indexOf(id) >= 0 || (w.ext && w.ext[id] && w.ext[id].lvl >= 4))) n++; }); return n; };
  R.extStrength = function (s, w, side) { var st = 0; Object.keys(w.ext || {}).forEach(function (id) { var e = w.ext[id], X = s.countries[id]; if (X && e.side === side) st += CW.Military.POWER[e.lvl] * X.mil / 100 * (e.lvl <= 3 && CW.Rivalry && CW.Rivalry.losing(w, side) ? CW.TUNE.riv.armK : 1); }); return st; };

  // ---------- Savaş deneyimi (§11.3) ----------
  R.expMod = function (s, id) { var v = (s.wexp || {})[id] || 0; return CW.clamp(v, -2, 1.5); };
  R.learn = function (s, w, res) {
    s.wexp = s.wexp || {};
    var winner = res === 'A' ? 1 : res === 'B' ? -1 : 0;
    var add = function (id, side, lvl) { if (!lvl || lvl < 3) return; var d = winner === side ? 0.4 : winner === -side ? -(lvl >= 5 ? 1 : 0.4) : -0.15; s.wexp[id] = CW.round(CW.clamp((s.wexp[id] || 0) * 0.9 + d, -2.5, 2), 2); if (id === 'SU') CW.Politics.factionShock(s, d > 0 ? { mil: 4, hard: 2 } : { mil: -4, reform: 3 }); if (id === 'USA' && d <= -1) CW.hist(s, 'ABD\'de "' + w.name + '" sonrası müdahale isteksizliği (savaş sendromu).', 2, 'world'); };
    if (w.suSide) add('SU', w.suSide, w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0 ? 6 : w.suLevel);
    if (w.usSide) add('USA', w.usSide, w.usLevel);
    Object.keys(w.ext || {}).forEach(function (id) { add(id, w.ext[id].side, w.ext[id].lvl); });
    ['a', 'b'].forEach(function (k, i) { w[k].forEach(function (id) { if (real(s, id) && id !== 'SU' && id !== 'USA') { s.wexp[id] = CW.round(CW.clamp((s.wexp[id] || 0) * 0.9 + (winner === (i ? -1 : 1) ? 0.3 : winner ? -0.5 : -0.1), -2.5, 2), 2); } }); });
  };

  // ---------- İşgal edilen bölgeler ve barış konferansları (§18) ----------
  // Tek bölgeli ülkede kazanan tartışmalı kesimi (ör. Golan, Sina, Ogaden) işgal eder; çok bölgeli ülkede bölge el değiştirir.
  // İşgalin bedeli: kazanana işgal maliyeti ve direniş, kaybedene ekonomik kayıp ve intikam duygusu; tanınma zamanla değişir.
  R.afterWar = function (s, w, res, moved) {
    R.learn(s, w, res);
    if (w.type !== 'interstate' || w.insurgent || w.goal === 'annex' || res === 'ceasefire' && !(moved || []).length) return;
    var win = res === 'A' ? w.a[0] : res === 'B' ? w.b[0] : moved[0][1], lose = win === w.a[0] ? w.b[0] : w.a[0]; if (!real(s, win) || !real(s, lose) || win === 'SU' || lose === 'SU' || win === 'USA' || lose === 'USA') return;
    s.occ = s.occ || [];
    var zone = s.occ.some(function (o) { return !o.done && o.by === lose && o.from === win; }) ? null : R.gain(win, lose); // önce kendi kaybettiğini geri alır
    (moved || []).forEach(function (p) { var rg = CW.Land.reg(p[0]); if (p[2] === 'geri' || rg && !CW.Land.at(s, p[0])) return; var o = { id: CW.uid(s, 'oc'), by: p[1], from: p[0] && s.countries[lose] ? lose : null, terr: rg ? null : p[0], name: CW.Land.name(s, p[0]), t: s.t, rec: 0, war: w.id }; if (rg) { o.r = [p[0]]; Object.keys(CW.Land.ZONE).forEach(function (z) { if (CW.Land.ZONE[z].indexOf(p[0]) >= 0) o.name = z; }); s.countries[lose].stab = Math.max(0.05, s.countries[lose].stab - 0.05); } s.occ.push(o); });
    if (!(moved || []).length && res !== 'ceasefire' && zone && !s.occ.some(function (o) { return o.by === win && o.from === lose && o.name === zone && !o.done; })) {
      // V0.11.4: kesimin bölge kodu varsa bölge el değiştirir (nüfusu ve üretimiyle); kodu yoksa kaybedilen üretim işgal kaydında bekler, iadede döner
      var L = s.countries[lose], rg = (CW.Land.ZONE[zone] || []).filter(function (r) { return CW.Land.owner(s, r) === lose; }), oc = { id: CW.uid(s, 'oc'), by: win, from: lose, terr: null, name: zone, t: s.t, rec: 0, war: w.id };
      if (rg.length) { oc.r = rg; rg.forEach(function (r) { CW.Land.move(s, r, win, { st: 'isgal', why: w.name, quiet: true, zor: 1 }); }); } else { oc.hg = L.gdp * 0.03; L.gdp -= oc.hg; }
      s.occ.push(oc); L.stab = Math.max(0.05, L.stab - 0.05);
      CW.hist(s, CW.cname(s, win) + ' ' + CW.ek(zone, 'i') + ' işgal etti (' + CW.cname(s, lose) + ').', 2, 'world');
    }
    if (res === 'ceasefire') return;
    // Bir önceki işgali geri alma: kaybeden, işgalciyi yenerse bölgesini geri kazanır (ör. Mısır Sina'yı)
    s.occ.forEach(function (o) { if (!o.done && o.by === lose && o.from === win) { R.endOcc(s, o, 'savaşla geri alındı'); } });
  };
  R.endOcc = function (s, o, how) {
    o.done = s.t; o.how = how;
    // V0.11.4: tanınan işgal ilhaka döner, bitmeyen işgal bölgeyi nüfusu ve üretimiyle geri verir
    var ps = (o.r || []).concat(o.terr ? [o.terr] : []).filter(function (p) { return CW.Land.owner(s, p) === o.by; });
    if (how === 'tanındı') { ps.forEach(function (p) { var e = CW.Land.at(s, p); if (e && e.st === 'isgal') CW.Land.stage(s, p, 'ilhak'); }); if (!ps.length) (o.r || []).forEach(function (p) { CW.Land.move(s, p, o.by, { st: 'ilhak', why: how, quiet: true }); }); } else if (real(s, o.from)) ps.forEach(function (p) { CW.Land.move(s, p, o.from, { st: 'butun', why: how, quiet: !!o.r, zor: how === 'savaşla geri alındı' }); });
    if (o.hg) { var H = s.countries[how === 'tanındı' ? o.by : o.from]; if (H) H.gdp += o.hg; o.hg = 0; }
    var k = pk(o.by, o.from); if (how !== 'tanındı') s.pairs[k] = Math.max(0, (s.pairs[k] || 0) - 25); else s.pairs[k] = Math.max(0, (s.pairs[k] || 0) - 15);
    CW.hist(s, o.name + ': ' + (how === 'tanındı' ? CW.cname(s, o.by) + ' yönetimi tanındı' : CW.ek(CW.cname(s, o.from), 'e') + ' iade edildi (' + how + ')') + '.', 2, 'world');
  };
  R.monthOcc = function (s) {
    (s.occ || []).forEach(function (o) {
      if (o.done) return; var B = s.countries[o.by], F = s.countries[o.from];
      if (!B || !B.alive || !F || !F.alive) { o.done = s.t; var H = B && B.alive ? B : F && F.alive ? F : null; if (o.hg && H) { H.gdp += o.hg; o.hg = 0; } return; }
      if ((o.r || o.terr) && !o.old && !(o.r || []).concat(o.terr ? [o.terr] : []).some(function (p) { return CW.Land.owner(s, p) === o.by; })) { o.done = s.t; o.how = 'el değiştirdi'; return; }
      var k = pk(o.by, o.from); s.pairs[k] = Math.max(s.pairs[k] || 0, 55 - o.rec * 30); // intikam duygusu
      B.stab = Math.max(0.05, B.stab - 0.0008); // işgal maliyeti ve direniş
      // Tanınma: işgalcinin büyük güç desteği ile kaybedenin zayıflığı; yüksek egemenlikli kaybeden tanımaya direnir
      var rb = s.rel[o.by], rf = s.rel[o.from], back = rb ? Math.max(rb.USA.trust, rb.SU.trust) : 0, backF = rf ? Math.max(rf.USA.trust, rf.SU.trust) : 0;
      o.rec = CW.round(CW.clamp(o.rec + ((back - backF) / 100 - (F.sov || 0.5) * 0.5 + 0.2) * 0.004, 0, 1), 3);
      if (o.rec >= 1) { R.endOcc(s, o, 'tanındı'); return; }
      // Barış konferansı: iki tarafın yorgunluğu ve düşük düşmanlık zemin hazırlar
      if ((s.t - o.t) % 24 === 12 && s.t - o.t >= 36 && !CW.World.atWar(s, o.by) && !CW.World.atWar(s, o.from)) R.conference(s, o);
    });
  };
  R.conference = function (s, o) {
    var B = s.countries[o.by], F = s.countries[o.from];
    // Moskova'nın aracılık fırsatı: iki tarafla da ilişkisi varsa oyuncuya dosya
    var suB = s.rel[o.by] ? s.rel[o.by].SU.trust : -50, suF = s.rel[o.from] ? s.rel[o.from].SU.trust : -50;
    if (suB > 0 && suF > 0 && !s.decisions.some(function (d) { return d.ev === 'peace_conf'; })) { CW.Events.queue(s, 'peace_conf', { occ: o.id }); return; }
    var pReturn = CW.clamp(0.25 + (F.sov || 0.5) * 0.2 + (B.ww || 0) * 0.3 - o.rec * 0.4, 0.05, 0.7);
    if (CW.chance(s, pReturn)) { R.endOcc(s, o, 'barış konferansıyla'); CW.Diplomacy.sign(s, { parties: [o.by, o.from], clauses: [{ type: 'nonaggression', from: o.by, to: o.from }], months: 120, proposer: o.by }); }
  };
  CW.Events.DEFS.peace_conf = { id: 'peace_conf', cat: 'diplomacy', critical: false, repeat: true, title: 'Barış konferansı: Moskova arabulucu olabilir', cond: function () { return false; },
    text: function (s, x) { var o = (s.occ || []).filter(function (y) { return y.id === x.occ; })[0]; if (!o) return 'Konferans gündemi artık geçerli değil.'; return CW.cname(s, o.by) + ' ile ' + CW.cname(s, o.from) + ', ' + o.name + ' üzerine görüşmeye hazır görünüyor. İki taraf da Moskova\'yla ilişkisini sürdürüyor; arabuluculuk itibar kazandırır, başarısızlık ya da taraf tutma güven kaybettirir.'; },
    opts: function (s, x) {
      var o = (s.occ || []).filter(function (y) { return y.id === x.occ; })[0]; if (!o) return [{ t: 'Kapat', eff: function () { } }];
      return [
        { t: 'Arabuluculuk: kademeli geri çekilme ve uluslararası gözlem', eff: function (s2) { if (CW.chance(s2, 0.55)) { R.endOcc(s2, o, 'Moskova arabuluculuğuyla'); s2.culture.prestige += 2; CW.remember(s2, o.by, 'SU', 'treaty', 6, 'Moskova arabuluculuğu'); CW.remember(s2, o.from, 'SU', 'treaty', 8, 'Moskova arabuluculuğu'); CW.Diplomacy.sign(s2, { parties: [o.by, o.from], clauses: [{ type: 'nonaggression', from: o.by, to: o.from }], months: 120, proposer: 'SU' }); } else { CW.remember(s2, o.by, 'SU', 'snub', -3, 'Moskova\'nın başarısız arabuluculuğu'); CW.remember(s2, o.from, 'SU', 'snub', -3, 'Moskova\'nın başarısız arabuluculuğu'); CW.hist(s2, o.name + ' görüşmeleri sonuçsuz kaldı.', 1, 'diplomacy'); } } },
        { t: CW.ek(CW.cname(s, o.from), 'in') + ' iade talebini destekle', eff: function (s2) { CW.remember(s2, o.from, 'SU', 'aid', 8, 'Moskova davamızı destekledi'); CW.remember(s2, o.by, 'SU', 'snub', -10, 'Moskova karşı tarafı tuttu'); } },
        { t: CW.ek(CW.cname(s, o.by), 'in') + ' kazanımlarının tanınmasını destekle', eff: function (s2) { o.rec = Math.min(1, o.rec + 0.3); CW.remember(s2, o.by, 'SU', 'aid', 8, 'Moskova kazanımlarımızı tanıdı'); CW.remember(s2, o.from, 'SU', 'snub', -12, 'Moskova işgali meşrulaştırdı'); } },
        { t: 'Uzak dur', eff: function () { } }
      ];
    } };

  // ---------- Bölgesel savaş kancaları (koşullu; §10.3 tarihî kancalar) ----------
  var warHook = function (id, from, to, a, b, p, name, cond) {
    CW.Hooks.def({ id: id, from: from, to: to, p: p,
      cond: function (s) { if (!real(s, a) || !real(s, b)) return CW.cname(s, real(s, a) ? b : a) + ' yok'; if (CW.World.atWar(s, a) || CW.World.atWar(s, b)) return 'taraflardan biri zaten savaşta'; var h = s.pairs[pk(a, b)] || 0; if (h < 60) return 'düşmanlık savaş eşiğinin altında'; if (CW.Ties.trust(s, a, b) > 0) return 'taraflar arasında güven oluştu'; return cond ? cond(s) : null; },
      fire: function (s) { var B = s.countries[b]; var w = CW.Military.startWar(s, a, b, { name: name, terr: B.terr.slice(0, 1), ctrl0: 0.12, goal: 'border' }); return !!w; } });
  };
  warHook('war_ind_pak', 1962, 1975, 'PAK', 'IND', 0.012, 'Keşmir Savaşı', function (s) { return s.countries.PAK.mil >= s.countries.IND.mil * 0.5 ? null : 'Pakistan askerî açıdan zayıf'; });
  warHook('war_arab_isr', 1964, 1975, 'ISR', 'EGY', 0.01, 'Arap–İsrail Savaşı', function (s) { var e = s.countries.EGY; return e.mil > s.countries.ISR.mil * 0.6 ? null : 'Mısır bir tehdit oluşturmuyor'; });
  warHook('war_ogaden', 1964, 1985, 'SOM', 'ETH', 0.01, 'Ogaden Savaşı', function (s) { return s.countries.ETH.stab < 0.5 ? null : 'Etiyopya istikrarlı'; });
  warHook('war_iran_iraq', 1970, 1990, 'IRQ', 'IRN', 0.01, 'İran–Irak Savaşı', function (s) { var i = s.countries.IRN; return i.pol && i.pol.tr ? null : 'İran\'da geçiş dönemi yok'; });
  warHook('war_falkland', 1965, 1990, 'ARG', 'GBR', 0.004, 'Falkland Savaşı', function (s) { return s.countries.ARG.gov === 'military' && s.terr.FLK === 'GBR' ? null : 'Arjantin\'de cunta yok ya da adalar İngiliz değil'; });

  // ---------- Aylık ----------
  R.month = function (s) {
    if (s.t % 12 === 0 || !s.rpow) R.year(s);
    R.act(s);
    R.monthOcc(s);
  };
  R.newState = function (s, id) { R.seedRivals(s, id); };
})();
