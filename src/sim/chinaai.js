// V0.8.8: Çin'in kendi savaş ve ittifak kararları (CW.ChinaAI). Üçüncü kutup artık yalnızca nüfuz toplamıyor:
//  - Hindistan ile sınır savaşı (1959–1972): Çin Moskova'nın müttefikiyse önce Moskova'ya danışır (karar dosyası),
//    değilse kendi başına karar verir.
//  - Vietnam'a "ders verme" savaşı (1978–1985): Mao sonrası, Vietnam Moskova'ya yakınsa ve Pekin ile Moskova arası soğuksa.
//  - Pakistan ile stratejik ortaklık (1963+): Pekin Moskova'dan uzaklaştıysa.
//  - Kendi atom bombası (1964+): Sovyet yardımı olmasa da; yardım verildiyse daha erken.
// Zamanlama yıl aralığı içinde kampanya tohumuna bağlı sabit bir aydır; koşul o ay değerlendirilir (rastgelelik kullanılmaz).
(function () {
  'use strict';
  var CA = CW.ChinaAI = {};
  var at = function (s, id, y0, y1) { return 12 * (y0 - 1953) - 2 + (CW.hashStr('cn|' + id + '|' + (s.seed || 0)) % ((y1 - y0 + 1) * 12)); };
  var indep = function (s) { var st = s.china ? s.china.strat : 'ally'; return ['rival', 'split', 'opening', 'pragmatic', 'friction'].indexOf(st) >= 0; };
  var terrOf = function (s, id) { var c = s.countries[id]; if (c && c.terr && c.terr.length) return c.terr.slice(0, 1); var t = Object.keys(s.terr || {}).filter(function (k) { return s.terr[k] === id; }); return t.slice(0, 1); };
  var alive = function (s, id) { return s.countries[id] && s.countries[id].alive; };
  CA.month = function (s) {
    var C = s.countries.CHN; if (!C || !C.alive || C.gov !== 'communist') return;
    var F = s.flags.cnai = s.flags.cnai || {}, yr = CW.year(s.t), st = s.china ? s.china.strat : 'ally';
    // 1) Hindistan sınırı
    if (!F.india && s.t >= at(s, 'india', 1959, 1965)) {
      F.india = s.t;
      if (yr <= 1972 && alive(s, 'IND') && s.countries.IND.suStatus !== 'satellite' && !s.wars.some(function (w) { return w.active && w.a.indexOf('CHN') >= 0; })) {
        if (st === 'ally') CW.Events.fire(s, 'cn_india', {});
        else CA.indiaWar(s);
      }
    }
    // 2) Pakistan ortaklığı
    if (!F.pak && yr >= 1963 && indep(s) && s.t >= at(s, 'pak', 1963, 1970) && alive(s, 'PAK')) {
      F.pak = s.t; var P = s.countries.PAK; P.flags = P.flags || {}; P.flags.chinaAligned = s.t;
      CW.remember(s, 'PAK', 'CHN', 'treaty', 12, 'Çin–Pakistan sınır anlaşması ve ortaklık');
      CW.news(s, 'Çin ile Pakistan stratejik ortaklık kurdu', { su: 'Pekin, emperyalizmin bölgedeki müttefikiyle yakınlaşıyor.', west: 'Pekin–İslamabad ekseni Hindistan\'ı kaygılandırıyor.', nam: 'Güney Asya\'da yeni bir denge.' }, 1, 'world');
      CW.hist(s, 'Çin ile Pakistan stratejik ortaklık kurdu.', 1, 'world');
    }
    // 3) Çin'in atom bombası
    if (!F.bomb && yr >= (s.flags.chinaNuke ? 1961 : 1964) && s.t >= at(s, 'bomb', s.flags.chinaNuke ? 1961 : 1964, s.flags.chinaNuke ? 1963 : 1967)) {
      F.bomb = s.t; C.mil += 4; s.tension += 2;
      CW.hist(s, 'Çin ilk atom bombasını denedi' + (s.flags.chinaNuke ? ' (Sovyet yardımıyla).' : '.'), 3, 'world');
      CW.news(s, 'Çin ilk atom bombasını denedi', { su: s.flags.chinaNuke ? 'Sosyalist kampın savunması güçlendi.' : 'Pekin\'in maceracı nükleer programı bölge barışını tehdit ediyor.', west: 'Dünyanın beşinci nükleer gücü: Pekin.', nam: 'Asya\'da nükleer çağ.' }, 2, 'world');
      if (!s.flags.chinaNuke && st !== 'ally') CW.remember(s, 'CHN', 'SU', 'snub', -3, 'Nükleer programa yardım edilmemesi');
    }
    // 4) Vietnam'a "ders verme"
    var V = alive(s, 'DRV') ? 'DRV' : alive(s, 'VNM') ? 'VNM' : null;
    if (!F.viet && s.flags.maoDead && s.t >= at(s, 'viet', 1978, 1985) && V) {
      F.viet = s.t;
      var vc = s.countries[V], near = CW.orient(s, V) > 0.2 || ['ally', 'satellite', 'dependent'].indexOf(vc.suStatus) >= 0;
      if (yr <= 1986 && near && ['rival', 'split', 'opening'].indexOf(st) >= 0 && !s.wars.some(function (w) { return w.active && (w.a.indexOf(V) >= 0 || w.b.indexOf(V) >= 0); })) {
        var t = terrOf(s, V); if (t.length) Military().startWar(s, 'CHN', V, { name: 'Çin–Vietnam Savaşı', terr: t, ctrl0: 0.1, goal: 'border' });
      }
    }
  };
  var Military = function () { return CW.Military; };
  CA.indiaWar = function (s) {
    var t = terrOf(s, 'IND'); if (!t.length) return null;
    return Military().startWar(s, 'CHN', 'IND', { name: 'Çin–Hindistan Sınır Savaşı', terr: t, ctrl0: 0.05, goal: 'border' });
  };
  CW.Events.DEFS.cn_india = {
    id: 'cn_india', title: 'Pekin Hindistan sınırında harekât planlıyor', cat: 'diplomacy', defIdx: 1,
    text: 'Çin yönetimi Himalaya sınırındaki tartışmalı bölgeler için Hindistan\'a karşı sınırlı bir askerî harekât hazırlıyor ve müttefiki olarak bizim tutumumuzu soruyor. Hindistan Bağlantısızlar\'ın önderi ve önemli bir ekonomik ortak; Pekin ise sosyalist kampta.',
    opts: [
      { t: 'Pekin\'i frenle: harekâta karşıyız', eff: function (s) { CW.remember(s, 'CHN', 'SU', 'snub', -8, 'Hindistan sınırında Moskova\'nın engeli'); if (s.rel.IND) CW.remember(s, 'IND', 'SU', 'treaty', 6, 'Moskova\'nın barışçı tutumu'); } },
      { t: 'Tarafsız kal', eff: function (s) { CA.indiaWar(s); CW.remember(s, 'IND', 'SU', 'abandon', -6, 'Moskova\'nın tarafsızlığı'); } },
      { t: 'Pekin\'i destekle', eff: function (s) { CA.indiaWar(s); CW.remember(s, 'IND', 'SU', 'hostile', -18, 'Moskova Çin saldırısını destekledi'); CW.remember(s, 'CHN', 'SU', 'treaty', 8, 'Hindistan sınırında Sovyet desteği'); } }
    ]
  };
})();
