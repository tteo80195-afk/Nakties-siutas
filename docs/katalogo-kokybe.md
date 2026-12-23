# Katalogo duomenų kokybė (generuota: `node tools/variantai-kokybe.js`)

Tikrinami informatorių produktai (`data/katalogas/<kat>.json`). Taisyklės: **dublikatas** – tas pats gamintojas + pavadinimas (be kodų skliaustuose) + matmenys + spalva (net skirtingose parduotuvėse) → paliekamas naujausios datos; **įtartina kaina** – daugiau nei 3× arba mažiau nei ⅓ kategorijos | tipo | vieneto medianos (grupėse ≥ 8) → `kaina-itartina`, nebe „tikras gaminys“ (informatorius gali patvirtinti pastaba „kaina patvirtinta“); **matmenys** – privalomi, išskyrus `MATMENYS_NEBUTINI`; **šviežumas** – data ≤ 90 d.; nuoroda be datos arba senesnė → `patikrinta: pasenę` (nerodoma kaip tikras).

Importo metu pašalinta dublikatų: **43** (iš jų tas pats gaminys skirtingose parduotuvėse: 26). Iš viso įrašų **3800**, tikrų **1813**.

| Kategorija | Įrašų | Tikrų | Įtartina kaina | Pasenę | Nuoroda be datos | Be matmenų (visi / tikri) |
|---|---|---|---|---|---|---|
| aplinka | 114 | 4 | 0 | 0 | 0 | 14 / 0 |
| baldai | 365 | 272 | 37 | 0 | 0 | 67 / 0 |
| dekoras | 86 | 62 | 8 | 0 | 0 | 0 / 0 |
| durys | 152 | 39 | 2 | 0 | 0 | 23 / 0 |
| fasadai | 68 | 38 | 2 | 0 | 0 | 11 / 0 |
| grindys | 352 | 202 | 0 | 0 | 0 | 1 / 0 |
| inzinerija | 121 | 0 | 1 | 0 | 0 | 27 / 0 |
| iranga | 237 | 34 | 29 | 0 | 0 | 197 / 0 |
| kiemas | 212 | 53 | 4 | 0 | 0 | 14 / 0 |
| laiptai | 43 | 33 | 0 | 0 | 0 | 9 / 0 |
| laiptu-priedai | 29 | 5 | 0 | 0 | 0 | 3 / 0 |
| langai | 329 | 176 | 3 | 2 | 0 | 41 / 0 |
| langu-priedai | 102 | 7 | 0 | 0 | 0 | 7 / 0 |
| lubos | 66 | 34 | 0 | 0 | 0 | 18 / 0 |
| medziagos | 83 | 10 | 7 | 53 | 52 | 30 / 0 |
| sienos | 133 | 44 | 7 | 0 | 0 | 40 / 0 |
| sildymas | 85 | 1 | 1 | 0 | 0 | 5 / 0 |
| stogai | 87 | 49 | 0 | 12 | 12 | 58 / 0 |
| sviestuvai | 704 | 505 | 128 | 0 | 0 | 458 / 0 |
| turekliai | 38 | 9 | 3 | 0 | 0 | 15 / 0 |
| virtuves | 53 | 16 | 4 | 0 | 0 | 33 / 0 |
| virtuves-priedai | 99 | 95 | 4 | 0 | 0 | 99 / 0 |
| vonios | 195 | 88 | 5 | 0 | 0 | 75 / 0 |
| vonios-priedai | 47 | 37 | 3 | 0 | 0 | 47 / 0 |

## Įtartinų kainų pavyzdžiai (patikrinti pas pardavėją; jei teisinga – pastaboje „kaina patvirtinta“ ir nauja data)

**baldai** (37)

- `PK-BLD-060076c8` GUNDE – Sulankstomoji kėdė, juoda – 9 vnt.; mediana 39 (n=50)
- `PK-BLD-0f3e63ce` GUNDE – Atlenkiamasis stalas, juoda, 67x67 cm – 29 vnt.; mediana 179 (n=47)
- `PK-BLD-14b5000d` Spinta DAMHUS 60 x 150 x 46 cm – 15.99 vnt.; mediana 279 (n=46)
- `PK-BLD-1a90a7be` MARKKRYPARE – Kilimas, tamsiai pilka, 74x100 cm – 6 vnt.; mediana 44.97 (n=51)

**dekoras** (8)

- `PK-DEK-5ab033df` Roletas ALSTEN 200x180 cm – 59.99 vnt.; mediana 19.99 (n=12)
- `PK-DEK-6c189a9f` Kilimas Domoletti Argentum 063-0377-6121, 230 x 16 – 172 vnt.; mediana 47.99 (n=14)
- `PK-DEK-c1e33606` Dušo užuolaida Ridder Fallin 303205, 200 x 180 cm, – 7.14 vnt.; mediana 22.26 (n=17)
- `PK-DEK-c95e5b78` Roletas SENJA 45x170 cm – 2.97 vnt.; mediana 19.99 (n=12)

**durys** (2)

- `PK-DUR-6bbe75f1` Haustür Kunststoff Genial 106 balta/ąžuolas, dešin – 3990 vnt.; mediana 649 (n=37)
- `PK-DUR-b7dbb84d` Plieninės durys su stakta STALPRODUKT, kairinės – 199 vnt.; mediana 649 (n=37)

**fasadai** (2)

- `PK-FSD-51c9a9f6` Paradyz Ceramika Cloud klinkerinė plyta 33×33 cm – 53.9 ; mediana 7.49 (n=11)
- `PK-FSD-76d6d0ab` Staropolska renovacinė klinkerio apdailos plyta – 1.03 ; mediana 7.49 (n=11)

**inzinerija** (1)

- `PK-INZ-a4764fe8` (skelbimas) ZB-PI-1000 biologinis valymo irenginys – 470 vnt.; mediana 1690 (n=19)

**iranga** (29)

- `PK-IRA-00a54741` Biožidinys Spartherm Architecture SL, juodas – 2185.6 vnt.; mediana 54 (n=10)
- `PK-IRA-0217f042` Geekpure 5 pakopų atvirkštinio osmoso geriamojo va – 159 vnt.; mediana 484.45 (n=13)
- `PK-IRA-031000ac` Garų generatorius Vevor 11 kW – 537.9 vnt.; mediana 1653.15 (n=9)
- `PK-IRA-0791fedd` Jėgos staklės Tunturi Platinum Full Smith Function – 2763.58 vnt.; mediana 745 (n=14)

**kiemas** (4)

- `PK-KIE-0cb3d4cf` Pergola Mirpol Luxe 5,8 x 3 m, aliuminio, antracit – 4037.16 kompl.; mediana 679 (n=16)
- `PK-KIE-38bfa4f3` Ximax Shade sieninė aliuminė pergola su reguliuoja – 2350 kompl.; mediana 679 (n=16)
- `PK-KIE-abb6575b` Aliuminio pergola (Varle.lt) – 2241 kompl.; mediana 679 (n=16)
- `PK-KIE-fbc5f3db` Sodo pergola 3x3 m su slankiojančiu tentu (Morex.l – 99 kompl.; mediana 679 (n=16)

**langai** (3)

- `PK-LNG-2cc0fd46` Fiksuotas panoraminis aliuminio langas 5–10 m², su – 8175 vnt.; mediana 2534 (n=10)
- `PK-LNG-76cba370` Fiksuotas panoraminis aliuminio langas virš 10 m², – 9900 vnt.; mediana 2534 (n=10)
- `PK-LNG-c2b31a37` ARON Basic+ 2 varčių štulpas ESG 1600×1400 – 743 vnt.; mediana 175 (n=26)

**medziagos** (7)

- `PK-MED-10b4efcf` EPS-100 polistireninė plokštė 50 mm – 5.1 ; mediana 20.5 (n=13)
- `PK-MED-40f476e3` Betono misinys maiselyje (C25) 25 kg – 2.85 m; mediana 21 (n=8)
- `PK-MED-453ca7f2` Betonas C12/15 .. C30/37 su pristatymu ir siurbliu – 115 m; mediana 21 (n=8)
- `PK-MED-6237a891` Saramos (gelzbetonines) pagal ilgi – 27.5 vnt.; mediana 2 (n=10)

**sienos** (7)

- `PK-SIE-0065aa86` Viniliniai tapetai, 0,53 cm x 10,05 m, įvairių diz – 8.99 vnt.; mediana 27.99 (n=48)
- `PK-SIE-07d460ef` Sienų dažai VIVACOLOR WALL 7, A bazė, matiniai, 90 – 11.49 ; mediana 44.99 (n=36)
- `PK-SIE-2d586bfc` Sienų dažai VIVACOLOR GREEN LINE WALL 4, matiniai, – 13.49 ; mediana 44.99 (n=36)
- `PK-SIE-558b14d1` Sienų dažai ESKARO AKZENT ROOM, matiniai, A bazė,  – 14.49 ; mediana 44.99 (n=36)

**sildymas** (1)

- `PK-SLD-14c8cc88` REHAU Rautherm PE-Xa 17x2.0 mm, 120 m grindinio si – 95 ; mediana 294 (n=13)

**sviestuvai** (128)

- `PK-SVS-01ff5558` LAMPAN stalinis šviestuvas, balta, 29 cm – 4.99 vnt.; mediana 22.99 (n=34)
- `PK-SVS-02b18333` Šviestuvas lubų Kanlux Riti 27571, GU10, 1 x 25 W, – 16.9 vnt.; mediana 60.9 (n=200)
- `PK-SVS-0377656b` Šviestuvas lubų Kanlux Mini Riti 27579, GU10, 1 x  – 17.9 vnt.; mediana 60.9 (n=200)
- `PK-SVS-03b6018c` Šviestuvas plafonas Light Prestige Georgia LP-049/ – 202 vnt.; mediana 60.9 (n=200)

**turekliai** (3)

- `PK-TRK-322223df` VEVOR trosinių turėklų komplektas (DIY), 121 mova, – 39.81 vnt.; mediana 161.81 (n=12)
- `PK-TRK-34a58ce4` Aliuminio turėklų komplektas, 28 vnt. – 49.01 vnt.; mediana 161.81 (n=12)
- `PK-TRK-981fab3c` Metaliniai turėklų balustrai laiptams, 11 vnt., 11 – 27.44 kompl.; mediana 121.24 (n=15)

**virtuves** (4)

- `PK-VRT-10a30b1b` KARLBY – Stalviršis, riešutmedis/lukštas, 186x3.8  – 225 vnt.; mediana 65 (n=16)
- `PK-VRT-525a53a0` PINNARP – Stalviršis, uosis/lukštas, 246x3.8 cm – 275 vnt.; mediana 65 (n=16)
- `PK-VRT-9bda9454` PINNARP – Stalviršis, riešutmedis/lukštas, 186x3.8 – 225 vnt.; mediana 65 (n=16)
- `PK-VRT-b9656144` VRENA – Stalviršis, ąžuolas/lukštas, 246x2.8 cm – 225 vnt.; mediana 65 (n=16)

**virtuves-priedai** (4)

- `PK-VRP-04b7fa92` Maišytuvas Hansgrohe Talis M54, juoda matinė – 270.47 vnt.; mediana 62.29 (n=19)
- `PK-VRP-3cf90399` Maišytuvas Franke Maris, juoda matinė – 228.07 vnt.; mediana 62.29 (n=19)
- `PK-VRP-6d0534e1` Kaitlentė Bosch PVQ811H26E – 1238 vnt.; mediana 360 (n=20)
- `PK-VRP-aa45cbdf` Maišytuvas Hansgrohe Talis E 110 71710140 – 189 vnt.; mediana 62.29 (n=19)

**vonios** (5)

- `PK-VON-3569e2dd` Vonia CERSANIT MITO RED, 150 x 70 cm, su kojomis – 155 vnt.; mediana 469 (n=38)
- `PK-VON-5f1b1dc0` Praustuvas INVENA NERI, 49 cm, keramika – 59.99 vnt.; mediana 209 (n=36)
- `PK-VON-a7d74ce0` Praustuvas BRUYNZEEL 50x25 – 59.99 vnt.; mediana 209 (n=36)
- `PK-VON-e125e062` Vonia Besco Moya Glam 170 Gold – 2379 vnt.; mediana 469 (n=38)

**vonios-priedai** (3)

- `PK-VNP-32cd90dc` Praustuvo maišytuvas 01211 – 329 vnt.; mediana 79.99 (n=38)
- `PK-VNP-97b4c264` Praustuvo maišytuvas PU 015.00 – 249 vnt.; mediana 79.99 (n=38)
- `PK-VNP-ab2ba239` Praustuvo maišytuvas 03211 – 349 vnt.; mediana 79.99 (n=38)

## Švarumo patikra tikriems gaminiams

Problemų nėra: tikri gaminiai be dublikatų, su matmenimis (kur reikia), nuoroda, data ≤ 90 d. ir kaina ne toliau kaip 3× nuo medianos.
