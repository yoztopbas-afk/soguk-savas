// V0.9.7: satır sonu açıklamasının (//) arkasındaki kodu yutup yutmadığını tarar.
// Açıklamanın içinde ';' ile ayrılmış bir atama, artırma ya da return/if gibi bir komut varsa hata sayılır.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'src'), bad = [];
// Gerekçeli istisnalar: açıklama düzyazıdır, yutulmuş kod değildir (dosya + açıklamanın başı)
const ALLOW = [['sim/diplomacy.js', 'V0.8.1: tahmini evet oranı'], ['sim/plan.js', 'V0.9 (§14.2): init=true'], ['sim/warn.js', 'Eşiğe kalan süre'], ['ui/app.js', 'Kullanım: if (!U.conf']];
const walk = d => fs.readdirSync(d).forEach(f => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.js$/.test(f) && !/portrait-assets|earcut/.test(f)) scan(p); });
function commentStart(line) { // dize ve düzenli ifade dışındaki ilk '//'
  let q = null;
  for (let i = 0; i < line.length - 1; i++) {
    const c = line[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '/' && line[i + 1] === '/') return i;
  }
  return -1;
}
const CODE = /(?:^|[\s;:)])(?:[A-Za-z_$][\w$]*(?:\.[\w$]+|\[[^\]]*\])*\s*(?:[+\-*\/]?=(?!=)|\+\+|--)[^;]*;|return\b[^;]*;|if\s*\([^)]*\)\s*[\w{])/;
function scan(p) {
  fs.readFileSync(p, 'utf8').split('\n').forEach((l, n) => {
    const k = commentStart(l); if (k < 0) return;
    const c = l.slice(k + 2);
    const rel = path.relative(root, p).split(path.sep).join('/');
    if (ALLOW.some(a => a[0] === rel && c.trim().indexOf(a[1]) === 0)) return;
    if (CODE.test(c)) bad.push(path.relative(root, p) + ':' + (n + 1) + '  ' + c.trim().slice(0, 120));
  });
}
walk(root);
bad.forEach(b => console.log('YUTULMUŞ KOD?  ' + b));
console.log('Toplam: ' + bad.length + ' şüpheli satır');
process.exit(bad.length ? 1 : 0);
