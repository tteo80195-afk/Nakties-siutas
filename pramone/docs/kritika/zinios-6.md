# Naujoko kritika 6 = 4 rato „kritika 5“: visi šablonai iš vidaus, 14:34 UTC

(`zinios-5.md` jau užimtas sąmatos radiniais.) `kurimas` **a6b5b64**, 1100×800, kiekviename šablone paspausta „Viduje“ ir vertintas pirmas kadras – tai, ką žmogus pamato iš karto. **tikra** – atrodo kaip ta patalpa; **tuščia** – beveik nėra daiktų; **keista** – yra, bet trukdo ar atrodo ne taip.

## 1 dalis: 01–10

| # | Šablonas | Atsidaro patalpa | Vertinimas | Kodėl | Kam |
|---|---|---|---|---|---|
| 01 | Miesto biurų bokštas | Vestibiulis | tikra | registratūra, foteliai | |
| 02 | Pakopinis akmens bokštas | Vestibiulis | keista | dvi storos tamsios kolonos tiesiai prieš kamerą, užstoja registratūrą | BOKSTAI / BRANDUOLYS |
| 03 | Apvalus viešbučio bokštas | Vestibiulis | tikra | kolonos, sofos, registratūra | |
| 04 | Butų bokštas | Vestibiulis | keista | kolona per kadro vidurį uždengia registratūrą ([nuotrauka](9-vidus-04-butu-bokstas.jpg)) | BOKSTAI / BRANDUOLYS |
| 05 | Mišrus 80 aukštų | Vestibiulis | tikra | kolonos labai stambios, bet vaizdas suprantamas | |
| 06 | Įstrižinio tinklo | Atviras biuras | tikra | stalai, monitoriai, fasado tinklas | |
| 07 | Lęšio formos | Atviras biuras | tikra | stalai, kėdės, ekranai | |
| 08 | Plytų namas | Svetainė su virtuve | tuščia | tik sofa ir langas; virtuvė už nugaros, stalo nesimato ([nuotrauka](9-vidus-08-svetaine.jpg)) | BRANDUOLYS (kameros kryptis) |
| 09 | Miesto kvartalas | Parduotuvė arba kavinė | keista | atrodo kaip biblioteka: lentynos „knygų“, nėra kasos, vitrinos, staliukų ([nuotrauka](9-vidus-09-parduotuve.jpg)) | BOKSTAI (daugiabučių vidus) |
| 10 | Taškinis 16 aukštų | Svetainė su virtuve | tuščia | langas ir sofos kraštas; virtuvės nesimato | BRANDUOLYS |

**1–10:** tikra 5, keista 3, tuščia 2. Bendras dalykas: kamera pradinėje vietoje neatsižvelgia į kolonas ir į tai, kur patalpoje daiktai – ją verta statyti prie durų ir sukti į daugiausia baldų turinčią pusę, o jei spindulys užkliūva už kolonos, pasislinkti.

## 2 dalis: 11–20

| # | Šablonas | Atsidaro patalpa | Vertinimas | Kodėl | Kam |
|---|---|---|---|---|---|
| 11 | Mažų butų su galerijomis | Kambarys su virtuvės niša | tuščia | sofa ir langas; nišos nesimato | BRANDUOLYS |
| 12 | Nuomos su koridoriumi | Parduotuvė arba kavinė | keista | kolona per kadro vidurį, lentynos tik kraštuose ([nuotrauka](9-vidus-12-parduotuve.jpg)) | BOKSTAI / BRANDUOLYS |
| 13 | L formos prie parko | Svetainė su virtuve | tuščia | langas ir sofa | BRANDUOLYS |
| 14 | Laiptuotas | Svetainė su virtuve | tuščia | tas pats | BRANDUOLYS |
| 15–19 | Miesto, požeminis, pusaukščių, prekybos centro, oro uosto parkingai | Stovėjimo aikštelė | tikra | automobiliai, ženklinimas, kolonos | |
| 20 | Įkrovimo stotelė | Stovėjimo aikštelė | tikra | vaizdas geras, bet santraukoje „Aukštis 1,30 m“ (žr. žemiau) | HANGARAI |

**11–20:** tikra 6, tuščia 3, keista 1.

## 3 dalis: 21–30

| # | Šablonas | Atsidaro patalpa | Vertinimas | Kodėl | Kam |
|---|---|---|---|---|---|
| 21–22 | Persėdimo aikštelė, biurų kvartalo parkingas | Stovėjimo aikštelė | tikra | | |
| 23 | Logistikos sandėlis | Stelažų zona | keista | kamera prie pat stelažo, salės nesimato ([nuotrauka](9-vidus-23-stelazai.jpg)) | HANGARAI |
| 24 | Gamybos cechas | Gamybos salė | tikra | kranas, praėjimas, staklės – geriausias vaizdas | |
| 25 | Lėktuvų priežiūros angaras | Orlaivių zona | tikra | | |
| 26 | Sporto arena | Sporto salė | tikra | arkos, vartai, žmonės | |
| 27 | Arkinis angaras | Orlaivių zona | tikra | | |
| 28 | Sunkvežimių servisas | Remonto salė | keista | priekaba per pusę kadro ([nuotrauka](9-vidus-28-servisas.jpg)) | HANGARAI |
| 29 | Technikos pastogė | Technikos zona | tikra | traktoriai, ritiniai | |
| 30 | Mažas miesto sandėlis | Stelažų zona | keista | kaip 23 | HANGARAI |

**21–30:** tikra 7, keista 3.

## 4 dalis: 31–38 (pirtys)

31–35, 37, 38 (baseinų salės) ir 36 (vestibiulis) – **visos tikros**: vanduo, gultai, mediniai stogai, langai. Smulkiau: „Kupolinis hamamas“ atsidaro į tokią pat baseinų salę kaip kiti – šildomo akmens gulto, kupolo su „žvaigždėmis“ iš pradinio kadro nesimato.

## Klaida, pastebėta pakeliui: „Aukštis“ santraukoje

Pirtyje santrauka rašo **Aukštis 3,60 m**, nors „Salės aukštis“ 5,5–6,5 m (`miesto-pirtis`, `plaukimo-baseinas`, `hamamas`, `rotonda`); įkrovimo stotelėje – 1,30 m. Priežastis: `sasaja/skydeliai.js` 13 eil. ima didžiausią `aukstas.z + aukstas.h`, o salės stogas ir stoginė į aukštus neįeina. → BRANDUOLYS (arba PIRTYS: aukšto `h` = salės aukštis).

## 5 dalis: 39–48 (futuristiniai), įkelta 14:47 UTC

| # | Šablonas | Atsidaro patalpa | Vertinimas | Kodėl | Kam |
|---|---|---|---|---|---|
| 39 | Būstinė su atriumu | Atriumas | tikra | balkonai, medis, žmonės – geriausias vaizdas visoje programoje | |
| 40–43 | Tyrimų centras, dangaus tiltai, žiedas, suktas bokštas | Vestibiulis / priimamasis | tikra | sofos, kavinės stalai, stiklas | |
| 44–45 | Konsolių sluoksniai, miesto vartai | Biurų erdvė | tikra | baldai toli nuo kameros, pirmas planas tuščias | |
| 46 | Pusmėnulio viešbutis | Priimamasis | keista | liftų durys – dvi pilkos plokštės sienoje be staktų ir mygtukų ([nuotrauka](9-vidus-46-liftu-durys.jpg)) | ATEITIS |
| 47 | Biosferos kupolas | Tropinis sodas | tikra | | |
| 48 | Lieknas trikampis bokštas | Vestibiulis | tikra | | |

## Iš viso 48: **tikra 35, keista 8, tuščia 5**

Taisyti pirmiausia (daugiausia šablonų vienu pakeitimu):

1. Butų „Svetainė su virtuve“ (08, 10, 11, 13, 14): pradinę kamerą sukti į virtuvę ir stalą. → BRANDUOLYS
2. Kamera neturi prasidėti priešais koloną, stelažą ar priekabą (02, 04, 12, 23, 28, 30). → BRANDUOLYS
3. Daugiabučio parduotuvė (09): kasa, vitrina, staliukai. → BOKSTAI

## 5 ratas: 13 tuščių ir keistų patalpų pakartotinė patikra (15:05–15:11 UTC)

**PASENĘ:** matuota sena versija; dabartinis rezultatas – `zinios-12.md` (12 iš 13 sutvarkyta).

`kurimas` nepasikeitė nuo matavimo (a6b5b64), tad joje visos 13 tokios pat. Papildomai surinktos nesulietos šakos ir tos pačios patalpos nufotografuotos iš naujo: `bokstai` 1360ffe (02, 04, 08–14), `hangarai` 3536661 (23, 28, 30), `ateitis` 7bdf819 (46).

**Sutvarkyta: 0 iš 13** – nei vienoje šakoje vaizdas iš esmės nepasikeitė.

| Tuščia | Keista |
|---|---|
| 08, 10, 11, 13, 14 (svetainės: virtuvė lieka už nugaros) | 02, 04, 12 (kolona prieš kamerą), 09 (parduotuvė kaip biblioteka), 23, 30 (kamera į stelažą), 28 (priekaba per pusę kadro), 46 (liftų durys – pilkos plokštės) |

→ BRANDUOLYS: 12 iš 13 lemia žiūrėjimo taško parinkimas, ne baldai. `src/vaizdas/scena.js`, `vidausTaskas` (apie 225 eil.): stovima prie durų ir žiūrima į patalpos vidurį, kliūtys netikrinamos. Siūlymas: išbandyti kelis taškus (durys ir kampai), atmesti tuos, kur arčiau kaip 2,5 m priešais yra kolona, stelažas ar priekaba, iš likusių imti tą, kur kadre daugiausia daiktų. Vienas pataisymas apimtų visus šešis tipus.
