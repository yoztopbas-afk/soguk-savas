// Bağımsız aktörler (V0.2): ülke çıkar profilleri, ülke dosyası (diplomasi paneli verisi), üçüncü ülkeler arası
// ilişkiler, seçimler/yönetim değişimleri, Çin'in bağımsız kutup davranışı ve ABD'nin ek stratejik davranışları.
// Ağır bir tüm-ülkeler ilişki matrisi tutulmaz: yalnızca s.pairs (seyrek düşmanlık/yakınlık) ve aktif anlaşmalar kullanılır.
(function () {
  'use strict';
  var W = CW.World, D = CW.DATA;
  var Dp = function () { return CW.Diplomacy; };

  // ---------- Ülkeye özgü çıkar ağırlıkları ----------
  // Ağırlıklar 0.4–1.8 arası; 1 = ortalama. Tasarım değerleridir (tarihsel eğilimlere dayalı, kalibrasyon).
  var OVR = {
    IND: { dev: 1.6, independence: 1.6, security: 0.9, ideology: 0.5, prestige: 1.2 },
    DDR: { security: 1.6, ideology: 1.4, dev: 1.1, independence: 0.5, prestige: 1.3 },
    TUR: { security: 1.7, territory: 1.5, trade: 1.0, independence: 1.1, ideology: 1.1 },
    FIN: { independence: 1.6, trade: 1.5, security: 1.1, ideology: 0.5 },
    YUG: { independence: 1.8, dev: 1.2, ideology: 0.8, prestige: 1.2 },
    CHN: { tech: 1.7, dev: 1.4, prestige: 1.5, independence: 1.4, ideology: 1.2 },
    EGY: { security: 1.4, dev: 1.5, independence: 1.5, prestige: 1.2 },
    FRA: { independence: 1.3, prestige: 1.4, trade: 1.1 },
    BRD: { security: 1.3, prestige: 1.5, trade: 1.3, territory: 1.3 },
    JPN: { trade: 1.6, territory: 1.4, security: 1.1, dev: 0.6 },
    IDN: { dev: 1.4, independence: 1.6, prestige: 1.1 },
    AFG: { dev: 1.6, security: 1.0, independence: 1.2 },
    IRN: { independence: 1.5, dev: 1.2, trade: 1.2, security: 1.1 },
    POL: { independence: 1.3, dev: 1.2, territory: 1.1 },
    HUN: { independence: 1.2, dev: 1.1 },
    CSK: { dev: 1.1, trade: 1.2, independence: 1.1 },
    GRC: { security: 1.5, territory: 1.1 },
    AUT: { independence: 1.7, trade: 1.2, security: 1.1 },
    SWE: { independence: 1.5, trade: 1.3 },
    MNG: { security: 1.5, dev: 1.3 },
    PRK: { security: 1.7, ideology: 1.4, dev: 1.2, independence: 1.2 },
    CUB: { security: 1.4, trade: 1.5, ideology: 1.1 },
    SYR: { security: 1.6, dev: 1.1, ideology: 0.9 },
    IRQ: { security: 1.2, dev: 1.1, independence: 1.2 },
    GBR: { trade: 1.3, prestige: 1.3, security: 1.2 },
    ITA: { trade: 1.3, dev: 0.9 },
    MMR: { independence: 1.6, dev: 1.3 },
    ISR: { security: 1.8, ideology: 0.7 },
    ETH: { security: 1.2, dev: 1.3 },
    ARG: { trade: 1.4, independence: 1.3 },
    BRA: { dev: 1.3, trade: 1.3 },
    MEX: { independence: 1.3, trade: 1.1 }
  };
  // Özel talepler ve hassasiyetler (ülke dosyasında gösterilir; yalnızca simülasyon karşılığı olan maddeler)
  var SPECIAL = {
    TUR: [['concession:withdrawClaims', 'Kars-Ardahan talepleri ve Boğazlar notasından resmen vazgeçilmesi']],
    JPN: [['territory', 'Kuril Adaları meselesi (oyunda toprak maddesiyle temsil edilir)']],
    BRD: [['concession:berlin', 'Berlin geçişlerinin kolaylaştırılması ve aile ziyaretleri']],
    DDR: [['security_guarantee', 'Batı Almanya karşısında güvenlik garantisi ve siyasi tanınma desteği']],
    AUT: [['concession:austriaNeutral', 'İşgalin sona ermesi ve tarafsızlık temelinde bağımsızlık']],
    CHN: [['tech', 'Nükleer ve sanayi teknolojisi transferi; eşit ortaklık']],
    IND: [['credit', 'Sanayileşme kredisi (çelik, baraj) ve bloklara girmeden işbirliği']],
    EGY: [['mil_aid', 'Silah alımı (Batı reddederse) ve baraj finansmanı']],
    FIN: [['trade', 'Ticaretin sürdürülmesi; tarafsızlığa saygı']],
    YUG: [['concession:recognize', 'Eşit statü: "sosyalizme farklı yollar" ilkesinin tanınması']],
    GRC: [['nonaggression', 'Kuzey sınırında güvenlik; iç savaş mirasının kapanması']],
    IRN: [['trade', 'Petrol millîleştirmesine dış destek ve alternatif pazar']]
  };
  W.interests = function (s, id) {
    var c = s.countries[id]; if (!c) return {};
    var need = Dp().need(c), R = s.rel[id] || { SU: { threat: 0 }, USA: { threat: 0 } };
    var nonal = Math.abs(CW.orient(s, id)) < 0.3 && !CW.inBloc(s, id);
    var hostile = 0; Object.keys(s.pairs || {}).forEach(function (k) { var p = k.split('|'); if ((p[0] === id || p[1] === id) && s.pairs[k] > hostile) hostile = s.pairs[k]; });
    var w = {
      dev: 0.6 + need * 0.9,
      security: 0.6 + Math.max(R.SU.threat, R.USA.threat) / 70 + hostile / 150 + (W.atWar(s, id) ? 0.5 : 0),
      independence: 0.8 + (nonal ? 0.4 : 0) + (c.flags.newState ? 0.4 : 0) - (c.suStatus === 'satellite' ? 0.3 : 0),
      trade: 0.8 + (c.region === 'europe' ? 0.25 : 0) + Math.min(0.4, c.gdp / 400),
      tech: 0.7 + (need > 0.4 && need < 0.9 ? 0.4 : 0.1),
      ideology: 0.4 + Math.abs(c.eco) * 0.8,
      prestige: 0.9,
      territory: 0.8
    };
    var o = OVR[id]; if (o) Object.keys(o).forEach(function (k) { w[k] = o[k]; });
    Object.keys(w).forEach(function (k) { w[k] = CW.round(CW.clamp(w[k], 0.4, 1.8), 2); });
    return w;
  };
  // Madde türü → çıkar boyutu
  W.CLAUSE_INTEREST = { trade: 'trade', clearing: 'trade', embargo_lift: 'trade', credit: 'dev', aid: 'dev', tech: 'tech', mil_aid: 'security', security_guarantee: 'security', nonaggression: 'security', cultural: 'prestige', base: 'independence', neutrality: 'independence', status: 'independence', territory: 'territory', payment: 'dev', concession: 'prestige' };
  // Değeri ülkenin çıkar ağırlığıyla ölçekler: kazanımlar ağırlıkla büyür; egemenlik kayıpları bağımsızlık ağırlığıyla büyür.
  W.weigh = function (s, xid, cl, v) {
    var k = W.CLAUSE_INTEREST[cl.type]; if (!k) return v;
    var w = W.interests(s, xid)[k] || 1;
    if (v >= 0) return v * w;
    if (k === 'independence' || k === 'territory') return v * w;
    return v * (1 + (1 - w) * 0.3);
  };

  // ---------- Ülke dosyası ----------
  var NEED_TXT = {
    dev: 'Ekonomik kalkınma: kredi, sanayi yatırımı ve uzman desteği',
    security: 'Güvenlik: tehdit algısını azaltacak güvenceler ve savunma kapasitesi',
    independence: 'Bağımsızlık: dayatma olmadan eşit ilişki, bloklar arasında hareket alanı',
    trade: 'Ticaret: pazar erişimi, ambargo ve kısıtlamaların kaldırılması',
    tech: 'Teknoloji: sanayi ve bilim transferi',
    ideology: 'İdeolojik yakınlık ve siyasi destek',
    prestige: 'Uluslararası itibar ve tanınma',
    territory: 'Toprak ve sınır meseleleri'
  };
  W.profile = function (s, id) {
    var c = s.countries[id]; if (!c || !c.alive || id === 'SU') return null;
    var I = W.interests(s, id), R = s.rel[id], ex = R ? W.explain(s, id, 'SU') : null;
    var needs = Object.keys(I).map(function (k) { return { k: k, w: I[k], text: NEED_TXT[k] }; }).sort(function (a, b) { return b.w - a.w; }).slice(0, 3);
    // Tehdit algısı: kimden?
    var foes = [];
    Object.keys(s.pairs || {}).forEach(function (k) { var p = k.split('|'); if ((p[0] === id || p[1] === id) && s.pairs[k] >= 30) { var o = p[0] === id ? p[1] : p[0]; if (s.countries[o] && s.countries[o].alive || o === 'SU') foes.push({ id: o, v: s.pairs[k] }); } });
    foes.sort(function (a, b) { return b.v - a.v; });
    var threat = R ? { su: Math.round(R.SU.threat), us: Math.round(R.USA.threat), top: ex.threat.slice().sort(function (a, b) { return b[1] - a[1]; })[0] } : null;
    // Geçmiş anlaşmazlıklar (devlet hafızasındaki olumsuz kayıtlar)
    var disputes = CW.Memory.top(s, id, 'SU', 12).filter(function (m) { return m.w < -1; }).slice(0, 4).map(function (m) { return { t: m.m.t, text: m.m.text, w: m.w }; });
    var goodwill = CW.Memory.top(s, id, 'SU', 12).filter(function (m) { return m.w > 1; }).slice(0, 3).map(function (m) { return { t: m.m.t, text: m.m.text, w: m.w }; });
    var treaties = s.treaties.filter(function (t) { return t.status === 'active' && t.parties.indexOf(id) >= 0 && t.parties.indexOf('SU') >= 0; });
    var orgs = Object.values(s.orgs).filter(function (o) { return o.active && o.members.indexOf(id) >= 0; }).map(function (o) { return o.name; });
    var security = [];
    ['NATO', 'ANZUS', 'SEATO', 'CENTO', 'WARSAW', 'BALKAN'].forEach(function (k) { if (CW.isMember(s, k, id)) security.push(s.orgs[k].name); });
    if (CW.Diplomacy.neutral(c)) security.push('Tarafsız' + (c.flags.neutralEnd !== undefined ? ' (' + CW.dateStr(c.flags.neutralEnd) + ' tarihine kadar)' : '')); // V0.10
    if (c.bases.indexOf('USA') >= 0) security.push('ABD üssü'); if (c.bases.indexOf('SU') >= 0) security.push('Sovyet üssü');
    // Müzakereye açık konular: tek maddelik teklifler bu ülkenin gözünden değerlendirilir
    var topics = [];
    if (R && id !== 'USA') {
      var cand = [
        { type: 'trade', from: 'SU', to: id, lvl: 1 }, { type: 'clearing', from: 'SU', to: id }, { type: 'credit', from: 'SU', to: id, amt: 200, rate: 0.025, term: 120 },
        { type: 'aid', from: 'SU', to: id, amt: 100 }, { type: 'tech', from: 'SU', to: id, field: 'industry' }, { type: 'cultural', from: 'SU', to: id },
        { type: 'nonaggression', from: 'SU', to: id }, { type: 'security_guarantee', from: 'SU', to: id }, { type: 'mil_aid', from: 'SU', to: id },
        { type: 'base', from: id, to: 'SU' }, { type: 'neutrality', from: id }, { type: 'concession', from: id, kind: 'leftLegal' }
      ];
      (SPECIAL[id] || []).forEach(function (sp) { var p = sp[0].split(':'); if (p[0] === 'concession') cand.unshift({ type: 'concession', from: 'SU', to: id, kind: p[1], special: sp[1] }); });
      var gm = Dp().globalMod(s, id).v;
      cand.forEach(function (cl) {
        if (cl.type === 'neutrality' && !CW.inBloc(s, id)) return;
        if (cl.type === 'concession' && cl.kind === 'austriaNeutral' && (id !== 'AUT' || s.flags.austriaFree)) return;
        if (cl.kind === 'leftLegal' && Dp().leftFree(s, c)) return; // V0.10: yasak yoksa konu da yok
        // V0.10: anlaşma masasıyla aynı ölçü: madde değeri + ülkenin hedefleri; −25 altı orada kesin rettir
        var gf = CW.Goals ? CW.Goals.fit(s, id, cl) : null, val = Dp().value(s, cl, id), own = val.v + (gf ? gf.v : 0), v = own + gm;
        var reason = Dp().validate(s, {parties:['SU',id],clauses:[cl],months:36});
        topics.push({ cl: cl, reason: reason, why: gf && gf.v < val.v ? gf.why : val.why, v: Math.round(v), st: own < Dp().HARD_NO ? 'closed' : v >= 0 ? 'open' : 'cond', text: cl.special || Dp().clauseText(s, cl) });
      });
    }
    var expects = (SPECIAL[id] || []).map(function (x) { return x[1]; });
    if (!expects.length) needs.slice(0, 2).forEach(function (n) {
      var m = { dev: 'Kalkınma kredisi veya yardım', security: 'Güvenlik güvencesi ya da en azından saldırmazlık', independence: 'İç işlerine karışılmaması', trade: 'Ticaret anlaşması', tech: 'Teknoloji transferi', ideology: 'Siyasi destek', prestige: 'Eşit muamele ve tanınma', territory: 'Sınır meselelerinde uzlaşma' }[n.k];
      if (m) expects.push(m);
    });
    return { id: id, interests: I, needs: needs, expects: expects, foes: foes.slice(0, 3), threat: threat, disputes: disputes, goodwill: goodwill, treaties: treaties, orgs: orgs, security: security, topics: topics.sort(function (a, b) { return b.v - a.v; }) };
  };
  // Güven değişiminin kısa gerekçesi (aylık değerlendirme için)
  W.relWhy = function (s, id) {
    if (!s.rel[id] || !s.countries[id]) return '';
    var ex = W.explain(s, id, 'SU').trust.slice().sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); });
    var recent = s.memory.filter(function (m) { return m.a === id && m.b === 'SU' && s.t - m.t <= 2; }).sort(function (a, b) { return Math.abs(b.mag) - Math.abs(a.mag); })[0];
    return recent ? recent.text : (ex[0] ? ex[0][0] : '');
  };

  // ---------- Üçüncü ülkeler arası ilişkiler ve yönetim değişimleri ----------
  var DEM_GOV = ['Sosyal demokrat hükümet', 'Merkez sağ koalisyon', 'Muhafazakâr hükümet', 'Liberal-merkez koalisyon', 'Halkçı-milliyetçi hükümet'];
  W.thirdParties = function (s) {
    var yr = CW.year(s.t), pk = Dp().pk;
    // 1) Düşmanlık/yakınlık çiftleri yavaşça değişir; yüksek gerilimli komşular sınır anlaşmazlığı yaşar
    Object.keys(s.pairs).forEach(function (k) {
      var p = k.split('|'), a = s.countries[p[0]], b = s.countries[p[1]];
      if (!a || !b || !a.alive || !b.alive || p[0] === 'SU' || p[1] === 'SU') return;
      var v = s.pairs[k], atWar = s.wars.some(function (w) { return w.active && ((w.a.indexOf(p[0]) >= 0 && w.b.indexOf(p[1]) >= 0) || (w.a.indexOf(p[1]) >= 0 && w.b.indexOf(p[0]) >= 0)); });
      if (!atWar) s.pairs[k] = Math.max(0, v - 0.08 + (a.gov === 'military' || b.gov === 'military' ? 0.05 : 0));
      if (v >= 40 && !atWar && CW.chance(s, 0.006)) {
        s.pairs[k] = Math.min(100, v + 6);
        [a, b].forEach(function (x) { x.stab = Math.max(0.05, x.stab - 0.02); });
        CW.news(s, a.name + ' ile ' + b.name + ' arasında sınır gerginliği', { su: 'Emperyalist kışkırtmalar bölgede yeni bir gerginlik yarattı.', west: a.name + '–' + b.name + ' sınırında silahlı olaylar.', nam: 'Bölgesel liderler itidal çağrısı yaptı.' }, 1, 'world');
        CW.hist(s, a.name + ' ile ' + b.name + ' arasında sınır gerginliği.', 1, 'world');
      }
    });
    // 2) Seçimler ve hükümet değişimleri (demokrasilerde yaklaşık 4–5 yılda bir; ekonomiye ve sol hareketlere bağlı)
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || c.id === 'SU' || c.id === 'USA' || c.gov !== 'democracy') return;
      if ((CW.hashStr(c.id) + s.t) % 54 !== 0) return;
      var cp = CW.Influence ? CW.Influence.cp(s, c) : { str: 0, legal: false, org: 0 };
      // V0.9: kazanma olasılığı odakların etkili gücünden ve ekonominin iktidara etkisinden (Polity.vote); yasal parti sol bloğu güçlendirir
      var pL = CW.Polity ? CW.Polity.vote(s, c) + (cp.legal ? cp.str * 0.25 : 0) + (c.elecSU || 0) : 0.45 + ((c.g - 0.03) * 5 + (c.left - 0.25) + (cp.legal ? cp.str * 0.5 : 0)) * 0.6, leftWin = CW.rng(s) < CW.clamp(pL, 0.12, 0.88);
      var old = c.leader, wasLeft = !!c.leftGov;
      c.leader = leftWin ? (c.left > 0.35 ? DEM_GOV[0] : DEM_GOV[3]) : (c.eco < -0.6 ? DEM_GOV[2] : DEM_GOV[1]);
      if (CW.rng(s) < 0.15) c.leader = DEM_GOV[4];
      c.leftGov = false; c.elecSU = 0;
      // V0.8.8: tarihsel lider (kazanan kanadın o yıla en yakın hükümet başkanı)
      var hp = CW.Leaders && CW.Leaders.demPick ? CW.Leaders.demPick(c, CW.year(s.t), leftWin ? 'L' : 'R') : null; c.demSide = leftWin ? 'L' : 'R'; if (hp) c.leader = hp[0];
      // Yasal ve güçlü komünist parti seçimle koalisyona girebilir. Seçim zaferi tek parti rejimi ilanı değildir.
      if (leftWin && cp.legal && !cp.front && cp.str >= 0.3) {
        c.leftGov = true; c.leader = hp ? hp[0] + ' (halk cephesi hükümeti)' : 'Halk cephesi hükümeti (komünistler dahil)'; s.rel[c.id].SU.trust = CW.clamp(s.rel[c.id].SU.trust + 8, -100, 100); s.rel[c.id].USA.trust = CW.clamp(s.rel[c.id].USA.trust - 6, -100, 100);
        if (cp.str >= 0.42 && cp.org >= 0.5 && CW.rng(s) < 0.5) {
          c.leader = hp ? hp[0] + ' (sosyalist koalisyon)' : 'Seçimle gelen sosyalist koalisyon';
          // KALİBRASYON: seçimle alınan güçlü reform yetkisi, anayasal düzeni değiştirmeden ekonomik çizgiyi etkiler.
          c.eco = CW.clamp(c.eco + 0.15, -1, 1); CW.tens(s, 2);
          CW.hist(s, CW.ek(c.name, 'de') + ' seçimle sosyalist koalisyon iktidara geldi.', 2, 'world');
          CW.note(s, 'diplomacy', CW.ek(c.name, 'de') + ' sosyalist koalisyon', 'Güçlü sol koalisyon seçimle iktidara geldi; çok partili düzen sürüyor. Yeni hükümetin reformları ve dış politikası kendi koşullarına bağlı.', 'country:' + c.id);
        } else CW.hist(s, CW.ek(c.name, 'de') + ' komünistlerin katıldığı halk cephesi hükümeti kuruldu.', 2, 'world');
      }
      c.eco = CW.clamp(c.eco + (leftWin ? 0.06 : -0.06), -1, 1); c.govSince = s.t; if (CW.Polity && c.pol) CW.Polity.coalition(s, c);
      if (old !== c.leader) { CW.Memory.leaderChanged(s, c.id); CW.news(s, CW.ek(c.name, 'de') + ' seçim: ' + c.leader + ' iktidarda', null, 1, 'world'); if (c.gdp > 250 && !c.leftGov) CW.hist(s, CW.ek(c.name, 'de') + ' seçimler: ' + c.leader + '.', 1, 'world'); }
    });
    // 3) Çin'in bağımsız kutup davranışı
    W.chinaPole(s);
    // 4) ABD'nin ek stratejik davranışları
    CW.US.extra(s);
  };

  // ---------- Çin: ideolojik yakınlık her konuda ortak çıkar demek değildir ----------
  W.chinaPole = function (s) {
    var c = s.countries.CHN; if (!c || !c.alive) return;
    var tr = s.rel.CHN.SU.trust, yr = CW.year(s.t);
    // Bağımsızlık eğilimi: Çin, gücü arttıkça eşit ortaklık ister. Vesayetçi tutum güveni aşındırır.
    var eq = s.flags.chinaEqual || CW.Pole && CW.Pole.has(s, 'CHN') && CW.Pole.cur(s).eq ? 1 : 0; // V0.12.1: eşit önder olan Çin'e vesayet tutumu sürmez
    if (yr >= 1956 && !s.flags.sinoSplit && s.t % 6 === 0 && !eq && c.gdp > 320) CW.remember(s, 'CHN', 'SU', 'snub', -1.5, 'Moskova\'nın "ağabey" tutumu');
    // Kutup: ayrılık olduysa ya da Çin güçlüyse kendi nüfuz alanını kurar
    var pole = s.flags.sinoSplit || (c.gdp > s.econ.gdp * 2.4 && tr < 20);
    if (pole && !s.flags.chinaPole) { s.flags.chinaPole = s.t; CW.hist(s, 'Çin kendi nüfuz alanını kurmaya başladı.', 2, 'world'); CW.news(s, 'Pekin Üçüncü Dünya\'da kendi ittifak ağını kuruyor', { su: 'Çin yönetiminin bölücü tutumu antiemperyalist cepheyi zayıflatıyor.', west: 'Komünist dünyada ikinci merkez: Pekin.', nam: 'Pekin kalkınma yardımı ve "dayanışma" teklif ediyor.' }, 2, 'world'); }
    if (s.flags.chinaPole && s.t % 4 === 0 && !(CW.Pole && CW.Pole.has(s, 'CHN'))) { // V0.12.1: güç merkezi olan Çin'in hamleleri sim/poleact.js'tedir
      var cand = Object.values(s.countries).filter(function (x) { return x.alive && x.id !== 'CHN' && x.id !== 'USA' && x.suStatus !== 'satellite' && !x.flags.chinaAligned && (x.region === 'asia' || x.region === 'africa') && x.left > 0.25 && CW.orient(s, x.id) > -0.4; });
      if (cand.length && CW.chance(s, 0.35)) {
        var x = CW.pick(s, cand); x.flags.chinaAligned = s.t; x.aidCN = (x.aidCN || 0) + 1;
        if (s.rel[x.id]) s.rel[x.id].SU.trust = CW.clamp(s.rel[x.id].SU.trust - 4, -100, 100);
        CW.news(s, 'Çin ' + CW.ek(x.name, 'e') + ' kalkınma yardımı ve uzman gönderiyor', null, 1, 'world');
        CW.hist(s, x.name + ' Pekin\'e yakınlaştı.', 1, 'world');
      }
      // Pekin'in desteği zamanla azalırsa bağ çözülür
      Object.values(s.countries).forEach(function (x) { if (x.flags && x.flags.chinaAligned && s.t - x.flags.chinaAligned > 96 && CW.chance(s, 0.05)) x.flags.chinaAligned = 0; });
    }
  };

  // ---------- ABD: oyuncudan bağımsız ek davranışlar ----------
  CW.US.extra = function (s) {
    var u = s.us, yr = CW.year(s.t); u.flags = u.flags || {};
    // V0.9.3: eski istikrar desteği aynı anlaşma doğrulama/ödeme yoluna bağlanır.
    if (s.t % 6 === 3 && u.aid > 0.004 && !u.crisis.debt) {
      var al = Object.values(s.countries).filter(function (c) { return c.alive && CW.inBloc(s, c.id) < 0 && c.stab < 0.65; });
      if (al.length) { var ac = CW.pick(s, al), ar = CW.Statesmanship.allyAid(s, ac); if (ar.ok && CW.chance(s, 0.4)) CW.news(s, 'ABD ' + ac.name + ' için fonlanmış istikrar yardımı sağladı', null, 1, 'world'); }
    }
    // İttifak gerginliği: yüksek ABD hegemonyası + bağımsızlıkçı müttefik (ör. Fransa) → askerî kanattan uzaklaşma
    var fr = s.countries.FRA;
    if (fr && fr.alive && yr >= 1958 && !u.flags.franceStrain && CW.isMember(s, 'NATO', 'FRA') && u.hegemony > 0.6 && s.rel.FRA.USA.trust < 45 && CW.chance(s, 0.01)) {
      u.flags.franceStrain = s.t; s.rel.FRA.USA.trust = CW.clamp(s.rel.FRA.USA.trust - 10, -100, 100); fr.flags.nato_partial = s.t; fr.bases = (fr.bases || []).filter(function (b) { return b !== 'USA'; }); // V0.8.3: metin 'askerî kanattan çekildi' diyor; ABD üsleri de kalkar (powers.js fra_gaulle ile aynı)
      CW.hist(s, 'Fransa NATO\'nun askerî kanadından çekildiğini açıkladı; ittifak üyeliği sürüyor.', 2, 'world');
      CW.news(s, 'Paris NATO askerî komutasından çekiliyor', { su: 'Batı ittifakında derin çatlak.', west: 'Fransa bağımsız savunma politikası istiyor; ittifak üyeliği sürecek.', nam: 'Avrupa\'da çok kutuplu arayış.' }, 2, 'world');
    }
    // Yanlış hesap: başarısız gizli operasyon ifşası (ABD de hata yapar)
    if (u.posture !== 'detente' && CW.chance(s, 0.004 + u.hawk * 0.004)) {
      var tg = Object.values(s.countries).filter(function (c) { return c.alive && c.region !== 'europe' && c.gov !== 'communist' && c.left > 0.3 && c.id !== 'USA'; });
      if (tg.length) {
        var x = CW.pick(s, tg);
        CW.remember(s, x.id, 'USA', 'intervention', -18, 'Başarısız ABD gizli operasyonu ifşa oldu');
        u.approval = Math.max(0.1, u.approval - 0.03); s.culture.usPrestige = (s.culture.usPrestige || 0) - 3;
        CW.hist(s, CW.ek(x.name, 'de') + ' başarısız bir ABD gizli operasyonu ifşa oldu.', 2, 'world');
        CW.news(s, CW.ek(x.name, 'de') + ' CIA operasyonu ifşa oldu', { su: 'Washington\'ın gizli savaşı bir kez daha açığa çıktı.', west: 'Kongre, başarısız operasyon için soruşturma açtı.', nam: x.name + ' egemenliğine saldırıyı kınadı.' }, 2, 'world');
      }
    }
    // SSCB ile uzlaşma arayışı: yorgunluk ve düşük onay
    if (u.posture === 'detente' && s.rel.USA.SU.trust > -10 && CW.chance(s, 0.01) && !s.decisions.some(function (d) { return d.prop && d.prop.from === 'USA'; })) {
      var draft = { parties: ['SU', 'USA'], clauses: [{ type: 'cultural', from: 'SU', to: 'USA' }, { type: 'trade', from: 'SU', to: 'USA', lvl: 1 }], months: 60, proposer: 'USA', from: 'USA', name: 'Sovyet–Amerikan ticaret ve değişim anlaşması' };
      if (s.us.cocom) draft.clauses.push({ type: 'embargo_lift', from: 'USA', to: 'SU' });
      draft = CW.Diplomacy.fitOffer(s, draft, 'trade'); // V0.10: geçersiz madde önerilmez
      if (draft) CW.Events.addDecision(s, { kind: 'proposal', title: 'Washington ticaret ve değişim öneriyor', text: 'ABD yönetimi, yumuşama politikasının parçası olarak sınırlı ticaret' + (draft.clauses.some(function (c) { return c.type === 'cultural'; }) ? ' ve kültürel değişim' : '') + ' teklif ediyor. Kongre\'deki şahinler tepkili; teklifin ömrü kısa olabilir.', prop: draft, deadline: s.t + 3, critical: false, cat: 'diplomacy', advice: CW.Diplomacy.suValue(s, draft) });
    }
  };
})();
