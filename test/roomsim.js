// Puhelin huoneessa -simulointi: Schroeder-kaiku (4 kampasuodinta + 2 kokopäästöä), ylipäästö ~150 Hz ja vaaleanpunainen kohina.
// Ajoitus säilyy, joten alkuperäiset tekstitykset / vastaukset kelpaavat sellaisenaan.
// node test/roomsim.js <in.f32> <ulos.f32> <kaiun märkäosuus 0–1> <SNR dB> [siemen=1]
const fs = require('fs');
const [inF, outF, wetArg, snrArg, seedArg = '1'] = process.argv.slice(2);
const SR = 48000, wet = +wetArg, snr = +snrArg;
const b = fs.readFileSync(inF);
const a = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
const n = a.length, out = new Float32Array(n);
// Kaiku (RT60 ~0.6 s)
const combs = [1557, 1617, 1491, 1422].map((d) => ({ d: Math.round(d * SR / 44100), buf: new Float32Array(Math.round(d * SR / 44100)), i: 0, g: 0.8 }));
const aps = [556, 441].map((d) => ({ d: Math.round(d * SR / 44100), buf: new Float32Array(Math.round(d * SR / 44100)), i: 0 }));
for (let k = 0; k < n; k++) {
  const x = a[k]; let y = 0;
  for (const c of combs) { const o = c.buf[c.i]; c.buf[c.i] = x + o * c.g; c.i = (c.i + 1) % c.d; y += o; }
  y /= 4;
  for (const p of aps) { const o = p.buf[p.i]; const v = y + o * 0.5; p.buf[p.i] = v; p.i = (p.i + 1) % p.d; y = o - v * 0.5; }
  out[k] = x * (1 - wet) + y * wet;
}
// Ylipäästö (1. kertaluku, 150 Hz)
const rc = 1 / (2 * Math.PI * 150), al = rc / (rc + 1 / SR);
let px = 0, py = 0;
for (let k = 0; k < n; k++) { const y = al * (py + out[k] - px); px = out[k]; py = y; out[k] = y; }
// Signaalin teho soivista kohdista (ylin puolisko 50 ms ikkunoista), kohina sen mukaan
const W = 2400, pw = [];
for (let k = 0; k + W <= n; k += W) { let s = 0; for (let j = k; j < k + W; j++) s += out[j] * out[j]; pw.push(s / W); }
pw.sort((x, y) => x - y);
const sig = pw.slice(pw.length >> 1).reduce((s, x) => s + x, 0) / Math.max(1, pw.length - (pw.length >> 1));
let seed = +seedArg * 2654435761 >>> 0;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
// Vaaleanpunainen kohina (Paul Kelletin suodin)
let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
const noise = new Float32Array(n); let np = 0;
for (let k = 0; k < n; k++) {
  const w = rnd();
  b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
  b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
  const v = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926;
  noise[k] = v; np += v * v;
}
const g = Math.sqrt(sig / Math.pow(10, snr / 10) / (np / n));
for (let k = 0; k < n; k++) out[k] += noise[k] * g;
fs.writeFileSync(outF, Buffer.from(out.buffer));
