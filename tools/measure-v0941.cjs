// Aynı CI CPU/Node üzerinde iki sıralı634ay ölçüm ve küçük müdahalesiz eşdeğerlik kontrolü.
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert'),os=require('os'),H=require('../tests/v0941-helpers.cjs');
const base=path.resolve('validation/v094-base'),out=path.resolve(process.env.PERF_OUT||'docs/raporlar/v0941-performance');
function load(which){return require(which==='current'?'../tests/load.cjs':path.join(base,'tests/load.cjs'))();}
if(process.argv[2]==='--child'){
 const which=process.argv[3],C=load(which),s=C.newGame({seed:7,leader:'malenkov'}),times=[],started=performance.now();let rss=0;
 C.Guard.test=false;
 while(s.t<634&&s.phase==='play'){const year=C.year(s.t),tick=performance.now(),r=C.Turn.advanceMonth(s,x=>H.decide(C,x));if(!r.ok&&s.phase==='play')throw Error(r.msg);times.push({year,ms:performance.now()-tick});rss=Math.max(rss,process.memoryUsage().rss);}
 function stats(rows){const a=rows.map(r=>r.ms).sort((a,b)=>a-b);return {months:a.length,meanMs:a.length?a.reduce((n,x)=>n+x,0)/a.length:null,p95Ms:a.length?a[Math.ceil(a.length*.95)-1]:null};}
 const row={which,source:which==='baseline'?'c7548fd05a8dfbd2dee12ad14b60c72ce0a8b95c':cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),cpu:os.cpus()[0].model,logicalCpus:os.cpus().length,node:process.version,seed:7,worker:1,months:s.t,outcome:s.t>=634?'targetReached':s.over?.type,elapsedMs:performance.now()-started,rssMiB:rss/1048576,first1953:stats(times.filter(r=>r.year===1953)),years1990:stats(times.filter(r=>r.year>=1990&&r.year<2000)),all:stats(times),saveBytes:Buffer.byteLength(C.Save.serialize(s)),badNumbers:require('../tests/autoplay.cjs').badNumbers(s),final:H.metrics(C,s)};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,which+'.json'),JSON.stringify(row,null,2));console.log(JSON.stringify({which,months:row.months,meanMs:row.all.meanMs,rssMiB:row.rssMiB,saveBytes:row.saveBytes}));assert(!row.badNumbers.length);assert.equal(s.t,634,'Ölçüm hedefe ulaşmadı; eksik yıllar başarı sayılmaz');
}else if(process.argv[2]==='--idle'){
 const A=load('baseline'),B=load('current'),a=A.newGame({seed:94001}),b=B.newGame({seed:94001});
 for(let i=0;i<12;i++){a.t++;b.t++;A.Economy.month(a);B.Economy.month(b);assert.deepEqual(JSON.parse(JSON.stringify(b.econ)),JSON.parse(JSON.stringify(a.econ)));assert.equal(a.rng,b.rng);}
 const row={months:12,seed:94001,mode:'yalnız ortak Economy.month; hazine kullanılmıyor, iki kaynak ekonomik alanları ve RNG birebir eşit',equal:true};fs.writeFileSync(path.join(out,'unused-equivalence.json'),JSON.stringify(row,null,2));console.log('GEÇTİ kullanılmayan hazine:12ay ekonomi/RNG eşdeğerliği');
}else if(process.argv[2]==='--run'){
 fs.mkdirSync(out,{recursive:true});for(const args of [['--child','baseline'],['--child','current'],['--idle']]){const r=cp.spawnSync(process.execPath,[__filename,...args],{stdio:'inherit',timeout:180000,killSignal:'SIGKILL',windowsHide:true});if(r.error||r.status!==0)throw Error(r.error?.message||'Ölçüm çıkışı '+r.status);}
}else throw Error('Açık mod gerekli: --run');
