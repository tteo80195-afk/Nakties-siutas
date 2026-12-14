# Tikslumas – kiekiai, plotai, kainos, normos, konstrukcijos, energija

Rašo „Tikslumo darbininkas“ (antra Code sesija), šaka `tikslumas` (iš `naktis-cedreo`). Pagrindinis darbininkas šią šaką sulies.
Principas: kiekvienas skaičius įrodomas nepriklausomu rankiniu skaičiavimu arba invariantu; nukrypimas > 1 % – klaida;
kiekvienam radiniui – regresijos testas.

## Būsena (atnaujinama)

| Sritis | Testas | Būsena |
|---|---|---|
| 1. Rankiniai etalonai (6 projektai) | `tests/etalonai.js`, `tests/etalonai/*.js`, `tests/golden/projects/*.json` | **6/6 projektų**, 297 patikros: 217 sutampa, 80 žinomų radinių (taisoma), 0 naujų nukrypimų; įtraukta į `tests/check.sh` |
| 2. Invariantai (viena kaina, vienas plotas, kiekiai = sąmata, be kainos, 3 būsenos) | `tests/tikslumas-invariantai.js` | vyksta |
| 3. Radiniai T42–T76 (patvirtinti) | `tests/tikslumas-samata.js` (21/21), `tests/tikslumas-konstrukcijos.js`, `tests/tikslumas-stogai.js` | T47 (sąramos), T48, T50, T52, T54, T71 ištaisyti; konstrukcijos ir stogai – vyksta |
| 4. Konstrukcijų tikslumas | `tests/tikslumas-konstrukcijos.js` | vyksta |
| 5. Vienetai ir apvalinimas | `tests/tikslumas-vienetai.js`, `docs/reports/tikslumas-vienetai.md` | vyksta |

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
- **Radinių numeracija:** T42–T76 – kainų pokalbio sąrašas; TK-1xx/2xx – rankiniai etalonai, TK-3xx – invariantai, TK-4xx – vienetai ir apvalinimas.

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

### Atviri (rankiniai etalonai) – taisoma

| ID | Projektas: dydis | Rankinis | Programa | Nukrypimas | Priežastis |
|---|---|---:|---:|---:|---|
| TK-101 | visi: pertvaros / laikančios vidinės sienos | 52,58 m² | 56,3 m² | +6…+8 % | ilgis ašimis, su dalimi kitos sienos storyje; turi būti laisvas ilgis |
| TK-102 | visi: fasadas, cokolis, rūsio hidroizoliacija | 122,02 m² | 117,4 m² | −3,5…−5 % | ašių perimetras, turi būti išorinio paviršiaus |
| TK-103 / TK-255 | visi: dažymas, plytelės, grindjuostės | 173,7 m² | 185,2 m² | +6…+18 % | ašių perimetras, turi būti grynojo kontūro; grindjuostėms neatimamos durys |
| TK-104 | l-istriza: stogo U·A energijoje | 9,02 W/K | 8,57 W/K | −5 % | coverRects numeta įstrižą langelį |
| TK-105 | l-istriza: stogo plotas | 140,81 m² | 146,2 m² | +3,8 % | įstrižas kontūras aproksimuojamas stačiakampiais (T61/T72 šeima) |
| TK-106 | l-istriza: betonas žiniaraštyje | 29,15 m³ | 17,53 m³ | −40 % | norma 0,36 m³/m prieštarauja pamato skerspjūviui 0,69 m³/m |
| TK-107 | l-istriza: pamatų modelio betonas | 29,15 m³ | 34,22 m³ | +17 % | padas skaičiuojamas du kartus |
| TK-108 | du-aukstai-poslinkis: patalpos prie 25 cm laikančios sienos | 37,455 m² | 37,884 m² | +1,1…+1,8 % | grynasis kontūras atima pusę `intWall`, ne tikro storio |
| TK-109 | du-aukstai-poslinkis: plokščias stogas virš 1 a. dalies | 29,6 m² | 28,0 m² | −5,4 % | ašimis, turi būti išoriniais matmenimis |
| TK-110 | rusys: juostiniai pamatai | 18,0 m | 40,0 m | +122 % | skaičiuojami ir virš rūsio sienų (dvigubai); dalis be rūsio be gilinimo |
| TK-111 | rusys: rūsio iškasa | 198,91 m³ | 179,2 m³ | −9,9 % | ašių plotas, turi būti bent išorinis kontūras |
| TK-112 | rusys: grindų U·A / pamatų Ψ·l | 5,21 / 4,20 W/K | 8,69 / 2,40 W/K | Henv +3,1 %, Kers −1,3 % | dalis be rūsio – „virš lauko“, turi būti ant grunto; trūksta Ψ |
| TK-251 | mansarda, l-virtuve: išorinių sienų mūras su frontonais | 139,72 m² | 108,8 m² | −18…−22 % | frontonai fasade yra, mūre – ne (sisteminis visiems šlaitiniams stogams) |
| TK-252 | mansarda: pastogės pertvaros | 40,46 m² | 45 m² | +11 % | visu aukščiu, ne iki nuožulnių lubų |
| TK-253 | mansarda: nuožulnios lubos | 32,45 m² | 32,8 m² | +1,1 % | santykis ašių daugiakampiu |
| TK-254 | mansarda: lubos su laiptų anga | 16,31 / 40,02 m² | 12,3 / 43,6 m² | −25 / +9 % | anga atimama iš viršutinio kambario lubų, ne iš ten, kur ji yra |
| TK-256 | mansarda: pastogės stogo gaubtas | 90,24 m² | 110,95 m² | +23 % (Henv +3,8 %) | visas planas / cos α, sąvaros ignoruojamos |
| TK-257 | mansarda: šildomas plotas Ap | 130,75 m² | 138,24 m² | +5,7 % | Ap su < 1,6 m dalimis (interpretacija – tikrinama pagal STR) |
| TK-258 | l-virtuve: salos 90 cm spintelė | 154 € | 475 € | +208 % (virtuvė +4,7 %) | kitchen.js KAT kodai '068'–'071' susiduria su kitomis KAT-VIR prekėmis |
| TK-260 | sklypas: likusi veja | 556,64 m² | 564 m² | +1,3 % | atimamas plotas iki ašių, ne užstatymo |
| TK-261 | sklypas: iškasa šlaite | 14,74 m³ | 17,93 m³ | +21,6 % | 50 cm tinklelis nesuderintas su kraštais |
| TK-262 | sklypas: iškasa po namu (PAM-04) | 64,53 m³ | 17,9 m³ | −72 % | su juostiniais pamatais žemė virš grindų pagrindo nenukasama (interpretacija) |
| TK-263 | sklypas: atraminių sienelių ilgis | 22,6 m | 23,2 m | +2,7 % | slenkstis tikrinamas atkarpos galuose |
| TK-264 | sklypas: baseino tipas | betoninis | kompozitinis (BAS-01) | – | V2-E8 aplinkoje `cfg.type` nebeturi įtakos (core/site.js) |

Taip pat etalonai patvirtino žinomus T47, T48 ir T65 (laiptų anga ir sienos storis pagal kraštinės vidurio tašką).
Sutampa (≤ 1 %): STR plotų formulės ir < 1,6 m dalis, išorinės sienos ašimis, langai ir durys (kiekiai ir kainos), dvišlaičio stogo
plotas, kraigai, latakai, vėjalentės, frontonai fasade, U·A sienoms ir langams, du-aukstai-poslinkis Henv ir C1, virtuvės viena kaina
(planuotojas = sąmata), rozetės plane = sąmatoje (24), tvora 105 m ir 46 stulpai, dangų sluoksniai, baseinas.


## Laukia eksperto

_(pildoma)_
