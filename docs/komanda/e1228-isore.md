# IŠORĖ (e1228) – šaka darbas/e1228-isore (atnaujinta 18:10 UTC)
## 4 `inf-` pataisos (PAGRINDINIS suliejo `8bb7ba5c`, ir `autofurnish` sutvarkė)
Vėlavau įkelti dalimis (mano klaida), todėl pagrindas – PAGRINDINIO variantas; savo kitų 31 pataisos nededu. Testas `tests/isore-sablonai-pasiekiami.js` (visi 153 `inf-`, su baldais): `4cd96641` 150/153 → `925875ec` 153/153; etalonai 29/29, test:core 7/7, virš stogo 16/16.
| šablonas | `4cd96641` | dabar | pataisa | kaina €, su baldais |
|---|---|---|---|---|
| inf-ma-0r-3m-05 | 2 kamb. nepasiekiami dėl baldo | 0 | `fix.doors` | 264801 → 264053 |
| inf-ma-0r-4m-04 | 1 kamb. nepasiekiamas dėl baldo | 0 | `fix.doors` | 270330 → 269695 |
| inf-ma-0r-1m-02 | klaida „Nėra virtuvės“, TypeError | 0 klaidų | mano `fix` | 164936 → 165295 |
| inf-ma-0r-2m-01 | TypeError `autofurnish.js:251` | 0 | mano `fix` | 204535 → 204236 |
- Kodas: `p-sablonai.js` +`doorsPost` (durys po `doorsUnderRoof`, kuris kitaip jas perstumia). Normų klaidos ir įspėjimai tuose 4: 1 → 0, naujų 0.
- → PAGRINDINIS: `parts3d/e-view.js` ~145 laiptų angos užtvaros dedamos iš viso stačiakampio, ne iš L formos angos – L laiptai gali perkirsti viršaus koridorių.
- → PAGRINDINIS: garažas šlaite (`inf-2a-0r-3m-09` grindys/vartai +30 cm, `inf-2a-1r-4m-02` −28 cm) pataisyta: `core/site.js` aikštelė `grade:-45`, `terrain.js` užpilas po garažo grindimis. `tests/isore-garazas-slaite.js` 2/3 → 3/3, `kokybe-garazas` visi 103 OK, etalonai 29/29, kainos tos pačios. „Pradžia medyje“ (`inf-1a-0r-3m-17`) neatkartojau: 1 ir 3 asmeniu startas viduje.
- → PAGRINDINIS: tavo „praėjimas < 75 cm“ (`inf-ma-0r-3m-03/-10/-11`): pro laiptus ≥ 75 cm; siaurino 80 cm durys kampe (69 cm). Pastumtos 9 šablonuose (`fix.doors`), `tests/isore-durys-kampe.js` 10 → 1; lieka `inf-ma-0r-4m-16` (51 cm, pastūmus durys po stogu). `inf-` 153/153, etalonai 29/29, kainos −103…+2 €.
## Padaryta (testas prieš → po, commit)
- K2 šlaito PDF fasadai 7/13 → 13/13 `628012da`; K4 02 kraigas 1/2 → 2/2; KD lietvamzdžiai 281 → 282/282 `f691bd30`; z-fighting 0/5 → 5/5 `4c3ebf26`; virš stogo 43 šablonai → 0 `9afea58e`.
- Paslėpti šablonai: 11 iš 12 grąžinti pataisyti; lieka `inf-1a-1r-2m-01` (68 m² su rūsio garažu, kambariai 5–6 m²). Kainos 322/322.
- Aruodo 19: kraigas 74° → 47° `be7113df`, piramidė 36° → 40° `0f62ec9d`.
- 3D: spustelėjus langą pažymimas langas, ne siena už jo (0/4 → 4/4) `4dcc520a`.
- R4 keturšlaitis nebeperdažo sienų (2/4 → 4/4); kaimyno įvažiavimas neina per sklypą (85 → 0 trikampių); R15 28 šablonų pavadinimai pagal tikrą formą (28 → 0); R34 2D užrašai (0/1 → 1/1).
- R23: kliento PDF (`pdf-client.js`) 3 projektai, 24 psl. – užlipimų 0.
- R36 baseino gultai: žemoje kokybėje nebuvo matomi (pagalvių trikampių 0 → 1136, aukštoje 1476), testas `tests/isore-baseinas-gultai.js` 1/4 → 4/4; `parts3d/i-sklypas-vanduo2.js` (nėra mano sąraše – taisyta, nes R36 paskirtas IŠORĖ).
## Aruodo patikra (matuoklis nepakeistas)
- 44 namai po pakeitimų: A 94,7 % (bazė `851c9394` 94,6 %); 19 79,6 → 86,4 (su piramide 90,7). Jautrūs namai ant galutinio kodo lygūs bazei; 23 93,5/96,4 svyruoja ir su baziniu kodu.
## Liko / nepatikrinta
- Silpni namai 33, 39, 44, 16, 38: dauguma klaidų – matuoklio spustelėjimai (žr. KOKYBĖ); R5: kamera neprisikiša ir šviesių juostų neatkartojau (`g-1-1-2-1`, šlaitas 4 m, 3 kampai); žolė vienspalvė, tad nuolydis iš viršaus skaitosi silpnai – → PAGRINDINIS (žemės tinklelis).
- Derinių su < 5 šablonų 19 iš 36 (2 rūsiai, 3 aukštai) – reikia viešų projektų duomenų.
## Prašymai
- → STATYBININKAS: `drawings.js` fasaduose atidengtas rūsys kaip `pdf-client.js elevSVG`; R23 normų lentelė ant poraštės – `pdf-pp.js`.
- → PAGRINDINIS: z-fighting `b-build.js`/`b2-struct.js` (plokštė×cokolis, juosta×laiptai, sija×siena); 37 kubeliai = `slab:1` kampas ties (−100; 950), 288–305 cm; `app.js` ~1990 kortelė rūsį skaičiuoja kaip aukštą (R15 „2 aukšt.“); 34 namas 97,4 → 80,5 % (lubos, laiptai).
- → KOKYBĖ: `kokybe-aruodo-kopija.js` `pickMainRoof` be `v._ndc` poslinkio (su pataisa 15 92→100, 16 89,9→97,6, 38 94,9→97,2, 39 92→95,9); carport pusę imti iš `features[].wall`; `kokybe-kritika-k1` pirmas šablonas tikrina tik 1 aukštą.
