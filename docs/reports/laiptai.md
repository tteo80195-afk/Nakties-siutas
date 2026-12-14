# Laiptai: aukštis, pakopos, išdėstymas, kaina (testuotojo T4, T12, T17)

Kodas: `app/js/stairs.js` (naujas), kviečiamas iš `plan2d.js` (dėjimas ir šešėlinis vaizdas), `app.js` (daikto skydelis, „Pritaikyti ilgį“), `parts3d/d-furn.js` (3D pakopų skaičius), `estimate.js` (kaina ir turėklai), `catalog.js` (formų daugikliai).

## T4 – aukštis, n, h, b

- **Sąsaja agentui B:** `N.stairGeom(item[, p]) → { n, h, b, L, H, W, rule, ok, kind, fitD, upper }` (cm).
  - H – aukščių skirtumas `N.levelZ(p, li + 1) − N.levelZ(p, li)` (aukštas + perdanga). Jei aukšto virš nėra – aukštis + perdanga.
  - n parenkamas pagal tikrą laiptų ilgį: tas, kuriam 2h + b arčiausiai 62 cm, o h – 15…18,5 cm.
  - `ok` – 60 ≤ 2h + b ≤ 65, h ≤ 18,5, b ≥ 25.
- **Nauji laiptai** gauna ilgį pagal aukštį (`N.stairFit`: h ≈ 17,5 cm, 2h + b ≈ 62 cm). Pvz., H = 310 cm → 18 pakopų, h = 17,2, b = 27,6, ilgis 470 cm.
  - Jei toks ilgis netelpa, bandomas trumpesnis, bet dar tinkamas (iki h ≤ 18,5, b ≥ 25).
- **Skydelis:**
  - „Aukštis“ rodo H (ne 50 cm), „Gylis“ pervadintas į „Ilgis“.
  - Blokas „Pakopos“: n, h, b, 2h + b su ✓ / „netinka“.
  - Mygtukas „Pritaikyti ilgį pagal aukštį“, kai matmenys netinka.
- **3D:** pakopų skaičius imamas iš `N.stairGeom` (ankstesnis pakopų modelis paliktas). Anga viršutinėje perdangoje jau buvo (`b-build.js`); testas ją patikrina spinduliu.

## T12 – išdėstymas

`N.stairPlace(p, li, it, pt, rot)` tikrina kryptis pagal kambario kraštines (0/90/180/270° jų atžvilgiu):

- ieško artimiausios spustelėjimui vietos, kurioje pėdsakas (taškai kas 20 cm):
  - neišeina iš patalpos;
  - nepatenka į sieną (tikras sienos storis iš `N.levelGeom`);
  - nepatenka ant kito baldo;
- laiptus prispaudžia šonu prie sienos;
- jei vietos nėra – parenka mažiausiai kertančią padėtį ir parodo pranešimą („Laiptai čia netelpa… rinkitės L ar U formos“);
- šešėliniame vaizde rodo „n pak. · h · b“ arba „Netelpa – kerta sieną“;
- tempiant esamus laiptus ilgis nekeičiamas.

## T17 – kaina

- **Kainos eilutė pagal medžiagą (spalvą):**
  - ąžuolas / balti → LAI-01 „Mediniai laiptai“;
  - betonas → LAI-02 „Gelžbetoniniai laiptai su apdaila“;
  - grafitas → LAI-03 „Metaliniai laiptai su medinėmis pakopomis“.
- **Daugiklis pagal formą:** tiesūs 1; L 1,2; U 1,35; sraigtiniai 1 (gamyklinis rinkinys).
- **U laiptų numatyta medžiaga** – ąžuolas (buvo betonas, todėl U atrodė pigesni už tiesius).
- **Rezultatas:** tiesūs 3 600 < L 4 320 < U 4 860 T; U betoniniai 3 645 T; sraigtiniai 3 500 T.
- **Turėklai (LAI-04):** ilgis pagal nuolydį √(L² + H²) – 5,6 m vietoj fiksuotų 4 m.

## Patikra – `tests/laiptai.js` (PASS)

| Šablonas | n | h / b, cm | 2h + b | H | Ilgis | Blogų taškų | Anga |
|---|---|---|---|---|---|---|---|
| dviaukstis-180 (holas) | 18 | 17,2 / 27,6 | 62,1 | 310 | 470 | 0/150 | yra |
| vila-220 (holas) | 18 | 17,2 / 27,6 | 62,1 | 310 | 470 | 0/150 | yra |
| kompaktiskas-110 (holas) | 17 | 18,2 / 27,2 | 63,7 | 310 | 435 | 0/138 | yra |
| seimos-100 + aukštas (koridorius) | 18 | 17,2 / 27,6 | 62,1 | 310 | 470 | 0/150 | yra |

- Visais atvejais laiptai išilgai patalpos.
- Skydelyje „Aukštis“ = 310.
- Kainų tvarka ir sąmatos turėklai – OK, konsolėje klaidų nėra.

Ekrano nuotrauka: `laiptai-skydelis.png`.

## Turėklai (B STR auditas: STR 2.02.12 35.3 p., STR 2.02.09 71.1 p.)

`N.stairGeom(item).rail` – duomenys normų taisyklei (taisyklę normose rašo agentas B):

| Laukas | Reikšmė |
|---|---|
| `need` | `true`, kai pakopų n ≥ `minSteps` (= 4, t. y. daugiau kaip 3) |
| `h`, `hMin` | turėklo aukštis cm (`item.rail.h`, numatyta 90) ir riba 90 cm |
| `sides` | `[{id, name, open}]` – šonai: tiesiems `left`/`right` (lipant aukštyn), L – `left`, `back`, `inner`, U – `left`, `right`, `back`, `inner` (laiptų akis), sraigtiniams – `outer`. `open` – šonas ne prie sienos (≥ 60 % taškų 6 cm už kraštinės nėra prie sienos) |
| `open`, `rails` | atvirų šonų ir šonų su turėklu ID |
| `mode` | `item.rail.sides`: `open` (numatyta: turėklas ir aptvaras atvirose pusėse; jei visos pusės prie sienų – turėklas prie sienos), `both`, `none` |
| `guardOk` | visi atviri šonai aptverti |
| `ok` | `!need` arba (≥ 1 turėklas, `h ≥ hMin`, `guardOk`) |
| `len` | turėklų ilgis, m (nuolydžio ilgis × šonų su turėklu skaičius) – iš jo sąmatos eilutė LAI-04 |

Ribos – `N.STAIR_RAIL = {minSteps: 4, hMin: 90}`. B taisyklė gali tiesiog naudoti `g.rail.ok`, o pranešimui – `need`, `h`, `open` ir `rails`.
Skydelyje (laiptai pažymėti) – blokas „Turėklai“: kur turėklas, kurie šonai atviri ar prie sienos, ar atitinka (jei ne – kodėl), mygtukai „Atvirose pusėse / Abiejose pusėse / Be turėklų“ ir laukas „Turėklo aukštis, cm“.
3D: turėklų stovai ir porankis – tik pasirinktuose šonuose ir pasirinkto aukščio.

Testas (`tests/laiptai.js`): 4 šablonuose laiptai prie sienos – vienas šonas atviras ir aptvertas, 90 cm, `ok`. Paspaudus „Be turėklų“ – neatitinka, LAI-04 = 0 m; aukštis 80 cm – neatitinka; 90 cm – atitinka; „Abiejose pusėse“ – LAI-04 5,6 → 11,3 m. Laisvai patalpos viduryje stovintys laiptai – abu šonai atviri ir aptverti.
