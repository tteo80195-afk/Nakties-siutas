# Etapas 2026-12-28 (5 val.) – paprasta versija baigta, statybininko versija, mokykla

Rašo koordinatorius savininko nurodymu. Šis failas galioja kartu su `CLAUDE.md` ir `docs/KOMANDA.md`; dėl failų savininkų ir šakų šiame etape viršesnis šis failas.

## Laikas (UTC)

| Kada | Kas |
|---|---|
| 07:30–10:45 | Darbas. Įkelti (push) bent kas 45 min. |
| 08:15 | PAGRINDINIS: žemės klaida ištaisyta, laukiančios šakos sulietos |
| 10:45 | **Užšaldymas:** paskutinis specialistų push. Po jo – tik taisymai su testu |
| 10:45–11:50 | PAGRINDINIS sulieja, KOKYBĖ leidžia pilnus vartus |
| 11:50 | Skelbiama nauja STABILI (jei vartai leidžia). Jei neleidžia – lieka 3c80, neskelbiama |
| 12:15 | Visos sesijos sustoja, būsenos failai atnaujinti |

## Sesijos, šakos ir failai (failą keičia tik jo savininkas)

Visos šakos kuriamos iš `origin/naktis-cedreo`. Būsena – `docs/komanda/e1228-<sritis>.md` savo šakoje.

| Sesija | Šaka | Failai šiame etape |
|---|---|---|
| PAGRINDINIS (Opus 5.6) | `darbas/e1228-pagrindinis`; vienintelis sulieja į `naktis-cedreo` ir skelbia | viskas, kas žemiau nepaminėta (`app.js`, `index.html`, `parts3d/a-*, b-*, e*`, `stairs.js`, `c-roof.js` tik žemės tinklelis) ir KAINŲ failai |
| STATYBININKAS (Opus 5.6) | `darbas/e1228-statybininkas` | `statyb-*.js`, `engineering.js`, `norms.js`, `drawings*.js`, `permit-zip.js`, `pdf-pp.js`, `parts3d/f-statyb-*`, `h-mep.js` |
| IŠORĖ (Sonnet 5.6) | `darbas/e1228-isore` | IŠORĖS ir APLINKOS failai pagal KOMANDA.md, `isore-*`, `parts3d/c-roof.js` (be žemės tinklelio), `i-site.js`, `i2-gl-*`, `pdf-client.js`, `p-sablonai*.js` |
| VIDUS (Sonnet 5.6) | `darbas/e1228-vidus` | INTERJERO, APDAILOS, VARIANTŲ failai pagal KOMANDA.md, `ekranas-*` (js ir css), `tarpatramis.js` |
| KOKYBĖ (Sonnet 5.6) | `darbas/e1228-kokybe` | tik `tests/`, `docs/reports/`, `docs/BAIGTA.md`; programos kodo nekeičia |
| MOKYKLA (Opus 5.6) | kita repozitorija `tteo80195-afk/Mokykla` | žr. ten `docs/STANDARTAS.md` |

`app/js/view3d.js` generuojamas (`cat parts3d/*.js`): savo šakoje perkurti, konfliktą spręsti tik perkuriant. Reikia svetimo failo pakeitimo – eilutė `→ <SRITIS>: failas, ką, kodėl` savo būsenoje; laukdamas dirbk kitą punktą.

## Standartas: kada darbas laikomas padarytu

Punktas „padaryta“ tik kai yra **visi penki**:

1. **Priežastis** – viena eilutė, kodėl klaida atsirado. Taisoma priežastis, ne pasekmė.
2. **Testas** – prieš pataisą krenta, po pataisos praeina. Abu skaičiai būsenoje („buvo 14/136, dabar 0/136“).
3. **Kadras** – ta pati vieta prieš ir po, peržiūrėta savo akimis (atidaryk paveikslą, ne tik sugeneruok). Matomiems dalykams.
4. **Nieko nepablogino** – savo srities testai ir `npm run test:core` žali; nė vieno Aruodo namo procentas nenukrito.
5. **Įkelta** – commit numeris būsenos faile.

**Draudžiama:**
- slėpti šabloną, funkciją ar mygtuką, kad testas praeitų;
- keisti testo ribą, imtį ar trinti testą. Jei manai, kad klysta testas – įrodyk pavyzdžiu ir rašyk `→ KOKYBĖ`; sprendžia KOKYBĖ;
- rašyti „pataisyta“, „100 %“ ar „veikia“ be skaičiaus ir commit;
- palikti pusiau padarytą mygtuką, tuščią skydelį, „netrukus“ ar neišverstą tekstą;
- išgalvoti kainą, normą ar matmenį. Nežinai – „prielaida – tikslinama“ ir įrašas būsenoje;
- naujos funkcijos paprastoje versijoje: šiame etape ji **tik baigiama**.

**Nepatikrinta = parašyk „nepatikrinta“.** Tai nėra blogai; blogai – nutylėti.

### Paprastos versijos riba šiam etapui

- BAIGTA: iš 15 raudonų eilučių 6, 7, 9, 10, 10a, 18, 19, KS, KD, KV, KVP, KAP – žalios. 24, PL ir g – kiek įmanoma, su tiksliu likučiu.
- Aruodo matuoklis: vidurkis ≥ 96 %, nė vieno namo < 85 % (dabar 94,9 %; silpniausias 33 – 75,6 %).
- Pradžios ekranas ≤ 3 s, emuliuojant 10 Mb/s ir 150 ms su gzip (dabar 193 atskiri scenarijai, ~13 MB nesuspausta).
- Konsolėje 0 klaidų ir 0 įspėjimų per visą kelią: pradžia → šablonas → planas → vidus → išorė → aplinka → vaikščiojimas → sąmata → statyba → PDF.
- Tekstai: jokių rašybos klaidų, mygtukai neuždengia turinio 1280, 1440, 1920 px ir 390 px telefone.

## Užduotys

### PAGRINDINIS
1. **Žemės klaida (pirma, iki 08:15).** Commit `3a0bbea9` (`parts3d/c-roof.js`, `underBase`) praleidžia visą tinklelio langelį, jei jo centras patenka į rūsio kontūrą. Lygiame sklype visas sklypas yra **vienas** langelis (indeksų 6), todėl dingsta visa sklypo žemė, ne tik po rūsiu: aplink namą ir batutą matosi šviesios dėmės, o `kokybe-garazas` rodo „null cm“ (`g-15-1-5-2`, `g-2-1-3-5`, `g-2-1-6-1`). Reikia: langelius padalinti ties rūsio kontūru ir iškirpti tik po rūsiu. Riba: `kokybe-garazas` 4/4, `kritika-zole-rusyje` 5/5, žemė yra 100 % sklypo taškų už rūsio kontūro (naujas testas), visi 86 šablonai su rūsiu.
2. K1(a): patalpose žemiau žemės (01 garažas, katilinė, skalbykla; 20 vonia, sandėliukas) vietoj grindų veja.
3. Sulieti laukiančias šakas: `darbas/kokybe`, `darbas/apdaila` (lovos), `darbas/isore` 51f5127c (kampiniai langai). Apie suliejimą pranešti savo būsenoje – kiti tada persibazuoja.
4. Krovimas: scenarijus sujungti (kūrimo žingsnis `tools/`, šaltiniai lieka atskiri), sunkius duomenis krauti tik prireikus, šriftų nekrauti blokuojančiai.
5. BAIGTA 7 (fuzz), 9 (sraigtiniai laiptai, `inf-ma-0r-1m-02`), 18 (kamera), 19 (E durys 10/25).
6. „Viduje / Lauke“ žyma turi atitikti, kur yra kamera (dabar žiūrint iš viršaus rašo „Viduje“). Grįžus iš vaikščiojimo į „Sąmata“ kamera lieka prilipusi prie durų – turi grįžti į viso namo vaizdą.
7. „Padalinti į du“ – kambariai atsiranda ~25 m nuo namo; „Greitas namas“ su L forma duoda beveik stačiakampį; klaidingas pranešimas „išėjo už sklypo ribų“.
8. 10:45–11:50 suliejimas ir skelbimas į **tą patį** artefaktą https://claude.ai/artifact/9ZE2sMGC8ztxGBnSUjhrKM (privatus, matomumo nekeisti). Prieš tai atsarginė šaka `atsarga/stabili-3c80` iš 40021f15.

### STATYBININKAS
Versija jau turi 14 skirtukų – ne kurti iš naujo, o užbaigti taip, kad meistras galėtų pagal ją dirbti.
1. **S7 inžinerijos lapai** (elektra, vanduo ir nuotekos, šildymas, vėdinimas): planas su trasomis, sutartiniai ženklai, žiniaraštis, skydo vienlinijinė schema, stovų schema. PDF, mastelis teisingas (testas matuoja).
2. **S6** normos su formulėmis: formulė, įstatyti dydžiai, šaltinis su punktu; S1 visų elementų sluoksniai ir U.
3. **Vienas skaičius visur:** U, pamatų ilgis, betono m³, plotai ir darbo valandos sutampa lange, sąmatoje, PDF ir CSV (kritikas rado grindų U 0,133 / 0,105 / 0,063 ir pamatų ilgį 118,5 / 68,5 m). Testas per 20 šablonų: skirtumas 0.
4. Patikra ranka: 3 namams perskaičiuoti pagrindinius kiekius nepriklausomai, lentelė `docs/reports/statyb-ranka.md`, skirtumas ≤ 2 %.
5. Statybos eiga: kiekvienam etapui – kas daroma, kokiais įrankiais, kiek žmonių ir valandų, ką patikrinti prieš uždengiant.
6. Mazgai (cokolis, langas, karnizas, rūsys) – brėžinys iš tikrų to namo sluoksnių.
Žyma „neperžiūrėta specialisto – tik pagalbinė priemonė“ **lieka**.

### IŠORĖ
1. K2: namo šlaite (41, 45) PDF fasade nupiešti atidengtą apatinį aukštą ir tikrą žemės liniją (planas – `docs/komanda/ekranas.md` šakoje `darbas/ekranas`).
2. K4: 02 namui kraigas „skersai“ palieka atvirą frontoną.
3. BAIGTA KS (kyšo virš stogo), KD (lietvamzdžiai per angas), 10 (z-fighting).
4. Silpniausi namai pagal `docs/reports/aruodo-kopija.md`: 33 (dalies stogas pirčiai 35°), 19 (stogas dengia langus, nuolydis 74° vietoj 30°, žiemos sodas), 39 (liukarnos, portiko plotis), 44 (balkonas 3 a., prieangio plotis), 16 (erkeris 340 cm), 38 (portikas su 6 kolonomis).
5. 37: balti kampų ir langų apvadai su termomediena, kubeliai po konsole.
6. BAIGTA 24: 12 paslėptų šablonų **pataisyti ir grąžinti** (ne slėpti), deriniams su < 5 pridėti tikrai skirtingų.

### VIDUS
1. BAIGTA 6 (baldai per sienas, įspėjimai), 10a (kolonos ant baldų ir durų angose 14/136), KV (spintelės ant lango 26), KVP (rozetės angose), KAP (kiekvienas kambarys apstatytas: 37, 40, 44 ir kiti).
2. 2D plano langelyje mygtukai „+ − ⛶“ dengia planą (garažą) – perkelti.
3. Žymos „2 tikrinti“ ką tik atidarytame šablone: arba šablonas be pastabų, arba paspaudus aišku, kas ir kaip taisoma vienu mygtuku.
4. PL: likusios plytelės (mastelis, siūlė), 2 patalpos be apdailos sąmatoje.
5. 1280 px: įrankių juosta vienoje eilutėje. 34 namas: lubos nuo 180 cm (dabar min 200) su aiškiu įspėjimu – schemos ribą prašyti PAGRINDINIO.
6. **Nuo ~09:45, kai 1–5 žali:** pereiti į repozitoriją `Mokykla` ir kurti pamokas pagal jos `docs/STANDARTAS.md`.

### KOKYBĖ
1. Kas suliejimą – greiti vartai; rezultatas `docs/reports/vartai.md`. Raudona, kuri buvo žalia, – „NESKELBTI“ su atkartojimo komanda.
2. Pačių testų klaidos: S1 (grindys ir pamatai yra `D.constructions.floor / found`), S6 (`D.norms.rules[i].formula`), auksiniai vaizdai „ŽINOMAI BLOGAS“. Pataisyti testą galima tik su įrodymu, kad jis matavo ne tai.
3. Naujas testas „visas kelias“: konsolė 0/0, uždengti elementai 4 pločiuose, „Viduje/Lauke“ teisinga.
4. Matuoklis: rodyti atskirai, ko kopijuotojas nebandė (termomediena, kolonų skaičius, nuovaža, cokolis, lauko laiptai), kad 100 % nemeluotų.
5. Kas valandą atsitiktinai paimti 3 „padaryta“ punktus iš kitų būsenų ir patikrinti patį. Netiesa – grąžinti autoriui.
6. Pilnas Aruodo matavimas ~09:30 ir po užšaldymo.
7. Mokyklos pamokų patikra pagal jos standartą nuo ~09:30.

## Darbo tvarka

- Savininkas nepasiekiamas. Klausimų nekelk ir nelauk: pasirink saugesnį variantą, užrašyk, kodėl. Tik neatšaukiamam ar piniginiam sprendimui – `→ KOORD:` būsenoje ir dirbk toliau kitą punktą.
- Jokių pirkimų, paskyrų, matomumo ar nustatymų keitimo, jokio force push, jokio svetimų šakų trynimo. Į `main` nepushinti.
- Taupyk: ieškok per grep, didelių failų neskaityk ištisai, išvestį trumpink, leisk tik savo testus, ≤ 2 pagalbiniai agentai.
- Būsena iki 25 eilučių: padaryta (su commit ir skaičiais) · daroma · liko · nepatikrinta · prašymai. Pokalbyje – 3–5 eilutės.
