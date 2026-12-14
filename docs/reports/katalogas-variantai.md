# Katalogo dydis: parametriniai variantai, LT kainos, paieška

Vertinimo sritis 7: katalogo dydis (buvo 6 balai, Cedreo – 7). Testas: `node tests/katalogas-variantai.js` – **OK**.

## Kas yra kataloge

| | Buvo | Dabar |
|---|---|---|
| Baldai ir įranga (kortelės) | 407 (366 matomos) | 384 matomos |
| Katalogo įrašai: daiktas × dydis, KAT spalvos | ~470 | **1 186** |
| Medžiagos: grindys, sienos, plytelės, dažai, stogo dangos ir kt. | 506 | 509 |
| Iš viso objektų (įrašai + medžiagos) | ~976 | **1 695** |
| Variantai su spalvomis (dydis × spalva) | 2 678 | **4 860** |
| Baldų katalogas su LT kainomis (KAT) | rev 5, 419 eil., 161 baldas | **rev 9, 462 eil.**, 194 baldai, prijungta 461 eil. (neprijungta 1 – moldingai, matuojami metrais) |

**Kainų šaltiniai.** Kiekvienas įrašas turi kainos šaltinį:

| Šaltinis | Įrašų |
|---|---|
| Kainų lentelė | 842 |
| Baldų katalogas su LT kainomis | 327 |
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
- Kaina = bazinė kaina × dydžio daugiklis (~plotas^0,75). Daiktams, kurių kaina skaičiuojama už m ar m², kiekis keičiasi pats.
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

**Paieška** ieško visuose 1 186 įrašuose. Pavyzdžiui, „lova 140“ randa 140 cm lovas, „aksominė sofa“ – KAT spalvas. Paspaudus įrašą, daiktas dedamas to dydžio ir spalvos. Pataisyti du kodo vietos:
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
- **1 500 baldų įrašų nepasiekta:** yra 1 186 įrašai (su medžiagomis – 1 695 objektai, su spalvų variantais – 4 860).
- Unikalių 3D modelių nepadaugėjo (162 modeliai). Augimas – iš dydžių ir spalvų variantų bei KAT gaminių.
- Dirbtinių dydžių kainos yra proporcingos bazinei kainai (įvertinimas), ne kiekvieno dydžio parduotuvės kaina.

Ekrano nuotrauka: `katalogas-variantai.png` (KAT variantas su IKEA nuoroda).
