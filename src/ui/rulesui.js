// V0.11.1: Dosyalar ekranındaki "Kalıcı kurallar" bölümü ve dosya kartındaki "Bundan sonra hep böyle yap" kutusu.
// Hesap ve uygulama sim/rules.js'tedir; işaretlenen kutular (U.ruleTick) kayda yazılmaz.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, R = CW.Rules;
  U.ruleTick = {}; U.ruleOpts = { renew: 1, ask: 1, org: 0, inst: 2 };
  var PICK = { home: [[0, 'Bakanlık seçsin'], [1, 'Sınıra sığanların hepsi'], [2, 'Yatırım yapma']], renew: [[1, 'Yardımsız uzat'], [0, 'Yardım da sürsün']], ask: [[1, 'Bu adım olmadan sürdür'], [0, 'İzin ver']], org: [[0, 'Sübvansiyon sürsün'], [1, 'Dünya fiyatına geçilsin']], inst: [[2, 'Uzlaşma'], [1, 'Ekonomi yönetimi haklı'], [0, 'İsteyen kurum haklı (savunma ya da bilim)']] };
  U.ruleBox = function (s, d) {
    var k = R.of(d); if (!k) return ''; if (R.get(s, k)) { var ow = R.openWhy(s, d); return ow ? '<div class="small muted" id="ruleOpen">' + E(ow) + '</div>' : ''; } var K = R.K[k], hb = R.habit(s, d);
    return '<label class="small rulebox' + (hb ? ' rulehot' : '') + '">' + (hb ? 'Bu dosyaya ' + hb.n + ' kez üst üste aynı cevabı verdiniz: <b>' + E(hb.opt) + '</b>.<br>' : '') + '<input type="checkbox" data-c="ruleTick" data-v="' + d.id + '"' + (U.ruleTick[d.id] ? ' checked' : '') + '> <b>Bundan sonra hep böyle yap</b> <span class="muted">Vereceğiniz cevap kalıcı kural olur' + (K.unit ? ': yılda en çok ' + CW.fmt(R.def(s, k), k === 'rival' ? 0 : 1) + ' ' + K.unit + ', aşarsa size sorulur' : '') + '.</span></label>';
  };
  H.ruleTick = function (el) { U.ruleTick[el.dataset.v] = el.checked; };
  U.ruleBlock = function (s) {
    return '<h3>Kalıcı kurallar</h3><div class="card"><p class="small">Rutin dosyaları bir kez verdiğiniz karara göre kapatır. Kuralla kapanan dosya ilerlemeyi durdurmaz, yıl sonunda tek satırlık özet gelir. Kritik dosyalar hiçbir zaman kurala girmez.</p>' +
      R.view(s).map(function (r) { return '<div class="rule"><label><input type="checkbox" data-c="ruleSet" data-v="' + r.k + '"' + (r.on ? ' checked' : '') + '> <b>' + E(r.name) + '</b></label>' + (PICK[r.k] ? ' <select data-c="ruleOpt" data-v="' + r.k + '" aria-label="Kuralın cevabı">' + PICK[r.k].map(function (o) { return '<option value="' + o[0] + '"' + ((r.on ? r.i : U.ruleOpts[r.k]) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' : '') + (r.unit ? ' <label class="small">yılda en çok <input type="number" min="0" step="' + (r.k === 'rival' ? 100 : 0.5) + '" value="' + CW.round(r.cap, 1) + '" data-c="ruleCap" data-v="' + r.k + '" style="width:80px"> ' + r.unit + '</label>' : '') + (r.on && r.k !== 'renew' && r.opt && r.opt !== 'yatırım programı' && !PICK[r.k] && r.opt !== 'kalkınma yardımı' ? ' <span class="small">Cevap: <b>' + E(r.opt) + '</b></span>' : '') + (r.on && r.n ? ' <span class="small">bu yıl ' + r.n + ' dosya' + (r.v ? ', ' + CW.fmt(r.v, r.k === 'rival' ? 0 : 1) + ' ' + r.unit : '') + '</span>' : '') + '<div class="muted small">' + E(r.note) + '</div></div>'; }).join('') +
      (s.rules && s.rules.log.length ? '<details><summary class="small">Kuralla kapanan son dosyalar</summary>' + s.rules.log.slice(0, 12).map(function (l) { return '<div class="small"><span class="muted">' + CW.dateStr(l.t) + '</span> ' + E(l.txt) + '</div>'; }).join('') + '</details>' : '') + '</div>';
  };
  var put = function (r) { if (r.ok) R.month(U.s); U.res(r); };
  H.ruleSet = function (el) { var k = el.dataset.v; put(R.set(U.s, k, el.checked, PICK[k] ? U.ruleOpts[k] : undefined)); };
  // Kuralın cevabı: kural kapalıyken yalnız seçim hatırlanır, açılınca uygulanır
  H.ruleOpt = function (el) { var k = el.dataset.v; U.ruleOpts[k] = +el.value; if (R.get(U.s, k)) put(R.set(U.s, k, true, U.ruleOpts[k])); };
  H.ruleCap = function (el) { var k = el.dataset.v; if (!R.get(U.s, k)) return U.toast('Sınır, kural açılınca geçerli olur; önce kutuyu işaretleyin'); put(R.set(U.s, k, Math.max(0, +el.value || 0))); };
  U.hook('setState', function () { U.ruleTick = {}; U.ruleOpts = { renew: 1, ask: 1, org: 0, inst: 2 }; });
  U.LOG_SKIP.push('ruleTick');
})();
