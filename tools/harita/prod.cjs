const L=`petrol|Bakü|49.75|40.4|1873|1|AZE
petrol|Volga-Ural|52.3|54.7|1948|1
petrol|Batı Sibirya (Samotlor)|76.7|61.1|1969|1
petrol|Urengoy gazı|76.7|66.0|1978|1
petrol|Huzistan|49.3|31.4|1908|1
petrol|Rumeyla|47.3|30.4|1954|1
petrol|Kerkük|44.3|35.5|1934|0
petrol|Gavar|49.3|25.3|1951|1
petrol|Kuveyt (Burgan)|47.95|29.0|1946|1
petrol|Sirte havzası|19.8|28.6|1961|1
petrol|Hassi Mesud|6.1|31.7|1958|1
petrol|Nijer Deltası|6.3|4.95|1958|1
petrol|Kabinda|12.35|-5.2|1968|0
petrol|Kuzey Denizi|1.5|57.7|1975|1|GBR
petrol|Ploieşti|26.0|44.95|1857|0
petrol|Daçin|125.0|46.6|1960|1
petrol|Sumatra (Minas)|101.4|0.8|1952|0
petrol|Aceh gazı (Arun)|97.2|5.0|1977|0
petrol|Maracaibo|-71.2|10.3|1922|1
petrol|Teksas|-102|32|1901|1
petrol|Prudhoe Körfezi|-148.7|70.15|1977|1
petrol|Alberta|-113.7|53.3|1947|0
petrol|Campeche|-92.6|18.6|1979|1|MEX
petrol|Patagonya|-67.7|-45.8|1907|0
demir|Donbas|38.2|48.2|1870|1
demir|Kuznetsk havzası|86.6|54.2|1930|1
demir|Kursk|37.6|51.3|1959|1
demir|Magnitogorsk|59.0|53.4|1932|0
demir|Krivoy Rog|33.4|47.9|1881|0
demir|Yukarı Silezya|19.0|50.3|1850|1
demir|Ruhr|7.2|51.5|1850|1
demir|Appalaşlar|-81|38.5|1850|1
demir|Quebec-Labrador|-66.9|52.8|1954|0
demir|Minas Gerais|-43.6|-20|1942|1
demir|Carajás|-50.2|-6.0|1985|1
demir|Pilbara|118.5|-22.7|1966|1
demir|Anşan|123.0|41.1|1918|1
demir|Damodar vadisi|86.4|23.7|1900|0
metal|Norilsk|88.2|69.35|1939|1
metal|Cezkazgan|67.7|47.8|1930|0
metal|Katanga|26.9|-11.2|1911|1
metal|Bakır Kuşağı|28.0|-12.8|1930|1
metal|Chuquicamata|-68.9|-22.3|1915|1
metal|Boké boksiti|-14.0|10.95|1973|1
metal|Elazığ kromu|39.9|38.5|1936|0
metal|Moa nikeli|-74.95|20.6|1943|0
metal|Panguna|155.45|-6.3|1972|1
metal|Ertsberg|137.1|-4.05|1972|0
metal|Bushveld|27.5|-25.3|1925|1
metal|Sudbury|-81.0|46.6|1901|1
uran|Wismut|12.7|50.75|1947|1
uran|Jáchymov|12.9|50.37|1945|0
uran|Kuzey Kazakistan|72.0|52.4|1956|1
uran|Elliot Lake|-82.6|46.45|1955|1
uran|Colorado Platosu|-109|38.3|1948|1
uran|Arlit|7.3|18.8|1971|1
uran|Rössing|15.0|-22.5|1976|0
tahil|Ukrayna|33.0|49.4|1800|1
tahil|Bakir Topraklar|68.5|52.6|1954|1
tahil|Kuban|39.5|45.6|1800|0
tahil|ABD Büyük Ovaları|-98|39.5|1870|1
tahil|Kanada çayırları|-106|51|1900|1
tahil|Pampa|-61.5|-34.5|1880|1
tahil|Avustralya buğday kuşağı|147|-33.5|1870|0
tahil|Paris havzası|2.4|48.3|1800|0`.split('\n').map(l=>{const[k,n,x,y,a,b,t]=l.split('|');return{k,n,lon:+x,lat:+y,yil:+a,buyuk:+b,terr:t||''}});
const fs=require('fs'),G=JSON.parse(fs.readFileSync('geo.json')),D=new Int16Array(Uint8Array.from(Buffer.from(G.p,'base64')).buffer);let p=0;const PS=G.m.map(m=>{let n=D[p++],o=[];while(n--){let r=D[p++],q=[];while(r--){let k=D[p++],a=[];while(k--)a.push([D[p++]/G.q,D[p++]/G.q]);q.push(a)}o.push(q)}return o});
const ins=(x,y,r)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])k=!k;return k};
for(const c of L){const i=PS.findIndex(q=>q.some(r=>ins(c.lon,c.lat,r[0])&&!r.slice(1).some(h=>ins(c.lon,c.lat,h))));if(i<0){if(!c.terr)console.log('DENİZDE',c.n);continue}c.terr=G.m[i][0];if(G.m[i][1])c.bolge=G.m[i][1]}
fs.writeFileSync('prod.json',JSON.stringify(L));console.log(L.length);console.log(L.map(c=>c.n+':'+c.terr+(c.bolge?'/'+c.bolge:'')).join('  '));
const cnt={};L.forEach(c=>cnt[c.k]=(cnt[c.k]||0)+1);console.log(cnt)
