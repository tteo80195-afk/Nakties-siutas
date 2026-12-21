# Viskas namuose

Bendras visų sesijų sąrašas: kategorija → tipas → variantai. Savininko reikalavimas – limito nėra: viskas, kas būna namuose, turi atsirasti produkte.

Būsena: **yra** – kataloge, ≥ 5 variantai, kaina, matosi 3D (tikrina `node tests/fable-viskas.js`); **iš dalies** – trūksta variantų, kainos ar 3D; **nėra** – programoje dar nėra.
Kainos – preliminarios (rinkos orientyras su darbais, 2026 m. gruodis); 3 lygiai: ekonominė / optimali / premium. Stulpelis „Taip pat programoje“ – kitų sričių įgyvendinimai pagal šį sąrašą ir kas buvo iki FABLE.
Kainyno kodas: „(K)“ – KAINOS sesijos įkainota pozicija `NAM-…-E/O/P` (`data/informatoriai/viskas-namuose.js`, sąmatoje su rinkos +10 %); kitur – esamas kainyno kodas × daugiklis iš orientacinės kainos (laukia K įkainojimo).
Sritys pasiima savo „nėra“ ir „iš dalies“ eilutes; naujas eilutes prideda į `tools/fable-saltinis.json` (FABLE) arba rašo prašymą `docs/komanda/fable.md`.

<!-- SUGENERUOTA: node tools/fable-gen.js – ranka neredaguoti -->


## Grindys

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Epoksidinės | Epoksidinės grindys – vienspalvės | `grindys-epoksidas-vienspalvis` | Šviesiai pilka, Grafitas, Balta, Smėlio, Mėlyna, Žalia, Antracitas | 33 / 46.2 / 88 €/m² | NAM-PAV-01-E/O/P (K) | APDAILA: N.MAT fb-grindys-epoksidas-vienspalvis-… (medžiagų sąraše); iki FABLE: fl-epoxy-grey, fl-epoxy-beige, ep-epoksidas – 2–3 spalvos, betono tekstūra | yra |
| Epoksidinės | Epoksidinės grindys – metalizuotos | `grindys-epoksidas-metalizuotas` | Perlo sidabras, Grafitas ir sidabras, Varis, Okeano mėlyna, Auksas ir juoda, Smaragdas | 75.9 / 120.12 / 176 €/m² | NAM-PAV-01-E/O/P × 2.3 / 2.6 / 2 (K) | APDAILA: N.MAT fb-grindys-epoksidas-metalizuotas-… (medžiagų sąraše) | yra |
| Epoksidinės | Epoksidinės grindys – su dribsniais | `grindys-epoksidas-dribsniai` | Pilka, juodi ir balti dribsniai, Smėlio, rudi dribsniai, Mėlyna, balti dribsniai, Grafitas, sidabro dribsniai, Balta, pilki dribsniai, Terakota, kreminiai dribsniai | 49.5 / 73.92 / 110 €/m² | NAM-PAV-01-E/O/P × 1.5 / 1.6 / 1.25 (K) | APDAILA: N.MAT fb-grindys-epoksidas-dribsniai-… (medžiagų sąraše) | yra |
| Mikrocementas | Mikrocemento grindys | `grindys-mikrocementas` | Šviesiai pilka, Šilta smėlio, Grafitas, Balta, Taupe, Antracitas | 49.5 / 93.5 / 148.5 €/m² | NAM-PAV-02-E/O/P (K) | APDAILA: N.MAT fb-grindys-mikrocementas-… (medžiagų sąraše); iki FABLE: fl-micro-light/grey/warm, mk-mikrocementas – betono tekstūra | yra |
| Betonas | Poliruotas betonas | `grindys-poliruotas-betonas` | Natūralus pilkas, Šviesus, Tamsus grafitas, Šiltas smėlio, Su atvertu užpildu, Juodas | 22 / 46.2 / 66 €/m² | NAM-PAV-03-E/O/P (K) | APDAILA: N.MAT fb-grindys-poliruotas-betonas-… (medžiagų sąraše) | yra |
| Teracas | Teraco (terrazzo) grindys | `grindys-teracas` | Balta su pilkais, Kreminė su terakota, Pilka su baltais, Juoda su baltais, Rožinė su žaliais, Žalia su kreminiais | 99 / 165 / 242 €/m² | NAM-PAV-04-E/O/P (K) | APDAILA: N.MAT fb-grindys-teracas-… (medžiagų sąraše); iki FABLE: tik teraco plytelės (fl-tile-terrazzo, pt-terrazzo), liejamo teraco nėra | yra |
| Kamštis | Kamštinės grindys | `grindys-kamstis` | Natūralus, Šviesus, Tamsus, Balintas, Pilkas, Juodas | 41.8 / 66 / 99 €/m² | NAM-PAV-05-E/O/P (K) | APDAILA: N.MAT fb-grindys-kamstis-… (medžiagų sąraše); iki FABLE: fl-cork + Egger kamštis – kilimo tekstūra | yra |
| Guminė danga | Guminė danga (sporto salė, garažas) | `grindys-gumine-danga` | Juoda, Juoda su pilkais taškais, Juoda su mėlynais taškais, Juoda su raudonais taškais, Pilka, Žalia | 23.1 / 38.5 / 66 €/m² | NAM-PAV-10-E/O/P (K) | APDAILA: N.MAT fb-grindys-gumine-danga-… (medžiagų sąraše); iki FABLE: fl-rubber, gm-guma – viena spalva | yra |
| Linoleumas | Natūralus linoleumas | `grindys-linoleumas` | Pilkas marmurinis, Smėlio, Mėlynas, Žalias, Terakota, Grafitas | 35.2 / 52.8 / 72.6 €/m² | NAM-PAV-08-E/O/P (K) | APDAILA: N.MAT fb-grindys-linoleumas-… (medžiagų sąraše) | yra |
| Kiliminė danga | Kiliminė danga | `grindys-kilimine-danga` | Šviesiai pilka, Smėlio, Grafitas, Tamsiai mėlyna, Tamsiai žalia, Vyno raudona | 23.1 / 48.4 / 79.2 €/m² | NAM-PAV-09-E/O/P (K) | APDAILA: N.MAT fb-grindys-kilimine-danga-… (medžiagų sąraše) | yra |
| Terasos danga | Terasinės lentos (WPC ar mediena) | `grindys-terasine-lenta` | Maumedis, Termo uosis, WPC pilka, WPC ruda, WPC antracitas, Tikmedis | 75.9 / 110 / 181.5 €/m² | NAM-PAV-11-E/O/P (K) | APDAILA: N.MAT fb-grindys-terasine-lenta-… (medžiagų sąraše); APLINKA: out-deck-fb… | yra |
| Akmens kilimas | Akmens kilimas (marmuro granulių danga) | `grindys-akmens-kilimas` | Smėlio, Šviesiai pilka, Baltas marmuras, Antracitas, Terakota, Rusva marga | 45 / 70 / 110 €/m² | GRI-08 × daugiklis | – | yra |
| Liejamos grindys | Liejamos poliuretaninės grindys | `grindys-poliuretanas` | Šviesiai pilka, Smėlio, Šalavijo žalia, Dangaus mėlyna, Pudros rožinė, Grafitas, Balta | 50 / 75 / 110 €/m² | GRI-08 × daugiklis | – | yra |
| Bambukas | Bambuko grindys | `grindys-bambukas` | Natūralus, Karamelinis, Tigrinis, Balintas, Espresso, Juodas | 40 / 60 / 90 €/m² | GRI-04 × daugiklis | – | yra |
| Parketas | Parketo mozaika | `grindys-parketo-mozaika` | Ąžuolas, Šviesus ąžuolas, Riešutas, Rūkytas ąžuolas, Uosis, Vyšnia, Bukas | 55 / 85 / 130 €/m² | GRI-04 × daugiklis | – | yra |
| Parketas | Meniškas (rūmų) parketas | `grindys-meniskas-parketas` | Ąžuolas su riešutu, Šviesus ąžuolas su rūkytu, Riešutas su klevu, Vyšnia su venge, Uosis su ąžuolu, Rūkytas ąžuolas su auksiniu | 120 / 190 / 320 €/m² | GRI-08 × daugiklis | – | yra |
| Masyvas | Masyvo lentos | `grindys-masyvo-lentos` | Ąžuolas natūralus, Ąžuolas balintas, Ąžuolas rūkytas, Uosis, Maumedis, Pušis, Riešutas, Tikmedis, Termo uosis, Juodas ąžuolas | 60 / 95 / 150 €/m² | GRI-04 × daugiklis | – | yra |
| Terasos danga | Terasinės termomedienos lentos | `grindys-terasa-termomediena` | Termo uosis, Termo pušis, Termo eglė, Termo drebulė, Termo ąžuolas, Termo beržas, Termo radiata, Termo uosis tamsus, Termo pušis pilkėjanti, Termo bambukas | 70 / 105 / 160 €/m² | APL-06 × daugiklis | – | yra |

## Sienos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Dekoratyvinis tinkas | Venecijietiškas dekoratyvinis tinkas | `sienos-dekoratyvinis-tinkas` | Dramblio kaulo, Šiltai pilka, Terakota, Alyvuogių, Mėlynai pilka, Grafitas | 38.5 / 60.5 / 110 €/m² | NAM-PAV-06-E/O/P (K) | APDAILA: N.MAT fb-sienos-dekoratyvinis-tinkas-… (medžiagų sąraše) | yra |
| Mikrocementas | Mikrocementas sienoms | `sienos-mikrocementas` | Šviesiai pilka, Smėlio, Grafitas, Balta, Taupe, Žalsva | 44.55 / 84.15 / 133.65 €/m² | NAM-PAV-02-E/O/P × 0.9 (K) | APDAILA: N.MAT fb-sienos-mikrocementas-… (medžiagų sąraše); iki FABLE: micro-wall – viena spalva | yra |
| Betonas | Betono imitacija (loft) | `sienos-betono-imitacija` | Šviesus betonas, Natūralus, Tamsus, Šiltas, Su klojinio žymėmis, Antracitas | 30.8 / 55 / 99 €/m² | NAM-PAV-12-E/O/P (K) | APDAILA: N.MAT fb-sienos-betono-imitacija-… (medžiagų sąraše) | yra |
| Medžio apdaila | Akustinės medinės lentjuostės | `sienos-lentjuostes` | Ąžuolas, Riešutas, Šviesus uosis, Juodas ąžuolas, Pilkas ąžuolas, Balintas ąžuolas | 47.3 / 90.2 / 137.5 €/m² | NAM-PAV-13-E/O/P (K) | APDAILA: N.MAT fb-sienos-lentjuostes-… (medžiagų sąraše) | yra |
| Plytos | Klinkerio ir plytų apdaila | `sienos-plytu-apdaila` | Raudonos plytos, Baltos plytos, Pilkos plytos, Senovinės margos, Juodos plytos, Smėlio plytos | 41.8 / 60.5 / 88 €/m² | NAM-PAV-14-E/O/P (K) | APDAILA: N.MAT fb-sienos-plytu-apdaila-… (medžiagų sąraše) | yra |
| 3D plokštės | 3D gipso plokštės | `sienos-3d-gipsas` | Balta, Šviesiai pilka, Smėlio, Grafitas, Tamsiai mėlyna, Šalavijo žalia | 49.5 / 60.5 / 78.1 €/m² | NAM-PAV-15-E/O/P (K) | APDAILA: N.MAT fb-sienos-3d-gipsas-… (medžiagų sąraše) | yra |
| Akmuo | Akmens lukštas (lankstus akmuo) | `sienos-lankstus-akmuo` | Pilkas skalūnas, Rūdžių skalūnas, Smiltainis, Juodas skalūnas, Baltas kvarcitas, Žalias skalūnas | 53.9 / 90.2 / 119.9 €/m² | NAM-PAV-16-E/O/P (K) | APDAILA: N.MAT fb-sienos-lankstus-akmuo-… (medžiagų sąraše) | yra |
| Minkšta apdaila | Minkštos sienų plokštės (aksomas, oda) | `sienos-minkstos-plokstes` | Pilkas aksomas, Smaragdo aksomas, Tamsiai mėlynas aksomas, Smėlio oda, Konjako oda, Pudros rožinė | 60.5 / 104.5 / 192.5 €/m² | NAM-PAV-17-E/O/P (K) | APDAILA: N.MAT fb-sienos-minkstos-plokstes-… (medžiagų sąraše) | yra |
| Žalia siena | Stabilizuotų samanų siena | `sienos-samanos` | Miško žalia, Šviesiai žalia, Tamsiai žalia, Alyvuogių, Rudeninė, Pilkai žalia | 165 / 352 / 605 €/m² | NAM-PAV-18-E/O/P (K) | APDAILA: N.MAT fb-sienos-samanos-… (medžiagų sąraše) | yra |
| Dažai | Specialūs dažai (magnetiniai, kreidiniai, plaunami) | `sienos-specialus-dazai` | Kreidinė juoda, Kreidinė žalia, Magnetinė pilka, Rašoma balta, Vaikų kambario geltona, Vaikų kambario mėtinė | 15.4 / 26.4 / 44 €/m² | NAM-PAV-19-E/O/P (K) | APDAILA: N.MAT fb-sienos-specialus-dazai-… (medžiagų sąraše) | yra |
| Stiklas ir veidrodis | Veidrodinė siena | `sienos-veidrodis` | Sidabrinis, Bronzinis, Grafitinis, Sendintas, Rožinio aukso, Mėlynas | 80 / 130 / 220 €/m² | SAP-04 × daugiklis | – | yra |
| Metalas | Metalo plokštės (varis, žalvaris, plienas) | `sienos-metalo-plokstes` | Varis, Žalvaris, Nerūdijantis plienas, Corten plienas, Juodas plienas, Cinkas | 90 / 150 / 250 €/m² | SAP-04 × daugiklis | – | yra |
| Kamštis | Kamštinė sienų danga | `sienos-kamstis` | Natūralus, Šviesus, Tamsus, Balintas, Pilkas, Juodas | 35 / 55 / 90 €/m² | SAP-05 × daugiklis | – | yra |
| Stiklas ir veidrodis | Dažyto stiklo plokštės (virtuvei, voniai) | `sienos-stiklo-plokstes` | Balta, Juoda, Smaragdinė, Tamsiai mėlyna, Pilka, Raudona, Mėtinė | 90 / 140 / 200 €/m² | SAP-04 × daugiklis | – | yra |
| Medžio apdaila | Medinės dailylentės | `sienos-dailylentes` | Pušis, Balinta, Ąžuolas, Pilka, Termo mediena, Juoda | 30 / 50 / 85 €/m² | SAP-04 × daugiklis | – | yra |
| Stiklas ir veidrodis | Stiklo blokelių siena | `sienos-stiklo-blokeliai` | Skaidrūs, Matiniai balti, Žalsvi, Mėlyni, Gintaro, Dūminiai pilki, Rožiniai | 120 / 180 / 260 €/m² | SAP-04 × daugiklis | – | yra |
| Tapetai | Fototapetai | `sienos-fototapetai` | Kalnai auštant, Kalnai rūke, Miškas rūke, Rudeninis miškas, Miestas naktį, Miestas saulėlydyje, Jūros bangos, Smėlio kopos, Tropikų lapai, Tamsūs lapai, Geometrija pastelinė, Geometrija juoda ir auksas, Dangus su debesimis | 30 / 55 / 95 €/m² | SAP-03 × daugiklis | – | yra |
| Dekoratyvinis tinkas | Travertino tinkas | `sienos-travertino-tinkas` | Dramblio kaulo, Smėlio, Romos klasika, Riešuto, Sidabrinis, Pilkas, Baltas, Rožinis, Auksinis, Grafitas | 45 / 75 / 120 €/m² | SAP-05 × daugiklis | – | yra |

## Lubos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Įtempiamos | Įtempiamos lubos | `lubos-itempiamos` | Matinė balta, Satino balta, Blizgi balta, Blizgi juoda, Matinė pilka, Matinė smėlio | 16.5 / 28.6 / 55 €/m² | NAM-LUB-01-E/O/P (K) | APDAILA: N.MAT fb-lubos-itempiamos-… (medžiagų sąraše) | yra |
| Medžio apdaila | Medinių lentjuosčių lubos | `lubos-lentjuostes` | Ąžuolas, Riešutas, Šviesus uosis, Juodas ąžuolas, Kedras, Balintas ąžuolas | 55 / 96.8 / 148.5 €/m² | NAM-LUB-02-E/O/P (K) | APDAILA: N.MAT fb-lubos-lentjuostes-… (medžiagų sąraše) | yra |
| Akustinės | Akustinės lubų plokštės | `lubos-akustines` | Balta, Šviesiai pilka, Grafitas, Juoda, Smėlio, Tamsiai mėlyna | 19.8 / 33 / 60.5 €/m² | NAM-LUB-03-E/O/P (K) | APDAILA: N.MAT fb-lubos-akustines-… (medžiagų sąraše) | yra |
| Kasetinės | Kasetinės (kesoninės) lubos | `lubos-kasetines` | Balta, Dramblio kaulo, Ąžuolas, Riešutas, Pilka, Juoda | 20.9 / 60.5 / 110 €/m² | NAM-LUB-04-E/O/P (K) | APDAILA: N.MAT fb-lubos-kasetines-… (medžiagų sąraše) | yra |
| Betonas | Atviras betonas (lakuotas) | `lubos-atviras-betonas` | Natūralus, Šviesus, Tamsus, Šiltas, Su klojinio žymėmis, Balintas | 11 / 22 / 36.3 €/m² | NAM-LUB-05-E/O/P (K) | APDAILA: N.MAT fb-lubos-atviras-betonas-… (medžiagų sąraše) | yra |
| Sijos | Dekoratyvinės medinės sijos | `lubos-dekoratyvines-sijos` | Ąžuolas, Sendintas ąžuolas, Riešutas, Balinta pušis, Juoda, Pilka | 33 / 55 / 121 €/m² | NAM-LUB-06-E/O/P (K) | APDAILA: N.MAT fb-lubos-dekoratyvines-sijos-… (medžiagų sąraše) | yra |
| Šviesos lubos | Žvaigždėtas dangus (šviesolaidžiai) | `lubos-zvaigzdetas-dangus` | Juodas, baltos žvaigždės, Tamsiai mėlynas, Violetinis, Grafitas, šiltos žvaigždės, Paukščių takas, Juodas, auksinės žvaigždės | 120 / 200 / 350 €/m² | LUB-01 × daugiklis | – | yra |
| Blizgios | Veidrodinės lubos | `lubos-veidrodines` | Sidabrinės, Bronzinės, Grafitinės, Juodos, Auksinės, Šampano | 60 / 95 / 150 €/m² | LUB-01 × daugiklis | – | yra |

## SPA ir poilsis

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Pirtis | Suomiška sauna | `sauna-suomiska` | Eglė, Alksnis, Drebulė, Termo drebulė, Kedras, Juodas termo medis | 4400 / 9900 / 16500 €/vnt. | NAM-SAU-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…); iki FABLE: tik gultai ir krosnelė (sauna-bench, sauna-stove), kabinos nėra | yra |
| Pirtis | Infraraudonųjų spindulių sauna | `sauna-infraraudonuju` | Eglė, Alksnis, Drebulė, Termo drebulė, Kedras, Juodas termo medis | 1650 / 3850 / 6930 €/vnt. | NAM-SAU-03-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…); iki FABLE: sauna-ir – be spalvų | yra |
| Pirtis | Garinė pirtis (hamamas) | `pirtis-garine` | Balta mozaika, Smėlio mozaika, Mėlyna mozaika, Smaragdo mozaika, Grafito mozaika, Aukso mozaika | 3300 / 8250 / 15400 €/vnt. | NAM-SAU-04-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| SPA | Sūkurinė vonia (džakuzi) | `spa-sukurine-vonia` | Balta, pilkas apvadas, Perlo, rudas apvadas, Grafitas, juodas apvadas, Mėlynas marmuras, Balta, medžio apvadas, Smėlio, antracito apvadas | 1925 / 5500 / 11220 €/vnt. | NAM-DZA-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| SPA | Lauko kubilas | `kubilas-lauko` | Eglė, Termo mediena, Maumedis, Juoda WPC, Pilka WPC, Raudonasis kedras | 1650 / 2530 / 4950 €/vnt. | NAM-KUB-01-E/O/P (K) | APLINKA: sk-kubilas (sklype); iki FABLE: hot-tub – 3 spalvos | yra |
| Baseinas | Lauko baseinas | `baseinas-lauko` | Žydra danga, Balta danga, Smėlio danga, Pilka danga, Tamsiai mėlyna mozaika, Juoda (veidrodinis) | 12320 / 22880 / 38720 €/vnt. | NAM-BAS-01-E/O/P × 32 (K) | APLINKA: sk-baseinas (sklype); iki FABLE: lauko zona „pool“ (vandens paviršius), be variantų | yra |
| Baseinas | Vidaus baseinas | `baseinas-vidaus` | Žydra mozaika, Balta mozaika, Smaragdo mozaika, Tamsiai mėlyna mozaika, Pilkas akmuo, Juodas akmuo | 16170 / 26950 / 43120 €/vnt. | NAM-BAS-02-E/O/P × 24.5 (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |

## Šildymas ir ugnis

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Židinys | Malkinis židinys | `zidinys-malkinis` | Baltas tinkas, Betonas, Juodas plienas, Natūralus akmuo, Raudonos plytos, Marmuras | 2750 / 4950 / 9900 €/vnt. | NAM-ZID-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…); iki FABLE: fireplace, fireplace-modern – 2–4 spalvos | yra |
| Židinys | Dujinis židinys | `zidinys-dujinis` | Baltas tinkas, Betonas, Juodas plienas, Natūralus akmuo, Marmuras, Riešuto apdaila | 3300 / 6050 / 11000 €/vnt. | NAM-ZID-02-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| Židinys | Biožidinys | `zidinys-bio` | Juodas, Baltas, Nerūdijantis plienas, Betonas, Varis, Antracitas | 770 / 1210 / 2750 €/vnt. | NAM-ZID-03-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…); iki FABLE: fireplace-bio – 2 spalvos | yra |
| Židinys | Elektrinis židinys | `zidinys-elektrinis` | Juodas stiklas, Baltas rėmas, Ąžuolo portalas, Riešuto portalas, Betono portalas, Marmuro portalas | 330 / 770 / 2420 €/vnt. | NAM-ZID-05-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| Krosnelė | Malkinė krosnelė | `krosnele-malkine` | Juodas ketus, Antracitas, Kreminis emalis, Raudonas emalis, Muilo akmuo, Baltos koklės | 1100 / 1870 / 3520 €/vnt. | NAM-KRO-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…); iki FABLE: stove-fire – 3 spalvos | yra |

## Pramogos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Namų kinas | Namų kino salė | `namu-kinas` | Juodos odos kėdės, Bordo aksomas, Tamsiai mėlynas aksomas, Pilkas audinys, Konjako oda, Smaragdo aksomas | 2310 / 6050 / 11000 €/vnt. | NAM-KIN-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| Sporto salė | Namų sporto salė | `sporto-sale` | Juoda ir raudona, Juoda ir pilka, Juoda ir mėlyna, Balta ir pilka, Juoda ir geltona, Medis ir juoda | 1650 / 6600 / 22000 €/vnt. | NAM-SPT-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…); iki FABLE: pavieniai treniruokliai (treadmill, ex-bike, weight-rack, rowing) | yra |
| Žaidimų kambarys | Biliardo stalas | `biliardo-stalas` | Žalias audinys, ąžuolas, Mėlynas audinys, riešutas, Pilkas audinys, juodas, Raudonas audinys, raudonmedis, Smėlio audinys, baltas, Juodas audinys, betonas | 616 / 1210 / 3520 €/vnt. | NAM-BIL-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| Vyno saugykla | Vyno kambarys / vyno spinta | `vyno-kambarys` | Ąžuolas, Riešutas, Juodas metalas ir stiklas, Nerūdijantis plienas, Balta, Raudonmedis | 880 / 3300 / 11000 €/vnt. | NAM-VYN-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…); iki FABLE: wine-cooler | yra |
| Žaidimų kambarys | Stalo teniso stalas | `stalo-tenisas` | Mėlynas, Žalias, Juodas, Pilkas, Antracitas (lauko), Raudonas | 250 / 500 / 1200 €/vnt. | BAL-39 × daugiklis | – | yra |
| Žaidimų kambarys | Stalo futbolas | `stalo-futbolas` | Juodas, Ąžuolas, Baltas, Riešutas, Pilkas, Raudonas | 200 / 600 / 1800 €/vnt. | BAL-39 × daugiklis | – | yra |
| Baras | Namų baras | `namu-baras` | Riešutas ir marmuras, Juoda ir žalvaris, Ąžuolas ir betonas, Balta ir ąžuolas, Tamsiai mėlyna ir marmuras, Smaragdinė ir juoda | 1200 / 3500 / 9000 €/vnt. | BAL-34 × daugiklis | – | yra |
| Akvariumas | Akvariumas su spintele | `akvariumas` | Juoda spintelė, Balta spintelė, Ąžuolo spintelė, Riešuto spintelė, Pilka spintelė, Antracito spintelė | 300 / 900 / 3000 €/vnt. | BAL-34 × daugiklis | – | yra |
| Žaidimų kambarys | Smiginio lenta su spintele | `smiginis` | Juoda, Ąžuolas, Riešutas, Balta, Raudona, Žalia | 40 / 150 / 500 €/vnt. | BAL-34 × daugiklis | – | yra |
| Žaidimų kambarys | Žaidimų automatas (arkada) | `zaidimu-automatas` | Juodas, Raudonas, Mėlynas, Geltonas, Baltas, Violetinis | 600 / 1500 / 3500 €/vnt. | BAL-34 × daugiklis | – | yra |

## Lauko erdvės

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Lauko virtuvė | Lauko virtuvė su kepsnine | `lauko-virtuve` | Betonas ir nerūdijantis plienas, Juodas plienas ir medis, Baltas tinkas ir akmuo, Klinkerio plytos, Antracitas ir granitas, Smėlio akmuo | 660 / 2750 / 9900 €/vnt. | NAM-LVI-01-E/O/P (K) | APLINKA: sk-virtuve (sklype); iki FABLE: out-kitchen, grill | yra |
| Pergola | Pergola / pavėsinė | `pergola` | Antracito aliuminis, Baltas aliuminis, Maumedis, Termo mediena, Juoda, Pilka | 2178 / 4224 / 5544 €/vnt. | NAM-PER-01-E/O/P × 12 (K) | APLINKA: sk-pergola (sklype); iki FABLE: pergola, gazebo | yra |
| Laužavietė | Laužavietė | `lauzaviete` | Corten plienas, Juodas plienas, Betonas, Lauko akmuo, Klinkeris, Nerūdijantis plienas | 165 / 660 / 2200 €/vnt. | NAM-LAU-01-E/O/P (K) | APLINKA: sk-lauzaviete (sklype); iki FABLE: firepit | yra |
| Šiltnamis | Šiltnamis / oranžerija | `siltnamis` | Sidabro aliuminis, Antracitas, Juodas, Baltas, Žalias, Medinis karkasas | 715 / 1650 / 6600 €/vnt. | NAM-SLT-01-E/O/P (K) | APLINKA: sk-siltnamis (sklype) | yra |
| Vaikams | Vaikų žaidimų aikštelė | `zaidimu-aikstele` | Natūralus medis, žalia, Natūralus medis, mėlyna, Natūralus medis, raudona, Natūralus medis, geltona, Pilkas medis, mėtinė, Baltas medis, rožinė | 825 / 1705 / 3300 €/vnt. | NAM-ZAI-01-E/O/P (K) | APLINKA: sk-aikstele (sklype); iki FABLE: playground, sandbox, swing, trampoline | yra |
| Veja | Robotas vejapjovė su stotele | `robotas-vejapjove` | Pilka, Juoda, Oranžinė, Žalia, Balta, Raudona | 825 / 1155 / 2365 €/vnt. | NAM-ROB-01-E/O/P (K) | APLINKA: sk-robotas (sklype) | yra |
| Vanduo | Lauko dušas | `lauko-dusas` | Nerūdijantis plienas, Juodas, Varis, Antracitas, Baltas, Žalvaris | 200 / 600 / 1800 €/vnt. | APL-48 × daugiklis | – | yra |
| Ūkis | Malkinė | `malkine` | Maumedis, Termo mediena, Antracito metalas, Juoda, Pilka, Corten plienas | 250 / 600 / 1500 €/vnt. | APL-44 × daugiklis | – | yra |
| Vanduo | Sodo fontanas | `fontanas` | Šviesus akmuo, Pilkas granitas, Smiltainis, Tamsus bazaltas, Terakota, Corten plienas | 300 / 1200 / 4000 €/vnt. | APL-48 × daugiklis | – | yra |
| Apsauga nuo saulės | Markizė (terasos) | `markize` | Smėlio, Pilka, Antracitas, Balta, Dryžuota mėlyna, Dryžuota žalia, Dryžuota geltona, Dryžuota raudona, Dryžuota pilka, Terakota | 400 / 1200 / 3000 €/vnt. | APL-49 × daugiklis | – | yra |
| Apsauga nuo saulės | Išorinės (fasadinės) žaliuzės | `isorines-zaliuzes` | Sidabrinės, Antracitas, Baltos, Juodos, Bronzinės, Pilkos, Smėlio, Tamsiai rudos | 250 / 450 / 800 €/vnt. | APL-49 × daugiklis | – | yra |
| Apsauga nuo saulės | Langinės | `langines` | Baltos, Tamsiai žalios, Mėlynos, Skandinaviška raudona, Antracitas, Natūralus ąžuolas, Riešutas, Šviesiai pilkos, Levandų, Juodos | 150 / 350 / 700 €/vnt. | APL-49 × daugiklis | – | yra |
| Sportas | Sporto aikštelė (krepšinis, tenisas) | `sporto-aikstele` | Mėlyna, Žalia, Terakota, Pilka, Violetinė, Juoda | 6000 / 15000 / 35000 €/vnt. | APL-43 × daugiklis | – | yra |

## Inžinerija

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Elektromobiliai | Elektromobilio įkrovimo stotelė | `ev-ikrovimo-stotele` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 1100 / 1650 / 3300 €/vnt. | NAM-EVC-01-E/O/P (K) | APLINKA: sk-ev (sklype); iki FABLE: ev-charger – be spalvų | yra |
| Energija | Saulės elektrinė 5 kW (12 modulių, antžeminė konstrukcija) | `saules-elektrine` | Juodi moduliai (full black), Juodi, sidabro rėmas, Mėlyni polikristaliniai, Stiklas–stiklas (dvipusiai), Integruoti į stogą, Terakotos spalvos | 3850 / 6050 / 8250 €/vnt. | NAM-SAE-01-E/O/P × 5 (K) | IŠORĖ: ant namo (N.IsoreFable) | yra |
| Energija | Energijos kaupiklis (baterija) | `energijos-kaupiklis` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 2200 / 6160 / 14025 €/vnt. | NAM-KAU-01-E/O/P × 5 / 10 / 15 (K) | – | yra |
| Šildymas | Šilumos siurblys oras–vanduo | `silumos-siurblys` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 7700 / 11550 / 15400 €/vnt. | NAM-SIL-01-E/O/P (K) | IŠORĖ: ant namo (N.IsoreFable); iki FABLE: heatpump-in, heatpump-out | yra |
| Vėdinimas | Rekuperatorius | `rekuperatorius` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 3850 / 5280 / 8800 €/vnt. | NAM-REK-01-E/O/P (K) | iki FABLE: recup | yra |
| Vėsinimas | Kondicionierius (sieninis) | `kondicionierius` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 605 / 990 / 2145 €/vnt. | NAM-KON-01-E/O/P (K) | IŠORĖ: ant namo (N.IsoreFable); INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| Automatika | Išmaniųjų namų valdymo pultas | `ismanieji-namai` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 1980 / 4950 / 13200 €/vnt. | NAM-ISM-01-E/O/P × 150 (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| Apsauga | Signalizacija ir vaizdo kameros | `apsauga-kameros` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 1100 / 2750 / 4950 €/vnt. | NAM-APS-01-E/O/P (K) | IŠORĖ: ant namo (N.IsoreFable) | yra |
| Valymas | Centrinis dulkių siurblys | `dulkiu-siurblys-centrinis` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 1155 / 1540 / 3850 €/vnt. | NAM-SIU-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…) | yra |
| Vanduo | Vandens minkštinimo filtras | `vandens-filtras` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 880 / 2310 / 3960 €/vnt. | NAM-FLT-01-E/O/P (K) | INTERJERAS: baldų katalogas N.IK (ik-…); iki FABLE: water-filter | yra |
| Vartai | Segmentiniai garažo vartai | `garazo-vartai` | Antracitas, Balti, Sidabriniai, Auksinis ąžuolas, Riešutas, Juodi | 990 / 1540 / 2970 €/vnt. | NAM-GAR-01-E/O/P (K) | IŠORĖ: ant namo (N.IsoreFable) | yra |
| Liftas | Namų liftas | `namu-liftas` | Stiklas ir plienas, Juodas rėmas, Baltas, Antracitas, Bronza, Ąžuolo apdaila | 19800 / 29700 / 71500 €/vnt. | NAM-LIF-01-E/O/P (K) | – | yra |
| Energija | Elektros generatorius | `generatorius` | Geltonas, Raudonas, Žalias, Mėlynas, Pilkas, Juodas | 900 / 2500 / 7000 €/vnt. | INZ-34 × daugiklis | – | yra |
| Automatika | Vaizdo domofonas ir vartų valdymas | `domofonas` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 300 / 800 / 2000 €/vnt. | ELE-21 × daugiklis | – | yra |
| Klimatas | Oro drėkintuvas / valytuvas | `oro-drekintuvas` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 80 / 250 / 700 €/vnt. | BAL-34 × daugiklis | – | yra |
| Energija | Mažoji vėjo jėgainė | `vejo-jegaine` | Balta, Pilka, Antracitas, Juoda, Žalia, Sidabrinė | 1500 / 4000 / 9000 €/vnt. | INZ-34 × daugiklis | – | yra |
| Šildymas | Grindinis konvektorius | `grindinis-konvektorius` | Aliuminio grotelės, Juodos grotelės, Ąžuolo grotelės, Riešuto grotelės, Bronzinės grotelės, Baltos grotelės | 300 / 600 / 1100 €/vnt. | INZ-21 × daugiklis | – | yra |

## Saugumas

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Saugykla | Seifas | `seifas` | Antracitas, Juodas, Pilkas, Baltas, Tamsiai žalias, Bordo | 250 / 700 / 2500 €/vnt. | BAL-34 × daugiklis | – | yra |
| Priešgaisrinė | Gesintuvas | `gesintuvas` | Raudonas, Chromuotas, Baltas, Juodas, Geltonas, Vario | 40 / 90 / 250 €/vnt. | ELE-21 × daugiklis | – | yra |

## Pagalbinės patalpos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Garažas | Dirbtuvių stalas su įrankių siena | `dirbtuviu-stalas` | Antracitas, Raudonas, Mėlynas, Pilkas, Juodas, Žalias | 300 / 800 / 2200 €/vnt. | BAL-34 × daugiklis | – | yra |
| Garažas | Sieninis padangų laikiklis | `padangu-laikiklis` | Antracitas, Juodas, Pilkas, Raudonas, Mėlynas, Cinkuotas | 60 / 150 / 400 €/vnt. | BAL-34 × daugiklis | – | yra |
| Garažas | Automobilio keltuvas | `automobilio-keltuvas` | Mėlynas, Raudonas, Pilkas, Geltonas, Juodas, Oranžinis | 1800 / 3500 / 7000 €/vnt. | BAL-39 × daugiklis | – | yra |

## Fasadai

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Žalias fasadas | Žalias fasadas (vertikalus sodas) | `fasadas-zalias` | Gebenės, Mišrus su žiedais, Paparčiai, Laukinės vynuogės rudenį, Šilokai, Žolės ir viksvos, Samanos | 180 / 320 / 520 €/m² | FAS-01 × daugiklis | – | yra |
| Mediena | Medinis fasadas – dailylentės | `fasadas-mediena` | Maumedis, Termo pušis, Kedras, Degintas medis (juodas), Maumedis pilkėjantis, Eglė dažyta balta, Skandinaviška raudona, Antracito, Alyvuogių žalia, Ąžuolas | 65 / 100 / 160 €/m² | FAS-02 × daugiklis | – | yra |
| Akmuo | Natūralaus akmens fasadas | `fasadas-akmuo` | Smiltainis, Kalkakmenis, Pilkas granitas, Tamsus skalūnas, Rudas lauko akmuo, Travertinas, Bazaltas, Dolomitas, Rausvas smiltainis, Baltas marmuras | 110 / 170 / 260 €/m² | FAS-01 × daugiklis | – | yra |

## Durys

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Šarvuotos durys | Šarvuotos lauko durys | `sarvuotos-durys` | Antracitas, Juodos, Baltos, Auksinis ąžuolas, Riešutas, Venge, Pilkos, Tamsiai žalios, Bordo, Tamsiai mėlynos | 700 / 1400 / 2800 €/vnt. | DUR-01 × daugiklis | – | yra |
| Spynos | Išmanioji spyna | `ismanioji-spyna` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 120 / 250 / 450 €/vnt. | ELE-21 × daugiklis | – | yra |
| Vartai | Dvivėriai garažo vartai | `garazo-vartai-dviveriai` | Antracitas, Balti, Auksinis ąžuolas, Riešutas, Tamsiai žali, Skandinaviška raudona, Pilki, Juodi | 700 / 1500 / 3000 €/vnt. | APL-02 × daugiklis | – | yra |

## Virtuvės technika

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Kaitlentės | Dujinė kaitlentė | `dujine-kaitlente` | Juodas stiklas, Nerūdijantis plienas, Baltas stiklas, Juodas emalis, Kreminė retro, Grafitas | 150 / 350 / 900 €/vnt. | BAL-34 × daugiklis | – | yra |
| Kavos aparatai | Įmontuojamas kavos aparatas | `kavos-aparatas` | Juodas stiklas, Nerūdijantis plienas, Baltas stiklas, Grafitas, Juodas su variu, Smėlio | 900 / 1800 / 3500 €/vnt. | BAL-34 × daugiklis | – | yra |

## Vonios įranga

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Dušai | Dušo sistema su lietaus galva | `lietaus-galva` | Chromas, Juoda matinė, Šlifuotas auksas, Šlifuotas nikelis, Varis, Balta, Grafitas | 150 / 400 / 1200 €/vnt. | INZ-24 × daugiklis | – | yra |
| Skalbykla | Skalbyklos komplektas (skalbyklė, džiovyklė, spintelės) | `skalbykla` | Kolona, baltos spintelės, Kolona, ąžuolo spintelės, Kolona, antracito spintelės, Kolona, šalavijo spintelės, Kolona, mėlynos spintelės, Greta, baltos spintelės, Greta, ąžuolo spintelės, Greta, antracito spintelės, Greta, šalavijo spintelės, Greta, smėlio spintelės | 900 / 1800 / 3500 €/vnt. | BAL-34 × daugiklis | – | yra |

## Dekoras

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Lubų dekoras | Lubų rozetė | `lubu-rozete` | Balta, Dramblio kaulo, Balta su auksu, Pilka, Juoda su auksu, Sendinta | 15 / 40 / 120 €/vnt. | BAL-34 × daugiklis | – | yra |
| Veidrodžiai | Sieninis veidrodis | `veidrodis` | Apvalus, juodas rėmas, Apvalus, platus aukso rėmas, Stačiakampis, ąžuolo rėmas, Arkinis, juodas rėmas, Ovalus, žalvario rėmas, Saulės formos, aukso, Šešiakampis, vario rėmas, Pilno ūgio, baltas rėmas, Be rėmo su LED, Langų tipo, antracito rėmas | 40 / 150 / 500 €/vnt. | BAL-34 × daugiklis | – | yra |
| Augalai | Kambariniai augalai vazone | `augalas` | Fikusas, baltas vazonas, Monstera, terakotos vazonas, Palmė, pintas krepšys, Sansevjera, juodas vazonas, Kaktusas, betono vazonas, Alyvmedis, pilkas vazonas, Bambukas, antracito vazonas, Papartis, mėlynas vazonas, Sukulentai, smėlio vazonėliai, Orchidėja, stiklo vazonas | 20 / 80 / 300 €/vnt. | BAL-34 × daugiklis | – | yra |

## Kitų sričių katalogai (buvo programoje iki FABLE)

| Kategorija | Tipas | Pavadinimas | Katalogo id | Variantų | Būsena |
|---|---|---|---|---|---|
| Grindys | Parketas | Parketlentės, eglutė, masyvas | `kat:grindys/parket,eglut,masyv,lent` | 395 | yra |
| Grindys | Laminatas | Laminatas | `kat:grindys/laminat` | 277 | yra |
| Grindys | Vinilas | Vinilas / SPC / LVT | `kat:grindys/vinil,spc,lvt` | 314 | yra |
| Grindys | Plytelės | Grindų plytelės, akmens masė | `kat:grindys/plytel,akmens` | 241 | yra |
| Sienos | Dažai | Dažai (RAL / NCS spalvos) | `kat:sienos/dažai` | 174 | yra |
| Sienos | Tapetai | Tapetai | `kat:sienos/tapet` | 93 | yra |
| Sienos | Plytelės | Sienų plytelės | `kat:sienos/plytel` | 98 | yra |
| Lubos | Lubų sistemos | Gipso kartono, plokščių ir medinės lubos | `kat:lubos/.` | 182 | yra |
| Langai ir durys | Langai | Langai (PVC, medis, aliuminis) | `kat:langai/.` | 217 | yra |
| Langai ir durys | Durys | Lauko, vidaus ir garažo durys | `kat:durys/.` | 398 | yra |
| Konstrukcijos | Laiptai | Laiptai | `kat:laiptai/.` | 77 | yra |
| Konstrukcijos | Turėklai | Turėklai | `kat:turekliai/.` | 39 | yra |
| Konstrukcijos | Stogai | Stogo dangos | `kat:stogai/.` | 245 | yra |
| Konstrukcijos | Fasadai | Fasado apdaila | `kat:fasadai/.` | 57 | yra |
| Virtuvė ir vonia | Virtuvės | Virtuvės komplektai | `kat:virtuves/.` | 283 | yra |
| Virtuvė ir vonia | Vonios | Vonios komplektai ir įranga | `kat:vonios/.` | 185 | yra |
| Baldai ir šviesa | Baldai | Baldai (svetainė, miegamasis, valgomasis, kabinetas, vaikų) | `kat:baldai/.` | 562 | yra |
| Baldai ir šviesa | Šviestuvai | Šviestuvai | `kat:sviestuvai/.` | 569 | yra |
| Lauko erdvės | Tvoros | Tvoros ir vartai | `kat:aplinka/tvora` | 27 | yra |

## Koordinatoriaus pradžios sąrašas – kas jau yra programoje (automatinė paieška)

Kiekviena pozicija ieškoma pagal žodžio šaknį: **yra** – tos srities kataloge ≥ 5 variantai su kaina (tikrina testas); **iš dalies** – kataloge 1–4 variantai, rasta tik kitos srities kataloge arba tik programos duomenyse (baldų paletė, medžiagos, skydeliai – be ≥ 5 katalogo variantų su kaina); **nėra** – nerasta niekur. Paieška automatinė – „iš dalies“ eilutes sritys turi patikslinti.

### Grindys

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Epoksidinės vienspalvės | `kat:fable-grindys/epoksidin.*vienspalv` | fable-grindys 21, grindys 7 | yra |
| Epoksidinės metalizuotos | `kat:fable-grindys/metalizuot` | fable-grindys 18, grindys 6 | yra |
| Epoksidinės su dribsniais | `kat:fable-grindys/dribsni` | fable-grindys 18, grindys 6 | yra |
| Epoksidinės 3D (su piešiniu) | – | programos duomenyse (ne kataloge) | iš dalies |
| Mikrocementas | `kat:fable-grindys/mikrocement` | fable-grindys 18, grindys 15 | yra |
| Poliruotas betonas | `kat:fable-grindys/poliruotas beton` | fable-grindys 18, grindys 6 | yra |
| Teracas | `kat:fable-grindys/terac,terrazzo` | fable-grindys 18, grindys 14 | yra |
| Parketas – eglutė | `kat:grindys/eglut` | grindys 120 | yra |
| Parketas – prancūziška eglutė | `kat:grindys/prancuz,chevron` | grindys 39 | yra |
| Parketlentės | `kat:grindys/parketlent` | grindys 237 | yra |
| Parketo mozaika | `kat:fable-grindys/parket.*mozaik` | fable-grindys 21 | yra |
| Meniškas parketas | `kat:fable-grindys/menisk,rumu parket` | fable-grindys 18 | yra |
| Masyvo lentos | `kat:fable-grindys/masyv` | fable-grindys 30, grindys 3 | yra |
| Laminatas | `kat:grindys/laminat` | grindys 277 | yra |
| Vinilas SPC / LVT | `kat:grindys/vinil,spc,lvt` | grindys 314 | yra |
| Linoleumas | `kat:fable-grindys/linoleum` | fable-grindys 18, grindys 6 | yra |
| Kamštis | `kat:fable-grindys/kamst` | fable-grindys 18, grindys 11 | yra |
| Bambukas | `kat:fable-grindys/bambuk` | fable-grindys 21, grindys 5 | yra |
| Keraminės plytelės | `kat:grindys/keramik,plytel` | grindys 229 | yra |
| Akmens masė | `kat:grindys/akmens mas` | grindys 51 | yra |
| Klinkerio plytelės | – | kitos srities kataloge: fable-sienos 18, sienos 9 | iš dalies |
| Mozaika | `kat:fable-grindys/mozaik` | fable-grindys 21, grindys 7 | yra |
| Marmuras | `kat:fable-grindys/marmur` | fable-grindys 21, grindys 19 | yra |
| Granitas | `kat:grindys/granit` | grindys 6 | yra |
| Travertinas | `kat:grindys/travertin` | grindys 10 | yra |
| Kiliminė danga | `kat:fable-grindys/kilimin` | fable-grindys 18, grindys 18 | yra |
| Guminė sporto danga | `kat:fable-grindys/gumin` | fable-grindys 18, grindys 12 | yra |
| Terasinės lentos WPC | `kat:fable-grindys/wpc` | fable-grindys 18, grindys 6 | yra |
| Terasinės lentos – maumedis | `kat:grindys/maumed` | grindys 7, fable-grindys 6 | yra |
| Terasinės lentos – termomediena | `kat:fable-grindys/termo` | fable-grindys 36, grindys 1 | yra |
| Pakeliamos grindys | – | programos duomenyse (ne kataloge) | iš dalies |

### Sienos

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Dažai matiniai | `kat:sienos/dazai` | sienos 174, fable-sienos 18 | yra |
| Dažai plaunami | `kat:fable-sienos/plaunam` | fable-sienos 18, sienos 11 | yra |
| Dažai magnetiniai | `kat:fable-sienos/magnetin` | fable-sienos 18, sienos 6 | yra |
| Lentos (kreidiniai) dažai | `kat:fable-sienos/kreidin` | fable-sienos 18, sienos 6 | yra |
| Tapetai fliz. | `kat:sienos/tapet` | sienos 93, fable-sienos 39 | yra |
| Tapetai tekstiliniai | `kat:sienos/tekstilin` | sienos 8 | yra |
| Fototapetai | `kat:fable-sienos/fototapet` | fable-sienos 39 | yra |
| Venecijietiškas tinkas | `kat:fable-sienos/venecij` | fable-sienos 18, sienos 7 | yra |
| Travertino tinkas | `kat:fable-sienos/travertin` | fable-sienos 30, sienos 1 | yra |
| Betono imitacija | `kat:fable-sienos/betono imitac,betono efekt` | fable-sienos 18, sienos 8 | yra |
| Sienų plytelės | `kat:sienos/plytel` | sienos 98 | yra |
| Klinkeris ir sendintos plytos | `kat:fable-sienos/klinker,plyt.* apdail,senovin` | fable-sienos 18, sienos 9 | yra |
| Akmuo | `kat:sienos/akmuo,akmens,skalun` | sienos 28, fable-sienos 18 | yra |
| Medinės lamelės (lentjuostės) | `kat:sienos/lentjuost,lamel` | sienos 27, fable-sienos 18 | yra |
| Dailylentės | `kat:fable-sienos/dailylent` | fable-sienos 18, sienos 4 | yra |
| 3D gipso plokštės | `kat:fable-sienos/3d gips` | fable-sienos 18, sienos 6 | yra |
| Akustinės plokštės | `kat:fable-sienos/akustin` | fable-sienos 18, sienos 10 | yra |
| Veidrodinė siena | `kat:fable-sienos/veidrodin` | fable-sienos 18 | yra |
| Stiklo blokeliai | `kat:fable-sienos/stiklo blok` | fable-sienos 21 | yra |
| Samanų siena | `kat:fable-sienos/saman` | fable-sienos 18, sienos 8 | yra |
| Minkštos sienos | `kat:fable-sienos/minkst` | fable-sienos 18, sienos 6 | yra |
| Nišos | – | kitos srities kataloge: fable-iranga 18, lubos 5 | iš dalies |
| Karnizai ir moldingai | – | kitos srities kataloge: stogai 31, dekoras 4 | iš dalies |
| Grindjuostės | – | programos duomenyse (ne kataloge) | iš dalies |

### Lubos

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Gipso kartono lygios | `kat:lubos/gipso karton,gk` | lubos 38 | yra |
| Daugiapakopės | – | kataloge tik lubos 3 | iš dalies |
| Su LED nišomis | `kat:fable-iranga/led nis,nisa` | fable-iranga 18, lubos 5 | yra |
| Įtempiamos matinės | `kat:fable-lubos/itempiam.*matin` | fable-lubos 9, lubos 5 | yra |
| Įtempiamos blizgios | `kat:fable-lubos/itempiam.*blizg` | fable-lubos 6, lubos 3 | yra |
| Įtempiamos šviečiančios | `kat:fable-lubos/svieciant,sviesos lub,zvaigzdet` | fable-lubos 18 | yra |
| Medinės lubos | `kat:fable-lubos/medin,dailylent` | fable-lubos 36, lubos 19, fable-iranga 3 | yra |
| Dekoratyvinės ir atviros sijos | `kat:fable-lubos/sijos,sija` | fable-lubos 18, lubos 6 | yra |
| Kasetinės | `kat:fable-lubos/kasetin` | fable-lubos 18, lubos 8 | yra |
| Lamelės (lentjuostės) | `kat:fable-lubos/lentjuos,lamel` | fable-lubos 18, lubos 8 | yra |
| Betoninės loft | `kat:fable-iranga/beton` | fable-iranga 27, fable-lubos 18, lubos 9 | yra |
| Skliautai | – | kataloge tik lubos 1 | iš dalies |
| Lubų rozetės | `kat:fable-iranga/lubu rozet` | fable-iranga 18 | yra |

### Langai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| PVC langai | `kat:langai/pvc` | langai 87 | yra |
| Mediniai langai | `kat:langai/medin` | langai 40 | yra |
| Aliuminio langai | `kat:langai/aliumin` | langai 90 | yra |
| Arkiniai | – | kitos srities kataloge: fable-iranga 3 | iš dalies |
| Apvalūs | – | kitos srities kataloge: baldai 12, fable-iranga 6 | iš dalies |
| Trikampiai | – | programos duomenyse (ne kataloge) | iš dalies |
| Panoraminiai | `kat:langai/panoramin` | langai 15 | yra |
| Kampiniai | – | kitos srities kataloge: baldai 22, vonios 1 | iš dalies |
| Stoglangiai | – | programos duomenyse (ne kataloge) | iš dalies |
| Švieslangiai | – | – | nėra |
| Stumdomos HS sistemos | `kat:langai/hst,stumdom` | langai 15 | yra |
| Sulankstomos sistemos | – | kitos srities kataloge: baldai 3 | iš dalies |
| Prancūziški balkonai | – | kitos srities kataloge: grindys 37 | iš dalies |
| Langinės | – | kitos srities kataloge: fable-iranga 30 | iš dalies |
| Žaliuzės | – | kitos srities kataloge: fable-iranga 24, dekoras 6 | iš dalies |
| Roletai | – | kitos srities kataloge: dekoras 19 | iš dalies |
| Išorinės žaliuzės | – | kitos srities kataloge: fable-iranga 24 | iš dalies |
| Tinkleliai | – | programos duomenyse (ne kataloge) | iš dalies |
| Palangės | – | programos duomenyse (ne kataloge) | iš dalies |

### Durys

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Lauko durys | `kat:durys/lauko` | durys 150, fable-iranga 78, fable-durys 30 | yra |
| Vidaus varstomos | `kat:durys/vidaus` | durys 233, fable-iranga 18 | yra |
| Stumdomos durys | `kat:durys/stumdom` | durys 39 | yra |
| Paslėptos durys | `kat:durys/paslept,slapt` | durys 26 | yra |
| Sulankstomos durys | – | kitos srities kataloge: baldai 3 | iš dalies |
| Stiklinės durys | `kat:durys/stiklin` | durys 26 | yra |
| Šarvuotos durys | `kat:fable-durys/sarvuot,sarvo` | fable-durys 30 | yra |
| Garažo vartai segmentiniai | `kat:fable-iranga/segmentin,garazo vart` | fable-iranga 42, durys 8 | yra |
| Garažo vartai dvivėriai | `kat:fable-iranga/dviveriai garaz,garaz.*dviver` | fable-iranga 24 | yra |
| Rankenos | – | programos duomenyse (ne kataloge) | iš dalies |
| Išmanios spynos | `kat:fable-iranga/isman.*spyn,spyna` | fable-iranga 18 | yra |
| Domofonas | `kat:fable-iranga/domofon` | fable-iranga 18 | yra |

### Laiptai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Tiesūs | `kat:laiptai/ties` | laiptai 14 | yra |
| L formos | `kat:laiptai/l formos` | laiptai 22 | yra |
| U formos | `kat:laiptai/u formos` | laiptai 11 | yra |
| Sraigtiniai | `kat:laiptai/sraigtin` | laiptai 20 | yra |
| Konsoliniai | `kat:laiptai/konsolin` | laiptai 10 | yra |
| Su pakopų apšvietimu | – | – | nėra |
| Turėklai – stiklas | `kat:fable-iranga/stikl` | fable-iranga 27, laiptai 19, turekliai 12 | yra |
| Turėklai – metalas | `kat:laiptai/metal,stryp` | laiptai 39, turekliai 17, fable-iranga 6 | yra |
| Turėklai – medis | `kat:laiptai/medin,balustr` | laiptai 11, turekliai 5, fable-iranga 3 | yra |
| Turėklai – lynai | – | kataloge tik turekliai 2 | iš dalies |
| Liftas | `kat:fable-iranga/liftas` | fable-iranga 18 | yra |
| Kopėčios į palėpę | – | programos duomenyse (ne kataloge) | iš dalies |

### Virtuvė

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Fasadai | `kat:virtuves/fasad,virtuv` | virtuves 283, fable-iranga 42, baldai 3 | yra |
| Stalviršis – kvarcas | `kat:virtuves/kvarc` | virtuves 81 | yra |
| Stalviršis – granitas | `kat:virtuves/granit` | virtuves 35, fable-iranga 6 | yra |
| Stalviršis – medis | `kat:virtuves/stalvirs.*(azuol,medzio,medis),medzio masyvo stalvirs` | virtuves 71 | yra |
| Stalviršis – HPL | `kat:virtuves/hpl,laminuot` | virtuves 55 | yra |
| Stalviršis – nerūdijantis plienas | `kat:fable-iranga/nerudijan` | fable-iranga 21, virtuves 20 | yra |
| Stalviršis – betonas | `kat:virtuves/beton` | virtuves 36, fable-iranga 27, baldai 1 | yra |
| Sala | `kat:virtuves/sala,su sala` | virtuves 71, fable-iranga 6 | yra |
| Baras | `kat:fable-iranga/baras,baro` | fable-iranga 18, baldai 5 | yra |
| Orkaitė | – | kitos srities kataloge: virtuves-priedai 24 | iš dalies |
| Indukcinė kaitlentė | – | kitos srities kataloge: virtuves-priedai 2 | iš dalies |
| Dujinė kaitlentė | `kat:fable-iranga/dujin.*kaitlent` | fable-iranga 18 | yra |
| Gartraukis | – | programos duomenyse (ne kataloge) | iš dalies |
| Šaldytuvas | – | kitos srities kataloge: virtuves-priedai 32 | iš dalies |
| Vyno šaldytuvas | `kat:fable-iranga/vyno` | fable-iranga 18 | yra |
| Indaplovė | – | kitos srities kataloge: virtuves-priedai 22 | iš dalies |
| Įmontuojamas kavos aparatas | `kat:fable-iranga/kavos apar` | fable-iranga 18 | yra |
| Plautuvės | – | programos duomenyse (ne kataloge) | iš dalies |
| Maišytuvai | – | kitos srities kataloge: vonios 20 | iš dalies |
| Sienelė (virtuvės skydas) | – | kitos srities kataloge: vonios 22, fable-sienos 21 | iš dalies |
| Sandėliukas | – | programos duomenyse (ne kataloge) | iš dalies |

### Vonia

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Vonia įmontuojama | `kat:vonios/vonia` | vonios 74, fable-iranga 18 | yra |
| Vonia laisvai stovinti | `kat:vonios/laisvai pastatom,laisvai stov` | vonios 17 | yra |
| Sūkurinė vonia | `kat:fable-iranga/sukurin` | fable-iranga 18 | yra |
| Dušo kabina | `kat:vonios/dus` | vonios 87, fable-iranga 39 | yra |
| Walk-in dušas | `kat:vonios/walk,be padeklo` | vonios 14 | yra |
| Lietaus galva | `kat:fable-iranga/lietaus galv` | fable-iranga 21 | yra |
| Pakabinamas klozetas | `kat:vonios/pakabinamas unitaz` | vonios 82 | yra |
| Bidė | `kat:vonios/bide` | vonios 41 | yra |
| Išmanus klozetas | – | kitos srities kataloge: sviestuvai 2 | iš dalies |
| Praustuvai | `kat:vonios/praustuv` | vonios 96 | yra |
| Veidrodžiai su LED | `kat:fable-iranga/veidrod` | fable-iranga 33, vonios 7 | yra |
| Rankšluosčių džiovintuvai | – | programos duomenyse (ne kataloge) | iš dalies |
| Sauna suomiška | `kat:fable-iranga/suomisk` | fable-iranga 18 | yra |
| Sauna infraraudonųjų | `kat:fable-iranga/infraraudon` | fable-iranga 18 | yra |
| Garų pirtis | `kat:fable-iranga/garin` | fable-iranga 18 | yra |
| SPA | `kat:fable-iranga/spa ,spa$,sukurin,kubil` | fable-iranga 36 | yra |
| Skalbykla | `kat:fable-iranga/skalb` | fable-iranga 30, vonios 1 | yra |

### Baldai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Sofos | `kat:baldai/sofa` | baldai 48 | yra |
| Foteliai | `kat:baldai/fotel` | baldai 8 | yra |
| Staliukai | `kat:baldai/staliuk` | baldai 20 | yra |
| TV baldai | `kat:baldai/tv` | baldai 14 | yra |
| Lentynos | `kat:baldai/lentyn` | baldai 49 | yra |
| Lovos | `kat:baldai/lova` | baldai 116 | yra |
| Spintos | `kat:baldai/spinta` | baldai 100 | yra |
| Drabužinių sistemos | `kat:baldai/drabuzin,pax` | baldai 24 | yra |
| Vaikų (dviaukštės lovos) | `kat:baldai/dviaukst,vaik` | baldai 36 | yra |
| Biuro baldai | `kat:baldai/darbo stal,biuro` | baldai 13 | yra |
| Valgomojo baldai | `kat:baldai/valgom` | baldai 98 | yra |
| Prieškambario baldai | `kat:baldai/prieskambar,batu,kabykl` | baldai 67 | yra |
| Lauko baldai | `kat:baldai/lauko` | baldai 7 | yra |

### Židiniai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Malkinis | `kat:fable-iranga/zidinys.*malkin,malkinis zidin` | fable-iranga 18 | yra |
| Dujinis | `kat:fable-iranga/dujinis zidin` | fable-iranga 18 | yra |
| Elektrinis | `kat:fable-iranga/elektrinis zidin` | fable-iranga 18 | yra |
| Bio | `kat:fable-iranga/biozidin` | fable-iranga 18, baldai 2 | yra |
| Krosnis / krosnelė | `kat:fable-iranga/krosn` | fable-iranga 18, baldai 3 | yra |

### Šviestuvai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Lubiniai | `kat:sviestuvai/lubin,plafon` | sviestuvai 200 | yra |
| Pakabinami | `kat:sviestuvai/pakabin` | sviestuvai 110 | yra |
| Sieniniai | `kat:sviestuvai/sienin,bra` | sviestuvai 102 | yra |
| Toršerai | `kat:sviestuvai/torser` | sviestuvai 60 | yra |
| Įleidžiami | `kat:sviestuvai/ileidziam,taskin` | sviestuvai 56 | yra |
| Bėgelių ir magnetinės sistemos | – | kataloge tik sviestuvai 4 | iš dalies |
| LED juostos | – | kitos srities kataloge: lubos 3 | iš dalies |
| Liustros | – | kataloge tik sviestuvai 3 | iš dalies |
| Lauko šviestuvai | `kat:sviestuvai/lauko` | sviestuvai 16 | yra |
| Jungikliai ir rozetės | `kat:sviestuvai/jungikl,rozet,kistukin` | sviestuvai 8 | yra |

### Dekoras

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Užuolaidos | – | kitos srities kataloge: dekoras 34, lubos 1 | iš dalies |
| Kilimai | `kat:baldai/kilim` | baldai 55 | yra |
| Paveikslai | – | kitos srities kataloge: dekoras 8, sviestuvai 6 | iš dalies |
| Veidrodžiai | `kat:fable-iranga/veidrod` | fable-iranga 33, baldai 1 | yra |
| Augalai | `kat:fable-iranga/augal` | fable-iranga 30, baldai 2 | yra |
| Akvariumas | `kat:fable-iranga/akvarium` | fable-iranga 18 | yra |
| Knygos | – | programos duomenyse (ne kataloge) | iš dalies |
| Vazos | – | programos duomenyse (ne kataloge) | iš dalies |

### Inžinerija

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Šilumos siurblys oras–vanduo | `kat:fable-iranga/silumos siurbl` | fable-iranga 18 | yra |
| Šilumos siurblys geoterminis | – | programos duomenyse (ne kataloge) | iš dalies |
| Dujinis katilas | – | programos duomenyse (ne kataloge) | iš dalies |
| Kieto kuro katilas | – | programos duomenyse (ne kataloge) | iš dalies |
| Grindinis šildymas | – | programos duomenyse (ne kataloge) | iš dalies |
| Radiatoriai | – | kitos srities kataloge: baldai 3 | iš dalies |
| Grindiniai konvektoriai | `kat:fable-iranga/konvektor` | fable-iranga 18 | yra |
| Rekuperatorius | `kat:fable-iranga/rekuperator` | fable-iranga 18 | yra |
| Kondicionieriai | `kat:fable-iranga/kondicion` | fable-iranga 18 | yra |
| Saulės elektrinė su baterija | `kat:fable-iranga/saules elektrin` | fable-iranga 18 | yra |
| Energijos kaupiklis | `kat:fable-iranga/kaupikl` | fable-iranga 18 | yra |
| Saulės kolektoriai | – | programos duomenyse (ne kataloge) | iš dalies |
| Vandens filtrai | `kat:fable-iranga/filtr` | fable-iranga 18 | yra |
| Nuotekų valymas | – | programos duomenyse (ne kataloge) | iš dalies |
| Lietaus vandens surinkimas | – | programos duomenyse (ne kataloge) | iš dalies |
| Elektromobilio stotelė | `kat:fable-iranga/elektromobil` | fable-iranga 18 | yra |
| Generatorius | `kat:fable-iranga/generator` | fable-iranga 18 | yra |
| Vėjo jėgainė | `kat:fable-iranga/vejo` | fable-iranga 18 | yra |
| Išmanus namas | `kat:fable-iranga/ismani` | fable-iranga 36 | yra |
| Signalizacija ir kameros | `kat:fable-iranga/signalizac,kamer` | fable-iranga 18 | yra |
| Centrinis dulkių siurblys | `kat:fable-iranga/dulkiu siurbl` | fable-iranga 18 | yra |
| Garso sistema | – | programos duomenyse (ne kataloge) | iš dalies |

### Specialios patalpos

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Sporto salė | `kat:fable-iranga/sporto sal` | fable-iranga 18 | yra |
| Namų kinas | `kat:fable-iranga/kino` | fable-iranga 18 | yra |
| Vyno rūsys | `kat:fable-iranga/vyno` | fable-iranga 18 | yra |
| Biliardo kambarys | `kat:fable-iranga/biliard` | fable-iranga 18 | yra |
| Žaidimų kambarys | `kat:fable-iranga/stalo futbol,stalo tenis,smigin,zaidimu automat` | fable-iranga 72 | yra |
| Dirbtuvės | `kat:fable-iranga/dirbtuv` | fable-iranga 18 | yra |
| Katilinė | – | programos duomenyse (ne kataloge) | iš dalies |
| Drabužinė | `kat:baldai/drabuzin,pax` | baldai 24 | yra |
| Biuras | `kat:baldai/darbo stal,biuro` | baldai 13 | yra |
| Vaikų žaidimų kambarys | `kat:baldai/zaisl,vaiku` | baldai 32, fable-iranga 18 | yra |
| Vidaus baseinas | `kat:fable-iranga/vidaus basein` | fable-iranga 18 | yra |
| Žiemos sodas | – | programos duomenyse (ne kataloge) | iš dalies |
| Seifas | `kat:fable-iranga/seif` | fable-iranga 18 | yra |
| Slaptas kambarys | – | programos duomenyse (ne kataloge) | iš dalies |
| Garažo lentynos | `kat:fable-iranga/garaz.*lentyn,padangu` | fable-iranga 18 | yra |
| Automobilio keltuvas | `kat:fable-iranga/keltuv` | fable-iranga 18 | yra |
| Antresolė | – | programos duomenyse (ne kataloge) | iš dalies |
| Namų baras | `kat:fable-iranga/namu baras` | fable-iranga 18 | yra |

### Išorė – fasadai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Fasadas – tinkas | `kat:fasadai/tink` | fasadai 21 | yra |
| Fasadas – klinkeris | `kat:fasadai/klinker` | fasadai 8 | yra |
| Fasadas – mediena | `kat:fable-fasadai/medin,dailylent,medzio` | fable-fasadai 30, fasadai 3 | yra |
| Fasadas – fibrocementas | `kat:fasadai/fibrocement` | fasadai 7 | yra |
| Fasadas – skarda | – | kitos srities kataloge: stogai 63, aplinka 4 | iš dalies |
| Fasadas – akmuo | `kat:fable-fasadai/akmuo,akmens` | fable-fasadai 30, fasadai 4 | yra |
| Fasadas – HPL | – | programos duomenyse (ne kataloge) | iš dalies |
| Žalias fasadas | `kat:fable-fasadai/zalias fasad,vertikalus sod` | fable-fasadai 21 | yra |

### Išorė – stogai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Stogas – čerpės | `kat:stogai/cerp` | stogai 133 | yra |
| Stogas – klasikinė skarda | `kat:stogai/profiliuot,plienin.*cerp` | stogai 49 | yra |
| Stogas – falcinė skarda | `kat:stogai/klotin,falc,stacios` | stogai 42 | yra |
| Stogas – bituminės | `kat:stogai/bitumin` | stogai 32 | yra |
| Stogas – šiferis | `kat:stogai/sifer` | stogai 7 | yra |
| Stogas – nendrės | – | kitos srities kataloge: sienos 1 | iš dalies |
| Žalias stogas | – | kataloge tik stogai 1 | iš dalies |
| Plokščias stogas su terasa | `kat:stogai/plokscias,eksploatuojam` | stogai 22 | yra |
| Lietaus sistema | – | programos duomenyse (ne kataloge) | iš dalies |
| Kaminai | – | programos duomenyse (ne kataloge) | iš dalies |
| Stogo langai | – | programos duomenyse (ne kataloge) | iš dalies |

### Išorė – kita

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Balkonai | – | programos duomenyse (ne kataloge) | iš dalies |
| Terasos | `kat:fable-grindys/teras` | fable-grindys 48, fable-iranga 30, aplinka 6 | yra |
| Pergolės | `kat:fable-iranga/pergol` | fable-iranga 18, aplinka 4 | yra |
| Stoginės automobiliui | – | programos duomenyse (ne kataloge) | iš dalies |
| Markizės | `kat:fable-iranga/markiz` | fable-iranga 30 | yra |
| Erkeriai | – | programos duomenyse (ne kataloge) | iš dalies |

### Sklypas

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Tvora segmentinė | – | programos duomenyse (ne kataloge) | iš dalies |
| Tvora medinė | `kat:aplinka/tvora.*medin,medin.*tvor` | aplinka 12 | yra |
| Tvora mūro | – | – | nėra |
| Tvora – gabionai | – | kataloge tik aplinka 1 | iš dalies |
| Gyvatvorė | – | programos duomenyse (ne kataloge) | iš dalies |
| Vartai stumdomi | – | kataloge tik aplinka 3 | iš dalies |
| Vartai automatiniai | – | programos duomenyse (ne kataloge) | iš dalies |
| Takai – trinkelės | – | kataloge tik aplinka 4 | iš dalies |
| Takai – asfaltas | – | – | nėra |
| Takai – žvyras | – | kataloge tik aplinka 1 | iš dalies |
| Atraminės sienutės | – | programos duomenyse (ne kataloge) | iš dalies |
| Veja | – | kataloge tik aplinka 1 | iš dalies |
| Gėlynai | – | programos duomenyse (ne kataloge) | iš dalies |
| Pakeltos lysvės | – | programos duomenyse (ne kataloge) | iš dalies |
| Šiltnamis | `kat:fable-iranga/siltnam` | fable-iranga 18 | yra |
| Tvenkinys | – | programos duomenyse (ne kataloge) | iš dalies |
| Fontanas | `kat:fable-iranga/fontan` | fable-iranga 18 | yra |
| Baseinas | `kat:fable-iranga/lauko basein` | fable-iranga 18 | yra |
| Kubilas | `kat:fable-iranga/kubil` | fable-iranga 18 | yra |
| Lauko pirtis | – | programos duomenyse (ne kataloge) | iš dalies |
| Pavėsinė | `kat:fable-iranga/pavesin,pergol` | fable-iranga 18, aplinka 8 | yra |
| Lauko virtuvė ir grilis | `kat:fable-iranga/lauko virtuv,gril` | fable-iranga 18 | yra |
| Laužavietė | `kat:fable-iranga/lauzaviet` | fable-iranga 18 | yra |
| Vaikų aikštelė | `kat:fable-iranga/zaidimu aikstel` | fable-iranga 18 | yra |
| Sūpynės | – | programos duomenyse (ne kataloge) | iš dalies |
| Batutas | – | programos duomenyse (ne kataloge) | iš dalies |
| Smėlio dėžė | – | programos duomenyse (ne kataloge) | iš dalies |
| Sporto aikštelė | `kat:fable-iranga/sporto aikstel,krepsin` | fable-iranga 18 | yra |
| Šuns voljeras | – | programos duomenyse (ne kataloge) | iš dalies |
| Malkinė | `kat:fable-iranga/malkin[e ]` | fable-iranga 36 | yra |
| Sandėliukas | – | programos duomenyse (ne kataloge) | iš dalies |
| Apšvietimas | – | kitos srities kataloge: sviestuvai 15, vonios 3 | iš dalies |
| Laistymo sistema | – | programos duomenyse (ne kataloge) | iš dalies |
| Robotas vejapjovė | `kat:fable-iranga/vejapjov` | fable-iranga 18 | yra |
| Pašto dėžutė | – | programos duomenyse (ne kataloge) | iš dalies |
| Dviračių stoginė | – | programos duomenyse (ne kataloge) | iš dalies |
| Šulinys | – | programos duomenyse (ne kataloge) | iš dalies |

### Prieinamumas

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Pandusai | – | programos duomenyse (ne kataloge) | iš dalies |
| Platesnės durys | – | programos duomenyse (ne kataloge) | iš dalies |
| Turėklai vonioje | – | programos duomenyse (ne kataloge) | iš dalies |

## Architektūra (P + IŠORĖ, 2026-12-21 14:00 UTC – pradinė būklė; atnaujinama po kiekvieno suliejimo)

Kiekvienam bruožui reikia: kuriama plane, matosi 3D, įeina į kainą (kainyno kodai → KAINOS), testas. Būsena: **yra** / **iš dalies** / **nėra**.

| Bruožas | Sritis | Būsena | Kas yra / ko trūksta |
|---|---|---|---|
| Antresolė | P | iš dalies | duomenyse (`model.js`, šablonuose) yra, pilnos plano priemonės su turėklu ir laiptais – nėra (P darbininkas arch1) |
| Dvigubo aukščio erdvė | P | iš dalies | tuštuma virš patalpos (`voidCeilOf`, erdvės tipas), reikia aiškios parinkties, turėklo ir kainos (arch1) |
| Pusės aukšto lygiai (split-level) | P | nėra | (arch1) |
| Vidinis kiemas (atriumas) | P | iš dalies | atriumo šablonai ir vedlio forma; trūksta patalpos tipo be stogo su stiklinimu ir nuvedimu (arch1) |
| Liftas | P (+ FABLE daiktas) | iš dalies | FABLE `namu-liftas` daiktas; trūksta šachtos per aukštus, angų perdangose (arch2) |
| Arkos | P | nėra | anga be durų su arka – (arch2) |
| Įstrižos sienos | P | iš dalies | braižomos; stogas – automatiškai plokščias (L1); (arch2) |
| Apvalios sienos | P | nėra | apvalus kambarys / pusapvalis erkeris plane (arch2) |
| Kolonos | P | yra | `p.supports` kolonos ir sijos (konstrukcija, 3D, kaina) |
| Erkeriai | IŠORĖ | **yra** | 12 variantų (stačiakampis / trapecinis / pusapvalis × plokščias / valminis / vienšlaitis / dvišlaitis / kupolas / dviejų aukštų) – `N.IsoreArch` (`core/isore-arch.js`, 3D `parts3d/isore-arch.js`), skydelis „Stogas“, kaina (STO / STD / LAN-14), `tests/isore-arch.js` |
| Stogo langai su iškyša (frontonėliai) | IŠORĖ | **yra** | 11 variantų (dvišlaitis / vienšlaitis / „bakselis“ × plotis 1,5–3,8 m), `N.ROOF_WIN dormer-*`, kaina STO-08, `tests/isore-stogo-bruozai.js` |
| Balkonai, prancūziški balkonai | IŠORĖ | **yra** | balkonas 12 variantų, prancūziškas balkonas 12 (stiklas / plienas / kaltinis / trosai / mediena, plokštė, atramos), `tests/isore-arch.js` |
| Stogo terasa | IŠORĖ | **yra** | stogo tipas „Plokščias su terasa“ + 12 terasos variantų ant plokščio stogo (vieta, dydis, danga, turėklai) |
| Stoglangiai | IŠORĖ | **yra** | 10 dydžių + 2 plokščio stogo kupolai; šviesos tunelių nėra |
| Prieangis su stogeliu | IŠORĖ | **yra** | 12 variantų (vienšlaitis / dvišlaitis / plokščias / stiklinis / valminis / arka × kronšteinai / kolonos / stulpai / mūriniai stulpai) |
| Pergolė prie namo | IŠORĖ (+ L) | **yra** | 12 variantų (lentos / bioklimatinė žaliuzių / stiklas / audinys / grotelės; mediena / aliuminis / plienas) prie sienos |
| Stoginė automobiliui | IŠORĖ (+ L) | **yra** | 12 variantų (1–3 vietos; plokščias / vienšlaitis / dvišlaitis / lenktas / žalias / saulės moduliai / polikarbonatas / su sandėliuku) |
| Mansarda su skirtingais nuolydžiais | IŠORĖ | **yra** | 12 variantų (apatinis 55–82°, viršutinis 8–40°, lūžio aukštis) – `p.roof.mansard`, roofgeo / 3D / sąmata |
| Žiemos sodas | IŠORĖ | **yra** | 12 variantų (vienšlaitis / dvišlaitis / valminis / daugiakampis / plokščias / lenktas stiklinis stogas; mūro cokolis / pilnas stiklas) |
| Kampiniai ir panoraminiai langai | IŠORĖ | **yra** | `N.WIN_STYLES` corner, hst, tall + 11 priestatinių variantų (kampinis bekraštis / su stulpeliu / iki grindų, panoraminis 4–6 m, juostinis) |


## Dar nėra

| Kategorija | Tipas | Pavadinimas | Kam siūloma | Būsena |
|---|---|---|---|---|
| Langai ir durys | Apsauga nuo saulės | Roletai, žaliuzės, lauko žaliuzės, markizės | APDAILA / IŠORĖ | nėra |
| Langai ir durys | Stoglangiai | Šviesos tuneliai | IŠORĖ | nėra (stoglangiai – yra) |
| Langai ir durys | Užuolaidos | Užuolaidos ir karnizai | INTERJERAS | nėra |
| Inžinerija | Vanduo | Vandens gręžinys, nuotekų valymo įrenginys (3D) | APLINKA | nėra |
| Inžinerija | Vanduo | Lietaus vandens surinkimas ir laistymo sistema | APLINKA | nėra |
| Inžinerija | Energija | Saulės elektrinė ant stogo (moduliai pagal stogo plokštumą) | IŠORĖ | **yra** (`N.Core.facade.solarModel`, 6 variantai, sąmata NAM-SAE-01) |
| Inžinerija | Automatika | Išmaniosios spynos, garažo vartų pavara, laistymo automatika | FABLE | nėra |
| Inžinerija | Šildymas | Šildomos lauko dangos, sniego tirpdymas | APLINKA | nėra |
| Inžinerija | Klimatas | Sausintuvas, centrinis kondicionavimas | FABLE | nėra |
| Pramogos | Žaidimų kambarys | Boulingo takelis, pokerio stalas | FABLE | nėra |
| Pramogos | Muzika | Muzikos kambarys, garso izoliacija, įrašų studija | INTERJERAS | nėra |
| Pramogos | Biblioteka | Biblioteka su kopėčiomis | INTERJERAS | nėra |
| Lauko erdvės | Sportas | Krepšinio aikštelė, teniso kortas, lauko treniruokliai | APLINKA | nėra |
| Lauko erdvės | Vanduo | Maudymosi tvenkinys, upelis, kriokliai | APLINKA | nėra |
| Lauko erdvės | Ūkis | Sodo sandėliukas, kompostinė, daržo lysvės | APLINKA | nėra |
| Lauko erdvės | Gyvūnai | Voljeras, vištidė, bičių aviliai | APLINKA | nėra |
| Saugumas | Priešgaisrinė | Sprinkleriai, dūmų šalinimas | FABLE | nėra |
| Saugumas | Saugykla | Saugus kambarys, slėptuvė | FABLE | nėra |
| Pagalbinės patalpos | Skalbykla | Skalbykla su džiovykle, lyginimo vieta | INTERJERAS | nėra |
| Pagalbinės patalpos | Garažas | Automobilio keltuvas, dviračių laikikliai | FABLE | nėra |
| Pagalbinės patalpos | Sandėlis | Sandėliuko lentynos, rūsys, šaltasis sandėlis | INTERJERAS | nėra |
| Prieinamumas | Judėjimas | Pandusas, laiptų keltuvas, turėklai vonioje | P | nėra |

<!-- KITU-SRICIU-SKYRIAI: žemiau – kitų sričių ranka pildomi skyriai; tools/fable-gen.js jų nekeičia -->

## Architektūra (P + IŠORĖ, pradinė būklė 14:00 UTC; P eilutės atnaujintos 14:45 UTC po arch1 + arch2 suliejimo)

Kiekvienam bruožui reikia: kuriama plane, matosi 3D, įeina į kainą (kainyno kodai → KAINOS), testas. Būsena: **yra** / **iš dalies** / **nėra**.

| Bruožas | Sritis | Būsena | Kas yra / ko trūksta |
|---|---|---|---|
| Antresolė | P | yra | patalpos skydelis → „Antresolė“ (pusė, gylis), turėklas, „Pridėti laiptus į antresolę“; `tests/p-arch-dvigubas.js` |
| Dvigubo aukščio erdvė | P | yra | patalpos skydelis „Įprastos lubos / Dvigubas aukštis“, turėklas LAI-05, perdanga be tuštumos; `tests/p-arch-dvigubas.js` |
| Pusės aukšto lygiai (split-level) | P | yra (baldai 3D – → I) | „Grindų lygis, cm“ ±150, pakopos prie durų, plane „+0,60 m“, sąmata (prielaida); `tests/p-arch-lygiai.js` |
| Vidinis kiemas (atriumas) | P | yra | lauko zona „Atriumas (vidinis kiemas)“ su uždarumo patikra, „Įstiklinti sienas į atriumą“, lietaus trapas STD-23; `tests/p-arch-atriumas.js` |
| Liftas | P (+ FABLE daiktas) | yra | „Per visus aukštus“: šachta, angos perdangose, kaina; `tests/p-arch-liftas.js` |
| Arkos | P | yra | anga be durų ir langas su arka; fasaduose / pjūviuose dar stačiakampės; `tests/p-arch-arka.js` |
| Įstrižos sienos | P | yra | formos „Nusklembtas kampas“, „Aštuonkampis“, laisvas daugiakampis; `tests/p-arch-formos.js` |
| Apvalios sienos | P | yra (laisvos kreivės – nėra) | „Apvalus kambarys“, „Pusapvalis erkeris“; `tests/p-arch-formos.js` |
| Kolonos | P | yra | `p.supports` kolonos ir sijos (konstrukcija, 3D, kaina) |
| Erkeriai | IŠORĖ | iš dalies | stogo dalis (`c-roof.js`), šablonuose |
| Stogo langai su iškyša (frontonėliai) | IŠORĖ | iš dalies | brėžiniuose / apdailoje (`dormer`) |
| Balkonai, prancūziški balkonai | IŠORĖ | iš dalies | `isore-skydelis.js` |
| Stogo terasa | IŠORĖ | yra | stogo tipas „Plokščias su terasa“ |
| Stoglangiai | IŠORĖ | yra | įrankis „Stoglangis“ |
| Prieangis su stogeliu | IŠORĖ | iš dalies | stogelis (`isore-skydelis.js`) |
| Pergolė prie namo | IŠORĖ (+ L) | iš dalies | aplinkos objektas; prie namo sienos – tikrinti |
| Stoginė automobiliui | IŠORĖ (+ L) | iš dalies | plane (`plan2d.js` carport) |
| Mansarda su skirtingais nuolydžiais | IŠORĖ | iš dalies | mansardinis (laužtinis) stogas; skirtingi nuolydžiai – tikrinti |
| Žiemos sodas | IŠORĖ | iš dalies | šablonuose; patalpos tipas – tikrinti |
| Kampiniai ir panoraminiai langai | IŠORĖ | yra | `N.WIN_STYLES` corner, hst, tall |
<!-- ARCHITEKTURA-P: rašo P (planas / konstrukcija); fable-gen.js šį bloką turi palikti (prašymas FABLE) -->
## Architektūra – planas ir konstrukcija (P)

Kiekvienam: kuriama plane → matosi 3D → įeina į sąmatą → testas. Kainos – esami kodai × daugiklis („prielaida – tikslinama“), kol K neįkainos (prašymai – P ataskaitoje).

| Bruožas | Kaip sukurti plane | 3D | Sąmata | Testas | Būsena |
|---|---|---|---|---|---|
| Arka (anga be durų su lenktu viršumi) | „Durys“ → „Arka (be durų)“; pažymėtai angai be durų – „Arka (lenktas viršus)“, pakilimas cm (`o.arch`) | siena virš lanko (užpildas, angokraštis lanku) | „Arkos lanko įrengimas“ LUB-01 × 2 už lanko m (prielaida) | `tests/p-arch-arka.js` | yra |
| Arkinis langas | pažymėtam langui – „Arkinis viršus“ | lanko užpildas virš lango (rėmas lieka stačiakampis už mūro) | lango kodas × 0,35 ploto priedas (prielaida) | `tests/p-arch-arka.js` | iš dalies (lenkto rėmo 3D nėra) |
| Apvalus kambarys | „Kambarys“ → „Forma: Apvalus kambarys“ (ištempti stačiakampį; 16–48 kraštinių, plotas = π r²) | sienos atkarpomis, plokščias stogas formai | sienos, grindys, apdaila, atskiras plokščias stogas | `tests/p-arch-formos.js` | yra |
| Pusapvalis erkeris (plane) | „Forma: Pusapvalis erkeris“ – plokščia pusė link namo | kaip apvalus; pagrindinis šlaitinis stogas lieka | kaip patalpa + plokščias stogas | `tests/p-arch-formos.js` | yra (erkerio langai / stogelis – IŠORĖ) |
| Įstrižos sienos | „Forma“ (laisvas daugiakampis), „Nusklembtas kampas“, „Aštuonkampis“; viršūnių tempimas | yra | plotai iš `core/areas.js` | `tests/p-arch-formos.js` (l-istriza) | yra (visas namas su įstrižomis – plokščias stogas) |
| Lenkta siena (laisva kreivė, ne kambario forma) | – | – | – | – | nėra |
| Namų liftas per kelis aukštus | FABLE „Namų liftas“ → skydelyje „Per visus aukštus“ (`it.liftTo`) | kabina + stiklinė šachta kiekviename aukšte, angos perdangose | liftas 1 kartą (NAM-LIF-01) + šachtos sienos SIE-06, angų sąramos SIE-07, duobė PAM-04 (prielaida) | `tests/p-arch-liftas.js` | yra |
| Antresolė | patalpos skydelis → „Antresolė“: pusė ir gylis (stačiakampėje patalpoje); „Pridėti laiptus į antresolę“ | grindys, perdanga, turėklas su tarpu ties laiptais; užlipama | plotas – naudingasis, turėklas | `tests/p-arch-dvigubas.js` | yra |
| Dvigubo aukščio erdvė | patalpos skydelis „Įprastos lubos / Dvigubas aukštis“ (prideda viršutinį aukštą, jei jo nėra) | be perdangos ir lubų, turėklas, siena prie kitų patalpų | perdanga ir lubos be tuštumos, turėklas LAI-05 | `tests/p-arch-dvigubas.js` | yra |
| Pusės aukšto lygiai (split-level) | patalpos skydelis „Grindų lygis, cm“ (+150 / −150); pakopos prie durų | podiumas / žemesnės grindys, pakopos, tolygus ėjimas; baldai dar aukšto lygyje (→ I) | lygio konstrukcija ir pakopos (prielaida) | `tests/p-arch-lygiai.js` | yra (baldai – iš dalies) |
| Vidinis kiemas (atriumas) | lauko zona „Atriumas (vidinis kiemas)“ (uždarumo patikra), „Įstiklinti sienas į atriumą“ | kiemas be stogo, panoraminiai langai | lietaus trapas STD-23 (prielaida) | `tests/p-arch-atriumas.js` | yra |
| Kolonos | „Kolona“ įrankis (konstrukcinė plieninė, KOL-01/02) | yra | yra | V2-E5 | iš dalies (dekoratyvinių / mūrinių kolonų nėra) |
<!-- /ARCHITEKTURA-P -->
