// V0.10 Aşama 3: Prezidyum'da karakter hafızası, ittifaklar ve veliaht yarışı (CW.Alliance).
//  Hafıza (c.mem): üyeler liderin büyük kararlarını ve kendilerine yapılanı adıyla hatırlar; etkisi yıllar içinde söner,
//   sadakate "Hafıza" kalemi olarak girer (Politics.charLoyalty).
//  İttifak (s.palli.list): ortak hizip, ortak kırgınlık ya da yakın görüşle kurulur; önder etrafında 1–3 müttefik. Savaş oylamasında
//   önderin yönüne çekilir, meydan okumada ve halefiyette önderi destekler; biri uzaklaştırılırsa ötekiler küser.
//  İhanet: lidere bağlılığı yükselen müttefik saf değiştirir; iki kişi on yıl yeniden ittifak kurmaz.
//  Siyasi güç: kırgın ittifak yasa oylamasında topluca hayır der (lawBloc), zayıf liderin üyesini görevden almasını
//   engeller (veto), karşılık ister (al_demand); talepleri reddedildikçe önderin liderlik desteği büyür (resent).
//  Veliaht yarışı: uzun süren ya da yaşlanan liderlikte, lider güçlüyken de başlar; nedeni dosyada yazılır.
// Rastgelelik kullanmaz. Katsayılar CW.TUNE.alli.
(function () {
  'use strict';
  var L = CW.Alliance = {};
  var T = function () { return CW.TUNE.alli; };
  var pk = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };
  var st = function (s) { if (!s.palli || !Array.isArray(s.palli.list)) s.palli = { list: [], bet: {} }; if (!s.palli.bet) s.palli.bet = {}; return s.palli; };
  var NONE = { list: [], bet: {} }, rd = function (s) { return s.palli && s.palli.list ? s.palli : NONE; }; // okuma: durumu değiştirmez
  var members = function (s) { return CW.Ambition.members(s); };
  var names = function (s, ids) { return ids.map(function (i) { return s.chars[i].name; }).join(ids.length > 2 ? ', ' : ' ve '); };
  L.names = names;

  // ---------- Hafıza ----------
  // Büyük kararların hizip ve kişi eğilimine göre izi (KALİBRASYON)
  L.EVENTS = {
    milCut: { t: 'savunma kesintisi', f: { mil: -6, hard: -3, sec: -2, techno: 2, reform: 2 } },
    westOpen: { t: 'Batı\'ya açılım', f: { hard: -5, sec: -2, reform: 3, techno: 2 } },
    satCrush: { t: 'müttefik ülkede güç kullanılması', f: { reform: -4, hard: 3, mil: 2 } },
    abandon: { t: 'bir müttefikin yalnız bırakılması', f: { mil: -3, hard: -3 } },
    purge: { t: 'bir Prezidyum üyesinin tutuklanması', f: { appar: -5, reform: -6, techno: -3, mil: -2, sec: 3 } },
    armsUp: { t: 'silahlanma programı', f: { mil: 5, hard: 2, techno: -3, reform: -3 } },
    openPress: { t: 'basının açılması', f: { hard: -5, sec: -4, appar: -2, reform: 5 } },
    destalin: { t: 'Stalin\'in mirasının eleştirilmesi', f: { hard: -6, sec: -2, reform: 4 } }
  };
  L.recall = function (s, c, k, v, txt) {
    if (!c || c.alive === false || !v) return;
    c.mem = (c.mem || []).filter(function (m) { return m.k !== k; }); c.mem.push({ t: s.t, k: k, v: v, txt: txt }); if (c.mem.length > 5) c.mem.shift();
  };
  var weight = function (s, m) { return m.v * Math.pow(0.5, (s.t - m.t) / T().half); };
  L.mood = function (s, c) { return c.mem ? CW.clamp(CW.sum(c.mem, function (m) { return weight(s, m); }), -T().memMax, T().memMax * 0.6) : 0; };
  L.event = function (s, k) { var E = L.EVENTS[k]; if (E && s.presidium) members(s).forEach(function (c) { L.recall(s, c, k, E.f[c.faction] || 0, E.t); }); };
  // Kararı kim nasıl karşılar: "Jukov ve iki müttefiki karşı çıkacak"
  L.stance = function (s, k) {
    var E = L.EVENTS[k]; if (!E) return null;
    var against = members(s).filter(function (c) { return (E.f[c.faction] || 0) <= -3; }), forr = members(s).filter(function (c) { return (E.f[c.faction] || 0) >= 3; });
    return { against: L.group(s, against), forr: L.group(s, forr), n: against.length };
  };
  L.group = function (s, arr) {
    if (!arr.length) return '';
    var ids = arr.map(function (c) { return c.id; }), P = rd(s).list.filter(function (p) { return ids.indexOf(p.lead) >= 0; })[0];
    if (P) { var al = P.m.filter(function (i) { return ids.indexOf(i) >= 0; }), rest = ids.filter(function (i) { return i !== P.lead && P.m.indexOf(i) < 0; }); if (al.length) return s.chars[P.lead].name + ' ve ' + (al.length === 1 ? 'müttefiki ' + s.chars[al[0]].name : al.length + ' müttefiki') + (rest.length ? ', ayrıca ' + names(s, rest.slice(0, 2)) : ''); }
    return names(s, ids.slice(0, 3)) + (ids.length > 3 ? ' ve ' + (ids.length - 3) + ' üye daha' : '');
  };

  // ---------- İttifaklar ----------
  L.of = function (s, id) { return rd(s).list.filter(function (p) { return p.lead === id || p.m.indexOf(id) >= 0; })[0] || null; };
  L.allies = function (s, id) { var p = L.of(s, id); return p ? [p.lead].concat(p.m).filter(function (x) { return x !== id; }) : []; };
  L.following = function (s, id) { var p = L.of(s, id); return p && p.lead === id ? p.m.length : 0; };
  L.affinity = function (s, a, b) {
    var why = [], v = 0, add = function (t, x) { v += x; if (x > 0) why.push([t, x]); }, bt = st(s).bet[pk(a.id, b.id)];
    if (a.faction === b.faction) add('aynı hizip: ' + CW.DATA.factions[a.faction].name, 3);
    add('yakın görüşler', 2 * (1 - Math.min(1, Math.abs(a.reform - b.reform))));
    (a.mem || []).forEach(function (m) { if (m.v < 0 && (b.mem || []).some(function (n) { return n.k === m.k && n.v < 0; }) && weight(s, m) < -1) add('ortak kırgınlık: ' + m.txt, 2.5); });
    if ((a.grudge || 0) < -5 && (b.grudge || 0) < -5) add('ikisi de lidere kırgın', 1.5);
    var ga = a.goal || {}, gb = b.goal || {};
    if (ga.k === 'rival' && gb.k === 'rival' && ga.tgt === gb.tgt) add('ortak rakip', 3);
    if (ga.k === 'throne' && gb.k === 'throne') v -= 6;
    if (ga.k === 'rival' && ga.tgt === b.id || gb.k === 'rival' && gb.tgt === a.id) v -= 8;
    if (bt !== undefined && s.t - bt < 120) v -= 8;
    why.sort(function (x, y) { return y[1] - x[1]; });
    return { v: v, why: why.length ? why[0][0] : '' };
  };
  L.rebuild = function (s) {
    var P = st(s), M = members(s), by = {}, used = {}, old = P.list, out = []; M.forEach(function (c) { by[c.id] = c; });
    Object.keys(P.bet).forEach(function (k) { if (s.t - P.bet[k] >= 120) delete P.bet[k]; });
    // İhanet: liderlik peşindeki önderin müttefiki lidere bağlanırsa saf değiştirir
    old.forEach(function (p) {
      var a = by[p.lead]; if (!a || !a.goal || a.goal.k !== 'throne') return;
      p.m.slice().forEach(function (id) { var c = by[id]; if (!c || c.loyal < T().turnAt || s.t - p.since < 6) return; P.bet[pk(a.id, id)] = s.t; p.m.splice(p.m.indexOf(id), 1); L.recall(s, a, 'bet', -2, c.name + ' saf değiştirdi'); CW.hist(s, c.name + ', ' + a.name + ' ile ittifakını bozup lidere yaklaştı.', 1, 'politics'); });
    });
    var rank = function (c) { return (c.goal && c.goal.k === 'throne' ? 2 : 0) + c.amb + (c.office ? 0.2 : 0) + (old.some(function (p) { return p.lead === c.id; }) ? 0.5 : 0); };
    M.slice().sort(function (a, b) { return rank(b) - rank(a) || (a.id < b.id ? -1 : 1); }).forEach(function (a) {
      if (used[a.id] || out.length >= 3 || a.amb < T().leadAmb) return;
      var prev = old.filter(function (p) { return p.lead === a.id; })[0];
      var al = M.filter(function (b) { return b.id !== a.id && !used[b.id]; }).map(function (b) { var f = L.affinity(s, a, b); return { id: b.id, v: f.v + (prev && prev.m.indexOf(b.id) >= 0 ? T().stick : 0), why: f.why }; }).filter(function (x) { return x.v >= T().join; }).sort(function (x, y) { return y.v - x.v || (x.id < y.id ? -1 : 1); }).slice(0, 3);
      if (!al.length) return;
      used[a.id] = 1; al.forEach(function (x) { used[x.id] = 1; });
      out.push({ lead: a.id, m: al.map(function (x) { return x.id; }), why: al[0].why, since: prev ? prev.since : s.t });
      if (!prev) { P.n = (P.n || 0) + 1; CW.hist(s, 'Prezidyum\'da ittifak: ' + a.name + ' ile ' + names(s, al.map(function (x) { return x.id; })) + ' (' + al[0].why + ').', 1, 'politics'); }
    });
    P.list = out;
  };
  // Bir üyeye yapılan, müttefiklerine de yapılmış sayılır
  L.onRemoved = function (s, c, how) { if (!c) return; L.allies(s, c.id).forEach(function (id) { L.recall(s, s.chars[id], 'al_' + c.id, how === 'arrest' ? -9 : how === 'office' ? -4 : -6, 'müttefiki ' + c.name + (how === 'arrest' ? ' tutuklandı' : how === 'office' ? ' makamından alındı' : ' uzaklaştırıldı')); }); L.recall(s, c, 'self', -4, 'görevden alınması'); };
  L.onRaised = function (s, c) { if (!c) return; L.recall(s, c, 'self', 4, 'göreve getirilmesi'); L.allies(s, c.id).forEach(function (id) { L.recall(s, s.chars[id], 'al_' + c.id, 2, 'müttefiki ' + c.name + ' yükseltildi'); }); };
  // Yeni lider önceki liderin hesabını yalnızca kısmen devralır; veliahtlık sona erer
  // İttifakı olan ve seçimi kaybeden aday yarışı bırakmaz: yeni lidere karşı destekçileriyle başlar
  L.newLeader = function (s, c) { rd(s).list.forEach(function (p) { var a = s.chars[p.lead]; if (a && a.id !== c.id && a.goal && a.goal.k === 'throne' && p.m.length) lift(s, a, T().loserBoost); }); Object.values(s.chars).forEach(function (x) { delete x.heir; if (x.mem) x.mem.forEach(function (m) { m.v = CW.round(m.v * 0.4, 2); }); }); delete c.mem; delete s.flags.heirAt; };
  L.removeNote = function (s, id) { var a = L.allies(s, id); return a.length ? names(s, a) + ' bunu unutmaz (sadakat −6)' : ''; };
  // Savaş oylaması: müttefikler önderin yönüne çekilir
  L.votes = function (s, votes) {
    var by = {}; votes.forEach(function (v) { by[v.id] = v.score; });
    votes.forEach(function (v) { var p = L.of(s, v.id); if (!p || p.lead === v.id || by[p.lead] === undefined) return; var d = CW.clamp(by[p.lead] * 0.4, -T().voteMax, T().voteMax); if (Math.abs(d) < 1) return; v.score += d; v.why.push(['İttifak: ' + s.chars[p.lead].name + ' ile birlikte', d]); v.vote = v.score >= 5 ? 'yes' : v.score <= -5 ? 'no' : 'undecided'; });
    return votes;
  };

  // ---------- Siyasi güç: yasalar, atamalar, siyasi fatura ----------
  // Kırgınlık (0–1): ittifakın lidere ortalama uzaklığı; liderliğe oynayan önder en az 0,5 sayılır
  L.host = function (s, p) {
    var ids = [p.lead].concat(p.m), a = CW.sum(ids, function (i) { return CW.clamp((T().hostAt - s.chars[i].loyal) / T().hostSpan, 0, 1); }) / ids.length, g = s.chars[p.lead].goal;
    return g && g.k === 'throne' ? Math.max(0.5, a) : a;
  };
  L.leaning = function (s, p, law, to) { var dir = Math.sign(to - s.laws[law]), ids = [p.lead].concat(p.m); return CW.sum(ids, function (i, n) { return (CW.DATA.factions[s.chars[i].faction].pref[law] || 0) * dir * (i === p.lead ? 2 : 1); }) / (ids.length + 1); };
  // Yasa oylaması: kırgın ittifak karşı olduğu düzenlemeye topluca hayır der; istediği düzenlemeyi destekler
  L.lawBloc = function (s, law, to) {
    var out = { v: 0, by: [] }, t = T();
    rd(s).list.forEach(function (p) {
      if (!s.chars[p.lead] || p.m.some(function (i) { return !s.chars[i]; })) return;
      var m = L.leaning(s, p, law, to), h = L.host(s, p), n = 1 + p.m.length, v = 0;
      if (m <= -t.lawMin) v = -t.lawK * n * (0.35 + 0.65 * h) * Math.min(1, -m); else if (m >= t.lawMin) v = t.lawK * 0.7 * n * (1 - 0.6 * h) * Math.min(1, m);
      if (Math.abs(v) >= 0.005) { out.v += v; out.by.push({ lead: p.lead, m: p.m.slice(), v: v }); }
    });
    out.v = CW.clamp(out.v, -t.lawMax, t.lawMax); out.by.sort(function (a, b) { return a.v - b.v; }); return out;
  };
  L.blocName = function (s, b) { return s.chars[b.lead].name + ' ittifakı (' + (1 + b.m.length) + ' üye)'; };
  // Geçen yasa: karşı çıkan ittifak hatırlar, destekleyen memnun olur
  L.onLaw = function (s, law, to, back) {
    var n = CW.DATA.laws[law].name.toLocaleLowerCase('tr');
    if (back) { L.lawBloc(s, law, to).by.forEach(function (b) { [b.lead].concat(b.m).forEach(function (i) { L.recall(s, s.chars[i], 'law', b.v < 0 ? 2 : -4, n + ' düzenlemesinin geri çekilmesi'); }); }); return; }
    L.lawBloc(s, law, to).by.forEach(function (b) { [b.lead].concat(b.m).forEach(function (i) { L.recall(s, s.chars[i], 'law', b.v < 0 ? -4 : 3, n + (b.v < 0 ? ' düzenlemesinin itirazına rağmen çıkması' : ' düzenlemesinin çıkması')); }); });
  };
  // Atama ve uzaklaştırma: lider zayıfsa kırgın ittifak üyesinin görevden alınmasını Prezidyum'da engeller
  L.veto = function (s, id) {
    var p = s.presidium.indexOf(id) >= 0 ? L.of(s, id) : null; if (!p || p.m.length < 2 || s.power >= T().vetoPower) return null;
    return L.host(s, p) >= T().vetoHost ? 'Prezidyum onaylamıyor: ' + s.chars[p.lead].name + ' ittifakı (' + (1 + p.m.length) + ' üye), ' + s.chars[id].name + ' için verilen görevden alma kararına karşı çıkıyor. Liderlik gücü ' + T().vetoPower + ' olmalı (şu an ' + CW.fmt(s.power) + ') ya da ittifak bölünmeli.' : null;
  };
  // Ortak kırgınlık önderin liderlik desteğini büyütür
  L.resent = function (s, id) { var p = L.of(s, id); return p && p.lead === id && p.m.length ? Math.min(T().resentMax, CW.sum(p.m, function (i) { return Math.max(0, 50 - s.chars[i].loyal); }) / p.m.length * T().resentK * Math.min(1, p.m.length / 2)) : 0; };
  L.demand = function (s) {
    var P = rd(s), t = T(); if (s.t % 3 !== 2 || (P.dem !== undefined && s.t - P.dem < t.demGap) || s.decisions.some(function (d) { return /^(al_demand|amb_challenge|succession)$/.test(d.ev || ''); })) return null;
    var out = null; P.list.some(function (p) {
      if (p.m.length < 2 || s.t - p.since < t.demAge || L.host(s, p) < t.demHost) return false;
      var ids = [p.lead].concat(p.m), pl = s.pendingLaws.filter(function (l) { return L.leaning(s, p, l.law, l.to) <= -t.lawMin; })[0];
      if (pl) { out = { lead: p.lead, k: 'law', law: pl.law, to: pl.to }; return true; }
      var best = null; ids.forEach(function (i) { var c = s.chars[i]; if (c.office) return; Object.keys(s.inst).forEach(function (k) { var h = s.inst[k].head; if (k === 'party' && c.id !== p.lead || ids.indexOf(h) >= 0 || h === s.leaderId) return; var v = c.sk[CW.DATA.institutions[k].skill] + (i === p.lead ? 2 : 0); if (!best || v > best.v) best = { v: v, who: i, inst: k }; }); });
      if (best) { out = { lead: p.lead, k: 'office', who: best.who, inst: best.inst }; return true; }
      return false;
    });
    return out;
  };
  var each = function (s, x, v, txt) { var p = L.of(s, x.lead); [x.lead].concat(p ? L.allies(s, x.lead) : []).forEach(function (i) { L.recall(s, s.chars[i], 'dem', v, txt); }); };
  var weakest = function (s, x) { return L.allies(s, x.lead).map(function (i) { return s.chars[i]; }).sort(function (a, b) { return b.loyal - a.loyal || (a.id < b.id ? -1 : 1); })[0] || null; };
  var here = function (s, x) { var p = L.of(s, x.lead); return p && p.lead === x.lead ? null : 'İttifak artık dağılmış'; };
  CW.Events.DEFS.al_demand = {
    id: 'al_demand', title: 'Prezidyum\'da bir ittifak karşılık istiyor', cat: 'politics', defIdx: 1,
    text: function (s, x) {
      var a = L.allies(s, x.lead);
      return s.chars[x.lead].name + (a.length ? ', ' + names(s, a) + ' adına da' : '') + ' konuşuyor: ' + (x.k === 'law' ? 'hazırlanan "' + CW.DATA.laws[x.law].levels[x.to] + '" düzenlemesinin (' + CW.DATA.laws[x.law].name.toLocaleLowerCase('tr') + ') geri çekilmesini istiyor.' : s.inst[x.inst].name + ' başkanlığını ' + (x.who === x.lead ? 'kendisi' : s.chars[x.who].name) + ' için istiyor.') + ' Reddederseniz bunu bir sonraki oylamada ve liderlik tartışmasında hatırlayacaklar.';
    },
    opts: function (s, x) {
      var w = weakest(s, x), ld = s.chars[x.lead], law = x.k === 'law', P = CW.DATA;
      return [
        law ? { t: 'Düzenlemeyi geri çek', now: 'İttifak yatışır; düzenleme düşer, reformcular ve teknokratlar kırılır.', later: 'Aynı düzenlemeyi ileride yeniden önerebilirsiniz; ittifak yine karşı oy verir.', ok: function (s2) { return s2.pendingLaws.some(function (l) { return l.law === x.law; }) ? null : 'Düzenleme artık beklemede değil'; },
          eff: function (s2) { s2.pendingLaws = s2.pendingLaws.filter(function (l) { return l.law !== x.law; }); each(s2, x, 5, 'itiraz ettikleri düzenlemenin geri çekilmesi'); CW.Politics.factionShock(s2, { reform: -4, techno: -2 }); CW.hist(s2, ld.name + ' ittifakının baskısıyla ' + P.laws[x.law].name.toLocaleLowerCase('tr') + ' düzenlemesi geri çekildi.', 2, 'politics'); } }
          : { t: 'Makamı ver: ' + s.chars[x.who].name, now: 'İttifak yatışır; görevden alınan başkan ve hizbi kırılır.', later: 'İttifak devlet aygıtında yer edinir: kilit makam hizbinin desteğini artırır.', ok: function (s2) { var c = s2.chars[x.who]; return !c.alive || c.retired || c.arrested || s2.inst[x.inst].head === x.who ? 'Atama artık geçerli değil' : L.veto(s2, s2.inst[x.inst].head); },
          eff: function (s2) { CW.Politics.appoint(s2, x.inst, x.who); each(s2, x, 5, 'istedikleri makamın verilmesi'); } },
        { t: 'Uzlaş: hizbine kadro ve söz hakkı ver', now: 'Liderlik gücü −3; ' + P.factions[ld.faction].name + ' hizbi güçlenir.', later: 'Talep kapanmaz, ertelenir: koşullar sürerse yıllar sonra yeni bir faturayla dönerler.', eff: function (s2) { s2.power = Math.max(0, s2.power - 3); var m = {}; m[ld.faction] = 5; CW.Politics.factionShock(s2, m); s2.factions[ld.faction].str += 0.01; CW.Politics.normFac(s2); each(s2, x, 1, 'talepleri için uzlaşılması'); } },
        { t: 'Reddet', now: 'Liderlik gücü +1; ittifakın bütün üyeleri kırılır.', later: 'Önderin liderlik için topladığı destek büyür; zayıflarsanız açık meydan okuma gelebilir.', eff: function (s2) { s2.power = Math.min(100, s2.power + 1); each(s2, x, -7, 'taleplerinin reddedilmesi'); lift(s2, ld, 8); } },
        { t: 'İttifakı böl' + (w ? ' (yanınıza çekilecek üye: ' + w.name + ')' : ''), now: w ? w.name + ' ittifaktan ayrılır; ' + ld.name + ' ihaneti size yazar.' : 'Koparılacak müttefik yok.', later: 'İkisi on yıl yeniden ittifak kurmaz; önder daha yalnız ama daha kararlı bir rakip olur.', ok: function (s2) { return here(s2, x) || (s2.power < 40 ? 'Liderlik gücü en az 40 olmalı' : null); },
          eff: function (s2) { var p = L.of(s2, x.lead), c = weakest(s2, x); if (!p || !c) return; st(s2).bet[pk(x.lead, c.id)] = s2.t; p.m.splice(p.m.indexOf(c.id), 1); L.recall(s2, c, 'dem', 7, 'liderin güvenini kazanması'); L.recall(s2, ld, 'dem', -8, 'müttefiki ' + c.name + ' için yapılan pazarlık'); lift(s2, ld, 3); if (!p.m.length) st(s2).list.splice(st(s2).list.indexOf(p), 1); CW.hist(s2, c.name + ', ' + ld.name + ' ittifakından koparıldı.', 1, 'politics'); } }
      ];
    }
  };

  // ---------- Aylık adım ----------
  L.month = function (s) {
    if (!CW.Ambition) return;
    if (s.flags.destalin && !s.flags.alDest) { s.flags.alDest = 1; if (s.t > 0) L.event(s, 'destalin'); }
    var P = st(s), gone = P.list.some(function (p) { return s.presidium.indexOf(p.lead) < 0 || p.lead === s.leaderId || p.m.some(function (i) { return s.presidium.indexOf(i) < 0 || i === s.leaderId; }); });
    if (gone || s.t % 3 === 0) L.rebuild(s);
    var Dm = L.demand(s); if (Dm) { P.dem = s.t; CW.Events.fire(s, 'al_demand', Dm); }
    var R = L.race(s); if (R) { s.flags.heirAt = s.t; CW.Events.fire(s, 'heir_race', R); }
  };
  L.race = function (s) {
    var ld = CW.leader(s), ago = s.flags.heirAt ? s.t - s.flags.heirAt : 999, old = CW.Cap.aged(s) > 0; if (!ld || ld.alive === false || s.t % 3 !== 1 || ago < T().raceGap && !(old && ago >= T().raceOld && !CW.Events.busy(s))) return null; // V0.12: hasta liderde yarış daha erken döner
    var term = s.leaders[s.leaders.length - 1], ten = s.t - term.from, age = CW.age(s, ld); if (term.to !== null || ten < 36) return null; var due = ten >= T().raceTenure || age >= T().raceAge;
    var C = CW.Politics.successionCandidates(s); if (C.length < 2) return null;
    // V0.10.3: çizgiye karşı güçlü aday; aynı dosya, aynı aralık. Yoğun yılda bekler.
    var op = CW.Heritage && s.line && !CW.Events.busy(s) && CW.Heritage.odds(s, C[0].c).reject >= CW.TUNE.heritage.opAt && CW.Heritage.align(s, C[0].c) < 0.5;
    if (!op && (!due || C[0].score - C[1].score > T().raceClose) || s.decisions.some(function (d) { return d.ev === 'succession' || d.ev === 'heir_race'; })) return null;
    return { a: C[0].c.id, b: C[1].c.id, age: age, ten: Math.floor(ten / 12), strong: s.power >= 60 ? 1 : 0, op: op ? 1 : 0, old: old ? 1 : 0 };
  };
  var ok2 = function (s, x) { var ok = function (i) { var c = s.chars[i]; return c && c.alive && !c.retired && !c.arrested && s.presidium.indexOf(i) >= 0 && i !== s.leaderId; }; return ok(x.a) && ok(x.b) ? null : 'Adaylardan biri artık Prezidyum\'da değil'; };
  var lift = function (s, c, v) { if (c.goal) c.goal.boost = (c.goal.boost || 0) + v; };
  var pick = function (s, x, w, l) {
    if (ok2(s, x)) return; var a = s.chars[x[w]], b = s.chars[x[l]], m = {}; Object.values(s.chars).forEach(function (c) { if (c.heir) delete c.heir; });
    a.heir = s.t + 1; lift(s, a, T().heirBoost); L.recall(s, a, 'heir', 5, 'veliaht gösterilmesi'); L.recall(s, b, 'heir', -6, 'veliaht yarışında geçilmesi'); L.allies(s, b.id).forEach(function (i) { if (i !== a.id) L.recall(s, s.chars[i], 'heir', -3, CW.ek(b.name, 'in') + ' veliaht yarışında geçilmesi'); });
    if (a.faction !== b.faction) { m[a.faction] = 4; m[b.faction] = -4; CW.Politics.factionShock(s, m); } CW.hist(s, a.name + ' veliaht olarak öne çıkarıldı.', 2, 'politics');
  };
  var nm = function (s, i) { return s.chars[i] ? s.chars[i].name : 'aday'; };
  CW.Events.DEFS.heir_race = {
    id: 'heir_race', title: 'Veliaht yarışı', cat: 'politics', defIdx: 0,
    text: function (s, x) {
      var al = function (i) { var a = L.allies(s, i); return a.length ? ' (yanında ' + names(s, a) + ')' : ''; };
      if (x.op) return 'Sekreterlik uyarıyor: en güçlü halef adayı ' + nm(s, x.a) + al(x.a) + ' Moskova\'nın çizgisinden (' + CW.Line.NAME[CW.Line.cur(s)].toLocaleLowerCase('tr') + ') farklı düşünüyor. Neden: ' + (CW.Heritage.odds(s, s.chars[x.a]).why.slice(0, 2).join(', ') || 'kendi görüşü') + '. Başa geçerse çizgiyi reddetmesi beklenir. En yakın rakibi ' + nm(s, x.b) + al(x.b) + '.';
      return (x.strong ? 'Liderliğiniz güçlü; tam da bu yüzden kimse sizinle değil, sizden sonrası için yarışıyor. ' : 'Prezidyum sizden sonrasını konuşuyor. ') + 'Neden şimdi: ' + (x.old ? 'sağlığınız bozuk, ' : '') + (x.age >= T().raceAge ? x.age + ' yaşındasınız' : x.ten + ' yıldır görevdesiniz') + ' ve iki adayın desteği birbirine yakın. ' + nm(s, x.a) + al(x.a) + ' ile ' + nm(s, x.b) + al(x.b) + ' şimdiden taraftar topluyor.';
    },
    opts: function (s, x) {
      return [
        { t: 'Dengele: kimseyi öne çıkarma, yarış sürsün', now: 'Liderlik gücü −1; ikisi de taraftar toplamayı sürdürür.', later: 'Liderliğiniz zayıflarsa liderliğe oynayan adayın desteği daha hızlı büyür.', eff: function (s2, x2) { s2.power = Math.max(0, s2.power - 1); if (!ok2(s2, x2)) { lift(s2, s2.chars[x2.a], 3); lift(s2, s2.chars[x2.b], 3); } } },
        { t: 'Destekle: ' + nm(s, x.a) + ' veliaht olsun', ok: ok2, now: nm(s, x.a) + ' memnun; ' + nm(s, x.b) + ' ve müttefikleri kırgın.', later: 'Halef seçiminde adaylığı güçlenir. Ama siz zayıflarsanız en hazır rakip de o olur.', eff: function (s2, x2) { pick(s2, x2, 'a', 'b'); } },
        { t: 'Destekle: ' + nm(s, x.b) + ' veliaht olsun', ok: ok2, now: nm(s, x.b) + ' memnun; ' + nm(s, x.a) + ' ve müttefikleri kırgın.', later: 'Halef seçiminde adaylığı güçlenir. Ama siz zayıflarsanız en hazır rakip de o olur.', eff: function (s2, x2) { pick(s2, x2, 'b', 'a'); } },
        { t: 'İkisini de uyar: halef konusu kapandı', ok: ok2, now: 'Liderlik gücü +3; ikisi de kırılır.', later: 'Ortak kırgınlık, iki rakibi aynı ittifakta buluşturabilir.', eff: function (s2, x2) { s2.power = Math.min(100, s2.power + 3); ['a', 'b'].forEach(function (k) { L.recall(s2, s2.chars[x2[k]], 'heirstop', -4, 'halef tartışmasının kapatılması'); }); } }
      ].concat(x.op ? [{ t: 'Önünü kes: ' + nm(s, x.a) + ' Prezidyum\'dan çıkarılsın', danger: true, ok: function (s2, x2) { var c = s2.chars[x2.a]; return ok2(s2, x2) || L.veto(s2, x2.a) || (c.amb > 0.7 && s2.power < 35 ? 'Prezidyum çoğunluğu bunu desteklemiyor (liderlik gücü 35 altında)' : null); }, now: CW.DATA.factions[s.chars[x.a].faction].name + ' hizbi öfkelenir ve zayıflar; müttefikleri bunu unutmaz.', later: 'Çizginin devam etme şansı artar. Yerini Sekreterlik kadro politikasına göre doldurur.', eff: function (s2, x2) { CW.Politics.demote(s2, x2.a, false); } }] : []);
    }
  };
  L.succession = function (s, c) { return T().succ * L.following(s, c.id) + (c.heir ? T().heir : 0); };

  // ---------- Oyuncunun gördüğü ----------
  L.view = function (s) {
    var sec = s.chars[s.inst.security.head], eye = !!(sec && sec.loyal >= 55);
    return { list: rd(s).list.filter(function (p) { return eye || s.t - p.since >= 12; }).map(function (p) { return { lead: s.chars[p.lead], m: p.m.map(function (i) { return s.chars[i]; }), why: p.why, since: p.since }; }), hidden: !eye && rd(s).list.some(function (p) { return s.t - p.since < 12; }) };
  };
  L.memView = function (s, c) { return (c.mem || []).filter(function (m) { return Math.abs(weight(s, m)) >= 1; }).map(function (m) { return { txt: m.txt, v: CW.round(weight(s, m), 0), t: m.t }; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }); };
  // Karar seçeneğinin Prezidyum'daki karşılığı (yalnızca gerçekten uygulanan etkiler)
  L.OPT = { destalin: { 0: 'destalin' }, sat_crisis: { 2: 'satCrush', 3: 'satCrush' } };
  L.optLine = function (s, d, i) {
    if (d.ev === 'amb_challenge' && i > 0 || d.ev === 'amb_denounce' && i === 1) { var id = d.ev === 'amb_challenge' ? d.ctx.c : d.ctx.tgt; return s.chars[id] ? L.removeNote(s, id) : ''; }
    var k = L.OPT[d.ev] && L.OPT[d.ev][i], S = k ? L.stance(s, k) : null; if (!S) return '';
    return (S.against ? S.against + ' karşı çıkacak' : '') + (S.against && S.forr ? '; ' : '') + (S.forr ? S.forr + ' destekliyor' : '');
  };
})();
