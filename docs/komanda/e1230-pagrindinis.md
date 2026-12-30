# e1230 PAGRINDINIS – būsena (12-30 23:45 UTC, sustota pagal savininko „STOP po dabartinės užduoties“)
**Paskelbta lieka `1798670166-1dd0`.** Nauja versija neskelbta. Kandidatas – ši šaka (kodas `462bc001`), KOKYBĖ jo dar nematavo.
**DĖMESIO: `naktis-cedreo` = `d22d4e29`.** 2(a) įkėliau 23:15 UTC, dar nematęs STOP (23:08) – tai suliejimas po draudimo. Atgal nesukta: 1 commit, golden 29/29, core 7/7. Jei nereikia – `git revert d22d4e29`. Po to į `naktis-cedreo` nieko nekelta.

## Padaryta
**1. PASKELBTA 12-30 22:36 UTC:** `1bed919f` programa → tas pats privatus artefaktas, versija `1798670166-1dd0` (buvo `1798459105-7f31`). 56 failai (su visais 19 `*-variantai.json`), 0 ištrintų; po skelbimo `kokybe-artefaktas`: trūksta 0, pasenę 0. Matomumas „owner“ – nekeistas. Prieš skelbiant tie patys failai atidaryti: 3 šablonai, konsolė 0, 404 – 0. Atsarga: `atsarga/stabili-1dd0` (= `1bed919f`), ankstesnė – `atsarga/stabili-7f31`. **→ KOKYBĖ: galima tikrinti paskelbtą versiją (2 užd.).**
**2. Atidarymas – BAIGTA.** Priežastys: (1) 193 scenarijai (be gzip 10,6 MB) siunčiami prieš pirmą kadrą; (2) atidarius šabloną visos šešėliuoklės kompiliuotos dukart (ekranui ir buferiui), o iki tol matėsi tik dangus.
| `tests/p-krovimas-artefaktas.js` (10 Mb/s, 150 ms; programinis GPU) | prieš | po |
|---|---|---|
| pradžia ir „Kraunama…“ matoma, be gzip / gzip / CPU 4× | 9,2 / 2,9 / 3,5 s, užrašo nebuvo | **0,2 / 0,2 / 0,3 s** |
| veikia, be gzip / gzip / CPU 4× / telefonas | 9,2 / 2,9 / 3,5 / 2,9 s | 8,4 / 2,8 / 3,4 / 2,8 s |
| šablonas matomas (juodraštis) · „Statomas namas…“ | 15,1 s · – | **2,9 s · 0,4 s** |
| galutinis 3D vaizdas | 15,1 s | 13,9 s |
- Testas 19/19. Pradžios ekranas yra pačiame `index.html`; paspaudus dar siunčiant – atidaroma programai įsikėlus. Pakeitus pradžios tekstus ar CSS – `node tools/pradzia.js` (`--check` teste). Tikrame claude.ai dar nematuota.
- Galutinis vaizdas prieš ir po (seimos-100, vila-220, mansarda-130): namai sutampa, skiriasi tik slenkantys debesų šešėliai ir medžiai.
- `fable-a-krovimas` 9/9: „pasenęs kainų raktas“ nustatomas dar kartą prieš piešiant korteles, ribos nekeistos.
- → IŠORĖ: po 1 eilutę `i2-gl-g-nasumas.js` (`_prepScene`), `i2-gl-b-medziai.js` (`bePBR`).
**4 (dalis). Sulieta TIK šioje šakoje `462bc001`:** VIDUS `0573a606`, IŠORĖ `dc216442`, PRODUKTAS `b676b453`; `view3d.js` perkurtas, 323 kortelių kainos perskaičiuotos. Golden 29/29, core 7/7, `ekranas-r48` 16/16, šablonų tekstai 323/323, įvadai PASS.

## Nebaigta
- **3 (laiptai) – kodas nekeistas.** `p-laiptai-durys` 1/3, tie patys 14 + 1: mansarda-130, `g-15-0-2-1/-2-5/-3-1/-3-2/-3-3/-3-5/-5-1`, `g-2-1-3-2`, `inf-ma-0r-2m-03/-2m-04/-3m-02/-4m-16`, `inf-2a-0r-2m-01`; siena – `inf-ma-0r-1m-02`.
- **5, 6, 7** – nepradėta. Raudoni ir prieš mano darbą (`e6e6507b`): `p-kritikas2` 38/40, `p-kritikas4` 1, `perziura-3d` nulūžta, `greitis-sablonas` 1/5 → 2/5 (ilgiausia užduotis 4,3 → 1,1 s, riba 1 s).

## Nuo ko tęsti
1. KOKYBĖ: greiti vartai šiai šakai; jei „GALIMA“ – sulieti ir skelbti (savininkas prašė „Kraunama…“ pirmiausia; vien ją turi `d22d4e29`).
2. Sulieti STATYBININKĄ (`3847c4bc`, vamzdžiai 173 → 0, „PARUOŠTA“ dar neparašyta) ir IŠORĘ `eb746f9c` (`isore-kraigas` testas); vėl `node tools/sablonai-kainos.js` (4 min.).
3. Laiptai: `node tools/laiptu-paieska/paieska.js <id> <failas>`; mansarda-130 sprendimas rastas – 2 a. durys x 1168 → 1190. `inf-ma-0r-1m-02` ir `inf-ma-0r-3m-*` įrankis praleidžia (durų zona ir pasiekiamumas ten geri) – pridėti sienos ir 75 cm praėjimo sąlygas.
4. → VIDUS: `ekranas-ui.js:237` `v.snapshot(640,400)` → `v.miniature(640,400)` (dabar kompiliuoja viską dar kartą, langas stringa).

## Reikia savininko sprendimo (nedaryta)
- Ar palikti `d22d4e29` šakoje `naktis-cedreo` (kol nenuspręsta – paliktas, nieko nekeičiama).
- Naujos versijos skelbimas – tik po KOKYBĖS „GALIMA“.
