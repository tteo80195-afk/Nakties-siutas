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

## Ribos

- Formatas WebM (VP9). MP4 (H.264) Chromium atvirojo kodo versija nekoduoja; WebM atsidaro naršyklėse, VLC, Windows 11 „Media Player“, YouTube, Facebook. Tinkamumas iPhone galerijai – TODO-patikrinti.
- Muzikos ir balso nėra.
- Ėjimas tarp aukštų – su perėjimu per juodą, ne laiptais.
