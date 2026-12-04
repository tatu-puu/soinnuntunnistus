# Vastausten luku YouTube-videokuvasta

Tekstitysten lataus estyy usein (HTTP 429), joten osa vastauksista luetaan videokuvasta. Kehykset puretaan ffmpegillä (imageio_ffmpeg-binääri) raakamuotoon ja syötetään skripteille stdinistä.

- `video-ear2-keys.js` — YA-TXGYxOSw, "All Previous Chords" -tasot: koskettimiston intervallimerkinnät.
  `ffmpeg -ss A -to B -i v.mp4 -vf "fps=2,scale=640:360,crop=640:100:0:224" -f rawvideo -pix_fmt gray - | node video-ear2-keys.js A 2 0`
- `video-ear2-checks.js` — YA-TXGYxOSw, opetustasot: vihreän rastin paikka (erotus tason mediaanikehyksestä).
  `ffmpeg ... -vf "fps=2,scale=320:180" -f rawvideo -pix_fmt gray - | node video-ear2-checks.js A`
  Korttien paikat ja intervallit kirjattiin käsin kuvista (ks. NOTES.md).
- `video-keys88.js` + `video-keys88-group.js` — DREWHjk2JLo: 88-koskettimisen koskettimiston siniset korostukset.
  `ffmpeg -ss A -to B -i v.mp4 -vf "fps=2,scale=640:360,crop=640:110:0:250" -f rawvideo -pix_fmt rgb24 - | node video-keys88.js A 2 > k.txt; node video-keys88-group.js k.txt out.json`
  Indeksi 0 = C1 (MIDI 24).

## video-keys24.js ("Can You Name These Piano Chords")

```
ffmpeg -i v.f243.webm -vf fps=4 -f rawvideo -pix_fmt rgb24 - | node test/tools/video-keys24.js > test/data/ncN.json
```
Kehys 640x360, 14 valkoista kosketinta x 27–613, näytteet y 300 (valkoiset) ja y 220 (mustat), sininen = b > 170 ja b − r > 90.
