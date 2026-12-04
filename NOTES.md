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
| kolmisoinnut, eri piano | YouTube opIhUc9Rxgw (Spock, alkaen 180 s; 619 s puhetta "test number two ... augmented", ohitettu) | 55/55 |
| ylinousevat/vähennetyt + käännökset | YouTube cN6U_BOdZcQ (alk. 20 s; puhekohdat 356/523/714 ja virheellinen 474 ohitettu) | 28/29 |
| septimit, eri soitin | YouTube _WqKHd0jxks (Joe Luegers) | 15/15 |
| sointukulut, akustinen piano (maj7/m7/7/sus2, 6 kulkua) | YouTube 8HrVU7KND1Y (LCSP), test/progression-eval.js + test/data/lcsp-8HrVU7KND1Y.json | löytyi 24/26, osuvuus 86 % |
| epävireinen piano ±45 senttiä | septimit AsUY_uReHTs resamplattuna (test/detune.js) | 13/15 / 13/15 (ilman viritysarviota 8/15 / 1/15) |
| kolmisoinnut kokonaisina + murrettuina, kertoja puhuu välissä | YouTube DTi7BrdHLl0 (korvaharjoitus, alk. 20 s; 412 puhetta, ohitettu) | 29/30 |
| 7/9/11/13/altered (juuri+tyyppi) | YouTube jygdRYT4g_o (Salamander) | 77/80, juuri 80/80 |
- **Korvaharjoitus 2** (YA-TXGYxOSw, Joe Lueger "Exercises to Hear (Almost) Every Chord", C-pohjaiset soinnut kolmisoinnuista 13-sointuihin): `node test/youtube-keys-eval.js <ear2.f32> test/data/ear2-YA-TXGYxOSw.json [--verbose]` → 202/218 (h5real 197→202; 110 koskettimistovastausta: 94→102; + 108 rastivastausta opetustasoilta 2026-12-04). Vastaukset luettiin VIDEOKUVASTA (tekstitykset estetty, HTTP 429): "All Previous Chords" -tasoilla vastaus näytetään koskettimistolla intervallimerkintöinä; kehykset 2 fps, 640x360, rajaus y 224–324, merkinnällisten koskettimien tunnistus mustan/valkoisen musteen määrästä. Opetustasoilla (1,2,4,…,20) vastaus = vihreä rasti sointukortin päällä: kehys 320x180 vs. tason mediaanikehys, erotusalueen keskipiste → lähin kortti (korttien paikat ja intervallit luettu kuvista käsin). m13:ssa 11 sallitaan. Sointu soi ~12 s ennen vastausta; jokainen sointu arvioidaan omana pätkänään. Lataus: yt-dlp -f bestaudio + imageio_ffmpeg-binääri (yt-venv). Virheet 2026-12-04 (lowLeakSrc jälkeen): m(maj7) → m osin, puuttuvat tyypit add4 / m(add4) / m(maj9) / maj11 / 11, C vs C5 tasapeli ×2.
- **10 parasta sointua** (DREWHjk2JLo, Joe Lueger "The 10 Best Chords", eri pohjasävelet, tasot 1–3: kolmisoinnut, nelisoinnut, avoimet asettelut basso+murto): `node test/youtube-keys-eval.js <best10.f32> test/data/best10-DREWHjk2JLo.json [--verbose]` → 46/60 (oli 41; sama säveljoukko, pohjasäveltä ei vaadita). Vastaukset videokuvasta: 88-koskettiminen koskettimisto (näkyvissä C1–, 640x360 y 250–360, valkoinen 640/37.78 px; mustien koskettimien keskikohdan poikkeama valkoisten rajasta C# −2.4, D# +1.1, F# −3.3, G# −1.2, A# +0.9 px), soivat koskettimet sinisellä; kysymys = ≥3.5 s hiljaisuuksien erottama ryhmä, sävelet = unioni. Työkalut scratchpad/best10 (keys88.js, group.js). Virheet 2026-12-04: voimakas basso + nopeasti hiipuvat yläsävelet (F2 C#4 F4 A4 → F), 5. yläsävel luo terssin (Bb5 → Bb, Bbsus4 → Bbadd4/Ebmaj9), 5 ↔ maj.
- **Näytepankki** (5 pianoa, satunnaiset soinnut/voicingit/käännökset, puhelin-EQ): `node test/sample-bench.js <sf> fluid,musyng,fatboy,bright,honky 40 1` → 139/200 (sama säveljoukko, siemen 1); siemen 2, 60/piano: 232/300; siemen 3: 207/300. Pankki arpoo tyypit KIINTEÄSTÄ listasta (test/bench-lib.js BENCH_IDS, 39 tyyppiä), jotta uudet tunnistintyypit eivät muuta tapauksia. (2026-12-04 alkaen sama säveljoukko -vertailu huomioi valinnaisen kvintin: Ab6 = Fm7/Ab.) Tarkista muutokset myös toisella siemenellä (ylisovitus). Näytteet: gleitz.github.io/midi-js-soundfonts (FluidR3_GM, MusyngKite, FatBoy acoustic_grand_piano; FluidR3 bright_acoustic_piano; MusyngKite honkytonk_piano), MIDI 33–100 → <midi>.f32.
- Koko testisarjan parametrihaku: `DATA=<yt-data> node test/tune-all.js <sf>` (~1 h; hyväksyy vain, jos mikään testi ei heikkene). Parametrit CD.P, ohitus ympäristömuuttujalla CHORD_P='{"softVal":0.08}'.
- Parametrihaku (vain testipankki, ylisovittaa): `node test/tune.js <sf> 40` (koordinaattihaku CD.P:lle, harjoitus siemen 1, tarkistus siemen 3, ~6 min). Generaattori: test/bench-lib.js.
- Selaintesti: `node test/e2e-browser.js . <wav> <s> [Pop|Jazz|Suomi|Do-Re-Mi]` (npm i ensin). WAV-polun oltava absoluuttinen: suhteellisella polulla Edge syöttää hiljaisuutta (taso 0 %, ei virheilmoitusta). 2026-12-04: ok (Edge 158), soinnut näkyvät, ei selainvirheitä.
- **Murtosointupankki**: `node test/arpeggio-bench.js <sf> fluid,musyng,fatboy,bright,honky 40 1` (sävelet peräkkäin 0,3 s välein, pedaalilla tai kuivana) → 194/200 (pedaali 89/92, kuiva 105/108); siemen 2: 193/200; siemen 3: 189/200. (Ennen murtosointukorjauksia 149 ja 155.)
- youtube-eval laskee äänet säveljoukoittain (Adim7 = Cdim7 = sama vastaus), 2026-12-04 alkaen.
- Sekvenssitesti murtosoinnuille: `node test/sequence-eval.js <hak> C.f32=C ...` (SingersHeartStudio-klipit, X/Xm/Xdim/Xaug arpeggioina): 17/52 (oli 2/52; 18 → 17 h5dev-säännön takia: Db-klipissä ei soi F:ää, aiempi osuma tuli C#4:n 5. osasävelestä F6). Klipit epäpuhtaita (sävelet G/Ab välissä → mahdollisesti laulua tai epävireinen piano), joten testi on suuntaa-antava.

## Kokeiltu, ei auttanut
- 7./8. yläsävelen vaimennus (osuu oikeaan pieneen septimiin) → heikensi.
- 3. yläsävelen vaimennus w=0.7 vs 0.5: ei eroa → 0.5.

## Kokeiltu (jatkoa)
- 7. yläsävel (+34) epäilykynnykseen: näytepankki +, Spock − (perhosvaikutus pitosääntöön). Ratkaisu: suhteellinen h7-kynnys 0.15 + pidon vapautus, kun ylimääräiset sävelet katoavat kokonaan 6 kehykseksi.

- Yläsävelpaikalla oleva oikea nuotti (esim. G3 + D5) katosi vaimennuksessa → "heikko läsnäolo" (kroma 0.13, jos raakaenergia > 0.2·max). Arvo 0.2 heikensi laajennettuja (71→67).

- Bassonuotin 3. yläsävel (= basson kvintti) vaimennetaan puolella painolla (BASS_H3=0.5): 0 heikensi septimejä/laajennettuja.

- Parametrihaku (2026-12-04) ylisovitti: yhdistelmä nosti näytepankkia mutta septimit 15→10, siemen 2 219→205. Erikseen: stableFrames 2 → septimit −3; missThr 0.2 → kolmisoinnut −2; priorExp 0.5 → pankki −4. Vain bassBonus 0.06→0.045 oli puhdas parannus. Hakua pitää ajaa koko testisarjaa vastaan, ei pelkällä pankilla.

- 2026-12-04: hiljaisuus vapauttaa pidon (silenceRelease 2/4/8): septimit 15→14, ei hyötyä. w3-vaimennus 0.35/0.4/0.45: ei parannusta. Kontaminoituneiden iskukehysten esto: ei vaikutusta.
- Perustavanlaatuinen rajoite: sävel tasan duodesimin (+19) päässä toisesta sointusävelestä (esim. F3 A3 E5) on erottamaton A3:n 3. yläsävelestä.

- 2026-12-04: kahden sävelen duuri/molli (pohjasävel bassossa + terssi, kvintti basson 3. yläsävelen alla, esim. G3 B4 D5) hyväksytään 6 vakaan kehyksen jälkeen, ei arpeggiotilassa eikä näytetyn laajemman soinnun osajoukkona. Ilman osajoukkoehtoa septimit 15→12 (D7 hiipui D:ksi).

- 2026-12-04: matalan nuotin voimakkuus oktaavin kautta (yläsävelvaimennus/epäilyraja, octK 0.25–1): testipankki heikkeni kaikissa varianteissa.

- 2026-12-04: iskumuisti (chroma-maksimi 2–5 kehystä iskun jälkeen, paino 0.4/0.6/0.8): kaikki videotestit heikkenivät rajusti (laajennetut 74→38–68). Rajattu hiljaisuusvapautus (≥3 säveltä, ei arpeggio): laajennetut +1 mutta septimit −1 (Bm7 soitetaan tauon jälkeen uudelleen heikolla A6:lla) – ei erotettavissa.
- jygdRYT4g_o 730.8 s "D flat nine": äänessä C5 eikä B → todennäköisesti Dbmaj9 (tekstityksestä puuttuu "major").

- 2026-12-04: ikkunaäänestys (3/4 tai 3/5 kehystä, myös bassosta riippumatta) ei auttanut nopeissa kulkuissa (LCSP 705–760 s, kävelevä basso + puhe): testipankki −2…−3. maj7#5-mallit toimivat puhtaalla chromalla; virheet tulevat nuottierottelusta.
- Testiksi kelpaamattomat: A77nl8P4KJ8 (ei tekstityksiä), mRK0UJC2iUw Schüler (luento, vastaukset eivät seuraa sointuja: 18/42 näennäisesti).
- Selaintesti (scratchpad/e2e/run.js, puppeteer siellä) 2026-12-04: ei virheitä.

- 2026-12-04: NNLS-yhteissovitus yläsävelille (nnls 0.3/0.5/0.65) heikensi lähes kaikkia testejä. Koko sarjan haku (9 parametria × 2 arvoa): vain softVal 0.13→0.08 hyväksyttiin (+1 pankki); muut parametrit paikallisessa optimissa. bassBonus 0.03 antoi laajennetut 76 mutta sointukulut 23.

- 2026-12-04: rekisteririippuva yläsävelvaimennus (harmSlope ±0.1/±0.2): jokainen heikensi laajennettuja 74→73 ja lisäksi septimejä tai pankkia.

- 2026-12-04: pidon nopea vapautus: jos näytetty sointu on peräisin edellisestä iskusta ja sen ylimääräinen sävel katoaa (<5 %) heti uuden iskun jälkeen, pito vapautuu 4 kehyksessä (muuten 6). Laajennetut 74→77 (Cmaj9→Cmaj7, C13→C9, C13→C7). Ilman "edellisestä iskusta" -ehtoa pankki −1 (m13:n 13. hiipui).

- 2026-12-04: murtosointumuisti: (1) puolisävelen päässä yli 2× vahvemmasta nuotista oleva sävel on iskun vuotoa, ei lasketa (F#3:n viereen F3 nollasi muistin "kokosointuna"), (2) muisti tyhjenee 2 hiljaisen kehyksen jälkeen, (3) muistin kaikki sävelet painolla 1 (hiipunut aloitussävel ei pudota dim7:ää dim:ksi). Murtosointupankki 149→168, 155→167. HYLÄTTY: päällekkäin soivat murtosoinnun sävelet eivät nollaa muistia (pedaali −2), sävel muistiin vasta 2 kehyksen jälkeen (pankki −1).

- 2026-12-04: murtosoinnun kokosointunollauksen viivästys (3+ säveltä vasta 2. kehyksessä tai sävelten pysyvyydellä vahvistettuna): kuivat murtosoinnut 80→89/108, mutta sointukulut 84→79–81 % (kävelevän basson jaksoissa väärä sointu jää pitoon) ja pankki −1. Rajaus yhden vahvan sävelen kehyksiin: hyöty vain +1–2. HYLÄTTY.

- 2026-12-04: kehyksen oma sointu voittaa murtosointumuistin, jos kehyksessä soi ≥3 sävelluokkaa (yläsävelpaikat 19/28/31/34 pois), sointu on ≥3-säveninen, ylittää minScoren ja on sama kahdessa peräkkäisessä kehyksessä. Muistiin oli kertynyt puheen säveliä (Baug → C#9). Korvaharjoitus 28→29, sointukulut 84→85 %. Ilman tarkennuksia: sointukulut 88 % mutta murtosoinnut −2 ja SHS −2.
- 2026-12-04: murtosointumuistin nollaus ("kokosointu" ≥3 vahvaa sävelluokkaa) ei laske säveltä, joka on yli 4× vahvemman alemman nuotin 3./5./6. yläsävelpaikalla (arpFullHarm 4; Ab3+Eb4+C6 nollasi kuivan Fm7:n muistin). Lisäksi 7. yläsävelpaikka (+34) ei pääse muistiin (arpH7; Eb3:n Db6 → Ebaug näkyi Eb7#5). Murtosoinnut 168→177 (kuiva 80→89), 167→173, SHS 12→14, sointukulut 85→86 %. Kerroin 1 (kaikki yläsävelpaikat pois): SHS 22, murtosoinnut 181 mutta korvaharj. −1, sointukulut 81 %, pankki −1. Kerroin 2: murtosoinnut 174, sointukulut 84 %.
- 2026-12-04: kesken olevan murtosoinnun iskukehys ei nollaa muistia "kokosointuna", jos muistissa on 1–3 sävelluokkaa, kehyksessä on enintään yksi muistille uusi sävelluokka ja enintään yksi isketty (energia > 2× edellinen kehys) sävelluokka, ja isku on enintään 1 kehyksen takana (arpKeep/arpKeepMax/arpStruck/arpKeepWin). Esim. kuiva F-duuri: C4:n isku + sen vahva 3. yläsävel G5 + soiva A3 nollasi muistin. Murtosoinnut 177→183 (kuiva 89→95), 173→178, pankki siemen 2 227→228. Ilman rajauksia: murtosoinnut 190 mutta sointukulut 67 %, korvaharj. 27 (puheen roskamuisti → Ab13/F#; soiva Dmaj7 piti muistin auki → Dm(maj7)/F). arpKeepMax 4: sointukulut 85 %.
- 2026-12-04: arpKeep-ehdon iskuksi kelpaa myös kehys, jossa jonkin muistiin kelpaavan sävelen energia > 4× edellinen kehys (arpStruckOnset 4): RMS-isku jää tunnistamatta, kun edellinen sävel soi vielä (kuiva F: C4). Murtosoinnut 183→187, 178→183, SHS 14→16. Kerroin 3 sama tulos. HYLÄTTY: nollauksessa muistiin vain vahvat sävelet (chroma ≥ 0.15^0.3; nyt nollaus kopioi jopa 8 heikkoa sävelluokkaa): sointukulut 86→84 %.
- 2026-12-04: viritysarvio (P.tune): extractNotes palauttaa vahvojen C2–B5-nuottien huippujen poikkeaman (parabolinen interpolointi), tracker kerää hiipuvan histogrammin (0.995/kehys, ±5 sentin ikkuna) ja siirtää nuottien taajuusikkunat, kun arvio ≥ 20 senttiä (tuneMin). Testiäänitteet vireessä (|poikkeama| < 10). Septimit resamplattuna: +45 8→13/15, −45 1→13/15, +25 12→13. Pienempi kynnys (8 senttiä) heikensi sointukulkuja 86→82 % (LCSP arvio −9, mutta jo kiinteä −5 sentin siirto 86→83 %: pieni siirto lisää vain kohinaa). HYLÄTTY: luotettavuusehto (huippuikkuna ≥ 50 % painosta) estää ±45-korjauksen (arviot jakautuvat ±50 rajan molemmin puolin), hitaampi hiipuminen 0.999 ei auta. Käyttöliittymä näyttää tilarivillä "viritys ±N c", kun korjaus on käytössä (selaintesti +40 sentin klipillä: "viritys +38 c", 44,1 kHz). Septimit ±15–25 senttiä: virheet Cm7b5 56 s / Cdim7 26 s kaatuvat jo 1 sentin resamplauksella (opetusesimerkin vertailusävelet samassa ikkunassa, äänet jakautuvat), eivät virityksestä.
- 2026-12-04 HYLÄTTY: vakauslaskuri sävelsarjan mukaan (Gm11 ja Gm11/Bb samaa ehdokasta; laajennetut 713,8 s Gm11 näkyy vain 1 kehyksen, rullattu sointu ja nopeasti hiipuva A4 → Gm7): septimit 15→14, laajennetut 77→76, sointukulut 86→85 %.
- 2026-12-04: murtosointumuistin puolisävelsääntö (uusi sävel puolisävelen päässä → vanha pois, E → Eb) poisti maj7-murtosoinnun pohjasävelen (Bb D A: A on Bb:n alapuolella). Poikkeus (arpMaj7): basson sävelluokka säilyy, kun uusi sävel on tasan suuren septimin päässä bassosta ylöspäin, muistissa ≥ 2 säveltä ja kaikki muistin sävelet ovat basson kolmisoinnun säveliä (0/3/4/7). Murtosoinnut 187→189, 183→192 (siemen 2 kuiva 87→96). Ilman kolmisointuehtoa sointukulut 86→85 % (F2 + muistiin jäänyt D + E5 → Dm(add9)/F) ja SHS 16→15. 
- 2026-12-04: muistin basso nollattiin, kun muistin sävelluokkien MÄÄRÄ = kehyksen vahvojen määrä ({Bb,D} vs {D,A} → basso Bb2 → D3). Nyt verrataan joukkoja (arpBassSet). Murtosoinnut 189→193 (kuiva 101→105), siemen 2 192 (pedaali 96→95: musyng Fm7b5, B3 näytteessä 0.12 < ARP_NOTE eikä pääse muistiin kummallakaan; aiemmin basson vaihtelu jakoi äänet Fm7/Ab + Fm7 ja Fm7b5 voitti sattumalta; kuiva 96→97).
- 2026-12-04 yleistyminen: murtosointupankki siemenillä, joita ei käytetty virityksessä: siemen 3 172→188/200, siemen 4 164→192/200 (aamun d9b8d22 → 5afd222).
- 2026-12-04 HYLÄTTY: virtuaalinen perustaajuus (vfund): alle C3 olevan nuotin 5.+ yläsävelet vähennetään oktaavin (2. yläsävel) voimakkuudella, kun perustaajuus heikko (musyng Fm/C: C2 0.06, C3 1.0 → E4/Bb4 jäävät → C7). Pankki 137→136 (0.5) / 135 (1).
- 2026-12-04: arpKeepQuiet: muistia ei nollata kokosointuna, jos kehyksessä ei ole yhtään muistille uutta eikä juuri iskettyä (ei-yläsävel)säveltä (kuiva F#: C4# + sen 3. ja 7. yläsävel Ab5/B6 nollasivat muistin → C#5). Murtosoinnut 193→194, 192→193, siemen 3 188→189, SHS 16→18. Honky-tonkin dim-virheet (pedaali, X6/m6) johtuvat tarkoituksellisesta kielten epävireestä: ei korjattu.
- 2026-12-04: lowLeakSrc: matalan rekisterin (alle E3) puolisävelnaapuriaan heikompi nuotti (vuoto, esim. voimakkaan C2:n viereen C#2) ei enää toimi yläsävelpäätelmien lähteenä (SUSPECT- ja 7. yläsävel -sääntö). Ennen C#2 poisti B4:n "7. yläsävelenään" → Cm(maj7) → Cm. Korvaharjoitus 2: 94→98/110, näytepankki 137→139 (pohjasävel 171→170), siemen 2 228→229, epävire −45 13→14, muut ennallaan.
- 2026-12-04: uudet sointutyypit add4, m(add4), m(maj9), 11 (terssillä), maj11 (prior 0.85–0.90). Korvaharjoitus 2: 98→102/110, siemen 3 204→205, muut ennallaan (siemen 2 pohjasävel 268→267). Jäljellä: add4 → sus4 ×3 (E = C:n 5. yläsävel → heikko), C ↔ C5 tasapeli ×2, maj11/11/m13 ×1.
- 2026-12-04 HYLÄTTY: arpSemiNow (murtosoinnun puolisävelsääntö ei poista naapuria, joka soi yhä kehyksessä ≥0.15/0.3): korvaharjoitus 2 ei muutu (197), LCSP 86→84 %. add4 → sus4 -virheissä E4 myös hiipuu fyysisesti nopeasti (−35 → −50 dB 0,5 s:ssa, F4 hitaammin) ja on C2:n 5. yläsävel.
- 2026-12-04 HYLÄTTY: korvaharjoitus 2:n Cmaj13 → Am11/C (sama säveljoukko, maj13 prior 0.85 < m11 0.935). (a) maj13 prior 0.9/0.935: korvaharj. 2 197→199, mutta laajennetut (jygdRYT4g_o) 77→76. (b) sameSetBass (saman säveljoukon bassojuurinen tulkinta voittaa, tol 0.05–0.2): korvaharj. 2 ei parane (valinnaiset sävelet tekevät joukoista eriävät), laajennetut 77→76 (aidosti monitulkintaiset, esim. C6 = Am7/C).
- 2026-12-04 HYLÄTTY: 5. yläsävelen (+28, duuriterssi) vähennyksen kevennys h5w (maj11/add4 → sus4, kun E4 = C2:n 5. yläsävel): 0.8 → korvaharj. 2 197→198, LCSP 86→85 %; 0.6 → 199, pankki 139→138, LCSP 84 %.
- 2026-12-04: h5dev: nuotti (≥C4), jonka kohdalla on alemman nuotin (−28) 5. osasävel, ohitetaan, jos huippu osuu ±3 sentin päähän ennustetusta osasävelestä (alemman nuotin MITATTU taajuus × 5 = −13.7 c + venytys 3 c) ja ennuste on alle −6 c tasavireisestä. Kirkas äänite DREWHjk2JLo: Bb3:n 5. osasävel vain 4 dB perustaajuutta heikompi → Bb5 → Bb. 10 parasta 41→46/60, siemen 2 229→231, siemen 3 205→207, SHS 18→17 (artefakti, ks. yllä). Ensimmäinen versio (pelkkä raja −6 c ilman ennustetta) poisti myös oikeita päällekkäisiä säveliä (Ebmaj7:n G) → LCSP 82 %.
- 2026-12-04 HYLÄTTY: localPeak (nuotin ikkunan reunabinin maksimi hylätään, jos ikkunan ulkopuolinen naapuribin on vahvempi). Syy: DREWHjk2JLo:ssa jatkuva ~62 Hz (B1) -huminaa vuotaa C2:n ikkunaan → B2-pohjaiset avoimet asettelut → Cdim(maj7)/B7b9. Kaikille nuoteille: 10 parasta 46→48, pankki 139→141, mutta korvaharj. 2 197→194, LCSP 84 %. Vain C2: korvaharj. 2 193, LCSP 85 %; alle C3: LCSP 22/26. Auki: B1-huminan erottelu (esim. nuottialue alkamaan A1:stä vain vuotovertailua varten).
- 2026-12-04 HYLÄTTY: B1-huminan muut erottelut. (a) Pysyvän matalan taustan vähennys (liukuva binikohtainen minimi 5–10 s): 10 parasta 46→44–45. (b) Hiljaisista kehyksistä opittu tausta × 1–4: paras ×1 = 46/198/86 % (ei hyötyä, humina ei näy hiljaisuudessa, koska se on soittimen omaa resonanssia). (c) C2:n interpoloidun huipun oltava ikkunassa (peakIn 37, myös vain alapuoli): 10 parasta 48, korvaharj. 2 197→194–195. Korvaharj. 2:n C2-huiput ovat ikkunassa (65.4 Hz), joten heikkeneminen tulee tilasta/äänen kertymisestä, ei suoraan C2:sta — selvittämättä.
- 2026-12-04: h5real (käänteinen 5. osasävelsääntö): jos nuotin (≥C3) alla −28 on lähde ja huippu on yli 12 c ennustetun 5. osasävelen yläpuolella ja |poikkeama tasavireestä| < 4 c, nuotti on oikea: resid ≥ 0.25 × energia eikä +28 tee siitä epäiltyä. Syy: korvaharj. 2 C2 + E4 (Cadd4 → Csus4 ×3), E4 mitattu +2..+6 c, osasävel olisi ≈ −16 c. Korvaharj. 2 197→202/218 (joukko 206), siemen 2 231→232, muut ennallaan. Löysempi raja 8 c: 10 parasta 46→41 (kirkas piano, venytetyt osasävelet lähellä tasavirettä).

## Auki / seuraavaksi

- LCSP 705–760 s (osuvuus ~70 %): lyhyet sointuiskut kävelevän basson päällä; Em7:n D5 heikko (0.24) → Em; F7 välähtää mutta basson ohikulkusävel (E2) katkaisee vakauden (Fmaj7/E). Vaatisi basson ohikulkusävelten tunnistuksen.
- Tutkittu 2026-12-04 ja hylätty: yläsävelen erottaminen soitetusta sävelestä ajan yli. Testipankin "7 → kolmisointu" -virheissä septimi on raakana vain 0.01–0.03 × maksimi (näytteiden ylärekisteri hiljainen + satunnainen velositeetti), eli samaa suuruusluokkaa kuin alemman sävelen 3. yläsävel. Lisäksi sekä yläsävelet että korkeat sävelet vaimenevat nopeammin kuin matalat, joten suhteen muutos ajassa ei erottele (bright Abm7: F#4/B3 0.21 → 0.05, kuten yläsävelellä). Ei korjattavissa spektristä yksin.
- Uudet korvaharjoitusvideot odottavat tekstityksiä (YouTube 429): rnGNkw5vRJ8 (septimisoinnut, sama kanava kuin DTi7BrdHLl0), YA-TXGYxOSw.

- DTi7BrdHLl0 630.1 s: Gm/Bb (Bb4 D5 G5), G5 katoaa iskun jälkeen → kahden sävelen sääntö näyttää Bb. Kokeiltu: kahden sävelen sääntö estetty, jos soinnun ulkopuolinen sävel kuului äskettäin (isku / hiipuva muisti 0.85–0.97): ei riittänyt (Gm/Bb ei ehdi vakiintua), hylätty.

- cN6U_BOdZcQ 135.6 s: dim -> Cm7b5. Eb4:n perustaajuus on heikompi kuin sen 3. yläsävel Bb5, jota vaimennus (vahvistamaton emo) ei poista. Epäilyraja vahvistetulla emolla (boostPar 0.5/1) ei auttanut. (474.1 s: video soittaa Ab4 D5 F#5, ei ylinousevaa -> ohitettu.)

- Haara `odottaa/matala-ikkuna` HYLÄTTY: testipankki parani (+1/+5/+4), mutta oikeat äänitteet heikkenivät (laajennetut 74→73, septimit 2 15→14, sointukulut 24→22/26). Testipankin näytteet eivät kuvaa matalaa rekisteriä oikeiden äänitteiden tavoin.
- Aito septimi täsmälleen +34 bassosta (C3 + Bb5) katoaa H7_REL-kynnyksen takia; emonuotin voimakkuus on vahvistettu arvo → vääristää suhdetta.
- Näytepankin heikoimmat: 6, 6/9, add9, 7b9b13, dim(maj7), m13, maj13 (ks. --verbose).
- Murtosoinnut: arpeggiomuisti tehty (createTracker), jatkokehitys: parempi testiaineisto (selkeä piano-arpeggio).
- 9 vs 7, maj9 vs maj7 (hiljainen nooni); juureton voicing (Gm9 ↔ Bbmaj7).
- Lisää pianoja: rnGNkw5vRJ8 (ei tekstityksiä). Ehdokkaita: Ot06-woWmm0 ja ysNrf-janPQ (MartinPiano1, vastaukset luennon lopussa → vaatisi käsin tehdyn aikataulun kuten LCSP).
