// V0.12.1 ölçümleri; yalnız GitHub'da koşar. Kullanım: node tools/measure-v0121.cjs <ad> [...]; KOK=<klasör> eski sürümü ölçer. Koşulacak satırlar tools/v0121-plan.txt içindedir.
'use strict';
const R = require('path').resolve(process.env.KOK || require('path').join(__dirname, '..')), CW = require(R + '/tests/load.cjs')(); CW.buildMapIndex(); const AP = require(R + '/tests/autoplay.cjs');
const M = {}, yaz = o => console.log(JSON.stringify(Object.assign({ surum: process.env.KOK ? 'once' : 'sonra' }, o)));
// A2: ilk liderin 1953 hedefi ve barış hedefinin savaş sürerken tutup tutmadığı
M.hedef = seed => {
  const s = CW.newGame({ seed: +seed, leader: 'malenkov' }), iz = []; let k0 = '';
  const dec = x => AP.autoDecide(CW, x), agir = () => s.wars.filter(w => w.active && (w.a.includes('SU') || w.b.includes('SU') || (w.suLevel || 0) >= 3)).map(w => w.name);
  for (let i = 0; i < 120 && s.phase === 'play'; i++) { CW.Turn.advanceMonth(s, dec); const g = s.lgoal; if (!g) continue; const k = g.id + g.k + g.st; if (k !== k0) { k0 = k; iz.push(CW.dateStr(s.t) + ' ' + g.k + ' ' + g.st + (g.k === 'baris' ? ' süren: ' + (agir().join(', ') || 'yok') : '')); } }
  yaz({ tohum: +seed, iz });
};
if (!M[process.argv[2]]) { console.error('Ölçüm adı: ' + Object.keys(M).join(', ')); process.exit(2); }
M[process.argv[2]](...process.argv.slice(3));
