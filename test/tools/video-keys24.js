// Kahden oktaavin (14 valkoista kosketinta) koskettimiston siniset (soitetut) koskettimet videosta
// ("Can You Name These Piano Chords" -sarja: eeAHWO5A8pk, wmtnxQ7nAuo, w1I4RFPSflg).
// Käyttö: ffmpeg -i v.webm -vf fps=4 -f rawvideo -pix_fmt rgb24 - | node video-keys24.js > answers.json
// Kehys 640x360. Valkoiset koskettimet x 27..613, näytteet y 300 (valkoinen) ja y 220 (musta).
// Tulos: [{from, to, notes:[midi]}] — sama sininen joukko vähintään 1 s; oktaavi C3 (48) alkaen (vain sävelluokat merkitsevät).
const W = 640, H = 360, FPS = +(process.env.FPS || 4);
// WHITES: valkoisten koskettimien määrä (PianoLoom-sarjan uudemmat videot: 18, C–F), BLACK_Y: mustien näytekorkeus.
const NW = +(process.env.WHITES || 14), BY = +(process.env.BLACK_Y || 220);
const X0 = 27, X1 = 613, KW = (X1 - X0) / NW;
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const keys = [];
for (let i = 0; i < NW; i++) keys.push({ midi: 48 + 12 * Math.floor(i / 7) + WHITE[i % 7], x: X0 + (i + 0.5) * KW, y: 300 });
for (let i = 1; i < NW; i++) {
  const pc = WHITE[(i - 1) % 7];
  if (pc === 4 || pc === 11) continue; // E-F ja B-C: ei mustaa kosketinta
  keys.push({ midi: 48 + 12 * Math.floor((i - 1) / 7) + pc + 1, x: X0 + i * KW, y: BY });
}
const blue = (buf, off, x, y) => {
  let n = 0;
  for (let dy = -3; dy <= 3; dy += 3) for (let dx = -3; dx <= 3; dx += 3) {
    const p = off + ((y + dy) * W + Math.round(x) + dx) * 3, r = buf[p], b = buf[p + 2];
    if (b > 170 && b - r > 90) n++;
  }
  return n >= 6;
};
const chunks = [];
process.stdin.on('data', (c) => chunks.push(c));
process.stdin.on('end', () => {
  const buf = Buffer.concat(chunks), F = W * H * 3, n = Math.floor(buf.length / F);
  const sets = [];
  for (let f = 0; f < n; f++) sets.push(keys.filter((k) => blue(buf, f * F, k.x, k.y)).map((k) => k.midi).sort((a, b) => a - b).join(','));
  const out = [];
  let s = 0;
  for (let f = 1; f <= n; f++) {
    if (f < n && sets[f] === sets[s]) continue;
    const notes = sets[s] ? sets[s].split(',').map(Number) : [];
    if (notes.length >= 2 && (f - s) / FPS >= 1) out.push({ from: +(s / FPS).toFixed(2), to: +(f / FPS).toFixed(2), notes });
    s = f;
  }
  console.log(JSON.stringify(out));
});
