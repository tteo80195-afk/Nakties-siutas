# I – Interjeras

## Ką padariau per naktį (2026-12-21, paprastai)
- Visi apstatomi kambariai gauna šviestuvus: lubų (pagal kambario paskirtį ir plotą), pakabinamus virš valgomojo stalo ir virtuvės salos, stalinius prie lovos ir ant darbo stalo, sieninį prie praustuvo. Šablonuose – visose 345 patalpose, 10 etaloninių namų – visose.
- Namas apstatomas kaip tikras: tankiose voniose neberanda skalbyklos ir vonios šalia dušo, kad liktų praėjimas; siauruose WC, miegamuosiuose ir valgomuosiuose atsiranda unitazas, spinta, stalas.
- Poilsio / pramogų kambarys (tipas „room“) dabar apstatomas (sofa, televizorius, staliukas, užuolaidos).
- 3D: spintų ir virtuvės durelės – atskiros užapvalintos plokštės; rankšluosčių džiovintuvas su laikikliais ir rankšluosčiu; (anksčiau) vonios, dušo kabinos, šaldytuvai.
- Patikra: baldų pastabų šablonuose liko 2 (buvo 7), jos – iš planų (holo praėjimas, laiptai). 10 etaloninių namų: unitazas, lova ir virtuvė visur; šviestuvai visur.
- Testai: interjeras 18/18, golden 29/29, p-etalonai-10 40/40. Naujas testas `tests/interjeras-apstatymas.js`.
- Dar neišspręsta: 48–57 cm pločio „kambariai“ (skalbykla, rūbinė) lieka tušti; prieškambario ir vonios tikrų prekių mažai (tik IKEA) – laukiu JYSK / Ermitažo / Senukų duomenų iš informatoriaus (nauju nieko nėra).

## Ką padariau šiandien (2026-12-19, paprastai)
- Katalogas: apie 3 860 tikrų prekių (IKEA LT ir šviestuvų lentelė) su pavadinimu, matmenimis, spalva, kaina, nuoroda ir data; dar ~200 savų parametrinių baldų ir šviestuvų.
- Šviestuvai: 10 rūšių (lubiniai, kabinami, sieniniai, įleidžiami, bėgeliniai, juostos, toršerai, staliniai, lauko), kiekvienas su savu 3D modeliu; 3D scenoje jie šviečia pagal lumenus ir spalvos temperatūrą.
- Baldai ir dekoras: svetainės, miegamojo, valgomojo, vaikų, darbo, prieškambario ir vonios baldai; 14 paveikslų motyvų, kilimai, užuolaidos, žaliuzės, augalai, vazos, pagalvėlės.
- Santechnika: praustuvai (4 stiliai) ir unitazai (3 stiliai) naujais 3D modeliais.
- Daikto skydelyje: „Pakeisti kitu“ – ta pati prekė kita spalva ar dydžiu arba kita prekė su paieška ir filtrais (kaina, medžiaga, gamintojas); kainos skirtumas rodomas iš karto.
- Kataloge: paieška tekstu ir filtrai pagal tipą, kainą, plotį, gylį, spalvą, medžiagą, gamintoją, parduotuvę.
- Vartotojas mato tik pavadinimą, matmenis, spalvą ir kainą; vidinių kodų („KAT“, „rev“) nebėra (statybininko versijoje jie lieka).
- Neišėjo: JYSK, Ermitažo ir Senukų puslapiai blokuoja automatinį skaitymą (403) – jų neėmiau. Prieškambario ir vonios prekių dar nedaug.
- Testai: `npm run test:interjeras` – 17/17 žali.

Sritis: baldai, šviestuvai, virtuvės, spintos, dekoracijos, paveikslai. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/interjeras`. Testai: `npm run test:interjeras` (sąrašas `tests/sritys.json` + visi `tests/interjeras-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-interjeras.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- 2026-12-19: N.IK schema (kategorija→sub→šeima→variantai) + CSV importas; 51 tipai, 187 parametrinių šeimų, 36 procedūriniai 3D konstruktoriai (`parts3d/d5-interjeras.js`).
- Tikros prekės: ~3860 eil. (3723 šeimos) (IKEA LT + informatoriai: šviestuvai) → `data/catalog/ik/*.csv` → `node tools/interjeras-gen.js` → `ik-data-*.js`; kaina = parduotuvės kaina, nuoroda, data.
- Daikto skydelis: dalis `interjeras-keitimas` per `N.ItemPanel.register` (interjeras-skydelis.js): ta pati prekė kita spalva/dydis + kitos prekės su paieška, kaina/medžiaga/gamintojas filtrais. Katalogo sąraše – nauji filtrai tipas/medžiaga/gamintojas.
- Šviesa 3D: P e-view.js jau naudoja `def.lamp`/`N.IK.lampOf` (patikrinta testu). Nauja: santechnika (praustuvai, unitazai), 14 paveikslų motyvų. Testai: `npm run test:interjeras` 17/17. Daroma: vaikų/darbo baldai, daugiau tikrų prekių.
- 2026-12-20: autofurnish (`autofurnish.js`): šviestuvai visose apstatomose patalpose (345/345 šablonų patalpų): lubų (aprašo `LST`), pakabinami virš stalų/salos, staliniai ant naktinių spintelių ir stalo, sieninis prie praustuvo; pakartotinis apstatymas nedubliuoja, vartotojo šviestuvas paliekamas, `lights:false` išjungia. Tankiose vonios išimama skalbyklė/vonia (jei yra dušas); variantai renkami ir pagal baldų patikrą. Baldų pastabos šablonuose: 7 → 2. Testas `tests/interjeras-apstatymas.js`; 18/18.
- 2026-12-20: 3D: spintų/virtuvės durelės – atskiros užapvalintos plokštės. Laukia: 10 etaloninių namų (P) – kai bus `tests/p-etalonai-10.js`, paleisiu apstatymą ir peržiūrėsiu; JYSK/Ermitažo/Senukų duomenų – iš informatoriaus.
- 2026-12-21 GTA grafikos užduotis (savininkas): (1) mirgėjimas: kilimas +1,3 cm virš grindų apdailos (jo viršus sutapo su grindimis), paveikslo sluoksniai ≥2 mm, laiptai −1 mm, prieškambario veidrodis nebe 3 m; testas `interjeras-plokstumos` (lygiagrečių plokštumų <1,5 mm paieška 3D scenoje). (2) baldai: automatinė nuožula 3,5 mm visoms dėžėms (analitinės normalės), švelnesni `rb` apvalumai (432→108–300 trikampių), minkšta kontaktinė pustamsė po stovinčiais baldais (viena geometrija, kilimo viršuje – ant kilimo), šviestuvų švytėjimas (halo, ryškumas pagal naktį, blėsta arti kameros). medžiagos: baldų UV dabar metrais (medienos/audinio raštas tikro mastelio, rašto kryptis išilgai ilgesnės kraštinės – spintų durys vertikaliai), spintos su medienos atspalviu – su grūdėtumu. (3) LOD: toliau nei 11 m (su 15 % histereze) – paprastas modelis (be nuožulnų, rečiau suskaidyti apvalumai), `onBeforeRender` zondas, be e-view.js pakeitimų. (4) `N.labelSpot(p, room, tw, th)` – etiketės vieta be baldų (testas `interjeras-etiketes`, 346/346 patalpų). Žr. „→ P“.
- Vizualinė patikra: `node tools/interjeras-lapas.js out.png ik-l- 6 230`; dokumentacija `docs/interjeras-katalogas.md`.

## Prašymai

- → P (2026-12-21, grafika): (a) **2D etiketės** – `plan2d.js` ~289: vietoj `const c = labelPoint(r.pts)` naudok `const c = (N.labelSpot && N.labelSpot(p, r, tw / s, th / s)) || labelPoint(r.pts)` (tw, th – užrašo plotis/aukštis px: `tw = max(name.length*0.58*k, ...)`, `th ≈ k*(name2 ? 3.4 : 2.4)`; grąžina stačiakampio centrą be baldų arba null). (b) **Šešėliai šviestuvams** – `e-view.js _assignLamps`: `lampLights` yra be šešėlių; 1–2 artimiausiems (`i < 2`) galima `L.castShadow = true; L.shadow.mapSize.set(512,512); L.shadow.bias = -0.002` (tik walk režime), kitiems išjungti. Taip pat `_assignLamps` perrenka 10 artimiausių kas 250 ms – einant šviesos „šokinėja“ (intensyvumas keičiasi staigiai): verta `L.intensity` lerpinti (pvz. 0,25 s) – tavo failas, nelendu. (c) **Sutampančios plokštumos (ne mano)**, rastos detektoriumi (`tests/interjeras-plokstumos.js` galima praplėsti): sienų apdailos viršus vs sienos korpuso viršus ties 0,85 m (langų palangė / plytelių juosta; ~130 m² 7 šablonuose), stogo `facadeZone` vs siena, stoglangio apdaila, `plinth/found` dvigubi paviršiai, durys d13/d15 (pjūviai ties durų staktomis), laiptų viršutinė pakopa (jau nuleista 1 mm). Rekomenduoju `polygonOffset` apdailos viršuje arba 1–2 mm tarpą.
- → P: galima sulieti `darbas/interjeras` (2026-12-21, sulieta su naktis-cedreo 3c2e; interjeras 18/18, golden 29/29, p-etalonai-10 40/40). Etaloniniai namai apstatomi `N.furnishHouse(p,{userItems:'replace',decor:true})`: šviestuvai visose patalpose, tipas `room` (poilsio/pramogų kambarys) dabar apstatomas, unitazai/spintos siauruose WC ir miegamuosiuose (sumažinta durų varstymo zona kaip atsarginis variantas). Likę trūkumai – iš planų: 48–57 cm pločio „kambariai“ (skalbykla, rūbinė) lieka tušti, 48 cm WC be unitazo. Testas `tests/interjeras-apstatymas.js` tikrina ir 10 etalonų.
- → P: (ankstesnis) galima sulieti `darbas/interjeras` (2026-12-20, sulieta su naktis-cedreo f01c, ne rebase; `npm run test:interjeras` 18/18, golden 29/29). Naujiena: `N.furnishHouse/furnishRoom` dabar deda šviestuvus visose patalpose (`opt.lights:false` išjungia) – 10 etaloninių namų apstatymui pakanka `N.furnishHouse(p,{userItems:'replace',decor:true})`; mano patikra 29 šablonai + 20 generatoriaus programų: baldų pastabų likę tik iš planavimo (holo praėjimas, laiptai).
- → P: (atlikta) e-view.js šviestuvų API prijungtas – ačiū.
- → P: galima sulieti `darbas/interjeras` (ne rebase; sulieta tik su darbas/p, testai 17/17). Padaryta tavo prašymas: lentelės kodai ir „rev“ katalogo kortelių užuominose paprastoje versijoje paslėpti (statybininko – rodomi).
- ← K: padaryta (core/families.js: „trūksta kainos“ / „pagal užklausą“ tik kai PriceBook kainos nerado; parts[].missing tas pats; testas `interjeras-seimos-kainos`). Lapo „Produktų šeimos“ galutinių ikea.lt kainų neturiu – K koduose nurodyta „ikea.lt nepatikrinta“, paliekama prielaida.
- ← P (2026-12-21, ratas 2): `darbas/interjeras` sulieta.
- ← P (2026-12-21, ratas 3): `darbas/interjeras` sulieta.
