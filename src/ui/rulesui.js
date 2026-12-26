// V0.11.1: Dosyalar ekranındaki "Kalıcı kurallar" bölümü ve dosya kartındaki "Bundan sonra hep böyle yap" kutusu.
// Hesap ve uygulama sim/rules.js'tedir; işaretlenen kutular (U.ruleTick) kayda yazılmaz.
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc, R = CW.Rules;
  U.ruleTick = {}; U.renewOpt = 1;
  U.ruleBox = function (s, d) {
    var k = R.of(d); if (!k || R.get(s, k)) return ''; var K = R.K[k];
    return '<label class="small rulebox"><input type="checkbox" data-c="ruleTick" data-v="' + d.id + '"' + (U.ruleTick[d.id] ? ' checked' : '') + '> <b>Bundan sonra hep böyle yap</b> <span class="muted">Vereceğiniz cevap kalıcı kural olur' + (K.unit ? ': yılda en çok ' + CW.fmt(R.def(s, k), k === 'rival' ? 0 : 1) + ' ' + K.unit + ', aşarsa size sorulur' : '') + '.</span></label>';
  };
  H.ruleTick = function (el) { U.ruleTick[el.dataset.v] = el.checked; };
  U.ruleBlock = function (s) {
    return '<h3>Kalıcı kurallar</h3><div class="card"><p class="small">Rutin dosyaları bir kez verdiğiniz karara göre kapatır. Kuralla kapanan dosya ilerlemeyi durdurmaz, yıl sonunda tek satırlık özet gelir. Kritik dosyalar hiçbir zaman kurala girmez.</p>' +
      R.view(s).map(function (r) { return '<div class="rule"><label><input type="checkbox" data-c="ruleSet" data-v="' + r.k + '"' + (r.on ? ' checked' : '') + '> <b>' + E(r.name) + '</b></label>' + (r.k === 'renew' ? ' <select data-c="ruleOpt" data-v="renew" aria-label="Uzatma biçimi">' + [[1, 'Yardımsız uzat'], [0, 'Yardım da sürsün']].map(function (o) { return '<option value="' + o[0] + '"' + ((r.on ? r.i : U.renewOpt) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' : '') + (r.unit ? ' <label class="small">yılda en çok <input type="number" min="0" step="' + (r.k === 'rival' ? 100 : 0.5) + '" value="' + CW.round(r.cap, 1) + '" data-c="ruleCap" data-v="' + r.k + '" style="width:80px"> ' + r.unit + '</label>' : '') + (r.on && r.k !== 'renew' && r.opt && r.opt !== 'yatırım programı' && r.opt !== 'kalkınma yardımı' ? ' <span class="small">Cevap: <b>' + E(r.opt) + '</b></span>' : '') + (r.on && r.n ? ' <span class="small">bu yıl ' + r.n + ' dosya' + (r.v ? ', ' + CW.fmt(r.v, r.k === 'rival' ? 0 : 1) + ' ' + r.unit : '') + '</span>' : '') + '<div class="muted small">' + E(r.note) + '</div></div>'; }).join('') +
      (s.rules && s.rules.log.length ? '<details><summary class="small">Kuralla kapanan son dosyalar</summary>' + s.rules.log.slice(0, 12).map(function (l) { return '<div class="small"><span class="muted">' + CW.dateStr(l.t) + '</span> ' + E(l.txt) + '</div>'; }).join('') + '</details>' : '') + '</div>';
  };
  var put = function (r) { if (r.ok) R.month(U.s); U.res(r); };
  H.ruleSet = function (el) { var k = el.dataset.v; put(R.set(U.s, k, el.checked, k === 'renew' ? U.renewOpt : undefined)); };
  // Uzatma biçimi: kural kapalıyken yalnız seçim hatırlanır, açılınca uygulanır
  H.ruleOpt = function (el) { U.renewOpt = +el.value; if (R.get(U.s, 'renew')) put(R.set(U.s, 'renew', true, U.renewOpt)); };
  H.ruleCap = function (el) { var k = el.dataset.v; if (!R.get(U.s, k)) return U.toast('Sınır, kural açılınca geçerli olur; önce kutuyu işaretleyin'); put(R.set(U.s, k, Math.max(0, +el.value || 0))); };
  U.hook('setState', function () { U.ruleTick = {}; U.renewOpt = 1; });
  U.LOG_SKIP.push('ruleTick');
})();
