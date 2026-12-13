// V0.8.8: 1991 sonrası ek içerik (CW.Post91). Oyunun ikinci yarısında incelen dünyayı zenginleştirir.
//  - Asya mali krizi (1997–1999), uzay istasyonu ortaklığı (1993+), Balkanlar'da dağılma (1991+, Yugoslavya ayaktaysa
//    ve Sovyet uydusu değilse), teknoloji borsası çöküşü (2000–2002), küresel iklim müzakereleri (1997+).
// Her olay bir kez gelir; zamanı yıl aralığı içinde kampanya tohumuna bağlı sabit bir aydır (rastgelelik kullanılmaz).
// Katsayılar KALİBRASYON değerleridir.
(function () {
  'use strict';
  var P9 = CW.Post91 = {};
  var def = function (d) { CW.Events.DEFS[d.id] = d; };
  var fac = function (s, m) { CW.Politics.factionShock(s, m); };
  P9.LIST = [
    // [olay, en erken yıl, en geç yıl, koşul]
    ['p91_balkans', 1991, 1996, function (s) { var c = s.countries.YUG; return c && c.alive && c.suStatus !== 'satellite' && c.suStatus !== 'soviet'; }],
    ['p91_station', 1993, 1999, function () { return true; }],
    ['p91_asia', 1997, 1999, function () { return true; }],
    ['p91_climate', 1997, 2003, function () { return true; }],
    ['p91_dotcom', 2000, 2002, function () { return true; }]
  ];
  P9.when = function (s, id, y0, y1) { var span = (y1 - y0 + 1) * 12; return 12 * (y0 - 1953) - 2 + (CW.hashStr(id + '|' + (s.seed || 0)) % span); };
  P9.month = function (s) {
    var F = s.flags.p91 = s.flags.p91 || {};
    P9.LIST.forEach(function (x) {
      if (F[x[0]] || s.t < P9.when(s, x[0], x[1], x[2])) return;
      F[x[0]] = s.t;
      if (CW.year(s.t) <= x[2] + 1 && x[3](s)) {
        if (x[0] === 'p91_dotcom' && s.us) s.us.gdp *= 0.985; // ABD yavaşlar
        CW.Events.fire(s, x[0], {});
      }
    });
  };
  def({ id: 'p91_balkans', title: 'Yugoslavya dağılıyor', cat: 'diplomacy', defIdx: 2,
    text: 'Tito sonrası federasyon ulusal çatışmalarla parçalanıyor. Cumhuriyetler bağımsızlık ilan ediyor; Batı Avrupa ve ABD barış gücü tartışıyor. Sırp yönetimi Moskova\'dan destek bekliyor; Batı ise ortak bir arabuluculuk öneriyor.',
    opts: [
      { t: 'Batı ile ortak arabuluculuk ve barış gücü', eff: function (s) { CW.tens(s, -(6)); CW.remember(s, 'USA', 'SU', 'treaty', 8, 'Balkanlar\'da ortak arabuluculuk'); s.culture.prestige = (s.culture.prestige || 0) + 3; fac(s, { reform: 3, hard: -3, mil: -1 }); s.econ.domDebt += 3; } },
      { t: 'Sırp yönetimini destekle: silah ve kredi', eff: function (s) { CW.tens(s, 6); s.econ.reserves = Math.max(0, s.econ.reserves - 600); CW.remember(s, 'USA', 'SU', 'hostile', 8, 'Balkanlar\'da Sırp yönetimine destek'); fac(s, { hard: 3, mil: 2, reform: -3 }); } },
      { t: 'Uzak dur: BM\'de çekimser kal', eff: function (s) { s.culture.prestige = (s.culture.prestige || 0) - 1; } }
    ] });
  def({ id: 'p91_station', title: 'Yörüngede kalıcı istasyon', cat: 'science', defIdx: 0,
    text: 'Uzun süreli insanlı uçuşlar için yörüngede büyük ve kalıcı bir istasyon gerekiyor. ABD ortak bir uluslararası istasyon öneriyor: maliyet paylaşılır, Sovyet roketleri ve deneyimi kilit rol oynar. Bilimler Akademisi kendi istasyonumuzu kurmayı da hesapladı.',
    opts: [
      { t: 'Uluslararası ortak istasyon (ABD ile)', eff: function (s) { CW.tens(s, -(5)); s.econ.domDebt += 4; s.econ.reserves += 400; s.culture.prestige = (s.culture.prestige || 0) + 3; CW.remember(s, 'USA', 'SU', 'treaty', 8, 'Ortak uzay istasyonu'); fac(s, { techno: 4, mil: -2 }); } },
      { t: 'Kendi istasyonumuz', eff: function (s) { s.econ.domDebt += 12; s.culture.prestige = (s.culture.prestige || 0) + 6; fac(s, { techno: 2, mil: 2, hard: 2 }); } },
      { t: 'İnsanlı uzay programını küçült', eff: function (s) { s.culture.prestige = (s.culture.prestige || 0) - 5; fac(s, { techno: -5, mil: -2 }); } }
    ] });
  def({ id: 'p91_asia', title: 'Asya\'da mali kriz', cat: 'economy', defIdx: 0,
    text: 'Güneydoğu Asya\'da para birimleri çöktü; kriz Kore\'ye ve Rusya ham madde piyasalarına yayılıyor. Petrol ve metal fiyatları düşüyor, döviz gelirlerimiz azalacak. Asya\'daki ortaklarımız kredi istiyor.',
    opts: [
      { t: 'Rezervleri koru, bekle', eff: function (s) { s.world.shock = (s.world.shock || 0) - 0.006; s.econ.reserves = Math.max(0, s.econ.reserves * 0.92); } },
      { t: 'Asya ortaklarına kredi aç', eff: function (s) { s.world.shock = (s.world.shock || 0) - 0.004; s.econ.reserves = Math.max(0, s.econ.reserves * 0.92 - 1500); s.culture.prestige = (s.culture.prestige || 0) + 2; ['VNM', 'DRV', 'IND', 'IDN', 'KOR'].forEach(function (id) { if (s.countries[id] && s.countries[id].alive) CW.remember(s, id, 'SU', 'aid', 6, 'Mali krizde Sovyet kredisi'); }); fac(s, { techno: -2 }); } },
      { t: 'Ham maddeyi indirimli sat, pazar payı kap', eff: function (s) { s.world.shock = (s.world.shock || 0) - 0.008; s.econ.reserves = Math.max(0, s.econ.reserves * 0.96); s.culture.soft -= 2; } }
    ] });
  def({ id: 'p91_climate', title: 'Küresel iklim müzakereleri', cat: 'diplomacy', defIdx: 1,
    text: 'Sanayi ülkeleri sera gazı salımını sınırlayan bir anlaşma müzakere ediyor. 1990 yılı taban alınacak; ağır sanayimiz o yıldan bu yana küçüldüyse kota satabiliriz. Ağır sanayi ve enerji bakanlıkları bağlayıcı sınırlara karşı.',
    opts: [
      { t: 'İmzala ve onayla: kota satışından gelir', eff: function (s) { s.econ.reserves += 500; s.culture.soft += 3; CW.tens(s, -(2)); fac(s, { techno: 2, hard: -2 }); } },
      { t: 'İmzala ama onayı geciktir', eff: function (s) { s.culture.soft += 1; } },
      { t: 'Katılma: sanayimizi kısıtlamayız', eff: function (s) { s.culture.soft -= 3; fac(s, { hard: 2, techno: -2 }); } }
    ] });
  def({ id: 'p91_dotcom', title: 'Batı\'da teknoloji borsası çöktü', cat: 'economy', defIdx: 1,
    text: 'ABD\'de internet şirketlerinin hisseleri çöktü; Amerikan ekonomisi yavaşlıyor. Birçok yazılım ve donanım şirketi ucuza satılık. Bilimler Akademisi bu şirketlerden mühendis ve lisans almayı öneriyor; KGB teknoloji transferi fırsatı görüyor.',
    opts: [
      { t: 'Batılı teknoloji şirketlerinden lisans ve mühendis al', eff: function (s) { s.econ.reserves = Math.max(0, s.econ.reserves - 1200); s.sci.lvl.computing += 0.3; s.econ.digital = Math.min(1, (s.econ.digital || 0) + 0.03); fac(s, { techno: 3 }); } },
      { t: 'Gözlemle: ABD yavaşlarken kendi programımıza odaklan', eff: function (s) { } },
      { t: 'Propaganda: kapitalizmin balonu patladı', eff: function (s) { s.culture.soft -= 1; fac(s, { hard: 2 }); } }
    ] });
})();
