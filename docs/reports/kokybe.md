# KOKYBĖ – automatinių elgsenos testų ataskaita

Data: 2026-12-21 · šaka `darbas/kokybe` (nuo `naktis-cedreo` 1b05361) · naršyklė Chromium (Playwright), programinis GPU SwiftShader.

Kas tai: testai patys atidaro šablonus, vaikšto po namą, lipa laiptais, keičia laukus, tempia pele, laužo planą absurdiškais pakeitimais ir lygina 3D vaizdus. Jie nieko netaiso: kiekvienas kritimas nurodo sritį, kuri turi taisyti (pagal `docs/KOMANDA.md` 2 sk.).

## Kaip paleisti

| Komanda | Trukmė | Kas |
|---|---|---|
| `node tests/kokybe/run.js` (po P prašymo – `npm run test:kokybe`) | **2 min 45 s** | visi 6 testai greitai: 5 lygiagrečiai, našumas atskirai |
| `KOKYBE_VISI=1 node tests/kokybe/run.js` | ~40 min | visi 323 šablonai, visi vedlio deriniai, 200 fuzz atvejų |
| `node tests/kokybe-<vardas>.js` | 0,5–3 min | vienas testas (vidutinė imtis) |
| `node tests/kokybe-golden.js --write` | 40 s | perrašyti auksinius vaizdus po tyčinio grafikos pakeitimo |

Paskutinė kiekvieno testo eilutė – `KOKYBE-<VARDAS>: OK n/n` arba `KRENTA n/m (P x, I y …)`. Detalės JSON – `$OUT/kokybe-*.json` (numatyta `/tmp/namas-test-out`).

## Rezultatas dabar: 1 iš 6 testų žalias

| Testas | Rezultatas | Kas krenta | Sritis |
|---|---|---|---|
| `kokybe-sablonai` | KRENTA | žr. 1 | P, I, X |
| `kokybe-vaikscioti` | KRENTA | žr. 2 | P |
| `kokybe-ribos` | KRENTA | žr. 3 | P |
| `kokybe-fuzz` | KRENTA | žr. 4 | P, K |
| `kokybe-nasumas` | KRENTA | žr. 5 | P |
| `kokybe-golden` | OK 16/16 | – (atskaitos taškas įrašytas dabar) | – |

## 1. Šablonai (visi 323: `N.TEMPLATES` 29 + `N.TplPlus.all()` 294)

<!-- VISI-SABLONAI -->

| Patikra | Rezultatas | Sritis |
|---|---|---|
| Konsolės klaidos atidarant | 0 – K4 (`groundLevels` TypeError) nebesikartoja | – |
| Konsolės įspėjimai | three.js „Scripts build/three.min.js are deprecated with r150+“ kiekvieną kartą įkeliant | P (`app/vendor`, ES moduliai) |
| Normų klaidos ir įspėjimai (K3, B1) | žr. lentelę viršuje; dažniausi `str-span`, `str-bigopen`, `width`, `area`, `escape`, `energy` | P (šablonai, `p-sablonai.js` generatorius) |
| Kambariai ir daiktai sklype | 0 pažeidimų | – |
| Baldai per sienas / prieš duris (plano geometrija) | 0 pažeidimų | – |
| **Baldai per stogą (B2)** | spintos, dušai, lovos, virtuvės spintelės iki **+193 cm** virš stogo (`vienslaitis-100` spinta) | **I** (`autofurnish.js`: baldo aukštis prieš stogą toje vietoje) |
| **Kambarys be stogo ir perdangos virš jo (L1)** | `inf-2a-0r-3m-06`: „Svetainė su valgomuoju“, 2 a. miegamasis, vonia ir kt. – spindulys aukštyn nepataiko nei į stogą, nei į perdangą | **X** (`roofgeo.js` / `c-roof.js`) |
| **Z-fighting** | kiekviename tikrintame šablone: lango palangės / rėmo horizontali plokštuma (y = 0,30 / 0,85 / 1,40 m) sutampa su sienos angos apačia ar viršumi (`openings/opening` ↔ `shell:N/wall`, iki 0,3 m² vienai angai) – mirga angos šlaitai | **P** (`parts3d/b-build.js` ~554, angų rėmai; arba A – palangė `apdaila-3d.js` 155) |

## 2. Vaikščiojimas (V1, V2, V3, J1, J2)

| Patikra | Rezultatas | Sritis |
|---|---|---|
| **Siena šalia durų nekiauri (V1)** | kiaurai **visuose** tikrintuose šablonuose: `jaukus-80` 19/19, `dviaukstis-180` 42/43 bandymų. Priežastis – `parts3d/e-view.js` `walkData()`: durų tarpas `at.L` (visos sienos ilgis), turi būti `at.o.w` (durų plotis) | **P** (`e-view.js` → perkurti `view3d.js`) |
| Pro ≥ 70 cm duris praeinama | 1 šablone (`inf-ma-0r-1m-02`) 80 cm durys 62 cm nuo sienos galo nepraeinamos abiem kryptimis | P |
| **Trečiu asmeniu veikėjas ekrane (V2)** | 312–784 kadrų, nematomas visuose šablonuose: prieškambaryje 5–6 iš 8 krypčių, WC, holas, koridorius. Didžioji dalis – V1 pasekmė (kamera pro tą pačią kiaurą sieną) | P |
| **„Spustelėk ir eik“ (V3)** | 2 a. maršrutas į gretimą kambarį baigiasi 1 a. (įkrenta į laiptų angą); `su-rusiu` – rūsyje 3,4 m nuo tikslo | P |
| Laiptai: tiesūs, L, sraigtiniai, į rūsį | aukštyn ir žemyn praeinama | – |
| **Laiptai U (`miesto-3`)** | užlipama, bet **nulipti negalima** – nuo 2 a. nėra kelio atgal (`_floorAt` / `stairProgress` U formai) | **P** |
| Veikėjas matomas lipant | tiesiuose ir U laiptuose trečio asmens kamera dalį kelio mato tik sieną | P |

Pastaba: auksiniame vaizde (`tests/kokybe/golden/*-treciu.jpg`) veikėjas stovi kiaurai valgomojo stalo – baldai nėra kliūtis (V4, P).

## 3. Ribos (K1, K2, P1, P3)

| Patikra | Rezultatas | Sritis |
|---|---|---|
| **Laukas „Plotis, m“ = 45 / 60, „Ilgis, m“ = 200, X = −50 m** | priimta, koridorius už sklypo (K1 tebėra; apsaugos – tik „švelnus“ pranešimas su „Pataisyti“) | **P** (`core/apsaugos.js`: sklypo ribą daryti draudimu) |
| **Tempimas pele** (kambarys, viršūnė) | už sklypo ribos | **P** (`plan2d.js`) |
| **Atstumai iki ribų (K2)** | išstūmus tik rytinį šoną – visi 4 atstumai „−9 m“. Priežastis `app/js/norms.js` `siteReg()` ~735: `G.inPoly(vo, site) ? 0 : -1e6` pridedamas **kiekvienai** kraštinei – turi būti tik tai, už kurios viršūnė | **P** (`norms.js`) |
| **Greitas namas (P1)** | 16 / 30 iš 16 / 30 derinių – su normų įspėjimais (`width`, `str-span`, `area`, `energy`, `light`, `str-bigopen`, `escape`, `stairspiral`); be lūžimų, visi sklype | **P** (`p-sablonai.js` vedlys) |
| Plotas pakeistas > 15 % be paaiškinimo | be rūsių – 0 (r.note yra) | – |

## 4. Durni dizainai (fuzz, sėkla 33)

Programa **nelūžo** nė karto ir NaN neatsirado. Bet absurdus **priima ir įkainoja**:

| Atvejis | Priimta | Pranešimas | Kaina pasikeitė | Sritis |
|---|---|---|---|---|
| Kambarys ant kambario (A1) | taip | taip („Pataisyti“) | 184 913 → 199 480 € | P |
| 45 × 2,4 m holas (P2) | taip | taip (už sklypo) | 345 215 → 473 947 € | P |
| 219 m² kambarys | sumažinta iki 150 m² | taip | 345 215 → 457 401 € | – (riba veikia) |
| Kambarys ore 2 a. be atramos | taip | taip („kabo ore“) | pasikeitė | P |
| Rūsys be laiptų (A6) | taip | **ne** | 345 215 → 373 472 € | P |
| Laiptai į niekur (A7) | taip | **ne** | 212 132 → 217 290 € | P |
| Visas rūsys – slaptas kambarys (A4) | taip (sumažintas iki 150 m², bet liko slaptas) | tik apie plotą | 212 132 → 315 961 € | P (`ui-slaptas.js`) |
| Nuovaža per rūsio sieną be vartų (A5) | taip | **ne** | 358 134 → 372 453 € | P (`nuovaza.js`) |
| Langas ant lango (A3) | taip | **ne** | 212 132 → 212 690 € | P / A (`opening-sched.js`) |
| Sofa per sieną (A9) | taip | **ne** | 184 913 → 185 468 € | I (`furncheck.js`) |
| Kambarys už sklypo | taip | taip | 345 215 → 368 550 € | P |
| Susikertantis kambarys | atmesta (ištiesinta tyliai) | **ne** | – | P |
| Lubos 40 cm / 15 m | atmesta (grąžinta tyliai) | **ne** | – | P |
| 5 m durys 3 m sienoje | taip | **ne** | 184 913 → 183 963 € | P |

**→ K:** kol projektas turi neišspręstą „neįmanomą“ klaidą, kainos juostelė ir sąmata turi nerodyti sumos (pvz. „Kaina – pataisius klaidas“). Dabar įkainojami visi priimti absurdai.

## 5. Našumas

Konteineryje GPU programinis (SwiftShader), todėl **FPS ribos (≥ 60 vidutiniame, ≥ 30 silpname) čia nepatikrintos** – testas jas tikrina automatiškai, kai paleidžiamas kompiuteryje su tikru GPU (arba `KOKYBE_FPS_GRIEZTAI=1`). Čia krenta tai, kas nuo GPU nepriklauso:

| Matas | jaukus-80 | dviaukstis-180 | vila-220 | Riba | Sritis |
|---|---|---|---|---|---|
| Draw calls | 263–288 | 443–525 | 478–589 | ≤ 800 | OK |
| Trikampiai | 97–103 k | 174–184 k | 185–205 k | ≤ 1,5 M | OK |
| JS atmintis | 242–257 MB | | | ≤ 400 MB | OK |
| CPU dalis (render p95), vidutinis | 7–18 ms | 5–12 ms | 5–9 ms | ≤ 8 ms | **P** – ribinė |
| CPU dalis, silpnas ×4 | 14–24 ms | 23–77 ms | 25–35 ms | ≤ 16 ms | **P** – viršija 2× |
| **Nutekėjimas** | tas pats 4 šablonų ratas 3 kartus: geometrijų 944 → 1008 → 1073 (+~64 kas ratą), tekstūrų 111 → 114 | | | neturi augti | **P** (3D branduolys: `dispose` keičiant projektą) |
| FPS (SwiftShader, tik informacija) | 2–7 | | | | – |

Kokybės lygiai: yra tik „įprasta“ ir „aukšta“ (`setHighQuality`). **→ P:** „silpno kompiuterio“ lygio (be šešėlių, mažesnė raiška) ir automatinio parinkimo nėra (kritika R2) – testas paruoštas trims lygiams, kai jie atsiras.

## 6. Auksiniai vaizdai

3 šablonai (`jaukus-80`, `dviaukstis-180`, `klasika-mansarda`) × 5 kampai (iš viršaus, pietryčiai, šiaurės vakarai, pirmu ir trečiu asmeniu), 480 px JPEG (`tests/kokybe/golden/`, 456 KB). Laikas fiksuotas 2026-06-21 12:00. Krenta, jei skiriasi > 4 % taškų arba vidutinis skirtumas > 6; nesutapus – skirtumo vaizdas `$OUT/kokybe-golden-*-diff.png`. Tyčinis grafikos pakeitimas – `--write` ir eilutė šiame faile.

## Ko testai dar netikrina

- Tikro FPS su GPU (reikia paleisti kompiuteryje, ne konteineryje).
- Telefono / planšetės išdėstymo (D1, D2) ir kitų naršyklių.
- Laiptų matomumo iš viršaus (J1 – „pakopų nesimato pro angą“) – reikia vaizdo analizės, ne geometrijos.
- Kambarių aukštų iki 3 + 2 rūsių šablonų pakopinio lipimo per visus aukštus (tikrinama po vieną aukšto porą).
