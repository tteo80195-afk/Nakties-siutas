# Renderio realizmas: prieš ir po (C1)

**Nepriklausomo vertinimo pastaba:** „Full HD per 150 s su 48 spp, bet atrodo stilizuotai: paprasti medžiai, plokščios medžiagos.“
Šiame rate keisti dangus, augalai, fasado tinkas, šviestuvai ir T27 (eiga bei kadras). Visi vaizdai sukurti tame pačiame kompiuteryje (SwiftShader, be GPU), šablonas „Šeimos namas 100 m²“, birželio 16 val. (lauke) ir 13 val. (viduje).

## Kas pakeista

| Sritis | Prieš | Po | Failai |
|---|---|---|---|
| **Dangus fotorealistiniame vaizde (PT)** | procedūrinis gradientas su blankiais debesimis | **fotografinis HDRI dangus** (Poly Haven „Kloofendal 48d Partly Cloudy (Pure Sky)“, 2k, **CC0**). Saulės diskas pašalinamas programiškai, saulė lieka tikras šviestuvas pagal paros laiką ir vietą. Dangus pasukamas taip, kad šviesesnė jo pusė sutaptų su saule, o šviesumas pritaikomas prie apšvietimo modelio. Įkeliamas tik kuriant fotorealistinį vaizdą dieną (5,4 MB, vieną kartą) | `parts3d/e-pt.js` (`ptLoadHdri`, `ptParseHdr`, `ptHdriSky`), `app/assets/hdri/`, `docs/licencijos.md` |
| **Dangus 3D vaizde** | blyškus, beveik be debesų | sodresnė mėlyna zenite, kamuoliniai debesys (iškreipta fbm forma, šviesesni iš saulės pusės, pilkšvi pagrindai). Ta pati formulė GLSL ir JS, todėl naktį PT dangus sutampa | `parts3d/e-view.js` (`SKY_GLSL`, `skyColJS`) |
| **Spygliuočiai, tujos, krūmai, beržai, pušys** | briaunoti (flat shading) kūgiai ir elipsoidai | lygus vidinis tūris ir **permatomų (alpha) šakelių / lapų kortelių sluoksnis**: tujoms ir spygliuočiams – spyglių šakelės, krūmams ir beržams – lapai. Kontūras netaisyklingas. Veikia 3D vaizde, šešėliuose ir PT | `parts3d/d-furn.js` (`coneCards`, `leafCardsAt`, `needleTex`) |
| **Lapuočiai** | (praėjęs ratas) lapų kortelių laja | be pakeitimų | `parts3d/d-furn.js` |
| **Lapų medžiaga** | `flatShading` – visi augalai briaunoti | lygus šešėliavimas (vazoniniai augalai, gyvatvorės, lapai) | `parts3d/a-core.js` |
| **Fasado / sienų tinkas (PBR)** | normalių žemėlapio gylis 0,35, beveik vienspalvis | gylis 0,7 ir švelnūs dideli atspalvių netolygumai (±5 %). Tikras tinkas nėra vienspalvis | `parts3d/a-pbr.js` |
| **Šviestuvai PT** | švietė tik nematomi taškiniai šaltiniai | įjungtų šviestuvų gaubtai / lemputės (`MATS.glow`) PT metu – matomai švytintys emiteriai (2,5–5,5) | `parts3d/e-view.js` |
| **Mėnulis naktį (PT)** | tik dangaus žemėlapyje (labai grūdėta veja) | tikras šviestuvas: 64 spp + filtras 26,5 → 31,0 dB (`renderis.md`) | `parts3d/e-view.js` |

PBR žemėlapiai (albedo, normalės, šiurkštumas) pagrindiniams paviršiams jau buvo nuo 2 rato: tinkas, betonas, plytos, dailylentės, čerpės, skarda, medis, parketas, plytelės, marmuras, trinkelės, žvyras, žolė (`parts3d/a-pbr.js`, procedūriniai, 512–1024 px). Šiame rate sustiprintas tik tinkas.

## Palyginimai

**3D vaizdas (rastras): prieš (kairėje) ir po (dešinėje).** Eilutės: eksterjeras, sodas, interjeras.

![3D prieš ir po](renderis-realizmas-3d.jpg)

**Fotorealistinis vaizdas (PT), 48 spp su triukšmo šalinimu, 480×270.** Iš kairės: prieš, po be HDRI, po su HDRI dangumi.

![PT lauke](renderis-realizmas-pt-lauke.jpg)

**Interjeras (PT), 48 spp, 480×270: prieš ir po.** Skirtumas mažas: lygus vazoninis augalas ir tinko tekstūra sienose. Šviestuvo lemputė yra gaubto viduje, todėl iš šio kampo nesimato.

![PT viduje](renderis-realizmas-pt-viduje.jpg)

## T27: eiga ir kadras

- **Eiga.** Nuotraukos lange rodoma „Šviesos mėginiai: n/48 · liko ~X s“. Interjere tikslas yra 64. Likęs laikas skaičiuojamas pagal tikrąjį mėginių greitį. Juosta juda pagal mėginius, kurie skaičiuojami su trupmenomis, nes biblioteka kaupia dalimis.
  - Ankstesnė „0 %“ priežastis: kol `isCompiling`, juosta stovėjo ties 2 %, o mėginių skaičius buvo apvalinamas žemyn.
  - Be to, biblioteka kompiliavimo metu piešdavo rastro pakaitalą (`dynamicLowRes`). Jis išjungtas.
- **Klaida konsolėje.** Fone vykstantis šešėliuoklių „pašildymas“ (`a-pbr.js`) piešdavo objektus ir spindulių sekimo metu, kai stiklas laikinai turi „transmission“: rastrui tai šešėliuoklės klaida, be to, gaišo procesoriaus laikas. Dabar, kol 3D vaizdas užimtas (nuotrauka, PT, video), pašildymas laukia.
- **Kadras.** Dydžiai skaičiuojami pagal 3D lango proporcijas (pvz. „Full HD – 1920×1080 (kaip 3D lange)“, plotis išlaikomas), todėl kadras sutampa su tuo, kas matyta ekrane. A4 spaudai lieka 3508×2480.
- **Trukmė be pažadų.** Vietoj kietai įrašytų „1–3 min.“ ir „apie 20 s“ rodoma „apie X šiame kompiuteryje“:
  - jei šiame kompiuteryje jau kurtas vaizdas, naudojamas jo išmatuotas greitis (pikselių × mėginių per sekundę, saugomas naršyklėje);
  - jei ne, atliekamas greitas 2 kadrų bandymas (`benchRaster`, 640×360) ir taikomas šio kompiuterio kalibravimas;
  - jei per laiko biudžetą nespėjama surinkti 48 mėginių, nurodoma, kiek jų bus („≈ N mėginių“).
- **Testas** `tests/t27-foto-eiga.js` (įtrauktas į `check.sh`) tikrina:
  - trukmė rodoma kaip „apie … šiame kompiuteryje“, nėra „1–3 min.“ ir „apie 20 s“;
  - dydžio ir gauto kadro proporcijos lygios 3D lango proporcijoms (±1 %);
  - eigos tekstas „mėginiai n/48 · liko …“ ir juosta > 0 %.

  Paskutinis paleidimas: `T27 OK – … (apie … šiame kompiuteryje …) – Šviesos mėginiai: <1/48 · liko ~2 min. … · juosta 23% · kadras 1280×2302 = 3D langas 0.556`.

## Ko dar trūksta iki „kaip Cedreo“

- Nuotraukinių (skenuotų) PBR tekstūrų iš ambientCG (CC0) dar nėra – medžiagos lieka procedūrinės. Prieiga prie ambientcg.com ir polyhaven.com veikia.
- Žolė iš arti – tekstūra, ne 3D žolės kuokšteliai.
- Nėra oro perspektyvos (tolumos rūko).
- Rastro vaizde nėra aplinkos užtemdymo (SSAO).
- Baldai paprastos geometrijos.
- Greitosios nuotraukos (rastro) režime HDRI dangus dar nenaudojamas – tik PT.
