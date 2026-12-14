# V2-E5 – perdangos kaip objektai, sijos ir kolonos 3D ir žiniaraštyje (agentas S1)

Tęsinys po T34 (žr. `t34-tarpatramis.md`). Testas: `node tests/v2-perdangos.js` – **30/30** (įtrauktas į `tests/check.sh`).

## 1. Perdangų kiekiai (D.slabs) ir sąmata

`N.Core.Structure.slabsD(p)` / `derive(p).slabs` (core/structure.js; `D.slabs` core/derive.js skaito iš čia):
`{ id, kind: mid|top|roof|part, li, code (PER-01|PER-02), area (m² iki sienų ašių, core/areas.js), tMm, concrete m³, rebarKg, timberM3, maxSpan, limit, ok, bays }`.

- **mid** – tarpaukštinė ir virš rūsio: sąmatos eilutės tokios pat kaip iki šiol (kodas, kiekis, pavadinimas, sub, pagrindimas);
- **top** – viršutinio aukšto lubų perdanga po šlaitiniu stogu (be pastogės) – iki šiol brėžta pjūviuose ir mazge M-6, bet sąmatoje jos nebuvo;
- **roof** – plokščio stogo g/b plokštė (visada PER-01, žiniaraštyje – monolitas: betonas, armatūra, klojiniai);
- **part** – žemesnio aukšto dalis be aukštesnio aukšto (plotas = žemesnio − aukštesnio aukšto plotas);
- pastogės lubos (sąvaržos) – stogo kainoje, perdangos eilutės nėra (mansarda-130, klasika-mansarda, barn-15 – be pokyčio).

Eilutės – `N.Core.Structure.slabLines(p, add, B)`, kviečiama iš `core/takeoff.js` shell() (suderinta su S5); kaina – per PriceBook (`add`). Koeficientai – `slab.qty` lentelėje `lt-konstrukcijos.json` (kanalinės plokštės: betono dalis 55 %, armatūra 2,5 kg/m²; monolitas 90 kg/m³; PER-02 – 0,025 m³/m²; visi TODO-patikrinti).

Naujos eilutės šablonuose (įrašyta `docs/golden-changes.md`, 26 eilutės „V2-E5 (S1)“; `--write` nedaryta – koordinatorius perrašo bazę):

| Šablonas | Nauja perdangos eilutė | Kaina |
|---|---|---|
| cabin-40 | lubos virš 1 aukšto (po stogu) PER-01 64 m² | +4 800 € |
| jaukus-80 | lubos virš 1 aukšto (po stogu) PER-01 116,2 m² | +8 715 € |
| seimos-100 | lubos virš 1 aukšto (po stogu) PER-01 144 m² | +10 800 € |
| su-garazu-120 | lubos virš 1 aukšto (po stogu) PER-01 161,9 m² | +12 143 € |
| erdvus-120 | lubos virš 1 aukšto (po stogu) PER-01 174,7 m² | +13 103 € |
| l-150 | lubos virš 1 aukšto (po stogu) PER-01 208,4 m² | +15 630 € |
| su-garazu-180 | lubos virš 1 aukšto (po stogu) PER-01 274,9 m² | +20 618 € |
| atriumas-170 | plokščio stogo plokštė virš 1 aukšto PER-01 244,1 m² | +18 308 € |
| barn-90 | lubos virš 1 aukšto (po stogu) PER-01 129,2 m² | +9 690 € |
| barn-15 | — | — |
| mansarda-130 | — | — |
| klasika-mansarda | — | — |
| kubas-160 | plokščio stogo plokštė virš 2 aukšto PER-01 110 m² | +8 250 € |
| dviaukstis-terasa | 1 aukšto dalis be aukštesnio aukšto PER-01 60 m²; lubos virš 2 aukšto (po stogu) PER-01 86 m² | +10 950 € |
| su-rusiu | lubos virš 1 aukšto (po stogu) PER-01 169,6 m² | +12 720 € |
| miesto-3 | plokščio stogo plokštė virš 3 aukšto PER-01 88,2 m² | +6 615 € |
| dvibutis | lubos virš 2 aukšto (po stogu) PER-01 180 m² | +13 500 € |
| vila-220 | 1 aukšto dalis be aukštesnio aukšto PER-01 43,4 m²; plokščio stogo plokštė virš 2 aukšto PER-01 187 m² | +17 280 € |
| keturslaitis-140 | lubos virš 1 aukšto (po stogu) PER-01 194,4 m² | +14 580 € |
| drugelis-110 | lubos virš 1 aukšto (po stogu) PER-01 150,4 m² | +11 280 € |
| vienslaitis-100 | lubos virš 1 aukšto (po stogu) PER-01 141 m² | +10 575 € |
| zalias-130 | plokščio stogo plokštė virš 1 aukšto PER-01 172 m² | +12 900 € |
| skandinaviskas-120 | lubos virš 1 aukšto (po stogu) PER-01 182,6 m² | +13 695 € |
| dviaukstis-180 | 1 aukšto dalis be aukštesnio aukšto PER-01 25,6 m²; lubos virš 2 aukšto (po stogu) PER-01 148,4 m² | +13 050 € |
| kompaktiskas-110 | lubos virš 2 aukšto (po stogu) PER-01 82,6 m² | +6 195 € |
| sodyba-pirtis | lubos virš 1 aukšto (po stogu) PER-01 166,6 m² | +12 495 € |
| su-kabinetu-garazu | 1 aukšto dalis be aukštesnio aukšto PER-01 39,7 m²; lubos virš 2 aukšto (po stogu) PER-01 162,2 m² | +15 143 € |
| mini-barn-60 | lubos virš 1 aukšto (po stogu) PER-01 88,2 m² | +6 615 € |
| pusantro-160 | 1 aukšto dalis be aukštesnio aukšto PER-01 24,8 m² | +1 860 € |

## 2. Sijos ir kolonos 3D ir medžiagų žiniaraštyje

- 3D: `parts3d/b2-struct.js` (`buildSupports`, kviečiama iš `e-view.js`; `view3d.js` perkurtas): sija – po perdanga (profilio aukštis ir plotis iš lentelės), kolona – nuo grindų iki sijos apačios; plienas – metalas, GL24h – mediena. Testas: 1 sija ir 3 kolonos → `last3d` {beams: 1, cols: 3}, scenoje tinkleliai `part: 'beam' | 'column'`.
- Žiniaraštis (`quantities.js`): SIJ-01 → plieninis profilis HEB kg (61,3 kg/m × profilio daugiklis), plokštelės ir varžtai; SIJ-02 → GL24h m³; KOL-01 → vamzdis □100×100×5 2,9 m, padas, inkarai, padinio pamato betonas ir armatūra. Testas: HEB 1 017,6 kg = Σ ilgis × kg/m.

## 3. Generatorius: „Laikanti siena be atramos apačioje“

`N.Core.Structure.auto` po tarpatramio pataisymų taiso ir `str-offset`: (i) žemesnio aukšto pertvara toje pačioje linijoje (≤ 10 cm) → laikanti (su tąsa žemyn); (ii) kitaip – sija (-os) po viršutine siena tarp laikančių sienų (perduodančioji sija – profilis parenkamas 1,15 × tarpatramiui); (iii) arba sija su kolonomis. GRK-14 patikroje (structcheck.js 3 dalis) sija po siena laikoma atrama.
4 dviejų aukštų programos × 3: 12/12 variantų be `str-offset` ir be `str-span` (be auto – `str-offset` 11 variantų).

## 4. Sijos ir kolonos – pasirinkimas, savybės, profilio keitimas

- Plane (programoje) sijos ir kolonos pasirenkamos pele (`data-k="sup"`, plan2d.js `hit` → `{kind: 'support', id}`), pažymėta – mėlynai; 3D – kiekviena atrama atskiras tinklelis su `userData.pick = {kind: 'support', id}` (b2-struct.js), `A.pick3d` perjungia aukštą ir pažymi (rėmelis per `ctx.pick`).
- Savybių skydelis (`N.Span.supportPanelHTML`): profilis (pasirinkimas iš lentelės su tipiniu tarpatramiu), ilgis tarp sienų ašių, laisvas tarpatramis ir tarpatramis tarp kolonų, plieno kg (arba GL24h m³), kaina iš PriceBook (tas pats `unit(code, mult) × kiekis` kaip sąmatoje); kolonai – aukštis ir aukštas.
- Profilio keitimas – vienas `app.commit()`: atsinaujina 3D (sijos aukštis), pjūviai, sąmata ir žiniaraštis. Testas: HEB 200 → HEB 300 – 1 atšaukimo žingsnis, SIJ-01 +2 942 € (su priedais +3 025 €), 3D aukštis 0,3 m.
- Per silpnas profilis – naujas GRK-14 radinys `str-beam` „Sijos S-1 profilis per silpnas – patikrinti konstruktoriui“ (normų kontroliniame sąraše – „Konstrukcijos“).
- Šalinimas (Delete ar mygtukas) – sija kartu su savo kolonomis, vienas atšaukimo žingsnis.

## 5. „Dalies be aukštesnio aukšto“ perdanga pagal stogo dalį

`slabsD` skiria pagal `N.RoofGeo.parts` (atskiri stogai) ir atviras dalis (`N.RoofGeo.exposed`): po atskiru šlaitiniu stogu – lubų perdanga projekto tipo (PER-01 ar PER-02), po plokščiu atskiru stogu ar atvira dalimi (plokščias stogas, terasa) – PER-01 monolitas (žiniaraštyje – betonas, armatūra, klojiniai). Viršutiniame aukšte atskirų stogų patalpos taip pat skiriamos (šlaitinis – lubos, plokščias – g/b plokštė). Šablonų kiekiai nepasikeitė: `golden.js --check` – 29/29 (vienintelis šablonas su atskiru stogu – su-garazu-120 – garažas po dvišlaičiu, kaip ir pagrindinis stogas).

## 6. Kriterijus I8 „Konstrukcinė logika“ (KONKURENTAI, Išorė)

Inkarai (ARCHITEKTURA-v2 / instrukcijų dokumento lentelė): **0** – nėra, **5** – perspėjimai, **10** – laikančios sienos, perdangos atramos, pamatai iš modelio. Savininko įvertis – 5.

Ko reikia aukštesniam balui: konstrukcija turi būti **modelio dalis, ne tik perspėjimas** – laikančios sienos, perdangų atramos (sienos, sijos, kolonos) ir pamatai išvedami iš to paties modelio, matomi ir redaguojami plane, pjūviuose, 3D, brėžiniuose ir sąmatoje, o pakeitimas atsinaujina visur (9–10 – tik su P įrodymu).

Buvo (po T34 / E5): laikančios sienos (wallProps), sijos ir kolonos `p.supports`, pamatai po laikančiomis sienomis (T26), perdangos su kiekiais ir tarpatramio būsena, pasiūlymai. Didžiausios spragos ir kas padaryta:

1. **Atramų negalima redaguoti vietoje** → sija ir kolona tempiamos plane: sija slenka statmenai savo ašiai (kartu su kolonomis), paleidus galai vėl atsiremia į laikančias sienas (`N.Core.Structure.refitBeam`), tarpatramis perskaičiuojamas; kolona slenka išilgai savo sijos (kartu su kolonomis po ja). Vienas atšaukimo žingsnis; jei sijos neįmanoma atremti – grąžinama.
2. **Kolonų pamatai nebuvo modelyje** → padiniai pamatai (`N.Core.Structure.pads`, 800×800×600 mm, lentelėje `column.rows padCm/padDepthCm`) po kiekviena apatine kolona – pamatų plane (PP-n su matmenimis), pjūviuose ir 3D (kaina – KOL-01 eilutėje, kaip iki šiol).
3. **Nebuvo konstrukcinio brėžinio** → naujas lapas „Konstrukcijų schema – N aukštas“ (`DR.kinds.struct`, K-1n; Brėžiniai → Planai, DXF): laikančios sienos užpildytos, pertvaros punktyru, perdangos virš aukšto kryptis ir tarpatramis kiekvienoje patalpoje (rodyklė, `L = … m`, raudona – virš ribos), laukai virš ribos, sijos ir kolonos su žymenimis. Lapas sudaromas visuose 29 šablonuose.

![Konstrukcijų schema](t34/v2-struct-schema.png)

Testai (v2-perdangos 20–22): tempimas – 1 žingsnis, galai ant laikančių sienų, kolonos ant sijos, be įspėjimo; padai – pamatų planas = 3D = apatinių kolonų skaičius, pjūvyje betonas; schema – 29/29 šablonų. Kiekiai nepasikeitė: `golden.js --check` 29/29; `dxf-audit` – 0 klaidų.

Kas lieka iki 10:
- apkrovų kelias (load takedown) ir laikančių sienų storis pagal apkrovą – dabar storis = plano storis, ribos – lentelės prielaidos (TODO-patikrinti);
- šablonai lieka su įspėjimais (savininko sprendimas) – vertinant pagal scenarijų (120 m² vieno aukšto) įspėjimas matomas, kol vartotojas nepaspaudžia „Pataisyti“;
- P įrodymui – vaizdo įrašas ar ekrano nuotraukos iš naudojimo (koordinatorius / vertinimas).

## 7. Įrankiai „Sija“ ir „Kolona“, plokščių kryptis, padinio pamato eilutė

- **Įrankiai plane** (1 žingsnio juosta: „Sija“, „Kolona“): sija – spustelėjus patalpoje statoma skersai perdangos tarpatramio tame taške (Shift – kita kryptimi), galai atsiremia į artimiausias laikančias sienas (`N.Core.Structure.manualBeam`), profilis – mažiausias pakankamas plieninis (jei nė vienas nepakankamas – didžiausias ir GRK-14 „profilis per silpnas“); peržiūra po pele (punktyras su profiliu ir L, raudona – profilio neužtenka). Kolona – spustelėjus ant sijos (≤ 40 cm), ant jos ašies; virš aukštesnio aukšto – ir žemiau iki pamato (`manualColumn`). Kiekvienas spustelėjimas – vienas atšaukimo žingsnis; patikra (tarpatramis, profilis) atsinaujina iškart.
- **Plokščių kryptis patalpoje** – patalpos skydelyje „Perdanga virš patalpos“: automatiškai (trumpesne kryptimi), išilgai x ar išilgai y (`r.slabDir`). Tarpatramis toje patalpoje matuojamas pasirinkta kryptimi (patikra, pasiūlymai, konstrukcijų schemos rodyklės – `N.Core.Structure.spanAt`). Testas: testuotojo atvejis „išilgai x“ – 16,2 m, „automatiškai“ – 9,6 m.
- **Padinis pamatas – atskira eilutė**: KOL-01 „Plieninė kolona su padu ir inkarais“ (410 €) kiekvienai kolonai, KOL-02 „Padinis pamatas po kolona 0,8×0,8×0,6 m“ (230 €, etapas „Pamatai“) tik po apatinėmis kolonomis (`N.Core.Structure.pads`) – apatinei kolonai suma kaip anksčiau (640 €), virš kitos kolonos stovinčiai – be pamato. Žiniaraštyje padinio pamato betonas, armatūra ir klojiniai – KOL-02. Testas: kompaktiskas-110 su kolonomis po lubų perdanga – KOL-01 = visos kolonos, KOL-02 = padai = apatinės. Šablonuose kolonų nėra – `golden.js --check` 29/29 (eilutė `docs/golden-changes.md`, `--write` nereikia).

## 8. T77: viršutinio aukšto lubų tipas (savininko sprendimas)

Numatyta – **g/b plokštė** ir po šlaitiniu stogu (V2-E5 eilutė „… – lubos virš N aukšto (po stogu)“ nepakito; šablonai nekeisti, `golden.js --check` 29/29). Pasirinktinai – **medinės sijos su šiltinimu**: aukšto skydelyje (plane, kai niekas nepažymėta) „Lubų tipas (perdanga po stogu)“ su kainos pokyčiu prie kiekvieno pasirinkimo (sąmata kopijoje – tas pats skaičius, kaip „Kaina dabar“ po pakeitimo). Pasirinkimas – aukšto laukas `ceil: 'timber'`, vienas atšaukimo žingsnis:
- sąmata: PER-01 eilutė pakeičiama PER-03 „Medinės lubų sijos su šiltinimu“ (nauja kaina, `src: 'est'` – prielaida, tikslinama: C24 50×200 kas 60 cm, vata 20 cm, garo izoliacija); mediena – `slab.qty['PER-03']` (0,017 m³/m²), žiniaraštyje – sijos, vata, plėvelė;
- tarpatramio patikra – pagal medinių sijų (PER-02) lentelę (220 mm – iki 4,0 m);
- pjūvyje – medienos užpildas vietoj betono, mazge M-6 – medinės sijos, 3D – sijos virš lubų (`buildTimberCeil`, b2-struct.js).
Testas (seimos-100): pokytis prie pasirinkimo −6 242 € = sąmatos pokytis; PER-03 144 m², mediena 2,45 m³; atšaukus – g/b ir ta pati suma.

## Kiti testai

v2-takeoff 6/6, v2-derive 7/7, core.node 6/6, t34-tarpatramis 22/22, konstrukcijos 14/14, kiekiu-pagrindimas 9/9, pamatai-laikancios 30/30, braizymas 14/14, generatorius 22/22 (biudžetai 8 ir 19 programoms pakelti +5 % virš pigiausio varianto, laiko riba 15 s – įrašyta docs/CEDREO.md), golden 29/29.

## Atviri klausimai

- Sijų ir kolonų ribos ir kainos – įvertinimas (TODO-patikrinti), tikslina konstruktorius ir kainų pokalbis.
