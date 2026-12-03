// Synteettinen pianotesti: node test/chord.test.js
const CD = require('../chord.js');

const SR = 48000, N = 16384;
let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Piano-tyyppinen ääni: osasävelet 1..10, epäharmonisuus, vaimeneminen, vaihteleva sointiväri
function pianoChord(midis, t0 = 0.15, noise = 0.002) {
  const buf = new Float64Array(N);
  for (const m of midis) {
    const f0 = CD.midiToFreq(m);
    const B = 0.0003 * Math.pow(2, (m - 60) / 24);
    const vel = 0.6 + 0.4 * rand();
    for (let h = 1; h <= 10; h++) {
      const fh = h * f0 * Math.sqrt(1 + B * h * h);
      if (fh > SR / 2) break;
      // matalilla nuoteilla 2. osasävel usein vahvempi kuin perustaajuus
      let amp = vel / Math.pow(h, 1.1);
      if (m < 48 && h === 1) amp *= 0.5;
      amp *= 0.7 + 0.6 * rand();
      const ph = rand() * 2 * Math.PI, decay = 1 + h * 0.8;
      for (let i = 0; i < N; i++) {
        const t = t0 + i / SR;
        buf[i] += amp * Math.exp(-decay * t) * Math.sin(2 * Math.PI * fh * t + ph);
      }
    }
  }
  for (let i = 0; i < N; i++) buf[i] += noise * (rand() * 2 - 1);
  return buf;
}

const n = (s) => { // "C4" -> midi
  const m = s.match(/^([A-G])(#|b)?(-?\d)$/);
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return base + (parseInt(m[3]) + 1) * 12;
};

const cases = [
  ['C', ['C4', 'E4', 'G4']],
  ['C', ['C3', 'G3', 'C4', 'E4', 'G4']],
  ['Am', ['A3', 'C4', 'E4']],
  ['Am', ['A2', 'E3', 'A3', 'C4', 'E4']],
  ['Dm', ['D4', 'F4', 'A4']],
  ['Em', ['E3', 'G3', 'B3', 'E4']],
  ['G', ['G3', 'B3', 'D4', 'G4']],
  ['F', ['F3', 'A3', 'C4', 'F4']],
  ['G7', ['G3', 'B3', 'D4', 'F4']],
  ['Dm7', ['D3', 'A3', 'C4', 'F4']],
  ['Fmaj7', ['F3', 'A3', 'C4', 'E4']],
  ['Cmaj7', ['C4', 'E4', 'G4', 'B4']],
  ['Bdim', ['B3', 'D4', 'F4']],
  ['Esus4', ['E3', 'A3', 'B3', 'E4']],
  ['Dsus2', ['D4', 'E4', 'A4']],
  ['A7', ['A2', 'E3', 'G3', 'C#4', 'E4']],
  ['C/E', ['E3', 'G3', 'C4', 'E4']],
  ['Eb', ['Eb4', 'G4', 'Bb4']],
  ['F#m', ['F#3', 'A3', 'C#4', 'F#4']],
  ['Bb', ['Bb2', 'F3', 'Bb3', 'D4', 'F4']],
  ['Cm', ['C5', 'Eb5', 'G5']],
  ['Am7', ['A2', 'G3', 'C4', 'E4']],
  ['Caug', ['C4', 'E4', 'G#4']],
  // eksoottisemmat (tyypilliset jazzvoicingit, kvintti usein pois)
  ['C9', ['C3', 'E3', 'Bb3', 'D4']],
  ['Dm9', ['D3', 'F3', 'C4', 'E4', 'A4']],
  ['G13', ['G2', 'F3', 'B3', 'E4']],
  ['Cmaj7#11', ['C3', 'E3', 'B3', 'F#4', 'G4']],
  ['C6/9', ['C3', 'E3', 'A3', 'D4', 'G4']],
  ['G7b9', ['G2', 'F3', 'B3', 'Ab4', 'D4']],
  ['E7#9', ['E2', 'G#3', 'D4', 'G4']],
  ['Fmaj9', ['F2', 'E3', 'A3', 'C4', 'G4']],
  ['Am11', ['A2', 'G3', 'C4', 'D4', 'E4']],
  ['G7sus4', ['G2', 'D3', 'F3', 'C4']],
  ['Bm7b5', ['B2', 'A3', 'D4', 'F4']],
  ['Cm(maj7)', ['C3', 'G3', 'B3', 'Eb4']],
];

let ok = 0;
for (const [want, notes] of cases) {
  let hits = 0;
  const tries = 5;
  let lastGot = '';
  for (let k = 0; k < tries; k++) {
    const sig = pianoChord(notes.map(n));
    const mags = CD.magnitudeSpectrum(sig);
    const r = CD.extractNotes(mags, SR, N);
    const res = CD.matchChord(r.chroma, r.bass === null ? null : r.bass % 12);
    lastGot = res[0].name;
    // C/E hyväksytään myös pelkkänä C:nä jos basso jää tunnistamatta, ja päinvastoin
    if (res[0].name === want) hits++;
    if (k === 0 && res[0].name !== want) {
      console.log(`  ${want}: sain ${res[0].name} (${res.slice(1, 3).map((x) => x.name).join(', ')}) nuotit: ${r.notes.map((x) => CD.midiName(x.midi) + ':' + x.energy.toFixed(2)).join(' ')}`);
    }
  }
  const pass = hits >= 4;
  if (pass) ok++;
  console.log(`${pass ? 'OK ' : 'FAIL'} ${want.padEnd(6)} ${hits}/${tries}  (viimeisin: ${lastGot})`);
}
console.log(`\n${ok}/${cases.length} läpi`);
process.exit(ok === cases.length ? 0 : 1);
