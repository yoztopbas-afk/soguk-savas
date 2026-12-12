// Harita verisi üretici: Natural Earth 1:110m (world-atlas, ISC) -> 1953 bölgeleri (src/data/mapdata.js)
// Çalıştırma: node tools/build-map.cjs   (yalnızca geliştirme sırasında; çıktı repoda hazır)
const topo = require('world-atlas/countries-110m.json');
const tc = require('topojson-client');
const d3 = require('d3-geo');
const pc = require('polygon-clipping');
const fs = require('fs');

const CODES = {"Fiji":"FJI","Tanzania":"TZA","W. Sahara":"ESH","Canada":"CAN","United States of America":"USA","Kazakhstan":"KAZ","Uzbekistan":"UZB","Papua New Guinea":"PNG","Indonesia":"IDN","Argentina":"ARG","Chile":"CHL","Dem. Rep. Congo":"COD","Somalia":"SOM","Kenya":"KEN","Sudan":"SDN","Chad":"TCD","Haiti":"HTI","Dominican Rep.":"DOM","Russia":"RUS","Bahamas":"BHS","Falkland Is.":"FLK","Norway":"NOR","Greenland":"GRL","Timor-Leste":"TLS","South Africa":"ZAF","Lesotho":"LSO","Mexico":"MEX","Uruguay":"URY","Brazil":"BRA","Bolivia":"BOL","Peru":"PER","Colombia":"COL","Panama":"PAN","Costa Rica":"CRI","Nicaragua":"NIC","Honduras":"HND","El Salvador":"SLV","Guatemala":"GTM","Belize":"BLZ","Venezuela":"VEN","Guyana":"GUY","Suriname":"SUR","France":"FRA","Ecuador":"ECU","Puerto Rico":"PRI","Jamaica":"JAM","Cuba":"CUB","Zimbabwe":"ZWE","Botswana":"BWA","Namibia":"NAM","Senegal":"SEN","Mali":"MLI","Mauritania":"MRT","Benin":"BEN","Niger":"NER","Nigeria":"NGA","Cameroon":"CMR","Togo":"TGO","Ghana":"GHA","Côte d'Ivoire":"CIV","Guinea":"GIN","Guinea-Bissau":"GNB","Liberia":"LBR","Sierra Leone":"SLE","Burkina Faso":"BFA","Central African Rep.":"CAF","Congo":"COG","Gabon":"GAB","Eq. Guinea":"GNQ","Zambia":"ZMB","Malawi":"MWI","Mozambique":"MOZ","eSwatini":"SWZ","Angola":"AGO","Burundi":"BDI","Israel":"ISR","Lebanon":"LBN","Madagascar":"MDG","Palestine":"PSE","Gambia":"GMB","Tunisia":"TUN","Algeria":"DZA","Jordan":"JOR","United Arab Emirates":"ARE","Qatar":"QAT","Kuwait":"KWT","Iraq":"IRQ","Oman":"OMN","Vanuatu":"VUT","Cambodia":"KHM","Thailand":"THA","Laos":"LAO","Myanmar":"MMR","Vietnam":"VNM","North Korea":"PRK","South Korea":"KOR","Mongolia":"MNG","India":"IND","Bangladesh":"BGD","Bhutan":"BTN","Nepal":"NPL","Pakistan":"PAK","Afghanistan":"AFG","Tajikistan":"TJK","Kyrgyzstan":"KGZ","Turkmenistan":"TKM","Iran":"IRN","Syria":"SYR","Armenia":"ARM","Sweden":"SWE","Belarus":"BLR","Ukraine":"UKR","Poland":"POL","Austria":"AUT","Hungary":"HUN","Moldova":"MDA","Romania":"ROU","Lithuania":"LTU","Latvia":"LVA","Estonia":"EST","Germany":"DEU","Bulgaria":"BGR","Greece":"GRC","Turkey":"TUR","Albania":"ALB","Croatia":"HRV","Switzerland":"CHE","Luxembourg":"LUX","Belgium":"BEL","Netherlands":"NLD","Portugal":"PRT","Spain":"ESP","Ireland":"IRL","New Caledonia":"NCL","Solomon Is.":"SLB","New Zealand":"NZL","Australia":"AUS","Sri Lanka":"LKA","China":"CHN","Taiwan":"TWN","Italy":"ITA","Denmark":"DNK","United Kingdom":"GBR","Iceland":"ISL","Azerbaijan":"AZE","Georgia":"GEO","Philippines":"PHL","Malaysia":"MYS","Brunei":"BRN","Slovenia":"SVN","Finland":"FIN","Slovakia":"SVK","Czechia":"CZE","Eritrea":"ERI","Japan":"JPN","Paraguay":"PRY","Yemen":"YEM","Saudi Arabia":"SAU","N. Cyprus":"NCY","Cyprus":"CYP","Morocco":"MAR","Egypt":"EGY","Libya":"LBY","Ethiopia":"ETH","Djibouti":"DJI","Somaliland":"SML","Uganda":"UGA","Rwanda":"RWA","Bosnia and Herz.":"BIH","Macedonia":"MKD","Serbia":"SRB","Montenegro":"MNE","Kosovo":"XKX","Trinidad and Tobago":"TTO","S. Sudan":"SSD"};
const SKIP = new Set(['Antarctica','Fr. S. Antarctic Lands']);

const fc = tc.feature(topo, topo.objects.countries);
const nb = tc.neighbors(topo.objects.countries.geometries);
const geoms = topo.objects.countries.geometries;
const box = (x0,y0,x1,y1)=>[[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]]];
const toMP = g => g.type==='Polygon'?[g.coordinates]:g.coordinates;
const asGeom = mp => ({type:'MultiPolygon',coordinates:mp.map(poly=>poly.map(r=>r.slice().reverse()))}); // d3 küresel sarım yönü

let terr = []; // {id, geom, srcIdx}
fc.features.forEach((f,i)=>{
  const n=f.properties.name; if(SKIP.has(n)) return;
  const code=CODES[n]; if(!code) throw new Error('kod yok '+n);
  if(code==='RUS'){
    let rest = toMP(f.geometry).map(poly=>poly.map(r=>r.map(([x,y])=>[x<0?x+360:x,y]))); // antimeridyen düzeltmesi
    // 1953: Kırım RSFSR'ye bağlı (Şubat 1954'te Ukrayna SSC'ye devredildi). Yarımada ayrı bölge olarak kesilir.
    { const cb=box(32.2,44.2,36.62,46.12); const cri=pc.intersection(rest,cb); if(cri.length) terr.push({id:'KRM',geom:asGeom(cri),src:i}); rest=pc.difference(rest,cb); }
    const parts=[['R_KFS',box(29,60.8,37.5,66.8)],['R_SOU',box(30,40,48.5,51.3)],['R_MOS',box(30,50,44,57.5)],
      ['R_LEN',box(19,54,44,82)],['R_VOL',box(44,44,56,58.5)],['R_NOR',box(44,58.5,66,82)],['R_URA',box(56,44,66,58.5)],
      ['R_WSB',box(66,40,90,82)],['R_ESB',box(90,40,120,82)]];
    for(const [id,b] of parts){ const piece=pc.intersection(rest,b); if(piece.length) terr.push({id,geom:asGeom(piece),src:i}); rest=pc.difference(rest,b);}    
    terr.push({id:'R_FEA',geom:asGeom(rest),src:i});
  } else if(code==='DEU'){
    const ddr=[[[10.9,54.0],[10.75,53.6],[10.6,53.4],[11.0,53.1],[10.6,52.85],[10.95,52.6],[11.0,52.3],[10.6,52.0],[10.55,51.6],[10.0,51.4],[9.95,51.0],[10.2,50.6],[10.6,50.35],[11.25,50.4],[11.9,50.4],[12.2,50.3],[13,49],[16,49],[16,55.5],[10.9,55.5],[10.9,54.0]]];
    const g=toMP(f.geometry);
    terr.push({id:'DDR',geom:asGeom(pc.intersection(g,ddr)),src:i});
    terr.push({id:'BRD',geom:asGeom(pc.difference(g,ddr)),src:i});
  } else if(code==='VNM'){
    const g=toMP(f.geometry);
    terr.push({id:'VNN',geom:asGeom(pc.intersection(g,box(100,17,112,25))),src:i});
    terr.push({id:'VNS',geom:asGeom(pc.difference(g,box(100,17,112,25))),src:i});
  } else terr.push({id:code,geom:f.geometry,src:i});
});

const W=2000,H=1000;
const proj=d3.geoNaturalEarth1().fitExtent([[10,10],[W-10,H-10]],{type:'FeatureCollection',features:terr.map(t=>({type:'Feature',geometry:t.geom}))});
const path=d3.geoPath(proj).digits(1);
const bb={};
const out=terr.map(t=>{
  const feat={type:'Feature',geometry:t.geom};
  const b=path.bounds(feat); bb[t.id]=b;
  // etiket noktası: en büyük poligonun merkezi
  let best=null,ba=-1; for(const poly of toMP(t.geom)){const f={type:'Feature',geometry:{type:'Polygon',coordinates:poly}};const a=path.area(f); if(a>ba){ba=a;best=f;}}
  const c=path.centroid(best);
  return {id:t.id,d:path(feat),c:[Math.round(c[0]),Math.round(c[1])],a:Math.round(path.area(feat)),src:t.src};
});
// komşuluk
const bySrc={}; out.forEach(o=>(bySrc[o.src]=bySrc[o.src]||[]).push(o.id));
const near=(a,b)=>{const A=bb[a],B=bb[b];return !(A[1][0]<B[0][0]-2||B[1][0]<A[0][0]-2||A[1][1]<B[0][1]-2||B[1][1]<A[0][1]-2);};
const N={};
out.forEach(o=>{
  const s=new Set();
  (nb[o.src]||[]).forEach(j=>(bySrc[j]||[]).forEach(id=>{if(near(o.id,id)) s.add(id);}));
  (bySrc[o.src]||[]).forEach(id=>{if(id!==o.id&&near(o.id,id)) s.add(id);});
  N[o.id]=[...s];
});
N['KRM']=['R_SOU','UKR'];Object.keys(N).forEach(k=>{if(k!=='KRM')N[k]=N[k].filter(x=>x!=='KRM');});N['R_SOU'].push('KRM');N['UKR'].push('KRM');
N['R_FEA']=['CHN','PRK','R_ESB'];Object.keys(N).forEach(k=>{if(!['CHN','PRK','R_ESB','R_FEA'].includes(k))N[k]=N[k].filter(x=>x!=='R_FEA');});
// Başkentler (1953) ve özel noktalar: [boylam, enlem, ad]
const CAPS={SU:[37.62,55.75,'Moskova'],USA:[-77.04,38.9,'Washington'],GBR:[-0.13,51.5,'Londra'],FRA:[2.35,48.86,'Paris'],BRD:[7.1,50.73,'Bonn'],
  BERLIN:[13.4,52.52,'Berlin'],ITA:[12.5,41.9,'Roma'],ESP:[-3.7,40.42,'Madrid'],PRT:[-9.14,38.72,'Lizbon'],BEL:[4.35,50.85,'Brüksel'],NLD:[4.9,52.37,'Amsterdam'],
  CHE:[7.45,46.95,'Bern'],AUT:[16.37,48.21,'Viyana'],DNK:[12.57,55.68,'Kopenhag'],NOR:[10.75,59.91,'Oslo'],SWE:[18.07,59.33,'Stockholm'],FIN:[24.94,60.17,'Helsinki'],
  ISL:[-21.9,64.15,'Reykjavik'],IRL:[-6.26,53.35,'Dublin'],POL:[21.01,52.23,'Varşova'],CSK:[14.42,50.08,'Prag'],HUN:[19.04,47.5,'Budapeşte'],ROU:[26.1,44.43,'Bükreş'],
  BGR:[23.32,42.7,'Sofya'],ALB:[19.82,41.33,'Tiran'],YUG:[20.46,44.82,'Belgrad'],GRC:[23.73,37.98,'Atina'],TUR:[32.85,39.93,'Ankara'],CAN:[-75.7,45.42,'Ottawa'],
  MEX:[-99.13,19.43,'Meksiko'],CUB:[-82.37,23.11,'Havana'],GTM:[-90.5,14.6,'Guatemala'],BRA:[-43.2,-22.9,'Rio de Janeiro'],ARG:[-58.38,-34.6,'Buenos Aires'],
  CHL:[-70.65,-33.45,'Santiago'],PER:[-77.04,-12.05,'Lima'],COL:[-74.07,4.71,'Bogota'],VEN:[-66.9,10.5,'Karakas'],EGY:[31.24,30.04,'Kahire'],SYR:[36.29,33.51,'Şam'],
  IRQ:[44.36,33.31,'Bağdat'],IRN:[51.39,35.69,'Tahran'],SAU:[46.7,24.7,'Riyad'],AFG:[69.17,34.53,'Kâbil'],PAK:[67.0,24.86,'Karaçi'],IND:[77.2,28.61,'Yeni Delhi'],
  CHN:[116.4,39.9,'Pekin'],TWN:[121.56,25.03,'Taipei'],MNG:[106.9,47.9,'Ulan Batur'],PRK:[125.75,39.03,'Pyongyang'],KOR:[126.98,37.57,'Seul'],JPN:[139.69,35.69,'Tokyo'],
  IDN:[106.85,-6.2,'Cakarta'],PHL:[120.98,14.6,'Manila'],THA:[100.5,13.75,'Bangkok'],MMR:[96.16,16.8,'Rangoon'],AUS:[149.13,-35.28,'Canberra'],NZL:[174.78,-41.29,'Wellington'],
  ETH:[38.75,9.03,'Addis Ababa'],ZAF:[28.19,-25.75,'Pretoria'],LBY:[13.19,32.89,'Trablus'],DDR:[13.4,52.52,'Doğu Berlin'],VNN:[105.85,21.03,'Hanoi'],VNS:[106.7,10.78,'Saygon']};
const SEAS={ATL:[-40,30,'ATLAS OKYANUSU'],ATS:[-18,-22,'ATLAS OKYANUSU'],IND:[78,-24,'HİNT OKYANUSU'],PAC:[-140,10,'BÜYÜK OKYANUS'],PAW:[160,22,'BÜYÜK OKYANUS'],ARC:[20,80,'KUZEY BUZ DENİZİ']};
const seas={}; for(const k in SEAS){const p=proj([SEAS[k][0],SEAS[k][1]]); seas[k]=[Math.round(p[0]),Math.round(p[1]),SEAS[k][2]];}
const cap={}; for(const k in CAPS){const p=proj([CAPS[k][0],CAPS[k][1]]); cap[k]=[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10,CAPS[k][2]];}
// Paralel ve meridyen ağı (atlas görünümü için, 20°)
const d3g=require('d3-geo'); const grat=d3.geoPath(proj).digits(0)(d3g.geoGraticule().step([20,20])());
const outline=d3.geoPath(proj).digits(0)({type:'Sphere'});
const data={w:W,h:H,cap:cap,seas:seas,grat:grat,sphere:outline,src:'Natural Earth 1:110m (Public Domain) via world-atlas@2 (ISC). 1953 uyarlaması: oyun içi, şematik.',
  t:out.map(o=>({id:o.id,d:o.d,c:o.c,a:o.a,n:N[o.id]}))};
fs.writeFileSync(__dirname+'/../src/data/mapdata.js','// OTOMATİK ÜRETİLDİ: tools/build-map.cjs\nCW.MAPDATA='+JSON.stringify(data)+';\n');
console.log('bolge',out.length,'boyut',fs.statSync(__dirname+'/../src/data/mapdata.js').size);
