# Statybų simuliacija, 2 modelis (agentas F)

Skiltis „Statybos“ dabar modeliuoja tikrą statybos eigą pagal tyrimo duomenis (TYRĖJAS, 2026-12-13):
karkasinio (K01–K12) arba mūrinio (M01–M13) namo etapus, kiekvienos dienos orą (Vilnius, SKN 1991–2020),
šlapiųjų procesų taisyklę ≥ +5 °C, betono kietėjimą ir lyginamojo sluoksnio džiūvimą, rizikas R1–R12
su žaidėjo pasirenkamomis priemonėmis ir 500 scenarijų Monte Karlo prognozę (P50, P90).

![Statybos skydelis: P50/P90, priemonės, grafikas](simuliacija.png)

![Statybos vyksta](simuliacija-vyksta.png)

## Failai

| Failas | Kas |
|---|---|
| `data/schedule/lt-vienbutis.json` | Duomenys: etapai, rizikos, priemonės, klimatas, sezonų taisyklės. Kiekvienas skaičius turi šaltinį; prielaidos – `TODO-patikrinti` (98 žymės). |
| `app/js/schedule-data.js` | Ta pati JSON kopija `N.SCHEDULE_DATA` (programa veikia ir be serverio). Generuojama `node tools/schedule-data.js`; testas tikrina, kad kopijos identiškos. |
| `tools/schedule-data.js` | JSON → JS generatorius. |
| `app/js/schedule.js` | Senas API (`plan`, `gantt`, `cash`, `wdDate`) nepakeistas. Naujas: `prepare`, `run`, `monteCarlo`, `simulate`, `calendar`; `gantt` 2 modeliui rodo lygiagrečius etapus, laukimą ir kietėjimą. |
| `app/js/simui.js` | „Statybos“ skydelis 2 modeliui. `app.js` nekeistas: failas apgaubia `N.App` metodus (`panelBuild`, `simStart`, `simInfo`, `tick`, `simEvents_`, `simPatch`, `applyStage`). Senos išsaugotos simuliacijos veikia senu keliu. |
| `app/index.html` | `schedule-data.js` prieš `schedule.js`, `simui.js` po `app.js`. |
| `app/js/i18n-en.js` | 125 nauji EN vertimai (bloko pradžioje komentaras „agentas F“). |
| `tests/simuliacija.js` | Duomenų, savybių, greičio ir sąsajos testai (Playwright, serveris 8179). |

## Modelis

- **Etapų rinkinys** – pagal `p.exterior.structure`: `SIE-04` (medinis karkasas) → K01–K12, kitos sienos (keraminiai, akytasis betonas, silikatas) → M01–M13.
- **Trukmė** – d.d. ~130 m² namui × (naudingasis plotas / 130)^0,8 (etapams su `scalesWithArea`; n50 testas ir K12/M13 dokumentai – nemastelinami). K12/M13 – kalendorinės dienos.
- **Kalendorius** – darbas tik darbo dienomis (šventės neįskaičiuotos – kaip ir anksčiau). Dienos vidurkis – tiesinė interpoliacija tarp mėnesių vidurių; Monte Karlo prideda ±3 °C kiekvienam mėnesiui.
- **Pranešimas apie statybos pradžią** – 10 d.d. prieš K01/M01.
- **Sezonų taisyklės (kiekvieną dieną)**:
  - šlapieji lauko darbai (pamatai, mūras, monolitas, tinkuojamas fasadas) – tik kai dienos vidurkis ≥ +5 °C (fasado tinkas – ir bal.–spal.); kitaip etapas laukia arba, įjungus „Žiemos priemones“, vyksta 1/1,2 greičiu (+20 % trukmės), o etapas brangsta 5–10 %;
  - fasadas su dailylentėmis (ne FAS-01) – bet kada;
  - aplinkos darbai – tik bal.–spal. (įšalas, žiemos priemonės netaikomos);
  - vidaus šlapieji darbai (lyginamasis sluoksnis, tinkas, apdaila) žiemą – tik kai namas uždarytas (langai sumontuoti) ir šildomas: „Laikinas šildymas“ – 0,3 T/m² per dieną, atskira eilutė;
  - betono kietėjimas po pamatų / monolito (7, 7–14, 14–28 d.), tinko džiūvimas, lyginamasis sluoksnis – 1 sav./cm iki 4 cm, toliau dvigubai (4 cm = 28 d., 5 cm = 42 d., 6 cm = 56 d.); vidaus džiūvimas skaičiuojamas tik šiltomis arba šildomomis dienomis.
- **Rizikos R1–R12** – tikimybės, trukmės ir kainos poveikis iš duomenų (`probabilityModifiers` – mėnuo, priemonė). Įvykiai įrašomi į žurnalą; jų kaina nurašoma įvykio dieną.
- **Priemonės** (jungikliai su kaina): žiemos priemonės, laikinas šildymas, laikinas stogas (300 T), langų užsakymas anksčiau (+5 % langų), medžiagos iš anksto (+1 % medžiagų), ESO prašymas anksčiau (0 T), tarpinis n50 (0,5 % sumos), techninis prižiūrėtojas (1,5 %), rezervinė brigada (+10 % darbo), geologiniai tyrimai (sąmatos eilutė PAR-02, numatytai įjungta), tvora ir kamera (400 T).
- **Monte Karlo** – 500 scenarijų: PERT (Beta, λ = 4) trukmės, trikampis kietėjimo laikas, ±3 °C mėnesių nuokrypis, rizikos. Rodoma P50 ir P90 pabaigos data ir kaina. Atsitiktiniai skaičiai traukiami fiksuota tvarka kiekvienam etapui (bendri atsitiktiniai skaičiai) – todėl savybių testai stabilūs.

### Kainų susiejimas su sąmata

1. Kiekvienas sąmatos etapas (`est.stages`: prep, found, shell, roof, openings, mep, facade, interior, furniture, landscape) padalijamas duomenų etapams, kurių `estStages` jį mini:
   karkasas – prep→K01; found→K02; shell→K03+K05; roof→K03; openings→K04; mep→K06; facade→K08; interior→K09+K10; furniture→K10; landscape→K11;
   mūras – prep→M01; found→M02; shell→M03+M04; roof→M05; openings→M06; mep→M07; facade→M10; interior→M08+M09+M11; furniture→M11; landscape→M12.
2. Eilutės, kurių kodas yra `estLines` (GRI-01 „Grindų pagrindas“), atitenka lyginamajam sluoksniui (K09/M09); likusi etapo suma dalijama pagal `paymentShare`.
3. Etapų be sąmatos etapo (K07, K12, M13) kaina = `paymentShare` × sąmatos suma – sąmatoje jų nėra.
4. Papildomai: priemonių kainos, žiemos priemonės, laikinas šildymas, kainų dreifas 0,3 %/mėn. medžiagoms (jei medžiagos neįsigytos iš anksto), rizikų kaina.

Taip etapų sąmatos dalis visada = 100 % sąmatos sumos (testas), o „visa kaina“ skydelyje = sąmata + tai, ko sąmatoje nėra.

## Testų rezultatai (`node tests/simuliacija.js`, 2026-12-14)

**34/34 patikros OK**, konsolėje klaidų nėra.

| Patikra | Rezultatas |
|---|---|
| JSON ↔ JS kopijos | identiškos |
| Mokėjimo dalys | karkasas 100 %, mūras 100 %; sąmatos dalis etapuose 100,000 % (+1 878 T ne sąmatoje: K07/K12 arba M13) |
| Kietėjimo laukimas niekada nepaankstina pabaigos | 1 152 atvejai (karkasas/mūras × su/be žiemos priemonių × 12 mėn. × 12 sėklų × deterministinis/atsitiktinis), pažeidimų 0 |
| Storesnis lyginamasis sluoksnis niekada nepaankstina | 144 atvejai, pažeidimų 0 |
| Mūrinis be žiemos priemonių: lapkritis vėliau nei balandis | 402 scenarijai (su rizikomis, ±3 °C, PERT; su ir be šildymo), pažeidimų 0; vid. 546 vs 412 kal. d. |
| Žiemos priemonės (mūras, lapkritis) | 422 → 293 kal. d., kaina 194 446 → 195 110 T |
| Monte Karlo 500 scenarijų | mediana 11–46 ms, blogiausias 75 ms (riba 300 ms) |
| P90 ≥ P50 | visose 8 konfigūracijose (data ir kaina) |
| Ploto mastelis | (260/130)^0,8 = 1,741 |
| Senas API (`plan`, `gantt`, `cash`) | veikia, forma nepakitusi |
| Sąsaja | šablonas „Šeimos namas“ → Statyba → P50/P90 → „Žiemos priemonės“ (lapkritis: P50 421 → 337 kal. d.) → 4 cm sluoksnis → Pradėti → ×20 → pabaiga „Namas pastatytas“, apmokėti 13/13 etapų, piniginė sumažėjo tiek, kiek išleista |
| Sena simuliacija | be 2 modelio duomenų veikia iki pabaigos |
| EN vertimai | 125 tekstai, trūksta 0 |

Monte Karlo pavyzdžiai („Šeimos namas“, 129 m², sąmata ~190 000 T; dienos – kalendorinės nuo pradžios):

| Sistema, pradžia | P50 | P90 |
|---|---|---|
| karkasas, sausis | 306 d. / 191 933 T | 337 d. / 199 519 T |
| karkasas, balandis | 232 d. / 191 154 T | 262 d. / 193 280 T |
| karkasas, liepa | 234 d. / 193 630 T | 300 d. / 195 650 T |
| karkasas, lapkritis | 368 d. / 192 581 T | 401 d. / 198 530 T |
| mūras, sausis | 403 d. / 195 708 T | 433 d. / 204 019 T |
| mūras, balandis | 330 d. / 195 482 T | 366 d. / 197 973 T |
| mūras, liepa | 350 d. / 196 735 T | 385 d. / 199 534 T |
| mūras, lapkritis | 465 d. / 196 407 T | 499 d. / 204 121 T |

## Prielaidos (pilka žymė „prielaida“ skydelyje)

Visi skaičiai su `source = TODO-patikrinti`: dauguma etapų trukmių ir visos mokėjimo dalys; ploto laipsnis 0,8; pranešimo laukimas 10 d.d.;
±3 °C triukšmas ir interpoliacija; žiemos priemonių +5–10 % / +20 %; laikino šildymo 0,3 T/m²·d; numatytasis lyginamojo sluoksnio storis 5 cm
(karkasui ant polių – be sluoksnio); beveik visos rizikų tikimybės ir poveikiai; priemonių poveikis (pvz. langai 25 → 5 %, ESO 30 → 10 %,
tvora 5 → 1 %, rezervinė brigada ×0,5), tarpinio n50 kaina, vidaus temperatūra nešildomame name ≈ lauko.

## Ką turi nuspręsti savininkas

1. **Lyginamojo sluoksnio džiūvimas kritiniame kelyje.** 5 cm = 6 sav. laukimo prieš vidaus apdailą, todėl karkasas balandį baigiamas per ~6,3 mėn. (deterministiškai), o ne „~95–105 d.d.“ kaip tyrimo suvestinėje. Numatytasis storis paliktas 5 cm; pridėta priemonė „Greitai džiūstantis išlyginamasis sluoksnis“ (žr. žemiau).
2. **Mūro vidaus apdailos dalis 6 %** (karkaso – 17 %) palikta, bet duomenyse pažymėta `paymentShareCheck: TODO-patikrinti` – laukiama kainų patvirtinimo.
3. **Etapų be sąmatos kaina (paymentShare × suma).** K12 0,5 %, M13 1 % (~1 900 T) ir tarpinis n50 0,5 % (~940 T) – tikriausiai brangiau nei rinkoje; gal geriau fiksuotos kainos.
4. **R6 (ESO) poveikis** modeliuotas kaip +20–40 kal. d. prieš galutinį etapą ir generatorius 300–600 T – patvirtinti.
5. **Laikinas stogas** mažina R1 tik stogo / karkaso etapuose (K03, M05), ne aplinkos darbams – tyrimo lentelėje to nebuvo.
6. **Lietuvos statybos kainų indeksas** (VDA) – dreifas 0,3 %/mėn. paimtas iš kaimynų indeksų.

## Papildymai (2 etapas)

- **Greitai džiūstantis išlyginamasis sluoksnis** – nauja priemonė (`quickscreed`, numatytai išjungta): džiūvimas ≤ 14 d. nepriklausomai nuo storio, kaina 5 T/m² (prielaida, `TODO-patikrinti`). Numatytasis storis – 5 cm. „Šeimos namui“ (129 m²): 42 → 14 d., pabaiga vid. 23–26 kal. d. anksčiau, +644 T; niekada ne vėliau (12 mėn. × 2 sistemos).
- **Excel „Etapai“** (`app/js/xlsx.js`) – 2 modelis: kiekvieno etapo pradžia ir pabaiga P50, pabaiga P90 (Monte Karlo 500 scenarijų su skydelio pradžios mėnesiu ir priemonėmis), etapo kaina, visos statybos P50 / P90 data ir kaina, pasirinktos priemonės. Senas modelis – tik atsarginis (kai nėra `N.SCHEDULE_DATA`). `monteCarlo(ctx, start, n, seed, { stages: true })` grąžina etapų P50 / P90.
- **M11** – `paymentShareCheck: TODO-patikrinti`.
- **EN įkėlimas** – `tests/i18n-en-ikelimas.js`: EN kalba, 3 šablonai (seimos-100, barn-90, kubas-160) × 5 skiltys, įkėlimo laikai, 0 klaidų, užstrigimo aptikimas (60 s). `app/js/i18n.js` vertėjas dabar rašo tik pasikeitusią reikšmę ir atsimena, ką įrašė (tapatūs vertimai „m²“ → „m²“ ar vertimas su raktu nebesukelia naujų mutacijų). Pastaba: anksčiau matytas EN užstrigimas dabar neatsikartoja nei su senu, nei su nauju `i18n.js`; ilgiausias „stabtelėjimas“ – pirmo šablono atidarymas (6–8 s ilga užduotis: 3D šešėliuoklių kompiliavimas ir tekstūros su swiftshader), toks pat ir LT kalba – todėl testas spaudžia per DOM ir laukia iki 60 s.

Testai po papildymų: `tests/simuliacija.js` 38/38, `tests/i18n-en-ikelimas.js` 6/6.

## Audito pataisos (3 etapas)

- **[A] Vienas trukmės šaltinis.** Sąmatos skydelis (anksčiau „91 d. d.“), PDF viršeliai (`export.js` – KPI, pasiūlymas, santrauka, sąmatos „Iš viso“; `pdf-client.js` – kainos blokas; anksčiau „≈ 4 mėn.“), Excel ir „Statybos“ skydelis rodo tą pačią reikšmę: `N.buildForecast(p, est)` – Monte Karlo P50 (ir P90, kur telpa) pagal projekto pradžios mėnesį ir pasirinktas priemones. „Pabaiga apie“ = P50 data; deterministinis grafikas pažymėtas „tikėtinas scenarijus be netikėtumų“. Etapų eilutėse vietoje „d. d.“ – darbo valandos (darbo apimtis, ne trukmė). Pradžios mėnuo saugomas kartu su priemonėmis (`nk-simopts-<id>`).
- **[A] Prielaidos sąsajoje.** Vietoje „TODO-patikrinti“ – pilka žymė „prielaida – tikslinama“, užvedus pelę – šaltinio pastaba (be „TODO“). Duomenyse ir kode „TODO-patikrinti“ liko.
- **[B] Laukimas matomas.** Kai nė vienas etapas nevyksta, rodoma priežastis: „Laukiama leidimo…“, „Laukiama šilumos: šlapieji darbai galimi, kai dienos vidurkis ≥ +5 °C…“, „Laukiama, kol sukietės betonas / išdžius…“, „Laukiama brigados ar tiekėjo…“ ir mygtukai „Įjungti žiemos priemones“ (likęs grafikas perskaičiuojamas, padaryta lieka; orai ir įvykiai tie patys) bei „Praleisti laukimą“.
- **[B] Greitis.** Simuliacijos laikas skaičiuojamas pagal tikrą laiką (×1 – 1 darbo diena per sekundę net kai kadrai lėti; anksčiau ~3,5 s), 3D atnaujinamas ne dažniau kaip kas 250 ms.

Testas `tests/simuliacija.js` – **45/45**, tarp jų: sąmata „≈ 10,6 mėn.“ = „Statybos“ „≈ 10,6 mėn.“, pabaiga apie = P50; pilnas PDF (3 vietose), trumpas PDF ir Excel – ta pati P50; sąsajoje nėra „TODO“ (38 žymės „prielaida – tikslinama“); gruodžio pradžia – „Laukiama šilumos…“ + mygtukas; įjungus žiemos priemones pamatai prasideda 78 → 22 d. d.; ×1 – 1,00 d. d./s.
