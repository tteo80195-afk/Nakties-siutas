# KOKYBĖ e1230 – būsena (`darbas/e1230-kokybe`), baigta 12-31 ~02:15 UTC

Savininko nurodymu (12-30 23:07 UTC) padaryta tik pradėta užduotis – greiti vartai – ir sustota. Verdiktų ir skelbimų nebuvo, savininko leidimo niekam neprireikė, programos kodas nekeistas.

## Patikrinta
- **Greiti vartai** (`node tests/kokybe/vartai.js --greiti`, lentelė `docs/reports/vartai.md`): 23 min, kai paskelbtos bazė jau įrašyta (`vartai-baze/1bed919f.json`). Po paskelbimo pakeitus `paskelbta.txt`, pirmas kartas matuoja ir bazę (~45 min).
- Paskutinis bandomasis paleidimas, `d22d4e29` prieš paskelbtą `1bed919f`: 323/323 šablonai, 0 iš 4514 kambarių nepasiekiami, kaina sutampa 323/323, kaina nepasikeitė nė viename, golden 29/29, Aruodas 10 namų 94,9 % = 94,9 %. Naujo gedimo nerasta.
- Artefaktas 12-30 22:41 UTC: paskelbta 1bed919f, trūksta 0, pasenę 0.
- CSV ir abu PDF = sąmata = viršus: 25/25 (6 namai).
- `kokybe-pasiekiamumas.js` po funkcijos iškėlimo į `kokybe/reach.js` (greitas režimas): 6/6.

## Radiniai → VIDUS (paskelbtoje versijoje jau yra)
1. **Tas pats šablonas kaskart kainuoja kitaip.** `inf-2a-0r-3m-03`, atidarytas 4 kartus `1bed919f`: 205 648 / 205 797 / 205 747 / 205 648 €.
   - Žingsniai: Pradžia → šablonas → „Kaina dabar“ → atidaryti tą patį iš naujo; sąmatoje skiriasi tik „Šviestuvai: pakabinamas šviestuvas, …“.
   - Priežastis: `app/js/autofurnish.js` `lightRoom` – modelis pagal atsitiktinio kambario `id` maišą. Taisyti: sėklai pavadinimas, tipas, vieta.
   - Pastebėta bent 4 šablonuose; per visus 323 neskaičiuota. Vartai kainos palyginime šviestuvų modelius suvienodina.
2. **Sienų apdaila kartais ne to kambario.** `node tests/kritika-apdaila-kambario.js 8`, `inf-ma-0r-4m-09`: maždaug 1 kartą iš 6 Svečių kambario sienos – plytelės, ne pasirinkti dažai. Kadro nėra.

## Žinoma raudona (ne nauja)
- Šablonų galerija: 19 iš 36 derinių turi mažiau nei 5 šablonus.

## Nepatikrinta
- 4 užduotis (keturi pirkėjo keliai) – nepradėta. Atsparumas, BAIGTA sąrašas, visi Aruodo namai, pilni vartai.
- `d22d4e29` atidarymo ekranas („Kraunama…“) ranka ir lėtu ryšiu netikrintas; tikras telefonas, FPS tikroje vaizdo plokštėje – ne.
- Vartų kartojimas su bazės permatavimu pilname paleidime po paskutinio pakeitimo neleistas (išbandytas viena dalimi).

## Nuo ko tęsti
1. Po suliejimo: `node tests/kokybe/vartai.js --greiti`. „Naujai raudona“ pirmiausia pakartoti abiejose versijose.
2. 4 užduotis – pirkėjo keliai, pradedant nuo `d22d4e29` atidarymo.
