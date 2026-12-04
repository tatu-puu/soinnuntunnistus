// Testipankki oikeista pianonäytteistä: satunnaiset soinnut, voicingit, käännökset, dynamiikka,
// puhelinmikrofonin kaltainen ylipäästö ja kohina. Oikea vastaus tunnetaan aina.
// Näytteet: <dir>/<font>/<midi>.f32 (48 kHz mono float32le), esim. gleitz/midi-js-soundfonts.
// Käyttö: node test/sample-bench.js <dir> <font,font,...> [soinnut per font=60] [siemen=1] [--verbose]
const CD = require('../chord.js');
const { makeBench, frames, detectFrames, score } = require('./bench-lib');
const [dir, fontsArg, perArg = '60', seedArg = '1'] = process.argv.slice(2);
const verbose = process.argv.includes('--verbose');

const cases = makeBench(dir, fontsArg.split(','), +perArg, +seedArg);
let total = 0, exact = 0, rootOk = 0, sameSet = 0;
const byType = {}, byFont = {};
for (const c of cases) {
  const got = detectFrames(frames(c.audio, false));
  const { ok, eq, root } = score(c, got);
  total++; if (ok) exact++; if (root) rootOk++; if (ok || eq) sameSet++;
  byFont[c.font] = byFont[c.font] || [0, 0]; byFont[c.font][0]++; if (ok || eq) byFont[c.font][1]++;
  const id = c.type.id;
  byType[id] = byType[id] || [0, 0]; byType[id][0]++; if (ok || eq) byType[id][1]++;
  if (verbose && !ok) {
    const want = CD.formatChord({ root: c.root, type: c.type, bass: c.bassPc === c.root ? null : c.bassPc });
    console.log(`${eq ? 'EQ  ' : 'FAIL'} ${c.font.padEnd(7)} ${want.padEnd(12)} -> ${got ? CD.formatChord(got) : '–'}   [${c.notes.map(CD.midiName).join(' ')}]`);
  }
}
console.log(`Täsmälleen: ${exact}/${total}  sama säveljoukko: ${sameSet}/${total}  pohjasävel: ${rootOk}/${total}`);
console.log('Pianoittain:', Object.entries(byFont).map(([f, [n, k]]) => `${f} ${k}/${n}`).join(', '));
console.log('Heikoimmat tyypit:', Object.entries(byType).map(([id, [n, k]]) => [id, k / n, `${id} ${k}/${n}`]).sort((a, b) => a[1] - b[1]).slice(0, 10).map((x) => x[2]).join(', '));
