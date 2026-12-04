// stdin: gray frames 640x100 (crop y=224), fps given; prints t + ink per key
const [t0, fps, mode] = process.argv.slice(2).map(Number);
const W = 640, H = 100, FS = W * H, Y0 = 224;
const WK = [[40,74,0],[78,115,2],[118,156,4],[160,195,5],[199,237,7],[240,277,9],[281,319,11],[322,359,12],[363,400,14],[404,441,16],[445,480,17],[484,521,19],[525,562,21],[566,599,23]];
const BK = [[61,97,1],[101,136,3],[181,216,6],[221,256,8],[260,296,10],[346,381,13],[386,421,15],[466,501,18],[505,541,20],[545,581,22]];
let buf = Buffer.alloc(0), n = 0;
function frame(f) {
  const t = t0 + n++ / fps;
  // tarkista että koskettimisto on näkyvissä: valkoisen alueen keskirivi kirkas
  let br = 0; for (let x = 100; x < 560; x++) br += f[(310 - Y0) * W + x]; br /= 460;
  if (br < 150) { if (mode) console.log(t.toFixed(2), 'nokb'); return; }
  const ink = [];
  for (const [a, c, s] of WK) { let k = 0; for (let y = 284; y <= 318; y++) for (let x = a + 3; x <= c - 3; x++) if (f[(y - Y0) * W + x] < 110) k++; ink.push([s, k]); }
  for (const [a, c, s] of BK) { let k = 0; for (let y = 238; y <= 272; y++) for (let x = a + 4; x <= c - 4; x++) if (f[(y - Y0) * W + x] > 150) k++; ink.push([s, k]); }
  const on = ink.filter(([s, k]) => k >= 12).map(([s]) => s).sort((a, b) => a - b);
  console.log(t.toFixed(2), on.join(','), mode ? JSON.stringify(ink.filter(([s,k])=>k>0)) : '');
}
process.stdin.on('data', (d) => { buf = Buffer.concat([buf, d]); while (buf.length >= FS) { frame(buf.subarray(0, FS)); buf = buf.subarray(FS); } });
