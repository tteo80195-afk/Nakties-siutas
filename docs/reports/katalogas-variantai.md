# Katalogo dydis: parametriniai variantai, LT kainos, paieška

Vertinimo sritis 7: katalogo dydis (buvo 6 balai, Cedreo – 7). Testas: `node tests/katalogas-variantai.js` – **OK**.

## Kas yra kataloge (T37, 2026-12-14 – sąžiningi skaičiai)

Ankstesnis skaičius „1 186 įrašai“ buvo išpūstas: 634 iš jų – mūsų sugeneruoti dydžiai su proporcinga kaina (pvz., „Kėdė 30×45 – 47 T“, „40×45 – 59 T“), ne parduotuvių prekės. Dabar prekės, variantai ir parametriniai baldai skaičiuojami atskirai (`N.catalogStats()`, `N.catalogCountLine()` faile `app/js/catalog-variants.js`). Ta pati eilutė rodoma katalogo skydelyje:

**99 tikros prekės (su šaltiniu) · 87 variantai · 285 parametriniai baldai**

| Rūšis | Kiek | Kas tai |
|---|---|---|
| Tikros prekės | **99** | KAT eilutė su šaltiniu (parduotuve), data ir kaina; po vieną kortelę prekei |
| Variantai | **87** | Kitos tų prekių spalvos: atskiros KAT eilutės su savo kaina, šaltiniu ir data (tik tai, ką šaltinis tikrai parduoda) |
| Parametriniai baldai | **285** | 190 mūsų 3D modelių (185 su kainų lentelės pozicija, pvz., BAL-25 „Kėdė“; 5 be kainos su priežastimi) ir 95 KAT eilutės be šaltinio (kaina – prielaida, tikslinama) |
| Į prekes neįskaičiuota: spalvos be šaltinio | 46 | Parametrinių KAT baldų spalvos be parduotuvės ir datos |
| Į prekes neįskaičiuota: parametriniai dydžiai | 686 | Tas pats modelis kitais matmenimis; 634 iš jų su apytiksle kaina (bazinė × dydžio daugiklis), kitų kaina skaičiuojama už m ar m² |
| Medžiagos | 509 | Grindys, sienos, plytelės, dažai, stogo dangos ir kt. (skaičiuojamos atskirai) |

| | Buvo (rodyta) | Dabar |
|---|---|---|
| Katalogo dydis kortelėje / pastaboje | „Kataloge 1 186 variantai“ | „99 tikros prekės (su šaltiniu) · 87 variantai · 285 parametriniai baldai“ |
| Paieška „kėdė“ | 42 įrašai, iš jų 25 sugeneruoti dydžiai | 21: pirma 12 tikrų prekių (IKEA LT, 2026-12-13), tada 9 parametriniai baldai; dydžių nėra |
| Paieška „lova 140“ | dydžiai ir KAT eilutės vienoje eilėje | pirma tikra prekė („Lova su grotelėmis 140×200“), tada parametriniai, gale 9 parametriniai dydžiai su „≈“ ir žyma „apytikslė kaina“ |
| Kortelės kaina | „nuo X“ = bazinė × mažiausio dydžio daugiklis; už m – „310 €/m“ | numatytojo dydžio daikto kaina taip, kaip ją skaičiuoja sąmata (pvz., spinta 2 m – 620 €) |
| Baldų katalogas su LT kainomis (KAT) | rev 9, 462 eil. | rev 9, 462 eil., 194 baldai; iš 327 baldų eilučių 186 turi šaltinį ir datą |

**Kortelė** (katalogo grupės ir paieška) dabar rodo:
- tikrai prekei – parduotuvę ir datą iš KAT eilutės (pvz., „ikea.com/lt · 2026-12-13“) ir nuorodą „nuoroda ↗“ į parduotuvės paiešką. Tiesioginių prekės URL lentelėje nėra, todėl jų negeneruoju;
- parametriniam baldui – kainų lentelės poziciją ir lentelės datą (pvz., „Kainų lentelė BAL-25 · 2026-12-14“, rev 42; data – `window.SHEET_PRICES_META`, kurį dabar rašo `tools/prices-gen.js`);
- KAT eilutei be šaltinio – „šaltinio nėra“;
- žymą viršuje: „tikra prekė“, „parametrinis“ arba „parametrinis dydis“; parametrinio dydžio kaina – „≈ …“ ir žyma „apytikslė kaina“.

**Viena kaina (ARCHITEKTURA-v2 E1).** Kortelės, paieškos įrašo ir dydžio mygtuko kainą skaičiuoja `N.catalogQuote(cat, opt)` (`catalog-variants.js`). Jis kviečia `N.Core.itemQuote(p, it)`, kai S2 jį apibrėš `app/js/core/takeoff-items.js`. Iki tol veikia laikinas `tempQuote` – estimate.js baldų šakos kopija, kode pažymėta `TODO(S2, E1)`. Testas tikrina 315 daiktų: kortelė = sąmatos baldų eilutės.

**Žymos – duomenų laukai** (būsimas `data/products`, E6), ne sąsajos logika:
- KAT variantui – `v.real`;
- daiktui – `it.real` ir `it.productKind` (`product` / `generic`);
- dydžiui – `s.param` ir `s.approx`.

Daikto skydelyje dydžių blokas vadinasi „Parametrinis dydis“, apytikslės kainos rodomos su „≈“ ir paaiškinimu. Mūsų baldams rodomas kainos šaltinis (lentelės pozicija, rev, data).

**3D miniatiūros.** Paieškos kortelėse (anksčiau tik kontūrai) dabar rodomos 3D miniatiūros, piešiamos mūsų atvaizdavimu (`N.itemThumb`, `parts3d/d-furn.js`), su KAT spalva. Jos laikomos talpykloje atmintyje ir piešiamos tingiai: tik matomos kortelės (IntersectionObserver), po truputį. Grupių sąraše miniatiūros buvo ir anksčiau, dabar irgi tingios.

Testas: `node tests/t37-katalogas.js` – **OK**, 15/15. Tikrinama:
- skaičiai perskaičiuojami tiesiai iš `KAT_DATA` ir `N.ITEMS`;
- nė viena tikra prekė neturi proporcingos kainos;
- 99/99 tikrų prekių kortelės rodo šaltinį, datą ir nuorodą, kitos 229 – lentelę su data arba „šaltinio nėra“;
- „kėdė“ – pirma prekės, 0 sugeneruotų dydžių;
- kortelės kaina = sąmatos kaina (315 daiktų);
- miniatiūros; nuoroda kortelėje nepradeda baldo dėjimo.

Ekrano nuotrauka: `t37-katalogas.png`.

**Kainų šaltiniai** (visi įrašai, įskaitant parametrinius dydžius):

| Šaltinis | Įrašų |
|---|---|
| Kainų lentelė (bendrinės pozicijos) | 859 |
| Baldų katalogas su LT kainomis | 327 (186 su šaltiniu ir data) |
| Be kainos, su priežastimi | 17 |

Be kainos palikti daiktai ir priežastys:
- automobilis, motociklas, dviračiai – ne statybų dalis;
- šilumos siurblio lauko blokas – kaina skaičiuojama šildymo sistemoje;
- pašto dėžutė – smulkus priedas.

## Kaip padaryta

**Parametriniai dydžiai** (`app/js/catalog-variants.js`, naujas):
- 124 mūsų baldams be dydžių šeimos priskirta standartinė dydžių eilė pagal tipą. Pavyzdžiui:
  - spintoms, lentynoms, komodoms – 7 pločiai;
  - stalams, sofoms, TV baldams – 6;
  - lovoms – 4 čiužinio pločiai × 200 / 210 cm;
  - kilimams – 6 standartiniai dydžiai;
  - augalams – aukščiai;
  - šviestuvams ir apvaliems baldams – skersmenys;
  - lauko statiniams – 6.
- Naudojamas tas pats 3D modelis su kitais matmenimis, naujų modelių nėra.
- Kaina = bazinė kaina × dydžio daugiklis (~plotas^0,75). Tai įvertinimas, ne parduotuvės kaina, todėl (T37) šie dydžiai rodomi kaip „parametrinis dydis“ su „≈“ ir į prekes neįskaičiuojami. Daiktams, kurių kaina skaičiuojama už m ar m², kiekis keičiasi pats.
- Nekeičiami: kainų katalogo (KAT) gaminiai (tikri gaminiai su tikrais matmenimis), virtuvės moduliai, santechnika, buitinė technika, laiptai ir kūdikio lovytės.

**KAT spalvos.** Kiekviena KAT eilutė yra atskiras gaminys su savo kaina ir šaltiniu, todėl paieškoje kiekviena spalva rodoma atskiru įrašu.

**KAT sinchronizavimas.**
- Komanda: `node tools/kat-gen.js <eksportas>` iš lentelės „Baldų ir medžiagų katalogas“ (rev 9).
- Įrankis dabar įrašo ir lentelės versiją.
- Prijungti nauji gaminiai:
  - IKEA LT sofos, foteliai, stalai, kėdės, lentynos;
  - pakabinami šviestuvai ir sietynai;
  - virtuvių komplektai;
  - dekoro skyrius (užuolaidos, karnizai, kilimai, augalai);
  - teraco ir travertino plytelės, parketas eglute.

**Paieška** ieško visuose įrašuose. Parametriniai dydžiai rodomi tik tada, kai užklausoje yra skaičius (T37). Pavyzdžiui, „lova 140“ randa 140 cm lovas, „aksominė sofa“ – KAT spalvas. Paspaudus įrašą, daiktas dedamas to dydžio ir spalvos. Pataisyti du kodo vietos:
- `app.js` (dedama su dydžiu ir spalva);
- `plan2d.js` (šešėlis ir padėjimas su dydžiu).

Grupių sąraše kortelės lieka po vieną baldui (su „N dydž.“), todėl sąrašas neišsipučia.

**Parduotuvių nuorodos.** Daikto skydelio bloke „Kainų katalogas“ rodoma „Parduotuvėse: …“, jei KAT šaltinyje nurodyta žinoma LT parduotuvė:
- ikea.com/lt, senukai.lt ir varle.lt – paieškos nuoroda pagal gaminio pavadinimą (IKEA – pagal gaminio vardą iš pastabų, pvz., „VALNÄS“);
- kaina24.lt, kainos.lt, ermitazas.lt, pigu.lt, topocentras.lt, bigbox.lt – pagrindinis parduotuvės puslapis.

Tiesioginių prekės nuorodų lentelėje nėra, todėl jų negeneruoju.

## 3D greitis

300 baldų vila-220 šablone (programinis WebGL; pačios scenos perstatymo laikas, `buildMs`):

| Variantas | Perstatymas | 3D tinklų |
|---|---|---|
| Vienodi dydžiai (veikia InstancedMesh) | 143 ms | 781 |
| Skirtingi dydžiai | 75 ms | 1 056 |

Skirtingi dydžiai scenos perstatymo nesulėtino. Piešimo kvietimų daugiau, nes skirtingų matmenų dalių nesujungsi į vieną InstancedMesh. greitis.md tikslas (< 100 ms perstatymui su 1 000 vienodų baldų) šiuo testu netikrintas.

## Ko nėra

- **„katalogas_v3“ su > 300 IKEA LT kainų** lentelėje 8b92e291 (kainų katalogas, rev 42) **nėra** – ten vienas lapas „Katalogas“ su 285 kainų eilutėmis. IKEA LT kainos yra lentelėje „Baldų ir medžiagų katalogas“ (870cbb9b, rev 9), ir ji prijungta visa.
- **Tikrų prekių – 99, variantų – 87** (T37). Ankstesnis „1 186 įrašai“ skaičiavo sugeneruotus dydžius. 1 500 tikrų prekių toli; tam reikia daugiau KAT eilučių su šaltiniu, o 95 KAT baldų eilutės dar be šaltinio (prielaida).
- Unikalių 3D modelių nepadaugėjo (162 modeliai). Augimas – iš dydžių ir spalvų variantų bei KAT gaminių.
- Dirbtinių dydžių kainos yra proporcingos bazinei kainai (įvertinimas), ne kiekvieno dydžio parduotuvės kaina. Programoje jos pažymėtos „≈ … apytikslė kaina“ (T37). Sąmatoje tokio dydžio baldo kaina vis dar skaičiuojama su daugikliu, be atskiros žymos.

Ekrano nuotrauka: `katalogas-variantai.png` (KAT variantas su IKEA nuoroda).
