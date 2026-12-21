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
| Smulkioji architektūra | Pašto dėžutė | `pasto-dezute` | Antracitas, Juoda, Balta, Nerūdijantis plienas, Raudona, Tamsiai žalia, Corten plienas, Geltona | 40 / 150 / 500 €/vnt. | APL-48 × daugiklis | – | yra |
| Stoginės | Stoginė automobiliui | `stogine-automobiliui` | Antracito aliuminis, Baltas aliuminis, Maumedis, Termo mediena, Juoda, Sidabrinė | 1500 / 3500 / 8000 €/vnt. | APL-44 × daugiklis | – | yra |
| Smulkioji architektūra | Dekoratyvinis šulinys | `sulinys` | Lauko akmuo, medinis stogelis, Raudonos plytos, čerpių stogelis, Rąstinis, Betono žiedai, skardos stogelis, Baltas tinkas, nendrių stogelis, Tamsus akmuo, vario stogelis | 300 / 900 / 2500 €/vnt. | APL-48 × daugiklis | – | yra |
| Želdynai | Gėlynas ir pakelta lysvė | `gelynas-lysve` | Pakelta lysvė, maumedis, Pakelta lysvė, corten plienas, Pakelta lysvė, antracito, Gėlynas, akmenų apvadas, Gėlynas, klinkerio apvadas, Pakelta lysvė, gabionai, Apvalus gėlynas, betono apvadas, Pakelta lysvė, balta, Prieskonių lysvė, termo mediena, Rožynas, plieno apvadas | 60 / 200 / 700 €/vnt. | APL-45 × daugiklis | – | yra |
| Vanduo | Dekoratyvinis tvenkinys | `tvenkinys` | Natūralus, akmenų krantas, Su lelijomis, Japoniškas, tamsūs akmenys, Smėlio krantas, Stačiakampis, betono kraštas, Su medine pakyla | 800 / 2500 / 8000 €/vnt. | APL-52 × daugiklis | – | yra |
| Pirtis | Lauko pirtis (namelis) | `lauko-pirtis` | Eglės rąstai, Termo mediena, Juodai deginta, Maumedis, Pilka, Skandinaviška raudona | 6000 / 12000 / 25000 €/vnt. | APL-55 × daugiklis | – | yra |
| Vaikams | Sūpynės | `supynes` | Medinės, žalios sėdynės, Medinės, mėlynos sėdynės, Metalinės, raudonos sėdynės, Metalinės, geltonos sėdynės, Baltos, rožinės sėdynės, Termo mediena, juodos sėdynės | 120 / 350 / 900 €/vnt. | APL-16 × daugiklis | – | yra |
| Vaikams | Batutas | `batutas` | Žalias, Mėlynas, Juodas, Oranžinis, Rožinis, Geltonas | 150 / 400 / 1200 €/vnt. | APL-15 × daugiklis | – | yra |
| Vaikams | Smėlio dėžė | `smelio-deze` | Natūrali mediena, Termo mediena, Žalia, Mėlyna, Balta, Raudona | 50 / 150 / 450 €/vnt. | APL-45 × daugiklis | – | yra |
| Gyvūnams | Šuns voljeras su būda | `suns-voljeras` | Cinkuotas, medinė būda, Antracito, termo būda, Juodas, pilka būda, Žalias, medinė būda, Cinkuotas, raudona būda, Antracito, balta būda | 300 / 900 / 2500 €/vnt. | APL-53 × daugiklis | – | yra |
| Ūkis | Sodo sandėliukas | `sodo-sandeliukas` | Maumedis, Antracito skarda, Skandinaviška raudona, Pilka, Žalia, Balta, Juoda | 500 / 1500 / 4500 €/vnt. | APL-44 × daugiklis | – | yra |
| Veja | Automatinė laistymo sistema | `laistymo-sistema` | Žali purkštuvai, Juodi purkštuvai, Nerūdijančio plieno, Rudi purkštuvai, Pilki purkštuvai | 800 / 1800 / 3500 €/vnt. | APL-48 × daugiklis | – | yra |
| Stoginės | Dviračių stoginė su laikikliais | `dviraciu-stogine` | Antracito, Cinkuota, Maumedžio, Juoda, Žalia, Balta | 400 / 1200 / 3000 €/vnt. | APL-44 × daugiklis | – | yra |
| Želdynai | Gyvatvorė (3 m atkarpa) | `gyvatvore` | Tujos, Buksmedžiai (žema), Ligustrai, Kukmedžiai, Skroblai, Bukai (rudeninė), Lauravyšnės, Raugerškiai raudoni, Forzitijos (žydinčios), Mišri laisva | 60 / 150 / 400 €/vnt. | APL-45 × daugiklis | – | yra |
| Reljefas | Atraminė sienutė (3 m atkarpa) | `atramine-sienute` | Gabionai, Betono blokeliai, Skaldytas akmuo, Klinkerio plytos, Corten plienas, Mediniai rąsteliai, Monolitinis betonas, Smiltainis | 250 / 600 / 1500 €/vnt. | APL-48 × daugiklis | – | yra |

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
| Šildymas | Radiatorius (plokštinis, dizaino, retro) | `radiatorius` | Plokštinis baltas, Plokštinis antracito, Plokštinis juodas, Plokštinis pilkas, Vertikalus dizaino baltas, Vertikalus dizaino juodas, Vertikalus dizaino vario, Retro ketinis kreminis, Retro ketinis juodas, Vertikalus veidrodinis | 120 / 320 / 900 €/vnt. | INZ-21 × daugiklis | – | yra |
| Šildymas | Dujinis kondensacinis katilas | `dujinis-katilas` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 1200 / 2200 / 3800 €/vnt. | INZ-22 × daugiklis | – | yra |
| Šildymas | Kieto kuro (granulinis) katilas | `kieto-kuro-katilas` | Raudonas, Mėlynas, Žalias, Pilkas, Juodas, Oranžinis | 1800 / 3500 / 6500 €/vnt. | INZ-33 × daugiklis | – | yra |
| Energija | Saulės kolektorius (karštam vandeniui) | `saules-kolektorius` | Plokščias, juodas rėmas, Plokščias, sidabro rėmas, Plokščias, mėlynas absorberis, Plokščias, antracito rėmas, Plokščias, bronzinis rėmas, Plokščias, baltas rėmas | 900 / 1800 / 3500 €/vnt. | INZ-34 × daugiklis | – | yra |
| Garsas | Namų garso sistema (kolonėlės) | `garso-sistema` | Juoda, Balta, Riešuto, Ąžuolo, Pilka, Vyšnios | 300 / 1200 / 5000 €/vnt. | BAL-34 × daugiklis | – | yra |
| Vanduo | Lietaus vandens surinkimo talpa | `lietaus-talpa` | Žalia, Antracito, Smėlio, Terakotos, Pilka, Medžio imitacija | 150 / 600 / 2500 €/vnt. | APL-50 × daugiklis | – | yra |
| Vanduo | Nuotekų valymo įrenginys | `nuoteku-valymas` | Žalias dangtis, Juodas dangtis, Pilkas dangtis, Rudas dangtis, Dekoratyvinis akmuo, Betoninis dangtis | 1800 / 3200 / 5500 €/vnt. | INZ-05 × daugiklis | – | yra |
| Šildymas | Geoterminis šilumos siurblys | `geoterminis-siurblys` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 9000 / 14000 / 20000 €/vnt. | INZ-31 × daugiklis | – | yra |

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

## Grindys (nauji tipai)

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Parketas | Parketo mozaika | `grindys-parketo-mozaika` | Ąžuolas, Šviesus ąžuolas, Riešutas, Rūkytas ąžuolas, Uosis, Vyšnia, Bukas | 55 / 85 / 130 €/m² | GRI-04 × daugiklis | – | yra |
| Parketas | Meniškas (rūmų) parketas | `grindys-meniskas-parketas` | Ąžuolas su riešutu, Šviesus ąžuolas su rūkytu, Riešutas su klevu, Vyšnia su venge, Uosis su ąžuolu, Rūkytas ąžuolas su auksiniu | 120 / 190 / 320 €/m² | GRI-08 × daugiklis | – | yra |
| Masyvas | Masyvo lentos | `grindys-masyvo-lentos` | Ąžuolas natūralus, Ąžuolas balintas, Ąžuolas rūkytas, Uosis, Maumedis, Pušis, Riešutas, Tikmedis, Termo uosis, Juodas ąžuolas | 60 / 95 / 150 €/m² | GRI-04 × daugiklis | – | yra |
| Terasos danga | Terasinės termomedienos lentos | `grindys-terasa-termomediena` | Termo uosis, Termo pušis, Termo eglė, Termo drebulė, Termo ąžuolas, Termo beržas, Termo radiata, Termo uosis tamsus, Termo pušis pilkėjanti, Termo bambukas | 70 / 105 / 160 €/m² | APL-06 × daugiklis | – | yra |
| Plytelės | Klinkerio grindų plytelės | `grindys-klinkeris` | Raudonos, Rudos, Geltonos, Pilkos, Antracito, Margos senovinės, Smėlio | 45 / 70 / 110 €/m² | GRI-08 × daugiklis | – | yra |
| Epoksidinės | Epoksidinės 3D grindys su piešiniu | `grindys-epoksidas-3d` | Vandenyno bangos, Smėlio kopos, Debesys, Tropikų lapai, Geometrija, Juoda ir auksas, Lagūna | 140 / 220 / 360 €/m² | GRI-08 × daugiklis | – | yra |
| Techninės | Pakeliamos (techninės) grindys | `grindys-pakeliamos` | Pilkas PVC, Antracito kiliminė, Ąžuolo HPL, Balta, Akmens masė, Juodas linoleumas | 55 / 85 / 130 €/m² | GRI-04 × daugiklis | – | yra |

## Sienos (nauji tipai)

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Stiklas ir veidrodis | Stiklo blokelių siena | `sienos-stiklo-blokeliai` | Skaidrūs, Matiniai balti, Žalsvi, Mėlyni, Gintaro, Dūminiai pilki, Rožiniai | 120 / 180 / 260 €/m² | SAP-04 × daugiklis | – | yra |
| Tapetai | Fototapetai | `sienos-fototapetai` | Kalnai auštant, Kalnai rūke, Miškas rūke, Rudeninis miškas, Miestas naktį, Miestas saulėlydyje, Jūros bangos, Smėlio kopos, Tropikų lapai, Tamsūs lapai, Geometrija pastelinė, Geometrija juoda ir auksas, Dangus su debesimis | 30 / 55 / 95 €/m² | SAP-03 × daugiklis | – | yra |
| Dekoratyvinis tinkas | Travertino tinkas | `sienos-travertino-tinkas` | Dramblio kaulo, Smėlio, Romos klasika, Riešuto, Sidabrinis, Pilkas, Baltas, Rožinis, Auksinis, Grafitas | 45 / 75 / 120 €/m² | SAP-05 × daugiklis | – | yra |

## Fasadai

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Žalias fasadas | Žalias fasadas (vertikalus sodas) | `fasadas-zalias` | Gebenės, Mišrus su žiedais, Paparčiai, Laukinės vynuogės rudenį, Šilokai, Žolės ir viksvos, Samanos | 180 / 320 / 520 €/m² | FAS-01 × daugiklis | – | yra |
| Mediena | Medinis fasadas – dailylentės | `fasadas-mediena` | Maumedis, Termo pušis, Kedras, Degintas medis (juodas), Maumedis pilkėjantis, Eglė dažyta balta, Skandinaviška raudona, Antracito, Alyvuogių žalia, Ąžuolas | 65 / 100 / 160 €/m² | FAS-02 × daugiklis | – | yra |
| Akmuo | Natūralaus akmens fasadas | `fasadas-akmuo` | Smiltainis, Kalkakmenis, Pilkas granitas, Tamsus skalūnas, Rudas lauko akmuo, Travertinas, Bazaltas, Dolomitas, Rausvas smiltainis, Baltas marmuras | 110 / 170 / 260 €/m² | FAS-01 × daugiklis | – | yra |
| Skarda | Skardos fasadas (falcinė skarda) | `fasadas-skarda` | Antracitas, Juoda, Sidabrinė, Grafitas, Ruda, Raudona (čerpių), Tamsiai žalia, Balta, Vario, Cinko pilka | 55 / 85 / 140 €/m² | FAS-02 × daugiklis | – | yra |
| Plokštės | HPL plokščių fasadas | `fasadas-hpl` | Balta, Antracitas, Šviesiai pilka, Smėlio, Terakota, Ąžuolo imitacija, Tamsiai mėlyna, Alyvuogių, Juoda, Geltona | 90 / 140 / 210 €/m² | FAS-01 × daugiklis | – | yra |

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
| Gartraukiai | Gartraukis | `gartraukis` | Kamininis, nerūdijantis plienas, Kamininis, juodas, Kamininis, baltas, Pasviręs, juodas stiklas, Pasviręs, baltas stiklas, Salos cilindrinis, plienas, Salos cilindrinis, juodas, Įmontuojamas, plienas | 120 / 400 / 1200 €/vnt. | BAL-34 × daugiklis | – | yra |
| Plautuvės | Virtuvės plautuvė su maišytuvu | `plautuve-maisytuvas` | Nerūdijantis plienas, Juodas granitas, Baltas granitas, Pilkas granitas, Smėlio granitas, Keramika balta, Vario, Aukso, Grafito su juodu maišytuvu, Plienas su ištraukiamu maišytuvu | 120 / 350 / 1100 €/vnt. | BAL-34 × daugiklis | – | yra |
| Kaitlentės | Indukcinė kaitlentė | `indukcine-kaitlente` | Juodas stiklas, Baltas stiklas, Pilkas stiklas, Juodas su plieno rėmu, Juodas su vario rėmu, Grafito matinis | 200 / 500 / 1500 €/vnt. | BAL-34 × daugiklis | – | yra |

## Vonios įranga

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Dušai | Dušo sistema su lietaus galva | `lietaus-galva` | Chromas, Juoda matinė, Šlifuotas auksas, Šlifuotas nikelis, Varis, Balta, Grafitas | 150 / 400 / 1200 €/vnt. | INZ-24 × daugiklis | – | yra |
| Skalbykla | Skalbyklos komplektas (skalbyklė, džiovyklė, spintelės) | `skalbykla` | Kolona, baltos spintelės, Kolona, ąžuolo spintelės, Kolona, antracito spintelės, Kolona, šalavijo spintelės, Kolona, mėlynos spintelės, Greta, baltos spintelės, Greta, ąžuolo spintelės, Greta, antracito spintelės, Greta, šalavijo spintelės, Greta, smėlio spintelės | 900 / 1800 / 3500 €/vnt. | BAL-34 × daugiklis | – | yra |
| Šildymas | Rankšluosčių džiovintuvas (gyvatukas) | `ranksluosciu-dziovintuvas` | Chromas, Baltas, Juodas matinis, Antracitas, Šlifuotas auksas, Varis, Šlifuotas nikelis, Grafitas | 60 / 180 / 500 €/vnt. | INZ-21 × daugiklis | – | yra |
| Klozetai | Išmanus klozetas (su bidė funkcija) | `ismanus-klozetas` | Baltas blizgus, Baltas matinis, Juodas matinis, Pilkas, Smėlio, Baltas su aukso detalėmis | 700 / 1600 / 4000 €/vnt. | INZ-24 × daugiklis | – | yra |

## Dekoras

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Lubų dekoras | Lubų rozetė | `lubu-rozete` | Balta, Dramblio kaulo, Balta su auksu, Pilka, Juoda su auksu, Sendinta | 15 / 40 / 120 €/vnt. | BAL-34 × daugiklis | – | yra |
| Veidrodžiai | Sieninis veidrodis | `veidrodis` | Apvalus, juodas rėmas, Apvalus, platus aukso rėmas, Stačiakampis, ąžuolo rėmas, Arkinis, juodas rėmas, Ovalus, žalvario rėmas, Saulės formos, aukso, Šešiakampis, vario rėmas, Pilno ūgio, baltas rėmas, Be rėmo su LED, Langų tipo, antracito rėmas | 40 / 150 / 500 €/vnt. | BAL-34 × daugiklis | – | yra |
| Augalai | Kambariniai augalai vazone | `augalas` | Fikusas, baltas vazonas, Monstera, terakotos vazonas, Palmė, pintas krepšys, Sansevjera, juodas vazonas, Kaktusas, betono vazonas, Alyvmedis, pilkas vazonas, Bambukas, antracito vazonas, Papartis, mėlynas vazonas, Sukulentai, smėlio vazonėliai, Orchidėja, stiklo vazonas | 20 / 80 / 300 €/vnt. | BAL-34 × daugiklis | – | yra |
| Paveikslai | Paveikslai ir plakatai | `paveikslas` | Abstrakcija, juodas rėmas, Peizažas, ąžuolo rėmas, Apskritimai, baltas rėmas, Linijos, aukso rėmas, Triptikas, be rėmo, Galerijos siena, juodi rėmai, Juodai balta fotografija, Botanika, riešuto rėmas, Geometrija, vario rėmas, Didelė drobė, sidabro rėmas | 20 / 90 / 400 €/vnt. | BAL-34 × daugiklis | – | yra |
| Vazos | Dekoratyvinė vaza | `vaza` | Aukšta balta keramika, Pilvota terakota, Juoda matinė, Mėlyna glazūra, Stiklo cilindras, Smėlio amfora, Žalia butelio forma, Aukso rutulys, Pilka betono, Rožinė siauru kaklu | 10 / 40 / 180 €/vnt. | BAL-34 × daugiklis | – | yra |
| Užuolaidos | Užuolaidos su karnizu | `uzuolaidos` | Lino smėlio, Aksomo smaragdinės, Aksomo tamsiai mėlynos, Baltos dieninės, Pilkos užtemdančios, Terakotos, Pudros rožinės, Garstyčių, Grafito, Alyvuogių | 40 / 150 / 600 €/vnt. | BAL-34 × daugiklis | – | yra |
| Knygos | Knygos ir žurnalai (dekoras) | `knygos` | Krūvelė, spalvota, Krūvelė, neutrali, Eilė su laikikliais, mėlyna, Eilė su laikikliais, žalia, Meno albumai, Žurnalų krūva, Senovinės odinės, Vaikiškos, Juodai baltos, Pastelinės | 15 / 60 / 250 €/vnt. | BAL-34 × daugiklis | – | yra |

## Lauko dangos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Takai ir aikštelės | Asfalto danga | `lauko-asfaltas` | Juodas, Tamsiai pilkas, Raudonas (spalvotas), Su šviesiu užpildu, Rudas, Žalias (sporto) | 25 / 38 / 55 €/m² | APL-03 × daugiklis | – | yra |
| Takai ir aikštelės | Betoninės trinkelės | `lauko-trinkeles` | Pilkos, Antracito, Raudonos, Smėlio, Rudos margos, Baltos, Grafito ir pilkos, Klinkerio raudonos, Geltonos, Senamiesčio margos | 40 / 60 / 95 €/m² | APL-03 × daugiklis | – | yra |
| Takai ir aikštelės | Žvyro ir skaldos danga | `lauko-zvyras` | Pilka skalda, Granito skalda, Balta marmuro skalda, Upės žvirgždas, Rausva skalda, Juodas bazaltas, Geltonas žvyras, Dolomito skalda, Smėlio žvirgždas, Marga skalda | 12 / 20 / 35 €/m² | APL-04 × daugiklis | – | yra |
| Veja | Veja – sėta, ruloninė ir dirbtinė | `lauko-veja` | Veja sėta, Veja ruloninė, Veja sportinė, Veja – pievų mišinys, Veja su dobilais, Veja dirbtinė 20 mm, Veja dirbtinė 40 mm, Veja sausrai atspari, Veja pavėsiui, Veja dekoratyvinė šviesi | 4 / 9 / 28 €/m² | APL-05 × daugiklis | – | yra |
| Takai ir aikštelės | Guminė žaidimų aikštelių danga | `lauko-gumine-danga` | Raudona, Žalia, Mėlyna, Geltona, Pilka, Juoda su spalvotais taškais | 35 / 55 / 80 €/m² | APL-03 × daugiklis | – | yra |

## Stogai

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Žalias stogas | Žalias stogas (apželdintas) | `stogas-zalias` | Sedumų kilimas, Sedumai su žiedais, Žolių stogas, Samanų stogas, Pievų gėlės, Čiobreliai, Rudeninis sedumas, Šilokai geltoni, Mišrus ekstensyvus, Intensyvus su krūmais | 60 / 95 / 150 €/m² | STD-04 × daugiklis | – | yra |
| Nendrės | Nendrių stogas | `stogas-nendres` | Šviežios auksinės, Natūralios, Patamsėjusios, Pilkėjančios, Su samanomis, Tamsios | 90 / 140 / 210 €/m² | STD-04 × daugiklis | – | yra |

## Langų priedai

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Apsauga nuo saulės | Roletai | `roletai` | Balti, Smėlio, Šviesiai pilki, Grafito, Juodi (visiško užtemdymo), Šalavijo žali, Tamsiai mėlyni, Terakotos, Pudros rožiniai, Garstyčių | 25 / 70 / 220 €/vnt. | BAL-34 × daugiklis | – | yra |
| Apsauga nuo saulės | Vidaus žaliuzės | `vidaus-zaliuzes` | Baltos, Sidabrinės, Antracito, Juodos, Ąžuolo, Riešuto, Bambuko, Smėlio, Šviesiai pilkos, Balintos medienos | 30 / 90 / 260 €/vnt. | BAL-34 × daugiklis | – | yra |

## Šviestuvai

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Liustros | Liustra (sietynas) | `liustra` | Žiedo formos, juoda, Trijų žiedų, aukso, Sputnik, žalvario, Klasikinė su žvakėmis, juoda, Krištolinė, chromas, Linijinė, juoda, Rutulių kekė, žalvario, Žiedo formos, balta, Sputnik, juoda, Klasikinė su žvakėmis, bronzos | 80 / 350 / 1800 €/vnt. | BAL-34 × daugiklis | – | yra |
| Bėgelių sistemos | Bėgelių ir magnetinės šviestuvų sistemos | `begeliu-sistema` | Bėgelis, 3 prožektoriai, juodas, Bėgelis, 4 prožektoriai, baltas, Bėgelis, 5 prožektorių, juodas, Bėgelis, 3 prožektoriai, aukso, Bėgelis, 4 prožektoriai, pilkas, Magnetinė, linijinė, juoda, Magnetinė, linijinė, balta, Magnetinė, mišri, juoda, Magnetinė, taškinė, juoda, Magnetinė, mišri, balta | 90 / 280 / 900 €/vnt. | BAL-34 × daugiklis | – | yra |
| LED juostos | LED juosta su profiliu | `led-juosta` | Šilta balta 2700 K, Neutrali balta 4000 K, Šalta balta 6000 K, Mėlyna, Raudona, Žalia, Violetinė, Gintaro, Rožinė, Žydra | 15 / 45 / 140 €/vnt. | BAL-34 × daugiklis | – | yra |

## Laiptai

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Kopėčios | Kopėčios į palėpę su liuku | `kopecios-i-palepe` | Pušis, Balta, Bukas, Aliuminis, Antracitas, Ąžuolas | 150 / 350 / 800 €/vnt. | BAL-34 × daugiklis | – | yra |

## Prieinamumas

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Vonia | Ranktūriai ir turėklai vonioje | `turekliai-vonioje` | Chromas, Baltas, Juodas matinis, Šlifuotas plienas, Mėlynas (kontrastinis), Raudonas (kontrastinis) | 40 / 120 / 350 €/vnt. | INZ-21 × daugiklis | – | yra |
| Judėjimas | Modulinis pandusas | `pandusas` | Aliuminio, Antracito, Betono, Medinis (maumedis), Cinkuoto plieno, Guminis juodas | 400 / 1200 / 3500 €/vnt. | APL-48 × daugiklis | – | yra |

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
| Lauko erdvės | Tvoros | Tvoros ir vartai | `kat:aplinka/tvora` | 31 | yra |

## Koordinatoriaus pradžios sąrašas – kas jau yra programoje (automatinė paieška)

Kiekviena pozicija ieškoma pagal žodžio šaknį: **yra** – tos srities kataloge ≥ 5 variantai su kaina (tikrina testas); **iš dalies** – kataloge 1–4 variantai, rasta tik kitos srities kataloge arba tik programos duomenyse (baldų paletė, medžiagos, skydeliai – be ≥ 5 katalogo variantų su kaina); **nėra** – nerasta niekur. Paieška automatinė – „iš dalies“ eilutes sritys turi patikslinti.

### Grindys

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Epoksidinės vienspalvės | `kat:fable-grindys/epoksidin.*vienspalv` | fable-grindys 21, grindys 7 | yra |
| Epoksidinės metalizuotos | `kat:fable-grindys/metalizuot` | fable-grindys 18, grindys 6 | yra |
| Epoksidinės su dribsniais | `kat:fable-grindys/dribsni` | fable-grindys 18, grindys 6 | yra |
| Epoksidinės 3D (su piešiniu) | `kat:fable-grindys/epoksid.*3d` | fable-grindys 21 | yra |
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
| Linoleumas | `kat:fable-grindys/linoleum` | fable-grindys 21, grindys 6 | yra |
| Kamštis | `kat:fable-grindys/kamst` | fable-grindys 18, grindys 11 | yra |
| Bambukas | `kat:fable-grindys/bambuk` | fable-grindys 21, grindys 5 | yra |
| Keraminės plytelės | `kat:grindys/keramik,plytel` | grindys 229, fable-grindys 21 | yra |
| Akmens masė | `kat:grindys/akmens mas` | grindys 51, fable-grindys 3 | yra |
| Klinkerio plytelės | `kat:fable-grindys/klinker` | fable-grindys 21 | yra |
| Mozaika | `kat:fable-grindys/mozaik` | fable-grindys 21, grindys 7 | yra |
| Marmuras | `kat:fable-grindys/marmur` | fable-grindys 21, grindys 19 | yra |
| Granitas | `kat:grindys/granit` | grindys 6 | yra |
| Travertinas | `kat:grindys/travertin` | grindys 10 | yra |
| Kiliminė danga | `kat:fable-grindys/kilimin` | fable-grindys 21, grindys 18 | yra |
| Guminė sporto danga | `kat:fable-grindys/gumin` | fable-grindys 18, grindys 12 | yra |
| Terasinės lentos WPC | `kat:fable-grindys/wpc` | fable-grindys 18, grindys 6 | yra |
| Terasinės lentos – maumedis | `kat:grindys/maumed` | grindys 7, fable-grindys 6 | yra |
| Terasinės lentos – termomediena | `kat:fable-grindys/termo` | fable-grindys 36, grindys 1 | yra |
| Pakeliamos grindys | `kat:fable-grindys/pakeliam` | fable-grindys 18 | yra |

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
| Karnizai ir moldingai | – | kitos srities kataloge: stogai 31, fable-iranga 30 | iš dalies |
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
| Medinės lubos | `kat:fable-lubos/medin,dailylent` | fable-lubos 36, fable-iranga 27, lubos 19 | yra |
| Dekoratyvinės ir atviros sijos | `kat:fable-lubos/sijos,sija` | fable-lubos 18, lubos 6 | yra |
| Kasetinės | `kat:fable-lubos/kasetin` | fable-lubos 18, lubos 8 | yra |
| Lamelės (lentjuostės) | `kat:fable-lubos/lentjuos,lamel` | fable-lubos 18, lubos 8 | yra |
| Betoninės loft | `kat:fable-iranga/beton` | fable-iranga 51, fable-lubos 18, lubos 9 | yra |
| Skliautai | – | kataloge tik lubos 1 | iš dalies |
| Lubų rozetės | `kat:fable-iranga/lubu rozet` | fable-iranga 18 | yra |

### Langai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| PVC langai | `kat:langai/pvc` | langai 87 | yra |
| Mediniai langai | `kat:langai/medin` | langai 40 | yra |
| Aliuminio langai | `kat:langai/aliumin` | langai 90 | yra |
| Arkiniai | – | kitos srities kataloge: fable-iranga 3 | iš dalies |
| Apvalūs | – | kitos srities kataloge: baldai 12, fable-iranga 9 | iš dalies |
| Trikampiai | – | programos duomenyse (ne kataloge) | iš dalies |
| Panoraminiai | `kat:langai/panoramin` | langai 15 | yra |
| Kampiniai | – | kitos srities kataloge: baldai 22, vonios 1 | iš dalies |
| Stoglangiai | – | programos duomenyse (ne kataloge) | iš dalies |
| Švieslangiai | – | – | nėra |
| Stumdomos HS sistemos | `kat:langai/hst,stumdom` | langai 15 | yra |
| Sulankstomos sistemos | – | kitos srities kataloge: baldai 3, iranga 2 | iš dalies |
| Prancūziški balkonai | – | kitos srities kataloge: grindys 37 | iš dalies |
| Langinės | `kat:fable-iranga/langin` | fable-iranga 30 | yra |
| Žaliuzės | `kat:fable-iranga/zaliuz` | fable-iranga 54, dekoras 6 | yra |
| Roletai | `kat:fable-iranga/rolet` | fable-iranga 30, dekoras 19 | yra |
| Išorinės žaliuzės | `kat:fable-iranga/isorin.*zaliuz,fasadin.*zaliuz` | fable-iranga 24 | yra |
| Tinkleliai | – | programos duomenyse (ne kataloge) | iš dalies |
| Palangės | – | programos duomenyse (ne kataloge) | iš dalies |

### Durys

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Lauko durys | `kat:durys/lauko` | durys 150, fable-iranga 99, fable-durys 30 | yra |
| Vidaus varstomos | `kat:durys/vidaus` | durys 233, fable-iranga 48 | yra |
| Stumdomos durys | `kat:durys/stumdom` | durys 39 | yra |
| Paslėptos durys | `kat:durys/paslept,slapt` | durys 26 | yra |
| Sulankstomos durys | – | kitos srities kataloge: baldai 3, iranga 2 | iš dalies |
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
| Turėklai – stiklas | `kat:fable-iranga/stikl` | fable-iranga 45, laiptai 19, turekliai 12 | yra |
| Turėklai – metalas | `kat:laiptai/metal,stryp` | laiptai 39, turekliai 17, fable-iranga 12 | yra |
| Turėklai – medis | `kat:fable-iranga/medin,balustr` | fable-iranga 27, laiptai 11, turekliai 5 | yra |
| Turėklai – lynai | – | kataloge tik turekliai 2 | iš dalies |
| Liftas | `kat:fable-iranga/liftas` | fable-iranga 18 | yra |
| Kopėčios į palėpę | `kat:fable-iranga/kopec` | fable-iranga 18 | yra |

### Virtuvė

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Fasadai | `kat:virtuves/fasad,virtuv` | virtuves 283, virtuves-priedai 100, fable-iranga 72, baldai 3 | yra |
| Stalviršis – kvarcas | `kat:virtuves/kvarc` | virtuves 81 | yra |
| Stalviršis – granitas | `kat:virtuves/granit` | virtuves 35, fable-iranga 18 | yra |
| Stalviršis – medis | `kat:virtuves/stalvirs.*(azuol,medzio,medis),medzio masyvo stalvirs` | virtuves 71 | yra |
| Stalviršis – HPL | `kat:virtuves/hpl,laminuot` | virtuves 55 | yra |
| Stalviršis – nerūdijantis plienas | `kat:fable-iranga/nerudijan` | fable-iranga 33, virtuves 20, virtuves-priedai 7 | yra |
| Stalviršis – betonas | `kat:fable-iranga/beton` | fable-iranga 51, virtuves 36, baldai 1 | yra |
| Sala | `kat:virtuves/sala,su sala` | virtuves 71, fable-iranga 9 | yra |
| Baras | `kat:fable-iranga/baras,baro` | fable-iranga 18, baldai 5 | yra |
| Orkaitė | `kat:virtuves-priedai/orkait` | virtuves-priedai 24 | yra |
| Indukcinė kaitlentė | `kat:fable-iranga/indukcin` | fable-iranga 18, virtuves-priedai 2 | yra |
| Dujinė kaitlentė | `kat:fable-iranga/dujin.*kaitlent` | fable-iranga 18 | yra |
| Gartraukis | `kat:fable-iranga/gartrauk` | fable-iranga 24 | yra |
| Šaldytuvas | `kat:virtuves-priedai/saldytuv` | virtuves-priedai 32 | yra |
| Vyno šaldytuvas | `kat:fable-iranga/vyno` | fable-iranga 18, virtuves-priedai 2 | yra |
| Indaplovė | `kat:virtuves-priedai/indaplov` | virtuves-priedai 22 | yra |
| Įmontuojamas kavos aparatas | `kat:fable-iranga/kavos apar` | fable-iranga 18 | yra |
| Plautuvės | `kat:fable-iranga/plautuv` | fable-iranga 30 | yra |
| Maišytuvai | `kat:fable-iranga/maisytuv` | fable-iranga 30 | yra |
| Sienelė (virtuvės skydas) | `kat:fable-sienos/sienel,stiklo plokst` | fable-sienos 21 | yra |
| Sandėliukas | `kat:fable-iranga/sandeliuk` | fable-iranga 21 | yra |

### Vonia

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Vonia įmontuojama | `kat:vonios/vonia` | vonios 74, fable-iranga 18 | yra |
| Vonia laisvai stovinti | `kat:vonios/laisvai pastatom,laisvai stov` | vonios 17 | yra |
| Sūkurinė vonia | `kat:fable-iranga/sukurin` | fable-iranga 18 | yra |
| Dušo kabina | `kat:vonios/dus` | vonios 87, fable-iranga 57 | yra |
| Walk-in dušas | `kat:vonios/walk,be padeklo` | vonios 14 | yra |
| Lietaus galva | `kat:fable-iranga/lietaus galv` | fable-iranga 21 | yra |
| Pakabinamas klozetas | `kat:vonios/pakabinamas unitaz` | vonios 82 | yra |
| Bidė | `kat:vonios/bide` | vonios 41, fable-iranga 18 | yra |
| Išmanus klozetas | `kat:fable-iranga/ismanus klozet,ismanusis unitaz` | fable-iranga 18 | yra |
| Praustuvai | `kat:vonios/praustuv` | vonios 96 | yra |
| Veidrodžiai su LED | `kat:fable-iranga/veidrod` | fable-iranga 36, vonios 7 | yra |
| Rankšluosčių džiovintuvai | `kat:fable-iranga/dziovintuv,gyvatuk` | fable-iranga 24 | yra |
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
| Bėgelių ir magnetinės sistemos | `kat:fable-iranga/begel,magnetin` | fable-iranga 30, sviestuvai 4 | yra |
| LED juostos | `kat:fable-iranga/led juost` | fable-iranga 30 | yra |
| Liustros | `kat:fable-iranga/liustr,sietyn` | fable-iranga 30, sviestuvai 3 | yra |
| Lauko šviestuvai | `kat:sviestuvai/lauko` | sviestuvai 16 | yra |
| Jungikliai ir rozetės | `kat:sviestuvai/jungikl,rozet,kistukin` | sviestuvai 8 | yra |

### Dekoras

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Užuolaidos | `kat:dekoras/uzuolaid` | dekoras 34, fable-iranga 30 | yra |
| Kilimai | `kat:baldai/kilim` | baldai 55, dekoras 22 | yra |
| Paveikslai | `kat:fable-iranga/paveiksl` | fable-iranga 30, dekoras 8 | yra |
| Veidrodžiai | `kat:fable-iranga/veidrod` | fable-iranga 36, dekoras 3, baldai 1 | yra |
| Augalai | `kat:fable-iranga/augal` | fable-iranga 30, baldai 2, dekoras 1 | yra |
| Akvariumas | `kat:fable-iranga/akvarium` | fable-iranga 18 | yra |
| Knygos | `kat:fable-iranga/knygos ir,knygu rinkin` | fable-iranga 30 | yra |
| Vazos | `kat:fable-iranga/vaza,vazos` | fable-iranga 30 | yra |

### Inžinerija

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Šilumos siurblys oras–vanduo | `kat:fable-iranga/silumos siurbl` | fable-iranga 36 | yra |
| Šilumos siurblys geoterminis | `kat:fable-iranga/geotermin` | fable-iranga 18 | yra |
| Dujinis katilas | `kat:fable-iranga/dujinis.*katil` | fable-iranga 18 | yra |
| Kieto kuro katilas | `kat:fable-iranga/kieto kuro,granuliu katil,granulinis` | fable-iranga 18 | yra |
| Grindinis šildymas | – | programos duomenyse (ne kataloge) | iš dalies |
| Radiatoriai | `kat:fable-iranga/radiator` | fable-iranga 30 | yra |
| Grindiniai konvektoriai | `kat:fable-iranga/konvektor` | fable-iranga 18 | yra |
| Rekuperatorius | `kat:fable-iranga/rekuperator` | fable-iranga 18 | yra |
| Kondicionieriai | `kat:fable-iranga/kondicion` | fable-iranga 18 | yra |
| Saulės elektrinė su baterija | `kat:fable-iranga/saules elektrin` | fable-iranga 18 | yra |
| Energijos kaupiklis | `kat:fable-iranga/kaupikl` | fable-iranga 18 | yra |
| Saulės kolektoriai | `kat:fable-iranga/kolektor` | fable-iranga 18 | yra |
| Vandens filtrai | `kat:fable-iranga/filtr` | fable-iranga 18 | yra |
| Nuotekų valymas | `kat:fable-iranga/nuotek` | fable-iranga 18 | yra |
| Lietaus vandens surinkimas | `kat:fable-iranga/lietaus vand` | fable-iranga 18 | yra |
| Elektromobilio stotelė | `kat:fable-iranga/elektromobil` | fable-iranga 18 | yra |
| Generatorius | `kat:fable-iranga/generator` | fable-iranga 18 | yra |
| Vėjo jėgainė | `kat:fable-iranga/vejo` | fable-iranga 18 | yra |
| Išmanus namas | `kat:fable-iranga/ismani` | fable-iranga 36 | yra |
| Signalizacija ir kameros | `kat:fable-iranga/signalizac,kamer` | fable-iranga 18 | yra |
| Centrinis dulkių siurblys | `kat:fable-iranga/dulkiu siurbl` | fable-iranga 18 | yra |
| Garso sistema | `kat:fable-iranga/garso sistem,kolonel,garsiakalb` | fable-iranga 18 | yra |

### Specialios patalpos

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Sporto salė | `kat:fable-iranga/sporto sal` | fable-iranga 18 | yra |
| Namų kinas | `kat:fable-iranga/kino` | fable-iranga 18 | yra |
| Vyno rūsys | `kat:fable-iranga/vyno` | fable-iranga 18 | yra |
| Biliardo kambarys | `kat:fable-iranga/biliard` | fable-iranga 18 | yra |
| Žaidimų kambarys | `kat:fable-iranga/stalo futbol,stalo tenis,smigin,zaidimu automat` | fable-iranga 72 | yra |
| Dirbtuvės | `kat:fable-iranga/dirbtuv` | fable-iranga 18 | yra |
| Katilinė | `kat:fable-iranga/katil` | fable-iranga 36 | yra |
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
| Fasadas – skarda | `kat:fable-fasadai/skard` | fable-fasadai 30 | yra |
| Fasadas – akmuo | `kat:fable-fasadai/akmuo,akmens` | fable-fasadai 30, fasadai 4 | yra |
| Fasadas – HPL | `kat:fable-fasadai/hpl` | fable-fasadai 30 | yra |
| Žalias fasadas | `kat:fable-fasadai/zalias fasad,vertikalus sod` | fable-fasadai 21 | yra |

### Išorė – stogai

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Stogas – čerpės | `kat:stogai/cerp` | stogai 133 | yra |
| Stogas – klasikinė skarda | `kat:stogai/profiliuot,plienin.*cerp` | stogai 49 | yra |
| Stogas – falcinė skarda | `kat:stogai/klotin,falc,stacios` | stogai 42 | yra |
| Stogas – bituminės | `kat:stogai/bitumin` | stogai 32 | yra |
| Stogas – šiferis | `kat:stogai/sifer` | stogai 7 | yra |
| Stogas – nendrės | `kat:fable-stogai/nendr` | fable-stogai 18 | yra |
| Žalias stogas | `kat:fable-stogai/zalias stog,apzeldint` | fable-stogai 30, stogai 1 | yra |
| Plokščias stogas su terasa | `kat:stogai/plokscias,eksploatuojam` | stogai 22 | yra |
| Lietaus sistema | – | programos duomenyse (ne kataloge) | iš dalies |
| Kaminai | – | kitos srities kataloge: fable-iranga 9, iranga 3 | iš dalies |
| Stogo langai | – | programos duomenyse (ne kataloge) | iš dalies |

### Išorė – kita

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Balkonai | – | programos duomenyse (ne kataloge) | iš dalies |
| Terasos | `kat:fable-iranga/teras` | fable-iranga 30, aplinka 6 | yra |
| Pergolės | `kat:fable-iranga/pergol` | fable-iranga 18, aplinka 4 | yra |
| Stoginės automobiliui | `kat:fable-iranga/stogin` | fable-iranga 36 | yra |
| Markizės | `kat:fable-iranga/markiz` | fable-iranga 30 | yra |
| Erkeriai | – | programos duomenyse (ne kataloge) | iš dalies |

### Sklypas

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Tvora segmentinė | – | kataloge tik aplinka 1 | iš dalies |
| Tvora medinė | `kat:aplinka/tvora.*medin,medin.*tvor` | aplinka 13 | yra |
| Tvora mūro | – | – | nėra |
| Tvora – gabionai | – | kataloge tik aplinka 1 | iš dalies |
| Gyvatvorė | `kat:fable-iranga/gyvatvor` | fable-iranga 30, aplinka 1 | yra |
| Vartai stumdomi | – | kataloge tik aplinka 3 | iš dalies |
| Vartai automatiniai | `kat:fable-iranga/automatin` | fable-iranga 15 | yra |
| Takai – trinkelės | `kat:fable-lauko-dangos/trinkel` | fable-lauko-dangos 30, aplinka 4 | yra |
| Takai – asfaltas | `kat:fable-lauko-dangos/asfalt` | fable-lauko-dangos 18 | yra |
| Takai – žvyras | `kat:fable-lauko-dangos/zvyr,skald` | fable-lauko-dangos 30, fable-iranga 3, aplinka 1 | yra |
| Guminė aikštelių danga | `kat:fable-lauko-dangos/gumin` | fable-lauko-dangos 18, fable-iranga 3 | yra |
| Atraminės sienutės | `kat:fable-iranga/atramin` | fable-iranga 24 | yra |
| Veja | `kat:fable-lauko-dangos/veja ,veja$,vejos` | fable-lauko-dangos 30, aplinka 1 | yra |
| Gėlynai | `kat:fable-iranga/gelyn` | fable-iranga 30 | yra |
| Pakeltos lysvės | `kat:fable-iranga/lysv` | fable-iranga 30 | yra |
| Šiltnamis | `kat:fable-iranga/siltnam` | fable-iranga 18 | yra |
| Tvenkinys | `kat:fable-iranga/tvenkin` | fable-iranga 18 | yra |
| Fontanas | `kat:fable-iranga/fontan` | fable-iranga 18 | yra |
| Baseinas | `kat:fable-iranga/lauko basein` | fable-iranga 18 | yra |
| Kubilas | `kat:fable-iranga/kubil` | fable-iranga 18 | yra |
| Lauko pirtis | `kat:fable-iranga/pirtis-statin,lauko pirt` | fable-iranga 18 | yra |
| Pavėsinė | `kat:fable-iranga/pavesin,pergol` | fable-iranga 18, aplinka 8 | yra |
| Lauko virtuvė ir grilis | `kat:fable-iranga/lauko virtuv,gril` | fable-iranga 18 | yra |
| Laužavietė | `kat:fable-iranga/lauzaviet` | fable-iranga 18 | yra |
| Vaikų aikštelė | `kat:fable-iranga/zaidimu aikstel` | fable-iranga 18, fable-lauko-dangos 18 | yra |
| Sūpynės | `kat:fable-iranga/supyn` | fable-iranga 18 | yra |
| Batutas | `kat:fable-iranga/batut` | fable-iranga 18 | yra |
| Smėlio dėžė | `kat:fable-iranga/smelio dez` | fable-iranga 18 | yra |
| Sporto aikštelė | `kat:fable-iranga/sporto aikstel,krepsin` | fable-iranga 18 | yra |
| Šuns voljeras | `kat:fable-iranga/voljer,suns` | fable-iranga 18 | yra |
| Malkinė | `kat:fable-iranga/malkin[e ]` | fable-iranga 36 | yra |
| Sandėliukas | `kat:fable-iranga/sandeliuk` | fable-iranga 21 | yra |
| Apšvietimas | `kat:sviestuvai/lauko sviestuv,apsviet,lauko` | sviestuvai 16, aplinka 8 | yra |
| Laistymo sistema | `kat:fable-iranga/laistym` | fable-iranga 15 | yra |
| Robotas vejapjovė | `kat:fable-iranga/vejapjov` | fable-iranga 18 | yra |
| Pašto dėžutė | `kat:fable-iranga/pasto dez` | fable-iranga 24 | yra |
| Dviračių stoginė | `kat:fable-iranga/dviraci` | fable-iranga 18 | yra |
| Šulinys | `kat:fable-iranga/sulin,grezin` | fable-iranga 18 | yra |

### Prieinamumas

| Pozicija | Katalogo id | Rasta | Būsena |
|---|---|---|---|
| Pandusai | `kat:fable-iranga/pandus` | fable-iranga 18 | yra |
| Platesnės durys | – | programos duomenyse (ne kataloge) | iš dalies |
| Turėklai vonioje | `kat:fable-iranga/ranktur,turekl.*vonio` | fable-iranga 18 | yra |

## Dar nėra

| Kategorija | Tipas | Pavadinimas | Kam siūloma | Būsena |
|---|---|---|---|---|
| Langai ir durys | Stoglangiai | Šviesos tuneliai (švieslangiai) | IŠORĖ | nėra |
| Inžinerija | Vanduo | Vandens gręžinys | APLINKA | nėra |
| Inžinerija | Energija | Saulės elektrinė ant stogo (moduliai pagal stogo plokštumą) | IŠORĖ | nėra |
| Inžinerija | Automatika | Kiemo vartų automatika (stumdomi, varstomi vartai) | FABLE | nėra |
| Inžinerija | Šildymas | Šildomos lauko dangos, sniego tirpdymas | APLINKA | nėra |
| Inžinerija | Klimatas | Sausintuvas, centrinis kondicionavimas | FABLE | nėra |
| Pramogos | Žaidimų kambarys | Boulingo takelis, pokerio stalas | FABLE | nėra |
| Pramogos | Muzika | Muzikos kambarys, garso izoliacija, įrašų studija | INTERJERAS | nėra |
| Pramogos | Biblioteka | Biblioteka su kopėčiomis | INTERJERAS | nėra |
| Lauko erdvės | Sportas | Lauko treniruokliai | APLINKA | nėra |
| Lauko erdvės | Vanduo | Maudymosi tvenkinys, upelis, kriokliai | APLINKA | nėra |
| Lauko erdvės | Ūkis | Kompostinė | APLINKA | nėra |
| Lauko erdvės | Gyvūnai | Vištidė, bičių aviliai | APLINKA | nėra |
| Saugumas | Priešgaisrinė | Sprinkleriai, dūmų šalinimas | FABLE | nėra |
| Saugumas | Saugykla | Saugus kambarys, slėptuvė | FABLE | nėra |
| Pagalbinės patalpos | Garažas | Dviračių laikikliai | FABLE | nėra |
| Pagalbinės patalpos | Sandėlis | Sandėliuko lentynos, rūsys, šaltasis sandėlis | INTERJERAS | nėra |
| Prieinamumas | Judėjimas | Laiptų keltuvas (neįgaliesiems) | P | nėra |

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
| Dekoratyvinės kolonos / kolonada (fasado, prieangio) | IŠORĖ | yra | grupė „Architektūra“: 12 kolonadų (apvalios, doriškos su frontonu, plieninės, medinės, dvigubos, pilastrai, klinkerio…), plano daiktas, 3D, ARCH-08 |
| Arka / arkada prie fasado | IŠORĖ | yra | 12 variantų (apvali, segmentinė, gotikinė, klinkerio, akmens, su stogu…), plano daiktas, 3D, ARCH-09 |
| Erkeriai | IŠORĖ | iš dalies | stogo dalis (`c-roof.js`), šablonuose |
| Stogo langai su iškyša (frontonėliai) | IŠORĖ | iš dalies | brėžiniuose / apdailoje (`dormer`) |
| Balkonai, prancūziški balkonai | IŠORĖ | iš dalies | `isore-skydelis.js` |
| Stogo terasa | IŠORĖ | yra | stogo tipas „Plokščias su terasa“ |
| Stoglangiai | IŠORĖ | yra | įrankis „Stoglangis“ |
| Prieangis su stogeliu | IŠORĖ | iš dalies | stogelis (`isore-skydelis.js`) |
| Pergolė prie namo | IŠORĖ (+ L) | iš dalies | aplinkos objektas; prie namo sienos – tikrinti |
| Stoginė automobiliui | IŠORĖ (+ L) | iš dalies | plane (`plan2d.js` carport) |
| Mansarda su skirtingais nuolydžiais | IŠORĖ | yra | 12 variantų (apatinis 55–82°, viršutinis 8–40°, lūžio aukštis; `p.roof.mansard`), dormeriai / stoglangiai joje, kaina ARCH-15 (priedas už grindų m²), testas `kokybe-architektura` |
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
