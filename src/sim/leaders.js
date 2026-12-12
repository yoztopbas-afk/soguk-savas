// V0.4: Yabancı liderler yaşlanır, ölür, darbeyle düşer. Tarihteki halefler (≈1991'e kadar) koşullar uygunsa gelir;
// tarih ayrıştıysa ya da liste bittiyse yönetim türüne uygun (kurgusal) bir halef gelir. Demokrasilerdeki hükümetler
// seçimlerle değişmeye devam eder (actors.js). ABD'nin ülke kaydı ABD modeliyle eşitlenir.
(function () {
  'use strict';
  var L = CW.Leaders = {};
  // id: [[ad, doğum yılı, (iktidara geliş yılı), (yönetim türü)], ...] — ilk eleman 1953'teki lider
  L.HIST = {
    ESP: [['Francisco Franco', 1892], ['Juan Carlos I ve Adolfo Suárez', 1938, 1975, 'democracy']],
    PRT: [['António Salazar', 1889], ['Marcelo Caetano', 1906, 1968], ['Devrim sonrası hükümet', 1930, 1974, 'democracy']],
    YUG: [['Josip Broz Tito', 1892], ['Kolektif başkanlık', 1930, 1980]],
    EGY: [['Muhammed Necib', 1901], ['Cemal Abdünnasır', 1918, 1954], ['Enver Sedat', 1918, 1970], ['Hüsnü Mübarek', 1928, 1981]],
    ETH: [['Haile Selassie', 1892], ['Mengistu Haile Mariam', 1937, 1974, 'military']],
    KOR: [['Syngman Rhee', 1875], ['Park Chung-hee', 1917, 1961, 'military'], ['Chun Doo-hwan', 1931, 1979, 'military'], ['Roh Tae-woo', 1932, 1988, 'democracy']],
    CUB: [['Fulgencio Batista', 1901]],
    TWN: [['Çan Kay-şek', 1887], ['Çan Çing-kuo', 1910, 1975], ['Lee Teng-hui', 1923, 1988]],
    SAU: [['Kral Abdülaziz', 1875], ['Kral Suud', 1902, 1953], ['Kral Faysal', 1906, 1964], ['Kral Halid', 1913, 1975], ['Kral Fahd', 1921, 1982]],
    IRN: [['Muhammed Musaddık', 1882], ['Şah Muhammed Rıza Pehlevi', 1919, 1953]],
    AFG: [['Kral Zahir Şah', 1914], ['Muhammed Davud Han', 1909, 1973, 'authoritarian']],
    IRQ: [['Kral II. Faysal', 1935], ['Abdülkerim Kasım', 1914, 1958, 'military']],
    LBY: [['Kral İdris', 1889], ['Muammer Kaddafi', 1942, 1969, 'military']],
    JOR: [['Kral Hüseyin', 1935]],
    PRK: [['Kim İl-sung', 1912], ['Kim Jong-il', 1941, 1994]],
    MNG: [['Yumjaagiin Tsedenbal', 1916], ['Jambyn Batmönkh', 1929, 1984]],
    POL: [['Bolesław Bierut', 1892], ['Władysław Gomułka', 1905, 1956], ['Edward Gierek', 1913, 1970], ['Wojciech Jaruzelski', 1923, 1981]],
    HUN: [['Mátyás Rákosi', 1892], ['János Kádár', 1912, 1956], ['Károly Grósz', 1930, 1988]],
    CSK: [['Antonín Zápotocký', 1884], ['Antonín Novotný', 1904, 1957], ['Gustáv Husák', 1913, 1969]],
    ROU: [['Gheorghe Gheorghiu-Dej', 1901], ['Nicolae Ceaușescu', 1918, 1965]],
    BGR: [['Valko Çervenkov', 1900], ['Todor Jivkov', 1911, 1954]],
    ALB: [['Enver Hoca', 1908], ['Ramiz Alia', 1925, 1985]],
    DDR: [['Walter Ulbricht', 1893], ['Erich Honecker', 1912, 1971]],
    DRV: [['Ho Şi Minh', 1890], ['Le Duan', 1907, 1969]],
    IDN: [['Sukarno', 1901], ['Suharto', 1921, 1967, 'military']],
    SYR: [['Edib Şişakli', 1909]],
    ARG: [['Juan Perón', 1895], ['Askerî cunta', 1920, 1955, 'military']],
    PAK: [['Muhammed Ali Bogra', 1909], ['Eyüp Han', 1907, 1958, 'military'], ['Ziya-ül Hak', 1924, 1977, 'military']],
    THA: [['Plaek Phibunsongkhram', 1897], ['Sarit Thanarat', 1908, 1957, 'military']],
    PRY: [['Federico Chávez', 1882], ['Alfredo Stroessner', 1912, 1954, 'military']],
    NIC: [['Anastasio Somoza García', 1896], ['Luis Somoza Debayle', 1922, 1956]],
    DOM: [['Rafael Trujillo', 1891]],
    HTI: [['Paul Magloire', 1907], ['François Duvalier', 1907, 1957, 'authoritarian'], ['Jean-Claude Duvalier', 1951, 1971]],
    VEN: [['Marcos Pérez Jiménez', 1914], ['Seçilmiş hükümet', 1910, 1958, 'democracy']],
    CHN: [['Mao Zedong', 1893], ['Hua Guofeng', 1921, 1976], ['Deng Xiaoping', 1904, 1978], ['Jiang Zemin', 1926, 1989]],
    YEM: [['İmam Ahmed', 1891]],
    NPL: [['Kral Tribhuvan', 1906], ['Kral Mahendra', 1920, 1955], ['Kral Birendra', 1945, 1972]],
    ZAF: [['Daniel Malan', 1874], ['Hendrik Verwoerd', 1901, 1958], ['P. W. Botha', 1916, 1978]],
    MMR: [['U Nu', 1907], ['Ne Win', 1910, 1962, 'military']],
    GRC: [['Aleksandros Papagos', 1883]],
    TUR: [['Adnan Menderes', 1899]]
  };
  var GEN = { military: 'Askerî yönetim', authoritarian: 'Tek parti yönetimi', monarchy: 'Hanedan halefi', communist: 'Parti yönetimi', democracy: 'Seçilmiş hükümet' };
  var DEM_KEEP = ['democracy']; // demokrasilerde kişi yerine hükümet adı (seçimler belirler)

  L.init = function (s, c) {
    if (c.ldr) return c.ldr;
    var h = L.HIST[c.id], first = h && h[0];
    var born = first ? first[1] : 1953 - 50 - (CW.hashStr(c.id) % 18);
    c.ldr = { born: born, since: (c.govSince || 0), idx: 0, gov0: c.gov };
    if (first && c.gov !== 'democracy' && (s.t < 2 || c.leader === first[0])) c.leader = first[0];
    return c.ldr;
  };
  // Tarihsel halef: listede sıradaki kişi ve yılı yaklaşık uyuyorsa (±4 yıl) ya da önceki öldüyse sıradaki
  L.next = function (s, c, how) {
    var h = L.HIST[c.id], yr = CW.year(s.t), d = c.ldr;
    var diverged = c.gov !== d.gov0 && (c.gov === 'communist' || d.gov0 === 'communist'); // tarih ayrıştı: devrim ya da rejim çöküşü
    if (h && !diverged && d.idx + 1 < h.length) {
      var n = h[d.idx + 1];
      if (!n[2] || Math.abs(yr - n[2]) <= 4 || how === 'death') { d.idx++; return { name: n[0], born: n[1], gov: n[3] || null }; }
    }
    return null;
  };
  L.replace = function (s, c, how) {
    var d = L.init(s, c), old = c.leader, n = L.next(s, c, how), yr = CW.year(s.t);
    if (n) { c.leader = n.name; d.born = n.born; if (n.gov && n.gov !== c.gov) { c.gov = n.gov; c.govSince = s.t; d.gov0 = n.gov; c.ideo = CW.clamp(c.ideo + (n.gov === 'democracy' ? 0.1 : -0.1), -1, 1); } }
    else { if (how === 'coup' && c.gov !== 'military' && c.gov !== 'communist') { c.gov = 'military'; c.govSince = s.t; d.gov0 = 'military'; c.ideo = CW.clamp(c.ideo - 0.2, -1, 1); } c.leader = GEN[c.gov] || 'Yeni yönetim'; d.born = yr - 48 - (CW.hashStr(c.id + s.t) % 15); }
    if (c.id === 'CHN' && old === 'Mao Zedong') { s.flags.maoDead = s.t; CW.hist(s, 'Mao Zedong öldü.', 3, 'world'); }
    d.since = s.t; CW.Memory.leaderChanged(s, c.id);
    var txt = how === 'death' ? (old + ' öldü; yerine ' + c.leader + ' geçti.') : how === 'coup' ? (c.name + '\'da darbe: ' + old + ' devrildi, iktidarda ' + c.leader + '.') : (c.name + '\'da iktidar değişti: ' + c.leader + '.');
    CW.news(s, txt, null, c.gdp > 40 ? 2 : 1, 'world');
    if (c.gdp > 25 || L.HIST[c.id]) CW.hist(s, c.name + ': ' + txt, how === 'coup' ? 2 : 1, 'world');
  };
  L.month = function (s) {
    var yr = CW.year(s.t);
    Object.values(s.countries).forEach(function (c) {
      if (!c.alive || c.id === 'SU' || c.id === 'USA' || /^INS_|^REB_/.test(c.id)) return;
      var d = L.init(s, c);
      if (c.gov === 'democracy') return; // seçimler actors.js'de
      var age = yr - d.born, ten = (s.t - d.since) / 12;
      var pDeath = 0.00045 * Math.exp((age - 60) / 8.5);
      var pCoup = c.gov === 'monarchy' ? 0.0006 : (c.gov === 'military' || c.gov === 'authoritarian') ? 0.0012 + Math.max(0, 0.5 - c.stab) * 0.01 + (ten > 15 ? 0.0008 : 0) : c.gov === 'communist' ? 0.0004 + (ten > 20 ? 0.0006 : 0) : 0.0008;
      // Tarihsel geçişin yılı geldiyse (yaklaşık) olasılık artar: tarih büyük ölçüde ayrışmadıysa gerçek halef gelir
      var h = L.HIST[c.id]; if (h && d.idx + 1 < h.length && h[d.idx + 1][2] && yr >= h[d.idx + 1][2]) pCoup += 0.04;
      if (CW.rng(s) < pDeath) L.replace(s, c, 'death');
      else if (CW.rng(s) < pCoup) L.replace(s, c, h && d.idx + 1 < h.length && h[d.idx + 1][2] && yr >= h[d.idx + 1][2] - 1 ? 'transition' : 'coup');
    });
    // ABD'nin ülke kaydı ABD modeliyle eşitlenir
    var U = s.countries.USA; if (U && s.us) { U.gdp = s.us.gdp; U.leader = s.us.presName || U.leader; }
  };
})();
