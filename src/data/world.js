// Bilim alanları, devlet projeleri, uluslararası kuruluşlar. Maliyet ve süreler KALİBRASYON değerleridir.
(function () {
  'use strict';
  var D = CW.DATA;
  D.fields = {
    space: { name: 'Uzay araştırmaları', start: 1.0, us: 1.0, desc: 'Roketler, uydular, insanlı uçuş. Prestij ve askerî füzeler.' },
    computing: { name: 'Bilgisayar ve sibernetik', start: 0.5, us: 1.2, desc: 'Planlama verimliliği, istihbarat, otomasyon.' },
    energy: { name: 'Enerji (nükleer, petrol, hidro)', start: 1.5, us: 1.8, desc: 'Enerji üretimi ve ihracatı.' },
    medicine: { name: 'Tıp', start: 1.0, us: 1.6, desc: 'Sağlık, nüfus, liderlerin sağlığı, memnuniyet.' },
    agri: { name: 'Tarım bilimleri', start: 0.8, us: 1.8, desc: 'Gıda verimi; Lısenkoculuk mirası tarımı geriletiyor.' },
    industry: { name: 'Endüstriyel bilimler', start: 1.4, us: 2.0, desc: 'Ağır sanayi ve tüketim malı verimliliği.' },
    transport: { name: 'Ulaşım', start: 1.0, us: 1.6, desc: 'Altyapı verimliliği, ticaret maliyetleri.' },
    defense: { name: 'Savunma teknolojileri', start: 1.8, us: 2.0, desc: 'Askerî güç ve caydırıcılık.' }
  };
  // Devlet projeleri: gereksinim (alan seviyesi), toplam maliyet (milyar ruble), süre (ay), sanayi hazırlığı (ağır sanayi endeksi)
  D.projects = [
    { id: 'icbm', name: 'Kıtalararası balistik füze (R-7)', req: { space: 1.4, defense: 2.0 }, cost: 6, months: 30, ind: 1.0, race: 'icbm', eff: 'Nükleer caydırıcılık; uzay programının taşıyıcı roketi.' },
    { id: 'sputnik', name: 'İlk yapay uydu', req: { space: 1.8 }, after: ['icbm'], cost: 1.2, months: 10, ind: 1.0, race: 'satellite', eff: 'Bilimsel prestij, dünya kamuoyunda büyük yankı.' },
    { id: 'npp', name: 'Sivil nükleer enerji programı', req: { energy: 1.8 }, cost: 5, months: 36, ind: 1.0, eff: 'Enerji üretimi +%8, enerji alanı ilerler.' },
    { id: 'tu104', name: 'Jet yolcu uçağı', req: { transport: 1.4, industry: 1.6 }, cost: 2, months: 24, ind: 1.0, eff: 'Ulaşım +, prestij, ihracat fırsatı.' },
    { id: 'hydro', name: 'Sibirya hidroelektrik barajları', req: { energy: 1.6 }, cost: 8, months: 60, ind: 1.05, eff: 'Sibirya refahı, enerji +%6.' },
    { id: 'polio', name: 'Kitlesel aşı ve halk sağlığı programı', req: { medicine: 1.6 }, cost: 1.5, months: 18, ind: 0.9, eff: 'Sağlık ve memnuniyet; Üçüncü Dünya\'da itibar.' },
    { id: 'manned', name: 'İlk insanlı uzay uçuşu', req: { space: 2.6, medicine: 1.4 }, after: ['sputnik'], cost: 4, months: 24, ind: 1.05, race: 'manned', eff: 'Çok büyük prestij ve ideolojik çekicilik.' },
    { id: 'nsub', name: 'Nükleer denizaltı filosu', req: { defense: 2.6, energy: 2.0 }, cost: 9, months: 48, ind: 1.1, eff: 'Askerî güç ve ikinci vuruş kapasitesi.' },
    { id: 'agrochem', name: 'Tarım kimyası ve gübre programı', req: { agri: 1.6, industry: 1.8 }, cost: 6, months: 36, ind: 1.05, eff: 'Gıda verimi +%10.' },
    { id: 'automation', name: 'Endüstriyel otomasyon', req: { computing: 2.2, industry: 2.4 }, cost: 10, months: 48, ind: 1.15, eff: 'Sanayi verimliliği +%8.' },
    { id: 'ogas', name: 'Ulusal bilgisayar ağı (OGAS)', req: { computing: 3.0 }, cost: 14, months: 60, ind: 1.2, race: 'network', eff: 'Merkezî planlamanın karmaşıklık yükünü büyük ölçüde azaltır.' },
    { id: 'lunar', name: 'Ay programı (insanlı iniş)', req: { space: 3.6, computing: 2.0 }, after: ['manned'], cost: 28, months: 72, ind: 1.25, race: 'moon', eff: 'Tarihî prestij; ABD\'nin teknolojik üstünlük iddiası sarsılır.' },
    { id: 'station', name: 'Uzay istasyonu', req: { space: 4.0 }, after: ['manned'], cost: 12, months: 48, ind: 1.2, race: 'station', eff: 'Kalıcı uzay varlığı, bilimsel prestij.' },
    { id: 'medres', name: 'İleri tıbbi araştırma merkezleri', req: { medicine: 2.6 }, cost: 5, months: 36, ind: 1.1, eff: 'Sağlık +, liderlerin yaşam süresi, uluslararası bilim prestiji.' },
    { id: 'gasexport', name: 'Avrupa\'ya doğalgaz boru hattı', req: { energy: 2.4, transport: 2.0 }, cost: 12, months: 48, ind: 1.15, eff: 'Kalıcı döviz geliri; Avrupa ile ekonomik karşılıklı bağımlılık.' },
    { id: 'fusion', name: 'Termonükleer füzyon araştırması (Tokamak)', req: { energy: 3.2 }, cost: 8, months: 60, ind: 1.2, eff: 'Enerji alanında büyük sıçrama.' },
    { id: 'micro', name: 'Mikroelektronik sanayisi', req: { computing: 3.2, industry: 3.0 }, cost: 16, months: 60, ind: 1.3, eff: 'Bilgisayar ve tüketim elektroniği; teknolojik eskimeyi yavaşlatır.' }
  ];
  // ABD yarış kilometre taşları (ABD bilim modeli bunları kendi kaynağıyla yürütür)
  D.usRace = { icbm: { need: 2.0, base: 0.012 }, satellite: { need: 2.0, base: 0.012 }, manned: { need: 2.8, base: 0.009 }, moon: { need: 3.8, base: 0.0045 }, station: { need: 4.0, base: 0.004 }, network: { need: 3.2, base: 0.004 } };
  D.raceNames = { icbm: 'Kıtalararası füze', satellite: 'İlk uydu', manned: 'İlk insanlı uçuş', moon: 'Ay\'a ilk insanlı iniş', station: 'İlk uzay istasyonu', network: 'Ulusal bilgisayar ağı' };

  // Kuruluşlar (1953'te var olanlar). type: political/military/economic/financial/scientific
  D.orgs = [
    { id: 'UN', name: 'Birleşmiş Milletler', type: 'political', founded: 1945, members: 'SU,USA,GBR,FRA,TWN,CAN,MEX,GTM,HND,SLV,NIC,CRI,PAN,CUB,HTI,DOM,COL,VEN,ECU,PER,BOL,CHL,ARG,URY,PRY,BRA,BEL,NLD,LUX,DNK,NOR,SWE,ISL,POL,CSK,YUG,GRC,TUR,EGY,ETH,LBR,ZAF,ISR,SYR,LBN,IRQ,SAU,YEM,IRN,AFG,PAK,IND,MMR,THA,IDN,PHL,AUS,NZL', ben: {}, note: 'Güvenlik Konseyi daimî üyeleri: ABD, SSCB, İngiltere, Fransa, Çin Cumhuriyeti (Tayvan). Ukrayna ve Beyaz Rusya SSC ayrıca üyedir.' },
    { id: 'NATO', name: 'NATO', type: 'military', founded: 1949, members: 'USA,CAN,GBR,FRA,BEL,NLD,LUX,NOR,DNK,ISL,PRT,ITA,GRC,TUR', ben: { defense: 1 }, leader: 'USA' },
    { id: 'COMECON', name: 'Karşılıklı Ekonomik Yardım Konseyi (Comecon)', type: 'economic', founded: 1949, members: 'SU,POL,CSK,HUN,ROU,BGR,ALB,DDR', ben: { clearing: 1 }, leader: 'SU' },
    { id: 'COMINFORM', name: 'Kominform', type: 'political', founded: 1947, members: 'SU,POL,CSK,HUN,ROU,BGR', ben: {}, leader: 'SU' },
    { id: 'BW', name: 'Bretton Woods sistemi (IMF ve Dünya Bankası)', type: 'financial', founded: 1945, members: 'USA,GBR,FRA,BRD,ITA,BEL,NLD,LUX,DNK,NOR,SWE,ISL,FIN,TUR,GRC,YUG,CAN,MEX,GTM,HND,SLV,NIC,CRI,PAN,CUB,HTI,DOM,COL,VEN,ECU,PER,BOL,CHL,URY,PRY,BRA,EGY,ETH,ISR,SYR,LBN,JOR,IRQ,IRN,AFG,PAK,IND,LKA,MMR,THA,IDN,PHL,JPN,AUS,AUT', ben: { dollar: 1 }, leader: 'USA' },
    { id: 'ANZUS', name: 'ANZUS', type: 'military', founded: 1951, members: 'USA,AUS,NZL', ben: { defense: 1 }, leader: 'USA' },
    { id: 'OAS', name: 'Amerikan Devletleri Örgütü', type: 'political', founded: 1948, members: 'USA,MEX,GTM,HND,SLV,NIC,CRI,PAN,CUB,HTI,DOM,COL,VEN,ECU,PER,BOL,CHL,ARG,URY,PRY,BRA', ben: {}, leader: 'USA' },
    { id: 'ARAB', name: 'Arap Birliği', type: 'political', founded: 1945, members: 'EGY,SYR,LBN,IRQ,JOR,SAU,YEM,LBY', ben: {} },
    { id: 'ECSC', name: 'Avrupa Kömür ve Çelik Topluluğu', type: 'economic', founded: 1951, members: 'FRA,BRD,ITA,BEL,NLD,LUX', ben: { customs: 1 } },
    { id: 'BALKAN', name: 'Balkan Paktı', type: 'political', founded: 1953, members: 'TUR,GRC,YUG', ben: {} }
  ];
  // Koşullar oluşursa kurulabilecek tarihsel kuruluşlar (yapay zekâ tarafından)
  D.potentialOrgs = [
    { id: 'WARSAW', name: 'Varşova Paktı', type: 'military', ben: { defense: 1 }, leader: 'SU', note: 'SSCB oyuncusu tarafından kurulur.' },
    { id: 'SEATO', name: 'Güneydoğu Asya Antlaşması Örgütü', type: 'military', ben: { defense: 1 }, leader: 'USA' },
    { id: 'CENTO', name: 'Bağdat Paktı / CENTO', type: 'military', ben: { defense: 1 }, leader: 'GBR' },
    { id: 'EEC', name: 'Avrupa Ekonomik Topluluğu', type: 'economic', ben: { customs: 1 } },
    { id: 'NAM', name: 'Bağlantısızlar Hareketi', type: 'political', ben: {} },
    { id: 'OPEC', name: 'Petrol İhraç Eden Ülkeler Örgütü', type: 'economic', ben: { cartel: 1 } },
    { id: 'OAU', name: 'Afrika Birliği Örgütü', type: 'political', ben: {} },
    { id: 'ASEAN', name: 'Güneydoğu Asya Uluslar Birliği', type: 'economic', ben: { customs: 1 } }
  ];
  D.orgBenefits = {
    customs: 'Gümrük birliği (üyeler arası ticaret ve büyüme)', clearing: 'Ruble takas sistemi (doları devre dışı bırakır)', bank: 'Ortak yatırım bankası (ucuz kredi)',
    devfund: 'Kalkınma fonu (SSCB katkısıyla üyelere yatırım)', defense: 'Karşılıklı savunma taahhüdü', science: 'Ortak araştırma (bilim puanı paylaşımı)', culture: 'Kültürel ve öğrenci değişimi'
  };
})();
