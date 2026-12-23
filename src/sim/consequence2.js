// V0.10 Aşama 1: sonuç motorunun kalan zincirleri (CW.Conseq.KINDS'e eklenir): kalkınma paketi, savunma kesintisi,
// yalnız bırakılan ortak, Batı ile yakınlaşma, sol partilerin finansmanı. Kurallar consequence.js ile aynıdır; rastgelelik yok.
(function () {
  'use strict';
  var Q = CW.Conseq, h = Q.h, def = h.def, rem = h.rem, base = h.base, alive = h.alive;
  var TN = function () { return CW.TUNE.conseq; };
  var shock = function (s, m) { CW.Politics.factionShock(s, m); };
  var money = function (cost) { return function (s) { return s.econ.reserves >= cost ? null : 'Yetersiz döviz (' + cost + ' milyon $ gerekli)'; }; };
  var trust = function (s, id) { return s.rel[id] ? s.rel[id].SU.trust : 0; };
  var FRIEND = { satellite: 1, dependent: 1, ally: 1, strategic: 1 };
  var suWar = function (s) { return s.wars.some(function (w) { return w.active && (w.suSide || w.a.indexOf('SU') >= 0 || w.b.indexOf('SU') >= 0); }); };

  // ---------- Büyük kalkınma paketi: bağımlılık + yönetim değişikliği ----------
  Q.KINDS.bigPack = {
    ev: 'cq_pack', name: 'Büyük kalkınma paketi',
    can: function (s, cid) { return alive(s, cid) && !!s.rel[cid]; },
    init: function (s, x) { var c = s.countries[x.c]; x.gov = c.gov; x.ldr = c.leader || ''; x.amt = x.amt || 200; },
    dead: function (s, x) { return !alive(s, x.c) ? 'ülke artık yok' : ['soviet', 'annexed', 'satellite'].indexOf(s.countries[x.c].suStatus) >= 0 ? 'ülke Sovyet blokunun parçası oldu' : null; },
    due: function (s, x) { var c = s.countries[x.c]; return (c.gov !== x.gov || (c.leader || '') !== x.ldr) && (c.dep || 0) >= TN().packDep; },
    owe: 'Fabrikalar ve limanlar Sovyet kredisiyle kuruldu.',
    remembers: 'Yönetim desteği hatırlıyor; muhalefet ise yabancı mülkiyetten söz ediyor.',
    watch: function (s, x) { var c = s.countries[x.c]; return (c.dep || 0) >= TN().packDep ? 'Ekonomi Moskova\'ya bağımlı hâle geldi: yönetim değişirse tesislerin ve borcun geleceği masaya gelir.' : 'Bağımlılık arttıkça bir yönetim değişikliği tesisleri ve borcu tartışmaya açar.'; }
  };
  def({ id: 'cq_pack', cat: 'diplomacy', critical: false, defIdx: 1, title: 'Yeni yönetim Sovyet tesislerini tartışmaya açtı',
    text: function (s, x) { var c = s.countries[x.cid]; return CW.year(x.from) + ' yılındaki kalkınma paketiyle ' + CW.ek(c.name, 'de') + ' fabrikalar, limanlar ve santraller kurmuştuk. Yönetim değişti; yeni kadro borcun ertelenmesini istiyor ve tesislerin kime ait olduğunu soruyor. ' + (trust(s, c.id) >= TN().packTrust ? 'Moskova\'ya hâlâ güveniyorlar; pazarlık dostça.' : 'Moskova\'ya güven zayıf: ısrar edilirse kamulaştırma gündemde.'); },
    opts: function (s, x) {
      var c = s.countries[x.cid], amt = x.amt || 200, cost = Math.round(amt * 0.4 / 10) * 10, back = Math.round(amt * 0.25 / 10) * 10, safe = trust(s, c.id) >= TN().packTrust;
      return [
        { t: 'Borcu ertele, projeleri yeni kaynakla sürdür (' + cost + ' milyon $)', now: 'Güven ve bağımlılık artar.', later: Q.spent(s, 'bigPack', c.id) ? 'Hesap kapanır; bağımlılık ülkenin iç siyasetinde tartışılmayı sürdürür.' : 'Bir sonraki yönetim değişikliğinde aynı masa daha büyük bir borçla kurulur.', ok: money(cost),
          eff: function (s2) { s2.econ.reserves -= cost; c.dep = (c.dep || 0) + 5; c.gdp *= 1.004; rem(s2, c.id, 'aid', 7, 'Moskova borcu erteledi'); Q.add(s2, 'bigPack', c.id, { lvl: x.lvl + 1, amt: amt + cost }); CW.hist(s2, CW.ek(c.name, 'in') + ' kalkınma borcu ertelendi.', 1, 'diplomacy'); } },
        { t: 'Tesisleri ortak mülkiyete devret', now: 'Bağımlılık azalır, ilişki eşitlenir; teknokratlar kayıptan yakınır.', later: 'Hesap kapanır: baskıya değil çıkara dayanan daha sağlam bir ortaklık.',
          eff: function (s2) { c.dep = Math.max(0, (c.dep || 0) - 12); base(c, 8); rem(s2, c.id, 'treaty', 8, 'Moskova tesisleri ortak mülkiyete devretti'); s2.culture.soft += 1.5; shock(s2, { techno: -3, reform: 2 }); CW.hist(s2, CW.ek(c.name, 'deki') + ' Sovyet yapımı tesisler ortak mülkiyete geçti.', 2, 'diplomacy'); } },
        safe ? { t: 'Sözleşmede ısrar et: borç ödensin (' + back + ' milyon $)', now: 'Döviz gelir; güven azalır.', later: 'Yönetim yeni bir büyük pakete daha mesafeli yaklaşır.',
          eff: function (s2) { s2.econ.reserves += back; rem(s2, c.id, 'snub', -7, 'Moskova borcu tahsil etti'); base(c, -4); } }
          : { t: 'Sözleşmede ısrar et', danger: true, now: 'Güven zayıf: ülke tesisleri kamulaştırır, para geri gelmez. Sertlik yanlıları kararlılığı destekler.', later: 'Batı sermayesi boşalan yeri doldurabilir.',
          eff: function (s2) { c.dep = Math.max(0, (c.dep || 0) - 20); rem(s2, c.id, 'threat', -9, 'Moskova borç için baskı yaptı'); if (s2.rel[c.id]) s2.rel[c.id].USA.trust = CW.clamp(s2.rel[c.id].USA.trust + 6, -100, 100); shock(s2, { hard: 2, techno: -3 }); CW.hist(s2, c.name + ' Sovyet yatırımlarını kamulaştırdı.', 2, 'diplomacy'); } }
      ];
    } });

  // ---------- Savunmayı sert kesmek: ordunun hafızası + dış gerilim ----------
  // Sayaç: oyuncunun belirlediği en yüksek savunma payı (flags.defRef). Kademeli kesintiler de birikir.
  Q.defense = function (s, before, after) {
    var f = s.flags; if (f.defRef === undefined) f.defRef = before;
    f.defRef = Math.max(f.defRef, after);
    if (f.defRef - after >= TN().milCut - 1e-9) { var x = Q.add(s, 'milCut', 'SU', { ref: f.defRef }); if (x) x.ref = Math.max(x.ref, f.defRef); }
  };
  Q.KINDS.milCut = {
    ev: 'cq_mil_cut', name: 'Savunma kesintisi',
    can: function () { return true; },
    init: function (s, x) { x.ref = x.ref || s.flags.defRef || s.econ.policy.defense; },
    dead: function (s, x) { return s.econ.policy.defense >= x.ref - TN().milCut * 0.4 ? 'savunma payı geri verildi' : null; },
    due: function (s) { return (!!s.crisis || s.tension >= TN().milTension || suWar(s)) && s.factions.mil.app < TN().milMood; },
    owe: 'Ordunun payı kesildi; kaynak sivil ekonomiye aktarıldı.',
    remembers: 'Generaller hangi programların iptal edildiğini ve kimin imzaladığını unutmadı.',
    watch: function (s, x) { return 'Savunma payı %' + CW.fmt(x.ref * 100, 1) + ' → %' + CW.fmt(s.econ.policy.defense * 100, 1) + '. Dış gerilim yükselirse generaller kesintinin hesabını sorar.'; }
  };
  def({ id: 'cq_mil_cut', cat: 'politics', critical: false, defIdx: 2, title: 'Generaller savunma kesintisinin hesabını soruyor',
    text: function (s) { var hd = s.chars[s.inst.defense.head]; return 'Dış gerilim yükselirken Genelkurmay, yıllar önceki savunma kesintisini Prezidyum\'a taşıdı: birlikler eksik, silahlar eski. ' + (hd ? hd.name + ' ve komutanlar' : 'Komutanlar') + ' kaynağın geri verilmesini istiyor; sivil bakanlıklar ise tüketim ve yatırımın zarar göreceğini söylüyor.'; },
    opts: function (s, x) {
      var ref = x.ref || s.econ.policy.defense, to = CW.round(Math.min(0.3, s.econ.policy.defense + Math.max(0.01, (ref - s.econ.policy.defense) * 0.6)), 4), cost = Math.round(CW.clamp(s.econ.gdp * 1.5, 300, 1500) / 50) * 50, b = CW.Politics.bestFor(s, 'defense'), hd = s.chars[s.inst.defense.head];
      return [
        { t: 'Kesintinin büyük bölümünü geri ver (savunma payı %' + CW.fmt(to * 100, 1) + ')', now: 'Ordu yatışır; bütçede sivil harcamaya kalan pay azalır.', later: 'Hesap kapanır. Generaller baskının işe yaradığını öğrenir.',
          eff: function (s2) { s2.econ.policy.defense = to; s2.flags.defRef = to; shock(s2, { mil: 9, techno: -3, reform: -2 }); CW.Economy.computeBudget(s2); CW.hist(s2, 'Savunma bütçesindeki kesintinin büyük bölümü geri alındı.', 2, 'politics'); } },
        { t: 'Sayı yerine nitelik: modernizasyon programı (' + cost + ' milyon $)', now: 'Ordu kısmen, teknokratlar belirgin memnun olur; savunma teknolojisi ilerler.', later: 'Daha küçük ama modern bir ordu yeni denge olur; hesap kapanır.', ok: money(cost),
          eff: function (s2) { s2.econ.reserves -= cost; s2.flags.defRef = s2.econ.policy.defense; s2.sci.lvl.defense = CW.round(s2.sci.lvl.defense + 0.04, 4); shock(s2, { mil: 5, techno: 4 }); CW.hist(s2, 'Orduda nitelik öncelikli modernizasyon programı başladı.', 2, 'politics'); } },
        { t: 'Kararın arkasında dur', now: 'Sivil ekonomi korunur; ordu ağır biçimde kırılır, liderlik gücünüz azalır.', later: 'Ordu, Prezidyum\'daki rakiplerinize daha kolay destek verir.',
          eff: function (s2) { s2.flags.defRef = s2.econ.policy.defense; shock(s2, { mil: -9, reform: 3, techno: 2 }); s2.power = Math.max(0, s2.power - 3); Object.keys(s2.chars).forEach(function (k) { var c = s2.chars[k]; if (c.alive && c.faction === 'mil') c.grudge = (c.grudge || 0) - 6; }); } },
        { t: 'Savunma bakanını değiştir' + (b ? ': ' + b.name : ''), danger: true, now: 'Muhalefetin sözcüsü gider; ordu öfkelenir.', later: 'Görevden alınan komutanın yakınları kırgınlığı unutmaz.', ok: function (s2) { return !hd || hd.id === s2.leaderId || !b ? 'Görevden alınacak bir bakan yok' : s2.power < 45 ? 'Liderlik gücü en az 45 olmalı' : CW.Politics.appointWhy(s2, 'defense'); },
          eff: function (s2) { s2.flags.defRef = s2.econ.policy.defense; CW.Politics.appoint(s2, 'defense', b.id); shock(s2, { mil: -4 }); } }
      ];
    } });

  // ---------- Yalnız bırakılan ortak: güvensizlik öteki müttefiklere yayılır ----------
  Q.shaky = function (s, not) {
    return Object.keys(s.rel).filter(function (id) { var c = s.countries[id], r = s.rel[id]; return id !== not && c && c.alive && id !== 'USA' && FRIEND[c.suStatus] && r.SU.trust < TN().shakyTrust && (r.USA.threat >= TN().shakyThreat || CW.World.atWar(s, id)); })
      .sort(function (a, b) { return trust(s, a) - trust(s, b) || (a < b ? -1 : 1); })[0] || null;
  };
  Q.KINDS.abandon = {
    ev: 'cq_abandon', name: 'Yalnız bırakılan ortak',
    can: function (s, cid) { var c = s.countries[cid]; return alive(s, cid) && !!s.rel[cid] && (!!FRIEND[c.suStatus] || c.suStatus === 'econ' || c.gov === 'communist'); },
    init: function (s, x) { x.ref = CW.round(trust(s, x.c), 1); },
    dead: function (s, x) { return !alive(s, x.c) ? 'ülke artık yok' : trust(s, x.c) >= Math.max(TN().shakyTrust, x.ref + 10) ? 'güven onarıldı' : null; },
    due: function (s, x) { return s.t > x.t && !!Q.shaky(s, x.c); },
    ctx: function (s, x) { return { by: Q.shaky(s, x.c) }; },
    owe: 'Moskova bekleneni yapmadı; ortak kendi başının çaresine baktı.',
    remembers: 'Verilen sözün zor günde tutulmadığını hatırlıyor.',
    watch: function () { return 'Kendini tehdit altında gören başka bir müttefik aynı soruyu sorabilir: "Sıra bize gelirse Moskova gelir mi?" Güven onarılırsa hesap kapanır.'; }
  };
  def({ id: 'cq_abandon', cat: 'diplomacy', critical: false, defIdx: 2, title: 'Müttefikler Moskova\'nın sözünü sorguluyor',
    text: function (s, x) { return CW.year(x.from) + ' yılında ' + CW.cname(s, x.cid) + ' Moskova\'dan beklediği desteği bulamamıştı. Şimdi ' + CW.cname(s, x.by) + ', kendini tehdit altında hissederek aynı soruyu açıkça soruyor: sıra bize gelirse Moskova gelir mi? Washington bu tereddüdü izliyor.'; },
    opts: function (s, x) {
      var b = s.countries[x.by] || s.countries[x.cid], cost = Math.round(CW.clamp(150 + b.gdp * 6, 150, 1200) / 10) * 10;
      return [
        { t: CW.ek(b.name, 'e') + ' açık güvenlik sözü ver', now: 'Müttefiklerin güveni artar, ordu memnun olur; gerilim ve askerî yük yükselir.', later: 'Söz bağlayıcıdır: bir sonraki krizde geri durmak çok daha pahalıya gelir.',
          eff: function (s2) { rem(s2, b.id, 'treaty', 11, 'Moskova açık güvenlik sözü verdi'); rem(s2, x.cid, 'visit', 5, 'Moskova müttefiklerini güvenceye aldı'); CW.tens(s2, 4); s2.milExtra = (s2.milExtra || 0) + 0.5; shock(s2, { mil: 3 }); CW.hist(s2, 'Moskova ' + CW.ek(b.name, 'e') + ' açık güvenlik sözü verdi.', 2, 'diplomacy'); } },
        { t: 'Sözü değil kaynağı artır: savunma ve ekonomi paketi (' + cost + ' milyon $)', now: 'Tereddüt eden ülke yatışır; gerilim yükselmez.', later: 'Güven satın alınmış olur; öteki ortaklar da pay bekler.', ok: money(cost),
          eff: function (s2) { s2.econ.reserves -= cost; b.dep = (b.dep || 0) + 4; b.mil *= 1.03; rem(s2, b.id, 'aid', 7, 'Moskova savunma ve ekonomi paketi verdi'); } },
        { t: 'Yanıt verme', now: 'Kaynak ve gerilim korunur; ' + b.name + ' Washington\'a yaklaşır, öteki müttefikler not eder.', later: 'ABD\'nin teklifleri bu başkentlerde karşılık bulur.',
          eff: function (s2) { base(b, -8); rem(s2, b.id, 'snub', -7, 'Moskova güvenlik sorumuzu yanıtsız bıraktı'); if (s2.rel[b.id]) s2.rel[b.id].USA.trust = CW.clamp(s2.rel[b.id].USA.trust + 8, -100, 100); Object.keys(s2.rel).forEach(function (id) { var c = s2.countries[id]; if (id !== b.id && c && c.alive && (c.suStatus === 'ally' || c.suStatus === 'strategic')) rem(s2, id, 'snub', -2, 'Moskova müttefiklerinin güvenlik kaygısını geçiştirdi'); }); } }
      ];
    } });

  // ---------- Batı ile hızlı yakınlaşma: ideolojik gerilim ----------
  Q.west = function (s) {
    var L = (s.flags.westSteps || []).filter(function (t) { return s.t - t < TN().westWindow; }); L.push(s.t); if (L.length > 12) L.shift(); s.flags.westSteps = L;
    if (L.length >= TN().westSteps) Q.add(s, 'westOpen', 'SU');
  };
  Q.westTreaty = function (s, t) { if (t.parties.indexOf('SU') >= 0 && !t.secret && t.parties.some(function (p) { return p === 'USA' || CW.isMember(s, 'NATO', p); })) Q.west(s); };
  Q.westV = function (s) { return s.power * 0.6 + s.partySupport * 0.4; };
  Q.KINDS.westOpen = {
    ev: 'cq_west', name: 'Batı ile hızlı yakınlaşma',
    can: function () { return true; }, init: function () { },
    dead: function (s) { return s.factions.hard.str < 0.045 ? 'ortodoks kanat partide etkisini yitirdi' : s.tension > 80 ? 'yakınlaşma sona erdi' : null; },
    due: function (s) { return s.factions.hard.app < TN().westHard; },
    owe: 'Kısa sürede Batı ile art arda anlaşmalar imzalandı.',
    remembers: 'Partinin ortodoks kanadı her imzayı bir ideolojik taviz olarak yazıyor.',
    watch: function (s) { return 'Ortodoks hizbin desteği ' + CW.fmt(s.factions.hard.app) + '/100; ' + CW.ek(TN().westHard, 'in') + ' altına inerse açık bir ideolojik meydan okuma gelir.'; }
  };
  def({ id: 'cq_west', cat: 'politics', critical: false, defIdx: 0, title: 'Ortodoks kanat Batı açılımına karşı çıkıyor',
    text: function () { return 'Batı ile art arda imzalanan anlaşmalar partinin ortodoks kanadını harekete geçirdi. Merkez Komitesi\'nde dağıtılan bir metin, yönetimi "sınıf mücadelesini diplomasiye kurban etmekle" suçluyor ve ideolojik bir hesaplaşma istiyor.'; },
    opts: function (s) {
      var win = Q.westV(s) >= TN().westWin;
      return [
        { t: 'İdeolojik denge: basında ve kültürde sert bir kampanya', now: 'Ortodoks kanat yatışır; reformcular ve Batı kamuoyu soğur.', later: 'Açılım sürer ama dışarıda inandırıcılığı azalır.',
          eff: function (s2) { shock(s2, { hard: 10, reform: -5 }); s2.culture.soft -= 2; if (s2.rel.USA) rem(s2, 'USA', 'snub', -3, 'Moskova\'da Batı karşıtı kampanya'); } },
        { t: 'Açılımı Merkez Komitesi\'nde savun', now: win ? 'Gücünüz ve parti desteğiniz yeterli: ortodoks kanat geriler, liderliğiniz güçlenir.' : 'Gücünüz ve parti desteğiniz yetersiz: oylama kaybedilir, liderliğiniz ağır yara alır.', later: win ? 'Açılım parti çizgisi olur; hesap kapanır.' : 'Yenilgi rakiplerinizi cesaretlendirir.',
          eff: function (s2) { if (Q.westV(s2) >= TN().westWin) { s2.factions.hard.str = Math.max(0.03, s2.factions.hard.str - 0.02); CW.Politics.normFac(s2); s2.power = Math.min(100, s2.power + 4); shock(s2, { reform: 5, hard: -4 }); CW.hist(s2, 'Merkez Komitesi Batı ile yakınlaşma çizgisini onayladı.', 2, 'politics'); } else { s2.power = Math.max(0, s2.power - 9); shock(s2, { hard: 6, appar: -4 }); CW.hist(s2, 'Merkez Komitesi\'nde Batı açılımına sert eleştiri: liderlik yara aldı.', 2, 'politics'); } } },
        { t: 'Açılımı yavaşlat', now: 'Parti rahatlar; Batılı ortaklar hayal kırıklığına uğrar.', later: 'Sayaç sıfırlanır; yeni bir yakınlaşma baştan başlar.',
          eff: function (s2) { s2.flags.westSteps = []; shock(s2, { hard: 7, appar: 2, reform: -3 }); ['USA', 'BRD', 'FRA', 'GBR', 'ITA'].forEach(function (id) { if (s2.rel[id]) rem(s2, id, 'snub', -4, 'Moskova yakınlaşmayı yavaşlattı'); }); } }
      ];
    } });

  // ---------- Sol partileri finanse etmek: ifşa ya da halk cephesi ----------
  Q.fundOn = function (s, id) { var p = s.kgb && s.kgb.prog && s.kgb.prog[id]; return !!(p && p.fund); };
  Q.KINDS.leftFund = {
    ev: 'cq_left', name: 'Sol partilere gizli finansman',
    can: function (s, cid) { var c = s.countries[cid]; return alive(s, cid) && !!s.rel[cid] && c.gov !== 'communist' && c.left !== undefined; },
    init: function (s, x) { x.left = CW.round(s.countries[x.c].left, 3); },
    dead: function (s, x) { return !alive(s, x.c) ? 'ülke artık yok' : s.countries[x.c].gov === 'communist' ? 'parti iktidara geldi' : !x.exp && !Q.fundOn(s, x.c) ? 'finansman iz bırakmadan sona erdi' : null; },
    due: function (s, x) { var c = s.countries[x.c]; return !!x.exp || (c.left >= x.left + TN().leftUp && !!c.cp && c.cp.org >= TN().leftOrg); },
    ctx: function (s, x) { return { exp: x.exp ? 1 : 0 }; },
    owe: 'KGB parti ve sendikalara gizlice para aktarıyor.',
    remembers: 'Parti yönetimi desteği biliyor; karşı istihbarat izini sürüyor.',
    watch: function () { return 'Parti yeterince güçlenirse bir halk cephesi fırsatı doğar. Finansman ortaya çıkarsa yasaklama dalgası gelir.'; }
  };
  Q.exposed = function (s, id, k) { if (k !== 'fund') return; var x = Q.find(s, 'leftFund', id); if (x) x.exp = 1; };
  def({ id: 'cq_left', cat: 'diplomacy', critical: false, defIdx: 0, title: 'Finanse ettiğimiz parti yol ayrımında',
    text: function (s, x) { var n = CW.cname(s, x.cid); return x.exp ? n + ' basını, Moskova\'nın sol partiye para aktardığını belgeleriyle yayımladı. Hükümet partinin kapatılmasını tartışıyor; sendikalar aranıyor. Parti yönetimi bizden bir işaret bekliyor.' : CW.ek(n, 'de') + ' desteklediğimiz parti artık küçük bir muhalefet değil. Sosyal demokratlar ortak bir "halk cephesi" öneriyor; karşılığında partinin Moskova\'dan bağımsız konuşmasını istiyorlar.'; },
    opts: function (s, x) {
      var c = s.countries[x.cid], cost = Math.round(CW.clamp(20 + Math.sqrt(c.gdp) * 12, 30, 300) / 10) * 10, dem = c.gov === 'democracy';
      var org = function (d) { if (c.cp) c.cp.org = CW.clamp(c.cp.org + d, 0, 1); }, left = function (d) { c.left = CW.clamp(c.left + d, 0.01, 0.95); };
      var stop = function (s2) { if (Q.fundOn(s2, c.id)) CW.KGB.stop(s2, c.id, 'fund', 'siyasi karar'); };
      if (x.exp) return [
        { t: 'Reddet ve ağı kapat', now: 'Hükümetle ilişki bir ölçüde onarılır; parti yalnız kalır ve küçülür.', later: 'Hesap kapanır, ama öteki partiler Moskova\'nın arkalarında durmadığını görür.',
          eff: function (s2) { stop(s2); left(-0.04); org(-0.1); rem(s2, c.id, 'visit', 5, 'Moskova ağını geri çekti'); shock(s2, { hard: -3 }); } },
        { t: 'Partinin yeraltına çekilmesine yardım et (' + cost + ' milyon $)', now: 'Örgüt korunur; ilişki daha da bozulur, gerilim artar.', later: 'Kadrolar sertleşir: parti küçülür ama kopmaz.', ok: money(cost),
          eff: function (s2) { s2.econ.reserves -= cost; left(-0.02); org(0.05); rem(s2, c.id, 'intervention', -8, 'Moskova yasaklanan partiye yardım etti'); CW.tens(s2, 2); shock(s2, { hard: 3, sec: 2 }); } },
        { t: 'Yasağa karşı uluslararası dayanışma kampanyası', now: 'Batı\'daki aydınlar ve sendikalar sahip çıkar; Washington şahinleri de güçlenir.', later: 'Parti mağduriyetten yeniden doğabilir.',
          eff: function (s2) { left(-0.01); s2.culture.soft += 1.5; s2.us.hawk = Math.min(0.9, s2.us.hawk + 0.02); rem(s2, c.id, 'snub', -4, 'Moskova iç işlerimize dair kampanya yürüttü'); } }
      ];
      return [
        { t: 'Halk cephesini destekle: parti kendi sesiyle konuşsun', now: dem ? 'Sol ittifak hükümeti etkiler; ülke Moskova\'ya daha açık olur. Sertlik yanlıları hoşnutsuz.' : 'Sol genişler, muhalefet birleşir; sertlik yanlıları hoşnutsuz.', later: 'Parti büyüdükçe Moskova\'dan bağımsızlaşır.',
          eff: function (s2) { stop(s2); left(0.04); org(-0.03); if (dem && c.demSide !== 'L') CW.Leaders.changeDemSide(s2, c, 'L'); base(c, 6); shock(s2, { reform: 4, hard: -5 }); s2.culture.soft += 1; CW.hist(s2, CW.ek(c.name, 'de') + ' halk cephesi kuruldu.', 2, 'diplomacy'); } },
        { t: 'Moskova çizgisinde ısrar et', now: 'Örgüt sıkılaşır, sertlik yanlıları memnun; ittifak fırsatı kaçar.', later: 'Parti disiplinli ama yalnız kalır; ifşa riski sürer.',
          eff: function (s2) { org(0.08); left(-0.01); shock(s2, { hard: 4, reform: -3 }); } },
        { t: 'Geri çekil: hükümetle ilişkiyi seç', now: 'Finansman biter; hükümetle güven artar, parti küçülür.', later: 'Hesap kapanır; sol hareket Moskova\'ya kırgın kalır.',
          eff: function (s2) { stop(s2); left(-0.03); org(-0.06); base(c, 5); rem(s2, c.id, 'visit', 6, 'Moskova iç işlerimizden çekildi'); shock(s2, { hard: -2 }); } }
      ];
    } });
})();
