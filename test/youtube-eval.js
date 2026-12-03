// Oikean äänitteen testi: ear training -video, jossa vastaus ("that is a major/minor ...") kerrotaan ääneen.
// Käyttö: node test/youtube-eval.js <audio.f32 (48 kHz mono float32le)> <tekstitys.vtt> [max sekunnit]
const fs = require('fs');
const CD = require('../chord.js');

const [audioPath, vttPath, maxSecArg] = process.argv.slice(2);
const SR = 48000, FFT = 16384, HOP = Math.round(0.09 * SR);
const buf = fs.readFileSync(audioPath);
const audio = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
const maxSec = maxSecArg ? +maxSecArg : audio.length / SR;

// Vastaukset tekstityksen sanakohtaisista aikaleimoista: "<00:01:09.320><c> major</c>"
const vtt = fs.readFileSync(vttPath, 'utf8');
const answers = [];
const re = /<(\d\d):(\d\d):(\d\d\.\d+)><c> (major|minor|augmented|diminished)<\/c>/g;
for (let m; (m = re.exec(vtt));) {
  const t = +m[1] * 3600 + +m[2] * 60 + +m[3];
  if (!answers.length || t - answers[answers.length - 1].t > 4) answers.push({ t, q: m[4] });
}

// Kehyskohtainen analyysi samalla seurantalogiikalla kuin selaimessa
const tracker = CD.createTracker();
const frames = [];
const time = new Float32Array(2048);
for (let start = 0; start + FFT <= Math.min(audio.length, maxSec * SR); start += HOP) {
  const seg = audio.subarray(start, start + FFT);
  for (let i = 0; i < 2048; i++) time[i] = seg[FFT - 2048 + i];
  let s = 0; for (const x of time) s += x * x;
  const rms = Math.sqrt(s / 2048);
  const mags = CD.magnitudeSpectrum(seg);
  const out = tracker.process(mags, rms, SR, FFT, -37 - 6 * 3);
  frames.push({ t: (start + FFT) / SR, out });
}

const QUAL = { maj: 'major', min: 'minor', aug: 'augmented', dim: 'diminished' };
let ok = 0, n = 0;
for (let i = 0; i < answers.length; i++) {
  const a = answers[i];
  if (a.t > maxSec) break;
  const from = i ? answers[i - 1].t + 3 : a.t - 15;
  const votes = {};
  for (const f of frames) {
    if (f.t < from || f.t > a.t - 0.5 || !f.out.current) continue;
    const s = f.out.shown;
    votes[s.name] = (votes[s.name] || 0) + 1;
  }
  const ranked = Object.entries(votes).sort((x, y) => y[1] - x[1]);
  const best = ranked[0] ? frames.find((f) => f.out.shown && f.out.shown.name === ranked[0][0]).out.shown : null;
  const got = best ? QUAL[best.type.id] || best.type.id : '–';
  const pass = got === a.q;
  n++; if (pass) ok++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${a.t.toFixed(1).padStart(6)}s  oikein: ${a.q.padEnd(10)} tunnistettu: ${ranked.slice(0, 3).map(([k, v]) => `${k}(${v})`).join(' ') || '–'}`);
}
console.log(`\n${ok}/${n} sointulaatua oikein`);
