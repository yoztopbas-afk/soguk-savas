// Beş bildirilen kusuru eski, değişmemiş V094 kaynağında doğrular; yeni oyunda çalıştırılmaz.
const assert=require('assert'),path=require('path');
assert(process.argv[2],'Eski kaynak kökü açıkça gerekli');
const C=require(path.resolve(process.argv[2],'tests/load.cjs'))(),D=C.Diplomacy,G=C.Statesmanship;
function ng(){return C.newGame({seed:20261215});}
function sign(s,clauses,parties=['SU','CHN'],extra={}){let r=D.sign(s,{geo:true,parties,clauses,months:12,...extra});assert(r.ok,r.msg);return s.treaties.find(t=>t.id===r.treaty);}
const out={fixture:'Sentetik kontrollü örnekler; tarihsel veri değil',source:process.argv[2],seed:20261215,findings:[]};
{let s=ng();s.rel.CHN.SU.trust=0;let t=sign(s,[{type:'aid',from:'SU',to:'CHN',amt:120,condition:{kind:'trust',id:'CHN',sp:'SU',min:100}}]);s.t=12;D.tickTreaty(s,t);assert.equal(G.reliability(s,'SU'),.62);out.findings.push({id:1,delivered:t.clauses[0].delivered||0,credibility:G.reliability(s,'SU')});}
{let s=ng(),t=sign(s,[{type:'org_join',from:'CHN',org:'COMECON',phase:6}],['POL','CHN'],{secret:true,name:'Kurgusal gizli üyelik'}),m=D.membership(s,'COMECON','CHN');assert(!D.visible(s,t));assert(m.reason.includes(t.name));out.findings.push({id:2,visible:D.visible(s,t),membership:m});}
{let s=ng(),t=sign(s,[{type:'org_join',from:'CHN',org:'COMECON',phase:12}]);s.t=12;D.tickTreaty(s,t);assert(!C.isMember(s,'COMECON','CHN'));out.findings.push({id:3,accepted:true,status:t.status,member:C.isMember(s,'COMECON','CHN')});}
{let s=ng(),cl=[{type:'org_maintain',from:'POL',org:'COMECON'}];sign(s,cl,['SU','POL']);let mem=s.memory.length;sign(s,cl,['SU','POL']);assert(s.memory.length>mem);out.findings.push({id:4,acceptedTwice:true,additionalMemory:s.memory.length-mem});}
{let s=ng(),t=sign(s,[{type:'org_join',from:'CHN',org:'COMECON'}],['POL','CHN'],{secret:true});assert(C.isMember(s,'COMECON','CHN'));assert(!t.revealed);let before=D.visible(s,t);D.monthSecrets(s);assert(t.revealed);out.findings.push({id:5,publicMember:true,visibleBeforeMonthlyCheck:before,fullyRevealedAfterCheck:!!t.revealed});}
{const s=ng(),text=D.clauseState(s,{status:'active',start:0},{type:'org_join',state:'failed'});assert(text.includes('undefined'));sign(s,[{type:'trade',from:'SU',to:'CHN',lvl:1}]);assert.throws(()=>C.Events.DEFS.treaty_breach.text(s));out.findings.push({id:'legacy-text',fixture:'Eski kayıt:failed nedeni ve olay ctx metadata’sı eksik;en az bir gerçek anlaşma var',text,missingEventContextThrows:true});}
if(process.argv[3]){const r=C.Save.deserialize(require('fs').readFileSync(process.argv[3],'utf8'));assert(r.ok,r.msg);assert(r.msg.includes('undefined'));out.findings.push({id:'real-1978-notice',file:path.basename(process.argv[3]),messageContainsUndefined:true,root:'Askerî yardım migrasyonu adı düzeltmeden önce fixed mesajına eski adı yazıyor'});}
console.log(JSON.stringify(out,null,2));
