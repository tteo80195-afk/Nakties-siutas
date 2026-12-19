# Interjero katalogas (N.IK)

Kategorija → subkategorija → šeima → variantai. Failai (savininkas – I): `app/js/interjeras-tipai.js` (51 tipai: raktažodžiai, numatyti matmenys, kainų lentelės pozicija, stiliai), `app/js/interjeras-katalogas.js` (CSV importas, registravimas, keitimas, šviesos duomenys), `parts3d/d5-interjeras.js` (36 procedūriniai 3D konstruktoriai, `ik*`), `app/js/ik-data-*.js` (sugeneruota), `data/catalog/ik/*.csv` (šaltinis).

**Dvi rūšys.** Parametrinės šeimos (`ik-<tipas>-<stilius>`, N.ITEMS be `kat`): 3D modelis + spalvos + dydžiai, kaina = kainų lentelės pozicija × daugiklis („orientacinė kaina“, prekėmis neskaičiuojama). Tikros prekės (`IK-…`, N.ITEMS su `kat.vars`): CSV eilutė su parduotuve, nuoroda, data, kaina; kaina = parduotuvės kaina (kortelė = konfigūratorius = sąmata).

**CSV** (UTF-8, `;`): sritis, pavadinimas, gamintojas, matmenys (mm, `W×D×H`, `Ø400×250`; keli dydžiai per `|`), spalva/variantai (`pav #hex =kaina`, per `|` ar `/`), kaina €, nuoroda, data, patikrinta; papildomai kategorija/tipas, subkategorija/potipis, serija, medžiaga, spalva hex, lm, K, W, IP, artikulas.
Duomenys: `data/catalog/ik/*.csv` → `node tools/interjeras-gen.js [--report]` → `ik-data-sviestuvai|baldai|dekoras.js`. Naujas CSV iš naršyklės: `N.IK.register(N.IK.fromCSV(tekstas).rows)`.

**API.** `N.IK.tree()`, `N.IK.stats()`, `N.IK.typeOf(tekstas)`, `N.IK.swapCandidates(it, {limit})` → `[{key, cat, color, size, name, w, d, h, price, delta, real, same}]`, `N.IK.swap(it, cand)` (išlaiko vietą, posūkį, z; grąžina senas reikšmes atšaukimui), `N.IK.lampOf(it)` → `{kind, lm, K, W, beam, power, color}`.

**Vaizdinė patikra.** `node tools/interjeras-lapas.js out.png ik-l- 6 230 [spalvos nr.]` (kontaktinis lapas); `SAMPLE=40 TYPE=sofa node tools/interjeras-lapas.js out.png IK- 7 200` – tikros prekės. Testas: `node tests/interjeras-katalogas.js`.

**Taisyklė.** Parduotuvių nuotraukų ir aprašymų nekopijuojama: tik pavadinimas, matmenys, spalva, kaina, nuoroda, data; 3D modeliai – savi.
