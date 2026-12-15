//100koşusunda gözlenen bulguların küçük yeniden üretimleri. Oyunu düzeltmez.
const assert=require('assert'),C=require('./load.cjs')();
const s=C.newGame({seed:94001});s.rel.IRN.SU.trust=-99;
const r=C.WarPlan.doPrep(s,'IRN','pretext');
assert(r.ok,r.msg);assert.equal(s.rel.IRN.SU.trust,-107);
const violation=C.Guard.check(s).find(x=>x.path==='rel.IRN.SU.trust');assert(violation);
console.log(JSON.stringify({finding:'B001',status:'confirmed',fixture:'Kurgusal sınır fixture:IRN güveni-99',command:'CW.WarPlan.doPrep(s,IRN,pretext)',ok:r.ok,before:-99,after:s.rel.IRN.SU.trust,violation,observedCampaign:{seed:94001,style:'conqueror',month:331},source:'src/sim/warplan.js:141'}));
