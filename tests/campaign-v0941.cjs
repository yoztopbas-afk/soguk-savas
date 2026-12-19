// Sınırlı beş politika karşılaştırması; büyük seed matrisi değil. Tek alt süreç.
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert'),H=require('./v0941-helpers.cjs');
const policies=['save','invest','welfare','reform','repay'];
function run(policy,mode,limit){
 const C=require('./load.cjs')(),E=C.Economy,s=C.newGame({seed:20261215,leader:'malenkov'}),start=performance.now(),events=[],snapshots=[];let fault=null;
 C.Guard.test=true;C.Guard.reset();H.decide(C,s);
 // Ortak mali disiplin botu; oyun katsayıları değişmez. Kontrollü örnekler açıkça kurgusaldır.
 for(const [k,v]of Object.entries({defense:.06,invest:.1,social:.04,science:.01,intel:.005})){const r=E.setPolicy(s,k,v);assert(r.ok,r.msg);}
 if(mode==='controlled'){s.econ.treasury=100;s.econ.sec.social.K*=8;s.pendingLaws.push({law:'prices',to:1,left:1,total:1});}
 const initial=H.metrics(C,s);let opportunities=0,success=0,rejected=0,roundtrips=0;
 try{while(s.t<limit&&s.phase==='play'){
   H.decide(C,s);
   if(s.t%12===0&&policy!=='save'){
     if(policy==='reform'&&s.laws.prices===0&&!s.pendingLaws.some(p=>p.law==='prices')){const r=C.Politics.proposeLaw(s,'prices',1,false);events.push({t:s.t,kind:'priceLaw',ok:r.ok,msg:r.msg});}
     const info=E.treasuryInfo(s);if(info.available>.4){opportunities++;let amount=info.available*.25;
       const spec={kind:policy==='invest'?'invest':policy,amount,target:policy==='invest'?'heavy':mode==='controlled'?'services':'consumer'};
       if(policy==='repay')amount=spec.amount=Math.min(amount,s.econ.domDebt||0);
       if(amount>0){const r=E.useTreasury(s,spec);if(r.ok)success++;else rejected++;events.push({t:s.t,kind:spec.kind,target:spec.target,amount,ok:r.ok,msg:r.msg});}
     }
   }
   H.decide(C,s);const r=C.Turn.advanceMonth(s,x=>H.decide(C,x));if(!r.ok&&s.phase==='play')throw Error(r.msg);
   if(C.Guard.errors.length)throw Error('Guard: '+JSON.stringify(C.Guard.errors.slice(0,2)));
   const bad=require('./autoplay.cjs').badNumbers(s);if(bad.length)throw Error(bad.slice(0,2).join(';'));
   const L=s.econ.treasuryUse;if(L&&Math.abs(L.committed-L.spent-L.refunded-L.projects.reduce((n,p)=>n+p.remaining,0))>1e-6)throw Error('Hazine fon defteri eşit değil');
   if(s.t%12===0)snapshots.push(H.metrics(C,s));
   if(s.t%60===0){const hash=C.Save.hash(s),load=C.Save.deserialize(C.Save.serialize(s));assert(load.ok,load.msg);assert.equal(C.Save.hash(load.state),hash);roundtrips++;}
 }}catch(e){fault={t:s.t,message:e.message,guard:C.Guard.errors.slice(0,3)};}
 return {seed:20261215,policy,mode,fixture:mode==='controlled'?'Kurgusal nakit100, sosyal sermaye8kat, onaylı1aylık fiyat yasası; ortak başlangıç':'Gerçek yeni oyun; ek nakit/sermaye verilmez. Ortak mali disiplin politikaları uygulanır.',target:limit,months:s.t,date:C.dateStr(s.t),outcome:fault?'technicalFailure':s.t>=limit?'targetReached':'naturalEnd',end:s.over?.type||null,fault,initial,final:H.metrics(C,s),opportunities,success,rejected,roundtrips,events,snapshots,elapsedMs:performance.now()-start,saveBytes:Buffer.byteLength(C.Save.serialize(s)),stateHash:C.Save.hash(s)};
}
if(process.argv[2]==='--child')process.stdout.write(JSON.stringify(run(process.argv[3],process.argv[4],+process.argv[5])));
else if(process.argv[2]==='--self-test'){for(const p of policies){const r=run(p,'controlled',2);assert(!r.fault,JSON.stringify(r.fault));assert.equal(r.months,2);}console.log('GEÇTİ beş kontrollü politika ×2ay; tek worker');}
else if(process.argv[2]==='--run'){
 const out=path.resolve(process.argv[3]||'docs/raporlar/v0941-campaigns.json'),rows=[];
 for(const mode of ['controlled','full'])for(const p of policies){const r=cp.spawnSync(process.execPath,[__filename,'--child',p,mode,mode==='controlled'?'36':'634'],{encoding:'utf8',timeout:180000,killSignal:'SIGKILL',windowsHide:true,maxBuffer:4*1024*1024});if(r.error||r.status!==0)throw Error(r.error?.message||r.stderr||'child exit '+r.status);const row=JSON.parse(r.stdout);rows.push(row);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({worker:1,seed:20261215,method:'5×36 kontrollü ay +5×634 üst sınır gerçek kampanya; yılda bir mevcut kullanılabilir hazinenin %25ini harcayan basit botlar; gerçek doğal son korunur',campaigns:rows},null,2));console.log(JSON.stringify({mode,p,month:row.months,outcome:row.outcome,success:row.success,spent:row.final.spent,fault:row.fault}));}
 if(rows.some(r=>r.fault))process.exitCode=1;
}else throw Error('Açık mod gerekli: --self-test / --run [json]');
