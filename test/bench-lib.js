// Yhteinen testipankin generaattori: satunnaiset soinnut oikeista pianonäytteistä.
// Satunnaislukujen järjestys on sama kuin alkuperäisessä sample-benchissä (tulokset vertailukelpoisia).
const fs = require('fs'), path = require('path');
const CD = require('../chord.js');
const SR = 48000, FFT = 16384, HOP = Math.round(0.09 * SR), DUR = 2.2, GATE = -55;
const COMMON = ['maj', 'min', '7', 'maj7', 'm7'];
// Kiinteä tyyppilista (2026-12-04 tilanne), jotta uudet tunnistintyypit eivät muuta testitapauksia.
const BENCH_IDS = ['maj','min','dim','aug','sus2','sus4','7','maj7','m7','m7b5','dim7','mmaj7','6','m6','7sus4','7b5','7#5','maj7#5','add9','madd9','69','m69','9','maj9','m9','9sus4','m11','maj7#11','13','m13','maj13','7b9','7#9','7#11','7b13','13b9','7alt','7b9b13','dimmaj7'];
const TYPES = BENCH_IDS.map((id) => CD.CHORD_TYPES.find((t) => t.id === id));

function makeBench(dir, fonts, per, seedStart) {
  let seed = seedStart;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const cache = {};
  const sample = (font, midi) => {
    const k = font + midi;
    if (!cache[k]) {
      const p = path.join(dir, font, midi + '.f32');
      if (!fs.existsSync(p)) return null;
      const b = fs.readFileSync(p);
      cache[k] = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
    }
    return cache[k];
  };
  function voicing(root, t) {
    const tones = t.iv.concat(t.opt.filter(() => rnd() < 0.5));
    const style = rnd();
    const bassIv = rnd() < 0.2 && tones.length >= 3 ? pick(tones.filter((x) => x !== 0)) : 0;
    const bass = 36 + ((root + bassIv) % 12) + (rnd() < 0.5 ? 12 : 0);
    const notes = [bass];
    if (style < 0.5) {
      const start = 55 + Math.floor(rnd() * 6);
      for (const iv of tones) notes.push(start + ((((root + iv) - start) % 12) + 12) % 12);
    } else {
      let cur = bass;
      const order = tones.slice().sort((a, b) => a - b);
      const rot = order.indexOf(bassIv);
      const seq = order.slice(rot + 1).concat(order.slice(0, rot + 1));
      for (const iv of seq) {
        const pc = (root + iv) % 12;
        cur = cur + 1 + (((pc - cur - 1) % 12) + 12) % 12;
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
    const a = Math.exp((-2 * Math.PI * 150) / SR);
    let px = 0, py = 0, peak = 0;
    for (let i = 0; i < out.length; i++) { const y = a * (py + out[i] - px); px = out[i]; py = y; out[i] = y; peak = Math.max(peak, Math.abs(y)); }
    const g = 0.3 / (peak || 1);
    for (let i = 0; i < out.length; i++) out[i] = out[i] * g + (rnd() * 2 - 1) * 0.0015;
    return out;
  }
  const cases = [];
  for (const font of fonts) {
    for (let i = 0; i < per; i++) {
      const commonId = pick(COMMON);
      const t = rnd() < 0.5 ? CD.CHORD_TYPES.find((x) => x.id === commonId) : pick(TYPES);
      const root = Math.floor(rnd() * 12);
      const v = voicing(root, t);
      cases.push({ font, root, type: t, notes: v.notes, bassPc: v.bassPc, audio: render(font, v.notes) });
    }
  }
  return cases;
}

/** Kehysten spektrit ja RMS; withNotes=true laskee myös extractNotes-tuloksen välimuistiin. */
function frames(audio, withNotes) {
  const out = [];
  const time = new Float32Array(2048);
  for (let start = 0; start + FFT <= audio.length; start += HOP) {
    const seg = audio.subarray(start, start + FFT);
    for (let i = 0; i < 2048; i++) time[i] = seg[FFT - 2048 + i];
    let s = 0; for (const x of time) s += x * x;
    const rms = Math.sqrt(s / 2048);
    const silent = 20 * Math.log10(rms + 1e-9) < GATE;
    const mags = silent ? null : CD.magnitudeSpectrum(seg);
    const r = withNotes && mags ? CD.extractNotes(mags, SR, FFT) : null;
    out.push({ rms, mags: r ? null : mags, r });
  }
  return out;
}

/** Ajaa trackerin kehysten yli ja palauttaa eniten ääniä saaneen soinnun. */
function detectFrames(fr, trackerOpts) {
  const tracker = CD.createTracker(trackerOpts);
  const votes = {}, byName = {};
  for (const f of fr) {
    const out = tracker.process(f.mags, f.rms, SR, FFT, GATE, f.r || undefined);
    if (out.silent || !out.current) continue;
    const k = out.shown.root + ':' + out.shown.type.id;
    votes[k] = (votes[k] || 0) + 1; byName[k] = out.shown;
  }
  const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return best ? byName[best[0]] : null;
}

// Valinnainen kvintti (esim. m7) kuuluu joukkoon: Ab6 = Fm7/Ab
const pcsKey = (root, t, f5) => t.iv.concat(f5 && t.opt.includes(7) ? [7] : []).map((i) => (root + i) % 12).sort((a, b) => a - b).join(',');
function score(c, got) {
  const ok = !!got && got.root === c.root && got.type.id === c.type.id;
  const eq = !!got && !ok && [false, true].some((f5) => pcsKey(got.root, got.type, f5) === pcsKey(c.root, c.type, f5));
  return { ok, eq, root: !!got && got.root === c.root };
}

module.exports = { makeBench, frames, detectFrames, score, SR, FFT };
