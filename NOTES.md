# Soinnuntunnistin – muistiinpanot

Sivu: https://tatu-puu.github.io/soinnuntunnistus/ (GitHub Pages, julkinen repo)

## Rakenne
- `chord.js`: spektri → nuotit → kroma → sointu (~40 sointutyyppiä), merkintätavat (Pop / Jazz / Suomi / Do-Re-Mi), `createTracker` (reaaliaikainen logiikka, yhteinen selaimelle ja testeille).
- `index.html`: käyttöliittymä (Web Audio -mikrofoni).

## Testit
- `node test/chord.test.js`: synteettiset pianosoinnut (35/35).
- `node test/youtube-eval.js <f32> <vtt> 540`: YouTube _t0pRJdjCNw, duuri/molli käännöksineen (22/22).
- `node test/youtube-named-eval.js <f32> <vtt> 35-400,412-855,873-1461`: YouTube jygdRYT4g_o, 7/9/11/13/altered (66/80 täsmälleen, pohjasävel 79/80).
- `node test/e2e-browser.js . <wav> <s> [Pop|Jazz|Suomi|Do-Re-Mi]`: Edge headless + valemikrofoni (npm i ensin).
- Äänet: yt-dlp + ffmpeg → 48 kHz mono float32 (`-ac 1 -ar 48000 -f f32le`).

## 2026-12-03
- Ensimmäinen versio, merkintätavat, eksoottiset soinnut, viritys oikeilla äänitteillä.
- Auki: testaus oikealla pianolla puhelimen mikrofonilla. Heikoimmat kohdat: 9 vs 7 ja maj9 vs maj7 (nooni hiljainen), juureton voicing (Gm9 ↔ Bbmaj7).
