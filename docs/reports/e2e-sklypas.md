# CED-01: sklypas nuo tuščio projekto

Testas `tests/e2e-sklypas.js`: Playwright tikrais pelės ir klaviatūros veiksmais.

Rezultatas (2026-12-13): **13 veiksmų** (tikslas ≤ 40), automatinis vykdymas truko 12,5 s.

| Žingsnis | Veiksmai |
|---|---|
| Naujas projektas, įrankis „Kambarys“, namo kontūras 12×9 m | 3 |
| „Išorė ir aplinka“ | 1 |
| „Ribų taškai LKS-94“ → įklijuotos 4 NTR išrašo eilutės (Nr., X, Y, Z) → „Toliau“ → „Importuoti“ | 4 |
| Tvora: medinė | 1 |
| Įvažiavimas: įrankis, 2 taškai, Enter | 4 |

Rezultatas: 12,0 a sklypas (4 kampai iš LKS-94), 4 aukščio taškai (101,20–102,40 m, reljefas „survey“), namas sklypo viduje, medinė tvora, 3 × 15,7 m įvažiavimas trinkelėmis. Vaizdas – `e2e-sklypas.png`.

Nauja funkcija šiam kriterijui: **ribų taškų įvedimas LKS-94** (`N.Survey.coords`). Koordinatės įklijuojamos iš Nekilnojamojo turto registro išrašo ar kadastro plano; X/Y tvarka (šiaurė/rytai) atpažįstama, o aukštis Z neprivalomas. Duomenys keliauja per tą patį geodezijos importo dialogą (peržiūra, pasukimas, poslinkis, ±0,00 aukštis).

Neįgyvendinta: paieška pagal kadastro numerį. Tam reikia Registrų centro (Regia/GeoPortal) API, kuriai reikalinga paskyra ir sutartis, todėl tai įrašyta skiltyje „Ryte savininkui“. Laikas naujokui (≤ 10 min) nematuotas, nes tam reikia žmonių testuotojų.
