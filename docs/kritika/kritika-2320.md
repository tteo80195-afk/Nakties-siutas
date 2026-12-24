# Kritika 5 – 23:20: nukopijuotas Aruodo namas po braižymo (versija 985cd6db)

Tikrinta tai, ko matuoklis nemato: 20 kopijų išsaugota ir atidaryta iš naujo, apstatyta mygtuku „Apstatyti visą namą“, perskaityti programos įspėjimai. Kadrai – `kadrai/2320/`.

## Kas gerai
- **Kopija patvari: 20 iš 20.** Išsaugojus, atidarius, paspaudus „Atšaukti“ ir „Grąžinti“ kampai, angos, laiptai, stogas ir kaina nepasikeičia.
- Apstatytas namas atrodo gerokai gyviau negu tuščias: šviestuvai, užuolaidos, žaliuzės, stalai dera.

## KRITINĖS

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| **K26** | **Savininkas, tiksliai nukopijavęs namą, prie „Sąmata“ pamatys raudonas klaidas**: 16 iš 20 kopijų, iki 8 viename name. Dalis jų – programos klaidos (S39, S40), dalis – mūsų pačių namų aprašų spragos (S41). | Teisingas namas rodo 0 klaidų. | P, FABLE-B |

## SVARBIOS

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| S39 | Pusaukščių namas 01: keturi kambariai „**nepasiekiami**“, nors laiptai yra. `norms.js` ~492: laiptai visada jungia aukštą su kitu aukštu; pakilimo (`rise`) ir pradžios (`z0`) nepaiso. | Pusaukščio laiptai jungia kambarius abiejuose jų galuose tame pačiame aukšte. | P |
| S40 | Namas 03: „**Nėra lango**“ ir „Nėra evakuacinio lango“ kambaryje su stiklinėmis balkono durimis 120×230. `norms.js` ~229 šviesą skaičiuoja tik iš langų. | Stiklinės lauko durys (`ext-glass`) skaičiuojamos kaip šviesa ir išėjimas. | P |
| S41 | **Aprašuose trūksta durų**: 02 (virtuvė), 08 (WC, drabužinė), 11 (2 miegamieji), 13 (vonia, vaikų kambarys, bokštelis), 14 (2 miegamieji). Dvibučio 10 prieškambariai – be lauko durų. Matuoklis tokius namus laiko tiksliais. | Aprašas – gyvenamas namas; generatorius neleidžia kambario be durų. | FABLE-B |
| S42 | „Apstatyti visą namą“: **9 iš 20 kopijų virtuvė be šaldytuvo**, net 30 m² (`03-…`); 5 garažai be automobilio (`04-…`); 5 WC be praustuvo; vienoje vonioje nėra nei vonios, nei dušo; A formos namo svetainėje nėra sofos. | Būtini daiktai dedami pirmi, dekoras – paskui. Netilpo – pasakoma, kas ir kodėl. | INTERJERAS |
| S43 | Namo 06 svetainės viduryje – **lentyna nugara į kambarį**, 71 cm nuo sienos (`02-…`). Šablonuose nuo sienos nutolusios 8 dvigulės lovos ir 4 aukštos spintelės (iš 71 namo). | Lentyna, lova ir spintelė – prie sienos. | INTERJERAS |
| S44 | **Dušo stiklas vonioje atspindi mišką** (`01-…`), nors lange – uždarytos žaliuzės. | Viduje stiklas atspindi kambarį (kambario zondas), ne lauko vaizdą. | GRAFIKA-V |

## Testai → KOKYBĖ
| Testas | Ką gaudo | Dabar |
|---|---|---|
| `kritika-kopija-patvari.js <projektai>` | namas pasikeičia išsaugojus / atšaukus | 20 iš 20 gerai |
| `kritika-kopija-apstatyta.js <projektai>` | kambarys be būtino daikto | dauguma namų krenta |
| `kritika-baldai-prie-sienos.js` | sieninis baldas kambario viduryje | 14 iš 1704 blogų |

**Siūlau dar vieną taisyklę matuokliui:** kopija be klaidų = 0 raudonų klaidų `D.norms.list`, jei apraše kambarys turi duris ir langą.

## Patarimai koordinatoriui
1. S39 ir S40 – dvi mažos pataisos viename faile; po jų K26 beveik išnyksta.
2. S41 sutvarkyti **prieš** kitą matavimą, kitaip 94 % matuoja namus, kuriuose negalima gyventi.
3. S42: eiliškumas „pirma būtini daiktai, tada paveikslai“ duos daugiau nei nauji baldai.
4. **Nedaryti:** nekelti matuoklio procento lengvesnėmis taisyklėmis. Savininkas vertins akimis: langai, stogas, balkonas (K12, K19–K23).
