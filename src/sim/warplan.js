// V0.3: Savaş kararı süreci. Savaş, liderin tek başına bastığı bir düğme değildir:
//  1) Genelkurmay bir plan ve tahmin hazırlar (güç dengesi, süre, kayıp, maliyet, kimin karşı tarafa katılacağı).
//  2) Prezidyum üyeleri kendi hizipleri, lidere bağlılıkları, risk ve hedef ülkeye göre tutum alır.
//  3) Lider zemin hazırlayabilir (seferberlik hazırlığı, üyelerle tek tek görüşme, gerekçe/propaganda).
//  4) Konu Prezidyum'a getirilir: çoğunluk varsa savaş ilan edilir; yoksa oylama kaybedilir ve liderlik gücü sarsılır.
// Tüm tahminler deterministiktir (rastgelelik yok) ve yalnızca simülasyonun gerçekte kullandığı değerlerden türetilir.
(function () {
  'use strict';
  var W = CW.WarPlan = {};
  var Mi = function () { return CW.Military; };
  W.GOALS = { border: 'Sınırlı toprak kazanımı', regime: 'Rejim değişikliği (uydu yönetim)', annex: 'İlhak (Birliğe katma)' };
  var FBIAS = { mil: 15, hard: 10, sec: 5, appar: 0, nat: -5, techno: -10, reform: -15 };
  W.prep = function (s, target) { var p = (s.warPrep || {})[target]; return p && s.t - p.t0 <= 24 ? p : null; };

  // Karşı tarafa kimler katılır (savunma paktları; ABD'nin müdahale olasılığı)
  W.joiners = function (s, target) {
    var b = [], sup = [];
    Object.values(s.orgs).forEach(function (o) {
      if (!o.active || !o.ben || !o.ben.defense || o.members.indexOf(target) < 0 || o.members.indexOf('SU') >= 0) return;
      o.members.forEach(function (m) { if (m !== target && m !== 'SU' && b.indexOf(m) < 0 && sup.indexOf(m) < 0) (m === 'USA' || (s.countries[m] && s.countries[m].mil > 15) ? b : sup).push(m); });
    });
    s.wars.forEach(function (w) { if (!w.active) return; var side = w.b.indexOf(target) >= 0 ? w.b : w.a.indexOf(target) >= 0 ? w.a : null; if (side && side.indexOf('USA') >= 0 && b.indexOf('USA') < 0) b.push('USA'); if (side) side.forEach(function (m) { if (m !== target && m !== 'SU' && m !== 'USA' && b.indexOf(m) < 0) b.push(m); }); });
    if (CW.Military.usProtects(s, target) && b.indexOf('USA') < 0) b.push('USA');
    var c = s.countries[target], trustUS = s.rel[target] && s.rel[target].USA ? s.rel[target].USA.trust : 0;
    var usLevel = b.indexOf('USA') >= 0 ? 6 : (c && (c.suStatus === 'none' || !c.suStatus) && trustUS > 30 ? 3 : trustUS > 0 ? 2 : 0);
    return { b: b, sup: sup, usLevel: usLevel };
  };

  // Genelkurmay tahmini
  W.staff = function (s, target, goal) {
    var c = s.countries[target], J = W.joiners(s, target), P = W.prep(s, target);
    var w = { a: ['SU'], b: [target].concat(J.b), supA: [], supB: J.sup, suSide: 1, suLevel: 6, usSide: J.usLevel ? -1 : 0, usLevel: J.usLevel, type: 'interstate', insurgent: null };
    var A = Mi().strength(s, w, 1) * (P && P.mob && s.t >= P.mob ? 1.15 : 1) * (s.econ.policy.defense < 0.07 ? 0.85 : 1);
    var B = Mi().strength(s, w, -1);
    var ratio = A / (A + B);
    var rate = (ratio - 0.5) * 0.07; // aylık kontrol değişimi (Military.month ile aynı katsayı)
    var need = goal === 'border' ? 0.5 : 0.79;
    var months = rate > 0.001 ? Math.ceil(need / rate) : 99;
    var chance = CW.clamp(1 / (1 + Math.exp(-(ratio - 0.55) * 14)) - (J.b.indexOf('USA') >= 0 ? 0.25 : 0), 0.02, 0.97);
    var inten = (A + B) * 0.02, casM = 1.2 * (1 - ratio) * 2;
    var cost = 8 * s.econ.P; // Military COST[5] ile aynı
    var nato = CW.isMember(s, 'NATO', target);
    var chief = s.chars[s.inst.defense.head];
    var verdict = chance >= 0.6 && months <= 24 ? 'go' : chance >= 0.35 ? 'risky' : 'no';
    var advice = verdict === 'go' ? 'Plan uygulanabilir. Kızıl Ordu hedefe ' + (months < 99 ? '~' + months + ' ayda' : 'uzun sürede') + ' ulaşabilir.'
      : verdict === 'risky' ? 'Plan riskli. Genelkurmay önce seferberlik hazırlığı ve savunma bütçesinin artırılmasını öneriyor.'
        : 'Genelkurmay bu savaşa karşı: güç dengesi aleyhimize' + (J.b.indexOf('USA') >= 0 ? ' ve ABD doğrudan savaşa girer' : '') + '.';
    return {
      ratio: ratio, A: A, B: B, months: Math.min(months, 99), chance: chance, casPerMonth: casM, casTotal: casM * Math.min(months, 36), cost: cost,
      joiners: J, nato: nato, nuclear: nato || J.b.indexOf('USA') >= 0, verdict: verdict, advice: advice, chief: chief ? chief.name : 'Genelkurmay Başkanı',
      tension: nato ? 30 : 10, prepared: !!(P && P.mob && s.t >= P.mob), mobPending: !!(P && P.mob && s.t < P.mob)
    };
  };

  // Prezidyum üyelerinin tutumu
  W.member = function (s, c, target, goal, st) {
    var why = [], sc = 0, add = function (t, v) { if (Math.abs(v) >= 1) why.push([t, v]); sc += v; };
    var T = s.countries[target], rel = s.rel[target] && s.rel[target].SU ? s.rel[target].SU.trust : 0, P = W.prep(s, target);
    add(CW.DATA.factions[c.faction].name, FBIAS[c.faction] || 0);
    add('Lidere bağlılık', (c.loyal - 50) * 0.4);
    add('Genelkurmay tahmini (başarı %' + CW.fmt(st.chance * 100) + ')', (st.chance - 0.5) * 24 * (c.faction === 'mil' ? 1.5 : 1));
    add('Büyük savaştan yorgun ülke, nükleer çağın riski', -10);
    var provoked = rel < -30 || (s.pairs[CW.Diplomacy.pk('SU', target)] || 0) > 40 || CW.isMember(s, 'NATO', target) || CW.isMember(s, 'CENTO', target) || CW.isMember(s, 'SEATO', target);
    if (P && P.pretext && s.t >= P.pretext) add('Savaş gerekçesi hazır (basın kampanyası)', 6);
    else if (!provoked) add('Kışkırtma yok: dünya bunu saldırganlık sayar', -8);
    if (st.nato) add('NATO üyesine saldırı: nükleer savaş riski', -25);
    else if (st.joiners.b.indexOf('USA') >= 0) add('ABD karşı tarafta savaşır', -15);
    if (goal === 'annex') add('İlhak hedefi', -8); else if (goal === 'regime') add('Rejim değişikliği hedefi', -3);
    var other = s.wars.filter(function (w) { return w.active && (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); }).length;
    if (other) add('Süren başka savaşlar', -8 * other);
    if (rel < -30) add(T.name + ' düşmanca', 8); else if (rel > 20) add(T.name + ' ile iyi ilişkiler', -12);
    if (T.gov === 'communist') add('Sosyalist kardeş ülke', -10);
    if (s.econ.budget.bal < -0.03 * s.econ.gdp * s.econ.P) add('Bütçe açığı', -5);
    if ((c.faction === 'techno' || c.faction === 'reform') && s.satisfaction < 40) add('Halk huzursuz', -5);
    if (c.amb > 0.8 && s.power < 50) add('Lideri zayıflatma fırsatı', -8);
    if (P && P.lobby && s.t - P.lobby <= 6) add('Lider kendisiyle görüştü', 10);
    var v = sc >= 5 ? 'yes' : sc <= -5 ? 'no' : 'undecided';
    return { id: c.id, name: c.name, faction: c.faction, score: sc, vote: v, why: why.sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); }) };
  };

  W.assess = function (s, target, goal) {
    goal = goal || 'regime';
    var T = s.countries[target];
    if (!T || !T.alive || target === 'SU') return { fail: 'Geçersiz hedef' };
    if (goal === 'annex' && CW.Empire && !CW.Empire.contiguous(s, target)) return { fail: 'İlhak yalnızca Sovyet topraklarına komşu ülkeler için mümkün; uzak ülkede rejim değişikliğini seçin.' };
    var st = W.staff(s, target, goal);
    var members = CW.Politics.presidiumMembers ? CW.Politics.presidiumMembers(s) : s.presidium.map(function (id) { return s.chars[id]; }).filter(function (c) { return c && c.alive && c.id !== s.leaderId; });
    var votes = members.map(function (c) { return W.member(s, c, target, goal, st); });
    if (CW.Alliance) CW.Alliance.votes(s, votes); // V0.10: ittifaklar birlikte oy kullanır
    var yes = votes.filter(function (v) { return v.vote === 'yes'; }).length + 1; // lider
    var total = votes.length + 1, need = Math.floor(total / 2) + 1;
    var atWar = s.wars.some(function (w) { return w.active && (w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0) && (w.a.indexOf(target) >= 0 || w.b.indexOf(target) >= 0); });
    var req = [
      { ok: !atWar && target !== 'USA', t: target === 'USA' ? 'ABD\'ye doğrudan savaş: Genelkurmay bunu nükleer savaş sayar ve plan hazırlamaz.' : atWar ? 'Bu ülkeyle zaten savaştasınız.' : 'Hedefle süren bir savaş yok.' },
      { ok: s.econ.policy.defense >= 0.07, t: 'Savunma bütçesi en az %7 (şu an ' + CW.pct(s.econ.policy.defense, 1) + ')', fix: 'Ekonomi → Bütçe: savunmayı artırın' },
      { ok: st.verdict !== 'no' || st.prepared, t: 'Genelkurmay planı onaylıyor (şu an: ' + (st.verdict === 'go' ? 'onaylıyor' : st.verdict === 'risky' ? 'riskli buluyor' : 'karşı') + ')', fix: 'Seferberlik hazırlığı yapın, savunma bütçesini artırın ya da hedefi küçültün' },
      { ok: yes >= need, t: 'Prezidyum çoğunluğu: ' + yes + '/' + total + ' evet (' + need + ' gerekli)', fix: 'Kararsız üyelerle görüşün, gerekçe oluşturun ya da Genelkurmay tahminini iyileştirin' }
    ];
    var force = s.power >= 70 && req[0].ok;
    return { land: W.land(s, target, goal), advice: W.advice(s, target, goal, st), target: target, goal: goal, staff: st, votes: votes, yes: yes, total: total, need: need, req: req, ok: req.every(function (r) { return r.ok; }), canForce: force && !(req[3].ok && req[1].ok && req[2].ok), prep: W.prep(s, target) };
  };

  // V0.11.4: hedefin toprak sonucu ve tepkisi önceden yazılır: [metin, ...]
  W.land = function (s, target, goal) {
    var nm = CW.cname(s, target), La = CW.Land, F, A = []; if (goal === 'regime') return ['Toprak alınmaz: ' + nm + ' kendi sınırlarıyla kalır, yönetimi bize bağlanır.'];
    if (goal === 'annex') return [nm + ' bütünüyle Birliğe katılır. En ağır tepki budur: bütün dünya bunu ilhak sayar, direniş en uzun burada sürer.'];
    F = La.front(s, 'SU', target); if (!F.length) return [CW.ek(nm, 'de') + ' koparılacak ayrı bir bölge yok; zafer sınırı değiştirmez.'];
    F.forEach(function (x) { var y = La.share(s, x.id), r = La.reg(x.id); A.push(La.name(s, x.id) + ' (' + La.WHY[x.k] + '): ' + CW.fmt(y.pop, 1) + ' milyon kişi, ülke üretiminin %' + CW.fmt(y.g * 100, 1) + ' kadarı' + (r && r.k && r.ok ? ', ' + (r.kad || { petrol: 'petrol ve gaz', demir: 'kömür ve demir', metal: 'metal', uran: 'uranyum', tahil: 'tahıl' }[r.k] || r.k).toLocaleLowerCase('tr') : '') + '. Zaferde ya da ateşkeste cephenin %' + CW.fmt(x.at * 100) + ' kadarı elimizdeyse bizde kalır.'); });
    A.push('Bölge işgal altında başlar, az verim verir; elde tutmak yılda ~' + CW.fmt(CW.sum(F, function (x) { return La.share(s, x.id).pop; }) * CW.TUNE.land.garnizon.isgal * s.econ.P, 2) + ' milyar ₽ ve her ay kayıp ister; ' + nm + ' geri ister, komşuları ve Washington bunu tehdit sayar.'); return A;
  };
  // V0.6: savaş kararında bakanların görüşü
  W.advice = function (s, target, goal, st) {
    var T = s.countries[target]; if (!T) return [];
    var head = function (k) { var I = s.inst[k]; return I && s.chars[I.head]; }, out = [];
    var add = function (k, v, txt) { var h = head(k); if (h) out.push({ inst: { foreign: 'Dışişleri', economy: 'Gosplan', security: 'KGB', party: 'Parti' }[k], name: h.name, v: v, txt: txt }); };
    var J = W.joiners(s, target), us = J.b.indexOf('USA') >= 0, res = CW.Military.resist(s, target);
    add('foreign', us ? -1 : CW.Military.guaranteed(s, target) ? -1 : T.region === 'europe' ? -1 : 0, us ? 'ABD doğrudan savaşa girer: süper güç krizi kaçınılmaz.' : CW.Military.guaranteed(s, target) ? 'Batı bu ülkenin tarafsızlığını garanti ediyor; uluslararası kriz çıkar.' : 'Dünya kamuoyu tepki gösterecek; Bağlantısızlar uzaklaşır.');
    var cost = s.econ.policy.defense < 0.09 || s.econ.reserves < 1000;
    add('economy', cost ? -1 : 0, cost ? 'Bütçe ve döviz bu savaşı kaldırmaz; tüketim kısılır.' : 'Savaş ekonomisi yönetilebilir, ama kıtlık artar.');
    add('security', goal === 'annex' && res > 1.6 ? -1 : goal === 'annex' ? 0 : 1, goal === 'annex' ? 'İlhak sonrası direniş bekliyoruz (direnç katsayısı ' + CW.fmt(res, 1) + '). Yıllarca garnizon gerekir.' : 'Rejim değişikliği daha yönetilebilir; kurulacak yönetimi garnizonla koruruz.');
    return out;
  };
  // Zemin hazırlama eylemleri
  W.PREP = {
    mob: { name: 'Genelkurmay\'a seferberlik hazırlığı emri ver', desc: 'Birlikler sınıra kaydırılır, ikmal stokları oluşturulur. 3 ay sürer; güç dengesi %15 iyileşir.', cost: '1,5 milyar ₽; gerilim +4; hedef ülke ve komşuları tehdit algılar' },
    lobby: { name: 'Prezidyum üyeleriyle tek tek görüş', desc: 'Kararsız ve muhalif üyeleri ikna etmeye çalışırsınız. 6 ay boyunca tüm üyelerin tutumu +10 iyileşir.', cost: 'Liderlik gücü −3 (kişisel itibar harcanır)' },
    pretext: { name: 'Gerekçe oluştur: basın kampanyası ve sınır olayları', desc: 'Pravda ve KGB savaşın "zorunlu" olduğunu anlatan bir kampanya yürütür. 2 ay sonra hazır olur.', cost: 'İnandırıcılık −0,03; hedefle ilişkiler kötüleşir; yakalanırsa dünyada itibar kaybı' }
  };
  W.doPrep = function (s, target, kind) {
    var T = s.countries[target]; if (!T || !T.alive) return CW.fail('Geçersiz hedef');
    s.warPrep = s.warPrep || {}; var P = W.prep(s, target) || (s.warPrep[target] = { t0: s.t });
    if (kind === 'mob') {
      if (P.mob) return CW.fail(s.t < P.mob ? 'Seferberlik hazırlığı sürüyor (' + (P.mob - s.t) + ' ay kaldı)' : 'Seferberlik hazırlığı tamamlandı');
      if (s.econ.policy.defense < 0.06) return CW.fail('Savunma bütçesi seferberlik için çok düşük (en az %6)');
      P.mob = s.t + 3; CW.Economy.addDomestic(s, 1.5, 'Seferberlik hazırlığı', 60); CW.tens(s, 4);
      CW.remember(s, target, 'SU', 'threat', -12, 'Sovyet birlikleri sınıra yığıldı');
      CW.Politics.factionShock(s, { mil: 3, reform: -2 });
      CW.hist(s, 'Genelkurmay ' + T.name + ' sınırında seferberlik hazırlığına başladı.', 2, 'military');
      return CW.ok('Seferberlik hazırlığı başladı; 3 ay sonra tamamlanacak.');
    }
    if (kind === 'lobby') {
      if (P.lobby && s.t - P.lobby <= 6) return CW.fail('Üyelerle zaten görüştünüz; etkisi ' + (6 - (s.t - P.lobby)) + ' ay daha sürer');
      if (s.power < 30) return CW.fail('Liderlik gücünüz (' + CW.fmt(s.power) + ') üyeleri ikna etmeye yetmiyor (en az 30)');
      P.lobby = s.t; s.power -= 3;
      return CW.ok('Prezidyum üyeleriyle görüştünüz; tutumları 6 ay boyunca daha olumlu.');
    }
    if (kind === 'pretext') {
      if (P.pretext) return CW.fail(s.t < P.pretext ? 'Kampanya sürüyor' : 'Gerekçe zaten hazır');
      P.pretext = s.t + 2; s.culture.cred = Math.max(0, s.culture.cred - 0.03);
      if (s.rel[target]) s.rel[target].SU.trust = CW.clamp(s.rel[target].SU.trust - 8, -100, 100);
      CW.remember(s, target, 'SU', 'threat', -6, 'Sovyet basınında düşmanca kampanya');
      return CW.ok('Basın kampanyası başladı; 2 ay sonra gerekçe hazır olacak.');
    }
    return CW.fail('Bilinmeyen hazırlık');
  };

  // Konuyu Prezidyum'a getir: oylama
  W.propose = function (s, target, goal, force) {
    var A = W.assess(s, target, goal); if (A.fail) return CW.fail(A.fail);
    if (!A.req[0].ok) return CW.fail(A.req[0].t);
    if (force) {
      if (!A.canForce) return CW.fail('Kişisel otoriteyle dayatmak için liderlik gücü en az 70 olmalı (şu an ' + CW.fmt(s.power) + ')');
      s.power -= 8; CW.Politics.factionShock(s, { appar: -5, techno: -6, reform: -8 });
      CW.hist(s, 'Lider savaş kararını Prezidyum\'a rağmen kişisel otoritesiyle dayattı.', 2, 'politics');
      return W.launch(s, target, goal, 'Prezidyum\'a rağmen dayatıldı');
    }
    if (!A.req[1].ok) return CW.fail('Konu gündeme alınmadı: ' + A.req[1].t + '. ' + A.req[1].fix + '.');
    if (!A.req[2].ok) return CW.fail('Genelkurmay planı onaylamıyor: ' + A.staff.advice);
    if (!A.req[3].ok) {
      // Oylama yapılır ve kaybedilir: liderlik itibarı sarsılır
      s.power -= 5; CW.Politics.factionShock(s, { mil: A.staff.verdict === 'go' ? 0 : -2, appar: -2 });
      var opp = A.votes.filter(function (v) { return v.vote !== 'yes'; });
      opp.forEach(function (v) { var c = s.chars[v.id]; if (c) c.grudge = (c.grudge || 0) - 2; });
      CW.hist(s, 'Prezidyum ' + CW.cname(s, target) + ' ile savaş önerisini reddetti (' + A.yes + '/' + A.total + ').', 2, 'politics');
      CW.note(s, 'politics', 'Prezidyum savaşı reddetti', 'Evet: ' + A.yes + ', gerekli: ' + A.need + '. Karşı çıkanlar: ' + opp.map(function (v) { return v.name; }).join(', ') + '. Liderlik gücü −5.', 'politics');
      return CW.fail('Prezidyum öneriyi reddetti (' + A.yes + '/' + A.total + ' evet, ' + A.need + ' gerekliydi). Liderlik gücü −5.');
    }
    CW.hist(s, 'Prezidyum ' + CW.cname(s, target) + ' ile savaşı onayladı (' + A.yes + '/' + A.total + ').', 2, 'politics');
    return W.launch(s, target, goal, 'Prezidyum onayı ' + A.yes + '/' + A.total);
  };
  W.launch = function (s, target, goal, how) {
    var P = W.prep(s, target);
    var r = Mi().declareWar(s, target, goal, { approved: true });
    if (!r.ok) return r;
    var w = s.wars[s.wars.length - 1];
    if (P && P.mob && s.t >= P.mob && w) w.terr.forEach(function (t) { t.ctrl = Math.min(0.4, t.ctrl + 0.1); });
    if (P && P.pretext && s.t >= P.pretext) Object.keys(s.rel).forEach(function (o) { var m = s.memory.filter(function (x) { return x.a === o && x.b === 'SU' && x.t === s.t && x.type === 'threat'; })[0]; if (m) m.mag = Math.round(m.mag * 0.6); });
    if (s.warPrep) delete s.warPrep[target];
    return CW.ok(r.msg + ' (' + how + ')');
  };
})();
