// Oikean äänitteen testi videolle, jossa vastaus kerrotaan täytenä sointunimenä ("B flat minor 9").
// Käyttö: node test/youtube-named-eval.js <audio.f32 (48 kHz mono)> <tekstitys.vtt> <alku-loppu,alku-loppu,...> [ikkuna: before|after]
// Esim. jygdRYT4g_o: node test/youtube-named-eval.js tens.f32 tens.vtt 35-400,412-855,873-1461
const fs = require('fs');
const CD = require('../chord.js');

const [audioPath, vttPath, rangesArg, windowMode = 'before'] = process.argv.slice(2);
const ranges = rangesArg.split(',').map((r) => r.split('-').map(Number));
const SR = 48000, FFT = 16384, HOP = Math.round(0.09 * SR);
const buf = fs.readFileSync(audioPath);
const audio = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));

// --- vastaukset tekstityksestä
const PCS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = {
  'major 7': 'maj7', 'minor 7': 'm7', '7': '7', 'major 9': 'maj9', 'minor 9': 'm9', '9': '9',
  'minor 11': 'm11', '13': '13', '7 flat 9': '7b9', '7 sharp 9': '7#9', '7 sharp 11': '7#11',
  major: 'maj', minor: 'min', '': 'maj',
};
function parseName(text) {
  let s = text.replace(/&gt;|>|\[music\]|[.,]/gi, ' ').replace(/\s+/g, ' ').trim()
    .replace(/\bseven\b/g, '7').replace(/\bnine\b/g, '9').replace(/\beleven\b/g, '11').replace(/\bthirteen\b/g, '13');
  const m = s.match(/^([A-G])(?: (flat|sharp))? ?(.*)$/);
  if (!m) return null;
  let q = m[3].trim();
  if (/^\d/.test(q) || q === '') q = q.replace(/^(\d+)/, '$1');
  if (!(q in QUAL)) return null;
  const pc = (PCS[m[1]] + (m[2] === 'flat' ? 11 : m[2] === 'sharp' ? 1 : 0)) % 12;
  return { pc, type: QUAL[q], text: s };
}
const cues = [];
const vtt = fs.readFileSync(vttPath, 'utf8').split(/\r?\n\r?\n/);
for (const block of vtt) {
  const lines = block.split(/\r?\n/);
  const ti = lines.findIndex((l) => l.includes('-->'));
  if (ti < 0) continue;
  const [h, mi, sec] = lines[ti].split(' ')[0].split(':');
  const t = +h * 3600 + +mi * 60 + +sec;
  for (const l of lines.slice(ti + 1)) {
    const txt = l.replace(/<[^>]+>/g, '').trim();
    if (!txt) continue;
    const p = parseName(txt);
    if (p && (!cues.length || cues[cues.length - 1].text !== p.text || t - cues[cues.length - 1].t > 5)) cues.push({ t, ...p });
  }
}
const answers = cues.filter((c, i) => ranges.some(([a, b]) => c.t >= a && c.t <= b) && !(i && cues[i - 1].text === c.text && c.t - cues[i - 1].t < 5));

// --- kehysanalyysi (sama seuranta kuin selaimessa)
const tracker = CD.createTracker();
const frames = [];
const time = new Float32Array(2048);
const end = Math.max(...ranges.map((r) => r[1])) + 10;
for (let start = Math.max(0, (Math.min(...ranges.map((r) => r[0])) - 10) * SR); start + FFT <= Math.min(audio.length, end * SR); start += HOP) {
  const seg = audio.subarray(start, start + FFT);
  for (let i = 0; i < 2048; i++) time[i] = seg[FFT - 2048 + i];
  let s = 0; for (const x of time) s += x * x;
  const out = tracker.process(CD.magnitudeSpectrum(seg), Math.sqrt(s / 2048), SR, FFT, -55);
  frames.push({ t: (start + FFT) / SR, out });
}

const NAMES = CD.ROOTS.pop;
let exact = 0, rootOk = 0, n = 0;
const confusion = {};
for (const a of answers) {
  const [from, to] = windowMode === 'after' ? [a.t + 1.5, a.t + 4] : [a.t - 5.5, a.t - 0.3];
  const votes = {}, byName = {};
  for (const f of frames) {
    if (f.t < from || f.t > to || !f.out.current) continue;
    const s = f.out.shown;
    const key = NAMES[s.root] + s.type.sym.pop; // basso ei vaikuta arvioon
    votes[key] = (votes[key] || 0) + 1; byName[key] = s;
  }
  const ranked = Object.entries(votes).sort((x, y) => y[1] - x[1]);
  const best = ranked[0] ? byName[ranked[0][0]] : null;
  const want = NAMES[a.pc] + CD.CHORD_TYPES.find((t) => t.id === a.type).sym.pop;
  const ok = best && best.root === a.pc && best.type.id === a.type;
  n++; if (ok) exact++; if (best && best.root === a.pc) rootOk++;
  if (!ok) { const k = `${a.type} -> ${best ? best.type.id : '–'}`; confusion[k] = (confusion[k] || 0) + 1; }
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${a.t.toFixed(1).padStart(7)}s  oikein: ${want.padEnd(7)} tunnistettu: ${ranked.slice(0, 3).map(([k, v]) => `${k}(${v})`).join(' ') || '–'}`);
}
console.log(`\nTäsmälleen oikein: ${exact}/${n}   pohjasävel oikein: ${rootOk}/${n}`);
console.log('Sekaannukset:', Object.entries(confusion).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ×${v}`).join(', '));
