// 1953 dünya verisi. NOT: GSYH (milyar 1990 $), nüfus (milyon), askerî endeks ve istikrar değerleri
// tarihsel büyüklüklere yaklaşık KALİBRASYON DEĞERLERİDİR; kesin tarihsel istatistik değildir.
(function () {
  'use strict';
  // [id, ad, bölgeler, kıta, yönetim, ideoloji(-1 kapitalist..+1 komünist), gsyh, nüfus, askerî, istikrar, SSCB statüsü, lider]
  var C = [
    ['SU', 'Sovyetler Birliği', '', 'europe', 'communist', 1, 570, 188, 90, 0.8, 'self', ''],
    ['USA', 'Amerika Birleşik Devletleri', 'USA,PRI', 'americas', 'democracy', -0.9, 1600, 160, 100, 0.85, 'none', 'Dwight D. Eisenhower'],
    ['GBR', 'Birleşik Krallık', 'GBR', 'europe', 'democracy', -0.5, 360, 51, 35, 0.85, 'none', 'Winston Churchill'],
    ['FRA', 'Fransa', 'FRA', 'europe', 'democracy', -0.3, 240, 43, 30, 0.55, 'none', 'IV. Cumhuriyet hükümeti'],
    ['BRD', 'Batı Almanya', 'BRD', 'europe', 'democracy', -0.7, 290, 50, 8, 0.75, 'none', 'Konrad Adenauer'],
    ['DDR', 'Doğu Almanya', 'DDR', 'europe', 'communist', 0.9, 55, 18, 6, 0.45, 'satellite', 'Walter Ulbricht'],
    ['ITA', 'İtalya', 'ITA', 'europe', 'democracy', -0.3, 190, 48, 12, 0.6, 'none', 'Alcide De Gasperi'],
    ['ESP', 'İspanya', 'ESP', 'europe', 'authoritarian', -0.9, 70, 28, 10, 0.7, 'none', 'Francisco Franco'],
    ['PRT', 'Portekiz', 'PRT', 'europe', 'authoritarian', -0.8, 18, 8.5, 4, 0.75, 'none', 'António Salazar'],
    ['BEL', 'Belçika', 'BEL', 'europe', 'democracy', -0.6, 50, 8.8, 5, 0.85, 'none', ''],
    ['NLD', 'Hollanda', 'NLD', 'europe', 'democracy', -0.6, 65, 10.5, 6, 0.85, 'none', ''],
    ['LUX', 'Lüksemburg', 'LUX', 'europe', 'democracy', -0.6, 3, 0.3, 1, 0.9, 'none', ''],
    ['CHE', 'İsviçre', 'CHE', 'europe', 'democracy', -0.6, 40, 4.9, 6, 0.95, 'none', ''],
    ['AUT', 'Avusturya (işgal altında)', 'AUT', 'europe', 'democracy', -0.3, 30, 6.9, 2, 0.6, 'none', 'Leopold Figl'],
    ['DNK', 'Danimarka', 'DNK,GRL', 'europe', 'democracy', -0.5, 25, 4.4, 3, 0.9, 'none', ''],
    ['NOR', 'Norveç', 'NOR', 'europe', 'democracy', -0.4, 20, 3.4, 3, 0.9, 'none', ''],
    ['SWE', 'İsveç', 'SWE', 'europe', 'democracy', -0.3, 50, 7.2, 8, 0.95, 'none', ''],
    ['FIN', 'Finlandiya', 'FIN', 'europe', 'democracy', -0.2, 20, 4.1, 3, 0.85, 'econ', 'Juho Kusti Paasikivi'],
    ['ISL', 'İzlanda', 'ISL', 'europe', 'democracy', -0.4, 1, 0.15, 0, 0.9, 'none', ''],
    ['IRL', 'İrlanda', 'IRL', 'europe', 'democracy', -0.6, 12, 2.9, 1, 0.85, 'none', ''],
    ['POL', 'Polonya', 'POL', 'europe', 'communist', 0.8, 70, 26, 12, 0.55, 'satellite', 'Bolesław Bierut'],
    ['CSK', 'Çekoslovakya', 'CZE,SVK', 'europe', 'communist', 0.85, 55, 13, 9, 0.65, 'satellite', 'Klement Gottwald'],
    ['HUN', 'Macaristan', 'HUN', 'europe', 'communist', 0.85, 25, 9.6, 5, 0.45, 'satellite', 'Mátyás Rákosi'],
    ['ROU', 'Romanya', 'ROU', 'europe', 'communist', 0.85, 30, 17, 7, 0.6, 'satellite', 'Gheorghe Gheorghiu-Dej'],
    ['BGR', 'Bulgaristan', 'BGR', 'europe', 'communist', 0.9, 15, 7.3, 5, 0.75, 'satellite', 'Valko Červenkov'],
    ['ALB', 'Arnavutluk', 'ALB', 'europe', 'communist', 0.95, 1.5, 1.3, 1, 0.7, 'satellite', 'Enver Hoca'],
    ['YUG', 'Yugoslavya', 'SVN,HRV,BIH,SRB,MNE,MKD,XKX', 'europe', 'communist', 0.6, 30, 17, 12, 0.75, 'none', 'Josip Broz Tito'],
    ['GRC', 'Yunanistan', 'GRC', 'europe', 'democracy', -0.7, 15, 7.9, 6, 0.6, 'none', 'Aleksandros Papagos'],
    ['TUR', 'Türkiye', 'TUR', 'mideast', 'democracy', -0.7, 30, 22, 14, 0.7, 'none', 'Adnan Menderes'],
    ['CAN', 'Kanada', 'CAN', 'americas', 'democracy', -0.6, 110, 15, 8, 0.95, 'none', 'Louis St. Laurent'],
    ['MEX', 'Meksika', 'MEX', 'americas', 'authoritarian', -0.2, 80, 29, 4, 0.75, 'none', 'Adolfo Ruiz Cortines'],
    ['GTM', 'Guatemala', 'GTM', 'americas', 'democracy', 0.2, 5, 3.1, 1, 0.45, 'none', 'Jacobo Árbenz'],
    ['HND', 'Honduras', 'HND', 'americas', 'authoritarian', -0.6, 2, 1.5, 0.5, 0.5, 'none', ''],
    ['SLV', 'El Salvador', 'SLV', 'americas', 'military', -0.7, 2.5, 2, 0.5, 0.5, 'none', ''],
    ['NIC', 'Nikaragua', 'NIC', 'americas', 'authoritarian', -0.8, 2, 1.2, 0.5, 0.55, 'none', 'Anastasio Somoza'],
    ['CRI', 'Kosta Rika', 'CRI', 'americas', 'democracy', -0.4, 1.5, 0.9, 0, 0.8, 'none', ''],
    ['PAN', 'Panama', 'PAN', 'americas', 'democracy', -0.6, 1.5, 0.85, 0.3, 0.6, 'none', ''],
    ['CUB', 'Küba', 'CUB', 'americas', 'military', -0.7, 12, 6, 2, 0.4, 'none', 'Fulgencio Batista'],
    ['HTI', 'Haiti', 'HTI', 'americas', 'authoritarian', -0.5, 2, 3.2, 0.3, 0.4, 'none', ''],
    ['DOM', 'Dominik Cumhuriyeti', 'DOM', 'americas', 'authoritarian', -0.8, 2, 2.3, 0.5, 0.6, 'none', 'Rafael Trujillo'],
    ['COL', 'Kolombiya', 'COL', 'americas', 'military', -0.6, 25, 12.5, 2, 0.4, 'none', ''],
    ['VEN', 'Venezuela', 'VEN', 'americas', 'military', -0.7, 30, 5.5, 2, 0.55, 'none', 'Marcos Pérez Jiménez'],
    ['ECU', 'Ekvador', 'ECU', 'americas', 'democracy', -0.4, 4, 3.5, 0.5, 0.5, 'none', ''],
    ['PER', 'Peru', 'PER', 'americas', 'military', -0.6, 15, 9, 1.5, 0.55, 'none', ''],
    ['BOL', 'Bolivya', 'BOL', 'americas', 'democracy', 0.1, 3, 3, 0.5, 0.4, 'none', 'Víctor Paz Estenssoro'],
    ['CHL', 'Şili', 'CHL', 'americas', 'democracy', -0.3, 20, 6.4, 2, 0.7, 'none', ''],
    ['ARG', 'Arjantin', 'ARG', 'americas', 'authoritarian', -0.2, 85, 18.5, 5, 0.55, 'none', 'Juan Perón'],
    ['URY', 'Uruguay', 'URY', 'americas', 'democracy', -0.4, 8, 2.3, 0.5, 0.8, 'none', ''],
    ['PRY', 'Paraguay', 'PRY', 'americas', 'military', -0.8, 2, 1.5, 0.5, 0.5, 'none', ''],
    ['BRA', 'Brezilya', 'BRA', 'americas', 'democracy', -0.3, 100, 56, 6, 0.6, 'none', 'Getúlio Vargas'],
    ['EGY', 'Mısır', 'EGY', 'mideast', 'military', 0.0, 20, 22, 5, 0.5, 'none', 'Muhammed Necib'],
    ['LBY', 'Libya', 'LBY', 'africa', 'monarchy', -0.5, 1, 1.1, 0.3, 0.6, 'none', 'Kral İdris'],
    ['ETH', 'Etiyopya', 'ETH,ERI', 'africa', 'monarchy', -0.4, 8, 19, 2, 0.6, 'none', 'Haile Selassie'],
    ['LBR', 'Liberya', 'LBR', 'africa', 'authoritarian', -0.6, 1, 1, 0.1, 0.65, 'none', ''],
    ['ZAF', 'Güney Afrika', 'ZAF,NAM', 'africa', 'authoritarian', -0.9, 30, 13.5, 4, 0.6, 'none', ''],
    ['ISR', 'İsrail', 'ISR', 'mideast', 'democracy', -0.1, 6, 1.7, 4, 0.7, 'none', 'David Ben-Gurion'],
    ['SYR', 'Suriye', 'SYR', 'mideast', 'military', 0.0, 5, 3.7, 2, 0.35, 'none', 'Adib Şişakli'],
    ['LBN', 'Lübnan', 'LBN', 'mideast', 'democracy', -0.4, 3, 1.4, 0.3, 0.55, 'none', ''],
    ['JOR', 'Ürdün', 'JOR,PSE', 'mideast', 'monarchy', -0.6, 1.2, 1.4, 1, 0.55, 'none', 'Kral Hüseyin'],
    ['IRQ', 'Irak', 'IRQ', 'mideast', 'monarchy', -0.6, 8, 5.4, 2, 0.5, 'none', 'Kral II. Faysal'],
    ['SAU', 'Suudi Arabistan', 'SAU', 'mideast', 'monarchy', -0.8, 8, 4, 1, 0.7, 'none', 'Kral Abdülaziz'],
    ['YEM', 'Yemen Krallığı', 'YEM', 'mideast', 'monarchy', -0.5, 3, 4.5, 0.5, 0.5, 'none', ''],
    ['OMN', 'Maskat ve Umman', 'OMN', 'mideast', 'monarchy', -0.6, 0.5, 0.5, 0.2, 0.6, 'none', ''],
    ['IRN', 'İran', 'IRN', 'mideast', 'democracy', 0.0, 25, 18, 4, 0.35, 'none', 'Muhammed Musaddık'],
    ['AFG', 'Afganistan', 'AFG', 'asia', 'monarchy', -0.2, 7, 8.5, 1.5, 0.6, 'none', 'Kral Zahir Şah'],
    ['PAK', 'Pakistan', 'PAK,BGD', 'asia', 'democracy', -0.5, 50, 80, 6, 0.5, 'none', ''],
    ['IND', 'Hindistan', 'IND', 'asia', 'democracy', 0.1, 230, 375, 12, 0.7, 'none', 'Jawaharlal Nehru'],
    ['NPL', 'Nepal', 'NPL', 'asia', 'monarchy', -0.3, 5, 8.5, 0.3, 0.5, 'none', ''],
    ['BTN', 'Butan', 'BTN', 'asia', 'monarchy', -0.3, 0.3, 0.6, 0, 0.8, 'none', ''],
    ['LKA', 'Seylan', 'LKA', 'asia', 'democracy', -0.2, 8, 8.2, 0.5, 0.7, 'none', ''],
    ['MMR', 'Burma', 'MMR', 'asia', 'democracy', 0.1, 8, 20, 2, 0.4, 'none', 'U Nu'],
    ['THA', 'Tayland', 'THA', 'asia', 'military', -0.6, 20, 21, 3, 0.6, 'none', 'Plaek Phibunsongkhram'],
    ['IDN', 'Endonezya', 'IDN', 'asia', 'democracy', 0.1, 70, 80, 5, 0.45, 'none', 'Sukarno'],
    ['PHL', 'Filipinler', 'PHL', 'asia', 'democracy', -0.7, 25, 21, 2, 0.6, 'none', ''],
    ['CHN', 'Çin Halk Cumhuriyeti', 'CHN', 'asia', 'communist', 0.95, 300, 580, 45, 0.7, 'ally', 'Mao Zedong'],
    ['TWN', 'Çin Cumhuriyeti (Tayvan)', 'TWN', 'asia', 'authoritarian', -0.95, 8, 8.5, 6, 0.75, 'none', 'Çan Kay-şek'],
    ['MNG', 'Moğolistan', 'MNG', 'asia', 'communist', 0.95, 1.2, 0.8, 1, 0.8, 'satellite', 'Yumjaagiin Tsedenbal'],
    ['PRK', 'Kuzey Kore', 'PRK', 'asia', 'communist', 0.95, 8, 8.5, 10, 0.5, 'dependent', 'Kim İl-sung'],
    ['KOR', 'Güney Kore', 'KOR', 'asia', 'authoritarian', -0.9, 20, 21, 12, 0.5, 'none', 'Syngman Rhee'],
    ['JPN', 'Japonya', 'JPN', 'asia', 'democracy', -0.6, 190, 87, 3, 0.8, 'none', 'Şigeru Yoşida'],
    ['AUS', 'Avustralya', 'AUS,PNG', 'oceania', 'democracy', -0.6, 65, 8.8, 4, 0.95, 'none', 'Robert Menzies'],
    ['NZL', 'Yeni Zelanda', 'NZL', 'oceania', 'democracy', -0.5, 15, 2, 1, 0.95, 'none', ''],
    ['DRV', 'Vietnam Demokratik Cumhuriyeti (Viet Minh)', '', 'asia', 'communist', 0.9, 4, 12, 6, 0.6, 'partner', 'Ho Şi Minh']
  ];
  // Sömürge ve manda bölgeleri (1953): bölge -> [sahip, ad, bağımsızlık baskısı başlangıcı]
  var COL = {
    DZA: ['FRA', 'Cezayir', 0.35], MAR: ['FRA', 'Fas (Fransız/İspanyol himayesi)', 0.45], TUN: ['FRA', 'Tunus', 0.45], MRT: ['FRA', 'Moritanya', 0.15],
    MLI: ['FRA', 'Fransız Sudanı', 0.2], NER: ['FRA', 'Nijer', 0.15], TCD: ['FRA', 'Çad', 0.15], SEN: ['FRA', 'Senegal', 0.25], GIN: ['FRA', 'Gine', 0.3],
    CIV: ['FRA', 'Fildişi Sahili', 0.2], BFA: ['FRA', 'Yukarı Volta', 0.15], BEN: ['FRA', 'Dahomey', 0.2], TGO: ['FRA', 'Togo (vesayet)', 0.25],
    CMR: ['FRA', 'Kamerun (vesayet)', 0.35], GAB: ['FRA', 'Gabon', 0.15], COG: ['FRA', 'Orta Kongo', 0.2], CAF: ['FRA', 'Ubangi-Şari', 0.15],
    MDG: ['FRA', 'Madagaskar', 0.3], DJI: ['FRA', 'Fransız Somalisi', 0.1], KHM: ['FRA', 'Kamboçya', 0.55], LAO: ['FRA', 'Laos', 0.5],
    VNN: ['FRA', 'Kuzey Vietnam (Fransız Birliği)', 0.7], VNS: ['FRA', 'Güney Vietnam (Fransız Birliği)', 0.5], NCL: ['FRA', 'Yeni Kaledonya', 0.05], VUT: ['FRA', 'Yeni Hebridler', 0.05],
    NGA: ['GBR', 'Nijerya', 0.35], GHA: ['GBR', 'Altın Sahil', 0.5], SLE: ['GBR', 'Sierra Leone', 0.2], GMB: ['GBR', 'Gambiya', 0.15],
    KEN: ['GBR', 'Kenya', 0.45], UGA: ['GBR', 'Uganda', 0.25], TZA: ['GBR', 'Tanganika (vesayet)', 0.25], ZMB: ['GBR', 'Kuzey Rodezya', 0.2],
    ZWE: ['GBR', 'Güney Rodezya', 0.15], MWI: ['GBR', 'Nyasaland', 0.2], BWA: ['GBR', 'Beçuanaland', 0.1], LSO: ['GBR', 'Basutoland', 0.1],
    SWZ: ['GBR', 'Svaziland', 0.1], SDN: ['GBR', 'Sudan (İngiliz-Mısır)', 0.55], SSD: ['GBR', 'Güney Sudan (İngiliz-Mısır)', 0.3], SML: ['GBR', 'İngiliz Somalisi', 0.2],
    MYS: ['GBR', 'Malaya ve Kuzey Borneo', 0.45], BRN: ['GBR', 'Brunei', 0.1], CYP: ['GBR', 'Kıbrıs', 0.45], NCY: ['GBR', 'Kıbrıs (kuzey)', 0.45],
    KWT: ['GBR', 'Kuveyt', 0.2], ARE: ['GBR', 'Sahil Devletleri', 0.1], QAT: ['GBR', 'Katar', 0.1], BLZ: ['GBR', 'İngiliz Hondurası', 0.1],
    GUY: ['GBR', 'İngiliz Guyanası', 0.3], JAM: ['GBR', 'Jamaika', 0.25], TTO: ['GBR', 'Trinidad', 0.2], BHS: ['GBR', 'Bahamalar', 0.05],
    FJI: ['GBR', 'Fiji', 0.05], SLB: ['GBR', 'Solomon Adaları', 0.05],
    COD: ['BEL', 'Belçika Kongosu', 0.3], RWA: ['BEL', 'Ruanda (vesayet)', 0.2], BDI: ['BEL', 'Burundi (vesayet)', 0.2],
    AGO: ['PRT', 'Angola', 0.2], MOZ: ['PRT', 'Mozambik', 0.2], GNB: ['PRT', 'Portekiz Ginesi', 0.2], TLS: ['PRT', 'Portekiz Timoru', 0.05],
    ESH: ['ESP', 'İspanyol Sahrası', 0.1], GNQ: ['ESP', 'İspanyol Ginesi', 0.1], SOM: ['ITA', 'Somali (İtalyan vesayeti)', 0.35], SUR: ['NLD', 'Surinam', 0.1], FLK: ['GBR', 'Falkland Adaları', 0.0]
  };
  // SSCB bölgeleri (16 cumhuriyet; RSFSR 9 şematik bölge). Nüfus milyon (yaklaşık, kalibrasyon).
  // [id, ad, harita, nüfus, din/kültür, sektör ağırlıkları {tarım, enerji, ağır, tüketim}, refah, güven, milliyetçilik]
  var REP = [
    ['R_MOS', 'RSFSR — Moskova ve Merkez', 'R_MOS', 30, 'Ortodoks/Rus', [0.08, 0.04, 0.20, 0.24], 0.62, 0.75, 0.05],
    ['R_LEN', 'RSFSR — Leningrad ve Kuzeybatı', 'R_LEN', 11, 'Ortodoks/Rus', [0.03, 0.03, 0.10, 0.10], 0.58, 0.7, 0.05],
    ['R_NOR', 'RSFSR — Kuzey (Arhangelsk, Komi)', 'R_NOR', 4, 'Ortodoks/Rus, Komi', [0.01, 0.06, 0.03, 0.01], 0.42, 0.65, 0.05],
    ['R_VOL', 'RSFSR — Volga', 'R_VOL', 17, 'Ortodoks/Rus, Tatar-Başkurt (Müslüman)', [0.12, 0.08, 0.10, 0.08], 0.48, 0.68, 0.12],
    ['R_SOU', 'RSFSR — Güney, Kırım ve Kuzey Kafkasya', 'R_SOU', 15.1, 'Ortodoks, Kafkas Müslüman halkları', [0.11, 0.06, 0.05, 0.05], 0.45, 0.55, 0.2],
    ['R_URA', 'RSFSR — Ural', 'R_URA', 12, 'Ortodoks/Rus', [0.04, 0.08, 0.15, 0.05], 0.5, 0.7, 0.05],
    ['R_WSB', 'RSFSR — Batı Sibirya', 'R_WSB', 9, 'Ortodoks/Rus', [0.05, 0.08, 0.06, 0.03], 0.44, 0.68, 0.04],
    ['R_ESB', 'RSFSR — Doğu Sibirya', 'R_ESB', 6, 'Ortodoks/Rus, Buryat (Budist)', [0.02, 0.05, 0.04, 0.02], 0.4, 0.65, 0.06],
    ['R_FEA', 'RSFSR — Uzak Doğu', 'R_FEA', 4.5, 'Ortodoks/Rus, Saha', [0.01, 0.04, 0.03, 0.01], 0.45, 0.65, 0.05],
    ['KFS', 'Karelya-Fin SSC', 'R_KFS', 0.6, 'Ortodoks/Lüteriyen, Karel-Fin', [0.003, 0.004, 0.004, 0.003], 0.45, 0.6, 0.12],
    ['UKR', 'Ukrayna SSC', 'UKR', 38, 'Ortodoks, Grek Katolik (batı)', [0.26, 0.20, 0.17, 0.16], 0.5, 0.6, 0.25],
    ['BLR', 'Beyaz Rusya SSC', 'BLR', 8, 'Ortodoks, Katolik azınlık', [0.05, 0.01, 0.03, 0.04], 0.44, 0.7, 0.1],
    ['EST', 'Estonya SSC', 'EST', 1.1, 'Lüteriyen, Eston', [0.01, 0.01, 0.01, 0.015], 0.6, 0.35, 0.6],
    ['LVA', 'Letonya SSC', 'LVA', 2, 'Lüteriyen/Katolik, Leton', [0.015, 0.005, 0.015, 0.02], 0.6, 0.35, 0.55],
    ['LTU', 'Litvanya SSC', 'LTU', 2.6, 'Katolik, Litvan', [0.025, 0.003, 0.01, 0.015], 0.52, 0.3, 0.6],
    ['MDA', 'Moldova SSC', 'MDA', 2.6, 'Ortodoks, Romen-Moldovan', [0.025, 0.002, 0.003, 0.01], 0.4, 0.5, 0.3],
    ['GEO', 'Gürcistan SSC', 'GEO', 3.9, 'Gürcü Ortodoks', [0.02, 0.01, 0.01, 0.015], 0.5, 0.55, 0.4],
    ['ARM', 'Ermenistan SSC', 'ARM', 1.6, 'Ermeni Apostolik', [0.008, 0.005, 0.008, 0.01], 0.47, 0.6, 0.35],
    ['AZE', 'Azerbaycan SSC', 'AZE', 3.2, 'Şii Müslüman, Azerbaycan Türkü', [0.015, 0.09, 0.01, 0.01], 0.45, 0.55, 0.3],
    ['KAZ', 'Kazakistan SSC', 'KAZ', 6.6, 'Sünni Müslüman Kazak, Rus/Alman sürgünler', [0.05, 0.05, 0.03, 0.02], 0.4, 0.55, 0.25],
    ['UZB', 'Özbekistan SSC', 'UZB', 6.5, 'Sünni Müslüman, Özbek', [0.04, 0.02, 0.01, 0.025], 0.36, 0.55, 0.3],
    ['TKM', 'Türkmenistan SSC', 'TKM', 1.4, 'Sünni Müslüman, Türkmen', [0.008, 0.015, 0.002, 0.004], 0.35, 0.55, 0.25],
    ['KGZ', 'Kırgızistan SSC', 'KGZ', 1.9, 'Sünni Müslüman, Kırgız', [0.01, 0.003, 0.003, 0.005], 0.35, 0.55, 0.25],
    ['TJK', 'Tacikistan SSC', 'TJK', 1.7, 'Sünni Müslüman, Tacik', [0.01, 0.002, 0.002, 0.004], 0.33, 0.55, 0.3]
  ];
  CW.DATA = CW.DATA || {};
  CW.DATA.countries = C.map(function (r) {
    return { id: r[0], name: r[1], terr: r[2] ? r[2].split(',') : [], region: r[3], gov: r[4], ideo: r[5], gdp: r[6], pop: r[7], mil: r[8], stab: r[9], suStatus: r[10], leader: r[11] };
  });
  CW.DATA.colonies = COL;
  CW.DATA.republics = REP.map(function (r) {
    return { id: r[0], name: r[1], terr: r[2], terrs: r[0] === 'R_SOU' ? ['R_SOU', 'KRM'] : [r[2]], pop: r[3], culture: r[4], w: { agri: r[5][0], energy: r[5][1], heavy: r[5][2], consumer: r[5][3] }, wealth: r[6], trust: r[7], nat: r[8] };
  });
  CW.DATA.SOVIET_TERR = REP.map(function (r) { return r[2]; }).concat(['KRM']); // Kırım 1953'te RSFSR'ye bağlı (Güney bölgesi)
  // Başlangıç ilişki düzeltmeleri (oyun tasarımı değerleri): ülke -> SSCB'ye güven, ABD'ye güven
  CW.DATA.relSeed = {
    CHN: [60, -70], YUG: [-45, 20], FIN: [15, 10], TUR: [-45, 55], IRN: [-10, -5], IND: [15, 10], EGY: [0, 0], ISR: [-5, 25], GRC: [-40, 50],
    AUT: [-10, 30], BRD: [-50, 60], JPN: [-35, 50], TWN: [-80, 70], KOR: [-80, 70], PRK: [65, -90], GTM: [5, -25], IDN: [5, 5], MMR: [5, 5],
    AFG: [10, 5], DDR: [55, -70], POL: [35, -50], CSK: [45, -50], HUN: [30, -45], ROU: [35, -45], BGR: [55, -50], ALB: [60, -60], MNG: [70, -40], DRV: [55, -60],
    GBR: [-25, 75], FRA: [-15, 50], ITA: [-20, 55], SWE: [-10, 30], CUB: [-30, 40], ARG: [-5, -5], ESP: [-80, 20], PRT: [-70, 30]
  };
  // Tarihsel 1953 toprak/siyasi uyuşmazlıkları (devlet hafızası tohumları)
  CW.DATA.memorySeed = [
    { a: 'TUR', b: 'SU', type: 'threat', mag: -30, text: '1945–46 Kars-Ardahan toprak talepleri ve Boğazlar notası', t: -90 },
    { a: 'YUG', b: 'SU', type: 'split', mag: -35, text: '1948 Tito–Stalin ayrılığı ve Kominform ihracı', t: -57 },
    { a: 'IRN', b: 'SU', type: 'threat', mag: -15, text: '1946 İran Azerbaycanı krizi', t: -84 },
    { a: 'CHN', b: 'SU', type: 'treaty', mag: 25, text: '1950 Çin–Sovyet Dostluk, İttifak ve Karşılıklı Yardım Antlaşması', t: -37 },
    { a: 'BRD', b: 'SU', type: 'threat', mag: -20, text: '1948–49 Berlin ablukası', t: -57 },
    { a: 'FIN', b: 'SU', type: 'treaty', mag: 10, text: '1948 Dostluk, İşbirliği ve Karşılıklı Yardım Antlaşması', t: -60 },
    { a: 'KOR', b: 'SU', type: 'war', mag: -30, text: 'Kore Savaşı\'nda Kuzey\'e verilen destek', t: -32 },
    { a: 'USA', b: 'SU', type: 'war', mag: -20, text: 'Kore Savaşı\'nda karşı cephelerde yer alınması', t: -32 },
    { a: 'GRC', b: 'SU', type: 'war', mag: -20, text: 'Yunan İç Savaşı\'nda komünist cepheye destek algısı', t: -50 },
    { a: 'POL', b: 'SU', type: 'occupation', mag: -15, text: 'Savaş sonrası siyasi düzenin Sovyet denetiminde kurulması', t: -96 },
    { a: 'HUN', b: 'SU', type: 'occupation', mag: -15, text: 'Rákosi rejiminin Sovyet desteğiyle kurulması', t: -60 }
  ];
})();
