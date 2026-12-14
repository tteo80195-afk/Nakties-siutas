# Katalogo grafika (KatGfx)

Prekių vaizdai kataloge kuriami **procedūriškai iš prekės parametrų** – be nuotraukų ir trečiųjų šalių išteklių. Tas pats ID ir tie patys parametrai visada duoda tą patį vaizdą.

| Failas | Paskirtis |
|---|---|
| `app/js/katgfx/core.js` | Branduolys: CSV / JSON normalizavimas, NCS → HEX, deterministinis `rng` pagal ID, LRU talpykla, tinginė eilė, generatorių registras, atsarginis generatorius |
| `app/js/katgfx/draw.js` | Bendri piešimo įrankiai `K.R` (triukšmas, mediena, gradientai, šešėliai, `matClass`) |
| `app/js/katgfx/tiles.js`, `lights-art.js`, `paint-templates.js` | Kategorijų generatoriai (jei failo nėra – piešia atsarginis generatorius) |
| `app/js/katgfx/grid.js` | Peržiūros puslapio logika: virtualus tinklelis, filtrai, detali kortelė, 100 000 bandomųjų prekių |
| `app/katalogas-grafika.html` | Peržiūros puslapis |
| `data/katalogas/pavyzdys.csv` | Pavyzdinis rinkinys: 203 prekės, visos 11 kategorijų |
| `tests/katgfx-katalogas.js` | Playwright testas (rinkinys, miniatiūros, 100k greitis, LOD, talpykla, determinizmas) |

Pavyzdinio rinkinio gamintojai („Gamintojas Plyta“ …) ir parduotuvės („Parduotuvė A“ … „E“) – **išgalvoti bendriniai pavadinimai**, nuorodos – tik `https://example.com/…`. Kainos – realistiški Lietuvos rinkos intervalai (2026-12), bet ne konkrečių prekių kainos.

## CSV formatas

- Koduotė **UTF-8**, skirtukas **kabliataškis** `;` (atpažįstami ir tab bei kablelis – pagal pirmąją eilutę).
- Pirmoji eilutė – antraštė (atpažįstama, jei pirmas stulpelis turi „ID“, o kainos stulpelis neprasideda skaičiumi).
- Laukas su skirtuku ar kabute rašomas kabutėse `"…"`, kabutė viduje – `""`.
- Dešimtainis skyriklis – kablelis arba taškas (`24,90` = `24.90`).

```
ID;kategorija;subkategorija;pavadinimas;gamintojas;parduotuvė;kaina €;vnt.;matmenys mm;spalva HEX/NCS;medžiaga/paviršius;nuoroda;data
PLY-001;Plytelės;grindų plytelės;Akmens masės plytelė „Pilkas betonas“ 60×60;Gamintojas Plyta;Parduotuvė A;24,90;m²;600×600×10;#9a9a96;akmens masė, matinė, R10, siūlė 2 mm pilka;https://example.com/katalogas/ply-001;2026-12-14
```

| Stulpelis | Laukas | Prasmė |
|---|---|---|
| ID | `id` | Unikalus prekės kodas. **Sėkla** visam atsitiktinumui vaizde – keičiant ID keičiasi raštas (pvz. plytelių atspalvių išdėstymas) |
| kategorija | `cat` | Viena iš 11: Plytelės, Dažai, Šviestuvai, Paveikslai, Santechnika, Grindys, Durys, Baldai, Tekstilė, Dekoras, Sodas (tinka ir EN / be diakritikų, žr. `K.CATS` aliasus). Nepažinta → Dekoras |
| subkategorija | `sub` | Laisvas tekstas lietuviškai (mažosiomis). Pagal raktažodžius generatorius parenka formą / raštą |
| pavadinimas | `name` | Rodomas kortelėje; paieška. Gali papildomai nurodyti raštą, šviesos temperatūrą ir kampą |
| gamintojas, parduotuvė | `maker`, `shop` | Rodoma ir ieškoma (gamintojas) |
| kaina € | `price` | Skaičius su PVM; filtras ir rūšiavimas |
| vnt. | `unit` | Kainos vienetas: `m²`, `vnt.`, `kompl.`, `indas 2,7 l`, `ritė 5 m` |
| matmenys mm | `dims` → `{w, h, d, round}` | Plotis × aukštis (ilgis) × gylis (storis), mm. `Ø` – apvalus (`Ø400×250` – skersmuo 400, aukštis 250). Plytelėms / grindims – plytelės ar lentos dydis (proporcijos ir mastelis rašte) |
| spalva HEX/NCS | `color` → `hex` | `#rrggbb`, NCS (`S 2030-Y90R`, `S 0500-N`) arba spalvos pavadinimas („ąžuolas“, „chromas“). Kelios spalvos – per `/` (`#1d1d1f / #f4f4f1` – šachmatai, ornamentai): `hex` – pirmoji, kitas generatorius gali skaityti iš `color`. Pirmenybė: HEX → NCS → pavadinimas → stabili spalva pagal ID |
| medžiaga/paviršius | `material` | Medžiaga, paviršius, siūlė ir pan., mažosiomis. `K.R.matClass()` → `matt / gloss / satin / wood / metal / stone / fabric / glass / concrete` |
| nuoroda | `url` | Prekė parduotuvėje (kortelės mygtukas „Parduotuvėje“; rodomas tik `http(s)://`) |
| data | `date` | Kada kaina / duomenys patikrinti (`2026-12-14`) |

## Kaip generatorius atpažįsta tipą

Kategorijos generatorius (`N.KatGfx.register(cat, { thumb, detail })`) skaito **subkategoriją, pavadinimą ir medžiagą** – raktažodžiais, mažosiomis, su diakritikais ir be jų. Nepažinus – piešiama protinga numatytoji forma (atsarginis generatorius: spalvotas stačiakampis pagal matmenų proporcijas).

| Kategorija | Raktažodžiai (pavyzdžiai iš `pavyzdys.csv`) |
|---|---|
| Plytelės – raštas | `eglutė` (klojimas eglute), `pusplytė` (perslinkta ½), `šachmatai` (dvi spalvos per `/`), `šešiakampės` / `šešiakampis`, `mozaika` (+ `mozaika 25×25`, `apskritimai Ø20`), `metro`, `teraco`, `dekoratyvinės` / `raštas` / `ornamentas`, `lauko`, `laiptų`; kitaip – tiesus klojimas pagal `dims` |
| Plytelės – paviršius ir siūlė | `matinė`, `blizgi`, `pusiau matinė`, `poliruota`, `struktūrinė`, `R10/R11`; siūlė – `siūlė 2 mm pilka` (plotis mm ir spalvos žodis) medžiagos stulpelyje |
| Dažai | Spalva iš HEX / NCS; blizgumas – `visiškai matiniai`, `matiniai`, `pusiau matiniai`, `blizgūs`, `šilko`; tipas – `sienų`, `lubų`, `fasado`, `medžio`, `drėgnų`, `dekoratyvinis tinkas`, `mikrocementas`, `gruntas` |
| Šviestuvai – tipas | `pakabinamas`, `lubinis`, `sieninis`, `stalinis`, `toršeras`, `įleidžiamas`, `bėgelinis`, `led juosta`, `paveikslų`, `lauko` |
| Šviestuvai – šviesa | Spalvinė temperatūra `(\d{4})\s?K` (2700 K – šilta, 3000 K, 4000 K – neutrali, 6500 K – šalta) ir spindulio kampas `(\d+)\s?°` (24° siauras … 360° visomis kryptimis) ieškomi pavadinime ir medžiagoje (`aliuminis, baltas matinis · 3000 K · 36°`); `IP44` ir pan. – drėgmės klasė |
| Paveikslai | `abstrakcija`, `peizažas`, `plakatas`, `fotografija`, `grafika`, `triptikas`, `geometrija`, `botanika`; rėmas iš medžiagos (`juodas rėmas`, `ąžuolo rėmas`, `be rėmo`, `paspartu`) |
| Grindys | `laminatas`, `parketlentė`, `eglutė` (ir `prancūziška eglutė`), `vinilinė`, `masyvas`, `kiliminė`, `linoleumas`, `mikrocementas`, `kamštinė`; lentos dydis iš `dims` |
| Kitos | Santechnika, durys, baldai, tekstilė, dekoras, sodas – pagal subkategoriją (`unitazas`, `praustuvas`, `vonia`, `sofa`, `kėdė`, `kilimas`, `vaza` …) ir matmenų proporcijas |

Deterministiškumas: visas atsitiktinumas – tik per `R.rng()` (pradedamas nuo `it.id`) arba `K.rng(it.id + '…')`. Testas tikrina, kad perkrovus tas pats ID duoda tą patį pikselių maišos kodą.

## LOD ir talpykla

- **Miniatiūra** (`K.thumb(it, 128)`) – 2D canvas, sinchroniškai, ≤ 4 ms vidutiniškai. Rezultatas (ImageBitmap arba canvas) saugomas `K.cache` (LRU, `K.cache.max` = 2000; raktas – ID + dydis + spalva + matmenys + medžiaga + subkategorija, todėl pakeitus parametrą vaizdas perkuriamas).
- **Tinginė eilė** `K.queue.push(it, size, cb)` – miniatiūros kuriamos porcijomis laisvu laiku (`requestIdleCallback`, ≤ ~6 ms kadre); grąžina atšaukimo funkciją.
- **Tinklelio LOD** (`grid.js`):
  - LOD 0 – spalvų blokas (`hex` stačiakampis) – piešiamas iškart, kai langelis gauna prekę, ir visą laiką, kol ritinama greitai (> 1,6 px/ms); eilė tada išvaloma;
  - LOD 1 – pilna miniatiūra: sustojus (120 ms be ritinimo) matomi langeliai užsako miniatiūras per eilę (pirmiausia matomi, po to buferio eilutės); jei miniatiūra jau talpykloje – nupiešiama iškart;
  - LOD 2 – `detail(host, it, R)` (didesnė peržiūra, PBR tekstūros ar 3D) – tik detalioje kortelėje; jei generatorius jos neturi – 384 px miniatiūra. Uždarant kviečiamas `dispose()`.
- Virtualizacija: DOM'e tik matomos eilutės + po 2 buferio eilutes iš abiejų pusių (1440×900 ekrane ~54 langeliai); langeliai su savo canvas pernaudojami (`indeksas i → pool[i % pool.length]`).
- Statistika (apačioje): talpyklos dydis / max, pataikymai / nepataikymai, eilės ilgis, langelių skaičius DOM'e. Programiškai – `N.KatGfx.grid.stats()`.

## Peržiūros puslapis

`app/katalogas-grafika.html` – atidaryti per HTTP serverį, kurio šaknis – repozitorija (pvz. `npx http-server .` → `/app/katalogas-grafika.html`), nes pavyzdys įkeliamas `fetch('../data/katalogas/pavyzdys.csv')`. Atidarius per `file://` – pavyzdys neįsikels, bet galima „Įkelti CSV“.

- **Įkelti CSV** – vietinis failas (formatas aukščiau), apdorojamas tik naršyklėje.
- **Sugeneruoti 100 000 bandomųjų prekių** – iš įkelto rinkinio variacijų (spalvos poslinkis, kaina ×0,6…1,5, serijos pavadinimas „… · Aura 3“); ID `T000001…T100000`; deterministiška.
- Filtrai: paieška (pavadinimas + gamintojas, be diakritikų, visi žodžiai), kategorija, subkategorija, kainos intervalas, spalvos artumas („redmean“ RGB atstumas su slankikliu), rūšiavimas (kaina ↑ / ↓, pavadinimas).
- API: `N.KatGfx.grid.load(items)`, `.generate(n)`, `.set({ cat, sub, pmin, pmax, q, colorOn, color, dist, sort })`, `.view`, `.open(it)`, `.close()`, `.stats()`, `.timing`.

## Kaip importuoti 100 000+ prekių

1. Eksportuoti tiekėjų duomenis į šį CSV formatą (UTF-8, `;`). Vienas failas 100 000 eilučių ≈ 20–25 MB – `K.parseCSV` jį apdoroja per ~1 s; didesniems – skaidyti į kelis failus po ≤ 100 000 ir jungti (`grid.load(a.concat(b))`).
2. Būtini laukai: `ID` (unikalus, stabilus – nuo jo priklauso vaizdas), `kategorija`, `kaina €`. Vaizdui svarbiausi – `subkategorija`, `matmenys mm`, `spalva HEX/NCS`, `medžiaga/paviršius`; tušti laukai nekelia klaidų (numatytoji forma, spalva pagal ID).
3. Normalizavimas (`K.normalize`) vyksta vieną kartą įkeliant; paieškos raktas (`_s`, be diakritikų) ir RGB komponentės paskaičiuojami tada pat, todėl filtravimas 100 000 prekių – ~10 ms (testas: ≤ 300 ms).
4. Miniatiūros kuriamos tik matomoms prekėms ir laikomos LRU talpykloje – atminties sąnaudos nepriklauso nuo katalogo dydžio (≤ `K.cache.max` × 64 KB).
5. Labai dideliems katalogams (≥ 1 mln.) – skaidyti pagal kategoriją ir įkelti pagal poreikį; ID formatas laisvas, bet turi išlikti tas pats tarp atnaujinimų, kad vaizdai nesikeistų.

## Testas

```
node tests/katgfx-katalogas.js
```

Tikrina: 200 ± 20 eilučių, visos išsiparsuoja (ID, kategorija, HEX), visos miniatiūros be klaidų; 100 000 prekių generavimas ir filtravimas ≤ 300 ms, DOM'e < 400 langelių; ritinant į vidurį ir galą matomos miniatiūros ≤ 1,5 s, greitai ritinant – spalvų blokai; talpykla ≤ `K.cache.max`; determinizmas po perkrovimo. Įtrauktas į `tests/check.sh`.

## Būsena (2026-12-14 ~15:05 UTC)

Testai (`tests/check.sh`): branduolys 13/13, plytelės ir grindys 35/35, šviestuvai ir paveikslai 25/25, dažai ir šablonai 27/27,
katalogas 33/33 (100 000 prekių: generavimas ~150–180 ms, filtras ~20–30 ms, DOM 54 langeliai, miniatiūra ~2–3 ms), worker'iai 12/12
(ritinant 100 000 prekių – 0 ilgų užduočių pagrindinėje gijoje).

Vizualinė visų 203 pavyzdžio prekių peržiūra atlikta; ištaisyta 15 neatitikimų (praustuvas vs maišytuvas, virtuvinė plautuvė, chromas vs žalvaris,
vonios spintelė, dušo sistema, lentų siūlės, mikrocementas, kamštis, „akmens masė“ ≠ akmens imitacija, šešiakampės ir apvali mozaika,
matmenų tvarka W×H×D / W×D×H baldams, gultas, pergolė, terasos lentos, kubinis vazonas).

Žinomi likę vaizdo trūkumai (kitam etapui):
- PAV-012 „Triptikas 3×40×60“ – piešiama viena drobė, ne trys dalys.
- DEK-008 marmurinis padėklas – tamsiai pilkas ovalas.
- PLY-031 „Ornamentas“, PLY-032 „Geometrija“ – raštas nepiešiamas (vienspalvės plytelės).
- Carrara marmuro gyslos (PLY-003, 027) – per daug „labirintinės“.
- GRI-016 kiliminė danga – keista vertikali juosta kairėje.

Integracija į pagrindinę programą (katalogo kortelės, 3D) – nedaryta; sprendžia savininkas.

## 3D parametriniai generatoriai (2026-12-14 ~14:55 UTC)

Peržiūra: `app/katalogas-3d.html` (pavyzdys.csv + pavyzdys-3d.csv, 243 prekės; sukimas pele, ratukas, matmenų etiketės, params() lentelė).
Registras: `N.KatGfx.register3d(raktas, { label, params(it), build(it, THREE) })` – metrai, y aukštyn, pagrindas y = 0; tinklelyje lieka 2D miniatiūros.

| Failas | Kategorijos | Kas | Testas |
|---|---|---|---|
| `g3d-langai.js` | windows | PVC / medis / aliuminis / medis–aliuminis, profilio plotis, varčios ir skaidymas, atidarymo tipai (ženklai 2D), 2–3 stiklų paketai, palangės, stogo langai su nuolydžiu ir apskarda | `katgfx-3d-langai.js` 88/88 |
| `g3d-laiptai.js` | stairs, railings | tiesūs, L, U, sraigtiniai; n, h, b su 2h + b ∈ [600; 650] ir 150 ≤ h ≤ 190 mm (atitiktis ir priežastis); turėklai stiklas / strypai / mediniai, tarpas ≤ 100 mm, aukštis ≥ 900 (laiptai) / 1000 mm (aikštelės, balkonai) – prielaida, tikslinama | `katgfx-3d-laiptai.js` 34/34 |
| `g3d-dangos.js` | floor (3D), roofing | parketas: eglutė, ševronas, kvadratai, tiesus; 6 medžio rūšys (procedūrinė PBR), apdaila → šiurkštumas; stogų dangos: keraminės / betoninės čerpės, plieno moduliai, klotinė skarda (siūlių žingsnis), bituminės; kraigas, latakai, lietvamzdis | `katgfx-3d-dangos.js` 43/43 |
| `g3d-baldai.js` | furniture (3D) | sofos (moduliai, kampinė, su gulimuoju), lovos (čiužinys 1400/1600/1800), stalai, kėdės, spintos (durų sk.), komodos (stalčių sk.), lentynos | `katgfx-3d-baldai.js` 65/65 (su puslapiu) |

Ištaisyta po pirmos versijos: eglutės ir ševrono kraštai – lentelės klojamos su atsarga ir nukerpamos ties plokštumos kraštu (pjovimo plokštumos su šešėliais;
peržiūrai `renderer.localClippingEnabled = true`); tamsios bituminės čerpelės – storesni liežuvėliai, 12 mm tarpai, granulių tekstūra; tiesių laiptų sijos
nebeuždengia pakopų (viršutinė briauna per pakopų galinius apatinius kampus); U laiptų plotis matmenyse – bendras abiejų maršų (buvo 4,1 m vietoj 2,0 m).

Likę apribojimai: baldų matmenų tvarka (P×G×A ar P×A×G) parenkama pagal tipą (artimesnė įprastiems matmenims) – rinkėjams rekomenduojama
vienoda tvarka „plotis × gylis × aukštis“; baldų modelis ištempiamas iki tikslių išorinių matmenų (detalės gali šiek tiek išsikraipyti);
sraigtinių laiptų planas ~5 % mažesnis už Ø (pakopos neapeina pilno rato); 3D modeliai rodomi tik detalėje (tinklelyje – 2D miniatiūros).

## Savininko sprendimas (2026-12-14)

Savininkas patvirtino visas šiame dokumente ir ataskaitoje įvardytas prielaidas: turėklų aukščio ribos (900 mm laiptams, 1000 mm aikštelėms ir balkonams),
strypų tarpas ≤ 100 mm, laiptų taisyklė 2h + b ≈ 600–650 mm (h 150–190 mm), baldų matmenų tvarkos parinkimas pagal tipą ir rekomenduojama tvarka
renkamiems duomenims „plotis × gylis × aukštis“ (apvaliems – „Ø × aukštis“). Sulieti į naktis-cedreo ir integruoti į pagrindinę programą – savininkas spręs atskirai.
