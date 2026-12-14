# Interjero katalogo papildymas tikromis prekėmis (S5, 2026-12-14)

**Šaltinis:** claude.ai lentelė „Baldų ir medžiagų katalogas“ (revizija 12). Lapas „Katalogas“ (462 eil.) sutampa su `app/js/kat-data.js` (rev 9, skirtumų 0), todėl nauji duomenys imti iš dviejų kitų lapų:
- **„Produktų šeimos“:** PS-05…PS-07 – IKEA sofos KIVIK, VIMLE, SÖDERHAMN, LANDSKRONA, GLOSTAD; stalai SKÅLSTA, DANDERYD, LISABO, MÖRBYLÅNGA, SKOGSTA, GRÅTÖN; 9 kėdžių modeliai. METOD / ENHET / PAX ir virtuvės (PS-01…04) nekeisti – juos tvarko modulis MA.
- **„Apdaila“:** APD-* – akmens masės plytelės, laminatas, vinilas, dažai, tapetai su €/m², pakuote ir šaltiniu.

**Duomenys:** `data/catalog/kat-papildymas.json`, 80 eilučių. Iš jo `node tools/kat-extra-gen.js` sugeneruoja `app/js/kat-data-extra.js`. `kat-import.js` šias eilutes prijungia prie KAT, todėl jos tampa N.ITEMS baldais su spalvų ir audinių variantais arba N.MAT medžiagomis. Kainos imamos kartu su darbu per tą patį kainyną (sąmata = katalogo kortelė).

**Skaičiai (T37, N.catalogCountLine):**

| | Prieš | Po |
|---|---|---|
| Tikros prekės (su šaltiniu ir data) | 99 | 131 (+32) |
| Variantai (spalva, audinys, forma su savo kaina) | 87 | 112 (+25) |
| Parametriniai baldai | 316 | 316 |
| Medžiagos N.MAT | 509 | 532 (+23, visos su šaltiniu) |

**Kas tikra ir kas prielaida:**
- **Kainos ir šaltiniai** – iš lentelės (ikea.com/lt, senukai.lt, kaina24.lt, kainos.lt, 2026-12-14).
- **Tikri matmenys:** stalų (pvz. SKÅLSTA 140×80, LISABO Ø105) ir plytelių / grindų.
- **Prielaidos, tikslinamos** (pažymėtos eilutės pastaboje ir kortelės būsenoje): sofų ir kėdžių matmenys (lentelėje „TODO“), stalų aukštis 75 cm, SKOGSTA 120 gylis 70 cm.
- **Kur tik lojalumo kaina** (keli APD), būsena – „TODO-patikrinti“; kortelėje rodoma kaip „prielaida – tikslinama“.
- **3D** – parametrinis: tas pats sofos, kampinės sofos, stalo ar kėdės modelis su prekės matmenimis.

**Vertinimas (V2 „Katalogo dydis“: < 200 / ~1 000 / > 10 000 baldų su paieška ir filtrais):** prekių skaičius išaugo apie trečdaliu, bet tikrų prekių vis dar ~130. Tai ne lygis 7+ (tam reikia tūkstančių tikrų prekių su šaltiniais), o sąžiningas 3 → ~4. Kitas žingsnis – TYRĖJO užduotis išplėsti lentelę (ne mažiau kaip po 30–50 modelių kiekvienoje kategorijoje su matmenimis iš gamintojo kortelės). Importas jau paruoštas: nauja eilutė JSON faile → prekė programoje.

**Testai:**
- `tests/katalogas-papildymas.js` – 10/10:
  - JSON = JS;
  - kiekviena eilutė su kaina, šaltiniu ir data;
  - 32 baldai ir 23 medžiagos prijungti, neprijungtų 0;
  - matmenys = eilutės;
  - kortelės kaina = sąmatos kaina;
  - T37 skaičiai;
  - paieška;
  - šablonai nepakeisti.
- Kiti: t37-katalogas OK (perskaičiavimas apima ir papildymą), katalogas-variantai OK, baldu-kainos OK, viena-kaina 5/5, stiliaus-paketai OK, `npm run test:core` OK, auksiniai vaizdai 29/29.

## Paieška ir filtrai (S5, 2026-12-14)

Skydelis „Baldai ir įranga“ (`catalog-ui.js`).

**Teksto paieška.** Ieškoma pavadinime, gamintojo ir serijos pavadinime („IKEA“, „KIVIK“), grupėje, pogrupyje, medžiagoje, spalvoje ir parduotuvėje. Diakritikai nesvarbūs („skalsta“ → SKÅLSTA). Kelių žodžių užklausoje turi atitikti visi žodžiai. Senoji paieška su sinonimais (`N.entryMatches`) lieka kaip papildoma.

**Filtrai.** Esami – kaina, plotis, kainų katalogas. Nauji:
- gylis;
- spalvos tonas (`N.toneOf`, 11 tonų);
- rūšis: tikros prekės arba parametriniai baldai;
- parduotuvė (sąrašas sudaromas iš prekių šaltinių: ikea.com/lt, senukai.lt, kaina24.lt ir kt.);
- kategorija (grupės mygtukai veikia ir su filtrais).

**Rikiavimas.** Tinkamiausi (tikros prekės pirma), pigiausi, brangiausi, pavadinimas A–Ž. Rodomas rezultatų skaičius „Rasta: N – su šaltiniu …“. Ženkliukai – per `N.UI.badge`.

**Greitis.** Paieškos indeksas kuriamas vieną kartą visam įrašų sąrašui (1 291 įrašas). Skydelio HTML su filtrais vienam klavišo paspaudimui užtrunka vidutiniškai 3,9 ms, daugiausia 10,3 ms (riba – 50 ms).

**Testas** `tests/katalogas-paieska.js` – 14/14. Taip pat praeina katalogas-variantai ir t37-katalogas, auksiniai vaizdai 29/29.
