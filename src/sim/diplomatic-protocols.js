// Konferanslar ve gizlilik mevcut Diplomacy motorunun taraf/madde sözleşmesini kullanır.
(function () {
  'use strict';
  var D = CW.Diplomacy, G = CW.Statesmanship;
  CW.Events.DEFS.treaty_breach = {id:'treaty_breach',cat:'diplomacy',critical:false,repeat:true,title:'Önemli diplomatik taahhüt ihlali',cond:function(){return false;},text:function(s,x){x=x||{};var t=s.treaties.filter(function(t){return t.id===x.treaty;})[0],c=t&&t.clauses[x.index];return t&&c&&D.hasSU(t)?t.name+': '+(c.reason||'Taahhüt yerine getirilmedi')+'. Karşılık, gelecekteki yardım ve ilişkileri etkileyebilir.':'Anlaşmanın durumu değişti; ayrıntılı bilgi mevcut değil.';},opts:function(s,x){
    x=x||{};var t=s.treaties.filter(function(t){return t.id===x.treaty;})[0],c=t&&t.clauses[x.index],out=[{t:'Kayda al ve anlaşma ekranından izle',eff:function(){}}];
    if(!t||!D.hasSU(t)||t.status!=='active'||!c||!c.broken)return out;
    [['protest','Protesto: ilişki maliyeti'],['explain','Açıklama iste'],['suspend','Gelecekteki Sovyet yardımını askıya al'],['waive','Üyeliği sürdürme yükümlülüğünden 12 ay feragat et'],['cancel','Anlaşmayı feshet: erken fesih maliyeti'],['sanction','Ekonomik yaptırım: ilişki maliyeti']].forEach(function(a){if(c.responses&&c.responses[a[0]]!==undefined)return;out.push({t:a[1],eff:function(s2){D.respond(s2,x.treaty,x.index,a[0]);}});});return out;
  }};
  G.usPlan = function (s) {
    var g = G.init(s), p = g.usPlan, pol = s.uspol || {}, P = CW.TUNE.protocol;
    if (p) p.goals.forEach(function (goal) {
      var c = s.countries[goal.country];
      goal.failed = !c || !c.alive;
      goal.progress = goal.failed ? 0 : Math.max(0, Math.min(1, (s.rel[c.id].USA.trust - goal.baseline) / P.planTrust));
      goal.signed = g.offers.filter(function (o) { return o.country === goal.country && o.start >= p.since && o.status === 'signed'; }).length;
      goal.refused = g.offers.filter(function (o) { return o.country === goal.country && o.start >= p.since && (o.status === 'declined' || o.status === 'unfunded'); }).length;
    });
    if (p && s.t < p.review && !p.goals.every(function (x) { return x.failed; })) return p;
    var pressure = (pol.hawkC || 0.5) - (pol.peace || 0) - (pol.syndrome || 0) - (s.us.weariness || 0);
    var candidates = Object.values(s.countries).map(function (c) {
      var prior = p && p.goals.filter(function (x) { return x.country === c.id; })[0], score = G.priority(s, c);
      if (score <= 0) return {country:c.id,score:-1e9};
      score += prior && !prior.failed && prior.refused < 2 ? P.planFocus : 0;
      if (CW.USGoals) score += CW.USGoals.focus(s, c); // V0.9.7: stratejik hedefler planı yönlendirir
      score += CW.World.atWar(s, c.id) ? pressure * P.planFocus : Math.max(0, c.gdp / Math.max(1, s.us.gdp)) * (1 + Math.max(0, s.us.deficit));
      return {country:c.id,score:score,kind:pressure > 0 && CW.World.atWar(s,c.id) ? 'security' : s.us.posture === 'detente' || pressure < 0 ? 'detente' : 'economic',baseline:s.rel[c.id].USA.trust,progress:0,signed:0,refused:0,failed:false};
    }).filter(function (x) { return x.score > 0; }).sort(function (a,b) { return b.score-a.score || a.country.localeCompare(b.country); });
    g.usPlan = {since:s.t,review:s.t+P.planMonths,president:s.us.pres,doctrine:s.us.posture,pressure:pressure,goals:candidates.slice(0,2)};
    return g.usPlan;
  };
  D.fullKnown = function(s,t){return !t.secret||D.hasSU(t)||!!t.revealed||!!t.intelSeen&&!Array.isArray(t.intelSeen.clauses);};
  D.clauseVisible = function(s,t,index){return D.fullKnown(s,t)||(t.revealedClauses||[]).indexOf(index)>=0||!!t.intelSeen&&Array.isArray(t.intelSeen.clauses)&&t.intelSeen.clauses.indexOf(index)>=0;};
  D.visible = function (s, t) { return D.fullKnown(s,t)||!!t.suspected||(t.revealedClauses||[]).length>0||!!t.intelSeen&&Array.isArray(t.intelSeen.clauses)&&t.intelSeen.clauses.length>0; };
  D.secrecyState = function(s,t){return !t.secret?'Açık anlaşma':t.revealed?'Tam ifşa':(t.revealedClauses||[]).length?'Kısmi ifşa':t.intelSeen?'İstihbarat raporu':t.suspected?'Varlığından şüphe ediliyor':(t.publicOutcomes||[]).length?'Kamuya açık sonuç; hükümler gizli':'Gizli anlaşma';};
  D.publicOutcome = function(s,t,c){
    if(!t.secret||!c.executed||c.broken||c.state==='failed'||['org_join','territory','neutrality','status'].indexOf(c.type)<0)return;
    var index=t.clauses.indexOf(c);t.publicOutcomes=t.publicOutcomes||[];
    if(!t.publicOutcomes.some(function(x){return x.index===index;}))t.publicOutcomes.push({index:index,t:s.t,type:c.type});
    // Kamu üyeliği zaten ortak siyasi haber yolundan duyurulur; gizli bedel/hükümler ifşa edilmez.
  };
  D.exposeTreaty = function (s, t, reason, indices) {
    if (!t.secret || t.revealed) return false;
    var partial=Array.isArray(indices),known=t.revealedClauses||[],fresh=partial?indices.filter(function(i){return typeof i==='number'&&Math.floor(i)===i&&i>=0&&i<t.clauses.length&&known.indexOf(i)<0;}):[];
    if(partial&&!fresh.length)return false;
    if(partial)t.revealedClauses=known.concat(fresh.filter(function(i,n){return fresh.indexOf(i)===n;}));else t.revealed = s.t + 1;
    t.leakReason = reason;
    CW.news(s, partial?'Gizli bir anlaşmanın bazı hükümleri açığa çıktı':'Gizli anlaşma açığa çıktı: ' + t.name, null, 2, 'diplomacy');
    CW.hist(s, partial?'Gizli bir anlaşmanın bazı hükümleri öğrenildi.':'Gizli anlaşma ortaya çıktı: ' + t.name + '. ' + reason, 2, 'diplomacy');
    if(t.exposurePenaltyApplied)return true;t.exposurePenaltyApplied=true;
    t.parties.forEach(function (p) { t.parties.forEach(function (q) { if (p !== q) CW.remember(s, p, q, 'violation', -CW.TUNE.protocol.leakTrust, partial?'Gizli taahhüdün kısmi ifşası':'Gizli taahhüdün ifşası: ' + t.name); }); });
    if (D.hasSU(t)) { G.init(s).credibility.SU = Math.max(0, G.reliability(s, 'SU') - CW.TUNE.protocol.leakCred); CW.note(s, 'diplomacy', 'Gizli taahhüt ifşa oldu', t.name + ': ' + reason + '. İlişkiler ve güvenilirlik etkilendi; anlaşma masasında yeniden müzakere edilebilir.', 'treaties'); }
    return true;
  };
  D.monthSecrets = function (s) {
    s.treaties.forEach(function (t) {
      if (!t.secret || t.status !== 'active' || t.revealed) return;
      t.clauses.forEach(function(c){D.publicOutcome(s,t,c);});
      // Yeni casus motoru yok: yalnız mevcut KGB rapor erişimi / mevcut CIA programı kullanılır.
      if (!D.hasSU(t) && !t.intelSeen && t.parties.some(function (id) { var snap = s.kgb && s.kgb.snap && s.kgb.snap[id]; return CW.Know.lvl(s, id) >= 3 && snap && snap.t >= t.start; })) { t.intelSeen = { t: s.t, confidence: 'yüksek', reason: 'Mevcut güçlü istasyonun güncel raporu' }; CW.note(s, 'intel', 'Gizli anlaşmaya ilişkin rapor', t.name + ' · yüksek güven, rapor tarihi ' + CW.dateStr(s.t) + '. Kamuya açık değil.', 'intel'); }
      if (D.hasSU(t) && t.parties.some(function (id) { var p = s.cia && s.cia.prog[id]; return id !== 'SU' && p && p.off > CW.TUNE.protocol.ciaLeakAt && s.t - p.t0 >= CW.TUNE.protocol.leakMonths; })) D.exposeTreaty(s, t, 'Mevcut CIA faaliyetinin ortak yönetimdeki subay erişimi');
    });
  };
  D.convene = function (s, draft) {
    var error = D.validate(s, draft); if (error) return CW.fail(error);
    if (draft.parties.length < 3) return CW.fail('Konferans için en az üç taraf gerekli');
    var g = G.init(s), list = g.conferences || [], fingerprint = CW.hashStr(JSON.stringify(draft));
    var same = list.filter(function (x) { return x.key === fingerprint && x.start === s.t; })[0];
    if (same) return CW.fail('Aynı gündem bu ay zaten kayda alındı');
    var c = { id: CW.uid(s, 'conf'), key: fingerprint, start: s.t, status: 'invited', draft: CW.deep(draft), invitations: {}, rounds: 0, result: null };
    draft.parties.forEach(function (id) { c.invitations[id] = id === 'SU' ? 'host' : 'pending'; });
    (g.conferences || (g.conferences = [])).push(c);
    return CW.ok('Gündem ve davetler kaydedildi; katılım ve imza garanti değildir', { conference: c.id });
  };
  D.subsetDraft = function (d, parties) {
    var out = CW.deep(d), map = {}, clauses = [];
    d.clauses.forEach(function (c, i) {
      if (c.from && parties.indexOf(c.from) < 0 || c.to && c.type !== 'embargo' && parties.indexOf(c.to) < 0 || c.requires !== undefined && map[c.requires] === undefined) return;
      var copy = CW.deep(c); if (copy.requires !== undefined) copy.requires = map[copy.requires]; map[i] = clauses.length; clauses.push(copy);
    });
    out.parties = parties.slice(); out.clauses = clauses; return out;
  };
  D.conferenceRound = function (s, id) {
    var c = s.geo && (s.geo.conferences || []).filter(function (x) { return x.id === id; })[0];
    if (!c || c.status !== 'invited') return CW.fail('Güncel davetli konferans yok');
    var d = c.draft, error = D.validate(s, d);
    if (error) { c.status = 'failed'; c.result = error; return CW.ok('Konferans sonuçlanamadı: ' + error); }
    var ev = D.evaluate(s, d), accepted = d.parties.filter(function (p) { return p === 'SU' || ev[p] && ev[p].accept; });
    d.parties.forEach(function (p) { c.invitations[p] = p === 'SU' ? 'host' : accepted.indexOf(p) >= 0 ? 'attending' : 'declined'; });
    var sub = D.subsetDraft(d, accepted), changed = true;
    while (changed && sub.parties.length >= 2 && sub.clauses.length) {
      changed = false; var evaluations = D.evaluate(s, sub);
      var keep = sub.parties.filter(function (p) { return p === 'SU' || evaluations[p] && evaluations[p].accept; });
      if (keep.length < sub.parties.length) { sub.parties.forEach(function (p) { if (keep.indexOf(p) < 0) c.invitations[p] = 'withdrew'; }); sub = D.subsetDraft(sub, keep); changed = true; }
    }
    c.rounds++; c.participants = sub.parties;
    if (sub.parties.length < 2 || !sub.clauses.length) { c.status = 'communique'; c.result = 'Bağlayıcı ortak madde çıkmadı; yalnız görüşme kaydı. İtibar veya kaynak ödülü verilmedi.'; return CW.ok(c.result); }
    var r = D.propose(s, sub);
    c.status = r.ok ? sub.parties.length === d.parties.length ? 'consensus' : 'partial' : 'failed'; c.treaty = r.treaty || null; c.result = r.msg;
    return CW.ok((c.status === 'partial' ? 'Kısmi uzlaşma: ' : '') + r.msg, { conference: c.id, treaty: c.treaty });
  };
  D.mediate = function (s, a, b, action) {
    var A = s.countries[a], B = s.countries[b], host = CW.Ties.host(s, a, b), trust = Math.min(CW.Ties.trust(s, a, b), CW.Ties.trust(s, b, a));
    if (!A || !B || !CW.Polity.real(A) || !CW.Polity.real(B) || a === b || ['neutral', 'mediate', 'support_a'].indexOf(action) < 0 || host <= 0 && trust >= 0) return CW.fail('Gerçek bir devletler arası anlaşmazlık gerekli');
    var g = G.init(s), key = CW.Ties.key(a, b), mark = g.mediations && g.mediations[key], context = CW.hashStr([host, trust, CW.World.atWar(s,a), CW.World.atWar(s,b)].join('|'));
    if (mark && mark.context === context && mark.actions && mark.actions[action]) return CW.fail('Aynı koşullardaki bu siyasi tutum zaten kayıtta; tekrar ödül verilmez');
    var result;
    if (action === 'neutral') result = 'Tarafsız kalındı; güven ve çıkar çatışması değişmedi';
    if (action === 'support_a') { CW.remember(s, a, 'SU', 'treaty', CW.TUNE.protocol.mediationTrust, 'Anlaşmazlıkta siyasi destek'); CW.remember(s, b, 'SU', 'violation', -CW.TUNE.protocol.mediationTrust, 'Rakibine verilen siyasi destek'); CW.Ties.backing(s, 'SU', a, CW.TUNE.protocol.mediationTrust, 'Anlaşmazlıkta taraf tutma'); result = A.name + ' desteklendi; diğer tarafla ilişki maliyeti doğdu'; }
    if (action === 'mediate') {
      if (CW.World.atWar(s, a) || CW.World.atWar(s, b) || Math.min(CW.Ties.trust(s, a, 'SU'), CW.Ties.trust(s, b, 'SU')) < 0) return CW.fail('Süren savaş veya arabulucuya güvensizlik; ateşkes/konferans anlaşması gerekli');
      var r = D.propose(s, { parties: ['SU', a, b], clauses: [{type:'nonaggression',from:a,to:b}], months:12, geo:true });
      if (!r.ok) return r;
      if (s.pairs[key]) s.pairs[key] = Math.max(0, s.pairs[key] - CW.TUNE.protocol.mediationHost);
      result = 'Kabul edilen saldırmazlık anlaşması ve sınırlı gerginlik azalması; temel toprak/egemenlik çıkarları korunuyor';
    }
    var actions = mark && mark.context === context ? mark.actions || {} : {}; actions[action] = true;
    (g.mediations || (g.mediations = {}))[key] = {t:s.t,context:context,actions:actions}; return CW.ok(result);
  };
})();
