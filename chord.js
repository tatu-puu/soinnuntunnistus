// Soinnuntunnistus: spektri -> nuotit -> kromavektori -> sointu.
// Toimii sekä selaimessa (window.ChordDetect) että Nodessa (module.exports).
(function (root) {
  'use strict';

  const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

  // Sointutyypit. iv = pakolliset intervallit, opt = valinnaiset (esim. kvintti jätetään usein pois),
  // prior = yleisyyspaino. Symbolit merkintätavoittain: pop, jazz (Real Book), fi (suomalainen); solfège käyttää pop-symboleja.
  // Suomalaisessa merkinnässä muunnetut sävelet +/-: b9 -> -9, #11 -> +11.
  const T = (id, iv, opt, prior, pop, jazz, fi, name) => ({ id, iv, opt, prior, sym: { pop, jazz, fi, sol: pop }, name });
  const CHORD_TYPES = [
    // kolmisoinnut
    T('maj',   [0, 4, 7], [], 1.000, '', '', '', 'duuri'),
    T('min',   [0, 3, 7], [], 1.000, 'm', '-', 'm', 'molli'),
    T('dim',   [0, 3, 6], [], 0.965, 'dim', '°', 'dim', 'vähennetty'),
    T('aug',   [0, 4, 8], [], 0.950, 'aug', '+', '+', 'ylinousseva'),
    T('sus2',  [0, 2, 7], [], 0.975, 'sus2', 'sus2', 'sus2', 'sus2'),
    T('sus4',  [0, 5, 7], [], 0.965, 'sus4', 'sus4', 'sus4', 'sus4'),
    T('5',     [0, 7], [], 0.850, '5', '5', '5', 'kvintti (power chord)'),
    // nelisoinnut
    T('7',     [0, 4, 10], [7], 0.980, '7', '7', '7', 'dominanttiseptimi'),
    T('maj7',  [0, 4, 11], [7], 0.980, 'maj7', 'Δ7', 'maj7', 'suuri septimi'),
    T('m7',    [0, 3, 10], [7], 0.980, 'm7', '-7', 'm7', 'mollin septimi'),
    T('m7b5',  [0, 3, 6, 10], [], 0.965, 'm7b5', 'ø7', 'm7-5', 'puolivähennetty'),
    T('dim7',  [0, 3, 6, 9], [], 0.950, 'dim7', '°7', 'dim7', 'vähennetty septimi'),
    T('mmaj7', [0, 3, 11], [7], 0.935, 'm(maj7)', '-Δ7', 'm(maj7)', 'molli, suuri septimi'),
    T('6',     [0, 4, 7, 9], [], 0.950, '6', '6', '6', 'seksti'),
    T('m6',    [0, 3, 7, 9], [], 0.950, 'm6', '-6', 'm6', 'mollin seksti'),
    T('7sus4', [0, 5, 10], [7], 0.950, '7sus4', '7sus4', '7sus4', 'septimi, sus4'),
    T('7b5',   [0, 4, 6, 10], [], 0.920, '7b5', '7♭5', '7-5', 'septimi, alennettu kvintti'),
    T('7#5',   [0, 4, 8, 10], [], 0.935, '7#5', '+7', '7+5', 'septimi, ylinousseva kvintti'),
    T('maj7#5', [0, 4, 8, 11], [], 0.935, 'maj7#5', 'Δ7♯5', 'maj7+5', 'suuri septimi, ylinousseva kvintti'),
    // lisäsävelet
    T('add9',  [0, 2, 4, 7], [], 0.950, 'add9', 'add9', 'add9', 'lisätty nooni'),
    T('madd9', [0, 2, 3, 7], [], 0.960, 'm(add9)', '-(add9)', 'm(add9)', 'molli, lisätty nooni'),
    T('69',    [0, 2, 4, 9], [7], 0.935, '6/9', '6/9', '6/9', 'seksti-nooni'),
    T('m69',   [0, 2, 3, 9], [7], 0.935, 'm6/9', '-6/9', 'm6/9', 'mollin seksti-nooni'),
    // laajennetut
    T('9',     [0, 2, 4, 10], [7], 0.950, '9', '9', '9', 'nooni'),
    T('maj9',  [0, 2, 4, 11], [7], 0.950, 'maj9', 'Δ9', 'maj9', 'suuri nooni'),
    T('m9',    [0, 2, 3, 10], [7], 0.950, 'm9', '-9', 'm9', 'mollin nooni'),
    T('m9b5',  [0, 2, 3, 6, 10], [], 0.900, 'm9b5', 'ø9', 'm9-5', 'puolivähennetty nooni'),
    T('9sus4', [0, 2, 5, 10], [7], 0.935, '9sus4', '9sus4', '9sus4', 'nooni, sus4'),
    T('m11',   [0, 3, 5, 10], [2, 7], 0.935, 'm11', '-11', 'm11', 'mollin undesimi'),
    T('maj7#11', [0, 4, 6, 11], [2, 7], 0.935, 'maj7#11', 'Δ7♯11', 'maj7+11', 'lyydinen (suuri septimi, ylinousseva undesimi)'),
    T('13',    [0, 4, 9, 10], [2, 7], 0.935, '13', '13', '13', 'tredesimi'),
    T('m13',   [0, 3, 9, 10], [2, 7], 0.935, 'm13', '-13', 'm13', 'mollin tredesimi'),
    T('maj13', [0, 4, 9, 11], [2, 7], 0.850, 'maj13', 'Δ13', 'maj13', 'suuri tredesimi'),
    T('maj13#11', [0, 4, 6, 9, 11], [2, 7], 0.900, 'maj13#11', 'Δ13♯11', 'maj13+11', 'lyydinen tredesimi (suuri tredesimi, ylinousseva undesimi)'),
    // muunnellut dominantit
    T('7b9',   [0, 1, 4, 10], [7], 0.935, '7b9', '7♭9', '7-9', 'septimi, alennettu nooni'),
    T('7#9',   [0, 3, 4, 10], [7], 0.935, '7#9', '7♯9', '7+9', 'septimi, ylinousseva nooni (Hendrix)'),
    T('7b9#9', [0, 1, 3, 4, 10], [7], 0.900, '7b9#9', '7♭9♯9', '7-9+9', 'septimi, alennettu ja ylinousseva nooni'),
    T('7#11',  [0, 4, 6, 10], [2, 7], 0.935, '7#11', '7♯11', '7+11', 'lyydis-dominantti'),
    T('7b13',  [0, 4, 8, 10], [2], 0.850, '7b13', '7♭13', '7-13', 'septimi, alennettu tredesimi'),
    T('13b9',  [0, 1, 4, 9, 10], [], 0.960, '13b9', '13♭9', '13-9', 'tredesimi, alennettu nooni'),
    T('7alt',  [0, 3, 4, 8, 10], [1], 0.910, '7alt', '7alt', '7alt', 'altered-dominantti (♯9 ♭13)'),
    T('7b9b13', [0, 1, 4, 8, 10], [], 0.900, '7b9b13', '7♭9♭13', '7-9-13', 'septimi, ♭9 ♭13'),
    T('add4',  [0, 4, 5, 7], [], 0.900, 'add4', 'add4', 'add4', 'lisätty kvartti'),
    T('madd4', [0, 3, 5, 7], [], 0.900, 'm(add4)', '-(add4)', 'm(add4)', 'molli, lisätty kvartti'),
    T('mmaj9', [0, 2, 3, 11], [7], 0.925, 'm(maj9)', '-Δ9', 'm(maj9)', 'molli, suuri nooni'),
    T('11',    [0, 4, 5, 10], [2, 7], 0.870, '11', '11', '11', 'undesimi'),
    T('maj11', [0, 4, 5, 11], [2, 7], 0.870, 'maj11', 'Δ11', 'maj11', 'suuri undesimi'),
    T('dimmaj7', [0, 3, 6, 11], [], 0.875, 'dim(maj7)', '°Δ7', 'dim(maj7)', 'vähennetty, suuri septimi'),
  ];

  // Sävelnimet merkintätavoittain
  const ROOTS = {
    pop:  ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
    jazz: ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
    fi:   ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'B', 'H'],
    sol:  ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'],
  };
  // Suomalaiset sävelnimet sanallista kuvausta varten (Fis-molli, Es-duuri)
  const FI_WORDS = ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'];
  const FI_SHARP = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'Ais', 'H'];
  const NOTATIONS = { pop: 'Pop', jazz: 'Jazz', fi: 'Suomi', sol: 'Do-Re-Mi' };

  // Säädettävät pisteytysparametrit (test/tune.js hakee näitä)
  const P = { missThr: 0.12, missPen: 0.09, bassBonus: 0.045, priorExp: 1, minScore: 0.72, stableFrames: 3, dyadFrames: 6,
    harmThr: 4, h7Rel: 0.12, softVal: 0.08, softRaw: 0.2, noteThr: 0.01, releaseFrames: 6, arpLeak: 1.7, arpPreferNow: 1, arpNowLvl: 0.02, arpSilence: 4, arpFlat: 1, relOnsetFrames: 2, relOnsetWin: 5, arpFullHarm: 4, arpH7: 1, arpKeep: 1, arpStruck: 2.5, arpKeepMax: 3, arpKeepWin: 1, arpStruckOnset: 3, arpResetStrong: 0, tune: 1, tuneDecay: 0.995, tuneMinW: 5, tuneMin: 20, tuneConf: 0, arpMaj7: 2, arpBassSet: 1, arpKeepQuiet: 1, arpCycle: 2, arpCyclePrev: 1, lowLeakSrc: 1, h5dev: -6, h5rel: 0.3, h5lo: 60, h5stretch: 3, h5tol: 3, h5real: 12, h5realEt: 4, h5realK: 0.25, h5realLo: 48, h7tol: 11, h7stretch: 5, h7rel: 1, semiFreq: 1, semiFreqHi: 52, semiFreqTol: 20, h5sub: 6, h7real: 18, h7realEt: 9, h7realRel: 0.05, h5subHi: 45, h5subTol: 6, subBass: 1, subNoBoost: 1, subCents: 30, subMin: 0.1, subLeak: 1, subRel: 0.1, bassH3: 1, bassH3Lo: 38, bassH3Rat: 0.3 };
  // Testien parametrihaku (test/tune-all.js) voi ohittaa arvoja ympäristömuuttujalla.
  if (typeof process !== 'undefined' && process.env && process.env.CHORD_P) Object.assign(P, JSON.parse(process.env.CHORD_P));
  // Samoin sointutyyppien priorit: CHORD_PRIOR='{"m9":0.96}'.
  if (typeof process !== 'undefined' && process.env && process.env.CHORD_PRIOR) { const o = JSON.parse(process.env.CHORD_PRIOR); for (const ct of CHORD_TYPES) if (ct.id in o) ct.prior = o[ct.id]; }

  const MIDI_LO = 36;  // C2
  const MIDI_HI = 96;  // C7
  const CENTS_WIN = 35;
  const BASS_MIN = 0.02, BASS_H3 = 0.5;
  // Yläsävelpaikat, joilla heikko nuotti vaatii korkeamman kynnyksen (myös 7. yläsävel = pieni septimi +34).
  const SUSPECT_ST = [12, 19, 24, 28, 31];

  const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const midiName = (m) => NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

  // Harmonisten osasävelten etäisyys puolisävelinä (pyöristettynä) ja oletettu suhteellinen voimakkuus.
  const HARMONICS = [
    { h: 2, st: 12, w: 0.55 },
    { h: 3, st: 19, w: 0.5 },
    { h: 4, st: 24, w: 0.30 },
    { h: 5, st: 28, w: 0.25 },
    { h: 6, st: 31, w: 0.20 },
  ];

  /**
   * mags: Float32Array lineaarisia magnitudeja (FFT-binit 0..fftSize/2)
   * Palauttaa { notes: [{midi, energy}], chroma: [12], bass: midi|null, peak }
   */
  function extractNotes(mags, sampleRate, fftSize, opts = {}) {
    const binHz = sampleRate / fftSize;
    const ratio = Math.pow(2, CENTS_WIN / 1200);
    const energy = new Float64Array(MIDI_HI + 1);

    // Kohinataso: mediaani alueelta 60–4000 Hz
    const lo = Math.floor(60 / binHz), hi = Math.min(mags.length - 1, Math.ceil(4000 / binHz));
    const slice = Array.from(mags.subarray ? mags.subarray(lo, hi) : mags.slice(lo, hi)).sort((a, b) => a - b);
    const noise = slice[Math.floor(slice.length / 2)] || 1e-12;

    // Viritys: opts.tune senttiä tasavireestä (A4 = 440 Hz). Nuottien ikkunat siirretään sen mukaan.
    const tuneMul = Math.pow(2, (opts.tune || 0) / 1200);
    const peakBin = new Int32Array(MIDI_HI + 1);
    let peak = 0;
    for (let m = MIDI_LO; m <= MIDI_HI; m++) {
      const f = midiToFreq(m) * tuneMul;
      let b0 = Math.round(f / ratio / binHz), b1 = Math.round(f * ratio / binHz);
      if (b1 >= mags.length) break;
      let mx = 0;
      for (let b = b0; b <= b1; b++) if (mags[b] > mx) { mx = mags[b]; peakBin[m] = b; }
      // Vaaditaan paikallinen huippu: nuotin oma ikkuna on vahvempi kuin naapurinuottien välissä oleva laakso
      const e = mx > noise * 4 ? mx * mx : 0;
      energy[m] = e;
      if (e > peak) peak = e;
    }
    if (peak === 0) return { notes: [], chroma: new Array(12).fill(0), bass: null, peak: 0, noise };

    // Puolisävelvuoto: jos naapurinuotti on paljon vahvempi, kyseessä on todennäköisesti sama huippu.
    // Vain matalilla taajuuksilla, joilla puolisävelväli on ikkunafunktion pääkeilaa kapeampi.
    const raw = Float64Array.from(energy);
    const leakTop = Math.min(MIDI_HI, Math.round(69 + 12 * Math.log2((binHz * 55) / 440)));
    for (let m = MIDI_LO; m <= leakTop; m++) {
      const nb = Math.max(raw[m - 1] || 0, raw[m + 1] || 0);
      if (raw[m] < nb * 0.25) energy[m] = 0;
    }

    // Harmonisten osasävelten vaimennus alhaalta ylös.
    const resid = Float64Array.from(energy);
    // Bassonuotin 3. yläsävel = basson kvintti, joka kuuluu lähes aina sointuun: sitä ei vaimenneta
    // (avoin voicing G3 + D5 säilyy). Muiden nuottien 3. yläsävel vaimennetaan (C E G: E:n yläsävel B).
    let emax = 0;
    for (let m = MIDI_LO; m <= MIDI_HI; m++) if (energy[m] > emax) emax = energy[m];
    let bassM = -1;
    for (let m = MIDI_LO; m <= MIDI_HI; m++) if (energy[m] > emax * BASS_MIN) { bassM = m; break; }
    // Alarajan (C2) alapuolella soiva perussävel (F1 = 44 Hz): sen 2. osasävel on alin nuotti, mutta 3. (kvintti), 5. ja 6. osasävel
    // näkyisivät omina nuotteinaan. Tunnistetaan omasta spektrihuipusta (ei ikkunaa: puolisävel < bin) ja vaimennetaan osasävelet 2. osasävelen voimakkuudella.
    const subHit = new Uint8Array(MIDI_HI + 1);
    if (P.subBass > 0) for (let m = MIDI_LO - 12; m < MIDI_LO; m++) {
      const f = midiToFreq(m) * tuneMul, k0 = Math.round(f / binHz);
      let k = k0; for (const j of [k0 - 1, k0 + 1]) if (mags[j] > mags[k]) k = j;
      if (k <= 0 || mags[k] < mags[k - 1] || mags[k] < mags[k + 1]) continue;
      const y0 = mags[k - 1], y1 = mags[k], y2 = mags[k + 1], den = y0 - 2 * y1 + y2, fp = (k + (den < 0 ? (0.5 * (y0 - y2)) / den : 0)) * binHz;
      const ref = energy[m + 12];
      if (Math.abs(1200 * Math.log2(fp / f)) > P.subCents || ref <= emax * P.subMin || y1 * y1 < ref * P.subRel || y1 < noise * 4) continue;
      // Alabasson (B1) huipun rinne C2:n ikkunassa (C2:n maksimi ikkunan alareunassa, alabassohuipun vieressä) ei ole C2.
      if (P.subLeak && m === MIDI_LO - 1 && peakBin[MIDI_LO] <= k + 1 && mags[peakBin[MIDI_LO]] < y1) { energy[MIDI_LO] = 0; resid[MIDI_LO] = 0; if (bassM === MIDI_LO) { bassM = -1; for (let j = MIDI_LO + 1; j <= MIDI_HI; j++) if (energy[j] > emax * BASS_MIN) { bassM = j; break; } } }
      for (const { st, w } of HARMONICS) if (st > 12 && m + st <= MIDI_HI) { resid[m + st] = Math.max(0, resid[m + st] - ref * w * w * 4 * P.subBass); if (P.subNoBoost) subHit[m + st] = 1; }
    }
    for (let m = MIDI_LO; m <= MIDI_HI; m++) {
      if (resid[m] <= 0) continue;
      for (const { st, w } of HARMONICS) {
        const t = m + st;
        if (t > MIDI_HI) break;
        // Hyvin matala basso (< D2), jonka +19 on raakana yli 0.3 × perussävel: perussävel on vaimentunut (puhelimen ylipäästö)
        // ja +19 on basson 3. osasävel → täysi vaimennus (C2 + G3 ei näy Cdim → Cm, Caug → Abmaj7#5).
        const ww = m === bassM && st === 19 ? w * (m < P.bassH3Lo && energy[t] > energy[m] * P.bassH3Rat ? P.bassH3 : BASS_H3) : w;
        resid[t] = Math.max(0, resid[t] - energy[m] * ww * ww * 4);
      }
    }

    // Heikko perustaajuus (matalat pianonuotit): jos nuotilla on oma huippu, sen yläsävelet vahvistavat sitä.
    const boosted = Float64Array.from(resid);
    for (let m = MIDI_LO; m <= MIDI_HI; m++) {
      if (energy[m] <= 0) continue;
      let add = 0;
      for (const { st, w } of HARMONICS) {
        const t = m + st;
        if (t > MIDI_HI) break;
        add += Math.min(raw[t], energy[m] * 16) * w * 0.5;
      }
      if (!subHit[m]) boosted[m] += Math.min(add, raw[m + 12] || 0);
    }
    // Matalassa rekisterissä (alle E3) puolisävelen päässä olevista nuoteista pidetään vain vahvempi (oma energia).
    for (let m = MIDI_LO; m < 52; m++) {
      if (energy[m] > 0 && energy[m + 1] > 0) {
        // Ikkunat limittyvät binitasolla (sama maksimibini molemmille) → valinta interpoloidun huipun taajuudesta.
        let pick = energy[m] < energy[m + 1] ? m + 1 : m;
        if (P.semiFreq && m < P.semiFreqHi && peakBin[m] === peakBin[m + 1]) {
          const k = peakBin[m];
          if (k > 0 && mags[k] >= mags[k - 1] && mags[k] >= mags[k + 1]) {
            const y0 = mags[k - 1], y1 = mags[k], y2 = mags[k + 1], den = y0 - 2 * y1 + y2, fp = (k + (den < 0 ? (0.5 * (y0 - y2)) / den : 0)) * binHz;
            const c0 = Math.abs(1200 * Math.log2(fp / (midiToFreq(m) * tuneMul))), c1 = Math.abs(1200 * Math.log2(fp / (midiToFreq(m + 1) * tuneMul)));
            if (Math.min(c0, c1) < P.semiFreqTol) pick = c0 <= c1 ? m : m + 1;
          }
        }
        if (pick === m + 1) boosted[m] = 0; else boosted[m + 1] = 0;
      }
    }
    for (let m = MIDI_LO; m <= MIDI_HI; m++) resid[m] = boosted[m];
    // Yläsävelpäätelmien lähteet: matalassa rekisterissä puolisävelnaapuriaan heikompi nuotti on vuotoa, ei oma nuotti.
    const src = Float64Array.from(energy);
    if (P.lowLeakSrc) for (let m = MIDI_LO; m < 52; m++) if (energy[m] > 0 && (energy[m - 1] > energy[m] || energy[m + 1] > energy[m])) src[m] = 0;

    const centsOff = (m) => { const b = peakBin[m]; if (b <= 0 || b + 1 >= mags.length) return 0;
      const y0 = mags[b - 1], y1 = mags[b], y2 = mags[b + 1], den = y0 - 2 * y1 + y2, d = den < 0 ? (0.5 * (y0 - y2)) / den : 0;
      return 1200 * Math.log2(((b + d) * binHz) / (midiToFreq(m) * tuneMul)); };
    let rmax = 0;
    for (let m = MIDI_LO; m <= MIDI_HI; m++) if (resid[m] > rmax) rmax = resid[m];

    const notes = [];
    const chroma = new Array(12).fill(0);
    const thr = rmax * P.noteThr; // -20 dB
    // Nuotti, joka osuu selvästi vahvemman alemman nuotin yläsävelen kohdalle, vaatii korkeamman kynnyksen.
    const HARM_THR = opts.harmThr ?? P.harmThr;
    const H7_REL = opts.h7Rel ?? P.h7Rel;
    const SOFT_VAL = opts.softVal ?? P.softVal, SOFT_RAW = opts.softRaw ?? P.softRaw;
    for (let m = MIDI_LO; m <= MIDI_HI; m++) {
      let suspect = false;
      // Käänteinen 5. osasävelsääntö: huippu on selvästi ennustetun osasävelen yläpuolella (lähellä tasavirettä) → oikea nuotti,
      // vaikka alemman nuotin yläsävelvaimennus olisi poistanut sen (C2 + E4 avoimessa asettelussa).
      let rv = resid[m], h5real = false;
      if (P.h5real > 0 && m >= P.h5realLo && src[m - 28] > 0 && energy[m] > 0) {
        const pred = centsOff(m - 28) - 13.69 + P.h5stretch, c = centsOff(m);
        if (c - pred > P.h5real && Math.abs(c) < P.h5realEt) { h5real = true; rv = Math.max(rv, energy[m] * P.h5realK); }
      }
      for (const st of SUSPECT_ST) if (m - st >= MIDI_LO && src[m - st] > energy[m] * 2 && !(h5real && st === 28)) suspect = true;
      // 5. yläsävel (puhdas terssi) on ~14 senttiä tasavireisen alapuolella: matalalla oleva huippu alemman nuotin +28 kohdalla on yläsävel.
      if (P.h5dev < 0 && m >= P.h5lo && src[m - 28] > energy[m] * P.h5rel) {
        // Ennustettu 5. osasävel alemman nuotin mitatusta taajuudesta (puhdas terssi −13.7 c + venytys); huipun pitää osua siihen.
        const pred = centsOff(m - 28) - 13.69 + P.h5stretch, c = centsOff(m);
        if (pred < P.h5dev && Math.abs(c - pred) < P.h5tol) continue;
      }
      // Alarajan alla soiva basso ilman perustaajuutta (C#1: näkyvät C#2 Ab2 C#3 F3 = osasävelet 2–5): basso +16 on sen 5. osasävel (puhdas terssi).
      if (P.h5sub > 0 && m - 16 >= MIDI_LO && m - 16 < P.h5subHi && energy[m - 16] >= Math.max(...energy.slice(MIDI_LO, m - 14)) && energy[m] * P.h5sub < energy[m - 16] && energy[m - 4] > 0) {
        const pred = centsOff(m - 16) - 13.69 + P.h5stretch, c = centsOff(m);
        if (Math.abs(c - pred) < P.h5subTol) continue;
      }
      // 7. osasävel (luonnonseptimi −31 c): huippu, joka osuu alemman nuotin (−34) ennustettuun 7. osasäveleen, on yläsävel.
      if (P.h7tol > 0 && m - 34 >= MIDI_LO && src[m - 34] > energy[m] * P.h7rel) {
        const pred = centsOff(m - 34) - 31.17 + P.h7stretch, c = centsOff(m);
        if (Math.abs(c - pred) < P.h7tol) continue;
      }
      // 7. yläsävel (+34, pieni septimi): pitää olla selvästi voimakkaampi kuin pelkkä yläsävel olisi.
      const p7 = m - 34 >= MIDI_LO ? Math.max(src[m - 34], resid[m - 34]) : 0;
      // Käänteinen 7. osasävelsääntö: huippu lähellä tasavirettä ja kaukana luonnonseptimistä (−31 c) → aito septimi.
      let h7real = false;
      if (P.h7real > 0 && p7 > 0 && energy[m] > 0) { const pred = centsOff(m - 34) - 31.17 + P.h7stretch, c = centsOff(m); h7real = c - pred > P.h7real && Math.abs(c) < P.h7realEt; }
      if (p7 > 0 && rv < p7 * H7_REL && !(h7real && rv > p7 * P.h7realRel)) continue;
      if (rv > thr * (suspect ? HARM_THR : 1)) {
        notes.push({ midi: m, energy: rv / rmax });
        chroma[m % 12] = Math.max(chroma[m % 12], Math.pow(rv / rmax, 0.3));
      } else if (SOFT_VAL > 0 && raw[m] > rmax * SOFT_RAW) {
        // Yläsävelvaimennus poisti nuotin, mutta raakaenergiaa on selvästi: voi olla oikeasti soitettu
        // (esim. kvintti oktaavin yläpuolella). Heikko läsnäolo.
        notes.push({ midi: m, energy: 0.025, soft: true });
        chroma[m % 12] = Math.max(chroma[m % 12], SOFT_VAL);
      }
    }
    let bass = null;
    for (const n of notes) if (n.energy > 0.08) { bass = n.midi; break; }
    // Vahvojen nuottien huippujen poikkeama tasavireestä (senttiä, parabolinen interpolointi) viritysarviota varten.
    // Vain C2–B5: diskantin venytetty viritys ja matalan rekisterin karkea taajuusresoluutio vääristäisivät.
    const devs = [];
    for (const n of notes) {
      if (n.soft || n.energy < 0.1 || n.midi < 36 || n.midi > 83) continue;
      const b = peakBin[n.midi];
      if (b <= 0 || b + 1 >= mags.length) continue;
      const y0 = mags[b - 1], y1 = mags[b], y2 = mags[b + 1];
      const den = y0 - 2 * y1 + y2;
      const d = den < 0 ? (0.5 * (y0 - y2)) / den : 0;
      const c = 1200 * Math.log2(((b + d) * binHz) / midiToFreq(n.midi));
      if (Math.abs(c) < 50) devs.push({ c, w: n.energy });
    }
    return { notes, chroma, bass, peak, noise, devs };
  }

  function normalize(v) {
    const mx = Math.max(...v);
    return mx > 0 ? v.map((x) => x / mx) : v.slice();
  }

  /**
   * chroma: 12-alkioinen vektori, bassPc: basson sävelluokka tai null.
   * Palauttaa järjestetyn listan ehdokkaita { root, type, bass, tones, score, name }.
   */
  function matchChord(chroma, bassPc) {
    const c = normalize(chroma);
    const norm = Math.sqrt(c.reduce((s, x) => s + x * x, 0)) || 1;
    const out = [];
    for (let r = 0; r < 12; r++) {
      for (const t of CHORD_TYPES) {
        const req = t.iv.map((i) => (r + i) % 12);
        // Valinnainen sävel lasketaan mukaan vain, jos se kuuluu
        const opt = t.opt.map((i) => (r + i) % 12).filter((p) => c[p] >= P.missThr);
        const tones = req.concat(opt);
        let dot = 0;
        for (const p of tones) dot += c[p];
        const cos = dot / (norm * Math.sqrt(tones.length));
        // Puuttuva pakollinen sointuääni rangaistaan erikseen
        let missing = 0;
        for (const p of req) if (c[p] < P.missThr) missing++;
        let score = cos * Math.pow(t.prior, P.priorExp) - missing * P.missPen;
        if (bassPc !== null && bassPc === r) score += P.bassBonus;
        const bass = bassPc !== null && bassPc !== r && tones.includes(bassPc) ? bassPc : null;
        const cand = { root: r, type: t, bass, tones, score };
        cand.name = formatChord(cand, 'pop');
        out.push(cand);
      }
    }
    out.sort((a, b) => b.score - a.score);
    return out;
  }

  const rootName = (pc, notation) => (ROOTS[notation] || ROOTS.pop)[pc];
  // Ylennetyllä pohjasävelellä (F#, C#) myös basso kirjoitetaan ylennettynä: F#maj7/A# eikä F#maj7/Bb.
  const SHARPS = { pop: ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], jazz: ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],
    fi: ['C','C#','D','D#','E','F','F#','G','G#','A','A#','H'], sol: ['Do','Do♯','Re','Re♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si'] };
  const bassName = (bass, root, notation) => (/[#♯]/.test(rootName(root, notation)) ? (SHARPS[notation] || SHARPS.pop)[bass] : rootName(bass, notation));

  function formatChord(cand, notation = 'pop') {
    const sym = cand.type.sym[notation] ?? cand.type.sym.pop;
    const sep = notation === 'sol' && sym ? ' ' : '';
    return rootName(cand.root, notation) + sep + sym + (cand.bass !== null ? '/' + bassName(cand.bass, cand.root, notation) : '');
  }

  // Sanallinen kuvaus, esim. "Fis-molli" tai "G septimi, alennettu nooni"
  function describeChord(cand, notation = 'pop') {
    const nm = (pc) => (notation === 'fi' ? FI_WORDS[pc] : rootName(pc, notation));
    const t = cand.type;
    const base = t.id === 'maj' || t.id === 'min' ? nm(cand.root) + '-' + t.name : nm(cand.root) + ' ' + t.name;
    if (cand.bass === null) return base;
    const sharp = /[#♯]/.test(rootName(cand.root, notation));
    const b = notation === 'fi' ? (sharp ? FI_SHARP : FI_WORDS)[cand.bass] : bassName(cand.bass, cand.root, notation);
    return base + ', bassossa ' + b;
  }

  const noteName = (midi, notation = 'pop') => rootName(((midi % 12) + 12) % 12, notation) + (Math.floor(midi / 12) - 1);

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

  /**
   * Reaaliaikainen seuranta: liukuva kromakeskiarvo, iskun tunnistus ja vakausehto.
   * Sama logiikka selaimessa ja offline-testeissä.
   */
  function createTracker(opts = {}) {
    const minScore = opts.minScore ?? P.minScore;
    const stableFrames = opts.stableFrames ?? P.stableFrames;
    let smooth = new Array(12).fill(0);
    let mem = new Array(12).fill(0), memT = new Array(12).fill(0), frameNo = 0, restartT = -1, cycStart = 0, prevCyc = 0, memBass = null, arpEntries = 0, goneCount = 0, silentRun = 0, lastNowTop = null;
    const RELEASE_LVL = opts.releaseLvl ?? 0.05, RELEASE_FRAMES = opts.releaseFrames ?? 6;
    const ARP_DECAY = opts.arpDecay ?? 0.95, ARP_ON = 0.3, ARP_NOTE = opts.arpNote ?? 0.15;
    let prevAbs = new Map();
    // Viritysarvio: hiipuva histogrammi huippujen poikkeamista (1 sentin lokerot, -50..49).
    const tuneHist = new Float64Array(100);
    let tune = 0, tuneW = 0;
    let lastRms = 0, candidate = null, candCount = 0, shown = null, sinceOnset = 99, onsets = 0, shownOnset = 0;
    // Hiipuva sointu: korkeat jännitesävelet vaimenevat ensin. Ilman uutta iskua sointua ei vaihdeta sen osajoukkoon.
    // Pohjasävelestä riippumatta: esim. Bb6 (Bb D F G) on hiipuvan Gm7:n (G Bb D F) osajoukko.
    const isSubset = (a, b) => a.tones.every((p) => b.tones.includes(p));
    return {
      get smooth() { return smooth; },
      get shown() { return shown; },
      get tune() { return tune; },
      /** rms: lineaarinen RMS, gateDb: hiljaisuuskynnys dBFS */
      /** pre: valmiiksi laskettu extractNotes-tulos (testien välimuisti), muuten lasketaan */
      process(mags, rms, sampleRate, fftSize, gateDb, pre) {
        const db = 20 * Math.log10(rms + 1e-9);
        if (db < gateDb) {
          smooth = smooth.map((x) => x * 0.8);
          // Tauon jälkeen alkava murtosointu aloittaa tyhjästä muistista.
          if (++silentRun >= P.arpSilence && P.arpSilence > 0) { mem = mem.map(() => 0); memBass = null; arpEntries = 0; }
          lastRms = rms;
          return { silent: true, db };
        }
        silentRun = 0;
        frameNo++;
        const onset = rms > lastRms * 1.8 && rms > 0.005;
        lastRms = rms;
        sinceOnset = onset ? 0 : sinceOnset + 1;
        if (onset) onsets++;
        if (P.tuneFixed !== undefined) tune = P.tuneFixed;
        const r = pre || extractNotes(mags, sampleRate, fftSize, { tune });
        if (P.tune && r.devs) {
          for (let i = 0; i < 100; i++) tuneHist[i] *= P.tuneDecay;
          tuneW *= P.tuneDecay;
          for (const d of r.devs) { tuneHist[((Math.round(d.c) % 100) + 150) % 100] += d.w; tuneW += d.w; }
          if (tuneW > P.tuneMinW) {
            // Suurin ±5 sentin ikkunan summa (ympyränä), painotettu keskiarvo ikkunan sisällä.
            let best = -1, bi = 0;
            for (let i = 0; i < 100; i++) { let sum = 0; for (let k = -5; k <= 5; k++) sum += tuneHist[(i + k + 100) % 100]; if (sum > best) { best = sum; bi = i; } }
            let sw = 0, sc = 0;
            for (let k = -5; k <= 5; k++) { const w = tuneHist[(bi + k + 100) % 100]; sw += w; sc += w * (bi - 50 + k); }
            const est = sw > 0 ? sc / sw : 0;
            // Vain selvä huippu kelpaa (puhe ja kohina hajottavat histogrammin).
            if (best >= tuneW * P.tuneConf) tune = Math.abs(est) >= P.tuneMin ? Math.max(-49, Math.min(49, est)) : 0;
          }
        }
        // Kohinakehys (puhe, kolahdus): monta vahvaa vierekkäistä puolisäveltä. Ei käytetä soinnun päättelyyn.
        const strong = new Set(r.notes.filter((n) => n.energy > 0.1).map((n) => n.midi));
        let adjacent = 0;
        for (const m of strong) if (strong.has(m + 1)) adjacent++;
        if (adjacent >= 4) {
          return { silent: false, noisy: true, db, onset, r, res: matchChord(smooth, null), top: null, shown, changed: false, current: false };
        }
        const a = onset ? 1 : 0.45;
        smooth = smooth.map((x, i) => x * (1 - a) + r.chroma[i] * a);

        // Murtosointu (arpeggio): kun kerralla soi alle 3 säveltä, sävelet kerätään hiipuvaan muistiin.
        // Puolisävelen päässä selvästi vahvemmasta nuotista oleva sävel on iskun vuotoa (F#3:n viereen F3), ei soitettu.
        const eOf = new Map(r.notes.map((n) => [n.midi, n.energy]));
        const strongNotes = r.notes.filter((n) => n.energy > ARP_NOTE && !(P.arpLeak > 0 && [n.midi - 1, n.midi + 1].some((m) => (eOf.get(m) || 0) > n.energy * P.arpLeak)));
        // Arpeggiomuistiin ei oteta säveltä, joka on samassa kehyksessä soivan matalamman nuotin yläsävel (3., 5., 6., 7.).
        const allMidis = new Set(r.notes.map((n) => n.midi));
        const arpNotes = strongNotes.filter((n) => ![19, 28, 31].concat(P.arpH7 ? [34] : []).some((st) => allMidis.has(n.midi - st)));
        const strongPcs = new Set(strongNotes.map((n) => n.midi % 12));
        // Kokosoinnuksi (muistin nollaus) ei lasketa yläsävelpaikoilla olevia säveliä (Ab3 + Eb4 + Ab3:n 5. yläsävel C6).
        const fullPcs = P.arpFullHarm ? new Set(strongNotes.filter((n) => ![19, 28, 31].some((st) => (eOf.get(n.midi - st) || 0) > n.energy * P.arpFullHarm)).map((n) => n.midi % 12)) : strongPcs;
        let arp = false;
        // Kesken olevan murtosoinnun kehys, jossa enintään yksi muistille uusi sävel (yläsävelpaikat pois): jatketaan keräämistä
        // eikä nollata (iskun hetkellä C4 + sen vahva 3. yläsävel G5 + soiva A3 ei ole uusi kokosointu).
        const memPcs = mem.filter((x) => x >= ARP_ON).length;
        const newPcs = new Set(arpNotes.map((n) => n.midi % 12).filter((p) => mem[p] < ARP_ON)).size;
        // Lisäksi kehyksessä saa olla isketty (energia kasvanut selvästi) enintään yksi sävelluokka: kokosointu iskee kaikki kerralla.
        const nowAbs = new Map(r.notes.map((n) => [n.midi, n.energy * r.peak]));
        const struckPcs = new Set(arpNotes.filter((n) => nowAbs.get(n.midi) > (prevAbs.get(n.midi) || 0) * P.arpStruck).map((n) => n.midi % 12)).size;
        const prevStruck = prevAbs;
        prevAbs = nowAbs;
        // Muistissa enintään arpKeepMax sävelluokkaa (puheen roskaa kerännyt muisti nollataan normaalisti).
        const keepArp = P.arpKeep && memPcs >= P.arpKeep && memPcs <= P.arpKeepMax && (sinceOnset <= P.arpKeepWin || (P.arpKeepQuiet && newPcs === 0 && struckPcs === 0) || (P.arpStruckOnset > 0 && arpNotes.some((n) => nowAbs.get(n.midi) > (prevStruck.get(n.midi) || 0) * P.arpStruckOnset))) && newPcs <= 1 && struckPcs <= 1;
        if (fullPcs.size >= 3 && !keepArp) {
          mem = P.arpResetStrong ? r.chroma.map((x) => (x >= Math.pow(ARP_NOTE, 0.3) ? x : 0)) : r.chroma.slice(); memBass = r.bass; arpEntries = 0; prevCyc = cycStart = frameNo; restartT = -1;
        } else {
          mem = mem.map((x) => x * ARP_DECAY);
          for (const n of arpNotes) {
            const pc = n.midi % 12;
            // Uusi murtosointukierros: pohjasävel isketään uudelleen. Jos sen jälkeen tulee muistille uusi sävel, edellisen kierroksen
            // uudelleen iskemättömät sävelet ovat vanhaa sointua (C Eb F# | C E Ab: F# ei kuulu Caug:iin).
            const struckNow = nowAbs.get(n.midi) > (prevStruck.get(n.midi) || 0) * P.arpStruck;
            if (P.arpCycle && struckNow && mem[pc] >= ARP_ON && memBass !== null && pc === memBass % 12 && frameNo - memT[pc] > P.arpCycle) { restartT = frameNo; if (P.arpCyclePrev) { prevCyc = cycStart; cycStart = frameNo; } }
            if (P.arpCycle && mem[pc] < ARP_ON && restartT > 0 && !(P.arpCyclePrev && memT[pc] >= prevCyc)) {
              for (let p = 0; p < 12; p++) if (p !== pc && mem[p] >= ARP_ON && memT[p] < restartT) mem[p] = 0;
              restartT = -1;
            }
            if (struckNow || mem[pc] < ARP_ON) memT[pc] = frameNo;
            // Uusi sävel puolisävelen päässä muistissa olevasta (E -> Eb): edellinen sointu on vaihtunut.
            // Poikkeus: murtosoinnun alimman sävelen (pohjasävel) alapuolella oleva puolisävel on suuri septimi (Bb D A), ei vaihtunut sointu.
            if (mem[pc] < ARP_ON) {
              const keepRoot = P.arpMaj7 && memBass !== null && n.midi > memBass && (n.midi - memBass) % 12 === 11 && mem.filter((x) => x >= ARP_ON).length >= P.arpMaj7
                // Muistissa vain basson kolmisoinnun säveliä (vanhan soinnun jäänne ei kelpaa: F2 + muistin D + E5 ≠ Fmaj7).
                && mem.every((x, p) => x < ARP_ON || [0, 3, 4, 7].includes((p - memBass % 12 + 12) % 12));
              if (!keepRoot) mem[(pc + 1) % 12] = 0;
              mem[(pc + 11) % 12] = 0; arpEntries++;
            }
            mem[pc] = 1;
          }
          // Kaikki muistin sävelet soivat nyt (sama sävelluokkajoukko, ei pelkkä sama määrä: {Bb,D} vs {D,A}).
          const memSame = P.arpBassSet ? mem.every((x, p) => (x >= ARP_ON) === strongPcs.has(p)) : mem.filter((x) => x >= ARP_ON).length === strongPcs.size;
          if (memSame) { memBass = null; arpEntries = Math.min(arpEntries, strongPcs.size); }
          for (const n of strongNotes) if (memBass === null || n.midi < memBass) memBass = n.midi;
          // Vain aidosti peräkkäin soitetut sävelet: vähintään 2 uutta säveltä viimeisen kokosoinnun jälkeen.
          arp = arpEntries >= 2 && mem.filter((x) => x >= ARP_ON).length >= 3;
        }
        // Kaikki muistissa olevat sävelet on soitettu: hiipuminen ei saa pudottaa varhaista säveltä soinnusta (A C Eb F# -> Cdim).
        const memChroma = mem.map((x) => (x >= ARP_ON ? Math.max(x, P.arpFlat) : 0));
        // Jos kehyksessä itsessään soi kelvollinen vähintään kolmen sävelen sointu, se voittaa muistin
        // (muistiin on voinut kertyä puheen tai edellisen soinnun säveliä: Baug -> C#9).
        if (arp && P.arpPreferNow) {
          // Yläsävelpaikoilla (3., 5., 6., 7.) olevia säveliä ei lasketa: yksittäinen B3 + F#5 + A6 ei ole sointu.
          const nowPcs = new Set(r.notes.filter((n) => n.energy > P.arpNowLvl && ![19, 28, 31, 34].some((st) => allMidis.has(n.midi - st))).map((n) => n.midi % 12)).size;
          const nowTop = matchChord(smooth, r.bass === null ? null : r.bass % 12)[0];
          // Sama sointu kahdessa peräkkäisessä kehyksessä (iskun hetkellinen roska ei kelpaa).
          const ok = nowPcs >= 3 && nowTop.type.iv.length >= 3 && nowTop.score >= minScore;
          if (ok && nowTop.name === lastNowTop) arp = false;
          lastNowTop = ok ? nowTop.name : null;
        }
        const res = arp
          ? matchChord(memChroma, memBass === null || mem[memBass % 12] < ARP_ON ? null : memBass % 12)
          : matchChord(smooth, r.bass === null ? null : r.bass % 12);
        const top = res[0];
        let changed = false;
        let decaying = shown && sinceOnset > 3 && isSubset(top, shown);
        // Pito vapautuu, jos näytetyn soinnun ylimääräiset sävelet ovat kadonneet kokonaan (esim. edellisen soinnun
        // soimisesta syntynyt yhdistelmäsointu), eivät vain hiipuneet.
        if (decaying) {
          const cmax = Math.max(...r.chroma) || 1;
          const extraGone = shown.tones.filter((p) => !top.tones.includes(p)).every((p) => r.chroma[p] / cmax < RELEASE_LVL);
          goneCount = extraGone ? goneCount + 1 : 0;
          // Heti uuden iskun jälkeen kokonaan kadonnut sävel vapauttaa pidon nopeammin (uusi sointu, ei hiipuminen).
          // Vain edellisestä iskusta jäänyt sointu (ei saman iskun nopeasti hiipuvaa laajennusta, esim. m13 -> m9).
          const fast = shownOnset < onsets && sinceOnset - goneCount < P.relOnsetWin;
          if (goneCount >= (fast ? P.relOnsetFrames : P.releaseFrames)) decaying = false;
        } else goneCount = 0;
        if (decaying) {
          candidate = null; candCount = 0;
          return { silent: false, db, onset, r, res, top, shown, changed, current: true };
        }
        // Soinnun vaihtoon tarvitaan nykyisessä kehyksessä riittävästi eri säveliä (hiipuva yksittäinen nuotti ei ole sointu).
        const pcsNow = arp ? 3 : new Set(r.notes.filter((n) => n.energy > 0.02).map((n) => n.midi % 12)).size;
        // Kvintti puuttuu (osuu basson 3. yläsävelen alle, esim. G3 B4 D5): pohjasävel bassossa + terssi riittää duuriin/molliin.
        // Ei kuitenkaan hiipuvan laajemman soinnun jäänteenä (D7 -> D+F#).
        const fifthHidden = (top.type.id === 'maj' || top.type.id === 'min') && r.bass !== null && r.bass % 12 === top.root && !(shown && isSubset(top, shown));
        const dyad = pcsNow < 3;
        if (top.score >= minScore && pcsNow >= (fifthHidden && !arp ? 2 : Math.min(3, top.type.iv.length))) {
          if (candidate === top.name) candCount++; else { candidate = top.name; candCount = 1; }
          if (candCount >= (dyad ? P.dyadFrames : stableFrames) && (!shown || shown.name !== top.name)) { shown = top; changed = true; shownOnset = onsets; }
        }
        return { silent: false, db, onset, r, res, top, shown, changed, current: shown && shown.name === top.name };
      },
    };
  }

  const api = { P, createTracker, NOTE_NAMES, CHORD_TYPES, ROOTS, NOTATIONS, formatChord, describeChord, noteName, midiName, midiToFreq, extractNotes, matchChord, magnitudeSpectrum };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ChordDetect = api;
})(typeof window !== 'undefined' ? window : globalThis);
