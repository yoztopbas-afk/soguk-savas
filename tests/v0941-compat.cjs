// Eski kaynaklardan gerçek şema kayıtları ve varsa özgün1978 dosyaları salt okunur açılır.
const fs=require('fs'),path=require('path'),assert=require('assert'),C=require('./load.cjs')(),rows=[];
function verify(raw,label){const loaded=C.Save.deserialize(raw);assert(loaded.ok,loaded.msg);assert(!/undefined|\[object Object\]/.test(loaded.msg),'Onarım bildiriminde bozuk ad: '+label);const s=loaded.state,hash=C.Save.hash(s);for(const m of C.Save.MIGRATIONS)m.fn(s,[]);assert.equal(C.Save.hash(s),hash,'migrasyon idempotent: '+label);const again=C.Save.deserialize(C.Save.serialize(s));assert(again.ok,again.msg);assert.equal(C.Save.hash(again.state),hash);rows.push({label,month:s.t,migration:s.mig,treasury:s.econ.treasury||0,roundtrip:true,idempotent:true,repairs:loaded.fixed||loaded.fixes||[]});return s;}
if(process.argv[2]==='--files'){
 const dir=process.argv[3];for(const name of ['soguk-savas-1978-7.json','GPT_Soguk_Savas_Aktif_1978.json']){const file=path.join(dir,name),raw=fs.readFileSync(file,'utf8');verify(raw,name);assert.equal(fs.readFileSync(file,'utf8'),raw);}
 fs.writeFileSync(process.argv[4],JSON.stringify({readOnly:true,rows},null,2));
}else if(process.argv[2]==='--sources'){
 for(const version of ['v092','v093','v094']){const root=path.resolve('validation/'+version+'-base'),A=require(path.join(root,'tests/load.cjs'))(),s=A.newGame({seed:20261215});s.econ.treasury=25;
  const r=A.Diplomacy.sign(s,{parties:['SU','CHN'],clauses:[{type:'org_join',from:'CHN',org:'COMECON',phase:6}],months:12});assert(r.ok,r.msg);
  const next=verify(A.Save.serialize(s),version+' sentetik25ruble + bekleyen gerçek katılım');
  for(const k of ['econ','treaties','rel','wars','crisis','orgs','memory','tmem','rng','uid','decisions'])assert.equal(JSON.stringify(next[k]),JSON.stringify(s[k]),version+' '+k);
  assert.equal(next.econ.treasury,25);assert.equal(next.econ.treasuryUse,undefined);assert.equal(C.Save.VERSION,3);assert.equal(C.Save.SCHEMA,'0.9');
 }
 fs.writeFileSync(process.argv[3],JSON.stringify({schema:'VERSION3 / SCHEMA0.9',rows},null,2));
}else throw Error('Açık mod gerekli: --files dir out / --sources out');
console.log(JSON.stringify(rows));
