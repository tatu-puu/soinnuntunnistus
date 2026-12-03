# Soinnuntunnistin – muistiinpanot

Sivu: https://tatu-puu.github.io/soinnuntunnistus/ (GitHub Pages, julkinen repo)

## Rakenne
- `chord.js`: spektri → nuotit → kroma → sointu (~40 sointutyyppiä), merkintätavat (Pop / Jazz / Suomi / Do-Re-Mi), `createTracker` (reaaliaikainen logiikka, yhteinen selaimelle ja testeille).
- `index.html`: käyttöliittymä (Web Audio -mikrofoni).

## Testit (`DATA=<hakemisto> sh test/run-all.sh`)
| Testi | Lähde | Tulos 2026-12-04 |
|---|---|---|
| synteettinen | test/chord.test.js | 35/35 |
| kolmisoinnut + käännökset | YouTube _t0pRJdjCNw (max 1360 s) | 58/58 |
| septimit (laatu) | YouTube AsUY_uReHTs | 15/15 |
| kolmisoinnut, eri piano | YouTube opIhUc9Rxgw (Spock) | 55/67 |
| 7/9/11/13/altered (juuri+tyyppi) | YouTube jygdRYT4g_o (Salamander) | 71/80, juuri 80/80 |
- Selaintesti: `node test/e2e-browser.js . <wav> <s> [Pop|Jazz|Suomi|Do-Re-Mi]` (npm i ensin).
- Sekvenssitesti murtosoinnuille: `node test/sequence-eval.js <hak> C.f32=C ...` (SingersHeartStudio-klipit, X/Xm/Xdim/Xaug arpeggioina): 11/52 (oli 2/52). Klipit epäpuhtaita (sävelet G/Ab välissä → mahdollisesti laulua tai epävireinen piano), joten testi on suuntaa-antava.

## Kokeiltu, ei auttanut
- 7./8. yläsävelen vaimennus (osuu oikeaan pieneen septimiin) → heikensi.
- 3. yläsävelen vaimennus w=0.7 vs 0.5: ei eroa → 0.5.

## Auki / seuraavaksi
- Murtosoinnut: arpeggiomuisti tehty (createTracker), jatkokehitys: parempi testiaineisto (selkeä piano-arpeggio).
- Spock-videon alkuosa (selitysosio 0–180 s) sotkee testiä; harkitse aikarajausta.
- 9 vs 7, maj9 vs maj7 (hiljainen nooni); juureton voicing (Gm9 ↔ Bbmaj7).
- Lisää pianoja: rnGNkw5vRJ8 (ei tekstityksiä), mRK0UJC2iUw (Schüler, ladattu, ei vielä testattu).
