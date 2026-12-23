# Aruodo namų specifikacijų formatas (`aruodas-namas/1`)

Failai: `docs/aruodas/namai/<id>.json` (sąrašas – `indeksas.json`), generuoja `node tools/aruodas-namai.js` (ten ir patikra: kambariai nesidengia, angos guli ant kambarių kraštinių). Tai **tipai** – tipiniai sunkūs Lietuvos namai, ne konkrečių skelbimų kopijos (be skelbimų tekstų ir nuotraukų).

Koordinatės – **cm**, plano sistema kaip programoje (`N.App.p`): x į rytus, y į pietus, kambarių kontūrai – **sienų ašimis**. Laukų pavadinimai sąmoningai tokie pat kaip projekto schemoje, kad matuoklis galėtų lyginti tiesiai su `N.App.p`.

| Laukas | Reikšmė | Lyginama su programa |
|---|---|---|
| `levels[] {idx, height, slab, knee?, unfinished?}` | aukštai (−1 rūsys / cokolis, 0, 1 …), lubų aukštis, perdanga, pastogės sienelė | `p.levels` (`height`, `slab`, `knee`) ±1 cm |
| `rooms[] {id, level, type, name, pts[[x,y]…], floorZ?, ceilH?, outdoor?, void?, doubleHeight?, veranda?}` | kambario kontūras; `floorZ` – grindų altitudė nuo ±0,00 (split-level, garažas), `ceilH` – lubų aukštis, jei kitoks nei aukšto | `p.rooms[].pts` – kiekviena viršūnė ±10 cm; `type`; `floorZ` ↔ aukšto altitudė + `r.floorOff` |
| `openings[] {id, level, kind: window\|door, style\|type, x, y, w, h, sill, wall[[x,y],[x,y]], gable?, twoStorey?}` | anga: centras ant sienos ašies, plotis, aukštis, palangė | `p.openings`: centras ±10 cm, `w` / `h` / `sill` ±10 cm, `kind`, garažo vartai / anga be durų – tipas |
| `stairs[] {level, cat, x, y, rot, w, d, fromZ?, toZ?, risers?}` | laiptai: centras, posūkis, gabaritai | `p.items` (`cat` laiptų šeima, centras ±10 cm, `rot`) |
| `roof {type, pitch, overhang, ridge: x\|y, ends?, eaveZ?, low?}` | pagrindinis stogas | `p.roof.type`, `pitch` ±1°, `overhang` ±10 cm, kraigo kryptis |
| `roofs[] {rooms[vardai], type, pitch, ridgeDrop?, parapet?}` | atskiri (dalių) stogai | `p.roofs` pagal kambarius |
| `features[] {kind, …}` | tai, kas netelpa į lentelę: `split-level`, `diagonal-wall`, `valley`, `skylight`, `dormer`, `french-balcony`, `balcony`, `bay`, `porch`, `double-height`, `gallery`, `chimney`, `cantilever`, `corner-window`, `roof-terrace`, `party-wall`, `walkout-basement`, `retaining-wall`, `veranda-glazed`, `veranda-open`, `half-hip`, `unfinished-attic`, `stove`, `wood-trim`, `mirror` … | kiekviena ypatybė – atskira eilutė ataskaitoje: yra / netiksli / NEĮMANOMA |
| `count` | kiek elementų (patikrai) | – |

## Vertinimas (kopijuotojo ir matuoklio bendra taisyklė)

- Elementas **atitinka**, jei visi jo matmenys telpa į ±10 cm (`tolerance`), kampai ±1°.
- **Netikslu** – elementas yra, bet nukrypimas > 10 cm (rašomas didžiausias nuokrypis cm).
- **NEĮMANOMA** – per sąsają tokio elemento sukurti negalima (nėra valdiklio arba programa jį atmeta / pakeičia). Savininko taisyklė: neįmanomas **kambarys** = 100 klaidų.
- Atitikimas % = atitinkantys elementai ÷ visi elementai (kambariai, angos, laiptai, stogo dalys, ypatybės, aukštai); balas su bauda = (elementai − klaidos − 100 × neįmanomi kambariai) ÷ elementai.
- Paspaudimai skaičiuojami kaip `tests/scenarijai.js`: vienas spustelėjimas, tempimas ar lauko užpildymas = 1 veiksmas.

→ Q (KOKYBĖ): matuokliui siūlau imti `rooms`, `openings`, `levels`, `stairs`, `roof`, `roofs` tiesiai (schema sutampa su `N.App.p`), `features` – pagal `kind` (kiekvienam rūšiai – savas tikrinimas arba „nematuojama“). Jei reikia kito lauko ar vieneto – parašykite `docs/komanda/kokybe.md` „→ FABLE-B“, pakeisiu generatorių (failai perrašomi viena komanda). Rezultatai po bandymo per sąsają – `docs/aruodas/rezultatai.json` (tas pats `id`, kiekvienam elementui `status: ok | netikslu | neimanoma`, `devCm`, `clicks`).
