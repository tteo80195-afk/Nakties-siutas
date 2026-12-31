# STATYBININKAS (e1230) – būsena

Šaka `darbas/e1230-statybininkas`. Žyma „neperžiūrėta specialisto – tik pagalbinė priemonė“ lieka.

**PARUOŠTA: 989f52c0** (langas 01:50) – kainų darbai, 2027 m. normos, DXF ir IFC. Auksiniai 29/29, branduolys 7/7.

**Padaryta** (prieš → po)
1. **Vamzdžiai ir ortakiai vientisi:** neprijungtų 173 → 0 iš 11132, 323 šablonai. `tests/statyb-trasos-vientisos.js` (`PILNAI=1` – visi).
2. **Kainų darbai (a)–(g):** sluoksnis = receptas = kiekis: 60/179 → 180/180 (29 šablonai), `PILNAI=1` 1650/1650 (323). `tests/statyb-receptai.js`. Trys namai ranka: 75/75 dydžių, didžiausias skirtumas 1,42 %. Etapų verčių suma nuo sąmatos: 2,75 → 0,50 €. Sumos +0,12…+2,65 % (29 šablonai); „buvo → yra“ ir šaltiniai – `docs/golden-changes.md`. Kainos klientui nustatymai neliesti.
3. **2027 m. normos pagal datą:** iki 2026-12-31 – STR 2.02.09:2005, nuo 2027-01-01 – STR 2.02.12:2026. Lange „Normos“ – datos laukas, sakinys, kuri redakcija taikoma, ir lentelė „kas keičiasi“; tas pats ataskaitoje ir CSV. `tests/statyb-normos-2027.js`: 1/4 → 82/82. Pakeliui: tankio riba lange visada buvo 20 %, dabar – pagal sklypą.
4. **DXF ir IFC:** 6 namai – 98 neatitikimai → 0, visi 323 šablonai – 0. DXF auditas 0 klaidų, matmenys ±1 mm; „Rūsys −2“ DXF buvo „Rūsys ?2“ (5 šablonai).
   IFC: patalpų tūriai ėjo iki sienų ašių (plotas iš geometrijos iki 31 % per didelis) – dabar 0,2 % ar mažiau; stogas visada faile, visų tipų (buvo tik atidarius 3D); laikančios vidinės sienos, praėjimai be durų, antro rūsio pavadinimas. `tests/statyb-cad.js` (reikia Python `ezdxf`, `ifcopenshell`; be jų rašo „PRALEISTA“).

**Sprendimai**
- Redakciją lemia specialiųjų reikalavimų (arba leidimo prašymo) data, ne statybos pradžia – pagal ŽINIAS. Data nenurodyta – nauja redakcija, ir tai parašyta.
- Naujoje redakcijoje langų santykis ir laiptų pakopa – rekomendacija; labai statūs laiptai (> 22 cm aukščio ar < 22 cm gylio) lieka klaida dėl saugos.

**Tikslinama / nėra šaltinio**
- PAM-10 kainos šaltinis PVM nenurodo; PAM-11 / PAM-12 darbas – „nuo“ kainos be datos; pado armatūra 60 kg/m³ – prielaida.
- Senosios redakcijos tankio interpoliacija (e-seimas atmetė skaitymą, 403) – imama griežtesnė pakopa. Insoliacija vienbučiui – neaišku.

**Likučiai**
- Parapetai ir frontonų sienos virš viršutinio aukšto į IFC neįrašomi.
- 3D kolizijos: 29 baziniai – 0; iš 323 – 21 (buvo 20). `vila-220` šalto vandens trasa ilgesnė nei reikia.
- Krenta ir be mano pakeitimų: `virtuve-inzinerija`, `kainos-trukmes` (M12), `regresija-t3` (ELE-06), `sablonu-laiptai`, `tikslumas-invariantai` (TK-303), `tikslumas-zinarastis`, `tikslumas-vienetai`, `tikslumas-likutis`, `tikslumas-konstrukcijos` ir `-etalonai`, `pamatai-laikancios`, `p-kritikas2`, `p-erdves`.
- Taip pat krenta ir be mano pakeitimų: `laiptai`, `scenarijai-08-10`, `tikslumas-invariantai-2` (193 abiejose versijose). `p-greitas-namas` abiejose versijose nespėja per 15 min. – rezultato nėra.

**Prašymai**
- → PAGRINDINIS: po suliejimo `node tools/sablonai-kainos.js` (kortelių kainos).
- → KOKYBĖ: `tests/normtest.js:4` ir `i18n-en.js` kelias – įrašytas `/home/user/namas/…`, kitur testas nulūžta; imti `__dirname`.
- → ŠABLONAI: 38 pastogės šablonuose 62 vidaus durys 210 cm, o siena po šlaitu ten 205–209 cm. Sąrašą išveda `PILNAI=1 node tests/statyb-cad.js visi`; durų tipą ar vietą turi keisti šablono savininkas.

**Sustota koordinatoriaus nurodymu (12-31); tęsti rytoj, naujų darbų nepradėta.**
- **Padaryta:** vamzdžiai. Kainų darbai, 2027 m. normos, DXF ir IFC buvo baigti ir įkelti dar prieš nurodymą sustoti.
- **Suliejimui:** tik vamzdžiai – `3b66779c`; viskas – PARUOŠTA commit viršuje. Kainų darbai keičia sąmatų sumas (+0,12…+2,65 %), todėl ar juos lieti, sprendžia koordinatorius / savininkas.
- **Nebaigta:** pradėtų ir nebaigtų darbų nėra; likučiai aukščiau.
- **Nuo ko tęsti:** `vila-220` šalto vandens trasa, tada parapetai ir frontonai IFC faile.
