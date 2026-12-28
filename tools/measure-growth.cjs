// V0.11.5 büyüme ölçümü; yalnız ölçer. Kullanım: node tools/measure-growth.cjs <kök> <tohum>  : varsayılan oyunda Çin, Japonya, Hindistan, Brezilya, ABD ve SSCB (milyar $)
'use strict';
const root = require('path').resolve(process.argv[2]), CW = require(root + '/tests/load.cjs')(), AP = require(root + '/tests/autoplay.cjs'); CW.buildMapIndex();
const s = CW.newGame({ seed: +process.argv[3], leader: 'malenkov' }), o = {}, Y = [1965, 1975, 1985, 1995, 2002]; let mao = null;
for (let i = 0; i < 600; i++) { CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x)); if (s.phase === 'over' && !CW.Turn.continueAfter(s).ok) break; if (mao === null && s.flags.maoDead) mao = CW.year(s.t); const y = CW.year(s.t); if (Y.includes(y) && CW.monthOf(s.t) === 6) o[y] = ['CHN', 'JPN', 'IND', 'BRA'].map(k => Math.round(s.countries[k].gdp)).concat(Math.round(s.us.gdp), Math.round(s.econ.gdp * 3.8)); if (y > 2002) break; }
console.log(JSON.stringify({ tohum: +process.argv[3], mao, reform: s.countries.CHN.flags.reformed === undefined ? null : CW.year(s.countries.CHN.flags.reformed), son: s.countries.CHN.gov + ' ' + s.countries.CHN.leader, sira: 'CHN JPN IND BRA ABD SSCB', o })); process.exit();
