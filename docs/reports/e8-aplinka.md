# V2-E8 ir Modulis B: aplinka ir sodas (agentas S4)

Cedreo, HomeByMe ir Homestyler aplinką rodo kaip dekoraciją. Pas mus aplinka yra modelis: kiekvienas objektas turi:
- geometriją;
- išvestus kiekius su pagrindimu;
- kainą iš kainų lentelės;
- 3D vaizdą;
- vietą sklypo sutvarkymo plane;
- augimą per 0–20 metų ir vandens nubėgimą.

Testai:
- `node tests/e8-aplinka.js` – **OK 12/12**;
- `node tests/augalai.node.js` – **OK 12/12**, `node tests/b-augalai.js` – **OK 12/12** (GRK-27);
- `node tests/b-sodas.js` – **OK 13/13**;
- `tests/e2e-sklypas.js` – be klaidų.

Ekrano nuotraukos: `e8-aplinka.png` (laisvi objektai plane ir 3D), `b-sodas.png` (skydelis „Sklypo sodas ir vanduo“, 20 metų, vandens sluoksnis).

## Duomenų modelis (`app/js/core/site.js`, `N.Core.site`)

- **Objektas.** `p.site.objects[i] = { id, kind, geom: { t: point | line | polygon, pts (absoliutūs cm), closed? }, cfg, ref? }`.
- **11 rūšių:** plant, hedge, lawn, bed, paving, deck, fence, wall, pool, light, furniture.
- **Susieti v1 objektai.** Turi `ref`: `fence`, `room:<id>`, `item:<id>` arba `lawn-rest`. Jų geometrija kaskart imama iš v1 šaltinio, todėl v1 UI, 3D ir planas veikia kaip anksčiau. `p.site.objects` saugo id ir autoriaus `cfg` (pagrindo tipą, stulpų žingsnį ir pan.).
- **Migracija.** `N.Core.site.migrate(p)` kviečiama iš `core/migrate.js` per 2 eilučių kablį. Ji idempotentiška, v1 laukai nekeičiami. Testas: kompaktiskas-110 – 19 susietų objektų, antra migracija nieko nekeičia, sąmata ta pati.
- **Kiekiai.** `N.Core.site.derive(p)` grąžina `{ objs: [{ q: kiekiai, lines: [{ code, qty, unit, basis, el }] }], lines }`.
  - `estimate.js` skyrius „Aplinka“ dabar yra viena eilutė, kuri prideda `derive().lines`.
  - Lauko daiktai baldų šakoje nebeskaičiuojami.
  - Daikto kaina imama iš `N.Core.itemLines` (viena kaina su katalogo kortele).

| Rūšis | Išvesti kiekiai | Eilutės (kodas) |
|---|---|---|
| fence | ilgis, tvora = ilgis − vartai, stulpai = Σ atkarpų (⌈l ÷ žingsnis⌉ + 1), vartai, varteliai | TVR-01 / TVR-03 (m²) / AUG-03 / APL-01 × 1,6; vartai TVR-04 + TVR-05 + TVR-06; varteliai TVR-07 |
| paving | danga m², skalda, smėlis, iškasa m³ (pėsčiųjų 6 + 5 + 20 cm, automobilių 8 + 5 + 30, birios 5 + 0 + 15), bortai = perimetras | DNG-01 / 03 / 04, pagrindas DNG-02, iškasa APL-ZEM-01 (est), bortai DNG-05; skalda ir smėlis – „kaina įskaičiuota“ |
| deck | m², sijos m (žingsnis 40 cm), poliai (tinklelis 150 cm) | TER-01 / 02 / 03, poliai TER-04; sijos – „kaina įskaičiuota“ |
| lawn | veja = poligono plotas − objektų plotai; augalinis gruntas = plotas × storis | AUG-05 / AUG-06, PAR-06 |
| bed | m², augalai = ⌈m² × tankis⌉, bortelis = perimetras | APL-GLN-01, APL-AUG-01 (est), DNG-05, DNG-06 |
| plant | vnt, sodinimo duobė m³, mulčias m², rūšis, sodinimo ir brandos aukštis | AUG-01 / 02 / 04 arba APL-07; APL-MUL-01 (est); duobė – „kaina įskaičiuota“ |
| hedge | m, augalai = ⌈m × 2⌉ | AUG-03 |
| wall | m, m², pamatas m | PAM-08, APL-SNT-02 (est) |
| pool | iškasa m³, vonia m², kraštas m, įranga | BAS-01, APL-ZEM-01; komponentai – „kaina įskaičiuota“ |
| light | vnt, W, kabelis = atstumas iki namo | LAP-01, ELE-41 |
| furniture | vnt | katalogo kodas (LBA-02, TER-06, TER-07, KIT-01, BAS-02 ir kt.) |

Priėmimo atvejai (tests/e8-aplinka.js):
- **30 m tvora** su 2,5 m žingsniu ir 4 m vartais per vidurį: **14 stulpų** (2 × (⌈13 ÷ 2,5⌉ + 1)), 26 m tvoros. Eilutės: TVR-01 26 m, TVR-04, TVR-05 ir TVR-06 po 1.
- **20 m² takas:**
  - skalda 4,0 m³ (× 0,20);
  - smėlis 1,0 m³ (× 0,05);
  - iškasa 6,2 m³ (× 0,31);
  - bortai 18 m.
- **Veja** (tests/b-sodas.js): 80 m² − gėlynas 6 − danga 0,5 (viduje tik pusė) − suoliukas 0,8 = **72,7 m²**. Sąmatoje AUG-05 72,7 m².
- **Sąmata = kiekiai.** Visos 38 aplinkos eilučių kodų sumos sutampa su `derive()`. Kitų aplinkos eilučių sąmatoje nėra.

## Kainos: lentelės lapas „Aplinka“ (rev 65, 38 eilutės)

- **Importas.** `node tools/prices-gen.js <eksportas> --tab=Aplinka` sukuria `app/js/prices-site.js` su eilutėmis, šaltiniu, data ir rev 65.
- **Sujungimas.** `app/js/site-prices.js` sujungia jas į `N.PRICES` su `src: 'sheet'`.
- **Valandos.** Lape valandų nėra, todėl jos skaičiuojamos taip: darbas € ÷ 30 €/h (prielaida).
- **Lauko daiktai, zonų dangos ir tvoros gauna lapo kodus:**
  - medis → AUG-01, pušis → AUG-02, krūmas ir alyva → AUG-04, gyvatvorė → AUG-03;
  - lauko šviestuvas → LAP-01;
  - pavėsinė → TER-06, pergolė → TER-07, riedulys → KIT-01, tvenkinys → BAS-02;
  - lauko baldų komplektas → LBA-02;
  - trinkelės → DNG-01, granitas → DNG-03, žvyras ir žievė → DNG-04;
  - terasos → TER-01 / 02 / 03, veja → AUG-05, baseinas → BAS-01;
  - tvoros: segmentinė → TVR-01, lamelių → TVR-03, gyvatvorė → AUG-03.
- **Katalogo kortelė** rodo „Kainų lentelė AUG-01, lapas Aplinka (rev 65) · 2026-12-14“. Kortelė = sąmata (testas: medis 80 € = 80 €).
- **Kas lieka „Katalogo“ lape (rev 42):** augalinis gruntas PAR-06, atraminė sienutė PAM-08, kabelis ELE-41, medinė tvora APL-01 × 1,6, tuja ir eglė APL-07.
- **„est“ – tik 5 lapo neturimi kodai:** APL-ZEM-01 aplinkos žemės darbai (24 €/m³, kaip PAM-04 – ne rūsio kodas), APL-MUL-01 mulčias, APL-GLN-01 gėlynas, APL-AUG-01 gėlyno augalai, APL-SNT-02 sienutės pamatas. Jie rodomi su GRK-06 neapibrėžtumu.

**Sąmatos pokytis (golden, tik etapas „Aplinka“).** Įrašytas `docs/golden-changes.md`, po eilutę šablonui. Pavyzdžiai:

| Šablonas | Buvo | Tapo |
|---|---|---|
| kompaktiskas-110 | 13 611 € | 9 818 € |
| seimos-100 | 18 606 € | 13 777 € |
| vila-220 | 49 771 € | 41 291 € |
| miesto-3 | 5 780 € | 5 770 € |

Daugiausia pokytį lėmė lapo kainos:
- tvora 20,5 vietoj 50 €/m;
- vartai 2 090 vietoj 3 000 €;
- terasa 67 vietoj 95 €/m²;
- trinkelės su pagrindu 52 vietoj 65 €/m² (tačiau pridėti bortai ir iškasa).

## Modulis B: augimas, laikas, šešėliai

- **Augalų biblioteka:** 10 rūšių (`N.Core.site.PLANTS`), kiekviena su sodinimo aukščiu, brandos aukščiu, metais iki 95 % brandos ir lajos santykiu.
- **Augimo formulė:** h(t) = H / (1 + (H/h0 − 1)·e^(−r t)), r = ln((H/h0 − 1)/(1/0,95 − 1)) / Y. Lajos plotis auga proporcingai aukščiui.
- **Patikra:** 10 rūšių – h(0) = h0, h(Y) ≥ 0,95 H, monotoniška. Po 20 metų, pavyzdžiui, liepa 12,1 m, beržas 15,8 m, tuja 3,9 m.
- **Laikas ir sezonas.** Projekte – `p.site.time = { year: null | 0…20, season }`.
  - `null` – „kaip nubraižyta“: v1 medžio dydis laikomas brandžiu, todėl esami šablonai atrodo kaip anksčiau.
  - Slankiklis: Sodinimas / 3 / 5 / 10 / 20 m.
  - Sezonas: žiemą lapuočiai be lapų, rudenį – oranžiniai.
- **3D** (`parts3d/i-site.js`). Laisvi augalai piešiami InstancedMesh pagal rūšį. Slankiklis keičia tik matricas: 200 augalų – 33 InstancedMesh, perpiešimas – mediana 0,3 ms (riba 100 ms). v1 medžiai keičiami masteliu. Kiti laisvi objektai turi savo generatorius:
  - poligonai išspaudžiami virš reljefo;
  - tvora – su stulpais ir vartų anga;
  - gyvatvorė ir sienutė – dėžės;
  - baseinas – vanduo ir kraštas;
  - šviestuvai ir baldai – `N.item3D`.
- **Šešėliai ir saulės valandos.** `siteplan.js` medžių šešėliai imami pagal rodomus metus, laisvi augalai irgi meta šešėlį. Saulės valandų žemėlapio talpyklos raktas apima metus. Testas – taškas po medžiu 3 × 3 liepų grupėje, birželio 21 d.: 0 m. – 13,3 h, 20 m. – 4,3 h (32 %).
  - **Pastaba:** vienas medis Lietuvos platumoje taškui po laja atima tik ~30 % valandų (19 m. ryto ir vakaro saulė ateina po laja). Todėl kriterijus „≤ 50 %“ tikrinamas medžių grupėje.

## GRK-27: augalų augimas iš lentelės lapo „Augalų augimas“ (rev 67, 31 rūšis)

- **Importas.** `node tools/prices-gen.js <eksportas> --tab="Augalų augimas"` sukuria `app/js/plants-growth.js` (`window.SHEET_PLANTS`). Kiekvienai rūšiai įrašoma:
  - kodas AUG-T / S / K / V;
  - pavadinimas ir lotyniškas pavadinimas, grupė;
  - aukštis ir laja sodinant, po 5, 10 ir 20 m.;
  - suaugusio dydis, sodinimo atstumas;
  - sodinuko kaina, dydis ir šaltinis;
  - augimo duomenų šaltinis, data, būsena.
- **Kainos ir katalogas** (`site-prices.js`):
  - Kaina = sodinukas iš lapo + sodinimas. Sodinimas: medžiams ~20 €, kitiems ~3 € (pagal lapo „Aplinka“ AUG-01 ir AUG-04 pastabas).
  - 7 rūšys lape be sodinuko kainos (AUG-K02–K05, K08–K10) gauna src 'est' – grupės vidurkį (AUG-04 12 €).
  - Kataloge – 31 augalas (grupė „Aplinka“). Daikto kodas = kainos kodas, numatytasis dydis – 20 m., 3D modelis pagal grupę (beržas, pušis, eglė, tuja, krūmas, lapuotis). Kortelės šaltinis, pvz.: „Kainų lentelė AUG-T02 · 2026-12-14“.
- **Augimas** (`core/site.js` `sheetCurve`):
  - tarp lentelės taškų 0 / 5 / 10 / 20 m. – tiesinė interpoliacija;
  - po 20 m. – artėjimas prie suaugusio dydžio M − (M − v20)·e^(−k(t − 20)), su tuo pačiu nuolydžiu ties 20 m.;
  - lapo rūšis – `cfg.species` laisvam augalui arba katalogo daiktas tuo pačiu kodu.
- **Laiko slankiklis** (Sodinimas / 3 / 5 / 10 / 20 m.). 3D (InstancedMesh), planas, sklypo sutvarkymo planas ir saulės valandų žemėlapis rodo tų metų dydį iš lentelės. Testas – beržas po 10 m.: 3D 900 cm, plane lajos spindulys 200 cm (= lentelė).
- **Įspėjimai** (`N.Core.site.plantFindings`; skydelyje ir PP pastabose, „prielaida – tikslinama“):
  - brandi laja arčiau namo ar sklypo ribos nei jos spindulys;
  - medžio šaknys prie pamato – pagal lapo „≥ N m nuo namo“, su lapo pastaba (pvz., „šaknys paviršinės“);
  - mygtukas „Pataisyti: perkelti toliau“ perkelia augalą (testas: klevas – į ≥ 8 m nuo sienos, įspėjimas dingsta).
- **Sąmata.** AUG-* eilutės pagal kiekį ir sodinuko dydį (pavadinime). Gyvatvorė su rūšimi skaičiuojama sodinukais pagal lapo tankį, pvz., tujos „Smaragd“ 10 m: „gyvatvorei 50–70 cm“ → 2 vnt./m → 20 vnt. × 9 € = 180 €.
- **Šablonų sąmata nepakito.** Šablonuose lapo rūšių nėra; v1 bendriniai medžiai lieka AUG-01 / APL-07, jų augimas – pagal 10 rūšių biblioteką (nubraižytas dydis = brandus).
- **Testai:**
  - `node tests/augalai.node.js` – OK 12/12 (importas, kreivės per lentelės taškus, monotoniškumas 0–60 m., ≥ 95 % brandos, tekstų skaitymas, kainos, katalogas);
  - `node tests/b-augalai.js` – OK 12/12 (naršyklėje).
- Ekrano nuotrauka: `b-augalai.png`.

## Sodo objektų braižymas ir sezonai v1 medžiams

- **Įrankis „Sodo objektai“** („Išorė ir aplinka“ juostoje, `site2d.js`). Objektai: takas / danga (dangos pasirinkimas), terasa, gyvatvorė (lapo rūšis), gėlynas, augalų grupė (lapo rūšis).
  - Brėžiama spustelėjimais plane: Enter, dvigubas spustelėjimas arba pirmasis taškas – baigti; Backspace – atšaukti tašką; Esc – nutraukti.
  - Augalų grupė užpildo poligoną augalais kas lapo „Sodinimo atstumas“.
  - Vienas objektas ar grupė = vienas Ctrl+Z; sąmata atsinaujina iškart.
- **Sezonai v1 medžiams.** `i-site.js` `setTime` keičia ir d-furn.js modelių lapų dalis: ruduo – oranžinė, žiema – lapuočių lapai paslėpti, vasara – atkurta. Bendra su spygliuočiais medžiaga nespalvinama.
- **Testas** `node tests/b-sodo-braizymas.js` – OK 9/9:
  - takas 4 × 1,5 m: DNG-01 ir DNG-02 po +6 m², Ctrl+Z grąžina;
  - terasa 3 × 3 m (uždaryta pirmuoju tašku): TER-01 +9 m², 9 poliai;
  - gyvatvorė 6 m: AUG-S07 +12 vnt.;
  - gėlynas 2 × 1 m;
  - hortenzijų grupė 4 × 4 m: 9 augalai, vienas Ctrl+Z;
  - vila-220 sezonai: 21 lapų dalis (ruduo / žiema / vasara).
- Ekrano nuotrauka: `b-sodo-braizymas.png`.

## Nubraižytų objektų redagavimas

- **Veiksmai** (įrankis „Žymėti“, žingsnis „Aplinka“, `site2d.js`):
  - spustelėjus laisvą aplinkos objektą jis pažymimas – kontūras ir viršūnių rankenėlės;
  - galima tempti viršūnę arba visą objektą (pritraukiama kas 10 cm, Alt – laisvai);
  - Delete arba mygtukas „Ištrinti“ – ištrina.
- **Skydelis „Aplinkos objektas“:**
  - kiekiai ir objekto kaina sąmatoje;
  - rūšies keitimas tarp tos pačios geometrijos rūšių (danga / terasa / gėlynas / veja / baseinas; gyvatvorė / tvora / sienutė; augalas / šviestuvas / baldas);
  - dangos pasirinkimas (danga, terasa);
  - augalo rūšis iš lapo „Augalų augimas“ (augalas, gyvatvorė).
- **Atšaukimas ir atnaujinimas:** kiekvienas veiksmas – vienas commit (vienas Ctrl+Z); 3D ir sąmata atsinaujina.
- **Pirkinių sąrašo suma** visada matoma sodo skydelyje: „Pirkinių sąrašas: medžiagos X €, su darbu Y € · trūksta kainos: N“.
- **Testas** `node tests/b-sodo-redagavimas.js` – OK 14/14:
  - pažymėjimas;
  - viršūnė +1 m: 8 → 9 m², ir atšaukimas;
  - perkėlimas 2 m: plotas nepakinta, ir atšaukimas;
  - danga → terasa: TER-01 +8 m², ir atšaukimas;
  - danga → granitas: DNG-03;
  - hortenzija → šilauogė: AUG-V01;
  - Delete ir atšaukimas;
  - 3D objektų skaičius;
  - pirkinių suma skydelyje.
- Ekrano nuotrauka: `b-sodo-redagavimas.png`.

## GRK-26 augalų filtrai ir GRK-27 aplinkos pirkinių sąrašas

- **Filtrai** – įrankis „Sodo objektai“ → „Augalų grupė“ / „Gyvatvorė“. Duomenys iš lapo „Augalų augimas“; funkcijos `N.Core.site.plantFacets` ir `plantFilter`. Galima filtruoti pagal:
  - aukštį suaugus (iki 1 m / 1–3 / 3–8 / virš 8 m);
  - šviesą (saulė / pusiau pavėsis / pavėsis);
  - dirvožemį (įprastas / rūgštus);
  - atšiaurumo zoną (USDA iki 3 / 4 / 5);
  - lapiją (visžaliai / lapuočiai);
  - žydėjimą;
  - kainą (sodinukas + sodinimas iki 10 / 20 / 50 / 100 €).

  Rodoma „Tinka N iš 31 rūšių“. **Lape nėra dirvožemio ir žydėjimo laiko stulpelių:** dirvožemis imamas iš pastabų („rūgštaus dirvožemio“ – šilauogė), žydėjimas – iš grupės „Žydintis …“. Žydėjimo mėnesių nėra, ir tai pasakyta sąsajoje.
- **Pirkinių sąrašas** – `N.Core.site.shopping(p)`, skydelyje „Sklypo sodas ir vanduo“ → „Pirkinių sąrašas“.
  - **Grupės:** augalai ir sodinukai, veja, dangos ir pagrindas, bortai ir skalda, tvoros ir vartai, terasos, gruntas ir mulčias, baseinai, apšvietimas, sienutės, baldai.
  - **Kiekiai ir kainos:** kiekiai – iš `derive()` (tie patys kaip sąmatoje), kainos – iš lapų „Aplinka“ ir „Augalų augimas“, šaltinis – parduotuvė iš lapo stulpelio „Šaltinis“.
  - **Pirkimo vienetai (prielaidos):**
    - trinkelės – padėklais po 10 m² (+5 %);
    - skalda, smėlis, gruntas – m³ × 1,2, apvalinta iki 0,5 m³;
    - mulčias – 50 l maišai;
    - vejos sėklos – 30 g/m²;
    - tvora – 2,5 m segmentai ir stulpai (iš stulpų skaičiavimo);
    - terasos lentos ir sijos – +10 %;
    - gyvatvorė AUG-03 – 2 sodinukai/m.
  - **„Trūksta kainos“** rodoma eilutėms be lapo kainos (est) arba su 0 €; šalia – įvertis.
  - **Eksportas:** CSV (;, UTF-8 BOM), Excel (lapas „Pirkiniai“) ir PDF (WorkSans šriftas).
- **Testai:**
  - `node tests/augalai.node.js` – OK 19/19 (+7 filtrų patikros);
  - `node tests/b-pirkiniai.js` – OK 8/8, apima:
    - filtrus tikrais pasirinkimais;
    - vila-220 sąrašo sumą = sąmatos „Aplinka“ 41 241,82 €;
    - 66 stulpus, 7 trinkelių padėklus;
    - „Trūksta kainos“: APL-ZEM-01, APL-MUL-01;
    - trijų failų atsisiuntimą.
- Ekrano nuotrauka: `b-pirkiniai.png`.

## Modulis B: vanduo (`N.Core.site.water(p, opt)`)

- **Skaičiavimas:**
  - tinklelis 50 cm, aukščiai iš `N.Terrain.ground`; sintetiniams reljefams – `opt.h`;
  - kryptis D8;
  - balos – lokalių minimumų sritys, neliečiančios sklypo krašto;
  - „srautas į pamatą“ – 1 m juostos langeliai, kurių srautas artėja prie sienos;
  - Q = C · i · A, kur C: stogas 0,9, trinkelės 0,8, terasa 0,7, žvyras 0,5, gėlynas 0,2, veja 0,15, baseinas 1,0, o i = 130 l/(s·ha) (prielaida).
- **Lietvamzdžiai** imami iš `N.Core.facade.downpipes(p)` (Modulis C). Kol jo nėra, naudojami namo kampai (prielaida). Testas su pakaitalu: 2 lietvamzdžiai, po pusę stogo Q.
- **Sintetiniai testai:**
  - 2 % plokštuma – 0 balų, 527 rodyklės, visos žemyn;
  - dubė – 1 bala centre (nuokrypis 0 cm);
  - nuolydis į namą – „srautas į pamatą“ (90 iš 159 juostos langelių);
  - nuolydis nuo namo – 0 radinių;
  - Q ±1 % – 5 baseinai su skirtingu C.
- **Skydelis** „Išorė ir aplinka → Sklypas → Sklypo sodas ir vanduo“:
  - metai ir sezonas;
  - kiekių suvestinė;
  - „Rodyti vandens nubėgimą ir balas“ (rodyklės, balos, lietvamzdžiai plane);
  - radiniai su siūlomais pataisymais ir mygtuku „Pataisyti: lietaus talpa“, kuris prideda talpą (APL-50 sąmatoje);
  - baseinų lentelė A, C, Q.

## Sklypo sutvarkymo planas (PP-SP-04)

- `pdf-pp.js` `landOut` piešia **visus** `site.objects`:
  - zonas;
  - laisvus poligonus;
  - tvorą – tik ruožus be vartų, su stulpų taškais;
  - gyvatvores ir sienutes;
  - augalus su laja pagal rodomus metus ir numeriais Ž1…;
  - šviestuvus ir lauko baldus.
- Pastabose – augalų sąrašas su sodinimo ir brandos aukščiu ir kiekių eilutė „Kiekiai (tie patys kaip sąmatoje)“.
- Testas: nupiešti 30 iš 30 objektų; stulpų suma plane = išvestų stulpų sumai.

## Ko nėra / atviri klausimai

- Dangų projektiniai nuolydžiai į vandens tinklelį neįrašomi. Naudojamas reljefo modelis (zonų lyginimas `room.grade`).
- Taisyklė „danga prie namo ≥ 2 %“ atskiru radiniu dar neišvesta. Ją dengia „srautas į pamatą“.
- „Katalogo“ lapas pakartotinai neimportuotas (lieka rev 42). Dokumentų įrankiu nepavyko perskaityti jo langelių – importuotas tik lapas „Aplinka“ (rev 65). Moduliai-doc mini „kainos iš rev 42“, bet savininko nurodymu naudojamas lapas „Aplinka“.
- Sprendimai savininkui (prielaidos):
  - valandos = darbas ÷ 30 €/h;
  - komponentų kiekiai su 0 € („kaina įskaičiuota“);
  - automobilių pagrindo kaina = DNG-02 (storesnis pagrindas – tik kiekiais);
  - lauko baldų komplektas = IKEA NÄMMARÖ (LBA-02).
