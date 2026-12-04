// stdin: gray 320x180 frames at 2 fps from t0; prints check events (diff blob vs level median): start end cx cy area
const [t0] = process.argv.slice(2).map(Number);
const W = 320, H = 180, FS = W * H; let buf = Buffer.alloc(0); const frames = [];
process.stdin.on('data', (d) => { buf = Buffer.concat([buf, d]); while (buf.length >= FS) { frames.push(Buffer.from(buf.subarray(0, FS))); buf = buf.subarray(FS); } });
process.stdin.on('end', () => {
  const med = Buffer.alloc(FS); const col = new Uint8Array(frames.length);
  for (let i = 0; i < FS; i++) { for (let k = 0; k < frames.length; k++) col[k] = frames[k][i]; const s = Array.from(col).sort((a, b) => a - b); med[i] = s[s.length >> 1]; }
  let ev = null; const out = [];
  frames.forEach((f, k) => {
    let n = 0, sx = 0, sy = 0;
    for (let y = 50; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(f[y * W + x] - med[y * W + x]) > 60) { n++; sx += x; sy += y; }
    const t = t0 + k / 2;
    if (n > 300) { const cx = sx / n, cy = sy / n; if (ev && t - ev.e <= 1 && Math.abs(cx - ev.cx) < 30) { ev.e = t; } else { if (ev) out.push(ev); ev = { s: t, e: t, cx, cy, n }; } }
  });
  if (ev) out.push(ev);
  for (const e of out) console.log(e.s.toFixed(1), e.e.toFixed(1), e.cx.toFixed(0), e.cy.toFixed(0), e.n);
});
