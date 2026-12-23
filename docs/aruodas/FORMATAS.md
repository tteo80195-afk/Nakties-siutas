# Aruodo namo specifikacija (matuokliui `tests/kokybe-aruodo-kopija.js`)

Rašo Aruodo kopijuotojas (FABLE-B, sesija „Aruodo namų kopijavimo spragos“): vienas namas – vienas failas `docs/aruodas/namai/<id>.json`.
Matuoklis namą sukuria per sąsają (tikri spustelėjimai / tempimai, kaip žmogus) ir lygina su šiuo failu (±10 cm).
Pavyzdžiai: `tests/kokybe/aruodas-pavyzdys/*.json`. Paleidimas: `npm run test:aruodo-kopija` (arba `node tests/kokybe-aruodo-kopija.js id1,id2`).

Vienetai – **cm**, plano koordinatės (x į dešinę, y žemyn), **sienų ašys** (kaip piešiama kambario įrankiu). 0 a. = `lygis: 0`.

```json
{
  "id": "aruodas-01",
  "pavadinimas": "Vilnius, Pilaitė, 180 m², 2 a.",
  "saltinis": "aruodas.lt skelbimo nr. (be asmens duomenų)",
  "aukstai":   [{ "lygis": 0, "lubos": 280 }, { "lygis": 1, "lubos": 260 }],
  "kambariai": [{ "lygis": 0, "tipas": "living", "pavadinimas": "Svetainė", "kontur": [[0, 0], [700, 0], [700, 500], [0, 500]] }],
  "angos":     [{ "lygis": 0, "rusis": "window", "x": 350, "y": 0, "plotis": 240, "aukstis": 150 },
                { "lygis": 0, "rusis": "door",   "x": 1100, "y": 750, "plotis": 100 }],
  "laiptai":   [{ "lygis": 0, "tipas": "stairs-straight", "x": 500, "y": 750, "rot": 0 }],
  "stogas":    { "tipas": "gable", "nuolydis": 35, "kraigai": [{ "a": [-50, 450], "b": [1150, 450], "z": 760 }] },
  "erkeriai":  [{ "lygis": 0, "tipas": "<N.ITEMS raktas>", "x": 0, "y": 0 }],
  "balkonai":  [{ "lygis": 1, "tipas": "<N.ITEMS raktas>", "x": 0, "y": 0 }],
  "neimanoma": [{ "kas": "lenkta siena svetainėje", "paspaudimu": 1 }]
}
```

- `kambariai[].tipas` – `N.ROOM_TYPES` raktas (living, kitchen, dining, bedroom, kids, office, bath, wc, hall, corridor, wardrobe, laundry, tech, storage, sauna, garage, terrace…); `kontur` – 4 taškai ašimis = stačiakampis (vienas tempimas), kitaip daugiakampis (įrankis „Forma“, kiekvienas kampas – spustelėjimas).
- `angos[]` – (x, y) – angos vidurys ant sienos ašies; `plotis`, `aukstis` – angos (cm); nenurodžius – nelyginama.
- `laiptai[]` – laiptų vidurys; `tipas` – `N.ITEMS` laiptų raktas (stairs-straight, stairs-l, stairs-u, stairs-u-winder, stairs-spiral…); `rot` – 0 / 90 / 180 / 270.
- `stogas.kraigai` (nebūtina) – kraigo galai su karnizu ir aukštis z nuo 0 a. grindų (kaip `N.RoofGeo.model(p).roofs[].lines.ridge`).
- `neimanoma` – ko programoje padaryti negalima (kopijuotojo pažyma): kiekvienas paspaudimas = 100 klaidų.

Procentas (savininko taisyklė): geri paspaudimai / (geri + blogi + 100 × neįmanomi), riba ≥ 95 %. Ataskaita – `docs/reports/aruodo-kopija.md`.
