// Epävireisen pianon simulointi: siirtää äänitteen sävelkorkeutta resamplaamalla ja skaalaa tekstitysten aikaleimat samalla kertoimella.
// node test/detune.js <in.f32> <in.vtt> <senttiä> <ulos.f32> <ulos.vtt>
// (Lineaarinen interpolointi vaimentaa hieman korkeita taajuuksia; tulos on suuntaa-antava.)
const fs = require('fs');
const [inF, inV, cents, outF, outV] = process.argv.slice(2);
const r = Math.pow(2, +cents / 1200);
const b = fs.readFileSync(inF);
const a = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
const out = new Float32Array(Math.floor(a.length / r));
for (let k = 0; k < out.length; k++) { const x = k * r, j = Math.floor(x), f = x - j; out[k] = (a[j] || 0) * (1 - f) + (a[j + 1] || 0) * f; }
fs.writeFileSync(outF, Buffer.from(out.buffer));
const ts = (h, m, s) => { let x = (+h * 3600 + +m * 60 + +s) / r; const H = Math.floor(x / 3600); x -= H * 3600; const M = Math.floor(x / 60); x -= M * 60; return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}:${x.toFixed(3).padStart(6, '0')}`; };
fs.writeFileSync(outV, fs.readFileSync(inV, 'utf8').replace(/(\d\d):(\d\d):(\d\d\.\d\d\d)/g, (_, h, m, s) => ts(h, m, s)));
