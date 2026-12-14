// V0.9: Koşullu tarih kancaları (tasarım §15.1).
// Tarih yalnızca bir pencere açar; olay, o andaki dünya koşulları tutarsa gerçekleşir. Koşul pencere boyunca hiç
// oluşmazsa olay yaşanmaz (ya da `alt` ile farklı biçimde yaşanır) ve bu, tarih kitabının "tarihten ayrılış" bölümüne
// gerekçesiyle girer. Kanca durumu kayıtta `s.hooks[id] = { st: 'open'|'fired'|'alt'|'missed', t, why }` olarak tutulur.
//
// Kanca tanımı:
//   id, from, to   — pencere (yıl, dahil)
//   p              — koşul tuttuğu ayda gerçekleşme olasılığı (yoksa 1)
//   cond(s)        — null/true: koşul tutuyor; metin: tutmuyor ve nedeni (oyuncuya ve kitaba bu metin gider)
//   fire(s)        — olayı uygular; false dönerse olay o ay gerçekleşmemiş sayılır (ör. kuruluş için yeterli üye çıkmadı)
//   alt(s, why)    — isteğe bağlı: pencere koşul oluşmadan kapanırsa olayın farklı biçimi
//   real           — gerçek tarihte ne oldu (kitap için), y: gerçek yıl
(function () {
  var H = CW.Hooks = { DEFS: [], BY: {} };
  H.def = function (d) { if (H.BY[d.id]) throw new Error('Kanca iki kez tanımlandı: ' + d.id); H.DEFS.push(d); H.BY[d.id] = d; };
  H.init = function (s) { if (!s.hooks || typeof s.hooks !== 'object') s.hooks = {}; return s.hooks; };
  H.st = function (s, id) { var r = H.init(s)[id]; return r ? r.st : null; };
  H.fired = function (s, id) { return H.st(s, id) === 'fired'; };
  var check = function (s, d) { var w; try { w = d.cond(s); } catch (e) { w = 'koşul değerlendirilemedi'; } return w === true || w === null || w === undefined ? null : String(w); };
  H.month = function (s) {
    var y = CW.year(s.t), S = H.init(s);
    for (var i = 0; i < H.DEFS.length; i++) {
      var d = H.DEFS[i], r = S[d.id];
      if (r && r.st !== 'open') continue;
      if (y < d.from) continue;
      if (y <= d.to) {
        var why = check(s, d);
        if (why === null && CW.chance(s, d.p === undefined ? 1 : d.p)) {
          if (d.fire(s) !== false) { S[d.id] = { st: 'fired', t: s.t }; continue; }
          why = 'koşullar olgunlaşmadı';
        }
        if (why !== null && (!r || r.why !== why)) S[d.id] = { st: 'open', t: s.t, why: why };
        else if (!r) S[d.id] = { st: 'open', t: s.t, why: null };
        continue;
      }
      // Pencere koşul oluşmadan kapandı
      var last = (r && r.why) || check(s, d) || 'uygun an gelmedi';
      if (d.alt) { d.alt(s, last); S[d.id] = { st: 'alt', t: s.t, why: last }; }
      else S[d.id] = { st: 'missed', t: s.t, why: last };
    }
  };
  // Tarih kitabı: gerçek tarihle karşılaştırma (legacy.js "tarihten ayrılış noktaları")
  H.turns = function (s) {
    var S = H.init(s), out = [];
    H.DEFS.forEach(function (d) {
      if (!d.real) return; var r = S[d.id]; if (!r || r.st === 'open') return;
      var g = r.st === 'fired' ? CW.year(r.t) + ': ' + (d.game || 'gerçekleşti') + '.' : r.st === 'alt' ? CW.year(r.t) + ': ' + (d.altTxt || 'farklı biçimde yaşandı') + ' (' + r.why + ').' : 'Yaşanmadı: ' + r.why + '.';
      out.push({ y: d.y || d.from, real: d.real, game: g });
    });
    return out;
  };

  // ---------- Kancalar ----------
  var alive = function (s, id) { return s.countries[id] && s.countries[id].alive; };
  var red = function (s, id) { var c = s.countries[id]; return c && (c.gov === 'communist' || c.suStatus === 'satellite' || c.suStatus === 'soviet' || CW.orient(s, id) > 0.35); };
  var Dp = function () { return CW.Diplomacy; };

  // Bölgesel ittifaklar: üyeler komünist yönetimde ya da Moskova'ya yakınsa davet edilmez; yeterli üye yoksa kurulmaz.
  H.def({ id: 'seato', from: 1954, to: 1960, p: 1, y: 1954, real: 'ABD önderliğinde Güneydoğu Asya Antlaşması Örgütü (SEATO) kuruldu.', game: 'SEATO kuruldu',
    cond: function (s) { if (!(s.flags.dienbienphu || (s.countries.DRV && s.countries.DRV.terr.length))) return 'Çinhindi\'nde komünist bir devlet kurulmadı'; var m = ['GBR', 'FRA', 'AUS', 'NZL', 'PHL', 'THA', 'PAK'].filter(function (x) { return alive(s, x) && !red(s, x); }); return m.length >= 4 ? null : 'bölgede ABD ile ittifaka hazır yeterli ülke yok'; },
    fire: function (s) { return !!Dp().foundOrg(s, 'SEATO', 'USA', ['USA'].concat(['GBR', 'FRA', 'AUS', 'NZL', 'PHL', 'THA', 'PAK'].filter(function (x) { return !red(s, x); }))); } });
  H.def({ id: 'cento', from: 1955, to: 1962, p: 0.05, y: 1955, real: 'Bağdat Paktı (sonra CENTO) kuruldu.', game: 'Bağdat Paktı kuruldu',
    cond: function (s) { if (!alive(s, 'GBR')) return 'İngiltere yok'; var m = ['TUR', 'IRQ', 'IRN', 'PAK'].filter(function (x) { return alive(s, x) && !red(s, x) && CW.orient(s, x) < 0.1; }); return m.length >= 2 ? null : 'Kuzey kuşağı ülkeleri Batı ile ittifaka yanaşmıyor'; },
    fire: function (s) { return !!Dp().foundOrg(s, 'CENTO', 'GBR', ['GBR'].concat(['TUR', 'IRQ', 'IRN', 'PAK'].filter(function (x) { return !red(s, x) && CW.orient(s, x) < 0.1; }))); } });
  H.def({ id: 'opec', from: 1960, to: 1975, p: 0.04, y: 1960, real: 'Petrol ihraç eden ülkeler OPEC\'i kurdu.', game: 'OPEC kuruldu',
    cond: function (s) { var m = ['SAU', 'IRN', 'IRQ', 'KWT', 'VEN'].filter(function (x) { return alive(s, x) && s.countries[x].suStatus !== 'soviet'; }); return m.length >= 3 ? null : 'yeterli bağımsız petrol üreticisi yok'; },
    fire: function (s) { return !!Dp().foundOrg(s, 'OPEC', null, ['SAU', 'IRN', 'IRQ', 'KWT', 'VEN'].filter(function (x) { return alive(s, x) && s.countries[x].suStatus !== 'soviet'; })); } });
  H.def({ id: 'asean', from: 1967, to: 1985, p: 0.03, y: 1967, real: 'Güneydoğu Asya Uluslar Birliği (ASEAN) kuruldu.', game: 'ASEAN kuruldu',
    cond: function (s) { var m = ['THA', 'PHL', 'IDN', 'MYS', 'SGP'].filter(function (x) { return alive(s, x) && !red(s, x); }); return m.length >= 3 ? null : 'bölgede komünist olmayan yeterli devlet kalmadı'; },
    fire: function (s) { return !!Dp().foundOrg(s, 'ASEAN', null, ['THA', 'PHL', 'IDN', 'MYS', 'SGP'].filter(function (x) { return alive(s, x) && !red(s, x); })); } });

  // Avusturya: Moskova antlaşmayı imzalamazsa Batı işgali tek taraflı bitirebilir — Avusturya Sovyet denetimine girmediyse
  H.def({ id: 'austria_west', from: 1958, to: 1975, p: 0.03,
    cond: function (s) { var c = s.countries.AUT; if (!c || !c.alive) return 'Avusturya yok'; if (s.flags.austriaFree) return 'antlaşma zaten imzalandı'; if (c.gov === 'communist' || c.suStatus === 'satellite' || c.suStatus === 'soviet') return 'Avusturya Sovyet denetiminde'; return null; },
    fire: function (s) { var c = s.countries.AUT; if (s.flags.austriaFree) return false; s.flags.austriaFree = s.t; c.name = 'Avusturya'; c.stab = Math.min(1, c.stab + 0.1); CW.remember(s, 'AUT', 'SU', 'snub', -8, 'Moskova antlaşmayı yıllarca geciktirdi'); CW.hist(s, 'Batılı güçler ve Avusturya, Moskova\'yı beklemeden işgali sona erdirdi; Avusturya tam bağımsız.', 2, 'world'); } });

  // Batı Almanya'nın NATO'ya girişi: Bonn Moskova'ya güvenmiyorsa, tarafsızlık anlaşması yoksa ve rejim değişmediyse
  H.def({ id: 'brd_nato', from: 1955, to: 1975, p: 0.04, y: 1955, real: 'Batı Almanya NATO\'ya katıldı; Moskova Varşova Paktı\'nı kurdu.', game: 'Batı Almanya NATO\'ya katıldı',
    cond: function (s) { var c = s.countries.BRD; if (!c || !c.alive) return 'Batı Almanya yok'; if (s.flags.brdNato || CW.isMember(s, 'NATO', 'BRD')) return 'zaten üye'; if (s.flags.germanNeutral) return 'Almanya tarafsızlık anlaşması imzaladı'; if (c.gov === 'communist' || c.suStatus === 'satellite') return 'Bonn\'da yönetim değişti'; if (!s.orgs.NATO || !s.orgs.NATO.active) return 'NATO yok'; return s.rel.BRD.SU.trust < 0 ? null : 'Bonn Moskova ile yakınlaşmayı seçti'; },
    fire: function (s) { if (!Dp().joinOrg(s, 'NATO', 'BRD')) return false; s.flags.brdNato = s.t; CW.Events.queue(s, 'brd_nato'); } });
})();
