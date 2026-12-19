// V0.8.5: Portre Paketi V2.0 entegrasyonu. Görseller ui/portrait-assets.js içinde gömülü (çevrimdışı, harici bağlantı yok);
// kaynak PNG'ler ve eşleştirme tablosu assets/portraits/ (index.json, README_TR.txt). Portreler yapay zekâ ile üretilmiş temsili
// illüstrasyonlardır, arşiv fotoğrafı değildir; tarihsel yüz benzerliği doğrulanmamıştır.
// Bu modül yalnızca görünüm üretir: oyun durumunu değiştirmez, kayda hiçbir şey yazmaz.
// Eşleştirme kuralları:
//  - Tarihsel karakter: karakter kimliği (chars[id].id) paketteki kimlikle aynıdır (44/44).
//  - ABD başkanı: s.us.pres (usPool kimliği, 13/13). Kurgusal başkan: sivil havuzdan kimliğe bağlı kalıcı portre.
//  - Yabancı lider: c.leader adı, paketteki adla (aksan ve "Şah/Kral" gibi unvanlar yok sayılarak) eşleşirse. Eşleşmezse ya da
//    lider bir kişi değil bir yönetim etiketi ise ("Askerî cunta") eski özgün SVG portre kullanılır.
//  - Kurgusal Sovyet kadrosu: hizbine göre DONDURULMUŞ V2 havuzundan, kimliğin özetine (hash) göre. Havuz listeleri değiştirilmez;
//    böylece aynı karakter her yüklemede ve sonraki sürümlerde aynı portreyi korur. Yeni görseller ancak YENİ bir havuz sürümüyle eklenir.
(function () {
  'use strict';
  var P = CW.Portrait; if (!P || !P.asset) return;
  var svgChar = P.charSvg, svgLeader = P.leaderSvg;
  var NAMES = [["stalin","Josef Stalin"],["malenkov","Georgi Malenkov"],["khrushchev","Nikita Kruşçev"],["beria","Lavrenti Beriya"],["molotov","Vyaçeslav Molotov"],["bulganin","Nikolay Bulganin"],["kaganovich","Lazar Kaganoviç"],["voroshilov","Kliment Voroşilov"],["mikoyan","Anastas Mikoyan"],["zhukov","Georgi Jukov"],["suslov","Mihail Suslov"],["kosygin","Aleksey Kosıgin"],["brezhnev","Leonid Brejnev"],["gromyko","Andrey Gromıko"],["shepilov","Dmitri Şepilov"],["saburov","Maksim Saburov"],["andropov","Yuri Andropov"],["chernenko","Konstantin Çernenko"],["gorbachev","Mihail Gorbaçov"],["ustinov","Dmitri Ustinov"],["korolev","Sergey Korolyov"],["nesmeyanov","Aleksandr Nesmeyanov"],["baibakov","Nikolay Baybakov"],["ponomarev","Boris Ponomaryov"],["furtseva","Yekaterina Furtseva"],["malinovsky","Rodion Malinovski"],["konev","İvan Konev"],["meretskov","Kirill Meretskov"],["vasilevsky","Aleksandr Vasilevski"],["chuikov","Vasili Çuykov"],["batov","Pavel Batov"],["krylov","Nikolay Krılov"],["sokolov","Sergey Sokolov"],["yazov","Dmitri Yazov"],["kulikov","Viktor Kulikov"],["akhromeyev","Sergey Ahromeyev"],["ogarkov","Nikolay Ogarkov"],["grechko","Andrey Greçko"],["eisenhower","Dwight D. Eisenhower"],["kennedy","John F. Kennedy"],["johnson","Lyndon B. Johnson"],["nixon","Richard Nixon"],["ford","Gerald Ford"],["carter","Jimmy Carter"],["reagan","Ronald Reagan"],["bush","George H. W. Bush"],["kissinger","Henry Kissinger"],["mcnamara","Robert McNamara"],["allen_dulles","Allen Dulles"],["colby","William Colby"],["marshall","George C. Marshall"],["mao","Mao Zedong"],["zhou","Zhou Enlai"],["nehru","Jawaharlal Nehru"],["indira_gandhi","Indira Gandhi"],["nasser","Cemal Abdünnasır"],["hoxha","Enver Hoca"],["tito","Josip Broz Tito"],["gomulka","Władysław Gomułka"],["kadar","János Kádár"],["honecker","Erich Honecker"],["de_gaulle","Charles de Gaulle"],["adenauer","Konrad Adenauer"],["macmillan","Harold Macmillan"],["sokolovsky","Vasili Sokolovski"],["aleksandrov","Anatoli Aleksandrov"],["kuznetsov","Vasili Kuznetsov"],["pospelov","Pyotr Pospelov"],["solomentsev","Mihail Solomentsev"],["hoover","J. Edgar Hoover"],["rumsfeld","Donald Rumsfeld"],["liu_shaoqi","Liu Shaoqi"],["deng","Deng Xiaoping"],["castro","Fidel Castro"],["ho_chi_minh","Ho Şi Minh"],["brandt","Willy Brandt"],["wilson","Harold Wilson"],["moro","Aldo Moro"],["palme","Olof Palme"],["zhivkov","Todor Jivkov"],["ceausescu","Nicolae Ceaușescu"],["ryzhkov","Nikolay Rıjkov"],["ligachev","Yegor Ligaçov"],["glushkov","Viktor Gluşkov"],["kurchatov","İgor Kurçatov"],["rokossovsky","Konstantin Rokossovski"],["bagramyan","İvan Bagramyan"],["shevardnadze","Eduard Şevardnadze"],["nazarbayev","Nursultan Nazarbayev"],["karimov","İslam Karimov"],["aliyev","Haydar Aliyev"],["kebich","Vyaçeslav Kebiç"],["john_foster_dulles","John Foster Dulles"],["haig","Alexander Haig"],["weinberger","Caspar Weinberger"],["brzezinski","Zbigniew Brzezinski"],["lin_biao","Lin Biao"],["hua","Hua Guofeng"],["ulbricht","Walter Ulbricht"],["novotny","Antonín Novotný"],["attlee","Clement Attlee"],["pervukhin","Mihail Pervuhin"],["serov","İvan Serov"],["kruglov","Sergey Kruglov"],["keldysh","Mstislav Keldış"],["shelepin","Aleksandr Şelepin"],["podgorny","Nikolay Podgorni"],["kirichenko","Aleksey Kiriçenko"],["kozlov","Frol Kozlov"],["mazurov","Kirill Mazurov"],["sakharov","Andrey Saharov"],["yakovlev","Aleksandr Yakovlev"],["romanov","Grigori Romanov"],["yeltsin","Boris Yeltsin"],["rogov","İvan Rogov"],["stevenson","Adlai Stevenson"],["goldwater","Barry Goldwater"],["humphrey","Hubert Humphrey"],["rockefeller","Nelson Rockefeller"],["mcgovern","George McGovern"],["acheson","Dean Acheson"],["rusk","Dean Rusk"],["oppenheimer","Robert Oppenheimer"],["truman","Harry S. Truman"],["clinton","Bill Clinton"],["inonu","İsmet İnönü"],["menderes","Adnan Menderes"],["bayar","Celal Bayar"],["gursel","Cemal Gürsel"],["demirel","Süleyman Demirel"],["ecevit","Bülent Ecevit"],["evren","Kenan Evren"],["ozal","Turgut Özal"],["erbakan","Necmettin Erbakan"],["turkes","Alparslan Türkeş"],["bierut","Bolesław Bierut"],["rakosi","Mátyás Rákosi"],["nagy","Imre Nagy"],["dubcek","Alexander Dubček"],["gierek","Edward Gierek"],["churchill","Winston Churchill"],["thatcher","Margaret Thatcher"],["mitterrand","François Mitterrand"],["kohl","Helmut Kohl"],["de_gasperi","Alcide De Gasperi"],["mossadegh","Muhammed Musaddık"],["pahlavi","Muhammed Rıza Pehlevi"],["sadat","Enver Sedat"],["assad","Hafız Esad"],["kim_il_sung","Kim İl-sung"],["park_chung_hee","Park Chung-hee"],["ngo_dinh_diem","Ngô Đình Diệm"],["sukarno","Sukarno"],["shastri","Lal Bahadur Shastri"],["batista","Fulgencio Batista"],["che_guevara","Che Guevara"],["allende","Salvador Allende"],["pinochet","Augusto Pinochet"],["peron","Juan Perón"],["lumumba","Patrice Lumumba"],["nkrumah","Kwame Nkrumah"],["nyerere","Julius Nyerere"],["selassie","Haile Selassie"],["mandela","Nelson Mandela"],["arafat","Yaser Arafat"],["ben_bella","Ahmed Ben Bella"],["gaddafi","Muammer Kaddafi"],["suharto","Suharto"],["bush_jr","George W. Bush"],["macarthur","Douglas MacArthur"]];
  var norm = function (x) { return String(x || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(sah|kral|maresal|general|baskan|devlet baskani) /, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var BYNAME = {}; NAMES.forEach(function (n) { BYNAME[norm(n[1])] = n[0]; });
  P.has = function (id) { return !!id && P.asset(id, 1, 1) !== ''; };
  P.idByName = function (name) { var id = BYNAME[norm(name)]; return id && P.has(id) ? id : null; };
  P.nameOf = function (id) { for (var i = 0; i < NAMES.length; i++) if (NAMES[i][0] === id) return NAMES[i][1]; return null; };
  // Dondurulmuş kurgusal havuzlar (V2). DEĞİŞTİRMEYİN: değişirse kayıtlardaki kurgusal karakterlerin portresi değişir.
  P.FICT_POOL_V2 = {
    mil: ['military_01', 'military_02', 'military_03', 'military_04', 'military_05'], sec: ['security_01', 'security_02'],
    techno: ['techno_01', 'economy_01', 'science_01', 'economy_02', 'science_02'], nat: ['republic_01'],
    appar: ['party_01', 'party_02', 'party_03', 'party_04', 'party_05'], hard: ['party_01', 'party_02', 'party_03', 'party_04', 'party_05'],
    reform: ['diplomat_01', 'press_01', 'diplomat_02'], female: ['female_01', 'female_02', 'female_03'], _: ['party_01', 'party_02', 'party_03', 'party_04', 'party_05']
  };
  P.US_POOL_V2 = { male: ['techno_01', 'economy_01', 'diplomat_01', 'economy_02'], female: ['female_03'] };
  var FEMALE_FIRST = /^(margaret|mary|jane|elizabeth|anna|nina|yekaterina|valentina|galina|olga|svetlana|indira)\b/i;
  var pickPool = function (pool, key) { return pool[CW.hashStr(String(key)) % pool.length]; };
  // Bir karakterin portre kimliği (yoksa null → SVG)
  P.charId = function (c) {
    if (!c) return null;
    if (P.has(c.id)) return c.id;
    if (!c.fict) return null; // tarihsel ama portresi olmayan: özgün SVG korunur
    var pool = c.female ? P.FICT_POOL_V2.female : (P.FICT_POOL_V2[c.faction] || P.FICT_POOL_V2._);
    return pickPool(pool, c.id);
  };
  P.usId = function (s, presId, presName) {
    var id = presId !== undefined ? presId : s && s.us && s.us.pres; if (P.has(id)) return id;
    var nm = presName !== undefined ? presName : s && s.us && s.us.presName; var byN = P.idByName(String(nm || '').replace(/ \(kurgusal\)$/, '')); if (byN) return byN;
    if (!id && !nm) return null;
    return pickPool(FEMALE_FIRST.test(String(nm || '')) ? P.US_POOL_V2.female : P.US_POOL_V2.male, id || nm); // kurgusal başkan: kalıcı sivil portre
  };
  P.leaderId = function (s, cid) {
    var c = s && s.countries[cid]; if (!c) return null;
    if (cid === 'USA') return P.usId(s);
    return P.idByName(c.leader);
  };
  P.char = function (s, c, w, h) { var id = P.charId(c); return id ? P.asset(id, w, h) : svgChar(s, c, w, h); };
  P.leader = function (s, cid, w, h) { var id = P.leaderId(s, cid); return id ? P.asset(id, w, h) : svgLeader(s, cid, w, h); };
  P.us = function (s, w, h) { var id = P.usId(s); return id ? P.asset(id, w, h) : svgLeader(s, 'USA', w, h); };
  P.byId = function (id, w, h) { return P.has(id) ? P.asset(id, w, h) : ''; };
  // Tarihsel olaylar: yalnızca olay metninde adı geçen kişiler (sabit) ya da olayın ilgili olduğu ülkenin o anki lideri (dinamik)
  P.EVENT_FIGS = {
    gulag_amnesty: ['stalin'], mar53_secretariat: ['malenkov'], beria_question: ['beria'], beria_plot: ['malenkov', 'khrushchev'], destalin: ['stalin'],
    iran_coup: ['mossadegh'], cominform: ['tito'], cuba_revolution: ['batista'], cuba_unrest: ['batista'], gottwald_death: ['novotny'],
    us_china_opening: ['@USA', '@CHN'], china_nuke_request: ['@CHN'], china_normalization: ['@CHN'],
    hotline_offer: ['@USA'], crisis_turn: ['@USA'], rival_offer: ['@USA'], rival_dossier: ['@USA'], us_sdi: ['@USA']
  };
  P.eventFigs = function (s, d) {
    var L = P.EVENT_FIGS[d && d.ev] || [], out = [];
    L.forEach(function (x) {
      if (x[0] === '@') { var cid = x.slice(1), id = P.leaderId(s, cid), c = s.countries[cid]; if (id) out.push({ id: id, name: cid === 'USA' ? s.us.presName : c.leader }); }
      else if (P.has(x)) { var ch = s.chars[x]; out.push({ id: x, name: ch ? ch.name : P.nameOf(x) }); }
    });
    return out;
  };
})();
