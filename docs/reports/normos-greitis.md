# Normos gyvai plane – greitis (vila-220)

Kai patalpa pažeidžia normą (mažiausias plotas, plotis, aukštis, mansardos aukštis, durų plotis, langų ir grindų santykis, evakuacinis langas, vėdinimas), plane ji gauna raudoną (klaida) ar oranžinį (įspėjimas) kontūrą ir ⚠ ženklą. Užvedus pelę – taisyklė, reikšmė, riba ir šaltinis (STR ir punktas); spustelėjus – patalpa pažymima, skydelyje „Pataisyti“.

## Kaip matuota

`scratchpad/nb4/normtest.js` (paleidžiamas `check.sh`), Chromium be ekrano, šablonas „Moderni vila“ (vila-220, 2 aukštai, 19 patalpų):
1. pakeitimas modelyje (durys į kambarį 70 cm arba kambario langai 40 × 40 cm) ir `app.commit()` – tas pats kelias kaip redaguojant skydelyje;
2. laikas matuojamas nuo pakeitimo iki momento, kai `plan.render()` įdeda naują ⚠ į SVG (vienas kadras, be laukimo);
3. 30 pakeitimų iš eilės; po kiekvieno atstatoma.

## Rezultatai

| Paleidimas | Mediana | p90 | Maks. | < 100 ms |
|---|---|---|---|---|
| 1 | 9,6 ms | 34,1 ms | 60,6 ms | 100 % |
| 2 | 11,1 ms | 25,1 ms | 55,0 ms | 100 % |
| 3 | 17,6 ms | 43,7 ms | 98,2 ms | 100 % |

Pats normų sluoksnis (`N.Norms.planOverlay`, su patalpų patikromis) – 0,3–2,4 ms. Likęs laikas – esamas aukšto geometrijos (`levelGeom`) perskaičiavimas ir `drawLevel` po `_rev` pakeitimo (2–44 ms, priklauso nuo JIT ir šiukšlių surinkimo). Pirmas redagavimas po šablono atidarymo kartais lėtesnis (iki ~115 ms ankstesniuose matavimuose – JIT įšilimas).

5 iš 30 bandymų neįskaičiuoti: tame kambaryje ⚠ jau buvo prieš pakeitimą (pvz., kabinetas jau buvo per siauras), todėl naujo ženklo nėra.

## Kas padaryta dėl greičio

* `app.commit()` dabar perpiešia planą **prieš** skydelį (skydelio perpiešimas užtrunka 20–45 ms) – ženklas matomas anksčiau.
* Patalpų patikros (`roomChecks`) atskirtos nuo pilnos patikros (energija, pagerinimų paieška ~15–50 ms) ir saugomos atmintyje pagal projekto versiją ir aukštą.
* Mansardos 1,6 m riba: tinklelis kas 20 cm, smulkinamas iki 5 cm tik ten, kur kerta riba – aukšto skaičiavimas ~10–25 ms vieną kartą po pakeitimo, piešimas iš atminties.
