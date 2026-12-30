// Tek dosya derleyici: src/index.html + tüm script ve stilleri dist/soguk-savas.html içine gömer.
// Çalıştırma: node tools/build.cjs
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'src');
const metin = f => fs.readFileSync(f, 'utf8').replace(/\r\n?/g, '\n'); // V0.12.2: Windows'ta CRLF ile açılmış kaynak da Linux'taki ile aynı dosyayı üretir
let html = metin(path.join(src, 'index.html'));
const css = metin(path.join(src, 'styles.css'));
html = html.replace('<link rel="stylesheet" href="styles.css">', () => '<style>\n' + css + '\n</style>');
const block = html.slice(html.indexOf('<!-- SCRIPTS:BEGIN -->'), html.indexOf('<!-- SCRIPTS:END -->') + '<!-- SCRIPTS:END -->'.length);
const files = [...block.matchAll(/src="([^"]+)"/g)].map(m => m[1]);
const js = files.map(f => '/* ---- ' + f + ' ---- */\n' + metin(path.join(src, f)).replace(/<\/script/gi, '<\\/script')).join('\n');
// V0.10.4: büyük an fotoğrafları (src/img/*.webp) gömülür; toplam sınır 1,2 MB
const imgDir = path.join(src, 'img'), img = {};
for (const f of fs.readdirSync(imgDir).filter(f => f.endsWith('.webp')).sort()) img[f.slice(0, -5)] = 'data:image/webp;base64,' + fs.readFileSync(path.join(imgDir, f)).toString('base64');
const imgJs = '/* ---- img ---- */\nCW.MOMENT_IMG = ' + JSON.stringify(img) + ';';
if (imgJs.length > 1.2e6) throw new Error('Büyük an fotoğrafları 1,2 MB sınırını aşıyor: ' + imgJs.length);
// V0.11: harita kabartması (Natural Earth, kamu malı) gömülür
const relief = '/* ---- map ---- */\nCW.RELIEF = "data:image/webp;base64,' + fs.readFileSync(path.join(src, 'map', 'kabartma.webp')).toString('base64') + '";';
html = html.replace(block, () => '<script>\n' + js + '\n' + imgJs + '\n' + relief + '\n</script>');
fs.mkdirSync(path.join(__dirname, '..', 'dist'), { recursive: true });
const out = path.join(__dirname, '..', 'dist', 'soguk-savas.html');
fs.writeFileSync(out, html);
const ozet = require('crypto').createHash('sha256').update(fs.readFileSync(out)).digest('hex');
fs.writeFileSync(out + '.sha256', ozet + '  soguk-savas.html\n');
console.log('Yazıldı:', out, Math.round(fs.statSync(out).size / 1024) + ' KB', files.length + ' modül', 'sha256 ' + ozet);
