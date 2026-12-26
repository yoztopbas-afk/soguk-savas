const fs=require('fs');const A=JSON.parse(fs.readFileSync('/tmp/adm1.json')).features;
const n=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// kod|ülke(oyun)|adm0_a3|ad|iller|kaynak|isteyen|dayanak|büyüklük(1 tartışmasız,2 düşün)
const L=`TUR_E|Türkiye|TUR|Kars, Ardahan ve Artvin|Kars,Ardahan,Igdir,Artvin||eski:SSCB|1945 talebi Kars ve Ardahan içindi, 1953'te geri çekildi
TUR_S|Türkiye|TUR|Boğazlar ve Trakya|Istanbul,Edirne,Kirklareli,Tekirdag,Canakkale,Kocaeli,Yalova||ilgi:SSCB|toprak değil, üs ve geçiş hakkı isteği (1945-46)
TUR_H|Türkiye|TUR|Hatay|Hatay||Suriye|1939 katılımını Suriye tanımadı
IRN_K|İran|IRN|Huzistan|Khuzestan|petrol|Irak|1980 savaşının hedefi
IRN_A|İran|IRN|İran Azerbaycanı|East Azarbaijan,West Azarbaijan,Ardebil,Zanjan|metal|ilgi:SSCB|1945-46 Sovyet destekli hükümet
IRQ_K|Irak|IRQ|Irak Kürdistanı|Dihok,Arbil,Sulaymaniyah,Kirkuk,As Sulaymaniyah,At Tamim,Dohuk|petrol|kendi|1961'den sonra ayaklanmalar
IRQ_B|Irak|IRQ|Basra|Al Basrah,Al-Basrah,Maysan,Dhi Qar,Basra,Dhi-Qar|petrol|ilgi:İran|Şattülarap anlaşmazlığı
SYR_G|Suriye|SYR|Golan|Quneitra||ilgi:İsrail|1967'den beri işgal
EGY_S|Mısır|EGY|Sina|Shamal Sina,Janub Sina,North Sinai,South Sinai|petrol|ilgi:İsrail|1956 ve 1967; 1982'de geri verildi
SAU_E|Suudi Arabistan|SAU|Doğu Eyaleti|Ash Sharqiyah,Eastern|petrol|kendi|petrolün kaynağı, 1979 ayaklanması
YEM_S|Yemen|YEM|Güney Yemen|Adan,Lahij,Abyan,Shabwah,Hadramawt,Al Mahrah,Ad Dali,Aden,Hadramaut,Lahej,Al Dali||Yemen|1967'ye kadar İngiliz Aden'i ve koruyucu bölgeler, 1967-1990 ayrı devlet
OMN_D|Umman|OMN|Zufar|Dhofar,Zufar|petrol|ilgi:Güney Yemen|1960-70'lerde solcu ayaklanma
AFG_N|Afganistan|AFG|Kuzey Afganistan|Balkh,Jawzjan,Faryab,Samangan,Kunduz,Takhar,Badakhshan,Baghlan,Sari Pul,Sar e Pol|petrol|ilgi:SSCB|Tacik ve Özbek nüfus, doğalgaz
PAK_B|Pakistan|PAK|Belucistan|Baluchistan,Balochistan|petrol|kendi|1973-77 ayaklanması
PAK_N|Pakistan|PAK|Kuzeybatı Sınır|K P,N W F P,F A T A,Khyber Pakhtunkhwa||Afganistan|Peştunistan davası
PAK_K|Pakistan|PAK|Pakistan Keşmiri|Azad Kashmir,Northern Areas,Gilgit Baltistan||Hindistan|1947, 1965 ve 1999 savaşları
IND_K|Hindistan|IND|Cemmu ve Keşmir|Jammu and Kashmir,Ladakh||Pakistan|1947, 1965 ve 1999 savaşları
IND_P|Hindistan|IND|Pencap|Punjab|tahil|kendi|1980'lerde Sih ayrılıkçılığı
IND_E|Hindistan|IND|Kuzeydoğu Hindistan|Assam,Arunachal Pradesh,Nagaland,Manipur,Mizoram,Meghalaya,Tripura|petrol|Çin|1962 savaşı
LKA_N|Seylan|LKA|Kuzey ve Doğu Seylan|*Northern,*Eastern,Jaffna,Kilinochchi,Mannar,Mullaitivu,Vavuniya,Trincomalee,Batticaloa,Ampara||kendi|1983'te başlayan Tamil savaşı
MMR_S|Burma|MMR|Şan ve Kaçin|Shan,Kachin|metal|kendi|komünist ve etnik ordular
IDN_S|Endonezya|IDN|Sumatra|Sumatera Utara,Sumatera Barat,Riau,Jambi,Sumatera Selatan,Bengkulu,Lampung,Bangka Belitung|petrol|kendi|1958 PRRI isyanı (CIA destekli)
IDN_C|Endonezya|IDN|Sulavesi|Sulawesi Utara,Sulawesi Tengah,Sulawesi Selatan,Sulawesi Tenggara,Gorontalo,Sulawesi Barat|metal|kendi|1957-61 Permesta isyanı
IDN_P|Endonezya|IDN|Batı Yeni Gine|Papua,Papua Barat,Irian Jaya Barat|metal|Endonezya|1962'ye kadar Hollanda yönetimi
PHL_M|Filipinler|PHL|Mindanao|#Region IX,#Region X,#Region XI,#Region XII,#Region XIII,#ARMM,#Zamboanga,#Northern Mindanao,#Davao,#Soccsksargen,#Caraga,#Muslim Mindanao||kendi|1970'lerde Moro ayaklanması
CHN_X|Çin|CHN|Sincan|Xinjiang|petrol|ilgi:SSCB|1944-49 Sovyet destekli Doğu Türkistan
CHN_M|Çin|CHN|Mançurya|Heilongjiang,Jilin,Liaoning|petrol|ilgi:SSCB|1945-46 işgali ve 1955'e kadar Port Arthur üssü; talep doğurmaz
CHN_T|Çin|CHN|Tibet|Xizang,Tibet||kendi|1959 ayaklanması
CHN_I|Çin|CHN|İç Moğolistan|Inner Mongol,Nei Mongol,Inner Mongolia|demir|eski:Moğolistan|Moğol birliği düşüncesi
CHN_S|Çin|CHN|Güney Çin|Guangdong,Guangxi,Fujian,Hainan||Tayvan|iç savaşın son cephesi, Tayvan'a yakın
JPN_H|Japonya|JPN|Hokkaido|Hokkaido|demir|eski:SSCB|Stalin 1945'te kuzeyini istedi
JPN_O|Japonya|JPN|Okinava|Okinawa||Japonya|1972'ye kadar ABD yönetimi
NOR_F|Norveç|NOR|Finnmark|Finnmark||ilgi:SSCB|1944'te Sovyetler girdi, NATO sınırı
POL_W|Polonya|POL|Batı Polonya|Lower Silesian,Opole,Lubusz,West Pomeranian,Dolnoslaskie,Opolskie,Lubuskie,Zachodniopomorskie|demir|Batı Almanya|1945 Oder-Neisse sınırı
ROU_T|Romanya|ROU|Transilvanya|Cluj,Mures,Harghita,Covasna,Brasov,Sibiu,Alba,Hunedoara,Bihor,Salaj,Satu Mare,Maramures,Bistrita Nasaud,Arad,Timis,Caras Severin|petrol|eski:Macaristan|Macar azınlık
ITA_S|İtalya|ITA|Sicilya|#Sicily,#Sicilia||kendi|1943-50 bağımsızlık hareketi
ITA_R|İtalya|ITA|Trieste|Trieste||Yugoslavya|1953 krizi, 1954 anlaşması
ESP_C|İspanya|ESP|Katalonya|#Cataluna,#Catalonia||kendi|ulusal hareket
ESP_B|İspanya|ESP|Bask Ülkesi|#Pais Vasco,#Basque Country|demir|kendi|ETA
FRA_C|Fransa|FRA|Korsika|#Corse||kendi|1970'lerde FLNC
GBR_N|İngiltere|GBR|Kuzey İrlanda|@Northern Ireland||İrlanda|1968 sonrası çatışma
GBR_S|İngiltere|GBR|İskoçya|@Scotland|petrol|kendi|Kuzey Denizi petrolü, 1979 oylaması
GRC_M|Yunanistan|GRC|Makedonya ve Batı Trakya|#Macedonia,Kentriki Makedonia,Anatoliki Makedonia kai Thraki,Dytiki Makedonia,Ayion Oros||eski:Bulgaristan|1946-49 iç savaşı
BEL_W|Belçika|BEL|Valonya|#Walloon,#Wallonia,#Wallonie|demir|kendi|dil bölünmesi
SU_K|SSCB|RUS|Kuril Adaları|Sakhalin||Japonya|1945'ten beri anlaşmazlık
SU_S|SSCB|RUS|Sahalin|Sakhalin|petrol|eski:Japonya|güneyi 1945'e kadar Japon yönetiminde
SU_P|SSCB|RUS|Kaliningrad|Kaliningrad||eski:Batı Almanya|eski Doğu Prusya
SU_C|SSCB|RUS|Kuzey Kafkasya|Chechnya,Ingush,Ingushetia,Dagestan,North Ossetia,Kabardin Balkar,Karachay Cherkess|petrol|kendi|1944 sürgünü, 1991 sonrası
SU_T|SSCB|RUS|Tataristan|Tatarstan|petrol|kendi|1990 egemenlik bildirisi
UKR_W|Ukrayna|UKR|Batı Ukrayna|L viv,Ternopil,Ivano Frankivs k,Volyn,Rivne||eski:Polonya|1950'lere kadar silahlı direniş
KAZ_N|Kazakistan|KAZ|Kuzey Kazakistan|North Kazakhstan,Kostanay,Pavlodar,Aqmola,Akmola,Qostanay|tahil|ilgi:Rusya|Rus nüfus, Bakir Topraklar
GEO_A|Gürcistan|GEO|Abhazya|Abkhazia||kendi|1978 dilekçesi, 1992 savaşı
ETH_O|Etiyopya|ETH|Ogaden|Somali|petrol|Somali|1977-78 savaşı
ETH_T|Etiyopya|ETH|Tigre|Tigray||kendi|1975'te başlayan ayaklanma
SDN_D|Sudan|SDN|Darfur|North Darfur,South Darfur,West Darfur,Northern Darfur,Southern Darfur,Western Darfur,Central Darfur,East Darfur,Eastern Darfur||ilgi:Libya|1980'lerde Libya'nın etkisi
COD_K|Kongo|COD|Katanga|Katanga,Haut Katanga,Lualaba,Tanganyika,Haut Lomami|metal|kendi|1960-63 ayrılması
COD_S|Kongo|COD|Kasai|Kasai Oriental,Kasai Occidental,Kasai,Lomami,Sankuru,Kasai Central|metal|kendi|1960-61 Güney Kasai
COD_E|Kongo|COD|Doğu Kongo|Orientale,Nord Kivu,Sud Kivu,Maniema,Tshopo,Ituri,Haut Uele,Bas Uele||kendi|1964 Simba isyanı
NGA_B|Nijerya|NGA|Biafra|Abia,Akwa Ibom,Anambra,Bayelsa,Cross River,Ebonyi,Enugu,Imo,Rivers|petrol|kendi|1967-70 savaşı
NGA_N|Nijerya|NGA|Kuzey Nijerya|Sokoto,Kebbi,Zamfara,Katsina,Kano,Jigawa,Yobe,Borno,Bauchi,Gombe,Kaduna,Niger,Adamawa,Taraba,Nassarawa,Plateau||kendi|1966 ayrılma tartışması
AGO_C|Angola|AGO|Kabinda|Cabinda|petrol|kendi|1975 sonrası ayrılıkçılar
AGO_S|Angola|AGO|Güneydoğu Angola|Cuando Cubango,Moxico,Huambo,Bie||ilgi:Güney Afrika|UNITA bölgesi
LBY_C|Libya|LBY|Sirenayka|Al Butnan,Darnah,Al Jabal al Akhdar,Al Marj,Benghazi,Al Wahat,Al Kufrah,Ajdabiya,Al Hizam Al Akhdar,Al Qubbah,Banghazi,Al Quba|petrol|kendi|1951'e kadar ayrı emirlik
TCD_N|Çad|TCD|Kuzey Çad|Borkou,Tibesti,Ennedi,Borkou Ennedi Tibesti,Ennedi Est,Ennedi Ouest|uran|Libya|Aouzou şeridi savaşı
DZA_S|Cezayir|DZA|Sahra|Ouargla,Illizi,Tamanrasset,Tamanghasset,Adrar,Ghardaia,El Oued|petrol|eski:Fransa|Fransa 1962'ye kadar petrol için elde tutmak istedi
DZA_T|Cezayir|DZA|Tinduf|Tindouf,Bechar|demir|Fas|1963 Kum Savaşı
ZAF_N|Güney Afrika|ZAF|Natal|KwaZulu Natal|demir|kendi|Zulu özerkliği
KEN_N|Kenya|KEN|Kuzeydoğu Kenya|North Eastern,North-Eastern,Garissa,Wajir,Mandera||Somali|1963-67 Şifta savaşı
MLI_A|Mali|MLI|Azavad|Kidal,Gao,Timbuktu,Tombouctou||kendi|1963 Tuareg isyanı
NER_A|Nijer|NER|Agadez|Agadez|uran|kendi|uranyum madenleri
CAN_Q|Kanada|CAN|Quebec|Quebec|demir|kendi|1970 krizi, 1980 oylaması
CAN_A|Kanada|CAN|Alberta|Alberta|petrol|kendi|petrol eyaleti, enerji kavgası
USA_A|ABD|USA|Alaska|Alaska|petrol|eski:SSCB|1867'ye kadar Rus toprağı; talep doğurmaz
USA_T|ABD|USA|Teksas|Texas|petrol|nadir|1836-45 ayrı devlet; ayrılık yalnızca olağanüstü koşulda
MEX_C|Meksika|MEX|Çiyapas|Chiapas,Oaxaca,Tabasco|petrol|kendi|yoksul güney, köylü hareketleri
VEN_Z|Venezuela|VEN|Zulia|Zulia|petrol|yok|Maracaibo petrolü
GUY_E|Guyana|GUY|Esequibo|Barima Waini,Cuyuni Mazaruni,Pomeroon Supenaam,Potaro Siparuni,Upper Takutu Upper Essequibo|metal|Venezuela|1962'de yeniden açılan talep
BOL_S|Bolivya|BOL|Santa Cruz|Santa Cruz,Tarija|petrol|kendi|doğalgaz, özerklik isteği
CHL_A|Şili|CHL|Atakama|Antofagasta,Tarapaca,Arica y Parinacota|metal|Bolivya|1879 savaşı, denize çıkış
ARG_P|Arjantin|ARG|Patagonya|Santa Cruz,Chubut,Rio Negro,Neuquen,Tierra del Fuego|petrol|yok|Beagle anlaşmazlığı yalnızca güney uçtaki adalar içindi
BRA_A|Brezilya|BRA|Amazon|Amazonas,Para,Acre,Roraima,Amapa,Rondonia|demir|kendi|Araguaia gerillası, Carajas demiri
CUB_O|Küba|CUB|Oriente|Guantanamo,Santiago de Cuba,Granma,Holguin,Las Tunas|metal|ilgi:ABD|1956-59 devrimin çıkış yeri, nikel
AZE_K|Azerbaycan|AZE|Dağlık Karabağ|Stepanakert,Susa,Xocal,Xocav nd||Ermenistan|1988'de başlayan çatışma
MDA_T|Moldova|MDA|Transdinyester|Transnistria,Stinga Nistrului||kendi|1990 ayrılma ilanı, 1992 savaşı
GEO_O|Gürcistan|GEO|Güney Osetya|Shida Kartli||kendi|1990 ayrılma ilanı, 1991-92 savaşı
PNG_B|Papua Yeni Gine|PNG|Bougainville|North Solomons|metal|kendi|1975 ayrılma ilanı, 1988 maden isyanı
IDN_A|Endonezya|IDN|Aceh|Aceh|petrol|kendi|Eylül 1953 isyanı, 1976'dan sonra ayrılıkçılık
EGY_K|Mısır|EGY|Süveyş Kanalı|As Suways,Bur Sa id,Al Isma iliyah||ilgi:İngiltere|1956'ya kadar İngiliz üssü; egemenlik Mısır'da
HKG|İngiltere|HKG|Hong Kong|*||Çin|1997'ye kadar İngiliz yönetimi
MYS_B|İngiltere|MYS|Kuzey Borneo|Sabah,Sarawak|petrol|Filipinler|1963'te Malezya'ya katıldı; Sabah'ı Filipinler istedi
IND_G|Portekiz|IND|Goa|Goa||Hindistan|1961'e kadar Portekiz
GIB|İngiltere|GIB|Cebelitarık|*||İspanya|1713'ten beri İngiliz
CHN_A|Çin|CHN|Aksay Çin|Xinjiang,Xizang||Hindistan|1962 savaşının batı cephesi
PAN_K|Panama|PAN|Panama Kanalı Bölgesi|Colon,Panama||ilgi:ABD|1979'a kadar ABD yönetimi`.split('\n').map(l=>{const [id,c,a,ad,il,k,w,d]=l.split('|');return{id,c,a,ad,il:il.split(',').map(x=>x.trim()),k,w,d}});
const out=[];let bad=0;
for(const r of L){const P=A.filter(f=>f.properties.adm0_a3===r.a);const hit=new Set(),miss=[];
 for(const q of r.il){const t=q[0],z=n(q.replace(/^[#@*]/,''));let H;
  if(q==='*')H=P;else if(t==='#')H=P.filter(f=>[f.properties.region,f.properties.region_cod,f.properties.name_en].some(v=>n(v).includes(z)));
  else if(t==='@')H=P.filter(f=>[f.properties.geonunit,f.properties.region].some(v=>n(v)===z));
  else H=P.filter(f=>['name','name_en','name_alt','woe_name','gn_name'].some(k=>(f.properties[k]||'').split('|').some(v=>n(v)===z||n(v)===z+' province')));
  if(!H.length)miss.push(q);H.forEach(f=>hit.add(f))}
 if(!hit.size){bad++;console.log('BOŞ',r.id,r.ad,'→',P.length,P.slice(0,60).map(f=>f.properties.name+'/'+(f.properties.region||'')).join('; ').slice(0,500))}
 else console.log(r.id,hit.size,miss.length?'(yok: '+miss.join(',')+')':'');
 out.push({...r,f:[...hit].map(f=>f.geometry),ids:[...hit].map(f=>A.indexOf(f)),pn:[...hit].map(f=>f.properties.name)})}
console.log('toplam',L.length,'boş',bad);fs.writeFileSync('reg.json',JSON.stringify(out));
