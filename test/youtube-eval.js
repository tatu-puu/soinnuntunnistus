// Oikean äänitteen testi: ear training -video, jossa vain sointulaatu kerrotaan ääneen
// ("that is a major chord", "half diminished", "dominant seven" ...). Pohjasäveltä ei tarkisteta.
// Käyttö: node test/youtube-eval.js <audio.f32 (48 kHz mono float32le)> <tekstitys.vtt> [max sekunnit] [min sekunnit] [ohitettavat ajat, esim. 356,523]
// Ohitettavat ajat: tekstityksen kohdat, joissa laatusana esiintyy puheessa eikä vastauksena (±2 s).
// Sama sävelluokkajoukko hyväksytään (esim. Ab6 = Fm7/Ab), kuten testipankissa.
const fs = require('fs');
const CD = require('../chord.js');

const [audioPath, vttPath, maxSecArg, minSecArg, skipArg] = process.argv.slice(2);
const skip = skipArg ? skipArg.split(',').map(Number) : [];
const SR = 48000, FFT = 16384, HOP = Math.round(0.09 * SR);
const buf = fs.readFileSync(audioPath);
const audio = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
const maxSec = maxSecArg ? +maxSecArg : audio.length / SR;
const minSec = minSecArg ? +minSecArg : 8;

// Laatusanat -> sointutyypin id (pidemmät ensin)
const PHRASES = [
  ['half diminished', 'm7b5'], ['fully diminished', 'dim7'], ['diminished seven', 'dim7'],
  ['dominant seven', '7'], ['dominant 7', '7'], ['major seven', 'maj7'], ['major 7', 'maj7'],
  ['minor seven', 'm7'], ['minor 7', 'm7'],
  ['augmented', 'aug'], ['diminished', 'dim'], ['major', 'maj'], ['minor', 'min'],
];
const answers = [];
const vttText = fs.readFileSync(vttPath, 'utf8');
// Rullaavat automaattitekstitykset toistavat rivit: jos sanakohtaisia aikaleimoja on, käytetään vain niitä.
const wordLevel = /<\d\d:\d\d:\d\d\.\d+><c>/.test(vttText);
for (const block of vttText.split(/\r?\n\r?\n/)) {
  const lines = block.split(/\r?\n/);
  const ti = lines.findIndex((l) => l.includes('-->'));
  if (ti < 0) continue;
  // Sanakohtainen aikaleima, jos on; muuten vihjeen alku
  for (const l of lines.slice(ti + 1)) {
    const txt = l.replace(/<[^>]+>/g, '').toLowerCase();
    const hit = PHRASES.find(([p]) => txt.includes(p));
    if (!hit) continue;
    let t;
    const word = hit[0].split(' ')[0];
    const wm = l.match(new RegExp(`<(\\d\\d):(\\d\\d):(\\d\\d\\.\\d+)><c> ${word}`));
    if (wm) t = +wm[1] * 3600 + +wm[2] * 60 + +wm[3];
    else if (wordLevel && !l.includes('<c>')) continue; // toistettu rivi
    else { const [h, m, s] = lines[ti].split(' ')[0].split(':'); t = +h * 3600 + +m * 60 + +s; }
    if (!answers.length || t - answers[answers.length - 1].t > 4) answers.push({ t, q: hit[1] });
  }
}

const tracker = CD.createTracker();
const frames = [];
const time = new Float32Array(2048);
for (let start = 0; start + FFT <= Math.min(audio.length, maxSec * SR); start += HOP) {
  const seg = audio.subarray(start, start + FFT);
  for (let i = 0; i < 2048; i++) time[i] = seg[FFT - 2048 + i];
  let s = 0; for (const x of time) s += x * x;
  const out = tracker.process(CD.magnitudeSpectrum(seg), Math.sqrt(s / 2048), SR, FFT, -55);
  frames.push({ t: (start + FFT) / SR, out });
}

let ok = 0, n = 0;
const confusion = {};
for (let i = 0; i < answers.length; i++) {
  const a = answers[i];
  if (a.t > maxSec || a.t < minSec || skip.some((x) => Math.abs(x - a.t) < 2)) continue;
  const from = i ? Math.max(answers[i - 1].t + 3, a.t - 15) : a.t - 15;
  const votes = {}, byName = {};
  for (const f of frames) {
    if (f.t < from || f.t > a.t - 0.5 || !f.out.current) continue;
    const s = f.out.shown;
    // Äänet lasketaan säveljoukoittain: Adim7 ja Cdim7 (sama joukko, eri basso) ovat sama vastaus.
    const k = s.tones.slice().sort((x, y) => x - y).join(',');
    votes[k] = (votes[k] || 0) + 1;
    (byName[k] = byName[k] || {})[s.name] = (byName[k][s.name] || 0) + 1;
  }
  const ranked = Object.entries(votes).sort((x, y) => y[1] - x[1])
    .map(([k, v]) => [Object.entries(byName[k]).sort((x, y) => y[1] - x[1]).map(([nm]) => nm).join('='), v, k]);
  const repr = (k) => { for (const f of frames) if (f.out.current && f.out.shown && f.out.shown.tones.slice().sort((x, y) => x - y).join(',') === k && f.out.shown.name === ranked[0][0].split('=')[0]) return f.out.shown; };
  const top = ranked[0] ? repr(ranked[0][2]) : null;
  const got = top ? top.type.id : '–';
  const pcs = (root, t, f5) => t.iv.concat(f5 && t.opt.includes(7) ? [7] : []).map((i) => (root + i) % 12).sort((x, y) => x - y).join(',');
  const qt = CD.CHORD_TYPES.find((t) => t.id === a.q);
  const eq = !!top && got !== a.q && [...Array(12).keys()].some((r) => [false, true].some((f5) => pcs(r, qt, f5) === pcs(top.root, top.type, f5)));
  const pass = got === a.q || eq;
  n++; if (pass) ok++; else { const k = `${a.q} -> ${got}`; confusion[k] = (confusion[k] || 0) + 1; }
  console.log(`${eq ? 'EQ  ' : pass ? 'OK  ' : 'FAIL'} ${a.t.toFixed(1).padStart(7)}s  oikein: ${a.q.padEnd(6)} tunnistettu: ${ranked.slice(0, 3).map(([k, v]) => `${k}(${v})`).join(' ') || '–'}`);
}
console.log(`\n${ok}/${n} sointulaatua oikein`);
console.log('Sekaannukset:', Object.entries(confusion).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ×${v}`).join(', ') || '–');
