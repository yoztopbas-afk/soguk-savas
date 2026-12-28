// V0.9.4: üyelik, hak ve teslimatın ortak okuma/doğrulama sözleşmesi.
(function () {
  'use strict';
  var D = CW.Diplomacy;
  // Gerçek teslimat/uygulama kanıtı; koşulun hiç açılmaması başarı veya ihlal değildir.
  D.fulfillment = function (s, t, c) {
    if (c.broken || c.state === 'failed' || c.waivedUntil !== undefined) return 0;
    var duration = Math.max(0, (c.until || t.months || Math.max(0, s.t - t.start)) - (c.phase || 0));
    if (c.type === 'aid') return c.amt > 0 && duration > 0 ? CW.clamp((c.delivered || 0) / (c.amt * duration / 12), 0, 1) : 0;
    if (c.type === 'credit') return c.amt > 0 ? CW.clamp((c.delivered || 0) / c.amt, 0, 1) : 0;
    if (c.type === 'mil_aid') {
      var monthly = c.from === 'SU' ? 0.15 : CW.TUNE.dip.foreignArmsMonthly;
      return duration > 0 ? CW.clamp((c.delivered || 0) / (monthly * duration), 0, 1) : 0;
    }
    if (['tech','concession','territory','payment','ceasefire','neutrality','org_join','reduce_presence','armscontrol','status'].indexOf(c.type) >= 0) return c.executed ? 1 : 0;
    return duration > 0 ? CW.clamp((c.appliedMonths || 0) / duration, 0, 1) * (c.type==='org_maintain'&&c.newCoverageRatio!==undefined?c.newCoverageRatio:1) : 0;
  };
  D.TYPES.org_maintain = 'Kuruluş üyeliğini sürdürme';
  D.pendingPactVeto = function (s,oid,id) {
    var o=s.orgs[oid]; if(!o||!D.milOrg(o)||!D.pactSide(s,o))return null;
    var match=s.treaties.filter(function(t){return t.status==='active'&&(!t.months||s.t-t.start<t.months)&&t.clauses.some(function(c){return !c.broken&&c.state!=='failed'&&!c.executed&&c.from===id&&(c.type==='neutrality'||c.type==='org_join'&&D.milOrg(s.orgs[c.org])&&D.pactSide(s,s.orgs[c.org])===-D.pactSide(s,o));});})[0];
    return match ? (D.fullKnown(s,match)?'İmzalı bekleyen tarafsızlık veya karşıt savunma taahhüdü var':D.unavailableReason) : null;
  };
  D.unavailableReason = 'Teklif şu anda uygulanamıyor; Dışişleri ek doğrulama öneriyor.';
  D.membershipTruth = function (s, oid, id, ignore) {
    var o = s.orgs[oid], c = s.countries[id], status = 'not_member', reason = 'Üye değil', pending = null, history = null;
    if (!o || !o.active) return { status: 'ineligible', canJoin: false, reason: 'Kuruluş yok veya etkin değil' };
    if (!c || !c.alive || !(CW.Polity.real(c) || id === 'SU' || id === 'USA')) return { status: 'ineligible', canJoin: false, reason: 'Bağımsız ve etkin devlet gerekli' };
    if (o.members.indexOf(id) >= 0) return { status: 'active', canJoin: false, reason: 'Zaten etkin üye' };
    s.treaties.forEach(function (t) {
      if (t.id === ignore) return;
      t.clauses.forEach(function (cl) {
        if (cl.type !== 'org_join' || cl.org !== oid || cl.from !== id) return;
        if (t.status === 'active' && !cl.broken && cl.state!=='failed' && !cl.executed && (!t.months || s.t - t.start < t.months)) pending = { treaty: t, clause: cl };
        else if (!pending) { status = cl.state === 'failed' ? 'failed' : cl.broken ? 'breached' : cl.executed ? 'former' : 'failed'; reason = cl.reason || (cl.executed ? 'Eski üye' : 'Önceki taahhüt tamamlanmadı'); history = t.id; }
      });
    });
    if (pending) {
      var p = pending.clause, waiting = p.requires !== undefined || p.condition || s.t - pending.treaty.start < (p.phase || 0);
      return { status: waiting ? 'waiting' : 'committed', canJoin: false, reason: 'İmzalı üyelik taahhüdü: ' + pending.treaty.name + (p.requires !== undefined ? ' · teslimat önkoşulu bekleniyor' : p.condition ? ' · siyasi koşul bekleniyor' : ' · ' + CW.dateStr(pending.treaty.start + (p.phase || 0))), treaty: pending.treaty.id };
    }
    if (o.former && o.former.indexOf(id) >= 0 && status === 'not_member') { status = 'former'; reason = 'Eski üye'; }
    var veto = D.orgRule(s, oid, id) || D.joinVeto(s, oid, id);
    if (veto) return { status: 'ineligible', canJoin: false, reason: veto };
    if (status === 'not_member' && s.geo && s.geo.talks.some(function (t) { return t.status === 'open' && t.answer && t.answer.draft.clauses.some(function (cl) { return cl.type === 'org_join' && cl.org === oid && cl.from === id; }); })) { status = 'negotiating'; reason = 'İmzasız görüşme sürüyor; üyelik kazanılmadı'; }
    return { status: status, canJoin: true, reason: reason, treaty: history };
  };
  // Oyuncu görünümü gizli kaynağın adını, tarihini, türünü veya kimliğini taşımaz.
  // Motor gerçeği mükerrer işlem kontrolünde korunur; istihbarat erişimi D.visible'dan gelir.
  D.membership = function (s, oid, id, ignore) {
    var m = D.membershipTruth(s,oid,id,ignore), t = m.treaty && s.treaties.filter(function(x){return x.id===m.treaty;})[0];
    if (t && !D.fullKnown(s,t) && !t.clauses.some(function(c,i){return c.type==='org_join'&&c.from===id&&c.org===oid&&D.clauseVisible(s,t,i);})) return m.canJoin ? {status:'not_member',canJoin:true,reason:'Üye değil'} : {status:'unavailable',canJoin:false,reason:D.unavailableReason};
    if(t&&!D.fullKnown(s,t))return {status:m.status,canJoin:m.canJoin,reason:'İstihbaratla öğrenilmiş üyelik taahhüdü; ayrıntılı takvim doğrulanmadı.'};
    return m;
  };
  D.rightKey = function (c) {
    if (c.type === 'org_maintain') return ['org_maintain',c.from,c.org].join('|');
    if (['base', 'port', 'security_guarantee', 'support', 'limit_cooperation', 'nonaggression', 'tech', 'concession', 'armscontrol'].indexOf(c.type) < 0) return null;
    var pair = c.type === 'nonaggression' ? [c.from, c.to].sort() : [c.from, c.to];
    return [c.type].concat(pair, [c.target || '', c.field || '', c.kind || '', c.topic || '', c.crisis || '']).join('|');
  };
  D.maintenanceScope = function (t,c) {
    var q=c.condition ? JSON.stringify([c.condition.kind,c.condition.id,c.condition.sp,c.condition.min,c.condition.org,c.condition.a,c.condition.b]) : '';
    if(c.requires!==undefined){var r=t&&t.clauses[c.requires];q+='|requires:'+JSON.stringify(r?[r.type,r.from,r.to,r.org,r.amt,r.phase||0,r.condition||null]:c.requires);}
    return q;
  };
  D.maintenanceDelta = function (s,c,d) {
    var start=s.t+(c.phase||0),end=d&&d.months?s.t+d.months:1e12,scope=D.maintenanceScope(d,c),ranges=[];
    s.treaties.forEach(function(t){if(t.status!=='active'||t.months&&s.t>=t.start+t.months)return;t.clauses.forEach(function(x){
      if(x.type!=='org_maintain'||D.rightKey(x)!==D.rightKey(c)||x.broken||x.suspended||x.state==='failed'||x.waivedUntil>s.t)return;
      var oldScope=D.maintenanceScope(t,x);if(oldScope&&oldScope!==scope)return;
      var a=Math.max(start,t.start+(x.phase||0)),b=Math.min(end,t.months?t.start+t.months:1e12);if(b>a)ranges.push([a,b]);
    });});
    ranges.sort(function(a,b){return a[0]-b[0];});var covered=0,right=-1,left=-1;
    ranges.forEach(function(r){if(r[0]>right){if(right>=0)covered+=right-left;left=r[0];right=r[1];}else right=Math.max(right,r[1]);});
    if(right>=0)covered+=right-left;
    return {ratio:end>start?CW.clamp(1-covered/(end-start),0,1):0,coveredEnd:right,newMonths:Math.max(0,end-start-covered)};
  };
  D.rightCoverage = function (s, c, draft) {
    if(c.type==='org_maintain')return D.maintenanceDelta(s,c,draft).coveredEnd;
    var key = D.rightKey(c), end = -1;
    if (!key) return end;
    s.treaties.forEach(function (t) { if (t.status !== 'active' || t.months && s.t - t.start >= t.months) return; t.clauses.forEach(function (x) { if (!x.broken && x.state!=='failed' && D.rightKey(x) === key) end = Math.max(end, t.months ? t.start + t.months : 1e12); }); });
    return end;
  };
  D.integrityValidation = function (s, d) {
    for (var i = 0; i < d.clauses.length; i++) {
      var c = d.clauses[i], f = s.countries[c.from], x = s.countries[c.to];
      if (!c) return 'Geçersiz madde';
      if (['ceasefire','armscontrol'].indexOf(c.type) < 0 && (!f || !f.alive)) return 'Maddenin etkin yükümlü devleti gerekli';
      if (['concession','neutrality','org_join','org_maintain','reduce_presence','ceasefire','armscontrol'].indexOf(c.type) < 0 && (!x || !x.alive)) return 'Maddenin etkin alıcı/hedef devleti gerekli';
      if (c.type === 'concession' && c.kind === 'recognize' && !x) return 'Tanıma için geçerli hedef devlet gerekli';
      if (c.type === 'org_join') { var m = D.membership(s, c.org, c.from); if (!m.canJoin) return m.reason; }
      if (c.type === 'org_maintain' && (!c.org || !s.orgs[c.org] || !CW.isMember(s, c.org, c.from))) return 'Üyeliği sürdürme yükümlülüğü etkin üyelik gerektirir';
      if (c.type === 'org_maintain' && D.maintenanceDelta(s,c,d).ratio<=1e-9) return 'Aynı kapsamdaki üyeliği sürdürme taahhüdü bu süreyi zaten karşılıyor; yalnız yeni süre veya daha güçlü yükümlülük görüşülebilir.';
      if (c.type === 'status' && x && x.suStatus === c.status) return 'Bu siyasi statü zaten mevcut';
      if (c.type === 'concession' && (!D.CONCESSIONS[c.kind] || !f)) return 'Geçerli taviz ve yükümlü devlet gerekli';
      if (c.type === 'concession' && c.kind === 'leftLegal' && !D.concDone(s, c) && D.leftFree(s, f)) return f.name + ': komünist parti zaten yasal, kaldırılacak yasak yok';
      if (c.type === 'concession' && D.concDone(s, c)) return 'Bu siyasi taviz zaten verilmiş';
      if (c.type === 'neutrality' && (!f || D.neutral(f) && !(f.flags.neutralEnd !== undefined && f.flags.neutralEnd - s.t <= CW.TUNE.dip.neut.renew && (!d.months || s.t + d.months > f.flags.neutralEnd)))) return !f ? 'Geçerli devlet gerekli' : f.name + ' zaten tarafsız' + (f.flags.neutralEnd !== undefined ? '; uzatma son ' + CW.TUNE.dip.neut.renew + ' ayda ve daha uzun bir süreyle yapılabilir (bitiş: ' + CW.dateStr(f.flags.neutralEnd) + ')' : '');
      if (c.type === 'ceasefire' || c.type === 'reduce_presence') { if (!s.wars.some(function (w) { return w.id === c.war && w.active && (w.a.indexOf(c.from) >= 0 || w.b.indexOf(c.from) >= 0 || c.from === 'SU' && w.suLevel > 0 || c.from === 'USA' && w.usLevel > 0 || c.type === 'ceasefire'); })) return 'Geçerli ve ilgili bir savaş gerekli'; }
      if (c.condition) {
        var q = c.condition;
        if (['member', 'peace', 'trust'].indexOf(q.kind) < 0) return 'Geçersiz siyasi koşul';
        if (q.kind === 'member' && (!s.orgs[q.org] || !s.countries[q.id] || c.type === 'org_join' && c.org === q.org && c.from === q.id)) return 'Üyelik koşulu geçersiz veya kendi kendine bağlı';
        if (q.kind === 'peace' && (!s.countries[q.a] || !s.countries[q.b] || q.a === q.b)) return 'Barış koşulunun iki devleti gerekli';
        if (q.kind === 'trust' && (!s.rel[q.id] || ['SU', 'USA'].indexOf(q.sp) < 0 || typeof q.min !== 'number' || !isFinite(q.min) || q.min < -100 || q.min > 100)) return 'Güven koşulu geçersiz';
      }
      var covered = D.rightCoverage(s, c);
      // Mevcut hakkın süresini uzatmak mümkündür; yeni taviz değeri veya imza ödülü yoktur.
      if (c.type!=='org_maintain' && covered >= 0 && (['base', 'port', 'security_guarantee', 'nonaggression'].indexOf(c.type) < 0 || (d.months ? s.t + d.months : 1e12) <= covered)) return 'Hak veya taahhüt zaten mevcut: ' + D.TYPES[c.type];
      if (c.type === 'base' && f && (f.bases || []).indexOf(c.to) >= 0 && covered < 0) return 'Bu üs hakkı zaten verilmiş';
      if (c.type === 'port' && f && (f.ports || []).indexOf(c.to) >= 0 && covered < 0) return 'Bu liman hakkı zaten verilmiş';
      if (c.type === 'security_guarantee' && x && (c.from === 'SU' ? x.suGuarantee : (x.guar || []).indexOf(c.from) >= 0) && covered < 0) return 'Güvenlik garantisi zaten mevcut';
      var military = c.type === 'base' || c.type === 'security_guarantee' || c.type === 'mil_aid' || c.type === 'org_join' && D.milOrg(s.orgs[c.org]);
      var conflict = military && s.treaties.filter(function (t) { return t.status === 'active' && (!t.months || s.t-t.start<t.months) && t.clauses.some(function(z){
        if(z.broken||z.state==='failed')return false;
        if(z.type==='neutrality' && (z.from===c.from||z.from===c.to) && !z.executed)return true;
        return c.type==='org_join'&&z.type==='org_join'&&z.from===c.from&&D.milOrg(s.orgs[z.org])&&D.pactSide(s,s.orgs[z.org])===-D.pactSide(s,s.orgs[c.org])&&D.pactSide(s,s.orgs[c.org]);
      }); })[0];
      if (conflict) return D.fullKnown(s,conflict) ? 'İmzalı bekleyen tarafsızlık veya karşıt savunma yükümlülüğüyle çelişiyor' : D.unavailableReason;
      if (military && d.clauses.some(function (z) { return z.type === 'neutrality' && (z.from === c.from || z.from === c.to); })) return 'Tarafsızlık ile askerî yükümlülük aynı pakette çelişiyor';
      if (c.type === 'mil_aid' && d.clauses.some(function (z) { return z.type === 'limit_cooperation' && z.from === c.to && z.target === c.from; })) return 'Askerî yardım aynı paketteki kısıtlamayla çelişiyor';
      if (c.type === 'org_join' && D.milOrg(s.orgs[c.org]) && d.clauses.some(function (z) { return z !== c && z.type === 'org_join' && z.from === c.from && D.milOrg(s.orgs[z.org]) && D.pactSide(s, s.orgs[z.org]) === -D.pactSide(s, s.orgs[c.org]) && D.pactSide(s, s.orgs[c.org]); })) return 'Karşıt savunma paktları aynı pakette olamaz';
    }
    return null;
  };
  D.runtimeVeto = function (s,t,c) {
    if(c.executed)return null;
    if(c.type==='org_join') {var m=D.membership(s,c.org,c.from,t.id);return m.canJoin||m.status==='active'?null:m.reason;}
    if(c.type==='status')return D.statusVeto(s,c.to,c.status);
    var f=s.countries[c.from],x=s.countries[c.to];
    if(c.type==='base'&&f&&D.neutral(f))return 'Ev sahibi tarafsızlık yükümlülüğü taşıyor';
    var host=['base','port'].indexOf(c.type)>=0?f:['mil_aid','security_guarantee'].indexOf(c.type)>=0?x:null,partner=host===f?c.to:c.from;
    if(host&&host.milRestricted&&host.milRestricted[partner])return 'Yürürlükteki anlaşma bu askerî işbirliğini sınırlandırıyor';
    if(c.type==='payment'&&c.from==='SU'&&s.econ.reserves<c.amt)return 'Döviz yetmediği için ödeme yapılamadı';
    if(c.type==='territory'&&CW.Land.owner(s,c.terr)!==c.from&&CW.Land.owner(s,c.terr)!==c.to)return 'Devredilecek bölge artık yükümlü devlette değil';
    if(c.type==='concession'&&D.concDone(s,c))return 'Taviz başka bir yoldan zaten verilmiş';
    return null;
  };
  D.conditionMet = function (s, q) {
    if (!q) return true;
    if (q.kind === 'member') return CW.isMember(s, q.org, q.id);
    if (q.kind === 'trust') return !!s.rel[q.id] && s.rel[q.id][q.sp].trust >= q.min;
    if (q.kind === 'peace') return !s.wars.some(function (w) { return w.active && (w.a.indexOf(q.a) >= 0 && w.b.indexOf(q.b) >= 0 || w.a.indexOf(q.b) >= 0 && w.b.indexOf(q.a) >= 0); });
    return false;
  };
  D.requirementMet = function (s, t, c) {
    if (c.suspended || c.broken || c.state==='failed' || !D.conditionMet(s, c.condition)) return false;
    if (c.requires === undefined) return true;
    var r = t.clauses[c.requires];
    if (r && r.type === 'org_maintain' && r.broken && r.waivedUntil > s.t) return true;
    if (!r || r.broken || r.suspended || (!r.live && !r.until)) return false; // V0.10: süresinde biten madde koşulu bozmaz
    if (['aid', 'credit', 'mil_aid'].indexOf(r.type) >= 0) return (r.delivered || 0) > 0;
    if (r.type === 'org_join' || r.type === 'org_maintain') return CW.isMember(s, r.org, r.from);
    return !!r.executed;
  };
  D.clauseState = function (s, t, c) {
    if (c.state === 'failed') return 'Uygulanamadı: ' + (c.reason || 'Uygulama nedeni eski kayıtta mevcut değil');
    if (c.broken) return 'İhlal edildi' + (c.reason ? ': ' + c.reason : '');
    if (c.suspended) return 'Askıya alındı';
    if (c.type === 'org_join' && c.executed) return 'Katılım tamamlandı' + (CW.isMember(s, c.org, c.from) ? ' · etkin üyelik' : ' · artık üye değil');
    if (t.status !== 'active') {
      if(t.status==='expired'&&!c.executed&&(c.condition||c.requires!==undefined))return 'Ön koşul gerçekleşmeden süresi doldu';
      if(!c.executed)return 'Uygulanamadı · sona erdi';
      var fraction=D.fulfillment(s,t,c);
      return fraction>=1-1e-8?'Tamamlandı':fraction>0?'Kısmen tamamlandı · sona erdi':'Başlamış taahhüt tamamlanmadan sona erdi';
    }
    if (c.until) return c.live ? 'Uygulanıyor · ' + CW.dateStr(t.start + c.until) + ' tarihinde biter' : 'Süresi doldu, uzatmaya alınmadı';
    if (s.t - t.start < (c.phase || 0)) return 'Tarih bekleniyor: ' + CW.dateStr(t.start + c.phase);
    if (!D.requirementMet(s, t, c)) return 'Gerçek teslimat / siyasi önkoşul bekleniyor';
    if (['aid', 'credit', 'mil_aid'].indexOf(c.type) >= 0) return 'Uygulanıyor · teslim edilen ' + CW.fmt(c.delivered || 0, 1);
    return c.live ? 'Yürürlükte' : 'İmzalandı · uygulama bekleniyor';
  };
  D.failClause = function(s,t,c,reason){var live=c.live;c.live=false;c.state='failed';c.failedT=s.t;c.reason=reason;if(live)D.closeRight(s,c);};
  D.breach = function (s, t, c, reason) {
    if (c.breachT !== undefined) return;
    c.breachT = s.t; c.broken = true; c.reason = reason;
    var live = c.live; c.live = false; if (live) D.closeRight(s, c);
    if(c.type==='org_maintain'){
      var o=s.orgs[c.org],episode=o&&o.departures&&o.departures[c.from]||0;
      c.maintenanceIncident=episode;
      var shared=s.treaties.some(function(old){return old.clauses.some(function(x){return x!==c&&x.type==='org_maintain'&&D.rightKey(x)===D.rightKey(c)&&x.breachT!==undefined&&x.maintenanceIncident===episode;});});
      if(shared){c.breachShared=true;return;}
    }
    var other = t.parties.filter(function (id) { return id !== c.from; })[0];
    if (other && CW.Statesmanship) CW.Statesmanship.promise(s, c.from, other, false, reason + ': ' + t.name);
    if (D.hasSU(t)) CW.note(s, 'diplomacy', 'Taahhüt ihlali: ' + t.name, reason + '. Diplomasi → Anlaşmalar: protesto, açıklama, askıya alma, yeniden müzakere, geçici feragat, fesih veya yaptırım.', 'treaties');
    if (D.hasSU(t) && c.from !== 'SU' && ['base','security_guarantee','org_maintain'].indexOf(c.type) >= 0 && !s.decisions.some(function (d) { return d.ev === 'treaty_breach' && d.ctx && d.ctx.treaty === t.id; })) CW.Events.queue(s, 'treaty_breach', {treaty:t.id,index:t.clauses.indexOf(c)});
  };
  D.respond = function (s, tid, index, action) {
    var t = s.treaties.filter(function (x) { return x.id === tid; })[0], c = t && t.clauses[index];
    if (!t || !D.hasSU(t) || t.status !== 'active' || !c || !c.broken || c.from === 'SU' || ['protest', 'explain', 'suspend', 'renegotiate', 'waive', 'cancel', 'sanction'].indexOf(action) < 0) return CW.fail('Yürürlükteki yabancı taahhüt ihlali gerekli');
    if (c.responses && c.responses[action] !== undefined) return CW.fail('Bu ihlal için yanıt zaten verildi');
    if (action === 'renegotiate') { var r = CW.Statesmanship.open(s, c.from, 'bilateral'); if (!r.ok) return r; }
    if (action === 'cancel') return D.cancel(s, tid);
    c.responses = c.responses || {}; c.responses[action] = s.t;
    if (action === 'suspend') t.clauses.forEach(function (z) { if (z.from === 'SU' && ['aid', 'credit', 'mil_aid'].indexOf(z.type) >= 0) { z.suspended = true; z.live = false; } });
    if (action === 'waive') c.waivedUntil = s.t + CW.TUNE.protocol.waiveMonths;
    if (action === 'sanction') { s.countries.SU.flags['embargo_' + c.from] = true; CW.remember(s, c.from, 'SU', 'violation', -CW.TUNE.protocol.sanctionTrust, 'Taahhüt ihlaline karşı ekonomik yaptırım'); }
    if (action === 'protest') CW.remember(s, c.from, 'SU', 'violation', -CW.TUNE.protocol.protestTrust, 'Resmî diplomatik protesto');
    if (action === 'explain') { c.explanation = 'Açıklama talebi kaydedildi. Saptanan neden: ' + (c.reason || 'Taahhüt uygulanamadı') + '.'; }
    return CW.ok('İhlale yanıt kaydedildi: ' + action + (c.explanation && action === 'explain' ? ' · ' + c.explanation : ''));
  };
})();
