// Bölgelerin değdiği toprakları harita geometrisinden çıkarır; çıktı src/data/regions.js içindeki CW.REGN. Kullanım (depo kökünden): node tools/harita/komsu.cjs
const fs=require('fs'),vm=require('vm');const CW=require(process.cwd()+'/tests/load.cjs')();const c={CW,Math,console};vm.createContext(c);
for(const f of ['data/geo.js','data/regions.js','ui/earcut.js','ui/mapcolor.js','ui/mapgeo.js'])vm.runInContext(fs.readFileSync('src/'+f,'utf8'),c);
const G=CW.MapGeo.load(),N={};const add=(r,t)=>{if(!r||!t||t==='x')return;(N[r]=N[r]||new Set()).add(t);};
G.LN.forEach(l=>{if(l.b<0)return;const a=G.PC[l.a],b=G.PC[l.b];if(a.t!==b.t){add(a.r,b.t);add(b.r,a.t);}});
// deniz: en yakın kıyı noktası 1,2 dereceden yakınsa (ada ve boğaz)
const pts=p=>{const o=[];p.polys.forEach(P=>{const r=P.r[0];for(let i=0;i<r.length;i+=2)o.push([r[i],r[i+1]]);});return o;};const PT=G.PC.map(pts);
G.PC.forEach((p,i)=>{if(!p.r)return;const A=PT[i];G.PC.forEach((q,j)=>{if(q.t===p.t||q.t==='x'||N[p.r]&&N[p.r].has(q.t))return;if(Math.abs(p.lat-q.lat)>40)return;const B=PT[j];let hit=false;for(let a=0;a<A.length&&!hit;a+=2)for(let b=0;b<B.length;b+=2){const dy=A[a][1]-B[b][1];if(dy>1.2||dy<-1.2)continue;let dx=Math.abs(A[a][0]-B[b][0]);if(dx>180)dx=360-dx;if(Math.hypot(dx*Math.cos(A[a][1]*Math.PI/180),dy)<1.2){hit=true;break;}}if(hit)add(p.r,q.t);});});
const o={};CW.REGIONS.forEach(r=>{o[r.id]=[...(N[r.id]||[])].sort();});console.log(JSON.stringify(o));
