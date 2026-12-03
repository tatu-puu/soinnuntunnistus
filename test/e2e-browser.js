// Päästä päähän -testi: Edge (headless) + valemikrofoni (WAV) + paikallinen palvelin.
// node run.js <projektihakemisto> <clip.wav> <sekunnit> [merkintätapa-nappi]
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const [root, wav, secs = '30', notationLabel = 'Pop'] = process.argv.slice(2);

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : req.url.split('?')[0]);
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(0, async () => {
  const port = server.address().port;
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav.replace(/\\/g, '/')}%noloop`, '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${port}/`);
  // Merkintätapa
  await page.evaluate((label) => [...document.querySelectorAll('#notation button')].find((b) => b.textContent === label)?.click(), notationLabel);
  await page.click('#toggle');
  const t0 = Date.now();
  let last = '';
  const log = [];
  while (Date.now() - t0 < +secs * 1000) {
    const st = await page.evaluate(() => ({
      chord: document.getElementById('chord').textContent,
      stale: document.getElementById('chord').classList.contains('stale'),
      name: document.getElementById('chordName').textContent,
      notes: document.getElementById('notes').textContent,
      status: document.getElementById('statusText').textContent,
      err: document.getElementById('err').hidden ? '' : document.getElementById('err').textContent,
    }));
    const key = st.chord + '|' + st.stale;
    if (key !== last) { log.push(`${((Date.now() - t0) / 1000).toFixed(1).padStart(5)}s  ${st.stale ? '(hiipuu) ' : ''}${st.chord.padEnd(10)} ${st.name}   [${st.notes}]`); last = key; }
    if (st.err) { log.push('VIRHE: ' + st.err); break; }
    await new Promise((r) => setTimeout(r, 150));
  }
  const hist = await page.evaluate(() => document.getElementById('history').textContent);
  console.log(log.filter((l) => !l.includes('(hiipuu)')).join('\n'));
  console.log('\nHistoria:', hist);
  console.log('Selainvirheet:', errors.length ? errors.join(' | ') : 'ei');
  await browser.close();
  server.close();
});
