# Tikslumas – kiekiai, plotai, kainos, normos, konstrukcijos, energija

Rašo „Tikslumo darbininkas“ (antra Code sesija), šaka `tikslumas` (iš `naktis-cedreo`). Pagrindinis darbininkas šią šaką sulies.
Principas: kiekvienas skaičius įrodomas nepriklausomu rankiniu skaičiavimu arba invariantu; nukrypimas > 1 % – klaida;
kiekvienam radiniui – regresijos testas.

## Santrauka savininkui (2026-12-14 ~14:20 UTC)

**Kas patikrinta (visi testai – `tests/check.sh`, žali):**
- **6 rankiniai etalonai** (L forma su įstriža siena, du aukštai su poslinkiu, rūsys, mansarda, L virtuvė su sala, sklypas su tvora, baseinu ir šlaitu) –
  nepriklausomas skaičiavimas be programos kodo: STR plotai, sienos, perdangos, stogas, pamatai, betonas ir armatūra, apdaila, langai ir durys, visa sąmata,
  energija (C1, C2, Kers, šilumos nuostoliai). **483 patikros sutampa, 0 žinomų radinių, 0 nukrypimų > 1 %.**
- **Invariantai** 29 šablonuose + 9 projektuose + 50 generatoriaus variantų: viena kaina (UI, PDF, XLSX, CSV, simuliacija), vienas plotas (UI, PDF, XLSX, IFC, DXF),
  plano kiekiai = sąmata (poliai, rozetės, šviestuvai, langai, laiptai), joks kodas be kainos nedingsta, normų 3 būsenos, balansas, determinizmas, lokalumas, geometrija –
  **0 pažeidimų**, visos tyčinės klaidos pagaunamos (9/9 ir 13/13).
- **Konstrukcijos:** 7 kontroliniai namai su rankiniais tarpatramių, sijų, kolonų ir pamatų skaičiavimais (134 sutampa); tarpatramiai visuose aukštuose.
- **Vienetai, PVM, apvalinimas** – visi dokumentai „su PVM“, pakuotės aukštyn be slankiojo kablelio klaidų, eilučių sumos = „Iš viso“.

**Kas ištaisyta:** visi patvirtinti kainų pokalbio radiniai T42–T76 ir ~60 naujų tikslumo radinių (TK-1xx…7xx) – lentelės žemiau. Svarbiausi:
dvigubi pamatai rūsio name (40 → 18 m), frontonai mūre, pertvaros ir apdaila pagal tikrus paviršius, virtuvės spintelė 475 → 154 €, stogo plotas be dvigubo L kampo,
mansardos gegnės, sąmata nebepriklauso nuo patalpų tvarkos, „be PVM“ dokumentuose (klientas galėjo pridėti 21 % antrą kartą), kolonos ir sijos pagal apkrovą.

**Suma nuo E0: +7,05 %** (29 šablonai): +4,87 % – grafiko priedai įtraukti į sąmatą (ne kiekių augimas, dubliavimo nėra), +4,35 % – g/b lubų perdanga
po šlaitiniu stogu (Jūsų sprendimas T77), +0,43 % – HST rėmo kaina (prielaida), −2,61 % – kiekių tikslumo korekcijos.

**Likusios prielaidos (tikslinti kainų pokalbyje):**
| Kas | Dabar | Pastaba |
|---|---|---|
| TK-311 – aliuminio / medžio–aliuminio HST | LAN-05 (610 €/m²) × min(rėmų santykis; 1,6 / 1,5) | rinkos duomenys (UK) 1,5–2 × PVC; reikia LT gamintojų kainos |
| APL-ZEM-01 – grunto kasimas, tranšėjos | 24 €/m³ (prices.js įvertis) | reikia kainų lapo eilutės; siauros tranšėjos €/m³ – atskirai |
| GRF-SIL – laikinas šildymas | 0,3 €/(m²·d) × plotas × šildymo dienos (grafikas, kai < +5 °C ir namas uždarytas) | vid. ~4 300 €/namui (iki 11 440 € su-kabinetu-garazu, kai statyba per dvi žiemas); kalendorinė diena skaičiuojama vieną kartą; parametras `data/schedule/lt-vienbutis.json` temporaryHeating |
| GRF-BRA – medžiagų brangimas | 0,3 %/mėn. × medžiagos × mėnesiai nuo pradžios iki etapo | vid. ~3 630 €/namui; 3,7 %/m. – kaimynų indeksai PL 3,8–6,2 %, LV ~2 %, EE 1,5–1,7 %; LT indekso (VDA) nerasta; parametras priceDrift.monthlyPct |
| Konstrukcijų apkrovos, S355, ribų lentelės | `data/rules/structure/lt-konstrukcijos.json` | patvirtinti konstruktoriui (TK-606…611) |
| Energija – A++ riba C1 < 0,30, TK-501…503 | STR 2.01.02 suvestinė 2026-01-01 | patvirtinti energetikos auditoriui (visų C1 ≤ 0,12 – klasė nekinta) |

Priedų pradžios data – projekto grafiko pradžia arba fiksuota duomenų data (ne „šiandien“), todėl suma nepriklauso nuo atidarymo dienos (architekto B7).

**Sprendimai savininkui:** **D3** – augalinis gruntas po namu šlaite: A (−218 € etalone) arba B (−419…−629 €, augalinio sluoksnio storis 0,2–0,3 m); šablonams 0 €.
Išsamiai – skyrius „Sprendimas savininkui: D3“.

## Būsena (atnaujinama, 2026-12-14 ~13:40 UTC)

| Sritis | Testas | Būsena |
|---|---|---|
| 1. Rankiniai etalonai (6 projektai) | `tests/etalonai.js`, `tests/etalonai/*.js`, `tests/golden/projects/*.json` | **6/6**, 481 patikra: **481 sutampa**, 0 žinomų radinių, 0 naujų nukrypimų (TK-701, 703–706 ištaisyti 2026-12-14) (pradžioje 204 / 79); energija (C1, C2, Kers, H) visiems 6, betonas ir armatūra, visa sąmata (inžinerija, šviestuvai, turėklai – tik aritmetinė patikra) |
| 2. Invariantai | `tests/tikslumas-invariantai.js` (38 projektai, 7 invariantai, 9/9 mutacijų), `tests/tikslumas-invariantai-2.js` (88 projektai: 29 šablonai + 9 projektai + 50 generatoriaus sėklų; I8 lokalumas, I9 geometrija; 13/13 mutacijų) | žali; TK-303 (determinizmas) – taisoma, TK-311 (HST lango profilis nekeičia kainos) – ištaisyta (LAN-05 – PVC bazė × rėmų kainų santykis, prielaida – tikslinama; tests/tikslumas-likutis.js) |
| 3. Radiniai T42–T76 | žr. lentelę „T42–T76 būsena“ | 36 ištaisyti (visi patvirtinti; šioje šakoje arba pagrindinio darbininko) |
| 4. Konstrukcijos | `tests/tikslumas-konstrukcijos.js` (25/25), `tests/tikslumas-konstrukcijos-etalonai.js` (7 namai, 143 patikros: 134 sutampa, 9 žinomi), `tests/t34-tarpatramis.js` (22/22) | T44, T46, T67, T68, T69, T70, T75, TK-601…605 ištaisyti; TK-606…611 – konstruktoriui |
| 5. Vienetai ir apvalinimas | `tests/tikslumas-vienetai.js` (34/34) | TK-401…407 ištaisyti, TK-408…417 aprašyti |
| Kiti tikslumo testai | `tikslumas-samata` 21/21, `-geometrija` 25/25, `-stogai` 88, `-zinarastis` 23/23, `-energija` 20/20, `-breziniai` 19/19, `-klaidos` 18/18, `-likutis` 19/19, `-baseinas` 4/4, `-vienetai` 34/34 | visi `tests/check.sh` |
| Auksiniai vaizdai | `node tests/golden.js --check` | 29/29 (perrašyta tik dėl įrašytų tyčinių pokyčių, `docs/golden-changes.md`) |

## Darbo pasidalijimas su pagrindiniu darbininku

Pagrindinio darbininko agentai tuo pačiu metu taiso: T49 (eilutė be kainos – S2), T56 (poliai – S5), T47 laikančių vidinių sienų kaina (S5),
normų 3 būsenos ir T45 (N1). Šių temų čia netaisau, tik rašau testus, kurie jas pagauna (pažymėta „žinomas radinys“).

## Sprendimai

- **Etalonų nepriklausomumas.** Rankinis skaičiavimas (`tests/etalonai/<id>.js`) vykdomas Node aplinkoje ir nenaudoja `app/` kodo.
  Duomenų lentelės (kainos, U reikšmės, klimatas) perrašomos su šaltiniu – tai duomenys, ne skaičiavimo logika. Jei programa naudoja
  aiškiai įvardytą prielaidą (pvz. tinkuojama 0,5 sienų), rankinis skaičiavimas naudoja tą pačią konstantą ir ją įvardija.
- **Žinomi radiniai** etalonuose ir invariantuose žymimi `known` – jie rodomi ataskaitoje, bet nestabdo testo; nauji nukrypimai – stabdo (exit 1).
- **Apsauga nuo etalono kopijavimo iš programos.** Pagrindinis darbininkas perrašo auksinius sąmatos vaizdus (`tests/golden/*.json`, A1).
  Tie vaizdai – programos momentinė kopija, todėl tik rodo pokyčius. Teisingumą įrodo tik `tests/etalonai.js`: jo rankinės reikšmės
  niekada neperrašomos iš programos; jei etalonas ir programa skiriasi > 1 %, pirmiausia aiškinamasi, kas teisus, ir sprendimas įrašomas čia.
- **T77 – lubų perdanga po šlaitiniu stogu (savininko sprendimas, 2026-12-14).** Pagal nutylėjimą viršutinio aukšto lubų perdanga – g/b plokštė
  (PER-01, ir po dvišlaičiu stogu); medinės lubos – tik pasirinktinai (`exterior.slabType = 'PER-02'`). Visi 5 etalonai be pastogės skaičiuoja g/b lubų
  plokštę (plotas iki ašių); `l-virtuve` turi regresijos patikras: be `slabType` → PER-01, pasirinkus PER-02 → PER-02. Pastogėje (mansardoje)
  lubos – sąvaržos, plokštės nėra.
- **TK-705 – rūsio sienų tinkavimas.** Monolitinės g/b rūsio išorinės sienos (PAM-05) netinkuojamos, vidinės mūrinės (SIE-06) – tinkuojamos
  (prielaida – tikslinama; jei g/b sienas tinkuotume, rusys 80,3 → ~112 m²).
- **TK-311 – HST lango profilio kaina.** Kainų lapo LAN-05 laikoma PVC HST kaina; kitam rėmui medžiagų dalis × (rėmo kodo ir LAN-01 kainų santykis),
  montavimas nekinta. Aliuminiui – ×2,46 (~1 500 €/m² medžiagų) – brangu, todėl 6 šablonų sąmata +1,5…+3,1 %. Prielaida – perduoti kainų pokalbiui patikrinti.
- **TK-303 – inžinerijos vieta.** Kai aukšte kelios tinkamos patalpos, skydas, šilumos šaltinis ir rekuperatorius dedami arčiausiai įvadų (gatvės) pusės;
  gatvė – `p.site.street`, kitaip pagal įvažiavimą, kitaip pietūs (prielaida, ta pati kaip tranšėjoms).
- **Radinių numeracija:** T42–T76 – kainų pokalbio sąrašas; TK-1xx/2xx – rankiniai etalonai, TK-3xx – invariantai, TK-4xx – vienetai ir apvalinimas.

## Suma nuo E0 (+7,49 %) – kiek pagrįsta

Išsamiai – `docs/golden-changes.md` skyrius „Suma nuo E0 – išskaidymas pagal priežastį“ (29 šablonai × priežastis; duomenys `docs/reports/suma-nuo-e0.json`).

| Dalis | % nuo E0 | Vertinimas |
|---|---:|---|
| Grafiko priedai GRF-* įtraukti į sąmatos sumą (V2-E1 / T53) | +4,87 | apskaitos pakeitimas (anksčiau tik simuliacijoje); dubliavimo nėra; dydžiai GRF-SIL (~4 300 €/namui) ir GRF-BRA (~3 650 €) – įtartini, tikrinti kainų pokalbiui |
| G/b lubų perdanga po šlaitiniu stogu (T77) | +4,35 | pagrįsta – savininko sprendimas |
| TK-311 HST rėmo kainos santykis | +0,87 → **+0,43** | patikslinta: riba pagal rinkos duomenis (aliuminis ≤ ×1,6, medis–aliuminis ≤ ×1,5); prielaida – tikslinti LT gamintojų kainomis |
| Kiekių tikslumo korekcijos (aplinka, tinkavimas, apdaila, fasadas, sienos, sijos) | −2,61 | pagrįsta – etalonais įrodyti realūs kiekiai |

**Santrauka (po TK-311 patikslinimo suma nuo E0 = +7,05 %):** sąmata be priedų +2,17 %, iš jos pagrįsta +1,74 % (T77 − korekcijos), prielaida +0,43 % (TK-311 su rinkos riba). Priedai +4,87 % – ne kiekių augimas.
B8 (PAM-04 ne rūsiui) ištaisyta, dvigubo skaičiavimo nerasta (išskyrus D3 – ~218 € šlaito projekte, ekspertui).

## Reikia kainų lapo eilučių (Chat patikrinimui)

| Kodas | Kas | Dabar | Ko reikia |
|---|---|---|---|
| APL-ZEM-01 | Grunto kasimas ir išvežimas: aplinkos dangų ir baseino iškasa, reljefo žemės darbai šlaite, lauko tinklų tranšėjos (B8 – nebe PAM-04) | prices.js įvertis **24 €/m³** (lygus PAM-04), rodoma „prielaida – tikslinama“ | eilutė kainų lape (skyrius „Aplinka“ arba „Paruošiamieji“) su šaltiniu ir data; atskirai įvertinti siauros tranšėjos (rankinis / mažas ekskavatorius) €/m³ – ji paprastai brangesnė už atvirą iškasą |
| LAN-05 + rėmas | Pakeliamas-stumdomas langas (HST) aliuminio / medžio–aliuminio profiliu | LAN-05 610 €/m² laikoma PVC; kitiems rėmams × min(rėmų santykis; riba 1,6 / 1,5 / 1,4) | LT gamintojų kaina aliuminio ir medžio–aliuminio HST €/m² (arba atskiros eilutės LAN-05-AL, LAN-05-MA) |

## Sprendimas savininkui: D3 – augalinis gruntas po namu šlaite

Šlaite žemė po namu kasama iki grindų pagrindo (−45 cm, TK-262) ir apima augalinio grunto sluoksnį, kurį jau nuima PAR-04 („Augalinio grunto nukasimas“,
pėdsakas × 1,6, 2,5 €/m²). Lygiame sklype (visi 29 šablonai) poveikio nėra – tik projektams šlaite.

| Variantas | Kaip | Poveikis etalone `sklypas` (pėdsakas 87,36 m²) |
|---|---|---|
| **A** (paprastas) | PAR-04 plotas mažinamas pėdsaku, kai po namu kasama žemė (augalinis gruntas iškasamas kartu su kasimu) | −87,36 × 2,5 = **−218 €** |
| **B** (tikslesnis) | Kasimo po namu tūris mažinamas augalinio sluoksnio tūriu (storis t – reikia sprendimo: 0,2 arba 0,3 m), PAR-04 lieka | t = 0,2 m: −87,36 × 0,2 × 24 = **−419 €**; t = 0,3 m: **−629 €** |
| Dabar | abu skaičiuojami (dvigubai augalinio sluoksnio dalis) | 0 € |

Rekomendacija: **B su t = 0,25 m** (tipinis LT augalinio sluoksnio storis – prielaida), jei savininkas pritaria; kitaip – A. Etalono rankinė reikšmė keičiama tik po sprendimo.

## T42–T76 būsena (kainų pokalbio sąrašas, tyrėjo verdiktai „patvirtinta“)

| ID | Kas | Būsena | Kur / testas |
|---|---|---|---|
| T42 | Viršutinės perdangos tarpatramis | ištaisyta (pagrindinis, S1) | `t34-tarpatramis.js` |
| T43 | Normų būsena „Nepatikrinta“ | ištaisyta (N1) + `unverified` radiniai → „Nepatikrinta“ (čia) | `normu-busenos.js`, `tikslumas-konstrukcijos.js` |
| T44 | Per plona perdanga | ištaisyta: klaida `str-thick` | `tikslumas-konstrukcijos.js` |
| T45 | Miegamasis be lango – evakuacinis | ištaisyta (N1) | `normu-busenos.js` |
| T46 | Barnhouse karnizas konstrukcijoje | ištaisyta: 6,30 → 6,75 m, įspėjimas `str-rafter` | `tikslumas-konstrukcijos.js` |
| T47 | Laikančios vidinės sienos kaina ir sąramos | kaina – S5; sąramos – čia (0 → 1,4 m) | `tikslumas-samata.js` |
| T48 | Perdanga be laiptų angos | ištaisyta: 100 → 96,4 m² | `tikslumas-samata.js`, etalonai |
| T49 | Eilutė be kainos dingsta | ištaisyta (S2) | `kaina-nedingsta.js`, invariantai |
| T50 | Tvora – ne pastato siena | ištaisyta: +1 144 € → 0 | `tikslumas-samata.js` |
| T51 | Du bendrieji plotai | ištaisyta (S3) | `t32-plotai.js` |
| T52 | Naudingasis 0 m² pakeičiamas | ištaisyta | `tikslumas-samata.js` |
| T53 | Bazinė sąmata ir priedai | ištaisyta (S2, priedai – eilutės „extras“); CSV tarpinė suma (TK-301) – čia | `t33-viena-kaina.js`, invariantai |
| T54 | ŠPP vamzdis su oras–oras | ištaisyta: 670 → 0 m | `tikslumas-samata.js` |
| T55 | Stogo mediena žiniaraštyje | ištaisyta (S5) | – |
| T56 | Poliai sąmatoje ≠ plane | ištaisyta (S5) | `s5-poliai-laikancios.js`, invariantai |
| T57 | Medinė perdanga pjūvyje kaip betonas | taisoma (brėžinių agentas) | `tikslumas-breziniai.js` |
| T58 | ŠPP šiltinimas pjūvyje fiksuotas | ištaisyta: šiltinimas = N.insulOf(p).floor (30 cm: −41,5…−11,5) | `tikslumas-breziniai.js` |
| T59 | Dalinis rūsys – pamatai pagal vidurio tašką | ištaisyta: sienos dalijamos ties rūsio kontūru (46 → 44 m) | `tikslumas-breziniai.js` |
| T60 | Polis pjūvyje kiekvienos sienos viduryje | ištaisyta: poliai iš N.Core.piles (pjauti / už plokštumos) | `tikslumas-breziniai.js` |
| T61 | Įstrižas kontūras – stogas 0 € | ištaisyta: 0 → 50 m² (plokščias) | `tikslumas-stogai.js` |
| T62 | Dangos nuolydis atskiram šlaitui | ištaisyta: `pitchWarns` | `tikslumas-stogai.js` |
| T63 | Nuolydžio ribos vienoje vietoje | ištaisyta: `RoofGeo.PITCH_RANGE` | `tikslumas-stogai.js` |
| T64 | Mansardinio / drugelio stogo konstrukcija | ištaisyta: 0 → 104 gegnės (10 × 10 m) | `tikslumas-stogai.js` |
| T65 | Laiptų anga ir sienos storis pagal vidurio tašką | ištaisyta: anga kertama su kiekvienu kambariu, kraštinės – atkarpomis | `tikslumas-klaidos.js` |
| T66 | levelGeom bearing požymis | ištaisyta (pagrindinis) | – |
| T67 | Tik trumpesnė perdangos kryptis | ištaisyta: „Nepatikrinta: … priimta trumpesnė“ + būsena „Nepatikrinta“ | `tikslumas-konstrukcijos.js` |
| T68 | Kambario grynasis plotis | ištaisyta: 2,68 → 2,40 m | `tikslumas-konstrukcijos.js` |
| T69 | Du pastato aukščio skaičiavimai | ištaisyta: viena `heightOf` | `tikslumas-konstrukcijos.js` |
| T70 | 2 a. durys – įėjimas | ištaisyta: „Nėra įėjimo į namą“ | `tikslumas-konstrukcijos.js` |
| T71 | Tinkavimas `|| true` | ištaisyta: pagal sienos medžiagą | `tikslumas-samata.js` |
| T72 | Stogo plotas rastru | ištaisyta: 129,96 → 130,19 m²; L forma be dvigubo skaičiavimo | `tikslumas-stogai.js` |
| T73 | Gruntas pjūvyje fiksuotas | ištaisyta: gruntas iš N.Terrain.ground / natural | `tikslumas-breziniai.js` |
| T74 | npm test | ištaisyta (pagrindinis) | `tests/check.sh` |
| T75 | Perdanga be atramų – tyliai | ištaisyta: `str-nosupport` | `tikslumas-konstrukcijos.js` |
| T76 | 54 tušti `catch (e) {}` | ištaisyta: 69 vietos peržiūrėtos, 16 registruoja per N.reportError, 53 – su komentaru | `tikslumas-klaidos.js` |

## Etalonų projektai

| Projektas | Kas tikrinama | Patikrų |
|---|---|---:|
| `l-istriza` | L forma, 45° nukirstas kampas, keturšlaitis stogas: STR plotai, sienos, stogas, pamatai ir betonas, apdaila, etapai, U·A, Henv, C1, C2, Kers | 59 |
| `du-aukstai-poslinkis` | 2 a. pasislinkęs 4 m (2 m konsolė), plokščias stogas, 25 cm laikanti siena su durimis, laiptų anga | 56 |
| `rusys` | rūsys po 7 × 8 m dalimi, g/b laiptai, rūsio langas, gilinimas iki įšalo, energija su daliniu rūsiu | 54 |
| `mansarda` | pastogė su 1,2 m sienele, < 1,6 m dalis, frontonai, nuožulnios lubos, gegnės, gaubtas | 51 |
| `l-virtuve` | L virtuvė su sala ir spinta: viena kaina, stalviršis, rozetės plane = sąmatoje, technika | 39 |
| `sklypas` | tvora su vartais, dangos, terasa, baseinas, šlaitas: žemės darbai, atraminės sienelės, veja | 34 |

Rankiniai skaičiavimai – `tests/etalonai/<id>.js` ir bendri įrankiai `tests/etalonai/_ranka-b.js` (geometrija, STR 2.01.02 mėnesinis
balansas parašytas iš naujo). Iš `app/` nieko neimama.

## Radiniai

### Ištaisyta

| ID | Kas | Buvo → tapo (kontrolinis atvejis) | Testas |
|---|---|---|---|
| T48 | Perdanga be laiptų angos | 10 × 10 m, laiptai 1 × 3,6 m: PER-01 100 → 96,4 m²; perdanga virš rūsio – taip pat | `tikslumas-samata.js` |
| T50 | Tvora (`kind: 'fence'`/`'rail'`) – ne pastato siena | +1 143,83 € ir +28 m² GK → 0 | `tikslumas-samata.js` |
| T52 | Naudingasis 0 m² nepakeičiamas kitu skaičiumi | lubos 1,5 m: 63,36 → 0 m²; klaida registruojama (`netErr`) | `tikslumas-samata.js` |
| T47 | Sąramos angoms laikančiose vidinėse sienose | 20 cm siena su 90 cm durimis: SIE-07 0 → 1,4 m | `tikslumas-samata.js` |
| T71 | Tinkavimas pagal sienos medžiagą (`|| true` pašalintas) | 4 × 4 m tarp 2 mūrinių ir 2 GK sienų: SAP-01 22,4 → 11,2 m²; šablonų suma −0,6…−1,85 % | `tikslumas-samata.js` |
| T54 | ŠPP grindinio šildymo vamzdis žiniaraštyje su oras–oras / radiatoriais | 100 m² ŠPP + INZ-32: 670 → 0 m | `tikslumas-samata.js` |

### Ištaisyta (rankinių etalonų radiniai)

| ID | Kas | Buvo → tapo | Rankinis | Testas |
|---|---|---|---:|---|
| TK-258 | Virtuvės moduliai B90/W45/U30/U45/U90 turėjo „būsimus“ KAT kodus, susiduriančius su kitomis prekėmis | B90 475 → 154 €; l-virtuve virtuvė 7 113 → 6 792 € | 154 / 6 792 € | `tikslumas-zinarastis.js` |
| TK-107 | Pamatų modelyje padas skaičiuotas du kartus | l-istriza betonas 34,22 → 29,15 m³ | 29,15 | `tikslumas-zinarastis.js` |
| TK-106 | Žiniaraščio betonas pagal normą 0,36 m³/m, ne pagal pamatų modelį | 17,53 → 29,15 m³ (seimos-100: 20,44 → 33,95) | 29,15 | `tikslumas-zinarastis.js` |
| TK-260 | Veja – atimamas ašių plotas | 564 → 557 m² (šablonai −0,011…−0,021 %) | 556,64 | `tikslumas-zinarastis.js` |
| TK-261 | Žemės darbai 50 cm tinkleliu | 17,93 → 14,735 m³ (25 cm suderintas tinklelis) | 14,738 | `tikslumas-zinarastis.js` |
| TK-262 | Po namu su juostiniais pamatais žemė nenukasama iki grindų pagrindo | 0 → 49,795 m³; PAM-04 17,9 → 64,5 m³ | 64,53 | `tikslumas-zinarastis.js` |
| TK-263 | Atraminių sienelių slenkstis atkarpų galuose | 23,2 → 22,6 m | 22,6 | `tikslumas-zinarastis.js` |
| TK-706 | Tinkavimas – mūrinių kraštinių ilgio dalis × visas sienų plotas be visų angų | mansarda 63,0 → 60,4; l-virtuve 44,1 → 43,5; l-istriza 42,6 → 42,1 m² | 60,39 / 43,47 / 42,14 | `tikslumas-likutis.js` |
| TK-705 | Rūsio g/b išorinės sienos tinkuojamos, mūrinės vidinės SIE-06 – ne | rusys 75,2 → 80,3 m² | 80,33 | `tikslumas-likutis.js` |
| TK-704 | Dalinio rūsio juostinių pamatų gilinimo betonas žiniaraštyje 0 | rusys 10,98 → 12,42 m³ | 12,42 | `tikslumas-likutis.js` |
| TK-703 | Monolitinės plokštės betonas 0,20 m³/m² (lentelė), ne D.slabs storis | 0,20 → 0,22 m³/m²; du-aukstai-poslinkis 31,8 → 32,36 m³ | 32,36 | `tikslumas-likutis.js` |
| TK-701 | Uždaras keturšlaičio karnizas skaidytas į 3 ruožus | l-istriza STD-23 6 → 5 vnt. | 5 | `tikslumas-likutis.js` |
| TK-311 | HST lango rėmas nekeitė kainos | du-aukstai-poslinkis HST aliuminis 4 623 → 10 765,86 € (PVC – 4 623 €); prielaida – LAN-05 PVC bazė × rėmų kainų santykis | – | `tikslumas-likutis.js` |
| TK-112 | Dalinis rūsys: dalis be rūsio – „grindys virš lauko“, trūko Ψ | Henv 56,48 → 54,80; Kers 2,08 → 2,10 | 54,8 / 2,11 | `tikslumas-energija.js` |
| TK-104 | Energijoje stogas iš coverRects (įstrižas kampas) | stogo U·A 8,57 → 9,02 W/K | 9,02 | `tikslumas-energija.js` |
| TK-256 | Pastogės stogo gaubtas = planas / cos α | 110,95 → 89,89 m² (tinklelis 20 cm, −0,4 %) | 90,24 | `tikslumas-energija.js` |
| TK-257 | Šildomas tūris – pagal vidinius matmenis, pastogėje po nuožulnomis | 366,94 → 360,03 m³ | 360,12 | `tikslumas-energija.js` |
| TK-108 | Grynasis kontūras atima pusę `intWall`, ne tikro vidinės sienos storio | 37,884 → 37,455 m² | 37,455 | `tikslumas-energija.js` |
| TK-301 | CSV be tarpinės sumos (sąmata be priedų) | pridėta eilutė „Tarpinė suma (sąmata be priedų)“ | – | `tikslumas-invariantai.js` |
| TK-302 | PDF normų lape plotas apvalinamas dukart | 103,548 → „103,5“ (ne „103,6“) | – | `tikslumas-invariantai.js` |

**Etalono rankinės reikšmės pakeistos (su STR citata, ne pagal programą):**
- `mansarda` šildomas plotas Ap 130,75 → 138,24 m²: STR 2.01.02:2016 7 priedo 3 p. – „šildomas plotas apskaičiuojamas pagal vidinius pastato matmenis … visų šildomų pastato patalpų grindų plotų suma“; 1,6 m ribos nėra (ji – naudingojo ploto, STR 2.02.01). Naudingasis plotas lieka 130,75.
- `rusys` šildomas tūris 347,86 → 357,94 m³: 7 priedo 4 p. – tūris „pagal vidinius šildomų patalpų matmenis“, laiptų anga grindyse patalpos tūrio nemažina. Ta pati pataisa – `tests/energija-rankinis.js`.

### Ištaisyta (kiekių geometrija, stogai, konstrukcijos)

| ID | Kas | Buvo → tapo (etalonas) | Šablonai |
|---|---|---|---|
| TK-251 | Frontonai išorinių sienų mūre | mansarda 58,7 → 71,7 m²; l-virtuve 108,8 → 139,7 m² | 17/29, suma +0,3…+1,5 % |
| TK-110 | Rūsio name juostiniai pamatai ir virš rūsio sienų | rusys 40 → 18 m + gilinimas iki įšalo | su-rusiu −1,41 % |
| TK-101 | Vidinės sienos laisvu ilgiu tarp paviršių | l-istriza SIE-05 56,3 → 52,6 m² | 29/29, −0,2…−0,1 % |
| TK-103 / 253 / 255 | Apdaila grynuoju kontūru, grindjuostės be durų | l-istriza SAP-02 185,2 → 173 m²; GRI-09 56,2 → 47,2 m | −0,6…−0,2 % |
| TK-102 | Fasadas, cokolis, rūsio hidroizoliacija – išoriniu paviršiumi | l-istriza FAS-01 117,4 → 122 m² | +0,1…+0,7 % |
| TK-109 / 111 | Atvira žemesnio aukšto dalis ir rūsio iškasa – išoriniais matmenimis | 28 → 29,6 m²; 179,2 → 198,9 m³ | ≤ +0,23 % |
| TK-252 | Pastogės pertvaros iki nuožulnių lubų | 45 → 38,9 m² | 4 šablonai |
| TK-254 | Laiptų anga – iš apatinio kambario lubų | koridorius 12,3 → 16,3 m² | – |
| TK-105 | Įstrižo kontūro stogo plotas (per T61/T72) | l-istriza 146,2 → 140,8 m² | – |
| TK-264 | Baseino tipas (betoninis = BAS-01 × 1,25 – prielaida, tikslinama) | 20 000 → 25 000 € | `tikslumas-baseinas.js` 4/4 |
| TK-310 / 702 | Perdanga po atvira žemesnio aukšto dalimi – neuždengtas plotas | du-aukstai-poslinkis 14 → 28 m² | etalonas |
| T65 | Laiptų anga ant 2 kambarių ribos ir kraštinių atkarpos plotuose | l-istriza svetainė 31,45 → 31,83 m² | 8 šablonai −0,064…+0,007 % |

Visų kiekių geometrijos taisymų bendras poveikis šablonų sąmatai: −0,80…+1,43 %.

### Atviri (kiekiai ir plotai)

Rankinių etalonų ir invariantų atvirų radinių nebeliko (etalonai 481/0/0; du-aukstai-poslinkis – TK-605 SIJ-01 virš 3,0 m HST). Ištaisyti TK-701, TK-703…706 ir TK-311 – lentelėje „Ištaisyta (rankinių etalonų radiniai)“,
TK-702 – kartu su TK-310, TK-303 – „Invariantų radiniai“. Liko tik konstrukcijų (TK-606…611) ir eksperto klausimai (žr. „Laukia eksperto“) ir:

| ID | Kas | Būsena |
|---|---|---|
| mep-3d | mansarda-130: nuotekų stovas per stogą kerta gegnę (atsirado po T64 – mansardai pridėtos gegnės) | atviras (inžinerijos išdėstymas) |

### Konstrukcijų rankiniai etalonai (TK-6xx)

Programa tarpatramį matuoja laisvą, tarp atramų paviršių, trumpesne kryptimi (patikrinta rankiniu skaičiavimu: 469,75 / 470 cm).
Laikančių sienų ilgiai, laukų skaičius, PAM-01, SIE-07 – 7 namuose sutampa.

| ID | Kas | Būsena |
|---|---|---|
| TK-601 (A) | Dviaukščiui abiem perdangoms „sija su kolonomis“ – 1 a. dvi kolonos tame pačiame taške (4 → 2) | ištaisyta |
| TK-602 (A) | Sijų lentelė darė prielaidą, kad krovinio plotis ≤ 5 m: 16,6 × 10 m HEB400 įlinkis 109 % → HEB450 (tarpatramis × √(b/5)) | ištaisyta |
| TK-603 (A) | Kolona visada □100×100×5, apkrova netikrinama: N_Ed ≈ 463 kN > 418 kN (S355) | ištaisyta: N_Ed = Σ sijų atramų reakcijų + aukštesnių aukštų kolonos; parinkimas iš lentelės □100 … □200 (EN 10210-2, kreivė a, Lcr = aukštas + perdanga): k5 1 a. → □120×120×6,3 (740 kN); KOL-01 kaina × masės santykis; viršijus lentelę – radinys „Kolonos apkrova viršija lentelę“ |
| TK-604 (A/B) | Perduodančioji sija = perdangos sija × 1,15 | ištaisyta: apkrova = siena + jos nešamos perdangos ir aukštesni aukštai + žemesnė perdanga (k4: g 53,05, q 28 kN/m = rankiniam) → lengviausias HEB pagal Wpl ir Iy (HEB360); plienas visur S355 – kaip medžiagų žiniaraštyje |
| TK-605 (B) | Angos > 2,4 m laikančiose sienose – ta pati SIE-07 sąrama, nei radinio, nei sijos (2,5 m: M_Ed ≈ 53 kNm) | ištaisyta: radinys „Didelė anga laikančioje sienoje – reikia plieninės sąramos/sijos“ su siūlomu HEB (k1: 2,5 m → HEB140, 3,0 m → HEB120) ir sąmatoje SIJ-01 vietoj SIE-07 tai angai (25 šablonai: +0,08…+0,48 %, docs/golden-changes.md) |
| TK-606 (B) | Sijų lentelės ribos neatitinka jos prielaidos L/300 (įlinkis 104–110 %) | kalibruoti |
| TK-607 (B) | Plokščio stogo monolitinei plokštei riba iš kanalinių plokščių (7,2 m; monolitinei 220 mm ~4,3 m) | konstruktoriui |
| TK-608 (B) | PER-02 „200 mm → 4,0 m“: C24 50×200 kas 40 cm įlinkis 116–134 % L/300 | konstruktoriui |
| TK-609…611 (C) | Sijos atrama ant vidinės sienos 6–10 cm; L kampe nesiūloma laikanti pertvara; poslinkio ilgis ašimis | aprašyta |

Prielaidos (visos „prielaida – tikslina konstruktorius“, testo PRIELAIDOS sąraše): PER-01 g = 4,7 kN/m², q = 2,8 kN/m²; PER-02 g 1,0 / q 2,5;
plokščias stogas g 6,5, sniegas 0,8 × 1,6 kN/m²; LST EN 1990 6.10 (γG 1,35, γQ 1,5); S235 (rankinis, atsargiai) ir S355 (programa, kaip medžiagų žiniaraštis), γM0 = γM1 = 1,0, E = 210 GPa, Wpl; įlinkis L/250;
skaičiuojamasis tarpatramis = laisvas + 0,2 m; kolona – klupumo kreivė a, l = 3,10 m. Profilių lentelės – EN 10365, EN 10210-2.
Programos apkrovų ir profilių lentelės (TK-603…605) – data/rules/structure/lt-konstrukcijos.json: loads, steel, sections, column.rows, bigOpening
(šlaitinis stogas 1,0 kN/m² šlaito + sniegas 1,28 kN/m²; išorinė siena 4,8 kN/m², vidinė mūro – storis × 18 kN/m³; anga – skaičiuojamasis L = anga + 0,25 m).

### Ištaisyta (vienetai, PVM, apvalinimas)

| ID | Kas | Buvo → tapo |
|---|---|---|
| TK-401 (A) | Rangovų paketas, angų žiniaraštis, pakeitimų aktas rašė „be PVM“, nors visos kainos su 21 % PVM | „su PVM“ (EN „incl. VAT“); pvz. dviaukstis-180 elektros paketas 17 892 € – klientas galėjo pridėti dar 3 757 € |
| TK-402 | Kliento PDF, savikainos PDF, užsakymų PDF/CSV, sąmatos CSV be PVM žymos | visur „Kainos su PVM, eurais“ |
| TK-403 | Dokumentų eilutės apvalintos iki euro – suma ≠ „Iš viso“ (iki 7 €) | eilutės centais (`N.Core.money2`), sutampa ±0,005 € |
| TK-404 | `N.Packs.count`: 2,0000001 pakuotės → 3; dydis 0 → Infinity | 2; 0 (santykinė tolerancija 1e-6) |
| TK-405 | Žiniaraštis `Math.ceil` be epsilon: 7540,000000000001 → 7541 plyta (21 atvejis šablonuose) | 7540 |
| TK-406 | Statybininko XLSX `ROUND(…;0)` eilutėse – iki 19 € skirtumas su santrauka | `ROUND(…;2)`, `#,##0.00 €` |
| TK-407 | Kraigai, slėniai, vėjalentės (m) žiniaraštyje virsdavo „m²“ × 1,12 (22,5 m → „25,3 m²“) | metrais × 1,05 → 23,7 m (prielaida – tikslinama) |
| PDF plotai | PDF patalpų žiniaraščio „Iš viso“ – suapvalintų eilučių suma (19 šablonų ±0,01–0,03 m²) | nesuapvalintų plotų suma = bendrasis plotas (invariantų agentas) |

### Invariantų radiniai (TK-301, TK-302, TK-303, TK-311, TK-312 ištaisyti)

| ID | Kas | Skaičiai | Priežastis |
|---|---|---|---|
| TK-301 | CSV „Iš viso“ – tik bazinė sąmata, be priedų | cabin-40: CSV 122 254 €, kitur 125 402 € | `quantities.js` `N.estimateCSV` nenaudoja kainos suvestinės (S2 sritis) |
| TK-302 | PDF normų lape plotas apvalinamas dukart | 103,548 → 103,55 → „103,6“, santraukoje „103,5“ | `norms.js` ima jau suapvalintą reikšmę (N1 sritis) |
| TK-303 | Sąmata priklausė nuo patalpų ir daiktų tvarkos masyve | su-garazu-180 −2 049 € (−0,67 %), l-150 −1 384 € | **ištaisyta**: stabili rikiuotė (N.Eng.canon), pickRoom – arčiausiai įvado (gatvės pusė), fasado q1 apvalinimas; 29 × 3 permutacijos identiškos (`tikslumas-determinizmas.js` 179/179); šablonai −0,66…+0,06 % |

### Aprašyta, netaisoma (vienetai)

- TK-408: kiekis apvalinamas `toFixed(1)` prieš dauginant iš kainos – grynasis poveikis −34,67…+28,14 € šablonui (≤ 0,012 %), ženklas kinta, sisteminio poslinkio nėra.
- TK-409: atsarginiame kelyje be inžinerijos plano šviestuvų kainos daugiklis sumuojamas kaip vienetai (šablonai šio kelio nenaudoja).
- TK-410/411: statybos kaina = suapvalintų etapų suma (±3 €), pilno PDF etapai sveikais eurais – T33 sprendimas (kaina = žaidimo mokėjimai).
- TK-413…417: virtuvės modulio kaina iki euro, kabelių ilgiai iki artimiausio metro (ne aukštyn), senas `Schedule.plan` apvalina tarpinius, „vnt“ be taško, užsakymų dialogo sumos sveikais eurais.

### Sprendimai (vienetai)

- **TK-412 – centai ar sveiki eurai.** Užduotis „€ su 2 skaitmenimis“ prieštarauja T33 (santraukos sveikais eurais, `t33-viena-kaina.js` tikrina „115 €“).
  Sprendimas: eilučių lentelės dokumentuose – centais (kad eilučių suma sutaptų su „Iš viso“), santraukos – sveikais eurais (T33).
  Jei savininkas norės centų ir santraukose – `N.Core.money(v, { dec: 2 })` tai palaiko, keičiamas tik T33 testas.
- Visos programos kainos laikomos su 21 % PVM (`N.VAT_RATE`, prices.js). Kainų šaltinių citatos „… be PVM“ (`src`) – šaltinio kaina; įkainis jau perskaičiuotas su PVM.
- Pakuočių ir žiniaraščio kiekių apvalinimas aukštyn – su santykine tolerancija 1e-6.
- Auksiniai vaizdai po sulyjimo su A1 perrašyti tik dėl T48 (13 šablonų PER-01) ir T71 (29 šablonai SAP-01); kitų skirtumų – 0 (`golden.js --check` 29/29).

## Laukia eksperto

**Energetikos auditoriui (STR 2.01.02:2016):**
- **A++ klasės riba C1.** Programa: A++ C1 < 0,30, C2 ≤ 0,70. Energijos agentas sutikrino su STR 2.01.02:2016 suvestine redakcija nuo 2026-01-01 (15 p.) – sutampa;
  kai kurie antriniai šaltiniai nurodo C1 < 0,25 (vienas pakeitimo aktas – < 0,3). Visų šablonų ir etalonų C1 ≤ 0,12, todėl klasė nuo šios ribos nepriklauso. Patvirtinti energetikos auditoriui.
- TK-501: kai C1 > 1 (klasės C–G), STR skaičiuoja per atskaitinį pastatą (81 p., 2.602–2.604): C1 = 1 + (Q − Q_N)/(Q_R.H − Q_N.H); programa naudoja paprastą santykį. A++ neveikia.
- TK-502: Kers (89 p., 2.613) vardiklyje tik šildymas, vėdinimo elektra ir vėsinimas; programa įtraukia ir karštą vandenį – Kers mažesnis (atsargu). Šablonų Kers 1,50–2,72, klasė nesikeistų.
- TK-503: netikrinami trys A++ reikalavimai (1 lentelė): 7.4 pertvarų ir perdangų šiluminės savybės, 7.6 / 93.1 p. Q_H ≤ 451·Ap^−0,39, 7.9 / 93.2 p. Q_PR ≤ 546·Ap^−0,2. Pagal 93.1 p. visi šablonai turi atsargą (qh 21–53 kWh/m² prieš ribą 47–94).
- C2 neįskaičiuoja karšto vandens cirkuliacijos nuostolių (39.1 p., 2.132).
- Ar laiptų angą įskaičiuoti į šildomą plotą Ap (7 priedo 3.2 p. – laiptinės sumuojamos kiekviename aukšte); dabar atimama.

**Konstruktoriui:**
- Apkrovų ir plieno prielaidos `data/rules/structure/lt-konstrukcijos.json` (`loads`, `steel` S355, `sections`, `column.rows`, `bigOpening`) – patvirtinti.
- Padas po kolona visada 0,8 × 0,8 m (nepriklauso nuo apkrovos); mūro atramų laikomoji galia po sijomis, šoninis klupumas ir šlytis netikrinti.
- Frontono mūras virš viršutinio aukšto į didelės angos sijos apkrovą neįskaičiuotas.
- Juostinio pamato skerspjūvis: viršus −0,20 m, siena išorinės sienos storio, padas (storis + 0,30) × 0,30 m, pado altitudė pagal įšalą (−0,45 − 1,20, apvalinama žemyn iki 10 cm) – inžinerinė prielaida.
- Po juostiniais pamatais žemė lyginama ir užpilama iki −0,45 m (grindų pagrindas).
