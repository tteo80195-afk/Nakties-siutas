# Tikslumas – kiekiai, plotai, kainos, normos, konstrukcijos, energija

Rašo „Tikslumo darbininkas“ (antra Code sesija), šaka `tikslumas` (iš `naktis-cedreo`). Pagrindinis darbininkas šią šaką sulies.
Principas: kiekvienas skaičius įrodomas nepriklausomu rankiniu skaičiavimu arba invariantu; nukrypimas > 1 % – klaida;
kiekvienam radiniui – regresijos testas.

## Būsena (atnaujinama)

| Sritis | Testas | Būsena |
|---|---|---|
| 1. Rankiniai etalonai (6 projektai) | `tests/etalonai.js`, `tests/etalonai/*.js`, `tests/golden/projects/*.json` | vyksta |
| 2. Invariantai (viena kaina, vienas plotas, kiekiai = sąmata, be kainos, 3 būsenos) | `tests/tikslumas-invariantai.js` | vyksta |
| 3. Radiniai T42–T76 (patvirtinti) | `tests/tikslumas-samata.js`, `tests/tikslumas-konstrukcijos.js`, `tests/tikslumas-stogai.js` | vyksta |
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

## Radiniai

_(pildoma)_

## Laukia eksperto

_(pildoma)_
