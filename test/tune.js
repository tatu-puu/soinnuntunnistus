// Pisteytysparametrien koordinaattihaku testipankilla (CD.P). Nuotit lasketaan kerran välimuistiin.
// Käyttö: node test/tune.js <näytehakemisto> [per font=40]
const CD = require('../chord.js');
const { makeBench, frames, detectFrames, score } = require('./bench-lib');
const [dir, perArg = '40'] = process.argv.slice(2);
const FONTS = ['fluid', 'musyng', 'fatboy', 'bright', 'honky'];

const prep = (seed) => makeBench(dir, FONTS, +perArg, seed).map((c) => ({ ...c, fr: frames(c.audio, true), audio: null }));
console.time('valmistelu');
const train = prep(1), hold = prep(3);
console.timeEnd('valmistelu');

const evalSet = (set) => { let n = 0; for (const c of set) { const s = score(c, detectFrames(c.fr)); if (s.ok || s.eq) n++; } return n; };
const GRID = {
  missThr: [0.06, 0.09, 0.12, 0.15, 0.2, 0.25],
  missPen: [0.02, 0.05, 0.08, 0.12, 0.16, 0.22],
  bassBonus: [0, 0.03, 0.06, 0.1, 0.15],
  priorExp: [0, 0.5, 1, 1.5, 2, 3],
  minScore: [0.6, 0.66, 0.72, 0.78],
  stableFrames: [2, 3, 4],
};
let best = evalSet(train);
console.log('lähtö', JSON.stringify(CD.P), 'harjoitus', best, 'tarkistus', evalSet(hold), '/', train.length);
for (let round = 0; round < 2; round++) {
  for (const [k, vals] of Object.entries(GRID)) {
    const orig = CD.P[k];
    let bv = orig;
    for (const v of vals) {
      if (v === orig) continue;
      CD.P[k] = v;
      const s = evalSet(train);
      if (s > best) { best = s; bv = v; }
    }
    CD.P[k] = bv;
    console.log(`kierros ${round + 1} ${k}=${bv}  harjoitus ${best}`);
  }
}
console.log('loppu', JSON.stringify(CD.P), 'harjoitus', best, 'tarkistus', evalSet(hold), '/', train.length);
