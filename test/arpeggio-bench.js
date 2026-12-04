// Murtosointujen testipankki: soinnun sävelet soitetaan peräkkäin oikeista pianonäytteistä.
// Tila "pedal": sävelet soivat loppuun asti; "dry": jokainen sävel vaimennetaan ennen seuraavaa.
// Käyttö: node test/arpeggio-bench.js <näytehakemisto> [pianot] [per piano=40] [siemen=1] [--verbose]
const fs = require('fs'), path = require('path');
const CD = require('../chord.js');
const { frames, SR } = require('./bench-lib.js');

const [dir, fontsArg = 'fluid,musyng,fatboy,bright,honky', perArg = '40', seedArg = '1'] = process.argv.slice(2);
const verbose = process.argv.includes('--verbose');
const TYPES = ['maj', 'min', 'dim', 'aug', '7', 'maj7', 'm7', 'm7b5', 'sus4', '6'].map((id) => CD.CHORD_TYPES.find((t) => t.id === id));
const STEP = 0.3, TAIL = 1.2, HOP_S = 0.09;

let seed = +seedArg;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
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

function render(font, notes, dry) {
  const len = Math.round((0.05 + notes.length * STEP + TAIL) * SR);
  const out = new Float32Array(len);
  notes.forEach((m, j) => {
    const s = sample(font, m);
    if (!s) return;
    const vel = 0.6 + 0.4 * rnd();
    const off = Math.round((0.05 + j * STEP + rnd() * 0.02) * SR);
    // Kuivassa tilassa viimeinen sävel saa soida, muut vaimennetaan 60 ms:ssa ennen seuraavaa iskua.
    const stop = dry && j < notes.length - 1 ? Math.round((STEP - 0.03) * SR) : Infinity;
    const fade = Math.round(0.06 * SR);
    for (let i = 0; i + off < len && i < s.length; i++) {
      let g = vel;
      if (i > stop) g *= Math.max(0, 1 - (i - stop) / fade);
      if (g === 0) break;
      out[i + off] += s[i] * g;
    }
  });
  let peak = 0;
  for (const x of out) peak = Math.max(peak, Math.abs(x));
  const g = 0.3 / (peak || 1);
  for (let i = 0; i < len; i++) out[i] = out[i] * g + (rnd() * 2 - 1) * 0.0015;
  return out;
}

// Valinnainen kvintti kuuluu joukkoon tai ei (Ab6 = Fm7/Ab)
const pcsKey = (root, t, f5) => t.iv.concat(f5 && t.opt.includes(7) ? [7] : []).map((i) => (root + i) % 12).sort((a, b) => a - b).join(',');
const same = (a, b) => [false, true].some((f5) => pcsKey(a.root, a.type, f5) === pcsKey(b.root, b.type, f5));
const fonts = fontsArg.split(',');
const res = { pedal: [0, 0], dry: [0, 0] };
const perFont = {};
for (const font of fonts) {
  for (let i = 0; i < +perArg; i++) {
    const t = pick(TYPES), root = Math.floor(rnd() * 12);
    const dry = rnd() < 0.5;
    // Sävelet nousevassa järjestyksessä pohjasävelestä (oktaavi 3 tai 4), joskus pohjasävel oktaavia alempana.
    const base = 48 + root + (rnd() < 0.4 ? 12 : 0) - (root > 7 ? 12 : 0);
    const notes = t.iv.map((iv) => base + iv);
    if (rnd() < 0.5) notes.push(base + 12);
    const audio = render(font, notes, dry);
    if (process.env.ARP_DUMP && font + (dry ? ' dry ' : ' pedal ') + notes.map(CD.midiName).join(' ') === process.env.ARP_DUMP) fs.writeFileSync(process.env.ARP_DUMP_OUT, Buffer.from(audio.buffer));
    const fr = frames(audio, false);
    const tracker = CD.createTracker();
    const lastOn = 0.05 + (notes.length - 1) * STEP;
    const votes = {}, byName = {};
    fr.forEach((f, k) => {
      const out = tracker.process(f.mags, f.rms, SR, 16384, -55);
      const tEnd = (k * HOP_S * SR + 16384) / SR; // ikkunan loppuhetki
      if (tEnd < lastOn + 0.25 || out.silent || !out.current) return;
      const key = out.shown.name;
      votes[key] = (votes[key] || 0) + 1; byName[key] = out.shown;
    });
    const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
    const got = best ? byName[best[0]] : null;
    const ok = !!got && same(got, { root, type: t });
    const mode = dry ? 'dry' : 'pedal';
    res[mode][0] += ok; res[mode][1]++;
    perFont[font] = (perFont[font] || 0) + ok;
    if (verbose && !ok) console.log(`FAIL ${font.padEnd(7)} ${mode.padEnd(5)} ${(CD.NOTE_NAMES[root] + t.id).padEnd(10)} -> ${got ? got.name : '–'}   [${notes.map(CD.midiName).join(' ')}]`);
  }
}
const tot = res.pedal[0] + res.dry[0], n = res.pedal[1] + res.dry[1];
console.log(`Murtosoinnut: ${tot}/${n}   pedaali ${res.pedal[0]}/${res.pedal[1]}   kuiva ${res.dry[0]}/${res.dry[1]}`);
console.log('Pianoittain: ' + fonts.map((f) => `${f} ${perFont[f] || 0}`).join(', '));
