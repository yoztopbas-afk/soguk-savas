// Test yardımcısı: kararlarda oyunun varsayılan (bakanlık) seçeneğini ya da ilk geçerli seçeneği uygular.
// V0.8.1: uygulanamayan karar sessizce silinmez; nedeni module.exports.failures listesine yazılır (testler bunu denetler).
const failures = module.exports.failures = [];
module.exports.autoDecide = function (CW, s, pickFirst) {
  let g = 0;
  while (s.decisions.length && g++ < 30 && s.phase === 'play') {
    const d = s.decisions[0], o = CW.Events.options(s, d);
    let i = pickFirst ? 0 : CW.Events.defaultIdx(s, d);
    if (pickFirst) { if (d.kind === 'proposal') i = 1; while (i < o.length - 1 && o[i].why) i++; if (d.ev === 'crisis_turn' || d.ev === 'korea_armistice') i = 0; }
    const r = CW.Events.choose(s, d.id, i);
    if (!r.ok) {
      // ikinci deneme: geçerli ilk seçenek
      const j = o.findIndex(x => !x.why); const r2 = j >= 0 && j !== i ? CW.Events.choose(s, d.id, j) : r;
      if (!r2.ok) { failures.push({ t: s.t, ev: d.ev || d.kind, title: d.title, msg: r.msg }); s.decisions.shift(); }
    }
  }
};
// V0.8.1: durumdaki bütün sayıları gezerek NaN/Infinity arar (JSON'a çevirmek bunları null yapar, gizler).
module.exports.badNumbers = function (o, path, out, seen) {
  out = out || []; seen = seen || new Set(); path = path || 's';
  if (o === null || typeof o !== 'object') { if (typeof o === 'number' && !isFinite(o)) out.push(path + ' = ' + o); return out; }
  if (seen.has(o)) return out; seen.add(o);
  if (Array.isArray(o)) o.forEach((v, i) => { if (out.length < 20) module.exports.badNumbers(v, path + '[' + i + ']', out, seen); });
  else Object.keys(o).forEach(k => { if (out.length < 20) module.exports.badNumbers(o[k], path + '.' + k, out, seen); });
  return out;
};
