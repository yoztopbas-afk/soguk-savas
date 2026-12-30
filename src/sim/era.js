// V0.12.1: geç dönemin beş konusu (CW.Era): borcunu ödeyemeyen ortak, nükleer silah peşindeki ülke, uydu yayını ve bilgisayar ağı, yaşlanan nüfus, bölünen ülke.
// Tarihe değil duruma bağlıdır; aynı konu başka ülkede ya da yıllar sonra yinelenebilir. Yoğun yılda bekler; açılınca birkaç ay boyunca aciliyeti olmayan dosyaların yerini alır (X.holds, Events.busy okur).
// Seçeneklerin tutma ihtimali ülkenin güvenine, istikrarına, bizim kasamıza ve Washington ile aramıza göre değişir; aynı cevap her durumda en iyisi değildir.
// Rastgelelik tohuma bağlı sabit çekiliştir. Durum: s.era = { t: son dosya, k: { konu: ay }, c: { 'konu|ülke': ay }, w: [süren sonuçlar] }. Katsayılar CW.TUNE.era.
(function () {
  'use strict';
  var X = CW.Era = {}, E = CW.Economy, L = CW.Loop, T = function () { return CW.TUNE.era; }, NEAR = ['satellite', 'dependent', 'ally', 'strategic', 'econ'];
  var tr = function (s, id) { return s.rel[id].SU.trust; }, add = function (s, id, v) { var r = s.rel[id].SU; r.trust = CW.clamp(r.trust + v, -100, 100); }, us = function (s, v) { var r = s.rel.USA.SU; r.trust = CW.clamp(r.trust + v, -100, 100); };
  var stab = function (c, v) { c.stab = CW.clamp(c.stab + v, 0.05, 1); }, fac = function (s, m) { CW.Politics.factionShock(s, m); }, pc = function (p) { return '%' + CW.fmt(p * 100); }, roll = function (s, k) { return (CW.hashStr('era|' + s.seed + '|' + k + '|' + s.t) >>> 0) % 1000 / 1000; };
  var free = function (s, k, id) { var R = s.era || {}, a = (R.c || {})[k + '|' + id]; return a === undefined || s.t - a >= T().same; };
  var live = function (s, f) { return Object.values(s.countries).filter(function (c) { return c.alive && s.rel[c.id] && c.id !== 'SU' && c.id !== 'USA' && CW.Polity.real(c) && !CW.World.atWar(s, c.id) && f(c); }); };
  var best = function (A, f) { return A.map(function (c) { return { c: c, v: f(c) }; }).sort(function (a, b) { return b.v - a.v || (a.c.id < b.c.id ? -1 : 1); })[0] || null; };
  var broke = function (s, usd) { return s.econ.reserves < usd + 300 ? 'Döviz yetmiyor' : null; }, pay = function (s, usd) { s.econ.reserves -= usd; };

  // ---------- 1. Borcunu ödeyemeyen ortak ----------
  X.loans = function (s, id) { return (s.treaties || []).filter(function (t) { return t.parties.indexOf(id) >= 0 && t.parties.indexOf('SU') >= 0 && t.clauses.some(function (c) { return (c.type === 'credit' || c.type === 'aid') && c.from === 'SU'; }); }).length + (s.countries[id].loansFromSU || 0) + ((s.countries[id].debt || 0) > 0 ? 1 : 0); };
  // Ödeme sıkıntısı 0–1: borç, yavaş büyüme, istikrarsızlık, ucuzlayan petrol
  X.strain = function (s, id) { var c = s.countries[id], n = X.loans(s, id); return n ? CW.clamp(0.15 * Math.min(3, n) + (0.025 - (c.g || 0)) * 8 + (0.5 - c.stab) * 0.6 + (L.good(s, id) === 'oil' ? (1 - s.econ.oilIdx / Math.max(0.1, s.econ.oilSm || s.econ.oilIdx)) : 0), 0, 1) : 0; };
  var owe = function (s, id) { return Math.round(CW.clamp(s.countries[id].gdp * T().owe, 60, 4000) / 10) * 10; };
  // ---------- 2. Nükleer silah peşindeki ülke ----------
  X.nuked = function (s, id) { return CW.Reclaim.nuc(s, id); };
  var foe = function (s, id) { var N = CW.Needs.rival(s, id); return N && N.v >= T().foe ? N.id : null; };
  X.stopP = function (s, id, k) { var c = s.countries[id], t = tr(s, id) / 100; return CW.clamp(k === 'us' ? 0.35 + CW.clamp(s.rel.USA.SU.trust, -50, 50) / 150 + s.rel[id].USA.trust / 300 + t * 0.15 : 0.25 + t * 0.5 + (c.dep || 0) / 300 - (c.sov === undefined ? 0.5 : c.sov) * 0.1, 0.05, 0.9); };
  // ---------- 4. Yaşlanan nüfus ----------
  X.old = function (s) { var e = s.econ, ls = CW.clamp(e.ls - 1, 0, 1.5), g = 0.0145 - 0.006 * ls + 0.002 * CW.clamp(s.sci.lvl.medicine - 1, 0, 1.5) - Math.min(0.011, 0.00035 * Math.max(0, CW.year(s.t) - 1955)); return CW.clamp((0.0085 - g) / 0.006, 0, 1); }; // yük 0–1: doğum azaldıkça büyür (aylık nüfus hesabıyla aynı kalemler)
  // ---------- 5. Bölünen ülke ----------
  var part = function (s, id) { return CW.Land && CW.Land.part ? CW.Land.part(s, id) : null; };
  var breakUp = function (s, id, side) {
    var c = s.countries[id], p = part(s, id); if (!p) return null; var n = 2, nid = id + '_2'; while (s.countries[nid]) nid = id + '_' + (++n);
    var N = CW.Land.newState(s, { id: nid, name: CW.Land.name(s, p) + ' Cumhuriyeti', parent: id, from: id, region: c.region, gov: side > 0 ? 'natleft' : c.gov === 'communist' ? 'authoritarian' : c.gov, eco: side > 0 ? 0.3 : c.eco, left: side > 0 ? 0.4 : c.left, mil: 1, stab: 0.45, su: side * 40, us: side < 0 ? 15 : 0 }, [p]);
    if (!N) return null; CW.Land.init(s).sp.push({ a: id, b: nid, t: s.t }); s.pairs[CW.Diplomacy.pk(id, nid)] = 55; stab(c, 0.12); return N;
  };
  var loud = function (s) { return s.sci.us.computing >= T().media; }; // kitle iletişimi yaygın

  // Konular: pick → { id, v } ya da null (v: aciliyet)
  X.TOPICS = {
    era_debt: function (s) { var b = best(live(s, function (c) { return NEAR.indexOf(c.suStatus) >= 0 && X.loans(s, c.id) && free(s, 'era_debt', c.id); }), function (c) { return X.strain(s, c.id); }); return loud(s) && b && b.v >= T().strain ? { id: b.c.id, v: b.v } : null; },
    era_nuke: function (s) { if (s.sci.us.energy < T().atom) return null; var b = best(live(s, function (c) { return c.gdp >= T().nukeGdp && (c.sov === undefined || c.sov >= 0.5) && c.suStatus !== 'satellite' && !X.nuked(s, c.id) && foe(s, c.id) && free(s, 'era_nuke', c.id); }), function (c) { return 0.4 + CW.Needs.rival(s, c.id).v / 200 + Math.min(0.2, c.gdp / 2000); }); return b ? { id: b.c.id, v: b.v } : null; },
    era_air: function (s) { var F = s.flags; return loud(s) && s.laws.press <= 1 && free(s, 'era_air', 'SU') && !(F.internet !== undefined && s.t - F.internet < 36) && ((s.info || {}).eff || 0) >= T().air ? { id: 'SU', v: 0.45 + s.info.eff * 0.4 } : null; },
    era_old: function (s) { var o = X.old(s); return o >= T().old && free(s, 'era_old', 'SU') ? { id: 'SU', v: 0.3 + o * 0.5 } : null; },
    era_split: function (s) { if (!loud(s)) return null; var b = best(live(s, function (c) { return c.id !== 'YUG' && c.stab <= T().splitStab && c.pop >= 5 && !(c.flags || {}).newState && free(s, 'era_split', c.id) && part(s, c.id); }), function (c) { return 0.35 + (T().splitStab - c.stab) * 1.5 + (NEAR.indexOf(c.suStatus) >= 0 ? 0.25 : 0); }); return b ? { id: b.c.id, v: b.v } : null; }
  };
  X.pick = function (s) { var R = s.era || {}; return Object.keys(X.TOPICS).filter(function (k) { return !(R.k && R.k[k] !== undefined && s.t - R.k[k] < T().topic); }).map(function (k) { var p = X.TOPICS[k](s); return p ? { k: k, id: p.id, v: p.v } : null; }).filter(Boolean).sort(function (a, b) { return b.v - a.v || (a.k < b.k ? -1 : 1); })[0] || null; };
  X.month = function (s) {
    var R = s.era; if (R && R.w) { R.w.filter(function (w) { return s.t >= w.at; }).forEach(function (w) { X.settle(s, w); }); R.w = R.w.filter(function (w) { return s.t < w.at; }); }
    if (s.t % 3 !== 1 || s.sci.us.computing < T().from || R && R.t !== undefined && s.t - R.t < T().gap || s.crisis || CW.Events.busy(s) || s.decisions.length) return;
    var p = X.pick(s); if (!p) return; R = s.era = R || {}; R.t = s.t; R.k = R.k || {}; R.k[p.k] = s.t; R.c = R.c || {}; R.c[p.k + '|' + p.id] = s.t; CW.Events.queue(s, p.k, { cid: p.id });
  };
  // Yeni konu masadayken aciliyeti olmayan ülke talepleri gelmez: yıllık dosya sayısı artmaz
  X.holds = function (s) { var R = s.era; return !!R && R.t !== undefined && s.t > R.t && s.t - R.t <= T().hold; };
  var later = function (s, k, id, m, x) { var R = s.era = s.era || {}; R.w = (R.w || []).concat([Object.assign({ k: k, id: id, at: s.t + m }, x)]); };
  X.settle = function (s, w) {
    var c = s.countries[w.id]; if (w.id !== 'SU' && (!c || !c.alive)) return; var ok = roll(s, w.k + w.id) < w.p, nm = w.id === 'SU' ? '' : c.name;
    if (w.k === 'nuke') {
      if (ok) { CW.hist(s, nm + ' nükleer silah programından vazgeçti.', 2, 'diplomacy'); CW.note(s, 'world', nm + ' nükleer silahtan vazgeçti', w.why, 'country:' + w.id); if (w.give) s.culture.prestige += 3; return; }
      c.flags = c.flags || {}; c.flags.nuke = s.t; c.mil *= 1.05; CW.tens(s, 5); CW.hist(s, nm + ' nükleer silah denedi.', 3, 'world'); CW.note(s, 'world', nm + ' nükleer silah denedi', w.why + ' Komşuları tedirgin, dünya gerilimi arttı.', 'country:' + w.id, true);
    } else if (w.k === 'austerity') { if (ok) { c.g = (c.g || 0) + 0.01; stab(c, 0.05); CW.note(s, 'world', nm + ' borcunu ödemeye başladı', 'Kemer sıkma tuttu; ekonomisi toparlanıyor.', 'country:' + w.id); s.econ.reserves += w.v; } else { stab(c, -0.08); add(s, w.id, -8); CW.note(s, 'world', CW.ek(nm, 'de') + ' kemer sıkma sokağı karıştırdı', 'Halk zamların sorumlusu olarak Moskova\'yı görüyor.', 'country:' + w.id, true); } }
    else if (w.k === 'split') { if (ok) { stab(c, 0.12); CW.note(s, 'world', nm + ' bütünlüğünü korudu', w.why, 'country:' + w.id); } else { var N = breakUp(s, w.id, w.side || 0); if (N) CW.note(s, 'world', nm + ' bölündü: ' + N.name, w.why + ' Çaba yetmedi.', 'country:' + w.id, true); } }
  };
  var dead = [{ t: 'Dosyayı kapat', now: 'Konunun geçerliliği kalmadı.', eff: function () { } }];
  var def = function (id, cat, title, text, opts) { CW.Events.DEFS[id] = { id: id, cat: cat, critical: false, repeat: true, defIdx: 0, title: 'Dönemin konusu', titleFn: function (s, x) { var c = s.countries[x.cid]; return title(s, c ? c.name : ''); }, cond: function () { return false; }, text: function (s, x) { var c = s.countries[x.cid]; return x.cid !== 'SU' && (!c || !c.alive) ? 'Konunun geçerliliği kalmadı.' : text(s, c, x.cid); }, opts: function (s, x) { var c = s.countries[x.cid]; return x.cid !== 'SU' && (!c || !c.alive || !s.rel[x.cid]) ? dead : opts(s, c, x.cid); } }; };

  def('era_debt', 'economy', function (s, n) { return n + ' borcunu ödeyemiyor'; },
    function (s, c, id) { return c.name + ' bize olan borcunun taksitini ödeyemiyor. Kalan borç yaklaşık ' + L.usd(owe(s, id)) + '. Büyümesi yılda ' + CW.pct(c.g || 0) + ', yönetimi ' + (c.stab < 0.4 ? 'sarsıntıda' : c.stab < 0.6 ? 'kırılgan' : 'sağlam') + '. Washington da yeni kredi önerebilir.'; },
    function (s, c, id) {
      var v = owe(s, id), n = Math.round(v * 0.35 / 10) * 10, p = CW.clamp(c.stab * 0.9 + tr(s, id) / 400, 0.1, 0.9);
      return [
        { t: 'Borcu ertele', now: 'Bu yılın ' + L.usd(v * 0.1) + ' taksiti gelmez, döviz o kadar azalır; güven +4.', later: 'Ülke zaman kazanır ama ekonomisi düzelmezse aynı sıkıntı yıllar sonra yinelenir.', eff: function (s2) { pay(s2, Math.min(s2.econ.reserves, v * 0.1)); add(s2, id, 4); } },
        { t: 'Yeni krediyle ayakta tut (' + L.usd(n) + ')', ok: function (s2) { return broke(s2, n); }, now: 'Güven +10, bağlılık +6, yönetim güçlenir.', later: 'Para geri dönmeyebilir; ekonomisi düzelmezse aynı sıkıntı yıllar sonra yinelenir.', eff: function (s2) { var x = s2.countries[id]; pay(s2, n); add(s2, id, 10); x.dep = CW.clamp((x.dep || 0) + 6, 0, 100); stab(x, 0.08); fac(s2, { techno: -2 }); } },
        { t: 'Kemer sıkma şartı koş', now: 'Tutma ihtimali ' + pc(p) + '; güven −3.', later: 'Tutarsa iki yılda ' + L.usd(v * 0.4) + ' geri gelir ve ülke büyür. Tutmazsa sokak karışır, güven −8.', eff: function (s2) { add(s2, id, -3); later(s2, 'austerity', id, 24, { p: p, v: v * 0.4 }); } },
        { t: 'Borca karşılık liman ve maden hissesi al', now: 'Kasaya ' + L.usd(v * 0.5) + ' girer; güven −14, yönetim zayıflar.', later: 'Ülke bunu unutmaz; yeni bir güç ya da Washington daha kolay yaklaşır.', eff: function (s2) { s2.econ.reserves += v * 0.5; add(s2, id, -14); stab(s2.countries[id], -0.04); CW.remember(s2, id, 'SU', 'snub', -10, 'Moskova borca karşılık tesislerimizi aldı'); } },
        { t: 'Batı kredisine gitmesine izin ver', now: 'Para harcanmaz; ülkenin Washington\'a güveni +12, bize bağlılığı −8.', later: 'Ekonomisi toparlanır, bize ihtiyacı azalır.', eff: function (s2) { var x = s2.countries[id]; s2.rel[id].USA.trust = Math.min(100, s2.rel[id].USA.trust + 12); x.dep = Math.max(0, (x.dep || 0) - 8); stab(x, 0.05); us(s2, 2); } }
      ];
    });
  def('era_nuke', 'diplomacy', function (s, n) { return n + ' nükleer silah peşinde'; },
    function (s, c, id) { var f = foe(s, id); return 'İstihbarat, ' + CW.ek(c.name, 'in') + ' gizli bir nükleer program yürüttüğünü bildiriyor. ' + (f ? 'Gerekçesi ' + CW.cname(s, f) + ' ile düşmanlığı. ' : '') + 'Program birkaç yılda sonuç verebilir; bölgede başka ülkeler de aynı yola girebilir.'; },
    function (s, c, id) {
      var a = X.stopP(s, id, 'us'), b = X.stopP(s, id, 'su'), cost = 400;
      return [
        { t: 'Washington ile birlikte baskı yap', now: 'Vazgeçme ihtimali ' + pc(a) + '; ABD\'nin güveni +5, ülkenin güveni −8.', later: 'Sonuç üç yılda belli olur. Washington ile aramız iyiyse daha çok tutar.', eff: function (s2) { us(s2, 5); add(s2, id, -8); fac(s2, { hard: -2 }); later(s2, 'nuke', id, 36, { p: a, give: 1, why: 'Moskova ile Washington birlikte baskı yaptı.' }); } },
        { t: 'Güvenlik güvencesi ver (' + L.usd(cost) + ')', ok: function (s2) { return broke(s2, cost) || (tr(s2, id) < 0 ? 'Yönetim Moskova\'ya güvenmiyor' : null); }, now: 'Vazgeçme ihtimali ' + pc(Math.min(0.92, b + 0.25)) + '; güven +8. Rakibi bunu düşmanlık sayar.', later: 'Bize güvenen ülkede en etkili yol; güvenmeyende yararsız.', eff: function (s2) { var f = foe(s2, id); pay(s2, cost); add(s2, id, 8); if (f && s2.rel[f]) add(s2, f, -10); later(s2, 'nuke', id, 36, { p: Math.min(0.92, b + 0.25), give: 1, why: 'Moskova\'nın güvenlik güvencesi yeterli bulundu ya da bulunmadı.' }); } },
        { t: 'Teknolojiyi paylaş, denetimi elinde tut', ok: function (s2) { return NEAR.indexOf(s2.countries[id].suStatus) < 0 ? 'Yalnız ortak ülkeyle yapılır' : null; }, now: 'Güven +18, bağlılık +10; gerilim +6, ABD\'nin güveni −10.', later: 'Ülke kesinlikle silah edinir; blokumuzun içinde ikinci bir nükleer güç doğar.', eff: function (s2) { var x = s2.countries[id]; add(s2, id, 18); x.dep = CW.clamp((x.dep || 0) + 10, 0, 100); us(s2, -10); CW.tens(s2, 6); fac(s2, { mil: 3, reform: -3 }); later(s2, 'nuke', id, 24, { p: 0, why: 'Sovyet teknolojisiyle hazırlandı.' }); } },
        { t: 'Karışma', now: 'Bugün bedeli yok.', later: 'Vazgeçme ihtimali ' + pc(0.15) + '. Denerse gerilim +5 ve ordusu güçlenir.', eff: function (s2) { later(s2, 'nuke', id, 36, { p: 0.15, why: 'Büyük güçler programı durdurmaya çalışmadı.' }); } }
      ];
    });
  def('era_air', 'politics', function () { return 'Gökten gelen yayın: uydu ve bilgisayar ağları'; },
    function (s) { return 'Çanak antenler ve kişisel bilgisayarlar yayılıyor. Yabancı yayın artık şehirlerin büyük bölümüne ulaşıyor (etkisi ' + CW.fmt((s.info || {}).eff * 100) + '/100). Gençler kendi raflarını Batı\'nınkiyle karşılaştırıyor; işletmeler ise aynı ağların üretimi hızlandıracağını söylüyor.'; },
    function (s) {
      var c = 0.004 * s.econ.gdp * s.econ.P, full = s.econ.shortage < 0.1;
      return [
        { t: 'Kendi kanallarını kur (' + L.rub(c) + ')', now: 'Sovyet kültürünün çekiciliği +3, aydın hoşnutsuzluğu −2.', later: 'Raflar boşsa inandırıcı olmaz' + (full ? '.' : ': bugün etkisinin yarısı kalır.'), eff: function (s2) { var k = s2.econ.shortage < 0.1 ? 1 : 0.5; E.addDomestic(s2, c, 'Uydu yayını yatırımı', 60); s2.culture.soft += 3 * k; s2.dissent = Math.max(0, (s2.dissent || 0) - 2 * k); } },
        { t: 'Serbest bırak, denetimi gevşet', now: 'Bilgisayar birikimi +%4, reformcular memnun; sertlik yanlıları ve güvenlik kızgın.', later: full ? 'Raflar dolu olduğu için karşılaştırma bizi az yıpratır.' : 'Raflar boşken karşılaştırma ağırdır: aydın hoşnutsuzluğu +8.', eff: function (s2) { s2.econ.digital = Math.min(1, (s2.econ.digital || 0) + 0.04); s2.dissent = (s2.dissent || 0) + (s2.econ.shortage < 0.1 ? 2 : 8); s2.culture.cred = Math.min(1, (s2.culture.cred || 0) + 0.03); if (s2.info) s2.info.jam = false; fac(s2, { reform: 5, techno: 2, hard: -4, sec: -4 }); } },
        { t: 'Yalnız işletmelere ve bilime izin ver', now: 'Bilgisayar birikimi +%2; kimse tam memnun olmaz.', later: 'Aydın hoşnutsuzluğu +3; sızıntı zamanla artar.', eff: function (s2) { s2.econ.digital = Math.min(1, (s2.econ.digital || 0) + 0.02); s2.dissent = (s2.dissent || 0) + 3; fac(s2, { techno: 2, reform: -1 }); } },
        { t: 'Yayını boz, antenleri topla', now: 'Aydın hoşnutsuzluğu −4 (korku), güvenlik memnun; dünyada itibar −3.', later: 'Bilgisayar birikimi −%4: üretim teknolojisi geride kalır.', eff: function (s2) { s2.dissent = Math.max(0, (s2.dissent || 0) - 4); s2.culture.prestige -= 3; s2.econ.digital = Math.max(0, (s2.econ.digital || 0) - 0.04); if (s2.info) s2.info.jam = true; fac(s2, { sec: 4, hard: 3, reform: -5 }); } }
      ];
    });
  var shock = function (s, v) { Object.values(s.reps).forEach(function (r) { if (r.status === 'member') r.shock = (r.shock || 0) + v; }); };
  def('era_old', 'economy', function () { return 'Yaşlanan nüfus ve emeklilik yükü'; },
    function (s) { return 'Doğumlar azaldı, insanlar daha uzun yaşıyor. Emekli sayısı çalışanlardan hızlı artıyor; emeklilik kurumu birkaç yıl içinde açık verecek. Bütçe dengesi yılda ' + CW.sgn((s.econ.budget || {}).bal || 0, 1) + ' milyar ₽.'; },
    function (s) {
      var g = s.econ.gdp * s.econ.P, c = 0.01 * g, up = 0.006, rich = s.satisfaction >= 55;
      return [
        { t: 'Emekliliği bütçeden karşıla (sosyal harcama +' + CW.fmt(up * 100, 1) + ' puan)', now: 'Halk memnun kalır; bütçe gideri yılda ' + L.rub(up * g) + ' artar.', later: 'Bütçe açık veriyorsa borç büyür.', eff: function (s2) { s2.econ.policy.social = Math.min(0.2, s2.econ.policy.social + up); shock(s2, 2); E.computeBudget(s2); } },
        { t: 'Emeklilik yaşını yükselt', now: 'Üretim kalıcı olarak +%1,2; memnuniyet −' + (rich ? 4 : 7) + (rich ? '' : ' (halk zaten hoşnutsuz)') + '.', later: 'Bütçe rahatlar; parti desteği −3.', eff: function (s2) { s2.econ.tfp *= 1.012; shock(s2, s2.satisfaction >= 55 ? -4 : -7); s2.partySupport = Math.max(0, s2.partySupport - 3); fac(s2, { techno: 3, appar: -3 }); } },
        { t: 'Aileye destek: konut ve kreş (' + L.rub(c) + ')', now: 'Bedel borçla ödenir; memnuniyet +3.', later: 'Nüfus yavaş toparlanır: +1,5 milyon kişi.', eff: function (s2) { E.addDomestic(s2, c, 'Aile ve konut desteği', 120); shock(s2, 3); Object.values(s2.reps).forEach(function (r) { if (r.status === 'member' && !r.econ) r.pop *= 1.006; }); fac(s2, { reform: 1 }); } },
        { t: 'Orta Asya\'dan sanayi bölgelerine iş göçü', now: 'Üretim +%0,8; para gerekmez.', later: 'Rus bölgelerinde nüfus artar; Orta Asya\'da ve Kafkasya\'da ulusal hareket +3, güven −2.', eff: function (s2) { s2.econ.tfp *= 1.008; Object.values(s2.reps).forEach(function (r) { if (r.status !== 'member') return; if (/Müslüman/.test(r.culture)) { r.nat = Math.min(100, r.nat + 3); r.trust = Math.max(0, r.trust - 2); r.pop *= 0.99; } else if (/^R_(URA|WSB|ESB|MOS)$/.test(r.id)) r.pop *= 1.01; }); fac(s2, { nat: -3 }); } }
      ];
    });
  def('era_split', 'diplomacy', function (s, n) { return n + ' bölünmenin eşiğinde'; },
    function (s, c, id) { var p = part(s, id); return c.name + ' yönetimi ülkeyi bir arada tutamıyor. ' + (p ? CW.Land.name(s, p) + ' kendi yönetimini kurmak istiyor. ' : '') + 'Komşular, Washington ve Pekin kimin yanında duracağımızı bekliyor.'; },
    function (s, c, id) {
      var own = NEAR.indexOf(c.suStatus) >= 0, v = Math.round(CW.clamp(c.gdp * 8, 80, 900) / 10) * 10, a = CW.clamp(0.45 + c.stab * 0.5 + tr(s, id) / 400, 0.1, 0.9), m = CW.clamp(0.35 + s.rel.USA.SU.trust / 200 + tr(s, id) / 300 + s.culture.cred * 0.2, 0.1, 0.85);
      return [
        { t: 'Arabuluculuk yap: özerklik ve ortak yönetim', now: 'Ülkenin bütün kalma ihtimali ' + pc(m) + '; itibar +2.', later: 'Sonuç iki yılda belli olur. Washington ile aramız iyiyse daha çok tutar.', eff: function (s2) { s2.culture.prestige += 2; later(s2, 'split', id, 24, { p: m, why: 'Moskova\'nın arabuluculuğuyla özerklik görüşüldü.' }); } },
        { t: 'Merkezî yönetime silah ve para ver (' + L.usd(v) + ')', ok: function (s2) { return broke(s2, v); }, now: 'Bütün kalma ihtimali ' + pc(a) + '; yönetimin güveni +12, gerilim +2.', later: 'Tutmazsa kurulan yeni devlet bize düşman doğar.', eff: function (s2) { pay(s2, v); add(s2, id, 12); CW.tens(s2, 2); later(s2, 'split', id, 24, { p: a, side: -1, why: 'Moskova merkezî yönetimi destekledi.' }); } },
        { t: 'Ayrılan tarafı tanı', ok: function (s2) { return part(s2, id) ? null : 'Ayrılabilecek bir bölge kalmadı'; }, now: 'Ülke hemen bölünür; yeni devletin bize güveni 40, eski yönetiminki ' + (own ? '−35' : '−25') + '.', later: 'Gerilim +4; bölünmekten korkan başka ülkeler bizden çekinir (itibar −3).', eff: function (s2) { breakUp(s2, id, 1); add(s2, id, own ? -35 : -25); CW.tens(s2, 4); s2.culture.prestige -= 3; } },
        { t: 'Uzak dur', now: 'Para harcanmaz.', later: 'Bütün kalma ihtimali ' + pc(CW.clamp(c.stab, 0.1, 0.6)) + (own ? '; ortağımız yalnız bırakıldığını düşünür (güven −8).' : '.'), eff: function (s2) { if (own) add(s2, id, -8); later(s2, 'split', id, 24, { p: CW.clamp(c.stab, 0.1, 0.6), why: 'Büyük güçler karışmadı.' }); } }
      ];
    });
})();
