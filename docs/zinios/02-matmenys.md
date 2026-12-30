# 2. Mažiausi matmenys ir praėjimai (vienbutis namas)

ŽINIOS, surinkta 2026-12-30. Kam: VIDUI, PAGRINDINIUI. Kodas nekeistas.

**Patikimumas:** `tiesiogiai` – atvertas aktas ar puslapis (įrankio ištrauka, ne pažodinis tekstas); `santrauka` – paieškos ištrauka, antrinis šaltinis ar sena redakcija; `nerasta`. Geroji praktika **nėra norma** – programoje tik „patarimas“.

## Svarbiausia

1. **Vonios, WC, virtuvės, koridoriaus matmenų normos vienbučiam namui neradau** (nei buvusiame STR 2.02.09, nei naujame STR 2.02.12:2026).
2. **STR 2.03.01:2019 „Statinių prieinamumas“ vienbučiams neskirtas:** 1 priedo sąraše gyvenamieji – tik 3 ir daugiau butų bei socialinių grupių pastatai.
3. **Laiptams yra gaisrinė norma, kurios programa gal netaiko:** vidiniai laiptai ≥ 0,9 m pločio (programa klaidą rodo tik < 0,8 m). Žr. 2 skyrių – reikia patvirtinti, kad vienbučiui taikoma.

## 1. Durys, praėjimai, aukščiai (norma)

| Kas | Riba | Šaltinis, punktas | Patikimumas | Programoje |
|---|---|---|---|---|
| Durys (nuo 2027) | ≥ 0,85 m pločio, ≥ 2,0 m aukščio | STR 2.02.12:2026 35.6 p. [N] | tiesiogiai | `doorH` 200; vidaus `intDoorW` 80 – tik „rekomendacija“ |
| Evakuacinių durų varčia (iki 15 žm.) | ≥ 0,8 m | Gaisrinės saugos pagrindiniai reikalavimai 117 p. [G] | tiesiogiai | – |
| Evakavimo kelio ir durų aukštis | ≥ 2,0 m (rūsys, retai lankomos – 1,9 m) | [G] 119 p. | tiesiogiai | – |
| Evakavimo kelio plotis | ≥ 1,0 m (be durų varčios) | [G] 120 p. | tiesiogiai | koridorius `minWidth` 90 cm |
| Slenkstis | ≤ 15 cm, tik durų angoje | [G] 110 p. | tiesiogiai | – |
| Laisvas aukštis po išsikišimais | ≥ 2,0 m | STR 2.02.12 35.7 p. [N] | tiesiogiai | – |
| Garažo vartai | ≥ 2,3 m | STR 2.02.12 59 p. [N] | tiesiogiai | `garageGateW` 230 ✔ |

**Tikslinama:** ar [G] 120 p. (1 m) taikomas vienbučio namo vidaus koridoriui. Vienbučiams taikomų išimčių neradau. Saugesnis variantas – koridoriui < 100 cm rodyti patarimą.

35.6 p. taikymo apimtį (visoms vidaus durims ar tik įėjimo) prieš griežtinant vidaus duris perskaityti akto tekste [N].

## 2. Laiptai

| Kas | Norma | Šaltinis | Patikimumas |
|---|---|---|---|
| Rūsio, palėpės ir butų vidiniai laiptai | plotis ≥ 0,9 m (be turėklų), nuolydis ≤ 1:1,25 | Gyvenamųjų pastatų gaisrinės saugos taisyklės, 47 p. 5 lentelė [B] | santrauka (atverta kopija be redakcijos datos, 2011 m. įsakymas) |
| Butų vidiniai laiptai | pakopų aukštis ar plotis gali būti nevienodas | [B2] | santrauka |
| Laiptų aikštelė | ne siauresnė už laiptus | [G] 128 p. | tiesiogiai |
| Pakopos aukštis / gylis | naujame STR ribų neradau; senasis: ≤ 20 / ≥ 25 cm (47.4 p.) | [N], [S] | tiesiogiai / santrauka |

- Programos 20 / 25 cm = lygiai 1:1,25 – su [B] dera.
- `stairW` 90, `stairWErr` 80: pagal [B] riba būtų 90 cm. Ar „butų vidiniai laiptai“ apima vienbučio namo laiptus – mano aiškinimas (vienbučiai priskiriami P.1.4 grupei, santrauka [R]); PROJEKTUOTOJUI patvirtinti.

**Geroji praktika:** plotis 100–110 cm, pakopos aukštis 15–18 cm, gylis 25–33 cm (laiptų gamintojos atstovė [P1], santrauka); patogiausia apie 17 × 29 cm [P2], santrauka.

## 3. Vonia ir WC

Norma vienbučiam: **nerasta**. STR 2.02.12 42 p. reikalauja tik, kad būste būtų vonia ar dušinė ir tualetas.

| Geroji praktika | Reikšmė | Šaltinis | Patikimumas |
|---|---|---|---|
| Laisva vieta prieš unitazą, praustuvą, dušą, vonią | ≥ 75 × 75 cm (zonos gali persidengti) | [P3] | tiesiogiai |
| Laisva vieta į šonus nuo unitazo ašies | po 40 cm (viso 80 cm) | [P3] | tiesiogiai |
| Nuo unitazo priekio iki sienos | ≥ 55 cm | [P4] | santrauka |
| Nuo unitazo iki praustuvo ar dušo | ≥ 20–30 cm | [P4] | santrauka |
| Durys | varčia neturėtų kirsti naudojimosi zonos; mažoje vonioje – stumdomos | [P3] | tiesiogiai |

Pritaikytam (neįgaliesiems) variantui, tik kaip pasirenkamas režimas [A]: durys ≥ 850 mm, tualeto kabina ≥ 1830 × 1830 mm, šalia unitazo 920 mm, įėjime aikštelė 1500 × 1500 mm (tiesiogiai; STR 2.03.01:2019 59–60, 25, 37 p.).

## 4. Virtuvė (tik geroji praktika; norma nerasta)

| Kas | Reikšmė | Šaltinis | Patikimumas |
|---|---|---|---|
| Praėjimas tarp spintelių | min. 90, patogu 100–120 cm | [P5] | santrauka |
| Tas pats (NKBA gairės, JAV) | 110 cm vienam, 120 cm keliems virėjams | [P6] | tiesiogiai |
| Darbo trikampis | kraštinė 1,2–2,7 m, suma 4–8 m | [P6] | tiesiogiai |
| Stalviršis prie plautuvės | 60 cm vienoje ir 45 cm kitoje pusėje | [P6] | tiesiogiai |
| Šalia kaitlentės | 40 ir 30 cm | [P6] | tiesiogiai |
| Šalia šaldytuvo (rankenos pusėje) | 40 cm | [P6] | tiesiogiai |

## 5. Garažas

- Norma garažo vidaus matmenims name: **nerasta** (STR 2.02.12 56–58 p. nukreipia į STR 2.06.04:2014).
- Stovėjimo vieta ≥ 2,5 × 5,0 m – tik iš antrinių šaltinių [P7] (santrauka); pačioje STR 2.06.04 lentelėje šių skaičių patikrinti nepavyko. Prie kliūties šone numatoma 0,6 m zona išlipti (31 lentelės pastaba, tiesiogiai [K]).
- **Geroji praktika:** vienam automobiliui apie 3,5 × 6,0 m [P8] (Australijos šaltinis, santrauka); dviem – apie 6 × 6–7 m, tarp automobilių 0,8–1 m [P9] (santrauka).

## Šaltiniai (atverta 2026-12-30)

- [N] https://e-seimas.lrs.lt/rs/legalact/TAD/94a49b527b0311f1864de6d16ef2f8a6/format/OO3_ODT/ (žr. `01-str-2027.md`)
- [S] https://asa.lt/straipsniai/43048-str-2-02-09-2005-vienbuciai-ir-dvibuciai-gyvenamieji-pastatai (2011 m. tekstas)
- [G] https://www.temidy.lt/teises-aktas/301121 (įsak. 1-338, redakcija nuo 2026-01-08; neoficiali kopija)
- [B] https://www.geslita.lt/uploads/Naudinga%20informacija/Gyvenamuju%20pastatu%20gaisrines%20saugos%20taisykles.pdf (įsak. 1-64, 2011-02-22; **galiojančią redakciją patikrinti**, e-seimas neatsivėrė)
- [B2] https://e-tar.lt/rs/actualedition/TAR.BEFF0DEBA3C9/IESXapRpzH/format/ISO_PDF/
- [R] https://e-seimas.lrs.lt/portal/legalAct/lt/TAD/TAIS.226882 (STR 2.02.01:2004 turinys; netenka galios 2027-01-01)
- [A] https://e-seimas.lrs.lt/rs/actualedition/dcb43cb3ffaf11e990d5d63c859a8aa7/SPfYERrUXb/format/ISO_PDF/ (redakcija nuo 2023-06-09)
- [K] https://e-seimas.lrs.lt/rs/actualedition/TAIS.413395/NHwVYDwISc/format/OO3_ODT/
- [P1] https://finonamai.lt/informacija/gyvenamo-namo-laiptu-matmenys/
- [P2] https://finonamai.lt/informacija/jei-laiptu-pakopa-17-cm-tai-koks-turi-buti-plotis/
- [P3] https://rayon.design/knowledge-base/bathroom/rules
- [P4] https://finonamai.lt/informacija/wc-patalpos-standartinis-plotis/
- [P5] https://www.liebherr.com/en-us/refrigerators-freezers/freshmag/design-and-lifestyle/kitchen-planning-what-to-consider-7830482
- [P6] https://en.wikipedia.org/wiki/Kitchen_Work_Triangle
- [P7] https://kme.lt/aktualijos/automobiliu-stovejimo-vietos-str-298%2F , https://www.vezejugidas.lt/automobilio-matmenu-tikrinimas-parkavimo-metu/
- [P8] https://carsguide.com.au/car-advice/single-car-garage-dimensions-what-is-the-standard-one-car-garage-size-94430
- [P9] https://finonamai.lt/informacija/minimalus-garazas-dviems-automobiliams/

finonamai.lt ir panašūs portalai – žemo patikimumo (nenurodo pirminių šaltinių).
