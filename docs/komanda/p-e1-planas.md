# P – E1 planas: sąsaja pagal KELIONE 1, 5, 6, 8

Darbo kopija: šaka `e1-wip` (sulieju į `naktis-cedreo` po pilnos patikros). Kiekviena dalis – atskiras commit `[P] E1.x: …` ir įrašas `docs/komanda/p.md`.

| Dalis | Kas | Failai (nauji – su `ui-` priešdėliu) | Testas |
|---|---|---|---|
| E1.1 | Rami dizaino sistema (spalvos, tarpai, šriftai, šešėliai – vieni kintamieji), visi mygtukai su aiškiu pavadinimu (matomas tekstas arba `aria-label`), matmenys įvedami skaičiais | `app/css/app.css`, `app/js/ui-kit.js` | `tests/p-ui-sistema.js` |
| E1.2 | Vienas puslapis: 3D – pagrindinis vaizdas; 2D planas – langelis šalia 3D (keičiamo dydžio, suskleidžiamas, nesikerta su įrankių juosta); zonos Planas / Vidus / Išorė / Aplinka – įrankių rinkiniai tame pačiame puslapyje, Sąmata / Statyba / Dokumentai – stalčiai virš puslapio | `app/js/ui-shell.js`, `app/index.html`, kabliukai `app/js/app.js` | `tests/p-ui-puslapis.js` |
| E1.3 | Tuščias ramus pradžios ekranas: šablonas arba tuščias lapas; versija paprasta / statybininko (keičiama bet kada, saugoma projekte) | `app/js/ui-start.js`, kabliukai `app.js` | `tests/p-ui-pradzia.js` |
| E1.4 | Pasirinkimas: vienu paspaudimu niekas nejuda (nei 2D, nei 3D; sukant kamerą medis nepasislenka); dukart paspaudus – daikto skydelis ir galimybė judinti; skydelyje matmenys ir padėtis skaičiais | `app/js/plan2d.js`, `parts3d/e-view.js`, `parts3d/f-edit.js`, `app/js/ui-item.js` | `tests/p-ui-pasirinkimas.js` |
| E1.5 | Viršuje „Lauke / Viduje“, paspaudus – „1 aukštas · Virtuvė“ (kur esu ir kur pereiti) | `ui-shell.js` | `p-ui-puslapis.js` |
| E1.6 | Kainos ir laiko juostelė visada matoma (suma iš `D.cost`, trukmė – P50 iš grafiko); paspaudus – sąmata | `ui-shell.js` | `p-ui-puslapis.js` |

Seni testai (tab-fokusas, misija, radiniai-c, ui-zonos, scenarijai-08-10, ui-tekstai) turi likti žali arba būti atnaujinti kartu su sąsaja (ne ištrinti).
