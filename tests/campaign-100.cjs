// Açık istekle100 kampanya;10 eşleşmiş seed ×10 politika. Simülasyon dosyaları değiştirilmez.
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(ROOT,'validation','campaign100');
const SOURCE='4bf56ae9fc560aa697f896326e4de5d11b416633',MAX=634;
const STYLES=['conqueror','diplomatic','economy','historical','passive','nuclear','reformer','hardline','intelligence','balanced'];
const SEEDS=Array.from({length:10},(_,i)=>94001+i*97);
const LABELS={conqueror:'Fatih',diplomatic:'Diplomatik',economy:'Ekonomik',historical:'Tarihsel başlangıç',passive:'Pasif',nuclear:'Askerî/nükleer',reformer:'Reformcu',hardline:'Sert yönetim',intelligence:'İstihbarat',balanced:'Dengeli'};
const load=require('./load.cjs'),AP=require('./autoplay.cjs');
function make(seed,style){
  const C=load(),s=C.newGame({seed,leader:'malenkov'}),start=performance.now(),cpu=process.cpuUsage(),initialReps=new Set(Object.keys(s.reps));
  C.Guard.test=true;C.Guard.reset();
  const m={commands:{},responses:{},choices:0,nondefault:0,roundtrips:0,choiceTrace:[],commandTrace:[],observations:{},audit:{},snapshots:[],monthTimes:[],peakRss:0,wars:new Set(),newRepublics:new Set()};
  let checkpoint={t:s.t,save:C.Save.serialize(s)},fault=null;
  function resources(){return {reserves:s.econ.reserves,usCash:s.geo&&s.geo.us?s.geo.us.cash:null,usMil:s.us.mil,uid:s.uid,rng:s.rng,power:s.power};}
  function command(kind,fn){
    const before=resources(),r=fn(),after=resources(),q=m.commands[kind]||(m.commands[kind]={attempts:0,accepted:0,rejected:0,changed:0,reasons:{}});
    q.attempts++;if(r&&r.ok){q.accepted++;if(JSON.stringify(before)!==JSON.stringify(after))q.changed++;}else{q.rejected++;let why=r&&r.msg||'Sonuç yok';q.reasons[why]=(q.reasons[why]||0)+1;
      const diff=Object.keys(before).filter(k=>before[k]!==after[k]);
      if(diff.length)warn(kind==='war.propose'?'politicalVoteCost':'rejectedCommandMutation',kind,{before,after,msg:why},kind==='war.propose'?'design':'suspect');
    }
    m.commandTrace.push({t:s.t,kind,ok:!!(r&&r.ok),msg:r&&r.msg||null});if(m.commandTrace.length>24)m.commandTrace.shift();return r;
  }
  function warn(code,key,detail,severity='suspect'){
    const k=code+'|'+key,a=m.audit[k];if(a){a.count++;a.lastT=s.t;return;}
    if(Object.keys(m.audit).length>=160){m.observations.auditOverflow=(m.observations.auditOverflow||0)+1;return;}
    m.audit[k]={code,key,severity,firstT:s.t,lastT:s.t,count:1,detail};
  }
  function observe(kind){m.observations[kind]=(m.observations[kind]||0)+1;}
  function audit(){
    const nums=AP.badNumbers(s);if(nums.length)throw Error('nonFinite: '+nums.join(';'));
    if(C.Guard.errors.length)throw Error('guard: '+JSON.stringify(C.Guard.errors.slice(0,3)));
    for(const o of Object.values(s.orgs)){
      if(!o.active)continue;
      if(new Set(o.members).size!==o.members.length)warn('duplicateOrgMember',o.id,{members:o.members});
      const gone=o.members.filter(id=>!s.countries[id]||!s.countries[id].alive);if(gone.length)warn('invalidOrgMember',o.id,{gone});
    }
    for(const t of s.treaties){
      if(t.status!=='active')continue;
      if(t.months&&s.t-t.start>=t.months)warn('activeExpiredTreaty',t.id,{name:t.name,start:t.start,months:t.months});
      t.clauses.forEach((c,i)=>{
        const key=t.id+':'+i;
        if(c.live&&c.broken)warn('liveBrokenClause',key,{name:t.name,clause:c});
        if(c.live&&s.t-t.start<(c.phase||0))warn('earlyClause',key,{name:t.name,clause:c});
        if(c.live&&c.requires!==undefined&&!C.Diplomacy.requirementMet(s,t,c))warn('unmetLiveCondition',key,{name:t.name,clause:c,requirement:t.clauses[c.requires]});
        if(t.escrow!==undefined&&t.escrow< -1e-6)warn('negativeEscrow',t.id,{escrow:t.escrow});
      });
    }
    const b=s.geo&&s.geo.us;if(b){const delta=b.allocated-b.spent+b.refunded-b.cash;if(Math.abs(delta)>0.001||b.cash< -1e-6)warn('usBudgetLedger','USA',{delta,budget:{...b}});}
    for(const w of s.wars)m.wars.add(w.id);
    for(const [id,r]of Object.entries(s.reps))if(!initialReps.has(id)&&r.status==='member')m.newRepublics.add(id);
  }
  function snapshot(){return {t:s.t,date:C.dateStr(s.t),...C.Late.competition(s),gdp:s.econ.gdp,unionGDP:C.Economy.unionTotals(s).real,partySupport:s.partySupport,power:s.power,shortage:s.econ.shortage,activeWars:s.wars.filter(w=>w.active).length,activeTreaties:s.treaties.filter(t=>t.status==='active').length,activeSUOrgs:Object.values(s.orgs).filter(o=>o.active&&o.members.includes('SU')).length,newRepublics:[...m.newRepublics]};}
  function set(key,value){if(s.econ.policy[key]!==value)command('policy.'+key,()=>C.Economy.setPolicy(s,key,value));}
  function law(targets,force){for(const [key,to]of Object.entries(targets)){if(s.laws[key]===undefined||s.laws[key]===to||s.pendingLaws.some(x=>x.law===key))continue;let step=s.laws[key]+Math.sign(to-s.laws[key]);command('law.'+key,()=>C.Politics.proposeLaw(s,key,step,!!force&&s.power>=65));break;}}
  function war(){
    const ids=['IRN','AFG','FIN','TUR','NOR','CHN'],neighbors=C.neighbors(s,'SU');
    const target=ids.find(id=>s.countries[id]&&s.countries[id].alive&&s.countries[id].suStatus!=='soviet'&&neighbors.includes(id)&&!s.wars.some(w=>w.active&&(w.a.includes('SU')&&w.b.includes(id)||w.b.includes('SU')&&w.a.includes(id))));
    if(!target){observe('noAnnexationTarget');return;}
    let p=C.WarPlan.prep(s,target);if(!p||!p.mob)command('war.mob',()=>C.WarPlan.doPrep(s,target,'mob'));
    p=C.WarPlan.prep(s,target);if(!p||!p.pretext)command('war.pretext',()=>C.WarPlan.doPrep(s,target,'pretext'));
    if(s.t%12===0)command('war.propose',()=>C.WarPlan.propose(s,target,'annex',s.power>=75));
  }
  function diplomacy(advanced=true){
    const D=C.Diplomacy,G=C.Statesmanship,ids=['IND','EGY','YUG','IRN','FIN'],id=ids[Math.floor(s.t/12)%ids.length];
    const k=advanced?['org','support','port','base','guarantee','conditional','secret','conference','mediation','breach','crisis','trade'][Math.floor(s.t/6)%12]:'trade';
    if(k==='mediation'){
      const pair=Object.keys(s.pairs).find(k=>s.pairs[k]>0&&k.split('|').every(id=>C.Polity.real(s.countries[id])));
      if(!pair){observe('mediationUnavailable');return;}command('dip.mediate',()=>D.mediate(s,...pair.split('|'),'mediate'));return;
    }
    if(k==='breach'){
      const t=s.treaties.find(t=>t.status==='active'&&D.hasSU(t)&&t.clauses.some(c=>c.broken&&c.from!=='SU'&&!(c.responses&&c.responses.suspend!==undefined)));
      if(!t){observe('breachUnavailable');return;}command('dip.breach',()=>D.respond(s,t.id,t.clauses.findIndex(c=>c.broken&&c.from!=='SU'),'suspend'));return;
    }
    if(k==='crisis'){
      if(!s.crisis){observe('crisisUnavailable');return;}const r=command('dip.open.crisis',()=>G.open(s,'USA','crisis'));if(r.ok)command('dip.resolve',()=>G.resolveTalk(s,r.talk,'guarantee'));return;
    }
    if(k==='conference'){
      const pair=ids.filter(id=>C.Polity.real(s.countries[id])).slice(0,2);if(pair.length<2){observe('conferenceUnavailable');return;}
      const r=command('dip.convene',()=>D.convene(s,{parties:['SU',...pair],clauses:pair.map(id=>({type:'trade',from:'SU',to:id,lvl:2})),months:36}));
      if(r.ok)command('dip.conferenceRound',()=>D.conferenceRound(s,r.conference));return;
    }
    let target=id,clauses;
    if(k==='org'){
      target=Object.keys(s.countries).find(id=>C.Polity.real(s.countries[id])&&D.membership(s,'COMECON',id).canJoin);
      if(!target){observe('orgUnavailable');return;}
      clauses=[{type:'aid',from:'SU',to:target,amt:50},{type:'org_join',from:target,org:'COMECON',requires:0,phase:6}];
    }else{
      if(!C.Polity.real(s.countries[id])){observe('diplomaticActorGone');return;}
      if(k==='trade'||k==='secret')clauses=[{type:'trade',from:'SU',to:id,lvl:2},{type:'cultural',from:'SU',to:id}];
      else if(k==='guarantee')clauses=[{type:'security_guarantee',from:'SU',to:id},{type:'nonaggression',from:id,to:'SU'}];
      else if(k==='conditional')clauses=[{type:'aid',from:'SU',to:id,amt:50,phase:6},{type:'trade',from:'SU',to:id,lvl:2,requires:0}];
      else{clauses=[{type:'aid',from:'SU',to:id,amt:100},{type:k,from:id,to:'SU',requires:0}];if(k==='support')clauses[1].topic='un';}
    }
    command('dip.visit',()=>D.act(s,'visit',target));
    const open=command('dip.open.'+k,()=>G.open(s,target,k==='secret'?'secret':'summit'));if(!open.ok)return;
    const reply=command('dip.submit.'+k,()=>G.submit(s,open.talk,{parties:['SU',target],clauses,months:36,secret:k==='secret'}));if(!reply.ok)return;
    const talk=s.geo.talks.find(t=>t.id===open.talk);if(!talk||!talk.answer)return;
    m.responses[talk.answer.status]=(m.responses[talk.answer.status]||0)+1;
    if(['accepted','counter'].includes(talk.answer.status))command('dip.sign.'+k,()=>G.accept(s,open.talk));
  }
  function intel(){
    const targets=['FRA','ITA','EGY','TUR','IND'],id=targets[Math.floor(s.t/12)%targets.length],c=s.countries[id];if(!C.Polity.real(c))return;
    if(C.KGB.lvl(s,id)<2&&s.econ.reserves>500)command('intel.build',()=>C.KGB.build(s,id));
    const kind=['collect','press','fund','officers','elect','coup'][Math.floor(s.t/12)%6];
    if(!(s.kgb.prog[id]&&s.kgb.prog[id][kind]))command('intel.'+kind,()=>C.KGB.open(s,id,kind,{lvl:1,auto:false}));
  }
  function policy(){
    if(s.t%12===0){
      if(style==='conqueror'){set('defense',0.16);set('invest',0.16);}
      if(style==='economy'){set('invest',0.22);set('defense',0.06);set('science',0.025);}
      if(style==='nuclear'){set('defense',0.18);command('nuclear.priority',()=>C.Nuke.setPrio(s,2));}
      if(style==='reformer'){set('invest',0.18);set('social',0.09);set('defense',0.07);}
      if(style==='hardline'){set('defense',0.12);set('intel',0.015);set('invest',0.18);}
      if(style==='intelligence'){set('intel',0.018);set('defense',0.08);intel();}
      if(style==='balanced'){set('invest',0.18);set('defense',0.09);set('science',0.025);set('social',0.08);}
    }
    if(style==='conqueror'&&s.t%6===0)war();
    if(style==='diplomatic'&&s.t%6===0)diplomacy();
    if(style==='balanced'&&s.t%24===0)diplomacy(false);
    if(style==='reformer'&&s.t%24===0)law({planning:2,ownership:1,press:2,security:2,participation:2},false);
    if(style==='hardline'&&s.t%24===0)law({press:0,security:0,leadership:2,participation:0},true);
  }
  function decide(){let guard=0;while(s.decisions.length&&s.phase==='play'&&guard++<80){
    const d=s.decisions[0],opts=C.Events.options(s,d),valid=opts.map((x,i)=>!x.why?i:-1).filter(i=>i>=0),def=C.Events.defaultIdx(s,d);if(!valid.length)throw Error('noValidDecision: '+(d.ev||d.kind));
    let k=valid.includes(def)?def:valid[0],pattern;
    if(style==='historical'&&['gulag_amnesty','mar53_secretariat','beria_question'].includes(d.ev)&&valid.includes(0))k=0;
    else if(style==='diplomatic'&&d.kind==='proposal'&&valid.includes(0))k=0;
    else{
      if(style==='conqueror'&&d.ev!=='crisis_turn')pattern=/müdahale|seferber|destekle|kabul/i;
      if(style==='economy')pattern=/ticaret|yatırım|kademeli|uzlaş|reform/i;
      if(style==='reformer')pattern=/reform|kademeli|özgür|serbest|af |uzlaş|özerk/i;
      if(style==='hardline')pattern=/bastır|tutukla|disiplin|sıkı|merkezî|reddet/i;
      if(style==='intelligence')pattern=/istihbarat|gizli|izle|KGB|araştır/i;
      if(style==='balanced')pattern=/kademeli|uzlaş|müzakere|sınırlı|denge/i;
      if(d.ev==='crisis_turn'&&['nuclear','balanced','diplomatic'].includes(style))pattern=/müzakere|gizli kanal|uzlaş|geri adım/i;
      if(pattern){const pick=valid.find(i=>pattern.test(opts[i].t));if(pick!==undefined)k=pick;}
    }
    const result=C.Events.choose(s,d.id,k);if(!result.ok)throw Error('advertisedDecisionRejected: '+JSON.stringify({ev:d.ev,kind:d.kind,id:d.id,choice:k,msg:result.msg}));
    m.choices++;if(k!==def)m.nondefault++;m.choiceTrace.push({t:s.t,ev:d.ev||d.kind,id:d.id,choice:k,text:opts[k].t});if(m.choiceTrace.length>24)m.choiceTrace.shift();
  }if(s.decisions.length&&s.phase==='play')throw Error('harnessDecisionBudget80');}
  function run(limit=MAX){
    try{
      audit();m.snapshots.push(snapshot());let loops=0;
      while(s.t<limit&&s.phase==='play'){
        if(++loops>limit*3+10)throw Error('harnessLoopLimit');
        decide();if(s.phase!=='play')break;
        if(s.t%12===0)checkpoint={t:s.t,save:C.Save.serialize(s)};
        policy();decide();const before=s.t,tick=performance.now(),result=C.Turn.advanceMonth(s,decide);m.monthTimes.push(performance.now()-tick);
        if(!result.ok&&s.phase==='play')throw Error('monthAdvanceRejected: '+result.msg);
        if(s.t===before&&s.phase==='play')throw Error('calendarStall');audit();m.peakRss=Math.max(m.peakRss,process.memoryUsage().rss);
        if(s.t%60===0){const hash=C.Save.hash(s),loaded=C.Save.deserialize(C.Save.serialize(s));if(!loaded.ok)throw Error('saveRejected: '+loaded.msg);if(C.Save.hash(loaded.state)!==hash)throw Error('saveRoundtripChanged');m.roundtrips++;}
        if(s.t%120===0)m.snapshots.push(snapshot());
      }
    }catch(e){fault={message:e.message,stack:e.stack,t:s.t,guard:C.Guard.errors.slice(0,10),trace:m.commandTrace,decisions:m.choiceTrace,checkpointT:checkpoint.t};
      if(process.argv[2]==='--child'){const dir=path.join(OUT,'failures');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,style+'-'+seed+'.json'),JSON.stringify({...fault,checkpointSave:checkpoint.save},null,2));}
    }
    const final=snapshot();m.snapshots.push(final);const sorted=m.monthTimes.slice().sort((a,b)=>a-b),stats={months:sorted.length,meanMs:sorted.length?sorted.reduce((a,b)=>a+b,0)/sorted.length:0,p95Ms:sorted.length?sorted[Math.ceil(sorted.length*.95)-1]:0};
    return {source:SOURCE,version:C.VERSION,seed,style,label:LABELS[style],targetMonth:limit,targetDate:C.dateStr(limit),months:s.t,date:C.dateStr(s.t),phase:s.phase,outcome:fault?'technicalFailure':s.t>=limit?'targetReached':'naturalEnd',end:s.over&&s.over.type||null,endText:s.over&&s.over.text||null,fault,commands:m.commands,politicalResponses:m.responses,choices:m.choices,nondefault:m.nondefault,roundtrips:m.roundtrips,observations:m.observations,audit:Object.values(m.audit),snapshots:m.snapshots,final,warCount:m.wars.size,newRepublics:[...m.newRepublics],guardErrors:C.Guard.errors.length,elapsedMs:performance.now()-start,cpu:process.cpuUsage(cpu),peakRssMiB:m.peakRss/1048576,monthStats:stats,saveBytes:Buffer.byteLength(C.Save.serialize(s)),stateHash:C.Save.hash(s),worker:1,hardware:{cpu:require('os').cpus()[0].model,node:process.version}};
  }
  return {run,policy,audit,s,metrics:m};
}
if(require.main===module){
  const mode=process.argv[2];
  if(mode==='--child'){
    const seed=+process.argv[3],style=process.argv[4],limit=+(process.argv[5]||MAX);assert(STYLES.includes(style));process.stdout.write(JSON.stringify(make(seed,style).run(limit))+'\n');
  }else if(mode==='--batch'){
    const batch=+process.argv[3];assert(Number.isInteger(batch)&&batch>=0&&batch<10);fs.mkdirSync(OUT,{recursive:true});let errors=0;
    for(const style of STYLES){const result=cp.spawnSync(process.execPath,[__filename,'--child',String(SEEDS[batch]),style,String(MAX)],{cwd:ROOT,encoding:'utf8',timeout:180000,killSignal:'SIGKILL',maxBuffer:4*1024*1024,windowsHide:true});let row;
      try{if(result.error||result.status!==0)throw Error(result.error&&result.error.message||result.stderr||'child exit '+result.status);row=JSON.parse(result.stdout.trim());}catch(e){row={source:SOURCE,seed:SEEDS[batch],style,label:LABELS[style],outcome:'harnessFailure',fault:{message:e.message},worker:1};}
      if(['technicalFailure','harnessFailure'].includes(row.outcome))errors++;
      fs.writeFileSync(path.join(OUT,SEEDS[batch]+'-'+style+'.json'),JSON.stringify(row,null,2));console.log(JSON.stringify({seed:row.seed,style,outcome:row.outcome,months:row.months,end:row.end,audits:row.audit&&row.audit.length,fault:row.fault&&row.fault.message}));
    }
    console.log('Batch '+batch+':10 vaka tamamlandı; teknik/harness hata '+errors);process.exitCode=errors?1:0;
  }else if(mode==='--self-test'){
    for(const style of STYLES){const h=make(1953,style);h.policy();h.audit();assert(h.metrics.commands||style==='passive');}
    for(const style of ['conqueror','diplomatic','passive']){const row=make(1953,style).run(2);assert.equal(row.outcome,'targetReached',JSON.stringify(row.fault));assert.equal(row.months,2);}
    console.log('GEÇTİ 10 politika API kontrolü +3 kısa2ay koşusu; tek worker');
  }else throw Error('Açık mod gerekli: --self-test / --batch 0..9 / --child seed style [max-months]');
}
module.exports={make,STYLES,SEEDS,LABELS,SOURCE,MAX};
