# Etapas 12-30 – namo konfigūratorius iki produkto (8 valandos)

Koordinatorius, 2026-12-30 22:50 UTC. Pradžia ~23:00 UTC, naujų darbų pabaiga 05:50 UTC (12-31), galutinė patikra 06:50 UTC. Koordinatorius tikrina kas 1,5 val.: 00:20, 01:50, 03:20, 04:50, 06:20 UTC. Po kiekvienos patikros – `docs/etapas/PATIKRA-N.md` šioje šakoje (`darbas/koordinatorius`) su naujomis užduotimis.

## !!! STOP PO DABARTINĖS UŽDUOTIES (savininkas, 12-30 23:07 UTC) – pakeičia viską žemiau
Kiekviena sesija pabaigia tik tą užduotį, kurią jau pradėjo, ir sustoja. Kitų užduočių iš eilės neimti. Patikrų ir naujų užduočių šiandien nebebus. Nesulieti į `naktis-cedreo` ir neskelbti – paskelbta lieka `1798670166-1dd0`. Įkelti viską į savo šaką, būsenoje: padaryta / nebaigta / nuo ko tęsti. Tęsime 12-31, kai savininkas parašys. Savininko nebus – leidimų neprašyti; kas jų reikalauja, palikti ir įrašyti.

## !!! LAIKAS PAKEISTAS (savininkas, 12-30 23:02 UTC) – galioja vietoj visų kitų laikų šiame faile
- Iš viso liko **4 valandos**: darbo pabaiga **03:00 UTC (12-31)**. Po to visi ilsisi – naujų darbų nepradėti.
- Koordinatoriaus patikros ir naujos užduotys **kas valandą: 00:00, 01:00, 02:00, 03:00 UTC** (paskutinė – galutinė).
- Suliejimo langai: **23:50, 00:50, 01:50 UTC**. Po 01:50 nauji darbai nesuliejami – tik klaidų pataisos; galutinis kandidatas 02:15, KOKYBĖS verdiktas iki 02:45.
- **Tempas ramesnis:** viena užduotis vienu metu, be lygiagrečių pilnų patikrų; geriau mažiau, bet iki galo. Nebaigta užduotis nesuliejama – įrašoma, kas liko.
- 02:45 UTC visi įkelia viską ir būsenoje parašo: padaryta / nebaigta / nuo ko tęsti.

**Eilės šioms 4 valandoms (likę darbai – kitam etapui):**
- **PAGRINDINIS:** 2 (atidarymas) → 4 (suliejimai) → 3 (laiptai) → iš 5 tik R10, R12, R42.
- **STATYBININKAS:** 1 (vamzdžiai) → Kainų darbai (a)–(g) → 2 (2027 m. normos) → jei lieka laiko, 4 (DXF ir IFC, 6 namai).
- **VIDUS:** 1 (vonios) → Kainų darbai (R48, R16, R35, R49) → 3 (virtuvė) → jei lieka laiko, 5 (telefonas).
- **IŠORĖ:** 1 (tekstai) → 2 (žolė) → 3 (šlaitas ir rūsys) → jei lieka laiko, plokštumos iš 4.
- **KOKYBĖ:** greiti vartai po kiekvieno lango → 4 (keturi pirkėjo keliai) → galutinis kandidatas; pilnas Aruodas tik ant jo, jei telpa iki 02:45.
- **PRODUKTAS:** 1 (pirmos 5 minutės) → 2 (tekstai) → 3 (pristatymo puslapis).
- **ŽINIOS:** STR lentelė → kainų šaltiniai → 4 (leidimo paketas); klausimus tikrinti kas valandą.

## Tikslas
Savininkas: „kad ateičiau ir neturėčiau prie ko prisikabinti, galutinis produktas, tinkamas paleisti į rinką“. Pirkėjai: žmonės, planuojantys namą; statybos įmonės; architektai ir projektuotojai; skydinių ir modulinių namų gamintojai.

## Savininko ribos
1. **Kainos (savininko patikslinimas 12-30 22:56 UTC, pakeičia ankstesnį „su kainomis nieko nedaryti“):** sąmatos įkainius ir produktų (medžiagų, gaminių, katalogo) kainas taisyti **galima**. **Neliesti** kainos klientui ir nieko, kas susiję su tikrais pinigais: mokėjimo, sąskaitų, pirkimų, konfigūratoriaus pardavimo kainos. Kiekviena pakeista kaina – su šaltiniu (URL, data, vienetas, su PVM ar be), „buvo → yra“ ir pokyčiu 29 šablonų sumoms `docs/golden-changes.md`. Be šaltinio – nekeisti, įrašyti „nėra šaltinio“. Skydelis = viršus = sąmata = PDF = CSV.
2. Skelbti – tik tame pačiame privačiame artefakte (https://claude.ai/artifact/9ZE2sMGC8ztxGBnSUjhrKM), tik PAGRINDINIS, tik KOKYBEI parašius „GALIMA“. Matomumo nekeisti. Savininkas tai leido 12-30.
3. Repozitorijos viešos: jokių slaptažodžių, raktų, asmens duomenų. Istorijos neperrašyti, force push draudžiamas, į `main` nepushinti, repozitorijų nustatymų neliesti.
4. Nieko nepirkti, paskyrų nekurti, išorinių paslaugų nejungti.
5. Licencijos: CC0, MIT, Zlib (ir jau įrašytos OFL, Apache 2.0, BSD). Naujas svetimas failas – į `docs/licencijos.md`.

## Darbo tvarka (visiems)
- Pradžia: `git fetch origin '+refs/heads/*:refs/remotes/origin/*'`, savo šaka `darbas/e1230-<vardas>` nuo `origin/naktis-cedreo` (e6e6507b arba naujesnė). Perskaityti `CLAUDE.md`, `docs/KOMANDA.md`, šį failą, savo ankstesnę būseną `docs/komanda/e1228-*.md`.
- `app/js/view3d.js` = `cat parts3d/*.js` – ranka neredaguoti, perkurti.
- **Eilė.** Užduotys imamos iš eilės. Baigus – iškart kita; žinutės nelaukti, savininko neklausti. Neaišku – pasirinkti saugesnį variantą ir parašyti būsenoje, kodėl. Pasibaigus eilei – „Jei liko laiko“ skyrius.
- **Viena užduotis baigta tik tada, kai yra visi 5:** (1) klaida atkartota testu ar kadru PRIEŠ; (2) pataisa ištaiso priežastį visuose 323 šablonuose, ne viename pavyzdyje; (3) testas `tests/…` PO žalias ir liks repozitorijoje; (4) golden 29/29, `npm run test:core`, konsolėje 0 klaidų; (5) 1440×900 ir 390×844 kadrai peržiūrėti akimis. Įrašas būsenoje: skaičius prieš → po, commit.
- Testo ribų nemažinti, testų neišjungti. Klysta testas – rašyti KOKYBEI su įrodymu.
- Būsena `docs/komanda/e1230-<vardas>.md`: atnaujinti po kiekvienos užduoties, ne ilgesnė nei 40 eilučių. Įkelti bent kas 45 min.
- Svetimą failą keisti tik parašius `→ VARDAS:` su tiksliomis eilutėmis; jei savininkas per 30 min. neatsako, o pakeitimas ≤ 10 eilučių – keisti pačiam ir pažymėti.
- Kas ruošiama suliejimui: prieš tai pas save įlieti `origin/naktis-cedreo` ir būsenoje parašyti „PARUOŠTA: <commit>“.
- Suliejimo langai: 00:15, 01:45, 03:15, 04:45, 05:50 UTC. PAGRINDINIS sulieja visus „PARUOŠTA“, perkuria `view3d.js` ir kortelių kainas, KOKYBĖ matuoja.

---

## PAGRINDINIS – Opus 5.6 high, `darbas/e1230-pagrindinis`
Perimi pagrindinio programuotojo darbą (ankstesnė būsena `docs/komanda/e1228-pagrindinis.md`). Tik tu sulieji į `naktis-cedreo` ir skelbi. Failai: `app/js/app.js`, `core/*`, `plan2d.js`, `stairs.js`, `generator.js`, `genui.js`, `storage.js`, `index.html`, `parts3d/e-view.js`, `parts3d/b-*.js`, `tools/surinkti.js`.

1. **Paskelbti paruoštą versiją (`1bed919f` programą).** Savininkas atsakė: 21 namo 97,3 → 97,2 % netrukdo. Atsarga: šaka `atsarga/stabili-7f31` jau yra. Įkelti visus programos failus ir 19 `data/katalogas/*-variantai.json`; prieš tai `get_artifact` / `list_files`. Po to maišos sutampa, matomumas „owner“, `kokybe-artefaktas` „pasenę 0“. Būsenoje – versijos numeris.
2. **Atidarymas: pilkas ekranas 6–20 s tikrame artefakte.** Vietinis `p-krovimas` (≤ 3 s) to nemato. (a) Pačiame HTML, prieš pirmą skriptą – spalvotas fonas, pavadinimas ir „Kraunama…“ su eiga: matoma per ≤ 0,5 s; dingsta tik nupiešus pradžios ekraną. (b) Išmatuoti, kas stabdo: skriptų vykdymas (188 įtrauktos eilutės, `view3d.js` 2,7 MB, `materials-data.js` 1,5 MB, `variantai-data/grindys.js` 1,5 MB), saugykla, duomenų bazė, pirmas 3D kadras, šešėliavimo programų kompiliavimas. Lentelė būsenoje. (c) Tai, ko pradžios ekranui nereikia (katalogų duomenys, PDF, eksportai, HDRI, statyba) – krauti vėliau. (d) Atidarius šabloną taip pat rodyti „Statomas namas…“ (R26), ne tuščią dangų. Riba: pradžios ekranas ≤ 3 s, šablonas matomas ≤ 5 s, 4× sulėtintu procesoriumi ≤ 8 s; naujas testas `tests/p-krovimas-artefaktas.js` imituoja artefakto rėmelį.
3. **Laiptai per arti durų ir sienų.** `p-laiptai-durys` 1/3: 14 šablonų laiptai < 90 cm nuo durų (mansarda-130, 8 `g-`, 5 `inf-`), `inf-ma-0r-1m-02` laiptų anga kerta sieną, `inf-ma-0r-3m-03 / -10 / -11` praėjimas < 75 cm, `p-laiptai-tipai` 14/15 (sraigtiniai dviaukstis-180). Naudoti `tools/laiptu-paieska`. Tikslas: 3/3 ir 15/15, nepasiekiamų kambarių 0 / 4514, normų radinių nepadaugėja.
4. **Suliejimas:** IŠORĖ (2 commit), VIDUS (19), STATYBININKAS (9; tik kai jis pataisys `lane()`). Po suliejimo – `tools/sablonai-kainos.js`, golden įrašai, KOKYBEI „matuok <commit>“.
5. **Naujoko radiniai:** R10 (pavilkus pelę visas 3D pilkas), R12 (įrašius 5x9 kambarys 39,6 m², ne 45 – aiškiai rodyti vidaus ar ašių matmenį ir leisti pasirinkti), R13 (langas be klausimo 300 cm), R14 („Namas pagal norus“ neklausia rūsio ir šlaito), R19 (dukart spustelėjus terasą 3D nepažymima), R27 („Viduje“, kai žiūrima iš lauko), R30 (matmenys ant kambarių pavadinimų), R32, R38, R39, R40, R42–R45. Kiekvienam – testas `tests/p-r<nr>.js`.
6. **Vedlys 2 / 864, „spustelėk ir eik“ 1 / 52, galerija (derinių su < 5 šablonų 19 iš 36), 3 žinomai blogi auksiniai vaizdai** – iki 0.
7. **Jei liko laiko:** `app.js ~1990` rūsys skaičiuojamas kaip aukštas; terasos „Grindų lygis“ (`A.floorOff` lauko patalpoms 0); `e-view.js ~145` L laiptų angos užtvara iš viso stačiakampio; etapų verčių apvalinimas.

## STATYBININKAS – Opus 5.6 medium, `darbas/e1230-statybininkas`
Įlieti `origin/darbas/e1228-statybininkas` (bbe83d31) į savo šaką. Failai: `app/js/statyb-*.js`, `engineering.js`, `drawings*`, `details.js`, `export.js`, `dxf*`, `ifc.js`, `permit-zip.js`, `norms.js`.

1. **Nutrūkę vamzdžiai (`lane()`).** Neprijungtų prietaisų 173 per 322 šablonus. `lane()` pradžioje, kai atkarpa eina atgal, apversti ir `E.a`/`E.b` (tiksli eilutė – `docs/reports/saku-perziura.md`, šaka `darbas/e1228-kokybe`). Po jos lieka 18 – ištaisyti ir juos bei tarpus `vila-220` (122→127, 192→725, 795→1042). Tikslas: 0 neprijungtų, `mep-3d` 0 kolizijų, golden įrašas. Tada „PARUOŠTA“.
2. **Normos nuo 2027-01-01.** Su ŽINIOMIS: kurie STR keičiasi (STR 2.02.12:2026, langų ir grindų santykis 1:8 ↔ 1:6 ir kt.). Programoje – norma pagal numatomą statybos pradžios datą, abi redakcijos, aiškus tekstas, kuri taikoma. Ko nepatvirtina šaltinis – „tikslinama“. Testas: tas pats namas 2026-12 ir 2027-02.
3. **Skaičiavimai prie normų:** kiekvienoje „Patikros“ eilutėje – formulė, dydžiai, riba, punktas (`statyb-normu-skaiciavimai` 4374/4374 išlaikyti), lange, PDF ir CSV vienodai; `kokybe-statybininkas` S1, S6, S7 žali.
4. **Architektui:** DXF ir IFC patikra. Kiekvienam iš 29 bazinių šablonų: DXF atsidaro (ezdxf auditas 0 klaidų), sluoksniai ir pavadinimai lietuviškai, matmenys = planas ±1 mm; IFC (ifcopenshell) – aukštai, sienos, angos, patalpos, plotai = programa ±1 %. Klaidas taisyti.
5. **Brėžinių rinkinys kaip projektuotojo:** 6 namai (`seimos-100`, `su-rusiu`, `vila-220`, `barn-15`, `mansarda-130`, `miesto-3`), visi PDF lapai akimis: tekstų persidengimai, matmenų grandinės, ašys, pjūvio aukščiai, rodyklės, mastelis. Sąrašas prieš → 0. R23, R24, R50 (PDF klientui prieštarauja pats sau; „P50/P90“; tuščias QR; baseino ir kiemo nėra pristatyme) – teksto ir sandaros klaidos.
6. **Kiekiai:** pamatų ilgis su rūsiu 21,9 ↔ 22,6 m; kiemo kiekiai priklauso nuo kambarių eilės (`tikslumas-determinizmas` 18); `leidimo-zip` 0/2; `tikslumas-energija` 17/20. 
7. **Jei liko laiko:** statybos eigos kortelės brigadai – dar 5 namai kaip meistras; laikančių elementų sąrašas konstruktoriui (apkrovos, tarpatramiai, ką jis turi patvirtinti).

## VIDUS – Sonnet 5.6 high, `darbas/e1230-vidus`
Įlieti `origin/darbas/e1228-vidus` (b866b1c1). Failai: `autofurnish.js`, `interior.js`, `kitchen.js`, `furncheck.js`, `catalog*`, `kat-*`, `ekranas-*.js`, `parts3d/d*.js`.

1. **Vonios ir WC.** Vonioje ar WC nėra praustuvo 19 iš 29 bazinių šablonų, `cabin-40` nėra unitazo. Taisyklė visiems 323: WC – unitazas ir praustuvas; vonia – praustuvas ir dušas ar vonia; praėjimas ≥ 60 cm, durys atsidaro. Netelpa – mažesnis prietaisas, tada durų ar pertvaros siūlymas PAGRINDINIUI. Testas visiems 323, tikslas 0. Mažos vonios (raudona eilutė) – iki 0.
2. **Kiekvienas kambarys „gyvas“.** Automatinė lentelė 323 šablonams: kambarys → privalomi daiktai pagal paskirtį (miegamasis: lova, spinta, naktinis stalelis, šviestuvas, užuolaidos; svetainė: sofa, stalelis, TV ar židinys, kilimas; virtuvė: plautuvė, viryklė, šaldytuvas, gartraukis, stalviršis be tarpų; darbo, vaikų, sandėlis, skalbykla, garažas). Trūkumų skaičius prieš → 0. Po 1 kadrą iš 40 šablonų akimis.
3. **Virtuvė.** Spintelė ar gartraukis prieš langą 26 iš 1 022 → 0; R7 (planuotojas paslėptas 3–4 ekranus žemiau) – mygtukas kambario viršuje; R8 (suplanavus kamera neatsisuka); R9 (pranešimas „žr. patikras“ – pasakyti, kas ir kur, ir pasiūlyti pataisą); `lookAtKitchen` `_cutPrev`.
4. **Katalogas.** Kiekviena kortelė turi paveikslą, pavadinimą, matmenis; pridėjus – daiktas matomas, pažymėtas ir toks, kaip kortelėje (R48 principas visoms kategorijoms, ne tik baseinams). Automatinis testas: po 5 atsitiktinius gaminius iš kiekvienos kategorijos – matmenys ir spalva 3D = kortelė ±2 cm. R28, R29.
5. **Telefonas 390×844:** visi 7 skirtukai, katalogas, kambario skydelis – mygtukai ≥ 44 px, niekas neišlenda, 3D matoma ≥ 60 %. Testas ir kadrai.
6. **Jei liko laiko:** `interjeras-aruodas` 3 likę namai; stilių paketai (5 stiliai × 6 kambariai akimis) – spalvų dermė.

## IŠORĖ – Sonnet 5.6 high, `darbas/e1230-isore`
Įlieti `origin/darbas/e1228-isore` (dc216442). Failai: `templates.js` duomenys per `p-sablonai*.js`, `facade-ui.js`, `styles*`, `roof*`, `parts3d/c-roof.js`, `i-site.js`, `grafika-laukas-*`, `terrain.js`, `site2d.js`.

1. **Šablonų tekstai.** `isore-sablonu-tekstai` 18 → 0 jau padaryta – „PARUOŠTA“ per 30 min. Papildyti: plotai, aukštai, forma, garažas, rūsys, terasa tekste = plane visiems 323; stilius lietuviškai taisyklingas, be kūrėjų pastabų; pavadinimai nesikartoja.
2. **Žolė ir žemė.** Žolė vienspalvė su kuokštais – galutinis sprendimas: atspalvių žemėlapis, pjautos ir laukinės zonos, perėjimai prie tako ir pamato, be mirgėjimo iš toli. „Žema“ kokybė – ne daugiau +3 kvietimų, „Aukšta“ ≤ +25. Kadrai: 6 namai × diena, vakaras, žiema, prieš ir po.
3. **Šlaitas ir rūsys:** R5 (šlaito nesimato, kamera prisikiša, šviesios juostos), R6 (juodos įstrižos juostos rūsyje), R2 likutis, R52 (aukščių skaičiai lipa, spaudžiant baseiną pažymimas aukščio taškas), R34 (baseinas ir terasa plane be pavadinimų). Garažo grindys = žemės lygis ±5 cm visiems (dabar bent `inf-2a-0r-3m-09` +31, `inf-2a-1r-4m-02` −58 cm).
4. **Fasadai ir stogai akimis.** 48 šablonai (po 4 iš kiekvienos formos) iš 4 kampų: langų rikiuotė, proporcijos, lietvamzdžiai, kraigai, apskardinimai, cokolis, įėjimo stogelis, kaminai. Sąrašas su kadru → taisyti priežastį generatoriuje. Sutampančios plokštumos: `inf-2a-0r-3m-09`, `g-2-0-6-2` ir visų 323 skenas → 0.
5. **Aruodo silpniausi:** 33 (praėjime, pirtis), 36 (ilgi siauri), 38, 19, 16 – kas nepavyksta, taisyti savo failuose, kitką – PAGRINDINIUI su tiksliu žingsniu. Matuoklio nekeisti.
6. **Jei liko laiko:** gatvė ir kaimynai – ne vienodi; medžių įvairovė; vakaro lauko šviesos.

## KOKYBĖ – Sonnet 5.6 high, `darbas/e1230-kokybe`
Programos kodo nekeiti. Failai: `tests/kokybe-*`, `docs/reports/*`, `docs/BAIGTA.md`. Įlieti `origin/darbas/e1228-kokybe` (e4e36cd3).

1. **Greiti vartai per ≤ 30 min.** Dabar pilna patikra ~2 val. ir nutrūksta. Padalyti į dalis (≤ 10 min. kiekviena, lygiagrečiai pagal branduolius), vienas paleidimas `node tests/kokybe/vartai.js --greiti` su lentele `docs/reports/vartai.md`: eilutė, prieš (paskelbta), dabar, naujai raudona taip / ne. Pilni – atskirai fone.
2. **Paskelbtos versijos patikra** (iškart PAGRINDINIUI paskelbus): `kokybe-artefaktas` „pasenę 0“.
3. **Po kiekvieno suliejimo lango** – greiti vartai, nepasiekiami kambariai, kainos 323 / 323 (skydelis = viršus = sąmata), importas 7/7, Aruodo 10 namų imtis; verdiktas „GALIMA“ / „NEGALIMA“ su skaičiais. Pilnas Aruodas (44) – ant 03:15 ir 05:50 versijų.
4. **Naujoko perėjimas** tikrais mygtukais, 1440×900 ir 390×844: (a) žmogus: šablonas → pakeisti kambarį → baldai → PDF; (b) architektas: namas nuo nulio 12×9 m, 2 aukštai → DXF, IFC; (c) statybos įmonė: Statybininkams → kiekiai CSV → brėžiniai; (d) gamintojas: 3 šablonai palyginti ir išsiųsti klientui. Kiekvienas užstrigimas – kadras, žingsniai, kam taisyti. `docs/kritika/e1230-kelias.md`. Kartoti po 03:15.
5. **Atsparumas:** sugadinti projekto failai, pilna saugykla, uždarymas viduryje, 2 kortelės vienu metu, Atšaukti × 100, 200 atsitiktinių veiksmų × 20 namų, kalba LT ↔ EN. Duomenys neprarandami, konsolėje 0 klaidų.
6. **`docs/BAIGTA.md` sutvarkyti:** kiekviena eilutė – šios dienos skaičius arba „nepatikrinta“; pasenę įrašai pašalinti. Klaidingi testai (tikisi 8 failų, yra 13; sena U 0,105) pataisyti su įrodymu.
7. **Jei liko laiko:** prieinamumas (klaviatūra, kontrastas, ekrano skaitytuvas), EN vertimo spragos.

## PRODUKTAS – Sonnet 5.6 medium, `darbas/e1230-produktas`
Failai – tik nauji: `app/js/pagalba-*.js`, `app/css/pagalba-*.css`, aplankas `svetaine/`, `docs/produktas/`. Į `index.html` ir `app.js` jungia PAGRINDINIS pagal `→ PAGRINDINIS:`.

1. **Pirmos 5 minutės.** Pereiti pradžios ekraną, gidą (10 žingsnių), „Greitas namas“, „Namas pagal norus“, šabloną kaip naujokas. Aprašyti kiekvieną neaiškų žodį, mygtuką, žingsnį. Tada nauja pagalba: trumpas įvadas pagal tai, kas esi (planuoju namą / architektas / statybos įmonė / gamintojas), kiekvienam 3–5 žingsniai su tikrais mygtukais; galima praleisti ir pakartoti. Testas – visi 4 keliai tikrais paspaudimais, telefonas ir kompiuteris.
2. **Tekstai visoje programoje.** Surinkti visus naudotojui matomus tekstus (mygtukai, pranešimai, klaidos, tušti langai). Klaidų žinutė = kas nutiko + ką daryti. Vienodi terminai, „jūs“, be žargono, be vidinių vardų. Lentelė sena → nauja `docs/produktas/tekstai.csv`; keisti savo ir perduoti savininkams failais su tiksliomis eilutėmis.
3. **Pristatymo puslapis `svetaine/index.html`:** vienas failas be išorinių nuorodų, telefonas ir kompiuteris: ką daro, 4 pirkėjų grupės, tikri programos vaizdai (darytus pačių), kaip veikia, DUK, ribos („nepakeičia projektuotojo“). Jokių išgalvotų atsiliepimų, klientų, skaičių ar kainų. Neskelbti – tik repozitorijoje.
4. **Žinynas:** 25 trumpi straipsniai iš tikrų ekranų (planas, stogas, laiptai, virtuvė, PDF, DXF, projekto failas…) su paieška programoje (`?` mygtukas). Kiekvienas patikrintas atliekant žingsnius.
5. **Gamintojo režimas – prototipas už jungiklio (išjungta):** JSON su leidžiamais šablonais, medžiagomis, logotipo vieta ir kontaktu; programa rodo tik juos. 1 išgalvotas pavyzdys, aprašas `docs/produktas/gamintojas.md`.
6. **Juodraščiai su žyma „peržiūrėti teisininkui“:** naudojimo taisyklės, privatumo politika (kokie duomenys iš tikrųjų saugomi – patikrinti kode), atsakomybės ribos, slapukai. Ir `docs/produktas/paleidimas.md`: ko reikia tikram paleidimui (domenas, serveris, paskyros, atsarginės kopijos, klaidų pranešimai) – variantai, už ir prieš, be kainų.
7. **Jei liko laiko:** šriftas Inter – vietinis failas vietoj Google (privatumas), su OFL įrašu.

## ŽINIOS – pokalbis, Sonnet 5.6 high, `darbas/e1230-zinios`
Kodo nerašo. Failai `docs/zinios/*.md` ir `*.json`: teiginys, šaltinis (URL), data, punktas, patikimumas (skaityta tiesiogiai / santrauka / nerasta). 
1. STR ir kitų aktų pakeitimai nuo 2027-01-01, svarbūs gyvenamajam namui (STATYBININKUI, 2 užd.).
2. Vonių, WC, virtuvių, laiptų, durų, garažų mažiausi matmenys ir praėjimai: norma ir geroji praktika atskirai (VIDUI, PAGRINDINIUI).
3. DXF ir IFC lūkesčiai: sluoksniai, IFC versija, privalomos savybės Lietuvoje (STATYBININKUI).
4. Statybą leidžiančio dokumento paketas gyvenamajam namui: privalomi brėžiniai ir duomenys (STATYBININKUI).
5. Skydinių ir modulinių namų ribos: skydo ir modulio matmenys, transporto gabaritai (PRODUKTUI, 5 užd.).
6. BDAR ir vartotojų teisės internetinei programai: privalomi punktai (PRODUKTUI, 6 užd.).
7. Klausimai iš sesijų: tikrinti `→ ŽINIOS:` būsenose kas 30 min.

---

## Kainų darbai (pridėta 12-30 23:00 UTC; imti po dabartinės užduoties)
**STATYBININKAS – sąmatos įkainiai ir receptai.** (a) GRI-01: trūksta betono pagrindo 100 mm ir smėlio 200 mm; (b) nėra rūsio sienų pado; (c) PAM-02 betonas 0,13 m³/m², o sluoksnis 250 mm; (d) SIE-06 blokeliai 11,5 cm, siena 20,5 cm; (e) PAM-06 XPS 15 cm (U 0,173), reikia 24 cm; (f) pamatų ilgis su rūsiu 21,9 ↔ 22,6 m; (g) etapų verčių suma = sąmata ±0,5 €. Kiekvienam receptui: sluoksniai modelyje = sluoksniai recepte = kiekis; naujas testas `tests/statyb-receptai.js` visiems įkainiams, ne tik šiems. Įrodymas: 3 namai ranka, skirtumas ≤ 2 %.
**VIDUS – produktų kainos kataloge.** R48: kortelės kaina ir dydis = tai, kas pridedama = sąmatos pokytis (baseinas 8 × 4 m: kortelė 26 180–40 040 €, skydelis 22 880 €, namas +15 700 €; kubilas: kortelė 2 560–2 830 €, namas +8 010 €); R16 (pridėjus baseiną kitų kainos staiga krinta), R35 (terasa 1 625 ↔ 1 540 €), R49 (8 eilutės tuo pačiu pavadinimu „Lauko baseinas“). Testas: po 5 gaminius iš kiekvienos kategorijos – kortelė = skydelis = sąmatos pokytis ±1 €, arba kortelėje aiškiai parašyta, kas į kainą neįeina.
**ŽINIOS – kainų šaltiniai (po 1 darbo).** STATYBININKUI: betonas, smėlis, XPS 24 cm, blokeliai, pado darbai. VIDUI: baseinas 8 × 4 m su įranga ir darbais, kubilas, terasa. Po ≥ 3 Lietuvos šaltinius, data, vienetas, PVM, kas įeina; `docs/zinios/kainos-1230.json`. Tik faktai, tekstų nekopijuoti.
**KOKYBĖ:** golden sumų pokytis dėl kainos leidžiamas tik su šaltiniu ir įrašu; be jo – NEGALIMA.
**PRODUKTAS:** konfigūratoriaus pardavimo kainos, mokėjimo ir pasiūlymų su kaina nerašyti.
