# Video apžiūra: įrašas kadras po kadro (16 sritis)

Data: 2026-12-13. Testas: `tests/video.js` (Playwright, Chromium su programiniu WebGL – SwiftShader). Rezultatai patikrinti `ffprobe` ir `ffmpeg` (dekodavimas be klaidų).

## Kas pakeista

- Naujas `parts3d/g-video.js`. Kai naršyklė turi WebCodecs (`VideoEncoder`; Chrome, Edge ir Safari 16.4+ saugiame kontekste), video kuriamas ne realiu laiku, o kadras po kadro:
  - kiekvienas kadras nupiešiamas ir užkoduojamas (VP9) su tikslia laiko žyma;
  - failas surenkamas savo WebM (Matroska) rašytuvu su Cues, todėl jame galima persukti.
- Nėra WebCodecs – lieka ankstesnis įrašas per MediaRecorder (iki Full HD, 30 kadrų/s).
- Maršrutai:
  - aplink namą ir pro kambarius **visuose aukštuose**, su perėjimu per juodą tarp aukštų;
  - apskridimas;
  - **diena nuo ryto iki vakaro** (saulė juda pagal mėnesį);
  - **mano maršrutas**: vartotojas įsimena 2–24 vaizdus („+ Įsiminti dabartinį vaizdą“), kamera sklandžiai skrenda per juos (centripetinis Catmull-Rom).
- Kokybė: HD, Full HD, **4K**, 30 arba **60** kadrų/s.
- Užrašai kadre:
  - pradžioje – projekto pavadinimas, naudingasis plotas, miegamieji, aukštai;
  - pabaigoje – preliminari kaina (statybininko režime – kaina užsakovui).
  - Juos galima išjungti.

## Matavimai

| Atvejis | Kadrų tikėtasi | Kadrų faile (ffprobe) | Trukmė | Kodekas | Dydis | Kūrimo laikas (SwiftShader) |
|---|---|---|---|---|---|---|
| Aplink namą ir pro kambarius, vila-220, 2 aukštai, 1280×720, 30 k/s | 684 | **684** | 22,80 s | VP9 | 11,3 MB | 392 s |
| Apskridimas, 3840×2160 (4K), 30 k/s | 60 | **60** | 2,00 s | VP9 lygis 5.1 | 6,9 MB | 172 s |
| Diena nuo ryto iki vakaro, 1920×1080, 60 k/s | 180 | **180** | 3,00 s | VP9 | 6,1 MB | 226 s |
| Mano maršrutas (4 kadrai, 3 atkarpos), 960×540, 30 k/s | 180 | **180** | 6,00 s | VP9 | 1,8 MB | 56 s |
| Palyginimui: senas įrašas realiu laiku (MediaRecorder), 1280×720, 6 s | ~180 | **6** | – | VP9 | – | 6,7 s |

**Išvada:** lėtame kompiuteryje senas įrašas realiu laiku išsaugojo tik 6 kadrus iš ~180 (97 % kadrų prarasta, vaizdas „šokinėja“). Naujas būdas visada duoda visus kadrus su tolygia laiko žyma, nesvarbu, kokia greita vaizdo plokštė; lėtesniame kompiuteryje tik ilgiau kuriama.

Su tikra vaizdo plokšte kūrimas būna daug kartų greitesnis (čia matuota programiniu WebGL ir apkrautu procesoriumi). Tai reikia patikrinti tikrame kompiuteryje – įrašyta skiltyje „Ryte savininkui“.

## Kadrų pavyzdžiai

Kadrai išgauti `ffmpeg` (darbinėje aplinkoje `vid/tour-grid.png`, `vid/sk-grid.png`):
- apskridimas su pavadinimu;
- ėjimas pro prieškambarį į svetainę;
- antrame aukšte – kabinetas;
- „diena“: šešėliai sukasi, vakare tamsėja;
- „mano maršrutas“: 4 skirtingi kampai sklandžiai.

## MP4 (H.264)

Kai naršyklė turi H.264 koduotuvą (Chrome ir Edge Windows/macOS, Safari), video išsaugomas kaip **MP4**: H.264 High, „faststart“ – moov prieš mdat. Jis tinka telefonams, PowerPoint, WhatsApp. Kitaip lieka WebM (VP9). Formatą galima pasirinkti dialoge.

MP4 rašytuvas (`app/js/vmux.js`) patikrintas be naršyklės (`tests/mp4-mux.js`):
- ffmpeg/libx264 1920×1080, 30 k/s, 4 s srautas paverstas į WebCodecs formą (AVCC kadrai + avcC) ir surinktas į MP4;
- `ffprobe`: h264 High, 1920×1080, 30/1, **120/120 kadrų**, trukmė 4,000 s;
- `ffmpeg` dekoduoja be klaidų; `moov` failo pradžioje.

Šios aplinkos Chromium neturi H.264 koduotuvo, todėl visas kelias naršyklėje (WebCodecs avc1 → MP4) dar nepatikrintas. Reikia patikrinti tikrame Chrome – įrašyta skiltyje „Ryte savininkui“.

## Ribos

- WebM atsidaro naršyklėse, VLC, Windows 11 „Media Player“, YouTube, Facebook.
- Muzikos ir balso nėra.
- Ėjimas tarp aukštų – su perėjimu per juodą, ne laiptais.

## Muzika ir kambarių užrašai (23:55)

**Kas padaryta**
- **Foninė muzika** (`app/js/vmusic.js`) sugeneruojama naršyklėje per `OfflineAudioContext`. Failų ir licencijų nereikia. Yra dvi nuotaikos:
  - „Rami“: 72 BPM, Dmaj9–Bm7–Gmaj7–A6sus;
  - „Šviesi“: 96 BPM, C–G–Am–F.
- Garsas sudarytas iš švelnių akordų, boso, varpelių arpedžo su aidu ir aido erdvės. Muzika įeina per 1,5 s ir išeina paskutines 3 s, kartu su vaizdu. Smailė normalizuojama iki −2 dBFS.
- **Garso koduotė** (`AudioEncoder`):
  - MP4 faile AAC-LC 160 kbit/s, kai naršyklė moka (Chrome Windows/macOS, Safari), kitaip Opus 128 kbit/s;
  - WebM faile visada Opus.
- **Konteineriai** (`app/js/vmux.js`):
  - WebM: antras takelis `A_OPUS` su OpusHead, CodecDelay ir SeekPreRoll; blokai susluoksniuoti pagal laiką; Cues tik vaizdo raktiniams kadrams;
  - MP4: antras `trak` (`soun`, `smhd`), `Opus`+`dOps` arba `mp4a`+`esds`.
- **Kambarių užrašai** ekskursijoje rodo pavadinimą ir plotą apačioje kairėje. Užrašas parodomas, kai kamera kambaryje išbūna 0,4 s, ir dingsta po 2,6 s.
- Dialoge atsirado laukas „Foninė muzika“ (Rami / Šviesi / Be muzikos).

**Matavimai**

| Atvejis | Rezultatas |
|---|---|
| WebM orbit 640×360 6 s, „Rami“ | vp9 + opus 48 kHz stereo; dekoduojama be klaidų; smailė −2,2 dB, vidurkis −15,8 dB; spragsėjimų nėra (didžiausia 2-oji išvestinė 0,013, mediana 0,0006) |
| WebM ekskursija seimos-100 640×360 32 s, „Šviesi“ | 960/960 kadrų, opus takelis 32,02 s; užrašai „Prieškambaris 9,6 m²“, „Koridorius 13,8 m²“, „Virtuvė su svetaine 55,7 m²“ (`video-kambariai.png`) |
| MP4 rašytuvas + AAC (ffmpeg ADTS, 189 kadrai) | h264 120/120 ir aac 189/189 kadrų, trukmė 4,03 s, dekoduojama be klaidų |
| MP4 rašytuvas + Opus (Ogg paketai, 200) | h264 120/120 ir opus 200/200 kadrų, trukmė 4,00 s, dekoduojama be klaidų |

Spektras: `video-muzika-spektras.png`.

**Pastabos**
- Šiame Chromium nėra H.264 ir AAC koduotuvų. Todėl MP4 su garsu patikrintas per `tests/mp4-mux.js` su ffmpeg srautais. Realiame Chrome reikia patikrinti, kad AAC kelias įsijungia pats.
- Muzikos skambesį vertinau tik pagal spektrą ir bangos formą. Vaizdo įrašo garso neklausiau.

## Vaizdo kokybė „Aukšta“ (00:50)

Nauja dialogo parinktis „Vaizdo kokybė“, numatytoji – „Aukšta“. Kiekvienas video kadras sudaromas iš 8 sukauptų sub-kadrų, kaip nuotraukos režime:
- kraštai išlyginami (sub-pikselio poslinkiai pagal Halton seką);
- kampuose ir sandūrose atsiranda aplinkos užtamsinimas (SSAO);
- vaizdas švelniai paryškinamas ir pridedama vinjetė.

Mėginių seka kiekvienam kadrui ta pati, todėl triukšmas tarp kadrų nemirga. Šešėlių žemėlapis skaičiuojamas vieną kartą kadrui, ne 8 kartus. AO stiprumas video režime 0,7, nuotraukoje 0,95: mažiau grūdėtumo.

Palyginimas – seimos-100, 960×540, ekskursija 32 s, SwiftShader (lėtas programinis WebGL; kartu dirbo kiti agentai):

| Kokybė | Laikas | Kadrų | Dydis |
|---|---|---|---|
| Greita | 268 s | 960/960 | 9,2 MB |
| Aukšta (6 mėginiai) | 1 613 s | 960/960 | 9,7 MB |
| Aukšta (8 mėginiai, AO 0,7), 16 s ištrauka | 973 s | 477/477 | 4,8 MB |

Kadrai šalia: `video-kokybe.png` (kairėje greita, dešinėje aukšta). Koridoriuje matosi gylis: kampuose atsiranda šešėliai, kraštai lygūs. Su 6 mėginiais buvo matomas smulkus grūdas, todėl padidinta iki 8 ir sumažintas AO stiprumas.

Su tikru GPU laikas priklauso nuo piešimo kvietimų skaičiaus ir didėja maždaug 8 kartus nuo režimo „Greita“. Išmatuoti reikia realiame kompiuteryje (punktas jau yra skiltyje „Ryte savininkui“).

Kambario užrašas nebepersidengia su pabaigos užrašu: per paskutines 3,6 s jis paslepiamas.
