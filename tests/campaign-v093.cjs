// 12 bağımsız kampanya; aynı anda tek alt süreç. Yalnız açık CI göreviyle çalışır.
const cp=require('child_process'),fs=require('fs'),path=require('path');
const styles=['aggressive','diplomatic','economy','historical','passive','nuclear'];
if(process.argv[2]!=='--child'){
  const rows=[];
  for(let i=0;i<12;i++){
    const style=styles[i%6],seed=9301+i*79;
    const r=cp.spawnSync(process.execPath,[__filename,'--child',String(seed),style],{encoding:'utf8',timeout:180000,maxBuffer:2*1024*1024,windowsHide:true});
    if(r.error||r.status!==0) {console.error('Kampanya başarısız',seed,style,r.error?.message,r.stdout,r.stderr);process.exit(1);}
    const row=JSON.parse(r.stdout.trim());rows.push(row);console.log(JSON.stringify(row));
  }
  fs.mkdirSync(path.join(__dirname,'../validation'),{recursive:true});fs.writeFileSync(path.join(__dirname,'../validation/campaigns.json'),JSON.stringify(rows,null,2));
  console.log('Toplam: 12 tam kampanya (hedefe veya gerçek oyun sonuna kadar), tek worker');
}else{
  const CW=require('./load.cjs')(),AP=require('./autoplay.cjs'),seed=+process.argv[3],style=process.argv[4],s=CW.newGame({seed,leader:'malenkov'});
  const start=performance.now(),cpu=process.cpuUsage();let actions=0,rejected=0,choices=0,nondefault=0,offers=0,agreements=0,peak=0,loops=0;
  CW.Guard.test=true;CW.Guard.errors.length=0;
  function action(r){if(r?.ok)actions++;else rejected++;}
  function decide(){let guard=0;while(s.decisions.length&&s.phase==='play'&&guard++<40){const d=s.decisions[0],opts=CW.Events.options(s,d),def=CW.Events.defaultIdx(s,d);let k=def;
    if(style==='historical'&&['gulag_amnesty','mar53_secretariat','beria_question'].includes(d.ev)) k=0;
    else if(style==='diplomatic'&&d.kind==='proposal') k=0;
    else if(style==='aggressive'&&d.ev!=='crisis_turn') k=opts.findIndex(x=>!x.why&&/destekle|müdahale|kabul|yardım/i.test(x.t));
    else if(style==='economy') k=opts.findIndex(x=>!x.why&&/ticaret|yatırım|reform|kademeli|uzlaş/i.test(x.t));
    else if(style==='nuclear'&&d.ev==='crisis_turn') k=opts.findIndex(x=>!x.why&&/müzakere|gizli kanal|uzlaş|geri adım/i.test(x.t));
    if(k<0||!opts[k]||opts[k].why)k=def;if(!opts[k]||opts[k].why)k=opts.findIndex(x=>!x.why);
    const r=CW.Events.choose(s,d.id,k);if(!r.ok)throw Error('Uygulanamayan karar '+d.ev+' '+r.msg);choices++;if(k!==def)nondefault++;
  }if(s.decisions.length&&guard>=40)throw Error('Karar kuyruğu ilerlemiyor');}
  while(s.t<634&&s.phase==='play'&&loops++<1500){decide();if(s.t%12===0){
    if(style==='economy'){action(CW.Economy.setPolicy(s,'invest',0.2));action(CW.Economy.setPolicy(s,'defense',0.07));}
    if(style==='nuclear'){action(CW.Economy.setPolicy(s,'defense',0.18));action(CW.Nuke.setPrio(s,2));}
    if(style==='aggressive'){action(CW.Economy.setPolicy(s,'defense',0.15));const target=['IRN','FIN','AFG'].find(id=>s.countries[id]?.alive&&s.countries[id].suStatus!=='soviet');if(target){action(CW.WarPlan.doPrep(s,target,'mob'));action(CW.WarPlan.doPrep(s,target,'pretext'));action(CW.WarPlan.propose(s,target,'regime',false));}}
    if(style==='diplomatic'){const ids=['IND','EGY','YUG','IRN','FIN'],id=ids[Math.floor(s.t/12)%ids.length];if(s.countries[id]?.alive){action(CW.Diplomacy.act(s,'visit',id));const o=CW.Statesmanship.open(s,id,'summit');action(o);if(o.ok){action(CW.Statesmanship.submit(s,o.talk,{parties:['SU',id],clauses:[{type:'trade',from:'SU',to:id,lvl:2},{type:'cultural',from:'SU',to:id}],months:60}));const r=CW.Statesmanship.accept(s,o.talk);action(r);if(r.ok)agreements++;}}}
  }
    const before=s.t,r=CW.Turn.advanceMonth(s,decide);if(!r.ok&&s.phase==='play')throw Error('Ay ilerlemedi: '+r.msg);if(s.t===before&&s.phase==='play')throw Error('Takvim durdu');
    if(s.t%60===0){const bad=AP.badNumbers(s);if(bad.length)throw Error(bad.join(';'));const saved=CW.Save.deserialize(CW.Save.serialize(s));if(!saved.ok)throw Error(saved.msg);}
    peak=Math.max(peak,process.memoryUsage().rss);offers+=s.geo.offers.filter(o=>o.start===s.t&&o.public).length;
  }
  const bad=AP.badNumbers(s);if(bad.length||CW.Guard.errors.length)throw Error('Bütünlük: '+JSON.stringify({bad,guard:CW.Guard.errors.slice(0,3)}));if(s.phase==='play'&&s.t<634)throw Error('Kampanya yarım kaldı');
  const b=s.geo.us;console.log(JSON.stringify({seed,style,months:s.t,date:CW.dateStr(s.t),phase:s.phase,end:s.over?.type||null,actions,rejected,choices,nondefault,offers,agreements,guard:0,invalid:0,unapplied:0,gdp:s.econ.gdp,reserves:s.econ.reserves,usBudget:b,saveBytes:Buffer.byteLength(CW.Save.serialize(s)),elapsedMs:performance.now()-start,cpu:process.cpuUsage(cpu),peakRssMiB:peak/1048576,worker:1}));
}
