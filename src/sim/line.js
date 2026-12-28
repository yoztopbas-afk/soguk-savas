// V0.10.3: Moskova'nın çizgisi, müttefiklerin uyumu ve kadro (CW.Line).
//  Çizgi menüden seçilmez: yasalardan, liderin görüşünden ve verilmiş kararlardan adlandırılmış kalemlerle hesaplanır (Ln.parts).
//   Durum hesaba ayda küçük bir payla yaklaşır; öndeki çizgi ancak belirgin farkla geçilince değişir.
//  Müttefikin çizgisi: uydularda s.sats[].lt (tek kaynak); uydu olmayan sosyalist dostta ülkenin gerçek durumundan okunur, saklanmaz.
//  Uyum (−2…+2) güvene (World.explain) ve uyduda halk havasına (Powers.satTarget) adlandırılmış kalem olarak girer;
//   uyumsuzluk blok krizi baskısını besler (blocline.js). Sosyalist olmayan dosttan uyum beklenmez.
//  Araçlar: parti kongresi, kadro eğitimi ve propaganda, yakın kanadı destekleme. Bekleme süresi yok; tekrarlandıkça etkisi azalır.
// Durum: s.line = { p: {çizgi: puan}, k: çizgi, since, cong: {v, t, n}, sch: {ülke: {v, t}}, w: {ülke: {v, t}} }. Okuma işlevleri durumu değiştirmez.
// Katsayılar CW.TUNE.line — KALİBRASYON.
(function () {
  'use strict';
  var Ln = CW.Line = {};
  var T = function () { return CW.TUNE.line; };
  var K = Ln.KEYS = ['stalin', 'kolektif', 'teknokrat', 'reformist'];
  Ln.NAME = { stalin: 'Stalinist', kolektif: 'Kolektif yönetim', teknokrat: 'Teknokrat', reformist: 'Reformist' };
  Ln.POS = { stalin: -0.65, kolektif: -0.15, teknokrat: 0.3, reformist: 0.65 }; // kişilerin reform görüşüyle aynı ölçek (−1…+1)
  Ln.FAC = { stalin: ['hard', 'sec'], kolektif: ['appar'], teknokrat: ['techno'], reformist: ['reform'] };
  // Her çizginin gerçekten uygulanan artısı ve eksisi (oyuncuya aynen yazılır)
  Ln.PRO = {
    stalin: ['Devlet kontrolü artar; sert çizgideki müttefikler bağlanır.', 'Dış itibar düşer, aydınların hoşnutsuzluğu büyür.'],
    kolektif: ['Parti aygıtının desteği artar.', 'Liderlik gücü düşer: kararı kurul paylaşır.'],
    teknokrat: ['Ekonomi biraz daha verimli işler; teknokratlar destekler.', 'Sertlik yanlıları soğur; halk vaat edilen refahı bekler.'],
    reformist: ['Dış itibar ve reformcuların desteği artar.', 'Devlet kontrolü gevşer, ulusal hareketler güçlenir.']
  };
  var EFF = { // ctl: devlet kontrolü, soft: dış itibar, dis: aydın hoşnutsuzluğu, pow: liderlik gücü, eff: verimlilik, exp: refah beklentisi, nat: ulusal hareket (aylık)
    stalin: { ctl: 4, soft: -3, dis: 4 }, kolektif: { pow: -3, app: { appar: 4 } }, teknokrat: { eff: 0.008, exp: 0.012, app: { techno: 4, hard: -4 } }, reformist: { soft: 3, ctl: -4, nat: 0.03, app: { reform: 4 } }
  };
  Ln.EFF = EFF;
  var lead = function (s) { return CW.leader(s) || { reform: 0, faction: '' }; };
  var recent = function (s, t, n) { return t !== undefined && t !== null && s.t - t < n; };

  var top = function (p) { return K.slice().sort(function (a, b) { return p[b] - p[a]; }); };
  // Son yasa değişikliği: V0.10.3 öncesi kayıtta lastLaw yoktur, son ekonomi reformuna bakılır (Politics.regime ile aynı kural)
  Ln.lastLaw = function (s) { var F = s.flags; return F.lastLaw !== undefined ? F.lastLaw : F.lastReform || 0; };
  // ---------- Çizginin hesabı: [neden, puan] ----------
  var scores = function (s) {
    var L = s.laws, e = s.econ, F = s.flags, l = lead(s), lv = CW.DATA.laws, o = { stalin: [], kolektif: [], teknokrat: [], reformist: [] };
    var add = function (k, why, v) { if (v) o[k].push([why, CW.round(v, 1)]); }, law = function (n) { return lv[n].levels[L[n]]; };
    var laws = { stalin: 0, kolektif: 0, teknokrat: 0, reformist: 0 }, rule = function (k, why, v) { laws[k] += v; add(k, why, v); }; // yasadan gelen kalem: yasaların gösterdiği çizgi bunların toplamından okunur
    var arrests = Object.values(s.chars).filter(function (c) { return c.arrested && recent(s, c.arrested, 60); }).length;
    var crush = CW.sum(Object.values(s.sats || {}), function (S) { return recent(s, S.crushed, 60) ? 1 : 0; });
    var des = F.destalin !== undefined, par = F.destalinPartial !== undefined;
    rule('stalin', 'güvenlik: ' + law('security'), [24, 8, 0, 0][L.security]);
    rule('stalin', 'basın: ' + law('press'), [10, 4, 0, 0, 0][L.press]);
    rule('stalin', 'önderlik: ' + law('leadership'), [0, 12, 26][L.leadership]);
    rule('stalin', 'aşırı merkeziyet', L.federal === 0 ? 6 : 0);
    rule('stalin', 'din karşıtı baskı', L.religion === 0 ? 4 : 0);
    add('stalin', 'üst düzey tutuklamalar', Math.min(12, arrests * 5));
    add('stalin', 'müttefiklerde güç kullanımı', Math.min(8, crush * 4));
    add('stalin', 'cumhuriyet statüsünün zorla kaldırılması', CW.Merge.line(s));
    add('stalin', 'Stalin\'in reddedilmesi', des ? -26 : par ? -8 : 0);
    add('stalin', 'liderin sert görüşü', Math.max(0, -l.reform) * 14);
    rule('kolektif', 'önderlik: ' + law('leadership'), [30, 4, 0][L.leadership]); // baskın genel sekreter kurul yönetimi değildir: asıl puanı Stalinist çizgiye gider
    rule('kolektif', 'merkezî planlama sürüyor', L.planning === 0 ? 8 : 0);
    rule('kolektif', 'güvenlik: ' + law('security'), [4, 10, 4, 0][L.security]);
    rule('kolektif', 'parti içi denge', [4, 10, 4, 0][L.participation]);
    rule('kolektif', 'denetimli kamuoyu', L.press <= 1 ? 6 : 0);
    add('kolektif', 'kişi kültünün eleştirilmesi', par ? 8 : des ? 4 : 0);
    rule('teknokrat', 'planlama: ' + law('planning'), [0, 32, 28, 18][L.planning]);
    rule('teknokrat', 'fiyatlar: ' + law('prices'), [0, 12, 12][L.prices]);
    rule('teknokrat', 'dış ticaret: ' + law('foreigntrade'), [0, 7, 9][L.foreigntrade]);
    rule('teknokrat', 'tarım: ' + law('agri'), [0, 5, 8, 6][L.agri]);
    rule('teknokrat', 'işletme mülkiyeti', L.ownership > 0 ? 3 : 0);
    add('teknokrat', 'bilim bütçesi', CW.clamp((e.policy.science - 0.012) * 1500, 0, 10));
    add('teknokrat', 'Batı teknolojisi', e.policy.techImports ? 4 : 0);
    add('teknokrat', 'lider teknokratlardan', l.faction === 'techno' ? 6 : 0);
    rule('reformist', 'basın: ' + law('press'), [0, 3, 14, 22, 26][L.press]);
    rule('reformist', 'katılım: ' + law('participation'), [0, 3, 14, 24][L.participation]);
    rule('reformist', 'haklar: ' + law('rights'), [0, 5, 14][L.rights]);
    rule('reformist', 'güvenlik: ' + law('security'), [0, 0, 8, 12][L.security]);
    rule('reformist', 'piyasa ve mülkiyet reformu', [0, 0, 8, 10][L.planning] + [0, 2, 5, 8][L.ownership]);
    rule('reformist', 'din ve cumhuriyet özerkliği', (L.religion >= 2 ? 4 : 0) + (L.federal >= 2 ? 5 : 0));
    add('reformist', 'Stalin\'in reddedilmesi', des ? 14 : 0);
    add('reformist', 'liderin reformcu görüşü', Math.max(0, l.reform) * 12);
    if (s.t - Ln.lastLaw(s) > 120) add(top(laws)[0], 'uzun süredir değişmeyen yasalar', 6);
    if (CW.Heritage) CW.Heritage.push(s).forEach(function (x) { add(x[0], x[1], x[2]); });
    K.forEach(function (k) { o[k].sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); }); });
    return { o: o, laws: laws };
  };
  Ln.parts = function (s) { return scores(s).o; };
  Ln.targets = function (s) { var P = Ln.parts(s), o = {}; K.forEach(function (k) { o[k] = CW.round(CW.clamp(CW.sum(P[k], function (x) { return x[1]; }), 0, 100), 1); }); return o; };
  var fresh = function (s) { var p = Ln.targets(s); return { p: p, k: top(p)[0], since: s.t, cong: null, sch: {}, w: {} }; };
  var st = function (s) { if (!s.line || !s.line.p) s.line = fresh(s); if (!s.line.sch) s.line.sch = {}; if (!s.line.w) s.line.w = {}; return s.line; };
  Ln.state = st;
  Ln.cur = function (s) { return s.line && s.line.k || top(Ln.targets(s))[0]; };
  var half = function (s, x, n) { return x ? x.v * Math.pow(0.5, (s.t - x.t) / n) : 0; };
  Ln.congress = function (s) { return half(s, s.line && s.line.cong, T().congHalf); }; // kongrenin süren ağırlığı
  var recentWing = function (s, id) { return half(s, s.line && s.line.w && s.line.w[id], 48); };
  Ln.school = function (s, id) { return half(s, s.line && s.line.sch && s.line.sch[id], T().schHalf); };
  Ln.eff = function (s, k) { var E = EFF[s.line && s.line.k]; return E && E[k] || 0; }; // çizgi henüz oluşmadıysa (ilk ay) etki yok
  Ln.app = function (s, f) { var E = EFF[s.line && s.line.k]; return E && E.app && E.app[f] || 0; };

  // Oyuncunun gördüğü: çizgi, neden, gidiş yönü
  Ln.view = function (s) {
    var P = Ln.parts(s), k = Ln.cur(s), tg = Ln.targets(s), now = s.line ? s.line.p : tg, up = top(tg)[0];
    var why = P[k].filter(function (x) { return x[1] > 0; }).slice(0, 3).map(function (x) { return x[0]; });
    var gap = up !== k ? { k: up, why: P[up].filter(function (x) { return x[1] > 0; }).slice(0, 2).map(function (x) { return x[0]; }) } : null;
    return { k: k, name: Ln.NAME[k], why: why, to: gap, p: now, parts: P, pro: Ln.PRO[k][0], con: Ln.PRO[k][1], since: s.line ? s.line.since : s.t };
  };

  // ---------- Müttefikin çizgisi ve uyum ----------
  var LINKED = { satellite: 1, ally: 1, dependent: 1, strategic: 1 };
  Ln.bound = function (s, id) { var c = s.countries[id]; return !!(c && c.alive && id !== 'SU' && c.gov === 'communist' && LINKED[c.suStatus]); };
  Ln.of = function (s, id) {
    var c = s.countries[id]; if (!c || c.gov !== 'communist') return null;
    if (c.suStatus === 'satellite' && s.sats && s.sats[id]) return s.sats[id].lt;
    if (id === 'CHN') return s.flags.maoDead && (s.flags.chinaNormal || s.china && /^(opening|pragmatic|partner)$/.test(s.china.strat)) ? 'reform' : 'hard';
    if (id === 'YUG') return 'national';
    return c.flags && c.flags.indepLine || c.chinaAligned ? 'national' : c.eco < 0.55 ? 'reform' : 'hard';
  };
  Ln.FIT = { stalin: { hard: 2, national: -2, reform: -2 }, kolektif: { hard: 0.5, national: 0, reform: -1 }, teknokrat: { hard: -0.5, national: 1, reform: 1 }, reformist: { hard: -2, national: 0.5, reform: 2 } };
  Ln.ALLY = { hard: 'sert çizgi', reform: 'reformcu', national: 'ulusal komünist' };
  // { v, raw, lt, sch } ya da null (uyum beklenmeyen ülke). Eğitim yalnız uyumsuzluğu yumuşatır.
  Ln.fit = function (s, id) {
    if (!Ln.bound(s, id)) return null; var lt = Ln.of(s, id), raw = Ln.FIT[Ln.cur(s)][lt], sch = Ln.school(s, id);
    return { v: CW.round(raw < 0 ? raw * (1 - Math.min(0.8, sch / 60)) : raw, 2), raw: raw, lt: lt, sch: sch };
  };
  Ln.trustTerm = function (s, id) { var f = s.line ? Ln.fit(s, id) : null; return f ? f.v * T().trust : 0; };
  Ln.moodTerm = function (s, id) { var f = s.line ? Ln.fit(s, id) : null; return f ? f.v * T().mood : 0; };
  Ln.word = function (v) { return v >= 1.5 ? 'tam uyum' : v > 0 ? 'uyumlu' : v === 0 ? 'nötr' : v > -1 ? 'hafif uyumsuz' : v > -1.5 ? 'uyumsuz' : 'açık çelişki'; };
  // Ülke dosyasındaki tek satır
  Ln.countryLine = function (s, id) {
    var f = Ln.fit(s, id); if (!f) return null;
    return { t: Ln.ALLY[f.lt] + ', Moskova ' + Ln.NAME[Ln.cur(s)].toLocaleLowerCase('tr') + ': ' + Ln.word(f.v), v: f.v, d: 'güven ' + CW.sgn(f.v * T().trust, 0) + (s.sats && s.sats[id] && s.countries[id].suStatus === 'satellite' ? ', halk havası ' + CW.sgn(f.v * T().mood, 0) : '') + (f.sch >= 5 && f.raw < 0 ? '; kadro eğitimi farkı yumuşatıyor' : '') };
  };

  // ---------- Araçlar ----------
  var charge = function (s, bn) { s.flags.festivalCost = (s.flags.festivalCost || 0) + bn / 2; }; // festivalCost her ay yarılanır: toplam gider iki katı
  var allies = function (s) { return Object.keys(s.countries).filter(function (id) { return Ln.bound(s, id); }); };
  Ln.allies = allies;
  var foes = function (k) { return k === 'stalin' ? ['reform'] : k === 'reformist' ? ['hard', 'sec'] : k === 'teknokrat' ? ['hard'] : []; };
  // Kongre: çizgiyi ve kadroyu bağlar. Parti bölünmüşse, müttefikler uyumsuzsa ya da kongre sık toplanırsa tartışma açığa çıkar.
  Ln.congressInfo = function (s) {
    var E = Ln.congress(s), t = T(), al = allies(s), bad = al.filter(function (id) { return Ln.fit(s, id).v < 0; }).length, p = s.line ? s.line.p : Ln.targets(s), o = top(p), gap = p[Ln.cur(s)] - p[o[0] === Ln.cur(s) ? o[1] : o[0]];
    return { gain: CW.round(t.congMax * 0.7 * (1 - E / t.congMax), 1), cost: t.congCost, risk: CW.round(CW.clamp(0.12 + (50 - s.partySupport) * 0.008 + (al.length ? bad / al.length : 0) * 0.15 + (gap < 8 ? 0.12 : 0) + E / t.congMax * 0.3, 0.05, 0.75), 2), echo: E };
  };
  Ln.holdCongress = function (s) {
    if (s.decisions.some(function (d) { return d.critical; })) return CW.fail('Önce bekleyen kritik kararı verin');
    var I = Ln.congressInfo(s), X = st(s), k = X.k, bad = CW.rng(s) < I.risk, g = bad ? I.gain * 0.35 : I.gain, m = {}, q = I.gain / (T().congMax * 0.7);
    charge(s, I.cost); X.cong = { v: CW.round(I.echo + g, 2), t: s.t, n: (X.cong && X.cong.n || 0) + 1, k: k };
    Ln.FAC[k].forEach(function (f) { m[f] = 5 * q; }); foes(k).forEach(function (f) { m[f] = -4 * q - (bad ? 4 : 0); }); CW.Politics.factionShock(s, m);
    allies(s).forEach(function (id) { var f = Ln.fit(s, id); if (Math.abs(f.v) >= 0.5) CW.remember(s, id, 'SU', f.v > 0 ? 'visit' : 'snub', CW.round(f.v * 1.5 * q, 1), 'Moskova\'daki parti kongresi'); });
    if (bad) { s.culture.prestige -= 3; s.power = Math.max(0, s.power - 4); }
    CW.hist(s, 'Parti kongresi ' + Ln.NAME[k].toLocaleLowerCase('tr') + ' çizgiyi onayladı' + (bad ? '; açık tartışma çıktı.' : '.'), 2, 'politics');
    return CW.ok(bad ? 'Kongre çizgiyi onayladı ama delegeler açıkça tartıştı: liderlik gücü −4, itibar azaldı, etkisi sınırlı kaldı.' : 'Kongre ' + Ln.NAME[k].toLocaleLowerCase('tr') + ' çizgiyi onayladı: kadro ve uyumlu müttefikler çizgiye daha sıkı bağlı.');
  };
  Ln.trainInfo = function (s, id) {
    var c = s.countries[id], E = Ln.school(s, id), sov = c && c.sov !== undefined ? c.sov : 0.5;
    return { gain: CW.round(26 * (1 - E / 60), 1), cost: CW.round(T().schCost * (0.6 + Math.min(4, (c ? c.pop : 10) / 25)), 2), risk: CW.round(CW.clamp(0.05 + sov * 0.3 + (Ln.of(s, id) === 'national' ? 0.12 : 0) - Math.max(0, s.rel[id] ? s.rel[id].SU.trust : 0) * 0.002 + E / 60 * 0.25, 0.05, 0.7), 2), echo: E };
  };
  Ln.trainWhy = function (s, id) { return !Ln.bound(s, id) ? 'Uyum yalnız sosyalist müttefiklerden beklenir' : Ln.fit(s, id).raw >= 0 ? 'Yumuşatılacak bir uyumsuzluk yok' : Ln.trainInfo(s, id).gain < 4 ? 'Okullar zaten dolu: yeni kadro eklemenin etkisi kalmadı' : null; };
  Ln.train = function (s, id) {
    var why = Ln.trainWhy(s, id); if (why) return CW.fail(why);
    var I = Ln.trainInfo(s, id), X = st(s), c = s.countries[id], bad = CW.rng(s) < I.risk; charge(s, I.cost);
    if (bad) { CW.remember(s, id, 'SU', 'threat', -4, 'Moskova parti okullarımıza karıştı'); X.sch[id] = { v: CW.round(I.echo + I.gain * 0.25, 2), t: s.t }; if (s.sats && s.sats[id]) s.sats[id].mood = Math.max(0, s.sats[id].mood - 3); return CW.ok(c.name + ' yönetimi programı içişlerine karışma saydı: etkisi zayıf kaldı, güven azaldı.'); }
    X.sch[id] = { v: CW.round(I.echo + I.gain, 2), t: s.t }; CW.hist(s, c.name + ' ile kadro eğitimi ve propaganda programı başladı.', 1, 'diplomacy');
    return CW.ok(CW.ek(c.name, 'de') + ' kadro eğitimi başladı: çizgi farkının yarattığı gerginlik yumuşar, etkisi yıllar içinde söner.');
  };
  Ln.NEAR = { stalin: 'hard', kolektif: 'hard', teknokrat: 'reform', reformist: 'reform' };
  Ln.wingInfo = function (s, id) {
    var c = s.countries[id], tr = s.rel[id] ? s.rel[id].SU.trust : 0, sov = c && c.sov !== undefined ? c.sov : 0.5, S = s.sats && s.sats[id], to = Ln.NEAR[Ln.cur(s)];
    return { to: to, cost: CW.round(T().wingCost, 2), p: CW.round(CW.clamp(0.4 + tr * 0.003 + Ln.school(s, id) / 60 * 0.25 - sov * 0.25 + (to === 'reform' && S ? (50 - S.mood) * 0.008 : 0) - recentWing(s, id) * 0.15, 0.08, 0.8), 2) };
  };
  Ln.wingWhy = function (s, id) {
    if (!Ln.bound(s, id)) return 'Uyum yalnız sosyalist müttefiklerden beklenir';
    if (!CW.Powers.isSat(s, id)) return 'Bu ülke uydu değil: yönetim çizgisini kendi belirler';
    if (s.sats[id].lt === Ln.NEAR[Ln.cur(s)]) return 'Yönetim zaten bize yakın kanatta';
    if (s.blocs && s.blocs.cur && [s.blocs.cur.cid, s.blocs.cur.b].indexOf(id) >= 0) return 'Bu ülkede açık bir blok krizi sürüyor';
    return null;
  };
  Ln.wing = function (s, id) {
    var why = Ln.wingWhy(s, id); if (why) return CW.fail(why);
    var I = Ln.wingInfo(s, id), X = st(s), c = s.countries[id], S = s.sats[id], good = CW.rng(s) < I.p; charge(s, I.cost); X.w[id] = { v: CW.round(recentWing(s, id) + 1, 2), t: s.t };
    if (good) {
      S.lt = I.to; S.mood = CW.clamp(S.mood + (I.to === 'hard' ? -7 : 6), 0, 100); CW.remember(s, id, 'SU', 'intervention', -5, 'Moskova parti içinde yakın kanadı öne çıkardı');
      CW.hist(s, CW.ek(c.name, 'de') + ' Moskova\'ya yakın ' + (I.to === 'hard' ? 'sert' : 'reformcu') + ' kanat yönetimi aldı.', 2, 'diplomacy');
      return CW.ok(CW.ek(c.name, 'de') + ' ' + Ln.ALLY[I.to] + ' kanat öne geçti. Önceki uzlaşmalar tartışmaya açılabilir.');
    }
    S.mood = Math.max(0, S.mood - 6); if (S.lt === 'hard' && (c.sov || 0) > 0.55) S.lt = 'national'; CW.remember(s, id, 'SU', 'threat', -7, 'Moskova parti içinde hizip kurdu');
    CW.hist(s, CW.ek(c.name, 'de') + ' Moskova\'ya yakın kanat tasfiye edildi.', 2, 'diplomacy');
    return CW.ok('Girişim ters tepti: ' + CW.ek(c.name, 'deki') + ' yakın kanat tasfiye edildi, güven ve halk havası bozuldu' + (S.lt === 'national' ? '; yönetim ulusal çizgiye kaydı.' : '.'));
  };

  // V0.10.3.1: yaklaşma hızı. Yasalar başka bir çizgiyi belirgin farkla gösteriyorsa hızlanır; küçük farkta, geçici etkilerde (yeni liderin tutumu,
  //  tutuklamalar) ve mevcut çizgiye dönüşte eski yavaş hız geçerlidir, böylece çizgi ileri geri oynamaz.
  Ln.speed = function (s) {
    var X = s.line, t = T(); if (!X || !X.k) return t.speed; var tg = Ln.targets(s), o = top(tg)[0], W = scores(s).laws;
    if (o === X.k || top(W)[0] !== o) return t.speed; var gap = Math.min(tg[o] - tg[X.k], W[o] - W[X.k]);
    return t.speed + (t.fast - t.speed) * CW.clamp((gap - t.lead) / (t.fastGap - t.lead), 0, 1);
  };
  // ---------- Aylık adım ----------
  Ln.month = function (s) {
    var X = st(s), tg = Ln.targets(s), t = T(), sp = Ln.speed(s);
    K.forEach(function (k) { X.p[k] = CW.round(X.p[k] + (tg[k] - X.p[k]) * sp, 2); });
    var o = top(X.p)[0], hold = t.lead + Ln.congress(s) * t.congHold;
    if (o !== X.k && X.p[o] > X.p[X.k] + hold) {
      var old = X.k, why = Ln.parts(s)[o].filter(function (x) { return x[1] > 0; }).slice(0, 2).map(function (x) { return x[0]; }).join(', ');
      X.k = o; X.since = s.t; X.cong = null;
      CW.hist(s, 'Moskova\'nın çizgisi değişti: ' + Ln.NAME[old].toLocaleLowerCase('tr') + ' → ' + Ln.NAME[o].toLocaleLowerCase('tr') + '.', 3, 'politics');
      CW.note(s, 'politics', 'Moskova\'nın çizgisi: ' + Ln.NAME[o], 'Neden: ' + why + '. Artısı: ' + Ln.PRO[o][0] + ' Eksisi: ' + Ln.PRO[o][1], 'politics');
    }
    if (s.t % 12 === 0) ['sch', 'w'].forEach(function (k) { Object.keys(X[k]).forEach(function (id) { if (half(s, X[k][id], k === 'w' ? 48 : t.schHalf) < 0.5 * (k === 'w' ? 0.2 : 1)) delete X[k][id]; }); });
  };
})();
