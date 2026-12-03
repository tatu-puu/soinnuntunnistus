// Testipankki oikeista pianonäytteistä: satunnaiset soinnut, voicingit, käännökset, dynamiikka,
// puhelinmikrofonin kaltainen ylipäästö ja kohina. Oikea vastaus tunnetaan aina.
// Näytteet: <dir>/<font>/<midi>.f32 (48 kHz mono float32le), esim. gleitz/midi-js-soundfonts.
// Käyttö: node test/sample-bench.js <dir> <font,font,...> [soinnut per font=60] [siemen=1] [--verbose]
const fs = require('fs'), path = require('path');
const CD = require('../chord.js');
const [dir, fontsArg, perArg = '60', seedArg = '1'] = process.argv.slice(2);
const verbose = process.argv.includes('--verbose');
const SR = 48000, FFT = 16384, HOP = Math.round(0.09 * SR), DUR = 2.2;

let seed = +seedArg;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];

const COMMON = ['maj', 'min', '7', 'maj7', 'm7'];
const TYPES = CD.CHORD_TYPES.filter((t) => t.id !== '5');

const cache = {};
function sample(font, midi) {
  const k = font + midi;
  if (!cache[k]) {
    const p = path.join(dir, font, midi + '.f32');
    if (!fs.existsSync(p)) return null;
    const b = fs.readFileSync(p);
    cache[k] = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
  }
  return cache[k];
}

function voicing(root, t) {
  const tones = t.iv.concat(t.opt.filter(() => rnd() < 0.5));
  const style = rnd();
  const bassIv = rnd() < 0.2 && tones.length >= 3 ? pick(tones.filter((x) => x !== 0)) : 0;
  const bass = 36 + ((root + bassIv) % 12) + (rnd() < 0.5 ? 12 : 0);
  const notes = [bass];
  if (style < 0.5) {
    // Vasen käsi basso, oikea käsi tiivis sointu 55..70
    let start = 55 + Math.floor(rnd() * 6);
    for (const iv of tones) {
      let m = start + (((root + iv) - start) % 12 + 12) % 12;
      notes.push(m);
    }
  } else {
    // Avoin: sävelet kahdessa oktaavissa bassosta ylöspäin
    let cur = bass;
    const order = tones.slice().sort((a, b) => a - b);
    const rot = order.indexOf(bassIv);
    const seq = order.slice(rot + 1).concat(order.slice(0, rot + 1));
    for (const iv of seq) {
      const pc = (root + iv) % 12;
      cur = cur + 1 + ((pc - cur - 1) % 12 + 12) % 12;
      if (rnd() < 0.4) cur += 12;
      if (cur > 88) cur -= 12;
      notes.push(cur);
    }
  }
  return { notes: [...new Set(notes)].sort((a, b) => a - b), bassPc: (root + bassIv) % 12 };
}

function render(font, notes) {
  const out = new Float32Array(Math.round(DUR * SR));
  for (const m of notes) {
    const s = sample(font, m);
    if (!s) continue;
    const vel = 0.55 + 0.45 * rnd();
    const off = Math.round(rnd() * 0.025 * SR) + Math.round(0.05 * SR);
    for (let i = 0; i + off < out.length && i < s.length; i++) out[i + off] += s[i] * vel;
  }
  // Puhelinmikrofoni: 1. kertaluvun ylipäästö ~150 Hz + kohina
  const a = Math.exp((-2 * Math.PI * 150) / SR);
  let px = 0, py = 0, peak = 0;
  for (let i = 0; i < out.length; i++) { const y = a * (py + out[i] - px); px = out[i]; py = y; out[i] = y; peak = Math.max(peak, Math.abs(y)); }
  const g = 0.3 / (peak || 1);
  for (let i = 0; i < out.length; i++) out[i] = out[i] * g + (rnd() * 2 - 1) * 0.0015;
  return out;
}

function detect(audio) {
  const tracker = CD.createTracker();
  const time = new Float32Array(2048);
  const votes = {}, byName = {};
  for (let start = 0; start + FFT <= audio.length; start += HOP) {
    const seg = audio.subarray(start, start + FFT);
    for (let i = 0; i < 2048; i++) time[i] = seg[FFT - 2048 + i];
    let s = 0; for (const x of time) s += x * x;
    const out = tracker.process(CD.magnitudeSpectrum(seg), Math.sqrt(s / 2048), SR, FFT, -55);
    if (out.silent || !out.current) continue;
    const k = out.shown.root + ':' + out.shown.type.id;
    votes[k] = (votes[k] || 0) + 1; byName[k] = out.shown;
  }
  const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return best ? byName[best[0]] : null;
}

const fonts = fontsArg.split(',');
const per = +perArg;
const pcsKey = (root, t) => t.iv.map((i) => (root + i) % 12).sort((a, b) => a - b).join(',');
let total = 0, exact = 0, rootOk = 0, sameSet = 0;
const byType = {}, byFont = {};
for (const font of fonts) {
  byFont[font] = [0, 0];
  for (let i = 0; i < per; i++) {
    const commonId = pick(COMMON);
    const t = rnd() < 0.5 ? CD.CHORD_TYPES.find((x) => x.id === commonId) : pick(TYPES);
    const root = Math.floor(rnd() * 12);
    const v = voicing(root, t);
    const got = detect(render(font, v.notes));
    const ok = got && got.root === root && got.type.id === t.id;
    // Sama sävelluokkajoukko (esim. C6 = Am7/C) hyväksytään erikseen
    const eq = got && !ok && pcsKey(got.root, got.type) === pcsKey(root, t);
    total++; if (ok) exact++; if (got && got.root === root) rootOk++; if (ok || eq) sameSet++;
    byFont[font][0]++; if (ok || eq) byFont[font][1]++;
    byType[t.id] = byType[t.id] || [0, 0]; byType[t.id][0]++; if (ok || eq) byType[t.id][1]++;
    if (verbose && !ok) {
      const want = CD.formatChord({ root, type: t, bass: v.bassPc === root ? null : v.bassPc });
      console.log(`${eq ? 'EQ  ' : 'FAIL'} ${font.padEnd(7)} ${want.padEnd(12)} -> ${got ? CD.formatChord(got) : '–'}   [${v.notes.map(CD.midiName).join(' ')}]`);
    }
  }
}
console.log(`Täsmälleen: ${exact}/${total}  sama säveljoukko: ${sameSet}/${total}  pohjasävel: ${rootOk}/${total}`);
console.log('Pianoittain:', Object.entries(byFont).map(([f, [n, k]]) => `${f} ${k}/${n}`).join(', '));
console.log('Heikoimmat tyypit:', Object.entries(byType).map(([id, [n, k]]) => [id, k / n, `${id} ${k}/${n}`]).sort((a, b) => a[1] - b[1]).slice(0, 10).map((x) => x[2]).join(', '));
