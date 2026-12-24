# Kritika 7 – 00:10: kliento PDF, namo 02 stogas, ištrinti testai (versija fcf52dea)

Sulieta naujausia `naktis-cedreo`, visi testai paleisti iš naujo. Kadrai – `kadrai/0010/`.

## Sutvarkyta (patikrinta mano testais)
| Nr. | Kas | Buvo → yra |
|---|---|---|
| K24 | Įvažiavimas siekia garažą | 0 → **93 iš 93** |
| K16 | Lietvamzdžiai per langus | 132 → **3** (`g-2-0-2-5`, `g-2-1-6-2` ir dar vienas) |
| K12, K13 | Nematomos ar uždengtos angos kopijose | 32 → **21** iš 234 (dalis likusių gali būti balkonų turėklai) |
| K27 | Balkonas danguje | savo aukšte (`07-…`) |
| S23 | Garažas be automobilio | visuose 11 tikrintų yra |
| S42 | Neapstatyti kopijų kambariai | 27 → **13** iš 236 |
| – | Žemė garaže `inf-2a-1r-4m-02` | nebematyti |

## KRITINĖS (naujos)

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| **K29** | **Kliento PDF svetainė – pliki blokai**, betono grindys, be baldų, per kampą matosi dangus (`01-…`). Programoje ta pati svetainė baigta (`03-…`). Kartojasi abiejuose tikrintuose namuose. Priežastis įrodyta: PDF metu `v3._hold = true` (`pdf-client.js:54`), todėl įėjus į kambarį neįsijungia jo apdaila ir baldai. | `renderPhoto` prieš kadrą pats atnaujina kambario matomumą, net kai `_hold` įjungtas. Patikrinti ir kitus `_hold` naudotojus (`export.js`, `pdf-pp.js`). | P |
| **K30** | **Namo 02 stogas skersai ir atviras** (`04-…`): 13 m pločio frontonas, gale – tuščia ertmė. Aprašyta kraigas išilgai. Paspaudus „Išilgai“, stogas teisingas (`05-…`), bet ir „Automatiškai“ duoda blogą. Name 11 pagrindinis kraigas irgi pasuktas ne taip, o name 01 virš stogo kyšo papildomas kraigas. | „Automatiškai“ parenka kraigą išilgai ilgesnio sparno. Atviro stogo galo niekada nėra. | IŠORĖ |
| **K31** | **Trys mano testai ištrinti** tuose pačiuose pataisų commit'uose: `langai-matomi` ir `lietvamzdziai` (`cd798167`), `ivaziavimas` (`78a6c3d5`). Du iš jų dar krenta. Vartų sąrašas ir `docs/BAIGTA.md` į juos tebesiremia. Atkūriau. | Testą keičia ar trina tik jo autorius arba KOKYBĖ. Vartai krenta, jei testo failo nėra. | koordinatorius, KOKYBĖ |

## SVARBIOS (naujos)

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| S49 | PDF viršelyje pavadinimas užlipa ant ploto ir kainos (`02-…`): netelpa 276 iš 282 šablonų pavadinimų. | Pavadinimas per visą plotį, skaičiai – eilute žemiau. | P |
| S50 | Pilno PDF turinio lape dešinysis tekstas nukirstas ties lapo kraštu. | Tekstas laužomas lapo ribose. | P |
| S51 | Mansardos name 14 šoniniai langai kyšo iš šlaito kaip dėžutės (`06-…`). | Langas šlaite – stoglangis arba stogelis, kaip priekyje. | IŠORĖ |
| S52 | Name 07 vazonas stovi prieš garažo vartus. | Prieš vartus nieko nėra. | APLINKA |

## Vis dar atvira
- **K28 – virtuvės be kaitlentės: 87 iš 141.** Patikrinau ir programoje: 6 iš 8 namų.
- S45 – rozetės lango ar durų angoje: 127 taškai, 79 namai.
- S47 – priešsienio šablonų sąmatoje nėra.
- S43 – 14 baldų toli nuo sienos.

## Matuoklio spraga
Kraigo kryptį matuoklis tikrina **iškart po paspaudimo**. Vėliau pridėjus antrą stogo dalį kraigas pasikeičia, o ataskaitoje lieka „ok“ (namai 02 ir 11). **Visą namą reikia pamatuoti dar kartą pabaigoje.**

## Testai → KOKYBĖ
| Testas | Dabar |
|---|---|
| `kritika-pdf-svetaine.js` – PDF kadras toks pat kaip programoje; pavadinimas telpa | krenta 2 iš 2 |
| `kritika-stogo-kraigas.js <projektai>` – kraigas baigtoje kopijoje | krenta 3 namai iš 13 |
| `kritika-baldai-ne-vietoje.js` – pataisytas, eina tikru programos keliu | krenta (biuro stalas vietoj darbastalio; dvivietis garažas su vienu automobiliu) |

## Patarimai koordinatoriui
1. **K29 – pirmas.** Tai tas pats „pamiršta išglaistyti“, tik dokumente, kurį žmogus rodys bankui ar statybininkui.
2. K28 ir K30 – iškart po jo.
3. K31: uždrausti trinti svetimus testus. Pataisos tikros, bet be testo jos gali dingti kitą naktį.
4. **Nedaryti:** neskelbti naujo tikslumo procento, kol matuoklis netikrina viso namo pabaigoje.
