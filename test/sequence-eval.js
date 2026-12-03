// Sekvenssitesti: klippi, jossa soitetaan tunnettu sointujono (esim. B, Bm, Bdim, Baug).
// Käyttö: node test/sequence-eval.js <hakemisto> <tiedosto=juuri,...>
// Esim:   node test/sequence-eval.js shs "C.f32=C" "Ab.f32=Ab"  -> odotetaan C, Cm, Cdim, Caug
const fs = require('fs'), path = require('path');
const CD = require('../chord.js');
const [dir, ...items] = process.argv.slice(2);
const SR = 48000, FFT = 16384, HOP = Math.round(0.09 * SR);
const PCS = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const EXPECT = ['maj', 'min', 'dim', 'aug'];

let total = 0, hits = 0, rootHits = 0;
for (const item of items) {
  const [file, rootName] = item.split('=');
  const root = PCS[rootName];
  const buf = fs.readFileSync(path.join(dir, file));
  const audio = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
  const tracker = CD.createTracker();
  const time = new Float32Array(2048);
  const seq = []; // [{name, frames, cand}]
  for (let start = 0; start + FFT <= audio.length; start += HOP) {
    const seg = audio.subarray(start, start + FFT);
    for (let i = 0; i < 2048; i++) time[i] = seg[FFT - 2048 + i];
    let s = 0; for (const x of time) s += x * x;
    const out = tracker.process(CD.magnitudeSpectrum(seg), Math.sqrt(s / 2048), SR, FFT, -55);
    if (out.silent || !out.current) continue;
    const last = seq[seq.length - 1];
    if (last && last.name === out.shown.name) last.frames++;
    else seq.push({ name: out.shown.name, frames: 1, cand: out.shown });
  }
  // Pidetään vähintään 3 kehystä kestäneet ja yhdistetään peräkkäiset samannimiset
  const stable = [];
  for (const s of seq.filter((x) => x.frames >= 3)) {
    if (stable.length && stable[stable.length - 1].name === s.name) stable[stable.length - 1].frames += s.frames;
    else stable.push({ ...s });
  }
  // Etsitään odotetut soinnut järjestyksessä
  let k = 0, found = 0, foundRoot = 0;
  const marks = [];
  for (const s of stable) {
    if (k >= EXPECT.length) break;
    if (s.cand.root === root && s.cand.type.id === EXPECT[k]) { found++; foundRoot++; marks.push(`[${s.name}]`); k++; }
    else if (k < EXPECT.length - 1 && s.cand.root === root && s.cand.type.id === EXPECT[k + 1]) { foundRoot++; found++; marks.push(`(ohitettu ${EXPECT[k]}) [${s.name}]`); k += 2; }
    else marks.push(s.name);
  }
  total += EXPECT.length; hits += found;
  console.log(`${found === 4 ? 'OK  ' : 'FAIL'} ${rootName.padEnd(3)} ${found}/4  ${marks.join(' ')}`);
}
console.log(`\n${hits}/${total} sointua oikein järjestyksessä`);
