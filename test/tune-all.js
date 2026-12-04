// Parametrihaku koko testisarjaa vastaan: muutos hyväksytään vain, jos mikään testi ei heikkene
// ja kokonaispisteet nousevat. Käyttö: DATA=<yt-data> node test/tune-all.js <näytehakemisto> [kierrokset=1]
const { execSync } = require('child_process');
const CD = require('../chord.js');
const [sf, roundsArg = '1'] = process.argv.slice(2);
const DATA = process.env.DATA;
const GRID = {
  harmThr: [3, 5], h7Rel: [0.1, 0.2], softVal: [0.08, 0.18], softRaw: [0.15, 0.3], noteThr: [0.007, 0.014],
  missThr: [0.09, 0.15], missPen: [0.06, 0.1], bassBonus: [0.03, 0.06], minScore: [0.68, 0.76],
};
function run(p) {
  const env = { ...process.env, CHORD_P: JSON.stringify(p), DATA, OUT: DATA + '/tune' };
  require("fs").mkdirSync(DATA + "/tune", { recursive: true });
  const out = execSync('sh test/run-all.sh', { env, encoding: 'utf8', shell: 'sh' });
  const b1 = execSync(`node test/sample-bench.js ${sf} fluid,musyng,fatboy,bright,honky 40 1`, { env, encoding: 'utf8' });
  const b2 = execSync(`node test/sample-bench.js ${sf} fluid,musyng,fatboy,bright,honky 60 2`, { env, encoding: 'utf8' });
  const nums = [];
  for (const l of out.split('\n')) {
    const m = l.match(/(\d+)\/(\d+)/); if (m) nums.push(+m[1]);
    const o = l.match(/osuvuus (\d+) %/); if (o) nums.push(+o[1] / 10);
  }
  nums.push(+b1.match(/sama säveljoukko: (\d+)/)[1] / 4, +b2.match(/sama säveljoukko: (\d+)/)[1] / 6);
  return nums;
}
const base = { ...CD.P };
let best = run(base);
const sum = (a) => a.reduce((x, y) => x + y, 0);
console.log('lähtö', best.join(' '), 'summa', sum(best).toFixed(2));
for (let r = 0; r < +roundsArg; r++) for (const [k, vals] of Object.entries(GRID)) for (const v of vals) {
  const p = { ...base, [k]: v };
  const res = run(p);
  const ok = res.every((x, i) => x >= best[i] - 1e-9) && sum(res) > sum(best) + 1e-9;
  console.log(`${k}=${v}`, res.join(' '), 'summa', sum(res).toFixed(2), ok ? 'HYVÄKSYTTY' : '');
  if (ok) { base[k] = v; best = res; }
}
console.log('loppu', JSON.stringify(base));
