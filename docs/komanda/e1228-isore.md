# IŠORĖ (e1228) – šaka darbas/e1228-isore (atnaujinta 00:35 UTC)
## Kitai versijai (dar niekur nesulieta)
- Šablonų tekstai pagal planą: miegamieji (iš viso ir pagal aukštus), garažas, balkonas, erkeris, dienos zonos aukštas, stogas – `tests/isore-sablonu-tekstai.js` 323 šablonuose 18 → 0 (14 `inf-` + 4 baziniai; planai, stogai, kainos nepakito). Plotai tekstuose nepatikrinti. 4 bazinių aprašai keičiami iš `p-sablonai.js`, `templates.js` neliestas.
## Aruodo pataisos PAGRINDINIO prašymu (ant `naktis-cedreo` po laiptų pataisos; matuoklis nekeistas; visi 44 namai)
- 05: 93,2 → 100, 11: 94,9 → 100, 15: 91,6 → 100 `6861f362` (erkeris / pergolė ties svetaine; prieangis 5–6 m, pergolė 9–11 m); 39: 91,8 → 100 `5e97ec82` (stogelis ties karnizu); 03: 92,5 → 100; 30: 92,6 → 96,8.
- 02: 92,2 → 96,0 (priestato kraigas nebekyla virš pagrindinio). Lieka: durys įstrižoje sienoje prieš prieškambario sieną (plane už jų uždara 2,25 m² kišenė).
- 36: 79,3 → 83,6 („Skersai“ / „Išilgai“ visada pasuka ilgiausią kraigą; PAGRINDINIO radinys; 27 namai su kraigu perleisti). Lieka kambarių piešimas ir angos.
- 38: 85,1 → 97,1 (9 m portikas). Visų 44 namų svertinis 97,4 % (su 17:57 ataskaita 94,2): nė vienas nenukrito; 02 kraigo taisyklė 294 šablonų stogų nekeičia.
- 30 lieka stogas 57°/30°: kraigas x ant 7 × 10 m mezonino įmanomas tik su statesniais galais. 27 lieka 99,4: terasos grindų lygio programa keisti neleidžia → PAGRINDINIS.
## Anksčiau šiandien (PAGRINDINIO kandidate `8bb7ba5c` dar nėra)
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
- → PAGRINDINIS: terasos (lauko zonos) „Grindų lygis“ – `p-architektura.js` `A.floorOff` lauko patalpoms grąžina 0 (Aruodas 27, −60 cm); `e-view.js` ~145 laiptų angos užtvara iš viso stačiakampio; z-fighting `b-build.js`/`b2-struct.js`; 37 kubeliai = `slab:1` kampas (−100; 950); `app.js` ~1990 rūsys skaičiuojamas kaip aukštas; žolė vienspalvė (žemės tinklelis).
- → STATYBININKAS: `drawings.js` fasaduose atidengtas rūsys kaip `pdf-client.js elevSVG`; R23 normų lentelė ant poraštės (`pdf-pp.js`).
- → KOKYBĖ: `kokybe-aruodo-kopija.js` `pickMainRoof` be `v._ndc` poslinkio; carport pusė iš `features[].wall`; `kokybe-kritika-k1` tikrina tik 1 aukštą.
