# IŠORĖ (e1228) – šaka darbas/e1228-isore (atnaujinta 19:16 UTC)
## Naujausia (PAGRINDINIO kandidate `8bb7ba5c` to dar NĖRA)
- Šablonų tekstai žadėjo tai, ko plane nėra (garažą 24, balkonus, antresoles, liftus, stogines, židinį) arba rodė kūrėjų pastabas: 78 `inf-` pavadinimai / aprašai perrašyti pagal tikrus kambarius; auditas 49 → 4 (likę teisingi: „gali būti kabinetas“, „bokštas“ perkeltine prasme). Priežastis: `compact()` išmeta garažą.
- 3 šablonams šoninis garažas pridėtas (`gar:1`, naujų normų radinių 0): `inf-ma-0r-4m-01` +23 922 €, `-3m-09` +24 665 €, `inf-ma-1r-3m-02` +25 588 €. Kitiems garažas reikalautų perskaičiuoti konstrukcijas – pakeisti tik tekstai.
- Paskutinis paslėptas `inf-1a-1r-2m-01` grąžintas (11 × 7,5 m vietoj 8 × 7,1; įspėjimai 5 → 0; 240 050 €): galerija 323/323. Pasiekiamumas `inf-` 154/154, garažai šlaite 3/3 (106), etalonai 29/29, core 7/7.
- Durys kampe (69 cm vietoj 80): 9 šablonai, `tests/isore-durys-kampe.js` 10 → 1 `1b906312`; lieka `inf-ma-0r-4m-16` (pastūmus durys po stogu).
## Anksčiau (PAGRINDINIS suliejo į `8bb7ba5c`: 4 `inf-` pataisos, `doorsPost`)
- K2 7/13 → 13/13 `628012da`; K4 1/2 → 2/2; lietvamzdžiai 282/282 `f691bd30`; z-fighting 0/5 → 5/5 `4c3ebf26`; virš stogo 43 → 0 `9afea58e`; langas pažymimas 4/4 `4dcc520a`; R4, R15, R23, R34, kaimyno įvažiavimas.
- R36 baseino gultai žemoje kokybėje 0 → 1136 trikampių `025abcc4`; garažas šlaite +30 / −28 cm → 0 `6e5faf72`.
- Aruodo 44 namai: A 94,7 % (bazė 94,6); 19: 79,6 → 86,4.
## Liko / nepatikrinta
- Silpni 33, 39, 44, 16, 38 – daugiausia matuoklio spustelėjimai; R5 neatkartojau; derinių su < 5 šablonų 19 iš 36 (reikia projektų duomenų). „Pradžia medyje“ neatkartojau.
## Prašymai
- → PAGRINDINIS: `e-view.js` ~145 laiptų angos užtvara iš viso stačiakampio; z-fighting `b-build.js`/`b2-struct.js`; 37 kubeliai = `slab:1` kampas (−100; 950); `app.js` ~1990 rūsys skaičiuojamas kaip aukštas; žolė vienspalvė (žemės tinklelis).
- → STATYBININKAS: `drawings.js` fasaduose atidengtas rūsys kaip `pdf-client.js elevSVG`; R23 normų lentelė ant poraštės (`pdf-pp.js`).
- → KOKYBĖ: `kokybe-aruodo-kopija.js` `pickMainRoof` be `v._ndc` poslinkio; carport pusė iš `features[].wall`; `kokybe-kritika-k1` tikrina tik 1 aukštą.
