# Šablonų laiptai: patogūs, su aikštelėmis, neužstoja durų

Testas: `node tests/sablonu-laiptai.js` (taip pat `tests/laiptai.js`, `tests/sablonu-baldai.js`). Kodas: `app/js/templates.js` (`stairsOk`, `stairsU`, `stairsAt`, `house`).

## Kas buvo

- Šablonų laiptai buvo 19,4 × 25,3 cm (h > 18,5 – `N.stairGeom` „netinka“). Ankstesnis agentas D jau perėjo prie `N.stairFit` / `N.stairMinLen` ilgių (17,2 × 27,6 arba 18,2 × 25) – tai paliekama.
- Rasta papildomai:
  - 4 šablonuose (barn-15, kubas-160, miesto-3, kompaktiskas-110) tiesūs laiptai lipo į koridoriaus galo sieną: paskutinė pakopa – 5 cm nuo sienos, išlipti nėra kur.
  - miesto-3 (3 aukštai) laiptai iš 2 į 3 aukštą stovėjo ant 1→2 aukšto laiptų angos.
  - barn-15 laiptus šablonų pataisos (`tplfix-data.js`) stumdavo į holo vidurį, nes šiaurinėje holo pusėje WC durys likdavo už laiptų.

## Kas padaryta

- Laiptų vieta ir kryptis renkamos iš visų koridoriaus padėčių. Reikalavimai:
  - durys šalia laiptų abiejuose aukštuose, įskaitant jau padėtus laiptus ir jų angas;
  - viršuje laisva aikštelė ≥ 90 cm;
  - apačioje aikštelė kuo ilgesnė;
  - laiptai nestatomi ant žemesnio aukšto angos;
  - laiptai neįlenda į sieną (vidinis sienos paviršius, ne ašis).
- U formos laiptai (`stairs-u`) šablonuose: visu koridoriaus pločiu, abiejų pusių durys šalia jų (`avoidS`). Keliuose aukštuose U laiptai stovi vieni virš kitų, kaip laiptinėje.
- Trumpame hole (laiptų galas < 90 cm nuo vakarinės sienos) anga į dienos zoną perkeliama į pietinę sienos dalį (100 cm). Taip ji neatsiduria prieš laiptų galą.
- Šablonų pakeitimai:
  - barn-15: WC perkeltas į pietinę eilę prie prieškambario, kabinetas 4,0 m;
  - miesto-3: U laiptai, techninė įeinama per prieškambarį, vonios – vakariniame gale, kabinete 2 langai.
- `tplfix-data.js` sugeneruota iš naujo (`node tests/sablonu-baldai.js --write`). Laiptų pataisos nebeliko.

## Rezultatai (`tests/sablonu-laiptai.js`)

| Šablonas | Laiptai | h / b, cm | Aikštelė apačioje / viršuje |
|---|---|---|---|
| barn-15 | tiesūs 470 | 17,2 / 27,6 | 260 / 100 cm |
| mansarda-130 | tiesūs 470 | 17,2 / 27,6 | 110 / 100 cm |
| klasika-mansarda | tiesūs 400 | 18,2 / 25 | 120 / 100 cm |
| kubas-160 | tiesūs 400 + 400 (į stogą) | 18,2 / 25 | 100 / > 4 m |
| dviaukstis-terasa | tiesūs 470 | 17,2 / 27,6 | 270 / 100 cm |
| su-rusiu | tiesūs 405 (rūsys) | 17,5 / 27 | 100 / > 4 m |
| miesto-3 | U 340 × 2 (laiptinė) | 16,3 / 28,2 | 380 / 380 cm |
| dvibutis | tiesūs 470 × 2 | 17,2 / 27,6 | 300 / 110 cm |
| vila-220 | tiesūs 470 | 17,2 / 27,6 | 110 / 340 cm |
| dviaukstis-180 | tiesūs 470 | 17,2 / 27,6 | 170 / 100 cm |
| kompaktiskas-110 | tiesūs 400 | 18,2 / 25 | 55 / > 4 m |
| su-kabinetu-garazu | tiesūs 400 | 18,2 / 25 | 120 / 360 cm |
| pusantro-160 | tiesūs 470 | 17,2 / 27,6 | 170 / 100 cm |

- 13 šablonų, 16 laiptų: visi `stairGeom(...).ok`, nekerta sienų.
- Viršuje aikštelė ≥ 100 cm, laiptai ant angos nestovi, durų neužstoja.
- Normų klaidų 0, baldų pastabų 0.
- `tests/sablonu-baldai.js`: 29/29 šablonų be baldų pastabų ir be spintelių prieš langus.

![miesto-3](sablonu-laiptai-miesto-3.png)
![kubas-160](sablonu-laiptai-kubas-160.png)
![barn-15](sablonu-laiptai-barn-15.png)
![kompaktiskas-110](sablonu-laiptai-kompaktiskas-110.png)

## Atviri klausimai

- **kompaktiskas-110.** Holas 4,8 m, o laiptai 4,0 m. Apačioje lieka 55 cm iki sienos, išlipama ir į šoną (laisvo koridoriaus juosta 1,2 m). Pilnai aikštelei reikėtų ilgesnio holo arba L formos laiptų – sprendžia savininkas.
- **Taisyklė h ≤ 18,5 cm.** Ji griežtesnė už normą: STR 2.02.09:2005 47.4 p. leidžia vidaus laiptų pakopą iki 0,20 m. 18,5 cm – patogumo riba pagal formulę 2h + b ≈ 0,60–0,65 m (STR 2.02.01:2004 11 lentelė). Ji palikta: laiptų skydelyje (`N.stairGeom`) rodoma „netinka“, o normų patikra (`norms.js`) klaidą rodo tik kai h > 20 cm.
- **Aikštelė ≥ 90 cm.** Tai patogumo prielaida (aikštelė ne trumpesnė už laiptų plotį), ne normos skaičius.
- **Šablonų pataisos dar trina 3 rašomuosius stalus** (barn-15, mansarda-130, drugelis-110), kai stalas vaikų kambaryje prie lovos neprieinamas. Vaikų kambarių išdėstymas (`FURN.kids`) neperdarytas.
