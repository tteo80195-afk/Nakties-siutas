# Scenarijai SCN-08 „Mažas namas“ ir SCN-10 „Atšaukimas (50 žingsnių)“

Testuotojas šių dviejų scenarijų nebuvo vykdęs. Dabar juos vykdo automatinis testas
`node tests/scenarijai-08-10.js` (Playwright, laisvas prievadas, apie 7 min. su programiniu WebGL; `PHASES=10` arba `PHASES=08` – tik viena dalis).
Visi veiksmai atliekami tikrais pelės paspaudimais, tempimais ir klaviatūra. N.* naudojama tik būsenai perskaityti ir plano vaizdo masteliui nustatyti (vartotojas tą padarytų ratuku).
Visa lentelė su kiekvienu žingsniu, patikra ir UI būsena – [scenarijai-08-10-rezultatai.md](scenarijai-08-10-rezultatai.md) (generuoja testas).

**Rezultatas: SCN-10 – OK, SCN-08 – OK (19/19 patikrų), klaidų konsolėje 0.**

## SCN-10: 50 žingsnių, 50 × Ctrl+Z, 50 × Ctrl+Y / Ctrl+Shift+Z

50 žingsnių nuo tuščio projekto:

- **Planas:** 6 kambariai tempiant, pertvara, 4 durys, 4 langai, sofa ir lova iš katalogo, pasukimas (R), trynimas (Delete), pervadinimas, tipo keitimas, sienos patraukimas, kopija (Ctrl+D), lango plotis skydelyje, lango pertempimas.
- **Garažas:** automatiškai sukuriamas atskiras garažo stogas (kol namas vieno aukšto), pridėti garažo vartai.
- **Aukštai:** pridėtas 2 aukštas su kontūro kopija, padalyta patalpa, laiptai.
- **Išorė:** 2 kartus pakeistas stogo tipas, nuolydis, danga, fasadas, rėmų ir cokolio spalvos, pamatai.
- **Sklypas:** plotis ir gylis, tvora, šiaurės kryptis, terasa.
- **Apdaila:** grindys, sienų spalva visam aukštui, vonios plytelės.
- **Rūsys ir aukštai:** pridėtas ir ištrintas rūsys, ištrintas 2 aukštas (per dialogą), pridėtas WC.

Rezultatai:

- **Istorija:** kiekvienas žingsnis istorijoje sukuria lygiai vieną įrašą.
- **Atšaukimai:** po kiekvieno iš 50 atšaukimų sutampa projekto JSON, 2D planas (nupieštų kambarių ir angų ID), 3D scena (tinklų skaičius ir gaubiamoji dėžė) ir sąmatos suma. Lyginama su būsena prieš atšauktą žingsnį.
- **Pradžia ir pabaiga:** po 50 atšaukimų projektas lygus pradiniam, po 50 pakartojimų – galutiniam.
- **Garažo stogas:** garažas ir jo stogas atšaukiami vienu žingsniu.
- **Mygtukas:** „Atšaukti“ po visko išjungiamas.

## SCN-08: mažas namas nuo nulio

**Namas:** 8,6 × 6,8 m, 1 aukštas. Bendrasis plotas 58,5 m², naudingasis 50,5 m²: svetainė 19,4, miegamasis 11,0, virtuvė 8,5, prieškambaris 7,9, WC 3,3 m². Naujokas atliko 37 veiksmus (virtuvė dabar atspėjama automatiškai, žr. 7 punktą).

**Normos.** Pranešimai suprantami, su skaičiais ir patarimu, ir dingsta pataisius:

| Kada | Pranešimas | Ką darė naujokas |
|---|---|---|
| Nubraižius kambarius | „Nėra lango: Svetainė / Virtuvė / Miegamasis“ | Įdėjo langus |
| Nubraižius kambarius | „Nėra vonios“ | Įdėjo dušą WC |
| Nubraižius kambarius | „Maža patalpa: Miegamasis – plotas turi būti ne mažesnis kaip 9 m², dabar 7,3 m²“ (rodoma ir kambario skydelyje) | Skydelyje įvedė ilgį 380 cm |
| Įdėjus po vieną langą | „Per mažai šviesos: Svetainė – 1:15, reikia bent 1:8, reikia ~2,4 m² langų“ | Pridėjo antrą langą |
| Įdėjus po vieną langą | „Mažoka šviesos: Miegamasis – 1:9“ | Pakeitė lango plotį į 150 cm |

WC (4,4 m²) ir virtuvė (10,2 m²) pranešimų negauna.

**Sąmata:**
- 94 478 T už 50,5 m², tai yra apie 1 870 T/m². Tai neįtartina naujo namo Lietuvoje kaina.
- Skaičius skydelyje sutampa su skaičiavimu.
- Stogas sukurtas automatiškai: dvišlaitis, 16 100 T, matosi 3D.

**A++.** Iš pradžių klasė A+, nes trūksta atsinaujinančios energijos. Klaida rodoma su paaiškinimu. Vienas „Taikyti“ (~3 kW saulės elektrinė, +1 770 T) duoda A++, ir klaida dingsta. Galutiniame projekte normų klaidų nėra.

**UI.** Patikrinta 17 būsenų:
- 1440×900: kiekvienas žingsnis;
- 1280×720 ir 1024×768: planas, sąmata ir tuščias planas.

Plūduriuojančios kortelės, plano sluoksnis, 3D, skydelis, pranešimas ir skydelio mygtukai nesidengia, horizontalaus slinkimo nėra.

## Rastos ir ištaisytos klaidos

1. **Atšaukus aukšto pridėjimą, kai tas aukštas rodomas, programa lūždavo.**
   - Klaida: `TypeError: Cannot read properties of undefined (reading 'height')` (app.js panelLevel).
   - Pasekmės: skydelis ir 3D likdavo neatnaujinti, o toliau braižoma būdavo į neegzistuojantį aukštą.
   - Pirmame paleidime dėl to nesutapo 47 iš 49 atšaukimų ir 25 klaidos konsolėje.
   - Taisymas: `app.js` `restore()` pereina į esamą aukštą (1 aukštą) ir atnaujina 3D fokusą.
2. **Atšaukus istorijos „dabartinė“ būsena nesutapdavo su atkurtu projektu.**
   - Priežastis: `normalize` ir piešimas papildo laukų, pvz. `sections: []`.
   - Pasekmė: pirmas tuščias veiksmas po atšaukimo įrašydavo fantominį žingsnį.
   - Taisymas: `restore()` po perpiešimo nustato `hist.last` pagal atkurtą projektą.
3. **Pasirinkus braižymo įrankį, kai kas nors pažymėta, skydelyje likdavo pažymėto objekto parinktys.**
   - Pavyzdžiui, nubraižius kambarį ir dar kartą spaudus „Kambarys“, patalpos tipo pasirinkti nebuvo galima. Taip pat būdavo su durų tipu („Garažo vartai“) ir lango dydžiu.
   - Taisymas: `app.js` `setTool()` braižymo įrankiams nuima pažymėjimą.
4. **Užuominos burbulas uždengdavo mastelio mygtukus ir mastelio liniuotę** (1440×900).
   - Taisymas: `app.css` `.bottom{right:120px}` (buvo 70px).
5. **1280×720 ekrane:**
   - paskutinė įrankių eilutė („Matuoti“, „Pjūvio linija“) būdavo paslėpta slenkamoje srityje be slinkties juostos;
   - kortelė „Nubraižykite pirmą kambarį“ uždengdavo aukštų kortelę.
   - Taisymas: `app.css` – žemame ekrane trumpesnis aukštų sąrašas (`@media (max-height:800px)`), o tuščio plano kortelė siauresnė už plano laisvą dalį.
6. **Gramatika normų pranešimuose.**
   - Buvo „Miegamasis turi būti ne mažesnė kaip 9 m²“ (giminė nederinta).
   - Dabar „Miegamasis: plotas turi būti ne mažesnis kaip 9 m²“. Taip pat pataisytas pranešimas apie plotį.
   - Failas `norms.js` (agento B) – keistos tik dvi eilutės su tekstu.

7. **Tipas „Pagal dydį“ niekada neatspėdavo virtuvės.** 10 m² patalpa prie svetainės tapdavo „Patalpa“.
   - Dabar virtuvė atspėjama, kai name jos dar nėra, patalpa ~7–13,5 m² ir ribojasi su svetaine arba turi išorinę sieną (≥ 1 m kraštinė, kurios ≥ 50 % nesiriboja su kitomis patalpomis).
   - 7–8 m² patalpa laikoma virtuve tik prie svetainės, kitaip tai vonia. 14 m² ir didesnė lieka miegamuoju (kaip T14).
   - Antroji virtuvė neatspėjama. Antrame aukšte be svetainės virtuvė neatspėjama.
   - Taisymas: `app.js` `guessRoomType()` (agento C2 kodas, siauras pakeitimas) ir pagalbinė funkcija `sharedEdge()`.
   - Testas: `tests/radiniai-c.js` – T14 papildymas su 7 atvejais. Atspėjimas naudojamas tik braižant ranka, generatorius ir šablonai jo nenaudoja.

**Kitų failai, kuriuos teko keisti:**
- `app/js/norms.js` (agento B): 6 punktas;
- bendri `app/js/app.js` ir `app/css/app.css`: siauri pakeitimai su komentarais „SCN-08/10“;
- `app/js/app.js` `guessRoomType()` ir `tests/radiniai-c.js` (agento C2): 7 punktas.

Po pakeitimų `tests/misija.js` (T8) vis dar praeina, klaidų 0.

## Pastebėta, bet nekeista

- **„Nėra vonios“ patarimas siūlo tik „Pridėkite vonios kambarį“.** Mažam namui užtenka dušo WC, kurį normų patikra ir priima. Tekstą verta papildyti: „…arba dušą WC“. Tai agento B failas, palikta jam.
- **Piešimas be įrašo į istoriją papildo projektą lauku `sections: []`.** Taip daro pjūvio linijų modulis. Dabar tai nekenkia (žr. 2 punktą), bet geriau būtų, kad `normalize` turėtų šį numatytą lauką.
