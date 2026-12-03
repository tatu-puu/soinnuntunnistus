// Soinnuntunnistus: spektri -> nuotit -> kromavektori -> sointu.
// Toimii sekä selaimessa (window.ChordDetect) että Nodessa (module.exports).
(function (root) {
  'use strict';

  const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

  // Sointutyypit: intervallit pohjasävelestä + pieni prioripaino (yleiset soinnut voittavat tasatilanteet).
  const CHORD_TYPES = [
    { sym: '',     name: 'duuri',          iv: [0, 4, 7],      prior: 1.00 },
    { sym: 'm',    name: 'molli',          iv: [0, 3, 7],      prior: 1.00 },
    { sym: '7',    name: 'dominanttiseptimi', iv: [0, 4, 7, 10], prior: 0.97 },
    { sym: 'maj7', name: 'suuri septimi',  iv: [0, 4, 7, 11],  prior: 0.96 },
    { sym: 'm7',   name: 'mollin septimi', iv: [0, 3, 7, 10],  prior: 0.97 },
    { sym: 'dim',  name: 'vähennetty',     iv: [0, 3, 6],      prior: 0.92 },
    { sym: 'aug',  name: 'ylinousseva',    iv: [0, 4, 8],      prior: 0.88 },
    { sym: 'sus2', name: 'sus2',           iv: [0, 2, 7],      prior: 0.90 },
    { sym: 'sus4', name: 'sus4',           iv: [0, 5, 7],      prior: 0.92 },
    { sym: 'm7b5', name: 'puolivähennetty', iv: [0, 3, 6, 10], prior: 0.93 },
    { sym: 'dim7', name: 'vähennetty septimi', iv: [0, 3, 6, 9], prior: 0.90 },
    { sym: '6',    name: 'seksti',         iv: [0, 4, 7, 9],   prior: 0.90 },
    { sym: 'm6',   name: 'mollin seksti',  iv: [0, 3, 7, 9],   prior: 0.90 },
    { sym: 'add9', name: 'add9',           iv: [0, 2, 4, 7],   prior: 0.88 },
    { sym: 'mmaj7', name: 'molli suuri septimi', iv: [0, 3, 7, 11], prior: 0.85 },
    { sym: '5',    name: 'kvintti (power)', iv: [0, 7],        prior: 0.80 },
  ];

  const MIDI_LO = 36;  // C2
  const MIDI_HI = 96;  // C7
  const CENTS_WIN = 35;

  const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const midiName = (m) => NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

  // Harmonisten osasävelten etäisyys puolisävelinä (pyöristettynä) ja oletettu suhteellinen voimakkuus.
  const HARMONICS = [
    { h: 2, st: 12, w: 0.55 },
    { h: 3, st: 19, w: 0.40 },
    { h: 4, st: 24, w: 0.30 },
    { h: 5, st: 28, w: 0.25 },
    { h: 6, st: 31, w: 0.20 },
  ];

  /**
   * mags: Float32Array lineaarisia magnitudeja (FFT-binit 0..fftSize/2)
   * Palauttaa { notes: [{midi, energy}], chroma: [12], bass: midi|null, peak }
   */
  function extractNotes(mags, sampleRate, fftSize) {
    const binHz = sampleRate / fftSize;
    const ratio = Math.pow(2, CENTS_WIN / 1200);
    const energy = new Float64Array(MIDI_HI + 1);

    // Kohinataso: mediaani alueelta 60–4000 Hz
    const lo = Math.floor(60 / binHz), hi = Math.min(mags.length - 1, Math.ceil(4000 / binHz));
    const slice = Array.from(mags.subarray ? mags.subarray(lo, hi) : mags.slice(lo, hi)).sort((a, b) => a - b);
    const noise = slice[Math.floor(slice.length / 2)] || 1e-12;

    let peak = 0;
    for (let m = MIDI_LO; m <= MIDI_HI; m++) {
      const f = midiToFreq(m);
      let b0 = Math.round(f / ratio / binHz), b1 = Math.round(f * ratio / binHz);
      if (b1 >= mags.length) break;
      let mx = 0;
      for (let b = b0; b <= b1; b++) if (mags[b] > mx) mx = mags[b];
      // Vaaditaan paikallinen huippu: nuotin oma ikkuna on vahvempi kuin naapurinuottien välissä oleva laakso
      const e = mx > noise * 4 ? mx * mx : 0;
      energy[m] = e;
      if (e > peak) peak = e;
    }
    if (peak === 0) return { notes: [], chroma: new Array(12).fill(0), bass: null, peak: 0, noise };

    // Puolisävelvuoto: jos naapurinuotti on paljon vahvempi, kyseessä on todennäköisesti sama huippu.
    const raw = Float64Array.from(energy);
    for (let m = MIDI_LO; m <= MIDI_HI; m++) {
      const nb = Math.max(raw[m - 1] || 0, raw[m + 1] || 0);
      if (raw[m] < nb * 0.25) energy[m] = 0;
    }

    // Harmonisten osasävelten vaimennus alhaalta ylös.
    const resid = Float64Array.from(energy);
    for (let m = MIDI_LO; m <= MIDI_HI; m++) {
      if (resid[m] <= 0) continue;
      for (const { st, w } of HARMONICS) {
        const t = m + st;
        if (t > MIDI_HI) break;
        resid[t] = Math.max(0, resid[t] - energy[m] * w * w * 4);
      }
    }

    let rmax = 0;
    for (let m = MIDI_LO; m <= MIDI_HI; m++) if (resid[m] > rmax) rmax = resid[m];

    const notes = [];
    const chroma = new Array(12).fill(0);
    const thr = rmax * 0.03; // -15 dB amplitudissa
    for (let m = MIDI_LO; m <= MIDI_HI; m++) {
      if (resid[m] > thr) {
        notes.push({ midi: m, energy: resid[m] / rmax });
        chroma[m % 12] += Math.sqrt(resid[m] / rmax);
      }
    }
    let bass = null;
    for (const n of notes) if (n.energy > 0.08) { bass = n.midi; break; }
    return { notes, chroma, bass, peak, noise };
  }

  function normalize(v) {
    const mx = Math.max(...v);
    return mx > 0 ? v.map((x) => x / mx) : v.slice();
  }

  /**
   * chroma: 12-alkioinen vektori, bassPc: basson sävelluokka tai null.
   * Palauttaa järjestetyn listan ehdokkaita.
   */
  function matchChord(chroma, bassPc) {
    const c = normalize(chroma);
    const norm = Math.sqrt(c.reduce((s, x) => s + x * x, 0)) || 1;
    const out = [];
    for (let r = 0; r < 12; r++) {
      for (const t of CHORD_TYPES) {
        const tones = t.iv.map((i) => (r + i) % 12);
        let dot = 0;
        for (const p of tones) dot += c[p];
        let cos = dot / (norm * Math.sqrt(tones.length));
        // Puuttuva sointuääni rangaistaan erikseen (pohjasävel ja terssi tärkeimmät)
        let missing = 0;
        for (const p of tones) if (c[p] < 0.12) missing++;
        let score = cos * t.prior - missing * 0.08;
        if (bassPc !== null && bassPc === r) score += 0.06;
        const name = NOTE_NAMES[r] + t.sym;
        const slash = bassPc !== null && bassPc !== r && tones.includes(bassPc) ? '/' + NOTE_NAMES[bassPc] : '';
        out.push({ name: name + slash, root: r, type: t, score, tones });
      }
    }
    out.sort((a, b) => b.score - a.score);
    return out;
  }

  // Apuri testejä varten: suora DFT/FFT + Blackman-ikkuna (sama kuin AnalyserNoden ikkuna)
  function magnitudeSpectrum(samples) {
    const n = samples.length;
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = 0.16, a0 = (1 - a) / 2, a1 = 0.5, a2 = a / 2;
      const w = a0 - a1 * Math.cos((2 * Math.PI * i) / n) + a2 * Math.cos((4 * Math.PI * i) / n);
      re[i] = samples[i] * w;
    }
    // iteratiivinen radix-2 FFT
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const ar = re[i + k + len / 2], ai = im[i + k + len / 2];
          const tr = ar * cr - ai * ci, ti = ar * ci + ai * cr;
          re[i + k + len / 2] = re[i + k] - tr; im[i + k + len / 2] = im[i + k] - ti;
          re[i + k] += tr; im[i + k] += ti;
          const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
    const mags = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) mags[i] = Math.hypot(re[i], im[i]) / n;
    return mags;
  }

  const api = { NOTE_NAMES, CHORD_TYPES, midiName, midiToFreq, extractNotes, matchChord, magnitudeSpectrum };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ChordDetect = api;
})(typeof window !== 'undefined' ? window : globalThis);
