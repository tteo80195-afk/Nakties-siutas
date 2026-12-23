# Aruodo namų kopijavimas per sąsają – rezultatai

Sugeneruota 2026-12-23T18:53Z (`node tools/aruodas-kopija.js`, tada `node tools/aruodas-ataskaita.js`). Elementai: kambariai, angos, laiptai, aukštai, stogas ir jo dalys, ypatybės. „Atitikimas“ = tikslūs (±10 cm) elementai ÷ visi; „su bauda“ – atėmus netikslius, neįmanomus, nebandytus ir 100 už kiekvieną neįmanomą kambarį.

| Namas | Tipas | Veiksmų | Elementų | Tikslūs | Netikslūs | Neįmanomi | iš jų kambarių | Nebandyta | Atitikimas | Su bauda |
|---|---|---|---|---|---|---|---|---|---|---|
| 01-split-level | split-level | 158 | 65 | 54 | 8 | 1 | 0 | 2 | 83 % | 83 % |
| 02-L-istriza | L planas su įstrižomis sienomis | 102 | 33 | 30 | 1 | 1 | 0 | 1 | 91 % | 91 % |
| 03-mansarda-stoglangiai | mansarda su stoglangiais ir frontonais | 144 | 47 | 43 | 4 | 0 | 0 | 0 | 91 % | 91 % |
| 04-antra-sviesa | antra šviesa | 119 | 45 | 41 | 2 | 0 | 0 | 2 | 91 % | 91 % |
| 05-ketursl-priestatas | keturšlaitis su priestatu | 123 | 42 | 39 | 3 | 0 | 0 | 0 | 93 % | 93 % |
| 06-plokscias-konsoles | plokščias moderniškas su konsolėmis | 205 | 50 | 26 | 20 | 2 | 0 | 2 | 52 % | 52 % |
| 07-sublokuotas | sublokuotas | 104 | 37 | 33 | 1 | 0 | 0 | 3 | 89 % | 89 % |
| 08-slaitas-cokolis | namas šlaite su cokoliu | 133 | 45 | 38 | 2 | 2 | 0 | 3 | 84 % | 84 % |
| 09-medinis-verandos | senas medinis su verandomis | 140 | 39 | 31 | 1 | 4 | 0 | 3 | 79 % | 79 % |
| 10-dvibutis | dvibutis | 186 | 72 | 67 | 4 | 1 | 0 | 0 | 93 % | 93 % |
| 11-T-erkeris-balkonas | T planas su erkeriu ir balkonu | 138 | 44 | 39 | 3 | 1 | 0 | 1 | 89 % | 89 % |
| 12-U-atriumas | U planas su vidiniu kiemu | 125 | 42 | 37 | 0 | 4 | 0 | 1 | 88 % | 88 % |
| 13-bokstelis-apvali | apvalios sienos ir bokštelis | 145 | 35 | 31 | 1 | 2 | 0 | 1 | 89 % | 89 % |
| 14-mansardinis-rusio-garazas | mansardinis stogas ir garažas rūsyje | 142 | 50 | 41 | 1 | 4 | 0 | 4 | 82 % | 82 % |
| 15-barnhouse-antresole | barnhouse su antresole | 93 | 30 | 23 | 3 | 2 | 0 | 2 | 77 % | 77 % |
| 16-miesto-3a | vidurinis blokuotas 3 aukštų | 138 | 41 | 37 | 3 | 1 | 0 | 0 | 90 % | 90 % |
| 17-Z-vienslaiciai | Z planas su vienšlaičiais stogais | 108 | 37 | 32 | 1 | 3 | 0 | 1 | 86 % | 86 % |
| 18-A-formos | A formos namas | 85 | 24 | 18 | 3 | 2 | 0 | 1 | 75 % | 75 % |
| 19-ziemos-sodas-astuonkampis | žiemos sodas ir daugiakampiai kambariai | 132 | 35 | 32 | 2 | 1 | 0 | 0 | 91 % | 91 % |
| 20-murinis-priestatai | senas mūrinis su priestatais | 191 | 63 | 44 | 12 | 3 | 0 | 4 | 70 % | 70 % |
| **Iš viso (20)** | | 2711 | 876 | 736 | 75 | 34 | 0 | 31 | 84 % | |

## Kas netikslu ar neįmanoma (pagal namą)

### 01-split-level – Pusės aukšto lygių namas (split-level) su garažu apatiniame pusaukštyje

Veiksmų 158; tikslūs 54 / 65. Paleidiklio pastabos: spustelėta per DOM (elementas nestabilus): Tipas skydelyje: bath · spustelėta per DOM (elementas nestabilus): Tipas skydelyje: wardrobe.

- **netikslu** floor-level Miegamasis 1 (nuokrypis 170 cm) (Grindų lygis apribotas iki 0 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Miegamasis 2 (nuokrypis 170 cm) (Grindų lygis apribotas iki 0 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Koridorius (nuokrypis 170 cm) (Grindų lygis apribotas iki 0 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Vonia (nuokrypis 170 cm) (Grindų lygis apribotas iki 0 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Vaikų kambarys (nuokrypis 170 cm) (Grindų lygis apribotas iki 0 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** stairs s1 – norėta 100×200 rot 0 (pakilimas 140 cm), gauta stairs-straight 100×200 rot 0 (nuokrypis 63 cm) (Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus.)
- **netikslu** stairs s2 – norėta 100×200 rot 180 (pakilimas -140 cm), gauta stairs-straight 100×200 rot 180 (nuokrypis 128 cm) (Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus.)
- **netikslu** stairs s3 – norėta 100×230 rot 0 (pakilimas 170 cm), gauta stairs-straight 100×230 rot 0 (nuokrypis 140 cm) (Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus.)
- **nebandyta** roof-eave-height main – norėta 590 – stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma
- **neimanoma** roof-part part1 – norėta gable – dialoge nėra patalpos (programa leidžia tik patalpas, virš kurių nėra kito aukšto)
- **nebandyta** ramp f2 – įrankis „Nuovaža“ yra (į rūsį); įvažai į 95 cm nuleistą garažą – nebandyta

### 02-L-istriza – L formos vienaaukštis su 45° nupjautu vidiniu kampu ir terasa kampe

Veiksmų 102; tikslūs 30 / 33.

- **netikslu** roof main – norėta gable 35° karnizas 60 kraigas x, gauta gable 35° karnizas 60 kraigas kitas (Namas su įstrižomis sienomis – šlaitinis stogas dengtų tik dalį namo, todėl parinktas plokščias stogas visam kontūrui.Gerai)
- **neimanoma** roof-part part1 – norėta gable – nėra valdiklio [data-rpadd="1"] (Pridėti atskirą stogą)
- **nebandyta** valley f2 – sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“

### 03-mansarda-stoglangiai – Namas su mansarda: stoglangiai, du stogo langai su iškyša ir frontonų langai

Veiksmų 144; tikslūs 43 / 47.

- **netikslu** stairs s1 – norėta 200×230 rot 0, gauta stairs-u-winder 200×230 rot 0 (nuokrypis 15 cm) (Name 6 skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo.)
- **netikslu** dormer f5 – norėta 180×140 @225,900, gauta 200×0 @225,900 dormer (nuokrypis 20 cm) – stogo langai – tik paruošti dydžiai (laisvo pločio / aukščio lauko nėra)
- **netikslu** dormer f6 – norėta 180×140 @925,900, gauta 200×0 @925,900 dormer (nuokrypis 20 cm) – stogo langai – tik paruošti dydžiai (laisvo pločio / aukščio lauko nėra)
- **netikslu** french-balcony f7 – norėta 120×- @0,725 a.1, gauta 160×14 @-20,450 a.1 (stiklas-be-remo) (nuokrypis 276 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas

### 04-antra-sviesa – Dviaukštis su antra šviesa: dvigubo aukščio svetainė, galerija ir 5,6 m aukščio vitrina

Veiksmų 119; tikslūs 41 / 45.

- **netikslu** window o14 – norėta vitrina 400×560/0, gauta vitrina 400×400/0 (nuokrypis 160 cm) (vitrina per du aukštus; programa: 2 aukštas nepasiekiamas – nėra laiptų.Pridėti laiptus)
- **netikslu** stairs s1 – norėta 200×300 rot 90, gauta stairs-l-winder 200×300 rot 90 (nuokrypis 110 cm) (Name 6 skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo.)
- **nebandyta** gallery f2 – kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau
- **nebandyta** chimney f3 – židinys yra baldų kataloge; kaminas per visą aukštį kaip konstrukcija – valdiklio plane neradau

### 05-ketursl-priestatas – Vienaaukštis keturšlaitis su žemesniu dvigubo garažo priestatu ir prieangiu ant kolonų

Veiksmų 123; tikslūs 39 / 42.

- **netikslu** roof-part part1 – norėta hip 30° kraigas −120, gauta hip 30° −0 (priestato stogas žemesnis, remiasi į pagrindinio šlaitą)
- **netikslu** bay f1 – norėta 300×100 @325,0 a.0, gauta 240×80 @1225,-20 a.0 (staciakampis) (nuokrypis 900 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **netikslu** porch f2 – norėta 200×200 @-200,575 a.0, gauta 260×160 @-20,675 a.0 (vienslaitis-kronsteinai) (nuokrypis 60 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas

### 06-plokscias-konsoles – Modernus dviaukštis plokščiu stogu: 2 a. konsolė 2,5 m, kampiniai langai, stogo terasa

Veiksmų 205; tikslūs 26 / 50.

- **netikslu** room Miegamasis 1 (nuokrypis 100 cm) („Miegamasis“ sustabdytas – viršutinio aukšto kambarys negali likti be atramos (iškišti leidžiama iki 1,5 m).Gerai)
- **netikslu** room Vonia 1 (nuokrypis 100 cm) („Vonia“ sustabdytas – viršutinio aukšto kambarys negali likti be atramos (iškišti leidžiama iki 1,5 m).Gerai)
- **netikslu** room Drabužinė (nuokrypis 55 cm) („Drabužinė“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** room Koridorius (nuokrypis 75 cm) („Koridorius“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** room Vaikų 1 (nuokrypis 50 cm) („Vaikų kambarys“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** room Vaikų 2 (nuokrypis 50 cm) („Vaikų kambarys 2“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** room Vonia 2 (nuokrypis 100 cm) („Vonia 2“ sustabdytas – viršutinio aukšto kambarys negali likti be atramos (iškišti leidžiama iki 1,5 m).Gerai)
- **netikslu** room Kabinetas (nuokrypis 45 cm) („Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** door o8 – norėta int-hidden 80×210/0, gauta int-hidden 80×210/0 (nuokrypis 75 cm) (programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** door o9 – norėta int-hidden 80×210/0, gauta int-hidden 80×210/0 (nuokrypis 50 cm) (programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** door o10 – norėta int-hidden 80×210/0, gauta int-hidden 80×210/0 (nuokrypis 50 cm) (programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** door o13 – norėta opening 100×210/0, gauta opening 100×210/0 (nuokrypis 50 cm) (programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** door o14 – norėta int-hidden 70×210/0, gauta int-hidden 70×210/0 (nuokrypis 45 cm) (programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** door o15 – norėta ext-glass 90×210/0, gauta ext-glass 90×210/0 (nuokrypis 50 cm) (išėjimas į stogo terasą; programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** window o20 – norėta hst 300×230/0, gauta hst 300×230/0 (nuokrypis 100 cm) (programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai)
- **netikslu** window o22 – norėta triple 240×150/85, gauta triple 240×150/85 (nuokrypis 20 cm) (programa: Name 6 skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo.)
- **netikslu** window o24 – norėta single 60×90/140, gauta single 60×90/140 (nuokrypis 100 cm) (programa: Name 6 skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo.)
- **netikslu** window o25 – norėta single 60×90/140, gauta single 60×90/140 (nuokrypis 100 cm) (programa: Name 6 skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo.)
- **netikslu** stairs s1 – norėta 100×390 rot 90, gauta stairs-straight 100×390 rot 90 (nuokrypis 80 cm) (Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus.)
- **nebandyta** room Stogo terasa – terasa ne žemės lygyje (ant stogo / virš kito aukšto): zonų įrankis braižo tik 1 a. lygyje; tikrinama per ypatybę „roof-terrace“
- **neimanoma** roof-part part1 – norėta terrace – ne visi dalies kambariai sukurti
- **netikslu** roof-part part2 – norėta flat ° , gauta gable 35° −0 (garažo dalis už 2 a. kontūro (y 900–1300))
- **neimanoma** cantilever f1 – apsaugos leidžia iškišti viršutinį aukštą iki 1,5 m (N.Apsaugos.LIM.cantilever); 2,5 m konsolė perkeliama / atmetama
- **nebandyta** roof-terrace f3 – Išorė → „Terasa ant stogo“ yra atviroms žemesnio aukšto dalims; gylio / turėklo aukščio nustatymo nebandžiau

### 07-sublokuotas – Sublokuotas namas (kraštinis): 6,3 × 11 m, bendra siena su kaimynu, 2 aukštai ir terasa ant garažo

Veiksmų 104; tikslūs 33 / 37. Paleidiklio pastabos: laiptų nepavyko pažymėti spustelėjus – matmenys nepakeisti.

- **netikslu** stairs s1 – norėta 200×230 rot 0, gauta stairs-u-winder 200×210 rot 0 (nuokrypis 27 cm) (2 aukštas nepasiekiamas – nėra laiptų.Pridėti laiptus)
- **nebandyta** room Terasa virš garažo priekio – terasa ne žemės lygyje (ant stogo / virš kito aukšto): zonų įrankis braižo tik 1 a. lygyje; tikrinama per ypatybę „roof-terrace“
- **nebandyta** neighbor-volume f2 – kaimyno tūris atsiranda pažymėjus bendrą sieną – tikrinama per „party-wall“
- **nebandyta** roof-terrace f3 – Išorė → „Terasa ant stogo“ yra atviroms žemesnio aukšto dalims; gylio / turėklo aukščio nustatymo nebandžiau

### 08-slaitas-cokolis – Namas šlaite: cokolinis aukštas su išėjimu į kiemą apačioje, įėjimas iš viršaus

Veiksmų 133; tikslūs 38 / 45.

- **neimanoma** window o22 – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiem
- **neimanoma** window o23 – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiem
- **netikslu** stairs s1 – norėta 100×380 rot 0, gauta stairs-straight 100×375 rot 0 (nuokrypis 170 cm) (Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiem)
- **netikslu** balcony f2 – norėta 1300×150 @650,900 a.0, gauta 300×120 @350,920 a.0 (klasikinis-stiklas) (nuokrypis 1000 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **nebandyta** retaining-wall f3 – atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau
- **nebandyta** retaining-wall f4 – atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau
- **nebandyta** no-windows-below-grade f5 – priklauso nuo „walkout-basement“ – kol žemės prie sienos palikti negalima, nėra ką tikrinti

### 09-medinis-verandos – Senas medinis namas: įstiklinta veranda priekyje, atvira veranda šone, pusvalminis stogas, palėpė

Veiksmų 140; tikslūs 31 / 39.

- **neimanoma** window o17 – anga nepadėta: Langas nepadėtas: šioje sienoje vietos nėra – ten jau yra kita anga.Gerai
- **neimanoma** window o18 – anga nepadėta: Langas nepadėtas: šioje sienoje vietos nėra – ten jau yra kita anga.Gerai
- **netikslu** stairs s1 – norėta 80×260 rot 90, gauta stairs-straight 80×260 rot 90 (nuokrypis 40 cm) (Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus.)
- **neimanoma** roof-part part1 – norėta shed – nėra valdiklio [data-rpadd="1"] (Pridėti atskirą stogą)
- **neimanoma** roof-part part2 – norėta shed – dialoge nėra patalpos (programa leidžia tik patalpas, virš kurių nėra kito aukšto)
- **nebandyta** half-hip f3 – stogo kraštinės režimas „Pusvalmis“ yra (Išorė → Stogas → kraštinė); per sąsają nebandžiau
- **nebandyta** stove f5 – krosnelė-židinys yra kataloge (60 × 50); mūrinė krosnis 100 × 120 su kaminu – tokio daikto nėra
- **nebandyta** wood-trim f6 – kampų lentos ir apvadai mediniam fasadui dedami automatiškai; langinių valdiklio neradau

### 10-dvibutis – Dvibutis namas: du veidrodiniai 2 a. butai su atskirais įėjimais, laiptais ir garažais

Veiksmų 186; tikslūs 67 / 72.

- **netikslu** stairs s1 – norėta 200×300 rot 90, gauta stairs-l-winder 200×300 rot 90 (nuokrypis 30 cm) (Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus.)
- **netikslu** stairs s2 – norėta 200×300 rot 270, gauta stairs-l-winder 200×300 rot 270 (nuokrypis 30 cm) (Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus.)
- **netikslu** porch f1 – norėta 200×150 @625,-150 a.0, gauta 260×160 @800,-20 a.0 (vienslaitis-kronsteinai) (nuokrypis 60 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **netikslu** porch f2 – norėta 200×150 @975,-150 a.0, gauta 260×160 @800,-20 a.0 (vienslaitis-kronsteinai) (nuokrypis 60 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **neimanoma** party-wall-internal f3 – „Bendra siena su kaimynu“ žymima tik išorinei sienai; vidinė 25 cm priešgaisrinė siena tarp dviejų butų (be angų, atskiri butai) – tokios sąvokos nėra

### 11-T-erkeris-balkonas – T formos dviaukštis: trapecinis erkeris per abu aukštus, balkonas ant kolonų virš įėjimo

Veiksmų 138; tikslūs 39 / 44.

- **netikslu** stairs s1 – norėta 200×230 rot 0, gauta stairs-u-winder 200×220 rot 0 (nuokrypis 18 cm) (2 aukštas nepasiekiamas – nėra laiptų.Pridėti laiptus)
- **neimanoma** roof-part part1 – norėta hip – nėra valdiklio [data-rpadd="1"] (Pridėti atskirą stogą)
- **netikslu** bay f1 – norėta 400×100 @600,600 a.0, gauta 240×80 @999,520 a.0 (staciakampis) (nuokrypis 407 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **netikslu** balcony f2 – norėta 400×150 @400,-225 a.1, gauta 300×120 @380,-225 a.1 (klasikinis-stiklas) (nuokrypis 100 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **nebandyta** valley f3 – sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“

### 12-U-atriumas – U formos vienaaukštis aplink vidinį kiemą: įstiklinta galerija, aukštesnė svetainė (3,6 m)

Veiksmų 125; tikslūs 37 / 42.

- **neimanoma** ceil-height Svetainė – norėta 360 – lubos aukštesnės už aukštą (270) – „Tuštumos“ kambarys viršuje nesukurtas
- **neimanoma** ceil-height Virtuvė – norėta 360 – lubos aukštesnės už aukštą (270) – „Tuštumos“ kambarys viršuje nesukurtas
- **neimanoma** window o14 – anga nepadėta: Langas nepadėtas: šioje sienoje vietos nėra – ten jau yra kita anga.Gerai
- **nebandyta** glass-wall f3 – stiklo siena 10 m – tik kaip langų / vitrinų eilė (vitrina iki 6 m); tikrinama per angas
- **neimanoma** skylight-strip f4 – stoglangiai – tik paruošti dydžiai (iki 134 × 140); ištisinės 8 m stoglangio juostos nėra

### 13-bokstelis-apvali – Dviaukštis su apvaliu laiptų bokšteliu kampe ir pusapvaliu erkeriu svetainėje

Veiksmų 145; tikslūs 31 / 35.

- **netikslu** stairs s1 – norėta 170×170 rot 0, gauta stairs-spiral 170×170 rot 101.47000000000003 (nuokrypis 10 cm)
- **neimanoma** roof-part part1 – norėta cone – atskiro stogo tipo „cone“ nėra (yra: flat, shed, gable, hip, barn, mansard)
- **neimanoma** curved-windows f3 – langas dedamas tik tiesioje sienoje; lenktoje (daugiakampėje) sienoje – tik siauri tiesūs langai kiekvienoje atkarpoje
- **nebandyta** tower-windows f4 – siauri langai bokštelio atkarpose (60 cm atkarpa 70 cm ilgio) – nebandyta

### 14-mansardinis-rusio-garazas – Namas su laužtiniu mansardiniu stogu ir garažu rūsyje (nuovaža 15 %)

Veiksmų 142; tikslūs 41 / 50.

- **neimanoma** window o25 – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiem
- **netikslu** stairs s2 – norėta 200×230 rot 0, gauta stairs-u-winder 200×230 rot 0 (nuokrypis 25 cm) (Laiptai kerta sieną ar kitą patalpą – palikti ten, kur spustelėjote. Jei tai ne pusaukščio laiptai pro angą, perkelkite juos į erdvesnę vietą arba rinkitės L ar)
- **neimanoma** roof main – page.fill: Error: Malformed value Call log: [2m - waiting for locator('#f-pitch')[22m [2m - locator resolved to <input min="30" max="60" step="1" value="35" id="f-pitch" type="range"/>[22m [2
- **neimanoma** dormer f5 – stogo langas nepadėtas: Spustelėkite ant namo stogo – viršutinio aukšto ribose.
- **neimanoma** dormer f6 – stogo langas nepadėtas: Spustelėkite ant namo stogo – viršutinio aukšto ribose.
- **nebandyta** mansard-slopes f1 – mansardos nuolydžiai – tik iš paruoštų variantų (Išorė → Stogas → „Mansarda su skirtingais nuolydžiais“); laisvų laukų 70° / 25° nėra, per sąsają nebandžiau
- **nebandyta** basement-garage-ramp f2 – įrankis „Nuovaža“ (į rūsį, tiesi / su posūkiu) yra; per sąsają nebandžiau
- **nebandyta** high-plinth f3 – cokolio aukštis: 1 a. grindys 45 cm virš žemės (pastovu); aukštesniam cokoliui reikėtų keisti aikštelės lygį reljefe – nebandžiau
- **nebandyta** outside-stairs f4 – lauko laiptai prie durų statomi automatiškai pagal cokolį; rankinio pakopų skaičiaus / aikštelės nustatymo nebandžiau

### 15-barnhouse-antresole – Barnhouse 6 × 18 m: atvira erdvė iki kraigo, miegamoji antresolė, įstiklintas frontonas

Veiksmų 93; tikslūs 23 / 30.

- **netikslu** window o11 – norėta gable-glass 500×300/0, gauta vitrina 500×300/0 (nuokrypis 0 cm) (trikampė vitrina virš 1 a. vitrinos iki kraigo)
- **netikslu** stairs s1 – norėta 90×380 rot 0, gauta stairs-straight 100×380 rot 0 (nuokrypis 32 cm)
- **netikslu** pergola f5 – norėta 1100×300 @-150,550 a.undefined, gauta 400×300 @-20,900 a.0 (mediena-lentos) (nuokrypis 700 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **neimanoma** skylight f6 – nėra tinkamo stogo lango ruošinio
- **nebandyta** gallery f2 – kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau
- **neimanoma** gable-glazing f3 – trikampio (frontono formos) lango iki kraigo nėra – langai stačiakampiai / arkiniai, aukštis iki 4 m
- **nebandyta** roof-to-wall-cladding f4 – fasadui galima parinkti skardos apdailą atskirai; „stogo danga pereina į sieną“ kaip vieno jungiklio nėra

### 16-miesto-3a – Trijų aukštų miesto namas tarp kaimynų: 5,4 × 12 m, stogo terasa, iškištas erkeris 2–3 a.

Veiksmų 138; tikslūs 37 / 41. Paleidiklio pastabos: laiptų nepavyko pažymėti spustelėjus – posūkis nepakeistas.

- **netikslu** stairs s2 – norėta 200×230 rot 0, gauta stairs-u-winder 200×230 rot 90 (nuokrypis 10 cm) (Laiptai kerta sieną ar kitą patalpą – palikti ten, kur spustelėjote. Jei tai ne pusaukščio laiptai pro angą, perkelkite juos į erdvesnę vietą arba rinkitės L ar)
- **netikslu** bay f3 – norėta 340×80 @270,0 a.1, gauta 240×80 @270,-20 a.0 (staciakampis) (nuokrypis 999 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **netikslu** roof-terrace f4 – norėta 60 m², gauta atvirų dalių 1, 6 m², aukštai 0 – parinktis neįsijungė
- **neimanoma** roof-access f5 – laiptinės antstatas ant stogo terasos (dalinis 4 aukštas tik virš laiptų) – viršutinis aukštas negali būti mažesnis kambarys ant terasos stogo su išėjimu

### 17-Z-vienslaiciai – Z formos vienaaukštis iš trijų tūrių: priešingų krypčių vienšlaičiai stogai, viršutinių langų juosta

Veiksmų 108; tikslūs 32 / 37.

- **neimanoma** ceil-height Svetainė – norėta 420 – lubos aukštesnės už aukštą (270) – „Tuštumos“ kambarys viršuje nesukurtas
- **neimanoma** ceil-height Virtuvė – norėta 420 – lubos aukštesnės už aukštą (270) – „Tuštumos“ kambarys viršuje nesukurtas
- **neimanoma** window o19 – anga nepadėta: Langas nepadėtas: šioje sienoje vietos nėra – ten jau yra kita anga.Gerai
- **netikslu** carport f3 – norėta 500×550 @250,800 a.undefined, gauta 300×550 @350,820 a.0 (plokscia-viena) (nuokrypis 200 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **nebandyta** clerestory f1 – viršlangių juosta tarp dviejų stogų aukščių priklauso nuo atskirų stogų aukščio (raise) – tikrinama per „roof-part“

### 18-A-formos – A formos namelis: stogas nuo žemės iki kraigo (60°), miegamoji antresolė, balkonas frontone

Veiksmų 85; tikslūs 18 / 24.

- **netikslu** window o7 – norėta gable-glass 240×200/0, gauta triple 240×200/0 (nuokrypis 0 cm)
- **netikslu** stairs s1 – norėta 70×280 rot 0, gauta stairs-straight 70×280 rot 0 (nuokrypis 60 cm) (2 aukštas nepasiekiamas – nėra laiptų.Pridėti laiptus)
- **netikslu** balcony f2 – norėta 300×120 @350,750 a.1, gauta 300×120 @350,770 a.1 (klasikinis-stiklas) (nuokrypis 20 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **neimanoma** knee L0 – pastogės jungiklio nėra
- **neimanoma** gable-glazing f3 – trikampio (frontono formos) lango iki kraigo nėra – langai stačiakampiai / arkiniai, aukštis iki 4 m
- **nebandyta** gallery f4 – kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau

### 19-ziemos-sodas-astuonkampis – Vienaaukštis su aštuonkampiu valgomuoju, žiemos sodu ir stogine dviem automobiliams

Veiksmų 132; tikslūs 32 / 35. Paleidiklio pastabos: Išorė: pažymėjus stogą 3D vaizde Esc jo neatžymi, skirtukai (Stogas / Fasadas) dingsta – grįžta tik išėjus į kitą zoną (+2 veiksmai).

- **neimanoma** roof-part part1 – norėta pyramid – atskiro stogo tipo „pyramid“ nėra (yra: flat, shed, gable, hip, barn, mansard)
- **netikslu** conservatory f2 – norėta 350×400 @-200,225 a.undefined, gauta 400×300 @-20,775 a.0 (vienslaitis-aliuminis) (nuokrypis 550 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **netikslu** carport f3 – norėta 600×600 @1400,600 a.undefined, gauta 300×550 @1120,575 a.0 (plokscia-viena) (nuokrypis 300 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas

### 20-murinis-priestatai – Senas mūrinis namas su vėlesniais priestatais: pusrūsis, aukštas cokolis, lauko laiptai, skirtingi lubų aukščiai

Veiksmų 191; tikslūs 44 / 63. Paleidiklio pastabos: Pažymėti „Pusrūsis – sandėlis“: vietą uždengia #mini.

- **netikslu** floor-level Pusrūsis – sandėlis (nuokrypis 70 cm) (Grindų lygis apribotas iki 20 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Pusrūsis – katilinė (nuokrypis 70 cm) (Grindų lygis apribotas iki 20 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Daržovių rūsys (nuokrypis 70 cm) (Grindų lygis apribotas iki 20 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Didysis kambarys (nuokrypis 30 cm) (Grindų lygis apribotas iki 70 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Miegamasis (nuokrypis 30 cm) (Grindų lygis apribotas iki 70 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Virtuvė (nuokrypis 30 cm) (Grindų lygis apribotas iki 70 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Koridorius (nuokrypis 30 cm) (Grindų lygis apribotas iki 70 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** floor-level Kambarys (nuokrypis 30 cm) (Grindų lygis apribotas iki 70 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje).)
- **netikslu** ceil-height Priestatas – vonia – norėta 240, gauta 190 (nuokrypis 50 cm)
- **netikslu** ceil-height Priestatas – sandėlis – norėta 240, gauta 190 (nuokrypis 50 cm)
- **neimanoma** window o22 – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiem
- **neimanoma** window o23 – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiem
- **neimanoma** window o24 – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiem
- **netikslu** stairs s1 – norėta 80×260 rot 0, gauta stairs-straight 80×260 rot 0 (nuokrypis 22 cm) (Laiptai kerta sieną ar kitą patalpą – palikti ten, kur spustelėjote. Jei tai ne pusaukščio laiptai pro angą, perkelkite juos į erdvesnę vietą arba rinkitės L ar)
- **netikslu** balcony f8 – norėta 250×100 @450,0 a.1, gauta 300×120 @450,-20 a.1 (klasikinis-stiklas) (nuokrypis 50 cm) – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas
- **nebandyta** high-plinth f2 – cokolio aukštis: 1 a. grindys 45 cm virš žemės (pastovu); aukštesniam cokoliui reikėtų keisti aikštelės lygį reljefe – nebandžiau
- **nebandyta** outside-stairs f3 – lauko laiptai prie durų statomi automatiškai pagal cokolį; rankinio pakopų skaičiaus / aikštelės nustatymo nebandžiau
- **nebandyta** thick-walls f5 – išorinės sienos storio laukas yra (sienos skydelis „Storis“); per sąsają nebandžiau
- **nebandyta** half-hip f6 – stogo kraštinės režimas „Pusvalmis“ yra (Išorė → Stogas → kraštinė); per sąsają nebandžiau
