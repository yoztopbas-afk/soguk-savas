// V0.10.4 büyük anlar: az sayıda büyük başarının sahnesi, küçük ve kalıcı katkısı, "yaklaşanlar" listesi.
// Kurallar: her an bir kez; uzayda yalnız dünyada ilk olunca; yılda en çok bir sahne, öteki sıradan düşmez.
// Hedef, ceza ya da karar üretmez. Rastgelelik kullanmaz. Katkı başarı ayında verilir; sahnenin gecikmesi ya da kapalı olması katkıyı etkilemez.
// Durum: s.mom = { d: {id: {t, v}}, q: [{id, t, v, ten, cool, low}], y: son sahnenin yılı }. d[id].t === -1: kayıttan önceki başarı (sahne ve katkı yok).
(function () {
  'use strict';
  var M = CW.Moments = {}, T = function () { return CW.TUNE.mom; };
  var WEST = ['GBR', 'FRA', 'ITA', 'BRD', 'JPN'], CITY = { GBR: 'Londra', FRA: 'Paris', ITA: 'Roma', BRD: 'Bonn', JPN: 'Tokyo' };
  var AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var westAlly = function (s) { return WEST.filter(function (k) { var c = s.countries[k]; return c && c.alive && c.suStatus === 'ally'; })[0] || null; };

  // Gerçek tarihler kaynaktan doğrulandı (docs/V0.10.4_CHANGELOG.md, "Kaynaklar").
  // img: src/img/<ad>.webp · race: uzay yarışı kalemi · ms: Victory.MS kimlikleri · real: [ülke, yıl, ay] · fact: karşılaştırılacak tek bir tarih yoksa yazılan cümle
  // people: halkın tepkisi, low: raflar boş ya da halk hoşnutsuzken · cold / cool: Washington, gerginlikte / yumuşamada · had: bu başarının oyunda zaten verdiği ödül
  M.LIST = [
    { id: 'uydu', img: 'uydu', race: 'satellite', name: 'İlk uydu', head: 'GÖKYÜZÜNDE SOVYET UYDUSU', real: ['SSCB', 1957, 10],
      people: 'İnsanlar geceleri avlulara çıkıp gökyüzünde küçük bir ışık arıyor. Radyolar uydunun sinyalini yayımlıyor.',
      low: 'Sinyal her evde dinleniyor. Kuyrukta bekleyenler "roket yapan ülke ekmeği de yetiştirir" diyor.',
      cold: 'Kongre acil oturum istiyor. "Uyduyu taşıyan roket bomba da taşır" sözü manşetlerde.',
      cool: 'Beyaz Saray bilim insanlarını kutladı, ardından okullara ve araştırmaya ek para istedi.',
      had: 'itibar +10, kısa süreli coşku' },
    { id: 'insanli', img: 'insanli_ucus', race: 'manned', name: 'İlk insanlı uçuş', head: 'UZAYDA İLK İNSAN', real: ['SSCB', 1961, 4],
      people: 'Okullar tatil edildi, yabancılar sokakta birbirine sarılıyor. Çocukların hepsi kozmonot olmak istiyor.',
      low: 'Meydanlar doldu. Sevinç gerçek; dağılırken konuşulan ise yine boş raflar.',
      cold: 'Amerikan basını soruyor: "Neden hep ikinciyiz?" Yönetim uzay bütçesini artırmaya hazırlanıyor.',
      cool: 'Başkan kutlama telgrafı gönderdi ve uzayda iş birliğinden söz etti.',
      had: 'itibar +10, kısa süreli coşku' },
    { id: 'ay', img: 'ay', race: 'moon', name: 'Ay\'a ilk iniş', head: 'AY\'A İLK İNSAN', real: ['ABD', 1969, 7],
      people: 'Milyonlar sabaha kadar uyumadı. Kızıl bayrağın Ay\'daki fotoğrafı işyerlerinin duvarına asılıyor.',
      low: 'Ülke bir gece boyunca dertlerini unuttu. Sabah kuyruklar yine kuruldu, ama bugün herkes Ay\'ı konuşuyor.',
      cold: 'Washington sessiz. Kongre üyeleri uzay programının neden geç kaldığını soruyor.',
      cool: 'Beyaz Saray "bütün insanlığın başarısı" dedi. Amerikalı astronotlar Moskova\'ya mesaj gönderdi.',
      had: 'itibar +10, sanayi ve bilişimde +0,1 bilim seviyesi' },
    { id: 'istasyon', img: 'istasyon', race: 'station', name: 'İlk uzay istasyonu', head: 'UZAYDA İLK EV', real: ['SSCB', 1971, 4],
      people: 'Gazeteler istasyonun geçiş saatlerini basıyor; aileler akşamları balkona çıkıyor.',
      low: 'İstasyon övülüyor. Mizah dergisi soruyor: "Orada raflar dolu mu?"',
      cold: 'Pentagon istasyonun askerî amaçla kullanılmasından korktuğunu açıkladı.',
      cool: 'Amerikan uzay uzmanları, iki ülkenin araçlarının bir gün yörüngede buluşmasını konuşuyor.',
      had: 'itibar +15, kısa süreli coşku' },
    { id: 'kuyruk', img: 'kuyruklar', ms: ['ms_noshort'], name: 'Kuyrukların bitmesi', head: 'KUYRUKLAR BİTTİ', fact: 'Hiç olmadı. Kuyruklar Birliğin son yılına kadar sürdü.',
      people: 'File çantalar dolu dönüyor. Yaşlılar, işten sonra kuyruğa girmeden eve gitmeye alışamadıklarını söylüyor.',
      cold: 'Amerikan basını önce inanmadı; muhabirler Moskova\'da dükkân dükkân dolaşıp raf fotoğrafı çekiyor.',
      cool: 'Amerikalı iş adamları vitrinleri geziyor ve "bu pazara mal satabiliriz" diyor.' },
    { id: 'pc50', img: 'gelir_yari', ms: ['ms_pc50'], name: 'Gelir ABD\'nin yarısı', head: 'HER EVE YENİ BİR HAYAT', fact: 'Maddison verisine göre hiç ulaşılmadı; en yüksek düzey 1970\'lerde %36 dolayındaydı. CIA o yıllarda %52 tahmin ediyordu.',
      people: 'Yeni dairesine taşınan aileler artık araba sırasını konuşuyor. Kişi başı gelir ABD\'nin yarısına ulaştı.',
      low: 'Gelir arttı, ama halk soruyor: "Para var, alacak mal nerede?"',
      cold: 'Washington rakamların abartıldığını söylüyor; kendi uzmanları ise hesabı doğruluyor.',
      cool: 'Amerikalı iktisatçılar iki ekonomi arasındaki farkın kapandığını yazıyor.' },
    { id: 'pc75', img: 'gelir_tam', ms: ['ms_pc75'], name: 'Gelir ABD\'nin dörtte üçü', head: 'MOSKOVA VİTRİNLERİ PARİS\'LE YARIŞIYOR', fact: 'Hiç olmadı. Maddison verisinde en yüksek düzey %36 dolayındaydı.',
      people: 'Akşamları caddeler ışıl ışıl. Anne babalar çocuklarına kuyruğun ne olduğunu anlatmaya çalışıyor.',
      low: 'Vitrinler ışıl ışıl, ama herkes istediğini bulamıyor. Beklenti gelirden hızlı büyüyor.',
      cold: 'Kongre\'de yeni soru: "Onları yoksullukla suçlayamıyorsak ne diyeceğiz?"',
      cool: 'Amerikan şirketleri Moskova\'da büro açmanın yollarını arıyor.' },
    { id: 'pc100', img: 'gelir_tam', ms: ['ms_pc100'], name: 'Gelirde ABD\'nin geçilmesi', head: 'AMERİKA GEÇİLDİ', fact: 'Hiç olmadı. Maddison verisinde en yüksek düzey %36 dolayındaydı.',
      people: 'Haber okunurken dükkânlarda alkış koptu. Kişi başı gelirde artık ABD\'nin önündeyiz.',
      low: 'Rakam tarihî. Halk ise bunu maaş zarfından önce rafta görmek istiyor.',
      cold: 'Gazeteler "Nerede hata yaptık?" diye soruyor. Muhalefet yönetimi yarışı kaybetmekle suçluyor.',
      cool: 'Başkan "bizi de daha iyi olmaya zorlayacak" dedi; iş dünyası Moskova ile ortaklığı konuşuyor.' },
    { id: 'bati', img: 'batili_muttefik', west: 1, name: 'İlk Batılı müttefik', head: 'BATI\'DAN İLK MÜTTEFİK', fact: 'Soğuk Savaş boyunca hiç olmadı. İngiltere, Fransa, İtalya, Batı Almanya ve Japonya ABD\'nin müttefiki kaldı.',
      people: function (v) { return CITY[v] + ' ile imzalanan ittifak meydanlarda okundu. İnsanlar "demek savaş çıkmayacak" diyor.'; },
      cold: function (v) { return 'Dışişleri Bakanlığı ' + CW.ek(CITY[v], 'deki') + ' büyükelçisinden açıklama istedi. Müttefik başkentlerde telefonlar susmuyor.'; },
      cool: function (v) { return 'Beyaz Saray üzüntüsünü gizlemedi, ama ' + CITY[v] + ' ile kapıyı kapatmayacağını söyledi.'; },
      where: function (v) { return CITY[v]; } },
    { id: 'cin', img: 'cin', ms: ['ms_china', 'ms_chinaback'], name: 'Çin ile birlik', head: 'MOSKOVA VE PEKİN YAN YANA',
      headBy: { ms_chinaback: 'MOSKOVA VE PEKİN BARIŞTI' }, where: function () { return 'Pekin'; },
      factYBy: { ms_chinaback: 1989 }, factBy: { ms_china: 'İki ülke 1960\'larda koptu, 1969\'da sınırda çatıştı. İlişkiler ancak Mayıs 1989\'da normalleşti.', ms_chinaback: 'İlişkiler Mayıs 1989\'da normalleşti, ama ittifak bir daha kurulmadı.' },
      people: function (v) { return v === 'ms_chinaback' ? 'Uzak Doğu\'daki asker aileleri rahat bir nefes aldı. Pekin treni yeniden kalkıyor.' : 'Pekin\'den gelen öğrenciler ve mühendisler fabrikalarda alkışlanıyor. Doğu sınırı sakin.'; },
      cold: 'Washington iki cepheli bir rakiple karşı karşıya. Pasifik\'teki birlikler için ek para isteniyor.',
      cool: 'Dışişleri Bakanlığı "Pekin ile ayrı bir kapı açma" planını rafa kaldırdı.' },
    { id: 'nuke', img: 'nukleer_denge', ms: ['ms_nukepar'], name: 'Nükleer denge', head: 'ARTIK KİMSE TEHDİT EDEMEZ', fact: 'SSCB, toplam nükleer başlık sayısında ABD\'yi 1978\'de geçti.', factY: 1978,
      people: 'Geçit törenini izleyenler gururlu, ama sessiz: savaşı görmüş olanlar bu silahların hiç kullanılmamasını diliyor.',
      cold: 'Pentagon "füze açığı" uyarısı yaptı. Generaller yeni silahlar için para istiyor.',
      cool: 'Washington\'da ortak görüş: iki taraf da kazanamaz, öyleyse sayıları birlikte sınırlamalı.',
      had: 'güç ABD\'nin %65\'ine ulaştığında itibar +2 verilmişti' },
    { id: 'arms', img: 'silah_antlasmasi', ms: ['ms_arms3'], name: 'Silahlanma yarışının sonu', head: 'SİLAHLANMA YARIŞI BİTTİ', real: ['START I antlaşması', 1991, 7],
      people: 'Fabrikalarda "tanktan traktöre" sözü dolaşıyor. Askerlik çağında oğlu olan anneler imzayı televizyonda ağlayarak izledi.',
      cold: 'Senato\'daki sertlik yanlıları memnun değil: "Moskova\'ya güvenilmez" diyorlar.',
      cool: 'Başkan "çocuklarımız daha az korkacak" dedi. İki başkentte de imza kutlanıyor.',
      had: 'her aşamada gerilim −10' },
    { id: 'birlik', img: 'birlik_ayakta', ms: ['ms_1991'], name: 'Birliğin 1991\'i aşması', head: 'BİRLİK AYAKTA', fact: 'Sovyetler Birliği Aralık 1991\'de dağıldı.', mine: 'Birlik Ocak 1992\'ye ayakta girdi.',
      people: 'Kızıl Meydan\'da yeni yıl kalabalığı saatlerce dağılmadı. Kremlin\'de bayrak yerinde.',
      low: 'Yeni yıl sakin geçti. İnsanlar bayraktan çok fiyatları konuşuyor, ama kimse ülkesiz kalmak istemiyor.',
      cold: 'Amerikalı uzmanlar "çöküş" tahminlerini sessizce geri çekiyor.',
      cool: 'Beyaz Saray yeni yıl mesajında Moskova\'ya "uzun yıllar komşu kalacağız" dedi.' }
  ];
  M.def = function (id) { return M.LIST.filter(function (m) { return m.id === id; })[0] || null; };
  M.byMs = function (ms) { return M.LIST.filter(function (m) { return m.ms && m.ms.indexOf(ms) >= 0; })[0] || null; };

  // ---------- Kalıcı katkı ----------
  M.KEYS = { sci: 'bilim hızı', soft: 'çekicilik', pres: 'itibar', sat: 'memnuniyet', party: 'parti desteği', power: 'liderlik gücü' };
  var giftTxt = function (g) { return Object.keys(g).map(function (k) { return M.KEYS[k] + ' ' + (k === 'sci' ? '+%' + CW.fmt(g[k] * 100, g[k] * 100 % 1 ? 1 : 0) : '+' + CW.fmt(g[k], g[k] % 1 ? 1 : 0)); }).join(', '); };
  M.gift = function (id) { return giftTxt(T().gift[id] || {}); };
  // Kazanılmış katkıların toplamı (yalnız okur; alan yoksa 0)
  M.eff = function (s, k) { var d = s.mom && s.mom.d, G = T().gift, v = 0; if (!d) return 0; for (var id in d) if (d[id].t >= 0 && G[id] && G[id][k]) v += G[id][k]; return v; };
  M.total = function (s) { var o = {}; Object.keys(M.KEYS).forEach(function (k) { var v = M.eff(s, k); if (v) o[k] = v; }); return giftTxt(o); };
  M.got = function (s) { var d = (s.mom && s.mom.d) || {}; return M.LIST.filter(function (m) { return d[m.id] && d[m.id].t >= 0; }).map(function (m) { return { id: m.id, name: m.name, t: d[m.id].t, gift: M.gift(m.id) }; }).sort(function (a, b) { return a.t - b.t; }); };

  // ---------- Kayıt ----------
  // Eski kayıtta (alan yokken yüklenen) geçmiş başarılar sessizce işaretlenir: sahne açılmaz, katkı toplu verilmez.
  M.init = function (s) {
    if (s.mom && s.mom.d) return s.mom;
    var G = s.mom = { d: {}, q: [], y: 0 }; if (s.t <= 1) return G;
    var ms = (s.vic && s.vic.ms) || {}, west = westAlly(s);
    M.LIST.forEach(function (m) {
      var R = m.race && s.sci.race[m.race];
      if (R && R.su !== null && R.su < s.t || m.west && west || m.ms && m.ms.some(function (k) { return ms[k] !== undefined; })) G.d[m.id] = { t: -1 };
    });
    return G;
  };
  var mark = function (s, m, v) {
    var G = s.mom, e = s.econ, g = T().gift[m.id] || {};
    G.d[m.id] = { t: s.t }; if (v) G.d[m.id].v = v;
    G.q.push({ id: m.id, t: s.t, v: v || '', ten: Math.round(s.tension), cool: M.isCool(s) ? 1 : 0, low: e.shortage > T().lowShort || s.satisfaction < T().lowSat ? 1 : 0 });
    if (g.pres) s.culture.prestige += g.pres; // erimeyen taban: Culture.month itibarı M.eff(s,'pres') altına indirmez
    if (m.west) CW.hist(s, 'Dönüm noktası: ' + CW.cname(s, v) + ' Moskova\'nın askerî müttefiki oldu — Batı\'dan ilk.', 4, 'diplomacy');
    CW.note(s, m.race ? 'science' : m.west || m.id === 'cin' ? 'diplomacy' : 'politics', 'Büyük an: ' + m.name, 'Kalıcı katkı: ' + M.gift(m.id) + '.', 'overview');
  };
  M.isCool = function (s) { return s.tension < T().cool || s.us.posture === 'detente' && s.tension < T().coolMax; };
  // Aylık denetim: Victory.month'tan hemen sonra çalışır (dönüm noktaları o ay işaretlenmiş olur)
  M.month = function (s) {
    var G = M.init(s), ms = (s.vic && s.vic.ms) || {};
    M.LIST.forEach(function (m) {
      if (G.d[m.id]) return;
      if (m.race) { var R = s.sci.race[m.race]; if (R && R.first) mark(s, m); }
      else if (m.west) { var w = westAlly(s); if (w) mark(s, m, w); }
      else { var k = m.ms.filter(function (x) { return ms[x] !== undefined; })[0]; if (k) { if (ms[k] > 0) mark(s, m, k); else G.d[m.id] = { t: -1 }; } }
    });
  };
  // Sıradaki sahne: yılda en çok bir tane. Yalnız okur; gösterilince M.seen çağrılır.
  M.due = function (s) { var G = s.mom; return G && G.q && G.q.length && CW.year(s.t) > (G.y || 0) ? G.q[0] : null; };
  M.seen = function (s, id) { var G = s.mom; if (!G) return; G.q = G.q.filter(function (x) { return x.id !== id; }); G.y = CW.year(s.t); };
  M.dropAll = function (s) { if (s.mom && s.mom.q && s.mom.q.length) s.mom.q = []; }; // sahneler ayarlardan kapalı: haber ve katkı zaten verildi

  // Sahnenin metinleri. Yalnız okur.
  M.scene = function (s, x) {
    var m = M.def(x.id); if (!m) return null; var f = function (v) { return typeof v === 'function' ? v(x.v) : v; }, y = CW.year(x.t);
    var mine = m.mine || String(y), diff = '';
    var ry = m.real ? m.real[1] : m.factY || (m.factYBy && m.factYBy[x.v]);
    if (ry) {
      var d = y - ry, n = CW.fmt(Math.abs(d));
      diff = d < 0 ? 'Gerçek tarihten ' + n + ' yıl önce.' : d > 0 ? 'Gerçek tarihten ' + n + ' yıl sonra.' : 'Gerçek tarihle aynı yıl.';
    }
    return { id: m.id, img: m.img, place: (m.where ? f(m.where) : 'Moskova') + ', ' + y, head: (m.headBy && m.headBy[x.v]) || m.head,
      people: f(x.low && m.low ? m.low : m.people), wash: f(x.cool ? m.cool : m.cold),
      real: m.real ? m.real[0] + ', ' + AY[m.real[2] - 1] + ' ' + m.real[1] : (m.factBy && m.factBy[x.v]) || m.fact, mine: mine, diff: diff,
      gift: M.gift(m.id), had: m.had || '' };
  };

  // ---------- Yaklaşanlar: henüz ulaşılmamış en yakın üç başarı (yalnız bilgi, yalnız okur) ----------
  // Rafların sade dili: Genel bakış, ekonomi paneli ve sorun metni aynı cümleyi kullanır.
  M.shelf = function (s) {
    var e = s.econ, P = e.shortParts || { money: 0, food: 0, goods: 0 }, full = CW.clamp(1 - e.shortage, 0, 1), low = (e.shortage - (P.variety || 0) - (P.metal || 0)) >= 0.03;
    var top = P.food > P.money && P.food >= P.goods ? 'food' : P.goods > P.money && P.goods > P.food ? 'goods' : 'money';
    var how = !low && (P.variety || 0) > 0.02 ? 'Kuyruk yok ama çeşit ve kalite eksik: fiyat ve planlama reformu rafları tam doldurur.' : !low ? 'Kuyruk yok; ücretleri maldan hızlı artırmamak bunu korur.'
      : top === 'food' ? 'Asıl eksik gıda: tahıl ithalatı ve tarım yatırımı rafları doldurur.'
      : top === 'goods' ? 'Fabrikalara enerji yetmiyor: enerji yatırımı rafları doldurur.'
      : 'Tüketim yatırımı ve ithalat hızlandırır, ücret artışı yavaşlatır.';
    if ((P.metal || 0) >= 0.01) how += ' Metal eksiği elektronik ve ev aletlerini azaltıyor.';
    return { full: full, top: top, now: 'raflar %' + CW.fmt(Math.floor(full * 100)) + ' dolu', how: how + (low && top !== 'money' && e.policy.wages > 0 ? ' Ücret artışı yavaşlatır.' : '') };
  };
  var STEP = { econ: 0.4, partner: 0.4, strategic: 0.7, dependent: 0.8, satellite: 0.8 };
  var pc = function (goal, txt) { return function (s) { var c = CW.Economy.catchNow(s); return { p: c / goal, now: 'kişi başı gelir ABD\'nin %' + CW.fmt(Math.floor(c * 100)) + ' düzeyinde, hedef %' + CW.fmt(goal * 100), how: txt }; }; };
  var ECO = 'Yatırım ve bilim hızlandırır; ağır savunma harcaması ve durgunluk yavaşlatır.';
  var done = function (s, k) { return s.vic && s.vic.ms && s.vic.ms[k] !== undefined; };
  var share = function (goal) { return function (s) { var v = CW.Victory.worldShare(s); return { p: v / goal, now: 'dünya ekonomisinin %' + CW.fmt(Math.floor(v * 100)) + ' kadarı yanımızda, hedef %' + CW.fmt(goal * 100), how: 'Yeni ortaklıklar ve kendi büyümemiz hızlandırır.' }; }; };
  var many = function (goal) { return function (s) { var n = CW.Victory.allies(s); return { p: n / goal, now: n + ' ülke yanımızda, hedef ' + goal, how: 'Yardım, ticaret ve ittifak anlaşmaları hızlandırır; baskı yavaşlatır.' }; }; };
  // null dönen satır listeye girmez: ulaşılamaz olmuş, henüz anlamsız ya da ABD'nin gizli bir sayısına bağlı (ms_heg, ms_usreform, ms_oil bu yüzden yok)
  M.SOON = {
    ms_pc50: pc(0.5, ECO), ms_pc75: function (s) { return done(s, 'ms_pc50') ? pc(0.75, ECO)(s) : null; }, ms_pc100: function (s) { return done(s, 'ms_pc75') ? pc(1, ECO)(s) : null; },
    ms_sat60: function (s) { return { p: s.satisfaction / 60, now: 'memnuniyet ' + CW.fmt(s.satisfaction) + ', hedef 60', how: 'Dolu raflar, konut ve sosyal harcama hızlandırır; pahalılık ve kuyruk yavaşlatır.' }; },
    ms_noshort: function (s) { var S = M.shelf(s); return { p: S.full, now: S.now, how: S.how + (CW.year(s.t) < 1958 ? ' En erken 1958\'de sayılır.' : '') }; },
    ms_bloc25: share(0.25), ms_bloc40: function (s) { return done(s, 'ms_bloc25') ? share(0.4)(s) : null; },
    ms_allies15: many(15), ms_allies30: function (s) { return done(s, 'ms_allies15') ? many(30)(s) : null; },
    ms_arms1: function (s) { var tr = s.rel.USA ? s.rel.USA.SU.trust : -100; return { p: CW.clamp((tr + 100) / 65, 0, 1) * 0.9, now: 'Washington\'ın bize güveni ' + CW.fmt(tr) + ', görüşme için en az −35', how: 'Zirve ve küçük anlaşmalar hızlandırır; krizler yavaşlatır.' }; },
    ms_arms3: function (s) { var a = s.flags.armsControl || 0; return a ? { p: a / 3, now: a + '. aşama imzalandı, hedef 3', how: 'Aşamalar arasında ' + CW.TUNE.dip.armsGap + ' ay gerekir; gizli ihlal ve krizler geri götürür.' } : null; },
    ms_calm: function (s) { return CW.year(s.t) < 1956 ? null : { p: (100 - s.tension) / 80, now: 'gerilim ' + CW.fmt(s.tension) + ', hedef 20\'nin altı', how: 'Zirveler ve anlaşmalar hızlandırır; savaşlar ve krizler yavaşlatır.' }; },
    ms_nukepar: function (s) { if (!CW.Nuke || !s.nuke) return null; var r = s.nuke.su / Math.max(1, CW.Nuke.usEst(s)); return { p: r, now: 'başlık sayımız ABD tahmininin %' + CW.fmt(Math.floor(r * 100)) + ' kadarı', how: 'Nükleer programa verilen öncelik ve savunma bütçesi hızlandırır.' }; },
    ms_china: function (s) { var c = s.countries.CHN; return CW.year(s.t) < 1965 && !s.flags.sinoSplit && !s.flags.sinoSplitEver && c && c.alive ? { p: s.t / 142, now: 'Pekin yanımızda; 1965\'e kadar öyle kalmalı', how: 'Yardım ve eşit davranmak korur; açık tartışma tehlikeye atar.' } : null; },
    ms_chinaback: function (s) { var r = s.rel.CHN; return s.flags.sinoSplitEver && r && s.countries.CHN.alive ? { p: CW.clamp((r.SU.trust + 100) / 150, 0, 1), now: 'Pekin\'in bize güveni ' + CW.fmt(r.SU.trust), how: 'Ticaret, sınır anlaşması ve saygılı dil hızlandırır.' } : null; },
    ms_cuba: function (s) { var c = s.countries.CUB; return c && c.alive && CW.year(s.t) >= 1959 ? { p: STEP[c.suStatus] || 0.1, now: 'Küba: ' + CW.World.statusName(c.suStatus || 'none').toLocaleLowerCase('tr'), how: 'Ticaret ve yardımla ortaklığı adım adım yükseltmek hızlandırır.' } : null; },
    ms_nostag: function (s) { var y = CW.year(s.t); return y >= 1980 && y < 1985 ? { p: CW.clamp(s.econ.growth / 0.03, 0, 1) * 0.9, now: 'büyüme ' + CW.pct(s.econ.growth) + ', 1985\'te %3\'ün üstünde olmalı', how: 'Ekonomi reformu ve verimlilik hızlandırır.' } : null; },
    ms_1991: function (s) { var y = CW.year(s.t); return y >= 1985 ? { p: s.t / 466, now: 'Ocak 1992\'ye ' + Math.max(1, Math.ceil((466 - s.t) / 12)) + ' yıl', how: 'Memnun cumhuriyetler ve dolu raflar Birliği ayakta tutar.' } : null; },
    ms_2000: function (s) { return CW.year(s.t) >= 1995 ? { p: s.t / 562, now: '2000 yılına ' + Math.max(1, Math.ceil((562 - s.t) / 12)) + ' yıl', how: 'Birliğin ayakta kalması yeter.' } : null; }
  };
  var space = function (s, m) {
    var D = CW.DATA, R = s.sci.race[m.race], pr = D.projects.filter(function (p) { return p.race === m.race; })[0]; if (!R || !pr || R.su !== null || R.us !== null) return null;
    var act = s.sci.active.filter(function (p) { return p.id === pr.id; })[0], lack = Object.keys(pr.req).map(function (f) { return { f: f, r: s.sci.lvl[f] / pr.req[f] }; }).sort(function (a, b) { return a.r - b.r; })[0];
    if (act) return { p: 0.5 + act.prog / 2, now: 'projenin %' + CW.fmt(Math.floor(act.prog * 100)) + ' kadarı bitti; ABD henüz başaramadı', how: 'Aynı anda az proje yürütmek ve ağır sanayi hızlandırır.' };
    if (pr.after && pr.after.some(function (a) { return s.sci.done.indexOf(a) < 0; })) return null;
    return { p: 0.5 * Math.min(1, lack.r), now: lack.r >= 1 ? 'bilim düzeyi yeterli, proje başlatılabilir' : D.fields[lack.f].name + ' bilimi gereken düzeyin %' + CW.fmt(Math.floor(lack.r * 100)) + ' kadarında', how: 'Bilim ekranında ' + (lack.r >= 1 ? 'projeyi başlatmak' : 'bu alana öncelik vermek') + ' hızlandırır.' };
  };
  M.soon = function (s, n) {
    var L = [], G = (s.mom && s.mom.d) || {};
    CW.Victory.MS.forEach(function (m) { if (done(s, m[0]) || !M.SOON[m[0]]) return; var r = M.SOON[m[0]](s), b = M.byMs(m[0]); if (r) L.push({ id: m[0], name: M.TITLE[m[0]] || m[1], p: r.p, now: r.now, how: r.how, gift: b && !G[b.id] ? M.gift(b.id) : '' }); });
    M.LIST.forEach(function (m) {
      if (G[m.id]) return; var r = null;
      if (m.race) r = space(s, m);
      else if (m.west) { var best = WEST.filter(function (k) { return s.countries[k] && s.countries[k].alive; }).map(function (k) { return { k: k, p: STEP[s.countries[k].suStatus] || 0 }; }).sort(function (a, b) { return b.p - a.p; })[0]; if (best && best.p) r = { p: best.p, now: CW.cname(s, best.k) + ': ' + CW.World.statusName(s.countries[best.k].suStatus).toLocaleLowerCase('tr') + ', sıradaki adım ' + (best.p >= 0.7 ? 'askerî ittifak' : 'stratejik ortaklık'), how: 'Ticaret, kültür anlaşmaları ve düşük gerilim hızlandırır.' }; }
      if (r) L.push({ id: m.id, name: m.name, p: r.p, now: r.now, how: r.how, gift: M.gift(m.id) });
    });
    L.forEach(function (x) { x.p = CW.clamp(x.p, 0, 0.99); });
    return L.sort(function (a, b) { return b.p - a.p || (a.id < b.id ? -1 : 1); }).slice(0, n || 3);
  };
  // Ulaşılmamış başarı, olmuş gibi değil hedef gibi adlandırılır
  M.TITLE = { ms_pc50: 'Gelirde ABD\'nin yarısı', ms_pc75: 'Gelirde ABD\'nin dörtte üçü', ms_pc100: 'Gelirde ABD\'yi geçmek', ms_sat60: 'Memnun bir halk', ms_noshort: 'Kuyrukların bitmesi', ms_bloc25: 'Dünyanın dörtte biri', ms_arms3: 'Silahlanma yarışının sonu', ms_calm: 'Sakin bir dünya', ms_nukepar: 'Nükleer denge', ms_china: 'Çin ile birliği korumak', ms_chinaback: 'Çin ile barışmak', ms_nostag: 'Durgunluksuz 1985', ms_1991: 'Birliğin 1991\'i aşması' };
})();
