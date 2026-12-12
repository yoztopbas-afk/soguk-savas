// Tek dosya derleyici: src/index.html + tüm script ve stilleri dist/soguk-savas.html içine gömer.
// Çalıştırma: node tools/build.cjs
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'src');
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(src, 'styles.css'), 'utf8');
html = html.replace('<link rel="stylesheet" href="styles.css">', () => '<style>\n' + css + '\n</style>');
const block = html.slice(html.indexOf('<!-- SCRIPTS:BEGIN -->'), html.indexOf('<!-- SCRIPTS:END -->') + '<!-- SCRIPTS:END -->'.length);
const files = [...block.matchAll(/src="([^"]+)"/g)].map(m => m[1]);
const js = files.map(f => '/* ---- ' + f + ' ---- */\n' + fs.readFileSync(path.join(src, f), 'utf8').replace(/<\/script/gi, '<\\/script')).join('\n');
html = html.replace(block, () => '<script>\n' + js + '\n</script>');
fs.mkdirSync(path.join(__dirname, '..', 'dist'), { recursive: true });
const out = path.join(__dirname, '..', 'dist', 'soguk-savas.html');
fs.writeFileSync(out, html);
console.log('Yazıldı:', out, Math.round(fs.statSync(out).size / 1024) + ' KB', files.length + ' modül');
