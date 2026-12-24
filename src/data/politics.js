// Karakterler, hizipler, yasalar, reform paketleri, kurumlar.
// Doğum yılları tarihseldir. Yetenek puanları (0–10), sağlık ve hırs değerleri OYUN TASARIMI / KALİBRASYON değerleridir.
(function () {
  'use strict';
  var D = CW.DATA;
  // [id, ad, doğum, hizip, reform(-1..1), yön, eko, dip, ask, güv, bil, sağlık, hırs, aktif_yıl, not]
  var P = [
    ['malenkov', 'Georgi Malenkov', 1902, 'techno', 0.35, 7, 6, 5, 3, 5, 4, 0.75, 0.7, 1953, 'Bakanlar Kurulu Başkanı (Mart 1953)'],
    ['khrushchev', 'Nikita Kruşçev', 1894, 'appar', 0.5, 7, 5, 5, 4, 4, 3, 0.8, 0.85, 1953, 'Parti Sekreterliği'],
    ['beria', 'Lavrenti Beriya', 1899, 'sec', 0.3, 8, 6, 4, 4, 9, 5, 0.75, 0.95, 1953, 'Birleşik İçişleri Bakanı'],
    ['molotov', 'Vyaçeslav Molotov', 1890, 'hard', -0.7, 6, 4, 8, 3, 5, 2, 0.75, 0.5, 1953, 'Dışişleri Bakanı'],
    ['bulganin', 'Nikolay Bulganin', 1895, 'appar', 0.0, 5, 4, 5, 6, 3, 2, 0.7, 0.4, 1953, 'Savunma Bakanı'],
    ['kaganovich', 'Lazar Kaganoviç', 1893, 'hard', -0.8, 7, 5, 3, 2, 6, 2, 0.75, 0.5, 1953, 'Başbakan yardımcısı'],
    ['voroshilov', 'Kliment Voroşilov', 1881, 'hard', -0.5, 4, 2, 4, 4, 3, 1, 0.6, 0.2, 1953, 'Yüksek Sovyet Prezidyumu Başkanı'],
    ['mikoyan', 'Anastas Mikoyan', 1895, 'techno', 0.4, 7, 8, 7, 2, 3, 3, 0.8, 0.3, 1953, 'Ticaret Bakanı'],
    ['zhukov', 'Georgi Jukov', 1896, 'mil', 0.1, 5, 2, 3, 10, 4, 2, 0.75, 0.6, 1953, 'Savunma Bakan yardımcısı'],
    ['suslov', 'Mihail Suslov', 1902, 'appar', -0.6, 6, 3, 5, 2, 5, 2, 0.7, 0.3, 1953, 'İdeoloji sekreteri'],
    ['kosygin', 'Aleksey Kosıgin', 1904, 'techno', 0.45, 8, 9, 5, 2, 3, 4, 0.8, 0.3, 1953, 'Ekonomi yöneticisi'],
    ['brezhnev', 'Leonid Brejnev', 1906, 'appar', -0.1, 6, 3, 5, 5, 4, 2, 0.8, 0.6, 1953, 'Ordu siyasi idaresi'],
    ['gromyko', 'Andrey Gromıko', 1909, 'appar', -0.1, 6, 3, 9, 2, 3, 2, 0.85, 0.3, 1953, 'Diplomat'],
    ['shepilov', 'Dmitri Şepilov', 1905, 'reform', 0.4, 5, 5, 6, 2, 2, 4, 0.8, 0.4, 1953, 'Pravda başyazarı'],
    ['saburov', 'Maksim Saburov', 1900, 'techno', 0.1, 6, 7, 3, 2, 2, 4, 0.75, 0.3, 1953, 'Gosplan Başkanı'],
    ['pervukhin', 'Mihail Pervuhin', 1904, 'techno', 0.0, 6, 7, 3, 3, 2, 5, 0.75, 0.3, 1953, 'Sanayi yöneticisi'],
    ['serov', 'İvan Serov', 1905, 'sec', -0.4, 6, 2, 2, 5, 8, 2, 0.8, 0.5, 1953, 'Güvenlik subayı'],
    ['kruglov', 'Sergey Kruglov', 1907, 'sec', -0.3, 6, 2, 2, 3, 7, 2, 0.8, 0.3, 1953, 'İçişleri yöneticisi'],
    ['vasilevsky', 'Aleksandr Vasilevski', 1895, 'mil', 0.0, 6, 2, 3, 9, 3, 3, 0.7, 0.2, 1953, 'Mareşal'],
    ['sokolovsky', 'Vasili Sokolovski', 1897, 'mil', 0.0, 6, 2, 3, 8, 3, 3, 0.7, 0.2, 1953, 'Genelkurmay Başkanı'],
    ['konev', 'İvan Konev', 1897, 'mil', -0.2, 5, 2, 2, 8, 3, 2, 0.75, 0.3, 1953, 'Mareşal'],
    ['nesmeyanov', 'Aleksandr Nesmeyanov', 1899, 'techno', 0.3, 6, 3, 4, 1, 1, 9, 0.75, 0.1, 1953, 'Bilimler Akademisi Başkanı'],
    ['keldysh', 'Mstislav Keldış', 1911, 'techno', 0.2, 7, 3, 4, 2, 1, 10, 0.75, 0.2, 1953, 'Matematikçi, uzay programı kuramcısı'],
    ['kurchatov', 'İgor Kurçatov', 1903, 'techno', 0.2, 7, 3, 3, 3, 1, 10, 0.6, 0.1, 1953, 'Atom projesi bilimsel yöneticisi'],
    ['korolev', 'Sergey Korolyov', 1907, 'techno', 0.1, 8, 3, 2, 4, 1, 10, 0.65, 0.3, 1953, 'Baş roket tasarımcısı'],
    ['ustinov', 'Dmitri Ustinov', 1908, 'mil', -0.2, 8, 5, 2, 7, 3, 6, 0.8, 0.4, 1953, 'Savunma sanayisi yöneticisi'],
    ['andropov', 'Yuri Andropov', 1914, 'sec', 0.1, 7, 4, 6, 3, 8, 3, 0.75, 0.6, 1953, 'Diplomat/parti görevlisi'],
    ['shelepin', 'Aleksandr Şelepin', 1918, 'sec', -0.3, 6, 3, 3, 2, 7, 2, 0.85, 0.8, 1953, 'Komsomol lideri'],
    ['podgorny', 'Nikolay Podgorni', 1903, 'nat', -0.1, 5, 4, 4, 2, 3, 2, 0.75, 0.5, 1953, 'Ukrayna parti yöneticisi'],
    ['kirichenko', 'Aleksey Kiriçenko', 1908, 'nat', 0.0, 5, 4, 3, 2, 3, 2, 0.75, 0.6, 1953, 'Ukrayna parti yöneticisi'],
    ['kozlov', 'Frol Kozlov', 1908, 'appar', -0.3, 6, 4, 3, 2, 3, 2, 0.6, 0.6, 1953, 'Leningrad parti yöneticisi'],
    ['furtseva', 'Yekaterina Furtseva', 1910, 'reform', 0.3, 6, 3, 4, 1, 2, 3, 0.75, 0.5, 1953, 'Moskova parti yöneticisi'],
    ['baibakov', 'Nikolay Baybakov', 1911, 'techno', 0.0, 7, 8, 3, 2, 2, 5, 0.85, 0.2, 1953, 'Petrol sanayisi yöneticisi'],
    ['mazurov', 'Kirill Mazurov', 1914, 'nat', 0.0, 6, 5, 3, 2, 3, 3, 0.8, 0.3, 1956, 'Beyaz Rusya parti yöneticisi'],
    ['chernenko', 'Konstantin Çernenko', 1911, 'appar', -0.4, 5, 2, 3, 1, 3, 1, 0.6, 0.3, 1960, 'Parti aygıtı'],
    ['glushkov', 'Viktor Gluşkov', 1923, 'techno', 0.5, 6, 5, 2, 1, 1, 10, 0.8, 0.2, 1958, 'Sibernetik bilimci'],
    ['sakharov', 'Andrey Saharov', 1921, 'reform', 0.9, 4, 2, 5, 1, 1, 10, 0.8, 0.1, 1955, 'Fizikçi'],
    ['ligachev', 'Yegor Ligaçov', 1920, 'appar', -0.3, 7, 4, 3, 1, 4, 2, 0.85, 0.5, 1961, 'Bölge parti sekreteri'],
    ['romanov', 'Grigori Romanov', 1923, 'hard', -0.5, 6, 4, 3, 2, 4, 2, 0.8, 0.6, 1965, 'Leningrad parti yöneticisi'],
    ['ryzhkov', 'Nikolay Rıjkov', 1929, 'techno', 0.4, 7, 7, 4, 1, 2, 4, 0.85, 0.4, 1970, 'Sanayi yöneticisi'],
    ['yakovlev', 'Aleksandr Yakovlev', 1923, 'reform', 0.8, 5, 4, 7, 1, 2, 4, 0.85, 0.4, 1965, 'İdeoloji yöneticisi'],
    ['shevardnadze', 'Eduard Şevardnadze', 1928, 'nat', 0.6, 7, 4, 8, 1, 5, 2, 0.85, 0.5, 1968, 'Gürcistan parti yöneticisi'],
    ['gorbachev', 'Mihail Gorbaçov', 1931, 'reform', 0.75, 7, 5, 8, 1, 3, 3, 0.9, 0.8, 1972, 'Stavropol parti yöneticisi'],
    ['yeltsin', 'Boris Yeltsin', 1931, 'reform', 0.6, 6, 4, 4, 1, 3, 2, 0.75, 0.9, 1976, 'Sverdlovsk parti yöneticisi']
  ];
  D.characters = P.map(function (r) {
    return { id: r[0], name: r[1], born: r[2], faction: r[3], reform: r[4], sk: { adm: r[5], eco: r[6], dip: r[7], mil: r[8], sec: r[9], sci: r[10] }, health: r[11], amb: r[12], from: r[13], note: r[14] };
  });
  // Kurgusal yeni kuşak için ad havuzu (oyun içi üretilen kurgusal kişiler)
  D.genNames = { first: ['Pyotr', 'İvan', 'Sergey', 'Viktor', 'Aleksey', 'Oleg', 'Yuri', 'Anatoli', 'Gennadi', 'Valentin', 'Boris', 'Vladimir', 'Arkadi', 'Ruslan', 'Nursultan', 'Vytautas', 'Ilmar', 'Galina', 'Tamara', 'Nina', 'Levan', 'Arif'],
    last: ['Orlov', 'Kuznetsov', 'Belov', 'Fedorov', 'Volkov', 'Sokolov', 'Lebedev', 'Kovalenko', 'Morozov', 'Tkachenko', 'Abdullayev', 'Nazarbekov', 'Petrauskas', 'Kalnins', 'Tamm', 'Beridze', 'Grigoryan', 'Rahimov', 'Zaitsev', 'Polyakov'] };

  D.factions = {
    hard: { name: 'Stalinist sertlik yanlıları', color: '#5a1414', pref: { press: -2, religion: -1, security: -2, planning: -1, ownership: -2, participation: -2, rights: -1, leadership: 1, agri: -1, foreigntrade: -1, prices: -1, federal: -1 }, likes: 'Disiplin, ağır sanayi, ideolojik saflık' },
    appar: { name: 'Parti aygıtı', color: '#8a2a1f', pref: { participation: -2, press: -1, federal: -1, leadership: -1, security: 0, planning: -0.5, ownership: -1 }, likes: 'İstikrar, kadro güvencesi, kolektif yönetim' },
    techno: { name: 'Teknokratlar ve yöneticiler', color: '#65572E', pref: { planning: 1.5, prices: 1, foreigntrade: 1, agri: 1, ownership: 0.5, press: 0.3 }, likes: 'Verimlilik, bilim, ekonomik büyüme' },
    reform: { name: 'Reformcular', color: '#8F4A1C', pref: { press: 2, rights: 2, security: 1.5, participation: 1.5, religion: 1, planning: 1, ownership: 1, federal: 0.5 }, likes: 'Çözülme, özgürlükler, yaşam standardı' },
    mil: { name: 'Ordu ve savunma sanayisi', color: '#4a4a3a', pref: { security: 0.5, leadership: -0.5, press: -0.5 }, likes: 'Savunma bütçesi, prestij, Batı karşısında güç' },
    sec: { name: 'Güvenlik aygıtı', color: '#2d2d3a', pref: { security: -2, press: -1.5, rights: -1, participation: -1, religion: -0.5 }, likes: 'Yetki, kaynak, denetim' },
    nat: { name: 'Cumhuriyet kadroları', color: '#6a5a8a', pref: { federal: 2, religion: 0.5, press: 0.3, planning: 0.5 }, likes: 'Özerklik, bölgesel yatırım' }
  };
  // Başlangıç Merkez Komitesi ağırlıkları (kalibrasyon)
  D.factionStart = { hard: 0.20, appar: 0.30, techno: 0.14, reform: 0.04, mil: 0.12, sec: 0.12, nat: 0.08 };

  // Yasalar: seviye 0..n. Etkileri simülasyon formüllerinde seviyeye göre okunur.
  D.laws = {
    leadership: { name: 'Liderlik modeli', levels: ['Kolektif liderlik', 'Baskın genel sekreter', 'Tek adam yönetimi'], cost: 35, months: 3, desc: 'Gücün Prezidyum içinde nasıl paylaşıldığı.' },
    press: { name: 'Basın ve ifade', levels: ['Tam sansür', 'Denetimli basın', 'Çözülme (sınırlı açıklık)', 'Glasnost (açıklık)', 'Serbest basın'], cost: 25, months: 4, desc: 'Açıklık meşruiyeti ve beklentileri artırır; milliyetçiliği görünür kılar.' },
    religion: { name: 'Din politikası', levels: ['Ateist kampanya / baskı', 'Kısıtlı hoşgörü', 'Hoşgörü', 'Din özgürlüğü'], cost: 15, months: 3, desc: 'Dindar bölgelerin memnuniyeti, ideolojik hiziplerin tepkisi.' },
    participation: { name: 'Siyasi katılım', levels: ['Kapalı tek parti', 'Parti içi demokrasi', 'Çok adaylı sovyet seçimleri', 'Çok partili sistem'], cost: 40, months: 8, desc: 'Meşruiyet ve memnuniyet; parti tekelini zayıflatır.' },
    ownership: { name: 'Ekonomik mülkiyet', levels: ['Tam devlet mülkiyeti', 'Kooperatiflere izin', 'Küçük özel teşebbüs', 'Karma mülkiyet'], cost: 30, months: 6, desc: 'Tüketim malları ve hizmet arzı, eşitsizlik.' },
    planning: { name: 'Planlama sistemi', levels: ['Merkezî planlama', 'İşletme özerkliği', 'Piyasa sosyalizmi', 'Piyasa ekonomisi'], cost: 35, months: 9, desc: 'Verimlilik, yenilik, enflasyon ve geçiş şoku.' },
    prices: { name: 'Fiyat rejimi', levels: ['Sabit devlet fiyatları', 'Kısmen esnek fiyatlar', 'Serbest fiyatlar'], cost: 30, months: 4, desc: 'Kıtlık yerine enflasyon; sübvansiyon yükü.' },
    security: { name: 'Güvenlik kurumlarının yetkileri', levels: ['Kitlesel baskı ve Gulag', 'Güçlü güvenlik devleti', 'Yasal sınırlar', 'Parlamenter denetim'], cost: 30, months: 5, desc: 'Devlet kontrolü ile korku ve iş gücü kaybı arasındaki denge.' },
    rights: { name: 'Toplumsal haklar', levels: ['Asgari haklar', 'Sosyal haklar (emeklilik, çalışma saatleri)', 'Sivil haklar ve seyahat'], cost: 20, months: 5, desc: 'Memnuniyet ve bütçe yükü.' },
    federal: { name: 'Federal yapı', levels: ['Aşırı merkeziyet', 'Sovyet federalizmi', 'Genişletilmiş cumhuriyet özerkliği', 'Konfederal birlik'], cost: 30, months: 6, desc: 'Cumhuriyetlerin güveni ve ayrılık eğilimi.' },
    foreigntrade: { name: 'Dış ticaret rejimi', levels: ['Devlet tekeli', 'Lisanslı işletmeler', 'Açık ticaret ve ortak girişimler'], cost: 20, months: 4, desc: 'İhracat, teknoloji ithali, dolar sistemine bağımlılık.' },
    agri: { name: 'Tarım örgütlenmesi', levels: ['Kolhoz/sovhoz, düşük alım fiyatları', 'Kolhoz reformu, yüksek alım fiyatları', 'Aile sözleşmesi/kiralama', 'Özel çiftlikler'], cost: 20, months: 6, desc: 'Gıda üretimi, köylü memnuniyeti, bütçe yükü.' }
  };
  D.lawStart = { leadership: 0, press: 0, religion: 1, participation: 0, ownership: 0, planning: 0, prices: 0, security: 0, rights: 0, federal: 1, foreigntrade: 0, agri: 0 };
  D.packages = [
    { id: 'thaw', name: 'Çözülme paketi', laws: { press: 2, security: 1, rights: 1 }, note: 'Gulag affı, rehabilitasyonlar, sansürün gevşemesi.' },
    { id: 'agrarian', name: 'Tarım yeniden yapılanması', laws: { agri: 1 }, extra: 'procure', note: 'Alım fiyatlarını artır, kolhoz borçlarını sil.' },
    { id: 'kosygin', name: 'Ekonomik yönetim reformu', laws: { planning: 1, prices: 1 }, note: 'İşletmelere kâr ve kendi yatırım fonu.' },
    { id: 'coop', name: 'Kooperatif ekonomisi', laws: { ownership: 1, agri: 2, foreigntrade: 1 }, note: 'Kooperatifler, aile çiftçiliği, lisanslı ticaret.' },
    { id: 'marketsoc', name: 'Piyasa sosyalizmi', laws: { planning: 2, prices: 1, ownership: 2, foreigntrade: 1 }, note: 'Sosyal mülkiyet + piyasa koordinasyonu.' },
    { id: 'glasnost', name: 'Açıklık ve demokratikleşme', laws: { press: 3, participation: 2, security: 2, rights: 2 }, note: 'Çok adaylı seçimler, açıklık, hukuk devleti.' },
    { id: 'federation', name: 'Yeni birlik antlaşması', laws: { federal: 2, religion: 2 }, note: 'Cumhuriyetlere geniş özerklik.' },
    { id: 'restoration', name: 'Düzen ve disiplin', laws: { press: 0, security: 0, leadership: 2 }, note: 'Sertlik yanlılarının restorasyon programı.' },
    { id: 'pluralism', name: 'Çok partili demokrasiye geçiş', laws: { participation: 3, press: 4, security: 3 }, note: 'Partinin anayasal tekelinin kaldırılması.' }
  ];
  D.institutions = {
    party: { name: 'Parti Merkez Komitesi Sekreterliği', skill: 'adm' },
    economy: { name: 'Bakanlar Kurulu ve Gosplan', skill: 'eco' },
    foreign: { name: 'Dışişleri Bakanlığı', skill: 'dip' },
    defense: { name: 'Savunma Bakanlığı ve Genelkurmay', skill: 'mil' },
    security: { name: 'Birleşik İçişleri Bakanlığı (MVD)', skill: 'sec' },
    science: { name: 'SSCB Bilimler Akademisi', skill: 'sci' }
  };
  D.instStartHeads = { party: 'khrushchev', economy: 'saburov', foreign: 'molotov', defense: 'bulganin', security: 'beria', science: 'nesmeyanov' };
  D.presidiumStart = ['malenkov', 'khrushchev', 'beria', 'molotov', 'bulganin', 'kaganovich', 'voroshilov', 'mikoyan', 'saburov', 'pervukhin'];
  D.leaderChoices = [
    { id: 'malenkov', pitch: 'Bakanlar Kurulu Başkanı. Tüketim mallarına öncelik, ağır sanayi lobisiyle gerilim.', power: 45, mods: { techno: 12, appar: -4 } },
    { id: 'khrushchev', pitch: 'Parti aygıtının adamı. Tarım ve parti örgütü üzerinden yükselir; destalinizasyona yatkın.', power: 40, mods: { appar: 12, hard: -5 } },
    { id: 'beria', pitch: 'Güvenlik aygıtını elinde tutar. Güçlü ama korkulan; Prezidyum ona karşı birleşebilir.', power: 55, mods: { sec: 25, appar: -20, hard: -15, mil: -20 } },
    { id: 'molotov', pitch: 'Eski muhafız ve dış politika ustası. Sertlik yanlılarının desteği, reformculardan uzak.', power: 35, mods: { hard: 18, reform: -15, techno: -5 } }
  ];
  // ABD başkan adayları havuzu (tarihsel kişiler; seçim sonuçları simülasyona bağlıdır)
  D.usPool = [
    ['eisenhower', 'Dwight D. Eisenhower', 1890, 'R', 0.2, 8], ['nixon', 'Richard Nixon', 1913, 'R', 0.4, 7], ['stevenson', 'Adlai Stevenson', 1900, 'D', -0.2, 6],
    ['kennedy', 'John F. Kennedy', 1917, 'D', 0.3, 7], ['johnson', 'Lyndon B. Johnson', 1908, 'D', 0.3, 7], ['goldwater', 'Barry Goldwater', 1909, 'R', 0.9, 5],
    ['humphrey', 'Hubert Humphrey', 1911, 'D', 0.0, 6], ['rockefeller', 'Nelson Rockefeller', 1908, 'R', 0.2, 6], ['reagan', 'Ronald Reagan', 1911, 'R', 0.8, 7],
    ['carter', 'Jimmy Carter', 1924, 'D', -0.3, 6], ['ford', 'Gerald Ford', 1913, 'R', 0.2, 6], ['mcgovern', 'George McGovern', 1922, 'D', -0.6, 5], ['bush', 'George H. W. Bush', 1924, 'R', 0.4, 7]
  ].map(function (r) { return { id: r[0], name: r[1], born: r[2], party: r[3], hawk: r[4], skill: r[5] }; });
})();
