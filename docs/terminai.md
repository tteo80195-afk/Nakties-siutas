# Terminų žodynas ir rašybos taisyklės

Vienas sąrašas sąsajai, sąmatai, normų ataskaitai, brėžiniams ir vertimams. Kai keičiate tekstą programoje, imkite terminą iš čia. Verčiant į kitą kalbą, imkite stulpelį EN (anglų k. – kaip pavyzdys; kitoms kalboms – tas pats principas).

**Pagrindinė taisyklė.** Vartojame Lietuvos reglamentų terminus: STR, HN, gaisrinės saugos taisyklių, Nekilnojamojo turto kadastro. Nevartojame „europinių“ ar rinkodaros pavadinimų: „euro langas“, „eurostandartas“, „europinė kokybė“, „euro remontas“, „europinis kvadratas“. Standartus nurodome lietuvišku žymeniu su numeriu (pvz., LST EN 14604), be žodžio „europinis“. Kai Lietuvos termino nėra, renkamės aprašomąjį lietuvišką žodį, ne anglicizmą.

## Skaičiai, vienetai, pinigai

| Kaip rašome | Pavyzdys | Ne taip | Pastaba |
|---|---|---|---|
| Tūkstančius skiriame nelaužomu tarpu | 1 250 000 € | 1.250.000 €, 1,250,000 € | `toLocaleString(N.LOCALE)`; lietuviškai `lt-LT` |
| Dešimtainis skirtukas – kablelis | 2,5 m; 16,3 m² | 2.5 m | Vertime – pagal kalbą (en-GB: 2.5 m) |
| Tarp skaičiaus ir vieneto – tarpas | 120 cm, 30 %, 21 °C | 120cm, 30% | Išimtis: laipsniai kampui – 35° |
| Plotas | m² (viršutinis indeksas) | m2, kv. m, kv.m. | CSV ir DXF, kur ² negalima – „m2“ |
| Tūris | m³ | m3, kub. m | |
| Ilgiai plane | cm; brėžiniuose – mm | | Brėžinio matmenys – mm be vieneto, legendoje „Matmenys mm“ |
| Šilumos perdavimo koeficientas | U = 0,15 W/(m²·K) | W/m2K | |
| Energija | kWh/m² per metus | kWh/m2/m. | |
| Pinigai | 12 500 € (ženklas po skaičiaus) | €12,500, EUR 12500 | Programos valiuta – tereriai: 12 500 T (1 T ≈ 1 € rinkos kainos) |
| PVM | „su PVM 21 %“, „be PVM“ | VAT, pvm (mažosiomis) | Sąmatoje visada nurodome, ar kaina su PVM |
| Data | 2026-12-13 | 12/13/2026, 13.12.2026 | ISO tvarka, kaip e-TAR |
| Kiekis | vnt., kompl., m, m², m³, kg, t, val. | pcs, h | Sąmatos stulpelis „Mato vnt.“ |

## Dokumentai ir procesas

| LT terminas | Reikšmė | EN | Šaltinis / pastaba |
|---|---|---|---|
| STR (statybos techninis reglamentas) | Privalomas statybos reikalavimų dokumentas | building technical regulation (STR) | Santrumpą paliekame; vertime – „STR 2.02.12:2026“ |
| HN (higienos norma) | Sveikatos apsaugos reikalavimai | hygiene standard (HN) | pvz., HN 42:2009 – mikroklimatas |
| Gaisrinės saugos pagrindiniai reikalavimai | PAGD 2010-12-07 įsakymas Nr. 1-338 | basic fire safety requirements | Normų ataskaitoje – su punktu |
| Bendrosios gaisrinės saugos taisyklės | Naudojimo reikalavimai (dūmų detektoriai) | general fire safety rules | |
| Detalusis planas | Teritorijos planavimo dokumentas su sklypo reglamentu | detailed plan | Aukštis, užstatymo tankis |
| Sklypo reglamentas | Sklypo naudojimo ir užstatymo reikalavimai | plot regulations | |
| Projektiniai pasiūlymai | Pirmasis projekto etapas | design proposals | |
| Techninis projektas | Projektas statybą leidžiančiam dokumentui gauti | technical design | |
| Statybą leidžiantis dokumentas (SLD) | Statybos leidimas | building permit | „Leidimas statyti“ – tik kalbant paprastai |
| Statinio kategorija: nesudėtingasis / neypatingasis / ypatingasis | Pagal STR 1.01.03 | simple / non-special / special structure | Individualus namas dažniausiai – neypatingasis |
| Statinio užbaigimas | Pripažinimas tinkamu naudoti | completion of construction | |
| Ekspertizė | Projekto patikra | design review | Mūsų patikra – „supaprastinta“, ne ekspertizė |

## Plotai (STR 2.02.01:2004, STR 2.02.12:2026)

| LT terminas | Reikšmė programoje | EN | Pastaba |
|---|---|---|---|
| Naudingasis plotas | Gyvenamųjų ir pagalbinių patalpų grynasis plotas, be dalių < 1,6 m aukščio | useful floor area | Kadastrinis rodiklis |
| Gyvenamasis plotas | Kambarių (svetainė, miegamieji, kabinetai) plotas | living area | |
| Pagalbinis plotas | Virtuvė, vonia, WC, koridorius, sandėliukas, techninė | auxiliary area | |
| Bendrasis plotas | Naudingasis + negyvenamosios patalpos (garažas, katilinė, sandėlis už šiltos dalies) | total floor area | |
| Statybinis plotas | Pagal išorinį sienų kontūrą | gross external area | **Ne kadastro terminas** – tik statybos kainai už m² palyginti |
| Grynasis plotas | Tarp vidinių sienų paviršių | net area | |
| Užstatymo plotas | Namo projekcija sklype | building footprint | |
| Užstatymo tankis | Užstatymo plotas / sklypo plotas, % | plot coverage ratio | |
| Užstatymo intensyvumas | Visų aukštų bendrasis plotas / sklypo plotas | floor area ratio | |
| Terasa / balkonas | Į naudingąjį plotą neįskaičiuojami, rodomi atskirai | terrace / balcony | |

## Pastatas ir konstrukcijos

| LT terminas | EN | Pastaba |
|---|---|---|
| Aukštas (1 aukštas, 2 aukštas) | floor (ground floor, first floor) | Lietuviškai skaičiuojame nuo 1, ne nuo 0; vertime en-GB – „ground floor“ |
| Rūsys | basement | |
| Mansarda | attic floor (habitable) | Gyvenamas aukštas po šlaitiniu stogu |
| Pastogė | loft, roof space | Negyvenama erdvė po stogu |
| Pastogės sienelė | knee wall | Vidinis aukštis, cm |
| Cokolis | plinth | |
| Pamatai: juostiniai / poliniai / plokštė | strip / pile / raft foundation | |
| Laikančioji siena | load-bearing wall | |
| Pertvara | partition | |
| Perdanga | floor slab | |
| Sąrama | lintel | |
| Šiltinimas | insulation | Ne „termoizoliacija“ sąsajoje |
| Vėjo izoliacija / garų izoliacija | wind barrier / vapour barrier | |
| Stogas: dvišlaitis / keturšlaitis / vienšlaitis / plokščias / mansardinis | gable / hip / shed / flat / mansard roof | |
| Frontonas | gable end | |
| Pusvalmis | half-hip | |
| Kraigas, kraštinė, latakas | ridge, edge, gutter | |
| Stoglangis | roof window | Ne „mansardinis langas“ |
| Evakuacinis langas | escape window | |
| Priešgaisrinės durys EI 30 | fire door EI 30 | Klasė – pagal LST EN 13501-2 |
| Rekuperacija (rekuperatorius) | heat-recovery ventilation | |
| Šilumos siurblys oras–vanduo | air-to-water heat pump | |
| Grindinis šildymas | underfloor heating | |
| Saulės elektrinė | solar power plant (PV) | Ne „saulės baterijos“ |
| Energinio naudingumo klasė A++ | energy performance class A++ | STR 2.01.02:2016 |

## Patalpos

| LT | EN | LT | EN |
|---|---|---|---|
| Svetainė | living room | Prieškambaris | entrance hall |
| Virtuvė su svetaine | kitchen-living room | Holas | hall |
| Miegamasis | bedroom | Koridorius | corridor |
| Vaikų kambarys | children's room | Drabužinė | walk-in wardrobe |
| Kabinetas | study | Skalbykla | laundry |
| Vonia | bathroom | Techninė patalpa | utility room |
| WC | WC | Katilinė | boiler room |
| Garažas | garage | Sandėliukas | storage room |
| Pirtis | sauna | Terasa | terrace |

## Normų patikra

| LT | EN | Pastaba |
|---|---|---|
| Klaida | error | Reikalavimas neįvykdytas |
| Įspėjimas | warning | Gali neatitikti, reikia patikrinti |
| Patarimas | tip | Rekomendacija, ne privalomas reikalavimas |
| Atitinka / Netaikoma | complies / not applicable | |
| Pataisyti | Fix | Vienas atšaukimo žingsnis |
| Kodėl? | Why? | Paaiškinimas ir šaltinis |
| Šaltinis | source | Dokumentas ir punktas; „punktas – patikrinti“, kai punkto dar nesutikrinome |
| Insoliacija | direct sunlight (insolation) | Sąsajoje – „tiesioginė saulė“ |
| Natūrali šviesa | daylight | |
| Bekliūtis durų plotis | clear door width | |
| Pakopa / pakopos gylis | riser / going | 47.4 p.: ≤ 20 cm / ≥ 25 cm |
