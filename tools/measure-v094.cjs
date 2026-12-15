// İstek üzerine V0.9.3 → V0.9.4 ölçümü: aynı işlemci/Node, tek ağır süreç, iki sıralı kampanya.
// Önkoşul: karşılaştırılacak commit yerel Git nesne deposunda bulunmalı.
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm'), os = require('os');
const root = path.resolve(__dirname, '..'), out = path.resolve(process.env.PERF_OUT || path.join(root, 'validation', 'performance'));
const base = 'ccb806adc82710cbd2f5577deadb1d5e183f31b8';
const git = args => cp.execFileSync('git', args, {cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024}).trim();
async function parent() {
  fs.mkdirSync(out, {recursive: true}); git(['cat-file', '-e', base]);
  for (const sha of [base, 'HEAD']) await new Promise((resolve, reject) => {
    const child = cp.spawn(process.execPath, [__filename, '--child', sha], {cwd: root, windowsHide: true, detached: process.platform !== 'win32', stdio: 'inherit', env: {...process.env, PERF_OUT: out}});
    const timer = setTimeout(() => {
      if (process.platform === 'win32') cp.spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {windowsHide: true});
      else { try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { if (e.code !== 'ESRCH') throw e; } }
    }, 120000);
    child.on('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error('Ölçüm durdu, çıkış: ' + code)); });
    child.on('error', e => { clearTimeout(timer); reject(e); });
  });
}
function measure(sha) {
  const load = require('../tests/load.cjs'), AP = require('../tests/autoplay.cjs'); let CW;
  if (sha === 'HEAD') CW = load(); else {
    const ctx = {console, Math, JSON, Date}; vm.createContext(ctx);
    const oldLoader = git(['show', sha + ':tests/load.cjs']);
    const oldFiles = vm.runInNewContext(oldLoader.match(/const FILES = (\[[\s\S]+?\]);/)[1]);
    for (const file of oldFiles) {
      const text = git(['show', sha + ':src/' + file]).replace(/^var CW = .*$/m, 'var CW = this.CW || {}; this.CW = CW;');
      vm.runInContext(text, ctx, {filename: file});
    } CW = ctx.CW;
  }
  const s = CW.newGame({seed: 7, leader: 'malenkov'}), times = [], start = performance.now(), cpu = process.cpuUsage(); let rss = 0;
  CW.Guard.test = false;
  for (let i = 0; i < 634 && s.phase === 'play'; i++) {
    const year = CW.year(s.t), t = performance.now(), r = CW.Turn.advanceMonth(s, x => AP.autoDecide(CW, x));
    if (!r.ok) throw new Error(r.msg); times.push({year, ms: performance.now() - t}); rss = Math.max(rss, process.memoryUsage().rss);
  }
  const summarize = rows => { const vals = rows.map(x => x.ms).sort((a, b) => a - b); return {months: vals.length, meanMs: vals.reduce((a, b) => a + b, 0) / vals.length, p95Ms: vals[Math.ceil(vals.length * 0.95) - 1]}; };
  const save = CW.Save.serialize(s), bytes = Buffer.byteLength(save), result = {
    sha: sha === 'HEAD' ? git(['rev-parse', 'HEAD']) : sha, node: process.version, cpu: os.cpus()[0].model, logicalCpus: os.cpus().length,
    seed: 7, worker: 1, months: s.t, elapsedMs: performance.now() - start, cpuUsage: process.cpuUsage(cpu), rssMiB: rss / 1048576,
    first1953: summarize(times.filter(x => x.year === 1953)), years1990: summarize(times.filter(x => x.year >= 1990 && x.year < 2000)), all: summarize(times),
    saveBytes: bytes, stateDigest: require('crypto').createHash('sha256').update(JSON.stringify(JSON.parse(save).state)).digest('hex'), targets: {first1953: 25, years1990: 45, saveBytes: 1500000},
    largestFields: Object.keys(s).map(k => [k, Buffer.byteLength(JSON.stringify(s[k]))]).sort((a, b) => b[1] - a[1]).slice(0, 6),
    invalidNumbers: AP.badNumbers(s), unappliedDecisions: AP.failures, shortage: s.econ.shortage, debt: s.econ.domDebt, finance: s.econ.finance
  };
  fs.writeFileSync(path.join(out, sha === 'HEAD' ? 'current.json' : 'baseline.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
  if (s.t !== 634 || result.invalidNumbers.length || AP.failures.length) throw new Error('Kampanya tamamlanmadı veya bütünlük hatası');
}
if (process.argv[2] === '--child') measure(process.argv[3]); else parent().catch(e => { console.error(e.message); process.exitCode = 1; });
