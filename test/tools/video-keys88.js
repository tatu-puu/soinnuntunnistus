// stdin: rgb24 frames 640x110 (crop y=250), fps; prints t + highlighted key indices (0 = leftmost C)
const [t0, fps] = process.argv.slice(2).map(Number);
const W = 640, H = 110, Y0 = 250, FS = W * H * 3, KW = 640 / 37.78;
const STEP = [0, 2, 4, 5, 7, 9, 11];
const keys = [];
for (let i = 0; i < 38; i++) {
  const x0 = i * KW, x1 = (i + 1) * KW;
  keys.push({ p: Math.floor(i / 7) * 12 + STEP[i % 7], x0: x0 + 3, x1: x1 - 3, y0: 328, y1: 354 });
  const OFF = { 0: -2.4, 1: 1.1, 3: -3.3, 4: -1.2, 5: 0.9 };
  if ((i % 7) in OFF) { const c = x1 + OFF[i % 7]; keys.push({ p: Math.floor(i / 7) * 12 + STEP[i % 7] + 1, x0: c - 2.5, x1: c + 2.5, y0: 262, y1: 316 }); }
}
let buf = Buffer.alloc(0), n = 0;
function frame(f) {
  const t = t0 + n++ / fps;
  const on = [];
  for (const k of keys) {
    let c = 0, tot = 0;
    for (let y = k.y0; y <= k.y1; y += 2) for (let x = Math.ceil(k.x0); x <= Math.floor(k.x1) && x < W; x++) {
      const i = ((y - Y0) * W + x) * 3; tot++; if (f[i + 2] > 150 && f[i] < 90 && f[i + 1] < 170) c++;
    }
    if (tot && c / tot > 0.5) on.push(k.p);
  }
  console.log(t.toFixed(2), on.sort((a, b) => a - b).join(','));
}
process.stdin.on('data', (d) => { buf = Buffer.concat([buf, d]); while (buf.length >= FS) { frame(buf.subarray(0, FS)); buf = buf.subarray(FS); } });
