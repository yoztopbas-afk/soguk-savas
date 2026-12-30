// V0.9 (§20): dünya haritasının yeni katmanları.
//  - "Bölgesel ilişkiler": seçili ülkenin dostları, rakipleri, ticaret ortakları ve tehditleri (CW.Ties.summary);
//    SSCB ve ABD seçili ülkeye karşı güvenle renklenir.
//  - "Kutuplar": çok kutuplu nüfuz — Sovyet ve Batı blokları, bağımsız kutuplar (CW.Region, s.rpow.poles) ve
//    kutupların etki alanları (kutba güvenen ve ticaretle bağlı ülkeler), bölgesel güçler.
// Yalnız arayüz: kayda bir şey yazmaz.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, Mp = CW.Map, MC = CW.MapColor;
  var $ = function (id) { return document.getElementById(id); };
  Mp.MODES.regional = 'Bölgesel ilişkiler';
  Mp.MODES.poles = 'Kutuplar';
  var POLEC = ['#5F7F55', '#4F7A7A', '#7A5A8A', '#7D6B4F', '#5A6E8C'];
  var BASE = '#E2DACB';
  var ownerOf = function (s, tid) { return CW.Land.owner(s, tid) || tid; };
  var selOwner = function (s) { if (!Mp.sel) return null; var o = ownerOf(s, Mp.sel); return o && s.countries[o] && s.countries[o].alive ? o : null; };

  // ---------- Bölgesel ilişkiler ----------
  var relCache = { key: null, m: null };
  var relMap = function (s, X) {
    var key = X + '|' + s.t; if (relCache.key === key) return relCache.m;
    var m = {}, S = CW.Ties ? CW.Ties.summary(s, X) : { friends: [], rivals: [], trade: [], threats: [] };
    S.trade.forEach(function (x) { m[x.id] = { k: 'trade', v: x.v }; });
    S.friends.forEach(function (x) { m[x.id] = { k: 'friend', v: x.v }; });
    S.rivals.forEach(function (x) { m[x.id] = { k: 'rival', v: x.v }; });
    (S.threats || []).forEach(function (x) { m[x.id || x] = { k: 'threat', v: x.v || 50 }; });
    relCache = { key: key, m: m }; return m;
  };
  MC.regional = function (s, tid) {
    var o = ownerOf(s, tid), X = selOwner(s); if (!X) return MC.mix(BASE, MC.ident(o), 0.18);
    if (o === X) return '#3A3F44';
    if ((o === 'SU' || o === 'USA') && s.rel[X]) { var tr = s.rel[X][o].trust; return MC.scale3('#3E4C5C', '#E6DCC4', '#6F8A4E', CW.clamp((tr + 100) / 200, 0, 1)); }
    var r = relMap(s, X)[o]; if (!r) return BASE;
    if (r.k === 'friend') return MC.mix('#C9D3B4', '#5F7F55', CW.clamp((r.v - 25) / 60, 0, 1));
    if (r.k === 'rival') return MC.mix('#E2B9A6', '#8E1F1F', CW.clamp((r.v - 30) / 60, 0, 1));
    if (r.k === 'threat') return '#6B1C1C';
    return MC.mix('#E6DCC4', '#9C8A6A', CW.clamp(r.v / 80, 0, 1));
  };

  // ---------- Kutuplar ----------
  var poleCache = { key: null, m: null };
  MC.poleOf = function (s, id) {
    var key = s.t + '|' + (s.rpow ? s.rpow.poles.join(',') : ''); if (poleCache.key !== key) {
      var m = {}, P = s.rpow ? s.rpow.poles : [];
      P.forEach(function (p, i) { m[p] = { p: p, i: i, core: true }; });
      if (P.length && s.ties) Object.keys(s.ties).forEach(function (k) {
        var pr = k.split('|'), r = s.ties[k];
        for (var i = 0; i < 2; i++) { var p = pr[i], j = pr[1 - i]; if (P.indexOf(p) < 0 || P.indexOf(j) >= 0) continue; if (r.tr[1 - i] > 35 && r.trade > 12 && (!m[j] || m[j].v < r.tr[1 - i])) m[j] = { p: p, i: P.indexOf(p), v: r.tr[1 - i] }; }
      });
      poleCache = { key: key, m: m };
    }
    return poleCache.m[id] || null;
  };
  MC.poles = function (s, tid) {
    var o = ownerOf(s, tid); if (o === 'SU') return MC.C.su; if (o === 'USA') return MC.C.us;
    var c = s.countries[o]; if (!c) return MC.C.none;
    var b = MC.bloc(s, o), P = MC.poleOf(s, o); if (b === 'china' || b === 'chinaLean') return MC.C[b]; // V0.12.1: üçüncü güç merkezi iki haritada da aynı renkte
    if (P && P.core) return POLEC[P.i % POLEC.length];
    if (b === 'sat' || b === 'ally') return MC.C[b];
    if (b === 'west') return MC.C.west;
    if (P) return MC.mix('#E6DCC4', POLEC[P.i % POLEC.length], 0.55);
    if (b === 'partner' || b === 'redOther') return MC.mix('#E6DCC4', MC.C.su, 0.35);
    if (b === 'westLean') return MC.mix('#E6DCC4', MC.C.west, 0.4);
    if (CW.Region && CW.Region.isRegional(s, o)) return '#A39C8C';
    return BASE;
  };

  U.hook('legend', function () {
    var s = U.s, el = $('legend'); if (!s || !el) return;
    if (Mp.mode === 'regional') {
      var X = selOwner(s);
      el.insertAdjacentHTML('beforeend', (X ? '<div class="small"><b>' + E(CW.cname(s, X)) + '</b> için</div>' : '<div class="muted small">Haritadan bir ülke seçin: dostları, rakipleri, ticaret ortakları ve tehditleri gösterilir.</div>') +
        [['#5F7F55', 'Dost (güven)'], ['#8E1F1F', 'Rakip / düşmanlık'], ['#6B1C1C', 'Tehdit'], ['#9C8A6A', 'Ticaret ortağı'], ['#3A3F44', 'Seçili ülke']].map(function (r) { return '<div class="row"><span class="sw" style="background:' + r[0] + '"></span>' + r[1] + '</div>'; }).join('') +
        '<div class="muted small">SSCB ve ABD, seçili ülkenin onlara güvenine göre renklenir (mavi-gri: güvensiz, yeşil: güvenli).</div>');
    }
    if (Mp.mode === 'poles') {
      var P = s.rpow ? s.rpow.poles : [], T3 = CW.Pole && CW.Pole.cur(s);
      el.insertAdjacentHTML('beforeend', [[MC.C.su, 'Sovyetler Birliği'], [MC.C.sat, 'Sovyet uyduları ve müttefikleri'], [MC.C.us, 'ABD'], [MC.C.west, 'Batı ittifakları']].concat(T3 ? ['china', 'chinaLean'].map(function (k) { return [MC.C[k], E(MC.blocName(s, k))]; }) : []).map(function (r) { return '<div class="row"><span class="sw" style="background:' + r[0] + '"></span>' + r[1] + '</div>'; }).join('') +
        P.map(function (p, i) { return MC.bloc(s, p) === 'china' ? '' : '<div class="row"><span class="sw" style="background:' + POLEC[i % POLEC.length] + '"></span>' + E(CW.cname(s, p)) + ' (bağımsız kutup) ve etki alanı</div>'; }).join('') +
        '<div class="row"><span class="sw" style="background:#A39C8C"></span>Bölgesel güç</div>' +
        '<div class="muted small">' + (P.length || T3 ? 'Kutup: yüksek güç puanı, yüksek egemenlik ve kendisine güvenen, ticaretle bağlı en az üç ülke.' : 'Şu an iki kutup dışında bağımsız bir güç merkezi yok; koşullar oluşursa (güç, egemenlik, etki alanı) yenileri doğar.') + '</div>');
    }
  });
  U.hook('mapInfo', function (h, tid) {
    var s = U.s; if (!s) return h; var o = ownerOf(s, tid);
    if (Mp.mode === 'regional') { var X = selOwner(s); if (!X || o === X) return h; var r = relMap(s, X)[o]; return h + '<br><span class="tl">' + E(CW.cname(s, X)) + ' ile</span> ' + (r ? { friend: 'dost', rival: 'rakip', threat: 'tehdit', trade: 'ticaret ortağı' }[r.k] : (o === 'SU' || o === 'USA') && s.rel[X] ? 'güven ' + CW.fmt(s.rel[X][o].trust) : 'belirgin ilişki yok'); }
    if (Mp.mode === 'poles') { var P = MC.poleOf(s, o), sc = s.rpow && s.rpow.sc[o]; return h + (P ? '<br><span class="tl">Kutup</span> ' + E(CW.cname(s, P.p)) + (P.core ? '' : ' etki alanı') : '') + (sc ? '<br><span class="tl">Güç puanı</span> ' + CW.fmt(sc) : ''); }
    return h;
  });
  // Bölgesel kipte seçim değişince yeniden boya
  U.hook('mapSelect', function (tid) { if (Mp.mode === 'regional' && Mp._rsel !== tid) { Mp._rsel = tid; Mp.recolor(); } });
})();

// V0.9 (§21): tarih kitabı — dünyanın dönüşümü, lider bölümlerinde neden-sonuç, kampanya kapanınca "Arşivler açıldı".
// Anlatım yalnız oyunun kayıtlarından (s.history, istatistikler, planlar) türetilir; oyun sürerken yabancı ülkelerin
// gizli değerleri yazılmaz (yalnız kamuya açık olaylar ve oyuncunun bilgisi). Arşiv eki yalnız kampanya kapanınca.
(function () {
  'use strict';
  var U = CW.UI, E = CW.esc;
  var f1 = function (v) { return CW.fmt(v, 1); };
  var dec = function (t) { var y = CW.year(t); return Math.floor(y / 10) * 10; };
  var PAT = [
    ['regime', /darbe|devrim|yönetim değişti|rejim|iktidara|devrildi|cunta|seçimleri kazandı|iç savaş/i, 'Rejim değişiklikleri'],
    ['power', /kutup|güç merkezi|bölgesel güç/i, 'Yeni güç merkezleri'],
    ['war', /savaş|ateşkes|barış|işgal|konferans/i, 'Savaşlar ve barışlar'],
    ['org', /kuruldu|dağıldı|üye oldu|ayrıldı|ittifak/i, 'Kuruluşlar ve ittifaklar'],
    ['indep', /bağımsız/i, 'Bağımsızlıklar']
  ];
  U.worldBook = function (s) {
    var H = s.history.filter(function (h) { return (h.cat === 'world' || h.cat === 'military' || h.cat === 'diplomacy') && h.imp >= 2; }), by = {};
    H.forEach(function (h) { var k = null; for (var i = 0; i < PAT.length; i++) if (PAT[i][1].test(h.text)) { k = PAT[i][0]; break; } if (!k) return; var d = dec(h.t); (by[d] = by[d] || {}); (by[d][k] = by[d][k] || []).push(h); });
    var out = '<p>Bu bölüm dünyanın kendi gidişatını anlatır: rejimler, yeni güç merkezleri, savaşlar ve barışlar, kuruluşlar ve bağımsızlıklar. Yalnızca kamuya açık ve kayda geçmiş gelişmeler yazılır.</p>';
    Object.keys(by).sort().forEach(function (d) {
      out += '<h4>' + CW.ek(d, 'ler') + '</h4>';
      PAT.forEach(function (P) { var L = by[d][P[0]]; if (!L) return; out += '<div class="small"><b>' + P[2] + '</b> (' + L.length + '): ' + L.slice(0, 6).map(function (h) { return CW.year(h.t) + ' — ' + E(h.text); }).join(' · ') + (L.length > 6 ? ' …' : '') + '</div>'; });
    });
    var R = s.rpow; if (R) {
      var top = Object.keys(R.sc).sort(function (a, b) { return R.sc[b] - R.sc[a]; }).slice(0, 8);
      out += '<h4>Bugünkü güç dengesi</h4><p class="small">İki süper gücün ardından en güçlü devletler (güç puanı: ekonomi, nüfus, ordu, istikrar, diplomatik ağ): ' + top.map(function (id) { return E(CW.cname(s, id)) + ' ' + CW.fmt(R.sc[id]) + (R.poles.indexOf(id) >= 0 ? ' (bağımsız kutup)' : CW.Region.isRegional(s, id) ? ' (bölgesel güç)' : ''); }).join(', ') + '.</p>';
    }
    var st = s.stats, a = st[0], b = st[st.length - 1];
    if (a && b && a.gdp && s.us) out += '<p class="small">Ekonomik denge: Sovyet ekonomisinin büyüklüğü ' + CW.ek(CW.dateStr(a.t), 'den') + ' bu yana ' + f1(b.gdp / a.gdp) + ' katına çıktı.</p>';
    var pl = s.plan && s.plan.done ? s.plan.done.length : 0, sci = (s.sci.done || []).length;
    out += '<p class="small">Sovyet dış politikasının uzun vadeli izi: ' + (s.treaties || []).filter(function (t) { return t.status === 'active' && t.parties.indexOf('SU') >= 0; }).length + ' yürürlükte anlaşma, ' + Object.values(s.countries).filter(function (c) { return c.alive && ['satellite', 'ally', 'dependent'].indexOf(c.suStatus) >= 0; }).length + ' müttefik ve uydu; ' + pl + ' beş yıllık plan, ' + sci + ' tamamlanan bilim projesi.</p>';
    return out;
  };
  // Lider bölümünde neden-sonuç: büyüme ve planlar, ortaklıklar ve bedeller, halefe kalan ülke
  U.leaderCauses = function (s, L, st, end, t1) {
    if (!st || !end || !st.gdp) return '';
    var yrs = Math.max(0.5, (t1 - L.from) / 12), g = Math.pow(end.gdp / st.gdp, 1 / yrs) - 1, lines = [];
    var plans = (s.plan && s.plan.done || []).filter(function (p) { return p.leader === L.name; });
    if (plans.length) lines.push('Büyüme yılda %' + f1(g * 100) + '. Bu dönemde biten planlar: ' + plans.map(function (p) { return p.n + '. plan (' + CW.Plan.ORIENT[p.orient].name.toLocaleLowerCase('tr') + ', ' + CW.Plan.AMB[p.amb].toLocaleLowerCase('tr') + ') %' + Math.round(p.F * 100) + (p.rev ? ', revize' : ''); }).join('; ') + '.');
    else lines.push('Büyüme yılda %' + f1(g * 100) + '.');
    var H = s.history.filter(function (h) { return h.t >= L.from && h.t <= t1; });
    var dip = H.filter(function (h) { return h.cat === 'diplomacy' && h.imp >= 2 && /imzalandı|statü|müttefik|ortak/i.test(h.text) && /SSCB|Sovyet/.test(h.text); });
    if ((end.allies || 0) !== (st.allies || 0) || dip.length) lines.push('Ortaklıklar: müttefik ve uydu sayısı ' + (st.allies || 0) + ' → ' + (end.allies || 0) + (dip.length ? '; belirleyici adımlar: ' + dip.slice(0, 3).map(function (h) { return E(h.text); }).join(' ') : '') + '.');
    var cost = H.filter(function (h) { return h.imp >= 3 && /kriz|kıtlık|ayaklanma|grev|bozgun|kayıp|yaptırım|ambargo/i.test(h.text); });
    if (cost.length) lines.push('Bedel doğuran gelişmeler: ' + cost.slice(0, 3).map(function (h) { return CW.year(h.t) + ' — ' + E(h.text); }).join(' · ') + '.');
    var left = [];
    if (end.res < 500) left.push('döviz rezervi tükenmek üzere'); if (end.dd > end.gdp * 0.4) left.push('iç borç ağır'); if (end.sat < 40) left.push('halk hoşnutsuz'); if (end.ls < (st.ls || 0)) left.push('yaşam standardı dönem başının gerisinde');
    lines.push('Halefe kalan ülke: ' + (left.length ? left.join(', ') + '.' : 'belirgin bir kriz devralınmadı.') + ' Millî gelir ' + CW.fmt(st.gdp) + ' → ' + CW.fmt(end.gdp) + ', memnuniyet ' + CW.fmt(st.sat) + ' → ' + CW.fmt(end.sat) + '.');
    return '<h4>Neden ve sonuç</h4><ul class="small">' + lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>';
  };
  // Arşivler açıldı: gerçek dünya durumu ve bilgimizle karşılaştırma (yalnız kampanya kapanınca)
  U.archBook = function (s) {
    var K = CW.Know, out = '<p>Kampanya kapandı; arşivler açıldı. Aşağıda yabancı ülkelerin gerçek durumu ve son raporlarımızın ne kadar isabetli olduğu yer alıyor. Oyun sürerken bu bilgilere erişim yoktu.</p>';
    var ids = Object.keys(s.countries).filter(function (id) { var c = s.countries[id]; return c.alive && id !== 'SU' && !/^(INS|REB|MUJ)_/.test(id); }).sort(function (a, b) { return s.countries[b].gdp - s.countries[a].gdp; }).slice(0, 24);
    var miss = 0, n = 0;
    out += '<table class="small lgtab"><tr><th>Ülke</th><th>Gerçek istikrar</th><th>Son raporumuz</th><th>İktidar koalisyonu (gerçek)</th><th>Yabancı gizli faaliyet</th></tr>' + ids.map(function (id) {
      var c = s.countries[id], k = K ? K.num(s, id, 'stab') : { hidden: true }, inR = !k.hidden && c.stab >= k.lo - 1e-9 && c.stab <= k.hi + 1e-9;
      if (!k.hidden) { n++; if (!inR) miss++; }
      var coal = c.pol ? c.pol.coal.map(function (x) { return CW.Polity.TYPES[x] ? CW.Polity.TYPES[x].n : x; }).join(', ') : '—';
      var cia = s.cia && s.cia.prog[id] ? 'CIA: ' + (CW.Polity.TYPES[s.cia.prog[id].fund] ? CW.Polity.TYPES[s.cia.prog[id].fund].n.toLocaleLowerCase('tr') : s.cia.prog[id].fund) + ' destekleniyor' : '';
      return '<tr><td>' + E(c.name) + '</td><td>' + CW.fmt(c.stab * 100) + '</td><td>' + (k.hidden ? '<span class="muted">rapor yok</span>' : CW.fmt(k.lo * 100) + '–' + CW.fmt(k.hi * 100) + (inR ? '' : ' <b class="neg">yanıldık</b>') + (k.mj ? ' <span class="muted">(hatalı değerlendirme)</span>' : '')) + '</td><td>' + E(coal) + '</td><td>' + (cia || '<span class="muted">—</span>') + '</td></tr>';
    }).join('') + '</table>';
    if (n) out += '<p class="small">Raporlarımızın gerçek istikrarı aralığa alma oranı: %' + Math.round((n - miss) / n * 100) + ' (' + (n - miss) + '/' + n + ').</p>';
    var A = s.cia && s.cia.arch || []; if (A.length) out += '<h4>CIA operasyonları (tüm kampanya)</h4><p class="small">' + A.slice(-30).map(function (x) { return CW.year(x.t0) + ' ' + E(CW.cname(s, x.id)); }).join(', ') + (A.length > 30 ? ' (son 30 / ' + A.length + ')' : '') + '.</p>';
    if (s.us) out += '<p class="small">ABD\'nin gerçek askerî gücü ' + CW.fmt(s.us.mil) + ', savunma payı %' + f1((s.us.defense || 0) * 100) + '; Sovyet askerî gücü ' + CW.fmt(s.countries.SU.mil) + '.</p>';
    return out;
  };
})();
