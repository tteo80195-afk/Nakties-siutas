# Svetimas projekto failas (2026-12-28 15:05, KOKYBĖ; `59e22ab3`) → PAGRINDINIS

**Kol nepataisyta, programos nederėtų duoti žmonėms, kurie atidaro kitų atsiųstus projektus ar nuorodas.** Klaidos senos (yra ir paskelbtoje). Artefaktas dabar privatus, tad rizika – tik atidarius svetimą failą.

`node tests/kokybe-importas.js` – **1 / 7** (žyma nekenksminga, tik nustato `window.__xss`):

| # | Kas | Kur | Taisymas |
|---|---|---|---|
| 1 | Importuoto failo `items[].id` įvykdo JavaScript, ir vėl po perkrovimo | `plan2d.js:299,310` | `N.normalize`: visus `id` (ir nuorodas į juos) leisti tik `^[\w.^~-]{1,64}$`, kitą pakeisti |
| 2 | Tas pats per `openings[].id` | `plan2d.js:238,246` | kaip 1 |
| 3 | Tas pats vienu paspaudimu per `#perziura=` nuorodą | `rfi.js:332–339, 546` | kaip 1 |
| 4 | Svečio pastabų failo `notes[].nr` įvykdo JavaScript | `rfi.js:226–232, 473` | `nr` versti sveiku skaičiumi |
| 5 | Pilna saugykla: rodoma „Išsaugota naršyklėje“, o neįrašyta | `storage.js:138–148` (`LS.set` rezultatas ignoruojamas) | grąžinti klaidą, rodyti įspėjimą su „Atsisiųsti JSON“ |
| 6 | Pakeitimas ir per 0,1 s atidarytas kitas projektas – pakeitimas dingsta | `app.js:232–237` | `setProject` pradžioje įrašyti laukiantį projektą |

`rooms[].id` – neatsikartojo. **Tikėtina, tik iš kodo:** `app.js:1192` (`settings.extWall/intWall`), `changes.js:258,302` ir `grk.js:156` (`n`), `siteui.js:396,902,914,1039` (id) be `esc()`; `rfi.js` CSV laukai, prasidedantys `=`, Excel gali vykdyti kaip formulę.
**Netikrinta:** PDF / DXF / XLSX, katalogo, 3D modelių ir kainų importai; ar paskelbta aplinka perduoda `#` dalį; masinis visų laukų paleidimas (jį sustabdė automatinio režimo apsauga, kitu keliu nedaryta).
