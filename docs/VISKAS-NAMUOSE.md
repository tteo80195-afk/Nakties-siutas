# Viskas namuose

Bendras visų sesijų sąrašas: kategorija → tipas → variantai. Savininko reikalavimas – limito nėra: viskas, kas būna namuose, turi atsirasti produkte.

Būsena: **yra** – kataloge, ≥ 5 variantai, kaina, matosi 3D (tikrina `node tests/fable-viskas.js`); **iš dalies** – trūksta variantų, kainos ar 3D; **nėra** – programoje dar nėra.
Kainos – preliminarios (rinkos orientyras su darbais, 2026 m. gruodis); 3 lygiai: ekonominė / optimali / premium. Stulpelis „Programoje iki FABLE“ – kas buvo anksčiau.
Sritys pasiima savo „nėra“ ir „iš dalies“ eilutes; naujas eilutes prideda į `app/data/katalogas/fable-saltinis.json` (FABLE) arba rašo prašymą `docs/komanda/fable.md`.

<!-- SUGENERUOTA: node tools/fable-gen.js – ranka neredaguoti -->


## Grindys

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Epoksidinės | Epoksidinės grindys – vienspalvės | `grindys-epoksidas-vienspalvis` | Šviesiai pilka, Grafitas, Balta, Smėlio, Mėlyna, Žalia, Antracitas | 35 / 55 / 85 €/m² | fl-epoxy-grey, fl-epoxy-beige, ep-epoksidas – 2–3 spalvos, betono tekstūra | yra |
| Epoksidinės | Epoksidinės grindys – metalizuotos | `grindys-epoksidas-metalizuotas` | Perlo sidabras, Grafitas ir sidabras, Varis, Okeano mėlyna, Auksas ir juoda, Smaragdas | 70 / 110 / 160 €/m² | – | yra |
| Epoksidinės | Epoksidinės grindys – su dribsniais | `grindys-epoksidas-dribsniai` | Pilka, juodi ir balti dribsniai, Smėlio, rudi dribsniai, Mėlyna, balti dribsniai, Grafitas, sidabro dribsniai, Balta, pilki dribsniai, Terakota, kreminiai dribsniai | 45 / 70 / 100 €/m² | – | yra |
| Mikrocementas | Mikrocemento grindys | `grindys-mikrocementas` | Šviesiai pilka, Šilta smėlio, Grafitas, Balta, Taupe, Antracitas | 60 / 90 / 130 €/m² | fl-micro-light/grey/warm, mk-mikrocementas – betono tekstūra | yra |
| Betonas | Poliruotas betonas | `grindys-poliruotas-betonas` | Natūralus pilkas, Šviesus, Tamsus grafitas, Šiltas smėlio, Su atvertu užpildu, Juodas | 40 / 65 / 100 €/m² | – | yra |
| Teracas | Teraco (terrazzo) grindys | `grindys-teracas` | Balta su pilkais, Kreminė su terakota, Pilka su baltais, Juoda su baltais, Rožinė su žaliais, Žalia su kreminiais | 80 / 130 / 220 €/m² | tik teraco plytelės (fl-tile-terrazzo, pt-terrazzo), liejamo teraco nėra | yra |
| Kamštis | Kamštinės grindys | `grindys-kamstis` | Natūralus, Šviesus, Tamsus, Balintas, Pilkas, Juodas | 30 / 50 / 80 €/m² | fl-cork + Egger kamštis – kilimo tekstūra | yra |
| Guminė danga | Guminė danga (sporto salė, garažas) | `grindys-gumine-danga` | Juoda, Juoda su pilkais taškais, Juoda su mėlynais taškais, Juoda su raudonais taškais, Pilka, Žalia | 25 / 45 / 75 €/m² | fl-rubber, gm-guma – viena spalva | yra |
| Linoleumas | Natūralus linoleumas | `grindys-linoleumas` | Pilkas marmurinis, Smėlio, Mėlynas, Žalias, Terakota, Grafitas | 25 / 40 / 60 €/m² | – | yra |
| Kiliminė danga | Kiliminė danga | `grindys-kilimine-danga` | Šviesiai pilka, Smėlio, Grafitas, Tamsiai mėlyna, Tamsiai žalia, Vyno raudona | 15 / 30 / 60 €/m² | – | yra |
| Terasos danga | Terasinės lentos (WPC ar mediena) | `grindys-terasine-lenta` | Maumedis, Termo uosis, WPC pilka, WPC ruda, WPC antracitas, Tikmedis | 45 / 80 / 140 €/m² | – | yra |
| Akmens kilimas | Akmens kilimas (marmuro granulių danga) | `grindys-akmens-kilimas` | Smėlio, Šviesiai pilka, Baltas marmuras, Antracitas, Terakota, Rusva marga | 45 / 70 / 110 €/m² | – | yra |
| Liejamos grindys | Liejamos poliuretaninės grindys | `grindys-poliuretanas` | Šviesiai pilka, Smėlio, Šalavijo žalia, Dangaus mėlyna, Pudros rožinė, Grafitas, Balta | 50 / 75 / 110 €/m² | – | yra |
| Bambukas | Bambuko grindys | `grindys-bambukas` | Natūralus, Karamelinis, Tigrinis, Balintas, Espresso, Juodas | 40 / 60 / 90 €/m² | – | yra |

## Sienos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Dekoratyvinis tinkas | Venecijietiškas dekoratyvinis tinkas | `sienos-dekoratyvinis-tinkas` | Dramblio kaulo, Šiltai pilka, Terakota, Alyvuogių, Mėlynai pilka, Grafitas | 35 / 60 / 110 €/m² | – | yra |
| Mikrocementas | Mikrocementas sienoms | `sienos-mikrocementas` | Šviesiai pilka, Smėlio, Grafitas, Balta, Taupe, Žalsva | 55 / 85 / 120 €/m² | micro-wall – viena spalva | yra |
| Betonas | Betono imitacija (loft) | `sienos-betono-imitacija` | Šviesus betonas, Natūralus, Tamsus, Šiltas, Su klojinio žymėmis, Antracitas | 25 / 45 / 70 €/m² | – | yra |
| Medžio apdaila | Akustinės medinės lentjuostės | `sienos-lentjuostes` | Ąžuolas, Riešutas, Šviesus uosis, Juodas ąžuolas, Pilkas ąžuolas, Balintas ąžuolas | 45 / 80 / 140 €/m² | – | yra |
| Plytos | Klinkerio ir plytų apdaila | `sienos-plytu-apdaila` | Raudonos plytos, Baltos plytos, Pilkos plytos, Senovinės margos, Juodos plytos, Smėlio plytos | 40 / 70 / 110 €/m² | – | yra |
| 3D plokštės | 3D gipso plokštės | `sienos-3d-gipsas` | Balta, Šviesiai pilka, Smėlio, Grafitas, Tamsiai mėlyna, Šalavijo žalia | 30 / 55 / 90 €/m² | – | yra |
| Akmuo | Akmens lukštas (lankstus akmuo) | `sienos-lankstus-akmuo` | Pilkas skalūnas, Rūdžių skalūnas, Smiltainis, Juodas skalūnas, Baltas kvarcitas, Žalias skalūnas | 50 / 90 / 150 €/m² | – | yra |
| Minkšta apdaila | Minkštos sienų plokštės (aksomas, oda) | `sienos-minkstos-plokstes` | Pilkas aksomas, Smaragdo aksomas, Tamsiai mėlynas aksomas, Smėlio oda, Konjako oda, Pudros rožinė | 60 / 100 / 170 €/m² | – | yra |
| Žalia siena | Stabilizuotų samanų siena | `sienos-samanos` | Miško žalia, Šviesiai žalia, Tamsiai žalia, Alyvuogių, Rudeninė, Pilkai žalia | 150 / 250 / 400 €/m² | – | yra |
| Dažai | Specialūs dažai (magnetiniai, kreidiniai, plaunami) | `sienos-specialus-dazai` | Kreidinė juoda, Kreidinė žalia, Magnetinė pilka, Rašoma balta, Vaikų kambario geltona, Vaikų kambario mėtinė | 15 / 25 / 40 €/m² | – | yra |
| Stiklas ir veidrodis | Veidrodinė siena | `sienos-veidrodis` | Sidabrinis, Bronzinis, Grafitinis, Sendintas, Rožinio aukso, Mėlynas | 80 / 130 / 220 €/m² | – | yra |
| Metalas | Metalo plokštės (varis, žalvaris, plienas) | `sienos-metalo-plokstes` | Varis, Žalvaris, Nerūdijantis plienas, Corten plienas, Juodas plienas, Cinkas | 90 / 150 / 250 €/m² | – | yra |
| Kamštis | Kamštinė sienų danga | `sienos-kamstis` | Natūralus, Šviesus, Tamsus, Balintas, Pilkas, Juodas | 35 / 55 / 90 €/m² | – | yra |
| Stiklas ir veidrodis | Dažyto stiklo plokštės (virtuvei, voniai) | `sienos-stiklo-plokstes` | Balta, Juoda, Smaragdinė, Tamsiai mėlyna, Pilka, Raudona, Mėtinė | 90 / 140 / 200 €/m² | – | yra |
| Medžio apdaila | Medinės dailylentės | `sienos-dailylentes` | Pušis, Balinta, Ąžuolas, Pilka, Termo mediena, Juoda | 30 / 50 / 85 €/m² | – | yra |

## Lubos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Įtempiamos | Įtempiamos lubos | `lubos-itempiamos` | Matinė balta, Satino balta, Blizgi balta, Blizgi juoda, Matinė pilka, Matinė smėlio | 12 / 20 / 35 €/m² | – | yra |
| Medžio apdaila | Medinių lentjuosčių lubos | `lubos-lentjuostes` | Ąžuolas, Riešutas, Šviesus uosis, Juodas ąžuolas, Kedras, Balintas ąžuolas | 50 / 85 / 140 €/m² | – | yra |
| Akustinės | Akustinės lubų plokštės | `lubos-akustines` | Balta, Šviesiai pilka, Grafitas, Juoda, Smėlio, Tamsiai mėlyna | 30 / 50 / 90 €/m² | – | yra |
| Kasetinės | Kasetinės (kesoninės) lubos | `lubos-kasetines` | Balta, Dramblio kaulo, Ąžuolas, Riešutas, Pilka, Juoda | 25 / 40 / 70 €/m² | – | yra |
| Betonas | Atviras betonas (lakuotas) | `lubos-atviras-betonas` | Natūralus, Šviesus, Tamsus, Šiltas, Su klojinio žymėmis, Balintas | 10 / 18 / 30 €/m² | – | yra |
| Sijos | Dekoratyvinės medinės sijos | `lubos-dekoratyvines-sijos` | Ąžuolas, Sendintas ąžuolas, Riešutas, Balinta pušis, Juoda, Pilka | 40 / 70 / 120 €/m² | – | yra |
| Šviesos lubos | Žvaigždėtas dangus (šviesolaidžiai) | `lubos-zvaigzdetas-dangus` | Juodas, baltos žvaigždės, Tamsiai mėlynas, Violetinis, Grafitas, šiltos žvaigždės, Paukščių takas, Juodas, auksinės žvaigždės | 120 / 200 / 350 €/m² | – | yra |
| Blizgios | Veidrodinės lubos | `lubos-veidrodines` | Sidabrinės, Bronzinės, Grafitinės, Juodos, Auksinės, Šampano | 60 / 95 / 150 €/m² | – | yra |

## SPA ir poilsis

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Pirtis | Suomiška sauna | `sauna-suomiska` | Eglė, Alksnis, Drebulė, Termo drebulė, Kedras, Juodas termo medis | 3500 / 6500 / 12000 €/vnt. | tik gultai ir krosnelė (sauna-bench, sauna-stove), kabinos nėra | yra |
| Pirtis | Infraraudonųjų spindulių sauna | `sauna-infraraudonuju` | Eglė, Alksnis, Drebulė, Termo drebulė, Kedras, Juodas termo medis | 1800 / 3200 / 5500 €/vnt. | sauna-ir – be spalvų | yra |
| Pirtis | Garinė pirtis (hamamas) | `pirtis-garine` | Balta mozaika, Smėlio mozaika, Mėlyna mozaika, Smaragdo mozaika, Grafito mozaika, Aukso mozaika | 4500 / 8000 / 15000 €/vnt. | – | yra |
| SPA | Sūkurinė vonia (džakuzi) | `spa-sukurine-vonia` | Balta, pilkas apvadas, Perlo, rudas apvadas, Grafitas, juodas apvadas, Mėlynas marmuras, Balta, medžio apvadas, Smėlio, antracito apvadas | 3500 / 7000 / 14000 €/vnt. | – | yra |
| SPA | Lauko kubilas | `kubilas-lauko` | Eglė, Termo mediena, Maumedis, Juoda WPC, Pilka WPC, Raudonasis kedras | 1500 / 3000 / 5500 €/vnt. | hot-tub – 3 spalvos | yra |
| Baseinas | Lauko baseinas | `baseinas-lauko` | Žydra danga, Balta danga, Smėlio danga, Pilka danga, Tamsiai mėlyna mozaika, Juoda (veidrodinis) | 15000 / 30000 / 60000 €/vnt. | lauko zona „pool“ (vandens paviršius), be variantų | yra |
| Baseinas | Vidaus baseinas | `baseinas-vidaus` | Žydra mozaika, Balta mozaika, Smaragdo mozaika, Tamsiai mėlyna mozaika, Pilkas akmuo, Juodas akmuo | 25000 / 45000 / 90000 €/vnt. | – | yra |

## Šildymas ir ugnis

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Židinys | Malkinis židinys | `zidinys-malkinis` | Baltas tinkas, Betonas, Juodas plienas, Natūralus akmuo, Raudonos plytos, Marmuras | 2500 / 4500 / 9000 €/vnt. | fireplace, fireplace-modern – 2–4 spalvos | yra |
| Židinys | Dujinis židinys | `zidinys-dujinis` | Baltas tinkas, Betonas, Juodas plienas, Natūralus akmuo, Marmuras, Riešuto apdaila | 3500 / 6000 / 11000 €/vnt. | – | yra |
| Židinys | Biožidinys | `zidinys-bio` | Juodas, Baltas, Nerūdijantis plienas, Betonas, Varis, Antracitas | 400 / 1200 / 3000 €/vnt. | fireplace-bio – 2 spalvos | yra |
| Židinys | Elektrinis židinys | `zidinys-elektrinis` | Juodas stiklas, Baltas rėmas, Ąžuolo portalas, Riešuto portalas, Betono portalas, Marmuro portalas | 300 / 900 / 2500 €/vnt. | – | yra |
| Krosnelė | Malkinė krosnelė | `krosnele-malkine` | Juodas ketus, Antracitas, Kreminis emalis, Raudonas emalis, Muilo akmuo, Baltos koklės | 800 / 1800 / 4000 €/vnt. | stove-fire – 3 spalvos | yra |

## Pramogos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Namų kinas | Namų kino salė | `namu-kinas` | Juodos odos kėdės, Bordo aksomas, Tamsiai mėlynas aksomas, Pilkas audinys, Konjako oda, Smaragdo aksomas | 3000 / 8000 / 25000 €/vnt. | – | yra |
| Sporto salė | Namų sporto salė | `sporto-sale` | Juoda ir raudona, Juoda ir pilka, Juoda ir mėlyna, Balta ir pilka, Juoda ir geltona, Medis ir juoda | 1500 / 5000 / 15000 €/vnt. | pavieniai treniruokliai (treadmill, ex-bike, weight-rack, rowing) | yra |
| Žaidimų kambarys | Biliardo stalas | `biliardo-stalas` | Žalias audinys, ąžuolas, Mėlynas audinys, riešutas, Pilkas audinys, juodas, Raudonas audinys, raudonmedis, Smėlio audinys, baltas, Juodas audinys, betonas | 1200 / 3000 / 7000 €/vnt. | – | yra |
| Vyno saugykla | Vyno kambarys / vyno spinta | `vyno-kambarys` | Ąžuolas, Riešutas, Juodas metalas ir stiklas, Nerūdijantis plienas, Balta, Raudonmedis | 800 / 3000 / 12000 €/vnt. | wine-cooler | yra |

## Lauko erdvės

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Lauko virtuvė | Lauko virtuvė su kepsnine | `lauko-virtuve` | Betonas ir nerūdijantis plienas, Juodas plienas ir medis, Baltas tinkas ir akmuo, Klinkerio plytos, Antracitas ir granitas, Smėlio akmuo | 1500 / 4500 / 12000 €/vnt. | out-kitchen, grill | yra |
| Pergola | Pergola / pavėsinė | `pergola` | Antracito aliuminis, Baltas aliuminis, Maumedis, Termo mediena, Juoda, Pilka | 1500 / 4000 / 10000 €/vnt. | pergola, gazebo | yra |
| Laužavietė | Laužavietė | `lauzaviete` | Corten plienas, Juodas plienas, Betonas, Lauko akmuo, Klinkeris, Nerūdijantis plienas | 150 / 600 / 2000 €/vnt. | firepit | yra |
| Šiltnamis | Šiltnamis / oranžerija | `siltnamis` | Sidabro aliuminis, Antracitas, Juodas, Baltas, Žalias, Medinis karkasas | 500 / 2000 / 6000 €/vnt. | – | yra |
| Vaikams | Vaikų žaidimų aikštelė | `zaidimu-aikstele` | Natūralus medis, žalia, Natūralus medis, mėlyna, Natūralus medis, raudona, Natūralus medis, geltona, Pilkas medis, mėtinė, Baltas medis, rožinė | 400 / 1500 / 5000 €/vnt. | playground, sandbox, swing, trampoline | yra |

## Inžinerija

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Elektromobiliai | Elektromobilio įkrovimo stotelė | `ev-ikrovimo-stotele` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 600 / 1100 / 2200 €/vnt. | ev-charger – be spalvų | yra |
| Energija | Saulės elektrinė 5 kW (12 modulių, antžeminė konstrukcija) | `saules-elektrine` | Juodi moduliai (full black), Juodi, sidabro rėmas, Mėlyni polikristaliniai, Stiklas–stiklas (dvipusiai), Integruoti į stogą, Terakotos spalvos | 700 / 900 / 1200 €/kW | – | yra |
| Energija | Energijos kaupiklis (baterija) | `energijos-kaupiklis` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 3000 / 5500 / 9000 €/vnt. | – | yra |
| Šildymas | Šilumos siurblys oras–vanduo | `silumos-siurblys` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 5000 / 8000 / 13000 €/vnt. | heatpump-in, heatpump-out | yra |
| Vėdinimas | Rekuperatorius | `rekuperatorius` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 2500 / 4500 / 8000 €/vnt. | recup | yra |
| Vėsinimas | Kondicionierius (sieninis) | `kondicionierius` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 700 / 1200 / 2500 €/vnt. | – | yra |
| Automatika | Išmaniųjų namų valdymo pultas | `ismanieji-namai` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 1500 / 5000 / 15000 €/vnt. | – | yra |
| Apsauga | Signalizacija ir vaizdo kameros | `apsauga-kameros` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 500 / 1500 / 4000 €/vnt. | – | yra |
| Valymas | Centrinis dulkių siurblys | `dulkiu-siurblys-centrinis` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 900 / 1500 / 2500 €/vnt. | – | yra |
| Vanduo | Vandens minkštinimo filtras | `vandens-filtras` | Balta, Juoda, Antracitas, Sidabrinė, Grafitas, Smėlio | 500 / 1000 / 2000 €/vnt. | water-filter | yra |
| Vartai | Segmentiniai garažo vartai | `garazo-vartai` | Antracitas, Balti, Sidabriniai, Auksinis ąžuolas, Riešutas, Juodi | 900 / 1800 / 3500 €/vnt. | – | yra |
| Liftas | Namų liftas | `namu-liftas` | Stiklas ir plienas, Juodas rėmas, Baltas, Antracitas, Bronza, Ąžuolo apdaila | 15000 / 25000 / 40000 €/vnt. | – | yra |

## Lauko erdvės

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Veja | Robotas vejapjovė su stotele | `robotas-vejapjove` | Pilka, Juoda, Oranžinė, Žalia, Balta, Raudona | 600 / 1200 / 2500 €/vnt. | – | yra |

## Pramogos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Žaidimų kambarys | Stalo teniso stalas | `stalo-tenisas` | Mėlynas, Žalias, Juodas, Pilkas, Antracitas (lauko), Raudonas | 250 / 500 / 1200 €/vnt. | – | yra |
| Žaidimų kambarys | Stalo futbolas | `stalo-futbolas` | Juodas, Ąžuolas, Baltas, Riešutas, Pilkas, Raudonas | 200 / 600 / 1800 €/vnt. | – | yra |
| Baras | Namų baras | `namu-baras` | Riešutas ir marmuras, Juoda ir žalvaris, Ąžuolas ir betonas, Balta ir ąžuolas, Tamsiai mėlyna ir marmuras, Smaragdinė ir juoda | 1200 / 3500 / 9000 €/vnt. | – | yra |
| Akvariumas | Akvariumas su spintele | `akvariumas` | Juoda spintelė, Balta spintelė, Ąžuolo spintelė, Riešuto spintelė, Pilka spintelė, Antracito spintelė | 300 / 900 / 3000 €/vnt. | – | yra |

## Saugumas

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Saugykla | Seifas | `seifas` | Antracitas, Juodas, Pilkas, Baltas, Tamsiai žalias, Bordo | 250 / 700 / 2500 €/vnt. | – | yra |

## Inžinerija

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Energija | Elektros generatorius | `generatorius` | Geltonas, Raudonas, Žalias, Mėlynas, Pilkas, Juodas | 900 / 2500 / 7000 €/vnt. | – | yra |

## Pagalbinės patalpos

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Garažas | Dirbtuvių stalas su įrankių siena | `dirbtuviu-stalas` | Antracitas, Raudonas, Mėlynas, Pilkas, Juodas, Žalias | 300 / 800 / 2200 €/vnt. | – | yra |

## Lauko erdvės

| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |
|---|---|---|---|---|---|---|
| Vanduo | Lauko dušas | `lauko-dusas` | Nerūdijantis plienas, Juodas, Varis, Antracitas, Baltas, Žalvaris | 200 / 600 / 1800 €/vnt. | – | yra |
| Ūkis | Malkinė | `malkine` | Maumedis, Termo mediena, Antracito metalas, Juoda, Pilka, Corten plienas | 250 / 600 / 1500 €/vnt. | – | yra |
| Vanduo | Sodo fontanas | `fontanas` | Šviesus akmuo, Pilkas granitas, Smiltainis, Tamsus bazaltas, Terakota, Corten plienas | 300 / 1200 / 4000 €/vnt. | – | yra |

## Kitų sričių katalogai (buvo programoje iki FABLE)

| Kategorija | Tipas | Pavadinimas | Katalogo id | Variantų | Būsena |
|---|---|---|---|---|---|
| Grindys | Parketas | Parketlentės, eglutė, masyvas | `kat:grindys/parket,eglut,masyv,lent` | 336 | yra |
| Grindys | Laminatas | Laminatas | `kat:grindys/laminat` | 234 | yra |
| Grindys | Vinilas | Vinilas / SPC / LVT | `kat:grindys/vinil,spc,lvt` | 220 | yra |
| Grindys | Plytelės | Grindų plytelės, akmens masė | `kat:grindys/plytel,akmens` | 235 | yra |
| Sienos | Dažai | Dažai (RAL / NCS spalvos) | `kat:sienos/dažai` | 168 | yra |
| Sienos | Tapetai | Tapetai | `kat:sienos/tapet` | 49 | yra |
| Sienos | Plytelės | Sienų plytelės | `kat:sienos/plytel` | 98 | yra |
| Lubos | Lubų sistemos | Gipso kartono, plokščių ir medinės lubos | `kat:lubos/.` | 112 | yra |
| Langai ir durys | Langai | Langai (PVC, medis, aliuminis) | `kat:langai/.` | 213 | yra |
| Langai ir durys | Durys | Lauko, vidaus ir garažo durys | `kat:durys/.` | 359 | yra |
| Konstrukcijos | Laiptai | Laiptai | `kat:laiptai/.` | 68 | yra |
| Konstrukcijos | Turėklai | Turėklai | `kat:turekliai/.` | 36 | yra |
| Konstrukcijos | Stogai | Stogo dangos | `kat:stogai/.` | 245 | yra |
| Konstrukcijos | Fasadai | Fasado apdaila | `kat:fasadai/.` | 57 | yra |
| Virtuvė ir vonia | Virtuvės | Virtuvės komplektai | `kat:virtuves/.` | 263 | yra |
| Virtuvė ir vonia | Vonios | Vonios komplektai ir įranga | `kat:vonios/.` | 95 | yra |
| Baldai ir šviesa | Baldai | Baldai (svetainė, miegamasis, valgomasis, kabinetas, vaikų) | `kat:baldai/.` | 253 | yra |
| Baldai ir šviesa | Šviestuvai | Šviestuvai | `kat:sviestuvai/.` | 18 | yra |
| Lauko erdvės | Tvoros | Tvoros ir vartai | `kat:aplinka/tvora` | 27 | yra |

## Dar nėra

| Kategorija | Tipas | Pavadinimas | Kam siūloma | Būsena |
|---|---|---|---|---|
| Langai ir durys | Apsauga nuo saulės | Roletai, žaliuzės, lauko žaliuzės, markizės | APDAILA / IŠORĖ | nėra |
| Langai ir durys | Stoglangiai | Stoglangiai ir šviesos tuneliai | IŠORĖ | nėra |
| Langai ir durys | Užuolaidos | Užuolaidos ir karnizai | INTERJERAS | nėra |
| Inžinerija | Vanduo | Vandens gręžinys, nuotekų valymo įrenginys (3D) | APLINKA | nėra |
| Inžinerija | Vanduo | Lietaus vandens surinkimas ir laistymo sistema | APLINKA | nėra |
| Inžinerija | Energija | Vėjo jėgainė | FABLE | nėra |
| Inžinerija | Energija | Saulės elektrinė ant stogo (moduliai pagal stogo plokštumą) | IŠORĖ | nėra |
| Inžinerija | Automatika | Vartų automatika, domofonas, išmaniosios spynos | FABLE | nėra |
| Inžinerija | Šildymas | Šildomos lauko dangos, sniego tirpdymas | APLINKA | nėra |
| Inžinerija | Klimatas | Oro drėkintuvas, sausintuvas, centrinis kondicionavimas | FABLE | nėra |
| Pramogos | Žaidimų kambarys | Smiginis, žaidimų automatai, boulingo takelis | FABLE | nėra |
| Pramogos | Muzika | Muzikos kambarys, garso izoliacija, įrašų studija | INTERJERAS | nėra |
| Pramogos | Biblioteka | Biblioteka su kopėčiomis | INTERJERAS | nėra |
| Lauko erdvės | Sportas | Krepšinio aikštelė, teniso kortas, lauko treniruokliai | APLINKA | nėra |
| Lauko erdvės | Vanduo | Maudymosi tvenkinys, upelis, kriokliai | APLINKA | nėra |
| Lauko erdvės | Ūkis | Sodo sandėliukas, kompostinė, daržo lysvės | APLINKA | nėra |
| Lauko erdvės | Gyvūnai | Voljeras, vištidė, bičių aviliai | APLINKA | nėra |
| Saugumas | Priešgaisrinė | Gesintuvai, sprinkleriai, dūmų šalinimas | FABLE | nėra |
| Saugumas | Saugykla | Saugus kambarys, slėptuvė | FABLE | nėra |
| Pagalbinės patalpos | Skalbykla | Skalbykla su džiovykle, lyginimo vieta | INTERJERAS | nėra |
| Pagalbinės patalpos | Garažas | Padangų laikikliai, automobilio keltuvas, dviračių laikikliai | FABLE | nėra |
| Pagalbinės patalpos | Sandėlis | Sandėliuko lentynos, rūsys, šaltasis sandėlis | INTERJERAS | nėra |
| Prieinamumas | Judėjimas | Pandusas, laiptų keltuvas, turėklai vonioje | P | nėra |
