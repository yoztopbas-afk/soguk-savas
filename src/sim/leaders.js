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
  // V0.8.8: Demokrasilerde tarihsel hükümet başkanları. [ad, göreve geliş yılı, kanat (L sol/merkez sol, R sağ/merkez sağ)].
  // Seçimi kazanan kanadın o yıla en yakın tarihsel lideri gelir (10 yıldan eskiyse 6 yıl içindeki ilk lider; o da yoksa genel hükümet adı). Seçimsiz el değiştirmeler
  // (istifa, parti içi değişim) aynı kanat iktidardaysa tarihindeki yıl içinde olur. Rastgelelik kullanılmaz.
  L.DEMHIST = {
    GBR: [['Clement Attlee', 1945, 'L'], ['Winston Churchill', 1951, 'R'], ['Anthony Eden', 1955, 'R'], ['Harold Macmillan', 1957, 'R'], ['Alec Douglas-Home', 1963, 'R'], ['Harold Wilson', 1964, 'L'], ['Edward Heath', 1970, 'R'], ['Harold Wilson', 1974, 'L'], ['James Callaghan', 1976, 'L'], ['Margaret Thatcher', 1979, 'R'], ['John Major', 1990, 'R'], ['Tony Blair', 1997, 'L'], ['Gordon Brown', 2007, 'L']],
    FRA: [['Charles de Gaulle', 1959, 'R'], ['Georges Pompidou', 1969, 'R'], ['Valéry Giscard d\'Estaing', 1974, 'R'], ['François Mitterrand', 1981, 'L'], ['Jacques Chirac', 1995, 'R'], ['Nicolas Sarkozy', 2007, 'R']],
    BRD: [['Konrad Adenauer', 1949, 'R'], ['Ludwig Erhard', 1963, 'R'], ['Kurt Georg Kiesinger', 1966, 'R'], ['Willy Brandt', 1969, 'L'], ['Helmut Schmidt', 1974, 'L'], ['Helmut Kohl', 1982, 'R'], ['Gerhard Schröder', 1998, 'L'], ['Angela Merkel', 2005, 'R']],
    ITA: [['Alcide De Gasperi', 1945, 'R'], ['Amintore Fanfani', 1958, 'R'], ['Aldo Moro', 1963, 'R'], ['Mariano Rumor', 1968, 'R'], ['Giulio Andreotti', 1972, 'R'], ['Aldo Moro', 1974, 'R'], ['Giulio Andreotti', 1976, 'R'], ['Bettino Craxi', 1983, 'L'], ['Giulio Andreotti', 1989, 'R'], ['Silvio Berlusconi', 1994, 'R'], ['Romano Prodi', 1996, 'L'], ['Silvio Berlusconi', 2001, 'R'], ['Romano Prodi', 2006, 'L']],
    JPN: [['Şigeru Yoşida', 1948, 'R'], ['İçiro Hatoyama', 1954, 'R'], ['Nobusuke Kişi', 1957, 'R'], ['Hayato İkeda', 1960, 'R'], ['Eisaku Sato', 1964, 'R'], ['Kakuei Tanaka', 1972, 'R'], ['Takeo Miki', 1974, 'R'], ['Takeo Fukuda', 1976, 'R'], ['Masayoşi Ohira', 1978, 'R'], ['Yasuhiro Nakasone', 1982, 'R'], ['Noboru Takeşita', 1987, 'R'], ['Morihiro Hosokawa', 1993, 'L'], ['Ryutaro Haşimoto', 1996, 'R'], ['Junişiro Koizumi', 2001, 'R'], ['Şinzo Abe', 2006, 'R']],
    CAN: [['Louis St. Laurent', 1948, 'L'], ['John Diefenbaker', 1957, 'R'], ['Lester Pearson', 1963, 'L'], ['Pierre Trudeau', 1968, 'L'], ['Joe Clark', 1979, 'R'], ['Pierre Trudeau', 1980, 'L'], ['Brian Mulroney', 1984, 'R'], ['Jean Chrétien', 1993, 'L'], ['Paul Martin', 2003, 'L'], ['Stephen Harper', 2006, 'R']],
    AUS: [['Robert Menzies', 1949, 'R'], ['Harold Holt', 1966, 'R'], ['John Gorton', 1968, 'R'], ['William McMahon', 1971, 'R'], ['Gough Whitlam', 1972, 'L'], ['Malcolm Fraser', 1975, 'R'], ['Bob Hawke', 1983, 'L'], ['Paul Keating', 1991, 'L'], ['John Howard', 1996, 'R']],
    TUR: [['Adnan Menderes', 1950, 'R'], ['İsmet İnönü', 1961, 'L'], ['Süleyman Demirel', 1965, 'R'], ['Bülent Ecevit', 1974, 'L'], ['Süleyman Demirel', 1975, 'R'], ['Bülent Ecevit', 1978, 'L'], ['Süleyman Demirel', 1979, 'R'], ['Turgut Özal', 1983, 'R'], ['Süleyman Demirel', 1991, 'R'], ['Tansu Çiller', 1993, 'R'], ['Necmettin Erbakan', 1996, 'R'], ['Bülent Ecevit', 1999, 'L'], ['Recep Tayyip Erdoğan', 2003, 'R']],
    IND: [['Jawaharlal Nehru', 1947, 'L'], ['Lal Bahadur Shastri', 1964, 'L'], ['Indira Gandhi', 1966, 'L'], ['Morarji Desai', 1977, 'R'], ['Indira Gandhi', 1980, 'L'], ['Rajiv Gandhi', 1984, 'L'], ['V. P. Singh', 1989, 'R'], ['P. V. Narasimha Rao', 1991, 'L'], ['Atal Bihari Vajpayee', 1998, 'R'], ['Manmohan Singh', 2004, 'L']],
    ISR: [['David Ben-Gurion', 1948, 'L'], ['Moşe Şaret', 1954, 'L'], ['David Ben-Gurion', 1955, 'L'], ['Levi Eşkol', 1963, 'L'], ['Golda Meir', 1969, 'L'], ['Yitzhak Rabin', 1974, 'L'], ['Menahem Begin', 1977, 'R'], ['Yitzhak Şamir', 1983, 'R'], ['Şimon Peres', 1984, 'L'], ['Yitzhak Şamir', 1986, 'R'], ['Yitzhak Rabin', 1992, 'L'], ['Benyamin Netanyahu', 1996, 'R'], ['Ehud Barak', 1999, 'L'], ['Ariel Şaron', 2001, 'R'], ['Ehud Olmert', 2006, 'R']],
    GRC: [['Aleksandros Papagos', 1952, 'R'], ['Konstantinos Karamanlis', 1955, 'R'], ['Yorgos Papandreu', 1964, 'L'], ['Konstantinos Karamanlis', 1974, 'R'], ['Andreas Papandreu', 1981, 'L'], ['Konstantinos Mitsotakis', 1990, 'R'], ['Andreas Papandreu', 1993, 'L'], ['Kostas Simitis', 1996, 'L'], ['Kostas Karamanlis', 2004, 'R']],
    SWE: [['Tage Erlander', 1946, 'L'], ['Olof Palme', 1969, 'L'], ['Thorbjörn Fälldin', 1976, 'R'], ['Olof Palme', 1982, 'L'], ['Ingvar Carlsson', 1986, 'L'], ['Carl Bildt', 1991, 'R'], ['Ingvar Carlsson', 1994, 'L'], ['Göran Persson', 1996, 'L'], ['Fredrik Reinfeldt', 2006, 'R']],
    AUT: [['Leopold Figl', 1945, 'R'], ['Julius Raab', 1953, 'R'], ['Alfons Gorbach', 1961, 'R'], ['Josef Klaus', 1964, 'R'], ['Bruno Kreisky', 1970, 'L'], ['Fred Sinowatz', 1983, 'L'], ['Franz Vranitzky', 1986, 'L'], ['Viktor Klima', 1997, 'L'], ['Wolfgang Schüssel', 2000, 'R']],
    CHL: [['Carlos Ibáñez del Campo', 1952, 'R'], ['Jorge Alessandri', 1958, 'R'], ['Eduardo Frei Montalva', 1964, 'L'], ['Salvador Allende', 1970, 'L'], ['Patricio Aylwin', 1990, 'L'], ['Eduardo Frei Ruiz-Tagle', 1994, 'L'], ['Ricardo Lagos', 2000, 'L'], ['Michelle Bachelet', 2006, 'L']]
  };
  // Seçimi kazanan kanadın o yıl için tarihsel lideri (yoksa null)
  L.demPick = function (c, yr, side) {
    var h = L.DEMHIST[c.id]; if (!h) return null;
    var best = null; h.forEach(function (x) { if (x[2] === side && x[1] <= yr + 1 && (!best || x[1] >= best[1])) best = x; });
    if (!best || yr - best[1] > 10) { var fut = h.filter(function (x) { return x[2] === side && x[1] > yr + 1 && x[1] - yr <= 6; })[0]; best = fut || null; }
    return best;
  };
  L.demSideOf = function (c) {
    var name = typeof c.leader === 'string' ? c.leader.replace(/ \(.*\)$/, '') : '', h = L.DEMHIST[c.id], x = h && h.filter(function (e) { return e[0] === name; })[0];
    if (x) return x[2];
    if (/Sol koalisyon|Sosyal demokrat|Halk cephesi/i.test(name)) return 'L';
    if (/Sağ koalisyon|Merkez sağ|Muhafazakâr/i.test(name)) return 'R';
    return c.demSide || null;
  };
  // Kanat, lider adı ve koalisyon aynı siyasi profilde güncellenir; seçim tarihi ayrı tutulur.
  L.demProfile = function (s, c, side, resetFront) {
    if (!c || !c.alive || c.gov !== 'democracy' || ['L', 'R'].indexOf(side) < 0) return CW.fail('Geçerli demokratik ülke ve hükümet kanadı gerekli');
    var hp = L.demPick(c, CW.year(s.t), side);
    c.demSide = side; c.leader = hp ? hp[0] : side === 'L' ? 'Sol koalisyon hükümeti' : 'Sağ koalisyon hükümeti';
    if (resetFront || side !== 'L') c.leftGov = false;
    if (CW.Polity) { if (!c.pol) CW.Polity.newPol(s, c); else CW.Polity.coalition(s, c); }
    return CW.ok('Hükümet profili güncellendi');
  };
  L.changeDemSide = function (s, c, side) {
    var r = L.demProfile(s, c, side, true); if (!r.ok) return r;
    c.govSince = s.t; CW.Memory.leaderChanged(s, c.id); return r;
  };
  // Seçimsiz el değiştirme: aynı kanat iktidardayken tarihteki yıl içinde (ülkeye göre sabit ay)
  L.demMonth = function (s) {
    var yr = CW.year(s.t);
    Object.keys(L.DEMHIST).forEach(function (id) {
      var c = s.countries[id]; if (!c || !c.alive || c.gov !== 'democracy' || c.leftGov || c.govSince !== s.t) return;
      if (CW.monthOf(s.t) !== CW.hashStr(id + yr) % 12) return;
      var side = c.demSide || L.demSideOf(c); if (!side) return;
      var x = L.DEMHIST[id].filter(function (e) { return e[1] === yr && e[2] === side; })[0];
      if (!x || x[0] === c.leader) return;
      var old = c.leader; c.leader = x[0]; c.demSide = side; CW.Memory.leaderChanged(s, c.id);
      CW.news(s, c.name + ': ' + old + ' görevi ' + CW.ek(x[0], 'e') + ' devretti', null, c.gdp > 100 ? 2 : 1, 'world');
      if (c.gdp > 150) CW.hist(s, CW.ek(c.name, 'de') + ' hükümet başkanı değişti: ' + x[0] + '.', 1, 'world');
    });
  };
  var GEN = { natleft: 'Milliyetçi-solcu hükümet', relnat: 'Dinî-milliyetçi hükümet', military: 'Askerî yönetim', authoritarian: 'Tek parti yönetimi', monarchy: 'Hanedan halefi', communist: 'Parti yönetimi', democracy: 'Seçilmiş hükümet' };
  var DEM_KEEP = ['democracy']; // demokrasilerde kişi yerine hükümet adı (seçimler belirler)

  L.init = function (s, c) {
    if (c.ldr) return c.ldr;
    var h = L.HIST[c.id], first = h && h[0];
    var born = first && (s.t < 2 || c.leader === first[0]) ? first[1] : CW.year(s.t) - 50 - (CW.hashStr(c.id) % 18);
    c.ldr = { born: born, since: (c.govSince || 0), idx: 0, gov0: c.gov };
    if (first && c.gov !== 'democracy' && (s.t < 2 || c.leader === first[0])) c.leader = first[0];
    return c.ldr;
  };
  // Başlangıç ve yeni devlet, ilk seçim/halefiyet çağrısından önce geçerli profil taşır.
  L.ensureProfile = function (s, c) {
    if (!c || !CW.Polity || !CW.Polity.real(c)) return false;
    var changed = false, fresh = !c.pol;
    if (!c.cp && CW.Influence) { CW.Influence.cp(s, c); changed = true; }
    if (fresh) { CW.Polity.newPol(s, c); changed = true; }
    if (c.gov === 'democracy' && ['L', 'R'].indexOf(c.demSide) < 0) { c.demSide = L.demSideOf(c) || (CW.Polity.vote(s, c) > 0.5 ? 'L' : 'R'); CW.Polity.coalition(s, c); changed = true; }
    if (typeof c.leader !== 'string' || !c.leader.trim()) { if (c.gov === 'democracy') L.demProfile(s, c, c.demSide); else c.leader = GEN[c.gov] || 'Yeni yönetim'; changed = true; }
    if (fresh) CW.Polity.resat(s, c);
    if (!c.ldr) { L.init(s, c); changed = true; }
    if (c.ldr.gov0 && c.gov !== c.ldr.gov0 && !c.ldr.diverged) { c.ldr.diverged = true; changed = true; }
    return changed;
  };
  // Tarihsel halef: listede sıradaki kişi ve yılı yaklaşık uyuyorsa (±4 yıl) ya da önceki öldüyse sıradaki
  L.next = function (s, c, how) {
    var h = L.HIST[c.id], yr = CW.year(s.t), d = c.ldr;
    var diverged = d.diverged || c.gov !== d.gov0 && (c.gov === 'communist' || d.gov0 === 'communist'); // tarih ayrıştı: devrim ya da rejim çöküşü
    if (h && !diverged && d.idx + 1 < h.length) {
      var n = h[d.idx + 1];
      if (!n[2] || Math.abs(yr - n[2]) <= 4 || how === 'death') { d.idx++; return { name: n[0], born: n[1], gov: n[3] || null }; }
    }
    return null;
  };
  L.replace = function (s, c, how) {
    var d = L.init(s, c), old = c.leader, n = L.next(s, c, how), yr = CW.year(s.t), changedGov = false;
    if (n) {
      if (n.gov && n.gov !== c.gov) {
        CW.Regime.change(s, c, {gov: n.gov, lead: ({democracy: 'reform', military: 'army', communist: 'left', natleft: 'nat', relnat: 'rel', monarchy: 'mon', authoritarian: 'sec'})[n.gov] || 'mid', path: how === 'coup' ? 'coup' : 'succession'}); changedGov = true;
        var side = L.demSideOf({id: c.id, leader: n.name, demSide: null});
        if (c.gov !== 'democracy' || side === c.demSide) { c.leader = n.name; d.born = n.born; d.diverged = c.gov !== n.gov; }
        else d.born = yr - 50 - (CW.hashStr(c.id + s.t) % 15);
        d.gov0 = c.gov;
      } else { c.leader = n.name; d.born = n.born; }
    } else {
      if (how === 'coup' && c.gov !== 'military' && c.gov !== 'communist') { CW.Regime.change(s, c, {gov: 'military', lead: 'army', path: 'coup'}); changedGov = true; d.gov0 = c.gov; }
      c.leader = GEN[c.gov] || 'Yeni yönetim'; d.born = yr - 48 - (CW.hashStr(c.id + s.t) % 15);
    }
    if (c.id === 'CHN' && old === 'Mao Zedong') { s.flags.maoDead = s.t; CW.hist(s, 'Mao Zedong öldü.', 3, 'world'); }
    d.since = s.t; if (!changedGov) CW.Memory.leaderChanged(s, c.id);
    var txt = how === 'death' ? (old + ' öldü; yerine ' + c.leader + ' geçti.') : how === 'coup' ? (CW.ek(c.name, 'de') + ' darbe: ' + (old === c.leader ? 'yönetim el değiştirdi.' : old + ' devrildi, iktidarda ' + c.leader + '.')) : (CW.ek(c.name, 'de') + ' iktidar değişti: ' + c.leader + '.');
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
      var T = CW.TUNE.leaders, pDeath = T.death0 * Math.exp((age - 60) / T.deathK);
      var pCoup = c.gov === 'monarchy' ? T.coupMonarchy : (c.gov === 'military' || c.gov === 'authoritarian') ? T.coupAuth + Math.max(0, 0.5 - c.stab) * T.coupAuthStab + (ten > 15 ? T.coupAuthOld : 0) : c.gov === 'communist' ? T.coupComm + (ten > 20 ? T.coupCommOld : 0) : T.coupOther;
      // Tarihsel geçişin yılı geldiyse (yaklaşık) olasılık artar: tarih büyük ölçüde ayrışmadıysa gerçek halef gelir
      var h = L.HIST[c.id]; if (h && d.idx + 1 < h.length && h[d.idx + 1][2] && yr >= h[d.idx + 1][2]) pCoup += T.histPush;
      if (CW.rng(s) < pDeath) L.replace(s, c, 'death');
      else if (CW.rng(s) < pCoup) L.replace(s, c, h && d.idx + 1 < h.length && h[d.idx + 1][2] && yr >= h[d.idx + 1][2] - 1 ? 'transition' : 'coup');
    });
    L.demMonth(s); // V0.8.8
    // ABD'nin ülke kaydı ABD modeliyle eşitlenir
    var U = s.countries.USA; if (U && s.us) { U.gdp = s.us.gdp; U.mil = s.us.mil; U.leader = s.us.presName || U.leader; }
  };
})();
