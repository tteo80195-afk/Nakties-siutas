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

## Lauko erdvės

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Lauko virtuvė | Lauko virtuvė su kepsnine | `lauko-virtuve` | Betonas ir nerūdijantis plienas, Juodas plienas ir medis, Baltas tinkas ir akmuo, Klinkerio plytos, Antracitas ir granitas, Smėlio akmuo | 660 / 2750 / 9900 €/vnt. | NAM-LVI-01-E/O/P (K) | APLINKA: sk-virtuve (sklype); iki FABLE: out-kitchen, grill | yra |
| Pergola | Pergola / pavėsinė | `pergola` | Antracito aliuminis, Baltas aliuminis, Maumedis, Termo mediena, Juoda, Pilka | 2178 / 4224 / 5544 €/vnt. | NAM-PER-01-E/O/P × 12 (K) | APLINKA: sk-pergola (sklype); iki FABLE: pergola, gazebo | yra |
| Laužavietė | Laužavietė | `lauzaviete` | Corten plienas, Juodas plienas, Betonas, Lauko akmuo, Klinkeris, Nerūdijantis plienas | 165 / 660 / 2200 €/vnt. | NAM-LAU-01-E/O/P (K) | APLINKA: sk-lauzaviete (sklype); iki FABLE: firepit | yra |
| Šiltnamis | Šiltnamis / oranžerija | `siltnamis` | Sidabro aliuminis, Antracitas, Juodas, Baltas, Žalias, Medinis karkasas | 715 / 1650 / 6600 €/vnt. | NAM-SLT-01-E/O/P (K) | APLINKA: sk-siltnamis (sklype) | yra |
| Vaikams | Vaikų žaidimų aikštelė | `zaidimu-aikstele` | Natūralus medis, žalia, Natūralus medis, mėlyna, Natūralus medis, raudona, Natūralus medis, geltona, Pilkas medis, mėtinė, Baltas medis, rožinė | 825 / 1705 / 3300 €/vnt. | NAM-ZAI-01-E/O/P (K) | APLINKA: sk-aikstele (sklype); iki FABLE: playground, sandbox, swing, trampoline | yra |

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

## Lauko erdvės

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Veja | Robotas vejapjovė su stotele | `robotas-vejapjove` | Pilka, Juoda, Oranžinė, Žalia, Balta, Raudona | 825 / 1155 / 2365 €/vnt. | NAM-ROB-01-E/O/P (K) | APLINKA: sk-robotas (sklype) | yra |

## Pramogos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Žaidimų kambarys | Stalo teniso stalas | `stalo-tenisas` | Mėlynas, Žalias, Juodas, Pilkas, Antracitas (lauko), Raudonas | 250 / 500 / 1200 €/vnt. | BAL-39 × daugiklis | – | yra |
| Žaidimų kambarys | Stalo futbolas | `stalo-futbolas` | Juodas, Ąžuolas, Baltas, Riešutas, Pilkas, Raudonas | 200 / 600 / 1800 €/vnt. | BAL-39 × daugiklis | – | yra |
| Baras | Namų baras | `namu-baras` | Riešutas ir marmuras, Juoda ir žalvaris, Ąžuolas ir betonas, Balta ir ąžuolas, Tamsiai mėlyna ir marmuras, Smaragdinė ir juoda | 1200 / 3500 / 9000 €/vnt. | BAL-34 × daugiklis | – | yra |
| Akvariumas | Akvariumas su spintele | `akvariumas` | Juoda spintelė, Balta spintelė, Ąžuolo spintelė, Riešuto spintelė, Pilka spintelė, Antracito spintelė | 300 / 900 / 3000 €/vnt. | BAL-34 × daugiklis | – | yra |

## Saugumas

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Saugykla | Seifas | `seifas` | Antracitas, Juodas, Pilkas, Baltas, Tamsiai žalias, Bordo | 250 / 700 / 2500 €/vnt. | BAL-34 × daugiklis | – | yra |

## Inžinerija

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Energija | Elektros generatorius | `generatorius` | Geltonas, Raudonas, Žalias, Mėlynas, Pilkas, Juodas | 900 / 2500 / 7000 €/vnt. | INZ-34 × daugiklis | – | yra |

## Pagalbinės patalpos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Garažas | Dirbtuvių stalas su įrankių siena | `dirbtuviu-stalas` | Antracitas, Raudonas, Mėlynas, Pilkas, Juodas, Žalias | 300 / 800 / 2200 €/vnt. | BAL-34 × daugiklis | – | yra |

## Lauko erdvės

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Vanduo | Lauko dušas | `lauko-dusas` | Nerūdijantis plienas, Juodas, Varis, Antracitas, Baltas, Žalvaris | 200 / 600 / 1800 €/vnt. | APL-48 × daugiklis | – | yra |
| Ūkis | Malkinė | `malkine` | Maumedis, Termo mediena, Antracito metalas, Juoda, Pilka, Corten plienas | 250 / 600 / 1500 €/vnt. | APL-44 × daugiklis | – | yra |
| Vanduo | Sodo fontanas | `fontanas` | Šviesus akmuo, Pilkas granitas, Smiltainis, Tamsus bazaltas, Terakota, Corten plienas | 300 / 1200 / 4000 €/vnt. | APL-48 × daugiklis | – | yra |

## Inžinerija

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Automatika | Vaizdo domofonas ir vartų valdymas | `domofonas` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 300 / 800 / 2000 €/vnt. | ELE-21 × daugiklis | – | yra |

## Saugumas

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Priešgaisrinė | Gesintuvas | `gesintuvas` | Raudonas, Chromuotas, Baltas, Juodas, Geltonas, Vario | 40 / 90 / 250 €/vnt. | ELE-21 × daugiklis | – | yra |

## Pramogos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Žaidimų kambarys | Smiginio lenta su spintele | `smiginis` | Juoda, Ąžuolas, Riešutas, Balta, Raudona, Žalia | 40 / 150 / 500 €/vnt. | BAL-34 × daugiklis | – | yra |

## Inžinerija

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Klimatas | Oro drėkintuvas / valytuvas | `oro-drekintuvas` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 80 / 250 / 700 €/vnt. | BAL-34 × daugiklis | – | yra |

## Pagalbinės patalpos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Garažas | Sieninis padangų laikiklis | `padangu-laikiklis` | Antracitas, Juodas, Pilkas, Raudonas, Mėlynas, Cinkuotas | 60 / 150 / 400 €/vnt. | BAL-34 × daugiklis | – | yra |

## Inžinerija

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Energija | Mažoji vėjo jėgainė | `vejo-jegaine` | Balta, Pilka, Antracitas, Juoda, Žalia, Sidabrinė | 1500 / 4000 / 9000 €/vnt. | INZ-34 × daugiklis | – | yra |

## Pramogos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |
|---|---|---|---|---|---|---|---|
| Žaidimų kambarys | Žaidimų automatas (arkada) | `zaidimu-automatas` | Juodas, Raudonas, Mėlynas, Geltonas, Baltas, Violetinis | 600 / 1500 / 3500 €/vnt. | BAL-34 × daugiklis | – | yra |

## Kitų sričių katalogai (buvo programoje iki FABLE)

| Kategorija | Tipas | Pavadinimas | Katalogo id | Variantų | Būsena |
|---|---|---|---|---|---|
| Grindys | Parketas | Parketlentės, eglutė, masyvas | `kat:grindys/parket,eglut,masyv,lent` | 389 | yra |
| Grindys | Laminatas | Laminatas | `kat:grindys/laminat` | 276 | yra |
| Grindys | Vinilas | Vinilas / SPC / LVT | `kat:grindys/vinil,spc,lvt` | 309 | yra |
| Grindys | Plytelės | Grindų plytelės, akmens masė | `kat:grindys/plytel,akmens` | 241 | yra |
| Sienos | Dažai | Dažai (RAL / NCS spalvos) | `kat:sienos/dažai` | 168 | yra |
| Sienos | Tapetai | Tapetai | `kat:sienos/tapet` | 93 | yra |
| Sienos | Plytelės | Sienų plytelės | `kat:sienos/plytel` | 98 | yra |
| Lubos | Lubų sistemos | Gipso kartono, plokščių ir medinės lubos | `kat:lubos/.` | 146 | yra |
| Langai ir durys | Langai | Langai (PVC, medis, aliuminis) | `kat:langai/.` | 217 | yra |
| Langai ir durys | Durys | Lauko, vidaus ir garažo durys | `kat:durys/.` | 398 | yra |
| Konstrukcijos | Laiptai | Laiptai | `kat:laiptai/.` | 76 | yra |
| Konstrukcijos | Turėklai | Turėklai | `kat:turekliai/.` | 39 | yra |
| Konstrukcijos | Stogai | Stogo dangos | `kat:stogai/.` | 245 | yra |
| Konstrukcijos | Fasadai | Fasado apdaila | `kat:fasadai/.` | 57 | yra |
| Virtuvė ir vonia | Virtuvės | Virtuvės komplektai | `kat:virtuves/.` | 283 | yra |
| Virtuvė ir vonia | Vonios | Vonios komplektai ir įranga | `kat:vonios/.` | 185 | yra |
| Baldai ir šviesa | Baldai | Baldai (svetainė, miegamasis, valgomasis, kabinetas, vaikų) | `kat:baldai/.` | 497 | yra |
| Baldai ir šviesa | Šviestuvai | Šviestuvai | `kat:sviestuvai/.` | 163 | yra |
| Lauko erdvės | Tvoros | Tvoros ir vartai | `kat:aplinka/tvora` | 27 | yra |

## Dar nėra

| Kategorija | Tipas | Pavadinimas | Kam siūloma | Būsena |
|---|---|---|---|---|
| Langai ir durys | Apsauga nuo saulės | Roletai, žaliuzės, lauko žaliuzės, markizės | APDAILA / IŠORĖ | nėra |
| Langai ir durys | Stoglangiai | Stoglangiai ir šviesos tuneliai | IŠORĖ | nėra |
| Langai ir durys | Užuolaidos | Užuolaidos ir karnizai | INTERJERAS | nėra |
| Inžinerija | Vanduo | Vandens gręžinys, nuotekų valymo įrenginys (3D) | APLINKA | nėra |
| Inžinerija | Vanduo | Lietaus vandens surinkimas ir laistymo sistema | APLINKA | nėra |
| Inžinerija | Energija | Saulės elektrinė ant stogo (moduliai pagal stogo plokštumą) | IŠORĖ | nėra |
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
