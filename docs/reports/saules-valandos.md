# Saulės valandų žemėlapis sklype (CED-19)

Data: 2026-12-13. Testas: `tests/saules-valandos.js`.

## Kas tai

Žingsnyje „Išorė ir aplinka“ yra jungiklis „Rodyti saulės valandų žemėlapį“. Jis rodo, kiek valandų tiesioginės saulės gauna kiekviena laisva sklypo vieta pasirinktą dieną (kovo 21, birželio 21 arba gruodžio 21 d.):
- spalvos – nuo melsvos (0 h) iki geltonos (visa diena);
- skydelyje – vidutinės saulės valandos kiekvienoje lauko zonoje (terasa, vaikų aikštelė, daržas…);
- taip pat nurodoma, kokią sklypo dalį pasiekia bent 6 h saulės.

Skaičiavimas:
- Saulės padėtis – `N.Sun` pagal sklypo platumą ir ilgumą, kas 10 min. nuo saulėtekio iki saulėlydžio. Tikslumas – 0,008° nuo NREL SPA (`saule.md`).
- Šešėliai – tie patys kaip šešėlių studijoje: namas su stogu, medžiai, lauko objektai.
- Kiekvienam žingsniui šešėliai užpildomi tinklelyje (canvas, 20 cm langelis), laikas saulėje sumuojamas.

## Tikslumas

**Tinklelis prieš tikslų skaičiavimą taške.** 300 atsitiktinių langelių centrų; kiekvienam 10 min. žingsniui tikrinama, ar taškas yra kuriame nors šešėlio daugiakampyje.

| Šablonas, diena | Langelis | Vid. paklaida | 95 % taškų paklaida ≤ | Taškų ±0,5 h | Skaičiavimo laikas |
|---|---|---|---|---|---|
| seimos-100, kovo 21 | 20 cm | 0,03 h | 0,17 h | 99,7 % | 126–211 ms |
| seimos-100, birželio 21 | 20 cm | 0,06 h | 0,17 h | 99,3 % | 163–257 ms |
| kubas-160, kovo 21 | 20 cm | 0,05 h | 0,17 h | 99,3 % | 121–330 ms |
| vila-220, gruodžio 21 | 20 cm | 0,00 h | 0,00 h | 100 % | 157–221 ms |
| l-150, birželio 21 | 20 cm | 0,04 h | 0,17 h | 99,7 % | 157–334 ms |

Likę skirtumai – tik šešėlio krašte esantys langeliai (0,17 h = vienas 10 min. žingsnis).

**Analitinis atvejis.** kubas-160, lygiadienis, vietinis vidurdienis (12:26, saulė 35,57°):
- šešėlį metančio plokščio stogo krašto aukštis 630 cm virš ±0, žemė −45 cm;
- tikėtinas šešėlio ilgis (630 + 45) / tan 35,57° = 944 cm; gautas 944 cm (0,0 %).

## Ribos

- Stikliniai terasos turėklai ir išėjimo į stogą būdelė šešėlio nemeta – kaip šešėlių studijoje.
- Kaimyniniai pastatai neįvertinami (jų modelyje nėra).
- Reljefo nuolydis šešėlio ilgiui neįvertinamas (žemė laikoma lygia ties −45 cm).
