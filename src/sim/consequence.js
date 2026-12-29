// V0.10 Aşama 1: sonuç motoru (CW.Conseq). Önemli oyuncu kararları bir "taahhüt" bırakır; taahhüdün koşulu her ay
// denetlenir ve koşul tutunca tek bir karar dosyası doğurur.
//  - Koşullar takvime değil duruma bağlıdır (halk havası, korkunun dağılması, Çin'in büyümesi).
//  - Her taahhüt en çok bir kez sonuç doğurur ya da söner; aynı türden taahhüt aynı ülkede üst üste açılmaz.
//  - Oyuncu kararı yoksa taahhüt oluşmaz. Denetim rastgelelik kullanmaz.
//  - Aynı anda en çok bir sonuç dosyası bekler.
// Durum: s.conseq = { list: [açık taahhütler], log: [kapananlar, en çok 40], fired: sayı }. Eski kayıtta kendiliğinden oluşur.
// Katsayılar CW.TUNE.conseq içindedir.
(function () {
  'use strict';
  var Q = CW.Conseq = {};
  var TN = function () { return CW.TUNE.conseq; };
  var def = function (d) { d.repeat = true; d.cond = function () { return false; }; CW.Events.DEFS[d.id] = d; };
  var alive = function (s, id) { return !!(s.countries[id] && s.countries[id].alive); };
  var rem = function (s, id, kind, mag, txt) { if (alive(s, id)) CW.remember(s, id, 'SU', kind, mag, txt); };
  var sat = function (s, id) { return CW.Powers.isSat(s, id) ? s.sats[id] : null; };
  var mood = function (S, d) { S.mood = CW.clamp(S.mood + d, 0, 100); };
  var others = function (s, id) { return CW.Powers.SATS.filter(function (k) { return k !== id && sat(s, k); }); };
  var allMood = function (s, id, d) { others(s, id).forEach(function (k) { mood(s.sats[k], d); }); };
  var coh = function (s, d) { var o = s.orgs.WARSAW && s.orgs.WARSAW.active ? s.orgs.WARSAW : s.orgs.COMECON; if (o && o.active) { o.cohOff = CW.clamp((o.cohOff || 0) + d, -0.4, 0.2); o.cohesion = CW.clamp(o.cohesion + d, 0, 1); } };
  var base = function (c, d) { c.relBase = c.relBase || {}; c.relBase.SU = CW.clamp((c.relBase.SU || 0) + d, -80, 60); };

  Q.h = { def: def, rem: rem, base: base, alive: alive, mood: mood, coh: coh, sat: sat, others: others, allMood: allMood }; // consequence2.js ve bloc.js kullanır
  // Aynı hesap aynı ülkede en çok TUNE.conseq.maxFire kez sonuç doğurur; sonra yeniden açılmaz
  Q.spent = function (s, kind, cid) { var n = s.conseq && s.conseq.cnt ? s.conseq.cnt[kind + '|' + cid] || 0 : 0; return n >= TN().maxFire; };

  Q.get = function (s) { if (!s.conseq || !Array.isArray(s.conseq.list)) s.conseq = { list: [], log: [], fired: 0 }; return s.conseq; };
  Q.find = function (s, kind, cid) { return ((s.conseq && s.conseq.list) || []).filter(function (x) { return x.k === kind && x.c === cid; })[0] || null; };

  // ---------- Taahhüt türleri ----------
  // init: başlangıç değerleri · step: aylık ilerleme (isteğe bağlı) · dead: sönme gerekçesi ya da null · due: koşul tuttu mu
  // owe / remembers / watch: ülke dosyasında gösterilen metinler
  Q.KINDS = {
    satAid: {
      ev: 'cq_sat_aid', name: 'Yardımla yatıştırılan kriz',
      init: function (s, x) { var S = s.sats && s.sats[x.c]; x.ref = S ? Math.round(S.mood) : 50; x.lt = S ? S.lt : 'hard'; },
      dead: function (s, x) { var S = sat(s, x.c); return !S ? 'ülke artık uydu değil' : S.lt !== 'hard' && S.lt !== x.lt ? 'ülke kendi yoluna girdi; yardıma bağımlılık azaldı' : null; },
      due: function (s, x) { var m = s.sats[x.c].mood; return m < x.ref - TN().aidFade && m < Math.max(x.ref - TN().aidDrop, TN().aidFloor); },
      owe: 'Moskova krizi parayla yatıştırdı; ertelenen reformlar yapılmadı.',
      remembers: 'Yönetim, sıkışınca Moskova\'nın ödediğini öğrendi.',
      watch: function () { return 'Halk havası yeniden bozulursa yeni bir yardım talebi gelir. Reform yolu açılırsa bu hesap kapanır.'; }
    },
    satCrush: {
      ev: 'cq_sat_crush', name: 'Güçle bastırılan hareket',
      init: function (s, x) { x.fear = x.hard ? 1 : TN().fearLocal; x.lead = s.leaderId; s.sats[x.c].lt = 'hard'; }, // zor kullanımı sert çizgiyi geri getirir
      // Korku; Moskova'da lider değişimi, basının açılması ve Batı yayınlarıyla dağılır.
      step: function (s, x) { x.fear = CW.round(Math.max(0, x.fear - Q.fearRate(s, x)), 4); },
      dead: function (s, x) { var S = sat(s, x.c); return !S ? 'ülke artık uydu değil' : S.lt !== 'hard' ? 'ülke reform yoluna girdi; eski yaralar siyasetle sarılıyor' : null; },
      due: function (s, x) { return x.fear <= 0 && s.sats[x.c].mood < TN().crushMood; },
      owe: 'Hareket zorla susturuldu; talepleri karşılanmadı.',
      remembers: 'Halk bastırılanları unutmadı; yeni kuşak bu hikâyeyle büyüyor.',
      watch: function (s, x) {
        var why = []; if (s.leaderId !== x.lead) why.push('Moskova\'da lider değişti'); if (s.laws.press >= 2) why.push('basın açılıyor'); if (CW.USPol && CW.USPol.flow(s) > TN().fearFlow) why.push('Batı yayınları ulaşıyor');
        return 'Korku düzeyi: ' + (x.fear > 0.66 ? 'yüksek' : x.fear > 0.33 ? 'azalıyor' : x.fear > 0 ? 'düşük' : 'dağıldı') + (why.length ? ' (' + why.join(', ') + ')' : '') + '. Korku dağılır ve hava kötü kalırsa hareket daha büyük döner.';
      }
    },
    chnRise: {
      ev: 'cq_chn_equal', name: 'Çin\'e sanayi ve teknoloji desteği',
      init: function (s, x) { x.ref = CW.round(s.countries.CHN.gdp, 2); },
      dead: function (s) { return !alive(s, 'CHN') || s.countries.CHN.gov !== 'communist' ? 'Pekin\'de yönetim değişti' : s.flags.sinoSplit ? 'ittifak koptu; verilen teknoloji artık rakibin elinde' : null; },
      due: function (s, x) { return s.countries.CHN.gdp >= x.ref * Q.chnNeed(s, x); },
      owe: 'Moskova Çin\'in sanayisini kendi teknolojisiyle kurdu.',
      remembers: 'Pekin desteği hatırlıyor, ama büyüdükçe küçük ortak sayılmak istemiyor.',
      watch: function (s, x) { return 'Çin ekonomisi desteğin başladığı günün ' + CW.fmt(s.countries.CHN.gdp / x.ref, 2) + ' katı; ' + CW.fmt(Q.chnNeed(s, x), 1) + ' katına yaklaştıkça Pekin eşitlik ister.'; }
    }
  };
  Q.fearRate = function (s, x) {
    var T = TN(), fl = CW.USPol ? CW.USPol.flow(s) : 0;
    return T.fearBase + (s.leaderId !== x.lead ? T.fearLeader : 0) + (s.laws.press >= 2 ? T.fearPress : 0) + Math.max(0, fl - T.fearFlow) * T.fearFlowK;
  };
  // Teknoloji aktarımı arttıkça Pekin'in eşitlik isteyeceği büyüme eşiği düşer; her sonuçtan sonra yeniden yükselir.
  Q.chnNeed = function (s, x) { var T = TN(); return Math.max(T.chnMin, T.chnGrow - T.chnGift * Math.max(0, (s.countries.CHN.techGift || 1) - 1)) + (x.lvl - 1) * T.chnLvl; };

  // ---------- Taahhüt açma / kapama ----------
  Q.add = function (s, kind, cid, o) {
    var K = Q.KINDS[kind]; if (!K || !alive(s, cid)) return null;
    if (K.can ? !K.can(s, cid) : kind === 'chnRise' ? s.flags.chnEqualPact !== undefined : !(s.sats && s.sats[cid])) return null; // kabul edilmiş eşitlik yeniden talep edilmez
    if (CW.Alliance) CW.Alliance.event(s, kind); // V0.10: Prezidyum üyeleri kararı hatırlar
    if (Q.spent(s, kind, cid)) return null;
    var S = Q.get(s), old = Q.find(s, kind, cid); if (old) { if (o && o.hard && !old.hard) { old.hard = 1; old.fear = 1; } return old; }
    var x = { k: kind, c: cid, t: s.t, lvl: (o && o.lvl) || 1 }; if (o && o.hard) x.hard = 1; if (o && o.amt) x.amt = o.amt; if (o && o.ref) x.ref = o.ref;
    K.init(s, x);
    if (kind === 'satCrush') Q.close(s, Q.find(s, 'satAid', cid), 'kriz bu kez güçle bastırıldı');
    S.list.push(x); return x;
  };
  Q.close = function (s, x, why, fired) {
    if (!x) return; var S = Q.get(s);
    S.list = S.list.filter(function (y) { return y !== x; });
    S.log.push({ k: x.k, c: x.c, t: x.t, end: s.t, why: why || '', fired: fired ? 1 : 0 }); if (S.log.length > 40) S.log.splice(0, S.log.length - 40);
  };
  Q.pending = function (s) { return s.decisions.some(function (d) { return /^cq_/.test(d.ev || ''); }); };
  Q.month = function (s) {
    if (!s.conseq || !s.conseq.list || !s.conseq.list.length) return;
    s.conseq.list.slice().forEach(function (x) {
      var K = Q.KINDS[x.k]; if (!K) return;
      var d = K.dead(s, x); if (d) { Q.close(s, x, d); return; }
      if (K.step) K.step(s, x);
      if (!K.due(s, x) || Q.pending(s)) return;
      // Aynı ülkede sistemik kriz dosyası açıkken ikinci dosya gelmez
      if (s.decisions.some(function (q) { return q.critical && ((q.ctx && q.ctx.cid === x.c) || q.ev === CW.Powers.SCRIPT[x.c]); })) return;
      Q.close(s, x, 'sonuç doğurdu', true); if (x.k === 'westOpen') s.flags.westSteps = []; /* aynı imzalar ikinci bir hesap açmaz */ s.conseq.fired++; var wave = [], ck = x.k + '|' + x.c, cn = s.conseq.cnt = s.conseq.cnt || {}; cn[ck] = (cn[ck] || 0) + 1;
      // Aynı baskı dalgasında susturulan öteki ülkelerin hesabı ayrı ayrı değil bu dosyada görülür; toplumları bu kararı izler
      if (x.k === 'satCrush') s.conseq.list.slice().forEach(function (y) { if (y.k === 'satCrush' && y.fear <= TN().waveFear) { Q.close(s, y, CW.cname(s, x.c) + ' dosyasıyla birlikte ele alındı'); cn[y.k + '|' + y.c] = (cn[y.k + '|' + y.c] || 0) + 1; wave.push(y.c); } });
      if (s.sats && s.sats[x.c]) s.sats[x.c].last = s.t; // sistemik kriz aynı dönemde üst üste binmesin
      var cx = { cid: x.c, from: x.t, lvl: x.lvl }; if (wave.length) cx.wave = wave; if (x.amt) cx.amt = x.amt; if (x.ref && x.k === 'milCut') cx.ref = x.ref;
      if (K.ctx) { var ex = K.ctx(s, x); Object.keys(ex).forEach(function (k) { cx[k] = ex[k]; }); }
      CW.Events.queue(s, K.ev, cx);
    });
  };
  // Ülke dosyası: açık hesaplar (yalnız Moskova'nın kendi kararları ve bilinen koşullar)
  Q.open = function (s, cid) {
    return ((s.conseq && s.conseq.list) || []).filter(function (x) { return x.c === cid; }).map(function (x) {
      var K = Q.KINDS[x.k]; return { title: K.name, t: x.t, owe: K.owe, remembers: K.remembers, watch: K.watch(s, x) };
    });
  };

  // ---------- Sonuç dosyaları ----------
  Q.aidCost = function (s, x) { return Math.round((250 + s.countries[x.cid].gdp * 6) * (1 + 0.5 * x.lvl)); };
  def({ id: 'cq_sat_aid', cat: 'diplomacy', critical: false, defIdx: 1, title: 'Müttefik daha fazlasını istiyor',
    text: function (s, x) { var c = s.countries[x.cid]; return CW.year(x.from) + ' yılında ' + CW.ek(c.name, 'deki') + ' krizi Sovyet yardımıyla yatıştırmıştık. Para bitti, ertelenen reformlar yapılmadı ve hoşnutsuzluk geri döndü. Yönetim bu kez daha büyük bir paket istiyor; diğer başkentler Moskova\'nın cevabını izliyor.'; },
    opts: function (s, x) {
      var c = s.countries[x.cid], S = s.sats[x.cid], cost = Q.aidCost(s, x), half = Math.round(cost / 2);
      return [
        { t: 'Daha büyük paketi ver (' + cost + ' milyon $)', now: 'Hava belirgin düzelir; öteki müttefikler aynı muameleyi bekler.', later: Q.spent(s, 'satAid', c.id) ? 'Bağımlılık kalıcılaşır; hava bozulursa açık bir kriz doğabilir.' : 'Bağımlılık derinleşir: hava yine bozulursa talep daha da büyür.', ok: function (s2) { return s2.econ.reserves >= cost ? null : 'Yetersiz döviz (' + cost + ' milyon $ gerekli)'; },
          eff: function (s2) { s2.econ.reserves -= cost; mood(S, 18); c.dep = (c.dep || 0) + 6; rem(s2, c.id, 'aid', 6, 'Moskova yeni yardım paketini verdi'); allMood(s2, c.id, -3); Q.add(s2, 'satAid', c.id, { lvl: x.lvl + 1 }); CW.hist(s2, c.name + ' ikinci kez Sovyet yardımıyla ayakta tutuldu; öteki müttefikler de pay istiyor.', 2, 'diplomacy'); } },
        { t: 'Yardımı ekonomik reforma bağla (' + half + ' milyon $)', now: 'Hava bir miktar düzelir; ülke reformcu çizgiye geçer. Sertlik yanlıları hoşnutsuz.', later: 'Bağımlılık hesabı kapanır, ama reformlar ileride siyasi taleplere dönüşebilir.', ok: function (s2) { return s2.econ.reserves >= half ? null : 'Yetersiz döviz (' + half + ' milyon $ gerekli)'; },
          eff: function (s2) { s2.econ.reserves -= half; S.lt = 'reform'; mood(S, 9); coh(s2, -0.02); CW.Politics.factionShock(s2, { hard: -4, reform: 3 }); rem(s2, c.id, 'aid', 3, 'Moskova reform şartıyla yardım etti'); CW.hist(s2, c.name + ' Sovyet desteğiyle ekonomik reformlara başladı.', 2, 'diplomacy'); } },
        { t: 'Reddet: herkes kendi hesabını kapatsın', now: 'Rezerv korunur, sertlik yanlıları memnun; ülkede hava ve güven bozulur.', later: 'Hoşnutsuzluk sürerse açık bir krize dönüşebilir.',
          eff: function (s2) { mood(S, -10); rem(s2, c.id, 'snub', -7, 'Moskova yardım talebimizi geri çevirdi'); CW.Politics.factionShock(s2, { hard: 2 }); S.last = s2.t - 36; CW.hist(s2, 'Moskova ' + CW.ek(c.name, 'in') + ' yeni yardım talebini reddetti.', 1, 'diplomacy'); } }
      ];
    } });

  // Aynı dalgada susturulan öteki ülkeler (x.wave): karar onların havasını da değiştirir
  var waveTxt = function (s, x) { return (x.wave || []).map(function (k) { return CW.cname(s, k); }).join(', '); };
  var waveMood = function (s, x, d) { (x.wave || []).forEach(function (k) { if (sat(s, k)) { mood(s.sats[k], d); if (d > 0) delete s.sats[k].crushed; } }); };
  def({ id: 'cq_sat_crush', cat: 'diplomacy', critical: true, defIdx: 1, title: 'Bastırılan hareket geri döndü',
    text: function (s, x) { var c = s.countries[x.cid]; return CW.year(x.from) + ' yılında ' + CW.ek(c.name, 'deki') + ' hareketi zorla susturmuştuk. O günleri çocukken yaşayanlar bugün meydanlarda; bastırılanların adları afişlerde. Korku dağıldı ve hareket bu kez parti tabanına da yayılıyor. Yönetim Moskova\'dan açık bir tutum bekliyor.' + (x.wave && x.wave.length ? ' Benzer biçimde susturulan ' + waveTxt(s, x) + ' için de emsal olacak.' : ''); },
    opts: function (s, x) {
      var c = s.countries[x.cid], S = s.sats[x.cid], cost = Math.round(300 + c.gdp * 8), w = x.wave && x.wave.length ? waveTxt(s, x) : '';
      return [
        { t: 'Geçmişin hatasını kabul et, itibarları iade et ve reforma izin ver', now: 'Hava ve güven belirgin düzelir, dünyada itibar artar. Sertlik yanlıları ve güvenlik kadroları öfkeli; Pakt uyumu azalır.' + (w ? ' ' + w + ' toplumlarında da hava düzelir.' : ''), later: 'Eski hesap kapanır. Öteki başkentlerde de aynı istek yükselir.',
          eff: function (s2) { S.lt = 'reform'; delete S.crushed; mood(S, 24); rem(s2, c.id, 'renounce', 12, 'Moskova geçmişteki baskıyı kabul etti'); s2.culture.soft += 3; coh(s2, -0.04); allMood(s2, c.id, -3); waveMood(s2, x, 12); CW.Politics.factionShock(s2, { hard: -7, sec: -4, reform: 6 }); CW.hist(s2, 'Moskova ' + CW.ek(c.name, 'de') + ' geçmişte uygulanan baskıyı hata olarak tanımladı; reformların önü açıldı.', 3, 'diplomacy'); } },
        { t: 'Yönetimi değiştir ve refah paketiyle zaman kazan (' + cost + ' milyon $)', now: 'Hava kısmen düzelir; sistem değişmez.', later: Q.spent(s, 'satAid', c.id) ? 'Hareket yatışır, ama sorunlar çözülmez.' : 'Bu kez para vaat etmiş oluruz: etkisi sönünce yeni bir yardım talebi doğar.', ok: function (s2) { return s2.econ.reserves >= cost ? null : 'Yetersiz döviz (' + cost + ' milyon $ gerekli)'; },
          eff: function (s2) { s2.econ.reserves -= cost; mood(S, 14); delete S.crushed; rem(s2, c.id, 'aid', 4, 'Yönetim değişikliği ve refah paketi'); Q.add(s2, 'satAid', c.id); CW.hist(s2, CW.ek(c.name, 'de') + ' yönetim değişti; Moskova refah paketiyle hareketi yatıştırdı.', 2, 'diplomacy'); } },
        { t: 'Bir kez daha askerî müdahale', danger: true, now: 'Denetim hemen sağlanır. Güven çöker, gerilim artar, Batı\'da ve dünyada ağır itibar kaybı; reformcular kopar.' + (w ? ' ' + w + ' toplumlarında hava bozulur.' : ''), later: Q.spent(s, 'satCrush', c.id) ? 'Halk umudunu yitirir; ülke Moskova\'ya yalnız zorla bağlı kalır.' : 'Korku yeniden başlar, ama aynı hesap daha ağır biçimde geri gelir.',
          eff: function (s2) { CW.Military.intervene(s2, c.id, 'geri dönen hareket'); waveMood(s2, x, -5); S.lt = 'hard'; S.mood = Math.max(S.mood, 42); S.crushed = s2.t; coh(s2, -0.03); s2.us.hawk = Math.min(0.9, s2.us.hawk + 0.05); } },
        { t: 'Kendi yoluna bırak: uydu statüsünü sona erdir', now: 'Ülke egemen bir stratejik ortak olur; dünya kamuoyunda itibar. Ordu ve sertlik yanlıları ağır tepki gösterir.', later: 'Öteki uydular aynı hakkı isteyebilir.',
          eff: function (s2) { CW.Diplomacy.applyStatus(s2, c.id, 'strategic', 'release'); coh(s2, -0.06); allMood(s2, c.id, -6); CW.Politics.factionShock(s2, { hard: -9, mil: -6, sec: -4, reform: 5 }); CW.hist(s2, c.name + ' Moskova\'nın onayıyla kendi yolunu seçti.', 3, 'diplomacy'); } }
      ];
    } });

  def({ id: 'cq_chn_equal', cat: 'diplomacy', critical: false, defIdx: 2, title: 'Çin eşit ortaklık istiyor',
    text: function (s, x) { return CW.year(x.from) + ' yılında başlayan Sovyet teknoloji desteğiyle Çin ağır sanayisini kurdu. Pekin artık küçük ortak sayılmak istemiyor: sosyalist kampın kararlarında eşit söz, ortak planlama ve teknolojiye sınırsız erişim talep ediyor.'; },
    opts: function (s, x) {
      var C = s.countries.CHN, cost = 500 * x.lvl;
      return [
        { t: 'Eşit ortaklığı kabul et', now: 'Pekin\'le güven belirgin artar. Moskova\'nın önderlik itibarı ve blok uyumu azalır; sertlik yanlıları hoşnutsuz.' + (CW.Partner ? CW.Partner.shareTxt(s, 'CHN') : ''), later: 'Hesap kapanır; ama öteki müttefikler de eşitlik örneğini gösterir.',
          eff: function (s2) { s2.flags.chnEqualPact = s2.t; C.flags.eqP = s2.t; /* V0.11.5: eşit ortak stratejik ortak kadar sayılır */ base(C, 12); rem(s2, 'CHN', 'treaty', 12, 'Moskova eşit ortaklığı kabul etti'); s2.culture.prestige -= 4; coh(s2, -0.04); allMood(s2, 'CHN', -2); CW.Politics.factionShock(s2, { hard: -6, reform: 2 }); CW.hist(s2, 'Moskova ve Pekin sosyalist kampta eşit ortak olduklarını ilan etti.', 3, 'diplomacy'); } },
        { t: 'Eşitlik yerine ekonomik taviz ver (' + cost + ' milyon $)', now: 'İlişki korunur, önderlik tartışılmaz.', later: 'Çin büyümeyi sürdürür: aynı talep daha yüksek bir bedelle geri gelir.', ok: function (s2) { return s2.econ.reserves >= cost ? null : 'Yetersiz döviz (' + cost + ' milyon $ gerekli)'; },
          eff: function (s2) { s2.econ.reserves -= cost; base(C, 4); rem(s2, 'CHN', 'aid', 6, 'Eşitlik yerine ekonomik taviz'); Q.add(s2, 'chnRise', 'CHN', { lvl: x.lvl + 1 }); CW.hist(s2, 'Moskova Pekin\'in eşitlik talebini ekonomik tavizlerle erteledi.', 2, 'diplomacy'); } },
        { t: 'Moskova\'nın önderliğini savun', now: 'Sertlik yanlıları ve blok merkezi güçlenir; Pekin\'le ilişki soğur.', later: 'Pekin geri adım atmazsa tartışma bütün kampa yayılan bir krize dönüşür.',
          eff: function (s2) { if (CW.Bloc) CW.Bloc.start(s2, 'china', 'CHN', 2); base(C, -10); rem(s2, 'CHN', 'snub', -9, 'Moskova eşitlik talebimizi reddetti'); s2.culture.prestige += 2; coh(s2, 0.02); CW.Politics.factionShock(s2, { hard: 4, reform: -2 }); CW.hist(s2, 'Moskova Pekin\'in eşit ortaklık talebini reddetti.', 2, 'diplomacy'); } },
        { t: 'Rekabeti kabullen: uzmanları ve projeleri geri çek', danger: true, now: 'Çin sanayisi yara alır, ordu memnun olur; ilişki ağır biçimde bozulur ve Uzak Doğu\'da savunma yükü artar.', later: 'Pekin kendi yolunu çizer; Washington bu çatlağı kullanabilir.',
          eff: function (s2) { base(C, -20); rem(s2, 'CHN', 'split', -15, 'Sovyet uzmanlarının geri çekilmesi'); C.gdp *= 0.97; C.techGift = 0; s2.milExtra = (s2.milExtra || 0) + 1; CW.Politics.factionShock(s2, { mil: 3, hard: 2, techno: -3 }); CW.hist(s2, 'Sovyet uzmanları Çin\'den çekildi; iki güç açık rekabete girdi.', 3, 'diplomacy'); } }
      ];
    } });
})();
