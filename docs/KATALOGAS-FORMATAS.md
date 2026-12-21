# Katalogo formatas (VARIANTAI pagrindas – FABLE ir kitoms sritims)

Vienas katalogas, viena schema, viena pasirinkimo sąsaja. **Nedubliuoti**: nauji įrašai eina per `data/katalogas/schema.json` ir `N.VariantaiUI`.

**Failai.** `app/data/katalogas/fable-<kategorija>.json` = `{ "versija": 1, "kategorija": "<raktas>", "irasai": [ … ] }` + `fable-indeksas.json` = `{ "versija": 1, "failai": [ { "failas": "fable-x.json", "kategorija": "x", "irasai": N } ] }`. `V.load` juos prijungia, kai `app/data/katalogas/indeksas.json` turi `"papildomi": ["fable-indeksas.json"]` (prašymas P: `katalogas-sync.js` neturi trinti `fable-*` ir turi įrašyti šį lauką, kai `fable-indeksas.json` yra).
**Įrašas** (privaloma): `id` (`PF-<3–4 didžiosios>-<8 hex>`, stabilus), `kategorija`, `tipas`, `pavadinimas`, `kainosLygis` (1 Ekonomiškai / 2 Optimaliai / 3 Premium), `kaina {eur, vienetas, tipas:'rinka'|'prielaida'|'nera'}`, `saltinis {tipas:'fable', nuoroda, data, patikrinta}`, `vizualas {gen, spalva}`. „Tikram gaminiui“ dar: `gamintojas`, `serija` (modelis), `matmenys {raw, mm[]}`, `tikras: true`, `taikymas {objektas, laukai}` (3D atitikmuo: `daiktas` → `{cat: <N.ITEMS raktas>, color}`; langas/durys/stogas/laiptai/medziaga/virtuve/vonia/tvora/turekliai – žr. `app/js/variantai-taikymas.js`). Be `taikymas` įrašas programoje nerodomas.
**Naujas kategorijos pavadinimas:** `N.Variantai.registruok('santechnika', 'Santechnika')`. **Patikra:** `node tools/variantai-validate.js` (+ `node tests/variantai-fable.js`). Tikras = gamintojas + modelis + matmenys + kaina € + nuoroda + data ≤ 90 d.; parduotuvių nuotraukų ir aprašų nekopijuoti.
Importas iš CSV: `node tools/variantai-import.js --git origin/duomenys/informatoriai` (formatas atpažįstamas pagal antraštę); 3D atitikmuo – `tools/variantai-ekvivalentai.js`.

## Šablonas stogams, fasadams, laiptams (informatoriams)
Tuščias failas su antraštėmis: `data/katalogas/sablonai/stogai-fasadai-laiptai.csv` (kabliataškis, UTF-8). Importas atpažįsta jį pagal antraštę (formatas **P**), failo vardas nesvarbus – `node tools/variantai-import.js --git origin/duomenys/informatoriai`.
Stulpeliai: `kategorija` (`stogai` | `fasadai` | `laiptai` | `turekliai`); `tipas`; `gamintojas`; `modelis`; `medziaga`; `spalva` (žodžiais arba `#rrggbb`); `matmenys` (mm, pvz. `1200×2280–2820`, stogo dangai – lakšto/čerpės `1180×350`); `kaina_nuo`, `kaina_iki` (€ su PVM; viena kaina – užpildyti abu vienodai; katalogas naudoja vidurkį, intervalas išsaugomas `kaina.intervalas`); `vienetas` (`m²` | `vnt.` | `kompl.` | `m`); `nuoroda` (būtinai https://); `data` (`YYYY-MM-DD`, ≤ 90 d.); `patikrinta` (`taip` arba `ne`); `pastaba` (tik faktai, be parduotuvės aprašų ir nuotraukų).
Žodynas, pagal kurį parenkamas 3D atitikmuo (rašyti `tipas` / `medziaga` laukuose):
- **stogai** – betoninės čerpės, keraminės (molio) čerpės, bituminės čerpės (šindelis), plieninės čerpės (metalo čerpė), falcuota skarda, profiliuota skarda, skalūnas; vienetas `m²`.
- **fasadai** – tinkas (silikoninis / silikatinis / mineralinis / dekoratyvinis), klinkerio plytelės arba plytos, medinė dailylentė (termomedis, maumedis, kedras), fibrocemento plokštės, metalinės kasetės, akmens apdaila, skalūnas; vienetas `m²`.
- **laiptai** – sraigtiniai, tiesūs, L formos (su aikštele / vėdyklėmis), U formos, plaukiojantys (konsoliniai); medžiaga – medinė, metalinė, betoninė; vienetas `kompl.`.
- **turekliai** – stiklo, lynų, metalo strypų, medinių balusterių; vienetas `m` arba `kompl.`.
Tikru gaminiu laikoma, kai užpildyti gamintojas, modelis, matmenys, kaina, nuoroda, data ≤ 90 d. ir `patikrinta = taip`. Kitaip įrašas lieka `data/katalogas/<kat>.json` su įspėjimais ir programoje nerodomas.

## Pasenę įrašai
Data senesnė nei 90 d. (importo metu ir paleidus programą): `saltinis.patikrintaBusena = "pasene"`, `patikrinta = false`, įspėjimai `kaina-sena` + `nepatikrinta`, `tikras = false`. Programa tokius įrašus slepia pagal nutylėjimą (`V.filter(...)` be `rodykSenas`); kortelėje rodoma „Patikrinta: pasenę“. Atnaujinti – informatorius pateikia naują datą.
