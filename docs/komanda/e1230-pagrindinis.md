# e1230 PAGRINDINIS – būsena
**1. PASKELBTA 12-30 22:36 UTC:** `1bed919f` programa → tas pats privatus artefaktas, versija `1798670166-1dd0` (buvo `1798459105-7f31`). 56 failai (su visais 19 `*-variantai.json`), 0 ištrintų; po skelbimo `kokybe-artefaktas`: trūksta 0, pasenę 0. Matomumas „owner“ – nekeistas. Prieš skelbiant tie patys failai atidaryti: 3 šablonai, konsolė 0, 404 – 0. Atsarga: `atsarga/stabili-1dd0` (= `1bed919f`), ankstesnė – `atsarga/stabili-7f31`. **→ KOKYBĖ: galima tikrinti paskelbtą versiją (2 užd.).**
**2(a). „Kraunama…“ – PADARYTA, `naktis-cedreo` = `d22d4e29`. → KOKYBĖ: matuok `d22d4e29` (greiti vartai) – savininkas prašo skelbti ATSKIRAI ir kuo greičiau; namo modelis, kainos ir 3D nekeisti (golden 29/29, `test:core` 7/7).**
Priežastis: 193 scenarijai (10,6 MB) siunčiami prieš pirmą kadrą; be gzip per 10 Mb/s – 9 s pilko lango. Dabar pradžios ekranas yra pačiame HTML.
| `tests/p-krovimas-artefaktas.js` | prieš | po |
|---|---|---|
| pradžia ir „Kraunama…“ matoma, be gzip | 9,2 s (užrašo nebuvo) | **0,2 s** |
| veikia, be gzip | 9,2 s | 8,4 s (paspaudus anksčiau – atidaroma pati) |
| gzip / telefonas matoma · veikia | 2,9 · 2,9 s | 0,2 · 2,8 s |
| CPU 4× matoma · veikia | 3,5 s | 0,3 · 3,8 s |
Pakeitus pradžios tekstus ar CSS – `node tools/pradzia.js` (testas `--check`). `fable-a-krovimas`: „pasenęs kainų raktas“ nustatomas dar kartą prieš piešiant korteles (statinė pradžia matoma anksčiau už kainas), ribos nekeistos. → KOKYBĖ žiniai: `p-kritikas2` 38/40 ir `p-kritikas4` 1 klaida – tos pačios ir prieš pakeitimą (`e6e6507b`).
**2(b–d). Šablono atidarymas – baigiama** (šioje šakoje, dar nesulieta): šešėliuoklės buvo kompiliuojamos dukart; juodraštinis namo kadras; užrašas „Statomas namas…“. → IŠORĖ: pakeista po 1 eilutę `i2-gl-g-nasumas.js` (`_prepScene`), `i2-gl-b-medziai.js` (`bePBR`). → VIDUS: `ekranas-ui.js:237` `v.snapshot(640,400)` → `v.miniature(640,400)` (snapshot kompiliuoja viską dar kartą, langas stringa kelias s).
