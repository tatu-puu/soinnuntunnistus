// Sointukulkutesti: aikavälit, joilla soitetaan tunnettuja sointuja (järjestystä ei vaadita).
// Mittarit: löytyneet = montako odotetuista soinnuista näytettiin vakaasti (≥ MIN_FRAMES kehystä)
//           osuvuus   = osuus sointukehyksistä, joiden sointu kuuluu odotettuihin.
// Basso ei vaikuta (Csus2/E = Csus2). Sama säveljoukko hyväksytään (Am7/C = C6).
// Käyttö: node test/progression-eval.js <audio.f32> <spec.json> [--verbose]
// spec.json: [{ "from": 103, "to": 162, "chords": ["Dmaj7", "Fmaj7", "Em7", "Ebmaj7"], "also": [...] }, ...]
// also: muut oikeat nimet soitetuille soinnuille (esim. Csus2/E = Cadd9) – lasketaan osuvuuteen, ei löytyneisiin.
const fs = require('fs');
const CD = require('../chord.js');
const [audioPath, specPath] = process.argv.slice(2);
const verbose = process.argv.includes('--verbose');
const SR = 48000, FFT = 16384, HOP = Math.round(0.09 * SR), MIN_FRAMES = 4;
const buf = fs.readFileSync(audioPath);
const audio = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));

const PCS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const byPop = {};
for (const t of CD.CHORD_TYPES) byPop[t.sym.pop] = t;
function parse(name) {
  const m = name.match(/^([A-G][b#]?)(.*)$/);
  const type = byPop[m[2]];
  if (!type) throw new Error('tuntematon sointu: ' + name);
  return { root: PCS[m[1]], type };
}
const pcsSet = (root, t, f5) => t.iv.concat(f5 && t.opt.includes(7) ? [7] : []).map((i) => (root + i) % 12).sort((a, b) => a - b).join(',');
const same = (a, b) => (a.root === b.root && a.type.id === b.type.id) || [false, true].some((f5) => pcsSet(a.root, a.type, f5) === pcsSet(b.root, b.type, f5));

let foundTot = 0, expTot = 0, hitFrames = 0, chordFrames = 0;
for (const seg of spec) {
  const want = seg.chords.map(parse);
  const ok = want.concat((seg.also || []).map(parse));
  const tracker = CD.createTracker();
  const time = new Float32Array(2048);
  const runs = []; // peräkkäiset samat näytetyt soinnut
  for (let start = Math.round((seg.from - 5) * SR); start + FFT <= Math.min(audio.length, seg.to * SR); start += HOP) {
    const seg2 = audio.subarray(start, start + FFT);
    for (let i = 0; i < 2048; i++) time[i] = seg2[FFT - 2048 + i];
    let s = 0; for (const x of time) s += x * x;
    const out = tracker.process(CD.magnitudeSpectrum(seg2), Math.sqrt(s / 2048), SR, FFT, -55);
    const t = (start + FFT) / SR;
    if (t < seg.from || out.silent || !out.current) continue;
    const key = out.shown.root + ':' + out.shown.type.id;
    const last = runs[runs.length - 1];
    if (last && last.key === key) last.n++; else runs.push({ key, c: out.shown, n: 1 });
  }
  const stable = runs.filter((r) => r.n >= MIN_FRAMES);
  const found = want.filter((w) => stable.some((r) => same(r.c, w))).length;
  let hf = 0, cf = 0;
  for (const r of stable) { cf += r.n; if (ok.some((w) => same(r.c, w))) hf += r.n; }
  foundTot += found; expTot += want.length; hitFrames += hf; chordFrames += cf;
  console.log(`${seg.from}-${seg.to}s  löytyi ${found}/${want.length}  osuvuus ${cf ? Math.round((100 * hf) / cf) : 0} %   odotettu: ${seg.chords.join(' ')}`);
  if (verbose) {
    const agg = {};
    for (const r of stable) { const nm = CD.formatChord({ ...r.c, bass: null }); agg[nm] = (agg[nm] || 0) + r.n; }
    console.log('   näytetty:', Object.entries(agg).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}(${v})`).join(' '));
  }
}
console.log(`\nLöytyi ${foundTot}/${expTot}, osuvuus ${chordFrames ? Math.round((100 * hitFrames) / chordFrames) : 0} %`);
