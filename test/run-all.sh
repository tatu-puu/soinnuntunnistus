#!/bin/sh
# Ajaa kaikki testit rinnakkain. DATA = hakemisto, jossa YouTube-äänet (48 kHz mono f32le) ja tekstitykset.
# lcsp.f32 = 8HrVU7KND1Y (London Contemporary School of Piano), vastaukset test/data/lcsp-8HrVU7KND1Y.json
# ear2.f32 = YA-TXGYxOSw (Joe Lueger, korvaharjoitus kaikille soinnuille), vastaukset test/data/ear2-YA-TXGYxOSw.json (luettu videokuvan koskettimistosta)
# nc1..nc6.f32 = eeAHWO5A8pk, wmtnxQ7nAuo, w1I4RFPSflg, D0Y8YRwDDz0, a3RAzU99ZWY, BM0BP_RsCUc ("Can You Name These Piano Chords", eri piano), vastaukset test/data/nc1..6.json (siniset koskettimet, test/tools/video-keys24.js)
# pl_mm/pl_miss/pl_iq.f32 = DTTx68SK_JQ, BX_XNcVJ3PI, LCzsjvpzkRc (sama kanava, korvaharjoitusvisat), vastaukset test/data/pl_*.json (vain ≥3 sävelen joukot)
# pl_ear/pl_notes.f32 = _jfg1iQUP74, BFHZJNvzFdg (sama kanava, 18 valkoista kosketinta: WHITES=18 BLACK_Y=260 test/tools/video-keys24.js); ääniraidassa lovi ~170–200 Hz (F3–G3 perustaajuus puuttuu)
# pl_hard.f32 = NDRTo6A8ZVs (PianoLoom "The Hardest Chord Test in the World", 200 sointua: 7b9, m7b5, kvarttipinot, 13, 7#5 …), vastaukset test/data/hard-NDRTo6A8ZVs.json (siniset koskettimet, test/tools/video-keys24.js oletusasettelulla)
# pl_lvl1/pl_mm2/pl_mm3.f32 = Fp6tZMH5yuk, gQM9l-V3hok, GHmaTMCeQOA (PianoLoom, 14 valkoista; mm3:ssa sama ~170–200 Hz lovi kuin visat 2:ssa); pl_lvl7.f32 = 1Gv5kjbTERk (Level 7, 5 sointua)
# studioears.f32 = SmCS_foH1xc (StudioEars, oikea piano, 12 sointua)
# quiz_eRIy.f32, quiz_zKvhIzmV9yk.f32 = Mostly Ear Training -sointutyyppivisat 1 ja 3 (20 sointua, vain laatu; Quiz 2 6A3SSlDQ12Y:n ääni on sama kuin Quiz 1:n → ei käytetty)
# asg_<id>.f32 = Aural Skills Guru "Identify the 7th Chord (Level 1, #1–#8)" (8 × 10 seitsensointua avoimessa asettelussa, vain laatu; vastaukset videon kuvauksesta, ajat kysymysnumeron vaihdoista)
# csq_<id>.f32 = Classical Squeak (RCM) -sointuvisat: CDNlcs219r0 (nopeat kierrokset 1/2/4 sointua), 5yc9-gjnkMk, ij9chfJjxYw, 8KjsLAKHVUo (pikasarjat), zcklCTLwkHA, 653ywE6KjQA (neliäänisinä käännöksinä), vX2X-JAFWc8, zQGJnxh1LSY, mBSTSLO08bI (ylinousevat/vähennetyt, 24 kpl), 1kZkl_CIsU0, 4G0w54PyFXQ, -n2jVAZ1RQM, r9OP0gtwkwM (RCM-tasot 10, 9, 8, 7; mukana maj7 ja m7), BnlwYCgaGvQ (tasotestin taso 10: 6 vakiosointua); vain laatu, vastaukset nuottikuvasta, ajat vastausdian ilmestymisestä / äänen alusta
# best10.f32 = DREWHjk2JLo (Joe Lueger "The 10 Best Chords"), vastaukset test/data/best10-DREWHjk2JLo.json (videon koskettimiston korostukset)
# Lataus: yt-dlp -f bestaudio <id>; ffmpeg -i <tiedosto> -ac 1 -ar 48000 -f f32le <nimi>.f32
DATA=${DATA:?aseta DATA}
OUT=${OUT:-$DATA}
cd "$(dirname "$0")/.."
node test/chord.test.js > "$OUT/syn.txt" &
node test/youtube-eval.js "$DATA/full__t0pRJdjCNw.f32" "$DATA/_t0pRJdjCNw.en.vtt" 1360 > "$OUT/mmfull.txt" &
node test/youtube-eval.js "$DATA/full_AsUY_uReHTs.f32" "$DATA/AsUY_uReHTs.en.vtt" > "$OUT/sev.txt" &
node test/youtube-eval.js "$DATA/spock.f32" "$DATA/opIhUc9Rxgw.en-orig.vtt" 99999 180 619 > "$OUT/spock.txt" &
node test/youtube-named-eval.js "$DATA/tens.f32" "$DATA/jygdRYT4g_o.en.vtt" 35-400,412-855,873-1461 before > "$OUT/before.txt" &
node test/youtube-eval.js "$DATA/cN6U_BOdZcQ.f32" "$DATA/cN6U_BOdZcQ.en-orig.vtt" 99999 20 356,474,523,714 > "$OUT/augdim.txt" &
node test/youtube-eval.js "$DATA/_WqKHd0jxks.f32" "$DATA/_WqKHd0jxks.en-orig.vtt" 99999 20 > "$OUT/sev2.txt" &
node test/youtube-eval.js "$DATA/DTi7BrdHLl0.f32" "$DATA/DTi7BrdHLl0.en-orig.vtt" 99999 20 412 > "$OUT/ear.txt" &
node test/progression-eval.js "$DATA/lcsp.f32" test/data/lcsp-8HrVU7KND1Y.json > "$OUT/lcsp.txt" &
(node test/detune.js "$DATA/full_AsUY_uReHTs.f32" "$DATA/AsUY_uReHTs.en.vtt" 45 "$OUT/det+45.f32" "$OUT/det+45.vtt" && node test/youtube-eval.js "$OUT/det+45.f32" "$OUT/det+45.vtt" > "$OUT/det+45.txt") &
(node test/detune.js "$DATA/full_AsUY_uReHTs.f32" "$DATA/AsUY_uReHTs.en.vtt" -45 "$OUT/det-45.f32" "$OUT/det-45.vtt" && node test/youtube-eval.js "$OUT/det-45.f32" "$OUT/det-45.vtt" > "$OUT/det-45.txt") &
node test/youtube-keys-eval.js "$DATA/ear2.f32" test/data/ear2-YA-TXGYxOSw.json > "$OUT/ear2.txt" &
(node test/roomsim.js "$DATA/ear2.f32" "$OUT/ear2_hp.f32" 0 200 && node test/youtube-keys-eval.js "$OUT/ear2_hp.f32" test/data/ear2-YA-TXGYxOSw.json > "$OUT/ear2_hp.txt") &
(node test/roomsim.js "$DATA/best10.f32" "$OUT/best10_hp.f32" 0 200 && node test/youtube-keys-eval.js "$OUT/best10_hp.f32" test/data/best10-DREWHjk2JLo.json > "$OUT/best10_hp.txt") &
node test/youtube-keys-eval.js "$DATA/best10.f32" test/data/best10-DREWHjk2JLo.json > "$OUT/best10.txt" &
for i in 1 2 3 4 5 6; do node test/youtube-keys-eval.js "$DATA/nc$i.f32" test/data/nc$i.json > "$OUT/nc$i.txt" & done
for v in mm-DTTx68SK_JQ miss-BX_XNcVJ3PI iq-LCzsjvpzkRc; do node test/youtube-keys-eval.js "$DATA/pl_${v%%-*}.f32" test/data/pl_$v.json > "$OUT/pl_${v%%-*}.txt" & done
for v in ear-_jfg1iQUP74 notes-BFHZJNvzFdg; do node test/youtube-keys-eval.js "$DATA/pl_${v%%-*}.f32" test/data/pl_$v.json > "$OUT/pl2_${v%%-*}.txt" & done
node test/youtube-keys-eval.js "$DATA/pl_hard.f32" test/data/hard-NDRTo6A8ZVs.json > "$OUT/hard.txt" &
node test/youtube-keys-eval.js "$DATA/studioears.f32" test/data/studioears-SmCS_foH1xc.json > "$OUT/studioears.txt" &
node test/youtube-keys-eval.js "$DATA/quiz_eRIy.f32" test/data/quiz-eRIyw09U5k4.json > "$OUT/quiz.txt" &
node test/youtube-keys-eval.js "$DATA/quiz_zKvhIzmV9yk.f32" test/data/quiz-zKvhIzmV9yk.json > "$OUT/quiz3.txt" &
for v in V9W7aq6a5ME 9iCXi6L48H0 _ZQELaAGCIc zGIwAwkVcKU CJnwBQAyhUg Q31Bk6EKEGI N-vllTPDE3k gZRaPiR03aI; do node test/youtube-keys-eval.js "$DATA/asg_$v.f32" test/data/asg-$v.json > "$OUT/asg_$v.txt" & done
for v in CDNlcs219r0 5yc9-gjnkMk ij9chfJjxYw 8KjsLAKHVUo zcklCTLwkHA 653ywE6KjQA vX2X-JAFWc8 zQGJnxh1LSY mBSTSLO08bI 1kZkl_CIsU0 4G0w54PyFXQ -n2jVAZ1RQM r9OP0gtwkwM BnlwYCgaGvQ; do node test/youtube-keys-eval.js "$DATA/csq_$v.f32" test/data/csq-$v.json > "$OUT/csq_$v.txt" & done
for v in lvl1-Fp6tZMH5yuk mm2-gQM9l-V3hok mm3-GHmaTMCeQOA lvl7-1Gv5kjbTERk; do node test/youtube-keys-eval.js "$DATA/pl_${v%%-*}.f32" test/data/pl_$v.json > "$OUT/pl3_${v%%-*}.txt" & done
wait
echo "synteettinen:  $(tail -1 "$OUT/syn.txt")"
echo "kolmisoinnut:  $(grep 'sointulaatua' "$OUT/mmfull.txt")   (_t0pRJdjCNw)"
echo "septimit:      $(grep 'sointulaatua' "$OUT/sev.txt")   (AsUY_uReHTs)"
echo "spock:         $(grep 'sointulaatua' "$OUT/spock.txt")   (opIhUc9Rxgw)"
echo "laajennetut:   $(grep 'Täsmälleen' "$OUT/before.txt")   (jygdRYT4g_o)"
echo "ylin./vähenn.: $(grep 'sointulaatua' "$OUT/augdim.txt")   (cN6U_BOdZcQ)"
echo "septimit 2:    $(grep 'sointulaatua' "$OUT/sev2.txt")   (_WqKHd0jxks)"
echo "korvaharj.:    $(grep 'sointulaatua' "$OUT/ear.txt")   (DTi7BrdHLl0, kolmisoinnut kok./murr.)"
echo "korvaharj. 2:  $(grep 'Täsmälleen' "$OUT/ear2.txt")   (YA-TXGYxOSw, C-pohjaiset soinnut kolmisoinnuista 13-sointuihin)"
echo "puhelin-hp:    $(grep 'Täsmälleen' "$OUT/ear2_hp.txt")   (korvaharj. 2 + 150 Hz ylipäästö, test/roomsim.js)"
echo "nimeä soinnut: $(grep -h 'Täsmälleen' "$OUT"/nc[1-6].txt | awk -F'[ /]+' '{ok+=$3; n+=$4} END {print ok "/" n}')   (Can You Name These Piano Chords #1–6, toinen piano)"
echo "visat:         $(grep -h 'Täsmälleen' "$OUT"/pl_*.txt | awk -F'[ /]+' '{ok+=$3; n+=$4} END {print ok "/" n}')   (DTTx68SK_JQ, BX_XNcVJ3PI, LCzsjvpzkRc)"
echo "visat 2:       $(grep -h 'Täsmälleen' "$OUT"/pl2_*.txt | awk -F'[ /]+' '{ok+=$3; n+=$4} END {print ok "/" n}')   (_jfg1iQUP74, BFHZJNvzFdg)"
echo "visat 3:       $(grep -h 'Täsmälleen' "$OUT"/pl3_*.txt | awk -F'[ /]+' '{ok+=$3; n+=$4} END {print ok "/" n}')   (Fp6tZMH5yuk, gQM9l-V3hok, GHmaTMCeQOA, 1Gv5kjbTERk)"
echo "studioears:    $(grep -h 'Täsmälleen' "$OUT/studioears.txt" | awk -F'[ /]+' '{print $3 "/" $4}')   (SmCS_foH1xc, C4–E5, kolmi- ja nelisoinnut)"
echo "tyyppivisat:   $(grep -h 'Täsmälleen' "$OUT/quiz.txt" | awk -F'[ /]+' '{print $3 "/" $4}') + $(grep -h 'Täsmälleen' "$OUT/quiz3.txt" | awk -F'[ /]+' '{print $3 "/" $4}')   (eRIyw09U5k4, zKvhIzmV9yk, vain sointutyyppi)"
echo "seitsensoinnut: $(cat "$OUT"/asg_*.txt | awk -F'[ /]+' '/Täsmälleen/{a+=$3;b+=$4} END{print a "/" b}')   (Aural Skills Guru, 8 videota, avoin asettelu)"
echo "classical squeak: $(cat "$OUT"/csq_*.txt | awk -F'[ /]+' '/Täsmälleen/{a+=$3;b+=$4} END{print a "/" b}')   (14 RCM-visaa, osa nopeita sarjoja)"
echo "vaikea:        $(grep -h 'Täsmälleen' "$OUT/hard.txt" | awk -F'[ /]+' '{print $3 "/" $4}')   (NDRTo6A8ZVs, 200 sointua)"
echo "10 parasta:    $(grep 'Täsmälleen' "$OUT/best10.txt")   (DREWHjk2JLo, kolmi- ja nelisoinnut, myös avoimet asettelut)"
echo "puhelin-hp 2:  $(grep 'Täsmälleen' "$OUT/best10_hp.txt")   (10 parasta + 150 Hz ylipäästö)"
echo "sointukulut:   $(tail -1 "$OUT/lcsp.txt")   (8HrVU7KND1Y, akustinen piano)"
echo "epävire ±45:  $(grep sointulaatua "$OUT/det+45.txt" | cut -d" " -f1) / $(grep sointulaatua "$OUT/det-45.txt" | cut -d" " -f1)   (septimit AsUY_uReHTs ±45 senttiä)"
