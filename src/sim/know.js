// V0.9: "Bilinen dünya" katmanı ve kademeli sis (tasarım §8.2–8.4).
// Yabancı ülkelerin gizli değerleri (güç odakları, gerçek istikrar, sol hareketin gücü, parti örgütü, darbe riski, yabancı
// gizli faaliyet) oyuncuya yalnızca KGB istasyonunun son güvenilir raporundan, aralıklı bir tahmin olarak ulaşır.
// - İstasyon düzeyi: 0 yok, 1 küçük, 2 orta, 3 güçlü (s.kgb.st[id].lvl). Kurma ve programlar aşama 7'dedir.
// - Rapor: istasyon düzeyine göre düzenli aralıklarla (1: 6 ayda, 2: 3 ayda, 3: her ay) gerçek değerlerin anlık görüntüsü
//   alınır (s.kgb.snap[id]). İstasyon kapanırsa eski görüntü kalır; güven zamanla düşer, aralık genişler.
// - Gürültü oyunun RNG'sini kullanmaz: ülke, alan ve rapor anından türetilen sabit karma (arayüzü açıp kapatmak değiştirmez).
// - SSCB'nin kendi verisi sise tabi değildir. Sovyet bloku ülkeleri güçlü istasyon sayılır; egemenliği yüksek blok
//   ülkeleri (Yugoslavya, Arnavutluk, ayrılık sonrası Çin) istisnadır.
(function () {
  var K = CW.Know = {};
  K.LVL = ['yok', 'küçük', 'orta', 'güçlü'];
  K.PERIOD = [0, 6, 3, 1];
  K.WIDTH = [null, 0.15, 0.08, 0.04]; // temel yarı genişlik (0–1 ölçekli değerler için)
  var NOEMB = { ESP: 1, PRT: 1, SAU: 1, TWN: 1, KOR: 1, ZAF: 1, VAT: 1 }; // 1953'te Moskova ile diplomatik ilişkisi olmayanlar
  var BLOC = { satellite: 1, soviet: 1 };
  K.init = function (s) { if (!s.kgb) s.kgb = { st: {}, snap: {} }; if (!s.kgb.st) s.kgb.st = {}; if (!s.kgb.snap) s.kgb.snap = {}; return s.kgb; };
  K.embassy = function (s, id) { var c = s.countries[id]; if (!c) return false; return !(NOEMB[id] && !(c.flags && c.flags.recognizedSU)) || BLOC[c.suStatus]; };
  // Başlangıç ağı: blok güçlü (egemenliği yüksekse küçük), ABD ve öncelikli hedefler orta, büyükelçilik olan her yer küçük
  K.seed = function (s) {
    var G = K.init(s);
    Object.keys(s.countries).forEach(function (id) {
      var c = s.countries[id]; if (!c.alive || id === 'SU' || G.st[id]) return;
      var lvl = BLOC[c.suStatus] || (c.gov === 'communist' && (c.suStatus === 'ally' || c.suStatus === 'dependent')) ? ((c.sov || 0.5) >= 0.8 ? 1 : 3) : (id === 'USA' || s.intel.watch.indexOf(id) >= 0) ? 2 : K.embassy(s, id) ? 1 : 0;
      G.st[id] = { lvl: lvl, since: s.t };
    });
  };
  K.lvl = function (s, id) {
    if (id === 'SU') return 4;
    var G = K.init(s), r = G.st[id], c = s.countries[id];
    var base = r ? r.lvl : (c && K.embassy(s, id) ? 1 : 0);
    if (c && BLOC[c.suStatus] && (c.sov || 0.5) < 0.8) base = Math.max(base, 3); // güvenlik servisleriyle işbirliği
    return base;
  };
  // Gerçek değerlerin anlık görüntüsü (yalnızca rapor anında; oyuncu bu yapıyı doğrudan görmez)
  K.snapshot = function (s, id) {
    var c = s.countries[id]; if (!c) return null;
    var cp = c.cp || { str: 0, org: 0, legal: false };
    var o = { t: s.t, stab: CW.round(c.stab, 3), left: CW.round(c.left || 0, 3), mil: CW.round(c.mil || 0, 1), g: CW.round(c.g || 0, 4), cps: CW.round(cp.str || 0, 3), cpo: CW.round(cp.org || 0, 3), us: CW.round(c.usBacked || 0, 2), ww: CW.round(c.ww || 0, 2) };
    if (c.pol) { o.f = c.pol.f.map(function (x) { return [x.k, CW.round(x.sup, 3), CW.round(x.org, 3), CW.round(x.inst, 3), CW.round(x.sat, 3)]; }); o.coal = c.pol.coal.slice(); o.leg = CW.round(c.pol.leg, 3); o.tr = c.pol.tr ? CW.round(c.pol.tr.v, 2) : null; }
    o.aidLoss = c.aidLoss || 0;
    if (CW.Statesmanship) { var p = CW.Statesmanship.persona(s, c, true); if (p) Object.keys(CW.Statesmanship.TRAITS).forEach(function (key) { o['gp_' + key] = p[key]; }); }
    return o;
  };
  K.month = function (s) {
    var G = K.init(s);
    Object.keys(s.countries).forEach(function (id) {
      var c = s.countries[id]; if (!c.alive || id === 'SU' || /^(INS|REB|MUJ)_/.test(id)) return;
      if (!G.st[id]) G.st[id] = { lvl: K.embassy(s, id) ? 1 : 0, since: s.t }; // yeni devlet: büyükelçilik açılır
      var L = K.lvl(s, id); if (!L) return;
      var per = K.PERIOD[Math.min(3, L)], PR = G.prog && G.prog[id]; if (PR && (PR.collect || PR.watch)) per = Math.max(1, Math.ceil(per / 2)); if ((CW.hashStr(id) + s.t) % per !== 0 && G.snap[id]) return;
      G.snap[id] = K.snapshot(s, id);
    });
  };
  // Karma gürültü: −1…+1, (ülke, alan, rapor anı) için sabit
  K.noise = function (id, f, t) { var h = CW.hashStr(id + '|' + f + '|' + t); return ((h % 20001) / 10000 - 1) * 0.6 + (((h >>> 15) % 20001) / 10000 - 1) * 0.4; };
  // Aralık genişliği: istasyon, kapalılık, karşı istihbarat, raporun yaşı, toplama programı
  K.width = function (s, id, scale) {
    var L = Math.min(3, K.lvl(s, id)); if (!L) return null;
    var c = s.countries[id], snap = K.init(s).snap[id], age = snap ? s.t - snap.t : 99;
    var closed = c && c.gov !== 'democracy' ? 1.3 : 1;
    var sec = c && c.pol ? c.pol.f.filter(function (x) { return x.k === 'sec'; })[0] : null, ci = sec && !BLOC[c.suStatus] ? 1 + sec.org * sec.inst * 0.5 : 1;
    var prog = s.kgb && s.kgb.prog && s.kgb.prog[id] && s.kgb.prog[id].collect ? 0.7 : 1; // aşama 7: bilgi toplama programı
    return K.WIDTH[L] * closed * ci * prog * (1 + age / 24) * (scale || 1);
  };
  // Bilinen değer: { v, lo, hi, w, age, conf, src } ya da { hidden: true, why }
  K.conf = function (w) { return w === null ? 0 : w < 0.06 ? 0.85 : w < 0.12 ? 0.65 : w < 0.22 ? 0.45 : 0.25; };
  K.CONFTXT = function (conf) { return conf >= 0.8 ? 'yüksek' : conf >= 0.6 ? 'orta-yüksek' : conf >= 0.4 ? 'orta' : conf > 0 ? 'düşük' : 'yok'; };
  // scale: aralığın ölçeği (0–1 değerlerde 1; büyüklüklerde değerin kendisi, ör. askerî güç)
  K.num = function (s, id, field, lo0, hi0, scale) {
    if (id === 'SU' || !s.countries[id]) return { hidden: true, why: id === 'SU' ? 'Kendi verilerimiz sise tabi değil' : 'Ülke yok' };
    var G = K.init(s), snap = G.snap[id], w = K.width(s, id);
    if (!snap || w === null) return { hidden: true, why: K.lvl(s, id) ? 'Henüz rapor yok' : 'Bu ülkede istasyonumuz yok: yalnızca kamuya açık bilgi' };
    var v = snap[field]; if (v === undefined || v === null) return { hidden: true, why: 'Bu konuda rapor yok' };
    if (scale === 'rel') w = w * Math.max(1, Math.abs(v)); else if (scale) w = w * scale;
    // V0.9 (§16.3): KGB başkanı aralığın genişliğini değil, raporun güven düzeyini ve hatalı değerlendirme olasılığını belirler
    var Mi = CW.Ministers, mj = Mi ? Mi.misjudge(s, 'security', id + '|' + field + '|' + snap.t) : false, q = Mi ? Mi.q(s, 'security') : 0.6;
    var est = CW.clamp(v + K.noise(id, field, snap.t) * w * (mj ? 1.8 : 0.7), lo0 === undefined ? 0 : lo0, hi0 === undefined ? 1 : hi0);
    return { v: est, lo: CW.clamp(est - w, lo0 === undefined ? 0 : lo0, hi0 === undefined ? 1 : hi0), hi: CW.clamp(est + w, lo0 === undefined ? 0 : lo0, hi0 === undefined ? 1 : hi0), w: w, age: s.t - snap.t, t: snap.t, conf: CW.round(K.conf(w) * (0.75 + 0.25 * q), 3), mj: mj };
  };
  // Güç odakları: ayrıntı istasyon düzeyine bağlı (küçük: yalnızca destek, geniş aralık; orta: örgüt ve memnuniyet; güçlü: devletteki güç)
  K.focs = function (s, id) {
    var G = K.init(s), snap = G.snap[id], L = Math.min(3, K.lvl(s, id)), c = s.countries[id];
    if (!snap || !snap.f || !L) return { hidden: true, coal: c && c.pol ? K.publicCoal(s, c) : [], why: L ? 'Henüz rapor yok' : 'İstasyon yok: gizli güç dengeleri görünmez' };
    var w = K.width(s, id);
    var mk = function (k, f, v) { var e = CW.clamp(v + K.noise(id, k + f, snap.t) * w * 0.7, 0, 1); return { v: e, lo: CW.clamp(e - w, 0, 1), hi: CW.clamp(e + w, 0, 1) }; };
    return { hidden: false, lvl: L, age: s.t - snap.t, t: snap.t, conf: K.conf(w), coal: snap.coal, leg: L >= 2 ? mk('', 'leg', snap.leg) : null, tr: L >= 2 ? snap.tr : null,
      f: snap.f.map(function (x) { return { k: x[0], sup: mk(x[0], 's', x[1]), org: L >= 2 ? mk(x[0], 'o', x[2]) : null, inst: L >= 3 ? mk(x[0], 'i', x[3]) : null, sat: L >= 2 ? mk(x[0], 'm', x[4]) : null }; }) };
  };
  // Kamuya açık: hükümetin hangi kesimlere dayandığı (yönetim türünden ve resmî açıklamalardan)
  K.publicCoal = function (s, c) { return c.pol ? c.pol.coal.slice(0, 2) : []; };
  // Darbe ya da rejim değişikliği riski: bilinen istikrar ve odaklardan
  K.coupRisk = function (s, id) {
    var st = K.num(s, id, 'stab'); if (st.hidden) return st;
    var v = CW.clamp((0.35 - st.v) * 2, 0, 1), lo = CW.clamp((0.35 - st.hi) * 2, 0, 1), hi = CW.clamp((0.35 - st.lo) * 2, 0, 1);
    return { v: v, lo: lo, hi: hi, age: st.age, conf: st.conf, t: st.t };
  };
  // Yabancı gizli faaliyet: yalnızca orta ve güçlü istasyonla, o da kısmen
  K.foreignOps = function (s, id) {
    var L = Math.min(3, K.lvl(s, id)), snap = K.init(s).snap[id]; if (L < 2 || !snap) return null;
    var seen = snap.us > 0.2 && (L === 3 || (CW.hashStr(id + 'ops' + snap.t) % 100) < 55);
    return { seen: seen, age: s.t - snap.t };
  };
  K.ageTxt = function (age) { return age === undefined || age === null ? '' : age <= 1 ? 'güncel rapor' : age + ' ay önceki rapor' + (age >= 12 ? '; güncelliği düşük' : ''); };
  K.rangeTxt = function (x, pct) { if (!x || x.hidden) return 'bilinmiyor'; var f = function (v) { return pct ? '%' + CW.fmt(v * 100) : CW.fmt(v, 2); }; return x.hi - x.lo < 0.03 ? f(x.v) : f(x.lo) + '–' + f(x.hi); };
})();
