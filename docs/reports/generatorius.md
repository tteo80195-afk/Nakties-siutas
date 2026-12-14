# Namo generatorius pagal norus

Vartotojas paprasta kalba nurodo, kokio namo nori. Programa sukuria **3 skirtingus planus**. Kiekvienam parodo, kuo jis skiriasi nuo kitų, normų patikrą, kainą (`N.estimate`) ir energinę klasę. Pasirinktas variantas tampa projektu **vienu atšaukimo žingsniu** (Ctrl+Z grąžina ankstesnį projektą).

## Kur ir kas

- **Įėjimai:**
  - meniu „Projektas → Namas pagal norus (3 variantai)“;
  - pradžios ekrano mygtukas.
  - Dialogas yra `app/js/genui.js`.
- **Programa:**
  - naudingojo ploto ribos, m²;
  - miegamieji (1–5), vonios ir WC (1–3);
  - aukštai: nesvarbu / 1 / 1,5 (mansarda) / 2;
  - virtuvė: atvira su svetaine arba atskira;
  - garažas: nereikia / 1 / 2 vietos;
  - kabinetas, skalbykla;
  - biudžetas (T), stilius: modernus, klasikinis, skandinaviškas, barnhouse;
  - sklypas: dabartinis projekto sklypas su reglamentu, nurodytas dydis (plotis × gylis) arba „nesvarbu“.
- **Kūrėjas:** `N.Gen` faile `app/js/generator.js`.
  - Seną vedlio funkciją `N.genHouse` pradžios ekranas naudoja toliau – ji nepakeista.
  - Kiekvienas variantas kuriamas tuo pačiu universaliu kūrėju kaip šablonai (`N._house`). Todėl durys, langai, baldai, stogas, sklypas ir aplinka yra tokie pat kaip šablonuose.
- **Kortelė:**
  - visų aukštų planai;
  - „kuo skiriasi“;
  - naudingasis plotas (ir norėtos ribos, jei į jas nepateko);
  - miegamieji / vonios;
  - kaina („viršija biudžetą“, jei taip);
  - energinė klasė;
  - normos: „be klaidų ✓“ arba klaidų sąrašas.

![Dialogas](generatorius/gen-dialogas.png)

## Kaip sukuriamas variantas

1. **Formos pagal aukštus:**

   | Aukštai | 1 variantas | 2 variantas | 3 variantas |
   |---|---|---|---|
   | 1 | kompaktiškas stačiakampis | L forma (svetainė išsikiša į pietus, terasa užuovėjoje) | sparnas: garažas sparne (1 vieta), šeimininkų miegamasis atskirame sparne (≥ 3 miegamieji), o mažam namui – „visi kambariai į pietus“ (viena juosta, koridorius prie šiaurinės sienos) |
   | 1,5 arba 2 | kompaktiškas | L forma | sparnas su garažu, kabinetu ar svečių kambariu; jei jų nėra – vienaukštė dienos zona, o antras aukštas (mansarda) tik virš kambarių |
   | nesvarbu | 1 aukšto kompaktiškas | 1 aukšto L forma | 2 aukštų; jei šis > 8 % viršija plotą – 1 aukšto su sparnu |

   Jei reglamentas leidžia tik 1 aukštą, visi trys variantai vieno aukšto. Tai parašyta prie „kuo skiriasi“.
2. **Patalpos juostose** (kaip šablonuose):
   - šiaurėje miegamieji (šeimininkų – su drabužine);
   - pietuose prieškambaris ir šlapių patalpų grupė (vonia, dušas / WC, skalbykla, techninė).
   - Juostos išlyginamos perkeliant vaikų kambarį ar kabinetą (o be garažo – techninę).
   - Ištemptas sandėliukas (≥ 3 m) tampa darbo kambariu su langu.
   - Dviejų aukštų name šlapių patalpų grupė ir techninė dedamos į tą apatinio aukšto juostą, kur geriau išlygina ilgius.
   - Techninė visada šliejasi prie garažo: į garažą veda EI 30 durys iš techninės.
3. **Plotas:**
   - mastelis k ieško prašomo ploto vidurio (2–5 kartojimai, k ∈ 0,62–1,7);
   - kambarių minimalūs matmenys saugomi atskirai.
4. **Biudžetas:** jei kaina viršija, k mažinamas iki apatinės ploto ribos. Jei vis tiek viršija, kortelėje rašoma „viršija biudžetą“.
5. **Stilius:** vidaus apdailos tema, fasadai, stogas.
   - Modernus: plokščias, mansardai – 40° skarda.
   - Klasikinis: dvišlaitis 38° (mansarda 45°), dviaukščiui – keturšlaitis 28°, čerpės.
   - Skandinaviškas: dvišlaitis, skarda, medis.
   - Barnhouse: 45° be karnizų.
   - Reglamento nuolydžio ribos taikomos iš karto: jei plokščias stogas neleidžiamas, dedamas dvišlaitis.
6. **Sklypas ir reglamentas (CED-03):**
   - Namas statomas sklype per `N._house` paraštes:
     - centre pagal plotį;
     - šiaurės pusėje – reglamento atstumas + 0,4 m;
     - pietuose – kiemas, ne mažiau kaip statybos linija.
   - „Dabartinis“ sklypas paslenkamas į projekto koordinates. Ribos, reljefo taškai, reglamentas ir gatvė lieka.
   - Daugiakampiame sklype ieškoma vietos, kur atsarga iki visų kraštinių didžiausia.
   - Įvažiavimas pratęsiamas iki gatvės ribos; medžiai ir kiti aplinkos daiktai už ribos pašalinami.
7. **Patikra ir taisymas:** pilna `N.Norms.check`, toliau iki 8 bandymų.
   - Viršytas kraigas: −5° nuolydžio, mansardoje +20 cm pusaukštės sienelės (iki 160 cm), kitaip siauresnis namas.
   - Per mažai aukščio mansardoje: aukštesnė sienelė.
   - Tankis, intensyvumas, želdynai, atstumai: mažesnis plotas.
   - Kitos klaidos: k ±3 %.
8. **A++:** jei klasė žemesnė, pritaikomas pigiausias `N.Norms.improveCands` patobulinimas, su kuriuo pasiekiama A++. Po T6 numatytasis šiltinimas jau atitinka U(A++), todėl patobulinimo dažniausiai nereikia; jei jis pritaikomas, įrašomas į „kuo skiriasi“.
9. **Baldai:** `N.furnCheckFix`, kaip ir atidarant šabloną.

## Įrodymai: `tests/generatorius.js`

20 skirtingų programų × 3 variantai = **60 planų**. Pradinis „dabartinis“ sklypas yra trapecija 26/30 × 38 m, reglamentas – 4 m iki ribų.

| Rodiklis | Rezultatas |
|---|---|
| Planai be normų klaidų (STR griežtos taisyklės, įskaitant langus, pasiekiamumą ir sklypo reglamentą) | **100 %** (60 / 60) |
| Miegamųjų skaičius = prašytam | **100 %** |
| Vonių ir WC skaičius = prašytam | **100 %** |
| Šlapios patalpos sugrupuotos (kiekviename aukšte viena grupė: bendra siena arba viena prieš kitą per koridorių) | **100 %** |
| Langai visose gyvenamosiose patalpose (atskira patikra teste, ne tik normų modulis) | **100 %** |
| Visos patalpos pasiekiamos per duris (normų „reach“ / „door“) | **100 %** |
| Sklypo reglamentas (tankis, intensyvumas, aukštis, aukštai, atstumai, linija, nuolydis, želdynai) | **100 %** |
| Energinė klasė A++ | **100 %** |
| Naudingasis plotas prašomose ribose | **78,3 %** |
| Ploto nuokrypis nuo prašomo vidurio: mediana / vidurkis / didžiausias | **1,8 % / 6,4 % / 56,9 %** |
| Trys skirtingi variantai kiekvienoje programoje | 20 / 20 |
| Generavimo laikas (3 variantai su patikromis, kaina, baldais): vidurkis / ilgiausias | **1200 ms / 2643 ms** (vienam planui vid. 400 ms) |

Dialoge tikrinama:

- 3 kortelės (planas, kaina, klasė, normos);
- pasirinktas L variantas tampa projektu, „dabartinio“ sklypo ribos ir reglamentas išlieka;
- atšaukimo istorijoje lygiai **+1 žingsnis**, o po Ctrl+Z grįžta ankstesnis projektas;
- pradžios ekrane yra mygtukas;
- konsolėje klaidų nėra.

Iš viso testas tikrina 22 dalykus, rezultatas **OK 22/22**.

**Ploto tikslumas pagal aukštus ir formas:**

- 1 aukšto: 29 / 31 ribose, vid. nuokrypis 2,0 %;
- 2 aukštų: 13 / 17, 8,8 %;
- 1,5 aukšto: 5 / 12, 14,8 %;
- formos:
  - kompaktiškas: 19 / 22, 3,3 %;
  - L forma: 15 / 20, 6,6 %;
  - sparnas: 9 / 11, 5,2 %;
  - viena juosta: 3 / 3, 2,1 %;
  - vienaukštė dienos zona: 1 / 4, 30,1 %.

Daugiausia viršija **maži** (< 100 m²) daugiaaukščiai namai. Laiptų holas yra 2,4 m pločio ir eina per abu aukštus, o mansarda dengia visą namą (kad stogas būtų vientisas). Todėl, pvz., 1 miegamojo mansardinis namas negali būti mažesnis kaip ~107 m². Kortelėje tada rodoma „norėta 80–95“.

**Reglamento programos:**

- **14** (nuolydis 25–45°): modernus plokščias stogas pakeistas dvišlaičiu 30°.
- **15** (kraigas ≤ 8,5 m, ≤ 2 aukštai, 4 m):
  - mansarda 30° su aukštesne sienele;
  - kraigas 8,17 m, iki ribų ≥ 6,8 m;
  - 0 klaidų (be taisymo buvo „Per mažai aukščio mansardoje“).
- **17** (trapecija, 4 m): iki ribų ≥ 6,8 m.
- **18** (tankis ≤ 25 %, linija 6 m): tankis 13,6–18,2 %.
- **Biudžetas:**
  - 8 (200 000 T) ir 19 (190 000 T) programose telpa kompaktiškas variantas, kiti pažymėti „viršija biudžetą“ (8 programos biudžetas pakeltas nuo 190 000 T, nes numatytasis A++ šiltinimas (STR 2.01.02 6 lentelė) barnhouse brangina ~3 %);
  - 13 programoje (240 000 T) telpa visi trys.

## Visi 60 planų

> Kainos – po T6 ir e-seimo A++ pakeitimų: šiltinimas pagal U(A++), Henv(A++) ir 3 kW saulės elektrinė (Kers > 1), todėl ~2–4,5 % didesnės nei pirmojoje ataskaitos versijoje.

| Nr. | Variantas | Naudingasis plotas, m² (nuokrypis) | Mieg./vonios | Kaina, T | Klasė | Klaidų | Šlapios kartu |
|---|---|---|---|---|---|---|---|
| 1 | Kompaktiškas vieno aukšto | 78,1 (+0,8 %) | 1/1 | 147 000 | A++ | 0 | taip |
| 1 | L formos vieno aukšto | 89,6 (+15,6 %) | 1/1 | 158 000 | A++ | 0 | taip |
| 1 | Visi kambariai į pietus | 79,6 (+2,7 %) | 1/1 | 157 000 | A++ | 0 | taip |
| 2 | Kompaktiškas vieno aukšto | 99,3 (-0,7 %) | 2/1 | 176 000 | A++ | 0 | taip |
| 2 | L formos vieno aukšto | 101,2 (+1,2 %) | 2/1 | 183 000 | A++ | 0 | taip |
| 2 | Visi kambariai į pietus | 99,4 (-0,6 %) | 2/1 | 189 000 | A++ | 0 | taip |
| 3 | Kompaktiškas vieno aukšto | 120,8 (+0,7 %) | 3/2 | 193 000 | A++ | 0 | taip |
| 3 | L formos vieno aukšto | 122,2 (+1,8 %) | 3/2 | 196 000 | A++ | 0 | taip |
| 3 | Dviejų aukštų | 122,9 (+2,4 %) | 3/2 | 196 000 | A++ | 0 | taip |
| 4 | Kompaktiškas vieno aukšto | 130,3 (+0,3 %) | 3/2 | 235 000 | A++ | 0 | taip |
| 4 | L formos vieno aukšto | 131,9 (+1,4 %) | 3/2 | 244 000 | A++ | 0 | taip |
| 4 | Vieno aukšto su sparnu | 129,1 (-0,7 %) | 3/2 | 237 000 | A++ | 0 | taip |
| 5 | Kompaktiškas su mansarda | 141,1 (+0,8 %) | 3/2 | 214 000 | A++ | 0 | taip |
| 5 | L formos su mansarda | 149,8 (+7,0 %) | 3/2 | 222 000 | A++ | 0 | taip |
| 5 | Mansarda virš miegamųjų dalies | 141,9 (+1,4 %) | 3/2 | 212 000 | A++ | 0 | taip |
| 6 | Dviejų aukštų | 157,3 (+1,5 %) | 4/2 | 248 000 | A++ | 0 | taip |
| 6 | Dviejų aukštų L formos | 163,1 (+5,3 %) | 4/2 | 252 000 | A++ | 0 | taip |
| 6 | Dviejų aukštų su sparnu | 169,7 (+9,5 %) | 4/2 | 252 000 | A++ | 0 | taip |
| 7 | Kompaktiškas vieno aukšto | 165,5 (+0,3 %) | 4/3 | 289 000 | A++ | 0 | taip |
| 7 | L formos vieno aukšto | 166,0 (+0,6 %) | 4/3 | 297 000 | A++ | 0 | taip |
| 7 | Vieno aukšto su sparnu | 168,2 (+1,9 %) | 4/3 | 304 000 | A++ | 0 | taip |
| 8 | Kompaktiškas vieno aukšto | 109,8 (-0,2 %) | 2/2 | 200 000 | A++ | 0 | taip |
| 8 | L formos vieno aukšto | 121,1 (+10,1 %) | 2/2 | 213 000 (viršija) | A++ | 0 | taip |
| 8 | Visi kambariai į pietus | 113,2 (+2,9 %) | 2/2 | 217 000 (viršija) | A++ | 0 | taip |
| 9 | Dviejų aukštų | 178,7 (+2,1 %) | 5/3 | 263 000 | A++ | 0 | taip |
| 9 | Dviejų aukštų L formos | 188,9 (+8,0 %) | 5/3 | 272 000 | A++ | 0 | taip |
| 9 | Dviejų aukštų su sparnu | 179,2 (+2,4 %) | 5/3 | 270 000 | A++ | 0 | taip |
| 10 | Kompaktiškas su mansarda | 130,5 (+0,4 %) | 3/2 | 216 000 | A++ | 0 | taip |
| 10 | L formos su mansarda | 130,9 (+0,7 %) | 3/2 | 216 000 | A++ | 0 | taip |
| 10 | Su mansarda ir sparnu | 151,2 (+16,3 %) | 3/2 | 233 000 | A++ | 0 | taip |
| 11 | Dviejų aukštų | 116,8 (+16,8 %) | 2/1 | 181 000 | A++ | 0 | taip |
| 11 | Dviejų aukštų L formos | 127,0 (+27,0 %) | 2/1 | 192 000 | A++ | 0 | taip |
| 11 | Dviejų aukštų, vienaukštė dienos zona | 147,2 (+47,2 %) | 2/1 | 200 000 | A++ | 0 | taip |
| 12 | Kompaktiškas vieno aukšto | 141,2 (+0,9 %) | 3/2 | 217 000 | A++ | 0 | taip |
| 12 | L formos vieno aukšto | 140,1 (+0,1 %) | 3/2 | 221 000 | A++ | 0 | taip |
| 12 | Vieno aukšto su sparnu | 140,7 (+0,5 %) | 3/2 | 227 000 | A++ | 0 | taip |
| 13 | Kompaktiškas vieno aukšto | 150,4 (+0,2 %) | 4/2 | 220 000 | A++ | 0 | taip |
| 13 | L formos vieno aukšto | 152,2 (+1,5 %) | 4/2 | 225 000 | A++ | 0 | taip |
| 13 | Dviejų aukštų | 151,9 (+1,3 %) | 4/2 | 226 000 | A++ | 0 | taip |
| 14 | Kompaktiškas vieno aukšto | 118,7 (-1,1 %) | 3/1 | 200 000 | A++ | 0 | taip |
| 14 | L formos vieno aukšto | 118,5 (-1,2 %) | 3/1 | 207 000 | A++ | 0 | taip |
| 14 | Vieno aukšto su sparnu | 120,5 (+0,4 %) | 3/1 | 212 000 | A++ | 0 | taip |
| 15 | Kompaktiškas su mansarda | 177,8 (+9,4 %) | 4/3 | 264 000 | A++ | 0 | taip |
| 15 | L formos su mansarda | 176,9 (+8,9 %) | 4/3 | 264 000 | A++ | 0 | taip |
| 15 | Su mansarda ir sparnu | 195,6 (+20,4 %) | 4/3 | 277 000 | A++ | 0 | taip |
| 16 | Kompaktiškas su mansarda | 106,9 (+22,1 %) | 1/1 | 176 000 | A++ | 0 | taip |
| 16 | L formos su mansarda | 117,1 (+33,8 %) | 1/1 | 184 000 | A++ | 0 | taip |
| 16 | Mansarda virš miegamųjų dalies | 137,3 (+56,9 %) | 1/1 | 198 000 | A++ | 0 | taip |
| 17 | Dviejų aukštų | 188,2 (+1,7 %) | 4/3 | 251 000 | A++ | 0 | taip |
| 17 | Dviejų aukštų L formos | 188,0 (+1,6 %) | 4/3 | 252 000 | A++ | 0 | taip |
| 17 | Dviejų aukštų su sparnu | 182,3 (-1,5 %) | 4/3 | 250 000 | A++ | 0 | taip |
| 18 | Dviejų aukštų | 129,9 (+1,9 %) | 3/2 | 200 000 | A++ | 0 | taip |
| 18 | Dviejų aukštų L formos | 133,2 (+4,4 %) | 3/2 | 202 000 | A++ | 0 | taip |
| 18 | Dviejų aukštų, vienaukštė dienos zona | 146,5 (+14,9 %) | 3/2 | 212 000 | A++ | 0 | taip |
| 19 | Kompaktiškas vieno aukšto | 107,2 (-2,6 %) | 3/1 | 190 000 | A++ | 0 | taip |
| 19 | L formos vieno aukšto | 112,1 (+1,9 %) | 3/1 | 198 000 (viršija) | A++ | 0 | taip |
| 19 | Vieno aukšto su sparnu | 106,2 (-3,4 %) | 3/1 | 200 000 (viršija) | A++ | 0 | taip |
| 20 | Kompaktiškas vieno aukšto | 204,0 (+2,0 %) | 5/3 | 298 000 | A++ | 0 | taip |
| 20 | L formos vieno aukšto | 199,6 (-0,2 %) | 5/3 | 300 000 | A++ | 0 | taip |
| 20 | Vieno aukšto su sparnu | 199,3 (-0,4 %) | 5/3 | 303 000 | A++ | 0 | taip |

## 20 programų planai

**1. Pora, mažas namas**

![1](generatorius/gen-01.png)

**2. Du miegamieji, skandinaviškas**

![2](generatorius/gen-02.png)

**3. Šeima, aukštų skaičius nesvarbu**

![3](generatorius/gen-03.png)

**4. Klasika su garažu, sklypas 25 × 35 m**

![4](generatorius/gen-04.png)

**5. Mansarda, atskira virtuvė**

![5](generatorius/gen-05.png)

**6. Dviejų aukštų su garažu ir kabinetu**

![6](generatorius/gen-06.png)

**7. Barnhouse, 4 miegamieji, 2 vietų garažas, 30 × 35 m**

![7](generatorius/gen-07.png)

**8. Barnhouse su kabinetu, biudžetas 200 000 T**

![8](generatorius/gen-08.png)

**9. Didelė šeima, du aukštai, 2 vietų garažas**

![9](generatorius/gen-09.png)

**10. Mansarda su garažu, skandinaviškas**

![10](generatorius/gen-10.png)

**11. Siauras miesto sklypas 15 × 30 m**

![11](generatorius/gen-11.png)

**12. Atskira virtuvė, be skalbyklos**

![12](generatorius/gen-12.png)

**13. 4 miegamieji, biudžetas 240 000 T**

![13](generatorius/gen-13.png)

**14. Reglamentas: šlaitinis stogas 25–45°**

![14](generatorius/gen-14.png)

**15. Reglamentas: kraigas ≤ 8,5 m, ≤ 2 aukštai, atstumas 4 m**

![15](generatorius/gen-15.png)

**16. Mažas barnhouse su mansarda**

![16](generatorius/gen-16.png)

**17. Dabartinis sklypas: trapecija, atstumas 4 m**

![17](generatorius/gen-17.png)

**18. Reglamentas: tankis ≤ 25 %, statybos linija 6 m**

![18](generatorius/gen-18.png)

**19. Biudžetas 190 000 T, klasika**

![19](generatorius/gen-19.png)

**20. Erdvus vieno aukšto su 2 vietų garažu, 35 × 40 m**

![20](generatorius/gen-20.png)

Trijų programų variantai 3D:

- 6 – dviejų aukštų su garažu ir kabinetu;
- 15 – mansarda su 8,5 m kraigo riba;
- 2 – du miegamieji.

![3D](generatorius/gen-3d.jpg)

## Ribos ir prielaidos

- **Įėjimas visada pietuose** (plano apačioje).
  - Jei gatvė kitoje pusėje (`p.site.street`), įvažiavimą reikės pratęsti ranka.
  - Namo pasukimo ir veidrodžio dar nėra.
- **Mansardos variante su L forma ir vienaukšte dienos zona** priestatų stogus parenka stogo modulis: dažniausiai plokščius šalia pagrindinio šlaito. Klasikiniam stiliui tai mažiau būdinga.
- **Patobulinimas iki A++** keičia apšiltinimo storį (`p.exterior.insRoof` / `insFloor` ir pan.). Jis parašytas kortelėje ir matomas „Energinis naudingumas“ skiltyje.
- **„Kuo skiriasi“ tekstas** sudarytas iš skaičių, todėl į anglų kalbą neverčiamas. Statiniai dialogo tekstai įtraukti į `i18n-en.js`.
- **Plotas lyginamas su normų moduliu** (`N.Norms.areas().naud`, kaip „Plotai“ lentelėje): mansardos dalys žemiau 1,6 m neįskaičiuojamos, garažas neįeina.

Paleisti:

```bash
IMG=docs/reports/generatorius node tests/generatorius.js
```

## Pakeitimai po SCN-07 (atstumas iki ribos – klaida)

Atstumas iki sklypo ribos dabar tikrinamas kaip klaida. Generatorius:
1. po pastatymo sklype tikrina atstumą tuo pačiu būdu kaip normų patikra ir, jei reikia, pastumia namą (`N.Norms.siteFit`);
2. jei forma per plati sklypui (pvz., L forma su garažu 25 m pločio sklype), bando tą pačią formą su garažu sparne (namas siauresnis), o tada kitas formas; dviejų aukštų namui siaurame sklype (15 m) – ir mansardinį variantą;
3. kiekvienam variantui sugeneruoja inžinerinius planus ir pataiso per tamsias patalpas (T25), todėl kortelėje rodoma „apšvieta pagal normą ✓“.
