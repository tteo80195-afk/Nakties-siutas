# Kada produktas baigtas

**Produktas galutinis, kai visi žalia.**

**Paskutiniai greiti vartai: naktis-cedreo 77198bd (tarpinė 3d2f / a5866d4, 20:16 UTC)** – naujai paraudusių žalių eilučių nėra (32 / 42 žalia); 21 žalia ir su P pataisa (Žemoje viduje šešėliai / šviestuvai). Auksiniai vaizdai peržiūrėti ir perrašyti (12; 3 žinomai blogi – figūra baldų vietoje – palikti), po perrašymo 13 / 16 (krenta tik žinomai blogi) du kartus iš eilės. Lentelė – `docs/reports/vartai.md`.

**Galutinis pilnas paleidimas: naktis-cedreo 1687c5b (Suliejimas 13:47), 13:54–14:26 UTC** (`KOKYBE_VISI=1 node tests/kokybe/vartai.js`). Verdiktas 14:30: **naujai paraudusių žalių eilučių nėra** (vartų „PARAUDO 5, 16“ – susiejimo artefaktai: 5 – nauja pradžios vietos patikra, 16 – naujas (C) matas, ne regresijos). Perleista po 14:26 (riba 45 min): 2a, 5a, 6, 7a, 8, 10 – įrašyta; 7 (fuzz 500) – įrašyta. Pilnas paleidimas 1687c5b baigtas visoms eilutėms – fuzz 500, visi šablonai, pasiekiamumas, ribos nutraukti ties 20 min riba; perleidžiama (riba 45 min), įrašysiu. Vėlesni P suliejimai (ce4df83…) – greiti vartai.

Pildo KOKYBĖ (Q) po kiekvieno P suliejimo, tik iš to paleidimo rezultatų (testai `tests/kokybe-*.js`, ataskaita `docs/reports/kokybe.md`). Būsena: ✅ žalia · ❌ raudona · ⚠️ mano testas žalias, bet kritikas mato klaidų · ⏳ laukia (testas dar vyksta) · ➖ nepatikrinta.

| # | Kriterijus | Riba | Dabar | Būsena | Commit | Data | Testas |
|---|---|---|---|---|---|---|---|
| 1 | Kiaurai sienas su durimis (V1) | 0 % | **0,9 %** (25 / 2908 bandymų, 20 / 108 šablonų; ab04 – visuose) | ❌ | 2276bd5 | 2026-12-21 | `kokybe-vaikscioti` (1, kas 3-ias šablonas) |
| 2 | Slaptos durys teisingoje vietoje (N1) | 100 % | **0 klaidų** (VISI); kritikas: 0 / 4671 | ✅ | 1687c5b | 2026-12-21 | `kokybe-kritika31` (N1) |
| 2a | Pro atidarytas slaptas duris įeinama (N2) | 100 % | atidarius įeinama **271 / 290 (93 %)**; uždarius nepraeinama **0 / 290** ✅; N1 durys teisingoje vietoje 290 / 290 ✅ | ❌ | 1687c5b | 2026-12-21 | `kokybe-pasiekiamumas` (2, VISI) |
| 3 | Trečiu asmeniu veikėjas nematomas (V2 / N4) | 0 % padėčių | **0 / 312** ✅ (2 paleidimai iš eilės). Svyravimas 0–1,6 % buvo testo nestabilumas: kamera atsitraukia pamažu, o testas kiekvienai krypčiai kvietė `_applyWalkCam` vieną kartą – dabar 40 kartų (kamera nusistovi) | ✅ | 02410a5 | 2026-12-21 | `kokybe-vaikscioti` (3) |
| 4 | „Spustelėk ir eik“ nesėkmės (V3) | 0 | greita imtis: maršrutai **0** ✅ (d5ffaa8 – 1 / 47 dviaukstis-180, pataisyta), pro duris 0 | ✅ | ff7d048 | 2026-12-21 | `kokybe-vaikscioti` (2, 5) |
| 5 | Kiaurai baldų / laiptų šonų / tvorų | 0 % | baldai **0 / 2735**, laiptų anga **0 / 85**, tvora **0 / 468** ✅ (52 šablonai); atskirai: trečiu asmeniu pradžia baldo viduje 1 / 52 | ✅ | 1687c5b | 2026-12-21 | `kokybe-kliutys` (VISI) |
| 5a | Kiekvienas kambarys pasiekiamas pėsčiomis nuo įėjimo (su baldais) | 0 nepasiekiamų | **893 / 4381 (20,4 %)**, 138 / 311 šablonų: dėl baldo **40** (I); ne dėl baldo 853 – **ištisas aukštas nepasiekiamas 692** (laiptai; tikėtina sraigtinių laiptų klaida, eil. 9), atskiras kambarys (sienos / durys / angos) **161** (P); kritikas: 4,1 % (180 / 4381) – kitas metodas (mano – tikra žaidimo fizika) | ❌ | 1687c5b | 2026-12-21 | `kokybe-pasiekiamumas` (VISI) |
| 6 | Visi šablonai: konsolės klaidos / įspėjimai / baldai per stogą | 0 / 0 / 0 | greita imtis: klaidų 0, įspėjimų atidarant 0 ✅; **įkeliant – three.js „deprecated“** ❌; baldai per stogą 0 ✅; baldai per sienas 2 / 16 | ❌ | 02410a5 | 2026-12-21 | `kokybe-sablonai` |
| 7a | Greitas namas be normų įspėjimų (P1) | 0 | greita imtis: **0** ✅ | ✅ | a80f476 | 2026-12-21 | `kokybe-ribos` (C) |
| 7 | Durni dizainai (fuzz ≥ 500): atmesti su paaiškinimu, 0 € įkainota | 100 % / 0 | 500 atvejų, 23 tipai: **15 senų tipų – 0 blogų** ✅; nauji kritiko tipai priimami: trikampis be stogo 24 / 24 (įkainota ~85 000 €), karnizas 6 m 21 / 21, perdanga 0 cm 20 / 20, 3 lovos vienoje vietoje 24 / 24, lova pievoje 21 / 21, garažas su vartais 2 a. 17 / 24, rūsio langas po žeme 21 / 21; automobilis miegamajame – atmestas ✅. Iš viso priimta **148 / 500**, be paaiškinimo 89, įkainota 110 | ❌ | 1687c5b | 2026-12-21 | `kokybe-fuzz 33 500` |
| 8 | Siena už sklypo | 0 | laukai, tempimas, K2 ✅; šablonai 0 / 311 ✅ | ✅ | 1687c5b | 2026-12-21 | `kokybe-ribos`, `kokybe-sablonai` (c) |
| 9 | Visi laiptų tipai: matomi iš viršaus ir 0 įstrigimų | 0 | tiesūs, L, U, į rūsį ✅; **sraigtiniai – neužlipami** (įstringama 1,98 m) ❌; lipant tiesiais trečiu asmeniu figūra matoma 5 / 6 | ❌ | 1687c5b | 2026-12-21 | `kokybe-vaikscioti` (4) |
| 10 | Z-fighting detektorius | 0 plokštumų | **103 / 104** tikrintų šablonų: gatvės šiukšliadėžės ↔ gatvė (`ground/det-bin` ↔ `ground/gl-street`), bordiūras ↔ zona (`ground/det-kerb`) → GRAFIKA LAUKAS | ❌ | 1687c5b | 2026-12-21 | `kokybe-sablonai` (g, VISI) |
| 10a | Kolonos nestovi ant baldų / durų angose | 0 | per baldus **10 / 136**, durų angose **14 / 136** | ❌ | a80f476 | 2026-12-21 | `kokybe-kolonos` |
| 10b | Kolonos nestovi laiptuose | 0 | **0** ✅ | ✅ | 1687c5b | 2026-12-21 | `kokybe-kolonos` (1a) |
| 11 | FPS ≥ 60 vidutiniame, ≥ 30 silpname (tikras GPU) | ≥ 60 / ≥ 30 | **nepatikrinta – savininko langas neatidarytas** (konteineryje tik programinis GPU; `node tests/kokybe-nasumas.js` su tikru GPU tikrina automatiškai) | ➖ | – | – | `kokybe-nasumas` |
| 12 | Telefonas 390 px: skydeliai nedengia 3D | ≥ 60 % 3D matoma | OK 7 / 7 | ✅ | 1687c5b | 2026-12-21 | `kokybe-telefonas` |
| 13 | Etalonai 10 / 10 išlieka ≥ 95 % / ≥ 90 % | 10 / 10 | **10 / 10** (OK 40 / 40) | ✅ | 1687c5b | 2026-12-21 | `tests/p-etalonai-10.js` (P) |
| 14 | Grafika: vidaus šešėliai / figūra su rankomis ir kojomis / ėjimo ir lipimo animacija / žolė ne vienspalvė | taip ×4 | šešėliai viduje – silpni (po stalu matyti); figūra su rankomis ir kojomis – **taip**; animacija – nepatikrinta kadru; žolė – **ne** (vienspalvė su kuokštais) | ❌ | 2276bd5 | 2026-12-21 | `docs/reports/kadrai/2026-12-21-2276bd5-po/` |
| 15 | Namas su slaptu kambariu nuo nulio iš pirmo karto; kelionės žingsniai ≥ 8 / 10 | taip / ≥ 8 | kritikas 31: kelionės balų vidurkis **5,7 / 10**; žemiausi – vaizdai ir vaikščiojimas 4, planas 5, 3D su 2D langeliu 5, statybos sprendimai 5; aukščiausi – pradžia 7, kaina ir laikas 7 | ❌ | e8615a5 | 2026-12-21 | kritikas (koordinatorius) |
| 16 | Variantų katalogas programoje: Langas / Durys / Laiptai / Grindys / Virtuvė / Vonia ≥ 10 skirtingų gaminių, pasirinkus keičiasi 3D ir kaina | 6 / 6 | **6 / 6** ✅ (44–48 skirtingi vaizdai, kaina ir 3D keičiasi) | ✅ | 1687c5b | 2026-12-21 | `kokybe-variantai` (A, B) |
| 17 | Ėjimas: animacijos (stovėti / eiti / bėgti / lipti), inercija, pėdos ant pakopų | taip / 0,15–0,3 s / ±4 cm | animacija ✅, inercija ✅, pėdos ✅ | ✅ | 1687c5b | 2026-12-21 | `kokybe-sprintas` (E1–E3) |
| 18 | Kamera: figūra ekrane, kolizija su sienomis, ankštai, tolydumas | 0 | kamera sienoje 0 ✅, persijungimai 1 ↔ 3 ≤ 4 / min ✅; **šuolių > 50 cm 2 / 3661** ❌ | ❌ | a80f476 | 2026-12-21 | `kokybe-sprintas` (K1–K3) |
| 19 | E atidaro tas duris, į kurias žiūri | 100 % | **24 / 26** (nepavyksta: 2 a. `int-groove` 80 cm) | ❌ | d5ffaa8 | 2026-12-21 | `kokybe-sprintas` (D1) |
| 20 | Garsas: žingsniai pagal dangą, garsumo jungiklis | taip | ✅ | ✅ | 1687c5b | 2026-12-21 | `kokybe-sprintas` (S1, S2) |
| 21 | Grafika vidus: šešėliai nuo saulės pro langą (kontrastas kadre), vakaras su šviestuvais | ≥ 1,6 / šviečia | „Vidutinė“: saulės dėmės ≥ 1,6 ✅, vakaras ✅ (šviečia ≥ 1); „Žema“ – be šešėlių ir taškinių šviesų (GL-8, savininko FPS reikalavimas) | ✅ | ff7d048 | 2026-12-21 | `kokybe-sprintas` (G1, G2) |
| 22 | Namas matomas 3D „Iš viršaus“ ir „Išorė“ | ≥ 4 % / ≥ 15 % kadro, ne rūke | ✅ | ✅ | 1687c5b | 2026-12-21 | `kokybe-namas-matomas` |
| 23 | „Rinktis iš katalogo“ langas uždarius (×, Esc, pasirinkus) nebeblokuoja ekrano | 0 | 6 / 6 ir be „Fable“ CSS 6 / 6 ✅ | ✅ | 1687c5b | 2026-12-21 | `kokybe-katalogas-dialogas` |
| 24 | Šablonai: rodomi visi 323, kiekvienam deriniui ≥ 5 | 323 / 0 | **rodoma 311 iš 323, paslėpta 12** (tarp jų sraigtinių laiptų `inf-ma-0r-1m-02`); derinių aukštai {1, 2, 3} × rūsiai {0–2} × miegamieji {≤ 2, 3, 4, 5+} su < 5 šablonų: **19 iš 36** (koordinatoriaus apibrėžimu – 9 iš 36) | ❌ | 1687c5b | 2026-12-21 | `kokybe-sablonu-galerija` |
| 25 | Architektūra (18 + 2 iš Aruodo: L / U laiptai su pasukamomis pakopomis, sublokuotas namas) | 20 / 20 | programoje **20 iš 20**, kuriama plane + 3D + kaina **20 iš 20** (split-level, apvalios sienos, kolonos / arkos, mansardos nuolydžiai – yra) | ✅ | ff7d048 | 2026-12-21 | `kokybe-architektura` |
| 26 | Variantai: kategorijų su ≥ 10 tikrų skirtingų (iš visų) | visos | **visos** ✅ | ✅ | f177fb0 | 2026-12-21 | `kokybe-variantai` (C) |
| 27 | VISKAS NAMUOSE: kiek eilučių „yra“ iš visų (docs/VISKAS-NAMUOSE.md, FABLE) | visos „yra“ | **461 iš 521** (88,5 %); „iš dalies“ 38, „nėra“ 22 (buvo 100 / 123 ant 1687c5b) | ❌ | 0c2fa10 | 2026-12-21 | `docs/VISKAS-NAMUOSE.md` (`node tests/fable-viskas.js`) |
| 30 | Grafikos balas (savininko galerija, 8 kadrai 1600 × 900; riba 8 / 10 kiekvienam) + automatiniai matai | ≥ 8 / 10; matai nekrinta | balas – **vertina kritikas** (kadrai `docs/reports/galerija/`); matai a5866d4: vienspalvių blokų dalis – lauke-diena 8 %, lauke-vakaras 27 %, kiemas-baseinas-trinkeles 12 %, epoksidines-grindys 51 %, svetaine-diena 53 %, svetaine-vakaras 49 %, vonia 42 %, virtuve 50 %; lubos baltos ✅: RGB [195, 192, 188] (baltumas 0.97, riba ≥ 0,9); AO kampuose yra ✅ (sienos ir lubų sandūra 0.78, riba < 0,93); augalai: 29 vnt., trikampių vid. 2470 / max 17488, lapų kortelių 40 | ❌ | a5866d4 | 2026-12-21 | `node tests/kokybe/galerija.js` |
| 31 | Lauko baseinas: vanduo permatomas su gyliu, begalybės kraštas su lataku, aikštelė aplink, figūra neina vandeniu, kaina keičiasi; kritiko balas ≥ 8 / 10 | visi + ≥ 8 | `sk-baseinas` („Begalybės kraštas, žydras“) ff7d048: **gylis 0,33 m** ❌ (≥ 0,9; spindulys: paviršius −0,07, dugnas −0,40 m); **vanduo nepermatomas** ❌ – INTERJERO LOD (`d-furn.js`, 17b42744) iš lauko sujungia modelį į vieną tinklą be permatomų dalių (MeshStandard, opacity 1); begalybės kraštas ✅, figūra neina vandeniu ✅, kaina ✅; aikštelės plotis – neišmatuojamas (vienas tinklas) | ❌ | ff7d048 | 2026-12-21 | `kokybe-baseinas-epoksidas` (P) |
| 32 | Epoksidinės grindys: atspindžiai „Aukštoje“, dribsniai nemirga, kaina m²; kritiko balas ≥ 8 / 10 | visi + ≥ 8 | **FABLE `fb-grindys-epoksidas-dribsniai-1`, lygis „high“**: atspindžiai ✅ (MeshPhysical, clearcoat 0,8, GV zondas), nemirga ✅ (0), kaina m² ✅. Senas `fl-epoxy-grey` – matinis (šiurkštumas 1, be clearcoat) ❌. Ankstesnis matas (a80f476) buvo neteisingas: testas naudojo seną epoksidą ir `setHighQuality` vietoj grafikos lygio „high“; balas – kritikas | ✅ | 02410a5 | 2026-12-21 | `kokybe-baseinas-epoksidas` (E1–E3) |
| 33 | Orai ir paros laikas: giedra / apsiniaukę / lietus / sniegas / saulėlydis – kadrai skiriasi ir atitinka; kvietimų biudžetas „Aukšta“ ≤ +25; „Žema“ pigiai (be dalelių, ≤ +3) | visi | 5 / 5 būsenų veikia, be klaidų ✅ (Δ nuo giedros: apsiniaukę 24, lietus 30, sniegas 65, saulėlydis 44; saulė 1–8°); „Aukšta“: lietus +5, sniegas −4 kvietimų, krituliai – 1 objektas ✅; **„Žema“: lietus +6 kvietimų** ❌ (6 × `gl-dangos` – šlapių dangų perdangos, nors GL-9 aprašas „Žema – be perdangų“), krituliai 0 ✅; grąžinus giedrą – kaip pradžioje ✅ | ❌ | ff7d048 | 2026-12-21 | `kokybe-orai-eiga` (W1–W5) |

### Aruodo radiniai (kritikas 31, 1687c5b3) – „Kas taiso“

| # | Kriterijus | Riba | Dabar | Būsena | Kas taiso | Data | Testas |
|---|---|---|---|---|---|---|---|
| A | **KRITINĖ**: fasado plotas ≤ perimetras × aukštis | 0 | šablonuose ✅ 12 / 12 mansardinių (zonos ir sąmata); **kritiko 6 namo 2 a. fasadas 1 670 m² / 110 240 €** (rankinis) – apsaugos dar nėra | ❌ | FABLE-B | 2026-12-21 | `kokybe-aruodas` (A) |
| B | Priestato stogas nekyla virš kraigo | 0 | šablonuose ✅ (1 su keliais stogais imtyje); kritiko atvejis – rankinis | ❌ | FABLE-B | 2026-12-21 | `kokybe-aruodas` (B) |
| C | Garažo vartai iki žemės | ±5 cm | **12 / 12** – vartai +45 cm, grindys +46 cm (eil. 28) | ❌ | FABLE-B | 2026-12-21 | `kokybe-garazas` |
| D | Pakeitus vonios plotą gretimas kambarys nesideformuoja | 0 | ✅ 4 / 4 šablonai (plotis +0,5 m – kaimynai lieka stačiakampiai); kritiko atvejis – rankinis | ❌ | FABLE-B | 2026-12-21 | `kokybe-aruodas` (D) |
| E | Ištrynus kambarį nelieka baldų / šviestuvų | 0 | ✅ 4 / 4 | ✅ | FABLE-B | 2026-12-21 | `kokybe-aruodas` (E) |
| F | Kraigo kryptis (pasirenkama / teisinga) | taip | testo dar nėra | ➖ | IŠORĖ | 2026-12-21 | – |
| G | Laiptai su pasukamomis pakopomis | yra | **nėra** (eil. 25) | ❌ | P | 2026-12-21 | `kokybe-architektura` |
| H | Arkinis langas ir vitrinos > 4 m | yra | **yra** ✅: arka įjungiama lange (`o.arch`), langų plotis iki 600 cm (`N.WIN_MAX`) | ✅ | FABLE-B | 2026-12-21 | `kokybe-aruodas` (V) |
| I | Namo įkasimas į šlaitą | yra | testo dar nėra | ➖ | FABLE-B | 2026-12-21 | – |

## Statybininko versija

Savininkas 2026-12-21: „Padaryk ir statybininko versiją.“ STATYBININKAS (`darbas/statybininkas`) daro 1 ir 4, KAINOS – 5. Testas `tests/kokybe-statybininkas.js` (vartuose).

| # | Kriterijus | Riba | Dabar | Būsena | Commit | Data | Testas |
|---|---|---|---|---|---|---|---|
| SV | Perjungus Paprasta ↔ Statybininkams projektas ir kaina tie patys, niekas nepametama; paprastoje statybininko dalykų nesimato | taip | projektas nepakinta ✅, kaina ta pati ✅ („Planas“ ir „Sąmata“), paprastoje matomų `.builder-only` – 0 ✅ | ✅ | 1687c5b | 2026-12-21 | `kokybe-statybininkas` (V) |
| S1 | Konstrukcijų sluoksniai ir U vertės (sienos, perdangos, stogas, grindys ant grunto, pamatai), 3D pjūvis | yra | **iš dalies**: sienų sluoksniai (`D.walls[].layers`) ir 3D pjūvis (`N.PerspSection`) yra; U vertės elementams D duomenyse nerandamos; perdangų, stogo, grindų ant grunto, pamatų sluoksnių – nėra | ❌ | 1687c5b | 2026-12-21 | `kokybe-statybininkas` (S1) → STATYBININKAS |
| S2 | Laikantys elementai (sijos, sąramos, kolonos, tarpatramiai, „reikia konstruktoriaus“) | yra | **yra** (sijos ir kolonos `STRUCT_RULES`, tarpatramiai `D.slabs`, „konstruktoriui“ normose) | ✅ | 1687c5b | 2026-12-21 | `kokybe-statybininkas` (S2) |
| S3 | Inžinerija plane ir 3D (šildymas, vėdinimas, vanduo / nuotekos, elektra) | yra | **yra** (`N.Eng`, daiktai, 3D `mep`) | ✅ | 1687c5b | 2026-12-21 | `kokybe-statybininkas` (S3) |
| S4 | Energinė klasė A+ / A++ | yra | **yra**: dviaukstis-180 – A++ | ✅ | 1687c5b | 2026-12-21 | `kokybe-statybininkas` (S4) → STATYBININKAS |
| S5 | Kiekiai, darbo valandos, Ganto grafikas, pirkimai, savikaina | yra | **yra** (`D.takeoff`, `D.cost.hours`, `N.Schedule`, `N.Orders`, savikaina) | ✅ | 1687c5b | 2026-12-21 | `kokybe-statybininkas` (S5) → K |
| S6 | STR normos su formulėmis | yra | **iš dalies**: normų radiniai yra, bet patikrinimo išvestyje formulių nėra (formulės tik po „Kodėl?“ – automatiškai nerandamos) | ❌ | 1687c5b | 2026-12-21 | `kokybe-statybininkas` (S6) |
| S7 | Dokumentai su konstrukcijų ir inžinerijos lapais | yra | **iš dalies**: brėžiniai, PDF, pjūviai / konstrukcijos yra; inžinerijos lapų `N.Drawings` sąraše nerasta | ❌ | 1687c5b | 2026-12-21 | `kokybe-statybininkas` (S7) |
| S8 | Statybos eiga 3D (Statybininko 8 ratas): etapai, namas auga, stogas vėliau, atliktų darbų vertė, uždarius – kaip buvo | yra | **yra** ✅: 13 etapų, 349 d., 362 189 €; kadras artėja prie baigto (Δ 8,8 → 9,6 → 6,3 → 1,1 → 0); stogas 0 → 18 tinklų; vertė 0 → 15 → 127 → 295 → 362 tūkst. € = viso; uždarius namas toks pat (Δ 0,4). Pastaba → STATYB: eiga priartina kamerą (76 → 33 m) ir uždarius negrąžina | ✅ | ff7d048 | 2026-12-21 | `kokybe-orai-eiga` (S8a–e) |
| 28 | Garažo grindys žemės lygyje, vartai iki žemės (visi šablonai su garažu) | ±5 cm | **12 / 12 ✅** | ✅ | f177fb0 | 2026-12-21 | `kokybe-garazas` |
| 29 | Aruodo namų atitikimas | ≥ 90–95 % | kritikas 31: 2 namas **88 %**, 3 – **78 %**, 4 – **83 %**, 5 – **80 %** | ❌ | – | 2026-12-21 | kritikas / koordinatorius |
