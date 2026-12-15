// V0.9.3: lider kanalı, siyasi güvenilirlik ve denetlenebilir taahhütler.
// Kişilik sayıları tarihsel biyografi veya suçlama değil, açık kalibrasyon varsayımlarıdır.
(function () {
  'use strict';
  var G = CW.Statesmanship = {}, Dp = CW.Diplomacy;
  G.TRAITS = { ideology: 'İdeolojik bağlılık', sovereignty: 'Egemenlik hassasiyeti', pragmatism: 'Pragmatizm', ambition: 'İktidar hırsı', risk: 'Risk eğilimi', reliability: 'Sözlere bağlılık', opportunism: 'Fırsatçılık', interest: 'Kişisel çıkar eğilimi', diplomacy: 'Uzlaşma eğilimi' };
  G.profile = function (s, c) { return c && (CW.LEADER_PROFILES || {})[c.id === 'USA' ? s.us.presName : c.leader] || null; };
  G.init = function (s) {
    if (!s.geo) s.geo = { talks: [], credibility: { SU: 0.6, USA: 0.6 }, log: [], offers: [], crises: [], reviewed: {} };
    return s.geo;
  };
  G.persona = function (s, c, readOnly) {
    if (!c || !(CW.Polity.real(c) || c.id === 'USA' && c.alive)) return null;
    var identity = c.id + '|' + (c.id === 'USA' ? s.us.pres : c.leader), key = CW.hashStr(identity + '|' + c.govSince), old = c.id === 'USA' ? s.geo && s.geo.usPersona : c.ldr && c.ldr.persona;
    // Aynı kişinin yeni hükümet dönemi kişisel hafızayı silmez. Eski kaydın doğrulanmış anahtarı korunur.
    if (old && (old.identity === identity || old.key === key)) { if (!readOnly && old.identity === undefined) old.identity = identity; return old; }
    var p = { key: key, identity: identity, personal: { SU: 0, USA: 0 }, since: s.t };
    Object.keys(G.TRAITS).forEach(function (k) { p[k] = CW.round(CW.TUNE.geo.persona.low + (CW.hashStr(key + '|' + k) % CW.TUNE.geo.persona.range) / 1000, 3); });
    // Tarihsel kişilere kaynaklanmamış kişisel çıkar/yolsuzluk isnadı yapılmaz: ortak nötr model varsayımı.
    if (G.profile(s, c)) { p.interest = 0.5; p.opportunism = 0.5; }
    p.sovereignty = CW.round(CW.clamp((c.sov === undefined ? 0.5 : c.sov) * CW.TUNE.geo.persona.sovShare + p.sovereignty * (1 - CW.TUNE.geo.persona.sovShare), 0, 1), 3);
    if (!readOnly) { if (c.id === 'USA') G.init(s).usPersona = p; else { if (!c.ldr) CW.Leaders.init(s, c); c.ldr.persona = p; } }
    return p;
  };
  G.personal = function (s, c, sp) { var p = G.persona(s, c, true), key = sp === 'USA' ? s.us.pres : CW.leader(s).id; return p && (!p.counterparts || p.counterparts[sp] === key) ? (p.personal[sp] || 0) * Math.exp(-(s.t - p.since) / CW.TUNE.geo.memoryMonths) : 0; };
  G.memory = function (s, id, sp, value, text) {
    var p = G.persona(s, s.countries[id]); if (!p) return;
    ['SU', 'USA'].forEach(function (x) { p.personal[x] = G.personal(s, s.countries[id], x); });
    p.personal[sp] = CW.clamp((p.personal[sp] || 0) + value, -CW.TUNE.geo.persona.cap, CW.TUNE.geo.persona.cap); p.since = s.t;
    p.counterparts = { SU: CW.leader(s).id, USA: s.us.pres };
    G.log(s, CW.cname(s, id) + ': ' + text);
  };
  G.log = function (s, text) { var g = G.init(s); g.log.unshift({ t: s.t, text: text }); if (g.log.length > 24) g.log.length = 24; };
  G.reliability = function (s, id) { return s.geo && s.geo.credibility[id] !== undefined ? s.geo.credibility[id] : 0.6; };
  G.promise = function (s, who, other, kept, reason, fraction) {
    var weight = fraction === undefined ? 1 : CW.clamp(fraction, 0, 1);
    if (!weight) return;
    var g = G.init(s); g.credibility[who] = CW.clamp(G.reliability(s, who) + (kept ? CW.TUNE.geo.promiseGain : -CW.TUNE.geo.promiseLoss) * weight, 0, 1);
    CW.remember(s, other, who, kept ? 'treaty' : 'violation', (kept ? 4 : -12) * weight, reason);
    if (other !== 'SU') G.memory(s, other, who, (kept ? 2 : -5) * weight, reason);
  };
  G.deterrence = function (s, sp, id) {
    var c = s.countries[id], power = sp === 'SU' ? s.countries.SU.mil : s.us.mil;
    var reach = CW.neighbors(s, id).indexOf(sp) >= 0 || (c.bases || []).indexOf(sp) >= 0 || (c.ports || []).indexOf(sp) >= 0;
    var nuclear = s.nuke ? (sp === 'SU' ? s.nuke.su : s.nuke.us) : 0;
    var capacity = sp === 'SU' ? CW.clamp(1 - Math.max(0, -(s.econ.budget.bal || 0)) / Math.max(1, s.econ.gdp * s.econ.P), 0.2, 1) : CW.clamp(1 - Math.max(0, s.us.deficit) * 4, 0.2, 1);
    return CW.clamp(Math.log(1 + power / Math.max(5, c.mil)) * (reach ? 1 : 0.35) * capacity + Math.min(1, nuclear / 1000), 0, 4);
  };
  G.score = function (s, draft, id) {
    if (!draft.geo) return 0;
    var c = s.countries[id], p = G.persona(s, c, true), sp = draft.proposer || 'SU'; if (!p) return 0;
    var P = CW.TUNE.geo.persona;
    var v = G.personal(s, c, sp) * CW.TUNE.geo.personalWeight + (G.reliability(s, sp) - 0.6) * CW.TUNE.geo.credWeight;
    v += p.diplomacy * P.diplomacy + p.ideology * (sp === 'SU' ? c.eco : -c.eco) * P.ideology;
    v -= p.reliability * Math.max(0, 0.6 - G.reliability(s, sp)) * P.reliability;
    draft.clauses.forEach(function (x) {
      var profile = G.profile(s, c);
      if (profile && x.to === id && profile.welcome.indexOf(x.type) >= 0) v += CW.TUNE.protocol.profileWeight;
      if (profile && x.from === id && profile.sensitive.indexOf(x.type) >= 0) v -= CW.TUNE.protocol.profileWeight;
      if (x.from === id && ['base', 'port', 'limit_cooperation', 'support'].indexOf(x.type) >= 0) v -= p.sovereignty * (x.type === 'base' ? P.baseCost : P.accessCost);
      if (x.to === id && ['aid', 'credit', 'trade', 'mil_aid'].indexOf(x.type) >= 0) v += p.pragmatism * P.pragmaticGain;
      if (x.to === id && x.type === 'security_guarantee') v += G.deterrence(s, sp, id) * (1 - p.risk) * P.guaranteeGain;
      if (x.to === id && x.type === 'aid') v += p.ambition * p.interest * (c.pol && c.pol.leg < 0.5 ? P.ambitionGain : 0);
    });
    return CW.clamp(v, P.scoreLow, P.scoreHigh);
  };
  G.validate = function (s, draft) {
    for (var i = 0; i < draft.clauses.length; i++) {
      var c = draft.clauses[i]; if (!c) return 'Geçersiz madde';
      if (c.requires !== undefined && !(typeof c.requires === 'number' && isFinite(c.requires) && Math.round(c.requires) === c.requires && c.requires >= 0 && c.requires < i)) return 'Koşul yalnız önceki bir maddeye bağlanabilir';
      if (['port', 'support', 'limit_cooperation'].indexOf(c.type) >= 0 && (!c.from || !c.to || draft.parties.indexOf(c.from) < 0 || draft.parties.indexOf(c.to) < 0)) return 'Siyasi taahhüdün iki tarafı da anlaşmaya katılmalı';
      if (c.type === 'support' && ['un', 'crisis'].indexOf(c.topic) < 0) return 'Destek konusu BM veya mevcut kriz olmalı';
      if (c.type === 'support' && c.topic === 'crisis' && (!s.crisis || c.crisis !== s.crisis.id)) return 'Krizin kimliği güncel değil';
      if (c.type === 'limit_cooperation' && (!s.countries[c.target] || !s.countries[c.target].alive || c.target === c.from)) return 'Sınırlandırılacak askerî ortak geçersiz';
      if (c.type === 'mil_aid' && s.countries[c.to] && s.countries[c.to].milRestricted && s.countries[c.to].milRestricted[c.from]) return 'Mevcut anlaşma bu askerî işbirliğini sınırlandırıyor';
      if (['base','port'].indexOf(c.type) >= 0 && s.countries[c.from] && s.countries[c.from].milRestricted && s.countries[c.from].milRestricted[c.to]) return 'Mevcut anlaşma bu askerî erişimi sınırlandırıyor';
    }
    return G.fundingError ? G.fundingError(s, draft) : null;
  };
  G.startClause = function (s, t, c) {
    var f = s.countries[c.from];
    if (t.geo && c.type === 'reduce_presence' && c.from === 'USA') { var w = s.wars.filter(function (x) { return x.id === c.war; })[0]; if (w) c.geoCap = Math.max(0, (w.usLevel || 0) - 2); }
    if (c.type === 'port') { f.ports = f.ports || []; if (f.ports.indexOf(c.to) < 0) f.ports.push(c.to); }
    if (c.type === 'support') { f.dipSupport = f.dipSupport || {}; f.dipSupport[c.to] = { topic: c.topic, crisis: c.crisis || null }; }
    if (c.type === 'limit_cooperation') { f.milRestricted = f.milRestricted || {}; f.milRestricted[c.target] = true; }
  };
  G.closeClause = function (s, c) {
    if (['port', 'support', 'limit_cooperation'].indexOf(c.type) < 0) return;
    var same = s.treaties.some(function (t) { return t.status === 'active' && (!t.months || s.t - t.start < t.months) && t.clauses.some(function (x) { return x !== c && x.live && !x.broken && x.type === c.type && x.from === c.from && (c.type === 'limit_cooperation' ? x.target === c.target : x.to === c.to); }); });
    if (same) return; var f = s.countries[c.from]; if (!f) return;
    if (c.type === 'port') f.ports = (f.ports || []).filter(function (id) { return id !== c.to; });
    if (c.type === 'support' && f.dipSupport) delete f.dipSupport[c.to];
    if (c.type === 'limit_cooperation' && f.milRestricted) delete f.milRestricted[c.target];
  };
  G.open = function (s, id, mode) {
    var c = s.countries[id];
    if (!G.persona(s, c, true)) return CW.fail('Görüşülebilecek etkin devlet lideri yok');
    if (!c || !c.alive || id === 'SU' || ['bilateral', 'summit', 'secret', 'crisis'].indexOf(mode) < 0) return CW.fail('Geçerli lider ve görüşme türü gerekli');
    if (mode === 'crisis' && (!s.crisis || id !== 'USA')) return CW.fail('Kriz kanalı yalnız mevcut süper güç krizi için açılır');
    if (mode === 'secret' && !CW.Know.embassy(s, id) && CW.KGB.lvl(s, id) < 1) return CW.fail('Gizli kanal için diplomatik veya istihbarat erişimi yok');
    var g = G.init(s), exists = g.talks.filter(function (x) { return x.country === id && x.status === 'open'; })[0];
    if (exists) {
      var key = G.persona(s, c, true).key;
      if (key !== exists.leader) { exists.leader = key; exists.answer = null; exists.deadline = s.t + CW.TUNE.geo.talkMonths; }
      if (mode === 'crisis') { exists.mode = mode; exists.crisis = s.crisis.id; }
      return CW.ok('Mevcut görüşme sürüyor', { talk: exists.id });
    }
    var t = { id: CW.uid(s, 'talk'), country: id, mode: mode, leader: G.persona(s, c).key, start: s.t, deadline: s.t + CW.TUNE.geo.talkMonths, status: 'open', round: 0, answer: null };
    if (mode === 'crisis') t.crisis = s.crisis.id;
    g.talks.push(t); G.log(s, c.name + ' ile ' + mode + ' görüşmesi açıldı.'); return CW.ok('Lider görüşmesi açıldı', { talk: t.id });
  };
  G.submit = function (s, id, draft) {
    var g = G.init(s), t = g.talks.filter(function (x) { return x.id === id; })[0];
    if (!t || t.status !== 'open' || s.t >= t.deadline) return CW.fail('Görüşme açık değil');
    var invalidActor = G.checkTalk(s, t); if (invalidActor) return CW.fail(invalidActor);
    if (!draft || !Array.isArray(draft.parties) || draft.parties.length !== 2 || draft.parties.indexOf('SU') < 0 || draft.parties.indexOf(t.country) < 0) return CW.fail('Görüşme tarafları değiştirilemez');
    var d = CW.deep(draft); d.geo = true; d.proposer = 'SU'; // Kanalın gizliliği ile anlaşmanın gizliliği ayrı tercihlerdir.
    var why = Dp.validate(s, d); if (why) return CW.fail(why);
    t.leader = G.persona(s, s.countries[t.country], true).key;
    var ev = Dp.evaluate(s, d)[t.country];
    if (ev.accept) { t.answer = { status: 'accepted', draft: d }; t.round++; return CW.ok('Lider teklifi kabul etti; imza ve uygulama bekleniyor'); }
    var counter = CW.deep(d), hasBase = false;
    counter.clauses.forEach(function (c) { if (c.type === 'base' && c.from === t.country) { c.type = 'port'; hasBase = true; } });
    if (!hasBase && ev.counter) counter.clauses.push(CW.deep(ev.counter));
    if (hasBase) counter.months = Math.min(counter.months || 36, 36);
    if (hasBase && ev.counter) counter.clauses.push(CW.deep(ev.counter));
    if (hasBase && !ev.counter && !counter.clauses.some(function (c) { return c.to === t.country && c.type === 'aid'; })) counter.clauses.push({ type: 'aid', from: 'SU', to: t.country, amt: Math.min(500, Math.max(100, Math.round(s.countries[t.country].gdp * 4))) });
    if (hasBase) counter.clauses.forEach(function (c) { if (c.type === 'aid' && c.to === t.country) c.amt = Math.max(c.amt, Math.min(500, Math.max(100, Math.round(s.countries[t.country].gdp * 4)))); });
    var validCounter = (hasBase || ev.counter) && !Dp.validate(s, counter) && Dp.evaluate(s, counter)[t.country].accept;
    t.answer = { status: validCounter ? 'counter' : 'rejected', draft: validCounter ? counter : d };
    t.round++; return CW.ok(t.answer.status === 'counter' ? 'Karşı teklif: sınırlı taahhüt veya karşılıklı kazanç isteniyor' : 'Lider teklifi reddetti');
  };
  G.accept = function (s, id) {
    var t = G.init(s).talks.filter(function (x) { return x.id === id; })[0];
    if (!t || t.status !== 'open' || !t.answer || ['counter', 'accepted'].indexOf(t.answer.status) < 0 || s.t >= t.deadline) return CW.fail('İmzalanabilir karşı teklif yok');
    var invalidActor = G.checkTalk(s, t); if (invalidActor) return CW.fail(invalidActor);
    if (G.persona(s, s.countries[t.country], true).key !== t.leader) return CW.fail('Lider değişti; yeni yönetimle teklif yeniden görüşülmeli');
    var r = Dp.propose(s, t.answer.draft); if (!r.ok) return r;
    t.status = 'signed'; t.treaty = r.treaty; var signed=s.treaties.filter(function(x){return x.id===r.treaty;})[0]; if(!signed.extension)G.memory(s, t.country, 'SU', 2, 'Lider görüşmesi anlaşmayla tamamlandı'); return r;
  };
  G.reject = function (s, id) { var t = G.init(s).talks.filter(function (x) { return x.id === id && x.status === 'open'; })[0]; if (!t) return CW.fail('Açık görüşme yok'); t.status = 'closed'; return CW.ok('Görüşme kapatıldı'); };
  G.resolveTalk = function (s, id, deal) {
    var t = s.geo && s.geo.talks.filter(function (x) { return x.id === id; })[0];
    if (!t || t.status !== 'open' || t.mode !== 'crisis' || !s.crisis || t.crisis !== s.crisis.id || s.t >= t.deadline || !CW.Military.DEALS[deal]) return CW.fail('Güncel bir kriz kanalı ve geçerli uzlaşma paketi gerekli');
    var invalidActor = G.checkTalk(s, t); if (invalidActor) return CW.fail(invalidActor);
    if (G.persona(s, s.countries.USA, true).key !== t.leader) return CW.fail('ABD yönetimi değişti; kanalı yeniden açın');
    var r = CW.Military.crisisAct(s, 'deal_' + deal); if (!r.ok) return r; t.round++;
    if (!s.crisis) { t.status = 'resolved'; G.log(s, 'Lider kanalı mevcut kriz motorunda uzlaşmayı tamamladı.'); }
    return r;
  };
  G.checkTalk = function (s, t) {
    var p = G.persona(s, s.countries[t.country], true);
    if (!p) { t.status = 'closed'; t.reason = 'Muhatap devlet veya bağımsız liderlik ortadan kalktı'; t.answer = null; return t.reason; }
    if (s.wars.some(function (w) { return w.active && (w.a.indexOf('SU') >= 0 && w.b.indexOf(t.country) >= 0 || w.b.indexOf('SU') >= 0 && w.a.indexOf(t.country) >= 0); })) { t.status = 'closed'; t.reason = 'Taraflar arasında savaş başladı; barış maddeleri için anlaşma masası gerekli'; t.answer = null; return t.reason; }
    if (p.key !== t.leader) { t.leader = p.key; t.answer = null; t.deadline = s.t + CW.TUNE.geo.talkMonths; return 'Lider değişti; teklif yeni yönetimle yeniden değerlendirilmeli'; }
    return null;
  };
  G.month = function (s) {
    var g = G.init(s);
    if (G.regionalCrisis) G.regionalCrisis(s);
    Object.values(s.countries).forEach(function (c) { G.persona(s, c); });
    g.talks.forEach(function (t) { if (t.status === 'open') G.checkTalk(s, t); });
    g.talks.forEach(function (t) { if (t.status === 'open' && s.t >= t.deadline) { t.status = 'expired'; G.log(s, CW.cname(s, t.country) + ' görüşmesinin süresi doldu.'); } });
    g.talks = g.talks.filter(function (t) { return t.status === 'open' || s.t - t.start < 24; });
  };
})();
