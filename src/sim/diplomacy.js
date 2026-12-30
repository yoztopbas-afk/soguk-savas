// Diplomasi: çok taraflı anlaşmalar, madde bazlı yapay zekâ değerlendirmesi, karşı teklifler, aşamalı uygulama,
// ihlaller, gelen talepler, hızlı eylemler, kuruluşlar ve egemenlik statüleri.
(function () {
  'use strict';
  var D = CW.DATA;
  var Dp = CW.Diplomacy = {};
  var RUB = function () { return CW.Economy.RUB_USD; };

  Dp.TYPES = {
    port: 'Süreli liman erişimi', support: 'Diplomatik destek', limit_cooperation: 'Askerî işbirliğinin sınırlandırılması',
    trade: 'Ticaret anlaşması', clearing: 'Ruble takas (ikili ödeme) anlaşması', credit: 'Kredi', aid: 'Ekonomik yardım', embargo_lift: 'Ambargonun kaldırılması', embargo: 'Ambargo',
    tech: 'Teknoloji transferi', mil_aid: 'Askerî yardım', security_guarantee: 'Güvenlik garantisi', nonaggression: 'Saldırmazlık', reduce_presence: 'Askerî desteğin azaltılması',
    cultural: 'Kültürel değişim', concession: 'Siyasi taviz', territory: 'Toprak devri', payment: 'Peşin ödeme (satın alma)', base: 'Üs hakkı', ceasefire: 'Ateşkes', neutrality: 'Tarafsızlık', org_join: 'Kuruluşa üyelik', armscontrol: 'Silah kontrolü', status: 'Statü değişikliği'
  };
  Dp.CONCESSIONS = { leftLegal: 'Komünist ve sol partilere yasakların gevşetilmesi', berlin: 'Berlin geçişlerinin kolaylaştırılması', recognize: 'Diplomatik tanıma', withdrawClaims: 'Toprak taleplerinden vazgeçilmesi', releasePOW: 'Esirlerin/ tutukluların serbest bırakılması', austriaNeutral: 'Avusturya\'nın tarafsızlık temelinde bağımsızlığı' };

  Dp.clauseText = function (s, c) {
    var n = function (id) { return CW.cname(s, id); };
    switch (c.type) {
      case 'port': return n(c.from) + ', ' + n(c.to) + ' için sınırlı liman erişimi sağlar (kalıcı üs değildir)';
      case 'support': return n(c.from) + ', ' + n(c.to) + ' tarafını ' + (c.topic === 'un' ? 'BM oylamalarında' : 'mevcut krizde') + ' destekler';
      case 'limit_cooperation': return n(c.from) + ', ' + n(c.target) + ' ile yeni askerî yardımı sınırlar';
      case 'trade': return n(c.from) + ' ↔ ' + n(c.to) + ': ticaret anlaşması (düzey ' + (c.lvl || 1) + ')';
      case 'clearing': return n(c.from) + ' ↔ ' + n(c.to) + ': rubleyle takas ve ikili ödeme sistemi';
      case 'credit': return n(c.from) + ' → ' + n(c.to) + ': ' + CW.fmt(c.amt) + ' milyon $ kredi, %' + CW.fmt(Dp.rate(c) * 100, 1) + ' faiz, ' + (c.term || 120) + ' ay vade';
      case 'aid': return n(c.from) + ' → ' + n(c.to) + ': yılda ' + CW.fmt(c.amt) + ' milyon $ karşılığı ekonomik yardım';
      case 'embargo_lift': return n(c.from) + ', ' + CW.ek(n(c.to), 'e') + ' yönelik teknoloji/ticaret ambargosunu kaldırır';
      case 'embargo': return n(c.from) + ', ' + CW.ek(n(c.to), 'e') + ' ambargo uygular';
      case 'tech': return n(c.from) + ' → ' + n(c.to) + ': teknoloji transferi (' + (D.fields[c.field] ? D.fields[c.field].name : c.field) + ')';
      case 'mil_aid': return n(c.from) + ' → ' + n(c.to) + ': askerî yardım ve silah teslimatı';
      case 'security_guarantee': return n(c.from) + ', ' + CW.ek(n(c.to), 'in') + ' güvenliğini garanti eder';
      case 'nonaggression': return n(c.from) + ' ↔ ' + n(c.to) + ': saldırmazlık paktı';
      case 'reduce_presence': var w = s.wars.filter(function (x) { return x.id === c.war; })[0]; return n(c.from) + (w ? ', ' + CW.ek(w.name, 'e') + ' verdiği desteği azaltır' : ', bölgedeki askerî varlığını azaltır');
      case 'cultural': return n(c.from) + ' ↔ ' + n(c.to) + ': kültürel, bilimsel ve öğrenci değişimi';
      case 'concession': return n(c.from) + ': ' + (Dp.CONCESSIONS[c.kind] || c.kind) + (c.to && c.kind === 'recognize' ? ' (' + n(c.to) + ')' : '');
      case 'territory': return CW.Land.owner(s, c.terr) === c.to && !c.executed ? n(c.from) + ', ' + CW.ek(CW.Land.name(s, c.terr), 'in') + ' ' + CW.ek(n(c.to), 'e') + ' ait olduğunu tanır' : n(c.from) + ' → ' + n(c.to) + ': toprak devri (' + CW.Land.name(s, c.terr) + ')';
      case 'payment': return n(c.from) + ' → ' + n(c.to) + ': bir defada ' + CW.fmt(c.amt) + ' milyon $';
      case 'base': return n(c.from) + ', ' + CW.ek(n(c.to), 'e') + ' askerî üs hakkı verir';
      case 'ceasefire': var w2 = s.wars.filter(function (x) { return x.id === c.war; })[0]; return 'Ateşkes: ' + (w2 ? w2.name : c.war);
      case 'neutrality': return n(c.from) + ' askerî bloklardan ayrılıp tarafsızlık ilan eder';
      case 'org_join': return n(c.from) + ' ' + CW.ek((s.orgs[c.org] ? s.orgs[c.org].name : c.org), 'e') + ' katılır';
      case 'org_maintain': return n(c.from) + ', anlaşma süresince ' + (s.orgs[c.org] ? s.orgs[c.org].name : c.org) + ' üyeliğini sürdürür';
      case 'armscontrol': return 'SSCB ↔ ABD: stratejik silahların sınırlandırılması';
      case 'status': return n(c.to) + ' ile ilişki statüsü: ' + CW.World.statusName(c.status);
    }
    return c.type;
  };
  Dp.involved = function (c) { return [c.from, c.to].filter(function (x) { return x && x !== 'SU'; }); };
  Dp.need = function (c) { return CW.clamp(1 - c.gdp / Math.max(0.2, c.pop) / 8, 0.2, 1); };

  Dp.atWarSides = function (s, wid, id) { var w = s.wars.filter(function (x) { return x.id === wid; })[0]; if (!w) return 0; if (w.a.indexOf(id) >= 0 || (w.supA || []).indexOf(id) >= 0) return 1; if (w.b.indexOf(id) >= 0 || (w.supB || []).indexOf(id) >= 0) return -1; return 0; };

  // V0.10: komünist parti yasaklı değilse gevşetilecek yasak yoktur
  Dp.leftFree = function (s, X) { if (X.gov === 'communist') return true; var cp = CW.Influence ? X.cp : null; return !!(cp && cp.legal); };
  // V0.10: ülke partiyi yeniden yasaklarsa taviz düşer; yürürlükteki anlaşmanın maddesi ihlal edilmiş sayılır ve taviz yeniden istenebilir
  Dp.leftRevoke = function (s, X) {
    X.flags.leftLegal = false;
    s.treaties.forEach(function (t) { t.clauses.forEach(function (c) { if (c.type === 'concession' && c.kind === 'leftLegal' && c.from === X.id && !c.broken) { c.broken = true; c.live = false; c.reason = 'Komünist parti yeniden yasaklandı'; } }); });
  };
  // V0.10: sol partilere izin vermenin iç riskini Moskova'ya bağlılık ne kadar hafifletir
  Dp.leftEase = function (s, X) { var L = CW.TUNE.dip.left, r = s.rel[X.id]; return (L.status[X.suStatus] || 0) + (r ? CW.clamp((r.SU.trust - L.from) / L.div, 0, L.max) : 0); };
  // V0.10: Batı paktındaki ülkenin tarafsızlık hesabı. Para tek başına yetmez: Moskova'ya güven şarttır, Washington'a bağlılık zorlaştırır.
  Dp.westPacts = function (s, id) { return Object.values(s.orgs).filter(function (o) { return o.active && o.members.indexOf(id) >= 0 && Dp.pactSide(s, o) < 0; }); };
  Dp.neutExit = function (s, xid) {
    var N = CW.TUNE.dip.neut, r = s.rel[xid]; if (!r || !Dp.westPacts(s, xid).length) return null;
    if (r.SU.trust < N.trust) return { short: 'Batı paktından ayrılmak için Moskova\'ya güven en az ' + N.trust + ' olmalı (şu an ' + CW.fmt(r.SU.trust) + ')' };
    var up = Math.min(N.easeMax, (r.SU.trust - N.trust) / N.easeDiv), dn = Math.max(0, r.USA.trust - N.usFrom) / N.usDiv;
    return { v: up - dn, why: 'Blok bağları (Moskova\'ya güven +' + CW.fmt(up) + ', Washington\'a bağlılık −' + CW.fmt(dn) + ')' };
  };
  // X ülkesi açısından madde değeri
  Dp.value = function (s, cl, xid, proposer, draft) {
    if (cl.type !== 'concession' && cl.type !== 'org_maintain' && Dp.rightCoverage && Dp.rightCoverage(s, cl) >= 0) return { v: 0, why: 'Mevcut hak; yeni taviz değildir' };
    var X = s.countries[xid]; if (!X) return { v: 0, why: '' };
    var nato = CW.isMember(s, 'NATO', xid), need = Dp.need(X), rel = s.rel[xid] ? s.rel[xid][proposer === 'USA' ? 'USA' : 'SU'] : { trust: 0, threat: 0 };
    var nonal = Math.abs(CW.orient(s, xid)) < 0.3 && ['IND', 'EGY', 'YUG', 'IDN', 'MMR', 'AFG', 'SWE', 'AUT', 'FIN', 'CHE'].indexOf(xid) >= 0;
    var ratio = function (amt) { return (amt || 0) / Math.max(1, X.gdp * 1000); };
    var v = 0, why = '';
    switch (cl.type) {
      case 'port': v = cl.from === xid ? -8 - Dp.sov(X) * 6 + rel.trust / 8 : 8; why = 'Sınırlı askerî erişim ve egemenlik'; break;
      case 'support': v = cl.from === xid ? -3 - Dp.sov(X) * 3 : 8; why = 'Diplomatik destek taahhüdü'; break;
      case 'limit_cooperation': v = cl.from === xid ? -8 - Dp.sov(X) * 8 : 8; why = 'Dış politika seçeneklerinin kısıtlanması'; break;
      case 'trade': v = (6 + 6 * need + (X.region === 'europe' ? 3 : 0) - (nato && s.us.cocom ? 5 : 0) - (X.eco < -0.8 ? 6 : 0)) * (0.7 + 0.3 * (cl.lvl || 1)); why = 'Ticaret kazancı'; break;
      case 'clearing': v = 4 + 10 * need - (CW.isMember(s, 'BW', xid) && CW.orient(s, xid) < -0.3 ? 12 : 0) - 6 * s.us.hegemony + (CW.isMember(s, 'BW', xid) ? 0 : 4); why = 'Dövizsiz ticaret imkânı vs. dolar sistemine bağlılık'; break;
      case 'credit':
        if (cl.to === xid) { v = Math.min(40, 10 + ratio(cl.amt) * 600) - (Dp.rate(cl) - 0.02) * 300; why = 'Ucuz kalkınma kredisi'; }
        else {
          v = -ratio(cl.amt) * 250 + (Dp.rate(cl) - 0.035) * 500 + rel.trust / 10 - (nato && s.us.posture === 'rollback' ? 6 : 0); why = 'Kredi riski ve faiz getirisi';
          // V0.8.1: alacaklının kapasitesi ve SSCB'nin toplam borç yükü (aynı ay içinde sınırsız kredi alınamaz)
          var owed = CW.sum(s.econ.debt.filter(function (d) { return d.kind === 'ext' && d.lenderId === xid; }), function (d) { return d.principal; }) + cl.amt, cap = Math.max(200, X.gdp * CW.TUNE.dip.lenderCapGdp);
          var exposure = Math.max(0, owed / cap - 0.5) * 40, ex = Math.max(500, (s.econ.trade && s.econ.trade.exp) || 0), totExt = CW.sum(s.econ.debt.filter(function (d) { return d.kind === 'ext'; }), function (d) { return d.principal; }) + Math.max(cl.amt, Dp._draftSU || 0), load = Math.max(0, totExt / ex - 1.5) * 15;
          if (exposure > 0) why += '; bu alacaklıya borç ' + CW.fmt(owed) + ' milyon $ (kapasitesi ~' + CW.fmt(cap) + ')';
          if (load > 0) why += '; SSCB\'nin dış borcu ihracatının ' + CW.fmt(totExt / ex, 1) + ' katı';
          v -= exposure + load;
        }
        break;
      case 'aid': v = cl.to === xid ? Math.min(40, 8 + ratio(cl.amt) * 800) : -ratio(cl.amt) * 800; why = cl.to === xid ? 'Yardım alımı' : 'Yardım maliyeti'; break;
      case 'embargo_lift': v = cl.from === xid ? 4 - (nato ? (s.us.posture === 'detente' ? 4 : 11) : 0) - 5 * s.us.hegemony : 15; why = cl.from === xid ? 'ABD baskısına karşı ticaret kazancı' : 'Ambargonun kalkması'; break;
      case 'embargo': v = cl.from === xid ? -5 - (s.rel[xid] && cl.to === 'SU' ? rel.trust / 5 : 0) : -20; why = 'Ambargo maliyeti'; break;
      case 'tech': v = cl.to === xid ? 12 + 3 * Math.max(0, s.sci.lvl[cl.field] - 1) : -10 - (nato ? 10 : 0); why = cl.to === xid ? 'Teknoloji kazanımı' : 'Teknoloji kaybı ve müttefik tepkisi'; break;
      case 'mil_aid': v = cl.to === xid ? 6 + rel.threat / 6 + (CW.World.atWar(s, xid) ? 15 : 0) - (nato && proposer !== 'USA' ? 30 : 0) - (nonal ? 3 : 0) : -8; why = 'Güvenlik ihtiyacı'; break;
      case 'security_guarantee': v = cl.to === xid ? (s.rel[xid][proposer === 'USA' ? 'SU' : 'USA'].threat + (CW.World.atWar(s, xid) ? 20 : 0)) / 4 + rel.trust / 10 - (nato && proposer !== 'USA' ? 40 : 0) - (nonal ? 8 : 0) : -15; why = 'Güvenlik garantisi'; break;
      case 'nonaggression': v = 5 + rel.threat / 4 - (nato ? 8 : 0); why = 'Tehdit azalması'; break;
      case 'reduce_presence': var side = Dp.atWarSides(s, cl.war, xid), w = s.wars.filter(function (x) { return x.id === cl.war; })[0];
        if (w) { var suSide = w.suSide || 0; v = side && suSide ? (side === suSide ? -20 : 25) : (w.stake && w.stake[xid] ? w.stake[xid] : 3); } else v = 4; why = 'Çatışmadaki çıkarlar'; break;
      case 'cultural': v = 3 - ((X.gov === 'military' || X.gov === 'authoritarian') && X.eco < -0.7 ? 5 : 0); why = 'Kültürel yakınlaşma'; break;
      case 'concession':
        if (cl.from === xid) {
          if (cl.kind === 'leftLegal') { v = -10 - (X.eco < -0.6 ? 15 : 5) - X.left * 20; why = 'İç siyasi risk'; var le = Dp.leftEase(s, X); if (le > 0) { v = Math.min(CW.TUNE.dip.left.floor, v + le); why += ' (Moskova\'ya bağlılık +' + CW.fmt(le) + ' hafifletir)'; } }
          else if (cl.kind === 'recognize') { v = -4 - (s.pairs[Dp.pk(xid, cl.to)] || 0) / 5; why = 'Tanıma maliyeti'; }
          else if (cl.kind === 'austriaNeutral') { v = 15; why = 'İşgalin sona ermesi'; }
          else { v = -6; why = 'Taviz'; }
        } else {
          if (cl.kind === 'berlin') v = xid === 'BRD' ? 18 : xid === 'DDR' ? -12 : ['USA', 'GBR', 'FRA'].indexOf(xid) >= 0 ? 5 : 0;
          else if (cl.kind === 'withdrawClaims') v = 20; else if (cl.kind === 'releasePOW') v = 8; else if (cl.kind === 'recognize') v = cl.to === xid ? 15 : 0; else if (cl.kind === 'austriaNeutral') v = xid === 'AUT' ? 25 : 4; else v = 5;
          why = 'Moskova\'nın tavizi';
          if (Dp.concDone(s, cl)) { v = -40; why = 'Bu taviz zaten verildi; tekrarının değeri yok'; }
        }
        break;
      case 'territory': return CW.Land.deal(s, cl, xid, draft);
      case 'payment': v = (cl.to === xid ? 1 : -1) * CW.Land.pay(s, cl.amt, xid); why = cl.to === xid ? 'Peşin ödeme' : 'Ödeme yükü'; break;
      case 'base': v = cl.from === xid ? (cl.to === 'SU' && CW.Needs ? CW.Needs.baseBonus(s, xid) : 0) - 15 - (nato ? 35 : 0) + s.rel[xid].USA.threat / 4 + rel.trust / 5 - (nonal ? 10 : 0) : 10; why = 'Egemenlik ve güvenlik'; break;
      case 'ceasefire': var w3 = s.wars.filter(function (x) { return x.id === cl.war; })[0];
        if (w3) { var sd = Dp.atWarSides(s, cl.war, xid), pos = CW.Military.position(w3); v = sd === 0 ? 5 : (sd > 0 ? (pos < 0.4 ? 22 : pos > 0.65 ? -18 : 6) : (pos > 0.6 ? 22 : pos < 0.35 ? -18 : 6)) + 10 * (w3.months > 24 ? 1 : 0); }
        why = 'Savaşın seyri'; break;
      case 'neutrality': v = -20 * Math.abs(CW.inBloc(s, xid)) + (nonal ? 6 : 0) + rel.threat / 5 - (nato ? 15 : 0); why = 'Blok bağları'; var nx = Dp.neutExit(s, xid); if (nx) { if (nx.short) return { v: -60, why: nx.short }; v += nx.v; why = nx.why; } break;
      case 'org_join': v = Dp.orgUtility(s, xid, s.orgs[cl.org]); why = 'Kuruluş üyeliğinin faydası'; break;
      case 'org_maintain': var delta=Dp.maintenanceDelta(s,cl,draft);v = (cl.from === xid ? -1 : 1) * CW.TUNE.protocol.maintenanceValue * delta.ratio; why = 'Yalnız yeni üyeliği sürdürme kapsamı (%' + CW.fmt(delta.ratio*100) + ')'; break;
      case 'armscontrol': v = 0; break;
      case 'status': v = Dp.statusValue(s, xid, cl.status, draft.clauses.filter(function (k) { return k !== cl && k.type !== 'status' && !k.phase && k.requires === undefined && !k.condition; })); why = 'Statü değişikliği'; var nw = CW.Needs && CW.Needs.draftWhy(s, xid, cl.status, draft.clauses.filter(function (k) { return k !== cl; }), draft.months); if (nw && v > -900) { v = -1000; why = nw; } break; // V0.11.1: stratejik ortaklıkta aynı taslağın hemen başlayan maddeleri derinliğe sayılır
    }
    // V0.2: Batı bloğundaki bir ülke Moskova'dan kredi/yardım/teknoloji alırsa Washington'ın tepkisini hesaba katar
    if (CW.inBloc(s, xid) < 0 && cl.from === 'SU' && cl.to === xid && ['credit', 'aid', 'tech', 'mil_aid', 'nonaggression', 'clearing'].indexOf(cl.type) >= 0) {
      var pen = 6 + ({ rollback: 7, containment: 4, detente: 0 }[s.us.posture] || 3) + Math.max(0, -rel.trust) / 7 + (cl.type === 'mil_aid' ? 15 : 0);
      v -= pen; why += ' · ABD ve ittifak tepkisi (−' + Math.round(pen) + ')';
    }
    // V0.2: ülkeye özgü çıkar ağırlıkları (ör. Hindistan kalkınma ve bağımsızlık, Doğu Almanya güvenlik ister)
    if (cl.type !== 'org_join' && cl.type !== 'armscontrol') { var v0 = v; v = CW.World.weigh(s, xid, cl, v); if (v0 > -900 && Math.abs(v - v0) > 1.5) why += v > v0 ? ' (öncelikli çıkar)' : ' (öncelik değil)'; }
    return { v: v, why: why };
  };
  Dp.globalMod = function (s, xid, proposer) {
    var sp = proposer === 'USA' ? 'USA' : 'SU';
    var X = s.countries[xid], rel = s.rel[xid][sp], fm = sp === 'SU' ? s.chars[s.inst.foreign.head] : null, parts = [];
    parts.push(['Güven', rel.trust / 6]);
    var viol = CW.sum(s.memory.filter(function (m) { return m.a === xid && m.b === sp && m.type === 'violation'; }), function (m) { return m.mag * CW.Memory.weight(s, m); }) / 2;
    if (viol) parts.push(['Geçmişte bozulan sözler', viol]);
    if (fm) parts.push(['Dışişleri aygıtı', 2 + (s.inst.foreign.autonomy - 1) * 1.5]); // V0.9 karar A: kurumsal, bakan yeteneğinden bağımsız
    if (sp === 'SU' && X.suStatus === 'satellite') parts.push(['Moskova\'ya bağımlılık', 14]);
    if (sp === 'SU' && X.eco < -0.75) parts.push(['Antikomünist yönetim', -6]);
    var fear = s.memory.filter(function (m) { return m.a === xid && m.b === 'SU' && m.type === 'threat' && s.t - m.t < 6; }).length;
    if (fear && X.mil < 10 && CW.neighbors(s, xid).indexOf('SU') >= 0) parts.push(['Baskı altında boyun eğme', 6]);
    return { v: CW.sum(parts, function (p) { return p[1]; }), parts: parts };
  };
  Dp.pk = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };

  Dp.rivalBid = function (s, xid, draft) {
    if (draft.proposer && draft.proposer !== 'SU') return null;
    var X = s.countries[xid]; if (!X || ['none', 'econ', 'strategic'].indexOf(X.suStatus || 'none') < 0) return null;
    var su = CW.sum(draft.clauses.filter(function (c) { return c.from === 'SU' && c.to === xid; }), function (c) { return c.type === 'aid' ? (+c.amt || 0) : c.type === 'credit' ? (+c.amt || 0) * 0.4 : 0; });
    if (su <= 0) return null;
    var g = s.geo || {}, us = CW.sum((g.offers || []).filter(function (o) { return o.status === 'pending' && o.country === xid; }), function (o) { return CW.sum(o.draft.clauses.filter(function (c) { return c.type === 'aid' && c.from === 'USA'; }), function (c) { return +c.amt || 0; }); });
    if (us <= su) return null;
    return { us: us, su: su, pen: CW.clamp(10 * (us - su) / us, 0, 10) };
  };
  Dp.HARD_NO = -25; // bu değerin altındaki tek madde, paketin geri kalanı ne olursa olsun reddedilir
  Dp.evaluate = function (s, draft) {
    Dp._draftSU = CW.sum((draft.clauses || []).filter(function (c) { return c.type === 'credit' && c.to === 'SU'; }), function (c) { return +c.amt || 0; }); // V0.8.2: anlaşmadaki toplam kredi yükü
    var res = {}, parties = draft.parties.filter(function (p) { return p !== 'SU'; });
    parties.forEach(function (xid) {
      if (xid === 'USA') { res[xid] = Dp.evalUSA(s, draft); return; }
      if (!s.countries[xid] || !s.countries[xid].alive) { res[xid] = { accept: false, total: -99, items: [], rejected: [], reasons: ['Ülke mevcut değil'] }; return; }
      var items = [], total = 0;
      draft.clauses.forEach(function (cl, i) {
        if (Dp.involved(cl).indexOf(xid) < 0 && !(cl.type === 'reduce_presence' || cl.type === 'ceasefire')) return;
        if ((cl.type === 'reduce_presence' || cl.type === 'ceasefire') && Dp.involved(cl).indexOf(xid) < 0 && !Dp.atWarSides(s, cl.war, xid) && !(draft.parties.indexOf(xid) >= 0)) return;
        var r = Dp.value(s, cl, xid, draft.proposer, draft); items.push({ i: i, v: r.v, why: r.why, paz: r.paz }); total += r.v;
        // V0.10: hedefle çatışan madde güven ne olursa olsun ağır eksi alır (CW.Goals)
        var gf = CW.Goals && cl.type !== 'org_maintain' && r.why !== 'Mevcut hak; yeni taviz değildir' ? CW.Goals.fit(s, xid, cl) : null; if (gf) { items.push({ i: i, v: gf.v, why: gf.why, goal: gf.k }); total += gf.v; }
      });
      var gm = Dp.globalMod(s, xid, draft.proposer); total += gm.v;
      // V0.9.7: süper güçler arasında pazarlık — bekleyen bir ABD teklifi varsa ülke Moskova'nın teklifini onunla karşılaştırır
      var bid = Dp.rivalBid(s, xid, draft); if (bid) { items.push({ i: -1, v: -bid.pen, why: 'Washington\'ın rakip teklifi (' + CW.fmt(bid.us) + ' milyon $ yardım; bizimki ' + CW.fmt(bid.su) + ')' }); total -= bid.pen; }
      if (CW.Statesmanship) total += CW.Statesmanship.score(s, draft, xid);
      if (draft.clauses.some(function (c) { return c.type === 'credit' && c.from === xid && c.to === 'SU'; })) { var rt = s.econ.rating === undefined ? 70 : s.econ.rating; if (rt < 70) { items.push({ i: -1, v: -(70 - rt) / 2.5, why: 'SSCB\'nin kredi notu ' + CW.fmt(rt) + '/100 (ödeme geçmişi)' }); total -= (70 - rt) / 2.5; } }
      var rc = Dp.recent(s, xid, 24); if (rc >= 2) { items.push({ i: -1, v: -4 * (rc - 1), why: 'Kısa sürede çok sayıda anlaşma (' + rc + '): yeni imzanın değeri düşük' }); total -= 4 * (rc - 1); }
      var per = {}; items.forEach(function (it) { if (it.i >= 0) per[it.i] = (per[it.i] || 0) + it.v; });
      var rejected = Object.keys(per).filter(function (k) { return per[k] < Dp.HARD_NO && !items.some(function (it) { return it.i === +k && it.paz; }); }).map(Number);
      var accept = total >= 0 && !rejected.length && items.length > 0;
      var counter = null;
      if (!accept && total > -35 && !rejected.length) {
        // Karşı teklif ülkenin en önemli çıkarına göre şekillenir
        var X = s.countries[xid], gap = -total + 3, I = CW.World.interests(s, xid);
        if (bid) { counter = { type: 'aid', from: 'SU', to: xid, amt: Math.ceil((bid.us * 1.1 - bid.su) / 50) * 50, phase: 0, note: 'ABD teklifini aşmak için' }; }
        var top = Object.keys(I).filter(function (k) { return ['dev', 'trade', 'tech', 'security'].indexOf(k) >= 0; }).sort(function (a, b) { return I[b] - I[a]; })[0];
        var has = function (t) { return draft.clauses.some(function (c) { return c.type === t && c.to === xid; }); };
        if (counter) { /* rakip teklif karşı teklifi belirler */ }
        else if (top === 'tech' && !has('tech')) counter = { type: 'tech', from: 'SU', to: xid, field: 'industry', phase: 0 };
        else if (top === 'security' && !has('nonaggression') && !CW.isMember(s, 'NATO', xid)) counter = { type: 'nonaggression', from: 'SU', to: xid, phase: 0 };
        else if ((top === 'trade' || (X.gdp > 60 && X.eco < 0)) && !has('trade')) counter = { type: 'trade', from: 'SU', to: xid, lvl: 2, phase: 0, note: 'ek ticaret' };
        else { var amt = Math.ceil(Math.max(50, (gap - 10) / 600 * X.gdp * 1000) / 50) * 50; counter = { type: 'credit', from: 'SU', to: xid, amt: Math.min(amt, 2000), rate: 0.02, term: 144, phase: 0 }; }
      }
      res[xid] = { accept: accept, total: total, items: items, rejected: rejected, mods: gm.parts, counter: counter };
    });
    return res;
  };
  Dp.evalUSA = function (s, draft) {
    var u = s.us, total = (u.posture === 'detente' ? 12 : u.posture === 'rollback' ? -15 : 0) + s.rel.USA.SU.trust / 5 - u.hawk * 10 + (s.tension - 50) / 5 + (u.approval < 0.45 ? 4 : 0), items = [];
    if (CW.Statesmanship) total += CW.Statesmanship.score(s, draft, 'USA');
    draft.clauses.forEach(function (cl, i) {
      var v = 0;
      if (cl.type === 'armscontrol') v = 6 + u.weariness * 10 + (u.deficit > 0.03 ? 6 : 0);
      else if (cl.type === 'embargo_lift' && cl.from === 'USA') v = -8 - u.hawk * 10;
      else if (cl.type === 'cultural') v = 3;
      else if (cl.type === 'trade') v = 2 - u.hawk * 6;
      else if (cl.type === 'reduce_presence') v = cl.from === 'SU' ? 14 : -18;
      else if (cl.type === 'ceasefire') v = 8;
      else if (cl.type === 'concession') v = cl.from === 'SU' ? 10 : -14;
      else if (cl.type === 'nonaggression') v = 2;
      else if (Dp.involved(cl).indexOf('USA') < 0) return;
      else if (cl.type === 'territory') { var ld = CW.Land.deal(s, cl, 'USA', draft); items.push({ i: i, v: ld.v, why: ld.why }); total += ld.v; return; }
      else if (cl.type === 'payment') v = (cl.to === 'USA' ? 1 : -1) * CW.Land.pay(s, cl.amt, 'USA');
      else v = -12;
      items.push({ i: i, v: v, why: 'ABD çıkarları' }); total += v;
    });
    var rejected = items.filter(function (it) { return it.v < -15; }).map(function (it) { return it.i; });
    return { accept: total >= 0 && !rejected.length && items.length > 0, total: total, items: items, rejected: rejected, mods: [['ABD stratejik duruşu', 0]], counter: null };
  };
  // SSCB açısından tahmini değer (bakanlık görüşü ve otomasyon için)
  Dp.suValue = function (s, draft) {
    var v = 0;
    draft.clauses.forEach(function (cl) {
      var other = cl.from === 'SU' ? cl.to : cl.from, give = cl.from === 'SU';
      switch (cl.type) {
        case 'trade': case 'clearing': v += 6; break;
        case 'credit': v += give ? -cl.amt / 100 + 3 : cl.amt / 80 - 2; break;
        case 'aid': v += give ? -cl.amt / 25 + 4 : 10; break;
        case 'tech': v += give ? -5 : 8; break;
        case 'mil_aid': v += give ? -3 + (CW.orient(s, other) > 0 ? 3 : 0) : 5; break;
        case 'security_guarantee': v += give ? -4 : 4; break;
        case 'cultural': case 'nonaggression': v += 3; break;
        case 'concession': v += give ? (cl.kind === 'berlin' ? -6 : -4) : 6; break;
        case 'embargo_lift': v += cl.to === 'SU' ? 10 : -3; break;
        case 'base': v += give ? -10 : 12; break;
        case 'org_join': v += 8; break;
        case 'territory': v += give ? -40 : CW.Land.owner(s, cl.terr) === 'SU' ? 8 : 30; break;
        case 'payment': v += (give ? -1 : 1) * cl.amt / 100; break;
        case 'armscontrol': v += 8; break;
        default: v += 0;
      }
    });
    return v;
  };

  Dp.validate = function (s, draft, foreign) {
    if (!draft || !Array.isArray(draft.parties) || draft.parties.length < 2 || (!foreign && draft.parties.indexOf('SU') < 0)) return 'Anlaşmanın en az bir yabancı tarafı olmalı';
    if (!Array.isArray(draft.clauses) || !draft.clauses.length) return 'Anlaşmada en az bir madde olmalı';
    // V0.8.2: motor düzeyinde doğrulama — süre, taraflar, sayısal alanlar ve mükerrer maddeler
    if (draft.clauses.length > 12) return 'Bir anlaşmada en fazla 12 madde olabilir';
    if (draft.months !== undefined && !(isFinite(+draft.months) && +draft.months >= 0 && +draft.months <= 600)) return 'Anlaşma süresi 0–600 ay olmalı';
    var uniq = {}; for (var p = 0; p < draft.parties.length; p++) { if (uniq[draft.parties[p]]) return 'Bir taraf anlaşmada iki kez yer alamaz'; if (draft.parties[p] !== 'SU' && !(s.countries[draft.parties[p]] && s.countries[draft.parties[p]].alive)) return 'Geçersiz taraf: ' + draft.parties[p]; uniq[draft.parties[p]] = 1; }
    if (CW.Statesmanship) { var political = CW.Statesmanship.validate(s, draft); if (political) return political; }
    var seen = {}, num = function (v, lo, hi) { return typeof v === 'number' && isFinite(v) && v >= lo && v <= hi; };
    for (var i = 0; i < draft.clauses.length; i++) {
      var c = draft.clauses[i];
      if (!c || !Dp.TYPES[c.type]) return 'Geçersiz madde';
      if (['trade', 'clearing', 'credit', 'aid', 'tech', 'mil_aid', 'security_guarantee', 'base', 'cultural', 'nonaggression', 'status', 'territory', 'payment'].indexOf(c.type) >= 0 && (!c.from || !c.to)) return 'Madde için gönderen ve alıcı gerekli';
      if (c.phase !== undefined && !(num(c.phase, 0, 600) && Math.round(c.phase) === c.phase)) return 'Madde başlangıç ayı 0–600 arasında tam sayı olmalı';
      if (+draft.months > 0 && (c.phase || 0) >= +draft.months) return 'Madde başlangıcı (' + (c.phase || 0) + '. ay), anlaşmanın bitişinden (' + draft.months + '. ay) önce olmalı; son ayda yeni yükümlülük başlayamaz.';
      if (c.type === 'mil_aid' && c.amt !== undefined && !num(c.amt, 1, 5000)) return 'Askerî yardım tutarı 1–5000 arasında olmalı';
      if (c.from && c.to && c.from === c.to) return 'Madde bir tarafı kendisiyle eşleştiriyor';
      var key = c.type === 'credit' || c.type === 'aid' || c.type === 'trade' || c.type === 'clearing' || c.type === 'cultural' || c.type === 'nonaggression' ? c.type + '|' + [c.from, c.to].sort().join('|') : c.type === 'armscontrol' ? 'armscontrol' : [c.type, c.from || '', c.to || '', c.field || '', c.kind || '', c.terr || '', c.war || '', c.org || '', c.status || ''].join('|');
      if (seen[key]) return 'Aynı madde bir anlaşmada iki kez yer alamaz (' + Dp.TYPES[c.type] + ')';
      seen[key] = 1;
      if (c.type === 'credit') { if (!num(c.amt, 1, 5000)) return 'Kredi tutarı 1–5000 milyon $ olmalı'; if (c.rate !== undefined && !num(c.rate, 0, 0.25)) return 'Kredi faizi %0–25 olmalı'; if (c.term !== undefined && !(num(c.term, 12, 360) && Math.round(c.term) === c.term)) return 'Kredi vadesi 12–360 ay (tam sayı) olmalı'; }
      if (c.type === 'aid' && !num(c.amt, 1, 5000)) return 'Yardım tutarı 1–5000 milyon $ olmalı';
      if (c.type === 'trade' && c.lvl !== undefined && !num(c.lvl, 1, 3)) return 'Ticaret düzeyi 1–3 olmalı';
      if (c.type === 'tech') { if (!CW.DATA.fields[c.field]) return 'Geçersiz teknoloji alanı'; if (c.to === 'SU' && s.flags['tech_' + c.from + '_' + c.field] !== undefined && s.t - s.flags['tech_' + c.from + '_' + c.field] < CW.TUNE.dip.techCooldown) return CW.cname(s, c.from) + ' bu alanda son 5 yıl içinde teknoloji verdi'; }
      if (c.type === 'armscontrol') { if (draft.parties.indexOf('USA') < 0) return 'Silah sınırlama yalnızca SSCB ile ABD arasında yapılır'; if (s.flags.armsTreatyT !== undefined && s.t - s.flags.armsTreatyT < CW.TUNE.dip.armsGap) return 'Son silah sınırlama anlaşmasından bu yana ' + CW.TUNE.dip.armsGap + ' ay geçmedi (' + (CW.TUNE.dip.armsGap - (s.t - s.flags.armsTreatyT)) + ' ay kaldı)'; if ((s.flags.armsControl || 0) >= 3) return 'Silah sınırlamanın bütün aşamaları tamamlandı'; }
      if ((c.from && draft.parties.indexOf(c.from) < 0) || (c.to && draft.parties.indexOf(c.to) < 0 && c.type !== 'embargo')) return 'Madde tarafları anlaşma tarafı değil: ' + Dp.clauseText(s, c);
      if ((c.type === 'base' || c.type === 'security_guarantee') && Dp.neutral(s.countries[c.from])) return 'Tarafsızlık bu askerî yükümlülüğe izin vermiyor';
      if (c.type === 'credit' && c.from === 'SU' && s.econ.reserves < 0) return 'Rezervler negatif';
      if (c.type === 'payment') { if (!num(c.amt, 1, 5000)) return 'Peşin ödeme 1–5000 milyon $ olmalı'; if (c.from === 'SU' && s.econ.reserves < c.amt) return 'Döviz yetmiyor: ' + CW.fmt(c.amt) + ' milyon $ gerekli, rezerv ' + CW.fmt(s.econ.reserves) + ' milyon $'; }
      if (c.type === 'territory') { var ow = CW.Land.owner(s, c.terr), le = CW.Land.at(s, c.terr); if (ow !== c.from && !(ow === c.to && le && le.asil === c.from && !le.riza)) return 'Devredilen bölge tarafın elinde değil'; var fx = CW.Land.fixed(s, c.terr, c.from); if (fx) return fx; }
    }
    return Dp.integrityValidation ? Dp.integrityValidation(s, draft) : null;
  };
  Dp.propose = function (s, draft) {
    var err = Dp.validate(s, draft); if (err) return CW.fail(err);
    var ev = Dp.evaluate(s, draft);
    var all = Object.keys(ev).every(function (k) { return ev[k].accept; });
    if (!all) return { ok: false, msg: 'Bazı taraflar anlaşmayı bu hâliyle kabul etmiyor.', eval: ev };
    return Dp.sign(s, draft, ev, 1);
  };
  // V0.4: bir kez verilebilen tavizler
  Dp.concKey = function (cl) { return 'conc_' + cl.kind + (cl.kind === 'berlin' || cl.kind === 'austriaNeutral' ? '' : '_' + (cl.to || '') + '_' + (cl.from || '')); };
  Dp.concDone = function (s, cl) { if (cl.kind === 'berlin' && s.flags.berlinOpen) return true; if (cl.kind === 'austriaNeutral' && s.flags.austriaFree !== undefined) return true; if (cl.kind === 'leftLegal' && cl.from && s.countries[cl.from]) return !!s.countries[cl.from].flags.leftLegal; /* V0.10: parti yeniden yasaklanırsa taviz yeniden istenebilir */ return s.flags[Dp.concKey(cl)] !== undefined; };
  Dp.recent = function (s, xid, months) { return s.treaties.filter(function (t) { return t.parties.indexOf(xid) >= 0 && t.parties.indexOf('SU') >= 0 && s.t - t.start < months; }).length; };
  Dp.freshClause = function(c){var x=CW.deep(c);['live','executed','delivered','disb','broken','breachT','suspended','state','reason','responses','waivedUntil','appliedT','appliedMonths','failedT','timingRepair','newCoverageRatio','maintenanceIncident','breachShared','missedT','arrears','noticeT','suppliedT','geoCap','until','waitT','replaced'].forEach(function(k){delete x[k];});return x;};
  // own: oyuncu bedelini görerek imzaladı; süren yardımı küçültüyorsa kesinti uygulanır (Dp.supersede)
  Dp.sign = function (s, draft, ev, own) {
    var validation = Dp.validate(s, draft, true); if (validation) return CW.fail(validation);
    var invalid = draft.clauses.map(function (c) { return c.type === 'status' ? Dp.statusVeto(s, c.to, c.status) : c.type === 'org_join' ? Dp.orgRule(s, c.org, c.from) || Dp.joinVeto(s, c.org, c.from) : null; }).filter(Boolean)[0];
    if (invalid) return CW.fail(invalid);
    var keep = CW.Needs && draft.parties.indexOf('SU') >= 0 ? CW.Needs.signed(s, draft) : null;
    var extension = draft.clauses.every(function(c){return Dp.rightCoverage&&Dp.rightCoverage(s,c,draft)>=0;});
    var t = { id: CW.uid(s, 't'), name: draft.name || Dp.autoName(s, draft), parties: draft.parties.slice(), clauses: draft.clauses.map(Dp.freshClause), start: s.t, months: +draft.months || 0, status: 'active', proposer: draft.proposer || 'SU', geo: !!draft.geo, secret: !!draft.secret }; if (own) t.own = 1;
    if (CW.Statesmanship && CW.Statesmanship.fund) CW.Statesmanship.fund(s, t);
    t.clauses.forEach(function (c) { c.live = false; c.phase = +c.phase || 0; if(c.type==='org_maintain')c.newCoverageRatio=Dp.maintenanceDelta(s,c,draft).ratio; });
    s.treaties.push(t); if (keep) keep(t);
    var dup = s.treaties.some(function (x) { return x !== t && x.name === t.name && s.t - x.start < 60; });
    var su = Dp.hasSU(t);
    if (extension) t.extension = true;
    if (su && !extension) t.parties.forEach(function (p) { if (p !== 'SU' && s.countries[p]) CW.remember(s, p, 'SU', 'treaty', (6 + Math.min(10, Math.max(0, (ev && ev[p] ? ev[p].total : 5)) / 3)) / (1 + Dp.recent(s, p, 36)), 'Anlaşma: ' + t.name); });
    else if (!su && !extension) t.parties.forEach(function (p) { t.parties.forEach(function (q) { if (p !== q && s.countries[p] && s.countries[q]) CW.remember(s, p, q, 'treaty', 5, 'Anlaşma: ' + t.name); }); });
    Dp.tickTreaty(s, t);
    if (!dup && !t.secret) CW.hist(s, 'Anlaşma imzalandı: ' + t.name + '.', su ? 2 : 1, 'diplomacy');
    if (su && !t.secret) CW.news(s, t.name + ' imzalandı', { su: 'Barışçıl bir arada yaşama politikası yeni bir başarı kazandı: ' + t.name + '.', west: 'Moskova ile ' + t.parties.filter(function (p) { return p !== 'SU'; }).map(function (p) { return CW.cname(s, p); }).join(', ') + ' arasında anlaşma; Batılı başkentler temkinli.', nam: 'Yeni anlaşma bloklar arası dengeyi etkileyebilir.' }, 2, 'diplomacy');
    else if (!t.secret) CW.news(s, t.name + ' imzalandı', null, 1, 'diplomacy');
    if (!extension && !t.secret && CW.Ties && CW.Ties.onEvent) CW.Ties.onEvent(s, 'treaty', t.parties);
    // V0.9 "düşmanımın dostu": güvenlik, silah, üs ve statü maddeleri karşı tarafın rakiplerince hatırlanır
    if (!extension && !t.secret && CW.Ties) t.clauses.forEach(function (c) {
      var heavy = { security_guarantee: 8, alliance: 8, base: 6, status: 6, mil_aid: 6, tech: c.field === 'defense' ? 5 : 0, aid: 2, credit: 1 }[c.type] || 0;
      if (heavy && c.from && c.to && c.from !== c.to) CW.Ties.backing(s, c.from, c.to, heavy, CW.cname(s, c.from) + ' rakibimiz ' + CW.cname(s, c.to) + ' ile ' + (Dp.TYPES[c.type] || 'anlaşma').toLocaleLowerCase('tr') + ' yaptı');
    });
    if (su && !extension && CW.Conseq) CW.Conseq.westTreaty(s, t); // V0.10
    if (su) CW.Economy.computeBudget(s);
    return CW.ok('Anlaşma imzalandı: ' + t.name, { treaty: t.id });
  };
  Dp.autoName = function (s, d) {
    var main = Dp.TYPES[d.clauses[0].type], tail = ' ' + (d.clauses.length > 1 ? 'Kapsamlı Anlaşması' : main);
    if (d.parties.indexOf('SU') < 0) return d.parties.map(function (p) { return CW.cname(s, p); }).join('–') + tail; // V0.9: üçüncü taraf anlaşması
    var o = d.parties.filter(function (p) { return p !== 'SU'; }).map(function (p) { return CW.cname(s, p); });
    return 'Sovyet–' + o.join('–') + tail;
  };

  // V0.9: kredi faizi. %0 geçerli bir faizdir (eskiden `|| 0.04` sıfırı %4'e çeviriyordu); maddede faiz yoksa
  // oyuncuya gösterilen ve değerlendirmede kullanılan varsayılan uygulanır (tek kaynak).
  Dp.DEF_RATE = 0.025;
  Dp.rate = function (c) { return c && typeof c.rate === 'number' && isFinite(c.rate) ? c.rate : Dp.DEF_RATE; };
  Dp.hasSU = function (t) { return t.parties.indexOf('SU') >= 0; };
  // Madde başlangıcı (tek seferlik etkiler). V0.9: etkiler veren/alan/yararlanan taraflara göre uygulanır;
  // "SSCB her anlaşmanın tarafıdır" varsayımı yoktur.
  Dp.startClause = function (s, t, c) {
    var veto = Dp.runtimeVeto && Dp.runtimeVeto(s,t,c); if (veto) { Dp.failClause(s,t,c,veto); return; }
    if (!c.executed && Dp.supersede(s, t, c)) return;
    c.live = true;
    if (c.executed && ['credit', 'tech', 'concession', 'territory', 'payment', 'ceasefire', 'neutrality', 'org_join', 'reduce_presence', 'armscontrol', 'cultural', 'status'].indexOf(c.type) >= 0) return;
    c.executed = true;
    if (CW.Statesmanship) CW.Statesmanship.startClause(s, t, c);
    var X = s.countries[c.to], F = s.countries[c.from];
    switch (c.type) {
      case 'credit':
        if (c.from === 'SU') { X.loansFromSU = (X.loansFromSU || 0) + 1; c.disb = 12; X.debt += c.amt; }
        else if (c.to !== 'SU') { if (X) X.debt = (X.debt || 0) + c.amt; } // V0.8.2: iki yabancı ülke arasındaki kredi SSCB'yi ilgilendirmez
        else { s.econ.reserves += c.amt; c.delivered = (c.delivered || 0) + c.amt; s.econ.debt.push({ id: CW.uid(s, 'd'), kind: 'ext', lender: CW.cname(s, c.from), lenderId: c.from, principal: c.amt, rate: Dp.rate(c), term: c.term || 120, left: c.term || 120 }); }
        break;
      case 'embargo_lift': if (c.to === 'SU') { F.flags.cocomExempt = true; if (c.from === 'USA') s.us.cocom = false; if (CW.isMember(s, 'NATO', c.from)) CW.remember(s, 'USA', c.from, 'violation', -3, CW.cname(s, c.from) + ' Sovyet ambargosunu deldi'); } else F.flags['embargo_' + c.to] = false; break;
      case 'embargo': F.flags['embargo_' + c.to] = true; break;
      case 'tech':
        if (c.from === 'SU') { X.techGift = (X.techGift || 0) + 1; X.mil += c.field === 'defense' ? 3 : 0; if (c.to === 'CHN' && c.field === 'defense') s.flags.chinaNuke = s.t; if (c.to === 'CHN' && s.t > 0 && CW.Conseq) CW.Conseq.add(s, 'chnRise', 'CHN'); }
        else if (c.to === 'SU') { s.sci.lvl[c.field] += 0.1; s.flags['tech_' + c.from + '_' + c.field] = s.t; }
        else if (X) { X.techRecv = (X.techRecv || 0) + 1; X.mil += c.field === 'defense' ? 1 : 0; } // iki yabancı ülke arasında: alıcı kazanır
        break;
      case 'security_guarantee': if (c.from === 'SU') X.suGuarantee = true; else if (X) { X.guar = X.guar || []; if (X.guar.indexOf(c.from) < 0) X.guar.push(c.from); } break;
      case 'concession':
        s.flags[Dp.concKey(c)] = s.t;
        if (c.kind === 'leftLegal') F.flags.leftLegal = true;
        if (c.kind === 'berlin' && (c.from === 'SU' || c.from === 'DDR')) { s.flags.berlinOpen = true; s.countries.DDR.stab = Math.max(0, s.countries.DDR.stab - 0.05); }
        if (c.kind === 'withdrawClaims' && c.to && s.countries[c.to]) { if (c.from === 'SU') s.flags['claims_' + c.to] = false; CW.remember(s, c.to, c.from, 'renounce', 18, (c.from === 'SU' ? 'Moskova' : CW.cname(s, c.from)) + ' toprak taleplerinden resmen vazgeçti'); }
        if (c.kind === 'austriaNeutral' && s.countries.AUT) { s.flags.austriaFree = s.t; var A = s.countries.AUT; A.name = 'Avusturya'; A.stab += 0.15; }
        if (c.kind === 'recognize' && c.to) CW.remember(s, c.to, c.from, 'treaty', 10, CW.cname(s, c.from) + ' bizi tanıdı');
        break;
      case 'territory': CW.Land.cede(s, c, t); break;
      case 'payment': if (c.from === 'SU') s.econ.reserves -= c.amt; else if (F && c.from !== 'USA') F.debt = (F.debt || 0) + c.amt; if (c.to === 'SU') s.econ.reserves += c.amt; else if (X && c.to !== 'USA') X.debt = Math.max(0, (X.debt || 0) - c.amt); break;
      case 'base': if (F && Dp.neutral(F)) { c.broken = true; c.live = false; CW.note(s, 'diplomacy', 'Üs hakkı yürürlüğe girmedi', F.name + ' tarafsızlık yükümlülüğü taşıyor: ' + t.name, 'treaties'); break; } if (X && F && F.bases.indexOf(c.to) < 0) F.bases.push(c.to); if (c.to === 'SU' && F.region === 'americas') CW.Military.crisisCheck(s, 'base_' + c.from); break;
      case 'ceasefire': var w = s.wars.filter(function (x) { return x.id === c.war; })[0]; if (w && w.active) CW.Military.endWar(s, w, 'ceasefire'); break;
      case 'neutrality': Dp.startNeutral(s, t, F); break;
      case 'org_join': if (!CW.isMember(s, c.org, c.from) && !Dp.joinOrg(s, c.org, c.from, false, t.id)) { c.executed = false; Dp.failClause(s,t,c,Dp.membership(s, c.org, c.from, t.id).reason); } break;
      case 'reduce_presence': var w2 = s.wars.filter(function (x) { return x.id === c.war; })[0];
        if (w2 && c.from === 'SU') { w2.suCap = Math.min(w2.suLevel, Math.max(1, w2.suLevel - 2)); w2.suLevel = w2.suCap; }
        else if (w2 && c.from === 'USA') { w2.usLevel = Math.max(0, (w2.usLevel || 0) - 2); }
        break;
      case 'armscontrol': if (!(Dp.hasSU(t) && t.parties.indexOf('USA') >= 0)) break; if (s.flags.armsAppliedT !== undefined && s.t - s.flags.armsAppliedT < CW.TUNE.dip.armsGap) { CW.note(s, 'diplomacy', 'Silah sınırlama maddesi ertelendi', 'Önceki aşamadan bu yana ' + CW.TUNE.dip.armsGap + ' ay geçmediği için yeni aşama yürürlüğe girmedi.', 'diplomacy'); break; } /* V0.9.6.1: süre yürürlükte de denetlenir */ s.tension = Math.max(0, s.tension - 10); s.flags.armsControl = Math.min(3, (s.flags.armsControl || 0) + 1); s.flags.armsTreatyT = s.t; s.flags.armsAppliedT = s.t; s.flags.hot_arms = s.t + 48; s.us.defense = Math.max(0.04, s.us.defense - 0.006); break; // V0.8.2: aşama sayısı (0–3), taban %4
      case 'cultural': if (Dp.hasSU(t)) { var oth = c.to === 'SU' ? F : X; if (oth) oth.cul = (oth.cul || 0) + 1; } break;
      case 'status': if (Dp.hasSU(t)) { if (Dp.statusVeto(s, c.to, c.status)) { c.broken = true; c.live = false; } else Dp.applyStatus(s, c.to, c.status, 'treaty'); } break;
    }
    if(Dp.publicOutcome)Dp.publicOutcome(s,t,c);
  };
  // Süreli haklar yalnız yürürlükteki ve başlamış bir maddeyle varlığını sürdürür.
  // Bir hak için ikinci aktif anlaşma varsa ilk anlaşmanın sonu o hakkı kaldırmaz.
  Dp.closeRight = function (s, c) {
    if (CW.Statesmanship) CW.Statesmanship.closeClause(s, c);
    if (c.type !== 'base' && c.type !== 'security_guarantee') return;
    if (s.treaties.some(function (t) { return t.status === 'active' && (!t.months || s.t - t.start < t.months) && t.parties.every(function (id) { return s.countries[id] && s.countries[id].alive; }) && t.clauses.some(function (x) { return x !== c && x.live && !x.broken && x.type === c.type && x.from === c.from && x.to === c.to; }); })) return;
    var X = s.countries[c.to], F = s.countries[c.from];
    if (c.type === 'base' && F) F.bases = (F.bases || []).filter(function (b) { return b !== c.to; });
    if (c.type === 'security_guarantee' && X) { if (c.from === 'SU') X.suGuarantee = false; else X.guar = (X.guar || []).filter(function (b) { return b !== c.from; }); }
  };
  Dp.endTreaty = function (s, t, status) { t.status = status; Dp.endNeutral(s, t); t.clauses.forEach(function (c) { var live = c.live; c.live = false; if (live && !c.broken) Dp.closeRight(s, c); }); if (CW.Statesmanship && CW.Statesmanship.settlement) CW.Statesmanship.settlement(s, t, status); };
  Dp.tickTreaty = function (s, t) {
    if (t.status !== 'active') return;
    var el = s.t - t.start;
    if (t.months && el >= t.months) {
      Dp.endTreaty(s, t, 'expired');
      var routine = CW.Orgs && s.fa && s.fa.pol && s.fa.pol.renew && Dp.hasSU(t) && t.clauses.every(function (c) { return CW.Orgs.ROUTINE[c.type]; });
      if (!routine && (!Dp.fullKnown || Dp.fullKnown(s,t))) CW.note(s, 'diplomacy', 'Anlaşma süresi doldu: ' + t.name, 'Diplomasi → Anlaşmalar listesinde "Yeniden öner" ile aynı maddeleri masaya getirebilirsiniz.', 'treaties'); // Gizli yabancı anlaşmanın kapanışı oyuncuya sızmaz.
    }
    if (t.status !== 'active') return;
    if (t.lastTickT === s.t) return; t.lastTickT = s.t;
    if (t.months && el === t.months - CW.TUNE.dip.neut.renew && Dp.hasSU(t)) t.clauses.forEach(function (c) { var F = s.countries[c.from]; if (c.type === 'neutrality' && F && F.flags.neutralTr === t.id) CW.note(s, 'diplomacy', F.name + ': tarafsızlığın bitmesine ' + CW.TUNE.dip.neut.renew + ' ay kaldı', 'Şimdi yeni bir anlaşmayla uzatabilirsiniz. Süre dolunca ülke yeniden bir ittifaka girebilir.', 'country:' + F.id); });
    t.clauses.forEach(function (c) {
      if (c.broken || c.state==='failed') return;
      if (c.until && el >= c.until) { if (c.live) { c.live = false; Dp.closeRight(s, c); } return; } // V0.10: uzatmaya alınmayan madde kendi süresinde biter
      if (c.type === 'org_maintain' && c.executed && !CW.isMember(s, c.org, c.from)) { Dp.breach(s, t, c, 'Üyeliği sürdürme yükümlülüğüne rağmen kuruluştan ayrıldı'); return; }
      var ready = Dp.requirementMet ? Dp.requirementMet(s, t, c) : c.requires === undefined || (t.clauses[c.requires] && t.clauses[c.requires].live && !t.clauses[c.requires].broken);
      if (!ready) { if (c.live) { c.live = false; Dp.closeRight(s, c); } return; }
      if (!c.live && el >= c.phase) Dp.startClause(s, t, c);
      if (!c.live) return;
      if (c.appliedT !== s.t) { c.appliedT = s.t; c.appliedMonths = (c.appliedMonths || 0) + 1; }
      var X = s.countries[c.to];
      if (c.type === 'aid' && c.from === 'SU' && X) { X.aidSU += c.amt / 1000 * 1.2; c.delivered = (c.delivered || 0) + c.amt / 12; }
      if (CW.Statesmanship && CW.Statesmanship.delivery) CW.Statesmanship.delivery(s, t, c);
      if (c.type === 'aid' && c.to === 'SU' && !(c.from === 'USA' && CW.Statesmanship && CW.Statesmanship.delivery)) { s.econ.reserves += c.amt / 12; c.delivered = (c.delivered || 0) + c.amt / 12; }
      if (c.type === 'credit' && c.from === 'SU' && c.disb > 0) { c.disb--; X.aidSU += c.amt / 1000 / 12 * 1.5; c.delivered = (c.delivered || 0) + c.amt / 12; }
      if (c.type === 'credit' && c.from === 'SU' && !c.disb && X && el > 24 && el < 24 + (c.term || 120)) { s.econ.reserves += c.amt / (c.term || 120) * (X.stab > 0.3 ? 1 : 0.2); }
      if (c.type === 'mil_aid' && c.from === 'SU' && X) { X.milAid = (X.milAid || 0) + 0.15; c.delivered = (c.delivered || 0) + 0.15; }
      if (c.type === 'mil_aid' && c.from !== 'SU' && X && c.suppliedT !== s.t) {
        c.suppliedT = s.t;
        var F = s.countries[c.from], stock = c.from === 'USA' ? s.us.mil : F ? F.mil : 0, supplied = Math.min(Math.max(0, stock), CW.TUNE.dip.foreignArmsMonthly);
        if (supplied > 0) {
          c.delivered = (c.delivered || 0) + supplied;
          if (c.from === 'USA') { s.us.mil -= supplied; F.mil = s.us.mil; } else F.mil -= supplied;
          if (c.to === 'SU') X.mil += supplied; else X.foreignMilAid = (X.foreignMilAid || 0) + supplied;
        }
      }
      if (c.type === 'cultural' && Dp.hasSU(t)) { s.culture.soft += 0.01; }
    });

  };
  // V0.11.1: aynı ülkeye aynı tür yardım iki kez ödenmez. Yeni imzalanan madde başlayınca eskisi biter; dönen: true ise bu madde başlamaz (daha yeni anlaşma zaten ödüyor)
  Dp.ONCE = { aid: 1, mil_aid: 1 };
  Dp.rivals = function (s, t, c) { // aynı alıcıya ödenen aynı tür maddeler: [{ t, c }]
    var A = []; if (!Dp.ONCE[c.type] || c.from !== 'SU') return A;
    s.treaties.forEach(function (x) { if (x === t || x.status !== 'active') return; x.clauses.forEach(function (k) { if (k.live && !k.broken && k.type === c.type && k.from === 'SU' && k.to === c.to) A.push({ t: x, c: k }); }); }); return A;
  };
  Dp.retire = function (s, t, c) {
    c.live = false; c.until = Math.max(1, s.t - t.start); c.replaced = 1;
    if (t.status === 'active' && t.clauses.every(function (k) { return k.broken || k.state === 'failed' || k.replaced; })) Dp.endTreaty(s, t, 'expired');
  };
  Dp.supersede = function (s, t, c) {
    var A = Dp.rivals(s, t, c); if (A.some(function (x) { return x.t.start > t.start; })) { c.executed = true; Dp.retire(s, t, c); return true; }
    var k = A.length && Dp.cut(s, A, t.clauses, c);
    if (k && !t.own) { // olaydan ya da bakanlıktan gelen küçük yardım, süren büyük yardımı kesmez: onun bitmesini bekler
      if (!c.waitT) { c.waitT = s.t; if (!t.secret) CW.note(s, 'diplomacy', 'Yeni yardım sırada: ' + t.name, CW.cname(s, c.to) + ' için daha büyük bir yardım sürüyor (yılda ' + CW.fmt(k.old) + ' milyon $). Yenisi (' + CW.fmt(k.now) + ' milyon $) o bitince başlar.', 'treaties'); } return true;
    }
    if (k) { // küçülen yardım: erken feshin bedeli, azalan pay kadar
      A.forEach(function (x) { if (x.t.geo) CW.Statesmanship.promise(s, 'SU', c.to, false, 'Yardım kısıldı: ' + x.t.name, k.share); });
      CW.remember(s, c.to, 'SU', 'violation', -CW.TUNE.aidCut * k.share, 'SSCB süren yardımını yılda ' + CW.fmt(k.old) + ' milyon dolardan ' + CW.fmt(k.now) + ' milyon dolara indirdi');
    }
    A.forEach(function (x) { Dp.retire(s, x.t, x.c); }); return false;
  };
  // A: süren aynı tür yardımlar, cl: yeni anlaşmanın maddeleri. Yenisi küçükse { old, now, share: azalan pay, v: ülkenin hafızasına yazılacak puan }, değilse null
  Dp.cut = function (s, A, cl, c) {
    if (c.type !== 'aid') return null; // askerî yardımın tutarı yoktur: yenisi eskisine eşittir
    var old = CW.sum(A, function (x) { return +x.c.amt || 0; }), now = CW.sum(cl.filter(function (y) { return y.type === 'aid' && y.from === 'SU' && y.to === c.to && (y.phase || 0) <= (c.phase || 0); }), function (y) { return +y.amt || 0; }); if (!(old > now)) return null;
    var X = s.countries[c.to], sh = (old - now) / old, m = CW.TUNE.aidCut * (X && X.sov !== undefined ? 0.6 + 0.8 * X.sov : 1); return { to: c.to, old: old, now: now, share: sh, v: m * sh, full: m, geo: A.some(function (x) { return x.t.geo; }) };
  };
  // Taslaktaki kesintiler (imzadan önce yazılır; okur, değiştirmez)
  Dp.cuts = function (s, d) { var seen = {}, out = []; (d.clauses || []).slice().sort(function (a, b) { return (a.phase || 0) - (b.phase || 0); }).forEach(function (c) { if (c.type !== 'aid' || c.from !== 'SU' || seen[c.to]) return; seen[c.to] = 1; var A = Dp.rivals(s, null, c), k = A.length && Dp.cut(s, A, d.clauses, c); if (k) out.push(k); }); return out; };
  Dp.cutTxt = function (s, k) { return CW.cname(s, k.to) + ' için süren yardım yılda ' + CW.fmt(k.old) + ' milyon dolardan ' + CW.fmt(k.now) + ' milyon dolara iner. Ülke bunu söz ihlali sayar: güven hafızasında −' + CW.fmt(k.v, 1) + ' puan (yardımın tamamını kesmek −' + CW.fmt(k.full, 1) + ')' + (k.geo ? '; Moskova\'nın sözüne güven de azalır' : '') + '.'; };
  // Önümüzdeki n ayda bitecek yardım ve askerî yardım: [{ id, type, end, v, sure: uzatılsa da biter }], yakından uzağa
  Dp.aidEnding = function (s, n) {
    var out = []; s.treaties.forEach(function (t) { if (t.status !== 'active') return; t.clauses.forEach(function (c) {
      if (!Dp.ONCE[c.type] || c.from !== 'SU' || !c.live || c.broken) return; var m = Math.min(c.until || Infinity, t.months || Infinity), end = t.start + m; if (!(end - s.t <= n)) return;
      out.push({ id: c.to, type: c.type, end: end, v: Dp.clauseCost(c) * s.econ.P, sure: !!c.until || !!(t.rn && t.rn.no) }); }); });
    return out.sort(function (a, b) { return a.end - b.end || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
  };
  // Eski kayıtlardaki çift ödemeler: en yeni anlaşma kalır
  Dp.dedupeAid = function (s) {
    var out = []; s.treaties.slice().reverse().sort(function (a, b) { return b.start - a.start; }).forEach(function (t) { if (t.status === 'active') t.clauses.forEach(function (c) { if (!c.live || c.broken) return; Dp.rivals(s, t, c).forEach(function (x) { Dp.retire(s, x.t, x.c); out.push(CW.cname(s, c.to) + ' (' + Dp.TYPES[c.type].toLocaleLowerCase('tr') + ')'); }); }); }); return out;
  };
  // V0.9.7: ülke bazında Sovyet yardım ve kredi yükü (bütçe ayrıntısı için; suAidCost ile aynı kurallar)
  Dp.suAidBy = function (s) {
    var by = {};
    s.treaties.forEach(function (t) { if (t.status !== 'active') return; t.clauses.forEach(function (x) {
      var v = Dp.clauseCost(x);
      if (v) by[x.to] = (by[x.to] || 0) + v; }); });
    return by;
  };
  // Tek maddenin yıllık bütçe yükü (milyar ruble, sabit fiyat)
  Dp.clauseCost = function (x) { return !x.live || x.from !== 'SU' ? 0 : x.type === 'aid' ? x.amt * 0.002 : x.type === 'credit' && x.disb > 0 ? x.amt * 0.002 : x.type === 'mil_aid' ? 0.4 : x.type === 'tech' ? 0.05 : 0; };
  // V0.11.1: imzadan önceki bedel (aynı katsayılar; kredi yalnız ilk yıl yük getirir)
  Dp.clauseYear = function (x) { return x.from !== 'SU' ? 0 : x.type === 'aid' || x.type === 'credit' ? (+x.amt || 0) * 0.002 : x.type === 'mil_aid' ? 0.4 : x.type === 'tech' ? 0.05 : 0; };
  Dp.draftCost = function (s, d) { return Dp.costOf(s, d).net; };
  // V0.11.1: taslağın yıllık bedeli madde madde. rows: [{ type, to, amt, v }]; old: yerini aldığı eski maddelerin bugünkü bedeli; net: yük ne kadar değişir (milyar ₽/yıl)
  Dp.costOf = function (s, d) {
    var P = s.econ.P, old = 0, rows = [], seen = {}; (d.clauses || []).forEach(function (c) { var v = Dp.clauseYear(c) * P; if (!(v > 0)) return; rows.push({ type: c.type, to: c.to, amt: c.amt, v: v }); if (seen[c.type + c.to]) return; seen[c.type + c.to] = 1; Dp.rivals(s, null, c).forEach(function (x) { old += Dp.clauseCost(x.c) * P; }); });
    var g = CW.sum(rows, function (r) { return r.v; }); return { rows: rows, gross: g, old: old, net: g - old };
  };
  // Ülke ve madde türüne göre dış yardım: [{ id, v, by: { tür: tutar }, n: { tür: adet } }], pahalıdan ucuza
  Dp.aidRows = function (s) {
    var o = {}; s.treaties.forEach(function (t) { if (t.status === 'active') t.clauses.forEach(function (c) { var v = Dp.clauseCost(c) * s.econ.P; if (!v) return; var r = o[c.to] || (o[c.to] = { id: c.to, v: 0, by: {}, n: {} }); r.v += v; r.by[c.type] = (r.by[c.type] || 0) + v; r.n[c.type] = (r.n[c.type] || 0) + 1; }); });
    return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.v - a.v || (a.id < b.id ? -1 : 1); });
  };
  Dp.suAidCost = function (s) {
    var c = 0;
    s.treaties.forEach(function (t) { if (t.status === 'active') t.clauses.forEach(function (x) { c += Dp.clauseCost(x); }); });
    return c * s.econ.P;
  };
  Dp.monthTreaties = function (s) {
    if (Dp.monthSecrets) Dp.monthSecrets(s);
    if (CW.Renew) CW.Renew.settle(s); // V0.10.1: raporda cevap beklerken süresi dolan anlaşma sessizce bitmez
    s.treaties.forEach(function (t) {
      if (t.status !== 'active') return;
      if (t.parties.some(function (id) { return !s.countries[id] || !s.countries[id].alive; })) { Dp.endTreaty(s, t, 'broken'); return; }
      Dp.tickTreaty(s, t);
      // Uyum: yapay zekâ taraflarının taahhüt ihlali (V0.9: yalnızca SSCB'nin taraf olduğu anlaşmalarda; diğerleri ilişki motorunda)
      if (t.status !== 'active') return;
      if (!Dp.hasSU(t)) { if (t.parties.some(function (p) { return s.countries[p] && !s.countries[p].alive; })) Dp.endTreaty(s, t, 'broken'); return; }
      t.parties.forEach(function (p) {
        if (p === 'SU' || p === 'USA' || !s.countries[p]) return;
        var X = s.countries[p];
        var hostile = (s.rel[p].SU.trust < -40) || (X.govSince === s.t && Math.sign(X.eco) !== Math.sign(CW.Politics.suIdeo(s) - 0.5));
        if (hostile && CW.chance(s, 0.08) || !X.alive) {
          var own = t.clauses.filter(function (c) { return c.from === p && !c.broken && c.state!=='failed'; });
          if (!own.length) return;
          own.forEach(function (c) { c.broken = true; c.live = false; Dp.closeRight(s, c); });
          if (t.geo) CW.Statesmanship.promise(s, p, 'SU', false, 'Anlaşma maddeleri ihlal edildi: ' + t.name);
          CW.remember(s, 'SU', p, 'violation', -20, CW.cname(s, p) + ' "' + t.name + '" taahhütlerini ihlal etti');
          CW.note(s, 'diplomacy', CW.cname(s, p) + ' anlaşmayı ihlal etti', t.name + ': kendi maddelerinin uygulanmasını durdurdu.', 'treaties', true);
          CW.hist(s, CW.cname(s, p) + ', ' + t.name + ' taahhütlerini ihlal etti.', 2, 'diplomacy');
          if (t.clauses.every(function (c) { return c.broken || c.from === 'SU'; })) Dp.endTreaty(s, t, 'broken');
        }
      });
    });
    s.treaties = s.treaties.filter(function (t) { return t.status === 'active' || s.t - t.start < 240; });
    if (CW.Renew) CW.Renew.month(s); // V0.10: süresi yaklaşan anlaşmalar
  };
  Dp.cancel = function (s, id) {
    var t = s.treaties.filter(function (x) { return x.id === id; })[0]; if (!t || t.status !== 'active') return CW.fail('Aktif anlaşma yok');
    if (!Dp.hasSU(t)) return CW.fail('SSCB taraf olmadığı bir devletler arası anlaşmayı feshedemez');
    if (CW.Needs) CW.Needs.cancelled(s, t); // V0.11.2: verilen söz
    Dp.endTreaty(s, t, 'cancelled');
    var early = !t.months || s.t - t.start < t.months;
    if (early && t.geo) t.parties.forEach(function (p) { if (p !== 'SU') CW.Statesmanship.promise(s, 'SU', p, false, 'Erken fesih: ' + t.name); });
    t.parties.forEach(function (p) { if (p !== 'SU' && s.countries[p] && early) CW.remember(s, p, 'SU', 'violation', -CW.TUNE.aidCut, 'SSCB "' + t.name + '" anlaşmasını tek taraflı feshetti'); });
    CW.hist(s, 'SSCB ' + t.name + ' anlaşmasını feshetti.', 2, 'diplomacy');
    CW.Economy.computeBudget(s);
    return CW.ok('Anlaşma feshedildi' + (early ? '; erken fesih ortakların hafızasına söz ihlali olarak kaydedildi.' : '.'));
  };

  // ---------- Gelen talepler (ülkelerin Moskova'dan istekleri) ----------
  Dp.requests = function (s) {
    if (s.decisions.filter(function (d) { return d.prop; }).length >= 6 || CW.Events.busy(s) || CW.Bloc && CW.Bloc.active(s)) return; // V0.10.3.1: blok krizi sürerken öteki ülkelerin aciliyeti olmayan teklifleri bekler
    var cands = [];
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || c.id === 'SU' || c.id === 'USA' || !s.rel[c.id]) return;
      if (s.decisions.some(function (d) { return d.prop && d.prop.from === c.id; }) || (c.reqCd && s.t < c.reqCd)) return;
      var r = s.rel[c.id].SU, need = Dp.need(c), o = CW.orient(s, c.id), tpl = [];
      if (r.trust > -5 && o > -0.4 && need > 0.5 && c.gdp < 80) tpl.push(['aid', need * 3 + r.trust / 30]);
      if (r.trust > 10 && c.gdp < 150) tpl.push(['credit', 1.5 + r.trust / 40]);
      if ((CW.World.atWar(s, c.id) || s.rel[c.id].USA.threat > 30) && o > -0.1) tpl.push(['arms', 2 + (CW.World.atWar(s, c.id) ? 2 : 0)]);
      if (c.id === 'CHN' && s.rel.CHN.SU.trust > 30 && !s.flags.chinaNuke && CW.year(s.t) >= 1955) tpl.push(['tech', 2.5]);
      if (['BRD', 'FRA', 'ITA', 'JPN', 'FIN', 'AUT', 'SWE', 'GBR'].indexOf(c.id) >= 0 && r.trust > -45 && (s.us.posture !== 'rollback' || c.id === 'FIN')) tpl.push(['tradeW', 1.2 + (s.sci.done.indexOf('gasexport') >= 0 ? 1 : 0)]);
      if (c.id === 'BRD' && !s.flags.berlinOpen && CW.year(s.t) >= 1955) tpl.push(['berlin', 1.4]);
      if (s.econ.foodBal < 0.97 && ['CAN', 'ARG', 'AUS'].indexOf(c.id) >= 0) tpl.push(['grain', 4]);
      if (CW.neighbors(s, c.id).indexOf('SU') >= 0 && r.threat > 25 && c.suStatus === 'none') tpl.push(['troops', 1 + r.threat / 30]);
      if (r.trust > 55 && c.suStatus !== 'satellite' && Dp.membership(s, 'COMECON', c.id).canJoin && c.gov === 'communist') tpl.push(['joincomecon', 1.5]);
      if (s.flags['claims_' + c.id]) tpl.push(['claims', 3]);
      if (CW.Land.wants(s, c)) tpl.push(['toprak', 2]);
      tpl = tpl.filter(function (x) { return !Dp.refused(s, c, x[0]); }); // V0.11.2: reddedilen istek koşullar değişmeden dönmez
      tpl.forEach(function (x) { cands.push({ c: c, kind: x[0], w: x[1] * (0.5 + Math.sqrt(c.gdp) / 15) }); });
    });
    if (!cands.length) return;
    var n = CW.chance(s, 0.55) ? 1 : 0; if (CW.chance(s, 0.2)) n++;
    for (var i = 0; i < n && cands.length; i++) {
      var tot = CW.sum(cands, function (x) { return x.w; }), r = CW.rng(s) * tot, pick = cands[0];
      for (var j = 0; j < cands.length; j++) { r -= cands[j].w; if (r <= 0) { pick = cands[j]; break; } }
      cands = cands.filter(function (x) { return x.c !== pick.c; });
      Dp.makeRequest(s, pick.c, pick.kind);
    }
  };
  // Reddedilen isteğin hafızası: on yıl geçmeden ya da koşullar değişmeden (yönetim, savaş, güvende belirgin artış) aynı istek gelmez. Tahıl satışı ve Comecon başvurusu fırsattır, üç yıl bekler.
  Dp.refused = function (s, c, kind) {
    var r = c.refReq && c.refReq[kind]; if (!r) return false; var n = s.t - r.t, w = kind === 'grain' || kind === 'joincomecon' ? 36 : CW.TUNE.dip.refuseGap; if (n >= w) return false;
    return !(n >= 24 && ((c.govSince || 0) > r.t || CW.World.atWar(s, c.id) && !r.w || s.rel[c.id].SU.trust - r.tr >= 25));
  };
  Dp.makeRequest = function (s, c, kind) {
    var id = c.id, cl = [], text = '', title = '';
    var amt = Math.max(50, Math.round(c.gdp * 4 / 50) * 50);
    switch (kind) {
      case 'aid': title = c.name + ' kalkınma yardımı istiyor'; text = c.name + ' hükümeti sanayileşme projeleri için Sovyet yardımı talep ediyor; karşılığında ticaret ve kültürel işbirliği öneriyor.'; cl = [{ type: 'aid', from: 'SU', to: id, amt: Math.min(400, amt) }, { type: 'trade', from: 'SU', to: id, lvl: 1 }, { type: 'cultural', from: 'SU', to: id }]; break;
      case 'credit': title = c.name + ' uzun vadeli kredi istiyor'; text = c.name + ', baraj ve fabrika projeleri için düşük faizli Sovyet kredisi istiyor.'; cl = [{ type: 'credit', from: 'SU', to: id, amt: Math.min(1000, amt * 2), rate: 0.025, term: 144 }, { type: 'trade', from: 'SU', to: id, lvl: 1 }]; break;
      case 'arms': title = c.name + ' silah ve askerî danışman istiyor'; text = c.name + ' güvenlik tehdidi altında olduğunu belirterek Sovyet silahları istiyor; ödeme kısmen hammaddeyle yapılacak.'; cl = [{ type: 'mil_aid', from: 'SU', to: id }, { type: 'trade', from: 'SU', to: id, lvl: 1 }]; break;
      case 'tech': title = 'Pekin nükleer ve savunma teknolojisi istiyor'; text = 'Çin yönetimi nükleer teknoloji ve modern silah üretimi için kapsamlı yardım istiyor. Bu, ittifakı güçlendirir; ancak bağımsız bir nükleer Çin uzun vadede Moskova\'nın denetiminde olmayabilir.'; cl = [{ type: 'tech', from: 'SU', to: id, field: 'defense' }, { type: 'trade', from: 'SU', to: id, lvl: 2 }]; break;
      case 'tradeW': title = c.name + ' ekonomik yakınlaşma öneriyor'; text = c.name + ' iş çevreleri Sovyet enerji ve hammaddeleri karşılığında makine ve teknoloji satmak istiyor.'; cl = [{ type: 'trade', from: 'SU', to: id, lvl: 2 }, { type: 'cultural', from: 'SU', to: id }]; if (CW.isMember(s, 'NATO', id) && CW.chance(s, 0.5)) cl.push({ type: 'embargo_lift', from: id, to: 'SU' }); break;
      case 'berlin': title = 'Bonn: Berlin geçişleri karşılığında ekonomik yakınlaşma'; text = 'Batı Almanya, Berlin\'deki geçişlerin kolaylaştırılması karşılığında Sovyetler Birliği\'ne uygun koşullu kredi ve geniş ticaret anlaşması öneriyor. Doğu Almanya yönetimi bundan rahatsız olacaktır.'; cl = [{ type: 'concession', from: 'SU', kind: 'berlin' }, { type: 'credit', from: 'BRD', to: 'SU', amt: 800, rate: 0.03, term: 120 }, { type: 'trade', from: 'SU', to: 'BRD', lvl: 2 }]; break;
      case 'grain': title = c.name + ' tahıl satışı öneriyor'; text = 'Sovyet gıda açığını fark eden ' + c.name + ', kredili tahıl satışı öneriyor. Kredi doğrudan tahıl alımına gidecek.'; cl = [{ type: 'credit', from: id, to: 'SU', amt: 300, rate: 0.045, term: 60 }, { type: 'trade', from: 'SU', to: id, lvl: 1 }]; break;
      case 'troops': title = c.name + ' sınırdaki Sovyet birliklerinin azaltılmasını istiyor'; text = c.name + ' sınır bölgesindeki Sovyet askerî varlığından kaygılı; saldırmazlık paktı karşılığında gerilimin azaltılmasını öneriyor.'; cl = [{ type: 'nonaggression', from: 'SU', to: id }, { type: 'cultural', from: 'SU', to: id }]; break;
      case 'joincomecon': title = c.name + ' Comecon\'a katılmak istiyor'; text = c.name + ' sosyalist ekonomik entegrasyona katılmak için başvurdu. Üyelik ticaret ve yardım yükümlülükleri getirir.'; cl = [{ type: 'org_join', from: id, org: 'COMECON' }, { type: 'aid', from: 'SU', to: id, amt: Math.min(200, amt) }]; break;
      case 'claims': title = c.name + ' toprak taleplerinden vazgeçilmesini istiyor'; text = c.name + ', Moskova\'nın geçmişteki toprak taleplerinden resmen vazgeçmesi hâlinde ilişkileri normalleştirmeye hazır. Bu, mevcut ittifaklarını kendiliğinden değiştirmez.'; cl = [{ type: 'concession', from: 'SU', to: id, kind: 'withdrawClaims' }, { type: 'trade', from: 'SU', to: id, lvl: 1 }]; break;
    }
    if (kind === 'toprak') { var lid = CW.Land.wants(s, c); if (lid) { title = c.name + ' ' + CW.ek(CW.Land.name(s, lid), 'i') + ' istiyor'; text = c.name + ' ' + CW.ek(CW.Land.name(s, lid), 'in') + ' kendisine ait olduğunu söylüyor ve ödeme karşılığında devrini öneriyor. Kabul ordu ve sert kanadı kızdırır, ilişkiyi belirgin iyileştirir; ret talebi ortadan kaldırmaz.'; cl = [{ type: 'territory', from: 'SU', to: id, terr: lid }, { type: 'payment', from: id, to: 'SU', amt: Math.min(3000, Math.max(100, Math.round(c.gdp * 8 / 50) * 50)) }, { type: 'nonaggression', from: 'SU', to: id }]; } }
    if (!cl.length) return;
    if (!c.alive || (c.reqCd && s.t < c.reqCd) || s.decisions.some(function (d) { return d.prop && d.prop.from === id; })) return;
    var draft = { parties: ['SU', id], clauses: cl, months: 60, proposer: id, from: id, kind: kind };
    draft.name = Dp.autoName(s, draft);
    var invalid = Dp.validate(s, draft); if (invalid) return; c.reqCd = s.t + 10;
    text = 'Gönderen: ' + (c.leader || c.name + ' hükümeti') + '. ' + text;
    var sv = Dp.suValue(s, draft);
    var I = s.inst.foreign;
    var minor = ['aid', 'credit', 'tradeW', 'troops', 'grain'].indexOf(kind) >= 0 && c.gdp < 100;
    if (I.auto && I.autonomy >= 1 && minor) {
      var acc = sv > 0 || (kind === 'grain');
      if (acc) { var signed = Dp.sign(s, draft, null); acc = !!signed.ok; } else CW.remember(s, id, 'SU', 'snub', -3, 'Moskova talebimizi geri çevirdi');
      CW.note(s, 'diplomacy', 'Bakanlık kararı: ' + title, (acc ? 'Kabul edildi' : 'Reddedildi') + ' (dışişleri otomasyonu). Bakanlık değerlendirmesi: ' + (sv > 0 ? 'çıkarımıza' : 'maliyetli') + '.', 'treaties');
      return;
    }
    CW.Events.addDecision(s, { kind: 'proposal', title: title, text: text, prop: draft, deadline: s.t + 3, critical: false, cat: 'diplomacy', advice: sv });
  };
  Dp.answer = function (s, decId, accept) {
    var d = s.decisions.filter(function (x) { return x.id === decId; })[0]; if (!d || !d.prop) return CW.fail('Teklif bulunamadı');
    var p = d.prop;
    if (accept) {
      var err = Dp.validate(s, p); if (err) return CW.fail(err);
      var signed = Dp.sign(s, p, null, 1); if (!signed.ok) return signed;
      s.decisions = s.decisions.filter(function (x) { return x !== d; }); return signed;
    }
    var dead = Dp.validate(s, p); // V0.10: artık imzalanamayan teklifi geri çevirmek kırgınlık doğurmaz
    s.decisions = s.decisions.filter(function (x) { return x !== d; });
    if (dead) return CW.ok('Teklif düştü: ' + dead + '. Karşı taraf bunu ret saymadı.');
    if (p.from && s.countries[p.from] && p.kind) { var rc = s.countries[p.from]; rc.refReq = rc.refReq || {}; rc.refReq[p.kind] = { t: s.t, tr: CW.round(s.rel[p.from].SU.trust, 1), w: CW.World.atWar(s, p.from) ? 1 : 0 }; }
    if (p.from && s.countries[p.from]) CW.remember(s, p.from, 'SU', 'snub', -4, 'Moskova talebimizi reddetti: ' + d.title);
    return CW.ok('Teklif reddedildi.');
  };
  // V0.10: imzalanamayacak teklif oyuncuya gönderilmez. core: vazgeçilmez madde; o geçersizse teklif hiç kurulmaz (null).
  // Öteki maddelerden bugün geçersiz olanlar paketten çıkar.
  Dp.fitOffer = function (s, draft, core) {
    var d = CW.deep(draft), all = d.clauses; d.clauses = [];
    all.forEach(function (c) { d.clauses.push(c); if (Dp.validate(s, d)) d.clauses.pop(); });
    return d.clauses.length && (!core || d.clauses.some(function (c) { return c.type === core; })) ? d : null;
  };
  Dp.usArmsOffer = function (s) {
    var draft = { parties: ['SU', 'USA'], clauses: [{ type: 'armscontrol', from: 'SU', to: 'USA' }, { type: 'cultural', from: 'SU', to: 'USA' }], months: 120, proposer: 'USA', from: 'USA', kind: 'arms' };
    var w = s.wars.filter(function (x) { return x.active && x.suLevel >= 3; })[0];
    if (w) draft.clauses.push({ type: 'reduce_presence', from: 'SU', war: w.id });
    if (s.us.cocom && CW.chance(s, 0.5)) draft.clauses.push({ type: 'embargo_lift', from: 'USA', to: 'SU' });
    draft.name = 'Sovyet–Amerikan Stratejik Silahların Sınırlandırılması Anlaşması';
    draft = Dp.fitOffer(s, draft, 'armscontrol'); if (!draft) return false;
    var has = function (k) { return draft.clauses.some(function (c) { return c.type === k; }); }, more = [];
    if (has('cultural')) more.push('kültürel değişim'); if (has('reduce_presence')) more.push(CW.ek(w.name, 'deki') + ' Sovyet desteğinin azaltılması'); if (has('embargo_lift')) more.push('ihracat kısıtlamalarının kaldırılması');
    CW.Events.addDecision(s, { kind: 'proposal', title: 'Washington silah kontrolü görüşmeleri öneriyor', text: 'ABD yönetimi stratejik silahların sınırlandırılmasını öneriyor.' + (more.length ? ' Pakette ayrıca şunlar var: ' + more.join(', ') + '.' : ''), prop: draft, deadline: s.t + 4, critical: false, cat: 'diplomacy', advice: Dp.suValue(s, draft) });
    return true;
  };

  // ---------- Hızlı diplomatik eylemler ----------
  // V0.2: eylemler soyut puan tüketmez. Maliyetler gerçektir (döviz, bütçe, güven, tepki).
  // Bekleme süresi yalnızca fiziksel bir süreç gerektiren eylemlerde vardır (silah teslimatı, gizli kanal, darbe hazırlığı).
  Dp.ACTIONS = {
    visit: { name: 'Üst düzey ziyaret / iyi niyet', desc: 'Güven +; sık tekrarlanırsa etkisi azalır.' },
    aid: { name: 'Hızlı yardım paketi (3 yıl, 100 milyon $/yıl)', desc: 'Döviz rezervinden ödenir; alıcının kabulü gerekir. Tekrarlandıkça siyasi değeri azalır.' },
    arms: { name: 'Silah satışı (döviz karşılığı)', desc: 'Döviz geliri; komşuların tepkisi. Teslimat 12 ay sürer.', cd: 12 },
    threaten: { name: 'Baskı ve tehdit', desc: 'Kısa vadeli baskı; kalıcı güven kaybı ve komşu tepkisi.' },
    embargo: { name: 'Ambargo uygula / kaldır', desc: 'Ticaret ilişkisini keser ya da yeniden açar.' },
    recognize: { name: 'Diplomatik tanıma ve büyükelçilik', desc: 'Tek seferlik.' },
    colony: { name: 'Bağımsızlık hareketini destekle', desc: 'Sömürgeci güçle ilişkiyi bozar; 5 milyon $.', cost: 0.1 },
    release: { name: 'Uydu statüsünü sona erdir (egemenliği iade et)', desc: 'Stratejik karar.' }
  };
  // V0.6: eylem önizlemesi — uygulamadan önce beklenen sonuçlar (koddaki gerçek değerlerden)
  Dp.coupChance = function (s, c) { var cpo = CW.Influence ? CW.Influence.cp(s, c).org : 0.3; return CW.clamp(0.1 + (0.45 - c.stab) + c.left * 0.35 + cpo * 0.4 + (s.intel.q || 0.3) * 0.2 - (c.bases.indexOf('USA') >= 0 ? 0.25 : 0), 0, 0.95); };
  // V0.9: darbe şansının oyuncunun bildiği değerlerden tahmini (gerçek şans Dp.coupChance)
  Dp.coupKnown = function (s, c) {
    var K = CW.Know, st = K.num(s, c.id, 'stab'), lf = K.num(s, c.id, 'left'), co = K.num(s, c.id, 'cpo'); if (st.hidden || lf.hidden || co.hidden) return { hidden: true, why: st.why || lf.why };
    var f = function (sv, lv, ov) { return CW.clamp(0.1 + (0.45 - sv) + lv * 0.35 + ov * 0.4 + (s.intel.q || 0.3) * 0.2 - (c.bases.indexOf('USA') >= 0 ? 0.25 : 0), 0, 0.95); };
    return { lo: f(st.hi, lf.lo, co.lo), hi: f(st.lo, lf.hi, co.hi), v: f(st.v, lf.v, co.v), stLo: st.lo, conf: st.conf };
  };
  // V0.10: ziyarette bekleme süresi yok; aynı 6 ay içindeki her ziyaretin etkisi hızla söner (5 → 1,5 → 0,45 → 0).
  Dp.visitFx = function (s, c) {
    var T = CW.TUNE.dip, f = c.flags || {}, v = f.visits || (f.lastVisit !== undefined ? [f.lastVisit] : []);
    var n = v.filter(function (t) { return s.t - t < 6; }).length, k = Math.pow(T.visitFade, n), g = T.visitGain * k;
    return g < T.visitMin ? { n: n, k: 0, gain: 0 } : { n: n, k: k, gain: CW.round(g, 2) };
  };
  Dp.preview = function (s, kind, cid) {
    var c = s.countries[cid]; if (!c) return [];
    var out = [], f = c.flags || {}, nb = CW.neighbors(s, cid).filter(function (n) { return s.rel[n] && s.countries[n] && s.countries[n].alive; });
    var nato = CW.isMember(s, 'NATO', cid) || cid === 'USA', proUS = CW.orient(s, cid) < -0.2;
    switch (kind) {
      case 'visit': var vf = Dp.visitFx(s, c); out.push(vf.gain ? 'Güven +' + CW.fmt(vf.gain, 2) + (vf.n ? ' (son 6 ayda ' + vf.n + ' ziyaret yapıldı)' : '') : 'Etkisi yok: son 6 ayda ' + vf.n + ' ziyaret yapıldı'); if (cid === 'USA' && vf.gain) out.push('Gerilim −' + CW.fmt(2 * vf.k, 1)); break;
      case 'aid': var d = { parties: ['SU', cid], clauses: [{ type: 'aid', from: 'SU', to: cid, amt: 100 }], months: 36 }, bigger = Dp.cuts(s, d)[0], ev = Dp.evaluate(s, d); if (bigger) { out.push('Yapılamaz: yılda ' + CW.fmt(bigger.old) + ' milyon $ tutarında daha büyük bir yardım sürüyor'); break; } out.push(ev[cid] && ev[cid].accept ? 'Kabul eder' : 'Şu an kabul etmez (siyasi maliyet)'); out.push('Maliyet: 3 yıl boyunca yılda 100 milyon $ (rezerv ' + CW.fmt(s.econ.reserves) + ')'); out.push('Güven ve Moskova\'ya bağımlılık artar'); if (proUS) out.push('Washington tepki gösterebilir'); break;
      case 'arms': var rev = Math.round(40 + c.gdp * 1.5), foes = nb.filter(function (n) { return s.pairs[Dp.pk(n, cid)] > 40; }); out.push('Döviz geliri +' + rev + ' milyon $'); out.push('Güven +4, askerî bağımlılık artar'); if (foes.length) out.push('Düşman komşular kızar (güven −6): ' + foes.map(function (n) { return CW.cname(s, n); }).join(', ')); if (proUS) out.push('Gerilim +1'); out.push('Bekleme 12 ay'); break;
      case 'threaten': out.push('Güven −15 (kalıcı hafıza)'); if (nb.length) out.push(nb.length + ' komşu ülkede güven −4'); out.push('Gerilim +' + (nato ? '4,5' : '0,5')); out.push('Kısa vadede taviz olasılığı artar'); break;
      case 'fundLeft': var ex = CW.clamp(0.25 - (s.intel.q || 0.3) * 0.15, 0, 1); out.push('Maliyet 5 milyon $; sol örgütlenme güçlenir'); out.push('İfşa riski %' + CW.fmt(ex * 100) + ' (ifşa olursa güven −15)'); out.push('Bekleme 6 ay'); break;
      case 'coup': var kc = Dp.coupKnown(s, c); if (kc.hidden) { out.push('Tahmin yok: ' + kc.why); break; } if (kc.stLo > 0.45) { out.push('Tahminimize göre ülke istikrarlı: girişim büyük olasılıkla yapılamaz (istikrar < 45 gerekli)'); break; } out.push('Başarı şansı %' + CW.fmt(kc.lo * 100) + '–%' + CW.fmt(kc.hi * 100) + ' (KGB tahmini, güven ' + CW.Know.CONFTXT(kc.conf) + ')'); out.push('Maliyet 20 milyon $; hazırlık 24 ay'); out.push('Başarı: sol güçlü ve örgütlüyse sosyalist, değilse milliyetçi-solcu yönetim; gerilim +5, ABD ile güven −10'); out.push('Başarısızlık: güven −30, sol hareket zayıflar'); break;
      case 'embargo': out.push(f.embargo_SU ? 'Ticaret yeniden açılır' : 'Ticaret kesilir; güven −12'); break;
      case 'recognize': out.push('Güven +8 (tek seferlik)'); break;
      case 'release': out.push('Uydu statüsü biter, stratejik ortak olarak kalır'); out.push('Dünya kamuoyunda itibar; ordu ve sertlik yanlıları hoşnutsuz'); break;
    }
    return out;
  };
  // V0.9 düzeltme: 1953'te Moskova'nın tanımadığı ya da ilişkisi olmayan devletler ve sonradan doğan devletler
  Dp.UNREC = ['BRD', 'JPN', 'ESP', 'PRT', 'KOR', 'TWN', 'ZAF', 'SAU', 'VNS', 'PHL', 'VAT'];
  Dp.unrecognized = function (s, cid) { var c = s.countries[cid]; return !!c && !(c.flags && c.flags.recognized) && (Dp.UNREC.indexOf(cid) >= 0 || !!(c.flags && c.flags.newState)); };
  Dp.act = function (s, kind, cid) {
    // V0.9: gizli finansman, darbe ve bağımsızlık desteği KGB programlarına dönüştü (sim/kgb.js)
    if (kind === 'fundLeft' || kind === 'coup' || kind === 'colony') return CW.fail('Bu işlem artık KGB programıdır: ülke dosyasının İstihbarat bölümünden program açın.');
    var A = Dp.ACTIONS[kind], c = s.countries[cid];
    if (!A) return CW.fail('Geçersiz eylem');
    if (kind !== 'colony' && (!c || !c.alive || cid === 'SU')) return CW.fail('Geçersiz ülke');
    var cdKey = 'cd_' + kind;
    var holder = kind === 'colony' ? (s.colonies[cid] || {}) : c;
    if (!holder.flags) holder.flags = {};
    if (holder.flags[cdKey] && s.t < holder.flags[cdKey]) return CW.fail('Bu eylem için bekleme süresi dolmadı (' + (holder.flags[cdKey] - s.t) + ' ay)');
    var res;
    switch (kind) {
      case 'visit':
        var vf = Dp.visitFx(s, c);
        if (!vf.gain) { res = CW.ok(c.name + ' ile temas sürdü; son 6 ayda ' + vf.n + ' ziyaret yapıldığı için yeni bir etkisi olmadı.'); break; }
        CW.remember(s, cid, 'SU', 'visit', vf.gain, 'Üst düzey Sovyet ziyareti');
        holder.flags.visits = (holder.flags.visits || (holder.flags.lastVisit !== undefined ? [holder.flags.lastVisit] : [])).filter(function (t) { return s.t - t < 6; }).concat([s.t]); holder.flags.lastVisit = s.t;
        if (cid === 'USA') CW.tens(s, -2 * vf.k);
        res = CW.ok(c.name + ' ile üst düzey temas: ' + (vf.n ? 'yakın zamanda ziyaret yapıldığı için etkisi sınırlı.' : 'güven arttı.')); break;
      case 'aid':
        if (cid === 'USA') return CW.fail('Geçersiz');
        var d = { parties: ['SU', cid], clauses: [{ type: 'aid', from: 'SU', to: cid, amt: 100 }], months: 36 };
        if (Dp.cuts(s, d).length) return CW.fail(c.name + ' için zaten daha büyük bir yardım sürüyor; tutarı Müzakere sekmesinden değiştirebilirsiniz');
        var ev = Dp.evaluate(s, d); if (!ev[cid].accept) return CW.fail(c.name + ' Sovyet yardımını kabul etmiyor (siyasi maliyet).');
        // V0.10: bekleme süresi yok; bu ay söz verilen paketlerin ilk yılı da rezervden karşılanabilmeli (aynı para iki kez vaat edilmez)
        var need = 100 * (1 + s.treaties.filter(function (t) { return t.quickAid && t.start === s.t && t.status === 'active'; }).length);
        if (s.econ.reserves < need) return CW.fail('Döviz rezervi yetersiz (bu ay söz verilen paketlerin ilk yılı için ' + need + ' milyon $ gerekli)');
        var sg = Dp.sign(s, d, ev); if (!sg.ok) return sg; s.treaties[s.treaties.length - 1].quickAid = 1; return CW.ok('Yardım paketi başladı.');
      case 'arms':
        if (CW.isMember(s, 'NATO', cid) || cid === 'USA') return CW.fail('NATO üyesi Sovyet silahı almaz');
        if (s.rel[cid].SU.trust < 0) return CW.fail(c.name + ' Sovyet silahı almaya yanaşmıyor (güven < 0)');
        var rev = Math.round(40 + c.gdp * 1.5); s.econ.reserves += rev; c.milAid = (c.milAid || 0) + 2; CW.remember(s, cid, 'SU', 'aid', 4, 'Sovyet silah satışı');
        s.econ.armsExp = (s.econ.armsExp || 0) + rev * 0.2; holder.flags[cdKey] = s.t + A.cd;
        CW.Ties.backing(s, 'SU', cid, 8, 'Moskova düşmanımız ' + CW.ek(c.name, 'i') + ' silahlandırdı'); // V0.9: bütün rakipler (komşu olmasa da), düşmanlık derecesine göre
        if (s.rel[cid] && CW.orient(s, cid) < 0) CW.tens(s, 1);
        res = CW.ok(CW.ek(c.name, 'e') + ' silah satıldı: +' + rev + ' milyon $.'); break;
      case 'threaten':
        CW.remember(s, cid, 'SU', 'threat', -15, 'Moskova\'dan açık tehdit'); CW.tens(s, 0.5);
        CW.neighbors(s, cid).forEach(function (n) { if (s.rel[n]) CW.remember(s, n, 'SU', 'threat', -4, 'Moskova komşumuzu tehdit etti'); });
        if (CW.isMember(s, 'NATO', cid) || cid === 'USA') CW.tens(s, 4);
        res = CW.ok('Tehdit iletildi. Kısa vadede taviz olasılığı artabilir; uzun vadede güven kaybı.'); break;
      case 'fundLeft':
        c.leftFund = (c.leftFund || 0) + 0.05; c.suBacked = (c.suBacked || 0) + 0.3; holder.flags[cdKey] = s.t + A.cd;
        if (CW.chance(s, 0.25 - (s.intel.q || 0.3) * 0.15)) { CW.remember(s, cid, 'SU', 'intervention', -15, 'Sovyet gizli finansmanı ifşa edildi'); CW.note(s, 'intel', 'Operasyon ifşa oldu: ' + c.name, 'Gizli finansman basına sızdı.', 'country:' + cid, true); CW.tens(s, 1); }
        res = CW.ok('Gizli finansman sağlandı.'); break;
      case 'coup':
        if (c.stab > 0.45) return CW.fail('Ülke istikrarlı; darbe girişimi başarısız olur (istikrar < 45 gerekli)');
        if (c.gov === 'communist') return CW.fail('Zaten sosyalist yönetim');
        holder.flags[cdKey] = s.t + A.cd;
        var cpo = CW.Influence ? CW.Influence.cp(s, c).org : 0.3;
        if (cpo < 0.2 && c.left < 0.35) return CW.fail('Ülkede örgütlü bir sol yok (parti örgütü %' + CW.fmt(cpo * 100) + '); önce gizli finansmanla örgütü büyütün');
        var p = 0.1 + (0.45 - c.stab) + c.left * 0.35 + cpo * 0.4 + (s.intel.q || 0.3) * 0.2 - (c.bases.indexOf('USA') >= 0 ? 0.25 : 0);
        s.econ.reserves -= 20;
        if (CW.chance(s, p)) { c.suBacked = 1; CW.World.govChange(s, c, 'left'); CW.remember(s, 'USA', 'SU', 'intervention', -10, CW.ek(CW.cname(s, cid), 'de') + ' Sovyet destekli rejim değişikliği'); CW.tens(s, 5); s.counters.interventions++; return CW.ok('Operasyon başarılı: ' + CW.ek(c.name, 'de') + ' yönetim değişti.'); }
        CW.remember(s, cid, 'SU', 'intervention', -30, 'Sovyet destekli başarısız darbe girişimi'); CW.tens(s, 3); c.left *= 0.7;
        CW.hist(s, CW.ek(c.name, 'de') + ' Sovyet destekli darbe girişimi başarısız oldu.', 2, 'world');
        return CW.ok('Darbe girişimi başarısız oldu ve ifşa edildi.');
      case 'embargo':
        var on = !c.flags.embargo_SU; c.flags.embargo_SU = on;
        if (on) CW.remember(s, cid, 'SU', 'embargo', -12, 'Sovyet ambargosu');
        res = CW.ok(on ? CW.ek(c.name, 'e') + ' ambargo uygulandı.' : 'Ambargo kaldırıldı.'); break;
      case 'recognize':
        if (c.flags.recognized) return CW.fail('Zaten tanındı');
        if (!Dp.unrecognized(s, cid)) return CW.fail('SSCB ile ' + c.name + ' arasında zaten diplomatik ilişki var'); // V0.9 düzeltme
        c.flags.recognized = true; CW.remember(s, cid, 'SU', 'treaty', 8, 'SSCB tarafından tanındık'); res = CW.ok(c.name + ' tanındı.'); break;
      case 'colony':
        var col = s.colonies[cid]; if (!col) return CW.fail('Sömürge bulunamadı');
        col.suSupport = (col.suSupport || 0) + 0.5; CW.remember(s, col.owner, 'SU', 'intervention', -6, 'Moskova sömürgelerimizdeki isyancıları destekliyor');
        res = CW.ok(col.name + ' bağımsızlık hareketi destekleniyor.'); break;
      case 'release':
        if (c.suStatus !== 'satellite' && c.suStatus !== 'dependent') return CW.fail('Uydu ya da bağımlı statüde değil');
        Dp.applyStatus(s, cid, 'strategic', 'release'); res = CW.ok(c.name + ' tam egemenliğine kavuştu; stratejik ortak olarak kalıyor.'); break;
    }
    if (A.cost) s.econ.reserves -= A.cost * 50;
    return res;
  };

  // ---------- Egemenlik statüleri ----------
  Dp.STATUS = ['none', 'econ', 'strategic', 'ally', 'dependent', 'satellite', 'soviet'];
  // V0.3.1: statü değerlendirmesi gerekçeleriyle. Herkes Birliğe katılabilir ama zorluk gerçekçi:
  // büyük ve ulusal gururu güçlü devletler (Çin, Hindistan, Yugoslavya) neredeyse hiç; yeni kurulan rejimler birkaç yıl beklemeden olmaz;
  // basamak atlamak mümkün ama pahalı; mevcut statü yeniyse karşı taraf acele etmez.
  Dp.RANK = { none: 0, econ: 1, strategic: 2, ally: 3, dependent: 4, satellite: 5, soviet: 6 };
  Dp.PRIDE = { CHN: 40, IND: 40, YUG: 30, FRA: 60, GBR: 60, BRD: 30, JPN: 30, EGY: 15, IDN: 15, TUR: 20, IRN: 10, POL: 30, HUN: 25, CSK: 20, DDR: 35, ROU: 20, ALB: 20, BGR: 5, PRK: 15, DRV: 20, CUB: 15, FIN: 30, AUT: 25 };
  Dp.sov = function (X) { return X && X.sov !== undefined ? X.sov : 0.5; }; // V0.9: egemenlik ekseni
  // Tarafsızlık askerî yükümlülüğü engeller, ekonomik ve diplomatik işbirliğini değil.
  Dp.neutral = function (c) { var n = c.flags && c.flags.neutral; return n === false ? false : n !== undefined && n !== null || ['CHE', 'FIN'].indexOf(c.id) >= 0; };
  Dp.milOrg = function (o) { return !!(o && ((o.ben && o.ben.defense) || ['NATO', 'WARSAW', 'SEATO', 'CENTO', 'ANZUS'].indexOf(o.id) >= 0)); };
  Dp.pactSide = function (s, o) {
    if (!Dp.milOrg(o)) return 0;
    if (o.id === 'WARSAW' || o.leader === 'SU') return 1;
    if (['NATO', 'SEATO', 'CENTO', 'ANZUS'].indexOf(o.id) >= 0 || o.leader === 'USA') return -1;
    var c = s.countries[o.leader]; if (!c) return 0;
    if (['ally', 'dependent', 'satellite'].indexOf(c.suStatus) >= 0 || CW.isMember(s, 'WARSAW', c.id)) return 1;
    return ['NATO', 'SEATO', 'CENTO', 'ANZUS'].some(function (id) { return CW.isMember(s, id, c.id); }) ? -1 : 0;
  };
  // V0.10: anlaşmayla gelen tarafsızlık anlaşmanın süresi kadardır; süresiz anlaşmada ve Avusturya Devlet Antlaşması'nda kalıcıdır.
  Dp.startNeutral = function (s, t, F) {
    var N = CW.TUNE.dip.neut, west = Dp.westPacts(s, F.id), renew = Dp.neutral(F), perm = !t.months || (F.id === 'AUT' && s.flags.austriaFree !== undefined);
    if (!renew || F.flags.neutral === undefined || F.flags.neutral === false) F.flags.neutral = s.t;
    if (perm) { delete F.flags.neutralTr; delete F.flags.neutralEnd; } else { F.flags.neutralTr = t.id; F.flags.neutralEnd = t.start + t.months; }
    if (!renew) F.flags.neutralBy = s.t; // bağ birikiminin başlangıcı
    Dp.enforceNeutrality(s, F);
    if (west.length) CW.hist(s, F.name + ' tarafsızlığını ilan ederek Batı paktından ayrıldı (' + west.map(function (o) { return o.name; }).join(', ') + ').', 3, 'diplomacy'); // V0.10.1: Tarih'te görünsün
    if (!west.length || !Dp.hasSU(t)) return;
    CW.tens(s, N.tens); s.us.hawk = Math.min(0.9, s.us.hawk + N.hawk); CW.remember(s, 'USA', 'SU', 'threat', N.usMem, F.name + ' Moskova ile anlaşıp Batı paktından ayrıldı');
    west.forEach(function (o) { if (o.active) { o.cohOff = CW.clamp((o.cohOff || 0) + N.coh, -0.4, 0.2); o.cohesion = CW.clamp(o.cohesion + N.coh, 0, 1); } });
    CW.note(s, 'diplomacy', F.name + ' Batı paktından ayrıldı', 'Tarafsızlık ' + (perm ? 'süresizdir' : CW.dateStr(F.flags.neutralEnd) + ' tarihinde biter') + '. Washington sertleşti: gerilim +' + N.tens + '.', 'country:' + F.id);
  };
  Dp.endNeutral = function (s, t) {
    t.clauses.forEach(function (c) {
      var F = c.type === 'neutrality' && s.countries[c.from]; if (!F || !F.flags || F.flags.neutralTr !== t.id) return;
      Dp.freeNeutral(F, s.t); if (!F.alive) return;
      CW.hist(s, 'Tarafsızlık yükümlülüğü sona erdi: ' + F.name + '.', 2, 'diplomacy');
      CW.note(s, 'diplomacy', F.name + ' artık tarafsız değil', 'Moskova ile ittifak kurabilir ya da Batı paktına dönebilir; güven belirleyecek.', 'country:' + F.id);
    });
  };
  Dp.freeNeutral = function (F, t) { delete F.flags.neutral; delete F.flags.neutralTr; delete F.flags.neutralEnd; F.flags.neutralFree = t; };
  // Süreli tarafsızlıktan Moskova ile ittifaka erken geçiş: engel varsa nedeni, yoksa null
  Dp.neutralAllyWhy = function (s, c) {
    var N = CW.TUNE.dip.neut, f = c.flags || {}, r = s.rel[c.id]; if (f.neutralTr === undefined) return c.name + ' tarafsızlık yükümlülüğü taşıyor';
    var age = s.t - (f.neutralBy === undefined ? s.t : f.neutralBy), tr = r ? r.SU.trust : 0;
    return age >= N.allyAge && tr >= N.allyTrust ? null : c.name + ' ' + CW.dateStr(f.neutralEnd) + ' tarihine kadar tarafsız. Erken ittifak için en az ' + N.allyAge + ' ay tarafsızlık (şu an ' + age + ') ve ' + N.allyTrust + ' güven (şu an ' + CW.fmt(tr) + ') gerekli';
  };
  // Tarafsızlık yıllarında kurulan bağ: bittikten sonra da bir süre ortaklığı kolaylaştırır
  Dp.neutralBond = function (s, c) {
    var N = CW.TUNE.dip.neut, f = c.flags || {}; if (f.neutralBy === undefined) return 0;
    if (f.neutralFree !== undefined && s.t - f.neutralFree > N.bondKeep) return 0;
    return CW.clamp(((f.neutralFree !== undefined ? f.neutralFree : s.t) - f.neutralBy) / 12 * N.bondYr, 0, N.bondMax);
  };
  Dp.enforceNeutrality = function (s, c) {
    var changed = false;
    if (!c || !c.alive || !Dp.neutral(c)) return false;
    if (Dp.RANK[c.suStatus] >= 3 && c.suStatus !== 'soviet') { if (CW.Needs) CW.Needs.mark(s, c, 'tarafsızlığını ilan etti'); c.suStatus = 'strategic'; c.flags.stSince = s.t; changed = true; }
    Object.keys(s.orgs).forEach(function (oid) {
      var o = s.orgs[oid]; if (!o.active || o.members.indexOf(c.id) < 0) return;
      if (Dp.milOrg(o) || Dp.orgRule(s, oid, c.id)) { Dp.leaveOrg(s, oid, c.id, true); changed = true; }
    });
    s.treaties.forEach(function (t) { if (t.status !== 'active') return; var touched = false;
      t.clauses.forEach(function (cl) { if (!cl.broken && cl.from === c.id && (cl.type === 'base' || cl.type === 'security_guarantee')) { cl.broken = true; cl.live = false; Dp.closeRight(s, cl); touched = true; changed = true; } });
      if (touched && t.clauses.every(function (cl) { return cl.broken; })) Dp.endTreaty(s, t, 'cancelled');
    });
    if ((c.bases || []).some(function (id) { return id !== c.id; })) { c.bases = c.bases.filter(function (id) { return id === c.id; }); changed = true; }
    return changed;
  };
  Dp.statusVeto = function (s, cid, st) {
    var c = s.countries[cid]; if (!c || !c.alive || s.colonies[cid] || /^(INS|REB|MUJ)_/.test(cid)) return 'Bağımsız devlet gerekli';
    // V0.10.3.1: Moskova'ya güvenmeyen ülke stratejik ortak olmaz; derin ticaret bunu telafi etmez. Yalnız yükselirken bakılır: kurulmuş statü düşmez, ittifakın koşulları aynı kalır
    if (st === 'strategic' && (Dp.RANK[c.suStatus] || 0) < Dp.RANK.strategic && s.rel[cid] && s.rel[cid].SU.trust < 0) return c.name + ' Moskova\'ya güvenmiyor (güven ' + CW.fmt(Math.min(-0.1, s.rel[cid].SU.trust), 1) + '): stratejik ortaklık için güven en az 0 olmalı';
    if ((Dp.RANK[st] || 0) < 3 || (Dp.RANK[st] || 0) <= (Dp.RANK[c.suStatus] || 0)) return null;
    if (Dp.neutral(c)) { var nw = Dp.neutralAllyWhy(s, c); if (nw) return nw; if (st !== 'ally') return c.name + ' tarafsız: önce ittifak kurulmalı'; }
    if (Object.values(s.orgs).some(function (o) { return o.active && Dp.pactSide(s, o) < 0 && o.members.indexOf(cid) >= 0; })) return 'Mevcut Batı savunma paktı ile çelişiyor';
    return null;
  };
  // V0.9.7: Moskova ile ilişkinin derinliği — yürürlükteki anlaşmalar (düzeyleriyle), ekonomik bağımlılık, ortak tehdit, iş birliği hafızası
  Dp.DEPTH_NEED = { strategic: 8, ally: 16 };
  Dp.DEPTH_W = { trade: 3, clearing: 2, credit: 2, aid: 2, tech: 3, mil_aid: 3, arms: 2, nonaggression: 3, security_guarantee: 4, cultural: 1, port: 2, base: 3, support: 1 };
  // V0.10.1: aynı türden madde ülke başına bir kez, en yüksek düzeyiyle sayılır (aynı ticaret anlaşmasını yinelemek bağı derinleştirmez)
  // extra: henüz imzalanmamış maddeler (tahmin için)
  Dp.depth = function (s, xid, extra) {
    var X = s.countries[xid], r = s.rel[xid], parts = [];
    var best = {}; s.treaties.forEach(function (t) { if (t.status !== 'active' || t.parties.indexOf('SU') < 0 || t.parties.indexOf(xid) < 0) return; t.clauses.forEach(function (k) { if (!k.live && k.live !== undefined) return; var inv = [k.from, k.to]; if (inv.indexOf(xid) < 0 || inv.indexOf('SU') < 0) return; /* yalnız SSCB ile bu ülke arasındaki maddeler */ best[k.type] = Math.max(best[k.type] || 0, (Dp.DEPTH_W[k.type] || 1) * (k.type === 'trade' ? (k.lvl || 1) : 1)); }); });
    (extra || []).forEach(function (k) { if ([k.from, k.to].indexOf(xid) >= 0 && [k.from, k.to].indexOf('SU') >= 0) best[k.type] = Math.max(best[k.type] || 0, (Dp.DEPTH_W[k.type] || 1) * (k.type === 'trade' ? (k.lvl || 1) : 1)); });
    var tr = CW.sum(Object.keys(best), function (k) { return best[k]; });
    parts.push(['anlaşmalar', Math.min(14, tr)]);
    parts.push(['ekonomik bağ', Math.min(8, (X.dep || 0) / 5)]);
    var th = r && r.USA ? r.USA.threat : 0; parts.push(['ortak tehdit', Math.min(6, Math.max(0, th) / 6)]);
    var mem = CW.sum(s.memory.filter(function (m) { return m.a === xid && m.b === 'SU' && m.mag > 0; }), function (m) { return m.mag * CW.Memory.weight(s, m); });
    parts.push(['iş birliği hafızası', Math.min(6, mem / 4)]);
    var v = CW.sum(parts, function (p) { return p[1]; }), weak = parts.slice().sort(function (a, b) { return a[1] - b[1]; })[0];
    return { v: v, parts: parts, by: best, top: 'en zayıf bağ: ' + weak[0] };
  };
  // V0.11.1: derinliğin dökümü. rows: [ad, puan, tavan]; by: [madde, puan]; miss: eksik madde ve getireceği puan
  Dp.DEPTH_MAX = { 'anlaşmalar': 14, 'ekonomik bağ': 8, 'ortak tehdit': 6, 'iş birliği hafızası': 6 };
  Dp.depthView = function (s, xid) {
    var d = Dp.depth(s, xid), c = s.countries[xid], r = Dp.RANK[c.suStatus] || 0, st = r < 2 ? 'strategic' : r < 3 ? 'ally' : null, nm = function (k) { return (Dp.TYPES[k] || k).toLocaleLowerCase('tr'); };
    var tot = CW.sum(Object.keys(d.by), function (k) { return d.by[k]; }), room = Math.max(0, 14 - tot), lv = Math.round((d.by.trade || 0) / 3), miss = [];
    if (room > 0) { if (lv < 3) miss.push(['ticaret düzeyi ' + lv + ' yerine 3', 9 - lv * 3]); ['mil_aid', 'tech', 'nonaggression', 'security_guarantee', 'base', 'clearing', 'credit', 'aid', 'cultural'].forEach(function (k) { if (!d.by[k] && !(CW.isMember(s, 'NATO', xid) && ['mil_aid', 'security_guarantee', 'base'].indexOf(k) >= 0)) miss.push([nm(k), Dp.DEPTH_W[k]]); }); }
    return { v: d.v, st: st, need: st ? Dp.DEPTH_NEED[st] : null, rows: d.parts.map(function (p) { return [p[0], p[1], Dp.DEPTH_MAX[p[0]]]; }), by: Object.keys(d.by).sort(function (a, b) { return d.by[b] - d.by[a]; }).map(function (k) { return [nm(k) + (k === 'trade' ? ' (düzey ' + lv + ')' : ''), d.by[k]]; }), room: room, miss: miss.map(function (m) { return [m[0], Math.min(room, m[1])]; }).sort(function (a, b) { return b[1] - a[1]; }) };
  };
  // V0.9.7: bağları derinleşen ülke üst basamağı kendisi önerir (her ülkeye en çok iki yılda bir bildirim)
  Dp.NEXT = { econ: 'strategic', strategic: 'ally' };
  Dp.initiativeMonth = function (s) {
    if (s.t % 6 !== 0) return;
    Object.values(s.countries).forEach(function (c) {
      var nx = Dp.NEXT[c.suStatus]; if (!nx || !c.alive || !s.rel[c.id]) return;
      c.flags = c.flags || {}; if (c.flags.initT !== undefined && s.t - c.flags.initT < 24) return;
      if (Dp.statusVeto(s, c.id, nx) || Dp.statusTotal(s, c.id, nx) < 8 || CW.Needs && CW.Needs.needy(s, c.id)) return; // V0.11.2: muhtaç ülke toplu dosyayla başvurur
      var na = CW.Needs ? CW.Needs.ask(s, c.id, nx) : null;
      c.flags.initT = s.t;
      CW.note(s, 'diplomacy', c.name + ' daha yakın ilişki istiyor', c.name + ' Moskova ile bağlarının ' + (nx === 'strategic' ? 'stratejik ortaklığa' : 'ittifaka') + ' taşınmasını öneriyor. ' + (na ? 'Karşılığında istediği: ' + na.txt + '. ' : '') + 'Ülke dosyasından tek tıkla teklif edebilirsiniz.', 'country:' + c.id);
    });
  };
  // extra: aynı taslaktaki maddeler; yalnız stratejik ortaklığın derinliğine sayılır, ittifak kurulmuş bağ ister
  // Amerika kıtası: Washington'la köprüleri henüz atmamış ülke ittifaktan çekinir; ittifak kurulursa ABD krizle karşılık verir. Ambargo altındaki ülke (Küba gibi) zaten kopmuştur.
  Dp.backyard = function (s, id) { var c = s.countries[id]; return !!c && c.region === 'americas' && id !== 'USA' && !(c.flags || {}).embargo_USA; };
  Dp.backyardReact = function (s, id) {
    var c = s.countries[id], n = CW.cname(s, id); s.us.hawk = Math.min(0.8, s.us.hawk + 0.05);
    if (s.crisis || s.flags.backyard !== undefined && s.t - s.flags.backyard < CW.TUNE.dip.yardGap) { Dp.yardEmbargo(s, id); return; }
    s.flags.backyard = s.t; CW.Military.crisisCheck(s, 'backyard_' + id);
  };
  Dp.yardEmbargo = function (s, id) {
    var c = s.countries[id]; if (!c || !c.alive) return; c.flags = c.flags || {}; if (c.flags.embargo_USA) return; c.flags.embargo_USA = true; CW.remember(s, id, 'USA', 'threat', -20, 'Moskova ile ittifakımıza ABD ambargosu'); CW.tens(s, 6);
    CW.hist(s, 'ABD, Moskova ile ittifak kuran ' + CW.cname(s, id) + ' ülkesine ambargo koydu.', 2, 'diplomacy'); CW.note(s, 'diplomacy', 'Washington ambargo koydu: ' + CW.cname(s, id), 'Moskova ile askerî ittifakına karşılık. Ülke artık pazar ve kredi için bize yaslanır; gerilim arttı.', 'country:' + id);
  };
  Dp.statusParts = function (s, xid, st, noGlobal, extra) {
    var X = s.countries[xid], r = s.rel[xid].SU, nato = CW.isMember(s, 'NATO', xid), cur = X.suStatus || 'none', p = [];
    var add = function (t, v) { if (Math.abs(v) >= 0.5) p.push([t, v]); };
    var veto = Dp.statusVeto(s, xid, st); if (veto) return [[veto, -1000]];
    if (st === 'none') add('Bağımsızlık', 5);
    else if (st === 'econ') {
      add('Temel ilgi', 4); add('Ekonomik bağlar', r.econ / 5); add('Moskova\'ya güven', r.trust / 10);
      // V0.9 düzeltme: ekonomik ortaklık somut ekonomik ilişki ister; güvenmeyen ülke ve Batı ittifakı üyesi kolayca girmez
      var hasTr = s.treaties.some(function (t) { return t.status === 'active' && t.parties.indexOf('SU') >= 0 && t.parties.indexOf(xid) >= 0 && t.clauses.some(function (k) { return k.live && (k.type === 'trade' || k.type === 'clearing' || k.type === 'credit'); }); });
      if (!hasTr) add('Yürürlükte ticaret, takas ya da kredi anlaşması yok', -6);
      if (r.trust < -10) add('Moskova\'ya güvensizlik', (r.trust + 10) / 3);
      if (nato) add('NATO üyeliği: Washington\'ın tepkisi', CW.UsNeeds && CW.UsNeeds.loose(s, xid) ? -1 : -6);
    }
    else if (st === 'strategic') { add('Temel çekince', -5); add('Moskova\'ya güven', r.trust / 3); if (nato) add('NATO üyeliği', CW.UsNeeds && CW.UsNeeds.loose(s, xid) ? -8 : -25); }
    else if (st === 'ally') { add('İttifakın bedeli', -20); add('Bağımsız dış politika geleneği', -Math.max(0, Dp.sov(X) - 0.5) * 30); add('Moskova\'ya güven', r.trust / 2); add('ABD\'den tehdit algısı', s.rel[xid].USA.threat / 3); if (nato) add('NATO üyeliği', -50); if (X.gov !== 'communist') add('Sosyalist olmayan yönetim', -8); if (Dp.backyard(s, xid)) add('Washington\'ın tepkisinden çekiniyor', -CW.TUNE.dip.yardFear); }
    else if (st === 'dependent') { if (Dp.backyard(s, xid)) add('Washington\'ın tepkisinden çekiniyor', -CW.TUNE.dip.yardFear); add('Egemenlik kaybı', -(10 + 30 * Dp.sov(X))); add('Moskova\'ya güven', r.trust / 2); if (X.aidSU > 3) add('Sovyet yardımına bağımlılık', 10); add('Ekonomik büyüklük', -X.gdp / 10); }
    else if (st === 'satellite') { add('Egemenlik kaybı', -(30 + 60 * Dp.sov(X))); add('Moskova\'ya güven', r.trust / 2); add(X.gov === 'communist' ? 'Sosyalist yönetim' : 'Sosyalist olmayan yönetim', X.gov === 'communist' ? 10 : -30); if (cur === 'dependent') add('Zaten bağımlı müttefik', 10); }
    else if (st === 'soviet') { add('Devletin sona ermesi', -70); add('Moskova\'ya güven', r.trust * 0.5); add(X.gov === 'communist' ? 'Sosyalist yönetim' : 'Sosyalist olmayan yönetim', X.gov === 'communist' ? 15 : -50); add('Solun toplumsal desteği', X.left * 30); if (s.laws.federal >= 2) add('Gerçek federalizm (geniş özerklik)', 10); add('İç istikrar (bağımsız yaşayabilir)', -X.stab * 10); }
    else add('Geçersiz', -50);
    var up = (Dp.RANK[st] || 0) > (Dp.RANK[cur] || 0);
    // V0.9.7: alt basamaklarda (stratejik ortaklık, müttefiklik) engel takvim değil ilişkinin derinliğidir: somut bağlar kurulmadan
    // ülke yakınlaşmaz, bağlar derinleşince beklemeden yükselir. Bekleme yalnız egemenlik devreden basamaklarda (garnizon, kurumlar).
    if (up && (st === 'strategic' || st === 'ally')) { var dp = Dp.depth(s, xid, st === 'strategic' ? extra : null), need = Dp.DEPTH_NEED[st]; add('İlişkinin derinliği (' + CW.fmt(dp.v, 1) + '/' + need + '): ' + dp.top, CW.clamp((dp.v - need) * 0.9, -14, 8)); if (dp.v < need) return [['İlişkinin derinliği yetersiz (' + CW.fmt(dp.v, 1) + '/' + need + '; ' + dp.top + '): güven ve diğer koşullar bunu telafi etmez', -1000]]; } // V0.9.7.1: kesin koşul
    var since = X.flags && X.flags.stSince !== undefined ? s.t - X.flags.stSince : 999;
    if (up && Dp.RANK[st] >= 4 && (Dp.RANK[cur] || 0) >= 1 && since < 24) add('Mevcut statü henüz yerleşmedi (' + since + ' ay): garnizon ve kurumlar', -(24 - since));
    if (up && Dp.RANK[st] >= 4) {
      add('Büyük nüfus: egemenlikten kolay vazgeçmez', -Math.min(st === 'soviet' ? 50 : 35, X.pop / (st === 'soviet' ? 6 : 10)));
      if (Dp.PRIDE[xid]) add('Ulusal gurur ve kendi büyük güç hedefleri', -Dp.PRIDE[xid] * (st === 'soviet' ? 1 : st === 'satellite' ? 0.7 : 0.4));

      var age = X.govSince > 0 ? s.t - X.govSince : 999;
      if (age < 48) add('Yeni rejim henüz yerleşmedi (' + age + ' ay)', -(48 - age) * 0.6);
    }
    if (up && Dp.RANK[st] >= 2) { var skip = Dp.RANK[st] - Math.max(Dp.RANK[cur] || 0, 0) - 1; if (skip > 0) add('Ara basamaklar atlanıyor (' + skip + ')', -(Dp.RANK[st] === 2 ? 8 : 12) * skip); } // V0.9.7: ekonomik ortaklık atlanırsa da
    if (up && X.flags && X.flags.stLost !== undefined && s.t - X.flags.stLost < 24) add('Ortaklığı yakın zamanda bitirdi (' + (s.t - X.flags.stLost) + ' ay önce)', -(24 - (s.t - X.flags.stLost)) * 0.6);
    if (st === 'dependent' && up) add('Moskova\'ya bağımlılık düzeyi (' + Math.round(X.dep || 0) + '/40)', -Math.max(0, 40 - (X.dep || 0)) * 0.8); // V0.9 düzeltme: bağımlılığı düşük ülke bağımlı müttefik olmaz
    var gs = up && CW.Goals ? CW.Goals.status(s, xid, st) : null; if (gs) add('Kendi hedefleri: ' + CW.Goals.NAMES[gs.k].toLocaleLowerCase('tr'), gs.v); // V0.10
    if (up && (st === 'strategic' || st === 'ally')) add('Tarafsızlık döneminde kurulan bağ', Dp.neutralBond(s, X)); // V0.10
    if (up && CW.Needs && (st === 'econ' || st === 'strategic' || st === 'ally') && CW.Needs.needy(s, xid)) add('Bize muhtaç: ' + CW.Needs.why(s, xid), CW.Needs.val(s, xid) * CW.TUNE.needs.status); // V0.11.2
    if (CW.Influence) CW.Influence.statusExtra(s, xid, st, add);
    if (CW.Empire && up) CW.Empire.statusExtra(s, xid, st, cur, add);
    if (!noGlobal) Dp.globalMod(s, xid).parts.forEach(function (x) { add(x[0], x[1]); });
    return p;
  };
  Dp.statusValue = function (s, xid, st, extra) { return CW.sum(Dp.statusParts(s, xid, st, true, extra), function (x) { return x[1]; }); };
  Dp.statusTotal = function (s, xid, st) { return CW.sum(Dp.statusParts(s, xid, st), function (x) { return x[1]; }); };
  // V0.8.1: tahmini evet oranı ≠ kabul olasılığı. Sandıktan çıkan oy = tahmin ± kamuoyu hatası (σ 0,06); geçmesi için oyların yarısından fazlası gerekir.
  Dp.REF_SD = CW.TUNE.dip.refSD;
  Dp.refVote = function (s, yes) { return CW.clamp(yes + CW.gauss(s) * Dp.REF_SD, 0, 1); };
  Dp.refPass = function (yes) { var z = (yes - 0.5) / Dp.REF_SD; return 1 / (1 + Math.exp(-1.702 * z)); }; // normal dağılım yaklaşığı
  Dp.referendum = function (s, cid) {
    var X = s.countries[cid];
    return CW.clamp(0.35 + X.left * 0.4 + s.rel[cid].SU.trust / 300 - X.stab * 0.1 - (Dp.PRIDE[cid] || 0) / 150 - Math.min(0.25, X.pop / 800) - (CW.Empire ? CW.Empire.refPenalty(s, cid) : 0), 0, 0.95);
  };
  Dp.applyStatus = function (s, cid, st, how, quiet) {
    var X = s.countries[cid], old = X.suStatus, yard = (st === 'ally' || st === 'dependent') && (Dp.RANK[old] || 0) < 3 && Dp.backyard(s, cid); X.suStatus = st; X.flags = X.flags || {}; X.flags.stSince = s.t;
    if (st === 'ally' && X.flags.neutralTr !== undefined) { // V0.10: ittifak süreli tarafsızlığı bitirir
      var nt = X.flags.neutralTr; Dp.freeNeutral(X, s.t);
      s.treaties.forEach(function (t) { if (t.id === nt) t.clauses.forEach(function (c) { if (c.type === 'neutrality' && c.from === cid) { c.broken = true; c.live = false; c.reason = 'Moskova ile ittifak kurulunca sona erdi'; } }); });
      CW.hist(s, X.name + ' tarafsızlığı bırakıp Moskova ile ittifak kurdu.', 2, 'diplomacy');
    }
    if (st === 'soviet') { Dp.joinUnion(s, cid, how === 'annex' ? 'annex' : 'voluntary'); return; }
    if (old === 'satellite' && st !== 'satellite') { CW.remember(s, cid, 'SU', 'treaty', 20, 'Moskova egemenliğimizi iade etti'); s.culture.soft += 3; CW.hist(s, X.name + ' uydu statüsünden çıktı.', 2, 'diplomacy'); }
    if (st === 'satellite' && old !== 'satellite') { CW.remember(s, cid, 'SU', 'occupation', -12, 'Moskova denetimi'); }
    if (st === 'ally') { CW.tens(s, 2); CW.remember(s, 'USA', 'SU', 'threat', -3, X.name + ' Moskova ile ittifak kurdu'); }
    if (!quiet) CW.note(s, 'diplomacy', X.name + ': yeni statü — ' + CW.World.statusName(st), '', 'country:' + cid);
    if (yard) Dp.backyardReact(s, cid);
  };
  Dp.joinUnion = function (s, cid, how) {
    var X = s.countries[cid];
    var lk = CW.Empire ? CW.Empire.link(s, cid) : 'near', far = lk === 'far' ? CW.Empire.farJoin(s, cid) : null; CW.Politics.addRepublic(s, cid, how); if (lk !== 'near' && s.reps[cid]) s.reps[cid].link = lk;
    X.terr.forEach(function (t) { s.terr[t] = 'SU'; s.countries.SU.terr.push(t); });
    X.alive = false; X.suStatus = 'soviet'; X.terr = []; CW.countryGone(s, X.id); if (CW.Land) CW.Land.follow(s, cid, 'SU', cid);
    Object.values(s.orgs).forEach(function (o) { o.members = o.members.filter(function (m) { return m !== cid; }); });
    s.wars.forEach(function (w) { ['a', 'b'].forEach(function (k) { w[k] = w[k].map(function (x) { return x === cid ? 'SU' : x; }); }); });
    var vol = how === 'voluntary';
    Object.keys(s.rel).forEach(function (o) { if (s.countries[o] && s.countries[o].alive && o !== cid) CW.remember(s, o, 'SU', vol ? 'integration' : 'annex', vol ? -3 : -25, X.name + (vol ? ' gönüllü olarak SSCB\'ye katıldı' : ' SSCB tarafından ilhak edildi')); });
    CW.tens(s, vol ? 3 : 10);
    CW.hist(s, X.name + (vol ? ' halkoylamasıyla Sovyetler Birliği\'ne katıldı.' : ' Sovyetler Birliği\'ne ilhak edildi.'), 3, 'diplomacy');
    CW.news(s, X.name + (vol ? ' SSCB\'ye katıldı' : ' ilhak edildi'), { su: vol ? 'Kardeş halk özgür iradesiyle Sovyet ailesine katıldı.' : 'Sovyet birlikleri düzeni yeniden sağladı.', west: vol ? 'Moskova\'nın sınırları genişliyor; Batı başkentlerinde kaygı.' : 'Uluslararası hukukun açık ihlali: ilhak kınanıyor.', nam: 'Egemenlik ilkesi tartışma konusu.' }, 3);
    if (far) far();
  };
  // quiet: emir (CW.Orders) sonucu tek bildirimde topladığı için ayrı bildirim yazılmaz
  Dp.proposeStatus = function (s, cid, st, quiet) {
    var X = s.countries[cid]; if (!X || !X.alive || cid === 'USA') return CW.fail('Geçersiz');
    if (Dp.STATUS.indexOf(st) < 0) return CW.fail('Geçersiz statü');
    if (X.suStatus === st) return CW.fail('Zaten bu statüde');
    var veto = Dp.statusVeto(s, cid, st); if (veto) return CW.fail(veto);
    var rk = 'stRej_' + st; X.flags = X.flags || {};
    if (X.flags[rk] && s.t - X.flags[rk] < 6) return CW.fail(X.name + ' bu teklifi ' + (s.t - X.flags[rk]) + ' ay önce reddetti; koşullar değişmeden yeniden görüşmeye yanaşmıyor.');
    if (st === 'satellite' && X.gov !== 'communist') return CW.fail('Uydu ilişkisi yalnızca sosyalist yönetimlerle mümkün; aksi askerî müdahale gerektirir');
    if (st === 'soviet' && X.gov !== 'communist') return CW.fail('Birliğe katılım için sosyalist yönetim ve halk desteği gerekir');
    if (st === 'soviet' && CW.year(s.t) < 1956) return CW.fail('Stalin sonrası liderlik mücadelesi sürerken Prezidyum Birliğin genişlemesini gündemine almıyor (1956\'dan önce mümkün değil).');
    var v = Dp.statusTotal(s, cid, st);
    if (v < 0) { X.flags[rk] = s.t; CW.remember(s, cid, 'SU', 'snub', -3, 'Moskova\'nın statü teklifini reddettik'); return CW.fail(X.name + ' teklifi reddetti (değerlendirme ' + CW.fmt(v) + ').'); }
    if (st === 'soviet') {
      var yes = Dp.referendum(s, cid);
      if (X.flags.refFail && s.t - X.flags.refFail < 36) return CW.fail(CW.ek(X.name, 'de') + ' halkoylaması ' + (s.t - X.flags.refFail) + ' ay önce reddedildi; yeni bir oylama için en az 3 yıl geçmeli.');
      var vote = Dp.refVote(s, yes);
      if (vote <= 0.5) { X.flags.refFail = s.t; X.flags[rk] = s.t; s.rel[cid].SU.trust = CW.clamp(s.rel[cid].SU.trust - 6, -100, 100); X.stab = Math.max(0.05, X.stab - 0.05); CW.remember(s, cid, 'SU', 'snub', -6, 'Birliğe katılım halkoylamasında reddedildi'); CW.hist(s, CW.ek(X.name, 'de') + ' SSCB\'ye katılım halkoylamasında reddedildi (%' + CW.fmt(vote * 100) + ' evet).', 2, 'diplomacy'); return CW.fail('Halkoylaması reddetti (%' + CW.fmt(vote * 100) + ' evet; tahmin %' + CW.fmt(yes * 100) + '). Yeni oylama en erken 3 yıl sonra.'); }
      CW.hist(s, X.name + ' halkoylamasında SSCB\'ye katılımı kabul etti (%' + CW.fmt(vote * 100) + ' evet).', 2, 'diplomacy');
    }
    var na = CW.Needs ? CW.Needs.ask(s, cid, st) : null; if (na) return CW.fail(X.name + ' karşılığında bir şey istiyor: ' + na.txt); // V0.11.2: cezası yok
    Dp.applyStatus(s, cid, st, 'voluntary', quiet); if (CW.Conseq) CW.Conseq.blocStep(s);
    return CW.ok(X.name + ' ile yeni statü: ' + CW.World.statusName(st));
  };

  // ---------- Uluslararası kuruluşlar ----------
  // V0.4: kuruluşların coğrafi ve blok koşulları
  Dp.ORG_RULE = {
    WARSAW: function (X) { return X.region === 'europe' && (X.gov === 'communist' || ['satellite', 'dependent'].indexOf(X.suStatus) >= 0) ? null : 'Varşova Paktı yalnızca Avrupa\'daki sosyalist ve Moskova\'ya bağlı devletler içindir'; },
    NATO: function (X) { return X.region === 'europe' || X.id === 'USA' || X.id === 'CAN' || X.id === 'TUR' ? null : 'NATO Kuzey Atlantik ülkeleriyle sınırlı'; },
    SEATO: function (X) { return (['asia', 'oceania'].indexOf(X.region) >= 0 || ['USA', 'GBR', 'FRA'].indexOf(X.id) >= 0) && X.gov !== 'communist' && !X.flags.newState && ['IND', 'IDN', 'MMR', 'NPL', 'BTN', 'AFG', 'LKA', 'KHM', 'LAO', 'JPN', 'KOR', 'TWN', 'CHN', 'MNG', 'PRK'].indexOf(X.id) < 0 ? null : 'SEATO\'ya bu ülke katılmaz'; },
    CENTO: function (X) { return X.region === 'mideast' || X.id === 'PAK' || X.id === 'GBR' ? null : 'CENTO Orta Doğu ile sınırlı'; },
    ANZUS: function (X) { return ['USA', 'AUS', 'NZL'].indexOf(X.id) >= 0 ? null : 'ANZUS üç ülkeyle sınırlı'; },
    OAS: function (X) { return X.region === 'americas' ? null : 'Amerika kıtası örgütü'; },
    OAU: function (X) { return X.region === 'africa' ? null : 'Afrika örgütü'; },
    ARAB: function (X) { return X.region === 'mideast' || ['EGY', 'LBY', 'SDN', 'MAR', 'TUN', 'DZA', 'MRT', 'SOM', 'DJI'].indexOf(X.id) >= 0 ? (['ISR', 'IRN', 'TUR'].indexOf(X.id) < 0 ? null : 'Arap Birliği yalnızca Arap devletleri') : 'Arap Birliği yalnızca Arap devletleri'; },
    ASEAN: function (X) { return ['THA', 'PHL', 'IDN', 'MYS', 'SGP', 'BRN', 'VNS', 'MMR', 'KHM', 'LAO'].indexOf(X.id) >= 0 ? null : 'Güneydoğu Asya örgütü'; },
    COMINFORM: function (X) { return X.gov === 'communist' ? null : 'Kominform yalnızca iktidardaki komünist partileri kapsar'; },
    COMECON: function (X) { return X.gov === 'communist' || ['econ', 'strategic', 'ally', 'dependent', 'satellite'].indexOf(X.suStatus) >= 0 ? null : 'COMECON sosyalist ve Moskova\'ya bağlı ekonomiler içindir'; },
    NAM: function (X, s) { return ['NATO', 'WARSAW', 'SEATO', 'CENTO', 'ANZUS'].some(function (k) { return s && CW.isMember(s, k, X.id); }) || ['ally', 'dependent', 'satellite'].indexOf(X.suStatus) >= 0 ? 'Bağlantısızlar Hareketi askerî blok üyelerini kabul etmez' : null; },
    EEC: function (X) { return X.region === 'europe' && X.gov === 'democracy' ? null : 'Avrupa demokrasileriyle sınırlı'; },
    ECSC: function (X) { return X.region === 'europe' && X.gov === 'democracy' ? null : 'Avrupa demokrasileriyle sınırlı'; }
  };
  Dp.orgRule = function (s, oid, xid) { var X = s.countries[xid], f = Dp.ORG_RULE[oid]; return X && f ? f(X, s) : null; };
  Dp.orgUtility = function (s, xid, o) {
    if (!o) return -50; var X = s.countries[xid]; if (!X) return -50;
    if (Dp.orgRule(s, o.id, xid)) return -100;
    var need = Dp.need(X), v = 0, b = o.ben;
    if (b.customs) v += 4 + 4 * need; if (b.clearing) v += 2 + 8 * need - (CW.isMember(s, 'BW', xid) ? 5 : 0); if (b.bank) v += 4 + 6 * need; if (b.devfund) v += 8 * need; if (b.science) v += 3; if (b.culture) v += 1;
    if (b.cartel) v += 15;
    var lead = o.leader;
    if (lead === 'SU') v += CW.orient(s, xid) * 22 + s.rel[xid].SU.trust / 6 + (CW.Mach ? CW.Mach.bond(s, xid) * CW.TUNE.mach.org : 0);
    if (lead === 'USA') v += -CW.orient(s, xid) * 22 + s.rel[xid].USA.trust / 6;
    if (b.defense) {
      v += (lead === 'SU' ? s.rel[xid].USA.threat : lead ? s.rel[xid].SU.threat : 10) / 3;
      var opp = lead === 'SU' ? ['NATO', 'SEATO', 'CENTO', 'ANZUS'] : ['WARSAW'];
      if (opp.some(function (k) { return CW.isMember(s, k, xid); })) v -= 60;
      if (lead === 'SU' || lead === 'USA') v -= Math.max(0, Dp.sov(X) - 0.5) * 55; // V0.9: blok ittifakına girmeme egemenlik ekseninden (bağımsız bölgesel savunma örgütleri hariç)
      else v += Math.max(0, Dp.sov(X) - 0.5) * 20;
    }
    if (o.id === 'NAM') v = 10 - Math.abs(CW.orient(s, xid)) * 40 - (CW.inBloc(s, xid) ? 30 : 0);
    if (o.id === 'EEC') v = X.region === 'europe' && CW.orient(s, xid) < -0.2 ? 20 : -20;
    if (o.id === 'OPEC') v = ['SAU', 'IRN', 'IRQ', 'KWT', 'VEN', 'LBY', 'DZA', 'NGA', 'ARE', 'QAT', 'IDN'].indexOf(xid) >= 0 ? 25 : -50;
    if (o.id === 'OAU') v = X.region === 'africa' ? 25 : -50;
    if (o.id === 'ASEAN') v = ['THA', 'PHL', 'IDN', 'MYS'].indexOf(xid) >= 0 && CW.orient(s, xid) < 0.2 ? 15 : -50;
    if (X.suStatus === 'satellite' && lead === 'SU') v += 30;
    var REG = { NATO: ['europe'], ANZUS: ['oceania'], SEATO: ['asia', 'oceania'], CENTO: ['mideast', 'asia'], OAS: ['americas'], ARAB: ['mideast', 'africa'], WARSAW: ['europe', 'asia'] };
    if (REG[o.id] && REG[o.id].indexOf(X.region) < 0 && !(o.id === 'NATO' && (xid === 'CAN' || xid === 'TUR'))) v -= 60; // V0.9 düzeltme: Türkiye 1952'den beri NATO üyesi (kural listesiyle tutarlı)
    if (o.id === 'ARAB' && ['ISR', 'TUR', 'IRN', 'ETH'].indexOf(xid) >= 0) v -= 60;
    return v;
  };
  Dp.foundOrg = function (s, pid, leader, invite, custom) {
    var tpl = custom || D.potentialOrgs.filter(function (p) { return p.id === pid; })[0]; if (!tpl) return null;
    if (s.orgs[pid] && s.orgs[pid].active) return s.orgs[pid];
    var o = { id: pid, name: tpl.name, type: tpl.type, founded: CW.year(s.t), members: [], ben: CW.deep(tpl.ben || {}), leader: leader, cohesion: 0.6, note: tpl.note || '', hist: !custom, active: true, foundedT: s.t };
    var previous = s.orgs[pid]; s.orgs[pid] = o;
    var eligible = invite.filter(function (x, i) { return invite.indexOf(x) === i && s.countries[x] && s.countries[x].alive && !Dp.orgRule(s, pid, x) && !Dp.joinVeto(s, pid, x) && (x === leader || x === 'SU' || x === 'USA' || Dp.orgUtility(s, x, o) > 3); });
    if (eligible.length < 2) { if (previous) s.orgs[pid] = previous; else delete s.orgs[pid]; return null; }
    eligible.forEach(function (x) { Dp.joinOrg(s, pid, x, true); });
    CW.hist(s, o.name + ' kuruldu (' + o.members.map(function (m) { return CW.cname(s, m); }).join(', ') + ').', 2, 'diplomacy');
    CW.news(s, o.name + ' kuruldu', { su: leader === 'SU' ? 'Barış ve sosyalizm için yeni bir dayanışma örgütü.' : 'Emperyalist bloklaşma yeni bir adım attı: ' + o.name + '.', west: leader === 'SU' ? 'Moskova kendi bloğunu kurumsallaştırıyor.' : 'Özgür dünya ' + o.name + ' ile güçleniyor.', nam: 'Yeni kuruluş: ' + o.name + '.' }, 2);
    return o;
  };
  Dp.createOrg = function (s, spec) {
    if (!spec || !spec.name || !spec.type) return CW.fail('Kuruluş adı ve türü gerekli');
    var ben = {}; (spec.ben || []).forEach(function (b) { if (D.orgBenefits[b]) ben[b] = 1; });
    if (spec.type === 'military') ben.defense = 1;
    var inv = (spec.invite || []).filter(function (x) { return s.countries[x] && s.countries[x].alive && x !== 'SU'; });
    if (!inv.length) return CW.fail('En az bir ülke davet edilmeli');
    var oldUid = s.uid, id = spec.id || ('ORG' + CW.uid(s, ''));
    if (s.orgs[id] && s.orgs[id].active) return CW.fail('Bu kuruluş zaten var');
    var o = Dp.foundOrg(s, id, 'SU', ['SU'].concat(inv), { name: spec.name, type: spec.type, ben: ben, note: 'Moskova tarafından kuruldu' });
    if (!o) { if (oldUid === undefined) delete s.uid; else s.uid = oldUid; return CW.fail('Davet edilen ülkelerin hiçbiri katılmayı kabul etmedi.'); }
    if (spec.type === 'economic' && CW.Conseq) CW.Conseq.blocStep(s);
    var declined = inv.filter(function (x) { return o.members.indexOf(x) < 0; });
    return CW.ok(o.name + ' kuruldu. Üyeler: ' + o.members.map(function (m) { return CW.cname(s, m); }).join(', ') + (declined.length ? '. Reddedenler: ' + declined.map(function (m) { return CW.cname(s, m); }).join(', ') : ''));
  };
  // V0.9 düzeltme: katılımı engelleyen siyasi koşullar (kuruluş kurallarından ayrı; mevcut üyeyi çıkarmaz)
  Dp.joinVeto = function (s, oid, cid) {
    var X = s.countries[cid], o = s.orgs[oid]; if (!X || !o) return 'yok';
    var mil = Dp.milOrg(o), side = Dp.pactSide(s, o);
    var pending = Dp.pendingPactVeto && Dp.pendingPactVeto(s,oid,cid); if(pending)return pending;
    if (mil && cid === 'AUT' && s.flags.austriaFree === undefined) return 'Avusturya dört gücün işgali altında; askerî bloğa giremez';
    if (!X.alive || s.colonies[cid] || /^(INS|REB|MUJ)_/.test(cid)) return 'Bağımsız devlet gerekli';
    if (mil && Dp.neutral(X)) return X.name + ' tarafsızlığını ilan etti';
    if (mil && side < 0 && ['ally', 'dependent', 'satellite', 'soviet'].indexOf(X.suStatus) >= 0) return 'Sovyet askerî yükümlülükleriyle çelişiyor';
    if (mil && side && Object.values(s.orgs).some(function (z) { return z.active && z.id !== o.id && Dp.pactSide(s, z) === -side && z.members.indexOf(cid) >= 0; })) return 'Mevcut Batı savunma paktı ile çelişiyor';
    if (oid === 'NATO' && X.gov !== 'democracy') return 'Üye demokrasiler demokratik olmayan bir yönetimin katılımını veto ediyor';
    return null;
  };
  Dp.joinOrg = function (s, oid, cid, quiet, treaty) { var o = s.orgs[oid]; if (Dp.membership && !Dp.membership(s, oid, cid, treaty).canJoin) return; if (!o || !o.active || o.members.indexOf(cid) >= 0) return; if (Dp.orgRule && Dp.orgRule(s, oid, cid)) return; if (Dp.joinVeto(s, oid, cid)) return; if (CW.Ties && s.ties && o.members.length <= 25) CW.Ties.onEvent(s, 'org', o.members.concat([cid])); if (['NATO', 'WARSAW', 'SEATO', 'CENTO', 'ANZUS'].indexOf(oid) >= 0 && s.orgs.NAM) s.orgs.NAM.members = s.orgs.NAM.members.filter(function (m) { return m !== cid; }); o.members.push(cid); if (!quiet) { CW.hist(s, CW.cname(s, cid) + ' ' + CW.ek(o.name, 'e') + ' katıldı.', 1, 'diplomacy'); CW.news(s, CW.cname(s, cid) + ' ' + CW.ek(o.name, 'e') + ' katıldı', null, 1); } return true; };
  Dp.leaveOrg = function (s, oid, cid, quiet) {
    var o = s.orgs[oid]; if (!o || o.members.indexOf(cid) < 0) return;
    o.members = o.members.filter(function (m) { return m !== cid; });
    o.departures=o.departures||{};o.departures[cid]=(o.departures[cid]||0)+1;
    o.former = o.former || []; if (o.former.indexOf(cid) < 0) o.former.push(cid);
    if (!quiet) CW.hist(s, CW.cname(s, cid) + ' ' + CW.ek(o.name, 'den') + ' ayrıldı.', 2, 'diplomacy');
    CW.news(s, CW.cname(s, cid) + ' ' + CW.ek(o.name, 'den') + ' ayrıldı', null, 2);
    if (o.members.length < 2) Dp.dissolve(s, oid);
  };
  Dp.dissolve = function (s, oid) { var o = s.orgs[oid]; if (!o || !o.active) return; o.active = false; o.dissolved = s.t; CW.hist(s, o.name + ' dağıldı.', 2, 'diplomacy'); CW.news(s, o.name + ' dağıldı', null, 2); };
  Dp.inviteOrg = function (s, oid, cid) {
    var o = s.orgs[oid]; if (!o || !o.active || o.leader !== 'SU') return CW.fail('Yalnızca Moskova\'nın önderlik ettiği kuruluşlara davet edebilirsiniz');
    var membership = Dp.membership(s, oid, cid); if (!membership.canJoin) return CW.fail(membership.reason);
    var rule = Dp.orgRule(s, oid, cid) || Dp.joinVeto(s, oid, cid); if (rule) return CW.fail(rule);
    var u = Dp.orgUtility(s, cid, o);
    if (u > 3 && Dp.joinOrg(s, oid, cid)) return CW.ok(CW.cname(s, cid) + ' katıldı.');
    return CW.fail(CW.cname(s, cid) + ' daveti reddetti (fayda ' + CW.fmt(u) + ').');
  };
  // V0.11.1: kuruluş faydasının dökümü (Dp.orgUtility ile aynı hesap; testte eşitlenir). Yalnız Moskova'nın önderlik ettiği kuruluşlar için.
  Dp.orgWhy = function (s, xid, oid) {
    var o = s.orgs[oid], X = s.countries[xid], P = [], add = function (t, v) { if (v) P.push([t, v]); }; if (!o || !X) return { v: -50, parts: [], accept: false, why: 'Kuruluş ya da ülke yok' };
    var m = Dp.membership(s, oid, xid), rule = Dp.orgRule(s, oid, xid) || Dp.joinVeto(s, oid, xid); if (!m.canJoin || rule) return { v: -100, parts: [], accept: false, blocked: true, why: m.canJoin ? rule : m.reason };
    var need = Dp.need(X), b = o.ben, sov = Math.max(0, Dp.sov(X) - 0.5);
    if (b.customs) add('Gümrük birliği', 4 + 4 * need); if (b.clearing) { add('Dövizsiz takas', 2 + 8 * need); if (CW.isMember(s, 'BW', xid)) add('Dolar sistemine bağlılık', -5); } if (b.bank) add('Kalkınma bankası', 4 + 6 * need); if (b.devfund) add('Kalkınma fonu', 8 * need); if (b.science) add('Bilim programı', 3); if (b.culture) add('Kültür programı', 1); if (b.cartel) add('Fiyat birliği', 15);
    if (o.leader === 'SU') { var or = CW.orient(s, xid); add(or >= 0 ? 'Moskova\'ya yakın çizgi' : 'Batı\'ya yakın çizgi', or * 22); add(s.rel[xid].SU.trust >= 0 ? 'Moskova\'ya güven' : 'Moskova\'ya güvensizlik', s.rel[xid].SU.trust / 6); if (CW.Mach) add('Fabrikaları Sovyet makinesiyle çalışıyor', CW.Mach.bond(s, xid) * CW.TUNE.mach.org); }
    if (b.defense) { add('Tehdit algısı', s.rel[xid].USA.threat / 3); if (['NATO', 'SEATO', 'CENTO', 'ANZUS'].some(function (k) { return CW.isMember(s, k, xid); })) add('Batı savunma paktı üyeliği', -60); add('Bağımsızlığını koruma isteği', -sov * 55); }
    if (X.suStatus === 'satellite' && o.leader === 'SU') add('Moskova\'ya bağımlılık', 30); if (o.id === 'WARSAW' && ['europe', 'asia'].indexOf(X.region) < 0) add('Bölge dışı', -60);
    var v = CW.sum(P, function (p) { return p[1]; }), ac = v > 3, L = P.slice().sort(function (p, q) { return ac ? q[1] - p[1] : p[1] - q[1]; }).filter(function (p) { return ac ? p[1] > 0 : p[1] < 0; }).slice(0, 2);
    return { v: v, parts: P, accept: ac, why: L.length ? L.map(function (p) { return p[0] + ' ' + CW.sgn(p[1]); }).join(', ') : 'Kuruluşun ona sağladığı kazanç az' };
  };
  // Toplu davet: her ülke tek tek davetteki kuralla karar verir
  Dp.inviteMany = function (s, oid, ids) {
    var ok = [], no = []; (ids || []).forEach(function (id) { (Dp.inviteOrg(s, oid, id).ok ? ok : no).push(CW.cname(s, id)); });
    if (!ok.length) return CW.fail(no.length ? 'Davet edilenlerin hiçbiri katılmadı: ' + no.slice(0, 6).join(', ') : 'Davet edilecek ülke yok');
    return CW.ok(ok.length + ' ülke ' + CW.ek(s.orgs[oid].name, 'e') + ' katıldı: ' + ok.slice(0, 8).join(', ') + (ok.length > 8 ? ' ve ' + (ok.length - 8) + ' ülke' : '') + (no.length ? '. Katılmayan: ' + no.slice(0, 6).join(', ') : '') + '.', { joined: ok.length });
  };
  Dp.setBenefit = function (s, oid, b, on) {
    var o = s.orgs[oid]; if (!o || o.leader !== 'SU' || !o.active) return CW.fail('Yetkiniz yok'); if (!D.orgBenefits[b]) return CW.fail('Geçersiz');
    if (on) o.ben[b] = 1; else delete o.ben[b]; o.cohesion -= 0.05; CW.Economy.computeBudget(s); return CW.ok(o.name + ' amacı güncellendi.');
  };
  Dp.monthOrgs = function (s) {
    var yr = CW.year(s.t);
    Object.values(s.orgs).forEach(function (o) {
      if (!o.active) return;
      if (o.leader && o.leader !== 'SU' && o.leader !== 'USA' && !s.countries[o.leader]) o.leader = null;
      var us = o.members.filter(function (m) { return m !== 'SU' && m !== 'USA'; }).map(function (m) { return Dp.orgUtility(s, m, o); });
      var coh = CW.clamp(CW.clamp(us.length ? 0.5 + CW.sum(us) / us.length / 60 : 0.5, 0, 1) + (o.cohOff || 0), 0, 1); if (o.cohOff) o.cohOff *= 0.998;
      o.cohesion += (coh - o.cohesion) * 0.05;
      if (s.t % 3 === 0 && o.id !== 'UN') o.members.slice().forEach(function (m) {
        if (m === o.leader || m === 'SU' || m === 'USA') return;
        var X = s.countries[m]; if (!X || !X.alive) { o.members = o.members.filter(function (x) { return x !== m; }); return; }
        if (X.suStatus === 'satellite' && o.leader === 'SU') return;
        // V0.9 düzeltme: savunma paktından çıkış bir katılımdan daha zordur (yükümlülük, üsler, ordu bağları): eşik −30
        if (Dp.orgUtility(s, m, o) < (o.ben && o.ben.defense ? -30 : -15) && CW.chance(s, 0.2)) { Dp.leaveOrg(s, o.id, m); if (o.leader === 'SU') CW.note(s, 'diplomacy', CW.cname(s, m) + ' ' + CW.ek(o.name, 'den') + ' ayrıldı', '', 'orgs', true); }
      });
      if (o.cohesion < 0.12 && o.id !== 'UN' && s.t - (o.foundedT || -999) > 24) Dp.dissolve(s, o.id);
    });
    // Koşullara bağlı tarihsel kuruluşlar
    var nonal = Object.values(s.countries).filter(function (c) { return c.alive && c.id !== 'SU' && c.id !== 'USA' && Math.abs(CW.orient(s, c.id)) < 0.3 && !CW.inBloc(s, c.id) && c.gdp > 4; }).map(function (c) { return c.id; });
    if (!s.orgs.EEC && yr >= 1957 && s.orgs.ECSC && s.orgs.ECSC.active && CW.chance(s, 0.06)) Dp.foundOrg(s, 'EEC', null, s.orgs.ECSC.members.slice());
    if (!s.orgs.NAM && yr >= 1961 && nonal.length >= 6 && CW.chance(s, 0.05)) Dp.foundOrg(s, 'NAM', null, nonal);
    // V0.9: OPEC, ASEAN, SEATO, CENTO ve Batı Almanya'nın NATO üyeliği koşullu tarih kancalarıdır (sim/hooks.js)
    var africa = Object.values(s.countries).filter(function (c) { return c.alive && c.region === 'africa'; }).map(function (c) { return c.id; });
    if (!s.orgs.OAU && yr >= 1963 && africa.length >= 15 && CW.chance(s, 0.05)) Dp.foundOrg(s, 'OAU', null, africa);
    if (s.orgs.NAM && s.orgs.NAM.active && s.t % 12 === 0) nonal.forEach(function (x) { if (!CW.isMember(s, 'NAM', x) && Dp.orgUtility(s, x, s.orgs.NAM) > 3) Dp.joinOrg(s, 'NAM', x); });
  };

  // KALİBRASYON: kısa süreli güven düşüşü bağımlı ilişkiyi tek başına bitirmez.
  // Düşük güven ve bağımlılık bir yıl sürerse statü çözülür; fiilî garnizon bunu geciktirir.
  Dp.reviewDependency = function (s, c) {
    var st = c.suStatus, r = s.rel[c.id].SU, dep = c.dep || 0, f = c.flags || (c.flags = {});
    if (st !== 'dependent' && st !== 'satellite') { delete f.depBad; return; }
    var bad = (r.trust < -20 && dep < 40) || (r.trust < 15 && dep < 20) || (st === 'satellite' && c.gov !== 'communist');
    if (!bad || (f.garrison || 0) > s.t) { delete f.depBad; return; }
    if (f.depBad === undefined) f.depBad = s.t;
    if (s.t - f.depBad < 12) return;
    var next = r.trust < -25 ? 'none' : (c.suGuarantee && r.trust >= 10 ? 'ally' : 'strategic');
    if (CW.Needs) CW.Needs.mark(s, c, 'bir yıldır güven ve bağlılık zayıf: ' + CW.Needs.trustWhy(s, c.id), st);
    c.suStatus = next; f.stSince = s.t; f.stLost = s.t; delete f.depBad;
    // Ticaret işbirliği sürüyorsa bütün ekonomik anlaşmaları otomatik olarak feshetme.
    if (next !== 'none') f.stDropOk = true;
    ['WARSAW', 'COMECON'].forEach(function (oid) { if (CW.isMember(s, oid, c.id) && Dp.orgRule(s, oid, c.id)) Dp.leaveOrg(s, oid, c.id); });
    CW.hist(s, c.name + ' Moskova ile ' + CW.World.statusName(st) + ' ilişkisini sona erdirdi.', 2, 'diplomacy');
    CW.note(s, 'diplomacy', c.name + ': bağımlı ilişki çözülüyor', 'Uzun süredir güven ve bağlılık koşulları sağlanmıyor. Yeni statü: ' + CW.World.statusName(next) + '.', 'country:' + c.id, true);
  };

  // ---------- Ülke yapay zekâsı (her ülke 3 ayda bir karar verir) ----------
  Dp.countryAI = function (s) {
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || c.id === 'SU' || c.id === 'USA') return;
      if ((CW.hashStr(c.id) + s.t) % 3) return;
      // Kuruluşlara katılım
      Object.values(s.orgs).forEach(function (o) {
        if (!o.active || o.members.indexOf(c.id) >= 0 || o.id === 'UN' || o.leader === 'SU') return;
        if (o.leader === 'USA' && o.type === 'military' && !(CW.UsNeeds && CW.UsNeeds.away(s, c.id)) && Dp.orgUtility(s, c.id, o) > 18 && CW.chance(s, 0.08)) Dp.joinOrg(s, o.id, c.id);
      });
      if (c.flags.newState && !CW.isMember(s, 'BW', c.id) && CW.orient(s, c.id) < 0.3 && CW.chance(s, 0.2)) Dp.joinOrg(s, 'BW', c.id);
      // Bağımsız ticaret anlaşmaları (oyuncudan bağımsız)
      if (CW.chance(s, 0.03)) {
        var nb = CW.neighbors(s, c.id).filter(function (n) { return n !== 'SU' && s.countries[n] && s.countries[n].alive && (s.pairs[Dp.pk(n, c.id)] || 0) < 30; });
        if (nb.length) { var o2 = CW.pick(s, nb); c.g += 0.002; s.countries[o2].g += 0.002; if (CW.chance(s, 0.3)) CW.news(s, c.name + ' ile ' + s.countries[o2].name + ' ticaret anlaşması imzaladı', null, 1); }
      }
      // Bölgesel çatışmalar
      CW.Military.aiWar(s, c);
      // Bloktan uzaklaşma
      Dp.reviewDependency(s, c);
      if (CW.isMember(s, 'NATO', c.id) && s.rel[c.id].USA.trust < -20 && s.rel[c.id].SU.trust > 30 && CW.chance(s, 0.1)) Dp.leaveOrg(s, 'NATO', c.id);
      if (CW.isMember(s, 'WARSAW', c.id) && c.suStatus !== 'satellite' && s.rel[c.id].SU.trust < -25 && CW.chance(s, 0.1)) Dp.leaveOrg(s, 'WARSAW', c.id);
      if (c.suStatus === 'ally' && s.rel[c.id].SU.trust < -10 && CW.chance(s, 0.2)) { CW.Needs.mark(s, c, CW.Needs.trustWhy(s, c.id)); c.suStatus = 'none'; CW.note(s, 'diplomacy', c.name + ' Moskova ile ittifakı askıya aldı', 'Sebep: ' + c.flags.lostWhy.why + '.', 'country:' + c.id, true); }
      if (['econ', 'strategic'].indexOf(c.suStatus) >= 0 && s.rel[c.id].SU.trust < -25) { CW.Needs.mark(s, c, CW.Needs.trustWhy(s, c.id)); c.suStatus = 'none'; c.flags.stLost = s.t; }
    });
  };
  Dp.initPairs = function (s) {
    s.pairs = {};
    [['IND', 'PAK', 70], ['ISR', 'EGY', 75], ['ISR', 'SYR', 75], ['ISR', 'JOR', 60], ['ISR', 'IRQ', 50], ['GRC', 'TUR', 25], ['CHN', 'TWN', 90], ['PRK', 'KOR', 95], ['IRN', 'IRQ', 35], ['CHN', 'IND', 15], ['DDR', 'BRD', 60], ['YUG', 'ALB', 50], ['EGY', 'SAU', 20], ['ETH', 'SOM', 40], ['HND', 'SLV', 20], ['PER', 'ECU', 30], ['VEN', 'GUY', 20], ['MAR', 'DZA', 30], ['THA', 'KHM', 20], ['VNN', 'VNS', 60], ['AFG', 'PAK', 30], ['SYR', 'TUR', 25], ['CHN', 'SU', 0]]
      .forEach(function (p) { s.pairs[Dp.pk(p[0], p[1])] = p[2]; });
  };
})();
