# Normų taisyklių trys būsenos (N1, 2026-12-14)

Testuotojo radiniai (savininko prioritetas):
1. Nebuvo būsenos „Nepatikrinta“: taisyklė, kurios nebuvo kuo įvertinti (nėra langų, sklypo duomenų, inžinerinių planų, nežinoma medžiaga), rodyta kaip „Atitinka“.
2. 2 aukšto miegamasis be langų praeidavo evakuacinio lango patikrą (patikra vykdyta tik kai langų > 0).

## Kas pakeista

- `N.Norms.checklist(p)` kiekvienai taisyklei grąžina `state`: `atitinka` / `neatitinka` / `nepatikrinta` (+ `netaikoma`, kai taisyklė šiam namui negalioja – pvz., garažo atskyrimas be garažo). Taip pat `reason` („trūksta duomenų: …“), `basis` (įrodymas: kiek elementų patikrinta), `label` (rodomas tekstas), `status` (suderinamumui: „Klaida“ / „Įspėjimas“ / „Atitinka“ / „Nepatikrinta“ / „Netaikoma“).
- „Atitinka“ – tik kai yra ką tikrinti (`basis` > 0) ir reikalingi duomenys yra. Tuščia aibė – „Nepatikrinta“. Skaičiavimo klaida (pvz., `Eng.lux` ar `Struct.check` išimtis) – „Nepatikrinta“, ne tuščias radinių sąrašas.
- Būsena: klaida ar įspėjimas → neatitinka; tik patarimai → atitinka („Atitinka – su patarimu“), išskyrus garažo duris be EI 30 (privalomas reikalavimas, radinys „patarimas“) → neatitinka.
- `N.Norms.stateCounts(cl)` – suvestinė `{atitinka, neatitinka, nepatikrinta, netaikoma, taikoma}`; nepatikrinta niekada neskaičiuojama kaip atitinkanti.
- Rodoma: normų skydelis (grupė „Nepatikrinta – trūksta duomenų“, suvestinėje „N nepatikrintų taisyklių“, sąmatos bloko mygtuke), ataskaita HTML ir CSV (leidimo ZIP „07 Normų patikra.csv“), PDF normų lapas (antraštė + taisyklių sąrašas), PP kontrolinis sąrašas (8–10 skyriai + suvestinė), leidimo ZIP prielaidų sąrašas („Nepatikrintos normų taisyklės“).
- Evakuacinis langas: miegamasis aukštesniame aukšte be langų (sienoje ar stoge) → klaida „Nėra evakuacinio lango“ su „Pataisyti“ (pridėti langą); su langais, bet be tinkamo – įspėjimas kaip anksčiau. Matmenys 0,5 × 0,8 m, palangė ≤ 1,2 m – `NORM_RULES.escapeSrc` pažymėta TODO-patikrinti, vartotojui – „prielaida – tikslinama“.
- „Konstrukcijos“ taisyklė padalyta: kolizijos (`str-mep`) – atskira taisyklė „Vamzdžiai ir ortakiai per sijas ir sąramas“, nes be inžinerinių planų jos patikrinti negalima.

## Taisyklių auditas (39 taisyklės)

| # | Taisyklė | Kodai | Kada „nepatikrinta“ (trūksta duomenų) | Tuščios aibės / ankstesnė klaida |
|---|---|---|---|---|
| 1 | Patalpų aukštis | height | nėra patalpų | – |
| 2 | Mansardos aukštis | attic | mansardoje nėra patalpų | be pastogės (lubos lygios) anksčiau „Atitinka“ → dabar netaikoma |
| 3 | Mažiausi plotai | area | nėra patalpų su riba | – |
| 4 | Mažiausi pločiai | width | nėra patalpų su riba | – |
| 5 | Natūrali šviesa | light | nėra gyvenamųjų kambarių ar virtuvės | 0 langų – klaida (jau buvo; testuota) |
| 6 | Insoliacija | sun | nėra gyv. kambarių / miegamųjų; nenurodyta šiaurės kryptis | be kambarių anksčiau „Atitinka“ |
| 7 | Vėdinimas be langų | vent | nėra drėgnų patalpų | anksčiau „Atitinka“ be patalpų |
| 8 | Evakuaciniai langai | escape | – (taikoma, kai yra miegamasis ≥ 2 a.) | **0 langų praleista → „Atitinka“; dabar klaida** |
| 9 | Virtuvė | kitchen | nėra patalpų | – |
| 10 | Vonia | bath, baths | nėra patalpų | – |
| 11 | Įėjimas | entrance | nėra patalpų | – |
| 12 | Įėjimo prieinamumas | access | nėra įėjimo durų | anksčiau „Atitinka“ |
| 13 | Lauko durų aukštis, vartai | doorh, garagegate | nėra lauko durų | anksčiau „Atitinka“ |
| 14 | Aptvarai prie žemų palangių | winguard | – | taikoma tik kai yra aukštas > 1,5 m virš žemės; be langų sienose – netaikoma su priežastimi (anksčiau 1 a. namui „Atitinka“) |
| 15 | Durų pločiai | doorw | nėra durų | anksčiau „Atitinka“ |
| 16 | Garažo atskyrimas | garage | – | durys be EI 30 (patarimas) – neatitinka |
| 17 | Laiptai tarp aukštų | stairs | – | – |
| 18 | Laiptų plotis ir statumas | stairw, steep, stairrule, stairspiral, stairrail | 2+ aukštai be laiptų | anksčiau netaikoma |
| 19 | Patekimas į visas patalpas | door, reach | nėra įėjimo į namą | patikra praleidžiama be įėjimo → anksčiau „Atitinka“ |
| 20 | Išėjimas į stogo terasą | roofaccess, teraccess | – | – |
| 21 | Namas sklype | site | numatytasis 30 × 24 m sklypas (neįvesta riba, dydis, reglamentas, matavimai) | anksčiau „Atitinka“ |
| 22 | Atstumas iki ribos | boundary | sklypas; namas netelpa sklype | – |
| 23 | Priešgaisriniai atstumai | fire | sklypas; kaimynų namų padėtis nenurodyta | anksčiau netaikoma |
| 24 | Namo aukštis ≤ 8,5 m | height8 | namas > 8,5 m, reglamento aukščio riba neįvesta | su reglamento riba – netaikoma (tikrina „Aukštis pagal reglamentą“) |
| 25 | Užstatymo tankis | cover | sklypas; užstatymo plotas 0 | anksčiau „Atitinka“ |
| 26 | Užstatymo intensyvumas | reg-intens | sklypas; plotas 0 | anksčiau „Atitinka“ |
| 27–32 | Reglamento ribos | reg-height, reg-floors, reg-dist, reg-line, reg-pitch, reg-green | – | taikoma tik įvedus ribą |
| 33 | Dirbtinė apšvieta | lux | nesugeneruoti inžineriniai planai; skaičiavimo klaida | anksčiau netaikoma; išimtis → „Atitinka“ |
| 34 | Energinė klasė A++ | energy | `energy()` = null; nežinoma sienų konstrukcija, pamatai, fasadas, stogo tipas, šildymas (U imama numatytoji) | anksčiau „Atitinka“ |
| 35 | Katilinė | boiler | – | – |
| 36 | Dūmtraukis ir kuras | chimney | visada (dūmtraukis modelyje nebraižomas) | anksčiau „Patarimas“ |
| 37 | Konstrukcijos | str-lintel, str-span, str-offset | modulis neįkeltas ar klaida; nėra `N.STRUCT_RULES`; perdangos tipui nėra lentelės (`slabs()` jį tyliai praleidžia) | išimtis → anksčiau „Atitinka“ |
| 38 | Vamzdžiai per sijas (nauja) | str-mep | nesugeneruoti inžineriniai planai | anksčiau sujungta su konstrukcijomis |
| 39 | Dūmų detektoriai | smoke | nėra aukštų | įrodymas – baldai arba inžinerijos planas (ir automatinis, įskaičiuotas sąmatoje) |

Tuščias projektas: visos 39 – „nepatikrinta“ („projekte nėra patalpų“).

## 29 šablonai (testas `tests/normu-busenos.js`)

Visuose šablonuose nepatikrinta: insoliacija (šiaurė nenurodyta), priešgaisriniai atstumai (kaimynai nenurodyti), apšvieta ir kolizijos (inžineriniai planai nesugeneruoti); 9 šablonuose dar „Namo aukštis ≤ 8,5 m“ (> 8,5 m be reglamento ribos). Atitinka 17–24, neatitinka 0–3, nepatikrinta 4–5, netaikoma 10–15 taisyklių. 12 šablonų su 2 aukšto miegamaisiais: pašalinus miegamojo langus – evakuacinis langas „neatitinka“ (klaida), rodoma ir plane gyvai.

## Atviri klausimai savininkui

- Sklypas laikomas „įvestu“, jei jis ne numatytasis 30 × 24 m (arba yra riba, reglamentas, matavimai). Tikslesniam sprendimui reikėtų aiškios žymos (pvz., `site.confirmed`) – schemos (E3 / S4) sprendimas.
- Šablonuose šiaurė nenurodyta – insoliacija visada „nepatikrinta“, kol naudotojas nenurodo krypties.
- Kaimynų namų tūriai – sąlyginės vietos (ne tikri kaimynai); su jais taisyklė vertinama, be jų – „nepatikrinta“.
- T40 radinys „Pertvara už namo ribų“ (`partout`) – modelio klaida, ne STR taisyklė; taisyklių sąraše jo nėra.
