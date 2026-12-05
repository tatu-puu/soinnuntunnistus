// Oikean äänitteen testi korvaharjoitusvideolle YA-TXGYxOSw ("Exercises to Hear (Almost) Every Chord"),
// jossa vastaus näytetään koskettimistolla intervalleina tai rastina sointukortin päällä (pohjasävel aina C).
// Vastaukset luettiin videokuvasta (koskettimien merkinnät / rastin paikka) tiedostoon test/data/ear2-YA-TXGYxOSw.json: [{ t: vastauksen näyttöhetki, iv: [puolisävelet C:stä] }].
// Sointu soi ennen vastausta (~12 s); arvioidaan näytetty sointu aikavälillä [t-13, t-0.3].
// Toinen muoto (test/data/best10-DREWHjk2JLo.json, "The 10 Best Chords"): [{ from, to, notes: [midi] }] = videon
// koskettimiston sinisellä korostetut koskettimet; pohjasäveltä ei vaadita (sus2/sus4-käännökset ym. samat sävelet).
// Kolmas muoto (test/data/quiz-*.json, sointutyyppivisat): [{ from, to, q: tyypin id }] = pelkkä laatu.
// Käyttö: node test/youtube-keys-eval.js <audio.f32 (48 kHz mono)> test/data/ear2-YA-TXGYxOSw.json [--verbose]
const fs = require('fs');
const CD = require('../chord.js');
const [audioPath, ansPath, verbose] = process.argv.slice(2);
const SR = 48000, FFT = 16384, HOP = Math.round(0.09 * SR);
const answers = JSON.parse(fs.readFileSync(ansPath, 'utf8'));
const fd = fs.openSync(audioPath, 'r');
const NAMES = CD.ROOTS.pop;
let exact = 0, setOk = 0, n = 0;
const confusion = {};
for (const a of answers) {
  // jokainen sointu omana pätkänään (kuten erillinen kuuntelukerta), lämmittely 2 s
  const from = a.from ?? a.t - 13, to = a.to ?? a.t - 0.3, s0 = Math.max(0, Math.round((from - 2) * SR)), s1 = Math.round(to * SR);
  const b = Buffer.alloc((s1 - s0) * 4); fs.readSync(fd, b, 0, b.length, s0 * 4);
  const audio = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  const tracker = CD.createTracker();
  const votes = {}, byName = {};
  for (let st = 0; st + FFT <= audio.length; st += HOP) {
    const seg = audio.subarray(st, st + FFT);
    let s = 0; for (let i = FFT - 2048; i < FFT; i++) s += seg[i] * seg[i];
    const out = tracker.process(CD.magnitudeSpectrum(seg), Math.sqrt(s / 2048), SR, FFT, -55);
    const t = (s0 + st + FFT) / SR;
    if (t < from || !out.current) continue;
    const sh = out.shown; const key = NAMES[sh.root] + sh.type.sym.pop;
    votes[key] = (votes[key] || 0) + 1; byName[key] = sh;
  }
  const ranked = Object.entries(votes).sort((x, y) => y[1] - x[1]);
  const best = ranked[0] ? byName[ranked[0][0]] : null;
  if (a.q) { // kolmas muoto: vain sointutyyppi (visa kertoo laadun, ei pohjasäveltä); sus2/sus4 ovat toistensa käännöksiä
    const SUS = ['sus2', 'sus4'];
    const ok = !!best && (best.type.id === a.q || (SUS.includes(a.q) && SUS.includes(best.type.id)));
    n++; if (ok) { exact++; setOk++; }
    if (!ok) { const k = `${a.q} -> ${best ? best.type.id : '–'}`; confusion[k] = (confusion[k] || 0) + 1; }
    if (verbose) console.log(`${ok ? 'OK  ' : 'FAIL'} ${a.from.toFixed(1).padStart(7)}s  oikein: ${a.q.padEnd(9)} tunnistettu: ${ranked.slice(0, 3).map(([k, v]) => `${k}(${v})`).join(' ') || '–'}`);
    continue;
  }
  const want = [...new Set((a.iv || a.notes).map((x) => x % 12))].sort((x, y) => x - y);
  const root = a.notes ? null : 0;
  // sointutyyppi sopii, jos sen pakolliset sävelet ovat vastauksessa ja vastauksen sävelet kuuluvat sen pakollisiin tai valinnaisiin
  const fits = (t, root) => { const req = t.iv.map((x) => (x + root) % 12), all = req.concat(t.opt.concat(t.id === 'm13' ? [5] : []).map((x) => (x + root) % 12)); // m13:ssa 11 on luonteva
    return req.every((p) => want.includes(p)) && want.every((p) => all.includes(p)); };
  const wantRoot = root ?? want.find((p) => CD.CHORD_TYPES.some((t) => fits(t, p))) ?? 0;
  const wantType = CD.CHORD_TYPES.filter((t) => fits(t, wantRoot)).sort((x, y) => x.iv.length + x.opt.length - y.iv.length - y.opt.length)[0];
  const same = !!best && fits(best.type, best.root);
  const ok = same && (root === null || best.root === root);
  n++; if (ok) exact++; if (same) setOk++;
  const wn = a.notes ? a.notes.map(CD.midiName).join(' ') + (wantType ? ' (' + NAMES[wantRoot] + wantType.sym.pop + ')' : '') : wantType ? 'C' + wantType.sym.pop : '{' + want.join(',') + '}';
  if (!ok) { const k = `${wantType ? wantType.id : wn} -> ${best ? best.type.id : '–'}`; confusion[k] = (confusion[k] || 0) + 1; }
  if (verbose) console.log(`${ok ? 'OK  ' : 'FAIL'} ${(a.t ?? a.from).toFixed(1).padStart(7)}s  oikein: ${wn.padEnd(9)} tunnistettu: ${ranked.slice(0, 3).map(([k, v]) => `${k}(${v})`).join(' ') || '–'}`);
}
console.log(`Täsmälleen oikein: ${exact}/${n}   sama säveljoukko: ${setOk}/${n}`);
console.log('Sekaannukset:', Object.entries(confusion).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ×${v}`).join(', '));
