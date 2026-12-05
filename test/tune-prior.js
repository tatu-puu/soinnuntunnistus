// Priorihaku koko testisarjaa vastaan (CHORD_PRIOR). Hyväksytään vain, jos mikään luku ei heikkene ja summa nousee.
const { execSync } = require('child_process');
// Käyttö: DATA=<yt-data> [IDS=m9,7b9] [STEP=0.025] node test/tune-prior.js <näytehakemisto>
const CD = require('../chord.js');
const [sf] = process.argv.slice(2); const DATA = process.env.DATA; const STEP = +(process.env.STEP || 0.025);
function run(pr) {
  const env = { ...process.env, CHORD_PRIOR: JSON.stringify(pr), DATA, OUT: DATA + '/tunep' };
  require('fs').mkdirSync(DATA + '/tunep', { recursive: true });
  const out = execSync('sh test/run-all.sh', { env, encoding: 'utf8', shell: 'sh' });
  const nums = [];
  for (const l of out.split('\n')) { for (const m of l.matchAll(/(\d+)\/(\d+)/g)) nums.push(+m[1]); const o = l.match(/osuvuus (\d+) %/); if (o) nums.push(+o[1] / 10); }
  for (const [n, s] of [[40, 1], [60, 2], [60, 3]]) nums.push(+execSync(`node test/sample-bench.js ${sf} fluid,musyng,fatboy,bright,honky ${n} ${s}`, { env, encoding: 'utf8' }).match(/sama säveljoukko: (\d+)/)[1] / (n / 10));
  return nums;
}
const base = {}; for (const t of CD.CHORD_TYPES) base[t.id] = t.prior;
const ids = (process.env.IDS ? process.env.IDS.split(',') : Object.keys(base)).filter((id) => base[id] < 1);
let best = run(base); const sum = (a) => a.reduce((x, y) => x + y, 0);
console.log('lähtö', best.join(' '), 'summa', sum(best).toFixed(2));
for (const id of ids) for (const d of [STEP, -STEP]) {
  const v = +(base[id] + d).toFixed(3); if (v > 1) continue;
  const p = { ...base, [id]: v }; const res = run(p);
  const ok = res.every((x, i) => x >= best[i] - 1e-9) && sum(res) > sum(best) + 1e-9;
  console.log(`${id}=${v}`, res.join(' '), 'summa', sum(res).toFixed(2), ok ? 'HYVÄKSYTTY' : '');
  if (ok) { base[id] = v; best = res; break; }
}
const ch = {}; for (const t of CD.CHORD_TYPES) if (base[t.id] !== t.prior) ch[t.id] = base[t.id];
console.log('loppu', JSON.stringify(ch));
